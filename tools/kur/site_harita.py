"""Canlı site haritası + llms.txt üreticisi (KA22 · DKS §V V1, 12 Eki 2026). Eski üreticiler (kur_cevap · kur_cerceve) emekli: canlı
sitemap.xml ve llms.txt yalnız buradan basılır; kaynak = kökteki CANLI (magician) sayfalar. Yeni metin yazılmaz:
  sitemap  adres = kanonik adresi kendisi olan, noindex taşımayan (meta + vercel.json X-Robots-Tag) kök sayfa · HARIC listesi gerekçeli ·
           lastmod = içeriğin git'te ilk görüldüğü gün (kök ∪ m/ geçmişi, kur_ortak.ilk_tarih; yedek son commit / X tabanı, bugün ASLA) · changefreq/priority var olan satırdan, yoksa varsayılan
  llms     main'in onaylı satırları AYNEN kalır; "## Cevaplar" bölümünde canlı cevap sayfası eksikse sayfanın kendi H1'i + meta açıklaması
           ile eklenir · taşınan adrese giden bağ (ör. /#teshis-formu) canlı karşılığına çevrilir
Kalite kapısı (--denetle; eski kur_cevap/kur_cerceve sitemap kapılarının koşulları): her adresin dosyası var · kanonik = adres ·
noindex 0 · her satır lastmod · adres tekil · sayfanın tarih beyanları (dateModified · Son güncelleme) = lastmod · sitemap'teki her\n/cevap/ adresi llms.txt'de · llms.txt'deki her recla.app iç bağı canlı. Tarih beyanları --uygula'da lastmod'a yazılır (eski kur_cerceve adımı).
  python3 tools/kur/site_harita.py --uygula | --denetle"""
import html, json, pathlib, re, subprocess, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
SITE = "https://recla.app"
HARIC_DIZIN = ("old/", "m/", "_arsiv/", "tools/", "test/", "supabase/", "docs/", "outputs/", "palet/", "pb/", "prototip/", "infra/",
               "geo/system-builder/", "p/", "n8n", "node_modules/")
HARIC = {"vaka/oncesi-sonrasi/index.html": "taşımadan önce de canlı sitemap'te yoktu (hazır olmayan sayfa sitemap dışı, scUvUjUp R:44-45)",
         # recla-bilinc#738 (SEO-TEMEL SIRA 6) · scUvUjUp ASR:43 «And only mention here the pages you actually want to be discovered.»
         "unsubscribe.html": "e-posta aboneliğinden çıkma sayfası; keşfedilmesi istenen sayfa değil (#738)"}


def _kanonik(h):
    m = re.findall(r"""<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']""", h, re.I)
    return m[0] if len(m) == 1 else None


def _noindex(h, yol):
    meta = [c for m in re.findall(r"<meta\b[^>]*>", h, re.I) if re.search(r"""name=["']robots["']""", m, re.I)
            for c in re.findall(r"""content=["']([^"']*)["']""", m, re.I)]
    import kur_cerceve as KC   # X-Robots-Tag okuyucusu (salt okur yardımcı)
    return any("noindex" in x.lower() for x in meta + KC._vercel_robots(KOK, yol))


# Dürüst tarih (KA22 · denetçi #162 r5, 13 Eki): sayfanın BU görünür içeriğinin (tarih alanları maskeli) ilk görüldüğü gün — kökteki
#   yolun ve (köke taşınan sayfada) m/ yolunun git geçmişinde, ikisinin erkeni. Bulunamazsa sayfa dosyasının son commit günü; o da yoksa
#   X tabanının (fce2d5b9) commit günü. BUGÜN ASLA: eskiden m/ geçmişinde kökteki içerik bulunamayınca date.today() dönüyordu → 76 sayfanın
#   75'inde her gün sahte tazelik, gün dönünce sitemap ↔ sayfa beyanı kırmızı.
X_TABAN = "fce2d5b9"
_SON = {}
def _git_gun(*a):
    r = subprocess.run(["git", "-C", str(KOK), *a], capture_output=True, text=True).stdout.strip()
    return r.splitlines()[0] if r else None
