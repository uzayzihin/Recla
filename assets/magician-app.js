/* Magician K5 · ADIM 4 · /m/app/ davranışı (claude.ai mobil web kabuğu; ölçü: adim0/oturumlu + paket notları ADIM0-TEKNOLOJI §d).
   Çekmece: tam genişlik, translateX .3s (.165,.84,.44,1), örtü yok · alttan açılan sayfalar: .3s (0,0,.2,1), Esc / dışarı dokun kapatır
   · klavye: visualViewport yüksekliği → --a-vvh (referans: interactive-widget=resizes-content + visualViewport dinleyicisi)
   · yazı kutusu: boşken gönder pasif; gönderince kullanıcı balonu sohbete eklenir (robot cevabı uydurulmaz). */
(function () {
  var d = document, k = d.documentElement;
  var tema = new URLSearchParams(location.search).get("tema");
  if (tema === "koyu" || tema === "acik") k.setAttribute("data-tema", tema);

  /* klavye: görünür alan yüksekliği */
  /* iOS Safari klavyeyi düzenin ÜSTÜNE açar ve görünür alanı aşağı kaydırır (visualViewport.offsetTop > 0; interactive-widget'i yok sayar).
     claude.ai yöntemi: çerçeve görünür alana oturur — tepe = offsetTop, yükseklik = visualViewport.height (gerçek iPhone/simülatörde ölçüldü). */
  var vv = window.visualViewport, olc = /[?&]olc=1/.test(location.search) ? d.createElement("div") : null;
  if (olc) { olc.style.cssText = "position:absolute;left:44px;top:calc(env(safe-area-inset-top,0px) + 4px);z-index:99;background:#ffd;font:10px/13px monospace;padding:2px 4px;pointer-events:none;max-width:300px"; (d.querySelector("[data-cerceve]") || d.body).appendChild(olc); }
  var vvYaz = function () {
    var h = vv ? vv.height : innerHeight, ust = vv ? vv.offsetTop : 0;
    k.style.setProperty("--a-vvh", h + "px"); k.style.setProperty("--a-vvtop", ust + "px");
    // klavye açılınca orta alan kısalır: kutunun arkasında yarım kesik öğe kalmaz — sığmayan öğe bütün olarak gizlenir (simülatör 2. tur K1)
    [].forEach.call(d.querySelectorAll(".a-yeni-orta"), function (o) {
      var ob = o.getBoundingClientRect().bottom;
      [].forEach.call(o.children, function (c) { c.style.visibility = ""; if (!c.hidden && c.getBoundingClientRect().bottom > ob + 0.5) c.style.visibility = "hidden"; });
    });
    if (olc) { var ce = d.querySelector("[data-cerceve]").getBoundingClientRect(), ku = d.querySelector(".a-ekran:not([hidden]) .a-kutu"); var kr = ku ? ku.getBoundingClientRect() : null;
      olc.textContent = "vv.h " + Math.round(h) + " top " + Math.round(ust) + " · innerH " + innerHeight + " · scrollY " + Math.round(scrollY) + " · çerçeve " + Math.round(ce.top) + "+" + Math.round(ce.height) + (kr ? " · kutu alt " + Math.round(kr.bottom) : ""); }
  };
  if (vv) { vv.addEventListener("resize", function () { requestAnimationFrame(vvYaz); }); vv.addEventListener("scroll", function () { requestAnimationFrame(vvYaz); }); }
  window.addEventListener("scroll", function () { requestAnimationFrame(vvYaz); }, { passive: true });
  vvYaz();

  /* ekranlar */
  var ekranlar = [].slice.call(d.querySelectorAll("[data-ekran]"));
  var git = function (ad, robot) {
    ekranlar.forEach(function (e) { e.hidden = e.getAttribute("data-ekran") !== ad; });
    [].forEach.call(d.querySelectorAll(".a-satirlar .a-satir"), function (s) { s.classList.toggle("a-secili", s.getAttribute("data-git") === ad && ad !== "sohbet"); });
    if (robot) { var b = d.querySelector("[data-sohbet-baslik]"); if (b) b.textContent = robot; }
    cekmeceKapat();
  };

  /* çekmece */
  var cekmece = d.querySelector("[data-cekmece]"), sonOdak = null;
  var masaustu = window.matchMedia("(min-width: 40rem)");
  // odak yalnız klavyeyle açılışta kapat düğmesine taşınır: dokunmayla açılışta iOS odak çerçevesi (mavi kutu) X'in çevresinde kalıyordu (simülatör)
  var isaretci = false; d.addEventListener("pointerdown", function () { isaretci = true; }, true); d.addEventListener("keydown", function () { isaretci = false; }, true);
  function cekmeceAc() { sonOdak = d.activeElement; cekmece.classList.add("a-acik"); var a = cekmece.querySelector("[data-cekmece-kapat]"); if (!isaretci) setTimeout(function () { if (a) a.focus({ preventScroll: true }); }, 50); }
  function cekmeceKapat() { if (!cekmece.classList.contains("a-acik")) return; cekmece.classList.remove("a-acik"); if (!isaretci && sonOdak && sonOdak.focus) sonOdak.focus({ preventScroll: true }); }
  // siteden geçiş: sol üstteki ≡ /m/app?cekmece=1 açar → çekmece hazır açık gelir (geçişsiz ilk kare)
  if (/[?&]cekmece=1/.test(location.search)) { cekmece.style.transition = "none"; cekmece.classList.add("a-acik"); requestAnimationFrame(function () { requestAnimationFrame(function () { cekmece.style.transition = ""; }); }); }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cekmece-ac]"); if (t) { cekmeceAc(); return; }
    t = e.target.closest("[data-cekmece-kapat]"); if (t) { cekmeceKapat(); return; }
    t = e.target.closest("[data-git]"); if (t) { git(t.getAttribute("data-git"), t.getAttribute("data-robot")); return; }
    t = e.target.closest("[data-sayfa-ac]"); if (t) { sayfaAc(t.getAttribute("data-sayfa-ac")); return; }
    t = e.target.closest("[data-sayfa-kapat]"); if (t) { sayfaKapat(); return; }
    t = e.target.closest("[data-robot-sec]"); if (t) { robotSec(t.getAttribute("data-robot-sec")); sayfaKapat(); return; }
    t = e.target.closest(".a-sayfa .a-sayfa-satir"); if (t) { sayfaKapat(); return; }
    if (!masaustu.matches && cekmece.classList.contains("a-acik") && e.target.closest(".a-cekmece .a-satir")) cekmeceKapat();
  });

  /* çekmece sürükleme (claude.ai mobil web: çekmece ≡ ile açılır, açıkken sola sürükleyince kapanır).
     Kenardan sürükleyerek açma YOK: iOS Safari'nin sol kenar geri hareketiyle çakışıyordu (denetçi N2: parmağı izlemiyor, bırakınca 25-30 nokta eksik).
     Yön kilidi 8 px'ten sonra ve yalnız belirgin yatay harekette; kilit anındaki konum sıfır alınır (sıçrama yok). Sürükleme sırasında satır
     basılı görünmez (N5). Bırakınca geçiş, satır içi konum silinmeden ÖNCE yeniden kurulur (zorla yeniden yerleşim) → kalınan yerden akar (N1). */
  (function () {
    var bas = false, kilit = false, x0 = 0, y0 = 0, t0 = 0, dx = 0, W = 0;
    var yerles = function (px) { cekmece.style.transition = "none"; cekmece.style.transform = "translateX(" + px + "px)"; };
    var birak = function (acik, hiz) {
      // denetçi N1 (iOS ~270 ms yarı açık bekleme): satır içi konum silinip sınıfa bırakılınca iOS geçişi bir sonraki stil turuna
      // erteliyordu. Hedef doğrudan satır içi yazılır (geçiş açık), geçiş bitince satır içi temizlenir; sınıf aynı karede uyarlanır.
      cekmece.classList.remove("a-surukle");
      // simülatör 60 kare/sn (8 Eki): ≡ geçişinin eğrisi (.165,.84,.44,1) uzun kuyruklu; sürüklemenin ortasından başlayınca kuyruk ekranın
      // üçte birinde ~120 ms sürünüyordu (denetçi N1). Bırakışta süre = kalan yol / parmak hızı (120–300 ms), kısa kuyruklu eğri.
      var su = new DOMMatrix(getComputedStyle(cekmece).transform).m41, hedef = acik ? 0 : -W, kalan = Math.abs(hedef - su);
      var sure = Math.max(120, Math.min(300, kalan / Math.max(Math.abs(hiz || 0), 1.2)));
      cekmece.style.transition = "transform " + Math.round(sure) + "ms cubic-bezier(.25,.8,.3,1),visibility " + Math.round(sure) + "ms"; void cekmece.offsetWidth;
      cekmece.style.transform = acik ? "translateX(0)" : "translateX(-100%)";
      if (!acik) { sonOdak = null; cekmeceKapat(); }
      var bitti = function (e) { if (e && e.propertyName !== "transform") return; cekmece.removeEventListener("transitionend", bitti); cekmece.style.transform = ""; cekmece.style.transition = ""; };
      cekmece.addEventListener("transitionend", bitti); setTimeout(bitti, 450);
    };
    d.addEventListener("touchstart", function (e) {
      if (masaustu.matches || acikSayfa || !cekmece.classList.contains("a-acik") || !cekmece.contains(e.target)) { bas = false; return; }
      var t = e.touches[0]; bas = true; kilit = false; x0 = t.clientX; y0 = t.clientY; dx = 0; W = cekmece.offsetWidth;
    }, { passive: true });
    var kx = 0, ky = 0;
    d.addEventListener("touchstart", function (e) { var t = e.touches[0]; kx = t.clientX; ky = t.clientY; }, { passive: true });
    d.addEventListener("touchmove", function (e) {   // denetçi N5: kaydırma/sürüklemede satır basılı (gri) kalmasın
      var t = e.touches[0]; if (Math.abs(t.clientX - kx) > 8 || Math.abs(t.clientY - ky) > 8) cekmece.classList.add("a-hareket");
    }, { passive: true });
    var hareketBitti = function () { cekmece.classList.remove("a-hareket"); };
    d.addEventListener("touchend", hareketBitti); d.addEventListener("touchcancel", hareketBitti);
    d.addEventListener("touchmove", function (e) {
      if (!bas) return; var t = e.touches[0], ddx = t.clientX - x0, ddy = t.clientY - y0;
      if (!kilit) {
        if (Math.abs(ddx) < 8 && Math.abs(ddy) < 8) return;
        if (ddx >= 0 || Math.abs(ddx) <= Math.abs(ddy) * 1.5) { bas = false; return; }   // dikey kaydırma ya da sağa: sürükleme değil
        kilit = true; x0 = t.clientX; t0 = performance.now(); cekmece.classList.add("a-surukle"); ddx = 0;
      }
      dx = ddx; yerles(Math.min(0, dx));
    }, { passive: true });
    var bitir = function () {
      if (!bas) return; bas = false; if (!kilit) return; kilit = false;
      var hiz = dx / Math.max(1, performance.now() - t0);
      birak(!(dx < -W * 0.3 || hiz < -0.5), hiz);
    };
    d.addEventListener("touchend", bitir); d.addEventListener("touchcancel", bitir);
  })();

  /* denetçi N3: hızlı art arda dokunuşta iOS çift dokunma yakınlaştırması — touch-action:manipulation tek başına yetmedi */
  (function () { var son = 0; d.addEventListener("touchend", function (e) {
    var t = e.target; if (t.closest && t.closest("input,textarea,[contenteditable]")) { son = 0; return; }
    var n = Date.now(); if (n - son < 450) { e.preventDefault(); t.click && t.click(); } son = n; }, { passive: false }); })();

  /* çekmece araması: Türkçe katlamalı süzme (İ/ı/ş/ğ/ç/ö/ü → ascii) */
  var katla = function (m) { return (m || "").toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i"); };
  var ara = d.querySelector("[data-arama]");
  if (ara) ara.addEventListener("input", function () {
    var q = katla(ara.value.trim());
    [].forEach.call(cekmece.querySelectorAll(".a-satir"), function (s) { if (q && katla(s.textContent).indexOf(q) < 0) s.setAttribute("data-gizli-ara", ""); else s.removeAttribute("data-gizli-ara"); });
  });

  /* alttan açılan sayfalar */
  var acikSayfa = null;
  function sayfaAc(ad) {
    var s = d.querySelector('[data-sayfa="' + ad + '"]'); if (!s) return;
    sayfaKapat(true); sonOdak = d.activeElement; acikSayfa = s; s.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add("a-acik"); var f = s.querySelector(".a-sayfa-kutu button"); if (f) f.focus({ preventScroll: true }); }); });
  }
  function sayfaKapat(anlik) {
    if (!acikSayfa) return; var s = acikSayfa; acikSayfa = null; s.classList.remove("a-acik");
    var bitir = function () { s.hidden = true; }; if (anlik) bitir(); else setTimeout(bitir, 300);
    if (sonOdak && sonOdak.focus) sonOdak.focus({ preventScroll: true });
  }
  d.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; if (acikSayfa) sayfaKapat(); else cekmeceKapat(); });

  /* robot seçimi */
  function robotSec(ad) {
    [].forEach.call(d.querySelectorAll("[data-robot-sec]"), function (b) { b.setAttribute("aria-checked", b.getAttribute("data-robot-sec") === ad ? "true" : "false"); });
    [].forEach.call(d.querySelectorAll("[data-secili-robot]"), function (s) { s.textContent = ad; });
  }
  [].forEach.call(d.querySelectorAll("[data-robot-sec]"), function (b) { b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", "false"); });

  /* yazı kutusu */
  function gonder(metin) {
    metin = (metin || "").trim(); if (!metin) return;
    git("sohbet");
    var m = d.querySelector("[data-mesajlar]"), b = d.createElement("div");
    b.className = "a-balon"; b.textContent = metin; m.appendChild(b);
    // prototipte robot bağlantısı yok: canlı /app'in hata kalıbı ("Hata GİZLENMEZ" · bot balonu "Robota ulaşılamadı: " + sebep;
    // sebep canlıdaki "İptal: bağlantı yok" sözünden). Uydurma cevap yok, sonsuz "düşünüyor" yok (simülatör denetçisi: 60 sn+ cevapsız)
    var c = d.createElement("div"); c.className = "a-cevap a-cevap-hata"; c.setAttribute("role", "status"); c.textContent = "Robota ulaşılamadı: bağlantı yok"; m.appendChild(c);
    m.scrollTop = m.scrollHeight;
    isler.unshift({ tr: metin, zaman: new Date().toISOString(), yerel: true }); aktifCiz();
  }

  /* ── Aktif İşler (referans "Jump back in" + tarih gruplu geçmiş): veri = abonenin işletme verisi (oturumla) + bu oturumda gönderilenler;
     uydurma satır yok. Ana ekranda en son 1 iş, çekmecede tarihe göre gruplu ── */
  var isler = [], tarihB = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }), saatB = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
  function isSatiri(is, ana) {
    var b = d.createElement("button"); b.type = "button"; b.setAttribute("data-git", "sohbet");
    var z = new Date(is.zaman);
    if (ana) {
      b.className = "a-son-oge";
      b.innerHTML = '<span class="a-son-simge"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 6v4l2.5 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></span><span class="a-son-metin"><span class="a-son-ad"></span><span class="a-son-alt"></span></span>';
      b.querySelector(".a-son-ad").textContent = is.tr; b.querySelector(".a-son-alt").textContent = tarihB.format(z) + " · " + saatB.format(z);
    } else { b.className = "a-satir a-satir-yalin"; var ad = d.createElement("span"); ad.className = "a-satir-ad"; ad.textContent = is.tr; b.appendChild(ad); }
    return b;
  }
  function aktifCiz() {
    var ana = d.querySelector("[data-aktif-ana]"), anaL = d.querySelector("[data-aktif-ana-liste]"), ck = d.querySelector("[data-aktif-cekmece]");
    if (!isler.length) return;
    if (ana && anaL) { anaL.innerHTML = ""; var li = d.createElement("li"); li.appendChild(isSatiri(isler[0], true)); anaL.appendChild(li); ana.hidden = false; var bos = ana.querySelector("[data-aktif-bos]"); if (bos) bos.hidden = true; }
    requestAnimationFrame(vvYaz);
    if (ck) {
      ck.innerHTML = "";   // referans: tarih grupları doğrudan (üstte ayrı "Recents" başlığı yok)
      var son = "";
      isler.slice(0, 20).forEach(function (is) {
        var g = tarihB.format(new Date(is.zaman));
        if (g !== son) { var h = d.createElement("div"); h.className = "a-grup-bas a-tarih"; h.textContent = g; ck.appendChild(h); son = g; }
        ck.appendChild(isSatiri(is, false));
      });
    }
  }
  // Recla'nın iç hareketi (/robots/hareket.json) aboneye gösterilmez (yerleştirme tarifi §3 · şef kuralı 2): Aktif İşler = abonenin kendi
  // işletme verisi; oturum yok → canlı giriş kapısının notu (boş durum) + bu oturumda gönderilenler. Sahte satır yok.

  /* ── sohbet eylem satırı: Kopyala (canlı /app metni) + saat ── */
  var zEl = d.querySelector("[data-zaman]"); if (zEl) { var simdi = new Date(); zEl.textContent = saatB.format(simdi); zEl.setAttribute("datetime", simdi.toISOString()); }
  d.addEventListener("click", function (e) {
    var k = e.target.closest("[data-kopyala]"); if (!k) return;
    var metin = k.closest(".a-yanit").querySelectorAll("p"); var t = [].map.call(metin, function (p) { return p.textContent; }).join("\n");
    var durum = d.querySelector("[data-kopya-durum]");
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { if (durum) { durum.hidden = false; setTimeout(function () { durum.hidden = true; }, 1500); } }).catch(function () {});
  });
  [].forEach.call(d.querySelectorAll("[data-kutu]"), function (f) {
    var y = f.querySelector("[data-yazi]"), g = f.querySelector(".a-gonder");
    var boy = function () { y.style.height = "auto"; y.style.height = Math.min(y.scrollHeight, innerHeight * 0.4) + "px"; g.disabled = !y.value.trim(); };
    y.addEventListener("input", boy);
    y.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && masaustu.matches) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener("submit", function (e) { e.preventDefault(); var v = y.value; y.value = ""; boy(); gonder(v); });
  });
})();
