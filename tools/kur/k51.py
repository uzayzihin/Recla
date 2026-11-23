#!/usr/bin/env python3
"""K51 tek anlam kapısı · ders kararı K51 (Bilinc/orkestra/plan-anlik/20260927-ders-kararlari-9.md, şef 27 Eyl 16:0x).

Hüküm (daraltılmış A): müşteriye giden sayfada robot sayısı ve araç adı yok; akış "üç adım" diye, sonuç adıyla anlatılır.
"N robot" yalnız /robots ve yatırımcı sayfasının KANIT bölümünde, "kadro" niteleyicisi + sayım kuralı + koşu sayısıyla durur.
Sitede niteleyicisiz "üç robot" kalmaz. "Recla'yı kurdu" yalnız PCS Yazılım'dır; robotlar Recla'yı "inşa ediyor ve çalıştırıyor".
Dayanak: BjdAwbAU vtt:101 "It creates confusion and confusion kills sales." · oAsDFGO7 vtt:265 "The first, no tool names."

TEK KAPI. Çağıranlar:
  · kur_ortak.k51_kapisi() → bas.py (index.html · yatirimci.html) ve kur_cerceve.py (hakkimizda.html), sayfa YAZILMADAN önce
  · test/k51-tek-anlam.test.mjs → --sina (kırmızı/yeşil) + basılı sayfalar ve llms.txt (elle yazılan kaynak)
Yan etkisi yok: diskten ölçüm okumaz, içe aktarılınca hiçbir kapı koşmaz.

Sayfa türleri (K51 "Birebir cümle kalıpları" tablosu):
  ana        index.html                      bütün sayfa: GENEL + rakamlı robot sayısı + "ajan"
  cevap      cevap/*.html (#75)              ana ile aynı
  yatirimci  yatirimci.html                  bütün sayfa: GENEL · KANIT bölümü (<section … id="kanit">) dışında rakamlı robot
                                             sayısı 0 (başlık dahil) · kanıt bölümünde her "N robot" kendi paragrafında "kadro" +
                                             sayım kuralı + koşu ile · üst bölümde (<head> + hero) "ajan" 0
  hakkimizda hakkimizda.html · llms.txt     GENEL
  robots     robots.html · robots/kadro/     YALNIZ "kurdu" ailesi (27 Eyl şef, #87): "Recla'yı kuran robot" · "robotları kuruyor" ·
             index.html (kur_r)              "Recla'yı … kurdu/kuruyor/kuran" öznesi PCS Yazılım değilse. "N robot" ve görev adındaki
                                             "onar-3 robotu" burada K51'e uygun, taranmaz.
  (öteki)    günlükler, /robots/hareket, …  kapı koşmaz (/robots/hareket: üreticisi kur_hareket, #71 dalında basılır)
GENEL: niteleyicisiz "üç robot" (TR/EN, yazıyla ve "3") · "Recla'nın üç robotu" · "üç robotluk kadro" · "hizmet hattı" (EN
"service line") · "Recla'yı kuran robot" · "robotları kuruyor" · "Robotlar sırayla çalışır" · "Recla'yı … kurdu/kuran" öznesi
PCS Yazılım değilse ("Recla'yı kim kurdu" sorusu geçer).

Türkçe eşleştirme (Recla/CLAUDE.md §1-§2): metin ipucu.katla() ile katlanır (rcTrKatla karşılığı: İ·I·ı → i, aksan düşer, küçük
harf, varlık ve JS kaçışı çözülür); kalıplar katlanmış yazılır, `\\b` YOK, sözcük başı `(?<![a-z0-9])` ön bakışıyla, gövde araması.
Taranan metin: <style> ve yorumlar (/* */, <!-- -->) dışındaki bütün kaynak, etiketler boşluğa iner; TR/EN sözlüğü dahil
(dil düğmesi EN'yi basar), JSON-LD ve meta dahil.

python3 tools/kur/k51.py [dosya…]   dosya verilmezse depodaki K51 sayfaları + llms.txt + /robots ve /robots/kadro (türü olmayan dosya geçer)
python3 tools/kur/k51.py --sina     kırmızı/yeşil sınaması (kırmızı DURMALI, yeşil GEÇMELİ); --json ile makine çıktısı
"""
import json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ipucu import katla          # Recla/CLAUDE.md §2 rcTrKatla'nın Python karşılığı (depo yardımcısı)

KOK = pathlib.Path(__file__).resolve().parents[2]

# (ad, katlanmış kalıp). Ad raporda ve testte birebir kullanılır.
GENEL = (
    ("üç robot", re.compile(r"(?<![a-z0-9])(uc|3)[\s-]*robot")),
    ("three robots", re.compile(r"(?<![a-z0-9])(three|3)[\s-]+robots?(?![a-z])")),
    ("Recla'nın üç robotu", re.compile(r"recla'?nin\s+(uc|3)\s+robot")),
    ("üç robotluk kadro", re.compile(r"(?<![a-z0-9])(uc|3)[\s-]*robotluk\s+kadro")),
    # "hat" gövdesi: hattı · hatları · hatlar; "hata" (hizmet hatası) ve "hatıra" değil.
    ("hizmet hattı", re.compile(r"(?<![a-z0-9])hizmet\s+hat(?!a|ir)")),
    ("service line", re.compile(r"(?<![a-z0-9])service[\s-]+lines?(?![a-z])")),
    ("Recla'yı kuran robot", re.compile(r"recla'?yi\s+kuran\s+robot")),
    ("robotları kuruyor", re.compile(r"(?<![a-z0-9])robotlari\s+kuruyor")),
    ("Robotlar sırayla çalışır", re.compile(r"(?<![a-z0-9])robotlar\s+sirayla\s+calis")),
    # öz-denetim 27 Eyl C6: "biri teşhis eder, biri kurar, biri takip eder" örtük üç robot ve adım↔robot eşlemesi (K51 O7). Kalıp "üç adım".
    ("biri … biri … biri", re.compile(r"(?<![a-z0-9])biri\s[^.!?;]{2,90}?,\s*biri\s[^.!?;]{2,90}?,\s*biri\s")),
    ("one … one … one", re.compile(r"(?<![a-z0-9])one\s+(?:diagnoses|builds|follows|does|handles)[^.!?;]{0,90}?,\s*one\s[^.!?;]{2,90}?,\s*one\s")),
)
# Rakamlı robot sayısı: "832 robot" · "1.244 robot" · "3 robotu" · "832-robot". "6. Robot" (numaralı robotun adı) sayı değil.
RAKAM = ("rakamlı robot sayısı", re.compile(r"(?<![a-z0-9.,])(\d{1,3}(?:[.,]\d{3})+|\d+)[\s-]*p?robot"))
# "ajan" gövdesi: ajanı · ajanlar · ajana. "ajans" (Ajanslardan yandım) ve "ajanda" (gündem) ayrı sözcük.
AJAN = ("ajan", re.compile(r"(?<![a-z0-9])ajan(?!s|da)"))
# "Recla'yı … kurdu/kuruyor/kuran": cümlede özne PCS Yazılım olmalı. "kurulu/kurulum" kur- gövdesinde değil (nesne sistem).
KURDU = re.compile(r"recla'?yi\s+(?:[a-z0-9']+\s+){0,3}?kur(du|an|uyor|mus|acak)(?![a-z])")

