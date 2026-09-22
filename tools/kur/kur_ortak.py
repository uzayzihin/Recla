# Ortak: iki dilli metin kaydı, sözlük, canlı alan, dil seçici, CSS, sarmalayıcı
import pathlib, json, re
BASE=pathlib.Path(__file__).resolve().parent            # tools/kur
DEPO=BASE.parent.parent                                  # depo kökü (index.html burada)
import os as _os
# Dış ÖLÇÜM kaynakları depo dışında (robot skilleri, ders kartları). Yol ortam
# değişkeniyle verilir; varsayılan kullanıcının çalışma kökü. Okunamazsa olcum()
# OlcumDurdu fırlatır ve sayfa BASILMAZ (uydurma sayı yerine sessizlik).
_OLCUM_KOK=pathlib.Path(_os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home()/"Documents"/"$"))
CSS=(BASE/"ortak.css").read_text(encoding="utf-8").replace("opacity:.001","opacity:.4")
KIM=(BASE/"kimlikler3.js").read_text(encoding="utf-8")
CANLI=(BASE/"canli2.js").read_text(encoding="utf-8")
ISARET='<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'
EK_CSS="""
.sayfa{padding-top:52px}
.hero{padding-block:6px 30px}
.hero h1{margin-bottom:14px}
.hero .alt{font-size:17px;line-height:1.55;max-width:56ch}
.hero .eylem{margin-top:22px;display:grid;gap:10px}
.hero .eylem small{font-size:14px;color:var(--soluk)}
.aciklama{font-size:13.5px;color:var(--soluk);margin-top:12px}
.liste{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:12px}
.liste li{padding-left:18px;position:relative;font-size:16.5px;line-height:1.55}
.liste li::before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;background:var(--vurgu)}
.adimlar{display:grid;gap:12px;margin-top:14px}
.adim{background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge);display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start}
.adim .no{font-family:var(--serif);font-size:26px;color:var(--vurgu-metin);line-height:1}
.adim h3{font-family:var(--sans);font-size:16.5px;font-weight:600;margin-bottom:4px}
.adim p{font-size:15.5px}
.sss details,.itiraz details{border-top:1px solid var(--cizgi);padding:4px 0}
.sss summary,.itiraz summary{list-style:none;cursor:pointer;padding:12px 0;font-weight:600;font-size:16.5px;display:flex;gap:10px;align-items:center}
.sss summary::-webkit-details-marker,.itiraz summary::-webkit-details-marker{display:none}
.sss summary::before,.itiraz summary::before{content:"+";color:var(--vurgu-metin);font-weight:500;font-size:20px;width:18px;flex:none}
.sss details[open] summary::before,.itiraz details[open] summary::before{content:"–"}
.sss .cevap,.itiraz .cevap{padding:0 0 14px 28px;font-size:16px;line-height:1.6;display:grid;gap:6px}
.itiraz .cevap .teyit{color:var(--soluk);font-style:italic}
.kart .fiyat{font-family:var(--serif);font-size:18px;font-weight:600;margin:6px 0 8px}
.kart .kapsam{margin-top:10px;font-size:14.5px;display:grid;gap:6px}
.kart .kapsam b{color:var(--soluk);font-weight:600;font-size:12.5px;letter-spacing:.06em;text-transform:uppercase}
.son{text-align:center;padding-block:36px 8px}
.son .pill{width:100%;max-width:520px}
.imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:28px;line-height:1.6}
.onbes{display:grid;gap:10px;margin-top:6px}
.onbes .p{display:grid;grid-template-columns:118px 1fr;gap:12px;align-items:start}
.onbes .p > span{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);padding-top:6px}
.onbes .p p{font-family:var(--serif);font-size:clamp(17px,4.2vw,20px);line-height:1.45;font-weight:500}
@media (max-width:420px){.onbes .p{grid-template-columns:1fr;gap:2px}}
.gundem{margin-top:18px;font-size:15.5px;color:var(--soluk)}
.sorular{display:grid;gap:10px;margin-top:14px}
.soru{background:var(--kart);border-radius:18px;padding:14px 16px;box-shadow:var(--golge);font-family:var(--serif);font-size:17px;line-height:1.4;font-weight:500}
.secenek .no{font-family:var(--serif);font-size:13px;letter-spacing:.06em;text-transform:uppercase}
.secenek .eylem{margin-top:12px}
.secenek .eylem a{font-size:14px}
.kapanis{margin-top:22px;background:var(--vurgu-acik);border-radius:22px;padding:18px}
.kapanis p{font-family:var(--serif);font-size:19px;line-height:1.4;font-weight:600}
.kapanis .eylem{margin-top:12px;display:flex;gap:10px;flex-wrap:wrap}
a.tel{color:var(--murekkep);font-weight:600;white-space:nowrap}
.mufredat{display:block;font-size:11.5px;font-weight:400;color:var(--soluk);letter-spacing:0;margin-top:2px}
/* 375'te tablolar içerik kutusundan taşıyordu (min-content > kutu). Dolgu ve yazı küçülür,
   uzun kelimeler bölünür; tablo kutuya sığar. Ölçüldü: yatırımcı 2 tablo, 52 öğe taşıyordu. */
@media (max-width:420px){
  table{table-layout:fixed;width:100%;font-size:12.5px}
  th,td{padding:8px 6px;overflow-wrap:anywhere;word-break:break-word}
}
"""
# --- TEK KAYNAK: görünür sayılar diskten sayılır, sayfaya ELLE yazılmaz. -------------------
# Üç sayfa (/ · /yatirimci · /robots) AYNI bu fonksiyondan basılır. Kök sebep (22 Eyl):
# aynı sayı üç sayfada dört farklı çıktı (25 · 8 · 12 · 573). IcFneFCE görünür sayı tek olmalı;
# XJUqWH34 kanıt yalan olmaz. Kapı kalıbı F2'nin kur_r.py'sinden alındı.
import datetime
ROBOTLAR = _OLCUM_KOK/"Robotlar"
KARTLAR  = _OLCUM_KOK/"Bilinc"/"kartlar"

