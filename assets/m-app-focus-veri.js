/* /app × focus · ortak veri katmanı (app/kabuk-gercek). Oturum ve istek yalnız assets/app-oturum.js (RC_OTURUM) üzerinden:
   patronun kendi oturumuyla Supabase REST (RLS: geo_profiller/geo_sonuclar/approvals yalnız kendi işletmesi). Kimlik taklidi 0, sabit veri 0.
   Site seçimi ?p=<geo_profiller.id>: yalnız patronun kendi profilleri arasından seçilir (listede yoksa ilk profil). Hata ayrıntısı yalnız console.warn. */
(function () {
  'use strict';
  var KOK = '/m/app/sistem/focus';
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function iste(yol, govde, yontem) {
    if (!window.RC_OTURUM) return Promise.reject(new Error('oturum katmanı yok'));
    return window.RC_OTURUM.iste(yol, govde, yontem);
  }
  /* rpc skaler dönüşü: PostgREST düz değer döndürür; dizi/nesne biçimine de dayanıklı. */
  function skaler(r, ad) {
    if (Array.isArray(r)) r = r[0];
    if (r && typeof r === 'object' && ad in r) return r[ad];
    return r;
  }
  function istenenP() { var p = new URLSearchParams(location.search).get('p'); return p && UUID.test(p) ? p.toLowerCase() : null; }
  function profiller(alanlar) {
    return iste('geo_profiller?select=' + (alanlar || 'id,alan_adi,durum,dur,siklik_gun,erisimler') + '&durum=neq.ayrildi&order=created_at.asc');
  }
  function sec(liste) {
    var p = istenenP(); liste = liste || [];
    return liste.filter(function (x) { return x.id === p; })[0] || liste[0] || null;
  }
  /* Sayfadaki focus bağlantılarına seçili profili taşı (yalnız kendi profil id'si). */
  function baglantilariTasi(profil) {
    if (!profil) return;
    [].forEach.call(document.querySelectorAll('a[href^="' + KOK + '"]'), function (a) {
      var h = a.getAttribute('href'), i = h.indexOf('#'), yol = i >= 0 ? h.slice(0, i) : h, kare = i >= 0 ? h.slice(i) : '';
      if (yol.replace(/\/$/, '') === KOK) return;                       /* site listesi: seçimsiz */
      if (yol.indexOf('?') >= 0) return;
      a.setAttribute('href', yol + '?p=' + encodeURIComponent(profil.id) + kare);
    });
  }
  function adres(yol, profil, kare) { return KOK + yol + (profil ? '?p=' + encodeURIComponent(profil.id) : '') + (kare || ''); }
  function uyar(yer, h) { try { console.warn('[focus] ' + yer, h && h.message ? h.message : h); } catch (x) {} }
  window.RC_FOCUS = { KOK: KOK, e: e, iste: iste, skaler: skaler, profiller: profiller, sec: sec, baglantilariTasi: baglantilariTasi, adres: adres, uyar: uyar };
})();
