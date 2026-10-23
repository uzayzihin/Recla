/* Beyin kalıbı: sayfanın tepesine canlı Recla Beyni (gömme kipi, şerit). Hareket azaltma ya da veri tasarrufu açıksa eklenmez;
   o zaman durağan kare (CSS body::before) kalır. Sahne tıklanmaz, sayfa kayar; bağlar sahnenin kendi sayfasında. */
(function () {
  var d = document;
  if (!d.documentElement.classList.contains("m-kok")) return;
  try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
  var c = navigator.connection; if (c && c.saveData) return;
  var k = d.createElement("div"); k.className = "bk-sahne"; k.setAttribute("aria-hidden", "true");
  var f = d.createElement("iframe"); f.src = "/sahne/beyin?gom=1&kip=serit"; f.title = "Recla Beyni"; f.tabIndex = -1;
  f.setAttribute("referrerpolicy", "same-origin");
  /* sahne aynı kökenden: yazı katmanını (sayaç, satırlar, kart) gizle; yalnız beyin kalır, sayfa başlığıyla üst üste binmez */
  f.addEventListener("load", function () {
    try { var s = f.contentDocument.createElement("style"); s.textContent = ".sb-hud,.sb-kart,.sb-yok{display:none!important}html,body,.sb-sahne{background:#04060c!important}"; f.contentDocument.head.appendChild(s); } catch (e) {}
    k.classList.add("hazir");   /* yüklenmeden boş (beyaz) çerçeve görünmesin */
  });
  k.appendChild(f); d.body.insertBefore(k, d.body.firstChild);
})();
