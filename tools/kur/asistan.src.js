/* Recla site asistanı · E dalgası "asistan" (E-ADIMI-UYGULAMA.md madde 18) · şef Recla Move [2480c3] · 2 Eki 2026
   Ne yapar: sağ alttaki küçük sohbet düğmesi (S13: yeşil pilli, iki gözlü, kaynak kodlu robot · S15: küçük, sonradan çıkar) bir pencere açar.
   Pencere kendini yapay zekâ diye tanıtır (K1561 qfuuvKcC ASR:277 · K1656 01M02GSQ ASR:53), YALNIZ aşağıdaki bilgi tabanından cevap verir
   (her parça sitede yayımlı cümlenin birebir kopyası, kaynağıyla), fiyat ve müsaitlik uydurmaz (K1737 rIteXPSs OCR:887 · K1709 Fg2iLiUL OCR:1334),
   altında hep "insanla görüş" yolu durur (K1731 rXr1tswR OCR:192, ZAYIF).
   Prototip: yapay zekâ çağrısı YOK, ağ isteği YOK (ücretli çağrı 0). Yazılan soru sayfadan çıkmaz; eşleme tarayıcıda anahtar kelimeyle yapılır.
   Fiyat (madde 16, iki yol): varsayılan ana sayfanın fiyat cümlesi (Yetkili 30 Kas: aylık sabit abonelik + getirdiği satışlardan %1,5-6 komisyon; eski ders çapası Bodmxk4H · FKndB1AL · vnigEOnG). İkinci yol "fiyat görüşmede"
   (sitenin bugünkü cümlesi, ders 01M0YYWE ASR:424) betik etiketinde data-fiyat="gorusmede" ile açılır; sayfa içinde seçici yok (A20 · V3).
   Sayfada [data-sohbet] düğmesi varsa (ana sayfa) o düğme devralınır, eski yer tutucu pencere (#sohbet-penceresi) kapalı kalır.
   Bu dosya KAYNAKTIR (tasarım dosyası, yayımlanmaz). Basım: python3 tools/kur/kur_asistan.py → prototip/asistan.js: yorumlar ve iç alanlar
   (dosya · dayanak · kimlik) süzülür, robot simgesi index.html'deki düğmeden gömülür; GİZLİLİK süzgeci (iç yol, fiş, commit, unvan, saat damgası) 0 değilse basılmaz.
   Sınama: node --test tools/kur/asistan_sina.test.mjs · node tools/kur/asistan_olc.mjs */
