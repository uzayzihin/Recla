#!/usr/bin/env python3
"""kur_insider.py · recla.app/insider-test ÜRETİCİSİ (tek kaynak: tools/kur/insider/*.json)

    python3 tools/kur/kur_insider.py              # sayfa + uç tablosu + n8n akışı basılır
    python3 tools/kur/kur_insider.py --kontrol    # diskteki çıktılar kaynakla aynı mı + paylaşım görseli + tarayıcı kapısı
    python3 tools/kur/kur_insider.py --sina       # ağsız sınama: uç + n8n kod düğümleri (node)
    python3 tools/kur/kur_insider.py --tarayici   # sayfanın akış/geometri kapısı (Playwright, yerel sunucu) + kırmızı örnek
    python3 tools/kur/kur_insider.py --og         # paylaşım görseli insider-test-og.png (1200×630, Playwright)
    python3 tools/kur/kur_insider.py --baglanti <test> <k>...   # gönderilecek bağlantılar, sıra dönüşümlü

Ne basar (hiçbiri ELLE DÜZENLENMEZ):
  insider-test.html                  iki seçenekli çevrimiçi insider incelemesi (noindex)
  api/insider.js  → TESTLER bloğu    yayındaki testler ve seçenek kimlikleri (uç yalnız bunları kabul eder)
  n8n-workflows/insider-test.json    webhook → kapı → events (insider.yanit / insider.kazma) → hello@ bildirimi → yanıt
  insider-test-og.png (--og)         bağlantı önizlemesi; testin kartlarını TAŞIMAZ (önizleme yanlılık yaratmasın)

Yeni test = yeni JSON (tools/kur/insider/<slug>.json) + bu komut. Sayfa ?t=<slug> ile seçer; varsayılan en
son yayınlanan, sınama olmayan, hazır test. ?k=<kısa etiket> kime gönderildiğini, ?s=<sıra> kartların yerini
söyler (ikisi de sayfada basılmaz, adres çubuğundan silinir). Yeni tur = aynı JSON'da surum+1: aynı adreste
açılır, önceki turu bitiren sekme de yeni turu görür.

Yöntem derslerden gelir, burada değiştirilmez (her kararın kimliği PR gövdesinde):
  fKqscbp8 yan yana, önce kendi zayıflığını söyle · uXtGZH00 soru birebir · UavVPv1V taraflı kişi de zorunlu
  seçime · nSXpxs1a birebir kelime · s6p0VpDB seçimi neyin belirlediği · QEE5jQzt "neden?" sonra "başka?"
  · dkgzCY1z sahne, davranış, 2-3 tur · rJ8kjd5C tek eylem · SJ9l98kf izli satır.
Sayfa tasarımı landing'in çerçevesinden OKUNUR (tools/kur/ortak.css): renk, yazı, işaret aynı; bu dosya
ortak.css'i DEĞİŞTİRMEZ, yalnız gereken kuralları seçip basar. kur_ortak.py İÇE AKTARILMAZ: onun olcum()
kapısı başka oturumların sayımına bağlı, bu sayfa o sayılardan hiçbirini basmıyor.

Kapılar (biri geçmezse hiçbir şey YAZILMAZ): em dash 0 · görünen metinde "ders"/"lesson" 0 · kaynağın özel
adları 0 · "biz" dili 0 · gayriresmî hitap ("sen") 0 · fiyat 0 · kişi adı 0 · her kimlik Bilinc/kartlar'da ·
her alıntı kartında · tek h1 · noindex · CSS'te '#' satırı 0 · '@@' 0 · test şeması · kaynak_json verilen
testte kartlar karar dosyasıyla birebir · resmî soru karar dosyasındaki biçim.
"""
import binascii
import hashlib
import html as _html
import json
import os
import pathlib
import re
import struct
import subprocess
import sys
import tempfile
import unicodedata

BASE = pathlib.Path(__file__).resolve().parent               # tools/kur
DEPO = BASE.parent.parent                                     # depo kökü
TEST_DIZIN = BASE / "insider"
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home() / "Documents" / "$"))
KARTLAR = OLCUM_KOK / "Bilinc" / "kartlar"

SAYFA = DEPO / "insider-test.html"
UC = DEPO / "api" / "insider.js"
AKIS = DEPO / "n8n-workflows" / "insider-test.json"
OG = DEPO / "insider-test-og.png"
OG_URL = "https://recla.app/insider-test-og.png"
SAYFA_URL = "https://recla.app/insider-test"

