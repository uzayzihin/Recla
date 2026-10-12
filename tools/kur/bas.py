# Sayfaları üreticiden dal dizinine basar. Tek yol sabiti: HEDEF (ortam değişkeni RECLA_HEDEF ile değişir).
# Kullanım:  RECLA_HEDEF=/yol/dal python3 bas.py
import os, pathlib, sys, re
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kur_ortak import ld, KURUM, KASE, css_kapisi, hareket_kapisi, meta, cip_kapisi, karne_sayfa_kapisi, sayfa_ayikla, kunye_kapisi, terim_kapisi, adim_sayisi, k51_kapisi
from kur_landing import landing
from kur_ortak import KNOWS_ABOUT_ANA, sayfa_tarihi, tarih_yaz, uzunluk_kapisi, _AY
from kur_y import yatirimci

# PR #30 ile /randevu yayında; onay ekranı bu bağlantıyı gösterir. Boşsa "aramada söyle" metni basılır.
TAKVIM = "https://recla.app/randevu"
# Varsayılan hedef: DEPO KÖKÜ (tools/kur/../..). Başka yere basmak için RECLA_HEDEF.
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))

# Başlık 50–60 / açıklama 150–160 karakter. NOT: bu iki sayı ANILAN DERSLERDE GEÇMİYOR (nbjnnQSi ve
# GsM5Mjkk ölçüldü, sayısal sınır yok) — genel arama teamülü, şef fişinin hedefi. Ders çıpası takılmaz.
SAYFA = {
 "index.html": dict(
   # Aşama 1 (3 Eki, 1.5): title = H1 = hedef sorgu (kETG9fgX SM-A.md:364 "you want the title to equal the keyword that you're
   # going after"). Başlık ve açıklama COPY-SM A3'ün kendi cümleleri (02-TASLAKLAR.md:20-21), kendi cümle 0.
   url="https://recla.app/", robots="index,follow",
   title="Adın yapay zekâ cevaplarında var mı? Ücretsiz teşhis · Recla",
   desc="Biri yapay zekâya senin gibi bir işletme sorduğunda adın cevapta geçiyor mu? Recla ölçer ve önünde duranı sırasıyla gösterir. İlk adım ücretsiz teşhis.",
   ogt="Adın yapay zekâ cevaplarında var mı? · Recla"),
 "yatirimci.html": dict(
   url="https://recla.app/yatirimci", robots="noindex,nofollow",
   # K51 (ders kararı 27 Eyl): başlıkta robot sayısı yok; kalıp "Yatırımcı sayfası · üç adım, ölçülen sayılar" (adım sayısı ROL'den).
   # 26 Eyl'e dek elle "üç robot", #78'de envanterden "832 robot" idi; sayı artık yalnız kanıt bölümünde (kur_y, id="kanit").
   # Başlık ve JSON-LD name aynı dizge (sayfa_dugumu).
   title="Yatırımcı sayfası · %s adım, ölçülen sayılar · Recla" % adim_sayisi()[0],
   # Kurum adı OLGULAR.md'den (F7b P0: önce "Teknopark İstanbul", yanlış kurum).
   desc=KASE["yatirimci_kurum"]+" ve ASKON için Recla: dert ve pazar sayıları, adlandırılmış mekanizma, dürüst kanıt, itirazlar ve karar yolu; cümlelerin yanında kaynak izi.",
   ogt="Recla · yatırımcı sayfası"),
}

def kafa_meta(a):
    y = SAYFA[a]
    return meta(y["url"], y["robots"], y["title"], y["desc"], y["ogt"])

def sayfa_dugumu(a):
    y=SAYFA[a]
    d={"@type":"WebPage","@id":y["url"]+"#sayfa","url":y["url"],"name":y["title"],
      "description":y["desc"],"inLanguage":"tr","isPartOf":{"@id":"https://recla.app/#site"},
      "about":{"@id":"https://recla.app/#kurum"},"primaryImageOfPage":KURUM["gorsel"]}
    if a=="index.html":
        d["dateModified"]="2000-01-01"          # yer tutucu: son_isle() sayfa_tarihi() ile yazar (alt bilgi + sitemap aynı gün)
    return d