def _tarih(rel, h):
    import datetime, kur_ortak as O
    aday = [O.ilk_tarih(rel, h)]
    if subprocess.run(["git", "-C", str(KOK), "cat-file", "-e", X_TABAN + ":m/" + rel], capture_output=True).returncode == 0:
        aday.append(O.ilk_tarih("m/" + rel, h))
    g = min([x for x in aday if x], default=None)
    if g is None:
        if rel not in _SON:
            _SON[rel] = _git_gun("log", "-1", "--format=%cs", "--", rel) or _git_gun("show", "-s", "--format=%cs", X_TABAN)
        g = datetime.date.fromisoformat(_SON[rel])
    return g.isoformat()


_TIME = re.compile(r'(Son güncelleme:\s*<time datetime=")(\d{4}-\d\d-\d\d)(">)([^<]*)(</time>)')
_DUZ = re.compile(r"(Son güncelleme:\s*)(\d{1,2} \S+ \d{4})(?=[<\n\"])")
_DM = re.compile(r'("dateModified"\s*:\s*")(\d{4}-\d\d-\d\d)(")')
# recla-bilinc#798: yazının Open Graph değişiklik günü de bir tarih beyanıdır (JSON-LD dateModified ile birlikte yazılır, birlikte denetlenir).
_OG_DM = re.compile(r'(<meta property="article:modified_time" content=")(\d{4}-\d\d-\d\d)(">)')
# SWP #7 (13 Eki): EN sayfaların görünür tarihi de beyandır. Önce yalnız TR "Son güncelleme" sayılıyordu: 6 EN /cevap/ sayfasında
#   "Last updated" ↔ dateModified ayrık kalıyor, kapı görmüyordu (kör yeşil).
_TIME_EN = re.compile(r'(Last updated:\s*<time datetime=")(\d{4}-\d\d-\d\d)(">)([^<]*)(</time>)')
# K1 (SWP 00-BIRLESIK-PLAN:203, scUvUjUp ASR:43 «And only mention here the pages you actually want to be discovered.»): robot günlükleri sitemap dışı.
LOG_HARIC = re.compile(r"^robots/[^/]+/log/index\.html$")


def beyanlar(h):
    """Sayfanın kendi tarih beyanları: [(alan, 'YYYY-MM-DD' | None)] — dateModified · <time datetime> · düz 'Son güncelleme: 5 Ekim 2026'."""
    import kur_ortak as O
    out = [("dateModified", m.group(2)) for m in _DM.finditer(h)]
    out += [("article:modified_time", m.group(2)) for m in _OG_DM.finditer(h)]
    out += [("Son güncelleme", m.group(2)) for m in _TIME.finditer(h)]
    out += [("Last updated", m.group(2)) for m in _TIME_EN.finditer(h)]
    for m in _DUZ.finditer(h):
        g = O.tarih_coz(m.group(2)); out.append(("Son güncelleme", g.isoformat() if g else None))
    return out


def tarih_yaz(h, gun):
    """Bütün tarih beyanlarını gun ('YYYY-MM-DD') yapar (görünen metin kur_ortak.tarih_uzun biçiminde)."""
    import datetime, kur_ortak as O
    g = datetime.date.fromisoformat(gun); uzun = O.tarih_uzun(g)
    h = _DM.sub(lambda m: m.group(1) + gun + m.group(3), h)
    h = _OG_DM.sub(lambda m: m.group(1) + gun + m.group(3), h)
    h = _TIME.sub(lambda m: m.group(1) + gun + m.group(3) + uzun + m.group(5), h)
    h = _TIME_EN.sub(lambda m: m.group(1) + gun + m.group(3) + tarih_uzun_en(g) + m.group(5), h)
    return _DUZ.sub(lambda m: m.group(1) + uzun, h)


def tarih_uzun_en(g):
    import kur_ortak as O
    return "%s %d, %d" % (O._AY_EN[g.month], g.day, g.year)


def gorunur_tarih_ekle(rel, h, gun):
    """SWP #7 (TBhS34km ASR:30, görünür son güncelleme): /cevap/ sayfasında görünür tarih yoksa </main> önüne tek satır eklenir.
    Gün = sitemap lastmod (tek kaynak _tarih). Satır içerik sayılmaz (kur_ortak._TARIH_SATIR maskesi) → eklemek günü ilerletmez."""
    import datetime, kur_ortak as O
    if not rel.startswith("cevap/") or _TIME.search(h) or _TIME_EN.search(h) or _DUZ.search(h) or h.count("</main>") != 1:
        return h
    g = datetime.date.fromisoformat(gun)
    en = bool(re.search(r'<html[^>]*\blang="en"', h))
    satir = '<p class="r-guncel">%s: <time datetime="%s">%s</time></p>\n' % ("Last updated" if en else "Son güncelleme", gun, tarih_uzun_en(g) if en else O.tarih_uzun(g))
    return h.replace("</main>", satir + "</main>", 1)


