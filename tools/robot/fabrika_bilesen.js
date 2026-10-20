// TEK PLAN · MONEY IN artifact kart bileşeni: 14 birim, artifact betiğinden birebir (elle düzenleme yok).
// Basıcı: Bilinc/orkestra/plan-anlik/20261019-ROBOTS-KART-ARTIFACT/bas.py --depo · sayfaya tools/robot/fabrika_kart.py gömer.
// KAMU FARKI: cizCekmece'den 'Para · MONEY IN' tablosu (§DN DN4) ve 'Kaynak izi' bloğu (§DN DN1) kalktı; artifact'te birebir duruyor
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
