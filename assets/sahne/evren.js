/* RECLA EVREN · evren.js (tur 2) · iç sayfa için LANDING MODELİ tam ekran gezilebilir sahne.
   Landing (assets/sahne-beyin/sahne.js motor) ve /sahne/cekirdek (cekirdek.js) kamera + dokunma düzeni: tek parmak döndürür, iki parmak
   parmakların altına yaklaşır/uzaklaşır + taşır, tekerlek/çift tık yaklaşır, dokunmak kartı açar; giriş landing'inki (1,6 sn: yaw +2,6'dan iner,
   uzaklık ×1,9 → ×1). Çizici motor3b (landing shader'ları). Sahne bütün kabı (.kz-sahne / .kzg-sahne: fixed inset 0) kaplar; sayfanın metni
   üstteki HUD/kart katmanında (kaymaz kalıbı), gövde kaymaz; kab'ın bant/kutu modeli kullanılmaz.
   Sahne yazarı: kzEvren.sahne(kap, tanim) — tanim kab tanımıyla aynı alanları (kur · boyut · toz · kare · hud · ara · son) + tanim.evren =
   { ad, veri, kamera:{yaw,pitch,uzak}, kur(E, K, veri) } verir. Sahnenin 2B çizimi sanal bir banda (VW×VH, gizli) çizilir: yerleşim sayıları
   oradan gelir, WebGL2 yoksa o 2B kare + metin gösterilir (kenar). Zaman: kab saati gibi 12 sn + sürgü; reduced-motion: giriş yok, tek durgun kare,
   dokunuşta kare. Görünmezken / gizli sekmede / katman açıkken kare yok. DPR ≤ 2.
   Ölçüm: window.__kzEvren[ad] = { olcum, kamera, hedefler, kartAc, surukle, yaklas } · kap.dataset.evren* */
