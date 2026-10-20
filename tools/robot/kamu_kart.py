#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kamu kart süzgeci · KİKS §DN (Bilinc/orkestra/plan-anlik/20261012-DKS-SEF-KARARLARI-VE-SIRA.md §DN) · TEK YER.

Fabrika robot kartının kamuya açık yüzlerde (/robots · ileride /sahne/fabrika) hangi alanının çıkacağını tek fonksiyon belirler;
basıcı (Bilinc 20261019-ROBOTS-KART-ARTIFACT/bas.py) kartı bundan geçirerek `assets/sahne-fabrika/fabrika-kart.json`'u yazar,
sayfa basıcısı (tools/robot/fabrika_kart.py) aynı kapıyı her basımda yeniden koşar.

  DN1 kaynak metni · kareler · kaynak izi (kimlik/dosya/satır) · doğrulama        → ÇIKMAZ
  DN2 iş · alır/verir · alt adımlar · tetik/sıklık · bitti ölçütü · yapılmaz ·
      insan anı · şablon · eşleme · nişan özeti                                     → ÇIKAR (Recla'nın kendi cümlesi; alıntı/atıf taşınmaz)
  DN3 araç adı: kart yüzünde 0 · açılan ayrıntıda yalnız tanınan marka
  DN4 para TÜRÜ çıkar · fiyat sayısı ve yapısı çıkmaz (şef 11:4x K1: Para tablosu bileşenden kalkar, para sözcüklü parça düşer;
      kadro kapısına istisna AÇILMAZ → parça kapının kendi deseniyle (envanter.YASAK_YENI) süzülür)
      → §ER2 (KİKS #89) EZDİ: bütün kamu alanlarında kapı SÖZCÜK LİSTESİ DEĞİL içerik desenleri (icerik_ret: ders · fiyat sayısı/yapısı ·
      Recla'yı "ücretsiz" gösteren söz · kaynağı alıcı olmayan "müşteri" · kaynak iç adı §ER1); kart kapanmaz. /robots sayfasının kadro
      kapısı (envanter.YASAK_YENI) ayrı ve değişmedi.
  DN5 log yolu · kanıt · kapı · hesap                                                 → ÇIKMAZ
  Hükümde adı geçmeyen alan (süre · geri dönüş · araçlar · log açıklaması · altı yetenek · sıra dayanağı) → dar okuma: ÇIKMAZ [TÜRETİLDİ].
  DN7 kapı: kart yüzünde kaynak kimliği / alıntı / fiyat sayısı / log yolu (+ araç adı) → RET.
  EA  kart ADI (KİKS §EA, aynı karar dosyası): sözcük listesi değil içerik yasağı. "ödeme · fiyat · ücret" bir işin adıysa KALIR;
      RET yalnız fiyat sayısı/yapısı (§BV1c: rakamla tutar · para birimi · yüzde · aylık tutar) ve Recla'nın kendi teklifini
      "ücretsiz/bedava" diye anan ad (§BT-a; aracın ücretsiz katmanı geçer). "müşteri": kartın kaynak sözü alıcıysa (customer ·
      lead · buyer · alıcı · hedef pazar) kalır; yalnız client ise görünür adda "iş ortağı" olur. hat.json adı değişmez; görünür ad
      burada (kamu_ad) yeniden yazılır, yeniden adlanan kart "ad_not" taşır.

  python3 tools/robot/kamu_kart.py --sina     kırmızı örnekler RET + yayımlanan 18 kart GEÇER (yazma 0)
"""
import collections
import json
import pathlib
import re
import sys

BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(BURASI))
import arac_sinif as SN   # noqa: E402  K76 araç/teknik/URL saptayıcısı (Bilinc …/k76/sinif.py birebir kopyası)
sys.path.insert(0, str(BURASI.parent / "kur"))
import envanter as E      # noqa: E402  YASAK_YENI: /robots kadro kapısının yasak sözcükleri (ders · kampüs · para sözcükleri) — tek kaynak
import alici_geri as AG   # noqa: E402  "alıcı" → "müşteri" kural çevirisi (DKS §AV; yeni cümle 0)
import gizlilik as GZ     # noqa: E402  sitenin tek kaynak kimliği kuralı (biçim + gizlilik-rakamsiz-kimlik.json bilinen rakamsız kimlikler)
import hareket as HR      # noqa: E402  sitenin tek kaynak adı deseni (KAYNAK_AD: kaynak topluluk/kişi adları; kaynak_adi_test yayında 0 ister)
import musteri_metin as MM  # noqa: E402  KA23: "müşteri" yalnız izinli ifade tablosunda; tablo dışı → kur_cerceve BASILMADI

VERI = BURASI.parent.parent / "assets" / "sahne-fabrika" / "fabrika-kart.json"
CIKAR = ("is", "alir", "verir", "alt_adimlar", "tetik", "siklik", "bitti_olcutu", "yapilmaz", "insan_ani", "sablon", "nisan")
YUZ = ("ad", "is", "alir", "verir")                     # istasyon() kart yüzünde basılan serbest metin
YAZILMAZ = "kamuya yazılmaz"
TANINAN = re.compile(r"(?i)(?<![a-zçğıöşü])(google|gmail|chatgpt|youtube|instagram|facebook|whatsapp|linkedin|excel|canva|claude(?:\s+code)?|gemini|figma|gpt[\w.-]*)(?![a-zçğıöşü])")   # + denetçi #212 r3 ✗7   # [TÜRETİLDİ] DN3
FIYAT = re.compile(r"(?i)\d[\d.,]*\s*(?:\$|₺|€|£|tl\b|usd\b|dolar|lira|euro|k\b(?!m))|[\$₺€£]\s*\d|(?:binlerce|milyon|milyar|çeyrek milyon)\s+(?:dolar|lira|\$)|%\s*\d|\d\s*%")
KIMLIK = re.compile(r"(?<![A-Za-z0-9])(?:[A-Za-z0-9]{8}|[0-9A-Z]{26})(?![A-Za-z0-9])(?=[^A-Za-z0-9]*(?:\d{2}-[A-Za-z]|[\w-]+\.(?:txt|vtt|jsonl|md)|:\d|O:|Y:))")
# çıplak kaynak kimliği (§EE2 · §EI: görünür kimlik 0), yanında dosya adı olmasa da: sitenin tek kuralı gizlilik.KIMLIK (8 harf biçimi +
# ders haritasındaki rakamsız kimlikler, tools/kur/gizlilik-rakamsiz-kimlik.json) + 26 harflik kimlik biçimi (büyük harf + rakam).
# 19 Eki: R103 · R110 · R113 · R118 nişanında "aranan: kETG9fgX" · denetçi #212: R114 "aranan: jIrinAUP" (rakamsız) geçiyordu.
KIMLIK_CIPLAK = re.compile("(?:" + GZ.KIMLIK + r")|(?<![A-Za-z0-9])(?=[0-9A-Z]{0,25}\d)(?=[0-9A-Z]{0,25}[A-Z])[0-9A-Z]{26}(?![A-Za-z0-9])")
DOSYA = re.compile(r"[\w.()&' -]*\.(?:txt|vtt|jsonl|json|md|py|sh|csv|ts|sql|html)(?::\d+)?|(?:Robotlar|Bilinc|Masters|Recla|supabase|n8n-workflows)/[^\s·;)]*|~/[^\s·;)]*")
ALINTI = re.compile(r"«[^»]*»|\"[^\"]{12,}\"|“[^”]{12,}”")
UZMAN = re.compile(r"(?i)(?<![a-zçğıöşü])uzman")   # B2 · görünür ad kuralı (hafıza gorunur-ad-kurali 9 Eki): kaynak/referans şahıs KALKAR (maske değil)
KOSELI = re.compile(r"^\s*\[[^\]]{2,60}\]\s*")          # "[Bölüm adı] …": kaynak bölüm öneki
ATIF = re.compile(r"\s*[—–-]?\s*\((?=[^)]*(?:\.(?:txt|vtt|jsonl|md)\b|:\d))[^)]*\)")
# §EA kart adı kuralları (yalnız "ad" alanı; iş · alır · verir kadro deseniyle kalır)
AD_FIYAT = re.compile(r"(?i)5[.,]000 ?\$|\$5,000|\$/ay|per month|aylık\s*\d|\d[\d.,]*\s*/\s*(?:ay|month)(?![a-z])|[$₺€£]")   # §BV1c + aylık tutar + para birimi işareti
AD_DERS = re.compile(r"(?<![a-z])ders|kampus|(?<![a-z])(?:lessons?|professor|campus)(?![a-z])")   # katlanmış metinde (envanter.YASAK_YENI'nin para dışı kısmı)
UCRETSIZ = re.compile(r"(?<![a-z])(?:ucretsiz|bedava|free)(?![a-z])")                             # katlanmış metinde
ARAC_KATMAN = re.compile(r"katman|surum|deneme|(?<![a-z])(?:tier|plan)(?![a-z])")                  # aracın ücretsiz katmanı (§EA1 istisnası)
MUSTERI_ALICI = re.compile(r"(?i)(?<![a-z])(?:customers?|leads?|buyers?|patients?)(?![a-z])|alıcı|hedef pazar|iş ortağının müşteri")
MUSTERI_CLIENT = re.compile(r"(?i)(?<![a-z])clients?(?![a-z])")
EA_NOT = "DKS: 20261012-DKS-SEF-KARARLARI-VE-SIRA.md:§EA"
# "müşteri" → "iş ortağı" ek tablosu (yalnız client kaynağında); tabloda olmayan ek değişmez, kapı RET verir (uydurma çekim 0)
IS_ORTAGI = (("müşterilerin", "iş ortaklarının"), ("müşteriler", "iş ortakları"), ("müşterinin", "iş ortağının"), ("müşteriyle", "iş ortağıyla"),
             ("müşteriyi", "iş ortağını"), ("müşteriye", "iş ortağına"), ("müşteri", "iş ortağı"))
KAYNAK_AD_SITE = re.compile(HR.KAYNAK_AD.pattern, re.I)   # §DN1: kaynak adı kamuya çıkmaz (ek_desen'e ek, her zaman)
# §ER1 · ER3 (KİKS #89): kaynağın kendi ürün/egzersiz/teknik adları kalkar. Liste kapının TEK yerinde: kaynak-ic-ad.json (canlı SM/AA kaynak
# dosyalarında geçen kaynağa özgü adlar; basıcı Bilinc …/20261019-SAHNE-OZET-PROTOTIP/er/). Genel araç adı (e-posta · tablo · takvim) ve tanınan
# marka (Gmail · Google Sheets) listede değil. tools/ yayına çıkmaz (.vercelignore), depo özel.
IC_AD_DOSYA = BURASI / "kaynak-ic-ad.json"
_IC = json.loads(IC_AD_DOSYA.read_text(encoding="utf-8")) if IC_AD_DOSYA.is_file() else {}
IC_AD = _IC.get("ad", [])
IC_AD_BEKLEYEN = _IC.get("ad_bekleyen", {})   # kimlik → TAM kart adı (SM yazımını bekleyen; başka dizgi muaf değil)
# re.A: IGNORECASE altında [a-z] Türkçe "ı"yı da eşler ("bingo kart|ındaki" sınırı tutmazdı); sınır yalnız ASCII harf/rakam
IC_AD_RE = re.compile(r"(?<![a-z0-9])(?:" + "|".join(re.escape(a).replace("\\ ", " ").replace(" ", r"[\s-]+") for a in sorted(IC_AD, key=len, reverse=True))
                      + r")(?![a-z0-9])", re.I | re.A) if IC_AD else re.compile(r"(?!x)x")


# denetçi #212 r3 ✗4 (şef 07:4x): içerik alanlarında "müşteri" kartın kaynak bayrağıyla GEVŞEMEZ (bayrak kendini doğruluyordu: R004 "alıcı"
# sözü "Get Your First Client" dersinden; client = iş ortağı). Kural r2 sertliğinde: KA23 çevirisi her zaman, tablo dışı "müşteri" düşer/RET.
# Tek istisna §ER3'ün kendi GEÇER örneği: "müşteri aday-" (müşteri adaylarını listeler). Bayrak (musteri_kaynak) yalnız kart ADINDA (§EA2, ad_kapi).
MUSTERI_ADAY = re.compile(r"(?i)müşteri\s+aday")
# şef 07:5x · SM yazım EK 4: "müşteri"nin kimi andığı metin metin okundu; liste kapının tek yerinde (musteri-kamu.json):
#   duzeltme = işletme sahibini/iş ortağını/karar vericiyi anan metnin düzeltilmiş hâli · kalir = patronun kendi müşterisini anan metin
_MK_DOSYA = BURASI / "musteri-kamu.json"
_MK = json.loads(_MK_DOSYA.read_text(encoding="utf-8")) if _MK_DOSYA.is_file() else {"duzeltme": {}, "kalir": []}
MUSTERI_DUZELTME = sorted(_MK["duzeltme"].items(), key=lambda x: -len(x[0]))
MUSTERI_KALIR = _MK["kalir"]


def musteri_kalir_mi(x):
    """parça, gerekçeli "kalır" metinlerinden birinin içinde mi (patronun kendi müşterisi)."""
    x = x.strip(" .")
    return bool(x) and any(x in k for k in MUSTERI_KALIR)


def musteri_disi(x):
    """parça düzeyinde (süzgeçle aynı birim): bir parça listede/tabloda değilse True."""
    for p in (parcala(x) or [x]):
        if not musteri_kalir_mi(p) and MM.gorunur_kalan(MUSTERI_ADAY.sub("aday", p))[0]:
            return True
    return False


def musteri_duzelt(t):
    """SM düzeltmesi: eski metin (ya da onu içeren metin) → yeni; yeni metin 0 (yalnız tablodaki)."""
    for eski, yeni in MUSTERI_DUZELTME:
        if eski in t:
            t = t.replace(eski, yeni)
    return t


def icerik_ret(x, mk=None):
    """§ER2 · §EA1 içerik desenleri (sözcük listesi DEĞİL): ders/kampüs · fiyat sayısı/yapısı · Recla'yı "ücretsiz" gösteren söz (aracın
    ücretsiz katmanı geçer) · kaynağı alıcı olmayan "müşteri" (client → müşteri çevirisi) · kaynak iç adı (§ER1). Döner: neden ya da None."""
    kx = E.katla(x)
    if AD_DERS.search(kx):
        return "ders"
    if FIYAT.search(x) or AD_FIYAT.search(x):
        return "fiyat"
    if UCRETSIZ.search(kx) and not ARAC_KATMAN.search(kx):
        return "ucretsiz"
    if mk != "alıcı" and musteri_disi(x):   # mk="alıcı" yalnız temiz()'in ön denetimi (müşteri orada çeviriden SONRA ölçülür)
        return "musteri"
    if IC_AD_RE.search(x):
        return "ic_ad"
    return None
say = collections.Counter()


class KamuRet(SystemExit):
    pass


def teknik_mi(t):
    return bool(SN.ozet_gerek(TANINAN.sub(" ", t)))


def parcala(t):
    return [p for p in re.split(r"\s+·\s+|;\s+", t) if p.strip()]


def temiz(t, yuz=False, ek_desen=None, mk=None):
    """Serbest metin: kaynak bölüm öneki · alıntı · kaynak atfı atılır; fiyat · kaynak adı (ek_desen) · kimlik · dosya/yol ·
    teknik araç adı (kart yüzünde tanınan marka da) taşıyan PARÇA düşer. Düşen parça sayılır; kalan Recla'nın kendi cümlesidir."""
    if not isinstance(t, str) or not t.strip():
        return ""
    t = re.sub(r"^özet:\s*", "", KOSELI.sub("", t))
    n = len(ALINTI.findall(t))
    if n:                                             # alıntı parça sınırını aşabilir: bölmeden önce
        say["alinti"] += n
        t = ALINTI.sub("", t)
    t, na = ATIF.subn("", t)
    say["atif"] += na
    kal = []
    for p in parcala(t):
        p2 = p.strip(" —-–:,(")
        neden = ("uzman" if UZMAN.search(p2) else icerik_ret(p2, "alıcı") or ("kaynak_adi" if ((ek_desen and ek_desen.search(p2)) or KAYNAK_AD_SITE.search(p2)) else "kimlik" if (KIMLIK.search(p2) or KIMLIK_CIPLAK.search(p2))
                 else "dosya" if DOSYA.search(p2) else "arac" if teknik_mi(p2) else "marka_yuz" if (yuz and TANINAN.search(p2)) else None))
        if neden or not p2:
            say[neden or "bos"] += 1
            continue
        kal.append(MM.cevir(AG.cevir(re.sub(r"\(\s*\)", "", p2).strip())[0])[0])   # KA23 çevirisi her zaman (r2 sertliği)
    son = []
    for y in parcala(musteri_duzelt(" · ".join(kal))) if kal else []:
        if musteri_disi(y):                           # listede/tabloda olmayan "müşteri" düşer (kart bayrağına bakılmaz; denetçi r3 ✗4)
            say["musteri_tablo_disi"] += 1
            continue
        son.append(y)
    return " · ".join(son)


# ——— iş alanı cümle sınırında (fiş 20261019-1245 EK · şef 13:2x): alıntı/atıf cümlenin İÇİNDEN silinince yarım cümle kalır
# ("… seçer,  diye …"). Metin cümlelere bölünür, her cümle temiz()'den tek tek geçer; içinden parça silinen cümle bütün düşer.
# ' · ' / ';' parçası temiz()'de zaten bütün düştüğü için yarım cümle bırakmaz, sayılmaz. Yeni sözcük 0.
CUMLE = re.compile(r"(?<=[.!?])\s+")
YARA = re.compile(r"\S\s{2,}\S|\s[,.;:](?:\s|$)|\(\s*\)")      # silinen parçanın izi: çift boşluk · boşluk+noktalama · boş parantez


def tam_cumleler(t, yuz=False, ek_desen=None, mk=None):
    kal = []
    for c in [x.strip() for x in CUMLE.split((t or "").strip()) if x.strip()]:
        once = (say["alinti"], say["atif"])
        y = temiz(c, yuz, ek_desen, mk)
        if y and (say["alinti"], say["atif"]) == once:
            kal.append(y)
    return kal


def is_tam(adaylar, ek_desen=None, mk=None):
    """adaylar: aynı iş alanının metinleri, öncelik sırasıyla (/app arındırılmış metni → envanter metni). İlk tam cümlesi kalan
    aday seçilir. Döner: (metin, aday sırası) · hiç tam cümle yoksa (YAZILMAZ ya da "", None)."""
    for n, a in enumerate(adaylar):
        kal = tam_cumleler(a, True, ek_desen, mk)
        if kal:
            return " ".join(kal), n
    return (YAZILMAZ if any(str(a or "").strip() for a in adaylar) else ""), None


def yuz_cumle(t):
    """sahne kart yüzü: iş metninin ilk cümlesi (YAZILMAZ → boş)."""
    t = (t or "").strip()
    if not t or t == YAZILMAZ:
        return ""
    return CUMLE.split(t)[0].strip()


def ic_ad_dus(v):
    """§ER1 yalnız: metin (ya da liste) içinde kaynak iç adı taşıyan ' · ' / ';' parçası bütün düşer, yeni metin 0; öbür süzgeçler uygulanmaz
    (yayımlanmış /robots kartında yalnız bu kural yeniden koşar). Liste: boşalan öğe atılır. Döner: (yeni değer, düşen parça sayısı)."""
    if isinstance(v, list):
        out, n = [], 0
        for x in v:
            y, m = ic_ad_dus(x)
            n += m
            if y:
                out.append(y)
        return out, n
    if not isinstance(v, str) or not IC_AD_RE.search(v):
        return v, 0
    p = parcala(v)
    kal = [x for x in p if not IC_AD_RE.search(x)]
    return " · ".join(kal), len(p) - len(kal)


def musteri_kaynak(r):
    """§EA2: kart adındaki "müşteri" kime işaret ediyor, kartın kendi sözlerinden (iç ad · iş · alır · verir · alt adımlar · bitti ·
    insan anı · kaynak alıntıları; yorum yok): alıcı sözü varsa (customer · lead · buyer · alıcı · hedef pazar · "iş ortağının
    müşteri…") "alıcı" · yalnız client varsa "iş ortağı" · ikisi de yoksa None (kapı RET). 19 Eki: R077'de /app iş metni "hedef
    pazar"ı taşımıyor, alıntıdaki "previous clients" işletmenin eski müşterileri; kartın alır alanı ayrımı kendi sözüyle veriyor."""
    alan = [r.get(f) for f in ("ad", "is", "alir", "verir", "bitti_olcutu", "insan_ani", "alt_adimlar")]
    t = " ".join([" ".join(map(str, v)) if isinstance(v, list) else str(v or "") for v in alan] + [str(x.get("alinti") or "") for x in r.get("kaynak") or []])
    if MUSTERI_ALICI.search(t):
        return "alıcı"
    return "iş ortağı" if MUSTERI_CLIENT.search(t) else None


def kamu_ad(ad, mk=None):
    """§EA3 görünür ad: Recla'nın teklifini anan "ücretsiz/bedava" sözcüğü düşer (sözcük düşürme; aracın katmanı kalır) · client
    kaynaklı "müşteri" → "iş ortağı". Döner: (görünür ad, yeniden adlandı mı)."""
    yeni = ad
    k = E.katla(ad)
    if UCRETSIZ.search(k) and not ARAC_KATMAN.search(k):
        yeni = re.sub(r"\s+", " ", re.sub(r"(?i)(?<![a-zçğıöşü])(?:ücretsiz|bedava|free)(?![a-zçğıöşü])", " ", yeni)).strip()
    if mk == "iş ortağı":
        for a, b in IS_ORTAGI:
            # büyük harf: Türkçe "i" → "İ" (str.upper "I" verir)
            yeni = re.sub(r"(?<![a-zçğıöşü])" + a + r"(?![a-zçğıöşü])", b, re.sub(r"(?<![a-zçğıöşü])M" + a[1:] + r"(?![a-zçğıöşü])", ("İ" if b[0] == "i" else b[0].upper()) + b[1:], yeni))
    return yeni, yeni != ad


def _karsi(i, ad_sozluk):
    """eşleme listesindeki karşı robot: ad_sozluk değeri ad ya da (§EA görünür ad, müşteri kaynağı); sözlükte yoksa kimlik."""
    v = ad_sozluk.get(i)
    ad, mk = (v if isinstance(v, tuple) else (v, None))
    x = {"id": i, "ad": ad or i}
    if ad and mk:
        x["musteri_kaynak"] = mk
    return x


def kamu_suz(r, h, ad_sozluk, ek_desen=None):
    """Envanter kartı r (artifact alan adları) + hat.json satırı h {ad, evre, sira} → kamuya açık kart.
    ad_sozluk: kimlik → açık ad (eşleme karşı robotu için). Bileşenin her zaman çizdiği alan, kaynağı varken süzülürse YAZILMAZ alır
    (bileşen boş alana 'uzman söylemiyor' yazar; o yanlış olur)."""
    mk = musteri_kaynak(r)                      # §ER2: kartın "müşteri" kaynağı bütün kamu alanları için (önce yalnız ad)
    ad, yeni = kamu_ad(h["ad"], mk if MM.gorunur_kalan(h["ad"])[0] else None)
    k = {"id": r["id"], "ad": ad, "tur": r.get("tur"), "insan": bool(r.get("insan")),
         "recla": {"durum": (r.get("recla") or {}).get("durum", "ölçülmedi"), "kurgu": (r.get("recla") or {}).get("kurgu"), "kanit": "",
                   "log": YAZILMAZ if (r.get("recla") or {}).get("log") else "",
                   "log_tarih": (r.get("recla") or {}).get("log_tarih") if (r.get("recla") or {}).get("log") else ""},
         "para_tur": [AG.cevir(p)[0] for p in (r.get("para_tur") or []) if p != "yok" and not icerik_ret(p, "alıcı") and not UZMAN.search(p)],
         "sira_dayanak": "%d. aşama · sıra %d" % (h["evre"], h["sira"]), "kaynak": []}
    if mk:
        k["musteri_kaynak"] = mk
    if yeni:
        k["ad_not"] = EA_NOT
    for f in CIKAR:
        v = r.get(f)
        if isinstance(v, list):
            k[f] = [y for y in (temiz(x, f in YUZ, ek_desen, mk) for x in v) if y] or ([YAZILMAZ] if v and not all(UZMAN.search(str(x)) for x in v) else [])
        elif v is not None:
            k[f] = temiz(v, f in YUZ, ek_desen, mk) or (YAZILMAZ if str(v).strip() and not UZMAN.search(str(v)) else "")
    for f in ("sure", "log"):
        k[f] = YAZILMAZ if r.get(f) else ""
    k["araclar"] = [YAZILMAZ] if r.get("araclar") else []
    k["geri_donus"] = {"hedef": "", "kosul": ""}
    # para yapısı alanı hiç taşınmaz (DN4; bileşenin Para tablosu da kalktı)
    e = r.get("esleme")
    if e:
        k["esleme"] = {"tur": e.get("tur"), "gerekce": temiz(e.get("gerekce") or "", False, ek_desen, mk),
                       "karsi": [_karsi(x["id"], ad_sozluk) for x in e.get("karsi") or []]}
    return k


def ad_kapi(k, x):
    """§EA kart adı: ders/kampüs · fiyat sayısı/yapısı (§BV1c) · Recla teklifinde "ücretsiz" · kaynağı alıcı olmayan "müşteri" → RET."""
    kx = E.katla(x)
    if AD_DERS.search(kx):
        raise KamuRet("KAMU RET %s kart yüzü ad: yasak sözcük (ders)" % k["id"])
    if AD_FIYAT.search(x) or FIYAT.search(x):
        raise KamuRet("KAMU RET %s kart yüzü ad: fiyat sayısı/yapısı (§BV1c)" % k["id"])
    if UCRETSIZ.search(kx) and not ARAC_KATMAN.search(kx):
        raise KamuRet("KAMU RET %s kart yüzü ad: Recla teklifi 'ücretsiz' (§BT-a)" % k["id"])
    if MM.gorunur_kalan(x)[0] and k.get("musteri_kaynak") != "alıcı":
        raise KamuRet("KAMU RET %s kart yüzü ad: 'müşteri' kaynağı alıcı değil (§EA2)" % k["id"])


def kamu_kapi(k, ek_desen=None):
    """DN7: kart yüzünde (ad · iş · alır · verir) kaynak kimliği / alıntı / fiyat / yol / marka / teknik araç → RET; açılan ayrıntıda
    aynısı (tanınan marka serbest); kaynak izi ve para yapısı → RET."""
    def metinler(alanlar):
        for f in alanlar:
            v = k.get(f)
            for x in (v if isinstance(v, list) else [v]):
                if isinstance(x, str) and x:
                    yield f, x
    yuz = [("kaynak adı", KAYNAK_AD_SITE), ("kimlik", KIMLIK), ("kimlik", KIMLIK_CIPLAK), ("alıntı", ALINTI), ("fiyat", FIYAT), ("yol", DOSYA), ("marka", TANINAN)] + ([("kaynak adı", ek_desen)] if ek_desen else [])
    for f, x in metinler(YUZ):
        if f == "ad":
            ad_kapi(k, x)
            if IC_AD_RE.search(x) and IC_AD_BEKLEYEN.get(k["id"]) != x:
                raise KamuRet("KAMU RET %s kart yüzü ad: kaynak iç adı (§ER1)" % k["id"])
        else:
            n = icerik_ret(x)
            if n:
                raise KamuRet("KAMU RET %s kart yüzü %s: %s (§ER2)" % (k["id"], f, n))
        if UZMAN.search(x):
            raise KamuRet("KAMU RET %s kart yüzü %s: 'uzman' (görünür ad kuralı)" % (k["id"], f))
        for ad, d in yuz:
            if d.search(x):
                raise KamuRet("KAMU RET %s kart yüzü %s: %s" % (k["id"], f, ad))
        if teknik_mi(x):
            raise KamuRet("KAMU RET %s kart yüzü %s: araç adı" % (k["id"], f))
    ayr = [d for d in yuz if d[0] != "marka"]
    e = k.get("esleme") or {}
    for x in e.get("karsi") or []:          # karşı robotun adı kart ADIdır: aynı ad kuralı (§EA) + yüz desenleri, kadro sözcük listesi değil
        a = x.get("ad") or ""
        if a and a != x.get("id"):
            ad_kapi({"id": k["id"], "musteri_kaynak": x.get("musteri_kaynak")}, a)
            if UZMAN.search(a) or teknik_mi(a) or (IC_AD_RE.search(a) and IC_AD_BEKLEYEN.get(x.get("id")) != a) or any(d.search(a) for _, d in ayr):
                raise KamuRet("KAMU RET %s ayrıntı esleme: karşı ad %s" % (k["id"], x.get("id")))
    for f, x in list(metinler(list(CIKAR) + ["sira_dayanak", "para_tur"])) + [("esleme", e.get("gerekce") or "")] + \
            [("recla", k["recla"].get("kanit") or ""), ("log", k["recla"].get("log") or "")]:
        if not x:
            continue
        n = icerik_ret(x)
        if n:
            raise KamuRet("KAMU RET %s ayrıntı %s: %s (§ER2)" % (k["id"], f, n))
        if UZMAN.search(x):
            raise KamuRet("KAMU RET %s ayrıntı %s: 'uzman' (görünür ad kuralı)" % (k["id"], f))
        if f == "is" and YARA.search(x):
            raise KamuRet("KAMU RET %s ayrıntı is: yarım cümle (silinen parça izi)" % k["id"])
        for ad, d in ayr:
            if d.search(x):
                raise KamuRet("KAMU RET %s ayrıntı %s: %s" % (k["id"], f, ad))
        if teknik_mi(x):
            raise KamuRet("KAMU RET %s ayrıntı %s: teknik araç adı" % (k["id"], f))
    if k.get("kaynak") or "para" in k:
        raise KamuRet("KAMU RET %s: kaynak izi ya da para yapısı" % k["id"])
    return True


KIRMIZI = (("yüzde kaynak kimliği", {"is": "Aday topla (Ab12Cd34 02-ALTYAZI-ASR-SES.txt:53)"}),
           ("yüzde alıntı", {"is": "Topla «These are leads.»"}), ("yüzde fiyat", {"verir": "Aylık 10.000 $ gelir"}),
           ("yüzde log yolu", {"alir": "Robotlar/musteri-bulma/kayit/x/leads.csv"}), ("yüzde araç adı", {"is": "Hunter.io ile e-posta bul"}),
           ("yüzde marka", {"is": "Google'dan işletme bul"}), ("ayrıntıda fiyat", {"alt_adimlar": ["20 hasta × 10.000 $"]}),
           ("ayrıntıda teknik ad", {"tetik": "n8n Schedule Trigger"}), ("ayrıntıda kaynak adı", {"bitti_olcutu": "Örnek Kaynak Modülü Adı tamam"}),
           ("kaynak izi", {"kaynak": [{"kimlik": "X"}]}), ("para yapısı", {"para": {"fiyat_gelir": "aylık binlerce dolar"}}),
           ("tablo dışı müşteri (kaynak client)", {"verir": "İlk proje için müşteri", "musteri_kaynak": "iş ortağı"}),
           ("ayrıntıda Recla teklifi ücretsiz (§ER2)", {"alt_adimlar": ["Ücretsiz teşhis sun"]}),
           ("kart yüzünde kaynak iç adı (§ER1)", {"is": "Prospect Radar ile adayları topla."}),
           ("iş özetinde kaynak iç adı (§ER1)", {"is": "Get Paid Get Laid Challenge Bingo Card'ı doldur."}),
           ("ayrıntıda kaynak iç adı (§ER1)", {"alt_adimlar": ["Lock targets adımını uygula"]}),
           ("ayrıntıda Türkçe ekli kaynak iç adı (§ER1)", {"alt_adimlar": ["Bingo kartındaki görevleri seç"]}),
           ("kart adında kaynak iç adı, bekleyen listesinde değil (§ER1)", {"ad": "Prospect Radar'ı kurar"}), ("ayrıntıda uzman", {"tetik": "uzman söylemiyor"}),
           ("para türünde uzman", {"para_tur": ["uzman: retainers"]}),
           # §EA4 kart adı
           ("ad: aylık tutar (§BV1c)", {"ad": "aylık 5.000 $"}), ("ad: §BV1c $/ay (genel fiyat deseni görmez)", {"ad": "Paketi $/ay satar"}), ("ad: Recla teklifi ücretsiz", {"ad": "Ücretsiz teşhis sunar"}),
           ("ad: client'ı müşteri diye çeviren", {"ad": "İlk müşteriyi bulur", "musteri_kaynak": "iş ortağı"}),
           ("ad: kaynağı bilinmeyen müşteri", {"ad": "İlk müşteriyi bulur", "musteri_kaynak": None}), ("ad: ders sözcüğü", {"ad": "Dersi özetler"}),
           # şef 13:2x: iş alanında yarım cümle (alıntı cümlenin içinden silinmiş)
           ("iş: yarım cümle", {"is": "Tek bir pazar ve tek bir meslek seçer,  diye tek cümlelik konumu yazar."}),
           ("iş: boş parantez", {"is": "Listeyi () sırala."}),
           ("nişanda çıplak kaynak kimliği", {"nisan": "aranan: kETG9fgX"}),
           ("client→müşteri, kart bayrağı alıcı olsa da (denetçi #212 r3 ✗4 · R004)", {"verir": "İlk killer case study projesi için müşteri", "musteri_kaynak": "alıcı"}),
           ("kart yüzünde Claude Code (denetçi #212 r3 ✗7 · A246)", {"is": "Claude Code ile zamanlanmış iş kurar."}),
           ("kart yüzünde Gemini / Figma", {"alir": "Gemini ve Figma ile hazırlanan taslak"}),
           ("nişanda rakamsız kaynak kimliği (denetçi #212)", {"nisan": "aranan: jIrinAUP"}),
           ("ayrıntıda 26 harflik kaynak kimliği", {"tetik": "01HQ3K7M2N8P4R6S9T0V1W2X3Y başlar"}),
           ("ayrıntıda kaynak topluluk adı", {"alt_adimlar": ["The Real World kanalındaki hazır projeyi kopyala."]}),
           ("eşleme karşı ad: fiyat sayısı", {"esleme": {"tur": "TAM", "gerekce": "", "karsi": [{"id": "A001", "ad": "Aylık 5.000 $ alır"}]}}),
           ("eşleme karşı ad: kaynağı bilinmeyen müşteri", {"esleme": {"tur": "TAM", "gerekce": "", "karsi": [{"id": "A001", "ad": "İlk müşteriyi bulur"}]}}))
GECER_ALAN = ({"is": "Müşteri adaylarını listeler."}, {"alt_adimlar": ["Claude Code'da zamanlanmış görevi açar"]}, {"tetik": "Gmail'e yeni yanıt gelince"}, {"alt_adimlar": ["Aylık ücreti görüşmede konuş"]},
              {"is": "Ödemeyi görüşmede alır."})   # §ER3 kırmızı örneğin GEÇER yarısı + §ER2: para sözcüğü işin adıysa kalır
GECER_AD = ("Ödemeyi görüşmede alır", "Fiyatı görüşmeden önce koyar", "Ücreti kârın payından belirler", "Dört beş iş ortağıyla dolar",
            "Aracın ücretsiz katmanını kullanır")   # §EA4 + §EA1: işin adı ve aracın ücretsiz katmanı GEÇER
ORNEK_KAYNAK_AD = re.compile(r"Örnek Kaynak Modülü Adı")   # sınama deseni: gerçek kaynak adı listesi kamuya açık depoya girmez


def sina(kartlar=None):
    """kırmızı örnekler RET vermeli · ayrıntıda tanınan marka geçmeli · gerçek kartlar geçmeli. Döner: hata listesi."""
    kartlar = kartlar if kartlar is not None else json.loads(VERI.read_text(encoding="utf-8"))["robotlar"]
    hata, taban = [], dict(kartlar[0])
    for ad, deg in KIRMIZI:
        try:
            kamu_kapi(dict(taban, **deg), ORNEK_KAYNAK_AD); hata.append("DURMADI: " + ad)
        except KamuRet:
            pass
    if not IC_AD:
        hata.append("kaynak iç ad listesi (kaynak-ic-ad.json) boş/yok")
    for deg in GECER_ALAN:
        try:
            kamu_kapi(dict(taban, **deg))
        except KamuRet as e:
            hata.append("GEÇMELİYDİ (§ER): %s" % e)
    for ad in GECER_AD:
        try:
            kamu_kapi(dict(taban, ad=ad))
        except KamuRet as e:
            hata.append("işin adı RET (§EA): %s" % e)
    try:
        kamu_kapi(dict(taban, ad="Hedef müşteriyi tanımlar", musteri_kaynak="alıcı"))
    except KamuRet as e:
        hata.append("alıcı kaynaklı müşteri RET (§EA2): %s" % e)
    if kamu_ad("Sohbetle bedava örnek site çıkarır") != ("Sohbetle örnek site çıkarır", True) or \
            kamu_ad("Müşterinin hâlini çıkarır", "iş ortağı")[0] != "İş ortağının hâlini çıkarır":
        hata.append("kamu_ad yeniden adlandırması beklenen değil (§EA3)")
    if is_tam(['Seçer, "bunu otomatikleştiriyorum biçiminde" diye yazar.', "Pazarı seç. Nişi seç."]) != ("Pazarı seç. Nişi seç.", 1) or \
            is_tam(['Seçer, "bunu otomatikleştiriyorum biçiminde" diye yazar.']) != (YAZILMAZ, None) or \
            yuz_cumle("Pazarı seç. Nişi seç.") != "Pazarı seç." or yuz_cumle(YAZILMAZ) != "":
        hata.append("cümle sınırı (is_tam · yuz_cumle) beklenen değil")
    try:   # §EA: işin adı karşı adda da GEÇER
        kamu_kapi(dict(taban, esleme={"tur": "TAM", "gerekce": "", "karsi": [{"id": "R052", "ad": "Ödemeyi görüşmede alır"},
                                                                           {"id": "R077", "ad": "Hedef müşteriyi tanımlar", "musteri_kaynak": "alıcı"}]}))
    except KamuRet as e:
        hata.append("eşleme karşı adında işin adı RET (§EA): %s" % e)
    try:
        kamu_kapi(dict(taban, tetik="Google takvimiyle her sabah"))
    except KamuRet as e:
        hata.append("ayrıntıda tanınan marka RET: %s" % e)
    for k in kartlar:
        try:
            kamu_kapi(k)
        except KamuRet as e:
            hata.append(str(e))
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina()
        n = len(json.loads(VERI.read_text(encoding="utf-8"))["robotlar"])
        print("kamu_kart --sina: %s · kırmızı %d · gerçek kart %d" % ("GEÇTİ" if not h else "KALDI %s" % h, len(KIRMIZI), n), file=sys.stderr)
        sys.exit(1 if h else 0)
