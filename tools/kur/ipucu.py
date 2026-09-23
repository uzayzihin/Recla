#!/usr/bin/env python3
"""Baloncuk ipucu kapısı · kullanıcı kararı 23 Eyl 09:2x (birebir): "'bir daha dokun: kaynak izi' onaylandı, bu."
Kayıt: Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md §3.2a. EN (şef): "tap again: Source Trail".

TEK KAPI. İki yerden çağrılır:
  · kur_ortak.ipucu_kapisi() → beş üretici (bas · kur_r · kur_cerceve · kur_log · kur_vaka), sayfa YAZILMADAN önce
  · test/ipucu-kapisi.test.mjs → depodaki BÜTÜN sayfalar (üreticisi kur_ortak'ı çağırmayan sayfalar dahil: #36'nın
    supervise/* sayfaları kur_musteri.py'den basılır ve o üretici bu kapıyı çağırmaz; PR #47 2. tur, denetçi bulgu 2)
Yan etkisi yok: diskten ölçüm okumaz, içe aktarılınca hiçbir kapı koşmaz.

Kurallar (bir sayfa ya da betik için):
  1. Eski ipucu 0: ESKI_IPUCU'nun her biri sayfanın HAM metninde (betik, yorum, öznitelik) hiçbir biçimde yok.
     Çözülen biçimler: HTML varlığı (iç içe dahil) · JS \\uXXXX · \\u{…} · \\xHH · NFC/NFD · kesme işaretinin her
     biçimi (’ ‘ ʼ ′ ` ´) · Türkçe harf katlama · büyük/küçük harf · boşluk · etiketle bölünmüş sözcük.
  2. Yeni ipucu harfi harfine: katlanınca yeni ipucuya eşit olan her geçiş birebir yazımla da eşit ("Tap again:
     source trail" durur; şefin yazımı "Source Trail").
  3. Baloncuk betiği (className "k-balon") taşıyan her betikte iki dilin yeni ipucu da birebir, yorum dışında bulunur.
  4. Çipli (<code class="k">) ve baloncuk betikli sayfa açıklama cümlesini (IZ_NASIL_TR) birebir taşır; dil düğmesi
     (data-dil="en") olan sayfa EN'sini de (IZ_NASIL_EN). İpucu anlamını bu cümleden alır (PR #47 öz-denetimi 2. tur,
     20260923-103148 bulgu 2-3: beş günlük sayfası ipucuyu lejantsız basıyordu, kapı bunu görmüyordu).
  5. İpucu satırının (.k .k-balon u) karşıtlığı her temada ≥ 4,5:1: --pill zemini üstünde --pill-yazi, opaklıkla
     harmanlanır (aynı öz-denetim bulgu 1: koyu temada .6 opaklık 4,43:1 veriyordu). Ders 01M0TQHGA891R175Y8RMWC1Q5B:
     "needs 4.5:1".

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


def sorunlar(doc, js=False, ek_css=None):
    """Kapının bulduğu her sorun, okunur cümleyle. Boş liste = geçti. ek_css verilirse (depo taraması: sayfanın bağladığı yerel
    stil dosyaları) karşıtlık ölçülemeyen ipucu kuralı da durur; üretici yolunda (ek_css None) ölçülemeyen atlanır."""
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
    if not js and '<code class="k"' in doc and any(_BALON.search(b) for b in _betikler(doc, js)):
        lazim = [IZ_NASIL_TR] + ([IZ_NASIL_EN] if re.search(r"""data-dil\s*=\s*["']en["']""", doc) else [])
        eksik = [x for x in lazim if x not in cozuk]
        if eksik:
            s.append("çipli sayfada açıklama cümlesi yok, ipucu anlamsız kalır (%s)" % " · ".join(x[:48] + "…" for x in eksik))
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
]
YESIL = [
    ("baloncuk betiği + iki dilin yeni ipucu", _TAMAM),
    ("açıklama cümlesi ipucuyu birebir anıyor", _TAMAM + "<p>Balonda “%s” çıkarsa bir daha dokun.</p><p>If the bubble shows “%s”, tap again.</p>" % (IPUCU_TR, IPUCU_EN)),
    ("'izin' tek başına (izin dosyası)", "<p>Adlı sürüm yalnız izin dosyasıyla basılır.</p>"),
    ("'own words' ipucu dışı ('in its own words')", "<p>The source, in its own words.</p>"),
    ("baloncuksuz sayfa (ipucu şartı yok)", "<p>Kaynak izi</p>"),
    ("çipli + açıklama TR/EN + opaklık .72 (koyu 6,58:1 · açık 8,60:1)", _CIPLI),
    ("dil düğmesiz (yalnız TR) çipli sayfa: EN açıklama şartı yok", _CIPLI.replace('<button data-dil="en">EN</button>', "").replace("<p>%s</p>" % IZ_NASIL_EN, "")),
    ("baloncuk betiği var, çip yok (p/kirlangic-nakliyat): açıklama şartı yok", _TAMAM),
]


def sina():
    kalan = 0
    for ad, doc in KIRMIZI:
        s = sorunlar(doc, ek_css="")
        print(("DURDU  (kırmızı) %s: %s" % (ad, s[0][:110])) if s else ("KAÇTI  (kırmızı) %s" % ad))
        kalan += not s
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


def tara(yollar, kok=None):
    kok = kok or KOK
    kalan = 0
    for p in yollar:
        doc = pathlib.Path(p).read_text(encoding="utf-8")
        s = sorunlar(doc, js=str(p).endswith(".js"), ek_css=bagli_css(doc, kok))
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
