#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fabrika robot kartları · tek envanterden üç görünüş (DKS §DM · m1 b1 C1 (b)).

NEDEN: m1 b1'in 18 iç robotu C1'de 0/18 çıktı; /robots kartı 0/18 (robots/kalici.json yalnız 18 kadro rolünü taşıyor), /sahne/fabrika
hat.json 18/18, /app app-hizmet.json 15/18 (R001 R002 R004 yok). §DM1: kart yüzeyi /robots (kalici.json); /sahne/fabrika ve /app aynı
envanterin görünüşleri, TEK envanterden basılır (tek kod ilkesi). §DM2: tek fiş, robots envanteri yeniden basım.

TEK KAYNAK: assets/sahne-fabrika/hat.json (hat_bas.py ← Bilinc/motor-ders/fabrika/uretim-hatti.json ← EK/recla.json). Bu araç ad,
aşama, sıra, tür, durum, yürütme ve huniyi YALNIZ oradan alır; elle ad/sayı 0.
LİSTE: TEK PLAN :53 m1 b1 satırı (kapısı "iç" 18 robot). Liste plandan; sayılar hat.json'dan.

Yazdığı üç yer (hepsi kapıdan geçerse; biri düşerse hiçbir dosya yazılmaz):
  1) robots/kalici.json "fabrika" alt ağacı (18 kadro rolüne dokunmaz; kalici.py tam basımda aynı işlevi çağırır)
  2) assets/app-hizmet.json robot_kartlari: listede olup kartı olmayan robot (bugün R001 R002 R004) hat.json alanlarıyla eklenir;
     var olan karta dokunulmaz
  3) /robots (robots/index.html) + KA22 eski sayfa (old/robots.html): "fabrika-robotlar" bölümü yerleştirilir (defter_yerlestir.py
     kalıbı: sayfanın geri kalanı değişmez; yeniden koşulabilir, bölüm varsa yerine yenisi)

  python3 tools/robot/fabrika_kart.py            yazar
  python3 tools/robot/fabrika_kart.py --kuru     yazma 0; özet
  python3 tools/robot/fabrika_kart.py --sina     yazma 0; kırmızı örnekler (eksik kart · uydurma kimlik · elle ad · yasak iz) + yeşil gerçek veri
