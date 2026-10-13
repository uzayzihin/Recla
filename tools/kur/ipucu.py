#!/usr/bin/env python3
"""Baloncuk ipucu kapısı · kullanıcı kararı 23 Eyl 09:2x (birebir): "'bir daha dokun: kaynak izi' onaylandı, bu."
Kayıt: Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md §3.2a. EN (şef): "tap again: Source Trail".

TEK KAPI. İki yerden çağrılır:
  · kur_ortak.ipucu_kapisi() → beş üretici (bas · kur_r · kur_cerceve · kur_log · kur_vaka), sayfa YAZILMADAN önce
  · kur_musteri.kapilar() → müşteri portalı (supervise/*), sayfa YAZILMADAN önce (PR #47 3. tur; 2. tura kadar çağırmıyordu)
  · test/ipucu-kapisi.test.mjs → depodaki BÜTÜN sayfalar (üreticisi kur_ortak'ı çağırmayan sayfalar dahil; PR #47 2. tur,
    denetçi bulgu 2)
Yan etkisi yok: diskten ölçüm okumaz, içe aktarılınca hiçbir kapı koşmaz.

Kurallar (bir sayfa ya da betik için):
  1. Eski ipucu 0: ESKI_IPUCU'nun her biri sayfanın HAM metninde (betik, yorum, öznitelik) hiçbir biçimde yok.
     Çözülen biçimler: HTML varlığı (iç içe dahil) · JS \\uXXXX · \\u{…} · \\xHH · NFC/NFD · kesme işaretinin her
     biçimi (’ ‘ ʼ ′ ` ´) · Türkçe harf katlama · büyük/küçük harf · boşluk · etiketle bölünmüş sözcük.
  2. Yeni ipucu harfi harfine: katlanınca yeni ipucuya eşit olan her geçiş birebir yazımla da eşit ("Tap again:
     source trail" durur; şefin yazımı "Source Trail").
  3. Baloncuk betiği (className "k-balon") taşıyan her betikte iki dilin yeni ipucu da birebir, yorum dışında bulunur.
  4. Çipli (<code class="k">) ve baloncuk betikli sayfa açıklama cümlesini (IZ_NASIL_TR; portalda IZ_NASIL_TR_SIZ, 6. kural)
     birebir taşır; dil düğmesi (data-dil="en") olan sayfa EN'sini de (IZ_NASIL_EN); EN ikiz sayfa (yalnız EN düğmesi + TR ikize class="dil-ikiz" hreflang="tr" bağlantı) yalnız EN'sini. İpucu anlamını bu cümleden alır (PR #47
     öz-denetimi 2. tur, 20260923-103148 bulgu 2-3: beş günlük sayfası ipucuyu lejantsız basıyordu, kapı bunu görmüyordu).
  5. İpucu satırının (.k .k-balon u) karşıtlığı her temada ≥ 4,5:1: --pill zemini üstünde --pill-yazi, opaklıkla
     harmanlanır (aynı öz-denetim bulgu 1: koyu temada .6 opaklık 4,43:1 veriyordu). Ders 01M0TQHGA891R175Y8RMWC1Q5B:
     "needs 4.5:1".
  6. Hitap (şef ürün kararı 23 Eyl 19:2x; GitHub robotu PR #47 2. tur, 12. satır: supervise künyesi "Üstüne gel ya da dokun"
     derken sayfanın kendi metni "adresiniz" diyordu). Müşteri portalı (kur_musteri.py, recla.app/<müşteri>/*; işareti künyesi
     <p class="m-imza">) "siz" konuşur, recla.app'in genel sayfaları "sen". 4. kuraldaki cümle portalda IZ_NASIL_TR_SIZ, genel
     sayfada IZ_NASIL_TR birebir; öbür hâlin cümlelerinden biri (katlanmış, etiketle bölünmüş dahil) herhangi bir sayfada = DUR.
     Portalın görünen ve öznitelik metninde sen emri (SEN_EMRI: arayüz fiilleri, "aç" dahil) 0; balon ipucusu (IPUCU_TR)
     kullanıcının birebir kararıdır, alıntı olarak muaftır ve DEĞİŞMEZ. Ders zwJyUuIr (kart, ekran metni): "Avoid mismatches.";
     şefin ham alıntısı (17-UCUSTA U3): "If you, if you mismatch, there's no connection".
     4. tur (öz-denetim 20260923-tur4-ipucu-hitap, bulgu 1-4 · 6): öznitelik tek tırnaklı, tırnaksız ve data-* de okunur · satır
     içi etiket sözcüğü bölmez (do<b>kun</b> = dokun, tarayıcı da böyle gösterir) · yalnız adres biçimli parça atılır, "dokun/gör"
     kalır · portal tek işarete bağlı değil (künye · an bandı · künye stili; üretici portal=True der) ve künyesiz portal DURUR.

python3 tools/kur/ipucu.py [dosya…]   dosya verilmezse depodaki bütün *.html + tools/kur/kimlikler3.js
python3 tools/kur/ipucu.py --sina     kırmızı/yeşil sınaması (kırmızı DURMALI, yeşil GEÇMELİ)
"""
import html, pathlib, re, sys, unicodedata

