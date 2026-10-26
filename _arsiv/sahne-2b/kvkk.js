/* /kvkk (KAYAR) · feyz: Nicholas Felton, Feltron Annual Report (2005-2014; bir kişinin yıllık kişisel verisinin çetele ve sayılarla raporu) · http://feltron.com/ · https://en.wikipedia.org/wiki/Nicholas_Felton
   Felton: her kategori bir satır; tek tek kayıtlar kısa çetele çizgileri, aynı renk aileleri alt kategori; düzenli ızgara, süs yok.
   Veri: sayfanın kendi aydınlatma metni (kişisel verinin hangi türünün nasıl işlendiği): her madde (li) ve tablo satırı (tr) bir kayıt;
   satır = bölüm (h2: işlenen veri, amaç, aktarılan taraf, saklama, …), çizgi rengi = alt başlık (h3: kimlik-iletişim, kullanım, teknik, ödeme),
   üçüncü taraf hizmeti (tablo satırı) = kare uçlu çizgi. Satır sonundaki ince çizgi = o bölümün kayıt sayısı ölçeği. Yazı yok. Sahne üst bantta.
   (Eski feyz Dear Data idi; Posavec /kosullar'da da olduğu için kişi tekrarını önlemek üzere değiştirildi.) */
(window.kzSahneSayfa = window.kzSahneSayfa || {})["/kvkk"] = function (kap, main) {
  var O = window.kzO, kok = main.querySelector("article") || main, h2 = -1, h3 = -1, sat = [];
  [].slice.call(kok.querySelectorAll("h2, h3, li, tr")).forEach(function (e) { if (e.tagName === "H2") { h2++; h3 = -1; sat[h2] = []; return; } if (e.tagName === "H3") { h3++; return; }
    if (e.tagName === "TR" && !e.querySelector("td")) return; if (h2 < 0) { h2 = 0; sat[0] = []; } sat[h2].push({ a: h3, tr: e.tagName === "TR" }); });
  sat = sat.filter(function (s) { return s && s.length; });
  if (!sat.length) return O.bos(kap);
  var RENK = ["mavi", "yesil", "sari", "tuz", "yazi"], mx = Math.max.apply(null, sat.map(function (s) { return s.length; })), t = O.tuval(kap);
  O.oynat(kap, t, function (p, A) {
    var g = t.g, n = 0, W = A.x1 - A.x0, H = A.y1 - A.y0, sh = H / sat.length, adim = Math.min(10, (W - 20) / mx);
    sat.forEach(function (s, i) { var y = A.y0 + sh * i + sh * .2, h = sh * .6;
      s.forEach(function (k, j) { if (j / s.length > p) return; var x = A.x0 + j * adim + adim / 2; g.strokeStyle = O.r(k.a >= 0 ? RENK[k.a % RENK.length] : "soluk", k.a >= 0 ? .9 : .65); g.lineWidth = Math.max(1.2, adim * .35); g.lineCap = k.tr ? "square" : "round";
        if ((j + 1) % 5 === 0 && !k.tr) { g.beginPath(); g.moveTo(x - adim * 4, y + h * .8); g.lineTo(x + adim * .3, y + h * .2); g.stroke(); } else { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h); g.stroke(); } n++; });
      g.strokeStyle = O.r("cizgi", 1); g.lineWidth = 1; g.lineCap = "butt"; g.beginPath(); g.moveTo(A.x0, y + h + sh * .15); g.lineTo(A.x0 + s.length * adim, y + h + sh * .15); g.stroke(); });
    return n;
  });
  return true;
};
