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
    if (y === "/robots") k.setAttribute("data-sayfa", "robots");   // C2 onarım 1 · Y4: tip referansı /robots + /yatirimci (28 Eyl 04:55)
    // S16-3 (1 Eki) · kural 7: PPB vurgusunun ikinci hâli (beyin.js renkleri) ?ppv=beyin · rc-ppv; varsayılan türetilmiş koyu ton [TÜRETİLDİ]
    // B23 · V11 (birleştirici 2 Eki): "linkin sonuna bir şey eklense bile başka bir sürüm açılmayacak" → ?ppv · ?alt ve kayıtlı seçimleri
    //   yalnız karşılaştırma bağlamında (/karsilastirma · /pb · iframe; baş betiğindeki pr kuralıyla aynı) okunur; öteki sayfada varsayılan hâl.
    var kars = /^\/(karsilastirma|pb)(\/|$)/.test(location.pathname) || window.self !== window.top;
    if (kars) try { var q2 = new URLSearchParams(location.search), pv = q2.get("ppv"); if (pv === "beyin" || pv === "tur") localStorage.setItem("rc-ppv", pv); else pv = localStorage.getItem("rc-ppv"); if (pv === "beyin") k.setAttribute("data-ppv", "beyin"); } catch (e) {}
    // S15-1 (1 Eki) · kural 6-7: ana sayfa alt kısmı varsayılan R1 birebir; ikinci hâl ?alt=ek (R4 ek bağlantılı) · seçim rc-alt'ta saklanır
    if (ana && kars) { try { var q1 = new URLSearchParams(location.search), al = q1.get("alt"); if (al === "ek" || al === "r1") localStorage.setItem("rc-alt", al); else al = localStorage.getItem("rc-alt"); if (al === "ek") k.setAttribute("data-alt", "ek"); } catch (e) {} }
    // F9 (2 Eki): /yatirimci tek dilde; ayrı koyu zemin ve ?yatirimci= anahtarı (rc-yz) kalktı
    // ONARIM 2 · K59a: /randevu'nun eski logo bağlantısı ortak çubukla ikinci logo olmasın (ilk boyamadan önce, kayma 0)
    if (y === "/randevu") k.setAttribute("data-sayfa", "randevu");
    if (y === "/timeturk") k.setAttribute("data-sayfa", "timeturk");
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
    var MENU = [["/app", "Giriş", "Sign in", "recla.app/app", "giris"], ["/geo", "GEO probotu", "The GEO probot"], ["/robots/hareket", "Probot hareketleri", "Probot activity"],
      ["/robots", "Kadro", "Team"], ["/beyin", "Recla Beyni", "Recla Brain"], ["/vaka", "Vakalar", "Cases"],
      ["/hakkimizda", "Hakkımızda", "About"], ["/iletisim", "İletişim", "Contact"], ["/yatirimci", "Recla'ya yatırım", "Invest Recla", null, "silik"]];
    var UCGEN = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>';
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
      // ONARIM 2 · K59a (29 Eyl ders kararı "logo yanı tek satır Recla · satış robotu", her sayfa): ortak çubuğun alt satırı sayfa adı değil,
      //   her sayfada aynı tanım. Sayfa adı zaten h1'de; logo yanına basılınca 375'te yuvarlak düğmelerin altına giriyordu (/randevu, /p/pusula-klima).
      var altHtml = '<span class="pb2-t" data-tr="satış probotu" data-en="sales probot">satış probotu</span>';
      var mb = h.querySelector("a.marka-bag");
      if (!mb || h.classList.contains("rc-legal__top")) {
        // TUR 4 (şef 6 Eki): /developers ve /unsubscribe ortak katmanı yalnız money in + sağ menü için aldı; sayfanın kendi bağ satırı
        //   (Ana sayfa · Hakkımızda · Teşhis · İletişim) çubuğun hemen altında aynen kalır (yeni metin 0)
        var eskiNav = (y === "/developers" || y === "/unsubscribe") ? h.querySelector("nav.rc-legal__nav") : null;
        if (eskiNav) { eskiNav.classList.add("pb2-sayfa-bag"); h.parentNode.insertBefore(eskiNav, h.nextSibling); }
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
          cevir(l); try { localStorage.setItem("rc-dil", l); } catch (e) {}
        });
      });
      // B9: kendi dil düğmesi olmayan EN'li sayfa kayıtlı seçimi açılışta uygular (başka sayfada EN seçildiyse)
      if (enVar && !d.querySelector("[data-dil]")) { var kd = ""; try { kd = localStorage.getItem("rc-dil") || ""; } catch (e) {} if (kd === "en") { if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { cevir("en"); }); else cevir("en"); } }
    }
    // dil değişince (sayfanın kendi düğmesi de) menüye eklenen satırlar çevrilir, düğme durumu eşlenir
    // ONARIM 2 · S1/S15: EN sayfada (lang="en" baştan) de çevrilir: menü iki dilli kalmaz (Kadro · Recla Beyni · Vakalar · Yeni iş)
    // B9 · TR · EN: [data-tr] öğelerinin metni, [data-en-<nitelik>] öğelerinin niteliği (kur_en.py basar)
    function cevir(l) {
      d.querySelectorAll("[data-tr]").forEach(function (e) { e.textContent = e.getAttribute(l === "en" ? "data-en" : "data-tr"); });
      ["aria-label", "placeholder", "alt", "title"].forEach(function (n) {
        d.querySelectorAll("[data-en-" + n + "]").forEach(function (e) { e.setAttribute(n, e.getAttribute((l === "en" ? "data-en-" : "data-tr-") + n)); });
      });
      k.lang = l;
    }
    function dilUygula() {
      var l = (k.lang || "tr").slice(0, 2) === "en" ? "en" : "tr";
      d.querySelectorAll(".pb2-t").forEach(function (e) { var v = e.getAttribute(l === "en" ? "data-en" : "data-tr"); if (e.textContent !== v) e.textContent = v; });
      d.querySelectorAll("[data-pb2-dil]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-pb2-dil") === l)); });
    }
    new MutationObserver(dilUygula).observe(k, {attributes: true, attributeFilter: ["lang"]});
    var KISI = '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5"/>';
    // Üst çubuğun tek birincil çağrısı. Basılmadığı yerler:
    //   ana sayfa: aynı çağrı zaten ilk ekranda ve kaydırınca sabit alt çubukta (ikinci kopya olmaz) ·
    //   /yatirimci: o sayfaya yalnız menü eklenir · /p/*: hazırlanmış örnek sayfa, tek eylem kuralı ·
    //   /teshis/*: form zaten gönderilmiş. /unsubscribe: listeden çıkma sayfası, satış çağrısı yok (TUR 3 · D3). /app ortak katmanı hiç almaz (kendi yan menüsü var).
    var CAGRI = {yol: "/#teshis-formu", tr: "Teşhis al", en: "Get the diagnosis"};
    var SAG_YALNIZ_MENU = true;
    var CANLI_KART = true;
    // KA22 · DKS §AO3 (12 Eki): site logosu üçgen (/icon.svg); yeşil pil robot yalnız /app ve sohbet düğmesinde (hafıza recla-ana-logo · 28 Eyl)
    var LOGO = '<span class="pb2-logo"><img src="/icon.svg" alt="" width="28" height="28"></span>';
    function cagriYok() { return ana || y === "/yatirimci" || /^\/(p|teshis)(\/|$)/.test(y) || y === "/unsubscribe" || y === "/developers" || !!d.querySelector('[data-alt-cubuk] a[href$="#teshis-formu"]'); }
    function svg(ic, c) { return '<svg class="' + c + '" viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg>'; }
    function bas() {
      if (!cubukKur()) return false;
      var h = d.querySelector("header.ust-menu"); if (!h || h.__pb2) return !!h;
      var p = d.getElementById("menu-panel"), b = h.querySelector("[data-menu]"); if (!p || !b) return false;
      h.__pb2 = 1;
      // sağ yuvarlak: menüdeki Giriş bağlantısının kopyası (aynı söz, aria-label olarak)
      var g = p.querySelector('a[href="/app"]'), gAd = g ? (g.querySelector("span") || g).textContent.trim() : "";
      // TUR 4 DUR-DÜZELT (kullanıcı 6 Eki "sagdakinde sadece menu tusu"): sağda yalnız ≡ → giriş yuvarlağı ve "Teşhis al" çubuğa basılmaz (menüde durur)
      if (g && !SAG_YALNIZ_MENU) {
        var s = d.createElement("a"); s.className = "pb2-sag"; s.href = "/app";
        s.setAttribute("aria-label", gAd);
        s.innerHTML = svg(KISI, "");
        h.insertBefore(s, p);
      }
      // Tek /app çekmecesi (kullanıcı 6 Eki 14:2x "recla.app deyken sol üstte money in yazıyor ona tıkalyınca da geri recla.app/app side
      //   navigatörü açılmalı" · "kopyasını değil direkt aynınsını"): sol üstte "money in" → /app'in KENDİ çekmecesi (assets/app-cekmece.js
      //   /app'i çerçevede yalnız çekmecesiyle açar; kopya işaretleme 0). "recla.app menüsünü sağ tarafa koyacaksın" → .pb2-mi düzeni (css).
      // DUR-DÜZELT (kullanıcı 6 Eki: "ekranda 2 tane menu cubugu istiyorum soldakinde logomuz ve menu tusu(.app/app) sagdakinde sadece menu tusu(.app)
      //   her zaman her yerde ayni deneyimi istiyorum" · "logoyla beraber Recla yazacak zaten" · "Recla yazisi olacak altinda da kucuk MONEY IN engine
      //   yazabilir"): solda logo + Recla + MONEY IN engine (→ recla.app) ve ≡ (/app çekmecesi soldan, assets/app-cekmece.js); sağda yalnız ≡.
      if (!h.querySelector("[data-app-cekmece]")) {
        var sol = d.createElement("div"); sol.className = "pb2-sol";
        sol.innerHTML = '<a class="pb2-sol-marka" href="/" aria-label="Recla · ana sayfa">' + LOGO + '<span><b>Recla</b><small>MONEY IN engine</small></span></a>'
          + '<button type="button" class="menu-dugme simge pb2-app-menu" data-app-cekmece aria-label="Menüyü aç" aria-controls="app-cek" aria-expanded="false">'
          + '<svg class="pb2-uc" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg></button>';
        h.insertBefore(sol, h.firstChild); h.classList.add("pb2-mi"); k.classList.add("pb2-mi");   // kök sınıfı: açık menü gövdeye taşınınca da sağdan
        var mi = sol.querySelector("[data-app-cekmece]"), ys = d.getElementById("app-cek-js");
        if (!ys) { ys = d.createElement("script"); ys.id = "app-cek-js"; ys.src = "/assets/app-cekmece.js"; ys.defer = true; d.head.appendChild(ys); }
        mi.addEventListener("click", function () { if (!window.appCekmece) ys.addEventListener("load", function () { window.appCekmece.ac(mi); }, {once: true}); });
      }
      // Tek birincil çağrı: üst çubukta "Teşhis al" → ana sayfadaki teşhis formu (CAGRI_YOK kuralı aşağıda; çubukta aynı bağ varsa basılmaz)
      if (!SAG_YALNIZ_MENU && !cagriYok() && !h.querySelector('a[href="' + CAGRI.yol + '"],a[href="#teshis-formu"]')) {
        var cg = d.createElement("a"); cg.className = "pb2-cagri"; cg.href = CAGRI.yol;
        cg.innerHTML = '<span class="pb2-t" data-tr="' + esc(CAGRI.tr) + '" data-en="' + esc(CAGRI.en) + '">' + esc((k.lang || "tr").slice(0, 2) === "en" ? CAGRI.en : CAGRI.tr) + '</span>';
        h.insertBefore(cg, h.querySelector(".pb2-sag") || p);
        h.classList.add("pb2-cagrili");
      }
      // FARK 1 (tek prototip ADIM 4) · menü simgesi: Claude iPhone üç çizgi, boyları kısalır (referans 28-0647-k1 · 28-2235-1)
      var bs = b.querySelector("svg"); if (bs) bs.outerHTML = '<svg class="pb2-uc" viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>';
      // FARK 2 + 4 · çekmece başı: işaret + marka adı (serif, "Claude" yerine "Recla" · 06:47) · sağda arama yuvarlağı (X yok):
      // arama = prototip şeridinin Gezin haritası ("Sayfa ara" alanı; her sayfaya 2 tık, S6)
      var m = h.querySelector(".marka, .rc-legal__brand b");
      // C2 ek (şef fc9292 2 Eki · A ölçtü: logo üçgeni genişlik 0): logo = sayfanın kendi svg'si (UCGEN, fill #C85A3A = Recla Beyni --vurgu ·
      //   kullanıcı 24 Eyl 02:15 "o da turuncu ucgen logo olacak" · 28 Eyl 00:04 yatay üçgen · marka/recla-ucgen-1024.svg); adın soluna taşınır
      var lg = m && h.querySelector(".marka-bag > svg, .rc-legal__brand > svg");
      if (lg) { lg.classList.add("pb2-logo"); m.insertBefore(lg, m.firstChild); }
      if (m) {
        var cb = d.createElement("div"); cb.className = "pb2-cekmece-bas"; cb.innerHTML = '<b aria-hidden="true"></b>'; cb.firstChild.textContent = m.textContent.trim();
        var ara = d.createElement("button"); ara.type = "button"; ara.className = "pb2-ara"; ara.setAttribute("aria-label", "Sayfa ara"); ara.innerHTML = svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4l4.6 4.6"/>', "");
        ara.addEventListener("click", function () { var gz = d.querySelector("[data-rc-gezin]"); b.click(); if (gz) setTimeout(function () { gz.click(); }, 0); });
        // S15-2 (1 Eki) · S15 05:49 "acilan menunun en ustunde recla.app/app girisi olsun, altinda GEO Robot olsun": arama yuvarlağı DOM'da
        //   bağlantılardan SONRA (odak ve okuma sırası Giriş → GEO robotu → …); görsel yeri aynı (başlığın sağı: pb2_site.src.css .menu-panel > .pb2-ara)
        p.insertBefore(cb, p.firstChild);
      }
      var kp = p.querySelector("[data-menu-kapat]"); if (kp) kp.insertAdjacentHTML("beforeend", svg('<path d="M6 6l12 12M18 6L6 18"/>', ""));
      p.querySelectorAll("a[href]").forEach(function (a) { var ic = IK[a.getAttribute("href")]; if (ic) a.insertAdjacentHTML("afterbegin", svg(ic, "pb2-ik")); });
      // B8 · E9 (birleştirici): E dalgası sayfaları menüde; Giriş → GEO robotu → Run Keyboard (S15 "en ustunde recla.app/app girisi"),
      //   sonra gruplar (ad + alt satır). Var olan bağlantı tekrarlanmaz; menü sözü TR/EN data-tr/data-en (sayfanın TOGGLE'ı çevirir).
      if (!p.querySelector("[data-menu-ek]")) {
        var iki = function (x) { return '<span data-tr="' + esc(x.tr) + '" data-en="' + esc(x.en) + '">' + esc((d.documentElement.lang || "tr").slice(0, 2) === "en" ? x.en : x.tr) + '</span>'; };
        var gr = p.querySelector('a[href="/app"]');
        MENU_EK.forEach(function (g) {
          if (p.querySelector('a[href="' + g.yol + '"]')) return;
          var alt = (g.alt || []).filter(function (x) { return !p.querySelector('a[href="' + x.yol + '"]'); });
          var sr = g.sonra ? p.querySelector('a[href="' + g.sonra + '"]') : null;
          var ht = (g.ust === "/app" && !sr ? '<div class="pb2-menu-alt pb2-menu-giris" data-menu-ek>' : '<div class="pb2-menu-ek" data-menu-ek>')
            + '<a href="' + g.yol + '">' + iki(g) + '</a>'
            + (alt.length ? '<p class="pb2-menu-alt">' + alt.map(function (x) { return '<a href="' + x.yol + '">' + iki(x) + '</a>'; }).join(" · ") + '</p>' : '') + '</div>';
          if (sr) sr.insertAdjacentHTML("afterend", ht); else if (g.ust === "/app" && gr) gr.insertAdjacentHTML("afterend", ht); else if (ara && ara.parentNode === p) ara.insertAdjacentHTML("beforebegin", ht); else p.insertAdjacentHTML("beforeend", ht);
        });
      }
      if (ara) p.appendChild(ara);  // S15-2: bağlantılardan sonra, hesap/Yeni iş satırından önce
      // FARK 3 · alt: solda yuvarlak hesap (Claude "R" = hesap → Giriş) · sağda dar koyu hap "+ Yeni iş" (Claude "+ New session")
      // [TÜRETİLDİ] "Yeni iş": kullanıcı 28 Eyl 07:03 "yeni iş ve ya proje üretilecekmiş gibi" · /app B akışı (hiçbir şeyi olmayan üye)
      if (g) {
        var alt = d.createElement("div"); alt.className = "pb2-alt";
        alt.innerHTML = '<a class="pb2-hesap" href="/app">' + svg(KISI, "") + '</a><a class="pb2-yeni" href="/app#b">' + svg('<path d="M12 5v14M5 12h14"/>', "") + '<span class="pb2-t" data-tr="Yeni iş" data-en="New job">Yeni iş</span></a>';
        alt.firstChild.setAttribute("aria-label", gAd);
        p.appendChild(alt);
      }
      // FARK 5 · açılış: çekmece soldan, sayfa yuvarlak kart olarak sağa itilir, karartma yok (referans 28-0647-k1).
      // Düz zeminde çekmece gövdeye taşınır (dönüşen sayfanın içinde fixed kırılır), kapanınca yerine döner; kareli zemin eski tip.
      var kart = null, yer = null, acikti = false, kT = 0;
      d.addEventListener("pointerdown", function (e) {
        if (!CANLI_KART || !p.classList.contains("acik") || p.contains(e.target) || (e.target.closest && e.target.closest("[data-menu]"))) return;
        var kk = p.querySelector("[data-menu-kapat]"); if (kk) kk.click(); else b.click();
      });
      // kart başlığın 10 px altında: konum açılmadan ÖNCE (basma anında) yazılır, ilk karede yer değişmez
      function kartUst() { k.style.setProperty("--pb2-kart-ust", Math.max(0, Math.round(h.getBoundingClientRect().bottom + 10)) + "px"); }
      ["pointerdown", "keydown", "focus"].forEach(function (t) { b.addEventListener(t, kartUst); });
      d.addEventListener("click", function (e) { if (e.target === b || (e.target.closest && e.target.closest("header [data-menu]") === b)) kartUst(); }, true);
      function durum() {
        var acik = p.classList.contains("acik"), duz = k.getAttribute("data-zemin") !== "kareli";
        k.classList.toggle("pb2-cekmece-acik", acik);
        // TUR 5 (şef 6 Eki · referans CANLI recla.app menüsü: başlığın altında tek kart, anlık, itme 0, perde 0): menü yerinde kalır, sayfa itilmez
        // TUR 5b: üste gelen çekmece · itme yok · kapanış kayarak (.kapaniyor, açılışla aynı süre) · dışarı dokunmak kapatır
        if (CANLI_KART) {
          // sınıf yalnız gerçekten değişince yazılır: aynı değeri yazmak gözlemciyi yeniden tetikler (sonsuz döngü)
          // TUR 6 (şef #103): açılınca odak panele girer (ilk durak Kapat ×); kapanınca açan düğmeye dönüş sitenin kendi işleyicisinde
          if (acik) { if (!acikti && !k.classList.contains("pb2-menu-gomulu")) setTimeout(function () { var f = p.querySelector(".menu-kapat"); if (f && p.classList.contains("acik") && !p.contains(d.activeElement)) f.focus({preventScroll: true}); }, 0);
            acikti = true; if (p.classList.contains("kapaniyor")) p.classList.remove("kapaniyor"); clearTimeout(kT); }
          else if (acikti) { acikti = false; if (!p.classList.contains("kapaniyor")) p.classList.add("kapaniyor"); clearTimeout(kT); kT = setTimeout(function () { if (p.classList.contains("kapaniyor")) p.classList.remove("kapaniyor"); }, 270); }
          return;
        }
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
      // C2 · F2 (2 Eki · şef fark listesi; kullanıcı 28 Eyl 17:11 "mevcutu begendim bu mevcutu landing page de kullanalim direkt en ustte",
      //   "mevcut" = prototip/recla-beyni @eeab1bc /beyin sahnesi, döküm 8e5e63e1:436): en üstte sayfanın kendi Recla Beyni sahnesi (/beyin/beyin.js,
      //   gerçek kayıt) görünür; ikinci bir bant (bb-ana: "akış durdu · veri alınamadı · ▶ tekrar") kurulmaz. ONARIM 1 · S5'in robotlar · sistemler ·
      //   araçlar bağlantıları sahnenin üst satırına taşınır (07:17 "robotlar sistemler toolar calisiyor"), çalışan adlar sahnenin altında.
      var bol = sahne.closest(".beyin-bolum"), bu = bol.querySelector(".beyin-ust");
      // arka plan robotları (B · beyin_katman: "direkt sitenin arka planina ucarak otursunlar") sayfada bir .bb[data-bb] bandı ister; ana sayfada
      //   bant görünmez (yerinde sahne), yalnız veri ve robot kaynağı olarak DOM'da kalır (hidden: kırık hâli görünmez, okuyucuya kapalı)
      if (!d.querySelector(".bb-ana")) {
        var gb = d.createElement("section"); gb.className = "bb bb-ana"; gb.setAttribute("data-bb", "robots"); gb.hidden = true; gb.setAttribute("aria-hidden", "true");
        gb.innerHTML = '<canvas class="bb-tuval"></canvas><div class="bb-alt"><span class="bb-durum"><i></i><span></span></span><button type="button" disabled tabindex="-1"></button></div>';
        bol.parentNode.insertBefore(gb, bol.nextSibling);
      }
      if (bu && !bu.querySelector(".bb-uclu")) {
        var s = bol;
        // KA22 (8452d3e2 çapa eşlemesi kaynakta): /robots#sistemler → /robots/sistemler · #araclar → /robots/araclar
        bu.insertAdjacentHTML("beforeend", '<' + 'nav class="bb-uclu" aria-label="probotlar · sistemler · araçlar"><a href="/robots/hareket"><span class="pb2-t" data-tr="probotlar" data-en="probots">probotlar</span></a><a href="/robots/sistemler"><span class="pb2-t" data-tr="sistemler" data-en="systems">sistemler</span></a><a href="/robots/araclar"><span class="pb2-t" data-tr="araçlar" data-en="tools">araçlar</span></a></' + 'nav>');
        // ONARIM 2 · S5: ilk iki ekranda çalışan sistem ve araçlar GERÇEK ADIYLA (yalnız sayı değil); adlar /robots'tan basım anında okunur
        //   (kur_pb_v2_site.adlar: durumu "açık/kullanıldı" olan ilk 3 sistem · farklı sağlayıcıdan ilk 3 araç), her ad /robots'ta kendi satırına gider
        if (ADLAR && ADLAR.sistem && ADLAR.sistem.length) {
          var an = d.createElement("nav"); an.className = "pb2-adlar"; an.setAttribute("aria-label", "Çalışan sistemler ve araçlar");
          function grup(ad, en, l, hep, hepEn, onek) {
            return '<p><span class="pb2-adlar-bas pb2-t" data-tr="' + ad + '" data-en="' + en + '">' + ad + '</span>' + l.map(function (x) {
              return '<a href="/robots#' + onek + slug(x[0]) + '"><i aria-hidden="true"></i><span class="pb2-t" data-tr="' + esc(x[0]) + '" data-en="' + esc(x[1]) + '">' + esc(x[0]) + '</span></a>'; }).join("")
              + '<a class="hep" href="/robots#' + (onek === "s-" ? "sistemler" : "araclar") + '"><span class="pb2-t" data-tr="' + hep + '" data-en="' + hepEn + '">' + hep + '</span></a></p>';
          }
          an.innerHTML = grup("Çalışan sistemler", "Running systems", ADLAR.sistem, "hepsi →", "all →", "s-") + grup("Kullanılan araçlar", "Tools in use", ADLAR.arac, "hepsi →", "all →", "a-");
          s.parentNode.insertBefore(an, s.nextSibling);
        }
      }
      var ac = d.querySelector(".alt-cubuk .pill.vurgu");
      if (ac && !ac.querySelector(".tus")) ac.insertAdjacentHTML("beforeend", '<span class="tus" aria-hidden="true"></span>');
      return !!ac;
    }
    // ONARIM 1 · S5: "Paralel robotlar" satırları robotun hareket kaydına bağlı (satırın tamamı dokunulur, metin aynı)
    // ONARIM 2 · S5: satır sayıları bandla aynı kaynaktan (/robots/hareket.json) ilk açılışta yenilenir; sayfanın kendi betiği bunu yalnız
    //   bölüm ekrana girince yapıyordu, ilk ekranlarda basım anının (24 Eyl) sayısı kalıyordu → aynı sayfada iki farklı "7 gün" sayısı 0
    function robotSatirlari() {
      if (!ana) return;
      try { if (window.RC_CANLI_YENILE) window.RC_CANLI_YENILE(); } catch (e) {}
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
          // ONARIM 2 · S3 "düzenli": alt kenar çizgisi dolgunun altına iner (metinden kopar) → aynı renk ve kalınlıkta metin alt çizgisi
          if (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== "none") {
            a.style.textDecorationLine = "underline"; a.style.textDecorationColor = cs.borderBottomColor; a.style.textDecorationThickness = cs.borderBottomWidth;
            a.style.textUnderlineOffset = "3px"; a.style.borderBottomWidth = "0px";
          }
          var rs = a.getClientRects(), h1 = rs.length ? rs[0].height : h;
          if (h1 < 44) { var ek = Math.ceil((44 - h1) / 2) + (parseFloat(cs.paddingTop) || 0); a.style.paddingTop = a.style.paddingBottom = ek + "px"; }
          if (rs.length !== 1) return;
          if (w < 44) { var e2 = Math.ceil((44 - w) / 2); a.style.paddingLeft = a.style.paddingRight = (parseFloat(cs.paddingLeft) || 0) + e2 + "px"; a.style.marginLeft = a.style.marginRight = (parseFloat(cs.marginLeft) || 0) - e2 + "px"; }
          return;
        }
        var ust = a.parentElement ? getComputedStyle(a.parentElement).display : "";
        if (h < 44) {
          if (/flex|grid/.test(ust)) { a.style.minHeight = "44px"; if (!/flex|grid/.test(cs.display)) a.style.display = "flex"; a.style.alignItems = "center"; }
          else { var e3 = Math.ceil((44 - h) / 2); a.style.paddingTop = a.style.paddingBottom = (parseFloat(cs.paddingTop) || 0) + e3 + "px";
            // ONARIM 2 · S3 "düzenli": eşit eksi kenar boşluğu → dokunma alanı 44, dizilim aynı (kırıntı yolu /cevap/* ve /cevaplar'da kaymıyordu)
            a.style.marginTop = (parseFloat(cs.marginTop) || 0) - e3 + "px"; a.style.marginBottom = (parseFloat(cs.marginBottom) || 0) - e3 + "px"; }
        }
        // ONARIM 2 · S15/S3: dar bağlantı 44 px genişler ama eşit eksi kenar boşluğuyla (dizilim R1/canlıdaki gibi; "site" · "Vaka" aralıkları açılmaz)
        // S15-1 (1 Eki): kenar boşluğu ve genişlik Chromium düzen biriminin (1/64 px) katı, birbirini tam götürür: eski Math.ceil satırı 1,78 px kısaltıyor,
        //   ortalı alt kısım satırları R1'e göre ±1 px kayıyordu (tek_alt_olc); genişlik yine ≥ 44 px
        if (w < 44) { var e4 = Math.ceil((44 - w) * 32) / 64; a.style.minWidth = (w + 2 * e4) + "px"; a.style.marginLeft = (parseFloat(cs.marginLeft) || 0) - e4 + "px"; a.style.marginRight = (parseFloat(cs.marginRight) || 0) - e4 + "px"; }
      });
    }
    var ADLAR = __ADLAR__;
    // B8 · E9 (birleştirici 2 Eki): parca/*.json 'ust_menu' girdileri; üretici (kur_pb_v2_site.menu_ek) basımda gömer
    var MENU_EK = __MENU_EK__;
    function slug(t) { return String(t).toLocaleLowerCase("tr").replace(/[çğıöşü]/g, function (c) { return {"ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u"}[c]; }).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
    // ONARIM 2 · S5/S6: /robots'ta her sistem ve araç satırı kendi adresini taşır (ana sayfadaki adlar doğrudan satıra gider; kapalı döküm açılır)
    function satirAdresi() {
      if (y !== "/robots") return;
      [["sistemler", "s-"], ["araclar", "a-"]].forEach(function (g) {
        var b = d.getElementById(g[0]); if (!b) return;
        b.querySelectorAll(".sistem").forEach(function (x) { var a = x.querySelector(".ad"); if (a && !x.id) x.id = g[1] + slug(a.textContent.trim()); });
      });
      function git() { var h = decodeURIComponent(location.hash.slice(1)), x = h && d.getElementById(h); if (!x || !/^[sa]-/.test(h)) return;
        var t = x.closest("details"); if (t) t.open = true; x.classList.add("pb2-hedef"); x.scrollIntoView({block: "center"}); }
      git(); addEventListener("hashchange", git); addEventListener("load", function () { setTimeout(git, 60); });
    }
    // ONARIM 2 · S6: prototipten canlıya (https://recla.app) giden bağlantı 0: aynı yol bu adreste açılır (canlı alan adında dokunulmaz)
    function yerelBag() {
      if (/^(www\.)?recla\.app$/.test(location.hostname)) return;
      d.querySelectorAll('a[href*="//recla.app"],a[href*="//www.recla.app"]').forEach(function (a) {
        try { var u = new URL(a.getAttribute("href")); if (!/^(www\.)?recla\.app$/.test(u.hostname) || !/^https?:$/.test(u.protocol)) return;
          a.setAttribute("data-pb2-canli", u.href); a.setAttribute("href", (u.pathname || "/") + u.search + u.hash); } catch (e) {}
      });
    }
    // ONARIM 2 · S12 tip tek: /timeturk'ün ayrı düğme sınıfı (a.cta) sitenin hap düğmesine döner (kaynakta "cta" kalır: test/timeturk-portal tek CTA sayar)
    function tipBirle() { d.querySelectorAll("a.cta").forEach(function (a) { a.classList.remove("cta"); a.classList.add("pill", "pb2-cta"); }); }
    var b1 = 0, b2 = 0, o = new MutationObserver(function () { if (!b1) b1 = bas(); if (!b2) b2 = anaSayfa(); if (b1 && b2) o.disconnect(); });
    o.observe(k, {childList: true, subtree: true});
    // ONARIM 1 · S12 (tip tek): alt bilgisi olmayan sayfaya aynı sade alt satır (sayfanın en altında; ilk ekranda kayma 0)
    var ALT_EK = __ALT_EK__;  // B34 · parca alt_bilgi: her sayfanın alt bilgisinde küçük bağ
    function altEk(k) {
      if (!k) return;
      ALT_EK.forEach(function (a) {
        if (k.querySelector('a[href="' + a.yol + '"]')) return;
        var e = d.createElement("a"); e.href = a.yol; e.className = "pb2-alt-ek";
        e.innerHTML = '<span class="pb2-t" data-tr="' + a.tr + '" data-en="' + a.en + '">' + a.tr + '</span>';
        k.appendChild(e);
      });
    }
    function altBilgi() {
      if (y === "/yatirimci" || !d.body) return;  // ONARIM 2 · S15: /yatirimci'ye yalnız menü
      var v = d.querySelector("footer,.alt-bilgi,.dip,.pb2-dip");
      if (v) { altEk(v.querySelector(".pb2-dip-ic,nav,.dip-ic") || v); return; }
      var f = d.createElement("footer"); f.className = "pb2-dip";
      f.innerHTML = '<div class="pb2-dip-ic"><a href="/"><span class="pb2-t" data-tr="Ana sayfa" data-en="Home">Ana sayfa</span></a><a href="/robots"><span class="pb2-t" data-tr="Kadro" data-en="Team">Kadro</span></a><a href="/vaka"><span class="pb2-t" data-tr="Vakalar" data-en="Cases">Vakalar</span></a><a href="/hakkimizda"><span class="pb2-t" data-tr="Hakkımızda" data-en="About">Hakkımızda</span></a><a href="/iletisim"><span class="pb2-t" data-tr="İletişim" data-en="Contact">İletişim</span></a><a href="/gizlilik"><span class="pb2-t" data-tr="Gizlilik" data-en="Privacy">Gizlilik</span></a><a href="/kvkk">KVKK</a><a href="/kosullar"><span class="pb2-t" data-tr="Koşullar" data-en="Terms">Koşullar</span></a></div><p class="pb2-dip-imza">Recla · <span class="pb2-t" data-tr="satış probotu" data-en="sales probot">satış probotu</span></p>';
      d.body.appendChild(f);
      altEk(f.querySelector(".pb2-dip-ic"));
    }
    // Erişim: üst çubukta Tab sırası ekrandaki sırayla aynı · yatay kayan bölge klavyeyle erişilir · odak sabit alt çubuğun altında kalmaz
    function erisim() {
      d.querySelectorAll("header.ust-menu").forEach(function (h) {
        var u = h.querySelector(":scope > .ucu"), m = h.querySelector(":scope > .marka-bag, :scope > .rc-legal__brand");
        if (u && m && (m.compareDocumentPosition(u) & 4) && u.getBoundingClientRect().left < m.getBoundingClientRect().left) h.insertBefore(u, h.firstChild);
      });
      d.querySelectorAll("main *, .sayfa *, section *").forEach(function (e) {
        if (e.hasAttribute("data-kaydir") || !e.clientWidth) return;
        var cs = getComputedStyle(e); if (!/auto|scroll/.test(cs.overflowX) || e.scrollWidth <= e.clientWidth + 2) return;
        if (!e.hasAttribute("tabindex")) e.setAttribute("tabindex", "0");
        if (!e.hasAttribute("role")) e.setAttribute("role", "region");
        if (!e.hasAttribute("aria-label") && !e.hasAttribute("aria-labelledby")) {
          var t = e.querySelector("caption"), b = e.previousElementSibling;
          while (b && !/^H[2-4]$/.test(b.tagName)) b = b.previousElementSibling;
          e.setAttribute("aria-label", ((t || b) ? (t || b).textContent.trim().slice(0, 60) + " · " : "") + "yatay kaydırılır");
        }
        e.setAttribute("data-kaydir", "");
      });
    }
    d.addEventListener("focusin", function (ev) {
      var e = ev.target; if (!e || !e.getBoundingClientRect) return;
      var r = e.getBoundingClientRect(), alt = innerHeight;
      d.querySelectorAll(".alt-cubuk,[data-alt-cubuk]").forEach(function (c) {
        if (c.contains(e)) return; var cs = getComputedStyle(c); if (cs.position !== "fixed" || cs.visibility === "hidden" || cs.display === "none") return;
        var q = c.getBoundingClientRect(); if (q.height && q.top < alt) alt = q.top;
      });
      if (r.bottom > alt - 8) window.scrollBy(0, r.bottom - alt + 16);
    });
    // TUR 5 (canlıya göre gerileme, anatomik 6 Eki): Kaynak İzi işareti (code.k) önceki cümlenin son kelimesine bağlanır; satıra tek başına düşmez
    //   (kelime + işaret birlikte kırılır). Yalnız önceki düğüm yazıysa; yazı değişmez, yalnız kırılma yeri.
    function kaynakBagla() {
      // önceki boşluk bölünmez boşluk olur (U+00A0): ondan sonra satır kırılamaz, işaret son kelimeyle aynı satırda kalır (UAX #14 GL)
      d.querySelectorAll("code.k").forEach(function (e) {
        var n = e.previousSibling; if (!n || n.nodeType !== 3) return;
        var v = n.nodeValue, m = /[ \t\n\r]+$/.exec(v); if (!m) return;
        n.nodeValue = v.slice(0, m.index) + "\u00a0";
      });
    }
    // yalnız satırdan geniş işaret (k-uzun) kendi kutusunda bölünür: dar ekranda yatay taşma 0, öbür işaretler satır içi kalır
    function kUzun() {
      d.querySelectorAll("code.k.k-uzun").forEach(function (e) { e.classList.remove("k-uzun"); });
      d.querySelectorAll("code.k").forEach(function (e) {
        var p = e.parentElement; while (p && getComputedStyle(p).display.indexOf("inline") === 0) p = p.parentElement;
        var g = e.getBoundingClientRect().width; if (p && g > 0 && g > p.clientWidth + 0.5) e.classList.add("k-uzun");
      });
    }
    var kuT = 0; addEventListener("resize", function () { cancelAnimationFrame(kuT); kuT = requestAnimationFrame(kUzun); });
    d.addEventListener("DOMContentLoaded", function () { if (!b1) bas(); if (!b2) anaSayfa(); robotSatirlari(); kaynakBagla(); kUzun(); altBilgi(); o.disconnect(); yerelBag(); tipBirle(); satirAdresi(); dilUygula(); hedefler(); erisim(); });
    addEventListener("load", function () { kUzun(); yerelBag(); hedefler(); erisim(); setTimeout(function () { yerelBag(); hedefler(); erisim(); }, 800); });
    // DUR-DÜZELT: /app ailesinde sağdaki ≡ bu menünün KENDİSİNİ açar: sayfa ?menu=1 ile çerçevede yalnız açık menüyü gösterir
    //   (assets/app-cekmece.js [data-site-menu]); bağlar üst pencerede açılır, Kapat ve Esc çerçeveyi kapatır. Kopya işaretleme 0.
    try {
      if (window.top !== window.self && new URLSearchParams(location.search).get("menu") === "1") {
        k.classList.add("pb2-menu-gomulu");
        var tb = d.createElement("base"); tb.target = "_top"; d.head.insertBefore(tb, d.head.firstChild);
        var kapat = function () { parent.postMessage({appCekmece: "kapat"}, location.origin); };
        d.addEventListener("keydown", function (e) { if (e.key === "Escape") kapat(); });
        addEventListener("message", function (e) { if (e.origin === location.origin && e.data && e.data.appCekmece === "odak") { var f = d.querySelector("#menu-panel .menu-kapat"); if (f) f.focus({preventScroll: true}); } });
        d.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-menu-kapat]")) { e.preventDefault(); e.stopPropagation(); kapat(); } }, true);
        var acGom = function () { var pn = d.getElementById("menu-panel"), mb = d.querySelector("header [data-menu]"); if (pn && mb && !pn.classList.contains("acik")) mb.click(); };
        if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { setTimeout(acGom, 0); }); else acGom();
        // TUR 5: üst pencere kartı içerik hazır olunca gösterir; yükseklik içerikten (boş panel 0)
        var boy = function () { var pn = d.getElementById("menu-panel"); if (pn && pn.classList.contains("acik")) parent.postMessage({appCekmece: "hazir", h: Math.ceil(pn.scrollHeight)}, location.origin); };
        addEventListener("load", function () { setTimeout(boy, 50); }); addEventListener("resize", boy); setTimeout(boy, 300);
        var izle = setInterval(function () { var pn = d.getElementById("menu-panel"); if (!pn) return; clearInterval(izle);
          new MutationObserver(function () { if (!pn.classList.contains("acik")) setTimeout(acGom, 0); }).observe(pn, {attributes: true, attributeFilter: ["class"]}); }, 50);
      }
    } catch (e) {}
    window.__pb2Hedef = hedefler;
  } catch (e) { if (window.console) console.error("pb2-site", e); }
})();
