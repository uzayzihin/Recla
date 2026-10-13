(function () {
  var d = document, w = window;
  if (w.__rcDonusum) return; w.__rcDonusum = 1;
  var FORM = "rc-teshis-prototip", OZ_FORM = "rc-donusum-form", OZ_RANDEVU = "rc-donusum-randevu";
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function ozet(s) { var h = 5381, i; s = String(s); for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function yol() { return location.pathname; }
  function olay(tur) { if (typeof w.rcOlcum === "function") w.rcOlcum("donusum", { sayfa: yol(), tur: tur }); }

  /* ── form: değer var + özeti yeni → bir olay ── */
  function formDonusum() {
    var v = ss(FORM); if (!v) return false;
    var o = ozet(v); if (ss(OZ_FORM) === o) return false;
    ss(OZ_FORM, o); olay("form"); return true;
  }

  /* ── /teshis gönderimi burada YAKALANMAZ (13 Eki, fix/teshis-gonderim): eski yakalayıcı window aşamasında formu durdurup sunucuya hiç
     göndermeden teşekkür sayfasına geçiyordu. Gönderimi teshis/prototip-form.js yapar; "form" dönüşümü teşekkür sayfasında,
     yalnız sunucu {ok:true} dönünce yazılan oturum kaydından sayılır (formDonusum). ── */

  /* ── randevu: takvim gömüsü yüklenince bookingSuccessful dinlenir (gömüyü kuran magician-app.js; burada yalnız dinleme) ── */
  var calBagli = false;
  function calBagla() {
    if (calBagli || typeof w.Cal !== "function") return calBagli;
    calBagli = true;
    w.Cal("on", { action: "bookingSuccessful", callback: function (e) {
      var v = (e && e.detail && e.detail.data) || {}, b = v.booking || v || {};
      var k = ozet(b.uid || b.id || v.startTime || b.startTime || (v.date || "") + "|" + Date.now());
      var liste = (ss(OZ_RANDEVU) || "").split(",").filter(Boolean);
      if (liste.indexOf(k) >= 0) return;
      liste.push(k); ss(OZ_RANDEVU, liste.slice(-20).join(",")); olay("randevu");
    } });
    return true;
  }

  /* ── ödeme: sayfada işaretli öğe (kimlik başına bir kez) ── */
  function odeme() {
    [].forEach.call(d.querySelectorAll('[data-donusum="odeme"][data-donusum-kimlik]'), function (x) {
      var k = "rc-donusum-odeme-" + ozet(x.getAttribute("data-donusum-kimlik"));
      if (ss(k)) return; ss(k, "1"); olay("odeme");
    });
  }

  /* ── /m/app: "alındı" adımı açık ve form adımı kapalıyken (gönderim) form dönüşümü; sonra takvim dinleyicisi ── */
  function acik(el) { return !!el && !el.closest("[hidden]"); }
  function appBak() {
    var alindi = d.querySelector('[data-akis-adim="alindi"]');
    if (alindi && acik(alindi) && !acik(d.querySelector('[data-akis-adim="form"]'))) formDonusum();
    if (alindi && acik(alindi)) calBagla();
  }

  function basla() {
    if (d.querySelector("[data-tesekkur]")) formDonusum();   // /tesekkur
    odeme();
    if (d.querySelector("[data-akis-adim]") && "MutationObserver" in w) {
      appBak();
      new MutationObserver(appBak).observe(d.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
      var n = 0, s = setInterval(function () { if (calBagla() || ++n > 120) clearInterval(s); }, 500);   // gömü 60 sn içinde
    } else calBagla();
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", basla); else basla();
})();
