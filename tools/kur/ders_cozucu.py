# -*- coding: utf-8 -*-
"""Ders çözücü: ders kimliği → ham ders klasörü (Kontrol robotu · 5 Eki 2026 · fiş 20261005-1151).

Olay: 5 Eki 10:07 Masters bekçisi AI Graph Engineering'i (a0GjG6td) yeni kimlikle yeniden indirdi; eski klasörü
`<kampüs>/Live-Captions&Screens/<Kampüs>/00-SITEDEN-KALKAN/<aynı alt yol>` altına taşıdı (silmez; 00-OKU-BENI.md:
"Yol, kampüs köküne göre aynen korunur."). Ders yolunu elle yazan kayıtlar (cevap-dayanak.json · pilot-panel/cipler.json)
eski yolu okudu, main'de 4 test kırıldı; PR #140 yolları elle çevirdi. Her yenilemede aynı kırık döner.

Kural (tek çözücü; bütün okuyanlar buradan geçer):
  ipucu = kayıttaki klasör (Masters'a göre; 00-SITEDEN-KALKAN içerse de içermese de aynı alt yol).
  aday  = klasörün ham kimliklerinden biri (00-DERS.md künyesi "Ders kimliği" · 00-HAM-DERS.json _id · 00-ALTYAZI-OLCUM.json
          lid · 00-SAYFA.json _id; ders_haritasi.py:298 ile aynı kaynaklar) kimlikle BİREBİR aynı; hiçbiri yoksa 00-DERS.md
          metninde geçmesi (mezar taşı künyesi kimlik satırı taşımaz).
  1. canlı yol   <kampüs>/<LC>/<Kampüs>/<alt yol>
  2. siteden kalkan  <kampüs>/<LC>/<Kampüs>/00-SITEDEN-KALKAN/** içinde aynı kimlikli klasör(ler)
  3. taşındı   1 ve 2 boşsa: kampüs ağacının (<kampüs>/<LC>/<Kampüs>/**) geri kalanında aynı kimlikli klasör(ler).
                Önce ders haritası (Bilinc/orkestra/ders-haritasi/<kampüs>.jsonl; kaydın yolu diskte kimliği taşıyorsa), yoksa
                ağaç taraması (süreç içinde önbellekli; bütün Masters ~4 sn, kampüs başı ≤1,1 sn · 6 Eki ölçümü).
  Tek aday → o klasör. İki ya da daha çok aday → HATA (hangisinin kaynak olduğu belirsiz). Hiç yok → HATA.
  Yeniden indirilen ders canlı yolda YENİ kimlikle durur, eski kimliği taşımaz: eski kimlik kendiliğinden kalkana çözülür.
  Olay 2 (6 Eki 03:26): bekçi klasörü YENİDEN ADLANDIRDI (Weekly Workshop/WebMCP: … → Web & Server MCPs: …, kimlik
  01M20FC3Q9H769T66W4MFJMA28 aynı; Masters/00-YOL-TASIMA-KAYDI.json "tur": "tasi"); 1 ve 2 boş kaldı, #149 kapısı 3 kırık.
  3. adım kayıttaki yolu elle çevirmeden kimlikle bulur. Ağaçta kimlik zaten birden çok klasörde olabilir (6 Eki: 65
  kimlik, kopya klasörler); 1. adımda bulunan ders için ağaç taranmaz (eski davranış), yalnız 3. adımda iki aday = hata.

Alarm (yalnız rapor; sayfa/kayıt değiştirmez): kalkandan okunan Kaynak İzi alıntıları + aynı alt yoldaki yeni sürümde alıntı
var mı / yok / ████ henüz yazıya dökülmedi (yeni sürümde o türden ham metin yok). Ders yeniden adlandırıldı: 3. adımla
bulunan alıntılar (kayıttaki eski yol → bulunan yol + alıntı orada var mı) = Kaynak İzi yeniden doğrulama listesi.

python3 tools/kur/ders_cozucu.py coz <kimlik> <klasör>     # tek çözüm (çıkış 0 · 1 hata)
python3 tools/kur/ders_cozucu.py kimlik <kimlik> <kampüs>  # yolsuz çözüm: mutlak ders klasörü (çıkış 0 · 1 hata)
python3 tools/kur/ders_cozucu.py toplu < [{"kimlik","klasor"}…]   # JSON → JSON (test/cevap-sayfalari)
python3 tools/kur/ders_cozucu.py alarm [--json]            # cevap-dayanak.json + pilot-panel/cipler.json alarm raporu
Ortam: RECLA_OLCUM_KOK (Masters'ın bulunduğu kök; varsayılan ~/Documents/$) · DERS_HARITA (varsayılan <kök>/Bilinc/orkestra/
ders-haritasi). Masters'a ve haritaya YAZMAZ.
"""
import os, re, sys, json, pathlib

