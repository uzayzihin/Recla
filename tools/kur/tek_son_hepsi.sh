#!/bin/bash
# TEK SON · bir önizlemenin bütün ölçümleri tek komutta (şef [87765c] 2 Eki: terim + başlık ölçerleri her ölçümde).
# Kullanım: bash tools/kur/tek_son_hepsi.sh <önizleme adresi> <kanıt klasörü>
# Sıra: tek_son_olc (/, /app, /app alt sayfaları) → tek_son_tum_olc (sitemap + parca + menü, 375/1280 × açık/koyu)
#       → tek_son_s_olc (S1-S16 uçları + bağlantılar) → tek_son_terim_olc (The Run Keyboard · iç terim · prototip · ücretsiz)
#       → tek_son_baslik_olc (/app alt ekranlarında ortada başlık, 375) → tek_son_fiyat_olc (B56) → tek_son_ders_olc (görünür "ders" 0) → tek_son_zincir_olc (/zincir menü + zemin) → tek_son_kampus_olc (görünür kampüs adı 0, /app hapı hariç). Her birinin çıkış kodu ozet.txt'ye yazılır.
set -u
U="$1"; O="$2"; D="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$O/tek-son-olc"; export TEK_URL="$U"; : > "$O/ozet.txt"
node "$D/tek_son_olc.mjs" "$O/tek-son-olc" > "$O/tek-son-olc/log.txt" 2>&1; echo "tek_son_olc rc=$? $(tail -1 "$O/tek-son-olc/log.txt")" >> "$O/ozet.txt"
node "$D/tek_son_tum_olc.mjs" "$O" > "$O/olcum.log" 2>&1; echo "tek_son_tum_olc rc=$? $(tail -1 "$O/olcum.log")" >> "$O/ozet.txt"
node "$D/tek_son_s_olc.mjs" "$O" > "$O/s-olcum.log" 2>&1; echo "tek_son_s_olc rc=$? $(tail -1 "$O/s-olcum.log")" >> "$O/ozet.txt"
node "$D/tek_son_terim_olc.mjs" "$O" "$O/olcum.json" > "$O/terim.log" 2>&1; echo "tek_son_terim_olc rc=$? $(head -1 "$O/terim.log")" >> "$O/ozet.txt"
node "$D/tek_son_baslik_olc.mjs" "$O" > "$O/baslik.log" 2>&1; echo "tek_son_baslik_olc rc=$? $(grep -c 'ORTA YOK' "$O/baslik.log") ekranda ortada başlık yok" >> "$O/ozet.txt"
node "$D/tek_son_fiyat_olc.mjs" "$O" "$O/olcum.json" > "$O/fiyat.log" 2>&1; echo "tek_son_fiyat_olc rc=$? $(head -1 "$O/fiyat.log")" >> "$O/ozet.txt"
node "$D/tek_son_ders_olc.mjs" "$O" "$O/olcum.json" > "$O/ders.log" 2>&1; echo "tek_son_ders_olc rc=$? $(head -1 "$O/ders.log")" >> "$O/ozet.txt"
node "$D/tek_son_zincir_olc.mjs" "$O" > "$O/zincir.log" 2>&1; echo "tek_son_zincir_olc rc=$? menü düğmesi olmayan $(grep -c 'menü düğmesi 0' "$O/zincir.log") / $(wc -l < "$O/zincir.log")" >> "$O/ozet.txt"
node "$D/tek_son_kampus_olc.mjs" "$O" "$O/olcum.json" > "$O/kampus.log" 2>&1; echo "tek_son_kampus_olc rc=$? $(head -1 "$O/kampus.log")" >> "$O/ozet.txt"
cat "$O/ozet.txt"
