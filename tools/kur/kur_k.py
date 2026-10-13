# Teşhis formu (ana sayfanın #son bölümü) · FORM_CSS + teshis_formu() + FORM_JS. Sayfa metni kur_landing.py'de (landing v6, 27 Eyl).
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
# Dönüş süresi sayısız (canlı doğruluk İ02, 29 Eyl): formdan ilk aramaya geçen süreyi tutan kayıt yok (aktif teşhis akışı 25 Eyl'den
# beri 0 koşu, arama insan işi: KARAR-kurulum-form b5). "Beş dakika" CS Triage §3 cheatsheet'inden geliyordu; XJUqWH34 :80 "Lying is never allowed."
def teshis_formu(m,S,cta_tr,cta_en,takvim=""):
    return ('<form class="form teshis" id="teshis-formu" data-teshis novalidate>'
      '<label for="t-ad">'+S("Adın","Your name")+'</label><input id="t-ad" name="ad" type="text" required autocomplete="name" maxlength="80" enterkeyhint="next">'
      '<label for="t-tel">'+S("Telefonun","Your phone")+'</label><input id="t-tel" name="telefon" type="tel" required autocomplete="tel" inputmode="tel" maxlength="24" placeholder="05xx xxx xx xx" enterkeyhint="next">'
      '<label for="t-is">'+S("İşletmenin adı","Your business name")+'</label><input id="t-is" name="isletme" type="text" required autocomplete="organization" maxlength="120" enterkeyhint="next">'
      # DKS §AY-ek AYe1 (13 Eki): web sitesi adresi ya da "Sitem yok" (metin DKS'nin birebir metni, aday; ad `web`/`website` bal küpünündür)
      '<label for="t-site">'+S("Web sitenizin adresi","Your website address")+'</label><input id="t-site" name="site_adresi" type="text" required autocomplete="url" inputmode="url" maxlength="200" pattern="(https?:\\/\\/)?([\\p{L}\\p{N}\\-]+\\.)+[\\p{L}\\-]{2,}(\\/\\S*)?" enterkeyhint="next">'
      '<label class="kutu"><input type="checkbox" name="sitem_yok" value="1"><span>'+S("Sitem yok","I don't have a website")+'</span></label>'
      '<label for="t-ep">'+S("E-posta (isteğe bağlı)","Email (optional)")+'</label><input id="t-ep" name="eposta" type="email" autocomplete="email" inputmode="email" maxlength="120" enterkeyhint="send">'
      '<div class="bal" aria-hidden="true"><label for="t-web">Web</label><input id="t-web" name="web" type="text" tabindex="-1" autocomplete="off"></div>'
      '<p class="aciklama kvkk">'+S("Ad, telefon ve işletme adın yalnız bu teşhis görüşmesi için işlenir; üçüncü kişiye satılmaz.","Your name, phone and business name are processed only for this diagnosis call; nothing is sold to third parties.")+' <a href="/kvkk">'+S("KVKK aydınlatma metni","Privacy notice (KVKK)")+'</a></p>'
      '<label class="kutu"><input type="checkbox" name="iys_eposta" value="1"><span>'+S("Teşhis dışında Recla'dan e-postayla haber almak istiyorum. İsteğe bağlı; her e-postada tek tıkla çıkış var.","I'd also like to hear from Recla by email. Optional; every email has a one-click unsubscribe.")+'</span></label>'
      '<button class="pill" type="submit" data-gonder>'+S(cta_tr,cta_en)+'</button>'
      '<div class="durum" data-durum role="status" aria-live="polite"></div>'
      '<small>'+S("Beş dakika içinde bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.","You get one call within five minutes; if there's no answer, one reminder the same day, then it stops.")+' '+k("JyW8M2wX")+'</small>'
      '</form>'
      '<div class="onay" data-onay hidden data-takvim="'+takvim+'"><p class="gorunen" data-onay-1></p><p data-onay-2></p><p data-onay-3></p><p class="aciklama" data-onay-4></p></div>')

FORM_JS = r"""(function(){
  var f=document.querySelector("[data-teshis]"); if(!f) return;
  var onay=document.querySelector("[data-onay]"), durum=f.querySelector("[data-durum]"), btn=f.querySelector("[data-gonder]"), altCubuk=document.querySelector("[data-alt-cubuk]");
  var T={
    tr:{gonder:"Gönderiliyor…", eksik:"Üç alan gerekli: ad, telefon, işletme adı.", tel:"Telefon numarası eksik görünüyor; en az on rakam gerekir.", eposta:"E-posta adresi bu haliyle geçersiz.", kutu:"E-postayla haber almak için e-posta adresi gerekir; adres yoksa kutu boş sayılır.",
        hata:'Gönderilemedi. Bir daha dene ya da ara: <a class="tel" href="tel:+905352072606">0535 207 26 06</a>',
        o1:"Alındı, <b>{ad}</b>. <b>{is}</b> için teşhis sırasına girdin.", o2:"<b>{tel}</b> numarasından aranacaksın.",
        o3a:'Şimdi konuşamıyorsan kendine saat seç: <a class="pill cerceve" href="{takvim}" target="_blank" rel="noopener">15 dakikalık teşhis saati seç</a>', o3b:"Şimdi konuşamıyorsan aramada söyle; saat birlikte seçilir.",
        o4:"Aramadan önce {is} adına açık kaynaklardan bakılır; görüşmede ne bulunduğu konuşulur."},
    en:{gonder:"Sending…", eksik:"Three fields are required: name, phone, business name.", tel:"The phone number looks incomplete; at least ten digits are needed.", eposta:"That email address doesn't look valid.", kutu:"To hear from Recla by email, an email address is needed; without one the box counts as unticked.",
        hata:'Couldn’t send. Try again or call: <a class="tel" href="tel:+905352072606">+90 535 207 26 06</a>',
        o1:"Received, <b>{ad}</b>. <b>{is}</b> is in the diagnosis queue.", o2:"You’ll get a call at <b>{tel}</b>.",
        o3a:'Can’t talk right now? Pick a time: <a class="pill cerceve" href="{takvim}" target="_blank" rel="noopener">Choose a 15-minute diagnosis slot</a>', o3b:"Can’t talk right now? Say so on the call; a time is picked together.",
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
    var yok=!!(f.sitem_yok&&f.sitem_yok.checked); if(f.site_adresi){ f.site_adresi.required=!yok; f.site_adresi.disabled=yok; if(!yok&&!f.site_adresi.reportValidity()) return; }
    var veri={ad:ad,telefon:tel,isletme:is,eposta:ep||null,iys_eposta:!!(kutu&&ep),site_adresi:(f.site_adresi&&!yok)?f.site_adresi.value.trim():"",sitem_yok:yok,dil:dil(),web:f.web.value,kaynak:location.href.split("#")[0]};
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
