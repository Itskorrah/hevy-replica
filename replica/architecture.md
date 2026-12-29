# Architecture: strength training tracker (working title)

An independent rebuild of the core features studied in [recon.md](recon.md). Written 2026-12-28, Stage 2.

Companion files:

- [schema.sql](schema.sql): the server database
- [schema-test/](schema-test/): runs the schema on a throwaway PostgreSQL and checks it
- [build-plan.csv](build-plan.csv): every feature with its milestone

**How claims are marked.** `[V n]` is verified in source n of the list at the end. `[T]` was tested on this Mac. `[A]` is an assumption that still has to be proven. Everything else is our own decision.

## Summary

- **One app for both phones**, built with Expo and React Native, with native Swift and Kotlin where the system demands it.
- **The phone is the source of truth for the screen.** Every screen about your own training reads a local database. The network only copies.
- **One backend:** Supabase (PostgreSQL 17), with row level security on every table.
- **One calculation library** in TypeScript, used by the app and by the server.
- **Store billing** through Apple and Google, with one table that decides who has Pro.
- 49 public tables, 8 server-only tables, 7 filtered views, 34 routes, 12 milestones.

## Stack

| layer | choice | why |
| --- | --- | --- |
| phone app | Expo (React Native), TypeScript in strict mode | one codebase for iPhone and Android; local native builds on this Mac; native modules in Swift and Kotlin |
| styling | `packages/design`: one `tokens.json`, turned into a typed theme for React Native, CSS and Tailwind for the web, and constants for Swift and Kotlin | one source for five surfaces; React Native uses its own StyleSheet, with no styling library to upgrade |
| navigation | Expo Router | typed routes and deep links from one file tree |
| local database | SQLite through `expo-sqlite`, with Drizzle for typed queries | works offline, full-text search included, survives a kill `[V 5]` |
| lists and charts | FlashList; Skia for charts and the body diagram | smooth long lists; one drawing engine for charts and share cards |
| Apple surfaces | SwiftUI: Live Activity, widgets, watch app | only native code can act while the app is closed |
| Android surfaces | Kotlin: workout service, live notification, widgets; Compose on Wear OS | same reason |
| server data | Supabase: PostgreSQL 17, Auth, Storage, Edge Functions, Cron | one managed vendor; the database enforces privacy |
| payments | StoreKit and Play Billing through RevenueCat | the stores require their own billing; one webhook for both |
| push | Expo push service | one API for Apple and Google |
| email | Resend, as the mail server for Supabase Auth | password codes and security mail only |
| web | Astro on Cloudflare Workers | shared links, deletion page, legal pages, later the landing page |
| crash reports | Sentry, with personal data removed | needed to trust the logger |
| calculations | `packages/core`, pure TypeScript | the same numbers everywhere |
| tests | Vitest and fast-check, SQL checks, Maestro on simulators, XCTest, JUnit | see Testing |

One database. No microservices. No GraphQL.

### Expo or fully native

Fully native was weighed fairly, because a Mac is now available.

| | Expo with native parts | two native apps |
| --- | --- | --- |
| 55 of 59 screens | written once | written twice |
| calculation library, Trainer, import | one TypeScript version, shared with the server | Swift, Kotlin and server versions that can disagree |
| Live Activity, widgets, watch | Swift and Kotlin either way | Swift and Kotlin |
| logger speed | needs care: fine-grained updates, own keypad, UI-thread animation | easiest to make excellent |
| this Mac | one main build at a time | two large toolchains on 8 GB of memory |
| upgrades | Expo ships about three versions a year `[V 1]` | system SDK updates only |

**Decision: Expo.** The shared logic is the heart of this product, and two copies of it is the bigger risk. The logger screen is the one place where React Native could disappoint, so milestone 1 measures it. If ticking a set cannot stay under 100 ms on a mid-range Android phone, the set table alone becomes a native view. The rest stays.

**Version.** SDK 58 is the current stable release, with React Native 0.88. It supports iOS 16.4 and Android 7 or later and needs Xcode 26.4 or later `[V 1]`. SDK 59 is in beta and due in early January 2027 `[V 2]`. Stage 4 starts on the newest stable release that every library below supports.

## This Mac

Checked on 2026-12-28.

| item | value | meaning |
| --- | --- | --- |
| macOS | 26.5 (25F71) | fine today |
| chip, memory | Apple M2, 8 GB | the tightest limit, see below |
| free disk | about 117 GB | enough for all toolchains |
| Xcode | 26.6 (17F113), iOS and watchOS SDK 26.5 | meets Expo's minimum and today's App Store rule |
| simulators | iOS 26.2 and 26.5, iPhone and iPad | ready |
| watchOS simulator | runtime not installed | free download in Xcode settings, needed at milestone 10 |
| Android | no Java, SDK or emulator | install at the start of Stage 4 |
| Node, pnpm | 24.21.0, installed | fits Expo's requirement `[V 1]` |
| PostgreSQL | 14 was already running; 17.12 added for schema tests | the running server was not touched |
| containers | none | not needed: the local Supabase runs in its native mode (D50) |

**Memory.** Google asks for 8 GB for Android Studio alone and 16 GB for Studio with the emulator `[V 21]`. On this Mac:

- Use Android's command-line tools instead of Android Studio.
- Never run the iPhone simulator and an Android emulator at the same time.
- A real Android phone on a cable is better than the emulator. It is also the only honest test of timers.
- If local Android builds are too slow, Expo's free plan includes 15 Android and 15 iPhone cloud builds a month `[V 19]`. That needs an Expo account, so ask the owner first.

**Xcode 27.** The App Store accepts Xcode 26 builds today `[V 3]`. The newest Xcode is 27.3 and needs macOS 26.6 `[V 4]`. The SDK deadlines on Apple's list fell in late April `[V 3]`, so expect Xcode 27 to be required around April 2027 `[A]`. Before then, the owner updates macOS and Xcode.

### What can be tested where

| area | on this Mac, free | needs a real device | needs a paid or store account |
| --- | --- | --- | --- |
| iPhone and iPad screens, database, sync | yes | final feel and speed | no |
| rest alert, app open or in background | yes, basic `[A]` | silent mode, Focus, music, battery saving | time-sensitive alerts `[A]` |
| Live Activity and widgets | yes, layout and buttons `[A]` | buttons on a truly locked phone | no |
| Apple Watch app | screens and logging, once the runtime is installed `[A]` | heart rate, live sync; Apple's own mirroring sample needs real devices `[V 11]` | no |
| Apple Health | reading and writing test data `[A]` | real sensor data | no |
| purchases on iPhone | yes, with a local StoreKit file and no App Store Connect `[V 10]` | no | sandbox and RevenueCat test |
| Android screens and service | emulator, slowly | timers under battery saving, maker-specific limits | no |
| Health Connect | emulator with Android 14 or later `[A]` | real data | Play health declaration before release `[V 17]` |
| Wear OS | emulator, paired with a phone `[V 20]` | heart rate, battery | no |
| purchases on Android | no | yes | Play Console |
| Bluetooth heart rate, camera | no | yes | no |
| push messages | partly `[A]` | yes | Apple Developer Program for Apple push `[A]` |
| Sign in with Apple | no `[A]` | yes | Apple Developer Program `[A]` |

