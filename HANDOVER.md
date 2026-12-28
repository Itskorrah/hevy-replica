# Handover: Stage 3 next

Written 2026-12-28, at the end of Stage 2. This file assumes the reader knows nothing about the project. Everything needed is in this repository.

## 1. Summary

- **Goal:** a comprehensive, mobile-first alternative to the Hevy workout tracker, with its own name, design and content.
- **Done:** Stage 1, research. Stage 2, architecture and database schema. Both checked and pushed.
- **Next:** Stage 3, `/replica-design`: design tokens, component specifications, first shared components.
- **Not decided yet:** product name, brand, prices and free limits. There is no app code.
- **Repository:** https://github.com/Itskorrah/hevy-replica, branch `main`, public.

## 2. Steps for the owner

1. Open a new Claude chat in the folder `~/dev/hevy-replica`.
2. Paste the whole prompt from section 11.
3. Optional: copy the 24 reference screenshots from the Windows computer into `replica/screens/`. They help in Stage 3 but are not required. Git ignores them, and they must stay out of it.

Nothing has to be bought or signed up for in Stage 3.

## 3. The Mac

Set up and checked on 2026-12-28.

| item | state |
| --- | --- |
| Working copy | `~/dev/hevy-replica` |
| macOS, chip, memory | 26.5, Apple M2, 8 GB |
| Xcode | 26.6, simulators for iOS 26.2 and 26.5 |
| Node, pnpm, Git, GitHub CLI, CocoaPods | installed |
| Python | `python3`, 3.9.6 |
| PostgreSQL | 17.12 for the schema tests, in `/opt/homebrew/opt/postgresql@17`. Version 14 also runs on this Mac for other work; leave it alone |
| All 11 replica skills | installed in `~/.claude/skills/` |
| Push to GitHub | works |
| Missing until Stage 4 | Java, Android SDK, watchOS simulator, Supabase tools |

**Memory is the tight limit.** Never run the iPhone simulator and an Android emulator at the same time.

On a fresh clone, set the commit identity before the first commit. The repository is public, and a default Git setup could publish the owner's private email address.

```bash
git config user.name "Itskorrah"
git config user.email "213258880+Itskorrah@users.noreply.github.com"
```

Checks that should pass:

```bash
gh auth status
git push --dry-run origin main
python3 ~/.claude/skills/replica-diff/parity.py replica/features.csv
sh replica/schema-test/run.sh
```

Expected: signed in as Itskorrah; no push error; parity 0.0 with 226 features counted and 84 must-haves open; 73 checks passed plus one for two writers at once.

If GitHub drops the connection, try again. It happened once in Stage 2 and worked on the next attempt.

## 4. What is not in the repository

| item | effect | what to do |
| --- | --- | --- |
| 24 reference screenshots | Helpful in Stages 3 and 7, not required | See section 2, or use the links in `replica/screens/README.md` |
| The replica skills | Every stage needs them | Installed on this Mac. Do not commit them here |
| Earlier conversations | None | Their findings are in the files below |
| Secrets | None exist yet | Later: ignored `.env` files, never Git |

## 5. Reading order

1. `CLAUDE.md`: rules, workflow, standards
2. `HANDOVER.md`: this file
3. `PROJECT_STATUS.md`: decisions D1 to D26 and risks
4. `replica/recon.md`: screens, flows, components
5. `replica/architecture.md`: stack, system surfaces, limits, build order
6. `replica/screens/README.md`: layouts of the original
7. `replica/behaviour-rules.md`: exact calculations and limits
8. `replica/features.csv` and `replica/build-plan.csv`: features and milestones
9. `replica/schema.sql`: only when a field or limit matters

## 6. What Stage 2 decided

The full reasoning is in `replica/architecture.md`. This is the short version.

- **App:** Expo and React Native for iPhone and Android. Swift for the Live Activity, widgets and Apple Watch. Kotlin for the Android workout service and Wear OS.
- **Data:** a local SQLite database serves every screen about your own training. A small sync of our own copies whole workouts and routines to Supabase.
- **Privacy:** closed base tables, filtered views, social off at first and then private by default.
- **Money:** store billing through RevenueCat.
- **Size:** 57 tables, 34 routes, 12 milestones. M1 is a thin slice of the core loop. After M5 it is a complete tracker for one person.

