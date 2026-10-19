# -*- coding: utf-8 -*-
"""Kalıcı robotlar · veri katmanı (fiş 20260929-1710 Aşama 1).

Kullanıcı 29 Eyl 17:07, birebir: "tamam da su an recla.app/robotlari calisiyor ama sitede bunu auditable halde kodlamamissin
kalici robotlar lazim." Aynı talimat 25 Eyl'de verildi (hafıza kadro-olcum-otomatik-log Kural 1-4): sayı envanterden basılır,
her koşu deftere kendiliğinden girer, /robots'ta her kalemde ne yapar · kaynak izi · ne ölçtü · ne öğrendi · sonraki adım · log.
Ders: a0GjG6td "Log everything - every action auditable" · XJUqWH34:15 "pretend" yasağı.

Kalıcı robot = kadro rolü (Robotlar/kadro/roller.json, 18). Rol listesi ELLE YAZILMAZ: roller.json'dan okunur; orada olmayan
anahtar çıktıya giremez (YAPI kapısı).

Kaynaklar (hepsi salt okunur):
  Robotlar/kadro/roller.json · <rol>/KIMLIK.md · HAFIZA.md · GECMIS.md        robot kaydı
  Bilinc/orkestra/fisler/uretilen/*.md (+ fisler/*.md, şablonlar hariç)       fiş → rol, başlık, kendi SONUC'u
  ~/.claude/projects/*/*.jsonl                                                 oturum dökümü; ilk kullanıcı mesajı "Fişi uygula: <fiş>"
  ~/.claude/projects/*/<oturum>/subagents/**/agent-*.jsonl                     robotun asistan robotları (Kural 4)
  Bilinc/orkestra/plan-anlik/*SONUC*.md                                        bitti kanıtı, sonraki adım
  Bilinc/orkestra/eylem-defteri/*.jsonl                                        fiş adını anan defter satırı
  ps + lsof (yalnız çalışma dizini)                                            koşuyor kanıtının ikinci ayağı

Durum YALNIZ ölçümle (sahte canlılık yok, Recla Beyni dili):
  koşuyor    döküm son yazımı < 5 dk (hareket.KOSAN_DK) VE ps'te o proje dizininde çalışan bir claude süreci
  bitti      fişin kendi SONUC dosyası diskte
  beklemede  SONUC yok; süreç var ya da fiş/döküm 6 saatten (hareket.YARIM_SAAT) yeni
  yarım      SONUC yok, süreç yok, 6 saatten eski
  Süreç ölçülemezse (ps/lsof yok) "koşuyor" HİÇ verilmez; kanıtta surec=null yazar.
  Oturum kimliği süreç argümanında yok (ölçüldü 29 Eyl 17:3x): ps kanıtı proje dizini düzeyindedir, çıktıda açıkça yazar.

Gizlilik (kur_log.py kuralıyla aynı: basılan her şey sabit sözlükten ya da sayıdan; serbest metin ancak maskeden ve METİN
kapısından geçerse): log adımı = saat · adım türü · sınıf kodları · ret türü · "████". Komut, dosya yolu, içerik, açıklama
HİÇ girmez; gizlenen adım silinmez, "ayrıntı gizli" sayılır (Kural 4). Robot kartındaki serbest metin (ne yapar · ne ölçtü ·
ne öğrendi · sonraki adım · fiş başlığı) önce maskelenir (yol · dosya adı · komut · e-posta · telefon · adres · sır · sha ·
tanımlayıcı · araç adı · kaynak adı · müşteri/kişi adı → ████), sonra kapıdan geçer; geçmezse alanın tamamı ████ olur, sebep
kodu yazar. Kapı düşerse HİÇBİR dosya yazılmaz (KaliciDurdu).

  python3 tools/robot/kalici.py                 robots/kalici.json + robots/<rol>/kosular.json yazar (RECLA_HEDEF, varsayılan depo)
  python3 tools/robot/kalici.py --kuru          yazmaz; özet basar
  python3 tools/robot/kalici.py --hedef <dizin> başka dizine yazar (örnek çıktı, sınama)
Ortam: RECLA_KALICI_KOK ($ kökü) · RECLA_KALICI_DOKUM (döküm kökü) · RECLA_HEDEF · RECLA_MUSTERILER (hareket.py ile aynı).
Çıkış: 0 yazıldı · 5 kapı durdu (hiçbir şey yazılmadı) · 2 kaynak okunamadı.
"""
import collections
import datetime as dt
import json
import os
import pathlib
import re
import subprocess
import sys
import unicodedata

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI.parent / "kur"))
import hareket as H          # noqa: E402  salt okur: gizlilik süzgeci kalıpları, müşteri sözlüğü, adım türü, eşikler
import hareket_sinif as HS   # noqa: E402  saf sınıflayıcı (H1…H26)
import k59_metin             # noqa: E402  K59 iç unvan kalıbı (ICI_UNVAN)
import isim_gocu             # noqa: E402  robotun eski adı: isim_gocu.KALAN (insan olan "The ..." hariç; ad burada yazılmaz)
import musteri_metin as MM     # noqa: E402  KA23: "müşteri" kaynakta (iş ortağı → "iş ortağı"; patronun müşterisi kalır)
sys.path.insert(0, str(_BURASI))
import fabrika_kart as FK      # noqa: E402  DKS §DM: m1 b1 fabrika robot kartları, tek kaynak assets/sahne-fabrika/hat.json

DEPO = _BURASI.parent.parent
SURUM = 1
GIZLI = "████"
TR = H.TR_SAAT
KOSAN_SN = H.KOSAN_DK * 60                 # 300 sn: "şu an koşan" eşiği (hareket.py ve #115 ile aynı)
YARIM_SN = H.YARIM_SAAT * 3600             # 6 saat: sonucu olmayan koşu bundan eskiyse "yarım"
DURUM = ("kosuyor", "beklemede", "bitti", "yarim")
DURUM_AD = {"kosuyor": ("koşuyor", "running"), "beklemede": ("beklemede", "waiting"), "bitti": ("bitti", "done"),
            "yarim": ("yarım", "unfinished")}
ADIM_TUR = H.ADIM_TUR                      # komut · okuma · yazma · arama · alt_ajan · tarayici · rapor · diger
ASISTAN_TUR = ("alt_ajan", "is_akisi")
# Yayın adı: roller.json'daki ad yayında aynen basılır, YALNIZ tabir kararı (23 Eyl: "kaynak izi · Source Trail"; sayfalarda "ders"
# sözcüğü 0, kur_ortak.terim_kapisi) gereği bir rolün adı düzeltilir. EN adlar tek kaynak burası (canli.js ROL_AD eşliği sınanır).
YAYIN_AD = {"ders": "Kaynak İzi Robotu"}
# Yayın yolu: aynı karar adreste de geçerli (og:url ve JSON-LD terim kapısından geçer): /robots/<yol>/log · /robots/<yol>/kosular.json.
YAYIN_YOL = {"ders": "kaynak-izi"}
AD_EN = {"denetci": "Independent Auditor", "kayit": "Record Robot", "kontrol": "Control Robot", "devir": "Sunrise-Sunset Robot",
         "hesap": "Account Robot", "ders": "Source Trail Robot", "prototip": "Prototype Robot", "app": "/app Robot",
         "geo": "GEO/SEO Robot", "portal": "Portal and Case Robot", "musteri": "Client Delivery Robot", "moneyin": "MONEY IN Robot",
         "satis": "Sales Robot", "icerik": "Content Robot", "site": "Site Robot", "altyapi": "Infrastructure Robot",
         "sistem": "System Builder Robot", "olcum": "Measurement Robot"}


def yol(anahtar):
    return YAYIN_YOL.get(anahtar, anahtar)


def yayin_adi(r):
    """roller.json satırı → (tr, en). EN adı yoksa ████ değil TR adı (uydurma çeviri yok)."""
    tr = MM.kayit_cevir(YAYIN_AD.get(r["anahtar"], r["ad"]))       # KA23: roller.json "Müşteri Teslim Robotu" → iş ortağı
    return tr, AD_EN.get(r["anahtar"], tr)


BELGE = ("kimlik", "hafiza", "gecmis", "rol_tablosu", "fis", "dokum", "sonuc", "defter")   # kaynak izi türü (yol değil)
BELGE_AD = {"kimlik": ("kimlik kaydı", "identity record"), "hafiza": ("hafıza", "memory"), "gecmis": ("geçmiş", "history"),
            "rol_tablosu": ("rol tablosu", "role table"), "fis": ("iş fişi", "work order"), "dokum": ("çalışma dökümü", "work log"),
            "sonuc": ("sonuç raporu", "result report"), "defter": ("eylem defteri", "action ledger")}
SEBEP = tuple(H.GIZLILIK_SEBEP) + tuple(H.YAYIN_SEBEP) + ("uzunluk", "tumu_gizli", "unvan")
ETIKET_KOD = {"ogrendi": "ogrendi", "tuzak": "tuzak", "kural": "kural"}   # HAFIZA satır etiketi (katlanmış) → yayın kodu
SABLON = ("00-NASIL.md", "DENETCI.md", "KAYNAK-IZI-BULUCU.md")   # kadro_denetle.SABLON ile aynı: fiş değil
METIN_UST = 300
BASLIK_UST = 160
ANAHTAR = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
ZAMAN = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$")
FIS_ILK = re.compile(r"^\s*Fişi uygula:\s*(\S+?\.md)\b")
BASLA = re.compile(r"BAŞLA: \S*?Robotlar/kadro/([a-z0-9-]+)/KIMLIK\.md")     # kadro_denetle.BASLA
BITIS_SATIR = re.compile(r"^\**BİTİŞ\**:(.*)$", re.M)                            # fişin KENDİ SONUC'u BİTİŞ satırında
# SONUC adı yolla ya da yalın ("SONUC 20260928-KONTROL-TALIMAT-SONUC", uzantısız; ölçüldü 29 Eyl: 12 kontrol fişi böyle)
SONUC_AD = re.compile(r"(?<![\w/.-])([\w./$-]*?\d{8}-[\w.-]*?SONUC)(?:\.md)?(?![\w-])")
GECMIS_SATIR = re.compile(r"^- (\d{4}-\d\d-\d\d) · fiş: (.*?) · SONUC: (\S+) · (.*)$")
KAYNAK_AYIR = " — kaynak: "
ETIKET = re.compile(r"^\[([^\]]{2,20})\]\s*")
SIRADAKI_BASLIK = re.compile(r"^#{1,4}\s.*(sıradaki|sonraki adım|sonraki)", re.I)
SIRADAKI_SATIR = re.compile(r"^\s*(?:[-*•]\s*)?\**(?:Sıradaki|Sonraki adım|Sonraki)\**\s*[:·]\**\s*(.+)", re.I)


