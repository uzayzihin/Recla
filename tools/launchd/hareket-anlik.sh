#!/usr/bin/env bash
# ============================================================================
# Anlık hareket gönderici (K24 · olay tetikli) · launchd sürekli koşturur (app.recla.hareket-anlik.plist)
# ============================================================================
# Ne yapar: hareket_sayac.py --izle. En çok 55 sn'de bir döküm köklerinin ve defterin imzasına (yalnız stat) ve sınıf sınıf koşana
#   (K25: ps · döküm · denetçi · aktif akış · zamanlı iş · servis ucu) bakar; değiştiyse hafif tur (git · akış · arşiv YOK, onlar 900 sn turunda) + sürüm 5 paketi → /robots/anlik.json ve
#   /robots/sayac.json. Değişim yoksa tur da gönderim de yok. 900 sn toplayıcısı (hareket-topla.sh, app.recla.hareket) AYNEN kalır.
# Sır: kasa.sh verir (robot-hareket webhook başlığı + n8n-api: K25 aktif akış sayısı, salt okur GET); sır ekrana ve diske yazılmaz.
# Bu betik DEPODA HAZIR durur; launchd'ye YÜKLEMEK kullanıcının adımıdır (0089 canlıya çıktıktan sonra; PR gövdesi ve
# tools/kur/README.md "Anlık gönderim" bölümü). 0089 yokken koşarsa her değişimde "sayaç GÖNDERİLMEDİ" yazar, yerel defteri tazeler.
# Aralık 55 sn: yazımdan yayına en kötü ≈ 55 + imza (~0,9 sn) + tur (29 Eyl ölçümü 0,2-1,6 sn) < 60 sn (K24 "anlik.json 60 sn").
# ============================================================================
set -uo pipefail
DEPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
KASA_SH="${RECLA_KASA_SH:-$HOME/Documents/\$/Robotlar/motor/kasa.sh}"
PY="${RECLA_PYTHON:-/usr/bin/python3}"
printf '%s ' "$(date '+%Y-%m-%d %H:%M:%S')"
[ -x "$KASA_SH" ] || { echo "kasa.sh yok: $KASA_SH"; exit 2; }
echo "anlık gönderici başlıyor"
exec "$KASA_SH" n8n-api,robot-hareket -- "$PY" "$DEPO/tools/kur/hareket_sayac.py" --izle --aralik 55
