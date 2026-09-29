# Sayfaları üreticiden dal dizinine basar. Tek yol sabiti: HEDEF (ortam değişkeni RECLA_HEDEF ile değişir).
# Kullanım:  RECLA_HEDEF=/yol/dal python3 bas.py
import os, pathlib, sys, re
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kur_ortak import ld, KURUM, KASE, css_kapisi, hareket_kapisi, meta, cip_kapisi, karne_sayfa_kapisi, sayfa_ayikla, kunye_kapisi, terim_kapisi, adim_sayisi, k51_kapisi
from kur_landing import landing
from kur_y import yatirimci

# PR #30 ile /randevu yayında; onay ekranı bu bağlantıyı gösterir. Boşsa "aramada söyle" metni basılır.
TAKVIM = "https://recla.app/randevu"
# Varsayılan hedef: DEPO KÖKÜ (tools/kur/../..). Başka yere basmak için RECLA_HEDEF.
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))

# Başlık 50–60 / açıklama 150–160 karakter. NOT: bu iki sayı ANILAN DERSLERDE GEÇMİYOR (nbjnnQSi ve
# GsM5Mjkk ölçüldü, sayısal sınır yok) — genel arama teamülü, şef fişinin hedefi. Ders çıpası takılmaz.
SAYFA = {
 "index.html": dict(
   url="https://recla.app/", robots="index,follow",
   title="Adın yapay zekâ cevaplarında var mı? On beş dakika · Recla",
   desc="Biri yapay zekâya senin gibi bir işletme sorduğunda adın cevapta geçiyor mu? Recla ölçer ve önünde duranı sırasıyla gösterir. İlk adım on beş dakikalık teşhis.",
   ogt="Adın yapay zekâ cevaplarında var mı? · Recla"),
 "yatirimci.html": dict(
   url="https://recla.app/yatirimci", robots="noindex,nofollow",
   # K51 (ders kararı 27 Eyl): başlıkta robot sayısı yok; kalıp "Yatırımcı sayfası · üç adım, ölçülen sayılar" (adım sayısı ROL'den).
   # 26 Eyl'e dek elle "üç robot", #78'de envanterden "832 robot" idi; sayı artık yalnız kanıt bölümünde (kur_y, id="kanit").
   # Başlık ve JSON-LD name aynı dizge (sayfa_dugumu).
   title="Yatırımcı sayfası · %s adım, ölçülen sayılar · Recla" % adim_sayisi()[0],
   # Kurum adı OLGULAR.md'den (F7b P0: önce "Teknopark İstanbul", yanlış kurum).
   desc=KASE["yatirimci_kurum"]+" ve ASKON için Recla: dert ve pazar sayıları, adlandırılmış mekanizma, dürüst kanıt, itirazlar ve karar yolu; cümlelerin yanında kaynak izi.",
   ogt="Recla · yatırımcı sayfası"),
}

def kafa_meta(a):
    y = SAYFA[a]
    return meta(y["url"], y["robots"], y["title"], y["desc"], y["ogt"])

def sayfa_dugumu(a):
    y=SAYFA[a]
    return {"@type":"WebPage","@id":y["url"]+"#sayfa","url":y["url"],"name":y["title"],
      "description":y["desc"],"inLanguage":"tr","isPartOf":{"@id":"https://recla.app/#site"},
      "about":{"@id":"https://recla.app/#kurum"},"primaryImageOfPage":KURUM["gorsel"]}

def bas_index():
    # Landing v6 (27 Eyl): metin 02-METIN-v6.md, üretici kur_landing.py; menü ortak başlıkta (kur_ortak.ortak_baslik).
    import kur_k, kur_ortak
    html = landing(takvim=TAKVIM)
    y=SAYFA["index.html"]
    html=html.replace('<title>Recla</title>','<title>'+y["title"]+'</title>',1)
    html=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="'+y["desc"]+'">',html,count=1)
    stil,govde=html.split("</style>",1)
    ldb = ld(m=kur_k.SON_METIN, sayfa=sayfa_dugumu("index.html"), ekstra=[kur_ortak.ld_hizmet()])
    return kafa_meta("index.html")+stil+"</style>"+ldb+"</head><body>"+govde+"</body></html>"

def bas_yatirimci():
    html=yatirimci()
    y=SAYFA["yatirimci.html"]
    html=html.replace('<title>Recla Yatırımcı Sayfası</title>','<title>'+y["title"]+'</title>',1)
    html=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="'+y["desc"]+'">',html,count=1)
    stil,govde=html.split("</style>",1)
    ldb = ld(sayfa=sayfa_dugumu("yatirimci.html"))
    return kafa_meta("yatirimci.html")+stil+"</style>"+ldb+"</head><body>"+govde+"</body></html>"

def bas(uretenler=None, hedef=None):
    """Kapılar + yazım. uretenler: ((ad, üretici), …); verilmezse index + yatırımcı. K51 sınaması (test/k51-tek-anlam) buraya
    sahte üretici verir: basım durunca hedefte yazılan dosya 0 olmalı."""
    hedef = pathlib.Path(hedef or HEDEF)
    hedef.mkdir(parents=True, exist_ok=True)
    # İki sayfa da BÜTÜN kapılardan geçer, ANCAK ikisi de geçerse yazılır (yarım basım yok). F7b kırmızı sınaması: yatırımcı
    # sayfası künye kapısında durduğunda index.html çoktan yazılmış oluyordu.
    basim = []
    for ad,uret in (uretenler or (("index.html",bas_index),("yatirimci.html",bas_yatirimci))):
        d, olu_once = sayfa_ayikla(uret(), ad); css_kapisi(d, ad); hareket_kapisi(d, ad); cip_kapisi(d, ad); karne_sayfa_kapisi(d, ad); kunye_kapisi(d, ad); terim_kapisi(d, ad); k51_kapisi(d, ad)
        basim.append((ad, d, olu_once))
    for ad, d, olu_once in basim:
        (hedef/ad).write_text(d,encoding="utf-8")
        kaynak=len(re.findall(r'(?i)kampüs|TRW|Real World|Dojo|cheatsheet|puzzle', d.split("</style>",1)[1]))
        print("%-15s %7d bayt · çip %3d · i18n %3d · ld+json %d · sızıntı %d · ölü CSS sınıfı %d → 0" % (
          ad, len(d), d.count('<code class="k">'), d.count('data-i18n='),
          d.count('application/ld+json'), kaynak, olu_once))
    return [ad for ad, _d, _o in basim]

if __name__=="__main__":
    bas()