**Tested:** the schema on PostgreSQL 17.12, and the one-rep max formulas against the documented table.
**Not tested:** a real Supabase project, any app code, any native surface.

## 7. What matters for design

| fact | effect on the design |
| --- | --- |
| Five surfaces share one look: React Native, SwiftUI, Kotlin, web, share images | `tokens.json` is the only source. A generator makes a typed theme, CSS and Tailwind, and constants for Swift and Kotlin |
| React Native uses its own StyleSheet | The Tailwind mapping is for the web pages only |
| A tick must respond in under 100 ms | Row feedback must be cheap to draw: colour and one small movement |
| On a locked iPhone, Live Activity buttons wait until the phone is unlocked | Show clearly what works; the rest time must be readable without touching |
| A Live Activity carries 4 KB and lasts 8 hours | Show the next set, not the whole workout |
| Android live notifications allow no custom layout | Design with title, text, progress and up to three actions |
| No account is needed to start | The first screen leads to a first workout, not to a form |
| Social is off at first | Home must be useful with no friends |
| Every exercise has a muscle diagram and two line drawings | Define one drawing style that can be made 840 times |
| Eight exercise types plus a custom metric change the columns | The set row needs a layout for each |
| Volume is shown without body weight to others | Two labels are needed, so nobody thinks a number is wrong |
| Text may be 30% longer in other languages, or run right to left | Use start and end, never left and right |

## 8. What Stage 3 must produce

- `replica/design/tokens.json`, from the skill's template: colour roles, type, spacing, radius, shadow, motion, for light and dark
- `replica/design/tokens.css` and the Tailwind mapping, for the web pages
- `replica/design/components.md`: all 26 component types with every state
- `replica/design/screens.md`: a layout for each screen S01 to S59 with its states. Our addition, because this app has far more screens than components
- `packages/design`: the generator, the typed theme and the shared components, with a gallery in a minimal Expo app at `apps/mobile`. This starts the workspace that milestone M0 completes
- A contrast report with no AA failures, for light and for dark: `python3 ~/.claude/skills/replica-design/contrast.py replica/design/tokens.json`

Use the newest stable Expo version. On 2026-12-28 that was SDK 58, with 59 expected in early January 2027.

## 9. Questions Stage 3 must settle

1. **Character.** What makes this look like its own product while staying as fast and quiet as a logger must be?
2. **The set row.** One layout per exercise type, with optional RPE. What happens at the largest text sizes, when a table no longer fits?
3. **Speed of logging.** The number to beat is 5 taps plus 1 per set for repeating a routine. Which taps can go?
4. **The keypad.** Plate steps, copying the last value, moving to the next field, RPE, the plate calculator.
5. **Rest.** How the rest bar, the minimised workout and the tab bar share the bottom of the screen.
6. **First run.** From opening the app to the first ticked set without an account, and when to offer one.
7. **Home without friends.**
8. **One or two dumbbells.** How the app shows which weight is meant.
9. **Drawings.** The style and size of the body diagram and exercise drawings, and how they are made.
10. **Unticked sets, record banner, conflicts and sync state.** Quiet, clear patterns.
11. **Charts.** One family for line, bar, radar and calendar that also works for colour-blind people.
12. **Tablet and foldable phones.** At least how the main screens use the space.

## 10. Risks to keep in view

- **Do not copy the look.** The original's signature blue, layout and wording must not come back by habit. Its screens show what to include, not how it should look.
- **Exercise content.** 420 exercises need names, texts and drawings. Stage 3 sets the style; the work starts next to milestone M1.
- **Contrast in the gym.** Sweat, glare and arm's length. Prefer large numbers and strong contrast.
- **Public repository name.** It contains a registered trademark. The owner may rename it at any time. If the address changes, update the remote and these documents.
- **Trainer and injury rules** need review by a qualified person before release.
- **Legal reading.** The notes on terms in `recon.md` and `architecture.md` are not legal advice.

