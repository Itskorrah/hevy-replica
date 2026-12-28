# Handover: continue on the Mac, Stage 2 next

Written 2026-12-28. This file assumes the reader knows nothing about the project. Everything needed is in this repository.

## 1. Summary

- **Goal:** a comprehensive, mobile-first alternative to the Hevy workout tracker, with its own name, design and content.
- **Done:** Stage 1 of 11, research. Checked and pushed.
- **Next:** Stage 2, `/replica-architect`: the stack, database, sync, routes and build order.
- **Not decided yet:** stack, product name, design. There is no code.
- **What changed:** work moves from a Windows computer to a Mac. The Mac can build iPhone and Apple Watch apps, which Windows cannot.
- **Repository:** https://github.com/Itskorrah/hevy-replica, branch `main`, public.

## 2. Steps for the owner

1. Install the replica skills on the Mac. Install **all 11 folders**, side by side, in `~/.claude/skills/`. Some skills run scripts from their neighbours' folders.
2. Quit and reopen Claude, so that it finds the skills.
3. Start a new chat in any local folder, for example a new folder called `dev` in your home folder. Avoid iCloud Drive and OneDrive.
4. Paste the whole prompt from section 12.
5. Claude may ask you to sign in to GitHub in the browser, or to install Apple's tools. Do those two yourself.

There are no project files to move by hand. Section 4 describes one optional folder.

## 3. Set up the Mac

For Claude. Check before installing. Nothing is known yet about this Mac's macOS version, chip, free space or installed tools.

### Check the tools

```bash
sw_vers; uname -m; df -h ~
git --version; gh --version; python3 --version; node --version
xcode-select -p; xcodebuild -version
```

| tool | needed from | if missing |
| --- | --- | --- |
| Git | now | `xcode-select --install`; the owner confirms a dialog |
| Homebrew | now, for the installs below | the owner runs the installer from https://brew.sh because it asks for the Mac password |
| GitHub CLI | now, to push | `brew install gh`, then the owner completes `gh auth login` |
| Python 3 | now, for the skill scripts | `brew install python` |
| PostgreSQL | Stage 2, to test the schema | `brew install postgresql@17`, or a container |
| Node.js, long-term support version | Stage 2 at the earliest, Stage 4 for certain | through Homebrew or a version manager |
| Xcode, full app | Stage 4 | App Store; a very large download, so the owner should start it early |
| Android Studio | Stage 4 | `brew install --cask android-studio` |

### Get the project

```bash
mkdir -p ~/dev && cd ~/dev
git clone https://github.com/Itskorrah/hevy-replica.git
cd hevy-replica
git config user.name "Itskorrah"
git config user.email "213258880+Itskorrah@users.noreply.github.com"
```

The last line matters. The repository is public, and a default Git setup could publish the owner's private email address.

### Check access and skills

```bash
gh auth status
git push --dry-run origin main
ls ~/.claude/skills | grep '^replica-'
python3 ~/.claude/skills/replica-diff/parity.py replica/features.csv
```

Expected results:

- Signed in to GitHub as Itskorrah, and the dry run reports no error.
- Eleven skills: architect, backend, brand, build, deploy, design, diff, entrepreneur, launch, recon, test.
- Parity 0.0 of 100, with 226 features counted and 84 must-haves open. That is correct: nothing is built yet.

If the skills live somewhere else, find them and use that path.

### Differences from the Windows computer

| topic | Windows | Mac |
| --- | --- | --- |
| Python command | `py` | `python3`, as the skills write it |
| iPhone, widget, Live Activity and Apple Watch builds | impossible locally | possible with Xcode and its simulators |
| Android | possible | possible with Android Studio |
| Line endings | handled by `.gitattributes` | same |
| File names | not case-sensitive | usually not case-sensitive either, but Linux build servers are, so match case exactly in imports |

### Using both computers

The Mac is now the main one. If the Windows copy is ever used again, pull before starting and push before stopping. Never work on both at once.

## 4. What is not in the repository

| item | effect | what to do |
| --- | --- | --- |
| 24 reference screenshots | Not needed for Stage 2. Helpful in Stage 3 and for layout comparison in Stage 7. | Optional. Copy `replica/screens/` from the Windows project folder into the same place on the Mac. Git ignores them, and they must stay out of it. Otherwise use the links in `replica/screens/README.md`. |
| The replica skills | Every stage needs them. | The owner installs them. Do not commit them here. |
| The Stage 1 conversation | None. | Its findings are in the files below. |
| Secrets | None exist yet. | When they do, keep them in ignored `.env` files and move them privately, never through Git. |

## 5. Reading order

1. `CLAUDE.md`: rules, workflow, standards
2. `HANDOVER.md`: this file
3. `PROJECT_STATUS.md`: decisions and risks
4. `replica/recon.md`: the main input for Stage 2
5. `replica/features.csv`: 236 features with priorities
6. `replica/behaviour-rules.md`: exact calculations and limits
7. `replica/screens/README.md`: layouts

