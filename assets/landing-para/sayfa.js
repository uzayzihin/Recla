// landing-para (landing-kaydir kopyası): menü (landing-fabrika menüsü, yanın renkleriyle) · Focus yazı adayı (iki HUD'da) · uçlara kaydırma (menü ilk satırı + Recla logosu)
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

  // ---- uçlar: 0 beyin · 1 fabrika · 2 MONEY IN (sayfa sonu) ----
  var AZ = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function D() { return Math.max(0, document.documentElement.scrollHeight - innerHeight); }
  function hangi() { return Math.round(2 * scrollY / Math.max(1, D())); } // en yakın uç
  // 2'den 0'a: hat boyunca geri sarmak yerine halkadan sapa, sapın üstünden beyne (para.js window.khDon); yoksa düz kaydırma
  function git(n) { if (n === 0 && hangi() === 2 && window.khDon && window.khDon()) return; scrollTo({ top: D() * n / 2, behavior: AZ ? "auto" : "smooth" }); }
  window.khGit = git;

  // ---- menü: tek panel; açılırken bulunulan yanın renklerini alır (beyin → beyin renkleri, fabrika ve MONEY IN → fabrika renkleri) ----
  var m = document.getElementById("kh-menu"), p = document.getElementById("lp-panel"), kap = document.getElementById("kh-kapat");
  var dug = ["kh-menu-b", "kh-menu-f", "kh-menu-p"].map(function (i) { return document.getElementById(i); }), son = null;
  function menu(ac) {
    if (ac) { var h = hangi(); m.className = h === 0 ? "kh-b" : "kh-f"; son = dug[h]; }
    p.hidden = !ac; kap.hidden = !ac;
    dug.forEach(function (d) { d.setAttribute("aria-expanded", ac ? "true" : "false"); });
    K.style.overflow = ac ? "hidden" : "";
    if (!ac && son) son.focus({ preventScroll: true });
  }
  dug.forEach(function (d) { d.addEventListener("click", function () { menu(p.hidden); }); });
  kap.addEventListener("click", function () { menu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !p.hidden) menu(false); });
  document.querySelectorAll("#lp-panel [data-uc]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); menu(false); git(+a.dataset.uc); });
  });
  window.lpMenu = menu;
  // ---- Recla logosu: bir sonraki uca (2'den sonra 0); yeni sekme/uzun basma için href="/" kalır ----
  function logo(el, n) {
    if (!el) return;
    el.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); git(n); });
  }
  logo($("#kh-b a.sb-marka"), 1); logo($(".kh-f a.marka"), 2); logo($("#kh-p a.sb-marka"), 0);
})();