TUR = {"index.html": "ana", "yatirimci.html": "yatirimci", "hakkimizda.html": "hakkimizda", "llms.txt": "hakkimizda",
       "robots.html": "robots", "robots/kadro/index.html": "robots",
       # #75 cevap dizini ve Recla'nın kendi vakası: cevap sayfasıyla aynı tür (kur_cevap bu üçünü birlikte basar).
       "cevaplar.html": "cevap", "vaka/recla-geo/index.html": "cevap"}
def tur(ad):
    """Depo köküne göre yol → K51 sayfa türü; türü olmayan sayfada kapı koşmaz."""
    s = str(ad).replace("\\", "/").lstrip("./")
    if s in TUR:
        return TUR[s]
    p = s.split("/")
    if len(p) == 2 and p[0] == "cevap" and p[1].endswith(".html"):
        return "cevap"
    return None


def _yorumsuz(doc):
    doc = re.sub(r"(?is)<style\b[^>]*>.*?</style>", " ", doc)
    doc = re.sub(r"(?s)<!--.*?-->", " ", doc)
    return re.sub(r"(?s)/\*.*?\*/", " ", doc)

_OZNITELIK = re.compile(r"""\s(?:content|aria-label|title|alt|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)')""")
def _tembel(doc):
    """KA22: sayfanın tembel sözlüğü (/_dil/<özet>.js = [TR, EN]); dil düğmesi metni oradan basar, kapı da oradan okur."""
    tr, en = {}, {}
    for oz in dict.fromkeys(re.findall(r"/_dil/([0-9a-f]{10})\.js", doc)):
        f = KOK/"_dil"/("%s.js" % oz)
        if f.exists():
            t = f.read_text(encoding="utf-8")
            a, b = json.loads(t[t.index("=[") + 1:t.rindex("]") + 1])
            tr.update(a); en.update(b)
    return tr, en

def metin(doc):
    """Kapının taradığı katlanmış metin: yorumsuz kaynak, etiketler boşluk, sözlük kaçışı (\\") çözülür; ziyaretçiye basılan
    öznitelikler (meta content, aria-label, title, alt, placeholder) eklenir · KA22: tembel sözlüğün TR/EN değerleri de."""
    y = _yorumsuz(doc)
    oz = [a or b for a, b in _OZNITELIK.findall(y)]
    tr, en = _tembel(doc)
    soz = [v for v in list(tr.values()) + list(en.values()) if isinstance(v, str)]
    return katla(re.sub(r"<[^>]+>", " ", y.replace('\\"', '"') + " \n " + " \n ".join(soz)) + " \n " + " \n ".join(oz))

def _sozluk(doc):
    m = re.search(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S)
    if not m:
        return _tembel(doc)
    try:
        return json.loads(m.group(1)), json.loads(m.group(2))
    except ValueError:
        return {}, {}

def _bolge_en(parca, en):
    """Bölgedeki data-i18n / data-i18n-aria anahtarlarının EN değerleri (dil düğmesi onları basar)."""
    return [en[k] for k in re.findall(r'data-i18n(?:-aria)?="(k\d+)"', parca) if k in en]

def _bul(t, kalip, ad, yer):
    return ["%s (%s): …%s…" % (ad, yer, t[max(0, x.start() - 50):x.end() + 40]) for x in kalip.finditer(t)]

# · cevap türünde "ajan" muafiyeti (şef kararı (i), 27 Eyl)
# "ajan" müşteri yüzeyinde yasak (araç adı); cevap sayfalarında şu dört METİN TÜRÜ muaftır, çünkü değiştirmek ölçülen soruyu ya
# da başkasının sözünü değiştirmek olur: soru (ölçülmüş hedef/ek sorunun kendi metni, ölçüldüğü dilde) · slug (adresi) · olcum
# (vaka ölçüm satırı: sorgu metni, ham cevaptan birebir alıntı) · alinti (kaynağı adıyla anılan dış tanım: {"kaynak", "metin"},
# metin kaynağın adını taşır). Tür, metni basan üreticinin alanından gelir (kur_cevap.k51_muaf), serbest metin sezgisinden değil;
# kur_cevap listeyi tools/kur/cevap-k51-muaf.json'a da yazar (k51.py tek başına ve test aynı listeyle koşar).
# Muaf metnin içinde bile Recla'nın ÖZNESİ olduğu cümlede (cümle "Recla" ile başlıyor) "ajan" yine yasak.
MUAF_DOSYA = KOK/"tools"/"kur"/"cevap-k51-muaf.json"
# llms_bolum (şef 9ee1f5db, 5 Eki 07:2x · PR #130): /cevap/llms-txt… sayfası llms.txt'in bölüm ADLARINI birebir alıntılar
# (kur_cevap {llms_bolumler_tr/en}); llms.txt hakkimizda türüdür, "ajan" orada serbest. Öğeler YALNIZ kur_cevap'ın llms.txt'den
# okuduğu başlıklar (elle liste yok); her öğe llms.txt'te "## <ad>" satırı olmalı, yoksa muafiyet sorunu. Muaf konum YALNIZ
# başlıkların yer tutucunun bastığı tam birleşik listesi (", " ile, sıra aynı); tek başına bir bölüm adı ya da başka cümle muaf değil.
MUAF_TUR = ("soru", "slug", "olcum", "alinti", "llms_bolum")
LLMS_DOSYA = KOK/"llms.txt"
def llms_basliklari(yol=None):
    y = pathlib.Path(yol) if yol else LLMS_DOSYA
    return re.findall(r"^## (.+?)\s*$", y.read_text(encoding="utf-8"), re.M) if y.exists() else []

def muaf_oku(yol=None):
    y = pathlib.Path(yol) if yol else MUAF_DOSYA
    if not y.exists():
        return {}
    return json.loads(y.read_text(encoding="utf-8"))

def _cumleler(t):
    return [c.strip(" \n\t\"'([") for c in re.split(r"(?<=[.!?])\s+|\n+", t) if c.strip()]

def _muaf_metinleri(muaf):
    """(tür, katlanmış metin) listesi + muafiyet listesinin kendi sorunları (bilinmeyen tür · atıfsız alıntı · Recla özneli ajan)."""
    out, sorun = [], []
    for tur_, liste in (muaf or {}).items():
        if tur_.startswith("_"):
            continue
        if tur_ not in MUAF_TUR:
            sorun.append("ajan muafiyeti: bilinmeyen tür %r (yalnız %s)" % (tur_, " · ".join(MUAF_TUR)))
            continue
        if tur_ == "llms_bolum":
            basliklar = llms_basliklari()
            if not (isinstance(liste, list) and liste and all(isinstance(x, str) and x.strip() for x in liste)):
                sorun.append("ajan muafiyeti: llms_bolum başlık listesi değil: %r" % (liste,))
                continue
            yok = [x for x in liste if x not in basliklar]
            if yok:
                sorun.append("ajan muafiyeti: llms_bolum llms.txt'te '## ' başlığı değil: %r" % yok)
                continue
            out.append((tur_, katla(", ".join(liste))))
            continue
        for x in liste:
            if tur_ == "alinti":
                if not (isinstance(x, dict) and x.get("kaynak") and x.get("metin")):
                    sorun.append("ajan muafiyeti: alıntı {kaynak, metin} değil: %r" % (x,))
                    continue
                m = katla(x["metin"])
                if katla(x["kaynak"]) not in m:
                    sorun.append("ajan muafiyeti: atıfsız alıntı (kaynak %r metinde anılmıyor): …%s…" % (x["kaynak"], m[:80]))
                    continue
            else:
                if not isinstance(x, str) or not x.strip():
                    sorun.append("ajan muafiyeti: %s boş ya da metin değil" % tur_)
                    continue
                m = katla(x)
            for c in _cumleler(m):
                if AJAN[1].search(c) and re.match(r"recla(?![a-z0-9])", c):
                    sorun.append("ajan (Recla özneli, muafiyet geçmez · %s): …%s…" % (tur_, c[:90]))
            out.append((tur_, m))
    return out, sorun

