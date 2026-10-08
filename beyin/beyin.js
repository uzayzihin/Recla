(function(){
  "use strict";
  //   kendi canlı şeridi). Tek istek paylaşılır: yoldaki ya da 15 sn içinde bitmiş cevap her okuyucuya kopyasıyla verilir. Yalnız bu yolun GET'i;
  //   öteki her istek dokunulmadan geçer. beyin.js aynı parçayı taşır (hangisi önce koşarsa o kurar, ikinci kurmaz).
  (function () {
    var w = window, asil = w.fetch, YOL = "/robots/hareket.json", TAZE_MS = 15000, son = null;
    if (!asil || asil.__rcOrtak) return;
    function bizim(u, o) {
      try { var m = (o && o.method) || (u && typeof u === "object" && u.method) || "GET"; if (String(m).toUpperCase() !== "GET") return false;
        var a = new URL(typeof u === "string" ? u : (u && u.url) || String(u), location.href); return a.origin === location.origin && a.pathname === YOL && !a.search; } catch (e) { return false; }
    }
    function yeni(u, o) {
      if (!bizim(u, o)) return asil.apply(this, arguments);
      if (!son || (son.bitti && Date.now() - son.t > TAZE_MS)) {
        var k = son = {t: Date.now(), bitti: false};
        k.p = asil.call(w, YOL, {cache: "no-store", headers: {Accept: "application/json"}}).then(function (r) { k.bitti = true; k.t = Date.now(); if (!r.ok && son === k) son = null; return r; },
          function (e) { if (son === k) son = null; throw e; });
      }
      return son.p.then(function (r) { return r.clone(); });
    }
    yeni.__rcOrtak = true; w.fetch = yeni;
  })();
  var tuval = document.querySelector('[data-b="tuval"]');
  if (!tuval || !tuval.getContext) return;
  var KAYNAK = "/robots/hareket.json", ODUL = "/beyin/odul.json", veriHata = null;  // veriHata: ölçülen neden (HTTP kodu / ağ), "kayıt okunamadı (…)"
  var DURDU_DK = 60, YOKLAMA_MS = 60000, ADIM_MS = 1400;
  var AZ_HAREKET = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ROBOT-HALLERI.md "Robotlar" tablosundaki adlar. İnsan küme değil, kapının kendisi.
  var KUMELER = [
    ["organizasyon","Organizasyon","ORG","Organization","ORG"],["site","Site","SİTE","Site","SITE"],
    ["satis","Satış","SATIŞ","Sales","SALES"],["kurulum","Kurulum","KURULUM","Setup","SETUP"],
    ["musteri-bulma","Aday bulma","BULMA","Prospect finding","FIND"],["birlestirme","Birleştirme","BİRLEŞ","Merging","MERGE"],
    ["yayin","Yayın","YAYIN","Publishing","PUBLISH"],["akis","Akış","AKIŞ","Flow","FLOW"]
  ];
  var KOTU = {hata:1,kaldi:1,sapti:1,eksik:1,yarim:1};
  var SOZ = {
    tr: {insan:"İnsan", insanKapi:"İnsan (kapı)", girdi:"GİRDİ", kapi:"ONAY KAPISI", kapiAlt:"sen onaylamadan gitmez", cikti:"ÇIKTI",
      odul:"ÖDÜL · MONEY IN · ", durdu:"son kayıt ", veriYok:"kayıt okunamadı", baslik:"RECLA BEYNİ",
      noktaSatir:function(a,b,c,d){ return a+" nokta + "+b+" kapı olayı = "+c+" / "+d+" gerçek kayıt · 7 gün"; },
      canli:"son yazım ", durduSon:"son kayıt ", durduVeri:"kayıt okunamadı",
      dk:" dk önce", sa:" sa önce", gun:" gün önce", tekrar:"son 30 kayıt ", tekrarBitti:"son 30 kayıt oynadı · yeni kayıt gelince gerçek zamanında yanar",
      az:"hareket azaltma açık · son 30 satır durağan gösteriliyor", durduDugme:"son 30 kayıt düğmeyle oynatılabilir",
      dugme:"▶ son 30 kaydı oynat", kapiInsan:"insan", kapiRobot:"denetçi · insan sözü eylem defterinde; bu akışa taşınmıyor", kapiIc:"içeride",
      satirYok:"satır yok", veriAlinmadi:"████ veri alınamadı: /robots/hareket.json cevap vermedi",
      odulYok:"████ ödül kaynağı okunamadı.", odulSifir:function(z){ return "Gelir defterinde kanıtlı satır yok (ölçüm "+z+"). Robotun ağzındaki kod MONEY IN'in kaynak izi."; },
      sonuc:{basarili:"başarılı",gecti:"geçti",kaydedildi:"kaydedildi",bekliyor:"bekliyor",hata:"hata",kaldi:"kaldı",sapti:"saptı",eksik:"eksik",yarim:"yarım"}},
    en: {insan:"Human", insanKapi:"Human (gate)", girdi:"INPUT", kapi:"APPROVAL GATE", kapiAlt:"nothing leaves without your yes", cikti:"OUTPUT",
      odul:"REWARD · MONEY IN · ", durdu:"last record ", veriYok:"records unavailable", baslik:"RECLA BRAIN",
      noktaSatir:function(a,b,c,d){ return a+" dots + "+b+" gate events = "+c+" / "+d+" real records · 7 days"; },
      canli:"last write ", durduSon:"last record ", durduVeri:"records unavailable",
      dk:" min ago", sa:" h ago", gun:" days ago", tekrar:"last 30 records ", tekrarBitti:"last 30 records played · a new record lights up in real time",
      az:"reduced motion on · last 30 rows shown still", durduDugme:"the last 30 rows can be replayed with the button",
      dugme:"▶ play the last 30 records", kapiInsan:"human", kapiRobot:"auditor · human word is in the action ledger; not carried into this feed", kapiIc:"inside",
      satirYok:"no rows", veriAlinmadi:"████ no data: /robots/hareket.json did not answer",
      odulYok:"████ reward source unreadable.", odulSifir:function(z){ return "No evidenced row in the income ledger (measured "+z+"). The code in the robot's mouth is MONEY IN's source trace."; },
      sonuc:{basarili:"success",gecti:"passed",kaydedildi:"recorded",bekliyor:"waiting",hata:"error",kaldi:"failed",sapti:"drifted",eksik:"incomplete",yarim:"partial"}}
  };
  function dil(){ return (document.documentElement.lang || "tr").slice(0,2) === "en" ? "en" : "tr"; }
  function T(){ return SOZ[dil()]; }
  function ad(r){ if (r === "insan") return T().insan; var k = KUMELER.find(function(x){ return x[0] === r; }); return k ? k[dil()==="en"?3:1] : r; }
  function kisa(k){ return k[dil()==="en"?4:2]; }

  var $ = function(b){ return document.querySelector('[data-b="' + b + '"]'); };
  function yaz(b, t){ var e = $(b); if (e) e.textContent = t; }
  var c = tuval.getContext("2d");
  var veri = null, odul = null, sonGorulen = null, simdiSatir = null, simdiOnEk = "";
  var noktalar = {}, parlak = {}, kapiIsik = 0, kapiRenk = "iyi", ciktiIsik = 0, parcaciklar = [];
  var duzen = null, kuyruk = [], tekrarda = false, sayac = 0, toplamTekrar = 0, altYazi = "";

  function renk(a){ return getComputedStyle(document.documentElement).getPropertyValue(a).trim() || "ui-monospace,Menlo,monospace"; }
  function duzZemin(){ var k = document.documentElement; return k.getAttribute("data-zemin") === "duz" && k.getAttribute("data-sahne") !== "beyin"; }
  function acikZemin(){ if (!duzZemin()) return false; var t = document.documentElement.getAttribute("data-theme"); if (t === "dark") return false; if (t === "light") return true; return !(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function ink(a){ return "rgba(" + (acikZemin() ? "11,11,11" : "246,244,239") + "," + a + ")"; }
  //   (#1F7A3A = PPB "vurgu metni", paletler.json); #34C759 yalnız ışık, pil ve çizgide (grafik). Ödülsüz hâl soluk mürekkep.
  function yesilYazi(){ return acikZemin() ? "#1F7A3A" : "#34C759"; }
  // koyuda ödülsüz .7 → .8: #1B1A17 üstünde 4,38 → ≥ 4,5
  function odulYazi_(var_){ return var_ ? yesilYazi() : (acikZemin() ? ink(.66) : "rgba(52,199,89,.8)"); }
  function zamanYaz(iso){
    return new Intl.DateTimeFormat(dil()==="en"?"en-GB":"tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(iso));
  }
  function sayi(n){ return (n == null) ? "████" : Number(n).toLocaleString(dil()==="en"?"en-GB":"tr-TR"); }
  function once(iso){
    var dk = Math.round((Date.now() - new Date(iso).getTime())/60000);
    if (dk < 60) return dk + T().dk;
    var sa = Math.round(dk/60); return sa < 48 ? sa + T().sa : Math.round(sa/24) + T().gun;
  }

  // Deterministik rastgele: aynı veri → aynı beyin.
  function tohum(s){ var h = 2166136261; for (var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h,16777619); } return h>>>0; }
  function rastgele(t){ return function(){ t |= 0; t = t + 0x6D2B79F5 | 0; var x = Math.imul(t ^ t>>>15, 1|t); x = x + Math.imul(x ^ x>>>7, 61|x) ^ x; return ((x ^ x>>>14)>>>0)/4294967296; }; }
  // Logo kafası: süperelips n=5, merkezden 40,23 birim (marka/logo-ana/recla-logo-ana.svg).
  function se(x,y){ return Math.pow(Math.abs(x-50)/40.23,5) + Math.pow(Math.abs(y-50)/40.23,5); }

  function duzenKur(){
    // dikey (telefon): üstte başlık şeridi (RECLA BEYNİ + sayı satırı ≤ 2 satır; kullanıcı 8 Eki "mobil başlık görünecek"), sahne şeridin altında
    var W = tuval.clientWidth, yatay = W >= 640, UST = yatay ? 0 : 76, H = Math.round(yatay ? W*0.5 : W*1.3 + UST);
    var d = window.devicePixelRatio || 1;
    tuval.width = Math.round(W*d); tuval.height = Math.round(H*d); tuval.style.height = H + "px";
    c.setTransform(d,0,0,d,0,0);
    var L = {W:W,H:H,yatay:yatay,ust:UST};
    // Küme etiketleri robotun (logo kutusu S×S) dışında, üstünde ve altında birer bantta: bant = yazı + 6 px boşluk. Robot bu iki bandın arasına sığacak kadar.
    L.lf = yatay ? 11 : 10; var bant = L.lf + 6;
    if (yatay){
      L.kx = W*0.40; L.ky = H*0.5;
      L.S = Math.min(W*0.44, H - 2*(58 + bant));  // üstte başlık + sayı satırı 16-46 px, altında 12 px boşluk
      L.girdi = {x:W*0.05, y:H*0.5}; L.kapi = {x:W*0.75, y1:H*0.26, y2:H*0.74}; L.cikti = {x:W*0.93, y:H*0.5};
    } else {
      var h = H - UST;
      L.kx = W*0.5; L.ky = UST + h*0.37;
      L.girdi = {x:W*0.5, y:UST + h*0.04}; L.kapi = {y:UST + h*0.73, x1:W*0.2, x2:W*0.8}; L.cikti = {x:W*0.5, y:UST + h*0.92};
      L.S = Math.min(W*0.84, h*0.5, 2*(L.ky - (L.girdi.y + 14 + bant)), 2*((L.kapi.y - 24 - bant) - L.ky));  // GİRDİ yazısının altı, kapı yazısının üstü
    }
    L.u = L.S/100; L.ox = L.kx - 50*L.u; L.oy = L.ky - 50*L.u;
    duzen = L; noktalarKur();
  }
  function k2e(x,y){ return {x: duzen.ox + x*duzen.u, y: duzen.oy + y*duzen.u}; }

  // Kümeler: alın bandında 4, çene bandında 4 (gözler ve ağız logodaki yerinde). Etiketler robotun dışında: alın kümeleri üstte, çene kümeleri altta (etiketYerleri).
  function kumeKutusu(i){
    var sira = i < 4 ? 0 : 1, j = i % 4;
    return {x1: 13 + j*19, x2: 13 + j*19 + 17, y1: sira ? 73 : 13, y2: sira ? 87 : 27.2};
  }
  function noktalarKur(){
    noktalar = {};
    if (!veri) return;
    var robot = (veri.sayac && veri.sayac.robot) || {};
    KUMELER.forEach(function(k,i){
      var n = robot[k[0]] || 0, r = rastgele(tohum(k[0])), b = kumeKutusu(i), liste = [], dene = 0;
      while (liste.length < n && dene < n*40){
        dene++;
        var x = b.x1 + r()*(b.x2-b.x1), y = b.y1 + r()*(b.y2-b.y1);
        if (se(x,y) <= 0.88) liste.push([x,y]);
      }
      noktalar[k[0]] = {liste:liste, kutu:b, n:n, i:i};
    });
  }
  function kumeMerkezi(robot){
    var i = KUMELER.findIndex(function(k){ return k[0] === robot; });
    if (i < 0) return null;
    var b = kumeKutusu(i); return k2e((b.x1+b.x2)/2, (b.y1+b.y2)/2);
  }

  //   aynı; kümeler ve çizgiler logodaki yerine oturur. Açık zeminde yalnız kafa rengi zemine göre (/app ROBOT_ACIK ile aynı kural).
  //   Durgun veri: logo .5 saydam; MONEY IN ödülü: logonun çevresinde yeşil ışık (arka katmanla aynı dil).
  var LOGO = "/prototip/recla-logo-ana.svg", LOGO_ACIK = "/prototip/recla-logo-ana-acik.svg", logolar = {koyu:null, acik:null};
  (function logoYukle(){
    // SVG boyutsuz (yalnız viewBox) → tarayıcı küçük bitmap üretip büyütüyordu (bulanık; son tur KÜÇÜK): aynı dosya 1024 px iç boyutla, küçültülerek çizilir
    function img(u){ var i = new Image(); i.decoding = "async"; i.onload = function(){ ciz(); };
      fetch(u).then(function(r){ return r.text(); }).then(function(x){
        if (!/<svg[^>]*\swidth=/.test(x)) x = x.replace("<svg", '<svg width="1024" height="1024"');
        i.src = URL.createObjectURL(new Blob([x], {type:"image/svg+xml"}));
      }).catch(function(){ i.src = u; });
      return i; }
    logolar.koyu = img(LOGO); logolar.acik = img(LOGO_ACIK);
    if (!window.rcRobot && !document.querySelector('script[src="/prototip/robot-mod.js"]')){
      var s = document.createElement("script"); s.src = "/prototip/robot-mod.js"; s.onload = function(){ ciz(); }; document.head.appendChild(s);
    }
  })();
  function logoAcikMi(){ return window.rcRobot ? rcRobot.src(tuval.parentNode) === LOGO_ACIK : acikZemin(); }
  function logoCiz(canli, odulVar){
    var g = logoAcikMi() ? logolar.acik : logolar.koyu, L = duzen;
    if (!g || !g.complete || !g.naturalWidth) return;
    // kafa biçimi (süperelips n=5) önce temizlenir: %50 saydam kafanın içinden ızgara ve orta çizgi görünmesin (son tur ORTA: çizgi kafanın arkasında)
    c.save(); c.beginPath();
    for (var a = 0; a <= 360; a += 3){ var r = a*Math.PI/180, cs = Math.cos(r), sn = Math.sin(r),
      e = k2e(50 + 40.23*(cs < 0 ? -1 : 1)*Math.pow(Math.abs(cs), .4), 50 + 40.23*(sn < 0 ? -1 : 1)*Math.pow(Math.abs(sn), .4)); a ? c.lineTo(e.x, e.y) : c.moveTo(e.x, e.y); }
    c.closePath(); c.clip(); c.clearRect(L.ox, L.oy, L.S, L.S); c.restore();
    c.save(); c.globalAlpha = canli ? 1 : .5;
    if (odulVar){ c.shadowColor = "#34C759"; c.shadowBlur = Math.max(8, L.u*6); }
    c.drawImage(g, L.ox, L.oy, L.S, L.S); c.restore();
  }

  function odulEgri(L){
    var agiz = k2e(50,64), alt = k2e(50,90.23), sag = k2e(90.23,50);
    if (L.yatay){
      var e = [{x:L.cikti.x, y:L.cikti.y+14}, {x:L.cikti.x, y:L.H*0.97}, {x:agiz.x, y:L.H*0.99}, {x:agiz.x, y:Math.min(L.oy + L.S + L.lf + 18, L.H*0.95)}];
      e.son = {x:agiz.x, y:alt.y+2}; return e;
    }
    // dikey: eğri ÇIKTI yazısının bittiği yerden başlar (son tur ORTA: ucu Ç'ye değiyordu)
    var f0 = c.font; c.font = "600 12px " + renk("--mono"); var bas = L.cikti.x + 12 + c.measureText(T().cikti).width + 8; c.font = f0;
    return [{x:bas, y:L.cikti.y}, {x:L.W*0.97, y:L.cikti.y}, {x:L.W*0.97, y:agiz.y}, {x:sag.x+2, y:agiz.y}];
  }
  function bezNokta(e, t){
    var a = (1-t)*(1-t)*(1-t), b = 3*(1-t)*(1-t)*t, d = 3*(1-t)*t*t, f = t*t*t;
    return {x: a*e[0].x + b*e[1].x + d*e[2].x + f*e[3].x, y: a*e[0].y + b*e[1].y + d*e[2].y + f*e[3].y};
  }

  // Etiket yerleri: her küme etiketi kendi kümesinin hizasında, robot kutusunun dışında (alın kümeleri üst bantta, çene kümeleri alt bantta).
  //   Bantın ortası (kx ± 8 px) boş kalır: GİRDİ/ÇIKTI ve ödül çizgileri robota oradan girer. Sol çift sağa, sağ çift sola dayanmaz; aralarında 10 px.
  function etiketYerleri(L, mono){
    var liste = [];
    c.font = "600 " + L.lf + "px " + mono;
    [0,1].forEach(function(sira){
      var g = [0,1,2,3].map(function(j){
        var k = KUMELER[sira*4 + j], kume = noktalar[k[0]]; if (!kume) return null;
        var b = kume.kutu, t = kisa(k) + " " + kume.n;
        return {t:t, w:c.measureText(t).width, m:k2e((b.x1+b.x2)/2, 0).x, alt:sira === 1};
      });
      if (g.some(function(e){ return !e; })) return;
      // ödül eğrisi bandı robotun yakınında kesiyorsa o çift eğrinin ötesine (8 px) itilir
      var y1 = sira ? L.oy + L.S + 6 : L.oy - 6 - L.lf, y2 = y1 + L.lf, solSinir = L.kx - 8, sagSinir = L.kx + 8, e = odulEgri(L);
      for (var n = 0; n <= 440; n++){
        var p = n <= 400 ? bezNokta(e, n/400) : (e.son ? {x:e[3].x + (e.son.x - e[3].x)*(n-400)/40, y:e[3].y + (e.son.y - e[3].y)*(n-400)/40} : e[3]);
        if (p.y < y1 - 3 || p.y > y2 + 3) continue;
        if (p.x >= L.kx && p.x <= L.kx + L.S/2) sagSinir = Math.max(sagSinir, p.x + 8);
        if (p.x < L.kx && p.x >= L.kx - L.S/2) solSinir = Math.min(solSinir, p.x - 8);
      }
      g[1].x = Math.min(g[1].m + g[1].w/2, solSinir) - g[1].w;
      g[0].x = Math.min(g[0].m + g[0].w/2, g[1].x - 10) - g[0].w;
      g[2].x = Math.max(g[2].m - g[2].w/2, sagSinir);
      g[3].x = Math.max(g[3].m - g[3].w/2, g[2].x + g[2].w + 10);
      liste = liste.concat(g);
    });
    return liste;
  }

  function ciz(){
    if (!duzen) return;
    var L = duzen, t = T(), mono = renk("--mono"), sahne = getComputedStyle(tuval.parentNode).backgroundColor || "#1B1A17";
    if (!sahne || sahne === "transparent" || /rgba\(0, 0, 0, 0\)/.test(sahne)) sahne = acikZemin() ? "rgba(11,11,11,.82)" : (getComputedStyle(document.body).backgroundColor || "#151515");  // açık zeminde oyuk yazı beyaz kafada görünmez → mürekkep
    var canli = veri && !durdu(), odulVar = odul && odul.satir > 0;
    // dikey sahnede orta çizgi yazının içinden geçmesin (kullanıcı 8 Eki): yazının arkasına sahne renginde dar maske (yatay sahnede çizgi yazıya değmez → yok)
    function maske(m, x, y){ if (L.yatay) return; var w = c.measureText(m).width, fs = parseFloat((c.font.match(/(\d+(?:\.\d+)?)px/) || [0,12])[1]),
      x0 = c.textAlign === "center" ? x - w/2 : c.textAlign === "right" ? x - w : x,
      y0 = c.textBaseline === "top" ? y : c.textBaseline === "middle" ? y - fs/2 : c.textBaseline === "bottom" ? y - fs : y - fs*0.8, f = c.fillStyle;
      c.fillStyle = sahne; c.fillRect(x0 - 5, y0 - 2, w + 10, fs + 4); c.fillStyle = f; }
    c.clearRect(0,0,L.W,L.H);
    if (!duzZemin()){
      c.strokeStyle = ink(.045); c.lineWidth = 1;
      for (var gx = 24; gx < L.W; gx += 24){ c.beginPath(); c.moveTo(gx+.5,0); c.lineTo(gx+.5,L.H); c.stroke(); }
      for (var gy = 24; gy < L.H; gy += 24){ c.beginPath(); c.moveTo(0,gy+.5); c.lineTo(L.W,gy+.5); c.stroke(); }
    }

    var sol = k2e(9.77,50), sag = k2e(90.23,50), alt = k2e(50,90.23), ust = k2e(50,9.77), agiz = k2e(50,64);
    c.strokeStyle = ink(.28); c.lineWidth = 1.5;
    c.beginPath();
    if (L.yatay){ c.moveTo(L.girdi.x+14,L.girdi.y); c.lineTo(sol.x,sol.y); c.moveTo(sag.x,sag.y); c.lineTo(L.cikti.x-14,L.cikti.y); }
    else { c.moveTo(L.girdi.x,L.girdi.y+22); c.lineTo(ust.x,ust.y); c.moveTo(alt.x,alt.y); c.lineTo(L.cikti.x,L.cikti.y-14); }
    c.stroke();
    // ödül yolu: çıktıdan ağıza (MONEY IN); para girişi yoksa sönük kesik çizgi
    c.setLineDash([4,6]); c.strokeStyle = odulVar ? "#34C759" : "rgba(52,199,89,.35)";
    var oe = odulEgri(L);
    c.beginPath(); c.moveTo(oe[0].x, oe[0].y); c.bezierCurveTo(oe[1].x, oe[1].y, oe[2].x, oe[2].y, oe[3].x, oe[3].y);
    if (oe.son) c.lineTo(oe.son.x, oe.son.y);
    c.stroke(); c.setLineDash([]);

    logoCiz(canli, odulVar);

    var px = Math.max(1.6, L.u*0.62);
    KUMELER.forEach(function(k){
      var kume = noktalar[k[0]]; if (!kume) return;
      var p = parlak[k[0]] || {g:0, kotu:false};
      c.fillStyle = "rgba(27,26,23,.30)";
      kume.liste.forEach(function(v){ var e = k2e(v[0],v[1]); c.fillRect(e.x-px/2, e.y-px/2, px, px); });
      if (p.g > 0.02){
        c.globalAlpha = Math.min(1,p.g); c.fillStyle = p.kotu ? "#F28B82" : "#1FA84A";
        kume.liste.forEach(function(v){ var e = k2e(v[0],v[1]); c.fillRect(e.x-px/2-0.4, e.y-px/2-0.4, px+0.8, px+0.8); });
        c.globalAlpha = 1;
      }
    });
    etiketYerleri(L, mono).forEach(function(e){
      c.font = "600 " + L.lf + "px " + mono; c.fillStyle = ink(.72); c.textAlign = "left";
      c.textBaseline = e.alt ? "top" : "bottom"; maske(e.t, e.x, e.alt ? L.oy + L.S + 6 : L.oy - 6); c.fillText(e.t, e.x, e.alt ? L.oy + L.S + 6 : L.oy - 6);
    });

    c.lineWidth = 4 + kapiIsik*4;
    c.strokeStyle = kapiIsik > 0.02 ? (kapiRenk === "iyi" ? "#34C759" : "#E8B45A") : "#E8B45A";
    c.beginPath();
    if (L.yatay){ c.moveTo(L.kapi.x, L.kapi.y1); c.lineTo(L.kapi.x, L.kapi.y2); } else { c.moveTo(L.kapi.x1, L.kapi.y); c.lineTo(L.kapi.x2, L.kapi.y); }
    c.stroke(); c.lineWidth = 1;
    function dugum(x,y,isik){ c.fillStyle = isik > 0.02 ? "rgba(52,199,89," + (0.35+0.65*isik) + ")" : ink(.55); c.fillRect(x-5,y-5,10,10); }
    dugum(L.girdi.x, L.girdi.y, 0); dugum(L.cikti.x, L.cikti.y, ciktiIsik);

    var odulYazi = t.odul + (odul ? sayi(odul.satir) : "████");
    c.font = "600 12px " + mono; c.fillStyle = ink(.78); c.textBaseline = "middle";
    if (L.yatay){
      c.textAlign = "left"; c.fillText(t.girdi, L.girdi.x - 5, L.girdi.y - 18);
      c.textAlign = "center"; c.fillText(t.kapi, L.kapi.x, L.kapi.y1 - 16);
      c.fillStyle = ink(.62); c.fillText(t.kapiAlt, L.kapi.x, L.kapi.y2 + 16);
      c.fillStyle = ink(.78); c.textAlign = "right"; c.fillText(t.cikti, L.cikti.x + 5, L.cikti.y - 18);
      c.textAlign = "center"; c.fillStyle = odulYazi_(odulVar);
      c.fillText(odulYazi, (agiz.x + L.cikti.x)/2 + 20, L.H - 12);
    } else {
      c.textAlign = "left"; c.fillText(t.girdi, L.girdi.x + 12, L.girdi.y);
      c.textAlign = "center"; maske(t.kapi + " · " + t.kapiAlt, L.W/2, L.kapi.y - 16); c.fillText(t.kapi + " · " + t.kapiAlt, L.W/2, L.kapi.y - 16);
      c.textAlign = "left"; c.fillText(t.cikti, L.cikti.x + 12, L.cikti.y);
      c.fillStyle = odulYazi_(odulVar); c.textAlign = "right";
      maske(odulYazi, L.W - 14, L.kapi.y + 26); c.fillText(odulYazi, L.W - 14, L.kapi.y + 26);   // ödül eğrisi yazının içinden geçmez
    }
    if (veri && veri.sayac){
      var cizilen = 0; Object.keys(noktalar).forEach(function(k){ cizilen += noktalar[k].liste.length; });
      var kapiOlay = (veri.sayac.robot && veri.sayac.robot.insan) || 0;
      c.textAlign = "left"; c.textBaseline = "top"; c.font = "700 13px " + mono; c.fillStyle = ink(.9);
      c.fillText(t.baslik, 16, 16);
      c.font = "500 12px " + mono; c.fillStyle = ink(.6);
      var ns = t.noktaSatir(sayi(cizilen), sayi(kapiOlay), sayi(cizilen + kapiOlay), sayi(veri.sayac.g7)), bol = ns.indexOf(" = ");
      if (L.yatay || c.measureText(ns).width <= L.W - 32 || bol < 0) c.fillText(ns, 16, 34);
      else { c.fillText(ns.slice(0, bol + 2), 16, 34); c.fillText(ns.slice(bol + 3), 16, 50); }   // dikey: tuval genişliğine sığmazsa " = " noktasından iki satır
    }
    if (!veri || durdu()){
      // yatay sahnede sağ üst köşe: kafanın (sol-orta) ve kapı etiketinin üstünde, çakışma yok
      c.textAlign = L.yatay ? "right" : "center"; c.textBaseline = "top"; c.font = "600 14px " + mono; c.fillStyle = ink(.9);
      var dy = veri ? t.durdu + once(sonKayit() || veri.son_yazim) : t.veriYok + " (" + (veriHata || "████") + ")";
      maske(dy, L.yatay ? L.W - 16 : L.W/2, L.yatay ? 16 : L.girdi.y + 34); c.fillText(dy, L.yatay ? L.W - 16 : L.W/2, L.yatay ? 16 : L.girdi.y + 34);
    }
    parcaciklar.forEach(function(p){ c.fillStyle = p.renk; c.fillRect(p.x-3, p.y-3, 6, 6); });
  }

  function simdiYaz(){
    if (simdiSatir){
      var s = simdiSatir, t = T();
      yaz("simdi", simdiOnEk + zamanYaz(s.zaman) + " · " + ad(s.robot) + " · " + ((dil()==="en" ? s.en : s.tr) || s.etiket) + " · " + (t.sonuc[s.sonuc] || s.sonuc));
    } else if (altYazi){ yaz("simdi", T()[altYazi]); }
  }
  // Bir satırı oynat: girdi → küme → (dışa dönükse) kapı → çıktı.
  function satirOynat(s){
    var L = duzen, merkez = kumeMerkezi(s.robot), kotu = !!KOTU[s.sonuc];
    var girdi = {x:L.girdi.x, y:L.girdi.y};
    var kapi = L.yatay ? {x:L.kapi.x, y:(L.kapi.y1+L.kapi.y2)/2} : {x:L.W/2, y:L.kapi.y};
    var cikti = {x:L.cikti.x, y:L.cikti.y};
    simdiSatir = s; simdiOnEk = tekrarda ? T().tekrar + sayac + "/" + toplamTekrar + " · " : ""; simdiYaz();
    if (AZ_HAREKET){
      if (merkez) parlak[s.robot] = {g:1, kotu:kotu};
      if (s.robot === "insan"){ kapiIsik = 1; kapiRenk = "iyi"; }
      ciz(); return;
    }
    var yol;
    if (s.robot === "insan") yol = [girdi, kapi];
    else if (merkez){
      yol = [girdi, merkez];
      if (s.tur === "yayin") yol.push(cikti); else if (s.tur === "birlesme") yol.push(kapi, cikti);
    } else yol = [girdi];
    parcaciklar.push({yol:yol, i:0, t:0, x:girdi.x, y:girdi.y, renk: kotu ? "#F28B82" : "#34C759", s:s});
  }
  function ilerle(dt){
    var degisti = false;
    parcaciklar = parcaciklar.filter(function(p){
      if (p.i >= p.yol.length-1) return false;
      var a = p.yol[p.i], b = p.yol[p.i+1];
      p.t += dt/520; degisti = true;
      if (p.t >= 1){
        p.t = 0; p.i++;
        if (p.i === 1 && p.s.robot !== "insan" && kumeMerkezi(p.s.robot)) parlak[p.s.robot] = {g:1, kotu:!!KOTU[p.s.sonuc]};
        if (p.s.robot === "insan" && p.i === 1){ kapiIsik = 1; kapiRenk = "iyi"; }
        else if (p.s.tur === "birlesme" && p.i === 2){ kapiIsik = 1; kapiRenk = "bekle"; }
        if (p.i === p.yol.length-1 && p.yol.length > 2) ciktiIsik = 1;
        p.x = p.yol[p.i].x; p.y = p.yol[p.i].y;
        return p.i < p.yol.length-1;
      }
      p.x = a.x + (b.x-a.x)*p.t; p.y = a.y + (b.y-a.y)*p.t;
      return true;
    });
    Object.keys(parlak).forEach(function(k){ if (parlak[k].g > 0){ parlak[k].g = Math.max(0, parlak[k].g - dt/1600); degisti = true; } });
    if (kapiIsik > 0){ kapiIsik = Math.max(0, kapiIsik - dt/1600); degisti = true; }
    if (ciktiIsik > 0){ ciktiIsik = Math.max(0, ciktiIsik - dt/1600); degisti = true; }
    return degisti;
  }

  var onceki = 0, calisiyor = false, sonAdim = 0;
  function kare(t){
    var dt = onceki ? Math.min(64, t - onceki) : 16; onceki = t;
    if (kuyruk.length && t - sonAdim >= ADIM_MS){ sonAdim = t; sayac++; satirOynat(kuyruk.shift()); }
    var devam = ilerle(dt) || kuyruk.length > 0;
    ciz();
    if (devam) requestAnimationFrame(kare);
    else {
      calisiyor = false; onceki = 0;
      if (tekrarda){ tekrarda = false; dugmeAc(true); simdiSatir = null; altYazi = "tekrarBitti"; simdiYaz(); }
    }
  }
  function baslat(){ if (!calisiyor){ calisiyor = true; requestAnimationFrame(kare); } }
  function dugmeAc(acik){ var d = $("oynat"); if (d) d.disabled = !acik; }

  function tekrarOynat(){
    if (!veri || !veri.son || !veri.son.length) return;
    if (AZ_HAREKET){
      // Hareket azaltma: kümeler son 30 satırın sayısına göre durağan yanar, parçacık yok.
      var say = {}; veri.son.forEach(function(s){ say[s.robot] = (say[s.robot]||0) + 1; });
      Object.keys(say).forEach(function(r){ if (kumeMerkezi(r)) parlak[r] = {g: Math.min(1, 0.25 + say[r]/10), kotu:false}; });
      if (say.insan){ kapiIsik = 1; kapiRenk = "iyi"; }
      simdiSatir = null; altYazi = "az"; simdiYaz(); ciz(); return;
    }
    kuyruk = veri.son.slice().reverse(); toplamTekrar = kuyruk.length; sayac = 0; tekrarda = true; dugmeAc(false);
    baslat();
  }

  function sonKayit(){ var z = 0; ((veri && veri.son) || []).forEach(function(r){ var t = Date.parse(r && r.zaman); if (t > z) z = t; }); return z ? new Date(z).toISOString() : null; }
  function durdu(){ var z = sonKayit(); return !z || (Date.now() - new Date(z).getTime()) > DURDU_DK*60000; }

  function yazilariDoldur(){
    var t = T(), d = $("durum");
    var dg = $("oynat"); if (dg) dg.textContent = t.dugme;
    if (!veri){
      if (d) d.setAttribute("data-durdu", "1");
      yaz("durum-yazi", t.durduVeri + " (" + (veriHata || "████") + ")");
      ["n-gelen","n-beyin","n-kapi","n-cikti","n-deneme","n-gercek"].forEach(function(b){ yaz(b, "████"); });
      var tb0 = $("kayit"); if (tb0){ tb0.textContent = ""; var r0 = tb0.insertRow(), h0 = r0.insertCell(); h0.colSpan = 5; h0.textContent = t.veriAlinmadi; }
      if (dg) dg.hidden = true;
      dugmeAc(false); return;
    }
    if (dg) dg.hidden = false;
    if (d){ if (durdu()) d.setAttribute("data-durdu", "1"); else d.removeAttribute("data-durdu"); }
    yaz("durum-yazi", dil() === "tr" ? "Son kayıt: " + (function(a){ return new Intl.DateTimeFormat("tr-TR", {timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric"}).format(a) + ", " + new Intl.DateTimeFormat("tr-TR", {timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit"}).format(a); })(new Date(sonKayit() || veri.son_yazim)) : (durdu() ? t.durduSon : t.canli) + once(sonKayit() || veri.son_yazim));
    var sy = veri.sayac || {}, bg = (veri.sinif && veri.sinif.bugun) || {}, robot = sy.robot || {}, sn = sy.sonuc || {};
    yaz("n-gelen", sayi(bg.H10));
    yaz("n-beyin", sayi(bg.H1) + " · " + sayi(bg.H3) + " · " + sayi(bg.H5));
    yaz("n-kapi", sayi(robot.insan) + " · " + sayi(sn.bekliyor));
    yaz("n-cikti", sayi(bg.H18));
    yaz("n-deneme", sayi(sy.sinama7));
    yaz("n-gercek", sayi(sy.g7));
    var lj = $("lejant");
    if (lj){
      lj.textContent = "";
      KUMELER.concat([["insan"]]).forEach(function(k){
        var div = document.createElement("div"), s1 = document.createElement("span"), b = document.createElement("b");
        s1.textContent = k[0] === "insan" ? t.insanKapi : ad(k[0]); b.textContent = sayi(robot[k[0]] || 0);
        div.appendChild(s1); div.appendChild(b); lj.appendChild(div);
      });
    }
    var tb = $("kayit");
    if (tb){
      tb.textContent = "";
      (veri.son || []).forEach(function(s){
        var tr = tb.insertRow();
        var kapi = s.robot === "insan" ? t.kapiInsan : (s.tur === "birlesme" ? t.kapiRobot : (s.tur === "yayin" ? "—" : t.kapiIc));
        var hal = KOTU[s.sonuc] ? "kotu" : (s.sonuc === "bekliyor" ? "bekle" : "iyi");
        [[zamanYaz(s.zaman),"z"],[ad(s.robot),""],[((dil()==="en" ? s.en : s.tr) || s.etiket) + (s.pr ? " · #" + s.pr : ""),""],[t.sonuc[s.sonuc] || s.sonuc, hal],[kapi,""]].forEach(function(h){
          var td = tr.insertCell(); td.textContent = h[0]; if (h[1]) td.setAttribute("data-hal", h[1]);
        });
      });
      if (!(veri.son || []).length){ var r1 = tb.insertRow(), h1 = r1.insertCell(); h1.colSpan = 5; h1.textContent = t.satirYok; }
    }
  }
  function odulYaz(){
    yaz("n-odul", odul ? sayi(odul.satir) : "████");
    if (!odul) yaz("odul-not", T().odulYok);
    else if (!odul.satir) yaz("odul-not", T().odulSifir(zamanYaz(odul.olcum)));
  }

  function oku(ilk){
    return fetch(KAYNAK, {cache:"no-store"}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(d){
        var eski = sonGorulen; veri = d; veriHata = null;
        var enYeni = d.son && d.son[0] ? d.son[0].zaman : null;
        if (ilk) noktalarKur();
        else if (eski && enYeni && enYeni > eski){
          // Canlı: yalnız yeni satırlar, gerçek sırasıyla.
          d.son.filter(function(s){ return s.zaman > eski; }).reverse().forEach(function(s){ kuyruk.push(s); });
          noktalarKur(); if (AZ_HAREKET){ while (kuyruk.length) satirOynat(kuyruk.shift()); } else baslat();
        }
        sonGorulen = enYeni || eski;
        yazilariDoldur(); ciz();
      })
      .catch(function(e){ veriHata = /^\d{3}$/.test(e && e.message) ? e.message : (dil() === "en" ? "network error" : "ağ hatası"); if (ilk){ veri = null; yazilariDoldur(); ciz(); } });
  }

  var dg = $("oynat"); if (dg) dg.addEventListener("click", tekrarOynat);
  var rz; window.addEventListener("resize", function(){ clearTimeout(rz); rz = setTimeout(function(){ duzenKur(); ciz(); }, 120); });
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ciz);
  window.addEventListener("rc-pb2", ciz);
  // Dil anahtarı <html lang>'ı değiştirir: yazılar ve tuval yeniden basılır.
  new MutationObserver(function(){ yazilariDoldur(); odulYaz(); simdiYaz(); ciz(); }).observe(document.documentElement, {attributes:true, attributeFilter:["lang"]});
  duzenKur();
  Promise.all([
    oku(true),
    fetch(ODUL, {cache:"no-store"}).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }).then(function(o){ odul = o; odulYaz(); })
  ]).then(function(){
    ciz();
    // Açılışta yalnız akış canlıysa son 30 satır bir kez oynar (etiketli, hızlandırılmış). Durduysa yalnız düğmeyle.
    if (veri && !durdu()) tekrarOynat();
    else { altYazi = veri ? "durduDugme" : "veriYok"; simdiYaz(); }
    setInterval(function(){ if (!document.hidden) oku(false); }, YOKLAMA_MS);
  });
})();
