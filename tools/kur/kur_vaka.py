# -*- coding: utf-8 -*-
"""Vaka sayfası · /vaka/<slug> (F7). Vaka skill'inin md çıktısından basılır, yalnız Türkçe.

Kaynak : $RECLA_OLCUM_KOK/Bilinc/recla/vakalar/*.md                 (yalnız OKUNUR)
Girdi  : $RECLA_OLCUM_KOK/Robotlar/*/skills/vaka/ornek/*.json       (maske dizgeleri; yalnız OKUNUR)
Hedef  : $RECLA_HEDEF/vaka/<slug>/index.html                         (varsayılan depo kökü)

İZİN (vaka SKILL.md "İZİN · üç durum"; VD3XtFoP · 01M2871GW2BZTGFS1BFP3FSYZF: gerçek müşteri verisi izinsiz asla):
  Varsayılan YALNIZ `*-anonim.md` basılır. Adlı sürüm İKİ şart birden tutarsa basılır:
  aynı dizinde `<ad>.izin.json` (`tarih` ve `kanit` dolu) VE adlı md'nin "İzin ve yayın" bölümünde
  "Müşteri onayı: **yazılı, alındı**" ya da "Müşteri onayı: **sözlü, kayıtlı**" (bu durumda izin dosyasında tür `sözlü`
  şart; c668632, 23 Eyl). Biri eksikse adlı md yayına girmez, yalnız maske kapısı için okunur.
  ASKI (kullanıcı kararı 25 Eyl 2026, "Onaya kadar adsız sürüme çek"): izin dosyasında durum alanı (`durum` ya da `durum_*`)
  varsa geçerli olan dosyada EN SONDA durandır ve "İZİN VAR" demelidir. "ASKIDA" ya da başka söz → adlı sürüm basılmaz (varsayılan
  koşuda not düşülür, adlı md istenirse IzinYok). Basılmış eski sayfa silinmez: noindex + vercel.json'da adsız ikize geçici (307)
  yönlendirme + site haritasından çıkış ayrı iştir (test/vaka-askida.test.mjs). Askı, en sona "İZİN VAR ..." diyen yeni bir durum
  alanı yazılınca kalkar; eski satır silinmez. Yalnız herkese açık /vaka sayfası içindir: müşterinin kendi portalı (kur_musteri,
  noindex, yalnız müşteriye) izin kaydının `durum` alanını okur, askı onu durdurmaz.

KAPILAR (biri düşerse HİÇBİR sayfa yazılmaz, çıkış kodu 0 değil):
  maske · em dash · araç adı · kişisel veri · dosya adı ve kayıt dizini · ölü çip ve baloncuk metni ·
  başlık düzeni · "ölçülmedi" hücre sayısı · css_kapisi · hareket_kapisi · cip_kapisi.
  Md'de bilinen yapı dışında bir satır görülürse de DURUR (belirsizlik = basma).

Sınama: `python3 tools/kur/kur_vaka.py --sina` kırmızı ve yeşil örnekler, geçici dizinde ($/Bilinc'e yazmaz).
"""
from kur_ortak import ortak_alt as _ortak_alt, MENU_JS as _MENU_JS   # R4 ortak gezinme
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22
import os, sys, re, json, html, shutil, pathlib, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kur_ortak import (KAYIT_BASLIK, kayit_yolu, meta, kafa, KIM, HAREKET, k, ust, giris, JS_ISARET, ld, KURUM, Metin, DEPO, _AY,
                       _OLCUM_KOK, css_kapisi, hareket_kapisi, cip_kapisi, kimlik_sozlugu, kunye, kunye_kapisi, terim_kapisi,
                       LEJANT_TR, IZ_NASIL_TR, uzunluk_kapisi)
# Karşılaştırma reçetesi TEK: kur_karne.katla (CLAUDE.md §2: İ·I·i·ı → i, aksan düşer, harf/rakam dışı → boşluk).
# F7b · öz-denetim 6. tur Y3: burada ikinci bir katla() vardı ve aynı şeyi yapmıyordu (aksanı korurdu: "Sağlık" → "sağlik"),
# commit başlığı ise "katlama tek reçete" diyordu. Maske kapısı artık kur_karne ile aynı katlamayla ölçer (daha sıkı:
# "Foo-Bar" ile "foo bar" da eşleşir).
from kur_karne import katla, _KATLA

VAKA_KOK = _OLCUM_KOK/"Bilinc"/"recla"/"vakalar"
ROBOTLAR = _OLCUM_KOK/"Robotlar"
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
SITE = "https://recla.app"
MASKE = "\u2588" * 4          # vaka.py'nin maskesi (dört dolu blok)

# ADRES ADSIZDIR (kural 2). Anonim md'nin dosya adı müşteri adını taşıyor, adres taşıyamaz; slug elle
# verilir, otomatik türetme yok. Tablonun ANAHTARI dosya adı DEĞİL: bu tablo depoda duruyor ve dosya adı
# adı taşıyor. Anahtar, anonim md'nin kendi "kayıt" satırındaki maskeli desen (ad taşımaz, vaka başına tek).
# Yeni anonim vaka buraya eklenmezse üretici DURUR. Adlı sürüm izinle basılırsa slug adlı md'nin adıdır.
SLUG = {
    # Anonim başlık "Teknopark'ta bir danışmanlık firması" + konu "görünürlük teşhisi" → ad yok, alan adı yok.
    "20260922-2058-geo-" + MASKE: "danismanlik-gorunurluk",
}

# Kanıt dosyaları ve üretici betiği: sayfaya BASILMAZ (beyaz liste, kural 4). "Kanıt" sütunu düşer.
BEYAZ_DOSYA = {"kosu.txt", "olcum.json", "sonda.py", "teslim.md", "kontrol.py", "vaka.py"}
KANIT_NOTU = "Her satırın kanıt dosyası koşu kaydında duruyor, dosya adları basılmaz. " + k("SJ9l98kf")
ONAY = "Müşteri onayı: **yazılı, alındı**"
ONAY_SOZLU = "Müşteri onayı: **sözlü, kayıtlı**"  # şef kararı 23 Eyl: kaydı olan sözlü onay (izin.json tur+kanit dolu) da geçerli
# ASKI (25 Eyl): izin kaydının geçerli durumu dosyada en sonda duran durum alanıdır (tarihli ek, ör. durum_25eyl; eski satır silinmez).
# Karşılaştırma Türkçe katlamayla (CLAUDE.md §2, kur_karne'nin tablosu): "İZİN VAR" · "İzin var" · "IZIN VAR" aynı. Noktalama korunur,
# ardından harf gelemez: "İZİN VARSAYILAN" ve "izin: var mı" izin değildir. "askıda" gövdesi yalnız sebep cümlesini seçer; karar
# "İZİN VAR" demeyen her durumda aynıdır: basılmaz.
IZIN_VAR = re.compile(r"izin\s+var(?![a-z0-9])")

def son_durum(d):
    """(alan adı, değer): izin kaydında dosya sırasıyla EN SONDAKİ durum alanı ('durum' ya da 'durum_*'); yoksa (None, "")."""
    alan = [a for a in d if a == "durum" or str(a).startswith("durum_")]
    return (alan[-1], str(d[alan[-1]] or "").strip()) if alan else (None, "")

def durum_izinli(deger):
    """Durum değeri izin veriyor mu: Türkçe katlanmış (noktalaması korunmuş) metin 'izin var' ile başlıyor."""
    return IZIN_VAR.match(str(deger).translate(_KATLA).lower().strip()) is not None
ETIKET = {"#": "Adım"}          # dar ekranda satır karta döner; "#" etiket olarak okunmaz
# KAYNAK İZİ (kullanıcı kararı 23 Eyl, MEKANIZMA-ADI §3.2): vaka md'si robotun iç belgesidir ve "Ders" sütunu, "ders kimliği"
# yazar; sitenin tabiri kaynak izidir. Çeviri basımda yapılır, md'ye dokunulmaz (vaka skill'inin çıktısı, başka oturum yazar).
# Listede olmayan yeni bir "ders" ifadesi gelirse terim_kapisi sayfayı durdurur; ifade buraya eklenir, sayfa elle düzeltilmez.
TERIM = ((re.compile(r"(?<=\| )Ders(?= \|)"), "Kaynak izi"),
         (re.compile(r"bir ders kimliği taşır"), "kaynak izi taşır"),
         (re.compile(r"ders kimlikli"), "kaynak izli"))
IZ_SUTUN = ("Ders", "Kaynak izi")
def terim_cevir(metin):
    for rx, yeni in TERIM:
        metin = rx.sub(yeni, metin)
    return metin

DERS = re.compile(r"^(?:[A-Za-z0-9]{8}|[0-9A-Z]{26})$")
BILINMEYEN = re.compile(r"^(?:\s|>|#{4,}|\* |\+ |\d+[.)] |```|~~~|<|!\[)")
ARAC = re.compile(r"claude|opus|sonnet|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse|perplexity|python", re.I)
EPOSTA = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
TELEFON = re.compile(r"(?:\+90[\s.\-]?|(?<!\d)0[\s.\-(]?)\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)"
                     r"|(?<![\d/])5\d{2}[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)")
KIMLIK_NO = re.compile(r"(?<!\d)[1-9]\d{10}(?!\d)")
DOSYA_METIN = re.compile(r"\b[\w-]+\.(?:py|txt|json|md|sh|js|csv)\b")
KAYIT_DIZIN = re.compile(r"\d{8}-\d{4}")
OLCULMEDI = re.compile(r"\[ÖLÇÜLMEDİ|\[ÖLÇÜLEMEDİ")
HENUZ = "Henüz ölçülmedi (tarih yok)"


class VakaDurdu(SystemExit):
    """Maske, izin, beyaz liste ya da biçim kapısı düştü. Sayfa BASILMAZ."""

class IzinYok(VakaDurdu):
    """Adlı sürüm istendi ama iki izin şartı birden tutmuyor. BASILMADI."""

def dur(mesaj):
    raise VakaDurdu("kur_vaka: " + mesaj + ". BASILMADI")

def esc(s):
    return html.escape(s, quote=False)

def attr(s):
    return html.escape(s, quote=True)

# --- İZİN (kural 1) ------------------------------------------------------------------------------
def izin_bolumu(metin):
    m_ = re.search(r"^## İzin ve yayın\s*\n(.*?)(?=^## |\Z)", metin, re.M | re.S)
    return m_.group(1) if m_ else None

def izin(adli_md):
    """(izinli mi, sebep). İki şart birden: izin dosyası (tarih + kanit dolu) VE md'de onay satırı (yazılı ya da kayıtlı sözlü).
    Askı (25 Eyl): izin dosyasının en sondaki durum alanı 'İZİN VAR' demiyorsa izin yok sayılır (ör. durum_25eyl: ASKIDA)."""
    j = adli_md.with_name(adli_md.stem + ".izin.json")
    if not j.is_file():
        return False, "izin dosyası yok"
    try:
        d = json.loads(j.read_text(encoding="utf-8"))
    except ValueError:
        return False, "izin dosyası okunamadı"
    if not isinstance(d, dict) or not str(d.get("tarih") or "").strip() or not str(d.get("kanit") or "").strip():
        return False, "izin dosyasında tarih ya da kanit boş"
    alan, durum = son_durum(d)
    if alan is not None and not durum_izinli(durum):
        # Sebep cümlesi durumun metnini basmaz (kişi adı taşıyabilir; konsol da bir yayın yeridir), yalnız alanın adını.
        if katla(durum).startswith("askida"):
            return False, "izin askıda (izin dosyasının son durum alanı %s: ASKIDA)" % alan
        return False, "izin dosyasının son durum alanı %s 'İZİN VAR' demiyor" % alan
    bolum = izin_bolumu(adli_md.read_text(encoding="utf-8"))
    if bolum is None:
        return False, "md'de 'İzin ve yayın' bölümü yok"
    if ONAY in bolum:
        return True, "izinli (yazılı)"
    if ONAY_SOZLU in bolum:
        if "sözlü" not in str(d.get("tur") or ""):
            return False, "md 'sözlü, kayıtlı' diyor ama izin dosyasında tur 'sözlü' değil"
        return True, "izinli (sözlü, kayıtlı)"
    if True:
        return False, "izin dosyası var ama md'de 'yazılı, alındı' ya da 'sözlü, kayıtlı' yok"
    return True, "izinli"


