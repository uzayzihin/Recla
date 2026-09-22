# -*- coding: utf-8 -*-
"""Satış karnesi veri katmanı (KARAR-gorsel-katman b4). HTML YOK; yalnız beyaz listeli veri + kapı.
Kaynak: $/Robotlar/satis/kayit/*/karne.json (karar görüşmesi karnesi, `RPM72U4M`).

DÖNEN alanlar (beyaz liste, başka alan YOK):
  zaman "HH:MM" · gun "YYYY-MM-DD" · kurgusal bool · toplam_yuzde float · cikis (CIKIS sözlüğünden biri)
  bloklar[7]: anahtar · ad_kisa (blok adının "—" öncesi, ör. "CALL CONTROL") · yuzde · gecen · gecerli · ders
DÖNMEYEN: işletme adı · kişi adı · recap metni · detay maddeleri · gerekçe · dizin adı (slug işletme adı taşıyor) ·
  notlar yolu · blok adının tire sonrası açıklaması.

`kurgusal`: karnenin `notlar_yolu` dosyası ($/Robotlar/satis/skills/karar-gorusmesi/<notlar_yolu>) `_kurgusal`
alanı taşıyorsa True. Dosya bulunamazsa False DEĞİL: belirsizlik = basma → KarneDurdu.
Kapı `kapi(veri, kaynak_dosyalar)`: dönen metinde kaynak dosyalardaki her `isletme`, `kisi` değeri (ve ≥4 harfli
kelimeleri) ya da dizin adının slug kelimeleri geçerse KarneDurdu. `python3 kur_karne.py --sina` kırmızı + yeşil sınar."""
import json, re, pathlib, sys, os

_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", str(pathlib.Path.home()/"Documents"/"$")))
KAYIT = _KOK/"Robotlar"/"satis"/"kayit"
SKILL = _KOK/"Robotlar"/"satis"/"skills"/"karar-gorusmesi"
# karne.py cikis(): üç sonuç + geçersiz diskalifiye uyarısı. Sözlük dışı çıkış = DUR (serbest metin basılmaz).
CIKIS = ("ADVANCE", "DISQUALIFY", "CLOSE THE LOOP", "GEÇERSİZ DİSKALİFİYE")
BLOK_SAYISI = 7
UST_ALAN = ("zaman", "gun", "kurgusal", "toplam_yuzde", "cikis", "bloklar")
BLOK_ALAN = ("anahtar", "ad_kisa", "yuzde", "gecen", "gecerli", "ders")
GIZLI_ANAHTAR = ("isletme", "kisi")
# Dizin adındaki iş türü önekleri ve marka: slug kelimesi SAYILMAZ (işletme adı değiller).
TUR_ONEKI = {"karne", "teklif", "gorusme", "roleplay", "geo"}
MARKA = {"recla"}


class KarneDurdu(SystemExit):
    """Karne okunamadı, belirsiz ya da beyaz liste dışı bir şey dönecekti. Sayfa BASILMAZ."""
    def __init__(self, mesaj, sebep="okuma"):
        super().__init__(mesaj)
        self.sebep = sebep


_KATLA = str.maketrans("çğıöşüâîûÇĞIİÖŞÜÂÎÛ", "cgiosuaiuCGIIOSUAIU")

def katla(s):
    """Karşılaştırma biçimi: Türkçe harf → ASCII, küçük harf, harf/rakam dışı → tek boşluk.
    "Serap Yalçın" · "SERAP YALCIN" · "serap_yalcin" üçü de "serap yalcin" olur."""
    return re.sub(r"[^a-z0-9]+", " ", str(s).translate(_KATLA).lower()).strip()


def slug_kelimeleri(dizin_adi, en_az=4):
    """Dizin adının zaman damgasından sonraki kısmı → ≥4 harfli kelimeler (iş türü öneki ve marka hariç)."""
    govde = re.sub(r"^\d{8}-\d{4,6}-?", "", dizin_adi)
    return {w for w in katla(govde).split()
            if len(w) >= en_az and w.isalpha() and w not in TUR_ONEKI and w not in MARKA}


def maske(p):
    """Kapı mesajı adı AÇIK yazmaz (konsol ve CI günlüğü de bir yayın yeridir): ilk iki harf + uzunluk."""
    return "%s…(%d harf)" % (p[:2], len(p))


def _degerler(o, anahtar, out=None):
    """`anahtar` adlı her alanın (her derinlikte) dolu metin değeri."""
    out = set() if out is None else out
    if isinstance(o, dict):
        for k_, v in o.items():
            if k_ == anahtar and isinstance(v, str) and v.strip():
                out.add(v.strip())
            _degerler(v, anahtar, out)
    elif isinstance(o, list):
        for x in o:
            _degerler(x, anahtar, out)
    return out


def _parcalar(ad):
    """Tam ad + ≥4 harfli kelimeleri, katlanmış (marka hariç)."""
    t = katla(ad)
    return [t] + [w for w in t.split() if len(w) >= 4 and w not in MARKA]