# Okuması BİTMİŞ külliyat. 191 = Strategic Marketing MÜFREDATI (kullanıcının çizdiği okuma
# kapsamı; kampüsteki 1.185 dersin geri kalanı günlük çağrı ve arşiv, kapsam dışı).
# 320 = AI Automation kampüsünün tamamı. Kaynak: 01-DURUM "Son kararlar" 22 Eyl 10:16.
KAYITLI_KART  = {"strategic-marketing": 191, "ai-automation": 320}
# Kurulu sistem sayısı da kayıtlıdır: sayfa kendiliğinden büyümez, şef karar verir.
# 22 Eyl 16:17: `site/skills/isletme-tanisi/SKILL.md` (F5) yazıldı → 12'den 13'e (şef eki, F6 fişi Adım 0).
KAYITLI_SKILL = 13
# Sonradan kaldırılmış ders sayısı. DİSKTEN TÜRETİLEMİYOR: kartlardaki "kaldırılmış" ifadeleri
# yapısal alan değil, düz metin; tarama 3 değil 10 eşleşme veriyor (çoğu kaldırmayı ANLATAN kart).
# Bu yüzden SABİT. Kaynak: 01-DURUM "Son kararlar" · 22 Eyl. "İçerikli kart" bundan TÜRETİLİR,
# böylece toplam değişirse kırılım sessizce bozulmaz (01-DURUM:857 uyarısı).
KAYITLI_KALDIRILMIS = 3
# Müşteriye görünen robot kadrosu: satış · kurulum · müşteri bulma.
# organizasyon ve site ÜST ROL (plan v9.1 §5), kadro sayısına girmez. Diskten sayılır.
KADRO = ("satis", "kurulum", "musteri-bulma")

_AY    = {1:"Ocak",2:"Şubat",3:"Mart",4:"Nisan",5:"Mayıs",6:"Haziran",7:"Temmuz",8:"Ağustos",9:"Eylül",10:"Ekim",11:"Kasım",12:"Aralık"}
_AY_EN = {1:"January",2:"February",3:"March",4:"April",5:"May",6:"June",7:"July",8:"August",9:"September",10:"October",11:"November",12:"December"}
_AY_KISA    = {1:"Oca",2:"Şub",3:"Mar",4:"Nis",5:"May",6:"Haz",7:"Tem",8:"Ağu",9:"Eyl",10:"Eki",11:"Kas",12:"Ara"}
_AY_KISA_EN = {1:"Jan",2:"Feb",3:"Mar",4:"Apr",5:"May",6:"Jun",7:"Jul",8:"Aug",9:"Sep",10:"Oct",11:"Nov",12:"Dec"}

