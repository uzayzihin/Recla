"""KA22 SEO son işleme (12 Eki 2026): köke taşınan (magician) sayfalar eski üreticilerin son işleme adımından (kur_cerceve.py:270-277
og:image · kur_cevap JSON-LD) hiç geçmedi → main'de 14/16 olan SEO kapısı #162'de 10/16'ya düştü. Bu adım sitemap'teki kök sayfalara:
  og     og:image (+ boyut, twitter:card, og:type, og:url) yoksa ekler · görsel = sitenin tek kapağı /public/og-cover.png (main'deki aynı)
  ld     JSON-LD bloğu hiç yoksa: #kurum + #site düğümleri (sitedeki birebir) + WebPage (sayfanın kendi başlık · açıklama · kanonik · dil;
         dateModified = sitemap lastmod). Kişi (Person) düğümü EKLENMEZ (uydurma yazar yok).
  yazar  DKS §O (12 Eki): /cevap/ sayfası görünür metinde «Yazan: Recla'nın cevap probotu» / «Written by Recla's answer probot» diyorsa
         WebPage.author = #kurum (kurum, kişi değil; XJUqWH34 ASR:80). Beyan yoksa author yazılmaz, --denetle'de sayfa adıyla görünür.
  makale recla-bilinc#735 (SEO-TEMEL SIRA 3-4 «Article/BlogPosting şeması 0, datePublished 0»): /cevap/ yazısına Article düğümü
         (#makale; mainEntityOfPage = WebPage #sayfa) · headline = WebPage.headline ya da görünür H1 ya da başlık (≤110) ·
         datePublished = adresin git'te ilk göründüğü gün (kök, eski düz .html ve m/ yolunun erkeni; lastmod'dan geç olamaz) ·
         dateModified = sitemap lastmod (WebPage ile aynı) · author = #kurum yalnız görünür probot beyanı varsa · publisher = #kurum.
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
             "inLanguage": lang, "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#marka"}, "dateModified": lm}
    if robot_yazar(h):
        sayfa["author"] = {"@id": SITE + "/#kurum"}
    g = {"@context": "https://schema.org", "@graph": _ortak() + [sayfa]}
    j = json.dumps(g, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    i = h.index("</head>")
    return h[:i] + '<script type="application/ld+json" data-kaynak="ka22-seo">' + j + "</script>\n" + h[i:], 1


YAZAR_ROBOT = re.compile(r"(?:Yazan|Written by)\s*:?\s*(?:Recla'nın cevap probotu|Recla's answer probot)")


def robot_yazar(h):
    return bool(YAZAR_ROBOT.search(" ".join(html.unescape(re.sub(r"<[^>]+>", " ", h)).split())))


def yazar(h, r):
    """→ (h, eklenen 0/1, eksik 0/1). Yalnız /cevap/; WebPage'de author yoksa ve görünür robot beyanı varsa #kurum yazılır."""
    if not r.startswith("cevap/"):
        return h, 0, 0
    eklenen = eksik = 0
    def f(m):
        nonlocal eklenen, eksik
        j = json.loads(m.group(2)); g = j.get("@graph") if isinstance(j, dict) else None
        for n in (g if g is not None else [j]):
            if isinstance(n, dict) and n.get("@type") == "WebPage" and not n.get("author"):
                if robot_yazar(h):
                    n["author"] = {"@id": SITE + "/#kurum"}; eklenen += 1
                else:
                    eksik += 1
        return m.group(1) + json.dumps(j, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + m.group(3)
    h2 = re.sub(r'(<script type="application/ld\+json"[^>]*>)(.*?)(</script>)', f, h, flags=re.S)
    return (h2 if eklenen else h), eklenen, eksik


_ILK = {}
def ilk_yayin(r):
    """/cevap/<slug>/index.html → adresin git'te ilk göründüğü gün (ISO) ya da None. Sayfa önce cevap/<slug>.html, sonra m/ altında
    da yaşadı; üç yolun eklendiği ilk commit günlerinin erkeni (yeni metin yok, tarih git'ten)."""
    if r not in _ILK:
        import subprocess
        slug = r[len("cevap/"):-len("/index.html")]
        yollar = ["cevap/%s/index.html" % slug, "cevap/%s.html" % slug, "m/cevap/%s/index.html" % slug, "m/cevap/%s.html" % slug]
        out = subprocess.run(["git", "-C", str(KOK), "log", "--diff-filter=A", "--format=%cs", "--"] + yollar,
                             capture_output=True, text=True).stdout.split()
        _ILK[r] = min(out) if out else None
    return _ILK[r]


def _h1(h):
    m = re.search(r"<h1\b[^>]*>(.*?)</h1>", h.split("</head>", 1)[-1], re.S)
    return _n(re.sub(r"<[^>]+>", " ", m.group(1))) if m else ""


def makale(h, r, loc, lm):
    """→ (h, eklenen/değişen 0/1). Yalnız /cevap/; WebPage'li ka22 JSON-LD grafiğine Article (#makale) yazar ya da tazeler."""
    if not r.startswith("cevap/") or not r.endswith("/index.html"):
        return h, 0
    ilk = ilk_yayin(r)
    if not ilk:
        return h, 0
    ilk = min(ilk, lm)
    degisti = 0
    def f(m):
        nonlocal degisti
        j = json.loads(m.group(2)); g = j.get("@graph") if isinstance(j, dict) else None
        if g is None: return m.group(0)
        wp = [n for n in g if isinstance(n, dict) and n.get("@type") == "WebPage"]
        if len(wp) != 1: return m.group(0)
        w = wp[0]
        t = html.unescape(re.search(r"<title>([^<]*)</title>", h).group(1))
        aday = [w.get("headline") or "", _h1(h), re.sub(r"\s*·\s*Recla$", "", t)]
        bas = next((x for x in aday if x and len(x) <= 110), aday[-1][:110])
        a = {"@type": "Article", "@id": loc + "#makale", "headline": bas, "description": w.get("description") or _meta(h, "description") or "",
             "inLanguage": w.get("inLanguage"), "mainEntityOfPage": {"@id": w.get("@id", loc + "#sayfa")},
             "image": _meta(h, "og:image") or SITE + "/public/og-cover.png", "datePublished": ilk, "dateModified": w.get("dateModified") or lm}
        if robot_yazar(h): a["author"] = {"@id": SITE + "/#kurum"}
        a["publisher"] = {"@id": SITE + "/#kurum"}
        eski = [n for n in g if isinstance(n, dict) and n.get("@type") == "Article"]
        if eski == [a]: return m.group(0)
        j["@graph"] = [n for n in g if not (isinstance(n, dict) and n.get("@type") == "Article")] + [a]
        degisti = 1
        return m.group(1) + json.dumps(j, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + m.group(3)
    h2 = re.sub(r'(<script type="application/ld\+json"[^>]*>)(.*?)(</script>)', f, h, flags=re.S)
    h3 = yazi_etiketleri(h2, loc)
    return h3, int(degisti or h3 != h2)


def _article(h):
    for b in LD_RE.findall(h):
        for n in (json.loads(b).get("@graph") or []):
            if isinstance(n, dict) and n.get("@type") == "Article": return n
    return None


_GUNCEL = re.compile(r'<p class="r-guncel">(?:(?:Yayın|Published): <time datetime="\d{4}-\d\d-\d\d">[^<]*</time> · )?'
                     r'((?:Son güncelleme|Last updated): <time datetime="\d{4}-\d\d-\d\d">[^<]*</time>)</p>')


def yazi_etiketleri(h, loc):
    """recla-bilinc#798 · [WEO 331 #21934] «Each article - same set plus article:published time / article:modified time» ·
    [WEO 331 #21952] «Published February 1, 2026-Updated February 22, 2026». Article düğümünün iki günü (tek kaynak) →
    og:type=article + article:published_time/modified_time + görünür «Yayın: … · Son güncelleme: …» satırı. Yayın tarihi
    kur_ortak._TARIH_SATIR maskesinde: satırı yazmak içeriği "değiştirmez" (lastmod ilerlemez, Ç4)."""
    a = _article(h)
    if not a: return h
    import datetime, kur_ortak as O
    yp, ym = a["datePublished"], a["dateModified"]
    h = h.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">', 1)
    h = re.sub(r'\n?<meta property="article:(?:published|modified)_time" content="[^"]*">', "", h)
    ek = ('\n<meta property="article:published_time" content="%s">\n<meta property="article:modified_time" content="%s">' % (yp, ym))
    i = h.find('<meta property="og:type" content="article">')
    if i < 0: return h
    j = i + len('<meta property="og:type" content="article">')
    h = h[:j] + ek + h[j:]
    en = bool(re.search(r'<html[^>]*\blang="en"', h)); g = datetime.date.fromisoformat(yp)
    yayin = ('Published: <time datetime="%s">%s %d, %d</time> · ' % (yp, O._AY_EN[g.month], g.day, g.year) if en
             else 'Yayın: <time datetime="%s">%s</time> · ' % (yp, O.tarih_uzun(g)))
    return _GUNCEL.sub(lambda m: '<p class="r-guncel">' + yayin + m.group(1) + "</p>", h, count=1)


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


def _nesneler(t):
    """JSON metnindeki her {...} nesnesinin (başlangıç, bitiş) aralığı (dizge içi parantez sayılmaz)."""
    yig, out, q, i = [], [], False, 0
    while i < len(t):
        c = t[i]
        if q:
            if c == "\\": i += 2; continue
            if c == '"': q = False
        elif c == '"': q = True
        elif c == "{": yig.append(i)
        elif c == "}": out.append((yig.pop(), i + 1))
        i += 1
    return out


def _faq_yeri(h):
    """(blok içi başlangıç, bitiş, blok eşleşmesi, düğüm) — FAQPage nesnesinin metindeki aralığı; blok biçimi değişmez."""
    for m in LD_RE.finditer(h):
        t = m.group(1)
        for a, b in _nesneler(t):
            try: n = json.loads(t[a:b])
            except ValueError: continue
            if isinstance(n, dict) and n.get("@type") == "FAQPage":
                return a, b, m, n
    return None


def _dok(n, ornek):
    """Düğümü bloğun kendi biçimiyle yaz (boşluklu blok → boşluklu, sıkı → sıkı)."""
    sik = '":"' in ornek or '":{' in ornek or '":[' in ornek
    return json.dumps(n, ensure_ascii=False, separators=(",", ":") if sik else (", ", ": ")).replace("<", "\\u003c")


def _yerinde(h, yer, yeni):
    """FAQPage nesnesini yeni düğümle değiştir; yeni None ise nesneyi (ve ayıran virgülü) sil, blok boşalırsa blok kalkar."""
    a, b, m, n = yer
    t = m.group(1)
    if yeni is not None:
        t2 = t[:a] + _dok(yeni, t) + t[b:]
    else:
        sol, sag = t[:a].rstrip(), t[b:].lstrip()
        if sol.endswith(","): t2 = sol[:-1] + t[a - (len(t[:a]) - len(sol)):a][:0] + t[b:]
        elif sag.startswith(","): t2 = t[:a] + sag[1:]
        else: t2 = t[:a] + t[b:]
        try: kalan = json.loads(t2)
        except ValueError: kalan = None
        if kalan is None or kalan == {} or (isinstance(kalan, dict) and kalan.get("@graph") == [] ) or t2.strip() == "":
            bas = h.rfind("<script", 0, m.start(1)); son = h.index("</script>", m.end(1)) + len("</script>")
            return h[:bas] + h[son:].lstrip("\n")
    json.loads(t2)   # geçerli kalmalı
    return h[:m.start(1)] + t2 + h[m.end(1):]


def sss(sayfalar):
    """FAQPage girdilerini görünürle hizala (yerinde); ana sayfanınkini /sss'e taşı. Dönüş {rel: yeni html}, sayaç."""
    yeni, say = {}, {"kalan": 0, "dusen": 0, "tasinan": 0}
    for r in list(sayfalar):
        h = yeni.get(r, sayfalar[r])
        yer = _faq_yeri(h)
        if yer is None: continue
        hedef = "sss/index.html" if r == "index.html" else r
        hh = yeni.get(hedef) or sayfalar.get(hedef) or (KOK / hedef).read_text(encoding="utf-8")
        gt = gorunur(hh)
        node = yer[3]; tut = []
        for q in node["mainEntity"]:
            b = _gorunen_bicim(q["name"], q["acceptedAnswer"]["text"], gt, hh)
            if b: tut.append({"@type": "Question", "name": b[0], "acceptedAnswer": {"@type": "Answer", "text": b[1]}})
            else: say["dusen"] += 1
        say["kalan"] += len(tut)
        if [ (q["name"], q["acceptedAnswer"]["text"]) for q in node["mainEntity"] ] == [ (q["name"], q["acceptedAnswer"]["text"]) for q in tut ] and hedef == r:
            continue   # zaten hizalı: dokunma (idempotent)
        yd = dict(node); yd["mainEntity"] = tut
        if hedef != r:   # ana sayfa → /sss
            yeni[r] = _yerinde(h, yer, None)
            if tut and _faq_yeri(hh) is None:
                yd["@id"] = SITE + "/sss#sss"
                m0 = list(LD_RE.finditer(hh))[0]; g2 = json.loads(m0.group(1))
                g2.setdefault("@graph", []).append({k: v for k, v in yd.items() if k != "@context"})
                yeni[hedef] = hh[:m0.start(1)] + _dok(g2, m0.group(1)) + hh[m0.end(1):]
                say["tasinan"] += len(tut)
        else:
            yeni[r] = _yerinde(h, yer, yd if tut else None)
    return yeni, say


def main():
    uygula = "--uygula" in sys.argv
    sm = sitemap()
    sayfalar = {r: (KOK / r).read_text(encoding="utf-8") for r, _, _ in sm}
    son, sayac = dict(sayfalar), {"og": 0, "ld": 0, "yazar": 0, "makale": 0}
    yazarsiz = []
    for r, loc, lm in sm:
        h, a = og(son[r], loc); h, b = ld(h, loc, lm); h, c, e = yazar(h, r); h, d = makale(h, r, loc, lm); son[r] = h
        sayac["og"] += a; sayac["ld"] += b; sayac["yazar"] += c; sayac["makale"] += d
        if e: yazarsiz.append(r)
    y, s2 = sss(son); son.update(y)
    deg = [r for r in son if son[r] != sayfalar[r]]
    for r in son: [json.loads(x) for x in LD_RE.findall(son[r])]   # geçerli JSON değilse burada patlar
    if uygula:
        for r in deg: (KOK / r).write_text(son[r], encoding="utf-8")
    print("ka22_seo: sayfa %d · og +%d · JSON-LD +%d · yazar +%d · Article ±%d · SSS kalan %d · düşen %d · /sss'e taşınan %d · değişecek %d%s"
          % (len(sm), sayac["og"], sayac["ld"], sayac["yazar"], sayac["makale"], s2["kalan"], s2["dusen"], s2["tasinan"], len(deg), "" if uygula else " (yazılmadı)"))
    for r in yazarsiz:
        print("  yazar beyanı yok, author yazılmadı: %s" % r)
    return 1 if yazarsiz else 0


if __name__ == "__main__":
    sys.exit(main())
