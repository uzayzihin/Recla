/* Ölçüm iskeleti (derin denetim #9 · 8 Eki): kaydırma derinliği · teşhis düğmesi görüldü/tıklandı (sayfa + yer) · cal.com tıklaması ·
   iletişim tıklaması · /m/app teşhis adımları. Kaynak İzi: D3O2L41m (öğr.) 02-ALTYAZI-ASR-SES.txt:2609-2616 (büyük düşüşün hemen üstü kırıktır).
   KVKK: çerez 0 · localStorage 0 · sessionStorage yalnız Clarity onay düğmesine basınca tek anahtar · form alanı değeri, bağ metni, sorgu dizesi, # 0. Alanlar izin listesinden
   (sayfa · yer · derinlik · adim · giris · tur), değerler sabit biçimde; yoldaki belirteç/kimlik "*" olur (/ret/* · /supervise/* · /app/onay/*).
   Do Not Track / Global Privacy Control açıksa hiçbir şey kaydedilmez; otomasyonlu tarayıcı (navigator.webdriver) gönderilmez.
   Uç, betik etiketinden seçilir (hesap/ayar bu dosyada yok):
     <script defer src="/assets/olcum.js"></script>                  → gönderim 0; olaylar yalnız window.__rcOlcum'a (önizleme/sınama)
     <script defer src="/assets/olcum.js" data-uc="vercel"></script> → Vercel Web Analytics özel olayı + beforeSend ile adres süzgeci
     <script defer src="/assets/olcum.js" data-uc="/api/olcum"></script> → aynı kökene sendBeacon (başka köken reddedilir)
   ?olcum=sina → gönderim 0, her olay konsola + window.__rcOlcum (webdriver altında da çalışır).
   Öznitelikler (magician ekler; hiçbiri zorunlu değil, bağlar hedefinden kendiliğinden tanınır):
     data-olay="ad"         tıklanınca "ad" olayı (ad: a-z ile başlar, a-z 0-9 _, en çok 40)
     data-olay-gorunce="ad" öğe ilk kez yarısı görününce "ad" olayı (ör. teşhis günü penceresi)
     data-clarity="<kimlik>" (betik etiketinde) Microsoft Clarity yalnız onay şeridinde Kabul sonrası; aşağıda
     data-olcum-tercih      tıklanınca onay şeridi yeniden açılır (tercihi değiştirme bağı)
     data-olay-yer="yer"    öğenin ya da atasının yer adı (yoksa: balon · menu · ust_cubuk · hero · alt_bilgi · app · govde_<yüzde>)
   Elle: window.rcOlcum("app_adim", { adim: "gun" }). Vercel özel olayında Pro planda en çok 2 özellik → her olay en çok 2 alan. */