(function () {
  "use strict";
  if (window.kzEvren) return;
  var d = document, H = d.documentElement, w = window, SURE = 12000, KOK = "/assets/sahne/motor3b.js", mP = null;
  var AZ = false; try { AZ = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var cn = navigator.connection; if (cn && cn.saveData) AZ = true;
  var DPR = Math.min(2, w.devicePixelRatio || 1), EN = /^en\b/i.test(H.getAttribute("lang") || "");
  function motorYukle() { if (w.kzMotor3b) return Promise.resolve(w.kzMotor3b); return mP || (mP = new Promise(function (ok, red) { var s = d.createElement("script"); s.src = KOK; s.async = true; s.onload = function () { w.kzMotor3b ? ok(w.kzMotor3b) : red(new Error("motor3b yok")); }; s.onerror = function () { red(new Error("motor3b yüklenemedi")); }; d.head.appendChild(s); })); }
  function katmanAcik() { return H.classList.contains("kz-acik") || H.classList.contains("kzg-acik"); }
  function el(t, c) { var e = d.createElement(t); if (c) e.className = c; return e; }
  function sayi(n) { return Number(n).toLocaleString(EN ? "en-US" : "tr-TR"); }
  if (!d.getElementById("kz-evren-css")) { var st = el("style"); st.id = "kz-evren-css"; st.textContent =
    ".kz-evren-kap{pointer-events:auto!important}.kz-evren-tuval{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:none;opacity:0;transition:opacity .9s ease}.kz-evren-tuval.acik{opacity:1}.kz-evren-tuval:active{cursor:grabbing}" +
    ".kz-evren-2b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);overflow:hidden;display:none;pointer-events:none}.kz-evren-2b.goster{display:block}.kz-evren-2b>canvas{position:absolute;inset:0;width:100%;height:100%}" +
    ".kz-evren-hud{position:fixed;left:16px;right:16px;z-index:3;pointer-events:none;display:grid;gap:1px;font:500 13px/1.35 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:rgba(226,232,244,.66);letter-spacing:.01em;text-shadow:0 0 8px #04060c}.kz-evren-hud>div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:17px}.kz-evren-hud b{color:#f2f4f8;font-weight:600}" +
    ".kz-evren-zaman{display:block;height:28px;pointer-events:auto;margin-top:2px}:root:root:root:root:root:root:root:root:root .kz-evren-zaman input{-webkit-appearance:none;appearance:none;display:block;width:100%;height:28px;margin:0;padding:0;border:0;box-shadow:none;background:none;color:inherit;cursor:pointer;touch-action:none}.kz-evren-zaman input::-webkit-slider-runnable-track{height:2px;border-radius:1px;background:linear-gradient(90deg,rgba(242,244,248,.78) var(--p,0%),rgba(150,170,210,.22) var(--p,0%))}.kz-evren-zaman input::-moz-range-track{height:2px;background:rgba(150,170,210,.22)}.kz-evren-zaman input::-moz-range-progress{height:2px;background:rgba(242,244,248,.78)}.kz-evren-zaman input::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-5px;border-radius:50%;background:#f2f4f8;border:0;box-shadow:0 0 10px rgba(92,158,255,.6)}.kz-evren-zaman input::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#f2f4f8;border:0}.kz-evren-zaman input:focus-visible{outline:2px solid #5c9eff;outline-offset:2px;border-radius:6px}" +
    ".kz-evren-ipucu{font-size:12px;color:rgba(226,232,244,.45);white-space:nowrap;transition:opacity 1s ease}.kz-evren-ipucu.son{opacity:0}" +
    ".kz-evren-cipler{display:flex;gap:8px;flex-wrap:wrap;pointer-events:auto;margin-top:6px}.kz-evren-cipler:empty{display:none}.kz-evren-cip{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(150,170,210,.28);background:rgba(14,18,32,.72);color:#f2f4f8;font:600 13px/1 -apple-system,BlinkMacSystemFont,system-ui,sans-serif;cursor:pointer;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}.kz-evren-cip:focus-visible{outline:2px solid #5c9eff}" +
    ".kz-evren-kap.kz-evren-gizli{display:none!important}" +
    /* kart: landing .sb-kart ile aynı yer ve ölçü */
    ".kz-evren-kart{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:5;max-width:420px;margin:0 auto;max-height:min(60vh,calc(100svh - 230px));overflow:auto;overscroll-behavior:contain;background:rgba(14,18,32,.92);border:1px solid rgba(150,170,210,.18);border-radius:20px;padding:16px 18px;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 18px 50px rgba(0,0,0,.5);color:#f2f4f8;font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;pointer-events:auto}.kz-evren-kart[hidden]{display:none}" +
    ".kz-evren-kart-ust{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.kz-evren-kart h3{margin:0;font-size:18px;font-weight:700;letter-spacing:-.01em;line-height:1.2;display:flex;align-items:center;gap:10px}.kz-evren-kart h3::before{content:'';width:10px;height:10px;border-radius:50%;background:var(--kz-renk,#34c759);box-shadow:0 0 12px var(--kz-renk,#34c759);flex:none}.kz-evren-kart p{margin:8px 0 0;font-size:14px;line-height:1.45;color:rgba(226,232,244,.72)}.kz-evren-kart p:first-of-type{color:#f2f4f8}.kz-evren-kapat{width:44px;height:44px;margin:-10px -12px 0 0;border:0;background:transparent;color:rgba(226,232,244,.66);font-size:22px;cursor:pointer;border-radius:50%}.kz-evren-kapat:focus-visible{outline:2px solid #5c9eff}" +
    "html.kz-evren-kart-acik :is(.kz-alt,.kzg-alt){visibility:hidden}html.kz-acik .kz-evren-hud,html.kzg-acik .kz-evren-hud,html.kz-acik .kz-evren-kart,html.kzg-acik .kz-evren-kart{visibility:hidden}" +
    "@media (min-width:992px){.kz-evren-hud{left:calc(44% + 24px);right:auto;width:min(420px,52%);bottom:32px}.kz-evren-kart{left:auto;right:40px;bottom:32px;margin:0}}" +
    "@media (prefers-reduced-motion:reduce){.kz-evren-tuval{transition:none}}" +
    "@media (prefers-reduced-motion:no-preference){.kz-evren-kart{animation:kzEvrenGel .35s ease}}@keyframes kzEvrenGel{from{transform:translateY(12px);opacity:0}}"; (d.head || H).appendChild(st); }
  w.__kzEvren = w.__kzEvren || {};

  w.kzEvren = { SURUM: "2026-10-27 tur4b", AZ: AZ, DPR: DPR, SURE: SURE, sahne: function (kap, tanim) {
    var EV = tanim.evren || {}, ad = EV.ad || tanim.ad || "sahne";
    kap.classList.add("kz-evren-kap", "hazir"); H.classList.add("kz-evren");
    var tuval = el("canvas", "kz-evren-tuval"); tuval.setAttribute("aria-hidden", "true"); tuval.tabIndex = -1; kap.appendChild(tuval);
    var bant = el("div", "kz-evren-2b"); bant.setAttribute("aria-hidden", "true"); kap.appendChild(bant);   /* sahnenin 2B çizimi (sanal bant; WebGL2 yoksa gösterilir) */
    var ara = el("div", "kz-evren-hud"), s1 = el("div"), s2 = el("div"), zl = el("label", "kz-evren-zaman"), gir = el("input"), ip = el("div", "kz-evren-ipucu");
    gir.type = "range"; gir.min = "0"; gir.max = "1000"; gir.step = "1"; gir.value = "0"; gir.setAttribute("aria-label", (tanim.zamanAdi || (EN ? "time" : "zaman")) + (EN ? " · in 12 s" : " · 12 sn'de")); zl.appendChild(gir);
    var cp = el("div", "kz-evren-cipler"); ara.appendChild(s1); ara.appendChild(s2); ara.appendChild(zl); ara.appendChild(ip); ara.appendChild(cp); d.body.appendChild(ara);
    (EV.cipler || []).forEach(function (ci) { var bt = el("button", "kz-evren-cip"); bt.type = "button"; bt.textContent = ci.ad; bt.addEventListener("click", function () { try { ci.tik(K, bt); } catch (e) {} }); cp.appendChild(bt);
      /* çip genişliği sabit: metin değişince (Fabrika ↔ Kayıt) yerleşim kaymaz (CLS 0) */
      if (ci.genis) { var sw = 0; [ci.ad].concat(ci.genis).forEach(function (t) { bt.textContent = t; sw = Math.max(sw, bt.offsetWidth); }); bt.textContent = ci.ad; if (sw) bt.style.minWidth = Math.ceil(sw) + "px"; } });
    var kart = el("div", "kz-evren-kart"); kart.hidden = true; kart.setAttribute("role", "dialog"); var kUst = el("div", "kz-evren-kart-ust"), kBas = el("h3"), kKapat = el("button", "kz-evren-kapat"); kKapat.type = "button"; kKapat.setAttribute("aria-label", EN ? "Close" : "Kapat"); kKapat.textContent = "×";
    kUst.appendChild(kBas); kUst.appendChild(kKapat); kart.appendChild(kUst); var kGovde = el("div"); kart.appendChild(kGovde); d.body.appendChild(kart);
    var sakin = AZ, mobil = w.innerWidth < 992, VW = 390, VH = 520, M = null, veri = null, basladi = false, hazir = false, ilkKare = 0, kareN = 0, hud = null, sonDokunus = "";
    /* K: kab'ın verdiği nesneyle aynı alanlar; bant = sanal 2B bant */
    var K = { bant: bant, arayuz: ara, W: VW, H: VH, dpr: DPR, sakin: sakin, mobil: mobil, SURE: SURE, liste: false, evren: true,
      T: sakin ? SURE : 0, oynuyor: false, bitti: sakin, surukle: false, dokunuldu: false, alan: null, yer: { oz: 2 },
      git: function (ms) { K.T = Math.max(0, Math.min(SURE, ms)); K.oynuyor = false; if (K.T < SURE) K.bitti = false; seritYaz(); hudYaz(); uyan(); },
      oynat: function () { if (sakin) { bitir(); return; } if (K.T >= SURE) return; K.oynuyor = true; son = 0; uyan(); },
      uyar: function () { uyan(); }, gizle: function (b) { kap.classList.toggle("kz-evren-gizli", !!b); if (!b) uyan(); }, hudYaz: function () { hudYaz(); }, dokunma: function () { K.dokunuldu = true; }, tik: function (now) { return tik(now); } };
    function sanalBoyut() {
      mobil = K.mobil = w.innerWidth < 992; var r = kap.getBoundingClientRect(), W = Math.max(1, r.width), Hh = Math.max(1, r.height);
      VW = mobil ? Math.round(Math.min(420, W)) : Math.round(Math.min(900, W * 0.58)); VH = mobil ? Math.round(Math.min(560, Hh * 0.62)) : Math.round(Math.min(620, Hh * 0.74));
      K.W = VW; K.H = VH; K.alan = { x0: 16, y0: 10, x1: VW - 16, y1: VH - 10 }; K.alan.cx = VW / 2; K.alan.cy = VH / 2;
      bant.style.width = VW + "px"; bant.style.height = VH + "px";
      tuval.width = Math.round(W * DPR); tuval.height = Math.round(Hh * DPR); if (M) M.boyut(W, Hh);
      /* HUD: telefonda alt bloğun 12 px üstü; masaüstünde CSS */
      hudYer();
    }
    /* HUD yeri: telefonda alt bloğun 12 px üstü; kart açıkken kartın üstü (kart HUD'u örtmez, landing kuralı: alt blok çekilir); masaüstünde CSS */
    function hudYer() { if (!kart.hidden) { var kb = parseFloat(getComputedStyle(kart).bottom) || 12; ara.style.bottom = Math.round(kb + kart.offsetHeight + (mobil ? 10 : 16)) + "px"; return; } if (!mobil) { ara.style.bottom = ""; return; }   /* giriş animasyonunun kaydırması (translateY) ölçüme girmez */
      var alt = d.querySelector(".kz-alt, .kzg-alt"); if (alt) { var ar = alt.getBoundingClientRect(); ara.style.bottom = Math.round(w.innerHeight - ar.top + 12) + "px"; } else ara.style.bottom = ""; }
    /* ---- zaman ---- */
    var son = 0, hs1 = "", hs2 = "", hudSon = 0;
    function hudYaz(zorla) { if (!zorla) { var sn = performance.now(); if (sn - hudSon < 100) return; hudSon = sn; } var h = null; try { h = tanim.hud ? tanim.hud(K) : null; } catch (e) {} if (!h) return; if (h[0] !== hs1) { hs1 = h[0]; s1.innerHTML = h[0]; } if ((h[1] || "") !== hs2) { hs2 = h[1] || ""; s2.innerHTML = hs2; } gir.setAttribute("aria-valuetext", s1.textContent + (s2.textContent ? " · " + s2.textContent : "")); }
    function seritYaz() { var v = Math.round(K.T / SURE * 1000); if (+gir.value !== v && !K.surukle) gir.value = String(v); gir.style.setProperty("--p", (K.T / SURE * 100).toFixed(1) + "%"); }
    function bitir() { K.T = SURE; K.oynuyor = false; K.bitti = true; seritWaz(); }
    function seritWaz() { seritYaz(); hudYaz(true); try { tanim.son && tanim.son(K); } catch (e) {} }
    function tik(now) { var dt = son ? now - son : 0; if (dt > 500 || dt < 0) dt = 0; son = now; if (K.oynuyor && !K.surukle) { K.T += dt; if (K.T >= SURE) bitir(); else seritYaz(); } return dt; }
    gir.addEventListener("input", function () { K.surukle = true; K.dokunuldu = true; var e = K.T; K.T = +gir.value / 1000 * SURE; K.oynuyor = false; if (K.T < SURE) K.bitti = false; try { tanim.ara && tanim.ara(K, K.T, K.T < e); } catch (x) {} seritYaz(); hudYaz(); kartKapat(); uyan(); });
    gir.addEventListener("change", function () { K.surukle = false; if (K.T >= SURE) bitir(); else K.oynat(); });
    /* ---- kamera (landing/çekirdek) ---- */
    var kam = { yaw: 0, pitch: 0, uzak: 1, hedef: [0, 0, 0] }, hYaw = 0, hPitch = 0, hUzak = 1, hHedef = [0, 0, 0], giris = sakin ? 1 : 0, girisBas = 0, uzak0 = 1, yaw0 = 0.35, pitch0 = 0.28;
    /* kamera (tur 3 EK + tur 4): yörünge merkezi = TASARLANMIŞ geometrinin 3B sınır kutusu merkezi (canlı bulut/robot/ray dışarıda; motor sayar).
       Uzaklık: ANA NESNE (tank · düğüm bulutu · kemer) landing kuralıyla sığar — telefonda üst bloğun altı ile HUD'un üstü arasındaki dikey banda
       (landing beyni: üst kenarı başlık bloğunun 5 px altında, merkezi ekran ortası); masaüstünde boş sütuna (landing beyni sağ sütunda, %65 W):
       hedef KAYMAZ, mercek kayması (ekranKaydir) merkezi sütunun ortasına taşır; sürüklerken nesne ekranda sabit. */
    function yerlesim() { var r = kap.getBoundingClientRect(), W = Math.max(1, r.width), Hh = Math.max(1, r.height), u = d.querySelector(".kz-ust, .kzg-ust"), ub = u ? u.getBoundingClientRect() : null, hb = ara.getBoundingClientRect();
      var ust = ub ? Math.max(0, ub.bottom - r.top) : 0, hudUst = hb.height ? hb.top - r.top : Hh, sagX = ub ? Math.max(0, Math.min(W, ub.right - r.left)) : 0;   /* kova/kvkk kabı masaüstünde zaten sağ sütun: metin kabın dışında → 0 */
      return { W: W, H: Hh, ust: ust, hudUst: hudUst, sagX: sagX }; }
    function kameraKur() { var c = EV.kamera || {}, Y = yerlesim();
      yaw0 = c.yaw == null ? 0.35 : c.yaw; pitch0 = c.pitch == null ? 0.28 : c.pitch;
      var th = Math.tan(M.fov / 2), R = (M.ana ? M.ana.yaricap * 0.92 : (M.yaricap || 3) * 1.12), izin, cxN = 0;
      if (mobil) izin = Math.min(Y.H / 2 - Y.ust - 5, Y.hudUst - Y.H / 2 - 5);
      else { izin = Math.min((Y.W - Y.sagX) / 2 - 32, Y.H / 2 - 64); cxN = ((Y.sagX + Y.W) / 2 - Y.W / 2) / (Y.W / 2); }
      izin = Math.max(Y.H * 0.12, izin);
      uzak0 = R / th * (Y.H / 2) / izin * (c.uzak || 1);
      M.ekranKaydir = [cxN, 0];
      kam.hedef = (M.merkez || [0, 0, 0]).slice(); hHedef = kam.hedef.slice(); kam.yaw = hYaw = yaw0; kam.pitch = hPitch = pitch0; kam.uzak = hUzak = uzak0; M.kamera = kam; M.yakinEsik = uzak0 * 0.62; M.giris = sakin ? 1 : 0.55; }
    function kur() {
      M.kur(function (E) { E.veri = veri; E.canli = canli; E.K = K; E.VW = VW; E.VH = VH; EV.kur(E, K, veri); });
      kap.dataset.evrenNokta = String(M.nokta); kap.dataset.evrenCizgi = String(M.cizgi); kap.dataset.evrenKayit = String(M.kayit); kap.dataset.evrenHedef = String(M.hedefler.length);
    }
    function T() { return K.bitti ? 1 : Math.max(0, Math.min(1, K.T / SURE)); }
    function ciz() { M.ciz(T()); kareN++; if (!ilkKare) { ilkKare = Math.round(performance.now()); kap.dataset.evrenIlkKare = String(ilkKare); } }
    var calisiyor = false, sonEtkin = 0;
    function aktif() { return !d.hidden && !katmanAcik() && kap.getClientRects().length > 0; }
    function uyan() { sonEtkin = performance.now(); if (!calisiyor && aktif() && basladi) { calisiyor = true; requestAnimationFrame(kare); } }
    function kare(simdi) {
      if (!aktif() || !M) { calisiyor = false; son = 0; return; }
      var dt = tik(simdi) / 1000, is = K.oynuyor || K.surukle;
      if (giris < 1) { giris = Math.min(1, (simdi - girisBas) / 1600); is = true; var e = 1 - Math.pow(1 - giris, 3);
        kam.yaw = yaw0 + (1 - e) * 2.6; kam.uzak = uzak0 * (1 + (1 - e) * 0.9); kam.pitch = pitch0 + (1 - e) * 0.5; hYaw = kam.yaw; hUzak = kam.uzak; hPitch = kam.pitch;
        M.giris = 0.55 + 0.45 * e; }
      var k = Math.min(1, dt * 10); kam.yaw += (hYaw - kam.yaw) * k; kam.pitch += (hPitch - kam.pitch) * k; kam.uzak += (hUzak - kam.uzak) * Math.min(1, dt * 8);
      for (var i = 0; i < 3; i++) kam.hedef[i] += (hHedef[i] - kam.hedef[i]) * k;
      if (Math.abs(hYaw - kam.yaw) + Math.abs(hPitch - kam.pitch) + Math.abs(hUzak - kam.uzak) + Math.abs(hHedef[0] - kam.hedef[0]) + Math.abs(hHedef[1] - kam.hedef[1]) > 1e-3) is = true;
      try { if (tanim.kare && tanim.kare(K, simdi, dt * 1000)) is = true; } catch (e) {}
      if (M.ekAdim && M.ekBekliyor()) { if (!M.ekAdim()) { kap.dataset.evren = "WebGL2 · " + sayi(M.nokta) + " nokta · " + sayi(M.cizgi) + " çizgi"; kap.dataset.evrenNokta = String(M.nokta); kap.dataset.evrenKayit = String(M.kayit); kap.dataset.evrenEk = "bitti"; } is = true; }   /* canlı bulut: karede bir parça */
      ciz(); hudYaz();
      if (is || simdi - sonEtkin < 800) requestAnimationFrame(kare); else { calisiyor = false; son = 0; }
    }
    /* kurulum üç kareye yayılır (tek uzun görev = kare sıçraması): 1) motor + shader (then), 2) geometri + kamera (rAF), 3) ilk çizim (rAF); süreler kap.dataset.evrenSure */
    var sureler = {};
    function basla() {
      if (basladi || !M || !hazir) return; basladi = true;
      requestAnimationFrame(function () { var t = performance.now(); kur(); kameraKur(); sureler.kur = Math.round(performance.now() - t); if (sakin) giris = 1;   /* önce geometri (merkez), sonra kamera */
        requestAnimationFrame(function () { var t2 = performance.now(); girisBas = t2; ciz(); sureler.ciz = Math.round(performance.now() - t2); kap.dataset.evrenSure = "motor " + (sureler.motor || 0) + " · kur " + sureler.kur + " · ciz " + sureler.ciz + " ms";
          kap.dataset.evren = "WebGL2 · " + sayi(M.nokta) + " nokta · " + sayi(M.cizgi) + " çizgi"; kap.dataset.evrenMerkez = M.merkez.map(function (v) { return v.toFixed(2); }).join(" ");
          requestAnimationFrame(function () { tuval.classList.add("acik"); }); basla2(); }); });
    }
    function basla2() {
      if (!sakin) { K.oynuyor = true; son = 0; }
      if (M.ekBekliyor && M.ekBekliyor()) kap.dataset.evrenEk = "kuruluyor";
      ip.textContent = tanim.ipucu && tanim.ipucu.soz ? (EN ? "drag: turn · pinch: zoom · tap: " : "sürükle: döndür · iki parmak: yaklaş · ") + tanim.ipucu.soz : "";
      if (ip.textContent && !sakin) setTimeout(function () { ip.classList.add("son"); kap.dataset.evrenIpucu = "sondu"; }, 3000);
      uyan();
    }
    /* ---- dokunma: çekirdek.js düzeni ---- */
    function eksen() { var th = Math.tan(M.fov / 2) * kam.uzak, cp = Math.cos(kam.pitch), f = [-Math.sin(kam.yaw) * cp, -Math.sin(kam.pitch), -Math.cos(kam.yaw) * cp], s = [-f[2], 0, f[0]], sl = Math.hypot(s[0], s[2]) || 1; s = [s[0] / sl, 0, s[2] / sl]; return { s: s, u: [-s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1]], tw: th * M.asp, th: th }; }
    function kapPx(x, y) { var r = kap.getBoundingClientRect(); return [x - r.left, y - r.top]; }
    /* yaklaşma merkeze doğru (landing sahne.js: yalnız uzaklık değişir; hedef = geometrik merkez sabit) */
    function yaklas(x, y, kat) { kam.uzak = hUzak = Math.min(uzak0 * 3, Math.max(uzak0 * 0.3, kam.uzak / kat)); giris = 1; uyan(); }
    var imler = {}, basX = 0, basY = 0, suruklendi = false, kip = null;
    tuval.addEventListener("pointerdown", function (e) { if (!basladi) return; try { tuval.setPointerCapture(e.pointerId); } catch (_) {} imler[e.pointerId] = [e.clientX, e.clientY]; var ids = Object.keys(imler);
      if (ids.length === 1) { basX = e.clientX; basY = e.clientY; suruklendi = false; kip = null; } else { suruklendi = true; kip = "iki"; } K.dokunuldu = true; });
    tuval.addEventListener("pointermove", function (e) { var p = imler[e.pointerId]; if (!p) return; var ids = Object.keys(imler), x = e.clientX, y = e.clientY;
      if (ids.length >= 2) { var o = imler[ids[0] == e.pointerId ? ids[1] : ids[0]], d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(x - o[0], y - o[1]); if (d0 > 4 && d1 > 4) yaklas((x + o[0]) / 2, (y + o[1]) / 2, d1 / d0); }
      else if (kip !== "iki") { var dx = x - p[0], dy = y - p[1]; if (!suruklendi && Math.hypot(x - basX, y - basY) > 6) { suruklendi = true; kip = "dondur"; } if (kip === "dondur") { hYaw -= dx * 0.006; hPitch = Math.max(-0.9, Math.min(1.25, hPitch + dy * 0.004)); } }
      p[0] = x; p[1] = y; giris = 1; uyan(); });
    function birak(e) { if (!imler[e.pointerId]) return; var tek = Object.keys(imler).length === 1; if (tek && !suruklendi) sec(e.clientX, e.clientY); delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null; }
    tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", function (e) { delete imler[e.pointerId]; if (!Object.keys(imler).length) kip = null; });
    tuval.addEventListener("dblclick", function (e) { yaklas(e.clientX, e.clientY, 2.2); });
    tuval.addEventListener("wheel", function (e) { e.preventDefault(); yaklas(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
    /* ---- kart ---- */
    function metin(m) { return typeof m === "function" ? m() : m; }
    function kartAc(h) { var m = metin(h.m), sat = Array.isArray(m) ? m.slice() : String(m).split("\n"); kBas.textContent = sat.shift() || ""; kGovde.innerHTML = ""; sat.forEach(function (t) { if (!t) return; var p = el("p"); p.textContent = t; kGovde.appendChild(p); });
      kart.style.setProperty("--kz-renk", h.renk || "#34c759"); kart.hidden = false; H.classList.add("kz-evren-kart-acik"); sonDokunus = kBas.textContent; kap.dataset.evrenDokunus = sonDokunus; if (M) M.grup = h.grup == null ? null : h.grup; hudYer(); uyan(); if (!EV.odakAlma) kKapat.focus({ preventScroll: true }); }
    function kartKapat() { if (kart.hidden) return; kart.hidden = true; H.classList.remove("kz-evren-kart-acik"); if (M) M.grup = null; hudYer(); uyan(); }
    function sec(x, y) { if (!M) return; var q = kapPx(x, y), en = M.dokun(q[0], q[1], 28); if (en) kartAc(en.h); else kartKapat(); }
    kKapat.addEventListener("click", kartKapat); d.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });
    /* ---- durma / yeniden ---- */
    d.addEventListener("visibilitychange", function () { if (!d.hidden) uyan(); });
    new MutationObserver(function () { if (!katmanAcik()) { uyan(); if (sakin && basladi) ciz(); } else kartKapat(); }).observe(H, { attributes: true, attributeFilter: ["class"] });
    var zz; w.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { sanalBoyut(); if (!basladi) return; try { tanim.boyut && tanim.boyut(K); } catch (e) {} kur(); kameraKur(); giris = 1; ciz(); uyan(); }, 160); });
    /* ---- başlat: motor + veri; sahnenin 2B kurulumu (yerleşim) önce ---- */
    var veriP = EV.veri ? fetch(EV.veri).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null), canli = null;
    var canliP = EV.canli ? fetch(EV.canli, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
    sanalBoyut();
    if (!w.WebGL2RenderingContext) { kap.dataset.evren = "2B (WebGL2 yok)"; K.sakin = true; K.T = SURE; K.bitti = true; bant.classList.add("goster"); tuval.remove(); try { tanim.kur && tanim.kur(K); } catch (e) {} try { tanim.son && tanim.son(K); } catch (e) {} hudYaz(); seritYaz(); return K; }
    try { tanim.kur && tanim.kur(K); } catch (e) { w.console && console.error(e); }
    hazir = true; seritYaz(); hudYaz();
    Promise.all([motorYukle(), veriP, canliP]).then(function (v) { veri = v[1]; canli = v[2]; kap.dataset.evrenCanli = canli ? "var" : "yok"; var r = kap.getBoundingClientRect(), tm = performance.now(); M = v[0].kur(tuval, { dpr: DPR, sakin: sakin, sisUzak: EV.sisUzak == null ? 0.6 : EV.sisUzak, cizgiKazanc: EV.cizgiKazanc || 1.5 }); if (!M) { kap.dataset.evren = "2B (WebGL2 açılmadı)"; bant.classList.add("goster"); tuval.remove(); return; } M.boyut(Math.max(1, r.width), Math.max(1, r.height)); sureler.motor = Math.round(performance.now() - tm); basla(); }, function (e) { kap.dataset.evren = "2B (" + e.message + ")"; bant.classList.add("goster"); tuval.remove(); });
    w.__kzEvren[ad] = { olcum: function () { return { kare: kareN, nokta: M ? M.nokta : 0, cizgi: M ? M.cizgi : 0, kayit: M ? M.kayit : 0, hedef: M ? M.hedefler.length : 0, ilkKare: ilkKare, T: T(), bitti: K.bitti, giris: giris, evren: kap.dataset.evren, VW: VW, VH: VH, kart: !kart.hidden, dokunus: sonDokunus }; },
      kamera: function () { return { yaw: +kam.yaw.toFixed(4), pitch: +kam.pitch.toFixed(4), uzak: +kam.uzak.toFixed(4), hedef: kam.hedef.map(function (x) { return +x.toFixed(4); }) }; },
      hedefler: function () { return M ? M.hedefler.map(function (h) { var q = M.px(h.p); return { m: (Array.isArray(metin(h.m)) ? metin(h.m)[0] : String(metin(h.m)).split("\n")[0]), x: q && Math.round(q[0]), y: q && Math.round(q[1]) }; }) : []; },
      /* merkez ölçümü: sınır kutusu merkezinin ekran noktası ve viewport ortasından sapması (% genişlik/yükseklik) */
      merkez: function () { if (!M || !M.merkez) return null; var Y = yerlesim(), bx = mobil ? Y.W / 2 : (Y.sagX + Y.W) / 2, by = Y.H / 2;
        function sap(p) { var q = M.px(p); return q ? { x: +q[0].toFixed(1), y: +q[1].toFixed(1), dx: +((q[0] - bx) / Y.W * 100).toFixed(1), dy: +((q[1] - by) / Y.H * 100).toFixed(1) } : null; }
        var ak = M.ana ? M.ekranKutu(M.ana.d) : null;
        return { hacim: sap(M.merkez), ana: M.ana ? sap(M.ana.merkez) : null, anaAd: M.ana && M.ana.ad, anaKutu: ak && ak.map(function (v) { return Math.round(v); }), ustBlokAlt: Math.round(Y.ust), anaUstFark: ak ? Math.round(ak[1] - Y.ust) : null, hudUst: Math.round(Y.hudUst), beklenen: [Math.round(bx), Math.round(by)], W: Y.W, H: Y.H, kaydir: M.ekranKaydir,
          merkez: M.merkez.map(function (v) { return +v.toFixed(3); }), agirlik: M.agirlik.map(function (v) { return +v.toFixed(3); }), yaricap: +M.yaricap.toFixed(3), sinir: M.sinir }; },
      kartAc: function (i) { if (M && M.hedefler[i]) kartAc(M.hedefler[i]); }, kartKapat: kartKapat, gizle: K.gizle, yaklas: function (k) { yaklas(w.innerWidth / 2, w.innerHeight / 2, k); } };
    return K;
  } };
})();
