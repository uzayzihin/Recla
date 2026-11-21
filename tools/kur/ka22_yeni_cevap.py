"""KA22 sonrası YENİ /cevap/ yazısı basımı (recla-bilinc#817 · motor #688 O5.M3 · kalite kapısı #691; ANA #640).

Neden ayrı üretici: yazıları ilk basan kur_cevap.py (cevap/<ad>.html) ve kur_magician_ek.py (m/cevap/<ad>/index.html) KA22'den
(12 Eki: m/* → kök) sonra kök yola basmıyor; o günden beri yazılar yerinde ka22_* adımlarıyla değişiyor. Bu üretici tek bir veri
dosyasından (tools/kur/cevap-yeni/<no>-<ad>.json; şeması cevap-yeni.json'daki "yeni" girdisinin genişletilmişi: tablo ve "okundu")
aynı değerlendirme yazısının çerçevesine (cevap/geo-araclari-ve-hizmetleri-karsilastirma: aynı kalıp, aynı betikler) yeni yazıyı basar:
  · cevap/<ad>/index.html (ham kaynak) + _dil/<özet>.js (TR+EN tembel sözlük, içerik adresli)
  · _yayin/cevap/<ad>/index.htm (kamu kopyası): kamu süzgecinin (kamu_suzgec.py) çerçeve kopyasına yaptığı dönüşümün AYNISI: çip
    kimliği → var olan kamu kopyalarındaki takma ad (tuzlu ad tuzsuz yeniden üretilmez; yalnız sitede zaten yayımlı adlar), RC_SOZ →
    kamu etiketi, recla-kaynak = ham sayfanın sha256'sı. Kopyada ham kimlik kalırsa DURUR.
  · sitemap.xml · llms.txt · vercel.json (yeniden yazım) · .vercelignore (ham kaynak yayın dışı) · /cevaplar dizini (+ kamu kopyası,
    sözlük yeniden adı)
Kısa cevap etiketi, Kaynaklar, İlgili cevaplar, Article, og:type article ve görünür «Yayın» satırı burada BASILMAZ: ka22_seo.py
--uygula basar (28 yazıyla aynı kural; Article'ın yayın günü git'teki ilk görünüş olduğu için önce bu basım işlenir).
  python3 tools/kur/ka22_yeni_cevap.py tools/kur/cevap-yeni/118-en-iyi-yapay-zeka-hangisi.json [--uygula]"""
import datetime, hashlib, html, json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ka22_seo as S        # noqa: E402

KOK = S.KOK
SITE = S.SITE
CERCEVE = "cevap/geo-araclari-ve-hizmetleri-karsilastirma/index.html"
DUGME = ("Ücretsiz teşhisi başlat", "Start the free diagnosis")
YAZAN = ("Yazan: Recla'nın cevap probotu, bir yapay zekâ. Yayımlayan: Recla (recla.app), PCS Yazılımın yapay zekâ ürünü; Recla'yı "
         "<a href=\"/robots\">Recla'nın probotları</a> inşa ediyor.",
         "Written by Recla's answer probot, an AI. Published by Recla (recla.app), an AI product of PCS Yazılım; "
         "<a href=\"/robots\">Recla's probots</a> are building Recla.")
CIP_ACIK = ("Cümlelerin yanındaki küçük kod o cümlenin kaynak izi: dayandığı yazılı talimatın kimliği. Üstüne gel ya da dokun, kaydın "
            "adını gör. Balonda “bir daha dokun: kaynak izi” çıkarsa bir daha dokun, kaynağın kendi cümlesi açılır.",
            "The small code beside a sentence is its Source Trail: the ID of the written rule behind it. Hover or tap to see the record's "
            "name. If the bubble shows “tap again: Source Trail”, tap again and the source's own sentence opens.")
FORM = ("Ad, telefon, işletme adı.", "Name, phone, business name.")
SITEDE = ('sitede: <a href="/">ana sayfa</a>', 'on the site: <a href="/">home page</a>')
SSS_H = ("Sık sorulanlar", "Frequently asked")


def oku(r):
    return (KOK / r).read_text(encoding="utf-8")


def _rc(h):
    """Sayfadaki RC_KIMLIK ve RC_SOZ sözlükleri."""
    k = json.loads(re.search(r"window\.RC_KIMLIK = (\{.*?\});", h).group(1))
    s = json.loads(re.search(r"window\.RC_SOZ = (\{.*?\});", h).group(1))
    return k, s


