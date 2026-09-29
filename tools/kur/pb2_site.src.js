/* PB v2 site tipi (fiş 20260929-0057) · YALNIZ PROTOTİP · sayfa metni değişmez (ikonlar aria-hidden; tek yeni söz "Yeni iş", [TÜRETİLDİ] aşağıda)
   Tek prototip ADIM 4 (29 Eyl): pb-v2-site'ın 5 açık farkı Claude iPhone'a göre kapandı (menü simgesi · serif çekmece başı · arama yuvarlağı ·
   alt hap + hesap yuvarlağı · itilen kart, karartma yok) · menünün ilk satırı recla.app/app girişi (05:49 "acilan menunun en ustunde recla.app/app girisi")
   baş: ana sayfa işareti (data-pb2s) ilk boyamadan önce · menü çekmecesi · satır ikonları · sağ yuvarlak giriş
   ana sayfa: kutulu beyin sahnesi yerine zemindeki sinaps şeridi (beyin-katman.js "app" bandı, gerçek kayıt) */
(function () {
  try {
    var d = document, k = d.documentElement, y = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "");
    var ana = y === "" || y === "/";
    if (ana) k.setAttribute("data-pb2s", "ana");
    // ONARIM 1 (29 Eyl) · S1/S16: eski tipte kalan sayfalar (yasal 5 + /ret + /palet) PPB zeminine ve 17 px gövdeye bağlanır (pb2_site.src.css)
    if (/^\/(gizlilik|hakkimizda|iletisim|kosullar|kvkk|ret|palet|isletme-test)$/.test(y)) k.classList.add("pb2-yasal");
    if (y === "/yatirimci") k.setAttribute("data-sayfa", "yatirimci");
    var IK = {
      "/app": '<path d="M5 12h14M13 6l6 6-6 6"/>',
      "/geo": '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
      "/robots/hareket": '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M7.5 14h9"/>',
      "/hakkimizda": '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
      "/iletisim": '<path d="M4 6.5h16v11H4z"/><path d="M4.5 7l7.5 6 7.5-6"/>',
      "/yatirimci": '<path d="M4 18.5h16M6 15l4-4 3 3 5-6"/>',
      "/robots": '<rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 7V4.5M9.5 12h.1M14.5 12h.1M9.5 15h5"/>',
      "/beyin": '<circle cx="7" cy="8" r="1.6"/><circle cx="16.5" cy="7" r="1.6"/><circle cx="12" cy="13" r="1.6"/><circle cx="6.5" cy="17" r="1.6"/><circle cx="17.5" cy="16.5" r="1.6"/><path d="M8.3 9.2l2.4 2.6M15.3 8.3l-2.2 3.4M10.7 14l-2.9 2M13.4 13.8l2.8 1.9"/>',
      "/vaka": '<path d="M5 4.5h10l4 4v11H5z"/><path d="M14.5 4.5v4.5H19M8.5 13h7M8.5 16.5h5"/>'
    };
    // ONARIM 1 · S6/S15 tek menü: her sayfada aynı satırlar, aynı sıra (05:49: en üstte recla.app/app girişi, altında GEO Robot) · TR · EN her menüde.
    // Yeni satırlar (Kadro · Recla Beyni · Vakalar) sayfaların kendi başlıkları; gezinme için eklendi ("her yerde her yeri gezebilmeliyim", 16:47).
    var MENU = [["/app", "Giriş", "Sign in", "recla.app/app", "giris"], ["/geo", "GEO robotu", "The GEO robot"], ["/robots/hareket", "Koşu klavyesi", "The run keyboard"],
      ["/robots", "Kadro", "Team"], ["/beyin", "Recla Beyni", "Recla Brain"], ["/vaka", "Vakalar", "Cases"],
      ["/hakkimizda", "Hakkımızda", "About"], ["/iletisim", "İletişim", "Contact"], ["/yatirimci", "Recla'ya yatırım", "Invest Recla", null, "silik"]];
    var UCGEN = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>';
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
    function satir(m) {
      return '<a href="' + m[0] + '"' + (m[4] ? ' class="' + m[4] + '"' : '') + '><span class="pb2-t" data-tr="' + esc(m[1]) + '" data-en="' + esc(m[2]) + '">' + esc(m[1]) + '</span>' + (m[3] ? '<small>' + m[3] + '</small>' : '') + '</a>';
    }
    function dilSatiri() { return '<div class="dil dil-min pb2-dil" role="group" aria-label="Dil / Language"><button type="button" data-pb2-dil="tr" aria-pressed="true">TR</button><span class="ayir" aria-hidden="true">·</span><button type="button" data-pb2-dil="en" aria-pressed="false">EN</button></div>'; }
    // başlığı olmayan ya da menüsü olmayan sayfa: aynı Claude iPhone çubuğu + aynı çekmece (sayfanın kendi alt satırı korunur)
    function cubukKur() {
      var h = d.querySelector("header.ust-menu, header.ust, header.rc-legal__top"), yeni = 0;
      if (h && d.readyState === "loading") {
        // başlık daha ayrıştırılıyor mu: Recla Beyni bandı başlığın hemen arkasına erken girer; ondan sonraki ilk öğe yoksa bekle
        var pn0 = d.getElementById("menu-panel"), hz = pn0 && h.contains(pn0) && h.querySelector("[data-menu]");
        var n = h.nextElementSibling; while (n && (n.classList.contains("bb") || n.id === "rc-serit-yer" || n.id === "rc-serit")) n = n.nextElementSibling;
        if (!hz && !n) return false;
      }
      if (!h) {
        if (d.readyState === "loading" || !d.body) return false;
        h = d.createElement("header"); yeni = 1;
      }
      if (h.__pb2c) return true; h.__pb2c = 1;
      var p = d.getElementById("menu-panel");
      if (p && h.contains(p) && h.querySelector("[data-menu]")) { h.classList.add("ust"); menuDuzelt(p); return true; }
      // alt satır: sayfanın kendi sözü (Recla Beyni · Timeturk için hazırlandı · pazarlama kurulumu …) aynen
      var alt = h.querySelector(".alt, small"), altHtml = alt ? alt.innerHTML : "";
      if (!altHtml) { var mk = h.querySelector(".marka, b"); var sp = h.querySelector("span:not(.cip)"); var t = mk && mk.textContent.trim(); altHtml = t && t !== "Recla" ? esc(t) : sp && sp !== mk ? esc(sp.textContent.trim()) : ""; }
      if (!altHtml && yeni) { var tt = (d.title || "").replace(/\s*[·:|\u2014-]\s*Recla\s*$/, "").replace(/^Recla\s*[·:|\u2014-]\s*/, "").split(" · ")[0].trim(); altHtml = esc(tt); }
      var mb = h.querySelector("a.marka-bag");
      if (!mb || h.classList.contains("rc-legal__top")) {
        h.innerHTML = '<a class="marka-bag" href="/" aria-label="Recla · ana sayfa">' + UCGEN + '<div><div class="marka">Recla</div>' + (altHtml ? '<div class="alt">' + altHtml + '</div>' : '') + '</div></a>';
        h.className = "ust ust-menu pb2-ek";
      } else h.classList.add("ust", "ust-menu", "pb2-ek");
      h.insertAdjacentHTML("beforeend", '<div class="ucu"><button type="button" class="menu-dugme simge" data-menu aria-expanded="false" aria-controls="menu-panel" aria-label="Menü"><svg viewBox="0 0 22 22" aria-hidden="true"><path class="c1" d="M4 8h14"/><path class="c2" d="M4 14h14"/></svg></button></div>'
        + '<' + 'nav id="menu-panel" class="menu-panel" aria-label="Ana menü"><button class="menu-kapat" type="button" data-menu-kapat><span>Kapat</span> <span aria-hidden="true">×</span></button>' + MENU.map(satir).join("") + dilSatiri() + '</' + 'nav>');
      if (yeni) { var once = d.getElementById("rc-serit") || d.getElementById("rc-serit-yer"); if (once && once.parentNode === d.body) d.body.insertBefore(h, once.nextSibling); else d.body.insertBefore(h, d.body.firstChild); }
      var pn = d.getElementById("menu-panel"), bt = h.querySelector("[data-menu]");
      function ac(x) { pn.classList.toggle("acik", x); bt.setAttribute("aria-expanded", String(x)); }
      bt.addEventListener("click", function () { ac(!pn.classList.contains("acik")); });
      pn.querySelector("[data-menu-kapat]").addEventListener("click", function () { ac(false); bt.focus(); });
      d.addEventListener("keydown", function (e) { if (e.key === "Escape" && pn.classList.contains("acik")) { ac(false); bt.focus(); } });
      menuDuzelt(pn);
      return true;
    }
    // var olan menü: eksik satırlar (Robotlar · Recla Beyni · Vakalar, girişin alt satırı, TR · EN) aynı sıraya eklenir
    function menuDuzelt(p) {
      if (p.__pb2m) return; p.__pb2m = 1;
      var once = null;
      MENU.forEach(function (m) {
        var a = p.querySelector('a[href="' + m[0] + '"]');
        if (!a) { var t = d.createElement("div"); t.innerHTML = satir(m); a = t.firstChild; if (once && once.nextSibling) p.insertBefore(a, once.nextSibling); else if (once) p.appendChild(a); else p.insertBefore(a, p.firstChild); }
        if (m[3] && !a.querySelector("small")) a.insertAdjacentHTML("beforeend", "<small>" + m[3] + "</small>");
        if (m[4] && !a.classList.contains(m[4])) a.classList.add(m[4]);
        if (m[0] === y) a.setAttribute("aria-current", "page");
        once = a;
      });
      var dl = p.querySelector(".dil");
      if (!dl) { p.insertAdjacentHTML("beforeend", dilSatiri()); dl = p.querySelector(".dil"); }
      // TR · EN: sayfanın kendi dil düğmesi varsa o çalışır; yoksa menü satırları çevrilir, EN karşılığı olmayan sayfada EN pasif (sayfa metni yalnız TR)
      var enVar = !!d.querySelector("[data-en]:not(.pb2-t),[data-i18n]");
      dl.querySelectorAll("[data-pb2-dil]").forEach(function (b) {
        if (b.getAttribute("data-pb2-dil") === "en" && !enVar) { b.setAttribute("aria-disabled", "true"); b.title = "Bu sayfanın EN sürümü yok"; }
        b.addEventListener("click", function () {
          var l = b.getAttribute("data-pb2-dil"); if (b.getAttribute("aria-disabled") === "true") return;
          var o = d.querySelector('[data-dil="' + l + '"]'); if (o) { o.click(); return; }
          d.querySelectorAll("[data-tr]").forEach(function (e) { e.textContent = e.getAttribute(l === "en" ? "data-en" : "data-tr"); });
          k.lang = l; try { localStorage.setItem("rc-dil", l); } catch (e) {}
        });
      });
    }
    // dil değişince (sayfanın kendi düğmesi de) menüye eklenen satırlar çevrilir, düğme durumu eşlenir
    new MutationObserver(function () {
      var l = k.lang === "en" ? "en" : "tr";
      d.querySelectorAll(".pb2-t").forEach(function (e) { var v = e.getAttribute(l === "en" ? "data-en" : "data-tr"); if (e.textContent !== v) e.textContent = v; });
      d.querySelectorAll("[data-pb2-dil]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-pb2-dil") === l)); });
    }).observe(k, {attributes: true, attributeFilter: ["lang"]});
    var KISI = '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5"/>';
    function svg(ic, c) { return '<svg class="' + c + '" viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg>'; }
    function bas() {
      if (!cubukKur()) return false;
      var h = d.querySelector("header.ust-menu"); if (!h || h.__pb2) return !!h;
      var p = d.getElementById("menu-panel"), b = h.querySelector("[data-menu]"); if (!p || !b) return false;
      h.__pb2 = 1;
      // sağ yuvarlak: menüdeki Giriş bağlantısının kopyası (aynı söz, aria-label olarak)
      var g = p.querySelector('a[href="/app"]'), gAd = g ? (g.querySelector("span") || g).textContent.trim() : "";
      if (g) {
        var s = d.createElement("a"); s.className = "pb2-sag"; s.href = "/app";
        s.setAttribute("aria-label", gAd);
        s.innerHTML = svg(KISI, "");
        h.insertBefore(s, p);
      }
      // FARK 1 (tek prototip ADIM 4) · menü simgesi: Claude iPhone üç çizgi, boyları kısalır (referans 28-0647-k1 · 28-2235-1)
      var bs = b.querySelector("svg"); if (bs) bs.outerHTML = '<svg class="pb2-uc" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>';
      // FARK 2 + 4 · çekmece başı: işaret + marka adı (serif, "Claude" yerine "Recla" · 06:47) · sağda arama yuvarlağı (X yok):
      // arama = prototip şeridinin Gezin haritası ("Sayfa ara" alanı; her sayfaya 2 tık, S6)
      var m = h.querySelector(".marka, .rc-legal__brand b");
      if (m) {
        var cb = d.createElement("div"); cb.className = "pb2-cekmece-bas"; cb.innerHTML = '<b aria-hidden="true"></b>'; cb.firstChild.textContent = m.textContent.trim();
        var ara = d.createElement("button"); ara.type = "button"; ara.className = "pb2-ara"; ara.setAttribute("aria-label", "Sayfa ara"); ara.innerHTML = svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4l4.6 4.6"/>', "");
        ara.addEventListener("click", function () { var gz = d.querySelector("[data-rc-gezin]"); b.click(); if (gz) setTimeout(function () { gz.click(); }, 0); });
        cb.appendChild(ara); p.insertBefore(cb, p.firstChild);
      }
      var kp = p.querySelector("[data-menu-kapat]"); if (kp) kp.insertAdjacentHTML("beforeend", svg('<path d="M6 6l12 12M18 6L6 18"/>', ""));
      p.querySelectorAll("a[href]").forEach(function (a) { var ic = IK[a.getAttribute("href")]; if (ic) a.insertAdjacentHTML("afterbegin", svg(ic, "pb2-ik")); });
      // FARK 3 · alt: solda yuvarlak hesap (Claude "R" = hesap → Giriş) · sağda dar koyu hap "+ Yeni iş" (Claude "+ New session")
      // [TÜRETİLDİ] "Yeni iş": kullanıcı 28 Eyl 07:03 "yeni iş ve ya proje üretilecekmiş gibi" · /app B akışı (hiçbir şeyi olmayan üye)
      if (g) {
        var alt = d.createElement("div"); alt.className = "pb2-alt";
        alt.innerHTML = '<a class="pb2-hesap" href="/app">' + svg(KISI, "") + '</a><a class="pb2-yeni" href="/app#b">' + svg('<path d="M12 5v14M5 12h14"/>', "") + '<span>Yeni iş</span></a>';
        alt.firstChild.setAttribute("aria-label", gAd);
        p.appendChild(alt);
      }
      // FARK 5 · açılış: çekmece soldan, sayfa yuvarlak kart olarak sağa itilir, karartma yok (referans 28-0647-k1).
      // Düz zeminde çekmece gövdeye taşınır (dönüşen sayfanın içinde fixed kırılır), kapanınca yerine döner; kareli zemin eski tip.
      var kart = null, yer = null;
      function durum() {
        var acik = p.classList.contains("acik"), duz = k.getAttribute("data-zemin") !== "kareli";
        k.classList.toggle("pb2-cekmece-acik", acik);
        if (acik && duz && !kart) {
          if (!yer) { yer = d.createComment("pb2-cekmece"); p.parentNode.insertBefore(yer, p); }
          d.body.appendChild(p);
          kart = d.createElement("button"); kart.type = "button"; kart.className = "pb2-kart"; kart.tabIndex = -1; kart.setAttribute("aria-hidden", "true");
          kart.addEventListener("click", function () { if (kp) kp.click(); else b.click(); });
          d.body.appendChild(kart); k.classList.add("pb2-it");
        } else if (!acik && kart) {
          kart.remove(); kart = null; k.classList.remove("pb2-it");
          if (yer && yer.parentNode) yer.parentNode.insertBefore(p, yer.nextSibling);
        }
      }
      new MutationObserver(durum).observe(p, {attributes: true, attributeFilter: ["class"]});
      return true;
    }
    function anaSayfa() {
      if (!ana) return true;
      var hero = d.querySelector(".hero-v6"), sahne = d.querySelector(".beyin-bolum .beyin-sahne");
      if (!hero || !sahne) return false;
      if (!hero.querySelector(".pb2-isaret")) { var i = d.createElement("span"); i.className = "pb2-isaret"; i.setAttribute("aria-hidden", "true"); hero.insertBefore(i, hero.firstChild); }
      // ONARIM 1 · S5: ana sayfa bandı öteki sayfalarla tek dil: robot kafası + kümeler + kapı + çıktı (1160 × 200, "robots" bandı), en üstte
      //   (17:11 "direkt en ustte") · robotlar · sistemler · araçlar ilk ekranda, /robots bölümlerine bağlı (07:17 "robotlar sistemler toolar calisiyor")
      if (!d.querySelector(".bb-ana")) {
        var hb = d.querySelector("header.ust-menu"); if (!hb) return false;
        var s = d.createElement("section"); s.className = "bb bb-ana"; s.setAttribute("data-bb", "robots"); s.setAttribute("aria-label", "Recla Beyni");
        s.innerHTML = '<canvas class="bb-tuval" role="img" aria-label="Recla Beyni"></canvas><div class="bb-alt"><span class="bb-durum" role="status"><i aria-hidden="true"></i><span>veri okunuyor…</span></span>'
          + '<' + 'nav class="bb-uclu" aria-label="robotlar · sistemler · araçlar"><a href="/robots/hareket"><span class="pb2-t" data-tr="robotlar" data-en="robots">robotlar</span></a><a href="/robots#sistemler"><span class="pb2-t" data-tr="sistemler" data-en="systems">sistemler</span></a><a href="/robots#araclar"><span class="pb2-t" data-tr="araçlar" data-en="tools">araçlar</span></a></' + 'nav>'
          + '<button type="button" disabled>▶ tekrar</button><a href="/beyin">Recla Beyni →</a></div>';
        hb.parentNode.insertBefore(s, hb.nextSibling);
      }
      var ac = d.querySelector(".alt-cubuk .pill.vurgu");
      if (ac && !ac.querySelector(".tus")) ac.insertAdjacentHTML("beforeend", '<span class="tus" aria-hidden="true"></span>');
      return !!ac;
    }
    // ONARIM 1 · S5: "Paralel robotlar" satırları robotun hareket kaydına bağlı (satırın tamamı dokunulur, metin aynı)
    function robotSatirlari() {
      if (!ana) return;
      d.querySelectorAll(".serit-robot").forEach(function (li) {
        if (li.querySelector(".pb2-satir-bag")) return;
        var a = d.createElement("a"); a.className = "pb2-satir-bag"; a.href = "/robots/hareket";
        a.setAttribute("aria-label", ((li.querySelector(".ad") || li).textContent || "").replace(/\s+/g, " ").trim() + " · hareket kaydı");
        li.appendChild(a);
      });
    }
    // ONARIM 1 · S3 dokunma hedefi ≥44 px (Claude iPhone): CSS'in yakalamadığı bağlantılar ölçülerek büyütülür.
    //   Satır içi bağlantı: dolgu + eşit eksi kenar boşluğu → dokunma alanı 44 px, dizilim aynı (kayma 0). Esnek/ızgara öğesi: en az 44 px.
    function hedefler() {
      d.querySelectorAll("a[href],[role=button],summary").forEach(function (a) {
        if (a.__pb2h || a.closest("#rc-serit,#rc-harita,#rc-gorunum,.menu-panel,.pb2-kart,svg")) return;
        var r = a.getBoundingClientRect(); if (!r.width || !r.height) return;
        var cs = getComputedStyle(a), h = r.height, w = r.width; a.__pb2h = 1;
        if (cs.display === "inline") {
          var rs = a.getClientRects(), h1 = rs.length ? rs[0].height : h;
          if (h1 < 44) { var ek = Math.ceil((44 - h1) / 2) + (parseFloat(cs.paddingTop) || 0); a.style.paddingTop = a.style.paddingBottom = ek + "px"; }
          if (rs.length !== 1) return;
          if (w < 44) { var e2 = Math.ceil((44 - w) / 2); a.style.paddingLeft = a.style.paddingRight = (parseFloat(cs.paddingLeft) || 0) + e2 + "px"; a.style.marginLeft = a.style.marginRight = (parseFloat(cs.marginLeft) || 0) - e2 + "px"; }
          return;
        }
        var ust = a.parentElement ? getComputedStyle(a.parentElement).display : "";
        if (h < 44) {
          if (/flex|grid/.test(ust)) { a.style.minHeight = "44px"; if (!/flex|grid/.test(cs.display)) a.style.display = "flex"; a.style.alignItems = "center"; }
          else { var e3 = Math.ceil((44 - h) / 2); a.style.paddingTop = a.style.paddingBottom = (parseFloat(cs.paddingTop) || 0) + e3 + "px"; }
        }
        if (w < 44) a.style.minWidth = "44px";
      });
    }
    var b1 = 0, b2 = 0, o = new MutationObserver(function () { if (!b1) b1 = bas(); if (!b2) b2 = anaSayfa(); if (b1 && b2) o.disconnect(); });
    o.observe(k, {childList: true, subtree: true});
    // ONARIM 1 · S12 (tip tek): alt bilgisi olmayan sayfaya aynı sade alt satır (sayfanın en altında; ilk ekranda kayma 0)
    function altBilgi() {
      if (d.querySelector("footer,.alt-bilgi,.rc-legal__foot,.dip,.pb2-dip") || !d.body) return;
      var f = d.createElement("footer"); f.className = "pb2-dip";
      f.innerHTML = '<div class="pb2-dip-ic"><a href="/"><span class="pb2-t" data-tr="Ana sayfa" data-en="Home">Ana sayfa</span></a><a href="/robots"><span class="pb2-t" data-tr="Kadro" data-en="Team">Kadro</span></a><a href="/vaka"><span class="pb2-t" data-tr="Vakalar" data-en="Cases">Vakalar</span></a><a href="/hakkimizda"><span class="pb2-t" data-tr="Hakkımızda" data-en="About">Hakkımızda</span></a><a href="/iletisim"><span class="pb2-t" data-tr="İletişim" data-en="Contact">İletişim</span></a><a href="/gizlilik"><span class="pb2-t" data-tr="Gizlilik" data-en="Privacy">Gizlilik</span></a><a href="/kvkk">KVKK</a><a href="/kosullar"><span class="pb2-t" data-tr="Koşullar" data-en="Terms">Koşullar</span></a></div><p class="pb2-dip-imza">Recla · <span class="pb2-t" data-tr="satış robotu" data-en="sales robot">satış robotu</span></p>';
      d.body.appendChild(f);
    }
    d.addEventListener("DOMContentLoaded", function () { if (!b1) bas(); if (!b2) anaSayfa(); robotSatirlari(); altBilgi(); o.disconnect(); hedefler(); });
    addEventListener("load", function () { hedefler(); setTimeout(hedefler, 800); });
    window.__pb2Hedef = hedefler;
  } catch (e) { if (window.console) console.error("pb2-site", e); }
})();
