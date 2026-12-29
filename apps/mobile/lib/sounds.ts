import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { settings } from './boot';

export const REST_SOUNDS = ['default', 'wood', 'pulse', 'rise', 'gong'] as const;
export type RestSound = (typeof REST_SOUNDS)[number];
export const VOLUMES = ['high', 'normal', 'low', 'off'] as const;
export type Volume = (typeof VOLUMES)[number];

/** The loud versions. The quiet ones exist only for notifications, which cannot be turned down one by one. */
const FILES = {
  default: require('../assets/sounds/rest_default_high.wav'), wood: require('../assets/sounds/rest_wood_high.wav'), pulse: require('../assets/sounds/rest_pulse_high.wav'),
  rise: require('../assets/sounds/rest_rise_high.wav'), gong: require('../assets/sounds/rest_gong_high.wav'),
  tick: require('../assets/sounds/tick.wav'), record: require('../assets/sounds/record.wav'),
} as const;
/** The same steps as in scripts/sounds.mts. */
const LOUDNESS: Record<Volume, number> = { high: 1, normal: 0.47, low: 0.17, off: 0 };

const isOf = <T extends string>(list: readonly T[], value: string): value is T => (list as readonly string[]).includes(value);
/** A newer version of the app may have stored a name this one does not know. */
export const restSound = (): RestSound => { const { timerSound } = settings.get(); return isOf(REST_SOUNDS, timerSound) ? timerSound : 'default'; };
const level = (value: string): Volume => (isOf(VOLUMES, value) ? value : 'normal');

/** The file a notification plays, without its ending, or null for none. */
export function restSoundFile(): string | null {
  const volume = level(settings.get().timerVolume);
  return volume === 'off' ? null : `rest_${restSound()}_${volume}`;
}

const players = new Map<keyof typeof FILES, AudioPlayer>();
let ready = false;

/** Over the person's own music, never instead of it, and silent when the phone is. */
function play(name: keyof typeof FILES, volume: Volume): void {
  if (volume === 'off') return;
  try {
    if (!ready) void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
    ready = true;
    let player = players.get(name);
    if (!player) players.set(name, (player = createAudioPlayer(FILES[name])));
    player.volume = LOUDNESS[volume];
    void player.seekTo(0);
    player.play();
  } catch (error) {
    // A sound is never worth stopping a workout for.
    console.warn('Sound', error);
  }
}

export const playRestOver = () => play(restSound(), level(settings.get().timerVolume));
export const playTick = () => play('tick', level(settings.get().tickVolume));
export const playRecord = () => play('record', level(settings.get().prVolume));
/** For choosing one: heard even where the volume is off, or the choice would be blind. */
export const previewRest = (sound: RestSound, volume: Volume) => play(sound, volume === 'off' ? 'normal' : volume);
export const preview = (name: 'tick' | 'record', volume: Volume) => play(name, volume);

export function vibrate(kind: 'tick' | 'record' | 'alarm'): void {
  if (!settings.get().vibrate) return;
  if (kind === 'tick') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  else void Haptics.notificationAsync(kind === 'record' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
}
