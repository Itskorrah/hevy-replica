-- Server schema for the strength-training tracker.
-- Target: PostgreSQL 17 on Supabase. Explained in replica/architecture.md.
--
-- Rules that hold everywhere in this file
--   1. Base tables that hold a person's training data are readable by that person only.
--      Everybody else reads through the "visible_*" views, which hide private columns.
--   2. Clients never write synced tables directly. They call the sync functions
--      (Stage 5), which run on the server. No write grant means no write.
--   3. Every synced root row carries "rev", a per-user counter. Clients pull by rev.
--   4. Derived numbers (volume, records) live in their own tables and can be rebuilt.
--   5. Weights are kilograms, lengths metres or centimetres, times UTC.
--      The number and unit the person typed are stored next to the metric value.
--   6. Tables in "private" are reachable by the server only.
--
-- Supabase provides: schemas auth, storage and extensions, auth.uid(), and the roles
-- anon, authenticated and service_role. For plain PostgreSQL see schema-test/shim.sql.

begin;

create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon, service_role;

-- Supabase grants everything on new public tables by default. Start from nothing.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------------------
-- Value lists
-- ---------------------------------------------------------------------------

create domain public.exercise_type as text check (value in (
  'weight_reps', 'reps_only', 'bodyweight_plus', 'bodyweight_minus',
  'duration', 'weight_duration', 'distance_duration', 'weight_distance',
  'custom_metric'));

create domain public.muscle as text check (value in (
  'abdominals', 'shoulders', 'biceps', 'triceps', 'forearms', 'quadriceps',
  'hamstrings', 'calves', 'glutes', 'abductors', 'adductors', 'lats',
  'upper_back', 'traps', 'lower_back', 'chest', 'cardio', 'neck',
  'full_body', 'other'));

create domain public.equipment as text check (value in (
  'none', 'barbell', 'dumbbell', 'kettlebell', 'machine', 'plate',
  'resistance_band', 'suspension', 'other'));

create domain public.set_type as text check (value in ('normal', 'warmup', 'failure', 'drop'));
create domain public.visibility as text check (value in ('private', 'followers', 'everyone'));
create domain public.weight_unit as text check (value in ('kg', 'lb'));
create domain public.distance_unit as text check (value in ('km', 'mi', 'm', 'yd', 'ft'));
create domain public.rpe as numeric(3,1) check (value in (6, 7, 7.5, 8, 8.5, 9, 9.5, 10));

-- ---------------------------------------------------------------------------
-- Shared trigger functions that need no tables yet
-- ---------------------------------------------------------------------------

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table private.reserved_usernames (
  username text primary key check (username = lower(username))
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique
    check (username ~ '^[a-z0-9_.]{3,30}$'),
  display_name text not null default '' check (char_length(display_name) <= 60),
  bio text not null default '' check (char_length(bio) <= 300),
  link_url text check (link_url ~ '^https?://' and char_length(link_url) <= 300),
  avatar_path text,
  -- Social features are off until the person turns them on, and private after that.
  social_enabled boolean not null default false,
  is_private boolean not null default true,
  hide_from_suggestions boolean not null default true,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_username_trgm on public.profiles using gin (username extensions.gin_trgm_ops);
create index profiles_name_trgm on public.profiles using gin (display_name extensions.gin_trgm_ops);

-- Kept apart from profiles so that no profile query can expose it.
create table public.profile_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  sex text check (sex in ('female', 'male', 'unspecified')),
  birth_date date check (birth_date > date '1900-01-01'),
  height_cm numeric(5,1) check (height_cm between 50 and 280),
  min_age_confirmed_at timestamptz,
  health_notice_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0
);

create table public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  weight_unit public.weight_unit not null default 'kg',
  distance_unit public.distance_unit not null default 'km',
  body_unit text not null default 'cm' check (body_unit in ('cm', 'in')),
  first_weekday smallint not null default 1 check (first_weekday between 0 and 6),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  locale text check (char_length(locale) <= 20),
  default_rest_seconds integer not null default 90 check (default_rest_seconds between 0 and 3600),
  previous_values_mode text not null default 'any_workout'
    check (previous_values_mode in ('any_workout', 'same_routine')),
  count_warmups boolean not null default false,
  show_rpe boolean not null default false,
  smart_superset_scroll boolean not null default true,
  keep_awake boolean not null default true,
  live_pr_banner boolean not null default true,
  inline_stopwatch boolean not null default true,
  -- Changing a value also changes later unticked sets that held the same carried-over one.
  later_sets_follow boolean not null default true,
  plate_calculator boolean not null default true,
  timer_sound text not null default 'default' check (char_length(timer_sound) <= 40),
  vibrate boolean not null default true,
  timer_volume text not null default 'high' check (timer_volume in ('off', 'low', 'normal', 'high')),
  tick_volume text not null default 'normal' check (tick_volume in ('off', 'low', 'normal', 'high')),
  pr_volume text not null default 'normal' check (pr_volume in ('off', 'low', 'normal', 'high')),
  warmup_steps jsonb not null default '[]' check (jsonb_typeof(warmup_steps) = 'array'),
  rounding jsonb not null default '{}' check (jsonb_typeof(rounding) = 'object'),
  default_workout_visibility public.visibility not null default 'private',
  show_heart_rate_default boolean not null default false,
  show_on_gym_pages boolean not null default false,
  back_up_progress_photos boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0
);

-- ---------------------------------------------------------------------------
-- Sync bookkeeping
-- ---------------------------------------------------------------------------

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'watchos', 'wearos', 'web')),
  model text check (char_length(model) <= 80),
  app_version text check (char_length(app_version) <= 40),
  push_token text unique,
  last_pulled_rev bigint not null default 0,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index devices_user on public.devices (user_id);

-- One row per person. Updating it takes a row lock that lasts until commit, so the
-- writes of one person are serialised and a reader can never skip a revision.
create table public.sync_state (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  rev bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table public.sync_tombstones (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (char_length(kind) <= 40),
  entity_key text not null check (char_length(entity_key) <= 100),
  rev bigint not null,
  deleted_at timestamptz not null default now(),
  primary key (user_id, kind, entity_key)
);
create index sync_tombstones_pull on public.sync_tombstones (user_id, rev);

-- The version that lost when two devices changed the same item. Kept 30 days.
create table public.sync_conflicts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (char_length(kind) <= 40),
  entity_key text not null check (char_length(entity_key) <= 100),
  losing_version jsonb not null,
  losing_device_id uuid references public.devices(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index sync_conflicts_user on public.sync_conflicts (user_id, created_at desc);
create index sync_conflicts_device on public.sync_conflicts (losing_device_id);

-- Makes a repeated push harmless.
create table private.sync_mutations (
  user_id uuid not null references public.profiles(id) on delete cascade,
  mutation_id uuid not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, mutation_id)
);
create index sync_mutations_age on private.sync_mutations (created_at);

create function private.next_rev(p_user uuid) returns bigint
language sql security definer set search_path = '' as $$
  -- No row for an account that is being deleted; the caller then keeps its old rev.
  insert into public.sync_state as s (user_id, rev)
  select p_user, 1 where exists (select 1 from public.profiles where id = p_user)
  on conflict (user_id) do update set rev = s.rev + 1, updated_at = now()
  returning s.rev
$$;

create function private.stamp_rev() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at := now();
  if new.user_id is not null then
    new.rev := coalesce(private.next_rev(new.user_id), new.rev);
  end if;
  return new;
end $$;

-- Arguments: kind, name of the key column.
create function private.write_tombstone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- When the whole account is being deleted the profile is already gone.
  if old.user_id is null
     or not exists (select 1 from public.profiles where id = old.user_id) then
    return null;
  end if;
  insert into public.sync_tombstones (user_id, kind, entity_key, rev)
  values (old.user_id, tg_argv[0], to_jsonb(old) ->> tg_argv[1], private.next_rev(old.user_id))
  on conflict (user_id, kind, entity_key)
    do update set rev = excluded.rev, deleted_at = now();
  return null;
end $$;

-- ---------------------------------------------------------------------------
-- Exercises
-- ---------------------------------------------------------------------------

-- user_id is null for built-in exercises, which ship with the app under the same ids.
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  slug text unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  name text not null check (char_length(name) between 1 and 120),
  type public.exercise_type not null,
  equipment public.equipment not null default 'none',
  primary_muscle public.muscle not null,
  secondary_muscles public.muscle[] not null default '{}' check (cardinality(secondary_muscles) <= 10),
  -- Share of body weight that counts as load. 1 for pull-ups; 0 where it is ignored.
  bodyweight_factor numeric(4,3) not null default 0 check (bodyweight_factor between 0 and 1),
  -- How a dumbbell weight is typed: one bell or both together.
  load_entry text not null default 'total' check (load_entry in ('total', 'per_side')),
  bar_kind text check (bar_kind in ('standard', 'ez', 'short', 'trap')),
  custom_metric_name text check (custom_metric_name in ('steps', 'floors')),
  movement_pattern text check (char_length(movement_pattern) <= 40),
  level text check (level in ('beginner', 'intermediate', 'advanced')),
  trainer_eligible boolean not null default false,
  avoid_with_injuries text[] not null default '{}',
  leaderboard_eligible boolean not null default false,
  notes text check (char_length(notes) <= 2000),
  copied_from uuid references public.exercises(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  constraint built_in_has_slug check ((user_id is null) = (slug is not null)),
  constraint custom_never_on_leaderboard check (user_id is null or not leaderboard_eligible),
  constraint custom_ignores_body_weight check (user_id is null or bodyweight_factor = 0),
  constraint custom_metric_named check ((type = 'custom_metric') = (custom_metric_name is not null)),
  constraint primary_not_secondary check (not (primary_muscle = any (secondary_muscles)))
);
create index exercises_owner_rev on public.exercises (user_id, rev);
create index exercises_copied_from on public.exercises (copied_from);

create table public.exercise_translations (
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  locale text not null check (char_length(locale) <= 20),
  name text not null check (char_length(name) between 1 and 120),
  aliases text[] not null default '{}',
  instructions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (exercise_id, locale)
);

-- Built-in media must say where it came from. Custom media belongs to its owner.
create table public.exercise_media (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('image', 'video', 'animation')),
  storage_path text not null,
  thumbnail_path text,
  width integer check (width between 1 and 20000),
  height integer check (height between 1 and 20000),
  position smallint not null default 0,
  license text,
  source text,
  attribution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint built_in_media_has_origin
    check (user_id is not null or (license is not null and source is not null))
);
create index exercise_media_exercise on public.exercise_media (exercise_id, position);
create index exercise_media_user on public.exercise_media (user_id);