def kimlik_tablosu():
    """Sitede zaten yayımlı eşlemeler: ham kimlik → (takma ad, ham RC_KIMLIK, ham RC_SOZ, kamu RC_SOZ). Ham ↔ kopya çip sırasından."""
    t = {}
    for p in sorted(KOK.glob("cevap/*/index.html")):
        r = p.relative_to(KOK).as_posix(); k = KOK / ("_yayin/" + r[:-5] + ".htm")
        if not k.exists(): continue
        h, c = p.read_text(encoding="utf-8"), k.read_text(encoding="utf-8")
        a = re.findall(r'<code class="k" id="k-(\w+?)-(\d+)">', h)
        b = re.findall(r'<code class="k" id="k-(kz[0-9a-f]{8})-(\d+)" data-k', c)
        if len(a) != len(b): continue
        if 'lang="en"' in h[:200]: continue   # TR yazısı TR çerçeve etiketini taşır («Kaynak İzi · …»)
        hk, hs = _rc(h); ck, cs = _rc(c)
        for (x, n), (y, m) in zip(a, b):
            if n != m or x not in hs or y not in cs: continue
            e = (y, hk[x], hs[x], cs[y])
            if t.setdefault(x, e)[0] != y: raise SystemExit("ka22_yeni_cevap: %s iki takma adla yayımlı. BASILMADI" % x)
    return t


class Sozluk:
    def __init__(s): s.tr, s.en, s.n = {}, {}, 0

    def ekle(s, tr, en, ad=None):
        if ad is None: s.n += 1; ad = "c%d" % s.n
        s.tr[ad], s.en[ad] = tr, en
        return ad

    def span(s, tr, en, ad=None):
        return '<span data-i18n="%s">%s</span>' % (s.ekle(tr, en, ad), tr)


def cipler(iz, sayac):
    out = []
    for k in iz:
        sayac[k] = sayac.get(k, 0) + 1
        out.append('<code class="k" id="k-%s-%d">%s</code>' % (k, sayac[k], k))
    return (" " + " ".join(out)) if out else ""


def kova(b):
    """Çipsiz birimin kovası (tools/kur/cevap-kova.json _not): olcum = ölçüm nesnesi izi (adres ve gün) · degil = iddia değil."""
    if b.get("iz"): return ""
    if b.get("okundu"): return ' data-kova="olcum"'
    return ' data-kova="degil" data-neden="talimat"'


def okundu_iz(V, D, adresler, small=True):
    """«okundu:» izi. Bağın görünür yazısı her zaman «kaynak / source» (ad_kural «kaynak» kuralı: okundu bağı adsız, href aynı;
    kur_magician.ad_donustur · test/yayin-ic-iz B63); hangi firmanın sayfası olduğu bağın DIŞINDA, önünde yazar."""
    gun_tr, gun_en = V["okundu"]
    bag = lambda u, y: '<a href="%s" target="_blank" rel="noopener">%s</a>' % (html.escape(u), y)
    on = lambda a, i: (a[i] + " ") if a else ""
    tr = " · ".join("%sokundu: %s" % (on(a, 0), bag(u, "kaynak")) for u, a in adresler) + " · " + gun_tr
    en = " · ".join("%sread: %s" % (on(a, 1), bag(u, "source")) for u, a in adresler) + " · " + gun_en
    return (' <small class="olcum-iz">%s</small>' % D.span(tr, en)) if small else D.span(tr, en)


def birim(V, D, b, sayac, etiket="p"):
    """Tek metin birimi: <etiket kova><span>…</span> çipler [okundu izi]</etiket>."""
    ic = D.span(b["tr"], b["en"]) + cipler(b.get("iz", []), sayac)
    if b.get("okundu"): ic += okundu_iz(V, D, [(u, V["_okundu_adlar"][u]) for u in b["okundu"]])
    return "<%s%s>%s</%s>" % (etiket, kova(b), ic, etiket)


