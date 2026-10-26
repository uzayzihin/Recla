# -*- coding: utf-8 -*-
"""İşletme-bağımsız portal üreticisi · recla.app/<işletme> (Portföy portal robotu · şef 9a1767'nin işçisi · 28 Eyl 2026).

Kullanıcı (28 Eyl 01:3x): 25-CANLI-PLAN "Portallar recla.app/<işletme>" tablosu, 11 portal. Sıra (17-UCUSTA:444; ders lX9YlG3M
"you can only automate what you can already do manually" · UXM1QkBn "If it proves the outcome, then we'll decide whether to
expand"): ilk portalın ikinci elle koşusu → işletme-bağımsız üretici → portföy. kur_musteri.py'nin kilitli beş sayfalı
portalları bu üreticinin DEĞİL; yalnız kendi imzasını taşıyan ya da hiç olmayan <yol>/index.html'i yazar.

KAYNAK (kodda işletmeye özgü hiçbir sabit yok; hepsi karttan):
  $RECLA_OLCUM_KOK/Robotlar/motor/musteri_defteri.py --json   → kart listesi (ad · dosya · şirket)
  kart dosyası (Alan | Değer | Kaynak tablosu)                 → yol, başlık, kim, durum, sıradaki
  $RECLA_OLCUM_KOK/Bilinc/recla/<kart adı>/*.md (varsa)       → çalışma satırları (Konu | Durum | Kaynak) + plan tablosu (# | Adım)
Yol: kartın "Portal" satırındaki recla.app/<yol>; yoksa kart adı. Başlık: kartta ya da çalışma dosyasında aynı hücrede
recla.app/<yol> ile birlikte geçen başlık "…" / başlıkta "…"; yoksa "<ad> · yapay zekâ görünürlüğü durumu".
Bölüm yalnız olgusu varsa basılır (uydurma yok): kim · başlangıç ölçümü · bulunan açıklar · durum · sıradaki adımlar.

OLGU SÜZGECİ (segment segment; hücre " · " / "; " / ". " ile, parantez ve tırnak dışında bölünür): ████, iç yol / dosya atfı,
iç iş dili (robot · çip · şef · fiş · portföy · kullanıcı …), araç adı, kişi adı (kartın karar verici · kurucu · sahip · iletişim
satırlarından), e-posta, telefon, "ölçülmedi" taşıyan segment düşer; iç kodlar (q12 · B4 · P3 · (K48)) silinir; tırnak içindeki
em/en dash "-" olur (kapı: em dash 0).

KAPILAR (biri düşerse HİÇBİR dosya yazılmaz): noindex,nofollow (mevcut portallarla aynı) · tek h1 · üretici imzası · sayfadaki her
rakam dizisi kaynak metinde var (sabit sayı 0) · sayi_iddia_kapisi (motor) RET 0 · kişi adı 0 · e-posta 0 · telefon 0 · fiyat 0 ·
iç yol 0 · em dash 0 · kodda işletme adı 0 · kur_ortak (css · çip · ölü CSS).
Site haritasına, llms.txt'e yazılmaz; başka sayfadan bağlantı verilmez (test/portal-uretici.test.mjs ölçer).

python3 tools/kur/kur_portal.py                 # kartı olan, yolu başka üreticinin olmayan bütün işletmeler
python3 tools/kur/kur_portal.py <kart adı>…     # yalnız bu kart(lar)
python3 tools/kur/kur_portal.py --liste          # kart → yol → basılacak bölümler (yazmaz)
python3 tools/kur/kur_portal.py --sina           # kırmızı/yeşil (geçici dizinde; depoya yazmaz)
"""
import os, sys, re, json, html, pathlib, tempfile, subprocess, importlib.util
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_ortak as O
import tek_dil
from kur_ortak import _OLCUM_KOK, DEPO, ust, kafa, css_kapisi, cip_kapisi, sayfa_ayikla

HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
BUGUN = "2100-01-01"          # defter "bugun" vermezse gelecek tarih süzgeci kapanmaz, yalnız yıl sınırı kalır
DEFTER = _OLCUM_KOK / "Robotlar" / "motor" / "musteri_defteri.py"
SAYI_KAPISI = _OLCUM_KOK / "Robotlar" / "motor" / "sayi_iddia_kapisi.py"
CALISMA_KOK = _OLCUM_KOK / "Bilinc" / "recla"
ROBOTS = "noindex,nofollow"
IMZA = '<meta name="recla-uretici" content="kur_portal">'
HARIC = pathlib.Path(__file__).resolve().parent / "portal-haric.json"     # sahibi başka robot olan yollar (gerekçeli)


class Durdu(SystemExit):
    """Kapı düştü. Hiçbir dosya yazılmadı."""


def dur(m):
    raise Durdu("kur_portal: " + m + " · BASILMADI")


def esc(s):
    return html.escape(s, quote=False)


def attr(s):
    return html.escape(s, quote=True)


_KATLA = str.maketrans("ÇĞIİÖŞÜÂÎÛçğıöşüâîû", "cgiiosuaiucgiosuaiu")


def katla(s):
    """Recla/CLAUDE.md §2: karşılaştırma iki tarafta da katlanmış uzayda."""
    return s.translate(_KATLA).lower()


# ─── Kaynak okuma ────────────────────────────────────────────────────────────────────────────────────────────────────
def defter():
    try:
        r = subprocess.run([sys.executable, str(DEFTER), "--json"], capture_output=True, text=True, timeout=120)
        d = json.loads(r.stdout)
        return [dict(k, bugun=d["bugun"]) for k in d["kart"]]
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as e:
        dur("müşteri defteri okunamadı (%s)" % e.__class__.__name__)


def tablo_satirlari(metin):
    """Anahtar | Değer | Kaynak tablolarının satırları: [(anahtar, [değer, kaynak])]. Hücre içinde "|" geçerse (site başlığı)
    fazla hücreler değere birleşir: sütun sayısı tablonun başlık satırından."""
    out = []
    for t in tablolar(metin):
        n = len(t[0])
        for h in t[1:]:
            if n >= 3 and len(h) > n:
                h = [h[0], " | ".join(h[1:len(h) - n + 2])] + h[len(h) - n + 2:]
            if len(h) >= 2:
                out.append((h[0], h[1:]))
    return out


def tablolar(metin):
    """Ardışık tablo satırı blokları: [[hücreler], …] (ilk satır başlık)."""
    bloklar, cur = [], []
    for l in metin.splitlines() + [""]:
        if l.startswith("|"):
            if not re.match(r"^\|[\s:|-]+\|$", l.strip()):
                cur.append([c.strip() for c in l.strip().strip("|").split("|")])
        elif cur:
            bloklar.append(cur)
            cur = []
    return bloklar


