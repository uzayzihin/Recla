/* Magician K5 · mobil menü (anthropic yöntemi: tam ekran panel, açıkken gövde kaydırma kilidi, Esc kapatır,
   odak panelde döner). Ayrıntı: tools/kur/kur_magician.py başı. */
(function () {
  var d = document, k = d.documentElement;
  var ac = d.querySelector("[data-m-ac]"), menu = d.querySelector("[data-m-menu]");
  if (!ac || !menu) return;
  function kapat(odakGeri) {
    menu.hidden = true; ac.setAttribute("aria-expanded", "false");
    k.classList.remove("m-kilit"); ac.classList.remove("m-menu-acik");
    if (odakGeri) ac.focus();
  }
  function acKapat() {
    if (menu.hidden) {
      menu.hidden = false; ac.setAttribute("aria-expanded", "true");
      k.classList.add("m-kilit"); ac.classList.add("m-menu-acik");
      var ilk = menu.querySelector("a,button"); if (ilk) ilk.focus({ preventScroll: true });
    } else kapat(true);
  }
  ac.addEventListener("click", acKapat);
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) kapat(true); });
  menu.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a) kapat(false); });
  // 992 ve üstünde menü yok: genişleyince açık kalmasın
  var mq = window.matchMedia("(min-width: 992px)");
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function (e) { if (e.matches) kapat(false); });
})();