(function () {
  var d = document, w = window, n = navigator;
  if (w.rcOlcum) return;
  var bet = d.currentScript || d.querySelector('script[src*="/assets/olcum.js"]');
  var uc = (bet && bet.getAttribute("data-uc")) || "";
  var sina = /[?&]olcum=sina(&|$)/.test(location.search);
  var dnt = n.doNotTrack === "1" || w.doNotTrack === "1" || n.globalPrivacyControl === true;
  if (dnt) { w.rcOlcum = function () {}; return; }
  var gonder = !sina && !n.webdriver;
  var kuyruk = w.__rcOlcum = w.__rcOlcum || [], sayac = 0, TAVAN = 40, bir = {};

  /* ── yol: belirteç ve kimlik taşıyan bölüm "*" olur ── */
  function yolTemiz(p) {
    p = String(p || "/").replace(/\/index\.html$/, "/").replace(/\/+$/, "") || "/";
    p = p.replace(/^\/(ret|supervise|app\/onay|robots\/hareket-log)\/.+$/, "/$1/*");
    p = p.split("/").map(function (b) { return /@|%40|\d{6}|[0-9a-f]{8}-[0-9a-f]{4}/i.test(b) || /^p-/.test(b) || (/^[A-Za-z0-9_]{12,}$/.test(b) && /\d/.test(b)) ? "*" : b; }).join("/");
    return p.slice(0, 120);
  }
  function sayfa() { return yolTemiz(location.pathname); }
  function temizAd(x) { x = String(x == null ? "" : x).toLowerCase(); return /^[a-z][a-z0-9_]{0,39}$/.test(x) ? x : ""; }
  var ALAN = { sayfa: 1, yer: 1, derinlik: 1, adim: 1, giris: 1, tur: 1 };
  function deger(a, v) {
    if (a === "sayfa") return typeof v === "string" ? yolTemiz(v) : "";
    if (a === "derinlik") return v === 25 || v === 50 || v === 75 || v === 100 ? v : "";
    return temizAd(v);
  }

  function olay(ad, veri) {
    ad = temizAd(ad); if (!ad || sayac >= TAVAN) return; sayac++;
    var v = {}, k = 0;
    for (var a in veri) if (Object.prototype.hasOwnProperty.call(veri, a) && ALAN[a] && k < 2) { var x = deger(a, veri[a]); if (x !== "") { v[a] = x; k++; } }
    kuyruk.push({ ad: ad, veri: v });
    if (sina) { try { console.info("[olcum]", ad, JSON.stringify(v)); } catch (e) {} }
    if (!gonder || !uc) return;
    if (uc === "vercel") { w.va("event", { name: ad, data: v }); return; }
    if (uc.charAt(0) === "/" && uc.charAt(1) !== "/" && n.sendBeacon) {
      try { n.sendBeacon(uc, new Blob([JSON.stringify({ ad: ad, sayfa: sayfa(), veri: v })], { type: "application/json" })); } catch (e) {}
    }
  }
  function birKez(anahtar, ad, veri) { if (bir[anahtar]) return; bir[anahtar] = 1; olay(ad, veri); }
  w.rcOlcum = function (ad, veri) { olay(ad, veri || {}); };

  if (gonder && uc === "vercel") {   // resmi düz HTML kalıbı: kuyruk işlevi + beforeSend, sonra Vercel betiği (aynı köken)
    w.va = w.va || function () { (w.vaq = w.vaq || []).push(arguments); };
    w.va("beforeSend", function (ev) {   // sayfa görüntüsü adresi de aynı süzgeçten: yol temiz, sorgu ve # yok
      try { var u = new URL(ev.url, location.origin), y = {}; for (var a in ev) y[a] = ev[a]; y.url = u.origin + yolTemiz(u.pathname); return y; } catch (e) { return null; }
    });
    var s = d.createElement("script"); s.defer = true; s.src = (bet && bet.getAttribute("data-va-yol")) || "/_vercel/insights/script.js"; d.head.appendChild(s);
  }

  /* ── yer: sayfanın hangi bölgesi ── */
  function sabit(el) { for (var e = el; e && e !== d.body; e = e.parentElement) if (w.getComputedStyle(e).position === "fixed") return true; return false; }
  function yer(el) {
    var o = el.closest("[data-olay-yer]"); if (o) return temizAd(o.getAttribute("data-olay-yer")) || "ozel";
    if (el.closest("#sohbet-dugmesi, .sohbet-dugmesi")) return "balon";
    if (el.closest("[data-m-menu], nav[aria-label='Ana menü'], .m-baglar")) return "menu";
    if (el.closest("[data-m-cubuk], .h-cubuk")) return "ust_cubuk";
    if (el.closest(".m-hero")) return "hero";
    if (el.closest("footer")) return "alt_bilgi";
    if (el.closest("[data-ekran]")) return "app";
    if (sabit(el)) return "sabit";
    var r = el.getBoundingClientRect(), h = Math.max(d.documentElement.scrollHeight, 1);
    return "govde_" + Math.min(100, Math.floor(((r.top + w.pageYOffset) / h) * 10) * 10);
  }

  /* ── bağın türü: hedefe (href) göre, sınıfa göre değil (derin denetim §9) ── */
  function tur(a) {
    var h = a.getAttribute("href") || "";
    if (/[?&]teshis=1(&|$)/.test(h) || /^\/m\/teshis\/?(#|$)/.test(h) || /^#teshis-formu$/.test(h) || /\/m\/teshis\/#teshis-formu$/.test(h)) return "teshis";
    if (/^https:\/\/cal\.com\//.test(h)) return "cal";
    if (/^tel:/.test(h)) return "tel";
    if (/^mailto:/.test(h)) return "eposta";
    return "";
  }

  /* ── tıklamalar ── */
  d.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var oz = t.closest("[data-olay]");
    if (oz) { olay(oz.getAttribute("data-olay"), { sayfa: sayfa(), yer: yer(oz) }); return; }
    var a = t.closest("a[href]");
    if (a) {
      var k = tur(a);
      if (k === "teshis") olay("teshis_tik", { sayfa: sayfa(), yer: yer(a) });
      else if (k === "cal") olay("cal_tik", { sayfa: sayfa(), yer: yer(a) });
      else if (k === "tel" || k === "eposta") olay("iletisim_tik", { sayfa: sayfa(), tur: k });
      return;
    }
    if (t.closest("[data-akis-uye]")) birKez("app_google", "app_adim", { adim: "google", giris: giris() });
    else if (t.closest("[data-akis-uyeye]")) birKez("app_uyeye", "app_adim", { adim: "basla_uyeye", giris: giris() });
    else if (t.closest('[data-akis-adim="bulgu"] [data-git="projeler"]')) birKez("app_projeler", "app_adim", { adim: "projeler", giris: giris() });
  }, true);

  d.addEventListener("submit", function (e) {   // yalnız deneme sayılır (doğrulama site betiğinde); alan değeri okunmaz
    var f = e.target; if (f && f.id === "teshis-formu") olay("teshis_form", { sayfa: sayfa(), yer: yer(f) });
  }, true);

  /* ── kaydırma derinliği: 25 · 50 · 75 · 100, her biri sayfa açılışında bir kez (uygulama kabuğunda yok: kaydırma iç kapta) ── */
  var esik = [25, 50, 75, 100], bekliyor = false, kabuk = false;
  function kaydirmaOlc() {
    bekliyor = false; if (kabuk) return;
    var el = d.documentElement, h = Math.max(el.scrollHeight, d.body ? d.body.scrollHeight : 0);
    if (h <= 0) return;
    var y = Math.min(100, Math.round(((w.pageYOffset + w.innerHeight) / h) * 100));
    for (var i = 0; i < esik.length; i++) if (y >= esik[i]) birKez("k" + esik[i], "kaydirma", { sayfa: sayfa(), derinlik: esik[i] });
  }
  w.addEventListener("scroll", function () { if (!bekliyor) { bekliyor = true; setTimeout(kaydirmaOlc, 250); } }, { passive: true });

  /* ── görünürlük: sayfa içindeki teşhis düğmesine ulaşan okur (sabit balon sayılmaz; o her ekranda görünür) + data-olay-gorunce ── */
  var io = "IntersectionObserver" in w ? new IntersectionObserver(function (girdi) {
    girdi.forEach(function (g) {
      if (!g.isIntersecting) return; var el = g.target; io.unobserve(el);
      var ad = el.getAttribute("data-olay-gorunce");
      if (ad) birKez("g_" + ad, ad, { sayfa: sayfa(), yer: yer(el) });
      else birKez("teshis_gorundu", "teshis_gorundu", { sayfa: sayfa(), yer: yer(el) });
    });
  }, { threshold: 0.5 }) : null;
  function gozle() {
    if (!io) return;
    [].forEach.call(d.querySelectorAll("a[href]"), function (a) { if (tur(a) === "teshis" && !a.closest("[hidden]") && !sabit(a)) io.observe(a); });
    [].forEach.call(d.querySelectorAll("[data-olay-gorunce]"), function (x) { io.observe(x); });
  }

  /* ── /m/app adımları: ekran · google · form (göründü) · gonderildi (bu açılışta formdan alındıya geçiş) · projeler · basla_uyeye ── */
  function giris() { return /[?&]teshis=1(&|$)/.test(location.search) ? "site" : "app"; }
  function acik(el) { return !!el && !el.closest("[hidden]"); }
  function appOlc() {
    if (acik(d.querySelector('[data-ekran="teshis"]'))) birKez("app_ekran", "app_adim", { adim: "ekran", giris: giris() });
    var form = acik(d.querySelector('[data-akis-adim="form"]')), alindi = acik(d.querySelector('[data-akis-adim="alindi"]'));
    if (form) birKez("app_form", "app_adim", { adim: "form", giris: giris() });
    if (alindi && bir.app_form && !form) birKez("app_alindi", "app_adim", { adim: "gonderildi", giris: giris() });   // oturumdan yeniden açılış sayılmaz
  }

  /* ── Microsoft Clarity: YALNIZ ziyaretçi onayından sonra (CaXfxjW8 · 02-ALTYAZI-ASR-SES.txt:599-600 · I85R6hkK :183-185 onay şeridi).
     Etiket: data-clarity="<proje kimliği>". Onay yoksa Clarity betiği eklenmez → clarity.ms isteği 0, çerez 0. Seçim yalnız bu oturumda
     (sessionStorage "rc-olcum-onay", yalnız düğmeye basınca yazılır). Kabul → form ve alanlar data-clarity-mask, sonra betik + consentv2
     (analytics granted · ad denied). Reddet → yükleme 0 (yüklüyse clarity("consent", false) çerezi siler). Şerit metni SM yazarından (METIN,
     birebir); sayfa <template data-olcum-serit> verirse o kullanılır. Şerit iki eşit düğmesiz kurulmaz. */
  var clarityYuklendi = false, CLARITY = ((bet && bet.getAttribute("data-clarity")) || "").toLowerCase(), ONAY = "rc-olcum-onay";
  var METIN = /^en/i.test(d.documentElement.lang || "")   // SM yazarı 8 Eki (copy değiştirilmez; aydınlatma /m/kvkk/)
    ? { cumle: "If you allow it, Microsoft Clarity records clicks, scrolling and sessions; if not, it stays off.", bag: "Privacy notice", kabul: "Allow", ret: "Don't allow" }
    : { cumle: "İzin verirsen Microsoft Clarity tıklama, kaydırma ve oturum kaydı tutar; vermezsen açılmaz.", bag: "Aydınlatma metni", kabul: "İzin ver", ret: "İzin verme" };
  var clarityAcik = /^[a-z0-9]{6,16}$/.test(CLARITY) && !sina && !n.webdriver && !/^\/(ret|supervise|app\/onay)(\/|$)/.test(location.pathname);
  function onayOku() { try { return sessionStorage.getItem(ONAY); } catch (e) { return null; } }
  function onayYaz(v) { try { sessionStorage.setItem(ONAY, v); } catch (e) {} }
  function clarityYukle() {
    if (clarityYuklendi) return; clarityYuklendi = true;
    [].forEach.call(d.querySelectorAll("form, input, textarea, select"), function (x) { x.setAttribute("data-clarity-mask", "True"); });
    w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
    w.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    var s = d.createElement("script"); s.async = true; s.src = "https://www.clarity.ms/tag/" + CLARITY; d.head.appendChild(s);
  }
  function seritKapat() { var s = d.getElementById("olcum-serit"); if (s && s.parentNode) s.parentNode.removeChild(s); d.body.style.paddingBottom = ""; }
  function karar(v) {
    onayYaz(v); seritKapat(); olay("olcum_onay", { sayfa: sayfa(), tur: v });
    if (v === "evet") clarityYukle(); else if (clarityYuklendi && w.clarity) w.clarity("consent", false);
  }
  function seritKur() {
    if (d.getElementById("olcum-serit")) return;
    var tp = d.querySelector("template[data-olcum-serit]"), s = d.createElement("div");
    if (tp) s.appendChild(tp.content.cloneNode(true));
    else if (METIN) {
      var p = d.createElement("p"); p.textContent = METIN.cumle + " ";
      var a = d.createElement("a"); a.href = "/m/kvkk/"; a.textContent = METIN.bag; p.appendChild(a); s.appendChild(p);
      [["evet", METIN.kabul], ["hayir", METIN.ret]].forEach(function (x) { var b = d.createElement("button"); b.type = "button"; b.setAttribute("data-olcum-onay", x[0]); b.textContent = x[1]; s.appendChild(b); });
    } else return;
    if (!s.querySelector('[data-olcum-onay="evet"]') || !s.querySelector('[data-olcum-onay="hayir"]')) return;   // iki düğme eşit şart
    s.id = "olcum-serit"; s.setAttribute("role", "region"); s.setAttribute("data-olay-yer", "olcum_serit");
    var st = d.createElement("style");
    st.textContent = "#olcum-serit{position:fixed;left:0;right:0;bottom:0;z-index:950;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:6px 16px calc(6px + env(safe-area-inset-bottom,0px));background:var(--m-fildisi-acik,#faf9f5);color:var(--m-murekkep,#141413);border-top:1px solid var(--m-cizgi-2,#14141333);font:inherit;font-size:12px;line-height:1.3}" +
      "#olcum-serit p{flex:1 1 100%;margin:0}#olcum-serit a{color:inherit;text-decoration:underline}" +
      "#olcum-serit [data-olcum-onay]{flex:1 1 0;min-height:44px;padding:0 14px;border:1px solid var(--m-murekkep,#141413);border-radius:999px;background:transparent;color:inherit;font:inherit;cursor:pointer}" +
      "@media (min-width:640px){#olcum-serit p{flex:1 1 auto}#olcum-serit [data-olcum-onay]{flex:0 0 auto}}";
    s.appendChild(st); d.body.appendChild(s);
    d.body.style.paddingBottom = s.offsetHeight + "px";   // şef 9 Eki (c): şerit açıkken sayfanın sonu şeridin altında kalmasın (kapanınca geri)
  }
  /* şef kararı 9 Eki (i): şerit ilk ekranda teşhis düğmesini örtmesin (derin denetim #1) → ilk kaydırmadan sonra; kaydırma yoksa
     sohbet düğmesiyle aynı an (load + 4.800 ms, assets/magician.js:58-62). Onaydan önce Clarity 0 kuralı değişmez. */
  function seritZamanla() {
    var bitti = false, sure = null;
    function ac() { if (bitti) return; bitti = true; clearTimeout(sure); w.removeEventListener("scroll", kay); if (onayOku() === null) seritKur(); }
    function kay() { if (w.pageYOffset > 0) ac(); }
    w.addEventListener("scroll", kay, { passive: true });
    var bekle = function () { sure = setTimeout(ac, 4800); };
    if (d.readyState === "complete") bekle(); else w.addEventListener("load", bekle);
  }
  if (clarityAcik) {
    d.addEventListener("click", function (e) {
      var t = e.target && e.target.closest && e.target.closest("[data-olcum-onay], [data-olcum-tercih]"); if (!t) return;
      if (t.hasAttribute("data-olcum-tercih")) { e.preventDefault(); seritKur(); return; }   // tercihi değiştirme bağı (alt bilgi; copy)
      karar(t.getAttribute("data-olcum-onay") === "evet" ? "evet" : "hayir");
    });
    w.rcOlcumOnay = function (v) { karar(v ? "evet" : "hayir"); };
  }

  function basla() {
    if (clarityAcik) { var o = onayOku(); if (o === "evet") clarityYukle(); else if (o !== "hayir") seritZamanla(); }
    kabuk = !!d.querySelector("[data-ekran]");
    kaydirmaOlc(); gozle();
    if (d.querySelector('[data-ekran="teshis"]') && "MutationObserver" in w) {
      appOlc();
      new MutationObserver(appOlc).observe(d.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    }
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", basla); else basla();
})();
