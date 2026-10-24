/* Öteki iç sayfalar · sahne ortak araçları (prototip).
   Kural: her sahne yalnız kendi sayfasının ölçülen verisinden çizilir; veri yoksa boş kalır (sahte canlılık yok).
   Hareket: tek açılış çizimi (~1,5 sn), sonra durgun. prefers-reduced-motion ya da veri tasarrufu: doğrudan son kare.
   Sahnede yazı yok. Dış CDN yok. Renk landing jetonları. */
(function () {
  var O = window.kzO = window.kzO || {};
  O.R = { zemin: "#04060c", yazi: "#f2f4f8", soluk: "rgba(226,232,244,.66)", cizgi: "rgba(150,170,210,.18)", mavi: "#5c9eff", yesil: "#34c759", sari: "#ffc53d", tuz: "#E07A57" };
  O.C = { yazi: "242,244,248", soluk: "226,232,244", cizgi: "150,170,210", mavi: "92,158,255", yesil: "52,199,89", sari: "255,197,61", tuz: "224,122,87" };
  O.r = function (ad, a) { return "rgba(" + O.C[ad] + "," + (a == null ? 1 : a) + ")"; };
  O.sakin = (function () { var s = false; try { s = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {} var c = navigator.connection; if (c && c.saveData) s = true; return s; })();
  O.yumus = function (t) { return 1 - Math.pow(1 - t, 3); };
  O.ara = function (p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }; /* p içinde [a,b] alt aralığı */

  var _j = {};
  O.json = function (u) { return _j[u] || (_j[u] = fetch(u, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw r.status; return r.json(); })); };

  /* görünür metin: Kaynak İzi kodu ve ölçüm notu hariç */
  O.metin = function (el) {
    if (!el) return ""; var s = "", w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (var n = w.nextNode(); n; n = w.nextNode()) { if (n.parentElement && n.parentElement.closest("code.k, small.olcum-iz, script, style")) continue; s += n.nodeValue; }
    return s.replace(/\s+/g, " ").trim();
  };
  /* Türkçe sayı: 210.116 / 1,44 / 5282 */
  O.sayi = function (s) { var m = String(s).match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/); if (!m) return null; return parseFloat(m[0].replace(/\./g, "").replace(",", ".")); };
  /* anlamsız kimlik tohumu: yalnız aynı verinin her açılışta aynı yere düşmesi için (anlam taşımaz) */
  O.tohum = function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; };

  /* tuval: kabın boyunda, çözünürlük ≤2 */
  O.tuval = function (kap) {
    var c = document.createElement("canvas"); c.className = "kzg-tuval"; c.setAttribute("aria-hidden", "true"); kap.appendChild(c);
    var g = c.getContext("2d"), o = { c: c, g: g };
    o.boy = function () { var r = kap.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.max(1, Math.round(r.width * d)); c.height = Math.max(1, Math.round(r.height * d)); c.style.width = r.width + "px"; c.style.height = r.height + "px";
      g.setTransform(d, 0, 0, d, 0, 0); o.W = r.width; o.H = r.height; return o; };
    o.boy(); return o;
  };
  /* çizim alanı (kap koordinatı): metin bloklarına çarpmaz.
     kaymaz mobil: üst blok ile alt blok arası; kaymaz masa: kabın tamamı (kap zaten sağdaki %60); kayar bant: kabın tamamı */
  O.alan = function (kap, t) {
    var W = t.W, H = t.H, p = 14;
    if (kap.classList.contains("kzg-sahne") && window.innerWidth < 992) {
      var u = document.querySelector(".kzg-ust"), a = document.querySelector(".kzg-alt"), kr = kap.getBoundingClientRect();
      var y0 = u ? u.getBoundingClientRect().bottom - kr.top + 14 : 80, y1 = a ? a.getBoundingClientRect().top - kr.top - 14 : H - 80;
      if (y1 - y0 < 120) { y0 = Math.max(60, y1 - 120); }
      return { x0: 16, y0: y0, x1: W - 16, y1: y1 };
    }
    if (kap.classList.contains("kzg-sahne")) return { x0: 24, y0: 110, x1: W - 40, y1: H - 40 };
    /* kayar bant masaüstünde sağda durur: sayfanın metin/form sütunu banda taşıyorsa çizim o sütunun sağından başlar */
    var x0 = p;
    if (window.innerWidth >= 992) { var kr2 = kap.getBoundingClientRect(), sag = 0;
      [].slice.call(document.querySelectorAll("main h1, main h2, main h3, main p, main li, main label, main input, main textarea, main select, main table, main button, main form, main .m-kap, main .m-liste-bolum")).forEach(function (e) { if (e.contains(kap)) return; var r = e.getBoundingClientRect(); if (r.width > 0 && r.top < kr2.bottom && r.bottom > kr2.top && r.width < window.innerWidth * .8) sag = Math.max(sag, r.right); });
      if (sag > kr2.left) x0 = Math.min(W * .6, sag - kr2.left + 40); }
    return { x0: x0, y0: p, x1: W - p, y1: H - p };
  };
  /* tek açılış çizimi: ciz(p) p 0→1; sonra durgun. Ölçüm için kap.dataset: cizildi=işaret sayısı · bos=1 */
  O.oynat = function (kap, t, ciz, sure) {
    sure = sure || 1500; var bas = null, bitti = false;
    function kare(p) { t.g.clearRect(0, 0, t.W, t.H); var n = ciz(p, O.alan(kap, t)); return n; }
    function son() { var n = kare(1); bitti = true; kap.dataset.cizildi = String(n || 0); kap.classList.add("kzg-durgun"); }
    if (O.sakin) son();
    else { var adim = function (z) { if (bas == null) bas = z; var p = Math.min(1, (z - bas) / sure); if (p < 1) { kare(O.yumus(p)); requestAnimationFrame(adim); } else son(); }; requestAnimationFrame(adim); }
    var zz; window.addEventListener("resize", function () { clearTimeout(zz); zz = setTimeout(function () { t.boy(); if (bitti) son(); }, 120); });
    kap.classList.add("hazir");
  };
  O.bos = function (kap) { kap.dataset.bos = "1"; kap.dataset.cizildi = "0"; kap.classList.add("hazir", "kzg-durgun"); return false; };
  /* tablolar: başlık + hücre metinleri (Kaynak İzi kodu hariç) */
  O.tablolar = function (kok) { return [].slice.call(kok.querySelectorAll("table")).map(function (t) { var sat = [].slice.call(t.rows).map(function (r) { return [].slice.call(r.cells).map(function (c) { return O.metin(c); }); });
    var bas = t.tHead && t.tHead.rows[0] ? sat.shift() : (t.rows[0] && t.rows[0].querySelector("th") ? sat.shift() : []); return { el: t, bas: bas.map(function (x) { return x.toLocaleLowerCase("tr"); }), satir: sat }; }); };
  /* ölçülmemiş hücre: boş, ÖLÇÜLMEDİ, ████, "yeniden sorulmadı/ölçülmedi", "dokunulmadı" */
  O.olculmedi = function (s) { return !s || /ölçülmedi|ÖLÇÜLMEDİ|████|sorulmadı|dokunulmadı|konmadı|sonrası yok/i.test(s); };
  /* çizgi araçları */
  O.daire = function (g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); };
})();