WEBHOOK_YOLU = "insider-test"
AKIS_ADI = "Recla - Insider Testi (recla.app/insider-test → events insider.yanit + bildirim)"
BILDIRIM_ADRESI = "hello@recla.app"
GUNLUK_TAVAN = 500          # [TÜRETİLDİ] üretici kararı: e-posta kotasını selden korur; ders sayı vermiyor
BILDIRIM_ZAMAN_ASIMI_MS = 4000   # uç n8n'i 9000 ms'de keser; akış her durumda bundan önce yanıt vermeli
UC_ZAMAN_ASIMI_MS = 9000
SORU_TR = "Şu an birini seçmek zorunda olsan hangisini seçerdin?"          # uXtGZH00, birebir (kayıt ve kapı)
SORU_EN = "If you had to choose one right now, which would you pick?"       # uXtGZH00, birebir
# MEKANIZMA-ADI §4.2 madde 3 · §6.4: "Resmî hitapta: '...olsanız hangisini seçerdiniz?' Soru aynı, yalnız
# hitap değişiyor." Sayfa bunu basar: alıcılar kurum yöneticisi, kartların kendisi de "siz" diye konuşuyor.
SORU_RESMI_TR = "Şu an birini seçmek zorunda olsanız hangisini seçerdiniz?"
# Gerçek tur numarası (surum değil): iz metninde {tur_tr} / {tur_en} buradan basılır (öz-denetim 9. tur D9-4:
# "Bu ilk tur." cümlesi hiçbir veriye bağlı değildi; yeni tur basılınca yanlış kalırdı).
TUR_TR = {1: "ilk", 2: "ikinci", 3: "üçüncü", 4: "dördüncü", 5: "beşinci"}
TUR_EN = {1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth"}
ROLLER = [("isletme", "İşletme sahibiyim", "I own a business"),
          ("kurum", "Kurum yöneticisiyim", "I run an institution"),
          ("diger", "Diğer", "Other")]

ISARET = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'   # kart sırtı + og görseli (oyunun kendi süsü)
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kur_logo import IKON_BAG as _IKON_BAG, LOGO_URL as _LOGO_URL, ortak_isaret as _ortak_isaret
_LOGO_ISARET = _ortak_isaret()   # başlık: ana logo (S11), kur_ortak.ISARET ile birebir


class KapiDurdu(SystemExit):
    """Bir kapı geçmedi. Hiçbir dosya yazılmaz."""


# ── testler ──────────────────────────────────────────────────────────────────
def testleri_oku():
    if not TEST_DIZIN.is_dir():
        raise KapiDurdu("test dizini yok: %s" % TEST_DIZIN)
    testler = []
    for p in sorted(TEST_DIZIN.glob("*.json")):
        t = json.loads(p.read_text(encoding="utf-8"))
        sema_kapisi(t, p.name)
        kaynak_kapisi(t, p.name)
        testler.append(t)
    if not testler:
        raise KapiDurdu("tools/kur/insider/ içinde test yok")
    sluglar = [t["slug"] for t in testler]
    if len(set(sluglar)) != len(sluglar):
        raise KapiDurdu("aynı slug iki kez: %s" % sluglar)
    return testler


def _satirlar(v):
    return isinstance(v, list) and bool(v) and all(isinstance(x, str) and x.strip() for x in v)


def sema_kapisi(t, ad):
    def dur(neden):
        raise KapiDurdu("%s: %s" % (ad, neden))
    for alan in ("slug", "surum", "yayin", "baslik_tr", "baslik_en", "dersler"):
        if alan not in t:
            dur("'%s' alanı yok" % alan)
    if not re.match(r"^[a-z0-9][a-z0-9-]{1,39}$", t["slug"]):
        dur("slug biçimi")
    if t["slug"] + ".json" != ad:
        dur("dosya adı slug ile aynı olmalı")
    if not isinstance(t["surum"], int) or t["surum"] < 1:
        dur("surum pozitif tam sayı olmalı")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", t["yayin"]):
        dur("yayin YYYY-AA-GG olmalı")
    for d in t["dersler"]:
        for alan in ("kimlik", "tr", "en", "soz"):
            if not d.get(alan):
                dur("dersler: '%s' boş (%s)" % (alan, d.get("kimlik")))
    for d in t.get("turetilen", []):
        for alan in ("tr", "en", "kaynak"):
            if not d.get(alan):
                dur("turetilen: '%s' boş" % alan)
    if "tur" in t and t["tur"] not in TUR_TR:
        dur("tur 1-5 arası tam sayı olmalı")
    metinler = json.dumps([t.get("dersler"), t.get("turetilen")], ensure_ascii=False)
    if ("{tur_tr}" in metinler or "{tur_en}" in metinler) and "tur" not in t:
        dur("iz metni {tur_tr}/{tur_en} kullanıyor ama 'tur' alanı yok")
    # Recla/CLAUDE.md §1-2: Türkçe eşleşme katlanmış metinde, sözcük sınırı yok.
    if any(x in katla(metinler) for x in ("ilk tur", "ikinci tur", "ucuncu tur", "first round", "second round", "third round")):
        dur("iz metninde tur numarası elle yazılmış: {tur_tr} / {tur_en} kullan (öz-denetim 9. tur D9-4)")
    if t.get("hazirlaniyor"):
        # Hazırlanan test sahte seçenek YAYINLAMAZ.
        if t.get("secenekler"):
            dur("hazirlaniyor=true iken secenekler boş olmalı (sahte seçenek yayınlanmaz)")
        return
    for alan in ("giris_tr", "giris_en", "soru_tr", "soru_en", "soru_resmi_tr", "secenekler"):
        if not t.get(alan):
            dur("'%s' alanı boş" % alan)
    for alan in ("sahne", "fark"):
        if bool(t.get(alan + "_tr")) != bool(t.get(alan + "_en")):
            dur("'%s_tr' ve '%s_en' birlikte verilir" % (alan, alan))
    s = t["secenekler"]
    if len(s) != 2:
        dur("iki kart yan yana: seçenek sayısı 2 olmalı (fKqscbp8 · fiş)")
    idler = [x.get("id") for x in s]
    if len(set(idler)) != len(idler) or not all(re.match(r"^[A-Z]$", str(i)) for i in idler):
        dur("seçenek kimlikleri tek büyük harf ve tekil olmalı")
    for x in s:
        for alan in ("ad_tr", "ad_en"):
            if not x.get(alan):
                dur("seçenek %s: '%s' boş" % (x.get("id"), alan))
        for alan in ("metin_tr", "metin_en"):
            if not _satirlar(x.get(alan)):
                dur("seçenek %s: '%s' boş olmayan satır listesi olmalı" % (x["id"], alan))
        for alan in ("alt_tr", "alt_en"):
            if alan in x and not _satirlar(x[alan]):
                dur("seçenek %s: '%s' satır listesi olmalı" % (x["id"], alan))
        if x.get("cip_tr"):
            # Kart "dokununca talimatın kendisi açılır" diyorsa açılacak metin ŞART (MEKANIZMA-ADI §6.4).
            for alan in ("cip_en", "kimlik", "acilan_talimat_tr", "acilan_talimat_en"):
                if not x.get(alan):
                    dur("seçenek %s: çipli kartta '%s' boş" % (x["id"], alan))
            for alan in ("cip_tr", "cip_en"):
                if not x[alan].endswith(" · " + x["kimlik"]):
                    dur("seçenek %s: '%s' ' · <kimlik>' ile bitmeli" % (x["id"], alan))
        elif any(x.get(a) for a in ("cip_en", "acilan_talimat_tr", "acilan_talimat_en")):
            dur("seçenek %s: açılır metin çipsiz olamaz" % x["id"])
    # Sayfa Türkçede resmî konuşur: açılan talimatın resmî biçimi şart (öz-denetim 8. tur D8-1: karar dosyasındaki
    # talimat "küçült · çalışma · aç" diyordu). secenekler karar dosyasıyla birebir kalır, sayfa resmî biçimi basar.
    resmi = t.get("acilan_talimat_resmi_tr") or {}
    for x in s:
        if x.get("cip_tr") and not resmi.get(x["id"]):
            dur("seçenek %s: çipli kartta 'acilan_talimat_resmi_tr' boş (sayfa resmî konuşur)" % x["id"])
    # Uç ve n8n tek soruyu birebir kullanır (uXtGZH00): testte değiştirilemez.
    if t["soru_tr"] != SORU_TR:
        dur("soru_tr birebir olmalı (uXtGZH00)")
    if t["soru_en"] != SORU_EN:
        dur("soru_en birebir olmalı (uXtGZH00)")
    if t["soru_resmi_tr"] != SORU_RESMI_TR:
        dur("soru_resmi_tr karar dosyasındaki resmî biçim olmalı (MEKANIZMA-ADI §4.2 madde 3)")


def resmilestir(metin, ciftler):
    for eski, yeni in ciftler:
        metin = metin.replace(eski, yeni)
    return metin


def kaynak_kapisi(t, ad):
    """kaynak_json verilmişse kartlar ve soru karar dosyasıyla BİREBİR olmalı (elle kopyada kayma yok).
    Resmî biçimler (giriş, açılan talimat) kaynaktan YALNIZ hitap_resmi listesindeki farkla ayrılabilir
    (öz-denetim 9. tur D9-6: giriş kapsız sapabiliyordu, resmî talimatın anlamı sınanmıyordu)."""
    ciftler = t.get("hitap_resmi") or []
    if t.get("giris_kaynak_tr"):
        md = OLCUM_KOK / (t.get("kaynak_md") or "")
        if not t.get("kaynak_md") or not md.is_file():
            raise KapiDurdu("%s: giris_kaynak_tr verildi ama kaynak_md okunamadı: %s" % (ad, md))
        if t["giris_kaynak_tr"] not in md.read_text(encoding="utf-8"):
            raise KapiDurdu("%s: giris_kaynak_tr karar dosyasında birebir geçmiyor (%s)" % (ad, t["kaynak_md"]))
        if resmilestir(t["giris_kaynak_tr"], ciftler) != t.get("giris_tr"):
            raise KapiDurdu("%s: giris_tr kaynaktan hitap dışında da ayrılıyor" % ad)
    resmi = t.get("acilan_talimat_resmi_tr") or {}
    for x in t.get("secenekler") or []:
        if x.get("cip_tr") and resmi.get(x["id"]) and resmilestir(x["acilan_talimat_tr"], ciftler) != resmi[x["id"]]:
            raise KapiDurdu("%s: seçenek %s resmî talimatı kaynaktan hitap dışında da ayrılıyor" % (ad, x["id"]))
    yol = t.get("kaynak_json")
    if not yol:
        return
    p = OLCUM_KOK / yol
    if not p.is_file():
        raise KapiDurdu("%s: kaynak_json okunamadı: %s (RECLA_OLCUM_KOK)" % (ad, p))
    k = json.loads(p.read_text(encoding="utf-8"))
    for alan in ("slug", "secenekler", "soru_tr", "soru_en"):
        if k.get(alan) != t.get(alan):
            raise KapiDurdu("%s: '%s' karar dosyasıyla aynı değil (%s)" % (ad, alan, yol))


def kaynak_kirmizi(testler):
    """Şema ve kaynak kapısının kırmızı örnekleri (öz-denetim 9. tur D9-4 · D9-6): her bozulma kapıyı DURDURMALI."""
    import copy
    mek = [t for t in testler if t["slug"] == "mekanizma-adi"]
    if not mek:
        return []
    t0 = mek[0]
    def ciz(f):
        x = copy.deepcopy(t0); f(x); return x
    tur_satiri = next(i for i, d in enumerate(t0["dersler"]) if "{tur_tr}" in d["tr"])
    ornekler = [
        ("giriş kaynaktan içerikçe sapıyor", ciz(lambda x: x.__setitem__("giris_tr", x["giris_tr"].replace("pürüz", "kusur")))),
        ("giriş kaynağı karar dosyasında yok", ciz(lambda x: x.__setitem__("giris_kaynak_tr", x["giris_kaynak_tr"] + " Ek."))),
        ("resmî talimatın anlamı sapıyor", ciz(lambda x: x["acilan_talimat_resmi_tr"].__setitem__("A", x["acilan_talimat_resmi_tr"]["A"].replace("adım adım", "hızla")))),
        ("tur numarası elle yazılmış", ciz(lambda x: x["dersler"][tur_satiri].__setitem__("tr", "Bu ilk tur."))),
        ("resmî talimat yok", ciz(lambda x: x.pop("acilan_talimat_resmi_tr"))),
    ]
    sonuc = []
    for ad, x in ornekler:
        try:
            sema_kapisi(x, "mekanizma-adi.json"); kaynak_kapisi(x, "mekanizma-adi.json"); sonuc.append((ad, False))
        except SystemExit:
            sonuc.append((ad, True))
    return sonuc


def varsayilan(testler):
    """Varsayılan = en son yayınlanan, sınama olmayan, hazır test. Yoksa en son hazırlanan."""
    hazir = [t for t in testler if not t.get("sinama") and not t.get("hazirlaniyor")]
    aday = hazir or [t for t in testler if not t.get("sinama")]
    if not aday:
        raise KapiDurdu("sınama dışında test yok; varsayılan seçilemedi")
    return sorted(aday, key=lambda t: (t["yayin"], t["slug"]))[-1]["slug"]


SAYFA_ALANLARI = ("id", "metin_tr", "metin_en", "cip_tr", "cip_en", "kimlik", "alt_tr", "alt_en",
                  "acilan_talimat_tr", "acilan_talimat_en")


def sayfa_verisi(t):
    """Sayfaya gömülen kısım. İç notlar (aciklama, kaynak, baslik) ve seçeneğin iç adı/ailesi BASILMAZ.
    Türkçe soru resmî biçimdir (SORU_RESMI_TR); gayriresmî biçim yalnız kapıda ve karar dosyasında durur."""
    v = {"slug": t["slug"], "surum": t["surum"], "sinama": bool(t.get("sinama")),
         "hazirlaniyor": bool(t.get("hazirlaniyor"))}
    if not t.get("hazirlaniyor"):
        v.update({"giris_tr": t["giris_tr"], "giris_en": t["giris_en"],
                  "soru_tr": t["soru_resmi_tr"], "soru_en": t["soru_en"],
                  "secenekler": [dict({k: x[k] for k in SAYFA_ALANLARI if x.get(k)},
                                      **({"acilan_talimat_tr": t["acilan_talimat_resmi_tr"][x["id"]]} if x.get("cip_tr") else {}))
                                 for x in t["secenekler"]]})
        for alan in ("sahne", "fark"):
            if t.get(alan + "_tr"):
                v[alan + "_tr"] = t[alan + "_tr"]
                v[alan + "_en"] = t[alan + "_en"]
    tur = t.get("tur")
    def b(x, dil):
        return x.replace("{tur_tr}", TUR_TR.get(tur, "")).replace("{tur_en}", TUR_EN.get(tur, "")) if tur else x
    v["iz"] = [{"kimlik": d["kimlik"], "tr": b(d["tr"], "tr"), "en": b(d["en"], "en"), "soz": d["soz"]} for d in t["dersler"]]
    v["turetilen"] = [{"tr": b(d["tr"], "tr"), "en": b(d["en"], "en")} for d in t.get("turetilen", [])]
    return v


def uc_tablosu(testler):
    """api/insider.js TESTLER bloğu: yalnız yanıt kabul eden (hazır) testler."""
    tablo = {}
    for t in testler:
        if t.get("hazirlaniyor"):
            continue
        tablo[t["slug"]] = {"surum": t["surum"], "sinama": bool(t.get("sinama")),
                            "secenekler": {x["id"]: x["ad_tr"] for x in t["secenekler"]}}
    return json.dumps(tablo, ensure_ascii=False, separators=(",", ":"))


# ── ortak.css'ten landing çerçevesi (OKUNUR, değiştirilmez) ─────────────────────
GEREKEN = ["*", "body", ".sayfa", "a", "h1,h2,h3", "h1", "h2", "p", ".ust", ".ust svg", ".ust .marka",
           ".ust .alt", ".gozetim", ".gorunen", ".k", ".pill", ".pill:focus-visible",
           ".rozetli", ".dil", ".dil:hover,.dil:focus-within", ".dil button",
           '.dil button[aria-pressed="true"]', ".dil button:focus-visible"]


def css_bloklari(css):
    """Üst düzey kural blokları: [(seçici, tam_metin)]. Yorumlar atılır."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    bloklar, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        secici = css[i:j].strip()
        derinlik, k = 1, j + 1
        while k < n and derinlik:
            if css[k] == "{":
                derinlik += 1
            elif css[k] == "}":
                derinlik -= 1
            k += 1
        bloklar.append((re.sub(r"\s+", " ", secici), css[i:k].strip()))
        i = k
    return bloklar


def cerceve_css():
    kaynak = (BASE / "ortak.css").read_text(encoding="utf-8")
    secilen, bulunan = [], set()
    for secici, metin in css_bloklari(kaynak):
        kok = secici.startswith(":root") or (secici.startswith("@media (prefers-color-scheme: dark)") and ":root" in metin)
        if kok or secici in GEREKEN:
            secilen.append(metin)
            bulunan.add(secici)
    eksik = [s for s in GEREKEN if s not in bulunan]
    if eksik:
        raise KapiDurdu("ortak.css beklenen kuralları taşımıyor (çerçeve değişmiş olabilir): %s" % eksik)
    if not any(s.startswith(":root") for s in bulunan):
        raise KapiDurdu("ortak.css :root renk değişkenleri bulunamadı")
    return "\n".join(secilen)


def kok_acik_css():
    """Paylaşım görseli için yalnız açık temanın :root değişkenleri (ortak.css'ten okunur)."""
    for secici, metin in css_bloklari((BASE / "ortak.css").read_text(encoding="utf-8")):
        if secici == ":root":
            return metin
    raise KapiDurdu("ortak.css :root bulunamadı")


SAYFA_CSS = r"""
/* insider-test · sayfaya özel. Renk ve yazı ortak.css değişkenlerinden; yeni renk 0. */
.sayfa.insider{max-width:880px;padding-block:28px 64px}
.giris,.rol,.kazma,.son,.bos{max-width:640px}
.giris h1{margin:0 0 12px}
.giris .rozetli{margin-bottom:12px}
.sahne-metni{margin-top:14px;font-size:17px;line-height:1.55;color:var(--soluk)}
.yonerge{font-size:15px;font-weight:600;color:var(--soluk);margin:0 0 10px}
.rol{margin-top:26px}
.rol-secenek{display:flex;flex-wrap:wrap;gap:8px}
.secme{font:600 15px/1.2 var(--sans);color:var(--murekkep);background:var(--kart);border:1px solid var(--cizgi);border-radius:99px;padding:12px 18px;min-height:48px;cursor:pointer;box-shadow:var(--golge)}
.secme:hover{border-color:var(--murekkep)}
.secme:focus-visible,.cip:focus-visible,.k-dugme:focus-visible,.kazma textarea:focus-visible,.son a:focus-visible,.imza a:focus-visible,.kvkk a:focus-visible,.talimat .pill:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.secme[aria-pressed="true"]{background:var(--pill);color:var(--pill-yazi);border-color:var(--pill);opacity:1}
.secme:disabled{cursor:default}
.rol.secildi .secme[aria-pressed="false"]{display:none}
.sahne{margin-top:26px}
.sahne h2{margin:0 0 6px;max-width:640px}
.fark{margin:0;max-width:640px;font-size:15px;line-height:1.5;color:var(--soluk)}
.ikili{display:grid;gap:14px;margin-top:16px}
@media (min-width:700px){.ikili{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
.kartcik{perspective:1400px;min-width:0}
.kartcik .ic{display:grid;height:100%;transform-style:preserve-3d;transition:transform .72s cubic-bezier(.32,.72,.33,1)}
.kartcik[data-yuva="1"] .ic{transition-delay:.12s}
.kartcik .yuz{grid-area:1/1;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:22px;background:var(--kart);box-shadow:var(--golge);padding:22px;min-width:0}
.kartcik .on{transform:rotateY(180deg);display:flex;flex-direction:column;gap:14px}
.kartcik.acik .ic{transform:rotateY(180deg)}
.kartcik .arka{display:grid;place-items:center;min-height:230px;border:1px solid var(--cizgi);background-color:var(--kart);background-image:repeating-linear-gradient(135deg,var(--cip) 0 1px,transparent 1px 14px)}
.kartcik .arka svg{width:34px;height:48px;opacity:.9}
@media (prefers-reduced-motion:reduce){.kartcik .ic,.kartcik[data-yuva="1"] .ic{transition:none}}
.on .govde{font-family:var(--serif);font-size:clamp(19px,4.8vw,21px);line-height:1.42;font-weight:600;letter-spacing:-.01em}
.on .cip{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:100%;padding:8px 14px;border-radius:12px;border:1px solid var(--cizgi);background:var(--cip);color:var(--murekkep);font:600 15px/1.2 var(--sans);cursor:pointer;text-align:left}
.on .cip code{font-family:var(--mono);font-size:12px;font-weight:500;color:var(--soluk)}
.on .cip .ayrac{color:var(--soluk);font-weight:400}
.on .alt{font-size:15px;line-height:1.5;color:var(--soluk)}
.on .sec{margin-top:auto;width:100%}
.on .sec[aria-busy="true"]{cursor:progress;opacity:.8}
.on .isaret{display:none;align-self:flex-start;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--vurgu-metin);background:var(--vurgu-acik);border-radius:6px;padding:3px 8px}
.kartcik.secildi .on{box-shadow:0 0 0 2px var(--vurgu),var(--golge-buyuk)}
.kartcik.secildi .on .isaret{display:inline-block}
/* Seçilmeyen kart geri çekilir ama metin karşıtlığı düşmez (axe color-contrast, 23 Eyl 03:5x ölçüldü): saydamlık yok. */
.kartcik.secilmedi .on{box-shadow:none;background:transparent;outline:1px solid var(--cizgi);outline-offset:-1px}
/* Talimat bir diyalogda açılır: arka plan iki kart için AYNI ölçüde kararır ve seçilemez; kapanınca sayfa
   yerinden oynamaz (2. tur: şerit alttaki kartı öne çıkarıyor, kapat düğmesi dil anahtarının altına giriyordu). */
/* Kutunun kendisi diyalog: gölge diyaloğun taşma kırpmasına takılmaz (iç kutuya verilince köşelerde kesik görünüyordu). */
.talimat{border:1px solid var(--cizgi);padding:0;margin:auto;background:var(--kart);color:var(--murekkep);border-radius:22px;box-shadow:var(--golge-buyuk);width:calc(100% - 32px);max-width:520px}
.talimat::backdrop{background:rgba(20,19,17,.55)}
.talimat-kutu{display:grid;gap:10px;padding:20px 20px 16px}
.talimat .gozetim{margin:0}
.talimat .gozetim code{font-family:var(--mono);letter-spacing:0;text-transform:none}
.talimat [data-talimat-metin]{margin:0;font-size:16px;line-height:1.55}
.talimat .pill{justify-self:end;padding:12px 22px}
.durum{min-height:1.5em;font-size:15.5px;font-weight:600;color:var(--vurgu-metin)}
.sahne .durum{margin-top:12px}
.kvkk{font-size:13.5px;line-height:1.5;color:var(--soluk);max-width:640px}
.bal{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.kazma{margin-top:30px;display:grid;gap:8px;outline:none}
.kazma .onay{margin:0;font-size:15px;font-weight:600;color:var(--iyi)}
.kazma label{font-family:var(--serif);font-size:clamp(22px,5vw,27px);line-height:1.25;font-weight:700;letter-spacing:-.02em;color:var(--murekkep)}
.kazma textarea{width:100%;font:16px/1.5 var(--sans);padding:14px 16px;border-radius:16px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);resize:vertical;min-height:88px}
.kazma textarea::placeholder{color:var(--soluk);opacity:1}
.kazma .ipucu{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;font-size:14px;color:var(--soluk)}
.kazma .ipucu span:last-child{margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}
.kazma .pill{margin-top:6px;width:100%}
.kazma .pill[aria-busy="true"]{cursor:progress;opacity:.8}
.son{margin-top:30px;outline:none}
.son h2{margin-bottom:8px}
.iz{margin-top:18px;background:var(--kart);border-radius:22px;padding:18px 18px 8px;box-shadow:var(--golge)}
.iz .gozetim{margin-bottom:4px}
.iz .ipucu-iz{font-size:14px;color:var(--soluk);margin-bottom:6px}
.iz ul{list-style:none;margin:0;padding:0}
.iz li{display:grid;gap:2px;padding:12px 0;border-top:1px solid var(--cizgi);font-size:15.5px;line-height:1.5}
.iz li:first-child{border-top:0}
.k-dugme{justify-self:start;display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0;margin:0;border:0;background:transparent;color:inherit;cursor:pointer}
.k-dugme .k{cursor:pointer;font-size:12px;padding:3px 8px}
.k-dugme[aria-expanded="true"] .k{color:var(--murekkep);background:var(--cip2)}
.iz .soz{font-family:var(--serif);font-style:italic;font-size:16px;line-height:1.45;border-left:3px solid var(--vurgu);padding:2px 0 2px 12px;margin-bottom:6px}
.iz li .rozetli{justify-self:start;margin-top:4px}
.son .kayit{margin-top:14px;font-size:15px;color:var(--soluk);display:flex;flex-wrap:wrap;align-items:center;column-gap:14px}
.bos{margin-top:26px}
.bos p{margin-top:8px}
.imza{margin-top:48px;padding-top:6px;border-top:1px solid var(--cizgi);font-size:14px;color:var(--soluk)}
.imza a,.son a{color:var(--murekkep);display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
.kvkk a{color:var(--murekkep);display:inline-block;padding:12px 4px;margin:-12px 0}
.sahne,.kazma,.son{scroll-margin-top:72px}
/* Dil anahtarı landing'deki yerinde (sağ üst) açılır; içerik sütunu (880) ile anahtarın yan yana sığmadığı genişlikte
   sayfayla birlikte kayar. Sabit kalınca elle kaydırmada soru başlığını ve kart satırlarını örtüyordu (öz-denetim 8. tur
   D8-2, 375'te iki ekranda ölçüldü). 1120 px ve üstünde landing'deki gibi sabit. */
@media (max-width:1119px){.dil{position:absolute}}
@media (prefers-reduced-motion:no-preference){
  .belir{animation:belir .5s cubic-bezier(.32,.72,.33,1) both}
  @keyframes belir{from{opacity:.001;transform:translateY(8px)}to{opacity:1;transform:none}}
}
"""


# ── görünen metin (TR/EN) · Türkçe hitap RESMÎ ("siz"), kartlarla aynı ───────────
M = {
    "title": ("İki kart, bir seçim · Recla", "Two cards, one pick · Recla"),
    "h1": ("İki kart, bir seçim.", "Two cards, one pick."),
    "sinama": ("Sınama · kurgusal kartlar", "Test run · fictional cards"),
    "rol_baslik": ("Önce tek dokunuş: hangisisiniz?", "One tap first: which one are you?"),
    "kart": ("Kart", "Card"),
    "sec": ("Bunu seçerdim", "I'd pick this"),
    "sec_tekrar": ("Tekrar deneyin", "Try again"),
    "isaret": ("Seçiminiz", "Your pick"),
    "arka": ("Kapalı kart", "Face-down card"),
    "yer_sol": ("soldaki kart", "left card"),
    "yer_sag": ("sağdaki kart", "right card"),
    "yer_ust": ("üstteki kart", "top card"),
    "yer_alt": ("alttaki kart", "bottom card"),
    "kapat": ("Tamam", "OK"),
    "kaydediliyor": ("Kaydediliyor…", "Saving…"),
    "secim_kaydedildi": ("Seçiminiz kaydedildi.", "Your pick is saved."),
    "neden": ("Neden bunu seçtiniz?", "Why did you pick this one?"),
    "neden_ph": ("Seçiminizi ne belirledi? Tek cümle yeter.", "What tipped it? One sentence is enough."),
    "baska_onay": ("Kaydedildi, teşekkürler.", "Saved, thank you."),
    "baska": ("Başka?", "Anything else?"),
    "baska_ph": ("Aklınızdan geçen başka bir şey varsa yazın.", "Anything else on your mind? Write it here."),
    "ipucu": ("İsteğe bağlı. Adınızı ya da işletmenizin adını yazmayın.",
              "Optional. Don't write your name or your business's name."),
    "devam": ("Devam", "Continue"),
    "hata": ("Kaydedilemedi, tekrar deneyin.", "Couldn't save it. Please try again."),
    "hata_hiz": ("Kaydedilemedi: kısa sürede çok deneme oldu. Birkaç dakika sonra tekrar deneyin.",
                 "Couldn't save it: too many tries in a short time. Try again in a few minutes."),
    "hata_tavan": ("Kaydedilemedi: bugünkü kayıt sınırı doldu. Yarın tekrar deneyin ya da bağlantıyı gönderene yazın.",
                   "Couldn't save it: today's record limit is reached. Try again tomorrow or write to whoever sent you the link."),
    "kvkk": ("“Bunu seçerdim”e ilk dokunuşunuz seçiminiz sayılır ve o an kaydedilir: rolünüz, seçiminiz, hangi karttaki kimliğe dokunduğunuz, seçime kadar geçen süre, kartların sırası ve bu sıranın bağlantıdan gelip gelmediği, ekran düzeni, sayfa dili, bağlantı etiketi, rastgele bir yanıt numarası, test ve saat. Sonraki iki soruya bir şey yazarsanız, düğmeye basınca aynı numarayla eklenir. Ad, telefon, e-posta ve IP adresi kayda girmez.",
             "Your first tap on “I'd pick this” counts as your pick and is saved at once: your role, your pick, which card's ID you tapped, the time to your pick, the card order and whether it came from your link, the screen layout, the page language, the link tag, a random answer number, the test and the time. If you write something in the next two questions, it is added with the same number when you press the button. No name, phone, email or IP address goes into the record."),
    "gizlilik": ("Gizlilik", "Privacy"),
    "son_baslik": ("Seçiminiz kaydedildi. Teşekkürler.", "Your pick is saved. Thank you."),
    "iz_baslik": ("Bu test hangi talimatlarla kuruldu", "The rules this test was built on"),
    "iz_ipucu": ("Kimliğe dokununca talimatın kendi cümlesi açılır.", "Tap an ID to open the rule's own sentence."),
    "turetildi": ("türetildi", "derived"),
    "kayit": ("Bu testi ve kayıt hattını Recla'nın robotları kurdu:", "Recla's robots built this test and its record line:"),
    "robotlar": ("Robotlar", "Robots"),
    "anasayfa": ("Ana sayfa", "Home"),
    "hazir_baslik": ("Bu test hazırlanıyor.", "This test is being prepared."),
    "hazir_metin": ("Kartlar hazır olunca aynı adreste açılır.", "The cards will open at this same address when they are ready."),
    "yok_baslik": ("Bu adreste açık bir test yok.", "There is no open test at this address."),
    "yok_metin": ("Bağlantıyı gönderenden yenisini isteyin.", "Ask whoever sent the link for a new one."),
    "js_yok": ("Bu test JavaScript ile çalışır.", "This test needs JavaScript."),
    "desc": ("İki kart, bir seçim: şu an birini seçmek zorunda olsanız hangisini seçerdiniz? Ad, telefon ya da e-posta istenmez.",
             "Two cards, one pick: if you had to choose one right now, which would you pick? No name, phone or email."),
}
for _r, _tr, _en in ROLLER:
    M["rol_" + _r] = (_tr, _en)


def e(s):
    return _html.escape(s, quote=True)


def s(anahtar, etiket="span", ek=""):
    tr = M[anahtar][0]
    return '<%s data-i18n="%s"%s>%s</%s>' % (etiket, anahtar, ek, e(tr), etiket)


def jsonyaz(veri):
    g = json.dumps(veri, ensure_ascii=False, separators=(",", ":"))
    return g.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


SAYFA_JS = r"""(function(){
'use strict';
var TESTLER = JSON.parse(document.getElementById('insider-testler').textContent);
var M = JSON.parse(document.getElementById('insider-metin').textContent);
var VARSAYILAN = document.documentElement.getAttribute('data-varsayilan');
var UC = '/api/insider';
var EN_UZUN_SURE = 86400000;
function $(s, k){ return (k || document).querySelector(s); }
function $$(s, k){ return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
function depo(ad){ try { return window[ad] || null; } catch (_) { return null; } }
var ss = depo('sessionStorage'), ls = depo('localStorage');
function oku(t, a){ try { return t ? t.getItem(a) : null; } catch (_) { return null; } }
function yaz(t, a, d){ try { if (t) t.setItem(a, d); } catch (_) {} }
function el(etiket, sinif, metin){ var x = document.createElement(etiket); if (sinif) x.className = sinif; if (metin !== undefined) x.textContent = metin; return x; }
function liste(v){ return Array.isArray(v) ? v : (v ? [v] : []); }
var azHareket = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function kaydir(x){ try { x.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'start' }); } catch (_) {} }
function odakla(x){ if (!x) return; try { x.focus({ preventScroll: true }); } catch (_) { try { x.focus(); } catch (__) {} } }

var dil = oku(ls, 'rc-dil') === 'en' ? 'en' : 'tr';
function m(a){ var c = M[a]; return c ? c[dil === 'en' ? 1 : 0] : ''; }
function tm(o, a){ var v = o[a + '_' + dil]; return (v === undefined || v === null || v === '') ? o[a + '_tr'] : v; }

// Adres: ?t=<test> hangi test · ?k=<kısa etiket> kime gönderildi · ?s=<sıra> kartların yeri (gönderen kişiler
// arasında dengeler, MEKANIZMA-ADI §4.1 · §4.6). Üçü de sayfada basılmaz ve adres çubuğundan silinir: bağlantı
// başkasına iletilirse etiket onunla gitmesin, adres testin neyi ölçtüğünü söylemesin. Sekme boyunca saklanır.
var q = new URLSearchParams(location.search);
var tHam = (q.get('t') || '').trim().toLowerCase();
var slug = tHam || oku(ss, 'insider-t') || VARSAYILAN || '';
var test = null;
TESTLER.forEach(function(t){ if (t.slug === slug) test = t; });
if (!test && !tHam && VARSAYILAN) { slug = VARSAYILAN; TESTLER.forEach(function(t){ if (t.slug === slug) test = t; }); }
var kHam = (q.get('k') || '').trim().toLowerCase();
var k = /^[a-z0-9][a-z0-9-]{0,23}$/.test(kHam) ? kHam : '';
if (k) yaz(ss, 'insider-k-' + slug, k); else k = oku(ss, 'insider-k-' + slug) || '';
var sHam = (q.get('s') || '').trim().toUpperCase();
if (test) {
  if (tHam) yaz(ss, 'insider-t', slug);
  if ((q.has('t') || q.has('k') || q.has('s')) && window.history && history.replaceState) {
    q.delete('t'); q.delete('k'); q.delete('s'); var qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
}

var durum = { rol: '', sira: '', siraKaynagi: '', secim: '', secimDil: '', duzen: '', tGoster: 0, sure: 0, cip: [], acikCip: '',
  secimKayitli: false, nedenYazildi: false, mesgul: false, no: '' };
var GENIS = window.matchMedia ? matchMedia('(min-width: 700px)') : null;
var dlg = $('#talimat');

function metinleriUygula(){
  document.documentElement.lang = dil;
  $$('[data-i18n]').forEach(function(x){ var c = M[x.getAttribute('data-i18n')]; if (c) x.textContent = c[dil === 'en' ? 1 : 0]; });
  $$('[data-i18n-ph]').forEach(function(x){ var c = M[x.getAttribute('data-i18n-ph')]; if (c) x.setAttribute('placeholder', c[dil === 'en' ? 1 : 0]); });
  $$('[data-i18n-aria]').forEach(function(x){ var c = M[x.getAttribute('data-i18n-aria')]; if (c) x.setAttribute('aria-label', c[dil === 'en' ? 1 : 0]); });
  $$('[data-dil]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-dil') === dil ? 'true' : 'false'); });
  document.title = m('title');
  if (test && !test.hazirlaniyor) {
    $('[data-giris]').textContent = tm(test, 'giris');
    var sh = $('[data-sahne]'), fk = $('[data-fark]');
    sh.textContent = tm(test, 'sahne') || ''; sh.hidden = !sh.textContent || durum.secimKayitli;
    fk.textContent = tm(test, 'fark') || ''; fk.hidden = !fk.textContent;
    $('[data-soru]').textContent = tm(test, 'soru');
    kartlariBas();
    if (durum.acikCip) talimatYaz();
  }
  izBas();
}
$$('[data-dil]').forEach(function(b){
  b.addEventListener('click', function(){ dil = b.getAttribute('data-dil') === 'en' ? 'en' : 'tr'; yaz(ls, 'rc-dil', dil); metinleriUygula(); });
});

// İz: ancak kayıttan SONRA görünür (yöntem seçimden önce anlatılmaz, MEKANIZMA-ADI §4.5)
function izBas(){
  var ul = $('[data-iz]'); if (!ul || !test) return;
  ul.textContent = '';
  (test.iz || []).forEach(function(d, i){
    var li = el('li');
    li.appendChild(el('p', '', dil === 'en' ? d.en : d.tr));
    var b = el('button', 'k-dugme'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    b.appendChild(el('span', 'k', d.kimlik));
    var soz = el('p', 'soz', d.soz); soz.lang = 'en'; soz.hidden = true; soz.id = 'soz-' + i;
    b.setAttribute('aria-controls', soz.id);
    b.addEventListener('click', function(){ var y = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', y ? 'true' : 'false'); soz.hidden = !y; });
    li.appendChild(b); li.appendChild(soz); ul.appendChild(li);
  });
  (test.turetilen || []).forEach(function(d){
    var li = el('li'); li.appendChild(el('p', '', dil === 'en' ? d.en : d.tr));
    li.appendChild(el('span', 'rozetli', m('turetildi'))); ul.appendChild(li);
  });
}

function sonuGoster(){
  if (test && !test.hazirlaniyor) yaz(ss, 'insider-' + test.slug + '-' + test.surum + '-tamam', 'son');
  $$('[data-akis]').forEach(function(x){ x.hidden = true; });
  $$('.kazma').forEach(function(x){ x.hidden = true; });
  var son = $('.son'); son.hidden = false; son.classList.add('belir');
  odakla(son); kaydir(son);
}

// 1 · Test yok ya da hazırlanıyor: sahte seçenek basılmaz
if (!test || test.hazirlaniyor) {
  $$('[data-akis]').forEach(function(x){ x.hidden = true; });
  var bos = $(test ? '[data-bos="hazir"]' : '[data-bos="yok"]'); if (bos) bos.hidden = false;
  metinleriUygula();
  return;
}
if (test.sinama) $('[data-sinama]').hidden = false;
// Anahtarlar sürüme bağlı: yeni tur (surum+1) aynı sekmede de baştan açılır.
var ON = 'insider-' + test.slug + '-' + test.surum;
var TAMAM = ON + '-tamam';

// Yanıt numarası: rastgele, kişiyi tanımlamaz; seçimi "Neden?" ve "Başka?" cevaplarına bağlar, "tekrar dene"de
// çift satırı önler (aynı numara ikinci kez yazılmaz).
function yeniNo(){
  var a = new Uint8Array(6), x = '', i;
  try { crypto.getRandomValues(a); } catch (_) { for (i = 0; i < 6; i++) a[i] = Math.floor(Math.random() * 256); }
  for (i = 0; i < 6; i++) x += (a[i] < 16 ? '0' : '') + a[i].toString(16);
  return x;
}
durum.no = oku(ss, ON + '-no') || '';
if (!/^[0-9a-f]{12}$/.test(durum.no)) { durum.no = yeniNo(); yaz(ss, ON + '-no', durum.no); }

// 2 · Sıra: bağlantı söylüyorsa o (gönderen kişiler arasında dönüşümlü dağıtır), yoksa rastgele
// (türetildi: sıra etkisini dengelemek için); sekme boyunca sabit.
var idler = test.secenekler.map(function(x){ return x.id; });
function gecerli(x){ return !!x && x.length === idler.length && x.split('').sort().join('') === idler.slice().sort().join(''); }
var sakli = oku(ss, 'insider-sira-' + test.slug) || '';
if (gecerli(sHam)) { durum.sira = sHam; durum.siraKaynagi = 'baglanti'; }
else if (gecerli(sakli)) { durum.sira = sakli; durum.siraKaynagi = oku(ss, 'insider-sira-kaynak-' + test.slug) === 'baglanti' ? 'baglanti' : 'rastgele'; }
else {
  var a = idler.slice();
  for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var g = a[j]; a[j] = a[r]; a[r] = g; }
  durum.sira = a.join(''); durum.siraKaynagi = 'rastgele';
}
yaz(ss, 'insider-sira-' + test.slug, durum.sira); yaz(ss, 'insider-sira-kaynak-' + test.slug, durum.siraKaynagi);
function secenek(id){ var x = null; test.secenekler.forEach(function(y){ if (y.id === id) x = y; }); return x; }

// 3 · Kartların yüzü (kapalıyken inert: görünmez ve dokunulamaz). Dil değişince yeniden basılır;
// seçim korunur.
function kartlariBas(){
  var yuvalar = $$('.kartcik');
  durum.sira.split('').forEach(function(id, n){
    var x = secenek(id), kart = yuvalar[n]; if (!kart || !x) return;
    kart.setAttribute('data-secenek', id);
    var on = $('.on', kart); on.textContent = ''; on.lang = dil;
    on.setAttribute('aria-label', m('kart') + ' ' + (n + 1));
    on.appendChild(el('span', 'isaret', m('isaret')));
    on.appendChild(el('p', 'govde', liste(tm(x, 'metin')).join(' ')));
    if (x.cip_tr) {
      var cip = tm(x, 'cip'), i = cip.lastIndexOf(' · ');
      var b = el('button', 'cip'); b.type = 'button';
      b.appendChild(el('span', '', cip.slice(0, i))); b.appendChild(el('span', 'ayrac', '·')); b.appendChild(el('code', '', cip.slice(i + 3)));
      b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-controls', 'talimat');
      // Seçimden önceki her dokunuş kayda girer (dkgzCY1z: davranışa bak).
      b.addEventListener('click', function(){
        if (!durum.secim && durum.cip.indexOf(id) < 0) durum.cip.push(id);
        talimatAc(id);
      });
      on.appendChild(b);
    }
    var alt = liste(tm(x, 'alt'));
    if (alt.length) on.appendChild(el('p', 'alt', alt.join(' ')));
    var sec = el('button', 'pill sec'); sec.type = 'button';
    sec.addEventListener('click', function(){ sec_(id); });
    on.appendChild(sec);
    if (!durum.tGoster) { on.inert = true; on.setAttribute('aria-hidden', 'true'); }
  });
  durumlariYaz();
}
// Seçim düğmelerinin hâli yerinde güncellenir (yeniden basılmaz: odak kaybolmasın).
function durumlariYaz(){
  $$('.kartcik').forEach(function(kart){
    var id = kart.getAttribute('data-secenek'), b = $('.on .sec', kart); if (!b) return;
    var bu = durum.secim === id;
    kart.classList.toggle('secildi', bu && durum.secimKayitli);
    kart.classList.toggle('secilmedi', !!durum.secim && !bu);
    b.hidden = durum.secimKayitli || (!!durum.secim && !bu);
    var a = !bu ? 'sec' : (durum.mesgul ? 'kaydediliyor' : (durum.secimKayitli ? 'sec' : 'sec_tekrar'));
    b.setAttribute('data-i18n', a); b.textContent = m(a);
    if (bu && durum.mesgul) { b.setAttribute('aria-busy', 'true'); b.disabled = true; } else { b.removeAttribute('aria-busy'); b.disabled = false; }
  });
}

// 4 · Talimat diyaloğu: içerik dokunulan kartın talimatı (bu testte iki kartta aynı); etiket kimlik + kartın
// YERİ. Ad, yani testin ölçtüğü değişken, etikette yazılmaz; "talimat" sözcüğü de yazılmaz (B ailesinin ana
// sözcüğü, 2. tur). Diyalog açıkken iki kart da aynı ölçüde kararır ve seçilemez; kapanınca kaydırma, kart
// boyu ve odak eskisi gibidir (UavVPv1V: yönlendirme yok).
function yeriYaz(){
  if (!durum.acikCip) return;
  var n = $$('.kartcik').map(function(kk){ return kk.getAttribute('data-secenek'); }).indexOf(durum.acikCip);
  var genis = !!(GENIS && GENIS.matches);
  $('[data-talimat-yer]', dlg).textContent = m(genis ? (n === 0 ? 'yer_sol' : 'yer_sag') : (n === 0 ? 'yer_ust' : 'yer_alt'));
}
// Telefon çevrilince ya da pencere 700 px eşiğini geçince etiket yeni düzeni söyler (öz-denetim 5. tur D5-1).
if (GENIS) { try { GENIS.addEventListener('change', yeriYaz); } catch (_) { try { GENIS.addListener(yeriYaz); } catch (__) {} } }
function talimatYaz(){
  var x = secenek(durum.acikCip); if (!x) return;
  $('[data-talimat-kimlik]', dlg).textContent = x.kimlik;
  yeriYaz();
  var mt = $('[data-talimat-metin]', dlg); mt.lang = dil; mt.textContent = tm(x, 'acilan_talimat');
}
function talimatAc(id){
  durum.acikCip = id; talimatYaz();
  if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); }
  else { dlg.setAttribute('open', ''); odakla($('[data-talimat-kapat]', dlg)); }
}
// Kapanınca odak diyaloğu açan çipe döner (APG dialog), sayfa kaymaz.
function kapandi(){
  var id = durum.acikCip; durum.acikCip = '';
  var geri = null;
  $$('.kartcik').forEach(function(kk){ if (kk.getAttribute('data-secenek') === id) geri = $('.on .cip', kk); });
  if (geri) odakla(geri);
}
function talimatKapat(){
  if (typeof dlg.close === 'function') { if (dlg.open) dlg.close(); }
  else { dlg.removeAttribute('open'); kapandi(); }
}
dlg.addEventListener('close', kapandi);
$('[data-talimat-kapat]').addEventListener('click', talimatKapat);
dlg.addEventListener('click', function(ev){ if (ev.target === dlg) talimatKapat(); });

var bal = $('.bal');
metinleriUygula();
var kalinan = oku(ss, TAMAM);
if (kalinan && kalinan !== 'neden' && kalinan !== 'baska') { durum.secimKayitli = true; sonuGoster(); return; }

// 5 · Rol: tek dokunuş → kartlar görünür ve döner; süre sayacı kartlar açıldığında başlar
$$('[data-rol]').forEach(function(b){
  b.addEventListener('click', function(){
    if (durum.rol) return;
    durum.rol = b.getAttribute('data-rol');
    $$('[data-rol]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); x.disabled = true; });
    $('.rol').classList.add('secildi');
    var sahne = $('.sahne'); sahne.hidden = false; sahne.classList.add('belir');
    kaydir(sahne);
    var yuvalar = $$('.kartcik');
    function ac(){
      if (durum.tGoster) return;
      yuvalar.forEach(function(kk){ var on = $('.on', kk); on.inert = false; on.removeAttribute('aria-hidden'); var ar = $('.arka', kk); if (ar) ar.hidden = true; });
      durum.tGoster = performance.now();
    }
    function cevir(){
      yuvalar.forEach(function(kk){ kk.classList.add('acik'); });
      if (azHareket) { ac(); return; }
      $('.ic', yuvalar[yuvalar.length - 1]).addEventListener('transitionend', ac, { once: true });
      setTimeout(ac, 1400);
    }
    if (window.requestAnimationFrame) requestAnimationFrame(function(){ requestAnimationFrame(cevir); }); else cevir();
  });
});

// 6 · Kayıt: yalnız sunucu "kaydedildi" derse ilerlenir (sessiz başarı yok, Recla/CLAUDE.md §3)
function gonder(govde, cikti, basarida){
  durum.mesgul = true; durumlariYaz();
  cikti.removeAttribute('data-i18n'); cikti.textContent = '';
  function bitir(a){
    durum.mesgul = false;
    if (a) { cikti.setAttribute('data-i18n', a); cikti.textContent = m(a); }
    durumlariYaz();
    return !a;
  }
  return fetch(UC, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return { kod: r.status, j: j }; }); })
    .then(function(x){
      if (x.kod === 200 && x.j && x.j.ok === true && !x.j.dropped) { basarida(); return bitir(''); }
      return bitir(x.kod === 429 ? (x.j && x.j.reason === 'rate_total' ? 'hata_tavan' : 'hata_hiz') : 'hata');
    }, function(){ return bitir('hata'); });
}

// 7 · Seçim TEK DOKUNUŞLA kaydedilir (rJ8kjd5C · 2. tur: seçip ayrılan kişi veriden düşmesin). İlk dokunuş
// kilitlenir (uXtGZH00: "şu an"); kayıt düşerse aynı seçim aynı yanıt numarasıyla yeniden denenir.
// Gövde = KVKK satırının saydığı liste, fazlası yok (tarayıcı kapısı anahtarları birebir sınar).
var secDurum = $('[data-secim-durum]');
function sec_(id){
  if (durum.mesgul || durum.secimKayitli || !durum.tGoster) return;
  if (durum.secim && durum.secim !== id) return;
  if (!durum.secim) {
    durum.sure = Math.min(Math.round(performance.now() - durum.tGoster), EN_UZUN_SURE);
    durum.secim = id; durum.secimDil = dil;
    durum.duzen = (GENIS && GENIS.matches) ? 'yan-yana' : 'alt-alta';
  }
  var secimGovdesi = { tur: 'secim', test: test.slug, secim: durum.secim, sira: durum.sira, sure_ms: durum.sure, rol: durum.rol, k: k, dil: durum.secimDil, duzen: durum.duzen, cip: durum.cip, atama: durum.siraKaynagi, yanit_no: durum.no, web: bal.value };
  gonder(secimGovdesi, secDurum, function(){ durum.secimKayitli = true; yaz(ss, ON + '-secim', durum.secim); yaz(ss, TAMAM, 'neden'); })
    .then(function(ok){
      if (ok) { adimAc('neden'); return; }
      $$('.kartcik').forEach(function(kk){ if (kk.getAttribute('data-secenek') === durum.secim) odakla($('.on .sec', kk)); });
    });
}

// 8 · Kazma (MEKANIZMA-ADI §4.2 madde 4 · dkgzCY1z · QEE5jQzt): önce yalnız "Neden?", ardından yalnız "Başka?".
// İkisi de isteğe bağlı ve ikisi de HER ziyaretçiye sorulur (iz satırı "soruldu" diyor, öz-denetim 8. tur D8-3);
// yazılan her cümle kendi düğmesiyle, aynı yanıt numarasıyla ayrı satır olur.
function adimAc(ad){
  $$('.kazma').forEach(function(x){ x.hidden = x.getAttribute('data-adim') !== ad; });
  var x = $('.kazma[data-adim="' + ad + '"]'); x.classList.add('belir');
  var onay = $('.onay', x); if (onay && ad === 'baska') onay.hidden = !durum.nedenYazildi;
  if (test && !test.hazirlaniyor) yaz(ss, TAMAM, ad);
  odakla(x); kaydir(x);
}
$$('.kazma').forEach(function(bol){
  var ad = bol.getAttribute('data-adim'), ta = $('textarea', bol), say = $('[data-sayac]', bol);
  var btn = $('[data-ilerle]', bol), cikti = $('[data-durum]', bol);
  ta.addEventListener('input', function(){ say.textContent = ta.value.length + '/200'; });
  btn.addEventListener('click', function(){
    if (durum.mesgul || !durum.secimKayitli) return;
    var metin = ta.value.trim().slice(0, 200);
    var sonraki = ad === 'neden' ? 'baska' : '';
    function ilerle(){ if (sonraki) adimAc(sonraki); else sonuGoster(); }
    if (!metin || ta.readOnly) { ilerle(); return; }
    var etiket = btn.getAttribute('data-i18n');
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = m('kaydediliyor');
    var kazmaGovdesi = { tur: 'kazma', test: test.slug, secim: durum.secim, yanit_no: durum.no, soru: ad, metin: metin, k: k, dil: dil, web: bal.value };
    gonder(kazmaGovdesi, cikti, function(){ ta.readOnly = true; if (ad === 'neden') { durum.nedenYazildi = true; yaz(ss, ON + '-neden', '1'); } })
      .then(function(ok){ btn.removeAttribute('aria-busy'); btn.disabled = false; btn.textContent = m(etiket); if (ok) ilerle(); });
  });
});

// 9 · Seçim kaydedildikten sonra sekme yenilenirse kalınan adımdan sürer ("Neden?" kaybolmasın, öz-denetim 8. tur);
// kartlar da seçim işaretiyle geri gelir: kişi neyi seçtiğini görerek cevaplar (öz-denetim 9. tur D9-2).
if (kalinan === 'neden' || kalinan === 'baska') {
  durum.secimKayitli = true; durum.secim = oku(ss, ON + '-secim') || ''; durum.nedenYazildi = oku(ss, ON + '-neden') === '1';
  durum.tGoster = 1;
  $$('[data-akis]').forEach(function(x){ if (!x.classList.contains('sahne')) x.hidden = true; });
  $('.sahne').hidden = false;
  $$('.kartcik').forEach(function(kk){ kk.classList.add('acik'); var on = $('.on', kk); on.inert = false; on.removeAttribute('aria-hidden'); var ar = $('.arka', kk); if (ar) ar.hidden = true; });
  durumlariYaz();
  adimAc(kalinan);
}
})();"""


def kart_yuzu(x):
    """Kartın yüzü, JS'nin kartlariBas() ile AYNI yapıda (TR). Yalnız yer tutucu: JS sırayı kurup yeniden basar.
    Sahne rol seçilene kadar gizli olduğu için ilk boyamada görünmez."""
    h = '<span class="isaret">' + e(M["isaret"][0]) + '</span>'
    h += '<p class="govde">' + e(" ".join(x["metin_tr"])) + '</p>'
    if x.get("cip_tr"):
        ad, _, kod = x["cip_tr"].rpartition(" · ")
        h += ('<button type="button" class="cip" aria-haspopup="dialog" aria-controls="talimat"><span>' + e(ad)
              + '</span><span class="ayrac">·</span><code>' + e(kod) + '</code></button>')
    if x.get("alt_tr"):
        h += '<p class="alt">' + e(" ".join(x["alt_tr"])) + '</p>'
    h += '<button type="button" class="pill sec" data-i18n="sec">' + e(M["sec"][0]) + '</button>'
    return h


def json_ld():
    """Kurum ve sayfa (landing'in @id'leriyle aynı düğümler; kişi adı ve adres BASILMAZ)."""
    return {"@context": "https://schema.org", "@graph": [
        {"@type": "Organization", "@id": "https://recla.app/#kurum", "name": "Recla", "url": "https://recla.app/",
         "logo": _LOGO_URL},
        {"@type": "WebSite", "@id": "https://recla.app/#site", "url": "https://recla.app/", "name": "Recla",
         "publisher": {"@id": "https://recla.app/#kurum"}},
        {"@type": "WebPage", "@id": SAYFA_URL + "#sayfa", "url": SAYFA_URL, "name": M["title"][0],
         "description": M["desc"][0], "inLanguage": ["tr", "en"], "isPartOf": {"@id": "https://recla.app/#site"},
         "publisher": {"@id": "https://recla.app/#kurum"},
         "primaryImageOfPage": {"@type": "ImageObject", "url": OG_URL, "width": 1200, "height": 630}},
    ]}


def sayfa_bas(testler):
    vs = varsayilan(testler)
    vt = [t for t in testler if t["slug"] == vs][0]
    giris0 = vt.get("giris_tr", "")
    sahne0 = vt.get("sahne_tr", "")
    arka = '<div class="yuz arka">' + ISARET + '<span class="gizli-metin">%s</span></div>'
    yuzler = [kart_yuzu(x) for x in vt.get("secenekler", [])] or ["", ""]
    kartlar = "".join(
        '<div class="kartcik" data-yuva="%d"><div class="ic">%s<div class="yuz on" role="group" inert aria-hidden="true">%s</div></div></div>'
        % (n, arka % s("arka"), yuzler[n]) for n in range(2))
    rol_dugmeleri = "".join(
        '<button type="button" class="secme" data-rol="%s" aria-pressed="false">%s</button>' % (r, s("rol_" + r))
        for r, _, _ in ROLLER)

    def kazma(ad, onay, ph, dugme):
        return (
            '<section class="kazma" data-adim="' + ad + '" tabindex="-1" hidden>'
            '<p class="onay">' + s(onay) + '</p>'
            '<label for="' + ad + '" data-i18n="' + ad + '">' + e(M[ad][0]) + '</label>'
            '<textarea id="' + ad + '" maxlength="200" rows="3" autocomplete="off" aria-describedby="' + ad + '-ipucu ' + ad
            + '-sayac" data-i18n-ph="' + ph + '" placeholder="' + e(M[ph][0]) + '"></textarea>'
            '<div class="ipucu">' + s("ipucu", "span", ' id="' + ad + '-ipucu"') + '<span id="' + ad + '-sayac" data-sayac>0/200</span></div>'
            '<button type="button" class="pill" data-ilerle data-i18n="' + dugme + '">' + e(M[dugme][0]) + '</button>'
            '<p class="durum" data-durum role="status" aria-live="polite"></p>'
            '</section>\n')

    metin_js = {a: [v[0], v[1]] for a, v in M.items()}
    govde = (
        '<main class="sayfa insider">\n'
        # Dil anahtarı landing'deki yerinde (ortak.css .dil, sabit sağ üst); DOM'da main içinde, çünkü landmark
        # dışında kalan içerik axe 'region' ihlali (ölçüldü 23 Eyl 03:5x).
        '<div class="dil" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button>'
        '<button type="button" data-dil="en" aria-pressed="false">EN</button></div>\n'
        '<header class="ust">' + _LOGO_ISARET +
        '<div><div class="marka">Recla</div><div class="alt">Strategic Marketing · Reader Claude</div></div></header>\n'
        '<section class="giris">'
        '<p class="rozetli" data-sinama hidden>' + s("sinama") + '</p>'
        + s("h1", "h1") +
        '<p class="gorunen" data-giris data-akis>' + e(giris0) + '</p>'
        '<p class="sahne-metni" data-sahne data-akis' + ('' if sahne0 else ' hidden') + '>' + e(sahne0) + '</p>'
        '<noscript><p class="durum">' + e(M["js_yok"][0]) + ' ' + e(M["js_yok"][1]) + '</p></noscript>'
        '</section>\n'
        '<section class="rol" data-akis>'
        '<p class="yonerge" id="rol-baslik">' + s("rol_baslik") + '</p>'
        '<div class="rol-secenek" role="group" aria-labelledby="rol-baslik">' + rol_dugmeleri + '</div>'
        '</section>\n'
        '<section class="sahne" data-akis aria-labelledby="soru" hidden>'
        '<h2 id="soru" data-soru></h2>'
        '<p class="fark" data-fark hidden></p>'
        '<div class="ikili">' + kartlar + '</div>'
        '<p class="durum" data-secim-durum role="status" aria-live="polite"></p>'
        '<input class="bal" type="text" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">'
        '<p class="kvkk">' + s("kvkk") + ' <a href="/gizlilik">' + s("gizlilik") + '</a></p>'
        '</section>\n'
        '<dialog class="talimat" id="talimat" aria-labelledby="talimat-baslik">'
        '<div class="talimat-kutu">'
        '<p class="gozetim" id="talimat-baslik"><code data-talimat-kimlik></code> · <span data-talimat-yer></span></p>'
        '<p data-talimat-metin></p>'
        '<button type="button" class="pill" data-talimat-kapat data-i18n="kapat">' + e(M["kapat"][0]) + '</button>'
        '</div></dialog>\n'
        + kazma("neden", "secim_kaydedildi", "neden_ph", "devam")
        + kazma("baska", "baska_onay", "baska_ph", "kapat") +
        '<section class="son" tabindex="-1" hidden>'
        + s("son_baslik", "h2") +
        '<div class="iz"><p class="gozetim">' + s("iz_baslik") + '</p><p class="ipucu-iz">' + s("iz_ipucu") + '</p><ul data-iz></ul></div>'
        '<p class="kayit"><span data-i18n="kayit">' + e(M["kayit"][0]) + '</span> <a href="/robots">' + s("robotlar")
        + '</a><a href="/">' + s("anasayfa") + '</a></p>'
        '</section>\n'
        '<section class="bos" data-bos="hazir" hidden>' + s("hazir_baslik", "h2") + '<p>' + s("hazir_metin") + '</p></section>\n'
        '<section class="bos" data-bos="yok" hidden>' + s("yok_baslik", "h2") + '<p>' + s("yok_metin") + '</p></section>\n'
        # Seçimden önce sayfadan başka sayfaya bağlantı yok (landing ve /robots standart adı taşıyor, yanlılık);
        # /robots ve ana sayfa yalnız teşekkürde.
        '<footer class="imza"><p><a href="/gizlilik">' + s("gizlilik") + '</a></p></footer>\n'
        '</main>\n'
    )
    kafa = (
        '<!doctype html>\n<html lang="tr" data-varsayilan="' + e(vs) + '"><head>'
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">'
        '<title>' + e(M["title"][0]) + '</title>'
        '<meta name="description" content="' + e(M["desc"][0]) + '">'
        '<meta property="og:type" content="website">'
        '<meta property="og:url" content="' + SAYFA_URL + '">'
        '<meta property="og:site_name" content="Recla">'
        '<meta property="og:title" content="' + e(M["title"][0]) + '">'
        '<meta property="og:description" content="' + e(M["desc"][0]) + '">'
        # Paylaşım görseli bu sayfanın kendisi (--og); kartları, adları ya da sonucu TAŞIMAZ (önizleme yanlılık yaratmasın).
        '<meta property="og:image" content="' + OG_URL + '">'
        '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
        '<meta property="og:image:alt" content="' + e(M["h1"][0] + " " + SORU_RESMI_TR) + '">'
        '<meta property="og:locale" content="tr_TR"><meta property="og:locale:alternate" content="en_US">'
        '<meta name="twitter:card" content="summary_large_image">'
        '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
        '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">' +
        _IKON_BAG + '<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
        '<script type="application/ld+json">' + jsonyaz(json_ld()) + '</script>\n'
        '<!-- ÜRETİLDİ: python3 tools/kur/kur_insider.py · kaynak tools/kur/insider/*.json · elle düzenleme bir sonraki basımda kaybolur -->\n'
        '<style>\n:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}\n'
        '.gizli-metin{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n'
        + cerceve_css() + SAYFA_CSS + '</style>\n</head><body>\n'
    )
    veri = [sayfa_verisi(t) for t in testler]
    kuyruk = (
        '<script type="application/json" id="insider-testler">' + jsonyaz(veri) + '</script>\n'
        '<script type="application/json" id="insider-metin">' + jsonyaz(metin_js) + '</script>\n'
        '<script>\n' + SAYFA_JS + '\n</script>\n</body></html>\n'
    )
    return kafa + govde + kuyruk


# ── paylaşım görseli (1200×630) ────────────────────────────────────────────────
def og_sablon():
    """Görselin HTML'i. Testin kartlarını, adlarını ya da sonucunu TAŞIMAZ: yalnız marka, başlık ve soru."""
    kart = '<div class="kart %s">' + ISARET + '</div>'
    return (
        '<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>'
        + kok_acik_css() +
        'html,body{margin:0;width:1200px;height:630px;background:var(--zemin);color:var(--murekkep);font-family:var(--sans);-webkit-font-smoothing:antialiased}'
        '.c{position:relative;width:1200px;height:630px;overflow:hidden;box-sizing:border-box;padding:76px 84px}'
        '.ust{display:flex;align-items:center;gap:16px}.ust svg{width:28px;height:40px}'
        '.marka{font-family:var(--serif);font-size:42px;font-weight:700;letter-spacing:-.02em}'
        'h1{font-family:var(--serif);font-size:74px;line-height:1.04;font-weight:700;letter-spacing:-.03em;margin:88px 0 24px;max-width:600px}'
        'p{font-size:31px;line-height:1.34;color:var(--soluk);margin:0;max-width:560px}'
        '.cizgi{position:absolute;left:84px;bottom:64px;width:120px;height:5px;border-radius:3px;background:var(--vurgu)}'
        '.kartlar{position:absolute;right:76px;top:112px;width:390px;height:420px}'
        '.kart{position:absolute;width:236px;height:330px;border-radius:28px;border:1px solid var(--cizgi);background-color:var(--kart);'
        'background-image:repeating-linear-gradient(135deg,var(--cip) 0 2px,transparent 2px 22px);box-shadow:0 14px 44px rgba(0,0,0,.13);display:grid;place-items:center}'
        '.kart svg{width:48px;height:68px}.k1{left:0;top:64px;transform:rotate(-7deg)}.k2{right:0;top:8px;transform:rotate(6deg)}'
        '</style></head><body><div class="c">'
        '<div class="ust">' + ISARET + '<div class="marka">Recla</div></div>'
        '<h1>' + e(M["h1"][0]) + '</h1><p>' + e(SORU_RESMI_TR) + '</p>'
        '<div class="kartlar">' + (kart % "k1") + (kart % "k2") + '</div><div class="cizgi"></div>'
        '</div></body></html>'
    )


def og_imza():
    return hashlib.sha256(og_sablon().encode("utf-8")).hexdigest()[:16]


def png_boyut_imza(veri):
    """(genişlik, yükseklik, recla-kaynak imzası ya da None)."""
    if veri[:8] != b"\x89PNG\r\n\x1a\n":
        return None, None, None
    w, h = struct.unpack(">II", veri[16:24])
    imza, i = None, 8
    while i + 8 <= len(veri):
        n, tip = struct.unpack(">I4s", veri[i:i + 8])
        if tip == b"tEXt":
            anahtar, _, deger = veri[i + 8:i + 8 + n].partition(b"\x00")
            if anahtar == b"recla-kaynak":
                imza = deger.decode("ascii", "replace")
        i += 12 + n
    return w, h, imza


def png_imzala(veri, imza):
    """IHDR'den hemen sonra tEXt 'recla-kaynak' parçası: görsel hangi şablondan basıldı (--kontrol okur)."""
    ihdr_son = 8 + 12 + struct.unpack(">I", veri[8:12])[0]
    icerik = b"recla-kaynak\x00" + imza.encode("ascii")
    parca = struct.pack(">I", len(icerik)) + b"tEXt" + icerik + struct.pack(">I", binascii.crc32(b"tEXt" + icerik) & 0xffffffff)
    return veri[:ihdr_son] + parca + veri[ihdr_son:]


OG_JS = r"""
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os');
const KOK = process.env.ROBOT_NODE_KOK || path.join(os.homedir(), '.robot');
let chromium;
try { ({ chromium } = require(path.join(KOK, 'node_modules', 'playwright'))); }
catch (e) { console.log('ATLANDI: Playwright bulunamadı (' + KOK + ')'); process.exit(3); }
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.setContent(fs.readFileSync(process.argv[2], 'utf8'), { waitUntil: 'load' });
  await p.screenshot({ path: process.argv[3], clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await b.close();
})().catch((e) => { console.log('HATA ' + e.message); process.exit(1); });
"""


def og_bas():
    with tempfile.TemporaryDirectory() as d:
        sablon = pathlib.Path(d) / "og.html"
        cikti = pathlib.Path(d) / "og.png"
        betik = pathlib.Path(d) / "og.js"
        sablon.write_text(og_sablon(), encoding="utf-8")
        betik.write_text(OG_JS, encoding="utf-8")
        env = dict(os.environ)
        env.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(pathlib.Path.home() / "Library" / "Caches" / "ms-playwright"))
        r = subprocess.run(["node", str(betik), str(sablon), str(cikti)], capture_output=True, text=True, timeout=120, env=env)
        if r.returncode != 0 or not cikti.exists():
            print((r.stdout + r.stderr).strip()[-800:])
            return r.returncode or 1
        veri = png_imzala(cikti.read_bytes(), og_imza())
    OG.write_bytes(veri)
    w, h, imza = png_boyut_imza(veri)
    print("basıldı: %s (%d×%d, %d bayt, imza %s)" % (OG.name, w, h, len(veri), imza))
    return 0


def og_kontrol():
    if not OG.exists():
        return ["%s yok (python3 tools/kur/kur_insider.py --og)" % OG.name]
    w, h, imza = png_boyut_imza(OG.read_bytes())
    kusur = []
    if (w, h) != (1200, 630):
        kusur.append("%s boyutu %s×%s, 1200×630 olmalı (GsM5Mjkk)" % (OG.name, w, h))
    if imza != og_imza():
        kusur.append("%s şablonla aynı değil (imza %s ≠ %s): --og ile yeniden bas" % (OG.name, imza, og_imza()))
    return kusur


# ── n8n akışı ────────────────────────────────────────────────────────────────
KAPI_JS = r"""// =============================================================================
// KAPI · anahtar + alan + günlük tavan. Buraya kadar hiçbir şey yazılmadı.
// Vercel /api/insider aynı doğrulamayı yapar; burası ikinci hat: n8n adresi bilinse
// bile anahtarsız ya da bozuk istek events tablosuna inmez.
// Anahtarı webhook düğümünün Header Auth credential'ı doğrular ("Recla Teşhis Webhook
// Header Auth", x-recla-secret). Anahtar DEĞERİ hiçbir çıktıya yazılmaz; başarılı
// yürütmeler de saklanmaz (akış ayarı saveDataSuccessExecution: none).
// İki tür: 'secim' → insider.yanit · 'kazma' ("Neden?" / "Başka?") → insider.kazma.
// Üretici: tools/kur/kur_insider.py (elle düzenleme bir sonraki basımda kaybolur).
// =============================================================================
const GUNLUK_TAVAN = @@TAVAN@@;   // [TÜRETİLDİ] e-posta kotasını selden korur; ders sayı vermiyor
const w = $json || {};
const h = w.headers || {};
const b = (w.body && typeof w.body === 'object' && !Array.isArray(w.body)) ? w.body : {};
function red(reason, code) { return [{ json: { ok: false, reason, code } }]; }
function metin(v, n) { return String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }

if (!metin(h['x-recla-secret'], 200)) return red('unauthorized', 401);

const tur = metin(b.tur, 8);
const test = metin(b.test, 40);
const secim = metin(b.secim, 2);
const yanit_no = metin(b.yanit_no, 12);
const k = metin(b.k, 24);
if (['secim', 'kazma'].indexOf(tur) < 0) return red('validation', 400);
if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(test)) return red('validation', 400);
if (!/^[A-Z]$/.test(secim)) return red('validation', 400);
if (!/^[0-9a-f]{12}$/.test(yanit_no)) return red('validation', 400);
if (k && !/^[a-z0-9][a-z0-9-]{0,23}$/.test(k)) return red('validation', 400);

let ek;
if (tur === 'secim') {
  const sira = metin(b.sol_sag_sirasi, 8);
  const sure = Number(b.sure_ms);
  const rol = metin(b.rol, 12);
  const oz = (b.oturum_ozeti && typeof b.oturum_ozeti === 'object' && !Array.isArray(b.oturum_ozeti)) ? b.oturum_ozeti : null;
  if (!/^[A-Z]{2}$/.test(sira) || sira[0] === sira[1] || sira.indexOf(secim) < 0) return red('validation', 400);
  if (!Number.isFinite(sure) || sure < 0 || sure > 86400000) return red('validation', 400);
  if (['isletme', 'kurum', 'diger'].indexOf(rol) < 0) return red('validation', 400);
  if (!oz) return red('validation', 400);
  const oturum_ozeti = {
    dil: oz.dil === 'en' ? 'en' : 'tr',
    duzen: ['yan-yana', 'alt-alta'].indexOf(oz.duzen) >= 0 ? oz.duzen : 'bilinmiyor',
    cip_acilan: Array.isArray(oz.cip_acilan) ? oz.cip_acilan.map((x) => metin(x, 2)).filter((x, i, a) => /^[A-Z]$/.test(x) && sira.indexOf(x) >= 0 && a.indexOf(x) === i) : [],
    sira_kaynagi: ['baglanti', 'rastgele'].indexOf(oz.sira_kaynagi) >= 0 ? oz.sira_kaynagi : 'bilinmiyor',
  };
  // Fişin alanları: test · secim · sol_sag_sirasi · sure_ms · rol · neden · k · oturum_ozeti (+ iz alanları)
  ek = { sol_sag_sirasi: sira, sure_ms: Math.round(sure), rol, neden: '', oturum_ozeti };
} else {
  const soru = metin(b.soru, 8);
  const cevap = metin(b.metin, 200);
  if (['neden', 'baska'].indexOf(soru) < 0 || !cevap) return red('validation', 400);
  ek = { soru, metin: cevap, dil: b.dil === 'en' ? 'en' : 'tr' };
}

// Günlük tavan: akışın kalıcı static data'sında (isletme-tanisi kapısıyla aynı kalıp).
const S = $getWorkflowStaticData('global');
const gun = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
if (S.gun !== gun) { S.gun = gun; S.toplam = 0; }
if (typeof S.toplam !== 'number') S.toplam = 0;
if (S.toplam >= GUNLUK_TAVAN) return red('rate_total', 429);
S.toplam = S.toplam + 1;

const meta = (b.meta && typeof b.meta === 'object') ? b.meta : {};
const payload = Object.assign({
  workflow: 'insider-test', tur,
  test, test_surum: Number(b.test_surum) || null, sinama: b.sinama === true,
  secim, secim_ad: metin(b.secim_ad, 60), yanit_no, k,
}, ek, { submitted_at: metin(meta.submitted_at, 40) || new Date().toISOString() });
return [{ json: { ok: true, tip: tur === 'secim' ? 'insider.yanit' : 'insider.kazma', payload } }];
"""

OLAY_SQL = """-- TEK SORGU, HER ZAMAN 1 SATIR: events'e insider.yanit / insider.kazma satırı + bildirim için gönderen adresi.
-- ŞEMA DEĞİŞİKLİĞİ YOK: mevcut events tablosu ve 0048 log_event() kullanılır.
-- ÇİFT SATIR YOK: aynı tip + aynı yanit_no (+ aynı soru) daha önce yazıldıysa YENİ SATIR YAZILMAZ,
-- var olanın numarası döner (yeni=false → bildirim de gitmez). Sebep: uç 9 sn'de keser; akış geç
-- biterse ziyaretçi "tekrar dene"ye basar ve aynı cevap ikinci kez gelir (2. tur bulgusu).
-- owner: teşhis formuyla aynı seçim (owners.business_name = 'Recla', en eski). Yoksa owner_id NULL
-- kalır; satır yine yazılır (platform düzeyi olay).
-- $1 payload (jsonb) · $2 tip ('insider.yanit' | 'insider.kazma')
with o as (
  select id as owner_id, nullif(meta->>'active_system_id', '') as system_id
    from owners
   where business_name = 'Recla'
   order by created_at
   limit 1
),
a as (
  select sa.alias, sa.domain
    from o join system_aliases sa on sa.owner_id = o.owner_id and sa.system_id = coalesce(o.system_id, '')
   limit 1
),
v as (
  select id
    from events
   where type = $2
     and payload->>'yanit_no' = ($1::jsonb)->>'yanit_no'
     and coalesce(payload->>'soru', '') = coalesce(($1::jsonb)->>'soru', '')
   order by id
   limit 1
)
select case when (select id from v) is not null then (select id from v)
            else log_event((select owner_id from o), $2, null, $1::jsonb, 'system', 'info') end as event_id,
       (select id from v) is null                          as yeni,
       (select owner_id from o)                            as owner_id,
       coalesce((select alias from a), 'sistem')           as alias,
       coalesce((select domain from a), 'send.recla.app')  as domain;"""

BILDIRIM_JS = r"""// =============================================================================
// Satır yazıldı mı? + hello@ bildirimi. Satır yoksa BU DÜĞÜM HATA VERİR: sayfa
// sessizce "kaydedildi" demez; Vercel ucu 502 döner (Recla/CLAUDE.md §3).
// Aynı cevap ikinci kez geldiyse (yeni=false) bildirim GİTMEZ (gonder=false).
// Konu fişin biçimi: "Insider yanıtı · <test> · <seçim>"; kazma cevapları da aynı
// konuyla gelir (posta kutusunda seçimin altında toplanır).
// =============================================================================
const g = $('Kapı: anahtar + alan + günlük tavan').first().json.payload;
const d = $json;
if (!d || !d.event_id) {
  throw new Error('INSIDER DURDU: events satırı yazılmadı (log_event boş döndü). Test: ' + g.test);
}
const yeni = d.yeni === true || d.yeni === 't' || d.yeni === 'true';
const ROL = { isletme: 'İşletme sahibi', kurum: 'Kurum yöneticisi', diger: 'Diğer' };
const simdi = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
const bas = g.sinama ? 'SINAMA SATIRI (kurgusal test, karara girmez)\n' : '';
const secimSatiri = 'Seçim: ' + g.secim + (g.secim_ad ? ' · ' + g.secim_ad : '');
const testSatiri = 'Test: ' + g.test + (g.test_surum ? ' (sürüm ' + g.test_surum + ')' : '');
const kSatiri = 'Kime gönderildi (k): ' + (g.k || '(etiket yok)');
let satirlar;
if (g.tur === 'secim') {
  const o = g.oturum_ozeti || {};
  const sn = (g.sure_ms / 1000).toFixed(1).replace('.', ',');
  satirlar = [
    bas + secimSatiri,
    testSatiri,
    'Sıra: solda/üstte ' + g.sol_sag_sirasi[0] + ' · sağda/altta ' + g.sol_sag_sirasi[1]
      + ' · ' + (o.sira_kaynagi === 'baglanti' ? 'bağlantıdan (dönüşümlü atama)' : 'rastgele') + ' · düzen ' + o.duzen,
    'Seçime kadar: ' + sn + ' sn (' + g.sure_ms + ' ms)',
    'Rol: ' + (ROL[g.rol] || g.rol),
    'Açılan çip: ' + ((o.cip_acilan || []).length ? o.cip_acilan.join(', ') : 'yok'),
    kSatiri,
    'Dil: ' + o.dil + (o.dil === 'en' ? ' (EN cevabı ayrı sayılır, TR kararına karışmaz)' : ''),
    'Yanıt no: ' + g.yanit_no,
    'Kayıt: events #' + d.event_id + ' · type insider.yanit · ' + simdi,
    '',
    '"Neden?" ve "Başka?" cevapları yazılırsa aynı yanıt numarasıyla ayrı satır (insider.kazma) ve ayrı bildirim olarak gelir.'
      + ' Gelmezse bu kişinin takıldığı eşik (değer · inanç · güven) ancak kendisine doğrudan sorularak bulunur (MEKANIZMA-ADI §4.3 · §6.4 kural 1).',
    'Sonuç ziyaretçiye gösterilmedi (yanlılık kontrolü). Karar kuralı testin kaynağında: tools/kur/insider/' + g.test + '.json',
  ];
} else {
  satirlar = [
    bas + (g.soru === 'neden' ? '"Neden?"' : '"Başka?"') + ' cevabı (birebir): "' + g.metin + '"',
    secimSatiri,
    testSatiri,
    kSatiri,
    'Dil: ' + g.dil,
    'Yanıt no: ' + g.yanit_no + ' (seçim satırıyla aynı numara)',
    'Kayıt: events #' + d.event_id + ' · type insider.kazma · ' + simdi,
  ];
}
const bildirim_payload = {
  from: 'Recla Insider <' + d.alias + '@' + d.domain + '>',
  to: ['@@ADRES@@'],
  subject: 'Insider yanıtı · ' + g.test + ' · ' + g.secim,
  text: satirlar.join('\n'),
};
return [{ json: { event_id: Number(d.event_id), owner_id: d.owner_id || '', test: g.test, secim: g.secim, tur: g.tur, gonder: yeni, bildirim_payload } }];
"""

OZET_JS = r"""// Sonuç özeti. Bildirim düşse de satır YAZILMIŞTIR; ziyaretçiye "kaydedildi" denir,
// düşen bildirim events'e ayrıca 'warn' olarak iz bırakır. Tekrar gelen cevapta bildirim
// bilerek atlanmıştır (uyarı yazılmaz).
const m = $('Bildirim metni').first().json;
const r = $json || {};
let notify;
if (m.gonder === false) notify = { sent: false, atlandi: true, reason: 'tekrar_istek' };
else notify = r.id ? { sent: true, provider_id: r.id } : { sent: false, reason: String(r.message || r.name || r.error || 'resend_error').slice(0, 200) };
return [{ json: {
  yanit: { ok: true, event_id: m.event_id, notify, tekrar: m.gonder === false },
  owner_id: m.owner_id, notify_ok: notify.sent === true || notify.atlandi === true,
  uyari: JSON.stringify({ workflow: 'insider-test', event_id: m.event_id, test: m.test, secim: m.secim, tur: m.tur, notify }),
} }];
"""

UYARI_SQL = """-- Bildirim düştüyse iz: events'e 'insider.bildirim_dustu' (severity warn). Düşmediyse satır YAZILMAZ.
-- Her durumda tam 1 satır döner (0 satır dönen Postgres düğümü ardındaki düğümü çalıştırmaz).
-- $1 bildirim gitti ya da bilerek atlandı mı (bool) · $2 owner_id ('' = yok) · $3 iz (jsonb)
select case when $1::boolean then null::bigint
            else log_event(nullif($2::text, '')::uuid, 'insider.bildirim_dustu', null, $3::jsonb, 'system', 'warn')
       end as uyari_id;"""

NOT = """## insider-test · nasıl doğrulanır

Zincir: `recla.app/insider-test` → `/api/insider` (Vercel) → **bu akış** → Supabase `events` + hello@recla.app bildirimi (Resend).
İki tür: seçim (`insider.yanit`, "Bunu seçerdim"e dokunulduğu an) · kazma (`insider.kazma`, "Neden?" / "Başka?" cevabı). İkisi `payload.yanit_no` ile birleşir.
Üretici: `python3 tools/kur/kur_insider.py` (elle düzenleme bir sonraki basımda kaybolur; `--kontrol` farkı yakalar).

**Credential (n8n), üçü de mevcut, yeni sır YOK:**
· webhook → Header Auth "Recla Teşhis Webhook Header Auth" (x-recla-secret = Vercel `TESHIS_WEBHOOK_SECRET`)
· Postgres → "Recla Supabase Postgres"
· Resend → Header Auth "Recla Resend API" (allowedDomains api.resend.com)

**Şema değişikliği yok:** mevcut `events` + `log_event()` (0048).
**Sessiz başarı yok:** satır yazılmazsa "Bildirim metni" hata verir → uç 502. Bildirim düşerse satır kalır, `insider.bildirim_dustu` (warn) iz bırakır.
**Çift satır yok:** aynı tip + yanit_no (+ soru) ikinci kez gelirse var olan satırın numarası döner, bildirim gitmez.
**Süre:** Resend düğümü 4 sn'de keser; uç 9 sn bekler.
**Sır saklanmaz:** hiçbir yürütme kaydedilmez (başarılı · hatalı · elle: `saveDataSuccessExecution` ve `saveDataErrorExecution` `none`, `saveManualExecutions` false). Webhook düğümünün çıktısı başlığı (x-recla-secret) taşıdığı için kayıt tutulursa anahtar düz metin kalır. Hata ayrıntısı: Vercel günlüğü (`insider: n8n HTTP …`) + sayfada 502; ayrıntı gerekirse ayarı yalnız bir SINAMA kopyasında açın.
**IP yok:** payload'da IP de IP özeti de yok; `oturum_ozeti` yalnız davranış (dil · düzen · dokunulan çip · sıranın kaynağı); sayfanın KVKK satırı bu listeyi birebir sayar.

Say (sınama satırları; `k` eski koşularda `sinama-ayrilis` de olabildiği için `sinama` alanıyla sayılır):
`select type, count(*) from events where type like 'insider.%' and payload->>'sinama' = 'true' group by type;`
Kişi başına birleştir:
`select y.payload->>'k' k, y.payload->>'secim' secim, y.payload->>'sol_sag_sirasi' sira, y.payload->>'sure_ms' ms, string_agg(z.payload->>'soru' || ': ' || (z.payload->>'metin'), ' | ') kazma from events y left join events z on z.type = 'insider.kazma' and z.payload->>'yanit_no' = y.payload->>'yanit_no' where y.type = 'insider.yanit' and y.payload->>'test' = 'mekanizma-adi' group by 1,2,3,4;`"""


def akis_bas():
    kapi = KAPI_JS.replace("@@TAVAN@@", str(GUNLUK_TAVAN))
    bildirim = BILDIRIM_JS.replace("@@ADRES@@", BILDIRIM_ADRESI)
    pg = {"postgres": {"id": "recla-postgres", "name": "Recla Supabase Postgres"}}
    dugumler = [
        {"parameters": {"content": NOT, "height": 640, "width": 700}, "id": "not", "name": "NASIL DOĞRULANIR",
         "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [-40, -720]},
        {"parameters": {"httpMethod": "POST", "path": WEBHOOK_YOLU, "authentication": "headerAuth",
                        "responseMode": "responseNode", "options": {}},
         "id": "webhook-insider", "name": "Webhook POST /insider-test", "type": "n8n-nodes-base.webhook",
         "typeVersion": 2, "position": [200, 300], "webhookId": WEBHOOK_YOLU,
         "credentials": {"httpHeaderAuth": {"id": "recla-teshis-header-auth", "name": "Recla Teşhis Webhook Header Auth"}}},
        {"parameters": {"jsCode": kapi}, "id": "kapi", "name": "Kapı: anahtar + alan + günlük tavan",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [420, 300]},
        {"parameters": {"conditions": {"boolean": [{"value1": "={{ $json.ok }}", "value2": True}]}},
         "id": "gecerli-mi", "name": "Geçerli mi?", "type": "n8n-nodes-base.if", "typeVersion": 1, "position": [640, 300]},
        # 22 Eyl 16:30 dersi (01-DURUM): responseCode üst düzeyde YOK SAYILIYOR, options altında olmalı.
        {"parameters": {"respondWith": "json", "responseBody": "={{ JSON.stringify({ ok: false, reason: $json.reason }) }}",
                        "options": {"responseCode": "={{ $json.code || 400 }}"}},
         "id": "respond-red", "name": "Respond: reddedildi", "type": "n8n-nodes-base.respondToWebhook",
         "typeVersion": 1, "position": [860, 520]},
        {"parameters": {"operation": "executeQuery", "query": OLAY_SQL,
                        "options": {"queryReplacement": "={{ [ JSON.stringify($json.payload), $json.tip ] }}"}},
         "id": "olay-yaz", "name": "events: insider satırı", "type": "n8n-nodes-base.postgres",
         "typeVersion": 2.4, "position": [860, 300], "credentials": pg},
        {"parameters": {"jsCode": bildirim}, "id": "bildirim-metni", "name": "Bildirim metni",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1080, 300]},
        {"parameters": {"conditions": {"boolean": [{"value1": "={{ $json.gonder }}", "value2": True}]}},
         "id": "bildirim-gerekli-mi", "name": "Bildirim gerekli mi?", "type": "n8n-nodes-base.if",
         "typeVersion": 1, "position": [1300, 300]},
        # Bildirim düşünce satır zaten yazılmıştır; akış hata verip ziyaretçiye "kaydedilemedi" yazdırmasın
        # → onError: continueRegularOutput. Zaman aşımı uçun beklediğinden kısa (4 sn < 9 sn).
        {"parameters": {"method": "POST", "url": "https://api.resend.com/emails", "sendHeaders": True,
                        "headerParameters": {"parameters": [{"name": "Content-Type", "value": "application/json"}]},
                        "sendBody": True, "specifyBody": "json",
                        "jsonBody": "={{ JSON.stringify($json.bildirim_payload) }}",
                        "options": {"timeout": BILDIRIM_ZAMAN_ASIMI_MS, "response": {"response": {"neverError": True}}},
                        "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth"},
         "id": "bildirim", "name": "hello@ bildirimi (Resend)", "type": "n8n-nodes-base.httpRequest",
         "typeVersion": 4.2, "position": [1520, 200], "onError": "continueRegularOutput",
         "credentials": {"httpHeaderAuth": {"id": "recla-resend-api", "name": "Recla Resend API"}}},
        {"parameters": {"jsCode": OZET_JS}, "id": "ozet", "name": "Sonuç özeti",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1740, 300]},
        {"parameters": {"operation": "executeQuery", "query": UYARI_SQL,
                        "options": {"queryReplacement": "={{ [ $json.notify_ok === true, $json.owner_id || '', $json.uyari ] }}"}},
         "id": "uyari", "name": "Bildirim düştüyse iz", "type": "n8n-nodes-base.postgres",
         "typeVersion": 2.4, "position": [1960, 300], "credentials": pg},
        {"parameters": {"respondWith": "json", "responseBody": "={{ JSON.stringify($('Sonuç özeti').first().json.yanit) }}",
                        "options": {"responseCode": 200}},
         "id": "respond-ok", "name": "Respond OK", "type": "n8n-nodes-base.respondToWebhook",
         "typeVersion": 1, "position": [2180, 300]},
    ]

    def bag(hedef):
        return {"main": [[{"node": hedef, "type": "main", "index": 0}]]}
    baglar = {
        "Webhook POST /insider-test": bag("Kapı: anahtar + alan + günlük tavan"),
        "Kapı: anahtar + alan + günlük tavan": bag("Geçerli mi?"),
        "Geçerli mi?": {"main": [[{"node": "events: insider satırı", "type": "main", "index": 0}],
                                 [{"node": "Respond: reddedildi", "type": "main", "index": 0}]]},
        "events: insider satırı": bag("Bildirim metni"),
        "Bildirim metni": bag("Bildirim gerekli mi?"),
        "Bildirim gerekli mi?": {"main": [[{"node": "hello@ bildirimi (Resend)", "type": "main", "index": 0}],
                                          [{"node": "Sonuç özeti", "type": "main", "index": 0}]]},
        "hello@ bildirimi (Resend)": bag("Sonuç özeti"),
        "Sonuç özeti": bag("Bildirim düştüyse iz"),
        "Bildirim düştüyse iz": bag("Respond OK"),
    }
    akis = {
        "name": AKIS_ADI,
        "description": "recla.app/insider-test: iki seçenekli çevrimiçi insider incelemesi. Vercel /api/insider → bu webhook → "
                       "events (insider.yanit · insider.kazma) + hello@recla.app bildirimi. Üretici tools/kur/kur_insider.py.",
        "nodes": dugumler,
        "connections": baglar,
        # Yürütme SAKLANMAZ: webhook çıktısı x-recla-secret başlığını düz metin taşıyordu (2. tur, exec #387).
        # Hata ve elle koşulan yürütmeler de SAKLANMAZ: webhook düğümünün çıktısı başlıkları (x-recla-secret) taşır
        # (öz-denetim 8. tur D8-4). Hata ayrıntısı Vercel günlüğünde (insider: n8n HTTP …) ve sayfada 502.
        "settings": {"executionOrder": "v1", "saveManualExecutions": False, "saveDataSuccessExecution": "none",
                     "saveDataErrorExecution": "none"},
        "tags": [],
        "active": False,
    }
    return json.dumps(akis, ensure_ascii=False, indent=2) + "\n"


