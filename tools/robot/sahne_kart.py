#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""/sahne/fabrika kartı = artifact özeti + tıkla-aç çekmece (KİKS §DN · DN6 · §EA; fiş 20261019-1245).

Kart verisi: assets/sahne-fabrika/sahne-kart.json — tek envanterden basılır ve KİKS §DN süzgecinden (tools/robot/kamu_kart.py:
kamu_suz · is_tam · kamu_kapi) geçer; basıcı Bilinc/orkestra/plan-anlik/20261019-SAHNE-OZET-PROTOTIP/bas.py --depo. Bu araç o veriden
üç şey basar, her basımda kapıyı yeniden koşar (biri düşerse hiçbir dosya yazılmaz):
  1) assets/sahne-fabrika/sahne-kart-yuz.json  kart yüzü: hat.json kalem sırasıyla iş metninin ilk cümlesi + çekmece var/yok
                                                (ilk 3B kareden sonra okunur; fabrika.src.js ayrintiAl)
  2) assets/sahne-fabrika/kart-cekmece.js      /robots ile AYNI bileşen (fabrika_bilesen.js 14 birim + fabrika_kart.BAG/DIL katmanları,
                                                CSS fabrika_kart.kapsam_css/ayikla_css/KALKAN ile #sahne-cekmece kapsamında) + sahne
                                                başlatması; çekmece verisi ilk "Robot ayrıntısı" dokunuşunda okunur
  3) sahne/fabrika/index.html                  kart yüzüne #kart-is + #kart-ac · #sahne-cekmece kabuğu · betik etiketi (yeniden
                                                koşulabilir; bölüm dışı değişiklik 0)

  python3 tools/robot/sahne_kart.py            yazar
  python3 tools/robot/sahne_kart.py --kuru     yazma 0; dosya başına "değişiklik yok" ya da "değişir"
  python3 tools/robot/sahne_kart.py --sina     yazma 0; kırmızı örnekler RET + gerçek veri GEÇER
"""
import json
import pathlib
import re
import sys

BURASI = pathlib.Path(__file__).resolve().parent
DEPO = BURASI.parent.parent
sys.path.insert(0, str(BURASI))
import kamu_kart as KK     # noqa: E402  §DN süzgeci · tek yer
import fabrika_kart as FK  # noqa: E402  /robots bileşeni (aynı işaretleme · CSS · birimler)

HAT = DEPO / "assets" / "sahne-fabrika" / "hat.json"
KART = DEPO / "assets" / "sahne-fabrika" / "sahne-kart.json"
YUZ = DEPO / "assets" / "sahne-fabrika" / "sahne-kart-yuz.json"
CEKMECE_JS = DEPO / "assets" / "sahne-fabrika" / "kart-cekmece.js"
SAYFA = DEPO / "sahne" / "fabrika" / "index.html"
KOK = "#sahne-cekmece"
KIMLIK = re.compile(r"^[RA]\d{3}$")
ASKI_DOSYA = BURASI / "kart-aski.json"   # §EV · §EY: askıdaki kart (kamu kartı yayımlanmaz, kalem sahnede kalır) · listenin tek yeri
ASKI = json.loads(ASKI_DOSYA.read_text(encoding="utf-8"))["aski"] if ASKI_DOSYA.is_file() else {}
# görünür kaynak kimliği (§EE2 · §EI: kamu metninde 0): süzgecin tek kuralı (kamu_kart.KIMLIK_CIPLAK = gizlilik.KIMLIK biçim + bilinen
# rakamsız kimlikler + 26 harflik biçim)
KAYNAK_KIMLIK = KK.KIMLIK_CIPLAK


class SahneDurdu(SystemExit):
    pass


def hat_kalem(yol=HAT):
    return [k[0] for k in json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))["kalem"]]


def hat_ad(yol=HAT):
    return {k[0]: k[6] for k in json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))["kalem"]}


def kapi_veri(veri, kalem):
    """Her kart §DN kapısından geçer · kimlik hat.json'da · sıra hat.json sırası · görünür kaynak kimliği 0 · kaynak/para alanı 0."""
    ids = [r.get("id") for r in veri.get("robotlar", [])]
    if any(not KIMLIK.match(str(i)) or i not in kalem for i in ids):
        raise SahneDurdu("sahne: hat.json'da olmayan kart kimliği. YAZILMADI")
    if any(i in ASKI for i in ids):
        raise SahneDurdu("sahne: askıdaki kart kamu verisinde (%s). YAZILMADI" % ", ".join(i for i in ids if i in ASKI))
    if ids != [i for i in kalem if i in set(ids)] or len(set(ids)) != len(ids):
        raise SahneDurdu("sahne: kart sırası hat.json sırası değil ya da tekrar. YAZILMADI")
    for r in veri["robotlar"]:
        try:
            KK.kamu_kapi(r)
        except KK.KamuRet as e:
            raise SahneDurdu("sahne %s. YAZILMADI" % e)
    duz = json.dumps(veri["robotlar"], ensure_ascii=False)
    y = KAYNAK_KIMLIK.search(re.sub(r'"(?:id|tur|log_tarih)":"[^"]*"', "", duz))
    if y:
        raise SahneDurdu("sahne: görünür kaynak kimliği biçimi (%s…). YAZILMADI" % y.group(0)[:3])
    return True