# Aşama 1 (3 Eki) · anatomik bulgu 2: ana sayfada cümle sonundaki 8 karakterli kaynak izi kodu ziyaretçiye düz metin olarak
# görünüyordu (54 adet). Kod data-k özniteliğine taşınır, görünen yalnız küçük üçgen işaret (kur_landing LANDING_CSS .k[data-k]);
# baloncuk aynı (kimlikler3.js kimliği önce data-k'den okur). Kapılar (çip sözlüğü dahil) DÖNÜŞÜMDEN ÖNCE koşar, sonra yeniden.
# PR #130 onarım (4 Eki, TEK-TAM-SONUC §4/§8 m.1): desen /yatirimci ders() betiğindeki JS birleştirmesini (' <code class="k">' +
# esc(k) + "</code>") kimlik sandı, data-k="' + esc(k) + "" yazdı → satır içi betik SyntaxError, ders() hiç koşmadı. Şimdi iki yol:
# betik DIŞINDA kimlik düz metindir (tırnak/artı içeremez, öznitelik kaçışlı); betik İÇİNDE yalnız birleştirme biçimi dönüşür ve
# eklenen metin çevreleyen JS dizgesinin tırnağına göre kaçışlanır (JSON.stringify eşdeğeri). Betikte dönüşmeyen kod kalırsa DURUR.
KOD_IZ = re.compile(r'<code class="k">([^<\'"+]+)</code>')
KOD_IZ_JS = re.compile(r'''<code class="k">(['"])\s*\+\s*([^'"+<>]+?)\s*\+\s*(['"])</code>''')
_BETIK = re.compile(r"(<script\b[^>]*>)(.*?)(</script\s*>)", re.S | re.I)
def _js_dizge_ici(metin, tirnak):
    """metni tirnak ile sınırlı bir JS dizgesinin İÇİNE yazılacak biçime kaçışlar."""
    return metin.replace("\\", "\\\\").replace(tirnak, "\\" + tirnak)
def _isaret_js(m):
    q1, ifade, q2 = m.groups()
    return ('<code class="k" data-k="'.replace(q1, "\\" + q1) + q1 + " + " + ifade.strip() + " + " + q2
            + _js_dizge_ici('" title="Kaynak İzi"></code>', q2))
def kod_isaret(d):
    import html as _h
    def html_kesit(x):
        return KOD_IZ.sub(lambda m: '<code class="k" data-k="%s" title="Kaynak İzi"></code>'
                          % _h.escape(_h.unescape(m.group(1)), quote=True), x)
    def betik(m):
        ic = KOD_IZ_JS.sub(_isaret_js, m.group(2))
        if '<code class="k">' in ic:
            raise SystemExit("bas.py: satır içi betikte dönüşmeyen kaynak izi kodu kaldı (%r). BASILMADI"
                             % ic[ic.index('<code class="k">'):][:80])
        return m.group(1) + ic + m.group(3)
    out, i = [], 0
    for m in _BETIK.finditer(d):
        out.append(html_kesit(d[i:m.start()])); out.append(betik(m)); i = m.end()
    out.append(html_kesit(d[i:]))
    return "".join(out)

# PR #130 onarım 5 (4 Eki, denetçi 4. tur madde 6a): son_isle kendi çıktısında eşgüçlü olmalı, f(f(x)) == f(x). Basılı
# index.html'i yeniden işleyen K51 sınaması (k51-tek-anlam.test.mjs:93) eski satırı 0 bulup duruyordu. Eski satır 1 → yazılır;
# eski 0 ve yeni 1 → zaten işlenmiş, geçer; başka her sayı (ikisi birden, hiçbiri, çift) DURUR.
_BALONCUK_ESKI = 'var id=(el.textContent||"").trim(); if(!bul(M,id)) return;'
_BALONCUK_YENI = 'var id=(el.getAttribute("data-k")||el.textContent||"").trim(); if(!bul(M,id)) return;'
def _baloncuk_satiri(d, ad):
    e, y = d.count(_BALONCUK_ESKI), d.count(_BALONCUK_YENI)
    if (e, y) == (1, 0):
        return d.replace(_BALONCUK_ESKI, _BALONCUK_YENI)
    if (e, y) == (0, 1):
        return d
    raise SystemExit("%s: baloncuk betiğinde kimlik satırı eski %d · yeni %d (1 · 0 ya da 0 · 1 bekleniyor). BASILMADI" % (ad, e, y))