class OlcumDurdu(SystemExit):
    """Sayım kayıtla tutmuyor. Sayfa BASILMAZ; sayı sessizce değişmesin diye üretici durur."""

def olcum():
    skiller   = {str(q.parent.relative_to(ROBOTLAR)) for q in ROBOTLAR.glob("*/skills/*/SKILL.md")}
    kart_biten = {k: sum(1 for _ in (KARTLAR/k).glob("*.md")) for k in KAYITLI_KART}
    kart_suren = {q.parent.name: sum(1 for _ in q.parent.glob("*.md"))
                  for q in KARTLAR.glob("*/*.md") if q.parent.name not in KAYITLI_KART}
    kaynaklar = list(ROBOTLAR.glob("*/skills/*/SKILL.md")) + list(KARTLAR.rglob("*.md"))
    if not kaynaklar:
        raise OlcumDurdu("ölçüm kaynağı okunamadı: %s ya da %s yok" % (ROBOTLAR, KARTLAR))

    # KAPI 1 · bitmiş külliyatın kart sayısı kayıtla birebir tutmalı
    sapma = {k: (kart_biten.get(k), v) for k, v in KAYITLI_KART.items() if kart_biten.get(k) != v}
    if sapma:
        raise OlcumDurdu("bitmiş külliyat kayıtla tutmuyor (diskte, kayıtlı): %s — okuma hattı "
                         "bu klasöre yazıyorsa şef karar vermeli. Sayfa BASILMADI." % sapma)
    # KAPI 2 · kurulu sistem sayısı kayıtla birebir tutmalı
    if len(skiller) != KAYITLI_SKILL:
        raise OlcumDurdu("kurulu sistem sayısı kayıtla tutmuyor: diskte %d, kayıtlı %d. "
                         "Yeni skill eklendiyse kur_ortak.KAYITLI_SKILL güncellenmeli (şef kararı). "
                         "Sayfa BASILMADI." % (len(skiller), KAYITLI_SKILL))

    # kayıtlı koşu: benzersiz zaman damgalı klasör (bazı koşular iki klasör yazıyor)
    damga = set()
    for d in ROBOTLAR.glob("*/kayit/*"):
        m = re.match(r"(\d{8}-\d{6})", d.name)
        if d.is_dir() and m: damga.add(m.group(1))

    an = datetime.datetime.fromtimestamp(max(q.stat().st_mtime for q in kaynaklar))
    return {
        "skill": len(skiller), "skiller": skiller, "kosu": len(damga),
        "kart": sum(kart_biten.values()), "kart_biten": kart_biten, "kart_suren": kart_suren,
        "robot": sum(1 for d in KADRO if (ROBOTLAR/d/"KIMLIK.md").exists()),
        "icerikli": sum(kart_biten.values()) - KAYITLI_KALDIRILMIS,
        "kaldirilmis": KAYITLI_KALDIRILMIS, "olculdu": True,
        "tarih":    "%d %s" % (an.day, _AY_KISA[an.month]),
        "tarih_en": "%s %d" % (_AY_KISA_EN[an.month], an.day),
        "tarih_tr_uzun": "%d %s %d" % (an.day, _AY[an.month], an.year),
        "tarih_en_uzun": "%d %s %d" % (an.day, _AY_EN[an.month], an.year),
        "saat": an.strftime("%H:%M"),
    }

OLCUM = olcum()
# Rozet metni de tek kaynaktan: "SM 191 · AI 320" elle yazılmaz.
def mufredat_metni(en=False):
    b = OLCUM["kart_biten"]
    ad = {"strategic-marketing": "Strategic Marketing", "ai-automation": "AI Automation"}
    parca = " · ".join("%s %d" % (ad[k], b[k]) for k in ("strategic-marketing", "ai-automation"))
    # NOT: şefin önerdiği "iki kampüsün müfredatı" ifadesi YASAKLI ad içeriyor ("kampüs",
    # kullanıcı kuralı: kaynağın özel adları dış yüzeyde geçmez). Aynı anlam, yasaksız:
    # alan adları ("Strategic Marketing", "AI Automation") serbest.
    return ("two fields' curriculum: " if en else "iki alanın müfredatı: ") + parca

