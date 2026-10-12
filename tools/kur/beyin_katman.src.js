/* Recla Beyni her yerde (fiş 20260928-1825) · YALNIZ PROTOTİP
   Tasarım dili: robotlar nöron kümesi · gerçek hareket ışık · onay kapısı görünür · MONEY IN ödül ışığı yalnız gerçek para olayında.
   Kaynak: tools/kur/beyin_katman.src.js → kur_beyin_her_yer.py veriyi gömer → /prototip/beyin-katman.js
   Veri: /robots/hareket.json (15 dk'da bir yazılır) · /<iş ortağı>/hareket.json (sahip akışı olan iş ortağı) · /beyin/odul.json ·
   gömülü: iş ortağı kartlarının makine satırları · kaynak izi kimlikleri · envanter sayıları (basım anı yazılı).
   Sahte canlılık yok: ışık yalnız gerçek satırdan; kayıt 60 dk'dan eskiyse ışık sönük + "son kayıt N önce", kaynak yoksa tek satır neden (2 Eki F2: "akış durdu" yazılmaz).
   Hareket: açılışta bant görünürse son satırlar BİR KEZ akar (en çok ~6 sn), sonra durağan; sonsuz döngü yok.
   prefers-reduced-motion: hareket 0 (kümeler durağan yanar). */
