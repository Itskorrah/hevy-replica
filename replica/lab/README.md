# Lab

Tools that prove the two promises of milestone 1: nothing logged is ever lost, and ticking a set is instant. The lab page is in development
builds, and in a release build made with `EXPO_PUBLIC_LAB=1`. A normal release build leaves it out.

Everything here replaces the training in the app. Use a simulator with sample data only.

```bash
cd apps/mobile && EXPO_PUBLIC_LAB=1 LANG=en_US.UTF-8 npx expo run:ios --configuration Release --device "iPhone 17" --no-bundler
```

| open with `xcrun simctl openurl booted` | what it does |
| --- | --- |
| `"traininglog://lab?do=sample&n=36"` | replaces everything with 36 sample workouts |
| `"traininglog://lab?do=clear"` | deletes all training |
| `"traininglog://lab?do=long&n=30"` | starts a workout with 30 exercises of five sets |
| `"traininglog://lab?do=ticks&n=8"` | ticks every set of such a workout and writes the times to `Documents/ticks.json` |
| `"traininglog://lab?do=drive&n=25"` | logs without stopping, with up to 25 ms between steps |

## Kill test

```bash
python3 replica/lab/kill-test.py 100
```

Takes about five minutes. It ends the app with SIGKILL at a random moment, 100 times, and compares the database with a journal of what the
screen had confirmed. The script's first lines list what it checks.

**What it does not show.** SIGKILL is a crash or the system closing the app, not a power cut. Digits typed in the last 0.3 seconds before a
kill can be missing, because typing is saved when it pauses; a ticked set never is.
