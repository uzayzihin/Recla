#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Dinamik yazı (iPhone Dynamic Type) · web sayfasının yazı boylarını iPhone'un «Yazı Boyutu» ayarına bağlar.

NEDEN (recla-bilinc#791, #788 §4): iOS Simülatöründe en büyük yazı boyutunda Safari'nin kendi çubuğu büyüdü, sayfanın
yazısı hiç büyümedi. Kök sebep: her öğenin yazı boyu sabit pikseldi (vaka 90+ yer, taslak 40+ yer); yalnız gövde
`-apple-system-body`'ye bağlıydı ve her öğe onu eziyordu.

NE YAPAR (yalnız <style> içinde; metin, bağlantı, görsel değişmez):
  · kök: `html{font-size:17px}` + yalnız iPhone/iPad Safari'de `html{font:-apple-system-body}` → 1rem = kullanıcının gövde boyu
    (varsayılan 17px; en büyük erişilebilirlik boyunda 53px). macOS Safari'nin 13px gövdesi kökü küçültmesin diye
    `-webkit-touch-callout` ile yalnız dokunmatik Safari.
  · `font-size:Npx` · N ≤ 17 → calc(Nrem/17) (tam ölçek, Apple gövde/dipnot gibi)
                      N > 17 → max(Npx, min(N/17 rem, 1.13rem)) (başlık: varsayılanda aynen N, en büyük boyda ~60px tavan;
                      Apple tablosu: Large Title 34→60, Title1 28→58, Body 17→53)
  · `font:Npx/...` kısaltması aynı kuralla.
  Varsayılan yazı boyunda (1rem = 17px) her değer eskisinin aynısıdır: görünüm değişmez.

SAYFADA ELLE DURAN DİZİLİM KURALLARI (yayında yorum yok, açıklaması burada; ölçüm #791):
  · body{overflow-wrap:anywhere}: sığmayan kelime satırdan taşmaz, gerektiğinde bölünür (varsayılan boyda etkisiz).
  · iki sütunlu ızgaralar minmax(min(100%,max(calc(50% - 6px),8rem)),1fr): varsayılanda yine 2 sütun, büyük yazıda 1.
  · yan yana satırlar (saat sütunu, numaralı daireler, «Ne yaptık» satırları) flex-wrap + rem tabanlı genişlik: büyük yazıda alt alta.
  · daireler rem ile büyür (calc(Nrem/17)); sabit yükseklikli kutu min-height olur.
  · html{container-type:inline-size} + @container (max-width:12em): ekran, iPhone gövde yazısının 12 katından darsa
    (375px ekranda AX2 ve üstü) simge yazının üstüne çıkar, kart ve düğme iç boşluğu daralır (HIG Typography).
  · gezinti çubuğu (.ust, .logo) ve yüzen düğme min(…, Npx): Apple'da çubuk yazısı Dynamic Type ile büyümez (Large Content Viewer).
  · hap köşesi 999px yerine 1.3em: tek satırda yine kapsül, çok satırda elips olmaz.
  · VoiceOver: süs SVG'si ve ▼ okları aria-hidden; düğmedeki ✓ 🎙 ■ ayrı aria-hidden kapta (yazı aynı);
    «✓» adım dairesi «Yapıldı» diye okunur.

  python3 tools/kur/dinamik_yazi.py --sina [dosya…]    sabit piksel yazı boyu sayısı (0 olmalı)
  python3 tools/kur/dinamik_yazi.py --uygula [dosya…]  dönüştürür (tekrar koşmak zararsız)
"""
import os
import pathlib
import re
import sys

DEPO = pathlib.Path(__file__).resolve().parent.parent.parent
VARSAYILAN = ["vaka/elifyatirim/index.html", "vaka/elifyatirim/prototip1/index.html"]
TABAN = 17.0
KOK = ("html{font-size:17px}@supports (font:-apple-system-body) and (-webkit-touch-callout:none)"
       "{html{font:-apple-system-body}body{font-size:1rem}}")
ISARET = KOK   # yayında yorum yok (yorum süzgeci B15): kök kuralın kendisi işarettir

STIL = re.compile(r"(<style[^>]*>)([\s\S]*?)(</style>)")
FS = re.compile(r"font-size:\s*(\d+(?:\.\d+)?)px")
FONT = re.compile(r"(\bfont:\s*)(\d+(?:\.\d+)?)px")


def _sayi(x):
    s = ("%.4f" % x).rstrip("0").rstrip(".")
    return s


def boy(n):
    n = float(n)
    rem = "calc(%srem/17)" % _sayi(n)   # tam bölme: varsayılanda bire bir N piksel
    if n <= TABAN:
        return rem
    return "max(%spx,min(%s,1.13rem))" % (_sayi(n), rem)


def donustur_stil(css):
    css = FS.sub(lambda m: "font-size:" + boy(m.group(1)), css)
    css = FONT.sub(lambda m: m.group(1) + "calc(%srem/17)" % _sayi(float(m.group(2))), css)
    return css


def uygula(metin):
    def bir(m):
        govde = donustur_stil(m.group(2))
        return m.group(1) + govde + m.group(3)
    yeni = STIL.sub(bir, metin)
    if ISARET not in yeni:
        # kök kuralı ilk <style>'ın sonuna: sonraki kuralların hepsi rem'i bu köke göre okur
        yeni = yeni.replace("</style>", KOK + "\n</style>", 1)
    return yeni


def sabit_say(metin):
    n = 0
    for m in STIL.finditer(metin):
        css = m.group(2).replace(KOK, "")   # kökün kendi 17px tabanı sayılmaz
        n += len(FS.findall(css)) + len(FONT.findall(css))
    n += len(re.findall(r'style="[^"]*font-size:\s*\d+(?:\.\d+)?px', metin))
    return n


def main(arg):
    kip = arg[0] if arg else "--sina"
    dosyalar = [(DEPO / d).resolve() for d in (arg[1:] or VARSAYILAN)]
    toplam = 0
    for d in dosyalar:
        m = d.read_text(encoding="utf-8")
        if kip == "--uygula":
            y = uygula(m)
            if y != m:
                d.write_text(y, encoding="utf-8")
            m = y
        s = sabit_say(m)
        toplam += s
        print("%s · sabit piksel yazı boyu %d · kök %s" % (os.path.relpath(d, DEPO), s, "var" if ISARET in m else "YOK"))
    return 1 if (kip == "--sina" and toplam) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