def tablo(V, D, b, sayac):
    """Karşılaştırma tablosu; son satır her sütunun «okundu» izi (kaynak hücrede, firmanın sütununda)."""
    bas = "".join('<th scope="col">%s</th>' % D.span(t, e) for t, e in b["bas"])
    sat = ""
    for satir in b["satirlar"]:
        sat += "<tr><th scope=\"row\">%s</th>%s</tr>" % (D.span(*satir[0]), "".join("<td>%s</td>" % D.span(t, e) for t, e in satir[1:]))
    huc = []
    for i in range(1, len(b["bas"])):
        ad = [(u, a) for u, a, s in b["okundu"] if s == i]
        if len(ad) == 1: ad = [(ad[0][0], None)]
        huc.append('<td data-kova="olcum"><small class="olcum-iz">%s</small></td>' % okundu_iz(V, D, ad, small=False))
    sat += '<tr><th scope="row">%s</th>%s</tr>' % (D.span(*b["kaynak_satir"]), "".join(huc))
    return '<table class="kars-tablo"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>' % (bas, sat)


def govde(V, D, sayac):
    out = []
    for bol in V["govde"]:
        g = "<section class=\"bolum\"><h2>%s</h2>" % D.span(*bol["h"])
        for b in bol["bloklar"]:
            if b["tur"] == "p": g += birim(V, D, b, sayac)
            elif b["tur"] == "liste": g += '<ul class="liste">' + "".join(birim(V, D, m, sayac, "li") for m in b["maddeler"]) + "</ul>"
            elif b["tur"] == "adimlar":
                g += '<div class="adimlar">'
                for i, a in enumerate(b["adimlar"], 1):
                    g += '<div class="adim"><div class="no">%d</div><div><h3>%s</h3>%s</div></div>' % (i, D.span(*a["h"]), birim(V, D, a, sayac))
                g += "</div>"
            elif b["tur"] == "tablo": g += tablo(V, D, b, sayac)
            else: raise SystemExit("ka22_yeni_cevap: tanınmayan blok %r. BASILMADI" % b["tur"])
        out.append(g + "</section>")
    s = '<section class="bolum sss"><h2>%s</h2>' % D.span(*SSS_H)
    for q in V["sss"]:
        s += '<details><summary>%s</summary><div class="cevap">%s</div></details>' % (D.span(*q["s"]), birim(V, D, q["c"], sayac))
    out.append(s + "</section>")
    out.append('<p class="not">%s%s</p>' % (D.span(V["son_not"]["tr"], V["son_not"]["en"]), cipler(V["son_not"]["iz"], sayac)))
    return "".join(out)


def ana(V, D, sayac):
    k = V["kisa"]
    hero = ('<div class="hero"><p class="eksen" data-giris="1">%s · %s</p><h1 data-giris="2">%s</h1></div>'
            % (D.span(*V["eksen"]), D.span(*V["asama"]), D.span(*V["soru"])))
    giris = ('<section class="m-yazi-giris"><p class="kisa" data-giris="3">%s%s</p><p class="yazan">%s%s</p><p class="aciklama">%s%s</p></section>'
             % (D.span(k["tr"], k["en"]), cipler(k["iz"], sayac), D.span(*YAZAN), cipler(["a0GjG6td"], sayac),
                D.span(*CIP_ACIK), cipler(["SJ9l98kf"], sayac)))
    dugme = D.ekle(*DUGME)
    cagri = '<p class="m-cagri-ara" data-olay-yer="cevap_alti"><a class="pill" href="/teshis"><span data-i18n="%s">%s</span></a></p>' % (dugme, DUGME[0])
    g = govde(V, D, sayac)
    son = ('<section class="son" data-olay-yer="sayfa_sonu"><a class="pill" href="/teshis"><span data-i18n="%s">%s</span></a>'
           '<p class="aciklama" data-kova="olcum">%s <small class="olcum-iz">%s</small></p></section>'
           % (dugme, DUGME[0], D.span(*FORM), D.span(*SITEDE)))
    import kur_ortak as O   # ölçüm kökü ister; yalnız basımda
    gun = datetime.date.fromisoformat(V["tarih"])
    return ('<main class="m-ana m-yazi m-ek-canli m-ek-yazi" id="m-ana">\n  <div class="m-yazi-kap m-yazi-hero">\n    \n    %s\n  </div>\n'
            '  <div class="m-yazi-kap m-yazi-govde-kap">\n    \n    %s%s\n    <div class="m-yazi-govde">%s%s</div>\n  </div>\n  \n  \n'
            '<p class="r-guncel">Son güncelleme: <time datetime="%s">%s</time></p>\n</main>'
            % (hero, giris, cagri, g, son, V["tarih"], O.tarih_uzun(gun)))


