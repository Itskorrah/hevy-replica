# Project status

Last updated: 2026-12-28, end of Stage 1.

## Stages

| # | stage | status | output |
| --- | --- | --- | --- |
| 1 | Recon | **complete** 2026-12-28 | `replica/recon.md`, `features.csv`, `behaviour-rules.md`, `screens/README.md` |
| 2 | Architect | **next** | |
| 3 | Design | not started | |
| 4 | Build | not started | |
| 5 | Backend | not started | |
| 6 | Test | not started | |
| 7 | Diff | not started | |
| 8 | Entrepreneur | not started | |
| 9 | Brand | not started | |
| 10 | Launch | not started | |
| 11 | Deploy | not started | |

**Parity score:** 0 of 100. No code exists.

## Stage 1 results

- 59 screens, 39 flows, 26 component types, 38 inferred entities
- 236 feature rows: 84 must, 86 should, 56 could, 10 skip
- 84 public sources listed with URLs
- Exact rules for volume, one-rep max, records, muscle sets, streaks and Trainer progression
- Size: XL, split into six slices in `replica/recon.md`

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

## Blockers

None for Stage 2.

## Risks and items for later

| item | matters from | who |
| --- | --- | --- |
| Keep the working copy out of iCloud Drive and OneDrive. Syncing `node_modules` is slow and can lock files. | Stage 2 | Claude |
| The Mac's tools and versions are unknown. Follow "Set up the Mac" in `HANDOVER.md`. Xcode is a very large download. | Stages 2, 4 | Claude; owner for Xcode |
| TestFlight and the App Store need a paid Apple Developer account. Simulator builds on the Mac do not. | before testing with others | owner |
| Exercise media and text for several hundred exercises must be original or licensed. | Stages 2 to 4 | both |
| Trainer and injury rules need review by a qualified person. | before Trainer ships | owner |
| The public repository name contains a trademark. Consider renaming it or making it private. | any time, at latest Stage 9 | owner |
| The terms reading in `recon.md` is not legal advice. | before launch | owner |
| Nothing was checked in the running app. Items tagged O or A may be wrong. | Stages 2 to 4 | Claude |

## Next steps

1. Owner installs the 11 replica skills on the Mac, opens a new chat there and pastes the prompt from `HANDOVER.md`, section 12.
2. Stage 2 resolves the questions listed there.
