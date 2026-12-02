# Statik sayfaların ORTAK ÇERÇEVESİ: marka işareti + wordmark başlık, altbilgi, palet.
# Kaynak doğruluk: landing (ortak.css --vurgu #C85A3A terracotta + karanlık mod).
# Hukuk sayfaları ve satin-al altın (#B8893A) ve karanlık modsuzdu; ret.html zaten terracottaydı.
# Kullanım:  RECLA_HEDEF=/yol/dal python3 kur_cerceve.py
import os, pathlib, re, sys, json
import tek_dil as TD   # tek tasarım dili: sözleşme işareti yazmadan hemen önce (TEK-DIL.md §3 K3)
import ka22_yol as K22   # KA22: taşınan eski sayfa old/ altında
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
# B15 (birleştirici 2 Eki): yayın kopyası ortak yorum süzgecinden geçer (zincirin son adımı). Bu üreticinin yazdığı .html/.css/.js de
#   aynı süzgeçten geçer; yoksa depo kopyasıyla basım farklı çıkar (kur_cerceve --tarih-sina "yeşil" sınaması kalan 6).
import kur_yorum_suz as _yorum_suz  # noqa: E402
if not getattr(pathlib.Path.write_text, "_yorum_suz", False):
    _asil_yaz = pathlib.Path.write_text
    def _suzerek_yaz(self, data, *a, **k):
        if isinstance(data, str) and self.suffix in (".html", ".css", ".js"):
            data = _yorum_suz.suz(self.name, data)
        return _asil_yaz(self, data, *a, **k)
    _suzerek_yaz._yorum_suz = True
    pathlib.Path.write_text = _suzerek_yaz
# Künye TEK kaynaktan (F7b): kaşe OLGULAR.md'den kur_ortak.KASE'ye okunur; altbilgi, hukuk metinlerindeki şirket bloğu ve
# JSON-LD kurum düğümü aynı dizgeyi basar (kETG9fgX NAP birebir).
from kur_ortak import KASE, kunye, ld_kurum, kunye_kapisi, KunyeDurdu, sayi_ayrilma_eki, terim_kapisi, IzDurdu, k51_kapisi, K51Durdu
# Sayfa tarihi TEK kaynaktan (öz-denetim 7. tur engel 1-2): sitemap lastmod · "Son güncelleme" · dateModified.
from kur_ortak import sayfa_tarihi, tarih_yaz, tarih_beyanlari, tarih_uzun, TarihDurdu
import kur_ortak as _ko
# Teşhisnin ücret cümlesi TEK KAYNAK (teshis_metin.py; 29 Eyl 21:40 Kaynak İzi hükmü, kullanıcı 21:24).
from teshis_metin import TESHIS_TR, DERS as TESHIS_DERS

# Varsayılan hedef: DEPO KÖKÜ (tools/kur/../..). Başka yere basmak için RECLA_HEDEF.
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))
ISARET = '<svg class="rc-mark" viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>'
# K59a (29 Eyl): logo yanı ne sattığını söyler; tek kaynak kur_ortak.LOGO_ALT. Eski altyazı basılı sayfalarda yenisine çevrilir.
ALT_METIN = _ko.LOGO_ALT
ALT_ESKI = "Strategic Marketing · The First Systemized"

# Her sayfada AYNI gezinme; bulunduğun sayfa aria-current ile işaretli.
# R4: listeler kur_ortak.SITE_HARITA'dan (tek kaynak). Üstte ana sayfa + menü grubu, altta haritanın tamamı.
from kur_ortak import SITE_HARITA as _SH
NAV = [("/", "Ana sayfa")] + [(y, tr) for y, tr, en, g in _SH if g == "menu"]
ALT_BAG = [(y, tr) for y, tr, en, g in _SH if g != "menu"] + [(y, tr) for y, tr, en, g in _SH if g == "menu"]

SAYFALAR = {   # dosya: (kendi yolu, gezinme var mı)
 "hakkimizda.html":("/hakkimizda",True), "iletisim.html":("/iletisim",True),
 "kvkk.html":("/kvkk",True), "kosullar.html":("/kosullar",True),
 "gizlilik.html":("/gizlilik",True),
 # satin-al.html 24 Eyl'de docs/arsiv/'e taşındı (FIYAT-YENIDEN §4 5.5: eski SaaS planları ve Stripe, canlıda sunulmuyordu;
 # /satin-al yönlendirmesi vercel.json'da sürer). Çerçeve artık basmaz; aşağıdaki satin-al adımları dosya yoksa atlar.
 "ret.html":("/ret",False),        # işlemsel sayfa: marka var, gezinme YOK (kişiye özel jeton taşır)
}

# R4 (şef 28 Eyl 15:2x: "50 sayfanın hepsinde ortak menü"): yasal sayfalar da ana sayfanın açılır menüsünü taşır (aynı simge,
# aynı panel, aynı sıra: kur_ortak.MENU_CSS · MENU_JS · MENU_SIMGE · SITE_HARITA). Stil ve betik başlığın İÇİNDE: yama()
# başlığı regex'le değiştirdiği için her basımda bütünüyle yenilenir (artık blok kalmaz). legal.css değişken adları → menü adları.
from kur_ortak import MENU_CSS as _MCSS, MENU_JS as _MJS, MENU_SIMGE as _MSIMGE
_LEGAL_MENU_CSS = (".rc-legal__top{--kart:var(--surface);--cizgi:var(--hairline);--murekkep:var(--ink);--soluk:var(--muted);"
    "--vurgu:var(--gold);--vurgu-metin:var(--gold-metin);--golge:0 2px 14px rgba(0,0,0,.07);--golge-buyuk:0 6px 20px rgba(0,0,0,.14);"
    "--sans:inherit;--mono:ui-monospace,Menlo,monospace}\n"
    ".rc-legal__top.ust-menu{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center}\n"
    ".rc-legal__top.ust-menu .rc-legal__brand{flex:0 1 auto}\n" + _MCSS.strip() + "\n"
    ".rc-legal__top .menu-panel a{color:var(--ink)}\n.rc-legal__top .menu-panel a.silik{color:var(--muted)}\n"
    ".rc-legal__top .menu-panel a[aria-current]{color:var(--gold-metin)}\n")
def ust(kendi, nav=True):
    marka = ('<a class="rc-legal__brand" href="/" aria-label="Recla · ana sayfa">'+ISARET+
      '<span class="rc-legal__brand-text"><b>Recla</b><small>'+ALT_METIN+'</small></span></a>')
    if not nav:
        return '<header class="rc-legal__top">'+marka+'</header>'
    bag = "".join('<a href="%s"%s>%s</a>'%(y," aria-current=\"page\"" if y==kendi else "",a) for y,a in NAV if y != "/")
    bag += '<a class="silik" href="/yatirimci"%s>Recla\'ya yatırım</a>' % (' aria-current="page"' if kendi == "/yatirimci" else "")
    return ('<header class="rc-legal__top ust-menu"><style>'+_LEGAL_MENU_CSS+'</style>'
      '<script>document.documentElement.classList.add("js")</script>'+marka+
      '<div class="ucu"><button type="button" class="menu-dugme simge" data-menu aria-expanded="false" aria-controls="menu-panel" aria-label="Menü">'+_MSIMGE+'</button></div>'
      '<nav id="menu-panel" class="menu-panel" aria-label="Ana menü"><button type="button" class="menu-kapat" data-menu-kapat>Kapat <span aria-hidden="true">×</span></button>'
      +bag+'</nav><script>'+_MJS+'</script></header>')

# S12-3 (2 Eki · prototip/tek-site · şef izni: yalnız çerçeve işlevleri, tarih işlevleri madde 6'nın): beş yasal sayfa /robots
# tipinde. Alt kısım /robots'un ortak alt bilgi tipi (kur_ortak.ALT_CSS · footer.alt-bilgi.site-alt), METNİ ve satır düzeni aynı
# (kural 11: görünür metin değişmez); legal.css ayrı dosya olarak yüklenmez, içeriği sayfanın <style id="rc-legal">'ına gömülür
# (rc-legal__foot kuralları atılır); işaret /robots'taki gibi mürekkep. /ret işlemsel sayfa: eski alt kısmı kalır (kapsam dışı).
YASAL_C = ("hakkimizda.html", "iletisim.html", "kvkk.html", "kosullar.html", "gizlilik.html")
_YASAL_YOL = {SAYFALAR[d][0] for d in YASAL_C}
YASAL_ALT_CSS = (_ko.ALT_CSS.replace("var(--cizgi)", "var(--cizgi,var(--hairline))").replace("var(--soluk)", "var(--soluk,var(--muted))")
                 .replace("var(--murekkep)", "var(--murekkep,var(--ink))").replace("var(--vurgu-metin)", "var(--vurgu-metin,var(--gold-metin))") + """
.alt-bilgi a{text-decoration:underline}
.alt-bilgi .yasal-marka{display:flex;align-items:center;justify-content:center;gap:10px}
.alt-bilgi .yasal-marka > span{display:flex;flex-direction:column;line-height:1.2;font-weight:700;color:var(--murekkep,var(--ink))}
.alt-bilgi .yasal-marka small{font-weight:400;font-size:12px;color:var(--soluk,var(--muted))}
.alt-bilgi .yasal-bag{display:flex;flex-wrap:wrap;justify-content:center;gap:0 16px}
.rc-mark{color:var(--murekkep,var(--ink))}
""")
LEGAL_BAG = '<link rel="stylesheet" href="/assets/legal.css">'
LEGAL_GOMULU = re.compile(r'<style id="rc-legal">.*?</style>', re.S)


def legal_css_gomulu():
    """assets/legal.css (tek kaynak) yorumsuz, rc-legal__foot kuralları atılmış + /robots alt bilgi tipi."""
    css = re.sub(r"/\*.*?\*/", "", (K22.yol(HEDEF, "assets/legal.css")).read_text(encoding="utf-8"), flags=re.S)
    css = re.sub(r"[^{}]*rc-legal__foot[^{}]*\{[^{}]*\}\s*", "", css)
    css = re.sub(r"@media[^{]*\{\s*\}\s*", "", css)
    css = re.sub(r"\s*\n\s*", "\n", css).strip()
    assert "rc-legal__foot" not in css and "</" not in css, "legal.css gömme kapısı"
    return '<style id="rc-legal">' + css + "\n" + YASAL_ALT_CSS.strip() + "</style>"


def legal_gom(dosya):
    """S12-3: sayfa legal.css'i ayrı dosya olarak yüklemez; bağlantı (ya da önceki gömülü blok) gömülü blokla değişir."""
    p = K22.yol(HEDEF, dosya)
    s = p.read_text(encoding="utf-8")
    n = s.count(LEGAL_BAG) + len(LEGAL_GOMULU.findall(s))
    if n != 1:
        raise SystemExit("%s: legal.css bağlantısı/gömülü blok %d (1 beklenir). BASILMADI" % (dosya, n))
    blok = legal_css_gomulu()
    s = LEGAL_GOMULU.sub(lambda m: blok, s.replace(LEGAL_BAG, blok))
    p.write_text(s, encoding="utf-8")
    return s.count("assets/legal.css"), s.count('class="rc-legal__foot')


def alt(kendi):
    if kendi in _YASAL_YOL:
        return ('<footer class="alt-bilgi site-alt">'
          '<div class="grup yasal-marka">'+ISARET+'<span>Recla<small>'+KASE["unvan"]+'</small></span></div>'
          '<div class="grup yasal-bag">'+"".join(
            '<a href="%s"%s>%s</a>'%(y," aria-current=\"page\"" if y==kendi else "",a) for y,a in ALT_BAG)+'</div>'
          '<div class="grup">© 2026 '+kunye()+' · '
          '<a href="mailto:hello@recla.app">hello@recla.app</a></div></footer>')
    return ('<footer class="rc-legal__foot">'
      '<div class="rc-legal__foot-brand">'+ISARET+'<span>Recla<small>'+KASE["unvan"]+'</small></span></div>'
      '<div class="rc-legal__foot-links">'+"".join(
        '<a href="%s"%s>%s</a>'%(y," aria-current=\"page\"" if y==kendi else "",a) for y,a in ALT_BAG)+'</div>'
      '<div class="rc-legal__foot-copy">'+_ko.pcs_bag(lambda tr, en: tr)+' · © 2026 '+kunye()+' · '
      '<a href="mailto:hello@recla.app">hello@recla.app</a></div></footer>')

# --- Palet: landing ile birebir, karanlık mod dahil (legal.css'in değişken ADLARI korunur) ---
# C2 (2 Eki · F3 düzeltme 05:3x, şef fc9292): vurgu = Recla Beyni --vurgu/--vurgu-metin (eeab1bc3 :17 · :24); --gold-soft Claude iPhone hap
#   (#F0EFEC · #262626); çizgi = RB mürekkep #1E1D1A saydamı (eeab1bc3 rgba(30,29,26,.10)). Önceki "vurgu = yeşil" türetmesi geri alındı.
PALET = """/* recla-palet-v1 · landing ile birebir, karanlık mod dahil */
:root {
  --gold: #C85A3A;
  --gold-metin: #A03F24;
  --gold-dark: #A03F24;
  --gold-soft: #F0EFEC;
  --bg: #F6F4EF;
  --surface: #FCFBF8;
  --ink: #1E1D1A;
  --muted: #5B564F;
  --hairline: rgba(30,29,26,0.10);
  --hairline-2: rgba(30,29,26,0.06);
  --green: #1F7A3A;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --gold: #E07A57; --gold-metin: #F0A188; --gold-dark: #C85A3A; --gold-soft: #262626;
  --bg: #1B1A17; --surface: #232220; --ink: #F6F4EF; --muted: #A9A69C;
  --hairline: rgba(246,244,239,0.12); --hairline-2: rgba(246,244,239,0.07); --green: #6FC48A;
} }
:root[data-theme="dark"] {
  --gold: #E07A57; --gold-metin: #F0A188; --gold-dark: #C85A3A; --gold-soft: #262626;
  --bg: #1B1A17; --surface: #232220; --ink: #F6F4EF; --muted: #A9A69C;
  --hairline: rgba(246,244,239,0.12); --hairline-2: rgba(246,244,239,0.07); --green: #6FC48A;
}"""

CERCEVE_CSS = """
/* --- Ortak çerçeve: marka işareti + wordmark. Landing ile aynı işaret ve alt metin. --- */
.rc-mark { width: 16px; height: 23px; flex: none; color: var(--ink); }
.rc-legal__brand { display: flex; align-items: center; gap: 11px; text-decoration: none; color: var(--ink); }
.rc-legal__brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.rc-legal__brand-text b { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; color: var(--ink); }
.rc-legal__brand-text small { font-size: 12px; color: var(--muted); letter-spacing: 0; }
.rc-legal__nav a[aria-current="page"] { color: var(--ink); font-weight: 600; }
.rc-legal__foot-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.rc-legal__foot-brand > span { display: flex; flex-direction: column; line-height: 1.2; font-weight: 700; }
.rc-legal__foot-brand small { font-weight: 400; font-size: 12px; color: var(--muted); }
.rc-legal__foot-copy { margin-top: 10px; font-size: 12.5px; color: var(--muted); }
.rc-legal__foot-copy a { color: var(--muted); text-decoration: underline; }
@media (max-width: 420px) {
  .rc-legal__top { flex-wrap: wrap; gap: 10px 12px; }
  .rc-legal__brand { flex: 1 0 100%; }
  .rc-legal__brand-text small { font-size: 11px; }
  .rc-legal__nav { flex: 1 0 100%; gap: 14px; }
  /* 375'te KVKK aktarım tablosu içerik kutusundan 25px taşıyordu (min-content 372 > 347).
     Hücre dolgusu ve yazı küçülür, uzun kelimeler bölünür; tablo kutuya sığar. */
  main table { table-layout: fixed; font-size: 12.5px; }
  main th, main td { padding: 8px 6px; overflow-wrap: anywhere; word-break: break-word; }
}
"""

