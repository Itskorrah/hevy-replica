# Strength training tracker (working title)

A mobile-first app for planning, logging and understanding strength training. It aims to match the feature depth of today's leading workout trackers, with its own name, design, content and improvements.

**Status:** research and architecture finished, design next. There is no app to run yet. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## What is here

| path | contents |
| --- | --- |
| [CLAUDE.md](CLAUDE.md) | vision, standing instructions, workflow, development standards |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | stages, decisions, blockers, next steps |
| [HANDOVER.md](HANDOVER.md) | what the next session needs, with its prompt |
| [replica/recon.md](replica/recon.md) | screens, flows, components, data model, sources |
| [replica/features.csv](replica/features.csv) | feature matrix |
| [replica/behaviour-rules.md](replica/behaviour-rules.md) | calculations, limits, edge cases |
| [replica/screens/README.md](replica/screens/README.md) | layout notes |
| [replica/architecture.md](replica/architecture.md) | stack, sync, routes, privacy, costs, build order |
| [replica/schema.sql](replica/schema.sql) | server database |
| [replica/build-plan.csv](replica/build-plan.csv) | milestone of every feature |

## Setup

Today you need only Git, plus Python 3 for the parity score:

```
git clone https://github.com/Itskorrah/hevy-replica.git
```

To check the database schema on a throwaway server, install PostgreSQL 17 (`brew install postgresql@17`) and run:

```
sh replica/schema-test/run.sh
```

App setup instructions arrive with the first code.

## Independence

This project is not affiliated with, endorsed by or connected to Hevy or Hevy Studios. "Hevy" is their trademark and appears here only to identify the app that was studied. The research used public pages only. No source code, artwork, text, sounds or other assets from that app are included, and none will be.
