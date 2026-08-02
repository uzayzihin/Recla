#!/usr/bin/env bash
# ============================================================================
# RECLA — TAM YIĞIN DOĞRULAMASI
# ============================================================================
# supabase/migrations/ altındaki TÜM migration'ları sıfırdan çalıştırır,
# sonra n8n SQL denetimini ve uyum davranış testlerini koşar.
#
#   ./supabase/tests/calistir.sh
#
# Çıkış kodu 0 = her şey yeşil. CI kapısı olarak kullan.
# Kırmızı varsa GÖNDERİM YAPILMAZ — ceza doğuran hatalar bu testlerde yakalanır.
#
# GEREKSİNİM: yerel PostgreSQL 15+ (NULLS NOT DISTINCT için 15, test 16'da koştu)
#   Supabase gerekmez — supabase/tests/00_supabase_shim.sql auth/storage
#   şemalarının asgari hâlini kurar. Shim ÜRETİME GİTMEZ.
# ============================================================================
set -uo pipefail

BURASI="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$BURASI/../.." && pwd)"
DB="${RECLA_TEST_DB:-recla_test}"
PGHOST_ARG="${PGHOST_ARG:--h /var/run/postgresql -U postgres}"
PSQL="psql $PGHOST_ARG -v ON_ERROR_STOP=1 --quiet"
LOG="${TMPDIR:-/tmp}/recla-migrate.log"
: > "$LOG"

hata_sayisi=0

calistir() {
  local f="$1" etiket="${2:-$(basename "$1")}"
  [ -f "$f" ] || { printf '  %-46s ⚠️  dosya yok\n' "$etiket"; return 0; }
  printf '  %-46s ' "$etiket"
  local tmp; tmp=$(mktemp)
  if $PSQL -d "$DB" -f "$f" >"$tmp" 2>&1; then
    cat "$tmp" >> "$LOG"
    local not; not=$(grep -o 'NOTICE:  [0-9]\{4\} ✅.*' "$tmp" | tail -1)
    echo "✅ ${not#NOTICE:  }"
    rm -f "$tmp"
  else
    cat "$tmp" >> "$LOG"
    echo "❌"
    hata_sayisi=$((hata_sayisi+1))
    grep -E 'ERROR|HINT|CONTEXT' "$tmp" | head -4 | sed 's/^/     /'
    rm -f "$tmp"
    return 1
  fi
}

echo "▸ veritabanı sıfırlanıyor: $DB"
psql $PGHOST_ARG -q -c "drop database if exists $DB;" >/dev/null 2>&1
psql $PGHOST_ARG -q -c "create database $DB;"          >/dev/null 2>&1

echo "▸ supabase shim (yalnızca test — üretime gitmez)"
calistir "$BURASI/00_supabase_shim.sql" || exit 1

echo "▸ migration'lar"
for f in $(ls "$REPO"/supabase/migrations/*.sql | sort -V); do
  calistir "$f" || exit 1
done

echo
echo "▸ n8n SQL denetimi (workflow'lar şemaya karşı)"
RECLA_REPO="$REPO" python3 "$BURASI/n8n_sql_denetimi.py" "$DB" | tail -16
n8n_kod=${PIPESTATUS[0]}

echo
echo "▸ uyum ve motor davranış testleri"
$PSQL -d "$DB" -f "$BURASI/uyum_testleri.sql" 2>&1 | sed -n '/RECLA — UYUM/,/TOPLAM/p'
kirmizi=$(psql $PGHOST_ARG -d "$DB" -tAc "select count(*) from _sonuc where not gecti" 2>/dev/null || echo 99)

echo
echo "▸ şema özeti"
$PSQL -d "$DB" -tAc "
  select '  tablo: '||count(*) from information_schema.tables
   where table_schema='public' and table_type='BASE TABLE'
  union all select '  görünüm: '||count(*) from information_schema.views where table_schema='public'
  union all select '  kolon: '||count(*) from information_schema.columns where table_schema='public'
  union all select '  fonksiyon: '||count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public';"

echo
if [ "$hata_sayisi" -eq 0 ] && [ "$n8n_kod" -eq 0 ] && [ "${kirmizi:-99}" -eq 0 ]; then
  echo "════ TÜM YIĞIN YEŞİL ════"
  exit 0
else
  echo "════ KIRIK ════  migration: $hata_sayisi · n8n: $n8n_kod · kırmızı test: ${kirmizi:-?}"
  echo "log: $LOG"
  exit 1
fi
