# Recon map: Hevy (iOS and Android mobile app)

Scope: the whole consumer mobile app. Core loop first, then progress, social, Trainer and devices. The Hevy Coach platform for trainers is a separate product and is out of scope.
For: an independent, mobile-first strength-training app with its own name, brand and content.
Date: 2026-12-28. Hevy version at the time: 3.6.2 on iOS.

Companion files:

- [features.csv](features.csv): the feature matrix, scored later by `/replica-diff`
- [behaviour-rules.md](behaviour-rules.md): exact calculations, limits and edge-case rules
- [screens/README.md](screens/README.md): layout notes per screen, and where to see the public originals

## How to read the evidence

Every claim carries one of these tags, directly or through its row.

| tag | meaning |
| --- | --- |
| V | Verified. Stated in Hevy's own help centre, feature pages, API docs, terms or store listing. |
| O | Observed. Seen in a public screenshot. Layout is reliable, behaviour is not proven. |
| S | Secondary. Stated by a third party. |
| A | Assumption. Our inference. Confirm or decide before building. |

Nobody logged into Hevy for this work, and the app was not installed, decompiled or intercepted. States marked A were never seen.

## Rules this project works under

Hevy's terms (effective 30 November 2026, section 16) forbid copying, commercially exploiting or making derivative works of the service, and reverse engineering or decompiling the software. They limit accounts to personal use. Section 17 forbids unapproved automation. No clause names competing products outright, but using an account to build one does not fit "personal use".

What follows from that:

1. **Public sources only.** Do not use anyone's Hevy account for this project, including the owner's.
2. **No Hevy API.** The developer terms (sections 5 and 6) forbid workout import into a replacement tracker unless Hevy approves it. Switchers bring their own exported CSV file. The same terms say users may keep their lawful exports.
3. **Nothing of theirs ships.** No exercise animations, illustrations, how-to text, program content, icons, sounds, copy or brand.
4. **"Hevy" is a registered trademark** in the US, Europe and the UK. Keep it out of package names, bundle IDs, code identifiers, store listings and the product name. The repository name uses it today; revisit at `/replica-brand`.