class KaliciDurdu(SystemExit):
    """Kapı düştü ya da kaynak okunamadı: hiçbir dosya yazılmaz (hepsi ya da hiç)."""


# ——— kökler ——————————————————————————————————————————————————————————————————————————————————————————————————————————
class Kokler:
    def __init__(self, kok=None, dokum=None):
        self.kok = pathlib.Path(kok or os.environ.get("RECLA_KALICI_KOK") or H.OLCUM_KOK)
        self.kadro = self.kok / "Robotlar" / "kadro"
        ork = self.kok / "Bilinc" / "orkestra"
        self.fisler = (ork / "fisler" / "uretilen", ork / "fisler")
        self.plan = ork / "plan-anlik"
        self.defter = ork / "eylem-defteri"
        self.dokum = pathlib.Path(dokum or os.environ.get("RECLA_KALICI_DOKUM") or H.AJAN_KOK)

    def mutlak(self, yol):
        y = pathlib.Path(yol)
        return y if y.is_absolute() else self.kok / y

    def sonuc(self, ad):
        """SONUC adı → yol: yalın ad plan-anlik'te, göreli yol kökte; uzantısızsa .md."""
        if not ad:
            return None
        ad = ad.strip("`*),.;")
        ad = ad if ad.endswith(".md") else ad + ".md"
        return self.plan / ad if len(pathlib.Path(ad).parts) == 1 else self.mutlak(ad)


def _oku(yol):
    try:
        return pathlib.Path(yol).read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None


def _zaman(ts):
    """Döküm zamanı ('…Z') ya da datetime → '+03:00' ISO (saniye)."""
    if ts is None:
        return None
    if isinstance(ts, (int, float)):
        an = dt.datetime.fromtimestamp(ts, tz=TR)
    elif isinstance(ts, dt.datetime):
        an = ts
    else:
        an = H.zaman_coz(str(ts))
        if an is None:
            return None
    return an.astimezone(TR).replace(microsecond=0).isoformat()


def _mtime(yol):
    try:
        return pathlib.Path(yol).stat().st_mtime
    except OSError:
        return None


# ——— rol eşleme (kadro_denetle.esle ile aynı kural) ————————————————————————————————————————————————————————————————————
_KADRO_KATLA = str.maketrans("çğıöşüâîû", "cgiosuaiu")


def kadro_katla(s):
    return (s or "").replace("İ", "i").replace("I", "ı").lower().translate(_KADRO_KATLA)


def roller(k):
    """roller.json → (tablo, haric). Anahtar biçimi ve tekilliği kapıdır: bozuksa DURUR (rol uydurulmasın, kaybolmasın)."""
    ham = _oku(k.kadro / "roller.json")
    if ham is None:
        raise KaliciDurdu("kalici: rol tablosu okunamadı; basılmadı")
    d = json.loads(ham)
    tablo = d.get("roller") or []
    anahtarlar = [r.get("anahtar") for r in tablo]
    if not tablo or len(set(anahtarlar)) != len(anahtarlar) or not all(isinstance(a, str) and ANAHTAR.match(a) for a in anahtarlar):
        raise KaliciDurdu("kalici: rol tablosu bozuk (boş, tekrar ya da biçim dışı anahtar); basılmadı")
    return tablo, d.get("haric") or []


def esle(metin, tablo, haric=()):
    if not metin:
        return None
    if any(re.search(h, kadro_katla(metin.strip())) for h in haric):
        return None
    for parca in (metin.split(" · ")[0], metin):
        kk = kadro_katla(parca)
        for r in tablo:
            if any(re.search(d, kk) for d in r["desen"]):
                return r["anahtar"]
    return None


# ——— maske + METİN kapısı ———————————————————————————————————————————————————————————————————————————————————————————————
# TEK DEDEKTÖR: _bulgular() yayına çıkamayacak her parçayı (aralık, sebep) olarak bulur. maskele() bu aralıkları ████ yapar
# (en çok 3 geçiş: maskelenen yolun kuyruğu ikinci geçişte görünür), metin_sebebi() aynı dedektörü maskeli metne uygular.
# Maske ile kapı ayrışamaz: kapıdan geçmeyen alanın tamamı ████ olur, sebebi yazar.
def _hizali_katla(s):
    """hareket.katla ama uzunluk korunur (maskenin konumları katlanmış metinde bulunur, özgün metinde uygulanır)."""
    return "".join((H.katla(c) or c)[:1] for c in s)


_KOMUT = re.compile(r"`[^`\n]*`?")                                        # ters tırnak: komut · kod · dosya adı
_BAYRAK = re.compile(r"(?<![\w-])--?[A-Za-z][\w-]*")                      # komut satırı bayrağı
_YOL = re.compile(r"(?<![\w])(?:~|\$|\.{1,2})?/[^\s,;)\]'’]+"                 # mutlak yol (kesme işaretinde durur: /robots'ta)
                  r"|(?<![\w/*])[\w.$*-]+(?:/[\w.$*-]+){2,}"                 # göreli yol: en az iki eğik çizgi (glob dahil)
                  r"|(?<![\w/*])[\w.$*-]+(?:/[\w.$*-]+)*/(?=[\s,;:)'’]|$)"       # klasör: eğik çizgiyle biten (tools/kur/ · _arsiv/)
                  r"|(?<![\w/*])[\w.$*-]+/[\w$*-]+\.[A-Za-z]{1,5}(?![\w])")  # göreli yol: tek eğik çizgi + uzantı (motor/*.py)
# Sitenin kendi sayfaları (kur_log.IC_BAG gibi): metinde geçen /robots · /app … yol sayılmaz.
IC_BAG = re.compile(r"(?<![\w/])/(?:robots|app|yatirimci|geo|vaka|hakkimizda|iletisim|kvkk|cevap|robotla-konus)"
                    r"(?:/[a-z0-9-]+)*(?![\w/.])")
_DOSYA = re.compile(r"(?<![\w.*])[\w*-]+\.(?:png|jpe?g|svg|ico|webp|gif|pdf|xml|toml|tsx?|jsx|lock|log|env|zip|sqlite|db|plist|"
                    r"py|mjs|cjs|js|sh|sql|md|jsonl|json|html?|css|txt|csv|ya?ml|rtf|command)(?![\w])", re.I)
_NOKTALI = re.compile(r"(?<![\w.])[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)+(?:\(\S{0,40}?\))?(?![\w])")   # db.onay · Image.open(…)
_CAGRI = re.compile(r"(?<![\w])[A-Za-z_]\w*\([^()\s]{0,40}\)|\.[A-Za-z_]\w*\([^()\s]{0,40}\)")    # getbbox() · .open(x)
_DEVE = re.compile(r"(?<![\w])[a-z]+[A-Z][A-Za-z0-9]*(?![\w])")                                   # isKur · kurMusteri
DEVE_IZINLI = frozenset(("iPhone", "iPad", "iOS", "macOS"))
_ALT_CIZGI = re.compile(r"[\w.-]*_[\w.-]*")                                                      # tanımlayıcı (Türkçede _ yok)
KABUK = frozenset(("rm", "sed", "grep", "awk", "cat", "ls", "mv", "cp", "python3", "node", "npm", "npx", "bash", "zsh", "ps",
                   "lsof", "kill", "pkill", "chmod", "mkdir", "jq", "gh", "git", "curl", "wget", "launchctl", "crontab", "ssh",
                   "scp", "rsync", "tar", "psql", "sqlite3", "osascript", "xargs", "wc", "cut"))