When finished, follow "End of every stage" in `CLAUDE.md`. Rewrite this file for Stage 4 and keep section 3 up to date.

## 11. Prompt for the next chat

```text
/replica-design

Complete Stage 3: Design for this project. Stage 1 (recon) and Stage 2 (architecture) are finished and pushed.

Repository: https://github.com/Itskorrah/hevy-replica (branch main, public)
Working copy on this Mac: ~/dev/hevy-replica

Start here:
- Work in ~/dev/hevy-replica. If it is missing, clone the repository to that path. Do not put it in iCloud Drive or OneDrive.
- Pull the latest main, run git status and git log --oneline -5, and confirm that main matches origin/main.
- Confirm that the commit address is the GitHub no-reply address given in HANDOVER.md, and that you can push.
- If something needs my password or a browser sign-in, tell me the exact step and wait.

Then read these files in full:
1. CLAUDE.md (vision, rules, workflow, standards)
2. HANDOVER.md (current state and what this stage must settle)
3. PROJECT_STATUS.md (decisions, risks, next steps)
4. replica/recon.md (screens, flows, components)
5. replica/architecture.md (stack, system surfaces, limits, build order)
6. replica/screens/README.md (layout notes)
7. replica/behaviour-rules.md (what the logger must show and do)
8. replica/features.csv and replica/build-plan.csv (features and milestones)

The repository is the source of truth. Do not rely on any earlier conversation, and do not ask me to rebuild context.

The goal is a comprehensive, fully functional, mobile-first alternative to the Hevy mobile app, with high functional parity and its own identity. You have creative freedom over the design. Be thorough; do not design a superficial MVP. Make it look and feel like its own product, not a recoloured copy.

In this stage:
- Follow the replica-design skill and produce every deliverable it asks for, adapted to a mobile app as HANDOVER.md explains: replica/design/tokens.json, tokens.css, the Tailwind mapping, components.md, the shared components in code with a gallery screen, and a contrast report with zero AA failures in light and dark.
- Settle every question listed in HANDOVER.md under "Questions Stage 3 must settle".
- Specify all 26 component types from recon.md with every state, screen reader behaviour, large text, 44-point touch targets and reduced motion. Give the set row, the numeric keypad and the rest bar the most care.
- Design the core loop first (S11, S13, S16, S23, S24), then give every other screen, S01 to S59, a layout with its empty, loading, error and offline states.
- Include the Live Activity, the Android workout notification, widgets and the watch, within the limits in architecture.md.
- Run the component gallery on the iPhone simulator, look at it in light, dark and large text, and fix what is wrong. Never run an Android emulator at the same time; this Mac has 8 GB of memory.
- Use an openly licensed icon set and font, and record their licences. Use a neutral placeholder for the brand colour; the final identity comes in Stage 9.
- Record significant decisions and trade-offs in PROJECT_STATUS.md.

You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities. Ask me before spending money, creating accounts with outside services or accepting legal terms.

Do not commit secrets, credentials or personal data. Do not use a Hevy account, the Hevy API, or any of its code, assets, text or branding. Keep to the limits in CLAUDE.md.

Do not build app screens, data storage or a backend. Stage 4 is /replica-build and happens in a separate chat.

At the end, follow the mandatory handover in CLAUDE.md:
1. Verify that all required deliverables are complete.
2. Update PROJECT_STATUS.md, HANDOVER.md and any other affected documentation.
3. Commit and push all relevant changes to GitHub.
4. Verify that the push succeeded by comparing the local and remote commit hashes.
5. Report what was accomplished, any outstanding issues and the commit reference.
6. Give me the exact, complete, copy-and-paste-ready prompt for the next chat, starting with /replica-build, and save the same prompt in HANDOVER.md.
7. Make sure that prompt tells the next session to read the project documentation, continue from the current state and follow these same handover requirements.
8. Stop and wait for me to start the next stage.

If the stage cannot be completed, explain the blocker and give me the exact prompt to continue it instead of marking it complete.
```
