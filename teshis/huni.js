/* /teshis · tek alanlı 15 saniyelik huni. Bağımlılık yok. Dış ölçüm yok: yalnız sayfada yüklü olcum.js varsa (window.rcOlcum) olay basar.
   Akış: Gir -> İzle -> Sonuç. Çağrılar: POST /api/tani-site (deterministik teşhis), ardından arka planda POST /api/isletme (yapay zekâ teşhisi, sessiz yedek). */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var E = { gir: $("hn-gir"), izle: $("hn-izle"), sonuc: $("hn-sonuc") }, FORM = $("hn-form"), GIRDI = $("hn-site");
  if (!E.gir || !E.izle || !E.sonuc || !FORM || !GIRDI) return;

  var BUTCE_MS = 15000, TANI_MS = 12000;
  var ADIMLAR = ["Siteni açıyorum", "Dijital izlerini topluyorum", "Google ve yapay zekâ seni nasıl okuyor, bakıyorum", "İlk düzeltilecek tek şeyi seçiyorum"];
  var HATA = {
    adres: "Bu bir web adresine benzemiyor: örnek ornek.com",
    ulasilamadi: "Siten şu an açılmıyor. Bu da bir bulgu: seni arayan da açamıyor.",
    sel: "Çok sık denedin, 10 dakika sonra tekrar dene.",
    genel: "Şu an teşhis çıkaramadım. Biraz sonra tekrar dene.",
    ag: "Bağlantı kurulamadı. İnternetini kontrol edip bir daha dene."
  };
  var IZ_AD = { instagram: "Instagram", facebook: "Facebook", x: "X", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok", whatsapp: "WhatsApp", telegram: "Telegram",
    google_harita: "Google Haritalar", google_isletme: "Google İşletme Profili", app_store: "App Store", google_play: "Google Play", yemeksepeti: "Yemeksepeti", getir: "Getir",
    trendyol: "Trendyol", hepsiburada: "Hepsiburada", amazon: "Amazon", n11: "n11", sahibinden: "Sahibinden" };
  var IZ_CEKIRDEK = ["instagram", "facebook", "x", "youtube", "linkedin", "tiktok", "whatsapp", "telegram", "google_harita", "google_isletme"];
  var AZ_HAREKET = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var oturum = 0, sayac = null, tani = null, isletmeCtrl = null, sonSonuc = null;

  /* ── küçük yardımcılar ── */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /* olcum.js defer ve bu betikten sonra yüklenir: hazır değilse olay bekletilir, load olayında basılır (?site= ile kendiliğinden başlayan yol dahil). */
  var bekleyen = [];
  function olcumBas(ad, tur) { try { if (typeof window.rcOlcum === "function") { window.rcOlcum(ad, { sayfa: location.pathname, tur: tur || "huni" }); return true; } } catch (x) {} return false; }
  function olcum(ad, tur) {
    if (olcumBas(ad, tur)) return;
    if (document.readyState === "complete") return;   // ölçüm hiç kurulmadıysa (kapalı) sessizce geç
    if (!bekleyen.length) window.addEventListener("load", function () { bekleyen.splice(0).forEach(function (o) { olcumBas(o[0], o[1]); }); });
    bekleyen.push([ad, tur]);
  }
  function str(v) { return typeof v === "string" ? v.trim() : (v && typeof v === "object" ? String(v.metin || v.ad || v.neden || "").trim() : ""); }
  function ekran(ad) { ["gir", "izle", "sonuc"].forEach(function (k) { E[k].hidden = k !== ad; }); }
  function sureYaz(ms) { ms = +ms; if (!(ms >= 0)) return ""; return ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(1).replace(".", ",") + " sn"; }
  function guvenliUrl(u) { return /^https?:\/\//i.test(String(u || "")) ? String(u) : ""; }
  function hataGoster(mesaj) {
    var h = $("hn-hata"); h.textContent = mesaj || ""; h.hidden = !mesaj;
    GIRDI.setAttribute("aria-invalid", mesaj ? "true" : "false");
  }
  function adresMi(s) {
    var x = String(s).trim();
    return !/\s/.test(x) && /^([\p{L}\p{N}-]+\.)+[\p{L}]{2,}(\/\S*)?(\?\S*)?$/u.test(x.replace(/^https?:\/\//i, ""));
  }
  function alanAdi(s) { return String(s || "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[\/?#]/)[0].toLowerCase(); }
  function http(yol, govde, ctrl) {
    return fetch(yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde), signal: ctrl.signal })
      .then(function (r) { return r.json().then(function (j) { return { kod: r.status, js: j || {} }; }, function () { return { kod: r.status, js: {} }; }); });
  }

  /* ── izle ekranı: gerçek zamanlı çubuk + adım listesi ── */
  function izleKur() {
    var ol = $("hn-adimlar"); ol.textContent = "";
    ADIMLAR.forEach(function (a, i) { var li = el("li", "hn-adim"); li.appendChild(el("span", "hn-isaret", "")); li.appendChild(el("span", "hn-ad", a)); li.appendChild(el("span", "hn-ms", "")); ol.appendChild(li); });
  }
  function izleCiz(gecen, bitti) {
    var sn = Math.min(15, gecen / 1000), pb = $("hn-izle").querySelector(".hn-ilerleme");
    $("hn-dolgu").style.width = Math.min(100, gecen / BUTCE_MS * 100) + "%";
    $("hn-sn").textContent = String(Math.floor(sn)); pb.setAttribute("aria-valuenow", String(Math.floor(sn)));
    var aktif = Math.min(ADIMLAR.length - 1, Math.floor(gecen / 2500)), lis = $("hn-adimlar").children;
    for (var i = 0; i < lis.length; i++) {
      if (bitti) continue;
      lis[i].className = "hn-adim" + (i < aktif ? " hn-gecti" : i === aktif ? " hn-simdi" : "");
      lis[i].firstChild.textContent = i < aktif ? "…" : i === aktif ? "…" : "";
    }
  }
  function izleBitir(adimlar) {
    var ms = {}, lis = $("hn-adimlar").children, i;
    (Array.isArray(adimlar) ? adimlar : []).forEach(function (x) { if (x && x.ad && +x.ms >= 0) ms[x.ad] = +x.ms; });
    var yan = [ms.robots, ms.llms, ms.sitemap].filter(function (v) { return v != null; });   // 1 ana_sayfa · 2 cozumle (izler ana sayfadan çıkar) · 3 en yavaş yan dosya · 4 çözümleme
    var sure = [ms.ana_sayfa, ms.cozumle, yan.length ? Math.max.apply(null, yan) : null, ms.cozumle];
    for (i = 0; i < lis.length; i++) {
      lis[i].className = "hn-adim hn-bitti"; lis[i].firstChild.textContent = "✓";
      lis[i].lastChild.textContent = i === 3 || sure[i] == null ? "" : sureYaz(sure[i]);
    }
    $("hn-dolgu").style.width = "100%";
  }
  function sayacDurdur() { if (sayac) { clearInterval(sayac); sayac = null; } }

  /* ── akış ── */
  function basla(girdi) {
    var ham = String(girdi || "").trim();
    if (!ham) { hataGoster(HATA.adres); GIRDI.focus(); return; }
    var id = ++oturum, t0 = performance.now(), url = adresMi(ham);
    if (tani) tani.abort(); if (isletmeCtrl) isletmeCtrl.abort(); sayacDurdur();
    hataGoster(""); izleKur(); ekran("izle"); izleCiz(0, false);
    $("hn-izle-bas").focus({ preventScroll: true });
    olcum("teshis_basla", url ? "site" : "ad");
    sayac = setInterval(function () { izleCiz(performance.now() - t0, false); }, 100);
    var gecen = function () { return performance.now() - t0; };
    var iptal = function () { return id !== oturum; };

    if (!url) {   // site değil, düz ad: yalnız yapay zekâ teşhisi
      isletmeIste(ham, "Türkiye", "", gecen, function (t) { return !iptal() && t; }).then(function (t) {
        if (iptal()) return;
        if (!t) return gireDon(HATA.adres);
        sonucGoster({ kimlik: { ad: ham }, kok: "", son_adres: "", izler: [], bulgular: [], adimlar: [] }, t, gecen());
      });
      return;
    }
    tani = new AbortController();
    var zaman = false, zam = setTimeout(function () { zaman = true; tani.abort(); }, TANI_MS);
    http("/api/tani-site", { site: ham }, tani).then(function (r) {
      clearTimeout(zam); if (iptal()) return;
      var j = r.js;
      if (r.kod !== 200 || !j || j.ok !== true) {
        return gireDon(r.kod === 400 ? HATA.adres : r.kod === 422 ? HATA.ulasilamadi : r.kod === 429 ? HATA.sel : HATA.genel);
      }
      var kimlik = j.kimlik || {}, site = j.site || {};
      var veri = { kimlik: kimlik, kok: site.kok || alanAdi(ham), son_adres: site.son_adres || ham, izler: j.izler || [], bulgular: j.bulgular || [], tek_sey: j.tek_sey, adimlar: j.adimlar || [] };
      sayacDurdur(); izleCiz(gecen(), true); izleBitir(veri.adimlar);
      var goster = function () { if (!iptal()) sonucGoster(veri, null, gecen()); };
      if (AZ_HAREKET) goster(); else setTimeout(goster, 600);
      isletmeIste(kimlik.ad || veri.kok, kimlik.sehir || "Türkiye", veri.son_adres, gecen, function (t) { return !iptal() && t; }).then(function (t) { if (t && !iptal()) aiBolumuYaz(t); });
    }, function () {
      clearTimeout(zam); if (iptal()) return;
      gireDon(zaman ? HATA.genel : HATA.ag);
    });
  }
  function gireDon(mesaj) { sayacDurdur(); ekran("gir"); hataGoster(mesaj); GIRDI.focus(); }

  /* arka plan: yapay zekâ teşhisi. Başarısızlık ziyaretçiye hiç gösterilmez; null döner. */
  function isletmeIste(ad, sehir, site, gecen, sureOlsun) {
    var kalan = BUTCE_MS - gecen();
    if (kalan < 1500) return Promise.resolve(null);
    var c = new AbortController(); isletmeCtrl = c;
    var zam = setTimeout(function () { c.abort(); }, kalan);
    return http("/api/isletme", { isletme: String(ad).slice(0, 120), sehir: sehir || "Türkiye", site: site, web: "" }, c).then(function (r) {
      clearTimeout(zam);
      var t = r.kod === 200 && r.js && r.js.ok === true && r.js.teshis && typeof r.js.teshis === "object" ? r.js.teshis : null;
      return sureOlsun(t) || null;
    }, function () { clearTimeout(zam); return null; });
  }

  /* ── sonuç ekranı ── */
  function bolum(baslik, cls) { var s = el("div", "hn-bolum" + (cls ? " " + cls : "")); if (baslik) s.appendChild(el("h3", "hn-alt-bas", baslik)); return s; }

  function sonucGoster(v, ai, gecenMs) {
    sayacDurdur(); sonSonuc = v;
    var kok = E.sonuc; kok.textContent = "";
    var ad = (v.kimlik && v.kimlik.ad) || v.kok || "Teşhisin";
    var sn = Math.max(1, Math.round(gecenMs / 1000));
    var bas = el("p", "hn-bas hn-sonuc-bas", ad); bas.setAttribute("role", "heading"); bas.setAttribute("aria-level", "2"); bas.id = "hn-sonuc-bas"; bas.tabIndex = -1; kok.appendChild(bas);
    kok.appendChild(el("p", "hn-meta", (v.kok ? v.kok + " · " : "") + sn + " saniyede"));

    if (v.tek_sey && (v.tek_sey.baslik || v.tek_sey.neden)) {   // (b) büyük kutu
      var b = el("div", "hn-tek"); b.appendChild(el("p", "hn-etiket", "İlk düzeltilecek tek şey"));
      b.appendChild(el("p", "hn-tek-bas", v.tek_sey.baslik || "")); if (v.tek_sey.neden) b.appendChild(el("p", "hn-tek-neden", v.tek_sey.neden));
      kok.appendChild(b);
    }
    var onemli = (v.bulgular || []).filter(function (x) { return x && (x.agirlik === "yuksek" || x.agirlik === "orta"); });
    if (v.kok) {   // (c) bulgular
      var c = bolum("Nereden kaçıyor");
      if (!onemli.length) c.appendChild(el("p", "hn-sade", "Bu turda öne çıkan bir kaçış yeri bulunmadı."));
      onemli.forEach(function (x) {
        var k = el("div", "hn-bulgu"); k.appendChild(el("p", "hn-bulgu-bas", x.baslik || ""));
        if (x.aciklama) k.appendChild(el("p", "hn-sade", x.aciklama));
        if (x.kanit) { var d = el("details", "hn-kanit"); d.appendChild(el("summary", "", "Kanıt")); d.appendChild(el("p", "hn-sade", String(x.kanit))); k.appendChild(d); }
        c.appendChild(k);
      });
      kok.appendChild(c);
      kok.appendChild(izlerBolumu(v.izler || []));   // (d)
    }
    var aiYer = el("div", "hn-ai-yer"); aiYer.id = "hn-ai-yer"; kok.appendChild(aiYer);   // (e)
    if (ai) aiBolumuYaz(ai);
    kok.appendChild(eylemBolumu(v));   // (f)
    var yeni = el("p", "hn-alt"); var bag = el("button", "hn-bag", "Yeniden dene / başka site"); bag.type = "button";
    bag.addEventListener("click", function () { GIRDI.value = ""; try { history.replaceState(null, "", location.pathname); } catch (x) {} oturum++; gireDon(""); });
    yeni.appendChild(bag); kok.appendChild(yeni);
    ekran("sonuc"); bas.focus({ preventScroll: false });
    olcum("teshis_sonuc", v.kok ? "site" : "ad");
  }

  function izlerBolumu(izler) {
    var s = bolum("Dijital izlerin"), bulunan = {}, liste = el("ul", "hn-izler"), sira = IZ_CEKIRDEK.slice();
    izler.forEach(function (z) { if (z && z.platform && !bulunan[z.platform]) { bulunan[z.platform] = z; if (sira.indexOf(z.platform) < 0) sira.push(z.platform); } });
    sira.forEach(function (p) {
      var z = bulunan[p], li = el("li", "hn-iz" + (z ? " hn-var" : "")), u = z && guvenliUrl(z.url), ad = IZ_AD[p] || p;
      li.appendChild(el("span", "hn-isaret", z ? "✓" : "–"));
      if (u) { var a = el("a", "", ad); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; li.appendChild(a); li.appendChild(el("span", "hn-gizli", " bulundu")); }
      else li.appendChild(el("span", "", ad + (z ? " bulundu" : " bulunamadı")));
      liste.appendChild(li);
    });
    if (!Object.keys(bulunan).length) { s.appendChild(el("p", "hn-sade", "Sitende başka bir hesaba giden bağlantı bulunmadı.")); return s; }   // boş durumda yalnız bu cümle: aynı bilgi ikinci kez liste olarak yazılmaz
    s.appendChild(liste); return s;
  }

  function aiBolumuYaz(t) {
    var yer = $("hn-ai-yer"); if (!yer || yer.firstChild) return;
    var sat = [], is = t.is_tipi && str(t.is_tipi.sektor), fa = t.farkindalik && str(t.farkindalik), so = t.sofistikasyon && str(t.sofistikasyon);
    if (is) sat.push(["İşletme türü", is]);
    if (fa || so) sat.push(["Seni nasıl görüyor", [fa, so].filter(Boolean).join(" · ")]);
    if (t.proje && str(t.proje)) sat.push(["Önerilen ilk proje", [str(t.proje.ad), str(t.proje.neden)].filter(Boolean).join(". ") || str(t.proje)]);
    if (t.teklif_15sn && str(t.teklif_15sn)) sat.push(["15 saniyelik teklif", str(t.teklif_15sn)]);
    (Array.isArray(t.uyarilar) ? t.uyarilar : []).forEach(function (u) { if (str(u)) sat.push(["Dikkat", str(u)]); });
    if (!sat.length) return;
    var s = bolum("Yapay zekâ teşhisi", "hn-ai");
    sat.forEach(function (r) { var d = el("div", "hn-ai-sat"); d.appendChild(el("p", "hn-etiket", r[0])); d.appendChild(el("p", "hn-sade", r[1])); s.appendChild(d); });
    yer.appendChild(s);
  }

  /* ── eylem: Recla düzeltsin + sonucu telefona gönder ── */
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  function alan(id, etiket, o) {
    var w = el("div", "hn-alan"), l = el("label", "", etiket); l.setAttribute("for", id);
    var i = el("input"); i.id = id; i.name = o.name; i.type = o.type || "text"; i.maxLength = o.max || 120; if (o.ac) i.autocomplete = o.ac; if (o.im) i.setAttribute("inputmode", o.im); if (o.ph) i.placeholder = o.ph;
    w.appendChild(l); w.appendChild(i); return w;
  }
  function eylemBolumu(v) {
    var s = bolum("", "hn-eylem"), alanAd = v.kok || alanAdi(v.son_adres);
    var a = el("a", "pill hn-dugme", "Bunu Recla düzeltsin"); a.href = "/satin-al?site=" + encodeURIComponent(alanAd) + "&kaynak=teshis";
    a.addEventListener("click", function () { olcum("satin_al_tik", "teshis"); }); s.appendChild(a);
    var ac = el("button", "hn-ikincil", "Sonucu telefonuma gönder"); ac.type = "button"; ac.setAttribute("aria-expanded", "false"); ac.setAttribute("aria-controls", "hn-tel-form"); s.appendChild(ac);
    var f = el("form", "hn-tel-form"); f.id = "hn-tel-form"; f.hidden = true; f.noValidate = true;
    f.appendChild(alan("hn-t-ad", "Adın", { name: "ad", ac: "name", max: 80 }));
    f.appendChild(alan("hn-t-tel", "Telefonun", { name: "telefon", type: "tel", ac: "tel", im: "tel", max: 24, ph: "05xx xxx xx xx" }));
    f.appendChild(alan("hn-t-ep", "E-posta (isteğe bağlı)", { name: "eposta", type: "email", ac: "email", im: "email" }));
    var kv = el("p", "hn-sade hn-kvkk", "Ad, telefon ve işletme adın yalnız bu teşhis için işlenir; üçüncü kişiye satılmaz. ");
    var kl = el("a", "", "KVKK aydınlatma metni"); kl.href = "/kvkk"; kv.appendChild(kl); f.appendChild(kv);
    var kt = el("label", "hn-kutu"), ki = el("input"); ki.type = "checkbox"; ki.name = "iys_eposta"; ki.value = "1"; kt.appendChild(ki);
    kt.appendChild(el("span", "", "Teşhis dışında Recla'dan e-postayla haber almak istiyorum. İsteğe bağlı; her e-postada tek tıkla çıkış var.")); f.appendChild(kt);
    var g = el("button", "pill hn-dugme", "Gönder"); g.type = "submit"; f.appendChild(g);
    var d = el("p", "hn-durum"); d.setAttribute("role", "status"); d.setAttribute("aria-live", "polite"); f.appendChild(d);
    s.appendChild(f);
    ac.addEventListener("click", function () { var acik = f.hidden; f.hidden = !acik; ac.setAttribute("aria-expanded", String(acik)); if (acik) $("hn-t-ad").focus(); });
    f.addEventListener("submit", function (e) { e.preventDefault(); telGonder(f, g, d, v); });
    return s;
  }
  function telGonder(f, btn, durum, v) {
    if (btn.disabled) return;
    var ad = f.ad.value.trim(), tel = telNorm(f.telefon.value), ep = f.eposta.value.trim().toLowerCase();
    var isl = (v.kimlik && v.kimlik.ad) || v.kok || ad;
    function mesaj(m, hata) { durum.textContent = m; durum.className = "hn-durum" + (hata ? " hn-hatali" : ""); }
    if (ad.length < 2) { mesaj("Adını yaz.", true); f.ad.focus(); return; }
    if (!/^\+\d{10,15}$/.test(tel)) { mesaj("Telefon numarası eksik görünüyor; en az on rakam gerekir.", true); f.telefon.focus(); return; }
    if (ep && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ep)) { mesaj("E-posta adresi bu haliyle geçersiz.", true); f.eposta.focus(); return; }
    btn.disabled = true; mesaj("Gönderiliyor…", false);
    var c = new AbortController(), zam = setTimeout(function () { c.abort(); }, 15000);
    http("/api/teshis", { ad: ad, telefon: tel, isletme: isl, eposta: ep || null, iys_eposta: !!(f.iys_eposta.checked && ep), site_adresi: v.son_adres || "", sitem_yok: !v.son_adres,
      dil: "tr", kaynak: location.origin + location.pathname, web: "" }, c).then(function (r) {
      clearTimeout(zam);
      if (r.kod === 200 && r.js && r.js.ok === true) { f.textContent = ""; var t = el("p", "hn-gonderildi", "Gönderildi. Bir kez aranırsın."); t.setAttribute("role", "status"); t.tabIndex = -1; f.appendChild(t); t.focus(); return; }
      throw new Error("hata");
    }).catch(function () {
      clearTimeout(zam); btn.disabled = false; durum.className = "hn-durum hn-hatali"; durum.textContent = "Gönderilemedi. Bir daha dene ya da ara: ";
      var a = el("a", "tel", "0535 207 26 06"); a.href = "tel:+905352072606"; durum.appendChild(a);
    });
  }

  /* ── bağlama ── */
  FORM.addEventListener("submit", function (e) { e.preventDefault(); basla(GIRDI.value); });
  GIRDI.addEventListener("input", function () { if (!$("hn-hata").hidden) hataGoster(""); });
  var q = ""; try { q = new URLSearchParams(location.search).get("site") || ""; } catch (x) {}
  if (q.trim()) { GIRDI.value = q.trim().slice(0, 200); basla(GIRDI.value); }
})();
