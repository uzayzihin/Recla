#!/usr/bin/env python3
"""/app hizmet kataloğu (assets/app-hizmet.json) kamu süzgeci · KİKS §EM · §EN2(a) · §EL3 · §EI2.

Neden: dosya kamuya açık (girişsiz /app Projeler › proje › robot kartı onu okur). Robot kartının «Kaynak izi» bölümü ders adını, ham
altyazı alıntısını ve satır numarasını basıyordu (denetçi #220 r4 ✗1). §EL3: kartta yalnız "dayanağı var" etiketi ve dayanak sayısı;
kaynağın adı, kimliği, alıntısı ve satır numarası görünmez. Sayfanın çalışmak için okuduğu dosya aynı süzgeçten geçer (§EN2 a).

Ne yapar (süz, eşgüçlü: süz(süz(x)) = süz(x)):
  · robot kartı kaynak[] → kaynak_sayisi (yalnız sayı) · iz_kodlari · yetenek iz listeleri · kaynak_kimligi · gorunur_ozet kalkar
  · hizmet kaynak_izi → kimlik ve alıntı boş (tür kalır)
  · İngilizce katman (kart_en · *_en · yetenek "en") kalkar: kaynak başlıkları ve kaynak cümleleri çeviriyle karışık; kabuk EN'de Türkçeye düşer
  · son_kosu saat damgası → yalnız gün (ölçüm saati iç kayıt)
  · metin içi kimlik işaretleri "⟦XXXXXXXX⟧" (ve çevresindeki parantez) kalkar · _meta (iç üretici yolu) boşalır
Tuzlu takma ad (§EI2) kasadaki tuz ister; bu dosyada takma ad yazılmaz, yalnız sayı kalır.

  python3 tools/kur/app_hizmet_suz.py --sina     dosya süzülmüş mü + yasak alan · kimlik · dosya:satır · kamu özet listesi (başlık · 6 kelime) 0
  python3 tools/kur/app_hizmet_suz.py --uygula   dosyayı süzer (yalnız değişirse yazar)
"""
import hashlib
import json
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parents[2]
DOSYA = KOK / "assets/app-hizmet.json"
OZET = KOK / "tools/kur/kamu-suzgec-ozet.json"
KATALOG_OZET = KOK / "tools/kur/katalog-suzgec-ozet.json"   # kataloğa özgü liste (kur_katalog_ozet.py; denetçi #220 r5)
SIL = {"kaynak", "iz_kodlari", "iz", "bedel_kaynak", "kaynak_kimligi", "gorunur_ozet", "gorunur_ozet_en", "kart_en", "en", "alinti_en"}
ISARET = re.compile(r"\s*\(?⟦[A-Za-z0-9]{8}⟧\)?")
KIMLIK = re.compile(r"(?<![A-Za-z0-9])(?=[A-Za-z0-9]{8}(?![A-Za-z0-9]))(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[0-9])[A-Za-z0-9]{8}")
# Genel terim (kaynak adı değil): bir ders klasörünün adıyla aynı kelime dizisi olsa da kendi Türkçe cümlemizde genel kısaltma olarak geçer
# (kur_kamu_suzgec_ozet.ATLA ile aynı ilke: "ai automation" · "live captions screens").
GENEL = {"seo aeo geo"}
DOSYA_SATIR = re.compile(r"[\w.-]+\.(?:vtt|srt|txt|md|json|py|js|html)[: ]\d+|\b(?:ASR|vtt|satır):\s?\d+", re.I)


_KAMU = None


def _kamu():
    global _KAMU
    if _KAMU is None:
        _KAMU = birlesik() or {"baslik": [], "alti": [], "baslik_kelime": []}
    return _KAMU


