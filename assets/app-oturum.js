(function () {
  'use strict';
  /* Açık (anon) arka uç değerleri: arşivdeki eski uygulamanın window.CONFIG.BACKEND'i ile aynı. KİKS §EQ1: tek uygulama /app; giriş /app'in kendisinde. */
  var URL_ = 'https://ksbxeauuxzcwsccfjgpc.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzYnhlYXV1eHpjd3NjY2ZqZ3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NTc4NjgsImV4cCI6MjA5NDUzMzg2OH0.ir2v4COBL-s8VacbRAVcru-k80s6QMQk2RdAJ5ov1AE';
  var ANAHTAR = 'sb-ksbxeauuxzcwsccfjgpc-auth-token';
  var DON = 'recla.kabuk_don';
  var GIRIS = '/app#giris';
  var SB_MODUL = 'https://esm.sh/@supabase/supabase-js@2.117.1';
  /* #606: <script src="/assets/app-oturum.js" data-sb="yerel"> diyen sayfa (yalnız /app/recla) supabase-js'i esm.sh'ten DEĞİL,
     önceden yüklenmiş /assets/vendor/supabase-js-2.117.1.min.js'ten (global supabase) alır; öteki sayfalar değişmez. */
  var YEREL_SB = (function () { try { var c = document.currentScript; return !!(c && c.getAttribute('data-sb') === 'yerel'); } catch (e) { return false; } })();

  function oku() {
    var ham = null;
    try { ham = localStorage.getItem(ANAHTAR); } catch (e) { return null; }
    if (!ham) return null;
    var s; try { s = JSON.parse(ham); } catch (e) { return null; }
    if (s && s.currentSession) s = s.currentSession;            /* eski supabase-js biçimi */
    if (!s || !s.access_token || !s.user || !s.user.id) return null;
    if (s.expires_at && s.expires_at * 1000 < Date.now() + 30000) return null;   /* süresi dolmuş: tazele() yeniler */
    var m = s.user.user_metadata || {};
    return { token: s.access_token, uid: s.user.id, eposta: s.user.email || '', ad: m.full_name || m.name || '' };
  }

  /* Süresi dolmuş ama yenileme jetonu olan giriş: sayfa örnek kipe ya da girişe düşmeden önce yenilenir (supabase-js gibi). */
  function yenilenebilir() {
    try { var s = JSON.parse(localStorage.getItem(ANAHTAR) || 'null'); if (s && s.currentSession) s = s.currentSession; return !!(s && s.refresh_token && s.user); } catch (e) { return false; }
  }
  function izinDonusu() { return /(?:^|[#&])access_token=|(?:^|[?&])code=/.test(location.hash.slice(1) + '&' + location.search.slice(1)); }
  function istemci() {
    if (YEREL_SB) {
      var g = window.supabase;
      return g && typeof g.createClient === 'function' ? Promise.resolve(g.createClient(URL_, ANON)) : Promise.reject(new Error('yerel supabase-js yüklenmedi'));
    }
    return import(SB_MODUL).then(function (m) { return m.createClient(URL_, ANON); });
  }
  function tazele() {
    if (oku() || !(yenilenebilir() || izinDonusu())) return Promise.resolve(oku());
    return istemci().then(function (sb) { return sb.auth.getSession(); }).then(function () { return oku(); }, function () { return null; });
  }

  function kapi(sec) {
    var o = oku(); if (o) { try { sessionStorage.removeItem(DON); } catch (e) {} return o; }
    /* yenilenebilir giriş ya da Google izninden dönüş: kabuk tazele() ile yeniler, karar sonra verilir */
    if ((yenilenebilir() || izinDonusu()) && sec && sec.ornek) { document.documentElement.setAttribute('data-oturum', 'tazele'); return null; }
    /* /app (KİKS §EB): girişsiz ziyaretçi kabuğu nötr örnek kipte görür; giriş ilk eylemde açılır (girisAc). Teşhis ekranı da kabuğun içinde (?teshis=1). */
    if (sec && sec.ornek) { document.documentElement.setAttribute('data-oturum', 'ornek'); return null; }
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

  /* Çıkış: eski uygulamanın çıkışıyla aynı yerel temizlik (doSignOut) + sunucu oturumunu kapat. */
  function cikis() {
    var o = oku();
    var son = function () {
      try { [ANAHTAR, 'recla.session_id', 'recla.binding', 'rc_state_v3', 'recla.last_owner_id'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
      location.replace('/app');
    };
    if (!o) { son(); return; }
    fetch(URL_ + '/auth/v1/logout', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + o.token } }).then(son, son);
  }

  /* Giriş: Google ile, eski uygulamanın girişiyle aynı sağlayıcı ve sürüm; dönüş /app'e, sonra çağıran sayfaya (recla.kabuk_don).
     Kabuk dışındaki sayfa (/app/sistem/…) girişi /app#giris üzerinden açar. Çerçeve içindeyse aynı kökenli üst pencere yönlenir. */
  function girisAc() {
    var k = location;
    try { if (window.top && window.top !== window && window.top.location.origin === location.origin) k = window.top.location; } catch (e) {}
    try { sessionStorage.setItem(DON, String(Date.now())); if (!/^\/app\/?$/.test(k.pathname)) localStorage.setItem(DON, k.pathname + k.search); } catch (e) {}
    if (k !== location || !/^\/app\/?$/.test(location.pathname)) { k.assign(GIRIS); return Promise.resolve(); }
    return istemci().then(function (sb) { return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/app' } }); });
  }
  /* Adım yükseltme (#606, /app/recla): taze Google girişi. Bu cihazdaki oturum kapanır (scope=local; öteki cihazlar
     etkilenmez), Google hesap seçici açılır; dönüş /app üzerinden çağıran sayfaya (recla.kabuk_don). Sunucu amr oauth
     zaman damgasıyla son 10 dakikayı ölçer. Google 'prompt=login' değerini tanımaz; belgelenen 'select_account' kullanılır. */
  function tazeGiris() {
    var o = oku();
    try { sessionStorage.setItem(DON, String(Date.now())); localStorage.setItem(DON, location.pathname + location.search); } catch (e) {}
    var kapat = o ? fetch(URL_ + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + o.token } }).then(null, function () {}) : Promise.resolve();
    return kapat.then(function () {
      try { localStorage.removeItem(ANAHTAR); } catch (e) {}
      return istemci();
    }).then(function (sb) {
      return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/app', queryParams: { prompt: 'select_account' } } });
    });
  }
  /* Girişten dönüş: kabuğa dönüldükten sonra çağıran sayfaya geçilir (yalnız /app altı) */
  function donus() {
    var don = null; try { don = localStorage.getItem(DON); localStorage.removeItem(DON); } catch (e) {}
    return don && /^\/app\//.test(don) ? don : null;
  }

  window.RC_OTURUM = { oku: oku, kapi: kapi, girisAc: girisAc, tazeGiris: tazeGiris, tazele: tazele, donus: donus, izinDonusu: izinDonusu, iste: iste, cikis: cikis, URL: URL_, ANON: ANON, ANAHTAR: ANAHTAR, DON: DON, GIRIS: GIRIS };
})();
