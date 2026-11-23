/* Hareket defteri (0103) · /robots ve /robots/hareket · derlemesiz canlı okuma: /robots/hareket-defter.json (vercel rewrite → anon
   okuyucu robot_hareket_defter_oku). Kaynak izi a0GjG6td · kareler-ocr.jsonl:7568 "Log everything - every action auditable".
   Sahte canlılık yok: "Canlı" yalnız toplayıcının son turu (nabız) ≤ 15 dk ise yazar; yaş SUNUCU saatiyle ölçülür (istemci saati
   yanlış olabilir); daha eskiyse "toplayıcı durdu", uç sonradan yanıt vermezse "bağlantı yok"; hiç bağlanmadıysa basılı metin kalır.
   Yalnız görünür sekmede okur (document.hidden).
   Satırda yalnız kapalı küme kodu + süzgeçten geçmiş açıklama vardır; komut, yol, içerik, kişi/iş ortağı adı uçta da yok. */
(function () {
  "use strict";
  var KOK = document.querySelector("[data-hd]");
  if (!KOK || !window.fetch) return;
  var KIP = KOK.getAttribute("data-hd") === "ozet" ? "ozet" : "tam";
  var UC = "/robots/hareket-defter.json";
  var N = KIP === "ozet" ? 8 : 100;
  var VERI = null, EK = [], SINIF = null, YUKLENIYOR = false, KOPUK = false, CANLI_DK = 15, ALINDI = 0;
  var AD = {
    d: { okunan: ["okundu", "read"], yapilan: ["yapıldı", "done"], uretilen: ["üretildi", "produced"],
         reddedilen: ["reddedildi", "refused"], sonucsuz: ["sonucu gelmedi", "no result"], gelen: ["gelen mesaj", "incoming message"] },
    dsinif: { okunan: "s-notr", yapilan: "s-iyi", uretilen: "s-iyi", reddedilen: "s-kotu", sonucsuz: "s-orta", gelen: "s-notr" },
    k: { ust: ["lider probot", "lead probot"], alt_ajan: ["asistan probot", "assistant probot"], is_akisi: ["iş akışı probotu", "workflow probot"],
         masaustu: ["masaüstü probotu", "desktop probot"] },
    s: { komut: ["komut", "command"], okuma: ["okuma", "read"], yazma: ["yazma", "write"], arama: ["arama", "search"],
         alt_ajan: ["asistan açtı", "opened an assistant"], tarayici: ["tarayıcı", "browser"], rapor: ["rapor", "report"], diger: ["araç", "tool"] },
    r: { izin: ["izin reddi", "permission refused"], cikis: ["çıkış kodu ≠ 0", "exit code ≠ 0"], zaman: ["zaman aşımı", "timeout"],
         arac: ["kullanım hatası", "usage error"], kesilen: ["insan kesti", "stopped by a person"], diger: ["hata", "error"] },
    ay: [["Oca", "Jan"], ["Şub", "Feb"], ["Mar", "Mar"], ["Nis", "Apr"], ["May", "May"], ["Haz", "Jun"], ["Tem", "Jul"],
         ["Ağu", "Aug"], ["Eyl", "Sep"], ["Eki", "Oct"], ["Kas", "Nov"], ["Ara", "Dec"]]
  };
  function en() { return document.documentElement.lang === "en"; }
  function s(ikili) { return ikili ? ikili[en() ? 1 : 0] : ""; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sayi(n) { return Number(n || 0).toLocaleString(en() ? "en-US" : "tr-TR"); }
  function tarih(iso, saatli) {
    var d = new Date(iso); if (isNaN(d)) return "";
    var g = d.getDate() + " " + s(AD.ay[d.getMonth()]);
    if (!saatli) return g;
    return g + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
  }
  function simdiSunucu() {             // sunucunun "simdi"si + yanıttan bu yana geçen süre (istemci saatinden bağımsız)
    var s0 = VERI && Date.parse(VERI.simdi);
    return s0 ? s0 + (Date.now() - ALINDI) : Date.now();
  }
  function once(iso) {
    var dk = Math.max(0, Math.round((simdiSunucu() - new Date(iso).getTime()) / 60000));
    if (dk < 60) return en() ? dk + " min ago" : dk + " dk önce";
    var sa = Math.round(dk / 60);
    return en() ? sa + " h ago" : sa + " sa önce";
  }
  function yuzde(kayip, dokum) {
    if (!dokum) return "0";
    var y = 100 * kayip / dokum;
    return (y === 0 ? "0" : y < 0.01 ? "<0,01" : y.toFixed(2).replace(".", en() ? "." : ","));
  }
  function statik() {
    KOK.querySelectorAll("[data-hd-en]").forEach(function (e) {
      if (!e.hasAttribute("data-hd-tr")) e.setAttribute("data-hd-tr", e.innerHTML);
      e.innerHTML = en() ? e.getAttribute("data-hd-en") : e.getAttribute("data-hd-tr");
    });
  }
  function hesapAd(h, u) {
    var ad = h ? s(["Hesap ", "Account "]) + h : s(["Hesabı ölçülemedi", "Account not measured"]);
    return u ? s(["Öteki Mac · ", "Other Mac · "]) + ad : ad;
  }
  function milyar(n) {
    var m = Number(n || 0) / 1e9;
    return (m >= 10 ? m.toFixed(1) : m.toFixed(2)).replace(".", en() ? "." : ",") + s([" milyar", " billion"]);
  }
  function satir(r) {
    var tur = r.d === "gelen" ? "" : s(AD.s[r.s] || AD.s.diger);
    var ack = r.t ? esc(r.t) : r.g ? '<span class="hk-alt">' + s(["ayrıntı gizli (gizlilik)", "detail hidden (privacy)"]) + "</span>" : "";
    var ret = r.r ? " · " + esc(s(AD.r[r.r])) : "";
    return '<li class="hk-s"><time datetime="' + esc(r.z) + '"><span class="hk-gun">' + esc(tarih(r.z)) + "</span>"
      + esc(tarih(r.z, true).split(" ").pop()) + '</time><span class="hk-is"><span class="hk-r">' + esc(s(AD.k[r.k]))
      + "</span> " + (ack ? '<span class="hk-alt">' + esc(tur) + " · </span>" + ack : esc(tur))
      + ' <span class="hk-alt">· ' + esc(hesapAd(r.h, r.u)) + "</span>"
      + ret + '</span><span class="hk-sonuc ' + (AD.dsinif[r.d] || "s-notr") + '">' + esc(s(AD.d[r.d])) + "</span></li>";
  }
  function ciz() {
    statik();
    var durum = KOK.querySelector("[data-hd-durum]");
    if (!VERI) return;
    var m = VERI.mutabakat || {}, t = VERI.toplam || {};
    var kayip = Math.max(0, (m.dokum || 0) - (m.defter || 0) - (m.bekleyen || 0));
    var tur = VERI.son_tur || VERI.son_yazim;
    var yas = tur ? (simdiSunucu() - new Date(tur).getTime()) / 60000 : Infinity;
    var etiket = !tur ? "" : KOPUK
      ? '<span class="hk-durdu">' + s(["Bağlantı yok · son veri ", "No connection · last data "]) + esc(once(tur)) + "</span> · "
      : yas <= CANLI_DK
        ? '<span class="hk-nokta"></span><span class="hk-canli">' + s(["Canlı · son tur ", "Live · last run "]) + esc(once(tur)) + "</span> · "
        : '<span class="hk-durdu">' + s(["Toplayıcı durdu · son tur ", "Collector stopped · last run "]) + esc(once(tur)) + "</span> · ";
    if (durum) {
      durum.innerHTML = etiket + s(["Dökümde ", "In the run logs "]) + "<b>" + sayi(m.dokum) + "</b>" + s([" hareket · defterde ", " actions · in the ledger "])
        + "<b>" + sayi(m.defter) + "</b>" + (m.bekleyen ? s([" · sonucu bekleyen ", " · awaiting result "]) + sayi(m.bekleyen) : "")
        + s([" · kayıp ", " · lost "]) + "<b>" + sayi(kayip) + " (" + (en() ? yuzde(kayip, m.dokum) + "%" : "%" + yuzde(kayip, m.dokum)) + ")</b>"
        + (t.ilk ? s([" · ilk kayıt ", " · first record "]) + esc(tarih(t.ilk)) : "");
    }
    var sayac = KOK.querySelector("[data-hd-sayac]");
    if (sayac) {
      sayac.innerHTML = ["okunan", "yapilan", "uretilen", "reddedilen", "sonucsuz", "gelen"].map(function (d) {
        return '<button type="button" class="hd-tus" data-hd-sinif="' + d + '" aria-pressed="' + (SINIF === d) + '"><b>'
          + sayi(t[d]) + "</b> " + esc(s(AD.d[d])) + "</button>";
      }).join(" ") + (t.gizli ? '<span class="hk-alt"> · ' + sayi(t.gizli) + s([" satırın açıklaması gizli (gizlilik)",
        " rows with hidden detail (privacy)"]) + "</span>" : "");
    }
    var hesap = KOK.querySelector("[data-hd-hesap]");
    if (hesap && VERI.hesaplar) {
      hesap.innerHTML = '<table class="hd-tablo"><thead><tr><th>' + s(["Hesap", "Account"]) + "</th><th>" + s(["Kayıp", "Lost"])
        + "</th><th>" + s(["Araç çağrısı", "Tool calls"]) + "</th><th>" + s(["Jeton", "Model text units"]) + "</th><th>"
        + s(["Dökümde", "In logs"]) + "</th><th>" + s(["Defterde", "In ledger"]) + "</th></tr></thead><tbody>" + VERI.hesaplar.map(function (h) {
          var k = Math.max(0, (h.dokum || 0) - (h.defter || 0) - (h.bekleyen || 0));
          return "<tr><td>" + esc(hesapAd(h.h, h.u)) + "</td><td>" + sayi(k) + " (" + (en() ? yuzde(k, h.dokum) + "%" : "%"
            + yuzde(k, h.dokum)) + ")</td><td>" + sayi(h.arac) + "</td><td>" + esc(milyar(h.jeton)) + "</td><td>"
            + sayi(h.dokum) + "</td><td>" + sayi(h.defter) + "</td></tr>";
        }).join("") + '</tbody></table><p class="hk-alt">' + s([
          "Hesap = bu bilgisayarda çalışan yapay zekâ hesabı (numara: önce bu kullanıcının hesapları, sonra öteki kullanıcılarınki; "
          + "e-posta yazılmaz). Hesabı ölçülemedi = uygulamada oturum kaydı olmayan döküm (ekransız probot koşusu ya da silinmiş eski "
          + "oturum olabilir; ayrımı ölçülmedi); hangi hesapta koştuğu tahmin edilmez. Öteki Mac = aynı bilgisayardaki öteki kullanıcılar: yalnız sayı, "
          + "açıklama yayımlanmaz. Jeton = modelin işlediği metin birimi, önbellekten yeniden okunan dahil (toplamın çoğu önbellek).",
          "Account = an AI account running on this computer (this user's accounts first, then the other users'; no email shown). "
          + "Account not measured = a run log the app has no record of (a probot run without a screen or an old deleted "
          + "run; not measured which); its account is not guessed. Other Mac = the other users on the same computer: counts only, no "
          + "descriptions published. Model text units include text re-read from cache (most of the total is cache)."]) + "</p>";
    }
    var gunluk = KOK.querySelector("[data-hd-gunluk]");
    if (gunluk && VERI.gunluk) {
      gunluk.innerHTML = '<table class="hd-tablo"><thead><tr><th>' + s(["Gün", "Day"]) + "</th><th>" + s(["Kayıp", "Lost"])
        + "</th><th>" + s(["Dökümde", "In logs"]) + "</th><th>" + s(["Defterde", "In ledger"]) + "</th><th>" + s(["Okunan", "Read"])
        + "</th><th>" + s(["Yapılan", "Done"]) + "</th><th>" + s(["Üretilen", "Produced"]) + "</th><th>" + s(["Reddedilen", "Refused"])
        + "</th></tr></thead><tbody>"
        + VERI.gunluk.map(function (g) {
          var c = g.sinif || {}, k = g.dokum == null ? null : Math.max(0, g.dokum - g.defter - (g.bekleyen || 0));
          return "<tr><td>" + esc(tarih(g.gun + "T12:00:00Z")) + "</td><td>" + (k == null ? "·" : sayi(k)) + "</td><td>"
            + (g.dokum == null ? "·" : sayi(g.dokum)) + "</td><td>" + (g.defter == null ? "·" : sayi(g.defter)) + "</td><td>" + sayi(c.okunan)
            + "</td><td>" + sayi(c.yapilan) + "</td><td>" + sayi(c.uretilen) + "</td><td>" + sayi(c.reddedilen) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    var liste = KOK.querySelector("[data-hd-liste]");
    if (liste) liste.innerHTML = (VERI.satirlar || []).concat(EK).map(satir).join("");
    var daha = KOK.querySelector("[data-hd-daha]");
    if (daha) daha.hidden = !(VERI.satirlar || []).length;
  }
  function adres(son) {
    return UC + "?n=" + N + (son ? "&once=" + encodeURIComponent(son.z) + "&once_i=" + encodeURIComponent(son.i) : "")
      + (SINIF ? "&sinif=" + SINIF : "");
  }
  function yenile() {
    if (document.hidden || YUKLENIYOR) return;
    YUKLENIYOR = true;
    fetch(adres(), { cache: "no-store" }).then(function (y) { return y.ok ? y.json() : null; }).then(function (d) {
      YUKLENIYOR = false;
      if (d && d.surum === 1) { VERI = d; ALINDI = Date.now(); EK = []; KOPUK = false; ciz(); }
      else if (VERI) { KOPUK = true; ciz(); }
    }).catch(function () { YUKLENIYOR = false; if (VERI) { KOPUK = true; ciz(); } });
  }
  KOK.addEventListener("click", function (e) {
    var b = e.target.closest("[data-hd-sinif]");
    if (b) { var d = b.getAttribute("data-hd-sinif"); SINIF = SINIF === d ? null : d; yenile(); return; }
    if (e.target.closest("[data-hd-daha]") && VERI) {
      var hepsi = (VERI.satirlar || []).concat(EK), son = hepsi[hepsi.length - 1];
      if (!son) return;
      fetch(adres(son), { cache: "no-store" }).then(function (y) { return y.ok ? y.json() : null; }).then(function (d) {
        if (d && d.satirlar) { EK = EK.concat(d.satirlar); ciz(); }
      }).catch(function () {});
    }
  });
  new MutationObserver(ciz).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) yenile(); });
  statik();
  yenile();
  setInterval(yenile, 60000);
})();
