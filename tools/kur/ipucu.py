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

python3 tools/kur/ipucu.py [dosya…]   dosya verilmezse depodaki bütün *.html + tools/kur/kimlikler3.js
python3 tools/kur/ipucu.py --sina     kırmızı/yeşil sınaması (kırmızı DURMALI, yeşil GEÇMELİ)
"""
import html, pathlib, re, sys, unicodedata

IPUCU_TR = "bir daha dokun: kaynak izi"
IPUCU_EN = "tap again: Source Trail"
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


def sorunlar(doc, js=False):
    """Kapının bulduğu her sorun, okunur cümleyle. Boş liste = geçti."""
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
_TAMAM = _balon(IPUCU_EN, IPUCU_TR)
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
]
YESIL = [
    ("baloncuk betiği + iki dilin yeni ipucu", _TAMAM),
    ("açıklama cümlesi ipucuyu birebir anıyor", _TAMAM + "<p>Balonda “%s” çıkarsa bir daha dokun.</p><p>If the bubble shows “%s”, tap again.</p>" % (IPUCU_TR, IPUCU_EN)),
    ("'izin' tek başına (izin dosyası)", "<p>Adlı sürüm yalnız izin dosyasıyla basılır.</p>"),
    ("'own words' ipucu dışı ('in its own words')", "<p>The source, in its own words.</p>"),
    ("baloncuksuz sayfa (ipucu şartı yok)", "<p>Kaynak izi</p>"),
]


def sina():
    kalan = 0
    for ad, doc in KIRMIZI:
        s = sorunlar(doc)
        print(("DURDU  (kırmızı) %s: %s" % (ad, s[0][:110])) if s else ("KAÇTI  (kırmızı) %s" % ad))
        kalan += not s
    for ad, doc in YESIL:
        s = sorunlar(doc)
        print(("DURDU  (yeşil, yanlış alarm) %s: %s" % (ad, s[0][:110])) if s else ("GEÇTİ  (yeşil)   %s" % ad))
        kalan += bool(s)
    print("kırmızı %d · yeşil %d · kalan %d" % (len(KIRMIZI), len(YESIL), kalan))
    return kalan


def tara(yollar):
    kalan = 0
    for p in yollar:
        s = sorunlar(pathlib.Path(p).read_text(encoding="utf-8"), js=str(p).endswith(".js"))
        if s:
            kalan += 1
            print("DURDU  %s: %s" % (p, " · ".join(s)))
    print("dosya %d · durdu %d" % (len(yollar), kalan))
    return kalan


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--sina" in a:
        sys.exit(1 if sina() else 0)
    kok = pathlib.Path(__file__).resolve().parents[2]
    sys.exit(1 if tara([pathlib.Path(x) for x in a] or depo_dosyalari(kok)) else 0)
