#!/usr/bin/env python3
"""Magician K5 · ana sayfa prototipi: anthropic.com ana sayfa düzeni, Recla metni (prototip dalı, /m/).

Kaynak düzen ölçümü: Bilinc/orkestra/plan-anlik/20261007-MAGICIAN-K5/ (adim0/ADIM0-TEKNOLOJI.md ·
harita/anth-ana-390.json). Teknik: tek HTML + duyarlı CSS (anthropic.com mobil ve masaüstüne aynı baytı
gönderiyor; ana sayfa Webflow kırılımları 991/767/479, akışkan ölçek clamp()).

Metin kuralı: yeni görünür metin 0. Bütün metin bugünkü basılı index.html'den, öğeler İÇERİKLERİYLE AYNEN
kopyalanır (data-i18n span'ları, <code class="k"> kaynak izi çipleri, bağlar). Bir parça bulunamazsa DURUR.

Kullanım:  python3 tools/kur/kur_magician.py            # m/index.html yazar
           python3 tools/kur/kur_magician.py --sina     # yazmadan farkı söyler (çıkış 1 = değişecek)
"""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
KAYNAK = KOK / "index.html"
HEDEF = KOK / "m" / "index.html"


class Dur(Exception):
    pass


def oge(t, desen, bas=0):
    """desen'in eşlediği açılış etiketinden başlayıp aynı etiketin eşleşen kapanışına kadar (derinlik sayarak)."""
    m = re.compile(desen, re.S).search(t, bas)
    if not m:
        raise Dur(f"bulunamadı: {desen}")
    ad = re.match(r"<([a-zA-Z0-9]+)", m.group(0)).group(1).lower()
    ac = re.compile(rf"<{ad}\b", re.I)
    kapa = re.compile(rf"</{ad}\s*>", re.I)
    i, d = m.end(), 1
    while d:
        a, k = ac.search(t, i), kapa.search(t, i)
        if not k:
            raise Dur(f"kapanmadı: {desen}")
        if a and a.start() < k.start():
            d, i = d + 1, a.end()
        else:
            d, i = d - 1, k.end()
    return t[m.start():i]


def ic(html):
    """Öğenin iç HTML'i (dış etiket hariç)."""
    return html[html.index(">") + 1: html.rindex("<")]


def tek(t, desen):
    n = len(re.findall(desen, t, re.S))
    if n != 1:
        raise Dur(f"{n} kez (1 olmalı): {desen}")
    return oge(t, desen)