# KONUM (denetçi 27 Eyl B1): muafiyet yalnız üreticinin o metni bastığı YERDE geçer. Bir geçiş muaf sayılır ancak
#   · kendi başına bir birim olarak duruyorsa: başı ve sonu etiket sınırında (bağlantı etiketi, tablo hücresi, <q>, başlık,
#     meta, JSON/JS dizge değeri) ya da cümle/iki nokta/ayraç sınırında; slug ise adresin "/" sonrasında,
#   · VE onu taşıyan cümlenin kalanı Recla'yı özne yapmıyorsa ("Recla …" ile başlamıyor) ve birinci çoğul kişi taşımıyorsa
#     ("biz/bizim/bize…", "-imiz/-umuz" iyelik, "-yoruz/-acağız" çekim).
# Karşı örnek: "Bizim de fenomenler için yapay zekâ ajanı hizmetimiz var." Muaf başlık başı cümlenin ortasında durur, geçmez.
_BLOK = re.compile(r"(?i)</?(?:p|li|ul|ol|td|th|tr|table|thead|tbody|h[1-6]|summary|details|div|section|article|header|footer|nav|main|"
                   r"title|head|body|html|br|hr|script|meta|link|figure|figcaption|blockquote|pre|dl|dt|dd|caption|form|label|button|"
                   r"input|select|option|textarea)\b[^>]*>")
_ETIKET_ = re.compile(r"<[^>]+>")
_BAS_SINIR, _SON_SINIR = set("\x01\x02\"(:[·|.!?;"), set("\x01\x02\"):]·|.,;!?#")   # başta: önceki cümlenin sonu da sınır
_BIZ = re.compile(r"(?<![a-z0-9])(?:biz|bizim|bize|bizi|bizde|bizden|bizce)(?![a-z0-9])|[a-z]{2,}(?:imiz|umuz)[a-z]{0,4}(?![a-z0-9])|"
                  r"[a-z]{2,}(?:yoruz|acagiz|ecegiz)(?![a-z0-9])|"
                  # şef 27 Eyl (B1): birinci çoğul geniş zaman "veririz · kurarız · yaparız · sunarız" (-ırız/-iriz/-urız/-ürüz/-arız/
                  # -eriz, katlanmış) ve olumsuzu (-mayız/-meyiz). Gövde en az iki harf: "biriz" (bir-iz) ve "deniz" yakalanmaz.
                  r"[a-z]{2,}(?:iriz|uruz|ariz|eriz|mayiz|meyiz)(?![a-z0-9])")

def isaretli(doc):
    """Konumlu katlanmış metin: blok etiket \x01, satır içi etiket \x02 (a · span · q · code …), öznitelik metinleri ayrı birim."""
    y = _yorumsuz(doc).replace('\\"', '"')
    oz = [a or b for a, b in _OZNITELIK.findall(y)]
    y = _ETIKET_.sub("\x02", _BLOK.sub("\x01", y))
    return katla(y + "\x01" + "\x01".join(oz))

def _cumle_sinir(T, s, e):
    """(baş, son): geçişi taşıyan cümle; sınır blok etiket, çift tırnak ya da nokta/ünlem/soru + boşluk."""
    b = s
    while b > 0 and T[b - 1] not in "\x01\"" and not (T[b - 1] == " " and b > 1 and T[b - 2] in ".!?"):
        b -= 1
    n = e
    while n < len(T) and T[n] not in "\x01\"" and not (T[n] in ".!?" and (n + 1 == len(T) or T[n + 1] in " \x01\x02")):
        n += 1
    return b, n

def _muaf_konumlari(T, metinler):
    """Muaf sayılan karakter konumları (bytearray) · konum ve cümle şartını geçen geçişler."""
    konum = [i for i, c in enumerate(T) if not (c.isspace() or c in "\x01\x02")]
    duz = "".join(T[i] for i in konum)
    sil = bytearray(len(T))
    for tur_, m in metinler:
        p = re.sub(r"\s+", "", m)
        if not p:
            continue
        i = duz.find(p)
        while i >= 0:
            s, e = konum[i], konum[i + len(p) - 1] + 1
            i = duz.find(p, i + 1)
            a = s - 1
            while a >= 0 and T[a] == " ":
                a -= 1
            z = e
            while z < len(T) and T[z] == " ":
                z += 1
            if tur_ == "slug":
                if not (s > 0 and T[s - 1] == "/" and (e == len(T) or not (T[e].isalnum() or T[e] == "-"))):
                    continue
            elif tur_ == "llms_bolum":                    # tam liste; kelime sınırı; Recla özneli ya da "biz"li cümlede geçmez
                if (s > 0 and T[s - 1].isalnum()) or (e < len(T) and T[e].isalnum()):
                    continue
                cb, cs = _cumle_sinir(T, s, e)
                if re.match(r"\s*recla(?![a-z0-9])", T[cb:s].replace("\x02", " ")) or _BIZ.search((T[cb:s] + " " + T[e:cs]).replace("\x02", " ")):
                    continue
            else:
                if not ((a < 0 or T[a] in _BAS_SINIR) and (z == len(T) or T[z] in _SON_SINIR or T[e - 1] in ".!?;:")):
                    continue
                cb, cs = _cumle_sinir(T, s, e)
                kalan = (T[cb:s] + " " + T[e:cs]).replace("\x02", " ")
                if re.match(r"\s*recla(?![a-z0-9])", T[cb:s].replace("\x02", " ")) or _BIZ.search(kalan):
                    continue
            for j in range(s, e):
                sil[j] = 1
    return sil

def _ajan(doc, muaf):
    metinler, sorun = _muaf_metinleri(muaf)
    T = isaretli(doc)
    sil = _muaf_konumlari(T, metinler) if metinler else bytearray(len(T))
    for x in AJAN[1].finditer(T):
        if not all(sil[j] for j in range(x.start(), x.end())):
            sorun.append("ajan (sayfa): …%s…" % T[max(0, x.start() - 50):x.end() + 40].replace("\x01", " ¶ ").replace("\x02", " "))
    return sorun

# Denetçi 27 Eyl E1: "Recla … kendi robotlarının kurduğu bir yapay zekâ ürünü" ilk desenden kaçıyordu (nesne Recla ürünü, ama
# "Recla'yı" yok). Cümlede Recla geçiyorsa: "robot… kurduğu/kurdu … ürün/Recla/şirket/marka" ve "robot… tarafından/robotlarca
# kuruldu". Nesnesi müşteri sitesi/sistemi olan ("GEO'yu müşteri sitesine kuran robot": robot fiilden sonra) ve öznesi PCS Yazılım
# olan geçer.
KURDU_ROBOT = (re.compile(r"robot\w*\s+(?:[a-z0-9']+\s+){0,2}?kur(?:dugu|dugunu|dugudur|dular|du|mus|muslar)(?![a-z])"
                          r"\s*(?:[a-z0-9']+\s+){0,3}?(?:urun|recla|sirket|marka)"),
               re.compile(r"robot\w*\s+tarafindan\s+kurul|robotlarca\s+kurul"))

