/* RECLA DERİNLİK MOTORU · motor3b.js (25 Eki sahne-3b/motor3b.js tur 5'ten; kab.js ile çalışan sürüm).
   Çizim dili landing Beyni'nin kendisi (assets/sahne-beyin/sahne.js): aynı nokta formülü (yumuşak disk (1-r)², additive ONE,ONE,
   derinlik sisi sis = 1-(w-uzak)·0,45, nokta boyu min(W,H)·dpr/400), aynı ışık spritesı exp(-4r)+0,35(1-r), aynı renkli tel hattı,
   aynı perspektif/bakış matrisleri (sahne.js perspektif · bak · carp · yansit). Beyin bulutu BURADA ÇİZİLMEZ: motor yalnız sayfanın kendi
   kayıtlarını derinlikte çizer; Çekirdek ve robot nöron kümesi yalnız sahne isterse ve küçük (sahne.js sahneKur ile aynı geometri).
   Biçim değişmez: z=0 düzlemi sayfanın 2B pikseline birebir düşer (s = H/6 px/birim, kamera uzaklığı D = 3/tan(fov/2)); derinlikteki
   öğe perspektif telafisiyle (f = (D-z)/D) dinlenme kamerasında yine 2B pikseline düşer, derinlik yalnız eksen dışı paralaksta açılır.
   Zaman: kab saatine bağlı (her kaydın t'si 0..1; kab 12 sn'de oynatır, kab bitince hepsi yanar; kayıt gelince kısa parlama = kab tozu gibi).
   Kenar: reduced-motion tek durgun kare · WebGL2 yoksa kurulmaz · görünmezken ve gizli sekmede kare yok · DPR ≤ 2. */
