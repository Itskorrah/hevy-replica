import type { Media } from '@log/core';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';
import * as Picker from 'expo-image-picker';
import { createVideoPlayer } from 'expo-video';
import { Platform } from 'react-native';
import { mediaInUse } from '../db/workouts';
import { getStore } from './boot';

export const MAX_MEDIA = 3;
const MAX_VIDEO_S = 30;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const LONGEST_SIDE = 1600;
const THUMB_SIDE = 480;

const folder = () => new Directory(Paths.document, 'media');
export const mediaFile = (m: Pick<Media, 'id' | 'kind'>, thumbnail = false): File => new File(folder(), thumbnail || m.kind === 'image' ? `${m.id}${thumbnail ? '_s' : ''}.jpg` : `${m.id}.mp4`);

export type Source = 'photo' | 'record' | 'photos' | 'video';
export type Picked = { media: Media[] } | { refused: 'camera' | 'tooLong' | 'tooBig' | 'unreadable' };

/** A new, smaller picture. Drawing it again also leaves behind where and with what it was taken. */
async function store(from: string | ImageRef, longest: number, to: File, whole: { width: number; height: number }): Promise<{ width: number; height: number }> {
  const context = ImageManipulator.manipulate(from);
  if (Math.max(whole.width, whole.height) > longest) context.resize(whole.width >= whole.height ? { width: longest } : { height: longest });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  await new File(saved.uri).move(to);
  return { width: image.width, height: image.height };
}

async function keepPhoto(asset: Picker.ImagePickerAsset): Promise<Media> {
  const media = { id: randomUUID(), kind: 'image' as const };
  const drawn = await store(asset.uri, LONGEST_SIDE, mediaFile(media), asset);
  await store(mediaFile(media).uri, THUMB_SIDE, mediaFile(media, true), drawn);
  return { ...media, ...drawn };
}

async function keepVideo(asset: Picker.ImagePickerAsset): Promise<Media> {
  const media = { id: randomUUID(), kind: 'video' as const };
  await new File(asset.uri).copy(mediaFile(media));
  const player = createVideoPlayer(mediaFile(media).uri);
  try {
    const [still] = await player.generateThumbnailsAsync(0, { maxWidth: THUMB_SIDE, maxHeight: THUMB_SIDE });
    if (still) await store(still as unknown as ImageRef, THUMB_SIDE, mediaFile(media, true), still);
  } catch (error) {
    // A video without a still picture is still a video.
    console.warn('Thumbnail', error);
  } finally {
    player.release();
  }
  return { ...media, width: asset.width || null, height: asset.height || null };
}

/** Takes or picks photos or a video and keeps a copy in the app. Null when the person changed their mind. */
export async function pickMedia(source: Source, room: number): Promise<Picked | null> {
  const camera = source === 'photo' || source === 'record';
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) return { refused: 'camera' };
  const video = source === 'record' || source === 'video';
  const options: Picker.ImagePickerOptions = {
    mediaTypes: video ? 'videos' : 'images', exif: false, quality: 1,
    ...(video
      // On an iPhone the system cuts it to length and makes it smaller.
      ? { videoMaxDuration: MAX_VIDEO_S, allowsEditing: Platform.OS === 'ios', videoExportPreset: Picker.VideoExportPreset.H264_1280x720 }
      : { allowsMultipleSelection: room > 1, selectionLimit: room, orderedSelection: true }),
  };
  const result = camera ? await Picker.launchCameraAsync(options) : await Picker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  folder().create({ intermediates: true, idempotent: true });
  const assets = result.assets.slice(0, room);
  if (video) {
    const [asset] = assets;
    if (!asset) return null;
    if ((asset.duration ?? 0) > (MAX_VIDEO_S + 1) * 1000) return { refused: 'tooLong' };
    if ((asset.fileSize ?? new File(asset.uri).size ?? 0) > MAX_VIDEO_BYTES) return { refused: 'tooBig' };
  }
  try {
    const media: Media[] = [];
    for (const asset of assets) media.push(await (video ? keepVideo(asset) : keepPhoto(asset)));
    return { media };
  } catch (error) {
    console.warn('Media', error);
    return { refused: 'unreadable' };
  }
}

/** Deletes files no workout shows any more. Only at start, when nothing is being picked. */
export function sweepMedia(): void {
  const at = folder();
  if (!at.exists) return;
  const used = mediaInUse(getStore());
  for (const file of at.list()) if (file instanceof File && !used.has(file.name.slice(0, 36))) file.delete();
}
