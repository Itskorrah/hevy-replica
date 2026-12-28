# Design guide

The look, the reasons behind it, and answers to the 12 questions Stage 2 left open. Read this first, then:

| file | contents |
| --- | --- |
| [components.md](components.md) | every component, its states and its accessibility rules |
| [screens.md](screens.md) | a layout for each screen S01 to S59, following the original's structure |
| [surfaces.md](surfaces.md) | lock screen, Android notification, widgets, watches |
| [contrast.md](contrast.md) | contrast report |
| [tokens.json](tokens.json) | the only source of colours, type, spacing and motion |

[tokens.css](tokens.css) and [tailwind.css](tailwind.css) are generated for the web pages. The React Native theme and the Swift and Kotlin constants are generated into `packages/design`.

![Light](gallery/light.png)

[Dark](gallery/dark.png) and [large text](gallery/large.png).

## Layouts follow the original

Decided by the owner on 2026-12-29 (D46): **structure, set rows and steps as in the original; colours, type, icons, drawings and words are ours.** Someone who switches should not have to learn anything. This replaces parts of the first design: the Today tab, the dock, the large next row and "Finish saves at once". Those parts are gone from this guide.

What must stay ours, because copying it would infringe: name and logo, the blue, the green rows, their icons, exercise pictures, animations, sounds, texts and exact measurements.

## The idea: pencil and ink

People still take paper logs to the gym. The plan is in pencil; what you lifted goes over it in ink. The whole product uses that one idea.

| | pencil | ink |
| --- | --- | --- |
| means | planned, carried over, or the period before | done |
| numbers | regular weight, grey | bold, full contrast |
| shapes | outline or dashes | solid |
| used in | set rows, strip, calendar, charts, lock screen, widgets | the same places |

It needs no colour, so it survives glare, colour blindness and a black-and-white widget. It is also cheap to draw, which keeps the tick under 100 ms.

**The strip** is the second signature. A workout becomes one row of bars: one per set, height by load, a gap between exercises. It is the workout's fingerprint on share cards, the lock screen, the minimised bar and the widgets.

### Principles

1. **One glance from the floor.** Figures are large and logged rows are tinted. Rest and gold are the only colours on the logger.
2. **Fewer taps than paper.** If a value is likely, it is already there.
3. **Quiet until it matters.** No confetti, no badges for opening the app. Gold means a record and nothing else.
4. **Never hide the training.** Banners, sheets and offers never cover the rest bar or the row in use.
5. **Say what is true.** "Only on this phone" rather than a spinner. "First time" rather than an empty cell.

### What we avoid

The original's blue, its green, its icons and its wording. Also the usual fitness look: neon on black, italic capitals, flames.

## Colour

Cool paper grey and near-black ink. In dark mode the background is true black, with raised greys for surfaces.

| role | meaning | rule |
| --- | --- | --- |
| `ink` | done | stays neutral after the rebrand |
| `pencil` | planned | always on `surface` or `field` |
| `accent` | main action | **placeholder**, currently ink. Stage 9 changes it |
| `rest` | resting | nothing else may use it |
| `record` | a personal record | always with the medal icon |
| `danger` | deletes or fails | always with a word |
| `data-1` to `data-4` | chart series | fixed order, each with its own dash pattern |
| `muscle-1` to `muscle-4` | how hard a muscle worked | one red hue, darker is more in light mode, lighter is more in dark mode |
| `plate-*` | weight plates | the usual competition colours, always with the number |

130 text and background pairs are checked; none fails WCAG AA. The four data colours and both muscle ramps also pass a check for the common kinds of colour blindness.

## Type

**Sofia Sans** for words, **Sofia Sans Semi Condensed** for figures. The condensed cut fits `102.5` at 34 points into a table on a small phone. It has even-width digits, clear 1, 6, 8 and 9, and Cyrillic and Greek. We compared Atkinson Hyperlegible Next, Archivo, Barlow Semi Condensed and Red Hat Text; none had all of that. Arabic, Chinese, Japanese, Korean and Vietnamese use the system font.

Text follows the system size. Inside tables, keypad and tab bar growth is capped, because the layout changes instead (see question 2).

## Shape, space, motion

- Spacing in steps of 4. Screen edge 16. Reading width at most 640.
- Exercise cards run edge to edge and are separated by background, not by frames or shadows. That gives the numbers the full width.
- Three corner sizes: 6 for fields, 10 for controls, 18 for sheets and dialogs.
- Only the rest bar and sheets have a shadow, because only they float.
- Motion is 80 to 220 ms and always answers a touch. With reduced motion on, sheets appear at once, the tick does not bounce and the rest bar moves once a second.

## Answers to the 12 questions

### 1. Character

Pencil and ink and the strip, as above.

### 2. The set row

Order: **set, last time, values, tick**, as in the original.

- All rows are 48 points high. A logged row is bold and tinted across the full width.
- Each exercise type has its columns; `columnsFor` in `packages/design` decides them.
- When there is no room, last time moves under the values.
- From the iPhone accessibility text sizes on (scale 1.5), the table turns into one block per set, each with its own "Log set" button.

### 3. Speed

The same steps as the original: Start, tick each set, Finish, Save, Done. That is 5 taps plus 1 per set, less one when the routine's folder is already open.

- Finish leads to the save screen. The workout in progress stays stored until Save is done, so leaving or killing the app there loses nothing.
- An extra question appears only for unticked sets or a changed routine structure.
- **Later sets follow.** Changing the weight of a set also changes later unticked sets of that exercise that held the same carried-over value. Sets with their own routine target stay. Everything in pencil may change; nothing in ink ever does.

### 4. The keypad

Our own, so the row stays visible and one key finishes the set.

