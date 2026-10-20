(function(){
  var V=null, secili=null, Q="";
  var S={tur:"hepsi",recla:"hepsi",esleme:"hepsi",diger:"hepsi"};
  var CSS="#sahne-cekmece{\n  --zemin:#F9F9F7;--kart:#FFFFFF;--cip:#EDEDEC;--murekkep:#0B0B0B;--soluk:#5B564F;--cizgi:#E6E6E6;\n  --vurgu:#C85A3A;--vurgu-metin:#A03F24;--iyi:#1F7A3A;--kotu:#B3261E;--bekle:#8A5A00;--hat:#C9C6BF;\n  --f-baslik:\"Archivo\",\"Arial Narrow\",system-ui,sans-serif;--f-govde:\"IBM Plex Sans\",system-ui,-apple-system,sans-serif;--f-veri:\"IBM Plex Mono\",ui-monospace,Menlo,monospace;\n}\n@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) #sahne-cekmece{--zemin:#151515;--kart:#20201F;--cip:#262626;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;--vurgu:#E07A57;--vurgu-metin:#F0A188;--iyi:#6FC48A;--kotu:#F28B82;--bekle:#E8B45A;--hat:#4A4945;color-scheme:dark}}\n:root[data-theme=\"dark\"] #sahne-cekmece{--zemin:#151515;--kart:#20201F;--cip:#262626;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;--vurgu:#E07A57;--vurgu-metin:#F0A188;--iyi:#6FC48A;--kotu:#F28B82;--bekle:#E8B45A;--hat:#4A4945;color-scheme:dark}\n#sahne-cekmece *{box-sizing:border-box}\n#sahne-cekmece{background:var(--zemin);color:var(--murekkep);font-family:var(--f-govde);font-size:15px;line-height:1.5;padding-inline:16px;padding-block:24px 64px}\n#sahne-cekmece .sar{max-width:1200px;margin:0 auto;display:grid;gap:26px}\n#sahne-cekmece h1,#sahne-cekmece h2,#sahne-cekmece h3{font-family:var(--f-baslik);font-stretch:78%;text-wrap:balance;margin:0;letter-spacing:-.01em}\n#sahne-cekmece h1{font-size:clamp(30px,5vw,48px);font-weight:800;line-height:1.02}\n#sahne-cekmece h2{font-size:22px;font-weight:700}\n#sahne-cekmece h3{font-size:16.5px;font-weight:700;line-height:1.2}\n#sahne-cekmece p{margin:0}\n#sahne-cekmece a{color:var(--vurgu-metin)}\n#sahne-cekmece .etiket{font-family:var(--f-veri);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk)}\n#sahne-cekmece .alt{color:var(--soluk);max-width:75ch}\n#sahne-cekmece button:focus-visible,#sahne-cekmece input:focus-visible,#sahne-cekmece .istasyon:focus-visible,#sahne-cekmece a:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}\n#sahne-cekmece .govde{display:grid;grid-template-columns:minmax(0,1fr) 410px;gap:24px;align-items:start}\n@media (max-width:940px){#sahne-cekmece .govde{grid-template-columns:minmax(0,1fr)}}\n#sahne-cekmece .evre{display:grid;gap:8px;padding-block:16px 4px;scroll-margin-top:12px}\n#sahne-cekmece .evre-bas{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;border-bottom:2px solid var(--murekkep);padding-bottom:6px}\n#sahne-cekmece .evre-bas .no{font-family:var(--f-veri);font-size:12px;color:var(--vurgu-metin)}\n#sahne-cekmece .sira{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 12px;position:relative}\n#sahne-cekmece .sira::before{content:\"\";position:absolute;left:21px;top:0;bottom:0;width:2px;background:repeating-linear-gradient(var(--hat) 0 6px,transparent 6px 10px)}\n#sahne-cekmece .sira .num{position:relative;z-index:1;align-self:start;margin-top:14px;width:44px;height:26px;display:grid;place-items:center;font-family:var(--f-veri);font-size:12px;background:var(--zemin);border:1px solid var(--hat);border-radius:4px;font-variant-numeric:tabular-nums}\n#sahne-cekmece .istasyonlar{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;padding-block:6px}\n#sahne-cekmece .istasyon{text-align:left;font:inherit;color:inherit;background:var(--kart);border:1px solid var(--cizgi);border-radius:8px;padding:12px 14px;display:grid;gap:7px;cursor:pointer;min-width:0;scroll-margin-top:12px}\n#sahne-cekmece .istasyon:hover{border-color:var(--murekkep)}\n#sahne-cekmece .istasyon[aria-current=\"true\"]{border-color:var(--vurgu);box-shadow:0 0 0 1px var(--vurgu)}\n#sahne-cekmece .ust-satir{display:flex;gap:5px;flex-wrap:wrap;align-items:center}\n#sahne-cekmece .cip{font-family:var(--f-veri);font-size:11px;padding:2px 6px;border-radius:4px;background:var(--cip);color:var(--soluk);white-space:nowrap}\n#sahne-cekmece .cip.insan{background:var(--murekkep);color:var(--zemin)}\n#sahne-cekmece .cip.para{color:var(--vurgu-metin);background:transparent;border:1px solid var(--vurgu)}\n#sahne-cekmece .cip.var,#sahne-cekmece .cip.TAM{color:var(--iyi);background:transparent;border:1px solid var(--iyi)}\n#sahne-cekmece .cip.yarim,#sahne-cekmece .cip.KISMI{color:var(--bekle);background:transparent;border:1px solid var(--bekle)}\n#sahne-cekmece .cip.yok,#sahne-cekmece .cip.YOK{color:var(--kotu);background:transparent;border:1px solid var(--kotu)}\n#sahne-cekmece .cip.INSAN{color:var(--murekkep);background:transparent;border:1px solid var(--murekkep)}\n#sahne-cekmece .cip.sirasiz{color:var(--bekle);background:transparent;border:1px dashed var(--bekle)}\n#sahne-cekmece .istasyon .is{font-size:14px}\n#sahne-cekmece .istasyon .ak{font-family:var(--f-veri);font-size:11.5px;color:var(--soluk);display:grid;gap:2px}\n#sahne-cekmece .geri{font-family:var(--f-veri);font-size:11.5px;color:var(--vurgu-metin)}\n#sahne-cekmece .bitis{display:grid;gap:8px;padding:16px;border:2px solid var(--murekkep);border-radius:8px;background:var(--kart);margin-top:18px}\n#sahne-cekmece .bitis ul{margin:0;padding-left:18px;display:grid;gap:6px}\n#sahne-cekmece .kart-cekmece{position:sticky;top:calc(env(safe-area-inset-top,0px) + 12px);background:var(--kart);border:1px solid var(--cizgi);border-radius:8px;padding:16px;display:grid;gap:12px;max-height:calc(100vh - 24px);overflow:auto;min-width:0}\n@media (max-width:940px){#sahne-cekmece .kart-cekmece{position:static;max-height:none}}\n#sahne-cekmece .alan{display:grid;gap:4px;border-top:1px solid var(--cizgi);padding-top:9px}\n#sahne-cekmece .alan .etiket{font-size:10.5px}\n#sahne-cekmece .alan p,#sahne-cekmece .alan li{margin:0;font-size:14px;overflow-wrap:anywhere}\n#sahne-cekmece .alan ul{margin:0;padding-left:18px;display:grid;gap:3px}\n#sahne-cekmece .bos{color:var(--soluk);font-style:italic;font-size:13px}\n@media (prefers-reduced-motion:no-preference){#sahne-cekmece .istasyon{transition:border-color .15s}}\n#sahne-cekmece :where(p,li,ul,ol,dl,dt,dd,q,span,a,b,h2,h3,summary,details,div,section,aside,header,button){font-family:inherit;line-height:inherit;letter-spacing:inherit}#sahne-cekmece :where(ul){list-style:disc}#sahne-cekmece :where(li,summary){display:list-item}\n#sahne-cekmece{position:fixed;z-index:5;top:0;right:0;bottom:0;width:min(442px,100%);overflow:auto;overscroll-behavior:contain;padding-block:12px 24px;box-shadow:-12px 0 40px rgba(0,0,0,.5)}#sahne-cekmece[hidden]{display:none}@media (max-width:640px){#sahne-cekmece{top:auto;left:0;width:100%;max-height:88vh;border-radius:16px 16px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.5)}}#sahne-cekmece .kc-kapat{position:sticky;top:0;z-index:1;display:block;margin:0 0 8px auto;min-width:44px;min-height:44px;font:inherit;font-size:22px;line-height:1;border:1px solid var(--cizgi);border-radius:999px;background:var(--kart);color:var(--murekkep);cursor:pointer}";
  function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e}
  function dolu(x){return x!=null&&x!==""&&!(Array.isArray(x)&&!x.length)}
  function paraVar(r){return r.para&&Object.keys(r.para).some(function(k){return dolu(r.para[k])})}
  function sirasiz(r){return /söylemiyor/.test(r.sira_dayanak||"")}
  function reclaD(r){return ((r.recla||{}).durum||"ölçülmedi")}
  function esD(r){return r.esleme?r.esleme.tur:""}
  var RD={VAR:"var",YARIM:"yarim",YOK:"yok"};
  var ES_AD={TAM:"TAM",KISMI:"KISMİ",INSAN:"İNSAN",YOK:"YOK",BAGLI:"bağlı",BAGSIZ:"bağsız"};
  var RD={VAR:"var",YARIM:"yarim",YOK:"yok"};
  var ES_AD={TAM:"TAM",KISMI:"KISMİ",INSAN:"İNSAN",YOK:"YOK",BAGLI:"bağlı",BAGSIZ:"bağsız"};
  function eslesir(r){
    if(S.tur!=="hepsi"&&(r.tur||"belirsiz")!==S.tur)return false;
    if(S.recla!=="hepsi"&&reclaD(r)!==S.recla)return false;
    if(S.esleme!=="hepsi"&&esD(r)!==S.esleme)return false;
    if(S.diger==="insan"&&!r.insan)return false;
    if(S.diger==="para"&&!paraVar(r))return false;
    if(S.diger==="sirasiz"&&!sirasiz(r))return false;
    if(Q&&JSON.stringify(r).toLocaleLowerCase("tr").indexOf(Q)<0)return false;
    return true;
  }
  function istasyon(r){
    var b=el("button","istasyon");b.type="button";b.id="r-"+r.id;if(secili===r.id)b.setAttribute("aria-current","true");
    var u=el("div","ust-satir");
    u.appendChild(el("span","cip",r.id));u.appendChild(el("span","cip",r.tur||"belirsiz"));
    var rd=reclaD(r);u.appendChild(el("span","cip "+(RD[rd]||""),"Recla: "+rd+((r.recla&&r.recla.kurgu)?" · kurgu":"")));
    if(r.esleme)u.appendChild(el("span","cip "+r.esleme.tur,ES_AD[r.esleme.tur]||r.esleme.tur));
    if(r.insan)u.appendChild(el("span","cip insan","İNSAN"));
    if(paraVar(r))u.appendChild(el("span","cip para","₺"));
    (r.para_tur||[]).filter(function(p){return p!=="yok"}).slice(0,2).forEach(function(p){u.appendChild(el("span","cip para",p))});
    if(sirasiz(r))u.appendChild(el("span","cip sirasiz","sırasız"));
    b.appendChild(u);b.appendChild(el("h3",null,r.ad));b.appendChild(el("div","is",r.is));
    var ak=el("div","ak");if(dolu(r.alir))ak.appendChild(el("span",null,"alır  · "+r.alir));if(dolu(r.verir))ak.appendChild(el("span",null,"verir · "+r.verir));b.appendChild(ak);
    if(r.geri_donus&&dolu(r.geri_donus.hedef))b.appendChild(el("span","geri","↩ olmazsa "+r.geri_donus.hedef+(r.geri_donus.kosul?" · "+r.geri_donus.kosul:"")));
    b.addEventListener("click",function(){sec(r.id,true)});
    return b;
  }
  function sec(id,kaydir){
    secili=id;cizHat();cizCekmece();
    try{history.replaceState(null,"","#"+id)}catch(e){}
    if(kaydir&&window.innerWidth<=940)document.getElementById("cekmece").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function cizHat(){
    var h=document.getElementById("hat");h.textContent="";var n=0,g=0;
    V.evreler.forEach(function(ev,ei){
      var siralar=ev.siralar.map(function(s){return s.filter(function(id){return V.robot[id]&&eslesir(V.robot[id])})}).filter(function(s){return s.length});
      if(!siralar.length){n+=ev.siralar.length;return}
      var e=el("div","evre");e.id="evre-"+(ei+1);var bas=el("div","evre-bas");
      bas.appendChild(el("span","no","EVRE "+(ei+1)));bas.appendChild(el("h2",null,ev.ad));if(ev.not)bas.appendChild(el("span","etiket",ev.not));e.appendChild(bas);
      ev.siralar.forEach(function(s0){n++;var s=s0.filter(function(id){return V.robot[id]&&eslesir(V.robot[id])});if(!s.length)return;g+=s.length;
        var sr=el("div","sira");sr.appendChild(el("span","num",String(n).padStart(2,"0")));var ist=el("div","istasyonlar");s.forEach(function(id){ist.appendChild(istasyon(V.robot[id]))});sr.appendChild(ist);e.appendChild(sr)});
      h.appendChild(e);
    });
    var bt=el("div","bitis");bt.appendChild(el("h2",null,"Hattın bitişi"));var ul=el("ul");
    (V.bitisler||[]).forEach(function(x){var li=el("li");li.appendChild(el("b",null,x.ad+": "));li.appendChild(document.createTextNode(x.durum));ul.appendChild(li)});bt.appendChild(ul);h.appendChild(bt);
    if(!g)h.insertBefore(el("p","bos","Bu süzgeçle eşleşen robot yok."),h.firstChild);
  }
  function alan(c,et,d){var a=el("div","alan");a.appendChild(el("span","etiket",et));
    if(!dolu(d))a.appendChild(el("span","bos","uzman söylemiyor"));else if(Array.isArray(d)){var ul=el("ul");d.forEach(function(x){ul.appendChild(el("li",null,x))});a.appendChild(ul)}else a.appendChild(el("p",/^uzman s.{1,2}ylemiyor/.test(d)?"bos":null,d));c.appendChild(a)}
  function cizCekmece(){
    var c=document.getElementById("cekmece");c.textContent="";var r=secili&&V.robot[secili];
    if(!r){c.appendChild(el("span","etiket","Robot ayrıntısı"));c.appendChild(el("p","alt","Hattaki bir robota dokun. Adres çubuğundaki #kimlik bu robota doğrudan bağlantıdır."));return}
    c.appendChild(el("span","etiket",r.id+" · "+(r.tur||"belirsiz")+(r.insan?" · İNSAN anı":"")));
    c.appendChild(el("h2",null,r.ad));c.appendChild(el("p",null,r.is));
    var rc=r.recla||{};var a=el("div","alan");a.appendChild(el("span","etiket","Recla'da bugün"));
    var p=el("p");p.appendChild(el("span","cip "+(RD[rc.durum]||""),(rc.durum||"ölçülmedi")+(rc.kurgu?" · yalnız kurgu/örnek girdiyle koştu":"")));if(rc.kanit)p.appendChild(document.createTextNode(" "+rc.kanit));a.appendChild(p);
    if(rc.log){var lp=el("p");lp.appendChild(el("span","etiket","son koşu "));lp.appendChild(document.createTextNode((rc.log_tarih?rc.log_tarih+" · ":"")+rc.log));a.appendChild(lp)}else a.appendChild(el("span","bos","gerçek koşu kaydı yok"));
    c.appendChild(a);
    if(r.esleme){var e=el("div","alan");e.appendChild(el("span","etiket",V.meta.esleme_baslik));var ep=el("p");ep.appendChild(el("span","cip "+r.esleme.tur,ES_AD[r.esleme.tur]||r.esleme.tur));e.appendChild(ep);
      if(r.esleme.karsi&&r.esleme.karsi.length){var ul=el("ul");r.esleme.karsi.forEach(function(k){var li=el("li");var l=el("a",null,k.id+" · "+k.ad);l.href=V.meta.karsi_url+"#"+k.id;l.target="_blank";l.rel="noopener";li.appendChild(l);ul.appendChild(li)});e.appendChild(ul)}
      if(r.esleme.gerekce)e.appendChild(el("p","bos",r.esleme.gerekce));c.appendChild(e)}
    if(r.nisan!==undefined)alan(c,"Nişan · makineyi nereye çeviriyor",r.nisan);
    if(r.yetenek){var y=el("div","alan");y.appendChild(el("span","etiket","Altı yetenek · uzmanın sözü"));var ul=el("ul");[["uret","Üret"],["kullan","Kullan"],["optimize","Optimize et"],["organize","Organize et"],["sistemize","Sistemleştir"],["paralel","Paralel koştur"]].forEach(function(k){var li=el("li");li.appendChild(el("b",null,k[1]+": "));if(dolu(r.yetenek[k[0]]))li.appendChild(/^uzman s.{1,2}ylemiyor/.test(r.yetenek[k[0]])?el("span","bos",r.yetenek[k[0]]):document.createTextNode(r.yetenek[k[0]]));else li.appendChild(el("span","bos","uzman söylemiyor"));ul.appendChild(li)});y.appendChild(ul);c.appendChild(y)}
    if(r.para_tur)alan(c,"Getirdiği para",r.para_tur.filter(function(p){return p!=="yok"}));
    alan(c,"Hatta neden burada",r.sira_dayanak);
    alan(c,"Aldığı",r.alir);alan(c,"Verdiği",r.verir);alan(c,"Alt adımlar",r.alt_adimlar);
    alan(c,"Neyle başlar",r.tetik);alan(c,"Ne sıklıkla",r.siklik);alan(c,"Ne kadar sürer",r.sure);
    alan(c,"Olmazsa geri dön",r.geri_donus&&dolu(r.geri_donus.hedef)?(r.geri_donus.hedef+(r.geri_donus.kosul?" · "+r.geri_donus.kosul:"")):"");
    alan(c,"İşi bitti ölçütü",r.bitti_olcutu);alan(c,"Araçlar",r.araclar);alan(c,"Yapılmayacaklar",r.yapilmaz);
    if(r.insan)alan(c,"İnsanın yaptığı an",r.insan_ani);
    alan(c,"Şablon / senaryo",r.sablon);
    alan(c,"Log · ne kaydeder",r.log);
    if(dolu(r.ai_oneri))alan(c,"Yapay zekâ cevaplarında önerilme",r.ai_oneri);
    if(dolu(r.tur_neden))alan(c,"Tür neden "+(r.tur||""),r.tur_neden);
    if(dolu(r.not))alan(c,"Eski Kaynak İzi / not",r.not);
  }

  var _cizCekmece=cizCekmece;cizCekmece=function(){_cizCekmece();[].forEach.call(document.querySelectorAll('#cekmece a[href^="#"]'),function(a){var id=a.getAttribute('href').slice(1);if(V.robot[id]){a.removeAttribute('target');a.removeAttribute('rel');a.addEventListener('click',function(e){e.preventDefault();sec(id,true);var x=document.getElementById('r-'+id);if(x)x.scrollIntoView({block:'center'})})}else{var s=document.createElement('span');s.textContent=a.textContent;a.replaceWith(s)}})};
  var _cizCekmece2=cizCekmece;cizCekmece=function(){_cizCekmece2();var e=document.querySelector('#cekmece > .etiket'),r=secili&&V.robot[secili];if(e&&r&&r.tur&&!/[^a-z]/.test(r.tur)){var p=e.textContent.split(' · '+r.tur);if(p.length===2){e.textContent='';e.append(p[0]+' · ');var s=document.createElement('span');s.lang='en';s.textContent=r.tur;e.append(s);e.append(p[1])}}[].forEach.call(document.querySelectorAll('#cekmece .bos'),function(b){if(/^uzman s.{1,2}ylemiyor/.test(b.textContent)&&b.textContent.length<20)b.textContent='kaynakta yok'})};
  var _cizBos=cizCekmece;cizCekmece=function(){_cizBos();var c=document.getElementById("cekmece"),Y="kamuya yazılmaz";
    [].forEach.call(c.querySelectorAll(".alan"),function(a){var e=a.querySelector(".etiket"),d=[].slice.call(a.children).filter(function(x){return x!==e});
      var dolu=d.some(function(x){return !x.classList.contains("bos")&&x.textContent.split(Y).join("").replace(/[\s·]/g,"")!==""});if(!dolu)a.remove()});
    [].forEach.call(c.querySelectorAll(":scope > p"),function(x){if(x.textContent.trim()===Y||!x.textContent.trim())x.remove()});
    [].forEach.call(c.querySelectorAll(".alan"),function(a){var p=a.querySelector(".cip");if(p&&/^ölçülmedi/.test(p.textContent))a.remove()})};
  cizHat=function(){};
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
})();
