#!/usr/bin/env python3
# /app/runkeyboard ana menüsü (S6 "her yerde her yeri gezebilmeliyim") · öteki /app ekranlarıyla aynı kurulum:
#   /app/mentor çekmecesi (kur_tek_app_alt: .kabuk · aside.yan · .govde · üst çubukta 44 px menü düğmesi · CEKMECE_CSS birebir)
#   + menü paneli sınıfla işaretli (aside.yan.menu-panel, site sayfalarındaki nav.menu-panel ile aynı ölçüt).
# Menü satırları elle yazılmaz, iki kaynaktan okunur:
#   (1) Recla /app grubu = kur_tek_app_alt.SAYFALAR (+ /app'in kendi çekmecesindeki Mentor satırı)
#   (2) Recla grubu = site ana menüsü: pb2_site.src.js MENU + kur_pb_v2_site.menu_ek() (aynı sıra, aynı ad; birinci grupta olan bağ tekrarlanmaz)
# Sayfa (app/runkeyboard/index.html) bu üreticide YERİNDE yenilenir: önce bu üreticinin eklediği her parça birebir sökülür,
#   sonra yeniden konur → ikinci koşu bayt eşit; menü kaynakları değişirse çekmece de değişir. Her yama sayım kapılı (tutmazsa DURUR).
# Kapılar: eklenen parçada yorum 0 · 'müşteri'/'ders'/'prototip' 0 · #FF0033 ailesi 0 · her bağ yerel ve depoda dosyası var.
#   python3 tools/kur/runkeyboard/kur_rk_menu.py            # basar
#   python3 tools/kur/runkeyboard/kur_rk_menu.py --denetle  # yazmadan: basılı sayfa üreticinin çıktısıyla bayt eşit mi
import json, os, re, sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(KOK / 'tools/kur'))
import kur_tek_app_alt as alt  # noqa: E402  (CEKMECE_CSS · SAYFALAR: /app/mentor ile aynı kaynak)
import kur_pb_v2_site as site  # noqa: E402  (menu_ek: site ana menüsünün parça satırları)
import kur_app_kabuk  # noqa: E402  (P15 tek /app kabuğu)

SAYFA = KOK / 'app/runkeyboard/index.html'
BU = '/app/runkeyboard'


def dur(m):
    sys.exit('DURDU · kur_rk_menu: ' + m)


def esc(t):
    return str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def site_menu():
    """Site ana menüsü sırası (pb2_site.src.js MENU; The Run Keyboard /geo'dan sonra; sonra gruplar ve alt satırları)."""
    js = (KOK / 'tools/kur/pb2_site.src.js').read_text(encoding='utf-8')
    m = re.search(r'var MENU = (\[.*?\]);\n', js, re.S)
    if not m:
        dur('pb2_site.src.js MENU bulunamadı')
    taban = [(x[0], x[1], 0) for x in json.loads(m.group(1))]
    out = list(taban)
    for g in site.menu_ek():
        if any(y == g['yol'] for y, _, _ in out):
            continue
        satir = [(g['yol'], g['tr'], 0)] + [(x['yol'], x['tr'], 1) for x in g.get('alt', [])]
        if g.get('sonra'):
            i = next((i for i, x in enumerate(out) if x[0] == g['sonra']), None)
            if i is None:
                dur('menü sırası: %s bulunamadı' % g['sonra'])
            out[i + 1:i + 1] = satir
        else:
            out += satir
    # app/kabuk-gercek (13 Eki): /app girişli patron yüzeyi; kurucunun zincir siteleri (iş ortağı adları) patronun menüsünde yok (DKS §AS · test/app-yayin-rota 2)
    return [x for x in out if x[0] not in ('/zincir/cryptohighway', '/zincir/uzayzihin')]   # PCS (şirket) kalır: görünür ad kuralı


def app_menu():
    from kur_pb_v2_site import YAYINDAN_CEKILEN   # K10 (onarım 2): yayından çekilen /app/mentor menüde yok
    return [(y, ad) for y, ad in alt.SAYFALAR + [('/app/mentor', 'Mentor')] if y not in YAYINDAN_CEKILEN]


UCGEN = '<svg viewBox="0 0 5 4" width="22" height="18" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="var(--pp-logo,#C85A3A)"/></svg>'   # P14 (onarım 2): site üçgeni tek renk
SVG_MENU = alt.SVG_MENU_CB


