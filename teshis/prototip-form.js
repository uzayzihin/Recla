(function () {
  // /teshis formu → /api/teshis (DKS §AX4, 13 Eki). Önceki sürüm prototip kapısıydı: /api/teshis isteğini reddedip teşekkür sayfasına
  // geçiyordu; #162 birleşince canlı formun TEK betiği oldu ve talep n8n'e hiç gitmedi (ölçüldü 13 Eki, canlı _js/403ca9916e.js).
  // Teşekkür sayfasına YALNIZ sunucu {success:true} dönünce geçilir (CLAUDE.md §3: sessiz "alındı" yok). Dosya adı yönlendirme ve
  // sürüm kuralları (vercel.json · kur_magician HIZ_SURUM) için aynı kaldı.
  var ANAHTAR = "rc-teshis-prototip", HEDEF = "/tesekkur";
  var T = {
    tr: { gonder: "Gönderiliyor…", eksik: "Üç alan gerekli: ad, telefon, işletme adı.", tel: "Telefon numarası eksik görünüyor; en az on rakam gerekir.", eposta: "E-posta adresi bu haliyle geçersiz.",
          hata: 'Gönderilemedi. Bir daha dene ya da ara: <a class="tel" href="tel:+905352072606">0535 207 26 06</a>' },
    en: { gonder: "Sending…", eksik: "Three fields are required: name, phone, business name.", tel: "The phone number looks incomplete; at least ten digits are needed.", eposta: "That email address doesn't look valid.",
          hata: 'Couldn’t send. Try again or call: <a class="tel" href="tel:+905352072606">+90 535 207 26 06</a>' }
  };
  var TEL = /^\+\d{10,15}$/, EP = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function dil() { return document.documentElement.lang === "en" ? "en" : "tr"; }
  function telNorm(t) { var x = String(t || "").replace(/[^\d+]/g, ""); if (x.indexOf("00") === 0) x = "+" + x.slice(2); if (/^0\d{10}$/.test(x)) x = "+90" + x.slice(1); else if (/^5\d{9}$/.test(x)) x = "+90" + x; else if (/^90\d{10}$/.test(x)) x = "+" + x; return x; }
  function telGoster(x) { return /^\+90\d{10}$/.test(x) ? "0" + x.slice(3, 6) + " " + x.slice(6, 9) + " " + x.slice(9, 11) + " " + x.slice(11, 13) : x; }
  function siteKur(f) {   // "Sitem yok" işaretliyse adres alanı kapanır ve zorunlu olmaz; değilse adres zorunlu
    if (!f.site_adresi || !f.sitem_yok) return;
    var yok = f.sitem_yok.checked; f.site_adresi.disabled = yok; f.site_adresi.required = !yok;
  }
  document.addEventListener("change", function (e) { var f = e.target && e.target.form; if (f && f.matches && f.matches("form[data-teshis]") && e.target.name === "sitem_yok") siteKur(f); });
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.matches || !f.matches("form[data-teshis]")) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var d = T[dil()], durum = f.querySelector("[data-durum]"), btn = f.querySelector("[data-gonder]");
    function mesaj(html, hata) { if (!durum) return; durum.innerHTML = html || ""; durum.classList.toggle("hata", !!hata); }
    var ad = (f.ad && f.ad.value || "").trim(), is = (f.isletme && f.isletme.value || "").trim(), tel = telNorm(f.telefon && f.telefon.value), ep = (f.eposta && f.eposta.value || "").trim().toLowerCase();
    var yok = !!(f.sitem_yok && f.sitem_yok.checked), site = f.site_adresi ? f.site_adresi.value.trim() : "";
    siteKur(f);
    if (ad.length < 2 || is.length < 2) { mesaj(d.eksik, true); (ad.length < 2 ? f.ad : f.isletme).focus(); return; }
    if (!TEL.test(tel)) { mesaj(d.tel, true); f.telefon.focus(); return; }
    if (f.site_adresi && !yok && !f.site_adresi.reportValidity()) return;   // adres ya da "Sitem yok": required + pattern, tarayıcının kendi uyarısı (yeni metin yok, COPY kuyruğu)
    if (ep && !EP.test(ep)) { mesaj(d.eposta, true); f.eposta.focus(); return; }
    if (f.web && f.web.value) return;          // bal küpü: sessiz; sunucu da aynı alanı düşürür
    var veri = { ad: ad, telefon: tel, isletme: is, eposta: ep || null, iys_eposta: !!(f.iys_eposta && f.iys_eposta.checked && ep),
                 site_adresi: yok ? "" : site, sitem_yok: yok, dil: dil(), kaynak: location.href.split("#")[0] };
    if (btn) btn.disabled = true; mesaj(d.gonder, false);
    var ac = ("AbortController" in window) ? new AbortController() : null, zam = ac ? setTimeout(function () { ac.abort(); }, 15000) : null, tamam = false;
    fetch("/api/teshis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(veri), signal: ac ? ac.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        if (!j || j.success !== true) throw new Error("success yok");
        tamam = true;
        try { sessionStorage.setItem(ANAHTAR, JSON.stringify({ ad: ad, isletme: is, tel: telGoster(tel), eposta: !!ep, iys: veri.iys_eposta })); } catch (x) {}
        location.assign(HEDEF);
      })
      .catch(function () { mesaj(d.hata, true); })
      .then(function () { if (zam) clearTimeout(zam); if (!tamam && btn) btn.disabled = false; });
  }, true);
})();
