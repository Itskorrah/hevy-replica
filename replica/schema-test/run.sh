#!/bin/sh
# Applies schema.sql to a throwaway PostgreSQL server and runs the checks.
# Usage: sh replica/schema-test/run.sh
# Needs PostgreSQL 17 (brew install postgresql@17). Set PG_BIN if it is elsewhere.
# It never touches a database server that is already running.
set -eu
export LC_ALL=en_US.UTF-8  # PostgreSQL refuses to start on macOS without a locale
here=$(cd "$(dirname "$0")" && pwd)
bin=${PG_BIN:-/opt/homebrew/opt/postgresql@17/bin}
work=$(mktemp -d /tmp/schema-test.XXXXXX)
cleanup() {
  "$bin/pg_ctl" -D "$work/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT INT TERM
"$bin/initdb" -D "$work/data" -U postgres -A trust --locale=C -E UTF8 >/dev/null
"$bin/pg_ctl" -D "$work/data" -w -l "$work/log" \
  -o "-c listen_addresses='' -c unix_socket_directories='$work' -c fsync=off" start >/dev/null || { cat "$work/log" >&2; exit 1; }
run() { "$bin/psql" -h "$work" -U postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
run -At -c 'select version()'
run -f "$here/shim.sql"
run -f "$here/../schema.sql"
echo "schema.sql applied without errors"
run -At -f "$here/tests.sql"

# Two devices of one person write at the same time. The second must wait for the first,
# and a reader in between must see neither. Otherwise a pull could skip a change.
q() { run -At -c "$1"; }
ann="(select id from public.profiles where id = t.id('ann'))"
before=$(q "select rev from public.sync_state where user_id = $ann")
q "begin; insert into public.pinned_notes (user_id, exercise_id, content) values ($ann, t.id('bench'), 'first'); select pg_sleep(1.5); commit" >/dev/null &
first=$!
sleep 0.4
q "insert into public.pinned_notes (user_id, exercise_id, content) values ($ann, t.id('bench'), 'second')" >/dev/null &
second=$!
sleep 0.4
during=$(q "select rev from public.sync_state where user_id = $ann")
wait $first; wait $second
order=$(q "select string_agg(content || ':' || rev - $before, ' ' order by rev) from public.pinned_notes where user_id = $ann")
if [ "$during" = "$before" ] && [ "$order" = "first:1 second:2" ]; then
  echo "ok - two devices writing at once get ordered revisions with no gap"
else
  echo "FAILED: revisions out of order (before $before, during $during, order $order)"; exit 1
fi