This is a working reading of the terms, not legal advice.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Help centre index | https://help.hevyapp.com/hc/en-us | about 90 articles; the most complete feature list |
| 2 | 2026 features guide | https://help.hevyapp.com/hc/en-us/articles/33106320824727 | free vs Pro table |
| 3 | Log a workout | https://help.hevyapp.com/hc/en-us/articles/35361530647959 | three ways to start |
| 4 | Workout settings | https://help.hevyapp.com/hc/en-us/articles/33882110558743 | logger settings |
| 5 | Account and notification settings | https://help.hevyapp.com/hc/en-us/articles/33845807003671 | full notification list |
| 6 | Exercise notes, three levels | https://help.hevyapp.com/hc/en-us/articles/36011779117591 | routine, workout, pinned |
| 7 | Routines and folders | https://help.hevyapp.com/hc/en-us/articles/34953606698903 | |
| 8 | Set types | https://help.hevyapp.com/hc/en-us/articles/34896293707927 | |
| 9 | Supersets and smart scrolling | https://help.hevyapp.com/hc/en-us/articles/35650286563095 | |
| 10 | Rest timer | https://help.hevyapp.com/hc/en-us/articles/35385404949143 | |
| 11 | Plate calculator | https://help.hevyapp.com/hc/en-us/articles/34518876511383 | |
| 12 | Warm-up calculator | https://help.hevyapp.com/hc/en-us/articles/35650921359639 | |
| 13 | RPE | https://help.hevyapp.com/hc/en-us/articles/35687721776663 | |
| 14 | Estimated 1RM | https://help.hevyapp.com/hc/en-us/articles/36954464726167 | full percentage table |
| 15 | Personal records | https://help.hevyapp.com/hc/en-us/articles/35649367857175 | PRs per exercise type |
| 16 | Set records vs PRs | https://help.hevyapp.com/hc/en-us/articles/38279531346455 | |
| 17 | Bodyweight, assisted, weighted | https://help.hevyapp.com/hc/en-us/articles/44098622782487 | volume formulas |
| 18 | Exercise performance | https://help.hevyapp.com/hc/en-us/articles/35382889578135 | graphs per type |
| 19 | Update vs keep routine | https://help.hevyapp.com/hc/en-us/articles/38387296276375 | |
| 20 | Previous vs routine values | https://help.hevyapp.com/hc/en-us/articles/34105442929943 | |
| 21 | Pause and duration | https://help.hevyapp.com/hc/en-us/articles/34513981310615 | |
| 22 | Duration stopwatch and timer | https://help.hevyapp.com/hc/en-us/articles/35379662997783 | |
| 23 | Custom exercises | https://help.hevyapp.com/hc/en-us/articles/34264544382615 | |
| 24 | Exercise library | https://help.hevyapp.com/hc/en-us/articles/35688251991575 | |
| 25 | Program library | https://help.hevyapp.com/hc/en-us/articles/36011518408983 | 26 programs, 7 categories |
| 26 | 150-set cap | https://help.hevyapp.com/hc/en-us/articles/34896183826455 | |
| 27 | Statistics | https://help.hevyapp.com/hc/en-us/articles/35702030346903 | |
| 28 | Sets per muscle group | https://help.hevyapp.com/hc/en-us/articles/45003437872151 | 1 and 0.5 weighting |
| 29 | Calendar | https://help.hevyapp.com/hc/en-us/articles/45794539069591 | |
| 30 | Streak recovery | https://help.hevyapp.com/hc/en-us/articles/34467766576279 | |
| 31 | Strength level | https://help.hevyapp.com/hc/en-us/articles/38001696749335 | 13 exercises |
| 32 | Leaderboard | https://help.hevyapp.com/hc/en-us/articles/38224023680407 | |
| 33 | Yearly review | https://help.hevyapp.com/hc/en-us/articles/35700454899991 | |
| 34 | Live PR | https://help.hevyapp.com/hc/en-us/articles/36012016405655 | |
| 35 | Measurements and photos | https://help.hevyapp.com/hc/en-us/articles/35385479603479 | |
| 36 | Units | https://help.hevyapp.com/hc/en-us/articles/34953292892823 | |
| 37 | Social guide | https://help.hevyapp.com/hc/en-us/articles/35688036014231 | |
| 38 | Sharing | https://help.hevyapp.com/hc/en-us/articles/34953501503895 | |
| 39 | Privacy | https://help.hevyapp.com/hc/en-us/articles/34461853165079 | |
| 40 | Contacts | https://help.hevyapp.com/hc/en-us/articles/38029872435351 | |
| 41 | Deleting things | https://help.hevyapp.com/hc/en-us/articles/38030200802583 | |
| 42 | Trainer overview | https://help.hevyapp.com/hc/en-us/articles/38385724273047 | onboarding questions |
| 43 | Trainer settings | https://help.hevyapp.com/hc/en-us/articles/43572343844247 | splits, equipment, variety |
| 44 | Trainer progression | https://help.hevyapp.com/hc/en-us/articles/45793537203991 | rules for up, down, plateau |
| 45 | Trainer reorder and skip | https://help.hevyapp.com/hc/en-us/articles/45794847303319 | |
| 46 | Trainer rest length | https://help.hevyapp.com/hc/en-us/articles/45794101710743 | |
| 47 | Live Activity | https://help.hevyapp.com/hc/en-us/articles/35649846517399 | |
| 48 | Widgets | https://help.hevyapp.com/hc/en-us/articles/36956630666647 | |
| 49 | Import and export | https://help.hevyapp.com/hc/en-us/articles/38001424401943 | Strong CSV |
| 50 | Export contents | https://help.hevyapp.com/hc/en-us/articles/43708290987415 | |
| 51 | Strava | https://help.hevyapp.com/hc/en-us/articles/38279744541591 | one-way |
| 52 | Apple Watch | https://help.hevyapp.com/hc/en-us/articles/33996260919703 | Live Sync, Sync Routines |
| 53 | Wear OS | https://help.hevyapp.com/hc/en-us/articles/34895840771479 | |
| 54 | Calories | https://help.hevyapp.com/hc/en-us/articles/34462684813079 | |
| 55 | Health data shared | https://help.hevyapp.com/hc/en-us/articles/45666678112663 | exact read and write scopes |
| 56 | Login options | https://help.hevyapp.com/hc/en-us/articles/34462203494679 | |
| 57 | What happens after Pro ends | https://help.hevyapp.com/hc/en-us/articles/38279350428695 | |
| 58 | Pro contents | https://help.hevyapp.com/hc/en-us/articles/35119778922263 | |
| 59 | Uninstall and data | https://help.hevyapp.com/hc/en-us/articles/38223672272791 | what lives on the device |
| 60 | API access | https://help.hevyapp.com/hc/en-us/articles/44834585028375 | |
| 61 | Public API reference | https://developers.hevy.com/docs | data model, enums |
| 62 | Developer terms | https://developers.hevy.com/terms | import restriction |
| 63 | Terms and conditions | https://www.hevyapp.com/legal/terms-and-conditions/ | |
| 64 | Feature index | https://www.hevyapp.com/features/ | about 45 feature pages |
| 65 | Saving a workout | https://www.hevyapp.com/features/workout-log/ | |
| 66 | Exercise programming options | https://www.hevyapp.com/features/exercise-programming-options/ | |
| 67 | Routines and folders | https://www.hevyapp.com/features/gym-routines/ | |
| 68 | Performance tracking | https://www.hevyapp.com/features/gym-performance/ | |
| 69 | Trainer | https://www.hevyapp.com/features/workout-plan-generator/ | deloads, swaps |
| 70 | Gyms | https://www.hevyapp.com/features/gyms/ | |
| 71 | Bluetooth heart rate | https://www.hevyapp.com/features/hevy-heart-rate/ | |
| 72 | Profiles | https://www.hevyapp.com/features/user-profiles/ | |
| 73 | Social feed | https://www.hevyapp.com/features/content-feed/ | |
| 74 | Discover feed | https://www.hevyapp.com/features/discovery-feed/ | |
| 75 | Shareables | https://www.hevyapp.com/features/shareable/ | |
| 76 | Coach tab | https://www.hevyapp.com/features/strength-coach/ | |
| 77 | ChatGPT app | https://www.hevyapp.com/features/hevy-chatgpt/ | |
| 78 | Workout settings page | https://www.hevyapp.com/features/workout-settings/ | |
| 79 | Pricing comparison | https://www.hevyapp.com/hevy-pricing-comparison/ | prices as of 2026-10-14 |
| 80 | Community update, October 2026 | https://www.hevyapp.com/community-updates/october-26/ | recent changes and roadmap |
| 81 | Community update, July 2026 | https://www.hevyapp.com/community-updates/july-26/ | |
| 82 | App Store listing | https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350 | 4.9, 111K ratings |
| 83 | Google Play listing | https://play.google.com/store/apps/details?id=com.hevy | 4.9, 306K reviews |
| 84 | Third-party flow breakdown | https://screensdesign.com/showcase/hevy-workout-tracker-gym-log | onboarding and paywall; undated |