"""
import html
import json
import pathlib
import re
import sys

BURASI = pathlib.Path(__file__).resolve().parent
DEPO = BURASI.parent.parent
HAT = DEPO / "assets" / "sahne-fabrika" / "hat.json"
KALICI = DEPO / "robots" / "kalici.json"
APP = DEPO / "assets" / "app-hizmet.json"
SAYFALAR = ("robots/index.html", "old/robots.html")   # canlı /robots + KA22 eski kök sayfa (tools/kur/ka22-tasima.json: robots.html)

# TEK PLAN :53 m1 b1 (Bilinc/orkestra/plan-anlik/20261008-ULTIMATE-PLAN-sef-9ad7c796.md) · "Kapısı "iç" olan 18 robot"
M1_B1 = ("R001 R002 R004 A002 A004 A011 A014 A016 A017 A018 A021 A022 A023 A024 A027 A029 A030 A031").split()
KIMLIK = re.compile(r"^[RA]\d{3}$")
DURUM_AD = {"VAR": ("kurulu", "installed"), "YARIM": ("yarım", "partial"), "YOK": ("yok", "missing")}   # /sahne/fabrika ile aynı sözcükler
YURUTME_AD = {"bekliyor": ("bekliyor", "waiting"), "kosuyor": ("koşuyor", "running"), "elle-1": ("elle bir kez yapıldı", "done once by hand"),
              "denetlendi": ("denetlendi", "audited"), "kapida": ("kapıda", "at the gate"), "kapali": ("kapandı", "closed")}
TUR_ETIKET = {"robot": "robot", "tool": "araç", "skill": "beceri", "engine": "motor", "loop": "döngü", "system": "sistem",
              "workflow": "akış", "swarm": "sürü", "belirsiz": "iç adım"}   # engine/system/tool: app-hizmet.json'daki mevcut etiketler
# görünür metinde olmayacak izler (gorunur-ad-kurali · sayfada "ders" yok · yol/araç adı yok)
YASAK = re.compile(r"(?i)(?<![a-zçğıöşü])ders(?![a-zçğıöşü])|robotlar/|bilinc/|\.py\b|\.json\b|n8n|hunter|gemini|supabase|google|"
                   r"places|semrush|[\w.-]+@[\w-]+\.|/users/")


class FabrikaDurdu(SystemExit):
    pass


def hat_oku(yol=HAT):
    h = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    al = h["alanlar"]
    i = {a: al.index(a) for a in ("id", "kampus", "evre", "sira", "tur", "durum", "ad", "yurutme", "huni")}
    satir = {}
    evre_sira = {}
    for k in h["kalem"]:
        evre_sira.setdefault((k[i["kampus"]], k[i["evre"]]), []).append(k[i["id"]])
    for k in h["kalem"]:
        kid, kamp, ev = k[i["id"]], k[i["kampus"]], k[i["evre"]]
        satir[kid] = {
            "kimlik": kid, "kampus": kamp, "evre": ev, "sira": k[i["sira"]],
            "adim": evre_sira[(kamp, ev)].index(kid) + 1,
            "tur": h["turler"][k[i["tur"]]], "durum": h["durumlar"][k[i["durum"]]], "ad": k[i["ad"]],
            "yurutme": h["yurutme"][k[i["yurutme"]]] if isinstance(k[i["yurutme"]], int) and k[i["yurutme"]] < len(h["yurutme"]) else "bekliyor",
            "huni": h["huniler"][k[i["huni"]]] if isinstance(k[i["huni"]], int) and 0 <= k[i["huni"]] < len(h["huniler"]) else "",
            "evre_ad": h.get("evre_ad", {}).get("%s%d" % (kamp, ev), ""),
        }
    return {"surum": h["surum"], "kaynak": h["kaynak"], "satir": satir}


def kalici_bolumu(hat):
    """kalici.json 'fabrika' alt ağacı: plan listesindeki her robot için kart (yalnız hat.json alanları)."""
    eksik = [x for x in M1_B1 if x not in hat["satir"]]
    if eksik:
        raise FabrikaDurdu("fabrika: %s hat.json'da yok. YAZILMADI" % " ".join(eksik))
    kartlar = []
    for x in M1_B1:
        s = hat["satir"][x]
        kartlar.append({"kimlik": x, "ad": s["ad"], "evre": s["evre"], "evre_ad": s["evre_ad"], "sira": s["sira"], "tur": s["tur"],
                        "durum": s["durum"], "yurutme": s["yurutme"], "huni": s["huni"], "gorunus": ["/sahne/fabrika", "/app"]})
    say = {d: sum(1 for k in kartlar if k["durum"] == d) for d in DURUM_AD}
    return {"liste": "m1 b1", "kaynak": hat["kaynak"], "hat_surum": hat["surum"], "robot_sayisi": len(kartlar), "durum_sayisi": say,
            "durum_ad": {d: list(v) for d, v in DURUM_AD.items()}, "yurutme_ad": {d: list(v) for d, v in YURUTME_AD.items()},
            "robotlar": kartlar}


def kapi_kalici(bolum, hat):
    """YAPI: kart kümesi == plan listesi (sıra dahil) · her alan hat.json'la birebir (elle ad/sayı 0) · sayılar karttan · yasak iz 0."""
    gelen = [k.get("kimlik") for k in bolum.get("robotlar", [])]
    if gelen != M1_B1:
        raise FabrikaDurdu("fabrika YAPI: kart kümesi plan listesiyle aynı değil (eksik %s · fazla %s). YAZILMADI"
                           % ([x for x in M1_B1 if x not in gelen], [x for x in gelen if x not in M1_B1]))
    for k in bolum["robotlar"]:
        if not KIMLIK.match(k["kimlik"]):
            raise FabrikaDurdu("fabrika YAPI: kimlik biçim dışı %r. YAZILMADI" % k["kimlik"])
        s = hat["satir"].get(k["kimlik"])
        for a in ("ad", "evre", "evre_ad", "sira", "tur", "durum", "yurutme", "huni"):
            if s is None or k.get(a) != s[a]:
                raise FabrikaDurdu("fabrika YAPI: %s.%s hat.json'dan değil (tek kaynak). YAZILMADI" % (k["kimlik"], a))
        if not k["ad"]:
            raise FabrikaDurdu("fabrika YAPI: %s adsız. YAZILMADI" % k["kimlik"])
    if bolum.get("robot_sayisi") != len(bolum["robotlar"]):
        raise FabrikaDurdu("fabrika YAPI: robot_sayisi karttan sayılmamış. YAZILMADI")
    if bolum.get("durum_sayisi") != {d: sum(1 for k in bolum["robotlar"] if k["durum"] == d) for d in DURUM_AD}:
        raise FabrikaDurdu("fabrika YAPI: durum_sayisi karttan sayılmamış. YAZILMADI")
    ham = json.dumps(bolum, ensure_ascii=False)
    y = YASAK.search(ham.replace("/sahne/fabrika", " ").replace("/app", " "))
    if y:
        raise FabrikaDurdu("fabrika METİN: yasak iz (%s…). YAZILMADI" % y.group(0)[:3])
    return True