def karart(s, kamu=None):
    """Kaynak başlığı ya da 6 kelimelik kaynak alıntısıyla birebir örtüşen kelime dizisi "████" olur (§EN4); kalan metin aynen kalır."""
    k = kamu or _kamu()
    ms = list(re.finditer(r"[^\W_]+(?:'[^\W_]+)*", s))
    w = [m.group(0).lower() for m in ms]
    isaret = [False] * len(w)
    alti, baslik = set(k["alti"]), set(k["baslik"])
    for i in range(len(w) - 5):
        if ozet(w[i:i + 6]) in alti:
            isaret[i:i + 6] = [True] * 6
    for n in k["baslik_kelime"]:
        for i in range(len(w) - n + 1):
            p = w[i:i + n]
            if " ".join(p) not in GENEL and ozet(p) in baslik:
                isaret[i:i + n] = [True] * n
    if not any(isaret):
        return s
    out, son, i = [], 0, 0
    while i < len(w):
        if not isaret[i]:
            i += 1; continue
        j = i
        while j + 1 < len(w) and isaret[j + 1]:
            j += 1
        out.append(s[son:ms[i].start()]); out.append("████"); son = ms[j].end(); i = j + 1
    out.append(s[son:])
    return "".join(out)


def _metin(s):
    return karart(ISARET.sub("", s))


def suz(x, anahtar=None):
    if isinstance(x, dict):
        y = {}
        for k, v in x.items():
            if k == "kaynak" and isinstance(v, list):
                y["kaynak_sayisi"] = len(v)
                continue
            if k in SIL or k.endswith("_en"):
                continue
            if k == "kaynak_izi" and isinstance(v, dict):
                y[k] = {kk: (None if kk in ("kimlik", "alinti") else vv) for kk, vv in v.items()}
                continue
            if k == "son_kosu" and isinstance(v, str):   # ölçüm saat damgası iç kayıttır; kartta yalnız gün kalır
                y[k] = v[:10]
                continue
            y[k] = suz(v, k)
        return y
    if isinstance(x, list):
        return [suz(v, anahtar) for v in x]
    if isinstance(x, str):
        return _metin(x)
    return x


def yaz(d):
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))   # tools/robot/fabrika_kart.py ile aynı biçim (sonda satır sonu yok)


def kelimeler(x):
    return re.findall(r"[^\W_]+(?:'[^\W_]+)*", x.lower())


def ozet(w):
    return hashlib.sha256(" ".join(w).encode("utf-8")).hexdigest()[:16]


def metinler(x):
    if isinstance(x, dict):
        for v in x.values():
            yield from metinler(v)
    elif isinstance(x, list):
        for v in x:
            yield from metinler(v)
    elif isinstance(x, str):
        yield x