(function () {
  "use strict";
  // bulgu 15 (1 Eki bağımsız denetim): aynı sayfada /robots/hareket.json'u üç betik ayrı ayrı, aynı anda istiyordu (beyin.js · bu katman · sayfanın
  //   kendi canlı şeridi). Tek istek paylaşılır: yoldaki ya da 15 sn içinde bitmiş cevap her okuyucuya kopyasıyla verilir. Yalnız bu yolun GET'i;
  //   öteki her istek dokunulmadan geçer. beyin.js aynı parçayı taşır (hangisi önce koşarsa o kurar, ikinci kurmaz).
  (function () {
    var w = window, asil = w.fetch, YOL = "/robots/hareket.json", TAZE_MS = 15000, son = null;
    if (!asil || asil.__rcOrtak) return;
    function bizim(u, o) {
      try { var m = (o && o.method) || (u && typeof u === "object" && u.method) || "GET"; if (String(m).toUpperCase() !== "GET") return false;
        var a = new URL(typeof u === "string" ? u : (u && u.url) || String(u), location.href); return a.origin === location.origin && a.pathname === YOL && !a.search; } catch (e) { return false; }
    }
    function yeni(u, o) {
      if (!bizim(u, o)) return asil.apply(this, arguments);
      if (!son || (son.bitti && Date.now() - son.t > TAZE_MS)) {
        var k = son = {t: Date.now(), bitti: false};
        k.p = asil.call(w, YOL, {cache: "no-store", headers: {Accept: "application/json"}}).then(function (r) { k.bitti = true; k.t = Date.now(); if (!r.ok && son === k) son = null; return r; },
          function (e) { if (son === k) son = null; throw e; });
      }
      return son.p.then(function (r) { return r.clone(); });
    }
    yeni.__rcOrtak = true; w.fetch = yeni;
  })();
  var V = __VERI__;
  var d = document, kok = d.documentElement;
  var AZ = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  // onaylı logo (Bilinc/recla/marka/logo-ana/recla-logo-ana.svg bayt eşi): bant robotu bu görüntüyü çizer; yüklenince bantlar yeniden çizilir
  var LOGO = "/prototip/recla-logo-ana.svg", logo = null, logoHazir = false;
  // LM eki 2 (şef 8ec51732, 5 Eki · kullanıcı "aynı formatın dark mode white modları vardı." · marka/KARAR-logo-pil.md:23): açık zeminde aynı formatın
  //   açık hâli (recla-logo-ana-acik.svg: marka zinciri kafa-ana.py oyuk_simsek, açık girdi; geometri ana ile aynı, kafa #1B1A17). Bant: acikZemin().
  var LOGO_ACIK = "/prototip/recla-logo-ana-acik.svg", logoA = null, logoAHazir = false;
  function logoAl(acik) {
    if (!logo) { logo = new Image(); logo.decoding = "async"; logo.onload = function () { logoHazir = true; bantlar.forEach(function (b) { if (b.L) b.ciz(); }); }; logo.src = LOGO; }
    if (!logoA) { logoA = new Image(); logoA.decoding = "async"; logoA.onload = function () { logoAHazir = true; bantlar.forEach(function (b) { if (b.L) b.ciz(); }); }; logoA.src = LOGO_ACIK; }
    return acik ? (logoAHazir ? logoA : null) : (logoHazir ? logo : null);
  }
  var DURDU_DK = 60, YOKLAMA_MS = 60000, ADIM_MS = 520, EN_COK = 10;
  var KUME = [["organizasyon", "Organizasyon", "ORG", "Organization"], ["site", "Site", "SİTE", "Site"], ["satis", "Satış", "SATIŞ", "Sales"], ["kurulum", "Kurulum", "KURULUM", "Setup"],
    ["musteri-bulma", "Aday bulma", "BULMA", "Prospect finding"], ["birlestirme", "Birleştirme", "BİRLEŞ", "Merging"], ["yayin", "Yayın", "YAYIN", "Publishing"], ["akis", "Akış", "AKIŞ", "Flow"]];
  var KOTU = {hata: 1, kaldi: 1, sapti: 1, eksik: 1, yarim: 1};
  var S = {
    tr: {baslik: "RECLA BEYNİ", kapi: "ONAY KAPISI", kapiAlt: "sen onaylamadan gitmez", girdi: "GİRDİ", cikti: "ÇIKTI", odul: "MONEY\u00a0IN\u00a0· ",
      bosta: "boşta", yeni: "yeni hareket", okunuyor: "veri okunuyor…", canli: "son yazım ", durduSon: "son kayıt ",
      veriYok: "kayıt okunamadı", cevrimdisi: "çevrimdışı · son okuma ", dk: " dk önce", sa: " sa önce", gun: " gün önce", g7: " gerçek kayıt · 7 gün", insanKapi: " insan onayı kapıda",
      bekliyor: " bekliyor", tekrar: "▶ tekrar", nehir: "AKIŞ NEHRİ · son ", satir: " satır", kaynak: "KAYNAK İZİ", kimlik: " kaynak izi kimliği", dis: " dış bağlantı",
      buCevap: "BU SAYFA", kart: "kart: ", turAday: "aday", turOrtak: "iş ortağı", turKendi: "kendi işi", kartYok: "iş ortağı kartı yok", akisYok: "bu iş ortağı için canlı akış yok", izler: " iz", cizildi: " çizildi",
      sahipSatir: " satır bu iş ortağının (son 30 içinde)", sonHareket: "son hareket ", envanter: "envanter ", adli: " adlı robot", calisan: " çalışıyor", sistem: " sistem", arac: " araç",
      sinaps: "Recla Beyni: çalışan robot = ışık · onay kapısı = çizgi", robotYok: "bu robotun son 30 satırda kaydı yok", robotSon: "son satır ", nokta: "1 nokta = 1 kayıt"},
    en: {baslik: "RECLA BRAIN", kapi: "APPROVAL GATE", kapiAlt: "nothing leaves without your yes", girdi: "INPUT", cikti: "OUTPUT", odul: "MONEY\u00a0IN\u00a0· ",
      bosta: "idle", yeni: "new movement", okunuyor: "reading data…", canli: "last write ", durduSon: "last record ",
      veriYok: "records unavailable", cevrimdisi: "offline · last read ", dk: " min ago", sa: " h ago", gun: " days ago", g7: " real records · 7 days", insanKapi: " human approvals at the gate",
      bekliyor: " waiting", tekrar: "▶ replay", nehir: "FLOW RIVER · last ", satir: " rows", kaynak: "SOURCE TRACE", kimlik: " source-trace ids", dis: " outside links",
      buCevap: "THIS PAGE", kart: "card: ", turAday: "prospect", turOrtak: "partner", turKendi: "own business", kartYok: "no partner card", akisYok: "no live feed for this partner", izler: " traces", cizildi: " drawn",
      sahipSatir: " rows are this partner's (of the last 30)", sonHareket: "last movement ", envanter: "inventory ", adli: " named robots", calisan: " running", sistem: " systems", arac: " tools",
      sinaps: "Recla Brain: running robot = light · approval gate = line", robotYok: "no row for this robot in the last 30", robotSon: "last row ", nokta: "1 dot = 1 record"}
  };
  function dil() { return (kok.lang || "tr").slice(0, 2) === "en" ? "en" : "tr"; }
  function T() { return S[dil()]; }
  function ad(r) { var k = KUME.find(function (x) { return x[0] === r; }); return k ? k[dil() === "en" ? 3 : 1] : r; }
  function sayi(n) { return n == null ? "████" : Number(n).toLocaleString(dil() === "en" ? "en-GB" : "tr-TR"); }
  function saat(iso) { return new Intl.DateTimeFormat(dil() === "en" ? "en-GB" : "tr-TR", {timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}).format(new Date(iso)); }
  function gunYaz(g) { return new Intl.DateTimeFormat(dil() === "en" ? "en-GB" : "tr-TR", {day: "numeric", month: "short"}).format(new Date(g + "T12:00:00")); }
  function uzunTR(iso) { var a = new Date(iso); return new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(a)+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(a); }   // A10 · B26 (onarım 2 · METIN c-4/c-9): «Son kayıt: 4 Ekim 2026, 05:12»
  function once(iso) {
    var dk = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (dk < 60) return dk + T().dk; var sa = Math.round(dk / 60); return sa < 48 ? sa + T().sa : Math.round(sa / 24) + T().gun;
  }
  function tohum(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rastgele(t) { return function () { t |= 0; t = t + 0x6D2B79F5 | 0; var x = Math.imul(t ^ t >>> 15, 1 | t); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
  var MONO = "ui-monospace,SFMono-Regular,Menlo,monospace";
  var YAZI = "rgba(246,244,239,.92)", SOLUK = "#A9A69C" /* F3: soluk = Recla Beyni --soluk, eeab1bc3 koyu #A9A69C · açık #5B564F (boya); eski soluk B9B6AC iki kaynakta da yoktu */, NOKTA = "rgba(246,244,239,.24)", YESIL = "#34C759", KIRMIZI = "#F28B82" /* F3 DÜZELTME (şef fc9292 2 Eki 05:3x): kötü sonuç = Recla Beyni --kotu, eeab1bc3:beyin/index.html koyu #F28B82 · açık #B3261E (boya) */, KOTU_SOLUK = "rgba(242,139,130,.75)", AMBER = "#E8B45A", KAPI = "#E8B45A" /* onarım 1 (şef fc9292, F3 kırmızı/turuncu 0): onay kapısı Recla Beyni amberi, eeab1bc3:beyin/index.html --bekle; açık zeminde #8A5A00 (boya) */;
  // PB v2 (fiş 20260928-2234): robotlar sayfa zemininde · düz zeminde ızgara 0 · mürekkep zemine göre (açık zeminde koyu), yeşil/turuncu ışık aynı
  function duzZemin() { return kok.getAttribute("data-zemin") === "duz" && kok.getAttribute("data-sahne") !== "beyin"; }
  function acikZemin() { if (!duzZemin()) return false; var t = kok.getAttribute("data-theme"); if (t === "dark") return false; if (t === "light") return true; return !(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function ink(a) { return "rgba(" + (acikZemin() ? "11,11,11" : "246,244,239") + "," + a + ")"; }
  // S16-1 (1 Eki): tuval yazısı AA ≥ 4,5 (tek_tuval_aa.mjs): açık zeminde yeşil YAZI koyu yeşil (#1F7A3A = PPB vurgu metni); #34C759 yalnız ışık/pil/çizgi.
  //   Ödülsüz "MONEY IN · 0" açıkta soluk mürekkep (SOLUK), koyuda eskisi gibi soluk yeşil.
  function yesilYazi() { return acikZemin() ? "#1F7A3A" : YESIL; }
  function odulRenk(v) { return v ? yesilYazi() : (acikZemin() ? SOLUK : "rgba(52,199,89,.85)"); }
  // PPB (29 Eyl): "1 nokta = 1 kayıt" bilgi taşır → 3:1 · nokta alfası açık .34→.44 (2,26→3,03) · koyu .24→.36 (2,09→3,14) · soluk #6C6B66 [TÜRETİLDİ, yalnız AA] → F3 DÜZELTME 2 Eki: soluk Recla Beyni --soluk #5B564F / #A9A69C
  // ONARIM 2 · S16: onay kapısı PPB'de Recla Beyni altını (/beyin ile aynı aile): açıkta #8A5A00 (5,62) · koyuda #E8B45A; palet jetonundan okunur
  function boya() { var a = acikZemin(), pp = duzZemin() && kok.getAttribute("data-pp") === "ppb"; YAZI = ink(.92); SOLUK = a ? "#5B564F" : "#A9A69C"; KIRMIZI = a ? "#B3261E" : "#F28B82"; KOTU_SOLUK = a ? "rgba(179,38,30,.75)" : "rgba(242,139,130,.75)"; NOKTA = ink(a ? (pp ? .44 : .34) : (pp ? .36 : .24));
    var kp = pp ? (getComputedStyle(kok).getPropertyValue("--pp-kapi") || "").trim() : ""; KAPI = kp || (a ? "#8A5A00" : "#E8B45A"); }

  // ── ortak veri ──
  var veri = null, veriHata = null, sahipHata = {}, sahipVeri = {}, odul = null, sonGorulen = null, yuklendi = false;
  // S5-2 (1 Eki · kural 12): "akış durdu" kararı ve gösterilen saat EN YENİ KAYDIN zamanından (son[].zaman); son_yazim yalnız dosyanın yazıldığı an
  //   (yazıcı 15 dk'da bir yazar, kayıt olmasa da tazelenir → kayıt 2 sa 10 dk eskiyken "canlı · son yazım 27 dk önce" yazıyordu).
  function sonKayit(v) { var z = 0; ((v && v.son) || []).forEach(function (r) { var t = Date.parse(r && r.zaman); if (t > z) z = t; }); return z ? new Date(z).toISOString() : null; }
  // Service worker ağ yokken önbellekteki son kopyayı X-Recla-Onbellek başlığıyla (önbelleğe yazılış anı) verir: o veri canlı sayılmaz,
  //   durum satırı "çevrimdışı · son okuma <saat>" yazar, ışık sönük kalır.
  function onbellek(v) { return (v && v.__onbellek) || null; }
  function durdu(v) { if (onbellek(v)) return true; var z = sonKayit(v); return !z || (Date.now() - new Date(z).getTime()) > DURDU_DK * 60000; }
  // TUR 6 (şef 7 Eki): arka uç cevap vermezse 8 sn'de vazgeçilir → mevcut hata dalı ("kayıt okunamadı (ağ hatası)"); "veri okunuyor…" sonsuz kalmaz.
  //   Yarış sözde: ortak istek paylaşıcısı (yukarıda) kesme işaretini taşımaz, asılı istek ortak sözde bekler. Tek satır: test/sw-canli parçayı satırla keser.
  function al(u) { var zt, zaman = new Promise(function (_, red) { zt = setTimeout(function () { red(new Error("zaman")); }, 8000); }); return Promise.race([fetch(u, {cache: "no-store"}).then(function (r) { if (!r.ok) throw new Error(r.status); var ob = r.headers && r.headers.get ? r.headers.get("X-Recla-Onbellek") : null; return r.json().then(function (j) { if (ob && !isNaN(Date.parse(ob)) && j && typeof j === "object") Object.defineProperty(j, "__onbellek", {value: ob}); return j; }); }), zaman]).then(function (v) { clearTimeout(zt); return v; }, function (e) { clearTimeout(zt); throw e; }); }

  // ── bant ──
  function Bant(el) {
    this.el = el; this.tur = el.getAttribute("data-bb"); this.id = el.getAttribute("data-bb-id") || "";
    // B6 (2 Eki): baş gözlemcisi /p/<ad> için "ortak" yazar (sayfa kaynağında "müşteri" sözü 0, runkeyboard kapısı); iç tür adı aynı kalır
    if (this.tur === "ortak") { this.tur = "musteri"; el.setAttribute("data-bb", this.tur); }
    // baş gözlemcisi ilk kesimi "?" bırakır (iş ortağı adı listesi sayfa kaynağına girmesin): iş ortağı mı genel mi burada çözülür
    if (this.tur === "?") { if (/^\/vaka\//.test(location.pathname)) this.id = V.vaka[this.id] || this.id; this.tur = V.musteri.indexOf(this.id) >= 0 ? "musteri" : "genel"; if (this.tur === "genel") this.id = ""; el.setAttribute("data-bb", this.tur); if (this.id) el.setAttribute("data-bb-id", this.id); else el.removeAttribute("data-bb-id"); }
    this.tv = el.querySelector("canvas"); this.c = this.tv.getContext("2d");
    this.durumEl = el.querySelector(".bb-durum span"); this.dugme = el.querySelector("button");
    this.parlak = {}; this.kapiIsik = 0; this.ciktiIsik = 0; this.odulIsik = 0; this.parca = []; this.kuyruk = []; this.hal = "bosta"; this.halIsik = 0;
    this.gorunur = false; this.oynadi = false; this.L = null;
    var b = this;
    if (this.dugme) this.dugme.addEventListener("click", function () { b.tekrar(); });
  }
  Bant.prototype.boyut = function () {
    var W = this.tv.clientWidth, H = this.tv.clientHeight; if (!W || !H) return false;
    var r = window.devicePixelRatio || 1;
    if (this.tv.width !== Math.round(W * r) || this.tv.height !== Math.round(H * r)) { this.tv.width = Math.round(W * r); this.tv.height = Math.round(H * r); }
    this.c.setTransform(r, 0, 0, r, 0, 0);
    this.L = {W: W, H: H, dar: W < 560}; this.yerlesim(); return true;
  };
  Bant.prototype.akisi = function () { return (this.tur === "musteri") ? (sahipVeri[this.id] || null) : veri; };

  // yerleşim: kafa (sol ya da üst), kümeler, kapı, çıktı
  Bant.prototype.yerlesim = function () {
    var L = this.L, W = L.W, H = L.H, dikey = W < 360 && H > 300;
    L.dikey = dikey;
    if (this.tur === "app" && !this.el.classList.contains("bb-yan")) { L.ince = true; return; }
    if (dikey) {
      L.kafa = {x: 16, y: 34, s: 56}; L.girdi = {x: W / 2, y: 104}; L.kapi = {x1: 16, x2: W - 16, y: H - 92}; L.cikti = {x: W / 2, y: H - 46};
      L.alan = {x1: 12, x2: W - 12, y1: 118, y2: H - 118}; L.sutun = 2;
    } else {
      var ks = L.dar ? 44 : Math.min(84, H * 0.42);
      L.kafa = {x: 14, y: L.dar ? 34 : 40, s: ks};
      L.girdi = {x: L.dar ? 14 : 14 + ks + 18, y: L.dar ? H * 0.62 : H * 0.52};
      L.kapi = {x: W - (L.dar ? 50 : 96), y1: H * 0.2, y2: H * 0.8};
      L.cikti = {x: W - (L.dar ? 18 : 34), y: H * 0.5};
      // ONARIM 2 · S3 düzen: son sütunun küme etiketi kapı yazısına çakışmaz (375 "AKIŞ 99 | ONAY KAPISI" bitişikti · 1280 "sen onaylamadan gitmez"
      //   üstüne biniyordu): alan kapı yazısının sol kenarında biter · geniş ekranda sütun 88 px'ten darsa 4 sütun, 2 sıra (etiketler iç içe geçmez)
      var kx = L.kapi.x - 14;
      if (!L.dar) { this.c.font = "500 10px " + MONO; kx = Math.min(kx, L.kapi.x - 8 - this.c.measureText(T().kapiAlt).width / 2 - 8); }
      else kx = L.kapi.x - 44;
      L.alan = {x1: L.girdi.x + 16, x2: kx, y1: L.dar ? 86 : 30, y2: H - 30};
      L.sutun = L.dar || (L.alan.x2 - L.alan.x1) / 8 < 88 ? 4 : 8;
      // Onarım 1 · Ö3: dar tuvalde (320) 4 sütun etiketi taşımıyordu ("SATIŞ 10KURULUM 7") → en uzun etiket sütuna sığmıyorsa 2 sütun × 4 sıra
      if (L.dar) { this.c.font = "500 9px " + MONO; var en = 0; for (var q = 0; q < KUME.length; q++) en = Math.max(en, this.c.measureText(KUME[q][2] + " 999").width);
        if ((L.alan.x2 - L.alan.x1) / 4 - 8 < en + 4) L.sutun = 2; }
    }
  };
  Bant.prototype.kumeKutu = function (i) {
    var A = this.L.alan, n = this.L.sutun, sira = Math.floor(i / n), j = i % n, satir = Math.ceil(8 / n);
    var w = (A.x2 - A.x1) / n, h = (A.y2 - A.y1) / satir;
    return {x1: A.x1 + j * w + 4, x2: A.x1 + (j + 1) * w - 4, y1: A.y1 + sira * h + 2, y2: A.y1 + (sira + 1) * h - 16};
  };
  Bant.prototype.merkez = function (r) {
    var i = KUME.findIndex(function (k) { return k[0] === r; }); if (i < 0) return null;
    var b = this.kumeKutu(i); return {x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2};
  };
  Bant.prototype.kapiOrta = function () { var L = this.L; return L.dikey ? {x: L.W / 2, y: L.kapi.y} : {x: L.kapi.x, y: (L.kapi.y1 + L.kapi.y2) / 2}; };

  // ── çizim parçaları ──
  Bant.prototype.izgara = function () {
    var c = this.c, L = this.L; boya(); c.clearRect(0, 0, L.W, L.H); if (duzZemin()) return; c.strokeStyle = ink(.045); c.lineWidth = 1;
    for (var x = 24; x < L.W; x += 24) { c.beginPath(); c.moveTo(x + .5, 0); c.lineTo(x + .5, L.H); c.stroke(); }
    for (var y = 24; y < L.H; y += 24) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(L.W, y + .5); c.stroke(); }
  };
  Bant.prototype.yazi = function (t, x, y, o) {
    var c = this.c; o = o || {}; c.font = (o.k || "600") + " " + (o.p || 11) + "px " + MONO; c.fillStyle = o.r || YAZI;
    c.textAlign = o.h || "left"; c.textBaseline = o.v || "middle"; c.fillText(t, x, y);
    if (this._yz) this._yz.push([t, x, y, o]);
  };
  // Onarım 1 · Ö4 (KUSUR-SONUC; N2A9nwor ASR:31 mobilde okunur): kesikli ödül eğrisi ve kapı çizgisi yazıların içinden geçiyordu → kare sonunda
  //   bütün yazılar zemin renginde dar bir kutuyla yeniden basılır (çizgi yazının altında kalır, yazı okunur).
  Bant.prototype.haleCiz = function (yz) {
    var c = this.c, z = this.zeminRenk || (this.zeminRenk = getComputedStyle(this.el).backgroundColor || "#1B1A17"), b = this;
    yz.forEach(function (e) {
      var t = e[0], x = e[1], y = e[2], o = e[3] || {}, p = o.p || 11; c.font = (o.k || "600") + " " + p + "px " + MONO;
      var w = c.measureText(t).width, h = o.h || "left", x0 = h === "center" ? x - w / 2 : h === "right" ? x - w : x;
      c.fillStyle = z; c.fillRect(x0 - 2, y - p / 2 - 2, w + 4, p + 4); b.yazi(t, x, y, o);
    });
  };
  // robot = onaylı logo dosyasının kendisi (3 Eki fiş 20261003-0313 · kullanıcı 03:1x "direkt secilen logoyu kullanmalisin her yerde malzeme olarak"):
  //   drawImage ile küçültülerek, elle kafa/göz/ağız çizimi 0, logo değiştirilmez. canlı değilse sönük (.5); yeni hareket nabzı ve MONEY IN ödülü
  //   logonun çevresinde yeşil ışık (gölge) olarak, bir kez söner.
  Bant.prototype.robot = function (x, y, s, canli, odulVar) {
    var c = this.c, img = logoAl(acikZemin()); if (!img) return;
    var isik = Math.max(this.halIsik || 0, odulVar ? .35 : 0);
    c.save(); c.globalAlpha = canli ? 1 : .5;
    if (isik > .02) { c.shadowColor = "rgba(52,199,89," + Math.min(1, .4 + .6 * isik) + ")"; c.shadowBlur = 4 + 10 * isik; }
    c.drawImage(img, x, y, s, s); c.restore();
  };
  Bant.prototype.kapiCiz = function (etiket) {
    var c = this.c, L = this.L, t = T();
    c.lineWidth = 4 + this.kapiIsik * 4; c.strokeStyle = this.kapiIsik > .02 ? (this.kapiRenk === "bekle" ? AMBER : YESIL) : KAPI;
    c.beginPath(); if (L.dikey) { c.moveTo(L.kapi.x1, L.kapi.y); c.lineTo(L.kapi.x2, L.kapi.y); } else { c.moveTo(L.kapi.x, L.kapi.y1); c.lineTo(L.kapi.x, L.kapi.y2); } c.stroke(); c.lineWidth = 1;
    if (etiket === false) return;
    if (L.dikey) { this.yazi(t.kapi, L.W / 2, L.kapi.y - 12, {h: "center"}); this.yazi(t.kapiAlt, L.W / 2, L.kapi.y + 12, {h: "center", r: SOLUK, k: "500"}); }
    else if (!L.dar) { this.yazi(t.kapi, L.kapi.x, L.kapi.y1 - 12, {h: "center", p: 10}); this.yazi(t.kapiAlt, L.kapi.x - 8, L.kapi.y2 + 12, {h: "center", r: SOLUK, k: "500", p: 10}); }
    else this.yazi(t.kapi, L.kapi.x + 4, L.kapi.y2 + 10, {h: "center", p: 9});
  };
  Bant.prototype.ciktiCiz = function (odulVar, odulN) {
    var c = this.c, L = this.L, t = T(), o = L.cikti, k = this.kafa();
    c.fillStyle = this.ciktiIsik > .02 ? "rgba(52,199,89," + (.35 + .65 * this.ciktiIsik) + ")" : ink(.6); c.fillRect(o.x - 5, o.y - 5, 10, 10);
    if (!L.dar && !L.dikey) this.yazi(t.cikti, o.x + 6, o.y - 16, {h: "right", p: 10});
    // ödül yolu: çıktıdan robotun ağzına · para girişi yoksa sönük kesik çizgi
    c.setLineDash([4, 6]); c.strokeStyle = odulVar ? YESIL : "rgba(52,199,89,.35)"; c.lineWidth = odulVar ? 2 : 1.2; c.beginPath();
    if (L.dikey) { c.moveTo(o.x + 10, o.y); c.bezierCurveTo(L.W - 6, o.y, L.W - 6, k.my, k.mx + 20, k.my); }
    else { c.moveTo(o.x, o.y + 8); c.bezierCurveTo(o.x, L.H - 4, k.mx, L.H - 4, k.mx, k.my + 8); }
    c.stroke(); c.setLineDash([]); c.lineWidth = 1;
    var oy = t.odul + (odulN == null ? "████" : sayi(odulN));
    if (L.dikey) this.yazi(oy, L.W - 14, o.y + 24, {h: "right", r: odulRenk(odulVar), p: 10});
    else this.yazi(oy, L.W - 12, L.H - 10, {h: "right", r: odulRenk(odulVar), p: 10});
  };
  Bant.prototype.kafa = function () { var k = this.L.kafa; return {x: k.x, y: k.y, s: k.s, mx: k.x + k.s * .5, my: k.y + k.s * .72}; };
  Bant.prototype.basCiz = function (alt, v) {
    var L = this.L, k = this.kafa(), t = T(), canli = v && !durdu(v), odulVar = odul && odul.satir > 0;
    this.robot(k.x, k.y, k.s, canli, odulVar);
    // B ek (şef fc9292 · F2 "akış durdu … tekrar kırık hâli 0"): veri yoksa neden, eskiyse "son kayıt N önce"; "akış durdu" yazılmaz
    var hal = !v ? "" : onbellek(v) ? t.cevrimdisi + saat(onbellek(v)) : (durdu(v) ? t.durduSon + once(sonKayit(v) || v.son_yazim) : (this.halIsik > .02 ? t.yeni : t.bosta));
    var x = L.dar || L.dikey ? k.x + k.s + 10 : k.x, y1 = L.dar || L.dikey ? k.y + 10 : 16, y2 = L.dar || L.dikey ? k.y + 28 : k.y + k.s + 16;
    if (L.dar || L.dikey) { this.yazi(this.sigdir(t.baslik + (alt ? " · " + alt : ""), (L.dikey ? L.W - 8 : L.kapi.x - 10) - x, 11), x, y1, {p: 11}); this.yazi("● " + hal, x, y2, {r: canli ? yesilYazi() : SOLUK, k: "500"}); }
    else { this.yazi(t.baslik, 14, 14, {p: 11}); if (alt) this.yazi(alt, 14 + 96, 14, {r: SOLUK, k: "500"}); this.yazi("● " + hal, k.x, y2, {r: canli ? yesilYazi() : SOLUK, k: "500", p: 10}); }
  };
  Bant.prototype.sigdir = function (m, w, p) {
    var c = this.c; c.font = "600 " + p + "px " + MONO; if (c.measureText(m).width <= w) return m;
    while (m.length > 4 && c.measureText(m + "…").width > w) m = m.slice(0, -1); return m.replace(/[\s·]+$/, "") + "…";
  };
  Bant.prototype.girdiCiz = function () { var g = this.L.girdi; this.c.fillStyle = ink(.6); this.c.fillRect(g.x - 4, g.y - 4, 8, 8); };
  Bant.prototype.parcaCiz = function () { var c = this.c; this.parca.forEach(function (p) { c.fillStyle = p.renk; c.fillRect(p.x - 3, p.y - 3, 6, 6); }); };

  // kümeler: 1 nokta = 1 kayıt (7 gün, robot sayacı) · seçili robot sayfasında öteki kümeler sönük
  Bant.prototype.kumelerCiz = function (sayac, secili) {
    var c = this.c, L = this.L, b = this, px = L.dar ? 1.6 : 2;
    KUME.forEach(function (k, i) {
      var n = (sayac && sayac[k[0]]) || 0, K = b.kumeKutu(i), r = rastgele(tohum(k[0])), cx = (K.x1 + K.x2) / 2, cy = (K.y1 + K.y2) / 2, rx = (K.x2 - K.x1) / 2, ry = (K.y2 - K.y1) / 2;
      var p = b.parlak[k[0]] || {g: 0}, sonuk = secili && secili !== k[0];
      var liste = []; for (var q = 0; q < n * 30 && liste.length < n; q++) { var x = r() * 2 - 1, y = r() * 2 - 1; if (x * x + y * y <= 1) liste.push([cx + x * rx, cy + y * ry]); }
      c.fillStyle = sonuk ? ink(.10) : NOKTA; liste.forEach(function (v) { c.fillRect(v[0] - px / 2, v[1] - px / 2, px, px); });
      if (p.g > .02 && !sonuk) { c.globalAlpha = Math.min(1, p.g); c.fillStyle = p.kotu ? KIRMIZI : YESIL; liste.forEach(function (v) { c.fillRect(v[0] - px / 2 - .4, v[1] - px / 2 - .4, px + .8, px + .8); }); c.globalAlpha = 1; }
      b.yazi(k[2] + " " + sayi(n), cx, K.y2 + 9, {h: "center", p: L.dar ? 9 : 10, r: sonuk ? (acikZemin() ? "rgba(91,86,79,.55)" : "rgba(169,166,156,.55)") : SOLUK, k: secili === k[0] ? "700" : "500"});
    });
  };

  // ── sayfa türleri ──
  Bant.prototype.ciz = function () {
    if (!this.L && !this.boyut()) return;
    this.izgara();
    this._yz = []; var f = this["ciz_" + this.tur] || this.ciz_genel; f.call(this);
    var yz = this._yz; this._yz = null; this.haleCiz(yz);
    this.parcaCiz();
  };
  Bant.prototype.ciz_genel = function (alt, secili) {
    var v = veri, t = T();
    this.basCiz(alt || "", v); this.girdiCiz();
    this.kumelerCiz(v && v.sayac && v.sayac.robot, secili); this.kapiCiz(); this.ciktiCiz(odul && odul.satir > 0, odul ? odul.satir : null);
    if (!v) this.yazi(t.okunuyor === this.durumYazi ? t.okunuyor : "", this.L.W / 2, this.L.H / 2, {h: "center", p: 13});
  };
  Bant.prototype.ciz_robots = function () { this.ciz_genel(dil() === "en" ? "robot clusters" : "robot kümeleri"); };
  Bant.prototype.ciz_robot = function () { this.ciz_genel(ad(this.id), this.id); };
  Bant.prototype.ciz_app = function () {
    if (!this.L.ince) return this.ciz_genel(location.pathname.indexOf("/pb") === 0 ? "PB" : "/app");
    // sinaps şeridi: 8 nöron (son satırın tazeliğiyle yanar) → sinaps (onay kapısı) → çıktı
    var c = this.c, L = this.L, b = this, v = veri, son = (v && v.son) || [], n = KUME.length, x0 = L.W < 560 ? 12 : 150, x1 = L.W - (L.W < 560 ? 70 : 170), cy = L.H / 2;
    // dar ekranda da iki etiket (ADIM 4: pb-v2-site farkı "RECLA BEYNİ / MONEY IN · 0 dar ekranda çizilmiyor"): üstte küçük, sıra aşağı iner
    if (L.W >= 560) this.yazi(T().baslik, 12, cy, {p: 11});
    else { cy += 6; this.yazi(T().baslik, 12, 8, {p: 9}); this.yazi(T().odul + (odul ? sayi(odul.satir) : "████"), L.W - 12, 8, {h: "right", p: 9, r: odul && odul.satir > 0 ? yesilYazi() : SOLUK, k: "500"}); }
    KUME.forEach(function (k, i) {
      var x = x0 + (x1 - x0) * (i + .5) / n, sat = son.find(function (s) { return s.robot === k[0]; }), dk = sat ? (Date.now() - new Date(sat.zaman).getTime()) / 60000 : 1e9;
      var tazelik = v && !durdu(v) ? (dk <= 60 ? 1 : dk <= 1440 ? .45 : 0) : 0, p = b.parlak[k[0]] || {g: 0}, g = Math.max(tazelik, p.g);
      c.beginPath(); c.arc(x, cy - 7, 7, 0, 7); c.fillStyle = g > .02 ? "rgba(52,199,89," + (.25 + .75 * g) + ")" : ink(.16); c.fill();
      c.strokeStyle = ink(.28); c.stroke();
      if (i < n - 1) { c.beginPath(); c.moveTo(x + 8, cy - 7); c.lineTo(x + (x1 - x0) / n - 8, cy - 7); c.strokeStyle = ink(.12); c.stroke(); }
      b.yazi(k[2], x, cy + 14, {h: "center", p: 8.5, r: SOLUK, k: "500"});
    });
    var gx = x1 + 22; c.lineWidth = 4 + this.kapiIsik * 4; c.strokeStyle = this.kapiIsik > .02 ? YESIL : KAPI; c.beginPath(); c.moveTo(gx, cy - 20); c.lineTo(gx, cy + 6); c.stroke(); c.lineWidth = 1;
    this.yazi(dil() === "en" ? "GATE" : "KAPI", gx, cy + 16, {h: "center", p: 8.5, r: SOLUK, k: "500"});
    var ox = gx + 26; c.fillStyle = this.ciktiIsik > .02 ? YESIL : ink(.6); c.fillRect(ox - 4, cy - 11, 8, 8);
    if (L.W >= 560) this.yazi(T().odul + (odul ? sayi(odul.satir) : "████"), L.W - 12, cy - 7, {h: "right", p: 10, r: odulRenk(odul && odul.satir > 0)});
  };
  Bant.prototype.ciz_hareket = function () {
    // akış nehri: son 30 satır zaman ekseninde girdiden kapıya akar; şerit = robot; insan onayı kapı çizgisinde halka
    var c = this.c, L = this.L, b = this, v = veri, t = T();
    this.basCiz(t.nehir + ((v && v.son) ? v.son.length : 0) + t.satir, v); this.girdiCiz(); this.kapiCiz(); this.ciktiCiz(odul && odul.satir > 0, odul ? odul.satir : null);
    var A = L.alan, son = (v && v.son) || [], y1 = A.y1 + 8, y2 = A.y2 - 4, cy = (y1 + y2) / 2, amp = (y2 - y1) / 2;
    c.beginPath();
    for (var x = L.girdi.x; x <= L.kapi.x; x += 4) { var yy = cy + Math.sin(x / 70) * amp * .18 - amp * .78; x === L.girdi.x ? c.moveTo(x, yy) : c.lineTo(x, yy); }
    for (x = L.kapi.x; x >= L.girdi.x; x -= 4) c.lineTo(x, cy + Math.sin(x / 70) * amp * .18 + amp * .78);
    c.closePath(); c.fillStyle = "rgba(52,199,89,.07)"; c.fill();
    if (!son.length) return;
    var zs = son.map(function (s) { return new Date(s.zaman).getTime(); }), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs), gen = Math.max(1, z1 - z0);
    var xa = A.x1 + 8, xb = L.kapi.x - 12;
    son.forEach(function (s, i) {
      var x = xa + (xb - xa) * (zs[i] - z0) / gen, j = KUME.findIndex(function (k) { return k[0] === s.robot; });
      var y = s.robot === "insan" ? cy : cy + Math.sin(x / 70) * amp * .18 + (j < 0 ? 0 : (j - 3.5) / 4) * amp * .72;
      var yan = b.nehirIsik != null && Math.abs(x - b.nehirIsik) < 18;
      if (s.robot === "insan") { c.beginPath(); c.arc(x, y, 5, 0, 7); c.strokeStyle = yan ? YESIL : KAPI; c.lineWidth = 2; c.stroke(); c.lineWidth = 1; }
      else { c.fillStyle = yan ? (KOTU[s.sonuc] ? KIRMIZI : YESIL) : (KOTU[s.sonuc] ? KOTU_SOLUK : s.sonuc === "bekliyor" ? "rgba(232,180,90,.8)" : ink(.55)); c.fillRect(x - 3, y - 3, 6, 6); }
    });
    if (b.nehirIsik != null) { c.strokeStyle = "rgba(52,199,89,.5)"; c.beginPath(); c.moveTo(b.nehirIsik, y1); c.lineTo(b.nehirIsik, y2); c.stroke(); }
    this.yazi(saat(new Date(z0).toISOString()), xa, y2 + 12, {p: 9.5, r: SOLUK, k: "500"});
    this.yazi(saat(new Date(z1).toISOString()), L.kapi.x - (L.dar ? 60 : 84), y2 + 12, {p: 9.5, r: SOLUK, k: "500", h: "right"});
  };
  Bant.prototype.ciz_cevap = function () {
    // kaynak izi: sayfada geçen ders kimlikleri (düğüm) · uyduları dayanak dosyasındaki alıntı · çizgi bu sayfaya · sağda dış bağlantılar
    var c = this.c, L = this.L, b = this, t = T(), iz = this.kaynakIzi();
    this.basCiz(t.kaynak, veri);
    var A = L.alan, merk = {x: L.dikey ? L.W / 2 : A.x1 + (A.x2 - A.x1) * .72, y: L.dikey ? A.y2 - 20 : (A.y1 + A.y2) / 2}, n = iz.kim.length;
    // kimlikler sütunlara dizilir; satır aralığı 16 px'ten darsa etiket yazılmaz (üst üste binmesin)
    var sut = Math.max(1, Math.ceil(n / (L.dar ? 5 : 9))), sat = Math.ceil(n / sut) || 1, sw = Math.max(40, (merk.x - A.x1 - 60) / sut), etiket = (A.y2 - A.y1 - 16) / Math.max(1, sat - 1) >= 16 && sw >= 78;
    iz.kim.forEach(function (k, i) {
      var x, y;
      if (L.dikey) { var sd = Math.ceil(n / 3); x = 20 + (L.W - 40) * ((i % sd) + .5) / sd; y = A.y1 + 16 + Math.floor(i / sd) * 30; }
      else { var j = Math.floor(i / sat), r0 = i % sat; x = A.x1 + 14 + j * sw + (r0 % 2) * 10; y = A.y1 + 8 + (A.y2 - A.y1 - 16) * (sat === 1 ? .5 : r0 / (sat - 1)); }
      var isik = b.izIsik === i;
      c.strokeStyle = isik ? YESIL : ink(.16); c.lineWidth = isik ? 2 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(merk.x, merk.y); c.stroke(); c.lineWidth = 1;
      var r = rastgele(tohum(k.id)); c.fillStyle = isik ? YESIL : NOKTA;
      for (var q = 0; q < k.n; q++) { var aa = r() * 6.283, rr = 7 + r() * 7; c.fillRect(x + Math.cos(aa) * rr - 1, y + Math.sin(aa) * rr - 1, 2, 2); }
      c.fillStyle = isik ? YESIL : ink(1); c.fillRect(x - 4, y - 4, 8, 8);
      if (etiket && !L.dikey) b.yazi(k.id, x + 10, y, {p: 9, r: SOLUK, k: "500"});
    });
    c.beginPath(); c.arc(merk.x, merk.y, 11, 0, 7); c.fillStyle = "#FFFFFF"; c.fill(); if (acikZemin()) { c.strokeStyle = ink(.4); c.lineWidth = 1.5; c.stroke(); c.lineWidth = 1; }
    this.yazi(t.buCevap, merk.x, merk.y - 20, {h: "center", p: 10});
    for (var e = 0; e < Math.min(iz.dis, 12); e++) {
      var ex = L.dikey ? merk.x + 30 + e * 10 : merk.x + 40 + (e % 4) * 16, ey = L.dikey ? merk.y + 18 : merk.y - 24 + Math.floor(e / 4) * 16;
      if (ex > L.W - 10) continue; c.setLineDash([2, 3]); c.strokeStyle = ink(.25); c.beginPath(); c.moveTo(merk.x + 11, merk.y); c.lineTo(ex, ey); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(ex, ey, 3.5, 0, 7); c.strokeStyle = SOLUK; c.stroke();
    }
    if (!n) this.yazi(dil() === "en" ? "no source-trace id on this page" : "bu sayfada kaynak izi kimliği yok", merk.x, merk.y + 28, {h: "center", r: SOLUK, k: "500"});
  };
  Bant.prototype.kaynakIzi = function () {
    if (this._iz) return this._iz;
    var ana = d.querySelector("main") || d.body, metin = ana.textContent || "", kim = [];
    Object.keys(V.kaynak).forEach(function (id) { if (metin.indexOf(id) >= 0) kim.push({id: id, n: V.kaynak[id]}); });
    var dis = {}; ana.querySelectorAll('a[href^="http"]').forEach(function (a) { try { var u = new URL(a.href); if (u.host !== location.host && !/recla\.app$/.test(u.host)) dis[u.href] = 1; } catch (e) {} });
    return (this._iz = {kim: kim, dis: Object.keys(dis).length});
  };
  Bant.prototype.ciz_musteri = function () {
    // o iş ortağının robot kümesi: kafa içinde iz noktaları (1 nokta = 1 iz, en çok 600 çizilir) · sahip akışı olan iş ortağında o iş ortağının satırları yeşil
    var c = this.c, L = this.L, t = T(), kart = V.kart[this.id] || null, v = this.akisi();
    this.basCiz(kart ? kart.ad : this.id, v); this.girdiCiz(); this.kapiCiz(); this.ciktiCiz(kart && kart.etk === "ortak" && odul && odul.satir > 0, odul ? odul.satir : null);
    var A = L.alan, cx = (A.x1 + A.x2) / 2, cy = (A.y1 + A.y2) / 2, rx = (A.x2 - A.x1) / 2 - 8, ry = (A.y2 - A.y1) / 2 - 4;
    c.strokeStyle = ink(.2); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.stroke();
    var n = kart ? Math.min(600, kart.iz) : 0, r = rastgele(tohum(this.id)), px = L.dar ? 1.6 : 2;
    c.fillStyle = kart ? NOKTA : ink(.10);
    for (var q = 0, k = 0; q < n * 30 && k < n; q++) { var x = r() * 2 - 1, y = r() * 2 - 1; if (x * x + y * y <= 1) { k++; c.fillRect(cx + x * rx - px / 2, cy + y * ry - px / 2, px, px); } }
    var mine = v && v.son ? v.son.filter(function (s) { return s.sahip === this.id; }, this) : [], g = this.parlak.musteri || {g: 0};
    if (mine.length) { c.globalAlpha = Math.max(.35, g.g); c.fillStyle = YESIL; mine.forEach(function (s, i) { var a = tohum(s.zaman + i) / 4294967296 * 6.283; c.fillRect(cx + Math.cos(a) * rx * .5 - 3, cy + Math.sin(a) * ry * .5 - 3, 6, 6); }); c.globalAlpha = 1; }
    this.yazi(kart ? sayi(kart.iz) + t.izler + (kart.iz > 600 ? " · 600" + t.cizildi : "") : t.kartYok, cx, A.y2 + 10, {h: "center", p: 10, r: SOLUK, k: "500"});
  };

  // ── durum satırı (metin, gerçek veri) ──
  Bant.prototype.durumYaz = function () {
    var t = T(), v = this.akisi(), parca = [], el = this.el;
    if (this.tur === "musteri") {
      var k = V.kart[this.id];
      // onarım 2 · Y2 (şef fc9292): veri alanı "tur":"müşteri" ekrana/title/aria'ya basılmaz; AD-TABLOSU (kur_kelime): ödemeyen → aday, ödeyen → iş ortağı
      //   Y2b (denetçi 3. tur): etiket tek düz söz, ham alan değeri (kendi-işi · ödemeyen · ücretsiz-başlangıç) yazılmaz: kendi işi (kullanıcının kendi işletmesi
      //   aday değildir) → "kendi işi" · ödeyen → "iş ortağı" · gerisi → "aday". Gömülü veride ham alanlar yok, yalnız bu sonuç (etk: kendi · ortak · aday)
      var etk = k && (k.etk === "kendi" ? t.turKendi : k.etk === "ortak" ? t.turOrtak : t.turAday);
      parca.push(k ? t.kart + etk + " · " + t.sonHareket + gunYaz(k.son_hareket) : t.kartYok);
      if (!V.sahip[this.id]) { parca.unshift(t.akisYok); el.setAttribute("data-durdu", ""); this.durumBas(parca); this.dugme.disabled = true; this.dugme.style.display = "none"; return; }
      if (v && v.son) parca.push(v.son.filter(function (s) { return s.sahip === this.id; }, this).length + t.sahipSatir);
    }
    if (!yuklendi) { this.durumEl.textContent = this.durumYazi = t.okunuyor; return; }
    // F2 (2 Eki · şef fark listesi): "akış durdu · veri alınamadı · ▶ tekrar" kırık hâli yok; veri yoksa tek satır ve ölçülen neden (HTTP kodu ya da ağ)
    if (!v) { el.setAttribute("data-durdu", ""); var nd = this.tur === "musteri" && V.sahip[this.id] ? sahipHata[this.id] : veriHata; this.durumEl.textContent = this.durumYazi = ""; this.durumEl.title = (this.tur === "musteri" && V.sahip[this.id] ? V.sahip[this.id] : "/robots/hareket.json") + " → " + (nd || "████"); if (this.dugme) this.dugme.style.display = "none"; return; }
    if (this.dugme) this.dugme.style.display = "";
    {  // (f4297ce5'te buradaki "else" yukarıdaki if (this.dugme) satırına bağlanmıştı: düğmeli bantlarda durum satırı kurulmuyordu)
      if (durdu(v)) el.setAttribute("data-durdu", ""); else el.removeAttribute("data-durdu");
      parca.unshift(dil() === "tr" ? "Son kayıt: " + uzunTR(sonKayit(v) || v.son_yazim) : (durdu(v) ? t.durduSon : t.canli) + once(sonKayit(v) || v.son_yazim));
      if (onbellek(v)) parca.unshift(t.cevrimdisi + saat(onbellek(v)));
      var sy = v.sayac || {};
      if (this.tur === "cevap") { var iz = this.kaynakIzi(); parca.push(iz.kim.length + t.kimlik, iz.dis + t.dis); }
      else if (this.tur === "robot") {
        var sat = (v.son || []).find(function (s) { return s.robot === this.id; }, this);
        parca.push(ad(this.id) + " · " + sayi(sy.robot && sy.robot[this.id] || 0) + t.g7, sat ? t.robotSon + saat(sat.zaman) : t.robotYok);
      } else if (this.tur === "hareket") parca.push(sayi(sy.g7) + t.g7, sayi(sy.robot && sy.robot.insan) + t.insanKapi);
      else if (this.tur === "app") parca.push(sayi(sy.sonuc && sy.sonuc.bekliyor) + t.bekliyor);
      else if (this.tur !== "musteri") {
        // ONARIM 1 · S5: robotlar · sistemler · araçlar ilk ekranda (envanter sayıları, ölçüm anıyla); robots bandında öne alınır
        if (this.tur === "robots" && V.envanter) parca.push(t.envanter + V.envanter.an + ": " + sayi(V.envanter.adli_robot) + t.adli + ", " + sayi(V.envanter.robot_calisiyor) + t.calisan
          + (V.envanter.sistem != null ? ", " + sayi(V.envanter.sistem) + t.sistem : "") + (V.envanter.arac != null ? ", " + sayi(V.envanter.arac) + t.arac : ""));
        parca.push(sayi(sy.g7) + t.g7, sayi(sy.robot && sy.robot.insan) + t.insanKapi, t.nokta);
      }
      parca.splice(1, 0, t.odul + (odul ? sayi(odul.satir) : "████"));
    }
    if (this.tur === "app") parca.push(t.sinaps);
    this.durumBas(parca);
    // tekrar yalnız akış canlıyken (veri var ve son kayıt 60 dk içinde); eski ya da boşsa düğme görünmez
    if (this.dugme) { this.dugme.textContent = t.tekrar; var oyn = !!(v && v.son && v.son.length && !durdu(v)); this.dugme.disabled = !oyn; this.dugme.style.display = oyn ? "" : "none"; }
  };

  // durum satırı yüksekliği sabit (CSS: geniş 2 · dar 3 satır): önce gelen parça önemli; sığmayan parça ekranda yazılmaz,
  // tam metin tuvalin erişilebilir adında ve title'da kalır (veri gelince satır uzayıp alttaki içeriği kaydırmasın)
  Bant.prototype.durumBas = function (parca) {
    var tam = parca.join(" · "), sinir = this.tv.clientWidth < 560 ? 108 : 250, g = [];
    // ana sayfa şeridi (bb-ana) + /app şeridi (bb-app): iki satırlık kutu; sınır kutunun genişliğinden (mono ~0,62 em), sığmayan parça yazılmaz (kesik "…" 0)
    // öteki bantlar: satır sınırı CSS'teki gibi (dar 3 · geniş 2); sınır aşılınca "…" ile kesmek yerine parça yazılmaz (ADIM 4, /robots 375 ölçümü)
    // genişlik span'dan değil kapsayıcıdan (.bb-durum, esnek): span metne göre daralır, ilk kısa metin sınırı kendini küçültürdü
    var kap = this.durumEl.parentNode, cw = kap ? kap.clientWidth - 18 : 0;
    if (cw > 40) { var fs = parseFloat(getComputedStyle(this.durumEl).fontSize) || 13, sat = this.el.classList.contains("bb-ana") || this.el.classList.contains("bb-app") ? 2 : (innerWidth < 640 ? 3 : 2); sinir = Math.min(sinir, Math.floor(cw / (fs * .62)) * sat - 8); }
    parca.forEach(function (x) { if (!g.length || (g.join(" · ") + " · " + x).length <= sinir) g.push(x); });
    this.durumYazi = g.join(" · "); this.durumEl.textContent = this.durumYazi; this.durumEl.title = tam;
    this.tv.setAttribute("aria-label", T().baslik + ": " + tam);
  };
  // ── hareket (sınırlı) ──
  Bant.prototype.satirOynat = function (s) {
    var L = this.L, kotu = !!KOTU[s.sonuc];
    if (this.tur === "musteri") { this.parlak.musteri = {g: 1}; return; }
    if (this.tur === "hareket" || this.tur === "cevap") return;
    var m = L.ince ? null : this.merkez(s.robot);
    if (AZ || L.ince) { this.parlak[s.robot] = {g: 1, kotu: kotu}; if (s.robot === "insan") { this.kapiIsik = 1; this.kapiRenk = "iyi"; } return; }
    var g = {x: L.girdi.x, y: L.girdi.y}, k = this.kapiOrta(), o = {x: L.cikti.x, y: L.cikti.y}, yol;
    if (s.robot === "insan") yol = [g, k]; else if (m) { yol = [g, m]; if (s.tur === "yayin") yol.push(o); else if (s.tur === "birlesme") yol.push(k, o); } else yol = [g];
    this.parca.push({yol: yol, i: 0, t: 0, x: g.x, y: g.y, renk: kotu ? KIRMIZI : YESIL, s: s});
  };
  Bant.prototype.ilerle = function (dt) {
    var b = this, devam = false;
    this.parca = this.parca.filter(function (p) {
      if (p.i >= p.yol.length - 1) return false;
      var a = p.yol[p.i], c = p.yol[p.i + 1]; p.t += dt / 380; devam = true;
      if (p.t >= 1) {
        p.t = 0; p.i++;
        if (p.i === 1 && p.s.robot !== "insan") b.parlak[p.s.robot] = {g: 1, kotu: !!KOTU[p.s.sonuc]};
        if (p.s.robot === "insan" && p.i === 1) { b.kapiIsik = 1; b.kapiRenk = "iyi"; } else if (p.s.tur === "birlesme" && p.i === 2) { b.kapiIsik = 1; b.kapiRenk = "bekle"; }
        if (p.i === p.yol.length - 1 && p.yol.length > 2) b.ciktiIsik = 1;
        p.x = p.yol[p.i].x; p.y = p.yol[p.i].y; return p.i < p.yol.length - 1;
      }
      p.x = a.x + (c.x - a.x) * p.t; p.y = a.y + (c.y - a.y) * p.t; return true;
    });
    Object.keys(this.parlak).forEach(function (k) { if (b.parlak[k].g > 0) { b.parlak[k].g = Math.max(0, b.parlak[k].g - dt / 1400); devam = true; } });
    ["kapiIsik", "ciktiIsik", "halIsik"].forEach(function (k) { if (b[k] > 0) { b[k] = Math.max(0, b[k] - dt / 1400); devam = true; } });
    if (this.nehirIsik != null) { this.nehirIsik += dt * Math.max(.08, (this.L.kapi.x - this.L.girdi.x) / 2400); if (this.nehirIsik > this.L.kapi.x) this.nehirIsik = null; else devam = true; }
    if (this.izSayac != null) { this.izSayac += dt; var i = Math.floor(this.izSayac / 360); if (i >= this.kaynakIzi().kim.length) { this.izIsik = this.izSayac = null; } else { this.izIsik = i; devam = true; } }
    return devam;
  };
  Bant.prototype.oynat = function (satirlar) {
    if (!this.L && !this.boyut()) return;
    if (this.tur === "hareket") { if (!AZ) this.nehirIsik = this.L.girdi.x; }
    else if (this.tur === "cevap") { if (!AZ) { this.izSayac = 0; this.izIsik = 0; } }
    else satirlar.slice(0, EN_COK).reverse().forEach(function (s) { this.kuyruk.push(s); }, this);
    if (AZ) { while (this.kuyruk.length) this.satirOynat(this.kuyruk.shift()); this.ciz(); return; }
    calistir();
  };
  Bant.prototype.tekrar = function () { var v = this.akisi(); this.oynat(v && v.son ? v.son : []); };

  var bantlar = [], onceki = 0, calisiyor = false, sonAdim = 0;
  function kare(t) {
    var dt = onceki ? Math.min(64, t - onceki) : 16; onceki = t; var devam = false;
    bantlar.forEach(function (b) {
      if (b.kuyruk.length && t - (b.sonAdim || 0) >= ADIM_MS) { b.sonAdim = t; b.satirOynat(b.kuyruk.shift()); }
      if (b.ilerle(dt) || b.kuyruk.length) devam = true;
      if (b.gorunur) b.ciz();
    });
    if (devam) requestAnimationFrame(kare); else { calisiyor = false; onceki = 0; }
  }
  function calistir() { if (!calisiyor && !AZ) { calisiyor = true; requestAnimationFrame(kare); } }

  function hepsiniYaz() { bantlar.forEach(function (b) { b.durumYaz(); b.ciz(); }); }
  function oku(ilk) {
    var sahipler = {}; bantlar.forEach(function (b) { if (b.tur === "musteri" && V.sahip[b.id]) sahipler[b.id] = V.sahip[b.id]; });
    return Promise.all([
      al("/robots/hareket.json").then(function (v) { veriHata = null; return v; }, function (e) { veriHata = /^\d{3}$/.test(e && e.message) ? e.message : (dil() === "en" ? "network error" : "ağ hatası"); try { console.warn("[beyin] kayıt okunamadı: " + veriHata); } catch (_) {} return null; }),
      Promise.all(Object.keys(sahipler).map(function (id) { return al(sahipler[id]).then(function (v) { sahipVeri[id] = v; sahipHata[id] = null; }, function (e) { sahipVeri[id] = null; sahipHata[id] = /^\d{3}$/.test(e && e.message) ? e.message : (dil() === "en" ? "network error" : "ağ hatası"); try { console.warn("[beyin] " + id + " kaydı okunamadı: " + sahipHata[id]); } catch (_) {} }); })),
      ilk ? al("/beyin/odul.json").then(function (o) { odul = o; }, function () { odul = null; }) : null
    ]).then(function (r) {
      var v = r[0], eski = sonGorulen, enYeni = v && v.son && v.son[0] ? v.son[0].zaman : null;
      veri = v; yuklendi = true; sonGorulen = enYeni || eski;
      hepsiniYaz();
      if (ilk) { if (v && !durdu(v)) bantlar.forEach(function (b) { if (b.gorunur && !b.oynadi) { b.oynadi = true; b.tekrar(); } }); }
      else if (eski && enYeni && enYeni > eski) {
        // yeni satır: robot "yeni hareket" nabzı bir kez + yalnız yeni satırlar gerçek sırasıyla
        var yeni = v.son.filter(function (s) { return s.zaman > eski; });
        bantlar.forEach(function (b) { b.halIsik = 1; if (b.tur !== "musteri") b.oynat(yeni); else b.ciz(); });
        calistir();
      }
    });
  }


  // TUR 3 (6 Eki, kullanıcı "minik robotlar … komple yok et"): kaydırmaya bağlı minik robotlar ve onları besleyen/ölçen bütün kod kaldırıldı; bant aynen.
  function kur() {
    d.querySelectorAll(".bb[data-bb]").forEach(function (el) { if (!el.__bb) { el.__bb = new Bant(el); bantlar.push(el.__bb); } });
    if (!bantlar.length) return;
    bantlar.forEach(function (b) { b.boyut(); b.durumYaz(); b.ciz(); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (g) {
        g.forEach(function (x) { var b = x.target.__bb; b.gorunur = x.isIntersecting; if (b.gorunur) { b.ciz(); if (yuklendi && !b.oynadi && veri && !durdu(veri)) { b.oynadi = true; b.tekrar(); } } });
      });
      bantlar.forEach(function (b) { io.observe(b.el); });
    } else bantlar.forEach(function (b) { b.gorunur = true; });
    // /app dar ekran (sağ sütuna yer yok): yan sahne karşılamanın içine akışta girer; genişte sağ sütuna döner.
    //   Gözlemci geri çağrısı boyamadan önce koşar: karşılama sahneyle birlikte ilk kez boyanır (yükleme kayması 0)
    var yan = d.querySelector(".bb.bb-yan"), GENIS = window.matchMedia ? matchMedia("(min-width:1240px) and (min-height:700px)") : null;
    function icYer() {
      if (!yan) return;
      var hedef = GENIS && !GENIS.matches ? d.querySelector(".cihaz .sayfa.ana-ekran .karsila") : null, b = yan.__bb;
      if (hedef) { if (yan.parentNode === hedef) return; hedef.appendChild(yan); yan.classList.add("bb-ic"); }
      else { if (yan.parentNode === d.body) return; d.body.appendChild(yan); yan.classList.remove("bb-ic"); }
      if (b) { b.L = null; b.boyut(); b.ciz(); }
    }
    if (yan) { icYer(); new MutationObserver(icYer).observe(d.body, {childList: true, subtree: true}); if (GENIS && GENIS.addEventListener) GENIS.addEventListener("change", icYer); }
    function yenidenCiz() { bantlar.forEach(function (b) { b.ciz(); }); }
    addEventListener("rc-pb2", yenidenCiz); if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", yenidenCiz);
    var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { bantlar.forEach(function (b) { b.L = null; b.boyut(); b.ciz(); }); }, 150); });
    new MutationObserver(hepsiniYaz).observe(kok, {attributes: true, attributeFilter: ["lang"]});
    // veri: sayfa yüklendikten sonra boşta (ilk boyama ve LCP'yi beklemez)
    function basla() { oku(true).then(function () { setInterval(function () { if (!d.hidden && bantlar.some(function (b) { return b.gorunur; })) oku(false); }, YOKLAMA_MS); }); }
    function bosta() { (window.requestIdleCallback || function (f) { setTimeout(f, 200); })(basla, {timeout: 2500}); }
    if (d.readyState === "complete") bosta(); else addEventListener("load", bosta);
  }
  // durağan ilk ekran iskeleti varsa (/app) uygulama onu kendi ekranıyla değiştirene kadar beklenir: gözlemciler kalıcı öğelere bağlanır
  function baslat() { if (!d.querySelector("[data-ilk-son]")) { kur(); return; } var mo = new MutationObserver(function () { if (!d.querySelector("[data-ilk-son]")) { mo.disconnect(); kur(); } }); mo.observe(d.body || kok, {childList: true, subtree: true}); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", baslat); else baslat();
  // Onarım 1 · Ö10: bant DOMContentLoaded'da giren sayfada (/app/uygulama) defer betik "interactive"te boş taradı, tuval hiç çizilmedi → bant yoksa load'da bir daha
  addEventListener("load", function () { if (!bantlar.length) baslat(); });
})();