(function () {
  "use strict";
  if (window.kzMotor3b) return;
  var RGB = { mavi: [0.36, 0.62, 1.0], yesil: [0.204, 0.78, 0.349], altin: [1, 0.77, 0.24], mercan: [1, 0.42, 0.40], beyaz: [0.90, 0.95, 1.0],
    soluk: [0.62, 0.66, 0.80], mor: [0.56, 0.46, 1.0], turkuaz: [0.25, 0.92, 0.80], tuz: [0.88, 0.48, 0.34], amber: [1, 0.773, 0.239], sonuk: [0.42, 0.45, 0.50], gri: [0.55, 0.60, 0.72] };
  /* hareket sınıfı renkleri · sahne.js RENK ile aynı (H1 okunan … H18 yayınlanan) */
  var SINIF = [null, [0.36, 0.62, 1.0], [0.30, 0.82, 1.0], [0.56, 0.46, 1.0], [1.0, 0.42, 0.40], [0.80, 0.88, 1.0], [0.25, 0.92, 0.80], [1.0, 0.82, 0.40], [1.0, 0.80, 0.30], [0.48, 0.70, 1.0],
    [0.26, 0.50, 1.0], [0.70, 0.56, 1.0], [1.0, 0.66, 0.30], [0.55, 0.60, 0.72], [0.62, 0.66, 0.80], [1.0, 0.58, 0.30], [0.50, 0.54, 0.64], [0.60, 1.0, 0.50], [1.0, 1.0, 1.0]];
  /* --- matrisler (sahne.js ile aynı formül) --- */
  function perspektif(fov, a, n, f) { var t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]; }
  function bak(e, c, u) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  function carp(a, b) { var o = new Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
  function yansit(m, p) { var x = p[0], y = p[1], z = p[2]; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]]; }
  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* --- shader'lar: sahne.js VS_NOKTA/FS_NOKTA + kayıt zamanı (aT) · VS_HAT2/FS_HAT2 + sis · VS_ISIK/FS_ISIK --- */
  var HASH = "uint hs(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}float hf(uint x){return float(hs(x))/4294967295.0;}";
  var VS_N = "#version 300 es\nprecision highp float;" + HASH + "in vec3 aP;in vec3 aC;in float aS;in float aT;uniform mat4 uM;uniform vec4 uPrm;out vec4 vC;" +
    "void main(){uint id=uint(gl_VertexID);vec3 s=normalize(vec3(hf(id*3u)-.5,hf(id*3u+1u)-.5,hf(id*3u+2u)-.5)+1e-4)*(1.6+2.4*hf(id+7u));" +
    "float d=hf(id*5u+11u)*.5;float k=clamp((uPrm.y-d)/.5,0.,1.);k=k*k*(3.-2.*k);vec4 c=uM*vec4(mix(s,aP,k),1.);gl_Position=c;" +
    "float on=aT<0.?1.:step(aT,uPrm.w);float fl=(aT>=0.&&uPrm.w-aT>=0.&&uPrm.w-aT<.05)?1.-(uPrm.w-aT)/.05:0.;" +
    "float sz=aS*uPrm.x/c.w*(1.+fl*.9);gl_PointSize=on>0.?clamp(sz,1.,64.):0.;float sis=clamp(1.-(c.w-uPrm.z)*.45,.25,1.);" +
    "vC=vec4(mix(aC,vec3(1.,.97,.9),fl*.6)*sis*(.6+.4*k)*(1.+fl*.5),1.);}";
  var FS_N = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;vec3 c=vC.rgb*(1.-r)*(1.-r);o=vec4(c,max(c.r,max(c.g,c.b)));}";
  var VS_H = "#version 300 es\nprecision highp float;in vec4 aP;in vec4 aC;uniform mat4 uM;uniform vec4 uPrm;uniform float uG;out vec4 vC;void main(){vec4 c=uM*vec4(aP.xyz,1.);gl_Position=c;float sis=clamp(1.-(c.w-uPrm.z)*.45,.25,1.);float g=clamp((uPrm.y-.55)/.45,0.,1.);vC=vec4(min(vec3(1.),aC.rgb*aP.w*aC.a*uG)*sis*g,1.);}";
  var FS_H = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){o=vec4(vC.rgb,max(vC.r,max(vC.g,vC.b)));}";
  var VS_I = "#version 300 es\nprecision highp float;in vec4 aP;in vec4 aC;uniform mat4 uM;uniform vec4 uPrm;out vec4 vC;void main(){vec4 c=uM*vec4(aP.xyz,1.);gl_Position=c;gl_PointSize=clamp(aP.w*uPrm.x/c.w,1.,128.);float g=clamp((uPrm.y-.55)/.45,0.,1.);vC=vec4(aC.rgb,aC.a*g);}";
  var FS_I = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;float f=exp(-r*4.)+.35*(1.-r);vec3 c=vC.rgb*vC.a*f;o=vec4(c,max(c.r,max(c.g,c.b)));}";

  function renk(r) { return typeof r === "string" ? (RGB[r] || RGB.soluk) : r; }

  window.kzMotor3b = { RGB: RGB, SINIF: SINIF, perspektif: perspektif, bak: bak, carp: carp, yansit: yansit, rnd: rnd, SURUM: "2026-10-27 tur4b" };
  /* kur: tuval + seçenekler → motor. o.sakin (reduced-motion) · o.dpr */
  window.kzMotor3b.kur = function (tuval, o) {
    var gl = null;
    try { gl = tuval.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
    if (!gl) return null;
    function prog(vs, fs) {
      function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
    }
    var pN, pH, pI;
    try { pN = prog(VS_N, FS_N); pH = prog(VS_H, FS_H); pI = prog(VS_I, FS_I); } catch (e) { if (window.console) console.error("motor3b shader", e); return null; }
    var U = { nM: gl.getUniformLocation(pN, "uM"), nP: gl.getUniformLocation(pN, "uPrm"), hM: gl.getUniformLocation(pH, "uM"), hP: gl.getUniformLocation(pH, "uPrm"), hG: gl.getUniformLocation(pH, "uG"), iM: gl.getUniformLocation(pI, "uM"), iP: gl.getUniformLocation(pI, "uPrm") };
    function vao(p, adlar, boylar, adim) { var v = gl.createVertexArray(); gl.bindVertexArray(v); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); var off = 0;
      adlar.forEach(function (a, i) { var l = gl.getAttribLocation(p, a); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, boylar[i], gl.FLOAT, false, adim, off); off += boylar[i] * 4; }); gl.bindVertexArray(null); return { v: v, b: b, n: 0 }; }
    var vN = vao(pN, ["aP", "aC", "aS", "aT"], [3, 3, 1, 1], 32), vH = vao(pH, ["aP", "aC"], [4, 4], 32), vI = vao(pI, ["aP", "aC"], [4, 4], 32), vY = vao(pH, ["aP", "aC"], [4, 4], 32), vG = vao(pH, ["aP", "aC"], [4, 4], 32), sonGrup = null;
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    var kayip = false; tuval.addEventListener("webglcontextlost", function (e) { e.preventDefault(); kayip = true; });
    var dpr = Math.min(2, o.dpr || window.devicePixelRatio || 1), sakin = !!o.sakin;
    /* dinlenme gözü (goz0): eksen dışı kamera z=0 düzlemini piksel piksel sabit tutar; derin katmanlar sağ-alta açılır (derinlik dinlenmede de görünür, 25 Eki tur 5'te yalnız paralaksta açılıyordu)
       sisUzak: sis referansı derine kaydırılır (derin katman %25'e sönmesin); cizgiKazanc: tel çizgisi parlaklığı */
    var M = { W: 1, H: 1, s: 1, D: 1, fov: 0.7, asp: 1, kayit: 0, nokta: 0, cizgi: 0, isik: 0, hedefler: [], bicim: [], sonM: null, giris: sakin ? 1 : 0.55, T: 0, yaw: 0, pitch: 0,
      goz0: o.goz0 || [1.1, -0.55], sisUzak: o.sisUzak == null ? 0.9 : o.sisUzak, cizgiKazanc: o.cizgiKazanc || 1.6,
      /* yörünge kamerası (tur 2, landing/çekirdek düzeni): kamera = { yaw, pitch, uzak, hedef:[x,y,z] } verilirse eksen dışı paralaks yerine
         kamera sahnenin içinde döner (goz = hedef + (sin yaw·cos pitch, sin pitch, cos yaw·cos pitch)·uzak); perspektif telafisi kapanır (gerçek uzay) */
      kamera: o.kamera || null, yakinEsik: 0, grup: null, G: {}, yakinCizgi: 0, ekranKaydir: [0, 0], ana: null };
    function doldur(v, dizi, n) { gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferData(gl.ARRAY_BUFFER, dizi, gl.STATIC_DRAW); v.n = n; }
    /* px (bant koordinatı; z px, eksi = derin) → dünya; perspektif telafisi */
    function w(x, y, z) { z = (z || 0) / M.s; var f = M.kamera ? 1 : (M.D - z) / M.D; return [(x - M.W / 2) / M.s * f, (M.H / 2 - y) / M.s * f, z]; }
    M.w = w;
    M.boyut = function (W, H) {
      M.W = Math.max(1, W); M.H = Math.max(1, H); M.asp = M.W / M.H; M.fov = M.asp < 0.8 ? 0.95 : 0.7; M.s = M.H / 6; M.D = 3 / Math.tan(M.fov / 2);
      tuval.width = Math.max(1, Math.round(M.W * dpr)); tuval.height = Math.max(1, Math.round(M.H * dpr));
    };
    /* geometri kurucu: f(E) sahnenin derinlik tanımı */
    M.kur = function (f) {
      var N = [], H = [], I = [], hedefler = [], bicim = [], kayit = 0, Y = [], G = {}, disi = { N: [], H: [], I: [] }, acikD = null, ana = null, ekler = [];
      (M.ekler || []).forEach(function (e) { if (e.v) { gl.deleteBuffer(e.v.b); gl.deleteVertexArray(e.v.v); } });
      function nokta(p, r, boy, t, kay) { var c = renk(r); N.push(p[0], p[1], p[2], c[0], c[1], c[2], boy == null ? 2.2 : boy, t == null ? -1 : t); if (kay !== false) kayit++; }
      function cizgiD(D, a, b, r, al) { var c = renk(r); D.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al == null ? 0.3 : al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al == null ? 0.3 : al); }
      function cizgi(a, b, r, al) { var c = renk(r); H.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al == null ? 0.3 : al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al == null ? 0.3 : al); }
      var E = {
        W: M.W, H: M.H, s: M.s, D: M.D, RGB: RGB, SINIF: SINIF, rnd: rnd, w: w,
        p: function (x, y, z) { return w(x, y, z); },
        /* kayıt noktası: (x,y,z) px · renk · boy px · t 0..1 (-1: hep) · kayit (true: sayılır) */
        n: function (x, y, z, r, boy, t, kay) { nokta(w(x, y, z), r, boy, t, kay); },
        nd: function (p, r, boy, t, kay) { nokta(p, r, boy, t, kay); },
        c: function (a, b, r, al) { cizgi(w(a[0], a[1], a[2]), w(b[0], b[1], b[2]), r, al); },
        cd: function (a, b, r, al) { cizgi(a, b, r, al); },
        /* yakın tel: yalnız kamera yakınlaşınca (uzak < yakinEsik) görünür, eşiğe doğru söner · grup teli: yalnız o gruptan bir hedefin kartı açıkken */
        cy: function (a, b, r, al) { cizgiD(Y, w(a[0], a[1], a[2]), w(b[0], b[1], b[2]), r, al); },
        cg: function (a, b, r, al, grup) { cizgiD(G[grup] = G[grup] || [], w(a[0], a[1], a[2]), w(b[0], b[1], b[2]), r, al); },
        yol: function (pts, z, r, al, kapali) { for (var i = 1; i < pts.length + (kapali ? 1 : 0); i++) { var a = pts[i - 1], b = pts[i % pts.length]; E.c([a[0], a[1], z], [b[0], b[1], z], r, al); } },
        halka: function (cx, cy, rx, ry, z, r, al, n, a0, a1) { var pts = [], A0 = a0 || 0, A1 = a1 == null ? Math.PI * 2 : a1; n = n || 40; for (var i = 0; i <= n; i++) { var a = A0 + (A1 - A0) * i / n; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } E.yol(pts, z, r, al); },
        /* tel kafes kutu (Çekirdek dili); acik: üst yüz yok (tank) */
        kutu: function (x0, y0, x1, y1, z0, z1, r, al, acik) {
          var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
          var KE = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [1, 5], [2, 6], [3, 7]]; if (!acik) KE = KE.concat([[4, 5], [5, 6], [6, 7], [7, 4]]);
          KE.forEach(function (e) { E.c(K[e[0]], K[e[1]], r, al); });
        },
        isik: function (x, y, z, boy, r, al) { var p = w(x, y, z), c = renk(r); I.push(p[0], p[1], p[2], boy, c[0], c[1], c[2], al == null ? 0.5 : al); },
        /* dokununca ad: px nokta + metin (dizge ya da işlev); yalnız sayfadaki/kayıttaki gerçek ad */
        hedef: function (x, y, z, metin, renk, grup) { hedefler.push({ p: w(x, y, z), m: metin, renk: renk, grup: grup }); },
        /* biçim örtüşmesi ölçümü: 2B kutusu (px) ↔ derinlikteki aynı öğenin kutusu */
        /* ölçüm dışı geometri: olcKapa() … olcAc() arasına çizilenler (canlı bulut · robot · ray · kadro) sınır kutusuna ve merkeze GİRMEZ (tur 4, kullanıcı: merkez = tasarlanmış geometri) */
        /* ek: canlı/büyük nokta bulutu kare başına PARÇA PARÇA kurulur (kurulum sıçraması yok): f(E2, k, P) k. parçayı çizer (nokta sırası i: i % P === k);
           n = en çok nokta; ölçüm (sınır kutusu) dışıdır; ilk kare tasarlanmış geometriyle hemen çıkar */
        ek: function (n, f) { ekler.push({ n: n, f: f, dizi: new Float32Array(Math.max(8, n * 8)), say: 0, v: null, parca: Math.max(1, Math.ceil(n / 6000)), k: 0 }); },
        olcKapa: function () { if (!acikD) acikD = { N: N.length, H: H.length, I: I.length }; },
        olcAc: function () { if (!acikD) return; disi.N.push([acikD.N, N.length]); disi.H.push([acikD.H, H.length]); disi.I.push([acikD.I, I.length]); acikD = null; },
        /* ana nesne (tank · düğüm bulutu · kemer): px kutusu; kamera bunu başlığın altına sığdırır, ölçüm merkezini verir */
        ana: function (ad, x0, y0, x1, y1, z0, z1) { var dd = []; [x0, x1].forEach(function (x) { [y0, y1].forEach(function (y) { [z0 || 0, z1 || 0].forEach(function (z) { dd.push(w(x, y, z)); }); }); }); ana = { ad: ad, d: dd }; },
        bicim: function (ad, x0, y0, x1, y1, z0, z1) { var dd = []; [x0, x1].forEach(function (x) { [y0, y1].forEach(function (y) { [z0 || 0, z1 || 0].forEach(function (z) { dd.push(w(x, y, z)); }); }); }); bicim.push({ ad: ad, px: [[x0, y0], [x1, y1]], d: dd }); },
        /* git rayı: sayfa dosyasının geçmişi; tik = commit, nokta = değişen satır (ek yeşil · sil mercan), derinliğe dizilir */
        ray: function (x0, x1, y, z, commit, dz) {
          var n = commit.length; if (!n) return 0; dz = dz || 14; var r = rnd(1844), say = 0;
          E.c([x0, y, z], [x1, y, z], "soluk", 0.2);
          commit.forEach(function (c, i) { var x = x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5), t = (i + 0.5) / n; E.c([x, y - 2, z], [x, y + 2, z], "beyaz", 0.5);
            for (var j = 0; j < c[0] + c[1]; j++, say++) E.n(x + (r() - 0.5) * 2.2, y - Math.floor(j / 30) * 1.7, z - (j % 30) / 30 * dz * 2 + dz, j < c[0] ? "yesil" : "mercan", 1.9, t); });
          return say;
        },
        /* küçük akış çizgesi (n düğüm, b bağ): BFS katmanları x'e, katman içi y'ye; (cx,cy) merkez, gen px */
        akis: function (ak, cx, cy, z, gen, yuk, boy, r, al, t0, t1) {
          var n = ak.n, giren = new Array(n).fill(0), cik = []; for (var i = 0; i < n; i++) cik.push([]);
          ak.b.forEach(function (e) { giren[e[1]]++; cik[e[0]].push(e[1]); });
          var kat = new Array(n).fill(-1), q = []; for (i = 0; i < n; i++) if (!giren[i]) { kat[i] = 0; q.push(i); }
          while (q.length) { var a = q.shift(); cik[a].forEach(function (b) { if (kat[b] < 0) { kat[b] = kat[a] + 1; q.push(b); } }); }
          var mk = 0; for (i = 0; i < n; i++) { if (kat[i] < 0) kat[i] = 0; mk = Math.max(mk, kat[i]); }
          var say = {}, sira = new Array(n); for (i = 0; i < n; i++) { sira[i] = say[kat[i]] = (say[kat[i]] || 0) + 1; }
          var P = new Array(n), h = yuk || gen * 0.55;
          for (i = 0; i < n; i++) { var x = cx + (mk ? (kat[i] / mk - 0.5) : 0) * gen, k = say[kat[i]], y = cy + (k > 1 ? (sira[i] - 1) / (k - 1) - 0.5 : 0) * h * Math.min(1, k / 4); P[i] = [x, y, z]; }
          ak.b.forEach(function (e) { E.c(P[e[0]], P[e[1]], r, al == null ? 0.18 : al); });
          for (i = 0; i < n; i++) E.n(P[i][0], P[i][1], z, r, boy || 2.4, t0 == null ? -1 : t0 + (t1 - t0) * (mk ? kat[i] / mk : 0));
          return P;
        },
        /* robot nöron kümesi (sahne.js: her koşu bir nöron, s = .03+.007√n, gauss) */
        kume: function (x, y, z, n, r, gen, t) { var rr = rnd(7 + n), s = (0.03 + 0.007 * Math.sqrt(n)) * gen * 1.4;
          for (var j = 0; j < n; j++) { var u1 = rr(), u2 = rr(), u3 = rr(), g1 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2), g2 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.sin(2 * Math.PI * u2), g3 = Math.sqrt(-2 * Math.log(u3 + 1e-9)) * Math.cos(2 * Math.PI * rr());
            E.n(x + g1 * s * 0.5, y + g2 * s * 0.5, z + g3 * s * 0.5, r, 1.7, t == null ? -1 : t); } },
        /* Çekirdek (sahne.js sahneKur ile aynı geometri: 520 öz nokta · 5 lob · 9×10 halka · 491 modül kabuğu · ikosa tel kafes · sarmal · okuyucu halka); gen px */
        cekirdek: function (x, y, z, gen) {
          var rc = rnd(20261017), k = gen / 0.085;
          function cn(dx, dy, dz, r, boy) { nokta(w(x + dx * k, y - dy * k, z + dz * k), r, boy, -1, false); }
          for (var i0 = 0; i0 < 520; i0++) { var u0 = rc() * 2 - 1, p0 = rc() * Math.PI * 2, q0 = Math.sqrt(1 - u0 * u0), r0 = 0.015 * Math.sqrt(rc()); cn(q0 * Math.cos(p0) * r0, u0 * r0, q0 * Math.sin(p0) * r0, "altin", 2.2); }
          for (var e0 = 0; e0 < 5; e0++) { var a0 = e0 / 5 * Math.PI * 2, ex = Math.cos(a0) * 0.027, ey = Math.sin(a0 * 2) * 0.004, ez = Math.sin(a0) * 0.027;
            for (var j0 = 0; j0 < 60; j0++) { var v0 = rc() * 2 - 1, w0 = rc() * Math.PI * 2, s0 = Math.sqrt(1 - v0 * v0), t0 = 0.0065 * Math.pow(rc(), 0.4); cn(ex + s0 * Math.cos(w0) * t0, ey + v0 * t0, ez + s0 * Math.sin(w0) * t0, [1, 0.6, 0], 2.0); } }
          for (var k0 = 0; k0 < 9; k0++) { var b0 = k0 / 9 * Math.PI * 2; for (var m0 = 0; m0 < 10; m0++) { var bb0 = b0 + (m0 / 10) * (Math.PI * 2 / 9); cn(Math.cos(bb0) * 0.041, 0, Math.sin(bb0) * 0.041, m0 ? [1, 0.82, 0.5] : [0.62, 0.82, 1], 2.2); } }
          var ao = Math.PI * (3 - Math.sqrt(5));
          for (var n0 = 0; n0 < 491; n0++) { var y0 = 1 - (n0 / 490) * 2, rr0 = Math.sqrt(1 - y0 * y0), th0 = ao * n0; cn(Math.cos(th0) * rr0 * 0.063, y0 * 0.063, Math.sin(th0) * rr0 * 0.063, n0 === 0 ? [0.62, 0.82, 1] : [0.36, 0.62, 1], 1.8); }
          var ph = (1 + Math.sqrt(5)) / 2, V0 = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]];
          var E0 = [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]];
          E0.forEach(function (ed) { var A = V0[ed[0]], B = V0[ed[1]], la = Math.hypot(A[0], A[1], A[2]), lb = Math.hypot(B[0], B[1], B[2]);
            cizgi(w(x + A[0] / la * 0.082 * k, y - A[1] / la * 0.082 * k, z + A[2] / la * 0.082 * k), w(x + B[0] / lb * 0.082 * k, y - B[1] / lb * 0.082 * k, z + B[2] / lb * 0.082 * k), [1, 0.27, 0.23], 0.16); });
          for (var s2 = 0; s2 <= 180; s2++) { var t2 = s2 / 180, an2 = t2 * Math.PI * 2 * 2.6; cn(Math.cos(an2) * 0.074, -0.05 + t2 * 0.1, Math.sin(an2) * 0.074, "altin", 1.6); }
          for (var s3 = 0; s3 < 140; s3++) { var an3 = s3 / 140 * Math.PI * 2; cn(Math.cos(an3) * 0.069, Math.sin(an3) * 0.069 * Math.sin(0.35), Math.sin(an3) * 0.069 * Math.cos(0.35), [0.62, 0.82, 1], 1.8); }
          E.isik(x, y, z, 26 * gen / 8, [1, 0.9, 0.62], 0.5);
          for (var mb = 0; mb < 24; mb++) { var a1 = mb / 24 * Math.PI * 2; E.isik(x + Math.cos(a1) * 0.09 * k, y + Math.sin(a1) * 0.09 * k, z, 4 * gen / 8, "altin", 0.22); } /* MONEY IN halkası (ödül satırı 0: sönük) */
        }
      };
      try { f(E); } catch (e) { if (window.console) console.error("motor3b kur", e); }
      doldur(vN, new Float32Array(N), N.length / 8); doldur(vH, new Float32Array(H), H.length / 8); doldur(vI, new Float32Array(I), I.length / 8); doldur(vY, new Float32Array(Y), Y.length / 8); M.G = G; sonGrup = null; vG.n = 0;
      /* geometrik (hacimsel) merkez: bütün geometrinin (nokta · çizgi · ışık · yakın/grup telleri) 3B sınır kutusu merkezi; ağırlık merkezi (noktaların ortalaması) yalnız rapor için */
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], ag = [0, 0, 0], an = 0;
      if (acikD) E.olcAc();
      function tara(D, adim, dis) { var di = 0; for (var i = 0; i + 2 < D.length; i += adim) { while (dis && di < dis.length && i >= dis[di][1]) di++; if (dis && di < dis.length && i >= dis[di][0]) continue; for (var k = 0; k < 3; k++) { var v = D[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; } } }
      tara(N, 8, disi.N); tara(H, 8, disi.H); tara(I, 8, disi.I); tara(Y, 8); Object.keys(G).forEach(function (g) { tara(G[g], 8); });
      for (var ai = 0; ai + 2 < N.length; ai += 8) { ag[0] += N[ai]; ag[1] += N[ai + 1]; ag[2] += N[ai + 2]; an++; }
      if (mn[0] > mx[0]) { mn = [0, 0, 0]; mx = [0, 0, 0]; }
      M.sinir = [mn, mx]; M.merkez = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]; M.agirlik = an ? [ag[0] / an, ag[1] / an, ag[2] / an] : M.merkez.slice();
      M.yaricap = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2;
      if (ana) { var an0 = [1e9, 1e9, 1e9], an1 = [-1e9, -1e9, -1e9]; ana.d.forEach(function (q) { for (var k = 0; k < 3; k++) { an0[k] = Math.min(an0[k], q[k]); an1[k] = Math.max(an1[k], q[k]); } });
        M.ana = { ad: ana.ad, d: ana.d, sinir: [an0, an1], merkez: [(an0[0] + an1[0]) / 2, (an0[1] + an1[1]) / 2, (an0[2] + an1[2]) / 2], yari: Math.max(an1[0] - an0[0], an1[1] - an0[1], an1[2] - an0[2]) / 2, yaricap: Math.hypot(an1[0] - an0[0], an1[1] - an0[1], an1[2] - an0[2]) / 2 }; } else M.ana = null;
      M.ekler = ekler; M.kayitTaban = kayit;
      M.nokta = vN.n; M.cizgi = vH.n / 2; M.yakinCizgi = vY.n / 2; M.grupCizgi = Object.keys(G).reduce(function (t, k) { return t + G[k].length / 16; }, 0); M.isik = vI.n; M.kayit = kayit; M.hedefler = hedefler; M.bicim = bicim;
      return M;
    };
    /* ek parçası: bir karede en çok bir parça; true = kalan var */
    M.ekAdim = function () { var E = null; for (var i = 0; i < (M.ekler || []).length; i++) if (M.ekler[i].k < M.ekler[i].parca) { E = M.ekler[i]; break; } if (!E) return false;
      var E2 = { n: function (x, y, z, r, boy, t) { if (E.say * 8 + 8 > E.dizi.length) return; var p = w(x, y, z), c = renk(r), o = E.say * 8; E.dizi[o] = p[0]; E.dizi[o + 1] = p[1]; E.dizi[o + 2] = p[2]; E.dizi[o + 3] = c[0]; E.dizi[o + 4] = c[1]; E.dizi[o + 5] = c[2]; E.dizi[o + 6] = boy == null ? 2.2 : boy; E.dizi[o + 7] = t == null ? -1 : t; E.say++; }, SINIF: SINIF, RGB: RGB, rnd: rnd };
      try { E.f(E2, E.k, E.parca); } catch (e) { if (window.console) console.error("motor3b ek", e); } E.k++;
      if (!E.v) E.v = vao(pN, ["aP", "aC", "aS", "aT"], [3, 3, 1, 1], 32); gl.bindBuffer(gl.ARRAY_BUFFER, E.v.b); gl.bufferData(gl.ARRAY_BUFFER, E.dizi.subarray(0, E.say * 8), gl.STATIC_DRAW); E.v.n = E.say;
      var top = 0; M.ekler.forEach(function (e) { top += e.v ? e.v.n : 0; }); M.nokta = vN.n + top; M.kayit = M.kayitTaban + top; M.ekNokta = top;
      return M.ekler.some(function (e) { return e.k < e.parca; }); };
    M.ekBekliyor = function () { return (M.ekler || []).some(function (e) { return e.k < e.parca; }); };
    /* eksen dışı paralaks (sahne-3b tur 5): göz (ex,ey) kayar, z=0 düzlemi piksel piksel sabit, derinlik katmanları z ile orantılı kayar */
    function matris() {
      if (M.kamera) { var k = M.kamera, cp = Math.cos(k.pitch), goz = [k.hedef[0] + Math.sin(k.yaw) * cp * k.uzak, k.hedef[1] + Math.sin(k.pitch) * k.uzak, k.hedef[2] + Math.cos(k.yaw) * cp * k.uzak];
        var Mk = carp(perspektif(M.fov, M.asp, 0.05, 200), bak(goz, k.hedef, [0, 1, 0])), sx = M.ekranKaydir[0], sy = M.ekranKaydir[1];
        if (sx || sy) for (var c4 = 0; c4 < 4; c4++) { Mk[c4 * 4] += sx * Mk[c4 * 4 + 3]; Mk[c4 * 4 + 1] += sy * Mk[c4 * 4 + 3]; }   /* mercek kayması (NDC) */
        return Mk; }
      var ex = M.goz0[0] + M.yaw, ey = M.goz0[1] + M.pitch, P = perspektif(M.fov, M.asp, 0.05, 200), t = 1 / Math.tan(M.fov / 2);
      P[8] = -(t / M.asp) * ex / M.D; P[9] = -t * ey / M.D;
      return carp(P, bak([ex, ey, M.D], [ex, ey, 0], [0, 1, 0]));
    }
    /* kare: T 0..1 (kab saati; bitince 1) */
    M.ciz = function (T) {
      if (kayip) return;
      M.T = T; var Mx = matris(); M.sonM = Mx;
      var uz = M.kamera ? M.kamera.uzak : M.D;
      var prm = new Float32Array([Math.min(M.W, M.H) * dpr / 400 * (M.asp < 0.8 ? 1.9 : 1.1) * uz / (M.asp < 0.8 ? 5.0 : 3.2), M.giris, uz + M.sisUzak, T]), m4 = new Float32Array(Mx);
      gl.viewport(0, 0, tuval.width, tuval.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (vH.n || vY.n || M.grup != null) { gl.useProgram(pH); gl.uniformMatrix4fv(U.hM, false, m4); gl.uniform4fv(U.hP, prm);
        if (vH.n) { gl.uniform1f(U.hG, M.cizgiKazanc); gl.bindVertexArray(vH.v); gl.drawArrays(gl.LINES, 0, vH.n); }
        var yf = (vY.n && M.kamera && M.yakinEsik) ? Math.max(0, Math.min(1, (M.yakinEsik - M.kamera.uzak) / (M.yakinEsik * 0.35))) : 0; M.yakinOran = yf;
        if (yf > 0) { gl.uniform1f(U.hG, M.cizgiKazanc * yf); gl.bindVertexArray(vY.v); gl.drawArrays(gl.LINES, 0, vY.n); }
        if (M.grup != null && M.G[M.grup]) { if (sonGrup !== M.grup) { doldur(vG, new Float32Array(M.G[M.grup]), M.G[M.grup].length / 8); sonGrup = M.grup; } gl.uniform1f(U.hG, M.cizgiKazanc); gl.bindVertexArray(vG.v); gl.drawArrays(gl.LINES, 0, vG.n); } }
      if (vN.n || (M.ekler && M.ekler.length)) { gl.useProgram(pN); gl.uniformMatrix4fv(U.nM, false, m4); gl.uniform4fv(U.nP, prm); if (vN.n) { gl.bindVertexArray(vN.v); gl.drawArrays(gl.POINTS, 0, vN.n); }
        (M.ekler || []).forEach(function (e) { if (e.v && e.v.n) { gl.bindVertexArray(e.v.v); gl.drawArrays(gl.POINTS, 0, e.v.n); } }); }
      if (vI.n) { gl.useProgram(pI); gl.uniformMatrix4fv(U.iM, false, m4); gl.uniform4fv(U.iP, prm); gl.bindVertexArray(vI.v); gl.drawArrays(gl.POINTS, 0, vI.n); }
      gl.bindVertexArray(null);
    };
    /* dünya → bant px */
    M.px = function (p) { var c = yansit(M.sonM || matris(), p); if (c[3] <= 0) return null; return [(c[0] / c[3] + 1) / 2 * M.W, (1 - c[1] / c[3]) / 2 * M.H]; };
    M.dokun = function (mx, my, esik) { var en = null, enD = esik || 26; M.hedefler.forEach(function (h) { var q = M.px(h.p); if (!q) return; var dd = Math.hypot(q[0] - mx, q[1] - my); if (dd < enD) { enD = dd; en = { h: h, x: q[0], y: q[1] }; } }); return en; };
    M.iou = function () {
      return M.bicim.map(function (b) {
        var a = [b.px[0][0], b.px[0][1], b.px[1][0], b.px[1][1]], c = [1e9, 1e9, -1e9, -1e9];
        b.d.forEach(function (q) { var k = M.px(q); if (!k) return; c[0] = Math.min(c[0], k[0]); c[1] = Math.min(c[1], k[1]); c[2] = Math.max(c[2], k[0]); c[3] = Math.max(c[3], k[1]); });
        [a, c].forEach(function (k) { k[0] -= 2; k[1] -= 2; k[2] += 2; k[3] += 2; });
        var ix = Math.max(0, Math.min(a[2], c[2]) - Math.max(a[0], c[0])), iy = Math.max(0, Math.min(a[3], c[3]) - Math.max(a[1], c[1])), ke = ix * iy, bi = (a[2] - a[0]) * (a[3] - a[1]) + (c[2] - c[0]) * (c[3] - c[1]) - ke;
        return { ad: b.ad, iou: +(ke / Math.max(1e-6, bi)).toFixed(3) };
      });
    };
    M.kayipMi = function () { return kayip; };
    M.ekranKutu = function (pts) { var b = [1e9, 1e9, -1e9, -1e9]; pts.forEach(function (p) { var q = M.px(p); if (!q) return; b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); return b[0] > b[2] ? null : b; };
    /* yörünge kamerasında ekranın (sx,sy) noktasının hedef düzlemindeki dünya karşılığı (çekirdek.js ekranNoktasi) */
    M.ekranNoktasi = function (sx, sy) { var k = M.kamera; if (!k) return null; var th = Math.tan(M.fov / 2) * k.uzak, tw = th * M.asp, cp = Math.cos(k.pitch);
      var f = [-Math.sin(k.yaw) * cp, -Math.sin(k.pitch), -Math.cos(k.yaw) * cp], s = [-f[2], 0, f[0]], sl = Math.hypot(s[0], s[2]) || 1; s = [s[0] / sl, 0, s[2] / sl];
      var u = [-s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1]], nx = sx / M.W * 2 - 1, ny = 1 - sy / M.H * 2;
      return [0, 1, 2].map(function (i) { return k.hedef[i] + s[i] * nx * tw + u[i] * ny * th; }); };
    /* derinlik açıklığı: z px derinlikteki noktanın dinlenme kamerasında 2B pikselinden kayması (px) */
    M.aciklik = function (z) { var a = M.px(w(M.W / 2, M.H / 2, 0)), b = M.px(w(M.W / 2, M.H / 2, z)); return a && b ? +Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(1) : null; };
    return M;
  };
})();
