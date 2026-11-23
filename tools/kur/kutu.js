/* "İşletmeni yaz" kutusu - canlı teşhis (KARAR-gorsel-katman c1 · c2 · c3).
   Sözleşme: POST /api/isletme {isletme, sehir} → {ok, teshis, olcum} (F5, `infra/isletme-kutusu.md` §1).
   Üç aşama GÖRÜNÜR akar (c2, X6bW5BcZ 15 saniye): (1) okuyor (2) üç gösterge dolar (3) proje + teklif belirir.
   Rozet yalan söylemez (c3, VD3XtFoP): canlı cevapta "canlı teşhis", örnekte "örnek · kurgusal işletme".
   Sayıları ve kaynak izlerini MODEL DEĞİL SUNUCU basar (F5 kararı); bu dosya yalnız gelen JSON'u gösterir. */
(function () {
  var L = {
    tr: { okuyor: "Recla okuyor…", olcuyor: "Üç gösterge ölçülüyor…", yaziyor: "Teklif yazılıyor…",
      canli: "canlı teşhis", ornek: "örnek · kurgusal işletme", hata: "Teşhis şu an çalışmadı; örnek gösteriliyor.",
      yogun: "Bugünlük teşhis hakkın doldu, yarın yine dene. Aşağıda örnek duruyor.", eksik: "İşletme adı ve şehir gerekli.",
      sel: "Çok kısa sürede çok deneme geldi; biraz sonra yeniden dene. Aşağıda örnek duruyor.",
      nerede: "Müşterin nerede", gosterge: "Üç gösterge", proje: "İlk proje", kabul: "Kabul şartı",
      butce: "Günlük bütçe", onbes: "On beş saniye", paket: "İlk paket", uyari: "Uyarı", sure: "saniyede geldi",
      devam: "Örneğin kalanı: kabul şartı, bütçe, on beş saniyelik teklif, paket, uyarılar" },
    en: { okuyor: "Recla is reading…", olcuyor: "Measuring three gauges…", yaziyor: "Writing the offer…",
      canli: "live diagnosis", ornek: "example · fictional business", hata: "The diagnosis didn't run; showing an example.",
      yogun: "Today's diagnoses are used up; try again tomorrow. An example is shown below.", eksik: "Business name and city are required.",
      sel: "Too many tries in a short time; try again in a moment. An example is shown below.",
      nerede: "Where your customer is", gosterge: "Three gauges", proje: "First project", kabul: "Acceptance condition",
      butce: "Daily budget", onbes: "Fifteen seconds", paket: "First step", uyari: "Warning", sure: "seconds",
      devam: "Rest of the example: acceptance condition, budget, fifteen-second offer, first step, warnings" }
  };
  function dil() { return (document.documentElement.lang || "tr").slice(0, 2) === "en" ? "en" : "tr"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ders(k) { return k ? ' <code class="k">' + esc(k) + "</code>" : ""; }
  function satir(baslik, govde, k) {
    if (!govde) return "";   // #779: kaynağı yayında görünmeyen örnek satırı basılmaz
    return '<div class="rc-satir"><span>' + esc(baslik) + "</span><p>" + esc(govde) + ders(k) + "</p></div>";
  }
  function bar(g, azHareket) {
    // Sunucu sayıyı vermediyse çubuk BASILMAZ. Varsayılan koymak (38/40) uydurma sayı demekti;
    // kutu yalnız gelen JSON'u gösterir, kendi sayısını yazmaz (XJUqWH34).
    if (typeof g.baslangic !== "number" || typeof g.cita !== "number") return "";
    var d = Math.max(0, Math.min(100, g.baslangic)), c = Math.max(0, Math.min(100, g.cita));
    return '<div class="rc-esik"><span class="rc-esik-ad">' + esc(g.ad) + (g.en_kisa ? " ·" : "") + '</span>'
      + '<span class="rc-esik-ray"><i style="width:' + (azHareket ? d : 0) + '%" data-hedef="' + d + '"></i>'
      + '<b style="left:' + c + '%"></b></span>'
      + '<span class="rc-esik-sayi">' + d + " → " + c + "</span></div>";
  }
  function kart(t, etiket, sure, azHareket, kisa) {
    var l = L[dil()];
    var h = '<div class="rc-sonuc"><div class="rc-sonuc-ust"><b>' + esc(t.isletme) + "</b> · " + esc(t.sehir)
      + ' <span class="rc-etiket">' + esc(etiket) + "</span>"
      + (sure ? ' <span class="rc-etiket">' + sure + " " + l.sure + "</span>" : "") + "</div>";
    h += satir(l.nerede, t.farkindalik.ad + " · " + t.sofistikasyon.ad + ". " + t.eslesme.cumle, t.eslesme.ders);
    h += '<div class="rc-satir"><span>' + esc(l.gosterge) + "</span><div>"
      + t.gostergeler.map(function (g) { return bar(g, azHareket); }).join("")
      + "<p class=\"rc-hamle\">" + esc((t.gostergeler.filter(function (g) { return g.en_kisa; })[0] || t.gostergeler[0]).hamle)
      + ders((t.gostergeler.filter(function (g) { return g.en_kisa; })[0] || t.gostergeler[0]).ders) + "</p></div></div>";
    h += satir(l.proje, t.proje.ad + ". " + t.proje.neden, t.proje.ders);
    // ÖRNEK kart kısa basılır: ilk üç satır açık, kalanı tık arkasında. Ziyaretçinin KENDİ sonucu her zaman tam.
    // Sebep ölçüldü (F7 öz-denetim 1. tur): tam örnek mobilde ≈1800 px tutuyor, denetçi şeridini 4. ekrana itiyordu.
    if (kisa) h += '<details class="rc-devam"><summary>' + esc(l.devam) + "</summary>";
    h += satir(l.kabul, t.proje.kabul_sarti.metin, t.proje.kabul_sarti.ders);
    h += satir(l.butce, t.proje.gunluk_butce.metin, t.proje.gunluk_butce.ders);
    h += '<div class="rc-satir"><span>' + esc(l.onbes) + '</span><p class="rc-teklif">' + esc(t.teklif_15sn.metin) + ders(t.teklif_15sn.ders) + "</p></div>";
    h += satir(l.paket, t.paket.ad + " · " + t.paket.ucret + ". " + t.paket.sonrasi, t.paket.ders);
    t.uyarilar.forEach(function (u) { h += satir(l.uyari, u.metin, u.ders); });
    if (kisa) h += "</details>";
    return h + "</div>";
  }
  function doldur(kok) {
    // c2 · üçüncü aşama: çubuklar 38'den kendi değerine akar. reduced-motion'da zaten dolu basıldı.
    var azHareket = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (azHareket) return;
    requestAnimationFrame(function () {
      kok.querySelectorAll(".rc-esik-ray i[data-hedef]").forEach(function (el, i) {
        setTimeout(function () { el.style.width = el.getAttribute("data-hedef") + "%"; }, 120 + i * 140);
      });
    });
  }
  function kur(kok) {
    var isletme = kok.querySelector("[data-isletme]"), sehir = kok.querySelector("[data-sehir]"),
        buton = kok.querySelector("[data-calistir]"), cikti = kok.querySelector("[data-cikti]"),
        durum = kok.querySelector("[data-durum]");
    var ornekler = [];
    try { ornekler = JSON.parse(kok.getAttribute("data-ornek") || "[]"); } catch (e) { ornekler = []; }
    var sira = 0;
    function ornekGoster() {
      if (!ornekler.length) return;
      cikti.innerHTML = kart(ornekler[sira % ornekler.length], L[dil()].ornek, null, true, true);
      sira++;
    }
    ornekGoster();
    window.RC_KUTU_YENILE = ornekGoster;
    buton.addEventListener("click", function () {
      var l = L[dil()], ad = (isletme.value || "").trim(), s = (sehir.value || "").trim();
      if (ad.length < 2 || s.length < 2) { durum.textContent = l.eksik; (ad.length < 2 ? isletme : sehir).focus(); return; }
      buton.disabled = true; durum.textContent = l.okuyor; kok.classList.add("calisiyor");
      var t1 = setTimeout(function () { durum.textContent = l.olcuyor; }, 2500);
      var t2 = setTimeout(function () { durum.textContent = l.yaziyor; }, 6000);
      var t0 = Date.now();
      var ac = ("AbortController" in window) ? new AbortController() : null;
      var zam = ac ? setTimeout(function () { ac.abort(); }, 28000) : null;
      fetch("/api/isletme", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isletme: ad, sehir: s, kaynak: location.href.split("#")[0] }),
        signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.json().then(function (j) { return { kod: r.status, j: j }; }); })
        .then(function (x) {
          // O20: rate_sel = ani sel sınırı (2 dk'da 6) → "biraz sonra"; rate_ip / rate_total / rate → günlük hak, "yarın".
          if (x.kod === 429) { durum.textContent = x.j && x.j.reason === "rate_sel" ? l.sel : l.yogun; ornekGoster(); return; }
          if (!x.j || x.j.ok !== true || !x.j.teshis) throw new Error("teshis yok");
          var t = x.j.teshis; t.isletme = ad; t.sehir = s;
          cikti.innerHTML = kart(t, l.canli, Math.round((Date.now() - t0) / 1000), false);
          doldur(cikti); durum.textContent = "";
        })
        .catch(function () { durum.textContent = l.hata; ornekGoster(); })
        .then(function () { clearTimeout(t1); clearTimeout(t2); if (zam) clearTimeout(zam); buton.disabled = false; kok.classList.remove("calisiyor"); });
    });
  }
  document.querySelectorAll("[data-isletme-kutusu]").forEach(kur);
})();