# --- MASKE (kural 3) -----------------------------------------------------------------------------
def girdi_bul(kayit, robotlar):
    """md'nin kayıt satırındaki deseni (████ = herhangi bir parça) ornek/*.json `kayit_adi` ile eşleştir.
    Sıfır ya da birden çok eşleşme: DUR (belirsizlik = basma)."""
    desen = re.compile("^" + r"[^\s/`]+".join(re.escape(p) for p in kayit.split(MASKE)) + "$")
    aday = []
    for f in sorted(robotlar.glob("*/skills/vaka/ornek/*.json")):
        try:
            g = json.loads(f.read_text(encoding="utf-8"))
        except ValueError:
            dur("vaka girdisi okunamadı: %s" % f.name)
        if isinstance(g, dict) and desen.match(str(g.get("kayit_adi", ""))):
            aday.append((f, g))
    if not aday:
        dur("maske kapısı: kayıt deseni hiçbir vaka girdisinin kayit_adi alanıyla eşleşmedi, maskelenecek dizge bilinmiyor")
    if len(aday) > 1:
        dur("maske kapısı: kayıt deseni %d vaka girdisiyle eşleşti, hangisi belirsiz" % len(aday))
    return aday[0]

def maske_dizgeleri(g, esi=None):
    """[(alan adı, dizge)]: musteri_acik_ad · musteri_alan_adi · uzantısız alan adı · maskelenecek[] ·
    adlı eşin başlığındaki ad ve Site satırı (adlı md yalnız bunun için okunur)."""
    ad, alan = str(g.get("musteri_acik_ad") or "").strip(), str(g.get("musteri_alan_adi") or "").strip()
    if not ad or not alan:
        dur("maske kapısı: vaka girdisinde musteri_acik_ad ya da musteri_alan_adi boş")
    ek = g.get("maskelenecek") or []
    if not isinstance(ek, list) or not all(isinstance(x, str) for x in ek):
        dur("maske kapısı: maskelenecek alanı dizge listesi değil")
    d = [("musteri_acik_ad", ad), ("musteri_alan_adi", alan),
         ("musteri_alan_adi uzantısız", re.sub(r"^www\.", "", alan, flags=re.I).split(".")[0])]
    d += [("maskelenecek[%d]" % i, x.strip()) for i, x in enumerate(ek)]
    if esi is not None:
        e = esi.read_text(encoding="utf-8")
        b = re.match(r"# (.+?) · ", e)
        s = re.search(r"^\*\*Site:\*\* `([^`]+)`", e, re.M)
        kk = re.search(r"\*\*kayıt:\*\* `([^`]+)`", e)
        if kk and kk.group(1) != g.get("kayit_adi"):
            dur("maske kapısı: adlı eşin kaydı vaka girdisiyle tutmuyor")
        if b: d.append(("adlı eşin başlığı", b.group(1).strip()))
        if s: d.append(("adlı eşin Site satırı", s.group(1).strip()))
    gor, out = set(), []
    for alan_adi, x in d:
        if x and katla(x) not in gor:
            gor.add(katla(x)); out.append((alan_adi, x))
    return out


# --- MD → HTML (yalnız vaka.py'nin bilinen yapısı) ----------------------------------------------------
def tablo_coz(satirlar, no):
    def hucre(l):
        if not (l.startswith("|") and l.endswith("|")):
            dur("tablo satırı | ile açılıp kapanmıyor (satır %d)" % no)
        return [c.strip() for c in l[1:-1].split("|")]
    r = [hucre(l) for l in satirlar]
    if len(r) < 3 or not all(re.match(r"^:?-{3,}:?$", c) for c in r[1]):
        dur("tablo: başlık, ayraç ve en az bir satır yok (satır %d)" % no)
    for x in r[2:]:
        if len(x) != len(r[0]):
            dur("tablo: hücre sayısı başlıkla tutmuyor (satır %d)" % no)
    return r[0], r[2:]

def md_coz(metin):
    L = metin.replace("\r\n", "\n").split("\n")
    i = 0
    while i < len(L) and not L[i].strip():
        i += 1
    if i >= len(L) or not L[i].startswith("# "):
        dur("ilk satır tek # başlık değil")
    v = {"h1": L[i][2:].strip(), "giris": [], "bolumler": [], "tarih": None, "kayit": None,
         "surum": None, "surum_ham": None, "site": None}
    if " · " not in v["h1"]:
        dur("başlık 'kim · konu' biçiminde değil")
    v["kim"], v["konu"] = [x.strip() for x in v["h1"].split(" · ", 1)]
    i += 1
    while i < len(L):
        s = L[i].rstrip()
        t = s.strip()
        if s.startswith("# "):
            dur("ikinci # başlık (satır %d)" % (i + 1))
        if s.startswith("## "):
            v["bolumler"].append({"baslik": s[3:].strip(), "bloklar": []})
            i += 1; continue
        if not t or t == "---":
            i += 1; continue
        if BILINMEYEN.match(s):
            dur("bilinmeyen yapı, satır %d: %r" % (i + 1, s[:50]))
        if not v["bolumler"]:                                  # başlık ile ilk bölüm arası
            m1 = re.match(r"^\*\*Ölçüm tarihi:\*\* (.+?) · \*\*kayıt:\*\* `([^`]+)`$", t)
            m2 = re.match(r"^\*\*Sürüm:\*\* (.+)$", t)
            m3 = re.match(r"^\*\*Site:\*\* `([^`]+)` · \*\*sürüm:\*\* (.+)$", t)
            if m1:
                v["tarih"], v["kayit"] = m1.group(1).strip(), m1.group(2)
            elif m2:
                v["surum"], v["surum_ham"] = "anonim" if m2.group(1).startswith("anonim") else "?", t
            elif m3:
                v["site"], v["surum"], v["surum_ham"] = m3.group(1), "adlı", t
            elif t.startswith(("|", "- ", "### ")):
                dur("başlık bloğunda bilinmeyen yapı, satır %d" % (i + 1))
            else:
                v["giris"].append(t)
            i += 1; continue
        B = v["bolumler"][-1]["bloklar"]
        if s.startswith("### "):
            B.append(("h3", s[4:].strip())); i += 1; continue
        if t.startswith("|"):
            no, tab = i + 1, []
            while i < len(L) and L[i].strip().startswith("|"):
                tab.append(L[i].strip()); i += 1
            B.append(("tablo", tablo_coz(tab, no))); continue
        if s.startswith("- "):
            lis = []
            while i < len(L) and L[i].startswith("- "):
                lis.append(L[i][2:].strip()); i += 1
            B.append(("liste", lis)); continue
        mb = re.match(r"^\*\*([^*`]+)\*\*$", t)
        if mb and i + 1 < len(L) and L[i + 1].startswith("- "):   # "**Ne yaptık**" + madde listesi = alt başlık
            B.append(("h3", mb.group(1).strip())); i += 1; continue
        B.append(("p", t)); i += 1
    for a in ("tarih", "kayit", "surum"):
        if not v[a]:
            dur("başlık bloğunda '%s' yok" % a)
    return v

class Baglam:
    def __init__(self, sozluk):
        self.T = sozluk; self.kimlik = []; self.eksik = []; self.dusen = []; self.sayac = 0
    def yeni_id(self):
        self.sayac += 1; return "v%d" % self.sayac

def satir_ici(s, c):
    """HTML kaçır · **kalın** · `ders` → çip. Başka backtick (dosya adı, kayıt, bilinmeyen) → DUR."""
    out = []
    for p in re.split(r"(`[^`]*`)", s):
        if p.startswith("`") and p.endswith("`") and len(p) >= 2:
            ic = p[1:-1]
            if not DERS.match(ic):
                dur("sayfaya basılamayacak kod: %s (dosya adı ya da kayıt adı düz metinde; "
                    "beyaz liste yalnız Kanıt sütununu ve üretici satırını düşürür)"
                    % ("beyaz listedeki bir dosya adı" if ic in BEYAZ_DOSYA else "bilinmeyen satır içi kod"))
            if ic not in c.T:
                c.eksik.append(ic)
            c.kimlik.append(ic); out.append(k(ic))
            continue
        if "`" in p or re.search(r"\]\(", p):
            dur("bilinmeyen satır içi yapı (tek backtick ya da bağlantı): %r" % p[:40])
        t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", esc(p))
        if "*" in t:
            dur("bilinmeyen vurgu: %r" % p[:40])
        t = re.sub(r"\[(ÖLÇÜLMEDİ|ÖLÇÜLEMEDİ)([^\]]*)\]", r'<span class="bos">[\1\2]</span>', t)
        out.append(t)
    return "".join(out)

def tablo_html(bas, govde, c, etiket_id):
    dus = [j for j, h in enumerate(bas) if h == "Kanıt"]
    for j in dus:
        for r in govde:
            if not re.match(r"^`[\w.-]+`$", r[j]):
                dur("Kanıt hücresi dosya adı değil, bilinmeyen yapı")
            c.dusen.append(r[j].strip("`"))
    kal = [j for j in range(len(bas)) if j not in dus]
    # Dar ekranda uzun metinli SÜTUN etiketi üstte taşır, kısa sütun etiketle yan yana durur (kart kısalır).
    uzun = {j for j in kal if any(len(r[j]) > 60 for r in govde)}
    sinif = "vaka-tablo" + (" genis" if len(kal) >= 6 else "")
    th = "".join('<th scope="col">%s</th>' % satir_ici(bas[j], c) for j in kal)
    tr = "".join("<tr>%s</tr>" % "".join(
        '<td%s data-etiket="%s"><span>%s</span></td>'
        % (' class="ders"' if bas[j] in IZ_SUTUN else (' class="uzun"' if j in uzun else ""),
           attr(ETIKET.get(bas[j], bas[j])), satir_ici(r[j], c))
        for j in kal) for r in govde)
    h = ('<table class="%s" aria-labelledby="%s"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>'
         % (sinif, etiket_id, th, tr))
    if dus:
        h += '<p class="not">' + KANIT_NOTU + "</p>"
    return h, len(govde), len(dus)

def bolum_html(b, c, izinli, say):
    if "Müşterinin sözü" in b["baslik"] and not izinli:
        dur("izinsiz sürümde 'Müşterinin sözü' bölümü var")
    hid = c.yeni_id()
    son_baslik = hid
    h = ['<section class="bolum" aria-labelledby="%s"><h2 id="%s">%s</h2>' % (hid, hid, satir_ici(b["baslik"], c))]
    for tur, x in b["bloklar"]:
        if tur == "h3":
            son_baslik = c.yeni_id()
            h.append('<h3 id="%s">%s</h3>' % (son_baslik, satir_ici(x, c)))
        elif tur == "tablo":
            t, n, d = tablo_html(x[0], x[1], c, son_baslik)
            h.append(t); say["tablo"].append(n); say["dusen_sutun"] += d
        elif tur == "liste":
            if all(re.match(r"^[^:]{1,40}: çalışmadı\.", m_) for m_ in x):
                son_baslik = c.yeni_id()
                h.append('<h3 id="%s">Çalışmayan robotlar</h3>' % son_baslik)
            h.append('<ul class="liste">%s</ul>' % "".join("<li>%s</li>" % satir_ici(m_, c) for m_ in x))
            say["madde"] += len(x)
        else:
            mu = re.match(r"^Üretici: `([^`]+)` · kapılar: (.+)$", x)
            if mu:
                if mu.group(1) not in BEYAZ_DOSYA:
                    dur("üretici satırında bilinmeyen dosya adı")
                c.dusen.append(mu.group(1))
                h.append('<p class="not">Kaydı üreten robotun kayıt metnindeki kapıları (kaynak alıntıları hariç): %s</p>' % satir_ici(mu.group(2), c))
            else:
                h.append("<p>%s</p>" % satir_ici(x, c))
    h.append("</section>")
    return "".join(h)


