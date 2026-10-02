/* Teşhis formu · PROTOTİP KAPISI (E dalgası kalem "form" · kur_form.py ile aynı iş · YALNIZ PROTOTİP)
   Ana sayfadaki [data-teshis] formuna eklenir (ekleme işi birleştiricide: tools/kur/parca/form.json).
   Ne yapar: geçerli gönderimi /api/teshis'e GÖNDERMEZ; ad · işletme · telefonun görünen biçimi · e-posta var mı bilgisini
   yalnız bu sekmenin sessionStorage'ına yazar (adres çubuğuna kişisel veri yazılmaz) ve /teshis/tesekkur'a geçer.
   Geçersiz gönderimde hiçbir şey yapmaz: sayfanın kendi doğrulaması hata iletisini gösterir (kurallar canlı formla aynı).
   Ek kilit: bu betik yüklüyken /api/teshis'e giden her fetch reddedilir (dış ileti 0).
   Canlıya geçişte bu betik ÇIKARILIR; canlı form /api/teshis başarısında aynı sessionStorage kaydını yazıp /teshis/tesekkur'a geçer. */
(function () {
  var ANAHTAR = "rc-teshis-prototip", HEDEF = "/teshis/tesekkur";
  if (window.fetch && !window.__rcTeshisKilit) {
    window.__rcTeshisKilit = 1;
    var asil = window.fetch;
    window.fetch = function (u, o) {
      var y = String(u && u.url ? u.url : u || "");
      if (/(^|\/\/[^\/]+)\/api\/teshis(\?|$)/.test(y) || y === "/api/teshis") return Promise.reject(new Error("prototip: teşhis gönderimi kapalı"));
      return asil.apply(this, arguments);
    };
  }
  var TEL = /^\+\d{10,15}$/, EP = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  function telGoster(x) { return /^\+90\d{10}$/.test(x) ? "0" + x.slice(3, 6) + " " + x.slice(6, 9) + " " + x.slice(9, 11) + " " + x.slice(11, 13) : x; }
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.matches || !f.matches("form[data-teshis]")) return;
    var ad = (f.ad && f.ad.value || "").trim(), is = (f.isletme && f.isletme.value || "").trim(), tel = telNorm(f.telefon && f.telefon.value), ep = (f.eposta && f.eposta.value || "").trim();
    var gecerli = ad.length >= 2 && is.length >= 2 && TEL.test(tel) && (!ep || EP.test(ep));
    if (!gecerli) return;                      // sayfanın kendi doğrulaması iletisini gösterir; fetch kilidi yine de açık değil
    e.preventDefault(); e.stopImmediatePropagation();
    if (f.web && f.web.value) return;          // bal küpü: canlı kapı da sessiz kabul eder; prototipte hiçbir şey olmaz
    try { sessionStorage.setItem(ANAHTAR, JSON.stringify({ ad: ad, isletme: is, tel: telGoster(tel), eposta: !!ep, iys: !!(f.iys_eposta && f.iys_eposta.checked && ep) })); } catch (x) {}
    location.assign(HEDEF);
  }, true);
})();
