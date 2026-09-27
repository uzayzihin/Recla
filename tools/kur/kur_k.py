# Kullanıcı sayfası — metin v3 (SUNUM-kullanici-v3.md) + kurulum robotu D1–D7 + iki dil
from kur_ortak import *
import re

FORM_CSS = """
.teshis{background:var(--kart);border-radius:28px;padding:20px;box-shadow:var(--golge);margin-top:22px}
.teshis label{font-size:13px;color:var(--soluk)}
.teshis input[aria-invalid="true"]{outline:2px solid var(--kotu);border-color:transparent}
.teshis .bal{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;opacity:0}
.teshis .kvkk{margin-top:2px}
.teshis .kutu{display:flex;gap:10px;align-items:flex-start;font-size:14px;color:var(--soluk);cursor:pointer}
.teshis .kutu input{width:18px;height:18px;margin:3px 0 0;flex:none;accent-color:var(--vurgu)}
.teshis button.pill{width:100%;margin-top:6px}
.teshis .durum{font-size:14px;min-height:18px;color:var(--soluk)}
.teshis .durum.hata{color:var(--kotu)}
.teshis small{font-size:14px;color:var(--soluk);display:block}
.onay{background:var(--kart);border-radius:28px;padding:22px;box-shadow:var(--golge);margin-top:22px;display:grid;gap:12px;outline:2px solid var(--vurgu)}
.onay p{font-size:16.5px;line-height:1.55}
.onay .pill{margin-top:4px}
:root{--kotu:#B3261E}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){--kotu:#F28B82} }
:root[data-theme="dark"]{--kotu:#F28B82}
"""
def teshis_formu(m,S,cta_tr,cta_en,takvim=""):
    return ('<form class="form teshis" id="teshis-formu" data-teshis novalidate>'
      '<label for="t-ad">'+S("Adın","Your name")+'</label><input id="t-ad" name="ad" type="text" required autocomplete="name" maxlength="80" enterkeyhint="next">'
      '<label for="t-tel">'+S("Telefonun","Your phone")+'</label><input id="t-tel" name="telefon" type="tel" required autocomplete="tel" inputmode="tel" maxlength="24" placeholder="05xx xxx xx xx" enterkeyhint="next">'
      '<label for="t-is">'+S("İşletmenin adı","Your business name")+'</label><input id="t-is" name="isletme" type="text" required autocomplete="organization" maxlength="120" enterkeyhint="next">'
      '<label for="t-ep">'+S("E-posta (isteğe bağlı)","Email (optional)")+'</label><input id="t-ep" name="eposta" type="email" autocomplete="email" inputmode="email" maxlength="120" enterkeyhint="send">'
      '<div class="bal" aria-hidden="true"><label for="t-web">Web</label><input id="t-web" name="web" type="text" tabindex="-1" autocomplete="off"></div>'
      '<p class="aciklama kvkk">'+S("Ad, telefon ve işletme adın yalnız bu teşhis görüşmesi için işlenir; üçüncü kişiye satılmaz.","Your name, phone and business name are processed only for this diagnosis call; nothing is sold to third parties.")+' <a href="/kvkk">'+S("KVKK aydınlatma metni","Privacy notice (KVKK)")+'</a></p>'
      '<label class="kutu"><input type="checkbox" name="iys_eposta" value="1"><span>'+S("Teşhis dışında Recla'dan e-postayla haber almak istiyorum. İsteğe bağlı; her e-postada tek tıkla çıkış var.","I'd also like to hear from Recla by email. Optional; every email has a one-click unsubscribe.")+'</span></label>'
      '<button class="pill" type="submit" data-gonder>'+S(cta_tr,cta_en)+'</button>'
      '<div class="durum" data-durum role="status" aria-live="polite"></div>'
      '<small>'+S("Beş dakika içinde bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.","You get one call within five minutes; if there's no answer, one reminder the same day, then it stops.")+' '+k("CS Triage §3","JyW8M2wX")+'</small>'
      '</form>'
      '<div class="onay" data-onay hidden data-takvim="'+takvim+'"><p class="gorunen" data-onay-1></p><p data-onay-2></p><p data-onay-3></p><p class="aciklama" data-onay-4></p></div>')

