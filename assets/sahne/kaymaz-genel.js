(function () {
  var d = document, k = d.documentElement, main = d.querySelector("main");
  if (!main) return;
  var yol = location.pathname.replace(/\/+$/, "") || "/";
  /* tek dil: kayar sayfa yok; uzun metin (yasal metin, kayıt, form) landing panelinin içinde kayar, ilk ekran herkeste aynı kalıp */
  var DOKUNMA = { "/": 1, "/sahne/fabrika": 1 };
  if (DOKUNMA[yol]) return;
  var sahneF = (window.kzSahneSayfa || {})[yol];
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function cagir(kap) { if (!sahneF) { if (kap) kap.dataset.bos = "1"; return; } try { if (!sahneF(kap, main)) kap.dataset.bos = kap.dataset.bos || "1"; } catch (e) { if (kap) kap.dataset.hata = String(e).slice(0, 120); if (window.console) console.error(e); } }

  /* gömülü sahne (iframe) hazır olmadan görünmez: zemin rengi ya da ön kare örter; yüklenince iç durum satırları gizlenir,
     ilk kare gelip giriş hareketi bitince (Beyin: html.cizildi + toplanma · Fabrika: data-hazir + yükseliş) açılır. Boş · beyaz · yarım kare görünmez. */
  var GIZ = { beyin: ".sb-hud,.sb-kart,.sb-yok,.sb-durum{display:none!important}html,body,.sb-sahne{background:#04060c!important}", fabrika: ".ozet,.alt,#kart,#durum{display:none!important}" };
  function cerceveHazir(f, kap) {
    var tur = /fabrika/.test(f.getAttribute("src") || f.getAttribute("data-kzg-src") || "") ? "fabrika" : "beyin", bitti = false, t0 = 0;
    var az = false; try { az = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    f.classList.remove("hazir"); kap.classList.remove("hazir"); f.classList.add("kzg-cerceve"); kap.classList.add("kzg-cerceve-kap", "kzg-cerceve-" + tur);
    function ac() { if (bitti) return; bitti = true; f.classList.add("hazir"); kap.classList.add("hazir"); }
    function bak() { if (bitti) return; var doc; try { doc = f.contentDocument; } catch (e) { return ac(); }
      if (doc && doc.documentElement) { var h = doc.documentElement;
        if (tur === "beyin" ? h.classList.contains("cizildi") : h.dataset.hazir === "1") { if (!t0) t0 = performance.now();
          /* Beyin: noktalar yıldız alanından toplanır (giriş 1,6 sn); Fabrika: kalemler yerden yükselir (1,8 sn). Giriş bitmeden açılmaz: ön kare → seyrek → dolu sıçraması yok */
          var gb = null; if (tur === "beyin") try { gb = f.contentWindow.__sahneBeyin.olcum.is.giris; } catch (e) {}
          if (az || (gb != null ? gb >= 1 : performance.now() - t0 > 1900)) return ac(); } }
      requestAnimationFrame(bak); }
    f.addEventListener("load", function () { try { var s = f.contentDocument.createElement("style"); s.textContent = GIZ[tur]; f.contentDocument.head.appendChild(s); } catch (e) {} requestAnimationFrame(bak); });
  }
  window.kzgCerceve = cerceveHazir;

  var h1 = main.querySelector("h1"); if (!h1) return;

  /* robots vitrini: ilk ekran sayfanın kendi işaretlemesinde (aynı kalıp sınıfları); sahneleri sayfa betiği yerleştirir */
  if (yol === "/robots" && d.querySelector("main.rv")) { k.classList.add("kzg-vitrin"); cagir(null); return; }

  /* ---------- KAYMAZ ---------- */
  k.classList.add("kzg");
  var bk2 = d.querySelector(".bk-sahne"); if (bk2) bk2.remove();   /* Beyin bandı: yazısız süs; yerine sayfanın kendi sahnesi */
  /* sahne: sayfanın kendi sahnesi verisini sayfanın ASIL düzeninden okur (form alanları, makale cümleleri): yer değiştirmeden önce çağrılır.
     Çizim alanı her karede ilk ekranın üst/alt bloğundan ölçülür (aynı görevde kurulur, arada kare boyanmaz) */
  var sahne = el("div", "kzg-sahne"); sahne.setAttribute("aria-hidden", "true"); d.body.appendChild(sahne);
  if (sahneF || yol !== "/beyin") cagir(sahne);

  /* bölüm başlıkları: kart başlığı (a içinde) ve açılır satır başlığı (summary içinde) bölüm değildir */
  var h2ler = [].slice.call(main.querySelectorAll("h2")).filter(function (h) { return !h.closest("a, summary, details, .kzg-ekran"); });
  function h2say(e) { var n = 0; h2ler.forEach(function (h) { if (e.contains(h)) n++; }); return n; }
  function uzun(e) { return (e.textContent || "").replace(/\s+/g, " ").length; }
  /* katmana taşınan öğe asıl yerindeki ata sınıflarını taşır (ör. .m-ek .bal gizli kalır, form satırları sayfanın kuralıyla dizilir):
     ata zinciri yerleşimsiz sarmal kaplarla yeniden kurulur; ızgara/pay/genişlik kuralları sarmalda etkisiz (kaymaz-genel.css) */
  function zincir(n) { var z = []; for (var a = n.parentElement; a && a !== main; a = a.parentElement) z.push(typeof a.className === "string" ? a.className : ""); return z; }
  function sar(n, z) { var dis = null, ic0 = null; z.slice().reverse().forEach(function (c) { if (!c) return; var w = el("div", c + " kzg-sarmal"); if (ic0) ic0.appendChild(w); else dis = w; ic0 = w; }); if (!ic0) return n; ic0.appendChild(n); return dis; }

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
    bolumler.push({ kab: kab, h2: h, z: zincir(kab) });
  });

  /* özet: başlık bloğundan sonraki ilk dolu paragraf (kopya; asıl metin giriş katmanında kalır) */
  var tumP = [].slice.call(main.querySelectorAll("p")), ozetP = null;
  for (var i = 0; i < tumP.length; i++) { var p = tumP[i]; if (p.closest("a, summary, .r-guncel, .aciklama") || blok.contains(p) || /^Cümlelerin yanındaki küçük kod/.test(p.textContent.trim())) continue; if (bolumler.some(function (b) { return b.kab.contains(p); })) continue;
    if ((h1.compareDocumentPosition(p) & 4) && window.kzO && kzO.metin(p).length >= 40) { ozetP = p; break; } }
  if (!ozetP) { var b0p = bolumler[0] && bolumler[0].kab.querySelector("p"); if (b0p && kzO.metin(b0p).length >= 40) ozetP = b0p; }
  var tus = main.querySelector("a.pill"), tusAc = null;

  /* kalanlar: başlık bloğu ve bölümler dışındaki her öğe, belge sırasıyla giriş katmanına */
  var tutulan = [blok].concat(onEtiket ? [onEtiket] : []).concat(bolumler.map(function (b) { return b.kab; }));
  var giris = el("div", "kzg-giris"), kalan = [];
  (function topla(n) { [].slice.call(n.children).forEach(function (c) {
    if (tutulan.indexOf(c) >= 0) return;
    if (tutulan.some(function (t) { return c.contains(t); })) { topla(c); return; }
    if (c.matches("script, style, link")) return;
    kalan.push(c); }); })(main);
  var kalanZ = kalan.map(zincir);
  kalan.forEach(function (c, j) { giris.appendChild(sar(c, kalanZ[j])); });
  /* giriş katmanı ancak görünür içerik taşıyorsa açılır: yalnız gizli satırlar (güncelleme tarihi, kaynak izi açıklaması) varsa boş katman açılmaz */
  function gorunurIcerik(c) {
    if (c.matches(".r-guncel, .r-alt, .bk-sahne, [hidden], .kzg-gizli, .aciklama, script, style, link, template")) return false;
    var m = window.kzO ? kzO.metin(c) : (c.textContent || "").replace(/\s+/g, " ").trim();
    if (/^Cümlelerin yanındaki küçük kod/.test(m)) return false;
    return m.length > 0 || !!c.querySelector("img, iframe, canvas, svg, form, input, select, textarea, table, video");
  }
  var girisDolu = kalan.some(gorunurIcerik);

  /* tuşu olmayan sayfa: sayfanın kendi formunun gönder düğmesi (aynı söz) formun bulunduğu katmanı açar; yoksa sayfanın kendi eylem bağlantısı
     (/unsubscribe: çıkış için yazılacak adres); o da yoksa sayfanın üst çubuğundaki kendi tuşu (landing tuşuyla aynı söz ve adres). Yeni söz yazılmaz. */
  var KENDI = { "/unsubscribe": 'a[href^="mailto:"]' };
  if (!tus) {
    var GD = 'form button[type="submit"], form input[type="submit"], form button:not([type])', gd = giris.querySelector(GD), yer = -1;   /* giriş henüz belgede değil: kendi içinde aranır */
    if (!gd) bolumler.some(function (b, j) { gd = b.kab.querySelector(GD); if (gd) yer = j; return !!gd; });
    if (gd) tusAc = { ad: (gd.value || kzO.metin(gd)).trim(), i: yer };
    if (!tusAc && KENDI[yol]) { var kb = null; [giris].concat(bolumler.map(function (b) { return b.kab; })).some(function (x) { kb = x.querySelector(KENDI[yol]); return !!kb; }); if (kb) tus = kb; }
    if (!tusAc && !tus) tus = d.querySelector(".r-ust a.r-dugme-1[href]");
  }


  /* ekran */
  var ekran = el("div", "kzg-ekran"); ekran.setAttribute("role", "region"); ekran.setAttribute("aria-label", h1.textContent.trim());   /* section değil: sayfaların "section" kuralları çarpmasın */
  var ust = el("div", "kzg-ust"); if (onEtiket) { onEtiket.classList.add("kzg-ust-etiket"); ust.appendChild(onEtiket); } ust.appendChild(blok);
  if (ozetP) { var oz = ozetP.cloneNode(true); oz.className = "kzg-ozet"; oz.removeAttribute("id"); oz.querySelectorAll("code.k, small.olcum-iz, [id]").forEach(function (c) { if (c.matches("code.k, small.olcum-iz")) c.remove(); else c.removeAttribute("id"); });
    var od = el("button", "kzg-ozet-d"); od.type = "button"; od.appendChild(oz); od.setAttribute("aria-label", od.textContent.replace(/\s+/g, " ").trim()); od.addEventListener("click", function () { ac(-1); }); if (girisDolu) ust.appendChild(od); else ust.appendChild(oz); }
  else if (girisDolu) { /* özet yoksa giriş katmanı başlık bloğunun son satırından açılır (yeni metin yazılmaz) */
    var son = [].slice.call(blok.querySelectorAll("p")).filter(function (p) { return kzO.metin(p).length >= 12; }).pop();
    if (son) { son.classList.add("kzg-ozet-acar"); son.setAttribute("role", "button"); son.tabIndex = 0; son.addEventListener("click", function () { ac(-1); }); son.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ac(-1); } }); } }
  var alt = el("div", "kzg-alt"), serit = el("nav", "kzg-serit"); serit.setAttribute("aria-label", "Bölümler");
  bolumler.forEach(function (b, i) { var c = el("button", "kzg-cip", b.h2.textContent.replace(/\s+/g, " ").trim()); c.type = "button"; c.addEventListener("click", function () { ac(i); }); serit.appendChild(c); });
  /* recla-bilinc#834 · Yetkili 30 Kas prototip onayı («Onaylıyorum»): sayfanın iç bağları (.kayit-bag a) şeritte görünür, gerçek <a> çip olarak (bölüm çipleri katman açar, bunlar sayfaya gider) */
  var bagSay = 0;
  [].slice.call(main.querySelectorAll(".kayit-bag a[href^='/']")).forEach(function (a) { var b = el("a", "kzg-cip kzg-bag", a.textContent.replace(/\s+/g, " ").trim() + " →"); b.href = a.getAttribute("href"); serit.appendChild(b); bagSay++; });
  if (bolumler.length || bagSay) alt.appendChild(serit);
  if (bolumler.length > 10) serit.classList.add("kzg-serit-uzun");   /* çok bölümlü sayfa: masaüstünde de tek satır kayar (ekranı bölüm düğmeleri doldurmaz) */
  if (tus) { var t = tus.cloneNode(true); t.classList.remove("kzg-tus-kaynak"); t.classList.add("kzg-tus"); if (!t.classList.contains("pill")) t.classList.add("pill"); t.removeAttribute("id"); t.querySelectorAll("svg, code.k").forEach(function (x) { x.remove(); }); alt.appendChild(t); }
  else if (tusAc && tusAc.ad) { var tb = el("button", "pill kzg-tus", tusAc.ad); tb.type = "button"; tb.addEventListener("click", function () { ac(tusAc.i); }); alt.appendChild(tb); }
  ekran.appendChild(ust); ekran.appendChild(alt);

  /* katman = landing paneli; bölümler aynı DOM, yalnız yer değişir */
  var kat = el("div", "kzg-katman"); kat.hidden = true; kat.setAttribute("role", "dialog"); kat.setAttribute("aria-modal", "true");
  var kp = el("button", "kzg-kapat"); kp.type = "button"; kp.setAttribute("aria-label", "Kapat"); kp.innerHTML = '<svg width="22" height="22" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4L4 14"/></svg>';
  var ic = el("div", "kzg-ic"), gez = el("div", "kzg-gez"); kat.appendChild(kp); kat.appendChild(ic); kat.appendChild(gez);
  var depo = el("div", "kzg-depo"); depo.hidden = true; depo.appendChild(giris); bolumler.forEach(function (b) { b.tas = sar(b.kab, b.z); depo.appendChild(b.tas); });
  /* katmandaki gömülü sahneler (iframe) katman açılana dek yüklenmez: gizli 0×0 çerçevede kendi çizimi bozulmasın */
  function uyut(kok) { [].slice.call(kok.querySelectorAll("iframe[src]")).forEach(function (f) { var c = f.cloneNode(false); c.setAttribute("data-kzg-src", f.getAttribute("src")); c.removeAttribute("src"); f.replaceWith(c); }); }
  uyut(depo);
  main.appendChild(depo); main.appendChild(ekran); main.appendChild(kat);   /* katman ana gövdenin içinde: sayfanın gövde kuralları (form, liste) katmanda da geçer */
  k.classList.add("kzg-hazir");

  var simdi = null, onceki = null, tik = null;
  /* Safari dokunulan düğmeye odak vermez: katmanı açan düğme tıklamadan tutulur, kapanınca odak ona döner */
  d.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('button, a, [role="button"]'); if (b && !kat.contains(b)) tik = b; }, true);
  function ad(i) { return bolumler[i].h2.textContent.replace(/\s+/g, " ").trim(); }
  function ac(i) {
    if (simdi) { uyut(simdi); depo.appendChild(simdi); } ic.textContent = ""; gez.textContent = "";
    simdi = i < 0 ? giris : bolumler[i].tas; ic.appendChild(simdi); simdi.hidden = false;
    [].slice.call(simdi.querySelectorAll("iframe[data-kzg-src]")).forEach(function (f) { cerceveHazir(f, f.parentElement); f.setAttribute("src", f.getAttribute("data-kzg-src")); f.removeAttribute("data-kzg-src"); });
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

  /* sayfanın kendi sahne betiği yoksa (/beyin) sahne landing'deki gibi Beyin: hazır olana dek ön kare */
  if (!sahneF && yol === "/beyin") {
    var bf = el("iframe"); bf.title = "Recla Beyni"; bf.tabIndex = -1; bf.setAttribute("referrerpolicy", "same-origin");
    sahne.classList.add("kzg-kare"); sahne.appendChild(bf); cerceveHazir(bf, sahne);
    /* mobilde Beyin başlık bloğu ile alt blok arasında (yazının arkasında değil); yer çerçeve yüklenmeden bir kez ölçülür, sonra değişmez */
    if (innerWidth < 992) { var ur = ust.getBoundingClientRect(), ar = alt.getBoundingClientRect(); sahne.style.top = Math.round(ur.bottom + 8) + "px"; sahne.style.bottom = Math.round(innerHeight - ar.top + 8) + "px"; }
    var sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {} var cn = navigator.connection; if (cn && cn.saveData) sakin = true;
    if (!sakin) bf.src = "/sahne/beyin?gom=1&kip=serit"; else bf.remove();
  }
  /* ilk ekran kalıbına göre yazılmış sahne (bölüm katmanı, bölüm şeridi verisi) asıl düzende veri bulamadıysa kalıp kurulduktan sonra bir kez daha */
  else if (sahneF && sahne.dataset.bos === "1") { sahne.textContent = ""; delete sahne.dataset.bos; delete sahne.dataset.cizildi; sahne.classList.remove("hazir", "kzg-durgun"); cagir(sahne); }
})();
