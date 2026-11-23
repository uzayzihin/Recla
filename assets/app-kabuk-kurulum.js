/* /app kabuğu · kurulum listesi: eski kabuğun «Kurulum listesi» sayfası yeni kabukta Ayarlar › Kurulum listesi penceresinde.
   Adımlar kayıttan hesaplanır, elle işaretlenmez (hepsi otomatik): işletme kaydı (web sitesi adresi kayıtlı ya da eski kayıtta ne · kime · nerede dolu) · mesaj gidecek ilk liste
   (en az bir müşteri) · ilk taslağı onayla (onaylanmış en az bir karar). İlk adımın altında üç satır:
   yol satırı (Kaynak İzi çipiyle) · nişan satırı · ipucu. Nişan satırı çipsizdir, çünkü işletmeye özel karardır; çıktı varsa hüküm kalıbının
   iki yuvası çıktıyla dolar, çıktı yokken yol satırı yönü zaten söylediği için çizilmez, yol satırı boşsa durum satırı çizilir.
   Girişsiz örnek kipte liste "örnek" işaretli ve adımların hiçbiri tamam değil; gerçek kayıt okunmaz. */
(function () {
  'use strict';
  var d = document;
  var YOL = 'Yol seçmen gerekmez: müşteri bulma işi senin işine göre kurulur, yönü Recla belirler.';
  var NISAN = { durum: 'Müşterilerini nerede bulacağını Recla seçiyor; hazır olunca burada yazar.',
    hukum: 'Recla\'nın seçimi: müşterin ████; anlatacağımız dert ████. Mesajlar buna göre hazırlanır.' };
  var IPUCU = 'İpucu: İşini müşterine anlattığın gibi yaz, tek satır yeter.';
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }

  /* cikti: { musteri, dert } ya da yok · yol: yol satırının metni */
  function nisanSatiri(cikti, yol) {
    if (cikti && String(cikti.musteri || '').trim() && String(cikti.dert || '').trim()) {
      var y = [String(cikti.musteri).trim(), String(cikti.dert).trim()], i = 0;
      return NISAN.hukum.replace(/████/g, function () { return y[i++]; });
    }
    return yol ? '' : NISAN.durum;
  }
  /* v: kayıt (RC_KABUK.yukle) ya da null (girişsiz örnek kip) */
  function liste(v) {
    var o = v && v.owner, gercek = !!o;
    return [
      { id: 'u1', ad: 'İşletme kaydı', tamam: gercek && !!(o.site || (o.ozet && o.tur && o.sehir)), bilgi: YOL, nisan: nisanSatiri(v && v.nisan, YOL), ipucu: IPUCU },
      { id: 'u2', ad: 'Mesaj gidecek ilk liste', tamam: gercek && (v.musteri || []).length > 0 },
      { id: 'u5', ad: 'İlk taslağı onayla', tamam: gercek && (v.ciktilar || []).some(function (c) { return c[2] === 'tik'; }) }
    ];
  }
  function Kurulum(kap, v) {
    var l = liste(v), t = l.filter(function (x) { return x.tamam; }).length;
    kap.textContent = '';
    var bas = el('p', 'a-kurulum-say'); bas.setAttribute('data-kurulum-say', t + '/' + l.length);
    bas.appendChild(el('b', null, t + '/' + l.length)); bas.appendChild(d.createTextNode(' adım'));
    if (!v) { var s = el('span', 'a-onay-ornek', 'örnek'); s.setAttribute('data-ornek', 'kurulum'); bas.appendChild(s); }
    kap.appendChild(bas);
    var ul = el('ul', 'a-kurulum'); kap.appendChild(ul);
    l.forEach(function (x) {
      var li = el('li', 'a-kurulum-adim' + (x.tamam ? ' tamam' : '')); li.setAttribute('data-adim', x.id); li.setAttribute('data-tamam', x.tamam ? '1' : '0');
      var c = el('span', 'a-kurulum-cember'); c.setAttribute('aria-hidden', 'true'); li.appendChild(c);
      var g = el('span', 'a-kurulum-ad'); g.appendChild(el('b', null, x.ad));
      if (x.bilgi) { var b = el('small', 'a-kurulum-bilgi'); b.setAttribute('data-yer', 'dl4-path-two'); b.appendChild(el('span', 'a-kurulum-cip', 'Kaynak İzi')); b.appendChild(d.createTextNode(' ' + x.bilgi)); g.appendChild(b); }
      if (x.nisan) { var n = el('small', 'a-kurulum-bilgi', x.nisan); n.setAttribute('data-yer', 'dz1-nisan'); g.appendChild(n); }
      if (x.ipucu) { var p = el('small', 'a-kurulum-bilgi', x.ipucu); p.setAttribute('data-yer', 'ee-ipucu'); g.appendChild(p); }
      li.appendChild(g); li.appendChild(el('span', 'a-kurulum-oto', 'otomatik')); ul.appendChild(li);
    });
  }
  window.RC_KABUK_KURULUM = { liste: liste, nisanSatiri: nisanSatiri, Kurulum: Kurulum, YOL: YOL, NISAN: NISAN, IPUCU: IPUCU };
})();