Not used: walkthrough videos (not watched), a logged-in account (ruled out above), and store reviews in depth (that is `/replica-entrepreneur`).

## The product in brief

- Three stated pillars: logging, analytics, social. V (80)
- Free with no ads. Pro costs $2.99 a month, $23.99 a year or $74.99 once. V (79)
- Reported users range from 15M+ to 19M+ across Hevy's own pages. V, inconsistent
- iOS 16.4 or later; iPhone, iPad, Apple Watch and iMessage. Android phone, tablet and Wear OS. Also a web app. V (82, 83)
- 16 languages listed on iOS, including right-to-left Arabic. V (82)
- Releases roughly weekly. V (81)

Free limits: 4 routines, 7 custom exercises, 3 months of statistics history, weight and waist only for measurements. No warm-up calculator, sets-per-muscle graph or Trainer. V (2, 57, 58)

## Core loop

**Start a session from a routine, see what you did last time, tick off each set while the rest timer runs, save it, and see that you improved.**

Everything else feeds this loop or shows its results.

## Navigation

- Three bottom tabs: Home, Workout, Profile. A Coach tab appears between Workout and Profile once a coach is connected. V, O
- The current iOS design uses a floating tab bar with rounded translucent controls. O
- Home has a title menu that switches Following and Discover. Workout has one that switches Workout and Trainer. V
- An active workout can be minimised with a chevron and stays running while the user browses. O. The minimised bar itself was not seen. A

## Screens

Unseen states are marked A. Build an empty, loading, error and offline state for every screen even where the original's was not seen.

### Entry

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Splash | app launch | load session | logo on black | shown (O) |
| S02 | Welcome | first launch, logged out | pitch and choose sign-in | value slides, Apple, Google and email buttons | described (S) |
| S03 | Sign up | S02 | create account | email, password, username, live tick per valid field, legal line, continue | valid (O); invalid, username taken (A) |
| S04 | Log in and reset | S02 | return to account | email or username, password, Google, Apple, forgot password | described (V); wrong password (A) |

### Home and social

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S05 | Home feed | Home tab | workouts from people you follow | feed switcher, search, bell, workout post, media carousel, like, comment, share, suggested-athletes carousel, invite link | filled (O); empty shows own workouts only (V); offline (A) |
| S06 | Discover feed | Home title menu | workouts from strangers | same post plus inline follow | filled (V) |
| S07 | Find people | Home, search icon | search by username, contacts, invite | search field, suggested list, contacts permission, phone verification, invite options | described (V); no results, permission denied (A) |
| S08 | Notifications | Home, bell | likes, comments, follows, follow requests | list, accept and decline | bell seen (O); list (A) |
| S09 | Comments and likes | any post | discuss a workout | comment list, reply, like comment, @mention, links, swipe to delete, delete others' on own post | described (V) |
| S34 | Other profile | tap a user | see their training | media strip, counts, bio, links, follow, mutuals, 3-month activity bars, compare, routines, workouts, menu with workout alerts, report, block | public (O); private, requested (V) |
| S35 | Compare | S34, Compare | head-to-head | two avatars, period picker, counts, time, volume, muscle split, exercises in common, paired bars with difference | filled (O); nothing in common (A) |
| S53 | Gym picker and gym profile | S23 gym row; gym name on a post | tag a gym, see its members | search, nearby list, member count, own stats, workout and exercise leaderboards, gym feed | described (V); location denied (A) |