# --- Kanıt izi (paper trail): "bunu kim yaptı" sayfasında ders çipleri.
# Ders hükmü: oriy7qVC — post-truth dünyada kanıtın kendisi şüpheli, "everything else has to be perfect";
# XJUqWH34 — kanıt en iyisi, vekil kabul edilebilir, yalan asla. Hukuk metinlerine çip KONMAZ
# (KVKK/Koşullar/Gizlilik pazarlama nesnesi değil); kimlik sayfası kanıtın yeri.
# İpucu satırı opaklığı .72 (PR #47 2. tur, öz-denetim 20260923-103148 bulgu 1): .6 koyu temada --ink/--bg ile 4,43:1 idi,
# .72 → 6,58:1 (açık 8,60:1). Ders 01M0TQHGA891R175Y8RMWC1Q5B "needs 4.5:1". Kapı: ipucu.py kural 5 (legal.css jetonlarıyla).
CIP_CSS = """
.k{font-family:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:.02em;color:var(--muted);background:var(--hairline-2);border-radius:6px;padding:1px 6px;white-space:nowrap;vertical-align:middle;cursor:help;position:relative;border:0}
.k:hover,.k:focus,.k.acik{color:var(--ink);background:var(--hairline);outline:none}
.k.soz{background:var(--gold-soft);color:var(--gold)}
.k .k-balon{display:none;position:absolute;left:0;bottom:calc(100% + 8px);background:var(--ink);color:var(--bg);font-size:13px;line-height:1.4;padding:10px 12px;border-radius:12px;white-space:normal;width:max-content;max-width:300px;box-shadow:0 6px 20px rgba(0,0,0,.2);z-index:30;letter-spacing:0;text-align:left;font-weight:400;cursor:default}
.k.acik .k-balon{display:block}
.k .k-balon.alt{bottom:auto;top:calc(100% + 8px)}
.k .k-balon b{display:block;font-weight:600}
.k .k-balon u{display:block;margin-top:6px;text-decoration:none;opacity:.72;font-size:11.5px}
.k .k-balon i{display:block;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.18);font-style:italic;font-size:14.5px;line-height:1.45}
.rc-iz{margin-top:26px;padding:16px 18px;background:var(--gold-soft);border-radius:18px}
.rc-iz p{font-size:15px;line-height:1.6}
.rc-iz p + p{margin-top:8px}
.rc-iz .aciklama{font-size:13px;color:var(--muted);margin-top:10px}
"""
def cip(*ids): return " ".join('<code class="k">%s</code>'%i for i in ids)
IZ = ('<section class="rc-iz">'
  # Sayı ELLE yazılmaz (magician satır 4; öz-denetim 3. tur D8): kur_ortak.olcum()'dan. Metin aynı, yalnız sayının kaynağı.
  # Kaynak izi (kullanıcı kararı 23 Eyl, MEKANIZMA-ADI §3.2). "Her iddianın bir kaynağı var" çıktı: bu sayfada cümle başına
  # çip kapısı yok, "her" yalnız kapısı ölçülmüş yüzeyde yazılır (§3). "511 pazarlama dersi" de çıktı: 511 iki alanın müfredatındaki
  # kayıt sayısıdır (AI Automation pazarlama değil), dayanağı kart sayımı (kur_ortak KAPI 1: envanter kaydı).
  '<p><b>Kaynak izi:</b> cümlenin yanındaki küçük kod, dayandığı yazılı talimatın kimliği. Recla iki alanın '
  'müfredatındaki %d kaydın hepsini okuyup karta döktü; izler o kartlara gider. '+cip("SJ9l98kf","XJUqWH34")+'</p>'
  '<p>Müşteri sonucu henüz sıfır ve bu saklanmıyor: yükselen yıldız acemi değil, sadece erken. '+cip("UlyZHxIs","oriy7qVC")+' '
  # ücretsiz iş yok: yalnız teşhis ücretsiz; fiyat cümlesi ana sayfanın "Ne kadar tutar?" cevabıyla birebir
  'Teşhis ücretsiz. Aylık sabit abonelik ve Recla\'nın getirdiği satışlardan %%1,5 ile %%6 arası komisyon alınır; abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir. Aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir.</p>'
  '<p class="aciklama">%s Uydurma yok. '+cip("XJUqWH34")+'</p></section>') % (__import__("kur_ortak").OLCUM["kart"],
                                                                        __import__("kur_ortak").IZ_NASIL_TR)

# Baloncuk betiğinin kaynağı. Sınama (terim_sina) eski ipuculu bir kopyayı buraya bağlayıp basımın durduğunu ölçer.
KIMLIK_JS = pathlib.Path(__file__).parent/"kimlikler3.js"
def iz_ekle(dosya="hakkimizda.html"):
    p = K22.yol(HEDEF, dosya); s = p.read_text(encoding="utf-8")
    kim = KIMLIK_JS.read_text(encoding="utf-8")
    if "rc-iz" in s:
        # Bölüm varsa sayısı TAZELENİR (önce "zaten var" deyip dokunmuyordu: ölçüm değişse sayfa bayat kalırdı).
        # Gömülü baloncuk betiği de tazelenir (23 Eyl): sayfa ilk basımdaki kimlikler3.js'i taşıyordu, ipucu satırı eski
        # tabirle kalmıştı (eski ipucular: kur_ortak.ESKI_IPUCU). Betik kimlikler3.js'in başlık yorumundan tanınır: başlığın
        # "Kaynak izi (Source Trail) → " öneki bu regex'in anahtarıdır, değişirse betik bulunamaz ve basım durur.
        yeni = re.sub(r'<section class="rc-iz">.*?</section>', lambda _: IZ, s, count=1, flags=re.S)
        yeni, n = re.subn(r"<script>\n/\* (?:Ders kimliği|Kaynak izi \(Source Trail\)) → .*?</script>",
                          lambda _: "<script>\n" + kim + "\n</script>", yeni, count=1, flags=re.S)
        if n != 1:
            raise SystemExit("kur_cerceve: %s içinde gömülü baloncuk betiği bulunamadı. BASILMADI" % dosya)
        # Gömülü çip stili de tazelenir (PR #47 2. tur): ipucu satırının opaklığı CIP_CSS'te .6 → .72 oldu, sayfa ilk basımdaki
        # stili taşıyordu ve ipucu kapısı (karşıtlık kuralı) basımı durdurdu. Stil "\n.k{font-family:ui-monospace" önekinden tanınır.
        yeni, n = re.subn(r"<style>\n\.k\{font-family:ui-monospace.*?</style>", lambda _: "<style>" + CIP_CSS + "</style>",
                          yeni, count=1, flags=re.S)
        if n != 1:
            raise SystemExit("kur_cerceve: %s içinde gömülü çip stili bulunamadı. BASILMADI" % dosya)
        if yeni == s: return "zaten var, sayı ve betik güncel (%d)" % __import__("kur_ortak").OLCUM["kart"]
        p.write_text(yeni, encoding="utf-8"); return "bölüm ve betik tazelendi"
    s = s.replace("</head>", "<style>"+CIP_CSS+"</style>\n</head>", 1)
    s = s.replace("</main>", IZ+"\n</main>", 1)
    s = s.replace("</body>", "<script>\n"+kim+"\n</script>\n</body>", 1)
    p.write_text(s, encoding="utf-8"); return "eklendi"

# --- /randevu (PR #30 ile geldi): kendi deyimini kullanıyor (.ust/.marka/.alt), hukuk çerçevesi basılmaz.
# Satır 1 ihlali: logo olarak "Rc" ikonu (icon.svg) kullanıyordu; "Rc" yalnız favicon/ikon olmalı.
# D9 (25 Eyl, GEO Teknik robotu): başlık 58, açıklama 157 karakter (TBhS34km 50-60 · 150-160); ikisi de sayfanın kendi
# cümleleri (önceki meta açıklaması + giriş paragrafı + h1). randevu.html'in <title>, meta, og ve WebPage düğümü bu ikisiyle aynı.
RANDEVU_BASLIK = "Teşhisten sonra görüşme · kendine saat seç · Recla"
RANDEVU_ACIKLAMA = ("Teşhisten sonra isteyene görüşme: işletmende müşterinin nereden kaçtığı ve parayı getiren tek proje konuşulur. "
                    "Bir kez, yükümlülük yok. Kendine bir saat seç.")
def randevu_yama():
    p = K22.yol(HEDEF, "randevu.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8")
    d = 0
    eski_logo = '<img src="/icon.svg" alt="" width="28" height="28">'
    if eski_logo in s:
        s = s.replace(eski_logo, '<svg viewBox="0 0 5 4" aria-hidden="true" style="width:16px;height:23px;flex:none"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>', 1); d += 1
    eski_alt = '<span class="alt">Müşteri kaçağı teşhisi</span>'
    if eski_alt in s:
        s = s.replace(eski_alt, '<span class="alt">' + ALT_METIN + '</span>', 1); d += 1
    eski_alt = '<span class="alt">' + ALT_ESKI + '</span>'   # K59a: önceki basımın altyazısı
    if eski_alt in s:
        s = s.replace(eski_alt, '<span class="alt">' + ALT_METIN + '</span>', 1); d += 1
    if "apple-touch-icon" not in s:
        s = s.replace('<link rel="icon" type="image/svg+xml" href="/icon.svg">',
          '<link rel="icon" type="image/svg+xml" href="/icon.svg">\n  <link rel="apple-touch-icon" href="/apple-touch-icon.png">', 1); d += 1
    if "og:image" not in s:
        og = ('\n  <meta property="og:type" content="website">'
          '\n  <meta property="og:url" content="https://recla.app/randevu">'
          '\n  <meta property="og:title" content="' + RANDEVU_BASLIK + '">'
          '\n  <meta property="og:description" content="' + RANDEVU_ACIKLAMA + '">'
          '\n  <meta property="og:image" content="https://recla.app/public/og-cover.png">'
          '\n  <meta property="og:image:width" content="1200">'
          '\n  <meta property="og:image:height" content="630">'
          '\n  <meta name="twitter:card" content="summary_large_image">')
        s = s.replace('<link rel="canonical" href="https://recla.app/randevu">',
                      '<link rel="canonical" href="https://recla.app/randevu">' + og, 1); d += 1
    p.write_text(s, encoding="utf-8")
    return "%d düzeltme" % d

def randevu_meta():
    """D9: <title> · meta açıklaması · og:title · og:description · WebPage adı ve açıklaması RANDEVU_* ile aynı olur.
    Tekrar koşturulabilir (ikinci koşuda değişiklik 0). Uzunluk aralık dışıysa MetaDurdu: sayfa yazılmaz."""
    from kur_ortak import uzunluk_kapisi
    uzunluk_kapisi(RANDEVU_BASLIK, RANDEVU_ACIKLAMA, "randevu.html")
    p = K22.yol(HEDEF, "randevu.html")
    if not p.exists(): return "dosya yok"
    s = eski = p.read_text(encoding="utf-8")
    import html as _h
    b, a = _h.escape(RANDEVU_BASLIK, quote=True), _h.escape(RANDEVU_ACIKLAMA, quote=True)
    s = re.sub(r"<title>[^<]*</title>", lambda _: "<title>" + b + "</title>", s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', lambda _: '<meta name="description" content="' + a + '">', s, count=1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', lambda _: '<meta property="og:title" content="' + b + '">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', lambda _: '<meta property="og:description" content="' + a + '">', s, count=1)
    def ld_(m_):
        d = json.loads(m_.group(1))
        for n in d.get("@graph") or [d]:
            if n.get("@id") == "https://recla.app/randevu#sayfa":
                n["name"], n["description"] = RANDEVU_BASLIK, RANDEVU_ACIKLAMA
        g = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        g = g.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
        return '<script type="application/ld+json">' + g + "</script>"
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', ld_, s, flags=re.S)
    if s == eski: return "güncel"
    p.write_text(s, encoding="utf-8"); return "başlık ve açıklama yazıldı"