A free Apple account can install the app on your own iPhone, but it expires after 7 days `[V 9]`. Apple's list of what free accounts may use could not be read, so those entries stay marked `[A]`.

**Paid accounts, when needed.** Apple Developer Program, 99 USD a year `[V 9]`: before TestFlight, at the latest in milestone 4. Google Play Console, a one-time fee of about 25 USD `[A]`. A new personal Play account must also run a closed test with at least 12 testers for 14 days before release `[V 16]`. Plan for that early.

## Offline and sync

Decided first, because the schema depends on it.

### Principles

1. Your own training data lives in SQLite on the phone, in full. Ten years of training is roughly 50,000 sets, which is small.
2. Screens never wait for the network. Saving means a local transaction.
3. The device creates every ID (UUID), so nothing has to be renamed later.
4. Social screens are online screens with a cache. They show the last known state when offline.
5. Derived numbers are never synced. Each side calculates them from the same data with the same code.

### Why not a ready-made sync service

PowerSync was the strongest candidate. It supports Supabase and Expo, but it adds a second vendor. Its free plan stops after a week without use, and the paid plan starts at 49 USD a month `[V 18]`. Our data is simple in the one way that matters: each item has a single owner. That makes a small protocol of our own practical. **The trade-off:** we own about 1,000 lines of critical code, and they need serious tests.

If it proves unreliable in milestone 4, PowerSync can replace the transport without changing the tables.

### The unit of sync is a whole item

A workout travels with its exercises and sets as one document. So does a routine. Half a workout can never arrive.

Items: settings, private profile, custom exercise, exercise preference, pinned note, folder, routine, workout, measurement, progress photo, equipment profile, Trainer profile, Trainer rule, Trainer program, Trainer workout, import batch.

### Push

1. Saving writes the item and an outbox row in one local transaction.
2. The app sends outbox rows in order to `sync_push`: mutation ID, kind, key, operation, the revision it was based on, the edit time, and the content.
3. The server handles each one separately, so one refusal does not undo the others: check for a repeat, check the content, compare revisions, write, return the new revision.
4. A repeated mutation ID returns the first answer again. Sending twice is harmless.
5. A refused item stays on the phone, marked with the reason. It is never dropped silently.

### Pull

1. Each person has one counter, `sync_state.rev`. Every change takes the next number and stamps it on the item.
2. Taking a number locks that person's row until the transaction ends. Two devices therefore write one after the other, and a reader cannot miss a number. `[T]`
3. `sync_pull(since)` returns changed items and deletions after that number, in pages.
4. The app pulls on start, on return to the foreground, after a push, and when a silent push message arrives.

### Conflicts

| case | rule |
| --- | --- |
| same item, one side changed | no conflict |
| settings, measurement, private profile | merged field by field; the later edit of a field wins. Until M4 they sync as one item (D53) |
| workout or routine changed on two devices | the later edit wins as a whole; the other version is kept 30 days in `sync_conflicts` and the app offers to restore it |
| deleted on one device, edited on another | the later action wins |
| two devices log different workouts at once | both are kept |
| device clock is wrong | the server limits edit times to its own clock plus 5 minutes |

### The workout in progress

This is the most important data in the app.

- It lives in its own local table, `session`: the whole workout as one document in one row, so every change is a single atomic write and no diffing code can drop a set (decision D39). `session_commands` remembers which commands were applied.
- Every change is written before the screen confirms it. Typing is saved after 300 ms, on leaving a field, on every tick and when the app goes to the background.
- SQLite runs with its write-ahead log and full synchronisation, so a dead battery costs at most the digits being typed.
- Timers are stored as end times, never as counters. After a restart the clock is simply right.
- On launch, an unfinished session opens again without a question. After 12 hours without a change the app asks whether to finish, continue or discard.
- Finish opens the save screen (S23). The session stays where it is, with the title, notes and photos typed there, until Save turns it into a workout and an outbox row in one transaction. Being killed on S23 therefore loses nothing: the app opens there again.
- Nothing uploads before Save, so others never see a workout before its owner did. After Save, changes go through the editor (S26).
- Changing a value also changes later unticked sets of the same exercise that still hold the same carried-over value. Sets with a routine target of their own, and ticked sets, never change. This rule lives in `packages/core`.

### One command log for phone, lock screen and watch

The lock screen, the Android notification and the watches never edit the database. They send commands such as `complete_set`, `adjust_rest`, `skip_rest`, `edit_set` or `finish`.

- Every command has an ID, a device, a time and a target set. Applying one twice changes nothing.
- The phone app is the only place that applies commands to the session.
- Each surface gets a small snapshot with the next few sets and the rest end time. It can carry on alone for a while.
- If phone and watch change the same set, the later value of each field wins. A set that is done stays done unless someone unticks it later.

Snapshots and commands are small files in the shared app group. The database itself stays in the app's private folder, because iOS ends an app that holds a file lock in a shared folder while suspended `[A]`.

### Accounts and sign-out

- **You can log before signing up.** Without an account everything stays on the phone and no server record exists. Apple also asks for this where accounts are not essential `[V 6]`.
- Signing up uploads what is there. Signing in to an existing account asks whether to add the workouts on this phone.
- Each account has its own local file. Until sign-out exists (M4), a phone holds one account and refuses another (D55). Signing out with unsent changes warns first and keeps the file for the next sign-in.
- We do not create anonymous server users. They would cost storage, and Supabase does not clean them up by itself `[V 13]`.

## Calculations

All of this lives in `packages/core`. It has no input or output, so it can be tested completely. No screen and no SQL query does its own version.

| question | decision |
| --- | --- |
| where | on the phone at once, for your own data. On the server in the `recalculate` job, for what others see. Same package, same version number |
| when | after a save, edit, delete, import, or a change to warm-up counting or body weight |
| how much | the phone recalculates the touched exercises over their full history; the server does one job per person, however many changes arrive |
| records | go through the history in time order; each new best makes one record event; the last one is current. An edit rebuilds that exercise |
| stored where | `workout_stats` and `record_events`. Both can be emptied and rebuilt |

**Volume.** As in [behaviour-rules.md](behaviour-rules.md), section 7. `exercises.bodyweight_factor` is 1 for pull-ups, chin-ups, dips and handstand push-ups, and 0 elsewhere. A partial factor for push-ups or squats is then only a data change.