IPUCU_TR = "bir daha dokun: kaynak izi"
IPUCU_EN = "tap again: Source Trail"
# Açıklama cümlesi (kur_ortak.legend · kur_vaka · kur_log · kur_r · kur_y · kur_cerceve · prototip aynı cümleyi basar). Koşul okurun
# GÖRDÜĞÜ ipucu satırı; ikinci dokunuşun NE açtığını söyler (öz-denetim 20260923-094632 B3). Ders rJ8kjd5C: "You want your CTA
# to be clear. You want it to make sense."
IZ_NASIL_TR = "Üstüne gel ya da dokun, kaydın adını gör. Balonda “%s” çıkarsa bir daha dokun, kaynağın kendi cümlesi açılır." % IPUCU_TR
IZ_NASIL_EN = "Hover or tap to see the record's name. If the bubble shows “%s”, tap again and the source's own sentence opens." % IPUCU_EN
# Aynı cümlenin "siz" hâli, birebir çevirisi: yalnız fiiller siz emrine geçer, balon ipucusu (alıntı) aynen kalır. Müşteri portalı
# (kur_musteri.py) bunu basar; 6. kural portalda bunu, genel sayfada IZ_NASIL_TR'yi ister.
IZ_NASIL_TR_SIZ = "Üstüne gelin ya da dokunun, kaydın adını görün. Balonda “%s” çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır." % IPUCU_TR
PORTAL = re.compile(r"""<p\s+class\s*=\s*["']m-imza["']""")     # müşteri portalının künyesi (yalnız kur_musteri.py basar)
# Portal işaretleri. 3. turda tanıma yalnız künyeye bağlıydı: künye silinince (ya da sınıfı değişince) portal genel sayfa sayılıyor,
# sen cümlesi sessizce geçiyordu (öz-denetim 4. tur D1). kur_musteri iskeleti her portal sayfasına üç iz bırakır; biri yeterli.
# Depoda bu üç iz yalnız supervise/* sayfalarında var (23 Eyl 20:2x ölçüm: 5/5 portal, 0/31 genel).
PORTAL_ISARET = (
    ("künye", PORTAL),
    ("an bandı", re.compile(r"""class\s*=\s*["']?[^"'>]*(?<![\w-])m-bant(?![\w-])""")),
    ("künye stili", re.compile(r"\.m-imza\s*\{")),
)
# Sen emri (katlanmış metinde, sözcük başı ve sonu; tire ve harf komşu değil: "kobi-gel-proje" adres parçası sayılmaz). 3. turda
# üç fiildi (gel · dokun · gör); portalın kendi metnindeki dördüncü emri ("Aç ›", supervise/index 4 kart) göremiyordu. Liste,
# recla.app'in sen konuşan genel sayfalarının kendi arayüz emirlerinden ölçüldü (23 Eyl 20:2x, 31 genel sayfa): portal metni en
# çok oradan kopyalanır. Eş yazımı olan fiil listede YOK (yanlış alarm kaçırmadan pahalı, Recla/CLAUDE.md §4): ara ("ara başlık",
# supervise/next-steps'te ölçüldü) · bas ("baş") · don ("don't", /yatirimci'de ölçüldü) · git (araç adı) · yaz (mevsim) · al
# ("et al."). "aç pazar" (Business Mastery terimi, sıfat) emir değil.
SEN_EMRI = re.compile(r"(?<![a-z0-9-])(gel|dokun|gor|ac(?! pazar)|tikla|bak|oku|incele|indir|sec|kopyala|gonder|kapat|izle|kaydet"
                      r"|paylas|basla|dene|ekle|sil|bul|getir|gir|sor|devam et)(?![a-z0-9-])")
KARSITLIK_ESIGI = 4.5
KOK = pathlib.Path(__file__).resolve().parents[2]              # deponun kökü (assets/legal.css gibi bağlı stil dosyaları)
# Kök biçimler (§3.2a: "Eski metin ('izin götürdüğü', 'profesörün', 'dersin kendi sözü') kapıyla geri gelemez").
# Kök, tam ifadeyi de kapsar: "izin götürdüğü" → "…talimat" · "…cümle" · "…kaynağı". EN kökler TR'nin karşılığı.
ESKI_IPUCU = (
    "izin götürdüğü",            # 09:2x öncesi TR: "bir daha dokun: izin götürdüğü talimat / cümle"
    "profesörün",                # #45 öncesi TR: "bir daha dokun: profesörün kendi talimatı"
    "dersin kendi sözü",
    "the trail leads to",        # 09:2x öncesi EN: "tap again for the rule / line the trail leads to"
    "professor's own",           # #45 öncesi EN: "tap again for the professor's own instruction"
    "lesson's own words",
)
_KESME = dict.fromkeys(map(ord, "’‘ʼ′`´"), "'")
_ETIKET = re.compile(r"<[^<>]{0,200}>")
_BALON = re.compile(r"""className\s*=\s*["']k-balon["']|classList\.add\(\s*["']k-balon["']""")


def coz(x):
    """Kaçışları çöz, NFC'ye getir. Harf ve büyüklük korunur (yeni ipucunun birebir araması bunun üstünde)."""
    for _ in range(3):                                         # &amp;rsquo; gibi iç içe varlık
        x = html.unescape(x)
    x = re.sub(r"\\u\{([0-9a-fA-F]{1,6})\}", lambda m: chr(int(m.group(1), 16)), x)
    x = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m.group(1), 16)), x)
    x = re.sub(r"\\x([0-9a-fA-F]{2})", lambda m: chr(int(m.group(1), 16)), x)
    return unicodedata.normalize("NFC", x)