class Kaynak:
    """Tek işletmenin kaynak metinleri. Kart + (varsa) çalışma dizininin *.md dosyaları. Okunan her metin `ham`a eklenir:
    sayı kapısı sayfadaki rakamları bu havuzda arar."""

    def __init__(self, kart, kok=_OLCUM_KOK, calisma_kok=None):
        self.kart = kart
        self.ad = kart["ad"]
        try:
            self.kart_metni = (pathlib.Path(kok) / kart["dosya"]).read_text(encoding="utf-8")
        except OSError:
            dur("%s: kart dosyası okunamadı" % self.ad)
        self.calisma, self.sorular, tsv = {}, [], []
        d = pathlib.Path(calisma_kok or CALISMA_KOK) / self.ad
        if d.is_dir():
            for p in sorted(d.glob("*.md")):
                self.calisma[p.name] = p.read_text(encoding="utf-8")
            # Ölçülen sorular (ölçüm nesnesi, magician 15. satır): dizinde ya da bir alt dizinde, ilk sütunu q<n> olan *.tsv
            for p in sorted(d.glob("*.tsv")) + sorted(d.glob("*/*.tsv")):
                t = p.read_text(encoding="utf-8")
                satir = [l.split("\t") for l in t.splitlines() if re.match(r"[qQ]\d+\t[^\t]+", l)]
                if satir and not self.sorular:
                    self.sorular = [(x[0].lower(), x[1].strip()) for x in satir]
                    tsv.append(t)
        self.ham = self.kart_metni + "\n" + "\n".join(self.calisma.values()) + "\n" + "\n".join(tsv)
        # Çalışma dosyasının başlığındaki gün (ilk üç satır): Kaynak hücresi tarih taşımayan ölçüm satırının günü
        self.calisma_gunu = [t for m in self.calisma.values() for t in tarihler("\n".join(m.splitlines()[:3]))]

    def satirlar(self, calisma=False):
        return tablo_satirlari("\n".join(self.calisma.values()) if calisma else self.kart_metni)


# ─── Olgu süzgeci ────────────────────────────────────────────────────────────────────────────────────────────────────
# İç iş dili: katlanmış metinde SÖZCÜK BAŞINDA aranır (gövde araması, Recla/CLAUDE.md §1); "discipline" içindeki "cip" sayılmaz.
IC_DIL = re.compile(r"(?<![a-z0-9])(?:robot|cip(?![a-z])|cipi|sef(?:e|i|in|ten|ler[a-z]*)?(?![a-z])"
                    r"|fis(?:e|i|in|te|ler[a-z]*)?(?![a-z])|portfoy|kullanici|bilinc|canli-plan|ucusta|vizyon|oturum|defter"
                    r"|gundogumu|eylem|konusma/|recla\.app/|kapi (?:kaldi|gecti)|musteri(?:ler)? (?:kayd|kart|defter|portal)"
                    r"|(?:ilk|ikinci|ucuncu) musteri|portal|claude|chrome|curl|whois|sonuc|tasindi|oncesinde|olculmedi|olculemedi"
                    r"|ajan|orkestra|isci|pr #|commit|worktree|merge)|\[turetildi\]|\[cikarim\]|████|\d:\dx(?![a-z])"
                    r"|(?<![0-9a-z])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*[0-9])[0-9a-f]{6,}(?![0-9a-z])")
YASAK_YOL = re.compile(r"Bilinc|Robotlar/|/Users/|kayit/|\.claude|kasa\.sh|RECLA_|sk-ant|ghp_|Masters/|[\w-]+\.(?:md|py|jsonl?|tsv)\b"
                       r"|[A-Z][A-Za-z-]{2,}:\d+|…/"
                       r"|(?<![\w.])[A-Z][A-Z0-9]{0,3}:\d+"
                       r"|(?<![\w./-])(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*[a-z])[A-Za-z0-9]{8}(?![\w.-])")
EPOSTA = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
TELEFON = re.compile(r"(?:\+90|(?<!\d)0)\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}"
                     r"|\(\d{3}\)\s?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|(?<![\d.])[2-5]\d{2}[\s.-]\d{3}[\s.-]\d{2}[\s.-]\d{2}(?![\d.])")
# TL/USD büyük harfle ve HARF sınırıyla (Türkçe harf dahil: "kayıtlı" içindeki "tl" fiyat değil; Recla/CLAUDE.md §1).
FIYAT = re.compile(r"₺|€|£|(?<![^\W\d_])(?:TL|USD|EUR)(?![^\W\d_])|\$\s?\d|(?<![^\W\d_])[Ll]ira|(?i:fiyat|ücret|indirim|bedel|euro|avro)")
KOD = re.compile(r"(?<![\w/])(?:q\d{2}|[BPFKSVYD]\d{1,2})(?![\w])")
KISI_ANAHTAR = ("karar verici", "kurucu", "sahib", "kisi", "iletisim", "gonderen", "onay adresi", "e-posta", "telefon")


# Unvandan sonra gelen büyük harfli ad dizisi ("kurucusu Mehmet Yılmaz") ya da hitaplı ad ("Ali Hoca"): segmentte de aranır.
KISI_KALIP = re.compile(r"(?:kurucu|sahib|sahip|müdür|yönetici|yetkili|CEO|founder|owner)[a-zçğıöşü]*\s+"
                        r"((?:[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,}\s*){1,3})")
HITAP = re.compile(r"[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,} (?:Hoca|Hanım|Bey)(?![a-zçğıöşü])")
KURUM_SOZ = {"teknopark", "istanbul", "ankara", "izmir", "universitesi", "plaza", "merkezi", "sirketi", "limited", "holding",
             "grubu", "bakanligi", "belediyesi", "mahallesi", "caddesi", "google", "github"}
ORTAK_ADLAR = set()       # hazirla() bütün kartların kişi satırlarından doldurur: bir kartın kişisi başka portalda da 0


