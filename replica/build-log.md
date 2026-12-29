# Build log

One line per screen or piece of the foundation. Stage 4, `/replica-build`.

| ID | date | state | missing, and what was harder than expected |
| --- | --- | --- | --- |
| database | 2026-12-29 | done | Schema version 1, forward-only migrations with a backup first, outbox. |
| S01 | 2026-12-29 | partial | Launch and the "could not be opened" screen. No Contact link, because there is no support address yet. A copy is a database snapshot, not a readable export. |
| proof: watch target | 2026-12-29 | done | Builds and embeds in the app. Needed the watchOS 26.5 platform (3.96 GB). Not yet run on a watch simulator. |
| proof: Live Activity | 2026-12-29 | done | With the app killed, the lock screen button relaunched it, wrote the command and showed "Logged". Harder than expected: the bundler had to be restarted after adding the plugin, and the first cold start took about 10 seconds. M6 must localise the two words and hide the button while it works. |
| proof: Android alarm | 2026-12-29 | not done | Postponed by the owner. Workout service, exact alarm and backup alarm are written and compile, but never ran. The first full build was stopped before it finished. |
| layouts | 2026-12-29 | done | Set rows, exercise card, rest bar, workout figures and Home tab follow the original (D46). In the gallery with sample data only. |
| core | 2026-12-29 | partial | Calculations, session commands, turning a session into a workout. Trainer progression, plates and warm-up sets come with their milestones. Harder than expected: a workout left running for over 24 hours, or a set emptied after its tick, was refused by the server. A random test now covers everything the keypad can produce. |
| exercises | 2026-12-29 | partial | 59 of about 420, with own texts and figures, for eight set types. None logs weight with time yet. Sideways movements need a front view of the figure. |
| S03 | 2026-12-29 | partial | Email, password, date of birth, the stop under 16, offline and address-in-use. Missing: username, Apple, Google, mail confirmation, legal texts (M4). |
| S04 | 2026-12-29 | partial | Email and password, wrong password, "Add the workouts on this phone?". Missing: forgotten password, username, Apple, Google (M4). |
| S05 | 2026-12-29 | partial | Own workouts, newest first, and the first-day state. No feed of others, likes or comments (M9). |
| S10 | 2026-12-29 | partial | Count, hours a week, exercises, backup row, history. Missing: Statistics, Measures, Calendar, profile picture and name. |
| S11 | 2026-12-29 | partial | Start an empty workout. Routines and folders are M2. |
| S13 | 2026-12-29 | partial | Sets, keypad, set types, notes, rest bar, records, pause, discard, 150-set limit, move and remove an exercise, supersets. Missing: undo after removing, "Still training?" after 12 hours, drag to reorder, the clock (S22), plates, warm-up calculator, rest alerts. |
| minimised bar | 2026-12-29 | done | Above the tabs and on every screen outside the workout. |
| S16 | 2026-12-29 | partial | Search, recent, many at once, as a superset. Missing: filters and own exercises (M3). |
| S19 | 2026-12-29 | partial | Summary with chart, records and best weight per rep count, history. "How to" has muscles only, no steps yet. |
| S23 | 2026-12-29 | partial | Name, description, question about unticked sets, discard. Missing: change of date and length, photos, visibility, "update routine". Survives a kill. |
| S24 | 2026-12-29 | partial | Workout count, records, offer to back up. Missing: sharing. |
| S25 | 2026-12-29 | partial | Full workout with records and muscles. Missing: edit, delete, copy, save as routine. |
| S44 | 2026-12-29 | partial | Account and backup, licences, and the gallery and proofs in development builds. The settings themselves are M4. |
| tab bar | 2026-12-29 | done | VoiceOver has no tab role, so tabs are buttons on iOS. The side rail for tablets (600 and wider) is missing; screens there use one column of at most 640. |
| wrong links | 2026-12-29 | done | Own page instead of the framework's. |
| sync | 2026-12-29 | partial | Workouts, exercise notes, settings and private profile, both ways, later edit wins. Tested with random phones against the real schema. Missing: a second try for refused items after an app update, sign-out and one database per account (M4). |
| M2 logger | 2026-12-29 | partial | Sheets, notes, plates, supersets, media, editing, settings and rest alerts are built. Kill test and tick timing repeated, see `lab/README.md`. Several states not looked at, Android alarm unproven: list in `HANDOVER.md` section 7. |
| exercises | 2026-12-29 | done | 508 with steps, mistakes and two drawings, for all nine set types. Replaces the line above. Expert review is open. |
| S11, S12, S14 | 2026-12-29 | partial | Train tab, editor and routine page are built. Only the empty tab and the editor were looked at. Explore is M8. |
| S16, S19, S20 | 2026-12-29 | partial | Filters, letter index, close matches, how to, own exercises. Seen in dark only; edit, delete and pictures of own exercises not tried by hand. |