_KABUK = re.compile(r"(?<![\w-])(?:%s)(?![\w-])" % "|".join(sorted(KABUK, key=len, reverse=True)))
_AT = re.compile(r"@[\w.-]+")                                              # kullanıcı adı / e-posta parçası
# İç unvan (K59 · İ07 29 Eyl): müşterinin gördüğü sayfada 0. k59_metin.ICI_UNVAN + çıplak "şef" ve çekimleri. Gövde + açık ek listesi
# (Python'da \w Türkçe harfi kapsar): "şeffaf · şefkat · şeftali" şef DEĞİL (sınamada yanlış pozitif örnekleri).
# Denetçi #119 E1 (29 Eyl): sabit ek listesi "şefinin"i kaçırdı → gövde + her ek; "şeffaf · şefkat · şeftali" (ff · fk · ft) hariç.
_SEF = re.compile(r"(?<!\w)[Şş](?:ef|EF)(?![fFkKtT])\w*")
_SAYI = re.compile(r"(?<![\w])[≥≤<>~]?\d[\d.,]*(?![\w])")
_SATIR_NO = re.compile(r"(?<=████):\d+(?:-\d+)?")                         # maskelenmiş yolun ":satır" kuyruğu
_EMDASH = re.compile(r"\s*[—–]\s*")
# BÜYÜK HARFLİ sözcük beyaz listesi (SABİT SÖZLÜK; bilinmeyen = gizli, kural kur_log.py gibi). Ölçüldü 29 Eyl 17:3x: kadro
# HAFIZA + GECMIS + fiş başlıklarında 187 tekil büyük harfli sözcük; şirket/kişi adı olabilenler (ör. üç harfli firma kısaltması,
# "GROUP", "GLOBAL") listede YOK. Türkçe vurgu sözcükleri ve genel teknik kısaltmalar var.
BUYUK_IZINLI = frozenset(H.katla(w) for w in (
    "PR GEO SEO EN TR AI API HTML CSS JS JSON URL HTTP HTTPS SQL CLI CI OK CTA CLS OCR ASR VTT SSS DOM PDF SVG PNG KB MB GB CPU "
    "SSH GDPR İYS IYS KVKK KOBİ MONEY IN DONE FIRST SONUC LOCAL WORKTREE CAPTCHA FAQ UTF HEAD MERGED MERGEABLE CONFLICTING "
    "CLEAN DRIFTED ALIGNED INCOMPLETE PASS FAIL GET POST RLS IBAN VKN YALNIZ PROTOTİP PARA YOK VAR RET HAZIR YASAK KALDI GEÇTİ "
    "KAPI KAPISI KAPILAR DENEME DURDU DURUR DURUYOR TEK ALT AJAN TÜRETİLDİ KISMİ KISMEN YETKİ GÜNBATIMI GÜNDOĞUMU ARAŞTIRILMADI "
    "EKRAN HAFIZA DEVREDİLDİ ÇİP UYGULANMADI SİLMEK SİLME ONARIM HEDEF PLAN KİPİ REVİZYON AYRI FARK LOGO TAMAM TEMİZ PASİF "
    "SÖZ KIRIK BEKLEYEN BEKLE KAYNAKLI YÜK BAĞLAM ZAMAN AŞIMI BASILI BAYT AYNI YEŞİL KIRMIZI DEVİR ÇALIŞIYOR AÇIK KAPALI TUTTU "
    "KAYIT TOLERANS ALANLAR YOLU ÖZEL DOSYALAR HÜKÜM BAŞLA BİTİŞ İŞ SORUN ONAY UYARI NOT DİKKAT ASLA HER ŞEY TÜM HEPSİ "
    "ROBOT ROBOTLAR SİSTEM KADRO KONTROL ÖLÇÜM ÖLÇÜLMEDİ CANLI YAYIN SAYFA MAIN").split())
_TUR_SAYAC = (("sir", "sir"), ("eposta", "eposta"), ("telefon", "telefon"), ("adres", "adres"), ("arac", "arac"),
              ("kaynak", "kaynak"), ("musteri", "musteri"), ("kisi", "kisi"), ("fiyat", "fiyat"), ("ic_iz", "ic_iz"))


def _izinli_sozcukler(tablo):
    """Cümle ortasında büyük harfle geçmesi olağan sözcükler: hareket._OZ_OZEL_IZINLI + rol adlarının sözcükleri (kamuya açık)
    + ay kısaltmaları (29 Eyl)."""
    s = set(H._OZ_OZEL_IZINLI) | {"oca", "sub", "mar", "nis", "may", "haz", "tem", "agu", "eyl", "eki", "kas", "ara"}
    for r in tablo:
        s |= {H.katla(w) for w in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüâîû]+", r.get("ad", ""))}
    return frozenset(s - H._OZ_ADLAR)


def _musteri_sozcukleri(sozluk):
    out = set()
    for s in (sozluk or {}).values():
        out |= set(s.get("sirket", ())) | set(s.get("kisi", ()))
    return out | set(H.MUSTERI_SAHIP)


def _musteri_ifadeleri(sozluk):
    return {i for s in (sozluk or {}).values() for i in s.get("ifade", ())}


def _buyuk_izinli(govde):
    """TAMAMI BÜYÜK sözcük: tire parçalarının her biri beyaz listede, tek harf ya da rakamlı kod (K59 · S4 · ÇS1) olmalı."""
    for p in re.split(r"[-.]", govde):
        if not p or len(p) == 1 or re.search(r"\d", p):
            continue
        if H.katla(p) not in BUYUK_IZINLI:
            return False
    return True


def _bulgular(s, sozluk, izinli):
    """Metindeki yayınlanamaz parçalar: [(başlangıç, bitiş, sebep)]. ████ hiçbir kalıba takılmaz (harf/rakam/yol karakteri değil)."""
    out = []
    korunan = [m.span() for m in IC_BAG.finditer(s)]

    def ekle(a, b, sebep):
        while a > 0 and s[a - 1].isalnum():                   # kelime içinde yakalanan parça bütün kelimeyi gizler
            a -= 1                                            # ("ücretsiz" → "████", "████siz" değil)
        while b < len(s) and s[b].isalnum():
            b += 1
        if b > a and not any(x <= a and b <= y for x, y in korunan):
            out.append((a, b, sebep))

    for d, sebep in ((_KOMUT, "ic_iz"), (_BAYRAK, "ic_iz"), (_YOL, "ic_iz"), (_DOSYA, "ic_iz"), (_NOKTALI, "ic_iz"),
                     (_CAGRI, "ic_iz"), (_ALT_CIZGI, "ic_iz"), (_KABUK, "ic_iz"), (H._AD_IZ, "ic_iz"), (H._OZ_IC, "ic_iz"),
                     (H._OZ_SIR, "sir"), (H._OZ_EPOSTA, "eposta"), (_AT, "eposta"), (H._OZ_TELEFON, "telefon"),
                     (H._OZ_HITAP, "kisi"), (H._OZ_TERIM, "terim"), (k59_metin.ICI_UNVAN, "unvan"), (_SEF, "unvan"),
                     (isim_gocu.KALAN, "unvan")):
        for m in d.finditer(s):
            ekle(m.start(), m.end(), sebep)
    for m in _DEVE.finditer(s):
        if m.group(0) not in DEVE_IZINLI:
            ekle(m.start(), m.end(), "ic_iz")
    k = _hizali_katla(s)
    for d, sebep in ((H._OZ_ADRES, "adres"), (H._OZ_ARAC, "arac"), (H._OZ_KAYNAK, "kaynak"), (H._OZ_UNVAN, "kisi")):
        for m in d.finditer(k):
            ekle(m.start(), m.end(), sebep)
    for i in _musteri_ifadeleri(sozluk):                     # çok sözcüklü müşteri adı: sözcükler art arda
        desen = r"(?<![a-z0-9])" + r"[\s._-]+".join(re.escape(w) for w in i.split()) + r"(?![a-z0-9])"
        for m in re.finditer(desen, k):
            ekle(m.start(), m.end(), "musteri")
    musteri = _musteri_sozcukleri(sozluk)
    for m in H._OZ_SOZCUK.finditer(s):
        govde = re.split(r"['’]", m.group(0), 1)[0].rstrip(".-")
        if not govde:
            continue
        a, b = m.start(), m.start() + len(govde)
        kg = H.katla(govde)
        if kg in musteri or set(re.findall(r"[a-z0-9]+", kg)) & musteri:
            ekle(a, b, "musteri")
            continue
        if not govde[0].isupper():
            continue
        if kg in H._OZ_ADLAR:
            ekle(a, b, "kisi")
            continue
        harfler = re.sub(r"[^A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû]", "", govde)
        if harfler and harfler.upper() == harfler and len(harfler) >= 2:
            if not _buyuk_izinli(govde):
                ekle(a, b, "kisi")                            # bilinmeyen büyük harfli ad: firma/kişi olabilir
            continue
        once = s[:a].rstrip()
        if not once or once[-1] in ".!?:;\"'“”‘’(«·":
            continue                                          # cümle başı: büyük harf olağan
        if kg in izinli:
            continue
        ekle(a, b, "kisi")                                    # bilinmeyen özel ad
    if H._OZ_FIYAT.search(k) or H._OZ_FIYAT_ISO.search(s) or any(unicodedata.category(c) == "Sc" for c in s):
        for m in H._OZ_FIYAT.finditer(k):                     # fiyat bağlamı: fiyat sözcüğü + bütün sayılar gizli
            ekle(m.start(), m.end(), "fiyat")
        for d in (H._OZ_FIYAT_ISO, _SAYI):
            for m in d.finditer(s):
                ekle(m.start(), m.end(), "fiyat")
        for i, c in enumerate(s):
            if unicodedata.category(c) == "Sc":
                ekle(i, i + 1, "fiyat")
    for m in H.YASAK.finditer(s):                              # son emniyet: YASAK'ın tuttuğu her şey
        ekle(m.start(), m.end(), "yasak")
    return out


# Kaynak/referans adı (hareket.KAYNAK_AD · _OZ_KAYNAK, sebep "kaynak") ████ ile örtülmez, metinden KALKAR (kullanıcı 8-9 Eki: "yok et";
# hafıza gorunur-ad-kurali): cümle adsız okunur, parça yine "gizli" sayılır. Kaldırılan adın bıraktığı boş ayraç ("x + + y", "( + y")
# toplanır. Başka sebeple birleşen aralık (ör. yol + kaynak adı) ████ kalır.
_AYRAC = r"[+·,;/&]"


def _kaldirma_izi(t):
    # Yalnız BOŞLUKLA ayrılmış ayraç toplanır/atılır (denetçi #156 3. tur): "+90 …" ya da "https://" gibi bitişik işarete dokunulmaz.
    t = re.sub(r"(?<!\S)(%s)(?:\s+%s(?!\S))+" % (_AYRAC, _AYRAC), r"\1", t)    # art arda ayraç tek
    t = re.sub(r"\(\s*%s(?=\s)\s*" % _AYRAC, "(", t)
    t = re.sub(r"(?<=\s)%s\s*\)" % _AYRAC, ")", t)
    t = re.sub(r"\(\s*\)", "", t)
    t = re.sub(r"^\s*%s(?=\s|$)\s*|(?<=\s)%s\s*$" % (_AYRAC, _AYRAC), "", t)
    t = re.sub(r"\s+([.,;:!?)])", r"\1", t)                      # adın ardındaki noktalama sözcüğe yapışır
    return re.sub(r"(?<=\w)[-_](?=\s|$)", "", t)                   # "x-<ad>" kalkınca sarkan tire