# --- SAYFA ---------------------------------------------------------------------------------------
def _kart(sec):
    """Dar ekranda tablo satırı karta döner (375 px'te taşma 0). Uzun metinli sütunda etiket üstte durur."""
    return ("""@S,@S tbody,@S tr,@S td{display:block;width:auto}
@S{background:transparent;box-shadow:none;border-radius:0}
@S thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@S thead tr,@S th{display:block;padding:0;border:0}
@S tr{background:var(--kart);border-radius:18px;box-shadow:var(--golge);padding:4px 16px;margin-top:10px}
@S td{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr);gap:2px 12px;padding:9px 0;border-top:1px solid var(--cizgi);overflow-wrap:anywhere}
@S tr > td:first-child{border-top:0}
@S td::before{content:attr(data-etiket);color:var(--soluk);font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;padding-top:3px}
@S td.ders{white-space:normal}
@S td.uzun{display:block}
@S td.uzun::before{display:block;padding:0 0 2px}""").replace("@S", sec)

# Yalnız ortak.css değişkenleri: yeni renk 0 · web fontu 0 · görsel 0 (vaka_css_kapisi ölçer).
VAKA_CSS = ("""
.iz ol{list-style:none;margin:0 0 18px;padding:0;display:flex;flex-wrap:wrap;gap:4px 8px;font-size:13.5px;color:var(--soluk)}
.iz li+li::before{content:"\\203A";margin-right:8px}
.iz a{color:var(--soluk);text-underline-offset:3px}
.vaka-rozet{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;font-size:14.5px;color:var(--soluk);margin-bottom:14px}
.bolum h2{margin-bottom:4px}
.bolum h3{font-size:18.5px;line-height:1.3;margin-top:26px}
.bolum p{margin-top:10px;font-size:16px;line-height:1.6}
.bolum p.not{font-size:13.5px;line-height:1.55;color:var(--soluk)}
.vaka-lejant{margin-top:14px;font-size:13.5px;line-height:1.55;color:var(--soluk)}
.bolum .liste li{font-size:16px}
.bos{color:var(--soluk)}
.vaka-tablo{width:100%;margin-top:14px;border-collapse:separate;border-spacing:0;background:var(--kart);border-radius:18px;box-shadow:var(--golge);font-size:14.5px;line-height:1.5;font-variant-numeric:tabular-nums}
.vaka-tablo th,.vaka-tablo td{text-align:left;vertical-align:top;padding:10px 12px;border-top:1px solid var(--cizgi);overflow-wrap:break-word}
.vaka-tablo th{color:var(--soluk);font-weight:600;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;border-top:0}
.vaka-tablo td.ders{white-space:nowrap}
@media (min-width:1120px){.vaka-tablo.genis{width:960px;margin-left:-160px}}
@media (max-width:1119px){
""" + _kart(".vaka-tablo.genis") + """
}
@media (max-width:640px){
""" + _kart(".vaka-tablo") + """
}
""")

def vaka_css_kapisi():
    kotu = re.findall(r"#[0-9A-Fa-f]{3,8}\b|\brgba?\(|\bhsla?\(|url\(|@font-face|@import", VAKA_CSS)
    if kotu:
        dur("VAKA_CSS yeni renk, web fontu ya da görsel taşıyor: %s" % kotu[:3])

def tarih_iso(t):
    m_ = re.match(r"^(\d{1,2}) (\S+) (\d{4})$", t)
    ay = {v_: k_ for k_, v_ in _AY.items()}
    if m_ and m_.group(2) in ay:
        return "%s-%02d-%02d" % (m_.group(3), ay[m_.group(2)], int(m_.group(1)))
    return None

def sayfa_html(v, slug, adli, c):
    url = SITE + "/vaka/" + slug
    kim, konu = v["kim"], v["konu"]
    govde_md = "\n".join(x for b in v["bolumler"] for tur, x in b["bloklar"] if tur == "p")
    tb = re.search(r"\*\*Taban: (\d+/\d+)\.\*\*", govde_md)
    title = "Vaka: %s · Recla" % konu
    desc = "%s: %s." % (kim, konu)
    if tb:
        desc += " Önce ölçüldü, anılma tabanı %s." % tb.group(1)
    if any(HENUZ in x for x in govde_md.split("\n")):
        desc += " Sonrası henüz ölçülmedi, tarih verilmez."
    ogt = "Vaka · %s · Recla" % kim
    sayfa_d = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
               "inLanguage": "tr", "isPartOf": {"@id": SITE + "/#site"}, "publisher": {"@id": SITE + "/#kurum"},
               "breadcrumb": {"@id": url + "#iz"}, "primaryImageOfPage": KURUM["gorsel"]}
    iz_d = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "recla.app", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": SITE + "/robots"},
        {"@type": "ListItem", "position": 3, "name": KAYIT_BASLIK["kurulum"][0], "item": SITE + kayit_yolu("kurulum")},
        {"@type": "ListItem", "position": 4, "name": "vaka", "item": url}]}
    say = {"tablo": [], "madde": 0, "dusen_sutun": 0}
    bolumler = "".join(bolum_html(b, c, adli, say) for b in v["bolumler"])
    surum_ids = re.findall(r"`([^`]+)`", v["surum_ham"].split("**sürüm:**")[-1] if adli else v["surum_ham"])
    for x in surum_ids:
        if not DERS.match(x):
            dur("sürüm satırında bilinmeyen kod")
        if x not in c.T:
            c.eksik.append(x)
        c.kimlik.append(x)
    # Kaynak izi lejantı (PR #47 2. tur, öz-denetim 20260923-094632 B2): /vaka'da lejant yoktu; ipucu "bir daha dokun: kaynak
    # izi" anlamını lejanttan alıyor. / · /yatirimci · /robots ile aynı iki cümle (kur_ortak.LEJANT_TR + IZ_NASIL_TR), aynı çip.
    lejant_ids = ["SJ9l98kf"]
    for x in lejant_ids:
        if x not in c.T:
            c.eksik.append(x)
        c.kimlik.append(x)
    rozet = "anonim sürüm, ad ve alan adı maskeli" if not adli else "adlı sürüm, iş ortağının onayıyla"
    iso = tarih_iso(v["tarih"])
    zaman = ('<time datetime="%s">Ölçüm tarihi: %s</time>' % (iso, esc(v["tarih"])) if iso
             else "<span>Ölçüm tarihi: %s</span>" % esc(v["tarih"]))
    m = Metin()
    # Sayfa yalnız Türkçe: meta()'daki "og:locale:alternate en_US" bu sayfa için doğru değil, düşürülür.
    bas = meta(url, "index,follow", attr(title), attr(desc), attr(ogt)).replace(
        '<meta property="og:locale:alternate" content="en_US">', "")
    doc = (bas + kafa(attr(title), attr(desc), VAKA_CSS) + ld(sayfa=sayfa_d, ekstra=[iz_d])
      + "</head><body>" + JS_ISARET + '<main class="sayfa">' + ust(m, tr_en=False)   # R4: vaka TR sayfası, dil betiği yok
      + '<nav class="iz" aria-label="Sayfa yolu"><ol><li><a href="/">recla.app</a></li>'
        '<li><a href="/robots">robotlar</a></li>'
        '<li><a href="' + kayit_yolu("kurulum") + '">' + esc(KAYIT_BASLIK["kurulum"][0]) + '</a></li>'
        '<li aria-current="page">vaka</li></ol></nav>'
      + '<section class="hero">'
      + "<h1%s>%s</h1>" % (giris(1), esc(v["h1"]))
      + '<p class="vaka-rozet"%s>%s <span class="rozetli" role="note">%s</span> %s</p>'
        % (giris(2), zaman, rozet, k(*surum_ids))
      + "".join('<p class="alt"%s>%s</p>' % (giris(3), satir_ici(g_, c)) for g_ in v["giris"])
      + '<p class="vaka-lejant">%s %s</p>' % (esc(LEJANT_TR + " " + IZ_NASIL_TR), k(*lejant_ids))
      + "</section>" + bolumler
      + '<p class="imza">Recla · %s · <a href="/kvkk">KVKK</a> · '
        '<a href="/iletisim">İletişim</a><br>%s</p>' % (KURUM["mail"], kunye())
      + "</main>" + _ortak_alt(kendi="/vaka") + "<script>\n" + _MENU_JS + "\n</script>\n"
      + "<script>\n" + KIM + "\n</script>\n<script>\n" + HAREKET + "\n</script>\n</body></html>")
    import kur_ortak as _O
    doc, _ = _O.sayfa_ayikla(doc, "vaka")      # ölü CSS 0 (F7 öz-denetim 1. tur K2)
    return doc, url, say


# --- KAPILAR -------------------------------------------------------------------------------------
UST = ust(Metin())

def icerik(doc):
    """Kapıların taradığı metin: sayfanın KENDİ içeriği (meta, JSON-LD, gövde). Düşülen üç ortak parça:
    <style> (tasarım katmanı) · kimlikler3.js ve hareket.js (her sayfada aynı ortak kod; sözlükteki ders
    adları araç adı taşıyabiliyor, bu sayfanın çiplerinin baloncuk metni ayrıca taranır) · ust() marka satırı."""
    d = re.sub(r"<style[^>]*>.*?</style>", "", doc, flags=re.S)
    return d.replace("<script>\n" + KIM + "\n</script>", "").replace("<script>\n" + HAREKET + "\n</script>", "").replace(UST, "")

def baloncuk(c):
    """Bu sayfadaki çiplerin baloncukta görünecek metni (ad + söz)."""
    q = re.search(r"window\.RC_SOZ = (\{.*?\});", KIM, re.S)
    Q = json.loads(q.group(1)) if q else {}
    return " ".join(c.T.get(i, "") + " " + Q.get(i, "") for i in sorted(set(c.kimlik)))

