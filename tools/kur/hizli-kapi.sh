#!/bin/bash
# Sayfa değişikliğinden önce bütün sayfa kapıları (tam CI ~6 dk; bu ~1 dk).
# Doğuş: 21 Kas, Recla#319 · yalnız 3 test koşulup «alıcı» kapısı (f5-musteri) CI'da kaçtı.
cd "$(git rev-parse --show-toplevel)" || exit 1
k=0
for t in kamu-suzgec yayin-ic-iz vaka-askida f5-musteri hukuk-isleyenler yorum-suz elif-iphone sozluk-kapi; do
  [ -f "test/$t.test.mjs" ] || continue
  r=$(node --test "test/$t.test.mjs" 2>&1 | grep -E "ℹ fail " | grep -o '[0-9]*$')
  printf '%-20s %s\n' "$t" "$([ "${r:-1}" = 0 ] && echo yeşil || echo KIRMIZI)"; [ "${r:-1}" = 0 ] || k=1
done
# Elif metin kapısı (recla-bilinc#773, #785): prototip1 metni metin makinesi çıktısına eşit mi. Kaynak bu Mac'te yoksa atlanır.
T="$(git rev-parse --show-toplevel)"; O="$(cd "$T/../.." 2>/dev/null && pwd)/Bilinc/orkestra"
if [ -f "$O/araclar/beaver/metin_kapisi.py" ] && [ -f "$O/plan-anlik/20261121-METIN-MAKINESI/kiraci-elifyatirim/PROTOTIP1-METIN.json" ]; then
  if (cd "$O" && python3 -I araclar/beaver/metin_kapisi.py "$T/vaka/elifyatirim/prototip1/index.html" --makine plan-anlik/20261121-METIN-MAKINESI/kiraci-elifyatirim/PROTOTIP1-METIN.json >/dev/null 2>&1); then printf '%-20s %s\n' elif-metin-kapisi yeşil; else printf '%-20s %s\n' elif-metin-kapisi KIRMIZI; k=1; fi
fi
exit $k