create table public.exercise_prefs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  weight_unit public.weight_unit,
  rest_seconds integer check (rest_seconds between 0 and 3600),
  -- How this person types the weight. Null follows the exercise.
  load_entry text check (load_entry in ('total', 'per_side')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  primary key (user_id, exercise_id)
);
create index exercise_prefs_pull on public.exercise_prefs (user_id, rev);
create index exercise_prefs_exercise on public.exercise_prefs (exercise_id);

create table public.pinned_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0
);
create index pinned_notes_pull on public.pinned_notes (user_id, rev);
create index pinned_notes_exercise on public.pinned_notes (exercise_id);

-- An exercise used in someone's data must be built in or their own.
create function private.check_exercise_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.exercise_id is not null and not exists (
    select 1 from public.exercises e
    where e.id = new.exercise_id and (e.user_id is null or e.user_id = new.user_id)
  ) then
    raise exception 'exercise % is not available to this user', new.exercise_id
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Routines
-- ---------------------------------------------------------------------------

create table public.routine_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id)
);
create index routine_folders_pull on public.routine_folders (user_id, rev);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  folder_id uuid,
  title text not null check (char_length(title) between 1 and 100),
  notes text check (char_length(notes) <= 4000),
  position integer not null default 0,
  visibility public.visibility not null default 'private',
  source_program_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id),
  -- Deleting a folder keeps its routines and moves them out of it.
  foreign key (user_id, folder_id) references public.routine_folders (user_id, id)
    on delete set null (folder_id)
);
create index routines_pull on public.routines (user_id, rev);
create index routines_folder on public.routines (user_id, folder_id, position);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  routine_id uuid not null,
  -- Refuses to delete an exercise that is in use. Checked at commit, because deleting
  -- an account removes the exercise and its uses in the same transaction.
  exercise_id uuid not null references public.exercises(id)
    on delete no action deferrable initially deferred,
  position smallint not null check (position >= 0),
  superset_group smallint check (superset_group between 0 and 50),
  rest_seconds integer check (rest_seconds between 0 and 3600),
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (routine_id, position) deferrable initially deferred,
  foreign key (user_id, routine_id) references public.routines (user_id, id) on delete cascade
);
create index routine_exercises_parent on public.routine_exercises (user_id, routine_id);
create index routine_exercises_exercise on public.routine_exercises (exercise_id);

create table public.routine_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  routine_exercise_id uuid not null,
  position smallint not null check (position between 0 and 299),
  set_type public.set_type not null default 'normal',
  weight_kg numeric(9,4) check (weight_kg between 0 and 5000),
  weight_entered numeric(8,3) check (weight_entered >= 0),
  weight_unit public.weight_unit,
  reps smallint check (reps between 1 and 9999),
  rep_min smallint check (rep_min between 1 and 9999),
  rep_max smallint check (rep_max between 1 and 9999),
  duration_s integer check (duration_s between 0 and 86400),
  distance_m numeric(10,2) check (distance_m between 0 and 1000000),
  distance_entered numeric(10,3) check (distance_entered >= 0),
  distance_unit public.distance_unit,
  custom_metric numeric(10,2) check (custom_metric >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (routine_exercise_id, position) deferrable initially deferred,
  foreign key (user_id, routine_exercise_id)
    references public.routine_exercises (user_id, id) on delete cascade,
  constraint range_or_single check (reps is null or (rep_min is null and rep_max is null)),
  constraint range_complete check ((rep_min is null) = (rep_max is null)),
  constraint range_ordered check (rep_max >= rep_min),
  constraint weight_has_unit check ((weight_entered is null) = (weight_unit is null)),
  constraint distance_has_unit check ((distance_entered is null) = (distance_unit is null))
);
create index routine_sets_parent on public.routine_sets (user_id, routine_exercise_id);

-- ---------------------------------------------------------------------------
-- Library content (ours, read only)
-- ---------------------------------------------------------------------------

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  kind text not null check (kind in ('program', 'routine')),
  category text check (char_length(category) <= 40),
  title text not null check (char_length(title) <= 120),
  description text not null default '',
  level text check (level in ('beginner', 'intermediate', 'advanced')),
  goal text check (goal in ('build_muscle', 'gain_strength', 'lose_fat', 'general')),
  equipment_preset text check (equipment_preset in ('none', 'dumbbells', 'home', 'garage', 'gym')),
  featured_rank smallint,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index programs_browse on public.programs (kind, category, featured_rank) where published_at is not null;

create table public.program_routines (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  position smallint not null check (position >= 0),
  title text not null check (char_length(title) <= 120),
  -- Same shape as a synced routine: exercises with sets, rep ranges, rest and notes.
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, position)
);

alter table public.routines
  add constraint routines_source_program foreign key (source_program_id)
  references public.programs(id) on delete set null;
create index routines_source_program_idx on public.routines (source_program_id);

-- ---------------------------------------------------------------------------
-- Trainer (rules run on the device; plans sync like any other item)
-- ---------------------------------------------------------------------------

-- Used by the plate calculator and by Trainer.
create table public.equipment_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  preset text not null default 'custom' check (preset in ('home', 'garage', 'commercial', 'large', 'custom')),
  is_default boolean not null default false,
  equipment text[] not null default '{}',
  bars jsonb not null default '[]' check (jsonb_typeof(bars) = 'array'),
  plates jsonb not null default '[]' check (jsonb_typeof(plates) = 'array'),
  dumbbells jsonb not null default '[]' check (jsonb_typeof(dumbbells) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id)
);
create index equipment_profiles_pull on public.equipment_profiles (user_id, rev);

create table public.trainer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  goal text not null check (goal in ('build_muscle', 'gain_strength', 'lose_fat')),
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  days_per_week smallint not null check (days_per_week between 1 and 6),
  session_minutes smallint not null check (session_minutes between 15 and 180),
  split text not null check (split in ('full_body', 'upper_lower', 'push_pull_legs', 'push_pull_legs_upper_lower')),
  equipment_profile_id uuid,
  focus_muscle public.muscle,
  variety text not null default 'balanced' check (variety in ('consistent', 'balanced', 'variable')),
  rest_length text not null default 'medium' check (rest_length in ('short', 'medium', 'long')),
  cardio text not null default 'none' check (cardio in ('none', 'some', 'more')),
  deload_enabled boolean not null default false,
  injuries text[] not null default '{}',
  injury_mode text not null default 'avoid' check (injury_mode in ('avoid', 'warn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  foreign key (user_id, equipment_profile_id) references public.equipment_profiles (user_id, id)
    on delete set null (equipment_profile_id)
);
create index trainer_profiles_equipment on public.trainer_profiles (user_id, equipment_profile_id);

create table public.trainer_exercise_rules (
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  rule text not null check (rule in ('never', 'replace')),
  replacement_id uuid references public.exercises(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  primary key (user_id, exercise_id),
  constraint replacement_when_replacing check ((rule = 'replace') = (replacement_id is not null))
);
create index trainer_rules_pull on public.trainer_exercise_rules (user_id, rev);
create index trainer_rules_exercise on public.trainer_exercise_rules (exercise_id);
create index trainer_rules_replacement on public.trainer_exercise_rules (replacement_id);

create table public.trainer_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'ended')),
  -- Same inputs, seed and rules version always give the same program.
  inputs jsonb not null,
  seed bigint not null,
  rules_version integer not null check (rules_version > 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id),
  constraint ended_has_date check ((status = 'ended') = (ended_at is not null))
);
create unique index trainer_programs_one_active on public.trainer_programs (user_id) where status = 'active';
create index trainer_programs_pull on public.trainer_programs (user_id, rev);

create table public.trainer_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  program_id uuid not null,
  position integer not null check (position >= 0),
  status text not null default 'planned' check (status in ('planned', 'done', 'skipped')),
  title text not null check (char_length(title) <= 120),
  plan jsonb not null check (jsonb_typeof(plan) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id),
  foreign key (user_id, program_id) references public.trainer_programs (user_id, id) on delete cascade
);
create index trainer_workouts_program on public.trainer_workouts (user_id, program_id, position);
create index trainer_workouts_pull on public.trainer_workouts (user_id, rev);

-- ---------------------------------------------------------------------------
-- Gyms (a could-have; the workout column exists from the start)
-- ---------------------------------------------------------------------------

