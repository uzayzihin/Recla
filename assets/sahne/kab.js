/* RECLA SAHNE KABI · kab.js. Bütün iç sahneler bu kabın içinde çizilir; sahnenin feyz modeli kendi kodunda kalır,
   ortak olan: yer (bant), HUD, zaman (12 sn + sürgü), kayıt tozu, ışık nabzı, dokunma ipucu, durma kuralları.
   Kab:   bant (sabit alt kenar) · DPR ≤ 2 · görünmezken / gizli sekmede / katman açıkken kare yok · reduced-motion ve veri tasarrufu: durgun son kare
          · WebGL2 yoksa 2B (toz zaten 2B; ortak GL'in 2B yedeği var) · önce-kare: toz ilk boyamada hazır, sahne tuvali üstüne solar.
   Sahne yazarı ne verir: kzKab.sahne(kap, tanim). Kayıt tozu: Float32Array, 7'li [x, y, t, r, g, b, boy]
   (bant pikseli; t = 0..1 kaydın oynatmadaki sırası; r,g,b 0..1; boy = çap px).
   İsteğe bağlı: tanim.oran (masaüstünde bandın en/boy oranı; verilmezse bant kutunun tamamı) · tanim.tozTaban (ilk karedeki toz ışığı 0..1, varsayılan .2).
   Dil: <html lang="en"> sayfada sürgü adı İngilizce kalıpla ("in 12 s").
   Ortak GL: tek WebGL2 bağlamı + saydam bölge (seffaf); window.kzV3Ortak boşsa kabınki olur (sayfada tek bağlam). Bu dosya sahne paketlerinden önce yüklenir.
   SAYI SÖZLÜĞÜ (2026-10-26d, isteğe bağlı; kullanmayan sahne eskisi gibi): HUD sayısı kzKab.sayi(anahtar, deger, kapsam) ile basılır →
     "<b>N</b> <sabit etiket>" (etiket kzKab.SOZLUK'ten; sözlükte olmayan anahtar ya da toplamı tutmayan sayı GÖSTERİLMEZ, "" döner).
     deger: sayı ya da { toplam, parcalar } (parcalar sayı dizisi ya da { ad: sayı }; toplam ≠ parçaların toplamı → "").
     kapsam (ya da tanim.kapsam: dizge | function(K)): sayfa bütünün alt kümesini gösteriyorsa HUD'a üçüncü satır "bu sayfanın kapsamı: …" eklenir
     (kab bunun için sahne alanından 17 px ayırır; kapsam ilk kez görünürse yerleşim bir kez yeniden kurulur). */