class Metin:
    def __init__(self): self.tr={}; self.en={}; self.n=0; self.sss=[]
    def s(self,tr,en=None):
        self.n+=1; key="k%d"%self.n; self.tr[key]=tr; self.en[key]=en if en is not None else tr
        return '<span data-i18n="%s">%s</span>'%(key,tr)
    def ph(self,tr,en):
        self.n+=1; key="k%d"%self.n; self.tr[key]=tr; self.en[key]=en; return key
def k(*ids): return " ".join('<code class="k">%s</code>'%i for i in ids)
def rozet(m,tr,en,olcum=False):
    # Rozet kısaltma taşır ("ölçüldü", "ders çıpası"). Ekran okuyucuya ne olduğu söylenir.
    ad = "Recla'nın kendi ölçümü" if olcum else "kaynak etiketi"
    return '<span class="rozetli%s" role="note" aria-label="%s">%s</span>'%(" olcum" if olcum else "", ad, m.s(tr,en))
def dil_ui(): return '<div class="dil" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button><button type="button" data-dil="en" aria-pressed="false">EN</button></div>'
def ust(m): return '<header class="ust giris">'+ISARET+'<div><div class="marka">Recla</div><div class="alt">Strategic Marketing · Reader Claude</div></div></header>'
def legend(m): return '<p class="aciklama">'+m.s("Cümlelerin yanındaki küçük kod, o cümleyi öğreten dersin kimliği. Üstüne gel, dersin adını gör; bir daha dokun, profesörün kendi talimatını oku. Her satırın bir kaynağı var; uydurma yok.","The small code beside each sentence is the ID of the lesson that taught it. Hover for the lesson's name; tap again to read the professor's own instruction. Every line has a source; nothing is made up.")+" "+k("SJ9l98kf")+"</p>"
def canli_alan(m,ph_is,ph_sehir,metin_tr,metin_en,buton_tr,buton_en,kaynaklar):
    p1=m.ph(ph_is[0],ph_is[1]); p2=m.ph(ph_sehir[0],ph_sehir[1])
    return ('<div class="canli" data-isletmeni-yaz><div class="baslik"><i></i> '+m.s("İşletmeni yaz","Type your business")+'</div>'
      '<p class="duz">'+m.s(metin_tr,metin_en)+' '+k(*kaynaklar)+'</p>'
      '<div class="form" style="margin-top:12px"><label for="isletme">'+m.s("İşletme","Business")+'</label><input id="isletme" data-isletme type="text" data-i18n-ph="'+p1+'" placeholder="'+ph_is[0]+'" autocomplete="organization">'
      '<label for="sehir">'+m.s("Şehir / ilçe","City / district")+'</label><input id="sehir" data-sehir type="text" data-i18n-ph="'+p2+'" placeholder="'+ph_sehir[0]+'" autocomplete="address-level2">'
      '<div><button class="pill cerceve" type="button" data-calistir>'+m.s(buton_tr,buton_en)+'</button></div><div class="durum" data-durum></div></div><div data-cikti></div></div>')
# --- Sosyal hesaplar: 22 Eyl 2026 ölçüldü (Instagram profili tarayıcıda görüldü, LinkedIn 200 + sahte şirket 404 ile alet sınandı).
# Ölçülmeyen hesap buraya YAZILMAZ (uydurma yok).
SOSYAL=["https://www.instagram.com/recla.app/","https://www.linkedin.com/company/pcssoft/"]
KURUM={"ad":"Recla","yasal":"PCS Yazılım Organizasyon Limited Şirketi","site":"https://recla.app/",
  "logo":"https://recla.app/icon.svg","gorsel":"https://recla.app/public/og-cover.png",
  "mail":"hello@recla.app","tel":"+90 535 207 26 06",
  "sokak":"Halkalı Merkez Mah. Halkalı Cad. No: 281/24 İç Kapı No: 53","ilce":"Küçükçekmece","il":"İstanbul","posta":"34303","ulke":"TR"}