def adresler():
    out = []
    for rel in subprocess.check_output(["git", "-C", str(KOK), "ls-files", "*.html"], text=True).split():
        if rel.startswith(HARIC_DIZIN) or rel in HARIC or LOG_HARIC.match(rel) or not (KOK / rel).is_file():
            continue
        h = (KOK / rel).read_text(encoding="utf-8")
        loc = _kanonik(h)
        if not loc or not loc.startswith(SITE):
            continue
        yol = loc[len(SITE):] or "/"
        u = yol.strip("/")
        if rel not in ([u + "/index.html", u + ".html"] if u else ["index.html"]):
            continue   # kanonik başka dosyayı gösteriyor
        if _noindex(h, yol):
            continue
        out.append((loc, rel, h))
    return out


def sitemap_bas(eski_xml):
    eski = {m.group(1): (m.group(2), m.group(3)) for m in re.finditer(
        r"<loc>([^<]+)</loc>\s*<lastmod>[^<]*</lastmod>\s*<changefreq>([^<]+)</changefreq>\s*<priority>([^<]+)</priority>", eski_xml)}
    bas = eski_xml.split("<urlset", 1)[0]
    satir = []
    sira = {l: i for i, l in enumerate(re.findall(r"<loc>([^<]+)</loc>", eski_xml))}
    for loc, rel, h in sorted(adresler(), key=lambda a: (sira.get(a[0], 10 ** 6), a[0])):
        cf, pr = eski.get(loc, ("monthly", "0.6"))
        satir.append("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>\n"
                     % (loc, _tarih(rel, h), cf, pr))
    return bas + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(satir) + "</urlset>\n"


def _h1(h):
    m = re.search(r"<h1\b[^>]*>(.*?)</h1>", h.split("</head>", 1)[1], re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))).strip() if m else None


def _aciklama(h):
    m = re.search(r'<meta name="description" content="([^"]*)"', h)
    return html.unescape(m.group(1)) if m else ""


def llms_bas(llms, xml):
    with open(KOK / "tools/kur/ka22-tasima.json", encoding="utf-8") as f:
        pass
    # taşınan çapa: kök ana sayfadaki form artık /teshis'te
    llms = llms.replace("https://recla.app/#teshis-formu", "https://recla.app/teshis#teshis-formu")
    # landing standartı (13 Eki, PR #178): ana sayfa artık form değil; "Teklif ve teşhis formu" satırının yolu /teshis (yalnız yol, metin aynı)
    llms = llms.replace("](https://recla.app/): Teklif ve teşhis formu.", "](https://recla.app/teshis): Teklif ve teşhis formu.")
    var = set(re.findall(r"\]\((https://recla\.app/[^)\s]*)\)", llms))
    eksik = []
    for loc in re.findall(r"<loc>(https://recla\.app/cevap/[^<]+)</loc>", xml):
        if loc in var: continue
        rel = "cevap/%s/index.html" % loc.rsplit("/", 1)[1]
        h = (KOK / rel).read_text(encoding="utf-8")
        eksik.append("- [%s](%s): %s" % (_h1(h), loc, _aciklama(h)))
    if eksik:
        i = llms.index("## Cevaplar\n"); j = llms.find("\n## ", i + 5)
        blok = llms[i:j].rstrip("\n") + "\n" + "\n".join(eksik) + "\n"
        llms = llms[:i] + blok + llms[j:]
    return llms