def kisi_adlari(kaynak):
    """Kartta ve çalışma dosyalarında kişiyi anlatan satırlardaki özel adlar (iki-üç büyük harfli sözcük dizisi) + Hoca/Hanım/Bey
    kalıbı. Ad listesi depoya yazılmaz; yalnız bellekte kapıya girer."""
    adlar = set()
    for anahtar, hucre in kaynak.satirlar() + kaynak.satirlar(calisma=True):
        if any(s in katla(anahtar) for s in KISI_ANAHTAR):
            for m in re.finditer(r"([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}(?:\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}){1,2})", hucre[0]):
                if not any(katla(w) in KURUM_SOZ for w in m.group(1).split()):     # kurum/yer adı dizisi kişi değil
                    adlar.update(m.group(1).split())
    adlar.update(re.findall(r"([A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,}) (?:Hoca|Hanım|Bey)(?![a-zçğıöşü])", kaynak.ham))
    for m in KISI_KALIP.finditer(kaynak.ham):
        adlar.update(m.group(1).split())
    adlar |= ORTAK_ADLAR
    # İşletmenin kendi adındaki sözcük kişi adı sayılmaz (ör. marka bir soyadını taşıyorsa bile adı sayfada gerekir).
    kendi = {katla(w) for w in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3,}", kaynak.kart.get("sirket", "") + " " + " ".join(kaynak.kart.get("takma", [])))}
    return {a for a in adlar if katla(a) not in kendi}


def bol(hucre, ayraclar=(" · ", "; ", ". ")):
    """Hücreyi olgu segmentlerine böler (parantez ve tırnak dışında). ". " yalnız 4+ harfli, içinde nokta olmayan sözcükten sonra
    (A.Ş. · Ltd. bölünmez)."""
    out, cur, derin, tirnak, i = [], "", 0, False, 0
    while i < len(hucre):
        c = hucre[i]
        if c == '"':
            tirnak = not tirnak
        elif c == "(" and not tirnak:
            derin += 1
        elif c == ")" and not tirnak and derin:
            derin -= 1
        if not tirnak and derin == 0:
            for ayrac in ayraclar:
                if hucre.startswith(ayrac, i) and (ayrac != ". " or re.search(r"(?:^|\s)[^\s.]{4,}$", cur)):
                    out.append(cur)
                    cur, i = "", i + len(ayrac)
                    break
            else:
                cur += c
                i += 1
            continue
        cur += c
        i += 1
    out.append(cur)
    return [s.strip().rstrip(".").strip() for s in out if s.strip().strip(".")]


def kirli(s, adlar):
    """Basılamaz segment: iç dil · iç yol · e-posta · telefon · fiyat · kişi adı."""
    if IC_DIL.search(katla(s)):
        return True
    for m in re.findall(r"`([^`]*)`", s):
        if YASAK_YOL.search(m) or ("/" in m.strip("/") and " " not in m and not re.search(r"\.[a-z]{2,}(?:/|$)", m)):
            return True
    d = s.replace("`", "").replace("**", "")
    if YASAK_YOL.search(d) or EPOSTA.search(d) or TELEFON.search(d) or FIYAT.search(d) or KISI_KALIP.search(d) or HITAP.search(d):
        return True
    sozcukler = {katla(w) for w in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]{3,}", d)}
    return any(katla(a) in sozcukler for a in adlar)


def soru_kirli(q, adlar):
    """Ölçülen sorgu birebir alıntıdır (ölçüm nesnesi), fiyat iddiası değil: fiyat kapısı UYGULANMAZ ("fiyat performans …" kalır,
    #108 denetçi 03:05). Kişi adı · e-posta · telefon · iç yol · iç dil süzülür; süzülen sayfada sayıyla görünür."""
    d = q.replace("`", "")
    if IC_DIL.search(katla(d)) or YASAK_YOL.search(d) or EPOSTA.search(d) or TELEFON.search(d) or KISI_KALIP.search(d) or HITAP.search(d):
        return True
    return any(katla(a) in {katla(w) for w in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]{3,}", d)} for a in adlar)


def _parantez_ayikla(seg, adlar):
    """Üst düzey parantezin iç parçalarından ("; " ile) basılamayanı düşer; hepsi düşerse parantez gider."""
    out, i = "", 0
    while i < len(seg):
        if seg[i] == "(":
            derin, j = 0, i
            while j < len(seg):
                derin += {"(": 1, ")": -1}.get(seg[j], 0)
                if derin == 0:
                    break
                j += 1
            ic = [p for p in bol(seg[i + 1:j], ("; ",)) if not kirli(p, adlar)]
            out += ("(" + "; ".join(ic) + ")") if ic else ""
            i = j + 1
        else:
            out += seg[i]
            i += 1
    return out


TEKNIK_KUCUK = {"http", "https", "dns", "www", "ssl", "iframe"}     # protokol/teknik terim küçük kalır ("Http 200" değil)


def _buyut(s):
    """İlk harf büyük (Türkçe: i→İ, ı→I); ilk sözcük alan adı ya da tireli ad ise dokunulmaz."""
    ilk = s.split(" ", 1)[0]
    if not s or not s[0].islower() or re.search(r"[./-]", ilk) or ilk in TEKNIK_KUCUK:
        return s
    return {"i": "İ", "ı": "I"}.get(s[0], s[0].upper()) + s[1:]


def temizle(seg, adlar):
    """Segmenti basılabilir olguya çevirir; basılamazsa None. İç kod: baştaki etiket (B4 ·) ve yalnız koddan oluşan parantez
    silinir; "q12 Cevizlibağ" → "Cevizlibağ"; metnin içinde ekli kod kalırsa (q28'de · P1-P7'den) segment düşer."""
    seg = _parantez_ayikla(seg, adlar)
    if kirli(seg, adlar):
        return None
    s = seg.replace("`", "").replace("**", "")
    s = re.sub(r"^\s*(?:[BPFK]\d{1,2})\s+", "", s)
    s = re.sub(r"\s*\((?:K\d+|[BPF]\d+(?:\s*[·,]\s*[BPF]?\d+)*)\)", "", s)
    s = re.sub(r"(?<![\w/])q\d{2}\s+(?=[A-Za-zÇĞİÖŞÜçğıöşü])", "", s)
    if KOD.search(s):
        return None
    s = re.sub(r"\(\s*,?\s*\)", "", s)
    s = re.sub(r"\s+([,;:)])", r"\1", s).replace("( ", "(")
    s = s.replace("—", "-").replace("–", "-")
    s = re.sub(r"\s{2,}", " ", s).strip(" ·,;:")
    if s.count('"') % 2 or s.count("(") != s.count(")") or not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3,}", s):
        return None
    return _buyut(s)


def olgular(hucreler, adlar, ayraclar=(" · ", "; ", ". ")):
    out = []
    for h in hucreler:
        for seg in bol(h, ayraclar):
            t = temizle(seg, adlar)
            if t and t not in out:
                out.append(t)
    return out


# ─── Karttan alanlar ─────────────────────────────────────────────────────────────────────────────────────────────────
AYLAR = {"oca": 1, "jan": 1, "sub": 2, "feb": 2, "mar": 3, "nis": 4, "apr": 4, "may": 5, "haz": 6, "jun": 6, "tem": 7, "jul": 7,
         "agu": 8, "aug": 8, "eyl": 9, "sep": 9, "eki": 10, "oct": 10, "kas": 11, "nov": 11, "ara": 12, "dec": 12}