_AY_EN = {1:"January",2:"February",3:"March",4:"April",5:"May",6:"June",7:"July",8:"August",9:"September",10:"October",11:"November",12:"December"}
def son_isle(d, ad="index.html"):
    """Ana sayfanın son biçimi: kod → işaret, sonra görünür tarih. Tarih (1.8, TBhS34km AA-B.md:1061) sitemap lastmod'un işleviyle
    (kur_ortak.sayfa_tarihi: içeriğin git'te ilk göründüğü gün; içerik yeniyse bugün) SON içerikten hesaplanır; tarih maskelendiği
    için yazmak içeriği değiştirmez. Sahte tazelik yok (AA-B.md:1114): içerik değişmedikçe tarih değişmez."""
    d = kod_isaret(d)
    # Baloncuk betiği (kimlikler3.js) ortak dosyadır ve kilitli çıktılara (supervise) gömülüdür: ortak dosya değişmez, kimliği
    # data-k'den okuyan satır yalnız bu sayfanın gömülü kopyasına yazılır (Aşama 1; supervise --kilit bayt eşitliği korunur).
    d = _baloncuk_satiri(d, ad)
    g = sayfa_tarihi(ad, d)
    d, n = tarih_yaz(d, g)
    if n < 3:                                   # görünür TR · TR sözlüğü · JSON-LD dateModified
        raise SystemExit("%s: tarih beyanı %d (3 bekleniyor). BASILMADI" % (ad, n))
    d = d.replace("Last updated: January 1, 2000", "Last updated: %s %d, %d" % (_AY_EN[g.month], g.day, g.year))
    kalan = [y for y in ("1 Ocak 2000", "January 1, 2000", "2000-01-01") if y in d]
    if kalan:
        raise SystemExit("%s: tarih yer tutucusu kaldı %s. BASILMADI" % (ad, kalan))
    return d

# Aşama 2 (3 Eki) · /yatirimci anatomik 3-4, 12: H1'de 4 kod, görünür metinde 155 kod ve iç kaynak referansı ("CS Triage §2", "CS Sales
# L10") düz metin olarak görünüyordu. Ana sayfanın dönüşümü aynen: kod data-k'ye, görünen küçük üçgen işaret, baloncuk "Kaynak İzi ·
# <kimlik>" (Aşama 1b, iz_ad). İşaretin biçimi ana sayfanın kuralı (kur_landing LANDING_CSS .k[data-k]); /yatirimci'nin kendi CSS'ine eklenir.
IZ_ISARET_CSS = ('.k[data-k]{padding:2px 6px}\n.k[data-k]::before{content:"";display:inline-block;width:7px;height:9px;background:currentColor;'
                 'clip-path:polygon(0 0,0 100%,100% 100%);vertical-align:-1px}\n')
# Anatomik 9: puan kartı blok adları İngilizce. Türkçe ad YALNIZ sitede zaten kullanılan adla (fiş: uydurma çeviri 0):
# "Önce teşhis" (/cevap/stratejik-satis-nedir… c21 "Önce teşhis, sonra kısa teklif") · "İtiraz karşılığı" (/robots k1161).
# CALL CONTROL ve EXIT RULES'un sitede Türkçe adı yok: copy işine kaldı (20261003-ASAMA2-YATIRIMCI-SONUC.md).
KARNE_AD_TR = (("DIAGNOSIS FIRST", "Önce teşhis"), ("OBJECTION HANDLING", "İtiraz karşılığı"))
def son_isle_yatirimci(d, ad="yatirimci.html"):
    # Eşgüçlü (onarım 5): her adım ya bir kez yazar ya da zaten yazılmışı tanıyıp geçer; ikisi birden ya da hiçbiri DURUR.
    d = kod_isaret(d)
    d = _baloncuk_satiri(d, ad)
    if d.count("</style>") < 1:
        raise SystemExit("%s: stil bloğu yok. BASILMADI" % ad)
    n = d.count(IZ_ISARET_CSS)
    if n == 0:
        d = d.replace("</style>", IZ_ISARET_CSS + "</style>", 1)
    elif n != 1:
        raise SystemExit("%s: iz işareti CSS'i %d kez (0 ya da 1 bekleniyor). BASILMADI" % (ad, n))
    for en, tr in KARNE_AD_TR:
        e = d.count('<div class="karne-ad">%s ' % en)
        y = d.count('<div class="karne-ad" lang="tr">%s ' % tr)
        if (e, y) == (1, 0):
            d = d.replace('<div class="karne-ad">%s ' % en, '<div class="karne-ad" lang="tr">%s ' % tr)
        elif (e, y) != (0, 1):
            raise SystemExit("%s: puan kartı bloğu %r eski %d · Türkçe %d (1 · 0 ya da 0 · 1 bekleniyor). BASILMADI" % (ad, en, e, y))
    if '<code class="k">' in d:
        raise SystemExit("%s: düz metin kod kaldı. BASILMADI" % ad)
    return d

