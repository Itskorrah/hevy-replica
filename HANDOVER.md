# Handover: Stage 4 in progress

Updated 2026-12-29, during Stage 4 (milestone M0). This file assumes the reader knows nothing about the project. Everything needed is in this repository.

## 1. Summary

- **Goal:** a comprehensive, mobile-first alternative to the Hevy workout tracker, with its own name, design and content.
- **Done:** Stage 1, research. Stage 2, architecture and database schema. Stage 3, design with shared components in code.
- **In progress:** Stage 4, `/replica-build`. In M0 everything is done except the Android alarm proof, which waits for the owner to accept Google's Android SDK licence.
- **What runs today:** the app shell (three tabs, settings), the local database and the calculation library. Watch and Live Activity proofs pass on the simulator. Parity 1.1, 1 of 84 must-haves.
- **Not decided yet:** product name, brand, prices and free limits.
- **Repository:** https://github.com/Itskorrah/hevy-replica, branch `main`, public.

## 2. Steps for the owner

1. Open a new Claude chat in the folder `~/dev/hevy-replica`.
2. Paste the whole prompt from section 11.

Nothing has to be bought for milestones M0 to M3. Installing the Android SDK means accepting Google's licence; Claude will ask you at that point. Stage 4 is large and will probably need several chats. Each one ends with a prompt for the next.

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
| The app | installed on the iPhone 17 simulator (iOS 26.5) |
| **Missing** | Java, Android SDK, Supabase tools, Maestro |

**Memory is the tight limit.** Never run the iPhone simulator and an Android emulator at the same time.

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

Expected: types, lint, 156 tests and the token check are clean; 76 schema checks plus one for two writers at once; 130 colour pairs with 0 failures; parity 1.1 with 226 features counted and 83 must-haves open; no push error.

**Run the app** (the gallery and the native proofs are under You, Settings, in development builds):

```bash
cd apps/mobile && LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17"
```

The first build takes several minutes. Later, `npx expo start --dev-client` is enough. `LANG` is needed, or CocoaPods fails. After changing `app.json` or `targets/`, run `npx expo prebuild --platform ios --clean` first. After adding a package, restart the bundler. On a new Mac, `xcodebuild -downloadPlatform watchOS` installs the watch platform.

## 4. What is not in the repository

| item | effect | what to do |
| --- | --- | --- |
| 24 reference screenshots | Helpful, not required. They are on the owner's Windows computer | Use the notes and links in `replica/screens/README.md` |
| The replica skills | Every stage needs them | Installed on this Mac. Do not commit them here |
| `apps/mobile/ios`, `node_modules` | Generated | `pnpm install`, then `expo run:ios` |
| Earlier conversations | None | Their findings are in the files below |
| Secrets | None exist yet | Later: ignored `.env` files, never Git |

## 5. Reading order

1. `CLAUDE.md`: rules, workflow, standards
2. `HANDOVER.md`: this file
3. `PROJECT_STATUS.md`: decisions D1 to D38 and risks
4. `replica/architecture.md`: stack, code layout, sync, calculations, build order
5. `replica/design/README.md`: design idea, colour, type, answers to the open questions
6. `replica/design/screens.md` and `components.md`: what each screen and component does in every state
7. `replica/behaviour-rules.md`: exact calculations and limits
8. `replica/features.csv` and `replica/build-plan.csv`: features and their milestones
9. `replica/recon.md`: flows F01 to F39 and screen details
10. `replica/schema.sql` when working on data; `replica/design/surfaces.md` for M6 and M10

## 6. What Stage 3 made

| part | where |
| --- | --- |
| Tokens, the only source of colours, sizes and motion | `replica/design/tokens.json`, then `pnpm generate` |
| Theme, text, touch, icons | `packages/design/src/theme`, `ui` |
| All 26 component types and six of our own | `packages/design/src/components`, `charts` |
| Pure rules: set table layouts, keypad typing, strip, chart scales | `packages/design/src/logic`, tested |
| Drawings from data: body diagram, exercise figures | `packages/design/src/art` |
| Constants for Swift and Kotlin | `packages/design/native` |
| Gallery with 13 pages | `apps/mobile/gallery` |

The idea in one line: **pencil and ink.** Planned sets are light and outlined, done sets are bold and solid. The *strip* shows a workout as bars, one per set. The *dock* at the bottom holds Log, rest and Finish.

**Seen on the iPhone 17 simulator:** every gallery page in light, dark and large text, the main ones right to left. Logging by dock and by keypad works there with sample data.

**Not tested:** Android, iPad, a real phone, VoiceOver by ear, the Kotlin constants in a compiler.

## 7. What Stage 4 must do