(function () {
  if (window.kzKab) return;
  var d = document, H = d.documentElement, w = window, SURE = 12000;
  var EN = /^en\b/i.test(H.getAttribute("lang") || ""), ZEK = EN ? " · in 12 s" : " · 12 sn'de";
  var AZ = false; try { AZ = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var cn = navigator.connection; if (cn && cn.saveData) AZ = true;
  var DPR = Math.min(2, w.devicePixelRatio || 1);
  if (w.__KAB_CSS__ && !d.getElementById("kab-css")) { var st = d.createElement("style"); st.id = "kab-css"; st.textContent = w.__KAB_CSS__; (d.head || H).appendChild(st); }

  /* ================= ortak GL (tek WebGL2 bağlamı) ================= */
  if (!w.kzV3Ortak) (function () {
    var gc = null, gl = null, P = null, L = {}, denendi = false, B = [], kos = false, io = null, kare = 0, bag = 0;
    var VS = "#version 300 es\nin vec2 p;in float s;in vec4 c;in vec3 t;uniform vec2 R;uniform float N,D;out vec4 v;out float f;" +
      "void main(){float y=N-t.x;float a=y<0.?0.:(t.y>0.?clamp(y/t.y,0.,1.):1.);float fl=(t.z>0.&&y>=0.&&y<t.z)?1.-y/t.z:0.;" +
      "v=vec4(mix(c.rgb,vec3(1.,.97,.9),fl*.7),c.a*a+fl*.55);f=fl;gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);gl_PointSize=a<=0.?0.:s*D*(1.+fl*1.4);}";
    /* premultiplied çıktı: saydam bölgede alttaki toz görünür; opak bölgede (zemin rengiyle temizlenen) görünüm eskisiyle aynı */
    var FS = "#version 300 es\nprecision mediump float;in vec4 v;in float f;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float k=(1.-sqrt(r));k*=k;vec3 c=v.rgb*v.a*k;o=vec4(c,max(c.r,max(c.g,c.b)));}";
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    function kur() {
      if (denendi) return gl; denendi = true;
      if (!w.WebGL2RenderingContext) return null;
      gc = d.createElement("canvas"); gc.width = gc.height = 2;
      try { gl = gc.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
      if (!gl) return null;
      try { P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
        if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error("link"); } catch (e) { gl = null; return null; }
      bag = 1; ["p", "s", "c", "t"].forEach(function (a) { L[a] = gl.getAttribLocation(P, a); }); ["R", "N", "D"].forEach(function (u) { L[u] = gl.getUniformLocation(P, u); });
      gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
      gc.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gl = null; B.forEach(function (b) { b.cizici = "2B"; }); });
      return gl;
    }
    function Dizi() { this.a = null; this.n = 0; this.t = null; }
    Dizi.prototype.koy = function (a, n) { this.a = a; this.n = n == null ? a.length / 10 : n; if (gl) { if (!this.t) this.t = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.t); gl.bufferData(gl.ARRAY_BUFFER, a.subarray(0, this.n * 10), gl.DYNAMIC_DRAW); } return this; };
    function cizGL(b, dz, N) {
      if (!dz.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, dz.t);
      gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 2, gl.FLOAT, false, 40, 0);
      gl.enableVertexAttribArray(L.s); gl.vertexAttribPointer(L.s, 1, gl.FLOAT, false, 40, 8);
      gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 4, gl.FLOAT, false, 40, 12);
      gl.enableVertexAttribArray(L.t); gl.vertexAttribPointer(L.t, 3, gl.FLOAT, false, 40, 28);
      gl.uniform2f(L.R, b.W, b.H); gl.uniform1f(L.N, N); gl.uniform1f(L.D, DPR); gl.drawArrays(gl.POINTS, 0, dz.n);
    }
    function ciz2B(b, dz, N) {
      var g = b.g2, a = dz.a; g.globalCompositeOperation = "lighter";
      for (var i = 0; i < dz.n; i++) { var o = i * 10, y = N - a[o + 7]; if (y < 0) continue; var al = a[o + 8] > 0 ? Math.min(1, y / a[o + 8]) : 1;
        var fl = a[o + 9] > 0 && y < a[o + 9] ? 1 - y / a[o + 9] : 0, A = Math.min(1, a[o + 6] * al * (a[o + 2] > 12 ? .5 : 1) + fl * .18); if (A < .01) continue;
        var r = a[o + 2] * .5 * (1 + fl * .6) * (a[o + 2] > 12 ? .42 : .62); g.fillStyle = "rgba(" + Math.round(255 * (a[o + 3] + (1 - a[o + 3]) * fl * .7)) + "," + Math.round(255 * (a[o + 4] + (1 - a[o + 4]) * fl * .7)) + "," + Math.round(255 * (a[o + 5] + (1 - a[o + 5]) * fl * .7)) + "," + A.toFixed(3) + ")";
        g.beginPath(); g.arc(a[o] * DPR, a[o + 1] * DPR, Math.max(.5, r * DPR), 0, 6.2832); g.fill(); }
      g.globalCompositeOperation = "source-over";
    }
    function boy(b) {
      var r = b.kap.getBoundingClientRect(); b.W = Math.max(1, r.width); b.H = Math.max(1, r.height); b.pw = Math.round(b.W * DPR); b.ph = Math.round(b.H * DPR);
      b.c2.width = b.pw; b.c2.height = b.ph; b.kirli = false; try { b.s.kur(b.W, b.H); } catch (e) { w.console && console.error(e); }
    }
    function cizBolge(b, simdi) {
      if (b.kirli || !b.pw) boy(b);
      var dev = false; try { dev = b.s.kare(simdi, b); } catch (e) { w.console && console.error(e); }
      var g = b.g2, sf = !!b.s.seffaf;
      if (gl) {
        if (gc.width < b.pw || gc.height < b.ph) { gc.width = Math.max(gc.width, b.pw); gc.height = Math.max(gc.height, b.ph); }
        gl.viewport(0, 0, b.pw, b.ph); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, b.pw, b.ph);
        if (sf) gl.clearColor(0, 0, 0, 0); else gl.clearColor(.016, .024, .047, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        b.diziler.forEach(function (x) { cizGL(b, x[0], x[1]); });
        g.globalCompositeOperation = "copy"; g.drawImage(gc, 0, gc.height - b.ph, b.pw, b.ph, 0, 0, b.pw, b.ph); g.globalCompositeOperation = "source-over";
      } else { if (sf) g.clearRect(0, 0, b.pw, b.ph); else { g.fillStyle = "#04060c"; g.fillRect(0, 0, b.pw, b.ph); } b.diziler.forEach(function (x) { ciz2B(b, x[0], x[1]); }); }
      b.diziler = []; b.cizildi = true; kare++;
      if (!b.acik) { b.acik = true; b.c2.style.opacity = "1"; }
      return dev;
    }
    function dongu() {
      B = B.filter(function (b) { return b.kap.isConnected; });
      if (d.hidden) { kos = false; return; }
      var l = B.filter(function (b) { return b.gor && (b.ister || b.kirli || !b.cizildi); }), t = performance.now();
      if (!l.length) { kos = false; return; }
      l.forEach(function (b) { b.ister = !!cizBolge(b, t); });
      requestAnimationFrame(dongu);
    }
    function uyan() { if (!kos && !d.hidden) { kos = true; requestAnimationFrame(dongu); } }
    d.addEventListener("visibilitychange", function () { if (!d.hidden) uyan(); });
    var zm; w.addEventListener("resize", function () { clearTimeout(zm); zm = setTimeout(function () { B.forEach(function (b) { var r = b.kap.getBoundingClientRect(); if (Math.abs(r.width - b.W) >= 1 || Math.abs(r.height - b.H) >= 1) { b.kirli = true; b.ister = true; } }); uyan(); }, 150); });
    w.kzV3Ortak = {
      AZ: AZ, DPR: DPR,
      bolge: function (kap, s) {
        kur();
        var c2 = d.createElement("canvas"); c2.className = "kzv3-tuval"; c2.setAttribute("aria-hidden", "true");
        c2.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity " + (AZ ? 0 : 500) + "ms ease";
        kap.appendChild(c2);
        var b = { kap: kap, s: s, c2: c2, g2: c2.getContext("2d"), gor: false, ister: true, kirli: true, diziler: [], cizici: gl ? "webgl2" : "2B" };
        b.dizi = function () { return new Dizi(); };
        b.ciz = function (dz, N) { b.diziler.push([dz, N]); };
        b.uyar = function () { b.ister = true; uyan(); };
        kap.dataset.cizici = b.cizici;
        B.push(b);
        if (!io) io = new IntersectionObserver(function (ee) { ee.forEach(function (e) { B.forEach(function (x) { if (x.kap === e.target) { x.gor = e.isIntersecting && e.boundingClientRect.width > 0; if (x.gor) uyan(); } }); }); });
        io.observe(kap);
        return b;
      },
      olcum: function () { return { bolge: B.length, gorunen: B.filter(function (b) { return b.gor; }).length, kare: kare, baglam: bag, cizici: gl ? "webgl2" : "2B" }; }
    };
  })();

  /* ================= kab ================= */
  function el(t, c) { var e = d.createElement(t); if (c) e.className = c; return e; }
  function katmanAcik() { return H.classList.contains("kz-acik") || H.classList.contains("kzg-acik"); }
  var KABLAR = [], MIN_H = 280;

  /* ================= sayı sözlüğü ================= */
  /* "#" = sayı. tr dizgeleri sahnelerde zaten basılan etiketler; en karşılıkları ⚑ SM (sitede İngilizce karşılık yok). "bu sayfanın kapsamı" ⚑ SM. */
  var SOZ = {
    kayit: ["# kayıt", "# records"], degisiklik: ["# değişiklik kaydı", "# change records"],
    kosu: ["# koşu", "# runs"], hukum: ["# hüküm", "# verdicts"], kalem: ["# kalem", "# items"],
    sistem: ["# sistem", "# systems"], sinif: ["# sınıf", "# classes"], gun: ["# gün", "# days"],
    robot: ["# kalıcı probot", "# standing probots"], parca: ["# parça", "# parts"],
    gecti: ["# geçti", "# passed"], kaldi: ["# kaldı ya da saptı", "# failed or drifted"], eksik: ["# eksik", "# missing"],
    kurulu: ["# kurulu", "# built"], yapimda: ["# yapımda", "# in progress"],
    acik: ["● açık #", "● on #"], kapali: ["○ kapalı #", "○ off #"], bekler: ["◐ #", "◐ #"], olculmedi: ["ölçülmedi #", "not measured #"]
  };
  var KAPSAM = EN ? "scope of this page: " : "bu sayfanın kapsamı: ", sayiK = null, uyarildi = {};
  function sayiUyar(m) { if (uyarildi[m]) return; uyarildi[m] = 1; try { w.console && console.warn("kzKab.sayi: " + m); } catch (e) {} }
  function toplamTutar(top, par) {
    if (typeof top !== "number" || !isFinite(top) || par == null || typeof par !== "object") return false;
    var v = Array.isArray(par) ? par : Object.keys(par).map(function (k) { return par[k]; }), s = 0;
    for (var i = 0; i < v.length; i++) { if (typeof v[i] !== "number" || !isFinite(v[i])) return false; s += v[i]; }
    return Math.abs(s - top) < 1e-9;
  }
  function sayi(anahtar, deger, kapsam) {
    var e = SOZ[anahtar]; if (!e) { sayiUyar("sözlükte yok: " + anahtar); return ""; }
    var n = deger;
    if (deger && typeof deger === "object") { if (!toplamTutar(deger.toplam, deger.parcalar)) { sayiUyar("toplam tutmuyor: " + anahtar); return ""; } n = deger.toplam; }
    if (typeof n !== "number" || !isFinite(n)) { sayiUyar("sayı değil: " + anahtar); return ""; }
    if (kapsam && sayiK) sayiK.push(String(kapsam));
    return (EN ? e[1] : e[0]).replace("#", "<b>" + n.toLocaleString(EN ? "en-US" : "tr-TR") + "</b>");
  }
  /* masaüstü (≥992): oran verilmişse bant, CSS kutusunun (sol %46 → sağ 24 · üst 96 → alt 88) içinde sahnenin doğal en/boy oranına iner,
     kutunun ortasına yerleşir; boş kalan yer bandın değil sayfanın zemini olur. Oran yoksa kutunun tamamı. */
  function masaOran(els, oran) {
    if (!(oran > 0)) return null;
    var r = els[0].getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
    var bw = r.width, bh = r.height; if (bw / bh > oran) bw = bh * oran; else bh = bw / oran;
    var x = Math.round(r.left + (r.width - bw) / 2), y = Math.round(r.top + (r.height - bh) / 2);
    els.forEach(function (e) { e.style.left = x + "px"; e.style.right = "auto"; e.style.width = Math.round(bw) + "px"; e.style.top = y + "px"; e.style.bottom = "auto"; e.style.height = Math.round(bh) + "px"; });
    return { oz: 2, masa: 1, x: x, top: y, w: Math.round(bw), h: Math.round(bh) };
  }
  /* telefon yerleşimi (binme 0): bandın alt kenarı sabit (CSS); üst kenar = max(CSS taban üstü, başlık bloğu altı + 12).
     Boy < 280 ise özet 1 satır; yine < 280 ise özet ilk ekrandan kalkar (görünmez düğüm olarak durur: klavye/ekran okuyucu erişir),
     başlık bloğuna dokunmak giriş katmanını açar. h1 / etiket metnine dokunulmaz. */
  function yerlesim(bant, ara, oran) {
    var els = [bant].concat(ara ? [ara] : []);
    H.classList.remove("kab-oz1", "kab-oz0"); [].slice.call(d.querySelectorAll(".kab-ek")).forEach(function (e) { e.classList.remove("kab-ek"); });
    els.forEach(function (e) { e.style.top = ""; e.style.height = ""; e.style.left = ""; e.style.right = ""; e.style.width = ""; e.style.bottom = ""; });
    var ust = d.querySelector(".kzg-ust, .kz-ust"), sonuc = { oz: 2 };
    if (w.innerWidth >= 992) return masaOran(els, oran) || sonuc;
    if (!ust) return sonuc;
    var r = bant.getBoundingClientRect(), alt = r.bottom;
    function ust12() { return Math.max(r.top, Math.ceil(ust.getBoundingClientRect().bottom + 12)); }
    var top = ust12();
    if (alt - top < MIN_H) { H.classList.add("kab-oz1"); sonuc.oz = 1; top = ust12(); }
    if (alt - top < MIN_H) { H.classList.add("kab-oz0"); sonuc.oz = 0;
      /* başlık bloğunun h1 ve etiket dışındaki ek satırları da görünürden kalkar (DOM'da durur) */
      var ETK = ".kzg-ust-etiket, p.eksen, .m-yazi-konu, .kzg-ozet-d, .kz-ozet-d";
      [].slice.call(ust.querySelectorAll("*")).forEach(function (e) {
        if (e.closest("h1") || e.closest(ETK) || e.matches("h1") || e.querySelector("h1") || (e.querySelector(ETK) && !e.matches(ETK))) return;
        if ([].some.call(e.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })) { e.classList.add("kab-ek"); sonuc.ek = (sonuc.ek || 0) + 1; } });
      top = ust12();
      if (!ust.dataset.kabAcar) { ust.dataset.kabAcar = "1"; ust.addEventListener("click", function (e) { if (!H.classList.contains("kab-oz0") || (e.target.closest && e.target.closest("a,button"))) return; var b = ust.querySelector(".kzg-ozet-d, .kz-ozet-d, .kzg-ozet-acar"); if (b) b.click(); }); } }
    els.forEach(function (e) { e.style.top = top + "px"; e.style.height = Math.round(alt - top) + "px"; });
    sonuc.top = top; sonuc.h = Math.round(alt - top); return sonuc;
  }

  function sahne(kap, tanim) {
    var liste = tanim.kip === "liste", mobil = w.innerWidth < 992;
    H.classList.add("kab-var");
    var bant;
    if (liste) { bant = kap; bant.classList.add("kab-bant", "kab-liste"); }
    else { bant = el("div", "kab-bant"); bant.setAttribute("aria-hidden", "true"); kap.appendChild(bant); kap.classList.add("kab-kap"); }
    var taban = el("canvas", "kab-toz-taban"), isik = el("canvas", "kab-toz-isik");
    bant.insertBefore(isik, bant.firstChild); bant.insertBefore(taban, isik);

    /* arayüz: aria-hidden kabın dışında */
    var ara = el("div", "kab-arayuz" + (liste ? " kab-liste" : "")), ic = liste ? el("div", "kab-liste-alt") : ara;
    if (liste) ara.appendChild(ic);
    var hud = el("div", "kab-hud"), s1 = el("div"), s2 = el("div"), s3 = el("div", "kab-kapsam"); hud.appendChild(s1); hud.appendChild(s2); s3.hidden = true; hud.appendChild(s3);
    var zl = el("label", "kab-zaman"), gir = el("input"); gir.type = "range"; gir.min = "0"; gir.max = "1000"; gir.step = "1"; gir.value = "0";
    gir.setAttribute("aria-label", (tanim.zamanAdi || (EN ? "time" : "zaman")) + ZEK); zl.appendChild(gir);
    var ip = el("div", "kab-ipucu"), ipS = el("span"); ip.setAttribute("aria-hidden", "true"); ip.appendChild(el("i")); ip.appendChild(el("i")); ip.appendChild(ipS);
    ic.appendChild(hud); ic.appendChild(zl); (liste ? bant : ara).appendChild(ip);
    if (liste) { ip.style.zIndex = "2"; bant.insertAdjacentElement("afterend", ara); } else d.body.appendChild(ara);

    var K = {
      bant: bant, arayuz: ara, W: 1, H: 1, dpr: DPR, sakin: AZ, mobil: mobil, SURE: SURE, liste: liste,
      T: AZ ? SURE : 0, oynuyor: false, bitti: AZ, surukle: false, dokunuldu: false, alan: null,
      git: function (ms) { var e = K.T; K.T = Math.max(0, Math.min(SURE, ms)); K.oynuyor = false; if (K.T < SURE) { K.bitti = false; nabiz(false); } tozIsik(K.T < e); seritYaz(); hudYaz(); },
      oynat: function () { if (AZ) { K.T = SURE; bitir(); return; } if (K.T >= SURE) return; K.oynuyor = true; son = 0; K.uyar(); },
      uyar: function () { if (liste) { if (K.b) K.b.uyar(); } else uyan(); },
      hudYaz: function () { hudYaz(); }, dokunma: function () { dokunuldu(); },
      tik: function (now) { return tik(now); }
    };

    /* ---- toz ---- */
    var TZ = null, tzN = 0, tzSira = null, tzSon = -1;
    function noktaCiz(g, o, a, buyut) { var x = TZ[o] * DPR, y = TZ[o + 1] * DPR, r = Math.max(.6, TZ[o + 6] * .5 * buyut * DPR);
      g.fillStyle = "rgba(" + (TZ[o + 3] * 255 | 0) + "," + (TZ[o + 4] * 255 | 0) + "," + (TZ[o + 5] * 255 | 0) + "," + a + ")"; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
    function tozKur() {
      TZ = null; tzN = 0; try { TZ = tanim.toz ? tanim.toz(K) : null; } catch (e) { w.console && console.error(e); }
      tzN = TZ ? TZ.length / 7 : 0; tzSira = new Uint32Array(tzN); for (var i = 0; i < tzN; i++) tzSira[i] = i;
      if (TZ) tzSira.sort(function (a, b) { return TZ[a * 7 + 2] - TZ[b * 7 + 2]; });
      var g = taban.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, taban.width, taban.height); g.globalCompositeOperation = "lighter";
      var tb = +tanim.tozTaban; if (!(tb >= 0 && tb <= 1)) tb = .2;   /* ilk karedeki toz ışığı (sahne başına seçilir) */
      for (i = 0; i < tzN; i++) noktaCiz(g, i * 7, tb, 1);
      g.globalCompositeOperation = "source-over"; bant.dataset.toz = String(tzN);
      tozIsik(true);
    }
    function tozIsik(bastan) {
      if (!TZ) return; var g = isik.getContext("2d"), p = K.bitti ? Infinity : K.T / SURE;   /* bitince bütün kayıtlar yanar */
      if (bastan) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, isik.width, isik.height); tzSon = -1; }
      g.globalCompositeOperation = "lighter";
      while (tzSon + 1 < tzN && TZ[tzSira[tzSon + 1] * 7 + 2] <= p + 1e-6) { tzSon++; noktaCiz(g, tzSira[tzSon] * 7, .5, 1.25); }
      g.globalCompositeOperation = "source-over"; bant.dataset.yanan = String(tzSon + 1);
    }

    /* ---- yerleşim ---- */
    function boyut() {
      var r = bant.getBoundingClientRect(); K.W = Math.max(1, r.width); K.H = Math.max(1, r.height); K.mobil = w.innerWidth < 992;
      if (tanim.kapsam) K.kapsamVar = true; var hh = (K.mobil ? 70 : 76) + (K.kapsamVar ? 17 : 0), gx = K.mobil ? 16 : 24;
      K.alan = { x0: gx, y0: 10, x1: K.W - gx, y1: K.H - hh }; K.alan.cx = (K.alan.x0 + K.alan.x1) / 2; K.alan.cy = (K.alan.y0 + K.alan.y1) / 2;
      [taban, isik].forEach(function (c) { c.width = Math.round(K.W * DPR); c.height = Math.round(K.H * DPR); });
    }

    /* ---- HUD + şerit ---- */
    var hs1 = "", hs2 = "", hs3 = "", yenidenKur = false;
    function hudYaz() {
      var h = null, kl = [], once = sayiK; sayiK = kl;
      try { h = tanim.hud ? tanim.hud(K) : null; } catch (e) {}
      sayiK = once;
      if (!h) return; if (h[0] !== hs1) { hs1 = h[0]; s1.innerHTML = h[0]; } if ((h[1] || "") !== hs2) { hs2 = h[1] || ""; s2.innerHTML = hs2; }
      /* kapsam: tanim.kapsam + bu HUD'da sayi(…, kapsam) ile verilenler (tekrarsız) */
      var tk = null; try { tk = typeof tanim.kapsam === "function" ? tanim.kapsam(K) : tanim.kapsam; } catch (e) {}
      if (tk) kl.unshift(String(tk));
      var ks = kl.filter(function (x, i) { return x && kl.indexOf(x) === i; }).join(" · "), k3 = ks ? KAPSAM + ks : "";
      if (k3 !== hs3) { hs3 = k3; s3.textContent = k3; s3.hidden = !k3; }
      gir.setAttribute("aria-valuetext", s1.textContent + (s2.textContent ? " · " + s2.textContent : "") + (k3 ? " · " + k3 : ""));
      /* kapsam ilk kez görünür: sahne alanı HUD'un üçüncü satırı kadar kısalır (bir kez) */
      if (k3 && !K.kapsamVar && !yenidenKur) { K.kapsamVar = true;
        if (kurulu || liste) { yenidenKur = true; boyut(); try { tanim.boyut && tanim.boyut(K); } catch (e) { w.console && console.error(e); } tozKur(); yenidenKur = false; K.uyar(); } }
    }
    function seritYaz() { var v = Math.round(K.T / SURE * 1000); if (+gir.value !== v && !K.surukle) gir.value = String(v); gir.style.setProperty("--p", (K.T / SURE * 100).toFixed(1) + "%"); }
    gir.addEventListener("input", function () { K.surukle = true; dokunuldu(); var e = K.T; K.T = +gir.value / 1000 * SURE; K.oynuyor = false; if (K.T < SURE) { K.bitti = false; nabiz(false); }
      tozIsik(K.T < e); try { tanim.ara && tanim.ara(K, K.T, K.T < e); } catch (x) { w.console && console.error(x); } seritYaz(); hudYaz(); K.uyar(); });
    gir.addEventListener("change", function () { K.surukle = false; if (K.T >= SURE) bitir(); else K.oynat(); });

    /* ---- ipucu ---- */
    var ipT = 0;
    function ipucuGoster(sn) {
      if (K.dokunuldu || !tanim.ipucu || (!liste && katmanAcik())) return;
      var yer = null; try { yer = tanim.ipucu.yer(K); } catch (e) {} if (!yer) return;
      ipS.textContent = tanim.ipucu.soz; ip.style.left = Math.round(yer[0]) + "px"; ip.style.top = Math.round(yer[1]) + "px";
      ip.classList.toggle("sola", yer[0] > K.W * .58); ip.classList.add("acik"); bant.dataset.ipucu = "1";
      clearTimeout(ipT); ipT = setTimeout(function () { ip.classList.remove("acik"); }, sn * 1000);
    }
    function dokunuldu() { if (K.dokunuldu) return; K.dokunuldu = true; ip.classList.remove("acik"); clearTimeout(ipT); }
    var dokunAlan = liste ? bant : w;
    dokunAlan.addEventListener("pointerdown", function (e) { if (!liste && katmanAcik()) return; var r = bant.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && !(e.target.closest && e.target.closest("a,button,input,label,.kzg-cip,.kz-cip"))) dokunuldu(); }, true);

    /* ---- saat + nabız ---- */
    function nabiz(acik) { bant.classList.toggle("kab-nabiz", !!acik && !AZ); }
    var ipGos = false;
    function bitir() { K.T = SURE; K.oynuyor = false; K.bitti = true; tozIsik(false); seritYaz(); hudYaz(); nabiz(true); if (!K.dokunuldu) ipucuGoster(7); }
    var son = 0;
    function tik(now) {
      /* duvar saati: yavaş cihazda da açılış ~12 sn'de biter (atlanan karelerin kayıtları toplu yanar); > 500 ms boşluk = duraklama (gizli sekme, katman, uzun takılma) */
      var dt = son ? now - son : 0; if (dt > 500 || dt < 0) dt = 0; son = now;
      if (K.oynuyor && !K.surukle) { K.T += dt; if (K.T >= SURE) bitir(); else { tozIsik(false); seritYaz(); } }
      if (!ipGos && !AZ && K.T >= 2600) { ipGos = true; ipucuGoster(4.5); }
      return dt;
    }

    /* ---- döngü (bant): tek rAF; liste kipinde ortak GL döngüsü sahneyi çağırır, sahne K.tik(now) der ---- */
    var calis = false, istek = true;
    function aktif() { return !d.hidden && !katmanAcik(); }
    function kare(now) {
      if (!aktif()) { calis = false; son = 0; return; }
      var dt = tik(now), dev = false;
      try { dev = tanim.kare ? !!tanim.kare(K, now, dt) : false; } catch (e) { w.console && console.error(e); }
      hudYaz(); K.ciz = (K.ciz || 0) + 1;
      if (K.oynuyor || dev) requestAnimationFrame(kare); else calis = false;
    }
    function uyan() { if (!calis && aktif()) { calis = true; son = 0; requestAnimationFrame(kare); } }
    if (!liste) {
      d.addEventListener("visibilitychange", function () { if (!d.hidden) uyan(); });
      new MutationObserver(function () { if (!katmanAcik()) uyan(); }).observe(H, { attributes: true, attributeFilter: ["class"] });
      var zz; w.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { K.yer = yerlesim(bant, ara, tanim.oran); boyut(); try { tanim.boyut && tanim.boyut(K); } catch (e) {} tozKur(); uyan(); }, 120); });
    }

    /* ---- başlat: aynı görevde toz boyanır (ilk boyamada dolu), sonra sahne kurar; açılış bir kare sonra başlar ---- */
    /* kab belgeye henüz eklenmemiş olabilir (cevap kalıbı kabı sahneden sonra ekler): ilk boyamadan önceki rAF'ta kurulur */
    /* başlık bloğunu izle: blok kabdan sonra kurulsa, yazı tipi geç gelse, boyu değişse ya da sayfa <html> sınıfını yeniden yazsa da
       yerleşim yeniden ölçülür (binme 0, yükleme sırasından bağımsız) */
    var izUst = null, izH = -1, izRO = null, izKare = 0, kurulu = false;
    function yeniden() {
      if (izKare) return; izKare = requestAnimationFrame(function () { izKare = 0;
        var o = bant.getBoundingClientRect(); K.yer = yerlesim(bant, ara, tanim.oran);
        var u = d.querySelector(".kzg-ust, .kz-ust"); izH = u ? Math.round(u.getBoundingClientRect().height) : -1;
        var r = bant.getBoundingClientRect();
        if (kurulu && (Math.abs(r.top - o.top) >= 1 || Math.abs(r.height - o.height) >= 1)) { boyut(); try { tanim.boyut && tanim.boyut(K); } catch (e) {} tozKur(); uyan(); } }); }
    function ustBagla() {
      var u = d.querySelector(".kzg-ust, .kz-ust"); if (!u || u === izUst) return; izUst = u;
      if (w.ResizeObserver) { if (izRO) izRO.disconnect(); izRO = new ResizeObserver(function () { var h = Math.round(izUst.getBoundingClientRect().height); if (h !== izH) yeniden(); }); izRO.observe(u); }
      yeniden();
    }
    if (!liste) {
      new MutationObserver(function () { if (!izUst || !izUst.isConnected) ustBagla(); }).observe(d.body || H, { childList: true, subtree: true });
      new MutationObserver(function () { var y = K.yer || {}; if (y.oz === 1 && !H.classList.contains("kab-oz1")) H.classList.add("kab-oz1"); if (y.oz === 0 && !H.classList.contains("kab-oz0")) H.classList.add("kab-oz0"); }).observe(H, { attributes: true, attributeFilter: ["class"] });
      try { d.fonts && d.fonts.ready.then(function () { yeniden(); }); } catch (e) {}
      w.addEventListener("load", function () { yeniden(); });
      ustBagla();
    }
    function basla() {
      K.yer = yerlesim(bant, ara, tanim.oran); kurulu = true;
      boyut();
      try { tanim.kur && tanim.kur(K); } catch (e) { w.console && console.error(e); }
      tozKur(); seritYaz(); hudYaz();
      if (AZ) { bitir(); try { tanim.son && tanim.son(K); } catch (e) {} }
      else requestAnimationFrame(function () { K.oynuyor = true; son = 0; uyan(); });
    }
    if (!liste) {
      var bekN = 0;
      (function bek() { var r = bant.getBoundingClientRect(); if ((r.width < 2 || r.height < 2) && bekN++ < 120) requestAnimationFrame(bek); else basla(); })();
    } else {
      boyut(); seritYaz();
      K.bolgeBoyut = function () { boyut(); try { tanim.boyut && tanim.boyut(K); } catch (e) {} tozKur(); };
      K.baslat = function () { if (AZ) bitir(); else if (!K.oynuyor && !K.bitti && K.T === 0) { K.oynuyor = true; son = 0; } };
    }
    kap.classList.add("hazir"); KABLAR.push(K);
    return K;
  }

  w.kzKab = { SURUM: "2026-10-26d", SURE: SURE, AZ: AZ, DPR: DPR, sahne: sahne, yerlesim: yerlesim, MIN_H: MIN_H,
    sayi: sayi, toplamTutar: toplamTutar, SOZLUK: (function () { var o = {}; Object.keys(SOZ).forEach(function (k) { o[k] = SOZ[k][EN ? 1 : 0]; }); return o; })(),
    olcum: function () { return KABLAR.map(function (K) { var r = K.bant.getBoundingClientRect(); return { y: Math.round(r.top), h: Math.round(r.height), x: Math.round(r.left), w: Math.round(r.width), T: Math.round(K.T), bitti: K.bitti, toz: +K.bant.dataset.toz || 0, yanan: +K.bant.dataset.yanan || 0, nabiz: K.bant.classList.contains("kab-nabiz"), hud: K.arayuz.querySelector(".kab-hud").innerText, ipucu: K.bant.dataset.ipucu === "1", kare: K.ciz || 0 }; }); } };
})();