**Body weight and old workouts.** Each workout stores the body weight used, taken from the latest measurement on or before that day. If none exists it stays unknown: added weight still counts, and the app offers to fill it in once. A later weigh-in never changes the past.

**Units.** Metric values are the truth for calculation. The number and unit you typed are stored beside them and shown again when the unit matches, so 100 lb never turns into 99.9.

**One or two dumbbells.** `load_entry` says what the typed weight means: `per_side` is one dumbbell, `total` is everything lifted. The exercise has a default, `exercise_prefs` holds the person's own choice, and each `workout_exercises` row stores what was meant that day. Volume doubles `per_side`. Records and one-rep max compare the typed weight, and only sets with the same meaning, so switching never makes a false record.

**One-rep max.** Brzycki up to 10 reps, Epley from 11 to 30, then flat:

- up to 10 reps: `weight x 36 / (37 - reps)`
- 11 to 30 reps: `weight x (1 + reps / 30)`
- above 30: the value for 30

Both formulas are published and meet exactly at 10 reps. The result stays within half a percentage point of the original's documented table at every rep count `[T]`, so people who switch see familiar numbers. Nothing is copied.

**Muscle sets.** 1 for the primary muscle, 0.5 for each secondary one. **Streak and calendar** use the date where the person trained, stored as `local_date` with the time zone.

## Schema

Tables: 49 public and 8 private. Access rules: row level security on all 57. The SQL is in [schema.sql](schema.sql).

### Shape

- Children of a workout or routine carry the owner's ID, and the foreign key includes it. A row can never point into someone else's data.
- A logged exercise keeps a snapshot of its name, type and muscles. History keeps its meaning after an edit, and others can read a custom exercise without access to it.
- Program and Trainer plans are JSON documents. They are read and written whole.
- Some tables use a natural key instead of an ID: one measurement per person and day, one preference per person and exercise. Two offline devices then merge instead of colliding.
- Deleting a folder keeps its routines. An exercise with history can only be archived.

### Access rules

The base tables are closed to everyone except the owner of the data. Other people read seven views that leave out private columns. Clients cannot write synced tables at all; they call `sync_push`.

| tables | owner | other signed-in people | signed out |
| --- | --- | --- | --- |
| `profiles` | read; edit allowed columns | card through `visible_profiles`, if social is on and nobody is blocked | nothing |
| `profile_private`, `user_settings`, `body_measurements`, `progress_photos`, `pinned_notes`, `exercise_prefs`, `equipment_profiles` | read; write by sync | nothing | nothing |
| `routines`, `routine_folders`, `routine_exercises`, `routine_sets` | read; write by sync | only through `routine_view`, without weights and reps | only through a share link |
| `workouts`, `workout_exercises`, `workout_sets`, `workout_media`, `workout_stats`, `record_events` | read; write by sync, derived ones by the job | through `visible_*` views, by visibility | only through a share link |
| `workout_heart_rate` | read; write by sync | only if shown for that workout | nothing |
| `trainer_profiles`, `trainer_exercise_rules`, `trainer_programs`, `trainer_workouts` | read; write by sync | nothing | nothing |
| `import_batches`, `import_exercise_maps`, `sync_state`, `sync_tombstones` | read; write by server | nothing | nothing |
| `sync_conflicts` | read; mark as resolved | nothing | nothing |
| `devices`, `notification_prefs`, `integrations`, `external_syncs`, `share_links` | full | nothing | nothing |
| `subscriptions` | read | nothing | nothing |
| `exercises`, `exercise_media` | own ones: read; write by sync | built-in ones | built-in ones |
| `exercise_translations`, `programs`, `program_routines`, `plan_limits` | read | read | read |
| `gyms` | read | read | nothing |
| `follows` | create, end; the followed person approves | accepted ones between visible people | nothing |
| `workout_likes`, `comments`, `comment_likes`, `mentions` | create, delete own; the workout's owner can delete comments on it | read where the workout is visible | nothing |
| `blocks` | full | nothing, not even the blocked person | nothing |
| `reports` | create, read own | nothing | nothing |
| `notifications` | read, mark read, delete | nothing | nothing |
| all `private.*`: `jobs`, `sync_mutations`, `webhook_events`, `moderators`, `moderation_actions`, `blocked_terms`, `reserved_usernames`, `account_deletions` | nothing | nothing | nothing |

Files follow the same rules. Every file path starts with its owner's ID.

### Verified on a real engine

`sh replica/schema-test/run.sh` starts a separate PostgreSQL 17.12, applies the schema and runs 100 checks plus one with two writers at once. All pass `[T]`. They cover isolation between people, following, blocking, comments, billing, files and account deletion.

The tests found three real faults, now fixed: two missing indexes, and account deletion failing when a person's custom exercise was used in their own workout.

The same 100 checks also passed on a real local Supabase on 2026-12-29, with its own `auth` and `storage` parts `[T]`. **Not tested:** a hosted Supabase project; that is Stage 5.

## Privacy

- Social features start switched off. Turning them on asks for a username and a visibility. Until then nobody can find or follow you.
- After that, profiles start private and workouts start visible only to you. The original starts public.
- Three levels: only me, followers, everyone. On a private profile, "everyone" still means followers.
- A block works both ways, ends follows and hides content at once. The blocked person is not told.
- **Body weight never leaks.** Volume on a pull-up divided by its reps reveals what someone weighs. Others therefore see volume without body weight, and no volume records.
- Heart rate and calories are hidden unless shown on purpose.
- A shared link is an unguessable token that you can withdraw. Links are open to anyone who has them, so a block cannot stop them, and the app says so.
- Imported and backdated workouts never appear in followers' feeds.
- Progress photos stay on the phone unless you turn on their backup.
- Minimum age 16, confirmed at sign-up. This avoids children's data rules in most countries; confirm with a lawyer before launch `[A]`.

**Moderation.** Apple requires a filter, a way to report, a way to block and published contact details for apps with user content `[V 6]`. The schema has all the parts: blocked terms, reports, blocks, hiding and suspension. Reports land in a queue and send an email. Someone has to read them. That is the owner, daily, once social features are live.

## Deletion and export

| action | what happens |
| --- | --- |
| delete one item | gone locally at once; a tombstone removes it on other devices |
| delete a kind of data | all workouts, all measurements, all photos, or everything social, each with its own button |
| disconnect a service | its access and settings are removed; data already sent stays there, and the app says so |
| delete the account | type the username, see the subscription warning, offer an export first |

**Deleting the account** runs as a job with recorded steps, so a failure in the middle continues later:

1. Lock the account and hide it at once.
2. Revoke the Apple sign-in token, as Apple asks `[V 8]`.
3. Delete the customer record at RevenueCat.
4. Delete the sign-in user. The database removes every row about the person `[T]`.
5. Delete the queued files.
6. Finish the record. Backups expire after 7 days `[V 12]`.

