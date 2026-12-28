import * as SecureStore from 'expo-secure-store';

/** One entry of the phone's secure storage holds about 2 KB, and a sign-in is longer than that. */
const PART = 1800;
const name = (key: string, i: number) => `${key.replaceAll(/[^\w.-]/g, '_')}.${i}`;

/** Keeps the sign-in in the Keychain or Keystore, in parts. */
export const keychain = {
  async getItem(key: string): Promise<string | null> {
    let all = '';
    for (let i = 0; ; i += 1) {
      const part = await SecureStore.getItemAsync(name(key, i));
      if (!part) return null;
      all += part.slice(1);
      if (part[0] === '.') return all; // the last part says so, otherwise a half-written one would pass as whole
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    const count = Math.max(1, Math.ceil(value.length / PART));
    for (let i = 0; i < count; i += 1) {
      // Readable after the first unlock, so a backup can also run while the phone is locked. Never moves to another phone.
      await SecureStore.setItemAsync(name(key, i), (i === count - 1 ? '.' : '+') + value.slice(i * PART, (i + 1) * PART), { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY });
    }
  },
  async removeItem(key: string): Promise<void> {
    for (let i = 0; await SecureStore.getItemAsync(name(key, i)); i += 1) await SecureStore.deleteItemAsync(name(key, i));
  },
};