def yuz_veri(veri, kalem, adlar=None):
    """yüz · çekmece bayrağı · görünür ad (yalnız hat.json adından farklıysa: §EA3/§ER1 açık ad katmanı; 3B kart başlığı bunu okur)."""
    by = {r["id"]: r for r in veri["robotlar"]}
    adlar = adlar if adlar is not None else hat_ad()
    return {"surum": veri["surum"], "yuz": [KK.yuz_cumle(by[i].get("is")) if i in by else "" for i in kalem],
            "cekmece": [1 if i in by else 0 for i in kalem],
            "ad": [by[i]["ad"] if i in by and by[i].get("ad") and by[i]["ad"] != adlar.get(i) else "" for i in kalem],
            "aski": [1 if i in ASKI else 0 for i in kalem]}


def kapi_yuz(y, veri, kalem):
    """yüz: iş metninin ilk cümlesi (elle metin 0) · yarım cümle izi 0 · uzunluk = kalem sayısı."""
    if len(y["yuz"]) != len(kalem) or len(y["cekmece"]) != len(kalem):
        raise SahneDurdu("sahne yüz: kalem sayısı hat.json değil. YAZILMADI")
    if len(y.get("ad", [])) != len(kalem):
        raise SahneDurdu("sahne yüz: görünür ad dizisi kalem sayısı değil. YAZILMADI")
    if y != yuz_veri(veri, kalem):
        raise SahneDurdu("sahne yüz: kart iş metninden basılmamış. YAZILMADI")
    for t in y["yuz"]:
        if t and KK.YARA.search(t):
            raise SahneDurdu("sahne yüz: yarım cümle (%s…). YAZILMADI" % t[:20])
    return True


# sahneye özgü kabuk (bileşen kuralı değil): sağda panel · 640 px altı alttan çıkan sayfa · kapat düğmesi. Genişlik 442 = bileşenin
# 410 px çekmecesi + 2×16 px kök dolgusu (artifact'le hesaplanmış stil farkı 0, 1280 · R002 · 90 ortak öğe).
KABUK = (KOK + "{position:fixed;z-index:5;top:0;right:0;bottom:0;width:min(442px,100%);overflow:auto;overscroll-behavior:contain;"
         "padding-block:12px 24px;box-shadow:-12px 0 40px rgba(0,0,0,.5)}" + KOK + "[hidden]{display:none}"
         "@media (max-width:640px){" + KOK + "{top:auto;left:0;width:100%;max-height:88vh;border-radius:16px 16px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.5)}}"
         + KOK + " .kc-kapat{position:sticky;top:0;z-index:1;display:block;margin:0 0 8px auto;min-width:44px;min-height:44px;font:inherit;font-size:22px;"
         "line-height:1;border:1px solid var(--cizgi);border-radius:999px;background:var(--kart);color:var(--murekkep);cursor:pointer}")