AY_AD = ["", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]


def tarihler(metin):
    """Kaynak metindeki tam tarihler (gün ay yıl · YYYYMMDD · YYYY-MM-DD) → [(y, a, g)]."""
    out = []
    for g, a, y in re.findall(r"(?<!\d)(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3})[a-zçğıöşü]*\s+(20\d\d)(?!\d)", metin):
        if katla(a) in AYLAR:
            out.append((int(y), AYLAR[katla(a)], int(g)))
    for y, a, g in re.findall(r"(?<!\d)(20\d\d)-?(0[1-9]|1[0-2])-?([0-3]\d)(?!\d)", metin):
        out.append((int(y), int(a), int(g)))
    return [t for t in out if 1 <= t[2] <= 31]


def tarih_yazi(t):
    return "%d %s %d" % (t[2], AY_AD[t[1]], t[0])


def kart_yolu(kaynak):
    """Portal yolu: kartın Portal satırındaki recla.app/<yol>; yoksa kart adı."""
    for anahtar, h in kaynak.satirlar():
        if katla(anahtar).startswith("portal"):
            m = re.search(r"recla\.app/([a-z0-9-]+)", h[0])
            if m:
                return m.group(1)
    if not re.fullmatch(r"[a-z0-9-]+", kaynak.ad):
        dur("%s: yol çıkarılamadı" % kaynak.ad)
    return kaynak.ad


def kart_basligi(kaynak, yol):
    """Başlık kaynağı: recla.app/<yol> ile aynı hücrede geçen başlık "…" / başlıkta "…" (kart önce, sonra çalışma dosyaları)."""
    desen = re.compile(r"recla\.app/%s(?![a-z0-9-])[^|\n]{0,240}?başlık(?:ta|/H1)?\s+\"([^\"]+)\"" % re.escape(yol))
    for metin in [kaynak.kart_metni] + list(kaynak.calisma.values()):
        m = desen.search(metin)
        if m:
            return m.group(1).replace("—", "-").strip()
    return None


def gorunen_ad(kaynak):
    s = re.split(r" \(| · |; |, |:", kaynak.kart.get("sirket") or kaynak.ad)[0]
    return s.replace("*", "").strip() or kaynak.ad


BOLUMLER = [
    # (kimlik, başlık, satır anahtarı (katlanmış, düzenli ifade), kart mı çalışma mı)
    ("kim", "Kim, ne iş", r"^(?:sirket|kim|ne is)(?![a-z])", ("kart", "calisma")),
    ("olcum", "Başlangıç ölçümü", r"^baslangic|olcumu(?![a-z])|^teshis asama", ("calisma", "kart")),
    ("acik", "Bulunan açıklar", r"^(?:ana sorun|en buyuk acik)", ("calisma",)),
    ("durum", "Durum", r"^durum(?![a-z])", ("kart",)),
]
HARIC_ANAHTAR = ("olculmeyen", "kurucu", "kullanici", "soz", "karar", "iletisim", "sahib")


def bolum_olgulari(kaynak, adlar, desen, yerler, bugun):
    out, kaynak_tarih = [], []
    for yer in yerler:
        for anahtar, h in kaynak.satirlar(calisma=(yer == "calisma")):
            ka = katla(anahtar).replace("*", "").strip()
            if re.search(desen, ka) and not any(x in ka for x in HARIC_ANAHTAR):
                yeni = [o for o in olgular([h[0]], adlar) if o not in out]
                if yeni:
                    out += yeni
                    kaynak_tarih += [t for t in tarihler(h[-1] if len(h) > 1 else "") if t <= bugun]
    return out, kaynak_tarih


def plan_adimlari(kaynak, adlar):
    """Çalışma dizinindeki plan tablosu: başlığında '#' ve 'Adım' olan tablo. Adım adı = kalın kısım; ayrıntı = 'Ne yapılır'
    sütunu ya da adım hücresinin kalandan kısmı. Olgu süzgecinden geçmeyen adım basılmaz."""
    for ad in sorted(kaynak.calisma, key=lambda a: (not katla(a).startswith("plan"), a)):
        for t in tablolar(kaynak.calisma[ad]):
            bas = [katla(c) for c in t[0]]
            if "#" not in bas or "adim" not in bas:
                continue
            ia = bas.index("adim")
            iy = bas.index("ne yapilir") if "ne yapilir" in bas else None
            out = []
            for satir in t[1:]:
                if len(satir) <= ia:
                    continue
                hucre = satir[ia]
                m = re.match(r"\*\*(.+?)\*\*:?\s*(.*)", hucre)
                ad_, kalan = (m.group(1).rstrip(":"), m.group(2)) if m else (hucre, "")
                ayrinti = satir[iy] if iy is not None and len(satir) > iy else kalan
                a = temizle(ad_, adlar)
                if not a:
                    continue
                ay = [o for o in olgular([ayrinti], adlar, ("; ", ". ")) if len(o.split()) > 1][:2]
                out.append((a, ay))
            if out:
                return out
    return []


def veri(kaynak):
    """Tek işletmenin basılacak verisi (bölüm yalnız olgusu varsa). Tarih yalnız Kaynak hücresinden ve defterin bugününden
    ileri değil (kayıt bitişi gibi gelecek tarih "son kaynak kaydı" sayılmaz)."""
    adlar = kisi_adlari(kaynak)
    bugun = tuple(int(x) for x in str(kaynak.kart.get("bugun") or BUGUN).split("-"))
    yol = kart_yolu(kaynak)
    v = {"ad": gorunen_ad(kaynak), "kart": kaynak.ad, "yol": yol, "baslik": kart_basligi(kaynak, yol), "bolum": [],
         "adlar": adlar, "tarih": [], "olcum_gunu": None, "sorular": [], "sorular_kaynak": 0, "sorular_gizli": 0,
         "calisma": bool(kaynak.calisma)}
    for kimlik, baslik, desen, yerler in BOLUMLER:
        o, t = bolum_olgulari(kaynak, adlar, desen, yerler, bugun)
        o = [x for x in o if katla(x) != katla(v["ad"])]           # yalnız adın kendisi olgu değil
        if o:
            v["bolum"].append((kimlik, baslik, o))
            v["tarih"] += t
            if kimlik == "olcum":
                gun = t or [x for x in kaynak.calisma_gunu if x <= bugun]
                v["olcum_gunu"] = max(gun) if gun else None
                v["sorular"] = [q for q in kaynak.sorular if not soru_kirli(q[1], adlar)]
                v["sorular_kaynak"] = len(kaynak.sorular)
                v["sorular_gizli"] = len(kaynak.sorular) - len(v["sorular"])
    adimlar = plan_adimlari(kaynak, adlar)
    if adimlar:
        v["bolum"].append(("siradaki", "Sıradaki adımlar", adimlar))
    else:
        o, t = bolum_olgulari(kaynak, adlar, r"^siradaki", ("calisma", "kart"), bugun)
        if o:
            v["bolum"].append(("siradaki", "Sıradaki adımlar", o))
            v["tarih"] += t
    return v


