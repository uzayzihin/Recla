"""KA22 meta (12 Eki 2026): kök sayfaların <title> + açıklamasını tools/kur/ka22-meta.tsv'den yazar (title · description · og · twitter;
JSON-LD'deki aynı dizgeler de). Aday metin = sayfanın kendi metninden derleme (SM yazım fişi plan-anlik/20261012-KA22-META), insider onayı
birleştirme öncesi bekliyor. Kural: başlık 50-60 · açıklama 150-160 (ders TBhS34km kareler-ocr.jsonl:212).
Robot günlükleri: açıklamadaki koşu sayıları sayfanın kendi özet cümlesinde (section.log-bas: sayaç satırı + özet cümlesi) birebir geçmeli → sayı elle yazılmaz.
  python3 tools/kur/ka22_meta.py --uygula     yazar (değişmeyen dosya yazılmaz)
  python3 tools/kur/ka22_meta.py --denetle    yazmaz; uzunluk + sayı eşliği + yarım cümle sorunu sayar (çıkış 1 = sorun)"""
import html, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
TSV = pathlib.Path(__file__).resolve().parent / "ka22-meta.tsv"
_UZ = re.compile(r"\s*\(\d+\)(\s*\[değişmez\])?\s*$")


def _dosya(yol):
    y = yol.strip("/")
    for r in ([y + "/index.html", y + ".html"] if y else ["index.html"]):
        if (KOK / r).is_file():
            return r
    raise SystemExit("ka22_meta: %s için dosya yok. BASILMADI" % yol)


def satirlar():
    out = []
    for i, l in enumerate(TSV.read_text(encoding="utf-8").splitlines()[1:], 2):
        c = l.split("\t")
        out.append((_dosya(c[0]), _UZ.sub("", c[2]), _UZ.sub("", c[4]), i))
    return out


def _esc(s):
    return html.escape(s, quote=True).replace("&#x27;", "'")


def _bas(s):
    return s.split("</head>", 1)[0]


def oku(h):
    t = re.search(r"<title>([^<]*)</title>", h)
    d = re.search(r'<meta name="description" content="([^"]*)"', h)
    return (t.group(1) if t else None), (d.group(1) if d else None)


def yaz(h, t, d):
    bas, gov = h.split("</head>", 1)
    et, ed = oku(h)
    for eski, yeni in ((et, _esc(t)), (ed, _esc(d))):
        if eski and eski != yeni:
            bas = bas.replace('"%s"' % eski, '"%s"' % yeni).replace(">%s<" % eski, ">%s<" % yeni)
            jeski, jyeni = html.unescape(eski).replace('"', '\\"'), html.unescape(yeni).replace('"', '\\"')
            bas = bas.replace('"%s"' % jeski, '"%s"' % jyeni)
    return bas + "</head>" + gov


def sorunlar(r, h, t, d):
    s = []
    tl, dl = len(t), len(d)
    if not 50 <= tl <= 60: s.append("%s: başlık %d" % (r, tl))
    if not 150 <= dl <= 160: s.append("%s: açıklama %d" % (r, dl))
    if not re.search(r"[.!?…]$", d): s.append("%s: açıklama yarım cümle" % r)
    if re.match(r"robots/[^/]+/log/index\.html$", r):
        gov = h.split("</head>", 1)[1]
        oz = re.search(r'<section class="bolum log-bas">(.*?)</section>', gov, re.S)   # sayfanın kendi özeti: sayaç satırı + özet cümlesi
        oz = oz.group(1) if oz else ""
        ozm = html.unescape(re.sub(r"<[^>]+>", "", oz))
        for n in re.findall(r"\d+", d):
            if n not in re.findall(r"\d+", ozm): s.append("%s: açıklamadaki %s özet cümlesinde yok" % (r, n))
    return s


def main():
    uygula = "--uygula" in sys.argv
    hata, deg = [], 0
    for r, t, d, _ in satirlar():
        p = KOK / r; h = p.read_text(encoding="utf-8")
        y = yaz(h, t, d) if uygula else h
        hata += sorunlar(r, h, t, d)
        if uygula and y != h:
            p.write_text(y, encoding="utf-8"); deg += 1
        if uygula:
            ot, od = oku(y)
            if (html.unescape(ot), html.unescape(od)) != (t, d): hata.append("%s: yazılan ≠ aday" % r)
    print("ka22_meta: %d sayfa · değişen %d · sorun %d" % (len(satirlar()), deg, len(hata)))
    for x in hata: print("  " + x)
    return 1 if hata else 0


if __name__ == "__main__":
    sys.exit(main())
