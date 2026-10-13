// landing-kaydir: menü (landing-fabrika menüsü, yanın renkleriyle) · Focus yazı adayı (iki HUD'da) · uçlara kaydırma (menü ilk satırı + Recla logosu)
(function () {
  "use strict";
  var K = document.documentElement;
  function $(s) { return document.querySelector(s); }
  // ---- yazı adayı: landing-fabrika / landing-beyin-kaymaz betiğinin aynısı, iki kapsamda birden ----
  var A = JSON.parse(document.getElementById("lp-aday").textContent), ilk = {};
  function yaz(el, t, k) { if (!el) return; if (!(k in ilk)) ilk[k] = el.innerHTML; el.innerHTML = t == null ? ilk[k] : t; }
  function bol(t) { var m = String(t).match(/^(\S+)\s*(.*)$/); return m ? "<b>" + m[1] + "</b> " + m[2] : t; }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function uygula(id) {
    var a = null; A.forEach(function (x) { if (x.id === id) a = x; });
    var f = a && a.f;
    yaz($(".kh-f header.ust h1"), f ? esc(f.h1) : null, "f.h1");
    var s = document.querySelectorAll(".kh-f header.ust .ozet:not(.yur) > span");
    for (var i = 0; i < s.length; i++) { var ic = s[i].querySelector("i"); yaz(s[i], f ? (ic ? ic.outerHTML : "") + bol(esc(f.ozet[i] || "")) : null, "f.oz" + i); }
    yaz($(".kh-f header.ust .ozet.yur"), f ? esc(f.ozet2) : null, "f.ozy"); yaz($(".kh-f .lp-cta"), f ? esc(f.tus) + " →" : null, "f.tus");
    var b = a && a.b;
    yaz($(".kh-b .lp-ust"), b ? esc(b.ust) : null, "b.ust"); yaz($(".kh-b .lp-baslik"), b ? esc(b.buyuk) : null, "b.buyuk"); yaz($(".kh-b h1.lp-birim"), b ? esc(b.birim) : null, "b.birim");
    yaz($("#lp-alt"), b ? esc(b.aciklama) : null, "b.acik"); yaz($(".kh-b .lp-cta"), b ? esc(b.tus) : null, "b.tus");
    document.querySelectorAll("[data-aday]").forEach(function (d) { d.setAttribute("aria-pressed", d.dataset.aday === (id || "0") ? "true" : "false"); });
    try { var u = new URL(location.href); id ? u.searchParams.set("a", id) : u.searchParams.delete("a"); history.replaceState(null, "", u); } catch (e) {}
  }
  var sec = document.getElementById("lp-adaylar");
  if (sec) {
    var h = '<button type="button" data-aday="0">Bugünkü</button>';
    A.forEach(function (x) { h += '<button type="button" data-aday="' + x.id + '">' + x.id + (x.durum === "kanıtlı" ? " · kanıtlı" : "") + "</button>"; });
    sec.innerHTML = h;
    sec.addEventListener("click", function (e) { var d = e.target.closest("[data-aday]"); if (d) uygula(d.dataset.aday === "0" ? null : d.dataset.aday); });
  }
  uygula(new URLSearchParams(location.search).get("a")); window.lpAday = uygula;

  // ---- uçlar: 0 beyin · sayfa sonu fabrika ----
  var AZ = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function uc() { return Math.max(0, document.documentElement.scrollHeight - innerHeight); }
  function beyinde() { return scrollY < uc() / 2; }
  function git(fabrika) { scrollTo({ top: fabrika ? uc() : 0, behavior: AZ ? "auto" : "smooth" }); }
  window.khGit = git;

  // ---- menü: tek panel; açılırken bulunulan yanın renklerini alır ----
  var m = document.getElementById("kh-menu"), p = document.getElementById("lp-panel"), kap = document.getElementById("kh-kapat"), gec = document.getElementById("kh-gec");
  var dB = document.getElementById("kh-menu-b"), dF = document.getElementById("kh-menu-f"), son = null;
  function menu(ac) {
    if (ac) {
      var b = beyinde(); m.className = b ? "kh-b" : "kh-f";
      gec.textContent = b ? "Recla Fabrikası" : "Recla Beyni";
      son = b ? dB : dF;
    }
    p.hidden = !ac; kap.hidden = !ac;
    [dB, dF].forEach(function (d) { d.setAttribute("aria-expanded", ac ? "true" : "false"); });
    K.style.overflow = ac ? "hidden" : "";
    if (!ac && son) son.focus({ preventScroll: true });
  }
  dB.addEventListener("click", function () { menu(p.hidden); });
  dF.addEventListener("click", function () { menu(p.hidden); });
  kap.addEventListener("click", function () { menu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !p.hidden) menu(false); });
  gec.addEventListener("click", function (e) { e.preventDefault(); var b = beyinde(); menu(false); git(b); });
  window.lpMenu = menu;
  // ---- Recla logosu: öteki uca (yeni sekme/uzun basma için href="/" kalır) ----
  function logo(el, fabrika) {
    if (!el) return;
    el.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); git(fabrika); });
  }
  logo($(".kh-b a.sb-marka"), true); logo($(".kh-f a.marka"), false);
})();
