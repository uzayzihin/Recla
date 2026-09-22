/* "İşletmeni yaz" alanı - iki dilli. Kaynak: aLuvVaV9 · 01KZ7WTX · dwFJ4cP7 · zwJyUuIr · SiMKdsr2 · X6bW5BcZ · BqtrxpjV · VD3XtFoP */
(function(){
  var ORN={tr:[
    {isletme:"Işık Diş Kliniği", sehir:"Ümraniye", seviye:"Problem aware", asama:"4. aşama: herkes 'ağrısız tedavi' diyor", esik:{guven:38,arzu:52,inanc:41}, cita:64, proje:"Google reklamı → randevu sayfası", neden:"Diş ağrısı aranarak bulunur; arama niyeti yüksek.", butce:"Küçük başlar; ders örneğinde günde 10–20 dolar bandı. Sayı gelmeden büyümez.", teklif:"Ümraniye'deki diş kliniklerine, reklam bütçesini büyütmeden, aranan hasta kazandırıyoruz. Bunu tek bir randevu sayfası ve arama reklamıyla yapıyoruz. İşe yarıyor, çünkü hasta zaten arıyor. Sonraki adım: on beş dakikalık teşhis.", paket:"On Beş Dakikalık Randevu Kaçağı Teşhisi", kaynak:["dwFJ4cP7","jmTJB6AG","aLuvVaV9","BqtrxpjV"]},
    {isletme:"Yıldız Klima Servisi", sehir:"Pendik", seviye:"Problem aware", asama:"3. aşama: mekanizma (aynı gün servis)", esik:{guven:38,arzu:60,inanc:38}, cita:52, proje:"Google Haritalar profili + arama reklamı", neden:"Acil arıza Haritalar'da ilk üçten aranır; yorum sayısı düşükse önce profil.", butce:"Profil sıfır bütçe; reklam küçük başlar (ders örneği günde 10–20 dolar).", teklif:"Pendik'teki klima servislerine, yaz sezonunda kaçan acil aramaları kazandırıyoruz. Bunu Haritalar profili ve tek bir arama reklamıyla yapıyoruz. İşe yarıyor, çünkü arıza anında ilk üç aranır. Sonraki adım: on beş dakikalık teşhis.", paket:"On Beş Dakikalık Haritalar Görünürlük Teşhisi", kaynak:["kETG9fgX","n69uvLa0","dwFJ4cP7","X6bW5BcZ"]},
    {isletme:"Meriç Hukuk Bürosu", sehir:"Kadıköy", seviye:"Solution aware", asama:"5. aşama: niş + deneyim", esik:{guven:38,arzu:45,inanc:44}, cita:76, proje:"Tek alan sayfası (ör. iş hukuku) + arama reklamı", neden:"Hukuk aramaları alan adıyla yapılır; genel büro sayfası dönüştürmez.", butce:"Küçük başlar (ders örneği günde 10–20 dolar), tek alan.", teklif:"Kadıköy'deki hukuk bürolarına, tek bir uzmanlık alanında, aranan dosya kazandırıyoruz. Bunu o alana özel bir sayfa ve arama reklamıyla yapıyoruz. İşe yarıyor, çünkü arayan kişi alanı yazar, büroyu değil. Sonraki adım: on beş dakikalık teşhis.", paket:"On Beş Dakikalık Dosya Kaynağı Teşhisi", kaynak:["iycsZcQC","c222SgTu","dwFJ4cP7","X6bW5BcZ"]}
  ], en:[
    {isletme:"Işık Dental Clinic", sehir:"Ümraniye", seviye:"Problem aware", asama:"Stage 4: everyone says 'painless treatment'", esik:{guven:38,arzu:52,inanc:41}, cita:64, proje:"Google ads → booking page", neden:"Toothache is found by searching; search intent is high.", butce:"Starts small; the lesson example is a $10–20/day band. It doesn't grow until the numbers do.", teklif:"We bring dental clinics in Ümraniye patients who are already searching, without growing the ad budget. We do it with one booking page and one search ad. It works because the patient is already searching. Next step: a fifteen-minute diagnosis.", paket:"Fifteen-Minute Missed-Booking Diagnosis", kaynak:["dwFJ4cP7","jmTJB6AG","aLuvVaV9","BqtrxpjV"]},
    {isletme:"Yıldız HVAC Service", sehir:"Pendik", seviye:"Problem aware", asama:"Stage 3: mechanism (same-day service)", esik:{guven:38,arzu:60,inanc:38}, cita:52, proje:"Google Maps profile + search ad", neden:"Emergency breakdowns are called from the top three on Maps; if reviews are few, the profile comes first.", butce:"The profile costs nothing; the ad starts small (lesson example $10–20/day).", teklif:"We bring HVAC services in Pendik the emergency calls that slip away in summer. We do it with a Maps profile and one search ad. It works because at the moment of breakdown, the top three get the call. Next step: a fifteen-minute diagnosis.", paket:"Fifteen-Minute Maps Visibility Diagnosis", kaynak:["kETG9fgX","n69uvLa0","dwFJ4cP7","X6bW5BcZ"]},
    {isletme:"Meriç Law Office", sehir:"Kadıköy", seviye:"Solution aware", asama:"Stage 5: niche + experience", esik:{guven:38,arzu:45,inanc:44}, cita:76, proje:"Single practice-area page (e.g. employment law) + search ad", neden:"Legal searches are made by practice area; a generic firm page doesn't convert.", butce:"Starts small (lesson example $10–20/day), one practice area.", teklif:"We bring law offices in Kadıköy searched-for cases in one practice area. We do it with a page dedicated to that area and one search ad. It works because the searcher types the area, not the firm. Next step: a fifteen-minute diagnosis.", paket:"Fifteen-Minute Case-Source Diagnosis", kaynak:["iycsZcQC","c222SgTu","dwFJ4cP7","X6bW5BcZ"]}
  ]};
  var L={tr:{okuyor:"Reader Claude okuyor…",kapali:"Bu görünümde canlı teşhis kapalı; örnek gösteriliyor.",yogun:"Şu an yoğun; biraz sonra tekrar dene.",izin:"İzin verilmedi; örnek gösteriliyor.",hata:"Canlı teşhis şu an çalışmadı; örnek gösteriliyor.",ornek:"örnek · kurgusal işletme",canli:"canlı teşhis",nerede:"Müşterin nerede",gosterge:"Üç gösterge",guven:"Güven",arzu:"Arzu",inanc:"İnanç",proje:"İlk proje",butce:"Bütçe",onbes:"On beş saniye",paket:"Ücretsiz paket",kaynak:"Hangi dersten",sehirYok:"şehir belirtilmedi",dil:"Türkçe"},
         en:{okuyor:"Reader Claude is reading…",kapali:"Live diagnosis is off in this view; showing an example.",yogun:"Busy right now; try again shortly.",izin:"Permission not granted; showing an example.",hata:"Live diagnosis didn't run; showing an example.",ornek:"example · fictional business",canli:"live diagnosis",nerede:"Where your customer is",gosterge:"Three gauges",guven:"Trust",arzu:"Desire",inanc:"Belief",proje:"First project",butce:"Budget",onbes:"Fifteen seconds",paket:"Free package",kaynak:"Which lesson",sehirYok:"city not given",dil:"English"}};
  var KURAL=[
    "You are Reader Claude: a diagnosis worker who has read @@KART@@ lesson cards on strategic marketing and AI automation. Short sentences, no tool or platform names, no hype, no guarantees, no invented numbers.",
    "Task: produce a fifteen-second diagnosis for the given business + city. Do not invent real data you cannot know; infer from the business type and city, and say it is an inference.",
    "Rules (with lesson IDs): (1) Customer awareness has 4 levels: unaware / problem aware / solution aware / product aware (zwJyUuIr). (2) Market sophistication has stages 1-5: direct claim / bigger claim / mechanism / 'my version' / niche-identity-experience (SiMKdsr2). (3) Only three money-in projects: Google search ad → converting page (urgent, searched service), Meta ad → converting page (passive service), Meta ad → product page (e-commerce); if reviews are few, Google Maps profile first (dwFJ4cP7, kETG9fgX). (4) Budget: Google $10-20/day, Meta $5-10/day; it doesn't grow until numbers arrive (aLuvVaV9, SLN0hHMw). (5) Three gauges trust/desire/belief start at 38; the bar is 40 for a free discovery, 52 for a small paid project, 64 for a solid project, 76 for monthly (01KZ7WTX). (6) Fifteen-second offer template: 'We bring [who] [outcome]. We do it with [mechanism]. It works because [difference]. Next step: a fifteen-minute diagnosis.' (X6bW5BcZ). (7) Package name = duration + topic + format, never a discount (BqtrxpjV).",
    "Return ONLY this JSON, nothing else, with all text values written in {DIL}: {\"seviye\":string,\"asama\":string,\"esik\":{\"guven\":number,\"arzu\":number,\"inanc\":number},\"cita\":number,\"proje\":string,\"neden\":string,\"butce\":string,\"teklif\":string,\"paket\":string,\"kaynak\":[string]}"
  ].join("\n");
  function dil(){ return (document.documentElement.lang||"tr").slice(0,2)==="en"?"en":"tr"; }
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function bar(ad,d,c){ d=Math.max(0,Math.min(100,+d||38)); c=Math.max(0,Math.min(100,+c||64)); return '<div class="rc-esik"><span class="rc-esik-ad">'+ad+'</span><span class="rc-esik-ray"><i style="width:'+d+'%"></i><b style="left:'+c+'%"></b></span><span class="rc-esik-sayi">'+d+' → '+c+'</span></div>'; }
  function kart(r,etiket){ var l=L[dil()]; var k=(r.kaynak||[]).map(function(x){return '<code>'+esc(x)+'</code>';}).join(" ");
    return '<div class="rc-sonuc"><div class="rc-sonuc-ust"><b>'+esc(r.isletme)+'</b> · '+esc(r.sehir)+' <span class="rc-etiket">'+etiket+'</span></div>'+
    '<div class="rc-satir"><span>'+l.nerede+'</span><p>'+esc(r.seviye)+' · '+esc(r.asama)+'</p></div>'+
    '<div class="rc-satir"><span>'+l.gosterge+'</span><div>'+bar(l.guven,r.esik&&r.esik.guven,r.cita)+bar(l.arzu,r.esik&&r.esik.arzu,r.cita)+bar(l.inanc,r.esik&&r.esik.inanc,r.cita)+'</div></div>'+
    '<div class="rc-satir"><span>'+l.proje+'</span><p><b>'+esc(r.proje)+'</b><br>'+esc(r.neden)+'</p></div>'+
    '<div class="rc-satir"><span>'+l.butce+'</span><p>'+esc(r.butce)+'</p></div>'+
    '<div class="rc-satir"><span>'+l.onbes+'</span><p class="rc-teklif">'+esc(r.teklif)+'</p></div>'+
    '<div class="rc-satir"><span>'+l.paket+'</span><p>'+esc(r.paket)+'</p></div>'+
    '<div class="rc-satir rc-kaynak"><span>'+l.kaynak+'</span><p>'+k+'</p></div></div>'; }
  var kutular=[];
  function kur(kok){
    var giris=kok.querySelector("[data-isletme]"), sehir=kok.querySelector("[data-sehir]"), buton=kok.querySelector("[data-calistir]"), cikti=kok.querySelector("[data-cikti]"), durum=kok.querySelector("[data-durum]");
    var idx=0, son=null;
    function ornek(){ var l=L[dil()]; cikti.innerHTML=kart(ORN[dil()][idx],l.ornek); idx=(idx+1)%3; son=null; }
    ornek();
    kutular.push({yenile:function(){ if(son){ cikti.innerHTML=kart(son,L[dil()].canli); } else { idx=(idx+2)%3; ornek(); } durum.textContent=""; }});
    var sp=(window.claude&&window.claude.use)?window.claude.use("sample"):Promise.resolve(null);
    buton.addEventListener("click",function(){
      var l=L[dil()], ad=(giris.value||"").trim(), s=(sehir.value||"").trim();
      if(!ad){ giris.focus(); return; }
      durum.textContent=l.okuyor; buton.disabled=true;
      sp.then(function(sample){
        if(!sample){ durum.textContent=l.kapali; ornek(); buton.disabled=false; return; }
        var istem=KURAL.replace("{DIL}",l.dil)+"\nBusiness: "+ad+"\nCity: "+(s||l.sehirYok);
        return sample.json(istem,{modelTier:"default"}).then(function(r){ r.isletme=ad; r.sehir=s||l.sehirYok; son=r; cikti.innerHTML=kart(r,l.canli); durum.textContent=""; })
        .catch(function(e){ var k=e&&e.code; durum.textContent= k==="rate_limited"?l.yogun : k==="not_granted"?l.izin : l.hata; ornek(); })
        .then(function(){ buton.disabled=false; });
      });
    });
  }
  document.querySelectorAll("[data-isletmeni-yaz]").forEach(kur);
  window.RC_CANLI_YENILE=function(){ kutular.forEach(function(k){k.yenile();}); };
})();
