(function () {
  "use strict";
  // /sahne/cekirdek/adimlar · Reader Core mimarisi içten dışa 12 adım, BİRİKİMLİ (kullanıcı 19 Eki: "her adımı kendi başına değil,
  // bir önceki ile birlikte" · "mevcut çizimimiz gibi aynı teknolojide çiz, sadece görüntülenmesi, kamera falan yok, birim birim sırayla").
  // Aynı sahne: sahne-beyin/sahne.js biçim formülü ve çizicisi (WebGL2), /sahne/cekirdek geometrisi birebir; her adım TEK KARE çizilir ve
  // resme alınır. Çizime dokunulmaz; kartlar (kartlar.js, Pokémon kartı) sağdaki birimlere dokununca açılır. Lockrule 0.
  var B = window.ReclaBeyin, KK = window.ReclaCekirdekKart;
  var $ = function (s) { return document.querySelector(s); };
  if (!B || !KK) { durum("hata", "sahne.js ya da kartlar.js yüklenmedi"); return; }
  var KART = KK.KART, SANAT = KK.SANAT;
  function durum(hal, metin) { var d = $("#ad-durum"); if (!d) return; d.setAttribute("data-hal", hal); $("#ad-durum-y").textContent = metin; }

  /* ---------- renkler ve lob renkleri (cekirdek.js ile aynı) ---------- */
  var C_MAX = [0.46, 0.56, 0.80], C_ALTIN = [1, 0.77, 0.24], C_KAPI = [1, 0.82, 0.5], C_YESIL = [0.204, 0.78, 0.349], C_ACIKY = [0.62, 0.9, 0.69], C_ACIKM = [0.62, 0.82, 1], C_KIRMIZI = [1, 0.27, 0.23], C_BEYAZ = [0.9, 0.95, 1];
  var LOB_EK = { 19: [1, 0.77, 0.24, 1.0], 20: [1, 0.60, 0.0, 1.0], 21: [0.36, 0.62, 1.0, 0.32], 22: [1, 0.27, 0.23, 0.42], 23: [0.62, 0.82, 1.0, 1.0], 24: [1, 0.82, 0.5, 0.85],
    25: [0.46, 0.56, 0.80, 0.9], 26: [0.204, 0.78, 0.349, 1.0], 27: [0.62, 0.90, 0.69, 0.9], 28: [0.36, 0.62, 1.0, 0.6], 29: [1, 0.77, 0.24, 0.8], 30: [0.90, 0.95, 1.0, 1.0], 31: [1, 0.27, 0.23, 0.35] };

  /* ---------- birim geometrisi: her birimin noktaları (EK/EKL), çizgileri (H2) ve ışıkları ayrı tutulur ---------- */
  var U = {};
  function birim(u) { return U[u] || (U[u] = { EK: [], EKL: [], H2: [], isik: [] }); }
  function ek(u, x, y, z, l) { var b = birim(u); b.EK.push(x, y, z); b.EKL.push(l); }
  function cz(u, a, b, c, al) { birim(u).H2.push(a[0], a[1], a[2], 1, c[0], c[1], c[2], al, b[0], b[1], b[2], 1, c[0], c[1], c[2], al); }
  function isik(u, p, sz, r, g, b, a) { birim(u).isik.push([p[0], p[1], p[2], sz, r, g, b, a]); }
  function kutuC(u, c, w, h, d, col, al) {
    var x0 = c[0] - w / 2, x1 = c[0] + w / 2, y0 = c[1] - h / 2, y1 = c[1] + h / 2, z0 = c[2] - d / 2, z1 = c[2] + d / 2;
    var K = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { cz(u, K[e[0]], K[e[1]], col, al); });
  }
  function halkaC(u, c, r, n, duzlem, col, al) {
    var P = []; for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; P.push(duzlem === "xy" ? [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, c[2]] : duzlem === "xz" ? [c[0] + Math.cos(t) * r, c[1], c[2] + Math.sin(t) * r] : [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(0.35), c[2] + Math.sin(t) * r * Math.cos(0.35)]); }
    for (var j = 0; j < n; j++) cz(u, P[j], P[(j + 1) % n], col, al);
  }
  function kesikC(u, pts, col, al, dash, gap) {
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = 0;
      while (t < L) { var t2 = Math.min(L, t + dash); cz(u, [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L, a[2] + (b[2] - a[2]) * t / L], [a[0] + (b[0] - a[0]) * t2 / L, a[1] + (b[1] - a[1]) * t2 / L, a[2] + (b[2] - a[2]) * t2 / L], col, al); t += dash + gap; }
    }
  }
  function altigenC(u, c, r, h, col, al) { var Us = [], A = []; for (var i = 0; i < 6; i++) { var t = i / 6 * Math.PI * 2; Us.push([c[0] + Math.cos(t) * r, c[1] + h / 2, c[2] + Math.sin(t) * r]); A.push([c[0] + Math.cos(t) * r, c[1] - h / 2, c[2] + Math.sin(t) * r]); } for (var j = 0; j < 6; j++) { cz(u, Us[j], Us[(j + 1) % 6], col, al); cz(u, A[j], A[(j + 1) % 6], col, al); cz(u, A[j], Us[j], col, al * 0.67); } }

  // yerler (cekirdek.js ile birebir)
  var CK = [0, 0.05, 0], MAX = [0, -1.16, 0], KLAVYE = [0, -1.1, 0.55], PARMAK = [KLAVYE[0] + 0.84, KLAVYE[1] + 0.03, KLAVYE[2] - 0.3], DEPO = [0, 3.4, 0], LOCK_ARA = [-2.4, 1.5, 0.9];
  var ORTAK = [[4.0, -0.62, -1.6], [4.6, -0.5, 0], [4.0, -0.62, 1.6]], TELEFON = [], OKUR = [0, -0.72, 2.1], AIR = [-2.6, -1.2, 1.6];
  // yeni yerler (16 Eki evren eskizindeki varlıklar; adlar kullanıcının)
  var MASTERS = [-3.9, 0.2, 0], FABRIKA = [2.4, -0.3, -3.2], PANEL = [2.3, 0.9, 1.9], SUPABASE = [2.3, -0.05, 1.9], KOD_DEPO = [1.3, 3.4, 0], BILINC_DEPO = [-1.3, 3.4, 0], BILINC = [-2.0, -0.9, -0.75], MONEYIN = [5.9, 0.9, 0];

  function geometriKur() {
    // 2 · Reader Core klasörü: işleyiş halkası (çizgi)
    halkaC(2, CK, 0.041, 90, "xz", C_KAPI, 0.8);
    isik(2, CK, 26, 1, 0.9, 0.62, 0.5);
    // 3 · Kaynak İzi Karar Sistemi: okuyucu halkası + okuyucu kafası
    halkaC(3, CK, 0.069, 120, "egik", C_ACIKM, 0.75);
    isik(3, [CK[0] + 0.069, CK[1], CK[2]], 9, 0.62, 0.82, 1, 0.9);
    // 4 · Kapı · Kanca · Mühür Kaydı: Mühür sarmalı (altın) + Kanca telleri (kırmızı yirmiyüzlü)
    (function () {
      var onceki = null; for (var i = 0; i <= 300; i++) { var t = i / 300, an = t * Math.PI * 2 * 2.6, q = [CK[0] + Math.cos(an) * 0.074, CK[1] - 0.05 + t * 0.1, CK[2] + Math.sin(an) * 0.074]; if (onceki) cz(4, onceki, q, C_ALTIN, 0.55); onceki = q; }
      var ph = (1 + Math.sqrt(5)) / 2, V = [[-1, ph, 0], [1, ph, 0], [-1, -ph, 0], [1, -ph, 0], [0, -1, ph], [0, 1, ph], [0, -1, -ph], [0, 1, -ph], [ph, 0, -1], [ph, 0, 1], [-ph, 0, -1], [-ph, 0, 1]];
      var E = [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]];
      E.forEach(function (ed) { var A = V[ed[0]], Bq = V[ed[1]], la = Math.hypot(A[0], A[1], A[2]), lb = Math.hypot(Bq[0], Bq[1], Bq[2]); cz(4, [CK[0] + A[0] / la * 0.082, CK[1] + A[1] / la * 0.082, CK[2] + A[2] / la * 0.082], [CK[0] + Bq[0] / lb * 0.082, CK[1] + Bq[1] / lb * 0.082, CK[2] + Bq[2] / lb * 0.082], C_KIRMIZI, 0.5); });
    })();
    // 5 · Depo (GitHub altıgen) + Kopya (Max: gövde, kapak, ekran çerçevesi, klavye, tuşlar)
    kutuC(5, MAX, 3.2, 0.08, 2.2, C_MAX, 0.85);
    kutuC(5, [0, -0.14, -1.12], 3.2, 2.0, 0.03, C_MAX, 0.85);
    cz(5, [-1.5, 0.78, -1.1], [1.5, 0.78, -1.1], C_MAX, 0.35); cz(5, [-1.5, -1.06, -1.1], [1.5, -1.06, -1.1], C_MAX, 0.35);
    kutuC(5, KLAVYE, 1.9, 0.02, 0.72, C_MAX, 0.7);
    for (var r = 0; r < 6; r++) for (var c = 0; c < 15; c++) ek(5, KLAVYE[0] - 0.84 + c * 0.12, KLAVYE[1] + 0.02, KLAVYE[2] - 0.3 + r * 0.115, 25);
    altigenC(5, DEPO, 0.5, 0.28, C_ALTIN, 0.9);
    isik(5, DEPO, 60, 1, 0.77, 0.24, 0.35);
    kesikC(5, [DEPO, [0, 0.78, 0]], C_ALTIN, 0.45, 0.05, 0.05);   // Depo → Kopya çeker
    // 6 · The Reader (halka) + The Run Keyboard (parmak izi) + Air + Lockrule yolu
    halkaC(6, PARMAK, 0.07, 40, "xz", C_ALTIN, 0.95); halkaC(6, PARMAK, 0.045, 28, "xz", C_ALTIN, 0.7);
    kesikC(6, [PARMAK, LOCK_ARA, DEPO], C_ALTIN, 0.7, 0.05, 0.035);
    halkaC(6, OKUR, 0.22, 72, "xy", C_BEYAZ, 0.9); halkaC(6, OKUR, 0.19, 60, "xy", C_ALTIN, 0.6);
    kesikC(6, [OKUR, PARMAK], C_ALTIN, 0.5, 0.05, 0.04);
    kutuC(6, AIR, 1.7, 0.05, 1.2, C_MAX, 0.8); kutuC(6, [-2.6, -0.6, 1.0], 1.7, 1.15, 0.03, C_MAX, 0.8);
    kesikC(6, [OKUR, [AIR[0], AIR[1] + 0.3, AIR[2]]], C_ALTIN, 0.4, 0.05, 0.05);
    isik(6, PARMAK, 22, 1, 0.77, 0.24, 0.6); isik(6, OKUR, 40, 0.95, 0.97, 1, 0.3);
    // 7 · Reader (Recla): beyin + probotlar (sahne.js) · Bilinç kutusu ve Bilinç deposu
    kutuC(7, BILINC, 0.6, 0.5, 0.6, C_ACIKM, 0.55); altigenC(7, BILINC_DEPO, 0.42, 0.24, C_ACIKM, 0.7);
    kesikC(7, [BILINC, [BILINC_DEPO[0], BILINC_DEPO[1] - 0.12, BILINC_DEPO[2]]], C_ACIKM, 0.3, 0.06, 0.06);
    // 8 · Masters: 491 numaralı kaynak, sol arkada duvar
    (function () { var n = 0; for (var yy = 0; yy < 23 && n < 491; yy++) for (var zz = 0; zz < 22 && n < 491; zz++, n++) ek(8, MASTERS[0], MASTERS[1] - 1.0 + yy * 0.092, MASTERS[2] - 1.1 + zz * 0.105, 28); })();
    kutuC(8, MASTERS, 0.06, 2.3, 2.5, C_MAX, 0.6);
    kesikC(8, [[MASTERS[0] + 0.03, MASTERS[1], MASTERS[2]], [-1.3, 0.35, 0.2], [0.09, 0.05, 0]], C_ACIKM, 0.4, 0.06, 0.05);   // kaynak → Reader okur → Kapı → modül
    // 9 · Fabrika: 521 kalem, arkada blok
    (function () { var n = 0; for (var yy = 0; yy < 23 && n < 521; yy++) for (var xx = 0; xx < 23 && n < 521; xx++, n++) ek(9, FABRIKA[0] - 1.0 + xx * 0.09, FABRIKA[1] - 1.0 + yy * 0.09, FABRIKA[2], 26); })();
    kutuC(9, FABRIKA, 2.2, 2.2, 0.08, C_YESIL, 0.6);
    kesikC(9, [[FABRIKA[0], FABRIKA[1], FABRIKA[2] + 0.05], [0.6, 0.2, -0.65]], C_YESIL, 0.35, 0.06, 0.05);   // programlar → probotlar
    // 10 · Ekran: recla.app · /app paneli, Supabase, Recla kod deposu
    kutuC(10, PANEL, 1.0, 0.66, 0.04, C_YESIL, 0.85);
    for (var pr = 0; pr < 2; pr++) for (var pc = 0; pc < 4; pc++) ek(10, PANEL[0] - 0.36 + pc * 0.24, PANEL[1] + 0.16 - pr * 0.32, PANEL[2] + 0.03, 27);
    halkaC(10, SUPABASE, 0.18, 40, "xz", C_ACIKY, 0.7); halkaC(10, [SUPABASE[0], SUPABASE[1] - 0.22, SUPABASE[2]], 0.18, 40, "xz", C_ACIKY, 0.7);
    cz(10, [SUPABASE[0] - 0.18, SUPABASE[1], SUPABASE[2]], [SUPABASE[0] - 0.18, SUPABASE[1] - 0.22, SUPABASE[2]], C_ACIKY, 0.6); cz(10, [SUPABASE[0] + 0.18, SUPABASE[1], SUPABASE[2]], [SUPABASE[0] + 0.18, SUPABASE[1] - 0.22, SUPABASE[2]], C_ACIKY, 0.6);
    cz(10, [PANEL[0], PANEL[1] - 0.33, PANEL[2]], [SUPABASE[0], SUPABASE[1], SUPABASE[2]], C_ACIKY, 0.4);
    altigenC(10, KOD_DEPO, 0.42, 0.24, C_MAX, 0.8);
    kesikC(10, [[0.55, 0.3, 0.55], PANEL], C_YESIL, 0.4, 0.06, 0.05);   // PR → "birleştir #N" → canlı
    kesikC(10, [[KOD_DEPO[0], KOD_DEPO[1] - 0.12, KOD_DEPO[2]], [PANEL[0], PANEL[1] + 0.33, PANEL[2]]], C_MAX, 0.35, 0.06, 0.06);
    // 11 · İş ortağı: sunucu + telefon, hüküm yolu, telefon → /app
    ORTAK.forEach(function (p) {
      kutuC(11, p, 0.55, 0.9, 0.45, C_YESIL, 0.9);
      var t = [p[0] + 0.55, p[1] - 0.25, p[2] + 0.25]; TELEFON.push(t); kutuC(11, t, 0.17, 0.34, 0.03, C_ACIKY, 0.9);
      cz(11, t, p, C_ACIKY, 0.5); kesikC(11, [p, [0.09, 0.05, 0]], C_YESIL, 0.45, 0.06, 0.05);
      kesikC(11, [t, PANEL], C_ACIKY, 0.3, 0.06, 0.06);
    });
    // 12 · MONEY IN · Authenticity Protocol · aylık abonelik
    halkaC(12, CK, 0.09, 120, "xy", C_ALTIN, 0.5);
    for (var mb = 0; mb < 24; mb++) { var mbb = mb / 24 * Math.PI * 2; isik(12, [CK[0] + Math.cos(mbb) * 0.09, CK[1] + Math.sin(mbb) * 0.09, CK[2]], 4, 1, 0.77, 0.24, 0.22); }
    halkaC(12, MONEYIN, 0.35, 90, "xy", C_ALTIN, 0.9); halkaC(12, MONEYIN, 0.27, 72, "xy", C_ALTIN, 0.5);
    isik(12, MONEYIN, 70, 1, 0.77, 0.24, 0.35);
    kesikC(12, [ORTAK[1], MONEYIN], C_ALTIN, 0.6, 0.07, 0.05);                 // sonuç → para
    kesikC(12, [MONEYIN, [MONEYIN[0], -1.4, 0], [1.7, -1.16, 0]], C_ALTIN, 0.4, 0.07, 0.06);   // aylık abonelik → Recla'ya
  }

  /* ---------- birimler (sıra: merkezden evrene; adlar mevcut, yeni kavram yok) ---------- */
  var BIRIM = [
    { n: 1, ad: "Reader Core Essence", tur: "çekirdeğin ilk sayfası · 5 dosya", renk: "#ff9a00", durum: "YOK", ozet: "En iç birim tek başına: çekirdeğin ilk sayfası, beş kristal. Başka hiçbir şey yok.",
      kartlar: function () { return [KART.essenceButun].concat(KART.essence); },
      K: ["15 Eki: \"kök güven ve kimlik kutsal olsun\"", "15 Eki 05:08: \"hiç değişmeyen öz ne olacak Reader Core mu? yoksa Reader Core Essence mi?\" (adı sen koydun)", "16 Eki 13:14: \"Reader Core Essence adam gibi planla\"", "18 Eki 13:37: \"niyet, mimari, sınırlar, risk toleransı, kabul ve durma ölçütü diyip geçiştirme\""],
      U: ["Uzmanın karesi 6971: vision · stack · plan (beş başlık UZMAN-BES-BASLIK §7)", "AI Agent Skills :4072: talimat md dosyaları"], E: ["Dosya adları ve numaraları (1-NIYET … 5-KABUL-DURMA)"],
      bugun: "Lockrule 0/5. Taslak READER-CORE.md v4; madde 1'in 15 Eki metni 16 Eki kararlarıyla iki noktada çelişir.", acik: "İşleyiş kuralları (9) ayrı sayfa mı (SABIT-RESIM), 00-OKU.md'nin içi mi (MIMARI-TAM)?" },
    { n: 2, ad: "Reader Core klasörü · Kaynak İzi Modülleri", tur: "altın küre + işleyiş halkası + 491 modül", renk: "#ffc53d", durum: "YOK", ozet: "Essence'in çevresine çekirdeğin kendisi (altın küre), işleyiş halkası ve 491 modülün kabuğu gelir; klasör burada doğar.",
      kartlar: function () { return [KART.cekirdek, KART.modul, KART.isleyis, KART.modulAI]; },
      K: ["15 Eki: \"Ders deme, Kaynak İzi Modülleri … Telif yememek için … Ders Modülü değil\"", "15 Eki: \"metinin kendisi ve ekran kareleri çok önemli\"", "15 Eki: \"10'unu da ayrı çekirdekler yapsak … takip ederiz\" (kaynak başına)", "16 Eki 13:37: \"Reader Core En önemli şey.\""],
      U: ["AI Agent Skills :91 :133 :157: modül = beceri klasörü", "AI Graph Eng :2506 :2530: bağımsız doğrulayıcı", "Loops :3415: üretimde en büyük model"], E: ["Alt dosya adları (KURAL · KAYNAK · DOĞRULAMA · YOKLAMA)", "Ham metin ve kare biçimi (≈4,6 GB) Lockrule'suz"],
      bugun: "Modül 0/491; yalnız 1 kaynak okundu (AI Graph Engineering, 25 kural doğrulandı).", acik: "Kaynak metni modülün içinde mi (sürüm 3: içinde, yalnız merkezde); biçim." },
    { n: 3, ad: "Kaynak İzi Karar Sistemi", tur: "okuma kapısı · düşünmez", renk: "#9cc4ff", durum: "YOK", ozet: "Okuma kapısı eklenir: içeriği okuyup hüküm veren tek program. Soru → mühürlü satır → hüküm + kaynak izi. Düşünmez; kural yoksa sorar.",
      kartlar: function () { return [KART.kiks, KART.hukumYolu]; },
      K: ["15 Eki: \"DKS … ismi değiştirilmeli, Kaynak İzi Karar Sistemi olmalı\"", "15 Eki: \"kimse düşünmeyecek artık\"", "15 Eki: \"onların da düşünmesine gerek yok … çekirdeğin dışında hareket etmesinler\""],
      U: ["AI Agent Skills :100 :1144 :1183: talimat + beceri + doğrulayıcı", "Loops :3928 :3937: yerel model, metin dışarı çıkmaz"], E: ["\"Düşünmeyen kapı\" tanımı; klasördeki yeri (KAPI/)"],
      bugun: "Program yok. Öncüller yarım: kaynak_izi.py, 27-DERS-KARAR-SISTEMI defteri, soğuk okur.", acik: "\"Reader Core'un içinde\" senin birebir sözün değil: 15 Eki'de sordun, işçi \"kapsar\" dedi, itiraz gelmedi." },
    { n: 4, ad: "Kapı · Kanca · Mühür Kaydı", tur: "yazma yolu · Lockrule", renk: "#ffd180", durum: "YOK", ozet: "Yazma yolu eklenir: Kapı (yazma ekranı), Kanca (kırmızı tel: ana dala yazma reddi), Mühür Kaydı (altın sarmal). Reader Core klasörü tamamlanır.",
      kartlar: function () { return [KART.lockYolu, KART.kanca, KART.muhur]; },
      K: ["16 Eki: \"Lockrule yolu için claude'a gerek yok yerel program yaparım demiştin unuttun mu?\"", "15 Eki: \"claude kendi ayar dosyasını değiştirebilir diyorsun da … o zaman bu çekirdek olmuyor ki\" (Kanca dış koruma)", "15 Eki: \"Lockrule dediğim kural sayılsın\""],
      U: ["AI Agent Skills :202-:256: kanca, \"don't push to main\"", "AI Graph Eng :1936 :3649 :2653: insan birleştirir; dış denetçi :2506 :2530", "JARVIS :292: git tarihçesi"], E: ["Parmak izi / çip mührü", "İmzalı özet zinciri"],
      bugun: "Kapı yok, Kayıt yok; Kanca yalnız Recla kod deposunda (silme/merge kancaları).", acik: "Kanca depo kuralı mı Claude ayarı mı · parmak izi mührü senin kararın." },
    { n: 5, ad: "Depo (GitHub, aslı) · Kopya (Max) · yerel model", tur: "Reader Core nerede durur", renk: "#9aa3b2", durum: "YOK", ozet: "Klasörün yeri: aslı tepedeki altıgen Depo'da (GitHub, özel), çalışanı Max'te (Kopya); yerel model Max'te okur.",
      kartlar: function () { return [KART.depo, KART.kopya]; },
      K: ["15 Eki: \"Recla Core sadece Macbook m4max 128GB içinde çalışacak dış dünyaya bağlı\"", "16 Eki 14:00: \"tamam zaten githubta olmalı, yerel model githubta nasıl çalışacak\""],
      U: ["JARVIS :292 · AI Agent Skills :4024 · :1366: tek kaynak özel depo", "Loops :3928 :3937: yerel model"], E: ["FileVault · ayrı Mac hesabı: uzman söylemiyor, senin kararın"],
      bugun: "Depo yok, kopya yok, yerel model yok; FileVault kapalı. Max ve Air VAR.", acik: "Hangi yerel model · ayrı Mac hesabı gerek mi." },
    { n: 6, ad: "The Reader · The Run Keyboard", tur: "tek yazar · tek giriş", renk: "#f2f4f8", durum: "YARIM", ozet: "Kim yazar: The Reader (beyaz-altın halka), The Run Keyboard'dan (parmak izi okuyucusu). Lockrule yolu çizilir: parmak → sol kenar → Depo. Air: uzaktan erişim.",
      kartlar: function () { return [KART.okur, KART.klavye, KART.air]; },
      K: ["15 Eki 04:12: \"The Run Keyboard ile Run keyboard farklı şeyler. Reader ile The Reader da farklı.\"", "15 Eki: \"bu klavye sadece The Reader tarafından ulaşılabilir\"", "14 Eki: \"her zaman güncelleyeceğim ama kimse değiştiremez\"", "16 Eki 19:08 (soru): \"The Run Keyboard macbooktan bağımsız havada uçuyor, bilinçli mi?\""],
      U: ["Loops :2752 :3364: iki doğrulamalı yönetici girişi", "AI Graph Eng :2029 :3430: hedefi insan koyar, insan birleştirir"], E: ["Parmak izi halkası · çip mührü"],
      bugun: "The Reader VAR. The Run Keyboard YOK: bugün Claude ile aynı Mac hesabı.", acik: "Fiziksel yer: Max'in klavyesi mi, Air mi, GitHub hesabı mı." },
    { n: 7, ad: "Reader (Recla)", tur: "işletim sistemi · Claude oturumları + probotlar", renk: "#5c9eff", durum: "VAR", ozet: "Kim okur ve çalıştırır: beyin (Reader = Recla: Claude oturumları + probotlar), yanında Bilinç kutusu ve Bilinç deposu, hareket defteri.",
      kartlar: function () { return [KART.reader, KART.akis, OZEL.bilinc]; },
      K: ["14 Eki: \"bunlara artık robot değil probot diyeceğiz, Pre Organized Bots\"", "14 Eki: \"Öncelikle herkese bir lider Probot (Recla) lazım\"", "15 Eki: \"Tamam A diyorum Recla o rolü üstlenecek\" (AI Automator)", "28 Eyl: \"adı Recla olsun, açılış sözü Recla Move\""],
      U: ["AI Agent Skills :85 :88: talimat dosyası her oturumda yüklenir", "Loops :1039-:1183: parça listesi", "Kare 7567: log everything"], E: ["Bilinç ve devir dosyalarının biçimi"],
      bugun: "18 adlı probot, 241 bin kayıtlı çağrı, 52 bekleyen oturum; Bilinç 11 GB.", acik: "Reader \"kalemdir\": Lockrule yolunda taslak sunar mı (15 Eki metni ↔ 16 Eki \"Claude yok\")." },
    { n: 8, ad: "Masters (491 kaynak)", tur: "hammadde · okunur, yazılmaz", renk: "#9aa3b2", durum: "VAR", ozet: "Hammadde: sol arkada 491 numaralı kaynağın duvarı; modüller buradan üretilir (kaynak → Reader okur → Kapı → modül).",
      kartlar: function () { return [OZEL.masters]; },
      K: ["15 Eki: \"ders söylersem direkt klasör ismi … başında rakam olan (sıralama) klasörler\"", "15 Eki: dört kapsamdan birine yarayan her kaynak girer; kampüs fark etmez"],
      U: ["AI Agent Skills :91: beceri = kaynak kapsamı"], E: ["Live Call kayıtları dışarıda (9 Eki ölçümü)"],
      bugun: "491 güncel numaralı klasör (AA 308 · SM 183). Modüle dönüşen 0.", acik: "—" },
    { n: 9, ad: "Fabrika programları (SM + AA · 521 kalem)", tur: "uygulamalar · döngü kartlı", renk: "#34c759", durum: "YARIM", ozet: "Uygulamalar: arkadaki blok, 521 kalem (SM 162 + AA 359); probotlar çalıştırır, kuralı Reader Core'dan alır.",
      kartlar: function () { return [OZEL.fabrika]; },
      K: ["4 Eki: \"Recla bir MONEY IN fabrikasıdır … iki parçası var. Strategic Marketing ve AI Automation.\"", "14 Eki: \"… recla.app/app üzerinden onlara (B2B) kurulu sistem ve sonuç hizmeti olarak sattığımız mobil yürütülebilir sistem\""],
      U: ["Loops slayt 5/18 · :1567-:1660 · :1888: döngü ve tavanlar"], E: ["\"Fabrika\" adı 4 Eki şef artifact'inde doğdu, tanımı sen yazdın"],
      bugun: "VAR 170 · YARIM 163 · YOK 188. m1 taslak, n8n pasif; elle ilk koşu 19 Eki başladı.", acik: "Tur tavanı 3 (uzman) mı 8 (devir becerisi) mi." },
    { n: 10, ad: "recla.app · /app (PWA) · Recla kod deposu", tur: "ekran · tek kod", renk: "#34c759", durum: "VAR", ozet: "Ekran: önde recla.app/app paneli (sekiz karo), altında Supabase, tepede Recla kod deposu. Tek kod; main'e yalnız \"birleştir #N\".",
      kartlar: function () { return [KART.ekran, OZEL.kodDeposu]; },
      K: ["14 Eki 16:42: \"tamam pwa olsun\" · \"boşver app store'u\"", "14 Eki 16:33: \"baştan aşağı bütün kodlar aynı olması gerekiyor … kopyalayıp adama özel sunucu\"", "12 Eki 07:57: \"focus yolu işlerini recla.app/app üzerinden yapmayı becermek zorundayım\"", "5 Eki: \"Recla.app/app, PCS … için B2B MONEY IN yapmaya yarar\""],
      U: ["01M0YYWE:272 · 01M080C5:613 · XWobK9US:141: tek kod, kurulu sistem + sonuç"], E: ["—"],
      bugun: "recla.app 200 · /app 200 (satış robotu kabuğu, gerçek giriş). Son birleşme #178 14 Eki; açık PR 4.", acik: "Ödeme yolu (K94·2) açık." },
    { n: 11, ad: "İş ortağı · sunucusu · telefonu (Run Keyboard)", tur: "kendi sunucusunda Recla kopyası", renk: "#34c759", durum: "YOK", ozet: "İş ortağı: sağda üç sunucu ve telefonları; telefon /app'e, sunucu Max'teki Karar Sistemi'ne \"nasıl davranayım\" diye sorar, yalnız hüküm alır.",
      kartlar: function () { return [KART.ortak, KART.telefon]; },
      K: ["14 Eki: \"kimse benim apimi kullanmayacak\"", "15 Eki: \"herkes … çekirdeğimizden faydalanacaklar\" (içini göremez)", "14 Eki 11:10: \"lider probot nerede yaşayacak? … ücretsiz apilerle olursa onu araştır\"", "19 Eki: \"recla.app ve cryptohighway.app'ı sanki recla.app/app'ın B2B müşterisi gibi … koşturmak istiyorum\""],
      U: ["AI Agent Skills :154 · :4123 · Loops :3937: yalıtım, sır adıyla, yerel"], E: ["Hüküm paketi; A (canlı sor) / C (önceden paket) Lockrule'suz"],
      bugun: "İş ortağı kopyası yok; m1 kodu Mac'te. İlk adaylar: Recla'nın kendisi + CryptoHighway.", acik: "A mı C mi · kimlik kartı biçimi." },
    { n: 12, ad: "MONEY IN · Authenticity Protocol · aylık abonelik", tur: "evren · sonuç ve para", renk: "#ffc53d", durum: "YOK", ozet: "Evren: çekirdeği saran Authenticity Protocol halkası ve en sağda MONEY IN; sonuç paraya, para aylık abonelikle Recla'ya döner.",
      kartlar: function () { return [KART.authenticity, OZEL.moneyin]; },
      K: ["8 Eki 04:52: \"hizmet olarak kurulmuş sistem ve sonuç hizmeti veriyoruz onlar da bize para verecek\"", "5 Eki: \"Recla gerçekte Stratejik Nişan alıyor.\"", "17 Eki 05:14: \"bunun ismi Money in halkası değil, Authenticity Protocol çünkü Authenticity is True Power - MONEY IN\""],
      U: ["SM TIdZTx9l: paranın akışını anla, konumlan, kontrol et · AA KSM5bWrT: paranın sızdığı yeri bul · jwarKBxg: \"Leads first, prototype second, sales third\""], E: ["—"],
      bugun: "Ödeyen dış iş ortağı 0. Plan S1: 13 Kas 2026'ya 1.000 $.", acik: "Ölçülebilir hedef Essence 1-NIYET'e Lockrule ile girer." }
  ];
  // mevcut kart setinde olmayan birimler için kartlar (aynı biçim; sanat mevcut çizimlerden)
  var OZEL = {
    bilinc: { sanat: "depo", renk: "#9cc4ff", tur: "İşletim sisteminin defteri", ad: "Bilinç · devir · hareket defteri", stat: "11 GB", statAd: "plan · devir · orkestra", ne: "Orkestra defterleri, plan ve devir dosyaları; oturum değişince hafıza buradan. Çekirdek değil, işletim sisteminin defteri.", nerede: "Bilinc/orkestra · plan-anlik · devir; hareket defteri ~/.recla/hareket-defter.sqlite → recla.app/robots", yapar: ["Her hareketi kaydeder (log everything)", "Şef devrini taşır"], yapamaz: ["Reader Core'a yazamaz", "Kural koyamaz"], iz: ["Loops", "kare 7567", "Log everything · every action auditable"], bugun: ["VAR", "241 bin çağrı kayıtlı; Bilinç 11 GB, 1.494 plan kalemi."], nihai: "Çekirdeğin dışında, işletim sisteminin defteri olarak kalır." },
    masters: { sanat: "modul", renk: "#9aa3b2", tur: "Hammadde · 491 kaynak", ad: "Masters", stat: "491", statAd: "numaralı kaynak", ne: "Başında sıra numarası olan güncel kaynak klasörleri: konuşma metni ve ekran kareleri. Kaynak İzi Modüllerinin hammaddesi.", nerede: "Max · Masters/ (okunur, yazılmaz)", yapar: ["Modül üretiminde Reader tarafından okunur"], yapamaz: ["Reader Core'un içine girmez", "Yazılmaz"], iz: ["AI Agent Skills", "00-ALTYAZI :91", "beceri = kaynak kapsamı"], bugun: ["VAR", "491 klasör (AA 308 · SM 183); modüle dönüşen 0."], nihai: "Her kaynak bir Kaynak İzi Modülüne dönüşür; ham metin ve kare modülün içinde, yalnız merkezde." },
    fabrika: { sanat: "akis", renk: "#34c759", tur: "Uygulamalar · SM + AA", ad: "Fabrika programları · 521 kalem", stat: "521", statAd: "robot · tool · skill · engine · loop", ne: "Strategic Marketing (nişan) ve AI Automation (makine) derslerinden çıkan 521 kalem; probotlar çalıştırır, kuralı Reader Core'dan alır. Her döngü: tetik → işlem → sınır → sına → incele → geçti / onar / insana ver.", nerede: "Bilinc/motor-ders/fabrika · /sahne/fabrika", yapar: ["İş ortağına kurulu sistem ve sonuç üretir"], yapamaz: ["Kendi yorumuyla karar vermez", "Reader Core'a yazamaz"], iz: ["Loops", "slayt 5/18 · :1567-:1660", "tetik · işlem · sınır · başarı · tur"], bugun: ["YARIM", "VAR 170 · YARIM 163 · YOK 188; m1 taslak, elle ilk koşu 19 Eki."], nihai: "Her kalem döngü kartıyla, probotlarda, Reader Core'un hükmüyle çalışır." },
    kodDeposu: { sanat: "depo", renk: "#5c9eff", tur: "Recla kodu · tek kod", ad: "Recla kod deposu", stat: "#178", statAd: "son birleşme 14 Eki", ne: "uzayzihin/Recla: recla.app, /app ve probot kodu. Tek kod herkeste aynı; iş ortağına kopyala-yapıştır gider.", nerede: "GitHub · Vercel (canlı)", yapar: ["PR ile değişir; main'e yalnız \"birleştir #N\""], yapamaz: ["Reader Core'u içermez", "İş ortağının anahtarını taşımaz"], iz: ["AI Automation", "01M0YYWE:272", "tek kod, kurulu sistem"], bugun: ["VAR", "Açık PR 4 (#180 #181 #182 #183)."], nihai: "Tek kod; satın alınmayan parça kurulu ama kapalı." },
    moneyin: { sanat: "authenticity", renk: "#ffc53d", tur: "Sonuç ve para", ad: "MONEY IN · aylık abonelik", stat: "0", statAd: "ödeyen dış iş ortağı", ne: "Sattığımız şey kurulu sistem + sonuç; aylık abonelik; iş ortağı para verir. Para = dikkat · aday · randevu · gerçek para.", nerede: "İş ortağının işinde ve hesabında; ölçüm /app ve hareket defterinde.", yapar: ["Sonucu paraya çevirir", "Aylık döner"], yapamaz: ["Reader Core'a dokunmaz"], iz: ["Strategic Marketing", "TIdZTx9l", "paranın akışını anla, konumlan, kontrol et"], bugun: ["YOK", "Ödeyen 0; plan S1 13 Kas 2026 1.000 $."], nihai: "Authenticity is True Power · MONEY IN." }
  };

  /* ---------- kart (cekirdek.js kartAc ile aynı; sonuna K/U/E/açık ekleri) ---------- */
  function liste(ul, arr) { ul.textContent = ""; (arr || []).forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); ul.hidden = !(arr && arr.length); }
  function kartAc(b, ekB) {
    var k = $("#ck-kart"); k.hidden = false; k.style.setProperty("--renk", b.renk || "#ffc53d");
    $("#ck-pk-sanat").innerHTML = SANAT[b.sanat] || "";
    $("#ck-pk-ad").textContent = b.ad; $("#ck-pk-tur").textContent = b.tur || "";
    $("#ck-pk-stat").textContent = b.stat || ""; $("#ck-pk-stat-ad").textContent = b.statAd || "";
    $("#ck-pk-ne").textContent = b.ne || ""; $("#ck-pk-nerede").textContent = b.nerede ? "Nerede: " + b.nerede : "";
    liste($("#ck-pk-yapar"), b.yapar); liste($("#ck-pk-yapamaz"), b.yapamaz);
    var iz = $("#ck-pk-iz");
    if (b.iz) { iz.hidden = false; iz.textContent = ""; var b1 = document.createElement("b"); b1.textContent = "Kaynak İzi · " + [b.iz[0], b.iz[1]].filter(Boolean).join(" · "); iz.appendChild(b1); iz.appendChild(document.createElement("br")); var sp = document.createElement("span"); sp.textContent = "“" + b.iz[2] + "”"; iz.appendChild(sp); }
    else iz.hidden = true;
    var du = $("#ck-pk-durum"); du.setAttribute("data-d", b.bugun ? b.bugun[0] : ""); du.textContent = b.bugun ? b.bugun[0] : ""; $("#ck-pk-bugun").textContent = b.bugun ? b.bugun[1] : "";
    $("#ck-pk-nihai").textContent = b.nihai ? "Nihai form: " + b.nihai : "";
    var ekEl = $("#ck-pk-ek"); ekEl.textContent = "";
    if (ekB) {
      function bolum(baslik, sinif, arr) { if (!arr || !arr.length) return; var h = document.createElement("h4"); h.textContent = baslik; if (sinif) h.className = sinif; ekEl.appendChild(h); var ul = document.createElement("ul"); arr.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }); ekEl.appendChild(ul); }
      bolum("K · senin sözün", "K", ekB.K); bolum("U · uzman", "U", ekB.U); bolum("E · bizim ekimiz", "", ekB.E);
      var h2 = document.createElement("h4"); h2.textContent = "Bugün · " + ekB.durum; ekEl.appendChild(h2); var p1 = document.createElement("p"); p1.textContent = ekB.bugun; ekEl.appendChild(p1);
      var h3 = document.createElement("h4"); h3.textContent = "Lockrule'suz açık nokta"; ekEl.appendChild(h3); var p2 = document.createElement("p"); p2.className = "acik"; p2.textContent = ekB.acik; ekEl.appendChild(p2);
    }
    var bg = $("#ck-pk-bag"); bg.textContent = "";
    (b.bag || []).forEach(function (t) { var hedefK = KK.ADLA && KK.ADLA[t]; var sp2 = document.createElement(hedefK ? "button" : "span"); sp2.textContent = t; if (hedefK) { sp2.type = "button"; sp2.addEventListener("click", function () { kartAc(hedefK, null); }); } bg.appendChild(sp2); });
    k.scrollTop = 0;
  }
  function kartKapat() { $("#ck-kart").hidden = true; }
  $("#ck-kart-kapat").addEventListener("click", kartKapat);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });

  /* ---------- sayfa iskeleti: 12 bölüm ---------- */
  var liste12 = $("#ad-liste"), IMG = {};
  BIRIM.forEach(function (bi) {
    var sec = document.createElement("section"); sec.className = "ad"; sec.id = "adim-" + bi.n;
    var h2 = document.createElement("h2"); var sp = document.createElement("span"); sp.textContent = "Adım " + bi.n + " / 12"; h2.appendChild(sp); h2.appendChild(document.createTextNode(bi.ad)); sec.appendChild(h2);
    var oz = document.createElement("p"); oz.className = "ozet"; oz.textContent = bi.ozet; sec.appendChild(oz);
    var satir = document.createElement("div"); satir.className = "ad-satir";
    var fig = document.createElement("figure"); fig.className = "ad-resim"; var img = document.createElement("img"); img.alt = "Adım " + bi.n + ": " + bi.ad; img.decoding = "async"; fig.appendChild(img);
    var bek = document.createElement("div"); bek.className = "bekle"; bek.textContent = "çiziliyor…"; fig.appendChild(bek);
    var cap = document.createElement("figcaption"); cap.textContent = "görünüm sabit · dokunulmaz · birim " + bi.n + " / 12 · Lockrule 0"; fig.appendChild(cap);
    satir.appendChild(fig); IMG[bi.n] = { img: img, bek: bek };
    var kl = document.createElement("div"); kl.className = "ad-kartlar";
    for (var m = bi.n; m >= 1; m--) {
      (function (u, yeni) {
        var k = u.kartlar();
        var bt = document.createElement("button"); bt.type = "button"; bt.className = "ad-birim" + (yeni ? " yeni" : ""); bt.style.setProperty("--renk", u.renk);
        bt.innerHTML = '<span class="no">' + u.n + '</span><span class="ad"><b></b><small></small></span>' + (yeni ? '<span class="yn">yeni</span>' : '') + '<span class="d ' + u.durum + '">' + u.durum + '</span>';
        bt.querySelector("b").textContent = u.ad; bt.querySelector("small").textContent = u.tur;
        bt.addEventListener("click", function () { kartAc(k[0], u); });
        kl.appendChild(bt);
        if (k.length > 1) { var alt = document.createElement("div"); alt.className = "ad-alt-kartlar"; k.slice(1).forEach(function (kk) { var b2 = document.createElement("button"); b2.type = "button"; b2.textContent = kk.ad; b2.addEventListener("click", function () { kartAc(kk, null); }); alt.appendChild(b2); }); kl.appendChild(alt); }
      })(BIRIM[m - 1], m === bi.n);
    }
    satir.appendChild(kl); sec.appendChild(satir); liste12.appendChild(sec);
  });

  /* ---------- veri → sahne → 12 kare ---------- */
  Promise.all([
    B.al("/robots/hareket.json").catch(function () { return null; }),
    B.al("/robots/anlik.json").catch(function () { return null; }),
    B.al(B.KOK + "kadro.json").catch(function () { return null; }),
    B.al(B.KOK + "odul.json").catch(function () { return null; })
  ]).then(function (v) {
    var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
    if (!veri.hareket) { durum("hata", "hareket verisi okunamadı; sahne çizilemedi"); return; }
    var S = B.sahneKur(veri);
    var g7 = (veri.hareket.sinif && veri.hareket.sinif.g7) || {}, toplam = 0; for (var h in g7) toplam += g7[h];
    KART.reader.stat = B.sayi(toplam); KART.reader.bugun = ["VAR", "Beyin canlı; son 7 günde " + B.sayi(toplam) + " hareket, " + S.dugumler.length + " probot düğümü."];
    geometriKur();
    // çekirdek noktaları (sahne.js lob 19-24) birimlere dağılır: 20 Essence → 1 · 19 küre, 24 halka, 21 modül → 2 · 23 okuyucu/yanık modül → 3 · 22 Kanca → 4
    var LOB_BIRIM = { 20: 1, 19: 2, 24: 2, 21: 2, 23: 3, 22: 4 };
    for (var i = 0; i < S.CL.length; i++) { var u = LOB_BIRIM[S.CL[i]]; if (u) ek(u, S.C[i * 3], S.C[i * 3 + 1], S.C[i * 3 + 2], S.CL[i]); }
    // lob renkleri (cekirdek.js ile aynı)
    var lob = new Float32Array(B.LOB_SAYISI * 4);
    S.loblar.forEach(function (l) { var ix = B.sinifNo(l.h), c = B.RENK[l.h]; lob[ix * 4] = c[0]; lob[ix * 4 + 1] = c[1]; lob[ix * 4 + 2] = c[2]; lob[ix * 4 + 3] = 0.18; });
    Object.keys(LOB_EK).forEach(function (k) { var c = LOB_EK[k], o = k * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var CEK = S.CEKIRDEK.p, BEYIN_UC = [[0, 0.65, 0], [0, -0.6, 0], [0.7, 0, 0], [-0.7, 0, 0], [0, 0, 0.6], [0, 0, -0.6]];
    var W = 1400, H = 1050, tuval = document.createElement("canvas"); tuval.width = W; tuval.height = H;
    var isikDizi = new Float32Array(4096 * 8);
    function sahneN(n) {
      var C = [], CL = [], H2 = [], IS = [], ornek = [], beyin = n >= 7;
      for (var u = 1; u <= n; u++) { var b = U[u]; if (!b) continue; for (var a = 0; a < b.EK.length; a++) C.push(b.EK[a]); for (var l2 = 0; l2 < b.EKL.length; l2++) CL.push(b.EKL[l2]); for (var q = 0; q < b.H2.length; q++) H2.push(b.H2[q]); b.isik.forEach(function (x) { IS.push(x); }); }
      for (var p = 0; p < C.length; p += 3 * 9) ornek.push([C[p], C[p + 1], C[p + 2]]);
      for (var s = 0; s < H2.length; s += 16) { ornek.push([H2[s], H2[s + 1], H2[s + 2]]); ornek.push([H2[s + 8], H2[s + 9], H2[s + 10]]); }
      IS.forEach(function (x) { ornek.push([x[0], x[1], x[2]]); });
      if (beyin) { BEYIN_UC.forEach(function (p2) { ornek.push(p2); }); S.dugumler.forEach(function (d) { IS.push([d.p[0], d.p[1], d.p[2], d.lider ? 26 : 16, d.lider ? 0.9 : B.YESIL[0], d.lider ? 0.95 : B.YESIL[1], d.lider ? 1 : B.YESIL[2], 0.35]); }); }
      return { S: { N: beyin ? S.N : 0, P: beyin ? S.P : new Float32Array(0), Lob: beyin ? S.Lob : new Float32Array(0), R: beyin ? S.R : new Float32Array(0), hatlar: beyin ? S.hatlar : [], C: new Float32Array(C), CL: new Float32Array(CL), H2: new Float32Array(H2), CEKIRDEK: S.CEKIRDEK, dugumler: S.dugumler, loblar: S.loblar }, IS: IS, ornek: ornek };
    }
    function sigdir(ornek) {   // merkez her zaman çekirdek (goruntu-merkezi-cekirdek); Fable'ın açısı; bütün örnek noktalar sığana kadar geri çekil
      var asp = W / H, fov = 0.7, PR = B.perspektif(fov, asp, 0.003, 300), yaw = 0.9, pitch = 0.3;
      var f = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], D = 0.2, M = null;   // en yakın 0.2: Essence tek başına da çekirdek ölçeğinde görünür
      for (; D < 200; D *= 1.025) {
        var g = [CEK[0] - f[0] * D, CEK[1] - f[1] * D, CEK[2] - f[2] * D]; M = B.carp(PR, B.bak(g, CEK, [0, 1, 0])); var sigdi = true;
        for (var i = 0; i < ornek.length && sigdi; i++) { var c = B.yansit(M, ornek[i]); if (c[3] <= 0 || Math.abs(c[0] / c[3]) > 0.9 || Math.abs(c[1] / c[3]) > 0.86) sigdi = false; }
        if (sigdi) break;
      }
      return { M: new Float32Array(M), D: D };
    }
    var n = 1;
    function kareCiz() {
      if (n > 12) { durum("hazir", "12 adım çizildi · WebGL2 · Lockrule 0"); return; }
      durum("yukleniyor", "adım " + n + " / 12 çiziliyor");
      try {
        var sn = sahneN(n), C = B.gl2Cizici(tuval, sn.S);
        if (!C) { durum("hata", "WebGL2 yok"); return; }
        var kam = sigdir(sn.ornek), nI = 0;
        sn.IS.forEach(function (x) { if (nI >= 4096) return; var o = nI * 8; for (var j = 0; j < 8; j++) isikDizi[o + j] = x[j]; nI++; });
        var uzakEtkin = Math.max(kam.D, 0.9);   // nokta büyüklüğü uzaklıkla ölçeklenir; yakın adımlarda noktalar şişmesin
        C.ciz(kam.M, new Float32Array([Math.min(W, H) / 400 * 1.1, 1, uzakEtkin, 0]), lob, isikDizi, nI, 0.12);
        IMG[n].img.src = tuval.toDataURL("image/jpeg", 0.92); IMG[n].bek.remove();
        if (window.__adimlar) window.__adimlar.push({ n: n, D: kam.D, nokta: C.nokta, isik: nI, cizgi: sn.S.H2.length / 16 });
      } catch (e) { console.error("adimlar", n, e); durum("hata", "adım " + n + " çizilemedi: " + e.message); IMG[n].bek.textContent = "çizilemedi"; }
      n++; requestAnimationFrame(kareCiz);
    }
    window.__adimlar = [];
    requestAnimationFrame(kareCiz);
  });
})();