create table public.gyms (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  city text check (char_length(city) <= 120),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  provider text check (char_length(provider) <= 40),
  provider_ref text check (char_length(provider_ref) <= 200),
  lat numeric(8,5) check (lat between -90 and 90),
  lng numeric(8,5) check (lng between -180 and 180),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index gyms_created_by on public.gyms (created_by);
create index gyms_place on public.gyms (lat, lng);
create index gyms_name_trgm on public.gyms using gin (name extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Workouts
-- ---------------------------------------------------------------------------

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (char_length(source) <= 40),
  file_hash text not null check (char_length(file_hash) <= 100),
  workouts_added integer not null default 0 check (workouts_added >= 0),
  workouts_skipped integer not null default 0 check (workouts_skipped >= 0),
  rows_rejected integer not null default 0 check (rows_rejected >= 0),
  undone_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id)
);
create index import_batches_pull on public.import_batches (user_id, rev);

-- Remembers which exercise a name from another app stands for.
create table public.import_exercise_maps (
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (char_length(source) <= 40),
  source_name text not null check (char_length(source_name) <= 200),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, source, source_name)
);
create index import_maps_exercise on public.import_exercise_maps (exercise_id);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  routine_id uuid,
  trainer_workout_id uuid,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 4000),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  -- The calendar and the streak use the day it was where the person trained.
  time_zone text not null check (char_length(time_zone) <= 64),
  local_date date not null,
  -- Active time without pauses, so it can be shorter than end minus start.
  duration_s integer not null check (duration_s between 0 and 86400),
  -- Snapshot, so later weigh-ins never change old volume. Null means unknown.
  body_weight_kg numeric(6,3) check (body_weight_kg between 20 and 500),
  visibility public.visibility not null default 'private',
  show_heart_rate boolean not null default false,
  show_on_gym_page boolean not null default false,
  gym_id uuid references public.gyms(id) on delete set null,
  source text not null default 'phone' check (source in ('phone', 'watch', 'manual', 'import', 'web')),
  import_batch_id uuid,
  import_fingerprint text check (char_length(import_fingerprint) <= 100),
  -- Null keeps imported and backdated workouts out of followers' feeds.
  published_at timestamptz,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, id),
  foreign key (user_id, routine_id) references public.routines (user_id, id)
    on delete set null (routine_id),
  foreign key (user_id, trainer_workout_id) references public.trainer_workouts (user_id, id)
    on delete set null (trainer_workout_id),
  foreign key (user_id, import_batch_id) references public.import_batches (user_id, id)
    on delete set null (import_batch_id),
  constraint ends_after_start check (ended_at >= started_at)
);
create index workouts_pull on public.workouts (user_id, rev);
create index workouts_history on public.workouts (user_id, started_at desc);
create index workouts_calendar on public.workouts (user_id, local_date);
create index workouts_routine on public.workouts (user_id, routine_id);
create index workouts_trainer on public.workouts (user_id, trainer_workout_id);
create index workouts_batch on public.workouts (user_id, import_batch_id);
create index workouts_gym on public.workouts (gym_id, started_at desc);
create index workouts_feed on public.workouts (user_id, published_at desc)
  where published_at is not null and visibility <> 'private';
create index workouts_discover on public.workouts (published_at desc)
  where published_at is not null and visibility = 'everyone' and hidden_at is null;
create unique index workouts_no_double_import on public.workouts (user_id, import_fingerprint)
  where import_fingerprint is not null;

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workout_id uuid not null,
  -- Refuses to delete an exercise that is in use. Checked at commit, because deleting
  -- an account removes the exercise and its uses in the same transaction.
  exercise_id uuid not null references public.exercises(id)
    on delete no action deferrable initially deferred,
  -- What the exercise was when it was logged. Viewers see this for custom exercises,
  -- and history keeps its meaning if the exercise is edited later.
  exercise_name text not null check (char_length(exercise_name) between 1 and 120),
  exercise_type public.exercise_type not null,
  equipment public.equipment not null default 'none',
  primary_muscle public.muscle not null,
  secondary_muscles public.muscle[] not null default '{}',
  bodyweight_factor numeric(4,3) not null default 0 check (bodyweight_factor between 0 and 1),
  -- What the typed weight meant that day: one dumbbell ('per_side') or everything lifted ('total').
  load_entry text not null default 'total' check (load_entry in ('total', 'per_side')),
  position smallint not null check (position >= 0),
  superset_group smallint check (superset_group between 0 and 50),
  rest_seconds integer check (rest_seconds between 0 and 3600),
  notes text check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (workout_id, position) deferrable initially deferred,
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade
);
create index workout_exercises_parent on public.workout_exercises (user_id, workout_id);
create index workout_exercises_history on public.workout_exercises (user_id, exercise_id);
create index workout_exercises_exercise on public.workout_exercises (exercise_id);

create table public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workout_exercise_id uuid not null,
  position smallint not null check (position between 0 and 299),
  set_type public.set_type not null default 'normal',
  -- Added weight for bodyweight_plus, assistance for bodyweight_minus.
  weight_kg numeric(9,4) check (weight_kg between 0 and 5000),
  weight_entered numeric(8,3) check (weight_entered >= 0),
  weight_unit public.weight_unit,
  reps smallint check (reps between 0 and 9999),
  duration_s integer check (duration_s between 0 and 86400),
  distance_m numeric(10,2) check (distance_m between 0 and 1000000),
  distance_entered numeric(10,3) check (distance_entered >= 0),
  distance_unit public.distance_unit,
  custom_metric numeric(10,2) check (custom_metric >= 0),
  rpe public.rpe,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (workout_exercise_id, position) deferrable initially deferred,
  foreign key (user_id, workout_exercise_id)
    references public.workout_exercises (user_id, id) on delete cascade,
  constraint something_logged check (
    reps is not null or duration_s is not null or distance_m is not null or custom_metric is not null),
  -- A failed first rep can be logged as 0, but only as a failure set.
  constraint zero_reps_only_on_failure check (reps is null or reps > 0 or set_type = 'failure'),
  constraint weight_has_unit check ((weight_entered is null) = (weight_unit is null)),
  constraint distance_has_unit check ((distance_entered is null) = (distance_unit is null))
);
create index workout_sets_parent on public.workout_sets (user_id, workout_exercise_id);

create table public.workout_media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  workout_id uuid not null,
  kind text not null check (kind in ('image', 'video')),
  storage_path text not null unique,
  thumbnail_path text,
  width integer check (width > 0),
  height integer check (height > 0),
  -- Three items at most, one of them a video.
  position smallint not null check (position between 0 and 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workout_id, position) deferrable initially deferred,
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade
);
create index workout_media_parent on public.workout_media (user_id, workout_id);
create unique index workout_media_one_video on public.workout_media (workout_id) where kind = 'video';

create table public.workout_heart_rate (
  workout_id uuid primary key,
  user_id uuid not null,
  source text not null check (source in ('healthkit', 'health_connect', 'bluetooth', 'watch')),
  average_bpm smallint check (average_bpm between 20 and 260),
  max_bpm smallint check (max_bpm between 20 and 260),
  active_kcal numeric(7,1) check (active_kcal between 0 and 20000),
  -- [[seconds from start, bpm], ...], at most one point every 5 seconds.
  samples jsonb not null default '[]' check (jsonb_typeof(samples) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade
);
create index workout_heart_rate_user on public.workout_heart_rate (user_id, workout_id);

-- ---------------------------------------------------------------------------
-- Derived numbers. Safe to empty: the recalculation job fills them again.
-- ---------------------------------------------------------------------------

create table public.workout_stats (
  workout_id uuid primary key,
  user_id uuid not null,
  set_count integer not null default 0,
  rep_count integer not null default 0,
  volume_kg numeric(12,2) not null default 0,
  -- Without body weight. Others see this one, because volume divided by reps
  -- would otherwise reveal what the person weighs.
  external_volume_kg numeric(12,2) not null default 0,
  record_count integer not null default 0,
  muscle_sets jsonb not null default '{}',
  calc_version integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade
);
create index workout_stats_user on public.workout_stats (user_id, workout_id);
create index workout_stats_version on public.workout_stats (calc_version);

create table public.record_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  kind text not null check (kind in (
    'heaviest_weight', 'best_e1rm', 'best_set_volume', 'best_session_volume',
    'most_reps_set', 'most_reps_session', 'longest_time', 'longest_distance', 'best_pace')),
  value numeric(14,4) not null,
  previous_value numeric(14,4),
  workout_id uuid not null,
  workout_set_id uuid,
  achieved_at timestamptz not null,
  is_current boolean not null default false,
  calc_version integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id, kind, workout_id),
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade,
  foreign key (user_id, workout_set_id) references public.workout_sets (user_id, id) on delete cascade
);
create unique index record_events_one_current on public.record_events (user_id, exercise_id, kind) where is_current;
create index record_events_exercise on public.record_events (exercise_id);
create index record_events_workout on public.record_events (user_id, workout_id);
create index record_events_set on public.record_events (user_id, workout_set_id);
create index record_events_ranking on public.record_events (exercise_id, kind, value desc) where is_current;

-- ---------------------------------------------------------------------------
-- Body
-- ---------------------------------------------------------------------------