A store subscription is not cancelled by this. Apple asks apps to say so `[V 8]`. Google also requires a web page where deletion can be requested without the app `[V 15]`.

Export is made on the phone, so it works offline: workouts and measurements as CSV, everything as JSON.

## API

Calls go to Supabase with the person's token. `rpc` is a database function, `table` a direct call under row level security, `fn` an Edge Function, `web` a page on our own domain. "You" means the signed-in person.

| # | route | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `auth` sign-up, sign-in, one-time code, Apple, Google | account and session | anyone | email and password, or provider token | session | F01, F02 |
| 2 | `fn login-username` | sign in with a username; the same error for every failure | anyone, rate-limited | username, password | session | F02 |
| 3 | `rpc username_available` | live check | anyone, rate-limited | username | yes or no | F01 |
| 4 | `table profiles` update | name, bio, link, photo, private, social on or off | you | changed columns | profile | F01, F34 |
| 5 | `rpc sync_push` | send changes | you | device, up to 50 mutations | result and revision each | F03 to F17, F20, F21, F27 to F29, F32, F34, F35, F37, F39 |
| 6 | `rpc sync_pull` | fetch changes | you | since, limit | items, deletions, next | F02, F35, F39 |
| 7 | `table sync_conflicts` | list, mark resolved | you | | rows | F39 |
| 8 | `storage` upload, signed link, delete | photos and video | you; readers by visibility | file | path or link | F03, F11, F21 |
| 9 | `rpc feed_following` | workouts of people you follow | you | cursor | page of posts | F23 |
| 10 | `rpc feed_discover` | public workouts | you | cursor | page of posts | F23 |
| 11 | `rpc search_people` | find by name or username | you | text | cards | F22 |
| 12 | `rpc suggested_people` | friends of friends | you | | cards | F22 |
| 13 | `rpc profile_overview` | counts, 3-month activity, mutual follows | visible people | user | overview | F22 |
| 14 | `rpc routine_view` | someone's routine without weights and reps | visible people | routine | routine | F08, F26 |
| 15 | `table follows` | request, approve, end, alerts | the two people | | row | F22 |
| 16 | `table workout_likes` | like, unlike | you, if visible | workout | row | F23 |
| 17 | `table comments`, `comment_likes` | read, write, delete, like | by visibility | text, parent | rows | F23 |
| 18 | `table blocks` | block, unblock, list | you | user | rows | F22, F23 |
| 19 | `table reports` | report | you | target, reason | row | F23 |
| 20 | `table notifications` | inbox, mark read | you | | rows | F22, F23 |
| 21 | `table notification_prefs`, `devices` | switches, push token | you | | rows | F06, F23 |
| 22 | `rpc compare_people` | side by side for a period | you, if visible | user, period | pairs | F24 |
| 23 | `rpc exercise_leaderboard` | heaviest lift among people you follow | you | exercise | ranking | F25 |
| 24 | `table share_links` | create, withdraw | you | target | token | F26 |
| 25 | `rpc shared_item` | content of one link, cleaned | anyone with the token | token | safe content | F26 |
| 26 | `web /s/{token}` | page for a shared link, opens the app if installed | anyone | token | page | F26 |
| 27 | `fn billing-webhook` | store events in | RevenueCat, by secret | event | ok | F30 |
| 28 | `rpc my_access` | plan, limits, end date | you | | access | F13, F27, F30 |
| 29 | `fn strava-token` | exchange or refresh a Strava token; stores nothing | you | code or token | token | F31 |
| 30 | `rpc delete_my_data` | delete one kind of data | you | kinds | counts | F37, F38 |
| 31 | `fn account-delete` | start the deletion job | you, after signing in again | username | accepted | F38 |
| 32 | `web /delete-account` | the same without the app | anyone, by email code | email | page | F38 |
| 33 | `rpc gym_search`, `gym_page`, `gym_add` | gyms, later | you | text or place | gyms, ranking | F36 |
| 34 | `fn moderate` | work through reports | moderators | report, action | ok | F23 |

### Every flow

| flow | runs on | routes |
| --- | --- | --- |
| F01 Sign up | server | 1, 3, 4 |
| F02 Log in, recover | server | 1, 2, 6 |
| F03 Empty workout | phone | 5, 8 later |
| F04 Create a routine | phone | 5 later |
| F05 Log a routine | phone | 5 later |
| F06 Rest between sets | phone, native | none; the token for route 21 is only for push |
| F07 Changed structure | phone | 5 later |
| F08 Repeat or save as routine | phone | 5 later; 14 for someone else's |
| F09 Folders | phone | 5 later |
| F10 Save a program | phone, content ships with the app | 5 later |
| F11 Custom exercise | phone | 5, 8 later |
| F12 Superset | phone | 5 later |
| F13 Warm-up sets | phone | 28, cached |
| F14 Plates | phone | none; the plate setup syncs with 5 |
| F15 Timed set | phone | 5 later |
| F16 Record | phone | none; records are calculated on both sides |
| F17 Progress on a lift | phone | none |
| F18 Training balance | phone | none |
| F19 Monthly report | phone; a local reminder | none |
| F20 Missed day | phone | 5 later |
| F21 Track the body | phone | 5, 8 later |
| F22 Follow | server | 11, 12, 13, 15, 18, 20 |
| F23 React | server | 9, 10, 16 to 21, 34 |
| F24 Compare | server | 22 |
| F25 Leaderboard | server | 23 |
| F26 Share | server and web | 14, 24, 25, 26 |
| F27 Set up Trainer | phone | 28, then 5 later |
| F28 Train with Trainer | phone | 5 later |
| F29 Change the program | phone | 5 later |
| F30 Upgrade, restore, cancel | store and server | 27, 28 |
| F31 Health or Strava | phone | 29 for Strava only |
| F32 Import | phone | 5 later |
| F33 Export | phone | none |
| F34 Go private | both | 4, 5 |
| F35 Train from the watch | watch and phone | 5, 6 through the phone |
| F36 Tag a gym | server | 5, 33 |
| F37 Edit or delete a workout | phone | 5 later, 30 |
| F38 Delete the account | server | 31, 32 |
| F39 No signal | phone | 5 to 8, when back online |

"Later" means the step is finished on the phone and sent when there is a connection.

**Webhooks in:** RevenueCat; Apple sign-in account events. **Webhooks out:** none until the public API in milestone 11.

| job | schedule | does |
| --- | --- | --- |
| `recalculate` | on change, and each minute | statistics and records for one person |
| `send_push` | on change | likes, comments, follows, friend workouts; respects switches and blocks |
| `delete_file` | each minute | removes files of deleted rows |
| `account_deletion` | each minute | the steps above |
| `billing_check` | nightly | compares subscriptions near their end with RevenueCat |
| `cleanup` | nightly | conflicts after 30 days, notifications and mutation IDs after 90, old jobs and webhooks |
| `usage_check` | daily | warns the owner by email at 70% of any plan limit |