def aside():
    a = app_menu()
    gor = {y for y, _ in a}
    s = [x for x in site_menu() if x[0] not in gor]
    bag = lambda y, ad, sinif='': ('      <a href="%s"%s%s>%s</a>\n' % (y, ' class="%s"' % sinif if sinif else '',
                                                                       ' aria-current="page"' if y == BU else '', esc(ad)))
    return ('<aside class="yan menu-panel" id="yan" aria-label="Menü">\n'
            '    <a class="yan-logo" href="/">' + UCGEN + 'Recla</a>\n'
            '    <p class="grup">Recla /app</p>\n'
            '    <nav aria-label="Recla /app sayfaları">\n'
            + ''.join(bag(y, ad) for y, ad in a) +
            '    </nav>\n'
            '    <p class="grup">Recla</p>\n'
            '    <nav aria-label="Ana menü">\n'
            + ''.join(bag(y, ad, 'alt-bag' if d else '') for y, ad, d in s) +
            '    </nav>\n'
            '  </aside>\n')


# ── eklenen parçalar (birebir; sökme bunların tersidir) ──
JETON = [('--bar:rgba(249,249,247,.86);\n', '--bar:rgba(249,249,247,.86); --cekmece:#F3F3F0; --yay:cubic-bezier(.32,.72,0,1);\n', 1),
         ('--bar:rgba(21,21,21,.86); color-scheme:dark;', '--bar:rgba(21,21,21,.86); --cekmece:#111111; --yay:cubic-bezier(.32,.72,0,1); color-scheme:dark;', 2)]
RK_CSS = ('.kabuk{display:grid;grid-template-columns:minmax(0,1fr);min-height:100vh}\n'
          '.yan{display:none;background:var(--cekmece);border-right:1px solid var(--cizgi);padding:12px;flex-direction:column;gap:6px}\n'
          '@media (min-width:1000px){.kabuk{grid-template-columns:268px minmax(0,1fr)}.yan{display:flex;position:sticky;top:0;height:100vh;overflow-y:auto}.cb #menuDugme{display:none !important}}\n'
          '.yan-logo{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 6px;font-weight:700;font-size:19px;text-decoration:none;color:var(--murekkep)}\n'
          '.yan nav{display:grid;gap:2px;margin-top:8px}\n'
          '.yan nav a{display:flex;align-items:center;min-height:44px;padding:0 12px;border-radius:12px;text-decoration:none;color:var(--murekkep)}\n'
          '.yan nav a.alt-bag{padding-left:28px;font-size:15px;color:var(--soluk)}\n'
          '.yan nav a[aria-current="page"]{background:var(--kart);font-weight:600}\n'
          '.yan .grup{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);margin:14px 12px 0}\n'
          '.govde{min-width:0}\n'
          '.cb-sol{gap:4px}\n') + alt.CEKMECE_CSS + (
          # Onarım 1 · Ö7 (01M1KH3837T1RPCTG6V2HR2AD5 ASR:609): 1000-1399 px'de yan menü + iki sütun zincir kartını 328 px'e sıkıştırıyordu → kartlar alt alta
          '@media (min-width:1000px) and (max-width:1399px){.izgara{grid-template-columns:minmax(0,1fr)!important}}\n')
CSS_YER = '</style>\n</head>\n'
DUGME = ('<div class="cb-sol"><button class="cb-yuv" id="menuDugme" type="button" aria-label="Menüyü aç" aria-controls="yan" aria-expanded="false">'
         + SVG_MENU + '</button>')
DUGME_YER = '<div class="cb-sol">'
GOVDE_AC = '<div class="kabuk">\n  %s<div class="govde">\n'
GOVDE_YER = '<body>\n<header class="ust cb">'
PERDE = '<div class="cekik-perde" id="cekikPerde" hidden></div>\n'
PERDE_YER = '</header>\n'
GOVDE_KAPA = '</div>\n</div>\n'
KAPA_YER = '</footer>\n'
BETIK = ('<script>\n(function(){\n'
         '  var yan = document.getElementById("yan"), md = document.getElementById("menuDugme"), perde = document.getElementById("cekikPerde");\n'
         '  var dar = window.matchMedia("(max-width:999px)");\n'
         '  var cek = function(a, odak){ yan.classList.toggle("acik", a); document.body.classList.toggle("cekik", a); md.setAttribute("aria-expanded", a); perde.hidden = !a;\n'
         '    yan.inert = dar.matches && !a; if (a) { var ilk = yan.querySelector("a"); if (ilk) ilk.focus(); } else if (odak) md.focus(); };\n'
         '  cek(false);\n'
         '  md.addEventListener("click", function(){ cek(!yan.classList.contains("acik")); });\n'
         '  yan.addEventListener("click", function(ev){ if (ev.target.closest("a") && dar.matches) cek(false); });\n'
         '  perde.addEventListener("click", function(){ cek(false, true); });\n'
         '  document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && yan.classList.contains("acik")) cek(false, true); });\n'
         '  dar.addEventListener("change", function(){ cek(false); });\n'
         '})();\n</script>\n')
BETIK_YER = '</body>'


def yama(s, eski, yeni, n, ad):
    c = s.count(eski)
    if c != n:
        dur('%s: %d eşleşme (beklenen %d)' % (ad, c, n))
    return s.replace(eski, yeni)