create table public.body_measurements (
  user_id uuid not null references public.profiles(id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(6,3) check (weight_kg between 20 and 500),
  body_fat_percent numeric(4,1) check (body_fat_percent between 1 and 80),
  lean_mass_kg numeric(6,3) check (lean_mass_kg between 10 and 400),
  neck_cm numeric(5,1) check (neck_cm between 10 and 100),
  shoulders_cm numeric(5,1) check (shoulders_cm between 40 and 250),
  chest_cm numeric(5,1) check (chest_cm between 40 and 250),
  left_biceps_cm numeric(5,1) check (left_biceps_cm between 10 and 100),
  right_biceps_cm numeric(5,1) check (right_biceps_cm between 10 and 100),
  left_forearm_cm numeric(5,1) check (left_forearm_cm between 10 and 100),
  right_forearm_cm numeric(5,1) check (right_forearm_cm between 10 and 100),
  abdomen_cm numeric(5,1) check (abdomen_cm between 30 and 300),
  waist_cm numeric(5,1) check (waist_cm between 30 and 300),
  hips_cm numeric(5,1) check (hips_cm between 30 and 300),
  left_thigh_cm numeric(5,1) check (left_thigh_cm between 20 and 150),
  right_thigh_cm numeric(5,1) check (right_thigh_cm between 20 and 150),
  left_calf_cm numeric(5,1) check (left_calf_cm between 10 and 100),
  right_calf_cm numeric(5,1) check (right_calf_cm between 10 and 100),
  -- {"weight_kg": {"value": 180, "unit": "lb"}}: what was typed, per field.
  entered jsonb not null default '{}' check (jsonb_typeof(entered) = 'object'),
  source text not null default 'manual' check (source in ('manual', 'healthkit', 'health_connect', 'import')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  primary key (user_id, measured_on)
);
create index body_measurements_pull on public.body_measurements (user_id, rev);

-- storage_path stays null while photo backup is off: the photo is on the phone only.
create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  taken_on date not null,
  pose text not null default 'front' check (pose in ('front', 'side', 'back')),
  storage_path text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz not null default now(),
  rev bigint not null default 0,
  unique (user_id, taken_on, pose)
);
create index progress_photos_pull on public.progress_photos (user_id, rev);

-- ---------------------------------------------------------------------------
-- Social
-- ---------------------------------------------------------------------------

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested', 'accepted')),
  notify_workouts boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  constraint not_yourself check (follower_id <> followee_id)
);
create index follows_followee on public.follows (followee_id, status, created_at desc);

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint not_yourself check (blocker_id <> blocked_id)
);
create index blocks_blocked on public.blocks (blocked_id);

create table public.workout_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, workout_id)
);
create index workout_likes_workout on public.workout_likes (workout_id, created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workout_id, id),
  -- A reply must sit under a comment on the same workout.
  foreign key (workout_id, parent_id) references public.comments (workout_id, id) on delete cascade
);
create index comments_workout on public.comments (workout_id, created_at);
create index comments_user on public.comments (user_id);
create index comments_parent on public.comments (workout_id, parent_id);

create table public.comment_likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);
create index comment_likes_comment on public.comment_likes (comment_id);

create table public.mentions (
  id uuid primary key default gen_random_uuid(),
  mentioned_id uuid not null references public.profiles(id) on delete cascade,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique nulls not distinct (mentioned_id, workout_id, comment_id)
);
create index mentions_workout on public.mentions (workout_id);
create index mentions_comment on public.mentions (comment_id);

-- Reports outlive the people involved, without naming them after deletion.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  target_kind text not null check (target_kind in ('profile', 'workout', 'comment', 'media', 'gym', 'shared_link')),
  target_id uuid not null,
  reason text not null check (reason in (
    'spam', 'harassment', 'hate', 'sexual', 'violence', 'self_harm', 'impersonation', 'minor_safety', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_id, target_kind, target_id)
);
create index reports_queue on public.reports (status, created_at);
create index reports_reported on public.reports (reported_user_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in (
    'like', 'comment', 'reply', 'comment_like', 'mention', 'follow',
    'follow_request', 'follow_accepted', 'friend_workout', 'monthly_report', 'system')),
  actor_id uuid references public.profiles(id) on delete cascade,
  workout_id uuid references public.workouts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_inbox on public.notifications (user_id, created_at desc);
create index notifications_actor on public.notifications (actor_id);
create index notifications_workout on public.notifications (workout_id);
create index notifications_comment on public.notifications (comment_id);

create table public.notification_prefs (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (char_length(kind) <= 40),
  push boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', '')
    check (char_length(token) >= 32),
  kind text not null check (kind in ('workout', 'routine', 'folder', 'profile')),
  workout_id uuid,
  routine_id uuid,
  folder_id uuid,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade,
  foreign key (user_id, routine_id) references public.routines (user_id, id) on delete cascade,
  foreign key (user_id, folder_id) references public.routine_folders (user_id, id) on delete cascade,
  constraint target_matches_kind check (
    (kind = 'workout') = (workout_id is not null)
    and (kind = 'routine') = (routine_id is not null)
    and (kind = 'folder') = (folder_id is not null))
);
create index share_links_user on public.share_links (user_id, created_at desc);
create index share_links_workout on public.share_links (user_id, workout_id);
create index share_links_routine on public.share_links (user_id, routine_id);
create index share_links_folder on public.share_links (user_id, folder_id);

-- ---------------------------------------------------------------------------
-- Money
-- ---------------------------------------------------------------------------

-- Null means no limit. The numbers are a business decision for a later stage.
create table public.plan_limits (
  plan text primary key check (plan in ('free', 'pro')),
  max_routines integer check (max_routines > 0),
  max_custom_exercises integer check (max_custom_exercises > 0),
  statistics_days integer check (statistics_days > 0),
  all_measurements boolean not null default true,
  sets_per_muscle boolean not null default true,
  warmup_calculator boolean not null default true,
  trainer boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.plan_limits (plan) values ('free'), ('pro');

-- Written only by the billing webhook and its nightly check.
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  store text not null check (store in ('app_store', 'play_store', 'web', 'promo')),
  product text not null check (product in ('monthly', 'yearly', 'lifetime')),
  status text not null check (status in ('trial', 'active', 'grace', 'billing_retry', 'expired', 'refunded')),
  store_transaction_id text not null,
  price_cents integer check (price_cents >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  will_renew boolean not null default false,
  -- Null only for a lifetime purchase.
  access_until timestamptz,
  is_sandbox boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store, store_transaction_id),
  constraint price_has_currency check ((price_cents is null) = (currency is null)),
  constraint only_lifetime_is_open_ended check (product = 'lifetime' or access_until is not null)
);
create index subscriptions_user on public.subscriptions (user_id, access_until);

-- ---------------------------------------------------------------------------
-- Integrations. Tokens for outside services stay on the device.
-- ---------------------------------------------------------------------------