### Workout

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S11 | Workout home | Workout tab | start or plan | start empty, new routine, explore, new-folder icon, collapsible folders with counts, routine cards with exercise preview and start button, menu | filled (O); no routines, routine limit reached (A) |
| S12 | Routine editor | new or edit routine | build a template | title, exercise cards, set table without previous or tick columns, rest and note chips, reps or rep-range switch, add set, add exercise | empty, filled (O); 150-set warning (V); unsaved changes (A) |
| S13 | Active workout | start empty, routine, copied workout, Trainer | log sets | minimise, clock, finish, live duration, volume and set counts, body diagram, exercise cards, columns Set, Previous, Weight, Reps, RPE, tick, add set, add exercise, settings, discard, rest bar with -15, +15 and skip | empty, filled, set done, rest running (O); paused, PR banner, heart rate (V); resumed after a crash (A) |
| S14 | Routine detail | tap a routine | review before starting | summary graph (A), start, exercise and set list, share, menu | filled (O) |
| S15 | Explore library | S11, Explore | ready-made plans | filters for level, goal and equipment, featured programs, show all, seven routine categories, program detail, save | described (V) |
| S16 | Exercise picker and library | add exercise; Profile, Exercises | find exercises | search, equipment and muscle filters, recent list, custom list, multi-select, create | filled, filtered (O); no results (A) |
| S17 | Set type sheet | tap a set number | mark a set | warm-up, normal, failure, drop, remove, help icons | shown (O) |
| S18 | Exercise menu | three dots on an exercise | edit structure | reorder, replace, superset add and remove, add warm-ups, update bodyweight, remove | described (V) |
| S19 | Exercise detail | tap an exercise name | progress and technique | tabs Summary, History, How to, Leaderboard; animation, graph, metric chips, period picker, PR list, set records, strength level, pinned notes, share, menu | filled, no data (O) |
| S20 | Custom exercise | S16 create; S19 menu | add or edit a movement | name, media, equipment, primary and secondary muscles, type | create, edit with type locked, duplicate, limit reached (V) |
| S21 | Plate calculator | weight field, calculator key | load the bar | target, bar choice, plates available, result, manage custom plates and bars | exact and nearest possible (V) |
| S22 | Clock sheet | clock icon in S13 | manual countdown or stopwatch | timer, stopwatch | described (V) |
| S23 | Save workout | Finish | review and publish | title, duration, volume, sets, start time, media, description with @mentions, gym, visibility, sync targets, routine settings, save, discard | filled, duration wheel (O); routine-changed prompt (V); unticked sets warning (A) |
| S24 | Post-save | after saving | celebrate and share | workout count, streak, card carousel, background switch, share targets, confetti, done | PR card (O) |
| S25 | Workout detail | tap a workout | read a session | stats, media, heart rate and calories, muscle split bars, per-exercise sets with PR medals, notes, edit, menu | filled (O) |
| S26 | Edit workout | S25 | correct a session | logger layout plus title, duration, date | described (V) |

### Trainer (Pro)

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S38 | Trainer home | Workout title menu | next session | next workout, start, progress entry, week tracker, program entry, settings | filled (O); not started, locked (V) |
| S39 | Trainer onboarding | S38 | collect answers | one question a page, progress bar, option cards, recommended tag, health disclaimer | shown (O) |
| S40 | Next workout and program | S38 | inspect and change | body diagram, count, estimated duration, notes, exercise rows with sets, rep range and trend badge, reorder, replace, never recommend, delete, skip, reorder workouts | filled (O) |
| S41 | Progress report | S38 | follow the program | consistency, time, volume, sets, exercise trends, muscle split, sets against recommended band, average body weight | filled (O) |
| S42 | Trainer settings | S38, sliders icon | adjust | editable settings, settings that restart the program, injuries, exclusions, deloads | described (V) |

### Profile and progress

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S10 | Own profile | Profile tab | personal hub | edit, share, settings, counts, activity chart, dashboard buttons for Statistics, Exercises, Measures and Calendar, workout history | filled (O); new user (A) |
| S27 | Statistics | S10 | entry to analytics | last-7-days body map, list of reports, year in review | filled (O) |
| S28 | Sets per muscle | S27 | volume over time (Pro) | period and grouping pickers, multi-line graph, muscle checkboxes with totals | filled (O); locked (A) |
| S29 | Muscle distribution, chart | S27 | balance | radar of current vs previous period, four totals with change | filled (O) |
| S30 | Muscle distribution, body | S27 | weekly map | body diagram, week switcher, sets per muscle | described (V) |
| S31 | Main and leaderboard exercises | S27 | most-logged lifts; friend ranking | lists, counts, period picker, ranking | described (V) |
| S32 | Monthly report | S27 | recap of last full month | monthly bars, totals, PRs, calendar, muscle split, top exercises, photos, share | described (V); no data (A) |
| S33 | Year in review | December prompt; S27 | annual recap | story cards, share | described (V) |
| S36 | Measures | S10 | body tracking | photo strip, graph, metric chips, history, add | filled (O); empty (A) |
| S37 | Log measures and photo | S36, plus | add an entry | date, fields, photo, camera with overlay of last photo, compare, replace, delete | described (V) |
| S43 | Calendar | S10 | consistency | months, marked days, streak, rest days, month and year views, log on a past day, share, week-start picker | described (V) |

### Settings, money and outside the app

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S44 | Settings | S10, gear | index | grouped list | described (V) |
| S45 | Workout settings | S44, or S13 settings | logger preferences | toggles and pickers, see behaviour rules | filled (O) |
| S46 | Sounds | S45 | alert sounds | timer sound, timer volume, set tick volume, PR volume | filled (O) |
| S47 | Account, profile, notifications | S44 | identity and alerts | photo, name, bio, link, sex, birthday, username, email, password, delete, toggles | described (V) |
| S48 | Privacy and social | S44 | visibility | private profile, default workout visibility, show heart rate, show on gym pages, hide suggestions, blocked users | described (V) |
| S49 | Paywall and subscription | S44, limits, onboarding | sell Pro | benefit list with free limits, monthly, yearly and lifetime, comparison table, reviews, FAQ, restore, skip | shown (O) |
| S50 | Integrations | S44 | connect services | Apple Health or Health Connect, Strava, wearable sensors, AI plugins and apps | described (V) |
| S51 | Import and export | S44 | data ownership | export workouts, export measurements, import file | described (V); bad file (V) |
| S52 | Units, theme, language | S44 | preferences | weight, distance and body units; theme | units (V); theme (A) |
| S54 | Coach tab and chat | bottom tab once connected | train with a coach | program notes, assigned workouts, chat with media | described (V) |
| S55 | Live Activity / ongoing notification | lock screen during a workout | log without unlocking | next set, target, elapsed, tick, rest with -15, +15 and skip | described (V) |
| S56 | Widgets | home screen | glance and quick start | nine types, listed in features.csv | described (V) |
| S57 | Watch app | Apple Watch, Wear OS | log from the wrist | routine list, set entry, set types, rest timer, heart rate, live sync, complication or tile | described (V) |
| S58 | Shared link page | web | open shared content without an account | workout, routine, folder or profile, save to app | described (V) |
| S59 | Help and contact | S44 | support | get help, bug report, feature request | described (V) |

