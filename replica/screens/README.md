# Layout notes

What the original's screens look like, in our own words, taken from public marketing images. Use it to understand structure and density. Design our own look in Stage 3.

The 24 captures behind these notes exist only on the owner's Windows computer, ignored by Git, because they show copyrighted UI. File names carry screen IDs from [recon.md](../recon.md). To see the originals, open the links below.

Marketing images may be cropped, idealised or older than the current version.

## Captures

| file prefix | screens | public source |
| --- | --- | --- |
| store-01 to store-04 | S05, S10, S11, S13, S16, S19, S35, S36 | https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350 |
| web-01 | S01, S03, S19, S49 | https://screensdesign.com/showcase/hevy-workout-tracker-gym-log |
| web-02, web-03 | S23, S24 | https://www.hevyapp.com/features/workout-log/ |
| web-04 to web-07, web-10 to web-14 | S12 to S14, S16, S17, S19, S25, S27 to S29, S45 | https://www.hevyapp.com/features/exercise-programming-options/ and https://www.hevyapp.com/features/gym-performance/ |
| web-08, web-09 | S25, S39 | https://www.hevyapp.com/features/workout-plan-generator/ and https://www.hevyapp.com/features/athlete-workouts/ |
| web-15 to web-20 | S34, S38, S40, S41, S45, S46 | https://www.hevyapp.com/features/workout-plan-generator/, https://www.hevyapp.com/features/user-profiles/ and https://www.hevyapp.com/features/workout-settings/ |

## Overall style

- Flat and quiet. White or near-black background, one strong blue for actions, thin dividers, few shadows.
- Dense lists with short rows. Numbers are large; their labels are small and grey.
- Recent iOS images show floating rounded controls and a floating tab bar.
- Round exercise thumbnails on a white disc.

## Core screens

**S11 Workout home.** Title with a small arrow for the switch to Trainer. A full-width button for an empty workout. A routines heading with a new-folder icon, then two half-width buttons for new routine and explore. Folders collapse and show a count. Each routine card has a name, one or two lines of exercise names, a menu, and a full-width start button.

**S12 Routine editor.** Cancel, title and save in the header. Name field first. Each exercise card has a thumbnail, name, menu, note and rest chips, then a table of set, weight and reps. Tapping the reps heading offers single reps or a range. An empty routine shows one icon, one line and an add button.

**S13 Active workout.** Header: minimise, clock, finish. Below: duration, volume and set count in one row, with a small body diagram. Exercise cards follow. Table columns: set, previous, weight, reps, optional RPE, tick. A finished row turns green across its full width. While resting, a bar at the bottom shows time left with minus 15, plus 15 and skip. Add exercise, settings and discard come after the last card.

**S16 Exercise library.** Search on top, two equal filter buttons for equipment and muscle, then a list with thumbnail, name and muscle. An add button confirms a multiple selection.

**S17 Set type sheet.** A bottom sheet with one row per type, a coloured letter in front and a help icon behind. Remove is last, in red.

**S19 Exercise detail.** Tabs under the title. The summary has a demonstration on top, then the name, muscles, a line graph with its latest value in large type, metric chips that scroll sideways, a records list with a medal, and the set-record table.

**S23 Save workout.** Title, three figures (duration, volume, sets), date and time, media tile, description, visibility, sync switches, routine settings, and a red discard at the bottom.

**S24 Post-save.** A short congratulation with the workout count, one large swipeable card, page dots, a background switch, a row of share targets, and done.

**S25 Workout detail.** Author, title, figures, media, muscle split as horizontal bars, then every exercise with its sets. Record medals sit next to the set.

## Progress screens

**S10 Profile.** Avatar with three counts, a weekly bar chart with a switch for duration, volume and reps, a two-by-two dashboard grid, then the workout history.

**S27 Statistics.** A strip of seven days above a front-and-back body diagram, then a plain list of reports with icons.

**S28 Sets per muscle.** Two pickers, a line graph with one colour per muscle, and a checklist of muscles with totals.

**S29 Muscle distribution.** A six-point radar with two overlaid shapes, then four figures with up or down change.

**S36 Measures.** Photo strip, line graph, metric chips, dated history.

## Social screens

**S05 Feed.** Post: avatar, name, time, title, a figure row, media, the first few exercises with a link to more, then like, comment and share.

**S34 Other profile.** Same as own profile, plus follow and compare. The menu opens as a bottom sheet.

**S35 Compare.** Two avatars facing each other, a period picker, then pairs of horizontal bars with the winner highlighted.

## Trainer screens

**S38 Trainer home.** A large next-workout card, the week as numbered dots, and entries for progress and program.

**S39 Onboarding.** One question per page, a progress bar, large option cards with radio buttons, one marked as recommended, a fixed continue button.

**S40 Next workout.** Body diagram with muscle names, estimated time, exercise rows with sets and rep range, and a small badge for a rising or stalled lift.

**S41 Progress report.** A stack of cards: consistency, time, volume, exercise trends, sets against a shaded target band.

## Settings screens

**S45 Workout settings.** Rows with a title, a grey explanation, and a switch or current value.

**S46 Sounds.** One sound picker and three volume rows with four levels each.

**S49 Paywall.** Benefits that state the free limit next to each one, three plans with the yearly one preselected, a comparison table, reviews, questions, and a visible skip.

## Never seen

Current onboarding, welcome, login, notifications, comments, calendar, plate calculator, clock sheet, custom exercise form, monthly report, year in review, gym pages, coach tab, import and export, widgets, Live Activity, watch, minimised workout bar, every error state, and dark mode as a full set. Design these from the descriptions in `recon.md`.