def katla(x):
    """Karşılaştırma uzayı (Recla/CLAUDE.md §2 reçetesi): İ·I·i·ı → i, aksan düşer, kesme tek biçim, boşluk tek."""
    x = coz(x).translate(_KESME).replace("\\'", "'").replace("ı", "i").replace("İ", "i")
    x = "".join(c for c in unicodedata.normalize("NFKD", x) if not unicodedata.combining(c)).lower()
    return re.sub(r"\s+", " ", x)


def _gorunumler(doc):
    k = katla(doc)
    return (k, _ETIKET.sub("", k), re.sub(r"\s+", " ", _ETIKET.sub(" ", k)))


def _betikler(doc, js):
    return [doc] if js else re.findall(r"(?is)<script\b[^>]*>(.*?)</script>", doc)


def _parlaklik(h):
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def _karsitlik(on, zemin, opak):
    """on rengi opak oranında zemine harmanlanır (CSS opacity), sonra WCAG karşıtlığı."""
    k = "#" + "".join("%02X" % round(int(on[i:i + 2], 16) * opak + int(zemin[i:i + 2], 16) * (1 - opak)) for i in (1, 3, 5))
    a, b = _parlaklik(k), _parlaklik(zemin)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


def ipucu_karsitligi(doc, ek_css=""):
    """İpucu satırının her tema bloğundaki karşıtlığı: [karşıtlık, …]. None = sayfada ipucu kuralı yok.
    Zemin ve yazı jetonu balonun kendi kuralından okunur (ortak.css: --pill/--pill-yazi · /hakkimizda: --ink/--bg, ikincisi
    assets/legal.css'te; ek_css o dosyayı taşır). Bir blok ({…}) iki jetonu birlikte tanımlıyorsa o blok bir temadır."""
    kural = re.findall(r"\.k\s+\.k-balon\s+u\s*\{([^}]*)\}", doc)
    if not kural:
        return None
    opak = 1.0
    for g in kural:                                             # basamaklı: sonraki kural öncekini ezer
        o = re.search(r"(?:^|;)\s*opacity\s*:\s*([0-9.]+)", g)
        if o:
            opak = float(o.group(1))
    zv = yv = None
    for g in re.findall(r"\.k\s+\.k-balon\s*\{([^}]*)\}", doc):
        z = re.search(r"background\s*:\s*var\(\s*(--[\w-]+)\s*\)", g)
        y = re.search(r"(?:^|;)\s*color\s*:\s*var\(\s*(--[\w-]+)\s*\)", g)
        zv, yv = (z.group(1) if z else zv), (y.group(1) if y else yv)
    if not (zv and yv):
        return []
    out = []
    for blok in re.findall(r"\{([^{}]*)\}", doc + "\n" + ek_css):
        z = re.search(re.escape(zv) + r"\s*:\s*(#[0-9A-Fa-f]{6})\b", blok)
        y = re.search(re.escape(yv) + r"\s*:\s*(#[0-9A-Fa-f]{6})\b", blok)
        if z and y:
            out.append(_karsitlik(y.group(1), z.group(1), opak))
    return out


def _cumleleri(x):
    return [c for c in re.split(r"(?<=\.)\s+", x) if c]


# Etiket (tırnak içindeki > etiketi bitirmez) · öznitelik (çift tırnak · tek tırnak · tırnaksız) · satır içi etiketler (tarayıcı
# bunların sınırında boşluk göstermez: do<b>kun</b> okura "dokun" görünür) · sözcüğü görünmeden bölen karakterler (&shy; · sıfır
# genişlik) · yapı öznitelikleri (okura giden metin taşımaz; gerisi, data-* ve bilinmeyen öznitelik dahil, okunur).
# Görünen metin İKİ görünümle okunur (1. kuralın _gorunumler'i gibi): satır içi etiket bitişik (do<b>kun</b> → dokun) ve her
# etiket boşluk (<span class="no">3</span><b>Aç</b>: stil span'i bloğa çevirir, bitişik görünümde "3ac" olur, emir kaçar).
_TAG = re.compile(r"""<(/?)([a-zA-Z][\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>""")
_OZ = re.compile(r"""([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+))""")
_OZ_YAPI = {"class", "id", "href", "src", "srcset", "style", "rel", "for", "name", "type", "lang", "dir", "target", "xmlns"}
_SATIR_ICI = {"a", "abbr", "b", "bdi", "bdo", "cite", "code", "data", "dfn", "em", "i", "kbd", "mark", "q", "s", "samp", "small",
              "span", "strong", "sub", "sup", "time", "u", "var", "wbr"}
_GORUNMEZ = re.compile("[\u00ad\u200b-\u200d\u2060\ufeff]")
# Adres biçimli parça: şemalı (https://…), kökten yol (/supervise/…), alan adı (ornek.com.tr/…). 3. turda içinde / geçen HER
# parça atılıyordu; "dokun/gör" yazımı da atılıp kaçıyordu (öz-denetim 4. tur D4).
_ADRES = re.compile(r"(?:[a-z][a-z0-9+.-]*:)?//\S+|(?<!\S)/[^\s/]\S*"
                    r"|(?<![\w.-])(?:[a-z0-9-]+\.)+(?:com|net|org|app|io|dev|ai|co|tr|edu|gov|info|biz|me|invalid|example|test)"
                    r"(?![a-z0-9-])(?:/\S*)?")