Deletion markers are kept for good. They are tiny, and a phone that was away for a year still needs them.

## System surfaces

### Why our own Swift instead of `expo-widgets`

Expo's widget library is stable and can draw Live Activities and widgets from TypeScript. But a button there runs in a separate small runtime. The app only hears about the tap while its process is alive `[V 5]`. That is not enough to log a set.

Apple runs a `LiveActivityIntent` inside the app's own process, even when the app was not open `[V 7]`. So our Swift code handles the tap: it writes the command file, updates the Live Activity and sets the next rest alert. JavaScript is not needed at that moment. It reads the commands when it next runs.

| surface | how | built with |
| --- | --- | --- |
| Live Activity (S55) | next set, target, elapsed time, tick, rest with -15, +15 and skip | SwiftUI and ActivityKit |
| widgets (S56) | read a snapshot file; quick start opens the app by link | WidgetKit; Glance on Android |
| Android workout notification (S55) | foreground service of type `health`, live update with a progress bar | Kotlin |
| Apple Watch (S57) | own app with its own store | SwiftUI and HealthKit |
| Wear OS (S57) | own app | Compose and Health Services |

Native targets live in the repository and are added to the generated projects by a config plugin. `@bacons/apple-targets` does this and is the first choice, but its author calls it highly experimental `[V 22]`. Milestone 0 proves it with an empty watch target. The fallback is a small plugin of our own.

### Limits to design around

- **On a locked iPhone, buttons do nothing until the person unlocks it.** Apple's rule `[V 7]`. With Face ID a glance is enough. The original's "log without unlocking" has the same limit. Stage 3 must design for it.
- A Live Activity lasts at most 8 hours and carries at most 4 KB of data `[V 7]`.
- On Android, a live update must use a standard notification style. Custom layouts are not allowed `[V 14]`.

### Rest alerts

| | iPhone | Android |
| --- | --- | --- |
| app open | own sound and vibration at the chosen volume; music gets quieter for a moment | same |
| background or locked | a local notification for the end time, set again on every change | the workout service keeps running; an exact alarm with a listener, which needs no special permission `[V 14]` |
| app was killed | the notification still fires | a normal alarm as a backup; it can be late `[A]` |
| silent mode or Focus | time-sensitive alerts pass Focus `[V 7]`, but probably not the silent switch `[A]`. Optional from iOS 26: system alarms, which pass both `[V 7]` | the person's own sound settings apply |
| notifications refused | the app explains once, then uses only in-app sound | same |

Android's service type `health` needs one of a few conditions. Declaring the high-rate sensor permission in the manifest is enough `[V 14]`. We do not ask for `USE_EXACT_ALARM`; Google limits it to apps whose core is an alarm, timer or calendar `[V 14]`.

### Watches

- **Apple Watch:** gets routines and recent values from the phone, logs alone, keeps heart rate through a workout session, and sends commands and finished workouts back. If the phone is out of reach they wait on the watch.
- **Live sync** uses the command log. Mirroring the workout session to the phone is Apple's supported way `[V 11]`.
- **Wear OS** works the same through Google's data layer. That layer does not exist when the watch is paired with an iPhone `[V 20]`, so that pairing is not supported.

### Health data

| | reads | writes |
| --- | --- | --- |
| Apple Health | weight, body fat, lean mass, waist, heart rate, active energy; birth date and sex only if used | the workout, active energy only if measured, body measurements |
| Health Connect | weight, body fat, lean mass, heart rate, active energy | the exercise session, body measurements |

- Ask for each type when its feature is first used, never all at once.
- Never write estimates as measurements. Apple forbids false data, any advertising use, and storing health data in iCloud `[V 6]`.
- Each workout stores the ID it got from the health service, so an edit replaces it.
- Google Play requires a declaration for each data type before release `[V 17]`.

## Billing

**Rule.** Unlocking digital features inside the app needs Apple's in-app purchase; the same product may also be sold elsewhere `[V 6]`. In the United States, apps may link to other payment methods without a special permit `[V 6]`. A court has allowed Apple to charge a fee on such purchases, with the amount still open when last reported in December 2025 `[V 23]`. Google offers alternatives in the United States, the United Kingdom and the European Economic Area `[V 24]`.

**Decision.** Store billing only at launch. No Stripe. It works everywhere, needs no extra review and leaves tax to the stores. Web sales can be added later as `store = 'web'` without a new table.

| | fee |
| --- | --- |
| Apple, Small Business Program | 15%, below 1 million USD a year, after applying `[V 25]` |
| Google, subscriptions | 10% service fee, plus 5% for Google's own billing in the United States, United Kingdom and European Economic Area `[V 24]` |
| RevenueCat | free up to 2,500 USD a month, then 1% `[V 26]` |

**One source of truth.**

1. The store decides whether a purchase is valid.
2. RevenueCat reports it to `billing-webhook`, using our user ID.
3. The webhook writes `subscriptions`. Nothing else can.
4. The app and the server both ask `my_access`. The phone keeps the last answer with its end date for offline use.
5. Someone without an account can still buy. The store's own receipt unlocks the phone, and signing up moves the purchase to the account.

**Limits never cost data.** The app stops you from creating the fifth routine; the server accepts whatever arrives. When Pro ends, everything stays usable and only new items above the limit are blocked. The numbers live in `plan_limits` and are empty for now, because they are a business decision for Stage 10.

## Content

**Exercises.** We write our own list, names, instructions and muscle mapping: 420 exercises to start. They live as files in `packages/content`, ship inside the app and are loaded into the database under the same IDs.

- No text from `free-exercise-db` or `wger`. The first has an unknown origin, the second carries share-alike duties.
- Each entry also holds movement pattern, level, equipment and injury notes for Trainer.
- A qualified trainer should check muscle mapping and safety notes before release.

**Demonstrations** arrive in three steps:

1. Every exercise gets a muscle diagram, drawn by our own code from its mapping.
2. Every exercise gets two original line drawings, start and end position, in one style. This satisfies the must-have.
3. The 100 most used get short videos. These cost money or the owner's time, so they are the owner's decision.

`exercise_media` refuses a built-in file without a licence and a source `[T]`.

**Programs.** Our own, about 12 programs and 30 single routines, reviewed by the same person. **Sounds.** Our own, five for the timer.

## Trainer

It runs on the phone, as pure TypeScript in `packages/core/trainer`. Rules only, no AI. It works offline and costs nothing to run.