Stage 4 covers M0 to M9 in the order of `architecture.md`, "Build order"; the server side of M4, M7 and M9 is finished in Stage 5. M10 needs the watchOS simulator.

**Start with M0, then M1. Do not begin another milestone before the "Done when" line of the current one is met.**

M0 in detail:

1. Install Java and the Android command-line tools. Ask the owner before accepting Google's licence. Run the gallery once on Android and fix what differs.
2. `packages/core`: volume, one-rep max, records, streaks, units, "later sets follow". Every example in `behaviour-rules.md` becomes a test.
3. Local database with migrations and an outbox table.
4. App shell: S01 and empty S05, S10, S11, S44, with the real tab bar. Move the gallery behind a development-only route.
5. Checks on every push with GitHub Actions.
6. Three small proofs: a watch target that builds, a Live Activity button with the app closed, an Android alarm with the screen off. If one fails, choose a fallback and record it.

M1 is the core loop end to end: start, add, log, kill the app, carry on, finish, see it in the history. The kill test must lose nothing in 100 runs, and ticking must stay under 100 ms.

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
| look at the reference screenshot | follow `replica/design/screens.md`; ours is a different design on purpose |

## 9. Things the design leaves to the code

- Sound, vibration, saving, scrolling the edited row into view, moving screen reader focus to the keypad and back, spoken rest time, value limits, hardware keyboard, Undo, timing of banners. The rules are in `components.md`.
- Pieces marked "part" in `components.md`.
- `useReducedMotion` reads the setting when the app starts. Listen for changes.
- Front view of the exercise figure, for sideways movements. 420 exercises need poses, names and texts; start this content next to M1.
- `apps/mobile/app.json` has a placeholder name and bundle ID. Fine for simulators. They must be final before the first upload to a store.

## 10. Risks to keep in view

- **Losing a set** is the worst fault this app can have. Save first, then draw the tick.
- **A held upload.** Finish saves at once, but the outbox row waits for S23, the background, or 10 minutes. Test the app being killed in between.
- **Dumbbell weights.** `load_entry` changes volume. One function in `packages/core`, nowhere else.
- **Do not copy the look or the words** of the original. "hevy" stays out of code and user-facing text.
- **Expo SDK 59** is expected in January 2027. Stay on 58 until M1 is done.
- **Public repository name** contains a registered trademark. The owner may rename it at any time. If the address changes, update the remote and these documents.
- **Trainer and injury rules** need review by a qualified person before release.
- **Legal reading.** The notes on terms in `recon.md` and `architecture.md` are not legal advice.

When finished, or when the chat gets long at the end of a milestone, follow "End of every stage" in `CLAUDE.md`. Rewrite this file for what comes next and keep section 3 up to date.

## 11. Prompt for the next chat

```text
/replica-build

Start Stage 4: Build for this project. Stage 1 (recon), Stage 2 (architecture) and Stage 3 (design) are finished and pushed.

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
5. replica/design/README.md, components.md and screens.md (how everything looks and behaves)
6. replica/behaviour-rules.md (exact calculations and limits)
7. replica/features.csv and replica/build-plan.csv (features and milestones)
8. replica/recon.md (flows and screen details)
9. replica/schema.sql and replica/design/surfaces.md when you reach data and system surfaces

The repository is the source of truth. Do not rely on any earlier conversation, and do not ask me to rebuild context.

The goal is a comprehensive, fully functional, mobile-first alternative to the Hevy mobile app, with high functional parity and its own identity. Be thorough; do not build a superficial MVP.

In this stage:
- Follow the replica-build skill, adapted to a mobile app as HANDOVER.md section 8 explains.
- Build in the milestone order of architecture.md: M0 Foundations first, then M1, the thin slice of the core loop, then M2 and onwards. Finish each milestone's "Done when" line before starting the next.
- Use the components and tokens from packages/design and follow replica/design/screens.md. Build a missing component in the gallery first.
- Logging must work with no network and survive the app being killed. Test that with every change to the logger.
- Keep all calculations in packages/core, with every example from behaviour-rules.md as a test.
- Give every screen its empty, loading, error and offline states, screen reader labels and large text. Look at it on the iPhone simulator in light, dark and large text and fix what is wrong. Never run an Android emulator at the same time; this Mac has 8 GB of memory.
- Update the clone column in replica/features.csv in the same commit as the feature, and keep replica/build-log.md. Mark a feature "yes" only when it works end to end.
- Commit in small steps, one screen or feature each, with pnpm check passing, and push regularly.
- Record significant decisions and trade-offs in PROJECT_STATUS.md.

You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities. Ask me before spending money, creating accounts with outside services or accepting legal terms, including the Android SDK licence.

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
