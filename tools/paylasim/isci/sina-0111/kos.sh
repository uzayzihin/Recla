#!/bin/sh
# 0111 (ve 0114 döküm, 0115 anahtar biçimi, 0116 görsel yükleme) göçünü geçici bir Postgres kümesinde Supabase taklitleriyle (auth.uid, current_owner_id, pcs_yonetici_mi, log_event,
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
# a: 0105 canlıda yokken · b: 0105 ve 0106 uygulanmışken (denetim T-c)
for yol in a b; do
  q -d postgres -c "create database t0111_$yol"
  q -d "t0111_$yol" -f "$B/taklit.sql"
  if [ "$yol" = b ]; then q -d t0111_b -f "$K/supabase/migrations/0105_geo_kopru.sql" 2>/dev/null; q -d t0111_b -f "$K/supabase/migrations/0106_geo_erisim.sql" 2>/dev/null; fi
  q -d "t0111_$yol" -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
  q -d "t0111_$yol" -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
  q -d "t0111_$yol" -f "$K/supabase/migrations/0113_platform_bayrak_icerik.sql" 2>/dev/null
  q -d "t0111_$yol" -f "$K/supabase/migrations/0114_icerik_dokum.sql"
  q -d "t0111_$yol" -f "$K/supabase/migrations/0114_icerik_dokum.sql" # yeniden koşulabilir
  printf '%s · ' "$yol"; q -d "t0111_$yol" -f "$B/senaryo.sql" 2>&1 | grep -o 'SENARYO 0111: .*'
  printf '%s · ' "$yol"; q -d "t0111_$yol" -f "$B/senaryo-0114.sql" 2>&1 | grep -o 'SENARYO 0114: .*\|ERROR: .*'
  # 0115 senaryo.sql'den sonra uygulanır: 0111 senaryosu kısa örnek anahtarlar kullanır (0115 öncesi kayıtlar göçle bozulmaz)
  q -d "t0111_$yol" -f "$K/supabase/migrations/0115_icerik_anahtar_bicim.sql"
  q -d "t0111_$yol" -f "$K/supabase/migrations/0115_icerik_anahtar_bicim.sql" # yeniden koşulabilir
  printf '%s · ' "$yol"; q -d "t0111_$yol" -f "$B/senaryo-0115.sql" 2>&1 | grep -o 'SENARYO 0115: .*\|ERROR: .*'
  q -d "t0111_$yol" -f "$K/supabase/migrations/0116_icerik_gorsel_yukleme.sql"
  q -d "t0111_$yol" -f "$K/supabase/migrations/0116_icerik_gorsel_yukleme.sql" # yeniden koşulabilir
  printf '%s · ' "$yol"; q -d "t0111_$yol" -f "$B/senaryo-0116.sql" 2>&1 | grep -o 'SENARYO 0116: .*\|ERROR: .*'
done
# 0116 olmadan görsel senaryosu kırmızı olmalı (.png nesne adı 0111'de reddedilir)
q -d postgres -c "create database t0116_yok"
q -d t0116_yok -f "$B/taklit.sql"
q -d t0116_yok -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
q -d t0116_yok -f "$K/supabase/migrations/0113_platform_bayrak_icerik.sql" 2>/dev/null
q -d t0116_yok -f "$K/supabase/migrations/0114_icerik_dokum.sql" >/dev/null 2>&1
q -d t0116_yok -f "$B/senaryo.sql" >/dev/null 2>&1
q -d t0116_yok -f "$B/senaryo-0114.sql" >/dev/null 2>&1
if q -d t0116_yok -f "$B/senaryo-0116.sql" >/dev/null 2>&1; then echo 'göçsüz · SENARYO 0116 geçti (olmamalıydı)'; exit 1; else echo 'göçsüz · SENARYO 0116 kırmızı (beklenen)'; fi
# 0115 olmadan biçim senaryosu kırmızı olmalı (olaydaki 27 karakterlik metin 0111'de kabul edilir)
q -d postgres -c "create database t0115_yok"
q -d t0115_yok -f "$B/taklit.sql"
q -d t0115_yok -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
q -d t0115_yok -f "$K/supabase/migrations/0113_platform_bayrak_icerik.sql" 2>/dev/null
q -d t0115_yok -f "$K/supabase/migrations/0114_icerik_dokum.sql" >/dev/null 2>&1
q -d t0115_yok -f "$B/senaryo.sql" >/dev/null 2>&1
q -d t0115_yok -f "$B/senaryo-0114.sql" >/dev/null 2>&1
if q -d t0115_yok -f "$B/senaryo-0115.sql" >/dev/null 2>&1; then echo 'göçsüz · SENARYO 0115 geçti (olmamalıydı)'; exit 1; else echo 'göçsüz · SENARYO 0115 kırmızı (beklenen)'; fi
# 0114 olmadan döküm senaryosu kırmızı olmalı (sınama gerçekten göçü sınıyor)
q -d postgres -c "create database t0114_yok"
q -d t0114_yok -f "$B/taklit.sql"
q -d t0114_yok -f "$K/supabase/migrations/0111_icerik_motoru.sql" 2>/dev/null
q -d t0114_yok -f "$K/supabase/migrations/0113_platform_bayrak_icerik.sql" 2>/dev/null
q -d t0114_yok -f "$B/senaryo.sql" >/dev/null 2>&1
if q -d t0114_yok -f "$B/senaryo-0114.sql" >/dev/null 2>&1; then echo 'göçsüz · SENARYO 0114 geçti (olmamalıydı)'; exit 1; else echo 'göçsüz · SENARYO 0114 kırmızı (beklenen)'; fi
