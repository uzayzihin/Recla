/* RECLA SAHNE KABI · derinlik katmanı · kab-derin.js. kab.js'e dokunmadan, derin kipe geçen sahne bunu yükler ve
   kzDerin.kur(K, tanim) der. Kab'ın bandına (toz tuvallerinin üstüne, sahnenin kendi tuvallerinin ALTINA) bir WebGL2 tuvali ekler;
   sahnenin 2B çizimi olduğu gibi en üstte kalır (biçim değişmez), derinlik = motor3b (landing çizici dili) ile aynı yerleşimin
   arkasına açılan katmanlar. Zaman kabın saati (K.T / K.SURE, K.bitti); paralaks yavaş yörünge (2 tur) + fare/dokunuş; durma kuralları
   kab ile aynı (görünmezken · gizli sekmede · katman açıkken (liste kipi hariç) kare yok; reduced-motion tek durgun kare; WebGL2 yoksa hiç kurulmaz).
   Dokununca ad: sahnenin kendi kartı açılmadıysa derinlikteki en yakın hedefin adı (yalnız sayfadaki metin + "N hareket · son 7 gün").
   Ölçüm: window.__kzDerin[ad] = { iou, kamera, olcum, hedefler } · bant.dataset.derin* */
(function () {
  "use strict";
  if (window.kzDerin) return;
  var d = document, H = d.documentElement, KOK = "/assets/sahne/motor3b.js", mP = null, hareketP = null;
  function motorYukle() {
    if (window.kzMotor3b) return Promise.resolve(window.kzMotor3b);
    return mP || (mP = new Promise(function (ok, red) { var s = d.createElement("script"); s.src = KOK; s.async = true; s.onload = function () { window.kzMotor3b ? ok(window.kzMotor3b) : red(new Error("motor3b yok")); }; s.onerror = function () { red(new Error("motor3b yüklenemedi")); }; d.head.appendChild(s); }));
  }
  function hareket() { return hareketP || (hareketP = fetch("/robots/hareket.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })); }
  function sayi(n) { return Number(n).toLocaleString("tr-TR"); }
  function katmanAcik() { return H.classList.contains("kz-acik") || H.classList.contains("kzg-acik"); }
  var KART = ".kzm-kart.acik, .kzr-et:not([hidden]), .kzm-et:not([hidden]), .kzh-et:not([hidden])";
  function sahneKarti(bant) { if (d.querySelector(KART)) return true; var e = bant.querySelector(".kz3-etiket"); return !!(e && e.style.display === "block"); }
  if (!d.getElementById("kab-derin-css")) { var st = d.createElement("style"); st.id = "kab-derin-css"; st.textContent = ".kab-derin{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0;transition:opacity .9s ease}.kab-derin.acik{opacity:1}.kab-derin-ad{position:absolute;z-index:4;max-width:270px;padding:6px 9px;border-radius:9px;background:rgba(8,11,20,.93);border:1px solid rgba(150,170,210,.22);color:#f2f4f8;font:500 12px/1.4 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;pointer-events:none;transform:translate(-50%,-118%);white-space:normal}html.kz-acik .kab-derin-ad,html.kzg-acik .kab-derin-ad{visibility:hidden}@media (prefers-reduced-motion:reduce){.kab-derin{transition:none}}"; (d.head || H).appendChild(st); }
  window.__kzDerin = window.__kzDerin || {};

  /* K: kab'ın verdiği nesne · tanim: sahnenin kzKab.sahne tanımı; tanim.derin = { ad, veri, kur(E, K, veri), hareket: false ise /robots/hareket.json okunmaz } */
  window.kzDerin = { SURUM: "2026-10-27", kur: function (K, tanim) {
    var D = tanim.derin, bant = K.bant, sakin = K.sakin || (window.kzKab && window.kzKab.AZ), liste = K.liste;
    if (!D || bant.querySelector(".kab-derin")) return null;
    if (!window.WebGL2RenderingContext) { bant.dataset.derin = "2B (WebGL2 yok)"; return null; }
    var tuval = d.createElement("canvas"); tuval.className = "kab-derin"; tuval.setAttribute("aria-hidden", "true");
    var isik = bant.querySelector(".kab-toz-isik"); if (isik && isik.nextSibling) bant.insertBefore(tuval, isik.nextSibling); else bant.appendChild(tuval);
    var ad = null, veri = null, M = null, hazir = false, basladi = false, calisiyor = false, gorunur = true, sonEtkin = 0, t0 = 0, px = 0, py = 0, hYaw = 0, hPitch = 0, girisBas = 0, kareN = 0, ilkKare = 0, hareketN = null;
    var veriP = D.veri ? fetch(D.veri).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
    function T() { return K.bitti ? 1 : Math.max(0, Math.min(1, K.T / K.SURE)); }
    function kur() {
      M.boyut(K.W, K.H);
      M.kur(function (E) { E.veri = veri; E.K = K; E.hareket = function (x, y, z, onek) { E.hedef(x, y, z, function () { return onek + (hareketN != null ? " · " + sayi(hareketN) + " hareket · son 7 gün" : ""); }); }; D.kur(E, K, veri); });
      bant.dataset.derinNokta = String(M.nokta); bant.dataset.derinCizgi = String(M.cizgi); bant.dataset.derinKayit = String(M.kayit);
    }
    function ciz() { M.ciz(T()); kareN++; if (!ilkKare) { ilkKare = Math.round(performance.now()); bant.dataset.derinIlkKare = String(ilkKare); } }
    function aktif() { return gorunur && !d.hidden && !(!liste && katmanAcik()); }
    function uyan() { sonEtkin = performance.now(); if (!calisiyor && aktif() && M && basladi && !sakin) { calisiyor = true; requestAnimationFrame(kare); } }
    function kare(simdi) {
      if (!aktif() || !M) { calisiyor = false; return; }
      if (M.giris < 1) M.giris = Math.min(1, 0.55 + 0.45 * (1 - Math.pow(1 - Math.min(1, (simdi - girisBas) / 1400), 3)));
      var t = (simdi - t0) / 1000, yor = t < 64 ? 0.025 * Math.sin(t * Math.PI * 2 / 32) * Math.min(1, t / 3) : 0;
      hYaw = yor * 16 + px * 0.9; hPitch = -py * 0.55;
      M.yaw += (hYaw - M.yaw) * 0.06; M.pitch += (hPitch - M.pitch) * 0.06;
      ciz();
      var is = M.giris < 1 || t < 64 || Math.abs(hYaw - M.yaw) + Math.abs(hPitch - M.pitch) > 1e-4 || simdi - sonEtkin < 1500 || (!K.bitti && K.oynuyor) || K.surukle;
      if (is) requestAnimationFrame(kare); else calisiyor = false;
    }
    /* başlangıç: motor + veri geldi VE sahne kendi yerleşimini kurdu (tanim.kur ya da liste kipinde ilk bolgeBoyut) — hangisi sonsa */
    function basla() {
      if (basladi || !M || !hazir || K.W < 2) return; basladi = true;
      kur(); t0 = girisBas = performance.now();
      if (sakin) M.giris = 1;
      ciz(); bant.dataset.derin = "WebGL2 · " + sayi(M.nokta) + " nokta · " + sayi(M.cizgi) + " çizgi";
      requestAnimationFrame(function () { tuval.classList.add("acik"); });
      window.__kzDerin[D.ad || tanim.ad] = { iou: function () { return M.iou(); }, kamera: function () { return { yaw: M.yaw, pitch: M.pitch }; },
        olcum: function () { return { kare: kareN, nokta: M.nokta, cizgi: M.cizgi, kayit: M.kayit, isik: M.isik, giris: M.giris, T: T(), ilkKare: ilkKare, hedef: M.hedefler.length, cizici: bant.dataset.derin, hareket: hareketN, aciklik: M.aciklik(-Math.min(M.W, M.H) * 0.4), goz: M.goz0 }; },
        hedefler: function () { return M.hedefler.map(function (h) { var q = M.px(h.p); return { m: typeof h.m === "function" ? h.m() : h.m, x: q && Math.round(q[0]), y: q && Math.round(q[1]) }; }); } };
      if (!sakin) uyan();
    }
    /* sahne kabı çoktan kurmuş olabilir (kab-derin.js sahne dosyasından sonra, eşzamansız yüklenir): toz basıldıysa yerleşim hazırdır */
    if (K.W > 1 && bant.dataset.toz != null) hazir = true;
    var eskiKur = tanim.kur; tanim.kur = function (k) { if (eskiKur) eskiKur(k); hazir = true; basla(); };
    var eskiBoyut = tanim.boyut; tanim.boyut = function (k) { if (eskiBoyut) eskiBoyut(k); hazir = true; if (!basladi) { basla(); return; } kur(); M.giris = 1; ciz(); uyan(); };
    var eskiSon = tanim.son; tanim.son = function (k) { if (eskiSon) eskiSon(k); if (basladi) ciz(); };
    var eskiAra = tanim.ara; tanim.ara = function (k, t, geri) { if (eskiAra) eskiAra(k, t, geri); if (ad) ad.hidden = true; uyan(); };
    /* kab oynarken (12 sn) derinlik kayıtları kab saatiyle yanar: kab'ın her karesinde uyandır (liste kipinde döngü K.oynuyor ile sürer) */
    var eskiKare = tanim.kare; tanim.kare = function (k, now, dt) { var r = eskiKare ? eskiKare(k, now, dt) : false; if (basladi && (k.oynuyor || k.surukle) && !sakin) uyan(); return r; };
    Promise.all([motorYukle(), veriP]).then(function (v) {
      veri = v[1]; M = v[0].kur(tuval, { dpr: K.dpr, sakin: sakin, goz0: D.goz0, sisUzak: D.sisUzak, cizgiKazanc: D.cizgiKazanc });
      if (!M) { tuval.remove(); bant.dataset.derin = "2B (WebGL2 açılmadı)"; return; }
      basla();
      if (D.hareket !== false) hareket().then(function (h) { if (!h) return; var g7 = (h.sinif && h.sinif.g7) || {}, t = 0; for (var k in g7) t += g7[k]; hareketN = t; bant.dataset.derinHareket = String(t); });
    }, function (e) { tuval.remove(); bant.dataset.derin = "2B (" + e.message + ")"; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting && !d.hidden; if (gorunur) uyan(); }).observe(bant);
    d.addEventListener("visibilitychange", function () { gorunur = !d.hidden; if (gorunur) uyan(); });
    new MutationObserver(function () { if (!(!liste && katmanAcik())) { uyan(); if (sakin && basladi) ciz(); } }).observe(H, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("pointermove", function (e) { px = e.clientX / window.innerWidth * 2 - 1; py = e.clientY / window.innerHeight * 2 - 1; uyan(); }, { passive: true });
    /* dokununca ad (sahnenin kendi kartı yoksa) */
    d.addEventListener("click", function (e) {
      /* liste kipinde sahne katmanın (role=dialog) içindedir: orada yalnız denetimler atlanır */
      if (!basladi || (!liste && katmanAcik()) || (e.target.closest && e.target.closest(liste ? "a, button, input, label, summary, select, textarea" : "a, button, input, label, summary, select, textarea, [role=dialog]"))) return;
      var r = bant.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      var mx = e.clientX - r.left, my = e.clientY - r.top;
      setTimeout(function () {
        if (sahneKarti(bant)) { if (ad) ad.hidden = true; return; }
        var en = M.dokun(mx, my, 26);
        if (!en) { if (ad) ad.hidden = true; bant.dataset.derinDokunus = ""; return; }
        var kap = liste ? bant : K.arayuz;
        if (!ad) { ad = d.createElement("div"); ad.className = "kab-derin-ad"; ad.setAttribute("aria-hidden", "true"); kap.appendChild(ad); }
        var m = typeof en.h.m === "function" ? en.h.m() : en.h.m; ad.textContent = m; ad.hidden = false;
        var q = kap.getBoundingClientRect(), yx = en.x + r.left - q.left, yy = en.y + r.top - q.top;
        ad.style.left = Math.max(135, Math.min(q.width - 135, yx)) + "px"; ad.style.top = Math.max(26, yy) + "px"; bant.dataset.derinDokunus = m; uyan();
      }, 0);
    });
    return true;
  } };
})();
