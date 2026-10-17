(function () {
  "use strict";

  var KOK = "/assets/sahne-beyin/";
  var Q = new URLSearchParams(location.search);
  var GOM = document.documentElement.classList.contains("gom");   // site sayfasına gömülü küçük kutu: nokta boyu büyür (yoğunluk/parlaklık bağımsız sahnedeki gibi)
  var HAREKET_AZ = matchMedia("(prefers-reduced-motion: reduce)").matches || Q.get("hareket") === "0";
  var DIL = (Q.get("lang") || document.documentElement.lang || "tr").slice(0, 2) === "en" ? "en" : "tr";
  document.documentElement.lang = DIL;
  var TEKRAR_SN = 12;          // son 60 dakika, 12 saniyede (sıkıştırma ekranda yazılı)
  var DURDU_DK = 20;           // son yazım bundan eskiyse: akış durdu
  var YOKLA_MS = 60000;
  var NOKTA_SINIR = 400000;    // bunu aşarsa bir nokta k kayıt olur ve ekranda yazar

  /* ---------- sözlük ---------- */
  var SINIF = {
    H1: ["okunan", "read"], H2: ["ölçülen", "measured"], H3: ["denenen", "tried"], H4: ["reddedilen", "rejected"],
    H5: ["yapılan", "done"], H6: ["üretilen", "produced"], H7: ["karar verilen", "decided"], H8: ["onaylanan", "approved"],
    H9: ["iletilen", "sent"], H10: ["gelen", "incoming"], H11: ["devredilen", "handed off"], H12: ["tetiklenen", "triggered"],
    H13: ["bekleyen", "waiting"], H14: ["kapatılan", "closed"], H15: ["yarım kalan", "unfinished"], H16: ["atlanan", "skipped"],
    H17: ["öğrenilen", "learned"], H18: ["yayınlanan", "published"]
  };
  // sınıf rengi: okuma/ölçme mavi · deneme mor · ret mercan · yapma beyaz-mavi · üretme turkuaz · yayın beyaz
  var RENK = {
    H1: [0.36, 0.62, 1.0], H2: [0.30, 0.82, 1.0], H3: [0.56, 0.46, 1.0], H4: [1.0, 0.42, 0.40], H5: [0.80, 0.88, 1.0],
    H6: [0.25, 0.92, 0.80], H7: [1.0, 0.82, 0.40], H8: [1.0, 0.80, 0.30], H9: [0.48, 0.70, 1.0], H10: [0.26, 0.50, 1.0],
    H11: [0.70, 0.56, 1.0], H12: [1.0, 0.66, 0.30], H13: [0.55, 0.60, 0.72], H14: [0.62, 0.66, 0.80], H15: [1.0, 0.58, 0.30],
    H16: [0.50, 0.54, 0.64], H17: [0.60, 1.0, 0.50], H18: [1.0, 1.0, 1.0]
  };
  var YESIL = [0.204, 0.780, 0.349];   // #34C759 · robot rengi (tek logo dosyasıyla aynı yeşil)
  var ALTIN = [1.0, 0.77, 0.24];
  var T = {
    tr: {
      baslik: "Recla Beyni", yukleniyor: "kayıtlar okunuyor…", canli: "canlı · son yazım ", durdu: "akış durdu · son yazım ",
      okunamadi: "kayıt okunamadı", dk: " dk önce", sa: " sa önce", gun: " gün önce", az: "az önce",
      alt: "hareket · son 7 gün", bag: function (r, b) { return r + " robot · " + b + " bağlantı"; }, alt2: "Her nokta bir kayıt, her ışık yeni bir satır. Satır yoksa hiçbir şey kıpırdamaz.",
      altK: function (k) { return "Her nokta " + k + " kayıt. Satır yoksa hiçbir şey kıpırdamaz."; },
      tekrar: function (s) { return "son 60 dakika · 12 sn'de · " + s; },
      tekrarBitti: "son 60 dakika oynadı · yeni dakika gelince gerçek zamanında yanar",
      tekrarAz: "hareket azaltma açık · son 60 dakika durağan gösteriliyor",
      tekrarYok: "son 60 dakikada satır yok · ışık yanmıyor",
      dugme: "▶ oynat",
      son60: function (c, k) { return c + " olay · " + k + " robot şu an koşuyor"; },
      kapi: "Onay kapısı", kapiAlt: "sen onaylamadan gitmez", kapiSon: "son insan onayı ",
      para: "MONEY IN", paraYok: "gelir defterinde 0 satır · ödül ışığı yalnız gerçek ödemede yanar",
      paraVar: function (n) { return "gelir defterinde " + n + " kanıtlı satır · ödül ışığı yandı"; },
      paraOkunamadi: "gelir defteri okunamadı",
      kosu: function (n) { return n + " koşu kayıtlı"; }, sonKosu: "son koşu", sonHareket: "son hareket",
      kayitOlcum: "kayıt ölçümü ", kaynakIzi: "Kaynak İzi", kapat: "Kapat", liste: "Robotlar",
      canliYok: "bu robotun canlı akışta satırı yok", dokun: "bir robota dokun: adı ve son hareketi",
      nasil: "Nasıl okunur", cizici: "çizici ", nokta: " nokta",
      kaynak: "Veri kaynağı", yok: "WebGL2 ya da WebGPU yok · sahne çizilemedi; sayılar aşağıda.",
      durum: { basarili: "başarılı", gecti: "geçti", kaydedildi: "kaydedildi", bekliyor: "bekliyor", hata: "hata", kaldi: "kaldı", sapti: "saptı", eksik: "eksik", yarim: "yarım", bitti: "bitti", beklemede: "beklemede" }
    },
    en: {
      baslik: "Recla Brain", yukleniyor: "reading records…", canli: "live · last write ", durdu: "feed stopped · last write ",
      okunamadi: "records unavailable", dk: " min ago", sa: " h ago", gun: " days ago", az: "just now",
      alt: "moves · last 7 days", bag: function (r, b) { return r + " robots · " + b + " links"; }, alt2: "Every dot is a record, every light a new row. No row, nothing moves.",
      altK: function (k) { return "Every dot is " + k + " records. No row, nothing moves."; },
      tekrar: function (s) { return "last 60 minutes · in 12 s · " + s; },
      tekrarBitti: "last 60 minutes played · a new minute lights up in real time",
      tekrarAz: "reduced motion on · last 60 minutes shown still",
      tekrarYok: "no rows in the last 60 minutes · no light",
      dugme: "▶ replay",
      son60: function (c, k) { return c + " events · " + k + " robots running now"; },
      kapi: "Approval gate", kapiAlt: "nothing leaves without your yes", kapiSon: "last human approval ",
      para: "MONEY IN", paraYok: "0 rows in the revenue ledger · the reward light only fires on a real payment",
      paraVar: function (n) { return n + " proven rows in the revenue ledger · reward light on"; },
      paraOkunamadi: "revenue ledger unavailable",
      kosu: function (n) { return n + " recorded runs"; }, sonKosu: "last run", sonHareket: "last move",
      kayitOlcum: "record measured ", kaynakIzi: "Source Trail", kapat: "Close", liste: "Robots",
      canliYok: "no row from this robot in the live feed", dokun: "tap a robot: its name and last move",
      nasil: "How to read it", cizici: "renderer ", nokta: " dots",
      kaynak: "Data source", yok: "No WebGL2 or WebGPU · the scene could not be drawn; numbers below.",
      durum: { basarili: "succeeded", gecti: "passed", kaydedildi: "recorded", bekliyor: "waiting", hata: "error", kaldi: "failed", sapti: "drifted", eksik: "incomplete", yarim: "unfinished", bitti: "done", beklemede: "on hold" }
    }
  }[DIL];

  // canlı akıştaki rol/robot anahtarı → düğüm (ad TR, ad EN). Kadro robotları kadro.json'dan gelir.
  var CANLI_AD = {
    sef: ["Recla · şef", "Recla · lead"], ust_oturum: null, denetci: null,
    curutucu: ["Çürütücü", "Refuter"], genel: ["Genel oturum", "General session"], alt_ajan: ["Alt ajan", "Sub-agent"],
    sinayici: ["Sınayıcı", "Tester"], "soguk-okur": ["Soğuk okur", "Cold reader"],
    akis: ["Akış", "Flow"], birlestirme: ["Birleştirme", "Merging"], yayin: ["Yayın", "Publishing"],
    organizasyon: ["Organizasyon", "Organization"], kurulum: ["Kurulum", "Setup"], "musteri-bulma": ["Aday bulma", "Prospect finding"]
  };
  var ROL_ESLE = { ust_oturum: "sef", ders: "kaynak-izi" };
  var TUR_SINIF = { akis_calismasi: "H5", birlesme: "H5", denetim: "H2", kosu: "H5", ozdenetim: "H2", kayit: "H5", sinama: "H3", yayin: "H18" };
  var KOTU = { hata: 1, kaldi: 1, sapti: 1, eksik: 1, yarim: 1 };

  /* ---------- yardımcılar ---------- */
  function $(s) { return document.querySelector(s); }
  function sayi(n) { return n == null ? "—" : Number(n).toLocaleString(DIL === "en" ? "en-US" : "tr-TR"); }
  function once(iso) {
    if (!iso) return "—";
    var d = (Date.now() - Date.parse(iso)) / 60000;
    if (d < 1) return T.az;
    if (d < 60) return Math.round(d) + T.dk;
    if (d < 48 * 60) return Math.round(d / 60) + T.sa;
    return Math.round(d / 1440) + T.gun;
  }
  function saat(iso) {
    var d = new Date(iso);
    return d.toLocaleTimeString(DIL === "en" ? "en-GB" : "tr-TR", { hour: "2-digit", minute: "2-digit" });
  }
  function tarih(iso) {
    var d = new Date(iso);
    return d.toLocaleString(DIL === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function al(u) {
    return fetch(u, { cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
  }
  function rnd(seed) { // mulberry32 · tekrarlanabilir dağılım
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function sinifNo(h) { return parseInt(String(h).slice(1), 10) || 0; }

  /* ---------- matris ---------- */
  function perspektif(fov, a, n, f) {
    var t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function bak(e, c, u) {
    var zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    var xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  function carp(a, b) {
    var o = new Array(16);
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s;
    }
    return o;
  }
  function yansit(m, p) { // dünya → klip
    var x = p[0], y = p[1], z = p[2];
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14], m[3] * x + m[7] * y + m[11] * z + m[15]];
  }

  /* ---------- beyin biçimi ---------- */
  // iki yarıküre + beyincik + beyin sapı; yüzeyde kıvrım (gyri) · noktalar yüzeye yakın yoğun
  function beyinNoktasi(r, out) {
    var u = r(), parca;
    if (u < 0.80) parca = 0; else if (u < 0.95) parca = 1; else parca = 2;
    var x, y, z, th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
    var sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
    var kab = r() < 0.9 ? 0.9 + 0.1 * Math.sqrt(r()) : Math.pow(r(), 0.5) * 0.9;
    if (parca === 0) {
      var sag = r() < 0.5 ? -1 : 1;
      var kiv = 1 + 0.075 * Math.sin(9 * sy + 3 * Math.sin(7 * sz)) * Math.sin(8 * sz + 2.5 * Math.sin(6 * sx)) + 0.025 * Math.sin(23 * sz + 11 * sy);
      // üst kubbe yüksek, alt yüz basık; önde-ortada şakak lobu aşağı sarkar; ön alın biraz dar
      var ry = sy > 0 ? 0.64 : 0.40 + 0.16 * Math.exp(-Math.pow((sz - 0.15) / 0.38, 2));
      var rz = 0.92 * (sz > 0 ? 0.96 : 1.0);
      var rx = 0.58 * (1 - 0.18 * Math.max(0, sz) * Math.max(0, sz));
      x = sag * (0.05 + Math.abs(sx) * rx * kab * kiv); y = 0.12 + sy * ry * kab * kiv; z = sz * rz * kab * kiv;
    } else if (parca === 1) {
      var kv = 1 + 0.08 * Math.sin(34 * sy + 6 * sx);
      x = sx * 0.50 * kab; y = -0.36 + sy * 0.22 * kab * kv; z = -0.56 + sz * 0.30 * kab;
    } else {
      var t = r(), a = r() * Math.PI * 2, rr = 0.11 * Math.sqrt(r());
      x = Math.cos(a) * rr; y = -0.2 - t * 0.8; z = -0.26 - t * 0.14 + Math.sin(a) * rr;
    }
    out[0] = x; out[1] = y; out[2] = z; return parca;
  }

  /* ---------- sahne kurulumu ---------- */
  function sahneKur(veri) {
    var g7 = (veri.hareket && veri.hareket.sinif && veri.hareket.sinif.g7) || {};
    var siniflar = Object.keys(g7).filter(function (h) { return g7[h] > 0 && SINIF[h]; }).sort(function (a, b) { return sinifNo(a) - sinifNo(b); });
    var toplam = siniflar.reduce(function (s, h) { return s + g7[h]; }, 0);
    var oran = Math.max(1, Math.ceil(toplam / NOKTA_SINIR));
    var N = Math.ceil(toplam / oran);
    var r = rnd(20261011);
    var tmp = [0, 0, 0];
    // beyin noktaları: önce biçimde üret, sonra açıya göre sırala ve sınıf sayımına göre bitişik dilimlere böl
    var P = new Float32Array(N * 3), anahtar = new Float32Array(N), sira = new Uint32Array(N);
    for (var i = 0; i < N; i++) {
      var parca = beyinNoktasi(r, tmp);
      P[i * 3] = tmp[0]; P[i * 3 + 1] = tmp[1]; P[i * 3 + 2] = tmp[2];
      var yari = parca === 0 ? (tmp[0] < 0 ? 0 : 2) : (parca === 1 ? 4 : 5);
      var gur = 0.16 * Math.sin(6 * tmp[0] + 9 * tmp[1] + 3 * Math.sin(5 * tmp[2])) * Math.cos(7 * tmp[2] - 4 * tmp[0]) + 0.08 * Math.sin(19 * tmp[1] + 13 * tmp[2]) + 0.04 * Math.sin(41 * tmp[2] + 29 * tmp[0]);
      anahtar[i] = yari + Math.min(0.999, Math.max(0, (Math.atan2(tmp[1] - 0.12, tmp[2]) / Math.PI + 1) * 0.5 + gur)) * 0.999;
      sira[i] = i;
    }
    sira.sort(function (a, b) { return anahtar[a] - anahtar[b]; });
    var Lob = new Float32Array(N), loblar = [], k = 0;
    siniflar.forEach(function (h) {
      var n = Math.round(g7[h] / oran), cx = 0, cy = 0, cz = 0, bas = k;
      for (var j = 0; j < n && k < N; j++, k++) {
        var id = sira[k]; Lob[id] = sinifNo(h); cx += P[id * 3]; cy += P[id * 3 + 1]; cz += P[id * 3 + 2];
      }
      var m = Math.max(1, k - bas);
      var c = [cx / m, cy / m, cz / m];
      loblar.push({ h: h, n: g7[h], merkez: [c[0] * 1.08, c[1] * 1.08, c[2] * 1.08] });
    });
    for (; k < N; k++) Lob[sira[k]] = sinifNo(siniflar[siniflar.length - 1] || "H1");
    var lobBul = {}; loblar.forEach(function (l) { lobBul[l.h] = l; });

    // düğümler: kadro robotları + canlı akış rolleri
    var dugumler = [], dugumBul = {};
    function dugumEkle(anahtar, ad, ek) {
      if (dugumBul[anahtar]) return dugumBul[anahtar];
      var d = { k: anahtar, ad: ad, kosu: null, son: null, log: null, canli: null, nabiz: 0 };
      for (var e in ek) d[e] = ek[e];
      dugumler.push(d); dugumBul[anahtar] = d; return d;
    }
    dugumEkle("sef", CANLI_AD.sef[DIL === "en" ? 1 : 0], { lider: true });
    ((veri.kadro && veri.kadro.robot) || []).forEach(function (x) {
      var ad = x.ad || (CANLI_AD[x.rol] ? CANLI_AD[x.rol][DIL === "en" ? 1 : 0] : x.rol);
      dugumEkle(x.rol, ad, { kosu: x.kosu, son: x.son, log: x.log });
    });
    function canliDugum(rol) {
      rol = ROL_ESLE[rol] || rol;
      if (rol === "insan") return null;
      if (dugumBul[rol]) return dugumBul[rol];
      var a = CANLI_AD[rol], d = dugumEkle(rol, a ? a[DIL === "en" ? 1 : 0] : rol, {});
      if (konumla) konumla(d);
      return d;
    }
    var konumla = null;
    // olaylar: anlık dakika sayımları (son 60 dk) + hareket satırları (son 60 dk)
    var simdi = Date.parse((veri.anlik && veri.anlik.simdi) || (veri.hareket && veri.hareket.simdi) || new Date().toISOString());
    var pencere = simdi - 60 * 60000, olaylar = [];
    ((veri.anlik && veri.anlik.dakika) || []).forEach(function (d) {
      var t = Date.parse(d[0]); if (!(t >= pencere)) return;
      var dg = canliDugum(d[2]); if (!dg || !lobBul[d[1]]) return;
      olaylar.push({ t: t, dg: dg, h: d[1], n: d[3] | 0, kapi: false });
    });
    ((veri.hareket && veri.hareket.son) || []).forEach(function (s) {
      var t = Date.parse(s.zaman); if (!(t >= pencere)) return;
      var h = TUR_SINIF[s.tur] || "H5"; if (!lobBul[h]) return;
      if (s.robot === "insan") { olaylar.push({ t: t, dg: null, h: h, n: 1, kapi: true, satir: s }); return; }
      var dg = canliDugum(s.robot); if (dg) olaylar.push({ t: t, dg: dg, h: h, n: 1, kapi: false, satir: s });
    });
    olaylar.sort(function (a, b) { return a.t - b.t; });
    // canlı akışta adı geçen her robot baştan düğüm olur (son 30 satır)
    ((veri.hareket && veri.hareket.son) || []).forEach(function (s) { canliDugum(s.robot); });
    // düğüm konumları: liderin altında altın açı dizilimi; sonradan gelen düğüm için yedek yuva
    var altin = Math.PI * (3 - Math.sqrt(5)), digerleri = dugumler.filter(function (d) { return !d.lider; });
    var YUVA = digerleri.length + 12, yuvaNo = 0;
    function yuva() {
      var i = yuvaNo++, y = 1 - (i + 0.5) / YUVA * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * altin;
      return [Math.cos(a) * rr * 0.62, 0.16 + y * 0.40, Math.sin(a) * rr * 0.62];
    }
    dugumBul.sef.p = [0, 0.50, 0.05];
    digerleri.forEach(function (d) { d.p = yuva(); });
    konumla = function (d) { if (!d.p) d.p = yuva(); };
    // robot kümesi: kayıtlı her koşu bir nöron; canlı-yalnız düğümde pencere içi olay sayısı (en çok 400)
    var canliSay = {}; olaylar.forEach(function (o) { if (o.dg) canliSay[o.dg.k] = (canliSay[o.dg.k] || 0) + o.n; });
    var R = [], rr2 = rnd(7);
    dugumler.forEach(function (d) {
      d.noron = d.kosu != null ? d.kosu : Math.min(400, canliSay[d.k] || 0);
      var s = 0.03 + 0.007 * Math.sqrt(d.noron);
      for (var j = 0; j < d.noron; j++) {
        var u1 = rr2(), u2 = rr2(), u3 = rr2();
        var g1 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2), g2 = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.sin(2 * Math.PI * u2);
        var g3 = Math.sqrt(-2 * Math.log(u3 + 1e-9)) * Math.cos(2 * Math.PI * rr2());
        R.push(d.p[0] + g1 * s * 0.5, d.p[1] + g2 * s * 0.5, d.p[2] + g3 * s * 0.5);
      }
    });
    // bağlar: yalnız veride görülmüş düğüm→sınıf çiftleri (son 60 dk + hareket satırları)
    var ciftler = {};
    olaylar.forEach(function (o) { var a = o.dg ? o.dg.k : "insan"; ciftler[a + ">" + o.h] = o; });
    ((veri.tam && veri.tam.son) || []).forEach(function (s) {
      var h = TUR_SINIF[s.tur] || "H5"; if (!lobBul[h]) return;
      var a = s.robot === "insan" ? "insan" : (canliDugum(s.robot) || {}).k; if (a) ciftler[a + ">" + h] = 1;
    });
    var KAPI_P = [0, -0.9, -0.38];
    var hatlar = [];
    Object.keys(ciftler).forEach(function (c) {
      var p = c.split(">"), a = p[0] === "insan" ? KAPI_P : dugumBul[p[0]] && dugumBul[p[0]].p, b = lobBul[p[1]] && lobBul[p[1]].merkez;
      if (a && b) hatlar.push({ a: a, b: b, h: p[1] });
    });
    // Reader Core (Çekirdek): beynin tam ortasında, beynin onda biri; aynı nokta hattında, lob 19-24
    var C = [], CL = [], CM = [0, 0.05, 0], rc = rnd(20261017);
    function cNokta(x, y, z, l) { C.push(CM[0] + x, CM[1] + y, CM[2] + z); CL.push(l); }
    for (var i0 = 0; i0 < 520; i0++) { var u0 = rc() * 2 - 1, p0 = rc() * Math.PI * 2, q0 = Math.sqrt(1 - u0 * u0), r0 = 0.015 * Math.sqrt(rc()); cNokta(q0 * Math.cos(p0) * r0, u0 * r0, q0 * Math.sin(p0) * r0, 19); }
    for (var e0 = 0; e0 < 5; e0++) { var a0 = e0 / 5 * Math.PI * 2, ex = Math.cos(a0) * 0.027, ey = Math.sin(a0 * 2) * 0.004, ez = Math.sin(a0) * 0.027;
      for (var j0 = 0; j0 < 60; j0++) { var v0 = rc() * 2 - 1, w0 = rc() * Math.PI * 2, s0 = Math.sqrt(1 - v0 * v0), t0 = 0.0065 * Math.pow(rc(), 0.4); cNokta(ex + s0 * Math.cos(w0) * t0, ey + v0 * t0, ez + s0 * Math.sin(w0) * t0, 20); } }
    for (var k0 = 0; k0 < 9; k0++) { var b0 = k0 / 9 * Math.PI * 2; for (var m0 = 0; m0 < 10; m0++) { var bb0 = b0 + (m0 / 10) * (Math.PI * 2 / 9); cNokta(Math.cos(bb0) * 0.041, 0, Math.sin(bb0) * 0.041, m0 ? 24 : 23); } }
    var altinOran0 = Math.PI * (3 - Math.sqrt(5));
    for (var n0 = 0; n0 < 491; n0++) { var y0 = 1 - (n0 / 490) * 2, rr0 = Math.sqrt(1 - y0 * y0), th0 = altinOran0 * n0; cNokta(Math.cos(th0) * rr0 * 0.063, y0 * 0.063, Math.sin(th0) * rr0 * 0.063, n0 === 0 ? 23 : 21); }
    var ph0 = (1 + Math.sqrt(5)) / 2, V0 = [[-1, ph0, 0], [1, ph0, 0], [-1, -ph0, 0], [1, -ph0, 0], [0, -1, ph0], [0, 1, ph0], [0, -1, -ph0], [0, 1, -ph0], [ph0, 0, -1], [ph0, 0, 1], [-ph0, 0, -1], [-ph0, 0, 1]];
    var E0 = [[0, 1], [0, 5], [0, 7], [0, 10], [0, 11], [1, 5], [1, 7], [1, 8], [1, 9], [2, 3], [2, 4], [2, 6], [2, 10], [2, 11], [3, 4], [3, 6], [3, 8], [3, 9], [4, 5], [4, 9], [4, 11], [5, 9], [5, 11], [6, 7], [6, 8], [6, 10], [7, 8], [7, 10], [8, 9], [10, 11]];
    E0.forEach(function (ed) { var A0 = V0[ed[0]], B0 = V0[ed[1]]; for (var s1 = 0; s1 <= 10; s1++) { var t1 = s1 / 10, x1 = A0[0] + (B0[0] - A0[0]) * t1, y1 = A0[1] + (B0[1] - A0[1]) * t1, z1 = A0[2] + (B0[2] - A0[2]) * t1, l1 = Math.hypot(x1, y1, z1); cNokta(x1 / l1 * 0.082, y1 / l1 * 0.082, z1 / l1 * 0.082, 22); } });
    for (var s2 = 0; s2 <= 180; s2++) { var t2 = s2 / 180, an2 = t2 * Math.PI * 2 * 2.6; cNokta(Math.cos(an2) * 0.074, -0.05 + t2 * 0.1, Math.sin(an2) * 0.074, 19); }
    for (var s3 = 0; s3 < 140; s3++) { var an3 = s3 / 140 * Math.PI * 2; cNokta(Math.cos(an3) * 0.069, Math.sin(an3) * 0.069 * Math.sin(0.35), Math.sin(an3) * 0.069 * Math.cos(0.35), 23); }
    return { N: N, P: P, Lob: Lob, R: new Float32Array(R), loblar: loblar, lobBul: lobBul, dugumler: dugumler, dugumBul: dugumBul,
      olaylar: olaylar, hatlar: hatlar, toplam: toplam, oran: oran, simdi: simdi, KAPI_P: KAPI_P, canliDugum: canliDugum,
      C: new Float32Array(C), CL: new Float32Array(CL), CEKIRDEK: { p: CM, r: 0.085 } };
  }

  function egri(a, b, t, out) { // ikinci derece bezier; tepe noktası merkezden dışa
    var m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], l = Math.hypot(m[0], m[1] - 0.1, m[2]) || 1;
    var c = [m[0] + m[0] / l * 0.22, m[1] + 0.12, m[2] + m[2] / l * 0.22], s = 1 - t;
    out[0] = s * s * a[0] + 2 * s * t * c[0] + t * t * b[0];
    out[1] = s * s * a[1] + 2 * s * t * c[1] + t * t * b[1];
    out[2] = s * s * a[2] + 2 * s * t * c[2] + t * t * b[2];
    return out;
  }

  /* ---------- çiziciler ---------- */
  // ortak: üç geçiş · (1) beyin+robot noktaları (statik tampon) (2) bağ çizgileri (statik) (3) ışık spriteları (her kare)
  var GLSL_HASH = "uint hs(uint x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}float hf(uint x){return float(hs(x))/4294967295.0;}";
  var VS_NOKTA = "#version 300 es\nprecision highp float;" + GLSL_HASH +
    "in vec3 aP;in float aL;uniform mat4 uM;uniform vec4 uPrm;uniform vec4 uLob[32];out vec4 vC;" +
    "void main(){uint id=uint(gl_VertexID);float robot=step(0.5,-aL);" +
    "vec3 s=normalize(vec3(hf(id*3u)-.5,hf(id*3u+1u)-.5,hf(id*3u+2u)-.5)+1e-4)*(1.6+2.4*hf(id+7u));" +
    "float d=hf(id*5u+11u)*.5;float k=clamp((uPrm.y-d)/.5,0.,1.);k=k*k*(3.-2.*k);" +
    "vec4 c=uM*vec4(mix(s,aP,k),1.);gl_Position=c;int li=int(max(aL,0.));vec4 L=uLob[li];" +
    "float g=L.w;float cek=step(18.5,aL);float dis=step(24.5,aL);float sz=mix(mix(mix(1.7+g*1.0,5.0+uPrm.w*3.0,robot),2.0+g*2.4,cek),3.2+g*5.0,dis)*uPrm.x/c.w;" +
    // uLob[0] beyin sınıflarında boş: çekirdek sahnesi kamera beynin içindeyken x = yakın solma uzaklığı, y = beyin noktası boy tavanı inişi; beyin sahnesinde 0, etkisiz
    "vec4 Z=uLob[0];float ic=(1.-cek)*step(1e-4,Z.x);float zf=max(Z.x,1e-3);float yak=mix(1.,smoothstep(zf*.4,zf,c.w),ic);" +
    "gl_PointSize=clamp(sz,1.,mix(mix(64.,14.,Z.y*(1.-cek)),10.,cek));" +
    "vec3 col=mix(L.rgb,vec3(.204,.78,.349),robot);float a=mix(mix(.4+.22*g,1.,robot),.55+.45*g,cek);" +
    "float sis=clamp(1.-(c.w-uPrm.z)*.45,.25,1.);vC=vec4(col*a*sis*yak*(.6+.4*k),1.);}";
  var FS_NOKTA = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;o=vec4(vC.rgb*(1.-r)*(1.-r),1.);}";
  var VS_HAT = "#version 300 es\nprecision highp float;in vec4 aP;uniform mat4 uM;out float vA;void main(){gl_Position=uM*vec4(aP.xyz,1.);vA=aP.w;}";
  var FS_HAT = "#version 300 es\nprecision mediump float;in float vA;uniform vec4 uC;out vec4 o;void main(){o=vec4(uC.rgb*vA*uC.a,1.);}";
  // renkli çizgi hattı: [x,y,z,alpha, r,g,b,a] · çekirdeğin halkaları, Kanca telleri, dış dünyanın kutuları (sahne/cekirdek); S.H2 yoksa çizilmez
  var VS_HAT2 = "#version 300 es\nprecision highp float;in vec4 aP;in vec4 aC;uniform mat4 uM;out vec4 vC;void main(){gl_Position=uM*vec4(aP.xyz,1.);vC=vec4(aC.rgb*aP.w*aC.a,1.);}";
  var FS_HAT2 = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){o=vC;}";
  var VS_ISIK = "#version 300 es\nprecision highp float;in vec4 aP;in vec4 aC;uniform mat4 uM;uniform vec4 uPrm;out vec4 vC;" +
    "void main(){vec4 c=uM*vec4(aP.xyz,1.);gl_Position=c;gl_PointSize=clamp(aP.w*uPrm.x/c.w,1.,128.);vC=aC;}";
  var FS_ISIK = "#version 300 es\nprecision mediump float;in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;float f=exp(-r*4.)+.35*(1.-r);o=vec4(vC.rgb*vC.a*f,1.);}";

  function gl2Cizici(tuval, S) {
    var gl = tuval.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) return null;
    function prog(vs, fs) {
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
    }
    var pN = prog(VS_NOKTA, FS_NOKTA), pH = prog(VS_HAT, FS_HAT), pI = prog(VS_ISIK, FS_ISIK), pH2 = prog(VS_HAT2, FS_HAT2);
    // nokta tamponu: beyin (lob ≥1) + robot (lob = -1)
    var nC = S.C ? S.C.length / 3 : 0, n = S.N + S.R.length / 3 + nC, veri = new Float32Array(n * 4);
    for (var i = 0; i < S.N; i++) { veri[i * 4] = S.P[i * 3]; veri[i * 4 + 1] = S.P[i * 3 + 1]; veri[i * 4 + 2] = S.P[i * 3 + 2]; veri[i * 4 + 3] = S.Lob[i]; }
    for (var j = 0; j < S.R.length / 3; j++) { var o = (S.N + j) * 4; veri[o] = S.R[j * 3]; veri[o + 1] = S.R[j * 3 + 1]; veri[o + 2] = S.R[j * 3 + 2]; veri[o + 3] = -1; }
    for (var q = 0; q < nC; q++) { var oq = (S.N + S.R.length / 3 + q) * 4; veri[oq] = S.C[q * 3]; veri[oq + 1] = S.C[q * 3 + 1]; veri[oq + 2] = S.C[q * 3 + 2]; veri[oq + 3] = S.CL[q]; }
    var vaoN = gl.createVertexArray(); gl.bindVertexArray(vaoN);
    var bN = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
    var lP = gl.getAttribLocation(pN, "aP"), lL = gl.getAttribLocation(pN, "aL");
    gl.enableVertexAttribArray(lP); gl.vertexAttribPointer(lP, 3, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(lL); gl.vertexAttribPointer(lL, 1, gl.FLOAT, false, 16, 12);
    var hat = hatVerisi(S), vaoH = gl.createVertexArray(); gl.bindVertexArray(vaoH);
    var bH = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bH); gl.bufferData(gl.ARRAY_BUFFER, hat, gl.STATIC_DRAW);
    var hP = gl.getAttribLocation(pH, "aP"); gl.enableVertexAttribArray(hP); gl.vertexAttribPointer(hP, 4, gl.FLOAT, false, 16, 0);
    var h2 = S.H2 && S.H2.length ? S.H2 : null, vaoH2 = null;
    if (h2) {
      vaoH2 = gl.createVertexArray(); gl.bindVertexArray(vaoH2);
      var bH2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bH2); gl.bufferData(gl.ARRAY_BUFFER, h2, gl.STATIC_DRAW);
      var h2P = gl.getAttribLocation(pH2, "aP"), h2C = gl.getAttribLocation(pH2, "aC");
      gl.enableVertexAttribArray(h2P); gl.vertexAttribPointer(h2P, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(h2C); gl.vertexAttribPointer(h2C, 4, gl.FLOAT, false, 32, 16);
    }
    var vaoI = gl.createVertexArray(); gl.bindVertexArray(vaoI);
    var bI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bI); gl.bufferData(gl.ARRAY_BUFFER, 4096 * 32, gl.DYNAMIC_DRAW);
    var iP = gl.getAttribLocation(pI, "aP"), iC = gl.getAttribLocation(pI, "aC");
    gl.enableVertexAttribArray(iP); gl.vertexAttribPointer(iP, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(iC); gl.vertexAttribPointer(iC, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
    var u = {
      nM: gl.getUniformLocation(pN, "uM"), nP: gl.getUniformLocation(pN, "uPrm"), nL: gl.getUniformLocation(pN, "uLob"),
      hM: gl.getUniformLocation(pH, "uM"), hC: gl.getUniformLocation(pH, "uC"),
      iM: gl.getUniformLocation(pI, "uM"), iP: gl.getUniformLocation(pI, "uPrm"), h2M: gl.getUniformLocation(pH2, "uM")
    };
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    return {
      ad: "WebGL2", nokta: n,
      ciz: function (M, prm, lob, isik, isikN, hatA) {
        gl.viewport(0, 0, tuval.width, tuval.height);
        gl.clearColor(0.016, 0.024, 0.047, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        if (hatA > 0) {
          gl.useProgram(pH); gl.uniformMatrix4fv(u.hM, false, M); gl.uniform4f(u.hC, 0.36, 0.62, 1.0, hatA);
          gl.bindVertexArray(vaoH); gl.drawArrays(gl.LINES, 0, hat.length / 4);
        }
        gl.useProgram(pN); gl.uniformMatrix4fv(u.nM, false, M); gl.uniform4fv(u.nP, prm); gl.uniform4fv(u.nL, lob);
        gl.bindVertexArray(vaoN); gl.drawArrays(gl.POINTS, 0, n);
        if (vaoH2) { gl.useProgram(pH2); gl.uniformMatrix4fv(u.h2M, false, M); gl.bindVertexArray(vaoH2); gl.drawArrays(gl.LINES, 0, h2.length / 8); }
        if (isikN > 0) {
          gl.useProgram(pI); gl.uniformMatrix4fv(u.iM, false, M); gl.uniform4fv(u.iP, prm);
          gl.bindVertexArray(vaoI); gl.bindBuffer(gl.ARRAY_BUFFER, bI); gl.bufferSubData(gl.ARRAY_BUFFER, 0, isik, 0, isikN * 8);
          gl.drawArrays(gl.POINTS, 0, isikN);
        }
        gl.bindVertexArray(null);
      }
    };
  }

  var WGSL = [
    "struct U{m:mat4x4<f32>,prm:vec4<f32>,vp:vec4<f32>,hc:vec4<f32>,lob:array<vec4<f32>,32>};",
    "@group(0)@binding(0) var<uniform> u:U;",
    "fn hs(xi:u32)->u32{var x=xi;x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}",
    "fn hf(x:u32)->f32{return f32(hs(x))/4294967295.0;}",
    "fn kose(v:u32)->vec2<f32>{var k=array<vec2<f32>,6>(vec2<f32>(-1.,-1.),vec2<f32>(1.,-1.),vec2<f32>(-1.,1.),vec2<f32>(-1.,1.),vec2<f32>(1.,-1.),vec2<f32>(1.,1.));return k[v];}",
    "struct O{@builtin(position) p:vec4<f32>,@location(0) c:vec4<f32>,@location(1) q:vec2<f32>};",
    "@vertex fn vN(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32,@location(0) a:vec4<f32>)->O{",
    " let robot=step(0.5,-a.w);",
    " let s=normalize(vec3(hf(id*3u)-.5,hf(id*3u+1u)-.5,hf(id*3u+2u)-.5)+vec3(1e-4))*(1.6+2.4*hf(id+7u));",
    " let d=hf(id*5u+11u)*.5;var k=clamp((u.prm.y-d)/.5,0.,1.);k=k*k*(3.-2.*k);",
    " var c=u.m*vec4(mix(s,a.xyz,k),1.);let L=u.lob[u32(max(a.w,0.))];let g=L.w;let cek=step(18.5,a.w);let dis=step(24.5,a.w);",
    " let Z=u.lob[0];let ic=(1.-cek)*step(1e-4,Z.x);let zf=max(Z.x,1e-3);let yak=mix(1.,smoothstep(zf*.4,zf,c.w),ic);",
    " let sz=clamp(mix(mix(mix(1.7+g*1.0,5.0+u.prm.w*3.0,robot),2.0+g*2.4,cek),3.2+g*5.0,dis)*u.prm.x/c.w,1.,mix(mix(64.,14.,Z.y*(1.-cek)),10.,cek));",
    " let q=kose(v);c=vec4(c.xy+q*sz/u.vp.xy*c.w,c.zw);",
    " let col=mix(L.rgb,vec3(.204,.78,.349),robot);let al=mix(mix(.4+.22*g,1.,robot),.55+.45*g,cek);let sis=clamp(1.-(c.w-u.prm.z)*.45,.25,1.);",
    " var o:O;o.p=c;o.c=vec4(col*al*sis*yak*(.6+.4*k),1.);o.q=q;return o;}",
    "@fragment fn fN(i:O)->@location(0) vec4<f32>{let r=dot(i.q,i.q);if(r>1.){discard;}return vec4(i.c.rgb*(1.-r)*(1.-r),1.);}",
    "@vertex fn vI(@builtin(vertex_index) v:u32,@location(0) a:vec4<f32>,@location(1) cc:vec4<f32>)->O{",
    " var c=u.m*vec4(a.xyz,1.);let sz=clamp(a.w*u.prm.x/c.w,1.,128.);let q=kose(v);c=vec4(c.xy+q*sz/u.vp.xy*c.w,c.zw);",
    " var o:O;o.p=c;o.c=cc;o.q=q;return o;}",
    "@fragment fn fI(i:O)->@location(0) vec4<f32>{let r=dot(i.q,i.q);if(r>1.){discard;}let f=exp(-r*4.)+.35*(1.-r);return vec4(i.c.rgb*i.c.a*f,1.);}",
    "struct OH{@builtin(position) p:vec4<f32>,@location(0) a:f32};",
    "@vertex fn vH(@location(0) a:vec4<f32>)->OH{var o:OH;o.p=u.m*vec4(a.xyz,1.);o.a=a.w;return o;}",
    "@fragment fn fH(i:OH)->@location(0) vec4<f32>{return vec4(u.hc.rgb*i.a*u.hc.a,1.);}",
    "struct OH2{@builtin(position) p:vec4<f32>,@location(0) c:vec4<f32>};",
    "@vertex fn vH2(@location(0) a:vec4<f32>,@location(1) cc:vec4<f32>)->OH2{var o:OH2;o.p=u.m*vec4(a.xyz,1.);o.c=vec4(cc.rgb*a.w*cc.a,1.);return o;}",
    "@fragment fn fH2(i:OH2)->@location(0) vec4<f32>{return i.c;}"
  ].join("\n");

  function gpuCizici(tuval, S) {
    if (!navigator.gpu) return Promise.resolve(null);
    return navigator.gpu.requestAdapter({ powerPreference: "high-performance" }).then(function (ad) {
      if (!ad) return null;
      return ad.requestDevice().then(function (dev) {
        var ctx = tuval.getContext("webgpu"); if (!ctx) return null;
        var bic = navigator.gpu.getPreferredCanvasFormat();
        ctx.configure({ device: dev, format: bic, alphaMode: "opaque" });
        var mod = dev.createShaderModule({ code: WGSL });
        var ek = { color: { srcFactor: "one", dstFactor: "one", operation: "add" }, alpha: { srcFactor: "one", dstFactor: "one", operation: "add" } };
        var hedef = [{ format: bic, blend: ek }];
        var bgl = dev.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }] });
        var lay = dev.createPipelineLayout({ bindGroupLayouts: [bgl] });
        function boru(vs, fs, buf, top) {
          return dev.createRenderPipeline({ layout: lay, vertex: { module: mod, entryPoint: vs, buffers: buf },
            fragment: { module: mod, entryPoint: fs, targets: hedef }, primitive: { topology: top } });
        }
        var pN = boru("vN", "fN", [{ arrayStride: 16, stepMode: "instance", attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }] }], "triangle-list");
        var pI = boru("vI", "fI", [{ arrayStride: 32, stepMode: "instance", attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }, { shaderLocation: 1, offset: 16, format: "float32x4" }] }], "triangle-list");
        var pH = boru("vH", "fH", [{ arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }] }], "line-list");
        var pH2 = boru("vH2", "fH2", [{ arrayStride: 32, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }, { shaderLocation: 1, offset: 16, format: "float32x4" }] }], "line-list");
        var nC = S.C ? S.C.length / 3 : 0, n = S.N + S.R.length / 3 + nC, veri = new Float32Array(n * 4);
        for (var i = 0; i < S.N; i++) { veri[i * 4] = S.P[i * 3]; veri[i * 4 + 1] = S.P[i * 3 + 1]; veri[i * 4 + 2] = S.P[i * 3 + 2]; veri[i * 4 + 3] = S.Lob[i]; }
        for (var j = 0; j < S.R.length / 3; j++) { var o = (S.N + j) * 4; veri[o] = S.R[j * 3]; veri[o + 1] = S.R[j * 3 + 1]; veri[o + 2] = S.R[j * 3 + 2]; veri[o + 3] = -1; }
    for (var q = 0; q < nC; q++) { var oq = (S.N + S.R.length / 3 + q) * 4; veri[oq] = S.C[q * 3]; veri[oq + 1] = S.C[q * 3 + 1]; veri[oq + 2] = S.C[q * 3 + 2]; veri[oq + 3] = S.CL[q]; }
        function tampon(d, k) { var b = dev.createBuffer({ size: Math.max(16, d.byteLength), usage: k | GPUBufferUsage.COPY_DST }); dev.queue.writeBuffer(b, 0, d); return b; }
        var bN = tampon(veri, GPUBufferUsage.VERTEX), hat = hatVerisi(S), bH = tampon(hat, GPUBufferUsage.VERTEX);
        var h2 = S.H2 && S.H2.length ? S.H2 : null, bH2 = h2 ? tampon(h2, GPUBufferUsage.VERTEX) : null;
        var bI = dev.createBuffer({ size: 4096 * 32, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
        var uB = dev.createBuffer({ size: 64 + 48 + 32 * 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
        var bg = dev.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: uB } }] });
        var uV = new Float32Array((64 + 48 + 32 * 16) / 4);
        return {
          ad: "WebGPU", nokta: n,
          ciz: function (M, prm, lob, isik, isikN, hatA) {
            uV.set(M, 0); uV.set(prm, 16); uV[20] = tuval.width; uV[21] = tuval.height; uV.set([0.36, 0.62, 1.0, hatA], 24); uV.set(lob, 28);
            dev.queue.writeBuffer(uB, 0, uV);
            if (isikN > 0) dev.queue.writeBuffer(bI, 0, isik, 0, isikN * 8);
            var enc = dev.createCommandEncoder();
            var pas = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: 0.016, g: 0.024, b: 0.047, a: 1 }, loadOp: "clear", storeOp: "store" }] });
            pas.setBindGroup(0, bg);
            if (hatA > 0 && hat.length) { pas.setPipeline(pH); pas.setVertexBuffer(0, bH); pas.draw(hat.length / 4); }
            pas.setPipeline(pN); pas.setVertexBuffer(0, bN); pas.draw(6, n);
            if (bH2) { pas.setPipeline(pH2); pas.setVertexBuffer(0, bH2); pas.draw(h2.length / 8); }
            if (isikN > 0) { pas.setPipeline(pI); pas.setVertexBuffer(0, bI); pas.draw(6, isikN); }
            pas.end(); dev.queue.submit([enc.finish()]);
          }
        };
      });
    }).catch(function () { return null; });
  }

  function hatVerisi(S) {
    var a = [], p = [0, 0, 0], q = [0, 0, 0], ADIM = 24;
    S.hatlar.forEach(function (h) {
      for (var i = 0; i < ADIM; i++) {
        egri(h.a, h.b, i / ADIM, p); egri(h.a, h.b, (i + 1) / ADIM, q);
        var f = Math.sin(Math.PI * (i + 0.5) / ADIM);
        a.push(p[0], p[1], p[2], 0.3 + 0.7 * f, q[0], q[1], q[2], 0.3 + 0.7 * f);
      }
    });
    return new Float32Array(a);
  }

  /* ---------- akış ---------- */
  function basla() {
    var tuval = $("#sb-tuval"), hud = $("#sb-hud");
    durumYaz("yukleniyor");
    Promise.all([
      al("/robots/hareket.json").catch(function () { return null; }),
      al("/robots/anlik.json").catch(function () { return null; }),
      al(KOK + "kadro.json").catch(function () { return null; }),
      al(KOK + "odul.json").catch(function () { return null; })
    ]).then(function (v) {
      var veri = { hareket: v[0], anlik: v[1], kadro: v[2], odul: v[3], tam: null };
      if (!veri.hareket) { durumYaz("okunamadi"); metinYedek(veri); return; }
      var S = sahneKur(veri);
      window.__sahneBeyin = { S: S, veri: veri, olcum: { kare: 0 } };
      hudKur(veri, S);
      var zorla = Q.get("gl");
      // WebGPU isteği bazı tarayıcılarda cevapsız kalabiliyor: 1,5 sn içinde hazır değilse WebGL2 (tuval yenisiyle değişir)
      var gpu = zorla === "webgl2" ? Promise.resolve(null) : Promise.race([gpuCizici(tuval, S), new Promise(function (r) { setTimeout(function () { r("sure"); }, 1500); })]);
      return gpu.then(function (c) {
        if (c === "sure") { c = null; var yeni = tuval.cloneNode(false); tuval.parentNode.replaceChild(yeni, tuval); tuval = yeni; }
        if (!c && zorla !== "webgpu") { try { c = gl2Cizici(tuval, S); } catch (e) { console.error("sahne-beyin webgl2", e); c = null; } }
        if (!c) { metinYedek(veri); $("#sb-yok").hidden = false; return; }
        motor(tuval, c, S, veri);
      });
    });
  }

  function durumYaz(hal, iso) {
    var d = $("#sb-durum"), y = $("#sb-durum-y");
    d.setAttribute("data-hal", hal);
    y.textContent = hal === "yukleniyor" ? T.yukleniyor : hal === "okunamadi" ? T.okunamadi : (hal === "canli" ? T.canli : T.durdu) + once(iso);
  }
  function akisHali(veri) {
    var sy = veri.hareket && veri.hareket.son_yazim;
    if (!sy) return ["okunamadi", null];
    return [(Date.now() - Date.parse(sy)) / 60000 <= DURDU_DK ? "canli" : "durdu", sy];
  }

  function hudKur(veri, S) {
    var h = akisHali(veri); durumYaz(h[0], h[1]);
    if (HAREKET_AZ) metinYedek(veri);
    $("#sb-alt").textContent = S.oran > 1 ? T.altK(S.oran) : T.alt2;
    $("#sb-birim").textContent = T.alt;
    $("#sb-bag").textContent = T.bag(sayi(S.dugumler.length), sayi(S.hatlar.length));
    // lejant: büyükten küçüğe
    var lj = $("#sb-lejant"); lj.textContent = "";
    S.loblar.slice().sort(function (a, b) { return b.n - a.n; }).forEach(function (l) {
      var li = document.createElement("li"), i = document.createElement("i"), s = document.createElement("span"), b = document.createElement("b");
      var c = RENK[l.h]; i.style.background = "rgb(" + c.map(function (x) { return Math.round(x * 255); }).join(",") + ")";
      s.textContent = SINIF[l.h][DIL === "en" ? 1 : 0]; b.textContent = sayi(l.n);
      li.appendChild(i); li.appendChild(s); li.appendChild(b); lj.appendChild(li);
    });
    // onay kapısı: son insan satırı
    var insan = ((veri.hareket && veri.hareket.son) || []).filter(function (s) { return s.robot === "insan"; })[0];
    $("#sb-kapi-son").textContent = insan ? T.kapiSon + once(insan.zaman) : "";
    // MONEY IN: tek kaynak gelir defteri satırı
    var od = veri.odul, para = $("#sb-para");
    var n = od && typeof od.satir === "number" ? od.satir : null;
    para.setAttribute("data-yandi", n > 0 ? "1" : "0");
    $("#sb-para-y").textContent = n == null ? T.paraOkunamadi : n > 0 ? T.paraVar(n) : T.paraYok;
    // anlık
    var an = veri.anlik;
    if (an) {
      var kos = an.kosan || {}, k = (kos.ust_oturum || 0) + (kos.alt_ajan || 0) + (kos.denetci || 0) + (kos.robot || 0) + (kos.is_akisi || 0);
      var c = S.olaylar.reduce(function (s, o) { return s + o.n; }, 0);
      $("#sb-son60").textContent = T.son60(sayi(c), sayi(k));
    }
    // robot listesi (erişilebilir eşdeğer)
    var ul = $("#sb-liste"); ul.textContent = "";
    S.dugumler.forEach(function (d) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.textContent = d.ad; b.addEventListener("click", function () { kartAc(d); });
      li.appendChild(b); ul.appendChild(li);
    });
    $("#sb-liste-b").textContent = T.liste + " · " + S.dugumler.length;
    if (Q.get("rol") && !rolAcildi) { var rd = S.dugumler.filter(function (x) { return x.k === Q.get("rol"); })[0]; if (rd) { rolAcildi = true; document.documentElement.classList.add("rol"); kartAc(rd); } }
    // kaynaklar
    var kz = $("#sb-kaynak"); kz.textContent = "";
    [["/robots/hareket.json", veri.hareket && veri.hareket.simdi], ["/robots/anlik.json", veri.anlik && veri.anlik.simdi],
      [KOK + "kadro.json", veri.kadro && (veri.kadro.kaynak_olcum || [])[0]], [KOK + "odul.json", veri.odul && veri.odul.olcum]].forEach(function (k) {
      var li = document.createElement("li"), a = document.createElement("a"); a.href = k[0]; a.textContent = k[0];
      li.appendChild(a); li.appendChild(document.createTextNode(" · " + (k[1] ? tarih(k[1]) : "—"))); kz.appendChild(li);
    });
  }

  function metinYedek(veri) {
    var g7 = (veri.hareket && veri.hareket.sinif && veri.hareket.sinif.g7) || {};
    var t = 0; for (var h in g7) t += g7[h];
    $("#sb-sayi").textContent = veri.hareket ? sayi(t) : "—";
  }

  var rolAcildi = false, ilkCizim = false;
  var kartDugum = null;
  function kartAc(d) {
    kartDugum = d;
    var k = $("#sb-kart"); k.hidden = false;
    $("#sb-kart-ad").textContent = d.ad;
    $("#sb-kart-kosu").textContent = d.kosu != null ? T.kosu(sayi(d.kosu)) : "";
    var c = d.canli, sh = $("#sb-kart-canli");
    if (c) sh.textContent = T.sonHareket + " · " + once(c.zaman) + " · " + c.metin + (c.sonuc ? " · " + (T.durum[c.sonuc] || c.sonuc) : "");
    else sh.textContent = T.canliYok;
    var ks = $("#sb-kart-kosu-son");
    ks.textContent = d.son && d.son.tarih ? T.sonKosu + " · " + tarih(d.son.tarih) + " · " + (T.durum[d.son.durum] || d.son.durum || "") + (d.son.baslik ? " · " + d.son.baslik : "") : "";
    var a = $("#sb-kart-iz");
    if (d.log) { a.hidden = false; a.href = d.log; a.querySelector("span").textContent = d.log; } else a.hidden = true;
    d.nabiz = 1; if (window.__sahneUyan) window.__sahneUyan();
    if (!document.documentElement.classList.contains("gom")) $("#sb-kart-kapat").focus({ preventScroll: true });   // gömülüyken üst sayfanın odağını çalma
  }
  function kartKapat() { $("#sb-kart").hidden = true; kartDugum = null; }
  var CEKIRDEK_DUGUM = { k: "cekirdek", ad: "Reader Core · Çekirdek", cekirdek: true, nabiz: 0, p: [0, 0.05, 0] };
  function cekirdekKartAc() {
    kartDugum = CEKIRDEK_DUGUM;
    var k = $("#sb-kart"); k.hidden = false;
    $("#sb-kart-ad").textContent = CEKIRDEK_DUGUM.ad;
    $("#sb-kart-kosu").textContent = DIL === "en" ? "Recla's rulebook and source memory, at the centre of the brain" : "Recla'nın kural kitabı ve bilgi hafızası; beynin tam ortasında";
    $("#sb-kart-canli").textContent = DIL === "en"
      ? "Reader Core Essence (5) · operating rules (9) · 491 Source Trace Modules (one read) · reader ring · hook shell · seal record. Only The Reader writes, only by saying \"Lockrule\"."
      : "Reader Core Essence (5 madde) · işleyiş kuralları (9) · 491 Kaynak İzi Modülü (1 okundu) · okuyucu halka · Kanca kabuğu · Mühür kaydı. Yalnız The Reader yazar, yalnız \"Lockrule\" diyerek.";
    $("#sb-kart-kosu-son").textContent = (DIL === "en" ? "Source trace: " : "Kaynak İzi: ") + "AI Agent Skills 00-ALTYAZI-yerel.vtt:88 — \"always true, always valid\" · " + (DIL === "en" ? "Today: draft, not installed." : "Bugün: taslak, kurulu değil.");
    var a = $("#sb-kart-iz"); a.hidden = false; a.href = "/sahne/cekirdek/"; a.querySelector("span").textContent = "/sahne/cekirdek";
    if (window.__sahneUyan) window.__sahneUyan();
    if (!document.documentElement.classList.contains("gom")) $("#sb-kart-kapat").focus({ preventScroll: true });
  }

  function motor(tuval, C, S, veri) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, boyutOldu = false;
    function uzakTaban() { var a = W / Math.max(1, H); return a < 0.8 ? 5.0 : 3.2; }
    function boyut() {
      var r = tuval.getBoundingClientRect(); W = r.width; H = r.height; if (giris >= 1 && !boyutOldu) { hedefUzak = uzak = uzakTaban(); } boyutOldu = true;
      tuval.width = Math.max(1, Math.round(W * dpr)); tuval.height = Math.max(1, Math.round(H * dpr)); uyan();
    }
    $("#sb-cizici").textContent = T.cizici + C.ad + " · " + sayi(C.nokta) + T.nokta;
    document.documentElement.setAttribute("data-cizici", C.ad);
    // kamera
    var yaw = 1.32, pitch = 0.1, uzak = 3.6, hedefYaw = yaw, hedefPitch = pitch, hedefUzak = uzak;
    var giris = HAREKET_AZ ? 1 : 0, girisSure = 1.6, girisBas = performance.now();
    var lob = new Float32Array(32 * 4);
    S.loblar.forEach(function (l) { var i = sinifNo(l.h), c = RENK[l.h]; lob[i * 4] = c[0]; lob[i * 4 + 1] = c[1]; lob[i * 4 + 2] = c[2]; });
    // Reader Core lobları (19-24): altın çekirdek · Essence · modül · Kanca · okuyucu/yanık modül · halka; w = sabit parıltı
    [[1, 0.77, 0.24, 1.0], [1, 0.60, 0.0, 1.0], [0.36, 0.62, 1.0, 0.32], [1, 0.27, 0.23, 0.42], [0.62, 0.82, 1.0, 1.0], [1, 0.82, 0.5, 0.85]].forEach(function (c, i) { var o = (19 + i) * 4; lob[o] = c[0]; lob[o + 1] = c[1]; lob[o + 2] = c[2]; lob[o + 3] = c[3]; });
    var parilti = new Float32Array(19), isik = new Float32Array(4096 * 8), M = null;
    // tekrar: son 60 dakika, TEKRAR_SN saniyede; olay zamanı ekranda saatle yazılır
    var olaylar = S.olaylar, oi = 0, tekrarBas = -1, canliKuyruk = [], darbeler = [];
    var pencereBas = S.simdi - 3600000;
    var tekrarY = $("#sb-tekrar-y"), tekrarCubuk = $("#sb-tekrar-c"), tekrarDugme = $("#sb-tekrar-d");
    if (!olaylar.length) tekrarY.textContent = T.tekrarYok;
    if (HAREKET_AZ) {
      // durağan: son 60 dakikanın sınıf toplamı parıltı olarak tek karede
      var top = {}; olaylar.forEach(function (o) { top[o.h] = (top[o.h] || 0) + o.n; });
      var mx = Math.max.apply(null, Object.keys(top).map(function (h) { return top[h]; }).concat([1]));
      Object.keys(top).forEach(function (h) { parilti[sinifNo(h)] = 0.15 + 0.6 * top[h] / mx; });
      if (olaylar.length) tekrarY.textContent = T.tekrarAz;
      tekrarDugme.hidden = !olaylar.length;
    }
    function tekrarBaslat() { if (!olaylar.length) return; oi = 0; tekrarBas = performance.now(); tekrarDugme.hidden = true; uyan(); }
    tekrarDugme.textContent = T.dugme;
    tekrarDugme.addEventListener("click", function () { HAREKET_AZ = false; tekrarBaslat(); });

    function darbe(o, gecikme) {
      var lb = S.lobBul[o.h]; if (!lb) return;
      var a = o.kapi ? S.KAPI_P : o.dg.p;
      var adet = Math.min(6, Math.max(1, Math.ceil(Math.log2(1 + o.n))));
      for (var i = 0; i < adet; i++) darbeler.push({ a: a, b: lb.merkez, t0: performance.now() + (gecikme || 0) + i * 90, sure: 1100 + 200 * Math.random(), h: o.h, dg: o.dg, kapi: o.kapi, vardi: false });
      if (o.dg) o.dg.nabiz = Math.min(1, o.dg.nabiz + 0.6);
      if (o.dg && o.satir) o.dg.canli = { zaman: o.satir.zaman, metin: (DIL === "en" ? o.satir.en : o.satir.tr) || o.satir.etiket, sonuc: o.satir.sonuc };
      else if (o.dg && (!o.dg.canli || Date.parse(o.dg.canli.zaman) < o.t)) o.dg.canli = { zaman: new Date(o.t).toISOString(), metin: o.n + " × " + SINIF[o.h][DIL === "en" ? 1 : 0], sonuc: null };
      if (o.kapi) kapiNabiz = 1;
    }
    var kapiNabiz = 0;
    // son 60 dakikadaki son hareketi düğümlere baştan yaz (tekrar oynamasa da kartta görünür)
    olaylar.forEach(function (o) {
      if (!o.dg) return;
      if (o.satir) o.dg.canli = { zaman: o.satir.zaman, metin: (DIL === "en" ? o.satir.en : o.satir.tr) || o.satir.etiket, sonuc: o.satir.sonuc };
      else if (!o.dg.canli || Date.parse(o.dg.canli.zaman) <= o.t) o.dg.canli = { zaman: new Date(o.t).toISOString(), metin: o.n + " × " + SINIF[o.h][DIL === "en" ? 1 : 0], sonuc: null };
    });

    // etkileşim: sürükle döndür · iki parmak yakınlaş · dokun seç
    var imler = {}, basX = 0, basY = 0, suruklendi = false;
    tuval.addEventListener("pointerdown", function (e) {
      tuval.setPointerCapture(e.pointerId); imler[e.pointerId] = [e.clientX, e.clientY]; basX = e.clientX; basY = e.clientY; suruklendi = false;
    });
    tuval.addEventListener("pointermove", function (e) {
      var p = imler[e.pointerId]; if (!p) return;
      var ids = Object.keys(imler);
      if (ids.length === 2) {
        var o = imler[ids[0] == e.pointerId ? ids[1] : ids[0]];
        var d0 = Math.hypot(p[0] - o[0], p[1] - o[1]), d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
        hedefUzak = Math.min(6, Math.max(1.6, hedefUzak * d0 / Math.max(1, d1)));
      } else {
        hedefYaw -= (e.clientX - p[0]) * 0.006; hedefPitch = Math.max(-0.9, Math.min(1.1, hedefPitch + (e.clientY - p[1]) * 0.004));
      }
      if (Math.hypot(e.clientX - basX, e.clientY - basY) > 6) suruklendi = true;
      p[0] = e.clientX; p[1] = e.clientY; giris = 1; uyan();
    });
    function birak(e) {
      if (imler[e.pointerId] && !suruklendi && Object.keys(imler).length === 1) sec(e.clientX, e.clientY);
      delete imler[e.pointerId];
    }
    tuval.addEventListener("pointerup", birak); tuval.addEventListener("pointercancel", function (e) { delete imler[e.pointerId]; });
    tuval.addEventListener("wheel", function (e) { e.preventDefault(); hedefUzak = Math.min(6, Math.max(1.6, hedefUzak * (1 + e.deltaY * 0.001))); uyan(); }, { passive: false });
    function sec(x, y) {
      if (!M) return;
      var r = tuval.getBoundingClientRect(), en = null, enD = 30;
      if (S.CEKIRDEK) { var c0 = yansit(M, S.CEKIRDEK.p); if (c0[3] > 0) { var csx = r.left + (c0[0] / c0[3] * 0.5 + 0.5) * W, csy = r.top + (1 - (c0[1] / c0[3] * 0.5 + 0.5)) * H; if (Math.hypot(csx - x, csy - y) < 28) { cekirdekKartAc(); return; } } }
      S.dugumler.forEach(function (d) {
        var c = yansit(M, d.p); if (c[3] <= 0) return;
        var sx = r.left + (c[0] / c[3] * 0.5 + 0.5) * W, sy = r.top + (1 - (c[1] / c[3] * 0.5 + 0.5)) * H;
        var dd = Math.hypot(sx - x, sy - y); if (dd < enD) { enD = dd; en = d; }
      });
      if (en) kartAc(en); else kartKapat();
    }
    $("#sb-kart-kapat").addEventListener("click", kartKapat);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") kartKapat(); });

    // döngü: yalnız iş varken kare çizer (giriş · darbe · parıltı sönümü · kamera yaklaşması · seçili nabız)
    var calisiyor = false, gorunur = true, sonT = performance.now(), kareler = [], olcum = window.__sahneBeyin.olcum;
    function uyan() { if (!calisiyor && gorunur) { calisiyor = true; sonT = performance.now(); requestAnimationFrame(kare); } }
    window.__sahneUyan = uyan;
    function kare(simdi) {
      var dt = Math.min(0.05, (simdi - sonT) / 1000); sonT = simdi;
      kareler.push(simdi); if (kareler.length > 120) kareler.shift(); olcum.kare++;
      if (kareler.length > 10) olcum.fps = Math.round((kareler.length - 1) * 1000 / (kareler[kareler.length - 1] - kareler[0]));
      var is = false;
      // giriş: noktalar yıldız alanından beyne toplanır, kamera yaklaşır, sayı sayılır
      if (giris < 1) {
        giris = Math.min(1, (simdi - girisBas) / 1000 / girisSure); is = true;
        var e = 1 - Math.pow(1 - giris, 3);
        yaw = 1.32 + (1 - e) * 2.6; uzak = uzakTaban() * (1 + (1 - e) * 0.9); hedefPitch = pitch = 0.1 + (1 - e) * 0.5; hedefYaw = yaw; hedefUzak = uzak;
        $("#sb-sayi").textContent = sayi(Math.round(S.toplam * e));
        if (giris >= 1) { $("#sb-sayi").textContent = sayi(S.toplam); if (!HAREKET_AZ) tekrarBaslat(); }
      }
      yaw += (hedefYaw - yaw) * Math.min(1, dt * 10); pitch += (hedefPitch - pitch) * Math.min(1, dt * 10); uzak += (hedefUzak - uzak) * Math.min(1, dt * 8);
      if (Math.abs(hedefYaw - yaw) + Math.abs(hedefPitch - pitch) + Math.abs(hedefUzak - uzak) > 1e-3) is = true;
      // tekrar ilerlemesi
      if (tekrarBas >= 0) {
        var ilerleme = Math.min(1, (simdi - tekrarBas) / 1000 / TEKRAR_SN), anT = pencereBas + ilerleme * 3600000;
        while (oi < olaylar.length && olaylar[oi].t <= anT) darbe(olaylar[oi++], 0);
        tekrarY.textContent = T.tekrar(saat(new Date(anT).toISOString()));
        tekrarCubuk.style.transform = "scaleX(" + ilerleme + ")";
        if (ilerleme >= 1) { while (oi < olaylar.length) darbe(olaylar[oi++], 0); tekrarBas = -1; tekrarY.textContent = T.tekrarBitti; tekrarDugme.hidden = false; }
        is = true;
      }
      while (canliKuyruk.length && canliKuyruk[0].zaman <= simdi) { darbe(canliKuyruk.shift().o, 0); }
      if (canliKuyruk.length) is = true;
      // ışıklar
      var nI = 0, p = [0, 0, 0];
      function koy(x, y, z, sz, r, g, b, a) { if (nI >= 4096) return; var o = nI * 8; isik[o] = x; isik[o + 1] = y; isik[o + 2] = z; isik[o + 3] = sz; isik[o + 4] = r; isik[o + 5] = g; isik[o + 6] = b; isik[o + 7] = a; nI++; }
      for (var i = darbeler.length - 1; i >= 0; i--) {
        var d = darbeler[i], t = (simdi - d.t0) / d.sure;
        if (t < 0) { is = true; continue; }
        if (t >= 1) { if (!d.vardi) { var k = sinifNo(d.h); parilti[k] = Math.min(0.7, parilti[k] + 0.2); } darbeler.splice(i, 1); continue; }
        is = true; var c = d.kapi ? [1, 0.85, 0.5] : RENK[d.h];
        for (var s = 0; s < 7; s++) {
          var tt = t - s * 0.035; if (tt < 0) break;
          egri(d.a, d.b, tt, p); koy(p[0], p[1], p[2], (s ? 7 : 13) * (1 - s / 8), c[0], c[1], c[2], s ? 0.55 * (1 - s / 7) : 1.0);
        }
      }
      for (var h = 0; h < 19; h++) {
        if (parilti[h] > 0.002) {
          if (!HAREKET_AZ) { parilti[h] *= Math.exp(-dt * 0.9); is = true; }
          var lb = S.lobBul["H" + h]; if (lb) { var cc = RENK["H" + h]; koy(lb.merkez[0], lb.merkez[1], lb.merkez[2], 80 * parilti[h], cc[0], cc[1], cc[2], 0.12 * parilti[h]); }
        } else parilti[h] = 0;
        lob[h * 4 + 3] = parilti[h];
      }
      // düğüm haleleri: lider beyaz, robotlar yeşil; nabız gerçek darbeyle gelir ve söner
      S.dugumler.forEach(function (d) {
        var n = d.nabiz, sec = d === kartDugum;
        if (n > 0.002) { if (!HAREKET_AZ || !sec) d.nabiz *= Math.exp(-dt * 1.6); is = true; } else d.nabiz = 0;
        var c = d.lider ? [0.9, 0.95, 1] : YESIL;
        koy(d.p[0], d.p[1], d.p[2], (d.lider ? 30 : 20) + 34 * n + (sec ? 18 : 0), c[0], c[1], c[2], 0.35 + 0.65 * n + (sec ? 0.4 : 0));
      });
      // onay kapısı halkası
      if (kapiNabiz > 0.002) { kapiNabiz *= Math.exp(-dt * 1.2); is = true; } else kapiNabiz = 0;
      for (var a = 0; a < 56; a++) {
        var aa = a / 56 * Math.PI * 2;
        koy(S.KAPI_P[0] + Math.cos(aa) * 0.3, S.KAPI_P[1], S.KAPI_P[2] + Math.sin(aa) * 0.3, 8 + 8 * kapiNabiz, 1, 0.82, 0.5, 0.6 + 0.4 * kapiNabiz);
      }
      // MONEY IN çekirdeği: yalnız gelir defterinde satır varken yanar; yoksa sönük halka
      var yandi = veri.odul && veri.odul.satir > 0;
      if (yandi) koy(0, 0.05, 0, 90, ALTIN[0], ALTIN[1], ALTIN[2], 0.9);
      else for (var b = 0; b < 24; b++) { var bb = b / 24 * Math.PI * 2; koy(Math.cos(bb) * 0.09, 0.05 + Math.sin(bb) * 0.09, 0, 4, ALTIN[0], ALTIN[1], ALTIN[2], 0.22); }
      // Reader Core: sıcak ışıltı + okuyucu kafası
      if (S.CEKIRDEK) {
        var cp = S.CEKIRDEK.p, secC = kartDugum === CEKIRDEK_DUGUM; koy(cp[0], cp[1], cp[2], 24 + (secC ? 14 : 0), 1, 0.9, 0.62, 0.45 + (secC ? 0.3 : 0));
        var ka = simdi * 0.0009; koy(cp[0] + Math.cos(ka) * 0.069, cp[1] + Math.sin(ka) * 0.069 * Math.sin(0.35), cp[2] + Math.sin(ka) * 0.069 * Math.cos(0.35), 9, 0.62, 0.82, 1, 0.9);
      }

      var asp = W / Math.max(1, H), fov = asp < 0.8 ? 0.95 : 0.7;
      var goz = [Math.sin(yaw) * Math.cos(pitch) * uzak, 0.05 + Math.sin(pitch) * uzak, Math.cos(yaw) * Math.cos(pitch) * uzak];
      M = carp(perspektif(fov, asp, 0.05, 40), bak(goz, [0, asp < 0.8 ? 0.06 : -0.12, 0], [0, 1, 0]));
      if (W >= 992) { var kx = 0.3; M[0] += kx * M[3]; M[4] += kx * M[7]; M[8] += kx * M[11]; M[12] += kx * M[15]; }
      var hatA = 0.16 + 0.10 * Math.min(1, darbeler.length / 10);
      C.ciz(new Float32Array(M), new Float32Array([Math.min(W, H) * dpr / 400 * (asp < 0.8 ? 1.9 : 1.1) * (GOM ? 1.7 : 1), giris, uzak, kartDugum ? 1 : 0]), lob, isik, nI, hatA);
      if (!ilkCizim) { ilkCizim = true; document.documentElement.classList.add("cizildi"); }   // gömülü kip: ön kare (üst sayfa) bu karede yerini canlı tuvale bırakır
      olcum.is = { darbe: darbeler.length, kuyruk: canliKuyruk.length, giris: giris, tekrar: tekrarBas >= 0, parilti: Math.max.apply(null, parilti), kamera: Math.abs(hedefYaw - yaw) + Math.abs(hedefPitch - pitch) + Math.abs(hedefUzak - uzak), nabiz: S.dugumler.reduce(function (m, d) { return Math.max(m, d.nabiz); }, 0), kapi: kapiNabiz };
      if (is && gorunur) requestAnimationFrame(kare);
      else if (giris < 1) { girisBas = -1e9; requestAnimationFrame(kare); }
      else { calisiyor = false; olcum.dinlenme = (olcum.dinlenme || 0) + 1; }
    }

    // ekran dışı / sekme gizli: dur
    document.addEventListener("visibilitychange", function () { gorunur = !document.hidden; if (gorunur) uyan(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (g) { gorunur = g[0].isIntersecting && !document.hidden; if (gorunur) uyan(); }).observe(tuval);
    window.addEventListener("resize", boyut);
    boyut();

    // canlı: her dakika yeni satır; yeni dakika sayımları gerçek zamanında (son dakikaya yayılarak) yanar
    var sonDk = olaylar.reduce(function (m, o) { return Math.max(m, o.t); }, 0);
    setInterval(function () {
      if (document.hidden) return;
      Promise.all([al("/robots/anlik.json").catch(function () { return null; }), al("/robots/hareket.json").catch(function () { return null; }), al(KOK + "odul.json").catch(function () { return null; })]).then(function (v) {
        if (v[2]) { veri.odul = v[2]; var n = typeof v[2].satir === "number" ? v[2].satir : null; $("#sb-para").setAttribute("data-yandi", n > 0 ? "1" : "0"); $("#sb-para-y").textContent = n == null ? T.paraOkunamadi : n > 0 ? T.paraVar(n) : T.paraYok; if (n > 0) uyan(); }
        if (v[1]) { veri.hareket = v[1]; var h = akisHali(veri); durumYaz(h[0], h[1]); }
        if (!v[0] || HAREKET_AZ) return;
        var yeni = [];
        (v[0].dakika || []).forEach(function (d) {
          var t = Date.parse(d[0]); if (!(t > sonDk)) return;
          var dg = S.canliDugum(d[2]); if (!dg || !S.lobBul[d[1]]) return;
          yeni.push({ t: t, dg: dg, h: d[1], n: d[3] | 0, kapi: false });
        });
        if (!yeni.length) return;
        sonDk = yeni.reduce(function (m, o) { return Math.max(m, o.t); }, sonDk);
        var simdi = performance.now();
        yeni.forEach(function (o, i) { canliKuyruk.push({ zaman: simdi + i * (YOKLA_MS * 0.8 / yeni.length), o: o }); });
        uyan();
      });
    }, YOKLA_MS);

    // robot başına son hareket (tembel; 160 KB)
    setTimeout(function () {
      al("/robots/hareket-tam.json").then(function (t) {
        veri.tam = t;
        (t.son || []).slice().reverse().forEach(function (s) {
          var d = s.robot !== "insan" && S.canliDugum(s.robot); if (!d) return;
          if (!d.canli || Date.parse(d.canli.zaman) <= Date.parse(s.zaman)) d.canli = { zaman: s.zaman, metin: (DIL === "en" ? s.en : s.tr) || s.etiket, sonuc: s.sonuc };
        });
        ((t.ajan && t.ajan.son) || []).forEach(function (a) {
          var d = S.canliDugum(a.rol); if (!d) return;
          if (!d.canli || Date.parse(d.canli.zaman) < Date.parse(a.zaman)) d.canli = { zaman: a.zaman, metin: a.adim + (DIL === "en" ? " tool steps" : " araç adımı"), sonuc: a.sonuc };
        });
        if (kartDugum) kartAc(kartDugum);
      }).catch(function () {});
    }, 2500);
  }

  // Paylaşılan parçalar: başka sahneler (sahne/cekirdek) aynı biçim formülünü, veri yükleyicisini ve çizicileri kullanır; kopya yok
  window.ReclaBeyin = { al: al, rnd: rnd, RENK: RENK, SINIF: SINIF, YESIL: YESIL, ALTIN: ALTIN, KOK: KOK, DIL: DIL, HAREKET_AZ: HAREKET_AZ,
    beyinNoktasi: beyinNoktasi, sahneKur: sahneKur, gl2Cizici: gl2Cizici, gpuCizici: gpuCizici, hatVerisi: hatVerisi,
    perspektif: perspektif, bak: bak, carp: carp, yansit: yansit, egri: egri, sayi: sayi, sinifNo: sinifNo, tarih: tarih, once: once, LOB_SAYISI: 32 };
  // beyin sayfası: tuvali varsa kendi başlar; başka sayfa yalnız parçaları alır
  if (document.getElementById("sb-tuval")) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", basla); else basla(); }
})();
