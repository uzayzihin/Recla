#!/usr/bin/env bash
# Ret kodu onarımı · kullanım:
#   bash tools/n8n/ret_kodu_uygula.sh              → prova (canlıya yazmaz)
#   bash tools/n8n/ret_kodu_uygula.sh --uygula     → yedek + düzelt + 401 sınaması
set -euo pipefail
BURASI="$(cd "$(dirname "$0")" && pwd)"
MOTOR="${RECLA_MOTOR:-$HOME/Documents/\$/Robotlar/motor}"
YEDEK="$HOME/Documents/\$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK/ret-kodu-yedek-$(date +%Y%m%d-%H%M%S)"
EK=()
[ "${1:-}" = "--uygula" ] && EK=(--uygula)
LOG="$HOME/Documents/\$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK/log-ret-kodu-$(date +%Y%m%d-%H%M%S).txt"
"$MOTOR/kasa.sh" n8n-api -- python3 "$BURASI/ret_kodu.py" --yedek "$YEDEK" "${EK[@]+"${EK[@]}"}" 2>&1 | tee "$LOG"
exit "${PIPESTATUS[0]}"