def sok(s):
    """Bu üreticinin eklediği parçaları birebir söker (yoksa aynı metin döner). Taban sayfa = çekmecesiz hâl.
    P15 kabuk katmanı (kur_app_kabuk) da bu üreticinin basımında olduğu için önce o sökülür (kur ile simetrik)."""
    s = kur_app_kabuk.sok(s)
    if 'id="yan"' not in s:
        return s
    m = re.search(r'<div class="kabuk">\n  (<aside class="yan menu-panel" id="yan".*?</aside>\n)<div class="govde">\n', s, re.S)
    if not m:
        dur('sökme: çekmece bloğu beklenen biçimde değil')
    s = s[:m.start()] + s[m.end():]
    s = yama(s, PERDE_YER + PERDE, PERDE_YER, 1, 'sök perde')
    s = yama(s, KAPA_YER + GOVDE_KAPA, KAPA_YER, 1, 'sök gövde kapanışı')
    s = yama(s, DUGME, DUGME_YER, 1, 'sök menü düğmesi')
    s = yama(s, RK_CSS + CSS_YER, CSS_YER, 1, 'sök css')
    s = yama(s, BETIK + BETIK_YER, BETIK_YER, 1, 'sök betik')
    for eski, yeni, n in JETON:
        s = yama(s, yeni, eski, n, 'sök jeton')
    return s.replace(*reversed(KA22_CAPA))


# KA22 (8452d3e2): taşınmayan canlı sayfalarda ana sayfa teşhis formu çapası /teshis'e taşındı; taban sayfada eski çapa kalır,
# üretici yeni çapayı basar, sökme eskiye döndürür (kur_satin_al.blok ile aynı kalıp).
KA22_CAPA = ('href="/#teshis-formu"', 'href="/teshis#teshis-formu"')


def kur(s):
    s = sok(kur_app_kabuk.sok(s))   # P15 (onarım 2): tek /app kabuğu katmanı önce sökülür, sonda yeniden basılır (katman üreticinin içinde)
    for eski, yeni, n in JETON:
        s = yama(s, eski, yeni, n, 'jeton')
    s = yama(s, CSS_YER, RK_CSS + CSS_YER, 1, 'css')
    s = yama(s, DUGME_YER, DUGME, 1, 'menü düğmesi')
    s = yama(s, GOVDE_YER, '<body>\n' + GOVDE_AC % aside() + '<header class="ust cb">', 1, 'gövde açılışı')
    s = yama(s, PERDE_YER, PERDE_YER + PERDE, 1, 'perde')
    s = yama(s, KAPA_YER, KAPA_YER + GOVDE_KAPA, 1, 'gövde kapanışı')
    s = yama(s, BETIK_YER, BETIK + BETIK_YER, 1, 'betik')
    kapilar(s)
    import sys as _s, pathlib as _p; _s.path.insert(0, str(_p.Path(__file__).resolve().parents[1]))
    import alici_geri   # DKS §AV (13 Eki): tabandaki "alıcı" (patronun müşterisi) son katmanda "müşteri"
    return alici_geri.cevir(kur_app_kabuk.bas('app/runkeyboard/index.html', s).replace(*KA22_CAPA))[0]


def kapilar(s):
    ek = aside() + RK_CSS + DUGME + BETIK
    if re.search(r'<!--|/\*|(?<![:"])//', ek):
        dur('eklenen parçada yorum var')
    for ad, re_ in [('müşteri', r'(?i)müşteri|musteri'), ('ders', r'(?i)(?<!\w)ders'), ('prototip', r'(?i)prototip'), ('#FF0033', r'(?i)#FF0033|#E0002E')]:
        if re.search(re_, ek):
            dur('eklenen parçada yasak: ' + ad)
    for h in re.findall(r'href="([^"]+)"', aside()):
        y = h.split('#')[0]
        if not y.startswith('/'):
            dur('yerel olmayan bağ: ' + h)
        r = y.strip('/')
        if not ((KOK / r / 'index.html').exists() or (KOK / (r + '.html')).exists() or (r == '' and (KOK / 'index.html').exists())):
            dur('dosyası olmayan bağ: ' + h)
    if s.count('class="yan menu-panel"') != 1:
        dur('menü paneli 1 değil')


if __name__ == '__main__':
    eski = SAYFA.read_text(encoding='utf-8')
    yeni = kur(eski)
    if '--denetle' in sys.argv:
        print('kur_rk_menu --denetle: ' + ('bayt eşit' if yeni == eski else 'FARK VAR'))
        sys.exit(0 if yeni == eski else 1)
    if yeni != eski:
        SAYFA.write_text(yeni, encoding='utf-8')
    n = len(re.findall(r'href="', aside()))
    print('%s: %d bayt · %s · menü bağı %d' % (SAYFA.relative_to(KOK), len(yeni.encode('utf-8')), 'değişmedi' if yeni == eski else 'yazıldı', n))
