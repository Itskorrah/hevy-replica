// Typed view of the tables in migrations.ts. test/schema.test.ts fails if the two drift apart.
import type {
  Bar, BarKind, DistanceUnit, Equipment, ExerciseType, LoadEntry, Media, Muscle, PlateStock, Rounding, Session, SetType, Visibility, WarmupStep, WeightUnit,
} from '@log/core';
import { integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const meta = sqliteTable('meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const outbox = sqliteTable('outbox', {
  seq: integer('seq').primaryKey(),
  mutationId: text('mutation_id').notNull(),
  kind: text('kind').notNull(),
  entityKey: text('entity_key').notNull(),
  op: text('op').notNull(),
  baseRev: integer('base_rev').notNull().default(0),
  editedAt: integer('edited_at').notNull(),
  refused: text('refused'),
  attempts: integer('attempts').notNull().default(0),
});

export const userSettings = sqliteTable('user_settings', {
  id: text('id').primaryKey(),
  weightUnit: text('weight_unit').$type<WeightUnit>().notNull(),
  distanceUnit: text('distance_unit').$type<DistanceUnit>().notNull(),
  bodyUnit: text('body_unit').notNull(),
  firstWeekday: integer('first_weekday').notNull(),
  theme: text('theme').notNull(),
  locale: text('locale'),
  defaultRestSeconds: integer('default_rest_seconds').notNull(),
  previousValuesMode: text('previous_values_mode').notNull(),
  countWarmups: integer('count_warmups', { mode: 'boolean' }).notNull(),
  showRpe: integer('show_rpe', { mode: 'boolean' }).notNull(),
  smartSupersetScroll: integer('smart_superset_scroll', { mode: 'boolean' }).notNull(),
  keepAwake: integer('keep_awake', { mode: 'boolean' }).notNull(),
  livePrBanner: integer('live_pr_banner', { mode: 'boolean' }).notNull(),
  inlineStopwatch: integer('inline_stopwatch', { mode: 'boolean' }).notNull(),
  laterSetsFollow: integer('later_sets_follow', { mode: 'boolean' }).notNull(),
  plateCalculator: integer('plate_calculator', { mode: 'boolean' }).notNull(),
  timerSound: text('timer_sound').notNull(),
  vibrate: integer('vibrate', { mode: 'boolean' }).notNull(),
  timerVolume: text('timer_volume').notNull(),
  tickVolume: text('tick_volume').notNull(),
  prVolume: text('pr_volume').notNull(),
  warmupSteps: text('warmup_steps', { mode: 'json' }).$type<WarmupStep[]>().notNull(),
  rounding: text('rounding', { mode: 'json' }).$type<Partial<Rounding>>().notNull(),
  defaultWorkoutVisibility: text('default_workout_visibility').$type<Visibility>().notNull(),
  showHeartRateDefault: integer('show_heart_rate_default', { mode: 'boolean' }).notNull(),
  showOnGymPages: integer('show_on_gym_pages', { mode: 'boolean' }).notNull(),
  backUpProgressPhotos: integer('back_up_progress_photos', { mode: 'boolean' }).notNull(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const profilePrivate = sqliteTable('profile_private', {
  id: text('id').primaryKey(),
  sex: text('sex'),
  birthDate: text('birth_date'),
  heightCm: real('height_cm'),
  minAgeConfirmedAt: integer('min_age_confirmed_at'),
  healthNoticeAcceptedAt: integer('health_notice_accepted_at'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const exercises = sqliteTable('exercises', {
  id: text('id').primaryKey(),
  slug: text('slug'),
  name: text('name').notNull(),
  aliases: text('aliases', { mode: 'json' }).$type<string[]>().notNull().default([]),
  type: text('type').$type<ExerciseType>().notNull(),
  equipment: text('equipment').$type<Equipment>().notNull(),
  primaryMuscle: text('primary_muscle').$type<Muscle>().notNull(),
  secondaryMuscles: text('secondary_muscles', { mode: 'json' }).$type<Muscle[]>().notNull().default([]),
  bodyweightFactor: real('bodyweight_factor').notNull().default(0),
  loadEntry: text('load_entry').$type<LoadEntry>().notNull().default('total'),
  barKind: text('bar_kind').$type<BarKind>(),
  customMetricName: text('custom_metric_name'),
  notes: text('notes'),
  copiedFrom: text('copied_from'),
  archivedAt: integer('archived_at'),
  editedAt: integer('edited_at').notNull().default(0),
  rev: integer('rev').notNull().default(0),
});

export const exerciseMedia = sqliteTable('exercise_media', {
  id: text('id').primaryKey(),
  exerciseId: text('exercise_id').notNull(),
  kind: text('kind').$type<Media['kind']>().notNull(),
  width: integer('width'),
  height: integer('height'),
  position: integer('position').notNull(),
  storagePath: text('storage_path'),
  thumbnailPath: text('thumbnail_path'),
});

export const exercisePrefs = sqliteTable('exercise_prefs', {
  exerciseId: text('exercise_id').primaryKey(),
  weightUnit: text('weight_unit').$type<WeightUnit>(),
  restSeconds: integer('rest_seconds'),
  loadEntry: text('load_entry').$type<LoadEntry>(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const pinnedNotes = sqliteTable('pinned_notes', {
  id: text('id').primaryKey(),
  exerciseId: text('exercise_id').notNull(),
  content: text('content').notNull(),
  createdAt: integer('created_at').notNull(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const routineFolders = sqliteTable('routine_folders', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  position: integer('position').notNull().default(0),
  collapsed: integer('collapsed', { mode: 'boolean' }).notNull().default(false),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const routines = sqliteTable('routines', {
  id: text('id').primaryKey(),
  folderId: text('folder_id'),
  title: text('title').notNull(),
  notes: text('notes'),
  position: integer('position').notNull().default(0),
  visibility: text('visibility').$type<Visibility>().notNull().default('private'),
  sourceProgramId: text('source_program_id'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const routineExercises = sqliteTable('routine_exercises', {
  id: text('id').primaryKey(),
  routineId: text('routine_id').notNull(),
  exerciseId: text('exercise_id').notNull(),
  position: integer('position').notNull(),
  supersetGroup: integer('superset_group'),
  restSeconds: integer('rest_seconds'),
  notes: text('notes'),
});

export const routineSets = sqliteTable('routine_sets', {
  id: text('id').primaryKey(),
  routineExerciseId: text('routine_exercise_id').notNull(),
  position: integer('position').notNull(),
  setType: text('set_type').$type<SetType>().notNull().default('normal'),
  weightKg: real('weight_kg'),
  weightEntered: real('weight_entered'),
  weightUnit: text('weight_unit').$type<WeightUnit>(),
  reps: integer('reps'),
  repMin: integer('rep_min'),
  repMax: integer('rep_max'),
  durationS: integer('duration_s'),
  distanceM: real('distance_m'),
  distanceEntered: real('distance_entered'),
  distanceUnit: text('distance_unit').$type<DistanceUnit>(),
  customMetric: real('custom_metric'),
});

export const workouts = sqliteTable('workouts', {
  id: text('id').primaryKey(),
  routineId: text('routine_id'),
  trainerWorkoutId: text('trainer_workout_id'),
  title: text('title').notNull(),
  description: text('description'),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at').notNull(),
  timeZone: text('time_zone').notNull(),
  localDate: text('local_date').notNull(),
  durationS: integer('duration_s').notNull(),
  bodyWeightKg: real('body_weight_kg'),
  visibility: text('visibility').$type<Visibility>().notNull().default('private'),
  showHeartRate: integer('show_heart_rate', { mode: 'boolean' }).notNull().default(false),
  showOnGymPage: integer('show_on_gym_page', { mode: 'boolean' }).notNull().default(false),
  gymId: text('gym_id'),
  source: text('source').notNull().default('phone'),
  importBatchId: text('import_batch_id'),
  importFingerprint: text('import_fingerprint'),
  publishedAt: integer('published_at'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const workoutExercises = sqliteTable('workout_exercises', {
  id: text('id').primaryKey(),
  workoutId: text('workout_id').notNull(),
  exerciseId: text('exercise_id').notNull(),
  exerciseName: text('exercise_name').notNull(),
  exerciseType: text('exercise_type').$type<ExerciseType>().notNull(),
  equipment: text('equipment').$type<Equipment>().notNull(),
  primaryMuscle: text('primary_muscle').$type<Muscle>().notNull(),
  secondaryMuscles: text('secondary_muscles', { mode: 'json' }).$type<Muscle[]>().notNull().default([]),
  bodyweightFactor: real('bodyweight_factor').notNull().default(0),
  loadEntry: text('load_entry').$type<LoadEntry>().notNull().default('total'),
  position: integer('position').notNull(),
  supersetGroup: integer('superset_group'),
  restSeconds: integer('rest_seconds'),
  notes: text('notes'),
});

export const workoutMedia = sqliteTable('workout_media', {
  id: text('id').primaryKey(),
  workoutId: text('workout_id').notNull(),
  kind: text('kind').$type<Media['kind']>().notNull(),
  width: integer('width'),
  height: integer('height'),
  position: integer('position').notNull(),
  storagePath: text('storage_path'),
  thumbnailPath: text('thumbnail_path'),
});

export const workoutSets = sqliteTable('workout_sets', {
  id: text('id').primaryKey(),
  workoutExerciseId: text('workout_exercise_id').notNull(),
  position: integer('position').notNull(),
  setType: text('set_type').$type<SetType>().notNull().default('normal'),
  weightKg: real('weight_kg'),
  weightEntered: real('weight_entered'),
  weightUnit: text('weight_unit').$type<WeightUnit>(),
  reps: integer('reps'),
  durationS: integer('duration_s'),
  distanceM: real('distance_m'),
  distanceEntered: real('distance_entered'),
  distanceUnit: text('distance_unit').$type<DistanceUnit>(),
  customMetric: real('custom_metric'),
  rpe: real('rpe'),
  completedAt: integer('completed_at'),
});

export const bodyMeasurements = sqliteTable('body_measurements', {
  measuredOn: text('measured_on').primaryKey(),
  weightKg: real('weight_kg'),
  bodyFatPercent: real('body_fat_percent'),
  leanMassKg: real('lean_mass_kg'),
  neckCm: real('neck_cm'),
  shouldersCm: real('shoulders_cm'),
  chestCm: real('chest_cm'),
  leftBicepsCm: real('left_biceps_cm'),
  rightBicepsCm: real('right_biceps_cm'),
  leftForearmCm: real('left_forearm_cm'),
  rightForearmCm: real('right_forearm_cm'),
  abdomenCm: real('abdomen_cm'),
  waistCm: real('waist_cm'),
  hipsCm: real('hips_cm'),
  leftThighCm: real('left_thigh_cm'),
  rightThighCm: real('right_thigh_cm'),
  leftCalfCm: real('left_calf_cm'),
  rightCalfCm: real('right_calf_cm'),
  entered: text('entered', { mode: 'json' }).$type<Record<string, { value: number; unit: string }>>().notNull().default({}),
  source: text('source').notNull().default('manual'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const progressPhotos = sqliteTable('progress_photos', {
  id: text('id').primaryKey(),
  takenOn: text('taken_on').notNull(),
  pose: text('pose').notNull().default('front'),
  storagePath: text('storage_path'),
  localPath: text('local_path'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const equipmentProfiles = sqliteTable('equipment_profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  preset: text('preset').notNull().default('custom'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  equipment: text('equipment', { mode: 'json' }).$type<string[]>().notNull().default([]),
  bars: text('bars', { mode: 'json' }).$type<Bar[]>().notNull().default([]),
  plates: text('plates', { mode: 'json' }).$type<PlateStock[]>().notNull().default([]),
  dumbbells: text('dumbbells', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const trainerProfiles = sqliteTable('trainer_profiles', {
  id: text('id').primaryKey(),
  data: text('data', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const trainerExerciseRules = sqliteTable('trainer_exercise_rules', {
  exerciseId: text('exercise_id').primaryKey(),
  rule: text('rule').notNull(),
  replacementId: text('replacement_id'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const trainerPrograms = sqliteTable('trainer_programs', {
  id: text('id').primaryKey(),
  status: text('status').notNull(),
  inputs: text('inputs', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  seed: integer('seed').notNull(),
  rulesVersion: integer('rules_version').notNull(),
  startedAt: integer('started_at').notNull(),
  endedAt: integer('ended_at'),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const trainerWorkouts = sqliteTable('trainer_workouts', {
  id: text('id').primaryKey(),
  programId: text('program_id').notNull(),
  position: integer('position').notNull(),
  status: text('status').notNull().default('planned'),
  title: text('title').notNull(),
  plan: text('plan', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const importBatches = sqliteTable('import_batches', {
  id: text('id').primaryKey(),
  source: text('source').notNull(),
  fileHash: text('file_hash').notNull(),
  workoutsAdded: integer('workouts_added').notNull().default(0),
  workoutsSkipped: integer('workouts_skipped').notNull().default(0),
  rowsRejected: integer('rows_rejected').notNull().default(0),
  undoneAt: integer('undone_at'),
  createdAt: integer('created_at').notNull(),
  editedAt: integer('edited_at').notNull(),
  rev: integer('rev').notNull().default(0),
});

export const importExerciseMaps = sqliteTable('import_exercise_maps', {
  source: text('source').notNull(),
  sourceName: text('source_name').notNull(),
  exerciseId: text('exercise_id').notNull(),
}, (t) => [primaryKey({ columns: [t.source, t.sourceName] })]);

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  document: text('document', { mode: 'json' }).$type<Session>().notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const sessionCommands = sqliteTable('session_commands', {
  id: text('id').primaryKey(),
  appliedAt: integer('applied_at').notNull(),
});
