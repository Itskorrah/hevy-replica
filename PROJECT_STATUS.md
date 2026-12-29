# Project status

Last updated: 2026-12-29, Stage 4, in the middle of M2 and M3.

## Stages

| # | stage | status | output |
| --- | --- | --- | --- |
| 1 | Recon | **complete** 2026-12-28 | `replica/recon.md`, `features.csv`, `behaviour-rules.md`, `screens/README.md` |
| 2 | Architect | **complete** 2026-12-28 | `replica/architecture.md`, `schema.sql`, `schema-test/`, `build-plan.csv` |
| 3 | Design | **complete** 2026-12-29 | `replica/design/`, `packages/design`, gallery in `apps/mobile` |
| 4 | Build | **in progress**: M0 (except the Android alarm proof) and M1 done, M2 and M3 built in part (see `HANDOVER.md` section 7) | `apps/mobile`, `packages/core`, `packages/content`, `supabase/`, `replica/lab/`, `replica/build-log.md` |
| 5 | Backend | not started | |
| 6 | Test | not started | |
| 7 | Diff | not started | |
| 8 | Entrepreneur | not started | |
| 9 | Brand | not started | |
| 10 | Launch | not started | |
| 11 | Deploy | not started | |

**Parity score:** 27.3 of 100, 31 of 84 must-haves. A workout can be logged, saved, looked back on and backed up to a local server.

## Stage 1 results

- 59 screens, 39 flows, 26 component types, 38 inferred entities
- 236 feature rows: 84 must, 86 should, 56 could, 10 skip
- 84 public sources listed with URLs
- Exact rules for volume, one-rep max, records, muscle sets, streaks and Trainer progression
- Size: XL, split into six slices in `replica/recon.md`

## Stage 2 results

- Stack: Expo app with Swift and Kotlin system surfaces, SQLite on the phone, Supabase on the server
- 49 public tables, 8 server-only tables, 7 filtered views, 34 routes, 12 milestones (M0 to M11)
- All 39 flows, 59 screens and 226 counted features have a place; `build-plan.csv` lists each one
- `schema.sql` runs on PostgreSQL 17.12. 76 checks and a test with two writers at once pass: `sh replica/schema-test/run.sh`
- Not tested: a real Supabase project. The tests use stand-ins for its `auth` and `storage` parts

## Stage 3 results

- Design guide with answers to all 12 open questions: `replica/design/README.md`
- One token file, generated into React Native, CSS, Tailwind 4, Swift and Kotlin. 130 colour pairs, none fails WCAG AA
- All 26 component types specified and built, plus six of our own
- Layouts and states for all 59 screens, the lock screen, notification, nine widgets and both watches
- 41 tests; strict types and lint are clean
- Seen on the iPhone 17 simulator in light, dark, large text and right to left. Set logging by dock and by keypad works in the gallery
- Two schema fields added for dumbbell weights, with three new checks
- **Not tested:** Android, iPad, a real phone, VoiceOver by ear. The Kotlin constants were not compiled. Widgets, watches and lock screen exist as designs only

## Stage 4 results so far

- **M0 Foundations: done except one proof.** App shell, local database with migrations and outbox, calculation library, commands for a running workout, 183 tests in the whole project, checks on every push
- Two of three native proofs pass: a watch target that builds, and a lock screen button that logs with the app killed
- **Not done:** the Android alarm with the screen off. The code is written and compiles, but the app has never run on Android. The owner postponed it (D47)
- **M1 Thin slice: done.** Its "Done when" line is met: 100 kills at random moments lost nothing (4,067 confirmed writes, 60 saved workouts); ticking a set stays under 100 ms (median 33, slowest 83 ms in a workout of 150 sets, three runs, release build on the iPhone 17 simulator)
- Works end to end on the simulator: start, 59 exercises, all their set types, last values, rest bar, records, minimise, finish, save, Home, history, progress; sign-up and sign-in on a local Supabase; all 498 sets of 39 workouts identical on a second phone and the server
- 371 tests; 100 schema checks, passed on plain PostgreSQL and on the local Supabase
- **Limits of these proofs:** a simulator on a fast Mac, not a phone. In the first second after a cold start into 150 sets one tick took up to 147 ms. Digits typed in the last 0.3 seconds before a kill can be missing. A power cut was not tried
- Layouts rewritten to follow the original (D46) in the documents and in the shared components, seen on the iPhone 17 simulator in light, dark and large text

