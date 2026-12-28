# Strength training tracker (working title)

A mobile-first app for planning, logging and understanding strength training. It aims to match the feature depth of today's leading workout trackers, with its own name, design, content and improvements.

**Status:** research, architecture, design and the app's foundations are finished; the workout logger is being built. You cannot log a workout yet. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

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
| [replica/design/](replica/design/README.md) | design guide, tokens, components, screens |
| [packages/design](packages/design) | theme, shared components, drawings |
| [apps/mobile](apps/mobile) | the Expo app |
| [packages/core](packages/core) | volume, records, streaks, units: every calculation |
| [replica/build-plan.csv](replica/build-plan.csv) | milestone of every feature |

## Setup

You need Node 24, pnpm 11, and for the iPhone app a Mac with Xcode 26 and CocoaPods.

```
git clone https://github.com/Itskorrah/hevy-replica.git
cd hevy-replica
pnpm install
pnpm check
```

`pnpm check` runs types, lint, tests and the token check side by side.

To see the gallery on the iPhone simulator (the first build takes several minutes):

```
cd apps/mobile
LANG=en_US.UTF-8 npx expo run:ios
```

After changing `replica/design/tokens.json`, run `pnpm generate`.

To check the database schema on a throwaway server, install PostgreSQL 17 (`brew install postgresql@17`) and run:

```
sh replica/schema-test/run.sh
```

## Third-party material

Sofia Sans is used under the SIL Open Font License 1.1, Phosphor Icons under the MIT License. Both licence texts are in `packages/design/assets`. All drawings are our own.

## Independence

This project is not affiliated with, endorsed by or connected to Hevy or Hevy Studios. "Hevy" is their trademark and appears here only to identify the app that was studied. The research used public pages only. No source code, artwork, text, sounds or other assets from that app are included, and none will be.