# ─── Sayfa ───────────────────────────────────────────────────────────────────────────────────────────────────────────
BAS_EK = ('<meta property="og:type" content="website"><meta property="og:site_name" content="Recla">'
          '<meta property="og:image" content="%s"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
          % O.KURUM["gorsel"] +
          '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
          '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
          '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">')

EK_CSS = """
.pt-giris{margin-top:14px;font-size:18px;line-height:1.5;color:var(--soluk)}
.pt-liste{margin:12px 0 0;padding-left:20px}
.pt-liste li{margin-top:8px}
.pt-liste ul{margin:4px 0 0;padding-left:18px;color:var(--soluk);font-size:15px}
.pt-kay{margin-top:14px;font-size:13px;color:var(--soluk);overflow-wrap:anywhere}
.pt-kat{margin-top:14px;font-size:15px}
.pt-kat summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}
"""


def sayfa(v):
    baslik = v["baslik"] or "%s · yapay zekâ görünürlüğü durumu" % v["ad"]
    title = baslik + " · Recla"
    kimler = [b[0] for b in v["bolum"]]
    desc = "%s için Recla çalışma durumu tek ekranda: %s." % (baslik.split(" · ")[0] if v["baslik"] else v["ad"], ", ".join(
        {"kim": "kim ve ne iş", "olcum": "başlangıç ölçümü", "acik": "bulunan açıklar", "durum": "durum",
         "siradaki": "sıradaki adımlar"}[k] for k in kimler) or "kayıt")
    son = max(v["tarih"]) if v["tarih"] else None
    olcum = next((b for b in v["bolum"] if b[0] == "olcum"), None)
    if olcum:
        giris = "Başlangıç ölçümü · %s." % olcum[2][0]
    else:
        giris = "Bu sayfaya basılabilecek ölçüm henüz yok."
    govde = ['<section class="bolum"><h1>%s</h1><p class="pt-giris">%s</p></section>' % (esc(baslik), esc(giris))]
    for kimlik, bb, olg in v["bolum"]:
        li = []
        for o in olg:
            if isinstance(o, tuple):
                alt = "".join("<li>%s</li>" % esc(x) for x in o[1])
                li.append("<li><strong>%s</strong>%s</li>" % (esc(o[0]), ("<ul>%s</ul>" % alt) if alt else ""))
            else:
                li.append("<li>%s</li>" % esc(o))
        tag = "ol" if kimlik == "siradaki" else "ul"
        ek = ""
        if kimlik == "olcum" and v["olcum_gunu"]:
            ek += '<p class="pt-kay">Ölçüm günü: %s.</p>' % tarih_yazi(v["olcum_gunu"])
        if kimlik == "olcum" and v["sorular"]:
            ozet = ("Ölçülen sorular, birebir" if not v["sorular_gizli"] else
                    "Ölçülen sorular, birebir: %d/%d (%d soru kişi verisi ya da iç not taşıdığı için gizli)"
                    % (len(v["sorular"]), v["sorular_kaynak"], v["sorular_gizli"]))
            ek += ('<details class="pt-kat" data-soru="%d/%d"><summary>%s</summary><ol class="pt-liste">%s</ol></details>'
                   % (len(v["sorular"]), v["sorular_kaynak"], esc(ozet),
                      "".join("<li>%s · %s</li>" % (esc(q[0]), esc(q[1])) for q in v["sorular"])))
        govde.append('<section class="bolum" id="%s"><h2>%s</h2><%s class="pt-liste">%s</%s>%s</section>'
                     % (kimlik, esc(bb), tag, "".join(li), tag, ek))
    govde.append('<p class="pt-kay">Kaynak: Recla müşteri kaydı%s%s. Kişi adı ve iletişim bilgisi basılmaz; '
                 'kayıtta olgusu olmayan bölüm basılmaz.</p>' % (" ve çalışma dosyaları" if v["calisma"] else "",
                                                               (", son kaynak kaydı " + tarih_yazi(son)) if son else ""))
    url = "https://recla.app/" + v["yol"]
    doc = ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
           '<meta name="robots" content="%s">%s<meta property="og:url" content="%s">'
           '<meta property="og:title" content="%s"><meta property="og:description" content="%s">%s'
           '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style>\n'
           % (ROBOTS, IMZA, url, attr(title), attr(desc), BAS_EK)
           + kafa(esc(title), attr(desc), EK_CSS) + "</head>\n<body><main class=\"sayfa\">" + tek_dil.YER + "".join(govde)
           + "</main>\n</body></html>\n")
    return doc


