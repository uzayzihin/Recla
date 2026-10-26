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
# 24 Eki 2026 kullanıcı: "Robots sayfasını SM MONEY IN ve AA MONEY IN fabrika artifactleri gibi istiyorum robot showcase açısından" ·
# "özelimizi söyleme sunarken". Canlı /robots ziyaretçi vitrini (main.rv) oldu; iç kimlikli 18 kartlık bölüm yalnız KA22 eski sayfada kalır.
SAYFALAR = ("_arsiv/old/robots.html",)   # EK 14: eski kök /robots arşivde (yayın dışı)   # canlı /robots + KA22 eski kök sayfa (tools/kur/ka22-tasima.json: robots.html)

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


# ——— /robots bölümü = TEK PLAN · MONEY IN artifact kart bileşeni (fiş 0943 · KİKS §DN · şef 11:1x v2) ————————————————————————————
# İşaretleme · CSS · tıklayınca açılma artifact'inki: CSS tools/robot/fabrika_bilesen.css ve 14 JS birimi tools/robot/fabrika_bilesen.js
# (Bilinc motor-ders/fabrika/sablon.html'den birebir, basıcı bas.py --depo yazar). Değişen yalnız: CSS kapsam öneki (#fabrika-robotlar),
# 3 satır kalkan (site genel kurallarının sızması), başlatma (veri sayfa içi JSON), bağ katmanı (listede olmayan robota bağsız metin).
# Veri: assets/sahne-fabrika/fabrika-kart.json (kamu süzgecinden geçmiş 18 kart, tools/robot/kamu_kart.py); her basımda kapı yeniden koşar.
sys.path.insert(0, str(BURASI))
import kamu_kart as KK   # noqa: E402
KART = DEPO / "assets" / "sahne-fabrika" / "fabrika-kart.json"
BILESEN_CSS = BURASI / "fabrika_bilesen.css"
BILESEN_JS = BURASI / "fabrika_bilesen.js"
FONK = ("el", "dolu", "paraVar", "sirasiz", "reclaD", "esD", "RD", "ES_AD", "eslesir", "istasyon", "sec", "cizHat", "alan", "cizCekmece")
# KALKAN: site genel kuralları (li/summary flex · ul işaretsiz · p/li yazı ailesi ve satır aralığı) bileşene sızmasın; :where → özgüllük
# (1,0,0), artifact'in kapsamlı kuralları kazanır. Ölçüm: kalkansız 486 öğede 286 hesaplanmış stil farkı, kalkanla yalnız genişlik.
KALKAN = ("#fabrika-robotlar :where(p,li,ul,ol,dl,dt,dd,q,span,a,b,h2,h3,summary,details,div,section,aside,header,button)"
          "{font-family:inherit;line-height:inherit;letter-spacing:inherit}"
          "#fabrika-robotlar :where(ul){list-style:disc}#fabrika-robotlar :where(li,summary){display:list-item}")
# bağ katmanı: çekmece çizildikten sonra; listedeki karşı robot sayfa içinde açılır, olmayan bağsız metin olur (bileşen birimi değişmez)
BAG = ("  var _cizCekmece=cizCekmece;cizCekmece=function(){_cizCekmece();[].forEach.call(document.querySelectorAll('#cekmece a[href^=\"#\"]'),"
       "function(a){var id=a.getAttribute('href').slice(1);if(V.robot[id]){a.removeAttribute('target');a.removeAttribute('rel');"
       "a.addEventListener('click',function(e){e.preventDefault();sec(id,true);var x=document.getElementById('r-'+id);if(x)x.scrollIntoView({block:'center'})})}"
       "else{var s=document.createElement('span');s.textContent=a.textContent;a.replaceWith(s)}})};\n")
