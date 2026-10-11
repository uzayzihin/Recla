/* Magician K5 · anthropic.com ana sayfa davranışı (ayrıntı: tools/kur/kur_magician.py başı).
   Menü: referans ölçüsü (WebKit 7 Eki, wk/menu/ref-390.json) — panel clip-path ile yukarıdan aşağı 400 ms ease-in-out açılır, aynı sürede yukarı kapanır; açıkken gövde kilidi; Esc kapatır.
   Vitrin: referansın beluga-cta betiği — metin belirmesi (başlık 0,8 sn sine.inOut · alt yazı +0,3 · düğme +0,6),
   kaydırmaya bağlı genişleme (ScrollTrigger scrub 0,8; başlangıç = bölüm ortası − 0,7 görünüm, en az 200; uzunluk 0,3 görünüm;
   power2.out; zemin maxWidth→%100, borderRadius→0; iç kap margin 2rem (≤479) / 4rem). GSAP yoksa son hâl, hareket azaltmada hareket 0. */
(function () {
  var d = document, k = d.documentElement;

  /* h1 kelime belirmesi: assets/magician-kelime.js (sayfaya satır içi basılır) */
  /* ── menü ── */
  var ac = d.querySelector("[data-m-ac]"), menu = d.querySelector("[data-m-menu]"), kapanis = null;
  if (ac && menu) {
    var anlik = menu.hasAttribute("data-m-anlik");   // /news ve yazı sayfası: menü tek karede açılır/kapanır (referans, perde yok)
    var kapat = function (odakGeri) {
      ac.setAttribute("aria-expanded", "false"); ac.classList.remove("m-menu-acik"); k.classList.remove("m-kilit");
      clearTimeout(kapanis);
      if (anlik) { menu.hidden = true; if (odakGeri) ac.focus(); return; }
      menu.classList.remove("m-menu-ac"); menu.classList.add("m-menu-kapa");   // referans: clip-path yukarı doğru kapanır, 400 ms ease-in-out
      kapanis = setTimeout(function () { menu.hidden = true; menu.classList.remove("m-menu-kapa"); }, 400);
      if (odakGeri) ac.focus();
    };
    var aç = function () {
      clearTimeout(kapanis); menu.classList.remove("m-menu-kapa"); menu.hidden = false; if (!anlik) menu.classList.add("m-menu-ac");   // referans: clip-path aşağı doğru açılır, 400 ms ease-in-out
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
    if (/[?&]menu=1/.test(location.search)) { aç(); }   // /app sağ üstteki ≡ → site menüsü açık gelir (iki menü anlaşması)
    var mq = window.matchMedia("(min-width: 992px)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function (e) { if (e.matches) { kapat(false); menu.hidden = true; } });
  }

  /* ── /robots arama (anthropic /news "Search"): öne çıkan kartlar + liste satırları süzülür, eşleşmeyen gizli; 0 sonuçta boş durum
     ("… için sonuç yok.", canlı /app'in kalıbı). "Daha fazla" açılmaz; 10'dan sonraki satırlar yalnız aramada ya da Daha fazla açıkken görünür ── */
  var ara = d.querySelector("[data-m-ara]");
  if (ara) {
    var katla = function (m) { return (m || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i"); };
    var ogeler = [].slice.call(d.querySelectorAll("[data-m-ara-oge]"));
    var liste = d.querySelector("[data-m-liste]"), bos = d.querySelector("[data-m-ara-bos]"), bosQ = d.querySelector("[data-m-ara-q]");
    ara.addEventListener("input", function () {
      var q = katla(ara.value.trim()), sayi = 0;
      ogeler.forEach(function (o) { var esit = !q || katla(o.textContent).indexOf(q) >= 0; o.hidden = !esit; if (esit) sayi++; });
      if (liste) liste.classList.toggle("m-n-arama", !!q);
      if (bos) { bos.hidden = !(q && sayi === 0); if (bosQ) bosQ.textContent = ara.value.trim(); }
    });
    var devam = d.querySelector(".m-n-devam");
    if (devam && liste) devam.addEventListener("toggle", function () { liste.classList.toggle("m-n-tum", devam.open); });
  }

  /* sohbet düğmesi (kullanıcı 28 Eyl "cobrate sayfasi gibi sonradan ciksin hemen belirmesin" · şef 8 Eki): cobratate.com ölçümü (WebKit 375,
   3 tekrar) — düğme load'dan 4.720 / 4.777 / 5.022 ms sonra, kaydırmadan bağımsız, animasyonsuz bir anda belirir → load + 4.800 ms.
   Menü açıkken CSS ile gizli (html.m-kilit). */
  (function () { var sb = d.getElementById("sohbet-dugmesi"); if (!sb) return;
    /* FAZ 2 (şef 6a2e1638, 11 Eki): düğme KALIR (Anayasa S13/S15) ama gövde metnine binmez: 4,8 sn sonra ve yalnız alt bilgi
       düğmenin altına geldiğinde görünür (alt bilgi üstü < pencere altı − düğme alanı). Ölçü: 75 sayfa 375/390 gövde metnine binme 0. */
    var zaman = false, alt = d.querySelector("footer.r-alt"), bekle = false;
    var bak = function () { bekle = false; var ok = zaman && (!alt || alt.getBoundingClientRect().top <= window.innerHeight - (sb.offsetHeight + 28)); sb.classList.toggle("m-sohbet-hazir", ok); };
    var iste = function () { if (!bekle) { bekle = true; requestAnimationFrame(bak); } };
    window.addEventListener("scroll", iste, { passive: true }); window.addEventListener("resize", iste);
    var goster = function () { setTimeout(function () { zaman = true; bak(); }, 4800); };
    if (d.readyState === "complete") goster(); else window.addEventListener("load", goster); })();


  /* kod ve kodumsu yazı SF Mono (kullanıcı 8 Eki 05:0x · şef): TEK DESEN = sayfadaki window.RC_KOD_KAYNAK (kur_magician.KOD_KAYNAK;
     sunucu aynı dizgiyle sarar). Lookbehind yok (eski iOS Safari); "/yol" öncesi grup 1, parça grup 2. Dil değişince (<html lang>)
     i18n betiği textContent yazdığı için <main> yeniden sarılır. Sınama: tools/kur/kod_sina.py */
  (function () {
    if (!window.RC_KOD_KAYNAK) return;
    var KOD = new RegExp(window.RC_KOD_KAYNAK, "g"), ATLA = /^(SCRIPT|STYLE|CODE|PRE|TEXTAREA|TITLE|SVG)$/;
    function kodParcala(m) { var out = [], i = 0, x; KOD.lastIndex = 0; while ((x = KOD.exec(m))) { if (!x[0]) { KOD.lastIndex++; continue; } var k = x[0], bas = x.index; if (x[2] != null) { k = x[2]; bas += x[1].length; } if (bas > i) out.push([0, m.slice(i, bas)]); out.push([1, k]); i = KOD.lastIndex; } if (i < m.length) out.push([0, m.slice(i)]); return out; }
    function sar() { [d.querySelector("main"), d.querySelector("footer.r-alt")].forEach(function (m) { if (m) sarB(m); }); }   // alt bilgi de (son tur bulgu 13)
    function sarB(m) { var w = d.createTreeWalker(m, NodeFilter.SHOW_TEXT), l = [];
      for (var t; (t = w.nextNode());) { var a = t.parentElement, gec = false; while (a && a !== m) { if (ATLA.test(a.tagName.toUpperCase())) { gec = true; break; } a = a.parentElement; } if (!gec && t.nodeValue.trim()) l.push(t); }
      l.forEach(function (t) { var p = kodParcala(t.nodeValue); if (!p.some(function (x) { return x[0]; })) return; var f = d.createDocumentFragment();
        p.forEach(function (x) { if (x[0]) { var c = d.createElement("code"); c.className = "m-kod"; c.textContent = x[1]; f.appendChild(c); } else f.appendChild(d.createTextNode(x[1])); });
        t.parentNode.replaceChild(f, t); }); }
    if ("MutationObserver" in window) new MutationObserver(sar).observe(k, { attributes: true, attributeFilter: ["lang"] });
    window.__mKodSar = sar; window.__mKodParcala = kodParcala;   // ölçüm kancası (kod_sina.py)
  })();

  /* ── vitrin ── */
  var bolum = d.querySelector("[data-m-vitrin]");
  if (!bolum) return;
  var parcalar = ["title", "subtitle", "button"].map(function (n) { return bolum.querySelector('[data-scroll="' + n + '"]'); }).filter(Boolean);
  var azalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gsapVar = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  // oynatma: beyin.js oynatırken düğmeyi devre dışı bırakır → sahne görünür, başlık + durum çekilir; durağanken sahne gizli
  // (simülatör denetçisi: %10 tuval — gri kafa + soluk etiketler — "Son kayıt" satırı ve düğmeyle üst üste)
  var oyn = bolum.querySelector('[data-b="oynat"]');
  // iOS Safari (simülatör): sınıfla gelen opacity:0!important başlıkta ekrana yansımadı → başlık + durum satırı satır içi opacity + visibility ile
  var cekil = [bolum.querySelector('[data-scroll="title"]'), bolum.querySelector(".m-vitrin-durum")].filter(Boolean);
  if (oyn && "MutationObserver" in window) new MutationObserver(function () {
    var o = oyn.disabled && !oyn.hidden;   // veri yokken düğme gizli + kapalı: oynatma değil
    bolum.classList.toggle("m-oynuyor", o);
    cekil.forEach(function (el) { el.style.opacity = o ? "0" : "1"; el.style.visibility = o ? "hidden" : ""; });
    // oynarken sahne yalnız anlatım + düğmenin ÜSTÜNDEKİ alanda çizilir: anlatım satırı tuval etiketlerine/robota binmez (simülatör 2. tur)
    var sh = bolum.querySelector(".m-vitrin-sahne"), zm = bolum.querySelector('[data-scroll="bg"]'), ak = bolum.querySelector(".m-vitrin-alt-kap");
    if (sh && zm && ak) {
      sh.style.bottom = o ? Math.max(0, Math.round(zm.getBoundingClientRect().bottom - ak.getBoundingClientRect().top + 8)) + "px" : "";
      window.dispatchEvent(new Event("resize"));   // beyin.js tuvali yeni kaba göre yeniden kurar
    }
  }).observe(oyn, { attributes: true, attributeFilter: ["disabled", "hidden"] });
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
      // max-width calc(100% - 2·kenar): WebKit hesaplanmış değeri calc metni döndürür, GSAP ara değer üretemez (325→390 tek karede sıçrama) → px
      var r = { maxWidth: Math.round(bg.getBoundingClientRect().width * 10) / 10 + "px", marginTop: cs.marginTop, marginBottom: cs.marginBottom, borderRadius: cs.borderRadius };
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
        .fromTo(bg, dur, { maxWidth: bg.parentElement.getBoundingClientRect().width + "px", marginTop: 0, marginBottom: 0, borderRadius: "0px", ease: "power2.out" }, 0)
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
/* Kaynak İzi (FAZ 0): cümledeki üst simge numaraya dokununca sayfa sonundaki kapalı bölüm açılır, satıra iner (iOS Safari kapalı details içine atlamaz) */
(function () { document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a.r-iz-no"); if (!a) return; var k = document.getElementById("kaynak"); if (k) k.open = true; }); })();
/* Kaynak İzi (FAZ 0): betiğin ya da dil sözlüğünün sonradan bastığı çip (<code class="k">) da numaraya döner, sayfa sonu listesine eklenir */
(function () { var d = document;
  function numarala() { var main = d.querySelector("main"); if (!main) return; var ciplar = [].slice.call(main.querySelectorAll("code.k")).filter(function (c) { return !c.closest("#kaynak"); }); if (!ciplar.length) return;
    var k = d.getElementById("kaynak"); if (!k) { k = d.createElement("details"); k.className = "r-kaynak r-kap"; k.id = "kaynak"; k.innerHTML = "<summary></summary><ol></ol>"; main.appendChild(k); }
    var ol = k.querySelector("ol"), sira = {}; [].forEach.call(ol.querySelectorAll("li"), function (li, i) { var c = li.querySelector("code.k"); if (c) sira[c.textContent] = i + 1; });
    ciplar.forEach(function (c) { var id = c.textContent || c.getAttribute("data-k") || ""; if (!id) return; if (!sira[id]) { var li = d.createElement("li"), n = ol.children.length + 1; li.id = "iz-" + n; li.innerHTML = "<code class=\"k\"></code>"; li.firstChild.textContent = id; ol.appendChild(li); sira[id] = n; }
      var on = c.previousSibling; if (on && on.nodeType === 3) on.nodeValue = on.nodeValue.replace(/\s+$/, "\u00a0");   /* numara önceki kelimeyle aynı satırda */
      var a = d.createElement("a"); a.className = "r-iz-no"; a.href = "#iz-" + sira[id]; a.setAttribute("aria-label", "Kaynak İzi " + sira[id]); a.textContent = sira[id]; c.parentNode.replaceChild(a, c); });
    k.querySelector("summary").textContent = "Kaynak İzi · " + ol.children.length; }
  window.__rNumarala = numarala;
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", numarala); else numarala();
  window.addEventListener("load", function () { setTimeout(numarala, 0); });
  if ("MutationObserver" in window) new MutationObserver(function () { setTimeout(numarala, 0); }).observe(d.documentElement, { attributes: true, attributeFilter: ["lang"] }); })();

/* FAZ 2: <main>'e sonradan basılan gizli parça (████, veri robotundan) ortak .m-maske görünümüne sarılır; çip numaralandırıcı da aynı gözcüyle koşar */
(function () { var d = document, main = d.querySelector("main"); if (!main || !("MutationObserver" in window)) return;
  function maskele() { var w = d.createTreeWalker(main, NodeFilter.SHOW_TEXT), l = [];
    for (var t; (t = w.nextNode());) { if (t.nodeValue.indexOf("\u2588") >= 0 && !(t.parentElement && t.parentElement.closest(".m-maske,script,style"))) l.push(t); }
    l.forEach(function (t) { var f = d.createDocumentFragment(); t.nodeValue.split(/(\u2588+)/).forEach(function (p) { if (!p) return; if (p.charAt(0) === "\u2588") { var s = d.createElement("span"); s.className = "m-maske"; s.setAttribute("aria-label", "gizli"); s.textContent = p; f.appendChild(s); } else f.appendChild(d.createTextNode(p)); }); t.parentNode.replaceChild(f, t); }); }
  var bekle = false; function koş() { bekle = false; maskele(); if (window.__rNumarala) window.__rNumarala(); }
  maskele(); new MutationObserver(function () { if (!bekle) { bekle = true; setTimeout(koş, 50); } }).observe(main, { childList: true, subtree: true }); })();
