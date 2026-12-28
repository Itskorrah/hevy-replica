# Project instructions

## Vision

Build a comprehensive, fully functional, mobile-first alternative to Hevy, the workout tracker. Aim for high functional parity with the **mobile app**, not its website or web app. The result is an independent product with its own identity and room for improvement.

**The app should feel like the original to use.** The owner decided on 2026-12-29 (D46): match its structure, set rows and steps; keep our own colours, icons and wording. When a layout is unclear, follow the notes in `replica/screens/README.md` and `replica/recon.md` rather than inventing something new.

The owner has given Claude creative freedom over name, branding, stack and technical decisions.

## Start of every session

Read, in this order:

1. This file
2. `HANDOVER.md`
3. `PROJECT_STATUS.md`
4. The outputs of earlier stages listed in `HANDOVER.md`

The main development computer is a Mac. On a new computer, first follow "Set up the Mac" in `HANDOVER.md`.

Then run `git status` and `git log --oneline -5`, and confirm the branch matches `origin/main`. The repository is the source of truth. Never rely on an earlier conversation.

## Workflow

Eleven stages, one Claude chat each, in this order. **Never start the next stage on your own.**

| # | skill | main output |
| --- | --- | --- |
| 1 | `/replica-recon` | `replica/recon.md`, `replica/features.csv` |
| 2 | `/replica-architect` | `replica/architecture.md`, `replica/schema.sql` |
| 3 | `/replica-design` | `replica/design/` |
| 4 | `/replica-build` | the app, `replica/build-log.md` |
| 5 | `/replica-backend` | auth, data, payments, integrations |
| 6 | `/replica-test` | `replica/test-plan.md`, `replica/bugs.md` |
| 7 | `/replica-diff` | parity score |
| 8 | `/replica-entrepreneur` | user complaints and opportunities |
| 9 | `/replica-brand` | name, identity, rebrand sweep |
| 10 | `/replica-launch` | landing page, pricing, store listings |
| 11 | `/replica-deploy` | live product |

Follow each skill's own instructions and produce every deliverable it names.

## End of every stage (mandatory)

1. Verify that all required deliverables are complete.
2. Update `PROJECT_STATUS.md`, `HANDOVER.md`, and `README.md` or this file if they changed.
3. Commit and push all relevant changes.
4. Verify the push: `git rev-parse HEAD` must equal the hash from `git ls-remote origin main`.
5. Report what was done, what is outstanding, and the commit reference.
6. Give the owner the exact, complete, copy-paste prompt for the next chat, starting with the `/replica-...` command. Save the same prompt in `HANDOVER.md`.
7. That prompt must tell the next session to read these documents, continue from the current state and follow these same handover steps.
8. Stop and wait.

The owner must never have to rebuild context, write extra instructions or move files. If a stage cannot be finished, explain the blocker and give a prompt that continues it. Do not mark it complete.

## What the owner has authorised

"You are authorised to work autonomously, install necessary development dependencies, create and modify project files, run tests, commit changes and push to GitHub without requesting approval for routine development activities."

This does not cover spending money, creating accounts with outside services, accepting legal terms, publishing to app stores or deploying publicly. Ask first for those.

## Limits that always apply

- **No secrets, credentials or personal data in the repository. It is public.** Keep secrets in ignored `.env` files and commit only `.env.example`. Do not commit the owner's email address; the local Git identity uses GitHub's no-reply address.
- **Public sources only.** Do not use anyone's Hevy account, decompile the app, inspect its network traffic or call its private endpoints.
- **Do not use the Hevy API** for import or sync. Their developer terms forbid it for a replacement tracker. Import only files that users exported themselves.
- **Do not copy** their code, images, animations, sounds, exercise text, programs, wording or brand.
- **Keep "hevy" out of** package names, bundle IDs, code identifiers and user-facing text. Allowed only in research documents, in the README's independence note, and where an import screen must name the file's source.
- **Never commit files from `replica/screens/`** other than its README. Never ship them.
- Do not use images from `free-exercise-db`. Their origin is unknown.

## Working standards

- Be thorough. Do not rush to a superficial MVP.
- Separate verified findings from assumptions. Use the V, O, S, A tags from `replica/recon.md`.
- Decide independently. Record significant trade-offs in `PROJECT_STATUS.md` under Decisions.
- Solve technical problems yourself where possible.
- Prioritise maintainability, usability, performance and production quality.

### Code (from Stage 4)

- Strict TypeScript if the stack uses it. No unexplained `any` or disabled lint rules.
- Volume, one-rep max, records, streaks and unit conversion live in one shared, pure, tested module. No screen does its own version.
- Logging must work with no network and survive the app being killed. Test this with every change to the logger.
- Build every screen with its empty, loading, error and offline states.
- Every database table has access rules, and each rule has a test. Block and report must exist before any social feature ships.
- Support screen readers, large text, 44-point touch targets and reduced motion from the start.
- Keep user-facing text in translation files from the first screen.
- Follow `replica/architecture.md`. Change a decision there and in `PROJECT_STATUS.md` before changing the code.
- After any change to `replica/schema.sql`, `sh replica/schema-test/run.sh` must pass. Add a check for every new access rule.
- `pnpm check` (lint, types, tests, generated tokens) must pass before each commit. Make one commit per screen or feature.
- Follow `replica/design/`. Use components and tokens from `@log/design`; never raw colours, font names or sizes in a screen. A new component is built in the gallery first and gets its block in `components.md`.
- Look at every screen on the simulator in light, dark and large text before calling it done.
- Update the `clone` column in `replica/features.csv` in the same commit as the feature.

### Tracking files

- `replica/features.csv`: `clone` is `yes`, `partial`, `no` or `skip`. `skip` needs a reason in notes. Mark `yes` only when it works end to end, all states included.
- `replica/build-plan.csv` gives each feature its milestone (M0 to M11).
- Screen and flow IDs (S01, F01) are permanent. Add new ones at the end; never renumber.
- Score parity with: `python3 ~/.claude/skills/replica-diff/parity.py replica/features.csv` (on Windows, `py` instead of `python3`)

### Commits

Short imperative subject, for example `Add rest timer to active workout`. Commit on `main` unless a stage needs a branch. Never force-push.
