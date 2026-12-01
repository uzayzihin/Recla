"""KA22 · DKS §AK (12 Eki 2026): kurum JSON-LD canlı (magician) sayfalarda.
  AK1 · knowsAbout değer değer: her değer magician sayfada GÖRÜNEN onaylı terime eşlenir (ESLE); görünür karşılığı olmayan değer
        çıkar (CIKAR). Tasarıma blok eklenmez. Kaynak cümleler test/kurum-jsonld.test.mjs KAYNAK'ta (aynı kural, yeni kaynak).
  AK2 · ana sayfada tek grafik: #kurum = Organization (PCS), #marka = Brand (Recla) #kurum içinde. X'in ayrı Organization #marka
        bloğu kalkar; sameAs'leri ilgili düğüme taşınır (Instagram #marka'da zaten var · LinkedIn #kurum'da zaten var · X bloğunun
        şirket adresi pcssoft.org #kurum sameAs'e, kur_ortak.PCS_SITE ile aynı).
  AK3 · @ReclaStrategic ölçüldü GEÇTİ (7bfa4419 · plan-anlik/20261012-KA22-PR/RECLASTRATEGIC-OLCUM.md): #marka (Brand) sameAs'e
        eklenir (kur_ortak.SOSYAL_MARKA ile aynı sıra: Instagram, X); #kurum'a yazılmaz.
  /yatirimci: magician sayfada JSON-LD yoktu (main'de vardı → SEO gerilemesi); main'in grafiği (kurum + site + sayfa) sayfanın kendi
        başlık ve açıklamasıyla geri gelir. Görünür değişiklik 0.
Kapsam: #kurum adı "PCS Yazılım" olan düğümler; /app (m/app, app/) ve üretici kilitli portal sayfaları (kur_kelime donustur'dan geçen
"Kaçak teşhisi" listesi) dokunulmaz. İdempotent.  python3 tools/kur/ka22_kurum.py --uygula | --denetle"""
import json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import kur_ortak as O   # noqa: E402

# eski değer → magician'da görünen onaylı terim (kaynak: index.html "Müşteri Kaçağı Teşhisi" kartı · "Pilot (ilk 14 gün)" kartı ·
# /robots/kadro "Müşteri bulma robotu kurulu" · /robots/sistemler "Lead makinesi kurulu …" · "Yapay zekâ görünürlüğü teşhisi kurulu …")
ESLE = {"Alıcı kaçağı teşhisi": "Müşteri kaçağı teşhisi", "Tek proje kurulumu": "14 günlük pilotla başlayan aylık abonelik",
        "Alıcı bulma": "Müşteri bulma",
        "Lead makinesi: doğrulanmış " "karar verici listesi": "Lead makinesi: karar verici listesi"}   # V6 · doğrulamayı geçen adres 0 (vaat_gercek)
CIKAR = set()   # ölçüm 12 Eki: beş değerin beşinin de görünür karşılığı var
HARIC = ("old/", "m/", "_arsiv/", "tools/", "test/", "docs/", "node_modules/", "app/")
KA = re.compile(r'("knowsAbout":\s*\[)([^\]]*)(\])')
X_BLOK = re.compile(r'<script type="application/ld\+json">\s*\{"@context":\s*"https://schema\.org",\s*"@type":\s*"Organization",\s*"@id":\s*"https://recla\.app/#marka"[\s\S]*?</script>\s*')


def knows(h):
    def bir(m):
        degerler = json.loads("[" + m.group(2) + "]")
        if not {"Alıcı kaçağı teşhisi", "Tek proje kurulumu", "Lead makinesi: karar verici listesi",
             "Lead makinesi: doğrulanmış " "karar verici listesi"} & set(degerler):   # ikincisi eski değer (vaat_gercek V6, 27 Eki)
            return m.group(0)   # başka liste (portal donustur · /app)
        yeni = [ESLE.get(d, d) for d in degerler if d not in CIKAR]
        ayrac = ", " if '", "' in m.group(2) else ","
        return m.group(1) + ayrac.join(json.dumps(d, ensure_ascii=False) for d in yeni) + m.group(3)
    return KA.sub(bir, h)


def x_ekle(h):
    return re.sub(r'("@id":\s*"https://recla\.app/#marka"[^{}]*?"sameAs":\s*\[)"https://www\.instagram\.com/recla\.app/"(\])',
                  lambda k: k.group(1) + '"https://www.instagram.com/recla.app/"%s"%s"' % ("," if '":"' in k.group(1) else ", ", O.SOSYAL_X) + k.group(2), h)


def ana(h):
    m = X_BLOK.search(h)
    if m:
        h = h[:m.start()] + h[m.end():]
    return re.sub(r'("@id":\s*"https://recla\.app/#kurum",[^{}]*?"sameAs":\s*\[)"https://www\.linkedin\.com/company/pcssoft/"(\])',
                  lambda k: k.group(1) + '"https://www.linkedin.com/company/pcssoft/"%s"%s"' % ("," if '":"' in k.group(1) else ", ", O.PCS_SITE) + k.group(2),
                  h, count=1)


def yatirimci(h):
    if 'application/ld+json' in h:
        return h
    baslik = re.search(r"<title>(.*?)</title>", h).group(1)
    acik = re.search(r'<meta name="description" content="([^"]*)"', h).group(1)
    import html as H
    sayfa = {"@type": "WebPage", "@id": "https://recla.app/yatirimci#sayfa", "url": "https://recla.app/yatirimci",
             "name": H.unescape(baslik), "description": H.unescape(acik), "inLanguage": "tr",
             "isPartOf": {"@id": "https://recla.app/#site"}, "about": {"@id": "https://recla.app/#kurum"},
             "primaryImageOfPage": "https://recla.app/public/og-cover.png"}
    g = {"@context": "https://schema.org", "@graph": [O.ld_kurum(), O.ld_site(), sayfa]}
    blok = '<script type="application/ld+json">%s</script>\n' % json.dumps(g, ensure_ascii=False).replace("<", "\\u003c")
    return h.replace("</head>", blok + "</head>", 1)


def main():
    uygula = "--uygula" in sys.argv
    yaz = {}
    for p in sorted(KOK.glob("**/*.html")):
        rel = p.relative_to(KOK).as_posix()
        if rel.startswith(HARIC):
            continue
        h = p.read_text(encoding="utf-8")
        y = x_ekle(knows(h))
        if rel == "index.html":
            y = ana(y)
        if rel == "yatirimci/index.html":
            y = yatirimci(y)
        if y != h:
            yaz[p] = y
    if uygula:
        for p, y in yaz.items():
            p.write_text(y, encoding="utf-8")
    print("ka22_kurum: %s %d sayfa" % ("yazılan" if uygula else "değişecek", len(yaz)))
    for p in list(yaz)[:5]:
        print("  " + p.relative_to(KOK).as_posix())
    return 1 if yaz and not uygula else 0


if __name__ == "__main__":
    sys.exit(main())