def kapilar(doc, v, md_metin, slug, yol, maske, c, ad):
    if c.eksik:
        dur("sözlükte olmayan ders kimliği: %s (kimlikler3.js'e YAZILMADI; önce sözlüğe eklenmeli)"
            % ", ".join(sorted(set(c.eksik))))
    ic = icerik(doc)
    bal = baloncuk(c)
    # maske: HTML (ham ve çözülmüş), slug, dosya yolu. Büyük/küçük harf duyarsız, Türkçe İ/ı dahil.
    # Eşleşen HER alan yazılır (ad, alan adının alt dizgesi; ilkinde durmak ötekinin yakalandığını gizlerdi).
    yerler = (("sayfa HTML'i", katla(doc)), ("sayfa HTML'i", katla(html.unescape(doc))),
              ("slug", katla(slug)), ("dosya yolu", katla(str(yol))))
    bulunan = {}
    for alan, x in maske:
        for yer, metin in yerler:
            if katla(x) in metin:
                bulunan.setdefault(alan, [])
                if yer not in bulunan[alan]: bulunan[alan].append(yer)
    if bulunan:
        dur("maske kapısı: %s" % " · ".join("%s (%s)" % (a_, ", ".join(y_)) for a_, y_ in bulunan.items()))
    if maske and ("\u2588" in doc):
        dur("maske kapısı: sayfada maske karakteri var (maskeli parça sayfaya taşındı)")
    for yer, metin in (("sayfa", doc), ("çip baloncuğu", bal)):
        if "\u2014" in metin or "&mdash;" in metin or "&#8212;" in metin:
            dur("em dash kapısı: %s içinde em dash var" % yer)
    for yer, metin in (("sayfa", ic), ("çip baloncuğu", bal)):
        a = ARAC.search(metin)
        if a:
            dur("araç adı kapısı: %s içinde %r" % (yer, a.group(0)))
    izinli_ep = {KURUM["mail"].lower()}
    izinli_tel = re.sub(r"\D", "", KURUM["tel"])
    for e in EPOSTA.findall(ic):
        if e.lower() not in izinli_ep:
            dur("kişisel veri kapısı: e-posta")
    for t in TELEFON.finditer(ic):
        rak = re.sub(r"\D", "", t.group(0))
        if not izinli_tel.endswith(rak[-10:]):
            dur("kişisel veri kapısı: telefon")
    if KIMLIK_NO.search(ic):
        dur("kişisel veri kapısı: kimlik numarası biçiminde sayı")
    govde = ic.split("</head>", 1)[-1]
    for f in DOSYA_METIN.findall(ic) + [x for x in BEYAZ_DOSYA if x in ic]:
        dur("beyaz liste kapısı: sayfada dosya adı var")
    kok = v["kayit"].split(MASKE)[0]
    if KAYIT_DIZIN.search(ic) or (kok and kok in ic):
        dur("beyaz liste kapısı: sayfada kayıt dizin adı var")
    seviye = [int(x) for x in re.findall(r"<h([1-6])\b", govde)]
    if seviye.count(1) != 1 or not seviye or seviye[0] != 1:
        dur("başlık kapısı: tek h1 değil")
    for a_, b_ in zip(seviye, seviye[1:]):
        if b_ > a_ + 1:
            dur("başlık kapısı: h%d'den h%d'ye atlanıyor" % (a_, b_))
    n_md, n_s = len(OLCULMEDI.findall(md_metin)), len(OLCULMEDI.findall(govde))
    if n_md != n_s:
        dur("dürüstlük kapısı: md'de %d [ÖLÇÜLMEDİ/ÖLÇÜLEMEDİ], sayfada %d" % (n_md, n_s))
    if (HENUZ in md_metin) != (HENUZ in govde):
        dur("dürüstlük kapısı: '%s' md ile sayfada tutmuyor" % HENUZ)
    vaka_css_kapisi()
    css_kapisi(doc, ad)
    hareket_kapisi(doc, ad)
    n_cip = cip_kapisi(doc, ad)
    kunye_kapisi(doc, ad)
    terim_kapisi(doc, ad)
    return {"cip": n_cip, "olculmedi": n_s}


# --- ÜRET VE BAS ---------------------------------------------------------------------------------
def uret(md, robotlar, hedef, adli):
    metin = terim_cevir(md.read_text(encoding="utf-8"))
    v = md_coz(metin)
    _, g = girdi_bul(v["kayit"], robotlar)
    if adli:
        slug, maske = md.stem, []
        if v["surum"] != "adlı":
            dur("adlı md'nin sürüm satırı 'adlı' değil")
    else:
        if v["surum"] != "anonim" or v["site"]:
            dur("anonim md'nin sürüm satırı anonim değil ya da Site satırı taşıyor")
        if MASKE not in v["kayit"]:
            dur("anonim md'nin kayıt satırı maskesiz")
        slug = SLUG.get(v["kayit"])
        if not slug:
            dur("slug tablosunda bu vakanın kayıt deseni yok (adres elle verilir, dosya adından türetilmez)")
        esi = md.with_name(md.name[:-len("-anonim.md")] + ".md")
        maske = maske_dizgeleri(g, esi if esi.is_file() else None)
    if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", slug):
        dur("slug biçimi")
    c = Baglam(kimlik_sozlugu())
    doc, url, say = sayfa_html(v, slug, adli, c)
    yol = hedef/"vaka"/slug/"index.html"
    kap = kapilar(doc, v, metin, slug, yol, maske, c, "vaka/%s" % slug)
    return {"slug": slug, "url": url, "yol": yol, "doc": doc, "say": say, "kap": kap, "maske": len(maske),
            "dusen": sorted(set(c.dusen)), "dusen_n": len(c.dusen), "bolum": len(v["bolumler"]),
            "kimlik": sorted(set(c.kimlik))}

def calistir(vaka_kok=None, robotlar=None, hedef=None, istek=None, sessiz=False):
    vaka_kok, robotlar, hedef = vaka_kok or VAKA_KOK, robotlar or ROBOTLAR, hedef or HEDEF
    if not vaka_kok.is_dir():
        dur("vaka kaynağı okunamadı: %s" % vaka_kok)
    anonim = sorted(vaka_kok.glob("*-anonim.md"))
    adli = sorted(p for p in vaka_kok.glob("*.md") if not p.name.endswith("-anonim.md"))
    if istek is not None:
        istek = pathlib.Path(istek)
        anonim = [p for p in anonim if p.resolve() == istek.resolve()]
        adli = [p for p in adli if p.resolve() == istek.resolve()]
        if not anonim and not adli:
            dur("istenen md vaka kaynağında yok")
    plan, notlar = [], []
    for md in anonim:
        plan.append(uret(md, robotlar, hedef, adli=False))
    for md in adli:
        ok, sebep = izin(md)
        if not ok:
            if istek is not None:
                raise IzinYok("adlı sürüm: %s, basılmadı" % sebep)
            notlar.append("adlı sürüm: %s, basılmadı" % sebep)
            continue
        plan.append(uret(md, robotlar, hedef, adli=True))
    # Bütün sayfalar kapılardan geçti; yazım en sonda (yarım basım yok).
    for p in plan:
        p["yol"].parent.mkdir(parents=True, exist_ok=True)
        p["yol"].write_text(p["doc"], encoding="utf-8")
    if not sessiz:
        for p in plan:
            s = p["say"]
            print("%s · %s · %d bayt" % (p["url"], p["yol"], len(p["doc"].encode("utf-8"))))
            print("  bölüm %d · tablo %d (%s = %d satır) · madde %d · çip %d (%d farklı kimlik) · [ÖLÇÜLMEDİ/ÖLÇÜLEMEDİ] %d"
                  % (p["bolum"], len(s["tablo"]), "+".join(map(str, s["tablo"])), sum(s["tablo"]), s["madde"],
                     p["kap"]["cip"], len(p["kimlik"]), p["kap"]["olculmedi"]))
            print("  düşen: Kanıt sütunu x%d · %d dosya adı hücresi/satırı (%s) · kayıt dizin adı"
                  % (s["dusen_sutun"], p["dusen_n"], ", ".join(p["dusen"])))
            print("  kapılar: maske 0 (%d dizge) · em dash 0 · araç adı 0 · kişisel veri 0 · dosya adı 0 · "
                  "başlık düzeni · css · hareket · çip: hepsi geçti" % p["maske"])
        for n in notlar:
            print(n)
    return plan, notlar


# --- DİZİN VE HİZMET SAYFASI · /vaka · /geo (Pazartesi sayfaları robotu · 27 Eyl 2026) ---------------------------
# Ölçüm 27 Eyl 22:5x: recla.app/vaka ve /geo 404. İki sayfa da BASILI sayfalardan basılır (elle sayı yok):
#   /vaka : vaka/*/index.html içinde index,follow olanlar (askıdaki adlı sürüm noindex → dizine girmez; yeni vaka sayfası
#           birleşince yeniden basım onu kendiliğinden alır, basılı dizin eskirse test/pzt-sayfalar.test.mjs düşer).
#   /geo  : durum cümleleri / (index.html) ve /robots'tan (robots.html) BİREBİR; ölçüm sayıları adsız vaka sayfasından; ücret
#           cümlesi /'un "Ne kadar tutar?" cevabı birebir. Kaynakta cümle bulunmazsa sayfa BASILMAZ (canlı / ile çelişki 0).
# Müşteri adı herkese açık bu iki sayfada 0 (izin askıda; test/vaka-askida.test.mjs). Araç adı yazılmaz, araç sınıfı yazılır.
DIZIN_CIKTI = pathlib.Path("vaka") / "index.html"
GEO_CIKTI = pathlib.Path("geo") / "index.html"
TESHIS_CTA = "Alıcı kaçağı teşhisini al"
DIZIN_CSS = """
.vk-liste{display:grid;gap:12px;margin-top:16px}
.vk-kart{display:block;padding:16px;border-radius:18px;background:var(--kart);box-shadow:var(--golge);text-decoration:none;color:inherit}
.vk-kart b{display:block;font-size:17px;line-height:1.35}
.vk-kart span{display:block;margin-top:6px;font-size:15px;line-height:1.55;color:var(--soluk)}
.vk-durum{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:10px;font-size:14.5px}
.vk-cta{margin-top:26px}
"""


class DizinDurdu(VakaDurdu):
    """/vaka ya da /geo kapısı düştü. Hiçbir dosya yazılmadı."""


def dizin_dur(m):
    raise DizinDurdu("kur_vaka --dizin: " + m + ". BASILMADI")


def _gorunen(d):
    t = re.sub(r"<(script|style)\b.*?</\1>", " ", d, flags=re.S)
    t = re.sub(r'<code class="k">.*?</code>', " ", t, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))


def yayindaki_vakalar(hedef):
    """Basılı vaka sayfaları; yalnız robots meta'sı tek ve 'index,follow' olanlar, adres sırasıyla."""
    out = []
    for p in sorted((hedef / "vaka").glob("*/index.html")):
        d = p.read_text(encoding="utf-8")
        if re.findall(r'<meta name="robots" content="([^"]+)"', d) != ["index,follow"]:
            continue
        h1 = re.search(r"<h1[^>]*>(.*?)</h1>", d, re.S)
        ds = re.search(r'<meta name="description" content="([^"]*)"', d)
        if not h1 or not ds:
            dizin_dur("vaka/%s: h1 ya da açıklama okunamadı" % p.parent.name)
        t = re.search(r'<time datetime="(\d{4}-\d\d-\d\d)">', d)
        rz = re.search(r'<span class="rozetli" role="note">([^<]+)</span>', d)
        out.append({"slug": p.parent.name, "h1": _gorunen(h1.group(1)).strip(), "desc": html.unescape(ds.group(1)),
                    "tarih": t.group(1) if t else None, "rozet": rz.group(1) if rz else None, "doc": d})
    if not out:
        dizin_dur("yayında vaka sayfası yok")
    return out


def _cumle(kaynak, ad, cumle):
    """Cümle kaynak sayfanın görünen metninde birebir yoksa DURUR (tek kaynak: canlı sayfa ne diyorsa o)."""
    if cumle not in _gorunen(kaynak):
        dizin_dur("%s: cümle kaynakta birebir yok: %r" % (ad, cumle[:60]))
    return cumle


def _bas(url, title, desc, sayfa_d, iz_d, govde, ek=None):
    uzunluk_kapisi(title, desc, url)
    bas = meta(url, "index,follow", attr(title), attr(desc), attr(title)).replace(
        '<meta property="og:locale:alternate" content="en_US">', "")
    m = Metin()
    doc = (bas + kafa(attr(title), attr(desc), VAKA_CSS + DIZIN_CSS) + ld(sayfa=sayfa_d, ekstra=[iz_d] + (ek or []))
           + "</head><body>" + JS_ISARET + '<main class="sayfa">' + ust(m, tr_en=False, kendi=url if url.startswith("/") else None) + govde
           + '<p class="imza">Recla · %s · <a href="/kvkk">KVKK</a> · <a href="/iletisim">İletişim</a><br>%s</p>'
             % (KURUM["mail"], kunye())
           + "</main>" + _ortak_alt(kendi=url if url.startswith("/") else None) + "<script>\n" + _MENU_JS + "\n</script>\n<script>\n" + KIM + "\n</script>\n<script>\n" + HAREKET + "\n</script>\n</body></html>")
    import kur_ortak as _O
    return _O.sayfa_ayikla(doc, url)[0]


