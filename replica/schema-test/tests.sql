-- Checks for schema.sql. Any failure stops the run with an error.
-- People: ann (owner), bob (accepted follower), cat (stranger), dan (blocked), eve (deleted at the end)

create schema t;
grant usage on schema t to anon, authenticated;
create table t.passed (n int generated always as identity, name text);

create function t.ok(cond boolean, name text) returns void language plpgsql security definer as $$
begin
  if cond is not true then raise exception 'FAILED: %', name; end if;
  insert into t.passed (name) values (name);
end $$;

-- Expects the statement to be refused, with the given error class if one is named.
create function t.refused(stmt text, name text, state text default null) returns void language plpgsql as $$
begin
  begin
    execute stmt;
    set constraints all immediate;  -- also run the checks that wait for commit
  exception when others then
    if state is not null and sqlstate <> state then
      raise exception 'FAILED: % (refused with % %, expected %)', name, sqlstate, sqlerrm, state;
    end if;
    perform t.ok(true, name);
    return;
  end;
  raise exception 'FAILED: % (was allowed)', name;
end $$;

create function t.affected(stmt text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute stmt; get diagnostics n = row_count; return n;
end $$;

create function t.id(p text) returns uuid language sql immutable as
  $$ select md5('test:' || p)::uuid $$;
create function t.be(p text) returns void language sql as
  $$ select set_config('request.jwt.claim.sub', case when p = '' then '' else t.id(p)::text end, false) $$;
grant execute on all functions in schema t to anon, authenticated;

\o /dev/null

-- 1. Structure -------------------------------------------------------------

select t.ok((select count(*) = 0 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity),
  'row level security is on for every table');

select t.ok((select count(*) = 0 from pg_tables p where p.schemaname = 'public' and not exists (
  select 1 from pg_policies x where x.schemaname = 'public' and x.tablename = p.tablename)),
  'every public table has at least one policy');

select t.ok((select count(*) = 0 from information_schema.role_table_grants
  where table_schema = 'private' and grantee in ('anon', 'authenticated', 'PUBLIC')),
  'clients have no grants on private tables');

select t.ok((select string_agg(table_name, ',' order by table_name)
  = 'exercise_media,exercise_translations,exercises,plan_limits,program_routines,programs'
  from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon'),
  'signed-out clients reach only published content');

select t.ok((select count(*) = 0 from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'authenticated' and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
    and table_name in ('workouts', 'workout_exercises', 'workout_sets', 'workout_stats', 'record_events', 'routines',
      'routine_exercises', 'routine_sets', 'body_measurements', 'progress_photos', 'subscriptions', 'exercises',
      'user_settings', 'profile_private', 'sync_state')),
  'clients cannot write synced, derived or billing tables');

select t.ok((select count(*) = 0 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prosecdef
    and not coalesce(p.proconfig::text like '%search_path=%', false)),
  'every security definer function pins its search path');

-- Every foreign key needs an index that starts with its columns.
select t.ok((select coalesce(string_agg(c.conrelid::regclass || '.' || c.conname, ', '), '') = '' from pg_constraint c
  join pg_namespace n on n.oid = c.connamespace
  where c.contype = 'f' and n.nspname in ('public', 'private') and not exists (
    select 1 from pg_index i where i.indrelid = c.conrelid and i.indpred is null
      and c.conkey <@ (i.indkey::int2[])[0:cardinality(c.conkey) - 1])),
  'every foreign key is indexed');

-- 2. Accounts and data -----------------------------------------------------

insert into auth.users (id, email) select t.id(p), p || '@example.test' from unnest(array['ann','bob','cat','dan','eve']) p;
select t.ok((select count(*) = 5 from public.profiles) and (select count(*) = 5 from public.user_settings),
  'sign-up creates profile and settings');
select t.ok((select bool_and(is_private and not social_enabled) from public.profiles), 'new profiles are private with social off');
select t.ok((select bool_and(default_workout_visibility = 'private') from public.user_settings), 'new workouts default to private');

insert into public.exercises (id, slug, name, type, equipment, primary_muscle, secondary_muscles, bodyweight_factor, leaderboard_eligible) values
  (t.id('bench'), 'barbell-bench-press', 'Bench press', 'weight_reps', 'barbell', 'chest', '{triceps,shoulders}', 0, true),
  (t.id('pullup'), 'pull-up', 'Pull-up', 'reps_only', 'none', 'lats', '{biceps}', 1, false);
insert into public.exercises (id, user_id, name, type, primary_muscle) values
  (t.id('ann-ex'), t.id('ann'), 'Ann special', 'weight_reps', 'chest'),
  (t.id('bob-ex'), t.id('bob'), 'Bob special', 'weight_reps', 'chest');

create function t.workout(p text, key text, vis text, day date) returns void language sql as $$
  insert into public.workouts (id, user_id, title, started_at, ended_at, time_zone, local_date, duration_s, body_weight_kg, visibility, published_at)
  values (t.id(key), t.id(p), key, day + time '10:00', day + time '11:00', 'Europe/Berlin', day, 3600, 80, vis, now());
  insert into public.workout_exercises (id, user_id, workout_id, exercise_id, exercise_name, exercise_type, primary_muscle, position)
  values (t.id(key || 'e'), t.id(p), t.id(key), t.id('bench'), 'Bench press', 'weight_reps', 'chest', 0);
  insert into public.workout_sets (id, user_id, workout_exercise_id, position, weight_kg, weight_entered, weight_unit, reps)
  values (t.id(key || 's'), t.id(p), t.id(key || 'e'), 0, 45.3592, 100, 'lb', 5);
  insert into public.workout_heart_rate (workout_id, user_id, source, average_bpm) values (t.id(key), t.id(p), 'watch', 120);
  insert into public.workout_stats (workout_id, user_id, set_count, volume_kg, external_volume_kg, calc_version)
  values (t.id(key), t.id(p), 1, 1000, 226.8, 1);
  insert into public.record_events (user_id, exercise_id, kind, value, workout_id, achieved_at, is_current, calc_version)
  select t.id(p), t.id('bench'), k, 100, t.id(key), day, false, 1 from unnest(array['heaviest_weight', 'best_set_volume']) k;
$$;
select t.workout('ann', 'w-private', 'private', '2026-12-01');
select t.workout('ann', 'w-followers', 'followers', '2026-12-08');
select t.workout('ann', 'w-everyone', 'everyone', '2026-12-15');
select t.workout('eve', 'w-eve', 'everyone', '2026-12-15');
update public.workout_exercises set load_entry = 'per_side' where id = t.id('w-followerse');

insert into public.routine_folders (id, user_id, title) values (t.id('folder'), t.id('ann'), 'Push');
insert into public.routines (id, user_id, folder_id, title) values (t.id('routine'), t.id('ann'), t.id('folder'), 'Day 1');
insert into public.routine_exercises (id, user_id, routine_id, exercise_id, position) values
  (t.id('re'), t.id('ann'), t.id('routine'), t.id('ann-ex'), 0);
insert into public.routine_sets (user_id, routine_exercise_id, position, rep_min, rep_max) values (t.id('ann'), t.id('re'), 0, 8, 12);
insert into public.body_measurements (user_id, measured_on, weight_kg) values (t.id('ann'), '2026-12-01', 80);
insert into public.progress_photos (user_id, taken_on, storage_path) values (t.id('ann'), '2026-12-01', t.id('ann') || '/p1.jpg');
insert into public.subscriptions (user_id, store, product, status, store_transaction_id, access_until) values
  (t.id('ann'), 'app_store', 'yearly', 'active', 'tx1', now() + interval '1 day'),
  (t.id('bob'), 'app_store', 'monthly', 'expired', 'tx2', now() - interval '1 day');

-- 3. Constraints -----------------------------------------------------------

insert into public.exercise_prefs (user_id, exercise_id, load_entry) values (t.id('ann'), t.id('bench'), 'per_side');
select t.ok((select load_entry = 'total' from public.workout_exercises where id = t.id('w-everyonee'))
  and (select load_entry = 'total' from public.exercises where id = t.id('bench')),
  'changing how a weight is typed leaves old workouts and the exercise alone');
select t.refused(format('update public.exercise_prefs set load_entry = ''double'' where user_id = %L', t.id('ann')),
  'only one dumbbell or everything lifted', '23514');

select t.refused(format('insert into public.workout_sets (user_id, workout_exercise_id, position, reps) values (%L, %L, 1, 0)',
  t.id('ann'), t.id('w-privatee')), '0 reps is refused on a normal set', '23514');
insert into public.workout_sets (user_id, workout_exercise_id, position, reps, set_type) values (t.id('ann'), t.id('w-privatee'), 1, 0, 'failure');
select t.ok(true, '0 reps is accepted on a failure set');
select t.refused(format('insert into public.workout_sets (user_id, workout_exercise_id, position, reps, rpe) values (%L, %L, 2, 5, 6.5)',
  t.id('ann'), t.id('w-privatee')), 'RPE 6.5 is refused', '23514');
select t.refused(format('insert into public.workout_sets (user_id, workout_exercise_id, position) values (%L, %L, 2)',
  t.id('ann'), t.id('w-privatee')), 'an empty set is refused', '23514');
select t.refused(format('insert into public.routine_exercises (user_id, routine_id, exercise_id, position) values (%L, %L, %L, 1)',
  t.id('ann'), t.id('routine'), t.id('bob-ex')), 'another person''s custom exercise is refused', '23514');
select t.refused(format('insert into public.routines (user_id, folder_id, title) values (%L, %L, ''x'')',
  t.id('bob'), t.id('folder')), 'another person''s folder is refused', '23503');
select t.refused(format('insert into public.exercise_media (exercise_id, kind, storage_path) values (%L, ''image'', ''x'')',
  t.id('bench')), 'built-in media without a licence is refused', '23514');
select t.refused(format('delete from public.exercises where id = %L', t.id('bench')), 'an exercise with history cannot be deleted', '23503');
select t.refused(format('update public.profiles set username = ''Has Space'' where id = %L', t.id('ann')), 'bad username is refused', '23514');
update public.workouts set import_fingerprint = 'f1' where id = t.id('w-private');
select t.refused(format('update public.workouts set import_fingerprint = ''f1'' where id = %L', t.id('w-followers')),
  'the same workout cannot be imported twice', '23505');
select t.refused(format('update public.record_events set is_current = true where user_id = %L and kind = ''heaviest_weight''', t.id('ann')),
  'only one current record per kind', '23505');
-- Swapping two positions in one transaction must work.
begin;
insert into public.routine_exercises (id, user_id, routine_id, exercise_id, position) values
  (t.id('re2'), t.id('ann'), t.id('routine'), t.id('bench'), 1);
update public.routine_exercises set position = 1 where id = t.id('re');
update public.routine_exercises set position = 0 where id = t.id('re2');
commit;
select t.ok((select position = 1 from public.routine_exercises where id = t.id('re')), 'exercises can swap places');

-- 4. Revisions -------------------------------------------------------------

select t.ok((select rev from public.routines where id = t.id('routine')) > (select rev from public.routine_folders where id = t.id('folder')),
  'later changes get higher revisions');
delete from public.routine_folders where id = t.id('folder');
select t.ok((select folder_id is null and user_id is not null from public.routines where id = t.id('routine')), 'deleting a folder keeps its routines');
select t.ok(exists (select 1 from public.sync_tombstones where kind = 'folder' and entity_key = t.id('folder')::text), 'a deletion leaves a tombstone');
select t.ok((select rev from public.routines where id = t.id('routine')) > 0
  and (select max(rev) from (select rev from public.routines where user_id = t.id('ann') union all
       select rev from public.sync_tombstones where user_id = t.id('ann')) x)
    = (select rev from public.sync_state where user_id = t.id('ann')), 'the counter matches the newest change');
select t.ok((select count(*) = 1 from private.jobs where dedupe_key = 'recalculate:' || t.id('ann') and done_at is null),
  'many changes queue one recalculation');

-- 5. Isolation -------------------------------------------------------------

update public.profiles set social_enabled = true where id in (t.id('ann'), t.id('bob'), t.id('cat'), t.id('dan'));
select t.be('cat'); set role authenticated;
do $$
declare r record; n bigint;
begin
  for r in select c.table_name from information_schema.columns c
    join information_schema.role_table_grants g on g.table_schema = 'public' and g.table_name = c.table_name
      and g.grantee = 'authenticated' and g.privilege_type = 'SELECT'
    join pg_tables p on p.schemaname = 'public' and p.tablename = c.table_name
    where c.table_schema = 'public' and c.column_name = 'user_id'
      and c.table_name not in ('workout_likes', 'comments', 'comment_likes')
  loop
    execute format('select count(*) from public.%I where user_id <> auth.uid()', r.table_name) into n;
    if n <> 0 then raise exception 'FAILED: % leaks % rows', r.table_name, n; end if;
  end loop;
  perform t.ok(true, 'no table shows another person''s rows');
end $$;
select t.ok((select count(*) = 1 from public.profiles), 'the profiles table shows only yourself');
select t.refused('select * from private.jobs', 'private tables are closed', '42501');
select t.refused(format('insert into public.workouts (user_id, title, started_at, ended_at, time_zone, local_date, duration_s)
  values (%L, ''x'', now(), now(), ''UTC'', current_date, 1)', t.id('cat')), 'clients cannot insert workouts directly', '42501');
select t.refused(format('insert into public.subscriptions (user_id, store, product, status, store_transaction_id) values (%L, ''promo'', ''lifetime'', ''active'', ''free'')',
  t.id('cat')), 'clients cannot give themselves a subscription', '42501');
select t.refused('update public.profiles set suspended_at = null', 'clients cannot lift a suspension', '42501');
select t.ok(t.affected(format('update public.profiles set bio = ''hacked'' where id = %L', t.id('ann'))) = 0, 'clients cannot edit another profile');
select t.ok(not public.has_pro(), 'no subscription means no Pro');

-- 6. Private profile, follow, approve ---------------------------------------

select t.ok((select count(*) = 1 from public.visible_profiles where id = t.id('ann')), 'a private profile shows its card');
select t.ok((select count(*) = 0 from public.visible_workouts where user_id = t.id('ann')), 'a private profile hides its workouts from strangers');
reset role; select t.be('bob'); set role authenticated;
select t.ok(not public.has_pro(), 'an expired subscription is not Pro');
insert into public.follows (follower_id, followee_id, status) values (t.id('bob'), t.id('ann'), 'accepted');
select t.ok((select status = 'requested' from public.follows), 'following a private profile only makes a request');
select t.ok((select count(*) = 0 from public.visible_workouts where user_id = t.id('ann')), 'a request shows nothing yet');
select t.refused('update public.follows set status = ''accepted''', 'you cannot approve your own request', '42501');
select t.refused(format('insert into public.follows (follower_id, followee_id) values (%L, %L)', t.id('cat'), t.id('ann')),
  'you cannot follow in someone else''s name', '42501');
reset role; select t.be('ann'); set role authenticated;
select t.ok(public.has_pro(), 'an active subscription is Pro');
update public.follows set status = 'accepted' where follower_id = t.id('bob');
reset role; select t.be('bob'); set role authenticated;
select t.ok((select array_agg(title order by title) = array['w-everyone', 'w-followers'] from public.visible_workouts where user_id = t.id('ann')),
  'a follower sees shared workouts and never private ones');
select t.ok((select count(*) = 2 from public.visible_workout_sets s join public.visible_workouts w on w.id = s.workout_id where w.user_id = t.id('ann')),
  'a follower sees the sets of shared workouts only');
select t.ok((select bool_and(volume_kg = 226.8) from public.visible_workouts where user_id = t.id('ann')), 'others see volume without body weight');
select t.ok((select array_agg(e.load_entry order by e.load_entry) = array['per_side', 'total'] from public.visible_workout_exercises e
  join public.visible_workouts w on w.id = e.workout_id where w.user_id = t.id('ann')), 'others see whether a weight is per dumbbell');
select t.ok((select count(*) = 0 from public.visible_records where user_id = t.id('ann') and kind = 'best_set_volume')
  and (select count(*) = 2 from public.visible_records where user_id = t.id('ann')), 'others never see volume records');
select t.ok((select count(*) = 0 from public.visible_heart_rate), 'heart rate is hidden by default');
select t.ok((select count(*) = 0 from information_schema.columns where table_schema = 'public' and table_name like 'visible_%'
  and column_name like '%body_weight%'), 'no shared view has a body weight column');

-- 7. Likes, comments, reports ----------------------------------------------

insert into public.workout_likes values (t.id('bob'), t.id('w-followers'));
insert into public.comments (id, workout_id, user_id, body) values (t.id('c1'), t.id('w-followers'), t.id('bob'), 'Nice session');
select t.refused(format('insert into public.workout_likes values (%L, %L)', t.id('bob'), t.id('w-private')), 'you cannot like what you cannot see', '42501');
select t.refused(format('insert into public.comments (workout_id, user_id, body) values (%L, %L, ''x'')', t.id('w-private'), t.id('bob')),
  'you cannot comment on what you cannot see', '42501');
select t.refused(format('insert into public.comments (workout_id, user_id, parent_id, body) values (%L, %L, %L, ''x'')',
  t.id('w-everyone'), t.id('bob'), t.id('c1')), 'a reply must stay on the same workout', '23503');
insert into public.reports (reporter_id, reported_user_id, target_kind, target_id, reason) values (t.id('bob'), t.id('ann'), 'workout', t.id('w-everyone'), 'spam');
reset role; select t.be('ann'); set role authenticated;
select t.ok((select count(*) = 0 from public.reports), 'a report is not shown to the person reported');
select t.ok((select comment_count = 1 and like_count = 1 from public.visible_workouts where id = t.id('w-followers')), 'counts are right');
select t.ok(t.affected(format('delete from public.comments where id = %L', t.id('c1'))) = 1, 'the owner can delete a comment on their workout');
reset role;
insert into private.blocked_terms values ('badword');
select t.be('bob'); set role authenticated;
select t.refused(format('insert into public.comments (workout_id, user_id, body) values (%L, %L, ''a BADWORD here'')', t.id('w-followers'), t.id('bob')),
  'filtered words are refused', '23514');
reset role;
update public.profiles set suspended_at = now() where id = t.id('bob');
set role authenticated;
select t.refused(format('insert into public.comments (workout_id, user_id, body) values (%L, %L, ''hello'')', t.id('w-followers'), t.id('bob')),
  'a suspended person cannot comment', '42501');
reset role;
update public.profiles set suspended_at = null where id = t.id('bob');

-- 8. Public profile and blocking -------------------------------------------

update public.profiles set is_private = false where id = t.id('ann');
select t.be('dan'); set role authenticated;
select t.ok((select array_agg(title) = array['w-everyone'] from public.visible_workouts where user_id = t.id('ann')),
  'a public profile shows only workouts for everyone');
insert into public.follows (follower_id, followee_id) values (t.id('dan'), t.id('ann'));
select t.ok((select status = 'accepted' from public.follows where follower_id = t.id('dan')), 'following a public profile works at once');
insert into storage.objects (bucket_id, name) values ('workout-media', t.id('dan') || '/x/y.jpg');
select t.refused(format('insert into storage.objects (bucket_id, name) values (''workout-media'', %L)', t.id('ann') || '/x/y.jpg'),
  'you cannot upload into another person''s folder', '42501');
reset role;
insert into storage.objects (bucket_id, name) values
  ('workout-media', t.id('ann') || '/' || t.id('w-everyone') || '/a.jpg'),
  ('workout-media', t.id('ann') || '/' || t.id('w-private') || '/b.jpg'),
  ('progress-photos', t.id('ann') || '/p1.jpg');
set role authenticated;
select t.ok((select count(*) = 1 from storage.objects where name like t.id('ann') || '%'),
  'others can open photos of visible workouts only, never progress photos');
reset role; select t.be('ann'); set role authenticated;
insert into public.blocks (blocker_id, blocked_id) values (t.id('ann'), t.id('dan'));
reset role; select t.be('dan'); set role authenticated;
select t.ok((select count(*) = 0 from public.visible_profiles where id = t.id('ann'))
  and (select count(*) = 0 from public.visible_workouts where user_id = t.id('ann'))
  and (select count(*) = 0 from public.follows)
  and (select count(*) = 0 from storage.objects where name like t.id('ann') || '%'), 'a block hides everything and ends the follow');
select t.ok((select count(*) = 0 from public.blocks), 'a blocked person cannot see the block');
select t.refused(format('insert into public.follows (follower_id, followee_id) values (%L, %L)', t.id('dan'), t.id('ann')),
  'a blocked person cannot follow again', '42501');
reset role; select t.be('ann'); set role authenticated;
select t.ok((select count(*) = 0 from public.visible_profiles where id = t.id('dan')), 'a block works in both directions');
reset role;

-- 9. Signed out -------------------------------------------------------------

select t.be(''); set role anon;
select t.ok((select count(*) = 2 from public.exercises), 'signed out: built-in exercises only');
select t.refused('select * from public.visible_workouts', 'signed out: no workouts', '42501');
select t.refused('select * from public.visible_profiles', 'signed out: no profiles', '42501');
select t.refused('select * from public.share_links', 'signed out: share links cannot be listed', '42501');
reset role;

-- 10. Deleting an account ---------------------------------------------------

insert into public.reports (reporter_id, reported_user_id, target_kind, target_id, reason) values (t.id('bob'), t.id('eve'), 'profile', t.id('eve'), 'spam');
update public.profiles set avatar_path = t.id('eve') || '/me.jpg' where id = t.id('eve');
insert into public.workout_media (user_id, workout_id, kind, storage_path, position) values (t.id('eve'), t.id('w-eve'), 'image', 'eve/w/1.jpg', 0);
insert into public.exercises (id, user_id, name, type, primary_muscle) values (t.id('eve-ex'), t.id('eve'), 'Eve special', 'weight_reps', 'chest');
update public.workout_exercises set exercise_id = t.id('eve-ex') where id = t.id('w-evee');
insert into public.routine_folders (id, user_id, title) values (t.id('eve-f'), t.id('eve'), 'F');
insert into public.routines (id, user_id, folder_id, title) values (t.id('eve-r'), t.id('eve'), t.id('eve-f'), 'R');
update public.workouts set routine_id = t.id('eve-r') where id = t.id('w-eve');
insert into public.pinned_notes (user_id, exercise_id, content) values (t.id('eve'), t.id('eve-ex'), 'note');
delete from auth.users where id = t.id('eve');
do $$
declare r record; n bigint;
begin
  for r in select c.table_schema, c.table_name, c.column_name from information_schema.columns c
    join pg_tables p on p.schemaname = c.table_schema and p.tablename = c.table_name
    where c.table_schema in ('public', 'private') and c.data_type = 'uuid'
      and (c.column_name in ('user_id', 'follower_id', 'followee_id', 'blocker_id', 'blocked_id', 'reporter_id',
           'reported_user_id', 'actor_id', 'mentioned_id', 'created_by', 'moderator_id')
           or (c.table_name = 'profiles' and c.column_name = 'id'))
  loop
    execute format('select count(*) from %I.%I where %I = %L', r.table_schema, r.table_name, r.column_name, t.id('eve')) into n;
    if n <> 0 then raise exception 'FAILED: % rows left in %.%', n, r.table_name, r.column_name; end if;
  end loop;
  perform t.ok(true, 'deleting an account removes every row about the person');
end $$;
select t.ok((select count(*) = 2 from private.jobs where kind = 'delete_file' and payload ->> 'path' in ('eve/w/1.jpg', t.id('eve') || '/me.jpg')),
  'deleting an account queues its files for removal');
select t.ok((select count(*) = 1 from public.reports where target_id = t.id('eve') and reported_user_id is null), 'a report survives without naming the person');
select t.ok((select count(*) = 3 from public.workouts where user_id = t.id('ann')), 'other people keep their data');

-- 11. Sync -------------------------------------------------------------------
-- fay has two phones, p1 and p2. Every push goes through the function, as the signed-in person.

insert into auth.users (id, email) values (t.id('fay'), 'fay@example.test');
insert into public.devices (id, user_id, platform) values (t.id('p1'), t.id('fay'), 'ios'), (t.id('p2'), t.id('fay'), 'ios');
create function t.doc(title text, reps int default 5, ex text default 'bench', sid text default 'fs') returns jsonb language sql as $$
  select jsonb_build_object('title', title, 'started_at', '2026-05-01T10:00:00Z', 'ended_at', '2026-05-01T11:00:00Z',
    'time_zone', 'Europe/Berlin', 'local_date', '2026-05-01', 'duration_s', 3600, 'hidden_at', '2026-05-01T10:00:00Z', 'user_id', t.id('ann'), 'not_a_column', 1,
    'exercises', jsonb_build_array(jsonb_build_object('id', t.id(sid || 'e'), 'exercise_id', t.id(ex), 'exercise_name', 'Bench press',
      'exercise_type', 'weight_reps', 'equipment', 'barbell', 'primary_muscle', 'chest', 'secondary_muscles', jsonb_build_array('triceps'),
      'bodyweight_factor', 0, 'load_entry', 'total',
      'sets', jsonb_build_array(
        jsonb_build_object('id', t.id(sid || '1'), 'set_type', 'warmup', 'weight_kg', 45.3592, 'weight_entered', 100, 'weight_unit', 'lb', 'reps', 8),
        jsonb_build_object('id', t.id(sid || '2'), 'set_type', 'normal', 'weight_kg', 60, 'weight_entered', 60, 'weight_unit', 'kg', 'reps', reps)))))
$$;
create function t.push(phone text, mutation text, kind text, key text, op text, base bigint, edited timestamptz, content jsonb default null) returns jsonb language sql as $$
  select public.sync_push(t.id(phone), jsonb_build_array(jsonb_build_object('mutation_id', t.id(mutation), 'kind', kind, 'key', key, 'op', op,
    'base_rev', base, 'edited_at', edited, 'content', content))) -> 0
$$;
grant execute on all functions in schema t to authenticated;
create table t.a (k text primary key, v jsonb);
grant all on t.a to authenticated;

select t.be('fay'); set role authenticated;
insert into t.a values ('first', t.push('p1', 'm1', 'workout', t.id('fw')::text, 'upsert', 0, '2026-05-01 11:00Z', t.doc('One')));
select t.ok((select v ->> 'status' = 'ok' and (v ->> 'rev')::int > 0 from t.a where k = 'first'), 'sync: a workout is taken');
insert into t.a values ('again', t.push('p1', 'm1', 'workout', t.id('fw')::text, 'upsert', 0, '2026-05-01 11:00Z', t.doc('Changed')));
select t.ok((select a.v = b.v from t.a a, t.a b where a.k = 'first' and b.k = 'again')
  and (select count(*) = 1 and min(title) = 'One' from public.workouts), 'sync: a repeated change gets its first answer and does nothing');
insert into t.a values ('pull', public.sync_pull(0, 100));
select t.ok((select w -> 'content' ->> 'title' = 'One' and w ->> 'key' = t.id('fw')::text
    and jsonb_array_length(w -> 'content' -> 'exercises' -> 0 -> 'sets') = 2
    and w -> 'content' -> 'exercises' -> 0 -> 'sets' -> 0 ->> 'set_type' = 'warmup'
    and (w -> 'content' -> 'exercises' -> 0 -> 'sets' -> 0 ->> 'weight_entered')::numeric = 100
  from t.a, jsonb_array_elements(v -> 'items') w where k = 'pull' and w ->> 'kind' = 'workout'), 'sync: the other phone gets it whole and in order');
select t.ok((select bool_and(user_id = t.id('fay') and hidden_at is null and published_at is null) from public.workouts)
  and not (select v::text like '%hidden_at%' from t.a where k = 'pull'), 'sync: a phone cannot set the owner or what the server decides');
select t.ok((select (v ->> 'next')::bigint = (select rev from public.sync_state) and not (v ->> 'more')::boolean from t.a where k = 'pull')
  and (select jsonb_array_length(public.sync_pull((select rev from public.sync_state)) -> 'items') = 0), 'sync: after a pull there is nothing left to pull');

-- Pages: following "next" from 0 with one item a page gives the same items as one large page.
do $$
declare since bigint := 0; p jsonb; seen int := 0;
begin
  for i in 1..20 loop
    p := public.sync_pull(since, 1); seen := seen + jsonb_array_length(p -> 'items'); since := (p ->> 'next')::bigint;
    exit when not (p ->> 'more')::boolean;
  end loop;
  perform t.ok(seen = (select jsonb_array_length(v -> 'items') from t.a where k = 'pull') and since = (select rev from public.sync_state), 'sync: small pages lose nothing');
end $$;

-- p1 and p2 both start from the first revision. p2 edits later, but p1 sends last.
insert into t.a select 'p2', t.push('p2', 'm2', 'workout', t.id('fw')::text, 'upsert', (v ->> 'rev')::bigint, '2026-05-01 13:00Z', t.doc('Later', 6)) from t.a where k = 'first';
insert into t.a select 'p1', t.push('p1', 'm3', 'workout', t.id('fw')::text, 'upsert', (v ->> 'rev')::bigint, '2026-05-01 12:00Z', t.doc('Earlier', 7)) from t.a where k = 'first';
select t.ok((select v ->> 'kept' = 'server' and v -> 'item' -> 'content' ->> 'title' = 'Later' from t.a where k = 'p1')
  and (select title = 'Later' from public.workouts), 'sync: the later edit wins, whatever arrives last');
select t.ok((select count(*) = 1 and min(losing_version ->> 'title') = 'Earlier' and bool_and(losing_device_id = t.id('p1')) from public.sync_conflicts), 'sync: the version that lost is kept');
insert into t.a select 'p1b', t.push('p1', 'm4', 'workout', t.id('fw')::text, 'upsert', (v ->> 'rev')::bigint, '2026-05-01 14:00Z', t.doc('Latest', 8)) from t.a where k = 'first';
select t.ok((select title = 'Latest' from public.workouts) and (select count(*) = 1 from public.sync_conflicts where losing_version ->> 'title' = 'Later'), 'sync: a later edit from an older version wins and keeps the other');

-- Deleting against editing.
insert into t.a select 'gone-late', t.push('p2', 'm5', 'workout', t.id('fw')::text, 'delete', 0, '2026-05-01 13:30Z');
select t.ok((select v ->> 'kept' = 'server' from t.a where k = 'gone-late') and (select count(*) = 1 from public.workouts), 'sync: an earlier deletion does not beat a later edit');
insert into t.a select 'gone', t.push('p2', 'm6', 'workout', t.id('fw')::text, 'delete', (v ->> 'rev')::bigint, '2026-05-01 15:00Z') from t.a where k = 'p1b';
select t.ok((select count(*) = 0 from public.workouts)
  and (select count(*) = 1 from jsonb_array_elements(public.sync_pull(0) -> 'deleted') d where d ->> 'key' = t.id('fw')::text and d ->> 'rev' = (select v ->> 'rev' from t.a where k = 'gone')), 'sync: a deletion reaches the other phone');
insert into t.a select 'late', t.push('p1', 'm7', 'workout', t.id('fw')::text, 'upsert', (v ->> 'rev')::bigint, '2026-05-01 14:30Z', t.doc('Too late')) from t.a where k = 'p1b';
select t.ok((select v ->> 'kept' = 'server' and v -> 'item' = 'null' from t.a where k = 'late') and (select count(*) = 0 from public.workouts), 'sync: an edit from before the deletion stays deleted');
insert into t.a select 'back', t.push('p1', 'm8', 'workout', t.id('fw')::text, 'upsert', (v ->> 'rev')::bigint, '2026-05-01 16:00Z', t.doc('Back')) from t.a where k = 'p1b';
select t.ok((select title = 'Back' from public.workouts) and (select count(*) = 0 from public.sync_tombstones where kind = 'workout'), 'sync: an edit after the deletion brings it back');

-- One bad change among good ones.
insert into t.a values ('mixed', public.sync_push(t.id('p1'), jsonb_build_array(
  jsonb_build_object('mutation_id', t.id('x1'), 'kind', 'workout', 'key', t.id('fw1'), 'op', 'upsert', 'base_rev', 0, 'edited_at', now(), 'content', t.doc('Good', 5, 'bench', 'g1')),
  jsonb_build_object('mutation_id', t.id('x2'), 'kind', 'workout', 'key', t.id('fw2'), 'op', 'upsert', 'base_rev', 0, 'edited_at', now(), 'content', t.doc('Not my exercise', 5, 'bob-ex', 'g2')),
  jsonb_build_object('mutation_id', t.id('x3'), 'kind', 'workout', 'key', t.id('fw3'), 'op', 'upsert', 'base_rev', 0, 'edited_at', now(), 'content', t.doc('', 5, 'bench', 'g3')),
  jsonb_build_object('mutation_id', t.id('x4'), 'kind', 'workout', 'key', t.id('w-private'), 'op', 'upsert', 'base_rev', 0, 'edited_at', now(), 'content', t.doc('Stolen', 5, 'bench', 'g4')),
  jsonb_build_object('mutation_id', t.id('x5'), 'kind', 'subscription', 'key', 'me', 'op', 'upsert', 'base_rev', 0, 'edited_at', now(), 'content', '{}'::jsonb),
  jsonb_build_object('mutation_id', t.id('x6'), 'kind', 'settings', 'key', 'me', 'op', 'delete', 'base_rev', 999, 'edited_at', now()),
  jsonb_build_object('mutation_id', t.id('x7'), 'kind', 'settings', 'key', 'me', 'op', 'upsert', 'base_rev', 0, 'edited_at', '2020-01-01T00:00:00Z', 'content', jsonb_build_object('weight_unit', 'lb')),
  jsonb_build_object('mutation_id', t.id('x8'), 'kind', 'exercise_pref', 'key', t.id('bench'), 'op', 'upsert', 'base_rev', 0, 'edited_at', now() + interval '1 year', 'content', jsonb_build_object('rest_seconds', 150)))));
select t.ok((select string_agg(x ->> 'status', ',' order by n) = 'ok,refused,refused,refused,refused,refused,ok,ok' from t.a, jsonb_array_elements(v) with ordinality y (x, n) where k = 'mixed'),
  'sync: a refused change does not undo the others');
select t.ok((select count(*) = 2 from public.workouts), 'sync: nothing of a refused workout remains');
select t.ok((select weight_unit = 'lb' and default_rest_seconds = 90 from public.user_settings), 'sync: settings from before the sign-up win over the defaults, and others stay');
select t.ok((select edited_at < now() + interval '6 minutes' and rest_seconds = 150 from public.exercise_prefs), 'sync: a wrong clock cannot win for ever');
select t.refused(format('select public.sync_push(%L, (select jsonb_agg(1) from generate_series(1, 51)))', t.id('p1')), 'sync: at most 50 changes at once', '22023');
select t.refused(format('select private.sync_write(%L, ''settings'', ''me'', now(), ''{}'')', t.id('ann')), 'sync: the inner functions are closed', '42501');
reset role;
select t.ok((select count(*) = 3 from public.workouts where user_id = t.id('ann')), 'sync: someone else''s workout is untouched');

-- Deleted on two phones, and edited on a third between the two.
select t.be('fay'); set role authenticated;
insert into t.a values ('twice', t.push('p1', 'm40', 'workout', t.id('fw40')::text, 'upsert', 0, '2026-06-01 10:00Z', t.doc('Gone', 5, 'bench', 'fg')));
insert into t.a values ('twice 1', t.push('p1', 'm41', 'workout', t.id('fw40')::text, 'delete', 0, '2026-06-01 11:00Z'));
insert into t.a values ('twice 3', t.push('p2', 'm42', 'workout', t.id('fw40')::text, 'delete', 0, '2026-06-01 13:00Z'));
insert into t.a values ('twice 2', t.push('p2', 'm43', 'workout', t.id('fw40')::text, 'upsert', 0, '2026-06-01 12:00Z', t.doc('Back again', 5, 'bench', 'fg')));
select t.ok((select v ->> 'kept' = 'server' and v -> 'item' = 'null'::jsonb from t.a where k = 'twice 2')
  and (select count(*) = 0 from public.workouts where id = t.id('fw40')), 'sync: an edit from before the last deletion does not bring a workout back');
reset role;

-- Notes, plates, body weight and the files of a workout.
select t.be('fay'); set role authenticated;
insert into t.a values
  ('note', t.push('p1', 'm30', 'pinned_note', t.id('fn')::text, 'upsert', 0, now(), jsonb_build_object('exercise_id', t.id('bench'), 'content', 'Seat on 4'))),
  ('rack', t.push('p1', 'm31', 'equipment_profile', t.id('fr')::text, 'upsert', 0, now(), jsonb_build_object('name', 'Mine', 'is_default', true, 'bars', '[]'::jsonb, 'plates', '[]'::jsonb))),
  ('weight', t.push('p1', 'm32', 'measurement', '2026-05-02', 'upsert', 0, now(), jsonb_build_object('measured_on', '2026-05-02', 'weight_kg', 78))),
  ('weight again', t.push('p2', 'm33', 'measurement', '2026-05-02', 'upsert', 0, now() + interval '1 second', jsonb_build_object('measured_on', '2026-05-02', 'weight_kg', 77))),
  ('media', t.push('p1', 'm34', 'workout', t.id('fw30')::text, 'upsert', 0, now(), t.doc('With a photo', 5, 'bench', 'fm') || jsonb_build_object('media', jsonb_build_array(
    jsonb_build_object('id', t.id('fp'), 'kind', 'image', 'storage_path', t.id('fay') || '/' || t.id('fw30') || '/a.jpg', 'thumbnail_path', null, 'width', 1600, 'height', 1200))))),
  ('stolen file', t.push('p1', 'm35', 'workout', t.id('fw31')::text, 'upsert', 0, now(), t.doc('Of someone else', 5, 'bench', 'fo') || jsonb_build_object('media', jsonb_build_array(
    jsonb_build_object('id', t.id('fq'), 'kind', 'image', 'storage_path', t.id('ann') || '/' || t.id('w-private') || '/b.jpg', 'thumbnail_path', null, 'width', 1, 'height', 1)))));
select t.ok((select bool_and(v ->> 'status' = 'ok') from t.a where k in ('note', 'rack', 'weight', 'weight again', 'media')), 'sync: notes, plates, body weight and photos are taken');
select t.ok((select v ->> 'status' = 'refused' from t.a where k = 'stolen file'), 'sync: a workout cannot show a file of someone else');
select t.ok((select count(*) = 1 and min(weight_kg) = 77 from public.body_measurements), 'sync: one weigh-in a day, and the later one counts');
select t.ok((select string_agg(i ->> 'kind', ',' order by i ->> 'kind') like '%equipment_profile%measurement%pinned_note%' and bool_or(i -> 'content' -> 'media' -> 0 ->> 'width' = '1600')
  from jsonb_array_elements(public.sync_pull(0) -> 'items') i), 'sync: another phone gets all of them');
reset role;
select t.be('bob'); set role authenticated;
select t.ok((select count(*) = 0 from public.pinned_notes) and (select count(*) = 0 from public.equipment_profiles) and (select count(*) = 0 from public.body_measurements)
  and (select count(*) = 0 from public.workout_media where storage_path like t.id('fay') || '%'), 'notes, plates, body weight and photos of others cannot be read');
reset role;

-- Own exercises, folders and routines.
create function t.plan(title text, ex text, kg numeric, sid text, folder uuid default null, place int default 0) returns jsonb language sql as $$
  select jsonb_build_object('title', title, 'notes', null, 'folder_id', folder, 'position', place, 'visibility', 'private', 'exercises', jsonb_build_array(
    jsonb_build_object('id', t.id(sid || 'e'), 'exercise_id', t.id(ex), 'superset_group', null, 'rest_seconds', 120, 'notes', 'Slow', 'sets', jsonb_build_array(
      jsonb_build_object('id', t.id(sid || '1'), 'set_type', 'warmup', 'weight_kg', 45.3592, 'weight_entered', 100, 'weight_unit', 'lb', 'reps', 10, 'rep_min', null, 'rep_max', null),
      jsonb_build_object('id', t.id(sid || '2'), 'set_type', 'normal', 'weight_kg', kg, 'weight_entered', kg, 'weight_unit', 'kg', 'reps', null, 'rep_min', 8, 'rep_max', 12)))))
$$;
create function t.own(name text, file text) returns jsonb language sql as $$
  select jsonb_build_object('name', name, 'type', 'weight_reps', 'equipment', 'machine', 'primary_muscle', 'chest', 'secondary_muscles', jsonb_build_array('triceps'),
    'leaderboard_eligible', true, 'media', jsonb_build_array(jsonb_build_object('id', t.id(name || 'm'), 'kind', 'image', 'storage_path', file, 'thumbnail_path', null, 'width', 800, 'height', 600)))
$$;
grant execute on all functions in schema t to authenticated;
select t.be('fay'); set role authenticated;
insert into t.a values
  ('own ex', t.push('p1', 'r1', 'exercise', t.id('fx')::text, 'upsert', 0, '2026-07-01 10:00Z', t.own('Hall press', t.id('fay') || '/' || t.id('fx') || '/a.jpg'))),
  ('own ex file', t.push('p1', 'r2', 'exercise', t.id('fx2')::text, 'upsert', 0, now(), t.own('Stolen picture', t.id('ann') || '/' || t.id('fx2') || '/a.jpg'))),
  ('built-in', t.push('p1', 'r3', 'exercise', t.id('bench')::text, 'upsert', 0, now(), t.own('Mine now', t.id('fay') || '/' || t.id('bench') || '/a.jpg'))),
  ('folder', t.push('p1', 'r4', 'folder', t.id('ff')::text, 'upsert', 0, '2026-07-01 10:00Z', '{"title": "Push and pull", "position": 0}')),
  ('routine', t.push('p1', 'r5', 'routine', t.id('fr1')::text, 'upsert', 0, '2026-07-01 10:00Z', t.plan('Push', 'fx', 80, 'fr1', t.id('ff'))));
select t.ok((select bool_and(v ->> 'status' = 'ok') from t.a where k in ('own ex', 'folder', 'routine')), 'sync: an own exercise, a folder and a routine are taken');
select t.ok((select bool_and(v ->> 'status' = 'refused') from t.a where k in ('own ex file', 'built-in')), 'sync: nobody takes a file of someone else or a built-in exercise');
select t.ok((select user_id = t.id('fay') and not leaderboard_eligible from public.exercises where id = t.id('fx')), 'sync: an own exercise never gets on a leaderboard');
select t.ok((select i -> 'content' -> 'media' -> 0 ->> 'width' = '800' from jsonb_array_elements(public.sync_pull(0) -> 'items') i where i ->> 'key' = t.id('fx')::text), 'sync: with its picture');
select t.ok((select i -> 'content' -> 'folder_id' = to_jsonb(t.id('ff')) and i #>> '{content,exercises,0,exercise_name}' = 'Hall press' and i #>> '{content,exercises,0,sets,1,rep_max}' = '12'
  and i #>> '{content,exercises,0,sets,0,weight_unit}' = 'lb' from jsonb_array_elements(public.sync_pull(0) -> 'items') i where i ->> 'kind' = 'routine'), 'sync: another phone gets the whole routine');
insert into t.a select 'moved', t.push('p1', 'r6', 'routine', t.id('fr1')::text, 'upsert', (v ->> 'rev')::bigint, '2026-07-01 11:00Z', t.plan('Push', 'fx', 80, 'fr1', t.id('ff'), 3)) from t.a where k = 'routine';
insert into t.a select 'moved elsewhere', t.push('p2', 'r7', 'routine', t.id('fr1')::text, 'upsert', (v ->> 'rev')::bigint, '2026-07-01 12:00Z', t.plan('Push', 'fx', 80, 'fr1', t.id('ff'), 5)) from t.a where k = 'routine';
select t.ok((select position = 5 from public.routines where id = t.id('fr1')) and (select count(*) = 0 from public.sync_conflicts where kind = 'routine'), 'sync: another place in the list is no conflict');
insert into t.a select 'heavier', t.push('p1', 'r8', 'routine', t.id('fr1')::text, 'upsert', (v ->> 'rev')::bigint, '2026-07-01 13:00Z', t.plan('Push', 'fx', 85, 'fr1', t.id('ff'), 5)) from t.a where k = 'moved';
select t.ok((select count(*) = 1 from public.sync_conflicts where kind = 'routine'), 'sync: the routine that lost is kept');
insert into t.a select 'no folder', t.push('p2', 'r9', 'folder', t.id('ff')::text, 'delete', (v ->> 'rev')::bigint, '2026-07-01 14:00Z') from t.a where k = 'folder';
select t.ok((select folder_id is null and rev > (select (v ->> 'rev')::bigint from t.a where k = 'heavier') from public.routines where id = t.id('fr1')), 'sync: a routine outlives its folder, and the phones hear of it');
insert into t.a select 'late folder', t.push('p1', 'r10', 'routine', t.id('fr2')::text, 'upsert', 0, '2026-07-01 15:00Z', t.plan('Pull', 'bench', 60, 'fr2', t.id('ff')));
select t.ok((select folder_id is null from public.routines where id = t.id('fr2')), 'sync: a routine for a deleted folder is taken without it');
reset role;
select t.ok((select count(*) = 0 from public.sync_tombstones where kind = 'routine'), 'sync: rewriting a routine leaves no trace of a deletion');
select t.be('bob'); set role authenticated;
select t.ok((select count(*) = 0 from public.exercises where user_id = t.id('fay')) and (select count(*) = 0 from public.exercise_media where user_id = t.id('fay'))
  and (select count(*) = 0 from public.routine_folders where user_id = t.id('fay')) and (select count(*) = 0 from public.routines where user_id = t.id('fay'))
  and (select count(*) = 0 from public.routine_sets where user_id = t.id('fay')), 'own exercises, folders and routines of others cannot be read');
insert into t.a values ('not mine', t.push('p1', 'r11', 'routine', t.id('br')::text, 'upsert', 0, now(), t.plan('With her exercise', 'fx', 60, 'br')));
select t.ok((select v ->> 'status' = 'refused' from t.a where k = 'not mine'), 'sync: a routine cannot use an exercise of someone else');
reset role;

-- Someone else, and nobody.
select t.be('bob'); set role authenticated;
select t.ok((public.sync_pull(0) ->> 'items') not like '%Good%', 'sync: a pull holds only your own data');
insert into t.a values ('thief', t.push('p1', 'm20', 'workout', t.id('fw1')::text, 'delete', 0, now()));
reset role;
select t.ok((select count(*) = 1 from public.workouts where id = t.id('fw1')), 'sync: nobody can delete someone else''s workout');
select t.be(''); set role anon;
select t.refused('select public.sync_pull(0)', 'signed out: no pull', '42501');
select t.refused('select public.sync_push(null, ''[]'')', 'signed out: no push', '42501');
reset role;

\o
select 'ok ' || n || ' - ' || name from t.passed order by n;
select 'tables: ' || (select count(*) from pg_tables where schemaname = 'public') || ' public, '
  || (select count(*) from pg_tables where schemaname = 'private') || ' private; views: '
  || (select count(*) from pg_views where schemaname = 'public') || '; policies: '
  || (select count(*) from pg_policies where schemaname in ('public', 'storage')) || '; checks passed: ' || (select count(*) from t.passed);
