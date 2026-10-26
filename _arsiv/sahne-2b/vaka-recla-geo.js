/* /vaka/recla-geo · feyz: Sol LeWitt, talimatla çizilen duvar resimleri ("Wall Drawing" dizisi, 1968-; "dört yönde çizgiler") · https://en.wikipedia.org/wiki/Sol_LeWitt
   LeWitt: duvar eşit karelere bölünür; her karede kural hangi yönde paralel çizgi çekileceğini söyler; çizen elden bağımsız sonuç.
   Veri: sayfanın kendi taban tablosu (12 soru × 6 motor; hücre metni). Kural: "anıldı" = dört yön (dikey, yatay, iki çapraz) ·
   "adı geçti, tanımadı" = iki yön (dikey + yatay) · "anılmadı" = tek yön (dikey, soluk) · ölçülmemiş hücre = boş kare.
   Tablonun kendi sırası korunur (satır = soru, sütun = motor). Yazı yok. */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/vaka/recla-geo"] = function (kap, main) {
  var O = window.kzO, M = null;
  O.tablolar(main).forEach(function (t) { if (M) return; var mot = []; t.bas.forEach(function (b, j) { if (/eylül|ekim/.test(b)) mot.push(j); });
    if (mot.length < 3 || t.satir.length < 3) return;
    M = t.satir.map(function (r) { return mot.map(function (j) { var c = (r[j] || "").toLocaleLowerCase("tr"); if (O.olculmedi(c)) return null;
      if (/^anıldı|anıldı;|anıldı,/.test(c)) return 1; if (/adı geçti/.test(c)) return .5; if (/anılmadı/.test(c)) return 0; return null; }); }); });
  if (!M) return O.bos(kap);
  var R = M.length, C = M[0].length, t = O.tuval(kap);
  function cizgiler(g, x, y, h, aci, ara) { g.save(); g.beginPath(); g.rect(x, y, h, h); g.clip(); var c = Math.cos(aci), s = Math.sin(aci), cx = x + h / 2, cy = y + h / 2, L = h;
    for (var d = -L; d <= L; d += ara) { g.beginPath(); g.moveTo(cx - c * L - s * d, cy - s * L + c * d); g.lineTo(cx + c * L - s * d, cy + s * L + c * d); g.stroke(); } g.restore(); }
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, h = Math.min(W / C, H / R), ox = A.x0 + (W - h * C) / 2, oy = A.y0 + (H - h * R) / 2, ara = Math.max(2.4, h / 7);
    for (var i = 0; i < R; i++) for (var j = 0; j < C; j++) { if (p < (i * C + j) / (R * C)) continue; var v = M[i][j], x = ox + j * h, y = oy + i * h;
      g.strokeStyle = O.r("cizgi", .9); g.lineWidth = 1; g.strokeRect(x + .5, y + .5, h - 1, h - 1); if (v == null) continue;
      g.lineWidth = .8;
      if (v === 0) { g.strokeStyle = O.r("soluk", .35); cizgiler(g, x, y, h, Math.PI / 2, ara); }
      else { g.strokeStyle = v === 1 ? O.r("yesil", .9) : O.r("sari", .85); cizgiler(g, x, y, h, Math.PI / 2, ara); cizgiler(g, x, y, h, 0, ara);
        if (v === 1) { cizgiler(g, x, y, h, Math.PI / 4, ara * 1.4); cizgiler(g, x, y, h, -Math.PI / 4, ara * 1.4); } }
      n++; }
    return n;
  });
  return true;
};