def _jsonyaz(veri):
    # <script> içinde güvenli: < > & kaçırılır, böylece etiket erken kapanamaz.
    g=json.dumps(veri,ensure_ascii=False,separators=(",",":"))
    g=g.replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    return '<script type="application/ld+json">'+g+'</script>'
def ld_kurum():
    return {"@type":"Organization","@id":"https://recla.app/#kurum","name":KURUM["ad"],"legalName":KURUM["yasal"],
      "url":KURUM["site"],"logo":KURUM["logo"],"image":KURUM["gorsel"],"email":KURUM["mail"],"telephone":KURUM["tel"],
      "sameAs":SOSYAL,
      "address":{"@type":"PostalAddress","streetAddress":KURUM["sokak"],"addressLocality":KURUM["ilce"],
        "addressRegion":KURUM["il"],"postalCode":KURUM["posta"],"addressCountry":KURUM["ulke"]},
      "contactPoint":[{"@type":"ContactPoint","contactType":"customer support","email":KURUM["mail"],
        "telephone":KURUM["tel"],"availableLanguage":["tr","en"]}]}
def ld_sss(m):
    # Görünür SSS ile BİREBİR aynı kaynaktan üretilir; ayrışamaz (Google şartı: yapısal veri görünür içerikle eşleşmeli).
    if not m.sss: return None
    return {"@type":"FAQPage","@id":"https://recla.app/#sss","mainEntity":[
      {"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":" ".join(a)}} for q,a in m.sss]}
def ld_hizmet():
    return {"@type":"Service","@id":"https://recla.app/#hizmet","name":"Müşteri kaçağı teşhisi ve tek proje kurulumu",
      "serviceType":"Pazarlama teşhisi ve dijital pazarlama kurulumu","provider":{"@id":"https://recla.app/#kurum"},
      "areaServed":{"@type":"Country","name":"Türkiye"},"availableLanguage":["tr","en"],
      "description":"On beş dakikalık ücretsiz teşhisle işletmenin müşteri kaçağı bulunur, parayı getiren tek proje seçilip otuz günde kurulur ve sayıyla raporlanır.",
      "offers":[
        {"@type":"Offer","name":"Teşhis","price":"0","priceCurrency":"USD","description":"On beş dakika, ücretsiz, yükümlülük yok."},
        {"@type":"Offer","name":"Başlangıç","price":"600","priceCurrency":"USD","description":"600 $ taban; otuzuncu günde ölçülen hedef tutarsa 300 $ sonuç primi. Toplam en çok 900 $, tek seferlik. Reklam bütçesi hariç."},
        {"@type":"Offer","name":"Profesyonel","price":"500","priceCurrency":"USD","description":"Aylık 500 $, ay-be-ay, yıllık kilit yok. Reklam bütçesi hariç."}]}
def ld(m=None,sayfa=None,ekstra=None):
    """Tek @graph bloğu: Organization + WebSite + (varsa) FAQPage + Service + sayfa düğümü."""
    g=[ld_kurum(),{"@type":"WebSite","@id":"https://recla.app/#site","url":KURUM["site"],"name":KURUM["ad"],
      "publisher":{"@id":"https://recla.app/#kurum"},"inLanguage":["tr","en"]}]
    if m is not None:
        f=ld_sss(m)
        if f: g.append(f)
    if ekstra: g.extend(ekstra)
    if sayfa: g.append(sayfa)
    return _jsonyaz({"@context":"https://schema.org","@graph":g})