def denetle(xml, llms):
    s = []
    locs = re.findall(r"<loc>([^<]+)</loc>", xml)
    if len(locs) != len(set(locs)): s.append("sitemap: tekrarlı adres")
    if xml.count("<url>") != xml.count("<lastmod>"): s.append("sitemap: lastmod'suz satır")
    for loc in locs:
        u = loc[len(SITE):].strip("/")
        rel = next((r for r in ([u + "/index.html", u + ".html"] if u else ["index.html"]) if (KOK / r).is_file()), None)
        if not rel: s.append("sitemap: %s dosyası yok" % loc); continue
        h = (KOK / rel).read_text(encoding="utf-8")
        if _kanonik(h) != loc: s.append("sitemap: %s kanonik %s" % (loc, _kanonik(h)))
        if _noindex(h, loc[len(SITE):] or "/"): s.append("sitemap: %s noindex" % loc)
        lm = re.search(r"<loc>%s</loc>\s*<lastmod>([^<]+)</lastmod>" % re.escape(loc), xml)
        for alan, gun in beyanlar(h):
            if gun != (lm.group(1) if lm else None): s.append("tarih: %s %s %s ↔ lastmod %s" % (rel, alan, gun or "tanınmayan biçim", lm.group(1) if lm else "yok"))
    for loc in locs:
        if "/cevap/" in loc and "](%s)" % loc not in llms: s.append("llms: %s yok" % loc)
    # landing standartı (13 Eki): llms.txt'te "teşhis formu" diye anılan her bağ /teshis'e gider (form ana sayfada değil)
    for m in re.finditer(r"\]\((https://recla\.app/[^)\s]*)\): [^\n(]*teşhis formu", llms):
        if not re.match(r"https://recla\.app/teshis(#|$)", m.group(1)): s.append("llms: teşhis formu bağı %s (/teshis olmalı)" % m.group(1))
    import kur_log   # M10b (eski kur_cevap kapısı, DKS §V V1 ile buraya): llms.txt'de gizli ad (AD KURALI) varsa yazılmaz
    s += ["llms.txt: %s" % x for x in kur_log.ad_metin_sorunlari(llms)]
    for loc in set(re.findall(r"\((https://recla\.app/[^)\s#]*)", llms)):
        u = loc[len(SITE):].strip("/")
        if u and not any((KOK / r).is_file() for r in (u + "/index.html", u + ".html", u)) and u not in ("app",):
            s.append("llms: ölü iç bağ %s" % loc)
    return s


def main():
    uygula = "--uygula" in sys.argv
    xml0 = (KOK / "sitemap.xml").read_text(encoding="utf-8"); llms0 = (KOK / "llms.txt").read_text(encoding="utf-8")
    xml = sitemap_bas(xml0); llms = llms_bas(llms0, xml)
    tarihli = {}
    for loc, lm in re.findall(r"<loc>([^<]+)</loc>\s*<lastmod>([^<]+)</lastmod>", xml):
        u = loc[len(SITE):].strip("/")
        rel = next((r for r in ([u + "/index.html", u + ".html"] if u else ["index.html"]) if (KOK / r).is_file()), None)
        if rel:
            h0 = (KOK / rel).read_text(encoding="utf-8"); h1 = tarih_yaz(gorunur_tarih_ekle(rel, h0, lm), lm)
            if h1 != h0: tarihli[rel] = h1
    _oku = pathlib.Path.read_text
    if tarihli:   # kapı yazımdan önce (#1228): yazılacak tarih beyanlarını bellekten ölç; sorun varsa hiçbir dosyaya dokunma
        kok_s = str(KOK) + "/"
        def _sanal(self, *a, **k):
            p = str(self.resolve())
            r = p[len(kok_s):].replace("\\", "/") if p.startswith(kok_s) else None
            return tarihli[r] if r in tarihli else _oku(self, *a, **k)
        pathlib.Path.read_text = _sanal
    try:
        sorun = denetle(xml, llms)
    finally:
        pathlib.Path.read_text = _oku
    if uygula and not sorun:
        for r, h1 in tarihli.items(): (KOK / r).write_text(h1, encoding="utf-8")
        if xml != xml0: (KOK / "sitemap.xml").write_text(xml, encoding="utf-8")
        if llms != llms0: (KOK / "llms.txt").write_text(llms, encoding="utf-8")
    print("site_harita: sitemap %d adres (%s) · llms %s · tarih beyanı %d sayfa · sorun %d%s" % (xml.count("<url>"), "değişti" if xml != xml0 else "aynı",
          "değişti" if llms != llms0 else "aynı", len(tarihli), len(sorun), "" if uygula else " (yazılmadı)"))
    for x in sorun: print("  " + x)
    return 1 if sorun else 0


if __name__ == "__main__":
    sys.exit(main())