# ── uç tablosu yaması ─────────────────────────────────────────────────────────
BLOK = re.compile(r"/\*@@TESTLER\*/.*?/\*TESTLER@@\*/", re.S)


def uc_bas(testler):
    kaynak = UC.read_text(encoding="utf-8")
    if len(BLOK.findall(kaynak)) != 1:
        raise KapiDurdu("api/insider.js içinde tek bir /*@@TESTLER*/…/*TESTLER@@*/ bloğu olmalı")
    if "N8N_ZAMAN_ASIMI_MS = %d;" % UC_ZAMAN_ASIMI_MS not in kaynak:
        raise KapiDurdu("api/insider.js zaman aşımı %d ms değil: bildirim düğümü (%d ms) bundan kısa kalmalı"
                        % (UC_ZAMAN_ASIMI_MS, BILDIRIM_ZAMAN_ASIMI_MS))
    return BLOK.sub(lambda _m: "/*@@TESTLER*/" + uc_tablosu(testler) + "/*TESTLER@@*/", kaynak)


# ── kapılar ──────────────────────────────────────────────────────────────────
def katla(t):
    """Recla/CLAUDE.md §2: karşılaştırma uzayı. İ I i ı → i, aksan silinir."""
    t = t.replace("İ", "i").replace("I", "i").replace("ı", "i").lower()
    t = unicodedata.normalize("NFKD", t)
    return "".join(c for c in t if not unicodedata.combining(c))