def app_kartlari(hat, app):
    """app-hizmet.json'da kartı olmayan liste robotu için kart: alanlar hat.json'dan; kaynakta olmayan alan boş (uydurma 0)."""
    rk = app["robot_kartlari"]
    sira = {g["ad"]: g["sira"] for g in app.get("gruplar", [])}
    yeni = {}
    for x in M1_B1:
        if x in rk:
            continue
        s = hat["satir"][x]
        grup = s["huni"] if s["huni"] in sira else ""
        grupta = 1 + sum(1 for r in list(rk.values()) + list(yeni.values()) if r.get("grup") == grup and grup)
        yeni[x] = {
            "id": x, "hat": s["kampus"], "evre_sira": s["evre"] - 1, "evre_ad": s["evre_ad"], "adim": s["adim"], "ad": s["ad"],
            "tur": s["tur"], "is": "", "alir": "", "verir": "", "alt_adimlar": [], "tetik": "", "siklik": "", "sure": "",
            "geri_donus": {"hedef": "", "kosul": ""}, "bitti_olcutu": "", "araclar": [], "yapilmaz": [], "insan": False, "insan_ani": "",
            "sablon": "", "para": {"maliyet": "", "fiyat_gelir": "", "odeme_bicimi": "", "fiyat_itirazi": "", "kim_oder": "", "paraya_etkisi": ""},
            "log": "", "ai_oneri": "", "recla": {"durum": "ölçülmedi", "kanit": ""}, "sira": {"sira": "", "sirasiz": False}, "kaynak": [],
            "yeni_ad": s["ad"], "gorunum": "robot", "ust_robot": None, "para_alt_satir": grup, "grup": grup, "grup_sira": sira.get(grup),
            "grupta_sira": grupta, "ic_adimlar": [], "iz_kodlari": [], "baslik": s["ad"], "tur_etiketi": TUR_ETIKET[s["tur"]],
            "yer_satiri": grup, "kart_katman": True,
            "uretim": {"durum": None, "recla": s["durum"], "kurgu": None, "son_kosu": None, "kaynak_acilan": None, "defter": None,
                       "para": None, "yetenek": None, "uretildi": False},
            "fabrika_kaynak": "hat",   # kart hat.json'dan basıldı (fabrika_kart.py); öteki kartlar uret_app.py'den
        }
    return yeni


