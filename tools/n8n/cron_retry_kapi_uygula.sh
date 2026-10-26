#!/usr/bin/env bash
# cron-retry boş kuyruk kapısı · kullanım:
#   bash tools/n8n/cron_retry_kapi_uygula.sh             → prova (canlıya yazmaz)
#   bash tools/n8n/cron_retry_kapi_uygula.sh --uygula    → yedek + kapı ekle + yapısal ölçüm
set -euo pipefail
BURASI="$(cd "$(dirname "$0")" && pwd)"
MOTOR="${RECLA_MOTOR:-$HOME/Documents/\$/Robotlar/motor}"
KLASOR="$HOME/Documents/\$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK"
DAMGA="$(date +%Y%m%d-%H%M%S)"
EK=()
[ "${1:-}" = "--uygula" ] && EK=(--uygula)
"$MOTOR/kasa.sh" n8n-api -- python3 "$BURASI/cron_retry_kapi.py" --yedek "$KLASOR/cron-retry-yedek-$DAMGA" "${EK[@]+"${EK[@]}"}" 2>&1 | tee "$KLASOR/log-cron-retry-$DAMGA.txt"
exit "${PIPESTATUS[0]}"