# B1/B2 (denetçi #191, şef 13:3x): çekmece çizildikten sonra · tür etiketi (engine · system …) İngilizce: <span lang="en"> (Türkçe büyük harf
# kuralı "ENGİNE" yapmasın, öteki etiketler Türkçe büyük harfle) · bileşenin boş alan yazısı "uzman söylemiyor" (görünür ad kuralı: kaynak
# şahıs kalkar) → "kaynakta yok"
DIL = ("  var _cizCekmece2=cizCekmece;cizCekmece=function(){_cizCekmece2();var e=document.querySelector('#cekmece > .etiket'),r=secili&&V.robot[secili];"
       "if(e&&r&&r.tur&&!/[^a-z]/.test(r.tur)){var p=e.textContent.split(' · '+r.tur);if(p.length===2){e.textContent='';e.append(p[0]+' · ');"
       "var s=document.createElement('span');s.lang='en';s.textContent=r.tur;e.append(s);e.append(p[1])}}"
       "[].forEach.call(document.querySelectorAll('#cekmece .bos'),function(b){if(/^uzman s.{1,2}ylemiyor/.test(b.textContent)&&b.textContent.length<20)b.textContent='kaynakta yok'})};\n")
BASLAT = ("  var v=JSON.parse(document.getElementById(\"fabrika-veri\").textContent);\n"
          "  V=v;V.robot={};v.robotlar.forEach(function(r){V.robot[r.id]=r});\n  cizHat();cizCekmece();\n"
          "  var h=(location.hash||\"\").slice(1);if(h&&V.robot[h]){sec(h,false);var x=document.getElementById(\"r-\"+h);if(x)x.scrollIntoView({block:\"center\"})}\n")
SON = "<!--/fabrika-robotlar-->"


