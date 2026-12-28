# Lock screen, notification, widgets, watches

Design for S55 to S57, within the limits in [architecture.md](../architecture.md#system-surfaces). They use the generated constants `LogTokens.swift` and `LogTokens.kt`. **Nothing here is built yet**; they come with milestones M6, M10 and M11.

## Rules for all of them

- They read a small snapshot and send commands. They never touch the database.
- Pencil and ink hold here too: outline for planned, solid for done.
- A button that was tapped shows its result at once ("Logged"), before the app confirms.
- Rest is a system countdown to the end time, so it is right even if the app is closed.
- Exercise names shorten in the middle. Weight and reps are never shortened.
- **Privacy:** a setting hides weights on the lock screen and in widgets. It then says "Set 2 of 4".
- An old snapshot says so ("Open the app to update") instead of showing wrong numbers.

## S55 iPhone: Live Activity

Black background, white figures, so it is readable on any wallpaper. At most 4 KB, so it carries this set, the next one, the rest end time and up to 30 strip bars.

**Lock screen, next set**

```
 ┌──────────────────────────────────────────────┐
 │ Barbell bench press              Set 2 of 4  │
 │ 82.5 kg × 8                       [ ✓ Log ]  │
 │ ▂█▯▯ ▯▯▯ ▯▯▯ ▯▯                      23:14   │
 └──────────────────────────────────────────────┘
```

**Lock screen, resting**

```
 ┌──────────────────────────────────────────────┐
 │ 1:46                   [−15]  [+15]  [Skip]  │   rest colour
 │ Next: 82.5 kg × 8, Barbell bench press       │
 │ ▂██▯ ▯▯▯ ▯▯▯ ▯▯                      23:14   │
 └──────────────────────────────────────────────┘
```

| | |
| --- | --- |
| phone locked | **Buttons work only once the phone is unlocked**; with Face ID a glance is enough. So the time and the next set must answer everything without a touch. A small open lock is not drawn; the system shows its own |
| rest over | "Ready", in white, with the Log button; the alert comes from the notification |
| all done | "All sets logged", totals, Open |
| always-on display | no fill, outlines only, minutes and seconds as the system allows |
| 8 hours reached | the last state is "Open the app to continue"; the workout is safe |
| not allowed by the person | nothing is shown; the rest notification still comes |

**Dynamic Island**

| size | start side | end side |
| --- | --- | --- |
| minimal | rest time, or the set number | |
| compact | figure of the exercise | rest time in rest colour, or `2/4` |
| expanded | exercise, `82.5 kg × 8` | rest time; below: Log, or −15, +15, Skip |

**VoiceOver:** "Barbell bench press, set 2 of 4, 82.5 kilograms, 8 reps. Log set, button." **Large text:** the strip goes first, then the running time. **Watch:** the Smart Stack shows name, weight and reps, and the rest time.

## S55 Android: workout notification

A live update must use a standard template: title, text, progress, up to three actions, no layout of our own.

| | next set | resting |
| --- | --- | --- |
| title | `82.5 kg × 8` | `1:46 rest`, counted by the system |
| text | Barbell bench press, set 2 of 4 | Next: 82.5 kg × 8 |
| progress | one segment per exercise, one point per set; done is solid | the same |
| chip in the status bar | `2/4` | the rest time |
| colour | neutral | rest |
| actions | Log set, Open | −15, +15, Skip |

- With more than 12 exercises the segments become one bar.
- **Older Android:** an ordinary ongoing notification with the same words and a plain progress bar.
- **Swiped away** (allowed on Android 14 and later): it returns with the next set or rest; the workout goes on.
- **Notifications refused:** the workout works; S13 explains once what is missing.
- **TalkBack:** the title and text form one sentence; actions have full names, "15 seconds less rest".

## Rest alert, both

"Rest is over. 82.5 kg × 8, Barbell bench press." One notification with Log set and "+1 minute". It is replaced, never stacked.

## S56 Widgets

Nine, as in `features.csv`. Small is 2 × 2, medium 4 × 2, large 4 × 4. Background `surface`, no pictures, no advertising.

| widget | sizes | shows | tap |
| --- | --- | --- | --- |
| Quick start | small, lock screen | "Empty workout" and a plus | starts S13 |
| Routine | small, medium | chosen routine, its strip in pencil, days since | starts it |
| Folder | medium, large | up to 4 or 8 routines | starts that one |
| Routine of the day | small, medium | the next session from the running program | starts it |
| Streak | small, lock screen | weeks in a row, this week's days | S43 |
| Rest days | small, lock screen | days since the last workout, neutral wording | S05 |
| Calendar | medium, large | month grid, trained days solid | S43 |
| Weekly totals | small, medium | workouts, hours, volume; last week in pencil | S27 |
| Weekly chart | medium, large | 8 or 12 bars, this week in ink | S27 |

| state | |
| --- | --- |
| no data yet | what will be here, "Start a workout" |
| workout running | every start widget turns into "Push day is running", with the rest time |
| routine deleted | "Choose a routine" |
| signed out | still works; the data is on the phone |
| tinted or one-colour mode | pencil and ink already work without colour |
| large text | fewer rows, never smaller letters |
| picture in the gallery of widgets | sample data |

## S57 Apple Watch

Black, one thing per screen, figures as large as the case allows. Smallest case: 40 mm.

```
 Routines            Next set            Editing             Resting
 ┌────────────┐     ┌────────────┐     ┌────────────┐     ┌────────────┐
 │ Pull day   │     │ Bench 2/4  │     │ Weight     │     │    1:46    │
 │ next       │     │ 82.5 × 8   │     │  ▲         │     │ ring empties│
 │ Push day   │     │ last 80 × 8│     │ 82.5  kg   │     │ 82.5 × 8   │
 │ Empty      │     │ [   Log   ]│     │  ▼   [Reps]│     │ −15 +15 ›| │
 └────────────┘     └────────────┘     └────────────┘     └────────────┘
```

- **Crown** changes the value in the real steps: 2.5 kg, 5 lb, the next dumbbell. Tap the value to choose weight or reps. Speaking a number also works.
- **Double tap** (thumb and finger, from Series 9) logs the set or skips the rest.
- **Pages:** exercises on the left, set in the middle, heart rate, time and End on the right.
- **Long press on Log:** warm-up, drop, failure, RPE.
- **Vibration** marks 10 seconds before the end and the end of rest. Ticks give one light tap.
- **Always-on:** time and next set as outlines.

| state | |
| --- | --- |
| no routines yet | "Empty workout", and "Routines come from the phone" |
| phone out of reach | works alone; small sign on the time page; sends later |
| both logging | the later value of a field wins; a changed set flashes once |
| heart rate refused | the page is missing; the rest works |
| workout ends | Save, Continue, Discard. After saving: time, sets, records, strip |
| low battery | asks once to turn off heart rate |
| add an exercise | from recent ones, or by speaking |

**VoiceOver:** each page is one sentence and its buttons. **Large text:** last time goes first. **Complications:** days since training or streak (circle), next routine (rectangle), rest time during a workout.

## S57 Wear OS

The same four screens with Compose for Wear: round layout, crown or bezel for values, a large button at the bottom edge. **Tile:** next routine with Start, or the running workout. **Ongoing activity** shows the rest time on the watch face. **Not supported:** a Wear OS watch paired with an iPhone; the app is then not offered.

## To prove in Stage 4 and later

| assumption | when |
| --- | --- |
| strip, text and times stay under 4 KB with long names in Greek or Thai | M6 |
| the progress template shows segments clearly on a Samsung phone | M6 |
| one glance is enough to unlock before the thumb lands on Log | M6, on a real phone |
| 40 mm fits `102.5 × 12` at the size drawn here | M10 |
