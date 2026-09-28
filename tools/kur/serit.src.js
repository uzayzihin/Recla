/* Prototip şeridi · birleşik prototip (fiş 20260928-1655) + Recla Beyni etiketi (fiş 20260928-1825) · YALNIZ PROTOTİP
   Her sayfanın tepesinde: PROTOTİP · sürüm <sha> · <saat> · Gezin (her yere 2 tık) · palet · tema.
   Kaynak: tools/kur/serit.src.js → kur_birlesik.py veriyi gömer → /prototip/serit.js */
(function () {
  var V = __VERI__;
  if (window.__rcSerit) return; window.__rcSerit = 1;
  var d = document, kok = d.documentElement, burada = norm(location.pathname), app = burada === "/app" || burada === "/pb", pb = burada === "/pb" || burada.indexOf("/pb/") === 0;

  function norm(y) { y = (y || "/").replace(/\.html$/, "").replace(/\/index$/, ""); if (y.length > 1) y = y.replace(/\/$/, ""); return y || "/"; }
  function el(t, a, c) { var e = d.createElement(t); for (var k in a || {}) { if (k === "text") e.textContent = a[k]; else e.setAttribute(k, a[k]); } (c || []).forEach(function (x) { if (x) e.appendChild(x); }); return e; }
  function oku() { try { return JSON.parse(localStorage.getItem("rc-proto") || "{}") || {}; } catch (e) { return {}; } }
  var q = new URLSearchParams(location.search), L = oku();
  var pal = (q.has("palet") ? q.get("palet") : L.palet || "").toLowerCase(), tem = (q.has("tema") ? q.get("tema") : L.tema || "").toLowerCase();
  if (!/^p[0-4]$/.test(pal)) pal = ""; if (tem !== "acik" && tem !== "koyu") tem = "";

  var css = [
    "#rc-serit{position:sticky;top:0;z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;box-sizing:border-box;width:100%;min-height:40px;padding:4px 12px;background:#111113;color:#F5F5F7;font:500 12.5px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;letter-spacing:0;border-bottom:1px solid #2C2C2E}",
    "#rc-serit *{box-sizing:border-box;font:inherit;letter-spacing:0}",
    "#rc-serit .rc-e{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#rc-serit .rc-e b{font-weight:700;background:#FF0033;color:#fff;border-radius:4px;padding:2px 6px;font-size:11px;letter-spacing:.04em}",
    "#rc-serit .rc-beyin{flex:none;font-weight:700;font-size:11px;letter-spacing:.04em;color:#0B0B0A;background:#34C759;border-radius:4px;padding:2px 6px;text-decoration:none}",
    "#rc-serit code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#fff}",
    "#rc-serit .rc-s{color:#A1A1A8}",
    "#rc-serit .rc-d{display:flex;align-items:center;gap:6px;flex:0 0 auto;margin-left:auto}",
    "#rc-serit button,#rc-serit select{min-height:32px;border-radius:8px;border:1px solid #3A3A3C;background:#1C1C1E;color:#F5F5F7;padding:0 10px;cursor:pointer}",
    "#rc-serit button{font-weight:600;background:#F5F5F7;color:#111113;border-color:#F5F5F7}",
    "#rc-serit select{padding:0 6px;max-width:112px}",
    "#rc-serit :focus-visible,#rc-harita :focus-visible{outline:2px solid #FF0033;outline-offset:2px}",
    "#rc-serit .rc-gizli{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "@media (max-width:520px){#rc-serit .rc-uzun{display:none}#rc-serit{padding:4px 10px;gap:6px}#rc-serit select{max-width:74px}}",
    // Recla Beyni (fiş 20260928-1825): yükseklik genişlikten bağımsız iki değer (geniş 1 satır · dar 2 satır) → baş gözlemcisinin yer tutucusu (41/64 px) birebir tutar
    "@media (min-width:521px){#rc-serit{flex-wrap:nowrap}}", "@media (max-width:520px){#rc-serit .rc-e{flex:1 1 100%}}",
    "#rc-harita{position:fixed;inset:0;z-index:2147483600;overflow:auto;-webkit-overflow-scrolling:touch;background:#FFFFFF;color:#161618;font:15px/1.35 -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;letter-spacing:0;text-align:left}",
    "#rc-harita[hidden]{display:none}",
    "#rc-harita *{box-sizing:border-box;letter-spacing:0}",
    "#rc-harita .rc-bas{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:12px 16px;background:inherit;border-bottom:1px solid rgba(0,0,0,.1)}",
    "#rc-harita h2{margin:0;font-size:17px;font-weight:700;flex:1 1 auto}",
    "#rc-harita input{flex:1 1 220px;min-height:40px;border-radius:10px;border:1px solid rgba(0,0,0,.18);padding:0 12px;font:inherit;background:transparent;color:inherit}",
    "#rc-harita .rc-kapat{min-height:40px;border-radius:10px;border:0;background:#161618;color:#fff;font:600 15px/1 inherit;padding:0 16px;cursor:pointer}",
    "#rc-harita .rc-kaynak{padding:8px 16px 0;color:#56565C;font-size:13px}",
    "#rc-harita section{padding:8px 16px 4px;max-width:1280px}",
    "#rc-harita h3{margin:14px 0 6px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:#56565C}",
    "#rc-harita h4{margin:10px 0 4px;font-size:14px;font-weight:600}",
    "#rc-harita ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:2px 12px}",
    "#rc-harita li a{display:flex;align-items:center;min-height:36px;padding:4px 8px;border-radius:8px;color:inherit;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#rc-harita li a:hover{background:rgba(0,0,0,.06)}",
    "#rc-harita li a[aria-current]{background:#161618;color:#fff;font-weight:600}",
    "#rc-harita li a small{margin-left:auto;padding-left:8px;color:#8E8E93;font-size:12px}",
    "#rc-harita .rc-yolda{color:#56565C;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 10px}",
    "#rc-harita .rc-yolda span{white-space:nowrap}",
    "@media (prefers-color-scheme:dark){#rc-harita{background:#111113;color:#F5F5F7}#rc-harita .rc-bas{border-color:rgba(255,255,255,.12)}#rc-harita input{border-color:rgba(255,255,255,.2)}#rc-harita .rc-kapat{background:#F5F5F7;color:#111113}#rc-harita .rc-kaynak,#rc-harita h3,#rc-harita .rc-yolda{color:#A1A1A8}#rc-harita li a:hover{background:rgba(255,255,255,.08)}#rc-harita li a[aria-current]{background:#F5F5F7;color:#111113}}",
    "html.rc-var .dil{top:calc(10px + var(--rc-h,40px) + env(safe-area-inset-top,0px))}",
    "html.rc-app body{display:flex;flex-direction:column}html.rc-app #kok{flex:1 1 auto;min-height:0;height:auto}html.rc-app #rc-serit{position:relative}",
    "@media (min-width:640px) and (min-height:700px){html.rc-app .cihaz{height:min(852px,calc(100vh - 48px - var(--rc-h,40px)))}}"
  ].join("\n");

  function secici(ad, etiket, liste, deger) {
    var s = el("select", {"aria-label": etiket, id: "rc-" + ad});
    liste.forEach(function (x) { var o = el("option", {value: x[0], text: x[1]}); if (x[0] === deger) o.selected = true; s.appendChild(o); });
    s.addEventListener("change", function () {
      var u = new URL(location.href); u.searchParams.set("palet", d.getElementById("rc-palet").value); u.searchParams.set("tema", d.getElementById("rc-tema").value);
      try { localStorage.setItem("rc-proto", JSON.stringify({palet: d.getElementById("rc-palet").value, tema: d.getElementById("rc-tema").value})); } catch (e) {}
      location.replace(u.toString());
    });
    return s;
  }

  function bag(ad, href, not) {
    var a = el("a", {href: href}); a.appendChild(d.createTextNode(ad)); if (not) a.appendChild(el("small", {text: not}));
    var y = href.split("#")[0].split("?")[0];
    if (norm(y) === burada && (!app || ("#" + (location.hash.slice(1).split("-").filter(function (x) { return x !== "ff" && x !== "mevcut"; }).join("-") || "a")) === "#" + (href.split("#")[1] || ""))) a.setAttribute("aria-current", "page");
    if (app && norm(y) === burada) a.addEventListener("click", function (e) { e.preventDefault(); history.replaceState(null, "", href); location.reload(); });
    return el("li", {}, [a]);
  }

  function harita() {
    var H = V.harita, n = H.site.length, ic = [];
    var bas = el("div", {"class": "rc-bas"}, [el("h2", {id: "rc-harita-bas", text: "Her yer · tek adres"}),
      el("input", {type: "search", placeholder: "Sayfa ara", "aria-label": "Sayfa ara", id: "rc-ara"}),
      el("button", {type: "button", "class": "rc-kapat", "data-rc-kapat": "", text: "Kapat"})]);
    var k = V.surum;
    ic.push(bas, el("div", {"class": "rc-kaynak", text: "Sürüm " + k.sha + " · " + k.saat + " · site " + k.kaynak.site + " · /app " + k.kaynak.app + " · " + k.kaynak.palet + (k.kaynak.beyin ? " · " + k.kaynak.beyin : "") + " · bu sayfa " + burada}));
    var s1 = el("section", {}, [el("h3", {text: "recla.app · " + H.site.length + " sayfa"}), el("ul", {}, H.site.map(function (x) { return bag(x[0], x[1], x[1] === "/" ? "/" : null); }))]);
    var s2 = el("section", {}, [el("h3", {text: "/app · Prototip 4"})]);
    H.app.forEach(function (g) { n += g[1].length; s2.appendChild(el("h4", {text: g[0]})); s2.appendChild(el("ul", {}, g[1].map(function (x) { return bag(x[0], "/app#" + x[1]); }))); });
    var s3 = el("section", {}, [el("h3", {text: "Müşteri sayfaları"})]);
    H.musteri.forEach(function (m) { n += m[1].length; s3.appendChild(el("h4", {text: m[0]})); s3.appendChild(el("ul", {}, m[1].map(function (x) { return bag(x[0], x[1], x[1]); }))); });
    var s4 = el("section", {}, [el("h3", {text: "Yolda · portal standardı (" + H.yolda.length + " sayfa, henüz yok; bağlantı değil)"}),
      el("div", {"class": "rc-yolda"}, H.yolda.map(function (t) { return el("span", {text: t}); }))]);
    var s5 = null;
    if (H.pb) {
      s5 = el("section", {}, [el("h3", {text: "PB · /app Recla Beyni tasarım diliyle (P4 akışları)"}), el("ul", {}, [bag("Karşılaştırma · en eski · mevcut · P3 · P4 · PB", H.pb.kars, H.pb.kars)])]);
      H.pb.gruplar.forEach(function (g) { n += g[1].length; s5.appendChild(el("h4", {text: "PB · " + g[0]})); s5.appendChild(el("ul", {}, g[1].map(function (x) { return bag(x[0], "/pb#" + x[1]); }))); });
      n += 1;
    }
    ic.push(s1, s2, s5, s3, s4);
    var p = el("div", {id: "rc-harita", role: "dialog", "aria-modal": "true", "aria-labelledby": "rc-harita-bas", hidden: ""}, ic);
    p.querySelector("#rc-harita-bas").textContent = "Her yer · " + n + " ekran";
    return p;
  }

  function kur() {
    if (d.getElementById("rc-serit")) return;
    d.head.appendChild(el("style", {id: "rc-serit-css", text: css}));
    kok.classList.add("rc-var"); if (app) kok.classList.add("rc-app");
    var dg = el("button", {type: "button", "aria-expanded": "false", "aria-controls": "rc-harita", "data-rc-gezin": "", text: "Gezin"});
    var serit = el("div", {id: "rc-serit", role: "region", "aria-label": "Prototip şeridi"}, [
      el("span", {"class": "rc-e"}, [el("b", {text: "PROTOTİP"}), el("a", {"class": "rc-beyin", href: "/beyin", title: "Recla Beyni: tasarım dili her sayfada", text: "RECLA BEYNİ"}), pb ? el("a", {"class": "rc-beyin rc-pb", href: "/pb/karsilastirma", title: "PB: /app Recla Beyni tasarım diliyle · karşılaştırma", text: "PB"}) : null, el("span", {"class": "rc-uzun rc-s", text: "sürüm"}), el("code", {text: V.surum.sha}), el("span", {"class": "rc-s", text: "· " + V.surum.saat})]),
      el("span", {"class": "rc-d"}, [dg,
        secici("palet", "Palet", [["", "Palet: taban"], ["p0", "P0 mevcut"], ["p1", "P1 kurbağa"], ["p2", "P2 güven"], ["p3", "P3 enerji"], ["p4", "P4 #FF0033"]], pal),
        secici("tema", "Tema", [["", "Tema: cihaz"], ["acik", "Açık"], ["koyu", "Koyu"]], tem)])]);
    var yer = d.getElementById("rc-serit-yer"); // Recla Beyni baş gözlemcisinin yer tutucusu (ilk boyamadan önce): şerit onun yerine geçer, kayma 0
    if (yer) yer.parentNode.replaceChild(serit, yer); else d.body.insertBefore(serit, d.body.firstChild);
    var p = harita(); d.body.appendChild(p);
    var ara = p.querySelector("#rc-ara");
    function ac(x) {
      if (x) { p.removeAttribute("hidden"); dg.setAttribute("aria-expanded", "true"); setTimeout(function () { var c = p.querySelector("a[aria-current]"); if (c) c.scrollIntoView({block: "center"}); ara.focus({preventScroll: true}); }, 0); }
      else { p.setAttribute("hidden", ""); dg.setAttribute("aria-expanded", "false"); dg.focus(); }
    }
    dg.addEventListener("click", function () { ac(p.hasAttribute("hidden")); });
    p.addEventListener("click", function (e) { if (e.target.closest("[data-rc-kapat]")) ac(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !p.hasAttribute("hidden")) { e.stopPropagation(); ac(false); } }, true);
    ara.addEventListener("input", function () {
      var t = ara.value.toLocaleLowerCase("tr");
      p.querySelectorAll("li").forEach(function (li) { li.hidden = t && li.textContent.toLocaleLowerCase("tr").indexOf(t) < 0 && li.firstChild.getAttribute("href").indexOf(t) < 0; });
    });
    // dar gövdeli sayfada (ör. yasal 680 px) şerit yine ekran boyu: sol/üst boşluğu geri al
    function yuk() {
      serit.style.marginLeft = serit.style.marginTop = serit.style.width = "";
      var r = serit.getBoundingClientRect(), W = kok.clientWidth, t = r.top + scrollY;
      if (Math.abs(r.left) > .5 || Math.abs(r.width - W) > .5) { serit.style.marginLeft = (-r.left) + "px"; serit.style.width = W + "px"; }
      if (t > .5) serit.style.marginTop = (-t) + "px";
      kok.style.setProperty("--rc-h", serit.offsetHeight + "px");
    }
    yuk(); addEventListener("resize", yuk);
  }
  if (d.body) kur(); else d.addEventListener("DOMContentLoaded", kur);
})();