def betik(t, isaret):
    """İçinde isaret geçen satır içi <script> bloğu (tek olmalı)."""
    bul = [m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", t, re.S) if isaret in m.group(0)]
    if len(bul) != 1:
        raise Dur(f"betik {len(bul)} kez (1 olmalı): {isaret}")
    return bul[0]


def parcala(t):
    p = {}
    sahne_bolum = tek(t, r'<section class="beyin-bolum" id="beyin"')
    ilk = oge(sahne_bolum, r'<div class="ilk-ekran"')
    p["h1"] = oge(ilk, r"<h1\b")
    p["alt"] = oge(ilk, r'<p class="alt"')
    eylem = oge(ilk, r'<div class="eylem"')
    p["cta"] = oge(eylem, r'<a class="pill vurgu"')
    p["ne_olur"] = oge(eylem, r'<p class="ne-olur"')
    p["beyin_ust"] = oge(sahne_bolum, r'<p class="beyin-ust"')
    p["beyin_sahne"] = oge(sahne_bolum, r'<div class="beyin-sahne"')
    p["beyin_betik"] = oge(sahne_bolum, r"<script\b")
    menu = tek(t, r'<nav id="menu-panel"')
    p["menu_baglar"] = re.findall(r'<a\b[^>]*href="(?!#)[^"]*"[^>]*>.*?</a>', menu, re.S)
    p["dil"] = oge(menu, r'<div class="dil')
    for kimlik in ["hero", "calisan", "kanit", "problem", "geo", "fayda", "misyon", "teklif", "itiraz", "sss", "hakkimizda", "son"]:
        p[kimlik] = tek(t, rf'<section\b[^>]*\bid="{kimlik}"')
    p["alt_bilgi"] = tek(t, r'<footer class="alt-bilgi"')
    p["marka_svg"] = None
    p["b_kimlik"] = betik(t, "window.RC_KIMLIK")
    p["b_dil"] = betik(t, 'var TR={"kvz1"')
    p["b_belir"] = betik(t, 'var IO="IntersectionObserver" in window;')
    p["head_meta"] = re.search(r'<meta charset[^>]*>', t).group(0)
    return p


def bas_html(p):
    # kartlar: teklif bölümündeki üç kart (başlık + metin), aynen
    teklif = p["teklif"]
    kartlar = re.findall(r'<div class="kart(?: yol(?: onerilen)?)?"[^>]*>', teklif)
    kart_html = []
    i = 0
    for _ in kartlar:
        k = oge(teklif, r'<div class="kart(?: yol(?: onerilen)?)?"', i)
        i = teklif.index(k, i) + len(k)
        kart_html.append(k)
    if len(kart_html) != 3:
        raise Dur(f"teklif kartı {len(kart_html)} (3 olmalı)")
    # anthropic "Latest releases" kartı: başlık + metin … etiket satırları + koyu düğme.
    # Etiket satırı yuvası = kartın kendi .no satırı (taşınır, metin aynı); düğme yuvası = sayfanın mevcut çağrısı (aynı hedef).
    cta_ic = ic(p["cta"])
    yeni = []
    for k in kart_html:
        no = re.search(r'<div class="no">.*?</div>', k, re.S)
        if not no:
            raise Dur("kartta .no satırı yok")
        k = k.replace(no.group(0), "", 1)
        ek = (f'<ul class="m-meta"><li>{ic(no.group(0))}</li></ul>'
              f'<a class="m-dugme m-dugme-koyu m-kart-dugme" href="#teshis-formu">{cta_ic}</a>')
        yeni.append(k[: k.rindex("</div>")] + ek + "</div>")
    kart_html = yeni

    menu_ogeler = "".join(f'<li class="m-menu-oge">{a}</li>' for a in p["menu_baglar"])
    giris = next((a for a in p["menu_baglar"] if 'href="/app"' in a), None)
    if giris is None:
        raise Dur("menüde /app bağı yok")

    # alt bilgi: grupları aynen al, anthropic sütun düzenine yerleştir
    alt = p["alt_bilgi"]
    gruplar = []
    i = 0
    while True:
        try:
            g = oge(alt, r'<div class="grup"', i)
        except Dur:
            break
        i = alt.index(g, i) + len(g)
        gruplar.append(g)
    imza = oge(alt, r'<p class="imza"')

    return f"""<!doctype html>
<html lang="tr" class="m-kok m-sayfa-ana">
<head>
{p["head_meta"]}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#f0eee6">
<title>Recla · magician prototipi</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/magician.css">
</head>
<body class="m-govde">
<a class="m-atla" href="#m-ana">İçeriğe geç</a>
<div class="m-sayfa">
<div class="m-cubuk" data-m-cubuk>
  <div class="m-cubuk-ic">
    <a class="m-marka" href="/" aria-label="Recla">
      <img class="m-logo" src="/prototip/recla-logo-ana-acik.svg" alt="" width="32" height="32">
      <span class="m-marka-ad">Recla</span>
    </a>
    <nav class="m-baglar" aria-label="Ana menü">
      <ul class="m-baglar-liste">{menu_ogeler}</ul>
      {p["cta"].replace('class="pill vurgu"', 'class="m-dugme m-dugme-koyu m-cubuk-cta"', 1)}
    </nav>
    <button class="m-hamburger" type="button" aria-expanded="false" aria-controls="m-menu" data-m-ac>
      <span class="m-cizgi"></span><span class="m-cizgi"></span><span class="m-cizgi m-cizgi-kisa"></span>
      <span class="m-gizli">menu</span>
    </button>
  </div>
</div>
<nav class="m-menu" id="m-menu" aria-label="Ana menü" hidden data-m-menu>
  <div class="m-menu-kaydir">
    <ul class="m-menu-liste">{menu_ogeler}</ul>
    {p["dil"]}
    <div class="m-menu-alt">
      {p["cta"].replace('class="pill vurgu"', 'class="m-dugme m-dugme-kil"', 1)}
      {giris.replace("<a ", '<a data-m-ikincil ', 1).replace('class="giris"', 'class="m-dugme m-dugme-cizgi"', 1)}
    </div>
  </div>
</nav>
<main class="m-ana" id="m-ana">
  <header class="m-hero">
    <div class="m-kap m-hero-izgara">
      <div class="m-hero-bas">{p["h1"]}</div>
      <div class="m-hero-alt">{p["alt"]}{p["ne_olur"]}</div>
    </div>
  </header>
  <section class="m-kap m-vitrin" aria-label="Recla Beyni">
    <div class="m-vitrin-kart">
      {p["beyin_ust"]}
      {p["beyin_sahne"]}
    </div>
    {p["beyin_betik"]}
  </section>
  <section class="m-kap m-surumler" aria-label="teklif">
    {oge(teklif, r'<h2 class="bas"')}
    <div class="m-kartlar">{"".join(kart_html)}</div>
  </section>
  <section class="m-kap m-liste-bolum">{p["kanit"]}</section>
  <div class="m-kap m-diger">
    {p["hero"]}{p["calisan"]}{p["problem"]}{p["geo"]}{p["fayda"]}{p["misyon"]}{p["teklif"]}{p["itiraz"]}{p["sss"]}{p["hakkimizda"]}{p["son"]}
  </div>
</main>
<footer class="m-alt">
  <div class="m-kap m-alt-izgara">
    <a class="m-alt-marka" href="/" aria-label="Recla"><img class="m-logo" src="/prototip/recla-logo-ana.svg" alt="" width="40" height="40"></a>
    <div class="m-alt-sutunlar">{"".join(gruplar)}</div>
    <div class="m-alt-imza">{imza}</div>
  </div>
</footer>
</div>
{p["b_kimlik"]}
{p["b_dil"]}
{p["b_belir"]}
<script src="/beyin/beyin.js" defer></script>
<script src="/teshis/prototip-form.js" defer></script>
<script src="/assets/magician.js" defer></script>
</body>
</html>
"""



# ── ADIM 3 · anthropic haber listesi (/news) ve yazı sayfası düzeni: /m/robots/ ve /m/vaka/<ad>/ ──
# Kaynak ölçüm: harita/anth-haber-390.json · harita/anth-yazi-390.json (Next.js sistemi: zemin #faf9f5,
# çubuk 64px yapışkan, sayfa kenarı 32px, metin sütunu 640px, satırlar 1px #d1cfc5).

def ortak_parcalar(t_index):
    p = parcala(t_index)
    menu_ogeler = "".join(f'<li class="m-menu-oge">{a}</li>' for a in p["menu_baglar"])
    giris = next(a for a in p["menu_baglar"] if 'href="/app"' in a)
    alt = p["alt_bilgi"]
    gruplar, i = [], 0
    while True:
        try:
            g = oge(alt, r'<div class="grup"', i)
        except Dur:
            break
        i = alt.index(g, i) + len(g)
        gruplar.append(g)
    imza = oge(alt, r'<p class="imza"')
    cta = p["cta"]
    cubuk = f"""<div class="m-cubuk" data-m-cubuk>
  <div class="m-cubuk-ic">
    <a class="m-marka" href="/m/" aria-label="Recla"><img class="m-logo" src="/prototip/recla-logo-ana-acik.svg" alt="" width="32" height="32"><span class="m-marka-ad">Recla</span></a>
    <nav class="m-baglar" aria-label="Ana menü"><ul class="m-baglar-liste">{menu_ogeler}</ul>{cta.replace('class="pill vurgu"', 'class="m-dugme m-dugme-koyu m-cubuk-cta"', 1)}</nav>
    <button class="m-hamburger" type="button" aria-expanded="false" aria-controls="m-menu" data-m-ac><span class="m-cizgi"></span><span class="m-cizgi"></span><span class="m-cizgi m-cizgi-kisa"></span><span class="m-gizli">menu</span></button>
  </div>
</div>
<nav class="m-menu" id="m-menu" aria-label="Ana menü" hidden data-m-menu>
  <div class="m-menu-kaydir">
    <ul class="m-menu-liste">{menu_ogeler}</ul>
    {p["dil"]}
    <div class="m-menu-alt">{cta.replace('class="pill vurgu"', 'class="m-dugme m-dugme-kil"', 1)}{giris.replace('class="giris"', 'class="m-dugme m-dugme-cizgi"', 1)}</div>
  </div>
</nav>"""
    footer = f"""<footer class="m-alt">
  <div class="m-kap m-alt-izgara">
    <a class="m-alt-marka" href="/m/" aria-label="Recla"><img class="m-logo" src="/prototip/recla-logo-ana.svg" alt="" width="40" height="40"></a>
    <div class="m-alt-sutunlar">{"".join(gruplar)}</div>
    <div class="m-alt-imza">{imza}</div>
  </div>
</footer>"""
    return cubuk, footer


def sayfa_kabugu(baslik, sinif, cubuk, govde, footer, betikler, head_meta):
    return f"""<!doctype html>
<html lang="tr" class="m-kok {sinif}">
<head>
{head_meta}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#faf9f5">
<title>{baslik}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/magician.css">
</head>
<body class="m-govde">
<a class="m-atla" href="#m-ana">İçeriğe geç</a>
<div class="m-sayfa">
{cubuk}
{govde}
{footer}
</div>
{betikler}
<script src="/assets/magician.js" defer></script>
</body>
</html>
"""


def bolumler(t):
    """<main> içindeki üst düzey <section> öğeleri, sırasıyla."""
    out, i = [], 0
    while True:
        m = re.compile(r"<section\b", re.I).search(t, i)
        if not m:
            return out
        b = oge(t, r"<section\b", m.start())
        out.append(b)
        i = m.start() + len(b)


def bas_robots(t_index):
    t = (KOK / "robots.html").read_text(encoding="utf-8")
    cubuk, footer = ortak_parcalar(t_index)
    hepsi = bolumler(t[t.index("<main"):])
    hero = next(b for b in hepsi if b.startswith('<section class="hero"'))
    kalici = next(b for b in hepsi if 'id="kalici"' in b[:120])
    hk = next(b for b in hepsi if "data-hk" in b[:400] or 'class="bolum hk"' in b[:80])
    kalan = [b for b in hepsi if b not in (hero, kalici, hk)]
    if len(kalan) != len(hepsi) - 3:
        raise Dur("robots bölüm ayrımı tutmadı")
    betik_i = [betik(t, "window.RC_KIMLIK"), betik(t, 'var TR={"k1"'), betik(t, 'var K=document.querySelector("[data-hk]")'),
               betik(t, "var KOSAN_SN"), betik(t, 'var IO="IntersectionObserver" in window;')]
    govde = f"""<main class="m-ana m-haber" id="m-ana">
  <div class="m-haber-kap m-haber-ust">{hero}</div>
  <div class="m-haber-kap m-haber-one">{kalici}</div>
  <div class="m-haber-kap m-haber-liste">{hk}</div>
  <div class="m-haber-kap m-haber-diger">{"".join(kalan)}</div>
</main>"""
    return sayfa_kabugu("Recla · robotlar · magician prototipi", "m-sayfa-haber", cubuk, govde, footer, "\n".join(betik_i),
                        re.search(r"<meta charset[^>]*>", t).group(0))


def bas_vaka(t_index, ad):
    t = (KOK / "vaka" / ad / "index.html").read_text(encoding="utf-8")
    cubuk, footer = ortak_parcalar(t_index)
    iz = tek(t, r'<nav class="iz"')
    hepsi = bolumler(t[t.index("<main"):])
    hero = next(b for b in hepsi if b.startswith('<section class="hero"'))
    kalan = [b for b in hepsi if b is not hero]
    betik_i = [betik(t, "Kaynak izi (Source Trail)"), betik(t, 'var IO="IntersectionObserver" in window;')]
    govde = f"""<main class="m-ana m-yazi" id="m-ana">
  <article class="m-yazi-kap">
    <div class="m-yazi-kategori">{iz}</div>
    {hero}
    <div class="m-yazi-govde">{"".join(kalan)}</div>
  </article>
</main>"""
    return sayfa_kabugu(f"Recla · vaka · magician prototipi", "m-sayfa-yazi", cubuk, govde, footer, "\n".join(betik_i),
                        re.search(r"<meta charset[^>]*>", t).group(0))


def main():
    sina = "--sina" in sys.argv
    t = KAYNAK.read_text(encoding="utf-8")
    try:
        p = parcala(t)
        html = bas_html(p)
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    # teklif bölümü iki yerde (vitrin kartları + tam bölüm) → ikinci kopyada kimlik çakışması olmasın
    html = html.replace('id="teklif"', 'id="teklif-tam"', 1) if html.count('id="teklif"') > 1 else html
    try:
        sayfalar = {HEDEF: html, KOK / "m" / "robots" / "index.html": bas_robots(t),
                    KOK / "m" / "vaka" / "danismanlik-gorunurluk" / "index.html": bas_vaka(t, "danismanlik-gorunurluk")}
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    degisen = [y for y, h in sayfalar.items() if not y.exists() or y.read_text(encoding="utf-8") != h]
    if sina:
        print(f"değişecek {len(degisen)}")
        return 1 if degisen else 0
    for y in degisen:
        y.parent.mkdir(parents=True, exist_ok=True)
        y.write_text(sayfalar[y], encoding="utf-8")
        print(f"yazıldı {y.relative_to(KOK)} · {len(sayfalar[y])} B")
    return 0


if __name__ == "__main__":
    sys.exit(main())