def _kurdu(t, yer):
    out = []
    for kalip in KURDU_ROBOT:
        for x in kalip.finditer(t):
            cb = max(t.rfind(c, 0, x.start()) for c in ".!?;\n>") + 1
            cs = min([k for k in (t.find(c, x.end()) for c in ".!?;\n<") if k != -1] + [len(t)])
            cumle = t[cb:cs]
            if "recla" not in cumle or "pcs yazilim" in cumle:
                continue
            out.append("Recla'yı kurdu/kuruyor öznesi PCS Yazılım değil, robotlar (%s): …%s…" % (yer, t[max(0, x.start() - 60):x.end() + 20]))
    for x in KURDU.finditer(t):
        cumle_bas = max(t.rfind(c, 0, x.start()) for c in ".!?;:>\n") + 1
        cumle = t[cumle_bas:x.end()]
        if "pcs yazilim" in cumle or re.search(r"recla'?yi\s+kim\s+kurdu", x.group(0)):
            continue
        out.append("Recla'yı kurdu/kuruyor öznesi PCS Yazılım değil (%s): …%s…" % (yer, t[max(0, x.start() - 50):x.end() + 20]))
    return out

def _kanit(doc):
    """Yatırımcı kanıt bölümü: <section … id="kanit"> … </section>. (baş, son) ya da None."""
    m = re.search(r'<section\b[^>]*\bid="kanit"[^>]*>', doc)
    if not m:
        return None
    son = doc.find("</section>", m.end())
    return (m.start(), len(doc) if son < 0 else son + len("</section>"))

def _hero_sonu(doc):
    m = re.search(r'<section\b[^>]*class="[^"]*\bhero\b', doc)
    if not m:
        return None
    son = doc.find("</section>", m.end())
    return None if son < 0 else son + len("</section>")

def _kanit_paragrafi(t):
    """Kanıt bölümündeki "N robot" paragrafı: kadro + sayım kuralı + koşu birlikte (TR ya da EN)."""
    return (("kadro" in t or "crew" in t) and ("tek robot sayilir" in t or "count as one robot" in t)
            and ("kosu" in t or " runs" in t))

def sorunlar(doc, ad, muaf=None):
    """K51 ihlalleri (liste). Türü olmayan sayfa için boş liste: kapı koşmaz. muaf: cevap türünde "ajan" muafiyeti (yukarıda);
    verilmezse cevap türü tools/kur/cevap-k51-muaf.json'u okur, ana sayfa türünde muafiyet yok."""
    tr_ = tur(ad)
    if tr_ is None:
        return []
    s = []
    t = metin(doc)
    if tr_ == "robots":
        for a, kalip in GENEL:
            if a in ("Recla'yı kuran robot", "robotları kuruyor"):
                s += _bul(t, kalip, a, "sayfa")
        return s + _kurdu(t, "sayfa")
    for a, kalip in GENEL:
        s += _bul(t, kalip, a, "sayfa")
    s += _kurdu(t, "sayfa")
    if tr_ in ("ana", "cevap"):
        s += _bul(t, RAKAM[1], RAKAM[0], "sayfa")
        if tr_ == "cevap":
            s += _ajan(doc, muaf_oku() if muaf is None else muaf)
        else:
            s += _bul(t, AJAN[1], AJAN[0], "sayfa")
    elif tr_ == "yatirimci":
        _tr, en = _sozluk(doc)
        k = _kanit(doc)
        if k is None:
            s.append("yatırımcı: kanıt bölümü (<section id=\"kanit\">) yok; robot sayısının yeri ölçülemedi")
            k = (len(doc), len(doc))
        kanit = doc[k[0]:k[1]]
        kanit_k = set(re.findall(r'data-i18n(?:-aria)?="(k\d+)"', kanit))
        # Kanıt dışı: sözlük çıkarılır, yerine kanıt bölümüne ait OLMAYAN anahtarların TR/EN değerleri konur.
        disi = doc[:k[0]] + doc[k[1]:]
        disi = re.sub(r"var TR=\{.*?\}, EN=\{.*?\};", " ", disi, flags=re.S)
        disi_soz = [v for d in (_tr, en) for kk, v in d.items() if kk not in kanit_k]
        td = metin(disi + " \n " + " \n ".join(disi_soz))
        s += _bul(td, RAKAM[1], RAKAM[0], "kanıt bölümü dışı")
        # Kanıt bölümü: her "N robot" kendi paragrafında kadro + sayım kuralı + koşu ile.
        birimler = re.split(r"(?i)</p>|</li>|</summary>", kanit) + [en[x] for x in sorted(kanit_k) if x in en]
        for p in birimler:
            tp = metin(p)
            if RAKAM[1].search(tp) and not _kanit_paragrafi(tp):
                s += _bul(tp, RAKAM[1], "N robot kadro + sayım kuralı + koşu olmadan", "kanıt bölümü")
        # Üst bölüm: <head> + hero (başlık, açıklama, JSON-LD adı dahil) ve onların EN değerleri.
        hs = _hero_sonu(doc)
        if hs is None:
            s.append("yatırımcı: hero bölümü yok; üst bölüm ölçülemedi")
        else:
            ust = doc[:hs]
            s += _bul(metin(ust + " \n " + " \n ".join(_bolge_en(ust, en))), AJAN[1], AJAN[0], "üst bölüm")
    return s


# ——— sınama: her yasak ifade için kırmızı (DURMALI) · izinli bağlam için yeşil (GEÇMELİ) ———————————————————————————
_Y_TABAN = ('<html><head><title>Yatırımcı sayfası · üç adım, ölçülen sayılar · Recla</title></head><body>'
            '<section class="hero hero-y"><h1><span data-i18n="k1">@UST@</span></h1></section>'
            '<section class="bolum"><p><span data-i18n="k2">@ORTA@</span></p></section>'
            '<section class="bolum" id="kanit"><p class="robot"><span data-i18n="k3">@KANIT@</span></p></section>'
            '<script>var TR={"k1": "x", "k2": "y", "k3": "z"}, EN={"k1": "@UST_EN@", "k2": "@ORTA_EN@", "k3": "@KANIT_EN@"};</script>'
            '</body></html>')
_KANIT_TR = ("Bu üç adımı ve Recla'nın kendisini 832 robotluk bir kadro inşa ediyor (27 Eyl envanteri; aynı işin tekrarları tek "
             "robot sayılır: <a href=\"/robots#sayim-kurali\">sayım kuralı</a>; 1506 görev koşusu ayrı sayılır).")
_KANIT_EN = ("A crew of 832 robots builds these three steps and Recla itself (inventory of Sep 27; repeats of the same job count as "
             "one robot: counting rule; 1506 task runs counted separately).")