def bas_index():
    # Landing v6 (27 Eyl): metin 02-METIN-v6.md, üretici kur_landing.py; menü ortak başlıkta (kur_ortak.ortak_baslik).
    import kur_k, kur_ortak
    uzunluk_kapisi(SAYFA["index.html"]["title"], SAYFA["index.html"]["desc"], "index.html")
    html = landing(takvim=TAKVIM)
    y=SAYFA["index.html"]
    html=html.replace('<title>Recla</title>','<title>'+y["title"]+'</title>',1)
    html=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="'+y["desc"]+'">',html,count=1)
    stil,govde=html.split("</style>",1)
    ldb = ld(m=kur_k.SON_METIN, sayfa=sayfa_dugumu("index.html"), ekstra=[kur_ortak.ld_hizmet()], knows=KNOWS_ABOUT_ANA)
    return kafa_meta("index.html")+stil+"</style>"+ldb+"</head><body>"+govde+"</body></html>"

def bas_yatirimci():
    html=yatirimci()
    y=SAYFA["yatirimci.html"]
    html=html.replace('<title>Recla Yatırımcı Sayfası</title>','<title>'+y["title"]+'</title>',1)
    html=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="'+y["desc"]+'">',html,count=1)
    stil,govde=html.split("</style>",1)
    ldb = ld(sayfa=sayfa_dugumu("yatirimci.html"))
    return kafa_meta("yatirimci.html")+stil+"</style>"+ldb+"</head><body>"+govde+"</body></html>"

def bas(uretenler=None, hedef=None):
    """Kapılar + yazım. uretenler: ((ad, üretici), …); verilmezse index + yatırımcı. K51 sınaması (test/k51-tek-anlam) buraya
    sahte üretici verir: basım durunca hedefte yazılan dosya 0 olmalı."""
    hedef = pathlib.Path(hedef or HEDEF)
    hedef.mkdir(parents=True, exist_ok=True)
    # İki sayfa da BÜTÜN kapılardan geçer, ANCAK ikisi de geçerse yazılır (yarım basım yok). F7b kırmızı sınaması: yatırımcı
    # sayfası künye kapısında durduğunda index.html çoktan yazılmış oluyordu.
    basim = []
    for ad,uret in (uretenler or (("index.html",bas_index),("yatirimci.html",bas_yatirimci))):
        d, olu_once = sayfa_ayikla(uret(), ad); css_kapisi(d, ad); hareket_kapisi(d, ad); cip_kapisi(d, ad); karne_sayfa_kapisi(d, ad); kunye_kapisi(d, ad); terim_kapisi(d, ad); k51_kapisi(d, ad)
        if ad == "index.html":
            d = son_isle(d, ad); css_kapisi(d, ad); hareket_kapisi(d, ad); karne_sayfa_kapisi(d, ad); kunye_kapisi(d, ad); terim_kapisi(d, ad); k51_kapisi(d, ad)
        elif ad == "yatirimci.html":
            d = son_isle_yatirimci(d, ad); css_kapisi(d, ad); hareket_kapisi(d, ad); karne_sayfa_kapisi(d, ad); kunye_kapisi(d, ad); terim_kapisi(d, ad); k51_kapisi(d, ad)
        basim.append((ad, d, olu_once))
    for ad, d, olu_once in basim:
        _y = K22.yol(hedef, ad); _y.parent.mkdir(parents=True, exist_ok=True); _y.write_text(d,encoding="utf-8")   # KA22: eski ana sayfa + yatırımcı old/'a (kökteki yeni sayfa ezilmez)
        kaynak=len(re.findall(r'(?i)kampüs|TRW|Real World|Dojo|cheatsheet|puzzle', d.split("</style>",1)[1]))
        print("%-15s %7d bayt · çip %3d · i18n %3d · ld+json %d · sızıntı %d · ölü CSS sınıfı %d → 0" % (
          ad, len(d), d.count('<code class="k"'), d.count('data-i18n='),
          d.count('application/ld+json'), kaynak, olu_once))
    return [ad for ad, _d, _o in basim]

if __name__=="__main__":
    bas()