def sorunlar(d, kamu=None):
    """Süzülmüş veride kalan iz: yasak alan · kimlik işareti · kimlik biçimi · dosya:satır · kamu özet listesindeki başlık ve 6 kelimelik alıntı."""
    s = []
    alan = set()

    def gez(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if (k in SIL or k.endswith("_en")) and k != "kaynak_sayisi":
                    alan.add(k)
                if k == "kaynak" and isinstance(v, list):
                    alan.add("kaynak[]")
                if k == "kaynak_izi" and isinstance(v, dict) and (v.get("kimlik") or v.get("alinti")):
                    alan.add("kaynak_izi.kimlik/alinti")
                gez(v)
        elif isinstance(x, list):
            for v in x:
                gez(v)
    gez(d)
    if alan:
        s.append("yasak alan: " + ", ".join(sorted(alan)))
    m = list(metinler(d))
    n = sum(1 for t in m if "⟦" in t)
    if n:
        s.append("kimlik işareti ⟦…⟧ %d" % n)
    n = sum(len(KIMLIK.findall(t)) for t in m)
    if n:
        s.append("kimlik biçimli dizgi %d" % n)
    n = sum(len(DOSYA_SATIR.findall(t)) for t in m)
    if n:
        s.append("dosya:satır %d" % n)
    if kamu:
        baslik, alti, boylar = set(kamu["baslik"]), set(kamu["alti"]), kamu["baslik_kelime"]
        b = a = 0
        for t in m:
            w = kelimeler(t)
            a += sum(1 for i in range(len(w) - 5) if ozet(w[i:i + 6]) in alti)
            b += sum(1 for n_ in boylar for i in range(len(w) - n_ + 1) if ozet(w[i:i + n_]) in baslik and " ".join(w[i:i + n_]) not in GENEL)
        if b:
            s.append("kaynak başlığı %d" % b)
        if a:
            s.append("6 kelimelik kaynak alıntısı %d" % a)
    return s


def birlesik():
    """§EN5 listesi + katalog listesi: aynı biçim, birleşik küme (başlık · altılı · başlık uzunlukları)."""
    l = [json.loads(p.read_text(encoding="utf-8")) for p in (OZET, KATALOG_OZET) if p.exists()]
    if not l:
        return None
    return {"baslik": sorted({x for d in l for x in d["baslik"]}), "alti": sorted({x for d in l for x in d["alti"]}),
            "baslik_kelime": sorted({x for d in l for x in d["baslik_kelime"]})}


def main(a):
    ham = DOSYA.read_text(encoding="utf-8")
    d = json.loads(ham)
    y = suz(d)
    y["_meta"] = {}
    kamu = birlesik()
    if "--uygula" in a:
        if yaz(y) != ham:
            DOSYA.write_text(yaz(y), encoding="utf-8")
            print("yazıldı", DOSYA.relative_to(KOK))
        else:
            print("değişiklik 0")
        return 0
    if "--sina" in a:
        h = []
        if yaz(y) != ham:
            h.append("dosya süzülmemiş: python3 tools/kur/app_hizmet_suz.py --uygula")
        h += sorunlar(d, kamu)
        # kırmızı örnekler: süzgeç ve denetim kendini sınar
        # sentetik kırmızı örnek (ham kaynak metni depoda yok): uydurma başlık ve alıntının özeti geçici listeye eklenir
        sb, sa = "Sentetik Ders Basligi Ornegi", "bu sentetik cumle yalnizca kapinin kendini sinamasi icindir"
        global _KAMU
        _KAMU = dict(_kamu()); _KAMU["baslik"] = list(_KAMU["baslik"]) + [ozet(kelimeler(sb))]
        _KAMU["alti"] = list(_KAMU["alti"]) + [ozet(kelimeler(sa)[:6])]; _KAMU["baslik_kelime"] = sorted(set(_KAMU["baslik_kelime"]) | {4})
        ornek = {"robot_kartlari": {"X": {"kaynak": [{"kimlik": "Ab3dEf7h", "ad": sb, "satir": 12, "alinti": sa}],
                                          "sira": {"sira": "pazarı seç (⟦Ab3dEf7h⟧)"}, "kart_en": {"is": "x"}, "is": "Adımı " + sb + " ile kur; " + sa}}}
        if not sorunlar(ornek):
            h.append("kırmızı örnek yakalanmadı")
        if not sorunlar({"a": "Adımı " + sb + " ile kur"}, _KAMU) or not sorunlar({"a": sa}, _KAMU):
            h.append("sentetik başlık/alıntı serbest metinde yakalanmadı")
        if sorunlar(suz(ornek), _KAMU):
            h.append("süzgeç kırmızı örneği temizlemedi: " + "; ".join(sorunlar(suz(ornek), _KAMU)))
        _KAMU = None
        if suz(suz(ornek)) != suz(ornek):
            h.append("süzgeç eşgüçlü değil")
        if suz(ornek)["robot_kartlari"]["X"].get("kaynak_sayisi") != 1:
            h.append("dayanak sayısı korunmadı")
        print("app_hizmet_suz --sina:", "GEÇTİ" if not h else "KALDI", *h, sep="\n  ")
        return 1 if h else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
