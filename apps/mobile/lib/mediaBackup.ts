import type { Media } from '@log/core';
import { File } from 'expo-file-system';
import type { SupabaseClient } from '@supabase/supabase-js';
import { mediaPath, mediaSent, unsentMedia } from '../db/media';
import { ownMedia } from '../db/exercises';
import { getStore } from './boot';
import { mediaFile } from './media';

const BUCKET = { workout: 'workout-media', exercise: 'custom-exercise-media' } as const;
const TYPES = { image: 'image/jpeg', video: 'video/mp4' } as const;
let server: { client: SupabaseClient; userId: string } | null = null;

/** Set while someone is signed in. Without it files simply stay on this phone. */
export const mediaServer = (to: typeof server) => { server = to; };

/** Sends the photos and videos the server does not have yet. A workout never waits for them. True when one arrived. */
export async function sendMedia(): Promise<boolean> {
  if (!server) return false;
  const { client, userId } = server;
  let sent = false;
  for (const m of unsentMedia(getStore())) {
    const put = async (file: File, contentType: string): Promise<string | null> => {
      if (!file.exists) return null;
      const path = `${userId}/${m.ownerId}/${file.name}`;
      const { error } = await client.storage.from(BUCKET[m.of]).upload(path, await file.arrayBuffer(), { contentType, upsert: false });
      // An earlier try may have got this far.
      if (error && !/exist/i.test(error.message)) throw error;
      return path;
    };
    const path = await put(mediaFile(m), TYPES[m.kind]);
    if (!path) continue;
    mediaSent(getStore(), m, path, await put(mediaFile(m, true), TYPES.image));
    sent = true;
  }
  return sent;
}

const fetching = new Map<string, Promise<boolean>>();

/** Gets a file another phone has sent. False when that is not possible now. */
export function fetchMedia(m: Media, thumbnail: boolean): Promise<boolean> {
  const to = mediaFile(m, thumbnail);
  const old = fetching.get(to.uri);
  if (old) return old;
  const get = async (): Promise<boolean> => {
    const at = mediaPath(getStore(), m.id);
    const path = thumbnail ? at?.thumbnailPath ?? at?.storagePath : at?.storagePath;
    if (!server || !at || !path) return false;
    try {
      const { data, error } = await server.client.storage.from(BUCKET[at.of]).createSignedUrl(path, 300);
      if (error) throw error;
      to.parentDirectory.create({ intermediates: true, idempotent: true });
      await File.downloadFileAsync(data.signedUrl, to);
      return true;
    } catch (error) {
      console.warn('Media', error);
      return false;
    }
  };
  const running = get().finally(() => fetching.delete(to.uri));
  fetching.set(to.uri, running);
  return running;
}

/** The pictures of own exercises from another phone, so that lists can show them. True when one arrived. */
export async function fetchOwnPictures(): Promise<boolean> {
  let got = false;
  for (const m of ownMedia(getStore()).values()) {
    if (!mediaFile(m, true).exists && !mediaFile(m).exists && await fetchMedia(m, true)) got = true;
  }
  return got;
}