1. **Split:** from days per week, as in the documented table.
2. **Weekly targets:** sets per muscle by level and goal, more for the focus muscle.
3. **Slots:** each day has movement patterns in a fixed order, large lifts first, cut to the session length.
4. **Selection:** filter by equipment, injuries, exclusions and level, then score by fit, variety and what was used recently. A stored seed breaks ties, so the same inputs always give the same program.
5. **Start weight:** from your own history if there is any; otherwise a light first session that finds the level.
6. **Progress:** the documented rules, with steps limited to weights you own.
7. **Time away:** after 14 days, 10% less. After 28 days, 20% less and one week of fewer sets. Nothing is deleted.

Weekly targets, scoring and step 7 are our design. A qualified person must review them before Trainer is released. Until then it stays behind a switch.

## Import

It runs on the phone, so a large file never leaves it.

1. Pick a file. The header row decides which reader is used.
2. Readers: the Strong export, the Hevy export a person downloaded themselves, FitNotes, and a general one where you assign the columns.
3. Check encoding, separator, decimal comma, date format and unit. Ask only what cannot be detected.
4. Match exercise names: remembered matches first, then our names and aliases, then a similarity list. Unknown ones can become custom exercises.
5. Show a preview: how many workouts, how many duplicates, which rows failed and why.
6. Save as one batch that can be undone.

**Duplicates.** Each workout gets a fingerprint from its start minute and its sets. The database refuses the same one twice `[T]`. Imported workouts stay private and out of feeds.

The exact columns of other apps' files were not checked. Get sample files from people's own exports in Stage 4.

## The parts that bite

- **Time zones and daylight saving:** store UTC, the zone and the local date. The streak uses the local date, so travelling does not break it.
- **Repeats:** pushes, webhooks and commands all carry an ID and are safe to receive twice.
- **Races:** the per-person counter puts writes in order `[T]`. Follow approval and record events are protected by the database.
- **Rate limits:** sign-in, username check, search, comments and reports. Limits per person and address in the functions.
- **Files:** photos are shrunk on the phone to 1600 px and lose their location data. Video is cut to 30 seconds and 720p, at most 50 MB.
- **Search:** exercises on the phone, with full-text search and aliases. People on the server, with a trigram index.
- **Realtime:** none. A silent push message starts a pull. Live sync to the watch is local.
- **Email:** only codes and security messages. Set up SPF, DKIM and DMARC before launch.
- **Updates over the air:** only for fixes in JavaScript. Local database changes run forward only, and a copy is made first.
- **Old app versions:** the server supports each sync version for 12 months. After that the app asks for an update but still logs.
- **Long texts and right-to-left:** use start and end instead of left and right from the first screen.
- **Large text:** the set table needs a second layout for the largest sizes.
- **Secrets:** the app holds only public keys. Service keys live in Supabase and in ignored `.env` files.
- **Health data is sensitive personal data** in the European Union. It needs clear consent, a privacy policy and a hosting region chosen on purpose.

## Code layout

```
apps/mobile/        Expo app: app/ (routes), features/, db/ (local schema, sync), native/
apps/web/           shared links, deletion page, legal pages
apps/wear/          Wear OS app (milestone 11)
targets/            SwiftUI: widgets and Live Activity, watch app, shared SessionKit
packages/design/    theme generator, shared components, drawings, Swift and Kotlin constants.
                    Tokens come from replica/design/tokens.json; the gallery is in apps/mobile
packages/core/      calculations, session commands, import readers, Trainer
packages/content/   exercises, programs, translations
packages/api/       types generated from the database
supabase/           migrations (starts from schema.sql), functions, tests
```

pnpm workspaces. The generated `ios/` and `android/` folders stay out of Git, as `.gitignore` already says.

## Testing

| level | tool | covers | where |
| --- | --- | --- | --- |
| calculations | Vitest, fast-check | every rule and example in behaviour-rules.md; random histories where a full rebuild must equal step-by-step results | every commit |
| sync | fast-check with two or three simulated devices | random edits, drops, repeats and reordering; all devices must end equal and no workout may vanish | every commit |
| database | `replica/schema-test`, later `supabase/tests` | every access rule | every commit |
| server functions | Vitest against a local Supabase | routes, webhooks twice, deletion failing half-way | every push |
| screens | React Native Testing Library | each state, screen reader labels, large text | every commit |
| whole flows | Maestro on the iPhone simulator, then on Android | F01 to F39 where a simulator allows it | before each milestone ends |
| kill test | Maestro script that ends the app at random during logging | nothing ticked is ever lost | with every change to the logger |
| Swift and Kotlin | XCTest, JUnit | command files, snapshots, alarm times | every push that touches them |
| real devices | written checklist | silent mode, Focus, music, calls, battery saving, watch out of reach | before each release |

**Speed targets**, on a mid-range Android phone: cold start under 2 seconds, ticking a set under 100 ms, starting a routine under 300 ms, 60 frames a second while scrolling 1,000 workouts.

Automatic checks run on GitHub Actions, which is free for public repositories `[A]`. iPhone flow tests run on this Mac.

## Running costs

USD a month. "Users" means people active in that month.

| item | 0 users | 1,000 | 10,000 |
| --- | --- | --- | --- |
| Supabase `[V 12]` | 0, or 25 without pausing | 25 | 75: plan 25, medium computer 60, minus 10 credit |
| second project for testing `[V 12]` | 0 | 10 | 10 |
| storage and traffic above the plan `[V 12]` | 0 | 0 | 5 |
| email, Resend `[V 27]` | 0 | 0 to 20 | 20 |
| web, Cloudflare `[V 28]` | 0 | 0 | 5 |
| Expo cloud builds and updates `[V 19]` | 0 | 0 | 19 to 60 `[A]` |
| crash reports, Sentry | 0 | 0 | 0 to 30 `[A]` |
| RevenueCat `[V 26]` | 0 | 0 | 0 below 2,500 revenue |
| Apple membership, per month `[V 9]` | 8 | 8 | 8 |
| domain | 1 | 1 | 1 `[A]` |
| **total** | **about 9 to 34** | **about 45 to 65** | **about 145 to 215** |

Assumptions `[A]`: 12 workouts a month per person at about 13 KB each with indexes, so 10,000 people add roughly 19 GB a year. One person in ten posts four photos a month of 400 KB. Demonstrations are cached on the phone, 15 MB per new user. This fits inside the 250 GB of cached traffic included.

One-time: Google Play about 25 `[A]`; exercise videos and the expert review, not estimated.

**What would change this:** video in the feed, or demonstrations streamed instead of cached. If file traffic passes 60 USD a month, move public media to Cloudflare R2, which charges nothing for traffic `[V 29]`.

The free Supabase plan pauses after a week without use `[V 12]`. That is fine for development, never for real users. Creating any of these accounts needs the owner's yes.

## Build order

Every milestone ends with a usable app, passing tests and an updated `features.csv`. [build-plan.csv](build-plan.csv) assigns every single feature.

