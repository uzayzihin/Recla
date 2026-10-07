/* Magician K5 · h1 kelime belirmesi — üretici bu dosyayı gövde sonuna SATIR İÇİ basar (referans: betik altbilgide hemen koşar, ertelenmiş dosyaları beklemez). */
(function () {
  var d = document, k = d.documentElement;
  /* ── h1 kelime belirmesi · referans ölçüsü: her kelime inline-block, 100–500 ms rastgele gecikme, 800 ms opaklık + 24 px yükselme
     cubic-bezier(.16,1,.3,1), görünüme %20 girince; ekran okuyucu için gizli tam metin, görünen kelimeler aria-hidden ── */
  var bas = d.querySelector("h1[data-m-kelime]");
  if (bas && !bas.classList.contains("m-kelime-hazir")) {
    var sar = function (n) {
      if (n.nodeType === 3) {
        var f = d.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (x) {
          if (!x) return;
          var sp = d.createElement("span");
          if (/^\s+$/.test(x)) sp.className = "m-bosluk";
          else { sp.className = "m-kelime"; sp.style.transitionDelay = Math.round(100 + Math.random() * 400) + "ms"; }
          sp.textContent = x; f.appendChild(sp);
        });
        return f;
      }
      if (n.nodeType === 1) { var c = n.cloneNode(false); [].forEach.call(n.childNodes, function (ch) { c.appendChild(sar(ch)); }); return c; }
      return n.cloneNode(true);
    };
    var okunur = d.createElement("span"); okunur.className = "m-gizli"; okunur.innerHTML = bas.innerHTML;
    var gorunen = d.createElement("span"); gorunen.setAttribute("aria-hidden", "true");
    [].forEach.call(bas.childNodes, function (ch) { gorunen.appendChild(sar(ch)); });
    bas.innerHTML = ""; bas.appendChild(okunur); bas.appendChild(gorunen);
    bas.classList.add("m-kelime-hazir");
    if ("IntersectionObserver" in window) {
      var gozcu = new IntersectionObserver(function (girdiler) {
        girdiler.forEach(function (g) { if (g.isIntersecting) { requestAnimationFrame(function () { bas.classList.add("m-kelime-goster"); }); gozcu.disconnect(); } });
      }, { threshold: 0.2 });
      gozcu.observe(bas);
    } else bas.classList.add("m-kelime-goster");
  }
  k.classList.remove("m-js-anim");

})();
