"""KA22 SEO son işleme (12 Eki 2026): köke taşınan (magician) sayfalar eski üreticilerin son işleme adımından (kur_cerceve.py:270-277
og:image · kur_cevap JSON-LD) hiç geçmedi → main'de 14/16 olan SEO kapısı #162'de 10/16'ya düştü. Bu adım sitemap'teki kök sayfalara:
  og     og:image (+ boyut, twitter:card, og:type, og:url) yoksa ekler · görsel = sitenin tek kapağı /public/og-cover.png (main'deki aynı)
  ld     JSON-LD bloğu hiç yoksa: #kurum + #site düğümleri (sitedeki birebir) + WebPage (sayfanın kendi başlık · açıklama · kanonik · dil;
         dateModified = sitemap lastmod). Yazar/kişi düğümü EKLENMEZ (uydurma yazar yok).
  sss    FAQPage'de yalnız sorusu sayfada GÖRÜNEN girdi kalır; cevap birebir görünmüyorsa sayfanın kendi görünen cevabı yazılır (Google: işaretleme görünür içerik olmalı); JSON-LD 'alıcı',
         sayfa 'müşteri' diyorsa görünen biçim alınır (patronun müşterisi, 9 Eki kuralı). Ana sayfanın SSS'si /sss'e taşındığı için
         ana sayfanın FAQPage'i /sss'te görünür girdilerle /sss'e geçer.
Yeni metin yazılmaz: her değer sayfanın kendisinden ya da sitedeki mevcut düğümden.
  python3 tools/kur/ka22_seo.py --uygula | --denetle"""
import html, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
SITE = "https://recla.app"
OG = ('<meta property="og:image" content="https://recla.app/public/og-cover.png">\n'
      '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
      '<meta name="twitter:card" content="summary_large_image">')