def _iz(url, ad):
    return {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "recla.app", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": ad, "item": url}]}


def _nav(ad):
    return ('<nav class="iz" aria-label="Sayfa yolu"><ol><li><a href="/">recla.app</a></li>'
            '<li aria-current="page">%s</li></ol></nav>' % esc(ad))


def dizin_html(vakalar):
    url = SITE + "/vaka"
    title = "Vakalar · Recla robotlarının önce ölçtüğü işler · Recla"
    desc = ("Recla robotlarının işletmelerde yaptığı ölçümlerin vakaları: her vakada önce ölçüm, sonrası ölçülmeden sonuç "
            "yazılmaz. Adı yalnız iş ortağının onayıyla.")
    kartlar = []
    for v in vakalar:
        durum = []
        if v["tarih"]:
            durum.append('<time datetime="%s">Ölçüm tarihi: %s</time>' % (v["tarih"], esc(tarih_uzun_tr(v["tarih"]))))
        if v["rozet"]:
            durum.append('<span class="rozetli" role="note">%s</span>' % esc(v["rozet"]))
        kartlar.append('<a class="vk-kart" href="/vaka/%s"><b>%s</b><span>%s</span>%s</a>'
                       % (v["slug"], esc(v["h1"]), esc(v["desc"]),
                          '<span class="vk-durum">%s</span>' % " ".join(durum) if durum else ""))
    govde = (_nav("vaka") + '<section class="hero">'
             + "<h1%s>Vakalar: önce ölçülen işler</h1>" % giris(1)
             + '<p class="alt"%s>Her vaka önce ölçülür; sonrası ölçülmeden sonuç yazılmaz, ölçülemeyen şey "ölçülemedi" diye '
               'durur. %s</p>' % (giris(2), k("XJUqWH34"))
             + '<p class="alt"%s>İş ortağının adı yalnız onayıyla görünür; onay yoksa ad ve alan adı çıkarılır. %s</p>'
               % (giris(3), k("VD3XtFoP"))
             + '<p class="vaka-lejant">%s %s</p>' % (esc(LEJANT_TR + " " + IZ_NASIL_TR), k("SJ9l98kf"))
             + "</section>"
             + '<section class="bolum"><h2>Yayındaki vakalar (%d)</h2><div class="vk-liste">%s</div></section>'
               % (len(vakalar), "".join(kartlar))
             + '<section class="bolum"><h2>Bu vakalardaki hizmet</h2><p>Yapay zekâ aramalarında görünürlük: ne yaptığı, nasıl '
               'ölçtüğü ve bugünkü durumu <a href="/geo">yapay zekâ görünürlüğü sayfasında</a>. %s</p>'
               '<p class="vk-cta"><a class="pill" href="/#teshis-formu">%s</a></p></section>'
               % (k("biCkn4qo", "tgbi10vb"), esc(TESHIS_CTA)))
    sayfa_d = {"@type": "CollectionPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
               "inLanguage": "tr", "isPartOf": {"@id": SITE + "/#site"}, "publisher": {"@id": SITE + "/#kurum"},
               "breadcrumb": {"@id": url + "#iz"}, "primaryImageOfPage": KURUM["gorsel"],
               "mainEntity": {"@type": "ItemList", "itemListElement": [
                   {"@type": "ListItem", "position": i + 1, "url": SITE + "/vaka/" + v["slug"], "name": v["h1"]}
                   for i, v in enumerate(vakalar)]}}
    return _bas(url, title, desc, sayfa_d, _iz(url, "vaka"), govde)


def tarih_uzun_tr(iso):
    y, a, g = iso.split("-")
    return "%d %s %s" % (int(g), _AY[int(a)], y)


def geo_olcumleri(vaka_doc):
    """Adsız vaka sayfasından (tek kaynak) ölçüm sayıları; biçim tutmazsa DURUR."""
    g = _gorunen(vaka_doc)
    tb = re.search(r"Taban: (\d+)/(\d+)\.", g)
    # PR #130 onarım 5: görünür metinde "müşteri" yok (b164f78b, musteri_metin.py:78 → "iş ortağının"); kalıp sayfanın bugünkü
    # metnini okur, dönüşümden önce basılmış (kilitli) sayfa için eski biçim de tanınır. Sayfa metni değişmez.
    ks = re.search(r"aramalarda (\d+) farklı kaynak sayfa döndü; bunların (\d+) tanesi (?:iş ortağının|müşterinin) sayfasıydı", g)
    et = re.search(r"Makine okur etiket katmanı (\d+)/(\d+) sayfada yok", g)
    if not (tb and ks and et):
        dizin_dur("vaka sayfasında taban · kaynak · etiket satırı beklenen biçimde değil")
    return {"anilma": int(tb.group(1)), "soru": int(tb.group(2)), "kaynak": int(ks.group(1)), "kaynak_musteri": int(ks.group(2)),
            "etiketsiz": int(et.group(1)), "sayfa": int(et.group(2))}


def geo_html(ana, robots, vaka):
    url = SITE + "/geo"
    O_ = geo_olcumleri(vaka["doc"])
    # Landing v6 (28 Eyl): / metni değişti; alıntılar /'un yeni cümleleri (kural aynı: canlı / ne diyorsa o).
    #   durum ← / #itiraz paragraf 2 · ücret ← / SSS "Ne kadar tutar?" cevabı · seçim ← / #teklif adım 2.
    durum = _cumle(ana, "/", "İş ortağının sitesine düzeltmeyi kendisi taşıyan probot henüz hazır değil; o kısım onayınla elle yapılır.")
    teshis = _cumle(robots, "/robots", "İşletmenin yapay zekâ aramalarında anılıp anılmadığını ölçer, sitesinin hazırlığını "
                                       "yazılı eşiklere göre denetler ve teşhisle planı çıkarır. Siteye yazmaz; ilk teşhisin adı "
                                       "çıkarılmış vakası yayında.")
    kaynak = _cumle(robots, "/robots", "Bulunur olmak ile soruya cevap olmak ayrı işler; üçüncüsü, yapay zekânın cevabında "
                                       "işletmeyi adıyla anması. Robot üçüncüsünü henüz yapamıyor.")
    # /'un SSS fiyat cevabı (ücretsiz yalnız teşhis; abonelik kârdan pay).
    # Onarım 2 (5 Eki): / artık tek fiyat satırını taşıyor (kur_anasayfa_e.FIYAT_TR; C7 · A14 tek kaynak); eski SSS cümlesi sayfada yok → dizin duruyordu
    import kur_anasayfa_e as ke
    # DKS §BV1 · §BW (14 Eki): / SSS cevabından fiyat yapısı cümlesi düştü; alıntı bugünkü cevabın kendisi (yeni copy yok)
    ucret = _cumle(ana, "/", ke.SSS_TR[2])
    _secim_yeni = ("Teşhisten sonra tek yol: Aylık Abonelik. İlk 14 gün pilot: tek sistem kurulur, tek ölçülebilir hedefle sınanır. "
                   "30. günde tam yayılım; sonra sistem sürekli işler.")
    _secim_eski = ("Teşhisten sonra iki yol var: Başlangıç ya da Aylık Abonelik. Hangisinin sana uyduğu teşhisten sonraki görüşmede "
                   "birlikte seçilir.")
    secim = _cumle(ana, "/", _secim_yeni if _secim_yeni in _gorunen(ana) else _secim_eski)
    for ad, rz in (("Yapay zekâ görünürlüğü teşhisi", "kurulu"), ("Yapay zekâya kaynak olmak", "inşa ediliyor")):
        if (ad + " " + rz) not in _gorunen(robots):
            dizin_dur("/robots: %s satırı '%s' demiyor" % (ad, rz))
    # "/: görünürlük satırının rozeti 'inşa ediliyor'" kapısı kalktı (landing v6: / rozetsiz; durum cümlenin kendisinde,
    # "henüz hazır değil"). /robots'un "inşa ediliyor" rozeti yukarıda ölçülmeye devam ediyor.
    title = "Yapay zekâ aramalarında görünürlük (GEO) · Recla robotları"
    desc = ("Yapay zekâ aramalarında görünürlük: işletme cevapta adıyla anılıyor mu, önce ölçülür. Teşhis kurulu, iş ortağı "
            "kurulumunu yapan robot hâlâ inşa ediliyor.")
    rozet = lambda t: '<span class="rozetli" role="note">%s</span>' % esc(t)
    govde = (_nav("yapay zekâ görünürlüğü") + '<section class="hero">'
             + "<h1%s>Yapay zekâ aramalarında görünürlük: önce ölçüm, sonra kurulum</h1>" % giris(1)
             + '<p class="alt"%s>%s %s</p>' % (giris(2), esc(durum), k("biCkn4qo", "tgbi10vb"))
             + '<p class="vk-durum"%s>%s</p>' % (giris(3), rozet("inşa ediliyor"))
             + '<p class="vaka-lejant">%s %s</p>' % (esc(LEJANT_TR + " " + IZ_NASIL_TR), k("SJ9l98kf"))
             + "</section>"
             + '<section class="bolum"><h2>Ne yapar</h2>'
               '<p>Üç ayrı iş var: bulunmak, soruya cevap olmak, cevapta adıyla anılmak. Robotun bugün hangisini yaptığı aşağıda.</p>'
               '<h3>Yapay zekâ görünürlüğü teşhisi</h3><p class="vk-durum">%s</p><p>%s %s</p>'
               '<h3>Yapay zekâya kaynak olmak</h3><p class="vk-durum">%s</p><p>%s %s</p></section>'
               % (rozet("kurulu"), esc(teshis), k("biCkn4qo", "tgbi10vb", "nbjnnQSi", "hdeDjMxG"),
                  rozet("inşa ediliyor"), esc(kaynak), k("biCkn4qo", "tgbi10vb"))
             + '<section class="bolum"><h2>Nasıl ölçer</h2><ol class="liste">'
               '<li>İşletmenin hizmetini soran sorular, birebir metinle, web araması açık yapay zekâ asistanlarına sorulur. '
               'Cevabın metninde işletmenin adı geçiyor mu, cevabın dayandığı kaynaklarda sitesi var mı, ayrı ayrı sayılır; cevapta anıldığı soru '
               'sayısı "anılma tabanı"dır (ör. 0/6: altı sorunun hiçbirinde). %s</li>'
               '<li>Sitenin sayfaları tek tek ölçülür: sekme başlığı, açıklama, yapay zekânın ve arama motorlarının okuduğu yapılandırılmış '
               'bilgi (makine okur etiket katmanı), sayfanın asıl adresini söyleyen etiket. %s</li>'
               '<li>Ölçülmeyen şey boş durur, tahminle doldurulmaz. %s</li></ol>'
               '<p>İlk vakada sorular web araması yapabilen bir dil modeline soruldu. Anılma tabanı %d/%d: %s; cevaplar hazırlanırken dönen %d kaynak sayfanın %d tanesi firmanın '
               'sayfasıydı; ölçülen %d sayfanın %s makine okur etiket katmanı yoktu. Ayrıntı: <a href="/vaka/%s">%s</a>. %s</p></section>'
               % (k("biCkn4qo"), k("XJUqWH34"), k("XJUqWH34"), O_["anilma"], O_["soru"],
                  ("firma %d sorunun hiçbirinde cevapta anılmadı" % O_["soru"]) if O_["anilma"] == 0
                  else ("firma %d sorudan %d tanesinde cevapta anıldı" % (O_["soru"], O_["anilma"])),
                  O_["kaynak"], O_["kaynak_musteri"], O_["sayfa"],
                  "hiçbirinde" if O_["etiketsiz"] == O_["sayfa"] else "%d tanesinde" % O_["etiketsiz"],
                  vaka["slug"], esc(vaka["h1"]), k("biCkn4qo", "XJUqWH34"))
             + '<section class="bolum"><h2>Ne kadar tutar</h2><p>Ana sayfadaki "Ne kadar tutar?" sorusunun cevabı, birebir: %s %s</p>'
               '<p>%s %s</p>'
               '<p class="vk-cta"><a class="pill" href="/#teshis-formu">%s</a></p>'
               '<p class="not">Bütün vakalar: <a href="/vaka">vakalar</a>. Robotların bugünkü durumu: <a href="/robots">robotlar</a>.</p></section>'
               % (esc(ucret), k("01M1W064", "Bodmxk4H", "01M2DHQV"), esc(secim), k("ahzoaYx8", "VD3XtFoP"), esc(TESHIS_CTA)))
    sayfa_d = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc, "inLanguage": "tr",
               "isPartOf": {"@id": SITE + "/#site"}, "publisher": {"@id": SITE + "/#kurum"}, "breadcrumb": {"@id": url + "#iz"},
               "primaryImageOfPage": KURUM["gorsel"], "about": {"@id": url + "#hizmet"}}
    hizmet = {"@type": "Service", "@id": url + "#hizmet", "name": "Yapay zekâ görünürlüğü teşhisi",
              "serviceType": "Yapay zekâ görünürlüğü teşhisi", "provider": {"@id": SITE + "/#kurum"},
              "areaServed": {"@type": "Country", "name": "Türkiye"}, "description": teshis}
    return _bas(url, title, desc, sayfa_d, _iz(url, "yapay zekâ görünürlüğü"), govde, ek=[hizmet])