## Decisions

| # | date | decision | reason |
| --- | --- | --- | --- |
| D1 | 2026-12-28 | Study public sources only; use no Hevy account | their terms limit accounts to personal use |
| D2 | 2026-12-28 | Never import through the Hevy API; accept user-exported files | developer terms sections 5 and 6 |
| D3 | 2026-12-28 | Keep reference captures out of Git | they show copyrighted UI and the repo is public |
| D4 | 2026-12-28 | Keep "hevy" out of code, bundle IDs and product text; use a neutral working title | registered trademark; avoids a rename later |
| D5 | 2026-12-28 | Keep the full feature map, delivered in slices with the core logger first | the owner wants high parity, but the whole is XL |
| D6 | 2026-12-28 | Commit with GitHub's no-reply address | the repo is public |
| D7 | 2026-12-28 | Do not use `free-exercise-db` images | their origin is unknown |
| D8 | 2026-12-28 | Continue development on the owner's Mac instead of Windows | the owner's choice; allows local iPhone, widget and watch builds |
| D9 | 2026-12-28 | Expo with native Swift and Kotlin parts, not two native apps | one calculation library for phone and server matters more than the last bit of speed; M1 measures the logger and allows a native set table |
| D10 | 2026-12-28 | Local first: the phone's database serves every screen about your own training | a gym has poor signal; saving never waits |
| D11 | 2026-12-28 | Our own small sync instead of PowerSync | every item has one owner, so it stays simple; saves a vendor and 49 USD a month. Cost: critical code we must test hard |
| D12 | 2026-12-28 | Whole workouts and routines sync as one item; the later edit wins and the other version is kept 30 days | nobody loses a session, and half a workout can never arrive |
| D13 | 2026-12-28 | Lock screen, widgets and watches send commands; only the phone app changes the session | one place decides, repeats are harmless |
| D14 | 2026-12-28 | Write the Live Activity in Swift, not with `expo-widgets` | its buttons reach the app only while the app is running |
| D15 | 2026-12-28 | Logging works before sign-up, with no anonymous server users | lower barrier, less data; Apple asks for it too |
| D16 | 2026-12-28 | Base tables are closed to others; they read filtered views | body weight, notes and settings cannot leak by mistake |
| D17 | 2026-12-28 | Social off at first, then private by default | safer than the original, which starts public |
| D18 | 2026-12-28 | Others see volume without body weight | on a pull-up, volume would reveal what someone weighs |
| D19 | 2026-12-28 | One-rep max: Brzycki up to 10 reps, Epley above | published formulas, within half a point of the original's table |
| D20 | 2026-12-28 | Store the body weight used with each workout, and the typed number and unit beside the metric value | the past never changes, and 100 lb stays 100 |
| D21 | 2026-12-28 | Store billing only, through RevenueCat; one server table decides access | required by the stores, one integration for both. Cost: a vendor that takes 1% above 2,500 USD a month |
| D22 | 2026-12-28 | Free limits stop new items on the phone; the server never refuses or deletes data over a limit | a limit must not cost anyone their training |
| D23 | 2026-12-28 | Write our own 420 exercises, texts and drawings; use neither `free-exercise-db` nor `wger` text | clear ownership. Cost: weeks of content work |
| D24 | 2026-12-28 | Trainer runs on the phone with fixed rules and stays switched off until an expert has reviewed it | free, offline, repeatable, safe |
| D25 | 2026-12-28 | Minimum age 16 | avoids most children's data rules; confirm with a lawyer |
| D26 | 2026-12-28 | Strava tokens stay on the phone | Apple forbids storing social network tokens elsewhere |
| D27 | 2026-12-29 | Design idea "pencil and ink": planned is light or outlined, done is bold or solid | readable without colour, on every surface, cheap to draw |
| D28 | 2026-12-29 | *Replaced by D46.* One dock at the bottom of a workout for log, rest and finish; no separate rest bar | the thumb stays in one place. Cost: exercise name shortens while resting |
| D29 | 2026-12-29 | *Replaced by D46.* Finish saves at once; review happens on the saved workout; the upload waits up to 10 minutes | 3 taps plus 1 per set instead of 5 plus 1. Cost: a held outbox row and a way back |
| D30 | 2026-12-29 | Changing a set changes later unticked sets that held the same carried-over value | saves retyping; can be switched off |
| D31 | 2026-12-29 | Own keypad with a Log key and RPE in words | the row stays visible. Cost: we must handle hardware keyboards and screen readers ourselves |
| D32 | 2026-12-29 | *Replaced by D46.* First tab is Today, not a feed; three tabs: Today, Train, You | useful without friends |
| D33 | 2026-12-29 | Store "per dumbbell or total" per person and per logged exercise | old workouts keep their meaning. Changed `schema.sql` |
| D34 | 2026-12-29 | Exercise drawings are generated from joint angles; the body diagram is one geometry | 420 exercises need data, not 840 drawings. Limit: side view only so far |
| D35 | 2026-12-29 | Sofia Sans (OFL) and Phosphor icons (MIT), both bundled | clear figures, Cyrillic and Greek, small. Arabic, Vietnamese and East Asian text uses the system font |
| D36 | 2026-12-29 | Full-width exercise cards without frames; below text scale 1.5 a table, above it blocks | room for large numbers; large text stays usable |
| D37 | 2026-12-29 | Charts run left to right in every language; colour always comes with a dash pattern | numbers and time stay readable for everyone |
| D38 | 2026-12-29 | Working package names are `@log/*` and the bundle ID is a placeholder | the name comes in Stage 9. The bundle ID must be final before the first upload to a store |
| D39 | 2026-12-29 | The workout in progress is one document in one row, not four tables | a tick is one atomic write; nothing diffs rows, so nothing can drop a set. History stays in normal tables |
| D40 | 2026-12-29 | The first time an exercise is done sets its records without a medal or banner | "gold means a record": four banners for trying something new would mean nothing |
| D41 | 2026-12-29 | Records for weight and short distance are weight and distance; for cardio "best time" is the fastest pace, kept beside longest distance and time | the original lists none for the first and is unclear on the second |
| D42 | 2026-12-29 | Added `user_settings.later_sets_follow` to the schema | D30 says it can be switched off, and nothing stored that |
| D43 | 2026-12-29 | Keep `@bacons/apple-targets` 5.0.0, the first choice, for the widget and watch targets in `targets/` | the milestone 0 proof passed; the fallback plugin of our own is not needed. Building for iPhone now needs Apple's watchOS platform installed |
| D44 | 2026-12-29 | The bridge to the lock screen is a local Expo module in `apps/mobile/native/` that finds the app target's ActivityKit code by its Objective-C name | a pod cannot import the app target, and the activity type must be the same one the button's action updates |
| D45 | 2026-12-29 | A surface's button writes one command file each into `Documents/commands/` | proven with the app killed; two writers cannot damage each other's files |
| D46 | 2026-12-29 | **Owner's decision:** layouts follow the original: structure, set rows and steps. Colours, icons, drawings and wording stay ours | "as close as possible to a replica": switching costs nothing to learn. First tab is Home (a feed), columns are Set, Last, values, tick, a rest bar only while resting, a save screen before storing. Costs 2 taps per workout against our first design. The outbox no longer holds anything back |
| D47 | 2026-12-29 | **Owner's decision:** go on to M1 before the Android alarm proof of M0 | visible progress first. Risk: a problem with Android shows up later. Do the proof before the rest alerts of M2 at the latest |
| D48 | 2026-12-29 | Numbers use the phone's own separators, and weights show up to two decimals | 83.75 kg is a real load; "83.8" would be a wrong record |
| D49 | 2026-12-29 | A running workout is stored with a `finishing` mark while the save screen is open | the save screen survives a kill, and an abandoned one leads back to the workout |
| D50 | 2026-12-29 | The local server is Supabase's own tool in its native mode, without containers | no container program or licence, light on 8 GB. The mode is marked experimental; Docker runs the same project if it breaks |
| D51 | 2026-12-29 | A workout that arrives with an exercise this phone does not know creates it, archived, from the workout's own snapshot | an older app version must never refuse or drop training |
| D52 | 2026-12-29 | When an app version learns a new kind of item, it fetches everything again from the start | items it skipped before would otherwise be missing for good |
| D53 | 2026-12-29 | Settings sync as one item for now; field by field follows with the settings screens in M4 | few settings exist, and the later edit wins |
| D54 | 2026-12-29 | Settings a new account gets from the server carry the oldest possible date | choices made on the phone before sign-up win |
| D55 | 2026-12-29 | A phone belongs to one account until sign-out exists (M4). Another account is refused, for sign-in and sign-up | mixing two people's training cannot be undone |
| D56 | 2026-12-29 | Sign-up in M1 asks for email, password and date of birth only. Username, Apple, Google, forgotten password and legal texts follow in M4 | they need accounts, documents or decisions from the owner |
| D57 | 2026-12-29 | The logger draws all rows of the workout, not only the visible ones, and only one logger can be open | simple and exact scrolling for the keypad; fast enough for 150 sets on the simulator. Look at it again after measuring on Android |
| D58 | 2026-12-29 | **Owner's decision:** build the rest of Stage 4 (M2 to M9 and the simulator parts of M10) without stopping between milestones. What needs the owner is built around, marked `partial` and asked at the end | fewer interruptions. The documents are still brought up to date after every milestone, so another chat can take over |
| D59 | 2026-12-29 | One screen, the bench, serves the running workout, earlier workouts and routines | a change to set rows is made once |
| D60 | 2026-12-29 | Deleting an own exercise archives it, and it can be brought back. Its type is fixed after saving; duplicating is the way to change it | workouts keep their exercise, and their history keeps its meaning |
| D61 | 2026-12-29 | "Do it again" copies that day's exercises and values with nothing ticked. Deleting a workout asks first and has no undo. Of two deletions the later counts | predictable, and the same on two phones |
| D62 | 2026-12-29 | Conflicts between two versions of a routine ignore its place and folder | sorting a list must not bring back old sets |
| D63 | 2026-12-29 | Photos and videos stay in `Documents/media` and are uploaded after the numbers | a slow upload never holds up a workout |
| D64 | 2026-12-29 | How to do an exercise is its own first step plus text shared by its movement pattern. Drawings have a side view and a front view | 508 exercises stay consistent and can be reviewed pattern by pattern |

