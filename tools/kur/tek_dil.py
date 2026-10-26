# -*- coding: utf-8 -*-
"""Tek tasarım dili · basılı sayfaya sözleşmenin kabuğunu giydirir (assets/recla-dil.css · recla-dil-kopru.css · recla-dil.js).

Sözleşme ve eşleme: TEK-DIL.md. Üreticiler (kur_portal · kur_musteri · kur_mentor · kur_log …) bitmiş belgeyi `giydir()`'den geçirir:
  · <html> sözleşmenin koyu kipini taşır (data-rd="koyu"; eski kalıbın değişkenleri köprüden, data-theme="dark")
  · theme-color sözleşmenin zemini
  · eski üst satır (logo + altyazı · iki yuvarlak menü) yerine sözleşmenin logosu, menü düğmesi ve menü paneli
  · sözleşme CSS'i </head>'den önce, davranış betiği </body>'den önce
Metin, form, bağlantı ve veri değişmez; yalnız kabuk ve renkler.
"""
import re

ZEMIN = "#04060c"

CSS = ('<link rel="stylesheet" href="/assets/recla-dil.css">'
       '<link rel="stylesheet" href="/assets/recla-dil-kopru.css">')
YER = "<!--rd-ust-->"                      # üreticinin üst satır yeri (giydir burayı doldurur)
JS = '<script src="/assets/recla-dil.js" defer></script>'

MENU_SIMGE = ('<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'
              '<path d="M2 5h14M2 9h14M2 13h14"/></svg>')
# ana sayfa menü panelinin bağlantı listesi (index.html #lp-panel .lp-git); panelin tamamı boşta ana sayfadan gelir (recla-dil.js)
MENU_BAG = (("/teshis", "Ücretsiz teşhisi başlat"), ("/app", "Giriş"), ("/vaka/zincir", "Vakayı gör"), ("/vaka", "Vaka"),
            ("/robots", "Robotlar"), ("/hakkimizda", "Hakkımızda"), ("/misyon", "Misyon"), ("/iletisim", "İletişim"),
            ("/yatirimci", "Recla'ya yatırım"), ("/geo", "GEO robotu"))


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


def _html_etiketi(doc, tema=True):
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
    doc = _html_etiketi(doc, tema)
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
