(window.kzSahneSayfa = window.kzSahneSayfa || {})["geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar"] = function (kap, main) {
  /* --- ortak (otomasyon-ortak.js'den gömülü; her sayfa dosyası kendi kopyasını taşır) ---
     Veri yalnız bu sayfanın DOM'u: giriş + section.bolum içindeki p/li (data-kova="degil", .yazan, .aciklama hariç),
     her birimde code.k[data-k] (Kaynak İzi), a[href^=http] (dış bağ), a[href^="/"] (iç bağ), small.olcum-iz, sayılar, cümle sayısı.
     Hareket: tek açılış çizimi (~1,4 sn) sonra durgun; prefers-reduced-motion: doğrudan son kare; boyut değişince son kare yeniden. */
  var d = document, sakin = false; try { sakin = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var R = { zemin: "#04060c", yazi: "#f2f4f8", soluk: "rgba(226,232,244,.66)", cizgi: "rgba(150,170,210,.18)", mavi: "#5c9eff", yesil: "#34c759", altin: "#ffc53d", vurgu: "#E07A57" };
  var SIRA = [R.mavi, R.yesil, R.altin, R.vurgu, R.yazi];
  function rgba(hex, a) { if (hex.charAt(0) !== "#") return hex; var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function renk(i, a) { return rgba(SIRA[i % SIRA.length], a == null ? 1 : a * (i >= SIRA.length ? 0.6 : 1)); }
  /* oy(i): sabit sözde-rastgele (anlam taşımaz; yalnız el çizgisi titremesi için) */
  function oy(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function veri(main) {
    var V = { bolum: [], birim: [], kimlik: [], kimNo: {}, ilgili: 0, iz: 0, dis: 0, olcum: 0 };
    if (!main) return V;
    V.ilgili = main.querySelectorAll("section.bolum a[href^='/cevap/']").length;
    [].slice.call(main.querySelectorAll(".m-yazi-giris, section.bolum")).forEach(function (sec, si) {
      var B = { no: si, giris: sec.classList.contains("m-yazi-giris"), sss: !!sec.querySelector("details"), birim: [], det: sec.querySelectorAll("details").length, adim: sec.querySelectorAll(".adim").length, uzun: 0, iz: 0 };
      [].slice.call(sec.querySelectorAll("p, li")).forEach(function (e) {
        if (e.closest("[data-kova='degil']") || e.closest(".hero") || e.matches(".yazan, .aciklama")) return;
        if (e.tagName === "P" && e.closest("li")) return;
        var u = { bolum: si, sira: 0, tur: e.closest(".adim") ? "adim" : e.closest("details") ? "sss" : e.tagName === "LI" ? "li" : "p", uzun: 0, cumle: 0, son: [], iz: [], dis: [], ic: [], sayi: [], olcum: [] };
        var w = d.createTreeWalker(e, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), metin = "";
        for (var n = w.currentNode; n; n = w.nextNode()) {
          if (n.nodeType === 1) {
            if (n.matches("code.k")) { var k = n.getAttribute("data-k") || ""; if (!(k in V.kimNo)) { V.kimNo[k] = V.kimlik.length; V.kimlik.push(k); } u.iz.push({ at: metin.length, n: V.kimNo[k] }); }
            else if (n.matches("small.olcum-iz")) u.olcum.push(metin.length);
            else if (n.matches("a[href^='http']")) u.dis.push(metin.length);
            else if (n.matches("a[href^='/']")) u.ic.push(metin.length);
            continue;
          }
          if (n.parentElement && n.parentElement.closest("code.k, small.olcum-iz")) continue;
          var s = n.nodeValue, re = /\d+([.,]\d+)?/g, m;
          while ((m = re.exec(s))) u.sayi.push(metin.length + m.index);
          metin += s;
        }
        var sre = /[.?!](?=\s|$)/g, sm; while ((sm = sre.exec(metin))) u.son.push(sm.index);
        u.uzun = metin.replace(/\s+/g, " ").trim().length;
        if (u.uzun < 2) return;
        u.cumle = Math.max(1, (metin.match(/[.?!:;](\s|$)/g) || []).length);
        u.sira = V.birim.length; B.birim.push(u); V.birim.push(u); B.uzun += u.uzun; B.iz += u.iz.length;
        V.iz += u.iz.length; V.dis += u.dis.length; V.olcum += u.olcum.length;
      });
      if (B.birim.length) V.bolum.push(B);
    });
    V.bolum.forEach(function (B, i) { B.no = i; B.birim.forEach(function (u) { u.bolum = i; }); });
    return V;
  }
  function isaretle(ad, V) { kap.classList.add("kz-feyz", "kz-feyz-" + ad); kap.setAttribute("data-sahne", ad);
    kap.setAttribute("data-veri", V.birim.length + " birim · " + V.bolum.length + " bölüm · " + V.iz + " iz · " + V.kimlik.length + " kimlik · " + V.dis + " dış · " + V.olcum + " ölçüm"); }
  function calistir(ciz) {
    var c = d.createElement("canvas"); c.className = "kz-tuval"; c.style.cssText = "display:block;position:absolute;inset:0;width:100%;height:100%";
    kap.style.background = R.zemin; kap.appendChild(c);
    var g = c.getContext("2d"), o = null, t0 = null, SURE = 1400, son = 0;
    function olc() {
      var r = kap.getBoundingClientRect(), dp = Math.min(2, window.devicePixelRatio || 1), W = r.width, H = r.height;
      c.width = Math.max(1, Math.round(W * dp)); c.height = Math.max(1, Math.round(H * dp)); g.setTransform(dp, 0, 0, dp, 0, 0);
      var mobil = window.innerWidth < 992, u = d.querySelector(".kz-ust"), a = d.querySelector(".kz-alt"), x0, x1, y0, y1;
      if (mobil) { x0 = 16; x1 = W - 16; y0 = u ? u.getBoundingClientRect().bottom - r.top + 26 : H * 0.42; y1 = a ? a.getBoundingClientRect().top - r.top - 22 : H - 200; }
      else { var sag = Math.max(u ? u.getBoundingClientRect().right : 0, a ? a.getBoundingClientRect().right : 0); x0 = Math.max(28, sag - r.left + 36); x1 = W - 44; y0 = 76; y1 = H - 60; }
      if (y1 - y0 < 80) y1 = y0 + 80;
      o = { g: g, W: W, H: H, x0: x0, x1: x1, y0: y0, y1: y1, w: x1 - x0, h: y1 - y0, mobil: mobil };
    }
    function boya(t) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.restore(); g.fillStyle = R.zemin; g.fillRect(0, 0, o.W, o.H); g.save(); ciz(o, t); g.restore(); son = t; }
    function kare(z) { if (t0 == null) t0 = z; var t = Math.min(1, (z - t0) / SURE); boya(1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(kare); else kap.setAttribute("data-cizildi", "1"); }
    requestAnimationFrame(function () { olc(); if (sakin) { boya(1); kap.setAttribute("data-cizildi", "1"); } else requestAnimationFrame(kare); });
    var zaman; window.addEventListener("resize", function () { clearTimeout(zaman); zaman = setTimeout(function () { olc(); boya(son >= 1 ? 1 : son); }, 120); });
    return function () { if (o && son >= 1) boya(1); };
  }
  /* --- ortak sonu --- */
  /* FARK MAKİNESİ · feyz: Charles Babbage, Difference Engine No. 1 (Joseph Clement'in 1832'de birleştirdiği parça; dikey miller üzerinde üst üste rakam çarkları)
     · Science Museum Group, nesne 1862-89 · https://collection.sciencemuseumgroup.org.uk/objects/co62243/difference-engine-no-1
     Veri → biçim: her dikey mil = bir bölüm (soldan sağa okuma sırası). Mil üzerindeki çark = birim, alttan üste okuma sırası.
     Çark genişliği = birimin metin uzunluğu. Çarkın ön yüzündeki on rakam yerinden yanan sayısı = birimdeki Kaynak İzi sayısı (altın).
     Adım birimi = kalın pirinç çember. Dış bağ = çarktan sağa çıkan kol (vurgu). Ölçüm kaydı = milde altın bilezik. SSS çarkları soluk.
     Fiyat sayısı yok: sayfa fiyatı vermiyor, makine yalnız sayfanın kendi kanıt sayılarını "hesaplar". */
  var V = veri(main); isaretle("fark-makinesi", V);
  if (!V.birim.length) return true;
  var enUzun = 1, enCok = 1; V.birim.forEach(function (u) { enUzun = Math.max(enUzun, u.uzun); }); V.bolum.forEach(function (B) { enCok = Math.max(enCok, B.birim.length); });
  calistir(function (o, t) {
    var g = o.g, sut = V.bolum.length, cw = o.w / sut, plaka = Math.max(6, o.h * 0.035);
    var ust = o.y0 + plaka, alt = o.y1 - plaka, ara = (alt - ust) / enCok, kal = Math.max(3, Math.min(ara * 0.32, 10));
    /* çerçeve: alt ve üst plaka, köşe direkleri */
    g.fillStyle = "rgba(255,197,61,.10)"; g.strokeStyle = "rgba(255,197,61,.35)"; g.lineWidth = 1;
    [o.y0, o.y1 - plaka].forEach(function (y) { g.fillRect(o.x0, y, o.w, plaka); g.strokeRect(o.x0 + 0.5, y + 0.5, o.w - 1, plaka - 1); });
    g.fillStyle = "rgba(255,197,61,.18)"; [o.x0 + 2, o.x1 - 6].forEach(function (x) { g.fillRect(x, o.y0 + plaka, 4, o.h - 2 * plaka); });
    V.bolum.forEach(function (B, si) {
      var mx = o.x0 + cw * (si + 0.5);
      g.strokeStyle = "rgba(226,232,244,.28)"; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, ust); g.lineTo(mx, alt); g.stroke();
      B.birim.forEach(function (u, j) {
        var f = Math.max(0, Math.min(1, t * (enCok + 2) - j - si * 0.3)); if (f <= 0) return;
        var cy = alt - ara * (j + 0.5), rx = cw * 0.44 * (0.45 + 0.55 * Math.sqrt(u.uzun / enUzun)), ry = Math.max(2.5, rx * 0.24), sss = u.tur === "sss";
        var a = (sss ? 0.45 : 1) * f, pir = u.tur === "adim";
        /* çark gövdesi (yan yüz) */
        g.fillStyle = "rgba(255,197,61," + (0.12 * a) + ")"; g.beginPath(); g.ellipse(mx, cy + kal / 2, rx, ry, 0, 0, Math.PI); g.lineTo(mx - rx, cy - kal / 2); g.ellipse(mx, cy - kal / 2, rx, ry, 0, Math.PI, 0, true); g.closePath(); g.fill();
        g.strokeStyle = "rgba(255,197,61," + ((pir ? 0.95 : 0.45) * a) + ")"; g.lineWidth = pir ? 2 : 1; g.stroke();
        /* üst yüz */
        g.fillStyle = "rgba(4,6,12,.9)"; g.beginPath(); g.ellipse(mx, cy - kal / 2, rx, ry, 0, 0, 7); g.fill();
        g.strokeStyle = "rgba(255,197,61," + (0.5 * a) + ")"; g.lineWidth = 1; g.stroke();
        /* ön yüzde on rakam yeri: Kaynak İzi kadar yanar */
        var yan = Math.min(10, u.iz.length);
        for (var k = 0; k < 10; k++) { var aci = Math.PI * (0.08 + 0.84 * k / 9), x = mx - rx * Math.cos(aci), y = cy + kal * 0.1 + ry * Math.sin(aci) * 0.9;
          g.fillStyle = k < yan ? "rgba(255,197,61," + (0.95 * a) + ")" : "rgba(150,170,210," + (0.25 * a) + ")";
          g.fillRect(x - 0.9, y - kal * 0.3, 1.8, kal * 0.6); }
        /* dış bağ kolu */
        if (u.dis.length) { g.strokeStyle = rgba(R.vurgu, 0.9 * a); g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx + rx, cy); g.lineTo(mx + rx + cw * 0.08 * u.dis.length, cy - kal); g.stroke();
          g.fillStyle = rgba(R.vurgu, a); g.beginPath(); g.arc(mx + rx + cw * 0.08 * u.dis.length, cy - kal, 2, 0, 7); g.fill(); }
        /* ölçüm bileziği */
        if (u.olcum.length) { g.strokeStyle = rgba(R.altin, a); g.lineWidth = 2; g.beginPath(); g.ellipse(mx, cy - kal / 2, 4, 1.6, 0, 0, 7); g.stroke(); }
      });
    });
  });
  return true;
};
