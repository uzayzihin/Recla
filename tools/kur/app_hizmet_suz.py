#!/usr/bin/env python3
"""/app hizmet kataloğu (assets/app-hizmet.json) kamu süzgeci · KİKS §EM · §EN2(a) · §EL3 · §EI2.

Neden: dosya kamuya açık (girişsiz /app Projeler › proje › robot kartı onu okur). Robot kartının «Kaynak izi» bölümü ders adını, ham
altyazı alıntısını ve satır numarasını basıyordu (denetçi #220 r4 ✗1). §EL3: kartta yalnız "dayanağı var" etiketi ve dayanak sayısı;
kaynağın adı, kimliği, alıntısı ve satır numarası görünmez. Sayfanın çalışmak için okuduğu dosya aynı süzgeçten geçer (§EN2 a).

Ne yapar (süz, eşgüçlü: süz(süz(x)) = süz(x)):
  · robot kartı kaynak[] → kaynak_sayisi (yalnız sayı) · iz_kodlari · yetenek iz listeleri · kaynak_kimligi · gorunur_ozet kalkar
  · hizmet kaynak_izi → kalkar (kimlik ve alıntı kamuda boştu, tür kartta okunmuyor)
  · İngilizce katman (kart_en · *_en · yetenek "en") alan alan aynı kapıdan geçer (KİKS §FE): aynı ön işlem (kimlik işareti kalkar), sonra
    kimlik · dosya:satır · kaynak başlığı · 6 kelimelik kaynak alıntısı aranır. Geçen değer olduğu gibi kalır; takılan değer kaynak cümlesi
    taşıyor demektir, karartılmaz, alan düşer ve kabuk EN'de o alanın Türkçesini gösterir (sayısı en_rapor() ile, hedef 0).
    TR karşılığı yapı gereği kalkan alanların İngilizcesi de kalkar (gorunur_ozet_en · alinti_en: kartta alıntı yok, §EL3).
  · son_kosu saat damgası → yalnız gün (ölçüm saati iç kayıt)
  · metin içi kimlik işaretleri "⟦XXXXXXXX⟧" (ve çevresindeki parantez) kalkar · _meta (iç üretici yolu) boşalır
  · Türkçe metin de aynı kapıdan geçer: kaynak başlığı/bölümü ya da 6 kelimelik alıntı taşıyan değer karartılmaz, alan (listede öğe) düşer
    (KİKS §EY2: kamu kartında boş/«████» işareti yok; EK 40: r6'nın karartması üç alt adımda «████» bırakıyordu). Süzgeç «████» üretmez.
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
KATALOG_OZET = KOK / "tools/kur/katalog-suzgec-ozet.json"
EN_RAPOR = KOK / "tools/kur/app-hizmet-en-rapor.json"
EN_KARAR = KOK / "tools/kur/en-karsilik-karar.json"   # KİKS §FG2: EN değer TR'nin karşılığı değil (soğuk okur) → alan düşer; yalnız yol + tür
EN_IC_AD = KOK / "tools/kur/en-ic-ad-ozet.json"       # §ER3 EN katmanda: düşen kaynak etiketlerinin özeti; «…» atfında geçerse alan düşer   # EN kipte Türkçe gösterilen alan sayısı (KİKS §FE3; hedef 0)   # kataloğa özgü liste (kur_katalog_ozet.py; denetçi #220 r5)
SIL = {"kaynak", "iz_kodlari", "iz", "bedel_kaynak", "kaynak_kimligi", "gorunur_ozet", "gorunur_ozet_en", "alinti_en"}
EN_ALAN = ("kart_en", "en")   # ve "_en" ile biten her anahtar


def en_mi(k):
    return k in EN_ALAN or k.endswith("_en")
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
    parca = set(k.get("parca") or [])
    for n in k.get("parca_kelime") or []:
        for i in range(len(w) - n + 1):
            p = w[i:i + n]
            if " ".join(p) not in GENEL and ozet(p) in parca:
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


def takildi(s, kamu=None):
    """Kapı: ön işlemden sonra kimlik · dosya:satır · kaynak başlığı · 6 kelimelik kaynak alıntısı var mı."""
    t = ISARET.sub("", s)
    return bool("⟦" in t or KIMLIK.search(t) or DOSYA_SATIR.search(t) or karart(t, kamu) != t)


def _yapraklar(x):
    if isinstance(x, dict):
        for v in x.values():
            yield from _yapraklar(v)
    elif isinstance(x, list):
        for v in x:
            yield from _yapraklar(v)
    elif isinstance(x, str):
        yield x


def _temiz(x):
    if isinstance(x, dict):
        return {k: _temiz(v) for k, v in x.items()}
    if isinstance(x, list):
        return [_temiz(v) for v in x]
    return ISARET.sub("", x) if isinstance(x, str) else x


DUS = object()
_ICAD = None


def _ic_ad():
    global _ICAD
    if _ICAD is None:
        _ICAD = json.loads(EN_IC_AD.read_text(encoding="utf-8")) if EN_IC_AD.exists() else {"ic_ad": [], "ic_ad_kelime": []}
    return _ICAD


def ic_ad_var(t, ic=None):
    """§ER3 · §FG1: FG1 terimi herhangi bir yerde ya da «…» atfının içinde kaynak iç adı (akış etiketi · düğüm adı · kaynağa özgü terim) var mı."""
    ic = ic or _ic_ad(); L, H = set(ic["ic_ad"]), set(ic.get("her_yerde") or [])
    w = kelimeler(t)   # FG1 terimleri cümle içinde de
    if any(ozet(w[i:i + n]) in H for n in ic.get("her_yerde_kelime") or [] for i in range(len(w) - n + 1)):
        return True
    for parca in re.findall(r"«([^»]*)»", t):
        w = kelimeler(parca)
        if any(ozet(w[i:i + n]) in L for n in ic["ic_ad_kelime"] for i in range(len(w) - n + 1)):
            return True
    return False


# §FG2 / §DN3: kart yüzündeki İngilizce adda marka (Türkçesinde yoksa) düşer
MARKA = re.compile(r"(?i)(?<![a-z])(google|gmail|chatgpt|youtube|instagram|facebook|whatsapp|linkedin|excel|canva)(?![a-z])")


def en_karsilik(y, karar=None):
    """Soğuk okurun «karşılık değil» dediği EN alanlar düşer (alan yolu: tools/kur/en-karsilik-karar.json). Dönüş: düşen alan sayısı."""
    karar = karar if karar is not None else (json.loads(EN_KARAR.read_text(encoding="utf-8"))["yol"] if EN_KARAR.exists() else {})
    rk, hz, n = y.get("robot_kartlari") or {}, {h.get("id"): h for h in y.get("hizmetler") or []}, 0

    def at(d, k):
        nonlocal n
        if isinstance(d, dict) and k in d:
            del d[k]; n += 1
    for yol in karar:
        m = re.fullmatch(r"([A-Z]\d+)\.(ad|para_alt_satir|evre_ad|kart\.(\w+)|yetenek\.(\w+))", yol)
        if m and m.group(1) in rk:
            r = rk[m.group(1)]
            if m.group(3):
                at(r.get("kart_en"), m.group(3))
            elif m.group(4):
                at(((r.get("uretim") or {}).get("yetenek") or {}).get(m.group(4)), "en")
            else:
                at(r, m.group(2) + "_en")
            continue
        m = re.fullmatch(r"hizmet\[(\w+)\]\.(ad|konum)", yol)
        if m and m.group(1) in hz:
            at(hz[m.group(1)], m.group(2) + "_en"); continue
        m = re.fullmatch(r"grup\[(\d+)\]\.ad", yol)
        if m and int(m.group(1)) < len(y.get("gruplar") or []):
            at(y["gruplar"][int(m.group(1))], "ad_en"); continue
        m = re.fullmatch(r"ana_sira\.(\w+)", yol)
        if m:
            at(y.get("ana_sira_en"), m.group(1)); continue
        raise SystemExit("en_karsilik: tanınmayan yol " + yol)
    for r in rk.values():   # kart yüzü markası (TR'de yoksa)
        tr = " ".join(str(r.get(k) or "") for k in ("ad", "yeni_ad", "baslik"))
        for k, d in (("ad_en", r), ("baslik", r.get("kart_en"))):
            v = (d or {}).get(k)
            if isinstance(v, str) and MARKA.search(v) and not MARKA.search(tr):
                at(d, k)
    return n


def _en_takildi(t, kamu=None):
    return takildi(t, kamu) or ic_ad_var(t)


def en_deger(v, kamu=None):
    """*_en değeri: içinde takılan bir dize varsa DUS; yoksa ön işlemden geçmiş hâli. kart_en ve ana_sira_en gibi sözlüklerde her anahtar
    ayrı alandır (alan alan): takılan anahtar düşer, ötekiler kalır."""
    if isinstance(v, dict):
        return {k: _temiz(vv) for k, vv in v.items() if k not in SIL and not any(_en_takildi(t, kamu) for t in _yapraklar(vv))}
    if any(_en_takildi(t, kamu) for t in _yapraklar(v)):
        return DUS
    return _temiz(v)


def suz(x, anahtar=None):
    if isinstance(x, dict):
        y = {}
        for k, v in x.items():
            if isinstance(v, str) and takildi(v):   # §EY2: geçmeyen değer kalkar, karartılmaz
                continue
            if k == "kaynak" and isinstance(v, list):
                y["kaynak_sayisi"] = len(v)
                continue
            if k in SIL:
                continue
            if en_mi(k):
                e = en_deger(v)
                if e is not DUS:
                    y[k] = e
                continue
            if k == "kaynak_izi" and isinstance(v, dict):   # kimlik/alıntı kamuda boş; tür kartta okunmuyor → nesne kalkar (EK 46: kamu süzgeci
                continue                                    # boş alanı takma adla doldurup her hizmete aynı çipi basıyordu)
            if k == "son_kosu" and isinstance(v, str):   # ölçüm saat damgası iç kayıttır; kartta yalnız gün kalır
                y[k] = v[:10]
                continue
            y[k] = suz(v, k)
        return y
    if isinstance(x, list):
        return [suz(v, anahtar) for v in x if not (isinstance(v, str) and takildi(v))]
    if isinstance(x, str):
        return ISARET.sub("", x)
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
                if k in SIL:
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
        parca, pboy = set(kamu.get("parca") or []), kamu.get("parca_kelime") or []
        b = a = pc = 0
        for t in m:
            w = kelimeler(t)
            a += sum(1 for i in range(len(w) - 5) if ozet(w[i:i + 6]) in alti)
            b += sum(1 for n_ in boylar for i in range(len(w) - n_ + 1) if ozet(w[i:i + n_]) in baslik and " ".join(w[i:i + n_]) not in GENEL)
            pc += sum(1 for n_ in pboy for i in range(len(w) - n_ + 1) if ozet(w[i:i + n_]) in parca and " ".join(w[i:i + n_]) not in GENEL)
        if b:
            s.append("kaynak başlığı %d" % b)
        if a:
            s.append("6 kelimelik kaynak alıntısı %d" % a)
        if pc:
            s.append("kaynak başlığı parçası %d" % pc)
    return s


# Robot kartının EN kipte kart_en'den aldığı alanlar (gösterim: magician-app.js Object.assign(r0, r0.kart_en))
KART_ALAN = ("ai_oneri", "alir", "alt_adimlar", "araclar", "baslik", "bitti_olcutu", "geri_donus", "insan_ani", "is", "log", "para", "recla",
             "sablon", "siklik", "sure", "tetik", "tur_etiketi", "verir", "yapilmaz", "yer_satiri")


def en_rapor(y):
    """EN kipte Türkçe gösterilen yuva: Türkçesi dolu, İngilizcesi yok (kapıya takılıp düştü, karşılığı olmadığı için düştü ya da hiç
    yazılmadı). Türe göre sayı + kalem kalem alan yolu (KİKS §FG3; metin yok)."""
    bos = lambda x: x in (None, "", [], {})
    say, kalem = {}, []

    def yuva(tur, yol, tr, en):
        if not bos(tr) and bos(en):
            say[tur] = say.get(tur, 0) + 1; kalem.append(yol)
    for i, g in enumerate(y.get("gruplar") or []):
        yuva("grup.ad", "grup[%d].ad" % i, g.get("ad"), g.get("ad_en"))
    for h in y.get("hizmetler") or []:
        yuva("hizmet.ad", "hizmet[%s].ad" % h.get("id"), h.get("ad"), h.get("ad_en"))
        for j, e in enumerate(h.get("evreler") or []):
            yuva("hizmet.evre_ad", "hizmet[%s].evre[%d]" % (h.get("id"), j), e.get("evre_ad"), e.get("evre_ad_en"))
    for p in y.get("projeler") or []:
        for a, ht in enumerate(p.get("hatlar") or []):
            for j, e in enumerate(ht.get("evreler") or []):
                yuva("proje.evre_ad", "proje[%s].hat[%d].evre[%d]" % (p.get("id"), a, j), e.get("evre_ad"), e.get("evre_ad_en"))
    for k, v in (y.get("ana_sira") or {}).items():
        yuva("ana_sira", "ana_sira." + k, v, (y.get("ana_sira_en") or {}).get(k))
    for rid, r in (y.get("robot_kartlari") or {}).items():
        yuva("robot.ad", rid + ".ad", r.get("yeni_ad") or r.get("ad"), r.get("ad_en"))
        yuva("robot.para_alt_satir", rid + ".para_alt_satir", r.get("para_alt_satir"), r.get("para_alt_satir_en"))
        yuva("robot.evre_ad", rid + ".evre_ad", r.get("evre_ad"), r.get("evre_ad_en"))
        ke = r.get("kart_en") or {}
        for k in KART_ALAN:
            yuva("kart." + k, rid + ".kart." + k, r.get(k), ke.get(k))
        for yk, v in ((r.get("uretim") or {}).get("yetenek") or {}).items():
            if isinstance(v, dict):
                yuva("yetenek", rid + ".yetenek." + yk, v.get("tr"), v.get("en"))
    return {"_not": "EN kipte Türkçe gösterilen alan (KİKS §FE3 · §FG3, hedef 0); kapıya takılan ya da Türkçenin karşılığı olmayan İngilizce "
                    "değer düşer, SM yazım sürecinde kendi İngilizce cümlemizle yeniden yazılır. kalem: alan yolu (metin yok)",
            "en_kipte_tr": sum(say.values()), "tur": dict(sorted(say.items())), "kalem": kalem}


def birlesik():
    """§EN5 listesi + katalog listesi: aynı biçim, birleşik küme (başlık · altılı · başlık uzunlukları)."""
    l = [json.loads(p.read_text(encoding="utf-8")) for p in (OZET, KATALOG_OZET) if p.exists()]
    if not l:
        return None
    return {"baslik": sorted({x for d in l for x in d["baslik"]}), "alti": sorted({x for d in l for x in d["alti"]}),
            "baslik_kelime": sorted({x for d in l for x in d["baslik_kelime"]}),
            "parca": sorted({x for d in l for x in d.get("parca", [])}), "parca_kelime": sorted({x for d in l for x in d.get("parca_kelime", [])})}


def main(a):
    ham = DOSYA.read_text(encoding="utf-8")
    d = json.loads(ham)
    y = suz(d)
    en_karsilik(y)
    y["_meta"] = {}
    kamu = birlesik()
    rapor = json.dumps(en_rapor(y), ensure_ascii=False, indent=1) + "\n"
    if "--uygula" in a:
        if yaz(y) != ham:
            DOSYA.write_text(yaz(y), encoding="utf-8")
            print("yazıldı", DOSYA.relative_to(KOK))
        else:
            print("değişiklik 0")
        if not EN_RAPOR.exists() or EN_RAPOR.read_text(encoding="utf-8") != rapor:
            EN_RAPOR.write_text(rapor, encoding="utf-8")
        print("EN kipte Türkçe:", en_rapor(y)["en_kipte_tr"])
        return 0
    if "--sina" in a:
        h = []
        if yaz(y) != ham:
            h.append("dosya süzülmemiş: python3 tools/kur/app_hizmet_suz.py --uygula")
        h += sorunlar(d, kamu)
        if not EN_RAPOR.exists() or EN_RAPOR.read_text(encoding="utf-8") != rapor:
            h.append("EN raporu güncel değil: python3 tools/kur/app_hizmet_suz.py --uygula")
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
        # §EY2: başlık taşıyan alt adım karartılmaz, düşer; süzgeç «████» üretmez
        z = suz({"alt_adimlar": ["ilk adım", "örnek (" + sb + ")", "son adım"], "not": sb + " notu"})   # _KAMU: sentetik liste (yukarıda)
        if z != {"alt_adimlar": ["ilk adım", "son adım"]} or "████" in json.dumps(z, ensure_ascii=False):
            h.append("başlık taşıyan alan düşmedi ya da karartıldı: %r" % z)
        if not sorunlar({"a": "Adımı " + sb + " ile kur"}, _KAMU) or not sorunlar({"a": sa}, _KAMU):
            h.append("sentetik başlık/alıntı serbest metinde yakalanmadı")
        if sorunlar(suz(ornek), _KAMU):
            h.append("süzgeç kırmızı örneği temizlemedi: " + "; ".join(sorunlar(suz(ornek), _KAMU)))
        _KAMU = None
        if suz(suz(ornek)) != suz(ornek):
            h.append("süzgeç eşgüçlü değil")
        if suz(ornek)["robot_kartlari"]["X"].get("kaynak_sayisi") != 1:
            h.append("dayanak sayısı korunmadı")
        # §FE: İngilizce alan alan kapıdan geçer: temiz değer aynen kalır, alıntı taşıyan alan düşer (karartılmaz), kimlik işareti kalkar
        _KAMU = dict(_kamu()); _KAMU["alti"] = list(_KAMU["alti"]) + [ozet(kelimeler(sa)[:6])]
        e = suz({"r": {"is": "x", "kart_en": {"is": "Sets up the step", "sablon": "see " + sa, "yer_satiri": "step (⟦Ab3dEf7h⟧)"},
                       "ad_en": "Finds the first list", "evre_ad_en": sa, "uretim": {"yetenek": {"u": {"tr": "a", "en": "plain words"}}}}})["r"]
        _KAMU = None
        if e.get("kart_en") != {"is": "Sets up the step", "yer_satiri": "step"} or e.get("ad_en") != "Finds the first list" or "evre_ad_en" in e \
                or e["uretim"]["yetenek"]["u"].get("en") != "plain words":
            h.append("İngilizce alan kapısı alan alan çalışmıyor: %r" % e)
        print("app_hizmet_suz --sina:", "GEÇTİ" if not h else "KALDI", *h, sep="\n  ")
        return 1 if h else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