def jsonld(h, V, D, loc, sayfa_h):
    m = re.search(r'(<script type="application/ld\+json" data-kaynak="main-jsonld">)(.*?)(</script>)', h, re.S)
    j = json.loads(m.group(2))
    ortak = [n for n in j["@graph"] if n.get("@type") not in ("FAQPage", "BreadcrumbList", "WebPage", "Article")]
    duz = lambda x: " ".join(html.unescape(re.sub(r"<[^>]+>", " ", x)).split())
    sss = [{"@type": "Question", "name": V["soru"][0], "acceptedAnswer": {"@type": "Answer", "text": duz(V["kisa"]["tr"])}}]
    sss += [{"@type": "Question", "name": q["s"][0], "acceptedAnswer": {"@type": "Answer", "text": duz(q["c"]["tr"])}} for q in V["sss"]]
    g = ortak + [
        {"@type": "FAQPage", "@id": loc + "#sss", "inLanguage": V["dil"], "mainEntity": sss},
        {"@type": "BreadcrumbList", "@id": loc + "#iz", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "recla.app", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "Cevaplar", "item": SITE + "/cevaplar"},
            {"@type": "ListItem", "position": 3, "name": V["kisa_ad"][0], "item": loc}]},
        {"@type": "WebPage", "@id": loc + "#sayfa", "url": loc, "name": V["baslik"], "headline": V["soru"][0], "description": V["aciklama"],
         "inLanguage": V["dil"], "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#marka"}, "publisher": {"@id": SITE + "/#kurum"},
         "author": {"@id": SITE + "/#kurum"}, "breadcrumb": {"@id": loc + "#iz"}, "mainEntity": {"@id": loc + "#sss"},
         "primaryImageOfPage": SITE + "/public/og-cover.png", "dateModified": V["tarih"]}]
    j["@graph"] = g
    return h[:m.start(2)] + json.dumps(j, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + h[m.end(2):]


def bas(V):
    """→ (ham sayfa, kamu kopyası, sözlük adı, sözlük gövdesi)."""
    slug = V["slug"]; loc = SITE + "/cevap/" + slug
    D, sayac = Sozluk(), {}
    D.ekle("recla.app", "recla.app"); D.ekle("Cevaplar", "Answers"); D.ekle(*V["kisa_ad"])
    main = ana(V, D, sayac)
    oz, dil = S._dil_yaz(D.tr, D.en)
    tab = kimlik_tablosu()
    eksik = sorted(k for k in sayac if k not in tab)
    if eksik: raise SystemExit("ka22_yeni_cevap: sitede yayımlı takma adı olmayan kimlik %s. BASILMADI" % eksik)

    def kalip(h, kamu):
        cer_oz = sorted(set(S._DIL.findall(h)))
        if len(cer_oz) != 1: raise SystemExit("ka22_yeni_cevap: çerçeve sözlüğü %d. BASILMADI" % len(cer_oz))
        h = h.replace(cer_oz[0], oz)
        e = lambda x: html.escape(x, quote=True).replace("&#x27;", "'")
        h = re.sub(r"<title>[^<]*</title>", "<title>%s</title>" % e(V["baslik"]), h, count=1)
        for ad, d in (('name="description"', V["aciklama"]), ('property="og:title"', V["baslik"]), ('property="og:description"', V["aciklama"]),
                      ('property="og:url"', loc)):
            h = re.sub(r'<meta %s content="[^"]*">' % re.escape(ad), lambda _: '<meta %s content="%s">' % (ad, e(d)), h, count=1)
        h = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % loc, h, count=1)
        h = h.replace('<meta property="og:type" content="article">', '<meta property="og:type" content="website">', 1)
        h = re.sub(r'\n?<meta property="article:(?:published|modified)_time" content="[^"]*">', "", h)
        h = jsonld(h, V, D, loc, None)
        i, j = h.index("<main "), h.index("</main>") + len("</main>")
        m = main
        if kamu:
            for k, (ad, *_r) in tab.items():
                m = re.sub(r'<code class="k" id="k-%s-(\d+)">%s</code>' % (k, k),
                           lambda x: '<code class="k" id="k-%s-%s" data-k="%s">Kaynak İzi</code>' % (ad, x.group(1), ad), m)
        h = h[:i] + m + h[j:]
        kul = [k for k in tab if k in sayac]
        sira = sorted(kul, key=lambda k: list(sayac).index(k))
        if kamu:
            rk = {tab[k][0]: "Kaynak İzi" for k in sira}; rs = {tab[k][0]: tab[k][3] for k in sira}
        else:
            rk = {k: tab[k][1] for k in sira}; rs = {k: tab[k][2] for k in sira}
        h = re.sub(r"window\.RC_KIMLIK = \{.*?\};", lambda _: "window.RC_KIMLIK = %s;" % json.dumps(rk, ensure_ascii=False), h, count=1)
        h = re.sub(r"window\.RC_SOZ = \{.*?\};", lambda _: "window.RC_SOZ = %s;" % json.dumps(rs, ensure_ascii=False), h, count=1)
        return h

    ham = kalip(oku(CERCEVE), False)
    kamu = kalip(oku("_yayin/" + CERCEVE[:-5] + ".htm"), True)
    kamu = re.sub(r'<meta name="recla-kaynak" content="[0-9a-f]{64}">',
                  '<meta name="recla-kaynak" content="%s">' % hashlib.sha256(ham.encode("utf-8")).hexdigest(), kamu, count=1)
    for k in sayac:
        if re.search(r"(?<![\w-])%s(?![\w])" % re.escape(k), kamu): raise SystemExit("ka22_yeni_cevap: kopyada ham kimlik %s. BASILMADI" % k)
    return ham, kamu, oz, dil


