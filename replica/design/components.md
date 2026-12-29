# Components

All 26 component types from [recon.md](../recon.md), plus six of our own. Code: `packages/design/src`. Gallery: see [README.md](README.md#see-it).

**Status:** *built* means it is in the package and the gallery. *Part* means the listed piece comes in Stage 4 with the screen that needs it.

A component draws and reports touches. What needs the real app also comes in Stage 4, to the rules written here: sounds and vibration, saving, scrolling the edited row into view, moving screen reader focus, spoken rest time, value limits, hardware keyboard, Undo, and the timing of banners.

## Rules for every component

Listed once here; the blocks below name only what differs.

| topic | rule |
| --- | --- |
| touch | at least 44 × 44 points, through `Press`. A smaller drawing gets a larger touch area |
| pressed | a darker background, at once. No scaling, no ripple |
| focus | 2-point ring in `focus`, for keyboards and switch control |
| disabled | half strength, still announced as unavailable. Say nearby why, if it is not obvious |
| loading | keeps its size and its label; announces "working" |
| screen readers | role, label, value and state on one element. Icons are hidden; the control carries the label. Every swipe or drag has an action or a button that does the same |
| large text | from scale 1.5 (`large`), rows become stacks and texts wrap. Nothing is cut off except names in one-line bars, which are read out in full. Icons grow by 1.4 |
| reduced motion | the end state appears at once |
| colour | never the only sign. Always with weight, shape, icon or word |
| direction | start and end, never left and right. Numbers, charts and keypad digits keep their order |
| text | from translation files; allow 30% more length |

## The three that decide everything

### 1. Set row — `SetRow`, `SetTableHead` · built

```
 Set   Last             kg      Reps
 [W]   40 × 10          40       10       [✓]     done: bold, tinted across the row, solid tick
  1    (medal) Heaviest 82.5      8       [✓]     record: tag replaces last time
  2    80 × 8           82.5      8       [ ]     planned: light grey, thin outline
  3    80 × 7          [87.5]     8       [ ]     being typed: ring
```

Same order as in the original: set, last time, values, tick (D46). All rows are 48 points high.

| variant | differences |
| --- | --- |
| active (S13) | everything |
| edit (S26) | all rows start as done; unticking is possible |
| routine (S12) | no Last, no tick. Reps may be a range: `8–12` |
| read-only (S14, S25) | no Last, no tick, no fields, ink values |

**Columns** (`columnsFor`)

| exercise type | fields |
| --- | --- |
| weight and reps | weight, reps, (RPE) |
| reps only | reps, (RPE) |
| bodyweight plus weight | Added kg, reps, (RPE) |
| bodyweight minus assistance | Assist kg, reps, (RPE) |
| duration | time |
| weight and duration | weight, time |
| distance and duration | distance, time |
| short distance and weight | weight, distance |
| steps or floors | count, time |

RPE appears only when switched on, only with reps, never in a routine. One dumbbell: the heading says "kg per hand".

**Layouts** (`tableLayout`)

| layout | when | looks like |
| --- | --- | --- |
| table | normal | as above |
| under | Last would get less than 64 points, for example RPE on a 320-point phone or a stopwatch beside two values | last time below the values |
| blocks | text scale 1.5 and up | one outlined block per set: name, last time and tick on top, then one line per field |

**States**

| state | look | screen reader |
| --- | --- | --- |
| planned | regular weight, `pencil`, thin outline | "Set 3, kg: 82.5, not logged yet" |
| done | bold, `ink`, the whole row on `done-row`, solid tick | checkbox, checked |
| focused | 2-point ring; typed digits turn bold | keypad title says the field |
| invalid | red outline and red value. Not possible: above 1,000 kg, reps above 999, 0 reps unless the set is to failure | "2000, check this value" |
| empty | `–` | "empty" |
| first time | Last stays blank | "First time" |
| record | gold tag with medal and one word: Heaviest, Best set, Best max, Most reps, Longest | "Record" |
| warm-up, failure, drop | framed W, F or D in place of the number, own colour | "Warm-up set" |
| swiped | red area with a bin; release past halfway deletes, with Undo for 5 seconds | tick has the action "Delete set" |
| timed set | play and pause button after Last until the set is logged; the time runs in the field | "Start stopwatch" |

**Touch:** number opens the set sheet (S17); value opens the keypad; tick logs. All are at least 44 wide and as high as the row.

**Ticking:** colour first, within 80 ms, then the tick grows from 70% in 140 ms, one light vibration, the sound if on. Saving happens before the colour changes, on the phone. Unticking needs no question and stops the rest only if it belongs to that set.

**Speed:** `memo`, stable callbacks. A tick redraws one row, the figures on top and the rest bar.

**Tokens:** surface, done-row, ink, pencil, record, focus, danger, `figure*` · **Used on** S12, S13, S14, S25, S26

### 2. Numeric keypad — `Keypad` · built

```
 kg            [Last 80 × 8] [Plates]  (v)
 [ 1 ] [ 2 ] [ 3 ]  [ +2.5 ]
 [ 4 ] [ 5 ] [ 6 ]  [ −2.5 ]
 [ 7 ] [ 8 ] [ 9 ]  [ Next ]
 [ . ] [ 0 ] [ ⌫ ]  [ Log  ]
```

| field | step | special |
| --- | --- | --- |
| weight | smallest real jump: 2.5 kg, 5 lb, or the next dumbbell or plate the person owns | Plates for barbells; at most 2 decimals |
| reps | 1 | no decimal key |
| rep range (routine) | 1 | two fields, From and To. **Part:** Stage 4, with S12 |
| time | 5 s | digits fill from the right |
| distance | 0.1 km or mi, 5 m or yd | |
| steps, floors | 10 | |
| RPE | – | eight keys with words, and "No RPE" |

- **States:** fresh (next digit replaces), typing (digits append), resting (time in the top row), last field (no Next), editing a logged set (Log reads Done), routine editor (Log reads Done).
- **Opening:** the edited row scrolls to at least 16 points above the keypad. The keypad covers the rest bar in the same place, with no slide for later fields.
- **Leaving:** the arrow, Log, or a tap elsewhere. All keep what was typed. Android's back button closes the keypad first.
- **Hardware keyboard:** digits, `.` or `,`, Tab for Next, Return for Log, Escape to close.
- **Screen reader:** opening moves focus to the title, "Weight, kg per hand, 82.5". Each key press reads the new value. Closing returns focus to the field.
- **Large text:** the keypad does not grow past 1.3, or it would cover the row. Keys are 54 high already.
- **Tokens:** bg, surface-raised, accent-soft, accent, rest · **Used on** S12, S13, S21, S26, S37

### 3. Rest bar — `RestBar`, `MiniBar` · built

```
 [−15]          1:46          [+15]   [ Skip ]
```

At the bottom of the workout, **only while resting**. The minimised workout is a second, smaller bar on top of the tab bar.

| state | shows | action |
| --- | --- | --- |
| resting | time left, `−15`, `+15`, Skip | tapping the time opens a picker |
| over | the bar leaves with the sound and vibration as set | – |
| minimised | name, strip, running time; in rest colour with time left while resting | opens the workout |

- The filled part of the bar drains towards the start side. One transform on the interface thread, set from the end time, so it is right after any pause of the app.
- **+15 and −15** change this rest only. Below zero it ends at once.
- It never logs by itself. A drop set or a superset partner without rest starts no rest.
- **Screen reader:** the time is one element of type timer. It speaks at the start, at 10 seconds and at the end, not every second.
- **Large text:** time on top, keys in a row below.
- **Reduced motion:** the bar moves once a second.
- **Used on** S13, S26, all tabs when minimised. Lock screen, notification and watch versions: [surfaces.md](surfaces.md)

## Our own additions

| component | what for | states | accessibility |
| --- | --- | --- | --- |
| **WorkoutFigures** · built | time, volume, sets and a small body picture above the workout | running, paused (time in grey). Large text: one line each, scrolls with the list | label and value read together |
| **Strip** · built | the workout as bars; progress, then fingerprint | planned, next, done, record; on white, on rest colour, on a share card. Below 5 points per bar, outlines become pale solids | progress bar: "4 of 18 sets logged" |
| **ExerciseFigure** · built | an exercise in two poses | start, end; 56, 136 and full width. **Part:** on S19 it moves between both; with reduced motion both stand side by side | image with the exercise name, or hidden beside a name |
| **PlateBar** · built | one side of a loaded bar | any plates, empty bar | "25, 20, 15 and 1.25 per side" |
| **TextField** · built | forms | empty, focused, valid, error, secret (with Show), several lines; tells the password manager what it holds | the label stays visible; error is read with the field |
| **Segmented** · built | two to four views | selected, stacked in large text | tabs |
| **Skeleton** · built | loading from the network | slow fade in and out; still with reduced motion | "Loading" once for the group |

## The other 23 types

### Button — `Button`, `IconButton` · built
- **variants** primary, neutral, text, danger text, rest, icon alone · **sizes** 52, 44
- **states** default, pressed, focus, disabled, busy (spinner beside the label)
- One primary button per screen. Danger is never filled, so it never looks like the main way on.
- **large text** wraps to two lines, grows in height · **used on** all

### Tab bar — `TabBar` · built
- **variants** three or four tabs; side rail from 600 wide
- **states** active (solid icon and full contrast), inactive (outline), dot for something new, minimised workout above it
- Tapping the active tab scrolls to the top, then returns to its first screen.
- **a11y** "Train, tab, 2 of 3"; the dot is read as "new" · **large text** labels stop at 1.2; a long press shows the large label on iPhone

### Header — `Header` · built
- **variants** large title (tab roots), back and title, cancel and save
- **states** at top (no line), scrolled (hairline), Save disabled until something changed, saving
- **a11y** title is a heading and gets focus on arrival · **large text** title wraps to two lines

### Bottom sheet — `Sheet` · built
- **variants** menu, single choice, confirmation, content with a fixed footer. Wheel picker: **part**, uses the system's own picker in Stage 4
- **states** opening, open, dragging (closes past 120 points or a quick flick), scrolling inside, at most 88% high
- From 600 wide it is a centred card at most 640 wide.
- **a11y** focus moves in, stays in and returns; close button; the escape gesture closes · **used on** S13, S17, S18, S22, S23, S28, S34

### Exercise card — `ExerciseCard` · built
- **variants** logger, editor (no Last, no tick), summary (one line per set), superset member (coloured rail and "A1"), collapsed for sorting
- **states** note, pinned note, warning (injury), rest off, trend up, holding or down
- Top to bottom as in the original: figure, name and dots; note; rest; the set table; "Add set" across the full width.
- Name opens S19, dots open S18, the note is typed in place, rest opens a picker.
- **a11y** name is a button with all its facts; sorting also through "Move up" and "Move down" in S18 · **large text** the figure is hidden, the name wraps

### Chip — `Chip` · built
- **variants** value (rest), filter, quick fill, opens a sheet
- **states** default, selected (solid, with a cross to clear), disabled
- **a11y** selected is announced

### Workout post — `WorkoutPost` · built
- **variants** feed, own history (no author), detail header
- **states** liked, with media, only you, more than three exercises, without social (no like or comment), hidden by moderation (own posts only, with the reason)
- Order: who, title, text, three figures, photos or the muscles worked, three exercises with their drawing and set count, actions.
- **a11y** one summary, then the actions as separate buttons

### Media carousel — `MediaCarousel` · built
- **states** loading, ready, failed (tap to retry), video with play button. Never plays by itself, no sound until asked
- **a11y** "Photo 2 of 3"; the author can add a description. Playback control: **part**, Stage 4

### Media tiles — `MediaTiles` · built
- Small squares with a cross while a workout is saved or changed, then a camera tile to add more. **states** none (one wide button), up to three, video, working, full (says why), file missing
- **a11y** "Photo 1" opens it, "Remove Photo 1" takes it out · **used on** S23, S26

### Avatar — `Avatar` · built
- **variants** 44, 88, versus (two side by side) · **states** photo, first letter, failed photo falls back to the letter · square with round corners, so it never looks like a radio button

### Stat pair — `StatRow` · built
- **variants** plain, large, with change
- **states** up, down, same: arrow, word and number. Up is green only where more is clearly good; body weight stays neutral
- "Volume" for others excludes body weight, and an info button says so · **large text** one below the other

### Line chart — `LineChart` · built
- **variants** one line, now against before, up to four series, target band
- **states** point selected, gap, fewer than two points, loading, longer period locked
- **a11y** adjustable, one value per swipe; "Show as table" in the menu: **part**, Stage 4

### Bar chart — `BarChart`, `SplitBars`, `PairedBars` · built
- **variants** by week or month, with goal line; horizontal split; two people
- **states** current period solid, others grey, selected, empty week, no data
- Always starts at zero · **a11y** each bar is a button with date and value

### Radar chart — `RadarChart` · built
- Six muscle groups, now against before, value beside every corner · **states** empty, loading
- **large text** labels become a list, clockwise from the top

### Body diagram — `BodyDiagram` · built
- **variants** front, back; two figures; 220, 120 and 44 high
- **states** nothing yet, four steps of load, a selected muscle (outlined; **part**, S30)
- **a11y** image with the muscles in order: "Chest 14 sets, back 11". The list beside it is the control, not the drawing

### Calendar grid — `CalendarGrid` · built
- **variants** month, small months, year
- **states** trained (solid), today (underlined), planned (dashed), future (grey, not tappable), week counted (tick at the row's end)
- **a11y** "Monday 14 December, trained"

### List row — `ListRow`, `ListGroup` · built
- **variants** opens a screen, value, switch, checkbox, one of many, danger, acts at once (no arrow), with figure or avatar
- **states** disabled, locked ("Pro" with a lock, still opens an explanation), selected
- The whole row is the target. The switch has a tick when on

### Exercise row — `ExerciseRow` · built
- One exercise in the picker (tick box) or the library (how often it was done)
- **states** ticked, own exercise without a drawing (a barbell sign), large text (the count moves under the name)
- While choosing, the drawing is a button of its own that opens the exercise · **a11y** checkbox or button; the drawing is "Show {name}"

### Sort list — `SortList` · built
- One line of the same height per item, dragged by the handle at the end. The others make room; near an edge the list scrolls along. Superset rail and "A1" stay visible
- **states** resting, lifted, reduced motion (the others jump instead of sliding)
- **a11y** each line says its place, with "Move up" and "Move down" as actions · **used on** S13, S18, S26

### Stepper — `Stepper` · built
- A small number between minus and plus, for counts and settings. For training values it is always the keypad
- **states** at the least, at the most · **a11y** one adjustable control · **used on** S21, S45

### Option card — `OptionCard` · built
- One of many with a sentence of explanation · **states** selected, suggested, disabled · **a11y** radio button

### Search field — `SearchField` · built
- **states** empty, focused, typing (clear button), no results (offers to create), offline (says which results are missing)
- Results change while typing. The number of results is read out after a pause

### Banner — `Banner` · built
- **variants** record, warning, offline, information, error
- Slides in at the top below the header, never over the rest bar. A record leaves after 4 seconds; warnings stay. Several records at once become one: "3 records"
- Slides in from the bottom for Undo and for hints, above the rest bar
- **a11y** read politely, without moving focus; with a screen reader on it stays until dismissed

### Share card — `ShareCard` · built
- **variants** light, dark, transparent (for stories); record, workout, streak, month, year, exercise
- One hero number, one line, the strip, a small product name. Rendered at 1080 × 1350 and 1080 × 1920
- **a11y** the preview is read as text, and the same text can be copied

### Paywall plan card — `PlanCard` · built
- Full price large, price per month small, so nobody misreads the total · **states** selected, best value, price loading, store not reachable

### Empty state — `EmptyState` · built
- Dashed frame with icon (still in pencil), what belongs here, one action, sometimes a second

### Confirm dialog — `ConfirmDialog` · built
- Says what is lost, in numbers. The safe choice is the filled button. Danger has an outline
- **states** working, third choice · **a11y** focus on the title; the escape gesture means cancel
- Only for things that cannot be undone. Everything else happens at once and offers Undo

## Typed text

`Linked` shows notes and descriptions. Web addresses in them are underlined and open in the browser.

## Undo

A quiet bar above the rest bar or tab bar, for 5 seconds: "Set deleted. Undo". It uses `Banner` in its information style. With a screen reader on it stays 15 seconds. For deleted sets, exercises and photos, folder changes and follows.

## For developers

- **Import** from `@log/design`. Never use hex values, font names or raw sizes in a screen.
- **Text** goes through `T`, touch through `Press`, icons through `Icon`. A new icon is added in `scripts/icons.ts`, then `pnpm generate`.
- **Translation:** pass `translate` to `ThemeProvider`.
- **New component:** build it in the gallery first, in light, dark and large text, then add its block here.
