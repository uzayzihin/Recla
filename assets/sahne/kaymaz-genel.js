(function () {
  var d = document, k = d.documentElement, main = d.querySelector("main");
  if (!main) return;
  var yol = location.pathname.replace(/\/+$/, "") || "/";
  var KAYAR = { "/robots/hareket": 1, "/robots/araclar-listesi": 1, "/kaynak-izi": 1, "/teshis": 1, "/unsubscribe": 1, "/kosullar": 1, "/gizlilik": 1, "/kvkk": 1 };
  var DOKUNMA = { "/": 1, "/beyin": 1, "/sahne/fabrika": 1 };
  if (DOKUNMA[yol]) return;
  var sahneF = (window.kzSahneSayfa || {})[yol];
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function cagir(kap) { if (!sahneF) { kap.dataset.bos = "1"; return; } try { if (!sahneF(kap, main)) kap.dataset.bos = kap.dataset.bos || "1"; } catch (e) { kap.dataset.hata = String(e).slice(0, 120); if (window.console) console.error(e); } }

  /* robots vitrini: kendi düzeni var; sahneleri sayfa betiği yerleştirir */
  if (yol === "/robots" && d.querySelector("main.rv")) { k.classList.add("kzg-vitrin"); cagir(null); return; }

  var h1 = main.querySelector("h1"); if (!h1) return;

  if (KAYAR[yol]) {
    k.classList.add("kzg-kayar");
    var bk = d.querySelector(".bk-sahne"), kap;
    if (bk) { bk.textContent = ""; bk.classList.remove("bk-kare"); bk.classList.add("kzg-bant"); kap = bk; }
    else { kap = el("div", "kzg-bant kzg-bant-kendi"); kap.setAttribute("aria-hidden", "true"); var b0 = h1.closest("header, .hero, .m-liste-bas") || h1; b0.insertAdjacentElement("afterend", kap); }
    cagir(kap); return;
  }

  /* ---------- KAYMAZ ---------- */
  k.classList.add("kzg");
  var bk2 = d.querySelector(".bk-sahne"); if (bk2) bk2.remove();   /* Beyin bandı: yazısız süs; yerine sayfanın kendi sahnesi */

  /* bölüm başlıkları: kart başlığı (a içinde) ve açılır satır başlığı (summary içinde) bölüm değildir */
  var h2ler = [].slice.call(main.querySelectorAll("h2")).filter(function (h) { return !h.closest("a, summary, details, .kzg-ekran"); });
  function h2say(e) { var n = 0; h2ler.forEach(function (h) { if (e.contains(h)) n++; }); return n; }
  function uzun(e) { return (e.textContent || "").replace(/\s+/g, " ").length; }

  /* başlık bloğu: h1'i saran, bölüm başlığı taşımayan en geniş kısa kap */
  var blok = h1;
  while (blok.parentElement && blok.parentElement !== main && h2say(blok.parentElement) === 0 && uzun(blok.parentElement) < uzun(h1) + 420) blok = blok.parentElement;
  var onEtiket = blok === h1 && h1.previousElementSibling && uzun(h1.previousElementSibling) < 40 && !h1.previousElementSibling.querySelector("h2") ? h1.previousElementSibling : null;

  /* bölümler */
  var bolumler = [];
  h2ler.forEach(function (h, i) {
    var e = h;
    while (e.parentElement && e.parentElement !== main && h2say(e.parentElement) === 1 && !e.parentElement.contains(blok)) e = e.parentElement;
    var kisaKap = e === h || uzun(e) < uzun(h) * 2 + 160;   /* başlık sarmalayıcısı: içerik kardeşlerde */
    var parca = [e];
    if (kisaKap) { var s = e.nextElementSibling; while (s && h2say(s) === 0 && !s.contains(blok) && !s.matches("script, style")) { parca.push(s); s = s.nextElementSibling; } }
    var kab;
    if (parca.length === 1 && e !== h) kab = e;
    else { kab = el("section", "kzg-bolum"); e.parentElement.insertBefore(kab, e); parca.forEach(function (x) { kab.appendChild(x); }); }
    bolumler.push({ kab: kab, h2: h });
  });

  /* özet: başlık bloğundan sonraki ilk dolu paragraf (kopya; asıl metin giriş katmanında kalır) */
  var tumP = [].slice.call(main.querySelectorAll("p")), ozetP = null;
  for (var i = 0; i < tumP.length; i++) { var p = tumP[i]; if (p.closest("a, summary, .r-guncel, .aciklama") || blok.contains(p) || /^Cümlelerin yanındaki küçük kod/.test(p.textContent.trim())) continue; if (bolumler.some(function (b) { return b.kab.contains(p); })) continue;
    if ((h1.compareDocumentPosition(p) & 4) && window.kzO && kzO.metin(p).length >= 40) { ozetP = p; break; } }
  if (!ozetP) { var b0p = bolumler[0] && bolumler[0].kab.querySelector("p"); if (b0p && kzO.metin(b0p).length >= 40) ozetP = b0p; }
  var tus = main.querySelector("a.pill");

  /* kalanlar: başlık bloğu ve bölümler dışındaki her öğe, belge sırasıyla giriş katmanına */
  var tutulan = [blok].concat(onEtiket ? [onEtiket] : []).concat(bolumler.map(function (b) { return b.kab; }));
  var giris = el("div", "kzg-giris"), kalan = [];
  (function topla(n) { [].slice.call(n.children).forEach(function (c) {
    if (tutulan.indexOf(c) >= 0) return;
    if (tutulan.some(function (t) { return c.contains(t); })) { topla(c); return; }
    if (c.matches("script, style, link")) return;
    kalan.push(c); }); })(main);
  kalan.forEach(function (c) { giris.appendChild(c); });
  var girisDolu = uzun(giris) > 0;

  /* sahne */
  var sahne = el("div", "kzg-sahne"); sahne.setAttribute("aria-hidden", "true");

  /* ekran */
  var ekran = el("div", "kzg-ekran"); ekran.setAttribute("role", "region"); ekran.setAttribute("aria-label", h1.textContent.trim());   /* section değil: sayfaların "section" kuralları çarpmasın */
  var ust = el("div", "kzg-ust"); if (onEtiket) ust.appendChild(onEtiket); ust.appendChild(blok);
  if (ozetP) { var oz = ozetP.cloneNode(true); oz.className = "kzg-ozet"; oz.removeAttribute("id"); oz.querySelectorAll("code.k, small.olcum-iz, [id]").forEach(function (c) { if (c.matches("code.k, small.olcum-iz")) c.remove(); else c.removeAttribute("id"); });
    var od = el("button", "kzg-ozet-d"); od.type = "button"; od.appendChild(oz); od.setAttribute("aria-label", od.textContent.replace(/\s+/g, " ").trim()); od.addEventListener("click", function () { ac(-1); }); if (girisDolu) ust.appendChild(od); else ust.appendChild(oz); }
  else if (girisDolu) { /* özet yoksa giriş katmanı başlık bloğunun son satırından açılır (yeni metin yazılmaz) */
    var son = [].slice.call(blok.querySelectorAll("p")).filter(function (p) { return kzO.metin(p).length >= 12; }).pop();
    if (son) { son.classList.add("kzg-ozet-acar"); son.setAttribute("role", "button"); son.tabIndex = 0; son.addEventListener("click", function () { ac(-1); }); son.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ac(-1); } }); } }
  var alt = el("div", "kzg-alt"), serit = el("nav", "kzg-serit"); serit.setAttribute("aria-label", "Bölümler");
  bolumler.forEach(function (b, i) { var c = el("button", "kzg-cip", b.h2.textContent.replace(/\s+/g, " ").trim()); c.type = "button"; c.addEventListener("click", function () { ac(i); }); serit.appendChild(c); });
  if (bolumler.length) alt.appendChild(serit);
  if (tus) { var t = tus.cloneNode(true); t.classList.add("kzg-tus"); t.removeAttribute("id"); alt.appendChild(t); }
  ekran.appendChild(ust); ekran.appendChild(alt);

  /* katman = landing paneli; bölümler aynı DOM, yalnız yer değişir */
  var kat = el("div", "kzg-katman"); kat.hidden = true; kat.setAttribute("role", "dialog"); kat.setAttribute("aria-modal", "true");
  var kp = el("button", "kzg-kapat"); kp.type = "button"; kp.setAttribute("aria-label", "Kapat"); kp.innerHTML = '<svg width="22" height="22" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4L4 14"/></svg>';
  var ic = el("div", "kzg-ic"), gez = el("div", "kzg-gez"); kat.appendChild(kp); kat.appendChild(ic); kat.appendChild(gez);
  var depo = el("div", "kzg-depo"); depo.hidden = true; depo.appendChild(giris); bolumler.forEach(function (b) { depo.appendChild(b.kab); });
  /* katmandaki gömülü sahneler (iframe) katman açılana dek yüklenmez: gizli 0×0 çerçevede kendi çizimi bozulmasın */
  function uyut(kok) { [].slice.call(kok.querySelectorAll("iframe[src]")).forEach(function (f) { var c = f.cloneNode(false); c.setAttribute("data-kzg-src", f.getAttribute("src")); c.removeAttribute("src"); f.replaceWith(c); }); }
  uyut(depo);
  main.appendChild(depo); main.appendChild(ekran); d.body.appendChild(sahne); d.body.appendChild(kat);
  k.classList.add("kzg-hazir");

  var simdi = null, onceki = null, tik = null;
  /* Safari dokunulan düğmeye odak vermez: katmanı açan düğme tıklamadan tutulur, kapanınca odak ona döner */
  d.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('button, a, [role="button"]'); if (b && !kat.contains(b)) tik = b; }, true);
  function ad(i) { return bolumler[i].h2.textContent.replace(/\s+/g, " ").trim(); }
  function ac(i) {
    if (simdi) { uyut(simdi); depo.appendChild(simdi); } ic.textContent = ""; gez.textContent = "";
    simdi = i < 0 ? giris : bolumler[i].kab; ic.appendChild(simdi); simdi.hidden = false;
    [].slice.call(simdi.querySelectorAll("iframe[data-kzg-src]")).forEach(function (f) { f.setAttribute("src", f.getAttribute("data-kzg-src")); f.removeAttribute("data-kzg-src"); });
    var once = i - 1, sonra = i + 1;
    if (i >= 0 && once >= 0) { var a = el("button", "kzg-gez-d", "← " + ad(once)); a.type = "button"; a.addEventListener("click", function () { ac(once); }); gez.appendChild(a); }
    if (sonra < bolumler.length) { var b = el("button", "kzg-gez-d kzg-sonra", ad(sonra) + " →"); b.type = "button"; b.addEventListener("click", function () { ac(sonra); }); gez.appendChild(b); }
    if (kat.hidden) onceki = d.activeElement && d.activeElement !== d.body && !kat.contains(d.activeElement) ? d.activeElement : tik; kat.setAttribute("aria-label", (i < 0 ? h1.textContent : ad(i)).replace(/\s+/g, " ").trim()); kat.hidden = false; kat.scrollTop = 0; k.classList.add("kzg-acik"); kp.focus();
  }
  function kapat() { if (simdi) { uyut(simdi); depo.appendChild(simdi); simdi = null; } kat.hidden = true; k.classList.remove("kzg-acik"); if (onceki && onceki.focus) onceki.focus(); }
  kp.addEventListener("click", kapat);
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
  /* sayfa içi #bağlantı: hedef bir bölümdeyse o katmanı aç */
  function hash() { var h = decodeURIComponent((location.hash || "").slice(1)); if (!h) return; var t = d.getElementById(h); if (!t) return;
    for (var j = 0; j < bolumler.length; j++) if (bolumler[j].kab.contains(t)) { ac(j); t.scrollIntoView(); return; } if (giris.contains(t)) { ac(-1); t.scrollIntoView(); } }
  window.addEventListener("hashchange", hash); hash();
  window.kzgAc = ac; window.kzgKapat = kapat;   /* ölçüm için */

  cagir(sahne);
})();
