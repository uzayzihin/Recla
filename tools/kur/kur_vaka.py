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
import os, sys, re, json, html, shutil, pathlib, tempfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kur_ortak import (KAYIT_BASLIK, kayit_yolu, meta, kafa, KIM, HAREKET, k, ust, giris, JS_ISARET, ld, KURUM, Metin, DEPO, _AY,
                       _OLCUM_KOK, css_kapisi, hareket_kapisi, cip_kapisi, kimlik_sozlugu, kunye, kunye_kapisi, terim_kapisi,
                       LEJANT_TR, IZ_NASIL_TR)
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
    rozet = "anonim sürüm, ad ve alan adı maskeli" if not adli else "adlı sürüm, müşterinin onayıyla"
    iso = tarih_iso(v["tarih"])
    zaman = ('<time datetime="%s">Ölçüm tarihi: %s</time>' % (iso, esc(v["tarih"])) if iso
             else "<span>Ölçüm tarihi: %s</span>" % esc(v["tarih"]))
    m = Metin()
    # Sayfa yalnız Türkçe: meta()'daki "og:locale:alternate en_US" bu sayfa için doğru değil, düşürülür.
    bas = meta(url, "index,follow", attr(title), attr(desc), attr(ogt)).replace(
        '<meta property="og:locale:alternate" content="en_US">', "")
    doc = (bas + kafa(attr(title), attr(desc), VAKA_CSS) + ld(sayfa=sayfa_d, ekstra=[iz_d])
      + "</head><body>" + JS_ISARET + '<main class="sayfa">' + ust(m)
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
      + "</main>"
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
    if "--sina" in sys.argv:
        sina()
    else:
        arg = [a for a in sys.argv[1:] if not a.startswith("-")]
        calistir(istek=arg[0] if arg else None)