def kapsam_css(css, kok="#fabrika-robotlar"):
    """artifact CSS'ini bölüm köküne kapsamlar: :root/body → kök (tema seçicisi korunur), öteki her seçici kök önekli; kural metni aynı."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, i = [], 0

    def kapat(s, j):
        d = 0
        for k in range(j, len(s)):
            d += s[k] == "{"
            d -= s[k] == "}"
            if d == 0:
                return k
        raise FabrikaDurdu("fabrika: bileşen CSS'i kapanmıyor. YAZILMADI")
    while True:
        j = css.find("{", i)
        if j < 0:
            break
        bas, son = css[i:j].strip(), kapat(css, j)
        ic = css[j + 1:son]
        i = son + 1
        if bas.startswith("@media"):
            out.append(bas + "{" + kapsam_css(ic, kok) + "}")
            continue
        sec = []
        for s in bas.split(","):
            s = s.strip()
            m = re.match(r"^(:root(?:\[[^\]]+\]|:not\([^)]*\))*)(.*)$", s)
            if m:
                sec.append(m.group(1) + " " + kok + m.group(2) if m.group(1) != ":root" else kok + m.group(2))
            elif s in ("body", "*"):
                sec.append(kok if s == "body" else kok + " *")
            else:
                sec.append(kok + " " + s)
        out.append(",".join(sec) + "{" + ic + "}")
    return "\n".join(out)


CEKMECE_SINIF = "kart-cekmece"   # şef 11:4x K2: /app gezgin imzası (test/tek-cekmece İ2 `class="cekmece"`) yalnız /app'te kalır
STATIK = {"bolum", "fk", "sar", "etiket", "alt", "govde", "hat", CEKMECE_SINIF}


def calisma_sinif(js):
    """Bileşenin çalışma anında bastığı sınıflar: el(etiket, "sınıf …") + dinamik çip ekleri (RD değerleri · ES_AD anahtarları)."""
    s = set()
    for m in re.finditer(r'el\(\s*"[a-z0-9]+"\s*,\s*"([^"]+)"', js):
        s |= set(m.group(1).split())
    for m in re.finditer(r"var (RD|ES_AD)=\{([^}]*)\}", js):
        for k, v in re.findall(r'(\w+):"([^"]*)"', m.group(2)):
            s.add(k if m.group(1) == "ES_AD" else v)
    return s


def ayikla_css(css, kullanilan):
    """K3 (şef 11:4x · kur_ortak.sayfa_ayikla kuralı): sınıfı bileşende hiç geçmeyen seçici düşer; seçicisi kalmayan kural düşer."""
    out, i = [], 0
    while True:
        j = css.find("{", i)
        if j < 0:
            break
        d, k = 0, j
        for k in range(j, len(css)):
            d += css[k] == "{"
            d -= css[k] == "}"
            if d == 0:
                break
        bas, ic = css[i:j].strip(), css[j + 1:k]
        i = k + 1
        if bas.startswith("@"):
            ic2 = ayikla_css(ic, kullanilan)
            if ic2.strip():
                out.append(bas + "{" + ic2 + "}")
            continue
        sec = [s for s in bas.split(",") if set(re.findall(r"\.([A-Za-z_][\w-]*)", s)) <= kullanilan]
        if sec:
            out.append(",".join(sec) + "{" + ic + "}")
    return "\n".join(out)


def kart_oku(yol=None):
    return json.loads(pathlib.Path(yol or KART).read_text(encoding="utf-8"))


def bilesen_js():
    js = BILESEN_JS.read_text(encoding="utf-8")
    eksik = [f for f in FONK if not re.search(r"\n  (?:function %s\(|var %s=)" % (f, f), "\n" + js)]
    if eksik:
        raise FabrikaDurdu("fabrika: bileşen JS birimi eksik %s. YAZILMADI" % eksik)
    return "\n".join(l for l in js.split("\n") if not l.startswith("//"))


def kapi_kart(kart, bolum):
    """kart verisi: kimlik kümesi = plan listesi (sıra dahil) · ad ve Recla durumu kalici.json 'fabrika' ile aynı (tek envanter) · her kart
    kamu kapısından geçer (KİKS §DN DN7)."""
    ids = [r.get("id") for r in kart.get("robotlar", [])]
    if ids != [k["kimlik"] for k in bolum["robotlar"]]:
        raise FabrikaDurdu("fabrika: kart verisi plan listesiyle aynı değil (%d/%d). YAZILMADI" % (len(ids), len(bolum["robotlar"])))
    by = {r["id"]: r for r in kart["robotlar"]}
    for k in bolum["robotlar"]:
        r = by[k["kimlik"]]
        # görünür ad = tek envanter adı ya da ondan §EA kuralıyla türeyen ad (kamu_kart.kamu_ad); elle ad yine RET
        if r.get("ad") != KK.kamu_ad(k["ad"], r.get("musteri_kaynak"))[0] or (r.get("recla") or {}).get("durum") != k["durum"]:
            raise FabrikaDurdu("fabrika: %s ad/durum tek envanterle aynı değil. YAZILMADI" % k["kimlik"])
    for r in kart["robotlar"]:
        try:
            KK.kamu_kapi(r)
        except KK.KamuRet as e:
            raise FabrikaDurdu("fabrika %s. YAZILMADI" % e)
    return True


# YAZI TİPİ (KİKS §DT a): artifact'in Google Fonts bağı yerine depodaki woff2 (CSP font-src 'self'; çalışma anında dış istek 0).
# Yüzler ölçülene eşit: Archivo 700 dar (wdth 78 örneği, latin + latin-ext) · IBM Plex Sans 400 + 600 · IBM Plex Mono 400. Plex IBM'in
# değiştirilmemiş Latin1/Latin2 dosyaları (OFL ayrılmış ad "Plex": kesilmez); artifact'te olduğu gibi 700 isteği 600 yüzüne düşer,
# italik eğiltilir. Aileleri yalnız bileşen CSS'i adlar, sitenin geri kalanı sistem yazı tipinde kalır. Lisanslar assets/font/*/OFL.txt.
_L1 = ("U+0000,U+000D,U+0020-007E,U+00A0-00A3,U+00A4-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,"
       "U+2020-2022,U+2026,U+2030,U+2039-203A,U+2044,U+2074,U+20AC,U+2122,U+2212,U+FB01-FB02")
_L2 = "U+0100-024F,U+0259,U+1E00-1EFF,U+20A0-20AB,U+20AD-20CF,U+2C60-2C7F,U+A720-A7FF,U+FB01-FB02"
_M1 = ("U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2020-2022,U+2026,U+2030,"
       "U+2039-203A,U+2044,U+20AC,U+2122,U+2212,U+FB01-FB02")
_M2 = ("U+0100-0101,U+0104-0130,U+0132-0151,U+0154-017F,U+018F,U+0192,U+01A0-01A1,U+01AF-01B0,U+01FA-01FF,U+0218-021B,U+0237,U+0259,"
       "U+1E80-1E85,U+1E9E,U+20A1,U+20A4,U+20A6,U+20A8-20AA,U+20AD")
YUZLER = (("Archivo", "archivo/archivo-dar-700.woff2", 700, "78%", None),
          ("IBM Plex Sans", "ibm-plex-sans/IBMPlexSans-Regular-Latin1.woff2", 400, None, _L1),
          ("IBM Plex Sans", "ibm-plex-sans/IBMPlexSans-Regular-Latin2.woff2", 400, None, _L2),
          ("IBM Plex Sans", "ibm-plex-sans/IBMPlexSans-SemiBold-Latin1.woff2", 600, None, _L1),
          ("IBM Plex Sans", "ibm-plex-sans/IBMPlexSans-SemiBold-Latin2.woff2", 600, None, _L2),
          ("IBM Plex Mono", "ibm-plex-mono/IBMPlexMono-Regular-Latin1.woff2", 400, None, _M1),
          ("IBM Plex Mono", "ibm-plex-mono/IBMPlexMono-Regular-Latin2.woff2", 400, None, _M2))


def yazi_tipi_css():
    eksik = [y for _, y, _, _, _ in YUZLER if not (DEPO / "assets" / "font" / y).is_file()]
    if eksik:
        raise FabrikaDurdu("fabrika: yazı tipi dosyası yok %s. YAZILMADI" % eksik)
    return "".join('@font-face{font-family:"%s";src:url(/assets/font/%s) format("woff2");font-weight:%d;font-style:normal;%sfont-display:swap%s}'
                   % (a, y, w, ("font-stretch:%s;" % s) if s else "", (";unicode-range:" + u) if u else "") for a, y, w, s, u in YUZLER)


STIL_ID = "fabrika-robotlar-stil"
STIL = re.compile(r'<style id="%s">.*?</style>' % STIL_ID, re.S)


def bolum_css():
    """Bileşen CSS'i (kapsamlı + K2 sınıf adı + K3 ayıklama + kalkan). Sayfa BAŞINA gider: kapılar <style> metnini görünür metin sayar
    ("@media" → "@kullanıcı adı" yasak biçimi, npm test 19 Eki); kur_r sayfa.CSS'ten, yerleştirme yolu STIL_ID'li blokla."""
    js = bilesen_js()
    kullanilan = STATIK | calisma_sinif(js)
    return yazi_tipi_css() + ayikla_css(re.sub(r"\.cekmece(?![\w-])", "." + CEKMECE_SINIF, kapsam_css(BILESEN_CSS.read_text(encoding="utf-8"))), kullanilan) + "\n" + KALKAN


def bolum_html(bolum, kart=None):
    """/robots bölümü: başlık (veriden) + artifact iskeleti (.sar > header + .govde > #hat + #cekmece) + sayfa içi veri + bileşen betiği."""
    kart = kart if kart is not None else kart_oku()
    kapi_kart(kart, bolum)
    m = kart["meta"]
    js = bilesen_js()
    bildir = "  /* sayfa_ayikla · bileşenin çalışma anında bastığı sınıflar: class=\"%s\" */\n" % " ".join(sorted(calisma_sinif(js)))
    betik = ("(function(){\n  var V=null, secili=null, Q=\"\";\n  var S={tur:\"hepsi\",recla:\"hepsi\",esleme:\"hepsi\",diger:\"hepsi\"};\n"
             + bildir + js + BAG + DIL + BASLAT + "})();")
    veri = json.dumps({k: kart[k] for k in ("evreler", "robotlar", "bitisler", "meta")}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return ('<section class="bolum fk" id="fabrika-robotlar" data-fabrika="%s" lang="tr">'
            '<div class="sar"><header style="display:grid;gap:10px"><span class="etiket">%s</span><h2>%s</h2><p class="alt">%s</p></header>'
            '<div class="govde"><section class="hat" id="hat" aria-label="Fabrika hattı"></section>'
            '<aside class="%s" id="cekmece" aria-live="polite"></aside></div></div>'
            '<script id="fabrika-veri" type="application/json">%s</script><script>%s</script></section>%s'
            % (_e(bolum["liste"]), _e(m["etiket"]), _e(m["baslik"]), _e(m["alt"]), CEKMECE_SINIF, veri, betik, SON))


BOLUM_ESKI = re.compile(r'<section class="bolum fk" id="fabrika-robotlar"(?:(?!<section).)*?</section>(?!<!--/fabrika)', re.S)   # #186 biçimi
BOLUM = re.compile(r'<section class="bolum fk" id="fabrika-robotlar".*?</section>' + re.escape(SON), re.S)


def sil(doc):
    return BOLUM_ESKI.sub("", BOLUM.sub("", doc))


def yerlestir(doc, bolum_h, yer):
    """Bölümü sayfaya koyar: önce eskisini çıkarır (yeniden koşulabilir). /robots: robot listesi bölümünden sonra; eski sayfa: kalıcı
    robot bölümünden (#kalici) sonra. Bileşen CSS'i sayfa başına (</head> önüne) STIL_ID'li blokla."""
    doc = STIL.sub("", sil(doc))
    if doc.count("</head>") != 1:
        raise FabrikaDurdu("%s: </head> %d kez. YAZILMADI" % (yer, doc.count("</head>")))
    doc = doc.replace("</head>", '<style id="%s">%s</style></head>' % (STIL_ID, bolum_css()), 1)
    if yer == "robots/index.html":
        bas = doc.find('<section class="m-n-bolum m-n-liste-bolum">')
    else:
        bas = doc.find('<section class="bolum" id="kalici"')
    if bas < 0:
        raise FabrikaDurdu("%s: çapa bölümü yok. YAZILMADI" % yer)
    i, derin = bas, 0
    for m in re.finditer(r"<section\b|</section>", doc[bas:]):
        derin += 1 if m.group(0) != "</section>" else -1
        if derin == 0:
            i = bas + m.end()
            break
    else:
        raise FabrikaDurdu("%s: çapa bölümü kapanmıyor. YAZILMADI" % yer)
    return doc[:i] + bolum_h + doc[i:]


def ilk_tarama_metni(bolum_h):
    """kapi_sayfa ilk taraması: bölüm başlığının düz metni + kart verisi JSON'u (betik ve stil bu taramada yok)."""
    bas = re.search(r"<header.*?</header>", bolum_h, re.S).group(0)
    v = re.search(r'<script id="fabrika-veri" type="application/json">(.*?)</script>', bolum_h, re.S)
    return html.unescape(re.sub(r"<[^>]+>", " ", bas)) + " " + (v.group(1) if v else "")


def betikte_yasak(bolum_h, sozcuk="fiyat"):
    """Kırmızı örnek: bileşen betiğinin BAŞINA (birimler birebir kalır) kadro yasak sözcüğü taşıyan bir satır ekler. Sona eklenirse
    etiket silici (<[^>]+>) betikteki ilk '<' ile sonraki '>' arasını yutar, sözcük taramaya hiç girmez (19 Eki ölçümü)."""
    cap = "</script><script>(function(){"
    if bolum_h.count(cap) != 1:
        raise FabrikaDurdu("sina: bileşen betiğinin başı tek değil")
    return bolum_h.replace(cap, cap + 'var _k="%s";' % sozcuk, 1)


def kapi_sayfa(doc, bolum, yer):
    m = BOLUM.findall(doc)
    st = STIL.findall(doc)
    if yer != "robots" and (len(st) != 1 or doc.index(st[0]) > doc.index("</head>")):
        raise FabrikaDurdu("%s: bileşen stili sayfa başında tek değil. YAZILMADI" % yer)
    if len(m) != 1 or BOLUM_ESKI.search(BOLUM.sub("", doc)):
        raise FabrikaDurdu("%s: fabrika bölümü %d kez (1 beklenir). YAZILMADI" % (yer, len(m)))
    v = re.search(r'<script id="fabrika-veri" type="application/json">(.*?)</script>', m[0], re.S)
    if not v:
        raise FabrikaDurdu("%s: bölümde kart verisi yok. YAZILMADI" % yer)
    kapi_kart(json.loads(v.group(1).replace("<\\/", "</")), bolum)
    js = bilesen_js()
    if js not in m[0]:
        raise FabrikaDurdu("%s: bileşen birimleri bölümde birebir değil. YAZILMADI" % yer)
    duz = ilk_tarama_metni(m[0])
    # "müşteri" burada yasak değil: patronun kendi müşterisi "müşteri" (DKS §AV · alici_geri); iş ortağı ayrımı KA23 kapısında (musteri_metin)
    y = re.search(r"(?i)(?<![a-zçğıöşü])ders(?![a-zçğıöşü])|robotlar/|bilinc/", duz)
    if not y:   # kadro kapısı (envanter.YASAK_YENI) etiketi çıkarılmış metni BETİK DAHİL tarar: bölümün tamamı onun deseninden geçer
        y = KK.E.YASAK_YENI.search(KK.E.katla(re.sub(r"<[^>]+>", " ", m[0])))
    if y:
        raise FabrikaDurdu("%s: bölüm metninde yasak iz (%s…). YAZILMADI" % (yer, y.group(0)[:3]))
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
        if STIL.sub("", sil(yeni)) != STIL.sub("", sil(eski)):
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
    # kırmızı 5 + 7: sayfa kapısı GERÇEK sayfaya yerleştirilmiş bölümle sınanır; önce temiz bölüm geçmeli, her kırmızı KENDİ sebebiyle
    # durmalı (19 Eki: yalnız bölümle ve yer="sina" verilince temiz bölüm de "stil sayfa başında değil" diye duruyordu → kırmızılar
    # yanlış sebeple GEÇTİ sayılıyor, kapi_sayfa'nın kadro deseni satırı mutantı yaşıyordu · denetçi #191 N1)
    bh = bolum_html(b)
    veri = json.loads(re.search(r'<script id="fabrika-veri" type="application/json">(.*?)</script>', bh, re.S).group(1).replace("<\\/", "</"))
    is_eski = '"is":' + json.dumps(next(r["is"] for r in veri["robotlar"] if r.get("is")), ensure_ascii=False)
    kirmizi = (("sayfada eksik kart", bh.replace('{"id":"R001"', '{"id":"R999"', 1), "plan listesiyle"),
               ("kart yüzünde araç adı (ad aynı kalır)", bh.replace(is_eski, is_eski[:-1] + ' · n8n ile"', 1), "araç adı"),
               ("sayfada bileşen birimi değişti", bh.replace("function istasyon(r){", "function istasyon(r){var _x=1;", 1), "birebir değil"),
               ("betikte kadro yasak sözcüğü (yalnız kadro deseni görür)", betikte_yasak(bh), "yasak iz"))
    for yer in SAYFALAR:
        d = (DEPO / yer).read_text(encoding="utf-8")
        try:
            kapi_sayfa(yerlestir(d, bh, yer), b, yer)
        except SystemExit as e:
            hata.append("%s: temiz bölüm durdu (%s)" % (yer, e))
            continue
        for ad, h, neden in kirmizi:
            if h == bh:
                hata.append("kırmızı uygulanmadı: %s" % ad)
                continue
            try:
                kapi_sayfa(yerlestir(d, h, yer), b, yer)
                hata.append("kırmızı DURMADI: %s · %s" % (yer, ad))
            except SystemExit as e:
                if neden not in str(e):
                    hata.append("kırmızı yanlış sebeple durdu: %s · %s (%s)" % (yer, ad, e))
    if KK.E.YASAK_YENI.search(KK.E.katla(ilk_tarama_metni(kirmizi[-1][1]))):
        hata.append("kırmızı 7 yalıtılmadı: sözcük ilk taramada da görünüyor")
    # kırmızı 6: /app kartı eksik
    try:
        kapi_app({"robot_kartlari": {}})
        hata.append("kırmızı DURMADI: /app kart eksik")
    except SystemExit:
        pass
    # kırmızı 7: yazı tipi dosyası depoda yoksa bileşen stili basılmaz
    global YUZLER
    asil = YUZLER
    YUZLER = asil + (("Archivo", "archivo/olmayan.woff2", 800, "78%", None),)
    try:
        yazi_tipi_css()
        hata.append("kırmızı DURMADI: yazı tipi dosyası yok")
    except SystemExit:
        pass
    finally:
        YUZLER = asil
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
