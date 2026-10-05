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
  // onaylı logo (Bilinc/recla/marka/logo-ana/recla-logo-ana.svg bayt eşi): bant robotu ve arka robotlar aynı görüntüyü çizer; yüklenince bantlar yeniden çizilir
  var LOGO = "/prototip/recla-logo-ana.svg", logo = null, logoHazir = false;
  // LM eki 2 (şef 8ec51732, 5 Eki · kullanıcı "aynı formatın dark mode white modları vardı." · marka/KARAR-logo-pil.md:23): açık zeminde aynı formatın
  //   açık hâli (recla-logo-ana-acik.svg: marka zinciri kafa-ana.py oyuk_simsek, açık girdi; geometri ana ile aynı, kafa #1B1A17). Bant: acikZemin() · arka: arkaCiz a.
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
  function al(u) { return fetch(u, {cache: "no-store"}).then(function (r) { if (!r.ok) throw new Error(r.status);
    var ob = r.headers && r.headers.get ? r.headers.get("X-Recla-Onbellek") : null;
    return r.json().then(function (j) { if (ob && !isNaN(Date.parse(ob)) && j && typeof j === "object") Object.defineProperty(j, "__onbellek", {value: ob}); return j; }); }); }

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
    var hal = !v ? t.veriYok + " (" + (veriHata || "████") + ")" : onbellek(v) ? t.cevrimdisi + saat(onbellek(v)) : (durdu(v) ? t.durduSon + once(sonKayit(v) || v.son_yazim) : (this.halIsik > .02 ? t.yeni : t.bosta));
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
    if (!v) this.yazi(t.okunuyor === this.durumYazi ? t.okunuyor : t.veriYok + " (" + (veriHata || "████") + ")", this.L.W / 2, this.L.H / 2, {h: "center", p: 13});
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
    if (!v) { el.setAttribute("data-durdu", ""); var nd = this.tur === "musteri" && V.sahip[this.id] ? sahipHata[this.id] : veriHata; this.durumEl.textContent = this.durumYazi = t.veriYok + " (" + (nd || "████") + ")"; this.durumEl.title = (this.tur === "musteri" && V.sahip[this.id] ? V.sahip[this.id] : "/robots/hareket.json") + " → " + (nd || "████"); if (this.dugme) this.dugme.style.display = "none"; return; }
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
      al("/robots/hareket.json").then(function (v) { veriHata = null; return v; }, function (e) { veriHata = /^\d{3}$/.test(e && e.message) ? e.message : (dil() === "en" ? "network error" : "ağ hatası"); return null; }),
      Promise.all(Object.keys(sahipler).map(function (id) { return al(sahipler[id]).then(function (v) { sahipVeri[id] = v; sahipHata[id] = null; }, function (e) { sahipVeri[id] = null; sahipHata[id] = /^\d{3}$/.test(e && e.message) ? e.message : (dil() === "en" ? "network error" : "ağ hatası"); }); })),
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


  // ── ARKA ROBOTLAR · yalnız hareket anında (3 Eki fiş 20261003-0313 · kullanıcı 03:1x "sayfalar ekranlar o sirada kaydirilmiyorsa yok olmalilar
  //   direkt hic hissedilmemeliler / sadece kayaerken ya da sayfa yuklenirken degistirirken hissedilsinler") ──
  // Durum makinesi: BOŞTA (tuval opacity 0 + visibility hidden, çizim ve rAF yok) → tetik → GÖRÜNÜR (robotlar boş yere uçar; kaydırma sürdükçe
  //   içerikle birlikte kayar ve 450 ms'de bir yeni boş yere uçar) → tetik bitti (son kaydırmadan 300 ms, yükleme/geçişte 900 ms sonra) → SOLUYOR
  //   (250 ms opaklık) → BOŞTA (tuval silinir, kare çizimi durur). Tetikler: pencere ya da iç ekran kaydırması · sayfa yüklenişi · bağlantı tıklaması,
  //   beforeunload/pagehide · geri/ileri (popstate, pageshow) · /app ekran geçişi (.ekranlar sınıfı, ekran ekle/çıkar/gizle). Veri gelişi tetik değil.
  //   Hareket azaltmada hiç görünmez.
  // Görünüm (kullanıcı 03:1x "direkt secilen logoyu kullanmalisin her yerde malzeme olarak"): her robot onaylı logo dosyasının kendisi
  //   (/prototip/recla-logo-ana.svg = Bilinc/recla/marka/logo-ana/recla-logo-ana.svg bayt eşi) drawImage ile küçültülerek; elle ağız/göz/kafa çizimi 0.
  //   Logo değiştirilmez; kural 12 (son 60 dk gerçek kaydı olmayan robot sönük) yalnız saydamlıkla: canlı 1, değilse .5. Etiket altında.
  // Yerleşim: boş yer ekranda çizilenden ölçülür (yazı satırı kutuları, denetim/ortam öğeleri, zemini · kenarı · gölgesi görünen kutular, şerit + bant +
  //   pencere). /app: tuval ekranlardan bir kat üstte (z = .ekranlar + 1) ama yalnız boş hücreye; robot kaydırıcısının kutusundan ya da sabit/yapışkan
  //   bir öğenin altına taşarsa o karede çizilmez.
  var arka = null, CANLI_DK = DURDU_DK, YUKLEME_MS = 900, KAYDIRMA_MS = 300, SOLMA_MS = 250, YER_MS = 450;
  function zeminBul() { var s = d.querySelector(".cihaz .sayfa.ana-ekran"); return s && s.getClientRects().length ? s : null; }
  function arkaKur() {
    if (arka || !d.body) return;
    var cv = d.createElement("canvas"); cv.id = "rc-arka"; cv.setAttribute("aria-hidden", "true");
    var ek = d.querySelector(".cihaz .ekranlar"), z = -1;
    if (ek) { var ez = parseInt(getComputedStyle(ek).zIndex, 10); z = (isFinite(ez) ? ez : 0) + 1; }
    cv.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:" + z + ";pointer-events:none;opacity:0;visibility:hidden";
    d.body.insertBefore(cv, d.body.firstChild);
    arka = {cv: cv, c: cv.getContext("2d"), yer: [], ucus: null, ortu: [], cizilen: [], hal: "bosta", tetik: null, ust: z > 0,
      bitis: 0, sonYer: 0, raf: 0, bitT: null, solT: null, kare: 0};
    logoAl();
    arkaDinle();
    tetik("yukleme", YUKLEME_MS);
  }
  var KAPALI = "#rc-serit,#rc-harita,#rc-gorunum,.bb,[role=dialog]", DENETIM = "a,button,input,select,textarea,img,svg,video,canvas,iframe,label,summary,[role=button],[tabindex]:not([tabindex='-1'])";
  function gorunur(e) {
    if (e.checkVisibility) return e.checkVisibility({opacityProperty: true, visibilityProperty: true});
    for (var n = e; n && n.nodeType === 1; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < .02) return false; }
    return true;
  }
  // doluluk haritası (1 = dolu): ekran G px hücrelere bölünür; tuval kendisi sayılmaz
  function doluluk(W, H, G) {
    var cw = Math.ceil(W / G), ch = Math.ceil(H / G), m = new Uint8Array(cw * ch), ortu = [], zm = null, Z = [], zr = null, gor = new WeakMap();
    if (arka && arka.ust) { var ze = zeminBul(); if (ze) { zr = ze.getBoundingClientRect(); for (var a = ze; a && a !== d.body; a = a.parentElement) { Z.push(a); if (a.classList.contains("cihaz")) break; } zm = new Uint8Array(cw * ch); } }
    function bas(r, pay, hd) {
      if (!r || r.width <= 0 || r.height <= 0 || r.right + pay < 0 || r.bottom + pay < 0 || r.left - pay > W || r.top - pay > H) return;
      var x0 = Math.max(0, Math.floor((r.left - pay) / G)), y0 = Math.max(0, Math.floor((r.top - pay) / G)), x1 = Math.min(cw - 1, Math.floor((r.right + pay) / G)), y1 = Math.min(ch - 1, Math.floor((r.bottom + pay) / G));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) hd[y * cw + x] = 1;
    }
    function ekranda(r) { return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < W && r.top < H; }
    function gG(e) { var v = gor.get(e); if (v === undefined) { v = gorunur(e); gor.set(e, v); } return v; }
    // 1 · yazı satırları
    var tw = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), n, rg = d.createRange();
    while ((n = tw.nextNode())) {
      if (!/\S/.test(n.data)) continue; var pe = n.parentElement; if (!pe || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(pe.tagName)) continue;
      rg.selectNodeContents(n); if (!ekranda(rg.getBoundingClientRect()) || !gG(pe)) continue;
      var rs = rg.getClientRects(); for (var i = 0; i < rs.length; i++) bas(rs[i], 2, m);
    }
    // 2 · denetim + ortam öğeleri, şerit/bant/pencere
    d.querySelectorAll(DENETIM + "," + KAPALI).forEach(function (e) { if (e === (arka && arka.cv)) return; var r = e.getBoundingClientRect(); if (ekranda(r) && gG(e)) bas(r, 2, m); });
    // 3 · görünen kutular (zemin · zemin görseli · kenar · gölge); /app'te ana ekranın kendisi ve ataları yalnız ana ekranın dışında dolu
    d.querySelectorAll("body *").forEach(function (e) {
      if (e === (arka && arka.cv)) return; var r = e.getBoundingClientRect(); if (!ekranda(r)) return;
      var cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") return;
      var bg = cs.backgroundColor, al = /rgba?\(([^)]*)\)/.exec(bg), sat = al ? al[1].split(",") : null, opak = bg !== "transparent" && !(sat && sat.length === 4 && +sat[3] <= .03);
      var kenar = ["Top", "Right", "Bottom", "Left"].some(function (k) { return parseFloat(cs["border" + k + "Width"]) > 0 && cs["border" + k + "Style"] !== "none" && !/rgba\([^)]*,\s*0\)|transparent/.test(cs["border" + k + "Color"]); });
      // sözde öğe (::before/::after) zemini: yapışkan başlığın buzlu zemini burada (ana sayfa 375: robot başlığın altında kalıyordu)
      var sz = ["::before", "::after"].some(function (k) { var ps = getComputedStyle(e, k); if (ps.content === "none" || ps.display === "none") return false; var pb = ps.backgroundColor, pa = /rgba?\(([^)]*)\)/.exec(pb), pt = pa ? pa[1].split(",") : null; return (pb !== "transparent" && !(pt && pt.length === 4 && +pt[3] <= .03)) || ps.backgroundImage !== "none" || ps.boxShadow !== "none" || ps.backdropFilter && ps.backdropFilter !== "none"; });
      var yapiskan = (cs.position === "fixed" || cs.position === "sticky") && r.width * r.height < W * H * .6;
      if (!(opak || cs.backgroundImage !== "none" || kenar || cs.boxShadow !== "none" || sz || yapiskan || (cs.backdropFilter && cs.backdropFilter !== "none")) || !gG(e)) return;
      if (yapiskan) ortu.push(r);
      bas(r, cs.boxShadow !== "none" ? 24 : 0, zm && Z.indexOf(e) >= 0 ? zm : m);
    });
    if (zm) for (var y = 0; y < ch; y++) for (var x = 0; x < cw; x++) { var cx = x * G + G / 2, cy = y * G + G / 2; if (zm[y * cw + x] && !(cx > zr.left && cx < zr.right && cy > zr.top && cy < zr.bottom)) m[y * cw + x] = 1; }
    // tümleşik tablo: bir dikdörtgendeki dolu hücre sayısı O(1) (yerleşim her DOM değişiminde ucuz kalsın)
    var I = new Uint32Array((cw + 1) * (ch + 1));
    for (var yy = 0; yy < ch; yy++) for (var xx = 0; xx < cw; xx++) I[(yy + 1) * (cw + 1) + xx + 1] = m[yy * cw + xx] + I[yy * (cw + 1) + xx + 1] + I[(yy + 1) * (cw + 1) + xx] - I[yy * (cw + 1) + xx];
    function dolu(x0, y0, x1, y1) { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(cw - 1, x1); y1 = Math.min(ch - 1, y1); if (x1 < x0 || y1 < y0) return 0;
      return I[(y1 + 1) * (cw + 1) + x1 + 1] - I[y0 * (cw + 1) + x1 + 1] - I[(y1 + 1) * (cw + 1) + x0] + I[y0 * (cw + 1) + x0]; }
    return {m: m, cw: cw, ch: ch, G: G, dolu: dolu, ortu: ortu};
  }
  var ETIKET = "500 10px ui-monospace,SFMono-Regular,Menlo,monospace";
  function etiket(i) { var say = (veri && veri.sayac && veri.sayac.robot) || {}; return KUME[i][2] + " " + sayi(say[KUME[i][0]] || 0); }
  function boyu(i) { var say = (veri && veri.sayac && veri.sayac.robot) || {}, b = Math.round(26 + Math.min(18, Math.log(1 + (say[KUME[i][0]] || 0)) * 3.6)); return innerWidth < 640 ? Math.round(b * .72) : b; }
  // robot + etiketi (etiket genişliği ölçülür) çevresinde P px boşlukla yalnız tamamen boş dikdörtgene oturur; her robot kendi tohum noktasına en yakın boş yere
  function arkaYerlestir(o) {
    var W = innerWidth, H = innerHeight, G = o.G, P = W < 640 ? 6 : 14, tutulan = [], yer = [], c = arka.c;
    c.font = ETIKET;
    function serbest(x, y, w, h) { if (x - P < 0 || y - P < 0 || x + w + P > W || y + h + P > H) return false;
      return !o.dolu(Math.floor((x - P) / G), Math.floor((y - P) / G), Math.floor((x + w + P) / G), Math.floor((y + h + P) / G)); }
    KUME.forEach(function (k, i) {
      var s = boyu(i), w = Math.ceil(Math.max(s, c.measureText(etiket(i)).width + 4)), h = s + 14, r = rastgele(tohum("arka-" + k[0])), hx = r() * (W - w), hy = 60 + r() * (H - 60 - h), en = null, enD = 1e12;
      for (var y = P; y + h + P <= H; y += G) for (var x = P; x + w + P <= W; x += G) {
        var dd = (x - hx) * (x - hx) + (y - hy) * (y - hy); if (dd >= enD) continue;
        if (tutulan.some(function (t) { return x < t.x + t.w + 20 && t.x < x + w + 20 && y < t.y + t.h + 16 && t.y < y + h + 16; })) continue;
        if (!serbest(x, y, w, h)) continue;
        en = {x: x, y: y, s: s, w: w, h: h}; enD = dd;
      }
      if (en) { tutulan.push(en); en.kap = kapBul(en.x + en.w / 2, en.y + en.h / 2); }
      yer.push(en);
    });
    return yer;
  }
  // robotun altındaki kaydırıcı zinciri: robot bütün kaydırıcı atalarının (ve sabit bir ata yoksa pencerenin) kaymasıyla içerikle birlikte kayar
  //   (boş hücresinde kalır); en içteki kaydırıcının kutusu görünür alandır
  function kapBul(x, y) {
    var z = {el: null, ic: [], pencere: true};
    for (var e = d.elementFromPoint(x, y); e && e !== d.body && e !== kok; e = e.parentElement) {
      var cs = getComputedStyle(e);
      if (/auto|scroll/.test(cs.overflowY + " " + cs.overflowX) && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) { z.ic.push({e: e, x0: e.scrollLeft, y0: e.scrollTop}); if (!z.el) z.el = e; }
      if (cs.position === "fixed") { z.pencere = false; break; }
    }
    if (z.pencere) { z.x0 = scrollX; z.y0 = scrollY; }
    return z;
  }
  function kayma(k) {
    var dx = 0, dy = 0; if (!k) return [0, 0];
    k.ic.forEach(function (a) { dx += a.e.scrollLeft - a.x0; dy += a.e.scrollTop - a.y0; });
    if (k.pencere) { dx += scrollX - k.x0; dy += scrollY - k.y0; }
    return [dx, dy];
  }
  function robotCanli(v, k) { if (!v || !v.son || onbellek(v)) return false; return v.son.some(function (s) { return s && s.robot === k && (Date.now() - Date.parse(s.zaman)) <= CANLI_DK * 60000; }); }
  // bir kare: her robot = logo dosyası (drawImage), uçuşta yol üzerinde, sonra yerinde; konum kaydırıcısının kayması kadar ötelenir
  function arkaCiz(simdi, o) {
    var cv = arka.cv, c = arka.c, W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); arka.cizilen = []; arka.kare++;
    var a = kok.getAttribute("data-theme") === "light" || (kok.getAttribute("data-theme") !== "dark" && !(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches));
    var img = logoAl(a); if (!img) return;
    var hepsiDurdu = !veri || durdu(veri), kutu = new Map();
    function kapKutu(el) { var r = kutu.get(el); if (!r) { r = el.getBoundingClientRect(); kutu.set(el, r); } return r; }
    KUME.forEach(function (k, i) {
      var h = arka.yer[i]; if (!h) return;
      var u = arka.ucus && arka.ucus[i], x = h.x, y = h.y, q = 1, yolda = false;
      if (u) {
        var e = Math.max(0, Math.min(1, (simdi - u.t0) / u.sure)); q = 1 - Math.pow(1 - e, 3);
        if (e >= 1) arka.ucus[i] = null;
        else if (u.yol) { var f = q * (u.yol.length - 1), j = Math.min(u.yol.length - 2, Math.floor(f)), t2 = f - j; x = u.yol[j][0] + (u.yol[j + 1][0] - u.yol[j][0]) * t2; y = u.yol[j][1] + (u.yol[j + 1][1] - u.yol[j][1]) * t2; yolda = true; }
      }
      var dk = kayma(h.kap); x -= dk[0]; y -= dk[1];
      if (x + h.w < 0 || y + h.h < 0 || x > W || y > H) return;
      if (h.kap && h.kap.el) { var r = kapKutu(h.kap.el); if (x < r.left || y < r.top || x + h.w > r.right || y + h.h > r.bottom) return; }
      if (arka.ortu.some(function (r) { return x < r.right && r.left < x + h.w && y < r.bottom && r.top < y + h.h; })) return;
      // bu karede ekranda çizilene (yazı, düğme, kart, kayan ekran) değiyorsa çizilmez: robot içeriğin üstünde ya da arkasında görünmez
      if (o && o.dolu(Math.floor(x / o.G), Math.floor(y / o.G), Math.floor((x + h.w) / o.G), Math.floor((y + h.h) / o.G)) > 0) return;
      var canli = !hepsiDurdu && robotCanli(veri, k[0]), s = h.s, al = (canli ? 1 : .5) * (u && !u.yol ? q : 1), sc = u && !u.yol ? .6 + .4 * q : 1;
      var ss = s * sc, lx = x + h.w / 2;
      c.globalAlpha = al; c.drawImage(img, lx - ss / 2, y + (s - ss) / 2, ss, ss);
      if (!yolda && sc === 1 && yuklendi && veri) { c.globalAlpha = 1; c.font = ETIKET; c.fillStyle = a ? "rgba(11,11,11,.70)" : "rgba(246,244,239,.72)"; c.textAlign = "center"; c.fillText(etiket(i), lx, y + s + 11); }
      c.globalAlpha = 1;
      arka.cizilen.push({k: k[0], x: x, y: y, w: h.w, h: h.h});
    });
  }
  // ölçüm kancası (tek_arka_olc): durum + son karede çizilen robotlar + yerleşim ve ışık; yazma yok
  window.__rcArka = function () {
    if (!arka) return null; var cs = getComputedStyle(arka.cv);
    return {hal: arka.hal, tetik: arka.tetik, gorunur: arka.hal !== "bosta" && cs.visibility !== "hidden" && +cs.opacity > 0, opaklik: +cs.opacity, ust: arka.ust, az: !!AZ,
      logo: logo ? logo.currentSrc || logo.src : null, logoHazir: logoHazir, kare: arka.kare, ucuyor: !!(arka.ucus && arka.ucus.some(Boolean)), durdu: !veri || durdu(veri),
      cizilen: arka.hal === "bosta" ? [] : arka.cizilen.slice(),
      yer: arka.yer.map(function (h, i) { return h && {k: KUME[i][0], x: h.x, y: h.y, w: h.w, h: h.h, canli: !!veri && !durdu(veri) && robotCanli(veri, KUME[i][0])}; })};
  };
  window.__rcArkaHarita = function () { var W = innerWidth, G = W < 640 ? 4 : 8, o = doluluk(W, innerHeight, G); return {cw: o.cw, ch: o.ch, G: G, m: Array.prototype.join.call(o.m, "")}; };
  // onarım 1 · B1 (şef fc9292 · kullanıcı 28 Eyl 22:32 "direkt sitenin arka planina ucarak otursunlar"): /app'te de uçuş, ama yalnız boş hücrelerden.
  //   Hedef konumdan geriye 8 yönlü genişlik öncelikli arama; her ara konumda robot kutusu (2 px pay) doluluk haritasında boş. Başlangıç: eski yeri
  //   erişilebilirse o, değilse ekran kenarına değen en yakın boş konum (kenarın dışından girer), o da yoksa erişilen en uzak konum. Tek konumsa yol yok.
  function arkaYol(o, h, eski, W, H) {
    var G = o.G, x0 = h.x % G, y0 = h.y % G, nx = Math.floor((W - h.w - x0) / G) + 1, ny = Math.floor((H - h.h - y0) / G) + 1;
    if (nx < 1 || ny < 1) return null;
    var n = nx * ny, ata = new Int32Array(n).fill(-2), kuyruk = new Int32Array(n), bas = 0, son = 0, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    function px(i) { return [x0 + (i % nx) * G, y0 + Math.floor(i / nx) * G]; }
    function bos(i) { var p = px(i); return !o.dolu(Math.floor((p[0] - 2) / G), Math.floor((p[1] - 2) / G), Math.floor((p[0] + h.w + 2) / G), Math.floor((p[1] + h.h + 2) / G)); }
    var hedef = Math.round((h.y - y0) / G) * nx + Math.round((h.x - x0) / G); if (hedef < 0 || hedef >= n) return null;
    var eskiI = eski ? Math.round((eski.y - y0) / G) * nx + Math.round((eski.x - x0) / G) : -1, kenar = -1, uzak = hedef, bulunan = -1;
    ata[hedef] = -1; kuyruk[son++] = hedef;
    while (bas < son) {
      var i = kuyruk[bas++], cx = i % nx, cy = (i - cx) / nx; uzak = i;
      if (i === eskiI) { bulunan = i; break; }
      if (kenar < 0 && (cx === 0 || cy === 0 || cx === nx - 1 || cy === ny - 1)) { kenar = i; if (!eski) break; }
      for (var k = 0; k < 8; k++) { var ax = cx + D[k][0], ay = cy + D[k][1]; if (ax < 0 || ay < 0 || ax >= nx || ay >= ny) continue; var a = ay * nx + ax; if (ata[a] !== -2 || !bos(a)) continue; ata[a] = i; kuyruk[son++] = a; }
    }
    var bas0 = bulunan >= 0 ? bulunan : kenar >= 0 ? kenar : uzak; if (bas0 === hedef) return null;
    var yol = []; for (var z = bas0; z !== -1; z = ata[z]) yol.push(px(z));
    if (bulunan < 0 && kenar >= 0) { var p0 = yol[0], dis = p0[0] <= x0 ? [-h.w - 12, p0[1]] : p0[1] <= y0 ? [p0[0], -h.h - 12] : p0[0] + h.w >= W - G ? [W + 12, p0[1]] : [p0[0], H + 12]; yol.unshift(dis); }
    return yol;
  }
  // yeni yerleşim + uçuş: robot şu an çizildiği yerden (yoksa ekran kenarından) yeni boş yerine boş hücrelerden geçerek uçar
  function yerlestirUc(simdi, o) {
    var W = innerWidth, H = innerHeight, yeni = arkaYerlestir(o), eski = {};
    arka.cizilen.forEach(function (r) { eski[r.k] = r; });
    var ilk = arka.hal === "bosta";
    arka.ortu = o.ortu; arka.sonYer = simdi;
    arka.ucus = yeni.map(function (h, i) {
      if (!h) return null;
      var e = ilk ? null : eski[KUME[i][0]], yol = arkaYol(o, h, e, W, H);
      if (!yol && e && Math.abs(e.x - h.x) < 1 && Math.abs(e.y - h.y) < 1) return null;
      var uz = 0; if (yol) for (var j = 1; j < yol.length; j++) uz += Math.hypot(yol[j][0] - yol[j - 1][0], yol[j][1] - yol[j - 1][1]);
      return {t0: simdi, yol: yol, sure: yol ? Math.max(ilk ? 600 : 300, Math.min(ilk ? 900 : 700, uz / (ilk ? .5 : .8))) : 260};
    });
    arka.yer = yeni;
  }
  function kareDongu() {
    arka.raf = 0; if (arka.hal === "bosta") return;
    var simdi = performance.now(), o = doluluk(innerWidth, innerHeight, innerWidth < 640 ? 4 : 8);
    if (arka.hal === "gorunur" && simdi - arka.sonYer >= YER_MS) yerlestirUc(simdi, o);
    arkaCiz(simdi, o);
    arka.raf = requestAnimationFrame(kareDongu);
  }
  function sol() {
    if (!arka || arka.hal !== "gorunur") return;
    arka.hal = "soluyor"; arka.cv.style.transition = "opacity " + SOLMA_MS + "ms linear"; arka.cv.style.opacity = "0";
    clearTimeout(arka.solT); arka.solT = setTimeout(bitir, SOLMA_MS + 20);
  }
  function bitir() {
    if (!arka || arka.hal === "gorunur") return;
    arka.hal = "bosta"; arka.cv.style.visibility = "hidden"; arka.cv.style.opacity = "0";
    if (arka.raf) cancelAnimationFrame(arka.raf); arka.raf = 0; arka.ucus = null; arka.cizilen = [];
    arka.c.setTransform(1, 0, 0, 1, 0, 0); arka.c.clearRect(0, 0, arka.cv.width, arka.cv.height);
  }
  // tetik: görünür kıl (ya da görünürlüğü uzat); bitiş zamanı en geç tetikten ms sonra
  function tetik(neden, ms) {
    if (!arka || AZ || d.hidden) return;
    var simdi = performance.now();
    arka.tetik = neden; arka.bitis = Math.max(arka.hal === "gorunur" ? arka.bitis : 0, simdi + ms);
    clearTimeout(arka.bitT); arka.bitT = setTimeout(sol, arka.bitis - simdi);
    if (arka.hal === "gorunur") return;
    clearTimeout(arka.solT);
    if (arka.hal === "bosta") yerlestirUc(simdi, doluluk(innerWidth, innerHeight, innerWidth < 640 ? 4 : 8));
    arka.hal = "gorunur"; arka.cv.style.transition = "opacity 120ms linear"; arka.cv.style.visibility = "visible"; arka.cv.style.opacity = "1";
    if (!arka.raf) arka.raf = requestAnimationFrame(kareDongu);
  }
  function arkaDinle() {
    // kaydırma: pencere ve her iç ekran (yakalama evresi); bant içi kaydırma sayılmaz
    addEventListener("scroll", function (ev) { var t = ev.target; if (t && t.closest && t.closest(".bb")) return; tetik("kaydirma", KAYDIRMA_MS); }, {capture: true, passive: true});
    // sayfadan sayfaya: aynı kökenli bağlantı tıklaması, ayrılış, geri/ileri
    d.addEventListener("click", function (ev) {
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target && ev.target.closest && ev.target.closest("a[href]"); if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      var u; try { u = new URL(a.href, location.href); } catch (e) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search && u.hash)) return;
      tetik("gecis", YUKLEME_MS);
    }, true);
    addEventListener("beforeunload", function () { tetik("gecis", YUKLEME_MS); });
    addEventListener("pagehide", function () { tetik("gecis", YUKLEME_MS); });
    addEventListener("pageshow", function (ev) { if (ev.persisted) tetik("yukleme", YUKLEME_MS); });
    addEventListener("popstate", function () { tetik("gecis", YUKLEME_MS); });
    addEventListener("hashchange", function () { tetik("gecis", YUKLEME_MS); });
    // /app: ekrandan ekrana (.ekranlar sınıfı arkada · çekik · geçiş; ekran ekle/çıkar/gizle)
    var cihaz = d.querySelector(".cihaz");
    if (cihaz && window.MutationObserver) new MutationObserver(function (ms) {
      if (ms.some(function (m) {
        var t = m.target;
        if (m.type === "attributes") return m.attributeName === "class" ? t.classList.contains("ekranlar") && (m.oldValue || "") !== t.className : t.classList && (t.classList.contains("sayfa") || t.classList.contains("sekme-kok"));
        return [].some.call(m.addedNodes, ekran) || [].some.call(m.removedNodes, ekran);
      })) tetik("gecis", YUKLEME_MS);
    }).observe(cihaz, {subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "hidden"]});
    function ekran(n) { return n.nodeType === 1 && (n.classList.contains("sayfa") || n.classList.contains("sekme-kok") || n.classList.contains("ekranlar")); }
    if (window.matchMedia) { var mq = matchMedia("(prefers-reduced-motion: reduce)"); if (mq.addEventListener) mq.addEventListener("change", function () { AZ = mq.matches; if (AZ) { clearTimeout(arka.bitT); arka.hal = "soluyor"; bitir(); } }); }
  }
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
    arkaKur();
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
    var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { bantlar.forEach(function (b) { b.L = null; b.boyut(); b.ciz(); }); if (arka && arka.hal === "gorunur") yerlestirUc(performance.now(), doluluk(innerWidth, innerHeight, innerWidth < 640 ? 4 : 8)); }, 150); });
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