KALKAN = "00-SITEDEN-KALKAN"
BUDA = {"kareler", "ekler"}
KUNYE = re.compile(r"\*\*Ders kimliği:\*\*\s*`([^`]+)`")
# 18 §1 söz ve ekran ham dosyaları: yeni sürümde aynı türden metin var mı (alarm)
SOZ_DESEN = re.compile(r"^(00-ALTYAZI[^/]*\.(vtt|txt)|02-ALTYAZI-ASR[^/]*\.(txt|vtt))$")
OCR_AD = "kareler-ocr.jsonl"


class CozucuHata(Exception):
    """tur: 'yok' (aday 0) · 'iki' (aday >1) · 'bicim' (klasör kampüs/LC/Kampüs/alt yol değil)."""
    def __init__(self, mesaj, tur="yok"):
        Exception.__init__(self, mesaj)
        self.tur = tur


def masters_kok():
    return pathlib.Path(os.environ.get("RECLA_OLCUM_KOK") or os.path.join(os.path.expanduser("~"), "Documents", "$")) / "Masters"


def bol(klasor):
    """(kampüs kökü 3 parça, alt yol) · alt yoldan 00-SITEDEN-KALKAN parçası düşer."""
    p = [x for x in str(klasor).strip("/").split("/") if x]
    if len(p) < 4:
        raise CozucuHata("klasör kampüs/LC/Kampüs/alt yol biçiminde değil: %s" % klasor, "bicim")
    alt = [x for x in p[3:] if x != KALKAN]
    if not alt:
        raise CozucuHata("alt yol boş: %s" % klasor, "bicim")
    return p[:3], alt


def kunye_kimlik(ders_md):
    try:
        t = ders_md.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None, ""
    m = KUNYE.search(t)
    return (m.group(1).strip() if m else None), t


def _json_alan(p, alan):
    try:
        v = json.loads(p.read_text(encoding="utf-8", errors="replace")).get(alan)
    except (OSError, ValueError, AttributeError):
        return None
    return v.strip() if isinstance(v, str) and v.strip() else None


def kimlikleri(klasor):
    """Klasörün ham kimlikleri (ders_haritasi.py:298 sırası ile aynı kaynaklar): künye · 00-HAM-DERS _id · OLCUM lid · SAYFA _id."""
    k, t = kunye_kimlik(klasor / "00-DERS.md")
    ham = {x for x in (k, _json_alan(klasor / "00-HAM-DERS.json", "_id"), _json_alan(klasor / "00-ALTYAZI-OLCUM.json", "lid"),
                       _json_alan(klasor / "00-SAYFA.json", "_id")) if x}
    return ham, t


def kimlik_tasir(klasor, kimlik):
    """Ham kimlik alanlarından biri BİREBİR; hiçbiri yoksa (mezar taşı künyesi) 00-DERS.md metninde geçmesi."""
    ham, t = kimlikleri(klasor)
    if ham:
        return kimlik in ham
    return bool(t) and kimlik in t


_KALKAN_ON = {}


def _kalkan_dersleri(kok):
    """kalkan ağacındaki ders klasörleri (00-DERS.md'li; kareler/ekler/_ budanır) · süreç içinde önbellekli."""
    anahtar = str(kok)
    if anahtar not in _KALKAN_ON:
        ds = []
        if kok.is_dir():
            for k, dirs, files in os.walk(str(kok)):
                dirs[:] = sorted(d for d in dirs if d not in BUDA and not d.startswith(("_", ".")))
                if "00-DERS.md" in files:
                    ds.append(pathlib.Path(k))
                    dirs[:] = []
        _KALKAN_ON[anahtar] = ds
    return _KALKAN_ON[anahtar]