def kelimeler(t):
    return re.findall(r"[^\W\d_]+", katla(t))


YASAK_AD = re.compile(r"(?i)kamp[üu]s|\bTRW\b|The Real World|\bDojo\b|cheatsheet|puzzle|bulmaca|\bCIA\b|profes[öo]r|professor|\bTate\b|Tristan|Andrew")
KISI = re.compile(r"(?i)özgür|ozgur|yusuf|askon|zaim|hocam?\b|\bcarol\b|\bmegan\b|\blinda\b")
FIYAT = re.compile(r"[$€£₺]|\bTL\b|\bUSD\b|fiyat|\bprice")
BIZ_TR = {"biz", "bize", "bizi", "bizim", "bizden", "bizde", "bizimle", "bizce", "bizler"}
BIZ_EN = {"we", "our", "ours", "us"}
# Gayriresmî hitap (2. tur: sayfada 22 "sen" biçimi vardı, kartlar "siz" diyordu). Katlanmış tam sözcükler;
# gövde değil tam sözcük, çünkü "seçimin ardından" gibi resmî metinde de geçen biçimler listeye ALINMADI.
# "iste" ("iste!") listede YOK: katlanınca "işte" ile aynı olur. 2. tekil emir kipleri de listede (öz-denetim 8. tur
# D8-1: açılan talimat "küçült · çalışma · aç" diyordu, liste emir kiplerini kapsamadığı için kapı yanlış yeşil yaktı).
# Düğmeler de emir kipi taşımaz ("Kapat" → "Tamam", "Bitir" → "Devam").
SEN_TR = {"sen", "sana", "seni", "senin", "senden", "sende", "seninle", "olsan", "secerdin", "sectin", "soylemen",
          "dokundugun", "yazdiysan", "yazdigin", "hangisisin", "kelimelerinle", "rolun", "dene", "birak", "dusun",
          "yazma", "sectigin", "kucult", "kapat", "bitir", "yap", "sec", "ac", "yaz", "oku", "bak", "sor", "gonder"}