# §ER2 · şef EK 4: boş alan satırı çizilmez, yer tutucu yazılmaz (bileşenin "kaynakta yok"/"uzman söylemiyor" ve "kamuya yazılmaz"
# satırları dahil); kart kapanmaz. §EY7: "ölçülmedi" kamu kartında yok → durumu ölçülmemiş kartın "Recla'da bugün" satırı çizilmez (§EU3). Bileşen birimleri değişmez, katman çekmece çizildikten sonra.
BOS = r"""  var _cizBos=cizCekmece;cizCekmece=function(){_cizBos();var c=document.getElementById("cekmece"),Y="kamuya yazılmaz";
    [].forEach.call(c.querySelectorAll(".alan"),function(a){var e=a.querySelector(".etiket"),d=[].slice.call(a.children).filter(function(x){return x!==e});
      var dolu=d.some(function(x){return !x.classList.contains("bos")&&x.textContent.split(Y).join("").replace(/[\s·]/g,"")!==""});if(!dolu)a.remove()});
    [].forEach.call(c.querySelectorAll(":scope > p"),function(x){if(x.textContent.trim()===Y||!x.textContent.trim())x.remove()});
    [].forEach.call(c.querySelectorAll(".alan"),function(a){var p=a.querySelector(".cip");if(p&&/^ölçülmedi/.test(p.textContent))a.remove()})};
"""
BASLAT = r"""  cizHat=function(){};
  var kabuk=document.getElementById("sahne-cekmece"),yuk=null,donus=null;
  function al(){return yuk||(yuk=fetch("/assets/sahne-fabrika/sahne-kart.json").then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(v){V=v;V.robot={};v.robotlar.forEach(function(r){V.robot[r.id]=r})}).catch(function(){yuk=null}))}
  sec=function(id){if(window.__sahne)window.__sahne.sec(id);else ac(id,false)};
  function kapat(){if(kabuk.hidden)return;kabuk.hidden=true;delete document.documentElement.dataset.cekmece;if(donus&&!donus.hidden)donus.focus()}
  function ac(id,odak){return al().then(function(){if(!V||!V.robot[id]){kapat();return}secili=id;cizCekmece();kabuk.hidden=false;document.documentElement.dataset.cekmece="1";kabuk.scrollTop=0;if(odak)kabuk.querySelector(".kc-kapat").focus()})}
  window.__kartCekmece={ac:ac,kapat:kapat,acik:function(){return !kabuk.hidden}};
  kabuk.querySelector(".kc-kapat").addEventListener("click",kapat);
  addEventListener("keydown",function(e){if(e.key==="Escape")kapat()});
  var b=document.getElementById("kart-ac");b.addEventListener("click",function(){donus=b;ac(b.dataset.id,true)});
  var st=document.createElement("style");st.id="kart-cekmece-stil";st.textContent=CSS;document.head.appendChild(st);
"""


def cekmece_js():
    js = FK.bilesen_js()
    css = FK.ayikla_css(re.sub(r"\.cekmece(?![\w-])", "." + FK.CEKMECE_SINIF, FK.kapsam_css(FK.BILESEN_CSS.read_text(encoding="utf-8"), KOK)),
                        FK.STATIK | FK.calisma_sinif(js)) + "\n" + FK.KALKAN.replace("#fabrika-robotlar", KOK)
    # yayına giden betikte iç iz yorumu yok (kur_yorum_suz kapısı); belgesi bu dosyanın başında
    return ("(function(){\n  var V=null, secili=null, Q=\"\";\n  var S={tur:\"hepsi\",recla:\"hepsi\",esleme:\"hepsi\",diger:\"hepsi\"};\n"
            "  var CSS=" + json.dumps(css + "\n" + KABUK, ensure_ascii=False) + ";\n" + js + "\n" + FK.BAG + FK.DIL + BOS + BASLAT + "})();\n")


def kapi_js(js):
    """betik: kaynak izi/para tablosu kodu 0 (§DN1 · DN4) · yasak iz 0 · '$' 0 (kadro kapısı betik metnini de tarar)."""
    if "para-tablo" in js.replace(".para-tablo", "") or "Kaynak izi" in js or "$" in js:
        raise SahneDurdu("sahne çekmece betiği: kaynak izi / para tablosu / '$'. YAZILMADI")
    # /robots bölüm kapısıyla aynı desen (fabrika_kart.kapi_sayfa): "ders" · iç yol · kadro yasak sözcükleri (envanter.YASAK_YENI)
    y = re.search(r"(?i)(?<![a-zçğıöşü])ders(?![a-zçğıöşü])|robotlar/|bilinc/", js) or KK.E.YASAK_YENI.search(KK.E.katla(js))
    if y:
        raise SahneDurdu("sahne çekmece betiği: yasak iz (%s…). YAZILMADI" % y.group(0)[:3])
    return True