| | milestone | must | should | could | stage |
| --- | --- | --- | --- | --- | --- |
| M0 | Foundations | 2 | 1 | 0 | 4 |
| M1 | Thin slice of the core loop | 15 | 0 | 0 | 4 |
| M2 | Complete logger | 25 | 18 | 4 | 4 |
| M3 | Routines and exercises | 20 | 6 | 2 | 4 |
| M4 | Accounts, sync, your data | 12 | 4 | 2 | 4 and 5 |
| M5 | Progress and body | 7 | 16 | 5 | 4 |
| M6 | Lock screen and widgets | 0 | 2 | 6 | 4 |
| M7 | Billing | 0 | 7 | 0 | 4 and 5 |
| M8 | Library and Trainer | 0 | 12 | 4 | 4 |
| M9 | Social and sharing | 3 | 17 | 10 | 4 and 5 |
| M10 | Health and Apple Watch | 0 | 3 | 6 | 4 and 5 |
| M11 | Long tail | 0 | 0 | 17 | after launch |
| | **total** | **84** | **86** | **56** | |

Stage 4 builds screens and phone logic, with a local Supabase for M1. Stage 5 completes the server side of M4, M7 and M9 and makes it ready for real users.

### M0 Foundations

- **Screens:** S01; empty shells of S05, S10, S11 and S44
- **Tables:** local copies of the synced ones
- **Routes:** none
- **Work:** complete the repository layout that Stage 3 starts, checks on every commit, themes from Stage 3, translation files, local database with migrations, `packages/core` with volume, one-rep max and units
- **Three small proofs:** a native watch target, a Live Activity button with the app closed, an Android alarm with the screen off
- **Done when** all three proofs work or a fallback is chosen
- **State:** two proofs pass; the Android alarm is postponed by the owner until before M2 (D47)

### M1 Thin slice

Start an empty workout, add an exercise, log sets, kill the app, carry on, finish, see it in the history and see progress on the lift. Then sign up and find it on a second simulator.

- **Screens:** simple versions of S03, S04, S10, S11, S13, S16, S19, S23, S25
- **Tables:** `profiles`, `profile_private`, `user_settings`, `sync_state`, `sync_tombstones`, `sync_mutations`, `devices`, `exercises`, `workouts`, `workout_exercises`, `workout_sets`
- **Routes:** 1, 5, 6
- **Flows:** F03, F39, first parts of F01 and F17
- **Done when** the kill test loses nothing in 100 runs and ticking a set stays under 100 ms

### M2 Complete logger

- **Screens:** S13, S17, S18, S21, S22, S23, S24, S25, S26, S45, S46 complete
- **Tables:** `exercise_prefs`, `pinned_notes`, `workout_media`, `equipment_profiles`
- **Routes:** 5, 8
- **Flows:** F03, F06, F08 (repeat), F12, F13, F14, F15, F37
- Every exercise type and set type, supersets, keypad, notes, media, plates, warm-ups and rest alerts in the background

### M3 Routines and exercises

- **Screens:** S11, S12, S14, S16, S19, S20 complete
- **Tables:** `routine_folders`, `routines`, `routine_exercises`, `routine_sets`, `exercise_translations`, `exercise_media`
- **Routes:** 5, 8
- **Flows:** F04, F05, F07, F08, F09, F11
- All 420 exercises with text and drawings. This content work starts in parallel with M1.

### M4 Accounts, sync, your data

- **Screens:** S02, S03, S04, S44, S47, S51, S52, S59 complete
- **Tables:** `sync_conflicts`, `import_batches`, `import_exercise_maps`, `jobs`, `account_deletions`, `reserved_usernames`
- **Routes:** 1 to 8, 30, 31, 32
- **Flows:** F01, F02, F32, F33, F38, F39
- Apple and Google sign-in need the paid Apple account. Ask the owner when M3 ends.

### M5 Progress and body

- **Screens:** S10, S19, S27 to S32, S36, S37, S43 complete; record banner in S13
- **Tables:** `workout_stats`, `record_events`, `body_measurements`, `progress_photos`
- **Routes:** 5, 8
- **Flows:** F16, F17, F18, F19, F20, F21

**After M5 the app is a complete tracker for one person.** This is the first version worth giving to testers.

### M6 Lock screen and widgets

- **Screens:** S55, S56
- **Tables:** none; snapshot files
- **Routes:** none
- **Flows:** F06

### M7 Billing

- **Screens:** S49; limit messages in S11, S16, S28 and S36
- **Tables:** `plan_limits`, `subscriptions`, `webhook_events`
- **Routes:** 27, 28
- **Flows:** F30, and the limits in F04, F11 and F13

### M8 Library and Trainer

- **Screens:** S15, S38 to S42
- **Tables:** `programs`, `program_routines`, `trainer_profiles`, `trainer_exercise_rules`, `trainer_programs`, `trainer_workouts`
- **Routes:** 5, 28
- **Flows:** F10, F27, F28, F29

### M9 Social and sharing

Blocking, reporting, visibility and moderation come first. Nothing social ships without them.

- **Screens:** S48 first, then S05, S06, S07, S08, S09, S34, S35, S58, share cards in S24
- **Tables:** `blocks`, `reports`, `moderators`, `moderation_actions`, `blocked_terms`, then `follows`, `workout_likes`, `comments`, `comment_likes`, `mentions`, `notifications`, `notification_prefs`, `share_links`
- **Routes:** 4, 9 to 26, 34
- **Flows:** F22 to F26, F34

### M10 Health and Apple Watch

- **Screens:** S50, S57 on Apple Watch, heart rate in S13 and S25
- **Tables:** `integrations`, `external_syncs`, `workout_heart_rate`
- **Routes:** 5, 6
- **Flows:** F31, F35

### M11 Long tail

| feature | fits as | new tables |
| --- | --- | --- |
| gyms: tag, page, ranking, feed | S53, F36, route 33; needs a source of places | `gyms` exists |
| Strava upload | S50, route 29; tokens stay on the phone | none |
| year in review | S33, from the calculation library | none |
| strength level | a card in S19; needs public standards with a clear licence | none, ships as content |
| steps and floors | exercise type `custom_metric` exists | none |
| friends from contacts | S07; hashed numbers, explicit consent, phone check | `contact_hashes` |
| Wear OS app and tile | S57, from the same command log | none |
| tablet layout, right-to-left | layout work prepared from M0 | none |
| web app | same packages in a browser; SQLite runs there with extra setup `[V 5]` | none |
| public API and webhooks | functions with personal keys | `api_keys`, `webhook_endpoints` |
| AI assistant connector | on top of the public API | none |
| coach tab and chat | S54; pointless without a product for coaches, so decide then | `coach_links`, `messages` |

**Strava.** Its agreement forbids apps that compete with it or copy its functions and lets Strava end access when it objects `[V 30]`. Sending workouts to it looks acceptable, but that is its decision. Apple also forbids storing social network tokens away from the phone `[V 6]`. That is why ours stay there.

