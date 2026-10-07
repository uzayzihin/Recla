/* Magician K5 · anthropic.com ana sayfa davranışı (ayrıntı: tools/kur/kur_magician.py başı).
   Menü: referans ölçüsü (WebKit 7 Eki, wk/menu/ref-390.json) — panel clip-path ile yukarıdan aşağı 400 ms ease-in-out açılır, aynı sürede yukarı kapanır; açıkken gövde kilidi; Esc kapatır.
   Vitrin: referansın beluga-cta betiği — metin belirmesi (başlık 0,8 sn sine.inOut · alt yazı +0,3 · düğme +0,6),
   kaydırmaya bağlı genişleme (ScrollTrigger scrub 0,8; başlangıç = bölüm ortası − 0,7 görünüm, en az 200; uzunluk 0,3 görünüm;
   power2.out; zemin maxWidth→%100, borderRadius→0; iç kap margin 2rem (≤479) / 4rem). GSAP yoksa son hâl, hareket azaltmada hareket 0. */
(function () {
  var d = document, k = d.documentElement;

  /* ── h1 kelime belirmesi · referans ölçüsü: her kelime inline-block, 100–500 ms rastgele gecikme, 800 ms opaklık + 24 px yükselme
     cubic-bezier(.16,1,.3,1), görünüme %20 girince; ekran okuyucu için gizli tam metin, görünen kelimeler aria-hidden ── */
  var bas = d.querySelector("h1[data-m-kelime]");
  if (bas && !bas.classList.contains("m-kelime-hazir")) {
    var sar = function (n) {
      if (n.nodeType === 3) {
        var f = d.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (x) {
          if (!x) return;
          var sp = d.createElement("span");
          if (/^\s+$/.test(x)) sp.className = "m-bosluk";
          else { sp.className = "m-kelime"; sp.style.transitionDelay = Math.round(100 + Math.random() * 400) + "ms"; }
          sp.textContent = x; f.appendChild(sp);
        });
        return f;
      }
      if (n.nodeType === 1) { var c = n.cloneNode(false); [].forEach.call(n.childNodes, function (ch) { c.appendChild(sar(ch)); }); return c; }
      return n.cloneNode(true);
    };
    var okunur = d.createElement("span"); okunur.className = "m-gizli"; okunur.innerHTML = bas.innerHTML;
    var gorunen = d.createElement("span"); gorunen.setAttribute("aria-hidden", "true");
    [].forEach.call(bas.childNodes, function (ch) { gorunen.appendChild(sar(ch)); });
    bas.innerHTML = ""; bas.appendChild(okunur); bas.appendChild(gorunen);
    bas.classList.add("m-kelime-hazir");
    if ("IntersectionObserver" in window) {
      var gozcu = new IntersectionObserver(function (girdiler) {
        girdiler.forEach(function (g) { if (g.isIntersecting) { requestAnimationFrame(function () { bas.classList.add("m-kelime-goster"); }); gozcu.disconnect(); } });
      }, { threshold: 0.2 });
      gozcu.observe(bas);
    } else bas.classList.add("m-kelime-goster");
  }
  k.classList.remove("m-js-anim");

  /* ── menü ── */
  var ac = d.querySelector("[data-m-ac]"), menu = d.querySelector("[data-m-menu]"), kapanis = null;
  if (ac && menu) {
    var kapat = function (odakGeri) {
      ac.setAttribute("aria-expanded", "false"); ac.classList.remove("m-menu-acik"); k.classList.remove("m-kilit");
      clearTimeout(kapanis);
      menu.classList.remove("m-menu-ac"); menu.classList.add("m-menu-kapa");   // referans: clip-path yukarı doğru kapanır, 400 ms ease-in-out
      kapanis = setTimeout(function () { menu.hidden = true; menu.classList.remove("m-menu-kapa"); }, 400);
      if (odakGeri) ac.focus();
    };
    var aç = function () {
      clearTimeout(kapanis); menu.classList.remove("m-menu-kapa"); menu.hidden = false; menu.classList.add("m-menu-ac");   // referans: clip-path aşağı doğru açılır, 400 ms ease-in-out
      ac.setAttribute("aria-expanded", "true"); ac.classList.add("m-menu-acik"); k.classList.add("m-kilit");
    };
    var degistir = function () { ac.getAttribute("aria-expanded") === "true" ? kapat(true) : aç(); };
    ac.addEventListener("click", degistir);
    ac.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); degistir(); } });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && ac.getAttribute("aria-expanded") === "true") kapat(true); });
    menu.addEventListener("click", function (e) {
      var b = e.target.closest(".m-acilir-bas");
      if (b) { var acik = b.getAttribute("aria-expanded") === "true"; b.setAttribute("aria-expanded", acik ? "false" : "true"); b.nextElementSibling.hidden = acik; return; }
      if (e.target.closest("a")) kapat(false);
    });
    var mq = window.matchMedia("(min-width: 992px)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function (e) { if (e.matches) { kapat(false); menu.hidden = true; } });
  }

  /* ── /robots arama (anthropic /news "Search" kutusu): satır başlığı + meta içinde Türkçe katlanmış arama ── */
  var ara = d.querySelector("[data-m-ara]");
  if (ara) {
    var katla = function (m) { return (m || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); };
    var ogeler = [].slice.call(d.querySelectorAll("[data-m-ara-oge]"));
    ara.addEventListener("input", function () {
      var q = katla(ara.value.trim());
      ogeler.forEach(function (li) { li.hidden = !!q && katla(li.textContent).indexOf(q) < 0; });
      var devam = d.querySelector(".m-n-devam"); if (q && devam) devam.open = true;
    });
  }

  /* ── vitrin ── */
  var bolum = d.querySelector("[data-m-vitrin]");
  if (!bolum) return;
  var parcalar = ["title", "subtitle", "button"].map(function (n) { return bolum.querySelector('[data-scroll="' + n + '"]'); }).filter(Boolean);
  var azalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsapVar = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  function goster() { bolum.classList.add("m-metin-acik"); parcalar.forEach(function (el) { el.style.opacity = "1"; }); }
  if (azalt || !gsapVar) {
    // referans: hareket azaltma ya da GSAP yoksa metin baştan görünür
    goster();
    return;
  }
  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  var bitti = false;
  function giris() {
    if (bitti) return; bitti = true;
    gsap.set(parcalar, { opacity: 0 }); bolum.classList.add("m-metin-acik");
    var tl = gsap.timeline();
    tl.fromTo(parcalar[0], { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, 0);
    if (parcalar[1]) tl.fromTo(parcalar[1], { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, 0.3);
    if (parcalar[2]) tl.fromTo(parcalar[2], { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "sine.inOut" }, 0.6);
  }
  // referans: video yoksa setTimeout(playEntrance, 1000) — burada video yerine Recla Beyni sahnesi var
  window.addEventListener("load", function () {
    setTimeout(giris, 1000);
    var bg = bolum.querySelector('[data-scroll="bg"]'), kap = bolum.querySelector('[data-scroll="container"]');
    if (!bg || !kap) return;
    function dinlenme() {
      var satir = bg.style.cssText; bg.style.cssText = ""; var cs = getComputedStyle(bg);
      var r = { maxWidth: cs.maxWidth, marginTop: cs.marginTop, marginBottom: cs.marginBottom, borderRadius: cs.borderRadius };
      bg.style.cssText = satir; return r;
    }
    var EN_AZ = 200;
    function basla() { var r = bolum.getBoundingClientRect(); var orta = r.top + window.pageYOffset + r.height / 2; return Math.max(orta - window.innerHeight * 0.7, EN_AZ); }
    var tetik = null;
    function kur() {
      if (tetik) tetik.kill();
      var dur = dinlenme(); var pay = window.matchMedia("(max-width: 479px)").matches ? "2rem" : "4rem";
      gsap.set(bg, dur); gsap.set(kap, { marginTop: 0, marginBottom: 0 });
      var tl = gsap.timeline({ scrollTrigger: { trigger: bolum, start: basla, end: function () { return basla() + window.innerHeight * 0.3; }, scrub: 0.8, invalidateOnRefresh: true } })
        .fromTo(bg, dur, { maxWidth: "100%", marginTop: 0, marginBottom: 0, borderRadius: "0px", ease: "power2.out" }, 0)
        .fromTo(kap, { marginTop: 0, marginBottom: 0 }, { marginTop: pay, marginBottom: pay, ease: "power2.out" }, 0.05);
      tetik = tl.scrollTrigger;
    }
    setTimeout(function () {
      kur(); ScrollTrigger.refresh();
      var bekle = false, sonG = window.innerWidth;
      window.addEventListener("resize", function () {
        if (bekle) return; bekle = true;
        requestAnimationFrame(function () { bekle = false; if (window.innerWidth === sonG) return; sonG = window.innerWidth; kur(); ScrollTrigger.refresh(); });
      });
    }, 1400);
  });
})();
