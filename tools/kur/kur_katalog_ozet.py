#!/usr/bin/env python3
"""/app hizmet kataloğuna özgü kamu süzgeci özet listesi: tools/kur/katalog-suzgec-ozet.json (KİKS §EM · §EN5 · §EW1).

Neden (denetçi #220 r5): katalog kapısı serbest metni yalnız /developers'ın özet listesiyle (56 başlık · 217 altılı) tarıyordu; katalogdaki
109 ders adının 12'sini, 1.679 alıntının 20'sini yakalıyordu. Bu liste ham katalogdan (assets/app-hizmet.json'un süzülmemiş hâli; depo dışında,
Bilinç merkezinde) üretilir: ham metin dosyaya yazılmaz, yalnız sha256 özetinin ilk 16 hanesi (kur_kamu_suzgec_ozet.py ile aynı biçim ve
normalleştirme; tarayıcılar iki listeyi birlikte kullanır).
  baslik       ders adlarının (ve İngilizce evre adlarının) kelime dizisi özeti; 2+ kelimeli adlar (tek kelime yanlış alarm üretir)
  baslik_kelime  bu adların kelime sayıları (sayfada aynı uzunlukta pencere aranır)
  alti         her alıntının ardışık 6 kelimelik dizilerinin özeti; 6 kelimeden kısa alıntı (3+ kelime) bütün hâliyle başlık kümesine girer
  parca        adın noktalamayla ayrılan (: ( ) & , – —) 3+ kelimelik bölümlerinin özeti (EK 39: İngilizce katmanda başlık tam değil bölüm
               olarak geçiyordu, ör. «Ad: alt başlık» · «Ad (ek)»); bölümün kendisi bir başlıktır. Her ardışık parça değil: o, sıradan
               İngilizceyi de yakalıyordu (ölçüm: kabuk sözlüğünde 3 yanlış alarm)
  parca_kelime bu bölümlerin kelime sayıları

  python3 tools/kur/kur_katalog_ozet.py [--kaynak YOL]             kaynaktan yeniden yazar (yalnız yerelde; ham kaynak gerekir)
  python3 tools/kur/kur_katalog_ozet.py --kaynakla [--kaynak YOL]  dosya kaynakla aynı mı (fark varsa çıkış 1)
  python3 tools/kur/kur_katalog_ozet.py --sina                      YALNIZ özet dosyasını sınar (ham kaynak okunmaz; CI/test bunu koşar)
"""
import hashlib
import json
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parents[2]
DOSYA = KOK / "tools/kur/katalog-suzgec-ozet.json"
_HAM = "Bilinc/orkestra/plan-anlik/20261019-APP-KABUK-CLAUDE/ham-merkez/app-hizmet-ham-20261020.json"
KAYNAK = next((b / _HAM for b in (KOK.parent, KOK.parent.parent) if (b / _HAM).exists()), KOK.parent / _HAM)   # depo kökü ya da worktree
ATLA = {"ai automation", "seo aeo geo"}   # genel terim (kur_kamu_suzgec_ozet.ATLA ilkesi)
# bölüm olarak sıradan İngilizce zaman ifadesi (bir ders adının parantez içi eki; kabuğun EN sözlüğünde kendi cümlemizde geçer)
ATLA_BOLUM = {"before the call"}
BOLUM = re.compile(r"\s*[:()&,\u2013\u2014]\s*")


def kelimeler(x):
    return re.findall(r"[^\W_]+(?:'[^\W_]+)*", x.lower())


def ozet(w):
    return hashlib.sha256(" ".join(w).encode("utf-8")).hexdigest()[:16]