def kayitlar(V, dosya):
    """sitemap · llms.txt · vercel.json · .vercelignore · /cevaplar (+ kopya, sözlük)."""
    slug = V["slug"]; loc = SITE + "/cevap/" + slug
    x = oku("sitemap.xml")
    if loc + "</loc>" not in x:
        blok = "  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n" % (loc, V["tarih"])
        son = [m.end() for m in re.finditer(r"  <url>\n    <loc>https://recla\.app/cevap/[^<]+</loc>.*?</url>\n", x, re.S)][-1]
        dosya["sitemap.xml"] = x[:son] + blok + x[son:]
    l = oku("llms.txt")
    if "](%s)" % loc not in l:
        satir = "- [%s](%s): %s\n" % (V["soru"][0], loc, V["aciklama"])
        son = [m.end() for m in re.finditer(r"^- \[[^\n]*\]\(https://recla\.app/cevap/[^)]+\)[^\n]*\n", l, re.M)][-1]
        dosya["llms.txt"] = l[:son] + satir + l[son:]
    v = oku("vercel.json")
    if '"/cevap/%s"' % slug not in v:
        sat = [m for m in re.finditer(r'^    \{ "source": "/cevap/[^"]+", "destination": "/_yayin/cevap/[^"]+/index\.htm" \},\n', v, re.M)][-1]
        dosya["vercel.json"] = v[:sat.end()] + '    { "source": "/cevap/%s", "destination": "/_yayin/cevap/%s/index.htm" },\n' % (slug, slug) + v[sat.end():]
    g = oku(".vercelignore")
    if "/cevap/%s/index.html\n" % slug not in g:
        sat = [m for m in re.finditer(r"^/cevap/[^/\n]+/index\.html\n", g, re.M)][-1]
        dosya[".vercelignore"] = g[:sat.end()] + "/cevap/%s/index.html\n" % slug + g[sat.end():]
    # /cevaplar: konu bölümüne satır (magician yazılarıyla aynı biçim: yd<n> aşama anahtarı); ItemList'e dokunulmaz (yd1-yd5 gibi)
    c = oku("cevaplar/index.html")
    if 'href="/cevap/%s"' % slug in c: return
    oz = sorted(set(S._DIL.findall(c)))[0]
    bol = re.search(r'(<section class="bolum"><h2><span data-i18n="\w+">%s</span></h2><ul class="soru-liste">.*?)(</ul></section>)' % re.escape(V["eksen"][0]), c, re.S)
    li = ('<li data-kova="degil" data-neden="gezinme"><a href="/cevap/%s" lang="%s">%s</a><small><span data-i18n="%s">%s</span> · %s</small></li>'
          % (slug, V["dil"], html.escape(V["soru"][0], quote=False), V["dizin_anahtar"], V["asama"][0], V["dil"].upper()))
    c2 = c[:bol.end(1)] + li + c[bol.end(1):]
    tr, en = S._dil_oku(oku("_dil/%s.js" % oz)); tr[V["dizin_anahtar"]], en[V["dizin_anahtar"]] = V["asama"]
    yoz, gov = S._dil_yaz(tr, en)
    c2 = c2.replace(oz, yoz); dosya["cevaplar/index.html"] = c2; dosya["_dil/%s.js" % yoz] = gov
    k = oku("_yayin/cevaplar/index.htm")
    kb = re.search(r'(<section class="bolum"><h2><span data-i18n="\w+">%s</span></h2><ul class="soru-liste">.*?)(</ul></section>)' % re.escape(V["eksen"][0]), k, re.S)
    k2 = (k[:kb.end(1)] + li + k[kb.end(1):]).replace(oz, yoz)
    k2 = re.sub(r'<meta name="recla-kaynak" content="[0-9a-f]{64}">',
                '<meta name="recla-kaynak" content="%s">' % hashlib.sha256(c2.encode("utf-8")).hexdigest(), k2, count=1)
    dosya["_yayin/cevaplar/index.htm"] = k2
    S.sozluk_tasi({oz: yoz}, dosya)
    import subprocess   # eski dizin sözlüğünü yalnız iki dizin dosyası anıyorsa sil (sozluk_tasi yazı sayfalarını hariç tutar, dizini değil)
    g = subprocess.run(["git", "-C", str(KOK), "grep", "-l", oz], capture_output=True, text=True)
    if g.returncode not in (0, 1): raise SystemExit("ka22_yeni_cevap: git grep %s okunamadı. BASILMADI" % oz)
    if not set(g.stdout.split()) - {"_dil/%s.js" % oz, "cevaplar/index.html", "_yayin/cevaplar/index.htm"}:
        dosya["_dil/%s.js" % oz] = None


