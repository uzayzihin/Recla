/* /app kabuğu ortak oturum katmanı (şef e4f37a21 fişi 12 Eki · DKS §AS · §AT).
   Gerçek uygulama (/app/uygulama) supabase-js v2 ile girer; oturum aynı kökte localStorage "sb-<ref>-auth-token" anahtarında durur.
   Bu dosya o oturumu okur, kabuk ve kardeş sayfalar ayrı kütüphane yüklemeden patronun KENDİ kayıtlarını REST ile ister (RLS: owner_id = current_owner_id()).
   Girişsiz ya da süresi dolmuş oturum → gerçek uygulamanın giriş ekranı (/app/uygulama#/connect); oturum açılınca uygulama "recla.kabuk_don" işaretini görüp geri yollar.
   Hata ayrıntısı yalnız konsola gider (§AS2). */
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

  /* Girişsiz → giriş ekranı. Döngü kilidi: 60 sn içinde ikinci yönlendirme yok (oturum okunamıyorsa sayfa boş durumda kalır). */
  function kapi() {
    var o = oku(); if (o) { try { sessionStorage.removeItem(DON); } catch (e) {} return o; }
    var son = 0; try { son = +(sessionStorage.getItem(DON) || 0); } catch (e) {}
    if (Date.now() - son > 60000) {
      try { sessionStorage.setItem(DON, String(Date.now())); localStorage.setItem(DON, location.pathname + location.search); } catch (e) {}
      document.documentElement.setAttribute('data-oturum', 'yok');
      location.replace(GIRIS);
    } else {
      document.documentElement.setAttribute('data-oturum', 'okunamadi');
      console.warn('[oturum] giriş sonrası oturum okunamadı; yönlendirme döngüsü kesildi');
    }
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

  window.RC_OTURUM = { oku: oku, kapi: kapi, iste: iste, cikis: cikis, URL: URL_, ANON: ANON, ANAHTAR: ANAHTAR, DON: DON, GIRIS: GIRIS };
})();
