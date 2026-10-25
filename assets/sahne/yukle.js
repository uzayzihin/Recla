/* Sahne yükleyici · iç sayfalar. location.pathname'e göre sayfanın kendi sahne dosyasını ve düzenini sırayla yükler:
     /cevap/<ad>  → kab.js + sayfa/<ad>.js + kaymaz.js (cevap düzeni; sahne window.kzSahne kancasıyla bağlanır)
     öteki sayfa  → ortak.js + kab.js + sayfa/<yol>.js + kaymaz-genel.js (kaymaz ya da kayar kararı kaymaz-genel.js'te)
   kab.js (ortak sahne kabı: bant, HUD, 12 sn saat, kayıt tozu, tek WebGL2 bağlamı) her sahne paketinden önce; /robots'ta robots sahnelerinden önce.
   /beyin aynı düzende; sahnesi sayfa dosyası değil, landing'deki Beyin (kaymaz-genel.js).
   Ana sayfa, /sahne/fabrika ve /app kendi düzeninde kalır. Düzen css'i sayfanın head'inde; kalıp kurulana dek içeriği o css gizler. */
(function () {
  var d = document, y = location.pathname.replace(/\/+$/, "") || "/", K = "/assets/sahne/";
  if (y === "/" || y === "/sahne/fabrika" || /^\/app(\/|$)/.test(y)) return;
  /* /robots sahnesi yalnız vitrin gövdesiyle (.rv) çalışır; öbür gövdede sayfa olduğu gibi kalır */
  if (y === "/robots" && !d.querySelector("main.rv")) return;
  var sira, m = y.match(/^\/cevap\/([a-z0-9-]+)$/);
  if (m) {
    window.kzSahne = function (kap) { var f = (window.kzSahneSayfa || {})[m[1]]; if (!f) return false; kap.classList.add("hazir"); return f(kap, d.querySelector("main")); };
    sira = [K + "kab.js", K + "sayfa/" + m[1] + ".js", K + "kaymaz.js"];
  } else {
    var ad = y.slice(1).replace(/\//g, "-");
    sira = [K + "ortak.js"].concat(y === "/beyin" ? [] : [K + "kab.js"], y === "/robots" ? [K + "sayfa/robots-motor.js", K + "sayfa/robots-huni.js"] : [], y === "/beyin" ? [] : [K + "sayfa/" + ad + ".js"], [K + "kaymaz-genel.js"]);
  }
  /* async=false: eklenme sırasıyla çalışır (kaymaz en son, sahneler önce kaydolur) */
  sira.forEach(function (u) { var s = d.createElement("script"); s.src = u; s.async = false; d.head.appendChild(s); });
})();
