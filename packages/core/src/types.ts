/** Shapes shared by the app and the server. Stored values are metric; typed values are kept beside them. */

export const EXERCISE_TYPES = [
  'weight_reps', 'reps_only', 'bodyweight_plus', 'bodyweight_minus',
  'duration', 'weight_duration', 'distance_duration', 'weight_distance', 'custom_metric',
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const MUSCLES = [
  'abdominals', 'shoulders', 'biceps', 'triceps', 'forearms', 'quadriceps', 'hamstrings', 'calves', 'glutes',
  'abductors', 'adductors', 'lats', 'upper_back', 'traps', 'lower_back', 'chest', 'cardio', 'neck', 'full_body', 'other',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const EQUIPMENT = ['none', 'barbell', 'dumbbell', 'kettlebell', 'machine', 'plate', 'resistance_band', 'suspension', 'other'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export type SetType = 'normal' | 'warmup' | 'failure' | 'drop';
export type LoadEntry = 'total' | 'per_side';
export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi' | 'm' | 'yd' | 'ft';

export interface Weight { kg: number; entered: number; unit: WeightUnit }
export interface Distance { m: number; entered: number; unit: DistanceUnit }

export interface SetValues {
  /** Added weight for bodyweight_plus, assistance for bodyweight_minus. */
  weight: Weight | null;
  reps: number | null;
  durationS: number | null;
  distance: Distance | null;
  customMetric: number | null;
  rpe: number | null;
}

export interface LoggedSet extends SetValues {
  id: string;
  type: SetType;
}

export const VISIBILITIES = ['private', 'followers', 'everyone'] as const;
export type Visibility = (typeof VISIBILITIES)[number];

/** A photo or a video. Where its file lives on this phone is worked out from the id and the kind. */
export interface Media { id: string; kind: 'image' | 'video'; width: number | null; height: number | null }

/** What an exercise was on the day it was logged, so history keeps its meaning after an edit. */
export interface ExerciseSnapshot {
  exerciseId: string;
  name: string;
  type: ExerciseType;
  equipment: Equipment;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  /** Share of body weight that counts as load. 1 for pull-ups, 0 where it is ignored. */
  bodyweightFactor: number;
  /** What a typed weight means: one dumbbell ('per_side') or everything lifted ('total'). */
  loadEntry: LoadEntry;
}

export interface LoggedExercise extends ExerciseSnapshot {
  id: string;
  supersetGroup: number | null;
  restSeconds: number | null;
  note: string;
  sets: LoggedSet[];
}

export interface Workout {
  id: string;
  title: string;
  description: string;
  routineId: string | null;
  /** Milliseconds since 1970. */
  startedAt: number;
  endedAt: number;
  timeZone: string;
  /** The day it was where the person trained: YYYY-MM-DD. */
  localDate: string;
  /** Active time without pauses. */
  durationS: number;
  /** Stored with the workout, so a later weigh-in never changes the past. */
  bodyWeightKg: number | null;
  visibility: Visibility;
  media: Media[];
  exercises: LoggedExercise[];
}

/** What a routine asks for instead of one number. Half of it can be missing while it is being typed. */
export interface RepRange { min: number | null; max: number | null }

export interface SessionSet extends LoggedSet {
  done: boolean;
  completedAt: number | null;
  /** Has its own target from a routine, so editing another set never changes it. */
  target: boolean;
  /** The reps to stay within, from a routine. */
  range?: RepRange | null;
}

export interface SessionExercise extends Omit<LoggedExercise, 'sets'> {
  sets: SessionSet[];
}

export interface Rest {
  setId: string;
  startedAt: number;
  endsAt: number;
}

/** The clock behind the header: apart from the sets, and it survives the app being closed. */
export interface Clock {
  kind: 'timer' | 'stopwatch';
  /** Length of a timer. 0 for a stopwatch. */
  seconds: number;
  /** Null while paused. */
  startedAt: number | null;
  /** What it ran before the last pause. */
  ranMs: number;
}

/** The workout in progress. */
export interface Session {
  id: string;
  title: string;
  note: string;
  routineId: string | null;
  /** Only for a routine in the editor. */
  folderId?: string | null;
  startedAt: number;
  timeZone: string;
  pausedAt: number | null;
  pausedMs: number;
  rest: Rest | null;
  /** Set while the save screen is open, so the app comes back there after being closed. */
  finishing: Finishing | null;
  /** The stopwatch on the row of a timed set. */
  watch: { setId: string; startedAt: number } | null;
  clock: Clock | null;
  /** Null means the person's default. */
  visibility: Visibility | null;
  media: Media[];
  /** A long silence was answered with "Continue" at this moment. */
  awakeAt: number | null;
  updatedAt: number;
  exercises: SessionExercise[];
}

export interface Finishing {
  /** When Finish was tapped. The time stops here. */
  at: number;
  /** A length typed by hand. Null means the time that was measured. */
  durationS: number | null;
  /** What the routine takes over from this workout. */
  routine?: { structure: boolean; values: boolean };
}

export type BarKind = 'standard' | 'ez' | 'short' | 'trap';

/** A movement in the library: built in, or the person's own. */
export interface Exercise {
  id: string;
  /** Null for the person's own exercises. */
  slug: string | null;
  name: string;
  /** Other names people search for. */
  aliases: string[];
  type: ExerciseType;
  equipment: Equipment;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  bodyweightFactor: number;
  loadEntry: LoadEntry;
  barKind: BarKind | null;
  metric: 'steps' | 'floors' | null;
  archivedAt: number | null;
  /** Made by the person. */
  own?: boolean;
  /** The exercise it was duplicated from. */
  copiedFrom?: string;
}
