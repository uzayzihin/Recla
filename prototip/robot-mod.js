(function (w, d) {
  "use strict";
  var ANA = "/prototip/recla-logo-ana.svg", ACIK = "/prototip/recla-logo-ana-acik.svg", bekliyor = 0;
  function koyu(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) {
      var m = (getComputedStyle(e).backgroundColor || "").match(/[\d.]+/g);
      if (m && m.length >= 3 && (m.length < 4 || +m[3] > 0.5)) return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] < 128;
    }
    return !!(w.matchMedia && w.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function src(el) { return koyu(el || d.body || d.documentElement) ? ANA : ACIK; }
  function tara() {
    bekliyor = 0;
    var l = d.querySelectorAll("img[data-rc-robot]");
    for (var i = 0; i < l.length; i++) { var s = src(l[i].parentElement); if (l[i].getAttribute("src") !== s) l[i].setAttribute("src", s); }
  }
  function sonra() { if (!bekliyor) { bekliyor = 1; (w.requestAnimationFrame || setTimeout)(tara); } }
  function gecis() { sonra(); setTimeout(tara, 400); }
  w.rcRobot = { src: src, tara: tara };
  function kur() {
    var tema = new MutationObserver(gecis), A = { attributes: true, attributeFilter: ["class", "data-theme", "style"] };
    tema.observe(d.documentElement, A); tema.observe(d.body, A);
    new MutationObserver(sonra).observe(d.body, { childList: true, subtree: true });
    if (w.matchMedia) { var q = w.matchMedia("(prefers-color-scheme: dark)"); if (q.addEventListener) q.addEventListener("change", gecis); else if (q.addListener) q.addListener(gecis); }
    tara();
  }
  if (d.body) kur(); else d.addEventListener("DOMContentLoaded", kur);
})(window, document);