_AGAC_ON = {}
_HARITA_ON = {}


def _agac(taban):
    """kampüs ağacının kimlik dizini: ({ham kimlik: [klasör]}, [(ham kimliği olmayan klasör, 00-DERS.md metni)]) · önbellekli."""
    anahtar = str(taban)
    if anahtar not in _AGAC_ON:
        dizin, kimliksiz = {}, []
        if taban.is_dir():
            for k, dirs, files in os.walk(anahtar):
                dirs[:] = sorted(d for d in dirs if d not in BUDA and not d.startswith(("_", ".")))
                if "00-DERS.md" in files:
                    d = pathlib.Path(k)
                    ham, t = kimlikleri(d)
                    for x in ham:
                        dizin.setdefault(x, []).append(d)
                    if not ham:
                        kimliksiz.append((d, t))
                    dirs[:] = []
        _AGAC_ON[anahtar] = (dizin, kimliksiz)
    return _AGAC_ON[anahtar]


def harita_kok(masters):
    return pathlib.Path(os.environ.get("DERS_HARITA") or (pathlib.Path(masters).parent / "Bilinc" / "orkestra" / "ders-haritasi"))


def _harita(masters, kampus):
    """ders haritası <kampüs>.jsonl → {kimlik: [Masters'a göre yol]} · yoksa {} · önbellekli."""
    p = harita_kok(masters) / ("%s.jsonl" % kampus)
    anahtar = str(p)
    if anahtar not in _HARITA_ON:
        h = {}
        try:
            satirlar = p.read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError:
            satirlar = []
        for l in satirlar:
            try:
                o = json.loads(l)
            except ValueError:
                continue
            if not isinstance(o, dict) or not o.get("yol"):
                continue
            for x in set([o.get("kimlik")] + list(o.get("kimlikler") or [])):
                if x:
                    h.setdefault(x, []).append(o["yol"])
        _HARITA_ON[anahtar] = h
    return _HARITA_ON[anahtar]


def _onbellek_temizle():
    _KALKAN_ON.clear()
    _AGAC_ON.clear()
    _HARITA_ON.clear()


def adaylar(kimlik, klasor, masters=None):
    """[(yol, 'canli'|'kalkan')] · kimliği künyesinde taşıyan bütün klasörler."""
    m = pathlib.Path(masters) if masters else masters_kok()
    kok3, alt = bol(klasor)
    taban = m.joinpath(*kok3)
    out = []
    canli = taban.joinpath(*alt)
    if (canli / "00-DERS.md").is_file() and kimlik_tasir(canli, kimlik):
        out.append((canli, "canli"))
    for d in _kalkan_dersleri(taban / KALKAN):
        if kimlik_tasir(d, kimlik):
            out.append((d, "kalkan"))
    return out


def tasinmis_adaylar(kimlik, klasor, masters=None):
    """[(yol, 'tasindi')] · canlı yol ve kalkan dışında, kampüs ağacında kimliği taşıyan klasörler (bekçi yeniden adlandırdı/taşıdı).
    Önce ders haritası (diskte doğrulanan kayıtlar); harita yoksa ya da bayatsa (kayıt yolu kimliği taşımıyor) ağaç taraması.
    Yalnız coz() 1. ve 2. adım boş dönünce çağırır: canlı yol ve kalkan bu kimliği taşımıyor, ayrıca dışlanmaz."""
    m = pathlib.Path(masters) if masters else masters_kok()
    kok3, _ = bol(klasor)
    taban = m.joinpath(*kok3)
    h = []
    for y in _harita(m, kok3[0]).get(kimlik, []):   # harita kaydı başka kampüs köküne düşerse aday değil
        d = m / y
        if d not in h and taban in d.parents and (d / "00-DERS.md").is_file() and kimlik_tasir(d, kimlik):
            h.append(d)
    if not h:
        dizin, kimliksiz = _agac(taban)
        h = list(dizin.get(kimlik, [])) + [d for d, t in kimliksiz if kimlik in t]
    return [(d, "tasindi") for d in h]


