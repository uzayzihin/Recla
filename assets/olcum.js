/* Ölçüm iskeleti (derin denetim #9 · 8 Eki): kaydırma derinliği · teşhis düğmesi görüldü/tıklandı (sayfa + yer) · cal.com tıklaması ·
   iletişim tıklaması · /m/app teşhis adımları. Kaynak İzi: D3O2L41m (öğr.) 02-ALTYAZI-ASR-SES.txt:2609-2616 (düşüşün üstü kırıktır) ·
   rapor: $/Bilinc/orkestra/plan-anlik/20261008-OLCUM-ISKELET-SONUC.md.
   KVKK: çerez 0 · localStorage/sessionStorage 0 · form alanı değeri, bağ metni, sorgu dizesi, adres parçası (#) 0; yalnız yol + sabit adlar.
   Do Not Track / Global Privacy Control açıksa hiçbir şey kaydedilmez; otomasyonlu tarayıcı (navigator.webdriver) gönderilmez.
   Uç, betik etiketinden seçilir (hesap/ayar bu dosyada yok):
     <script defer src="/assets/olcum.js"></script>                  → gönderim 0; olaylar yalnız window.__rcOlcum'a (önizleme/sınama)
     <script defer src="/assets/olcum.js" data-uc="vercel"></script> → Vercel Web Analytics özel olayı (proje panelinde Analytics → Enable sonrası)
     <script defer src="/assets/olcum.js" data-uc="/api/olcum"></script> → aynı kökene sendBeacon (ileride kendi ucumuz; başka köken reddedilir)
   ?olcum=sina → gönderim 0, her olay konsola + window.__rcOlcum (webdriver altında da çalışır).
   Öznitelikler (sayfaya magician ekler; hiçbiri zorunlu değil, bağlar hedefinden kendiliğinden tanınır):
     data-olay="ad"         tıklanınca "ad" olayı (ad: a-z 0-9 _ , en çok 40)
     data-olay-gorunce="ad" öğe ilk kez yarısı görününce "ad" olayı (ör. teşhis günü penceresi)
     data-olay-yer="yer"    öğenin ya da atasının yer adı (yoksa: menu · ust_cubuk · hero · alt_bilgi · app · govde_<yüzde>)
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

  function sayfa() {
    var p = location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "");
    return (p || "/").slice(0, 120);
  }
  function temizAd(x) { x = String(x || "").toLowerCase(); return /^[a-z0-9_]{1,40}$/.test(x) ? x : ""; }
  function deger(v) { return typeof v === "number" || typeof v === "boolean" ? v : String(v == null ? "" : v).slice(0, 120); }

  function olay(ad, veri) {
    ad = temizAd(ad); if (!ad || sayac >= TAVAN) return; sayac++;
    var v = {}, k = 0;
    for (var a in veri) if (Object.prototype.hasOwnProperty.call(veri, a) && k < 2) { v[a] = deger(veri[a]); k++; }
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

  if (gonder && uc === "vercel") {   // resmi düz HTML kalıbı: önce kuyruk işlevi, sonra Vercel betiği (aynı köken)
    w.va = w.va || function () { (w.vaq = w.vaq || []).push(arguments); };
    var s = d.createElement("script"); s.defer = true; s.src = (bet && bet.getAttribute("data-va-yol")) || "/_vercel/insights/script.js"; d.head.appendChild(s);
  }

  /* ── yer: sayfanın hangi bölgesi ── */
  function yer(el) {
    var o = el.closest("[data-olay-yer]"); if (o) return temizAd(o.getAttribute("data-olay-yer")) || "ozel";
    if (el.closest("[data-m-menu], nav[aria-label='Ana menü'], .m-baglar")) return "menu";
    if (el.closest("[data-m-cubuk], .h-cubuk")) return "ust_cubuk";
    if (el.closest(".m-hero")) return "hero";
    if (el.closest("footer")) return "alt_bilgi";
    if (el.closest("[data-ekran]")) return "app";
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

  /* ── kaydırma derinliği: 25 · 50 · 75 · 100, her biri sayfa açılışında bir kez ── */
  var esik = [25, 50, 75, 100], bekliyor = false;
  function kaydirmaOlc() {
    bekliyor = false;
    var el = d.documentElement, h = Math.max(el.scrollHeight, d.body ? d.body.scrollHeight : 0);
    if (h <= 0) return;
    var y = Math.min(100, Math.round(((w.pageYOffset + w.innerHeight) / h) * 100));
    for (var i = 0; i < esik.length; i++) if (y >= esik[i]) birKez("k" + esik[i], "kaydirma", { sayfa: sayfa(), derinlik: esik[i] });
  }
  w.addEventListener("scroll", function () { if (!bekliyor) { bekliyor = true; setTimeout(kaydirmaOlc, 250); } }, { passive: true });

  /* ── görünürlük: teşhis düğmesine ulaşan okur (ilk görülen düğmenin yeri) + data-olay-gorunce ── */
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
    [].forEach.call(d.querySelectorAll("a[href]"), function (a) { if (tur(a) === "teshis" && !a.closest("[hidden]")) io.observe(a); });
    [].forEach.call(d.querySelectorAll("[data-olay-gorunce]"), function (x) { io.observe(x); });
  }

  /* ── /m/app adımları: ekran (teşhis açıldı) · google · form göründü · gonderildi · projeler · basla_uyeye ── */
  function giris() { return /[?&]teshis=1(&|$)/.test(location.search) ? "site" : "app"; }
  function acik(el) { return !!el && !el.closest("[hidden]"); }
  function appOlc() {
    if (acik(d.querySelector('[data-ekran="teshis"]'))) birKez("app_ekran", "app_adim", { adim: "ekran", giris: giris() });
    if (acik(d.querySelector('[data-akis-adim="form"]'))) birKez("app_form", "app_adim", { adim: "form", giris: giris() });
    if (acik(d.querySelector('[data-akis-adim="alindi"]'))) birKez("app_alindi", "app_adim", { adim: "gonderildi", giris: giris() });
  }

  function basla() {
    kaydirmaOlc(); gozle();
    if (d.querySelector('[data-ekran="teshis"]') && "MutationObserver" in w) {
      appOlc();
      new MutationObserver(appOlc).observe(d.body, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    }
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", basla); else basla();
})();