- The first digit replaces the carried value; no clearing first.
- `+` and `−` use the smallest real step: 2.5 kg or 5 lb for a bar, the next dumbbell for dumbbells, 1 for reps.
- **Last 80 × 8** copies both values. **Plates** opens the calculator for barbells.
- **Next** goes weight, reps, RPE. **Log** ticks the set from any field.
- RPE has eight keys, each in words: "2 more reps".
- Time fills from the right: 1, 3, 0 gives 1:30.
- The rest time shows in the keypad's top row while the keypad covers the rest bar.
- Digits keep their usual order in right-to-left languages.

### 5. The bottom of the screen

Only one thing at a time.

| where | what |
| --- | --- |
| in a workout, resting | the rest bar |
| in a workout, not resting | nothing |
| while typing | the keypad |
| elsewhere during a workout | a 60-point bar directly on the tab bar: name, strip, time. It turns to the rest colour while resting |
| no workout | the tab bar |

### 6. First run

One page: **Start a workout**, **Bring my history**, **Sign in**. No slides and no survey.

Start opens the exercise picker, then the logger with the keypad open. Units come from the region and can be changed on the keypad. The first set needs about 5 taps plus the numbers.

An account is offered after the first saved workout, in one line: "Only on this phone. Back it up." Once more after the third. After that only in You. Never during a workout. The age check (16) belongs to sign-up.

### 7. Home without friends

The first tab is **Home**, a feed. Until social exists or is switched on it shows your own workouts, so it is never empty after the first one.

Tabs: **Home, Train, You**. A connected coach adds a fourth, between Train and You.

### 8. One or two dumbbells

- The column says **kg per hand**. Next to the name: a two-bell sign and "One number, two dumbbells".
- History and posts write **2 × 22.5 kg**. Volume counts both.
- The exercise menu switches between per hand and total, for this exercise and this person.
- Each workout stores which one was meant, so old entries never change meaning. This needed two schema fields, added in this stage (`exercise_prefs.load_entry`, `workout_exercises.load_entry`).

### 9. Drawings

Nothing is drawn by hand, and nothing is traced.

- **Exercise figure:** a jointed mannequin posed by angles. An exercise is two poses, its equipment and the working muscles, about 10 lines of data. Eight samples prove it. The body is ink; only working muscles have colour.
- **Body diagram:** 17 muscles, front and back, two figures from one geometry.
- Both are plain vector paths, so the app, widgets, watch, web and share images can draw them.

Limits: the mannequin is seen from the side. Movements across the body (lateral raise, jumping jack) need a front view, which Stage 4 adds with the exercise content.

### 10. Quiet states

| | pattern |
| --- | --- |
| unticked sets at finish | one sheet: "3 sets are not logged." Log them all, leave them out, or go back |
| record | a gold tag in the row, replacing last time, and a banner at the top for 4 seconds |
| two versions of a workout | a grey banner, "Two versions of Push day", with Compare. The later one is in use, the other is kept 30 days |
| sync | nothing when all is well. In You: "Only on this phone" or "2 workouts waiting to upload" |
| offline | only where a screen needs the network. The logger never mentions it |

### 11. Charts

One family. This period is solid ink, the one before is a dashed pencil line. Up to four series, each with colour **and** dash pattern. Name and value always stand together in the legend. A gap in training is a gap in the line, not a zero. One axis only. Time runs left to right in every language. VoiceOver moves from point to point with a swipe up or down.

### 12. Tablets and foldables

| width | tabs | logger | others |
| --- | --- | --- | --- |
| under 600 | bottom bar | one column | one column |
| 600 to 839 | side rail | one column, at most 640 wide | list, detail opens over it |
| 840 and up | side rail | exercise list and strip on one side; current exercise, keypad and rest bar on the other | list and detail side by side |

When a foldable opens or closes, the current set, the typed digits and the rest time stay.

## Words

- Plain verbs, sentence case, no exclamation marks.
- A button says what happens: "Discard workout", not "OK".
- An error says what to do next.
- An action keeps its name: "Log set" leads to "Logged".
- All text lives in `packages/design/src/strings` or, from Stage 4, in the app's translation files.

## Licences

| item | licence | where |
| --- | --- | --- |
| Sofia Sans, Sofia Sans Semi Condensed | SIL Open Font License 1.1, © 2019 The Sofia Sans Project Authors | `packages/design/assets/fonts/OFL.txt` |
| Phosphor Icons 2, the bold and fill weights | MIT, © 2023 Phosphor Icons | `packages/design/assets/PHOSPHOR-LICENSE.txt` |
| Figures, body diagram, strip, layouts | our own work | `packages/design/src/art` |

The app needs a licences page that names the first two (S59).

## See it

```bash
pnpm install
cd apps/mobile
LANG=en_US.UTF-8 npx expo run:ios
```

The first build takes several minutes. After that `npx expo start --dev-client` is enough. The app opens the gallery; `traininglog://gallery/rest` opens one page directly.

After changing `tokens.json`:

```bash
pnpm generate
python3 ~/.claude/skills/replica-design/contrast.py replica/design/tokens.json
pnpm check
```

## What was checked

| check | result |
| --- | --- |
| every gallery page on an iPhone 17 simulator (iOS 26.5): light, dark, large text | seen and fixed |
| right-to-left layout | main pages seen; charts, digits and strip corrected |
| logging a set by tick and by keypad | works |
| labels read by screen readers | read from the accessibility tree, not yet heard with VoiceOver |
| Tailwind mapping and Swift constants | compile |
| Kotlin constants | **not compiled**; no Android tools on this Mac yet |
| Android, iPad, real phone, physical gym | **not tested** |
