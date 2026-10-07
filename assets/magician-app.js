/* Magician K5 · ADIM 4 · /m/app/ davranışı (claude.ai mobil web kabuğu; ölçü: adim0/oturumlu + paket notları ADIM0-TEKNOLOJI §d).
   Çekmece: tam genişlik, translateX .3s (.165,.84,.44,1), örtü yok · alttan açılan sayfalar: .3s (0,0,.2,1), Esc / dışarı dokun kapatır
   · klavye: visualViewport yüksekliği → --a-vvh (referans: interactive-widget=resizes-content + visualViewport dinleyicisi)
   · yazı kutusu: boşken gönder pasif; gönderince kullanıcı balonu sohbete eklenir (robot cevabı uydurulmaz). */
(function () {
  var d = document, k = d.documentElement;
  var tema = new URLSearchParams(location.search).get("tema");
  if (tema === "koyu" || tema === "acik") k.setAttribute("data-tema", tema);

  /* klavye: görünür alan yüksekliği */
  var vv = window.visualViewport;
  var vvYaz = function () { k.style.setProperty("--a-vvh", (vv ? vv.height : innerHeight) + "px"); };
  if (vv) { vv.addEventListener("resize", function () { requestAnimationFrame(vvYaz); }); vv.addEventListener("scroll", function () { requestAnimationFrame(vvYaz); }); }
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
  function cekmeceAc() { sonOdak = d.activeElement; cekmece.classList.add("a-acik"); var a = cekmece.querySelector("[data-cekmece-kapat]"); setTimeout(function () { if (a) a.focus({ preventScroll: true }); }, 50); }
  function cekmeceKapat() { if (!cekmece.classList.contains("a-acik")) return; cekmece.classList.remove("a-acik"); if (sonOdak && sonOdak.focus) sonOdak.focus({ preventScroll: true }); }
  d.addEventListener("click", function (e) {
    var t = e.target.closest("[data-cekmece-ac]"); if (t) { cekmeceAc(); return; }
    t = e.target.closest("[data-cekmece-kapat]"); if (t) { cekmeceKapat(); return; }
    t = e.target.closest("[data-git]"); if (t) { git(t.getAttribute("data-git"), t.getAttribute("data-robot")); return; }
    t = e.target.closest("[data-komut]"); if (t) { gonder(t.getAttribute("data-komut")); return; }
    t = e.target.closest("[data-sayfa-ac]"); if (t) { sayfaAc(t.getAttribute("data-sayfa-ac")); return; }
    t = e.target.closest("[data-sayfa-kapat]"); if (t) { sayfaKapat(); return; }
    t = e.target.closest("[data-robot-sec]"); if (t) { robotSec(t.getAttribute("data-robot-sec")); sayfaKapat(); return; }
    t = e.target.closest(".a-sayfa .a-sayfa-satir"); if (t) { sayfaKapat(); return; }
    if (!masaustu.matches && cekmece.classList.contains("a-acik") && e.target.closest(".a-cekmece .a-satir")) cekmeceKapat();
  });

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
    b.className = "a-balon"; b.textContent = metin; m.appendChild(b); m.scrollTop = m.scrollHeight;
    var son = d.querySelector("[data-son-sohbetler]");
    if (son && !son.querySelector('[data-metin="' + CSS.escape(metin) + '"]')) {
      var s = d.createElement("button"); s.type = "button"; s.className = "a-satir a-satir-yalin"; s.setAttribute("data-git", "sohbet"); s.setAttribute("data-metin", metin);
      var ad = d.createElement("span"); ad.className = "a-satir-ad"; ad.textContent = metin; s.appendChild(ad); son.insertBefore(s, son.firstChild);
    }
  }
  [].forEach.call(d.querySelectorAll("[data-kutu]"), function (f) {
    var y = f.querySelector("[data-yazi]"), g = f.querySelector(".a-gonder");
    var boy = function () { y.style.height = "auto"; y.style.height = Math.min(y.scrollHeight, innerHeight * 0.4) + "px"; g.disabled = !y.value.trim(); };
    y.addEventListener("input", boy);
    y.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && masaustu.matches) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener("submit", function (e) { e.preventDefault(); var v = y.value; y.value = ""; boy(); gonder(v); });
  });
})();