def _y(ust="Teknopark firmalarınıza müşteri getirmek için kurulan düzen: üç adım.", orta="Üç adım", kanit=_KANIT_TR,
       ust_en="A system built to bring customers: three steps.", orta_en="The three steps", kanit_en=_KANIT_EN):
    return (_Y_TABAN.replace("@UST_EN@", ust_en).replace("@ORTA_EN@", orta_en).replace("@KANIT_EN@", kanit_en)
            .replace("@UST@", ust).replace("@ORTA@", orta).replace("@KANIT@", kanit))
def _p(x):
    return "<html><body><p>%s</p></body></html>" % x

_LLMS_107 = "Örnek dosya: Recla'nınki /llms.txt adresinde; # Recla başlığı, bir özet ve %s adlı beş bölümden oluşuyor."
def _llms_coz(belge, muaf):
    """Sınama: "__LLMS__" → llms.txt başlıkları, "__LISTE__" → onların ", " birleşimi (yer tutucunun bastığı biçim)."""
    if muaf.get("llms_bolum") == "__LLMS__":
        muaf = dict(muaf, llms_bolum=llms_basliklari())
    return belge.replace("__LISTE__", ", ".join(llms_basliklari())), muaf
# (ad, sayfa adı, belge, kaçmaması gereken yasak ifade adı)
_MUAF_SINA = {"soru": ["Öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum?", "Fenomenler için yapay zekâ ajanı",
                      "fenomenler için yapay zekâ ajanı: DM'leri ve iş birliği tekliflerini kim otomatikleştirir"],
              "slug": ["ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum"],
              "olcum": ["AI ajan kurma hizmeti"],
              "alinti": [{"kaynak": "IBM", "metin": "IBM yapay zekâ ajanını, görevi kendi başına yapan sistem diye tanımlıyor (IBM, What are AI agents)."}]}