# --- /ret · ÇİFT MARKA düzeltmesi (denetçi #28 bulgusu, kusur bu betikte).
# yama() sayfaya <header> ekledi ama kartın İÇİNDEKİ eski marka bloğunu (nokta + Recla)
# bırakmıştı; üstelik ciz() her durum değişiminde onu yeniden basıyordu. Ziyaretçi iki marka
# görüyordu (standart satır 1). Hem statik gövde hem JS temizlenir; artı ölü .marka/.nokta CSS'i.
RET_ESKI_MARKA = '<div class="marka"><span class="nokta"></span><b>Recla</b></div>'
def ret_tek_marka():
    p = K22.yol(HEDEF, "ret.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    # 1) statik gövdedeki kopya
    if "\n  " + RET_ESKI_MARKA + "\n" in s:
        s = s.replace("\n  " + RET_ESKI_MARKA + "\n", "\n", 1); d += 1
    # 2) ciz() her çizimde yeniden basıyordu
    eski_ciz = "function ciz(html){ K.innerHTML =\n    '" + RET_ESKI_MARKA + "' + html; }"
    if eski_ciz in s:
        s = s.replace(eski_ciz, "function ciz(html){ K.innerHTML = html; }", 1); d += 1
    # 3) artık kullanılmayan .marka/.nokta kuralları (ölü CSS bırakma)
    for olu in (".marka{display:flex;align-items:center;gap:9px;margin-bottom:30px}\n",
                ".marka b{font-size:17px;letter-spacing:-.02em}\n",
                ".nokta{width:10px;height:10px;border-radius:50%;background:var(--brand);box-shadow:0 0 0 4px rgba(200,90,58,.16)}\n"):
        if olu in s: s = s.replace(olu, "", 1); d += 1
    p.write_text(s, encoding="utf-8")
    return "%d düzeltme" % d

# --- /randevu · JSON-LD (denetçi #28 bulgusu: adlandırılmamış ikinci istisnaydı).
# Sayfa noindex,follow ama müşteri yüzeyi ve bağlantısı forma cevap olarak gönderiliyor.
def randevu_jsonld():
    import json
    p = K22.yol(HEDEF, "randevu.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8")
    if "application/ld+json" in s: return "zaten var"
    from kur_ortak import ld_kurum
    graf = {"@context":"https://schema.org","@graph":[ld_kurum(),
      {"@type":"WebPage","@id":"https://recla.app/randevu#sayfa","url":"https://recla.app/randevu",
       "name":RANDEVU_BASLIK,
       "description":RANDEVU_ACIKLAMA,
       "inLanguage":"tr","isPartOf":{"@id":"https://recla.app/#site"},"about":{"@id":"https://recla.app/#kurum"},
       "primaryImageOfPage":"https://recla.app/public/og-cover.png"}]}
    g = json.dumps(graf, ensure_ascii=False, separators=(",",":"))
    g = g.replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    s = s.replace("</head>", '  <script type="application/ld+json">' + g + '</script>\n</head>', 1)
    p.write_text(s, encoding="utf-8")
    return "eklendi"

# --- /randevu · dürüstlük satırı (öz-denetim bulgusu: diğer 3 sayfada var, burada yoktu).
# Canlı doğruluk İ03 (29 Eyl): "ilk proje ücretsiz, yalnız ilk vaka için" → "ilk vaka bir firma için bir kez ücretsiz" (ana sayfa
# kur_landing :396 tek kaynak; "ilk proje" orada ücretli Başlangıç'ın adı · ders Bodmxk4H video1:284-285 "first project for free").
# Doğrudan randevu bağlantısıyla gelen ziyaretçi "müşteri sonucu 0"ı hiç görmüyordu.
# Fiyat yeniden yazımı (FIYAT-YENIDEN §4 3.32, 24 Eyl): ilk proje "yalnız ilk vaka için" niteleyicisini alır; "Açık olalım"
# birinci çoğul, çıktı (site kuralı KARAR-site-kullanici.md:38). Paragraf varsa TAZELENİR (önce "zaten var" deyip dokunmuyordu:
# kaynak değişse sayfa eski sözü taşırdı).
DURUST = ('<p class="durust">Açık söylemek gerekirse: Recla’nın iş ortağı sonucu henüz sıfır. '   # KA23: iş ortağı (O)
          'Recla’nın vakası kendi zinciri: PCS Yazılım’ın ve kurucusunun dört sitesi, ölçülen öncesi ve sonrasıyla '
          '<a href="/vaka/zincir">vaka sayfasında</a>. '
          'Aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir. '
          'Bu görüşmenin sonunda bir şey satın almak zorunda değilsin. ' + TESHIS_TR + '</p>')   # KA22 birleşim: main KA23 + prototip fiyat cümleleri
GIRIS_ESKI, GIRIS_YENI = "Ücretsiz, bir kez, yükümlülük yok. Görüşmeden", "Teşhis ücretsiz, yükümlülük yok. Görüşmeden"
def randevu_durustluk():
    p = K22.yol(HEDEF, "randevu.html")
    if not p.exists(): return "dosya yok"
    s0 = p.read_text(encoding="utf-8")
    s = s0.replace(GIRIS_ESKI, GIRIS_YENI)   # giriş paragrafı: ücretsiz olan yalnız teşhis
    if '<p class="durust">' in s:
        yeni_s, n = re.subn(r'<p class="durust">.*?</p>', lambda _: DURUST, s, count=1, flags=re.S)
        if n != 1: raise SystemExit("kur_cerceve: randevu dürüstlük paragrafı okunamadı. BASILMADI")
        if yeni_s == s0: return "güncel"
        p.write_text(yeni_s, encoding="utf-8"); return "tazelendi"
    if "müşteri sonucu" in s: return "zaten var"
    yeni = 'açık kaynaklardan bakılır.</p>\n  ' + DURUST
    if "açık kaynaklardan bakılır.</p>" not in s: return "bağlama noktası yok"
    s = s.replace("açık kaynaklardan bakılır.</p>", yeni, 1)
    if ".durust{" not in s:
        s = s.replace("</style>", ".durust{font-size:14.5px;color:var(--soluk);margin-top:10px}\n</style>", 1)
    p.write_text(s, encoding="utf-8")
    return "eklendi"

# --- /randevu · zincir vaka (29 Eyl 19:11, kullanıcı "ucretsiz yok artik"): giriş paragrafındaki "Ücretsiz," sıfatı çıkar; teşhis için
# ücretli/ücretsiz iddiası yazılmaz. Tekrar koşturulabilir (ikinci koşuda "güncel").
RANDEVU_UCRET = [("önerilir. Ücretsiz, bir kez, yükümlülük yok. Görüşmeden önce", "önerilir. Bir kez, yükümlülük yok. Görüşmeden önce")]
def randevu_ucret():
    p = K22.yol(HEDEF, "randevu.html")
    if not p.exists(): return "dosya yok"
    s = eski = p.read_text(encoding="utf-8")
    for a, b in RANDEVU_UCRET: s = s.replace(a, b)
    if s == eski: return "güncel"
    p.write_text(s, encoding="utf-8"); return "yazıldı"

# --- /hakkimizda · öz-denetim bulguları: 15 em dash · araç adı jargonu · dayanaksız cümleler ·
# sayfaya sızmış iç not. Sayfa elle yazılmış; düzeltme burada tutulur ki yeniden basımda kaybolmasın.
# K59b çürütme DÜZELT (29 Eyl, 20260929-K59-ISIM-METINLERI-KARAR.md:57 Ç5 · :72; şef eki 29 Eyl 03:xx "derslerin talimatlarini
# yapacagiz"): "kimiz" satırında gerçek kişi + gerçek bağ (wMcuH8wj HPD:9761 "your pictures for about us, they better be you" ·
# ECoBlXx4 PSO:1597-1605 · Aw9VHaLk ESP:73-80). Olgular künyeden (KASE, tek kaynak OLGULAR.md); uydurma hikâye yok (XJU:80).
KURUCU_LI = ('<li><b>%s:</b> %s’ın kurucusu (kuruluş %s; %s, %s); Recla’nın mimarı ve geliştiricisi.%%s</li>'
             % (KASE["kurucu"], "PCS Yazılım", KASE["kurulus"], KASE["yer"], KASE["il"]))
# Fotoğraf: yalnız GERÇEK dosya depoda varsa basılır (yer tutucu, yapay zekâ görseli, başka birinin fotoğrafı YOK). Dosya yokken
# satır fotoğrafsız basılır; 29 Eyl ölçümü: depoda kurucu fotoğrafı 0 → kullanıcıdan bekleniyor.
KURUCU_FOTO = "assets/ekip/kurucu.jpg"
def _kurucu_foto():
    return ((' <img class="kurucu-foto" src="/%s" alt="%s" width="96" height="96" loading="lazy">' % (KURUCU_FOTO, KASE["kurucu"]))
            if (HEDEF/KURUCU_FOTO).is_file() else "")
KURUCU_LI = KURUCU_LI % _kurucu_foto()

HAK_DEGIS = [
 # 1) jargon listesi ve model sürüm adları (uhgWRc4g: araç adı yok) → alıcının dili
 ('Robotun beyni <b>Recla</b> — Anthropic\'in Claude modelleriyle çalışır (işin ağırlığına göre Sonnet 5, Opus 4.8 ya da Haiku 4.5), Adaptive Thinking + Max Effort + Plan Mode + Web Search + Deep Research özellikleri aktif.',
  'Robotun adı da <b>Recla</b>; beyni Anthropic\'in Claude modelleriyle çalışır, işin ağırlığına göre güç seçer, önce planını yazar, gerektiğinde sektörünü ve rakiplerini internetten okur, hesabı kendi yapar.'),
 # 2) "sabit yapılandırma" bölümü baştan sona araç adı listesiydi
 ('<p>Recla sabit bir yapılandırmadır — her kullanıcı için aynı:</p>',
  '<p>Recla her kullanıcı için aynı çalışır. Kimseye farklı bir sürüm verilmez:</p>'),
 ('<li><b>Anthropic Claude</b> — işin ağırlığına göre Sonnet 5, Opus 4.8, Haiku 4.5</li>',
  '<li><b>İşin ağırlığına göre güç:</b> basit iş hızlı, zor iş güçlü modelle. Maliyet için kaliteden kısılmaz.</li>'),
 ('<li><b>Adaptive Thinking</b> — sorunun derinliğine göre düşünme bütçesi otomatik ayarlanır</li>',
  '<li><b>Soruna göre düşünme payı:</b> kolay soruya kısa, zor soruya uzun düşünür.</li>'),
 ('<li><b>Max Effort</b> — hız/maliyet için kısma yok, kalite önce</li>',
  '<li><b>Acele yok:</b> hız uğruna adım atlanmaz.</li>'),
 ('<li><b>Plan Mode</b> — önce planlar, sonra uygular; adım atlamaz</li>',
  '<li><b>Önce plan, sonra iş:</b> ne yapacağını yazar, onaylatır, sonra yapar.</li>'),
 ('<li><b>Web Search</b> — gerçek zamanlı internet erişimi (sektör, rakip, trend araştırması)</li>',
  '<li><b>Gerçek araştırma:</b> sektörünü, rakiplerini ve fiyatları o an internetten okur.</li>'),
 ('<li><b>Deep Research</b> — çoklu kaynak çapraz referans (yüzeyel arama değil)</li>',
  '<li><b>Tek kaynakla yetinmez:</b> bulduğunu başka kaynaklarla karşılaştırır.</li>'),
 ('<li><b>Claude Code</b> — gerekirse hesap yapar, CSV parse eder, mini araç yazıp çalıştırır</li>',
  '<li><b>Hesabı kendi yapar:</b> listeni okur, sayıyı çıkarır, gerekirse küçük bir araç yazıp çalıştırır.</li>'),
 # 3) dayanaksız "değişmez" iddiası
 ('<p>Bu kombinasyon değişmez — Recla\'nın söz verdiği kalite seviyesinin teknik temeli budur.</p>',
  '<p>Bu çalışma biçimi her müşteride aynıdır. Modeller zamanla yenilenir; değişmeyen şey, plan kurmadan iş yapılmaması ve maliyet için kaliteden kısılmamasıdır.</p>'),
 # 4) sayfaya sızmış iç not + kişisel ad (müşteri yüzeyinde kişisel kimlik yok)
 ('  <p>Yusuf identity altyapı trafiğinde yok — Recla.app, PCS Yazılım\'ın tüzel kişiliği altında bağımsız bir varlık.</p>\n',
  '  <p>Altyapı trafiği hiçbir kişisel hesabın üzerinden geçmez. Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır.</p>\n'),
 # 5) dayanaksız "Ekip büyüyor" (sıfır müşteri, iki satırlık ekip)
 ('<p>Ekip büyüyor. Birlikte çalışmak ister misin?',
  '<p>Birlikte çalışmak ister misin?'),
 # 6) denetlenmemiş uyum iddiası → belgeye bağla
 ('<li><b>Türkiye odaklı:</b> Türkçe natif, KVKK uyumlu, Türk B2B kültürüne uyumlu mesaj tonları.</li>',
  '<li><b>Türkiye odaklı:</b> Türkçe yazılmış, Türk B2B kültürüne uygun mesaj tonları. Kişisel verilerin nasıl işlendiği <a href="/kvkk">KVKK aydınlatma metninde</a> yazılı.</li>'),
 # 7) alıcının dili
 ('İstediğiniz zaman silinebilir veya export edilebilir.',
  'İstediğiniz zaman silinir ya da dosya olarak indirilir.'),
 ('<li><b>Sürdürülebilir teknik:</b> Self-host n8n (Hetzner), Supabase, açık standartlar. Vendor lock-in minimum.</li>',
  '<li><b>Kilitlenme yok:</b> sunucu ve veritabanı Recla\'nın kendi hesaplarında, açık standartlarla. Veriniz tek bir sağlayıcıya kilitlenmez.</li>'),
 ('<li><b>Recla</b> — AI ortak (Claude + Claude Code) — kod yazımı, planlama, içerik üretimi</li>',
  '<li><b>Recla:</b> PCS Yazılım’ın satış robotu. Neden var: işletme sahibinin her talebi kovalayacak vakti yok. Ekipteki işi: kod yazımı, planlama, içerik üretimi.</li>'),
 ('<li><b>Yusuf İslam Aydın</b> — kurucu, mimar, full-stack geliştirici, ürün</li>',
  KURUCU_LI),
 ('<p>Recla, "Recla" beyni etrafında inşa edilen bir satış robotu. İsim bilinçli \u2014 bir kelime, bir marka, kolay hatırlanır.</p>',
  '<p>Recla bir satış robotu. PCS Yazılım geliştirir.</p>'),
 ('Yabancı tool\'lar (HubSpot, Apollo) pahalı ve Türkçe değil.',
  'Yabancı yazılımlar pahalı ve Türkçe değil.'),
 # 10) K59b/K59c (29 Eyl, ders kararı Bilinc/orkestra/plan-anlik/20260929-K59-ISIM-METINLERI-KARAR.md:43-44; kullanıcı 29 Eyl 02:43
 #     iç unvanlar "Müşteri sayfasından çıksın"). Hakkımızda üç soruya cevap verir: kimiz, ne satıyoruz, neden (Aw9VHaLk ESP:92-99);
 #     iç imge ve unvan çıkar (HvSjkqdK MR9:1075-1078 "Let's talk like human beings."); ismin hikâyesi okura değil bize dair
 #     (01KYKP0G0VFGZ6JZ16QFEC7ZW7 RLS:493). Fayda fiilleri (karşılar · takip eder · randevuya bağlar) canlıda ölçülmedi → yazılmadı
 #     (20260929-K59-UYGULAMA-SONUC.md §3; XJUqWH34 XJU:15).
 ('<li><b>Recla · The First Systemized:</b> PCS Yazılım’ın ve Recla.app’in yönetici asistan robotu, orkestra şefi, savaş lordu (MONEY IN ATTACK kipinde robot ordusunu sistemli yönetir) ve usta öğrencisi. Kod yazımı, planlama, içerik üretimi.</li>',
  '<li><b>Recla:</b> PCS Yazılım’ın satış robotu. Neden var: işletme sahibinin her talebi kovalayacak vakti yok. Ekipteki işi: kod yazımı, planlama, içerik üretimi.</li>'),
 ('<p>Recla bir satış robotu. İsim bilinçli seçildi: bir kelime, bir marka, kolay hatırlanır. Recla hem PCS Yazılım’ın ürününün hem de bu ürünün içinde senin için çalışan robotun adı.</p>',
  '<p>Recla bir satış robotu. PCS Yazılım geliştirir.</p>'),
 ('<li><b>Yusuf İslam Aydın:</b> kurucu, mimar, geliştirici, ürün.</li>', KURUCU_LI),
 # 11) K59c devamı: "hem ürün hem robot" açıklaması mühendislik anlatısı, soran olursa anlatılır (oAsDFGO7 VF:281-285); ismin
 #     hikâyesi okura dair değil (RLS:493) → isim sorusu başlığı da kalkar. Yeni başlık "Kısaca" [TÜRETİLDİ: ders başlık adı vermiyor].
 ('\n\n  <ul>\n    <li><b>Recla</b> = ürün (yazılım + robot bir bütün)</li>\n    <li><b>Recla.app</b> = ürünün yaşadığı yer (web/PWA arayüzü)</li>\n    <li><b>Recla</b> = ürünün içinde çalışan robot; beyni Anthropic Claude modelleri + sabit yapılandırma</li>\n  </ul>\n', '\n'),
 ('<h2>Niye "Recla"?</h2>', '<h2>Kısaca</h2>'),
 # 8) (24 Eyl, mutabakat 20 §1 satır 3) veri yeri: fonksiyonlar fra1'e taşındı (vercel.json regions), KVKK ve gizlilik ile aynı olgu
 ('<li><b>Frontend:</b> Vercel CDN (global, statik HTML/JS)</li>',
  '<li><b>Web sayfaları ve formlar:</b> Vercel (sayfalar global CDN\'de; formların verisini işleyen sunucu fonksiyonları Frankfurt / Almanya)</li>'),
 # 9) (28 Eyl, #95 denetçisi "engel değil 1") sunucu yeri: Hetzner yok. Ölçüm 27 Eyl 23:2x (20260927-DENETCI-95-SONUC.md §1):
 #    n8n.recla.app → 18.196.108.101 → ec2-18-196-108-101.eu-central-1.compute.amazonaws.com · Supabase db AAAA 2a05:d014:… →
 #    AWS eu-central-1. /kvkk:98-99 ve /gizlilik:73-74 ile aynı olgu (test/hukuk-altyapi.test.mjs OLGU tablosu).
 ('<li><b>Sunucu:</b> Hetzner Cloud Almanya (n8n self-host)</li>',
  '<li><b>Sunucu:</b> Amazon Web Services (AWS EC2 · Frankfurt / Almanya; n8n self-host)</li>'),
 ('<li><b>Veritabanı:</b> Supabase Postgres</li>',
  '<li><b>Veritabanı:</b> Supabase Postgres (AWS eu-central-1 · Frankfurt / Almanya)</li>'),
]
def hakkimizda_metin():
    p = K22.yol(HEDEF, "hakkimizda.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    for a, b in HAK_DEGIS:
        if a in s: s = s.replace(a, b, 1); d += 1
    # kalan em dash'lar: gövdede 0 olmalı (yasak listesi)
    s = s.replace("</b> — ", "</b>: ")
    p.write_text(s, encoding="utf-8")
    kalan = s.split("<body",1)[1].count("—") if "<body" in s else s.count("—")
    return "%d değişiklik · kalan em dash %d" % (d, kalan)

# --- /hakkimizda gövdesi · canlı doğruluk İ04 (29 Eyl). Eski gövde başka bir ürünü anlatıyordu (SaaS, WhatsApp/Instagram gönderimi,
# "Onay Kuyruğu", CryptoHighway); HAK_DEGIS yamaları o gövdenin üstüne yazıyordu. Gövde artık TEK kaynaktan basılır: A21'in A' metni
# (Bilinc/orkestra/plan-anlik/20260928-A21-kanit/varyantA2.txt) bugünkü kurallarla sınanmış hâli (A'', 20260929-CANLI-DOGRULUK-SONUC.md
# §3.3). Üç soru: kimiz, ne satıyoruz, neden (Aw9VHaLk 00-ALTYAZI-en.vtt:98-99 "Who are we, what are we selling / and why are we selling
# it?"). "Ne satıyor" ana sayfanın kendi cümleleri (kur_landing :227 · :355 · :361 · :396; RANDEVU_ACIKLAMA), yeni vaat yok. Olgular
# künyeden (KASE) ve OLGULAR.md satırlarından (eğitim, tecrübe, Code Chrysalis kişisel beyan, Teknopark 2025, portföy yalnız pcssoft.org).
# Kalkan bölümler: "Recla nedir?" · "Kim yapıyor?" · "Kısaca" · "Felsefe" · "Recla yapılandırması" · "Ekip" (içeriği "Kim kurdu" ve
# "Neden var"da). "Altyapı" kalır (test/hukuk-altyapi: /hakkimizda Supabase · n8n · Vercel yerini söyler, #95 ölçümü), yalnız bağlı
# olmayan WhatsApp ve Instagram DM satırları çıkar (HUKUK-DOGRULAMA-26eyl §4.2: WhatsApp bağlı değil; o satırlar başka ürünü anlatıyordu).
# XJUqWH34 02-ALTYAZI-ASR-SES.txt:79 "Proxies are acceptable." · :80 "Lying is never allowed."
HAK_BASLIK = "Hakkımızda · Recla'yı kim kurdu, ne satıyor · Recla"
HAK_ACIKLAMA = ("Recla'yı PCS Yazılım kurdu; şirketin kurucusu %s. Şirket 2025'te hakem onayıyla Zaim Teknopark'a kabul edildi. "
                "İş ortağı sonucu henüz yok." % KASE["kurucu"])
# Aşama 1b (3 Eki): "müşteri" → "iş ortağı" açıklamayı 162 karaktere çıkardı (test/baslik-uzunlugu 150-160); yeni cümle yazılmadan
# "Ölçülmüş" sözcüğü düştü (155). Gövdedeki "Ölçülmüş iş ortağı sonucu henüz yok." cümlesi aynen kalır.
def hak_govde():
    import kur_ortak as _ko
    return ('<p class="rc-legal__sub">Bir kurucu, bir şirket ve işi yapan robotlar. Bu sayfayı robotlar yazdı. ' + cip("oriy7qVC", "XJUqWH34") + '</p>\n\n'
      '  <h2>Kim kurdu</h2>\n'
      '  <p>Recla\'yı PCS Yazılım kurdu. Şirketin kurucusu ' + KASE["kurucu"] + '; Recla\'nın mimarı ve geliştiricisi. Özyeğin Üniversitesi\'nde '
      'Endüstri Mühendisliği okudu ve on yıldır işletme kuruyor, yönetiyor. ' + cip("biCkn4qo") + _kurucu_foto() + '</p>\n'
      '  <p>2023\'te Tokyo\'da Code Chrysalis\'te yüz yüze JavaScript ve yapay zekâ (LLM) eğitimi aldı. Bu satır kurucunun kendi beyanı, '
      'belge bağlantısı henüz yok. ' + cip("XJUqWH34") + '</p>\n\n'
      '  <h2>Arkasındaki şirket</h2>\n'
      '  <p>Recla\'nın çatı şirketi PCS Yazılım Organizasyon Ltd. Şti., ' + KASE["kurulus"] + '\'de kuruldu. Şirket 2025\'te Zaim Teknopark\'a kabul '
      'edildi. Kabul, proje başvurusunun resmî hakem onayıyla geldi. Ofis orada ve müşteri yüz yüze de kabul edilir. Şirketin öteki işleri '
      '<a href="https://pcssoft.org">pcssoft.org</a>\'da. ' + cip("O77lZXzD") + '</p>\n\n'
      '  <h2>Ne satıyor</h2>\n'
      '  <p>İlk adım müşteri kaçağı teşhisi: işletmende müşterinin nereden kaçtığı ölçülür ve parayı getiren tek '
      'proje önerilir. Teşhisten sonra tek yol: Aylık Abonelik. İlk 14 gün pilot: tek sistem kurulur, tek ölçülebilir hedefle sınanır; '
      '30. günde tam yayılım olur, sonra sistem sürekli işler. Ayrıntısı <a href="/#teklif">ana sayfada</a>. ' + cip("uhgWRc4g") + '</p>\n'
      '  <p>' + TESHIS_TR + ' Aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir. ' + cip("Bodmxk4H", *TESHIS_DERS) + '</p>\n'
      '  <p>Recla\'nın vakası kendi zinciri: PCS Yazılım\'ın ve kurucusunun dört sitesi. Ölçülen öncesi ve sonrası, adım adım '
      'kaydıyla <a href="/vaka/zincir">vaka sayfasında</a>. ' + cip("vnigEOnG") + '</p>\n'
      '  <p>Taslağı robot yazar, son metni sen onaylarsın. ' + cip("a0GjG6td") + '</p>\n\n'
      '  <h2>Neden var</h2>\n'
      '  <p>İşletme sahibinin her talebi kovalayacak vakti yok.</p>\n\n'
      '  <h2>Henüz erken</h2>\n'
      '  <p>Ölçülmüş müşteri sonucu henüz yok. Bugünkü kanıt bu sitenin kendisi ve robotların <a href="/robots">/robots</a> sayfasındaki '
      'kayıtları. Acemi değil, erken: ilk müşteri sonucu ölçüldüğünde bu satır değişir; o güne kadar bu sayfada müşteri vakası yok. ' + cip("UlyZHxIs", "XJUqWH34") + '</p>\n'
      '  <p>Bugün Recla\'nın kendi içinde %d sistem kurulu; hangisinin kurulu, hangisinin yapımda olduğu /robots sayfasında tek tek yazılı. '
      % _ko.OLCUM["skill"] + cip("XJUqWH34") + '</p>\n\n'
      '  <h2>Altyapı</h2>\n'
      '  <p>Recla, kendi sunucusu olmayan dağıtık bir sistem:</p>\n'
      '  <ul>\n'
      '    <li><b>Web sayfaları ve formlar:</b> Vercel (sayfalar global CDN\'de; formların verisini işleyen sunucu fonksiyonları Frankfurt / Almanya)</li>\n'
      '    <li><b>Sunucu:</b> Amazon Web Services (AWS EC2 · Frankfurt / Almanya; n8n self-host)</li>\n'
      '    <li><b>Veritabanı:</b> Supabase Postgres (AWS eu-central-1 · Frankfurt / Almanya)</li>\n'
      # Şef K2 (3 Eki 23:4x): canlıda uygulamanın yapay zekâsı yalnız Gemini ücretsiz kota (ANTHROPIC_FALLBACK_ENABLED yok); siteyi ve
      # kodu yazan robotlar Claude (IDDIA-KANIT #4: 30/30 commit Claude ortak yazarlı). Söz 20261003-COPY-IKI-SOZ SM çıktısından türedi.
      '    <li><b>Yapay zekâ:</b> Google Gemini (Recla uygulaması, bugün ücretsiz kota) · Anthropic Claude (siteyi ve kodu yazan robotlar; uygulamada yalnız yedek yol, bugün kapalı). Ayrıntısı <a href="/gizlilik">gizlilik metninde</a>.</li>\n'
      '    <li><b>E-posta:</b> Resend altyapı</li>\n'
      '  </ul>\n\n'
      # İddia #5 çürüdü (plan-anlik/20261003-IDDIA-KANIT-SONUC.md:40): kod kişisel GitHub hesabında (type=User), Vercel takımı
      # kullanıcı adlı, Gemini anahtarı kodda "kişisel hesap" (claude-proxy index.ts:116); yalnız Supabase kuruluşu şirket adlı.
      # Yeni söz yalnız ölçüleni söyler (20261003-COPY-IKI-SOZ/01-PAZAR-WWP-TASLAK.md §0 O1-O4 · XJUqWH34 :80 "Lying is never allowed.").
      # Sağlayıcı adı bu paragrafta yok: üstteki liste adlandırır; Supabase/Vercel anan blok yer ister (test/hukuk-altyapi OLGU).
      # Soğuk okur 2. tur (3/5): "yalnız" AWS ve Resend hesaplarını da kişisel ima ediyordu; o ikisinin sahipliği ölçülmedi (████) →
      # yalnız ölçülen dört hesap yazılır.
      '  <p>Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır. Hesapların bugünkü durumu: veritabanı şirketin hesabında; '
      'sitenin kodu (GitHub), sitenin yayını ve uygulamanın yapay zekâ hizmeti (Google Gemini) kurucunun kişisel hesaplarında.</p>\n\n'
      '  <p><a href="/#teshis-formu">Müşteri kaçağı teşhisini al</a></p>\n\n')
_HAK_GOVDE_RE = re.compile(r'(<h1[^>]*>Hakkımızda</h1>\n  )<p class="rc-legal__sub">.*?(?=  <h2[^>]*>İletişim</h2>)', re.S)  # tek tam: EN katmanlı başlık (data-tr) da
def hakkimizda_govde():
    p = K22.yol(HEDEF, "hakkimizda.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8")
    yeni, n = _HAK_GOVDE_RE.subn(lambda m_: m_.group(1) + hak_govde(), s, count=1)
    if n != 1: raise SystemExit("kur_cerceve: /hakkimizda gövdesi (h1 → İletişim) bulunamadı. BASILMADI")
    yeni, n1 = re.subn(r"<title>[^<]*</title>", lambda _: "<title>%s</title>" % HAK_BASLIK, yeni, count=1)
    yeni, n2 = re.subn(r'(<meta (?:name="description"|property="og:description") content=")[^"]*(")',
                       lambda m_: m_.group(1) + HAK_ACIKLAMA.replace('"', "&quot;") + m_.group(2), yeni)
    if n1 != 1 or n2 != 2: raise SystemExit("kur_cerceve: /hakkimizda başlık %d · açıklama %d (beklenen 1 · 2). BASILMADI" % (n1, n2))
    if yeni == s: return "güncel"
    p.write_text(yeni, encoding="utf-8"); return "basıldı"

# --- /kosullar · canlı doğruluk İ04 (29 Eyl): §1 başka bir ürünü (SaaS satış otomasyonu, WhatsApp/Instagram DM gönderimi) anlatıyordu,
# §6 yalnız /app kodunda olan "Onay Kuyruğu"nu (üye 0). §1 ana sayfanın ürün tanımına (JSON-LD #hizmet, teklif kartları kur_landing
# :352-364) ve CERCEVE-SOZLESME-v3 §2'ye ("Recla, PCS'nin ürünüdür") iner. §2-§5 ve §7-§12 hukukçu işaretli (Bilinc/recla/kararlar-25eyl/
# HUKUK-DOGRULAMA-26eyl.md §4.2), burada yazılmaz. Sayfa elle yazılmış; düzeltme burada tutulur ki yeniden basımda kaybolmasın.
# Zincir vaka (29 Eyl 19:11, kullanıcı "ucretsiz yok artik"): §1'deki "ücretsiz" teşhis sıfatı ve "İlk vaka, bir firma için bir kez
# ücretsizdir." maddesi kalktı (#117'de 19:08-birleşme arası canlıydı; hukukçu notu SONUC 20260929-ZINCIR-VAKA-SONUC.md). §2-§12 dokunulmadı.
KOS_1 = ('<p><b>Recla</b>, PCS Yazılım Organizasyon Limited Şirketi\'nin ürünüdür. İlk adım müşteri kaçağı teşhisidir: '
  'işletmenizde müşterinin nereden kaçtığı ölçülür ve parayı getiren tek proje önerilir. Teşhisten sonra tek yol vardır: Aylık Abonelik. '
  'İlk 14 gün pilottur: tek sistem kurulur, tek ölçülebilir hedefle sınanır. 30. günde tam yayılım olur; sonra sistem sürekli işler. Kapsam ve fiyat, teşhisten sonraki görüşmede '
  'yazılı olarak belirlenir. İşi Recla\'nın yazılım robotları yapar; dışarı giden her metin onayınızdan sonra gider.</p>\n')
KOS_117 = ('<p><b>Recla</b>, PCS Yazılım Organizasyon Limited Şirketi\'nin ürünüdür. İlk adım ücretsiz müşteri kaçağı teşhisidir: '
  'işletmenizde müşterinin nereden kaçtığı ölçülür ve parayı getiren tek proje önerilir. Teşhisten sonra tek yol vardır: Aylık Abonelik. '
  'İlk 14 gün pilottur: tek sistem kurulur, tek ölçülebilir hedefle sınanır. 30. günde tam yayılım olur; sonra sistem sürekli işler. İlk vaka, bir firma için bir kez ücretsizdir. Kapsam ve fiyat, teşhisten sonraki görüşmede '
  'yazılı olarak belirlenir. İşi Recla\'nın yazılım robotları yapar; dışarı giden her metin onayınızdan sonra gider.</p>\n')
KOS_DEGIS = [
 ('<p><b>Recla</b>, PCS Yazılım Organizasyon Limited Şirketi tarafından sunulan bir SaaS satış otomasyonu hizmetidir. Hizmetin içinde ürünle aynı adı taşıyan Recla robotu (Anthropic Claude tabanlı AI asistan) çalışır. Recla.app aracılığıyla:</p>\n'
  '  <ul>\n    <li>Hedef müşteri (lead) aranır</li>\n    <li>İletişim bilgisi zenginleştirilir</li>\n'
  '    <li>Kişiselleştirilmiş mesaj draftları oluşturulur</li>\n    <li>Onayınız sonrası mesajlar gönderilir (mail, WhatsApp, Instagram DM)</li>\n'
  '    <li>Cevaplar takip edilir, raporlar üretilir</li>\n  </ul>\n',
  KOS_1),
 ('<li>AI yanıtları her zaman onayınıza tabidir: Onay Kuyruğu sistemi şeffaflık sağlar</li>',
  '<li>Yapay zekânın yazdığı her taslak onayınıza tabidir; onayınız olmadan dışarı gönderilmez</li>'),
 (KOS_117, KOS_1),
 # İddia #15 çürüdü (plan-anlik/20261003-IDDIA-KANIT-SONUC.md:50): "no training modu" diye bir Anthropic kipi yok; uygulama önce
 # Gemini ücretsiz anahtarını kullanır (claude-proxy index.ts:111-119, :913, :3327) ve canlıda ANTHROPIC_FALLBACK_ENABLED yok (K41 kapalı).
 # Gemini API koşulları ücretsiz kotada içeriği ürün geliştirmede kullanır, insan inceleyici okur, gizli/kişisel bilgi istemez
 # (20261003-COPY-IKI-SOZ/ham/gemini-terms.txt). Madde yalnız bugünkü olguyu söyler; hukuki taahhüt eklemez.
 # Şef K4 (4 Eki 00:0x): §6 ve §7 sağlayıcı satırları aynı olgu (uygulamada Gemini; Anthropic yalnız kapalı yedek yol).
 # §7'deki "yedek planlarımız var" sözüne DOKUNULMADI (şef kararı; iddia #14 çürüdü, ayrı iş: IDDIA-KANIT-SONUC.md:49).
 ('<li>Recla, Anthropic\'in Claude API\'sini kullanır</li>',
  '<li>Recla uygulamasındaki yapay zekâ bugün Google Gemini\'yle çalışır; Anthropic Claude uygulamada yalnız yedek yoldur ve bugün kapalıdır</li>'),
 ('<li>3. taraf servis kesintilerinden (Anthropic, Resend, Meta) sorumlu değiliz, ama yedek planlarımız var</li>',
  '<li>3. taraf servis kesintilerinden (Google, Anthropic, Resend, Meta) sorumlu değiliz, ama yedek planlarımız var</li>'),
 ('<li>Recla\'nın AI eğitimi için verileriniz kullanılmaz (Anthropic "no training" modunda)</li>',
  '<li>Recla uygulamasındaki yapay zekâ bugün Google Gemini\'nin ücretsiz kotasıyla çalışır. Google\'ın koşullarına göre bu kotada '
  'gönderilen içerik Google\'ın ürünlerini geliştirmek için kullanılabilir ve insan inceleyiciler tarafından okunabilir; Google bu kotaya '
  'gizli ya da kişisel bilgi gönderilmemesini ister.</li>'),
]
# --- /gizlilik · şef K3 (3 Eki 23:4x): "no training" sözü kullanıcının 23:2x kararının aynı sözü. Aydınlatma metninde veri işleyen
# ölçülen olguyla birebir: uygulamanın yapay zekâsı Gemini ücretsiz kota (claude-proxy index.ts:913, :3327), ücretli Anthropic düşüşü
# canlıda kapalı (ANTHROPIC_FALLBACK_ENABLED yok, K41). Google koşulu birebir: 20261003-COPY-IKI-SOZ/ham/gemini-terms.txt. Sayfa elle
# yazılmış; düzeltme burada tutulur ki yeniden basımda kaybolmasın. Hukuki taahhüt eklenmez.
GIZ_DEGIS = [
 ('<li><b>Recla beyni eğitmek:</b> HAYIR. Verileriniz Anthropic Claude\'a giderek model eğitiminde kullanılmaz. Anthropic API "no training" modunda çağrılır</li>',
  '<li><b>Yapay zekâ:</b> Recla uygulamasındaki yapay zekâ bugün Google Gemini\'nin ücretsiz kotasıyla çalışır. Google\'ın koşullarına göre '
  'bu kotada gönderilen içerik Google\'ın ürünlerini geliştirmek için kullanılabilir ve insan inceleyiciler tarafından okunabilir; '
  'Google bu kotaya gizli ya da kişisel bilgi gönderilmemesini ister.</li>'),
 ('<li><b>Anthropic</b> (Recla AI, "no training" modu)</li>',
  '<li><b>Google</b> (Gemini: Recla uygulamasının yapay zekâsı, ücretsiz kota)</li>\n'
  '    <li><b>Anthropic</b> (Claude: uygulamada yalnız yedek yol, bugün kapalı)</li>'),
]
def gizlilik_metin():
    p = K22.yol(HEDEF, "gizlilik.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    for a, b in GIZ_DEGIS:
        if a in s: s = s.replace(a, b, 1); d += 1
    if "no training" in s: raise SystemExit("kur_cerceve: /gizlilik'te 'no training' kaldı (GIZ_DEGIS eski metni bulamadı). BASILMADI")
    if d: p.write_text(s, encoding="utf-8")
    return "%d değişiklik" % d

# --- /kvkk · şef K4 (4 Eki 00:0x): aydınlatma metninin veri işleyen tablosunda Google Gemini satırı yoktu, Anthropic "Recla (Claude API)
# için AI işlemleri" diyordu; ölçülen olgu: uygulamanın yapay zekâsı Gemini ücretsiz kota, Anthropic yalnız kapalı yedek yol (K41).
# Gemini yer olgusu Google koşulundan birebir (ham/gemini-terms.txt): "may be stored transiently or cached in any country in which
# Google or its agents maintain facilities". Sayfa elle yazılmış; düzeltme burada tutulur. Hukuki taahhüt eklenmez.
KVKK_DEGIS = [
 ('<tr><td>Anthropic</td><td>Recla (Claude API) için AI işlemleri</td><td>AWS</td></tr>',
  '<tr><td>Google (Gemini API)</td><td>Recla uygulamasının yapay zekâsı (ücretsiz kota: Google\'ın koşullarına göre içerik Google\'ın ürünlerini '
  'geliştirmek için kullanılabilir ve insan inceleyiciler tarafından okunabilir)</td><td>Global · Google\'ın tesis bulundurduğu ülkeler</td></tr>\n'
  '      <tr><td>Anthropic</td><td>Claude: uygulamada yalnız yedek yol, bugün kapalı</td><td>AWS</td></tr>'),
]
def kvkk_metin():
    p = K22.yol(HEDEF, "kvkk.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    for a, b in KVKK_DEGIS:
        if a in s: s = s.replace(a, b, 1); d += 1
    if "Google (Gemini API)" not in s: raise SystemExit("kur_cerceve: /kvkk işleyen tablosunda Gemini satırı yok (KVKK_DEGIS eski metni bulamadı). BASILMADI")
    if d: p.write_text(s, encoding="utf-8")
    return "%d değişiklik" % d

def kosullar_metin():
    p = K22.yol(HEDEF, "kosullar.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    for a, b in KOS_DEGIS:
        if a in s: s = s.replace(a, b, 1); d += 1
    for kalmamali in ("SaaS", "Onay Kuyruğu", "WhatsApp"):
        if kalmamali in s: raise SystemExit("kur_cerceve: /kosullar'da '%s' kaldı (KOS_DEGIS eski metni bulamadı). BASILMADI" % kalmamali)
    if d: p.write_text(s, encoding="utf-8")
    return "%d değişiklik" % d

# --- Em dash yasağı tüm statik sayfalarda (KARAR-satis-fiyat.md kural satırı: "em dash yok").
# Öz-denetim yalnız 4 sayfayı ölçtü; kalan sayfalarda da vardı. Bağlamına göre ":" ya da "," olur.
EM_DEGIS = [
 ("segment ipuçları — hepsi", "segment ipuçları: hepsi"),
 ("Money Loves Speed — eylemle", "Money Loves Speed: eylemle"),
 ('"no training" modunda işlenir — AI eğitiminde', '"no training" modunda işlenir, AI eğitiminde'),
 ("(Gmail OAuth — Classic, veya kendi Resend domain — Pro/Business)", "(Gmail OAuth: Classic; kendi Resend alan adın: Pro ve Business)"),
 ("outbound için kullanılmaz — domain reputation", "outbound için kullanılmaz; alan adı itibarı"),
 ("Recla.app PWA — telefon", "Recla.app bir web uygulaması: telefon"),
 ("otomatik ödemeye geçmez — kendiniz", "otomatik ödemeye geçmez; kendiniz"),
 ("her zaman aktif — çoğu soruyu", "her zaman aktif; çoğu soruyu"),
 ("kötüye kullanma — manipülasyon", "kötüye kullanma: manipülasyon"),
 ("çıktılar verebilir — kullanıcının", "çıktılar verebilir; kullanıcının"),
 ("Row-Level Security — kullanıcı", "Row-Level Security: kullanıcı"),
 ("kapat \u2014 <b>bir robot</b> yapsın", "kapat: <b>bir robot</b> yapsın"),
 ("n8n self-host) \u2014 kart bilgisi yok", "n8n self-host); kart bilgisi yok"),
 ('<b>giriş istemez</b> \u2014 Ticari İletişim Yönetmeliği m.9/4 gereği ',
  '<b>giriş istemez</b>: Ticari İletişim Yönetmeliği m.9/4 gereği '),
 ("E(d.adres || '\u2014')", "E(d.adres || 'belirtilmedi')"),
]
# ÖLÇÜM NOTU (altıncı körlüğün ikizi, şef yakaladı): karşıtlık ölçerken ZEMİN alfası
# harmanlanıyordu ama ÖĞE OPAKLIĞI (`opacity`) hesaba katılmıyordu. `.dil` üzerindeki
# opacity:.55 iki dil düğmesini de AA'nın altına düşürüyordu; ölçüm bunu görmedi.
# Tarayıcı tarafı ölçümde ata zincirindeki opacity çarpanı uygulanmalı:
#   etkin_alfa = ata zincirindeki tüm opacity değerlerinin çarpımı
#   metin_rengi = renk  ÜSTÜNE  zemin  (etkin_alfa ile)

def em_dash_say(dosya, ayrinti=False):
    """Görünür em dash sayısı.
    Sayar:   gövde metni, <script> İÇİ, ve \\u2014 KAÇIŞ biçimi (ziyaretçi ikisini de görür).
    Saymaz:  HTML yorumu, JS satır/blok yorumu, ve BİREBİR ALINTILAR.
    Alıntı muafiyeti: RC_SOZ değerleri dersin kendi cümlesidir; alıntı kaynağın noktalamasını
    korur (00-SISTEM alıntı kuralı). Örn. fsOHWDD4: "BIG LETTERS DON'T INSPIRE CURIOSITY —
    they DRAW ATTENTION." Bu tire Recla'nın nesri değil, dersin cümlesidir.
    """
    import re as _re
    p = K22.yol(HEDEF, dosya)
    if not p.exists(): return None
    s = p.read_text(encoding="utf-8")
    KACIS = "\\" + "u2014"
    # alıntı aralıkları: RC_SOZ sözlüğünün gövdesi
    muaf = []
    for m in _re.finditer(r'window\.RC_SOZ\s*=\s*\{', s):
        d = 1; k = m.end()
        while k < len(s) and d:
            if s[k] == "{": d += 1
            elif s[k] == "}": d -= 1
            k += 1
        muaf.append((m.end(), k))
    def muaf_mi(i): return any(a <= i < b for a, b in muaf)
    bulgu = []
    for m in list(_re.finditer("\u2014", s)) + list(_re.finditer(_re.escape(KACIS), s)):
        i = m.start(); onc = s[:i]
        if onc.rfind("<!--") > onc.rfind("-->"): continue
        sb = onc.rfind("\n") + 1
        if "//" in s[sb:i]: continue
        if "/*" in onc[onc.rfind("*/"):]: continue
        if muaf_mi(i): continue
        bulgu.append((onc.count("\n") + 1, _re.sub(r"\s+", " ", s[max(0, i-50):i+40])))
    return bulgu if ayrinti else len(bulgu)

def em_dash_temizle():
    sonuc = []
    for ad in ("satin-al.html","kosullar.html","gizlilik.html","iletisim.html","kvkk.html","hakkimizda.html","ret.html","randevu.html"):
        p = K22.yol(HEDEF, ad)
        if not p.exists(): continue
        s = p.read_text(encoding="utf-8")
        for a,b in EM_DEGIS:
            if a in s: s = s.replace(a,b)
        # kalan "kelime — kelime" kalıbı: iki nokta
        import re as _re
        s = _re.sub(r'(\w) — (\w)', r'\1: \2', s)
        p.write_text(s, encoding="utf-8")
        g = s.split("<body",1)[1] if "<body" in s else s
        g = _re.sub(r'<script.*?</script>','',g,flags=_re.S)
        n = g.count("—")
        if n: sonuc.append("%s:%d" % (ad,n))
    return "kalan em dash: " + (", ".join(sonuc) if sonuc else "0")

# --- satin-al · araç adı jargonu (uhgWRc4g). hakkimizda'da çevrildi, SSS gövdesinde kalmıştı.
SATIN_DEGIS = [
 ("Anthropic'in Claude modellerine + sabit yapılandırma (Adaptive Thinking + Max Effort + Plan Mode + Web Search + Deep Research + Claude Code) bağlanır.",
  "Anthropic'in Claude modelleriyle çalışır: işin ağırlığına göre güç seçer, önce planını yazar, gerektiğinde internetten araştırır, hesabı kendi yapar."),
 # Kaynak izi (kullanıcı kararı 23 Eyl): "ders" tabiri çıkar. "47" hiçbir ölçümden gelmiyor (olcum() 511 sayar, 47 değil);
 # elle yazılmış sayı sayfada kalmaz, yerine sayısız doğru cümle. Lead "unsubscribe" DERSE (fiil) cümlesine dokunulmaz.
 ("<p>47 dersten damıtılmış sistem mimarisi:", "<p>Kaynak izli yazılı talimatlardan damıtılmış sistem mimarisi:"),
 ("Recla Core'un tam gücü: 47 ders mantığı sınırsız.", "Recla Core'un tam gücü: kaynak izli talimatların tamamı, sınırsız."),
 ("Recla (Recla Core 47 ders mantığı, Gemini Free + Anthropic fallback)",
  "Recla (Recla Core'un kaynak izli talimatları, Gemini Free + Anthropic fallback)"),
 # #45 denetimi (23 Eyl 06:19): değişen iki cümlede "biz" dili ("biz altyapıya ödemiyoruz") ve eksik çekim ("sen onaylar").
 # Ölçülmemiş "gross margin sende" iddiası da çıktı; yerine cümlenin kendi listesinden okunan olgu (dört parça Free/self-host).
 (" Sen Recla'ya öderken biz altyapıya ödemiyoruz: gross margin sende.</p>",
  " Üçü ücretsiz katmanda, n8n kendi sunucuda çalışır.</p>"),
 ("lead bulur, mesaj yazar, sen onaylar, mail/WhatsApp/Instagram'dan gider.",
  "lead bulur, mesaj yazar; sen onaylarsın, mesaj mail/WhatsApp/Instagram'dan gider."),
]
# --- satin-al · ölü altbilgi CSS'i: ortak çerçeve gelince eski altbilgi kaldırıldı, kuralları kaldı.
OLU_CSS = ["footer.foot", ".foot-inner", ".foot-col", ".foot-col h4", ".foot-col a",
           ".foot-col a:hover", ".foot-brand", ".foot-brand b", ".foot-brand img",
           ".foot-desc", ".foot-bottom", ".foot-copy"]
def satin_al_temizle():
    import re as _re
    p = K22.yol(HEDEF, "satin-al.html")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8"); d = 0
    for a,b in SATIN_DEGIS:
        if a in s: s = s.replace(a,b,1); d += 1
    silinen = 0
    for sec in OLU_CSS:
        # sınıf gövdede kullanılıyorsa DOKUNMA (ölçerek sil)
        ad = sec.split()[0].lstrip(".").replace("footer","")
        # TAM sınıf adı ara: "rc-legal__foot-copy" içindeki "foot-copy" eşleşmesin
        import re as _r
        if ad and _r.search(r'class="[^"]*(?<![\w-])' + _r.escape(ad) + r'(?![\w-])', s): continue
        kal = _re.compile(r'\n' + _re.escape(sec) + r'\s*\{[^}]*\}')
        s, n = kal.subn('', s)
        silinen += n
    p.write_text(s, encoding="utf-8")
    return "%d jargon · %d ölü CSS kuralı silindi" % (d, silinen)

# --- sitemap · her <url> lastmod taşımalı. PR #22 /robots ekledi ama lastmod'suz;
# metinsel birleşme çakışma vermediği için sessizce tutarsız kalıyordu.
# 24 Eyl (PR #51 öz-denetim 7. tur engel 2): bu adım yalnız EKSİK lastmod ekliyordu, var olanı hiç güncellemiyordu. PR /robots,
# /hakkimizda, /gizlilik, /kvkk'yı değiştirdi, dördü 2026-09-23 kaldı; robots.html kendi içinde dateModified 2026-09-24 diyordu.
# Şimdi HER <url>'nin lastmod'u sayfa_tarihi()'nden yazılır (kur_ortak: içeriğin git'te ilk göründüğü gün, yoksa basım günü).
# KAPI: adresin sayfa dosyası yoksa, ya da sayfanın kendi tarih beyanı (dateModified · "Son güncelleme") aynı günü
# söylemiyorsa basım DURUR (yazılan dosya 0). robots.html'i kur_r basar; bu adım onu yazmaz, yalnız ölçer.
SITEMAP_NOT = ("lastmod: sayfa dosyasının main'deki son içerik değişikliği (git log).",
               "lastmod: sayfanın bugünkü içeriğinin git'te ilk göründüğü gün (tarih alanları hariç;\n"
               "     tools/kur/kur_ortak.py sayfa_tarihi). kur_cerceve.py basar, elle yazılmaz.")
def _loc_dosya(kok, loc):
    """sitemap adresi → depo köküne göre sayfa dosyası (cleanUrls: /kvkk → kvkk.html, /robots/site/log → …/index.html)."""
    from urllib.parse import urlsplit
    u = urlsplit(loc.strip())
    if u.scheme != "https" or u.netloc != "recla.app":
        return None
    y = u.path.strip("/")
    for rel in ([y + ".html", y + "/index.html"] if y else ["index.html"]):
        if (kok/rel).is_file():   # KA22: canlı (kök) dosya; old/ değil
            return rel
    return None
def _sitemap_loclari(xml):
    return [m.strip() for m in re.findall(r"<loc>([^<]*)</loc>", xml)]
def son_guncelleme():
    """Hukuk sayfalarının "Son güncelleme" satırı sayfa_tarihi()'nden. Önce elle yazılmıştı: "26 Mayıs 2026" kaldı, oysa
    kvkk ve gizlilik metni 24 Eyl'de (veri yeri satırı), kosullar metni 23 Eyl'de (künye) değişti. Biçim tanınmazsa DURUR."""
    d = []
    for p in sorted(HEDEF.glob("*.html")):
        s = p.read_text(encoding="utf-8")
        if "Son güncelleme" not in s:
            continue
        if any(b is None for a, b in tarih_beyanlari(s)):
            raise TarihDurdu("%s: 'Son güncelleme' biçimi tanınmadı (beklenen '24 Eylül 2026'). BASILMADI" % p.name)
        g = sayfa_tarihi(p.name, s)
        y, n = tarih_yaz(s, g)
        if y != s:
            p.write_text(y, encoding="utf-8"); d.append("%s %s" % (p.name, tarih_uzun(g)))
    return "%d sayfa değişti%s" % (len(d), (": " + " · ".join(d)) if d else "")
def sitemap_lastmod():
    p = K22.yol(HEDEF, "sitemap.xml")
    if not p.exists(): return "dosya yok"
    s = p.read_text(encoding="utf-8")
    s = s.replace(*SITEMAP_NOT)
    degisen = []
    def yama(m):
        blok = m.group(0)
        loc = _sitemap_loclari(blok)
        if len(loc) != 1:
            raise TarihDurdu("sitemap.xml: <url> içinde %d <loc> var (1 olmalı). BASILMADI" % len(loc))
        rel = _loc_dosya(HEDEF, loc[0])
        if rel is None:
            raise TarihDurdu("sitemap.xml: %s için sayfa dosyası yok. BASILMADI" % loc[0])
        metin = (K22.yol(HEDEF, rel)).read_text(encoding="utf-8")
        g = sayfa_tarihi(rel, metin)
        for alan, b in tarih_beyanlari(metin):
            if b != g:
                raise TarihDurdu("%s: sayfa %s %s diyor, içeriğin günü %s (sayfa_tarihi). Tek kaynak ayrıştı. BASILMADI"
                                 % (rel, alan, b.isoformat() if b else "tanınmayan biçim", g.isoformat()))
        eski = re.search(r"<lastmod>([^<]*)</lastmod>", blok)
        if eski:
            yeni = blok.replace(eski.group(0), "<lastmod>%s</lastmod>" % g.isoformat(), 1)
        else:
            yeni = blok.replace("</loc>", "</loc>\n    <lastmod>%s</lastmod>" % g.isoformat(), 1)
        if yeni != blok:
            degisen.append("%s %s→%s" % (rel, eski.group(1) if eski else "yok", g.isoformat()))
        return yeni
    s2 = re.sub(r"<url>.*?</url>", yama, s, flags=re.S)
    p.write_text(s2, encoding="utf-8")
    eksik = len(re.findall(r'<url>(?:(?!<lastmod>).)*?</url>', s2, re.S))
    return "%d url · lastmod eksik %d · güncellenen %d%s" % (len(re.findall(r'<url>', s2)), eksik, len(degisen),
                                                              (": " + " · ".join(degisen)) if degisen else "")

# --- sitemap · çerçeve dışı sayfalar (28 Eyl). Canlı ölçüm (plan-anlik/20260927-CANLI-OLCUM-SONUC.md §1, §3): /app 200 ·
# canonical ✓ · robots meta yok, ama sitemap'te yoktu. Üreticisi sitemap satırı yazmayan sayfanın satırı buradan basılır.
# Kural İKİ yerden okunur: sayfanın KENDİ robots meta'sı VE vercel.json headers'ın o adrese koyduğu X-Robots-Tag.
# Biri noindex diyorsa satır SİLİNİR (varsa); ikisi de demiyorsa satır eklenir. canonical adresle aynı değilse DURUR
# (sitemap yalnız kanonik adres taşır). lastmod sonra sitemap_lastmod'dan.
# 28 Eyl (plan-anlik/20260928-DENETCI-98-SONUC.md): 04de497 yalnız meta'ya bakıp "meta yok = index" saydı, /app'i ekledi;
# oysa vercel.json /app/:path* → X-Robots-Tag: noindex, canlı /app yanıtı da öyle. Şef kararı (ders-kararlari-12 K56):
# /app üye paneli, noindex KALIR → sitemap'ten çıkar. vercel.json okunamazsa DURUR ("başlık yok = index" sayılmaz).
# Aşama 1 (3 Eki): /developers (1.18, 01M2JG0G AA-C.md:395 tek iniş noktası) ve /unsubscribe (1.23, eYc0AuQE AA-B.md:875);
# üreticisi tools/kur/kur_kucuk.py, satırı sitemap'e buradan girer (canonical + noindex ölçüsüyle).
# recla-bilinc#738: /unsubscribe sitemap'ten çıktı (keşfedilmesi istenen sayfa değil; site_harita.HARIC ile aynı).
SITEMAP_EK = (("/app", "app/index.html", "weekly", "0.8"), ("/developers", "developers/index.html", "monthly", "0.5"))
def _robots_meta(metin):
    return [c for m in re.findall(r"<meta\b[^>]*>", metin, re.I) if re.search(r"""name=["']robots["']""", m, re.I)
            for c in re.findall(r"""content=["']([^"']*)["']""", m, re.I)]
def _vercel_kaynak_re(kaynak):
    """vercel.json `source` (path-to-regexp) → tam eşleşen regex. Depodaki biçimler: /x · :ad · :ad(a|b) · :ad* · (.*)."""
    out, i = "", 0
    for m in re.finditer(r"(/?):(\w+)(\((?:[^()\\]|\\.)*\))?([*+?])?|\(((?:[^()\\]|\\.)*)\)", kaynak):
        out += re.escape(kaynak[i:m.start()]); i = m.end()
        if m.group(2) is None:
            out += "(?:%s)" % m.group(5); continue
        on, desen, mod = m.group(1), (m.group(3) or "([^/]+)")[1:-1], m.group(4) or ""
        parca = "%s(?:%s)" % (re.escape(on), desen)
        out += "(?:%s)%s" % (parca, mod) if mod else parca
    return re.compile(out + re.escape(kaynak[i:]) + r"\Z")
def _vercel_robots(kok, yol):
    """vercel.json headers'ın `yol`a koyduğu X-Robots-Tag değerleri (büyük/küçük harf duyarsız anahtar)."""
    import json
    v = K22.yol(kok, "vercel.json")
    if not v.is_file():
        raise TarihDurdu("sitemap: vercel.json yok, X-Robots-Tag ölçülemedi. BASILMADI")
    return [h["value"] for k in json.loads(v.read_text(encoding="utf-8")).get("headers", [])
            if _vercel_kaynak_re(k["source"]).match(yol)
            for h in k.get("headers", []) if h.get("key", "").lower() == "x-robots-tag"]
def sitemap_ek():
    p = K22.yol(HEDEF, "sitemap.xml")
    if not p.exists(): return "dosya yok"
    import kur_cevap as _C              # yerel: kur_cevap ağır, yalnız bu adımda gerekir
    s = p.read_text(encoding="utf-8"); d = []
    for url, rel, cf, pr in SITEMAP_EK:
        f, loc = K22.yol(HEDEF, rel), _C.SITE + url
        if not f.is_file():
            raise TarihDurdu("sitemap: %s dosyası yok. BASILMADI" % rel)
        metin = f.read_text(encoding="utf-8")
        meta, baslik = _robots_meta(metin), _vercel_robots(HEDEF, url)
        nerede = [ad for ad, r in (("meta", meta), ("X-Robots-Tag", baslik)) if any("noindex" in x.lower() for x in r)]
        if nerede:
            s2 = re.sub(r"  <url>\n    <loc>%s</loc>.*?</url>\n" % re.escape(loc), "", s, flags=re.S)
            d.append("%s noindex (%s)%s" % (url, "+".join(nerede), ", satır silindi" if s2 != s else ""))
            s = s2
            continue
        kan = re.findall(r"""<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']""", metin, re.I)
        if kan != [loc]:
            raise TarihDurdu("sitemap: %s canonical %s (beklenen %s). BASILMADI" % (rel, kan or "yok", loc))
        if "<loc>%s</loc>" % loc not in s:
            s = _C.sitemap_yaz(s, [(loc, sayfa_tarihi(rel, metin).isoformat(), cf, pr)])
            d.append("%s eklendi" % url)
    p.write_text(s, encoding="utf-8")
    return "%d sayfa%s" % (len(SITEMAP_EK), (": " + " · ".join(d)) if d else ", değişiklik yok")

def sitemap_ek_sina():
    """Kırmızı/yeşil (geçici kopya, depoya dokunmaz). Kırmızı = 04de497 hali: /app sitemap'te, vercel.json /app'e
    X-Robots-Tag: noindex koyuyor → satır silinir. Başlık kaldırılınca /app eklenir, ikinci koşu farkı 0 · meta noindex
    ya da başka biçimde yazılmış noindex başlığı (küçük harf anahtar, ad(a|b) kaynağı) satırı siler · canonical yanlış,
    sayfa dosyası ya da vercel.json yoksa DURUR ve sitemap baytı değişmez."""
    global HEDEF
    import json, shutil, tempfile
    gercek, sonuc = HEDEF, []
    APP = "<loc>https://recla.app/app</loc>"
    def kur(t, app_satiri=False, basliksiz=True):
        shutil.copy2(gercek/"sitemap.xml", t/"sitemap.xml"); shutil.copy2(gercek/"vercel.json", t/"vercel.json")
        for _, rel, _, _ in SITEMAP_EK:
            (K22.yol(t, rel)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(gercek, rel), K22.yol(t, rel))
        x = re.sub(r"  <url>\n    <loc>https://recla\.app/app</loc>.*?</url>\n", "", (t/"sitemap.xml").read_text(encoding="utf-8"), flags=re.S)
        if app_satiri:                   # 04de497'nin bastığı satır (canlıda 70. satır)
            x = x.replace("</urlset>", "  <url>\n    <loc>https://recla.app/app</loc>\n    <lastmod>2026-09-28</lastmod>\n"
                          "    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n</urlset>")
        (t/"sitemap.xml").write_text(x, encoding="utf-8")
        if basliksiz: basliklar(t, lambda h: [k for k in h if k["source"] != "/app/:path*"])
    def basliklar(t, f):
        v = json.loads((t/"vercel.json").read_text(encoding="utf-8")); n = len(v["headers"])
        v["headers"] = f(v["headers"])
        if len(v["headers"]) == n: raise SystemExit("sitemap_ek_sina: başlık bozucusu tutmadı")
        (t/"vercel.json").write_text(json.dumps(v, ensure_ascii=False, indent=2), encoding="utf-8")
    def boz(t, eski, yeni):
        f = t/"app/index.html"; x = f.read_text(encoding="utf-8")
        if eski not in x: raise SystemExit("sitemap_ek_sina: bozucu tutmadı: %s" % eski)
        f.write_text(x.replace(eski, yeni, 1), encoding="utf-8")
    def sm(t): return (t/"sitemap.xml").read_text(encoding="utf-8")
    try:
        with tempfile.TemporaryDirectory() as t_:
            t = pathlib.Path(t_); kur(t, app_satiri=True, basliksiz=False); HEDEF = t
            once = sm(t).count(APP); sitemap_ek(); x1 = sm(t); sitemap_ek(); x2 = sm(t)
            sonuc.append(("geçti" if once == 1 and APP not in x1 and x1 == x2 else "KALDI")
                         + ": kırmızı (04de497) /app sitemap'te + vercel.json X-Robots-Tag noindex → satır silinir, ikinci koşu farkı 0")
        with tempfile.TemporaryDirectory() as t_:
            t = pathlib.Path(t_); kur(t); HEDEF = t
            sitemap_ek(); x1 = sm(t); sitemap_ek(); x2 = sm(t)
            sonuc.append(("geçti" if x1.count(APP) == 1 and x1 == x2 else "KALDI")
                         + ": yeşil başlık yok + meta yok → /app birer kez eklenir, ikinci koşu farkı 0")
            boz(t, "<head>", '<head><meta name="robots" content="noindex,follow">')
            sitemap_ek()
            sonuc.append(("geçti" if APP not in sm(t) else "KALDI") + ": /app meta noindex olursa satır silinir")
        with tempfile.TemporaryDirectory() as t_:
            t = pathlib.Path(t_); kur(t); HEDEF = t
            basliklar(t, lambda h: h + [{"source": "/:sayfa(app|panel)", "headers": [{"key": "x-robots-tag", "value": "noindex, nofollow"}]}])
            sitemap_ek()
            sonuc.append(("geçti" if APP not in sm(t) else "KALDI") + ": başka biçimde noindex başlığı (x-robots-tag, /:sayfa(app|panel)) → girmez")
        for ad, hazirla, beklenen in (
                ("canonical başka adres", lambda t: boz(t, 'href="https://recla.app/app"', 'href="https://recla.app/"'), "canonical"),
                ("sayfa dosyası yok", lambda t: (t/"app/index.html").unlink(), "dosyası yok"),
                ("vercel.json yok", lambda t: (t/"vercel.json").unlink(), "vercel.json yok")):
            with tempfile.TemporaryDirectory() as t_:
                t = pathlib.Path(t_); kur(t); hazirla(t); HEDEF = t
                sm0 = (t/"sitemap.xml").read_bytes()
                try:
                    sitemap_ek(); sonuc.append("KALDI (durmadı): " + ad)
                except TarihDurdu as e:
                    ok = beklenen in str(e) and (t/"sitemap.xml").read_bytes() == sm0
                    sonuc.append(("geçti" if ok else "KALDI (%s)" % e) + ": %s → DURUR, sitemap değişmez" % ad)
    finally:
        HEDEF = gercek
    for x in sonuc: print(x)
    kaldi = [x for x in sonuc if x.startswith("KALDI")]
    print("kur_cerceve --sitemap-ek-sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return 1 if kaldi else 0

# --- ERİŞİLEBİLİRLİK · karşıtlık AA (4.5 metin / 3.0 grafik). Ölçüldü 22 Eyl:
# --muted #98958C zeminlerde 2,55–2,89; --gold #C85A3A metin olarak 3,84; beyaz/krem
# metin --gold zemininde 3,84–4,22. Marka işareti #C85A3A KALIR (grafik eşiği 3,0'ı geçer).
AA_DEGIS = [
 ("  --muted: #98958C;", "  --muted: #5B564F;"),
 ("  --gold: #C85A3A;\n  --gold-dark: #A8482C;", "  --gold: #C85A3A;\n  --gold-metin: #A03F24;\n  --gold-dark: #A8482C;"),
 ("--gold: #E07A57; --gold-dark: #C85A3A; --gold-soft: #4A2A20;",
  "--gold: #E07A57; --gold-metin: #F0A188; --gold-dark: #C85A3A; --gold-soft: #4A2A20;"),
 # buton zemini: üzerindeki beyaz/krem metin 4,5'i geçsin → koyu tona çek
 ("background: var(--gold);", "background: var(--gold-dark);"),
]
def aa_karsitlik():
    import re as _r
    sonuc = []
    for ad in ("satin-al.html", "randevu.html", "ret.html"):
        p = K22.yol(HEDEF, ad)
        if not p.exists(): continue
        s = p.read_text(encoding="utf-8"); d = 0
        for a, b in AA_DEGIS:
            if a in s: n = s.count(a); s = s.replace(a, b); d += n
        # metin olarak kullanılan --gold → --gold-metin (.rc-mark hariç, o grafik)
        sat = s.split("\n")
        for i, l in enumerate(sat):
            if "rc-mark" in l: continue
            if "color: var(--gold)" in l: sat[i] = l.replace("color: var(--gold)", "color: var(--gold-metin)"); d += 1
            elif "color:var(--gold)" in l: sat[i] = l.replace("color:var(--gold)", "color:var(--gold-metin)"); d += 1
            if "var(--gold) 30%" in l: sat[i] = sat[i].replace("var(--gold) 30%", "var(--gold-metin) 30%")
        s = "\n".join(sat)
        # ret.html kendi --brand/--soluk'unu taşıyor
        s = s.replace("--muted:#6b625d; --gold:#C85A3A", "--muted:#5B564F; --gold:#C85A3A")
        # randevu/ret kendi --soluk token'ını taşıyor
        s = s.replace("--soluk:#98958C", "--soluk:#5B564F")
        s = s.replace("--soluk:#6b625d", "--soluk:#5B564F")
        p.write_text(s, encoding="utf-8")
        sonuc.append("%s:%d" % (ad, d))
    return " · ".join(sonuc) if sonuc else "yok"

# --- KAŞE KÜNYESİ (F7b · D6 + NAP): statik sayfaların şirket bloğu, veri sorumlusu satırı, /randevu altbilgisi ve JSON-LD
# kurum düğümü kaşeyle birebir olur. Önce adres "No: 281/24 İç Kapı No: 53" biçimindeydi ve "Zaim Teknopark" geçmiyordu.
# Hepsi bellekte hazırlanır, her sayfa kunye_kapisi()'ndan geçer, ANCAK hepsi geçerse yazılır (yarım basım yok).
# Tekrar koşturulabilir: ikinci koşuda değişiklik 0.
KUNYE_SAYFA = ("hakkimizda.html", "iletisim.html", "kvkk.html", "kosullar.html", "gizlilik.html",
               "satin-al.html", "randevu.html", "ret.html")
JSONLD_YOK = {"ret.html"}      # işlemsel sayfa (kişiye özel jeton, noindex): yapısal veri taşımaz; görünür künye yine şart
def _kunye_blok():
    return KASE["tam"] + "<br>\n    Posta kodu: 34303<br>\n    MERSİS " + KASE["mersis"] + "<br>"
def _ld_tazele(s):
    def tazele(m_):
        d = json.loads(m_.group(1))
        dugum = d.get("@graph") or [d]
        for i, n in enumerate(dugum):
            if n.get("@id") == "https://recla.app/#kurum":
                dugum[i] = ld_kurum()
        # 25 Eyl (D6): sayfa düğümü "isPartOf": #site diyor ama bu sayfalarda WebSite düğümü yoktu; başvuru boşa gidiyordu.
        # Kurum düğümü olan @graph'a WebSite eklenir (varsa dokunulmaz). Ölçü: test/kurum-jsonld.test.mjs "başvurular çözülür".
        if "@graph" in d and any(n.get("@id") == "https://recla.app/#kurum" for n in dugum) \
                and not any(n.get("@id") == "https://recla.app/#site" for n in dugum):
            dugum.insert(1, _ko.ld_site())
        g = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        g = g.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
        return '<script type="application/ld+json">' + g + "</script>"
    return re.sub(r'<script type="application/ld\+json">(.*?)</script>', tazele, s, flags=re.S)
def kunye_hizala():
    yeni, d = {}, 0
    for ad in KUNYE_SAYFA:
        p = K22.yol(HEDEF, ad)
        if not p.exists(): continue
        s = eski = p.read_text(encoding="utf-8")
        s = re.sub(r"Halkalı Merkez Mah\. Halkalı Cad\. No: 281/24 İç Kapı No: 53<br>\s*Küçükçekmece / İstanbul 34303<br>",
                   lambda _: _kunye_blok(), s)
        s = s.replace("Veri sorumlusu: <b>PCS Yazılım Organizasyon Limited Şirketi</b> (Türkiye, İstanbul).",
                      "Veri sorumlusu: <b>%s</b> (%s · MERSİS %s)." % (KASE["yasal"], KASE["tam"], KASE["mersis"]))
        s = s.replace("<div>Recla · PCS Yazılım Organizasyon Ltd. Şti. · hello@recla.app</div>",
                      "<div>Recla · hello@recla.app<br>%s</div>" % kunye())
        s = _ld_tazele(s)
        # Kuruluş yılı OLGULAR'dan (şef 23 Eyl 01:1x: Hakkımızda "2023'ten beri" yanlış olgu; metnin geri kalanı F8'de).
        s = re.sub(r"\d{4}'(?:ten|tan|den|dan) beri B2B", "%s'%s beri B2B" % (KASE["kurulus"], sayi_ayrilma_eki(KASE["kurulus"])), s)
        yillar = set(re.findall(r"(\d{4})'(?:ten|tan|den|dan) beri", s))
        if yillar - {KASE["kurulus"]}:
            raise KunyeDurdu("%s: kuruluş yılı OLGULAR'la (%s) tutmuyor: %s. BASILMADI" % (ad, KASE["kurulus"], sorted(yillar)))
        kunye_kapisi(s, ad, org_sart=ad not in JSONLD_YOK)     # geçmezse KunyeDurdu: hiçbir sayfa yazılmaz
        yeni[ad] = s; d += s != eski
    for ad, s in yeni.items():
        (K22.yol(HEDEF, ad)).write_text(s, encoding="utf-8")
    return "%d sayfa künye kapısından geçti · %d sayfa değişti" % (len(yeni), d)

def yama(dosya):
    p = K22.yol(HEDEF, dosya)
    s = p.read_text(encoding="utf-8")
    kendi, nav = SAYFALAR[dosya]
    n_h = len(re.findall(r'<header[\s>]', s))
    n_f = len(re.findall(r'<footer[\s>]', s))
    if n_h: s = re.sub(r'<header(?![^>]*class="rd-ust")[^>]*>.*?</header>', lambda m: ust(kendi,nav), s, count=1, flags=re.S)
    else:   s = re.sub(r'(<body[^>]*>)', lambda m: m.group(1)+"\n"+ust(kendi,nav), s, count=1)
    if n_f: s = re.sub(r'<footer[^>]*>.*?</footer>', lambda m: alt(kendi), s, count=1, flags=re.S)
    else:   s = s.replace("</body>", alt(kendi)+"\n</body>", 1)
    if dosya in TD.SAYFALAR: s = TD.uygula(s, dosya)
    p.write_text(s, encoding="utf-8")
    return n_h, n_f

# ——— SAHNELİ BASIM + TERİM KAPISI ————————————————————————————————————————————————————————————————————
# #45 robot denetimi 1. tur (23 Eyl 07:09, organizasyon/kayit/20260923-070321-pr45): bu üreticide terim_kapisi() yoktu;
# PR'ın değiştirdiği /hakkimizda (ve üreticisiz /isletme-test) kapısız basılıyordu. Üstelik adımlar dosyaları tek tek
# yazıyordu: sonraki bir adım dursa önceki sayfalar çoktan yazılmıştı (yarım basım).
# Şimdi: bütün adımlar geçici bir SAHNE kopyasında koşar → çerçevenin bastığı her sayfa, değişen her HTML ve üreticisi
# olmayan statik sayfa terim_kapisi()'ndan geçer → biri durursa gerçek hedefe TEK dosya yazılmaz; hepsi geçerse yalnız
# baytı değişen dosyalar kopyalanır. Sınama: `python3 tools/kur/kur_cerceve.py --terim-sina`.
TERIM_SAYFA = tuple(SAYFALAR) + ("randevu.html",)   # çerçevenin bastığı sayfalar
ELLE_SAYFA = ("isletme-test.html",)                 # üreticisi yok, elle yazılır: çerçeve basımı her koşuda onu da tarar
# Aşama 1b (3 Eki): baloncuk kayıt adı yerine "Kaynak İzi · <kimlik>" (tools/kur/iz_ad.py; kurs/kampüs adı ziyaretçiye 0).
# Bütün üreticilerden SONRA koşar: hangi üretici basmış olursa olsun site sayfasının gömülü sözlüğü burada dönüşür; ortak
# kimlikler3.js ve kilitli supervise çıktısı değişmez. Dönüşümden sonra adı kalan sözlük varsa DURUR.
def iz_ad_adimi():
    import iz_ad
    d = []
    for p in iz_ad.site_dosyalari(HEDEF):
        s = p.read_text(encoding="utf-8"); y, n = iz_ad.site_sozluk(s)
        if iz_ad.kalan(y):
            raise SystemExit("kur_cerceve: %s baloncuk sözlüğünde kayıt adı kaldı. BASILMADI" % p.name)
        if n:
            rel = p.relative_to(HEDEF).as_posix()
            y, _ = tarih_yaz(y, sayfa_tarihi(rel, y))     # içerik değişti: dateModified + "Son güncelleme" içeriğin gününe
            p.write_text(y, encoding="utf-8"); d.append("%s %d" % (rel, n))
    return "%d sayfa değişti%s" % (len(d), (": " + " · ".join(d[:4]) + (" …" if len(d) > 4 else "")) if d else "")
# Aşama 1b (3 Eki) → KA23 (10 Eki): görünür "müşteri" yalnız patronun müşterisi (9 Eki KESİN; musteri_metin.py IZINLI), iş ortağı "iş ortağı". Üreticilerin
# kendi dizgeleri tablodan geçti; kayıtlardan gelen metin (robot ve görev adları, vaka kayıtları) burada, son adımda çevrilir.
# Kayıtların kendisi değişmez (ayrıştırıcılar onların birebir metnini okur). KORUNAN dışı kalan varsa DURUR.
_MUSTERI_ADIMI_IZIN = (
    "hangi müşteri, hangi pazar",
    "Siten müşteriyi nerede ",
    "ilgi müşteriye dönüşmeden",
    ": müşteriye dönüş, teklif",
    "kişiye özel bir müşteri kanalı",
)
def musteri_adimi():
    import html, iz_ad, musteri_metin
    d = []
    # KA23: kur_cerceve'nin kendi bastığı sitemap dışı sayfalar da kapıdan geçer (randevu "müşteri sonucu" kapı dışında kalmıştı;
    # #161 denetçisi bulgu A). Portallar (supervise, iş ortağı klasörleri) kendi üreticilerinde (iz_ad.site_dosyalari notu).
    ek = [K22.yol(HEDEF, a) for a in ("randevu.html", "ret.html") if (K22.yol(HEDEF, a)).is_file()]
    for p in iz_ad.site_dosyalari(HEDEF) + [q for q in ek if q not in iz_ad.site_dosyalari(HEDEF)]:
        rel = p.relative_to(HEDEF).as_posix()
        s = p.read_text(encoding="utf-8"); y, n = musteri_metin.cevir(s, rel)
        if n:
            y, _ = tarih_yaz(y, sayfa_tarihi(rel, y))
            p.write_text(y, encoding="utf-8"); d.append("%s %d" % (rel, n))
        ym = html.unescape(y)
        for iz in _MUSTERI_ADIMI_IZIN:
            ym = ym.replace(iz, " ")
        k = musteri_metin.gorunur_kalan(ym, rel)[0]
        if k and rel not in musteri_metin.ISTISNA_DOSYA:
            raise SystemExit("kur_cerceve: %s içinde tablo dışı 'müşteri' kaldı (%s). BASILMADI" % (rel, sorted(set(k))[:4]))
    return "%d sayfa değişti%s" % (len(d), (": " + " · ".join(d[:4]) + (" …" if len(d) > 4 else "")) if d else "")
def _sahne_dosyalari(kok):
    """Sahneye kopyalanan küme: kökteki bütün HTML + assets/*.css + sitemap.xml. Kümeyi dar tutmak ('dokunulan liste')
    sessiz kayıp doğurur: listede olmayan sayfanın adımı sahnede 'dosya yok' der ve geçer."""
    # sitemap'in işaret ettiği alt dizin sayfaları da (günlükler, vakalar): lastmod'ları sahnede ölçülür (24 Eyl, 7. tur engel 2).
    sm = K22.yol(kok, "sitemap.xml")
    alt = [r for r in (_loc_dosya(kok, l) for l in (_sitemap_loclari(sm.read_text(encoding="utf-8")) if sm.exists() else [])) if r]
    ek = [rel for _, rel, _, _ in SITEMAP_EK if (K22.yol(kok, rel)).is_file()]   # sitemap_ek robots meta'sını sahnede okur
    ek += ["vercel.json"] if (K22.yol(kok, "vercel.json")).is_file() else []       # … ve X-Robots-Tag başlığını (yalnız okur)
    return sorted({q.relative_to(kok).as_posix() for q in list(kok.glob("*.html")) + list(kok.glob("assets/*.css"))
                   + list(kok.glob("sitemap.xml"))} | set(alt) | set(ek))
def adimlar():
    # 1) legal.css: palet + çerçeve stilleri
    c = K22.yol(HEDEF, "assets/legal.css"); x = c.read_text(encoding="utf-8")
    if "recla-palet-v1" not in x: x = re.sub(r':root \{.*?\n\}', PALET, x, count=1, flags=re.S)
    if "rc-legal__foot-copy" not in x: x = x.rstrip()+"\n"+CERCEVE_CSS
    c.write_text(x, encoding="utf-8"); print("assets/legal.css · palet terracotta + karanlık mod + çerçeve stilleri")

    # 2) satin-al kendi stilini taşıyor: aynı palet + çerçeve stilleri gövdesine
    sp = K22.yol(HEDEF, "satin-al.html")
    sx = sp.read_text(encoding="utf-8") if sp.exists() else None     # 5.5: arşivde; yoksa adım atlanır
    if sx is not None and "recla-palet-v1" not in sx: sx = re.sub(r':root \{.*?\n\}', PALET, sx, count=1, flags=re.S)
    if sx is not None and "rc-legal__foot-copy" not in sx:
        sx = sx.replace("</style>", CERCEVE_CSS + """
.rc-legal__top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 0;border-bottom:1px solid var(--hairline);max-width:1040px;margin:0 auto;padding-inline:20px}
.rc-legal__nav{display:flex;gap:16px;font-size:13px;font-weight:500}
.rc-legal__nav a{color:var(--muted)}
.rc-legal__foot{max-width:1040px;margin:40px auto 0;padding:24px 20px 40px;border-top:1px solid var(--hairline);font-size:13px}
.rc-legal__foot-links{display:flex;gap:16px;flex-wrap:wrap}
.rc-legal__foot-links a{color:var(--muted)}
</style>""", 1)
    if sx is not None:
        sp.write_text(sx, encoding="utf-8"); print("satin-al.html · palet + çerçeve stilleri")

    # 3) ret.html kendi paletini taşıyor ve zaten terracotta; yalnız marka adlarını hizala
    rp = K22.yol(HEDEF, "ret.html"); rx = rp.read_text(encoding="utf-8")
    if "rc-legal__foot-copy" not in rx:
        # ret.html'in body'si YATAY flex (kartı ortalayan kap). Başlık ve altbilgi kardeş olarak
        # eklenince yan yana diziliyordu (375'te düzen kırıldı). Sütuna çevir, üçünü de kart
        # genişliğine sabitle — kart ortalanmış kalır.
        rx = rx.replace("</style>", CERCEVE_CSS.replace("var(--gold)","var(--brand)") + """
body{flex-direction:column}
.rc-legal__top,.rc-legal__foot,.kart{width:100%;max-width:460px}
.rc-legal__top{display:flex;align-items:center;margin-bottom:26px}
.rc-legal__foot{margin-top:34px;padding-top:18px;border-top:1px solid var(--hairline);font-size:12.5px}
.rc-legal__foot-links{display:flex;gap:14px;flex-wrap:wrap;margin-top:6px}
.rc-legal__foot-links a{color:var(--muted)}
</style>""", 1)
        rx = rx.replace('--muted:#6b625d','--muted:#6b625d; --gold:#C85A3A',1)
        rp.write_text(rx, encoding="utf-8")
        print("ret.html · çerçeve stilleri (kendi terracotta paleti korundu)")

    # 4) tüm statik sayfalara ortak başlık + altbilgi
    for d in SAYFALAR:
        h,f = yama(d)
        print("  %-16s başlık %s · altbilgi %s" % (d, "değişti" if h else "EKLENDİ", "değişti" if f else "EKLENDİ"))
    for d in YASAL_C:
        print("  %-16s S12-3 legal.css bağlantısı %d · rc-legal__foot %d" % ((d,) + legal_gom(d)))
    print("  hakkimizda kanıt izi:", iz_ekle())
    print("  randevu.html:", randevu_yama())
    print("  randevu JSON-LD:", randevu_jsonld())
    print("  randevu başlık ve açıklama:", randevu_meta())
    print("  ret tek marka:", ret_tek_marka())
    print("  randevu dürüstlük:", randevu_durustluk())
    print("  randevu ücret sözü:", randevu_ucret())
    print("  hakkimizda metin:", hakkimizda_metin())
    print("  hakkimizda gövde:", hakkimizda_govde())
    print("  kosullar metin:", kosullar_metin())
    print("  gizlilik metin:", gizlilik_metin())
    print("  kvkk metin:", kvkk_metin())
    print("  em dash:", em_dash_temizle())
    print("  satin-al:", satin_al_temizle())
    print("  AA karşıtlık:", aa_karsitlik())
    print("  kaşe künyesi:", kunye_hizala())
    print("  kaynak izi adı:", iz_ad_adimi())
    print("  müşteri kelimesi:", musteri_adimi())
    # Tarih adımları EN SONDA: içeriği değiştiren bütün adımlardan sonra ölçülür (sayfa_tarihi basılacak içeriğe bakar).
    if TARIH_GOC:
        print("  tarih göçü:", tarih_goc())
    print("  son güncelleme:", son_guncelleme())
    print("  sitemap ek:", sitemap_ek())
    print("  sitemap:", sitemap_lastmod())

def sahneli_bas(gercek=None, sessiz=False):
    """Adımları sahnede koşturur, kapıları uygular, yalnız hepsi geçerse gerçek hedefe yazar. Dönüş: yazılan dosyalar."""
    global HEDEF
    import shutil, tempfile, io, contextlib
    gercek = pathlib.Path(gercek or HEDEF)
    with tempfile.TemporaryDirectory(prefix="kur_cerceve-") as t:
        sahne = pathlib.Path(t)
        kume = _sahne_dosyalari(gercek)
        for rel in kume:
            (K22.yol(sahne, rel)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(gercek, rel), K22.yol(sahne, rel))
        HEDEF = sahne
        try:
            if sessiz:
                with contextlib.redirect_stdout(io.StringIO()): adimlar()
            else:
                adimlar()
        finally:
            HEDEF = gercek
        # F5 kelime katmanı (tools/kur/kur_kelime.py) EN SON metin adımıdır: sahnede yeniden basılıp değişen sayfa da aynı katmandan
        #   geçer; yoksa çerçeve basımı yasal sayfalardaki çevrilmiş kelimeyi üreticinin eski kelimesine geri yazar (birleştirme 2 Eki:
        #   tarih sınamasının yeşil adımı temiz depoda 6 sayfa yazıyordu).
        try:
            import kur_kelime as _kk
        except ImportError:
            _kk = None
        if _kk is not None:
            if not getattr(_kk, "_toplandi", False):
                _kk.sorgu_topla(); _kk._toplandi = True
            for rel in kume:
                if rel.endswith(".html") and rel not in _kk.HARIC and (K22.yol(sahne, rel)).read_bytes() != (K22.yol(gercek, rel)).read_bytes():
                    (K22.yol(sahne, rel)).write_text(_kk.donustur((K22.yol(sahne, rel)).read_text(encoding="utf-8"), rel)[0], encoding="utf-8")
        # B9 EN katmanı (tools/kur/kur_en.py, zincirde kelimeden sonra): yasal sayfalar EN metnini data-tr/data-en ile taşır;
        #   sahnede yeniden basılan sayfa da aynı katmandan geçer, yoksa basım EN niteliklerini siler (tarih sınaması yeşil adımı).
        try:
            import kur_en as _ke
            _en_yol = pathlib.Path(__file__).resolve().parent / "parca/en-ceviri.json"; _en = json.loads(_en_yol.read_text(encoding="utf-8")) if _en_yol.exists() else {}
        except ImportError:
            _ke, _en = None, {}
        if _ke is not None:
            for rel in kume:
                if rel in _en and rel not in _ke.HARIC and (K22.yol(sahne, rel)).exists():
                    m = {_ke.N(k): v for k, v in _en[rel].items()}
                    (K22.yol(sahne, rel)).write_text(_ke.uygula((K22.yol(sahne, rel)).read_text(encoding="utf-8"), m)[0], encoding="utf-8")
        yeni = sorted(set(_sahne_dosyalari(sahne)) - set(kume))
        if yeni:
            raise SystemExit("kur_cerceve: sahnede beklenmeyen yeni dosya: %s. BASILMADI (yazılan dosya 0)" % yeni)
        degisen = [rel for rel in kume if (K22.yol(sahne, rel)).read_bytes() != (K22.yol(gercek, rel)).read_bytes()]
        kapili = sorted(set(TERIM_SAYFA + ELLE_SAYFA) | {r for r in degisen if r.endswith(".html")})
        for rel in kapili:
            if (K22.yol(sahne, rel)).exists():
                try:
                    terim_kapisi((K22.yol(sahne, rel)).read_text(encoding="utf-8"), rel)
                except IzDurdu as e:
                    raise IzDurdu("kur_cerceve: %s (yazılan dosya 0)" % e)
                # K51 (ders kararı 27 Eyl): /hakkimizda müşteri sayfası; türü olmayan sayfada kapı koşmaz (k51.tur()).
                try:
                    k51_kapisi((K22.yol(sahne, rel)).read_text(encoding="utf-8"), rel)
                except K51Durdu as e:
                    raise K51Durdu("kur_cerceve: %s (yazılan dosya 0)" % e)
        for rel in degisen:
            shutil.copy2(K22.yol(sahne, rel), K22.yol(gercek, rel))
        if not sessiz:
            print("  terim kapısı: %d sayfa geçti (%s) · yazılan dosya %d%s"
                  % (len(kapili), ", ".join(kapili), len(degisen), (": " + ", ".join(degisen)) if degisen else ""))
        return degisen

def terim_sina():
    """Kırmızı: çerçeve sayfasına (ve üreticisiz sayfaya) eski tabir konur → basım DURMALI, hedefte yazılan dosya 0.
    Yeşil: aynı kopya tabirsiz geçer. Gerçek depoya dokunmaz: depo sayfalarının geçici kopyası üstünde koşar."""
    import shutil, tempfile, hashlib
    global KIMLIK_JS
    kok = pathlib.Path(HEDEF)
    KIRMIZI = [
        ("hakkimizda.html", "</main>", "<p>Ders vakası</p></main>", "çerçeve sayfası /hakkimizda gövdesinde 'Ders'"),
        ("iletisim.html", "</main>", '<p title="Lesson 4">x</p></main>', "çerçeve sayfası /iletisim özniteliğinde 'Lesson'"),
        # 5.5: satin-al.html arşivde; aynı kırmızı çerçevenin bastığı /kosullar'da.
        ("kosullar.html", "</main>", "<p>Bu derse göre fiyat yükselir.</p></main>", "/kosullar: TERIM_FIIL dışında 'derse'"),
        ("isletme-test.html", "</body>", "<p>Profesörün notu</p></body>", "üreticisiz /isletme-test gövdesinde 'Profesör'"),
        # Baloncuk ipucu (kullanıcı kararı 23 Eyl 09:2x: "bir daha dokun: kaynak izi"). Eski ipucu tabir sözcüğü taşımıyor,
        # tabir taraması görmüyordu; ipucu_kapisi() görür.
        ("iletisim.html", "</main>", '<p>bir daha dokun: izin götürdüğü talimat</p></main>',
         "çerçeve sayfası /iletisim gövdesinde eski ipucu 'izin götürdüğü talimat'"),
        (KIMLIK_JS.name, '"tap again: Source Trail":"bir daha dokun: kaynak izi"',
         '"tap again for the rule the trail leads to":"bir daha dokun: izin götürdüğü talimat"',
         "kimlikler3.js'e eski ipucu geri kondu → /hakkimizda'nın gömülü betiği tazelenirken taşır"),
    ]
    def iz(d):
        return {q.relative_to(d).as_posix(): (hashlib.sha256(q.read_bytes()).hexdigest(), q.stat().st_mtime_ns)
                for q in sorted(d.rglob("*")) if q.is_file()}
    kalan = 0
    for dosya, cap, ek, ad in KIRMIZI:
        with tempfile.TemporaryDirectory(prefix="cerceve-sina-") as t:
            k = pathlib.Path(t)
            for rel in _sahne_dosyalari(kok):
                (K22.yol(k, rel)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(kok, rel), K22.yol(k, rel))
            # Üretici kaynağı (kimlikler3.js) ise kopyası sahne DIŞINDA ayrı bir geçici dizine yazılır: hedefte sayılmaz.
            kaynak_mi = dosya == KIMLIK_JS.name
            js = tempfile.TemporaryDirectory(prefix="cerceve-sina-js-") if kaynak_mi else None
            hedef_dosya = (K22.yol(js.name, dosya)) if kaynak_mi else K22.yol(k, dosya)
            if kaynak_mi: shutil.copy2(KIMLIK_JS, hedef_dosya)
            s = hedef_dosya.read_text(encoding="utf-8")
            if cap not in s:
                print("KURULAMADI (kırmızı) %s: %s yok" % (ad, cap)); kalan += 1
                if js: js.cleanup()
                continue
            hedef_dosya.write_text(s.replace(cap, ek, 1), encoding="utf-8")
            once = iz(k); asil = KIMLIK_JS
            if kaynak_mi: KIMLIK_JS = hedef_dosya
            try:
                sahneli_bas(k, sessiz=True); durdu = False
            except IzDurdu:
                durdu = True
            finally:
                KIMLIK_JS = asil
                if js: js.cleanup()
            yazilan = sum(1 for r, v in iz(k).items() if once.get(r) != v) + len(set(once) - set(iz(k)))
            ok = durdu and yazilan == 0
            kalan += not ok
            print("%s (kırmızı) %s · basım %s · yazılan dosya %d" % ("DURDU " if ok else "KAÇTI ", ad, "durdu" if durdu else "GEÇTİ", yazilan))
    with tempfile.TemporaryDirectory(prefix="cerceve-sina-") as t:
        k = pathlib.Path(t)
        for rel in _sahne_dosyalari(kok):
            (K22.yol(k, rel)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(kok, rel), K22.yol(k, rel))
        try:
            yaz = sahneli_bas(k, sessiz=True)
            print("GEÇTİ  (yeşil)   depo sayfalarının kopyası · yazılan dosya %d%s" % (len(yaz), (": " + ", ".join(yaz)) if yaz else ""))
        except SystemExit as e:
            print("DURDU  (yeşil, yanlış alarm) %s" % str(e)[:200]); kalan += 1
    print("kur_cerceve terim sınaması: kırmızı %d · yeşil 1 · kalan %d" % (len(KIRMIZI), kalan))
    return kalan

# --- SAYFA TARİHİ DENETİMİ + SINAMASI (24 Eyl, PR #51 öz-denetim 7. tur engel 1-2) ----------------------------------------
def tarih_denetle(kok=None, sessiz=False):
    """Yan etkisiz: sitemap'in her adresi için lastmod, sayfanın tarih beyanları (dateModified · "Son güncelleme") ve
    sayfa_tarihi() aynı günü mü söylüyor. Sitemap dışındaki kök sayfaların beyanları da ölçülür. Dönüş: sorun listesi."""
    kok = pathlib.Path(kok or HEDEF)
    sorun, gorulen = [], set()
    xml = (K22.yol(kok, "sitemap.xml")).read_text(encoding="utf-8")
    def olc(rel, lm, sitemapte):
        metin = (K22.yol(kok, rel)).read_text(encoding="utf-8")
        g = sayfa_tarihi(rel, metin)
        beyan = tarih_beyanlari(metin)
        if sitemapte and lm != g.isoformat():
            sorun.append("%s: sitemap lastmod %s, içeriğin günü %s" % (rel, lm, g.isoformat()))
        for a, b in beyan:
            if b != g:
                sorun.append("%s: %s %s, içeriğin günü %s" % (rel, a, b.isoformat() if b else "tanınmayan biçim", g.isoformat()))
        if not sessiz and (sitemapte or beyan):
            print("  %-40s lastmod %-10s · içerik günü %s%s" % (rel, lm or "-", g.isoformat(),
                  "".join(" · %s %s" % (a, b.isoformat() if b else "?") for a, b in beyan)))
    for blok in re.findall(r"<url>.*?</url>", xml, re.S):
        loc = _sitemap_loclari(blok)
        rel = _loc_dosya(kok, loc[0]) if len(loc) == 1 else None
        if rel is None:
            sorun.append("sitemap %s: sayfa dosyası yok" % loc); continue
        lm = re.search(r"<lastmod>([^<]*)</lastmod>", blok)
        gorulen.add(rel); olc(rel, lm.group(1) if lm else None, True)
    for q in sorted(kok.glob("*.html")):
        if q.name not in gorulen:
            olc(q.name, None, False)
    return sorun

# TARİH GÖÇÜ (3 Eki, PR #130): sayfa_tarihi'nin KURALI değişince (bütün dosya → görünür metin) üreticisi bugün basamayan
# sayfaların (cevap/* kur_cevap site kapısında, /robots/<rol>/log kalıcı robot basımı) beyanı eski kuralla kalır ve
# sitemap_lastmod "tek kaynak ayrıştı" diye durur (doğru davranış: elle değişen gövdeyi yakalar). Bu kip YALNIZ kural
# değişiminde, elle çağrılır: sitemap'teki ve kökteki her sayfanın tarih beyanlarını sayfa_tarihi()'nden yeniden yazar,
# tarih dışında bayt değişirse DURUR. Normal basımda kapalı; kapı (kırmızı "robots.html gövdesi elle değişti") korunur.
TARIH_GOC = False
def tarih_goc():
    d, xml = [], (K22.yol(HEDEF, "sitemap.xml")).read_text(encoding="utf-8")
    rels = [_loc_dosya(HEDEF, l[0]) for l in (_sitemap_loclari(b) for b in re.findall(r"<url>.*?</url>", xml, re.S)) if len(l) == 1]
    for rel in sorted({r for r in rels if r} | {q.name for q in HEDEF.glob("*.html")}):
        s = (K22.yol(HEDEF, rel)).read_text(encoding="utf-8")
        if not tarih_beyanlari(s): continue
        g = sayfa_tarihi(rel, s); y, _ = tarih_yaz(s, g)
        if y != s:
            if _ko.tarih_maskele(y) != _ko.tarih_maskele(s):
                raise TarihDurdu("tarih göçü: %s tarih dışında da değişti. BASILMADI" % rel)
            (K22.yol(HEDEF, rel)).write_text(y, encoding="utf-8"); d.append("%s %s" % (rel, g.isoformat()))
    return "%d sayfa%s" % (len(d), (": " + " · ".join(d)) if d else "")

def tarih_sina():
    """Kırmızı/yeşil. Gerçek depoya dokunmaz: depo sayfalarının geçici kopyasında koşar. Sınama günü BUGÜN DIŞI bir gündür
    (2027-01-15): içeriği değişmeyen sayfa gününü KORUMALI (sahte değişiklik günü yok), içeriği değişen sayfa o günü almalı.
    Beklenen günler elle yazılmaz: depodaki içerikten sayfa_tarihi() ile ölçülür."""
    import shutil, tempfile, hashlib, datetime as _dtm
    kok = pathlib.Path(HEDEF)
    GUN = _dtm.date(2027, 1, 15)
    bek = {rel: sayfa_tarihi(rel, (K22.yol(kok, rel)).read_text(encoding="utf-8"))
           for rel in ("robots.html", "kvkk.html", "gizlilik.html", "kosullar.html", "hakkimizda.html")}
    def iz(d):
        return {q.relative_to(d).as_posix(): hashlib.sha256(q.read_bytes()).hexdigest() for q in sorted(d.rglob("*")) if q.is_file()}
    def lastmod(k, rel):
        for blok in re.findall(r"<url>.*?</url>", (K22.yol(k, "sitemap.xml")).read_text(encoding="utf-8"), re.S):
            loc = _sitemap_loclari(blok)
            if loc and _loc_dosya(k, loc[0]) == rel:
                m = re.search(r"<lastmod>([^<]*)</lastmod>", blok)
                return m.group(1) if m else None
    def son(k, ad):
        m = re.search(r"Son güncelleme: ([^<]*)<", (K22.yol(k, ad)).read_text(encoding="utf-8"))
        return m.group(1) if m else None
    def degistir(k, ad, a, b, n=1):
        q = K22.yol(k, ad); x = q.read_text(encoding="utf-8")
        if x.count(a) < 1:
            raise AssertionError("sınama kurulamadı: %s içinde %r yok" % (ad, a[:60]))
        q.write_text(x.replace(a, b, n), encoding="utf-8")
    def lastmod_yap(k, rel, deger):      # deger None: lastmod satırını sil
        x = (K22.yol(k, "sitemap.xml")).read_text(encoding="utf-8")
        def f(m):
            loc = _sitemap_loclari(m.group(0))
            if not loc or _loc_dosya(k, loc[0]) != rel: return m.group(0)
            if deger is None: return re.sub(r"\n\s*<lastmod>[^<]*</lastmod>", "", m.group(0))
            return re.sub(r"<lastmod>[^<]*</lastmod>", "<lastmod>%s</lastmod>" % deger, m.group(0))
        (K22.yol(k, "sitemap.xml")).write_text(re.sub(r"<url>.*?</url>", f, x, flags=re.S), encoding="utf-8")
        if lastmod(k, rel) != deger: raise AssertionError("sınama kurulamadı: sitemap %s" % rel)
    SON = lambda k, ad: re.sub(r"Son güncelleme: [^<]*<", "Son güncelleme: 26 Mayıs 2026<", (K22.yol(k, ad)).read_text(encoding="utf-8"))
    ORNEK = [
     # (ad, tür, kur, bekle) · tür: "düzelt" = basım geçer ve tarihi DÜZELTİR · "dur" = basım DURUR, yazılan dosya 0
     ("7.2 kırmızısı: var olan lastmod bayat (/robots 2026-09-23 ↔ dateModified; /kvkk 2026-01-01)", "düzelt",
      lambda k: (lastmod_yap(k, "robots.html", "2026-09-23"), lastmod_yap(k, "kvkk.html", "2026-01-01")),
      lambda k: lastmod(k, "robots.html") == bek["robots.html"].isoformat() and lastmod(k, "kvkk.html") == bek["kvkk.html"].isoformat()),
     ("7.1 kırmızısı: 'Son güncelleme' elle eski (26 Mayıs 2026) kvkk + gizlilik", "düzelt",
      lambda k: [(K22.yol(k, a)).write_text(SON(k, a), encoding="utf-8") for a in ("kvkk.html", "gizlilik.html")],
      lambda k: son(k, "kvkk.html") == tarih_uzun(bek["kvkk.html"]) and son(k, "gizlilik.html") == tarih_uzun(bek["gizlilik.html"])),
     ("kvkk metni değişti: yalnız kvkk sınama gününü alır, gizlilik/kosullar/robots gününü korur", "düzelt",
      lambda k: degistir(k, "kvkk.html", "</main>", "<p>Sınama maddesi.</p></main>"),
      lambda k: (son(k, "kvkk.html") == tarih_uzun(GUN) and lastmod(k, "kvkk.html") == GUN.isoformat()
                 and lastmod(k, "gizlilik.html") == bek["gizlilik.html"].isoformat() and son(k, "gizlilik.html") == tarih_uzun(bek["gizlilik.html"])
                 and lastmod(k, "kosullar.html") == bek["kosullar.html"].isoformat() and lastmod(k, "robots.html") == bek["robots.html"].isoformat())),
     ("hakkımızda metni değişti (tarih beyanı yok): lastmod sınama günü", "düzelt",
      lambda k: degistir(k, "hakkimizda.html", "</main>", "<p>Sınama cümlesi.</p></main>"),
      lambda k: lastmod(k, "hakkimizda.html") == GUN.isoformat() and lastmod(k, "kvkk.html") == bek["kvkk.html"].isoformat()),
     # PR #130 denetçi ✗1 (3 Eki): görünmeyen katman değişince gün İLERLEMEZ (sahte tazelik; scUvUjUp AA-B.md:1114)
     ("yalnız <head> değişti (kvkk + gizlilik: ek JSON-LD bloğu + meta): 'Son güncelleme' ve lastmod gününü korur", "düzelt",
      lambda k: [degistir(k, a, "</head>", '<meta name="sinama" content="1"><script type="application/ld+json">'
                          '{"@context":"https://schema.org","@type":"WebPage","name":"Sınama"}</script></head>') for a in ("kvkk.html", "gizlilik.html")],
      lambda k: (son(k, "kvkk.html") == tarih_uzun(bek["kvkk.html"]) and lastmod(k, "kvkk.html") == bek["kvkk.html"].isoformat()
                 and son(k, "gizlilik.html") == tarih_uzun(bek["gizlilik.html"]) and lastmod(k, "gizlilik.html") == bek["gizlilik.html"].isoformat())),
     ("yalnız <script> içi ve öznitelik değişti (hakkımızda: ek betik + data- özniteliği): lastmod gününü korur", "düzelt",
      lambda k: (degistir(k, "hakkimizda.html", "</body>", "<script>window.rcSinama = 1;</script></body>"), degistir(k, "hakkimizda.html", "<main", '<main data-sinama="1"')),
      lambda k: lastmod(k, "hakkimizda.html") == bek["hakkimizda.html"].isoformat()),
     ("lastmod eksik: eklenir", "düzelt",
      lambda k: lastmod_yap(k, "robots.html", None),
      lambda k: lastmod(k, "robots.html") == bek["robots.html"].isoformat()),
     ("robots.html dateModified elle değişti (2026-09-20)", "dur",
      lambda k: degistir(k, "robots.html", '"dateModified": "%s"' % bek["robots.html"].isoformat(), '"dateModified": "2026-09-20"'), None),
     ("robots.html gövdesi elle değişti, kur_r'siz (dateModified eski gün kaldı)", "dur",
      lambda k: degistir(k, "robots.html", "</main>", "<p>elle</p></main>"), None),
     ("kural değişimi göçü (--tarih-goc): robots.html dateModified eski kuralla kaldı (2026-09-20) → içeriğin gününe yazılır", "göç",
      lambda k: degistir(k, "robots.html", '"dateModified": "%s"' % bek["robots.html"].isoformat(), '"dateModified": "2026-09-20"'),
      lambda k: re.search(r'"dateModified"\s*:\s*"%s"' % bek["robots.html"].isoformat(), (K22.yol(k, "robots.html")).read_text(encoding="utf-8"))
                and lastmod(k, "robots.html") == bek["robots.html"].isoformat()),
     ("sitemap'te dosyası olmayan adres", "dur",
      lambda k: degistir(k, "sitemap.xml", "</urlset>", "  <url>\n    <loc>https://recla.app/olmayan-sayfa</loc>\n    <lastmod>2026-09-23</lastmod>\n  </url>\n</urlset>"), None),
     ("'Son güncelleme' biçimi tanınmıyor ('Mayıs 2026')", "dur",
      lambda k: (K22.yol(k, "kvkk.html")).write_text(re.sub(r"Son güncelleme: [^<]*<", "Son güncelleme: Mayıs 2026<", (K22.yol(k, "kvkk.html")).read_text(encoding="utf-8")), encoding="utf-8"), None),
    ]
    kalan = 0
    for ad, tur, kur, bekle in ORNEK + [("depo kopyası, sınama günü 2027-01-15", "yeşil", None, None),
                                          ("depo kopyası, bugün", "yeşil-bugün", None, None)]:
        with tempfile.TemporaryDirectory(prefix="cerceve-tarih-") as t:
            k = pathlib.Path(t)
            for rel in _sahne_dosyalari(kok):
                (K22.yol(k, rel)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(kok, rel), K22.yol(k, rel))
            if kur: kur(k)
            once = iz(k)
            _ko.BUGUN = None if tur == "yeşil-bugün" else GUN
            global TARIH_GOC
            TARIH_GOC = tur == "göç"
            try:
                yaz = sahneli_bas(k, sessiz=True); durdu = None
            except TarihDurdu as e:
                yaz = None; durdu = str(e)
            finally:
                _ko.BUGUN = None; TARIH_GOC = False
            sonra = iz(k)
            yazilan = sum(1 for r, v in sonra.items() if once.get(r) != v) + len(set(once) - set(sonra))
            if tur == "dur":
                ok = durdu is not None and yazilan == 0
                print("%s (kırmızı) %s · basım %s · yazılan dosya %d%s" % ("DURDU " if ok else "KAÇTI ", ad,
                      "durdu" if durdu else "GEÇTİ", yazilan, (" · " + durdu[:110]) if durdu else ""))
            elif tur in ("düzelt", "göç"):
                ok = durdu is None and bekle(k)
                print("%s (kırmızı) %s · basım %s · yazılan %s" % ("DÜZELDİ" if ok else "KALDI  ", ad,
                      "geçti" if durdu is None else "durdu: " + durdu[:110], ", ".join(yaz or []) or "0"))
            else:
                ok = durdu is None and not yaz
                print("%s (yeşil) %s · yazılan dosya %s%s" % ("GEÇTİ  " if ok else "BOZDU  ", ad, len(yaz or []),
                      (": " + ", ".join(yaz)) if yaz else (" · " + durdu[:110] if durdu else "")))
            kalan += not ok
    print("kur_cerceve tarih sınaması: kırmızı %d · yeşil 2 · kalan %d" % (len(ORNEK), kalan))
    return kalan

def yasal_sina():
    """S12-3 çerçeve sınaması (yan etkisiz, geçici kopyada). Yeşil: beş sayfanın alt kısmı /robots tipi, gömülü blokta rc-legal__foot 0,
    /ret eski alt kısmında kalır, gömme tekrar koşunca aynı. Kırmızı: bağlantısız sayfa · iki bağlantılı sayfa → BASILMAZ."""
    import tempfile, shutil
    global HEDEF
    eski_h, k = HEDEF, 0
    with tempfile.TemporaryDirectory() as t:
        T = pathlib.Path(t); (T / "assets").mkdir()
        shutil.copy(eski_h / "assets/legal.css", T / "assets/legal.css")
        HEDEF = T
        try:
            g = legal_css_gomulu(); a1 = alt("/kvkk"); a2 = alt("/ret")
            import kur_pb_v2_site as _pv
            yesil = ["rc-legal__foot" not in g and ".alt-bilgi{" in g and not _pv.renk_kapi(g), 'class="alt-bilgi site-alt"' in a1 and "rc-legal__foot" not in a1,
                     'class="rc-legal__foot"' in a2]
            (T / "y.html").write_text("<head>" + LEGAL_BAG + "</head><body></body>", encoding="utf-8")
            legal_gom("y.html"); ilk = (T / "y.html").read_text(encoding="utf-8"); legal_gom("y.html")
            yesil.append(ilk == (T / "y.html").read_text(encoding="utf-8") and "assets/legal.css" not in ilk)
            for ad, html_ in (("bağlantısız", "<head></head>"), ("iki bağlantı", "<head>" + LEGAL_BAG * 2 + "</head>")):
                (T / "k.html").write_text(html_, encoding="utf-8")
                try:
                    legal_gom("k.html")
                except SystemExit:
                    k += 1
        finally:
            HEDEF = eski_h
    print("kur_cerceve yasal sınaması (S12-3): yeşil %d/4 · kırmızı %d/2 durdu" % (sum(yesil), k))
    return sum(yesil) == 4 and k == 2


if __name__ == "__main__":
    # EMEKLİ (KA22 · DKS §V V1, 12 Eki 2026): canlı sitemap.xml / llms.txt yalnız tools/kur/site_harita.py'den; bu üretici artık arşiv
    # (old/) sayfalarını basar. Gerçek depo köküne yazan kip DURUR; salt okur kipler ve geçici köke (RECLA_HEDEF) basım serbest.
    _OKUR = ("--sitemap-ek-sina", "--tarih-denetle", "--tarih-sina", "--terim-sina", "--yasal-sina")
    _KOK = pathlib.Path(__file__).resolve().parents[2]
    if not any(a in sys.argv for a in _OKUR) and pathlib.Path(os.environ.get("RECLA_HEDEF", str(_KOK))).resolve() == _KOK.resolve():
        sys.exit("EMEKLİ: kur_cerceve.py canlı köke basmaz (KA22 · DKS §V V1). Canlı sitemap/llms: python3 tools/kur/site_harita.py --uygula")
    if "--yasal-sina" in sys.argv:
        sys.exit(0 if yasal_sina() else 1)
    if "--yasal-bas" in sys.argv:
        # S12-3 son basım (C en son, A→B→D birleştikten sonra): YALNIZ beş yasal sayfanın çerçevesi (başlık · alt kısım · gömülü legal.css).
        # Tarih adımları (sayfa_tarihi · sitemap) bu yolda koşmaz: madde 6 basımdan sonra tarih kapısını tazeler.
        if not yasal_sina():
            sys.exit("yasal sınama kaldı. BASILMADI")
        for d in YASAL_C:
            h, f = yama(d); n_bag, n_alt = legal_gom(d)
            terim_kapisi((K22.yol(HEDEF, d)).read_text(encoding="utf-8"), d)
            print("  %-16s çerçeve basıldı · legal.css bağlantısı %d · rc-legal__foot %d · terim kapısı geçti" % (d, n_bag, n_alt))
        sys.exit(0)
    if "--terim-sina" in sys.argv:
        sys.exit(1 if terim_sina() else 0)
    if "--sitemap-ek-sina" in sys.argv:
        sys.exit(sitemap_ek_sina())
    if "--tarih-sina" in sys.argv:
        sys.exit(1 if tarih_sina() else 0)
    if "--tarih-denetle" in sys.argv:
        _s = tarih_denetle()
        print("sayfa tarihi denetimi: sorun %d%s" % (len(_s), "".join("\n  " + x for x in _s)))
        sys.exit(1 if _s else 0)
    if "--tarih-goc" in sys.argv:          # yalnız sayfa_tarihi kuralı değişince (yukarıda TARIH_GOC)
        TARIH_GOC = True
    sahneli_bas()
