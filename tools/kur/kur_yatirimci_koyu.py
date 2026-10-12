#!/usr/bin/env python3
# /yatirimci koyu katmanı (E yatirimci · şef kararı B35). Kullanıcı 28 Eyl 05:49: "simdiki yatirimci sayfasi siyah oyle kalsin";
# 04:55: "yatirimci sayfasini kim yaptiysa … o tipi koru". Sayfa sistem açık temada da koyu açılır: <html data-theme="dark"> + rc-proto
# betiğinden sonra koşan tek satır (kayıtlı prototip seçimi "acik" olsa bile koyu kalır). Renkler yeni değil: bütün katmanların zaten
# var olan koyu PPB jetonları ([data-theme="dark"]) devreye girer; yalnız izin kümesi dışında kalan koyu pb2 tonları ve saf siyah gölgeler
# bu sayfada izinli jetonlara bağlanır (Recla Beyni #121110 gölge · Claude iPhone #323232 / #363635 / #262626 / #F0EFEC / #F9F9F7).
# Seçici özgüllüğü (0,4,1) pb2 koyu kuralını (:root[data-zemin="duz"][data-theme="dark"], 0,3,0) geçer.
# Tekrar koşturulabilir: blok varsa yerinde yenilenir. Bloklar yorumsuz basılır (yayında iç not yok).
#   python3 tools/kur/kur_yatirimci_koyu.py          → yatirimci.html'e basar
#   python3 tools/kur/kur_yatirimci_koyu.py --sina   → basılı sayfa üreticiyle aynı mı (0 = aynı, 1 = farklı)
import re, sys
import sys as _s; _s.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent)); import ka22_yol as K22
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
SAYFA = K22.yol(KOK, "yatirimci.html")   # KA22: eski /yatirimci old/ altında
ISARET = "data-koyu-sabit"

JS = '<script id="koyu-sabit">document.documentElement.setAttribute("data-theme","dark")</script>'

# Gölge rengi: Recla Beyni #121110 (18,17,16). Koyu pb2 tonları: Claude iPhone ölçümündeki koyu jetonlar (pb2_katman.src.css).
G = "18,17,16"
CSS = ('<style id="koyu-sabit-css">'
       ':root[' + ISARET + ']{color-scheme:dark}'
       'html:root[' + ISARET + '][' + ISARET + '][' + ISARET + ']{'
       '--golge:0 2px 14px rgba(' + G + ',.35);--golge-buyuk:0 6px 20px rgba(' + G + ',.5);'
       '--pb2-yuvarlak:#323232;--pb2-yuvarlak-kenar:#363635;--pb2-golge:0 1px 3px rgba(' + G + ',.4);'
       '--pb2-perde:rgba(' + G + ',.5);--pb2-hap:#F9F9F7;--pb2-hap2:#323232;--pb2-secili:#262626;--pb2-kod:#F0EFEC}'
       'html:root[' + ISARET + '][' + ISARET + '][' + ISARET + '] .pb2-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece),'
       'inset 0 0 0 1px var(--cizgi),inset 14px 0 24px -14px rgba(' + G + ',.10)}'
       '</style>')

BLOK_RE = re.compile(r'<script id="koyu-sabit">.*?</script><style id="koyu-sabit-css">.*?</style>', re.S)


def bas(s: str) -> str:
    s = BLOK_RE.sub("", s)
    s = re.sub(r'<html lang="tr"(?: data-theme="dark")?(?: ' + ISARET + r')?>',
               '<html lang="tr" data-theme="dark" ' + ISARET + '>', s, count=1)
    if ('<html lang="tr" data-theme="dark" ' + ISARET + '>') not in s:
        raise SystemExit("DURDU: <html lang=\"tr\"> bulunamadı")
    if s.count("</head>") != 1:
        raise SystemExit("DURDU: </head> sayısı %d" % s.count("</head>"))
    if "<!--rc-canli-css-->" in s:   # tek-son katmanı varsa onun önüne (kur_tek_son CBLOK </head> önünde)
        return s.replace("<!--rc-canli-css-->", JS + CSS + "<!--rc-canli-css-->", 1)
    return s.replace("</head>", JS + CSS + "</head>", 1)


def main():
    eski = SAYFA.read_text(encoding="utf-8")
    yeni = bas(eski)
    if bas(yeni) != yeni:
        raise SystemExit("DURDU: ikinci basım farklı (tekrar koşturulamaz)")
    if "--sina" in sys.argv:
        print("aynı" if yeni == eski else "farklı")
        sys.exit(0 if yeni == eski else 1)
    if yeni != eski:
        SAYFA.write_text(yeni, encoding="utf-8")
    print("yatirimci.html", "değişti" if yeni != eski else "aynı", "· blok 1 · html data-theme=dark")


if __name__ == "__main__":
    main()
