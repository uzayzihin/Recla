  var M=window.RC_KIMLIK, Q=window.RC_SOZ, A=window.RC_AKTARIM||{}, acik=null;
  /* balon ipucusu, iki dil: kullanıcı kararı 23 Eyl 09:2x (TR) ve EN yazımı (ipucu.py IPUCU_TR · IPUCU_EN) */
  var IPUCU={tr:"bir daha dokun: kaynak izi",en:"tap again: Source Trail"};
  function ipucu(){return (document.documentElement.lang||"tr").slice(0,2)==="en"?IPUCU.en:IPUCU.tr;}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function balon(el){var b=el.querySelector(".k-balon");if(!b){b=document.createElement("span");b.className="k-balon";b.setAttribute("role","tooltip");el.appendChild(b);}return b;}
  /* position:fixed: balon ekrana göre konumlanır, tablo ve harita kutusunun taşma kırpmasına girmez. Üstte yer yoksa alta açılır. */
  function yerlestir(el,b){var r=el.getBoundingClientRect(),vw=document.documentElement.clientWidth||window.innerWidth,vh=window.innerHeight;var w=Math.min(300,vw-24);b.style.width=w+"px";b.style.maxWidth=w+"px";
    b.style.left=Math.round(Math.min(Math.max(r.left,12),vw-12-w))+"px";var h=b.offsetHeight,ust=r.top-8-h,alt=r.bottom+8;
    var top=(ust>=8||alt+h>vh-8&&r.top>vh-r.bottom)?Math.max(8,ust):alt;b.style.top=Math.round(top)+"px";}
  function goster(el,sv){var id=el.getAttribute("data-id"),a=M[id];if(!a)return;var b=balon(el);var s=Q[id+"|"+el.getAttribute("data-z")];
    var ak=A[id+"|"+el.getAttribute("data-z")];
    b.innerHTML="<b>"+esc(a)+"</b>"+((sv>=2&&s)?"<i>“"+esc(s[0])+"”</i><em>"+esc(s[1])+"</em>"+(ak?"<small>"+esc(ak)+"</small>":""):(s?"<u>"+esc(ipucu())+"</u>":""));
    el.classList.add("acik");yerlestir(el,b);el.classList.toggle("soz",sv>=2);el.setAttribute("data-seviye",String(sv));}
  function kapat(el){if(!el)return;el.classList.remove("acik","soz");el.removeAttribute("data-seviye");el.removeAttribute("data-kilit");if(acik===el)acik=null;}
  function tek(el){var id=(el.textContent||"").trim();if(!M[id])return;
    el.setAttribute("data-id",id);el.setAttribute("tabindex","0");el.setAttribute("role","button");el.setAttribute("aria-label",M[id]);el.setAttribute("aria-haspopup","true");
    el.addEventListener("mouseenter",function(){if(!el.getAttribute("data-kilit"))goster(el,1);});
    el.addEventListener("mouseleave",function(){if(!el.getAttribute("data-kilit"))kapat(el);});
    el.addEventListener("click",function(e){e.stopPropagation();e.preventDefault();var kilit=el.getAttribute("data-kilit")==="1",sv=+el.getAttribute("data-seviye")||0;
      if(acik&&acik!==el)kapat(acik);
      if(!kilit){goster(el,1);el.setAttribute("data-kilit","1");acik=el;}else if(sv<2){goster(el,2);}else{kapat(el);}});
    el.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();el.click();}else if(e.key==="Escape"){kapat(el);}});}
  function bagla(kok){if(!kok||!kok.querySelectorAll)return;[].slice.call(kok.querySelectorAll("code.k:not([data-id])")).forEach(tek);}
  bagla(document);window.RC_IZ_BAGLA=bagla;
  document.addEventListener("click",function(){if(acik)kapat(acik);});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&acik)kapat(acik);});
  window.addEventListener("resize",function(){if(acik)yerlestir(acik,balon(acik));});
  window.addEventListener("scroll",function(){if(acik)yerlestir(acik,balon(acik));else{var h=document.querySelector("code.k.acik");if(h)yerlestir(h,balon(h));}},{capture:true,passive:true});