MUSTERI_AD = re.compile(r"supervise", re.I)


def ic_baglanti_kapisi(doc, hedef, ad, yeni=None):
    """Sayfadaki her iç bağlantı depodaki bir dosyaya varır; #parça varsa hedef sayfada o id var."""
    for h in re.findall(r'href="(/[^"]*)"', doc.split("</head>", 1)[-1]):
        yol, _, parca = h.partition("#")
        yol = yol.split("?")[0].strip("/")
        aday = ["index.html"] if not yol else [yol + ".html", yol + "/index.html"]
        yeni = yeni or {}
        a_ = next((a for a in aday if a in yeni or (hedef / a).is_file()), None)
        if a_ is None:
            dizin_dur("%s: iç bağlantı dosyasız: %s" % (ad, h))
        metin = yeni[a_] if a_ in yeni else (hedef / a_).read_text(encoding="utf-8")
        if parca and ('id="%s"' % parca) not in metin:
            dizin_dur("%s: %s içinde id=%s yok" % (ad, a_, parca))


def dizin_kapilari(doc, hedef, ad, yeni=None):
    ic = icerik(doc)
    if MUSTERI_AD.search(katla(html.unescape(doc))):
        dizin_dur("%s: müşteri adı sayfada (izin askıda)" % ad)
    if "—" in doc or "&mdash;" in doc or "&#8212;" in doc:
        dizin_dur("%s: em dash" % ad)
    a = ARAC.search(ic)
    if a:
        dizin_dur("%s: araç adı %r" % (ad, a.group(0)))
    for e in EPOSTA.findall(ic):
        if e.lower() != KURUM["mail"].lower():
            dizin_dur("%s: e-posta" % ad)
    if DOSYA_METIN.search(ic) or KAYIT_DIZIN.search(ic) or re.search(r"Bilinc|Robotlar/|/Users/", doc):
        dizin_dur("%s: dosya adı, kayıt dizini ya da iç yol" % ad)
    govde = ic.split("</head>", 1)[-1]
    seviye = [int(x) for x in re.findall(r"<h([1-6])\b", govde)]
    if seviye.count(1) != 1 or seviye[0] != 1 or any(b > a_ + 1 for a_, b in zip(seviye, seviye[1:])):
        dizin_dur("%s: başlık düzeni (tek h1, atlama yok)" % ad)
    if re.findall(r'<meta name="robots" content="([^"]+)"', doc) != ["index,follow"]:
        dizin_dur("%s: robots meta index,follow değil" % ad)
    for yasak in ("/vaka/supervise-geo", "/cevaplar", "/vaka/recla-geo"):
        if yasak in doc and not (hedef / (yasak.strip("/") + "/index.html")).is_file() and not (hedef / (yasak.strip("/") + ".html")).is_file():
            dizin_dur("%s: yayında olmayan adrese bağlantı: %s" % (ad, yasak))
    ic_baglanti_kapisi(doc, hedef, ad, yeni)
    vaka_css_kapisi()
    css_kapisi(doc, ad)
    hareket_kapisi(doc, ad)
    cip_kapisi(doc, ad)
    kunye_kapisi(doc, ad)
    terim_kapisi(doc, ad)
    return doc


def dizin_uret(hedef=None, kaynak=None, sessiz=False):
    """kaynak: basılı sayfaların okunduğu kök (varsayılan depo kökü). Yazım en sonda; bir kapı düşerse dosya yazılmaz."""
    hedef = pathlib.Path(hedef or HEDEF)
    kaynak = pathlib.Path(kaynak or DEPO)          # okunan basılı sayfalar: depo kökü (RECLA_HEDEF yalnız yazılacak yer)
    vakalar = yayindaki_vakalar(kaynak)
    gercek_kaynak = kaynak.resolve() == pathlib.Path(DEPO).resolve()
    ana = (K22.yol(kaynak, "index.html") if gercek_kaynak else kaynak / "index.html").read_text(encoding="utf-8")
    robots = (K22.yol(kaynak, "robots.html") if gercek_kaynak else kaynak / "robots.html").read_text(encoding="utf-8")
    adsiz = next((v for v in vakalar if v["slug"] in SLUG.values()), None)
    if adsiz is None:
        dizin_dur("adsız görünürlük vakası yayında değil")
    plan = {DIZIN_CIKTI: dizin_html(vakalar), GEO_CIKTI: geo_html(ana, robots, adsiz)}
    for yol, doc in plan.items():
        dizin_kapilari(doc, kaynak, str(yol), {y.as_posix(): d for y, d in plan.items()})
    xml = dizin_sitemap(kaynak, plan)            # okunan harita kaynaktan, yazılan hedefe (RECLA_HEDEF boş dizin olabilir)
    gercek = hedef.resolve() == pathlib.Path(DEPO).resolve()
    for yol, doc in plan.items():   # KA22: gerçek kökte dizin ve /geo eski düzende → old/ (kökteki yeni sayfa ezilmez); sahnede eski ad
        y = K22.yol(hedef, str(yol)) if gercek else hedef / yol
        y.parent.mkdir(parents=True, exist_ok=True)
        y.write_text(doc, encoding="utf-8")
    if not gercek:   # KA22 · DKS §V V1: canlı sitemap yalnız site_harita.py'den; sahne/geçici köke yazılır
        (hedef / "sitemap.xml").write_text(xml, encoding="utf-8")
    if not sessiz:
        print("kur_vaka --dizin: %s (%d vaka) · %s · sitemap %s" % (DIZIN_CIKTI, len(vakalar), GEO_CIKTI, " ".join(DIZIN_HARITA)))
    return plan


# Site haritası (27 Eyl 23:xx ölçüm: #96 /vaka ve /geo'yu canlıya aldı, sitemap.xml'e girmediler; #96 denetçisi). Satırı sayfanın
# üreticisi yazar, elle değil: kur_cevap.sitemap_yaz (var olanın yalnız lastmod'u, yoksa danışmanlık vakasının ardına).
# noindex kuralı (sitemap.xml başlık yorumu): yalnız index,follow sayfa girer; dizin_kapilari zaten durdurur, burada ikinci kez
# bakılır ki kapı gevşerse noindex sayfa haritaya sızmasın. lastmod = sayfa_tarihi (kur_cerceve --tarih-denetle ile aynı ölçü).
DIZIN_HARITA = {"/vaka": (DIZIN_CIKTI, "weekly", "0.6"), "/geo": (GEO_CIKTI, "monthly", "0.7")}


def dizin_sitemap(kaynak, plan):
    import kur_cevap as _C              # yerel içe aktarma: kur_cevap kur_vaka'yı içe aktarıyor (döngü)
    import kur_ortak as _O
    sm = kaynak / "sitemap.xml"
    if not sm.is_file():
        dizin_dur("sitemap.xml yok")
    girdi = []
    for url, (yol, cf, pr) in DIZIN_HARITA.items():
        doc = plan[yol]
        if re.findall(r'<meta name="robots" content="([^"]+)"', doc) != ["index,follow"]:
            dizin_dur("%s: noindex sayfa site haritasına girmez" % yol)
        girdi.append((_C.SITE + url, _O.sayfa_tarihi(yol.as_posix(), doc).isoformat(), cf, pr))
    try:
        return _C.sitemap_yaz(sm.read_text(encoding="utf-8"), girdi)
    except SystemExit as e:
        dizin_dur(str(e))