KIRMIZI = [
    ("ana: 'Üç robot sırayla çalışır' (main öncesi)", "index.html", _p("Üç robot sırayla çalışır: biri kaçağı teşhis eder."), "üç robot"),
    ("ana: '3 robotu çalıştırıyorum'", "index.html", _p("16 sistemi kurdum, 3 robotu çalıştırıyorum."), "üç robot"),
    ("ana: büyük harf 'ÜÇ ROBOT' (katlama)", "index.html", _p("ÜÇ ROBOT"), "üç robot"),
    ("ana: EN 'Three robots work in sequence' (sözlükte)", "index.html",
     '<p data-i18n="k1">x</p><script>var TR={"k1": "x"}, EN={"k1": "Three robots work in sequence."};</script>', "three robots"),
    ("cevap: \"Recla'nın üç robotu var\" (#75 cevap-ek 102)", "cevap/yapay-zeka-ile-satis-otomasyonu-nasil-kurulur.html",
     _p("Recla&#39;nın üç robotu var: teşhis ve teklif robotu, kurulum robotu."), "Recla'nın üç robotu"),
    ("cevap: \"Recla’nın üç robotunda\" (kesme U+2019)", "cevap/x.html", _p("Recla’nın üç robotunda bugün on altı sistem kurulu."),
     "Recla'nın üç robotu"),
    ("hakkımızda: 'Denetçi üç robotluk kadroda sayılmaz'", "hakkimizda.html", _p("Denetçi üç robotluk kadroda sayılmaz."), "üç robotluk kadro"),
    ("ana: 'Üç hizmet hattı sırayla çalışır' (#78)", "index.html", _p("Üç hizmet hattı sırayla çalışır."), "hizmet hattı"),
    ("ana: 'Hizmet hatları, canlı' (çoğul)", "index.html", _p("Hizmet hatları, canlı"), "hizmet hattı"),
    ("yatırımcı: EN 'three service lines' (orta bölüm sözlüğü)", "yatirimci.html", _y(orta_en="Three service lines, the same three steps"),
     "service line"),
    ("ana: 'yapay zekâ ajanı' (araç adı)", "index.html", _p("Recla'nın yapay zekâ ajanı teşhis eder."), "ajan"),
    ("ana: 'ajanlarımız' (ek almış gövde)", "index.html", _p("Ajanlarımız işini yapar."), "ajan"),
    ("yatırımcı: hero'da 'ajan'", "yatirimci.html", _y(ust="Kurulan düzen: yapay zekâ ajanları."), "ajan"),
    ("llms.txt: \"Recla'yı kuran robotlar\" (main llms.txt:19)", "llms.txt",
     "- [Kadro](https://recla.app/robots): Recla'yı kuran robotlar, asistan robotları ve sistemleri.", "Recla'yı kuran robot"),
    ("hakkımızda: \"Recla'yı Recla'nın robotları kuruyor\"", "hakkimizda.html", _p("Recla’yı Recla’nın robotları kuruyor."), "robotları kuruyor"),
    ("llms.txt: 'Robotlar sırayla çalışır' (main llms.txt:7)", "llms.txt",
     "Recla'nın işlerini robotları yapıyor. Robotlar sırayla çalışır: biri kaçağı teşhis eder.", "Robotlar sırayla çalışır"),
    ("hakkımızda: \"Recla'yı robotlar kurdu\" (özne PCS Yazılım değil)", "hakkimizda.html", _p("Recla'yı robotlar kurdu."), "Recla'yı kurdu"),
    ("ana: sayaç '<b data-sayac>832</b> <span>robot' (#78)", "index.html",
     '<span><b data-sayac>832</b> <span data-i18n="k6">robot (27 Eyl · 1506 görev koşusu)</span></span>', "rakamlı robot sayısı"),
    ("ana: 'kadro envanteri 832 robot sayıyor' (#78 Recla cümlesi)", "index.html",
     _p("16 sistemi kurdum; kadro envanteri 832 robot sayıyor (1506 görev koşusu)."), "rakamlı robot sayısı"),
    ("cevap: '1.244 robot' (binlik ayraç)", "cevap/x.html", _p("Kadroda 1.244 robot var."), "rakamlı robot sayısı"),
    ("yatırımcı: başlıkta '832 robot' (#78)", "yatirimci.html",
     _y().replace("üç adım, ölçülen", "832 robot, ölçülen"), "rakamlı robot sayısı"),
    ("yatırımcı: hero'da 'kadroda 832 robot (1506 görev koşusu)' (#78)", "yatirimci.html",
     _y(ust="Kurulan düzen: kadroda 832 robot (1506 görev koşusu), üç adım."), "rakamlı robot sayısı"),
    ("yatırımcı: EN hero '832 robots in the crew' (sözlükte)", "yatirimci.html",
     _y(ust_en="A system built: 832 robots in the crew (1506 task runs)."), "rakamlı robot sayısı"),
    ("yatırımcı: orta bölüm rozeti '832 robot · 16 kurulu sistem' (#78)", "yatirimci.html",
     _y(orta="Üç adım 832 robot · 16 kurulu sistem"), "rakamlı robot sayısı"),
    ("yatırımcı: kanıt bölümünde kuralsız ve koşusuz '832 robot'", "yatirimci.html",
     _y(kanit="Süreç kanıtım var: 832 robot."), "N robot kadro + sayım kuralı + koşu olmadan"),
    ("yatırımcı: kanıt bölümü EN'de kuralsız '832 robots'", "yatirimci.html",
     _y(kanit_en="I have process proof: 832 robots."), "N robot kadro + sayım kuralı + koşu olmadan"),
    ("/robots: h1 \"Recla’yı Recla’nın robotları kuruyor.\" (main kur_r.py:450)", "robots.html",
     '<h1 class="giris"><span data-i18n="k1">Recla’yı Recla’nın robotları kuruyor.</span></h1>', "robotları kuruyor"),
    ("/robots: aynı h1, kurdu ailesi gerekçesi (özne robotlar)", "robots.html",
     '<h1 class="giris"><span data-i18n="k1">Recla’yı Recla’nın robotları kuruyor.</span></h1>', "Recla'yı kurdu"),
    ("/robots: meta \"Recla’yı kuran robotlar, asistan robotları …\" (main kur_r.py:780)", "robots.html",
     '<meta name="description" content="Recla’yı kuran robotlar, asistan robotları ve sistemleri diskten ve kayıttan sayıldı.">', "Recla'yı kuran robot"),
    ("/robots/kadro: JSON-LD \"Recla’yı kuran robotların …\" (main kur_r.py:919)", "robots/kadro/index.html",
     '<script type="application/ld+json">{"description":"Recla’yı kuran robotların ve kullandıkları araçların tam listesi"}</script>', "Recla'yı kuran robot"),
    ("/robots: 'Recla’yı robotlar kurdu' (özne PCS Yazılım değil)", "robots.html", _p("Recla’yı robotlar kurdu."), "Recla'yı kurdu"),
    ("yatırımcı: kanıt bölümü yok (id=\"kanit\" düştü)", "yatirimci.html", _y().replace(' id="kanit"', ""), "kanıt bölümü"),
    # · cevap türü "ajan" muafiyeti (şef kararı (i), 27 Eyl): Recla özneli cümle muaf değil
    ("cevap: 'Recla bir ajan sunar' (Recla özneli, muaf listesi dolu)", "cevap/x.html", _p("Recla bir ajan sunar."), "ajan", _MUAF_SINA),
    ("cevap: \"Recla'nın ajanı DM'lere cevap verir\" (Recla özneli)", "cevap/x.html", _p("Recla'nın ajanı DM'lere cevap verir."), "ajan", _MUAF_SINA),
    ("cevap: 'Recla bugün bir ajan sunmuyor' (olumsuz da Recla özneli)", "cevaplar.html", _p("Recla bugün bir ajan sunmuyor."), "ajan", _MUAF_SINA),
    ("cevap: muaf soru dışında serbest 'yapay zekâ ajanı' (türü yok)", "cevap/x.html",
     _p("Öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum? Yapay zekâ ajanı listeyi hazırlar."), "ajan", _MUAF_SINA),
    ("cevap: soru diye bildirilen Recla özneli cümle (muafiyet geçmez)", "cevap/x.html", _p("Recla bir ajan sunar mı?"),
     "ajan", {"soru": ["Recla bir ajan sunar mı?"]}),
    ("cevap: atıfsız alıntı (kaynak adı metinde yok)", "cevap/x.html", _p("Yapay zekâ ajanı görevi kendi başına yapar."),
     "ajan", {"alinti": [{"kaynak": "IBM", "metin": "Yapay zekâ ajanı görevi kendi başına yapar."}]}),
    ("cevap: bilinmeyen muafiyet türü ('genel')", "vaka/recla-geo/index.html", _p("Yapay zekâ ajanı."),
     "ajan", {"genel": ["Yapay zekâ ajanı."]}),
    ("vaka: muaf listesi boşken ölçüm satırı 'AI ajan kurma hizmeti'", "vaka/recla-geo/index.html", _p("31 AI ajan kurma hizmeti hayır"), "ajan", {}),
    # · denetçi 27 Eyl B1: muafiyet konuma bakar (muaf metin Recla'nın / bizim cümlemizin içinde geçmez)
    ("cevap: 'Bizim de fenomenler için yapay zekâ ajanı hizmetimiz var.' (muaf parça cümle içinde)", "cevap/x.html",
     _p("Bizim de fenomenler için yapay zekâ ajanı hizmetimiz var."), "ajan", _MUAF_SINA),
    ("cevap: aynı cümle, muaf parça bağlantı etiketinde (cümle 'bizim')", "cevap/x.html",
     _p('Bizim de <a href="/cevap/x">fenomenler için yapay zekâ ajanı</a> hizmetimiz var.'), "ajan", _MUAF_SINA),
    ("cevap: 'Hizmetimiz: fenomenler için yapay zekâ ajanı.' (sınırda ama cümle 'hizmetimiz')", "cevap/x.html",
     _p("Hizmetimiz: fenomenler için yapay zekâ ajanı."), "ajan", _MUAF_SINA),
    ("cevap: \"Recla'nın sunduğu: fenomenler için yapay zekâ ajanı.\" (cümle Recla özneli)", "cevap/x.html",
     _p("Recla'nın sunduğu: fenomenler için yapay zekâ ajanı."), "ajan", _MUAF_SINA),
    ("vaka: 'Biz AI ajan kurma hizmeti veriyoruz.' (ölçüm parçası cümle içinde)", "vaka/recla-geo/index.html",
     _p("Biz AI ajan kurma hizmeti veriyoruz."), "ajan", _MUAF_SINA),
    # şef 27 Eyl (B1): birinci çoğul geniş zaman (72ea9a9'da üçü de GEÇİYORDU)
    ("cevap: 'Hizmet olarak veririz: fenomenler için yapay zekâ ajanı.' (geniş zaman)", "cevap/x.html",
     _p("Hizmet olarak veririz: fenomenler için yapay zekâ ajanı."), "ajan", _MUAF_SINA),
    ("cevap: 'Sunarız: fenomenler için yapay zekâ ajanı.'", "cevap/x.html", _p("Sunarız: fenomenler için yapay zekâ ajanı."), "ajan", _MUAF_SINA),
    ("cevap: 'Kurmayız ama önerisi: fenomenler için yapay zekâ ajanı.' (olumsuz geniş zaman)", "cevap/x.html",
     _p("Kurmayız ama önerisi: fenomenler için yapay zekâ ajanı."), "ajan", _MUAF_SINA),
    ("cevap: slug adres dışında düz metinde", "cevap/x.html",
     _p("Bizim adresimiz ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum olarak kaldı."), "ajan", _MUAF_SINA),
    # · öz-denetim 27 Eyl C6: örtük üç robot ("biri … biri … biri"), K51 kalıbı "üç adım"
    ("cevap: 'biri kaçağı teşhis eder, biri kurar, biri takip eder' (108 c24, 72ea9a9'da geçiyordu)", "cevap/x.html",
     _p("Bu işi yazılım robotları yapar: biri kaçağı teşhis eder, biri kaçağı kapatacak sistemi kurar, biri gelen müşteriyi takip eder."), "biri … biri … biri"),
    ("cevap: EN 'one diagnoses the leak, one builds …, one follows up …' (sözlükte)", "cevap/x.html",
     '<p data-i18n="c1">x</p><script>var TR={"c1": "x"}, EN={"c1": "Robots do this work: one diagnoses the leak, one builds the system that closes it, one follows up with incoming customers."};</script>',
     "one … one … one"),
    # · denetçi 27 Eyl E1: nesnesi Recla ürünü olan "robotların kurduğu"
    ("cevap: 'Recla … kendi robotlarının kurduğu bir yapay zekâ ürünü' (103:19, 9d2a64e'de geçiyordu)", "cevap/x.html",
     _p("Recla kendini ajans diye değil, kendi robotlarının kurduğu bir yapay zekâ ürünü diye tanıtıyor."), "Recla'yı kurdu"),
    ("cevap: 'Recla, robotların kurduğu bir üründür.'", "cevap/x.html", _p("Recla, robotların kurduğu bir üründür."), "Recla'yı kurdu"),
    ("cevap: 'Recla robotlar tarafından kuruldu.'", "cevap/x.html", _p("Recla robotlar tarafından kuruldu."), "Recla'yı kurdu"),
    ("ana: 'Recla, robotlarca kurulmuş bir üründür.'", "index.html", _p("Recla, robotlarca kurulmuş bir üründür."), "Recla'yı kurdu"),
    # · llms_bolum muafiyeti (şef 9ee1f5db, 5 Eki 07:2x): "__LLMS__" sınama anında llms.txt başlıklarıyla çözülür (sina())
    ("cevap: llms_bolum dolu, aynı sayfada düz 'Recla bir yapay zekâ ajanıdır.'", "cevap/x.html",
     _p(_LLMS_107 % "__LISTE__") + _p("Recla bir yapay zekâ ajanıdır."), "ajan", {"llms_bolum": "__LLMS__"}),
    ("cevap: llms_bolum'da llms.txt'te olmayan bölüm adı 'Yapay zekâ ajanları'", "cevap/x.html",
     _p(_LLMS_107 % "Teşhis, Yapay zekâ ajanları"), "ajan muafiyeti", {"llms_bolum": ["Teşhis", "Yapay zekâ ajanları"]}),
    ("cevap: bölüm adı tek başına (tam liste değil) düz cümlede", "cevap/x.html",
     _p("Sitede geliştiriciler ve yapay zekâ ajanları için ayrı bir sayfa var."), "ajan", {"llms_bolum": "__LLMS__"}),
    ("cevap: tam liste 'biz'li cümlede", "cevap/x.html",
     _p("Bizim dosyamız __LISTE__ bölümlerinden oluşur."), "ajan", {"llms_bolum": "__LLMS__"}),
]
YESIL = [
    ("ana: K51 kalıbı 'Recla üç adımda çalışır …'", "index.html",
     _p("Recla üç adımda çalışır: önce kaçağı teşhis eder, sonra kaçağı kapatan sistemi kurar, sonra gelen müşteriyi takip eder.")),
    ("ana: Recla kalıbı '16 sistem kurdum; nasıl çalıştıkları kadro sayfasında'", "index.html",
     _p("511 kaydın hepsini karta döktüm. 16 sistem kurdum; nasıl çalıştıkları <a href=\"/robots\">kadro sayfasında</a>.")),
    ("ana: sayaç '3 adım'", "index.html", '<span><b data-sayac>3</b> <span data-i18n="k6">adım</span></span>'),
    ("ana: 'Ajanslardan yandım.' (ajans, araç adı değil)", "index.html", _p("Ajanslardan yandım.")),
    ("ana: 'ajanda' (gündem)", "index.html", _p("Haftalık ajanda paylaşılır.")),
    ("ana: 'hizmet hatası' (hata, hat değil)", "index.html", _p("Bir hizmet hatası olursa yazılı bildirilir.")),
    ("ana: '6. Robot' (numaralı robotun adı)", "index.html", _p("6. Robot zamanla açıklanacak.")),
    ("ana: yorumdaki '0 robot' (sayaç betiği notu)", "index.html", '<script>/* Küçük sayı sayılmaz: "0 robot" */</script>'),
    ("ana: 'Robotlar işletmende … seçip kurar' (sayı ve adım yok)", "index.html",
     _p("Robotlar işletmende parayı getiren tek projeyi seçip kurar.")),
    ("ana: 'Recla bunu kendi sitesinde kurdu' (nesne Recla değil)", "index.html", _p("Recla bunu kendi sitesinde kurdu.")),
    ("hakkımızda: \"Recla'yı PCS Yazılım kurdu; Recla'yı robotları inşa ediyor ve çalıştırıyor.\"", "hakkimizda.html",
     _p("Recla'yı PCS Yazılım kurdu; Recla'yı robotları inşa ediyor ve çalıştırıyor.")),
    ("hakkımızda: başlık \"Recla'yı kim kurdu, nasıl çalışır\" (soru)", "hakkimizda.html",
     "<title>Hakkımızda · Recla'yı kim kurdu, nasıl çalışır · Recla</title>"),
    ("llms.txt: \"Recla'yı inşa eden robotlar\"", "llms.txt", "- [Kadro](https://recla.app/robots): Recla'yı inşa eden robotlar, asistan robotları ve sistemleri."),
    ("yatırımcı: K51 kalıbı (başlık üç adım · kanıt bölümünde 832 robotluk kadro + kural + koşu, TR/EN)", "yatirimci.html", _y()),
    ("yatırımcı: pazar tablosu 'Küresel yapay zekâ ajanı pazarı' (üst bölüm dışı, dış kaynak adı)", "yatirimci.html",
     _y(orta="Küresel yapay zekâ ajanı pazarı")),
    ("/robots: '832 robot (tepede 2 · adlı 22 …)' + h1 kalıbı 'inşa ediyor' (N robot izinli; kapı yalnız kurdu ailesini tarar)", "robots.html",
     _p("832 robot (tepede 2 · adlı 22 · ordu 5 · görev adıyla 802 · numaralı 1). Recla’yı Recla’nın robotları inşa ediyor.")),
    ("/robots: \"Recla’yı PCS Yazılım kurdu.\" (özne PCS Yazılım)", "robots.html", _p("Recla’yı PCS Yazılım kurdu.")),
    ("/robots: açıklama \"Recla’yı inşa eden robotlar, asistan robotları …\"", "robots.html",
     '<meta name="description" content="Recla’yı inşa eden robotlar, asistan robotları ve sistemleri diskten ve kayıttan sayıldı.">'),
    ("/robots/kadro: açıklama 'Recla’yı inşa eden robotların …'", "robots/kadro/index.html",
     '<meta name="description" content="Recla’yı inşa eden robotların ve kullandıkları araçların tam listesi.">'),
    ("/robots/kadro: 'onar-3 robotu' (görev adı, izinli yüzey)", "robots/kadro/index.html", _p("onar-3 robotu")),
    ("günlük: 'Denetçi de kadroda adlı robot olarak sayılır' (kapı koşmaz)", "robots/organizasyon/log/index.html",
     _p("Denetçi de kadroda adlı robot olarak sayılır.")),
    # · cevap türü "ajan" muafiyeti: soru metni · slug · ölçüm satırı · atıflı alıntı geçer
    ("cevap: ölçülmüş soru metni 'Öğrenciyim, yapay zekâ ajanlarıyla …' (soru, bağlantı metni olarak da)", "cevap/x.html",
     _p('<a href="/cevap/ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum">Öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum?</a>'), _MUAF_SINA),
    ("cevap: JSON-LD adresindeki slug", "cevap/x.html",
     '<script type="application/ld+json">{"url":"https://recla.app/cevap/ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum"}</script>', _MUAF_SINA),
    ("vaka: ölçüm satırı 'AI ajan kurma hizmeti' (tabloda hücre)", "vaka/recla-geo/index.html",
     "<table><tr><td>31</td><td>AI ajan kurma hizmeti</td><td>hayır</td></tr></table>", _MUAF_SINA),
    ("cevap: atıflı alıntı (IBM; bağlantı etiketi boşluğa iner)", "cevap/x.html",
     _p('IBM yapay zekâ ajanını, görevi kendi başına yapan sistem diye tanımlıyor (<a href="https://www.ibm.com/">IBM, What are AI agents</a>).'), _MUAF_SINA),
    ("cevap: 'Ajanslardan yandım' (ajans, muafiyet gerekmez)", "cevap/x.html", _p("Ajanslardan yandım."), {}),
    ("cevap: 'Birinci adımda biri seni arar.' (tek 'biri', sayım değil)", "cevap/x.html", _p("Teşhis için biri seni bir kez arar; cevap yoksa bir hatırlatma gelir."), {}),
    # B1 yanlış pozitif karşı örnekleri: sonu -iz ama birinci çoğul çekim değil
    ("cevap: 'Deniz kıyısındaki işletme sorar: fenomenler için yapay zekâ ajanı.' (deniz)", "cevap/x.html",
     _p("Deniz kıyısındaki işletme sorar: fenomenler için yapay zekâ ajanı."), _MUAF_SINA),
    ("cevap: 'Soru şu, biriz ya da değiliz değil: fenomenler için yapay zekâ ajanı.' (biriz · değiliz)", "cevap/x.html",
     _p("Soru şu, biriz ya da değiliz değil: fenomenler için yapay zekâ ajanı."), _MUAF_SINA),
    ("cevap: başlık başı '<title>Fenomenler için yapay zekâ ajanı: DM ve iş birliği · Recla</title>'", "cevap/x.html",
     "<html><head><title>Fenomenler için yapay zekâ ajanı: DM ve iş birliği · Recla</title></head><body></body></html>", _MUAF_SINA),
    ("vaka: ölçüm hücresinde sorgu 'fenomenler için yapay zekâ ajanı: DM'leri …'", "vaka/recla-geo/index.html",
     "<table><tr><td>3</td><td>fenomenler için yapay zekâ ajanı: DM'leri ve iş birliği tekliflerini kim otomatikleştirir</td></tr></table>", _MUAF_SINA),
    ("cevap: sözlükte soru değeri (JS dizge)", "cevap/x.html",
     '<script>var TR={"c1": "Öğrenciyim, yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum?"}, EN={"c1": "x"};</script>', _MUAF_SINA),
    ("cevap: 'Recla, robotlarının inşa ettiği bir yapay zekâ ürünü.' (E1 kalıbı)", "cevap/x.html",
     _p("Recla kendini ajans diye değil, kendi robotlarının inşa ettiği bir yapay zekâ ürünü diye tanıtıyor."), {}),
    ("cevap: \"Recla'da GEO'yu müşteri sitesine kuran robot henüz hazır değil.\" (nesne müşteri sitesi)", "cevap/x.html",
     _p("Recla'da GEO'yu müşteri sitesine kuran robot henüz hazır değil."), {}),
    ("cevap: 'PCS Yazılım 2021'de kuruldu; Recla onun ürünü, robotları onu inşa ediyor.'", "cevap/x.html",
     _p("PCS Yazılım 2021'de kuruldu; Recla onun ürünü, robotları onu inşa ediyor."), {}),
    ("cevap: \"Recla'nın robotları müşterinin sitesinde sistemi kurdu.\" (nesne sistem)", "cevap/x.html",
     _p("Recla'nın robotları müşterinin sitesinde sistemi kurdu."), {}),
    ("cevap: llms_bolum: 107 cümlesi TR + EN '(in Turkish: …)' tam listeyle", "cevap/x.html",
     _p(_LLMS_107 % "__LISTE__") + '<p data-i18n="c1">x</p><script>var TR={"c1": "x"}, EN={"c1": "It has five sections (in Turkish: __LISTE__)."};</script>',
     {"llms_bolum": "__LLMS__"}),
]