def portal_gorunumleri(doc):
    """Portalın okura giden metni, katlanmış, üç görünüm: (satır içi etiket bitişik, her etiket boşluk, öznitelik değerleri).
    Görünen metin betik, stil ve yorum dışıdır; öznitelik, yapı dışı her özniteliğin değeri (aria-* · title · alt · placeholder ·
    content · value · data-* …; çift, tek ya da tırnaksız). Adres biçimli parça ve balon ipucusu (IPUCU_TR, kullanıcı kararı,
    alıntı) çıkarılır."""
    x = re.sub(r"(?is)<(script|style)(?![a-z]).*?</\1\s*>", " ", doc)
    x = re.sub(r"(?s)<!--.*?-->|<![^>]*>|<\?[^>]*>", " ", x)
    oz = []
    for m in _TAG.finditer(x):
        for a in _OZ.finditer(m.group(3)):
            if a.group(1).lower() not in _OZ_YAPI:
                oz.append(next(g for g in a.groups()[1:] if g is not None))
    def temiz(t):
        t = katla(_GORUNMEZ.sub("", html.unescape(t))).replace(katla(IPUCU_TR), " ")
        return _ADRES.sub(" ", t)
    return (temiz(_TAG.sub(lambda m: "" if m.group(2).lower() in _SATIR_ICI else " ", x)), temiz(_TAG.sub(" ", x)),
            temiz(" \n ".join(oz)))


def portal_metni(doc):
    """portal_gorunumleri'nin üçü, tek metin (tanı ve ölçüm için)."""
    return "\n".join(portal_gorunumleri(doc))


def sen_emirleri(doc):
    """Portal metnindeki sen emirleri: (sayı, [fiiller]). Sayı iki görünümün büyüğü + öznitelikler (aynı emir iki görünümde
    birden sayılmaz)."""
    bit, ayr, oz = ([x.group(0) for x in SEN_EMRI.finditer(g)] for g in portal_gorunumleri(doc))
    return max(len(bit), len(ayr)) + len(oz), sorted(set(bit + ayr + oz))


def portal_isaretleri(doc):
    """Sayfanın taşıdığı portal işaretlerinin adları (boş = genel sayfa)."""
    return [ad for ad, rx in PORTAL_ISARET if rx.search(doc)]


def hitap_sorunlari(doc, portal, gor=None, isaret=None):
    """6. kural. portal: siz konuşur (sen cümlesi ve sen emri 0) ve künye taşır; değilse sen konuşur (siz cümlesi 0)."""
    gor = gor or _gorunumler(doc)
    yanlis, dogru_ad = (IZ_NASIL_TR, "müşteri portalında sen hitabı") if portal else (IZ_NASIL_TR_SIZ, "genel sayfada siz hitabı")
    s = []
    if portal and not PORTAL.search(doc):
        s.append("müşteri portalında künye yok (<p class=\"m-imza\">; portal işareti: %s): siz cümlesi künyede yaşar, künyesiz "
                 "portal genel sayfa sanılır" % (" · ".join(isaret or []) or "üretici portal dedi"))
    bulunan = [c for c in _cumleleri(yanlis) if any(katla(c) in g for g in gor)]
    if bulunan:
        s.append("%s: açıklama cümlesinin öbür hâli (%s)" % (dogru_ad, " · ".join(c[:40] + "…" for c in bulunan)))
    if portal:
        n, m = sen_emirleri(doc)
        if n:
            s.append("%s: sen emri %d (%s); portal siz konuşur" % (dogru_ad, n, " · ".join(m)))
    return s


