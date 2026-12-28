import { requireOptionalNativeModule } from 'expo';

/** Each phone has the functions its own surfaces need. */
interface NativeSurfaces {
  showWorkout?(json: string): boolean;
  endWorkout?(): void;
  startRest?(endsAt: number, title: string, detail: string): void;
  stopRest?(): void;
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

/** Android. Rings at `endsAt` with the screen off. False where the phone has no such service. */
export function startRest(endsAt: number, title: string, detail: string): boolean {
  if (!native?.startRest) return false;
  native.startRest(endsAt, title, detail);
  return true;
}

export const stopRest = (): void => native?.stopRest?.();
