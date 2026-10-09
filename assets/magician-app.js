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
  /* N3 (şef 8 Eki · teşhis magician işçisi): ≡ açılınca parmağın altında kayan çekmecenin tıklanamaz marka yazısı kalıyordu → ikinci dokunuş
     sayfaya düşüp iOS çift dokunma yakınlaşması. /m deseni: ≡'nin TAM yerinde, çekmecenin dışında (kaymayan) KAPAT düğmesi anında belirir
     (≡ → X), kapanınca yine ≡. Telefon dalı; masaüstünde çekmece kalıcı, X yok. */
  var cx = d.querySelector("[data-cekmece-x]"), cerceve = d.querySelector("[data-cerceve]");
  function xYerles() {
    if (!cx) return; if (masaustu.matches) { cx.hidden = true; return; }
    var h = [].filter.call(d.querySelectorAll(".a-ekran:not([hidden]) [data-cekmece-ac]"), function (e) { return e.getClientRects().length; })[0];
    if (!h) { cx.hidden = true; return; }
    var r = h.getBoundingClientRect(), c = cerceve.getBoundingClientRect();
    cx.style.left = (r.left - c.left) + "px"; cx.style.top = (r.top - c.top) + "px"; cx.style.width = r.width + "px"; cx.style.height = r.height + "px";
    cx.hidden = false;
  }
  function cekmeceAc() { sonOdak = d.activeElement; xYerles(); cekmece.classList.add("a-acik"); var a = (cx && !cx.hidden) ? cx : cekmece.querySelector("[data-cekmece-kapat]"); if (!isaretci) setTimeout(function () { if (a) a.focus({ preventScroll: true }); }, 50); }
  function cekmeceKapat() { if (cx) cx.hidden = true; if (!cekmece.classList.contains("a-acik")) return; cekmece.classList.remove("a-acik"); if (!isaretci && sonOdak && sonOdak.focus) sonOdak.focus({ preventScroll: true }); }
  // siteden geçiş: sol üstteki ≡ /m/app?cekmece=1 açar → çekmece hazır açık gelir (geçişsiz ilk kare)
  if (/[?&]cekmece=1/.test(location.search)) { cekmece.style.transition = "none"; cekmece.classList.add("a-acik"); xYerles(); requestAnimationFrame(function () { requestAnimationFrame(function () { cekmece.style.transition = ""; }); }); }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cekmece-ac]"); if (t) { cekmeceAc(); return; }
    t = e.target.closest("[data-cekmece-kapat]"); if (t) { cekmeceKapat(); return; }
    t = e.target.closest("[data-git]"); if (t) { git(t.getAttribute("data-git"), t.getAttribute("data-robot")); return; }
    t = e.target.closest("[data-sayfa-ac]"); if (t) { sayfaAc(t.getAttribute("data-sayfa-ac")); return; }
    t = e.target.closest("[data-sayfa-kapat]"); if (t) { sayfaKapat(); return; }
    t = e.target.closest("[data-robot-sec]"); if (t) { robotSec(t.getAttribute("data-robot-sec")); sayfaKapat(); return; }
    t = e.target.closest(".a-sayfa .a-sayfa-satir:not([data-ic-ac]):not([data-ic-tumu])"); if (t) { sayfaKapat(); return; }   // F16: iç sayfa açan ve "Tümü" satırı tabakayı kapatmaz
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
      if (!acik) { sonOdak = null; cekmeceKapat(); } else xYerles();
      var bitti = function (e) { if (e && e.propertyName !== "transform") return; cekmece.removeEventListener("transitionend", bitti); cekmece.style.transform = ""; cekmece.style.transition = ""; };
      cekmece.addEventListener("transitionend", bitti); setTimeout(bitti, 450);
    };
    d.addEventListener("touchstart", function (e) {
      if (masaustu.matches || acikSayfa || !cekmece.classList.contains("a-acik") || !(cekmece.contains(e.target) || (cx && cx.contains(e.target)))) { bas = false; return; }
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
        kilit = true; x0 = t.clientX; t0 = performance.now(); cekmece.classList.add("a-surukle"); ddx = 0; if (cx) cx.hidden = true;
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
    sayfaKapat(true); icSifirla(s); sonOdak = d.activeElement; acikSayfa = s; s.hidden = false;   // F16: her açılış kök sayfadan
    requestAnimationFrame(function () { requestAnimationFrame(function () { s.classList.add("a-acik"); var f = s.querySelector(".a-sayfa-kutu button"); if (f) f.focus({ preventScroll: true }); }); });
  }
  function sayfaKapat(anlik) {
    if (!acikSayfa) return; var s = acikSayfa; acikSayfa = null; s.classList.remove("a-acik");
    var bitir = function () { s.hidden = true; }; if (anlik) bitir(); else setTimeout(bitir, 300);
    if (sonOdak && sonOdak.focus) sonOdak.focus({ preventScroll: true });
  }
  d.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; if (acikSayfa) sayfaKapat(); else cekmeceKapat(); });

  /* robot seçimi */
  var seciliRobot = null;   // seçim değeri: kök satırlarda ad, iç sayfada robot kimliği (şef 8 Eki: data-robot-sec = kimlik, görünen = yeni_ad)
  function robotSec(deger) {
    var bt = [].filter.call(d.querySelectorAll("[data-robot-sec]"), function (b) { return b.getAttribute("data-robot-sec") === deger; })[0], ra = bt && bt.querySelector(".a-robot-ad");
    var ad = ra ? ra.textContent : deger; seciliRobot = deger;
    [].forEach.call(d.querySelectorAll("[data-robot-sec]"), function (b) { b.setAttribute("aria-checked", b.getAttribute("data-robot-sec") === deger ? "true" : "false"); });
    [].forEach.call(d.querySelectorAll("[data-secili-robot]"), function (s) { s.textContent = ad; });
  }
  [].forEach.call(d.querySelectorAll("[data-robot-sec]"), function (b) { b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", "false"); });
  // claude.ai: seçili model satırında ✓ ilk açılışta da görünür — seçili robot = alt satırdaki ad (kullanıcı: "prospect robotu secili olacak")
  (function () { var sr = d.querySelector("[data-secili-robot]"); if (sr) robotSec(sr.textContent.trim()); })();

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
  d.addEventListener("click", function (e) {   // F31a: balon kopyası → aynı satırda "Kopyalandı" (canlı metin, sohbet satırındakiyle aynı)
    var k = e.target.closest("[data-balon-kopyala]"); if (!k) return; var ey = k.closest(".a-eylem"), b = ey && ey.previousElementSibling, du = ey && ey.querySelector("[data-balon-kopya-durum]");
    (navigator.clipboard && b ? navigator.clipboard.writeText(b.textContent) : Promise.reject()).then(function () { if (du) { du.hidden = false; setTimeout(function () { du.hidden = true; }, 1500); } }).catch(function () {});
  });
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
    f.addEventListener("submit", function (e) { e.preventDefault(); var v = y.value; y.value = ""; boy(); if (f.hasAttribute("data-sistem-kutu") || f.hasAttribute("data-oturum-kutu")) oturumGonder(v, f.hasAttribute("data-oturum-kutu")); else gonder(v); });
  });

  /* ── K7 · hizmet + proje (anlaşma 20261008-APP-HIZMET-ANLASMA md. 1-10) · veri YALNIZ /assets/app-hizmet.json (Veri Robotu
     app-hizmet.json'dan uret_app.py ile kırpıldı: yol alanları atıldı, fiyat rakamlı dize ████). Görünür etiketler fabrika şablonundan
     (Bilinc/motor-ders/fabrika/sablon.html: Aldığı · Verdiği · … · "uzman söylemiyor") ve anlaşmadan (Hizmet · Proje · Bedel · Sistemler
     · Robotlar · Araçlar · Evreler · Adımlar · Öncesi · Sonrası · Onayla · Başlat · aktif/boş · ödendi/ödenmedi). Canlı değer null → canlı
     /app boş durum cümlesi; sahte durum yok. Görünür "ders" 0: veri etiketleri 'sıra derste yok' / 'ders kapsamıyor' → Kaynak İzi. ── */
  var V = null, yukleniyor = null, geriYigin = [];
  var KAMPUS = { SM: "Strategic Marketing", AA: "AI Automation" };
  var BOS_CANLI = "Girişten sonra bu ekran kendi verinle dolar. Sahte örnek göstermiyoruz.";
  var US = "uzman söylemiyor";
  // durum çipleri (bDTiubjH): canlı /app robot hâli sözlüğünde karşılığı olan Türkçe (RECLA_STATUS_LABEL tool: "Çalışıyor"); karşılığı yoksa kaynak sözü kalır
  var DURUM_TR = { "in progress": "Çalışıyor", "in review": "Onayında", "blocked": "Takıldı", "done": "Bitti" };   // in review → Onayında: SM-DONUSUM-SONUC:62 A; kullanıcı onayı 8 Eki (şef iletti): "Çalışıyor · Onayında · Takıldı · Bitti" → "evet uygun."
  // F22a+b (katalog C27 · C49 · C51 · şef onayı 8 Eki): Çalışıyor turuncu durağan •••, Onayında turuncu hap, Bitti mavi hap (C51 "task finished"); Takıldı: katalogda renk kalıbı yok → gri. Durumlar yalnız veriden (app-hizmet.json), veri yoksa yuva gizli
  var DURUM_HAP = { "in progress": "a-hap-calisiyor", "in review": "a-hap-onay", "done": "a-hap-bitti" };
  function durumCip(x) { return el("span", "a-cip" + (DURUM_HAP[x] ? " " + DURUM_HAP[x] : ""), (!en() && DURUM_TR[x]) || x); }   // EN: kaynak sözü birebir
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function dolu(v) { return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== ""; }
  function etiket(m) { return String(m).replace(/sıra derste yok/g, "sıra Kaynak İzinde yok").replace(/ders kapsamıyor/g, "Kaynak İzi kapsamıyor"); }
  // metindeki Kaynak İzi atıfları "(KİMLİK dosya:satır)" → kimlik çipi (dosya adı görünmez)
  // Kaynak İzi çipi = canlı çip (code.k, kod yazılı; balon index.html'deki canlı betik): yalnız canlı sözlükte 8 karakterlik kodu olan kimlik (şef 8 Eki)
  function izVar(id) { return !!id && id.length === 8 && !!(window.RC_KIMLIK || {})[id]; }
  function cip(id) { return izVar(id) ? el("code", "k", id) : null; }
  /* kod ve kodumsu parçalar SF Mono — TEK DESEN = sayfadaki window.RC_KOD_KAYNAK (site kur_magician.KOD_KAYNAK; /m/app index.html'e
     plan-anlik/20261008-APP-HIZMET-PROTOTIP/kod_kaynak_bas.py basar). kodParcala() gövdesi assets/magician.js'teki ile birebir.
     <code class="m-kod">: yalnız yazı tipi; metin karakteri değişmez. Sınama: site tools/kur/kod_sina.py + kod_sina_k7.py */
  var KOD = window.RC_KOD_KAYNAK ? new RegExp(window.RC_KOD_KAYNAK, "g") : null;
  function kodParcala(m) { if (!KOD) return [[0, m]]; var out = [], i = 0, x; KOD.lastIndex = 0; while ((x = KOD.exec(m))) { if (!x[0]) { KOD.lastIndex++; continue; } var k = x[0], bas = x.index; if (x[2] != null) { k = x[2]; bas += x[1].length; } if (bas > i) out.push([0, m.slice(i, bas)]); out.push([1, k]); i = KOD.lastIndex; } if (i < m.length) out.push([0, m.slice(i)]); return out; }
  function duzYaz(e, p) { kodParcala(p).forEach(function (x) { e.appendChild(x[0] ? el("code", "m-kod", x[1]) : d.createTextNode(x[1])); }); }
  function yer() { var y = el("span", "a-yer"); y.setAttribute("aria-hidden", "true"); return y; }
  function yaz(e, m) {
    if (m === "████") { e.appendChild(yer()); return e; }
    if (typeof m === "string" && m.indexOf("████") >= 0) { m.split("████").forEach(function (p, i) { if (i) { var y = yer(); y.className += " a-yer-satir"; e.appendChild(y); } if (p) yaz(e, p); }); return e; }   // veri ⟦KOD⟧ işaretli (uret_app.py tur 4: eşlemesiz atıf zaten düştü); metne başka dokunulmaz → alıntı birebir
    String(m == null ? "" : m).split(/⟦([A-Za-z0-9]{8})⟧/).forEach(function (p, j) { if (!p) return; if (j % 2) { var c = cip(p); if (c) e.appendChild(c); } else duzYaz(e, p); });
    return e;
  }
  function cipSatiri(k, ids) { var p = el("p", "a-h-kaynak"); ids.forEach(function (id) { var c = cip(id); if (c) p.appendChild(c); }); if (p.childNodes.length) k.appendChild(p); }
  function baslik(k, m) { k.appendChild(el("h2", "a-grup-bas", m)); }
  var bosAlan = null;   // kart çizilirken boş alan adları (tekrar denetimi C13: "uzman söylemiyor" kartta bir kez, özet satırında)
  function alan(k, et, v) {   // fabrika şablonu alan(): boşsa "uzman söylemiyor"
    if (!dolu(v) && bosAlan) { bosAlan.push(et); return el("div"); }
    var a = el("div", "a-h-alan"); a.appendChild(el("span", "a-h-et", et));
    if (!dolu(v)) a.appendChild(el("span", "a-h-bos", US));
    else if (Array.isArray(v)) { var ul = el("ul", "a-h-ul"); v.forEach(function (x) { ul.appendChild(yaz(el("li"), x)); }); a.appendChild(ul); }
    else a.appendChild(yaz(el("p", /^uzman s.{1,2}ylemiyor/.test(v) ? "a-h-bos" : null), v));
    k.appendChild(a); return a;
  }
  function cipler(k, liste, sinir) {
    var w = el("div", "a-h-cipler"); k.appendChild(w); sinir = sinir || liste.length;
    liste.slice(0, sinir).forEach(function (x) { w.appendChild(yaz(el("span", "a-cip"), x)); });
    if (liste.length > sinir) { var b = el("button", "a-cip a-h-daha", "+" + (liste.length - sinir)); b.type = "button";
      b.addEventListener("click", function () { b.remove(); liste.slice(sinir).forEach(function (x) { w.appendChild(yaz(el("span", "a-cip"), x)); }); }); w.appendChild(b); }
  }
  function satirListe(k) { var ul = el("ul", "a-evre-liste"); k.appendChild(ul); return ul; }
  // İKİ DİL (kullanıcı 9 Eki "TR /EN olarak olcak zaten uygulama"; şef): TR = Türkçe adlar · EN = fabrika/KIB adı birebir (*_en). Dil = site ile aynı (localStorage "rc-dil", <html lang>)
  function en() { return document.documentElement.lang === "en"; }
  function hAd(h) { return (en() && h.ad_en) || h.ad; }
  function hKonum(h) { return en() ? (h.konum_en || null) : h.konum; }
  function evAd(e) { return (en() && e.evre_ad_en) || e.evre_ad; }
  function robotAdi(r) { return (en() && r.ad_en) || r.yeni_ad || r.ad; }   // EN: ham ad (araç adı geçiyorsa yok → Türkçe)   // şef 8 Eki: aynı robot her yerde aynı ad (yeni_ad); eski İngilizce ders adı yalnız Kaynak İzi'nde
  function robotSatiri(ul, id, sira) {
    var r = V.robot_kartlari[id]; if (!r) return; var li = el("li"), b = el("button", "a-evre-satir a-h-robot"); b.type = "button"; b.setAttribute("data-h-kart", id);
    b.appendChild(el("span", "a-evre-kod", id)); var m = el("span", "a-h-robot-metin"); m.appendChild(el("span", "a-h-robot-ad", robotAdi(r)));
    if (sira || (r.sira && r.sira.sirasiz)) m.appendChild(el("span", "a-h-sirasiz", etiket("sıra derste yok")));
    b.appendChild(m); li.appendChild(b); ul.appendChild(li);
  }
  function hizmetAdi(id) { var h = V.hizmetler.filter(function (x) { return x.id === id; })[0]; return h ? hAd(h) : id; }
  function projeAdi(p) { return (!en() && p.ad) || p.hizmetler.map(hizmetAdi).join(" · "); }   // TR: hizmetler.json proje adı · EN: KIB hizmet adlarının birleşimi   // hizmetler.json proje adı (şef kararı 8 Eki gece); yoksa hizmet adlarının birleşimi
  function hizmetDurum(h) { return h.robotlar.length ? h.robotlar.length + " robot" : (h.durum_gorunen || h.eslesme.durum); }   // durum_gorunen (null ise robot sayısı)
  function evreSayisi(p) { return p.hatlar.reduce(function (t, h) { return t + h.evreler.length; }, 0); }
  function bedel(k, h) {   // anlaşma md. 6-7 · rakam yok (md. 8 son aşama fiyatı YOK)
    baslik(k, "Bedel");
    var dl = el("dl", "a-h-dl"); k.appendChild(dl);
    ["Yapı", "Harcanan", "Abonelik", "Ödeme", "Giriş", "Tutar"].forEach(function (x) { dl.appendChild(el("dt", null, x)); var dd = el("dd"); dd.appendChild(yer()); dl.appendChild(dd); });
    if (h && h.bedel_kaynak) cipSatiri(k, h.bedel_kaynak);
  }
  function canliSatirlar(k, odeme, cumleYok, tek) {   // anlaşma md. 9 · değer null → canlı /app boş durum (ekranda en çok bir kez)
    var dl = el("dl", "a-h-dl"); k.appendChild(dl);
    dl.appendChild(el("dt", null, "Durum")); var dd = el("dd", "a-h-durumlar");
    if (tek) { if (V.durumlar.indexOf(tek.durum) >= 0) dd.appendChild(durumCip(tek.durum)); else { dd = el("dd", "a-h-bos", "—"); } }   // E12: kartın kendi durumu (küme bDTiubjH); yoksa null → boş durum (sahte canlılık 0)
    else V.durumlar.forEach(function (x) { dd.appendChild(durumCip(x)); });
    dl.appendChild(dd);
    dl.appendChild(el("dt", null, "aktif / boş")); dl.appendChild(el("dd", "a-h-bos", "—"));
    if (odeme !== false) { dl.appendChild(el("dt", null, "ödendi / ödenmedi")); dl.appendChild(el("dd", "a-h-bos", "—")); }
    if (!cumleYok) k.appendChild(el("p", "a-kapi-not", BOS_CANLI));
  }

  function projelerCiz() {
    var k = d.querySelector("[data-projeler]"); if (!k) return; k.textContent = "";   // E3: teşhis öncesi/sonrası kartı her açılışta güncel
    // C17 (şef 8 Eki: claude.ai Projects liste satırı BİREBİR, K5 kart düzenini ezer): başlık 14/500 + açıklama + sağda ⋯ 32×32 (işlev yok → pasif)
    function satir(ul, ad, alt, ozn, ek) {
      var li = el("li", "a-pl"), b = el("button", "a-pl-ic"); b.type = "button"; b.setAttribute(ozn[0], ozn[1]);
      b.appendChild(el("span", "a-pl-bas", ad)); var al = el("span", "a-pl-alt"); if (typeof alt === "string") al.textContent = alt; else if (alt) al.appendChild(alt); b.appendChild(al); if (ek) b.appendChild(ek); li.appendChild(b);
      var u = el("span", "a-ikon a-pl-uc"); u.setAttribute("aria-hidden", "true"); u.innerHTML = '<svg width="16" height="16" viewBox="0 0 20 20"><g fill="currentColor"><circle cx="4.5" cy="10" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="15.5" cy="10" r="1.4"/></g></svg>'; li.appendChild(u);
      ul.appendChild(li);
    }
    var ul = el("ul", "a-pl-liste"); k.appendChild(ul);
    // kullanıcı 8 Eki 08:4x: girişten sonra ilk adım ücretsiz teşhis → bulgu → proje (metin: /m/teshis birebir)
    // E3 TEK TEKLİF (üretim planı §E, kullanıcı onayı 9 Eki 00:4x; 01M3Z345:28) · metin SM (20261009-SM-APP-E/K7.json T1a-T4, birebir):
    // teklif sabit bir hizmet değil — teşhis öncesi tek kart "Önce ücretsiz teşhis"; teşhis sonrası "Teşhisin önerdiği proje: {hizmet adı}"
    // (prototipte teşhis sonucu yok → ad yuvası açık gri, Başlat pasif; sahte 0). 24 hizmet + projeler ikincil "Bütün hizmetler" bağının altında (silme 0).
    var tk = el("div", "a-teklif"), sonra = !!ss(AKIS);
    if (!sonra) { tk.appendChild(el("p", "a-teklif-bas", "Önce ücretsiz teşhis")); tk.appendChild(el("p", "a-teklif-alt", "Hangisinin kurulacağı teşhiste önerilir."));
      var tb = el("button", "a-koyu-dugme a-teklif-dugme", "Teşhisi başlat"); tb.type = "button"; tb.setAttribute("data-git", "teshis"); tk.appendChild(tb); }
    else { var tbs = el("p", "a-teklif-bas", "Teşhisin önerdiği proje: "); var yv = el("span", "a-yer"); yv.setAttribute("data-yuva", "teklif-hizmet"); yv.setAttribute("aria-hidden", "true"); tbs.appendChild(yv); tk.appendChild(tbs);
      tk.appendChild(el("p", "a-teklif-alt", "Önce bu tek proje kurulur; sonucu görünce sıradaki konuşulur."));
      var bb = el("button", "a-koyu-dugme a-teklif-dugme", "Başlat"); bb.type = "button"; bb.disabled = true; tk.appendChild(bb); }
    k.insertBefore(tk, ul); k.removeChild(ul);
    var tum = el("button", "a-teklif-bag", "Bütün hizmetler"); tum.type = "button"; tum.setAttribute("aria-expanded", "false"); k.appendChild(tum);
    var ek = el("div", "a-teklif-tum"); ek.hidden = true; k.appendChild(ek);
    tum.addEventListener("click", function () { ek.hidden = !ek.hidden; tum.setAttribute("aria-expanded", ek.hidden ? "false" : "true"); });
    var pl = el("ul", "a-pl-liste"); ek.appendChild(pl);
    V.projeler.forEach(function (p) {
      satir(pl, projeAdi(p), p.hatlar.map(function (h) { return KAMPUS[h.hat]; }).join(" · ") + " · " + evreSayisi(p) + " evre · " + p.robot_sayisi + " robot", ["data-h-proje", p.id],
        p.sirasiz_sayisi ? el("span", "a-h-sirasiz", etiket("sıra derste yok") + " · " + p.sirasiz_sayisi) : null);
    });
    var hb2 = el("div"); ek.appendChild(hb2); baslik(hb2, "Hizmetler"); var hl = el("ul", "a-pl-liste"); ek.appendChild(hl);
    V.hizmetler.forEach(function (h) {
      satir(hl, hAd(h), [KAMPUS[h.kampus], hKonum(h), hizmetDurum(h)].filter(Boolean).join(" · "), ["data-h-hizmet", h.id]);
    });
  }

  function projeCiz(id) {   // proje başlatma ekranı (anlaşma md. 5): bedel · iş · sistemler · robotlar · araçlar · evreler · adımlar · kartlar
    var p = V.projeler.filter(function (x) { return x.id === id; })[0], k = d.querySelector("[data-h-proje-kap]"); if (!p || !k) return; k.textContent = ""; k.scrollTop = 0;
    var hs = p.hizmetler.map(function (x) { return V.hizmetler.filter(function (h) { return h.id === x; })[0]; });
    k.appendChild(el("h2", "a-proje-h1 a-h-h1", projeAdi(p)));
    var oz = k.appendChild(el("p", "a-h-ozet", evreSayisi(p) + " evre · " + p.robot_sayisi + " robot"));
    if (ss(AKIS_BAS) === p.id) { oz.appendChild(d.createTextNode(" ")); oz.appendChild(durumCip("in review")); }   // B1: başlatılan proje aynı akışta Onayında
    baslik(k, "Hizmetler"); var w = el("div", "a-h-cipler"); k.appendChild(w);
    hs.forEach(function (h) { var b = el("button", "a-cip a-h-cip-dugme", hAd(h)); b.type = "button"; b.setAttribute("data-h-hizmet", h.id); w.appendChild(b); });
    bedel(k, hs.length === 1 ? hs[0] : null);
    baslik(k, "İş"); hs.forEach(function (h) {
      var a = el("div", "a-h-is"); a.appendChild(el("b", null, hAd(h)));
      if (en() && h.alinti_en) { var q = el("q", "a-h-q"); yaz(q, h.alinti_en); a.appendChild(q); } else if (h.is_ozeti) a.appendChild(yaz(el("p", "a-h-alt"), h.is_ozeti));   // EN: KIB alıntısı birebir · TR: iş özeti   // alıntı yerine Türkçe iş özeti; alıntı yalnız Kaynak İzi çipinde
      if (h.kaynak_izi && h.kaynak_izi.kimlik) cipSatiri(a, [h.kaynak_izi.kimlik]);
      k.appendChild(a); });
    var sis = [], ara = []; hs.forEach(function (h) { h.sistemler.forEach(function (x) { if (sis.indexOf(x) < 0) sis.push(x); }); h.araclar.forEach(function (x) { if (ara.indexOf(x) < 0) ara.push(x); }); });
    baslik(k, "Sistemler"); if (sis.length) { var sl = satirListe(k); sis.forEach(function (x) { robotSatiri(sl, x); }); } else k.appendChild(el("p", "a-h-bos", US));
    baslik(k, "Araçlar"); if (ara.length) cipler(k, ara, 18); else k.appendChild(el("p", "a-h-bos", US));
    baslik(k, "Robotlar"); canliSatirlar(k);
    baslik(k, "Evreler");
    p.hatlar.forEach(function (hat) {
      var hb = el("div", "a-h-hat"); hb.appendChild(el("b", null, KAMPUS[hat.hat])); yaz(hb.appendChild(el("p", "a-h-alt")), ((en() && V.ana_sira_en) || V.ana_sira)[hat.hat]); k.appendChild(hb);
      hat.evreler.forEach(function (ev) {
        var e = el("section", "a-h-evre"); var eb = el("div", "a-h-evre-bas"); eb.appendChild(el("span", "a-evre-no", String(ev.evre_sira + 1))); eb.appendChild(el("span", null, evAd(ev))); e.appendChild(eb);
        ev.adimlar.forEach(function (ad) { e.appendChild(el("div", "a-h-adim", "Adım " + ad.adim)); var ul = satirListe(e); ad.robotlar.forEach(function (r) { robotSatiri(ul, r.id, r.sirasiz); }); });
        k.appendChild(e);
      });
    });
    var bas = el("div", "a-h-baslat-kap"); var bb = el("button", "a-koyu-dugme a-h-baslat-dugme", "Başlat"); bb.type = "button"; bb.setAttribute("data-h-baslat", p.id); bas.appendChild(bb); k.appendChild(bas);
  }

  function hizmetCiz(id) {   // hizmet = kalıcı motor (md. 3): projeler arası ortak
    var h = V.hizmetler.filter(function (x) { return x.id === id; })[0], k = d.querySelector("[data-h-hizmet-kap]"); if (!h || !k) return; k.textContent = ""; k.scrollTop = 0;
    k.appendChild(el("h2", "a-proje-h1 a-h-h1", hAd(h)));
    k.appendChild(el("p", "a-h-ozet", [KAMPUS[h.kampus], hKonum(h)].filter(Boolean).join(" · ")));
    var metinVar = (en() && h.alinti_en) || (!en() && h.is_ozeti);
    if (metinVar) { var a = el("div", "a-h-is");
      if (en()) { var q = el("q", "a-h-q"); yaz(q, h.alinti_en); a.appendChild(q); } else a.appendChild(yaz(el("p", "a-h-alt"), h.is_ozeti));
      if (h.kaynak_izi.kimlik) cipSatiri(a, [h.kaynak_izi.kimlik]); k.appendChild(a); }
    else if (h.kaynak_izi && h.kaynak_izi.kimlik) { var oz = k.querySelector(".a-h-ozet"), c0 = cip(h.kaynak_izi.kimlik); if (oz && c0) { oz.appendChild(d.createTextNode(" ")); oz.appendChild(c0); } }   // bağımsız 3. tur: metinsiz kutu yok, çip başlık satırında
    var pl = V.projeler.filter(function (p) { return p.hizmetler.indexOf(h.id) >= 0; });
    if (pl.length) { baslik(k, "Projeler"); var ul = satirListe(k); pl.forEach(function (p) { var li = el("li"), b = el("button", "a-evre-satir a-iki-satir"); b.type = "button"; b.setAttribute("data-h-proje", p.id); b.appendChild(el("b", null, projeAdi(p))); b.appendChild(el("span", null, evreSayisi(p) + " evre · " + p.robot_sayisi + " robot")); li.appendChild(b); ul.appendChild(li); }); }
    if (!h.robotlar.length) { k.appendChild(el("p", "a-h-bos", hizmetDurum(h))); bedel(k, h); return; }   // eşlemesiz: projeler · robotlar · sistemler · araçlar · evreler tek satırda
    bedel(k, h);
    baslik(k, "Robotlar"); var rl = satirListe(k); h.robotlar.forEach(function (x) { robotSatiri(rl, x); });
    baslik(k, "Sistemler"); if (h.sistemler.length) { var sl = satirListe(k); h.sistemler.forEach(function (x) { robotSatiri(sl, x); }); } else k.appendChild(el("p", "a-h-bos", US));
    baslik(k, "Araçlar"); if (h.araclar.length) cipler(k, h.araclar, 18); else k.appendChild(el("p", "a-h-bos", US));
    baslik(k, "Evreler"); if (h.evreler.length) { var el2 = satirListe(k); h.evreler.forEach(function (ev) { var li = el("li", "a-evre-satir"); li.appendChild(el("span", "a-evre-kod", KAMPUS[ev.hat].split(" ").map(function (w) { return w[0]; }).join("") + " " + (ev.evre_sira + 1))); li.appendChild(el("span", null, evAd(ev))); el2.appendChild(li); }); } else k.appendChild(el("p", "a-h-bos", US));
  }

  function adimAdi(tr) { var x = Object.keys(V.robot_kartlari).map(function (k) { return V.robot_kartlari[k]; }).filter(function (y) { return y.yeni_ad === tr; })[0]; return x ? robotAdi(x) : tr; }
  var sonKart = null;
  function kartCiz(id) { sonKart = id;   // robot kartı = fabrika şablonu cizCekmece() alanları + canlı istatistik (md. 9); kartlar.json varsa iki katman (patron açık · "Ayrıntı" katlı)
    var r0 = V.robot_kartlari[id], k = d.querySelector("[data-h-kart-kap]"); if (!r0 || !k) return; k.textContent = "";
    // K7 devam (fiş 20261009-0556): EN kart metni = kartlar-en.json (uret_app.py → kart_en; aynı alan adları, TR v4 ile aynı kaldırmalar); sirasiz işareti TR'den
    var r = (en() && r0.kart_en) ? Object.assign({}, r0, r0.kart_en, { sira: { sira: r0.kart_en.sira && r0.kart_en.sira.sira, sirasiz: !!(r0.sira && r0.sira.sirasiz) } }) : r0;
    var u = r0.uretim;   // E12: fabrika/uretim-hatti.json C1 alanları (uret_app.py); yoksa eski görünüm
    var iki = !!r.kart_katman;   // robot adları işçisi kartlar.json (şef fişi 8 Eki akşam; ROBOT-ADLARI-SONUC.md EK İŞ K1/K3)
    var et = el("span", "a-h-et"); et.appendChild(el("span", "a-h-kod", r.id)); et.appendChild(d.createTextNode(" · " + (iki ? r.tur_etiketi : (r.tur || "belirsiz")) + (r.insan ? " · İNSAN anı" : ""))); k.appendChild(et);
    k.appendChild(el("h2", "a-h-kart-ad", iki && !en() ? r.baslik : robotAdi(r))); k.appendChild(yaz(el("p", "a-h-kart-is"), r.is));
    var c = el("div", "a-h-alan a-h-canli"); c.appendChild(el("span", "a-h-et", "Canlı")); k.appendChild(c);
    var yer = el("p"); if (iki) yer.textContent = r.yer_satiri; else { yer.appendChild(el("span", "a-evre-no", String(r.evre_sira + 1))); yer.appendChild(d.createTextNode(KAMPUS[r.hat] + " · " + r.evre_ad + " · Adım " + r.adim)); } c.appendChild(yer);   // iki katmanda ders başlığı yalnız Kaynak İzi'nde
    canliSatirlar(c, true, true, u || null);   // tekrar denetimi X9: kartta boş durum cümlesi yok (üst ekran söylüyor)
    var rc = r.recla || {}, a = el("div", "a-h-alan"); a.appendChild(el("span", "a-h-et", "Recla'da bugün")); var p = el("p");
    if (u) {   // E12 (plan E12 :987 · C1 :1023): Recla durumu + "Son koşu" · "Kaynak İzi açılan" · "Defter satırı" · "Recla para girişi" (etiketler fabrika/sayfa-hat birebir); 0/boş → "—"; log yolu açık veride yok
      p.appendChild(el("span", "a-cip", (u.recla || "—") + (u.kurgu ? " · kurgu" : ""))); if (u.uretildi) { p.appendChild(d.createTextNode(" ")); p.appendChild(el("span", "a-cip a-hap-bitti", "üretildi")); } a.appendChild(p);   // "üretildi" yalnız C1 şartlarının hepsi (bugün 0/521)
      var ul2 = el("dl", "a-h-dl"); ul2.setAttribute("data-e12", "");
      [["Son koşu", u.son_kosu], ["Kaynak İzi açılan", u.kaynak_acilan], ["Defter satırı", u.defter], ["Recla para girişi", u.para]].forEach(function (x) { ul2.appendChild(el("dt", null, x[0])); ul2.appendChild(x[1] != null ? el("dd", null, String(x[1])) : el("dd", "a-h-bos", "—")); });
      a.appendChild(ul2); k.appendChild(a);
    } else { p.appendChild(el("span", "a-cip", rc.durum || "ölçülmedi")); if (rc.kanit) p.appendChild(d.createTextNode(" " + rc.kanit)); a.appendChild(p);
      if (!rc.log) a.appendChild(el("span", "a-h-bos", "gerçek koşu kaydı yok")); k.appendChild(a); }
    function para(kk) { var pa = el("div", "a-h-alan"); pa.appendChild(el("span", "a-h-et", "Para · MONEY IN")); var dl = el("dl", "a-h-dl");
      [["maliyet", "Maliyet"], ["fiyat_gelir", "Fiyat / gelir"], ["odeme_bicimi", "Ödeme biçimi"], ["fiyat_itirazi", "Fiyat itirazı"], ["kim_oder", "Kim öder"], ["paraya_etkisi", "Olmazsa"]].forEach(function (x) {
        dl.appendChild(el("dt", null, x[1])); var v = r.para && r.para[x[0]]; dl.appendChild(dolu(v) ? yaz(el("dd"), v) : el("dd", "a-h-bos", "—")); });
      pa.appendChild(dl); kk.appendChild(pa); }
    function ayrintiAlanlari(kk) {
      var hn = alan(kk, "Hatta neden burada", r.sira && r.sira.sira); if (r.sira && r.sira.sirasiz) hn.appendChild(el("span", "a-h-sirasiz", etiket("sıra derste yok")));
      alan(kk, "Aldığı", r.alir); if (!iki) alan(kk, "Verdiği", r.verir); alan(kk, "Alt adımlar", r.alt_adimlar);
      alan(kk, "Neyle başlar", r.tetik); alan(kk, "Ne sıklıkla", r.siklik); alan(kk, "Ne kadar sürer", r.sure);
      alan(kk, "Olmazsa geri dön", r.geri_donus && dolu(r.geri_donus.hedef) ? (r.geri_donus.hedef + (r.geri_donus.kosul ? " · " + r.geri_donus.kosul : "")) : "");
      if (!iki && r.ic_adimlar && r.ic_adimlar.length) alan(kk, "Adımlar", r.ic_adimlar);
      if (!iki) alan(kk, "İşi bitti ölçütü", r.bitti_olcutu);
      alan(kk, "Araçlar", r.araclar); alan(kk, "Yapılmayacaklar", r.yapilmaz);
      if (r.insan) alan(kk, "İnsanın yaptığı an", r.insan_ani);
      alan(kk, "Şablon / senaryo", r.sablon);
      if (!iki) para(kk);
      alan(kk, "Log · ne kaydeder", r.log);
      if (dolu(r.ai_oneri)) alan(kk, "Yapay zekâ cevaplarında önerilme", r.ai_oneri); }
    function bosOzet(kk) { var bos = bosAlan; bosAlan = null; if (bos.length) { var ua = el("div", "a-h-alan a-h-us"); ua.appendChild(el("span", "a-h-et", US)); ua.appendChild(el("p", "a-h-bos", bos.join(" · "))); kk.appendChild(ua); } }
    if (iki) {   // patron katmanı açık: ne yapar (üstte) · Verdiği · İşi bitti ölçütü · Para · Adımlar; çalışan katmanı katlı "Ayrıntı" (başlık: ROBOT-ADLARI-SONUC.md:193 K3, copy onayı şefte)
      bosAlan = []; alan(k, "Verdiği", r.verir); alan(k, "İşi bitti ölçütü", r.bitti_olcutu); para(k);
      if (r.ic_adimlar && r.ic_adimlar.length) alan(k, "Adımlar", r.ic_adimlar.map(adimAdi)); bosOzet(k);
      var ay = el("details", "a-h-ayrinti"), as = el("summary", null, "Ayrıntı"), ak = el("div", "a-h-ayrinti-ic"); ay.appendChild(as); ay.appendChild(ak); k.appendChild(ay);
      if (u && u.yetenek) { var ya = el("div", "a-h-alan"); ya.appendChild(el("span", "a-h-et", "Altı yetenek")); var yd = el("dl", "a-h-dl"); yd.setAttribute("data-e12-yetenek", "");
        [["uret", "üret"], ["kullan", "kullan"], ["optimize", "optimize et"], ["organize", "organize et"], ["sistemize", "sistemleştir"], ["paralel", "paralel koştur"]].forEach(function (x) { var v = u.yetenek[x[0]] || {}; yd.appendChild(el("dt", null, x[1]));
          var mt = v.kaynakli ? ((en() && v.en) || v.tr) : null;   // şef kararı 9 Eki 5: özet görünür (araç adı kaldırılmış TR · EN [TÜRETİLDİ]); özet yoksa "kaynaklı"
          var dd = v.kaynakli ? (mt ? yaz(el("dd"), mt) : el("dd", null, "kaynaklı")) : el("dd", "a-h-bos", US); (v.iz || []).forEach(function (i) { var c2 = cip(i); if (c2) { dd.appendChild(d.createTextNode(" ")); dd.appendChild(c2); } }); yd.appendChild(dd); });
        ya.appendChild(yd); ak.appendChild(ya); }   // E12 · C1 (f): AA altı yetenek (fabrika yetenek alanı; özet uret_app.py → yetenek_tr.py / yetenek-en.tsv)
      bosAlan = []; ayrintiAlanlari(ak); bosOzet(ak);
      if (r.iz_kodlari && r.iz_kodlari.length) cipSatiri(ak, r.iz_kodlari);   // şef 8 Eki: robotun Kaynak İzi kodu katın içinde son satır (mevcut çip biçimi)
    } else { bosAlan = []; ayrintiAlanlari(k); bosOzet(k); }
    var kz = el("div", "a-h-alan"); kz.appendChild(el("span", "a-h-et", "Kaynak izi · " + (r.kaynak || []).length + " an"));
    var gr = [], gi = {};   // tekrar denetimi B8: aynı kaynak başlığı bir kez, altında o kaynaktan alıntılar (veri sırasıyla)
    (r.kaynak || []).forEach(function (x) { var a2 = (x.kimlik || "") + "|" + (x.ad || ""); if (!(a2 in gi)) { gi[a2] = gr.length; gr.push({ kimlik: x.kimlik, ad: x.ad, an: [] }); } gr[gi[a2]].an.push(x); });
    gr.forEach(function (g) { var dt = el("details", "a-h-kz"), sm = el("summary"); var c = cip(g.kimlik); if (c) { sm.appendChild(c); sm.appendChild(d.createTextNode(" ")); } sm.appendChild(d.createTextNode((g.ad ? g.ad + " · " : "") + g.an.length + " an")); dt.appendChild(sm);
      var ul = el("ul", "a-h-kz-liste"); g.an.forEach(function (x) { var li = el("li");
        // K76 (Ders Karar Sistemi; AA oAsDFGO7:265 "The first, no tool names."): araç adı geçen alıntı yüzde birebir gösterilmez → tırnaksız özet (TR · EN [TÜRETİLDİ]) + kaynak kimliği (grup başlığındaki çip · satır); birebir alıntı veride (alinti) kalır
        if (x.gorunur_ozet) yaz(li.appendChild(el("span", "a-h-ozet")), (en() && x.gorunur_ozet_en) || x.gorunur_ozet); else yaz(li.appendChild(el("q", "a-h-q")), x.alinti);
        var kk = x.gorunur_ozet && x.kaynak_kimligi && x.kaynak_kimligi.kimlik;   // K76: özetli kayıtta kaynak kimliği (ders klasöründen doğrulanmış) · satır
        li.appendChild(el("span", "a-h-satir", kk ? kk + " · " + x.satir : String(x.satir))); ul.appendChild(li); }); dt.appendChild(ul); kz.appendChild(dt); });
    k.appendChild(kz); var ku = k.closest(".a-sayfa-kutu"); if (ku) ku.scrollTop = 0;
  }


  function baslatCiz(id) {   // md. 5 · md. 7: giriş küçük bedelle, bir sonraki hizmetten önce ödeme · tutar yok · canlı giriş kapısı
    var p = V.projeler.filter(function (x) { return x.id === id; })[0], k = d.querySelector("[data-h-baslat-kap]"); if (!p || !k) return; k.textContent = "";
    k.appendChild(el("h2", "a-h-kart-ad", projeAdi(p)));
    var dl = el("dl", "a-h-dl"); ["Giriş", "Ödeme", "Tutar"].forEach(function (x) { dl.appendChild(el("dt", null, x)); var dd = el("dd"); dd.appendChild(yer()); dl.appendChild(dd); }); k.appendChild(dl);
    // B1 (şef kararı 8 Eki 11:0x; kullanıcı "recla komple akıcı olmalı" · "ücretsiz olsun ama üye olmaları istenilsin önce"): eski /app'e gidiş yok.
    // Üye → ikinci Google girişi istenmez, proje aynı akışta "Onayında" (claude.ai "in review" karşılığı A, 20261008-SM-DONUSUM-SONUC.md:62).
    // Üye değil → aynı akıştaki üye ol adımı. Ödeme yeri copy gelene kadar açık gri yer tutucu (rakam 0, sahte 0).
    if (akisUye()) { ss(AKIS_BAS, id); var dr = el("p", "a-h-durumlar"); dr.appendChild(durumCip("in review")); k.appendChild(dr); return; }
    var g = el("button", "a-koyu-dugme a-kapi-dugme", "Google ile devam et"); g.type = "button"; g.setAttribute("data-akis-uyeye", ""); k.appendChild(g);   // tekrar denetimi X9: Başlat sayfasında boş durum cümlesi yok (proje ekranı söylüyor)
  }

  /* F16 (katalog C24 · şef onayı 8 Eki): tabaka iç sayfası. "More robots ›" aynı tabakada iç sayfa açar: ← geri + satırın kendi adı başlık,
     altında veri robotları (robot_kartlari) kampüs adıyla gruplu; seçim robotSec (alt satır + mavi ✓), tabaka kapanınca kök sayfa. Yeni görünür metin 0. */
  function icSifirla(s) { if (!s) return; var k = s.querySelector(".a-sayfa-kutu"); if (!k) return; var i = k.querySelector(".a-ic-sayfa"); if (i) k.removeChild(i);
    [].forEach.call(k.children, function (c) { c.hidden = false; }); }
  function icAc(t) {
    var s = t.closest(".a-sayfa"), k = s && s.querySelector(".a-sayfa-kutu"); if (!k) return;
    yukle().then(function () {
      icSifirla(s); [].forEach.call(k.children, function (c) { if (!c.classList.contains("a-tutamak")) c.hidden = true; });
      var ic = el("div", "a-ic-sayfa"), ust = el("div", "a-ic-ust"), g = el("button", "a-ikon"); g.type = "button"; g.setAttribute("data-ic-geri", ""); g.setAttribute("aria-label", "Geri");
      var hg = d.querySelector("[data-h-geri]"); if (hg) g.innerHTML = hg.innerHTML; ust.appendChild(g); ust.appendChild(el("span", "a-ic-baslik", t.textContent.trim())); ic.appendChild(ust);
      var liste = el("div", "a-ic-liste");
      // Robot adları (adlar.json → uret_app.py, şef fişi 8 Eki): grup_sira döngüsü (Dikkat → … → Parayı ölçer), satır = yeni_ad (+ alt satır grup adından
      // farklıysa para_alt_satir; aynıysa başlığın tekrarı olmasın), gorunum "adım" satırı basılmaz (üst robot kartında "Adımlar"). Grupta ilk 5; fazlası
      // "Tümü" (canlı /app filtre çipi metni) ile açılır. Veride ad yoksa eski kampüs döngüsü.
      var tum = Object.keys(V.robot_kartlari).map(function (x) { return V.robot_kartlari[x]; }), ILK = 5;
      function satirYap(r, ad, alt) { var b = el("button", "a-robot-satir"); b.type = "button"; b.setAttribute("data-robot-sec", r.id); b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", r.id === seciliRobot ? "true" : "false");
        var m = el("span", "a-robot-metin"); m.appendChild(el("span", "a-robot-ad", ad)); if (alt) m.appendChild(el("span", "a-robot-alt", alt)); b.appendChild(m); var tk = el("span", "a-robot-tik"); tk.setAttribute("aria-hidden", "true");
        var ot = d.querySelector(".a-robot-tik"); if (ot) tk.innerHTML = ot.innerHTML; b.appendChild(tk); return b; }
      if ((V.gruplar || []).length && tum.some(function (r) { return r.yeni_ad; })) {
        V.gruplar.slice().sort(function (a, b) { return a.sira - b.sira; }).forEach(function (gp) {
          var rs = tum.filter(function (r) { return r.gorunum === "robot" && r.grup_sira === gp.sira; }).sort(function (a, b) { return (a.grupta_sira || 99) - (b.grupta_sira || 99); }); if (!rs.length) return;
          var gr = el("div", "a-sayfa-grup"); gr.appendChild(el("div", "a-grup-bas", (en() && gp.ad_en) || gp.ad));   // EN: adlar-en.json gruplar
          rs.forEach(function (r, n) { var b = satirYap(r, robotAdi(r), r.para_alt_satir && r.para_alt_satir !== gp.ad ? ((en() && r.para_alt_satir_en) || r.para_alt_satir) : null); if (n >= ILK && r.id !== seciliRobot) b.hidden = true; gr.appendChild(b); });
          if (rs.length > ILK && [].some.call(gr.querySelectorAll("[data-robot-sec]"), function (x) { return x.hidden; })) { var tm = el("button", "a-sayfa-satir a-iki-uc a-ic-tumu"); tm.type = "button"; tm.setAttribute("data-ic-tumu", ""); tm.appendChild(el("span", null, "Tümü")); gr.appendChild(tm); }
          liste.appendChild(gr); });
      } else ["SM", "AA"].forEach(function (h) {
        var rs = tum.filter(function (r) { return r.hat === h; }).sort(function (a, b) { return (a.evre_sira - b.evre_sira) || (a.adim - b.adim); }); if (!rs.length) return;
        var gr = el("div", "a-sayfa-grup"); gr.appendChild(el("div", "a-grup-bas", KAMPUS[h]));
        rs.forEach(function (r) { gr.appendChild(satirYap(r, r.ad)); });
        liste.appendChild(gr); });
      ic.appendChild(liste); k.appendChild(ic); k.scrollTop = 0; g.focus({ preventScroll: true });
    });
  }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-ic-ac]"); if (t) { icAc(t); return; }
    t = e.target.closest("[data-ic-geri]"); if (t) icSifirla(t.closest(".a-sayfa"));
    t = e.target.closest("[data-ic-tumu]"); if (t) { [].forEach.call(t.parentNode.querySelectorAll("[data-robot-sec][hidden]"), function (x) { x.hidden = false; }); t.parentNode.removeChild(t); }   // grubun kalanı yerinde açılır
  });

  var nabizIO = ("IntersectionObserver" in window) ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (!x.isIntersecting) return; var c = x.target; nabizIO.unobserve(c);
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; c.classList.add("nabiz"); setTimeout(function () { c.classList.remove("nabiz"); }, 1400); }); }, { threshold: 1, rootMargin: "0px 0px -6% 0px" }) : null;
  function nabizKur(kok) { if (!nabizIO || !kok) return; [].forEach.call(kok.querySelectorAll("section, .a-h-is, .a-h-alan, .a-h-hat"), function (s) { var c = s.querySelectorAll("code.k"); if (c.length && !c[c.length - 1].getAttribute("data-nabiz")) { c[c.length - 1].setAttribute("data-nabiz", "1"); nabizIO.observe(c[c.length - 1]); } }); }
  function yukle() {
    if (V) return Promise.resolve(V); if (yukleniyor) return yukleniyor;
    yukleniyor = fetch("/assets/app-hizmet.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (v) { V = v; return v; });
    yukleniyor.catch(function () { yukleniyor = null; var k = d.querySelector("[data-projeler]"); if (k && !V) { k.textContent = ""; k.appendChild(el("p", "a-cevap-hata", "Robota ulaşılamadı: bağlantı yok")); } });
    return yukleniyor;
  }
  function suAnki() { var e = ekranlar.filter(function (x) { return !x.hidden; })[0]; return e ? e.getAttribute("data-ekran") : "yeni"; }
  function ac(ekran, id) {
    var once = { ekran: suAnki(), id: d.body.getAttribute("data-h-id") };
    yukle().then(function () {
      if (ekran === "proje") projeCiz(id); else if (ekran === "hizmet") hizmetCiz(id);
      nabizKur(d.querySelector('[data-ekran="' + ekran + '"]'));
      if (once.ekran !== ekran || once.id !== id) geriYigin.push(once);
      d.body.setAttribute("data-h-id", id || ""); git(ekran);
      [].forEach.call(d.querySelectorAll(".a-satirlar .a-satir"), function (s) { s.classList.toggle("a-secili", s.getAttribute("data-git") === "projeler"); });
    });
  }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-git='projeler']"); if (t) { geriYigin = []; yukle().then(projelerCiz); return; }
    t = e.target.closest("button[data-h-proje]"); if (t) { ac("proje", t.getAttribute("data-h-proje")); return; }
    t = e.target.closest("button[data-h-hizmet]"); if (t) { sayfaKapat(true); ac("hizmet", t.getAttribute("data-h-hizmet")); return; }
    t = e.target.closest("button[data-h-kart]"); if (t) { kartCiz(t.getAttribute("data-h-kart")); sayfaAc("kart"); setTimeout(function () { nabizKur(d.querySelector("[data-h-kart-kap]")); }, 320); return; }
    t = e.target.closest("button[data-h-baslat]"); if (t) { baslatCiz(t.getAttribute("data-h-baslat")); sayfaAc("baslat"); return; }
    t = e.target.closest("[data-h-geri]"); if (t) { var g = geriYigin.pop() || { ekran: "projeler" };
      if (g.ekran === "proje") projeCiz(g.id); else if (g.ekran === "hizmet") hizmetCiz(g.id); else if (g.ekran === "projeler") yukle().then(projelerCiz);
      d.body.setAttribute("data-h-id", g.id || ""); git(g.ekran); return; }
  });
  // div role=button (sol ≡, /m sağ ≡ ile aynı yapı): klavyede Enter / boşluk tıklama sayılır
  d.addEventListener("keydown", function (e) { var t = e.target; if ((e.key === "Enter" || e.key === " ") && t.getAttribute && t.getAttribute("role") === "button" && t.tagName !== "BUTTON") { e.preventDefault(); t.click(); } });

  /* ── Kabuk turu (claude.ai Code kataloğu C01–C09 · 20261008-CLAUDEAI-REFERANS-KATALOG.md; eşleme recla-mobil-once D3: Code → Sistemler,
     Artifacts → Raporlar, Select model → Robot seç, Share → Çalışana ver; karşılığı olmayan İngilizce etiket ████). Çekmece anahtarı iki kip:
     Sohbet (mevcut satırlar) · Sistemler (C02: Yeni iş · Raporlar · ████ · ████ · ████ + oturumlar). Oturum = bu tarayıcıda yazılan iş (C05);
     robot bağlantısı yok → canlı hata kalıbı. Arka plan paneli sağdan (C06/C08), veri yok → canlı boş durum. Sahte satır 0. ── */
  var oturumlar = [], aktifOt = -1;
  function kipAyarla(kip) {
    [].forEach.call(d.querySelectorAll("[data-kip-satir]"), function (x) { x.hidden = x.getAttribute("data-kip-satir") !== kip; });
    [].forEach.call(d.querySelectorAll("[data-kip-sec]"), function (b) { var a = b.getAttribute("data-kip-sec") === kip; b.classList.toggle("a-kip-acik", a); b.setAttribute("aria-pressed", a ? "true" : "false"); });
    var m = d.querySelector("[data-marka]"); if (m) m.textContent = kip === "sistem" ? "Recla Sistemler" : "Recla";
    k.setAttribute("data-kip", kip);
  }
  var gitAsil = git;
  git = function (ad, robot) { gitAsil(ad, robot); if (ad === "sistemler" || ad === "oturum") kipAyarla("sistem"); else if (ad === "yeni" || ad === "sohbet") kipAyarla("sohbet"); };
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-kip-sec]"); if (!t) return;
    var kip = t.getAttribute("data-kip-sec"), hedef = kip === "sistem" ? "sistemler" : "yeni"; kipAyarla(kip);
    ekranlar.forEach(function (x) { x.hidden = x.getAttribute("data-ekran") !== hedef; });   // claude.ai: anahtar çekmeceyi kapatmaz, arkadaki ekran değişir
  });
  var gunB = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });
  function gunAdi(z) { var b = new Date(); return z.toDateString() === b.toDateString() ? "Bugün" : gunB.format(z); }
  function oturumCiz() {
    var o = oturumlar[aktifOt]; if (!o) return;
    var bas = d.querySelector("[data-oturum-baslik]"); if (bas) bas.textContent = o.ad;
    var m = d.querySelector("[data-oturum-mesajlar]"); m.textContent = "";
    o.mesajlar.forEach(function (x) { var mt = typeof x === "string" ? x : x.m, b = d.createElement("div"); b.className = "a-balon"; b.textContent = mt; m.appendChild(b);
      // F31a (katalog C21 · şef onayı 8 Eki): kullanıcı balonu altında gerçek gönderim saati + Kopyala (sohbet eylem satırı kalıbı); geri sar copy bekler (F31b)
      if (x.z) { var ey = d.createElement("div"); ey.className = "a-eylem a-eylem-balon"; var z = new Date(x.z), tm = d.createElement("time"); tm.className = "a-zaman"; tm.textContent = saatB.format(z); tm.setAttribute("datetime", z.toISOString()); ey.appendChild(tm);
        var ok = d.querySelector("[data-kopyala]"), kb = d.createElement("button"); kb.type = "button"; kb.className = "a-ikon a-kucuk"; kb.setAttribute("aria-label", "Kopyala"); kb.setAttribute("data-balon-kopyala", ""); if (ok) kb.innerHTML = ok.innerHTML; ey.appendChild(kb);
        var kd = d.createElement("span"); kd.className = "a-zaman"; kd.setAttribute("data-balon-kopya-durum", ""); kd.hidden = true; var od = d.querySelector("[data-kopya-durum]"); kd.textContent = od ? od.textContent : ""; ey.insertBefore(kd, tm); m.appendChild(ey); }
      var c = d.createElement("div"); c.className = "a-cevap a-cevap-hata"; c.setAttribute("role", "status"); c.textContent = "Robota ulaşılamadı: bağlantı yok"; m.appendChild(c); });
    m.scrollTop = m.scrollHeight;
  }
  function oturumListe() {
    var g = d.querySelector("[data-oturum-cekmece]"); if (!g || !oturumlar.length) return; g.textContent = ""; var son = "";
    oturumlar.forEach(function (o, i) {
      var gn = gunAdi(new Date(o.zaman));
      if (gn !== son) { var h = d.createElement("div"); h.className = "a-grup-bas a-tarih"; h.textContent = gn; g.appendChild(h); son = gn; }
      var b = d.createElement("button"); b.type = "button"; b.className = "a-satir a-satir-yalin a-oturum-satir" + (i === aktifOt ? " a-secili" : ""); b.setAttribute("data-oturum-ac", String(i));
      var n = d.createElement("span"); n.className = "a-oturum-nokta"; n.setAttribute("aria-hidden", "true"); b.appendChild(n);
      var a = d.createElement("span"); a.className = "a-satir-ad"; a.textContent = o.ad; b.appendChild(a); g.appendChild(b);
    });
  }
  function oturumGonder(metin, devam) {
    metin = (metin || "").trim(); if (!metin) return;
    if (!devam || aktifOt < 0) { oturumlar.unshift({ ad: metin, zaman: new Date().toISOString(), mesajlar: [] }); aktifOt = 0; }
    oturumlar[aktifOt].mesajlar.push({ m: metin, z: new Date().toISOString() }); oturumCiz(); oturumListe(); git("oturum");
  }
  /* F15a (katalog C22b · şef onayı 8 Eki): oturum adına dokun → yerinde metin alanı, Enter/odak kaybı kaydeder, Esc vazgeçer (yalnız bu tarayıcıdaki oturum).
     Yanındaki ⌄ tabakası (Yeniden adlandır · Bağlantıyı kopyala …) copy bekliyor (F15b, C grubu) → kurulmadı. */
  d.addEventListener("click", function (e) {
    var s = e.target.closest("[data-oturum-baslik]"), o = oturumlar[aktifOt]; if (!s || !o || s.querySelector("input")) return;
    var i = d.createElement("input"), bitti = false; i.type = "text"; i.className = "a-baslik-duzen"; i.value = o.ad; i.setAttribute("enterkeyhint", "done");
    s.textContent = ""; s.appendChild(i); i.focus(); i.select();
    function kapat(kaydet) { if (bitti) return; bitti = true; var v = i.value.trim(); if (kaydet && v) o.ad = v; s.textContent = o.ad; oturumListe(); }
    i.addEventListener("keydown", function (k) { if (k.key === "Enter") { k.preventDefault(); kapat(true); } else if (k.key === "Escape") { k.stopPropagation(); kapat(false); } });
    i.addEventListener("blur", function () { kapat(true); });
  });
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-oturum-ac]"); if (t) { aktifOt = +t.getAttribute("data-oturum-ac"); oturumCiz(); oturumListe(); git("oturum"); return; }
    t = e.target.closest("[data-panel-ac]"); if (t) { sayfaKapat(true); panelAc(t.getAttribute("data-panel-ac")); return; }
    t = e.target.closest("[data-panel-kapat]"); if (t) { panelKapat(); return; }
  });
  var acikPanel = null;
  function panelAc(ad) { var p = d.querySelector('[data-panel="' + ad + '"]'); if (!p) return; acikPanel = p; p.hidden = false; requestAnimationFrame(function () { requestAnimationFrame(function () { p.classList.add("a-acik"); }); }); }
  function panelKapat() { var p = acikPanel; if (!p) return; acikPanel = null; p.classList.remove("a-acik"); setTimeout(function () { p.hidden = true; }, 300); }
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && acikPanel && !acikSayfa) panelKapat(); });

  /* C12 · Çalışana ver (Share) = ortada kutu 343×330 r12 (katalog parça 2); seçenek metinleri karşılıksız → ████, seçim yok */
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-kutu-ac]"); if (t) { var w = d.querySelector('[data-kutu-pencere="' + t.getAttribute("data-kutu-ac") + '"]'); if (w) { w.hidden = false; var b = w.querySelector(".a-orta-dugme"); if (b) b.focus({ preventScroll: true }); } return; }
    t = e.target.closest("[data-kutu-kapat]"); if (t) { var w2 = t.closest("[data-kutu-pencere]"); if (w2) w2.hidden = true; }
  });
  d.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; [].forEach.call(d.querySelectorAll("[data-kutu-pencere]:not([hidden])"), function (w) { w.hidden = true; }); });

  /* ── Akış (kullanıcı 8 Eki 08:4x "ücretsiz olsun ama üye olmaları istenilsin önce · … teşhis ile onları recla.app/app motoruna bağlarız …
     recla komple akıcı olmalı"): üye ol (canlı kapı "Google ile devam et") → ücretsiz teşhis formu (site /m/teshis alanları, aynı doğrulama,
     aynı oturum anahtarı rc-teshis-prototip: sitede doldurulan form burada sürer) → "Teşhis isteğin alındı." (teshis/tesekkur birebir)
     → bulgu (veri yok → canlı boş durum; sahte bulgu 0) → Projeler → proje → Başlat. Prototipte giriş ve gönderim yok ("Örnek."). ── */
  var AKIS = "rc-teshis-prototip", AKIS_UYE = "rc-akis-uye", AKIS_BAS = "rc-akis-baslat";
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function iysKutu() { return d.querySelector("[data-akis-iys]"); }
  function akisUye() { return !!ss(AKIS_UYE) || !!ss(AKIS); }
  d.addEventListener("click", function (e) {   // B1: üye olmayan Başlat'tan aynı akışın üye ol adımına
    if (!e.target.closest("[data-akis-uyeye]")) return; sayfaKapat(true); git("teshis");
  });
  function akisCiz() {
    var uye = !!ss(AKIS_UYE) || !!ss(AKIS), gitti = !!ss(AKIS);
    [].forEach.call(d.querySelectorAll("[data-akis-adim]"), function (x) { var a = x.getAttribute("data-akis-adim");
      x.hidden = a === "uye" ? uye : a === "form" ? (!uye || gitti) : !gitti; });
    if (gitti) takvimKur();   // takvim yalnız form gönderilince yüklenir (öncesinde cal.com isteği 0)
    var g = d.querySelector('[data-ekran="teshis"] .a-mesajlar'); if (g) g.scrollTop = 0;   // gönderince alındı + takvim üstten okunur
  }
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-akis-uye]"); if (!t) return;
    ss(AKIS_UYE, "1"); akisCiz(); var i = d.querySelector('[data-akis-form] input[name="ad"]'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 50);
  });
  var akisForm = d.querySelector("[data-akis-form]");
  if (akisForm) akisForm.addEventListener("submit", function (e) {
    e.preventDefault(); var f = akisForm, tel = telNorm(f.telefon.value);
    f.telefon.setCustomValidity(/^\+\d{10,15}$/.test(tel) ? "" : "05xx xxx xx xx");
    if (!f.reportValidity()) return;
    ss(AKIS, JSON.stringify({ ad: f.ad.value.trim(), isletme: f.isletme.value.trim(), tel: tel, eposta: !!f.eposta.value.trim(), iys: !!(iysKutu() && iysKutu().checked && f.eposta.value.trim()) }));   // SM 3.6: İYS kutusu ilk ekranda (Google altı); onay yalnız e-posta yazılırsa sayılır
    akisCiz();
  });
  if (akisForm) akisForm.telefon.addEventListener("input", function () { akisForm.telefon.setCustomValidity(""); });
  /* Takvim adımı (kullanıcı onayı 8 Eki: "karar ve onerilerin iyi devam et"; şef fişi): form gönderilince aynı akışta cal.com teşhis etkinliği
     gömülür — canlı /randevu (randevu.html ETKINLIK + resmî embed.js) ile aynı etkinlik ve aynı yükleyici. 8 sn'de iframe yoksa dürüst yedek
     (telefon · e-posta, randevu.html birebir). Ön doldurma YOK: cal.com embed.js loadInIframe config'i (queryParamsFromConfig) iframe adresinin sorgusuna yazıyor (8 Eki kaynaktan ölçüldü) →
     kişisel veri URL'ye yazılmaz kuralı. CSP: /m/app'te script/frame kısıtı yok (ölçüldü). */
  var TAKVIM = "recla/teshis-15dk", takvimKuruldu = false;
  function takvimKur() {
    if (takvimKuruldu) return; var kutu = d.querySelector("[data-takvim-kutu]"); if (!kutu) return; takvimKuruldu = true;
    var bekle = d.querySelector("[data-takvim-bekle]"), yedek = d.querySelector("[data-takvim-yedek]"), yuklendi = false;
    function dus(sebep) { if (yuklendi) return; console.error("teşhis takvimi yüklenemedi", sebep); if (bekle) bekle.hidden = true; kutu.hidden = true; if (yedek) yedek.hidden = false; }
    try {
      (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var dd = C.document;
        C.Cal = C.Cal || function () { var cal = C.Cal; var ar = arguments;
          if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; var sc = dd.createElement("script"); sc.src = A; sc.onerror = function () { dus("betik indirilemedi"); }; dd.head.appendChild(sc); cal.loaded = true; }
          if (ar[0] === L) { var api = function () { p(api, arguments); }; var ns = ar[1]; api.q = api.q || [];
            if (typeof ns === "string") { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ["initNamespace", ns]); } else p(cal, ar); return; }
          p(cal, ar); };
      })(window, "https://app.cal.com/embed/embed.js", "init");
      Cal("init", { origin: "https://cal.com" });
      Cal("inline", { elementOrSelector: "#a-cal-inline", calLink: TAKVIM, config: { theme: "auto" } });
      Cal("ui", { styles: { branding: { brandColor: "#C85A3A" } }, hideEventTypeDetails: false, theme: "auto" });
      var sayac = setInterval(function () { if (kutu.querySelector("iframe")) { yuklendi = true; clearInterval(sayac); if (bekle) bekle.hidden = true; } }, 250);
      setTimeout(function () { clearInterval(sayac); if (!yuklendi) dus("8 sn içinde iframe çizilmedi"); }, 8000);
    } catch (e) { dus(e && e.message); }
  }
  var gitAkis = git; git = function (ad, robot) { gitAkis(ad, robot); if (ad === "teshis") akisCiz(); };
  // E2 erişim satırları (H1 → hizmet.erisim): yalnız başlatılan projenin (Başlat → rc-akis-baslat) hizmetlerinin satırları, H1 sırasıyla; proje yoksa ücretsiz aşama cümlesi
  function erisimCiz() { var l = d.querySelector("[data-erisim-liste]"), bos = d.querySelector("[data-erisim-bos]"); if (!l) return; var pid = ss(AKIS_BAS);
    yukle().then(function () { var p = pid && V.projeler.filter(function (x) { return x.id === pid; })[0], sira = [];
      if (p) p.hizmetler.forEach(function (hid) { var h = V.hizmetler.filter(function (x) { return x.id === hid; })[0]; (h && h.erisim || []).forEach(function (n) { if (sira.indexOf(n) < 0) sira.push(n); }); });
      [].forEach.call(l.querySelectorAll("[data-erisim]"), function (li) { li.hidden = sira.indexOf(+li.getAttribute("data-erisim")) < 0; });
      sira.forEach(function (n) { var li = l.querySelector('[data-erisim="' + n + '"]'); if (li) l.appendChild(li); });
      l.hidden = !sira.length; if (bos) bos.hidden = !!p; }); }
  var gitErisim = git; git = function (ad, robot) { gitErisim(ad, robot); if (ad === "baglantilar") erisimCiz(); };
  // Dil düğmesi (profil tabakası; site ile aynı "rc-dil" anahtarı ve TR · EN düğmeleri): adlar ve evreler dile göre; açık ekran yeniden çizilir
  /* EN arayüz (şef 0fa03856 kararı 9 Eki: "EN modda arayüz etiketleri İngilizce olur"; kullanıcı 9 Eki "TR /EN olarak olcak zaten uygulama"):
     karşılık önce sitenin kendi EN sözlüğünden birebir (m/_dil), yoksa TR etiketin düz çevirisi [TÜRETİLDİ] — tablo plan-anlik/20261009-K7-DEVAM/en-arayuz-tablo.tsv
     (üretici en_arayuz.py). Uygulama: metin düğümü · aria-label · placeholder · title tam eşleşme; "·" ile birleşik dizgide parça parça; sayılı kalıplar EN_KALIP.
     Gözcü (MutationObserver) yalnız EN'de çalışır; TR'ye dönüşte özgün metin geri yazılır. Kaynak İzi alıntısı ve kod çipi dokunulmaz. */
  var EN_SOZ = {"7 · 30 · 90 gün":"7 · 30 · 90 days","Abonelik":"Subscription","Ad, telefon ve işletme adın yalnız bu teşhis görüşmesi için işlenir; üçüncü kişiye satılmaz.":"Your name, phone and business name are processed only for this diagnosis call; nothing is sold to third parties.","Adımlar":"Steps","Adın":"Your name","Aktarım için cep numaran":"Your mobile number for handoffs","Aktif İşler":"Active Work","Alan adı ayarına erişim":"Access to domain settings","Aldığı":"Takes","Alt adımlar":"Sub-steps","Altı yetenek":"Six capabilities","Ara":"Search","Aramadan önce işletmenin adına açık kaynaklardan bakılır.":"Before the call, your business name is looked up in open sources.","Araçlar":"Tools","Ayarlar":"Settings","Ayrıntı":"Details","Açılma düşükse konu satırı, cevap yoksa mesaj, satış yoksa görüşme.":"Low opens: the subject line. No replies: the message. No sales: the call.","Bağlantılar":"Connections","Başlat":"Start","Bedel":"Fee","Bir kez aranırsın.":"You're called once.","Bitti":"done","Bu ekranda form hiçbir yere gönderilmez. Takvimden seçilen randevu gerçektir; onay e-postası gelir. Canlıda aynı ekran formdan sonra açılır.":"On this screen the form is not sent anywhere. The appointment picked from the calendar is real; a confirmation email arrives. Live, the same screen opens after the form.","Bu sayfa yerine doğrudan arayabilirsin; aynı görüşme.":"Instead of this page you can call directly; same call.","Bugün":"Today","Bugün ne yapalım?":"What shall we do today?","Bütün hizmetler":"All services","Canlı":"Live","Cevap veren firmalar en üste çıkar; soğuyanlar aşağı iner.":"Companies that reply rise to the top; the ones going cold drop down.","Cevaplar senin bilginle yazılsın diye":"So answers are written with your knowledge","Defter satırı":"Ledger rows","Değiştirebilirsin":"You can change it","Doğrulama ve e-posta gönderimi için":"For verification and sending email","Durum":"Status","E-posta (isteğe bağlı)":"Email (optional)","E-posta bağla":"Connect email","E-posta ve takvim izni":"Email and calendar permission","Erişimi iş başladıkça, parça parça isteriz; her satır neden gerektiğini söyler. Şifre yok. Kendi hesabında yetki verirsin, istediğin an geri alırsın.":"We ask for access piece by piece as the work starts; each line says why it is needed. No passwords. You grant permission in your own account and take it back whenever you want.","Evreler":"Phases","Faturalama":"Billing","Fiyat / gelir":"Price / revenue","Fiyat itirazı":"Price objection","Fiyat listesi, menü, fotoğraf ve sık sorulanlar":"Price list, menu, photos and FAQs","Gelen randevu takvimine düşsün diye":"So incoming appointments land in your calendar","Geri":"Back","Giden her mesaj önce buraya düşer":"Every outgoing message lands here first","Giriş":"Entry","Girişten sonra bu ekran":"After sign-in this screen fills with","Girişten sonra bu ekran kendi verinle dolar. Sahte örnek göstermiyoruz.":"After sign-in this screen fills with your own data. We don't show fake examples.","Google hesabınla profilini aç.":"Open your profile with your Google account.","Google ile devam et":"Continue with Google","Google işletme profiline yönetici olarak ekleme":"Being added as a manager to your Google business profile","Google reklam hesabına yönetici bağlantısı":"Manager link to your Google ads account","Gönder":"Send","Görüşme gerektiğinde sana aktarılır":"Calls are handed to you when needed","Görüşmede çıkacak şey: işletmende müşterinin nereden kaçtığı ve parayı getiren tek proje önerisi.":"What comes out of the call: where customers slip away in your business, and the one project that brings in the money.","Hangi aşamada":"Which stage","Hangisinin kurulacağı teşhiste önerilir.":"Which one gets built is recommended in the diagnosis.","Harcanan":"Spent","Harita aramasında görünmek için":"To show up in map search","Hatta neden burada":"Why it is in the line","Her rakam veritabanından gelir: \"iyi gidiyor\" yerine kaç tane.":"Every figure comes from the database: how many, instead of \"going well\".","Hesap":"Account","Hizmet":"Service","Hizmetler":"Services","Instagram bağlama: Meta App Review onayından sonra açılır.":"Instagram connection: opens after Meta App Review approval.","KVKK aydınlatma metni":"Privacy notice (KVKK)","Kapat":"Close","Kaynak izi":"Source Trail","Kaynak İzi":"Source Trail","Kaynak İzi açılan":"Source Trail opened","Kaynak İzi kapsamıyor":"not covered by the Source Trail","Kaç mesaj gitti, kaçı açıldı, kaçı cevap verdi, kaç satış oldu.":"How many messages went out, how many were opened, how many replied, how many sales closed.","Kim cevap verdi":"Who replied","Kim öder":"Who pays","Kime ne yazıldı, ne zaman, hangi kanaldan: hepsi kayıtlı.":"Who was written what, when, on which channel: all recorded.","Kopyala":"Copy","Kopyalandı":"Copied","Log · ne kaydeder":"Log · what it records","Maliyet":"Cost","Meta işletme hesabına ekleme":"Being added to your Meta business account","Metni düzelt, tonu değiştir, adayı çıkar, sonra onayla.":"Fix the text, change the tone, remove the lead, then approve.","Mevcut müşteri listen":"Your current customer list","Misafir":"Guest","Müşteri Kaçağı Teşhisi":"Customer-Leak Diagnosis","Ne kadar sürer":"How long","Ne sıklıkla":"How often","Nerede tıkandığın":"Where you get stuck","Neyle başlar":"Starts with","Not ve geçmiş":"Notes and history","Olmazsa":"Without it","Olmazsa geri dön":"If it fails, go back to","On beş dakikalık ücretsiz teşhisi al":"Get the free fifteen-minute diagnosis","Onay":"Approval","Onayla":"Approve","Onaylandı. Recla şimdi çalışıyor.":"Approved. Recla is working now.","Onayında":"in review","Oturum":"Session","Oturumu kapat":"Log out","Para · MONEY IN":"Money · MONEY IN","Pencereyi değiştir, eğilimi gör.":"Change the window, see the trend.","Plan":"Plan","Profil":"Profile","Proje":"Project","Projeler":"Projects","Prospect robotu":"Prospect robot","Randevu sistemine erişim":"Access to your booking system","Raporlar":"Reports","Recla /app · patron ve çalışanları için Recla":"Recla /app · Recla for owners and their staff","Recla Sistemler":"Recla Systems","Recla para girişi":"Recla money in","Recla'da bugün":"In Recla today","Recla'ya yaz...":"Write to Recla...","Reklam senin hesabında döner":"Ads run in your account","Revize iste":"Ask for a revision","Robot":"Robot","Robot seç":"Select robot","Robot taslağı hazırlar; sen görmeden hiçbir şey gitmez.":"The robot prepares the draft; nothing goes out before you see it.","Robota ulaşılamadı: bağlantı yok":"Couldn't reach the robot: no connection","Robotlar":"Robots","Robotun bulduğu ve konuştuğu her firma burada, tek listede.":"Every company the robot found and talked to is here, in one list.","Robotun hazırladığı burada: bak, yorum yaz, revize iste ya da onayla.":"What the robot prepared is here: look, comment, ask for a revision or approve.","Sadece aramak için gereken üç şey. Gerisini sonra, iş üstünde sorarım.":"Only the three things needed to call. I'll ask the rest later, on the job.","Sayfayı ve ölçümü kurmak için":"To set up the page and measurement","Sayılar, tahmin değil":"Numbers, not guesses","Sen onaylamadan gitmez":"Nothing goes out until you approve","Sistemler":"Systems","Siteden sonra: dönüşüm ve tekrar":"After the site: conversion and repeat","Siteden önce: dikkat":"Before the site: attention","Sitene düzenleme yetkisi":"Edit access to your site","Sohbet":"Chat","Sohbetler":"Chats","Son koşu":"Last run","Sonrası":"After","Sırada ne var":"What's next","Tahsilat senin sisteminde kalır":"Collections stay in your system","Takip ve randevu iletileri onayınla gider":"Follow-up and appointment messages go out with your approval","Takvim açılmadı.":"The calendar didn't open.","Takvim yükleniyor…":"Loading calendar…","Takıldı":"blocked","Tek adım · Üç satır, sonra arıyorum":"One step · Three lines, then I call","Teklif · hedef liste · outreach · karar görüşmesi":"Offer · target list · outreach · decision call","Telefonun":"Your phone","Teşhis dışında Recla'dan e-postayla haber almak istiyorum. İsteğe bağlı; her e-postada tek tıkla çıkış var.":"I'd also like to hear from Recla by email. Optional; every email has a one-click unsubscribe.","Teşhis gününü takvimden seç; on beş dakika konuşulur.":"Pick the diagnosis day from the calendar; the call takes fifteen minutes.","Teşhis isteğin alındı.":"Your diagnosis request is in.","Teşhis · avatar · araştırma · metin · lansman":"Diagnosis · avatar · research · copy · launch","Teşhisi başlat":"Start the diagnosis","Teşhisin önerdiği proje:":"Project the diagnosis recommends:","Tutar":"Amount","Tümü":"All","Unvan · MERSİS · adres · telefon · İYS kaydı tamamlanmadan onay düğmesi açılmaz.":"The approve button stays closed until title · MERSİS · address · phone · İYS registration are complete.","Uygulama":"App","Uyum kapısı burada":"The compliance gate is here","VAR":"BUILT","Verdiği":"Gives","WhatsApp bağlama: kayıt akışı yakında.":"WhatsApp connection: sign-up flow coming soon.","YARIM":"PARTIAL","YOK":"MISSING","Ya da yaz:":"Or write:","Yapay zekâ cevaplarında önerilme":"Recommended in AI answers","Yapı":"Structure","Yapılmayacaklar":"Don'ts","Yardım":"Help","Yeni iş":"New work","Yeni sohbet":"New chat","Yeni · yazıldı · cevap geldi · görüşme · kazanıldı: her lead tek durumda.":"New · written · replied · call · won: every lead in one state.","Yorum isteme ve tekrar randevu için":"For review requests and repeat bookings","Yorum yaz":"Write a comment","aktif / boş":"active / idle","anahtar kelime araştırması":"keyword research","arama paneli":"search panel","belge":"document","bildirim (e-posta, mesaj)":"notifications (email, message)","bulut hesabı ayarı":"cloud account setup","dolar. Sahte örnek göstermiyoruz.":". We don't show fake examples.","e-posta bulma ve doğrulama":"email finding and verification","fiyat listesi":"price list","gerçek koşu kaydı yok":"no real run record","harita kaydı istatistikleri":"map listing stats","harita verisi":"map data","hizmet menüsü":"service menu","içeriden okur testi":"insider reader test","işletme dizinleri":"business directories","kaynaklı":"sourced","kendi verinle":"your own data","kod yazan yapay zekâ":"coding AI","kullan":"use","kurgu":"staged","optimize et":"optimize","organize et":"organize","otomasyon akışı":"automation flow","paralel koştur":"run in parallel","pazar araştırması":"market research","proje hesap tablosu":"project math sheet","rakip reklam arşivi":"competitor ad archive","reklam paneli":"ads panel","robotu henüz yok":"no robot yet","satış paneli (müşteri takibi)":"sales panel (customer tracking)","sayfa hızı ölçümü":"page speed check","sistemleştir":"systemize","site dosyaları (arama ve yapay zekâ botları için)":"site files (for search and AI bots)","site kurucu":"site builder","sosyal kanal":"social channel","sunucu ve alan adı":"server and domain","sıra Kaynak İzinde yok":"order not in the Source Trail","tablo":"spreadsheet","takvim ve görüşme":"calendar and calls","tarayıcı":"browser","tasarım ve görsel":"design and visuals","uzman söylemiyor":"the expert does not say","web arama servisi":"web search service","yapay zekâ":"AI","yapay zekâ araması":"AI search","yapay zekâ görünürlüğü ölçümü":"AI visibility measurement","yapılandırılmış veri denetimi":"structured data check","yazım kalıbı":"writing template","Çalışana ver":"Give to staff","Çalışıyor":"in progress","Ödeme":"Payment","Ödeme biçimi":"Payment model","Ödeme sistemi bağlantısı":"Payment system connection","Önce bu tek proje kurulur; sonucu görünce sıradaki konuşulur.":"This one project is built first; once you see the result, the next one is discussed.","Önce ücretsiz teşhis":"Free diagnosis first","Öncesi":"Before","Örnek.":"Example.","Ücretsiz teşhis için hiçbir hesabına erişim istemiyoruz.":"For the free diagnosis we ask for access to none of your accounts.","Ücretsiz teşhis profilinle başlar: Google hesabınla gir, sonra teşhis gününü seç.":"The free diagnosis starts with your profile: sign in with your Google account, then pick the diagnosis day.","ödeme":"payments","ödendi / ödenmedi":"paid / unpaid","ölçülmedi":"not measured","ölçüm ve takip":"measurement and tracking","üret":"produce","üretildi":"produced","İNSAN anı":"HUMAN moment","İki şey çıkar: müşterinin nereden kaçtığı ve parayı getiren tek proje önerisi.":"Two things come out: where customers slip away, and the one project that brings in the money.","İnsanın yaptığı an":"Human moment","İş":"Work","İş ortağı":"Client","İşi bitti ölçütü":"Done when","İşletme profilini aç":"Open your business profile","İşletmen teşhis sırasına girdi.":"Your business is in the diagnosis queue.","İşletmenin adı":"Your business name","İşletmenin adını ve telefonunu yaz.":"Write your business name and phone.","Şablon / senaryo":"Template / script"};
  var EN_KALIP = [[/^(\d+) evre$/, function (m) { return m[1] + (m[1] === "1" ? " phase" : " phases"); }], [/^(\d+) robot$/, function (m) { return m[1] + (m[1] === "1" ? " robot" : " robots"); }],
    [/^Adım (\d+)$/, function (m) { return "Step " + m[1]; }], [/^(\d+) an$/, function (m) { return m[1] + (m[1] === "1" ? " moment" : " moments"); }], [/^(\d+) gün$/, function (m) { return m[1] + " days"; }]];
  function enParca(p) { if (Object.prototype.hasOwnProperty.call(EN_SOZ, p)) return EN_SOZ[p]; for (var i = 0; i < EN_KALIP.length; i++) { var m = EN_KALIP[i][0].exec(p); if (m) return EN_KALIP[i][1](m); } return null; }
  function enCevir(s) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), g = m[2]; if (!g) return s;
    var y = enParca(g);
    if (y == null && g.indexOf("·") >= 0) {   // birleşik dizgi: en uzun eşleşme önce ("Log · ne kaydeder" gibi kendisi "·" içeren anahtar bütün olarak; denetçi tur 3)
      var pr = g.split(/(\s*·\s*)/), cik = [], deg = false, i = 0;
      while (i < pr.length) { if (i % 2) { cik.push(pr[i]); i++; continue; } var bul = null, son = i;
        for (var j = Math.min(pr.length - 1, i + 8); j > i; j -= 2) { var z = enParca(pr.slice(i, j + 1).join("")); if (z != null) { bul = z; son = j; break; } }
        if (bul == null) { var z1 = pr[i] ? enParca(pr[i]) : null; if (z1 != null && z1 !== pr[i]) { bul = z1; } }
        if (bul != null && bul !== pr.slice(i, son + 1).join("")) deg = true; cik.push(bul != null ? bul : pr[i]); i = son + 1; }
      if (deg) y = cik.join(""); }
    if (y == null || y === g) return s;
    return (/^[.,;:]/.test(y) ? "" : m[1]) + y + m[3];
  }
  var enDegisen = [], ENOZ = ["aria-label", "placeholder", "title"];
  function enAtla(e) { return !e || !!e.closest("script, style, q, .rc-balon") || (!!e.closest("code") && !e.closest(".k-balon")); }   // metin: alıntı (q) ve kod dokunulmaz; Kaynak İzi grup başlığı (" · N an") ve çip balonu başlığı ("Kaynak İzi · KOD") çevrilir
  function enAtlaOz(e) { return !e || !!e.closest("script, style, .rc-balon"); }   // öznitelik: Kaynak İzi çipinin aria-label'ı ("Kaynak İzi · KOD") çevrilir
  function enMetin(n) { if (enAtla(n.parentElement)) return; var v = n.nodeValue, y = enCevir(v); if (y === v) return; if (n.__rcTr == null) enDegisen.push(n); n.__rcTr = v; n.nodeValue = y; }
  function enOz(e, a) { if (enAtlaOz(e)) return; var v = e.getAttribute(a); if (!v) return; var y = enCevir(v); if (y === v) return; e.__rcTrA = e.__rcTrA || {}; if (!(a in e.__rcTrA)) enDegisen.push(e); e.__rcTrA[a] = v; e.setAttribute(a, y); }
  function enUygula(kok) { if (!en() || !kok) return; if (kok.nodeType === 3) { enMetin(kok); return; } if (kok.nodeType !== 1) return;
    var tw = d.createTreeWalker(kok, NodeFilter.SHOW_TEXT), n; while ((n = tw.nextNode())) enMetin(n);
    ENOZ.forEach(function (a) { if (kok.hasAttribute && kok.hasAttribute(a)) enOz(kok, a); [].forEach.call(kok.querySelectorAll("[" + a + "]"), function (x) { enOz(x, a); }); }); }
  var enGozcu = ("MutationObserver" in window) ? new MutationObserver(function (ml) { if (!en()) return; ml.forEach(function (m) {
    if (m.type === "characterData") enMetin(m.target); else if (m.type === "attributes") enOz(m.target, m.attributeName); else [].forEach.call(m.addedNodes, enUygula); }); }) : null;
  var baslikTr = d.title;
  function enAc() { if (d.title === baslikTr) d.title = enCevir(baslikTr); enUygula(d.body); if (enGozcu) enGozcu.observe(d.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ENOZ }); }
  function enKapat() { if (enGozcu) enGozcu.disconnect(); d.title = baslikTr;
    enDegisen.forEach(function (n) { if (n.nodeType === 3) { if (n.__rcTr != null) n.nodeValue = n.__rcTr; n.__rcTr = null; } else if (n.__rcTrA) { Object.keys(n.__rcTrA).forEach(function (a) { n.setAttribute(a, n.__rcTrA[a]); }); n.__rcTrA = null; } }); enDegisen = []; }
  function tarihKur(l) { var y = l === "en" ? "en-US" : "tr-TR"; tarihB = new Intl.DateTimeFormat(y, { day: "numeric", month: "long" }); saatB = new Intl.DateTimeFormat(y, { hour: "2-digit", minute: "2-digit" }); gunB = new Intl.DateTimeFormat(y, { day: "numeric", month: "long" }); }
  function dilUygula(l) { l = l === "en" ? "en" : "tr"; d.documentElement.lang = l;
    tarihKur(l); if (l === "en") enAc(); else enKapat();   // EN arayüz katmanı (yukarıda)
    [].forEach.call(d.querySelectorAll("[data-dil]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-dil") === l ? "true" : "false"); });
    try { localStorage.setItem("rc-dil", l); } catch (e) {}
    if (!V) return; var e = suAnki(), id = d.body.getAttribute("data-h-id");
    if (e === "projeler") projelerCiz(); else if (e === "proje") projeCiz(id); else if (e === "hizmet") hizmetCiz(id);
    if (sonKart && d.querySelector('[data-sayfa="kart"]:not([hidden])')) kartCiz(sonKart); }
  d.addEventListener("click", function (e) { var b = e.target.closest("[data-dil]"); if (b) dilUygula(b.getAttribute("data-dil")); });
  (function () { var l = "tr"; try { l = localStorage.getItem("rc-dil") || "tr"; } catch (e) {} if (l === "en") dilUygula("en"); })();
  // yeni ekran "Aktif İşler": teşhis yapılmadıysa ilk satır teşhise götürür (claude.ai "Jump back in" satırı biçimi)
  (function () { var l = d.querySelector("[data-aktif-ana-liste]"); if (!l || ss(AKIS)) return; var li = d.createElement("li"), b = d.createElement("button"); b.type = "button"; b.className = "a-son-oge"; b.setAttribute("data-git", "teshis");
    b.innerHTML = '<span class="a-son-simge"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10 6v4l2.5 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></span><span class="a-son-metin"><span class="a-son-ad">Müşteri Kaçağı Teşhisi</span><span class="a-son-alt">On beş dakikalık ücretsiz teşhisi al</span></span>';
    li.appendChild(b); l.appendChild(li); })();
  if (/[?&]teshis=1/.test(location.search)) git("teshis");   // sitedeki birincil eylemin hedefi: /m/app/?teshis=1
})();