# Tek başına belirsiz olan biçimler ("çalışma" ad da olur) katlanmış ifade olarak aranır.
SEN_IFADE = ["kapatmaya calisma,", "calisma, yalniz"]


def gorunen_metinler(testler):
    """Ziyaretçinin görebileceği her metin: arayüz sözlüğü + testlerin sayfaya basılan alanları.
    Dönüş: (tr, en, soz) · soz = birebir kaynak alıntıları (noktalamaları korunur, 12 §3)."""
    tr, en, soz = [], [], []
    for a, (x, y) in M.items():
        tr.append(x)
        en.append(y)
    for t in testler:
        v = sayfa_verisi(t)
        for alan in ("giris", "soru", "sahne", "fark"):
            if v.get(alan + "_tr"):
                tr.append(v[alan + "_tr"])
                en.append(v[alan + "_en"])
        for x in v.get("secenekler", []):
            for alan in ("metin", "alt"):
                tr.extend(x.get(alan + "_tr", []))
                en.extend(x.get(alan + "_en", []))
            for alan in ("cip", "acilan_talimat"):
                if x.get(alan + "_tr"):
                    tr.append(x[alan + "_tr"])
                    en.append(x[alan + "_en"])
        for d in v["iz"] + v["turetilen"]:
            tr.append(d["tr"])
            en.append(d["en"])
        soz.extend(d["soz"] for d in v["iz"])
    return [x for x in tr if x], [x for x in en if x], soz


