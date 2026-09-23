/* Görsel katman Faz 1 · hareket (KARAR-gorsel-katman a2 · a3 · b1 · e1 · e2 · e4).
   Üç kural: (1) temel durum görünür; gizleme yalnız html.js altında (bu dosya çalışmazsa sayfa tam görünür)
   (2) prefers-reduced-motion: reduce → hareket 0, son değerler anında
   (3) gözlemci 400 ms içinde ateşlenmezse görünür alandaki içerik yine açılır; kaydırmada ikinci emniyet (01M0TQER954B12GZPNR0K228JT). */
(function(){
  var R=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var IO="IntersectionObserver" in window;
  function gorunurde(el){ var r=el.getBoundingClientRect(); return r.top<window.innerHeight&&r.bottom>0; }
  function kur(secici, ac, esik){
    var liste=[].slice.call(document.querySelectorAll(secici));
    if(!liste.length) return;
    if(!IO||R){ liste.forEach(ac); return; }
    var io=new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ ac(x.target); io.unobserve(x.target); } }); },{threshold:esik,rootMargin:"0px 0px -6% 0px"});
    liste.forEach(function(el){ io.observe(el); });
    setTimeout(function(){ liste.forEach(function(el){ if(!el.getAttribute("data-acildi")&&gorunurde(el)) ac(el); }); },400);
    var bekle=false;
    window.addEventListener("scroll",function(){ if(bekle) return; bekle=true; requestAnimationFrame(function(){ bekle=false; liste.forEach(function(el){ if(!el.getAttribute("data-acildi")&&gorunurde(el)) ac(el); }); }); },{passive:true});
  }
  /* e1/e4 · bölüm ödülü: kaydırınca beliren blok */
  kur(".acil",function(el){ el.setAttribute("data-acildi","1"); el.classList.add("goruldu"); },0.05);
  /* e3 · her bölümün SON kaynak izi çipi ilk görünüşünde bir kez nabız atar (fsOHWDD4 kapatılmamış boşluk). Hareket CSS'te
     yalnız prefers-reduced-motion: no-preference altında; burada yalnız sınıf eklenir, 1,4 sn sonra kaldırılır. */
  [].slice.call(document.querySelectorAll("section")).forEach(function(s){ var c=s.querySelectorAll("code.k"); if(c.length) c[c.length-1].setAttribute("data-nabiz","1"); });
  kur("[data-nabiz]",function(el){ el.setAttribute("data-acildi","1"); if(R) return; el.classList.add("nabiz"); setTimeout(function(){ el.classList.remove("nabiz"); },1400); },1);
  /* a2 · canlı şema: görünür alana girince çizgiler 90 ms arayla çizilir */
  kur(".sema",function(el){ el.setAttribute("data-acildi","1"); el.classList.add("cizildi"); },0.2);
  /* a3 · sayaç: bitiş değeri HTML'de basılı (olcum()); görünür alana girince 0'dan sayar. Genişlik sabitlenir → CLS 0 */
  kur("[data-sayac]",function(b){
    b.setAttribute("data-acildi","1");
    if(R||!("requestAnimationFrame" in window)) return;
    var hedef=parseInt(String(b.textContent).replace(/\D/g,""),10);
    /* Küçük sayı sayılmaz: "0 robot" ya da "1 kurulu sistem" ara değeri, hemen üstündeki yeşil
       "ölçüldü" rozetinin altında YANLIŞ bilgi olur (XJUqWH34). Eşik 50: 511 ve 175 sayılır,
       13 · 3 · 0 doğrudan basılı kalır. (Ölçüldü: öz-denetim 3. tur, D4.) */
    if(!(hedef>=50)) return;
    /* CLS 0 şartı: kutu ÖLÇÜSÜ değişmemeli. Blok öğede metin değişimi kutuyu değiştirmez, dokunma.
       Satır içi öğede genişlik metinle değişir → yalnız orada genişlik rezerve edilir.
       (Ölçüldü: display'i koşulsuz inline-block yapmak /robots sayaçlarında CLS 0,062 üretti.) */
    var d=getComputedStyle(b).display;
    if(d==="inline"||d==="inline-block"){
      var w=b.getBoundingClientRect().width;
      b.style.display="inline-block"; b.style.minWidth=Math.ceil(w)+"px"; b.style.textAlign="right";
    }
    var t0=null, sure=900;
    function adim(t){ if(t0===null) t0=t; var k=Math.min(1,(t-t0)/sure); var e=1-Math.pow(1-k,3);
      b.textContent=String(Math.round(hedef*e)); if(k<1) requestAnimationFrame(adim); else b.textContent=String(hedef); }
    b.textContent="0"; requestAnimationFrame(adim);
  },0.5);
})();
