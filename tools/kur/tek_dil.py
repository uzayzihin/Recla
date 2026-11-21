#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tek tasarım dili · MONEY IN kalıbı sayfalarına sözleşme işareti (TEK-DIL.md §3 K3).

Ne yapar (her sayfada aynı, tekrar koşturulabilir; ikinci koşu bayt değiştirmez):
  · <html> data-theme="dark" data-rd="koyu" taşır (köprü kuralları bu iki özniteliğe bağlı)
  · theme-color tek koyu zemin (#04060c)
  · assets/recla-dil.css + assets/recla-dil-kopru.css bağlanır
  · sözleşmenin logo yeri, menü düğmesi ve menü paneli <body>'nin başına; assets/recla-dil.js gövdenin sonuna
Metin, form, ödeme, randevu ve veri betiklerine dokunmaz. Eski üst satır köprüde gizlenir (silinmez: işlev betikleri onu arar).

Üreticiler sayfayı yazmadan hemen önce uygula()'yı çağırır (kur_form · kur_robotla · kur_satin_al · kur_mentor · kur_insider ·
kur_vaka_oncesi · kur_cerceve); üreticisi olmayan sayfalar için:
  python3 tools/kur/tek_dil.py --uygula     SAYFALAR'ın hepsine yazar
  python3 tools/kur/tek_dil.py --sina       hepsi işaretli mi + ikinci koşu bayt değiştirmiyor mu (yazma 0)
