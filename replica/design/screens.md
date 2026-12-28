# Screens

A layout for each screen S01 to S59. The core loop comes first and in most detail. Components: [components.md](components.md). Lock screen, widgets and watches: [surfaces.md](surfaces.md).

**The gallery shows components, not these screens.** The screens are built in Stage 4.

## Rules for every screen

These hold unless a screen says otherwise, so the state tables below list only what is particular.

| state | rule |
| --- | --- |
| loading | your own data comes from the phone: no loading state, no spinner. Data from the network: `Skeleton` in the shape of the content after 300 ms |
| empty | `EmptyState`: what belongs here and one action |
| error | keep what is there, add a red banner with "Try again". Full-screen error only if there is nothing to show |
| offline | your own data works fully and says nothing. Network screens show the last copy with "Last updated 14:20", or an offline empty state. Actions that need the network are disabled with a reason; likes, comments and follows are not queued |
| signed out | a network feature shows what it does and one button, "Create account" |
| locked (Pro) | the screen opens and shows real but limited content or a labelled sample, with one line on what Pro adds. No blur, no trap |
| permission refused | say what does not work and offer "Open settings". Ask only when the feature is first used |

- **Header:** tab roots have a large title; all others back and title; editors Cancel and Save.
- **Unsaved changes:** leaving an editor asks "Discard changes?" only if something changed.
- **A running workout** shows the small dock on every screen with tabs, and at the bottom edge on screens without them.
- **Wide windows** follow [the design guide, question 12](README.md#12-tablets-and-foldables).

## Navigation

```
 Today ── S05 (+ S06 when social is on) ── S08 ── S25 ── S09 ── S34 ── S35
 Train ── S11 ── S14, S12, S15, S16, S38 (segment "Trainer")
 You ──── S10 ── S27, S16, S36, S43, S25, S44
 (Coach ─ S54, only when connected)
 over everything: S13 full screen, slides up; minimises into the dock
```

---

# The core loop

## S05 Today

The first tab. Answers: what is next, how is the week, what changed.

```
 Today                          (search)(bell)     only with social on
 ┌───────────────────────────────────────────┐
 │ Next                                       │
 │ Pull day                      5 exercises  │
 │ ▯▯▯▯ ▯▯▯ ▯▯▯ ▯▯▯ ▯▯▯         about 55 min  │  strip, all in pencil
 │ [        Start workout        ]  [Other]   │
 └───────────────────────────────────────────┘
 This week                       6 weeks in a row
  M   T   W   T   F   S   S
 ■■■  ·  ■■■  ·  ▯   ·   ·                        small strips on trained days
 Last workout                        yesterday
 Push day   ▂▅█▆ ▇▇▇ ▅▇▇     58 min  7,420 kg     opens S25
 Since last week
 Bench press, best estimated max  105 → 107.5 kg  opens S19
```

- **Next** is the routine after the last one used in the same folder or program; with Trainer on, its session. "Other" opens a sheet with recent routines and "Empty workout".
- With social on, segments sit under the title: Today, Following, Discover (S06).
- "Since last week" shows one fact, the largest real improvement. No improvement, no section.

| state | |
| --- | --- |
| first day, no routines | "Start a workout" and "Bring my history" fill the card; the rest is hidden |
| history but no routines | "Repeat Push day" from the last workout |
| workout running | the card says "Push day is running" and opens S13; the dock is there too |
| already trained today | "Done for today", with the strip in ink; Start is a neutral button |
| after the first saved workout, no account | one line under the week: "Only on this phone. Back it up" |
| Following: empty | "Follow someone to see their training here", Find people |
| Following: loading, error, offline | as in the rules. The Today segment is never affected |

## S11 Train

```
 Train                                (+)
 [ Routines | Trainer ]
 [        Empty workout        ]
 Recent
 Push day            5 exercises   [Start]
 Strength block (4)                    ˅ …
 Pull day            6 exercises   [Start]
 Legs                5 exercises   [Start]
 My own (2)                            ›
 Explore programs                      ›
```

- **+** opens: new routine, new folder, import a shared link.
- A routine row: name, first exercises in grey, Start. The row opens S14; dots open edit, duplicate, move, share, delete.
- Folders collapse and remember it. Long press sorts; the menu has "Move up" and "Move down".
- Deleting a folder says "Its 4 routines stay".
- Starting while a workout runs asks: continue the running one, or save it and start this.

| state | |
| --- | --- |
| no routines | dashed frame, "Save a workout as a routine, or build one", New routine and Browse programs. Empty workout stays on top |
| free limit reached | + still opens; "New routine" explains the limit and offers Pro or "Edit an old one". Existing routines keep working |
| offline | nothing changes; Explore shows its saved copy |

## S16 Exercise picker and library

```
 Cancel   Add exercises
 [ (search) Search 420 exercises        ]
 [Muscle ˅] [Equipment ˅] [My own]
 Recent
 (fig) Barbell bench press        chest    ☑
 (fig) Incline dumbbell press     chest    ☐
 All, A to Z                              A
 ...                                      ⋮  letter index
 ┌───────────────────────────────────────┐
 │ [Superset]        [  Add 2 exercises  ]│   appears with the first tick
 └───────────────────────────────────────┘
```

- Tapping a row selects; the figure opens S19. When replacing one exercise, a tap picks it at once.
- Search covers names, other names, muscles and equipment, and forgives typing errors.
- Superset appears from two selected exercises.
- As the library (You, Exercises) the same screen has no ticks, shows how often each was done, and a tap opens S19.

| state | |
| --- | --- |
| no results | "Nothing called 'benhc'", close matches, Create exercise with the name filled in |
| filters with no match | "No chest exercises with bands", Clear filters |
| first use | no Recent; "Common" shows 12 basics |
| custom limit | Create explains the limit |
| offline | complete, because the library is on the phone |

## S13 Workout

The gallery page "Logger" shows the parts of this screen working together, with sample data.

```
 ˅  Push day                    23:14   …
 ▂█▇▯ ▯▯▯ ▯▯▯ ▯▯                              strip; tap: list of exercises
 ─────────────────────────────────────────
 (fig) Barbell bench press              …
 (note) Pause on the chest
  Set     kg      Reps   Last
  [W]     40       10    40 × 10       [✓]
   1     82.5       8    (medal) Heaviest [✓]
   2    [82.5]    [ 8 ]  80 × 8        [✓]    next
   3     82.5       8    80 × 7        [ ]
 + Add set                       (note)(clock) 2:30
 ─────────────────────────────────────────
┃(fig) Dumbbell curl                    …     superset rail
┃      A1  (two bells)  One number, two dumbbells
 ...
 [ + Add exercise ]
 ═════════════════════════════════════════
 Barbell bench press
 82.5 kg × 8                  [ ✓ Log set ]   dock
```

- **Tap the time** to pause. **Tap the strip** for a list of all exercises, to jump or sort. **Dots:** duration, volume and sets so far with the body diagram, clock (S22), body weight, workout settings, note, discard.
- **Scrolling:** after a tick the next set comes into view if it is not. In a superset the view follows A1, A2, A1. It never moves while you type or scroll. Can be turned off.
- **Finish** is in the dock when all sets are done, otherwise in the menu and at the end of the list.
- **Minimise** by the arrow or a pull down on the header.
- **Exercise order:** hold the name, all cards collapse to one line, drag.

| state | |
| --- | --- |
| empty workout | the picker opens at once. Cancelling it leaves "Add your first exercise" |
| exercise never done | values are `–`; the first tap on Log set opens the keypad |
| resting, ready, finish | the dock's states |
| record | gold tag and a banner for 4 seconds |
| paused | time and strip grey, "Paused" |
| came back after the app was closed | opens as it was, no question. The rest time is right |
| untouched for 12 hours | sheet: "Still training?" Finish at the last logged set, Continue, Discard |
| rest alerts not allowed | once, before the first rest: what they are for, Allow, Not now |
| 150 sets | "Add set" explains the limit |
| exercise deleted meanwhile | stays in this workout |
| phone storage full | red banner that stays: "This set could not be saved. Free some space." The tick stays open |
| a watch is logging too | small watch sign beside the time; its sets appear here |
| offline | nothing |

**Finish questions**, only when needed, on one sheet:

1. "3 sets are not logged": Log them all, Leave them out, or Go back
2. "You changed the routine. Update Push day?" Update, or Keep as it was. Shows "+1 exercise, −1 set"

No logged set at all: "Nothing is logged yet", with Go back and Discard.

## S23 Saved

The workout is already stored when this appears.

```
                                       Done
 Saved
 Push day                              (edit)
 ▂█▇▆ ▇▇▇ ▅▇▇ ▇▆▅ ▇▇▇
 58 min          7,420 kg         18
 Time ›          Volume           Sets
 (medal) Heaviest bench press   82.5 kg    2.5 kg up
 How was it?  ____________________________
 [ + Photo or video ]
 Who can see it           Only you       ›
 Gym                      None           ›
 Update routine values              ( ✓ )
 Also send to Strava                (   )
 [ Share ]              Not finished? Continue
```

- Every field saves as you change it. **Done** goes to Today. **Share** opens S24.
- Start time and duration open pickers. A date in the past moves the workout in the calendar.
- "Who can see it", gym, and mentions in the text appear only when social is on.
- The upload starts at Done, when the app goes to the background, or after 10 minutes.

| state | |
| --- | --- |
| first workout ever | "Your first workout is saved", and the offer to back it up |
| no record | the line is missing; nothing replaces it |
| media uploading, failed | progress on the picture; a failed one keeps "Try again". The workout does not wait |
| 3 media reached, second video | the add button says why |
| offline | "Will upload when you are online", only if there is something to upload |
| Strava not connected | the row is not shown |

## S24 Share

```
 (x)  Share
        ┌──────────────┐
      ‹ │ Heaviest     │ ›        one card per idea:
        │ bench press  │          record, workout, streak, month
        │ 82.5 kg      │
        │ ▂█▇▆ ▇▇▇     │
        └──────────────┘
             ▬ · ·
 [Light] [Dark] [Clear]      [Post] [Story]
 [ Share ]          Copy text    Save picture
```

- No confetti. The strip draws itself once from the first to the last bar; with reduced motion it is simply there.
- Volume on a card excludes body weight. "Hide weights" is a switch.

| state | |
| --- | --- |
| no record | starts with the workout card |
| photo permission refused | Save explains; Share still works |
| offline | cards are made on the phone; a link needs the network and says so |

---

# Entry

## S01 Splash

A still strip of seven bars on the background colour, shown by the system. Gone within one second.
**Error:** the local database cannot be opened: "Your training could not be opened", with Try again, Export a copy, Contact. It never offers to delete.

## S02 First start

```
 (figure and strip)
 Log your training.
 It works without an account.
 [ Start a workout   ]
 [ Bring my history  ]     opens S51 import
   Sign in
 Terms, Privacy
```

**States:** came from a shared link (the shared item is on top with Save); signed out before ("Sign in" comes first).

## S03 Create account

Apple, Google, or email. The email form asks for email and password, then the username on a second page. Date of birth decides 16 and over, then links to terms and privacy, then Create account.
**States:** each field valid, wrong, checking; username taken, with two free suggestions; email known ("Sign in instead"); under 16 (a friendly stop: logging without an account goes on and the date is not kept); confirmation mail sent, again after 30 seconds; offline, the form stays filled. **After:** "12 workouts are backed up."

## S04 Sign in and reset

Email or username, password with show button, forgot password, Apple, Google.
**States:** wrong (one message for both fields); too many tries, with a time; reset mail sent (the same answer whether the address exists or not); workouts on this phone ("Add them to your account?"); no account yet for this Apple or Google sign-in ("Did you use email before?"); offline.

---

# Social

Off at first. Blocking and reporting exist before any of these ship.

## S06 Discover

Segment of S05. Posts of public profiles, each with Follow. **States:** loading, end of list, nothing yet, error, offline copy. Blocked and hidden people never appear.

## S07 Find people

Search field, then invite link, contacts (explained before asking), suggestions with the reason ("2 in common"). **States:** no results, contacts refused, private profile (Request), already following, offline.

## S08 Notifications

Follow requests on top with Accept and Decline, then by day. A row opens its target. **States:** none yet; target deleted ("This post is gone"); offline copy; push switched off, with a line to turn it on.

## S09 Comments and likes

The post in one line, comments, field above the keyboard. Likes are a second segment. Swipe or menu: reply, copy, report, delete. Comments fold after 6 lines. **States:** none yet; sending; not sent, with "Try again" and the text kept; comment removed; offline, read only.

## S34 Another person's profile

Avatar, name, bio, link, figures, Follow, Compare. Then 12 weeks as bars, shared routines, workouts. Menu: alerts for new workouts, share, report, block. **States:** private (name and figures only, Request); requested; blocked by you (Unblock); not available (also when they blocked you); no workouts; offline.

## S35 Compare

Two avatars, period, workouts, time, volume, muscle split as a radar with both, lifts in common as `PairedBars` with the difference in words. Volume without body weight for both. **States:** nothing in common; one side has no data in this period; no longer visible to you; loading; offline.

## S53 Gym

Picker: search, nearby after permission, "No gym". Page: name, number of members who show themselves, your workouts here, leaderboards per lift, posts. **States:** location refused (search still works); not found (suggest a place); you are hidden here; no entries yet; offline.

---

# Train

## S12 Routine editor

```
 Cancel   New routine            Save
 Name  ______________________
 (fig) Barbell bench press         …
  Set    kg     Reps
  [W]    40      10
   1     80     8–12
 + Add set      (note)  2:30
 [ + Add exercise ]
 5 exercises, 18 sets, about 55 min
```

The same cards as the logger without Last and tick. Tapping the heading "Reps" switches between number and range for that exercise. Save works without a name: "Push day" is suggested from the muscles.
**States:** empty (picker opens); 150 sets reached; unsaved changes; free limit on Save (keeps the draft); exercise archived (marked, still works); changed on another device meanwhile (the later one wins, the other is kept).

## S14 Routine

Name, strip in pencil, figures (exercises, sets, usual time), Start fixed at the bottom, exercises with read-only sets, history of this routine as a line chart of volume. Menu: edit, duplicate, move, share, delete. **States:** never done (no chart); workout running (Start becomes "Continue Pull day"); shared by someone (Save instead of edit, no weights).

## S15 Explore programs

Filters for level, goal, equipment and days. Program cards with name, days a week, equipment and week strip. Detail: weeks, each day as a routine, Save as folder. **States:** no match; saved already; offline (list and opened details stay readable). A program may exceed the free routine limit, and says so.

## S17 Set sheet

Working set, warm-up, drop set, to failure, each with one sentence, then Delete set. Shown in the gallery. **States:** current type ticked; deleting a logged set offers Undo.

## S18 Exercise menu

Sort, replace, superset (pick partners, or leave), add warm-ups, rest time, note and pinned note, per hand or total (dumbbells), RPE on or off, body weight (where it counts), remove. Items that do not fit the exercise are missing, not grey. **States:** in a superset; warm-ups locked; removing asks if sets are logged, otherwise offers Undo.

## S19 Exercise

Segments Progress, History, How to. Ranking only with social on and only for ranked lifts.

- **Progress:** metric chips, large value, line chart, periods; records; best weight for each rep count as a table; strength level.
- **History:** workouts with this exercise, sets in ink, records marked.
- **How to:** figure in both poses, muscles on the body diagram, steps, common mistakes, pinned note.

**States:** never done (opens on How to; Progress says what will appear); one workout (values, no line); longer periods locked; ranking empty; video loading or offline (the drawing stays); custom exercise without media.

## S20 Own exercise

Name, type (with an example row for each), equipment, main and other muscles on the body diagram, photo or video, per hand or total. **States:** type fixed after saving, with "Duplicate to change the type"; name exists already (allowed, with a hint); limit reached; media too long; deleting one with history archives it and says so.

## S21 Plate calculator

Sheet over the keypad. Target with `+` and `−`, `PlateBar`, "each side: 25, 20, 15, 1.25", bar chips, plates on hand with counts. Use puts the value into the set. **States:** exact; not possible (nearest below and above as two buttons); lighter than the bar; no plates chosen; kg and lb plates mixed.

## S22 Clock

Sheet with Timer and Stopwatch. Large time, start, pause, reset; timer with 1, 3, 5 and 10 minutes. It keeps running when closed and shows as a chip in the workout header. **States:** running, paused, finished; a rest running as well (both visible, rest keeps the dock).

## S25 Workout

Title, date, strip, figures, media, note, muscles as `SplitBars` and body diagram, exercises with sets, heart rate. Fixed at the bottom: Repeat. Menu: edit, save as routine, share, who can see it, delete.
**States:** own; someone else's (author, like, comment, Repeat, Save routine, report); only you; two versions (grey banner, Compare); heart rate missing or hidden; exercise deleted; hidden by moderation, with the reason; not available; offline.

## S26 Edit workout

The logger with title, date and duration on top; no rest, no dock. Save in the header. **States:** unsaved changes; recalculating ("Records were updated", with what changed); 150 sets; a date in the future is refused; changed elsewhere.

---

# Trainer

Switched off until an expert has reviewed its rules (decision D24).

## S38 Trainer

Segment of S11. Next session as on Today with Start; this week; progress; program; settings. **States:** not set up (what it does, what it asks, Set up); locked; missed two weeks or more ("A lighter restart is ready"); program finished; session running. Works offline.

## S39 Set-up

One question a page with `OptionCard`, progress as a strip filling with ink, Back keeps answers. Last page: health notice, confirmed by hand. Then a summary with everything editable. **States:** suggested answers; "Prefer not to say" where it is personal; closed midway continues later; no program possible with this equipment (says which answer to change); a health answer that needs a doctor first stops kindly.

## S40 Next session and program

Body diagram, number of sets, time, the reason in one line ("Bench press up 2.5 kg: you reached 12 reps in every set"). Exercises with trend and range. Menu: sort, swap (four choices, today or always), never suggest, remove. Program view: all sessions; skip, change order. **States:** deload week (named, with why); injury warning; swapped; skipped; nothing suitable left.

## S41 Progress

Planned against done weeks, time, volume, sets per muscle with target band, exercises going up, holding or down, body weight. **States:** fewer than two weeks (what will appear); after a restart (older program as dashes); locked.

## S42 Trainer settings

Two groups: "Changes the next session" and "Starts a new program". The second asks and says what happens to progress. **States:** changed, not yet used; restart confirm; injuries with notice.

---

# You and progress

## S10 You

```
 You                         (share)(gear)
 (M) Morgan Reyes            142 workouts
 Only on this phone. Back it up               only if true
 Hours per week  ▂▄▆▅▇▆▇▅▆▇█▃
 Statistics ›   Exercises ›   Body ›   Calendar ›
 Workouts                          (search)
 Push day   Saturday 26 December   ▂█▇▆ ▇▇▇
 ...
```

**States:** new (no chart; Start a workout, Bring my history); no account (the name is "You"); "2 workouts waiting to upload"; upload failed, with the reason and Try again; two versions of an item.

## S27 Statistics

Last 7 days on the body diagram with sets, then rows with their latest value: sets per muscle, balance, main lifts, month, year. **States:** no workouts; nothing in the last 7 days (says when you last trained); locked rows open and explain.

## S28 Sets per muscle

Period, group by week or month, `LineChart` with up to four muscles, list of muscles with totals and ticks. With four ticked, the others are disabled: "Four at a time". The target band can be shown. **States:** locked; no sets in the period; none ticked.

## S29 Balance, chart

Radar now against before, four totals with change, period. **States:** no earlier period (no dashes, says so); no data.

## S30 Balance, body

Body diagram front and back, week arrows, muscles with sets. Tapping a row outlines the muscle, and the other way round. **States:** empty week; current week marked "so far"; future not reachable.

## S31 Main lifts and ranking

Your most trained lifts with counts and best; ranking among people you follow, by lift. **States:** no lifts; nobody else has it; you are hidden; signed out or social off (own lifts only); offline copy.

## S32 Month

The month as title with arrows, days as calendar, totals with change, records, muscle split, top exercises, photos, Share. **States:** no workouts that month; first month (no change shown); current month "so far"; photos go on a share card only if you pick them.

## S33 Year

Eight pages to step through by tap or button, no timer: strip of the year, hours, heaviest week, top lift, records, muscles, streak, share. **States:** fewer than 10 workouts (a one-page version); year not over; reduced motion (no transitions); every page also as text.

## S36 Body

Weight as line chart with a 7-day average, chips for other measures, photos as a private strip, entries. Weight gain and loss are both neutral in colour. **States:** empty (Add, or connect health); one entry; locked measures; photos behind Face ID if switched on; values from the health service are marked.

## S37 Add measures and photo

Date, fields with the last value in pencil, front, side and back photo. Camera with the last photo as overlay, strength slider and timer. Says here that photos stay on the phone unless backup is on. **States:** an entry exists for that date (edits it); value far from the last one ("Is 18.0 kg right?"); camera refused; compare two dates; delete.

## S43 Calendar

Months downwards, weeks with a tick when counted; streak and days since the last workout on top; views month and year. A day opens its workout, or "Log a workout here" for a past day. Share. **States:** nothing yet; planned days from Trainer in dashes; several workouts on a day; first weekday changed; future not tappable.

---

# Settings, money, outside

## S44 Settings

Groups: Training (S45, S46, S52), You (S47, S48), Connections (S50, S51), Pro (S49), Help (S59). Search on top. **States:** no account (Create account first, no account rows). Version and licences at the end.

## S45 Workout settings

Default rest, last time from (any workout, this routine), count warm-up sets, RPE, keep the screen on, follow the next set, record banners, later sets follow, plate calculator, stopwatch in the row, warm-up steps. Each says what it does in one sentence. **States:** changing "count warm-up sets" says "Past totals and records change" and shows progress; opened in a workout it is a sheet and applies at once.

## S46 Sounds

Rest sound with preview, volume for rest, tick and record (high, normal, low, off), vibration. **States:** phone on silent or in Focus (says what will still be heard); notifications refused.

## S47 Account

Photo, name, username, bio, link; email, password, sign-in methods; birth date and sex, both with why and "Prefer not to say"; notifications by kind; sign out; delete account. **States:** username taken; new email to confirm; signing out with waiting uploads warns. **Delete:** type the username, warning about a running subscription, export offered first; it cannot be undone.

## S48 Privacy

Social on or off, private profile, who sees new workouts, heart rate, gym pages, suggestions, blocked people. Each row says who can see what now. **States:** switching to private keeps followers, with "Review followers"; switching social off hides everything at once; old workouts keep their setting, with "Change all"; offline, privacy changes need the network and say so.

## S49 Pro

```
 (x)  Pro
 What stays free: logging, history, all your data
 With Pro: (list, each with the free limit)
 (•) Yearly      €00.00      €0.00 a month
 ( ) Monthly     €0.00
 ( ) Lifetime    €00.00      once
 [ Continue ]
 Renews every year until cancelled.
 Restore, Terms, Privacy
```

Never shown during a workout and never before the first saved one. Prices are not decided. **States:** loading prices; store not reachable; buying; waiting for approval by a parent or the bank; bought; already Pro (plan, renewal date, manage); lapsed (nothing is deleted; what is limited now); trial with its end date; restore found nothing.

## S50 Connections

Apple Health or Health Connect, Strava, heart rate sensor. Each row: what is read, what is written, last sync. **States:** not connected, asking, partly allowed, connected, access withdrawn, failed with the reason, not available on this device. Strava is connected per phone, because its key never leaves it (decision D26). Disconnecting says that data already sent stays there.

## S51 Import and export

**Import:** choose app or file, how to get the file, preview ("214 workouts, 38 exercises, 5 need matching"), match unknown exercises, Import, result with Undo. **Export:** workouts and body data as CSV, everything as JSON. **States:** wrong file, naming what was expected; partly readable, with a list of skipped rows; imported before; unclear units ask; large file with progress; undo later from this screen; both work offline. The source app's name appears only here.

## S52 Units, look, language

Weight, distance, body measures, first weekday, decimal sign; light, dark, system; language. **States:** changing units shows an example ("100 lb stays 100 lb"); a language that is not complete says so.

## S54 Coach

Fourth tab once connected: coach on top, notes, next assigned workout with Start, chat. The coach sees only what you allow, listed here. **States:** invited, connected, ended (assigned routines stay); no workouts assigned; message not sent; offline (read only); report and block as elsewhere.

## S55 Lock screen and notification, S56 Widgets, S57 Watch

See [surfaces.md](surfaces.md).

## S58 Shared link, on the web

Mobile page of the workout, routine, folder or profile: title, strip, figures, exercises; no weights in routines. Open in the app, or get it. Uses `tokens.css`. No tracking. **States:** no longer shared (the same page as for unknown links); private; wide window with two columns; readable without JavaScript.

## S59 Help

Search, common questions, write to us (with a switch for technical details and a preview of them), wishes, licences, version. **States:** offline (questions are in the app, a message waits as a draft); sent; Trainer health notice.
