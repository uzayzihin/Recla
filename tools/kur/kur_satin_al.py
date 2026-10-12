#!/usr/bin/env python3
"""/satin-al + /satin-al/sirada · E dalgası satin-al işçisi (2 Eki, şef Recla Move [2480c3]) · YALNIZ PROTOTİP.

Sayfa metnine dokunmaz: iki sayfanın <head> sonundaki işaretli bloğu (<!--rc-proto--> … <!--/rc-proto-->) tek prototipin
ortak bloğuyla doldurur (menü, şerit, palet, Recla Beyni katmanı). Blok bütün sayfalarda bayt bayt aynıdır; kaynak olarak
hakkimizda.html okunur. Birleştirici kur_birlesik.py / kur_pb_v2_site.py koşturunca blok zaten yeniden basılır (işaretler arası silinip yazılır).

  python3 tools/kur/kur_satin_al.py          # bloğu doldurur
  python3 tools/kur/kur_satin_al.py --sina   # yazmaz; iki sayfada blok kaynakla aynı mı (çıkış 0/1)
"""
import pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
KAYNAK = K / 'randevu.html'   # KA22 · DKS §AO3: old/ arşivi artık basılmıyor; ortak blok canlıda 25 sayfada bayt eşit, kaynak canlı sayfa
SAYFALAR = (K / 'satin-al/index.html', K / 'satin-al/sirada/index.html')
DESEN = re.compile(re.escape(BAS) + '.*?' + re.escape(SON), re.S)


def blok():
    m = DESEN.search(KAYNAK.read_text(encoding='utf-8'))
    if not m:
        sys.exit(f'blok yok: {KAYNAK}')
    # KA22: taşınmayan canlı sayfalarda eski çapalar yeni karşılığına (8452d3e2); kaynak arşiv sayfasında eski çapa kalır
    return m.group(0).replace('<a href="/robots#sistemler">', '<a href="/robots/sistemler">').replace('<a href="/robots#araclar">', '<a href="/robots/araclar">')


def main():
    b, sina, kotu = blok(), '--sina' in sys.argv, 0
    for p in SAYFALAR:
        s = p.read_text(encoding='utf-8')
        n = len(DESEN.findall(s))
        if n != 1:
            print(f'✗ {p.relative_to(K)}: işaret çifti {n}'); kotu += 1; continue
        if sina:
            ayni = DESEN.search(s).group(0) == b
            print(('✓' if ayni else '✗'), p.relative_to(K)); kotu += not ayni; continue
        p.write_text(DESEN.sub(lambda _: b, s), encoding='utf-8')
        print('yazıldı', p.relative_to(K), len(b), 'bayt blok')
    sys.exit(1 if kotu else 0)


if __name__ == '__main__':
    main()
