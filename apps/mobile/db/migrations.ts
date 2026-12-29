/**
 * The phone's database, mirroring the synced tables of replica/schema.sql. Forward only: never edit a
 * released migration, add the next one. Times are milliseconds since 1970; days are YYYY-MM-DD.
 */
export interface Migration { version: number; sql: string }

const v1 = `
CREATE TABLE meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);

-- One row per item waiting to be sent. Changing an item again replaces its row but keeps its place.
CREATE TABLE outbox (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  mutation_id TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  entity_key TEXT NOT NULL,
  op TEXT NOT NULL CHECK (op IN ('upsert', 'delete')),
  base_rev INTEGER NOT NULL DEFAULT 0,
  edited_at INTEGER NOT NULL,
  refused TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  UNIQUE (kind, entity_key)
);

CREATE TABLE user_settings (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'me'),
  weight_unit TEXT NOT NULL, distance_unit TEXT NOT NULL, body_unit TEXT NOT NULL,
  first_weekday INTEGER NOT NULL, theme TEXT NOT NULL, locale TEXT,
  default_rest_seconds INTEGER NOT NULL, previous_values_mode TEXT NOT NULL,
  count_warmups INTEGER NOT NULL, show_rpe INTEGER NOT NULL, smart_superset_scroll INTEGER NOT NULL,
  keep_awake INTEGER NOT NULL, live_pr_banner INTEGER NOT NULL, inline_stopwatch INTEGER NOT NULL,
  later_sets_follow INTEGER NOT NULL, plate_calculator INTEGER NOT NULL,
  timer_sound TEXT NOT NULL, timer_volume TEXT NOT NULL, tick_volume TEXT NOT NULL, pr_volume TEXT NOT NULL,
  warmup_steps TEXT NOT NULL, rounding TEXT NOT NULL,
  default_workout_visibility TEXT NOT NULL, show_heart_rate_default INTEGER NOT NULL,
  show_on_gym_pages INTEGER NOT NULL, back_up_progress_photos INTEGER NOT NULL,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE profile_private (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'me'),
  sex TEXT, birth_date TEXT, height_cm REAL, min_age_confirmed_at INTEGER, health_notice_accepted_at INTEGER,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE exercises (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT UNIQUE,
  name TEXT NOT NULL, aliases TEXT NOT NULL DEFAULT '[]',
  type TEXT NOT NULL, equipment TEXT NOT NULL,
  primary_muscle TEXT NOT NULL, secondary_muscles TEXT NOT NULL DEFAULT '[]',
  bodyweight_factor REAL NOT NULL DEFAULT 0,
  load_entry TEXT NOT NULL DEFAULT 'total',
  bar_kind TEXT, custom_metric_name TEXT, notes TEXT, copied_from TEXT,
  archived_at INTEGER,
  edited_at INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE exercise_prefs (
  exercise_id TEXT PRIMARY KEY NOT NULL REFERENCES exercises(id),
  weight_unit TEXT, rest_seconds INTEGER, load_entry TEXT,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE pinned_notes (
  id TEXT PRIMARY KEY NOT NULL,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL, edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX pinned_notes_exercise ON pinned_notes (exercise_id);

CREATE TABLE routine_folders (
  id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0,
  collapsed INTEGER NOT NULL DEFAULT 0,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE routines (
  id TEXT PRIMARY KEY NOT NULL,
  folder_id TEXT REFERENCES routine_folders(id) ON DELETE SET NULL,
  title TEXT NOT NULL, notes TEXT, position INTEGER NOT NULL DEFAULT 0,
  visibility TEXT NOT NULL DEFAULT 'private', source_program_id TEXT,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX routines_folder ON routines (folder_id, position);

CREATE TABLE routine_exercises (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  position INTEGER NOT NULL, superset_group INTEGER, rest_seconds INTEGER, notes TEXT
);
CREATE INDEX routine_exercises_parent ON routine_exercises (routine_id, position);

CREATE TABLE routine_sets (
  id TEXT PRIMARY KEY NOT NULL,
  routine_exercise_id TEXT NOT NULL REFERENCES routine_exercises(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, set_type TEXT NOT NULL DEFAULT 'normal',
  weight_kg REAL, weight_entered REAL, weight_unit TEXT,
  reps INTEGER, rep_min INTEGER, rep_max INTEGER, duration_s INTEGER,
  distance_m REAL, distance_entered REAL, distance_unit TEXT, custom_metric REAL
);
CREATE INDEX routine_sets_parent ON routine_sets (routine_exercise_id, position);

CREATE TABLE workouts (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT, trainer_workout_id TEXT,
  title TEXT NOT NULL, description TEXT,
  started_at INTEGER NOT NULL, ended_at INTEGER NOT NULL, time_zone TEXT NOT NULL, local_date TEXT NOT NULL,
  duration_s INTEGER NOT NULL, body_weight_kg REAL,
  visibility TEXT NOT NULL DEFAULT 'private', show_heart_rate INTEGER NOT NULL DEFAULT 0,
  show_on_gym_page INTEGER NOT NULL DEFAULT 0, gym_id TEXT,
  source TEXT NOT NULL DEFAULT 'phone', import_batch_id TEXT, import_fingerprint TEXT, published_at INTEGER,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX workouts_history ON workouts (started_at DESC);
CREATE INDEX workouts_calendar ON workouts (local_date);
CREATE UNIQUE INDEX workouts_no_double_import ON workouts (import_fingerprint) WHERE import_fingerprint IS NOT NULL;

CREATE TABLE workout_exercises (
  id TEXT PRIMARY KEY NOT NULL,
  workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id),
  exercise_name TEXT NOT NULL, exercise_type TEXT NOT NULL, equipment TEXT NOT NULL,
  primary_muscle TEXT NOT NULL, secondary_muscles TEXT NOT NULL DEFAULT '[]',
  bodyweight_factor REAL NOT NULL DEFAULT 0, load_entry TEXT NOT NULL DEFAULT 'total',
  position INTEGER NOT NULL, superset_group INTEGER, rest_seconds INTEGER, notes TEXT
);
CREATE INDEX workout_exercises_parent ON workout_exercises (workout_id, position);
CREATE INDEX workout_exercises_history ON workout_exercises (exercise_id);

CREATE TABLE workout_sets (
  id TEXT PRIMARY KEY NOT NULL,
  workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, set_type TEXT NOT NULL DEFAULT 'normal',
  weight_kg REAL, weight_entered REAL, weight_unit TEXT, reps INTEGER, duration_s INTEGER,
  distance_m REAL, distance_entered REAL, distance_unit TEXT, custom_metric REAL, rpe REAL,
  completed_at INTEGER
);
CREATE INDEX workout_sets_parent ON workout_sets (workout_exercise_id, position);

CREATE TABLE body_measurements (
  measured_on TEXT PRIMARY KEY NOT NULL,
  weight_kg REAL, body_fat_percent REAL, lean_mass_kg REAL, neck_cm REAL, shoulders_cm REAL, chest_cm REAL,
  left_biceps_cm REAL, right_biceps_cm REAL, left_forearm_cm REAL, right_forearm_cm REAL,
  abdomen_cm REAL, waist_cm REAL, hips_cm REAL, left_thigh_cm REAL, right_thigh_cm REAL,
  left_calf_cm REAL, right_calf_cm REAL,
  entered TEXT NOT NULL DEFAULT '{}', source TEXT NOT NULL DEFAULT 'manual',
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE progress_photos (
  id TEXT PRIMARY KEY NOT NULL, taken_on TEXT NOT NULL, pose TEXT NOT NULL DEFAULT 'front',
  storage_path TEXT, local_path TEXT,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0,
  UNIQUE (taken_on, pose)
);

CREATE TABLE equipment_profiles (
  id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, preset TEXT NOT NULL DEFAULT 'custom',
  is_default INTEGER NOT NULL DEFAULT 0, equipment TEXT NOT NULL DEFAULT '[]',
  bars TEXT NOT NULL DEFAULT '[]', plates TEXT NOT NULL DEFAULT '[]', dumbbells TEXT NOT NULL DEFAULT '[]',
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE trainer_profiles (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'me'), data TEXT NOT NULL,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE trainer_exercise_rules (
  exercise_id TEXT PRIMARY KEY NOT NULL REFERENCES exercises(id), rule TEXT NOT NULL,
  replacement_id TEXT REFERENCES exercises(id),
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE trainer_programs (
  id TEXT PRIMARY KEY NOT NULL, status TEXT NOT NULL, inputs TEXT NOT NULL, seed INTEGER NOT NULL,
  rules_version INTEGER NOT NULL, started_at INTEGER NOT NULL, ended_at INTEGER,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE trainer_workouts (
  id TEXT PRIMARY KEY NOT NULL,
  program_id TEXT NOT NULL REFERENCES trainer_programs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'planned', title TEXT NOT NULL, plan TEXT NOT NULL,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE import_batches (
  id TEXT PRIMARY KEY NOT NULL, source TEXT NOT NULL, file_hash TEXT NOT NULL,
  workouts_added INTEGER NOT NULL DEFAULT 0, workouts_skipped INTEGER NOT NULL DEFAULT 0,
  rows_rejected INTEGER NOT NULL DEFAULT 0, undone_at INTEGER, created_at INTEGER NOT NULL,
  edited_at INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE import_exercise_maps (
  source TEXT NOT NULL, source_name TEXT NOT NULL, exercise_id TEXT NOT NULL REFERENCES exercises(id),
  PRIMARY KEY (source, source_name)
);

-- The workout in progress: one document in one row, so every change is one atomic write.
CREATE TABLE session (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'current'),
  document TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Commands from the lock screen and watches that have been applied, so repeats change nothing.
CREATE TABLE session_commands (id TEXT PRIMARY KEY NOT NULL, applied_at INTEGER NOT NULL);
`;

