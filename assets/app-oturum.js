(function () {
  'use strict';
  /* Gerçek uygulamanın açık (anon) arka uç değerleri: app/uygulama/index.html window.CONFIG.BACKEND ile aynı (test/app-kabuk-gercek.test.mjs eşitliği ölçer). */
  var URL_ = 'https://ksbxeauuxzcwsccfjgpc.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzYnhlYXV1eHpjd3NjY2ZqZ3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NTc4NjgsImV4cCI6MjA5NDUzMzg2OH0.ir2v4COBL-s8VacbRAVcru-k80s6QMQk2RdAJ5ov1AE';
  var ANAHTAR = 'sb-ksbxeauuxzcwsccfjgpc-auth-token';
  var DON = 'recla.kabuk_don';
  var GIRIS = '/app/uygulama#/connect';

  function oku() {
    var ham = null;
    try { ham = localStorage.getItem(ANAHTAR); } catch (e) { return null; }
    if (!ham) return null;
    var s; try { s = JSON.parse(ham); } catch (e) { return null; }
    if (s && s.currentSession) s = s.currentSession;            /* eski supabase-js biçimi */
    if (!s || !s.access_token || !s.user || !s.user.id) return null;
    if (s.expires_at && s.expires_at * 1000 < Date.now() + 30000) return null;   /* süresi dolmuş: tazelemeyi gerçek uygulama yapar */
    var m = s.user.user_metadata || {};
    return { token: s.access_token, uid: s.user.id, eposta: s.user.email || '', ad: m.full_name || m.name || '' };
  }

  function kapi(sec) {
    var o = oku(); if (o) { try { sessionStorage.removeItem(DON); } catch (e) {} return o; }
    /* /app (KİKS §EB): girişsiz ziyaretçi kabuğu nötr örnek kipte görür; giriş ilk eylemde açılır (girisAc). Teşhis niyeti eski yolda kalır. */
    if (sec && sec.ornek && !/[?&]teshis=1(&|$)/.test(location.search)) { document.documentElement.setAttribute('data-oturum', 'ornek'); return null; }
    /* Girişsiz her durumda giriş ekranı. Döngü kilidi yalnız geri dönüş işaretini kapatır: 60 sn içinde ikinci kez gelinirse
       giriş sonrası kabuğa dönüş istenmez (gerçek uygulama geri yollamaz, döngü olmaz), sayfa yine açık kalmaz. */
    var son = 0; try { son = +(sessionStorage.getItem(DON) || 0); } catch (e) {}
    document.documentElement.setAttribute('data-oturum', 'yok');
    try {
      if (Date.now() - son > 60000) { sessionStorage.setItem(DON, String(Date.now())); localStorage.setItem(DON, location.pathname + location.search); }
      else { localStorage.removeItem(DON); console.warn('[oturum] giriş sonrası oturum okunamadı; kabuğa dönüş kapatıldı'); }
    } catch (e) {}
    location.replace(GIRIS);
    return null;
  }

  function iste(yol, govde, yontem) {
    var o = oku(); if (!o) return Promise.reject(new Error('oturum yok'));
    var b = { apikey: ANON, Authorization: 'Bearer ' + o.token, 'Content-Type': 'application/json' };
    return fetch(URL_ + '/rest/v1/' + yol, { method: yontem || (govde ? 'POST' : 'GET'), headers: b, body: govde ? JSON.stringify(govde) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; }
          if (!r.ok) { var h = new Error((j && j.message) || ('HTTP ' + r.status)); h.durum = r.status; throw h; }
          return j;
        });
      });
  }

  /* Çıkış: gerçek uygulamanın çıkışıyla aynı yerel temizlik (app/uygulama doSignOut) + sunucu oturumunu kapat. */
  function cikis() {
    var o = oku();
    var son = function () {
      try { [ANAHTAR, 'recla.session_id', 'recla.binding', 'rc_state_v3', 'recla.last_owner_id'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
      location.replace(GIRIS);
    };
    if (!o) { son(); return; }
    fetch(URL_ + '/auth/v1/logout', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + o.token } }).then(son, son);
  }

  /* Örnek kipteki ilk eylem: gerçek giriş ekranı açılır, girişten sonra aynı adrese dönülür (recla.kabuk_don).
     Masaüstü çekmecesi (/app?cekmece=1) çerçevedir; giriş sağlayıcısı çerçevede açılmaz → aynı kökenli üst pencere yönlenir, dönüş adresi üst sayfanınki. */
  function girisAc() {
    var k = location;
    try { if (window.top && window.top !== window && window.top.location.origin === location.origin) k = window.top.location; } catch (e) {}
    try { sessionStorage.setItem(DON, String(Date.now())); localStorage.setItem(DON, k.pathname + k.search); } catch (e) {}
    k.assign(GIRIS);
  }

  window.RC_OTURUM = { oku: oku, kapi: kapi, girisAc: girisAc, iste: iste, cikis: cikis, URL: URL_, ANON: ANON, ANAHTAR: ANAHTAR, DON: DON, GIRIS: GIRIS };
})();