def kapilar(html, uc, akis, testler):
    sonuc = {}
    em = html.count("—") + html.lower().count("\\u2014") + html.count("&mdash;")
    em += uc.count("—") + akis.count("—")
    sonuc["em dash"] = em
    tr, en, soz = gorunen_metinler(testler)
    ders = [w for x in tr for w in kelimeler(x) if w.startswith("ders")]
    ders += [w for x in en + soz for w in kelimeler(x) if w.startswith("lesson")]
    sonuc["'ders' / 'lesson' (görünen)"] = len(ders)
    sonuc["kaynak özel adı"] = len(YASAK_AD.findall(html))
    sonuc["kişi adı"] = len(KISI.findall(html))
    biz = [w for x in tr for w in kelimeler(x) if w in BIZ_TR or w.endswith("yoruz") or w.endswith(("acagiz", "ecegiz"))]
    biz += [w for x in en for w in re.findall(r"[a-z']+", x.lower()) if w in BIZ_EN]
    sonuc["'biz' dili"] = len(biz)
    sen = [w for x in tr for w in kelimeler(x) if w in SEN_TR]
    sen += [i for x in tr for i in SEN_IFADE if i in katla(x)]
    sonuc["'sen' hitabı"] = len(sen)
    sonuc["fiyat"] = len([x for x in tr + en + soz if FIYAT.search(x)])
    sonuc["h1"] = len(re.findall(r"<h1[\s>]", html))
    sonuc["noindex"] = 1 if '<meta name="robots" content="noindex,nofollow">' in html else 0
    stil = "".join(re.findall(r"<style[^>]*>(.*?)</style>", html, re.S))
    sonuc["CSS '#' satırı"] = len([l for l in stil.split("\n") if re.match(r"\s*#\s", l)])
    sonuc["'@@' yer tutucu"] = html.count("@@") + akis.count("@@")
    sonuc["TR/EN eksik anahtar"] = len([a for a, v in M.items() if len(v) != 2 or not v[0] or not v[1]])
    # Kimlikler: sayfada anılan her kimlik bir kart dosyasına gitmeli (SJ9l98kf: iz uydurulmaz).
    if not KARTLAR.is_dir():
        raise KapiDurdu("kart dizini okunamadı: %s (RECLA_OLCUM_KOK)" % KARTLAR)
    kimlikler = set()
    for t in testler:
        kimlikler.update(d["kimlik"] for d in t["dersler"])
        kimlikler.update(x["kimlik"] for x in t.get("secenekler", []) if x.get("kimlik"))
    kayip = sorted(i for i in kimlikler if not list(KARTLAR.glob("*/%s.md" % i)))
    sonuc["kartı olmayan kimlik"] = len(kayip)

    # Birebir alıntı kartın kendisinde geçmeli (uydurma alıntı yok). Karşılaştırma boşluk/tırnak katlanmış.
    def duz(x):
        return re.sub(r"[\s\"'“”‘’>\\]+", " ", x).strip().lower()
    alintisiz = []
    for t in testler:
        for d in t["dersler"]:
            kart = list(KARTLAR.glob("*/%s.md" % d["kimlik"]))
            if kart and duz(d["soz"]) not in duz(kart[0].read_text(encoding="utf-8")):
                alintisiz.append(d["kimlik"])
    sonuc["kartta bulunmayan alıntı"] = len(alintisiz)
    sonuc["_kimlik_sayisi"] = len(kimlikler)
    beklenen = {"h1": 1, "noindex": 1}
    kotu = [(a, v) for a, v in sonuc.items() if not a.startswith("_") and v != beklenen.get(a, 0)]
    if kotu:
        ek = (" · kayıp kimlik: %s" % kayip) if kayip else ""
        ek += (" · alıntısız: %s" % sorted(set(alintisiz))) if alintisiz else ""
        ek += (" · 'ders': %s" % ders[:5]) if ders else ""
        ek += (" · 'biz': %s" % biz[:5]) if biz else ""
        ek += (" · 'sen': %s" % sen[:8]) if sen else ""
        raise KapiDurdu("KAPI KALDI, hiçbir şey yazılmadı: %s%s" % (kotu, ek))
    return sonuc


# ── sınama (ağsız, node) ──────────────────────────────────────────────────────
SINA_JS = r"""
'use strict';
const assert = require('assert');
const http = require('http');
const path = require('path');
const DEPO = process.argv[2];
const AYAR = JSON.parse(process.argv[3]);
const akis = require(path.join(DEPO, 'n8n-workflows', 'insider-test.json'));
const uc = require(path.join(DEPO, 'api', 'insider.js'));
let gecti = 0, kaldi = 0;
async function t(ad, f) {
  try { await f(); gecti++; console.log('  ✓ ' + ad); }
  catch (e) { kaldi++; console.log('  ✗ ' + ad + ' · ' + (e && e.message)); }
}
const iyi = { tur: 'secim', test: 'sinama', secim: 'A', sira: 'BA', sure_ms: 4200, rol: 'isletme', k: 'sinama',
  dil: 'tr', duzen: 'alt-alta', cip: ['A'], atama: 'baglanti', yanit_no: '0123456789ab' };
const kazma = { tur: 'kazma', test: 'sinama', secim: 'A', yanit_no: '0123456789ab', soru: 'neden', metin: 'kısa ve net', k: 'sinama', dil: 'tr' };
function yeni(ek, taban) { return Object.assign({}, taban || iyi, ek || {}); }
function istek(govde, ek) {
  ek = ek || {};
  return { method: ek.method || 'POST', headers: Object.assign({ 'content-type': 'application/json', host: 'recla.app', 'x-forwarded-for': ek.ip || '10.0.0.1', 'user-agent': 'sina' }, ek.headers || {}), body: govde, socket: {} };
}
function cevap() {
  const r = { statusCode: 0, h: {}, govde: '' };
  r.setHeader = (a, b) => { r.h[a.toLowerCase()] = b; };
  r.end = (g) => { r.govde = g; r.j = JSON.parse(g || '{}'); };
  return r;
}
async function sahte(kod, govde, f) {
  const s = http.createServer((q, r) => {
    let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
      s.son = { h: q.headers, b: JSON.parse(b || '{}') };
      r.statusCode = kod; r.setHeader('content-type', 'application/json'); r.end(typeof govde === 'string' ? govde : JSON.stringify(govde));
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:' + s.address().port + '/webhook/insider-test';
  try { await f(s); } finally { s.close(); }
}
function dugum(ad) { const n = akis.nodes.find((x) => x.name === ad); assert(n, 'düğüm yok: ' + ad); return n; }
function kodKos(ad, girdi, onceki) {
  const kod = dugum(ad).parameters.jsCode;
  const S = girdi.S || {};
  const f = new Function('$json', '$getWorkflowStaticData', '$', kod);
  return f(girdi.json, () => S, (n) => ({ first: () => ({ json: onceki[n] }) }));
}
const KAPI = 'Kapı: anahtar + alan + günlük tavan';

(async () => {
  console.log('uç · doğrulama');
  await t('geçerli seçim kabul', () => { const d = uc.dogrula(iyi); assert.strictEqual(d.ok, true, JSON.stringify(d.hatalar)); assert.strictEqual(d.veri.secim_ad, 'kurgusal kart A'); assert.strictEqual(d.veri.sinama, true); });
  await t('fişin alanları tam: test · secim · sol_sag_sirasi · sure_ms · rol · neden · k · oturum_ozeti', () => {
    const v = uc.dogrula(iyi).veri;
    ['test', 'secim', 'sol_sag_sirasi', 'sure_ms', 'rol', 'neden', 'k', 'oturum_ozeti'].forEach((a) => assert(a in v, a));
    assert.deepStrictEqual(Object.keys(v.oturum_ozeti).sort(), ['cip_acilan', 'dil', 'duzen', 'sira_kaynagi']);
    assert.strictEqual(v.oturum_ozeti.sira_kaynagi, 'baglanti'); assert.strictEqual(v.yanit_no, '0123456789ab'); assert.strictEqual(v.neden, '');
  });
  await t('geçerli kazma kabul, alanlar: soru · metin · yanit_no', () => { const d = uc.dogrula(kazma); assert.strictEqual(d.ok, true, JSON.stringify(d.hatalar)); assert.deepStrictEqual(Object.keys(d.veri).sort(), ['dil', 'k', 'metin', 'secim', 'secim_ad', 'sinama', 'soru', 'test', 'test_surum', 'tur', 'yanit_no']); });
  await t('bilinmeyen tür 400', () => assert.strictEqual(uc.dogrula(yeni({ tur: 'oy' })).ok, false));
  await t('türsüz gövde 400', () => { const g = yeni(); delete g.tur; assert.strictEqual(uc.dogrula(g).ok, false); });
  await t('yanıt no yoksa ya da bozuksa 400', () => { assert.strictEqual(uc.dogrula(yeni({ yanit_no: '' })).ok, false); assert.strictEqual(uc.dogrula(yeni({ yanit_no: 'xyz' })).ok, false); });
  await t('kazma: boş cümle 400', () => assert.strictEqual(uc.dogrula(yeni({ metin: '   ' }, kazma)).ok, false));
  await t('kazma: bilinmeyen soru 400', () => assert.strictEqual(uc.dogrula(yeni({ soru: 'puan' }, kazma)).ok, false));
  await t('kazma: e-posta ve telefon silinir', () => { const v = uc.dogrula(yeni({ metin: 'bana ali@ornek.com ya da 0535 207 26 06 yazın' }, kazma)).veri; assert(!/ornek|0535/.test(v.metin), v.metin); });
  await t('kazma: 200 karaktere kesilir, 400+ reddedilir', () => { assert.strictEqual(uc.dogrula(yeni({ metin: 'a'.repeat(300) }, kazma)).veri.metin.length, 200); assert.strictEqual(uc.dogrula(yeni({ metin: 'a'.repeat(401) }, kazma)).ok, false); });
  await t('bilinmeyen test 400', () => assert.strictEqual(uc.dogrula(yeni({ test: 'yok' })).ok, false));
  await t('bilinmeyen seçim', () => assert.strictEqual(uc.dogrula(yeni({ secim: 'C' })).ok, false));
  await t('bozuk sıra', () => assert.strictEqual(uc.dogrula(yeni({ sira: 'AA' })).ok, false));
  await t('eksi süre', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: -1 })).ok, false));
  await t('bir günü aşan süre', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: 86400001 })).ok, false));
  await t('açık kalmış sekme (2 saat) kabul', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: 7200000 })).ok, true));
  await t('bilinmeyen rol', () => assert.strictEqual(uc.dogrula(yeni({ rol: 'patron' })).ok, false));
  await t('bozuk k atılır, seçim reddedilmez', () => { const d = uc.dogrula(yeni({ k: 'Ali Veli!' })); assert.strictEqual(d.ok, true); assert.strictEqual(d.veri.k, ''); });
  await t('yayındaki testler uç tablosunda', () => assert.deepStrictEqual(Object.keys(uc.TESTLER).sort(), ['mekanizma-adi', 'sinama']));
  await t('mekanizma-adi v2 harfleri: A = kaynak izi · B = usta talimatı', () => { const s = uc.TESTLER['mekanizma-adi']; assert.strictEqual(s.surum, 2); assert.strictEqual(s.secenekler.A, 'kaynak izi'); assert.strictEqual(s.secenekler.B, 'usta talimatı'); });
  await t('çip listesi seçeneklerle süzülür', () => assert.deepStrictEqual(uc.dogrula(yeni({ cip: ['A', 'Z', 'A'] })).veri.oturum_ozeti.cip_acilan, ['A']));
  await t('bozuk düzen ve sıra kaynağı düşer; sayfanın saymadığı alanlar kayda girmez', () => { const o = uc.dogrula(yeni({ duzen: 'yamuk', atama: 'hile', onceki: 3, kanal: 'ayrilis' })).veri.oturum_ozeti; assert.strictEqual(o.duzen, 'bilinmiyor'); assert.strictEqual(o.sira_kaynagi, 'bilinmiyor'); assert.deepStrictEqual(Object.keys(o).sort(), ['cip_acilan', 'dil', 'duzen', 'sira_kaynagi']); });

  console.log('uç · istek');
  process.env.TESHIS_WEBHOOK_SECRET = 'sina-anahtari';
  await t('GET 405', async () => { const r = cevap(); await uc(istek(iyi, { method: 'GET' }), r); assert.strictEqual(r.statusCode, 405); });
  await t('içerik tipi 415', async () => { const r = cevap(); await uc(istek(iyi, { headers: { 'content-type': 'text/plain' } }), r); assert.strictEqual(r.statusCode, 415); });
  await t('yabancı origin 403', async () => { const r = cevap(); await uc(istek(iyi, { headers: { origin: 'https://kotu.example' } }), r); assert.strictEqual(r.statusCode, 403); });
  await t('bozuk JSON 400 body', async () => { const r = cevap(); await uc(istek('{bozuk', { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 400); assert.strictEqual(r.j.reason, 'body'); });
  await t('Vercel gövde ayrıştırıcısı fırlatırsa 400 body', async () => { const q = istek(iyi, { ip: '10.0.0.2' }); Object.defineProperty(q, 'body', { get() { throw new Error('Invalid JSON'); } }); const r = cevap(); await uc(q, r); assert.strictEqual(r.statusCode, 400); assert.strictEqual(r.j.reason, 'body'); });
  await t('boş gövde ({}: Vercel gövdesiz POST\'u böyle veriyor) 400 body, hız sayacına girmez', async () => {
    let son = null; for (let i = 0; i < 14; i++) { const r = cevap(); await uc(istek({}, { ip: '10.0.0.20' }), r); son = r; }
    assert.strictEqual(son.statusCode, 400); assert.strictEqual(son.j.reason, 'body');
    const r2 = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.0.0.20' }), r2); assert.strictEqual(r2.statusCode, 200, 'boş gövdeler sayaca girmiş');
  });
  await t('4 KB üstü 413', async () => { const r = cevap(); await uc(istek(JSON.stringify(yeni({ x: 'a'.repeat(5000) })), { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 413); });
  await t('alan hatası 400 validation', async () => { const r = cevap(); await uc(istek(yeni({ test: 'yok' }), { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 400); assert.strictEqual(r.j.reason, 'validation'); });
  await t('bal küpü: iletilmez', async () => { const r = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.0.0.3' }), r); assert.strictEqual(r.j.dropped, true); });
  await t('anahtar yoksa 500 config (sessiz başarı yok)', async () => {
    const eski = process.env.TESHIS_WEBHOOK_SECRET; delete process.env.TESHIS_WEBHOOK_SECRET;
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.4' }), r); process.env.TESHIS_WEBHOOK_SECRET = eski;
    assert.strictEqual(r.statusCode, 500); assert.strictEqual(r.j.reason, 'config');
  });
  await t('n8n ok + event_id → 200; IP ve IP özeti gitmez; sonuç ziyaretçiye gitmez', () => sahte(200, { ok: true, event_id: 7, notify: { sent: true, provider_id: 're_1' } }, async (s) => {
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.5' }), r);
    assert.strictEqual(r.statusCode, 200); assert.strictEqual(r.j.ok, true);
    assert.strictEqual(s.son.h['x-recla-secret'], 'sina-anahtari');
    const g = JSON.stringify(s.son.b);
    assert(!g.includes('10.0.0.5'), 'IP n8n gövdesine sızdı');
    assert(!/ip_hash|ip_ozet/.test(g), 'IP özeti gitmemeli');
    assert.strictEqual(s.son.b.tur, 'secim'); assert.strictEqual(s.son.b.sol_sag_sirasi, 'BA'); assert.strictEqual(s.son.b.k, 'sinama');
    assert.deepStrictEqual(s.son.b.oturum_ozeti.cip_acilan, ['A']); assert.strictEqual(s.son.b.oturum_ozeti.sira_kaynagi, 'baglanti');
    assert(!('event_id' in r.j) && !('notify' in r.j), 'kayıt no / bildirim ziyaretçiye gitmemeli');
  }));
  await t('kazma n8n\'e gider: tur · soru · metin · yanit_no', () => sahte(200, { ok: true, event_id: 9 }, async (s) => {
    const r = cevap(); await uc(istek(kazma, { ip: '10.0.0.15' }), r); assert.strictEqual(r.statusCode, 200);
    assert.strictEqual(s.son.b.tur, 'kazma'); assert.strictEqual(s.son.b.soru, 'neden'); assert.strictEqual(s.son.b.metin, 'kısa ve net'); assert.strictEqual(s.son.b.yanit_no, '0123456789ab');
  }));
  await t('n8n "tekrar" (aynı yanıt no) → yine 200', () => sahte(200, { ok: true, event_id: 7, tekrar: true, notify: { sent: false, atlandi: true } }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.16' }), r); assert.strictEqual(r.statusCode, 200); }));
  await t('n8n 2xx ama boş gövde → 502', () => sahte(200, '', async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.6' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n ok ama event_id yok → 502', () => sahte(200, { ok: true }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.6' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n 500 → 502', () => sahte(500, { message: 'Error in workflow' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.7' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n 404 (akış kapalı) → 502', () => sahte(404, { message: 'not registered' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.7' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n günlük tavanı → 429 rate_total (IP sınırından ayrı)', () => sahte(429, { ok: false, reason: 'rate_total' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.8' }), r); assert.strictEqual(r.statusCode, 429); assert.strictEqual(r.j.reason, 'rate_total'); }));
  await t('n8n erişilemez → 502', async () => {
    process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:9/webhook/insider-test';
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.9' }), r); assert.strictEqual(r.statusCode, 502);
  });
  await t('bal küpü de hız sayacına girer: 13. bal küpü isteği 429 rate', async () => {
    let son = null; for (let i = 0; i < 13; i++) { const r = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.8.8.8' }), r); son = r; }
    assert.strictEqual(son.statusCode, 429); assert.strictEqual(son.j.reason, 'rate');
  });
  await t('n8n yükünde sayfa adresi yok, yalnız submitted_at', () => sahte(200, { ok: true, event_id: 8 }, async (s) => {
    const r = cevap(); await uc(istek(Object.assign(yeni(), { kaynak: 'https://kotu.example/x' }), { ip: '10.0.1.5' }), r);
    assert.deepStrictEqual(Object.keys(s.son.b.meta), ['submitted_at']); assert(!JSON.stringify(s.son.b).includes('kotu.example'));
  }));
  await t('IP hız sınırı: 13. istek 429', async () => {
    process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:9/x';
    let son = 0; for (let i = 0; i < 13; i++) { const r = cevap(); await uc(istek(iyi, { ip: '10.9.9.9' }), r); son = r.statusCode; }
    assert.strictEqual(son, 429);
  });
  await t('tek IP günde 60 isteği aşamaz (ortak 500 tavanını dolduramaz)', async () => {
    const gercek = Date.now; let saat = gercek();
    Date.now = () => saat;
    try {
      let kabul = 0;
      for (let i = 0; i < 80; i++) { saat += 11 * 60 * 1000; const r = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.7.7.7' }), r); if (r.statusCode === 200) kabul++; }
      assert(kabul <= 60, 'kabul ' + kabul);
      assert(kabul >= 59, 'günlük pencere erken kapandı: ' + kabul);
    } finally { Date.now = gercek; }
  });

  console.log('n8n · kod düğümleri');
  const d0 = uc.dogrula(iyi).veri;
  const yuk = Object.assign({}, d0, { meta: { submitted_at: '2026-09-23T00:00:00Z' } });
  const yukK = Object.assign({}, uc.dogrula(kazma).veri, { meta: { submitted_at: '2026-09-23T00:00:00Z' } });
  await t('kapı: seçim → insider.yanit, payload fişin alanlarıyla', () => {
    const o = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk } })[0].json;
    assert.strictEqual(o.ok, true); assert.strictEqual(o.tip, 'insider.yanit');
    assert.deepStrictEqual(Object.keys(o.payload).sort(), ['k', 'neden', 'oturum_ozeti', 'rol', 'secim', 'secim_ad', 'sinama', 'sol_sag_sirasi', 'submitted_at', 'sure_ms', 'test', 'test_surum', 'tur', 'workflow', 'yanit_no']);
    assert.strictEqual(o.payload.oturum_ozeti.duzen, 'alt-alta'); assert.strictEqual(o.payload.oturum_ozeti.sira_kaynagi, 'baglanti'); assert.strictEqual(o.payload.sinama, true);
  });
  await t('kapı: kazma → insider.kazma', () => {
    const o = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yukK } })[0].json;
    assert.strictEqual(o.ok, true); assert.strictEqual(o.tip, 'insider.kazma');
    assert.deepStrictEqual(Object.keys(o.payload).sort(), ['dil', 'k', 'metin', 'secim', 'secim_ad', 'sinama', 'soru', 'submitted_at', 'test', 'test_surum', 'tur', 'workflow', 'yanit_no']);
  });
  await t('kapı: anahtarsız 401', () => assert.strictEqual(kodKos(KAPI, { json: { headers: {}, body: yuk } })[0].json.code, 401));
  await t('kapı: bozuk seçim 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { secim: 'Z' }) } })[0].json.code, 400));
  await t('kapı: yanıt no yoksa 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { yanit_no: '' }) } })[0].json.code, 400));
  await t('kapı: boş kazma 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yukK, { metin: '' }) } })[0].json.code, 400));
  await t('kapı: oturum özeti yoksa 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { oturum_ozeti: null }) } })[0].json.code, 400));
  await t('kapı: günlük tavan 429 rate_total', () => { const S = { gun: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }), toplam: 99999 }; const o = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk }, S })[0].json; assert.strictEqual(o.code, 429); assert.strictEqual(o.reason, 'rate_total'); });
  const kapiCikti = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk } })[0].json;
  const kapiCiktiK = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yukK } })[0].json;
  await t('bildirim: konu "Insider yanıtı · <test> · <seçim>", alıcı hello@, yeni satırda gönder', () => {
    const o = kodKos('Bildirim metni', { json: { event_id: 41, yeni: true, owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: kapiCikti })[0].json;
    assert.strictEqual(o.bildirim_payload.subject, 'Insider yanıtı · sinama · A');
    assert.deepStrictEqual(o.bildirim_payload.to, ['hello@recla.app']); assert.strictEqual(o.gonder, true);
    assert(/SINAMA/.test(o.bildirim_payload.text) && /events #41/.test(o.bildirim_payload.text) && /solda\/üstte B/.test(o.bildirim_payload.text) && /bağlantıdan/.test(o.bildirim_payload.text) && /Yanıt no: 0123456789ab/.test(o.bildirim_payload.text));
  });
  await t('bildirim: kazma cevabı birebir, aynı konu', () => {
    const o = kodKos('Bildirim metni', { json: { event_id: 42, yeni: 't', owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: kapiCiktiK })[0].json;
    assert.strictEqual(o.bildirim_payload.subject, 'Insider yanıtı · sinama · A'); assert(/"Neden\?" cevabı \(birebir\): "kısa ve net"/.test(o.bildirim_payload.text), o.bildirim_payload.text);
    assert(/insider\.kazma/.test(o.bildirim_payload.text)); assert.strictEqual(o.gonder, true);
  });
  await t('bildirim: tekrar gelen cevap (yeni=false) → gönderme', () => {
    const o = kodKos('Bildirim metni', { json: { event_id: 41, yeni: false, owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: kapiCikti })[0].json;
    assert.strictEqual(o.gonder, false);
  });
  await t('bildirim: EN cevabı ayrı sayılır notu', () => {
    const en = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { oturum_ozeti: Object.assign({}, yuk.oturum_ozeti, { dil: 'en' }) }) } })[0].json;
    const o = kodKos('Bildirim metni', { json: { event_id: 42, yeni: true, owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: en })[0].json;
    assert(/ayrı sayılır/.test(o.bildirim_payload.text));
  });
  await t('bildirim: satır yoksa HATA (sessiz başarı yok)', () => assert.throws(() => kodKos('Bildirim metni', { json: { event_id: null } }, { [KAPI]: kapiCikti })));
  await t('özet: Resend id → sent', () => { const o = kodKos('Sonuç özeti', { json: { id: 're_1' } }, { 'Bildirim metni': { event_id: 41, owner_id: 'u', test: 'sinama', secim: 'A', gonder: true } })[0].json; assert.strictEqual(o.yanit.notify.sent, true); assert.strictEqual(o.yanit.ok, true); assert.strictEqual(o.yanit.event_id, 41); assert.strictEqual(o.notify_ok, true); });
  await t('özet: Resend hatası → sent:false, satır yine ok, uyarı yazılır', () => { const o = kodKos('Sonuç özeti', { json: { message: 'bad' } }, { 'Bildirim metni': { event_id: 41, owner_id: '', test: 'sinama', secim: 'A', gonder: true } })[0].json; assert.strictEqual(o.yanit.notify.sent, false); assert.strictEqual(o.notify_ok, false); });
  await t('özet: tekrar → bildirim atlandı, uyarı YAZILMAZ, yanıt tekrar:true', () => { const o = kodKos('Sonuç özeti', { json: { bildirim_payload: {} } }, { 'Bildirim metni': { event_id: 41, owner_id: 'u', test: 'sinama', secim: 'A', gonder: false } })[0].json; assert.strictEqual(o.yanit.notify.atlandi, true); assert.strictEqual(o.notify_ok, true); assert.strictEqual(o.yanit.tekrar, true); });
  await t('respondToWebhook responseCode options altında (22 Eyl dersi)', () => { akis.nodes.filter((n) => n.type.endsWith('respondToWebhook')).forEach((n) => { assert(!('responseCode' in n.parameters), n.name); assert('responseCode' in n.parameters.options, n.name); }); });
  await t('Resend düğümü onError continueRegularOutput', () => assert.strictEqual(dugum('hello@ bildirimi (Resend)').onError, 'continueRegularOutput'));
  await t('Resend zaman aşımı uçunkinden kısa (' + AYAR.bildirim + ' < ' + AYAR.uc + ' ms)', () => { const z = dugum('hello@ bildirimi (Resend)').parameters.options.timeout; assert(z === AYAR.bildirim && z < AYAR.uc, z); });
  await t('hiçbir yürütme saklanmaz (başarılı · hatalı · elle): anahtar yürütme kaydına düşmez', () => { assert.strictEqual(akis.settings.saveDataSuccessExecution, 'none'); assert.strictEqual(akis.settings.saveDataErrorExecution, 'none'); assert.strictEqual(akis.settings.saveManualExecutions, false); });
  await t('bildirim yalnız "Bildirim gerekli mi?" doğruysa: yanlış kolu Resend\'i atlar', () => { const c = akis.connections['Bildirim gerekli mi?'].main; assert.strictEqual(c[0][0].node, 'hello@ bildirimi (Resend)'); assert.strictEqual(c[1][0].node, 'Sonuç özeti'); });
  await t('şema değişikliği yok: SQL yalnız okur ve log_event çağırır', () => { akis.nodes.filter((n) => n.type.endsWith('postgres')).forEach((n) => { assert(!/\b(create|alter|drop|insert|update|delete|truncate)\b/i.test(n.parameters.query.replace(/--.*$/gm, '')), n.name); }); });
  await t('çift satır kapısı: SQL aynı tip + yanit_no + soru varsa log_event çağırmaz', () => { const q = dugum('events: insider satırı').parameters.query; assert(/payload->>'yanit_no'/.test(q) && /case when \(select id from v\) is not null/.test(q) && /as yeni/.test(q)); });
  console.log('\nsınama: ' + gecti + ' geçti · ' + kaldi + ' kaldı');
  process.exit(kaldi ? 1 : 0);
})();
"""


