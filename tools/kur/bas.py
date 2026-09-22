# Sayfaları üreticiden dal dizinine basar. Tek yol sabiti: HEDEF (ortam değişkeni RECLA_HEDEF ile değişir).
# Kullanım:  RECLA_HEDEF=/yol/dal python3 bas.py
import os, pathlib, sys, re
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kur_ortak import ld, KURUM, SOSYAL, css_kapisi, hareket_kapisi
from kur_k import kullanici, FORM_CSS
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
   title="Müşteri kaçağı teşhisi · 15 dakika, ücretsiz · Recla",
   desc="Reklamın tıklanıyor ama kimse aramıyorsa kaçak reklamda değil sonrasındadır. On beş dakikalık ücretsiz teşhis; parayı getiren tek proje seçilip kurulur.",
   ogt="On beş dakikalık müşteri kaçağı teşhisi · Recla"),
 "yatirimci.html": dict(
   url="https://recla.app/yatirimci", robots="noindex,nofollow",
   title="Yatırımcı sayfası · üç robot, ölçülen sayılar · Recla",
   desc="Teknopark İstanbul ve ASKON için Recla: dert ve pazar sayıları, adlandırılmış mekanizma, dürüst kanıt, itirazlar ve karar yolu; her cümlenin yanında dersi.",
   ogt="Recla · yatırımcı sayfası"),
}

def kafa_meta(a):
    y = SAYFA[a]
    return ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
      '<link rel="canonical" href="'+y["url"]+'"><meta name="robots" content="'+y["robots"]+'">'
      '<meta property="og:type" content="website"><meta property="og:url" content="'+y["url"]+'">'
      '<meta property="og:title" content="'+y["ogt"]+'"><meta property="og:description" content="'+y["desc"]+'">'
      '<meta property="og:image" content="'+KURUM["gorsel"]+'">'
      '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
      '<meta property="og:locale" content="tr_TR"><meta property="og:locale:alternate" content="en_US">'
      '<meta name="twitter:card" content="summary_large_image">'
      '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
      '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
      '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
      '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')

def sayfa_dugumu(a):
    y=SAYFA[a]
    return {"@type":"WebPage","@id":y["url"]+"#sayfa","url":y["url"],"name":y["title"],
      "description":y["desc"],"inLanguage":"tr","isPartOf":{"@id":"https://recla.app/#site"},
      "about":{"@id":"https://recla.app/#kurum"},"primaryImageOfPage":KURUM["gorsel"]}

def bas_index():
    import kur_k, kur_ortak
    html = kullanici(form_ici=True, takvim=TAKVIM)
    y=SAYFA["index.html"]
    html=html.replace('<title>Recla Müşteri Kaçağı Teşhisi</title>','<title>'+y["title"]+'</title>',1)
    html=re.sub(r'<meta name="description" content="[^"]*">','<meta name="description" content="'+y["desc"]+'">',html,count=1)
    stil,govde=html.split("</style>",1)
    stil=stil.rstrip()+"\n"+FORM_CSS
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

if __name__=="__main__":
    HEDEF.mkdir(parents=True, exist_ok=True)
    for ad,uret in (("index.html",bas_index),("yatirimci.html",bas_yatirimci)):
        d=uret(); css_kapisi(d, ad); hareket_kapisi(d, ad); (HEDEF/ad).write_text(d,encoding="utf-8")
        kaynak=len(re.findall(r'(?i)kampüs|TRW|Real World|Dojo|cheatsheet|puzzle', d.split("</style>",1)[1]))
        print("%-15s %7d bayt · çip %3d · i18n %3d · ld+json %d · sızıntı %d" % (
          ad, len(d), d.count('<code class="k">'), d.count('data-i18n='),
          d.count('application/ld+json'), kaynak))
