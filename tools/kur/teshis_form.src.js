(function () {
  // /teshis teşhis talebi formu (v6, kullanıcı "v6 icin evet" 13 Eki). Üretici tools/kur/kur_teshis_form.py bu dosyayı sayfaya gömer.
  // Soru başına ekran (alt bant bütçesi ~125 px): 8 adım + teşekkür. Metin 7T-A ADAY (COPY-TASLAK/07-TESHIS-FORMU), adım 2 seçenekleri
  // 7T-B (son el kurucuda, B3); başlığı olmayan adımlar ████ (SM). "Diğer (yaz)" [TÜRETİLDİ].
  // Gönderim: POST /api/teshis form_surum 2 (api/teshis.js dogrula2). Teşekkür YALNIZ yanıt {ok:true} ise; dönüşüm ölçümü
  // assets/olcum-donusum.js: sessionStorage "rc-teshis-prototip" (yalnız ok sonrası yazılır) + [data-akis-adim="alindi"] açık ve
  // [data-akis-adim="form"] kapalı → formDonusum; takvim gömüsü yüklenince bookingSuccessful dinlenir (randevu dönüşümü).
  // Her submit'te önce preventDefault: form action/method yok, kişisel veri adres çubuğuna düşmez.
  var N = 8, ANAHTAR = "rc-teshis-prototip", TAKVIM = "recla/teshis-15dk";
  var ADAY_A = "ADAY metin · 7T-A · son el kurucuda";
  var ADIM = [
    { tur: "secim", alan: "sektor", soru: "Hangi sektörde çalışıyorsun?", diger: "Sektörünü yaz", aday: ADAY_A,
      s: ["Finans", "Sağlık", "Lojistik", "Profesyonel hizmetler", "Üretim", "Diğer (yaz)"] },
    { tur: "secim", alan: "darbogaz", soru: "Ana iş akışında seni en çok tıkayan yer neresi?", diger: "Seni tıkayan yeri yaz",
      aday: "ADAY metin · 7T-B seçenekleri · son el kurucuda (B3)",
      s: ["Aramada çıkmıyorum", "Telefon ve mesajlara yetişemiyorum", "Kayıt ve takip elle yürüyor", "Ekip içi iletişim dağınık", "Diğer"] },
    { tur: "secim", alan: "ekip", soru: "Bu işte kaç kişi çalışıyor?", aday: ADAY_A, s: ["1-10 kişi", "11-50 kişi", "51-200 kişi"] },
    { tur: "alan", soru: "████", aday: ADAY_A },
    { tur: "alan", soru: "████", aday: ADAY_A },
    { tur: "alan", soru: "Sana nasıl ulaşalım?", aday: ADAY_A },
    { tur: "alan", soru: "Sana nasıl ulaşalım?", aday: ADAY_A },
    { tur: "alan", soru: "████", aday: ADAY_A }
  ];
  // onaylı metinler: hata = teshis/prototip-form.js T.tr.hata · gönderiliyor = T.tr.gonder · takvim = randevu.html bekle/yedek ·
  // tuş = n8n teşhis akışının "talep alındı" e-postasındaki takvim düğmesi
  var HATA = 'Gönderilemedi. Bir daha dene ya da ara: <a class="tel" href="tel:+905352072606">0535 207 26 06</a>';
  var GONDER = "Gönderiliyor…", TUS_TAKVIM = "15 dakikalık teşhis saati seç", TAKVIM_BEKLE = "Takvim yükleniyor…",
    TAKVIM_YEDEK = 'Takvim açılmadı. Bu sayfa yerine doğrudan arayabilirsin; aynı görüşme. <a class="tel" href="tel:+905352072606">0535 207 26 06</a>';
  var ALAN_ADIM = { isletme: 4, sehir: 4, site_adresi: 5, ad: 6, soyad: 6, eposta: 7, telefon: 7, riza: 8 };

  var d = document, w = window;
  var $ = function (i) { return d.getElementById(i); };
  var f = $("teshis-formu"), kap = $("tf-secenek"), dig = $("tf-diger"), digI = $("tf-diger-g"), ileri = $("tf-ileri"), geri = $("tf-geri");
  var syB = $("tf-sitem-yok"), gonH = $("tf-gonder-h"), takH = $("tf-takvim-h"), takB = $("tf-takvim-b");
  var adim = 1, secim = {}, sitemYok = false, gidiyor = false, bitti = false, kisi = null;
  function blok(n) { return f.querySelector('[data-adim="' + n + '"]'); }
  function v(n) { return String(f[n].value || "").trim(); }
  function durum() { ileri.disabled = adim <= 3 ? !secim[ADIM[adim - 1].alan] : false; }
  function telNorm(t) {   // teshis/prototip-form.js telNorm; Cal.com telefon alanı E.164 ister
    var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2);
    if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x;
  }
  function telGoster(x) { return /^\+90\d{10}$/.test(x) ? "0" + x.slice(3, 6) + " " + x.slice(6, 9) + " " + x.slice(9, 11) + " " + x.slice(11, 13) : x; }

  syB.addEventListener("click", function () {
    sitemYok = !sitemYok;
    if (sitemYok) syB.setAttribute("data-hal", "canli"); else syB.removeAttribute("data-hal");
    syB.setAttribute("aria-pressed", sitemYok ? "true" : "false");
    f.site_adresi.disabled = sitemYok; if (sitemYok) f.site_adresi.value = "";
  });

  function cip(a, s) {
    var b = d.createElement("button"); b.type = "button"; b.className = "sb-durum"; b.setAttribute("role", "radio");
    var i = d.createElement("i"), sp = d.createElement("span"); sp.textContent = s; b.appendChild(i); b.appendChild(sp);
    var on = !!secim[a.alan] && (secim[a.alan] === s || (/^Diğer/.test(s) && /^Diğer:/.test(secim[a.alan])));
    if (on) b.setAttribute("data-hal", "canli"); b.setAttribute("aria-checked", on ? "true" : "false");
    b.addEventListener("click", function () {
      var hepsi = kap.querySelectorAll("button");
      for (var k = 0; k < hepsi.length; k++) { hepsi[k].removeAttribute("data-hal"); hepsi[k].setAttribute("aria-checked", "false"); hepsi[k].hidden = false; }
      b.setAttribute("data-hal", "canli"); b.setAttribute("aria-checked", "true");
      if (/^Diğer/.test(s)) {   // çipin yerini yazı alanı alır (satır eklemez)
        b.hidden = true; kap.insertBefore(dig, b.nextSibling); digAc(a);
        secim[a.alan] = digI.value.trim() ? "Diğer: " + digI.value.trim() : ""; digI.focus();
      } else { dig.hidden = true; secim[a.alan] = s; }
      durum();
    });
    kap.appendChild(b);
    if (/^Diğer/.test(s) && on) { b.hidden = true; digAc(a); }
  }
  function digAc(a) { dig.hidden = false; $("tf-diger-e").textContent = a.diger; digI.setAttribute("placeholder", a.diger); }

  function goster(n) {
    adim = n; $("tf-sayac").textContent = n + "/" + N; $("tf-sol").textContent = "Adım " + n + " / " + N; geri.hidden = n === 1;
    ileri.textContent = n === N ? "Teşhis talebini gönder" : "İleri";
    for (var k = 4; k <= N; k++) blok(k).hidden = k !== n;
    kap.hidden = n > 3; dig.hidden = true; gonH.innerHTML = "";
    var a = ADIM[n - 1]; $("tf-soru").textContent = a.soru; $("lp-alt").textContent = a.aday;
    if (n <= 3) {
      kap.innerHTML = "";
      digI.value = /^Diğer:/.test(secim[a.alan] || "") ? secim[a.alan].slice(7) : "";
      for (var j = 0; j < a.s.length; j++) cip(a, a.s[j]);
      kap.appendChild(dig);
    }
    durum();
  }
  digI.addEventListener("input", function () { var a = ADIM[adim - 1]; secim[a.alan] = digI.value.trim() ? "Diğer: " + digI.value.trim() : ""; durum(); });
  geri.addEventListener("click", function () { if (!bitti && !gidiyor && adim > 1) goster(adim - 1); });

  var KURAL = {
    4: function (h) { if (v("isletme").length < 2) h.isletme = "İşletmenin adını yaz."; if (v("sehir").length < 2) h.sehir = "Şehri yaz."; },
    5: function (h) { if (!sitemYok && !/^(https?:\/\/)?([\p{L}\p{N}-]+\.)+[\p{L}-]{2,}(\/\S*)?$/u.test(v("site_adresi"))) h.site_adresi = 'Site adresini yaz ya da "Sitem yok"u işaretle.'; },
    6: function (h) { if (v("ad").length < 2) h.ad = "Adını yaz."; if (v("soyad").length < 2) h.soyad = "Soyadını yaz."; },
    7: function (h) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("eposta"))) h.eposta = v("eposta") ? "E-posta adresi tanınmadı." : "E-posta adresini yaz."; if (v("telefon").replace(/\D/g, "").length < 10) h.telefon = "Telefon numarası eksik."; },
    8: function (h) { if (!f.riza.checked) h.riza = "Devam etmek için onay kutusunu işaretle."; }
  };
  function hataYaz(n, h) {
    var b = blok(n), l = b.querySelectorAll("[data-k]"), s = b.querySelectorAll("[data-h]"), k;
    for (k = 0; k < l.length; k++) l[k].classList.toggle("tf-hata", !!h[l[k].getAttribute("data-k")]);
    for (k = 0; k < s.length; k++) { var x = h[s[k].getAttribute("data-h")]; s[k].textContent = typeof x === "string" ? x : ""; }
  }

  function govde() {
    return { form_surum: 2, ad: v("ad"), soyad: v("soyad"), eposta: v("eposta"), telefon: v("telefon"), isletme: v("isletme"), sehir: v("sehir"),
      sektor: secim.sektor, darbogaz: secim.darbogaz, ekip: secim.ekip, site_adresi: sitemYok ? "" : v("site_adresi"), sitem_yok: sitemYok,
      riza: !!f.riza.checked, iys_eposta: false, dil: "tr", kaynak: String(location.href).split("#")[0] };
  }
  function gonder() {
    var veri = govde(); gidiyor = true; ileri.disabled = true; geri.hidden = true; ileri.textContent = GONDER; gonH.innerHTML = "";
    var ac = ("AbortController" in w) ? new AbortController() : null, zam = ac ? setTimeout(function () { ac.abort(); }, 15000) : null;
    function son() { if (zam) clearTimeout(zam); gidiyor = false; }
    fetch("/api/teshis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(veri), signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j || {} }; }); })
      .then(function (x) {
        son();
        if (x.r.ok && x.j.ok === true) return tesekkur(veri);   // /api/teshis yalnız n8n başarı işaretiyle {ok:true} döner
        var h = x.j && x.j.hatalar, ilk = 0;
        if (x.r.status === 400 && h) for (var k in h) if (ALAN_ADIM[k] && (!ilk || ALAN_ADIM[k] < ilk)) ilk = ALAN_ADIM[k];
        if (ilk) { goster(ilk); hataYaz(ilk, h); return; }   // sunucu doğrulaması: alanın kendi hatası, kendi adımında
        throw new Error("ok yok");
      })
      .catch(function () { son(); goster(N); gonH.innerHTML = HATA; });
  }
  function tesekkur(veri) {
    kisi = { ad: veri.ad, soyad: veri.soyad, eposta: veri.eposta, tel: telNorm(veri.telefon) };
    try { w.sessionStorage.setItem(ANAHTAR, JSON.stringify({ ad: veri.ad, isletme: veri.isletme, tel: telGoster(kisi.tel), eposta: true, iys: false })); } catch (e) {}
    bitti = true; adim = N + 1;
    $("t-eposta").textContent = veri.eposta;
    $("tf-sayac").textContent = "✓"; $("tf-soru").textContent = "Teşekkürler, talebin alındı."; $("lp-alt").textContent = "ADAY metin · 7T1 · son el kurucuda";
    geri.hidden = true; $("tf-sol").textContent = ""; ileri.textContent = TUS_TAKVIM; ileri.disabled = false;
    f.querySelector('[data-akis-adim="form"]').hidden = true; f.querySelector('[data-akis-adim="alindi"]').hidden = false;
  }

  // Takvim: Cal.com resmî gömme betiği (randevu.html · assets/magician-app.js ile aynı yükleyici), sayfa içinde modal. Ön dolu alanlar
  // embed config'iyle (adres çubuğuna kişisel veri yazılmaz). Telefon iki yoldan: etkinlikte konum "Attendee phone number" (ölçüldü 13 Eki:
  // modalda konum satırı) → location {value:"phone"}; soru alanı olursa attendeePhoneNumber (Cal yardım: prefill-booking-form-embed). Türkçe arayüz: Cal embed belgesinde config anahtarı yok → ████ (etkinlik ayarı).
  var calKuruldu = false, calAcildi = false;
  function takvimDus() { if (calAcildi) return; takB.hidden = true; takH.innerHTML = TAKVIM_YEDEK; }
  function calKur() {
    if (calKuruldu) return; calKuruldu = true;
    (function (C, A, L) { var p = function (a, ar) { a.q.push(ar); }; var dd = C.document;
      C.Cal = C.Cal || function () { var cal = C.Cal; var ar = arguments;
        if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; var sc = dd.createElement("script"); sc.src = A; sc.onerror = takvimDus; dd.head.appendChild(sc); cal.loaded = true; }
        if (ar[0] === L) { var api = function () { p(api, arguments); }; var ns = ar[1]; api.q = api.q || [];
          if (typeof ns === "string") { cal.ns[ns] = cal.ns[ns] || api; p(cal.ns[ns], ar); p(cal, ["initNamespace", ns]); } else p(cal, ar); return; }
        p(cal, ar); };
    })(w, "https://app.cal.com/embed/embed.js", "init");
    w.Cal("init", { origin: "https://cal.com" });
    w.Cal("ui", { styles: { branding: { brandColor: "#C85A3A" } }, hideEventTypeDetails: false, theme: "auto" });
  }
  function takvimAc() {
    takH.innerHTML = ""; takB.hidden = false;   // "hidden" değişimi olcum-donusum'un gözlemcisini uyandırır → Cal tanımlıyken bookingSuccessful bağlanır
    try {
      calKur();
      w.Cal("modal", { calLink: TAKVIM, config: { name: kisi.ad + " " + kisi.soyad, email: kisi.eposta, attendeePhoneNumber: kisi.tel,
        location: JSON.stringify({ value: "phone", optionValue: kisi.tel }), theme: "auto" } });
    } catch (e) { takvimDus(); return; }
    var n = 0, s = setInterval(function () {
      if (d.querySelector("cal-modal-box, iframe[src*='cal.com']")) { calAcildi = true; clearInterval(s); takB.hidden = true; }
      else if (++n > 32) { clearInterval(s); takvimDus(); }
    }, 250);
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();   // her durumda ilk iş: geçersiz girişte de tarayıcının varsayılan GET'i (kişisel veri URL'de) olmaz
    if (gidiyor) return;
    if (bitti) { takvimAc(); return; }
    if (adim <= 3) { if (!ileri.disabled) goster(adim + 1); return; }
    var h = {}; KURAL[adim](h); hataYaz(adim, h);
    if (Object.keys(h).length) return;
    if (adim < N) { goster(adim + 1); return; }
    gonder();
  });

  goster(1);

  // Ölçüm kancası: YALNIZ ?olcum=sina varken (ölçer sayfayı adımlara getirir; gönderim yine gerçek fetch, yanıtı ölçer sahte verir)
  if (/[?&]olcum=sina(&|$)/.test(location.search)) {
    var q = (location.search.match(/[?&]ekran=([a-z0-9-]+)/) || [])[1] || "1";
    var tik = function (i) { kap.querySelectorAll("button")[i].click(); };
    var dold = function () { var o = { ad: "Ayşe", soyad: "Yılmaz", eposta: "ayse@ornek.com", telefon: "0535 207 26 06", isletme: "Yılmaz Kuaför", sehir: "İzmir", site_adresi: "yilmazkuafor.com" };
      for (var k in o) f[k].value = o[k]; f.riza.checked = true; };
    var hazir = { sektor: "Diğer: Kuaför", darbogaz: "Kayıt ve takip elle yürüyor", ekip: "1-10 kişi" };
    var m = /^(hata)?(\d)$/.exec(q), dg = /^(\d)-diger$/.exec(q);
    if (q === "1") tik(1);
    else if (dg) { if (+dg[1] === 2) { secim.sektor = hazir.sektor; goster(2); }
      tik(kap.querySelectorAll("button").length - 1); digI.value = +dg[1] === 1 ? "Kuaför" : "Randevu takibi"; digI.dispatchEvent(new Event("input")); digI.blur(); }
    else if (m) {
      var n = +m[2]; secim = { sektor: hazir.sektor, darbogaz: hazir.darbogaz, ekip: hazir.ekip }; dold(); goster(n);
      if (n === 2) tik(2); if (n === 3) tik(0);
      if (m[1]) {   // o adımın EN UZUN hata hâli
        if (n === 4) { f.isletme.value = ""; f.sehir.value = ""; }
        if (n === 5) f.site_adresi.value = "";
        if (n === 6) { f.ad.value = ""; f.soyad.value = ""; }
        if (n === 7) { f.eposta.value = "ayse@"; f.telefon.value = "0530"; }
        if (n === 8) f.riza.checked = false;
        f.requestSubmit();
      }
    }
    else if (q === "tesekkur" || q === "gonderim-hata") { secim = { sektor: hazir.sektor, darbogaz: hazir.darbogaz, ekip: hazir.ekip }; dold(); goster(N); f.requestSubmit(); }
  }
})();