def coz(kimlik, klasor, masters=None):
    """(mutlak klasör, 'canli'|'kalkan'|'tasindi'); önce canlı yol, yoksa kalkan, yoksa kampüs ağacı; 0 ya da >1 aday → CozucuHata."""
    a = adaylar(kimlik, klasor, masters) or tasinmis_adaylar(kimlik, klasor, masters)
    m = pathlib.Path(masters) if masters else masters_kok()
    if not a:
        raise CozucuHata("%s: ders yok (canlı yolda, %s altında ve kampüs ağacında kimliği taşıyan 00-DERS.md yok): %s"
                         % (kimlik, KALKAN, klasor))
    if len(a) > 1:
        raise CozucuHata("%s: iki aday · %s" % (kimlik, " · ".join("%s %s" % (t, os.path.relpath(str(y), str(m))) for y, t in a)), "iki")
    return a[0]


def coz_dosya(kimlik, yol, masters=None):
    """Masters'a göre dosya yolu (klasör/dosya) → (mutlak dosya, kaynak)."""
    d, t = coz(kimlik, os.path.dirname(str(yol)), masters)
    return d / os.path.basename(str(yol)), t


# ---- yolsuz çözüm: yalnız kimlik + kampüs (Olay 3, 7 Eki 00:14) ----
# Bekçi modül klasörlerine sıra öneki ekledi ("3. Selling The Future" → "(04) 3. Selling The Future"; Masters/00-YOL-TASIMA-KAYDI.json);
# yolu anahtar tutan girdi kilidi (test/kilit/supervise-girdi.sha256 'KOK/Masters/…') ve testte elle yazılmış ders yolu kırıldı, içerik bayt
# bayt aynıydı. Kalıcı kural: ders dosyası yolla değil (kampüs, kimlik, ders klasörüne göre dosya) üçlüsüyle anılır; klasör adları,
# modül sırası ve önekler anahtara girmez. Arama kökü <kampüs>/Live-Captions&Screens (Kampüs klasörü dahil her ad değişebilir).

def kampus_tabani(kampus, masters=None):
    m = pathlib.Path(masters) if masters else masters_kok()
    return m / kampus / "Live-Captions&Screens"


def kimlikle(kimlik, kampus, masters=None):
    """(mutlak ders klasörü, 'kimlik') · yol ipucu yok: kampüs ağacında (kalkan dahil) ham kimliği BİREBİR taşıyan klasör; hiçbiri yoksa
    00-DERS.md metninde anılan (künyesiz mezar taşı). 0 ya da >1 aday → CozucuHata ('yok' · 'iki'). Masters'a YAZMAZ."""
    taban = kampus_tabani(kampus, masters)
    dizin, kimliksiz = _agac(taban)
    a = list(dizin.get(kimlik, [])) or [d for d, t in kimliksiz if kimlik in t]
    if not a:
        raise CozucuHata("%s: ders yok (%s ağacında kimliği taşıyan 00-DERS.md yok)" % (kimlik, kampus))
    if len(a) > 1:
        raise CozucuHata("%s: iki aday · %s" % (kimlik, " · ".join(os.path.relpath(str(d), str(taban)) for d in a)), "iki")
    return a[0], "kimlik"


def ders_belirteci(yol, masters=None):
    """Masters'taki bir ders dosyası → (kampüs, kimlik, ders klasörüne göre yol) ya da None (ders klasöründe değil · kimliksiz · kimlik
    geri çözülünce başka klasöre gidiyor). Geri çözüm şartı: belirteç yazıldığı dosyaya döner (kopya klasörde kimlik 'iki aday' = None)."""
    m = os.path.realpath(str(pathlib.Path(masters) if masters else masters_kok()))
    rp = os.path.realpath(str(yol))
    if not rp.startswith(m + os.sep):
        return None
    p = rp[len(m) + 1:].split(os.sep)
    if len(p) < 4 or p[1] != "Live-Captions&Screens":
        return None
    kampus, taban = p[0], os.path.join(m, p[0], p[1])
    d = os.path.dirname(rp)
    while d.startswith(taban + os.sep) and not os.path.isfile(os.path.join(d, "00-DERS.md")):
        d = os.path.dirname(d)
    if not d.startswith(taban + os.sep):
        return None
    ham, t = kimlikleri(pathlib.Path(d))
    for k in sorted(ham):
        try:
            g, _ = kimlikle(k, kampus, m)
        except CozucuHata:
            continue
        if os.path.realpath(str(g)) == d:
            return kampus, k, os.path.relpath(rp, d)
    return None


