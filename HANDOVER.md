# Handover: Stage 4 in progress, milestone M1 is next

Updated 2026-12-29. Milestone M0 is done except the Android alarm proof, which the owner postponed (D47). This file assumes the reader knows nothing about the project. Everything needed is in this repository.

## 1. Summary

- **Goal:** as close as possible to the Hevy mobile app in structure, set rows and steps, with our own name, colours, icons, drawings and wording (decision D46, the owner's own words are in `CLAUDE.md`).
- **Done:** Stage 1 research, Stage 2 architecture and schema, Stage 3 design with shared components in code, and milestone M0 of Stage 4 **except the Android alarm proof**.
- **In progress:** Stage 4, `/replica-build`. **M1, the thin slice of the core loop, is next.**
- **What runs today:** the app shell (Home, Train, You, Settings), the local database, the calculation library, and a gallery that shows the logger's parts working with sample data. **No workout can be logged for real yet.** Parity 1.1, 1 of 84 must-haves.
- **Postponed:** Android. The app has never been fully built or run there. The rest alarm in `apps/mobile/native/surfaces/android` compiles but has **never run**. See section 7.
- **Not decided yet:** product name, brand, prices and free limits.
- **Repository:** https://github.com/Itskorrah/hevy-replica, branch `main`, public.

## 2. Steps for the owner

1. Open a new Claude chat in the folder `~/dev/hevy-replica`.
2. Paste the whole prompt from section 11.

Use the Opus 5.6 model for this project. Nothing has to be bought for milestones M1 to M3. Stage 4 is large and will probably need several chats. Each one ends with a prompt for the next.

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
| The app | installed on the iPhone 17 simulator (iOS 26.5). Not on `training` |
| **Missing** | Supabase tools (M1 needs them, and a container runtime), Maestro |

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

Expected: types, lint, 183 tests and the token check are clean; 76 schema checks plus one for two writers at once; 136 colour pairs with 0 failures; parity 1.1 with 226 features counted and 83 must-haves open; no push error.

**Run the app** (the gallery and the native proofs are under You, Settings, in development builds):

```bash
cd apps/mobile && LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17"
```

The first build takes several minutes. Later, `npx expo start --dev-client` is enough. `LANG` is needed, or CocoaPods fails. After changing `app.json` or `targets/`, run `npx expo prebuild --platform ios --clean` first. After adding a package, restart the bundler. On a new Mac, `xcodebuild -downloadPlatform watchOS` installs the watch platform.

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
| Secrets | None exist yet | Later: ignored `.env` files, never Git |

## 5. Reading order

1. `CLAUDE.md`: rules, workflow, standards
2. `HANDOVER.md`: this file
3. `PROJECT_STATUS.md`: decisions, above all D46 and D47, and risks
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
| Volume, one-rep max, records, streaks, units, muscles, previous values, "later sets follow", the commands of a running workout | `packages/core`, pure and tested |
| Local database, migrations, outbox, workouts, session document | `apps/mobile/db` |
| Start-up, settings, translation, live queries | `apps/mobile/lib`, `apps/mobile/i18n` |
| Screens | `apps/mobile/features`, routes in `apps/mobile/app` |
| Live Activity, rest alarm for Android (compiles, never run), their bridge | `apps/mobile/native/surfaces`, `targets/` |
| Tokens, the only source of colours, sizes and motion | `replica/design/tokens.json`, then `pnpm generate` |
| Shared components | `packages/design`; the gallery is under You, Settings in development builds |
| Checks on every push | `.github/workflows/check.yml` |

**How a set row looks (D46):** Set, Last, weight, reps, tick. A logged row is bold and tinted across the full width. A rest bar appears at the bottom only while resting. Time, volume, sets and a small body picture sit under the header. Finish leads to a save screen, and only Save stores the workout.

**Not tested:** Android at all, iPad, a real phone, VoiceOver and TalkBack by ear, the watch app running, right to left with the new set rows.

## 7. What Stage 4 must do

Stage 4 covers M0 to M9 in the order of `architecture.md`, "Build order"; the server side of M4, M7 and M9 is finished in Stage 5. M10 needs the watchOS simulator.

**Start with M1.** The owner chose on 2026-12-29 to go on without the last M0 proof. Do not begin M2 before the "Done when" line of M1 is met.

**Still open from M0, the Android alarm proof.** Do it when the owner asks, and at the latest before the rest alerts of M2:

1. Build for Android with the commands in section 3 and fix what does not compile.
2. Run the gallery once on Android and fix what differs.
3. Under You, Settings, Native proofs, start "Rest 90 seconds", switch the screen off and read `adb logcat -s RestAlert`. It says how late the alarm was and whether the service or the backup rang. Try it again in deep sleep (`adb shell dumpsys deviceidle force-idle`) and with the app's process killed.
4. If the alarm is late, choose a fallback and record it in `PROJECT_STATUS.md`.

M1 in detail, in this order:

1. **Connect the session commands.** `packages/core/src/session.ts` has them, with tests: add, edit, tick, rest, pause, finish. Store every result with `apps/mobile/db/session.ts` before the screen confirms it.
2. **About 50 exercises** in our own words with figures, so the picker is real. The other 370 follow in M3.
3. **S11** start button, **S16** picker, **S13** logger from the gallery's parts, **the minimised bar**, **S23** save, a simple **S24**, then **S05** with own workouts, **S25**, **S19** and **S10** with history.
4. **Kill test:** kill the app 100 times at random moments while logging; nothing may be lost. Ticking stays under 100 ms, measured in a release build.
5. **Local Supabase**, routes 1, 5 and 6 (`auth`, `sync_push`, `sync_pull`), **S03** and **S04**, then find the workout on a second simulator. This needs a container runtime; ask the owner before accepting its licence.

For every screen:

- all states from `screens.md`, seen in light, dark and large text
- update `clone` in `features.csv` in the same commit
- one line in `replica/build-log.md`
- a screenshot in `replica/clone-screens/`, sample data only

## 8. Adapting the build skill

`/replica-build` is written for web apps. For this project:

| the skill says | do this instead |
| --- | --- |
| 390 and 1440 pixels wide | iPhone 17, a small phone (375 points or less), and a tablet width once per milestone |
| semantic HTML, keyboard | roles, labels and actions for VoiceOver and TalkBack |
| commit `build: S07 …` | the commit style in `CLAUDE.md` |
| look at the reference screenshot | follow `replica/design/screens.md`, which has the original's structure; the look and the words are ours |

## 9. Things the design leaves to the code

- Sound, vibration, saving, scrolling the edited row into view, moving screen reader focus to the keypad and back, spoken rest time, value limits, hardware keyboard, Undo, timing of banners. The rules are in `components.md`.
- Pieces marked "part" in `components.md`.
- The note is a button in `ExerciseCard`; `components.md` wants it typed in place.
- `useReducedMotion` reads the setting when the app starts. Listen for changes.
- Front view of the exercise figure, for sideways movements. 420 exercises need poses, names and texts; start this content next to M1.
- `apps/mobile/app.json` has a placeholder name and bundle ID. Fine for simulators. They must be final before the first upload to a store.

## 10. Risks to keep in view

- **Losing a set** is the worst fault this app can have. Save first, then draw the tick.
- **The save screen.** The session must survive a kill on S23 with its title, notes and photos.
- **Dumbbell weights.** `load_entry` changes volume. One function in `packages/core`, nowhere else.
- **Layouts follow the original; its look and words must not.** No copied colours, icons, pictures, texts or measurements. "hevy" stays out of code and user-facing text.
- **Expo SDK 59** is expected in January 2027. Stay on 58 until M1 is done.
- **Public repository name** contains a registered trademark. The owner may rename it at any time. If the address changes, update the remote and these documents.
- **Trainer and injury rules** need review by a qualified person before release.
- **Legal reading.** The notes on terms in `recon.md` and `architecture.md` are not legal advice.

When finished, or when the chat gets long at the end of a milestone, follow "End of every stage" in `CLAUDE.md`. Rewrite this file for what comes next and keep section 3 up to date.

## 11. Prompt for the next chat

```text
/replica-build

Continue Stage 4: Build for this project. Stages 1 to 3 (recon, architecture, design) are finished and pushed, and so is milestone M0 of Stage 4 except the Android alarm proof. I postponed that proof: leave Android for later and go on with milestone M1, the thin slice of the core loop. HANDOVER.md section 7 says when to come back to it.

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
- Build in the milestone order of architecture.md: M1, the thin slice of the core loop, first, in the order of HANDOVER.md section 7, then M2 and onwards. Finish each milestone's "Done when" line before starting the next.
- Use the components and tokens from packages/design and follow replica/design/screens.md. Build a missing component in the gallery first.
- Logging must work with no network and survive the app being killed. Test that with every change to the logger.
- Keep all calculations in packages/core, with every example from behaviour-rules.md as a test.
- Give every screen its empty, loading, error and offline states, screen reader labels and large text. Look at it on the iPhone simulator in light, dark and large text and fix what is wrong. Never run an Android emulator at the same time; this Mac has 8 GB of memory.
- Update the clone column in replica/features.csv in the same commit as the feature, and keep replica/build-log.md. Mark a feature "yes" only when it works end to end.
- Commit in small steps, one screen or feature each, with pnpm check passing, and push regularly.
- Record significant decisions and trade-offs in PROJECT_STATUS.md.

You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities. Ask me before spending money, creating accounts with outside services or accepting legal terms. I have already accepted the Android SDK licence.

Do not commit secrets, credentials or personal data. Do not use a Hevy account, the Hevy API, or any of its code, assets, text or branding. Keep to the limits in CLAUDE.md.

Do not start Stage 5. The production backend is /replica-backend and happens in a separate chat. A local Supabase for M1 is part of this stage.

This stage is large. If it does not fit in one chat, stop at the end of a milestone, do the full handover below, and give me the exact prompt that continues Stage 4 with /replica-build. Do not mark the stage complete until every milestone assigned to Stage 4 is done.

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