# ── tarayıcı kapısı (Playwright, yerel sunucu, ağsız) ─────────────────────────
# Sayfanın akışını gerçek tarayıcıda koşar ve değişmezleri kilitler; kırmızı örnek kapının gerçekten
# durdurduğunu sınar. 2. tur: kapı .dil ile örtüşmeyi ölçmüyordu (× düğmesi %92 örtülüydü), bu yüzden
# her programlı kaydırmadan sonra görünür her dokunma hedefi dil anahtarına karşı ölçülür.
TARAYICI_JS = r"""
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os'); const http = require('http');
const KOK = process.env.ROBOT_NODE_KOK || path.join(os.homedir(), '.robot');
let chromium;
try { ({ chromium } = require(path.join(KOK, 'node_modules', 'playwright'))); }
catch (e) { console.log('ATLANDI: Playwright bulunamadı (' + KOK + ')'); process.exit(3); }
const SAYFA = process.argv[2];
const AYAR = JSON.parse(process.argv[3]);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const katla = (t) => t.replace(/[İIı]/g, 'i').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

function sunucu(html) {
  const govdeler = [];
  const s = http.createServer((q, r) => {
    if (q.url.startsWith('/api/insider')) {
      let b = ''; q.on('data', (c) => (b += c));
      q.on('end', () => { try { govdeler.push(JSON.parse(b)); } catch (_) { govdeler.push({ bozuk: b }); } r.setHeader('content-type', 'application/json'); r.end('{"ok":true,"success":true}'); });
      return;
    }
    r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ s, govdeler, adres: 'http://127.0.0.1:' + s.address().port })));
}

// Görünür her dokunma hedefi: dil anahtarıyla kesişim alanı ve (tam görünüyorsa) ortasında ne var.
const ORTU = () => {
  const d = document.querySelector('.dil').getBoundingClientRect();
  const dlg = document.querySelector('#talimat');
  const kok = dlg && dlg.open ? dlg : document;
  const gorunur = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.disabled && !e.closest('[hidden],[inert]') && r.bottom > 0 && r.top < innerHeight; };
  return [...kok.querySelectorAll('a[href],button,textarea,input:not(.bal)')].filter((e) => !e.closest('.dil') && gorunur(e)).map((e) => {
    const r = e.getBoundingClientRect();
    const alan = Math.max(0, Math.min(r.right, d.right) - Math.max(r.left, d.left)) * Math.max(0, Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top));
    let ortulu = false;
    if (r.top >= 0 && r.bottom <= innerHeight) { const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); ortulu = !(u && (u === e || e.contains(u))); }
    return { e: e.tagName + '.' + e.className + ' ' + (e.textContent || '').trim().slice(0, 18), alan: Math.round(alan), ortulu };
  }).filter((x) => x.alan > 0 || x.ortulu);
};
// Görünür her metin satırı: dil anahtarının altında kalan metin (öz-denetim 8. tur D8-2: kapı yalnız dokunma
// hedefini ölçüyordu; 375'te elle kaydırınca anahtar soru başlığını ve kart satırını kesiyordu). Satır kutuları
// Range ile ölçülür: blok kutusu değil, yazının kendisi.
const METIN_ORTU = () => {
  const dlg = document.querySelector('#talimat'); if (dlg && dlg.open) return [];
  const d = document.querySelector('.dil').getBoundingClientRect();
  const out = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode; const e = n.parentElement;
    if (!n.textContent.trim() || !e || e.closest('.dil,script,style,[hidden],[inert],dialog')) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) {
      if (r.bottom <= 0 || r.top >= innerHeight) continue;
      const a = Math.max(0, Math.min(r.right, d.right) - Math.max(r.left, d.left)) * Math.max(0, Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top));
      if (a > 0) { out.push({ metin: n.textContent.trim().slice(0, 24), alan: Math.round(a) }); break; }
    }
  }
  return out;
};
const OLC = () => {
  const dlg = document.querySelector('#talimat');
  const T = JSON.parse(document.getElementById('insider-testler').textContent).find((t) => t.slug === 'mekanizma-adi');
  const secler = [...document.querySelectorAll('.kartcik .on .sec')].map((b) => { const r = b.getBoundingClientRect(); const u = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 1), innerHeight - 1)); return !!(u && (u === b || b.contains(u))) && r.top >= 0 && r.bottom <= innerHeight; });
  const a = document.activeElement;
  return {
    sira: [...document.querySelectorAll('.kartcik')].map((k) => k.getAttribute('data-secenek')).join(''),
    soru: document.querySelector('[data-soru]').textContent,
    boy: [...document.querySelectorAll('.kartcik .on')].map((x) => Math.round(x.getBoundingClientRect().height)),
    y: Math.round(scrollY), h: document.documentElement.scrollHeight,
    acik: !!(dlg && dlg.open),
    etiket: dlg.querySelector('.gozetim').textContent,
    metin: dlg.querySelector('[data-talimat-metin]').textContent.length,
    adlar: T.secenekler.map((x) => [x.cip_tr.split(' · ')[0], x.cip_en.split(' · ')[0]]).flat(),
    secilebilir: secler,
    odak: { dlgIcinde: !!(a && dlg.contains(a)), cip: !!(a && a.classList.contains('cip')), yuva: a && a.closest('.kartcik') ? a.closest('.kartcik').getAttribute('data-yuva') : null, gizliIcinde: !!(a && a.closest('[aria-hidden="true"],[inert]')) },
  };
};
const gorunurMu = (sec) => { const e = document.querySelector(sec); return !!e && !e.hidden && !e.closest('[hidden]'); };

// Akış iki kolda koşar: 375'te "Neden?" BOŞ bırakılır ("Başka?" yine sorulmalı, onay satırı görünmemeli, istek
// gitmemeli), 1280'de "Neden?" yazılır ("Başka?" boş). Böylece iki kol da her kontrolde sınanır.
async function kos(b, html, g) {
  const { s, govdeler, adres } = await sunucu(html);
  const c = await b.newContext({ viewport: { width: g, height: g < 700 ? 812 : 900 } });
  const p = await c.newPage(); const hata = [];
  p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => hata.push(e.message));
  const kusur = []; const not = { ortu: [], metin_ortu: 0 }; const metinler = [];
  const eks = (ad, kosul) => { if (kosul) kusur.push(ad); };
  const ortu = async (asama) => {
    const o = await p.evaluate(ORTU); if (o.length) kusur.push('dil anahtarı ya da başka bir öğe dokunma hedefini örtüyor (' + asama + '): ' + JSON.stringify(o).slice(0, 300));
    const mt = await p.evaluate(METIN_ORTU); if (mt.length) kusur.push('dil anahtarı metni örtüyor (' + asama + '): ' + JSON.stringify(mt).slice(0, 300));
    not.ortu.push(asama + ' ' + (o.length + mt.length));
  };
  // Elle kaydırma: sayfa 120 px adımlarla baştan sona kaydırılır, her adımda hedef ve metin örtüşmesi ölçülür.
  const elle = async (asama) => {
    const h = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); let say = 0;
    for (let y = 0; y <= h + 119; y += 120) {
      await p.evaluate((yy) => window.scrollTo(0, yy), Math.min(y, h)); await bekle(25);
      const o = await p.evaluate(ORTU); const mt = await p.evaluate(METIN_ORTU); say += o.length + mt.length;
      if (mt.length) { kusur.push('dil anahtarı metni örtüyor (' + asama + ', elle kaydırma y=' + Math.min(y, h) + '): ' + JSON.stringify(mt).slice(0, 200)); break; }
      if (o.length) { kusur.push('dil anahtarı ya da başka bir öğe dokunma hedefini örtüyor (' + asama + ', elle kaydırma y=' + Math.min(y, h) + '): ' + JSON.stringify(o).slice(0, 200)); break; }
    }
    not.ortu.push(asama + ' (elle) ' + say);
  };
  const topla = async () => metinler.push(await p.evaluate(() => document.body.innerText + ' ' + ([...document.querySelectorAll('dialog[open]')].map((d) => d.innerText).join(' '))));
  try {
    await p.goto(adres + '/insider-test?t=mekanizma-adi&k=kapi&s=AB');
    not.adres = await p.evaluate(() => location.pathname + location.search);
    eks('adres çubuğunda t, k ya da s kaldı: ' + not.adres, /[?&](t|k|s)=/.test(not.adres));
    const ilk = await p.evaluate(() => ({ sahneGizli: document.querySelector('.sahne').hidden, rolAlt: Math.max(...[...document.querySelectorAll('[data-rol]')].map((x) => x.getBoundingClientRect().bottom)), h: innerHeight }));
    eks('rol ilk ekranda değil', !(ilk.rolAlt <= ilk.h));
    eks('kartlar rolden önce görünüyor', !ilk.sahneGizli);
    await ortu('giriş'); await topla();
    await p.click('[data-rol="kurum"]');
    await p.waitForFunction(() => !document.querySelector('.kartcik .on').inert, null, { timeout: 5000 }); await bekle(900);
    await ortu('kartlar'); await topla();
    const k0 = await p.evaluate(OLC);
    eks('sıra bağlantıdan gelmedi: ' + k0.sira, k0.sira !== 'AB');
    eks('soru resmî biçim değil: ' + k0.soru, k0.soru !== AYAR.soru);
    await p.click('.kartcik[data-yuva="0"] .on .cip'); await bekle(350);
    const k1 = await p.evaluate(OLC); await ortu('diyalog açık'); await topla();
    eks('diyalog açılmadı', !k1.acik || !k1.metin);
    eks('diyalog etiketi kimliği ya da kartın yerini söylemiyor: ' + k1.etiket, !k1.etiket.includes('O77lZXzD') || !/(üstteki|soldaki)/.test(k1.etiket));
    eks('diyalog etiketi kartın adını yazıyor (ölçülen değişken): ' + k1.etiket, k1.adlar.some((ad) => k1.etiket.includes(ad)));
    eks('diyalog etiketi "talimat" diyor (B ailesinin sözcüğü): ' + k1.etiket, /talimat/i.test(k1.etiket));
    eks('diyalog açılınca odak içeri girmedi', !k1.odak.dlgIcinde);
    eks('diyalog açıkken kart seçilebiliyor ' + JSON.stringify(k1.secilebilir), k1.secilebilir.some(Boolean));
    eks('diyalog sayfayı kaydırdı ' + k0.y + '→' + k1.y, k1.y !== k0.y);
    eks('diyalog kart boyunu değiştirdi ' + k0.boy + '→' + k1.boy, JSON.stringify(k1.boy) !== JSON.stringify(k0.boy));
    // Diyalog açıkken 700 px eşiği geçilir (telefon çevrilir): etiket yeni düzeni söylemeli
    await p.setViewportSize({ width: g < 700 ? 900 : 500, height: 700 }); await bekle(300);
    const donmus = await p.evaluate(OLC);
    eks('düzen değişince etiket bayatladı: "' + donmus.etiket + '"', donmus.etiket === k1.etiket);
    await p.setViewportSize({ width: g, height: g < 700 ? 812 : 900 }); await bekle(300);
    const k1b = await p.evaluate(OLC);
    await p.keyboard.press('Enter'); await bekle(350);
    const k2 = await p.evaluate(OLC);
    eks('Kapat düğmesi kapatmadı', k2.acik);
    eks('kapanınca odak çipe dönmedi ' + JSON.stringify(k2.odak), !k2.odak.cip || k2.odak.yuva !== '0' || k2.odak.gizliIcinde);
    eks('kapanınca sayfa sıçradı ' + k1b.y + '→' + k2.y, k2.y !== k1b.y || k2.h !== k1b.h);
    await p.click('.kartcik[data-yuva="1"] .on .cip'); await bekle(350);
    const k3 = await p.evaluate(OLC);
    eks('ikinci çipte etiket aynı kaldı', k3.etiket === k1b.etiket);
    await p.keyboard.press('Escape'); await bekle(350);
    const k4 = await p.evaluate(OLC);
    eks('Escape kapatmadı ya da odak ikinci çipe dönmedi ' + JSON.stringify(k4.odak), k4.acik || !k4.odak.cip || k4.odak.yuva !== '1');
    await ortu('kartlar, diyalog sonrası');
    await elle('kartlar');
    await p.click('.kartcik[data-yuva="1"] .on .sec');
    await p.waitForSelector('.kazma[data-adim="neden"]:not([hidden])', { timeout: 5000 }); await bekle(900);
    await ortu('neden'); await topla();
    const g1 = govdeler[0] || {};
    eks('seçim gövdesi KVKK listesinden farklı: ' + Object.keys(g1).sort(), JSON.stringify(Object.keys(g1).sort()) !== JSON.stringify(AYAR.secim_anahtar));
    eks('seçim gövdesi yanlış ' + JSON.stringify(g1), g1.tur !== 'secim' || g1.secim !== 'B' || g1.sira !== 'AB' || g1.atama !== 'baglanti' || JSON.stringify(g1.cip) !== '["A","B"]' || g1.k !== 'kapi' || !/^[0-9a-f]{12}$/.test(g1.yanit_no || '') || g1.rol !== 'kurum' || g1.duzen !== (g < 700 ? 'alt-alta' : 'yan-yana'));
    const secildi = await p.evaluate(() => [...document.querySelectorAll('.kartcik')].map((k) => k.className));
    eks('seçilen kart işaretlenmedi ' + secildi, !/secildi/.test(secildi[1]) || !/secilmedi/.test(secildi[0]));
    // Seçimden sonra sekme yenilenir: kalınan adım ("Neden?") geri gelmeli, seçim yeniden istenmemeli.
    await p.reload(); await bekle(700);
    eks('yenilenince "Neden?" adımı kayboldu', !(await p.evaluate(gorunurMu, '.kazma[data-adim="neden"]')) || (await p.evaluate(gorunurMu, '.rol')));
    eks('yenilenince seçilen kart görünmüyor', !(await p.evaluate(() => { const k = document.querySelector('.kartcik.secildi'); return !!k && !k.closest('[hidden]') && k.getAttribute('data-secenek') === 'B' && k.querySelector('.on .isaret').getBoundingClientRect().height > 0; })));
    const nedenMetni = g < 700 ? '' : 'kapı sınaması';
    if (nedenMetni) await p.fill('#neden', nedenMetni);
    await p.click('.kazma[data-adim="neden"] [data-ilerle]');
    await p.waitForFunction(() => !document.querySelector('.kazma[data-adim="baska"]').hidden || !document.querySelector('.son').hidden, null, { timeout: 5000 }); await bekle(900);
    eks('"Başka?" sorulmadı ("Neden?" ' + (nedenMetni ? 'yazılı' : 'boş') + ')', !(await p.evaluate(gorunurMu, '.kazma[data-adim="baska"]')));
    const onay = await p.evaluate(() => { const o = document.querySelector('.kazma[data-adim="baska"] .onay'); return !!o && !o.hidden; });
    eks('"Başka?" üstündeki "Kaydedildi" satırı yanlış (neden ' + (nedenMetni ? 'yazıldı' : 'boş') + ', satır ' + (onay ? 'görünüyor' : 'gizli') + ')', onay !== !!nedenMetni);
    await ortu('başka'); await topla();
    if (nedenMetni) {
      const g2 = govdeler[1] || {};
      eks('kazma gövdesi KVKK listesinden farklı: ' + Object.keys(g2).sort(), JSON.stringify(Object.keys(g2).sort()) !== JSON.stringify(AYAR.kazma_anahtar));
      eks('kazma gövdesi yanlış ' + JSON.stringify(g2), g2.tur !== 'kazma' || g2.soru !== 'neden' || g2.metin !== nedenMetni || g2.yanit_no !== g1.yanit_no || g2.secim !== 'B');
    } else {
      eks('boş "Neden?" istek gönderdi', govdeler.length !== 1);
      await p.fill('#baska', 'kapı sınaması');
    }
    await p.click('.kazma[data-adim="baska"] [data-ilerle]');
    await p.waitForSelector('.son:not([hidden])', { timeout: 5000 }); await bekle(900);
    if (!nedenMetni) {
      const g3 = govdeler[1] || {};
      eks('"Başka?" gövdesi yanlış ' + JSON.stringify(g3), g3.tur !== 'kazma' || g3.soru !== 'baska' || g3.metin !== 'kapı sınaması' || g3.yanit_no !== g1.yanit_no || g3.secim !== 'B');
    }
    eks('istek sayısı ' + govdeler.length + ', beklenen 2 (seçim + tek cümle)', govdeler.length !== 2);
    await ortu('teşekkür'); await topla();
    await elle('teşekkür');
    const iz = await p.evaluate(() => document.querySelectorAll('.iz li').length);
    eks('iz satırı ' + iz + ', beklenen ' + AYAR.iz, iz !== AYAR.iz);
    const duz = katla(metinler.join(' '));
    const sen = [...new Set(duz.split(/[^\p{L}]+/u).filter((w) => AYAR.sen.includes(w)))].concat(AYAR.sen_ifade.filter((x) => new RegExp(x, 'u').test(duz)));
    eks('görünen metinde "sen" hitabı: ' + sen, sen.length > 0);
    not.sen = sen.length;
  } catch (e) { kusur.push('etkileşim engellendi: ' + String(e.message).split('\n')[0]); }
  await c.close(); s.close();
  if (hata.length) kusur.push('sayfa hatası ' + hata.join(' | '));
  return { g, kusur, not };
}
(async () => {
  const b = await chromium.launch();
  const kaynak = fs.readFileSync(SAYFA, 'utf8');
  const sonuc = [];
  for (const g of [320, 375, 900, 1280]) sonuc.push(await kos(b, kaynak, g));
  // Kırmızı örnekler: her biri kapının bir sınamasını tek bir bozulmayla dener; kapı hepsini DURDURMALI.
  const KIRMIZI = [
    ['rol düğmeleri dil anahtarının altında (tek CSS satırı)', (h) => h.replace('</style>', '.rol-secenek{position:fixed!important;top:10px!important;right:12px!important}</style>'), 'dil anahtarı ya da başka bir öğe dokunma hedefini örtüyor'],
    ['dil anahtarı 375\'te sabit (elle kaydırmada metni örter)', (h) => h.replace('@media (max-width:1119px){.dil{position:absolute}}', ''), 'dil anahtarı metni örtüyor'],
    ['diyalog açılınca sayfa kayıyor', (h) => h.replace('durum.acikCip = id; talimatYaz();', 'durum.acikCip = id; talimatYaz(); window.scrollBy(0, 150);'), 'diyalog sayfayı kaydırdı'],
    ['diyalog kipsiz (arka plan seçilebilir)', (h) => h.replace('if (!dlg.open) dlg.showModal();', 'if (!dlg.open) dlg.show();'), 'diyalog açıkken kart seçilebiliyor'],
    // Chrome kipli diyalogda odağı kendisi de geri veriyor; kırmızı örnek bu yüzden iadeyi söküp değil odağı düşürüp sınar.
    ['kapanınca odak düşüyor', (h) => h.replace('if (geri) odakla(geri);', 'if (geri) setTimeout(function(){ document.activeElement.blur(); }, 0);'), 'kapanınca odak çipe dönmedi'],
    ['düzen dinleyicisi sökülmüş', (h) => h.replace("GENIS.addEventListener('change', yeriYaz)", "GENIS.addEventListener('sokuldu', yeriYaz)"), 'düzen değişince etiket bayatladı'],
    ['etiket kartın adını yazıyor', (h) => h.replace("$('[data-talimat-kimlik]', dlg).textContent = x.kimlik;", "$('[data-talimat-kimlik]', dlg).textContent = x.cip_tr;"), 'diyalog etiketi kartın adını yazıyor'],
    ['seçim gövdesinde sayılmayan alan', (h) => h.replace('atama: durum.siraKaynagi, yanit_no: durum.no, web: bal.value }', 'atama: durum.siraKaynagi, yanit_no: durum.no, web: bal.value, ekran: screen.width }'), 'seçim gövdesi KVKK listesinden farklı'],
    ['gayriresmî soru', (h) => h.split(AYAR.soru).join('Şu an birini seçmek zorunda olsan hangisini seçerdin?'), 'soru resmî biçim değil'],
    ['gayriresmî talimat (karar dosyasının ham metni)', (h) => h.split(AYAR.talimat_resmi).join(AYAR.talimat_ham), 'görünen metinde "sen" hitabı'],
    ['"Başka?" yalnız neden yazılınca', (h) => h.replace("var sonraki = ad === 'neden' ? 'baska' : '';", "var sonraki = (ad === 'neden' && metin) ? 'baska' : '';"), '"Başka?" sorulmadı'],
    ['yenilenince adım kayboluyor', (h) => h.replace("if (kalinan === 'neden' || kalinan === 'baska') {\n  durum.secimKayitli", "if (false) {\n  durum.secimKayitli"), 'yenilenince "Neden?" adımı kayboldu'],
    ['yenilenince kartlar gizli kalıyor', (h) => h.replace("$('.sahne').hidden = false;", "$('.sahne').hidden = true;"), 'yenilenince seçilen kart görünmüyor'],
  ];
  const kirmizilar = [];
  for (const [ad, boz, beklenen] of KIRMIZI) {
    const bozuk = boz(kaynak);
    if (bozuk === kaynak) { kirmizilar.push({ ad, durdu: false, not: 'bozulma uygulanamadı (kaynak değişmiş)' }); continue; }
    const kr = await kos(b, bozuk, 375);
    kirmizilar.push({ ad, durdu: kr.kusur.some((m) => m.startsWith(beklenen)) });
  }
  await b.close();
  let kaldi = 0;
  for (const x of sonuc) { console.log((x.kusur.length ? '  ✗ ' : '  ✓ ') + x.g + ' px · adres ' + (x.not.adres || '-') + ' · örtme ' + (x.not.ortu || []).join(', ') + ' · sen ' + x.not.sen + (x.kusur.length ? ' · ' + x.kusur.join(' · ') : '')); kaldi += x.kusur.length ? 1 : 0; }
  for (const x of kirmizilar) console.log((x.durdu ? '  ✓ ' : '  ✗ ') + 'kırmızı örnek (' + x.ad + ') ' + (x.durdu ? 'kapıyı durdurdu' : 'kapıdan GEÇTİ, kapı kör' + (x.not ? ' · ' + x.not : '')));
  const krDurdu = kirmizilar.every((x) => x.durdu);
  console.log('\ntarayıcı kapısı: ' + (kaldi || !krDurdu ? 'KALDI' : 'GEÇTİ') + ' (' + sonuc.length + ' genişlik · ' + kirmizilar.filter((x) => x.durdu).length + '/' + kirmizilar.length + ' kırmızı örnek durdu)');
  process.exit(kaldi || !krDurdu ? 1 : 0);
})().catch((e) => { console.log('HATA ' + e.message); process.exit(1); });
"""