def _uygula(s, bulgular, sebepler=None):
    if not bulgular:
        return s, 0
    birlesik = []
    for a, b, sebep in sorted(bulgular):
        if birlesik and a <= birlesik[-1][1]:
            birlesik[-1][1] = max(birlesik[-1][1], b)
            birlesik[-1][2] |= {sebep}
        else:
            birlesik.append([a, b, {sebep}])
            if sebepler is not None:
                sebepler[sebep] += 1                           # birleşen aralığın ilk sebebi sayılır
    out, i = [], 0
    for x in birlesik:                                         # kaynak adına değen aralık kalkar (kişi · adres · terim ile birleşse de;
        x[2] = "kaynak" in x[2]                                # denetçi #156 a: "Andrew Tate" ████ kalıyordu); kaldırma örtüden çok gizler
    for a, b, kaldir in birlesik:
        out += [s[i:a], "" if kaldir else GIZLI]
        i = b
    out.append(s[i:])
    t = _SATIR_NO.sub("", "".join(out))
    if any(x[2] for x in birlesik):
        t = _kaldirma_izi(re.sub(r"\s{2,}", " ", t)).strip()
        if s[:1].isupper() and t[:1].islower():
            t = t[0].upper() + t[1:]                            # baştaki ad kalkınca cümle başı büyük kalır
    t = re.sub(r"████(?:[\s·,:;/'’()+=-]*████)+", GIZLI, t)    # art arda gizli parçalar tek ████
    return re.sub(r"\s{2,}", " ", t).strip(), len(birlesik)


def kaynak_kaldir(metin):
    """Yalnız kaynak/referans adı sınıfını (hareket._OZ_KAYNAK) kaldırır → (metin, kaldırılan parça). Yayımlanmış metni YENİDEN süzmek
    içindir (--kaynak-suz): öteki sınıflar zaten basımda maskelendi; müşteri sözlüğü yeniden uygulanmaz (iş ortağı adı kalır)."""
    if not isinstance(metin, str) or metin == GIZLI:
        return metin, 0
    bul = []
    k = _hizali_katla(metin)
    for m in H._OZ_KAYNAK.finditer(k):
        a, b = m.start(), m.end()
        while a > 0 and metin[a - 1].isalnum():
            a -= 1
        while b < len(metin) and metin[b].isalnum():
            b += 1
        sa, sb = metin.rfind(" ", 0, a) + 1, (metin.find(" ", b) + 1 or len(metin) + 1) - 1
        if re.search(r"[@/\\:]|\.[A-Za-z]{2,}(?![\w-])", metin[sa:sb]):
            bul.append((sa, sb, "ic_iz"))               # adres/e-posta/yol içindeki ad: sözcük tümden ████ (kalan parça sızmaz)
            continue
        bul.append((a, b, "kaynak"))
    return _uygula(metin, bul) if bul else (metin, 0)


def maskele(metin, sozluk, izinli, sebepler=None):
    """Serbest metin → (maskeli metin, gizlenen parça sayısı). sebepler: Counter verilirse gizlenen parçaların sebebi sayılır."""
    if not isinstance(metin, str):
        return None, 0
    s = _EMDASH.sub(" · ", metin.replace("\r", " ").replace("\n", " ")).strip()
    toplam = 0
    for _ in range(3):
        b = _bulgular(s, sozluk, izinli)
        if not b:
            break
        s, n = _uygula(s, b, sebepler)
        toplam += n
    return s, toplam


def metin_sebebi(metin, sozluk, izinli, ust=METIN_UST):
    """METİN kapısı: None = yayınlanabilir; değilse ilk bulgunun sebep kodu. Dedektör maskeyle aynı (_bulgular)."""
    if not isinstance(metin, str) or not metin.strip():
        return "bicim"
    if len(metin) > ust + 1:
        return "uzunluk"
    if re.search(r"[<>{}\\\x00-\x1f\x7f-\x9f—–]", metin):
        return "bicim"
    b = _bulgular(metin, sozluk, izinli)
    if b:
        return sorted(b)[0][2]
    g = metin.replace(GIZLI, " ")
    if H.musteri_esles(g, sozluk):
        return "musteri"
    return None


def _kisalt(s, ust):
    if len(s) <= ust:
        return s
    kes = s[:ust - 1]
    kes = kes[:kes.rfind(" ")] if " " in kes[ust // 2:] else kes
    return kes.rstrip(" ·,;:") + "…"


def yayin_metni(ham, sozluk, izinli, ust=METIN_UST):
    """Serbest metin → {"metin", "gizli" (gizlenen parça sayısı), "sebep" (alan tümden gizlendiyse)}. Metin yoksa None."""
    if ham is None:
        return None
    say = collections.Counter()
    m, n = maskele(MM.kayit_cevir(ham), sozluk, izinli, say)      # KA23: kayıttaki "müşteri" = Recla'nın iş ortağı (O)
    m = _kisalt(m, ust)
    sebep = metin_sebebi(m, sozluk, izinli, ust)
    if sebep or not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3,}", m.replace(GIZLI, "")):
        return {"metin": GIZLI, "gizli": max(n, 1), "sebep": sebep or "tumu_gizli", "gizli_sebep": dict(sorted(say.items()))}
    return {"metin": m, "gizli": n, "sebep": None, "gizli_sebep": dict(sorted(say.items()))}


# ——— kadro dosyaları ————————————————————————————————————————————————————————————————————————————————————————————————————
def _satirlar(yol):
    m = _oku(yol)
    return m.splitlines() if m is not None else None


def kadro_oku(k, rol):
    """Bir rolün KIMLIK · HAFIZA · GECMIS'inden İÇ kayıt (yol ve ham metin taşır; yayına maske + kapı ile çıkar)."""
    d = k.kadro / rol
    kim, haf, gec = _satirlar(d / "KIMLIK.md"), _satirlar(d / "HAFIZA.md"), _satirlar(d / "GECMIS.md")
    out = {"klasor": d.is_dir(), "kimlik": None, "hafiza": None, "gecmis": None}
    if kim is not None:
        for i, s in enumerate(kim, 1):
            if s.startswith("**Görev (roller.json):**"):
                out["kimlik"] = {"satir": i, "metin": s.split(":**", 1)[1].strip(), "yol": d / "KIMLIK.md"}
                break
    if haf is not None:
        satir = [(i, s) for i, s in enumerate(haf, 1) if s.startswith("- ")]
        kaynakli = [(i, s) for i, s in satir if KAYNAK_AYIR in s]
        son = None
        if kaynakli:
            i, s = kaynakli[-1]
            govde = s[2:].split(KAYNAK_AYIR)[0].strip()
            e = ETIKET.match(govde)
            son = {"satir": i, "etiket": e.group(1) if e else None, "metin": govde[e.end():] if e else govde}
        out["hafiza"] = {"satir": len(satir), "kaynakli": len(kaynakli), "son": son, "yol": d / "HAFIZA.md",
                         "zaman": _mtime(d / "HAFIZA.md")}
    if gec is not None:
        satir = [(i, s) for i, s in enumerate(gec, 1) if s.startswith("- ")]
        son = None
        if satir:
            i, s = satir[-1]
            m = GECMIS_SATIR.match(s)
            son = {"satir": i, "tarih": m.group(1) if m else None, "sonuc": m.group(3) if m else None,
                   "metin": m.group(4) if m else s[2:]}
        out["gecmis"] = {"kosu": len(satir), "son": son, "yol": d / "GECMIS.md", "zaman": _mtime(d / "GECMIS.md")}
    return out


def siradaki(k, sonuc_yol):
    """SONUC'un "Sıradaki" bölümünün ilk dolu satırı ya da satır içi "Sıradaki:" → (satır no, metin) | None."""
    satir = _satirlar(k.sonuc(sonuc_yol)) if sonuc_yol else None
    if not satir:
        return None
    ic = False
    for i, s in enumerate(satir, 1):
        e = SIRADAKI_SATIR.match(s)
        if e and e.group(1).strip():
            return i, e.group(1).strip()
        if re.match(r"^#{1,4}\s", s):
            ic = bool(SIRADAKI_BASLIK.match(s))
            continue
        d = s.strip()
        if ic and d and not d.startswith(("|", "```", ">", "<!--")) and not set(d) <= set("-=*_ "):
            return i, re.sub(r"^\s*(\d+[.)]|[-*•])\s+", "", d)
    return None


# ——— fişler, dökümler, süreçler ——————————————————————————————————————————————————————————————————————————————————————————
FIS_ZAMAN = re.compile(r"^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)-")


def fis_dogum(ad, yol):
    """Fişin doğum anı: adındaki YYYYMMDD-HHMM (cip_uret basar); yoksa dosya saati. Fiş sonradan düzenlenebilir (.onceki kopyaları),
    dosya saati doğumu göstermez."""
    m = FIS_ZAMAN.match(ad)
    if m:
        y, a, g, s, d = map(int, m.groups())
        return dt.datetime(y, a, g, s, d, tzinfo=TR).timestamp()
    return _mtime(yol)


def gecmis_sonuclari(k, tablo):
    """Kadro GECMIS satırları: fiş adı → SONUC yolu (robotun kendi kaydı, kadro_denetle ekle --fis). En güvenilir eşleme."""
    out = {}
    for r in tablo:
        for s in _satirlar(k.kadro / r["anahtar"] / "GECMIS.md") or []:
            m = GECMIS_SATIR.match(s)
            if m and m.group(2).endswith(".md"):
                out[pathlib.Path(m.group(2)).name] = m.group(3)
    return out


def sonuc_bul(k, adaylar, esik):
    """SONUC adaylarından (GECMIS kaydı · fişin BİTİŞ'i) diskte olan VE koşunun başlangıcından sonra yazılmış ilki.
    Ad çakışması (29 Eyl 17:3x ölçüldü: bu fişin BİTİŞ'teki SONUC adını 02:25'te başka bir koşu yazmıştı) 'bitti' saydırmaz."""
    for a in adaylar:
        y = k.sonuc(a) if a else None
        mt = _mtime(y) if y else None
        if mt is not None and (esik is None or mt >= esik - 120):
            return y
    return None