def sina():
    """Dönüş: [{tur, ad, beklenen, sonuc, sorun}] · kırmızıda sonuç DURDU ve beklenen ad sorunlarda olmalı; yeşilde GEÇTİ."""
    out = []
    for x_ in KIRMIZI:
        ad, sayfa, belge, beklenen = x_[:4]
        belge, m_ = _llms_coz(belge, x_[4] if len(x_) > 4 else {})
        s = sorunlar(belge, sayfa, m_)
        tutan = any(x.startswith(beklenen) or beklenen in x.split(" (")[0] for x in s)
        out.append({"tur": "kırmızı", "ad": ad, "sayfa": sayfa, "beklenen": beklenen,
                    "sonuc": "DURDU" if s else "KAÇTI", "tutan": tutan, "sorun": s[:3]})
    for x_ in YESIL:
        ad, sayfa, belge = x_[:3]
        belge, m_ = _llms_coz(belge, x_[3] if len(x_) > 3 else {})
        s = sorunlar(belge, sayfa, m_)
        out.append({"tur": "yeşil", "ad": ad, "sayfa": sayfa, "sonuc": "GEÇTİ" if not s else "DURDU", "sorun": s[:3]})
    return out

def varsayilan_dosyalar():
    # KA22: canlı (magician) sayfa yolları; eski adlar old/ arşivinde (yayında noindex) ve bu kapının kapsamı dışında
    kume = ["index.html", "yatirimci/index.html", "hakkimizda/index.html", "llms.txt", "robots/index.html", "robots/kadro/index.html"]
    kume += sorted(p.relative_to(KOK).as_posix() for p in (KOK/"cevap").glob("*/index.html"))
    kume += ["cevaplar/index.html", "vaka/recla-geo/index.html"]
    return [k for k in kume if (KOK/k).exists()]

