#!/bin/sh
# 0111 göçünü geçici bir Postgres kümesinde Supabase taklitleriyle (auth.uid, current_owner_id, pcs_yonetici_mi, log_event,
# storage.buckets, 0046 engine_runs) iki kez uygular ve senaryo.sql'i koşar. Canlıya dokunmaz. Gerekli: initdb, pg_ctl, psql (16).
set -e
B=$(cd "$(dirname "$0")" && pwd); K=$(cd "$B/../../../.." && pwd)
D=$(mktemp -d); P=${PORT:-55433}
export LANG=C LC_ALL=C
initdb -D "$D/veri" -U test --auth=trust --locale=C --encoding=UTF8 >/dev/null
pg_ctl -D "$D/veri" -o "-p $P -c unix_socket_directories='' -c listen_addresses=127.0.0.1" -l "$D/log" start >/dev/null
trap 'pg_ctl -D "$D/veri" stop -m fast >/dev/null' EXIT
sleep 2
q() { psql -h 127.0.0.1 -p "$P" -U test -v ON_ERROR_STOP=1 -q "$@"; }
q -d postgres -c "create database t0111"
q -d t0111 -f "$B/taklit.sql"
q -d t0111 -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
q -d t0111 -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
q -d t0111 -f "$B/senaryo.sql" 2>&1 | grep -o 'SENARYO 0111: .*'
