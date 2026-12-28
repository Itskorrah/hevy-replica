import { requireOptionalNativeModule } from 'expo';

interface NativeSurfaces {
  showWorkout(json: string): boolean;
  endWorkout(): void;
}

/** Absent on Android and in builds made before the native code existed. */
const native = requireOptionalNativeModule<NativeSurfaces>('Surfaces');

export interface WorkoutSnapshot {
  exercise: string;
  setLabel: string;
  target: string;
  setId: string;
  logged: boolean;
}

/** False if this phone cannot show it or the person has turned Live Activities off. */
export const showWorkout = (snapshot: WorkoutSnapshot): boolean => native?.showWorkout(JSON.stringify(snapshot)) ?? false;

export const endWorkout = (): void => native?.endWorkout();
