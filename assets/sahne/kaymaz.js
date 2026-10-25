/* Kaymayan dil · cevap sayfası. Sahne: window.kzSahne (yukle.js sayfanın kendi sahnesine bağlar); yoksa Beyin.
   Kaymayan dil: cevap sayfası landing gibi tek ekran. Metin değişmez, yalnız yeri değişir:
   ilk ekran = etiket + başlık + cevabın ilk paragrafı (üç satır) + bölüm şeridi + tek tuş; arkada Beyin.
   Bölümler katman: şeritten dokununca landing panelinde açılır; panelde önceki / sonraki bölüm. */
(function () {
  var d = document, k = d.documentElement, main = d.querySelector("main.m-yazi");
  if (!main) return;
  k.classList.add("kz");
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  var hero = main.querySelector(".hero"), giris = main.querySelector(".m-yazi-giris"), kisa = giris && giris.querySelector("p.kisa");
  var tus = main.querySelector(".m-cagri-ara .pill") || main.querySelector("a.pill");
  var bolumler = [].slice.call(main.querySelectorAll("section.bolum")).filter(function (s) { return s.querySelector("h2"); });

  /* sahne: Beyin tam ekran, arkada (landing) */
  var sahne = el("div", "kz-sahne"); sahne.setAttribute("aria-hidden", "true");
  var sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (window.kzSahne && window.kzSahne(sahne)) {} /* sahne-feyz: sayfanın kendi sahnesi */ else if (sakin) sahne.classList.add("kz-kare"); else { var f = el("iframe"); f.src = "/sahne/beyin?gom=1&kip=serit"; f.tabIndex = -1; f.title = "Recla Beyni";
    /* yüklenince değil, Beyin ilk karesini çizip noktaları toplayınca açılır; o zamana dek ön kare: boş/seyrek kare görünmez */
    sahne.classList.add("kz-cerceve");
    f.addEventListener("load", function () { try { var s = f.contentDocument.createElement("style"); s.textContent = ".sb-hud,.sb-kart,.sb-yok,.sb-durum{display:none!important}html,body,.sb-sahne{background:#04060c!important}"; f.contentDocument.head.appendChild(s); } catch (e) {}
      var t0 = 0; (function bak() { var h, gb = null; try { h = f.contentDocument.documentElement; gb = f.contentWindow.__sahneBeyin.olcum.is.giris; } catch (e) {}
        if (h && h.classList.contains("cizildi") && !t0) t0 = performance.now();
        if (!h || (t0 && (gb != null ? gb >= 1 : performance.now() - t0 > 1700))) sahne.classList.add("hazir"); else requestAnimationFrame(bak); })(); });
    sahne.appendChild(f); }

  /* ekran: üst blok + alt blok */
  var ekran = el("section", "kz-ekran"); ekran.setAttribute("aria-label", (hero && hero.querySelector("h1") || {}).textContent || "");
  var ust = el("div", "kz-ust"); if (hero) ust.appendChild(hero);
  if (kisa) { var ozet = kisa.cloneNode(true); ozet.className = "kz-ozet"; ozet.querySelectorAll("code.k").forEach(function (c) { c.remove(); });
    var oz = el("button", "kz-ozet-d"); oz.type = "button"; oz.appendChild(ozet); oz.setAttribute("aria-label", oz.textContent.replace(/\s+/g, " ").trim()); oz.addEventListener("click", function () { ac(-1); }); ust.appendChild(oz); }
  var alt = el("div", "kz-alt"), serit = el("nav", "kz-serit"); serit.setAttribute("aria-label", "Bölümler");
  bolumler.forEach(function (s, i) { var b = el("button", "kz-cip", s.querySelector("h2").textContent.trim()); b.type = "button"; b.addEventListener("click", function () { ac(i); }); serit.appendChild(b); });
  alt.appendChild(serit); if (tus) { var t = tus.cloneNode(true); t.classList.add("kz-tus"); alt.appendChild(t); }
  ekran.appendChild(ust); ekran.appendChild(alt);

  /* katman: landing paneli; bölümler buraya taşınır (aynı DOM, yalnız yer değişir) */
  var kat = el("div", "kz-katman"); kat.hidden = true; kat.setAttribute("role", "dialog"); kat.setAttribute("aria-modal", "true");
  var kap = el("button", "kz-kapat"); kap.type = "button"; kap.setAttribute("aria-label", "Kapat"); kap.innerHTML = '<svg width="22" height="22" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4L4 14"/></svg>';
  var ic = el("div", "kz-ic"), gez = el("div", "kz-gez"); kat.appendChild(kap); kat.appendChild(ic); kat.appendChild(gez);
  var depo = el("div", "kz-depo"); depo.hidden = true;
  if (giris) depo.appendChild(giris); bolumler.forEach(function (s) { depo.appendChild(s); });
  [].slice.call(main.children).forEach(function (c) { if (c !== ekran) c.classList.add("kz-gizli"); });
  main.appendChild(depo); main.appendChild(ekran); main.appendChild(kat); d.body.appendChild(sahne);   /* katman ana gövdenin içinde: kalıbın gövde kuralları katmanda da geçer */

  var simdi = null, onceki = null, tik = null;
  /* Safari dokunulan düğmeye odak vermez: katmanı açan düğme tıklamadan tutulur, kapanınca odak ona döner */
  d.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('button, a, [role="button"]'); if (b && !kat.contains(b)) tik = b; }, true);
  function ac(i) {
    if (simdi) depo.appendChild(simdi); ic.textContent = ""; gez.textContent = "";
    simdi = i < 0 ? giris : bolumler[i]; ic.appendChild(simdi); simdi.hidden = false;
    var once = i - 1, sonra = i + 1;
    if (once >= 0) { var a = el("button", "kz-gez-d", "← " + bolumler[once].querySelector("h2").textContent.trim()); a.type = "button"; a.addEventListener("click", function () { ac(once); }); gez.appendChild(a); }
    if (sonra < bolumler.length) { var b = el("button", "kz-gez-d kz-sonra", bolumler[sonra].querySelector("h2").textContent.trim() + " →"); b.type = "button"; b.addEventListener("click", function () { ac(sonra); }); gez.appendChild(b); }
    if (kat.hidden) onceki = d.activeElement && d.activeElement !== d.body && !kat.contains(d.activeElement) ? d.activeElement : tik; kat.setAttribute("aria-label", (i < 0 ? (hero && hero.querySelector("h1") || {}).textContent || "" : bolumler[i].querySelector("h2").textContent).replace(/\s+/g, " ").trim()); kat.hidden = false; kat.scrollTop = 0; k.classList.add("kz-acik"); kap.focus();
  }
  function kapat() { if (simdi) { depo.appendChild(simdi); simdi = null; } kat.hidden = true; k.classList.remove("kz-acik"); if (onceki) onceki.focus(); }
  kap.addEventListener("click", kapat);
  /* odak tuzağı: katman açıkken Tab / Shift+Tab katmanın içinde döner (aria-modal) */
  function odaklar() { return [].slice.call(kat.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, iframe, [tabindex]:not([tabindex="-1"])')).filter(function (e) { var k = e.closest("details:not([open])"); return e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !(k && !(e.closest("summary") && e.closest("summary").parentElement === k)) && (!e.checkVisibility || e.checkVisibility()); }); }
  d.addEventListener("keydown", function (e) {
    if (kat.hidden) return;
    if (e.key === "Escape") { kapat(); return; }
    if (e.key !== "Tab") return;
    /* her adım elle: Safari bağlantıları Tab sırasına almadığı için tarayıcıya bırakılmaz */
    e.preventDefault(); var o = odaklar(); if (!o.length) return;
    var i = o.indexOf(d.activeElement); o[i === -1 ? (e.shiftKey ? o.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + o.length) % o.length].focus();
  });
})();