**Total: 59 screens**, of which three (S55 to S57) are system surfaces and one (S58) is a web page.

## Flows

Tap counts come from documented steps and screenshots, not from using the app. Treat them as estimates.

```
F01 Sign up
    S01 -> S02 -> S03 -> survey (S) -> S49 (skippable) -> S11 or S05 (A)
    happy path: about 6 taps plus three fields
    edge: email in use, username taken, under-age user, Apple private email, offline
F02 Log in or recover
    S02 -> S04 -> S05
    edge: wrong password, Apple account on Android, second empty account from another sign-in method
F03 Log an empty workout (CORE)
    S11 -> S13 -> S16 -> S13 -> S23 -> S24
    happy path: 11 taps for one exercise and one set
    edge: no exercises, no ticked sets, decimal weights, app killed, phone call, very long session, 150-set cap
F04 Create a routine
    S11 -> S12 -> S16 -> S12 -> S11
    happy path: 6 taps plus a title for one exercise
    edge: no title, free limit reached, leave without saving, folder choice
F05 Log a routine (CORE, most repeated)
    S11 -> S13 -> S23 -> S24
    happy path: 5 taps plus 1 per set when the shown values are accepted
    THIS IS THE NUMBER TO BEAT
    edge: exercise deleted, different unit, first time with no previous values
F06 Rest between sets
    tick a set in S13 -> countdown -> S55 when locked -> alert
    edge: notifications off, silent mode, music playing, next set is a drop set, app killed
F07 Finish with a changed structure
    S13 -> choose update or keep routine -> S23
    edge: only weights changed (no prompt), rep ranges on, routine deleted meanwhile
F08 Repeat a past workout or save it as a routine
    S25 menu -> S13, or S25 menu -> S12
    edge: someone else's custom exercise, routine limit
F09 Organise routines in folders
    S11 -> create, rename, reorder, drag, share, delete
    edge: deleting a folder that still has routines
F10 Save a ready-made program
    S11 -> S15 -> program -> save -> new folder in S11
    edge: free limit against a multi-routine program (unknown, see open questions)
F11 Create or duplicate a custom exercise
    S16 -> S20 -> S16
    edge: limit of 7, type cannot change later, delete with history
F12 Build a superset
    S13 or S12 -> S18 -> pick partner -> coloured group
    edge: three or more, several groups, remove one of two, rest between members
F13 Insert warm-up sets (Pro)
    S18 -> target weight -> insert
    edge: rounding, bodyweight exercise, warm-ups already there
F14 Work out plates
    weight field -> S21 -> back
    edge: weight not reachable, kg and lb plates mixed
F15 Log a timed set
    S13 start stopwatch on the row -> stop -> tick
    edge: background, two running, typed value
F16 Hit a PR
    tick -> banner -> medal on the set -> S24 card -> S25
    edge: several PRs at once, untick, edit later, warm-ups excluded
F17 Check progress on a lift
    S10 -> S16 -> S19 Summary -> History -> S25
    happy path: 3 taps
    edge: one data point, over 3 months on free, unit change
F18 Review training balance
    S10 -> S27 -> S28, S29, S30
F19 Read and share the monthly report
    notification -> S32 -> share card
F20 Fill in a missed day
    S43 -> past date -> S13 -> S23 -> streak restored
    edge: future date, midnight, time zone change, week-start change
F21 Track the body
    S10 -> S36 -> S37 -> S36
    edge: second entry on one date, camera denied, Pro-only field
F22 Follow someone
    S07 or S34 -> follow, or request -> S08 accept
    edge: blocked, private, request withdrawn
F23 React to a workout
    S05 -> like, or S09 -> comment, reply, mention
    edge: deleted comment, blocked user, abusive text -> report
F24 Compare with someone
    S34 -> S35 -> exercise
F25 Check a leaderboard
    S19 -> Leaderboard -> S25 of the leader
F26 Share a routine, folder, workout or profile
    menu -> system share sheet -> S58
    edge: private content, recipient without the app, weights withheld
F27 Set up Trainer (Pro)
    S38 -> S39, 11 questions -> disclaimer -> program
    edge: free user, no equipment, back out half-way
F28 Train and progress with Trainer
    S38 -> S13 with suggestions -> S23 -> next targets change
    edge: missed weeks, plateau, deload, partial session
F29 Change the program
    S40 swap for today or for good; S42 settings
    edge: a setting that restarts and wipes progress
F30 Upgrade, restore, cancel
    limit or S44 -> S49 -> store sheet -> Pro
    edge: cancelled sheet, bought on another platform, lapse keeps data but blocks new items
F31 Connect health or Strava
    S50 -> system permission or OAuth -> per-workout toggle on S23
    edge: denied, token expired, duplicate upload, edit after upload
F32 Bring data from another app
    S51 -> file -> import
    edge: wrong language, wrong unit, unknown exercise, duplicates, large file
F33 Export data
    S51 -> workouts or measurements -> share sheet
F34 Go private
    S48; or S23 visibility for one workout
    edge: changing the default does not change old workouts
F35 Train from the watch
    S57 -> log -> finish -> S25 on the phone
    edge: phone out of range, both edited, watch dies
F36 Tag a gym
    S23 -> S53 -> save -> gym page
F37 Edit or delete a workout
    S25 -> S26, or delete and confirm
    edge: PRs and statistics must be recalculated
F38 Delete the account
    S47 -> type username -> confirm
    edge: active store subscription is not cancelled by this
F39 Work out with no signal
    S13 -> S23 -> queued -> synced later
    edge: photo upload, two devices, signed out before sync
```