def gizli_kelimeler(kaynak_dosyalar):
    """Kaynak dosyalardan çıkan yasak iğneler (katlanmış): tam ad, adın ≥4 harfli kelimeleri,
    karne dizininin tam adı ve slug kelimeleri."""
    igne = set()
    for f in kaynak_dosyalar:
        f = pathlib.Path(f)
        if f.suffix == ".json" and f.is_file():
            d = json.loads(f.read_text(encoding="utf-8"))
            for anahtar in GIZLI_ANAHTAR:
                for ad in _degerler(d, anahtar):
                    igne |= set(_parcalar(ad))
        if f.parent.parent == KAYIT:                     # kayıt dizini: adı ve slug'ı da yasak
            igne.add(katla(f.parent.name))
            igne |= slug_kelimeleri(f.parent.name)
    return {x for x in igne if x}


def _yapi(veri):
    """Yapı kapısı: yalnız beyaz liste alanları, yalnız beklenen biçim."""
    for x in veri:
        if tuple(sorted(x)) != tuple(sorted(UST_ALAN)):
            raise KarneDurdu("beyaz liste dışı alan: %s" % sorted(set(x) ^ set(UST_ALAN)), "yapi")
        if not re.match(r"^\d\d:\d\d$", x["zaman"]) or not re.match(r"^\d{4}-\d\d-\d\d$", x["gun"]):
            raise KarneDurdu("zaman biçimi: %r %r" % (x["zaman"], x["gun"]), "yapi")
        if x["cikis"] not in CIKIS:
            raise KarneDurdu("sözlük dışı çıkış: %r" % x["cikis"], "yapi")
        if not isinstance(x["kurgusal"], bool) or not isinstance(x["toplam_yuzde"], float):
            raise KarneDurdu("tür hatası (kurgusal/toplam_yuzde)", "yapi")
        if len(x["bloklar"]) != BLOK_SAYISI:
            raise KarneDurdu("blok sayısı %d (beklenen %d)" % (len(x["bloklar"]), BLOK_SAYISI), "yapi")
        for b in x["bloklar"]:
            if tuple(sorted(b)) != tuple(sorted(BLOK_ALAN)):
                raise KarneDurdu("blokta beyaz liste dışı alan: %s" % sorted(set(b) ^ set(BLOK_ALAN)), "yapi")
            if not re.match(r"^[A-Z][A-Z ]{2,40}$", b["ad_kisa"]):
                raise KarneDurdu("blok adı biçimi: %r" % b["ad_kisa"], "yapi")
            if not re.match(r"^\d_[a-z_]{2,40}$", b["anahtar"]) or not re.match(r"^[A-Za-z0-9]{8}$", b["ders"]):
                raise KarneDurdu("blok anahtar/ders biçimi: %r %r" % (b["anahtar"], b["ders"]), "yapi")
            if not (0 <= b["yuzde"] <= 100 and 0 <= b["gecen"] <= b["gecerli"]):
                raise KarneDurdu("blok sayısı tutarsız: %r" % b, "yapi")


def kapi(veri, kaynak_dosyalar):
    """İsim kapısı ÖNCE (sızıntı en ağır hata), sonra yapı kapısı. İhlalde KarneDurdu."""
    metin = " " + katla(json.dumps(veri, ensure_ascii=False)) + " "
    for f in kaynak_dosyalar:
        f = pathlib.Path(f)
        if f.suffix == ".json" and f.is_file():
            d = json.loads(f.read_text(encoding="utf-8"))
            for sebep in GIZLI_ANAHTAR:
                for ad in _degerler(d, sebep):
                    for p in _parcalar(ad):
                        if p and p in metin:
                            raise KarneDurdu("%s adı (ya da parçası) dönecekti: %s" % (sebep, maske(p)), sebep)
        if f.parent.parent == KAYIT:
            for p in [katla(f.parent.name)] + sorted(slug_kelimeleri(f.parent.name)):
                if p and p in metin:
                    raise KarneDurdu("dizin adı / slug kelimesi dönecekti: %s" % maske(p), "slug")
    _yapi(veri)
    return True


