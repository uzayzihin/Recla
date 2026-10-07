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

  /* ── denetçi N3 (/m): ≡'ye hızlı çift dokunuşta iOS yakınlaştırması — 300 ms içindeki ikinci dokunuşun varsayılanı engellenir, tıklama elle ── */
  (function () { var son = 0; d.addEventListener("touchend", function (e) {
    var t = e.target; if (t.closest && t.closest("input,textarea,select,[contenteditable]")) { son = 0; return; }
    var n = Date.now(); if (n - son < 450) { e.preventDefault(); if (t.click) t.click(); } son = n; }, { passive: false }); })();

  /* ── Kaynak İzi balon yeri (denetçi K1b/K1c): canlının yerlestir() kuralı "görünüm üstüne 130 px'ten yakınsa alta" — canlıda üst bar
     sayfayla kayar. Bizde yapışkan çubuk var: balon üstte açılır; çubuğun altında sığmıyorsa altta. Canlı betik balonu her kurduğunda
     (sınıf/seviye değişimi) yer yeniden hesaplanır. ── */
  var kYer = function (c) {
    var b = c.querySelector(".k-balon"); if (!b || !c.classList.contains("acik")) return;
    var bar = d.querySelector("[data-m-cubuk]"), ust = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    b.classList.remove("alt"); var h = b.getBoundingClientRect().height, r = c.getBoundingClientRect();
    var eksik = (ust + 8) - (r.top - 8 - h);
    if (eksik > 0) {   // üstte yer yok: sayfa eksik kadar aşağı kayar, balon üstte kalır (alttaki düğmeyi örtmez); kaydırılamıyorsa altta
      if (window.scrollY >= eksik) window.scrollBy({ top: -eksik, behavior: "smooth" }); else b.classList.add("alt");
    }
  };
  if ("MutationObserver" in window) new MutationObserver(function (ms) {
    ms.forEach(function (m) { var c = m.target; if (c.matches && c.matches("code.k")) requestAnimationFrame(function () { kYer(c); }); });   // yalnız tuşun kendisi (balonun alt sınıfı döngü yapmasın)
  }).observe(d.body, { subtree: true, attributes: true, attributeFilter: ["class", "data-seviye"], childList: true });

  /* ── Kaynak İzi dışarı dokunma (denetçi K3): canlı betik document "click" ile kapatır; iOS Safari tıklanabilir olmayan öğeye dokunuşta click
     üretmez → balon açık kalıyordu. Çip dışına basınca, açık balon varsa aynı document click'i tetiklenir (canlının kendi kapat yolu). ── */
  d.addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("code.k")) return;
    if (d.querySelector("code.k.acik")) d.body.click();
  }, true);

  /* ── Kaynak İzi çipi önceki kelimeye bağlı (simülatör Y6: satır sonunda tek başına alt satıra düşüyordu): araya giren boşluk
     U+2060 (kelime birleştirici, satır kırılmaz) olur, görsel aralık CSS kenarından; i18n yalnız span içini değiştirir, bu düğüm dışarıda ── */
  d.querySelectorAll("code.k[data-k]").forEach(function (c) {
    var o = c.previousSibling;
    if (o && o.nodeType === 3 && /^\s+$/.test(o.nodeValue) && o.previousSibling) { o.nodeValue = "\u2060"; c.classList.add("m-bagli"); }
  });

  /* ── yüzen sohbet düğmesi (içerik kaybı 0; şef: hiçbir içerikle çakışmaz) ──
     kaydırırken gizli; durunca (900 ms: belirme geçişleri bitsin) altında yazı/görsel/çip yoksa görünür; vitrin görünürken gizli; pencere açıkken hep görünür */
  var sb = d.getElementById("sohbet-dugmesi");
  if (sb) {
    var pencere = d.getElementById("sohbet-penceresi"), vitrinde = false, durgun = null, sayfaZemin = getComputedStyle(d.body).backgroundColor;
    var KUTU = /^(IMG|CANVAS|SVG|VIDEO|INPUT|TEXTAREA|SELECT|BUTTON|CODE|TABLE)$/i;
    var kesisir = function (a, R) { return a.right > R.l && a.left < R.r && a.bottom > R.t && a.top < R.b && a.width > 0 && a.height > 0; };
    var cakisir = function () {
      var r = sb.getBoundingClientRect(), R = { l: r.left - 4, t: r.top - 4, r: r.right + 4, b: r.bottom + 4 }, adaylar = [], rg = d.createRange();
      for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) {   // 7×7: adım ≈9 px < en ince satır (çip 12 px)
        d.elementsFromPoint(R.l + (R.r - R.l) * (i / 6), R.t + (R.b - R.t) * (j / 6)).forEach(function (e) { if (adaylar.indexOf(e) < 0) adaylar.push(e); });
      }
      for (var n = 0; n < adaylar.length; n++) {
        var e = adaylar[n];
        if (e === sb || sb.contains(e) || (pencere && pencere.contains(e)) || e === k || e === d.body) continue;
        if ((KUTU.test(e.tagName) || e instanceof SVGElement) && kesisir(e.getBoundingClientRect(), R)) return true;
        if (e.tagName === "SUMMARY") {   // ok işareti summary::after (sözde öğe; elementsFromPoint görmez) → sağdaki 20 px işaret alanı (iOS simülatör, SSS)
          var q = e.getBoundingClientRect();
          if (kesisir({ left: q.right - 20, right: q.right, top: q.top, bottom: q.bottom, width: 20, height: q.height }, R)) return true;
        }
        var zb = getComputedStyle(e).backgroundColor;   // zeminli kutu (kart · vitrin · alan) da içerik sayılır (iOS simülatöründe görüldü)
        if (zb && zb !== "rgba(0, 0, 0, 0)" && zb !== "transparent" && zb !== sayfaZemin && kesisir(e.getBoundingClientRect(), R)) return true;
        for (var c = e.firstChild; c; c = c.nextSibling) {
          if (c.nodeType !== 3 || !c.textContent.trim()) continue;
          rg.selectNodeContents(c);
          var rs = rg.getClientRects();
          for (var m = 0; m < rs.length; m++) if (kesisir(rs[m], R)) return true;
        }
      }
      return false;
    };
    window.__mSohbetCakisir = cakisir;   // ölçüm kancası (wk_sohbet.mjs)
    var ayarla = function (gizle) { sb.classList.toggle("m-sohbet-gizli", gizle); };
    var degerlendir = function () {
      if (pencere && !pencere.hidden) return ayarla(false);
      if (vitrinde) return ayarla(true);
      sb.style.pointerEvents = "none"; var c = cakisir(); sb.style.pointerEvents = "";
      ayarla(c);
    };
    window.addEventListener("scroll", function () {
      if (!(pencere && !pencere.hidden)) ayarla(true);
      clearTimeout(durgun); durgun = setTimeout(degerlendir, 900);
    }, { passive: true });
    window.addEventListener("resize", function () { clearTimeout(durgun); durgun = setTimeout(degerlendir, 900); });
    var vit = d.querySelector("[data-m-vitrin]");
    if (vit && "IntersectionObserver" in window) new IntersectionObserver(function (g) { vitrinde = g[0].isIntersecting; degerlendir(); }).observe(vit);
    sb.addEventListener("click", function () { setTimeout(degerlendir, 0); });
    d.addEventListener("toggle", function () { clearTimeout(durgun); durgun = setTimeout(degerlendir, 900); }, true);   // açılır içerik yerleşimi kaydırmasız değiştirir
    ayarla(true); window.addEventListener("load", function () { setTimeout(degerlendir, 900); });
  }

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
