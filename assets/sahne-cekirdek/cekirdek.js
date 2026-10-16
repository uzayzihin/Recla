(function () {
  "use strict";
  // /sahne/cekirdek · Reader Core sahnesi. Beyin programının (sahne-beyin/sahne.js) biçim formülü, veri yükleyicisi ve
  // çizicileri aynen kullanılır (window.ReclaBeyin); bu dosya yalnız dış dünyayı, kamerayı, akışları, HUD'u ve kartı ekler.
  var B = window.ReclaBeyin;
  var $ = function (s) { return document.querySelector(s); };
  var tuval = $("#ck-tuval");
  if (!B || !tuval) { if ($("#ck-yok")) $("#ck-yok").hidden = false; return; }
  var Q = new URLSearchParams(location.search), DIL = B.DIL, HAREKET_AZ = B.HAREKET_AZ;
  var TR = DIL !== "en";

  /* ---------- lob renkleri: 1-18 beyin sınıfları (sahne.js RENK) · 19-24 çekirdek (sahne.js) · 25-31 dış dünya ---------- */
  var LOB_EK = {
    19: [1, 0.77, 0.24, 1.0], 20: [1, 0.60, 0.0, 1.0], 21: [0.36, 0.62, 1.0, 0.32], 22: [1, 0.27, 0.23, 0.42], 23: [0.62, 0.82, 1.0, 1.0], 24: [1, 0.82, 0.5, 0.85],
    25: [0.46, 0.56, 0.80, 0.9],   // Max gövdesi, kapak, klavye
    26: [0.204, 0.78, 0.349, 1.0],  // iş ortağı sunucusu
    27: [0.62, 0.90, 0.69, 0.9],    // telefon
    28: [0.36, 0.62, 1.0, 0.6],    // soru / hüküm hattı
    29: [1, 0.77, 0.24, 0.8],       // Lockrule yolu, Depo
    30: [0.90, 0.95, 1.0, 1.0],    // The Reader halkası
    31: [1, 0.27, 0.23, 0.35]       // Kanca çarpma yolu
  };

  /* ---------- dış dünya geometrisi: her şey nokta (beyin ölçeğinde; beyin ≈ 1.2 genişlik, çekirdek yarıçap 0.085) ---------- */
  var EK = [], EKL = [];
  function ek(x, y, z, l) { EK.push(x, y, z); EKL.push(l); }
  function dogru(a, b, l, n) { for (var i = 0; i <= n; i++) { var t = i / n; ek(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, l); } }
  function kutu(c, w, h, d, l, n) {
    var x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2, z0 = c[2] - d / 2, z1 = c[2] + d / 2;
    var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { dogru(K[e[0]], K[e[1]], l, n); });
  }
  function halka(c, r, l, n, egik) { for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; ek(c[0] + Math.cos(a) * r, c[1] + (egik ? Math.sin(a) * r : 0), c[2] + (egik ? 0 : Math.sin(a) * r), l); } }
  function altigen(c, r, h, l) {
    var ust = [], alt = [];
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; ust.push([c[0] + Math.cos(a) * r, c[1] + h / 2, c[2] + Math.sin(a) * r]); alt.push([c[0] + Math.cos(a) * r, c[1] - h / 2, c[2] + Math.sin(a) * r]); }
    for (var j = 0; j < 6; j++) { dogru(ust[j], ust[(j + 1) % 6], l, 10); dogru(alt[j], alt[(j + 1) % 6], l, 10); dogru(alt[j], ust[j], l, 5); }
  }
  // Kopya · MacBook Pro M4 Max: gövde, kapak, klavye (beynin altında; beyin sapı −1.0'a iner)
  var MAX = [0, -1.16, 0];
  kutu(MAX, 3.2, 0.08, 2.2, 25, 56);
  kutu([0, -0.14, -1.12], 3.2, 2.0, 0.03, 25, 52);                       // kapak (dik)
  var KLAVYE = [0, -1.1, 0.55]; kutu(KLAVYE, 1.9, 0.02, 0.72, 25, 14);
  for (var r = 0; r < 6; r++) for (var c = 0; c < 15; c++) ek(KLAVYE[0] - 0.84 + c * 0.12, KLAVYE[1] + 0.02, KLAVYE[2] - 0.3 + r * 0.115, 25);
  var PARMAK = [KLAVYE[0] + 0.84, KLAVYE[1] + 0.03, KLAVYE[2] - 0.3];       // sağ üst tuş: parmak izi okuyucusu
  halka(PARMAK, 0.07, 19, 40, false); halka(PARMAK, 0.045, 19, 24, false);
  // Depo · GitHub: tepede altıgen
  var DEPO = [0, 3.4, 0]; altigen(DEPO, 0.5, 0.28, 29); altigen(DEPO, 0.36, 0.2, 29);
  var LOCK_ARA = [-2.4, 1.5, 0.9];                                         // Lockrule yolu: parmak izi → sol kenar → Depo → çekirdek
  dogru(PARMAK, LOCK_ARA, 29, 40); dogru(LOCK_ARA, DEPO, 29, 44); dogru(DEPO, [0, 0.78, 0], 29, 34);
  // İş ortakları: sağda, uzakta; sunucu + telefon
  var ORTAK = [[4.0, -0.62, -1.6], [4.6, -0.5, 0], [4.0, -0.62, 1.6]], TELEFON = [];
  ORTAK.forEach(function (p) {
    kutu(p, 0.55, 0.9, 0.45, 26, 18);
    var t = [p[0] + 0.55, p[1] - 0.25, p[2] + 0.25]; TELEFON.push(t); kutu(t, 0.17, 0.34, 0.03, 27, 6);
    dogru(t, p, 27, 8); dogru(p, [0.09, 0.05, 0], 28, 60);
  });
  // The Reader: Max'in önünde altın halka; Air solda
  var OKUR = [0, -0.72, 2.1]; halka(OKUR, 0.22, 30, 60, true); halka(OKUR, 0.19, 30, 40, true);
  dogru(OKUR, PARMAK, 29, 30);
  var AIR = [-2.6, -1.2, 1.6]; kutu(AIR, 1.7, 0.05, 1.2, 25, 14); kutu([-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, 25, 14);
  dogru(OKUR, [AIR[0], AIR[1] + 0.3, AIR[2]], 29, 30);

  /* ---------- metinler ---------- */
  var T = TR ? {
    yukleniyor: "yükleniyor", okunamadi: "veri okunamadı", canli: "akış canlı", durdu: "akış durdu",
    hareket: "hareket · son 7 gün", probot: "probot", cizici: "çizici "
  } : {
    yukleniyor: "loading", okunamadi: "data unavailable", canli: "stream live", durdu: "stream stopped",
    hareket: "moves · last 7 days", probot: "probots", cizici: "renderer "
  };
  function K(renk, ad, tanim, iz, bugun, nihai) { return { renk: renk, ad: ad, tanim: tanim, iz: iz, bugun: bugun, nihai: nihai }; }
  var KART = {
    cekirdek: K("#ffc53d", "Reader Core · Çekirdek", "Recla'nın kural kitabı ve bilgi hafızası; beynin tam ortasında. İçinde: Reader Core Essence (5 madde), işleyiş kuralları (9), Kaynak İzi Modülleri (491), Mühür kaydı. Yalnız The Reader yazar, yalnız \"Lockrule\" diyerek.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:88 — \"Everything that is relevant to that project, and it's always true, always valid, those are the instructions you give to that agent in the cloud.md or the agents.md file.\"", "Taslak, kurulu değil. 5 maddeye Lockrule denmedi; modül 0 tamam, 1 okundu.", "Aslı özel Depo'da, çalışanı Max'teki Kopya'da; her satır mühürlü."),
    essence: K("#ffc53d", "Reader Core Essence · 5 madde", "Çekirdeğin özü, en içteki beş kristal: yazma yalnız sende · kimse konuşamaz · kural yalnız Lockrule · adlar · Reader'ın kimliği.", "The Reader 15 Eki — \"kök güven ve kimlik kutsal olsun\"", "Beş madde taslakta; Lockrule denmedi.", "Beşi de mühürlü; değişmesi yalnız yeni Lockrule."),
    isleyis: K("#ffd180", "İşleyiş kuralları · 9", "Çekirdek nasıl büyür, nasıl okunur: kaynak nedir, modül nedir, çakışmada ne olur, kim okur, iş ortağı ne görür.", "AI Graph Engineering 00-ALTYAZI-yerel.vtt:2503 — \"You have to set all of the rules as a starting point.\"", "Taslakta 9 satır.", "Dokuzu mühürlü."),
    modul: K("#5c9eff", "Kaynak İzi Modülleri · 491", "Kaynak başına bir modül: kural, kaynak izi, metin ve kareler, doğrulama, yoklama listesi. Parlayan nokta: AI Graph Engineering, okunan tek kaynak.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:157 — \"This can live inside of the skill.md file\"", "Tamam 0 · okunan 1 · kalan 490.", "491 modül mühürlü; kapsama giren kampüsler eklenir."),
    kiks: K("#9cc4ff", "Kaynak İzi Karar Sistemi", "Çekirdeği okuyan program ve içindeki yerel model; dönen okuyucu halka. Soru → ilgili satır → hüküm + kaynak izi. Kural yoksa hüküm yok, The Reader'a sorar.", "Loops For Agentic Systems 00-ALTYAZI-yerel.vtt:1183 — \"verifiers. The verifiers is when you literally check your results\"", "Yok.", "Max'te 7/24; metin dışarı çıkmaz."),
    kanca: K("#ff6b61", "Kanca", "Kırmızı tel kabuk: Reader'ın (Claude ve probotların) çekirdeğe yazma girişimini daha çalışmadan reddeder. Reader sorar, yazamaz.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:223 — \"this hook lives inside of your code and it can be a simple commands that will deny your agent.\"", "Yok.", "Ana dala yalnız The Reader; kanca her girişimi düşürür."),
    muhur: K("#ffc53d", "Mühür kaydı", "Altın sarmal: her satırın kim, ne zaman, ne kaydı; her satır öncekinin özetini taşır. Silme yok; değişiklik yeni satır.", "AI Graph Engineering kareler-ocr.jsonl:7567 — \"Log everything - every action auditable\"", "Yok.", "Her Lockrule ve her modül zincirde."),
    depo: K("#ffc53d", "Depo · GitHub, özel · ana dal", "Çekirdeğin aslı ve bütün değişikliklerin kaydı. Değişiklik ayrı dalda, dış denetçi bakar, ana dala yalnız The Reader birleştirir: bu Lockrule'dur.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:292 — \"Have one source of truth. And that's usually your repo repository that lives on GitHub.\"", "Reader Core deposu yok.", "Özel depo; Max düzenli aralıkla çeker."),
    kopya: K("#34c759", "Kopya · MacBook Pro M4 Max", "Depo'nun aynısı, Max'in diskinde; çalışan yer. Beyin ve çekirdek burada çalışır; yerel model burada okur, dışarı çıkmaz.", "AI Graph Engineering 00-ALTYAZI-yerel.vtt:3937 — \"keep that contained within a network, local physical location.\"", "Ölçüldü: M4 Max, 128 GB; yerel model yok.", "Max 7/24; kapalıyken iş ortağı son hüküm paketiyle çalışır."),
    klavye: K("#ffc53d", "The Run Keyboard", "The Reader'ın girişi: Max'in klavyesi, sağ üst tuşta parmak izi; GitHub hesabı. Lockrule yolu buradan Depo'ya çıkar, Kopya'ya iner.", "AI Graph Engineering 00-ALTYAZI-yerel.vtt:2752 — \"That kill switch must be easily accessible for you, for the admin, not for anyone.\"", "Bugünkü pratik: main'e yalnız \"birleştir #N\".", "Yalnız The Reader; istenirse Air de kayıtlı ikinci mühür."),
    okur: K("#f2f4f8", "The Reader · Yusuf İslam Aydın", "Tek yazar. Reader Core'a yalnız o yazar; Reader'ı o kurar; iş ortaklarıyla anlaşmayı o yapar.", "AI Graph Engineering 00-ALTYAZI-yerel.vtt:3430 — \"me, human, I'm ultimately deciding the path\"", "Her şeyi sohbetten yürütüyor; Lockrule henüz yok.", "Yalnız Lockrule yazar ve ödemeyi alır; kalan her iş Reader'ın."),
    air: K("#ffc53d", "MacBook Air · Remote Control", "Uzak kol: Max'teki oturumlara uzaktan yazar. İstenirse mühür burada da olur.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:295 — \"You can even work on your phone using cloud code\"", "Kullanılıyor.", "Uzaktan yazma kuyruğu; mühür yeri The Reader'ın kararı."),
    ortak: K("#34c759", "İş ortağı · sunucu + telefon", "Kendi bulut sunucusunda Recla'nın kod kopyası, kendi anahtarları; telefonda Run Keyboard. Probot \"nasıl davranayım\" diye Max'e sorar, yalnız hüküm alır; çekirdeği göremez.", "AI Agent Skills 00-ALTYAZI-yerel.vtt:154 — \"you can allow or not allow your agent to use these skills.\"", "Reader Core'a bağlı iş ortağı yok.", "Onlarca iş ortağı, aylık abonelik; kimse Recla'nın API'sini kullanmaz.")
  };
  var AKIS = [
    ["Lockrule yolu", "The Run Keyboard → Depo, ana dal → Kopya → çekirdek. Altın.", "#ffc53d"],
    ["Hüküm yolu", "Telefon → iş ortağının sunucusu → Kaynak İzi Karar Sistemi → modül → hüküm geri. Yeşil.", "#34c759"],
    ["Soru yolu", "Probot → Kaynak İzi Karar Sistemi → modül → hüküm. Reader sorar, yazamaz. Mavi.", "#5c9eff"],
    ["Kanca", "Probot ana dala yazmaya kalkar; çalışmadan reddedilir, geri döner. Kırmızı.", "#ff453a"]
  ];

  /* ---------- yükle ---------- */
  function durum(hal, metin) { var d = $("#ck-durum"); d.setAttribute("data-hal", hal); $("#ck-durum-y").textContent = metin; }
  durum("yukleniyor", T.yukleniyor);
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; })
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { durum("okunamadi", T.okunamadi); $("#ck-yok").hidden = false; return; }
    var S = B.sahneKur(veri);
    // dış dünya noktalarını çekirdek noktalarının arkasına ekle (aynı tampon, aynı shader)
    var C2 = new Float32Array(S.C.length + EK.length), L2 = new Float32Array(S.CL.length + EKL.length);
    C2.set(S.C); C2.set(EK, S.C.length); L2.set(S.CL); L2.set(EKL, S.CL.length); S.C = C2; S.CL = L2;
    window.__sahneCekirdek = { S: S, veri: veri, olcum: { kare: 0 } };
    var sy = veri.hareket.son_yazim, canli = sy && (Date.now() - Date.parse(sy)) / 60000 <= 20;
    durum(canli ? "canli" : "durdu", (canli ? T.canli : T.durdu) + (sy ? " · " + B.once(sy) : ""));
    var g7 = (veri.hareket.sinif && veri.hareket.sinif.g7) || {}, toplam = 0; for (var h in g7) toplam += g7[h];
    $("#ck-hareket").textContent = B.sayi(toplam) + " " + T.hareket + " · " + S.dugumler.length + " " + T.probot;
    var zorla = Q.get("gl");
    var gpu = zorla === "webgl2" ? Promise.resolve(null) : Promise.race([B.gpuCizici(tuval, S), new Promise(function (r) { setTimeout(function () { r("sure"); }, 1500); })]);
    return gpu.then(function (c) {
      if (c === "sure") { c = null; var yeni = tuval.cloneNode(false); tuval.parentNode.replaceChild(yeni, tuval); tuval = yeni; }
      if (!c && zorla !== "webgpu") { try { c = B.gl2Cizici(tuval, S); } catch (e) { console.error("sahne-cekirdek webgl2", e); c = null; } }
      if (!c) { $("#ck-yok").hidden = false; return; }
      $("#ck-cizici").textContent = T.cizici + c.ad + " · " + B.sayi(c.nokta);
      motor(c, S, veri);
    });
  });

  /* ---------- motor ---------- */
  function motor(C, S, veri) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    function boyut() { var r = tuval.getBoundingClientRect(); W = r.width; H = r.height; tuval.width = Math.max(1, Math.round(W * dpr)); tuval.height = Math.max(1, Math.round(H * dpr)); uyan(); }
    // lob renkleri
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var i = B.sinifNo(l.h), c = B.RENK[l.h]; lob[i * 4] = c[0]; lob[i * 4 + 1] = c[1]; lob[i * 4 + 2] = c[2]; lob[i * 4 + 3] = 0.18; });
    Object.keys(LOB_EK).forEach(function (k) { var c = LOB_EK[k], o = k * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var isik = new Float32Array(4096 * 8), M = null;
    // kamera ve görünümler
    var CEK = S.CEKIRDEK.p;
    var GORUNUM = {
      ic: { hedef: CEK, uzak: 0.42, pitch: 0.25 },
      dis: { hedef: [0, 0.0, 0], uzak: 4.6, pitch: 0.22 },
      evren: { hedef: [0.9, 0.7, 0], uzak: 11.5, pitch: 0.3 },
      akis: { hedef: [0.3, 0.3, 0], uzak: 7.5, pitch: 0.24 }
    };
    var gorunum = Q.get("g") && GORUNUM[Q.get("g")] ? Q.get("g") : "dis";
    var yaw = 0.9, pitch = 0.22, uzak = 4.6, hedef = [0, 0, 0], hYaw = yaw, hPitch = pitch, hUzak = uzak, hHedef = [0, 0, 0];
    var giris = HAREKET_AZ ? 1 : 0, girisBas = performance.now();
    function gorunumSec(ad) {
      gorunum = ad; var g = GORUNUM[ad]; hPitch = g.pitch; hUzak = g.uzak; hHedef = g.hedef.slice();
      ["ic", "dis", "evren", "akis"].forEach(function (k) { $("#ck-s-" + k).setAttribute("aria-pressed", k === ad ? "true" : "false"); });
      if (ad === "akis") { akisAdim = 0; akisZaman = 0; akisKart(); } else kartKapat();
      uyan();
    }
    ["ic", "dis", "evren", "akis"].forEach(function (k) { $("#ck-s-" + k).addEventListener("click", function () { gorunumSec(k); }); });
    gorunumSec(gorunum);

    // kart
    var kartSecili = null;
    function kartAc(b) {
      kartSecili = b; var k = $("#ck-kart"); k.hidden = false;
      $("#ck-kart-ad").textContent = b.ad; $("#ck-kart-ad").style.setProperty("--renk", b.renk);
      $("#ck-kart-tanim").textContent = b.tanim; $("#ck-kart-iz").textContent = b.iz ? "Kaynak İzi: " + b.iz : "";
      $("#ck-kart-bugun").textContent = b.bugun ? "Bugün: " + b.bugun : ""; $("#ck-kart-nihai").textContent = b.nihai ? "Nihai form: " + b.nihai : "";
      uyan();
    }
    function kartKapat() { $("#ck-kart").hidden = true; kartSecili = null; uyan(); }
    $("#ck-kart-kapat").addEventListener("click", kartKapat);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });
    var akisAdim = 0, akisZaman = 0;
    function akisKart() { var a = AKIS[akisAdim]; kartAc({ renk: a[2], ad: (akisAdim + 1) + " · " + a[0], tanim: a[1], iz: "", bugun: "Bu yol kurulu değil; prototip.", nihai: "" }); }

    // seçilebilir hedefler (ekranda en yakın)
    var hedefler = [
      { p: CEK, r: 26, b: KART.cekirdek }, { p: DEPO, r: 30, b: KART.depo }, { p: PARMAK, r: 22, b: KART.klavye }, { p: [0, -1.1, -0.2], r: 30, b: KART.kopya },
      { p: OKUR, r: 26, b: KART.okur }, { p: AIR, r: 26, b: KART.air }
    ];
    ORTAK.forEach(function (p) { hedefler.push({ p: p, r: 26, b: KART.ortak }); });
    // çekirdek içi hedefler (yalnız yakınken anlamlı; ekran uzaklığıyla seçilir)
    hedefler.push({ p: [CEK[0] + 0.027, CEK[1], CEK[2]], r: 18, b: KART.essence }, { p: [CEK[0], CEK[1], CEK[2] + 0.041], r: 16, b: KART.isleyis },
      { p: [CEK[0], CEK[1] + 0.063, CEK[2]], r: 16, b: KART.modul }, { p: [CEK[0] - 0.069, CEK[1], CEK[2]], r: 16, b: KART.kiks },
      { p: [CEK[0], CEK[1] - 0.082, CEK[2]], r: 16, b: KART.kanca }, { p: [CEK[0] + 0.074, CEK[1] + 0.05, CEK[2]], r: 14, b: KART.muhur });
    function ekranda(p) { var c = B.yansit(M, p); if (c[3] <= 0) return null; var r = tuval.getBoundingClientRect(); return [r.left + (c[0] / c[3] * 0.5 + 0.5) * W, r.top + (1 - (c[1] / c[3] * 0.5 + 0.5)) * H, c[3]]; }
    function sec(x, y) {
      if (!M) return;
      var en = null, enD = 1e9;
      hedefler.forEach(function (h) { var e = ekranda(h.p); if (!e) return; var d = Math.hypot(e[0] - x, e[1] - y); if (d < h.r && d < enD) { enD = d; en = h.b; } });
      S.dugumler.forEach(function (d) { var e = ekranda(d.p); if (!e) return; var dd = Math.hypot(e[0] - x, e[1] - y); if (dd < 24 && dd < enD) { enD = dd; en = { renk: "#34c759", ad: (d.lider ? "Şef · " : "Probot · ") + d.ad, tanim: TR ? "Reader'ın (Recla) probotu; beynin içinde, çekirdeğin çevresinde. Kurala göre çalışır; hükmü Kaynak İzi Karar Sistemi'nden alır." : "Reader's probot.", iz: "Loops For Agentic Systems 00-ALTYAZI-yerel.vtt:1168 — \"the main agent can delegate work to other\"", bugun: d.kosu != null ? B.sayi(d.kosu) + " koşu kayıtlı." : "", nihai: "" }; } });
      if (en) kartAc(en); else kartKapat();
    }

    // etkileşim
    var imler = {}, basX = 0, basY = 0, suruklendi = false;
    tuval.addEventListener("pointerdown", function (e) { tuval.setPointerCapture(e.pointerId); imler[e.pointerId] = [e.clientX, e.clientY]; basX = e.clientX; basY = e.clientY; suruklendi = false; });
    tuval.addEventListener("pointermove", function (e) {
      var p = imler[e.pointerId]; if (!p) return; var ids = Object.keys(imler);
      if (ids.length === 2) { var o = imler[ids[0] == e.pointerId ? ids[1] : ids[0]]; var d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]); hUzak = Math.min(16, Math.max(0.12, hUzak * d0 / Math.max(1, d1))); }
      else { hYaw -= (e.clientX - p[0]) * 0.006; hPitch = Math.max(-0.9, Math.min(1.1, hPitch + (e.clientY - p[1]) * 0.004)); }
      if (Math.hypot(e.clientX - basX, e.clientY - basY) > 6) suruklendi = true;
      p[0] = e.clientX; p[1] = e.clientY; giris = 1; uyan();
    });
    function birak(e) { if (imler[e.pointerId] && !suruklendi && Object.keys(imler).length === 1) sec(e.clientX, e.clientY); delete imler[e.pointerId]; }
    tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", function (e) { delete imler[e.pointerId]; });
    tuval.addEventListener("wheel", function (e) { e.preventDefault(); hUzak = Math.min(16, Math.max(0.12, hUzak * (1 + e.deltaY * 0.001))); uyan(); }, { passive: false });

    // akış parçacıkları: yollar
    var modulBas = 520 + 300 + 90; // sahne.js çekirdek nokta sırası: çekirdek 520 · Essence 300 · halka 90 · modül 491
    function modulNokta() { var i = modulBas + Math.floor(Math.random() * 491); return [S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2]]; }
    function robotNokta() { var d = S.dugumler[Math.floor(Math.random() * S.dugumler.length)]; return d ? d.p : CEK; }
    var GIRIS = [CEK[0] + 0.09, CEK[1], CEK[2]];
    var parcaciklar = [];
    function yolUz(pts) { var L = [0]; for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return L; }
    function yolda(pts, L, t, out) { var h = t * L[L.length - 1]; for (var i = 1; i < pts.length; i++) if (L[i] >= h) { var k = (h - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); out[0] = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k; out[1] = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k; out[2] = pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * k; return out; } var s = pts[pts.length - 1]; out[0] = s[0]; out[1] = s[1]; out[2] = s[2]; return out; }
    function parcacik(pts, renk, boy, sure) { parcaciklar.push({ pts: pts, L: yolUz(pts), t: 0, sure: sure, renk: renk, boy: boy }); }
    var sayac = { lock: 0, hukum: 0, soru: 0, kanca: 0 };
    function akisUret(dt) {
      sayac.lock += dt; sayac.hukum += dt; sayac.soru += dt; sayac.kanca += dt;
      if (sayac.lock > 5) { sayac.lock = 0; parcacik([PARMAK, LOCK_ARA, DEPO, [0, 0.78, 0], CEK], [1, 0.77, 0.24], 14, 7); }
      if (sayac.hukum > 2.2) { sayac.hukum = 0; var o = Math.floor(Math.random() * 3), m = modulNokta(); parcacik([TELEFON[o], ORTAK[o], GIRIS, m, GIRIS, ORTAK[o], TELEFON[o]], [0.3, 0.9, 0.45], 11, 7); }
      if (sayac.soru > 3) { sayac.soru = 0; var rb = robotNokta(), m2 = modulNokta(); parcacik([rb, GIRIS, m2, GIRIS, rb], [0.5, 0.72, 1], 10, 4.5); }
      if (sayac.kanca > 4) { sayac.kanca = 0; var rb2 = robotNokta(), dx = rb2[0] - CEK[0], dy = rb2[1] - CEK[1], dz = rb2[2] - CEK[2], l = Math.hypot(dx, dy, dz) || 1, vur = [CEK[0] + dx / l * 0.082, CEK[1] + dy / l * 0.082, CEK[2] + dz / l * 0.082]; parcacik([rb2, vur, rb2], [1, 0.35, 0.3], 12, 3); }
    }

    // döngü
    var calisiyor = false, gorunur = true, sonT = performance.now(), olcum = window.__sahneCekirdek.olcum, p3 = [0, 0, 0];
    function uyan() { if (!calisiyor && gorunur) { calisiyor = true; sonT = performance.now(); requestAnimationFrame(kare); } }
    function kare(simdi) {
      var dt = Math.min(0.05, (simdi - sonT) / 1000); sonT = simdi; olcum.kare++;
      var is = false;
      if (giris < 1) { giris = Math.min(1, (simdi - girisBas) / 1000 / 1.6); is = true; }
      yaw += (hYaw - yaw) * Math.min(1, dt * 8); pitch += (hPitch - pitch) * Math.min(1, dt * 8); uzak += (hUzak - uzak) * Math.min(1, dt * 6);
      for (var i = 0; i < 3; i++) hedef[i] += (hHedef[i] - hedef[i]) * Math.min(1, dt * 6);
      if (Math.abs(hYaw - yaw) + Math.abs(hPitch - pitch) + Math.abs(hUzak - uzak) + Math.abs(hHedef[0] - hedef[0]) + Math.abs(hHedef[1] - hedef[1]) + Math.abs(hHedef[2] - hedef[2]) > 1e-3) is = true;
      // ışıklar
      var nI = 0;
      function koy(x, y, z, sz, r, g, b, a) { if (nI >= 4096) return; var o = nI * 8; isik[o] = x; isik[o + 1] = y; isik[o + 2] = z; isik[o + 3] = sz; isik[o + 4] = r; isik[o + 5] = g; isik[o + 6] = b; isik[o + 7] = a; nI++; }
      // çekirdek ışıltısı + okuyucu kafası (yalnız döngü koşarken döner)
      var secC = kartSecili === KART.cekirdek;
      koy(CEK[0], CEK[1], CEK[2], 26 + (secC ? 14 : 0), 1, 0.9, 0.62, 0.5 + (secC ? 0.3 : 0));
      var ka = simdi * 0.0009; koy(CEK[0] + Math.cos(ka) * 0.069, CEK[1] + Math.sin(ka) * 0.069 * Math.sin(0.35), CEK[2] + Math.sin(ka) * 0.069 * Math.cos(0.35), 9, 0.62, 0.82, 1, 0.9);
      // MONEY IN çekirdeği (beyin sahnesindekiyle aynı): gelir defterinde satır varsa yanar, yoksa sönük altın halka çekirdeği sarar
      var yandi = veri.odul && veri.odul.satir > 0;
      if (yandi) koy(0, 0.05, 0, 90, 1, 0.77, 0.24, 0.9);
      else for (var mb = 0; mb < 24; mb++) { var mbb = mb / 24 * Math.PI * 2; koy(Math.cos(mbb) * 0.09, 0.05 + Math.sin(mbb) * 0.09, 0, 4, 1, 0.77, 0.24, 0.22); }
      // düğüm haleleri
      S.dugumler.forEach(function (d) { var c = d.lider ? [0.9, 0.95, 1] : B.YESIL; koy(d.p[0], d.p[1], d.p[2], d.lider ? 26 : 16, c[0], c[1], c[2], 0.35); });
      // Depo, parmak izi, The Reader ışıltıları
      koy(DEPO[0], DEPO[1], DEPO[2], 60, 1, 0.77, 0.24, 0.35); koy(PARMAK[0], PARMAK[1], PARMAK[2], 22, 1, 0.77, 0.24, 0.6); koy(OKUR[0], OKUR[1], OKUR[2], 40, 0.95, 0.97, 1, 0.3);
      // akış
      if (gorunum === "akis" || gorunum === "evren") { if (!HAREKET_AZ) { akisUret(dt); is = true; } }
      for (var q = parcaciklar.length - 1; q >= 0; q--) {
        var pc = parcaciklar[q]; pc.t += dt / pc.sure; if (pc.t >= 1) { parcaciklar.splice(q, 1); continue; }
        is = true; for (var s = 0; s < 6; s++) { var tt = pc.t - s * 0.012; if (tt < 0) break; yolda(pc.pts, pc.L, tt, p3); koy(p3[0], p3[1], p3[2], pc.boy * (1 - s / 7), pc.renk[0], pc.renk[1], pc.renk[2], s ? 0.5 * (1 - s / 6) : 1); }
      }
      if (gorunum === "akis") { akisZaman += dt; if (akisZaman > 6) { akisZaman = 0; akisAdim = (akisAdim + 1) % AKIS.length; akisKart(); } is = true; }
      // kamera
      var asp = W / Math.max(1, H), fov = asp < 0.8 ? 0.95 : 0.7;
      var goz = [hedef[0] + Math.sin(yaw) * Math.cos(pitch) * uzak, hedef[1] + Math.sin(pitch) * uzak, hedef[2] + Math.cos(yaw) * Math.cos(pitch) * uzak];
      M = B.carp(B.perspektif(fov, asp, 0.02, 80), B.bak(goz, hedef, [0, 1, 0]));
      var hatA = 0.12;
      C.ciz(new Float32Array(M), new Float32Array([Math.min(W, H) * dpr / 400 * (asp < 0.8 ? 1.9 : 1.1), giris, uzak, kartSecili ? 1 : 0]), lob, isik, nI, hatA);
      olcum.fps = Math.round(1 / Math.max(1e-3, dt));
      if (is && gorunur) requestAnimationFrame(kare); else calisiyor = false;
    }
    document.addEventListener("visibilitychange", function () { gorunur = !document.hidden; if (gorunur) uyan(); });
    window.addEventListener("resize", boyut); boyut();
  }
})();