/** Milestone 2: photos and videos, vibration, and a second workout being edited: a past one, apart from the running one. */
const v2 = `
CREATE TABLE workout_media (
  id TEXT PRIMARY KEY NOT NULL,
  workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, width INTEGER, height INTEGER, position INTEGER NOT NULL,
  -- Null until the file is on the server.
  storage_path TEXT, thumbnail_path TEXT
);
CREATE INDEX workout_media_workout ON workout_media (workout_id, position);

ALTER TABLE user_settings ADD COLUMN vibrate INTEGER NOT NULL DEFAULT 1;

CREATE TABLE session_2 (
  id TEXT PRIMARY KEY NOT NULL CHECK (id IN ('current', 'past')),
  document TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
INSERT INTO session_2 SELECT id, document, updated_at FROM session;
DROP TABLE session;
ALTER TABLE session_2 RENAME TO session;
`;

/** Milestone 3: a picture of an own exercise, and a routine in the editor. */
const v3 = `
CREATE TABLE exercise_media (
  id TEXT PRIMARY KEY NOT NULL,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, width INTEGER, height INTEGER, position INTEGER NOT NULL,
  storage_path TEXT, thumbnail_path TEXT
);
CREATE INDEX exercise_media_exercise ON exercise_media (exercise_id, position);
CREATE INDEX workouts_routine ON workouts (routine_id, started_at);

CREATE TABLE session_3 (
  id TEXT PRIMARY KEY NOT NULL CHECK (id IN ('current', 'past', 'routine')),
  document TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
INSERT INTO session_3 SELECT id, document, updated_at FROM session;
DROP TABLE session;
ALTER TABLE session_3 RENAME TO session;
`;

export const MIGRATIONS: Migration[] = [{ version: 1, sql: v1 }, { version: 2, sql: v2 }, { version: 3, sql: v3 }];
export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1]!.version;
