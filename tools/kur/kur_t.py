# recla.app/teshis — kullanıcı sayfasının metni + gerçek form (KARAR-kurulum-form.md §a–§d). Tam HTML belgesi üretir.
import os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from kur_k import kullanici, FORM_CSS
WT=pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))
SRV=pathlib.Path(os.environ.get("RECLA_SERVE", os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent)))
TAKVIM=""   # Cal.com 15 dk etkinlik linki hazır olunca buraya yazılır (KARAR §b7); boşken sayfa "aramada söyle" cümlesini gösterir.
DESC="Recla üç adımda çalışır: işletmen için parayı getiren tek projeyi seçer ve kurar. On beş dakikalık ücretsiz teşhis; ad, telefon, işletme adı yeter, beş dakika içinde aranırsın."
def kur():
    html=kullanici(form_ici=True,takvim=TAKVIM)
    html=html.replace('<meta name="description" content="Recla üç adımda çalışır: işletmen için parayı getiren tek projeyi seçer ve kurar. On beş dakikalık ücretsiz teşhis.">','<meta name="description" content="'+DESC+'">',1)
    stil,govde=html.split("</style>",1)
    stil=stil.replace("</title>","</title>",1)
    stil=stil.replace("<style>\n","<style>\n",1)
    stil=stil.rstrip()+"\n"+FORM_CSS
    head=('<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
      '<link rel="canonical" href="https://recla.app/teshis"><meta name="robots" content="index,follow">'
      '<meta property="og:type" content="website"><meta property="og:url" content="https://recla.app/teshis">'
      '<meta property="og:title" content="On beş dakikalık müşteri kaçağı teşhisi · Recla"><meta property="og:description" content="'+DESC+'">'
      '<meta property="og:image" content="https://recla.app/public/og-cover.png"><meta name="twitter:card" content="summary_large_image">'
      '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
      '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
      '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')
    doc=head+stil+"</style></head><body>"+govde+"</body></html>"
    (WT/"teshis.html").write_text(doc,encoding="utf-8")
    SRV.mkdir(exist_ok=True); (SRV/"teshis.html").write_text(doc,encoding="utf-8")
    return doc
if __name__=="__main__":
    d=kur()
    import re
    print("teshis.html: %d karakter · form alanı %d · ders kimliği %d · i18n %d · canlı alan %d · em dash %d · kaynak adı sızıntısı %d"%(
        len(d), len(re.findall(r'<input ',d)), len(re.findall(r'<code class="k">',d)), len(re.findall(r'data-i18n=',d)), d.count("data-isletmeni-yaz"), d.count("—"),
        len(re.findall(r'TRW|Real World|kampüs|Dojo|cheatsheet',d,re.I))))
