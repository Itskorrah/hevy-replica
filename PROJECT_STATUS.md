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

## Blockers

None for Stage 2.

## Risks and items for later

| item | matters from | who |
| --- | --- | --- |
| The project sits in OneDrive. Syncing `node_modules` is slow and can lock files. Move the clone to a folder such as `C:\dev` before installing packages. | Stage 4 | Claude proposes, owner agrees |
| Node.js, Java and the Android SDK are not installed. | Stage 4 | Claude |
| No Mac. iPhone builds, widgets, Live Activities and the watch app need a cloud build service and a paid Apple Developer account. | Stages 2, 4 | owner for the account |
| Exercise media and text for several hundred exercises must be original or licensed. | Stages 2 to 4 | both |
| Trainer and injury rules need review by a qualified person. | before Trainer ships | owner |
| The public repository name contains a trademark. Consider renaming it or making it private. | any time, at latest Stage 9 | owner |
| The terms reading in `recon.md` is not legal advice. | before launch | owner |
| Nothing was checked in the running app. Items tagged O or A may be wrong. | Stages 2 to 4 | Claude |

## Next steps

1. Owner opens a new chat and pastes the prompt from `HANDOVER.md`.
2. Stage 2 resolves the questions listed there.
