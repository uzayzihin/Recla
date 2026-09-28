/* PB v2 site tipi (fiş 20260929-0057) · YALNIZ PROTOTİP · sayfa metni değişmez (yeni söz 0; ikonlar aria-hidden)
   baş: ana sayfa işareti (data-pb2s) ilk boyamadan önce · menü çekmecesi · satır ikonları · sağ yuvarlak giriş
   ana sayfa: kutulu beyin sahnesi yerine zemindeki sinaps şeridi (beyin-katman.js "app" bandı, gerçek kayıt) */
(function () {
  try {
    var d = document, k = d.documentElement, y = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "");
    var ana = y === "" || y === "/";
    if (ana) k.setAttribute("data-pb2s", "ana");
    var IK = {
      "/app": '<path d="M5 12h14M13 6l6 6-6 6"/>',
      "/geo": '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
      "/robots/hareket": '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M7.5 14h9"/>',
      "/hakkimizda": '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
      "/iletisim": '<path d="M4 6.5h16v11H4z"/><path d="M4.5 7l7.5 6 7.5-6"/>',
      "/yatirimci": '<path d="M4 18.5h16M6 15l4-4 3 3 5-6"/>'
    };
    function svg(ic, c) { return '<svg class="' + c + '" viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg>'; }
    function bas() {
      var h = d.querySelector("header.ust-menu"); if (!h || h.__pb2) return !!h;
      var p = d.getElementById("menu-panel"), b = h.querySelector("[data-menu]"); if (!p || !b) return false;
      h.__pb2 = 1;
      // sağ yuvarlak: menüdeki Giriş bağlantısının kopyası (aynı söz, aria-label olarak)
      var g = p.querySelector('a[href="/app"]');
      if (g) {
        var s = d.createElement("a"); s.className = "pb2-sag"; s.href = "/app";
        s.setAttribute("aria-label", (g.querySelector("span") || g).textContent.trim());
        s.innerHTML = svg('<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5"/>', "");
        h.insertBefore(s, p);
      }
      // çekmece başı: işaret + marka adı (başlıktaki söz)
      var m = h.querySelector(".marka, .rc-legal__brand b");
      if (m) { var cb = d.createElement("div"); cb.className = "pb2-cekmece-bas"; cb.setAttribute("aria-hidden", "true"); cb.innerHTML = "<b></b>"; cb.firstChild.textContent = m.textContent.trim(); p.insertBefore(cb, p.firstChild); }
      var kp = p.querySelector("[data-menu-kapat]"); if (kp) kp.insertAdjacentHTML("beforeend", svg('<path d="M6 6l12 12M18 6L6 18"/>', ""));
      p.querySelectorAll("a[href]").forEach(function (a) { var ic = IK[a.getAttribute("href")]; if (ic) a.insertAdjacentHTML("afterbegin", svg(ic, "pb2-ik")); });
      // perde: çekmece açıkken sayfayı karartır, dokununca kapatır
      var perde = null;
      function durum() {
        var acik = p.classList.contains("acik");
        k.classList.toggle("pb2-cekmece-acik", acik);
        if (acik && !perde) { perde = d.createElement("button"); perde.type = "button"; perde.className = "pb2-perde"; perde.tabIndex = -1; perde.setAttribute("aria-hidden", "true"); perde.addEventListener("click", function () { if (kp) kp.click(); else b.click(); }); h.appendChild(perde); }
        else if (!acik && perde) { perde.remove(); perde = null; }
      }
      new MutationObserver(durum).observe(p, {attributes: true, attributeFilter: ["class"]});
      return true;
    }
    function anaSayfa() {
      if (!ana) return true;
      var hero = d.querySelector(".hero-v6"), sahne = d.querySelector(".beyin-bolum .beyin-sahne");
      if (!hero || !sahne) return false;
      if (!hero.querySelector(".pb2-isaret")) { var i = d.createElement("span"); i.className = "pb2-isaret"; i.setAttribute("aria-hidden", "true"); hero.insertBefore(i, hero.firstChild); }
      if (!d.querySelector(".bb-ana")) {
        var s = d.createElement("section"); s.className = "bb bb-ana"; s.setAttribute("data-bb", "app"); s.setAttribute("aria-label", "Recla Beyni");
        s.innerHTML = '<canvas class="bb-tuval" role="img" aria-label="Recla Beyni"></canvas><div class="bb-alt"><span class="bb-durum" role="status"><i aria-hidden="true"></i><span>veri okunuyor…</span></span><button type="button" disabled>▶ tekrar</button><a href="/beyin">Recla Beyni →</a></div>';
        sahne.parentNode.insertBefore(s, sahne);
      }
      var ac = d.querySelector(".alt-cubuk .pill.vurgu");
      if (ac && !ac.querySelector(".tus")) ac.insertAdjacentHTML("beforeend", '<span class="tus" aria-hidden="true"></span>');
      return !!ac;
    }
    var b1 = 0, b2 = 0, o = new MutationObserver(function () { if (!b1) b1 = bas(); if (!b2) b2 = anaSayfa(); if (b1 && b2) o.disconnect(); });
    o.observe(k, {childList: true, subtree: true});
    d.addEventListener("DOMContentLoaded", function () { if (!b1) bas(); if (!b2) anaSayfa(); o.disconnect(); });
  } catch (e) { if (window.console) console.error("pb2-site", e); }
})();
