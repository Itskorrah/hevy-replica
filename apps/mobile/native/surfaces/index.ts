import { requireOptionalNativeModule } from 'expo';

/** Each phone has the functions its own surfaces need. */
interface NativeSurfaces {
  showWorkout?(json: string): boolean;
  endWorkout?(): void;
  startRest?(kind: number, endsAt: number, title: string, detail: string, sound: string): void;
  stopRest?(kind: number): void;
}

/** Absent in builds made before the native code existed. */
const native = requireOptionalNativeModule<NativeSurfaces>('Surfaces');

export interface WorkoutSnapshot {
  exercise: string;
  setLabel: string;
  target: string;
  setId: string;
  logged: boolean;
}

/** iOS. False if this phone cannot show it or the person has turned Live Activities off. */
export const showWorkout = (snapshot: WorkoutSnapshot): boolean => native?.showWorkout?.(JSON.stringify(snapshot)) ?? false;

export const endWorkout = (): void => native?.endWorkout?.();

/** The rest between two sets, or the timer started by hand. One of each can run. */
export type AlarmKind = 'rest' | 'clock';
const KIND: Record<AlarmKind, number> = { rest: 0, clock: 1 };

/** Android. Rings at `endsAt` with the screen off, but stays quiet if the app is on screen. `sound` is a file name without ending, or empty. False where the phone has no such service. */
export function startRest(kind: AlarmKind, endsAt: number, title: string, detail: string, sound: string): boolean {
  if (!native?.startRest) return false;
  native.startRest(KIND[kind], endsAt, title, detail, sound);
  return true;
}

export const stopRest = (kind: AlarmKind): void => native?.stopRest?.(KIND[kind]);