**Total: 39 flows.**

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Button | primary filled, neutral grey, text, danger text, icon | default, pressed, disabled, loading | all |
| Tab bar | three or four items | active, inactive, over scroll content | all top-level |
| Header | back and title, cancel and save, title with menu | scrolled | all |
| Bottom sheet | menu, single choice, wheel picker, confirmation | open, dragging | S13, S17, S18, S23, S28, S34 |
| Set row | routine, active, read-only, edit; columns change with exercise type | pending, done (tinted), focused, invalid, PR, swiped, warm-up, failure, drop | S12, S13, S14, S25, S26 |
| Numeric keypad | weight, reps, rep range, time, distance; calculator and RPE keys | focused, next field | S12, S13, S26 |
| Exercise card | editor, logger, summary, superset member | collapsed while reordering, warning, trend badge | S12, S13, S40 |
| Chip | rest, note, metric, filter | selected, clearable | S12, S13, S16, S19, S36 |
| Rest bar | in app, lock screen, watch | running, adjusted, finished, skipped | S13, S55, S57 |
| Workout post | feed, profile, detail | liked, with media, private | S05, S06, S10, S34 |
| Media carousel | photo, video, summary slide | loading, playing | S05, S25 |
| Avatar | small, large, versus | missing photo | social screens |
| Stat pair | label over value; with change arrow | up, down, none | S13, S23, S25, S29, S35 |
| Line chart | single, multi, with target band | selected point, empty, locked period | S19, S28, S36, S41 |
| Bar chart | weekly, monthly, paired horizontal | highlighted bar | S10, S25, S32, S35 |
| Radar chart | current and previous | empty | S29, S32 |
| Body diagram | front and back, male and female | intensity by muscle | S13, S27, S30, S40 |
| Calendar grid | month, multi-month, year | trained, rest, today, future | S43, S32, S56 |
| List row | navigation, toggle, value, checkbox, exercise | disabled, locked | settings, S16, S27 |
| Option card | single choice with radio and recommended tag | selected | S39, S42 |
| Search field | with filters | typing, clear, no results | S07, S15, S16, S53 |
| Banner | live PR, warning, offline | entering, dismissed | S13 |
| Share card | workout, PR, streak, month, year, exercise | light, dark, transparent | S19, S24, S32, S33, S43 |
| Paywall plan card | monthly, yearly, lifetime | selected, badge | S49 |
| Empty state | icon, line, action | | S12, S13, S19 |
| Confirm dialog | delete, discard, restart | | many |

**Total: 26 components.** The set row, keypad and rest bar decide whether the app feels good.

## Inferred data model

Names are ours. "API" means the public reference (61). It shows field names and enums only; how Hevy stores data internally is unknown.

