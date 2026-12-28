# Screens

A layout for each screen S01 to S59. The core loop comes first and in most detail. Components: [components.md](components.md). Lock screen, widgets and watches: [surfaces.md](surfaces.md).

**These layouts follow the original (decision D46, 2026-12-29).** Structure, order of parts, set rows and steps match what [recon.md](../recon.md) and the [layout notes](../screens/README.md) describe, so someone who knows the original finds everything where they expect it. Colours, type, icons, drawings and every word are ours. Where a section below is silent about a part, follow the layout notes, not our own idea. Where the original was never seen, follow the section.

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
- **A running workout** shows the minimised workout bar on every screen with tabs, and at the bottom edge on screens without them.
- **Wide windows** follow [the design guide, question 12](README.md#12-tablets-and-foldables).

## Navigation

```
 Home ─── S05 (title menu: Following, Discover S06) ── S07 ── S08 ── S25 ── S09 ── S34 ── S35
 Train ── S11 (title menu: Workouts, Trainer S38) ── S13, S14, S12, S15, S16
 You ──── S10 ── S27, S16, S36, S43, S25, S44
 (Coach ─ S54, between Train and You, only when connected)
 over everything: S13 full screen, slides up; minimises to a bar above the tabs
```

---

# The core loop

## S05 Home

The first tab: a feed of workouts, newest first.

```
 Home ˅                          (search)(bell)
 ┌───────────────────────────────────────────┐
 │ (M) Morgan Reyes                        …  │
 │     Yesterday, 18:20                       │
 │ Push day                                   │
 │ Time       Volume       Records            │
 │ 58 min     7,420 kg     2                  │
 │ (photo, video or muscle picture, swipe)    │
 │ (fig) 4 sets Barbell bench press           │
 │ (fig) 3 sets Dumbbell curl                 │
 │ (fig) 3 sets Pull-up                       │
 │ 2 more exercises                           │
 │ (like) 4     (comment) 1     (share)       │
 └───────────────────────────────────────────┘
 People to follow            (carousel, after a few posts)
```

- The title is a menu: Following, Discover (S06). A post opens S25, its author S34.
- **Until social exists or is switched on**, the feed holds your own workouts. The title menu, search, bell, like and comment are missing, not grey. Share stays.
- Nothing here depends on an account.

| state | |
| --- | --- |
| no workouts yet | "Your workouts appear here", Start a workout (goes to Train), Bring my history |
| after the first saved workout, no account | one line above the feed: "Only on this phone. Back it up" |
| Following, nobody followed | your own workouts, then Find people |
| loading, error, offline | own workouts never wait. For other people's, as in the rules |

## S11 Train

```
 Train ˅
 [ +  Empty workout                        ]     full width
 Routines                           (new folder)
 [ New routine      ] [ Explore            ]     two halves
 ˅ My routines (3)                        …
 ┌───────────────────────────────────────────┐
 │ Pull day                               …  │
 │ Deadlift, Pull-up, Bent-over barbell row  │     at most two lines, grey
 │ [             Start routine             ] │     full width
 └───────────────────────────────────────────┘
 ┌ Legs ...                                  ┐
 › Strength block (4)                     …
```

- The title is a menu: Workouts, Trainer (S38).
- The card opens S14; Start opens S13; dots: share, duplicate, edit, move, delete.
- Folders collapse and remember it. Long press sorts; the menu has "Move up" and "Move down".
- Deleting a folder says "Its 4 routines stay".
- Starting while a workout runs asks: continue the running one, or discard it and start this. Discarding asks again if sets are logged.

| state | |
| --- | --- |
| no routines | the two buttons stay; under them "No routines yet" with one line on what a routine is |
| free limit reached | "New routine" explains the limit and offers Pro or "Edit an old one". Existing routines keep working |
| offline | nothing changes; Explore shows its saved copy |

## S16 Exercise picker and library

```
 Cancel   Add exercises         Create
 [ (search) Search 420 exercises        ]
 [ All equipment ˅ ] [ All muscles ˅     ]      two halves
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
- Superset appears from two selected exercises. Own exercises are a choice in the equipment filter's sheet and a section of the list.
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
 ˅  Push day                 (clock)  [Finish]
 Time        Volume       Sets      (body)
 23:14       2,140 kg     6          front and back, small
 ─────────────────────────────────────────────
 (fig) Barbell bench press                  …
 Add a note
 (timer) Rest 2:30
  Set   Last         kg      Reps      ✓
  [W]   40 × 10      40       10      [✓]       logged rows are tinted
   1    (medal) Heaviest 82.5  8      [✓]       across the full width
   2    80 × 8      [82.5]  [ 8 ]     [ ]
   3    80 × 7       82.5     8       [ ]
 [ +  Add set                                ]
 ─────────────────────────────────────────────
┃(fig) Dumbbell curl                        …     superset rail
 ...
 [ +  Add exercise                           ]    primary
 [ Settings        ] [ Discard workout       ]
 ═════════════════════════════════════════════
  [−15]        1:46         [+15]  [ Skip ]       only while resting
```

- **Header:** minimise, name, clock (S22), Finish. Finish is always there.
- **Figures** stay under the header while the list scrolls. Tapping the body opens it large.
- **Set rows** are all the same height. Tick at the end of the row logs the set; the row is tinted and the rest starts.
- **Rest bar** at the bottom, only while resting. Tapping the time opens a picker. When it ends it says so once and leaves.
- **Set number** opens S17, **Reps** heading does nothing here, **name** opens S19, **dots** open S18.
- **Scrolling:** after a tick the next set comes into view if it is not. In a superset the view follows A1, B1, A2. It never moves while you type or scroll. Can be turned off.
- **Minimise** by the arrow or a pull down on the header.
- **Exercise order:** S18, "Sort", or hold the name: all cards collapse to one line, drag.

| state | |
| --- | --- |
| empty workout | icon, "Add your first exercise", then the same buttons |
| exercise never done | Last is `–`, values are empty; ticking an empty set opens the keypad |
| resting | the rest bar; time also in the keypad's top row while typing |
| all sets logged | nothing special; Finish is where it always is |
| record | gold tag in the row and a banner for 4 seconds |
| paused | Time is grey, "Paused"; tap Time to pause or go on |
| came back after the app was closed | opens as it was, no question. The rest time is right |
| untouched for 12 hours | sheet: "Still training?" Finish at the last logged set, Continue, Discard |
| rest alerts not allowed | once, before the first rest: what they are for, Allow, Not now |
| 150 sets | "Add set" explains the limit |
| exercise deleted meanwhile | stays in this workout |
| phone storage full | red banner that stays: "This set could not be saved. Free some space." The tick stays open |
| a watch is logging too | small watch sign beside the time; its sets appear here |
| offline | nothing |

**Finish questions**, only when needed, on one sheet before S23:

1. "3 sets are not logged": Log them all, Leave them out, or Go back
2. "You changed the routine. Update Push day?" Update, or Keep as it was. Shows "+1 exercise, −1 set"

No logged set at all: "Nothing is logged yet", with Go back and Discard.

## S23 Save workout

Between Finish and the saved workout. **Nothing is lost here:** the workout in progress stays stored until Save has finished, also if the app is killed on this screen.

```
 ‹  Save workout                       [Save]
 Push day                                          title field
 Time          Volume         Sets
 58 min        7,420 kg       18
 When          Today, 18:20                  ›
 [ + Photo or video ]
 How was it?  ____________________________
 Who can see it              Only you        ›
 Gym                         None            ›
 Send to Strava                          (   )
 Update routine values                   ( ✓ )
 Discard workout                                   red, last
```

- Back returns to S13 with everything as it was. **Save** opens S24.
- Time and When open pickers. A date in the past moves the workout in the calendar.
- "Who can see it", gym, and mentions in the text appear only when social is on.

| state | |
| --- | --- |
| no title | the routine's name, or one from the muscles and time of day |
| media uploading, failed | the workout does not wait; a failed one keeps "Try again" on S25 |
| 3 media reached, second video | the add button says why |
| offline | saves as always; uploads later |
| saving fails | red banner, everything stays on the screen |
| Strava not connected | the row is not shown |

## S24 After saving

```
 Well done
 That was workout 142
        ┌──────────────┐
      ‹ │ Heaviest     │ ›        one card per idea:
        │ bench press  │          records, workout, streak, muscles
        │ 82.5 kg      │
        │ ▂█▇▆ ▇▇▇     │
        └──────────────┘
             ▬ · ·
 [Light] [Dark] [Clear]      [Post] [Story]
 (share targets in a row)   Copy text   Save picture
 [               Done               ]
```

- **Done** goes to Home, where the workout is on top. Sharing the same workout later, from S25, opens this without the two top lines.
- The card draws itself in once; with reduced motion it is simply there. The strip lives on these cards.
- Volume on a card excludes body weight. "Hide weights" is a switch.

| state | |
| --- | --- |
| first workout ever | "Your first workout is saved", and the offer to back it up |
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

The other choice in Home's title menu. Posts of public profiles, each with Follow. **States:** loading, end of list, nothing yet, error, offline copy. Blocked and hidden people never appear.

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
 Add a note
 (timer) Rest 2:30
  Set    kg     Reps ˅
  [W]    40      10
   1     80     8–12
 [ + Add set                    ]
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

Warm-up, working set, to failure, drop set: letter in front, help sign behind that explains it. Delete set is last, in red. Shown in the gallery. **States:** current type ticked; deleting a logged set offers Undo.

## S18 Exercise menu

Sort, replace, superset (pick partners, or leave), add warm-ups, rest time, note and pinned note, per hand or total (dumbbells), RPE on or off, body weight (where it counts), remove. Items that do not fit the exercise are missing, not grey. **States:** in a superset; warm-ups locked; removing asks if sets are logged, otherwise offers Undo.

## S19 Exercise

Tabs Summary, History, How to. Ranking only with social on and only for ranked lifts.

- **Summary:** figure on top, name, muscles; line chart with its latest value large; metric chips that scroll sideways; periods; records with a medal; best weight for each rep count as a table; strength level.
- **History:** workouts with this exercise, sets in ink, records marked.
- **How to:** figure in both poses, muscles on the body diagram, steps, common mistakes, pinned note.

**States:** never done (opens on How to; Summary says what will appear); one workout (values, no line); longer periods locked; ranking empty; video loading or offline (the drawing stays); custom exercise without media.

## S20 Own exercise

Name, type (with an example row for each), equipment, main and other muscles on the body diagram, photo or video, per hand or total. **States:** type fixed after saving, with "Duplicate to change the type"; name exists already (allowed, with a hint); limit reached; media too long; deleting one with history archives it and says so.

## S21 Plate calculator

Sheet over the keypad. Target with `+` and `−`, `PlateBar`, "each side: 25, 20, 15, 1.25", bar chips, plates on hand with counts. Use puts the value into the set. **States:** exact; not possible (nearest below and above as two buttons); lighter than the bar; no plates chosen; kg and lb plates mixed.

## S22 Clock

Sheet with Timer and Stopwatch. Large time, start, pause, reset; timer with 1, 3, 5 and 10 minutes. It keeps running when closed and shows as a chip in the workout header. **States:** running, paused, finished; a rest running as well (both visible, rest keeps the dock).

## S25 Workout

Author and date, title, note, figures, media, muscles as `SplitBars`, then every exercise with its sets, medals beside the set. Heart rate. Menu: edit, repeat, save as routine, share, who can see it, delete.
**States:** own; someone else's (author, like, comment, Repeat, Save routine, report); only you; two versions (grey banner, Compare); heart rate missing or hidden; exercise deleted; hidden by moderation, with the reason; not available; offline.

## S26 Edit workout

The logger with title, date and duration on top; no rest. Save in the header. **States:** unsaved changes; recalculating ("Records were updated", with what changed); 150 sets; a date in the future is refused; changed elsewhere.

---

# Trainer

Switched off until an expert has reviewed its rules (decision D24).

## S38 Trainer

The other choice in Train's title menu. A large next-session card with Start; the week as numbered dots; entries for progress and program; settings. **States:** not set up (what it does, what it asks, Set up); locked; missed two weeks or more ("A lighter restart is ready"); program finished; session running. Works offline.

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
 You                          (edit)(share)(gear)
 (M)  Morgan Reyes
      Workouts    Followers    Following
      142         –            –                 the last two only with social on
 Only on this phone. Back it up                  only if true
 3 h this week                      Last 3 months ˅
 ▂▄▆▅▇▆▇▅▆▇█▃                                    bars, one a week
 [Time] [Volume] [Reps]
 [ Statistics      ] [ Exercises          ]
 [ Measures        ] [ Calendar           ]      two by two
 Workouts
 (posts as on Home, without the author)
```

**States:** new (no bars; the four buttons stay, "No workouts yet" below); no account (the name is "You"); "2 workouts waiting to upload"; upload failed, with the reason and Try again; two versions of an item.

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
