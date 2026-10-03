#!/usr/bin/env bash
# ============================================================================
# Canlı nabız gözcüsü (fiş 20260929-1836 Aşama 2) · launchd sürekli koşturur (app.recla.canli-gozcu.plist)
# ============================================================================
# Ne yapar: tools/robot/canli/gozcu.py --tasima supabase. 0,5 sn döngü: kanca kuyruğu + döküm imzası → olay → saniyede en çok 1
#   birleştirilmiş nabız → robot_canli_yaz (0091, tek satır UPSERT). /robots panosu /robots/canli.json'dan (aynı köken) 1 sn'de bir okur.
# Sır: kasa.sh verir (supabase-canli: service_role anahtarı → RECLA_CANLI_ANAHTAR); sır ekrana ve diske yazılmaz. Adres RECLA_CANLI_URL.
# Bu betik DEPODA HAZIR durur; launchd'ye YÜKLEMEK kullanıcının adımıdır (0091 canlıya çıktıktan SONRA; PR gövdesi ve
# tools/robot/README.md "Aşama 2 · kurulum"). 0091 yokken koşarsa her nabız "gönderilmedi" sayılır (taşıma hatası), sayfa "bağlantı yok" der.
# Bütçe: ~/.recla/canli/butce.json (aylık nabız satırı; varsayılan 600.000, aşınca 5 sn'de bir).
# ============================================================================
set -uo pipefail
DEPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
KASA_SH="${RECLA_KASA_SH:-$HOME/Documents/\$/Robotlar/motor/kasa.sh}"
PY="${RECLA_PYTHON:-/usr/bin/python3}"
export RECLA_CANLI_URL="${RECLA_CANLI_URL:-https://ksbxeauuxzcwsccfjgpc.supabase.co}"
printf '%s ' "$(date '+%Y-%m-%d %H:%M:%S')"
[ -x "$KASA_SH" ] || { echo "kasa.sh yok: $KASA_SH"; exit 2; }
echo "canlı gözcü başlıyor"
exec "$KASA_SH" supabase-canli -- "$PY" "$DEPO/tools/robot/canli/gozcu.py" --tasima supabase
