(function () {
  'use strict';
  /* recla-bilinc#606 tur 2 (ORTA-1) · /app/recla'nın AYRI oturumu.
     Öteki /app sayfaları (esm.sh + 'unsafe-inline' CSP'li) oturumu localStorage'daki ortak anahtarda tutar; orada bir XSS
     o jetonu okuyabilir. Bu sayfa o oturumu OKUMAZ ve YAZMAZ: kendi Supabase istemcisi, kendi storageKey'i, kendi Google
     girişi (PKCE) ve sessionStorage (sekme kapanınca biter; başka sekme göremez). sessionStorage yoksa yalnız bellek.
     Sunucu ayrıca amr oauth zamanıyla oturum yaşını (3 sa) ve sohbet/bağlılar için 30 dk, yazan uçlar için 10 dk taze
     girişi ölçer. Anon değerler açıktır (assets/app-oturum.js ile aynı); sır değildir. */
  var URL_ = 'https://ksbxeauuxzcwsccfjgpc.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzYnhlYXV1eHpjd3NjY2ZqZ3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NTc4NjgsImV4cCI6MjA5NDUzMzg2OH0.ir2v4COBL-s8VacbRAVcru-k80s6QMQk2RdAJ5ov1AE';
  var ANAHTAR = 'recla.orkestra.oturum.v1';
  var YOL = '/app/recla';

  var bellek = {};
  var bellekDepo = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(bellek, k) ? bellek[k] : null; },
    setItem: function (k, v) { bellek[k] = String(v); },
    removeItem: function (k) { delete bellek[k]; },
    clear: function () { for (var k in bellek) delete bellek[k]; }
  };
  var depo = (function () {
    try { var s = window.sessionStorage, t = ANAHTAR + '.sina'; s.setItem(t, '1'); s.removeItem(t); return s; } catch (e) { return bellekDepo; }
  })();

  var g = window.supabase;
  if (!g || typeof g.createClient !== 'function') throw new Error('yerel supabase-js yüklenmedi');
  var sb = g.createClient(URL_, ANON, {
    auth: { storageKey: ANAHTAR, storage: depo, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
  });

  /* Google izninden dönüşte adres çubuğundaki ?code=/error= temizlenir (geçmişte ve Referer'de kalmasın). */
  function adresTemizle() {
    if (/[?&](code|error|error_description|state)=/.test(location.search) || /access_token=|error=/.test(location.hash)) {
      try { history.replaceState(null, '', YOL); } catch (e) {}
    }
  }

  function tazele() {
    return sb.auth.getSession().then(function (r) {
      adresTemizle();
      var s = r && r.data && r.data.session;
      if (!s || !s.access_token || !s.user) return null;
      return { token: s.access_token, uid: s.user.id, eposta: s.user.email || '' };
    }, function () { adresTemizle(); return null; });
  }

  /* Google girişi: dönüş doğrudan /app/recla (Supabase Auth → Redirect URLs'te olmalı; KURULUM.md §5).
     prompt=select_account hesap seçiciyi zorlar; max_age=0 OIDC'de yeniden kimlik doğrulaması ister (Google tanımazsa
     yok sayar, zararsız). Asıl güvence sunucunun amr oauth zaman denetimi. */
  function girisAc() {
    return sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + YOL, queryParams: { prompt: 'select_account', max_age: '0' } }
    });
  }
  /* Adım yükseltme: yalnız BU oturum kapanır (scope local; /app oturumu ve öteki cihazlar etkilenmez), yeni giriş açılır. */
  function tazeGiris() {
    return sb.auth.signOut({ scope: 'local' }).then(null, function () {}).then(function () {
      try { depo.removeItem(ANAHTAR); } catch (e) {}
      return girisAc();
    });
  }
  function cikis() {
    return sb.auth.signOut({ scope: 'local' }).then(null, function () {}).then(function () {
      try { depo.removeItem(ANAHTAR); } catch (e) {}
      try { depo.clear(); } catch (e) {}                 /* sekmenin sessionStorage'ı tümüyle boşalır */
      try { window.sessionStorage.clear(); } catch (e) {}
      location.replace(YOL);
    });
  }

  window.RC_OTURUM = Object.freeze({ tazele: tazele, girisAc: girisAc, tazeGiris: tazeGiris, cikis: cikis, URL: URL_, ANON: ANON, ANAHTAR: ANAHTAR });
})();
