/* Beyin kalıbı · iç sayfaların landing ile aynı davranışı:
   1 · üst çubuk sabit; sayfa başında zeminsiz (landing gibi), kayınca koyu cam
   2 · Beyin landing'deki sırada: mobilde başlığın hemen altında, masaüstünde sağda; canlı sahne (gömme kipi, yazısız);
       hareket azaltma ya da veri tasarrufunda sahnenin durağan karesi
   3 · menü paneli landing'in kendi paneli (aynı kökenden, ilk açılışta bir kez alınır; alınamazsa sayfanın menüsü kalır) */
(function () {
  var d = document, k = d.documentElement;
  if (!k.classList.contains("m-kok")) return;

  /* 1 · kayınca cam */
  var kay = function () { k.classList.toggle("bk-kaydi", (window.scrollY || 0) > 8); };
  window.addEventListener("scroll", kay, { passive: true }); kay();

  /* 2 · Beyin */
  var h1 = d.querySelector("main h1");
  /* başlık bloğu: etiket + başlık + alt satırlar (landing'de Beyin bunlardan sonra gelir) */
  var blok = h1 && (h1.closest(".hero, section.giris, .r-yasal-bas, .m-haber-kap") || h1);
  /* sayfanın kendi sahnesi varsa (robots: Recla Fabrikası) ikinci sahne eklenmez; landing'de tek sahne var */
  var kendiSahne = d.querySelector("main .r-sahne, main [data-r-sahne]");
  if (blok && !kendiSahne) {
    var bant = d.createElement("div"); bant.className = "bk-sahne"; bant.setAttribute("aria-hidden", "true");
    var sakin = false;
    try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var c = navigator.connection; if (c && c.saveData) sakin = true;
    /* sayfanın kendi sahnesi yükleniyorsa (assets/sahne/yukle.js) Beyin çerçevesi açılmaz: bant yalnız yer tutar, sahne onu doldurur ya da kaldırır */
    var sahneVar = !!d.querySelector('script[src*="/assets/sahne/yukle.js"]');
    if (sahneVar) { bant.classList.add("hazir"); }
    else if (sakin) { bant.classList.add("bk-kare", "hazir"); }
    else {
      var f = d.createElement("iframe"); f.src = "/sahne/beyin?gom=1&kip=serit"; f.title = "Recla Beyni"; f.tabIndex = -1;
      f.setAttribute("referrerpolicy", "same-origin");
      f.addEventListener("load", function () {
        try { var s = f.contentDocument.createElement("style"); s.textContent = ".sb-hud,.sb-kart,.sb-yok{display:none!important}html,body,.sb-sahne{background:#04060c!important}"; f.contentDocument.head.appendChild(s); } catch (e) {}
        bant.classList.add("hazir");   /* yüklenmeden boş (beyaz) çerçeve görünmesin */
      });
      bant.appendChild(f);
    }
    blok.insertAdjacentElement("afterend", bant);
  }

  /* 3 · menü paneli = landing paneli */
  var menu = d.querySelector(".r-menu"), ac = d.querySelector("[data-m-ac]"), alindi = false;
  function al() {
    if (alindi || !menu || !window.fetch || !window.DOMParser) return; alindi = true;
    fetch("/", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (h) {
      var p = new DOMParser().parseFromString(h, "text/html").getElementById("lp-panel"); if (!p) return;
      p.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id"); });   /* kimlik çakışmasın */
      var cip = p.querySelector(".lp-durum-bag");
      if (cip) { cip.removeAttribute("data-hal"); var y = cip.querySelector("span"); if (y) y.textContent = cip.getAttribute("aria-label") || ""; }   /* canlı durum burada okunmaz: sahte durum yazılmaz */
      menu.innerHTML = p.innerHTML; menu.classList.add("bk-panel");
    }).catch(function () { alindi = false; });
  }
  if (ac) { ac.addEventListener("pointerenter", al, { once: true }); ac.addEventListener("focus", al, { once: true }); ac.addEventListener("click", al); }
  if ("requestIdleCallback" in window) requestIdleCallback(al, { timeout: 3000 }); else setTimeout(al, 1500);
})();
