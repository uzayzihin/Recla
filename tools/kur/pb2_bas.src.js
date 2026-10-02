/* PB v2 (fiş 20260928-2234) · baş betiği (satır içi, ilk boyamadan önce) · YALNIZ PROTOTİP
   Tercih: ?zemin=duz|kareli · ?sahne=beyin|duz · ?olcek=0|1|2 · ?wrap=acik|kapali önce, yoksa bu tarayıcıda son seçim (localStorage "rc-pb2", try/catch).
   Tek ölçek değişkeni: sayfadaki her font-size / line-height (px, vw, clamp…) calc(<değer> * var(--rc-olcek)) olur; em/%/rem zaten zincirden türer.
   Prototip şeridi (#rc-serit, #rc-harita, #rc-gorunum) ölçeklenmez: yüksekliği sabit (41/64 px), kayma 0. */
(function () {
  try {
    var d = document, k = d.documentElement, OLCEK = [1, 1.125, 1.25], A = "rc-pb2", L = {}, yaz = 0;
    var pr = /^\/(karsilastirma|pb)(\/|$)/.test(location.pathname) || window.self !== window.top, q = new URLSearchParams(pr ? location.search : "");  // F1 (2 Eki): URL anahtarları yalnız karşılaştırmada
    try { L = JSON.parse(localStorage.getItem(A) || "{}") || {}; } catch (e) {}
    if (!pr) { delete L.zemin; delete L.sahne; }  // F1: zemin/sahne prototip denemesi; tek sürümde varsayılan (yazı boyu ve kaydırma uygulama ayarı, kalır)
    function al(ad, izin) { if (q.has(ad) && izin.indexOf(q.get(ad)) >= 0) { L[ad] = q.get(ad); yaz = 1; } return izin.indexOf(String(L[ad])) >= 0 ? String(L[ad]) : izin[0]; }
    var z = al("zemin", ["duz", "kareli"]), o = +al("olcek", ["0", "1", "2"]), w = al("wrap", ["acik", "kapali"]), sh = al("sahne", ["beyin", "duz"]);
    if (yaz) { try { localStorage.setItem(A, JSON.stringify({zemin: z, olcek: o, wrap: w, sahne: sh})); } catch (e) {} }
    k.setAttribute("data-zemin", z); k.setAttribute("data-wrap", w); k.setAttribute("data-sahne", sh); k.style.setProperty("--rc-olcek", OLCEK[o]);
    var ATLA = /^(rc-serit-css|rc-gorunum-css)$/, GORELI = /^(inherit|initial|unset|revert|revert-layer|normal|smaller|larger|(xx?-)?(small|large)|medium|-?[\d.]+(em|%|rem|ex|ch|lh)?)$/i;
    var islendi = typeof WeakSet === "function" ? new WeakSet() : null, n = 0;
    var BOY = /(^|\s)(-?[\d.]+(?:px|vw|vh|vmin|vmax))(?=[\s\/])/;
    function sar(st) {
      // font: kısaltmasında var() varsa tarayıcı font-size'ı boş döndürür → boyut kısaltmanın içinde sarılır
      var f = st.getPropertyValue("font");
      if (f && f.indexOf("var(") >= 0 && f.indexOf("--rc-olcek") < 0 && BOY.test(f)) { st.setProperty("font", f.replace(BOY, "$1calc($2 * var(--rc-olcek, 1))"), st.getPropertyPriority("font")); n++; }
      ["font-size", "line-height"].forEach(function (p) {
        var v = st.getPropertyValue(p); if (!v) return; v = v.trim();
        if (GORELI.test(v) || v.indexOf("--rc-olcek") >= 0) return;
        st.setProperty(p, "calc((" + v + ") * var(--rc-olcek, 1))", st.getPropertyPriority(p)); n++;
      });
    }
    function kurallar(r) { for (var i = 0; i < r.length; i++) { var x = r[i]; if (x.style && x.selectorText !== undefined) sar(x.style); if (x.cssRules) kurallar(x.cssRules); } }
    function tara() {
      var s = d.styleSheets;
      for (var i = 0; i < s.length; i++) {
        var sh = s[i], on = sh.ownerNode; if (islendi && islendi.has(sh)) continue;
        if (on && on.id && ATLA.test(on.id)) { if (islendi) islendi.add(sh); continue; }
        var r; try { r = sh.cssRules; } catch (e) { continue; } // yüklenmemiş dış sayfa: load'da yeniden
        if (!r) continue; kurallar(r); if (islendi) islendi.add(sh);
      }
    }
    var SEC = '[style*="font-size"],[style*="line-height"]';
    function satirIci(root) {
      if (!root || !root.querySelectorAll || (root.closest && root.closest("#rc-serit,#rc-harita,#rc-gorunum"))) return;
      if (root.matches && root.matches(SEC)) sar(root.style);
      var l = root.querySelectorAll(SEC);
      for (var i = 0; i < l.length; i++) sar(l[i].style);
    }
    tara();
    var mo = new MutationObserver(function (m) {
      var yeni = 0;
      for (var i = 0; i < m.length; i++) {
        var t = m[i].target;
        if (m[i].type === "attributes") { if (t.nodeType === 1 && !t.closest("#rc-serit,#rc-harita,#rc-gorunum")) sar(t.style); continue; }
        for (var j = 0; j < m[i].addedNodes.length; j++) { var a = m[i].addedNodes[j]; if (a.nodeType !== 1) continue; if (a.tagName === "STYLE" || a.tagName === "LINK") yeni = 1; else satirIci(a); }
      }
      if (yeni || d.readyState === "loading") tara();
    });
    mo.observe(k, {childList: true, subtree: true, attributes: true, attributeFilter: ["style"]});
    d.addEventListener("DOMContentLoaded", function () { tara(); satirIci(d.body); });
    addEventListener("load", tara);
    window.__rcPb2 = {
      OLCEK: OLCEK, hal: function () { return {zemin: k.getAttribute("data-zemin"), olcek: o, wrap: k.getAttribute("data-wrap"), sahne: k.getAttribute("data-sahne")}; }, sayi: function () { return n; },
      kur: function (ad, v) {
        if (ad === "zemin") k.setAttribute("data-zemin", v); else if (ad === "sahne") k.setAttribute("data-sahne", v); else if (ad === "wrap") k.setAttribute("data-wrap", v); else if (ad === "olcek") { o = +v; k.style.setProperty("--rc-olcek", OLCEK[o]); }
        var h = this.hal(); try { localStorage.setItem(A, JSON.stringify(h)); } catch (e) {}
        var u = new URL(location.href); if (u.searchParams.has(ad)) { u.searchParams.delete(ad); history.replaceState(history.state, "", u.pathname + u.search + u.hash); }
        try { dispatchEvent(new Event("rc-pb2")); } catch (e) {}
      }
    };
  } catch (e) {}
})();
