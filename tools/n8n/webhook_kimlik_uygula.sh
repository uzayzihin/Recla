#!/usr/bin/env bash
# =============================================================================
# Kimliksiz webhook onarımı · kurucunun tek komutu (26 Eki 2026)
#   enrich-lead (Header Auth + istek sınırı) · resend-inbound (svix imzası) · cal-booking (Cal.com HMAC, ham gövde)
#   · ig-inbound (Meta imzası canlıda var; yalnız sınanır)
#
#   bash tools/n8n/webhook_kimlik_uygula.sh                         → PROVA (varsayılan): yalnız okur, planı yazar
#   bash tools/n8n/webhook_kimlik_uygula.sh --uygula "<söz>"        → ÖNCE prova; temizse uygular
#   bash tools/n8n/webhook_kimlik_uygula.sh --uygula "<söz>" --resend-inbound-ac
#                                                                   → Resend panel adımından sonra: yalnız resend-inbound
#   bash tools/n8n/webhook_kimlik_uygula.sh --uygula "geri al" --geri <manifest.json>
#                                                                   → yeni akışlar pasif, eskiler aktif
#   --ref <git-ref>   dosyaların kaynağı (varsayılan origin/main; PR birleşmeden önce prova için dal adı)
#
# Sırlar kasadan yalnız ortama gider (kasa.sh n8n-api,supabase-db); hiçbir değer ekrana/log'a basılmaz.
# Çıktı ve log: $HOME/Documents/$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK/ (WEBHOOK_KIMLIK_CIKTI ile değişir)
# =============================================================================
set -uo pipefail
BURASI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPO="$(git -C "$BURASI" rev-parse --show-toplevel)"
MOTOR="${RECLA_MOTOR:-$HOME/Documents/\$/Robotlar/motor}"
CIKTI="${WEBHOOK_KIMLIK_CIKTI:-$HOME/Documents/\$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK}"
KIP="prova"; SOZ=""; REF="origin/main"; EK=()
while [ $# -gt 0 ]; do
  case "$1" in
    --uygula) KIP="uygula"; SOZ="${2:-}"; shift 2 || shift ;;
    --prova) KIP="prova"; shift ;;
    --ref) REF="$2"; shift 2 ;;
    --resend-inbound-ac) EK+=(--resend-inbound-ac); shift ;;
    --geri) EK+=(--geri "$2"); shift 2 ;;
    *) echo "bilinmeyen bağımsız değişken: $1"; exit 2 ;;
  esac
done
if [ "$KIP" = "uygula" ] && [ -z "$SOZ" ]; then echo "söz gerekli: bash $0 --uygula \"evet\""; exit 2; fi
mkdir -p "$CIKTI"
LOG="$CIKTI/log-$(date +%Y%m%d-%H%M%S)-$KIP.txt"

kos() {  # $1 = prova|uygula
  local T; T="$(mktemp -d "${TMPDIR:-/tmp}/webhook-kimlik.XXXXXX")"
  git -C "$DEPO" fetch -q origin || { echo "git fetch olmadı"; return 2; }
  for f in n8n-workflows/enrich-lead.json n8n-workflows/cal-booking.json n8n-workflows/mail-inbound.json supabase/migrations/0110_webhook_kimlik.sql; do
    git -C "$DEPO" show "$REF:$f" > "$T/$(basename "$f")" 2>/dev/null || { echo "DUR: $REF:$f okunamadı (PR birleşti mi?)"; rm -rf "$T"; return 2; }
  done
  echo "kaynak $REF $(git -C "$DEPO" rev-parse --short "$REF") · $(date '+%Y-%m-%d %H:%M')"
  "$MOTOR/kasa.sh" n8n-api,supabase-db -- python3 "$BURASI/webhook_kimlik.py" --kip "$1" --soz "$SOZ" \
    --dosyalar "$T" --ref "$REF" --cikti "$CIKTI" ${EK[@]+"${EK[@]}"}
  local rc=$?; rm -rf "$T"; return $rc
}
{
  kos prova; rc=$?
  if [ $rc -ne 0 ]; then echo "PROVA DÜŞTÜ (çıkış $rc) · uygulama yapılmadı"; exit $rc; fi
  if [ "$KIP" = "uygula" ]; then
    echo; kos uygula; rc=$?
    if [ $rc -ne 0 ]; then echo "UYGULAMA DURDU (çıkış $rc) · log: $LOG"; exit $rc; fi
    echo "şefe 'webhook kimlik uygulandı' yaz; şef canlıyı ölçer · log: $LOG"
  fi
} 2>&1 | tee "$LOG"
exit "${PIPESTATUS[0]}"