# Oturum başlığı önekleri yayında 0 (5 Eki, denetçi 20261005-DENETCI-TEK-PROTOTIP-8138 §2): tablo tek yerde (k59_metin); kapı kalanı DURDURUR.
OTURUM_BASLIGI = k59_metin.OTURUM_BASLIGI
oturum_oneksiz = k59_metin.oturum_oneksiz


def fisler_oku(k, tablo, haric):
    """Fiş adı → {yol, baslik, rol (roller.json'da VARSA), rol_kaynak, sonuc (fişin kendi SONUC yolu), zaman}."""
    anahtarlar = {r["anahtar"] for r in tablo}
    out = {}
    for d in k.fisler:
        try:
            yollar = sorted(d.glob("*.md"))
        except OSError:
            continue
        for y in yollar:
            if y.name in SABLON or y.name in out:
                continue
            m = _oku(y)
            if not m:
                continue
            baslik = re.sub(r"^(LOCAL|WORKTREE) · ", "", m.splitlines()[0].strip())
            rol, kaynak = None, None
            b = BASLA.search(m)
            sen = re.search(r'Sen "([^"\n]+)"sun', m)
            sen_anahtar = kadro_katla(sen.group(1).split(" · ")[0].strip()) if sen else None
            if b and b.group(1) in anahtarlar:
                rol, kaynak = b.group(1), "basla"
            elif sen_anahtar in anahtarlar:
                # 'Sen "altyapi"sun': rol metni roller.json anahtarının KENDİSİ. 5 rolün deseni kendi anahtarını tutmuyor
                # (devir · app · musteri · satis · altyapi; ölçüldü 29 Eyl 17:5x) → 20260929-1636 fişi eşlenemiyordu.
                rol, kaynak = sen_anahtar, "sen_anahtar"
            else:
                rol = esle(sen.group(1) if sen else baslik, tablo, haric)
                kaynak = ("sen" if sen else "baslik") if rol else None
            son = next((b[0] for b in (SONUC_AD.findall(x) for x in BITIS_SATIR.findall(m)) if b), None) \
                or (SONUC_AD.findall(m) or [None])[-1]
            out[y.name] = {"yol": y, "baslik": oturum_oneksiz(re.sub(r"^#+\s*", "", baslik)), "rol": rol, "rol_kaynak": kaynak, "sonuc": son,
                           "zaman": _mtime(y), "dogum": fis_dogum(y.name, y)}
    return out


def _ilk_kullanici(yol, ust=400):
    """Dökümün ilk kullanıcı mesajının metni (akışla; en çok `ust` satır)."""
    try:
        with open(yol, encoding="utf-8", errors="replace") as f:
            for i, l in enumerate(f):
                if i > ust:
                    return None
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                if not isinstance(d, dict) or d.get("type") != "user":
                    continue
                c = (d.get("message") or {}).get("content")
                if isinstance(c, list):
                    c = next((x.get("text") for x in c if isinstance(x, dict) and x.get("type") == "text"), None)
                return c if isinstance(c, str) else None
    except OSError:
        return None
    return None


def dokumler(k):
    """Fiş adı → [döküm yolu] (ilk kullanıcı mesajı 'Fişi uygula: <fiş>'). Kök yoksa None (ölçülemedi, 0 değil)."""
    if not k.dokum.is_dir():
        return None
    out = collections.defaultdict(list)
    for y in sorted(k.dokum.glob("*/*.jsonl")):
        ilk = _ilk_kullanici(y)
        m = FIS_ILK.match(ilk) if ilk else None
        if m:
            out[pathlib.Path(m.group(1)).name].append(y)
    return out


def _kodla(cwd):
    """Çalışma dizini → döküm proje klasörü adı (Claude Code kuralı: harf/rakam dışı her karakter '-')."""
    return re.sub(r"[^A-Za-z0-9]", "-", cwd)


def surecler():
    """Canlı claude CLI süreçlerinin proje klasörü sayımı: Counter | None (ölçülemedi). Yalnız çalışma dizini okunur."""
    try:
        ps = subprocess.run(["/bin/ps", "-axo", "pid=,command="], capture_output=True, text=True, timeout=20).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    pidler = []
    for l in ps.splitlines():
        p = l.strip().split(None, 1)
        # yürütülebilir yol boşluk taşıyabilir ("Application Support"): ilk "/claude " ya da "/claude.exe " yolun sonudur.
        # Masaüstü sarmalayıcısı (Helpers/disclaimer) ve tarayıcı köprüsü (--chrome-native-host) oturum süreci değildir.
        if len(p) == 2 and re.match(r"^/.*?/claude(?:\.exe)? ", p[1] + " ") and "/Helpers/disclaimer" not in p[1] \
                and "--chrome-native-host" not in p[1]:
            pidler.append(p[0])
    if not pidler:
        return collections.Counter()
    try:
        ls = subprocess.run(["/usr/sbin/lsof", "-a", "-p", ",".join(pidler), "-d", "cwd", "-Fn"], capture_output=True,
                            text=True, timeout=30).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    return collections.Counter(_kodla(l[1:]) for l in ls.splitlines() if l.startswith("n/"))


# ——— bir koşunun logu ————————————————————————————————————————————————————————————————————————————————————————————————————
def _icerik_metni(c):
    if isinstance(c, str):
        return c
    if isinstance(c, list):
        return "\n".join(x.get("text", "") for x in c if isinstance(x, dict) and isinstance(x.get("text"), str))
    return ""


_PR_AC = re.compile(r"(?<![\w-])gh\s+pr\s+create(?![\w-])")
_PR_NO = re.compile(r"/pull/(\d{1,6})(?!\d)")
_COMMIT = re.compile(r"(?<![\w-])git\s+(?:-C\s+\S+\s+|-c\s+\S+\s+)*commit(?![\w-])")
_PUSH = re.compile(r"(?<![\w-])git\s+(?:-C\s+\S+\s+|-c\s+\S+\s+)*push(?![\w-])")


def log_oku(yol):
    """Döküm → {ilk, son, adimlar:[{z,t,s,r}], pr:[], commit, push, son_dur}. Akışla okunur; komut/yol/içerik TUTULMAZ:
    tool_use girdisi yalnız sınıflayıcıya gider, sonuç gelince sınıf kodu kalır, girdi düşer."""
    ilk = son = None
    adimlar, bekleyen, pr = [], {}, []
    commit = push = 0
    son_dur = None
    try:
        f = open(yol, encoding="utf-8", errors="replace")
    except OSError:
        return None
    with f:
        for l in f:
            try:
                d = json.loads(l)
            except ValueError:
                continue
            if not isinstance(d, dict):
                continue
            ts = d.get("timestamp")
            if isinstance(ts, str) and ts:
                ilk = ts if ilk is None or ts < ilk else ilk
                son = ts if son is None or ts > son else son
            m = d.get("message")
            if not isinstance(m, dict) or not isinstance(m.get("content"), list):
                continue
            if d.get("type") == "assistant":
                son_dur = m.get("stop_reason") or son_dur
                for c in m["content"]:
                    if isinstance(c, dict) and c.get("type") == "tool_use":
                        ad = str(c.get("name") or "")
                        girdi = c.get("input") if isinstance(c.get("input"), dict) else {}
                        adimlar.append({"z": ts, "t": H.adim_turu(ad), "s": None, "r": None})
                        bekleyen[c.get("id")] = (len(adimlar) - 1, ad, girdi)
            elif d.get("type") == "user":
                for c in m["content"]:
                    if not (isinstance(c, dict) and c.get("type") == "tool_result"):
                        continue
                    b = bekleyen.pop(c.get("tool_use_id"), None)
                    if b is None:
                        continue
                    i, ad, girdi = b
                    sonuc = {"is_error": c.get("is_error") is True, "content": c.get("content")}
                    s, r = HS.sinifla(ad, girdi, sonuc)
                    adimlar[i]["s"], adimlar[i]["r"] = sorted(s), r
                    komut = girdi.get("command") if ad == "Bash" and isinstance(girdi.get("command"), str) else ""
                    if komut and "H4" not in s:
                        if _PR_AC.search(komut):
                            pr += [int(n) for n in _PR_NO.findall(_icerik_metni(c.get("content")))]
                        commit += bool(_COMMIT.search(komut))
                        push += bool(_PUSH.search(komut))
    for i, ad, girdi in bekleyen.values():
        s, r = HS.sinifla(ad, girdi, None)
        adimlar[i]["s"], adimlar[i]["r"] = sorted(s), r
    for a in adimlar:
        a["z"] = _zaman(a["z"])
    son_an = H.zaman_coz(son) if son else None
    return {"ilk": _zaman(ilk), "son": _zaman(son), "son_sn": son_an.timestamp() if son_an else None, "adimlar": adimlar,
            "pr": sorted(set(pr)), "commit": commit, "push": push, "son_dur": son_dur}


def _ozet_say(adimlar):
    say = collections.Counter()
    for a in adimlar:
        for s in a["s"] or ():
            say[s] += 1
    return {"toplam": len(adimlar), "okunan": say["H1"], "yapilan": say["H5"], "basarisiz": say["H4"], "uretilen": say["H6"],
            "olculen": say["H2"], "devredilen": say["H11"], "ayrinti_gizli": len(adimlar)}


def _log_satiri(a):
    return {"z": a["z"], "t": a["t"], "s": a["s"], "r": a["r"], "a": GIZLI}


