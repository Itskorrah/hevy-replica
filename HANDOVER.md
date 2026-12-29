# Handover: Stage 4 in progress, in the middle of M2 and M3

Updated 2026-12-29. Milestones M0 and M1 are done, except the Android alarm proof of M0, which the owner postponed (D47) and which M2 now needs. This file assumes the reader knows nothing about the project. Everything needed is in this repository.

## 1. Summary

- **Goal:** as close as possible to the Hevy mobile app in structure, set rows and steps, with our own name, colours, icons, drawings and wording (decision D46, the owner's own words are in `CLAUDE.md`).
- **Done:** Stage 1 research, Stage 2 architecture and schema, Stage 3 design, and of Stage 4 **M0** (foundations) and **M1** (the thin slice of the core loop).
- **What works today, on the iPhone simulator:** start an empty workout, add exercises from 59, log every set type they have with our keypad, see last time's values, rest bar and records, minimise, finish, save, and see it on Home, in the history and in the exercise's progress. It works with no network and survives being killed. With an account on the **local** server the training is backed up and appears on a second phone.
- **Proven for M1:** 100 kills at random moments lost nothing (4,067 confirmed writes, 60 saved workouts). Ticking a set: median 33 ms, slowest 83 ms, in a workout of 150 sets (release build, simulator).
- **Next:** close M2 and M3, then M4. The exact list is at "State on 2026-12-29" in section 7.
- **Parity:** 27.3 of 100, 31 of 84 must-haves.
- **Not decided yet:** product name, brand, prices and free limits.
- **Repository:** https://github.com/Itskorrah/hevy-replica, branch `main`, public.

## 2. Steps for the owner

1. Open a new Claude chat in the folder `~/dev/hevy-replica`.
2. Paste the whole prompt from section 11.

Use the Opus 5.6 model for this project. Nothing has to be bought for milestones M2 and M3. The prompt asks for **all of the rest of Stage 4** in one go. It names no milestone, so if the chat stops for any reason, write "continue" there, or paste the same prompt into a new chat: it goes on from what this file says.

## 3. The Mac

Checked on 2026-12-29.

| item | state |
| --- | --- |
| Working copy | `~/dev/hevy-replica` |
| macOS, chip, memory | 26.5, Apple M2, 8 GB |
| Xcode | 26.6, simulators for iOS 26.2 and 26.5, and watchOS 26.5 (building the app needs it) |
| Node 24, pnpm 11, Git, GitHub CLI, CocoaPods | installed |
| Python | `python3`, 3.9.6 |
| PostgreSQL | 17.12 for the schema tests, in `/opt/homebrew/opt/postgresql@17`. Version 14 also runs on this Mac for other work; leave it alone |
| All 11 replica skills | installed in `~/.claude/skills/` |
| Java 17 | `/opt/homebrew/opt/openjdk@17`, not on the path: set `JAVA_HOME` |
| Android SDK | `~/Library/Android/sdk`, platforms 36 and 37, build tools 36 and 37, NDK 27.1. The owner accepted Google's Android SDK licence on 2026-12-29. Other Google licences were not accepted |
| Android emulator | virtual device `training`: Pixel 7 size, Android 16, no Google services. Created, never started |
| Supabase CLI | 3.8.0, installed. Runs the local server **without containers** (D50). Its programs are in `~/.supabase` |
| The app | iPhone 17 simulator: a **release build with the lab** (see below). `iPhone SE` simulator (375 points wide, made for this project): the development build. Not on `training` |
| **Missing** | Maestro |

**Memory is the tight limit.** Never run the iPhone simulator and an Android emulator at the same time. Shut the simulator down first (`xcrun simctl shutdown all`), and stop Gradle after a build (`./gradlew --stop`).

On a fresh clone, set the commit identity before the first commit. The repository is public, and a default Git setup could publish the owner's private email address.

```bash
git config user.name "Itskorrah"
git config user.email "213258880+Itskorrah@users.noreply.github.com"
```

Checks that should pass:

```bash
pnpm install
pnpm check
sh replica/schema-test/run.sh
python3 ~/.claude/skills/replica-design/contrast.py replica/design/tokens.json
python3 ~/.claude/skills/replica-diff/parity.py replica/features.csv
git push --dry-run origin main
```

Expected: types, lint, 371 tests and the token check are clean; 100 schema checks plus one for two writers at once; 136 colour pairs with 0 failures; parity 27.3 with 226 features counted; no push error.

**Run the app** (the gallery and the native proofs are under You, Settings, in development builds):

```bash
cd apps/mobile && LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17"
```

The first build takes several minutes. Later, `npx expo start --dev-client` is enough. `LANG` is needed, or CocoaPods fails. After changing `app.json` or `targets/`, run `npx expo prebuild --platform ios --clean` first. After adding a package, restart the bundler. On a new Mac, `xcodebuild -downloadPlatform watchOS` installs the watch platform.

**Local server** (needed only for accounts and sync; without it the app works and hides the account row): `pnpm server` from the top folder starts it, `supabase stop` stops it. `supabase/README.md` says how to fill the ignored `apps/mobile/.env.local`; restart the bundler afterwards. It contains one throwaway test account; make your own through the app, or empty it with `supabase db reset`.

**Lab** (sample data, every set type, tick timing, 100-kill test): `replica/lab/README.md`. It replaces the training on the phone, so use simulators only.

**On Android** (not tried to the end yet; the first build was stopped after about 10 minutes, still compiling native code):

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17 ANDROID_HOME=$HOME/Library/Android/sdk
cd apps/mobile && CI=1 npx expo prebuild --platform android
(cd android && ./gradlew :app:assembleDebug -PreactNativeArchitectures=arm64-v8a)
$ANDROID_HOME/emulator/emulator -avd training -no-window -no-audio -no-snapshot &
$ANDROID_HOME/platform-tools/adb install -r android/app/build/outputs/apk/debug/app-debug.apk
$ANDROID_HOME/platform-tools/adb reverse tcp:8081 tcp:8081
```

## 4. What is not in the repository

| item | effect | what to do |
| --- | --- | --- |
| 24 reference screenshots | Helpful, not required. They are on the owner's Windows computer | Use the notes and links in `replica/screens/README.md` |
| The replica skills | Every stage needs them | Installed on this Mac. Do not commit them here |
| `apps/mobile/ios`, `apps/mobile/android`, `node_modules` | Generated | `pnpm install`, then the commands in section 3 |
| Earlier conversations | None | Their findings are in the files below |
| `apps/mobile/.env.local` | Address and public key of the local server | `supabase/README.md` |
| Other secrets | None exist yet | Later: ignored `.env` files, never Git |

## 5. Reading order

1. `CLAUDE.md`: rules, workflow, standards
2. `HANDOVER.md`: this file
3. `PROJECT_STATUS.md`: decisions, above all D46, D47 and D48 to D57, and risks
4. `replica/architecture.md`: stack, code layout, sync, calculations, build order
5. `replica/design/README.md`: "Layouts follow the original", colour, type, answers to the open questions
6. `replica/design/screens.md` and `components.md`: what each screen and component does in every state
7. `replica/behaviour-rules.md`: exact calculations and limits
8. `replica/features.csv` and `replica/build-plan.csv`: features and their milestones
9. `replica/recon.md` and `replica/screens/README.md`: flows, screen details and the original's layouts in our words. **These decide when a layout is unclear.**
10. `replica/schema.sql` when working on data; `replica/design/surfaces.md` for M6 and M10

## 6. What exists

| part | where |
| --- | --- |
| Every calculation, the commands of a running workout, what counts as logged, search, merging of two versions | `packages/core`, pure and tested |
| 59 exercises: texts, muscles, figures | `packages/content` |
| Local database, migrations, outbox, workouts, session, sync with the server | `apps/mobile/db` |
| Start-up, settings, translation, live queries, the running workout, the account | `apps/mobile/lib`, `apps/mobile/i18n` |
| Screens | `apps/mobile/features`, routes in `apps/mobile/app` |
| Lab: sample data, timing, kill test | `apps/mobile/features/lab`, `replica/lab` |
| Local server | `supabase/`, made from `replica/schema.sql` |
| Live Activity, rest alarm for Android (compiles, never run), their bridge | `apps/mobile/native/surfaces`, `targets/` |
| Tokens, the only source of colours, sizes and motion | `replica/design/tokens.json`, then `pnpm generate` |
| Shared components | `packages/design`; the gallery is under You, Settings in development builds |
| Checks on every push | `.github/workflows/check.yml` |

What is missing on each screen is in `replica/build-log.md`, one line per screen.

**How saving works:** a change to the running workout is written to the database first, then the screen updates. Digits being typed are stored 0.3 seconds after the last one. Finish marks the workout, only Save stores it, and it joins the outbox in the same write. The server takes whole workouts; the later edit wins and the loser is kept. Whatever the server would refuse, the logger must not be able to produce: `apps/mobile/test/logged.test.ts` checks that with random workouts, so extend it with every new field.

**Not tested:** Android at all, a real phone, VoiceOver and TalkBack by ear, the watch app running, right to left with the new set rows, a hosted server, a power cut.

## 7. What Stage 4 must do

Stage 4 covers M0 to M9, and the parts of M10 that simulators can show, in the order of `architecture.md`, "Build order". The server side of M4, M7 and M9 and the rest of M10 are finished in Stage 5. M11 comes after launch.

**The owner wants the rest of Stage 4 done without a stop at each milestone** (2026-12-29). At the end of each one: meet its "Done when" line, update the tracking files, `PROJECT_STATUS.md` and this file, push, and go straight on. This file must always be good enough for a new chat to take over.

**What will need the owner.** Do not wait for it: build everything around it, test it against a local stand-in, mark the feature `partial` with the reason, and collect the questions in `PROJECT_STATUS.md` under Blockers.

| milestone | needed | until then |
| --- | --- | --- |
| M4 | paid Apple Developer Program for Apple sign-in, a Google project for Google sign-in, legal texts | email accounts on the local server; the two buttons stay hidden |
| M7 | RevenueCat and store accounts, prices and limits | the paywall and the limits with test products and values that are easy to change |
| M8 | an expert's review of the Trainer rules | built and tested, switched off (D24) |
| M9 | a person who reads reports, a hosted server for push messages | works between two simulators on the local server, social stays off by default |
| M10 | a real iPhone and Apple Watch | what the simulators can show |

**State on 2026-12-29, after the second chat of the stage. Read this before the rest of the section; where they differ, this is newer.** M2 is built but not closed, M3 is mostly built. Neither has met its "Done when" line. M4 to M10 are not started, apart from what M1 brought.

Left in M2:

1. Look at these on the simulator, once also on `iPhone SE`: keyboard over fields, photos and media viewer, pinned note, replace, rest time picker, RPE column, stopwatch in a row, "Do it again", delete, the unsaved question, forgotten workout, Undo, centred plates, settings in light and large text, the gallery's new pages, the notice above the tab bar.
2. The Android alarm proof below. It never ran, and the app has never been fully built for Android. The last release build stopped at the JavaScript bundle because the code was half rewritten.
3. The `clone` column of `features.csv` and `build-log.md` still describe M1 for most logger rows. Bring them up to date from the code.

Left in M3:

1. Routines: the empty Train tab and the editor with rep ranges were seen in dark. Saving, the filled Train tab, folders, sorting, the routine page, starting one, the "update routine" question and "Save as routine" were not tried by hand.
2. Exercises: library, letter index, search without results, making an own exercise and How to were seen in dark. Edit, duplicate, delete, bring back, and photo or video of an own exercise were not tried.
3. All of it in light and large text, with screenshots in `replica/clone-screens/`.
4. `RoutineCard`, `FolderHeader`, `LetterIndex`, `FilterButton`, the rep-range columns and `BodyDiagram` with `onPick` belong in the gallery and in `components.md`.

The library is written in `packages/content/src`: `exercises.ts` (one line each, IDs are permanent), `how.ts` (steps and mistakes per movement pattern) and `poses.ts` (drawings per pattern). `pnpm --filter @log/content preview out.html [from:to] [columns]` draws them all; `pnpm --filter @log/content seed` rewrites `supabase/seed.sql`. After a change raise `CONTENT_VERSION`.

---

**Next is M2, the complete logger.** Its 47 features are in `replica/build-plan.csv`; about half already work or partly work (`features.csv`).

**First, the Android alarm proof left over from M0.** The rest alerts of M2 depend on it:

1. Build for Android with the commands in section 3 and fix what does not compile.
2. Run the app and the gallery once on Android and fix what differs. Run the tick timing of the lab there too.
3. Under You, Settings, Native proofs, start "Rest 90 seconds", switch the screen off and read `adb logcat -s RestAlert`. It says how late the alarm was and whether the service or the backup rang. Try it again in deep sleep (`adb shell dumpsys deviceidle force-idle`) and with the app's process killed.
4. If the alarm is late, choose a fallback and record it in `PROJECT_STATUS.md`.

If the owner still wants to leave Android for later, do everything else of M2 first and say plainly that the Android rest alert is unproven.

**Then M2, in this order:**

1. **Rest alerts** in the background on iPhone, a default rest time, sounds of our own and their volumes (S45, S46).
2. **S18:** drag to reorder, replace, supersets made and changed afterwards, undo after removing a set or an exercise. The scroll to the partner exercise.
3. **S13 and S22:** stopwatch on timed sets, manual countdown and stopwatch, "Still training?" after 12 hours, pinned notes, links in notes, an exercise that logs weight with time.
4. **S21:** plate calculator, warm-up calculator, equipment.
5. **S23 and S26:** change of date and length, photos, visibility; edit, delete, copy and backdate a past workout from S25.
6. **Speed again:** the tick timing with the new parts, and the kill test.

For every screen:

- all states from `screens.md`, seen in light, dark and large text on the iPhone 17, and once on the iPhone SE simulator
- update `clone` in `features.csv` in the same commit
- one line in `replica/build-log.md`
- a screenshot in `replica/clone-screens/`, sample data only

**Start alongside:** the other 360 exercises of M3, in batches. Sideways movements need a front view of the figure first.

## 8. Adapting the build skill

`/replica-build` is written for web apps. For this project:

| the skill says | do this instead |
| --- | --- |
| 390 and 1440 pixels wide | iPhone 17, a small phone (375 points or less), and a tablet width once per milestone |
| semantic HTML, keyboard | roles, labels and actions for VoiceOver and TalkBack |
| commit `build: S07 …` | the commit style in `CLAUDE.md` |
| look at the reference screenshot | follow `replica/design/screens.md`, which has the original's structure; the look and the words are ours |

## 9. Things learned, and left to the code

- **A list with FlashList** holds its place when an item is added on top. Lists that show the newest first switch that off (`NEWEST_ON_TOP`).
- **Only one logger** may be open. The route is singular for that reason; two would both redraw at every tick.
- **Ticks in the first second** after a cold start into a very long workout can take about 150 ms. A list that draws only what is visible would fix it, at the price of losing the simple keypad scrolling. Decide after measuring on Android.
- **Refused items** stay on the phone with the reason and a warning in the account row. A second try after an app update is still missing.
- **The simulator** asks once per link type whether to open the app. On-screen taps need a second or two after a transition.
- Pieces marked "part" in `components.md`.
- The note is a button in `ExerciseCard`; `components.md` wants it typed in place.
- `useReducedMotion` reads the setting when the app starts. Listen for changes.
- Tablets have one column of at most 640; the side rail of the design guide is not built.
- `apps/mobile/app.json` has a placeholder name and bundle ID. Fine for simulators. They must be final before the first upload to a store.

## 10. Risks to keep in view

- **Losing a set** is the worst fault this app can have. Save first, then draw the tick.
- **The save screen.** The session must survive a kill on S23 with its title, notes and photos.
- **Dumbbell weights.** `load_entry` changes volume. One function in `packages/core`, nowhere else.
- **Layouts follow the original; its look and words must not.** No copied colours, icons, pictures, texts or measurements. "hevy" stays out of code and user-facing text.
- **Expo SDK 59** is expected in January 2027. M1 is done, so decide at the start of a milestone, never in the middle of one.
- **Public repository name** contains a registered trademark. The owner may rename it at any time. If the address changes, update the remote and these documents.
- **Trainer and injury rules** need review by a qualified person before release.
- **Legal reading.** The notes on terms in `recon.md` and `architecture.md` are not legal advice.

When finished, or when the chat gets long at the end of a milestone, follow "End of every stage" in `CLAUDE.md`. Rewrite this file for what comes next and keep section 3 up to date.

## 11. Prompt for the next chat

```text
/replica-build

Complete Stage 4: Build for this project. Stages 1 to 3 (recon, architecture, design) are finished and pushed, and so is the first part of Stage 4. HANDOVER.md says which milestone is next. Build all remaining milestones of Stage 4 in this chat, one after the other, until the stage is complete. Do not stop between milestones and do not ask me whether to go on.

Use Opus 5.6. If this chat runs on another model, tell me before you start.

Repository: https://github.com/Itskorrah/hevy-replica (branch main, public)
Working copy on this Mac: ~/dev/hevy-replica

Start here:
- Work in ~/dev/hevy-replica. If it is missing, clone the repository to that path. Do not put it in iCloud Drive or OneDrive.
- Pull the latest main, run git status and git log --oneline -5, and confirm that main matches origin/main.
- Confirm that the commit address is the GitHub no-reply address given in HANDOVER.md, and that you can push.
- Run the checks in HANDOVER.md section 3 and confirm the expected results.
- If something needs my password or a browser sign-in, tell me the exact step and wait.

Then read these files in full:
1. CLAUDE.md (vision, rules, workflow, standards)
2. HANDOVER.md (current state and what this stage must do)
3. PROJECT_STATUS.md (decisions, risks, next steps)
4. replica/architecture.md (stack, code layout, sync, calculations, build order)
5. replica/design/README.md, components.md and screens.md (how everything looks and behaves), and replica/screens/README.md (the original's layouts in our words)
6. replica/behaviour-rules.md (exact calculations and limits)
7. replica/features.csv and replica/build-plan.csv (features and milestones)
8. replica/recon.md (flows and screen details)
9. replica/schema.sql and replica/design/surfaces.md when you reach data and system surfaces

The repository is the source of truth. Do not rely on any earlier conversation, and do not ask me to rebuild context.

The goal is an app as close as possible to the Hevy mobile app. Follow Hevy's layouts: match its structure, set rows and steps, and keep our own colours, icons and wording (decision D46). It must be comprehensive and fully functional, with high functional parity. Be thorough; do not build a superficial MVP.

In this stage:
- Follow the replica-build skill, adapted to a mobile app as HANDOVER.md section 8 explains.
- Build in the milestone order of architecture.md, following HANDOVER.md section 7: M2 to M9, then the parts of M10 that simulators can show. Skip what is already done. Meet each milestone's "Done when" line before starting the next, then go straight on.
- At the end of every milestone, update PROJECT_STATUS.md, HANDOVER.md, replica/features.csv and replica/build-log.md, commit, push, and compare the local and remote hashes. A new chat must be able to take over at any moment.
- When something needs me (money, an account, a legal text, a real device, an expert), do not wait. Build everything around it, test it with a local stand-in, mark it "partial" with the reason, collect the question under Blockers in PROJECT_STATUS.md, and continue. Ask me all of them together at the end. Stop earlier only if nothing else is left that you can build.
- Do not lower the standard to get finished. An honest "partial" is better than a "yes" that is not true, and thin versions of screens do not count as done.
- Use the components and tokens from packages/design and follow replica/design/screens.md. Build a missing component in the gallery first.
- Logging must work with no network and survive the app being killed. Test that with every change to the logger, and repeat the kill test and the tick timing in replica/lab at the end of the milestone.
- Keep all calculations in packages/core, with every example from behaviour-rules.md as a test.
- Give every screen its empty, loading, error and offline states, screen reader labels and large text. Look at it on the iPhone simulator in light, dark and large text and fix what is wrong. Never run an Android emulator at the same time; this Mac has 8 GB of memory.
- Update the clone column in replica/features.csv in the same commit as the feature, and keep replica/build-log.md. Mark a feature "yes" only when it works end to end.
- Commit in small steps, one screen or feature each, with pnpm check passing, and push regularly.
- Record significant decisions and trade-offs in PROJECT_STATUS.md.

You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities. Ask me before spending money, creating accounts with outside services or accepting legal terms. I have already accepted the Android SDK licence.

Do not commit secrets, credentials or personal data. Do not use a Hevy account, the Hevy API, or any of its code, assets, text or branding. Keep to the limits in CLAUDE.md.

Do not start Stage 5. The production backend is /replica-backend and happens in a separate chat. The local Supabase (pnpm server) is part of this stage.

This stage is very large. When the conversation gets long and is summarised, carry on from the repository and HANDOVER.md. Do not end the chat because it is long. Do not mark the stage complete until every milestone assigned to Stage 4 is done, except for the parts that wait for me, which you list.

At the end, follow the mandatory handover in CLAUDE.md:
1. Verify that all required deliverables are complete.
2. Update PROJECT_STATUS.md, HANDOVER.md and any other affected documentation.
3. Commit and push all relevant changes to GitHub.
4. Verify that the push succeeded by comparing the local and remote commit hashes.
5. Report what was accomplished, any outstanding issues and the commit reference.
6. Give me the exact, complete, copy-and-paste-ready prompt for the next chat, starting with /replica-build if Stage 4 continues or /replica-backend if it is complete, and save the same prompt in HANDOVER.md.
7. Make sure that prompt tells the next session to read the project documentation, continue from the current state and follow these same handover requirements.
8. Stop and wait for me to start the next stage.

If the stage cannot be completed, explain the blocker and give me the exact prompt to continue it instead of marking it complete.
```
