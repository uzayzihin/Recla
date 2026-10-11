/* Dönüşüm olayı etiketi (m1 a0 Ölçüm satırı · K93 · EK-6; Sprint 0 fişi 11 Eki 20:54). olcum.js'in YANINA yüklenir, onun rcOlcum'unu kullanır:
   tek olay adı "donusum", alan "tur" = form · randevu · odeme (+ "sayfa"). olcum.js yoksa ya da DNT/GPC açıksa hiçbir şey kaydedilmez (rcOlcum boş).
   Kaynak İzi: "every prospect goes into a tracker." reNTvFS0 E:45 · "the analytics status is now active and working," LjQsq9C8 E:229 ·
   teşekkür sayfası kalır jmTJB6AG ASR:4081-4084 · çift sayım 0 jIrinAUP R:900/:907.
   MÜKERRER 0: aynı dönüşüm ikinci kez sayılmaz.
     form    → teşhis formu doğru doldurulunca sitenin kendi oturum anahtarı rc-teshis-prototip yazılır (m/_js üreticisi · magician-app.js).
               Teşekkür sayfası (/m/tesekkur/) ya da /m/app "alındı" adımı o değerin KISA ÖZETİNİ (djb2, kişisel veri değil) rc-donusum-form'a
               yazar; özet aynıysa olay yok → yeniden yükleme · geri gelme · iki yüzeyde görme = 1 olay.
     randevu → takvim gömüsünün bookingSuccessful olayı; rezervasyon kimliği (yoksa başlangıç saati) özeti rc-donusum-randevu listesinde.
     odeme   → sayfada [data-donusum="odeme"][data-donusum-kimlik] varsa kimlik başına bir kez (bugün ödeme sayfası yok: ████).
   KVKK: çerez 0 · localStorage 0 · sessionStorage yalnız yukarıdaki iki anahtar (özet, ham veri değil) · alan değeri gönderilmez.
   Prototip: /m/teshis formu gönderim YAPMAZ (m/_js fetch kilidi aynen); bu dosya yalnız hedefi /m/tesekkur/'a çevirir (birleşim notu SONUC'ta). */
(function () {
  var d = document, w = window;
  if (w.__rcDonusum) return; w.__rcDonusum = 1;
  var FORM = "rc-teshis-prototip", OZ_FORM = "rc-donusum-form", OZ_RANDEVU = "rc-donusum-randevu", TESEKKUR = "/m/tesekkur/";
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

  /* ── /m/teshis: aynı doğrulama (m/_js birebir), hedef teşekkür sayfası. window yakalama aşaması belge dinleyicisinden ÖNCE koşar. ── */
  var TEL = /^\+\d{10,15}$/, EP = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  function telGoster(x) { return /^\+90\d{10}$/.test(x) ? "0" + x.slice(3, 6) + " " + x.slice(6, 9) + " " + x.slice(9, 11) + " " + x.slice(11, 13) : x; }
  w.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.matches || !f.matches("form[data-teshis]")) return;
    var ad = (f.ad && f.ad.value || "").trim(), is = (f.isletme && f.isletme.value || "").trim(), tel = telNorm(f.telefon && f.telefon.value), ep = (f.eposta && f.eposta.value || "").trim();
    if (!(ad.length >= 2 && is.length >= 2 && TEL.test(tel) && (!ep || EP.test(ep)))) return;   // geçersiz: sayfanın kendi doğrulaması sürer
    e.preventDefault(); e.stopPropagation();
    if (f.web && f.web.value) return;   // bal küpü: sessiz
    ss(FORM, JSON.stringify({ ad: ad, isletme: is, tel: telGoster(tel), eposta: !!ep, iys: !!(f.iys_eposta && f.iys_eposta.checked && ep) }));
    location.assign(TESEKKUR);
  }, true);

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
    if (d.querySelector("[data-tesekkur]")) formDonusum();   // /m/tesekkur/
    odeme();
    if (d.querySelector("[data-akis-adim]") && "MutationObserver" in w) {
      appBak();
      new MutationObserver(appBak).observe(d.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
      var n = 0, s = setInterval(function () { if (calBagla() || ++n > 120) clearInterval(s); }, 500);   // gömü 60 sn içinde
    } else calBagla();
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", basla); else basla();
})();