EKLER = (   # (çapa, eklenen, kimlik) · sayfaya yalnız bunlar eklenir; varsa yeniden eklenmez
    ('<html lang="tr">', '<html lang="tr" data-theme="dark">', 'data-theme="dark"'),
    ("#kart-yur{", "#kart-is{margin:8px 0 0;font-size:14px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}"
     "#kart-is[hidden],#kart-ac[hidden]{display:none}\n#kart-ac{pointer-events:auto;margin-top:10px;min-height:44px;padding:0 14px;"
     "font:600 14px/1 var(--font);color:var(--metin);background:transparent;border:1px solid var(--cizgi);border-radius:999px;cursor:pointer}"
     " /* kartta tek düğme; kartın geri kalanı dokunuşu arkadaki kaleme geçirir */\n#kart-yur{", "#kart-is{"),
    ('  <p id="kart-alt"></p>\n', '  <p id="kart-alt"></p>\n  <p id="kart-is" hidden></p>\n', 'id="kart-is"'),
    ('  <p id="kart-iz" hidden></p>\n</section>', '  <p id="kart-iz" hidden></p>\n  <button id="kart-ac" type="button" hidden>Robot ayrıntısı</button>\n</section>\n'
     '<div id="sahne-cekmece" hidden><button class="kc-kapat" type="button" aria-label="Kapat">×</button>'
     '<aside class="kart-cekmece" id="cekmece" aria-live="polite"></aside></div>', 'id="sahne-cekmece"'),
    ('<script type="module" src="/assets/sahne-fabrika/fabrika.js"></script>',
     '<script type="module" src="/assets/sahne-fabrika/fabrika.js"></script>\n<script defer src="/assets/sahne-fabrika/kart-cekmece.js"></script>', "kart-cekmece.js"),
)


def sayfa(doc):
    for capa, yeni, iz in EKLER:
        if iz in doc:
            continue
        if doc.count(capa) != 1:
            raise SahneDurdu("sahne sayfası: çapa %r %d kez. YAZILMADI" % (capa[:30], doc.count(capa)))
        doc = doc.replace(capa, yeni, 1)
    return doc


def kapi_sayfa(doc):
    """kabuk tek · çekmece sınıfı kart-cekmece (/app gezgin imzası `class="cekmece"` değil, test/tek-cekmece İ2) · betik etiketi tek."""
    s = []
    for iz in ('id="kart-is"', 'id="kart-ac"', 'id="sahne-cekmece"', 'class="kart-cekmece" id="cekmece"', 'src="/assets/sahne-fabrika/kart-cekmece.js"'):
        if doc.count(iz) != 1:
            s.append("%s %d kez" % (iz, doc.count(iz)))
    if re.search(r'<aside class="cekmece"', doc):
        s.append("gezgin imzası (class=\"cekmece\")")
    if s:
        raise SahneDurdu("sahne sayfası: %s. YAZILMADI" % " · ".join(s))
    return True


def hazirla(depo=DEPO):
    depo = pathlib.Path(depo)
    kalem = hat_kalem(depo / "assets" / "sahne-fabrika" / "hat.json")
    kp = depo / "assets" / "sahne-fabrika" / "sahne-kart.json"
    veri = json.loads(kp.read_text(encoding="utf-8"))
    kapi_veri(veri, kalem)
    y = yuz_veri(veri, kalem)
    kapi_yuz(y, veri, kalem)
    js = cekmece_js()
    kapi_js(js)
    out = {}
    yp, jp, sp = (depo / "assets" / "sahne-fabrika" / "sahne-kart-yuz.json", depo / "assets" / "sahne-fabrika" / "kart-cekmece.js",
                  depo / "sahne" / "fabrika" / "index.html")
    out[yp] = (yp.read_text(encoding="utf-8") if yp.exists() else "", json.dumps(y, ensure_ascii=False, separators=(",", ":")))
    out[jp] = (jp.read_text(encoding="utf-8") if jp.exists() else "", js)
    eski = sp.read_text(encoding="utf-8")
    yeni = sayfa(eski)
    kapi_sayfa(yeni)
    out[sp] = (eski, yeni)
    return out