def main():
    V = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    r = "cevap/%s/index.html" % V["slug"]
    if (KOK / r).exists() and "--yeniden" not in sys.argv:
        # basıldıktan sonra yazı ka22_seo ve öteki ka22 adımlarıyla yerinde değişir; yeniden basım onları siler
        print("ka22_yeni_cevap: %s zaten basılı; yeniden basmak için --yeniden, sonra ka22_seo.py --uygula. Yazılmadı" % r)
        return
    ham, kamu, oz, dil = bas(V)
    dosya = {r: ham, "_yayin/cevap/%s/index.htm" % V["slug"]: kamu, "_dil/%s.js" % oz: dil}
    if (KOK / r).exists():   # --yeniden: önceki basımın sözlüğü yalnız bu yazı ve kopyası anıyorsa silinir
        import subprocess
        for eski in set(S._DIL.findall(oku(r))) - {oz}:
            g = subprocess.run(["git", "-C", str(KOK), "grep", "-l", eski], capture_output=True, text=True)
            if not set(g.stdout.split()) - {"_dil/%s.js" % eski, r, "_yayin/" + r[:-5] + ".htm"}: dosya["_dil/%s.js" % eski] = None
    kayitlar(V, dosya)
    k = re.search(r'<p class="kisa"[^>]*>(.*?)</p>', ham, re.S).group(1)
    soz = len(S._duz(re.sub(r'<code class="k"[^>]*>.*?</code>', " ", k, flags=re.S)).split())
    t = html.unescape(re.search(r"<title>([^<]*)</title>", ham).group(1)); d = V["aciklama"]
    print("ka22_yeni_cevap: %s · kısa cevap %d sözcük · başlık %d · açıklama %d · dosya %d%s"
          % (r, soz, len(t), len(d), len(dosya), "" if "--uygula" in sys.argv else " (yazılmadı)"))
    if not 40 <= soz <= 60 or not 50 <= len(t) <= 60 or not 150 <= len(d) <= 160:
        raise SystemExit("ka22_yeni_cevap: ölçü dışı (kısa 40-60 · başlık 50-60 · açıklama 150-160). BASILMADI")
    if "--uygula" in sys.argv:
        for yol, t in dosya.items():
            p = KOK / yol
            if t is None: p.unlink(missing_ok=True); continue
            p.parent.mkdir(parents=True, exist_ok=True); p.write_text(t, encoding="utf-8")
    for yol in sorted(dosya): print("  %s %s" % ("sil" if dosya[yol] is None else "yaz", yol))


if __name__ == "__main__":
    main()