def _oku():
    """[(öğe, [kaynak dosyalar])] · dizin adı yalnız burada, içeride kalır."""
    if not KAYIT.is_dir():
        raise KarneDurdu("karne kaydı okunamadı: %s yok; sayfa BASILMADI" % KAYIT)
    dosyalar = sorted(f for f in KAYIT.glob("*/karne.json") if not f.parent.name.startswith("_"))
    if not dosyalar:
        raise KarneDurdu("karne.json 0; sayfa BASILMADI")
    out = []
    for f in dosyalar:
        d = json.loads(f.read_text(encoding="utf-8"))
        yol = d.get("notlar_yolu")
        if not yol:
            raise KarneDurdu("notlar_yolu yok: kurgusal mı gerçek mi belirsiz; BASILMADI")
        nf = (SKILL/yol).resolve()
        if SKILL.resolve() not in nf.parents or not nf.is_file():
            raise KarneDurdu("notlar dosyası bulunamadı: kurgusal mı gerçek mi belirsiz; BASILMADI")
        notlar = json.loads(nf.read_text(encoding="utf-8"))
        z = re.match(r"^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)?$", str(d.get("zaman", "")))
        if not z:
            raise KarneDurdu("zaman biçimi: %r" % d.get("zaman"))
        puan, cikis = d.get("puan") or {}, (d.get("cikis") or {}).get("hukum")
        bloklar = []
        for b in puan.get("bloklar") or []:
            bloklar.append({"anahtar": str(b["anahtar"]), "ad_kisa": str(b["blok"]).split("—")[0].strip(),
                            "yuzde": float(b["yuzde"]), "gecen": int(b["gecen"]), "gecerli": int(b["gecerli"]),
                            "ders": str(b["ders"])})
        oge = {"zaman": "%s:%s" % (z.group(4), z.group(5)), "gun": "%s-%s-%s" % z.group(1, 2, 3),
               "kurgusal": "_kurgusal" in notlar, "toplam_yuzde": float(puan.get("yuzde")),
               "cikis": cikis, "bloklar": bloklar}
        kaynak = [f, nf] + ([f.parent/"notlar.json"] if (f.parent/"notlar.json").is_file() else [])
        out.append((oge, kaynak))
    return out


def kaynaklar():
    """Kapının iğne topladığı dosyalar (sayfa kapısı da kullanır; dosya adı sayfaya basılmaz)."""
    return [p for _, ps in _oku() for p in ps]


def veri():
    k = _oku()
    v = [x for x, _ in k]
    kapi(v, [p for _, ps in k for p in ps])
    return v


def sina():
    """Kırmızı: işletme adı · kişi adı · slug kelimesi sızdırılır → kapı 3/3 DURMALI (doğru sebeple).
    Yeşil: gerçek veri geçmeli."""
    k = _oku()
    kaynak = [p for _, ps in k for p in ps]
    temiz = [x for x, _ in k]
    # Kırmızı örneklerin iğneleri GERÇEK kaynaktan alınır (elle yazılmış ad yok): ilk karnenin notları.
    notlar = json.loads(pathlib.Path(k[0][1][1]).read_text(encoding="utf-8"))
    isletme, kisi = notlar["gorusme"]["isletme"], notlar["gorusme"]["kisi"]
    # Slug kırmızısı, AD kapısının zaten yakalayacağı kelimeyle sınanırsa slug kapısını sınamış olmaz:
    # adın hiçbir parçasını içermeyen bir slug kelimesi seçilir (ör. "ruzgar" ≠ addaki "ruzgari").
    ad_parca = set()
    for f in kaynak:
        if pathlib.Path(f).suffix == ".json":
            d = json.loads(pathlib.Path(f).read_text(encoding="utf-8"))
            for a in GIZLI_ANAHTAR:
                for ad in _degerler(d, a): ad_parca |= set(_parcalar(ad))
    adaylar = sorted(w for _, ps in k for w in slug_kelimeleri(pathlib.Path(ps[0]).parent.name)
                     if not any(p in w for p in ad_parca))
    if not adaylar:
        raise KarneDurdu("slug kırmızısı kurulamadı: her slug kelimesi adın parçası (ad kapısı zaten tutar)")
    slug = adaylar[0]
    kirmizi = [
        ("isletme", lambda v: v[0]["bloklar"][0].__setitem__("ad_kisa", "CALL CONTROL " + isletme.upper())),
        ("kisi",    lambda v: v[0]["bloklar"][1].__setitem__("anahtar", "2_teshis_" + katla(kisi).replace(" ", "_"))),
        ("slug",    lambda v: v[0]["bloklar"][2].__setitem__("ad_kisa", "DECISION MAP " + slug.upper())),
    ]
    durdu = 0
    for beklenen, boz in kirmizi:
        v = json.loads(json.dumps(temiz))
        boz(v)
        try:
            kapi(v, kaynak)
            print("  KIRMIZI KAÇTI: %s" % beklenen)
        except KarneDurdu as e:
            if e.sebep == beklenen:
                durdu += 1
                print("  kırmızı %-8s durdu · %s" % (beklenen, str(e)[:70]))
            else:
                print("  kırmızı %-8s YANLIŞ SEBEPLE durdu (%s)" % (beklenen, e.sebep))
    yesil = veri()
    assert durdu == len(kirmizi), "kırmızı %d/%d durdu" % (durdu, len(kirmizi))
    print("kur_karne sınama: kırmızı %d/%d durdu · yeşil geçti · %d karne · kurgusal %d · çıkış %s" % (
        durdu, len(kirmizi), len(yesil), sum(x["kurgusal"] for x in yesil),
        ", ".join(sorted({x["cikis"] for x in yesil}))))


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sina()
    else:
        for x in veri():
            print(x["gun"], x["zaman"], "kurgusal" if x["kurgusal"] else "GERÇEK", "%.1f" % x["toplam_yuzde"], x["cikis"],
                  " · ".join("%s %.1f %s" % (b["ad_kisa"], b["yuzde"], b["ders"]) for b in x["bloklar"]))
