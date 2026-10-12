#!/usr/bin/env bash
# ============================================================================
# 0105 · canlı ön ölçüm + yedek komutu (YALNIZ OKUMA) · bu betik canlıya yazmaz
# ============================================================================
#   kasa.sh supabase-db -- supabase/canli/0105_on_olcum.sh --on      göçten ÖNCE: 0104 imzası · ad çakışması · CHECK eşitliği
#   kasa.sh supabase-db -- supabase/canli/0105_on_olcum.sh --yedek   pg_dump komutlarını YAZDIRIR (çalıştırmaz)
#   kasa.sh supabase-db -- supabase/canli/0105_on_olcum.sh --sonra   göçten SONRA: adlar var · yeni CHECK · RLS salt-okur
# DATABASE_URL kasadan ortam değişkeni olarak gelir; betik onu basmaz, diske yazmaz.
# Canlı sıra (DKS §Q b): --on (hepsi ✅) → yedek (pg_dump, yerel dosya) → uygula.sh --canli (0105) → --sonra (hepsi ✅).
# Geri: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f supabase/rollback/0105_geo_kopru_geri.sql
# ============================================================================
set -uo pipefail
BURASI="$(cd "$(dirname "$0")" && pwd)"
: "${DATABASE_URL:?DATABASE_URL yok (kasa.sh supabase-db -- … ile çalıştır)}"
KIP="${1:---on}"
DAMGA="$(date '+%Y%m%d-%H%M%S')"
YEDEK="${YEDEK_DIZIN:-$HOME/.recla/yedek/supabase}"

case "$KIP" in
  --on|--sonra)
    psql "$DATABASE_URL" -X -q -tA -v ON_ERROR_STOP=1 -v kip="${KIP#--}" -f "$BURASI/0105_on_olcum.sql"
    ;;
  --yedek)
    cat <<EOF
# Yedek (yerel dosya; çalıştırmadan önce dizin: $YEDEK) — bu betik KOMUTU YAZDIRIR, ÇALIŞTIRMAZ:
mkdir -p "$YEDEK" && chmod 700 "$YEDEK"
pg_dump "\$DATABASE_URL" --schema-only -n public --no-owner -f "$YEDEK/0105-once-sema-$DAMGA.sql"
pg_dump "\$DATABASE_URL" --data-only -t public.engine_runs -t public.approvals -t public.owners -t public.events --no-owner -Fc -f "$YEDEK/0105-once-veri-$DAMGA.dump"
ls -la "$YEDEK" | tail -3
# Not: Supabase sunucu sürümü yerel pg_dump'tan yeniyse pg_dump sürüm hatası verir → aynı ana sürüm pg_dump kullan.
EOF
    ;;
  *) echo "kip: --on | --yedek | --sonra"; exit 2 ;;
esac