FORM_JS = r"""(function(){
  var f=document.querySelector("[data-teshis]"); if(!f) return;
  var onay=document.querySelector("[data-onay]"), durum=f.querySelector("[data-durum]"), btn=f.querySelector("[data-gonder]"), altCubuk=document.querySelector("[data-alt-cubuk]");
  var T={
    tr:{gonder:"Gönderiliyor…", eksik:"Üç alan gerekli: ad, telefon, işletme adı.", tel:"Telefon numarası eksik görünüyor; en az on rakam gerekir.", eposta:"E-posta adresi bu haliyle geçersiz.", kutu:"E-postayla haber almak için e-posta adresi gerekir; adres yoksa kutu boş sayılır.",
        hata:'Gönderilemedi. Bir daha dene ya da ara: <a class="tel" href="tel:+905352072606">0535 207 26 06</a>',
        o1:"Alındı, <b>{ad}</b>. <b>{is}</b> için teşhis sırasına girdin.", o2:"Beş dakika içinde <b>{tel}</b> numarasından aranacaksın.",
        o3a:'Şimdi konuşamıyorsan kendine saat seç: <a class="pill cerceve" href="{takvim}" target="_blank" rel="noopener">15 dakikalık teşhis saati seç</a>', o3b:"Şimdi konuşamıyorsan aramada söyle; saat birlikte seçilir.",
        o4:"Aramadan önce {is} adına açık kaynaklardan bakılır; görüşmede ne bulunduğu konuşulur."},
    en:{gonder:"Sending…", eksik:"Three fields are required: name, phone, business name.", tel:"The phone number looks incomplete; at least ten digits are needed.", eposta:"That email address doesn't look valid.", kutu:"To hear from us by email, an email address is needed; without one the box counts as unticked.",
        hata:'Couldn’t send. Try again or call: <a class="tel" href="tel:+905352072606">+90 535 207 26 06</a>',
        o1:"Received, <b>{ad}</b>. <b>{is}</b> is in the diagnosis queue.", o2:"You’ll get a call at <b>{tel}</b> within five minutes.",
        o3a:'Can’t talk right now? Pick a time: <a class="pill cerceve" href="{takvim}" target="_blank" rel="noopener">Choose a 15-minute diagnosis slot</a>', o3b:"Can’t talk right now? Say so on the call; we’ll pick a time together.",
        o4:"Before the call, {is} is looked up in public sources; what was found is discussed on the call."}
  };
  function dil(){ return document.documentElement.lang==="en"?"en":"tr"; }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function doldur(t,v){ return t.replace(/\{ad\}/g,esc(v.ad)).replace(/\{is\}/g,esc(v.isletme)).replace(/\{tel\}/g,esc(v.telefonGoster)).replace(/\{takvim\}/g,esc(v.takvim)); }
  var son=null;
  function onayYaz(){ if(!son) return; var d=T[dil()];
    onay.querySelector("[data-onay-1]").innerHTML=doldur(d.o1,son); onay.querySelector("[data-onay-2]").innerHTML=doldur(d.o2,son);
    onay.querySelector("[data-onay-3]").innerHTML=doldur(son.takvim?d.o3a:d.o3b,son); onay.querySelector("[data-onay-4]").innerHTML=doldur(d.o4,son); }
  window.RC_CANLI_YENILE=onayYaz;
  var TEL=/^\+\d{10,15}$/, EP=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function telNorm(t){ var x=String(t||"").replace(/[^\d+]/g,""); if(x.indexOf("00")===0) x="+"+x.slice(2); if(/^0\d{10}$/.test(x)) x="+90"+x.slice(1); else if(/^5\d{9}$/.test(x)) x="+90"+x; else if(/^90\d{10}$/.test(x)) x="+"+x; return x; }
  function telGoster(x){ return /^\+90\d{10}$/.test(x) ? "0"+x.slice(3,6)+" "+x.slice(6,9)+" "+x.slice(9,11)+" "+x.slice(11,13) : x; }
  function isaretle(el,kotu){ el.setAttribute("aria-invalid",kotu?"true":"false"); }
  function mesaj(html,hata){ durum.innerHTML=html||""; durum.classList.toggle("hata",!!hata); }
  f.addEventListener("submit",function(e){ e.preventDefault();
    var d=T[dil()], ad=f.ad.value.trim(), tel=telNorm(f.telefon.value), is=f.isletme.value.trim(), ep=f.eposta.value.trim().toLowerCase(), kutu=f.iys_eposta.checked;
    isaretle(f.ad,ad.length<2); isaretle(f.isletme,is.length<2); isaretle(f.telefon,!TEL.test(tel)); isaretle(f.eposta,!!ep&&!EP.test(ep));
    if(ad.length<2||is.length<2){ mesaj(d.eksik,true); (ad.length<2?f.ad:f.isletme).focus(); return; }
    if(!TEL.test(tel)){ mesaj(d.tel,true); f.telefon.focus(); return; }
    if(ep&&!EP.test(ep)){ mesaj(d.eposta,true); f.eposta.focus(); return; }
    var veri={ad:ad,telefon:tel,isletme:is,eposta:ep||null,iys_eposta:!!(kutu&&ep),dil:dil(),web:f.web.value,kaynak:location.href.split("#")[0]};
    btn.disabled=true; mesaj(d.gonder,false);
    var ac=("AbortController" in window)?new AbortController():null; var zam=ac?setTimeout(function(){ ac.abort(); },15000):null;
    fetch("/api/teshis",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(veri),signal:ac?ac.signal:undefined})
      .then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .then(function(j){ if(!j||j.success!==true) throw new Error("success yok");
        son={ad:ad,isletme:is,telefonGoster:telGoster(tel),takvim:onay.getAttribute("data-takvim")||""};
        onayYaz(); f.hidden=true; onay.hidden=false; if(altCubuk){ altCubuk.hidden=true; altCubuk.setAttribute("data-kapali","1"); }
        onay.setAttribute("tabindex","-1"); onay.scrollIntoView({block:"start",behavior:"smooth"}); onay.focus({preventScroll:true}); })
      .catch(function(){ mesaj(d.hata,true); })
      .then(function(){ if(zam) clearTimeout(zam); if(!son) btn.disabled=false; });
  });
  f.iys_eposta.addEventListener("change",function(){ var d=T[dil()]; if(f.iys_eposta.checked&&!f.eposta.value.trim()) mesaj(d.kutu,false); else if(durum.textContent===T.tr.kutu||durum.textContent===T.en.kutu) mesaj("",false); });
})();"""
SON_METIN=None
def _cevap_n():
    """Öz-denetim 27 Eyl C1: SSS altındaki "N soru daha" /cevaplar'daki soru sayısından (12 hedef + ek sayfalar), yazıyla (TR, EN)."""
    import cevap_metin as _CM
    n = len(_CM.SAYFALAR) + len(_CM.SAYFALAR_EK)
    on_tr = {10: "on", 20: "yirmi", 30: "otuz", 40: "kırk"}
    on_en = {20: "twenty", 30: "thirty", 40: "forty"}
    from kur_ortak import sayi_yazi as _y
    if n <= 16:
        return _y(n), _y(n, True)
    o, b = n // 10 * 10, n % 10
    return (on_tr[o] + (" " + _y(b) if b else "")), (on_en[o] + ("-" + _y(b, True) if b else ""))