def sorunlar(doc, js=False, ek_css=None, portal=None, sozluk="", diller=None):
    """Kapının bulduğu her sorun, okunur cümleyle. Boş liste = geçti. ek_css verilirse (depo taraması: sayfanın bağladığı yerel
    stil dosyaları) karşıtlık ölçülemeyen ipucu kuralı da durur; üretici yolunda (ek_css None) ölçülemeyen atlanır. portal:
    üretici sayfanın ne olduğunu biliyorsa söyler (kur_musteri → True); None = işaretlerden tanı (depo taraması)."""
    s = []
    gor = _gorunumler(doc)
    kotu = [e for e in ESKI_IPUCU if any(katla(e) in g for g in gor)]
    if kotu:
        s.append("eski baloncuk ipucu %d çeşit (%s)" % (len(kotu), " | ".join(kotu)))
    cozuk = coz(doc)
    for i in (IPUCU_TR, IPUCU_EN):
        n_kat, n_tam = gor[0].count(katla(i)), cozuk.count(i)
        if n_kat != n_tam:
            s.append("yeni ipucu harfi harfine değil: '%s' katlanınca %d yerde, birebir %d yerde" % (i, n_kat, n_tam))
    for b in _betikler(doc, js):
        if _BALON.search(b):
            kod = re.sub(r"(?s)/\*.*?\*/", " ", coz(b))            # başlık yorumundaki ipucu sayılmaz
            eksik = [i for i in (IPUCU_TR, IPUCU_EN) if i not in kod]
            if eksik:
                s.append("baloncuk betiği var, yeni ipucu yok (%s)" % " · ".join(eksik))
    isaret = [] if js else portal_isaretleri(doc)
    portal = (not js) and (bool(isaret) if portal is None else bool(portal))
    if not js and '<code class="k"' in doc and any(_BALON.search(b) for b in _betikler(doc, js)):
        # KA22: ortak çerçevenin dil düğmesi gövdesi yalnız TR olan sayfada da var (main'de bu sayfalarda düğme yoktu, EN istenmiyordu);
        # EN cümlesi gövdenin EN'si olan sayfada istenir (tembel sözlük /_dil/ ya da satır içi EN sözlüğü)
        _en = re.search(r"""data-dil\s*=\s*["']en["']""", doc) and (
            'id="m-ana"' not in doc or re.search(r"/_dil/[0-9a-f]{10}\.js", doc) or re.search(r"\bEN\s*=\s*\{", doc))   # yalnız çerçeveli (m-ana) sayfa
        _ikiz_en = _en and not re.search(r"""data-dil\s*=\s*["']tr["']""", doc) and re.search(r'class="dil-ikiz"[^>]*hreflang="tr"', doc)
        _tr = portal or not _ikiz_en                     # EN ikiz sayfa: TR'si ayrı adreste (dil-ikiz bağlantısı), TR cümlesi orada
        if 'id="m-ana"' in doc and diller is not None:   # KA22: çerçeve düğmesi her sayfada; gövde dili = sözlükte dolu dil + sayfanın kendi dili
            ana = (re.search(r'<html\b[^>]*\blang="(tr|en)"', doc) or [None, "tr"])[1]
            _tr = _tr and (ana == "tr" or "tr" in diller)
            _en = _en and (ana == "en" or "en" in diller)
        lazim = ([IZ_NASIL_TR_SIZ if portal else IZ_NASIL_TR] if _tr else []) + ([IZ_NASIL_EN] if _en else [])
        eksik = [x for x in lazim if x not in cozuk and x not in sozluk]   # KA22: TR/EN sayfanın tembel sözlüğünde (/_dil/<özet>.js) de olabilir
        if eksik:
            s.append("çipli sayfada açıklama cümlesi yok, ipucu anlamsız kalır (%s)" % " · ".join(x[:48] + "…" for x in eksik))
    s += hitap_sorunlari(doc, portal, gor, isaret)
    k = ipucu_karsitligi(doc, ek_css or "")
    if k is not None:
        if not k and ek_css is not None:
            s.append("ipucu satırının karşıtlığı ölçülemedi (balonun renk jetonları sayfada ve bağlı stil dosyasında yok)")
        dusuk = [round(c, 2) for c in k if c < KARSITLIK_ESIGI]
        if dusuk:
            s.append("ipucu satırı karşıtlığı %s:1'in altında: %s (tema blokları: %s)" % (KARSITLIK_ESIGI, dusuk, [round(c, 2) for c in k]))
    return s


def depo_dosyalari(kok):
    """Depodaki bütün *.html + ipucunun tek kaynağı kimlikler3.js. git varsa izlenen + izlenmeyen-ama-yok-sayılmayan dosyalar
    (henüz commit edilmemiş yeni basım da taranır); git yoksa dizin taraması (node_modules · .git · .vercel hariç)."""
    import subprocess
    try:
        r = subprocess.run(["git", "-C", str(kok), "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.html"],
                           capture_output=True, check=True)
        out = sorted({kok / x for x in r.stdout.decode("utf-8").split("\0") if x})
        out = [p for p in out if p.is_file()]
    except (OSError, subprocess.CalledProcessError):
        atla = {"node_modules", ".git", ".vercel"}
        out = sorted(p for p in kok.rglob("*.html") if not atla & set(p.relative_to(kok).parts))
    return out + [kok / "tools" / "kur" / "kimlikler3.js"]


# ——— kırmızı / yeşil ———————————————————————————————————————————————————————————————————————————————————
def _balon(en, tr, yorum=""):
    return ('<script>%swindow.RC_SOZ={};(function(){var b=document.createElement("span"); b.className="k-balon"; '
            'b.innerHTML="<u>"+(document.documentElement.lang==="en"?"%s":"%s")+"</u>";})();</script>' % (yorum, en, tr))
_NASIL = "<p>%s</p><p>%s</p>" % (IZ_NASIL_TR, IZ_NASIL_EN)
_CSS = ("<style>:root{--pill:#1C1B18;--pill-yazi:#F6F4EF}@media (prefers-color-scheme: dark){:root{--pill:#F6F4EF;--pill-yazi:#1B1A17}}"
        ".k .k-balon{background:var(--pill);color:var(--pill-yazi)}.k .k-balon u{display:block;opacity:%s;font-size:11.5px}</style>")