```
User               id, username, display_name, email, bio, link, avatar, sex, birthday,
                   phone (verified, optional), is_private, created_at
                   evidence: S03, S47, S48, API UserInfo          confidence: high
UserSettings       weight_unit, distance_unit, body_unit, first_weekday, default_rest_seconds,
                   previous_values_mode, count_warmups, keep_awake, plate_calc, rpe, smart_scroll,
                   inline_timer, live_pr, sounds, warmup_method, rounding, default_visibility,
                   hide_suggestions, notification toggles
                   evidence: S45 to S48                           confidence: high
Exercise           id, owner_id (null for built-in), title, type, equipment, primary_muscle,
                   secondary_muscles[], media, instructions, uses_full_bodyweight,
                   leaderboard_eligible, archived
                   evidence: API ExerciseTemplate, S16, S19, S20  confidence: high
                   (uses_full_bodyweight, leaderboard_eligible: medium)
UserExercisePref   user_id, exercise_id, weight_unit, rest_seconds
                   evidence: units and rest timer articles        confidence: medium
PinnedNote         id, user_id, exercise_id, content, created_at
                   evidence: API PinnedNote                       confidence: high
RoutineFolder      id, user_id, title, position
                   evidence: API RoutineFolder                    confidence: high
Routine            id, user_id, folder_id, title, position, notes
                   evidence: API Routine                          confidence: high (notes: guess)
RoutineExercise    id, routine_id, exercise_id, position, superset_group, rest_seconds, notes[]
                   evidence: API                                  confidence: high
RoutineSet         id, routine_exercise_id, position, set_type, weight_kg, reps, rep_min, rep_max,
                   duration_s, distance_m, custom_metric
                   evidence: API                                  confidence: high
Workout            id, user_id, routine_id, trainer_workout_id, title, description, started_at,
                   ended_at, duration_s, visibility, show_heart_rate, gym_id, source,
                   created_at, updated_at, deleted_at
                   evidence: API Workout, S23                     confidence: high
                   (duration_s kept apart from start and end because pausing exists: medium)
WorkoutExercise    id, workout_id, exercise_id, position, superset_group, notes[], rest_seconds
                   evidence: API                                  confidence: high
WorkoutSet         id, workout_exercise_id, position, set_type (normal|warmup|failure|dropset),
                   weight_kg, reps, duration_s, distance_m, rpe, custom_metric, completed_at
                   evidence: API                                  confidence: high (completed_at: guess)
WorkoutMedia       id, workout_id, kind (image|video), url, thumbnail_url, position
                   evidence: API                                  confidence: high
HeartRateSeries    workout_id, samples, average, calories, source
                   evidence: heart rate page, S25                 confidence: medium
PersonalRecord     user_id, exercise_id, kind, value, workout_set_id or workout_id, achieved_at
                   derived, must be rebuildable
                   evidence: PR articles, S19, S25                confidence: high
BodyMeasurement    user_id, date (unique per user), weight_kg, fat_percent, lean_mass_kg, neck,
                   shoulders, chest, left/right biceps, forearms, thighs, calves, abdomen, waist,
                   hips, photo
                   evidence: API BodyMeasurement                  confidence: high
Follow             follower_id, followee_id, status (requested|accepted), notify_workouts
                   evidence: S34, S48                             confidence: high
WorkoutLike        user_id, workout_id                            confidence: high
Comment            id, workout_id, user_id, parent_id, body, created_at      confidence: high
CommentLike        user_id, comment_id                            confidence: high
Block, Report      actor, target, reason                          confidence: high (reason: guess)
Notification       id, user_id, kind, actor_id, subject, read_at  confidence: medium
PushDevice         user_id, token, platform                       confidence: guess
Program            id, title, level, goal, equipment, description, routines[]
                   evidence: library article                      confidence: high
TrainerProfile     user_id, level, goal, frequency, duration, equipment[], available weights,
                   focus_muscle, split, variety, cardio, rest_length, deload, injuries[],
                   excluded_exercises[]
                   evidence: Trainer settings                     confidence: high
TrainerProgram     id, user_id, started_at, ended_at, split, seed, version   confidence: medium
TrainerWorkout     id, program_id, position, status, exercises with sets, rep range, target
                   evidence: S40                                  confidence: medium
Gym                id, name, place reference, lat, lng            confidence: medium
Subscription       user_id, plan, store, status, renews_at        confidence: high
Integration        user_id, provider, tokens, status, settings    confidence: high
ExternalSync       workout_id, provider, external_id, status      confidence: guess
PlateSetup         user_id, bars[], plates[], unit                confidence: medium
ShareLink          token, kind, target_id, owner_id               confidence: medium
ImportJob          user_id, source, status, counts, errors        confidence: guess
ChangeEvent        entity, id, op (updated|deleted), at
                   evidence: API workout events feed              confidence: medium
CoachLink, Message coach relationship and chat                    confidence: medium, low priority
```

**Total: 38 entities**, counting Block, Report, CoachLink and Message separately.

Relationships: User 1-n Routine, Workout, BodyMeasurement and custom Exercise. RoutineFolder 1-n Routine. Routine 1-n RoutineExercise 1-n RoutineSet. Workout 1-n WorkoutExercise 1-n WorkoutSet. Workout n-1 Routine (optional, survives routine deletion). Exercise 1-n WorkoutExercise, RoutineExercise, PersonalRecord and PinnedNote. User n-n User through Follow and Block. Workout 1-n Like, Comment and Media. Workout n-1 Gym. User 1-1 TrainerProfile, 1-n TrainerProgram 1-n TrainerWorkout.

### Enums (V, from the API reference)

- **Set type:** four values. The example shows `normal`; warm-up, failure and drop come from the help centre.
- **Exercise type:** weight and reps, reps only, bodyweight plus weight, bodyweight minus assistance, duration, weight and duration, distance and duration, short distance and weight. A custom metric for steps and floors also exists.
- **Muscle group (20):** abdominals, shoulders, biceps, triceps, forearms, quadriceps, hamstrings, calves, glutes, abductors, adductors, lats, upper back, traps, lower back, chest, cardio, neck, full body, other.
- **Equipment (9):** none, barbell, dumbbell, kettlebell, machine, plate, resistance band, suspension, other.
- **RPE (8):** 6, 7, 7.5, 8, 8.5, 9, 9.5, 10. There is no 6.5.

## Feature matrix

See [features.csv](features.csv). Must: 84, should: 86, could: 56, skip: 10. Total: 236.

"Must" means a Hevy user would miss it in the first weeks of training.

## Out of scope (cannot or should not be cloned)

- **Exercise media and instructions.** Theirs are owned content. We need our own or properly licensed media. This is the largest non-code gap.
- **Their 26 programs and routine texts.** The library feature can be built; the plans must be our own.
- **The network.** Followers, feeds, gym communities and 17M+ users cannot be copied. Social features start empty, so the app must be good with zero friends.
- **Strength-level population data.** Hevy ranks users against its own users. We need public standards or our own data later.
- **Partner deals.** Wellhub access, and approved status with Strava, ChatGPT and Claude.
- **Hevy API access** for import or sync, under their developer terms.
- **Hevy Coach.** A separate business product for trainers.
- **Brand.** Name, logo, colours as a signature, sounds, copy.