def kullanici(FORM_URL="https://recla.app/teshis",form_ici=False,takvim=""):
    m=Metin(); S=m.s
    def R(tr,en,olcum=False): return rozet(m,tr,en,olcum)
    # K51 (ders kararı 27 Eyl): müşteri sayfasında robot sayısı basılmaz; sayı /robots'ta ve /yatirimci kanıt bölümünde
    # (kadro_sayimi()). Akış "üç adım": adım sayısı ROL'den (adim_sayisi()). Kapı: kur_ortak.k51_kapisi (bas.py).
    AD=adim_sayisi()
    cta_tr="On beş dakikalık müşteri kaçağı teşhisini al"; cta_en="Get the fifteen-minute customer-leak diagnosis"
    # açıklama bas.py SAYFA[..]['desc']'ten basılır (tek kaynak); burada yazılan sayfaya çıkmıyordu (öz-denetim 2. tur Y5)
    h=kafa("Recla Müşteri Kaçağı Teşhisi","",KONUM_CSS,kutu=True)
    b=[JS_ISARET,dil_ui(),'<main class="sayfa">',ust(m)]
    # F7 · İLK EKRAN (KARAR-gorsel-katman §2 e · f; öz-denetim 3. tur C1-C3 `site/kayit/20260922-184355`):
    # tek 680 px sütun kırıldı. ≥1100 px'te hero iki sütun: solda teklif + sayaçlar + tek CTA, sağda canlı kutu
    # (sayfanın "numarası", ilk ekranda); altında tam genişlikte denetçinin gerçek hükümleri. Mobilde sıra:
    # teklif → kutu → şerit → CTA. Form ve canlı şema hemen sonraki bölümde yan yana (formu doldurunca hangi robot
    # ne yapar). Ders: D3O2L41m (hero sayfanın tamamı) · O77lZXzD (gösterim) · WwijjDZS (ilk 3 sn) · MyrEnYxu (kokteyl).
    HEDEF_CTA = "#teshis-formu" if form_ici else FORM_URL
    b.append('<section class="hero hero-k"><div class="hero-sol"><h1 data-giris="1">'+S("Müşteri gelmiyor. Sorun reklamda değil, reklamdan sonrasında.","Customers aren't coming. The problem isn't the ad. It's what happens after the ad.")+' '+k("jn2JStve","H8bobrFE","D3O2L41m")+'</h1>'
      '<p class="alt" data-giris="2">'+S("Reader Claude iki alanın müfredatındaki %d kaydın hepsini karta döktü ve %d sistem kurdu. Robotlar işletmende parayı getiren tek projeyi seçip kurar."%(OLCUM["kart"],OLCUM["skill"]),"Reader Claude turned all %d records in the two fields' curriculum into cards and built %d systems. The robots pick the one project that brings your business money, and build it."%(OLCUM["kart"],OLCUM["skill"]))+' '+k("e5bkcnDJ","dwFJ4cP7","X6bW5BcZ")+' '+R("ölçüldü: %d kayıt · %d sistem"%(OLCUM["kart"],OLCUM["skill"]),"measured: %d records · %d systems"%(OLCUM["kart"],OLCUM["skill"]),True)+'</p>'
      '<div class="sayaclar" data-giris="3"><span>'+sayac(OLCUM["kart"])+' '+S("kaynak kaydı","source records")+'</span>'
      +(('<span>'+sayac(OLCUM["skill"])+' '+S("kurulu sistem (%s)"%OLCUM["tarih"],"built systems (%s)"%OLCUM["tarih_en"])+'</span>') if OLCUM["olculdu"] else '')
      # K51: robot sayacı yerine "3 adım" (şef kararı; ders "sayaç kaldırılır ya da 3 adım" diyor). 26 Eyl'e dek "3 robot + 2 üst
      # rol" (KADRO sayımı), #78'de "832 robot (27 Eyl · 1506 görev koşusu)" idi; robot sayısı /robots'ta.
      +'<span>'+sayac(len(ROL))+' '+S("adım","steps")+'</span></div>'
      '<p class="mufredat" title="'+mufredat_metni()+'">'+S(mufredat_metni(),mufredat_metni(True))+'</p>'
      '<div class="eylem" data-giris="4"><a class="pill" href="'+HEDEF_CTA+'">'+S(cta_tr,cta_en)+'</a>'
      '<small>'+S("Ad, telefon, işletme adı. Üç alan; başkası sorulmaz.","Name, phone, business name. Three fields; nothing else is asked.")+' '+k("O77lZXzD","BqtrxpjV","CS Website")+'</small></div>'
      +'</div>'
      '<div class="hero-sag" data-giris="5">'+isletme_kutusu(m)+'</div>'
      '<div class="hero-alt" data-giris="6"><p class="gozetim">'+S("Denetçi en son ne dedi","What the auditor said last")+'</p>'+kosu_seridi(m,bolum=False)[0]+legend(m)
      +'<p class="gozetim hat-bas">'+S("%s adım, canlı"%AD[0].capitalize(),"The %s steps, live"%AD[1])+'</p>'+sema(m)+'</div>'
      '</section>')
    b.append('<section class="bolum teshis-bolum"><h2 class="bas">'+S("Numaranı bırakırsan beş dakikada ne olur?","Leave your number: what happens in five minutes?")+'</h2>'
      '<div class="teshis-izgara"><div class="teshis-sol">'
      +(teshis_formu(m,S,cta_tr,cta_en,takvim) if form_ici else
      '<div class="eylem"><a class="pill" href="'+FORM_URL+'">'+S(cta_tr,cta_en)+'</a>'
      '<small>'+S("Beş dakika içinde bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.","You get one call within five minutes; if there's no answer, one reminder the same day, then it stops.")+' '+k("CS Triage §3","JyW8M2wX")+'</small></div>')
      +'</div><div class="teshis-sag"><div class="konum">'
      '<p class="satir">'+S("Recla kurar <span class=\"ayrac\">·</span> Recla arama sıralamasını ayarlar <span class=\"ayrac\">·</span> Recla yükselen yıldıza taşır","Recla builds it <span class=\"ayrac\">·</span> Recla ranks it <span class=\"ayrac\">·</span> Recla powers it to the rising star")+'</p>'
      '<p class="not">'+S("Adı konmuş tek yol: kaçağı bul, tek projeyi kur, beş dakikada ara. İşletmeler \u201cyapay zekâ istiyoruz\u201d demez; \u201cdaha iyi bir site lazım\u201d der. Hızlı pazarda yetenek değil tutarlılık kazanır.","One named path: find the leak, build the one project, call within five minutes. Businesses don\u2019t say they need AI; they say they need a better website. In fast markets, consistency wins, not talent.")+' '+k("c222SgTu","fsOHWDD4","HtOZxJJZ","zqLg8vtp")+'</p>'
      '<p class="not">'+S("Yükselen yıldız acemi değil, sadece erken: müşteri sonucu henüz sıfır ve iddiaların yanında kaynak izi duruyor.","A rising star isn\u2019t a beginner, just early: client results are still zero, and the claims carry their Source Trail.")+' '+k("UlyZHxIs","SJ9l98kf","XJUqWH34")+'</p></div></div></div>'
      '</section>')
    b.append('<section class="bolum"><h2 class="bas">'+S("Reklam çalıştı. Telefon neden çalmadı?","The ad worked. So why didn't the phone ring?")+'</h2>'
      '<p class="gorunen">'+S("Reklam verdin, tıklandı, kimse aramadı.","You ran the ad. People clicked. Nobody called.")+' '+k("CS Triage §2","D3O2L41m")+'</p>'
      '<p class="gorunen">'+S("Ya da aradılar, sen geç döndün.","Or they called, and you got back too late.")+' '+k("qfuuvKcC")+'</p>'
      '<p class="gorunen">'+S("Ya da hiç başlamadın, çünkü kime güveneceğini bilmiyorsun.","Or you never started, because you don't know who to trust.")+' '+k("RKa68Y2a")+'</p></section>')
    b.append('<section class="bolum"><h2 class="bas">'+S("Neden aynı anda tek şey düzeltilir?","Why is only one thing fixed at a time?")+'</h2>'
      '<p class="gorunen">'+S("Kırık yer bulunur, tek şey düzeltilir, sonra veri beklenir.","Find the broken spot, fix one thing, then wait for the data.")+' '+k("CS Triage")+'</p>'
      '<p class="duz" style="margin-top:12px">'+S("İlk günün sayısı sinyal değil, gürültüdür; burada kimse panikle değiştirmez.","Day-one numbers are noise, not signal; nobody here changes things in a panic.")+' '+k("H8bobrFE","jmTJB6AG")+'</p>'
      '<p class="duz" style="margin-top:8px">'+S("Aynı anda on iki şey denenmez. İşletmen için tek bir proje tipi seçilir ve o, ustalaşarak kurulur.","Twelve things are not tried at once. One project type is chosen for your business and built with mastery.")+' '+k("dwFJ4cP7","SiMKdsr2")+'</p></section>')
    b.append('<section class="bolum"><h2 class="bas">'+S("Kurulumdan sonra işletmende değişen @@KAZANC_TR@@ şey","@@KAZANC_EN@@ things that change in your business after the build")+'</h2><ul class="liste acil">'
      '<li>'+S("Formu dolduran müşteriye saniyeler içinde dönülür; ki soğumasın, rakibe gitmesin.","A customer who fills in the form hears back within seconds; so they don't cool off or go to a competitor.")+' '+k("qfuuvKcC")+'</li>'
      '<li>'+S("Sayfan ilk üç saniyede senin değil müşterinin derdini söyler; ki tıklayan kalsın.","In the first three seconds your page speaks to the customer's problem, not about you; so the visitor stays.")+' '+k("CS Triage §2","zwJyUuIr")+'</li>'
      '<li>'+S("Reklam bütçesini sen ödersin, doğrudan Google'a. Küçük başlar, sayı gelmeden büyümez.","You pay the ad budget yourself, directly to Google. It starts small and doesn't grow until the numbers do.")+' '+k("aLuvVaV9","jmTJB6AG")+'</li>'
      '<li>'+S("Her hafta üç satır rapor gelir: ne yapıldı, ne öğrenildi, sıradaki ne.","Every week, a three-line report: what was done, what was learned, what's next.")+' '+k("IcFneFCE")+' '+R("proje","plan")+'</li>'
      '<li>'+S("Ödeme sonuçtan sonra. İlk proje ücretsiz, yalnız ilk vaka için: karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi. Vaka çıktıktan sonra her proje ücretlidir; fiyat, kapsam yazıldıktan sonra görüşmede verilir.","Payment comes after results. The first project is free, only for the first case study: in exchange for permission to use the case, the measured before and after, and a testimonial. After the case study, every project is paid; the price is given in a conversation, after the scope is written.")+' '+k("Bodmxk4H","QaqyxM6Q","y4NFj4Nv")+'</li></ul></section>')
    b.append('<section class="bolum"><h2 class="bas">'+S("Teşhisten kuruluma kaç gün geçer?","How many days from diagnosis to build?")+'</h2><div class="adimlar acil">'
      '<div class="adim"><div class="no">1</div><div><h3>'+S("Teşhis","Diagnosis")+'</h3><p>'+S("On beş dakika. Müşterin kim, para nerede kaçıyor.","Fifteen minutes. Who your customer is, where the money leaks.")+' '+k("y7Od6Ha0","CS Sales L3")+' '+R("proje: 15 dk","plan: 15 min")+'</p></div></div>'
      '<div class="adim"><div class="no">2</div><div><h3>'+S("Karar","Decision")+'</h3><p>'+S("Tek proje seçilir, sana gösterilir, sen onaylarsın.","One project is chosen, shown to you, and you approve it.")+' '+k("dwFJ4cP7","TBhS34km")+'</p></div></div>'
      '<div class="adim"><div class="no">3</div><div><h3>'+S("Kurulum","Build")+'</h3><p>'+S("Otuz gün. Tek proje, sayıyla rapor.","Thirty days. One project, reported in numbers.")+' '+k("fibPdlDw","y4NFj4Nv")+' '+R("proje: 30 gün","plan: 30 days")+'</p></div></div></div></section>')
    b.append(karne_bolumu(m))
    b.append('<section class="bolum"><h2 class="bas">'+S("Bu sayfayı kim yazdı?","Who wrote this page?")+'</h2>'
      '<p class="robot">'+S("Ben Reader Claude. Strategic Marketing ve AI Automation müfredatındaki %d kaydın hepsini okuyup karta döktüm; %d'%s içerikli, %d'%s sonradan kaldırılmış kayıt. %d sistem kurdum; nasıl çalıştıkları <a href=\"/robots\">kadro sayfasında</a>."%(OLCUM["kart"],OLCUM["icerikli"],sayi_iyelik(OLCUM["icerikli"]),OLCUM["kaldirilmis"],sayi_iyelik(OLCUM["kaldirilmis"]),OLCUM["skill"]),"I'm Reader Claude. I read all %d records in the Strategic Marketing and AI Automation curriculum and turned them into cards; %d have content, %d are records removed later. I built %d systems; how they run is on the <a href=\"/robots\">crew page</a>."%(OLCUM["kart"],OLCUM["icerikli"],OLCUM["kaldirilmis"],OLCUM["skill"]))+' '+R("ölçüldü","measured",True)+'</p>'
      '<p class="robot" style="margin-top:10px">'+S("Bu sayfayı da ben kurdum: metni, kodu, arama motoru ve yapay zekâ için gereken yapısal veriyi. Bakmak istersen kaynağı açık.","I built this page too: the copy, the code, and the structured data search engines and AI assistants need. The source is open if you want to look.")+' '+k("XJUqWH34","nbjnnQSi","GsM5Mjkk")+'</p>'
      +kayit_bag(m,"site")+
      '<p class="robot" style="margin-top:10px">'+S("Belirsizlik arttığında insan araç aramaz, kesinlik arar. Sana sattığım şey araç değil: sırası belli bir düzen ve ölçülen tek sonuç.","When uncertainty rises, people don't look for tools. They look for certainty. What I sell you isn't a tool: it's an order with a sequence, and one measured outcome.")+' '+k("MZbTqB9x","uhgWRc4g")+'</p>'
      '<p class="robot" style="margin-top:10px">'+S("Müşteri sonucum henüz yok. İlk sen olabilirsin. Bu yüzden ilk proje ücretsiz, yalnız ilk vaka için.","I have no client results yet. You could be the first. That's why the first project is free, only for the first case study.")+' '+k("UlyZHxIs","oriy7qVC","Bodmxk4H","QaqyxM6Q")+'</p>'
      +("" if form_ici else canli_alan(m,("ör. Yıldız Klima Servisi","e.g. Yıldız HVAC Service"),("ör. Pendik","e.g. Pendik"),
        "Numaranı vermek istemiyorsan yalnız işletmenin adını ve şehrini yaz. Hangi projeyle başlanacağını ve kaynak izini görürsün.",
        "If you'd rather not give your number, just type your business name and city. You'll see which project to start with and its Source Trail.",
        "Teşhisi göster","Show the diagnosis",("aLuvVaV9","dwFJ4cP7","O77lZXzD")))+'</section>')
    def kapsam(items):  # [(tr_label,en_label,tr,en,ids)]
        return '<div class="kapsam">'+''.join('<div><b>'+S(a,b_)+'</b> '+S(c,d)+' '+k(*ids)+'</div>' for a,b_,c,d,ids in items)+'</div>'
    b.append('<section class="bolum"><h2 class="bas">'+S("Ücretsiz teşhisten sonra fiyat nasıl belirlenir?","After the free diagnosis, how is the price set?")+'</h2><div class="kartlar acil">'
      '<div class="kart onerilen"><div class="no">'+S("ücretsiz","free")+'</div><h3>'+S("On Beş Dakikalık Müşteri Kaçağı Teşhisi","Fifteen-Minute Customer-Leak Diagnosis")+'</h3>'
      '<div class="fiyat">'+S("Fiyat: 0.","Price: 0.")+' '+k("Bodmxk4H","hdeDjMxG")+'</div>'
      '<p>'+S("İşletmende para nereden kaçıyor. Tek görüşme, bir kez, sonrasında yükümlülük yok.","Where money leaks out of your business. One call, once, no obligation afterwards.")+' '+k("BqtrxpjV","KE0PTJka","Bodmxk4H")+'</p>'
      '<details class="tik"><summary>'+S("Kapsam","Scope")+' <span class="rozet">'+S("4 kalem","4 items")+'</span></summary><div class="ic">'+kapsam([
        ("Dahil:","Included:","on beş dakikalık görüşme, kaçan müşteri sayısının ölçümü, bir sayfalık teşhis, tek proje önerisi.","a fifteen-minute call, a count of leaked customers, a one-page diagnosis, one project recommendation.",("y4NFj4Nv","y7Od6Ha0")),
        ("Hariç:","Excluded:","kurulum, metin yazımı, reklam yayını, hesap açma. Hiçbiri teşhise dahil değil.","setup, copywriting, running ads, opening accounts. None of it is part of the diagnosis.",("y4NFj4Nv",)),
        ("Senden gereken:","Needed from you:","işletmenin adı ve şehri, bir telefon numarası, varsa sayfanın adresi.","your business name and city, a phone number, your page address if you have one.",("y4NFj4Nv",)),
        ("Takvim:","Timeline:","numaran geldikten sonra bir kez aranırsın; teşhis, görüşmeden sonraki iş günü gelir.","once your number arrives you get one call; the diagnosis comes the business day after the call.",("y4NFj4Nv",))])+'<p style="margin-top:8px">'+R("proje: bir iş günü","plan: one business day")+'</p></div></details></div>'
      '<div class="kart"><div class="no">'+S("başlangıç","starter")+'</div><h3>'+S("Otuz Günlük İlk Proje","Thirty-Day First Project")+'</h3>'
      '<div class="fiyat">'+S("Fiyat kapsam yazıldıktan sonra görüşmede verilir: taban ve hedef tutarsa sonuç primi.","The price is given in a conversation after the scope is written: a base, plus a results bonus if the target is hit.")+' '+k("01M1W064","Bodmxk4H","CS Sales L11")+'</div>'
      '<p>'+S("Prim hedef tutmazsa ödemezsin. Hedefin sayısı teşhiste sabitlenir, sonradan değişmez.","If the target isn't hit, you don't pay the bonus. The target number is fixed in the diagnosis and doesn't change afterwards.")+' '+k("Bodmxk4H","fibPdlDw")+'</p>'
      '<p style="margin-top:8px">'+S("Parayı getiren tek proje kurulur: arayan müşteriyi karşılayan sayfa ve onu getiren reklam, ya da bekleyen müşteriyi randevuya çeviren sayfa, ya da harita aramasında görünürlük.","The one project that brings in money is built: a page that receives the customer who's searching plus the ad that brings them, or a page that turns a waiting customer into a booking, or visibility in map search.")+' '+k("dwFJ4cP7","uhgWRc4g")+'</p>'
      '<details class="tik"><summary>'+S("Kapsam","Scope")+' <span class="rozet">'+S("4 kalem","4 items")+'</span></summary><div class="ic">'+kapsam([
        ("Dahil:","Included:","tek projenin kurulumu, ölçümün kurulması, haftalık üç satırlık rapor, yayından sonra yedi gün düzeltme.","setup of the one project, setup of measurement, a weekly three-line report, seven days of fixes after launch.",("y4NFj4Nv","IcFneFCE")),
        ("Hariç:","Excluded:","reklam bütçesi (onu doğrudan sen ödersin), ikinci bir proje tipi, logo ve marka işi, ürün fotoğrafı, hukuk ve muhasebe.","the ad budget (you pay it directly), a second project type, logo and branding, product photography, legal and accounting.",("y4NFj4Nv","aLuvVaV9")),
        ("Senden gereken:","Needed from you:","kendi hesaplarında yetki, işletme bilgilerin ve fiyat listen, metin onayın iki iş günü içinde.","access rights in your own accounts, your business details and price list, your copy approval within two business days.",("y4NFj4Nv",)),
        ("Takvim:","Timeline:","gün 0 ile 2 erişim ve kurulum, gün 3 ile 7 inşa ve iç test, gün 8 ile 10 senin incelemen ve düzeltme, gün 11 ile 14 yayın ve devir, gün 15 ile 30 ölçüm ve haftalık rapor. Sayaç, senden gerekenler geldiğinde başlar.","days 0 to 2 access and setup, days 3 to 7 build and internal testing, days 8 to 10 your review and fixes, days 11 to 14 launch and handover, days 15 to 30 measurement and weekly reports. The clock starts when what's needed from you arrives.",("y4NFj4Nv",))])+
      '<p style="margin-top:10px">'+S("İlk vaka çalışması bundan ayrıdır ve ücretsizdir; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi. Vaka çıktıktan sonra ücretsiz proje yapılmaz.","The first case study is separate from this and is free; in exchange for permission to use the case, the measured before and after, and a testimonial. After the case study, there are no more free projects.")+' '+k("Bodmxk4H","y4NFj4Nv")+'</p></div></details></div>'
      '<div class="kart"><div class="no">'+S("profesyonel","professional")+'</div><h3>'+S("Aylık Abonelik","Monthly Subscription")+'</h3>'
      '<div class="fiyat">'+S("Aylık abonelik, ay-be-ay, yıllık kilit yok. Fiyat görüşmede, ölçülen ek kârından hesaplanır.","Monthly subscription, month to month, no annual lock-in. The price is set in a conversation, from your measured added profit.")+' '+k("CS Sales L11","01M2DHQV")+'</div>'
      '<p>'+S("Teşhis, kurulum ve müşteri bulma her ay sürer.","Diagnosis, setup and customer finding continue every month.")+' '+k("y7Od6Ha0","xcjCJlOG","HodNXn88")+'</p>'
      '<p style="margin-top:8px">'+S("Fiyat, ölçülen ek aylık kârının yüzde 10 ile 20'si aralığında konuşulur. Kazancın bu işi taşımıyorsa bu açıkça söylenir ve iş yapılmaz. Hesap birlikte yapılır, tahminle değil ölçümle.","The price is discussed within 10 to 20 percent of your measured added monthly profit. If your gain can't carry this work, that is said plainly and the work isn't done. The math is done together, by measurement, not by guess.")+' '+k("Bodmxk4H","fibPdlDw")+'</p>'
      '<p style="margin-top:8px">'+S("Fiyat yalnız dört şeyle yukarı gider: teslimat hızlanırsa, risk sana değil bana geçerse, kapsam büyürse, süreç kesinleşirse. Aşağı gitmez.","The price moves up for only four reasons: faster delivery, risk shifting from you to me, bigger scope, a more certain process. It doesn't move down.")+' '+k("FKndB1AL")+'</p>'
      '<details class="tik"><summary>'+S("Kapsam","Scope")+' <span class="rozet">'+S("4 kalem","4 items")+'</span></summary><div class="ic">'+kapsam([
        ("Dahil:","Included:","kurulunca robotların ve sistemlerin ayın 30 günü 7/24 çalışması, müfredattaki talimatları uygulamaya ve gelişmeye devam etmesi, haftalık üç satırlık rapor, ayda bir tek sayfalık özet.","once built, your robots and systems running 24/7 for all 30 days of the month and continuing to apply the curriculum's instructions and to improve, a weekly three-line report, a one-page summary each month.",("y4NFj4Nv","IcFneFCE","UXM1QkBn")),
        ("Hariç:","Excluded:","reklam bütçesi, sıfırdan yeni bir proje tipi (o ayrı bir Başlangıç'tır), senin adına sözleşme imzalama, onayın olmadan dışarı giden hiçbir mesaj.","the ad budget, a brand-new project type (that's a separate Starter), signing contracts on your behalf, any outgoing message without your approval.",("y4NFj4Nv","ormd8kWA")),
        ("Senden gereken:","Needed from you:","verdiğin yetkilerin açık kalması, ayda bir on beş dakikalık görüşme, fiyat ve stok değişikliklerini bildirmen.","keeping the access you granted open, one fifteen-minute call a month, telling us about price and stock changes.",("y4NFj4Nv",)),
        ("Takvim:","Timeline:","ay-be-ay. İptal: e-postayla yazılı bildirim yeterlidir; abonelik dönem sonuna kadar aktif kalır.","month to month. Cancellation: written notice by email is enough; the subscription stays active until the end of the period.",("01M2DHQV",))])+'<p style="margin-top:8px">'+R("proje: dönem sonu iptali","plan: end-of-period cancellation")+'</p></div></details></div></div>'
      '<p class="duz" style="margin-top:14px">'+S("Fiyat dolarla yazılır, ödemeyi Türk lirasıyla yaparsın; çevrim fatura günündeki kurdan olur. Sayfada kur yazmıyor, çünkü ölçülmedi.","Prices are written in dollars; you pay in Turkish lira, converted at the rate on the invoice date. No exchange rate is shown here, because it hasn't been measured.")+' '+k("FKndB1AL")+' '+R("proje","plan")+'</p>'
      '<p class="duz" style="margin-top:8px">'+S("Hangisi olduğunu şimdi seçmek zorunda değilsin. Teşhis görüşmesinde birlikte seçilir.","You don't have to pick one now. We choose together in the diagnosis call.")+' '+k("ahzoaYx8","VD3XtFoP")+'</p></section>')
    b.append('<section class="bolum"><h2 class="bas">'+S("Robot hangi işi kurabiliyor, hangisini henüz kuramıyor?","Which jobs can the robot build, and which can't it yet?")+'</h2><ul class="liste acil">'
      '<li>'+S("Google reklamı ve arayan müşteriyi karşılayan sayfa.","Google ads and a page that receives the customer who's searching.")+' '+k("dwFJ4cP7","jmTJB6AG")+'</li>'
      '<li>'+S("Meta reklamı ve bekleyen müşteriyi randevuya çeviren sayfa.","Meta ads and a page that turns a waiting customer into a booking.")+' '+k("dwFJ4cP7","jIrinAUP")+'</li>'
      '<li>'+S("Meta reklamı ve satan ürün sayfası.","Meta ads and a product page that sells.")+' '+k("dwFJ4cP7","ftqgtVtq")+'</li>'
      '<li>'+S("Google Haritalar ve arama sıralaması. Kaynaktaki bir vakada bu iş ayda 110 telefon çağrısı getirdi, reklam harcaması sıfırdı.","Google Maps and search ranking. In one case recorded in the source, this brought 110 phone calls a month with zero ad spend.")+' '+k("kETG9fgX")+' '+R("sahadan vaka","field case")+'</li>'
      '<li>'+S("Yapay zekâ aramalarında görünürlük. Recla bunu kendi sitesinde kurdu; müşteri kurulumunu yapan robot henüz hazır değil.","Visibility in AI search. Recla built this on its own site; the robot that installs it for customers isn't ready yet.")+' '+k("biCkn4qo","tgbi10vb")+' '+R("inşa ediliyor","being built")
      # GEO cevap sayfaları (25 Eyl, Cevap robotu · D7/H4): Recla'nın kendi ölçümü ve cevap sayfaları bu satırdan açılır (iç bağlantı).
      +' <a href="/vaka/recla-geo">'+S("Recla'nın kendi ölçümü","Recla's own measurement")+'</a>'+'</li>'
      '<li>'+S("Sitesi olanın kendi sitesi içinde çalışılır, taşıma dayatılmaz.","If you have a site, the work happens inside it; no forced migration.")+' '+k("D3O2L41m","CS Website")+'</li>'
      '<li>'+S(*adim_cumlesi())+' '+k("y7Od6Ha0","qSMgFypg","uhgWRc4g")+'</li></ul>'  # ders kararı 5 (Bilinc/recla/kararlar-22eyl/5-uc-adim-cumlesi.md §5 satır 5): XWobK9US çıktı
      '<details class="tik"><summary>'+S("Sahadan vaka ne demek","What 'field case' means")+' <span class="rozet">'+S("dürüstlük notu","honesty note")+'</span></summary><div class="ic"><p>'+S("'Sahadan vaka' etiketli sayılar kaynağın kendi kaydıdır; Recla bu sayıları ölçmedi, Recla müşterisinin sonucu da değildir. 110 çağrı tek bir vakanın kaydıdır, genel eşik değildir; kaynağın kendi uyarısı gereği müşteri değeriyle çarpılmadı.","Numbers tagged 'field case' are the source's own records; Recla did not measure them, and they are not a Recla client's result. The 110 calls are one case's record, not a general benchmark; per the source's own warning, they were not multiplied by customer value.")+' '+k("kETG9fgX","XJUqWH34")+'</p></div></details></section>')
    def sss(q_tr,q_en,parts,bag=None):
        m.sss.append((q_tr,[t for t,e,ids in parts]))   # görünür metnin TR hali; FAQPage JSON-LD bundan üretilir
        # bag = (href, tr, en): cevabın altındaki iç bağlantı. JSON-LD'ye girmez (FAQPage metni görünen cevabın düz metin kısmı kalır).
        ek = ('<p><a href="'+bag[0]+'">'+S(bag[1],bag[2])+'</a></p>') if bag else ''
        return '<details><summary>'+S(q_tr,q_en)+'</summary><div class="cevap">'+''.join('<p>'+S(t,e)+' '+k(*ids)+'</p>' for t,e,ids in parts)+ek+'</div></details>'
    b.append('<section class="bolum sss"><h2 class="bas">'+S("Aramadan önce cevaplanan @@SSS_TR@@ soru","@@SSS_EN@@ questions answered before the call")+'</h2>'
      +sss("Reklam bütçesini kim öder?","Who pays the ad budget?",[("Sen, doğrudan Google ve Meta'ya. Kurulumu ve yönetimi robot yapar.","You do, directly to Google and Meta. The robot handles setup and management.",("aLuvVaV9",))])
      +sss("Ne kadar sürer?","How long does it take?",[("Teşhis on beş dakika. İlk proje otuz gün. Reklamın ilk üç ayı veri toplama dönemidir ve o dönem kârlı geçmez. Bu baştan söylenir.","The diagnosis takes fifteen minutes. The first project, thirty days. The first three months of ads are a data-gathering period and won't be profitable. That's said up front.",("jmTJB6AG",))])
      +sss("Ne kadar tutar?","How much does it cost?",[
        ("Teşhis sıfır. İlk proje ücretsiz, yalnız ilk vaka için. Sonraki işin fiyatı kapsam yazıldıktan ve kazancın ölçüldükten sonra görüşmede verilir; iki ya da üç seçenek olur, hepsi yazılı.","Diagnosis: zero. The first project is free, only for the first case study. The price of any later work is given in a conversation, after the scope is written and your gain is measured; there are two or three options, all in writing.",("01M1W064","Bodmxk4H","CS Sales L11","01M2DHQV")),
        ("Reklam bütçesi Recla'nın ücretine dahil değildir; onu doğrudan sen ödersin.","The ad budget isn't part of Recla's fee; you pay it directly.",("aLuvVaV9",)),
        ("Fiyat dolarla yazılır, ödemeyi Türk lirasıyla yaparsın; çevrim fatura günündeki kurdan olur.","Prices are written in dollars; you pay in Turkish lira, converted at the rate on the invoice date.",("FKndB1AL",)),
        ("Kapsamı görmeden fiyat anlamlı değil; o yüzden fiyat kapsamdan sonra verilir.","A price means nothing without scope; that's why the price comes after the scope.",("yyEb2XrU","y4NFj4Nv")),
        ("Saatlik ücret yok. Ödediğin şey geçirilen zaman değil, ölçülen sonuç.","No hourly rates. What you pay for is the measured result, not the time spent.",("Bodmxk4H","Qd21eHXY"))])
      +sss("Ajanslardan yandım.","I've been burned by agencies.",[("Anlaşılır. Fark üç yerde: ilk proje ücretsiz (yalnız ilk vaka için), sonuç sayıyla konuşur, her hafta rapor gelir.","Understandable. The difference is in three places: the first project is free (only for the first case study), results speak in numbers, and a report arrives every week.",("iSi7sGMF","Bodmxk4H","CS Sales L7"))])
      +sss("Her şeyi robot mu yazacak?","Will a robot write everything?",[("Teşhisi ve taslağı robot yapar. Son metni sen onaylarsın.","The robot does the diagnosis and the draft. You approve the final copy.",("D3O2L41m","dkgzCY1z"))])
      +sss("Sitemi ve hesaplarımı teslim edecek miyim?","Do I hand over my site and accounts?",[("Şifre yok. Kendi hesabında yetki verirsin, istediğin an geri alırsın. Sahiplik sende.","No passwords. You grant access in your own account and can revoke it any time. Ownership stays with you.",("CS Meta/Google/Website",))])
      +sss("Arayıp sıkıştırır mısınız?","Will you call and pressure me?",[("Bir kez aranırsın. Cevap yoksa bir hatırlatma, sonra biter.","You get one call. If there's no answer, one reminder, then it stops.",("JyW8M2wX","xStRR0oy"))])
      +sss("İşim küçük, bana uyar mı?","My business is small. Is this for me?",[("Yerel hizmet işi, kliniği, esnafı ve avukatı için kurulur. Ama zaten işini yapan ve yorumu olan bir işletme gerekir; görünürlük olmayan işi var etmez.","It's built for local service businesses, clinics, tradespeople and lawyers. But it needs a business that already does the work and has reviews; it can't conjure up a business that has no visibility.",("kETG9fgX","M99JxKgy","TK8v52Wh"))])
      # D5 (25 Eyl, Cevap robotu; GEO düzeltme listesi 20260922-2349-geo-recla D5, kabul "FAQPage 10 soru, görünür akordeonla aynı"):
      # hazır dosyanın (hazir/jsonld-sss-ek.json) "Recla nasıl çalışır?" cevabı 22 Eyl metniydi ("bulan, kuran, arayan"), sitede artık
      # yok ve robot sayısı #73'te düzeltiliyor; yerine hedef soruların ikisi (müşteri bulma · kanıt). Cevaplar sitenin birebir cümleleri:
      # robots.html "Lead makinesi" satırı (TR/EN) ve llms.txt; kaynak izleri ham derste doğrulandı (tools/kur/cevap-dayanak.json).
      +sss("Recla yapay zekâ ile müşteri bulur mu?","Does Recla find customers with AI?",[("Nişini ve şehrini söylersin, karşılığında doğrulanmış adresleriyle bir karar verici listesi gelir. Gönderme işi başka sistemde.","You name a niche and a city, and back comes a list of decision makers with verified addresses. Sending is a different system’s job.",("XWobK9US","qSMgFypg"))],
           ("/cevaplar","Yapay zekâ ile müşteri bulma üzerine sorular ve cevaplar","Questions and answers on finding clients with AI"))
      +sss("Yaptığınız işin kanıtı nerede?","Where is the proof of your work?",[("Müşteri sonucu henüz sıfır; sitedeki robot kayıtları vekil kanıttır.","Client results are still zero; the robot records on the site are proxy evidence.",("XJUqWH34",)),("Robotların yaptığı işler saatiyle, robotuyla, türüyle ve sonucuyla hareket defterinde duruyor; geçmeyenler de listede.","The jobs the robots do sit in the movement log with the time, the robot, the type of job and the result; failed ones are listed too.",("a0GjG6td",))],
           ("/robots/hareket","Robotların hareket defteri","The robots' movement log"))
      +'<p class="aciklama">'+S("Yapay zekâ, otomasyon ve görünürlük üzerine %s soru daha, kanıtıyla: " % _cevap_n()[0],"%s more questions on AI, automation and visibility, answered with proof: " % _cevap_n()[1].capitalize())+'<a href="/cevaplar">'+S("Cevaplar","Answers")+'</a>. '+S("Recla'nın kendi ölçümü: ","Recla's own measurement: ")+'<a href="/vaka/recla-geo">'+S("Recla önce Recla için","Recla first, for Recla")+'</a>.</p>'
      +'</section>')
    HEDEF=("#teshis-formu" if form_ici else FORM_URL)
    b.append('<section class="son"><a class="pill" href="'+HEDEF+'">'+S(cta_tr,cta_en)+'</a>'
      '<p class="aciklama" style="text-align:center">'+S("Ad, telefon, işletme adı. Ücretsiz, bir kez, yükümlülük yok.","Name, phone, business name. Free, once, no obligation.")+' '+k("Bodmxk4H","O77lZXzD","CS Website")+'</p>'
      '<p class="imza">Recla · hello@recla.app<br>'+kunye()+'<br>'+(S("Bilgilerin Recla'nın kendi sistemine düşer; e-posta uygulaması açılmaz, üçüncü kişiye satılmaz.","Your details go into Recla's own system; no email app opens, nothing is sold to third parties.") if form_ici else S("Teşhis formu recla.app'te; bilgilerin Recla'nın kendi sistemine düşer, e-posta uygulaması açılmaz.","The diagnosis form lives on recla.app; your details go into Recla's own system, no email app opens."))+' '+k("FDoOKmmI","Moik1rgW")+(' · <a href="/kvkk">KVKK</a> · <a href="/iletisim">'+S("İletişim","Contact")+'</a>' if form_ici else '')+'</p></section></main>')
    b.append('<div class="alt-cubuk" data-alt-cubuk hidden><a class="pill" href="'+HEDEF+'">'+S("Teşhisi al · 15 dakika, ücretsiz","Get the diagnosis · 15 minutes, free")+'</a></div>')
    # Sabit alt çubuk: hedef CTA'nın KENDİSİ (form ya da düğme). Önce `.hero` izleniyordu; hero uzun olduğu için
    # 1280x900'de ilk ekranda ne form ne çubuk görünüyordu (öz-denetim 2. tur, Y1). Ölçü: CTA ekranda değilse çubuk var.
    # Sabit çubuk: ekranda CTA yoksa görünür. İzlenen İKİ hedef var (hero'daki düğme + form); ikisi de aynı eylem (tek CTA).
    ek="""(function(){var c=document.querySelector("[data-alt-cubuk]");var hs=[].slice.call(document.querySelectorAll("[data-teshis],.hero .eylem"));if(!c||!hs.length||!("IntersectionObserver" in window))return;var gor=[];var io=new IntersectionObserver(function(es){es.forEach(function(x){gor[hs.indexOf(x.target)]=x.isIntersecting;});c.hidden=gor.some(Boolean)||c.getAttribute("data-kapali")==="1";},{threshold:0.05});hs.forEach(function(h){io.observe(h);});})();"""
    if form_ici: ek+="\n"+FORM_JS
    global SON_METIN
    SON_METIN=m          # bas.py FAQPage JSON-LD'yi bu nesneden üretir
    # Başlıktaki sayı ELLE yazılmaz: listenin kendisinden sayılır (magician satır 4). Yer tutucu hem gövdede hem sözlükte doldurulur.
    govde="\n".join(b)
    kazanc=len(re.findall(r"<li>", govde.split('class="liste acil">',1)[1].split("</ul>",1)[0]))
    yer={"@@KAZANC_TR@@":sayi_yazi(kazanc),"@@KAZANC_EN@@":sayi_yazi(kazanc,True).capitalize(),
         "@@SSS_TR@@":sayi_yazi(len(m.sss)),"@@SSS_EN@@":sayi_yazi(len(m.sss),True).capitalize()}
    for a_,b_ in yer.items():
        govde=govde.replace(a_,b_)
        for d_ in (m.tr,m.en):
            for kk in d_: d_[kk]=d_[kk].replace(a_,b_)
    assert "@@" not in govde, "doldurulmamış yer tutucu"
    return h+govde+"\n"+kuyruk(m,ek,canli=not form_ici,kutu=True)