_TAMAM = _balon(IPUCU_EN, IPUCU_TR)
_CIPLI = _CSS % ".72" + '<button data-dil="en">EN</button><p>x <code class="k">SJ9l98kf</code></p>' + _NASIL + _TAMAM
# Müşteri portalı (kur_musteri.py biçimi): künye <p class="m-imza"> açıklama cümlesinin siz hâlini taşır.
_KUNYE = '<p class="m-imza">Yalnız Örnek için; arama motorlarına kapalı. %s <code class="k">SJ9l98kf</code></p>'
_PORTAL = _CSS % ".72" + '<p>2 adresiniz ölçüldü. <code class="k">SJ9l98kf</code></p>' + _KUNYE % IZ_NASIL_TR_SIZ + _TAMAM
KIRMIZI = [
    # PR #47 1. tur kırmızıları (kur_ortak'ta da duruyor)
    ("K1 EN eski ipucu", '<script>var x="tap again for the rule the trail leads to";</script>'),
    ("K2 HTML varlığı &rsquo;", '<span data-ipucu="the lesson&rsquo;s own words">x</span>'),
    ("K2b sayısal varlık &#8217;", "<p>tap again for the professor&#8217;s own instruction</p>"),
    ("K3 HTML yorumu", "<!-- bir daha dokun: izin götürdüğü talimat -->"),
    # denetçi (20260923-100850-ipucu-denetim) 1. turda KAÇAN kırmızıları: K6 · K7 · K8 · K9 · K11 · Y2
    ("K6 etiketle bölünmüş sözcükler", "<p>izin <b>götürdüğü</b> talimat</p>"),
    ("K6b etiket sözcüğün ortasında", "<p>izin göt<span>ürdüğü</span> cümle</p>"),
    ("K7 ayrışık Unicode (NFD)", "<p>%s</p>" % unicodedata.normalize("NFD", "izin götürdüğü talimat")),
    ("K8 U+02BC kesme", "<p>tap again for the professor\u02bcs own instruction</p>"),
    ("K9 JS \\x kaçışı", '<script>var x="izin g\\xf6t\\xfcrd\\xfc\\u011f\\xfc talimat";</script>'),
    ("K9b JS \\u{…} kaçışı", '<script>var x=`tap again for the professor\\u{2019}s own instruction`;</script>'),
    ("K11 kök tek başına 'izin götürdüğü' (§3.2a eski metin)", "<p>Koda dokun, izin götürdüğü kaynağı gör.</p>"),
    ("K12 kök 'profesörün' yorumda", "<script>/* profesörün sözü */</script>"),
    ("K13 EN kök 'the trail leads to'", "<p>tap again to see where the trail leads to</p>"),
    ("Y2 EN yeni ipucu yanlış büyük harf (baloncuk betiğinde)", _balon("Tap again: source trail", IPUCU_TR)),
    ("Y2b EN yanlış yazım gövdede", _TAMAM + "<p>Tap again: source trail</p>"),
    ("Y2c TR yanlış yazım", _TAMAM + "<p>Bir daha dokun: Kaynak İzi</p>"),
    ("Y3 yeni ipucu yalnız betiğin yorumunda", _balon("tap again", "bir daha dokun", "/* %s · %s */" % (IPUCU_TR, IPUCU_EN))),
    ("Y4 yeni ipucu yalnız açıklama cümlesinde, baloncukta yok",
     "<p>Balonda “%s” çıkarsa…</p><p>“%s”</p>" % (IPUCU_TR, IPUCU_EN) + _balon("", "")),
    ("Y5 baloncuk betiği var, EN yeni ipucu yok", _balon("tap again", IPUCU_TR)),
    # 2. tur öz-denetimi (20260923-103148): lejantsız çipli sayfa · koyu temada 4,43:1
    ("L1 çipli sayfa, açıklama cümlesi yok (günlük sayfaları 2. tur öncesi)", _CIPLI.replace(_NASIL, "")),
    ("L2 dil düğmeli çipli sayfa, EN açıklama yok", _CIPLI.replace("<p>%s</p>" % IZ_NASIL_EN, "")),
    ("L3 açıklama cümlesi eski biçim ('Metni sayfada olan izde')",
     _CIPLI.replace(IZ_NASIL_TR, "Üstüne gel ya da dokun, kaydın adını gör. Metni sayfada olan izde bir daha dokun.")),
    ("C1 ipucu satırı opaklık .6 (koyu tema 4,43:1)", _CIPLI.replace(".k .k-balon u{display:block;opacity:.72", ".k .k-balon u{display:block;opacity:.6")),
    ("C2 sonraki kural opaklığı .5'e ezer", _CIPLI + "<style>.k .k-balon u{opacity:.5}</style>"),
    ("C3 balon jetonu tanımsız (karşıtlık ölçülemez)",
     "<style>.k .k-balon{background:var(--yok);color:var(--yok2)}.k .k-balon u{opacity:.72}</style>" + _TAMAM),
    # 3. tur (GitHub robotu 2. tur 12. satır): portal siz, genel sayfa sen. Kaynak: supervise/index.html künyesi 22b1fed'de H1 idi.
    # Üçüncü öğe: kapının vermesi gereken gerekçe (6. kural DOĞRU sebeple durmalı; 4. kuralın eksik cümle uyarısı yetmez).
    ("H1 portal künyesi sen hâli (22b1fed supervise/*)", _PORTAL.replace(IZ_NASIL_TR_SIZ, IZ_NASIL_TR), "portalında sen hitabı"),
    ("H2 genel çipli sayfa siz hâli", _CIPLI.replace(IZ_NASIL_TR, IZ_NASIL_TR_SIZ), "genel sayfada siz hitabı"),
    ("H3 portal: siz cümlesi var, sen cümlesi de var (karışık)", _PORTAL.replace("</p><script>", "</p><p>%s</p><script>" % IZ_NASIL_TR, 1),
     "portalında sen hitabı"),
    ("H4 genel sayfa: sen cümlesi var, siz cümlesi de var", _CIPLI + "<p>%s</p>" % IZ_NASIL_TR_SIZ, "genel sayfada siz hitabı"),
    ("H5 portal: siz cümlesi var, sen cümlesinin ilk yarısı etiketle bölünmüş",
     _PORTAL + "<p>Üstüne <b>gel</b> ya da dok<span>un</span>, kaydın adını gör.</p>", "portalında sen hitabı"),
    ("H6 portal: künye doğru, sayfa metninde sen emri ('Koda dokun, adını gör')", _PORTAL + "<p>Koda dokun, adını gör.</p>", "sen emri"),
    ("H7 portal: sen emri öznitelikte (aria-label)", _PORTAL + '<a href="#" aria-label="Üstüne gel">x</a>', "sen emri"),
    ("H8 baloncuksuz portal sayfası sen cümlesi taşıyor", _KUNYE % IZ_NASIL_TR, "portalında sen hitabı"),
    # 4. tur (öz-denetim 20260923-tur4-ipucu-hitap): 3. turun kapısından KAÇAN yollar (D1 · D2 · D3 · D4 · D9) ve portalın kendi
    # metnindeki dördüncü emir. Hepsi c68b5ec kapısında 0 sorunla geçiyordu (kanıt: pr47-tur4-onarim/once-sonra.md).
    ("H9 (D2) sen emri tek tırnaklı öznitelikte", _PORTAL + "<a href='#' aria-label='Üstüne gel'>x</a>", "sen emri"),
    ("H10 (D3) sen emri data-* özniteliğinde", _PORTAL + '<span data-ipucu="Koda dokun">x</span>', "sen emri"),
    ("H10b sen emri tırnaksız öznitelikte", _PORTAL + "<button title=Aç>x</button>", "sen emri"),
    ("H11 (D9) etiketle bölünmüş fiil 'do<b>kun</b>'", _PORTAL + "<p>Koda do<b>kun</b>.</p>", "sen emri"),
    ("H11b görünmez tireyle bölünmüş fiil 'a&shy;ç'", _PORTAL + "<p>Kartı a&shy;ç.</p>", "sen emri"),
    ("H11c bitişik etiket, stil bloğa çevirir ('<span>3</span><b>Aç</b>')",
     _PORTAL + '<a href="#"><span class="no">3</span><b>Aç</b></a>', "sen emri"),
    ("H12 (D4) eğik çizgili 'dokun/gör'", _PORTAL + "<p>Koda dokun/gör.</p>", "sen emri"),
    ("H13 (D1) künye silinmiş portal (an bandı duruyor), sen cümlesi",
     _CSS % ".72" + '<p class="m-bant">Örnek için</p><p>2 adresiniz ölçüldü. <code class="k">SJ9l98kf</code></p>'
     '<p class="aciklama">%s</p>' % IZ_NASIL_TR + _TAMAM, "portalında sen hitabı"),
    ("H13b künye sınıfı yeniden adlandırılmış (künye stili duruyor), sen cümlesi",
     "<style>.m-imza{font-size:13px}</style>" + _PORTAL.replace('class="m-imza"', 'class="m-kunye"').replace(IZ_NASIL_TR_SIZ, IZ_NASIL_TR),
     "portalında sen hitabı"),
    ("H13c künye silinmiş portal, siz cümlesi başka paragrafta",
     _CSS % ".72" + '<p class="m-bant">Örnek için</p><p>2 adresiniz ölçüldü. <code class="k">SJ9l98kf</code></p>'
     '<p class="aciklama">%s</p>' % IZ_NASIL_TR_SIZ + _TAMAM, "portalında künye yok"),
    ("H14 portal kart etiketi 'Aç ›' (supervise/index, c68b5ec basımı)",
     _PORTAL + '<a class="m-kart" href="/supervise/musteri-ozet"><h3>Özet</h3><span class="git">Aç ›</span></a>', "sen emri"),
    ("H15 portal düğmesi 'Paragrafı kopyala' (supervise/e-posta, c68b5ec basımı)",
     _PORTAL + '<button type="button" class="m-kopyala" id="m-kopyala" hidden>Paragrafı kopyala</button>', "sen emri"),
]
YESIL = [
    ("baloncuk betiği + iki dilin yeni ipucu", _TAMAM),
    ("açıklama cümlesi ipucuyu birebir anıyor", _TAMAM + "<p>Balonda “%s” çıkarsa bir daha dokun.</p><p>If the bubble shows “%s”, tap again.</p>" % (IPUCU_TR, IPUCU_EN)),
    ("'izin' tek başına (izin dosyası)", "<p>Adlı sürüm yalnız izin dosyasıyla basılır.</p>"),
    ("'own words' ipucu dışı ('in its own words')", "<p>The source, in its own words.</p>"),
    ("baloncuksuz sayfa (ipucu şartı yok)", "<p>Kaynak izi</p>"),
    ("çipli + açıklama TR/EN + opaklık .72 (koyu 6,58:1 · açık 8,60:1)", _CIPLI),
    ("dil düğmesiz (yalnız TR) çipli sayfa: EN açıklama şartı yok", _CIPLI.replace('<button data-dil="en">EN</button>', "").replace("<p>%s</p>" % IZ_NASIL_EN, "")),
    ("EN ikiz çipli sayfa (TR'si ikiz adreste): TR açıklama şartı yok", _CIPLI.replace('<button data-dil="en">EN</button>', '<button data-dil="en">EN</button><a class="dil-ikiz" href="/cevap/x" hreflang="tr" lang="tr">TR</a>').replace("<p>%s</p>" % IZ_NASIL_TR, "")),
    ("baloncuk betiği var, çip yok (p/kirlangic-nakliyat): açıklama şartı yok", _TAMAM),
    ("portal: künye siz hâli, balon ipucusu alıntı olarak aynen", _PORTAL),
    ("portal: siz fiilleri ve sen emriyle başlayan başka sözcükler (gelin · görün · dokunun · göre · gelen · görünüyor · gelir)",
     _PORTAL + "<p>Size göre gelen sonuç görünüyor; gelir tablosunu görün, sonra dokunun.</p>"),
    ("portal: ölçülen adreste 'gel' parçası (kobi-gel-proje adres yolu)", _PORTAL + "<p>https://ornek.invalid/kobi-gel-proje/ adresi</p>"),
    ("genel sayfa: sen cümlesi, siz cümlesi yok (portal işareti yok)", _CIPLI),
    # 4. tur yeşilleri: onarımın yanlış alarm üretmediği
    ("portal: siz emri kart etiketi ve düğme ('Açın ›' · 'Paragrafı kopyalayın')",
     _PORTAL + '<a class="m-kart" href="/x"><span class="git">Açın ›</span></a><button>Paragrafı kopyalayın</button>'),
    ("portal: adres içindeki fiil (ornek.invalid/gel/ · /dokun/ · https://ornek.invalid/ac)",
     _PORTAL + "<p>ornek.invalid/gel/ ve /dokun/ yolları, https://ornek.invalid/ac adresi</p>"),
    ("portal: eş yazımlı isim ve sıfat ('aç pazar' · 'ara başlık')", _PORTAL + "<p>Aç pazar: talep hazır. Diğerleri ara başlık olur.</p>"),
    ("portal: yapı öznitelikleri (class='git' · id='ac' · href='#gel')", _PORTAL + '<span class="git" id="ac"><a href="#gel">Açın ›</a></span>'),
    ("portal: siz emri tek tırnaklı ve data-* öznitelikte", _PORTAL + "<a href='#' aria-label='Üstüne gelin' data-ipucu='Koda dokunun'>x</a>"),
    ("portal: sayı bölmeli çizgi (6/6 · 18/18)", _PORTAL + "<p>6/6 soru, 18/18 adres</p>"),
]