SECIM_ANAHTAR = sorted(["tur", "test", "secim", "sira", "sure_ms", "rol", "k", "dil", "duzen", "cip", "atama", "yanit_no", "web"])
KAZMA_ANAHTAR = sorted(["tur", "test", "secim", "yanit_no", "soru", "metin", "k", "dil", "web"])


def _node(betik, argumanlar, sure):
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "betik.js"
        p.write_text(betik, encoding="utf-8")
        env = dict(os.environ)
        env.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(pathlib.Path.home() / "Library" / "Caches" / "ms-playwright"))
        return subprocess.run(["node", str(p)] + argumanlar, capture_output=True, text=True, timeout=sure, env=env)


def tarayici(testler):
    mek = [t for t in testler if t["slug"] == "mekanizma-adi"]
    iz = len(mek[0]["dersler"]) + len(mek[0].get("turetilen", [])) if mek else 0
    ayar = {"soru": SORU_RESMI_TR, "iz": iz, "sen": sorted(SEN_TR), "sen_ifade": SEN_IFADE,
            "secim_anahtar": SECIM_ANAHTAR, "kazma_anahtar": KAZMA_ANAHTAR,
            "talimat_resmi": mek[0]["acilan_talimat_resmi_tr"]["A"] if mek else "",
            "talimat_ham": mek[0]["secenekler"][0]["acilan_talimat_tr"] if mek else ""}
    r = _node(TARAYICI_JS, [str(SAYFA), json.dumps(ayar, ensure_ascii=False)], 600)
    print(r.stdout.rstrip())
    if r.returncode not in (0, 3):
        print(r.stderr[-1500:])
    return r.returncode


def sina():
    r = _node(SINA_JS, [str(DEPO), json.dumps({"bildirim": BILDIRIM_ZAMAN_ASIMI_MS, "uc": UC_ZAMAN_ASIMI_MS})], 240)
    print(r.stdout.rstrip())
    if r.returncode != 0:
        print(r.stderr[-2000:])
    return r.returncode


def baglanti(testler, arg):
    """Gönderilecek bağlantılar: kartların yeri kişiler arasında DÖNÜŞÜMLÜ (MEKANIZMA-ADI §4.1 · §4.6)."""
    i = arg.index("--baglanti")
    kalan = [a for a in arg[i + 1:] if not a.startswith("--")]
    if len(kalan) < 2:
        raise KapiDurdu("--baglanti <test> <k>...")
    slug, kler = kalan[0], kalan[1:]
    t = [x for x in testler if x["slug"] == slug and not x.get("hazirlaniyor")]
    if not t:
        raise KapiDurdu("hazır test yok: %s" % slug)
    idler = [x["id"] for x in t[0]["secenekler"]]
    siralar = ["".join(idler), "".join(reversed(idler))]
    print("| k | solda/üstte | bağlantı |\n|---|---|---|")
    for n, k in enumerate(kler):
        if not re.match(r"^[a-z0-9][a-z0-9-]{0,23}$", k):
            raise KapiDurdu("k biçimi: %s" % k)
        sira = siralar[n % 2]
        print("| %s | %s | %s?t=%s&k=%s&s=%s |" % (k, sira[0], SAYFA_URL, slug, k, sira))
    return 0


def main():
    arg = sys.argv[1:]
    testler = testleri_oku()
    html = sayfa_bas(testler)
    uc = uc_bas(testler)
    akis = akis_bas()
    sonuc = kapilar(html, uc, akis, testler)
    if "--baglanti" in arg:
        return baglanti(testler, arg)
    if "--og" in arg:
        return og_bas()
    if "--kontrol" in arg:
        fark = [str(p.relative_to(DEPO)) for p, yeni in ((SAYFA, html), (UC, uc), (AKIS, akis))
                if not p.exists() or p.read_text(encoding="utf-8") != yeni]
        fark += og_kontrol()
        kr = kaynak_kirmizi(testler)
        fark += ["kaynak kapısı kör: %s" % ad for ad, durdu in kr if not durdu]
        if fark:
            print("FARK: basılan dosya kaynakla aynı değil: %s · `python3 tools/kur/kur_insider.py` (ve --og) ile yeniden bas" % fark)
            return 1
        print("kontrol: 3 çıktı kaynakla aynı · paylaşım görseli 1200×630, şablonla aynı · kaynak kapısı kırmızı örnek %d/%d durdu · kapılar: %s"
              % (sum(1 for _, d in kr if d), len(kr), json.dumps(sonuc, ensure_ascii=False)))
        # Sayfanın akış/geometri kapısı da kontrolün parçası (öz-denetim 5. tur: elle çağrılan kapı unutulur).
        t = tarayici(testler)
        if t == 3:
            # Kapının cevabı çıkış kodudur: ölçülmeyen değişmez için yeşil yakılmaz (öz-denetim 6. tur D6-1).
            print("ÖLÇÜLMEDİ: tarayıcı kapısı bu makinede koşamadı (Playwright yok) → kontrol KALDI")
        return t
    if "--sina" in arg:
        return sina()
    if "--tarayici" in arg:
        return tarayici(testler)
    SAYFA.write_text(html, encoding="utf-8")
    UC.write_text(uc, encoding="utf-8")
    AKIS.write_text(akis, encoding="utf-8")
    print("basıldı: insider-test.html (%d bayt) · api/insider.js TESTLER · n8n-workflows/insider-test.json"
          % len(html.encode("utf-8")))
    print("varsayılan test: %s · testler: %s" % (varsayilan(testler), [t["slug"] for t in testler]))
    print("kapılar: %s" % json.dumps(sonuc, ensure_ascii=False))
    og = og_kontrol()
    if og:
        print("UYARI: paylaşım görseli bayat: %s" % og)
    return 0


if __name__ == "__main__":
    sys.exit(main())
