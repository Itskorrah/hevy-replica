# Behaviour rules

How the original behaves, in our own words. Use this for schema decisions, shared calculation code and test cases. Tags and source numbers match [recon.md](recon.md). V is stated by Hevy, A is our assumption.

These describe the original. Where we choose to differ, record it in `PROJECT_STATUS.md`.

## 1. Starting and running a workout

- Start from an empty session, a routine, a copy of a workout (own or someone else's), Trainer, or a past date in the calendar. V (3, 29)
- The elapsed timer starts at once. Tap it to pause and resume. Pausing works on the phone, not the watch. V (21)
- An unsaved workout lives only on the device. Uninstalling loses it. Everything saved is on the server. V (59)
- Limit: 150 sets per workout or routine, on free and Pro. V (26)
- Adding an exercise done before fills in the earlier number of sets, weights and reps. V (66)

## 2. Sets

| type | mark | rule |
| --- | --- | --- |
| normal | number | default |
| warm-up | W | counts in statistics only if the setting is on |
| failure | F | log the last completed rep |
| drop | D | no rest countdown starts when the next set is a drop set |

- Tap the set number to change type or remove the set. Swipe left to delete. V (7, 41)
- 0 reps is not accepted. V (8)
- Ticking a set starts that exercise's rest timer, plays a sound, checks PRs and, in a superset, scrolls on. V (9, 10, 34)
- Unticked sets on finish are dropped after a warning. A

### Columns by exercise type

| type | fields |
| --- | --- |
| weight and reps | weight, reps, RPE |
| reps only | reps, RPE |
| bodyweight plus weight | added weight, reps, RPE |
| bodyweight minus assistance | assistance, reps, RPE |
| duration | time |
| weight and duration | weight, time |
| distance and duration | distance, time |
| short distance and weight | weight, distance |
| steps or floors | custom metric, time (A) |

RPE shows only when enabled, only for rep-based exercises, and never in the routine editor. Values: 6, 7, 7.5, 8, 8.5, 9, 9.5, 10, or blank. V (13, 61, 66)

## 3. Previous values and routine values

Two separate ideas. V (20)

- **Previous column:** read-only history. Setting: from any workout, or only from the same routine.
- **Routine values:** the weights and reps stored in the routine. Saving a workout updates them unless the user turns that off on the save screen. If the exercise uses a rep range, they never update.

On finish: V (19)

| change made during the workout | result |
| --- | --- |
| added, removed or reordered exercises; added or removed sets | ask: update the routine or keep it |
| only weights or reps | no question; routine values rule applies |

## 4. Rest timer

- Set per exercise. Off is allowed. Adjust a running countdown by 15 seconds either way, or skip. V (10)
- The default applies to exercises whose timer was never set by hand. A hand-set value is remembered for that exercise and wins. V (10)
- Five alert sounds. Volumes (high, normal, low, off) are separate for timer, set tick and PR. V (4, 10)
- Works from the lock screen on both platforms. V (47)
- Trainer uses its own rest lengths. V (46)

## 5. Timed exercises

The control on each row is a stopwatch that counts up. A separate countdown and stopwatch sit behind the clock icon; their result is typed in by hand. V (22)

## 6. Supersets

- Two or more exercises. Several groups per workout. Each has its own colour. V (9)
- With smart scrolling on, ticking a set moves to the next exercise in the group, and from the last back to the first. V (9)
- Each exercise keeps its own rest time. V (9)

## 7. Volume

`set volume = effective load x reps`

| exercise | effective load |
| --- | --- |
| weight and reps | logged weight |
| full-bodyweight move | body weight |
| assisted | body weight - assistance |
| weighted bodyweight | body weight + added weight |

- Body weight counts only for built-in exercises that use all of it: pull-up, chin-up, dip, handstand push-up. Not for push-ups or squats, and never for custom exercises. V (17)
- Body weight comes from Measures, or is updated in the workout menu. V (17)
- Which body weight applies to old workouts is not stated. We should store the value used with each workout. A
- Test cases at 100 kg body weight and 10 reps: pull-up 1,000 kg; 10 kg assistance 900 kg; 10 kg added 1,100 kg.

## 8. Estimated one-rep max

`estimate = weight / percentage for that rep count`, in the unit entered. V (14)

| reps | % | reps | % | reps | % |
| --- | --- | --- | --- | --- | --- |
| 1 | 100 | 11 | 73 | 21 | 59 |
| 2 | 97 | 12 | 71 | 22 | 58 |
| 3 | 94 | 13 | 70 | 23 | 57 |
| 4 | 92 | 14 | 68 | 24 | 56 |
| 5 | 89 | 15 | 67 | 25 | 55 |
| 6 | 86 | 16 | 65 | 26 | 54 |
| 7 | 83 | 17 | 64 | 27 | 53 |
| 8 | 81 | 18 | 63 | 28 | 52 |
| 9 | 78 | 19 | 61 | 29 | 51 |
| 10 | 75 | 20 | 60 | 30+ | 50 |

Test cases: 75 kg x 10 gives 100 kg. 20 kg x 30 and 20 kg x 35 both give 40 kg.

Stage 2 decides whether to use a published formula such as Epley or Brzycki instead. That gives slightly different numbers from Hevy, which switchers would notice after an import.

## 9. Personal records

| exercise type | records |
| --- | --- |
| weight and reps | heaviest weight, best 1RM, best set volume, best session volume |
| reps only | most reps in a set, most reps in a session |
| assisted | most reps in a set, most reps in a session; never weight |
| weighted bodyweight | heaviest weight, best set volume |
| duration | best time |
| weight and duration | heaviest weight, best time |
| distance and duration | longest distance, longest time |

V (15, 16)

- A PR shows a live banner if enabled, a medal on the set, and an entry in the workout. V
- **Set records** are different: the heaviest weight for each rep count. They sit in a table on the exercise page and give no banner or medal. V
- Turning warm-up counting off recalculates past totals and PRs. V (78)
- Editing or deleting a workout must recalculate too. A

### Graph metrics

Weight and reps: heaviest weight, 1RM, best set volume, session volume, total reps. Bodyweight and assisted: most reps in a set, session reps. Duration: best time. Cardio: best pace, longest distance, longest time. Periods: 3 months, year, all time. V (18)

## 10. Muscle sets and distribution

- Each set counts 1 for the primary muscle and 0.5 for each secondary muscle. Example: 4 sets with chest primary and triceps secondary give chest 4, triceps 2. V (28)
- The radar groups muscles into six: back, chest, core, shoulders, arms, legs. O
- It compares the chosen period with the one before it. V (27)

## 11. Streak and calendar

- A week counts if it has at least one workout. The streak is the number of consecutive weeks. V (30)
- Backdating a workout into a missed week restores it. V (30)
- Rest days are the days since the last workout. V (29)
- Weeks start on the user's chosen day. Future dates cannot be logged or planned. V (29)

## 12. Warm-up calculator (Pro)

- An editable list of percentage and reps, applied to a target weight. One documented step is 40%. Plates and dumbbells round separately. V (4, 12)
- Only for exercises with external weight. New sets go in at the top. V (12)

## 13. Plate calculator

- Barbell exercises only (barbell, EZ bar, short bar). Choose the bar and the plates on hand; add custom ones. V (11, 78)
- If the target cannot be reached, show the nearest possible weight. V (11)

## 14. Notes

| level | shows up |
| --- | --- |
| routine note | that exercise in that routine, every time |
| workout note | that session only |
| pinned note | that exercise everywhere, including Trainer |

Links are clickable. Only the owner sees links in routine notes. V (6, 66)

A newer Hevy post says a workout note also reappears next time (80). The help article says it does not (6). Unresolved.

## 15. Custom exercises

Name, photo, video or GIF, equipment, primary and secondary muscles, type. Type is fixed after saving; duplicate to change it. Any built-in exercise can be duplicated, which starts with no history. V (23, 24)

## 16. Measurements

- One entry per date, and one photo per date. V (35, 61)
- Free: weight and waist. Pro: also body fat, neck, shoulders, chest, biceps, forearms, abdomen, hips, thighs, calves. The API stores left and right limbs separately and has lean mass. V (35, 61)
- Photos are private. The camera can overlay the last photo for alignment. V (35)

## 17. Privacy and social

- Profiles are public by default. A private profile approves each follower. V (37, 39)
- Workout visibility: everyone (or followers, for private profiles) or private. A default can be set; changing it does not alter old workouts. V (39, 63)
- Heart rate and calories can be hidden per workout or by default. Gym-page display has its own switch. V (70, 71)
- Up to three media items per workout, at most one video. V (37)
- Sharing a routine withholds weights and reps. Rep ranges are kept. V (38)
- Shared links open without an account. V (38)
- Leaderboards rank the user and people they follow by heaviest weight, on 13 lifts. V (32)
- Users can delete their own comments and any comment on their own workouts. V (41)
- Compare periods: 30 days, 3 months, 1 year, all time. V (37)

**For our product:** consider private by default. It is safer for users and simpler to defend.

## 18. Trainer

**Questions:** goal, experience, sex, birthday, weight, height, equipment, days per week, cardio, session length, focus muscle, then a health disclaimer. V (42)

**Goals:** build muscle, gain strength, fat loss. **Levels:** beginner, intermediate, advanced. V

| days | default split | also allowed |
| --- | --- | --- |
| 1 | full body | |
| 2 | full body | upper/lower |
| 3 | full body | push/pull/legs |
| 4 | upper/lower x2 | full body |
| 5 | push/pull/legs/upper/lower | full body |
| 6 | push/pull/legs x2 | upper/lower |

V (43)

**Progression**, judged per exercise on one workout: V (44)

- Every set reaches the top of the rep range: raise weight, or reps for bodyweight moves.
- Every set falls below the bottom: lower it.
- Otherwise hold.
- Plateau: no increase for 2 workouts (beginner) or 4 (others), and the latest 1RM is no higher than in the first workout of that stretch.

How much to raise by is not stated. Respect the user's available weights. A

**Variety:** consistent (no rotation), balanced (about every 6 weeks), variable (weekly). **Deload:** optional, after every 6 weeks, suggested weight down 40%, sets and reps unchanged. V (43, 69)

**Rest:** short 1:15 to 1:45, medium 1:45 to 2:15, long 2:00 to 3:00. V (46)

**Changes that keep the program:** level, equipment, focus muscle, duration, rest, variety, cardio, exclusions, injuries. **Changes that restart it and erase its progress:** split, goal, frequency. V (43)

**Equipment presets:** home, garage gym, commercial gym, large gym, custom. Dumbbells, plates and bars can list exact weights. Two-dumbbell moves show the combined weight. V (43)

**Swaps:** four suggested alternatives, for today only or for good. V (69)

**Injuries:** avoid risky exercises, or keep lower-risk ones with a warning. V (43)

Trainer uses fixed rules, not AI. V (42, 80)

## 19. Free and Pro

| | free | Pro |
| --- | --- | --- |
| routines | 4 | unlimited |
| custom exercises | 7 | unlimited |
| statistics period | 30 days, 3 months | plus 1 year, all time |
| measurements | weight, waist | all |
| sets per muscle, warm-up calculator, Trainer, API | no | yes |

When Pro ends, nothing is deleted. Existing items stay usable; only creating new ones over the limit is blocked. V (57)

## 20. Integrations

| service | direction | data |
| --- | --- | --- |
| Apple Health | read | active energy, heart rate, weight, body fat, lean mass, waist, birth date, sex |
| Apple Health | write | workouts, active energy, body measurements |
| Health Connect | both | activity, body measurements, vitals |
| Strava | send only | full exercise list with sets, reps, weight |
| Bluetooth heart rate | read | any standard low-energy heart rate monitor |
| Garmin watch app | none | not offered |

V (51, 54, 55, 71)

## 21. Units

Weight, distance and body units are set separately. Weight can also be set per exercise. Store metric and convert for display. V (36, 61). To avoid drift such as 100 lb showing as 99.9, also store the number and unit the user typed. A