def sina():
    kalan = 0
    for ad, doc, *gerekce in KIRMIZI:
        s = sorunlar(doc, ek_css="")
        dogru = [x for x in s if not gerekce or gerekce[0] in x]
        if s and not dogru:
            print("YANLIŞ SEBEP (kırmızı) %s: beklenen '%s', gelen: %s" % (ad, gerekce[0], s[0][:110]))
        else:
            print(("DURDU  (kırmızı) %s: %s" % (ad, dogru[0][:110])) if s else ("KAÇTI  (kırmızı) %s" % ad))
        kalan += not dogru
    for ad, doc in YESIL:
        s = sorunlar(doc, ek_css="")
        print(("DURDU  (yeşil, yanlış alarm) %s: %s" % (ad, s[0][:110])) if s else ("GEÇTİ  (yeşil)   %s" % ad))
        kalan += bool(s)
    print("kırmızı %d · yeşil %d · kalan %d" % (len(KIRMIZI), len(YESIL), kalan))
    return kalan


def bagli_css(doc, kok):
    """Sayfanın bağladığı yerel stil dosyaları (/assets/legal.css gibi), birleşik metin."""
    out = []
    for h in re.findall(r"""<link[^>]*rel=["']stylesheet["'][^>]*href=["'](/[^"'?#]+\.css)""", doc):
        f = kok / h.lstrip("/")
        if f.is_file():
            out.append(f.read_text(encoding="utf-8"))
    return "\n".join(out)