## 6. What Stage 1 found

The full detail is in the files above. This is the short version.

**The product.** Hevy is a free workout tracker without ads, with a paid Pro plan at $2.99 a month, $23.99 a year or $74.99 once. It rests on logging, progress and a social feed. Its tabs are Home, Workout and Profile.

**The core loop.** Start a workout from a routine, see last time's numbers, tick off sets while the rest timer runs, save, and see progress. The estimate for repeating a routine is 5 taps plus 1 per set. That is the number to beat.

**Size.** 59 screens, 39 flows, 26 component types, 38 data entities. Features: 84 must, 86 should, 56 could, 10 skipped with reasons.

**Free limits in the original.** 4 routines, 7 custom exercises, 3 months of statistics, weight and waist measurements only. Ours are a business decision for later.

**Rules that shape the schema:**

- Eight exercise types decide which fields a set has.
- Volume depends on the type, and for some exercises on body weight that day.
- Personal records differ by exercise type and must be rebuilt after an edit or deletion.
- Previous values (history) and routine values (the plan) are separate things.
- A streak counts weeks with at least one workout. A backdated workout repairs it.
- Muscle sets count 1 for the primary muscle and 0.5 for each secondary one.

**Hard parts:**

1. Offline logging and sync without loss or duplicates
2. Lock screen, widgets, watch apps and background alerts, which need native code
3. The Trainer's program generation
4. Original or licensed content for several hundred exercises
5. Statistics that agree on every screen
6. Privacy, blocking and moderation for social features

**Confidence.** All findings come from public pages. Nobody used the live app. Tags in the research files show what is verified (V), seen in a screenshot (O), second-hand (S) or assumed (A).

## 7. Decisions already made

Do not reopen these without a new reason. Details are in `PROJECT_STATUS.md`.

- Public sources only, and no Hevy account.
- No Hevy API. Users import files they exported themselves.
- No copied code, media, text, programs or branding.
- "Hevy" stays out of code, package names, bundle IDs and product text.
- Keep the full feature map. Deliver it in six slices, the core logger first.
- Do not use images from `free-exercise-db`; their origin is unknown.
- The Mac is the main development computer.

## 8. What Stage 2 must produce

- `replica/architecture.md`, following the skill's template
- `replica/schema.sql`: tables, indexes, constraints, delete rules, access rules
- Routes or sync operations for each flow F01 to F39, or a note that a flow needs none
- Build order in milestones that list screens, tables and routes

## 9. Questions Stage 2 must settle

1. **Offline and sync.** The skill's template assumes an online app. This product must log a full workout with no signal. Choose a local database and a sync method, client-made IDs, conflict rules, and how an unfinished workout survives a crash. Decide this before the schema.
2. **Mobile framework.** The skill's default is Expo (React Native). Check it against Live Activities, widgets, Apple Watch, Wear OS, background rest alerts and health data. Say what needs native Swift or Kotlin, how it is built and tested on the Mac, and what needs a real phone or watch. With a Mac available, also weigh fully native apps fairly against Expo.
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

## 10. Risks to keep in view

- **Apple Developer account.** The simulators work without paying. TestFlight and the App Store need the paid membership. Ask the owner before anything that costs money.
- **Public repository name.** It contains a registered trademark. The owner may rename it or make it private at any time. If the address changes, update the remote and these documents.
- **Exercise content.** This is the largest gap that code cannot fill. Plan for it early.
- **Trainer and injury rules.** A qualified person should review them before release.
- **Legal reading.** The notes on terms in `recon.md` are not legal advice.

## 11. Finishing the stage

Follow "End of every stage" in `CLAUDE.md`. In short: check the deliverables, update the documents, commit, push, compare local and remote hashes, report, give the full prompt for `/replica-design`, save it here, and stop. Rewrite this file for Stage 3, and keep section 3 while it is still useful.

## 12. Prompt for the next chat

```text
/replica-architect

Complete Stage 2: Architecture for this project. Stage 1 (recon) is finished and pushed.

Repository: https://github.com/Itskorrah/hevy-replica (branch main, public)

This project was started on a Windows computer and now continues on this Mac. Nothing from the earlier conversation is available here; everything you need is in the repository.

Set up this Mac first:
- If the current folder is not already a clone of that repository, clone it to ~/dev/hevy-replica and work there. Do not put it in iCloud Drive or OneDrive. If it is already a clone, pull the latest main.
- Follow "Set up the Mac" in HANDOVER.md. Run its checks, set the no-reply commit address before the first commit, and confirm that you can push.
- Confirm that all 11 replica skills are installed. If any are missing, tell me which ones.
- If something needs my password or a browser sign-in, tell me the exact step and wait.

Then read these files in full:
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
- Plan for this Mac as the main development computer. Record its macOS version, chip and Xcode version, and say what can be built and tested locally on the iOS, watchOS and Android simulators and what needs a real device or a paid account.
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