Sonra yayın kopyası: python3 tools/kur/kamu_suzgec.py --uygula
"""
import pathlib
import re
import sys

DEPO = pathlib.Path(__file__).resolve().parents[2]

# K3 · MONEY IN kalıbı: kaynak dosya (depo köküne göre)
SAYFALAR = (
    "teshis/takip/index.html", "teshis/tesekkur/index.html", "robotla-konus.html", "zincir/index.html",
    "satin-al/index.html", "satin-al/sirada/index.html", "randevu.html", "p/recla/index.html",
    "insider-test.html", "isletme-test.html", "vaka/oncesi-sonrasi/index.html", "vaka/bekirzade-kurtarma/index.html",
    "ret.html", "mentor/index.html", "recla/index.html",
)
# Kapsam dışı (gerekçe): old/index.html = eski ana sayfanın arşivi (v6 kilidi: test/landing-v6 · anasayfa-e onun ilk <nav>'ını ve baytını
# ölçer); karsilastirma/index.html = yayından çekilmiş durağan sayfa (test/kars-duragan: betik ve düğme 0).
# İş ortağı portalı: panel ana sayfanın tam paneline dönüşmez (data-yerel) ve vaka bağlantısı taşımaz (portal sızıntı kapısı,
# portal "siz" konuşur: test/cevap-sayfalari · ipucu-kapisi)
PORTAL = ("recla/index.html",)

ZEMIN = "#04060c"
CSS = '<link rel="stylesheet" href="/assets/recla-dil.css"><link rel="stylesheet" href="/assets/recla-dil-kopru.css">'
JS = '<script src="/assets/recla-dil.js" defer></script>'
UST = ('<header class="rd-ust"><a class="rd-logo" href="/" aria-label="Recla" data-tr-aria-label="Recla" data-en-aria-label="Recla">'
       '<img src="/icon.svg" alt="" width="28" height="28"></a></header>')
DUGME = ('<button type="button" class="rd-menu-d" aria-label="Menü" aria-expanded="false" aria-controls="rd-menu" data-tr-aria-label="Menü" '
         'data-en-aria-label="Menu"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'
         '<path d="M2 5h14M2 9h14M2 13h14"/></svg></button>')
# panelin ilk içeriği ana sayfanın bağlantı listesi (aynı sıra); boşta recla-dil.js ana sayfanın tam panelini alır
MENU = ('<nav class="rd-menu" id="rd-menu" hidden aria-label="Menü" tabindex="-1" data-tr-aria-label="Menü" data-en-aria-label="Menu">'
        '<h2 data-tr="Recla" data-en="Recla">Recla</h2><ul class="lp-git"><li><a href="/teshis">Ücretsiz teşhisi başlat</a></li>'
        '<li><a href="/app" data-tr="Giriş" data-en="Sign in">Giriş</a></li><li><a href="/vaka/zincir">Vakayı gör</a></li>'
        '<li><a href="/vaka">Vaka</a></li><li><a href="/robots" data-tr="Probotlar" data-en="Probots">Probotlar</a></li>'
        '<li><a href="/hakkimizda" data-tr="Hakkımızda" data-en="About">Hakkımızda</a></li><li><a href="/misyon">Misyon</a></li>'
        '<li><a href="/iletisim" data-tr="İletişim" data-en="Contact">İletişim</a></li>'
        '<li><a href="/yatirimci" data-tr="Recla&#x27;ya yatırım" data-en="Invest Recla">Recla\'ya yatırım</a></li>'
        '<li><a href="/geo" data-tr="GEO probotu" data-en="The GEO probot">GEO probotu</a></li></ul></nav>')
BLOK = UST + "\n" + DUGME + "\n" + MENU + "\n"
MENU_PORTAL = re.sub(r'<li><a href="/vaka[^"]*">[^<]*</a></li>', "", MENU).replace('id="rd-menu" hidden', 'id="rd-menu" data-yerel hidden')
BLOK_PORTAL = UST + "\n" + DUGME + "\n" + MENU_PORTAL + "\n"

_ESKI = [re.compile(p, re.S) for p in (
    r'<link rel="stylesheet" href="/assets/recla-dil\.css">', r'<link rel="stylesheet" href="/assets/recla-dil-kopru\.css">',
    r'<script src="/assets/recla-dil\.js" defer></script>',
    r'<header class="rd-ust">.*?</header>\n?', r'<button type="button" class="rd-menu-d".*?</button>\n?',
    r'<nav class="rd-menu" id="rd-menu".*?</nav>\n?')]


class TekDilDurdu(Exception):
    pass


def _html_etiketi(m):
    t = re.sub(r'\s+data-(?:theme|rd)="[^"]*"', "", m.group(0))
    return t[:-1].rstrip() + ' data-theme="dark" data-rd="koyu">'


def uygula(s, ad="sayfa"):
    """Sayfa metnine sözleşme işaretini basar. Yapı tanınmazsa TekDilDurdu (sayfa yazılmaz)."""
    for r in _ESKI:
        s = r.sub("", s)
    s, n = re.subn(r'<html\b[^>]*>', _html_etiketi, s, count=1)
    if not n:
        raise TekDilDurdu("%s: <html> yok" % ad)
    s = re.sub(r'(<meta name="theme-color" content=")[^"]*(")', lambda m: m.group(1) + ZEMIN + m.group(2), s)
    if 'name="theme-color"' not in s:
        s = re.sub(r'(<meta charset="[^"]*">)', lambda m: m.group(1) + '\n<meta name="theme-color" content="%s">' % ZEMIN, s, count=1)
    i = s.find("<!--rc-canli-css-->")
    if i < 0 or i > s.find("</head>"):
        i = s.find("</head>")
    if i < 0:
        raise TekDilDurdu("%s: </head> yok" % ad)
    s = s[:i] + CSS + s[i:]
    blok = BLOK_PORTAL if ad in PORTAL else BLOK
    s, n = re.subn(r'(<body\b[^>]*>\n?)', lambda m: m.group(1) + blok, s, count=1)
    if not n:
        raise TekDilDurdu("%s: <body> yok" % ad)
    j = s.rfind("</body>")
    if j < 0:
        raise TekDilDurdu("%s: </body> yok" % ad)
    return s[:j] + JS + s[j:]


def isaretli(s):
    return ('data-rd="koyu"' in s and CSS in s and s.count('class="rd-ust"') == 1 and s.count('id="rd-menu"') == 1
            and s.count(JS) == 1)


def _dosyalar(kok):
    return [(a, kok / a) for a in SAYFALAR if (kok / a).is_file()]


def ana(arg):
    kok = DEPO
    if "--uygula" in arg:
        d = 0
        for a, p in _dosyalar(kok):
            s = p.read_text(encoding="utf-8"); y = uygula(s, a)
            if y != s:
                p.write_text(y, encoding="utf-8"); d += 1
        print("tek dil: %d sayfa · %d değişti" % (len(_dosyalar(kok)), d))
        return 0
    if "--sina" in arg:
        hata = []
        for a, p in _dosyalar(kok):
            s = p.read_text(encoding="utf-8")
            if a in PORTAL and "/vaka" in s[s.find('id="rd-menu"'):s.find("</nav>", s.find('id="rd-menu"'))]: hata.append(a + " portal menüsünde vaka")
            if not isaretli(s): hata.append(a + " işaretsiz")
            elif uygula(s, a) != s: hata.append(a + " ikinci koşu bayt değiştiriyor")
        eksik = [a for a in SAYFALAR if not (kok / a).is_file()]
        for e in eksik: hata.append(e + " dosya yok")
        try:
            uygula("<p>gövdesiz</p>"); hata.append("kırmızı örnek geçti")
        except TekDilDurdu:
            pass
        print("tek dil sınama: %d sayfa · hata %d" % (len(SAYFALAR), len(hata)) + ("".join("\n  " + h for h in hata)))
        return 1 if hata else 0
    print(__doc__)
    return 2


# ---- Kabuk giydirme (kur_portal · kur_musteri · kur_mentor · kur_log): bitmiş belgeye logo + menü + sözleşme.
# Yukarıdaki uygula()/isaretli() basılı K3 sayfalarını işaretler; ikisi aynı sözleşmeyi (CSS · JS · ZEMIN) paylaşır.
YER = "<!--rd-ust-->"                      # üreticinin üst satır yeri (giydir burayı doldurur)

MENU_SIMGE = ('<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'
              '<path d="M2 5h14M2 9h14M2 13h14"/></svg>')
# ana sayfa menü panelinin bağlantı listesi (index.html #lp-panel .lp-git); panelin tamamı boşta ana sayfadan gelir (recla-dil.js)
MENU_BAG = (("/teshis", "Ücretsiz teşhisi başlat"), ("/app", "Giriş"), ("/vaka/zincir", "Vakayı gör"), ("/vaka", "Vaka"),
            ("/robots", "Probotlar"), ("/hakkimizda", "Hakkımızda"), ("/misyon", "Misyon"), ("/iletisim", "İletişim"),
            ("/yatirimci", "Recla'ya yatırım"), ("/geo", "GEO probotu"))


# krem okuma kalıbı (satış robotu: portal · müşteri sayfası · mentor) üzerinde sözleşmenin ölçüleri: iç kenar = --rd-kenar
# (gövdeden; sütun 1280'de sola dayalı), ilk satır üst satırın altından, başlık ölçeği tokenlardan
KREM_CSS = ("html[data-rd] .sayfa{padding-left:0;padding-right:0;padding-top:calc(env(safe-area-inset-top) + var(--rd-ust-h));margin-left:0}"
            "html[data-rd] .sayfa h1{font:700 var(--rd-h1)/var(--rd-h1-satir) var(--rd-font);letter-spacing:var(--rd-h1-aralik)}"
            "html[data-rd] .sayfa h2{font-size:var(--rd-h2)}")


# iş ortağı sayfası (portal · müşteri sayfası): portal kapıları (fiyat sözü 0 · "siz" hitabı) ana sayfa panelinin fiyat ve
# "sen" cümlelerini taşımaz → yalnız bu bağlantı listesi, panel ana sayfadan doldurulmaz (data-rd-yerel; recla-dil.js)
MENU_BAG_ORTAK = tuple(b for b in MENU_BAG if b[0] not in ("/teshis", "/vaka/zincir"))


def ust(ortak=False, menu=True):
    """Logo yeri + menü düğmesi + menü paneli (404.html ile aynı işaret). menu=False: yalnız logo (tek eylemli iş ortağı sayfası)."""
    logo = '<header class="rd-ust"><a class="rd-logo" href="/" aria-label="Recla"><img src="/icon.svg" alt="" width="28" height="28"></a></header>'
    if not menu:
        return logo
    bag = "".join('<li><a href="%s">%s</a></li>' % (y, ad) for y, ad in (MENU_BAG_ORTAK if ortak else MENU_BAG))
    return (logo + '<button type="button" class="rd-menu-d" aria-label="Menü" aria-expanded="false" aria-controls="rd-menu">' + MENU_SIMGE + '</button>'
            '<nav class="rd-menu" id="rd-menu" hidden aria-label="Menü" tabindex="-1"' + (' data-rd-yerel' if ortak else '') + '><h2>Recla</h2><ul class="lp-git">' + bag + '</ul></nav>')


def _html_etiketi_belge(doc, tema=True):
    def ek(m):
        et = m.group(0)
        if "data-rd=" not in et:
            et = et[:-1] + ' data-rd="koyu">'
        if tema and "data-theme=" not in et:
            et = et[:-1] + ' data-theme="dark">'
        return et
    return re.sub(r"<html\b[^>]*>", ek, doc, count=1)


def _tema_rengi(doc):
    return re.sub(r'(<meta name="theme-color" content=")[^"]*(")', r"\g<1>" + ZEMIN + r"\g<2>", doc)


def giydir(doc, eski_ust=None, tema=True, kopru=True, ek_css="", ortak=False, menu=True):
    """doc: basılı belge. eski_ust: yerine sözleşmenin üst satırı konacak eski başlık parçası (birebir metin ya da derlenmiş desen);
    None ise üst satır <body>'nin hemen ardına eklenir. Bir kez uygulanır (yeniden basımda çift giydirme yok)."""
    if 'class="rd-ust"' in doc:
        return doc
    doc = _html_etiketi_belge(doc, tema)
    doc = _tema_rengi(doc)
    css = CSS if kopru else CSS.split("><")[0] + ">"
    if ek_css:
        css += "<style>" + ek_css + "</style>"
    doc = doc.replace("</head>", css + "</head>", 1)
    u = ust(ortak, menu)
    if eski_ust is None:
        doc = re.sub(r"(<body\b[^>]*>)", lambda m: m.group(1) + u, doc, count=1)
    elif hasattr(eski_ust, "sub"):
        doc, n = eski_ust.subn(lambda m: u, doc, count=1)
        if not n:
            raise ValueError("tek_dil: eski üst satır bulunamadı")
    else:
        if eski_ust not in doc:
            raise ValueError("tek_dil: eski üst satır bulunamadı")
        doc = doc.replace(eski_ust, u, 1)
    i = doc.rfind("</body>")
    doc = doc[:i] + JS + doc[i:] if i >= 0 else doc + JS
    return doc


if __name__ == "__main__":
    sys.exit(ana(sys.argv[1:]))