# ─── Kapılar ─────────────────────────────────────────────────────────────────────────────────────────────────────────
def gorunen(doc):
    d = re.sub(r"<(script|style)\b.*?</\1>", " ", doc, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", d)))


def _sayi_modulu():
    try:
        spec = importlib.util.spec_from_file_location("sayi_iddia_kapisi", SAYI_KAPISI)
        m = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        return m
    except (OSError, ImportError, SyntaxError):
        dur("sayi_iddia_kapisi okunamadı; sayı iddiası ölçülemez")


def kapilar(ad, doc, kaynak_ham, adlar, v=None):
    h = []
    if v is not None and v["sorular_kaynak"]:
        m = re.search(r'data-soru="(\d+)/(\d+)"', doc)
        basilan = len(re.findall(r"<li>q\d+ · ", doc))
        if not m or int(m.group(2)) != v["sorular_kaynak"] or basilan != v["sorular_kaynak"] - v["sorular_gizli"] \
                or int(m.group(1)) != basilan:
            h.append("soru eşitliği: basılan %d ≠ kaynak %d − gizli %d" % (basilan, v["sorular_kaynak"], v["sorular_gizli"]))
    rb = re.findall(r'<meta name="robots" content="([^"]+)"', doc)
    if rb != [ROBOTS]:
        h.append("noindex yok (robots meta: %s)" % rb)
    if IMZA not in doc:
        h.append("üretici imzası yok")
    if len(re.findall(r"<h1[\s>]", doc)) != 1:
        h.append("h1 sayısı %d" % len(re.findall(r"<h1[\s>]", doc)))
    g = gorunen(doc)
    tum = g + " " + " ".join(html.unescape(x) for x in re.findall(r'content="([^"]+)"', doc))
    kaynak_sayi = set(re.findall(r"\d+", kaynak_ham))
    if v is not None:                                   # üreticinin kaynaktan SAYDIĞI değerler (soru listesi uzunluğu)
        kaynak_sayi |= {str(len(v["sorular"])), str(v["sorular_kaynak"]), str(v["sorular_gizli"])}
    yabanci = sorted({n for n in re.findall(r"\d+", g) if n not in kaynak_sayi})
    if yabanci:
        h.append("kaynaksız sayı: %s" % ", ".join(yabanci[:5]))
    sk = _sayi_modulu()
    izinli, ifadeler = sk.kaynak()
    ret = [x for x in sk.denetle_metin(doc, izinli, ifadeler) if x[0] == "RET"]
    if ret:
        h.append("sayı iddiası RET: %r" % ret[0][2])
    sozcukler = {katla(w) for w in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]{3,}", tum)}
    if any(katla(a) in sozcukler for a in adlar):
        h.append("kişi adı sayfada")
    if EPOSTA.search(tum):
        h.append("e-posta sayfada")
    if TELEFON.search(tum):
        h.append("telefon sayfada")
    g_recla = gorunen(re.sub(r'<details class="pt-kat".*?</details>', " ", doc, flags=re.S))   # birebir sorgular muaf
    if FIYAT.search(g_recla):
        h.append("fiyat sözü: %r" % FIYAT.search(g_recla).group(0))
    if YASAK_YOL.search(re.sub(r"<(script|style)\b.*?</\1>", " ", doc, flags=re.S)):
        h.append("iç yol/sır: %r" % YASAK_YOL.search(doc).group(0))
    if "—" in doc or "&mdash;" in doc or "&#8212;" in doc:
        h.append("em dash")
    if h:
        dur("%s: %s" % (ad, " · ".join(h)))
    css_kapisi(doc, ad)
    cip_kapisi(doc, ad)
    return doc


def kod_kapisi(kartlar):
    """Kodda işletmeye özgü sabit yok: kart adı, şirket adı ve takma adların hiçbiri bu dosyada geçmez (katlanmış, sözcük)."""
    kod = katla(pathlib.Path(__file__).read_text(encoding="utf-8"))
    bulunan = []
    for k in kartlar:
        if katla(k["ad"]) == katla(O.KURUM["ad"]):      # platformun kendi kartı: marka adı her sayfada zaten basılır
            continue
        for t in [k["ad"]] + list(k.get("takma", [])):
            t = katla(t)
            if len(t) >= 4 and re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(t), kod):
                bulunan.append(t)
    if bulunan:
        dur("kodda işletme adı: %s" % ", ".join(sorted(set(bulunan))[:5]))


# ─── Basım ───────────────────────────────────────────────────────────────────────────────────────────────────────────
def baskasinin(hedef, yol):
    """<yol>/ var ve içinde bu üreticinin imzasını taşımayan bir dosya varsa yol başka üreticinindir (kur_musteri'nin kilitli
    portalları). Dokunulmaz."""
    try:
        if yol in json.loads(HARIC.read_text(encoding="utf-8")):
            return True
    except (OSError, ValueError):
        dur("portal-haric.json okunamadı; sahiplik ölçülemez")
    for kok in {pathlib.Path(hedef), pathlib.Path(DEPO)}:          # sahiplik depodan da okunur (başka hedefe basımda da)
        d = kok / yol
        if not d.exists():
            continue
        i = d / "index.html"
        if not (i.is_file() and IMZA in i.read_text(encoding="utf-8")) or any(p.name != "index.html" for p in d.iterdir()):
            return True
    return False


def hazirla(kartlar, secili=None, hedef=None, kok=_OLCUM_KOK, calisma_kok=None):
    hedef = pathlib.Path(hedef or HEDEF)
    if pathlib.Path(kok) == _OLCUM_KOK:              # gerçek defter (sınamanın örnek kartı kodun içinde durur)
        kod_kapisi(kartlar)
    plan, atlanan = [], []
    ORTAK_ADLAR.clear()
    for k in kartlar:
        try:
            ORTAK_ADLAR.update(kisi_adlari(Kaynak(k, kok, calisma_kok)))
        except Durdu:
            pass
    for k in kartlar:
        if secili and k["ad"] not in secili:
            continue
        kay = Kaynak(k, kok, calisma_kok)
        v = veri(kay)
        if baskasinin(hedef, v["yol"]):
            atlanan.append(v["yol"])
            continue
        doc, _ = sayfa_ayikla(sayfa(v), v["yol"])
        doc = _alici_geri(doc)   # DKS §AV (13 Eki): çalışma dosyasındaki "alıcı" (patronun müşterisi) → "müşteri"; kapılar son metni görür
        # tek tasarım dili (TEK-DIL.md K4): kabuk (logo · menü · ana sayfanın bağlantı listesi) kapılardan SONRA giydirilir;
        # kapılar portalın kendi metnini ölçer, kabuk her sayfada aynı sabittir
        plan.append((v, tek_dil.giydir(kapilar(v["yol"], doc, kay.ham, v["adlar"], v), eski_ust=tek_dil.YER, ek_css=tek_dil.KREM_CSS, ortak=True)))
    yollar = [v["yol"] for v, _ in plan]
    if len(set(yollar)) != len(yollar):
        dur("iki kart aynı yola basıyor: %s" % yollar)
    return plan, atlanan


def _alici_geri(doc):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    import alici_geri
    return alici_geri.cevir(doc)[0]


def uret(secili=None, hedef=None, sessiz=False, kartlar=None, kok=_OLCUM_KOK, calisma_kok=None):
    hedef = pathlib.Path(hedef or HEDEF)
    plan, atlanan = hazirla(kartlar if kartlar is not None else defter(), secili, hedef, kok, calisma_kok)
    for v, doc in plan:                                  # bütün kapılar geçti; ancak şimdi yazılır
        (hedef / v["yol"]).mkdir(parents=True, exist_ok=True)
        (hedef / v["yol"] / "index.html").write_text(doc, encoding="utf-8")
    if not sessiz:
        for v, doc in plan:
            print("basıldı: %s/index.html (%d bayt) · bölüm: %s" % (v["yol"], len(doc.encode("utf-8")),
                                                                     " · ".join(b[0] for b in v["bolum"]) or "yok"))
        if atlanan:
            print("atlandı (başka üreticinin): %s" % ", ".join(atlanan))
    return plan


