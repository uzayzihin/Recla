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
exit $k