def yol_coz(dosya, masters=None):
    """Kimliksiz atıf (yalnız Masters'a göre dosya yolu; kontrol_referans): (mutlak dosya, 'canli'|'kalkan'|None).
    Canlı yolda dosya varsa o (eski davranış); yoksa aynı alt yolun kalkan karşılığı; ikisi de yoksa canlı yol + None.
    Kimlik bilinmediği için yeni sürümde AYNI ADLI dosya varsa onu okur: kimlikli atıf için coz_dosya kullan."""
    m = pathlib.Path(masters) if masters else masters_kok()
    kok3, alt = bol(os.path.dirname(str(dosya)))
    ad = os.path.basename(str(dosya))
    canli = m.joinpath(*kok3).joinpath(*alt) / ad
    if canli.is_file():
        return canli, "canli"
    k = m.joinpath(*kok3) / KALKAN
    k = k.joinpath(*alt) / ad
    if k.is_file():
        return k, "kalkan"
    return canli, None


def goreli(yol, masters=None):
    m = pathlib.Path(masters) if masters else masters_kok()
    return os.path.relpath(str(yol), str(m))


# ---- alarm (yalnız okur, yalnız rapor) ----

def _katla(s):
    return re.sub(r"\s+", " ", str(s).replace(" / ", " ")).strip().lower()


def _noktasiz(s):
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", _katla(s))).strip()


def _vtt_metin(t):
    out = []
    for l in t.splitlines():
        s = l.strip()
        if not s or s == "WEBVTT" or "-->" in s or s.isdigit() or s.startswith(("NOTE", "Kind:", "Language:")):
            continue
        out.append(re.sub(r"<[^>]+>", "", s))
    return " ".join(out)


def _dosya_metni(p):
    t = p.read_text(encoding="utf-8", errors="replace")
    if p.suffix == ".jsonl":
        sat = []
        for l in t.splitlines():
            if l.strip().startswith("{"):
                try:
                    o = json.loads(l)
                except ValueError:
                    continue
                sat.append(str(o.get("metin") or o.get("text") or ""))
        return sat
    if p.suffix == ".vtt":
        return [_vtt_metin(t)]
    return [t]


def yeni_surum(dosya_adi, metin, canli_klasor):
    """Aynı alt yoldaki yeni sürümde alıntı: ('var', dosya) · ('yok', dosyalar) · ('████', sebep)."""
    if not canli_klasor.is_dir():
        return "████", "yeni sürüm klasörü yok"
    ocr = dosya_adi.endswith(".jsonl")
    if ocr:
        aday = [canli_klasor / OCR_AD] if (canli_klasor / OCR_AD).is_file() else []
    else:
        aday = sorted(p for p in canli_klasor.iterdir() if p.is_file() and SOZ_DESEN.match(p.name))
    if not aday:
        return "████", "henüz yazıya dökülmedi (yeni sürümde %s yok)" % ("ekran okuması" if ocr else "altyazı/ASR")
    h, hn = _katla(metin), _noktasiz(metin)
    for p in aday:
        if any(h in _katla(x) for x in _dosya_metni(p)):
            return "var", p.name
    for p in aday:   # yeni ASR noktalama basar ("orchestrator, the maestro."): sözcükler aynı, noktalama farklı
        if any(hn in _noktasiz(x) for x in _dosya_metni(p)):
            return "var (yalnız noktalama düzlemeli)", p.name
    return "yok", " · ".join(p.name for p in aday)


def alintilar(depo):
    """Kaynak İzi gösterilen alıntılar: (kayıt, kimlik, klasör ipucu, dosya, metin)."""
    out = []
    d = json.loads((depo / "tools/kur/cevap-dayanak.json").read_text(encoding="utf-8"))["kimlikler"]
    for i, e in d.items():
        for a in e["alinti"]:
            out.append(("cevap-dayanak.json", e["tam_kimlik"], e["klasor"], a["dosya"], a["metin"]))
    c = json.loads((depo / "tools/kur/pilot-panel/cipler.json").read_text(encoding="utf-8"))["soz"]
    for key, s in c.items():
        out.append(("pilot-panel/cipler.json", key.split("|")[0], os.path.dirname(s["yol"]), os.path.basename(s["yol"]), s["cumle"]))
    return out


