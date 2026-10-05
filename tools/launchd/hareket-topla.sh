#!/usr/bin/env bash
# ============================================================================
# Robot hareketi toplayıcısı · launchd her 15 dakikada bir koşturur (app.recla.hareket.plist)
# ============================================================================
# Ne yapar: Robotlar/*/kayit + main'e birleşmeler + n8n çalışmaları (salt okuma) → temizlenmiş paket
#   → n8n "Robot Hareketi" webhook'u → robot_hareket_yaz() (0078). Sayfa: recla.app/robots "Canlı hareket".
#   Ardından hareket_sayac.py --gonder: bütün dökümlerin asla azalmayan sayacı (0089, sürüm 5) → /robots/sayac.json.
# Sır: kasa.sh verir (n8n-api okuma + robot-hareket webhook başlığı); sır ekrana ve diske yazılmaz.
# Bu betik DEPODA HAZIR durur; launchd'ye YÜKLEMEK şefin işi (tools/kur/README.md "Canlı hareket" bölümü).
# Hata olursa çıkış kodu ≠ 0 ve günlükte tek satır sebep; sayfa bu durumda "akış durdu" der, gizlemez.
# ============================================================================
set -uo pipefail
# gh yalnız ~/.local/bin'de; launchd PATH'i (plist:28-29) onu içermiyor → hareket.py _gh "okunamadi" (28-OLAY O52-O57, 2 Eki).
export PATH="$HOME/.local/bin:$PATH"
DEPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
KASA_SH="${RECLA_KASA_SH:-$HOME/Documents/\$/Robotlar/motor/kasa.sh}"
PY="${RECLA_PYTHON:-/usr/bin/python3}"
printf '%s ' "$(date '+%Y-%m-%d %H:%M:%S')"
[ -x "$KASA_SH" ] || { echo "kasa.sh yok: $KASA_SH"; exit 2; }
# main'e birleşmeler origin/main'den okunur; fetch olmazsa yerel origin/main ile devam (satır eksik kalabilir, uydurulmaz).
git -C "$DEPO" fetch -q origin main 2>/dev/null || printf '(git fetch olmadı) '
"$KASA_SH" n8n-api,robot-hareket -- "$PY" "$DEPO/tools/kur/hareket.py" --gonder
kod=$?
# Asla azalmayan sayaç (0089 · S22): bütün dökümler artımlı okunur (~/.recla/hareket-defter.sqlite; ilk tur ~2 dk, sonrakiler ~1-2 sn)
# → sürüm 5 paketi → /robots/sayac.json + /robots/anlik.json. 0089 uygulanmadıysa "sayaç GÖNDERİLMEDİ" yazar, 0 döner (yerel defter
# yine tazelenir). Hareket gönderimi düştüyse de koşar: sayaç o gönderime bağlı değil.
printf '%s ' "$(date '+%Y-%m-%d %H:%M:%S')"
"$KASA_SH" n8n-api,robot-hareket -- "$PY" "$DEPO/tools/kur/hareket_sayac.py" --gonder
kod2=$?
[ "$kod" -ne 0 ] && exit "$kod"
exit "$kod2"