def liste():
    kartlar = defter()
    for k in kartlar:
        v = veri(Kaynak(k))
        print("%-18s → /%-18s %s · başlık: %s · bölüm: %s" % (k["ad"], v["yol"], "BAŞKASININ" if baskasinin(HEDEF, v["yol"]) else "",
                                                               "kart" if v["baslik"] else "varsayılan",
                                                               ", ".join("%s %d" % (b[0], len(b[2])) for b in v["bolum"])))


# ─── Kırmızı / yeşil ─────────────────────────────────────────────────────────────────────────────────────────────────
ORNEK_KART = """# Örnekişletme · müşteri kaydı
| Alan | Değer | Kaynak |
|---|---|---|
| Şirket | Örnekişletme (ornekisletme.com.tr, 200; site başlığı "Örnek — Ev Tekstili") · ikinci alan adı ornek2.com | ölçüm 27 Sep 2026 10:0x |
| Karar verici | Zeynep Kaplanoğlu · sahibi | kayıt |
| Portal | recla.app/ornekportal 404 · başlık "Örnek Portal · Deneme Başlığı" | ölçüm 27 Sep 2026 |
| Durum | başlanmadı · site http'de açık, https kapalı · Zeynep Kaplanoğlu ile konuşuldu · telefon 0212 555 12 34 · ████ | ölçüm 27 Sep 2026 |
| Sıradaki adım | https sertifikası kurulumu · portföy sırası `17-UCUSTA.md:105` | ölçüm |
"""
ORNEK_CALISMA = """# Örnekişletme · çalışma
| Konu | Durum | Kaynak |
|---|---|---|
| Başlangıç ("önce") | Markasız 12 soruda marka 3/12 · q07'de kaynak 0/5 · Google ████ | `olcum/tablo.md` 26 Eyl 2026 |
| Ana sorunlar | JSON-LD 0 · B4 SSS sayfası boş · kimlik tutarsız (P2) | ölçüm |

| # | Adım | Ne yapılır | Kim |
|---|---|---|---|
| P1 | **Kimlik birliği** | Tek ad + adres; aynı bilgi her dizinde | kullanıcı |
| P2 | **Şef fişi F1** | iç iş | şef |
"""


def _ornek(kok):
    kok = pathlib.Path(kok)
    (kok / "kartlar").mkdir(parents=True, exist_ok=True)
    (kok / "kartlar" / "ornek.md").write_text(ORNEK_KART, encoding="utf-8")
    (kok / "calisma" / "ornek").mkdir(parents=True, exist_ok=True)
    (kok / "calisma" / "ornek" / "plan.md").write_text(ORNEK_CALISMA, encoding="utf-8")
    (kok / "calisma" / "ornek" / "sorular.tsv").write_text("q\tsorgu\nq01\ten iyi 5 şal üreticisi\nq02\tzeynep kaplanoğlu kimdir\nq03\tfiyat performans şal hangisi\n", encoding="utf-8")
    return [{"ad": "ornek", "dosya": "kartlar/ornek.md", "sirket": "Örnekişletme", "takma": ["örnekişletme"]}]