### Where we differ from the original on purpose

Zero reps can be logged on a failed set. Progress photos allow front, side and back per day. Photos stay on the phone unless backup is on. A saved program does not count against the routine limit. Deleting a folder keeps its routines. Profiles start private. No survey before the first workout, no confetti, no offer during a workout.

## Blockers

None for Stage 4. Milestone M4 needs decisions from the owner about accounts and the paid Apple programme.

## Risks and items for later

| item | matters from | who |
| --- | --- | --- |
| The working copy is `~/dev/hevy-replica`. Keep it out of iCloud Drive and OneDrive. | always | Claude |
| This Mac has 8 GB of memory. Never run the iPhone simulator and an Android emulator together. A real Android phone would help a lot. | Stage 4 | both |
| The Android alarm proof is open and the app has never been fully built or run on Android. | first step of M2 | Claude |
| Exercises that move sideways (lateral raise, side plank) need a front view of the figure. | Stage 4, exercise content | Claude |
| Expo SDK 59 is expected in January 2027. Decide between two milestones, not in the middle of one. | Stage 4 | Claude |
| VoiceOver and TalkBack must be tried by ear, and the logger with sweaty hands in a gym. | M1 and M2 | both |
| macOS 26.6 and Xcode 27 will probably be required for the App Store around April 2027. | before that date | owner |
| Supabase, Expo, RevenueCat, Resend, Cloudflare and Sentry each need an account and accepted terms. | Stages 4 and 5 | owner approves each |
| Apple Developer Program, 99 USD a year: needed for TestFlight, and probably for Apple sign-in and push. | milestone M4 | owner |
| Google Play: about 25 USD once, and 12 testers for 14 days before a new personal account may publish. | well before release | owner |
| Someone must read reports every day once social features are live. | milestone M9 | owner |
| Short videos for the 100 most used exercises cost money or the owner's time. | milestone M3 or later | owner |
| Exercise media and text for several hundred exercises must be original or licensed. | Stages 2 to 4 | both |
| Trainer and injury rules need review by a qualified person. | before Trainer ships | owner |
| The public repository name contains a trademark. Consider renaming it or making it private. | any time, at latest Stage 9 | owner |
| The terms reading in `recon.md` is not legal advice. | before launch | owner |
| Nothing was checked in the running app. Items tagged O or A may be wrong. | Stages 2 to 4 | Claude |

## Next steps

1. Owner opens a new chat and pastes the prompt from `HANDOVER.md`, section 11.
2. Stage 4 goes on with what is left of M2 and M3, listed in `HANDOVER.md` section 7. The Android alarm proof left over from M0 is part of it. It then runs through to the end of the stage (D58).
