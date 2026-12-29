# Lab

Tools that prove the two promises of milestone 1: nothing logged is ever lost, and ticking a set is instant. The lab page is in development
builds, and in a release build made with `EXPO_PUBLIC_LAB=1`. A normal release build leaves it out.

Everything here replaces the training in the app. Use a simulator with sample data only. On a phone that is signed in, the server keeps what
the lab deletes on the phone, and the phone does not fetch it again; `supabase db reset` starts over.

```bash
cd apps/mobile && EXPO_PUBLIC_LAB=1 LANG=en_US.UTF-8 npx expo run:ios --configuration Release --device "iPhone 17" --no-bundler
```

| open with `xcrun simctl openurl booted` | what it does |
| --- | --- |
| `"traininglog://lab?do=sample&n=36"` | replaces everything with 36 sample workouts |
| `"traininglog://lab?do=clear"` | deletes all training |
| `"traininglog://lab?do=long&n=30"` | starts a workout with 30 exercises of five sets |
| `"traininglog://lab?do=ticks&n=8"` | ticks every set of such a workout and writes the times to `Documents/ticks.json` |
| `"traininglog://lab?do=types"` | starts a workout with one exercise of every set type, the first set logged |
| `"traininglog://lab?do=drive&n=25"` | logs without stopping, with up to 25 ms between steps |

## Tick speed

Milestone 1, release build, iPhone 17 simulator on an M2 Mac, 2026-12-29. Time from the tap's handler to the second frame after it.

| workout | ticks | median | 95 % | slowest |
| --- | --- | --- | --- | --- |
| 8 exercises, 40 sets | 40 | 33 ms | 33 ms | 37 ms |
| 30 exercises, 150 sets, three runs | 450 | 33 ms | 33 ms | 83 ms |

Storing the set takes about 2 ms of that. In the first second after a cold start into a workout of 150 sets, one tick took up to 147 ms, because
the app is still drawing the rows; the timer waits five seconds for that reason. A real phone and Android are **not measured**.

## Kill test

```bash
python3 replica/lab/kill-test.py 100
```

Takes about five minutes. It ends the app with SIGKILL at a random moment, 100 times, and compares the database with a journal of what the
screen had confirmed. The script's first lines list what it checks.

**Result, 2026-12-29:** 100 kills, 4,067 confirmed writes, 60 saved workouts, nothing lost, while signed in to the local server. An earlier round
reported one mismatch in 100. Most likely the lab caused it, which was not proven: it replaced the workout before the journal had noted it. Two starts in the same situation
were clean afterwards.

**What it does not show.** SIGKILL is a crash or the system closing the app, not a power cut. Digits typed in the last 0.3 seconds before a
kill can be missing, because typing is saved when it pauses; a ticked set never is.

## Repeated for M2, 2026-12-29

iPhone 17 simulator, release build with the lab. The local server was not reachable, so nothing was sent.

| check | result |
| --- | --- |
| 100 kills | nothing lost: 3,391 confirmed writes, 41 saved workouts, 0 problems |
| tick, 8 exercises (43 ticks) | median 33.3 ms, p95 33.4, longest 117 (the first after the start) |
| tick, 30 exercises (153 ticks) | median 33.3 ms, p95 33.4, longest 41 |