def alarm(depo, masters=None):
    m = pathlib.Path(masters) if masters else masters_kok()
    satir, hata, canli, adlandi = [], [], 0, []
    for kayit, kim, kla, dosya, metin in alintilar(depo):
        try:
            d, t = coz(kim, kla, m)
        except CozucuHata as e:
            hata.append({"kayit": kayit, "kimlik": kim, "hata": str(e)})
            continue
        if t == "canli":
            canli += 1
            continue
        if t == "tasindi":   # ders yeniden adlandırıldı/taşındı: alıntı bulunan klasörde yeniden doğrulanır
            durum, ne = yeni_surum(dosya, metin, d)
            adlandi.append({"kayit": kayit, "kimlik": kim, "dosya": dosya, "alinti": metin, "eski": kla, "yeni": goreli(d, m),
                            "alinti_durumu": durum, "ayrinti": ne})
            continue
        kok3, alt = bol(kla)
        durum, ne = yeni_surum(dosya, metin, m.joinpath(*kok3).joinpath(*alt))
        satir.append({"kayit": kayit, "kimlik": kim, "dosya": dosya, "alinti": metin, "okunan": goreli(d / dosya, m),
                      "yeni_surum": durum, "ayrinti": ne})
    return {"canli": canli, "kalkan": satir, "yeniden_adlandirildi": adlandi, "hata": hata}


def _depo():
    return pathlib.Path(__file__).resolve().parents[2]


def main(argv):
    if len(argv) >= 3 and argv[0] == "coz":
        try:
            d, t = coz(argv[1], argv[2])
        except CozucuHata as e:
            print("HATA " + str(e))
            return 1
        print("%s\t%s" % (t, goreli(d)))
        return 0
    if len(argv) >= 3 and argv[0] == "kimlik":
        try:
            d, _ = kimlikle(argv[1], argv[2])
        except CozucuHata as e:
            print("HATA " + str(e))
            return 1
        print(str(d))
        return 0
    if argv[:1] == ["toplu"]:
        out = []
        for g in json.load(sys.stdin):
            try:
                d, t = coz(g["kimlik"], g["klasor"])
                out.append({"yol": str(d), "kaynak": t})
            except CozucuHata as e:
                out.append({"hata": str(e)})
        json.dump(out, sys.stdout, ensure_ascii=False)
        return 0
    if argv[:1] == ["alarm"]:
        r = alarm(_depo())
        if "--json" in argv:
            json.dump(r, sys.stdout, ensure_ascii=False, indent=1)
            return 0
        print("ders çözücü alarm: canlı yoldan okunan %d alıntı · %s'dan okunan %d · ders yeniden adlandırıldı %d · çözülemeyen %d"
              % (r["canli"], KALKAN, len(r["kalkan"]), len(r["yeniden_adlandirildi"]), len(r["hata"])))
        for s in r["kalkan"]:
            print("  %s · %s · %s · \"%s\" → yeni sürüm: %s (%s)" % (s["kayit"], s["kimlik"], s["dosya"], s["alinti"], s["yeni_surum"], s["ayrinti"]))
        if r["yeniden_adlandirildi"]:
            print("ders yeniden adlandırıldı · Kaynak İzi yeniden doğrulama listesi (kayıttaki yol elle çevrilmez; kimlik yeter):")
        for s in r["yeniden_adlandirildi"]:
            print("  %s · %s · %s · \"%s\"\n    eski: %s\n    yeni: %s\n    alıntı yeni klasörde: %s (%s)"
                  % (s["kayit"], s["kimlik"], s["dosya"], s["alinti"], s["eski"], s["yeni"], s["alinti_durumu"], s["ayrinti"]))
        for h in r["hata"]:
            print("  HATA %s · %s" % (h["kayit"], h["hata"]))
        return 1 if r["hata"] else 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