if __name__ == "__main__":
    arg = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--sina" in sys.argv:
        r = sina()
        if "--json" in sys.argv:
            print(json.dumps(r, ensure_ascii=False))
        else:
            for x in r:
                print("%-6s %-8s %s%s" % (x["sonuc"], x["tur"], x["ad"], "" if x.get("tutan", True) else "  [BEKLENEN GEREKÇE YOK: %s]" % x["beklenen"]))
        kalan = sum(1 for x in r if (x["tur"] == "kırmızı" and (x["sonuc"] != "DURDU" or not x["tutan"])) or (x["tur"] == "yeşil" and x["sonuc"] != "GEÇTİ"))
        print("kırmızı %d · yeşil %d · kalan %d" % (len(KIRMIZI), len(YESIL), kalan))
        sys.exit(1 if kalan else 0)
    dosyalar = arg or varsayilan_dosyalar()
    durdu = 0
    for f in dosyalar:
        p = pathlib.Path(f)
        ad = p.resolve().relative_to(KOK).as_posix() if p.resolve().is_relative_to(KOK) else f
        s = sorunlar((p if p.is_absolute() else KOK/p).read_text(encoding="utf-8"), ad)
        if s:
            durdu += 1
            print("DURDU  %s: %d yerde · %s" % (ad, len(s), " | ".join(s[:4])))
        else:
            print("GEÇTİ  %s (%s)" % (ad, tur(ad) or "K51 sayfası değil"))
    print("sayfa %d · durdu %d" % (len(dosyalar), durdu))
    sys.exit(1 if durdu else 0)