def kapi_app(app):
    eksik = [x for x in M1_B1 if x not in app["robot_kartlari"]]
    if eksik:
        raise FabrikaDurdu("fabrika /app: kart eksik %s. YAZILMADI" % " ".join(eksik))
    for x in M1_B1:
        r = app["robot_kartlari"][x]
        if r.get("id") != x or not r.get("ad"):
            raise FabrikaDurdu("fabrika /app: %s kartı biçim dışı. YAZILMADI" % x)
    return True


def _e(s):
    return html.escape(str(s), quote=True)


def _s(tr, en):
    return '<span lang="tr">%s</span><span lang="en" hidden>%s</span>' % (_e(tr), _e(en))


def bolum_html(bolum):
    """/robots bölümü: 18 kart (kimlik · ad · aşama · durum · yürütme) + /sahne/fabrika bağı. Metin yalnız kalici.json 'fabrika'dan."""
    say = bolum["durum_sayisi"]
    AY = ["", "Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]   # hat_bas.gom ile aynı
    AY_EN = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    m = re.match(r"(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)$", bolum["hat_surum"])
    surum = ("%d %s %s" % (int(m.group(3)), AY[int(m.group(2))], m.group(4))) if m else bolum["hat_surum"]
    surum_en = ("%s %d, %s" % (AY_EN[int(m.group(2))], int(m.group(3)), m.group(4))) if m else bolum["hat_surum"]
    kart = []
    for k in bolum["robotlar"]:
        d_tr, d_en = DURUM_AD[k["durum"]]
        y_tr, y_en = YURUTME_AD.get(k["yurutme"], (k["yurutme"], k["yurutme"]))
        ev = ("%d. aşama" % k["evre"]) + (" · " + k["evre_ad"] if k["evre_ad"] else "")
        kart.append('<article class="fk-kart" id="fabrika-%s" data-fabrika-kimlik="%s" data-durum="%s"><p class="fk-ust"><code>%s</code> · %s</p>'
                    '<h3>%s</h3><p class="fk-alt">%s · %s</p></article>'
                    % (k["kimlik"], k["kimlik"], k["durum"], k["kimlik"], _e(ev), _e(k["ad"]), _s(d_tr, d_en), _s(y_tr, y_en)))
    bas_tr = "Fabrika robotları: ilk evrenin %d robotu" % bolum["robot_sayisi"]
    bas_en = "Factory robots: the %d robots of the first stage" % bolum["robot_sayisi"]
    alt_tr = ("Kartlar fabrika hattının tek envanterinden basılır (hat %s); aynı kartlar Recla Fabrikası sahnesinde ve uygulamada da görünür. "
              "Durum: %d kurulu · %d yarım · %d yok." % (surum, say["VAR"], say["YARIM"], say["YOK"]))
    alt_en = ("Cards are printed from the factory line's single inventory (line %s); the same cards appear on the Recla Factory stage and in the app. "
              "Status: %d installed · %d partial · %d missing." % (surum_en, say["VAR"], say["YARIM"], say["YOK"]))
    stil = ("<style>#fabrika-robotlar{margin:2.5rem auto;max-width:72rem;padding:0 16px}#fabrika-robotlar h2{margin:0 0 .5rem}"
            "#fabrika-robotlar .fk-izah{opacity:.8;margin:0 0 1rem}#fabrika-robotlar .fk-izgara{display:grid;gap:.75rem;"
            "grid-template-columns:repeat(auto-fill,minmax(15rem,1fr))}#fabrika-robotlar .fk-kart{border:1px solid currentColor;"
            "border-color:color-mix(in srgb,currentColor 22%,transparent);border-radius:.75rem;padding:.75rem .9rem;min-width:0}"
            "#fabrika-robotlar .fk-kart h3{font-size:1rem;margin:.25rem 0;overflow-wrap:anywhere}#fabrika-robotlar .fk-ust,"
            "#fabrika-robotlar .fk-alt{font-size:.85rem;opacity:.8;margin:0;overflow-wrap:anywhere}"
            "#fabrika-robotlar .fk-kart[data-durum=VAR]{border-left:4px solid #3fb27f}#fabrika-robotlar .fk-kart[data-durum=YARIM]"
            "{border-left:4px solid #d9a441}#fabrika-robotlar .fk-kart[data-durum=YOK]{border-left:4px solid #8a8f98}</style>")
    return ('<section class="bolum fk" id="fabrika-robotlar" data-fabrika="%s">%s<h2>%s</h2><p class="fk-izah">%s '
            '<a href="/sahne/fabrika">%s</a></p><div class="fk-izgara">%s</div></section>'
            % (_e(bolum["liste"]), stil, _s(bas_tr, bas_en), _s(alt_tr, alt_en), _s("Fabrika sahnesini aç", "Open the factory stage"), "".join(kart)))


BOLUM = re.compile(r'<section class="bolum fk" id="fabrika-robotlar".*?</section>', re.S)


def yerlestir(doc, bolum_h, yer):
    """Bölümü sayfaya koyar: önce eskisini çıkarır (yeniden koşulabilir). /robots: robot listesi bölümünden sonra; eski sayfa: kalıcı
    robot bölümünden (#kalici) sonra."""
    doc = BOLUM.sub("", doc)
    if yer == "robots/index.html":
        bas = doc.find('<section class="m-n-bolum m-n-liste-bolum">')
    else:
        bas = doc.find('<section class="bolum" id="kalici"')
    if bas < 0:
        raise FabrikaDurdu("%s: çapa bölümü yok. YAZILMADI" % yer)
    # çapanın kapanışı: iç içe <section> sayılarak
    i, derin = bas, 0
    for m in re.finditer(r"<section\b|</section>", doc[bas:]):
        derin += 1 if m.group(0) != "</section>" else -1
        if derin == 0:
            i = bas + m.end()
            break
    else:
        raise FabrikaDurdu("%s: çapa bölümü kapanmıyor. YAZILMADI" % yer)
    return doc[:i] + bolum_h + doc[i:]


def kapi_sayfa(doc, bolum, yer):
    m = BOLUM.findall(doc)
    if len(m) != 1:
        raise FabrikaDurdu("%s: fabrika bölümü %d kez (1 beklenir). YAZILMADI" % (yer, len(m)))
    kim = re.findall(r'<article class="fk-kart" id="fabrika-([RA]\d{3})"', m[0])
    if kim != [k["kimlik"] for k in bolum["robotlar"]]:
        raise FabrikaDurdu("%s: kart kümesi %d ≠ %d. YAZILMADI" % (yer, len(kim), len(bolum["robotlar"])))
    duz = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<(style|script)\b.*?</\1>", " ", m[0], flags=re.S)))
    y = YASAK.search(duz)
    if y:
        raise FabrikaDurdu("%s: bölüm metninde yasak iz (%s…). YAZILMADI" % (yer, y.group(0)[:3]))
    if re.search(r"(?<![a-zçğıöşü])müşteri", duz, re.I):
        raise FabrikaDurdu("%s: bölümde 'müşteri' (iş ortağı). YAZILMADI" % yer)
    return True


def hazirla(depo=DEPO, hat_yol=None, bolum=None):
    """Bütün çıktıları bellekte kurar ve kapıdan geçirir; dosya yazmaz. Döner: {yol: (eski, yeni)}."""
    depo = pathlib.Path(depo)
    hat = hat_oku(hat_yol or depo / "assets" / "sahne-fabrika" / "hat.json")
    bolum = bolum if bolum is not None else kalici_bolumu(hat)
    kapi_kalici(bolum, hat)
    out = {}
    kp = depo / "robots" / "kalici.json"
    k_eski = kp.read_text(encoding="utf-8")
    k = json.loads(k_eski)
    k["fabrika"] = bolum
    out[kp] = (k_eski, json.dumps(k, ensure_ascii=False, indent=1) + "\n")
    ap = depo / "assets" / "app-hizmet.json"
    a_eski = ap.read_text(encoding="utf-8")
    a = json.loads(a_eski)
    a["robot_kartlari"].update(app_kartlari(hat, a))
    kapi_app(a)
    out[ap] = (a_eski, json.dumps(a, ensure_ascii=False, separators=(",", ":")))
    bh = bolum_html(bolum)
    for yer in SAYFALAR:
        sp = depo / yer
        eski = sp.read_text(encoding="utf-8")
        yeni = yerlestir(eski, bh, yer)
        kapi_sayfa(yeni, bolum, yer)
        if BOLUM.sub("", yeni) != BOLUM.sub("", eski):
            raise FabrikaDurdu("%s: bölüm dışında değişiklik. YAZILMADI" % yer)
        out[sp] = (eski, yeni)
    return out


def kos(yaz=True, depo=DEPO):
    out = hazirla(depo)
    for p, (eski, yeni) in out.items():
        if yaz and eski != yeni:
            p.write_text(yeni, encoding="utf-8")
    return {str(pathlib.Path(p).relative_to(depo)): (len(e), len(y), e != y) for p, (e, y) in out.items()}


def sina():
    hata = []
    hat = hat_oku()
    b = kalici_bolumu(hat)
    try:
        hazirla(bolum=b)
    except SystemExit as e:
        hata.append("yeşil gerçek veri durdu: %s" % e)
    # kırmızı 1: eksik kart
    k1 = dict(b, robotlar=b["robotlar"][:-1], robot_sayisi=17)
    # kırmızı 2: uydurma kimlik
    k2 = dict(b, robotlar=b["robotlar"][:-1] + [dict(b["robotlar"][-1], kimlik="A999")])
    # kırmızı 3: elle ad (tek kaynak dışı)
    k3 = dict(b, robotlar=[dict(b["robotlar"][0], ad="Elle yazılmış ad")] + b["robotlar"][1:])
    # kırmızı 4: elle sayı
    k4 = dict(b, durum_sayisi=dict(b["durum_sayisi"], VAR=b["durum_sayisi"]["VAR"] + 1))
    for ad, kb in (("eksik kart", k1), ("uydurma kimlik", k2), ("elle ad", k3), ("elle sayı", k4)):
        try:
            kapi_kalici(kb, hat)
            hata.append("kırmızı DURMADI: %s" % ad)
        except SystemExit:
            pass
    # kırmızı 5: sayfa bölümünde eksik kart / yasak iz
    bh = bolum_html(b)
    for ad, h in (("sayfada eksik kart", re.sub(r'<article class="fk-kart" id="fabrika-R001".*?</article>', "", bh, count=1, flags=re.S)),
                  ("sayfada yasak iz", bh.replace("Konuşulacak", "n8n Konuşulacak", 1))):
        try:
            kapi_sayfa(h, b, "sina")
            hata.append("kırmızı DURMADI: %s" % ad)
        except SystemExit:
            pass
    # kırmızı 6: /app kartı eksik
    try:
        kapi_app({"robot_kartlari": {}})
        hata.append("kırmızı DURMADI: /app kart eksik")
    except SystemExit:
        pass
    # yeniden koşulabilirlik: iki kez yerleştirince tek bölüm
    for yer in SAYFALAR:
        d = (DEPO / yer).read_text(encoding="utf-8")
        if yerlestir(yerlestir(d, bh, yer), bh, yer).count('id="fabrika-robotlar"') != 1:
            hata.append("%s: iki kez koşunca bölüm tek değil" % yer)
    print("fabrika_kart --sina:", "GEÇTİ" if not hata else "KALDI %s" % hata, file=sys.stderr)
    return 1 if hata else 0


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(sina())
    try:
        r = kos(yaz="--kuru" not in sys.argv)
    except FabrikaDurdu as e:
        print(str(e), file=sys.stderr)
        sys.exit(5)
    for y, (e, n, d) in r.items():
        print("%-28s %8d → %8d bayt%s" % (y, e, n, "" if d else " (değişiklik yok)"))