def bagli_sozluk(doc, kok):
    """KA22: sayfanın tembel sözlüğü (/_dil/<özet>.js = [TR, EN]) sayfanın metnidir; dil düğmesi öbür dili oradan basar. Yalnız sayfadaki
    data-i18n anahtarlarının değerleri (sözlükte duran ama sayfada kullanılmayan cümle görünmez, sayılmaz)."""
    import json
    out, kullan = [], set(re.findall(r"""data-i18n(?:-[a-z]+)?=["']([^"']+)["']""", doc))   # yalnız sayfada kullanılan anahtar
    for oz in dict.fromkeys(re.findall(r"/_dil/([0-9a-f]{10})\.js", doc)):
        f = kok / "_dil" / ("%s.js" % oz)
        if f.is_file():
            t = f.read_text(encoding="utf-8")
            for d in json.loads(t[t.index("=[") + 1:t.rindex("]") + 1]):
                out += [v for k, v in d.items() if k in kullan and isinstance(v, str)]
    return "\n".join(out)


def sozluk_dilleri(doc, kok):
    """KA22: tembel sözlükte dolu dil kümesi ({'tr','en'} alt kümesi); sözlük yoksa None."""
    import json
    ozler = list(dict.fromkeys(re.findall(r"/_dil/([0-9a-f]{10})\.js", doc)))
    if not ozler:
        return None
    var = set()
    for oz in ozler:
        f = kok / "_dil" / ("%s.js" % oz)
        if f.is_file():
            t = f.read_text(encoding="utf-8")
            tr, en = json.loads(t[t.index("=[") + 1:t.rindex("]") + 1])
            if tr: var.add("tr")
            if en: var.add("en")
    return var


def tara(yollar, kok=None):
    kok = kok or KOK
    kalan = 0
    for p in yollar:
        doc = pathlib.Path(p).read_text(encoding="utf-8")
        s = sorunlar(doc, js=str(p).endswith(".js"), ek_css=bagli_css(doc, kok), sozluk=bagli_sozluk(doc, kok), diller=sozluk_dilleri(doc, kok))
        if s:
            kalan += 1
            print("DURDU  %s: %s" % (p, " · ".join(s)))
    print("dosya %d · durdu %d" % (len(yollar), kalan))
    return kalan


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--sina" in a:
        sys.exit(1 if sina() else 0)
    sys.exit(1 if tara([pathlib.Path(x) for x in a] or depo_dosyalari(KOK)) else 0)
