#!/usr/bin/env python3
"""Kills the app at random moments while it logs, and checks that nothing it had confirmed is gone.

  python3 replica/lab/kill-test.py [runs] [simulator id]

Needs a build with EXPO_PUBLIC_LAB=1 on a booted simulator (see replica/lab/README.md). It REPLACES the running workout
in that app and adds "Kill test" workouts. Each run opens the lab's driver, waits a random time, sends SIGKILL, and
compares copies of the app's database and of the driver's journal:

- the stored workout is the last one confirmed, or the one being written when the kill came, never anything else;
- every workout ever confirmed as saved is there, once, with all its sets, and is waiting to be sent, or, on a phone
  that is signed in to the local server, is on that server with all its sets;
- the database passes its own integrity check;
- the next launch starts from exactly what was stored.
"""
import json, os, random, shutil, signal, sqlite3, subprocess, sys, tempfile, time

APP = 'app.traininglog.placeholder'
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 100
SIM = sys.argv[2] if len(sys.argv) > 2 else 'booted'
PSQL = shutil.which('psql') or '/opt/homebrew/opt/postgresql@17/bin/psql'


def sim(*args):
    return subprocess.run(['xcrun', 'simctl', *args], check=True, capture_output=True, text=True).stdout.strip()


SQL = os.path.join(sim('get_app_container', SIM, APP, 'data'), 'Documents', 'SQLite')


def copy(name, folder):
    """A copy of the file and its log as the kill left them. The app must do its own recovery, so the originals stay untouched."""
    for end in ('', '-wal'):
        if os.path.exists(f'{SQL}/{name}{end}'):
            shutil.copy(f'{SQL}/{name}{end}', f'{folder}/{name}{end}')
    return sqlite3.connect(f'{folder}/{name}')


def rows_so_far():
    try:
        db = sqlite3.connect(f'file:{SQL}/journal.db?mode=ro', uri=True, timeout=1)
        try:
            return db.execute('SELECT coalesce(max(n), 0) FROM log').fetchone()[0]
        finally:
            db.close()
    except sqlite3.Error:
        return 0


def same(a, b):
    return (json.loads(a) if a else None) == (json.loads(b) if b else None)


def on_server(ids):
    """Sets per workout on the local Supabase, for those that are no longer in the phone's queue."""
    if not ids:
        return {}
    listed = ','.join(f"'{i}'" for i in ids)
    out = subprocess.run([PSQL, 'postgresql://postgres:postgres@127.0.0.1:54322/postgres', '-XAt', '-c',
                          'SELECT w.id, count(s.id) FROM workouts w LEFT JOIN workout_exercises e ON e.workout_id = w.id '
                          f'LEFT JOIN workout_sets s ON s.workout_exercise_id = e.id WHERE w.id IN ({listed}) GROUP BY w.id'],
                         capture_output=True, text=True)
    if out.returncode:
        sys.exit(f'The phone has sent workouts, but the local server does not answer: {out.stderr.strip()}')
    return {i: int(n) for i, n in (line.split('|') for line in out.stdout.split())}


def brief(document):
    if not document:
        return 'no workout'
    d = json.loads(document)
    sets = [s for e in d['exercises'] for s in e['sets']]
    return f"workout {d['id'][:8]} with {len(sets)} sets, {sum(s['done'] for s in sets)} done"


subprocess.run(['xcrun', 'simctl', 'terminate', SIM, APP], capture_output=True)
saved, stored, problems, writes, in_flight, from_nothing, uploaded = {}, None, [], 0, 0, 0, 0
started = time.time()
for run in range(1, RUNS + 1):
    for end in ('', '-wal', '-shm'):  # the driver's own file, so an old journal is never read as a new one
        if os.path.exists(f'{SQL}/journal.db{end}'):
            os.remove(f'{SQL}/journal.db{end}')
    pid = int(sim('launch', SIM, APP).split(':')[1])
    # Every other run without pauses, so that many kills land in the middle of a write.
    sim('openurl', SIM, f'traininglog://lab?do=drive&n={0 if run % 2 else 25}')
    limit = time.time() + 20
    while rows_so_far() < 3:
        if time.time() > limit:
            sys.exit(f'run {run}: the driver did not start')
        time.sleep(0.02)
    time.sleep(random.uniform(0, 1.5))
    os.kill(pid, signal.SIGKILL)
    while subprocess.run(['kill', '-0', str(pid)], capture_output=True).returncode == 0:
        time.sleep(0.01)

    with tempfile.TemporaryDirectory() as folder:
        journal, db = copy('journal.db', folder), copy('local.db', folder)
        log = journal.execute('SELECT step, session, saved, sets FROM log ORDER BY n').fetchall()
        found = db.execute("SELECT document FROM session WHERE id = 'current'").fetchone()
        now = found[0] if found else None
        bad = []
        from_nothing += run > 1 and not stored
        if run > 1 and not same(log[0][1], stored):
            bad.append(f'the app started from something else than was stored: {brief(stored)} became {brief(log[0][1])}')
        last = max(i for i, row in enumerate(log) if row[0] == 'after')
        pending = log[last + 1] if last + 1 < len(log) else None
        for step, _session, workout, sets in log:
            if step == 'after' and workout:
                saved[workout] = sets
        if not same(now, log[last][1]):
            if pending and same(now, pending[1]):
                in_flight += 1
                if pending[2]:
                    saved[pending[2]] = pending[3]
            else:
                bad.append('the stored workout is not the last one confirmed')
        have = dict(db.execute('SELECT w.id, count(s.id) FROM workouts w LEFT JOIN workout_exercises e ON e.workout_id = w.id LEFT JOIN workout_sets s ON s.workout_exercise_id = e.id GROUP BY w.id'))
        waiting = {r[0] for r in db.execute("SELECT entity_key FROM outbox WHERE kind = 'workout'")}
        server = on_server([w for w in saved if w not in waiting])
        for workout, sets in saved.items():
            if have.get(workout) != sets:
                bad.append(f'saved workout {workout} has {have.get(workout)} of {sets} sets')
            if workout not in waiting and server.get(workout) != sets:
                bad.append(f'saved workout {workout} is not waiting to be sent, and the server has {server.get(workout)} of {sets} sets')
        uploaded = len(server)
        check = db.execute('PRAGMA integrity_check').fetchone()[0]
        if check != 'ok':
            bad.append(check)
        writes += sum(1 for r in log[1:] if r[0] == 'after')
        stored = now
        journal.close(); db.close()
    if bad:
        problems.append((run, bad))
        print(f'run {run}: {bad}', flush=True)
    if run % 10 == 0:
        print(f'{run} kills, {writes} writes confirmed, {in_flight} kills between a write and its confirmation, {len(saved)} workouts saved ({uploaded} already on the server), {from_nothing} starts with no workout running, {len(problems)} with a problem, {time.time() - started:.0f} s', flush=True)
print('NOTHING LOST' if not problems else f'{len(problems)} RUNS LOST SOMETHING')
sys.exit(bool(problems))
