# Build log

One line per screen or piece of the foundation. Stage 4, `/replica-build`.

| ID | date | state | missing, and what was harder than expected |
| --- | --- | --- | --- |
| core | 2026-12-29 | partial | Volume, one-rep max, records, streaks, units, muscles, previous values and "later sets follow" are done. Trainer progression, plates, warm-up sets and the session commands come with their milestones. |
| database | 2026-12-29 | done | Schema version 1, forward-only migrations with a backup first, outbox. |
| S01 | 2026-12-29 | partial | Launch and the "could not be opened" screen. No Contact link, because there is no support address yet. A copy is a database snapshot, not a readable export. |
| S05 | 2026-12-29 | partial | First-day empty state only. |
| S10 | 2026-12-29 | partial | Empty state and the way into Settings only. |
| S11 | 2026-12-29 | partial | Empty state only. |
| S44 | 2026-12-29 | partial | Licences, and the component gallery in development builds. |
| tab bar | 2026-12-29 | done | The running-workout bar above it comes with the logger. VoiceOver has no tab role, so tabs are buttons on iOS. |
| proof: watch target | 2026-12-29 | done | Builds and embeds in the app. Needed the watchOS 26.5 platform (3.96 GB). Not yet run on a watch simulator. |
| proof: Live Activity | 2026-12-29 | done | With the app killed, the lock screen button relaunched it, wrote the command and showed "Logged". Harder than expected: the bundler had to be restarted after adding the plugin, and the first cold start took about 10 seconds. M6 must localise the two words and hide the button while it works. |
| proof: Android alarm | 2026-12-29 | not done | Postponed by the owner. Workout service, exact alarm and backup alarm are written and compile, but never ran. The first full build was stopped before it finished. |
| layouts | 2026-12-29 | done | Set rows, exercise card, rest bar, workout figures and Home tab follow the original (D46). In the gallery with sample data only. |
