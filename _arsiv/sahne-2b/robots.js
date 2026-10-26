/* /robots (vitrin prototipi) · sahne yerleştirici. Vitrinin üst sahnesi (Recla Fabrikası iframe) olduğu gibi kalır.
   Ekler: Fabrika'nın altında iki motor sahnesi (yan yana; mobilde de yan yana, kare) · her huni adımı başlığının altında o adımın sahnesi.
   Vitrin adımları yeniden çizince (daha fazla / seçim) sahneler yeniden takılır; açılış hareketi yalnız ilk kez, sonra son kare.
   Veri: /assets/sahne-fabrika/hat.json — vitrinle aynı kaynak, yalnız VAR işler. Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/robots"] = function () {
  var d = document, O = window.kzO, VT = window.kzSahneVitrin || {}, ilk = true;
  var SIRA = ["Dikkat", "Site trafiği ve tıklama", "Aday", "Randevu", "Gerçek para", "Teslim", "Parayı ölçer", "Altyapı"];   /* vitrinin kendi sırası */
  function parca(sinif) { var f = d.createElement("figure"); f.className = "kzg-parca " + sinif; f.setAttribute("aria-hidden", "true"); return f; }
  O.json("/assets/sahne-fabrika/hat.json").then(function (H) {
    var ix = {}; H.alanlar.forEach(function (a, i) { ix[a] = i; });
    var VAR = H.kalem.filter(function (r) { return H.durumlar[r[ix.durum]] === "VAR"; }), varNo = {}; VAR.forEach(function (r) { varNo[H.kalem.indexOf(r)] = 1; });
    var bagV = H.bag.filter(function (b) { return varNo[b[0]] && varNo[b[1]]; });
    /* motorlar */
    var sah = d.querySelector(".rv-sahne");
    if (sah && VT.motor) { var m = d.createElement("div"); m.className = "kzg-motorlar"; ["SM", "AA"].forEach(function (x) { var f = parca("kzg-motor kzg-motor-" + x.toLowerCase()); m.appendChild(f); }); sah.insertAdjacentElement("afterend", m);
      requestAnimationFrame(function () { m.querySelectorAll(".kzg-parca").forEach(function (f, i) { VT.motor[i ? "AA" : "SM"](f, { H: H, ix: ix, is: VAR, bag: bagV, SIRA: SIRA }); }); }); }
    /* huni adımları */
    var isler = d.getElementById("rv-isler");
    function tak() { if (!isler || !VT.huni) return; var sak = O.sakin;
      [].slice.call(isler.querySelectorAll(".rv-adim")).forEach(function (s) { if (s.querySelector(".kzg-huni")) return; var h2 = s.querySelector("h2"); if (!h2) return;
        var ad = h2.firstChild && h2.firstChild.nodeType === 3 ? h2.firstChild.nodeValue.trim() : h2.textContent.replace(/\d+$/, "").trim(); var fn = VT.huni[ad]; if (!fn) return;
        var no = H.huniler.indexOf(ad), is = VAR.filter(function (r) { return r[ix.huni] === no; }), il = {}; is.forEach(function (r) { il[H.kalem.indexOf(r)] = 1; });
        var f = parca("kzg-huni"); f.dataset.huni = ad; h2.insertAdjacentElement("afterend", f);
        if (!ilk) O.sakin = true; fn(f, { H: H, ix: ix, is: is, bag: bagV.filter(function (b) { return il[b[0]] || il[b[1]]; }), SIRA: SIRA }); O.sakin = sak; });
      ilk = false; }
    if (isler) { new MutationObserver(function () { tak(); }).observe(isler, { childList: true }); tak(); }
  }).catch(function () {});
  return true;
};
(function () { var s = document.createElement("style"); s.textContent =
  ".kzg-motorlar{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 16px 0}" +
  ".kzg-parca{position:relative;margin:0;pointer-events:none;background:#04060c;border:1px solid rgba(150,170,210,.18);border-radius:12px;overflow:hidden}" +
  ".kzg-motor{aspect-ratio:1/1}.kzg-huni{height:132px;margin:0 0 12px}" +
  "@media (min-width:992px){.kzg-motorlar{margin:12px 40px 0;gap:12px}.kzg-motor{aspect-ratio:16/9}.kzg-huni{height:168px}}";
  (document.head || document.documentElement).appendChild(s); })();
