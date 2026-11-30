/* /teshis · tek alanlı 15 saniyelik huni. Bağımlılık yok. Dış ölçüm yok: yalnız sayfada yüklü olcum.js varsa (window.rcOlcum) olay basar.
   Akış: Gir -> İzle -> Sonuç. Çağrılar: POST /api/tani-site (deterministik teşhis), ardından arka planda POST /api/isletme (yapay zekâ teşhisi, sessiz yedek)
   ve site girdisinde POST /api/tani-derin (derin ölçüm: mobil hız, müşteri aramaları; sonuç ekranının altında, sessiz yedek). */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var E = { gir: $("hn-gir"), izle: $("hn-izle"), sonuc: $("hn-sonuc") }, FORM = $("hn-form"), GIRDI = $("hn-site");
  if (!E.gir || !E.izle || !E.sonuc || !FORM || !GIRDI) return;

  var BUTCE_MS = 15000, TANI_MS = 12000;
  var AI_ISTEK_MS = 27500;   // 30 Kas · Yetkili «25 saniye beklesin»: site yolunda sonuç ekranı 15 sn sözü içinde açıktır; yapay zekâ bölümü arkadan, İSTEĞİN BAŞINDAN en çok 27,5 sn beklenir (sunucunun en kötü yolu 26 sn + ağ payı; kör denetim ölçümü). Düz ad yolu sonucu yapay zekâya bağlı olduğundan 15 sn (BUTCE_MS) kalır; çubuk yalnız BUTCE_MS.
  var DERIN_ARALIK_MS = 5000, DERIN_EN_COK = 36, DERIN_POST_MS = 65000, DERIN_GET_MS = 15000, DERIN_ARAMA = 8;   // 36 yoklama x 5 sn = en çok 3 dakika
  var ADIMLAR = ["Siteni açıyorum", "Dijital izlerini topluyorum", "Google ve yapay zekâ seni nasıl okuyor, bakıyorum", "İlk düzeltilecek tek şeyi seçiyorum"];
  var HATA = {
    adres: "Bu bir web adresine benzemiyor: örnek ornek.com",
    ulasilamadi: "Siten şu an açılmıyor. Bu da bir bulgu: seni arayan da açamıyor.",
    erisim_engelli: "Siten teşhis okumasına izin vermiyor; adres açık ama içeriğe erişemedim.",
    sayfa_yok: "Bu adreste sayfa bulunamadı. Adresi kontrol edip bir daha dene.",
    html_degil: "Bu adres bir web sayfası değil. Sitenin ana adresini yaz.",
    ad: "Web adresini yaz; adla teşhis şu an açılamadı.",
    sel: "Çok sık denedin, 10 dakika sonra tekrar dene.",
    genel: "Şu an teşhis çıkaramadım. Biraz sonra tekrar dene.",
    ag: "Bağlantı kurulamadı. İnternetini kontrol edip bir daha dene."
  };
  var IZ_AD = { instagram: "Instagram", facebook: "Facebook", x: "X", youtube: "YouTube", linkedin: "LinkedIn", tiktok: "TikTok", whatsapp: "WhatsApp", telegram: "Telegram",
    google_harita: "Google Haritalar", google_isletme: "Google İşletme Profili", app_store: "App Store", google_play: "Google Play", yemeksepeti: "Yemeksepeti", getir: "Getir",
    trendyol: "Trendyol", hepsiburada: "Hepsiburada", amazon: "Amazon", n11: "n11", sahibinden: "Sahibinden" };
  var IZ_CEKIRDEK = ["instagram", "facebook", "x", "youtube", "linkedin", "tiktok", "whatsapp", "telegram", "google_harita", "google_isletme"];
  var AZ_HAREKET = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var SOSYAL_BASLIK = { instagram: "Instagram hesabın", facebook: "Facebook sayfan", harita: "Google Haritalar kaydın" };
  var oturum = 0, sayac = null, tani = null, isletmeCtrl = null, sonSonuc = null, derin = null;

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
  /* Instagram / Facebook / Haritalar bağlantısı: site değil, sosyal ya da harita adresi. */
  function sosyalBilgi(s) {
    var x = String(s || "").trim().replace(/^https?:\/\//i, "").replace(/^www\./i, ""), host = x.split(/[\/?#]/)[0].toLowerCase(), yol = x.slice(host.length);
    var tur = /^(m\.|mobile\.|web\.)?instagram\.com$|^instagr\.am$/.test(host) ? "instagram" : /^(m\.|mobile\.|web\.)?facebook\.com$|^fb\.com$|^fb\.me$/.test(host) ? "facebook"
      : (/^maps\.app\.goo\.gl$|^goo\.gl$/.test(host) || /^maps\.google\./.test(host) || (/^(www\.)?google\.[a-z.]+$/.test(host) && /^\/maps/.test(yol))) ? "harita" : "";
    if (!tur) return null;
    var kul = "", ilk = yol.replace(/^\//, "").split(/[\/?#]/)[0];
    if (tur !== "harita" && ilk && !/^(p|reel|reels|stories|explore|share|profile\.php|pages|people|groups)$/i.test(ilk)) kul = "@" + ilk.replace(/^@/, "");
    return { tur: tur, kullanici: kul, girilen: String(s).trim() };
  }
  function hataMetni(r) {
    var js = r.js || {}, kod = String(js.hata || js.kod || js.error || ""), mesaj = typeof js.mesaj === "string" ? js.mesaj.trim() : "";
    if (r.kod === 400) return mesaj || HATA.adres;
    if (r.kod === 429) return mesaj || HATA.sel;
    if (mesaj) return mesaj;
    if (kod === "ulasilamadi" || (!kod && r.kod === 422)) return HATA.ulasilamadi;
    if (kod === "erisim_engelli" || kod === "sayfa_yok" || kod === "html_degil") return HATA[kod];
    return HATA.genel;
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
    var id = ++oturum, t0 = performance.now(), sosyal = sosyalBilgi(ham), url = !!sosyal || adresMi(ham);
    if (tani) tani.abort(); if (isletmeCtrl) isletmeCtrl.abort(); sayacDurdur(); derinIptal();
    hataGoster(""); izleKur(); ekran("izle"); izleCiz(0, false);
    $("hn-izle-bas").focus({ preventScroll: true });
    olcum("teshis_basla", url ? "site" : "ad");
    sayac = setInterval(function () { izleCiz(performance.now() - t0, false); }, 100);
    var gecen = function () { return performance.now() - t0; };
    var iptal = function () { return id !== oturum; };

    if (!url) {   // site değil, düz ad: yalnız yapay zekâ teşhisi
      isletmeIste(ham, "Türkiye", "", gecen, function (t) { return !iptal() && t; }).then(function (t) {
        if (iptal()) return;
        if (!t) return gireDon(HATA.ad);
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
        return gireDon(hataMetni(r));
      }
      var kimlik = j.kimlik || {}, site = j.site || {};
      var veri = { kimlik: kimlik, sosyal: sosyal, kok: site.kok || (sosyal ? "" : alanAdi(ham)), son_adres: site.son_adres || (sosyal ? "" : ham), izler: j.izler || [], bulgular: j.bulgular || [], tek_sey: j.tek_sey, adimlar: j.adimlar || [] };
      sayacDurdur(); izleCiz(gecen(), true); izleBitir(veri.adimlar);
      var goster = function () { if (iptal()) return; sonucGoster(veri, null, gecen()); if (!sosyal && veri.son_adres) derinBaslat(veri); };
      if (AZ_HAREKET) goster(); else setTimeout(goster, 600);
      var isl = str(kimlik.ad) || (sosyal ? "" : veri.kok);   // sosyal bağlantıda ad yoksa çağrı yapılmaz; instagram.com işletme adı olmaz
      if (isl) isletmeIste(isl, kimlik.sehir || "Türkiye", veri.son_adres, gecen, function (t) { return !iptal() && t; }, true).then(function (t) { if (t && !iptal()) aiBolumuYaz(t); });
    }, function () {
      clearTimeout(zam); if (iptal()) return;
      gireDon(zaman ? HATA.genel : HATA.ag);
    });
  }
  function gireDon(mesaj) { sayacDurdur(); derinIptal(); ekran("gir"); hataGoster(mesaj); GIRDI.focus(); }

  /* arka plan: yapay zekâ teşhisi. Başarısızlık ziyaretçiye hiç gösterilmez; null döner. */
  function isletmeIste(ad, sehir, site, gecen, sureOlsun, arkaPlan) {
    var kalan = arkaPlan ? AI_ISTEK_MS : BUTCE_MS - gecen();   // arka plan: sonuç zaten ekranda, süre istek başından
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
    var so = v.sosyal, kad = str(v.kimlik && v.kimlik.ad), ad = kad || (so && so.kullanici) || (so ? SOSYAL_BASLIK[so.tur] : v.kok) || "Teşhisin";
    var kn = function (m) { return String(m || "").replace(/^@+/, "").toLowerCase(); };   // @ işareti iki tarafta da atılır
    if (so && kad && so.kullanici && kn(kad).indexOf(kn(so.kullanici)) < 0) ad = kad + " (" + so.kullanici + ")";
    var sn = Math.max(1, Math.round(gecenMs / 1000));
    var bas = el("p", "hn-bas hn-sonuc-bas", ad); bas.setAttribute("role", "heading"); bas.setAttribute("aria-level", "2"); bas.id = "hn-sonuc-bas"; bas.tabIndex = -1; kok.appendChild(bas);
    kok.appendChild(el("p", "hn-meta", (so ? so.girilen + " · " : v.kok ? v.kok + " · " : "") + sn + " saniyede"));

    if (v.tek_sey && (v.tek_sey.baslik || v.tek_sey.neden)) {   // (b) büyük kutu
      var b = el("div", "hn-tek"); b.appendChild(el("p", "hn-etiket", "İlk düzeltilecek tek şey"));
      b.appendChild(el("p", "hn-tek-bas", v.tek_sey.baslik || "")); if (v.tek_sey.neden) b.appendChild(el("p", "hn-tek-neden", v.tek_sey.neden));
      kok.appendChild(b);
    }
    kok.appendChild(birincilDugme(v));   // tek eylem ilk görünümde, tek şey kutusunun hemen altında
    var tekKod = v.tek_sey && v.tek_sey.kod, SITE_YOK = ["site_kur", "web_sitesi_yok"];   // aynı şeyi söyleyen iki kod eşdeğer sayılır
    var ayniKod = function (k) { return !!tekKod && (k === tekKod || (SITE_YOK.indexOf(k) >= 0 && SITE_YOK.indexOf(tekKod) >= 0)); };
    var onemli = (v.bulgular || []).filter(function (x) { return x && (x.agirlik === "yuksek" || x.agirlik === "orta") && !ayniKod(x.kod); });
    if (v.kok || so) {   // (c) bulgular
      var c = bolum("Nereden kaçıyor");
      if (!onemli.length) c.appendChild(el("p", "hn-sade", tekKod ? "Yukarıdaki dışında öne çıkan başka bir kaçış yeri bulunmadı." : "Bu turda öne çıkan bir kaçış yeri bulunmadı."));
      onemli.forEach(function (x) {
        var k = el("div", "hn-bulgu"); k.appendChild(el("p", "hn-bulgu-bas", x.baslik || ""));
        if (x.aciklama) k.appendChild(el("p", "hn-sade", x.aciklama));
        if (x.kanit) { var d = el("details", "hn-kanit"); d.appendChild(el("summary", "", "Kanıt")); d.appendChild(el("p", "hn-sade", String(x.kanit))); k.appendChild(d); }
        c.appendChild(k);
      });
      kok.appendChild(c);
      kok.appendChild(izlerBolumu(v.izler || [], !!so));   // (d)
      var derinYer = el("div", "hn-derin-yer"); derinYer.id = "hn-derin-yer"; kok.appendChild(derinYer);  // derin ölçüm yalnız site girdisinde dolar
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

  function izlerBolumu(izler, sosyal) {
    var s = bolum("Dijital izlerin"), bulunan = {}, sira = IZ_CEKIRDEK.slice(), var_ = [], yok = [];
    izler.forEach(function (z) { if (z && z.platform && !bulunan[z.platform]) { bulunan[z.platform] = z; if (sira.indexOf(z.platform) < 0) sira.push(z.platform); } });
    s.appendChild(el("p", "hn-sade hn-iz-not", sosyal ? "Yalnız girdiğin bağlantıya bakıldı." : "Yalnız sitendeki bağlantılara bakıldı."));
    if (!Object.keys(bulunan).length) { s.appendChild(el("p", "hn-sade", sosyal ? "Girdiğin bağlantıdan başka hesap bulunmadı." : "Sitende başka bir hesaba giden bağlantı bulunmadı.")); return s; }   // boş durumda yalnız bu cümle: aynı bilgi ikinci kez liste olarak yazılmaz
    sira.forEach(function (p) { (bulunan[p] ? var_ : yok).push(p); });
    var liste = el("ul", "hn-izler");
    var_.concat(yok).forEach(function (p) {
      var z = bulunan[p], li = el("li", "hn-iz" + (z ? " hn-var" : "")), u = z && guvenliUrl(z.url), ad = IZ_AD[p] || p;
      li.appendChild(el("span", "hn-isaret", z ? "✓" : "–"));
      if (u) { var a = el("a", "", ad); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; li.appendChild(a); li.appendChild(el("span", "hn-gizli", " bulundu")); }
      else li.appendChild(el("span", "", ad + (z ? " bulundu" : (sosyal ? ": bağlantı yok" : ": sitende bağlantı yok"))));
      liste.appendChild(li);
    });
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

  /* ── derin ölçüm: /api/tani-derin (mobil hız, müşterinin Google'da yazdığı aramalar, anılma) ──
     Ana akışı hiçbir yerde beklemez. Hata, 503 kapali, süre dolması: bölüm sessizce kalkar, ziyaretçi hata görmez. */
  function derinIptal() {
    var d = derin; derin = null;
    if (!d) return;
    if (d.t) clearTimeout(d.t); if (d.z) clearTimeout(d.z);
    try { d.ctrl.abort(); } catch (x) {}
    var yer = $("hn-derin-yer"); if (yer) yer.textContent = "";
  }
  function derinKaldir(d) {
    if (derin !== d) return;
    d.durum = "yok"; if (d.t) clearTimeout(d.t); if (d.z) clearTimeout(d.z);
    try { d.ctrl.abort(); } catch (x) {}
    var yer = $("hn-derin-yer"); if (yer) yer.textContent = "";
  }
  function derinIste(d, yol, secenek, ms) {
    if (d.z) clearTimeout(d.z);
    d.z = setTimeout(function () { try { d.ctrl.abort(); } catch (x) {} }, ms);
    secenek.signal = d.ctrl.signal;
    return fetch(yol, secenek).then(function (r) {
      return r.json().then(function (j) { return { kod: r.status, js: j && typeof j === "object" ? j : {} }; }, function () { return { kod: r.status, js: {} }; });
    }).then(function (r) { clearTimeout(d.z); d.z = null; return r; }, function (e) { clearTimeout(d.z); d.z = null; throw e; });
  }
  function derinOzet(v) {
    var ad = str(v.kimlik && v.kimlik.ad), kodlar = function (a) { return (Array.isArray(a) ? a : []).map(function (x) { return x && typeof x.kod === "string" ? x.kod : ""; }).filter(Boolean).slice(0, 40); };
    var o = { kok: String(v.kok || "").slice(0, 200), kimlik: { ad: ad.slice(0, 120) }, bulgular: kodlar(v.bulgular) };
    if (v.tek_sey && typeof v.tek_sey.kod === "string") o.tek_sey = { kod: v.tek_sey.kod.slice(0, 80) };
    /* YouTube kolu (iş 18): yalnız herkese açık youtube izleri (platform, adres, tutamac); sunucu kanalı bunlardan çıkarır */
    var yt = (Array.isArray(v.izler) ? v.izler : []).filter(function (z) { return z && z.platform === "youtube"; }).slice(0, 5).map(function (z) { return { platform: "youtube", adres: str(z.adres).slice(0, 300), tutamac: str(z.tutamac).slice(0, 120) }; });
    if (yt.length) o.izler = yt;
    return o;
  }
  function derinBaslat(v) {
    derinIptal();
    var d = derin = { ctrl: new AbortController(), t: null, z: null, say: 0, is: "", durum: "bekle", veri: null, beklemede: false };
    var oz = derinOzet(v);
    d.hmBagYok = oz.bulgular.indexOf("google_harita") >= 0 || !!(oz.tek_sey && oz.tek_sey.kod === "google_harita");   // teşhis «siteden Haritalar kaydına bağlantı yok» dedi
    derinCiz();
    derinIste(d, "/api/tani-derin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: v.son_adres, teshis: oz }) }, DERIN_POST_MS)
      .then(function (r) { derinYanit(d, r); }, function () { derinKaldir(d); });
  }
  /* 200 {is, sonuc} (ya da düz {is, durum:"bitti", hiz, alici, anilma}) → bas · 202 / durum "basladi" → yokla · başka her şey → kaldır */
  function derinYanit(d, r) {
    if (derin !== d) return;
    var j = r.js || {};
    if (r.kod !== 200 && r.kod !== 202) return derinKaldir(d);
    if (j.ok === false) return derinKaldir(d);
    var s = j.sonuc && typeof j.sonuc === "object" ? j.sonuc : j, durum = r.kod === 202 ? "basladi" : (typeof s.durum === "string" ? s.durum : (j.sonuc ? "bitti" : ""));
    if (durum === "bitti") { d.durum = "bitti"; d.veri = s; return derinCiz(); }
    var is = typeof j.is === "string" ? j.is : d.is;
    if (durum !== "basladi" || !/^[0-9a-f-]{8,64}$/i.test(is || "")) return derinKaldir(d);
    d.is = is; derinSira(d);
  }
  function derinSira(d) {
    if (derin !== d) return;
    if (d.say >= DERIN_EN_COK) return derinKaldir(d);   // süre doldu
    d.t = setTimeout(function () { d.t = null; derinYokla(d); }, DERIN_ARALIK_MS);
  }
  function derinYokla(d) {
    if (derin !== d) return;
    if (document.hidden) { d.beklemede = true; return; }   // sekme gizliyken dur; görünür olunca sürer
    d.beklemede = false; d.say++;
    derinIste(d, "/api/tani-derin?is=" + encodeURIComponent(d.is), { method: "GET" }, DERIN_GET_MS)
      .then(function (r) { derinYanit(d, r); }, function () { derinKaldir(d); });
  }
  if (document.addEventListener) document.addEventListener("visibilitychange", function () {
    var d = derin; if (!d || document.hidden || !d.beklemede) return;
    if (d.t) { clearTimeout(d.t); d.t = null; }
    derinYokla(d);
  });
  function derinSayi(n) { if (typeof n !== "number") return null; return isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : null; }
  function derinCiz() {
    var yer = $("hn-derin-yer"), d = derin; if (!yer || !d) return;
    yer.textContent = "";
    if (d.durum === "bekle") {
      var b = bolum("Derin ölçüm", "hn-derin"), sat = el("p", "hn-sade hn-derin-sat"); sat.setAttribute("role", "status");
      var don = el("span", "hn-doner", ""); don.setAttribute("aria-hidden", "true"); sat.appendChild(don);
      sat.appendChild(el("span", "", "Derin ölçüm sürüyor: mobil hız ve müşterinin Google'da yazdığı aramalar"));
      b.appendChild(sat); yer.appendChild(b); return;
    }
    if (d.durum !== "bitti") return;
    var s = d.veri || {}, k = bolum("Derin ölçüm", "hn-derin"), n = 0;
    var hz = s.hiz, deg = hz && Array.isArray(hz.degerler) ? hz.degerler.map(derinSayi).filter(function (x) { return x != null; }) : [];
    if (hz && typeof hz === "object" && deg.length) {
      var ort = derinSayi(hz.ortanca), kosu = deg.length, metin;
      if (kosu >= 3 && ort != null) metin = ort + " / 100 (" + kosu + " koşunun ortancası)";
      else if (kosu === 1) metin = deg[0] + " / 100 (tek ölçüm)";
      else metin = deg.join(" ve ") + " / 100 (" + kosu + " koşu)";
      var h = el("div", "hn-derin-sat-blok"); h.appendChild(el("p", "hn-etiket", "Mobil hız puanı (Google PageSpeed)")); h.appendChild(el("p", "hn-sade", metin)); k.appendChild(h); n++;
    }
    var al = s.alici, oner = al && al.durum === "OLCULDU" && Array.isArray(al.alici_niyetli) ? al.alici_niyetli : [], liste = [];
    oner.forEach(function (x) { var o = x && typeof x.oneri === "string" ? x.oneri.trim() : ""; if (o && o.length <= 200 && liste.length < DERIN_ARAMA) liste.push(o); });
    if (liste.length) {
      var a = el("div", "hn-derin-sat-blok"); a.appendChild(el("p", "hn-etiket", "Müşterinin Google'da yazdığı aramalar"));
      a.appendChild(el("p", "hn-sade hn-iz-not", "Google'ın arama önerisinde çıkanlar; arama sayısı değildir."));
      var ul = el("ul", "hn-derin-arama"); liste.forEach(function (o) { ul.appendChild(el("li", "", o)); }); a.appendChild(ul); k.appendChild(a); n++;
    }
    var an = s.anilma;
    if (an && an.durum === "OLCULDU" && +an.gecerli > 0 && +an.anilan >= 0 && +an.anilan <= +an.gecerli) {
      var y = el("div", "hn-derin-sat-blok"); y.appendChild(el("p", "hn-etiket", "Yapay zekâ cevabında anılma"));
      y.appendChild(el("p", "hn-sade", Math.floor(+an.gecerli) + " sorudan " + Math.floor(+an.anilan) + " tanesinde işletmen anıldı")); k.appendChild(y); n++;
    }
    /* yerel kol (iş 13-14): Haritalar kaydı teyidi + 5 km içindeki ilk rakipler; yalnız türetilmiş sayılar */
    var ye = s.yerel;
    if (ye && ye.durum === "OLCULDU" && typeof ye.teyit === "boolean") {
      var yb = el("div", "hn-derin-sat-blok"), ym; yb.appendChild(el("p", "hn-etiket", "Google Haritalar"));
      var rs = typeof ye.rakip_sayisi === "number" ? derinSayi(ye.rakip_sayisi) : null, ro = typeof ye.yorumda_onde_rakip === "number" ? derinSayi(ye.yorumda_onde_rakip) : null;   // null ölçülmedi demek, 0 değil
      if (!ye.teyit) ym = "Haritalar'da adınla aranınca sitene bağlı bir kayıt çıkmadı. Kaydın yoksa ya da sitene bağlı değilse yakında arayan müşteri seni haritada bulamaz.";
      else if (rs != null && rs > 0 && ro === 0) ym = "Haritalar'da kaydın var. Yakınındaki ilk " + rs + " rakibin hiçbiri senden çok yorum almamış.";
      else if (rs != null && rs > 0 && ro != null && ro <= rs) ym = "Haritalar'da kaydın var. Yakınındaki ilk " + rs + " rakipten " + ro + " tanesi senden çok yorum almış.";
      else ym = "Haritalar'da kaydın var ve siteye bağlı.";
      if (ye.teyit && derin && derin.hmBagYok) ym = "Haritalar'da kaydın var, ama siten bu kayda bağlantı vermiyor." + (rs != null && rs > 0 && ro != null && ro <= rs ? ym.replace("Haritalar'da kaydın var.", "") : "");   // teşhisin «Haritalar izi yok» bulgusuyla çelişmesin (#836)
      yb.appendChild(el("p", "hn-sade", ym)); k.appendChild(yb); n++;
    }
    /* Google yorumları (iş 17): işletmenin en çok 3 gerçek yorumu, olduğu gibi (türetme yok; Google içerik politikası). Atıf, yazar adı ve Google Maps
       bağlantısı zorunlu: atıf ya da bağlantısız yorum çizilmez. Yalnız createElement/textContent; href yalnız https + Google alanı. */
    var gy = ye && ye.google_yorumlari && typeof ye.google_yorumlari === "object" ? ye.google_yorumlari : null;
    function gBag(u) { if (typeof u !== "string" || u.length > 600) return ""; var m = /^https:\/\/((?:[a-z0-9-]+\.)*(?:google\.com|goo\.gl))(?:[\/?#]|$)/i.exec(u); return m && !/^https:\/\/[^\/]*@/.test(u) ? u : ""; }
    function gOnce(t) {
      var ms = Date.parse(t || ""); if (isNaN(ms)) return ""; var g = Math.max(0, Math.floor((Date.now() - ms) / 86400000));
      if (g < 1) return "bugün"; if (g < 30) return g + " gün önce"; if (g < 365) return Math.floor(g / 30) + " ay önce"; return Math.floor(g / 365) + " yıl önce";
    }
    function gResim(u) { if (typeof u !== "string" || u.length > 600) return ""; var m = /^https:\/\/((?:[a-z0-9-]+\.)*(?:googleusercontent\.com|google\.com|ggpht\.com|gstatic\.com))(?:[\/?#]|$)/i.exec(u); return m && !/^https:\/\/[^\/]*@/.test(u) ? u : ""; }
    function gBagli(m, h, s) { var a = el("a", s || "", m); a.href = h; a.target = "_blank"; a.rel = "noopener nofollow"; return a; }
    if (gy && gy.atif === "Google yorumlarından" && Array.isArray(gy.yorumlar)) {
      var kartlar = [];
      gy.yorumlar.forEach(function (x) {
        if (kartlar.length >= 3 || !x || typeof x !== "object") return;
        var mt = typeof x.metin === "string" ? x.metin.trim() : "", yh = gBag(x.harita), yz = typeof x.yazar === "string" ? x.yazar.trim() : "";
        if (!mt || mt.length > 400 || !yh || !yz || yz.length > 80) return;
        kartlar.push({ mt: mt, yh: yh, yz: yz, yu: gBag(x.yazar_uri), yf: gResim(x.yazar_foto), pu: derinSayi(x.puan), tr: x.kisaltildi === true, cv: x.cevrildi === true, tg: gOnce(x.tarih) });
      });
      if (kartlar.length) {
        var gb = el("div", "hn-derin-sat-blok"); gb.appendChild(el("p", "hn-etiket", "Google yorumları"));
        var at = el("p", "hn-sade hn-iz-not"); at.appendChild(el("strong", "", "Google Maps")); at.appendChild(el("span", "", " · Google yorumlarından")); gb.appendChild(at);
        gb.appendChild(el("p", "hn-sade hn-iz-not", "Google'ın alaka sırasıyla verdiği yorumlardan metni olan ilk 3'ü."));
        kartlar.forEach(function (c) {
          var kt = el("blockquote", "hn-derin-yorum");
          if (c.pu != null && c.pu >= 1 && c.pu <= 5) { var yl = el("p", "hn-sade", "★".repeat(c.pu) + "☆".repeat(5 - c.pu) + " (" + c.pu + " / 5)"); yl.setAttribute("aria-label", "5 yıldızdan " + c.pu); kt.appendChild(yl); }
          kt.appendChild(el("p", "hn-sade", c.mt + (c.tr ? "…" : "")));
          if (c.tr) { var dv = el("p", "hn-sade"); dv.appendChild(gBagli("…devamı Google'da", c.yh)); kt.appendChild(dv); }
          if (c.cv) kt.appendChild(el("p", "hn-sade hn-iz-not", "Google tarafından çevrildi"));
          var al2 = el("p", "hn-sade hn-iz-not hn-derin-yazar");
          if (c.yf) { var im = el("img", "hn-derin-avatar"); im.src = c.yf; im.alt = c.yz; im.width = 28; im.height = 28; im.referrerPolicy = "no-referrer"; im.setAttribute("referrerpolicy", "no-referrer"); im.loading = "lazy"; al2.appendChild(im); }
          al2.appendChild(c.yu ? gBagli(c.yz, c.yu) : el("span", "", c.yz));
          if (c.tg) al2.appendChild(el("span", "", " · " + c.tg));
          al2.appendChild(el("span", "", " · ")); al2.appendChild(gBagli("Google Maps'te gör", c.yh));
          kt.appendChild(al2); gb.appendChild(kt);
        });
        k.appendChild(gb); n++;
      }
    }
    /* baslik kolu (iş 10, ders kuralı T0982): kendi başlığının sınıfı + rakip başlıklarının çoğunluğu (pazar aşaması). Sözcük kuralıyla kaba okuma;
       ölçülmeyen yazılmaz, null 0 sayılmaz. Rakip adı/adresi API'den zaten gelmez; yalnız textContent. */
    var bs = s.baslik, bsOk = bs && typeof bs === "object" && bs.durum === "OLCULDU";
    if (bsOk) {
      var SINIF = { duz: "düz bir iddia", abartili: "abartılı bir iddia", mekanizma: "yeni bir yöntem" }, ASAMA = { 1: "düz bir iddia", 2: "abartılı bir iddia", 3: "yeni bir yöntem" };
      var bi = bs.isletme && typeof bs.isletme === "object" ? bs.isletme : null, bsn = bi && typeof bi.sinif === "string" && Object.prototype.hasOwnProperty.call(SINIF, bi.sinif) ? bi.sinif : null;
      var pa = bs.pazar_asama && typeof bs.pazar_asama === "object" && bs.pazar_asama.durum === "OLCULDU" ? derinSayi(bs.pazar_asama.deger) : null;
      if (pa != null && !ASAMA[pa]) pa = null;
      var bok = derinSayi(bs.rakip_okunan), sat = [], dg = bs.pazar_asama && bs.pazar_asama.dagilim && typeof bs.pazar_asama.dagilim === "object" ? bs.pazar_asama.dagilim : null;
      var AD = { 1: "duz", 2: "abartili", 3: "mekanizma" }, say = dg ? derinSayi(dg[AD[pa]]) : null;   // sınıfın rakip sayısı; null = bilinmiyor
      if (pa != null) {
        if (bok && say != null && say <= bok && say * 2 > bok) sat.push("Yakınındaki rakiplerin çoğu başlıkta " + ASAMA[pa] + " öne çıkarıyor (" + bok + " rakibin sitesi okundu).");
        else if (bok && say != null && say <= bok) sat.push("Okunan " + bok + " rakipte başlıkta en sık görülen: " + ASAMA[pa] + " (" + say + " rakip).");   // çoğunluk yok: «çoğu» yazılmaz
        else sat.push("Rakip başlıklarında en sık görülen: " + ASAMA[pa] + ".");
      }
      if (bsn) sat.push("Senin başlığın " + SINIF[bsn] + " olarak okunuyor" + (pa != null ? (ASAMA[pa] === SINIF[bsn] ? "; sen de aynı aşamadasın." : "; bundan farklı bir aşamadasın.") : "."));
      if (sat.length) {
        var bb = el("div", "hn-derin-sat-blok"); bb.appendChild(el("p", "hn-etiket", "Pazardaki başlıklar"));
        sat.forEach(function (m) { bb.appendChild(el("p", "hn-sade", m)); });
        bb.appendChild(el("p", "hn-sade hn-iz-not", "Sözcük kuralıyla kaba okuma: ana sayfa başlıkları taranır, anlam çözümlenmez."));
        k.appendChild(bb); n++;
      }
    }
    /* youtube kolu (iş 18): kanalın herkese açık sayıları */
    var yt = s.youtube, kn = yt && yt.durum === "OLCULDU" && yt.kanal && typeof yt.kanal === "object" ? yt.kanal : null;
    if (kn) {
      var tb = el("div", "hn-derin-sat-blok"), par = [], ab = kn.abone, vd = +kn.video;
      tb.appendChild(el("p", "hn-etiket", "YouTube kanalı"));
      if (ab === "gizli") par.push("abone sayısı gizli"); else if (typeof ab === "number" && isFinite(ab) && ab >= 0) par.push(Math.floor(+ab).toLocaleString("tr-TR") + " abone");
      if (typeof kn.video === "number" && isFinite(vd) && vd >= 0) par.push(Math.floor(vd).toLocaleString("tr-TR") + " video");
      var su = Date.parse(kn.son_yukleme || ""); if (!isNaN(su)) { var g = Math.max(0, Math.floor((Date.now() - su) / 86400000)); par.push(g === 0 ? "son yükleme bugün" : "son yükleme " + g + " gün önce"); }
      if (par.length) {
        tb.appendChild(el("p", "hn-sade", par.join(" · ")));
        (Array.isArray(yt.bulgular) ? yt.bulgular : []).slice(0, 2).forEach(function (b) { if (b && typeof b.metin === "string" && b.metin.length <= 200) tb.appendChild(el("p", "hn-sade hn-iz-not", b.metin)); });
        k.appendChild(tb); n++;
      }
    }
    if (!n) return derinKaldir(d);   // ölçülen bir şey yok: bölüm hiç görünmez
    yer.appendChild(k);
  }

  /* ── eylem: Recla düzeltsin + sonucu telefona gönder ── */
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  function alan(id, etiket, o) {
    var w = el("div", "hn-alan"), l = el("label", "", etiket); l.setAttribute("for", id);
    var i = el("input"); i.id = id; i.name = o.name; i.type = o.type || "text"; i.maxLength = o.max || 120; if (o.ac) i.autocomplete = o.ac; if (o.im) i.setAttribute("inputmode", o.im); if (o.ph) i.placeholder = o.ph;
    w.appendChild(l); w.appendChild(i); return w;
  }
  function birincilDugme(v) {
    var w = el("div", "hn-birincil"), alanAd = v.kok || (v.sosyal ? "" : alanAdi(v.son_adres));
    var a = el("a", "pill hn-dugme", "Bunu Recla düzeltsin"); var sorun = v.tek_sey && typeof v.tek_sey.kod === "string" && /^[a-z0-9_-]{2,30}$/.test(v.tek_sey.kod) ? v.tek_sey.kod : ""; a.href = "/satin-al?" + (alanAd ? "site=" + encodeURIComponent(alanAd) + "&" : "") + "kaynak=teshis" + (sorun ? "&sorun=" + encodeURIComponent(sorun) : "");
    a.addEventListener("click", function () { olcum("satin_al_tik", "teshis"); }); w.appendChild(a); return w;
  }
  function eylemBolumu(v) {
    var s = bolum("", "hn-eylem");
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
    var isl = str(v.kimlik && v.kimlik.ad) || (v.sosyal && v.sosyal.kullanici) || (v.sosyal ? "" : v.kok) || ad;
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
