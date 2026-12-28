# Handover: Stage 1 to Stage 2

Written 2026-12-28. Everything needed is in this repository.

## Where things stand

Stage 1 (recon) is complete. Stage 2 (`/replica-architect`) is next. There is no code, no stack choice and no product name.

- Repository: https://github.com/Itskorrah/hevy-replica, branch `main`, public
- Local folder: the one this Claude project opens. It sits inside OneDrive (see risks in `PROJECT_STATUS.md`).

## Read these

1. `CLAUDE.md`: rules and workflow
2. `PROJECT_STATUS.md`: decisions, risks
3. `replica/recon.md`: the main input. Conflicts and open questions are at the end.
4. `replica/features.csv`: what to plan for, by priority
5. `replica/behaviour-rules.md`: needed for the schema and calculation module
6. `replica/screens/README.md`: layouts; matters more in Stage 3

## What Stage 2 must produce

- `replica/architecture.md`, following the skill's template
- `replica/schema.sql`: tables, indexes, constraints, delete rules, access rules
- Routes or sync operations for each flow F01 to F39, or a note that a flow needs none
- Build order in milestones that list screens, tables and routes

## Questions Stage 2 must settle

1. **Offline and sync.** The skill's template assumes an online app. This product must log a full workout with no signal. Choose a local database and a sync method, client-made IDs, conflict rules, and how an unfinished workout survives a crash. Decide this before the schema.
2. **Mobile framework.** The skill's default is Expo (React Native). Check it against Live Activities, widgets, Apple Watch, Wear OS, background rest alerts and health data. Say what needs native Swift or Kotlin, and how it is built and tested without a Mac.
3. **In-app purchases.** The skill's default is Stripe. Digital subscriptions sold inside mobile apps generally go through Apple's and Google's own billing. Check current store rules, then pick a design with one source of truth for access.
4. **Derived data.** Where records, volume and statistics are calculated, and how they rebuild after an edit, an import or a settings change.
5. **Body weight and old workouts.** Proposal: store the body weight used with each workout.
6. **Units.** Proposal: store metric plus the number and unit the user typed.
7. **One-rep max formula.** Match the original's percentage table or use a published formula.
8. **Exercise data.** Source, licence and storage for names, muscle mapping, instructions and media.
9. **Privacy.** How private profiles, private workouts, blocks and shared links are enforced in the database. Decide the default visibility.
10. **Trainer.** Run it on the device or the server; rules only, no AI needed for parity.
11. **Import.** A mapping layer for several trackers' CSV files, with duplicate detection.
12. **Accounts.** Whether to allow logging before sign-up.
13. **Cost.** Expected monthly cost at 0, 1,000 and 10,000 users, media included.

Also check `recon.md`, "Open questions". Decide each one that affects the design and record it in `PROJECT_STATUS.md`.

## Practical notes

- Windows 11. Git and GitHub CLI work; the CLI is signed in as Itskorrah.
- Python runs as `py`; `python` is only a Microsoft Store shortcut.
- Node.js, Java and the Android SDK are not installed. Stage 2 does not need them.
- `replica/screens/` holds 24 reference captures on this computer only. They are ignored by Git. If they are missing, use the links in its README.
- In a fresh clone, set the no-reply commit address before committing: `git config user.email 213258880+Itskorrah@users.noreply.github.com`

## Prompt for the next chat

```text
/replica-architect

Complete Stage 2: Architecture for this project. Stage 1 (recon) is finished and pushed.

Project folder: the current folder, whose Git remote is the repository below
Repository: https://github.com/Itskorrah/hevy-replica (branch main, public)

Before doing anything else, confirm that the folder and remote match, pull the latest main, and read these files in full:
1. CLAUDE.md (vision, rules, workflow, standards)
2. HANDOVER.md (current state and the questions this stage must settle)
3. PROJECT_STATUS.md (decisions, risks, next steps)
4. replica/recon.md (screens, flows, components, data model, open questions)
5. replica/features.csv (feature matrix)
6. replica/behaviour-rules.md (calculations, limits, edge cases)
7. replica/screens/README.md (layout notes)

The repository is the source of truth. Do not rely on any earlier conversation, and do not ask me to rebuild context.

The goal is a comprehensive, fully functional, mobile-first alternative to the Hevy mobile app, with high functional parity and its own identity. You have creative freedom over the stack and all technical decisions. Be thorough; do not plan a superficial MVP.

In this stage:
- Follow the replica-architect skill and produce every deliverable it asks for: replica/architecture.md and replica/schema.sql.
- Settle every question listed in HANDOVER.md under "Questions Stage 2 must settle". Decide offline logging and sync before the schema.
- Check current official documentation for the framework, store billing rules, background alerts, Live Activities, widgets, watch apps and health data. Give sources, and separate verified facts from assumptions.
- Cover all flows F01 to F39 and every must-have and should-have in features.csv, and say where each could-have fits.
- Include access rules for every table, account and data deletion, a testing strategy, estimated running costs, and a build order in milestones that list screens, tables and routes. Start with one thin working slice of the core loop.
- Check that schema.sql runs without errors on a real PostgreSQL engine if you can do so locally. If you cannot, say so plainly.
- Record significant decisions and trade-offs in PROJECT_STATUS.md.

You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities. Ask me before spending money, creating accounts with outside services or accepting legal terms.

Do not commit secrets, credentials or personal data. Do not use a Hevy account, the Hevy API, or any of its code, assets, text or branding. Keep to the limits in CLAUDE.md.

Do not start design or implementation. Stage 3 is /replica-design and happens in a separate chat.

At the end, follow the mandatory handover in CLAUDE.md:
1. Verify that all required deliverables are complete.
2. Update PROJECT_STATUS.md, HANDOVER.md and any other affected documentation.
3. Commit and push all relevant changes to GitHub.
4. Verify that the push succeeded by comparing the local and remote commit hashes.
5. Report what was accomplished, any outstanding issues and the commit reference.
6. Give me the exact, complete, copy-and-paste-ready prompt for the next chat, starting with /replica-design, and save the same prompt in HANDOVER.md.
7. Make sure that prompt tells the next session to read the project documentation, continue from the current state and follow these same handover requirements.
8. Stop and wait for me to start the next stage.

If the stage cannot be completed, explain the blocker and give me the exact prompt to continue it instead of marking it complete.
```