(function () {
  "use strict";
  if (window.__raAsistan) return; window.__raAsistan = 1;
  var d = document, kok = d.documentElement;
  var yol = (location.pathname || "/").replace(/\.html$/, "").replace(/\/index$/, "").replace(/(.)\/$/, "$1") || "/";
  // Kendi sohbeti ya da karşılaştırma kopyası olan yüzeylerde açılmaz (parça json "haric" ile aynı liste).
  if (/^\/(app|pb|karsilastirma|palet|robotla-konus|randevu)(\/|$)/.test(yol)) return;
  if (/^en/i.test(kok.getAttribute("lang") || "")) return; // EN bilgi tabanı yok (açık kalan)

  var BILGI = /*BILGI*/{
    "surum": "2026-10-02",
    "karsilama": "Merhaba. Ben Recla'nın yapay zekâ asistanıyım; insan değilim. Recla hakkında sorunu yaz ya da aşağıdan seç.",
    "acilis": ["recla", "fiyat", "sure", "kanit", "musaitlik", "kimsin"],
    "girisler": [
      {"id": "recla", "soru": "Recla ne yapar?",
       "anahtar": ["recla nedir", "recla ne", "ne yapar", "ne yapiyor", "ne is yap", "hizmet", "ne sunu", "nasil calis", "ne ise yarar"],
       "giris": "Sitede Recla kendini böyle anlatıyor:",
       "parcalar": [
         {"metin": "Adını yapay zekâ cevaplarına taşımak için eksik olanı ölçer, onayınla sırasıyla kurarım.", "alinti": true, "kaynak": {"ad": "Ana sayfa", "yol": "/#hero"}, "dosya": "index.html", "tur": "site"},
         {"metin": "Sitesi olan ve alıcısı beklediği kadar gelmeyen işletmeler için. İlk adım ücretsiz alıcı kaçağı teşhisi.", "kaynak": {"ad": "Ana sayfa", "yol": "/#hero"}, "dosya": "index.html", "tur": "site"},
         {"metin": "Üç adım: kaçak teşhis edilir, onu kapatan sistem kurulur, kurulunca gelen alıcı takip edilir.", "kaynak": {"ad": "Ana sayfa · misyon", "yol": "/#misyon"}, "dosya": "index.html", "tur": "site"}],
       "baglar": [{"ad": "Teşhis formuna git", "yol": "/#teshis-formu"}],
       "sonraki": ["fiyat", "kimin", "kanit"]},
      {"id": "fiyat", "soru": "Ne kadar tutar?",
       "anahtar": ["fiyat", "ucret", "kac para", "ne kadar para", "ne kadar tutar", "tutar", "pahali", "dolar", "kac tl", "maliyet", "abonelik ucret", "ne kadar oder"],
       "secenek": {
         "aylik": [
           {"metin": "Teşhis ücretsiz.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"},
           {"metin": "Aylık sabit abonelik ve Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon alınır; abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"},
           {"metin": "Başlangıç'ın ve aboneliğin kapsamı teşhisten sonraki görüşmede birlikte yazılır.", "kaynak": {"ad": "Ana sayfa · nasıl başlanır", "yol": "/#teklif"}, "dosya": "index.html", "tur": "site"}],
         "gorusmede": [
           {"metin": "Teşhis ücretsiz.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"},
           {"metin": "Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.", "kaynak": {"ad": "Ana sayfa · nasıl başlanır", "yol": "/#teklif"}, "dosya": "index.html", "tur": "site"}]},
       "sonraki": ["odeme", "iptal", "musaitlik"]},
      {"id": "sure", "soru": "Ne kadar sürer?",
       "anahtar": ["ne kadar sur", "sure", "kac gun", "kac dakika", "kac saat", "ne zaman bit", "uzun sur", "ne kadar zaman"],
       "parcalar": [
         {"metin": "Üç motorlu ilk ölçümün bir iş ortağı için süresi henüz ölçülmedi; ölçmenin kapsamı teşhiste yazılır.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["musaitlik", "fiyat", "garanti"]},
      {"id": "garanti", "soru": "Garanti veriyor musunuz?",
       "anahtar": ["garanti", "kesin sonuc", "sonuc soz", "sonuc garanti"],
       "parcalar": [
         {"metin": "Hayır, sonuç garantisi verilmez.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["kanit", "ornek", "kimin"]},
      {"id": "kanit", "soru": "Kanıtınız var mı?",
       "anahtar": ["kanit", "sonuc", "referans", "kayit", "kayd", "log", "hareket defter", "gercek mi", "guven", "ispat"],
       "parcalar": [
         {"metin": "İş ortağı sonucu henüz sıfır. Robotların yaptığı işler saatiyle, robotuyla, türüyle ve sonucuyla hareket defterinde duruyor; geçmeyenler de listede.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "baglar": [{"ad": "Robotların hareket defteri", "yol": "/robots/hareket"}],
       "sonraki": ["ornek", "garanti", "mesaj"]},
      {"id": "ornek", "soru": "Ölçülmüş bir örnek var mı?",
       "anahtar": ["ornek", "vaka", "olculmus", "oncesi sonrasi", "daha once kim"],
       "parcalar": [
         {"metin": "Evet: adı gizli bir danışmanlık firması, taban 0/6 (22 Eylül 2026); sonrası henüz ölçülmedi. İş ortağı sonucu henüz yok.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "baglar": [{"ad": "Vakayı gör", "yol": "/vaka/danismanlik-gorunurluk"}],
       "sonraki": ["kanit", "geo", "fiyat"]},
      {"id": "odeme", "soru": "Ödemeyi nasıl yaparım?",
       "anahtar": ["odeme", "kart", "havale", "fatura", "nasil ode", "kredi"],
       "parcalar": [
         {"metin": "E-fatura ve banka havalesiyle; kart bilgisi alınmaz.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["fiyat", "iptal", "veri"]},
      {"id": "iptal", "soru": "Aboneliği nasıl iptal ederim?",
       "anahtar": ["iptal", "vazgec", "birak", "ayril", "abonelik bit", "nasil bitir", "sozlesme"],
       "parcalar": [
         {"metin": "E-postayla yazılı bildirim yeterlidir; abonelik dönem sonuna kadar aktif kalır.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["fiyat", "odeme", "insan"]},
      {"id": "sifre", "soru": "Sitemin şifresini verecek miyim?",
       "anahtar": ["sifre", "parola", "erisim", "yetki", "hesabim", "giris bilgi"],
       "parcalar": [
         {"metin": "Şifre yok. Kendi hesabında yetki verirsin, istediğin an geri alırsın.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["veri", "mesaj", "recla"]},
      {"id": "arama", "soru": "Beni arayıp sıkıştırır mısınız?",
       "anahtar": ["arayip", "arar mi", "ararmi", "sikistir", "rahatsiz", "israr", "telefonla", "beni ara", "pesimi"],
       "parcalar": [
         {"metin": "Bir kez aranırsın. Cevap yoksa bir hatırlatma, sonra biter.", "kaynak": {"ad": "Ana sayfa · sık sorulanlar", "yol": "/#sss"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["veri", "musaitlik", "insan"]},
      {"id": "kimin", "soru": "Kimler için?",
       "anahtar": ["kim icin", "kimler icin", "bana uygun", "uygun mu", "benim icin", "hangi isletme", "kimlere", "isime yarar"],
       "parcalar": [
         {"metin": "Kim için: sitesi olan, işini zaten yapan ve adının yapay zekâ cevaplarında geçip geçmediğini bilmek isteyen işletme.", "kaynak": {"ad": "Ana sayfa · söylenmemiş şey yok", "yol": "/#itiraz"}, "dosya": "index.html", "tur": "site"},
         {"metin": "Kim için değil: görünürlüğü olmayan bir işi var etmesini bekleyen; sonuç garantisi arayan.", "kaynak": {"ad": "Ana sayfa · söylenmemiş şey yok", "yol": "/#itiraz"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["recla", "geo", "fiyat"]},
      {"id": "geo", "soru": "GEO nedir?",
       "anahtar": ["geo", "gorunur", "chatgpt", "gemini", "perplexity", "yapay zeka cevap", "yapay zekada", "seo", "anilmak", "aramada cik"],
       "parcalar": [
         {"metin": "GEO: yapay zekâ cevaplarında görünür olmak.", "kaynak": {"ad": "Ana sayfa · GEO robotu", "yol": "/#geo"}, "dosya": "index.html", "tur": "site"},
         {"metin": "Yapay zekâ seni anmıyorsa, GEO robotu önce nerede durduğunu ölçer, sonra neyin düzelmesi gerektiğini sırasıyla listeler.", "kaynak": {"ad": "Ana sayfa · GEO robotu", "yol": "/#geo"}, "dosya": "index.html", "tur": "site"}],
       "baglar": [{"ad": "GEO robotu", "yol": "/geo"}],
       "sonraki": ["ornek", "sure", "fiyat"]},
      {"id": "sirket", "soru": "Recla'yı kim yapıyor?",
       "anahtar": ["sirket", "adres", "neredesiniz", "nerdesiniz", "ofis", "kim kurdu", "kurucu", "pcs", "kim yapi", "teknopark", "mersis", "firma kim"],
       "parcalar": [
         {"metin": "PCS Yazılım Organizasyon Limited Şirketi, İstanbul Halkalı merkezli bir yazılım şirketi.", "kaynak": {"ad": "Hakkımızda", "yol": "/hakkimizda"}, "dosya": "hakkimizda.html", "tur": "site"},
         {"metin": "Zaim Teknopark · Halkalı Merkez Mah. Halkalı Cad. 281/24 No:53 Küçükçekmece/İSTANBUL", "kaynak": {"ad": "İletişim", "yol": "/iletisim"}, "dosya": "iletisim.html", "tur": "site"}],
       "baglar": [{"ad": "Hakkımızda", "yol": "/hakkimizda"}],
       "sonraki": ["recla", "kanit", "insan"]},
      {"id": "musaitlik", "soru": "Ne zaman görüşebiliriz?",
       "anahtar": ["musait", "bos saat", "randevu", "ne zaman gorus", "gorusme saat", "yarin", "bugun", "takvim", "saat ver", "gorusebil", "bu hafta"],
       "parcalar": [
         {"metin": "Boş saatleri ben göremem; tahmin de etmem.", "kaynak": {"ad": "K1709"}, "tur": "kural", "kimlik": "Fg2iLiUL"},
         {"metin": "İşletmende alıcının nereden kaçtığı konuşulur ve parayı getiren tek proje önerilir.", "kaynak": {"ad": "Saat seç sayfası", "yol": "/randevu"}, "dosya": "randevu.html", "tur": "site"}],
       "baglar": [{"ad": "Kendine bir saat seç", "yol": "/randevu"}],
       "sonraki": ["sure", "arama", "fiyat"]},
      {"id": "veri", "soru": "Yazdıklarım nereye gidiyor?",
       "anahtar": ["veri", "kvkk", "gizlilik", "yazdiklar", "kisisel", "nereye gid", "kaydedi", "sakla"],
       "parcalar": [
         {"metin": "Bu pencerede yazdığın, bu sayfadan hiçbir yere gönderilmez.", "kaynak": {"ad": "Bu asistanın kendi kodu"}, "dosya": "prototip/asistan.js", "tur": "olgu"}],
       "baglar": [{"ad": "KVKK aydınlatma metni", "yol": "/kvkk"}, {"ad": "Gizlilik", "yol": "/gizlilik"}],
       "sonraki": ["sifre", "mesaj", "sirket"]},
      {"id": "mesaj", "soru": "Benim adıma mesaj atar mısınız?",
       "anahtar": ["mesaj", "benim adima", "otomatik gonder", "spam", "onaysiz", "izinsiz", "kendi kendine gonder"],
       "parcalar": [
         {"metin": "Onayın olmadan dışarı hiçbir mesaj gitmez.", "kaynak": {"ad": "Ana sayfa · kanıt", "yol": "/#kanit"}, "dosya": "index.html", "tur": "site"}],
       "sonraki": ["kanit", "sifre", "recla"]},
      {"id": "kimsin", "soru": "Sen insan mısın?",
       "anahtar": ["insan mi", "insan misin", "yapay zeka mi", "bot mu", "bot mus", "robot mus", "robot mu", "kimsin", "sen kim", "gercek kisi", "canli destek mi"],
       "parcalar": [
         {"metin": "Ben Recla'nın yapay zekâ asistanıyım; insan değilim.", "kaynak": {"ad": "K1561"}, "tur": "kural", "kimlik": "qfuuvKcC"},
         {"metin": "Yalnız bu sitede yazılı olandan cevap veririm. Bilmediğimi uydurmam; o zaman seni bir insana yönlendiririm.", "kaynak": {"ad": "K1737"}, "tur": "kural", "kimlik": "rIteXPSs"}],
       "sonraki": ["insan", "recla", "veri"]},
      {"id": "insan", "soru": "Bir insanla görüşmek istiyorum",
       "anahtar": ["insanla", "insan ile", "yetkili", "biriyle konus", "biriyle gorus", "temsilci", "canli kisi", "sizi arayabilir", "telefon numara", "numaraniz", "iletisim", "ulasabilir", "ulasmak"],
       "parcalar": [
         {"metin": "Bir insanla konuşmak için takvimden saat seçebilir, arayabilir ya da yazabilirsin.", "kaynak": {"ad": "K1731"}, "tur": "kural", "kimlik": "rXr1tswR"}],
       "baglar": [{"ad": "Kendine bir saat seç", "yol": "/randevu"}, {"ad": "Ara: 0535 207 26 06", "yol": "tel:+905352072606"}, {"ad": "Yaz: hello@recla.app", "yol": "mailto:hello@recla.app"}],
       "sonraki": ["musaitlik", "arama", "recla"]}
    ],
    "bilinmeyen": {
      "parcalar": [
        {"metin": "Bunu bu sitede yazılı bulamadım. Tahmin etmem; yanlış bilgi vermek istemem.", "kaynak": {"ad": "K1737"}, "tur": "kural", "kimlik": "rIteXPSs"}],
      "giris_insan": "Bir insana sorabilirsin:",
      "sonraki": ["recla", "fiyat", "insan"]},
    "insan": {"soru": "İnsanla görüşmek ister misin?", "kimlik": "rXr1tswR",
      "baglar": [{"ad": "Saat seç", "yol": "/randevu"}, {"ad": "Ara", "yol": "tel:+905352072606"}, {"ad": "Yaz", "yol": "mailto:hello@recla.app"}]}
  }/*BILGI-SON*/;

  var ROBOT = "__ROBOT_SVG__";

  // ── yardımcılar ──
  function el(t, a, c) { var e = d.createElement(t); for (var k in a || {}) { if (k === "text") e.textContent = a[k]; else if (k === "cls") e.className = a[k]; else e.setAttribute(k, a[k]); } (c || []).forEach(function (x) { if (x) e.appendChild(typeof x === "string" ? d.createTextNode(x) : x); }); return e; }
  var HARF = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
  function norm(s) { return (" " + String(s || "").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, function (h) { return HARF[h]; }).replace(/[^a-z0-9$]+/g, " ") + " ").replace(/\s+/g, " "); }
  var GIRIS = {}; BILGI.girisler.forEach(function (g) { GIRIS[g.id] = g; });
  var betik = d.currentScript || d.querySelector('script[src*="asistan.js"]');
  var FIYAT = (betik && betik.getAttribute("data-fiyat")) === "gorusmede" ? "gorusmede" : "aylik";
  function parcalari(g) { return g.secenek ? g.secenek[FIYAT] : g.parcalar; }
  // Eşleme: her anahtar kelime sözcük başında aranır, uzun eşleşme ağır basar; 0 puan = bilinmeyen (uydurma yok).
  function bul(soru) { var n = norm(soru), en = null, ep = 0;
    BILGI.girisler.forEach(function (g) { var p = 0; g.anahtar.forEach(function (k) { if (n.indexOf(" " + k) >= 0) p += k.length; }); if (p > ep) { ep = p; en = g; } });
    return en; }

  // ── düğme: sayfada [data-sohbet] varsa devral, yoksa kendi küçük düğmeni kur (sonradan çıkar) ──
  var dugme = d.querySelector("[data-sohbet]"), kendi = !dugme, panel, akis, cipler, kutu, baslik, insanAlt;
  function kur() {
    if (!d.querySelector('link[href*="asistan.css"]')) { var src = betik && betik.getAttribute("src"); d.head.appendChild(el("link", { rel: "stylesheet", href: src ? src.replace(/asistan\.js.*$/, "asistan.css") : "/prototip/asistan.css" })); }
    var eski = d.getElementById("sohbet-penceresi"); if (eski) { eski.hidden = true; eski.setAttribute("data-ra-devralindi", ""); }
    if (kendi) {
      dugme = el("button", { type: "button", cls: "ra-dugme", "data-sohbet": "", "aria-label": "Recla'nın yapay zekâ asistanına sor" });
      dugme.innerHTML = ROBOT; d.body.appendChild(dugme);
      if (location.hash === "#asistan") dugme.classList.add("ra-cikti"); else setTimeout(function () { dugme.classList.add("ra-cikti"); }, 6500);
    }
    // onaylı logo dosyasının açık/koyu seçimi (robot-mod.js; devralınan ana sayfa düğmesi dahil) sayfada yoksa yüklenir
    if (window.rcRobot) window.rcRobot.tara(); else if (!d.querySelector('script[src="/prototip/robot-mod.js"]')) { var rm = d.createElement("script"); rm.src = "/prototip/robot-mod.js"; d.head.appendChild(rm); }
    dugme.setAttribute("aria-expanded", "false"); dugme.setAttribute("aria-controls", "ra-panel"); dugme.setAttribute("aria-haspopup", "dialog");
    panelKur();
    // Yakalama evresinde: eski yer tutucunun tıklama dinleyicisi çalışmaz (ana sayfadaki düğme devralınınca).
    d.addEventListener("click", function (e) { var t = e.target && e.target.closest && e.target.closest("[data-sohbet]"); if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); ac(panel.hidden); }, true);
    d.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { ac(false); dugme.focus(); } });
    if (location.hash === "#asistan") { if (dugme.classList) dugme.classList.add("cikti"); ac(true); }
  }

  function panelKur() {
    panel = el("div", { cls: "ra-kok ra-panel", id: "ra-panel", role: "dialog", "aria-modal": "false", "aria-labelledby": "ra-baslik", "data-fiyat-yolu": FIYAT });
    panel.hidden = true;
    baslik = el("h2", { id: "ra-baslik", cls: "ra-baslik", tabindex: "-1" }, ["Recla'nın asistanı"]);
    var kapat = el("button", { type: "button", cls: "ra-kapat", "aria-label": "Pencereyi kapat" }, ["Kapat"]);
    kapat.addEventListener("click", function () { ac(false); dugme.focus(); });
    var ust = el("div", { cls: "ra-ust" }, [el("div", { cls: "ra-ust-sol" }, [baslik, el("span", { cls: "ra-etiket" }, ["yapay zekâ"])]), kapat]);
    // Görünür ibare (K1656): herkesin göreceği yerde, her zaman.
    var ibare = el("p", { cls: "ra-ibare" }, ["Karşındaki bir yapay zekâ, insan değil. Yalnız bu sitede yazılı olandan cevap verir; bilmediğini uydurmaz."]);
    akis = el("div", { cls: "ra-akis", "aria-live": "polite", "aria-relevant": "additions" });
    cipler = el("div", { cls: "ra-cipler", role: "group", "aria-label": "Önerilen sorular" });
    kutu = el("input", { type: "text", cls: "ra-girdi", id: "ra-girdi", maxlength: "300", autocomplete: "off", enterkeyhint: "send", placeholder: "Sorunu yaz", "aria-label": "Sorunu yaz" });
    var sor = el("button", { type: "submit", cls: "ra-sor" }, ["Sor"]);
    var form = el("form", { cls: "ra-form", role: "search", "aria-label": "Asistana soru" }, [kutu, sor]);
    form.addEventListener("submit", function (e) { e.preventDefault(); var s = kutu.value.trim(); if (!s) { kutu.focus(); return; } kutu.value = ""; sorSor(s); });
    var not = el("p", { cls: "ra-not" }, ["Yazdığın bu sayfadan çıkmaz."]);
    var I = BILGI.insan, alt = el("div", { cls: "ra-insan" }, [el("p", { cls: "ra-insan-soru" }, [I.soru]), baglar(I.baglar, "ra-insan-bag")]);
    // "İnsanla görüş" bağları pencere ilk açıldığında eklenir: kapalı pencerede gizli bağlantı kalmaz, açıkken her zaman altta durur.
    insanAlt = alt;
    panel.appendChild(ust); panel.appendChild(ibare); panel.appendChild(akis); panel.appendChild(cipler); panel.appendChild(form); panel.appendChild(not);
    d.body.appendChild(panel);
    mesaj("bot", [el("p", {}, [BILGI.karsilama])]);
    cipKur(BILGI.acilis);
  }

  function ac(x) { if (x && insanAlt && !insanAlt.parentNode) panel.appendChild(insanAlt); panel.hidden = !x; dugme.setAttribute("aria-expanded", x ? "true" : "false"); kok.classList.toggle("ra-acik", !!x); if (x) baslik.focus({ preventScroll: true }); }
  function baglar(liste, cls) { var k = el("div", { cls: cls || "ra-baglar" }); (liste || []).forEach(function (b) { k.appendChild(el("a", { href: b.yol, cls: "ra-bag" }, [b.ad])); }); return k; }
  function cipKur(idler) { cipler.textContent = ""; idler.forEach(function (id) { var g = GIRIS[id]; if (!g) return; var c = el("button", { type: "button", cls: "ra-cip" }, [g.soru]); c.addEventListener("click", function () { sorSor(g.soru, g); }); cipler.appendChild(c); }); }
  function mesaj(kim, cocuklar) { var m = el("div", { cls: "ra-mesaj ra-" + kim }, cocuklar); akis.appendChild(m); akis.scrollTop = akis.scrollHeight; return m; }
  function parcaEl(p) {
    var metin = p.alinti ? el("q", {}, [p.metin]) : d.createTextNode(p.metin);
    var k = p.kaynak || {}, iz = el("span", { cls: "ra-kaynak" }, [p.tur === "kural" ? "Kaynak İzi ·" : "Kaynak:"]); // S15: "ders" değil "Kaynak İzi", okunur adla
    if (k.ad) iz.appendChild(k.yol ? el("a", { href: k.yol }, [k.ad]) : el("span", {}, [k.ad]));
    return el("p", { cls: "ra-parca", "data-tur": p.tur }, [metin, iz]);
  }
  function cevapla(g) {
    var c = [];
    if (g.giris) c.push(el("p", { cls: "ra-giris" }, [g.giris]));
    parcalari(g).forEach(function (p) { c.push(parcaEl(p)); });
    if (g.baglar) c.push(baglar(g.baglar));
    mesaj("bot", c).setAttribute("data-giris", g.id);
    cipKur(g.sonraki || BILGI.acilis);
  }
  function sorSor(soru, g) {
    mesaj("sen", [el("p", {}, [soru])]); // kullanıcının metni yalnız textContent ile basılır
    g = g || bul(soru);
    if (g) return cevapla(g);
    var B = BILGI.bilinmeyen, c = B.parcalar.map(parcaEl);
    c.push(el("p", { cls: "ra-giris" }, [B.giris_insan])); c.push(baglar(BILGI.insan.baglar));
    mesaj("bot", c).setAttribute("data-giris", "bilinmeyen");
    cipKur(B.sonraki);
  }

  window.__raAsistanBul = function (s) { var g = bul(s); return g ? g.id : null; }; // sınama kancası (ağ yok, durum yok)
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", kur); else kur();
})();
