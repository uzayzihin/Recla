/* Recla tek dil · ortak davranış: menü düğmesi ve paneli (ana sayfanın paneli), kayınca üst satır camı.
   Sayfada beklenen işaret: <button class="rd-menu-d" aria-controls="rd-menu"> + <nav class="rd-menu" id="rd-menu" hidden>.
   Panelin ilk içeriği sayfada durur (ana sayfanın bağlantı listesi); boşta bir kez ana sayfanın tam paneli alınır
   (panel data-yerel taşıyorsa alınmaz: iş ortağı portalı kendi listesiyle kalır). */
(function () {
  var d = document, k = d.documentElement;
  var dug = d.querySelector(".rd-menu-d"), pan = d.getElementById("rd-menu");
  var AC = '<path d="M2 5h14M2 9h14M2 13h14"/>', KP = '<path d="M4 4l10 10M14 4L4 14"/>';

  var kay = function () { k.classList.toggle("rd-kaydi", (window.scrollY || 0) > 8); };
  window.addEventListener("scroll", kay, { passive: true }); kay();

  if (!dug || !pan) return;
  function ac(a) {
    pan.hidden = !a; k.classList.toggle("rd-menu-acik", a);
    if (a) { try { pan.focus({ preventScroll: true }); } catch (e) {} }
    dug.setAttribute("aria-expanded", a ? "true" : "false");
    dug.setAttribute("aria-label", a ? "Kapat" : "Menü");
    var s = dug.querySelector("svg"); if (s) s.innerHTML = a ? KP : AC;
  }
  dug.addEventListener("click", function () { al(); ac(pan.hidden); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pan.hidden) { ac(false); dug.focus(); } });
  pan.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) ac(false); });
  window.rdMenu = ac;

  var alindi = false, yerel = pan.hasAttribute("data-rd-yerel") || pan.hasAttribute("data-yerel");
  /* iş ortağı paneli kendi listesiyle kalır; üstüne ana sayfa panelinin durum satırı gelir (aynı kalıp: başlık · durum · liste).
     Satır bağlantı değildir: panelin bağlantıları sayfanın kendi listesidir */
  if (yerel && !pan.querySelector(".lp-panel-cip")) {
    var bas = pan.querySelector("h2"), sat = d.createElement("p");
    sat.className = "lp-panel-cip"; sat.hidden = true;
    sat.innerHTML = '<span class="sb-durum lp-durum-bag" data-hal="yukleniyor"><i></i><span role="status"></span></span>';
    if (bas) bas.insertAdjacentElement("afterend", sat); else pan.insertBefore(sat, pan.firstChild);
    var dol = function () { durum(sat); };
    if ("requestIdleCallback" in window) requestIdleCallback(dol, { timeout: 4000 }); else setTimeout(dol, 2000);
  }
  function al() {
    if (alindi || yerel || !window.fetch || !window.DOMParser) return; alindi = true;   /* data-rd-yerel · data-yerel: panel sayfanın kendi listesi (iş ortağı sayfası) */
    fetch("/", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (h) {
      var p = new DOMParser().parseFromString(h, "text/html").getElementById("lp-panel"); if (!p) return;
      p.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id"); });
      var cip = p.querySelector(".lp-panel-cip"); if (cip) cip.hidden = true;
      pan.innerHTML = p.innerHTML;
      durum(pan.querySelector(".lp-panel-cip"));
    }).catch(function () { alindi = false; });
  }
  /* durum rozeti: ana sayfanın kuralı (son yazım 20 dk içindeyse canlı); kayıt okunamazsa rozet görünmez */
  function durum(kap) {
    if (!kap || !window.fetch) return;
    var cip = kap.querySelector(".lp-durum-bag"), y = cip && cip.querySelector("span"); if (!y) return;
    fetch("/robots/hareket.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }).then(function (v) {
      var t = v && v.son_yazim ? Date.parse(v.son_yazim) : NaN; if (isNaN(t)) return;
      var dk = (Date.now() - t) / 60000, canli = dk <= 20;
      var once = dk < 1 ? "az önce" : dk < 60 ? Math.round(dk) + " dk önce" : dk < 2880 ? Math.round(dk / 60) + " sa önce" : Math.round(dk / 1440) + " gün önce";
      cip.setAttribute("data-hal", canli ? "canli" : "durdu");
      y.textContent = (canli ? "canlı · son yazım " : "akış durdu · son yazım ") + once;
      kap.hidden = false;
    }).catch(function () {});
  }
  if ("requestIdleCallback" in window) requestIdleCallback(al, { timeout: 4000 }); else setTimeout(al, 2000);
})();
