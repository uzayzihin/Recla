/* Kalem portresi · feyz: Larva Labs, "Autoglyphs" (2019; tek tohumdan deterministik çizgi glifi) · https://larvalabs.com/autoglyphs
   Autoglyphs: her glif tek bir sayıdan kurallı biçimde çizilir; aynı sayı her yerde aynı glifi verir.
   Burada her portre /assets/sahne-fabrika/hat.json'daki tek kalemin kendi alanlarından çizilir; yazı yok, hareket yok.
     hücre dizilişi = kalemin kimliğinden türeyen tohum (anlam taşımaz, imza) · tür = hücredeki im · kampüs = simetri (dikey ayna · dörtlü dönme)
     durum = mürekkep yoğunluğu · huni adımı = renk · sıra = alt kenar çentiği · dalga = sol kenar noktaları
     yürütme = sağ üst kareler · bağ = sağ kenarda karşı kalemin yerine çentik · iz_kalkti = kesikli çerçeve
   Kullanım: var P = kzKalemPortre.hazirla(H); kzKalemPortre.ciz(canvas, P, kalemNo, px) */
(function () {
  var HUNI_RENK = ["106,166,255", "232,176,75", "95,211,154", "199,139,255", "255,138,92", "79,209,217", "163,177,198", "242,211,107"];
  function h32(s, t) { var h = 2166136261 ^ t; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function prng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function hazirla(H) {
    var ix = {}; H.alanlar.forEach(function (a, j) { ix[a] = j; });
    var bag = {}; H.bag.forEach(function (p) { (bag[p[0]] = bag[p[0]] || []).push(p[1]); (bag[p[1]] = bag[p[1]] || []).push(p[0]); });
    return { H: H, ix: ix, bag: bag, enSira: Math.max.apply(null, H.kalem.map(function (k) { return k[ix.sira]; })), onbellek: {} };
  }

  function im(g, tur, x, y, r) {
    g.beginPath();
    switch (tur) {
      case 0: g.arc(x, y, r, 0, 7); g.stroke(); break;                                                              /* robot */
      case 1: g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); break;    /* tool */
      case 2: g.moveTo(x - r, y + r); g.lineTo(x + r, y - r); g.stroke(); break;                                    /* skill */
      case 3: [-0.4, 0.4].forEach(function (o) { g.moveTo(x + o * r, y - r); g.lineTo(x + o * r, y + r); g.moveTo(x - r, y + o * r); g.lineTo(x + r, y + o * r); }); g.stroke(); break; /* engine */
      case 4: g.arc(x, y, r, 0.3, Math.PI * 1.75); g.stroke(); break;                                               /* loop */
      case 5: g.strokeRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); break;                                    /* system */
      case 6: g.moveTo(x - r, y); g.lineTo(x + r, y); g.stroke(); break;                                            /* workflow */
      case 7: [[0, -0.6], [-0.6, 0.45], [0.6, 0.45]].forEach(function (p) { g.moveTo(x + p[0] * r + r * 0.32, y + p[1] * r); g.arc(x + p[0] * r, y + p[1] * r, r * 0.32, 0, 7); }); g.fill(); break; /* swarm */
      default: g.setLineDash([2, 2]); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); g.setLineDash([]); /* belirsiz */
    }
  }

  /* bir kez çizer (kalem · boyut başına önbellek), sonra kopyalar: vitrin yeniden çizilince glif yeniden hesaplanmaz */
  function kaynak(P, i, px, d) {
    var an = i + ":" + px + ":" + d; if (P.onbellek[an]) return P.onbellek[an];
    var H = P.H, ix = P.ix, k = H.kalem[i], A = {}; H.alanlar.forEach(function (a, j) { A[a] = k[j]; });
    var cv = document.createElement("canvas"); cv.width = cv.height = px * d; var g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0);
    var S = px, m = S * 0.12, w = S - 2 * m, N = 10, c = w / N, renk = HUNI_RENK[A.huni] || "226,232,244";
    g.fillStyle = "#04060c"; g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(226,232,244,.22)"; g.lineWidth = 1; g.setLineDash(A.iz_kalkti ? [3, 3] : []); g.strokeRect(m - c * 0.4, m - c * 0.4, w + c * 0.8, w + c * 0.8); g.setLineDash([]);
    var durum = H.durumlar[A.durum];
    if (durum === "ölçülmedi") {   /* ölçülmemiş kalemde desen çizilmez, tarama */
      g.save(); g.beginPath(); g.rect(m, m, w, w); g.clip(); g.strokeStyle = "rgba(226,232,244,.18)"; g.lineWidth = 1;
      for (var z = -w; z < w * 2; z += 5) { g.beginPath(); g.moveTo(m + z, m); g.lineTo(m + z - w, m + w); g.stroke(); } g.restore();
    } else {
      var r = prng(h32(String(A.id), H.tohum)), dolu = [], yari = [], simetri = A.kampus === "AA" ? 4 : 2, yN = N / 2, x, y;
      for (y = 0; y < (simetri === 4 ? yN : N); y++) { dolu[y] = []; yari[y] = []; for (x = 0; x < yN; x++) { dolu[y][x] = r() < 0.5; yari[y][x] = r() < 0.5; } }
      var al = function (x, y) {
        if (simetri === 2) { var xx = x < yN ? x : N - 1 - x; return [dolu[y][xx], yari[y][xx]]; }
        var X = x, Y = y; for (var t = 0; t < 4 && !(X < yN && Y < yN); t++) { var nx = Y, ny = N - 1 - X; X = nx; Y = ny; }
        return [dolu[Y][X], yari[Y][X]];
      };
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        var v = al(x, y); if (!v[0]) continue;
        var a = durum === "VAR" ? 0.95 : durum === "YARIM" ? (v[1] ? 0.95 : 0.2) : 0.16;
        g.strokeStyle = g.fillStyle = "rgba(" + renk + "," + a + ")"; g.lineWidth = durum === "YOK" ? 1 : Math.max(1.2, c * 0.12);
        im(g, A.tur, m + x * c + c / 2, m + y * c + c / 2, c * 0.36);
      }
    }
    var ay = S - m * 0.35; g.strokeStyle = "rgba(226,232,244,.18)"; g.lineWidth = 1; g.beginPath(); g.moveTo(m, ay); g.lineTo(m + w, ay); g.stroke();
    g.fillStyle = "rgba(226,232,244,.85)"; g.fillRect(m + w * (A.sira - 1) / Math.max(1, P.enSira - 1) - 1, ay - Math.max(2, S * 0.04), 2, Math.max(4, S * 0.08));
    for (var dn = 0; dn < A.dalga; dn++) { g.fillStyle = "rgba(226,232,244,.6)"; g.beginPath(); g.arc(m * 0.35, m + dn * c * 0.9 + c / 2, Math.max(1.2, S * 0.008), 0, 7); g.fill(); }
    for (var yu = 0; yu < 5; yu++) { var bx = S - m * 0.35 - 2, by = m + yu * S * 0.022; g.fillStyle = yu < A.yurutme ? "rgba(226,232,244,.8)" : "rgba(226,232,244,.14)"; g.fillRect(bx - S * 0.007, by, Math.max(1.5, S * 0.014), Math.max(1.5, S * 0.014)); }
    (P.bag[i] || []).forEach(function (j) { var K = H.kalem[j], yy = m + w * (K[ix.sira] - 1) / Math.max(1, P.enSira - 1);
      g.strokeStyle = "rgba(" + (HUNI_RENK[K[ix.huni]] || "226,232,244") + ",.9)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(S - m * 0.75, yy); g.lineTo(S - m * 0.45, yy); g.stroke(); });
    return (P.onbellek[an] = cv);
  }

  function ciz(cv, P, i, px) {
    var d = Math.min(2, window.devicePixelRatio || 1), k = kaynak(P, i, px, d);
    cv.width = cv.height = px * d; cv.getContext("2d").drawImage(k, 0, 0); cv.dataset.cizildi = "1";
    return cv;
  }

  window.kzKalemPortre = { hazirla: hazirla, ciz: ciz };
})();