def kos(yaz=True, depo=DEPO):
    out = hazirla(depo)
    for p, (eski, yeni) in out.items():
        rel = p.relative_to(pathlib.Path(depo))
        if eski == yeni:
            print("%s: değişiklik yok" % rel)
            continue
        print("%s: %s" % (rel, "yazıldı" if yaz else "değişir"))
        if yaz:
            p.write_text(yeni, encoding="utf-8")
    return 0


def sina():
    """kırmızı örnekler RET · gerçek veri GEÇER. Döner: hata listesi (boş = yeşil)."""
    hata = []
    kalem = hat_kalem()
    veri = json.loads(KART.read_text(encoding="utf-8"))
    r0 = veri["robotlar"][0]

    def durmali(ad, f):
        try:
            f()
            hata.append("DURMADI: " + ad)
        except (SahneDurdu, KK.KamuRet):
            pass
    durmali("kartta kaynak kimliği", lambda: kapi_veri(dict(veri, robotlar=[dict(r0, alt_adimlar=["Kaynak XWobK9US ile başla"])] + veri["robotlar"][1:]), kalem))
    durmali("askıdaki kart kamu verisinde (§EY)", lambda: kapi_veri(dict(veri, robotlar=veri["robotlar"] + [dict(r0, id=next(iter(ASKI)))]), kalem) if ASKI else None)
    if not ASKI:
        hata.append("askı listesi (kart-aski.json) boş/yok")
    durmali("hat.json'da olmayan kimlik", lambda: kapi_veri(dict(veri, robotlar=[dict(r0, id="R999")] + veri["robotlar"][1:]), kalem))
    durmali("sıra bozuk", lambda: kapi_veri(dict(veri, robotlar=veri["robotlar"][1:2] + veri["robotlar"][:1] + veri["robotlar"][2:]), kalem))
    durmali("kartta para yapısı", lambda: kapi_veri(dict(veri, robotlar=[dict(r0, para={"fiyat_gelir": "aylık"})] + veri["robotlar"][1:]), kalem))
    durmali("kartta yarım cümle", lambda: kapi_veri(dict(veri, robotlar=[dict(r0, **{"is": "Pazar seçer,  diye konumu yazar."})] + veri["robotlar"][1:]), kalem))
    y = yuz_veri(veri, kalem)
    durmali("yüz elle yazılmış", lambda: kapi_yuz(dict(y, yuz=["Elle yazılmış cümle."] + y["yuz"][1:]), veri, kalem))
    durmali("yüz eksik kalem", lambda: kapi_yuz(dict(y, yuz=y["yuz"][1:]), veri, kalem))
    durmali("betikte para tablosu", lambda: kapi_js(cekmece_js() + 'el("dl","para-tablo")'))
    durmali("sayfada gezgin imzası", lambda: kapi_sayfa(sayfa(SAYFA.read_text(encoding="utf-8")) + '<aside class="cekmece">'))
    durmali("sayfada betik iki kez", lambda: kapi_sayfa(sayfa(SAYFA.read_text(encoding="utf-8")) + '<script defer src="/assets/sahne-fabrika/kart-cekmece.js"></script>'))
    if KAYNAK_KIMLIK.search("WhatsApp LinkedIn YouTube ChatGPT R002 A003 n8n gpt4o"):
        hata.append("kaynak kimliği deseni yanlış alarm")
    if not KAYNAK_KIMLIK.search("kaynak XWobK9US :141") or not KAYNAK_KIMLIK.search("aranan: jIrinAUP"):
        hata.append("kaynak kimliği deseni kaçırdı")
    durmali("kartta rakamsız kaynak kimliği", lambda: kapi_veri(dict(veri, robotlar=[dict(r0, nisan="aranan: jIrinAUP")] + veri["robotlar"][1:]), kalem))
    try:
        hazirla()
    except SystemExit as e:
        hata.append("gerçek veri: %s" % e)
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina()
        print("sahne_kart --sina: %s" % ("GEÇTİ" if not h else "KALDI %s" % h), file=sys.stderr)
        sys.exit(1 if h else 0)
    sys.exit(kos(yaz="--kuru" not in sys.argv))