The other could-haves sit inside earlier milestones. [build-plan.csv](build-plan.csv) shows where.

**Fixes from `/replica-entrepreneur`** follow after Stage 8. The schema already allows several known wishes: no account needed, zero reps on a failed set, one or two dumbbells, partial body weight, private by default.

## Questions settled

| question from Stage 1 | answer |
| --- | --- |
| Offline and sync | local first, whole items, one counter per person, command log for the active workout |
| Framework | Expo, with Swift and Kotlin for system surfaces and watches |
| In-app purchases | store billing through RevenueCat; `subscriptions` decides |
| Derived data | one library, on both sides, never synced |
| Body weight in old workouts | stored with each workout |
| Units | metric plus what was typed |
| One-rep max | Brzycki up to 10 reps, Epley above |
| Exercise data | our own, with licence and source enforced |
| Privacy | closed base tables and filtered views; private by default |
| Trainer | on the phone, fixed rules |
| Import | readers per app, preview, fingerprint, undo |
| Accounts | logging works before sign-up |
| Cost | see Running costs |
| Does a tick accept the grey previous values? | yes, and the row then shows them as logged |
| What works offline? | everything about your own training |
| Unticked sets on finish | ask: tick them all, drop them, or go back |
| Program larger than the free limit | can always be saved; its routines do not count |
| Trainer after missed weeks | lighter restart, nothing lost |
| Watch and phone both edited | command log, later value per field wins |
| Deleting a folder | its routines stay, outside any folder |
| Deleting a custom exercise | with history it is archived, without it is removed |
| Onboarding order | first workout first; an account is offered after the first saved one, no survey, no offer before that. See `design/README.md`, question 6 |
| One or two dumbbells | stored per person and per logged exercise, see Calculations |
| When is a workout saved? | at the tap on Finish; the upload waits for the review screen |

## Riskiest parts

1. **Our own sync code.** A fault loses training history. Simulated devices test it from M1, and losing versions are kept.
2. **Native surfaces around Expo.** An experimental plugin, two watch systems and rules that change every year. M0 proves the three hardest pieces first.
3. **Content for 420 exercises.** Writing, drawing and expert review is weeks of work that code cannot replace. It starts next to M1.

Also watched: timers on Android phones with aggressive battery saving, daily moderation once social is live, and this Mac's 8 GB of memory.

## Sources

Read on 2026-12-28.

| # | source | used for |
| --- | --- | --- |
| 1 | https://docs.expo.dev/versions/latest/ and https://expo.dev/changelog/sdk-58 | versions, minimum systems, Node, release rhythm |
| 2 | https://expo.dev/changelog/sdk-59-beta | next version |
| 3 | https://developer.apple.com/news/upcoming-requirements/ | Xcode needed for the App Store |
| 4 | https://developer.apple.com/xcode/system-requirements/ | Xcode and macOS versions |
| 5 | https://docs.expo.dev/versions/latest/sdk/widgets/ and https://docs.expo.dev/versions/latest/sdk/sqlite/ | widget runtime, taps while closed; SQLite features, web |
| 6 | https://developer.apple.com/app-store/review/guidelines/ | 1.2, 3.1.1, 3.1.3(b), 5.1.1(v), 5.1.3 |
| 7 | https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities, https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities, https://developer.apple.com/documentation/appintents/liveactivityintent, https://developer.apple.com/documentation/alarmkit/scheduling-an-alarm-with-alarmkit, https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/timesensitive | locked buttons, process, limits, alarms, Focus |
| 8 | https://developer.apple.com/support/offering-account-deletion-in-your-app/ | deletion rules |
| 9 | https://developer.apple.com/support/compare-memberships/ and https://developer.apple.com/support/enrollment/ | free account limits, fee |
| 10 | https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode | local purchase tests |
| 11 | https://developer.apple.com/documentation/healthkit/building-a-multidevice-workout-app | mirroring between watch and phone |
| 12 | https://supabase.com/pricing | plans, backups, pausing |
| 13 | https://supabase.com/docs/guides/auth/auth-anonymous | anonymous users |
| 14 | https://developer.android.com/develop/background-work/services/alarms, https://developer.android.com/develop/background-work/services/fgs/service-types, https://developer.android.com/develop/ui/views/notifications/live-update, https://support.google.com/googleplay/android-developer/answer/13161072 | alarms, service type, live updates, alarm policy |
| 15 | https://support.google.com/googleplay/android-developer/answer/13327111 | web deletion page |
| 16 | https://support.google.com/googleplay/android-developer/answer/14151465 | 12 testers, 14 days |
| 17 | https://developer.android.com/health-and-fitness/health-connect/publish | health declaration |
| 18 | https://powersync.com/pricing | PowerSync plans |
| 19 | https://expo.dev/pricing | cloud builds, updates |
| 20 | https://developer.android.com/training/wearables/data/overview and https://developer.android.com/training/wearables/get-started/emulator | watch data layer, emulator pairing |
| 21 | https://developer.android.com/studio/install | memory needs |
| 22 | https://github.com/EvanBacon/expo-apple-targets | native targets; status read in a search summary |
| 23 | https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/ | court decision, read in a search summary; later news not found |
| 24 | https://android-developers.googleblog.com/2026/06/play-expanded-billing.html | Google fees and choice |
| 25 | https://developer.apple.com/app-store/small-business-program/ | Apple's 15% |
| 26 | https://www.revenuecat.com/pricing | RevenueCat fee |
| 27 | https://resend.com/pricing | email plans |
| 28 | https://developers.cloudflare.com/workers/platform/pricing/ | web hosting |
| 29 | https://developers.cloudflare.com/r2/pricing/ | file hosting |
| 30 | https://www.strava.com/legal/api | effective 1 June 2026 |

### Assumptions to prove, and when

| assumption | milestone |
| --- | --- |
| our Swift code reliably handles a Live Activity tap while the app is closed | M0: **passed on the simulator** (app killed, lock screen button, command file written). The first cold start in a development build took about 10 seconds; measure a release build on a real phone at M6 |
| the native target plugin works with the chosen Expo version | M0: **passed**, widget extension and watch app build inside the app |
| Android's workout service keeps its timer on phones from several makers | M0, then real devices |
| React Native keeps ticking a set under 100 ms | M1: **confirmed on the iPhone simulator**, median 33 ms, slowest 83 ms with 150 sets (`replica/lab/README.md`). Android is measured at the start of M2 |
| Supabase's native local mode works on this Mac without containers | M1: confirmed 2026-12-29 |
| the schema behaves the same on a real Supabase project | M1: confirmed on a local one 2026-12-29; a hosted one in Stage 5 |
| what a free Apple account can and cannot test | M0 |
| column layouts of other apps' export files | M4 |
| Bluetooth heart rate and watch sync in a real gym | M10 |