def dizin_sina():
    """Kırmızı: her bozukluk DURUR ve yazılan dosya 0. Yeşil: temiz basım iki sayfa + sitemap satırları."""
    kok = pathlib.Path(HEDEF)
    sonuc = []

    def kopya(t):
        for a in ("index.html", "robots.html", "kvkk.html", "iletisim.html", "sitemap.xml"):
            shutil.copy(K22.yol(kok, a), t / a)   # KA22: eski şablon sayfaları old/'dan, sahnede eski adlarıyla
        shutil.copytree(kok / "vaka", t / "vaka")
        (t / "vaka" / "index.html").unlink(missing_ok=True)
        (t / "geo").mkdir(exist_ok=True)
        (t / "geo" / "index.html").write_text("", encoding="utf-8")
        # R4: ortak başlık/alt bilgi SITE_HARITA'nın her yoluna bağlanır; ic_baglanti_kapisi hepsinin dosyasını ister
        from kur_ortak import SITE_HARITA
        for y, *_ in SITE_HARITA:
            if y in ("/vaka", "/geo"):                              # sınanan iki sayfa: basımın kendisi yazar
                continue
            for a in ([y.strip("/") + ".html", y.strip("/") + "/index.html"] if y.strip("/") else []):
                if (kok / a).is_file() and not (t / a).exists():
                    (t / a).parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy(kok / a, t / a)

    def degistir(t, yol, eski, yeni):
        p = t / yol
        s = p.read_text(encoding="utf-8")
        if isinstance(eski, re.Pattern):                           # basılı sözlük anahtarı (k678) her basımda kayar: kalıpla
            s, n = eski.subn(yeni, s)
            if not n:
                raise SystemExit("dizin_sina: bozucu tutmadı: %s" % eski.pattern[:40])
            p.write_text(s, encoding="utf-8")
            return
        if eski not in s:
            raise SystemExit("dizin_sina: bozucu tutmadı: %s" % eski[:40])
        p.write_text(s.replace(eski, yeni), encoding="utf-8")      # hepsi: canlı sayfanın kendisi değişmiş gibi

    kirmizi = [
        ("/ görünürlük cümlesi değişti", "index.html", "kendisi taşıyan probot henüz hazır değil", "kendisi taşıyan probot hazır"),
        ("/ ücret cümlesi değişti", "index.html", "kapsam yazıldıktan sonra görüşmede verilir", "kapsam yazılmadan verilir"),   # DKS §BW: fiyat yapısı düştü, mutasyon canlı cevapta
        ("/robots teşhis rozeti değişti", "robots.html",
         re.compile(r'(<span data-i18n="k\d+">Yapay zekâ görünürlüğü teşhisi</span></div><span class=)"durum kurulu"(><span data-i18n="k\d+">)kurulu</span>'),
         r'\1"durum"\2inşa ediliyor</span>'),
        ("vaka tabanı okunamıyor", "vaka/danismanlik-gorunurluk/index.html", "Taban: ", "Başlangıç: "),
        ("vaka adı sızdı", "vaka/danismanlik-gorunurluk/index.html", "Teknopark'ta bir danışmanlık firması · yapay", "Supervise · yapay"),
        ("vaka açıklamasında em dash", "vaka/danismanlik-gorunurluk/index.html", '<meta name="description" content="', '<meta name="description" content="Ek — '),
        ("vaka açıklamasında araç adı", "vaka/danismanlik-gorunurluk/index.html", '<meta name="description" content="', '<meta name="description" content="ChatGPT '),
        ("kvkk sayfası yok (ölü iç bağlantı)", "kvkk.html", None, None),
        ("sitemap.xml yok", "sitemap.xml", None, None),
    ]
    BEKLENEN = {'/ görünürlük cümlesi değişti': 'kaynakta birebir yok', '/ ücret cümlesi değişti': 'kaynakta birebir yok', '/robots teşhis rozeti değişti': 'demiyor', 'vaka tabanı okunamıyor': 'taban', 'vaka adı sızdı': 'müşteri adı', 'vaka açıklamasında em dash': 'em dash', 'vaka açıklamasında araç adı': 'araç adı', 'kvkk sayfası yok (ölü iç bağlantı)': 'iç bağlantı dosyasız', 'sitemap.xml yok': 'sitemap.xml yok'}
    for ad, yol, eski, yeni in kirmizi:
        with tempfile.TemporaryDirectory() as t_:
            t = pathlib.Path(t_)
            kopya(t)
            sm0 = (t / "sitemap.xml").read_bytes()
            if eski is None:
                (t / yol).unlink()
                if yol.endswith(".html") and (t / yol[:-5] / "index.html").is_file():   # KA22: aynı adres kök dizin biçiminde de sunulur
                    (t / yol[:-5] / "index.html").unlink()
            else:
                try:
                    degistir(t, yol, eski, yeni)
                except SystemExit as e:
                    sonuc.append("KALDI (%s): %s" % (e, ad))
                    continue
            try:
                dizin_uret(t, kaynak=t, sessiz=True)
                sonuc.append("KALDI (durmadı): " + ad)
            except DizinDurdu as e:
                yazilan = [p for p in (t / "vaka" / "index.html", t / "geo" / "index.html") if p.exists() and p.stat().st_size]
                sm = t / "sitemap.xml"
                if sm.exists() and not ad.startswith("sitemap") and sm.read_bytes() != sm0:
                    yazilan.append(sm)
                if BEKLENEN[ad] not in str(e):
                    sonuc.append("KALDI (yanlış sebep: %s): %s" % (e, ad))
                else:
                    sonuc.append(("geçti" if not yazilan else "KALDI (%d dosya yazıldı)" % len(yazilan)) + ": " + ad)
            except SystemExit as e:
                sonuc.append("geçti (%s): %s" % (type(e).__name__, ad))
    with tempfile.TemporaryDirectory() as t_:
        # /vaka ve /geo haritada yokken (ilk basım) çapa da yoksa DURUR; yeni satır başka yere sessizce eklenmez
        t = pathlib.Path(t_)
        kopya(t)
        sm = t / "sitemap.xml"
        x = re.sub(r"  <url>\n    <loc>https://recla\.app/(vaka|geo)</loc>.*?</url>\n", "", sm.read_text(encoding="utf-8"), flags=re.S)
        sm.write_text(x.replace("/vaka/danismanlik-gorunurluk</loc>", "/vaka/danismanlik</loc>"), encoding="utf-8")
        sm0 = sm.read_bytes()
        try:
            dizin_uret(t, kaynak=t, sessiz=True)
            sonuc.append("KALDI (durmadı): sitemap çapası (danışmanlık vakası) yok")
        except DizinDurdu as e:
            yazilan = [p for p in (t / "vaka" / "index.html", t / "geo" / "index.html") if p.exists() and p.stat().st_size]
            yazilan += [sm] if sm.read_bytes() != sm0 else []
            sonuc.append(("geçti" if "çapa" in str(e) and not yazilan else "KALDI (%s · yazılan %d)" % (e, len(yazilan)))
                         + ": sitemap çapası (danışmanlık vakası) yok, ilk basım")
    with tempfile.TemporaryDirectory() as t_:
        t = pathlib.Path(t_)
        kopya(t)
        # askıdaki adlı sürüm (noindex) dizine girmez; index,follow'a çevrilirse ad sızar ve DURUR
        dizin_uret(t, kaynak=t, sessiz=True)
        d = (t / "vaka" / "index.html").read_text(encoding="utf-8")
        sonuc.append(("geçti" if "supervise-geo" not in d and "danismanlik-gorunurluk" in d else "KALDI")
                     + ": yeşil basım askıdaki adlı sürümü listelemez, adsız vakayı listeler")
        x = (t / "sitemap.xml").read_text(encoding="utf-8")
        sonuc.append(("geçti" if all(x.count("<loc>https://recla.app%s</loc>" % u) == 1 for u in DIZIN_HARITA)
                      and "<loc>https://recla.app/vaka/supervise-geo</loc>" not in x else "KALDI")
                     + ": yeşil basım sitemap'e /vaka ve /geo'yu birer kez yazar, askıdaki adlı sürümü yazmaz")
        dizin_uret(t, kaynak=t, sessiz=True)
        sonuc.append(("geçti" if (t / "sitemap.xml").read_text(encoding="utf-8") == x else "KALDI")
                     + ": ikinci basım sitemap'i değiştirmez")
        plan = {y: (t / y).read_text(encoding="utf-8") for y in (DIZIN_CIKTI, GEO_CIKTI)}
        plan[GEO_CIKTI] = plan[GEO_CIKTI].replace('content="index,follow"', 'content="noindex,follow"')
        try:
            dizin_sitemap(t, plan)
            sonuc.append("KALDI: noindex /geo site haritasına girdi")
        except DizinDurdu as e:
            sonuc.append(("geçti" if "noindex" in str(e) else "KALDI (yanlış sebep: %s)" % e) + ": noindex sayfa site haritasına girmez")
        degistir(t, "vaka/supervise-geo/index.html", 'content="noindex', 'content="index,follow" data-x="')
        try:
            dizin_uret(t, kaynak=t, sessiz=True)
            sonuc.append("KALDI: askı kalkmadan index,follow olan adlı sürüm dizine girdi")
        except DizinDurdu:
            sonuc.append("geçti: adlı sürüm dizine girerse müşteri adı kapısı durur")
    for s in sonuc:
        print(s)
    kaldi = [s for s in sonuc if s.startswith("KALDI")]
    print("kur_vaka --dizin-sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return 1 if kaldi else 0


# --- SINAMA --------------------------------------------------------------------------------------
def sina():
    """Kırmızı: her biri DURMALI ve hiçbir dosya yazılmamalı. Yeşil: gerçek anonim md geçmeli; iki izin
    şartı birden tutan (kurgu) adlı md de basılmalı, yoksa izin kapısı kalıcı kilittir, kapı değildir."""
    kok = pathlib.Path(tempfile.mkdtemp(prefix="kur_vaka_sina_", dir=os.environ.get("RECLA_SINA_KOK") or None))
    anonim = sorted(VAKA_KOK.glob("*-anonim.md"))
    if not anonim:
        dur("sınama: kaynakta anonim md yok")
    a_md = anonim[0]
    e_md = a_md.with_name(a_md.name[:-len("-anonim.md")] + ".md")
    _, g = girdi_bul(md_coz(a_md.read_text(encoding="utf-8"))["kayit"], ROBOTLAR)
    ad, alan = g["musteri_acik_ad"], g["musteri_alan_adi"]
    alan_kok = alan.split(".")[0]
    n = [0]

    def hazirla():
        n[0] += 1
        d = kok/("%02d" % n[0]); v = d/"vakalar"; v.mkdir(parents=True)
        for f in VAKA_KOK.glob("*.md"):
            shutil.copy2(f, v/f.name)
        # Gerçek md artık onaylı olabilir (23 Eyl: sözlü, kayıtlı). Sınamalar izinsiz durumdan başlar.
        for f in v.glob("*.md"):
            t = f.read_text(encoding="utf-8")
            t = re.sub(r"Müşteri onayı: \*\*(yazılı, alındı|sözlü, kayıtlı)\*\*[^\n]*", "Müşteri onayı: **yok**", t)
            f.write_text(t, encoding="utf-8")
        return v, d/"site"

    def degistir(yol, eski, yeni):
        t = yol.read_text(encoding="utf-8")
        if eski not in t:
            raise AssertionError("sınama kurulamadı: %r yok" % eski[:30])
        yol.write_text(t.replace(eski, yeni, 1), encoding="utf-8")

    def kos(bozucu, istek_adli=False):
        v, h = hazirla()
        bozucu(v)
        istek = (v/e_md.name) if istek_adli else None
        try:
            calistir(v, ROBOTLAR, h, istek=istek, sessiz=True)
            durdu, mesaj = False, "durmadı"
        except SystemExit as e:
            durdu, mesaj = True, "%s: %s" % (type(e).__name__, str(e.code if e.code is not None else e))
        yazilan = list(h.rglob("*.html")) if h.exists() else []
        return durdu, yazilan, mesaj

    A, E = lambda v: v/a_md.name, lambda v: v/e_md.name

    def izin_yaz(v, d):
        E(v).with_name(e_md.stem + ".izin.json").write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    # Gerçek izin kaydının 25 Eyl biçimi (KURGU değerlerle): ilk durum İZİN VAR, altına tarihli ek ASKIDA.
    ASKI_KURGU = {"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama", "tur": "sözlü: KURGU",
                  "durum": "İZİN VAR (sözlü, kayıtlı): KURGU", "durum_25eyl": "ASKIDA (KURGU): sahibin onayı yok"}
    ilk = "Her satır bir ölçümdür"
    kirmizi = [
        ("müşteri adı enjekte (giriş paragrafı)", lambda v: degistir(A(v), ilk, ad + " " + ilk)),
        ("alan adı enjekte (tablo hücresi)", lambda v: degistir(A(v), "46 kelime", alan + " 46 kelime")),
        ("uzantısız alan adı, büyük harf Türkçe İ", lambda v: degistir(A(v), ilk, alan_kok.upper().replace("I", "İ") + " " + ilk)),
        ("em dash", lambda v: degistir(A(v), "0/6 anılma", "0/6 \u2014 anılma")),
        ("sözlükte olmayan kimlik", lambda v: degistir(A(v), "`DruFs8PM` |", "`Zq7Xw2Pm` |")),
        ("dosya adı düz metinde", lambda v: degistir(A(v), "hiçbiri tahmin değildir", "`kosu.txt` hiçbiri tahmin değildir")),
        ("kayıt dizin adı düz metinde", lambda v: degistir(A(v), "hiçbiri tahmin değildir", "20260922-2058 hiçbiri tahmin değildir")),
        ("e-posta", lambda v: degistir(A(v), "46 kelime", "ali.veli@ornek.com.tr 46 kelime")),
        ("telefon", lambda v: degistir(A(v), "46 kelime", "0532 123 45 67 46 kelime")),
        ("bilinmeyen yapı (alıntı satırı)", lambda v: degistir(A(v), "## İzin ve yayın", "> uydurma söz\n\n## İzin ve yayın")),
        ("izinsiz 'Müşterinin sözü' bölümü", lambda v: degistir(A(v), "## İzin ve yayın", "## 4 · Müşterinin sözü\n\nsöz\n\n## İzin ve yayın")),
        ("vaka girdisi bulunamadı (kayıt deseni)", lambda v: degistir(A(v), "`20260922-2058-geo-", "`20990101-0000-geo-")),
    ]
    for arac in ARAC.pattern.split("|"):
        kirmizi.append(("araç adı: %s" % arac, (lambda a_: lambda v: degistir(A(v), "46 kelime", a_ + " 46 kelime"))(arac)))
    adli_kirmizi = [
        ("izin dosyası YOKKEN adlı sürüm isteği", lambda v: None),
        ("izin dosyası VAR, md'de 'yazılı, alındı' YOK", lambda v: E(v).with_name(e_md.stem + ".izin.json").write_text(
            json.dumps({"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama"}), encoding="utf-8")),
        ("md'de 'yazılı, alındı' VAR, izin dosyasında kanit BOŞ", lambda v: (
            degistir(E(v), "Müşteri onayı: **yok**", ONAY),
            E(v).with_name(e_md.stem + ".izin.json").write_text(json.dumps({"tarih": "22 Eylül 2026", "kanit": ""}), encoding="utf-8"))),
        ("md 'sözlü, kayıtlı', izin dosyasında tur YOK", lambda v: (
            degistir(E(v), "Müşteri onayı: **yok**", ONAY_SOZLU),
            E(v).with_name(e_md.stem + ".izin.json").write_text(json.dumps({"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama"}), encoding="utf-8"))),
        # ASKI (25 Eyl): öbür iki şart TUTARKEN (md 'sözlü, kayıtlı' + tur sözlü + ilk durum İZİN VAR) en sondaki durum ASKIDA → basılmaz.
        ("izin kaydının son durumu ASKIDA (öbür şartlar tam)", lambda v: (
            degistir(E(v), "Müşteri onayı: **yok**", ONAY_SOZLU), izin_yaz(v, ASKI_KURGU)), "izin askıda"),
        ("izin kaydının son durumu 'İZİN VAR' demiyor", lambda v: (
            degistir(E(v), "Müşteri onayı: **yok**", ONAY),
            izin_yaz(v, {"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama", "durum": "İZİN VARSAYILAN: KURGU"})), "'İZİN VAR' demiyor"),
    ]
    kalan = 0
    print("kur_vaka sınama · geçici dizin: %s" % kok)
    for etiket, boz in kirmizi:
        durdu, yazilan, mesaj = kos(boz)
        ok = durdu and not yazilan
        kalan += not ok
        if not etiket.startswith("araç adı: ") or not ok:
            print("  KIRMIZI %-44s %s · yazılan %d · %s" % (etiket, "DURDU" if durdu else "DURMADI", len(yazilan), mesaj.replace("kur_vaka: ", "")[:170]))
    araclar = [e for e, _ in kirmizi if e.startswith("araç adı: ")]
    print("  KIRMIZI %-44s %d/%d durdu, yazılan 0" % ("araç adı (her ad ayrı enjekte)", len(araclar), len(araclar)))
    if e_md.is_file():
        for etiket, boz, *sebep in adli_kirmizi:
            durdu, yazilan, mesaj = kos(boz, istek_adli=True)
            # sebep verilen örnekte doğru sebeple durmalı (askı örneği tur ya da onay satırı yüzünden durursa askıyı sınamamıştır)
            ok = durdu and not yazilan and mesaj.startswith("IzinYok") and all(s_ in mesaj for s_ in sebep)
            kalan += not ok
            print("  KIRMIZI %-44s %s · yazılan %d · %s" % (etiket, "BASILMADI" if ok else "BASILDI/HATA", len(yazilan), mesaj[:90]))
    else:
        print("  (adlı md kaynakta yok: izin sınamaları koşmadı)")
        kalan += 1
    # YEŞİL 1 · gerçek anonim md, varsayılan koşu
    v, h = hazirla()
    plan, notlar = calistir(v, ROBOTLAR, h, sessiz=True)
    yazilan = sorted(str(p.relative_to(h)) for p in h.rglob("*.html"))
    ham = "".join(p.read_text(encoding="utf-8") for p in h.rglob("*.html"))
    ok1 = (yazilan == ["vaka/danismanlik-gorunurluk/index.html"] and katla(alan_kok) not in katla(ham)
           and notlar == ["adlı sürüm: izin dosyası yok, basılmadı"])
    kalan += not ok1
    print("  YEŞİL   %-44s %s · yazılan %s · %s" % ("gerçek anonim md (varsayılan koşu)", "GEÇTİ" if ok1 else "KALDI", yazilan, notlar))
    # YEŞİL 2 · iki şart birden (KURGU sınama verisi): adlı sürüm basılmalı, slug adlı md'nin adı
    if e_md.is_file():
        v, h = hazirla()
        degistir(E(v), "Müşteri onayı: **yok**", ONAY)
        E(v).with_name(e_md.stem + ".izin.json").write_text(
            json.dumps({"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama"}), encoding="utf-8")
        try:
            plan, notlar = calistir(v, ROBOTLAR, h, sessiz=True)
            yaz = sorted(p.parent.name for p in h.rglob("index.html"))
            ok2 = len(yaz) == 2 and e_md.stem in yaz and not notlar
            m2 = "yazılan %d sayfa (anonim + adlı), slug adlı md'nin adı" % len(yaz)
        except SystemExit as e:
            ok2, m2 = False, str(e)[:120]
        kalan += not ok2
        print("  YEŞİL   %-44s %s · %s" % ("iki izin şartı birden (kurgu veri)", "GEÇTİ" if ok2 else "KALDI", m2))
    # YEŞİL 3 · kayıtlı sözlü onay (KURGU sınama verisi): md 'sözlü, kayıtlı' + izin dosyasında tur 'sözlü'
    if e_md.is_file():
        v, h = hazirla()
        degistir(E(v), "Müşteri onayı: **yok**", ONAY_SOZLU)
        E(v).with_name(e_md.stem + ".izin.json").write_text(
            json.dumps({"tarih": "22 Eylül 2026", "kanit": "KURGU-sinama", "tur": "sözlü: KURGU"}), encoding="utf-8")
        try:
            plan, notlar = calistir(v, ROBOTLAR, h, sessiz=True)
            yaz = sorted(p.parent.name for p in h.rglob("index.html"))
            ok3 = len(yaz) == 2 and e_md.stem in yaz and not notlar
            m3 = "yazılan %d sayfa (anonim + adlı)" % len(yaz)
        except SystemExit as e:
            ok3, m3 = False, str(e)[:120]
        kalan += not ok3
        print("  YEŞİL   %-44s %s · %s" % ("kayıtlı sözlü onay (kurgu veri)", "GEÇTİ" if ok3 else "KALDI", m3))
    n_yesil = 3
    # YEŞİL 4 · askı, VARSAYILAN koşu (gerçek basım yolu): yalnız anonim sayfa yazılır, adlı sürüm notla düşer
    if e_md.is_file():
        n_yesil += 1
        v, h = hazirla()
        degistir(E(v), "Müşteri onayı: **yok**", ONAY_SOZLU)
        izin_yaz(v, ASKI_KURGU)
        try:
            plan, notlar = calistir(v, ROBOTLAR, h, sessiz=True)
            yaz = sorted(str(p.relative_to(h)) for p in h.rglob("*.html"))
            ok4 = yaz == ["vaka/danismanlik-gorunurluk/index.html"] and len(notlar) == 1 and "izin askıda" in notlar[0]
            m4 = "yazılan %s · %s" % (yaz, notlar)
        except SystemExit as e:
            ok4, m4 = False, str(e)[:120]
        kalan += not ok4
        print("  YEŞİL   %-44s %s · %s" % ("askı: varsayılan koşu yalnız anonimi yazar", "GEÇTİ" if ok4 else "KALDI", m4))
    # YEŞİL 5 · askı kalktı (KURGU): ASKIDA'nın altına en sona "İZİN VAR" diyen yeni durum → adlı sürüm yeniden basılır
    if e_md.is_file():
        n_yesil += 1
        v, h = hazirla()
        degistir(E(v), "Müşteri onayı: **yok**", ONAY_SOZLU)
        izin_yaz(v, dict(ASKI_KURGU, durum_28eyl="İZİN VAR (yazılı, sahibinden): KURGU"))
        try:
            plan, notlar = calistir(v, ROBOTLAR, h, sessiz=True)
            yaz = sorted(p.parent.name for p in h.rglob("index.html"))
            ok5 = len(yaz) == 2 and e_md.stem in yaz and not notlar
            m5 = "yazılan %d sayfa (anonim + adlı)" % len(yaz)
        except SystemExit as e:
            ok5, m5 = False, str(e)[:120]
        kalan += not ok5
        print("  YEŞİL   %-44s %s · %s" % ("askı kalktı: en sonda yeni 'İZİN VAR'", "GEÇTİ" if ok5 else "KALDI", m5))
    # KÜLLİYAT · durum okuma (CLAUDE.md §4: eşleşmesi ve eşleşmemesi gerekenler). Değer → izin veriyor mu; kayıt → son durum alanı.
    n_yesil += 1
    izinli_ = ["İZİN VAR (sözlü, kayıtlı)", "İzin var", "IZIN VAR: yazılı", "izin  var"]
    izinsiz_ = ["ASKIDA (25 Sep 2026 18:32): sahibin onayı yok", "Askıda", "askıdadır", "İZİN YOK", "İZİN VARSAYILAN",
                "izin: var mı bilinmiyor", "", "onay bekleniyor", "VAR İZİN"]
    kayit_ = [({"durum": "İZİN VAR", "durum_25eyl": "ASKIDA"}, "durum_25eyl", False),
              ({"durum": "İZİN VAR", "durum_25eyl": "ASKIDA", "durum_28eyl": "İZİN VAR (yazılı)"}, "durum_28eyl", True),
              ({"durum": "İZİN VAR (sözlü, kayıtlı)", "ek_oneri": "ASKIDA değil, öneri"}, "durum", True),
              ({"tarih": "x", "kanit": "y"}, None, None), ({"durumlar": "ASKIDA"}, None, None)]
    sasan = ([("izinli", x) for x in izinli_ if not durum_izinli(x)] + [("izinsiz", x) for x in izinsiz_ if durum_izinli(x)]
             + [("kayıt", d_) for d_, a_, b_ in kayit_ if son_durum(d_)[0] != a_ or (b_ is not None and durum_izinli(son_durum(d_)[1]) != b_)])
    kalan += bool(sasan)
    print("  YEŞİL   %-44s %s · izinli %d · izinsiz %d · kayıt %d · şaşan %d%s"
          % ("durum külliyatı (son durum alanı + İZİN VAR)", "KALDI" if sasan else "GEÇTİ", len(izinli_), len(izinsiz_), len(kayit_),
             len(sasan), (" · " + repr(sasan[:3])) if sasan else ""))
    toplam = len(kirmizi) + (len(adli_kirmizi) if e_md.is_file() else 0)
    print("kur_vaka sınama: kırmızı %d örnek · yeşil %d · kalan %d" % (toplam, n_yesil, kalan))
    if kalan:
        raise SystemExit(1)


if __name__ == "__main__":
    if "--dizin-sina" in sys.argv:
        sys.exit(dizin_sina())
    if "--dizin" in sys.argv:
        try:
            dizin_uret()
        except VakaDurdu as e:
            print(e, file=sys.stderr)
            sys.exit(2)
        sys.exit(0)
    if "--sina" in sys.argv:
        sina()
    else:
        arg = [a for a in sys.argv[1:] if not a.startswith("-")]
        calistir(istek=arg[0] if arg else None)