### Exercise data: a licensing trap

`free-exercise-db` (Unlicense, 800+ exercises) looks ready to use. Its maintainer says they do [not know where the images came from](https://github.com/yuhonas/free-exercise-db/issues/2) and that use is at your own risk, and a later comment reports they are not royalty free. **Do not ship those images.** Its text and metadata have an uncertain origin too, so write our own names and instructions. `wger` data carries Creative Commons terms per exercise, with attribution and possibly share-alike duties. Decide in Stage 2.

## Hard parts

1. **Offline logging and sync.** A gym has poor signal. An active workout must survive a crash, a dead battery and no network, then sync without loss or duplicates across phone, second phone and watch. PRs and statistics must recalculate after edits.
2. **System surfaces.** Rest alerts that fire on time in the background, Live Activities, widgets and two watch apps. Each needs native Swift or Kotlin work, and iOS needs a Mac or cloud builds.
3. **Trainer.** Program generation, exercise substitution, progression and injuries. The rules are documented; the exercise-selection logic is not, so it must be designed and checked by someone qualified.
4. **Exercise content.** Several hundred exercises with original names, muscle mapping, instructions and demonstrations.
5. **Analytics that agree everywhere.** Volume depends on exercise type, body weight on the day, units and warm-up settings. One shared, tested calculation library is needed.
6. **Social safety.** Privacy rules on every query, blocking, reporting and moderation. App stores require these for user content.

## Size

Screens 59, flows 39, entities 38. Hard parts: offline sync, system surfaces, Trainer, exercise content, consistent analytics, moderation.
**Size: XL.** The skill's advice for XL is to rescope. The owner wants high parity, so keep the full map and ship in slices:

| slice | contents | size |
| --- | --- | --- |
| 1. Core logger | F03 to F08, F11, F12, F14 to F17, F37, F39, accounts, units, settings | L |
| 2. Progress | statistics, calendar, streak, measures, report, import, export, program library | M |
| 3. Social | profiles, follow, feed, likes, comments, privacy, sharing, moderation | M |
| 4. Pro and Trainer | paywall, limits, warm-up calculator, Trainer | L |
| 5. Devices | Live Activity, widgets, health, Strava, watch apps, heart rate | L |
| 6. Long tail | gyms, coach, contacts, AI connector, year in review, languages | M |

Slice 1 alone must already be a tracker someone would choose. No promise of a perfect clone.

## Conflicts found in the sources

| topic | what the sources say | how we treat it |
| --- | --- | --- |
| Import | Help centre: only Strong's CSV. Version 3.6.2 notes: a better import tool for other apps. | The help centre is probably out of date. Support several formats. |
| Routine limit | Google Play text promises unlimited routines. Help centre and pricing page say 4 on free. | 4 is current. |
| Free history | "Workout and stats history" 3 months in one article; only stats in another. | Treat as stats only. Old workouts stay readable. |
| Default rest timer | One article: applies to exercises added to a new routine. Another: to any exercise whose timer was never set by hand. | Follow the second, more specific one. |
| Warm-ups in muscle sets | One article always counts them; the settings article says a toggle decides. | The toggle decides. |
| Strength level list | 10 exercises in one article, 13 in another. | 13. |
| Weighted pull-up example | The article multiplies by 90 but prints 1,100. | The formula gives 110 x 10 = 1,100. Typing error. |
| "Best time" PR | Described as longest, for exercises where faster is better. | Unclear. Use longest hold for timed holds, best pace for cardio. |
| Gyms | October 2026 roadmap: coming. December feature page: live. | Live. |

## Announced by Hevy, not confirmed as shipped

Annual PRs, strength level for many more exercises, a refreshed watch design with notes and exercise previews, one versus two dumbbell weight logging (moved to 2027), more photo and video formats. V (80)

## Openings for our own product

Leads for `/replica-entrepreneur`, not yet backed by user research:

- Try the logger before creating an account; Hevy requires sign-up first (S).
- Automatic progression for the user's own routines; Hevy offers it only inside Trainer (V).
- Plan future workouts on the calendar; Hevy cannot (V).
- See past monthly reports; Hevy keeps only the last one (V).
- Clear one versus two dumbbell logging; Hevy has postponed it (V).
- Log a failed first rep as 0; Hevy does not allow it (V).
- Count partial body weight in push-ups and squats; Hevy counts only full-bodyweight moves (V).
- Editable exercise type, and a year picker for old workouts (V; one store review).
- A fully local mode with no social features; Hevy cannot hide Discover (V).

## Open questions

Public sources do not answer these. Decide them ourselves instead of using an account.

1. Does ticking a set accept the greyed previous values without typing? Assumed yes.
2. What can be browsed offline: only the active workout, or also history and routines? Aim for everything.
3. What happens to unticked sets on finish? Assume a warning, then they are dropped.
4. Can a free user save a program that holds more than four routines?
5. What does Trainer do after missed weeks, and how does it choose exercises and starting weights?
6. How does the watch resolve edits made on both devices?
7. What deleting a folder does to its routines, and deleting a custom exercise does to history.
8. The exact order of onboarding screens today. The third-party breakdown is undated.
