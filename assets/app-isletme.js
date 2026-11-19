/* İşletme katmanı: girişli kabukta işletme kaydının adı veri dosyasındaki bir işletmenin adıyla birebir eşleşirse
   o işletmenin ölçümü ekranlara basılır. Ölçülmeyen değer gri yer tutucu ve sebeple görünür, 0 yazılmaz. Girişsiz kipte çizim yok.
   Ekranlar: Aktif İşler (ana ekran ve panel) · Onay (Öncesi / Sonrası) · Raporlar (analiz · geri bildirim · aksiyon çağrısı).
   Abonelik durumu proje ekranının "ödendi / ödenmedi" satırında, window.RC_ISLETME'den okunur. */
(function () {
  'use strict';
  var d = document, k = d.documentElement, VERI = '/assets/app-isletme.json', yukle = null;
  var DURUM = { 'in progress': ['Çalışıyor', 'a-hap-calisiyor'], 'in review': ['Onayında', 'a-hap-onay'], blocked: ['Takıldı', ''], done: ['Bitti', 'a-hap-bitti'] };
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  /* karşılaştırma: iki taraf da katlanır (Türkçe İ/ı, aksan, boşluk ve nokta düşer) */
  function katla(m) { return String(m || '').replace(/[İIı]/g, 'i').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); }
  /* "████ sebep" → gri yer tutucu + sebep */
  function deger(e, m) {
    String(m == null ? '' : m).split('████').forEach(function (p, i) { if (i) { var y = el('span', 'a-yer'); y.setAttribute('aria-hidden', 'true'); e.appendChild(y); if (p && p.charAt(0) !== ' ') e.appendChild(d.createTextNode(' ')); } if (p) e.appendChild(d.createTextNode(p)); });
    return e;
  }
  /* veri bir anlık görüntüdür: ölçüm günü 2 günden eskiyse "Çalışıyor" iddia edilmez, yalnız son kayıt söylenir */
  var ESKI = 48 * 3600e3, eski = false;
  function durumAd(durum) { return eski && durum === 'in progress' ? 'son kayıt' : (DURUM[durum] || [durum])[0]; }
  function cip(durum) { var x = DURUM[durum] || [durum, '']; if (eski && durum === 'in progress') x = ['son kayıt', '']; return el('span', 'a-cip' + (x[1] ? ' ' + x[1] : ''), x[0]); }
  function dl(satirlar) { var l = el('dl', 'a-h-dl'); satirlar.forEach(function (x) { l.appendChild(el('dt', null, x[0])); l.appendChild(deger(el('dd'), x[1])); }); return l; }
  function kap(yer, ad, once) {
    var p = d.querySelector(yer); if (!p) return null;
    var c = p.querySelector('[data-isletme="' + ad + '"]');
    if (!c) { c = el('div', 'a-isletme'); c.setAttribute('data-isletme', ad); if (once) p.insertBefore(c, p.firstChild); else p.appendChild(c); }
    c.textContent = ''; return c;
  }
  function temizle() {
    window.RC_ISLETME = null; k.removeAttribute('data-isletme');
    [].forEach.call(d.querySelectorAll('[data-isletme]:not(html)'), function (e) { e.remove(); });
    var pb = d.querySelector('[data-panel="arka-plan"] .a-panel-bos'); if (pb) pb.hidden = false;
  }

  /* Aktif İşler: ana ekranda ilk üç iş (dokununca panel), panelde hepsi; sohbetler çekmecede kalır */
  function aktif(x) {
    var ana = d.querySelector('[data-aktif-ana]'), anaL = d.querySelector('[data-aktif-ana-liste]'), b = d.querySelector('[data-aktif-bos]');
    if (anaL) {
      anaL.textContent = '';
      x.isler.slice(0, 3).forEach(function (is) {
        var li = el('li'), bt = el('button', 'a-son-oge'); bt.type = 'button'; bt.setAttribute('data-panel-ac', 'arka-plan'); bt.setAttribute('data-isletme-is', '');
        var m = el('span', 'a-son-metin'); m.appendChild(el('span', 'a-son-ad', is.ad)); m.appendChild(deger(el('span', 'a-son-alt'), durumAd(is.durum) + ' · ' + is.alt));
        bt.appendChild(m); li.appendChild(bt); anaL.appendChild(li);
      });
      if (b) b.hidden = x.isler.length > 0; if (ana) ana.hidden = false;
    }
    var pn = d.querySelector('[data-panel="arka-plan"]'); if (!pn) return;
    var pb = pn.querySelector('.a-panel-bos'); if (pb) pb.hidden = true;
    var c = kap('[data-panel="arka-plan"]', 'aktif'); if (!c) return;
    c.appendChild(el('p', 'a-kapi-not', x.ad + ' · ölçüm ' + x.olcum_zamani));
    var ul = el('ul', 'a-evre-liste'); c.appendChild(ul);
    x.isler.forEach(function (is) {
      var li = el('li', 'a-evre-satir a-iki-satir'); li.appendChild(el('b', null, is.ad));
      var s = el('span', 'a-h-durumlar'); s.appendChild(cip(is.durum)); s.appendChild(d.createTextNode(' ')); deger(s, is.alt); li.appendChild(s); ul.appendChild(li);
    });
  }
  /* Yapılanı gör: Onay ekranının başında Öncesi / Sonrası */
  function oncesonra(x) {
    var c = kap('[data-ekran="onay"] .a-liste-govde', 'oncesonra', true); if (!c) return;
    var o = el('div', 'a-h-onay'); c.appendChild(o);
    o.appendChild(el('h2', 'a-grup-bas', x.ad));
    var g = el('div', 'a-h-oncesonra'); o.appendChild(g);
    [['Öncesi', x.once], ['Sonrası', x.sonra]].forEach(function (y) {
      var f = el('figure', 'a-h-pano'); f.appendChild(el('figcaption', null, y[0] + ' · ' + y[1].bas)); f.appendChild(dl(y[1].satir)); g.appendChild(f);
    });
  }
  /* Raporlar: analiz · geri bildirim · aksiyon çağrısı; kabuğun sayaçları altta kalır */
  function rapor(x) {
    var c = kap('[data-ekran="raporlar"] .a-liste-govde', 'rapor', true); if (!c) return;
    c.appendChild(el('p', 'a-kapi-ozet', x.ad + ' · ölçüm ' + x.olcum_zamani));
    [['Analiz', x.rapor.analiz], ['Geri bildirim', x.rapor.geri_bildirim], ['Aksiyon çağrısı', x.rapor.aksiyon]].forEach(function (b) {
      c.appendChild(el('h2', 'a-grup-bas', b[0]));
      var ul = el('ul', 'a-evre-liste'); c.appendChild(ul);
      b[1].forEach(function (s) { var li = el('li', 'a-evre-satir a-iki-satir'); li.appendChild(el('b', null, s[0])); li.appendChild(deger(el('span'), s[1])); ul.appendChild(li); });
    });
  }

  function oku() {
    if (!yukle) yukle = fetch(VERI, { headers: { accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(null, function (h) { yukle = null; console.warn('[isletme] veri okunamadı: ' + (h && h.message || h)); return null; });
    return yukle;
  }
  /* v: kabuğun girişli kaydı (RC_KABUK.yukle); işletme adı eşleşmezse çizim 0 */
  function ciz(v) {
    var ad = katla(v && v.owner && v.owner.ad);
    if (!ad) { temizle(); return Promise.resolve(null); }
    return oku().then(function (j) {
      var x = ((j && j.isletmeler) || []).filter(function (i) { return (i.eslesme || []).some(function (e) { return katla(e) === ad; }); })[0];
      if (!x) { temizle(); return null; }
      var t = Date.parse(x.olcum_gun || ''); eski = !(t > 0) || Date.now() - t > ESKI;   // ölçüm günü başı (UTC) + 2 gün
      window.RC_ISLETME = x; k.setAttribute('data-isletme', x.anahtar);
      aktif(x); oncesonra(x); rapor(x);
      return x;
    });
  }
  window.RC_KABUK_ISLETME = { ciz: ciz, katla: katla };
})();

/* Sistemler ekranı: kurulu sistem satırları işletmesinde içerik motoru açık olana görünür (Recla'nın işletmesi her zaman; müşteri işletmesinde ek motor açıldığında; yönetici rolü gerekmez). Kapı rpc/icerik_kullanabilir_mi; yanıt true değilse liste gizli kalır,
   boş durum yazısı yerinde durur. Girişsiz kipte istek yok. */
(function () {
  'use strict';
  var d = typeof document !== 'undefined' ? document : null, sonuc = null;
  if (!d || typeof d.addEventListener !== 'function' || typeof d.querySelector !== 'function') return;
  function oturum() { return typeof window !== 'undefined' ? window.RC_OTURUM : null; }
  function goster() {
    var liste = d.querySelector('[data-sistem-liste]'), o = oturum();
    if (!liste || !o || !o.oku()) return;
    if (!sonuc) sonuc = o.iste('rpc/icerik_kullanabilir_mi', {}).then(function (c) { return c === true; }, function () { sonuc = null; return false; });
    sonuc.then(function (yonetici) {
      liste.hidden = !yonetici;
      d.querySelectorAll('[data-sistem-bos]').forEach(function (p) { p.hidden = yonetici; });
    });
  }
  d.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('[data-git="sistemler"]')) setTimeout(goster, 0); });
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', goster); else goster();
})();
