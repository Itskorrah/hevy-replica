import { AuthError, createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { randomUUID } from 'expo-crypto';
import { AppState, Platform } from 'react-native';
import { getMeta, setMeta } from '../db/meta';
import { onQueued, refusedCount, waiting } from '../db/outbox';
import { openAccount } from '../db/profile';
import { exchange, type Answer, type Page, type Server } from '../db/sync';
import { countWorkouts } from '../db/workouts';
import { getStore, settings } from './boot';
import { everythingChanged, libraryChanged } from './data';
import type { TextKey } from './i18n';
import { keychain } from './keychain';
import { resource } from './live';
import { fetchOwnPictures, mediaServer, sendMedia } from './mediaBackup';

const url = process.env.EXPO_PUBLIC_SERVER_URL;
const key = process.env.EXPO_PUBLIC_SERVER_KEY;

/** Without a server in the build there are no accounts, and nothing of them is shown. */
export const accountsExist = !!url && !!key;

let made: SupabaseClient | null = null;
const client = (): SupabaseClient => {
  if (!url || !key) throw new Error('This build has no server');
  return (made ??= createClient(url, key, { auth: { storage: keychain, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }));
};

type Backup = 'busy' | 'done' | 'offline' | 'failed' | 'expired';
const now: { email: string | null; backup: Backup } = { email: null, backup: 'done' };
/** Who is signed in, and how the backup is doing. */
export const account = resource(() => ({ ...now, refused: refusedCount(getStore()), waiting: waiting(getStore()) - refusedCount(getStore()) }));
const say = (next: Partial<typeof now>) => { Object.assign(now, next); account.refresh(); };

const server = (device: string): Server => {
  const call = async <T>(name: string, body: object): Promise<T> => {
    const { data, error } = await client().rpc(name, body);
    if (error) throw error;
    return data as T;
  };
  return {
    push: (changes) => call<Answer[]>('sync_push', { p_device: device, p_changes: changes }),
    pull: (since) => call<Page>('sync_pull', { p_since: since }),
  };
};

const deviceId = (): string => {
  const known = getMeta(getStore(), 'device_id');
  if (known) return known;
  const id = randomUUID();
  setMeta(getStore(), 'device_id', id);
  return id;
};

let running: Promise<void> | null = null;
let again = false;
let retry: ReturnType<typeof setTimeout> | undefined;

/** Sends and fetches. Calls that come while one is running are served by one more round after it. */
export function backUp(): Promise<void> {
  if (!now.email) return Promise.resolve();
  if (running) { again = true; return running; }
  clearTimeout(retry);
  running = (async () => {
    do {
      again = false;
      say({ backup: 'busy' });
      try {
        const { data } = await client().auth.getSession();
        if (!data.session) return say({ backup: 'expired' });
        if (await exchange(getStore(), server(deviceId()))) {
          settings.refresh();
          everythingChanged();
        }
        // Files go last: numbers are small and matter more. Each one that arrives queues its workout again.
        mediaServer({ client: client(), userId: data.session.user.id });
        if (await sendMedia()) again = true;
        if (await fetchOwnPictures()) libraryChanged();
        say({ backup: 'done' });
      } catch (error) {
        console.warn('Backup', error);
        // The server gives its errors a code. Without one the answer never came.
        say({ backup: (error as { code?: string }).code ? 'failed' : 'offline' });
        again = false;
        if (AppState.currentState === 'active') retry = setTimeout(() => void backUp(), 30_000);
      }
    } while (again);
  })().finally(() => { running = null; });
  return running;
}

/** Call once at start. Never holds the app up: everything works without it. */
export function startAccount(): void {
  if (!accountsExist) return;
  const { auth } = client();
  auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && now.email) say({ backup: 'expired' });
  });
  void auth.getSession().then(async ({ data }) => {
    const user = data.session?.user;
    if (!user) return getMeta(getStore(), 'account_id') ? say({ backup: 'expired' }) : undefined;
    // Someone who left before saying what happens to the workouts here is not signed in.
    if (getMeta(getStore(), 'account_id') !== user.id) return leave();
    say({ email: user.email ?? '' });
    await backUp();
  });
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') return void auth.stopAutoRefresh();
    void auth.startAutoRefresh();
    void backUp();
  });
  let soon: ReturnType<typeof setTimeout> | undefined;
  onQueued(() => {
    clearTimeout(soon);
    soon = setTimeout(() => { account.refresh(); void backUp(); }, 500);
  });
}

const CODES: Record<string, TextKey> = {
  invalid_credentials: 'account.error.wrong', user_already_exists: 'account.error.known', email_exists: 'account.error.known',
  weak_password: 'account.error.weak', email_address_invalid: 'account.error.email', validation_failed: 'account.error.email',
  email_not_confirmed: 'account.error.confirm', over_request_rate_limit: 'account.error.often', over_email_send_rate_limit: 'account.error.often',
};
const reason = (error: AuthError): TextKey => isAuthRetryableFetchError(error) ? 'account.error.offline' : CODES[error.code ?? ''] ?? 'account.error.other';

/** Ties this phone's training to the account, and backs it up. */
export async function join(): Promise<void> {
  const { data } = await client().auth.getSession();
  const user = data.session?.user;
  if (!user) return;
  setMeta(getStore(), 'account_id', user.id);
  say({ email: user.email ?? '' });
  // Only so that a conflict can say which phone it came from. Not worth failing for.
  await client().from('devices').upsert({ id: deviceId(), user_id: user.id, platform: Platform.OS, app_version: Constants.expoConfig?.version ?? null });
  await backUp();
}

export const leave = async (): Promise<void> => { mediaServer(null); await client().auth.signOut({ scope: 'local' }); };

type Outcome = { error: TextKey } | { mail: true } | { ask: number } | { joined: true };

export async function createAccount(email: string, password: string, birthDate: string): Promise<Outcome> {
  // A phone that already belongs to an account never gets a second one: it would mix two people's training.
  if (getMeta(getStore(), 'account_id')) return { error: 'account.error.taken' };
  const { data, error } = await client().auth.signUp({ email, password });
  if (error) return { error: reason(error) };
  openAccount(getStore(), birthDate);
  if (!data.session) return { mail: true };
  await join();
  return { joined: true };
}

export async function signIn(email: string, password: string): Promise<Outcome> {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) return { error: reason(error) };
  const owner = getMeta(getStore(), 'account_id');
  if (owner && owner !== data.user.id) {
    // Never mixes two people's training. Changing accounts on one phone comes with account settings (M4).
    await leave();
    return { error: 'account.error.taken' };
  }
  const here = countWorkouts(getStore());
  if (!owner && here > 0) return { ask: here };
  await join();
  return { joined: true };
}
