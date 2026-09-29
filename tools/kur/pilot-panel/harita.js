  var W=150,H=52,svg=document.getElementById("haritaSvg"),NS="http://www.w3.org/2000/svg";
  function el(t,a){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);return e;}
  function kirp(c,p){var dx=p[0]-c[0],dy=p[1]-c[1];if(!dx&&!dy)return c;var t=Math.min(dx?(W/2+5)/Math.abs(dx):1e9,dy?(H/2+5)/Math.abs(dy):1e9);return [c[0]+dx*t,c[1]+dy*t];}
  var defs=el("defs",{});
  var m=el("marker",{id:"ok",viewBox:"0 0 10 10",refX:"9",refY:"5",markerWidth:"7",markerHeight:"7",orient:"auto-start-reverse"});
  m.appendChild(el("path",{d:"M0,0 L10,5 L0,10 z","class":"ok-ucu"}));defs.appendChild(m);svg.appendChild(defs);
  var gK=el("g",{}),gN=el("g",{}),gL=el("g",{});svg.appendChild(gK);svg.appendChild(gN);svg.appendChild(gL);
  var bilgi=document.getElementById("bilgi");
  function bagla(){if(window.RC_IZ_BAGLA)window.RC_IZ_BAGLA(bilgi);}
  function goster(e){
    bilgi.innerHTML="<h3>"+e.k+" · "+e.ad+"</h3><dl>"+(e.tur?"<dt>Kaynak türü</dt><dd>"+e.tur+"</dd>":"")+"<dt>Taşınan</dt><dd>"+e.veri+"</dd><dt>Kanıt</dt><dd><code class='yol'>"+e.kanit+"</code></dd><dt>Saat</dt><dd>"+e.saat+"</dd><dt>Koşunun dersi</dt><dd>"+DS[e.d]+"</dd>"+(e.not?"<dt>Not</dt><dd>"+e.not+"</dd>":"")+"</dl>";
    bagla();
  }
  function dGoster(id){var n=N[id];bilgi.innerHTML="<h3>"+n.ad+"</h3><dl><dt>Rol</dt><dd>"+n.rol+"</dd><dt>Kayıt</dt><dd>"+n.kayit+"</dd><dt>Koşunun dersi</dt><dd>"+DS[n.d]+(n.d2?"<br>"+DS[n.d2]:"")+"</dd><dt>Bağlantı</dt><dd>"+(E.filter(function(e){return e.a===id||e.b===id;}).map(function(e){return e.k;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(" · ")||"yok")+"</dd></dl>";bagla();}
  var gruplar=[];
  function sec(fn){gruplar.forEach(function(g){var s=fn(g.e);g.g.classList.toggle("sec",s);g.g.classList.toggle("soluk",!s);g.l.classList.toggle("sec",s);g.l.classList.toggle("soluk",!s);});}
  function temizle(){gruplar.forEach(function(g){g.g.classList.remove("sec","soluk");g.l.classList.remove("sec","soluk");});[].forEach.call(gN.childNodes,function(n){n.classList.remove("sec","soluk");});}
  E.forEach(function(e,i){
    var A=N[e.a],B=N[e.b],d,lx,ly;
    if(e.loop==="sol"){var x=A.x-W/2,y=A.y;d="M"+x+","+(y-14)+" C"+(x-44)+","+(y-40)+" "+(x-44)+","+(y+40)+" "+(x-3)+","+(y+14);lx=Math.max(x-34,Math.max(28,e.k.length*7+10)/2+2);ly=y;}
    else if(e.loop==="sag"){var x2=A.x+W/2,y2=A.y;d="M"+x2+","+(y2-14)+" C"+(x2+44)+","+(y2-40)+" "+(x2+44)+","+(y2+40)+" "+(x2+3)+","+(y2+14);lx=x2+34;ly=y2;}
    else{var ca=[A.x,A.y],cb=[B.x,B.y],ctl=e.c||[(A.x+B.x)/2,(A.y+B.y)/2];
      var s=kirp(ca,ctl),t=kirp(cb,ctl);
      d="M"+s[0].toFixed(1)+","+s[1].toFixed(1)+" Q"+ctl[0]+","+ctl[1]+" "+t[0].toFixed(1)+","+t[1].toFixed(1);
      lx=.25*s[0]+.5*ctl[0]+.25*t[0];ly=.25*s[1]+.5*ctl[1]+.25*t[1];}
    var g=el("g",{"class":"kenar"+(e.eksik?" eksik":""),tabindex:"0",role:"button","aria-label":e.k+": "+e.ad+(e.eksik?" (kesik çizgi: bir ucun kendi kaydı yok)":"")});
    var p=el("path",{d:d,"marker-end":"url(#ok)"});if(e.iki)p.setAttribute("marker-start","url(#ok)");
    var tt=el("title",{});tt.textContent=e.k+" · "+e.ad+" · "+e.saat;g.appendChild(tt);g.appendChild(p);gK.appendChild(g);
    var l=el("g",{"class":"kenar et-g","aria-hidden":"true"});var et=el("g",{"class":"et"});
    var w=Math.max(28,e.k.length*7+10);et.appendChild(el("rect",{x:lx-w/2,y:ly-10,width:w,height:20,rx:10}));
    var tx=el("text",{x:lx,y:ly+4,"text-anchor":"middle"});tx.textContent=e.k;et.appendChild(tx);l.appendChild(et);
    var lt=el("title",{});lt.textContent=tt.textContent;l.appendChild(lt);gL.appendChild(l);
    var kay={e:e,g:g,l:l};gruplar.push(kay);
    function ac(ev){if(ev)ev.stopPropagation();temizle();sec(function(x){return x.k===e.k;});goster(e);}
    [g,l].forEach(function(z){z.addEventListener("mouseenter",ac);z.addEventListener("focus",ac);z.addEventListener("click",ac);});
  });
  Object.keys(N).forEach(function(id){
    var n=N[id],g=el("g",{"class":"dugum"+(n.sinif?" "+n.sinif:""),tabindex:"0",role:"button","aria-label":n.ad+(n.sinif==="sifir"?" (kesik kutu: kendi kaydı yok)":"")});
    g.appendChild(el("rect",{x:n.x-W/2,y:n.y-H/2,width:W,height:H,rx:12}));
    var t1=el("text",{x:n.x,y:n.y-3,"text-anchor":"middle"});t1.textContent=n.ad;g.appendChild(t1);
    var t2=el("text",{x:n.x,y:n.y+15,"text-anchor":"middle","class":"alt"});t2.textContent=n.alt;g.appendChild(t2);
    var tt=el("title",{});tt.textContent=n.ad+" · "+n.rol;g.appendChild(tt);
    function ac(ev){if(ev)ev.stopPropagation();temizle();sec(function(x){return x.a===id||x.b===id;});[].forEach.call(gN.childNodes,function(z){z.classList.toggle("soluk",z!==g);});g.classList.add("sec");dGoster(id);}
    g.addEventListener("click",ac);g.addEventListener("focus",ac);g.addEventListener("keydown",function(ev){if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();ac();}});
    gN.appendChild(g);
  });
  svg.addEventListener("click",function(){temizle();});
  /* tablo */
  var tb=document.querySelector("#kenarTablo tbody"),gor={};
  tb.innerHTML=E.filter(function(e){if(gor[e.k])return false;gor[e.k]=1;return true;}).map(function(e){
    var hepsi=E.filter(function(x){return x.k===e.k;}),ad=hepsi.length>1?hepsi.map(function(x){return x.ad;}).join(" → ").replace(/ → ([^→]+) → \1/g," → $1"):e.ad;
    var saat=hepsi.map(function(x){return x.saat;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(" → "),ders=hepsi.map(function(x){return DS[x.d];}).filter(function(v,i,a){return a.indexOf(v)===i;}).join("<br>");
    return "<tr><td><b>"+e.k+"</b>"+(e.eksik?"<br><small>kesik</small>":"")+"</td><td>"+ad+(e.tur?"<br><small>kaynak: "+e.tur+"</small>":"")+"</td><td>"+e.veri+"</td><td><code class='yol'>"+hepsi.map(function(x){return x.kanit;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(" · ")+"</code>"+(e.not?"<br><small>"+e.not+"</small>":"")+"</td><td>"+saat+"</td><td>"+ders+"</td></tr>";
  }).join("");