TOGGLE="""
(function(){
  var TR=__TR__, EN=__EN__;
  function uygula(l){ var d=l==="en"?EN:TR;
    document.querySelectorAll("[data-i18n]").forEach(function(e){ var kk=e.getAttribute("data-i18n"); if(d[kk]!=null) e.innerHTML=d[kk]; });
    document.querySelectorAll("[data-i18n-ph]").forEach(function(e){ var kk=e.getAttribute("data-i18n-ph"); if(d[kk]!=null) e.setAttribute("placeholder",d[kk]); });
    document.documentElement.lang=l;
    document.querySelectorAll("[data-dil]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dil")===l?"true":"false"); });
    try{ localStorage.setItem("rc-dil",l); }catch(e){}
    if(window.RC_CANLI_YENILE) window.RC_CANLI_YENILE();
  }
  var l="tr"; try{ l=localStorage.getItem("rc-dil")||"tr"; }catch(e){}
  document.documentElement.lang="tr"; if(l==="en") uygula("en");
  document.querySelectorAll("[data-dil]").forEach(function(b){ b.addEventListener("click",function(){ uygula(b.getAttribute("data-dil")); }); });
})();
"""
# Yalnız konumlandırma bloğunu kullanan sayfaya basılır (yatırımcıda class="konum" yok → ölü CSS olmasın).
KONUM_CSS=""".konum{margin-top:26px;padding:16px 18px;background:var(--vurgu-acik);border-radius:22px;display:grid;gap:8px}
.konum .satir{font-family:var(--serif);font-size:clamp(16px,4.1vw,18.5px);line-height:1.4;font-weight:600;text-wrap:balance}
.konum .satir span.ayrac{color:var(--vurgu-metin);padding:0 2px}
.konum .not{font-size:14.5px;line-height:1.55;color:var(--soluk)}
@media (max-width:380px){.konum{padding:14px 15px}}"""

class CssGecersiz(SystemExit):
    """<style> içine CSS olmayan satır sızdı. Sayfa BASILMAZ."""

def css_kapisi(doc, ad="sayfa"):
    """KAPI: <style> içinde '#' + boşluk ile başlayan satır 0 olmalı.
    22 Eyl kusuru: EK_CSS dizgesine Python yorumu (`# ...`) yazıldı; CSS'te bu geçersiz
    seçicidir ve ayrıştırıcı ARDINDAKİ kural bloğunu da düşürür. Dil anahtarının
    `position:fixed` kuralı gitti, anahtar sağ üst yerine akışta göründü. Ekran
    görüntüsünde görünüyordu ama ölçüm yoktu; bu yüzden kapı eklendi.
    """
    import re as _re
    kotu = []
    for m in _re.finditer(r"<style[^>]*>(.*?)</style>", doc, _re.S):
        for i, l in enumerate(m.group(1).split("\n"), 1):
            if _re.match(r"\s*#\s", l):
                kotu.append(l.strip()[:80])
    if kotu:
        raise CssGecersiz("%s: <style> içinde CSS olmayan %d satır var; sayfa BASILMADI.\n  %s"
                          % (ad, len(kotu), "\n  ".join(kotu[:3])))
    return len(kotu)

def kafa(title,desc,ek_css=""):
    return ('<title>'+title+'</title>\n<meta name="description" content="'+desc+'">\n'
      '<style>\n'+CSS+EK_CSS+ek_css+'</style>\n')
def kuyruk(m,ek_js="",canli=True):
    return ('<script>\n'+KIM+'\n</script>\n'+(('<script>\n'+CANLI+'\n</script>\n') if canli else '')+'<script>\n'+TOGGLE.replace("__TR__",json.dumps(m.tr,ensure_ascii=False)).replace("__EN__",json.dumps(m.en,ensure_ascii=False))+'\n</script>\n'+('<script>\n'+ek_js+'\n</script>\n' if ek_js else ''))
def yaz(html,ad):
    out=pathlib.Path(_os.environ.get("RECLA_ARTIFACT", _OLCUM_KOK/"Bilinc"/"recla"))/ad
    eski=out.parent/"_eski"; eski.mkdir(parents=True, exist_ok=True)
    if out.exists():
        i=1
        while (eski/(out.stem+"-onceki%d.html"%i)).exists(): i+=1
        out.rename(eski/(out.stem+"-onceki%d.html"%i))
    out.write_text(html,encoding="utf-8")
    wrap='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>'+html.split("</style>",1)[0]+"</style></head><body>"+html.split("</style>",1)[1]+"</body></html>"
    srv=_os.environ.get("RECLA_SERVE")          # isteğe bağlı: yerel önizleme kopyası
    if srv:
        srv=pathlib.Path(srv); srv.mkdir(parents=True, exist_ok=True)
        (srv/ad.replace("sunum-","")).write_text(wrap,encoding="utf-8")
    return str(out), len(html)