def uret(kaynak):
    d = json.loads(pathlib.Path(kaynak).read_text(encoding="utf-8"))
    adlar, alintilar = set(), set()
    for r in d.get("robot_kartlari", {}).values():
        for k in r.get("kaynak") or []:
            if k.get("ad"):
                adlar.add(k["ad"])
            if k.get("alinti"):
                alintilar.add(k["alinti"])
        if r.get("evre_ad_en"):
            adlar.add(r["evre_ad_en"])
    for h in d.get("hizmetler", []):
        if h.get("alinti_en"):
            alintilar.add(h["alinti_en"])
        ki = h.get("kaynak_izi") or {}
        if ki.get("alinti"):
            alintilar.add(ki["alinti"])
    baslik, boy, alti, parca, pboy = set(), set(), set(), set(), set()
    for a in adlar:
        w = kelimeler(a)
        if len(w) >= 2 and " ".join(w) not in ATLA:
            baslik.add(ozet(w)); boy.add(len(w))
        for b in BOLUM.split(a):
            bw = kelimeler(b)
            if len(bw) >= 3 and bw != w and " ".join(bw) not in ATLA | ATLA_BOLUM:
                parca.add(ozet(bw)); pboy.add(len(bw))
    for a in alintilar:
        w = kelimeler(a)
        if len(w) >= 6:
            for i in range(len(w) - 5):
                alti.add(ozet(w[i:i + 6]))
        elif len(w) >= 3:
            baslik.add(ozet(w)); boy.add(len(w))
    return {"_not": "sha256 ilk 16 hane; ham metin yok · üretici tools/kur/kur_katalog_ozet.py (ham katalog depo dışında)",
            "kaynak_sayisi": {"ad": len(adlar), "alinti": len(alintilar)},
            "baslik_kelime": sorted(boy), "baslik": sorted(baslik), "alti": sorted(alti),
            "parca_kelime": sorted(pboy), "parca": sorted(parca)}


def yaz(d):
    return json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n"


def sina():
    h = []
    try:
        d = json.loads(DOSYA.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        return ["dosya okunamadı: %s" % e]
    hx = re.compile(r"^[0-9a-f]{16}$")
    for k in ("baslik", "alti", "parca"):
        v = d.get(k)
        if not isinstance(v, list) or not v:
            h.append("%s boş" % k); continue
        if v != sorted(set(v)):
            h.append("%s sıralı/tekil değil" % k)
        if not all(hx.match(x) for x in v):
            h.append("%s 16 haneli küçük hex değil" % k)
    bk = d.get("baslik_kelime")
    if not isinstance(bk, list) or not bk or min(bk) < 2:
        h.append("baslik_kelime ≥ 2 değil")
    pk = d.get("parca_kelime")
    if not isinstance(pk, list) or not pk or min(pk) < 3:
        h.append("parca_kelime ≥ 3 değil")
    ks = d.get("kaynak_sayisi") or {}
    if ks.get("ad", 0) < 100 or ks.get("alinti", 0) < 1600:
        h.append("kaynak sayısı beklenenin altında (ad %s · alıntı %s)" % (ks.get("ad"), ks.get("alinti")))
    if re.search(r"[A-Za-z]{4,} [A-Za-z]{4,}", DOSYA.read_text(encoding="utf-8").replace(d.get("_not", ""), "")):
        h.append("dosyada düz metin dizisi var (ham metin yazılmaz)")
    return h


def main(a):
    kaynak = a[a.index("--kaynak") + 1] if "--kaynak" in a else KAYNAK
    if "--sina" in a:
        h = sina()
        print("kur_katalog_ozet --sina:", "GEÇTİ" if not h else "KALDI", *h, sep="\n  ")
        return 1 if h else 0
    yeni = yaz(uret(kaynak))
    if "--kaynakla" in a:
        ayni = DOSYA.exists() and DOSYA.read_text(encoding="utf-8") == yeni
        print("kaynakla aynı" if ayni else "FARK: python3 tools/kur/kur_katalog_ozet.py")
        return 0 if ayni else 1
    DOSYA.write_text(yeni, encoding="utf-8")
    d = json.loads(yeni)
    print("yazıldı %s · ad %d · alıntı %d · başlık özeti %d · altılı %d · başlık parçası %d" % (DOSYA.relative_to(KOK), d["kaynak_sayisi"]["ad"], d["kaynak_sayisi"]["alinti"], len(d["baslik"]), len(d["alti"]), len(d["parca"])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