def asistanlar(dokum_yol, simdi_sn, surec_var):
    """Oturumun alt ajanları ve iş akışı ajanları: '<robot>'un asistan robotu' (Kural 4). spawnDepth > 1 → asistanın asistanı."""
    kok = dokum_yol.with_suffix("") / "subagents"
    if not kok.is_dir():
        return []
    out = []
    for y in sorted(kok.rglob("agent-*.jsonl"), key=lambda p: (_mtime(p) or 0, p.name)):
        lg = log_oku(y)
        if lg is None:
            continue
        meta = {}
        try:
            meta = json.loads(y.with_name(y.name[:-len(".jsonl")] + ".meta.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            pass
        try:
            derinlik = int(meta.get("spawnDepth") or 1)
        except (TypeError, ValueError):
            derinlik = 1
        yas = max(0.0, simdi_sn - (lg["son_sn"] if lg["son_sn"] is not None else (_mtime(y) or 0)))
        if yas < KOSAN_SN and surec_var:
            durum = "kosuyor"
        elif lg["son_dur"] == "end_turn":
            durum = "bitti"
        elif yas < YARIM_SN and surec_var is not False:
            durum = "beklemede"
        else:
            durum = "yarim"
        out.append({"tur": "is_akisi" if "workflows" in y.parts else "alt_ajan", "ust": "robot" if derinlik <= 1 else "asistan",
                    "baslangic": lg["ilk"], "son_yazim": lg["son"], "durum": durum, "adim": _ozet_say(lg["adimlar"]),
                    "log": [_log_satiri(a) for a in lg["adimlar"]]})
    for i, a in enumerate(out, 1):
        a["no"] = i
    return out


def durum_olc(dokum_yol, son_sn, sonuc_var, surec_sayim, simdi_sn, fis_zaman):
    """Koşunun durumu + kanıtı. Sahte canlılık yok: 'kosuyor' için iki ayak da ölçülmüş olmalı.
    Son yazım = dökümün son ZAMAN DAMGALI kaydı; dosya saati değil: masaüstü uygulaması bitmiş dökümün sonuna zaman damgasız
    başlık kaydı ekliyor, dosya saati tazeleniyor (ölçüldü 29 Eyl 17:3x: 28 Eyl'in 12 bitmiş koşusu 1,5 saat önce yazılmış görünüyordu)."""
    mt = son_sn if son_sn is not None else (_mtime(dokum_yol) if dokum_yol else None)
    yas = round(max(0.0, simdi_sn - mt), 1) if mt is not None else None
    proje = dokum_yol.parent.name if dokum_yol else None
    if surec_sayim is None:
        surec = None                                            # ölçülemedi
    else:
        surec = bool(proje and surec_sayim.get(proje, 0) > 0)
    if yas is not None and yas < KOSAN_SN and surec is True:
        durum = "kosuyor"
    elif sonuc_var:
        durum = "bitti"
    elif surec is True and yas is not None and yas < YARIM_SN:
        durum = "beklemede"
    elif (yas if yas is not None else simdi_sn - (fis_zaman or 0)) < YARIM_SN:
        durum = "beklemede"
    else:
        durum = "yarim"
    return durum, {"son_yazim_sn": yas, "surec": surec, "surec_olcu": "proje_dizini", "sonuc": bool(sonuc_var),
                   "dokum": dokum_yol is not None}


def _defter_zamani(tarih, saat):
    """Defter satırının zamanı: 'HH:MM' ölçülmüşse tam ISO; '08:3x' gibi yaklaşık saatte yalnız gün (uydurma dakika yok)."""
    if not (isinstance(tarih, str) and re.match(r"^\d{4}-\d\d-\d\d$", tarih)):
        return None
    if isinstance(saat, str) and re.match(r"^\d\d:\d\d$", saat):
        return tarih + "T" + saat + ":00+03:00"
    return tarih


def defter_sayimi(k, fis_adlari):
    """Eylem defteri: fiş adını (uzantısız) anan satır sayısı ve son satırın saati. Satır metni tutulmaz."""
    out = {}
    if not k.defter.is_dir():
        return None
    koklar = {a[:-3] if a.endswith(".md") else a: a for a in fis_adlari}
    desen = re.compile("|".join(re.escape(x) for x in sorted(koklar, key=len, reverse=True))) if koklar else None
    for y in sorted(k.defter.glob("*.jsonl")):
        try:
            satirlar = y.read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError:
            continue
        for s in satirlar:
            if not desen:
                break
            bulunan = set(desen.findall(s))
            if not bulunan:
                continue
            try:
                d = json.loads(s)
            except ValueError:
                d = {}
            zaman = _defter_zamani(d.get("tarih"), d.get("saat")) if isinstance(d, dict) else None
            for b in bulunan:
                e = out.setdefault(koklar[b], {"satir": 0, "son": None})
                e["satir"] += 1
                if zaman and (e["son"] is None or zaman > e["son"]):
                    e["son"] = zaman
    return out


# ——— toplama ————————————————————————————————————————————————————————————————————————————————————————————————————————————
def _alan(ham, belge, satir, zaman, olcum, sozluk, izinli, ust=METIN_UST):
    """Kural 3 alanı: yayın metni + kaynak izi (belge türü + satır; yol değil) + ölçüm saati."""
    y = yayin_metni(ham, sozluk, izinli, ust) if ham is not None else None
    return {"metin": y["metin"] if y else None, "gizli": y["gizli"] if y else 0, "sebep": y["sebep"] if y else None,
            "gizli_sebep": y["gizli_sebep"] if y else {}, "olculmedi": y is None,
            "kaynak": {"belge": belge, "satir": satir, "zaman": _zaman(zaman)}, "olcum": olcum}


def topla(k=None, simdi=None, sozluk=None, surec_sayim="olc"):
    """Bütün kaynakları okur → (kalici, {rol: kosular}). Kapı AYRI (kapi()). sozluk: müşteri sözlüğü (None → hareket'ten;
    okunamazsa hareket.HareketDurdu ile DURUR). surec_sayim: Counter | None | "olc"."""
    k = k or Kokler()
    simdi = simdi or dt.datetime.now(TR)
    simdi_sn = simdi.timestamp()
    olcum = _zaman(simdi)
    if sozluk is None:
        sozluk = H.musteri_sozlugu()
    if surec_sayim == "olc":
        surec_sayim = surecler()
    tablo, haric = roller(k)
    izinli = _izinli_sozcukler(tablo)
    fl = fisler_oku(k, tablo, haric)
    gs = gecmis_sonuclari(k, tablo)
    dk = dokumler(k)
    defter = defter_sayimi(k, list(fl))
    kosular = {r["anahtar"]: [] for r in tablo}
    eslenemeyen = 0
    for ad, f in sorted(fl.items(), key=lambda x: (x[1]["zaman"] or 0, x[0])):
        if f["rol"] not in kosular:
            eslenemeyen += 1
            continue
        yollar = (dk or {}).get(ad) or [None]
        for dy in yollar:
            lg = log_oku(dy) if dy else None
            ilk = H.zaman_coz(lg["ilk"]) if lg and lg["ilk"] else None
            sonuc_yol = sonuc_bul(k, (gs.get(ad), f["sonuc"]), ilk.timestamp() if ilk else f["dogum"])
            sonuc_var = sonuc_yol is not None
            durum, kanit = durum_olc(dy, lg["son_sn"] if lg else None, sonuc_var, surec_sayim, simdi_sn, f["dogum"])
            kanit["olcum"] = olcum
            asis = asistanlar(dy, simdi_sn, kanit["surec"]) if dy else []
            baslik = yayin_metni(f["baslik"], sozluk, izinli, BASLIK_UST)
            df = (defter or {}).get(ad)
            kosular[f["rol"]].append({
                "baslik": baslik["metin"], "baslik_gizli": baslik["gizli"], "tarih": _zaman(f["zaman"]),
                "baslangic": lg["ilk"] if lg else None, "son_yazim": lg["son"] if lg else None,
                "durum": durum, "kanit": kanit,
                "kaynak": {"fis": True, "dokum": dy is not None, "sonuc": sonuc_var,
                           "defter": df["satir"] if df else (0 if defter is not None else None),
                           "rol_kaynak": f["rol_kaynak"]},
                "defter_son": df["son"] if df else None,
                "pr": lg["pr"] if lg else [], "commit": lg["commit"] if lg else 0, "push": lg["push"] if lg else 0,
                "adim": _ozet_say(lg["adimlar"]) if lg else None,
                "asistan": [{x: a[x] for x in a if x != "log"} for a in asis],
                "log": [_log_satiri(a) for a in lg["adimlar"]] if lg else [],
                "asistan_log": [{"no": a["no"], "log": a["log"]} for a in asis],
                "_ic": {"fis": str(f["yol"]), "dokum": str(dy) if dy else None, "sonuc": str(sonuc_yol) if sonuc_yol else None},
            })
    robotlar = []
    for r in tablo:
        a = r["anahtar"]
        ks = sorted(kosular[a], key=lambda x: (x["baslangic"] or x["tarih"] or "", x["baslik"]))
        for i, x in enumerate(ks, 1):
            x["no"] = i
        kosular[a] = ks
        kd = kadro_oku(k, a)
        kim, haf, gec = kd["kimlik"], kd["hafiza"], kd["gecmis"]
        ne_yapar = _alan(kim["metin"] if kim else r.get("gorev"), "kimlik" if kim else "rol_tablosu",
                         kim["satir"] if kim else None, _mtime(kim["yol"]) if kim else _mtime(k.kadro / "roller.json"),
                         olcum, sozluk, izinli)
        gson = gec["son"] if gec else None
        ne_olctu = _alan(gson["metin"] if gson else None, "gecmis", gson["satir"] if gson else None,
                         gec["zaman"] if gec else None, olcum, sozluk, izinli)
        hson = haf["son"] if haf else None
        ne_ogrendi = _alan(hson["metin"] if hson else None, "hafiza", hson["satir"] if hson else None,
                           haf["zaman"] if haf else None, olcum, sozluk, izinli)
        if ne_ogrendi and hson:
            ne_ogrendi["etiket"] = ETIKET_KOD.get(H.katla(hson["etiket"] or ""))
        sr = siradaki(k, gson["sonuc"]) if gson else None
        sonraki = _alan(sr[1] if sr else None, "sonuc", sr[0] if sr else None,
                        _mtime(k.sonuc(gson["sonuc"])) if (gson and gson["sonuc"]) else None, olcum, sozluk, izinli)
        say = collections.Counter(x["durum"] for x in ks)
        son = ks[-1] if ks else None
        simdi_kos = [x for x in ks if x["durum"] == "kosuyor"]
        robotlar.append({
            "anahtar": a, "ad": yayin_adi(r)[0], "ad_en": yayin_adi(r)[1],
            "ne_yapar": ne_yapar, "ne_olctu": ne_olctu, "ne_ogrendi": ne_ogrendi, "sonraki_adim": sonraki,
            "hafiza": {"satir": haf["satir"] if haf else None, "kaynakli": haf["kaynakli"] if haf else None},
            "gecmis": {"kosu": gec["kosu"] if gec else None, "son_tarih": gson["tarih"] if gson else None},
            "kosu": {"toplam": len(ks), **{d: say.get(d, 0) for d in DURUM}},
            "son_kosu": ({"no": son["no"], "baslik": son["baslik"], "durum": son["durum"], "baslangic": son["baslangic"],
                          "son_yazim": son["son_yazim"]} if son else None),
            "simdi": [{"no": x["no"], "baslik": x["baslik"], "son_yazim": x["son_yazim"],
                       "son_yazim_sn": x["kanit"]["son_yazim_sn"], "adim": (x["adim"] or {}).get("toplam", 0),
                       "asistan": len(x["asistan"])} for x in simdi_kos],
            "kaynak_izi": {"kimlik": kim is not None, "hafiza": haf is not None, "gecmis": gec is not None,
                           "fis": len(ks), "dokum": sum(1 for x in ks if x["kaynak"]["dokum"]),
                           "sonuc": sum(1 for x in ks if x["kaynak"]["sonuc"]),
                           "defter": sum((x["kaynak"]["defter"] or 0) for x in ks)},
            "yol": yol(a), "log": "/robots/%s/log" % yol(a), "kosular": "/robots/%s/kosular.json" % yol(a),
        })
    kalici = {
        "surum": SURUM, "olcum": olcum,
        "olcu": {"kosan_sn": KOSAN_SN, "yarim_sn": YARIM_SN, "surec": "olculmedi" if surec_sayim is None else "proje_dizini",
                 "dokum": "olculmedi" if dk is None else "okundu", "defter": "olculmedi" if defter is None else "okundu"},
        "robot_sayisi": len(robotlar),
        "kosu_sayisi": sum(r["kosu"]["toplam"] for r in robotlar),
        "kosan_sayisi": sum(r["kosu"]["kosuyor"] for r in robotlar),
        "eslenemeyen_fis": eslenemeyen,
        "durum_ad": {d: list(DURUM_AD[d]) for d in DURUM}, "belge_ad": {b: list(BELGE_AD[b]) for b in BELGE},
        "robotlar": robotlar,
    }
    return kalici, {a: {"surum": SURUM, "olcum": olcum, "robot": a, "ad": next(yayin_adi(r)[0] for r in tablo if r["anahtar"] == a),
                        "kosular": ks} for a, ks in kosular.items()}


# ——— kapı ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
YAYIN_ALAN = ("metin", "baslik")            # serbest metin taşıyabilen tek alanlar (maskeden geçmiş)
SERBEST_DISI = re.compile(r"^(?:████|[a-z0-9_]+|/robots/[a-z0-9-]+(?:/log|/kosular\.json)|\d{4}-\d\d-\d\d(?:T[\d:]+[+-]\d\d:\d\d)?"
                          r"|H\d{1,2}|[a-z]+-?[a-z]*)$")


def yayinlik(kosu_dosyasi):
    """İç alanları (_ic) atar: yayına gidecek biçim."""
    return {**kosu_dosyasi, "kosular": [{x: v for x, v in k.items() if not x.startswith("_")} for k in kosu_dosyasi["kosular"]]}


def _dolas(o, yol=()):
    if isinstance(o, dict):
        for x, v in o.items():
            yield from _dolas(v, yol + (x,))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from _dolas(v, yol + (i,))
    else:
        yield yol, o


def kapi(kalici, kosu_dosyalari, tablo, sozluk, izinli):
    """İki katman (biri düşerse hiçbir dosya yazılmaz):
      ① YAPI: robot kümesi == roller.json (sıra dahil; uydurma/eksik rol DURUR) · durum/adım türü/sınıf/ret sabit kümeden ·
         zaman biçimi · 'kosuyor' iki ayaklı kanıtla (son yazım < KOSAN_SN VE surec True), değilse DURUR (sahte canlılık).
      ② METİN: yayına gidecek her dizge: serbest alan (metin · baslik) METİN kapısından; öteki her dizge kısa kod/zaman/iç
         bağlantı biçiminde olmalı. Son emniyet: bütün JSON'da hareket.YASAK."""
    beklenen = [r["anahtar"] for r in tablo]
    gelen = [r.get("anahtar") for r in kalici.get("robotlar", [])]
    if gelen != beklenen:
        uydurma = [a for a in gelen if a not in beklenen]
        eksik = [a for a in beklenen if a not in gelen]
        raise KaliciDurdu("kalici YAPI: robot kümesi rol tablosuyla aynı değil (uydurma %d · eksik %d); basılmadı"
                          % (len(uydurma), len(eksik)))
    if kalici.get("robot_sayisi") != len(beklenen):
        raise KaliciDurdu("kalici YAPI: robot_sayisi rol tablosundan değil; basılmadı")
    if set(kosu_dosyalari) != set(beklenen):
        raise KaliciDurdu("kalici YAPI: koşu dosyası kümesi rol tablosuyla aynı değil; basılmadı")
    sinif = set(HS.SINIF)
    ret = set(HS.RET)
    for a, kd in kosu_dosyalari.items():
        for x in kd["kosular"]:
            if x["durum"] not in DURUM:
                raise KaliciDurdu("kalici YAPI: %s koşu %s durumu sözlük dışı; basılmadı" % (a, x.get("no")))
            kn = x["kanit"]
            if x["durum"] == "kosuyor" and not (kn.get("surec") is True and isinstance(kn.get("son_yazim_sn"), (int, float))
                                                 and kn["son_yazim_sn"] < KOSAN_SN):
                raise KaliciDurdu("kalici YAPI: %s koşu %s 'koşuyor' ama kanıtı yok (sahte canlılık); basılmadı" % (a, x.get("no")))
            if x["durum"] == "bitti" and not kn.get("sonuc"):
                raise KaliciDurdu("kalici YAPI: %s koşu %s 'bitti' ama SONUC yok; basılmadı" % (a, x.get("no")))
            for g in [x["log"]] + [s["log"] for s in x.get("asistan_log", [])]:
                for s in g:
                    if s["t"] not in ADIM_TUR or not set(s["s"] or ()) <= sinif or (s["r"] is not None and s["r"] not in ret) \
                            or s["a"] != GIZLI or (s["z"] is not None and not ZAMAN.match(s["z"])):
                        raise KaliciDurdu("kalici YAPI: %s koşu %s log satırı sözlük dışı; basılmadı" % (a, x.get("no")))
            for s in x.get("asistan", []):
                if s["tur"] not in ASISTAN_TUR or s["durum"] not in DURUM:
                    raise KaliciDurdu("kalici YAPI: %s koşu %s asistanı sözlük dışı; basılmadı" % (a, x.get("no")))
                if s["durum"] == "kosuyor" and kn.get("surec") is not True:
                    raise KaliciDurdu("kalici YAPI: %s asistanı 'koşuyor' ama süreç kanıtı yok; basılmadı" % a)
    for r in kalici["robotlar"]:
        for alan in ("ne_yapar", "ne_olctu", "ne_ogrendi", "sonraki_adim"):
            a = r[alan]
            if not set(a.get("gizli_sebep") or {}) <= set(SEBEP) or (a.get("sebep") and a["sebep"] not in SEBEP) \
                    or a["kaynak"]["belge"] not in BELGE:
                raise KaliciDurdu("kalici YAPI: %s %s sebep/belge kodu sözlük dışı; basılmadı" % (r["anahtar"], alan))
        for s in r["simdi"]:
            if not (isinstance(s.get("son_yazim_sn"), (int, float)) and s["son_yazim_sn"] < KOSAN_SN):
                raise KaliciDurdu("kalici YAPI: %s 'şu an koşan' listesinde eski döküm (sahte canlılık); basılmadı" % r["anahtar"])
    if "fabrika" in kalici:   # §DM: fabrika kartları rol sözlüğünde değil; tek kaynak (hat.json) kapısından geçer
        try:
            FK.kapi_kalici(kalici["fabrika"], FK.hat_oku())
        except FK.FabrikaDurdu as e:
            raise KaliciDurdu("kalici %s; basılmadı" % e)
    tum = [("kalici", {x: v for x, v in kalici.items() if x != "fabrika"})] + [(a, yayinlik(kd)) for a, kd in kosu_dosyalari.items()]
    for ad, belge in tum:
        for yol, v in _dolas(belge):
            if not isinstance(v, str):
                continue
            son = yol[-1] if yol else ""
            if son in YAYIN_ALAN:
                if v != GIZLI and metin_sebebi(v, sozluk, izinli, BASLIK_UST if son == "baslik" else METIN_UST):
                    raise KaliciDurdu("kalici METİN: %s → %s serbest metin kapıdan geçmedi (%s); basılmadı"
                                      % (ad, "/".join(map(str, yol[-3:])), metin_sebebi(v, sozluk, izinli)))
            elif son in ("ad", "ad_en") or (len(yol) >= 2 and yol[-2] in ("durum_ad", "belge_ad")) or (len(yol) >= 3 and yol[-3] in ("durum_ad", "belge_ad")):
                if v not in {x for r in tablo for x in yayin_adi(r)} and v not in {t for p in list(DURUM_AD.values()) + list(BELGE_AD.values()) for t in p}:
                    raise KaliciDurdu("kalici METİN: %s → ad alanı sözlük dışı; basılmadı" % ad)
            elif not SERBEST_DISI.match(v):
                raise KaliciDurdu("kalici METİN: %s → %s kod alanında serbest metin; basılmadı" % (ad, "/".join(map(str, yol[-3:]))))
        ham = json.dumps(belge, ensure_ascii=False)
        g = ham.replace(GIZLI, " ")
        if H.YASAK.search(g) or re.search(r"[—–]", g):
            m = H.YASAK.search(g)
            raise KaliciDurdu("kalici METİN: %s içinde yasak iz (%s…); basılmadı" % (ad, (m.group(0)[:2] if m else "—")))
        if OTURUM_BASLIGI.search(g):
            raise KaliciDurdu("kalici METİN: %s içinde oturum başlığı %d; basılmadı" % (ad, len(OTURUM_BASLIGI.findall(g))))
    return True


# ——— yazma ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
def yaz(hedef, kalici, kosu_dosyalari):
    hedef = pathlib.Path(hedef)
    yazilan = []
    (hedef / "robots").mkdir(parents=True, exist_ok=True)
    y = hedef / "robots" / "kalici.json"
    y.write_text(json.dumps(kalici, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    yazilan.append(y)
    for a, kd in kosu_dosyalari.items():
        d = hedef / "robots" / yol(a)
        d.mkdir(parents=True, exist_ok=True)
        y = d / "kosular.json"
        y.write_text(json.dumps(yayinlik(kd), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        yazilan.append(y)
    return yazilan


# ——— ad iğnesi maskesi (5 Eki, #139 denetçi 2. tur ✗ · şef da92227b) ————————————————————————————————————————————————————
# robots/kalici.json ve robots/<rol>/kosular.json yayında (recla.app/robots/kalici.json → 200). /robots kartındaki maske (sayfa.py
# igneler) JSON'a gitmiyordu: onarım koşusunun metni satış adayının kısa adını + "A.Ş." HAM taşıdı (kalici.json:1502). Kaynakta,
# kapıdan ÖNCE, bütün yayın alanlarına (metin · baslik) günlüklerin ad iğneleri (kur_log KelimeIgne) ████; kapı kalanı DURDURUR.
def ad_igneleri():
    """Ad kümesi (kur_log.ad_kumesi: satış günlüğünün tek kelime ad iğneleri). Eşleşme kuralı kur_log AD KURALI (3. tur onarımı)."""
    import kur_log
    return kur_log.ad_kumesi()


def ad_maskesi(belgeler, igneler):
    """Yayın alanlarındaki (YAYIN_ALAN) ad iğnelerini ████ yapar (yerinde). Dönüş: gizlenen parça sayısı."""
    if not igneler:
        return 0
    import kur_log
    n = 0
    def gez(o):
        nonlocal n
        if isinstance(o, dict):
            for x, v in list(o.items()):
                if x in YAYIN_ALAN and isinstance(v, str) and v != GIZLI:
                    m, k = kur_log.ad_maske(v, igneler, GIZLI)
                    if k:
                        o[x], n = m, n + k
                        if x == "metin" and isinstance(o.get("gizli"), int):
                            o["gizli"] += k
                            if isinstance(o.get("gizli_sebep"), dict):
                                # sebep kodu mevcut sözlükten: ad iğnesi aday/işletme adının parçasıdır (hareket.SEBEP_AD "müşteri adı")
                                o["gizli_sebep"]["musteri"] = o["gizli_sebep"].get("musteri", 0) + k
                else:
                    gez(v)
        elif isinstance(o, list):
            for v in o:
                gez(v)
    for b in belgeler:
        gez(b)
    return n


def ad_kalan(belgeler, igneler):
    """Maskeden sonra yayın alanında kalan ad kelimeleri (katlanmış) kümesi: boş olmalı (AD KURALI)."""
    import kur_log
    kalan = set()
    for b in belgeler:
        for yol_, v in _dolas(b):
            if yol_ and yol_[-1] in YAYIN_ALAN and isinstance(v, str):
                kalan |= {kur_log.katla(v[a:z]) for a, z in kur_log.ad_araliklari(v, igneler)}
    return kalan


def uret(k=None, simdi=None, sozluk=None, surec_sayim="olc", igneler=()):
    """topla + ad maskesi + kapı. Dönüş (kalici, kosu_dosyalari). Kapı düşerse KaliciDurdu. igneler: ad_igneleri() (basım yolu)."""
    k = k or Kokler()
    if sozluk is None:
        sozluk = H.musteri_sozlugu()
    kalici, kd = topla(k, simdi, sozluk, surec_sayim)
    ad_maskesi([kalici] + list(kd.values()), igneler)
    kalici["fabrika"] = FK.kalici_bolumu(FK.hat_oku())   # §DM: kart yüzeyi /robots; 18 kadro rolüne dokunmaz, kendi kapısı (kapi)
    tablo, _ = roller(k)
    kapi(kalici, kd, tablo, sozluk, _izinli_sozcukler(tablo))
    if igneler and ad_kalan([kalici] + list(kd.values()), igneler):
        raise KaliciDurdu("kalici METİN: yayın alanında ad iğnesi kaldı (maske sonrası %d); basılmadı" % len(ad_kalan([kalici] + list(kd.values()), igneler)))
    return kalici, kd


def kaynak_suz(belgeler):
    """Yayın alanlarından (YAYIN_ALAN) kaynak adı sınıfını kaldırır (yerinde); gizli sayaçları aynı adet artar. Dönüş: kaldırılan parça."""
    n = 0
    def gez(o):
        nonlocal n
        if isinstance(o, dict):
            for x, v in list(o.items()):
                if x in YAYIN_ALAN and isinstance(v, str):
                    y, k = kaynak_kaldir(v)
                    if not k:
                        continue
                    if not re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]{3,}", y.replace(GIZLI, "")):
                        y = GIZLI                               # yayin_metni kuralı: harfsiz kalan alan tümden gizli
                    o[x], n = y, n + k
                    sayac = "gizli" if x == "metin" else x + "_gizli"
                    if isinstance(o.get(sayac), int):
                        o[sayac] += k
                    if x == "metin" and isinstance(o.get("gizli_sebep"), dict):
                        o["gizli_sebep"]["kaynak"] = o["gizli_sebep"].get("kaynak", 0) + k
                else:
                    gez(v)
        elif isinstance(o, list):
            for v in o:
                gez(v)
    for b in belgeler:
        gez(b)
    return n


def kaynak_suz_main(hedef, kuru=False):
    """--kaynak-suz: hedefteki yayımlanmış JSON'a yalnız kaynak adı süzgeci + kapı. Ölçüm, koşu, sayı değişmez (gizli sayaçları hariç)."""
    hedef = pathlib.Path(hedef)
    kalici = json.loads((hedef / "robots" / "kalici.json").read_text(encoding="utf-8"))
    kd = {}
    for r in kalici["robotlar"]:
        y = hedef / "robots" / yol(r["anahtar"]) / "kosular.json"
        if y.is_file():
            kd[r["anahtar"]] = json.loads(y.read_text(encoding="utf-8"))
    n = kaynak_suz([kalici] + list(kd.values()))
    k = Kokler()
    tablo, _ = roller(k)
    sozluk = H.musteri_sozlugu()
    kapi(kalici, kd, tablo, sozluk, _izinli_sozcukler(tablo))
    print("kaynak-suz: kaldırılan parça %d · kosular.json %d" % (n, len(kd)))
    if kuru or not n:
        return 0
    for y in yaz(hedef, kalici, kd):
        print("yazıldı: %s (%d bayt)" % (os.path.relpath(y, hedef), y.stat().st_size))
    return 0


def ozet_satiri(kalici):
    r = kalici["robotlar"]
    return ("KALICI %s: %d robot · %d koşu (koşuyor %d · beklemede %d · bitti %d · yarım %d) · eşlenemeyen fiş %d · süreç %s"
            % (kalici["olcum"], kalici["robot_sayisi"], kalici["kosu_sayisi"], kalici["kosan_sayisi"],
               sum(x["kosu"]["beklemede"] for x in r), sum(x["kosu"]["bitti"] for x in r), sum(x["kosu"]["yarim"] for x in r),
               kalici["eslenemeyen_fis"], kalici["olcu"]["surec"]))


def main(argv=None):
    import argparse
    p = argparse.ArgumentParser(description="Kalıcı robotlar veri katmanı")
    p.add_argument("--kuru", action="store_true", help="yazma; özet bas")
    p.add_argument("--hedef", default=os.environ.get("RECLA_HEDEF") or str(DEPO))
    p.add_argument("--kaynak-suz", action="store_true",
                   help="yeni ölçüm YOK: yayımlanmış kalici.json + kosular.json'u yalnız kaynak adı sınıfıyla yeniden süz (kapıdan geçerse yazar)")
    a = p.parse_args(argv)
    if a.kaynak_suz:
        return kaynak_suz_main(a.hedef, a.kuru)
    try:
        kalici, kd = uret(igneler=ad_igneleri())
    except H.HareketDurdu as e:
        print("kalici: %s" % e, file=sys.stderr)
        return 2
    except KaliciDurdu as e:
        print(str(e), file=sys.stderr)
        return 5
    print(ozet_satiri(kalici))
    for r in kalici["robotlar"]:
        print("  %-9s koşu %3d · koşuyor %d · hafıza %s · geçmiş %s" % (r["anahtar"], r["kosu"]["toplam"], r["kosu"]["kosuyor"],
                                                                       r["hafiza"]["satir"], r["gecmis"]["kosu"]))
    if a.kuru:
        return 0
    for y in yaz(a.hedef, kalici, kd):
        print("yazıldı: %s (%d bayt)" % (os.path.relpath(y, a.hedef), y.stat().st_size))
    return 0


if __name__ == "__main__":
    sys.exit(main())