create table public.integrations (
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('healthkit', 'health_connect', 'strava', 'bluetooth_hr')),
  status text not null default 'connected' check (status in ('connected', 'needs_attention', 'disconnected')),
  settings jsonb not null default '{}' check (jsonb_typeof(settings) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

-- Stops the same workout from being sent twice.
create table public.external_syncs (
  user_id uuid not null,
  workout_id uuid not null,
  provider text not null check (provider in ('healthkit', 'health_connect', 'strava')),
  external_id text check (char_length(external_id) <= 200),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  last_error text check (char_length(last_error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (workout_id, provider),
  foreign key (user_id, workout_id) references public.workouts (user_id, id) on delete cascade
);
create index external_syncs_user on public.external_syncs (user_id, workout_id);

-- ---------------------------------------------------------------------------
-- Server only
-- ---------------------------------------------------------------------------

create table private.jobs (
  id bigint generated always as identity primary key,
  kind text not null,
  payload jsonb not null default '{}',
  -- While a job waits, a second one with the same key is dropped.
  dedupe_key text,
  run_at timestamptz not null default now(),
  attempts integer not null default 0,
  locked_at timestamptz,
  done_at timestamptz,
  failed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);
create unique index jobs_dedupe on private.jobs (dedupe_key)
  where done_at is null and failed_at is null and locked_at is null;
create index jobs_ready on private.jobs (run_at) where done_at is null and failed_at is null;

create table private.webhook_events (
  provider text not null,
  event_id text not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (provider, event_id)
);

create table private.moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table private.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  moderator_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('hide', 'restore', 'delete', 'suspend', 'unsuspend', 'dismiss')),
  target_kind text not null,
  target_id uuid not null,
  note text,
  created_at timestamptz not null default now()
);
create index moderation_actions_report on private.moderation_actions (report_id);
create index moderation_actions_moderator on private.moderation_actions (moderator_id);

create table private.blocked_terms (
  term text primary key check (term = lower(term) and char_length(term) >= 2)
);

-- No foreign key: the row must outlive the account until every step is done.
create table private.account_deletions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  steps jsonb not null default '{}',
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Access helpers. Security definer so that policies can look across tables.
-- ---------------------------------------------------------------------------

create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

create function private.is_follower(viewer uuid, owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.follows
    where follower_id = viewer and followee_id = owner and status = 'accepted')
$$;

-- The profile card: name, photo, bio. Shown for private profiles too.
create function private.can_view_profile(viewer uuid, owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select viewer is not null and (viewer = owner or (
    exists (select 1 from public.profiles p
            where p.id = owner and p.social_enabled and p.suspended_at is null)
    and not private.is_blocked(viewer, owner)))
$$;

-- Liking, commenting and following need social features on and no suspension.
create function private.can_take_part(who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = who and p.social_enabled and p.suspended_at is null)
$$;

create function private.can_view_level(viewer uuid, owner uuid, level text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when viewer is null then false
    when viewer = owner then true
    when level = 'private' then false
    when not private.can_view_profile(viewer, owner) then false
    when private.is_follower(viewer, owner) then true
    else level = 'everyone'
      and exists (select 1 from public.profiles p where p.id = owner and not p.is_private)
  end
$$;

create function private.can_view_workout(viewer uuid, w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workouts x
    where x.id = w
      and (x.user_id = viewer
           or (x.hidden_at is null and private.can_view_level(viewer, x.user_id, x.visibility))))
$$;

create function private.owns_workout(viewer uuid, w uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.workouts x where x.id = w and x.user_id = viewer)
$$;

create function private.can_view_comment(viewer uuid, c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.comments x
    where x.id = c and x.hidden_at is null
      and private.can_view_workout(viewer, x.workout_id)
      and private.can_view_profile(viewer, x.user_id))
$$;

-- A storage folder name is free text; turn anything that is not a uuid into null.
create function private.safe_uuid(t text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return t::uuid;
exception when others then
  return null;
end $$;

create function public.has_pro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = (select auth.uid())
      and s.status in ('trial', 'active', 'grace')
      and (s.access_until is null or s.access_until > now()))
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  -- Synced roots: new revision on every change.
  foreach t in array array[
    'profile_private', 'user_settings', 'exercises', 'exercise_prefs', 'pinned_notes',
    'routine_folders', 'routines', 'equipment_profiles', 'trainer_profiles',
    'trainer_exercise_rules', 'trainer_programs', 'trainer_workouts', 'import_batches',
    'workouts', 'body_measurements', 'progress_photos']
  loop
    execute format('create trigger stamp_rev before insert or update on public.%I
                    for each row execute function private.stamp_rev()', t);
  end loop;

  -- Everything else that has updated_at.
  foreach t in array array[
    'profiles', 'devices', 'exercise_translations', 'exercise_media', 'routine_exercises',
    'routine_sets', 'programs', 'program_routines', 'gyms', 'import_exercise_maps',
    'workout_exercises', 'workout_sets', 'workout_media', 'workout_heart_rate',
    'workout_stats', 'record_events', 'follows', 'comments', 'reports', 'notification_prefs',
    'share_links', 'plan_limits', 'subscriptions', 'integrations', 'external_syncs']
  loop
    execute format('create trigger touch_updated_at before update on public.%I
                    for each row execute function private.touch_updated_at()', t);
  end loop;

  foreach t in array array[
    'exercise_prefs', 'pinned_notes', 'routine_exercises', 'workout_exercises',
    'trainer_exercise_rules', 'import_exercise_maps']
  loop
    execute format('create trigger check_exercise_owner before insert or update on public.%I
                    for each row execute function private.check_exercise_owner()', t);
  end loop;
end $$;

create trigger tombstone after delete on public.exercises
  for each row execute function private.write_tombstone('exercise', 'id');
create trigger tombstone after delete on public.exercise_prefs
  for each row execute function private.write_tombstone('exercise_pref', 'exercise_id');
create trigger tombstone after delete on public.pinned_notes
  for each row execute function private.write_tombstone('pinned_note', 'id');
create trigger tombstone after delete on public.routine_folders
  for each row execute function private.write_tombstone('folder', 'id');
create trigger tombstone after delete on public.routines
  for each row execute function private.write_tombstone('routine', 'id');
create trigger tombstone after delete on public.equipment_profiles
  for each row execute function private.write_tombstone('equipment_profile', 'id');
create trigger tombstone after delete on public.trainer_profiles
  for each row execute function private.write_tombstone('trainer_profile', 'user_id');
create trigger tombstone after delete on public.trainer_exercise_rules
  for each row execute function private.write_tombstone('trainer_rule', 'exercise_id');
create trigger tombstone after delete on public.trainer_programs
  for each row execute function private.write_tombstone('trainer_program', 'id');
create trigger tombstone after delete on public.trainer_workouts
  for each row execute function private.write_tombstone('trainer_workout', 'id');
create trigger tombstone after delete on public.import_batches
  for each row execute function private.write_tombstone('import_batch', 'id');
create trigger tombstone after delete on public.workouts
  for each row execute function private.write_tombstone('workout', 'id');
create trigger tombstone after delete on public.body_measurements
  for each row execute function private.write_tombstone('measurement', 'measured_on');
create trigger tombstone after delete on public.progress_photos
  for each row execute function private.write_tombstone('progress_photo', 'id');

-- A new sign-in account gets its rows at once. The person picks a username next.
create function private.create_account_rows() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'user_' || substr(replace(new.id::text, '-', ''), 1, 20));
  insert into public.sync_state (user_id) values (new.id) on conflict do nothing;
  -- Older than any edit, so what was chosen on the phone before signing up wins over these defaults.
  insert into public.profile_private (user_id, edited_at) values (new.id, 'epoch');
  insert into public.user_settings (user_id, edited_at) values (new.id, 'epoch');
  return new;
end $$;
create trigger create_account_rows after insert on auth.users
  for each row execute function private.create_account_rows();

create function private.has_blocked_term(t text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.blocked_terms b where strpos(lower(t), b.term) > 0)
$$;

create function private.check_profile_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from private.reserved_usernames r where r.username = new.username) then
    raise exception 'username is reserved' using errcode = 'check_violation';
  end if;
  if private.has_blocked_term(new.username || ' ' || new.display_name || ' ' || new.bio) then
    raise exception 'text is not allowed' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_profile_text before insert or update of username, display_name, bio
  on public.profiles for each row execute function private.check_profile_text();

create function private.check_comment_text() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.has_blocked_term(new.body) then
    raise exception 'text is not allowed' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger check_comment_text before insert on public.comments
  for each row execute function private.check_comment_text();

-- The database, not the app, decides whether a follow needs approval.
create function private.guard_follow() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    if not private.can_view_profile(new.follower_id, new.followee_id) then
      raise exception 'cannot follow this user' using errcode = 'insufficient_privilege';
    end if;
    select case when p.is_private then 'requested' else 'accepted' end
      into new.status from public.profiles p where p.id = new.followee_id;
    return new;
  end if;
  if new.follower_id <> old.follower_id or new.followee_id <> old.followee_id then
    raise exception 'a follow cannot be moved' using errcode = 'insufficient_privilege';
  end if;
  if new.status <> old.status and me is not null and me <> old.followee_id then
    raise exception 'only the followed person can accept' using errcode = 'insufficient_privilege';
  end if;
  if new.notify_workouts <> old.notify_workouts and me is not null and me <> old.follower_id then
    raise exception 'only the follower can change alerts' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
create trigger guard_follow before insert or update on public.follows
  for each row execute function private.guard_follow();

create function private.after_block() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follows
  where (follower_id = new.blocker_id and followee_id = new.blocked_id)
     or (follower_id = new.blocked_id and followee_id = new.blocker_id);
  delete from public.notifications
  where (user_id = new.blocker_id and actor_id = new.blocked_id)
     or (user_id = new.blocked_id and actor_id = new.blocker_id);
  return null;
end $$;
create trigger after_block after insert on public.blocks
  for each row execute function private.after_block();

-- One waiting recalculation per person, however many workouts changed.
create function private.enqueue_recalc() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := coalesce(new.user_id, old.user_id);
begin
  if exists (select 1 from public.profiles where id = who) then
    insert into private.jobs (kind, payload, dedupe_key)
    values ('recalculate', jsonb_build_object('user_id', who), 'recalculate:' || who)
    on conflict do nothing;
  end if;
  return null;
end $$;
create trigger enqueue_recalc after insert or update or delete on public.workouts
  for each row execute function private.enqueue_recalc();
create trigger enqueue_recalc after update of count_warmups on public.user_settings
  for each row when (old.count_warmups is distinct from new.count_warmups)
  execute function private.enqueue_recalc();

-- Files are removed by a job, so they also go when an account is deleted.
create function private.enqueue_file_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  path_column text;
  path text;
begin
  foreach path_column in array tg_argv[1:] loop
    path := to_jsonb(old) ->> path_column;
    if path is not null then
      insert into private.jobs (kind, payload)
      values ('delete_file', jsonb_build_object('bucket', tg_argv[0], 'path', path));
    end if;
  end loop;
  return null;
end $$;
create trigger delete_files after delete on public.workout_media
  for each row execute function private.enqueue_file_delete('workout-media', 'storage_path', 'thumbnail_path');
create trigger delete_files after delete on public.progress_photos
  for each row execute function private.enqueue_file_delete('progress-photos', 'storage_path');
create trigger delete_files after delete on public.exercise_media
  for each row when (old.user_id is not null)
  execute function private.enqueue_file_delete('custom-exercise-media', 'storage_path', 'thumbnail_path');
create trigger delete_files after delete on public.profiles
  for each row execute function private.enqueue_file_delete('avatars', 'avatar_path');

-- ---------------------------------------------------------------------------
-- What other people may see.
-- These views run with their owner's rights on purpose: the base tables are closed
-- to everyone but the owner of the data, and the view is the only door.
-- ---------------------------------------------------------------------------

create view public.visible_profiles with (security_barrier = true) as
select p.id, p.username, p.display_name, p.bio, p.link_url, p.avatar_path, p.is_private, p.created_at,
  (select count(*) from public.follows f where f.followee_id = p.id and f.status = 'accepted') as follower_count,
  (select count(*) from public.follows f where f.follower_id = p.id and f.status = 'accepted') as following_count
from public.profiles p
where private.can_view_profile((select auth.uid()), p.id);

create view public.visible_workouts with (security_barrier = true) as
select w.id, w.user_id, w.title, w.description, w.started_at, w.local_date, w.duration_s,
  w.visibility, w.published_at,
  case when w.show_on_gym_page or w.user_id = (select auth.uid()) then w.gym_id end as gym_id,
  s.set_count, s.rep_count, s.record_count, s.muscle_sets,
  s.external_volume_kg as volume_kg,
  (select count(*) from public.workout_likes l where l.workout_id = w.id) as like_count,
  (select count(*) from public.comments c where c.workout_id = w.id and c.hidden_at is null) as comment_count
from public.workouts w
left join public.workout_stats s on s.workout_id = w.id
where w.user_id = (select auth.uid())
   or (w.hidden_at is null and private.can_view_level((select auth.uid()), w.user_id, w.visibility));

create view public.visible_workout_exercises with (security_barrier = true) as
select e.id, e.workout_id, e.user_id, e.exercise_id, e.exercise_name, e.exercise_type, e.equipment,
  e.primary_muscle, e.secondary_muscles, e.load_entry, e.position, e.superset_group, e.notes
from public.workout_exercises e
where private.can_view_workout((select auth.uid()), e.workout_id);

create view public.visible_workout_sets with (security_barrier = true) as
select s.id, e.workout_id, s.workout_exercise_id, s.position, s.set_type, s.weight_kg, s.weight_entered,
  s.weight_unit, s.reps, s.duration_s, s.distance_m, s.distance_entered, s.distance_unit,
  s.custom_metric, s.rpe
from public.workout_sets s
join public.workout_exercises e on e.id = s.workout_exercise_id
where private.can_view_workout((select auth.uid()), e.workout_id);

create view public.visible_workout_media with (security_barrier = true) as
select m.id, m.workout_id, m.kind, m.storage_path, m.thumbnail_path, m.width, m.height, m.position
from public.workout_media m
where private.can_view_workout((select auth.uid()), m.workout_id);

create view public.visible_heart_rate with (security_barrier = true) as
select h.workout_id, h.average_bpm, h.max_bpm, h.active_kcal, h.samples
from public.workout_heart_rate h
join public.workouts w on w.id = h.workout_id
where h.user_id = (select auth.uid())
   or (w.show_heart_rate and private.can_view_workout((select auth.uid()), h.workout_id));

-- Volume records are left out for others: on a pull-up they reveal body weight.
create view public.visible_records with (security_barrier = true) as
select r.user_id, r.exercise_id, r.kind, r.value, r.workout_id, r.workout_set_id, r.achieved_at, r.is_current
from public.record_events r
where r.user_id = (select auth.uid())
   or (r.kind not in ('best_set_volume', 'best_session_volume')
       and private.can_view_workout((select auth.uid()), r.workout_id));

-- ---------------------------------------------------------------------------
-- Sync: the only way clients write their own training data
-- (architecture.md, "Offline and sync"). A kind is added here with its milestone.
-- ---------------------------------------------------------------------------

-- Where a kind lives. No row for a kind the server does not know.
create function private.sync_target(p_kind text)
returns table (table_name text, key_column text, unique_key text, key_type text)
language sql immutable set search_path = '' as $$
  select t.table_name, t.key_column, t.unique_key, case p_kind when 'measurement' then 'date' else 'uuid' end from (values
    ('settings', 'user_settings', null, 'user_id'),
    ('profile_private', 'profile_private', null, 'user_id'),
    ('exercise', 'exercises', 'id', 'id'),
    ('folder', 'routine_folders', 'id', 'id'),
    ('routine', 'routines', 'id', 'id'),
    ('exercise_pref', 'exercise_prefs', 'exercise_id', 'user_id, exercise_id'),
    ('pinned_note', 'pinned_notes', 'id', 'id'),
    ('equipment_profile', 'equipment_profiles', 'id', 'id'),
    ('measurement', 'body_measurements', 'measured_on', 'user_id, measured_on'),
    ('workout', 'workouts', 'id', 'id')
  ) as t (kind, table_name, key_column, unique_key) where t.kind = p_kind
$$;

-- Columns that only the server decides about.
create function private.sync_server_columns() returns text[]
language sql immutable set search_path = '' as $$
  select array['user_id', 'created_at', 'updated_at', 'edited_at', 'rev', 'hidden_at', 'published_at',
    'trainer_workout_id', 'import_batch_id', 'import_fingerprint', 'trainer_eligible', 'leaderboard_eligible', 'avoid_with_injuries']
$$;

create function private.sync_document(p_user uuid, p_kind text, p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  target record;
  doc jsonb;
begin
  select * into strict target from private.sync_target(p_kind);
  execute format('select to_jsonb(r) from public.%I r where r.user_id = $1', target.table_name)
          || case when target.key_column is null then '' else format(' and r.%I = $2::%s', target.key_column, target.key_type) end
    into doc using p_user, p_key;
  if doc is null then return null; end if;
  doc := jsonb_build_object('kind', p_kind, 'key', p_key, 'rev', doc -> 'rev', 'edited_at', doc -> 'edited_at',
                            'content', doc - private.sync_server_columns());
  if p_kind = 'workout' then
    doc := jsonb_set(doc, '{content,exercises}', coalesce((
      select jsonb_agg(to_jsonb(e) - array['user_id', 'workout_id', 'position', 'created_at', 'updated_at'] || jsonb_build_object('sets', coalesce((
        select jsonb_agg(to_jsonb(s) - array['user_id', 'workout_exercise_id', 'position', 'created_at', 'updated_at'] order by s.position)
        from public.workout_sets s where s.workout_exercise_id = e.id), '[]')) order by e.position)
      from public.workout_exercises e where e.workout_id = p_key::uuid), '[]'));
    doc := jsonb_set(doc, '{content,media}', coalesce((
      select jsonb_agg(to_jsonb(m) - array['user_id', 'workout_id', 'position', 'created_at', 'updated_at'] order by m.position)
      from public.workout_media m where m.workout_id = p_key::uuid), '[]'));
  elsif p_kind = 'routine' then
    -- With what the exercise is, for an app that does not know it yet.
    doc := jsonb_set(doc, '{content,exercises}', coalesce((
      select jsonb_agg(to_jsonb(e) - array['user_id', 'routine_id', 'position', 'created_at', 'updated_at'] || jsonb_build_object(
        'exercise_name', x.name, 'exercise_type', x.type, 'equipment', x.equipment, 'primary_muscle', x.primary_muscle,
        'secondary_muscles', x.secondary_muscles, 'bodyweight_factor', x.bodyweight_factor, 'load_entry', x.load_entry, 'sets', coalesce((
          select jsonb_agg(to_jsonb(s) - array['user_id', 'routine_exercise_id', 'position', 'created_at', 'updated_at'] order by s.position)
          from public.routine_sets s where s.routine_exercise_id = e.id), '[]')) order by e.position)
      from public.routine_exercises e join public.exercises x on x.id = e.exercise_id where e.routine_id = p_key::uuid), '[]'));
  elsif p_kind = 'exercise' then
    doc := jsonb_set(doc, '{content,media}', coalesce((
      select jsonb_agg(to_jsonb(m) - array['user_id', 'exercise_id', 'position', 'license', 'source', 'attribution', 'created_at', 'updated_at'] order by m.position)
      from public.exercise_media m where m.exercise_id = p_key::uuid), '[]'));
  end if;
  return doc;
end $$;

-- Every path must lie in the folder of the item itself.
create function private.check_paths(p_media jsonb, p_folder text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if exists (select 1 from jsonb_array_elements(p_media) x (doc), unnest(array[x.doc ->> 'storage_path', x.doc ->> 'thumbnail_path']) path
             where path is not null and not starts_with(path, p_folder)) then
    raise exception 'a file of something else' using errcode = 'insufficient_privilege';
  end if;
end $$;

-- What makes two versions of a routine really different: not its place in the list.
create function private.routine_essence(p_content jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_array(p_content -> 'title', p_content -> 'notes', (
    select jsonb_agg(jsonb_build_array(e.doc -> 'exercise_id', e.doc -> 'superset_group', e.doc -> 'rest_seconds', e.doc -> 'notes', (
      select jsonb_agg(jsonb_build_array(s.doc -> 'set_type', s.doc -> 'weight_kg', s.doc -> 'reps', s.doc -> 'rep_min', s.doc -> 'rep_max',
        s.doc -> 'duration_s', s.doc -> 'distance_m', s.doc -> 'custom_metric') order by s.n)
      from jsonb_array_elements(e.doc -> 'sets') with ordinality s (doc, n))) order by e.n)
    from jsonb_array_elements(p_content -> 'exercises') with ordinality e (doc, n)))
$$;

-- Writes one item as a whole and returns its new revision.
create function private.sync_write(p_user uuid, p_kind text, p_key text, p_edited timestamptz, p_content jsonb) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  target record;
  names text;
  updates text;
  new_rev bigint;
begin
  select * into strict target from private.sync_target(p_kind);
  p_content := p_content || jsonb_build_object('user_id', p_user, 'edited_at', p_edited);
  if target.key_column is not null then
    p_content := p_content || jsonb_build_object(target.key_column, p_key);
  end if;
  -- Its folder was deleted on another phone meanwhile.
  if p_kind = 'routine' and not exists (
    select 1 from public.routine_folders f where f.user_id = p_user and f.id = (p_content ->> 'folder_id')::uuid) then
    p_content := p_content || '{"folder_id": null}';
  end if;
  -- Columns this version of the app does not send keep their value.
  select string_agg(quote_ident(a.attname), ', '), string_agg(format('%1$I = excluded.%1$I', a.attname), ', ')
    into names, updates
  from pg_catalog.pg_attribute a
  where a.attrelid = format('public.%I', target.table_name)::regclass and a.attnum > 0 and not a.attisdropped
    and p_content ? a.attname
    and (a.attname in ('user_id', 'edited_at') or a.attname <> all (private.sync_server_columns()));
  execute format('insert into public.%1$I as old (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1)
                  on conflict (%3$s) do update set %4$s where old.user_id = excluded.user_id returning rev',
                 target.table_name, names, target.unique_key, updates)
    into new_rev using p_content;
  if new_rev is null then
    raise exception 'belongs to someone else' using errcode = 'insufficient_privilege';
  end if;

  if p_kind = 'workout' then
    delete from public.workout_exercises where workout_id = p_key::uuid;
    insert into public.workout_exercises (id, user_id, workout_id, exercise_id, exercise_name, exercise_type, equipment,
      primary_muscle, secondary_muscles, bodyweight_factor, load_entry, position, superset_group, rest_seconds, notes)
    select r.id, p_user, p_key::uuid, r.exercise_id, r.exercise_name, r.exercise_type, r.equipment,
      r.primary_muscle, r.secondary_muscles, r.bodyweight_factor, r.load_entry, x.n - 1, r.superset_group, r.rest_seconds, r.notes
    from jsonb_array_elements(p_content -> 'exercises') with ordinality x (doc, n)
    cross join lateral jsonb_populate_record(null::public.workout_exercises, x.doc) r;
    insert into public.workout_sets (id, user_id, workout_exercise_id, position, set_type, weight_kg, weight_entered,
      weight_unit, reps, duration_s, distance_m, distance_entered, distance_unit, custom_metric, rpe, completed_at)
    select r.id, p_user, (x.doc ->> 'id')::uuid, y.n - 1, r.set_type, r.weight_kg, r.weight_entered,
      r.weight_unit, r.reps, r.duration_s, r.distance_m, r.distance_entered, r.distance_unit, r.custom_metric, r.rpe, r.completed_at
    from jsonb_array_elements(p_content -> 'exercises') x (doc)
    cross join lateral jsonb_array_elements(x.doc -> 'sets') with ordinality y (doc, n)
    cross join lateral jsonb_populate_record(null::public.workout_sets, y.doc) r;
    -- An app version without photos sends no list and leaves them alone.
    if p_content ? 'media' then
      perform private.check_paths(p_content -> 'media', p_user || '/' || p_key || '/');
      delete from public.workout_media where workout_id = p_key::uuid;
      insert into public.workout_media (id, user_id, workout_id, kind, storage_path, thumbnail_path, width, height, position)
      select r.id, p_user, p_key::uuid, r.kind, r.storage_path, r.thumbnail_path, r.width, r.height, x.n - 1
      from jsonb_array_elements(p_content -> 'media') with ordinality x (doc, n)
      cross join lateral jsonb_populate_record(null::public.workout_media, x.doc) r;
    end if;
  elsif p_kind = 'routine' then
    delete from public.routine_exercises where routine_id = p_key::uuid;
    insert into public.routine_exercises (id, user_id, routine_id, exercise_id, position, superset_group, rest_seconds, notes)
    select r.id, p_user, p_key::uuid, r.exercise_id, x.n - 1, r.superset_group, r.rest_seconds, r.notes
    from jsonb_array_elements(p_content -> 'exercises') with ordinality x (doc, n)
    cross join lateral jsonb_populate_record(null::public.routine_exercises, x.doc) r;
    insert into public.routine_sets (id, user_id, routine_exercise_id, position, set_type, weight_kg, weight_entered,
      weight_unit, reps, rep_min, rep_max, duration_s, distance_m, distance_entered, distance_unit, custom_metric)
    select r.id, p_user, (x.doc ->> 'id')::uuid, y.n - 1, r.set_type, r.weight_kg, r.weight_entered,
      r.weight_unit, r.reps, r.rep_min, r.rep_max, r.duration_s, r.distance_m, r.distance_entered, r.distance_unit, r.custom_metric
    from jsonb_array_elements(p_content -> 'exercises') x (doc)
    cross join lateral jsonb_array_elements(x.doc -> 'sets') with ordinality y (doc, n)
    cross join lateral jsonb_populate_record(null::public.routine_sets, y.doc) r;
  elsif p_kind = 'exercise' and p_content ? 'media' then
    perform private.check_paths(p_content -> 'media', p_user || '/' || p_key || '/');
    delete from public.exercise_media where exercise_id = p_key::uuid;
    insert into public.exercise_media (id, exercise_id, user_id, kind, storage_path, thumbnail_path, width, height, position)
    select r.id, p_key::uuid, p_user, r.kind, r.storage_path, r.thumbnail_path, r.width, r.height, x.n - 1
    from jsonb_array_elements(p_content -> 'media') with ordinality x (doc, n)
    cross join lateral jsonb_populate_record(null::public.exercise_media, x.doc) r;
  end if;
  return new_rev;
end $$;

-- One change. The later edit wins as a whole; a workout or a routine that loses is kept in sync_conflicts.
create function private.sync_apply(p_user uuid, p_device uuid, p_change jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_kind text := p_change ->> 'kind';
  v_key text := p_change ->> 'key';
  -- A phone with a wrong clock must not win for ever.
  edited timestamptz := least((p_change ->> 'edited_at')::timestamptz, now() + interval '5 minutes');
  target record;
  current jsonb;
  gone record;
  server_rev bigint;
  server_time timestamptz;
  worth_keeping boolean;
begin
  select * into target from private.sync_target(v_kind);
  if not found or edited is null or v_key is null or (p_change ->> 'op') not in ('upsert', 'delete') then
    raise exception 'unknown change' using errcode = 'invalid_parameter_value';
  end if;
  current := private.sync_document(p_user, v_kind, v_key);
  select t.rev, t.deleted_at into gone from public.sync_tombstones t
    where t.user_id = p_user and t.kind = v_kind and t.entity_key = v_key;
  server_rev := coalesce((current ->> 'rev')::bigint, gone.rev, 0);
  server_time := coalesce((current ->> 'edited_at')::timestamptz, gone.deleted_at);

  if server_rev > coalesce((p_change ->> 'base_rev')::bigint, 0) then
    worth_keeping := v_kind = 'workout' or v_kind = 'routine'
      and private.routine_essence(current -> 'content') is distinct from private.routine_essence(p_change -> 'content');
    if server_time > edited then
      if worth_keeping and p_change ->> 'op' = 'upsert' then
        insert into public.sync_conflicts (user_id, kind, entity_key, losing_version, losing_device_id)
        values (p_user, v_kind, v_key, p_change -> 'content', p_device);
      end if;
      return jsonb_build_object('status', 'ok', 'rev', server_rev, 'kept', 'server', 'item', current);
    elsif worth_keeping and current is not null then
      insert into public.sync_conflicts (user_id, kind, entity_key, losing_version)
      values (p_user, v_kind, v_key, current -> 'content');
    end if;
  end if;

  if p_change ->> 'op' = 'upsert' then
    delete from public.sync_tombstones t where t.user_id = p_user and t.kind = v_kind and t.entity_key = v_key;
    return jsonb_build_object('status', 'ok', 'rev', private.sync_write(p_user, v_kind, v_key, edited, p_change -> 'content'));
  end if;
  if target.key_column is null then
    raise exception 'cannot be deleted' using errcode = 'invalid_parameter_value';
  end if;
  if current is null then
    -- Deleted twice: the later decision counts, or an edit made between the two would bring the item back.
    update public.sync_tombstones t set deleted_at = greatest(t.deleted_at, edited)
      where t.user_id = p_user and t.kind = v_kind and t.entity_key = v_key;
    return jsonb_build_object('status', 'ok', 'rev', server_rev);
  end if;
  execute format('delete from public.%I where user_id = $1 and %I = $2::%s', target.table_name, target.key_column, target.key_type) using p_user, v_key;
  -- The time of the decision, not of its arrival, is what a later edit is compared with.
  update public.sync_tombstones t set deleted_at = edited
    where t.user_id = p_user and t.kind = v_kind and t.entity_key = v_key returning t.rev into server_rev;
  return jsonb_build_object('status', 'ok', 'rev', server_rev);
end $$;

-- Route 5. Changes are handled one by one: a refused one does not undo the others,
-- and a repeated one gets its first answer again.
create function public.sync_push(p_device uuid, p_changes jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  device uuid;
  change jsonb;
  v_mutation uuid;
  answer jsonb;
  answers jsonb := '[]';
  broken text;
begin
  if me is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  if jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes) > 50 then
    raise exception 'send a list of up to 50 changes' using errcode = 'invalid_parameter_value';
  end if;
  -- One device of a person at a time.
  perform 1 from public.sync_state s where s.user_id = me for update;
  select d.id into device from public.devices d where d.id = p_device and d.user_id = me;

  for change in select value from jsonb_array_elements(p_changes) loop
    v_mutation := (change ->> 'mutation_id')::uuid;
    select m.result into answer from private.sync_mutations m where m.user_id = me and m.mutation_id = v_mutation;
    if not found then
      begin
        set constraints all deferred;
        answer := private.sync_apply(me, device, change);
        set constraints all immediate;  -- otherwise one bad change would undo all of them at commit
      exception when integrity_constraint_violation or data_exception or insufficient_privilege then
        get stacked diagnostics broken = constraint_name;
        answer := jsonb_build_object('status', 'refused', 'reason', coalesce(nullif(broken, ''), sqlstate));
      end;
      insert into private.sync_mutations (user_id, mutation_id, result) values (me, v_mutation, answer);
    end if;
    answers := answers || jsonb_build_array(answer || jsonb_build_object('mutation_id', v_mutation));
  end loop;
  return answers;
end $$;

-- Route 6. Everything after a revision, in order and in pages. "stable" makes it read one moment in time.
create function public.sync_pull(p_since bigint default 0, p_limit integer default 100) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  answer jsonb;
begin
  if me is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  p_limit := least(greatest(coalesce(p_limit, 100), 1), 200);
  with changed as (
    select 'settings' as kind, 'me' as key, x.rev, false as gone from public.user_settings x where x.user_id = me and x.rev > p_since
    union all select 'exercise', x.id::text, x.rev, false from public.exercises x where x.user_id = me and x.rev > p_since
    union all select 'folder', x.id::text, x.rev, false from public.routine_folders x where x.user_id = me and x.rev > p_since
    union all select 'routine', x.id::text, x.rev, false from public.routines x where x.user_id = me and x.rev > p_since
    union all select 'profile_private', 'me', x.rev, false from public.profile_private x where x.user_id = me and x.rev > p_since
    union all select 'exercise_pref', x.exercise_id::text, x.rev, false from public.exercise_prefs x where x.user_id = me and x.rev > p_since
    union all select 'pinned_note', x.id::text, x.rev, false from public.pinned_notes x where x.user_id = me and x.rev > p_since
    union all select 'equipment_profile', x.id::text, x.rev, false from public.equipment_profiles x where x.user_id = me and x.rev > p_since
    union all select 'measurement', x.measured_on::text, x.rev, false from public.body_measurements x where x.user_id = me and x.rev > p_since
    union all select 'workout', x.id::text, x.rev, false from public.workouts x where x.user_id = me and x.rev > p_since
    union all select x.kind, x.entity_key, x.rev, true from public.sync_tombstones x where x.user_id = me and x.rev > p_since
  ), page as (select * from changed order by rev limit p_limit)
  select jsonb_build_object(
    'items', coalesce(jsonb_agg(private.sync_document(me, p.kind, p.key) order by p.rev) filter (where not p.gone), '[]'),
    'deleted', coalesce(jsonb_agg(jsonb_build_object('kind', p.kind, 'key', p.key, 'rev', p.rev) order by p.rev) filter (where p.gone), '[]'),
    'more', (select count(*) from changed) > p_limit,
    'next', case when (select count(*) from changed) > p_limit then max(p.rev)
                 else greatest(p_since, (select s.rev from public.sync_state s where s.user_id = me)) end
  ) into answer from page p;
  return answer;
end $$;

-- ---------------------------------------------------------------------------
-- Row level security: on for every table, closed unless a policy opens it
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
begin
  for r in select schemaname, tablename from pg_tables where schemaname in ('public', 'private')
  loop
    execute format('alter table %I.%I enable row level security', r.schemaname, r.tablename);
  end loop;
end $$;

revoke all on all tables in schema public, private from public, anon, authenticated;
revoke all on all sequences in schema public, private from public, anon, authenticated;
revoke execute on all functions in schema public, private from public, anon, authenticated;
grant all on all tables in schema public, private to service_role;
grant all on all sequences in schema public, private to service_role;
grant execute on all functions in schema public, private to service_role;

-- Policies call these as the signed-in person.
grant execute on function
  private.can_take_part(uuid), private.can_view_profile(uuid, uuid),
  private.can_view_level(uuid, uuid, text), private.can_view_workout(uuid, uuid),
  private.owns_workout(uuid, uuid), private.can_view_comment(uuid, uuid),
  private.safe_uuid(text), public.has_pro()
to authenticated;

-- Own data, read only. Writes go through the sync functions.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profile_private', 'user_settings', 'sync_state', 'sync_tombstones', 'exercise_prefs',
    'pinned_notes', 'routine_folders', 'routines', 'routine_exercises', 'routine_sets',
    'equipment_profiles', 'trainer_profiles', 'trainer_exercise_rules', 'trainer_programs',
    'trainer_workouts', 'import_batches', 'import_exercise_maps', 'workouts',
    'workout_exercises', 'workout_sets', 'workout_media', 'workout_heart_rate',
    'workout_stats', 'record_events', 'body_measurements', 'progress_photos', 'subscriptions']
  loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy own_read on public.%I for select to authenticated
                    using (user_id = (select auth.uid()))', t);
  end loop;

  -- Own data that the app edits directly while online.
  foreach t in array array['devices', 'notification_prefs', 'integrations', 'external_syncs', 'share_links']
  loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy own_all on public.%I for all to authenticated
                    using (user_id = (select auth.uid()))
                    with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

grant select on public.sync_conflicts to authenticated;
grant update (resolved_at) on public.sync_conflicts to authenticated;
create policy own_read on public.sync_conflicts for select to authenticated
  using (user_id = (select auth.uid()));
create policy own_resolve on public.sync_conflicts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.profiles to authenticated;
grant update (username, display_name, bio, link_url, avatar_path, social_enabled, is_private,
  hide_from_suggestions) on public.profiles to authenticated;
create policy own_read on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy own_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.exercises, public.exercise_translations, public.exercise_media,
  public.programs, public.program_routines, public.plan_limits to anon, authenticated;
create policy built_in_read on public.exercises for select to anon, authenticated
  using (user_id is null);
create policy own_read on public.exercises for select to authenticated
  using (user_id = (select auth.uid()));
create policy content_read on public.exercise_translations for select to anon, authenticated using (true);
create policy built_in_read on public.exercise_media for select to anon, authenticated
  using (user_id is null);
create policy own_read on public.exercise_media for select to authenticated
  using (user_id = (select auth.uid()));
create policy published_read on public.programs for select to anon, authenticated
  using (published_at is not null and published_at <= now());
create policy published_read on public.program_routines for select to anon, authenticated
  using (exists (select 1 from public.programs p where p.id = program_id));
create policy limits_read on public.plan_limits for select to anon, authenticated using (true);

grant select on public.gyms to authenticated;
create policy listed_read on public.gyms for select to authenticated using (hidden_at is null);

grant select, insert, delete on public.follows to authenticated;
grant update (status, notify_workouts) on public.follows to authenticated;
create policy involved_read on public.follows for select to authenticated
  using ((select auth.uid()) in (follower_id, followee_id)
         or (status = 'accepted'
             and private.can_view_level((select auth.uid()), follower_id, 'everyone')
             and private.can_view_level((select auth.uid()), followee_id, 'everyone')));
create policy follow_someone on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid())
              and private.can_take_part((select auth.uid())));
create policy involved_update on public.follows for update to authenticated
  using ((select auth.uid()) in (follower_id, followee_id))
  with check ((select auth.uid()) in (follower_id, followee_id));
create policy involved_delete on public.follows for delete to authenticated
  using ((select auth.uid()) in (follower_id, followee_id));

grant select, insert, delete on public.blocks to authenticated;
create policy own_read on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
create policy own_insert on public.blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy own_delete on public.blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

grant select, insert, delete on public.workout_likes to authenticated;
create policy seen_read on public.workout_likes for select to authenticated
  using (private.can_view_workout((select auth.uid()), workout_id)
         and private.can_view_profile((select auth.uid()), user_id));
create policy own_insert on public.workout_likes for insert to authenticated
  with check (user_id = (select auth.uid())
              and private.can_take_part((select auth.uid()))
              and private.can_view_workout((select auth.uid()), workout_id));
create policy own_delete on public.workout_likes for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.comments to authenticated;
grant insert (id, workout_id, user_id, parent_id, body) on public.comments to authenticated;
create policy seen_read on public.comments for select to authenticated
  using (user_id = (select auth.uid())
         or (hidden_at is null
             and private.can_view_workout((select auth.uid()), workout_id)
             and private.can_view_profile((select auth.uid()), user_id)));
create policy own_insert on public.comments for insert to authenticated
  with check (user_id = (select auth.uid())
              and private.can_take_part((select auth.uid()))
              and private.can_view_workout((select auth.uid()), workout_id));
create policy author_or_host_delete on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or private.owns_workout((select auth.uid()), workout_id));

grant select, insert, delete on public.comment_likes to authenticated;
create policy seen_read on public.comment_likes for select to authenticated
  using (private.can_view_comment((select auth.uid()), comment_id));
create policy own_insert on public.comment_likes for insert to authenticated
  with check (user_id = (select auth.uid())
              and private.can_take_part((select auth.uid()))
              and private.can_view_comment((select auth.uid()), comment_id));
create policy own_delete on public.comment_likes for delete to authenticated
  using (user_id = (select auth.uid()));

-- Written by the server when it reads a comment or description.
grant select on public.mentions to authenticated;
create policy seen_read on public.mentions for select to authenticated
  using (private.can_view_workout((select auth.uid()), workout_id));

grant select on public.reports to authenticated;
grant insert (id, reporter_id, reported_user_id, target_kind, target_id, reason, details)
  on public.reports to authenticated;
create policy own_read on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));
create policy own_insert on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy own_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy own_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_delete on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- They check who is calling and touch only that person's rows.
grant execute on function public.sync_push(uuid, jsonb), public.sync_pull(bigint, integer) to authenticated;

grant select on public.visible_profiles, public.visible_workouts, public.visible_workout_exercises,
  public.visible_workout_sets, public.visible_workout_media, public.visible_heart_rate,
  public.visible_records to authenticated;

-- ---------------------------------------------------------------------------
-- Files. Paths start with the owner's id: {user_id}/{workout_id}/{file}
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('exercise-media', 'exercise-media', true, 5242880, array['image/webp', 'image/png', 'video/mp4']),
  ('avatars', 'avatars', false, 1048576, array['image/jpeg', 'image/webp']),
  ('workout-media', 'workout-media', false, 52428800, array['image/jpeg', 'image/webp', 'video/mp4']),
  ('progress-photos', 'progress-photos', false, 5242880, array['image/jpeg', 'image/webp']),
  ('custom-exercise-media', 'custom-exercise-media', false, 10485760, array['image/jpeg', 'image/webp', 'video/mp4'])
on conflict (id) do nothing;

create policy own_files_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'workout-media', 'progress-photos', 'custom-exercise-media')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy own_files_read on storage.objects for select to authenticated
  using (bucket_id in ('avatars', 'workout-media', 'progress-photos', 'custom-exercise-media')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy own_files_delete on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'workout-media', 'progress-photos', 'custom-exercise-media')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars'
         and private.can_view_profile((select auth.uid()), private.safe_uuid((storage.foldername(name))[1])));
create policy workout_media_read on storage.objects for select to authenticated
  using (bucket_id = 'workout-media'
         and private.can_view_workout((select auth.uid()), private.safe_uuid((storage.foldername(name))[2])));

commit;