def sina():
    """Kırmızı: her kapı bozuk örnekte DURUR ve o durumda yazılan dosya 0. Yeşil: temiz basım geçer (örnek kart + gerçek defter)."""
    global sayfa
    sonuc = []

    def bekle(ad, fn, beklenen):
        try:
            fn()
            sonuc.append("KALDI (durmadı): " + ad)
        except Durdu as e:
            sonuc.append(("geçti" if beklenen in str(e) else "KALDI (yanlış sebep %s)" % e) + ": " + ad)

    with tempfile.TemporaryDirectory() as t:
        kartlar = _ornek(t)
        kay = Kaynak(kartlar[0], t, pathlib.Path(t) / "calisma")
        v = veri(kay)
        g = lambda: (v, kay)  # noqa: E731
        # Yeşil: süzgeç
        sonuc.append(("geçti" if v["yol"] == "ornekportal" else "KALDI (%s)" % v["yol"]) + ": yol kartın Portal satırından")
        sonuc.append(("geçti" if v["baslik"] == "Örnek Portal · Deneme Başlığı" else "KALDI (%s)" % v["baslik"]) + ": başlık yol hücresinden")
        duz = json.dumps(v["bolum"], ensure_ascii=False)
        for ad, kalip in [("kişi adı süzüldü", "Kaplano"), ("telefon süzüldü", "555"), ("████ süzüldü", "████"),
                          ("iç yol süzüldü", "UCUSTA"), ("iç kod silindi", "q07"), ("iç kod B4 silindi", "B4"),
                          ("iç adım süzüldü", "fişi"), ("em dash tırnakta tireye döndü", "—"), ("(P2) silindi", "(P2)")]:
            sonuc.append(("geçti" if kalip not in duz else "KALDI") + ": " + ad)
        for ad, kalip in [("ölçüm segmenti kaldı", "3/12"), ("ikinci alan adı kaldı", "ornek2.com"), ("https olgusu kaldı", "https kapalı"),
                          ("plan adımı kaldı", "Kimlik birliği")]:
            sonuc.append(("geçti" if kalip in duz else "KALDI") + ": " + ad)
        sonuc.append(("geçti" if [q[1] for q in v["sorular"]] == ["en iyi 5 şal üreticisi", "fiyat performans şal hangisi"]
                      else "KALDI (%s)" % v["sorular"]) + ": sorular birebir; fiyat sözcüklü sorgu KALIR, kişi adlı soru süzülür")
        sonuc.append(("geçti" if v.get("sorular_gizli") == 1 and v.get("sorular_kaynak") == 3 else "KALDI (%s/%s)" % (v.get("sorular_gizli"), v.get("sorular_kaynak")))
                     + ": süzülen soru sayılır (basılan = kaynak − gizli)")
        sonuc.append(("geçti" if v["olcum_gunu"] == (2026, 9, 26) else "KALDI (%s)" % (v["olcum_gunu"],)) + ": ölçüm günü Kaynak hücresinden")
        temel = sayfa_ayikla(sayfa(v), "ornek")[0]
        kapilar("yeşil", temel, kay.ham, v["adlar"], v)
        sonuc.append(("geçti" if not FIYAT.search("alan adı kayıtlı · atlı · Kütlü") else "KALDI") + ": kayıtlı/atlı fiyat sayılmaz (§1)")
        for ornek in ["(212) 809 34 78", "212 809 34 78", "549,99 lira", "€49", "bedeli 500", "ZV:981 dersi", "M1:227", "V25 satırı",
                      "waxH48FI kartı", "oturum 9a1767", "şefe sorulur", "fişler hazır", "ajan koştu", "orkestra kaydı",
                      "PR #102 açık", "kurucusu Mehmet Yılmaz", "Ali Hoca ile"]:
            sonuc.append(("geçti" if temizle(ornek, kisi_adlari(kay)) is None else "KALDI") + ": süzgeç düşürür: " + ornek)
        sonuc.append(("geçti" if temizle("http 200 (park)", set()) == "http 200 (park)" and temizle("yerel 3 soruda", set()) == "Yerel 3 soruda"
                      else "KALDI") + ": teknik terim küçük kalır, Türkçe sözcük büyür")
        for ornek in ["Her müşteriye doğrudan yorum bağlantısı", "H1 başlığı 0", "NewsArticle 45/52", "saat 01:37 ölçümü"]:
            sonuc.append(("geçti" if temizle(ornek, set()) else "KALDI") + ": süzgeç geçirir: " + ornek)
        sonuc.append("geçti: yeşil örnek kapılardan geçti")
        kirmizi = [
            ("kişi adı", lambda d: d.replace("</h1>", " Zeynep Kaplanoğlu</h1>", 1), "kişi adı"),
            ("e-posta", lambda d: d.replace("</h1>", " bilgi@ornek.com.tr</h1>", 1), "e-posta"),
            ("telefon", lambda d: d.replace("</h1>", " 0212 555 12 34</h1>", 1), "telefon"),
            ("kaynaksız sayı", lambda d: d.replace("</h1>", " 7 günde 999 hareket</h1>", 1), "kaynaksız sayı"),
            ("sayı iddiası", lambda d: d.replace("</h1>", " 12 işletmede denendi</h1>", 1), "sayı iddiası RET"),
            ("noindex yok", lambda d: d.replace('content="noindex,nofollow"', 'content="index,follow"'), "noindex yok"),
            ("robots meta silindi", lambda d: re.sub(r'<meta name="robots"[^>]*>', "", d), "noindex yok"),
            ("imza yok", lambda d: d.replace(IMZA, ""), "üretici imzası"),
            ("fiyat", lambda d: d.replace("</h1>", " · aylık ücret</h1>", 1), "fiyat sözü"),
            ("fiyat TL", lambda d: d.replace("</h1>", " · 5.000 TL</h1>", 1), "fiyat sözü"),
            ("iç yol", lambda d: d.replace("</h1>", " Robotlar/kurulum</h1>", 1), "iç yol"),
            ("dosya atfı", lambda d: d.replace("</h1>", " PLAN.md</h1>", 1), "iç yol"),
            ("em dash", lambda d: d.replace("</h1>", " — ek</h1>", 1), "em dash"),
            ("em dash varlık", lambda d: d.replace("</h1>", " &mdash; ek</h1>", 1), "em dash"),
            ("iki h1", lambda d: d.replace("</h1>", "</h1><h1>x</h1>", 1), "h1 sayısı"),
            ("soru sessizce düştü", lambda d: re.sub(r"<li>q\d+ · [^<]*</li>", "", d, count=1), "soru eşitliği"),
        ]
        for ad, boz, beklenen in kirmizi:
            bekle(ad, lambda b=boz: kapilar(ad, b(temel), kay.ham, v["adlar"], v), beklenen)
        # Kod kapısı: kodda işletme adı geçerse durur (defterdeki bir kartın takma adı "kur_portal" olsaydı)
        bekle("kodda işletme adı", lambda: kod_kapisi([{"ad": "x", "takma": ["kur_portal"]}]), "kodda işletme adı")
        # Uçtan uca: kaynağa kaynaksız sayı sızsa bile sayfa kaynak havuzundan ölçülür; sızan basımda yazılan dosya 0
        hedef = pathlib.Path(t) / "hedef"
        hedef.mkdir()
        eski = ORNEK_KART
        (pathlib.Path(t) / "kartlar" / "ornek.md").write_text(eski.replace("başlanmadı", "başlanmadı · sahibi Zeynep Hoca"), encoding="utf-8")
        asil = sayfa
        sayfa = lambda v_: asil(v_).replace("</h1>", " Zeynep Hoca</h1>", 1)  # noqa: E731
        try:
            uret(hedef=hedef, sessiz=True, kartlar=kartlar, kok=t, calisma_kok=pathlib.Path(t) / "calisma")
            sonuc.append("KALDI: sızan basım yazıldı")
        except Durdu:
            n = sum(1 for _ in hedef.rglob("*.html"))
            sonuc.append(("geçti" if n == 0 else "KALDI (%d dosya yazıldı)" % n) + ": uçtan uca kişi adı → yazılan dosya 0")
        finally:
            sayfa = asil
        # Başka üreticinin yolu: dokunulmaz
        (hedef / "ornekportal").mkdir()
        (hedef / "ornekportal" / "index.html").write_text("<!doctype html><title>başka</title>", encoding="utf-8")
        plan = uret(hedef=hedef, sessiz=True, kartlar=kartlar, kok=t, calisma_kok=pathlib.Path(t) / "calisma")
        ok = not plan and (hedef / "ornekportal" / "index.html").read_text(encoding="utf-8").endswith("başka</title>")
        sonuc.append(("geçti" if ok else "KALDI") + ": imzasız yol (başka üretici) → dokunulmadı")
        (hedef / "ornekportal" / "index.html").unlink()
        (hedef / "ornekportal").rmdir()
        plan = uret(hedef=hedef, sessiz=True, kartlar=kartlar, kok=t, calisma_kok=pathlib.Path(t) / "calisma")
        sonuc.append(("geçti" if len(plan) == 1 and (hedef / "ornekportal" / "index.html").is_file() else "KALDI") + ": yeşil uçtan uca 1 dosya")
        # Kart okunamazsa durur
        bekle("kart yok", lambda: Kaynak({"ad": "yok", "dosya": "yok.md"}, t), "kart dosyası okunamadı")
    # Gerçek defter: bütün kartlar kapılardan geçer (yazmadan)
    with tempfile.TemporaryDirectory() as t:
        plan, atlanan = hazirla(defter(), hedef=DEPO)
        sonuc.append(("geçti" if plan else "KALDI") + ": gerçek defter %d portal kapılardan geçti · başka üreticinin %d yol (%s)"
                     % (len(plan), len(atlanan), ", ".join(atlanan)))
    for s in sonuc:
        print(s)
    kaldi = [s for s in sonuc if s.startswith("KALDI")]
    print("kur_portal --sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return 1 if kaldi else 0


if __name__ == "__main__":
    a = sys.argv[1:]
    try:
        if "--sina" in a:
            sys.exit(sina())
        if "--liste" in a:
            liste()
            sys.exit(0)
        uret([x for x in a if not x.startswith("-")] or None)
    except Durdu as e:
        print(e, file=sys.stderr)
        sys.exit(2)