LD_RE = re.compile(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', re.S)


def sitemap():
    x = (KOK / "sitemap.xml").read_text(encoding="utf-8")
    out = []
    for loc, lm in re.findall(r"<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>", x):
        y = loc[len(SITE):].strip("/")
        for r in ([y + "/index.html", y + ".html"] if y else ["index.html"]):
            if (KOK / r).is_file():
                out.append((r, loc, lm)); break
    return out


def gorunur(h):
    g = h.split("</head>", 1)[1]
    g = re.sub(r"<(script|style|template)\b.*?</\1>", " ", g, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", g)))


def _n(s):
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def _meta(h, ad):
    m = re.search(r'<meta (?:name|property)="%s" content="([^"]*)"' % re.escape(ad), h)
    return html.unescape(m.group(1)) if m else None


def og(h, loc):
    if 'property="og:image"' in h:
        return h, 0
    ek = OG
    if 'property="og:type"' not in h: ek = '<meta property="og:type" content="website">\n' + ek
    if 'property="og:url"' not in h: ek = '<meta property="og:url" content="%s">\n' % loc + ek
    i = h.index("</head>")
    return h[:i] + ek + "\n" + h[i:], 1


def _ortak():
    for b in LD_RE.findall((KOK / "hakkimizda/index.html").read_text(encoding="utf-8")):
        g = json.loads(b).get("@graph", [])
        k = [n for n in g if n.get("@id") in (SITE + "/#kurum", SITE + "/#site")]
        if len(k) == 2: return k
    raise SystemExit("ka22_seo: #kurum/#site düğümü bulunamadı. BASILMADI")


def ld(h, loc, lm):
    if LD_RE.search(h):
        return h, 0
    t = html.unescape(re.search(r"<title>([^<]*)</title>", h).group(1))
    lang = re.search(r'<html[^>]*\blang="(tr|en)"', h).group(1)
    sayfa = {"@type": "WebPage", "@id": loc + "#sayfa", "url": loc, "name": t, "description": _meta(h, "description") or "",
             "inLanguage": lang, "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#kurum"}, "dateModified": lm}
    g = {"@context": "https://schema.org", "@graph": _ortak() + [sayfa]}
    j = json.dumps(g, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    i = h.index("</head>")
    return h[:i] + '<script type="application/ld+json" data-kaynak="ka22-seo">' + j + "</script>\n" + h[i:], 1


def _metin(parca):
    parca = re.sub(r'<code class="k"[^>]*>.*?</code>', " ", parca, flags=re.S)   # Kaynak İzi çipi cevap metni değil
    return _n(re.sub(r"<[^>]+>", " ", parca))


def _sayfa_cevabi(h, q):
    """Sorunun sayfadaki görünen cevabı: <summary>soru</summary> → izleyen div.cevap · başlık (h1-h3) → izleyen ilk <p>."""
    g = h.split("</head>", 1)[1]
    for m in re.finditer(r"<(summary|h[1-3])\b[^>]*>(.*?)</\1>", g, re.S):
        if _metin(m.group(2)) != _n(q): continue
        k = g[m.end():]
        c = re.match(r'\s*<div class="cevap">(.*?)</div>\s*</details>', k, re.S) if m.group(1) == "summary" else None
        if not c and m.group(1) != "summary":
            c = re.match(r"(?:\s*</?(?:div|section)\b[^>]*>)*\s*<p\b[^>]*>(.*?)</p>", k, re.S)
        if c:
            t = _metin(c.group(1))
            if t: return t
    return None


def _gorunen_bicim(q, a, gt, h=None):
    """(soru, cevap) sayfada görünen biçimiyle; soru görünmüyorsa None. Cevap birebir görünmüyorsa sayfanın kendi cevabı alınır."""
    for d in (lambda s: s, lambda s: s.replace("Alıcı", "Müşteri").replace("alıcı", "müşteri")):
        if _n(d(q)) not in gt: continue
        if _n(d(a)) in gt: return d(q), d(a)
        c = _sayfa_cevabi(h, d(q)) if h else None
        if c: return d(q), c
    return None


def _faq_dugum(h):
    """(blok eşleşmesi, @graph'lı sarmal, düğüm sırası). Tek düğümlü blok ({"@type": "FAQPage"}) @graph'a sarılır."""
    for m in LD_RE.finditer(h):
        g = json.loads(m.group(1))
        if "@graph" not in g:
            if g.get("@type") == "FAQPage":
                c = g.pop("@context", "https://schema.org")
                return m, {"@context": c, "@graph": [g], "_tek": True}, 0
            continue
        for i, n in enumerate(g["@graph"]):
            if n.get("@type") == "FAQPage":
                return m, g, i
    return None, None, None


def _yaz_blok(h, m, g):
    if g.pop("_tek", False):
        if not g["@graph"]:   # tek düğümlü FAQPage bloğu boşaldı → blok tümden kalkar
            bas = h.rfind("<script", 0, m.start(1)); son = h.index("</script>", m.end(1)) + len("</script>")
            return h[:bas] + h[son:].lstrip("\n")
        d = dict(g["@graph"][0]); d = {"@context": g["@context"], **d}
        return h[:m.start(1)] + json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + h[m.end(1):]
    return h[:m.start(1)] + json.dumps(g, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + h[m.end(1):]


def sss(sayfalar):
    """FAQPage girdilerini görünürle hizala; ana sayfanınkini /sss'e taşı. Dönüş {rel: yeni html}, sayaç."""
    yeni, say = {}, {"kalan": 0, "dusen": 0, "tasinan": 0}
    for r, h in sayfalar.items():
        m, g, i = _faq_dugum(h)
        if m is None: continue
        hedef = "sss/index.html" if r == "index.html" else r
        hh = sayfalar.get(hedef) or (KOK / hedef).read_text(encoding="utf-8")
        gt = gorunur(hh)
        tut = []
        for q in g["@graph"][i]["mainEntity"]:
            b = _gorunen_bicim(q["name"], q["acceptedAnswer"]["text"], gt, hh)
            if b: tut.append({"@type": "Question", "name": b[0], "acceptedAnswer": {"@type": "Answer", "text": b[1]}})
            else: say["dusen"] += 1
        say["kalan"] += len(tut)
        if hedef != r:   # ana sayfa → /sss
            node = dict(g["@graph"][i]); g["@graph"].pop(i)
            yeni[r] = _yaz_blok(h, m, g)
            if tut:
                node["@id"] = SITE + "/sss#sss"; node["mainEntity"] = tut
                sh = yeni.get(hedef) or sayfalar[hedef]
                sm, sg, _ = _faq_dugum(sh)
                if sm is None:
                    b = list(LD_RE.finditer(sh))[0]
                    g2 = json.loads(b.group(1)); g2["@graph"].append(node); yeni[hedef] = _yaz_blok(sh, b, g2)
                say["tasinan"] += len(tut)
        else:
            if tut: g["@graph"][i]["mainEntity"] = tut
            else: g["@graph"].pop(i)
            yeni[r] = _yaz_blok(h, m, g)
    return yeni, say


def main():
    uygula = "--uygula" in sys.argv
    sm = sitemap()
    sayfalar = {r: (KOK / r).read_text(encoding="utf-8") for r, _, _ in sm}
    son, sayac = dict(sayfalar), {"og": 0, "ld": 0}
    for r, loc, lm in sm:
        h, a = og(son[r], loc); h, b = ld(h, loc, lm); son[r] = h; sayac["og"] += a; sayac["ld"] += b
    y, s2 = sss(son); son.update(y)
    deg = [r for r in son if son[r] != sayfalar[r]]
    for r in son: json_ok = [json.loads(x) for x in LD_RE.findall(son[r])]   # geçerli JSON değilse burada patlar
    if uygula:
        for r in deg: (KOK / r).write_text(son[r], encoding="utf-8")
    print("ka22_seo: sayfa %d · og +%d · JSON-LD +%d · SSS kalan %d · düşen %d · /sss'e taşınan %d · değişecek %d%s"
          % (len(sm), sayac["og"], sayac["ld"], s2["kalan"], s2["dusen"], s2["tasinan"], len(deg), "" if uygula else " (yazılmadı)"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
