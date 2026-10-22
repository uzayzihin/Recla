/* /app kabuğu · ayarlar ve bağla (aşama 3): işletme kaydı · kanallar (Email · WhatsApp, plan kilidi) · onay bildirimleri.
   Uçlar ve metinler eski uygulamanınkiyle aynı; kanal satırında gizli değer istenmez, ekrana yalnız durum ve bağlı adres gelir.
   Girişsiz örnek kipte örnek kayıt "örnek" işaretli görünür; her eylem girişi açar, okuma/yazma isteği yok. */
(function () {
  'use strict';
  var d = document;
  var KANAL_PLAN = { email: 'free', instagram: 'pro', whatsapp: 'business' };
  var PLAN_SIRA = { free: 0, pro: 1, business: 2 };
  function planIzin(plan, tur) { return (PLAN_SIRA[plan || 'free'] || 0) >= (PLAN_SIRA[KANAL_PLAN[tur] || 'free'] || 0); }
  var PLAN_ADI = { free: 'Classic', pro: 'Pro', business: 'Business' };
  var KANAL_PLAN_ADI = { email: 'Email', instagram: 'Instagram DM', whatsapp: 'WhatsApp Business' };
  function kanalDurum(c) { return !c || !c.durum || c.durum === 'disconnected' ? 'Bağlı değil' : c.durum === 'pending' ? 'Bekliyor' : c.aktif ? 'Bağlı, aktif' : 'Bağlı, kapalı'; }
  var BILDIRIM_YAZI = {
    acik: 'Açık. Robot onay istediğinde bu cihaza bildirim gelir.',
    kapali: 'Robot dışarıya bir şey göndermeden önce bu cihaza bildirim gelsin.',
    reddedildi: 'İzin verilmedi. iPhone Ayarlar → Bildirimler → Recla\'dan açabilirsin.',
    izin_yok: 'İzin verilmedi. iPhone Ayarlar → Bildirimler → Recla\'dan açabilirsin.',
    desteklenmiyor: 'Bu tarayıcı bildirim desteklemiyor. iPhone\'da iOS 16.4 ya da üstü gerekir.',
    ana_ekran: 'iPhone\'da bildirim yalnız ana ekrana eklenmiş uygulamaya gelir: Safari\'de Paylaş → Ana Ekrana Ekle, sonra ana ekrandaki Recla simgesinden aç ve buraya dön.',
    anahtar_yok: 'Bildirim anahtarı henüz kurulmadı (sunucu ayarı eksik).'
  };
  function ornekAyar(ad) { return { ornek: true, isletme: { ad: ad, icp: 'örnek', sehir: 'örnek', wa: '', plan: '' }, kanal: {} }; }
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function dugme(c, m, f) { var b = el('button', c, m); b.type = 'button'; b.addEventListener('click', f); return b; }
  function ornekIsaret(ne) { var s = el('span', 'a-onay-ornek', 'örnek'); s.setAttribute('data-ornek', ne); return s; }
  function yer() { var y = el('span', 'a-yer'); y.setAttribute('aria-hidden', 'true'); return y; }
  function bas(kap, m, ornek, ne) { var h = el('h2', 'a-grup-bas a-onay-bas'); h.appendChild(el('span', null, m)); if (ornek) h.appendChild(ornekIsaret(ne)); kap.appendChild(h); }
  function durumYeri(kap) { var p = el('p', 'a-onay-durum'); p.setAttribute('role', 'status'); kap.appendChild(p); return p; }

  /* sec: { ornek, giris (girişi açar), K (veri katmanı), sonra (kayıt sonrası yeniden okuma) } */
  function Isletme(kap, a, sec) {
    var duzen = null, durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status');
    var SATIR = [['ad', 'İşletme adı'], ['icp', 'ICP (kime satılıyor)'], ['sehir', 'Şehir']];
    function ciz() {
      kap.textContent = ''; var i = a.isletme || {}, ornek = !!(a.ornek || sec.ornek);
      var g = el('div', 'a-ayar'); g.setAttribute('data-ayar', 'isletme'); kap.appendChild(g); bas(g, 'İşletme', ornek, 'ayar');
      if (duzen) {
        SATIR.forEach(function (x) {
          var l = el('label', 'a-ayar-alan'); l.appendChild(el('span', 'a-ayar-et', x[1]));
          var inp = el('input', 'a-ayar-girdi'); inp.value = duzen[x[0]] || ''; inp.setAttribute('aria-label', x[1]);
          inp.addEventListener('input', function () { duzen[x[0]] = inp.value; }); l.appendChild(inp); g.appendChild(l);
        });
        var ar = el('div', 'a-onay-arac'); ar.appendChild(dugme('a-acik-dugme', 'Vazgeç', function () { duzen = null; ciz(); }));
        ar.appendChild(dugme('a-koyu-dugme', 'Kaydet', kaydet)); g.appendChild(ar);
      } else {
        var ul = el('dl', 'a-ayar-liste'); g.appendChild(ul);
        SATIR.concat([['wa', 'WhatsApp telefonu']]).forEach(function (x) { ul.appendChild(el('dt', null, x[1])); var dd = el('dd'); if (i[x[0]]) dd.textContent = i[x[0]]; else dd.appendChild(yer()); ul.appendChild(dd); });
        ul.appendChild(el('dt', null, 'Site · adres')); var s = el('dd', 'a-ayar-yok'); s.appendChild(yer()); s.appendChild(d.createTextNode(' · kayıtta alan yok')); ul.appendChild(s);
        var b = dugme('a-acik-dugme', 'Düzenle', function () { if (ornek) { sec.giris(); return; } duzen = { ad: i.ad, icp: i.icp, sehir: i.sehir }; ciz(); });
        b.setAttribute('data-ayar-duzenle', ''); g.appendChild(b);
      }
      g.appendChild(durum);
    }
    function kaydet() {
      if (a.ornek || sec.ornek) { sec.giris(); return; }
      sec.K.isletmeKaydet(duzen).then(function () { return sec.K.ayarOku(); }).then(function (y) {
        if (y) a = y; duzen = null; ciz(); durum.textContent = 'Kaydedildi.'; if (sec.sonra) sec.sonra(a);
      }, function (h) { durum.textContent = 'Kaydedilemedi: ' + (h && h.message || h); });
    }
    ciz();
  }

  function yukselt(kap, plan, tur) {
    var gerek = KANAL_PLAN[tur] || 'pro', kanal = KANAL_PLAN_ADI[tur] || tur, mevcut = plan || 'free';
    var t = el('div', 'a-ayar-yukselt'); t.setAttribute('data-yukselt', tur);
    t.appendChild(el('b', null, kanal + ' kanalı kilitli'));
    t.appendChild(el('p', 'a-ayar-et', 'Mevcut plan: ' + (PLAN_ADI[mevcut] || 'Classic') + '. ' + kanal + ' için ' + (gerek === 'pro' ? 'Pro' : 'Business') + ' gerek.'));
    var dl = el('dl', 'a-ayar-liste');
    [['free', ['Email']], ['pro', ['Email', 'Instagram DM']], ['business', ['Email', 'Instagram DM', 'WhatsApp Business']]].forEach(function (x) {
      dl.appendChild(el('dt', null, PLAN_ADI[x[0]] + (x[0] === mevcut ? ' · Mevcut plan' : x[0] === gerek ? ' · Gerekli' : ''))); dl.appendChild(el('dd', null, x[1].join(' · ')));
    });
    t.appendChild(dl);
    t.appendChild(el('p', 'a-ayar-et', 'Recla bugün çevrim içi ödeme almıyor; ödeme e-fatura ve banka havalesiyle yapılır; kart bilgisi alınmaz ve saklanmaz.'));
    kap.appendChild(t);
  }

  function Kanallar(kap, a, sec) {
    var mesgul = null, durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status');
    function ciz() {
      kap.textContent = ''; var ornek = !!(a.ornek || sec.ornek), plan = (a.isletme || {}).plan || 'free';
      var g = el('div', 'a-ayar'); g.setAttribute('data-ayar', 'kanal'); kap.appendChild(g); bas(g, 'Kanallar', ornek, 'ayar');
      [['Email', 'email'], ['WhatsApp', 'whatsapp']].forEach(function (x) {
        var tur = x[1], c = (a.kanal || {})[tur], bagli = c && c.durum === 'connected';
        var s = el('div', 'a-ayar-kanal'); s.setAttribute('data-kanal', tur); var m = el('span', 'a-ayar-metin'); m.appendChild(el('b', null, x[0])); s.appendChild(m);
        if (!planIzin(plan, tur)) {
          var gerek = KANAL_PLAN[tur] || 'pro'; s.setAttribute('data-kilit', '');
          m.appendChild(el('span', 'a-ayar-et', '🔒 ' + gerek.charAt(0).toUpperCase() + gerek.slice(1) + ' tier'));
          var y = dugme('a-acik-dugme', 'Yükselt', function () { var v = g.querySelector('[data-yukselt]'); if (v) v.remove(); else yukselt(g, plan, tur); });
          y.setAttribute('data-yukselt-ac', tur); s.appendChild(y); g.appendChild(s); return;
        }
        m.appendChild(el('span', 'a-ayar-et', kanalDurum(c) + (bagli && c.kimlik && !ornek ? ' · ' + c.kimlik : '')));
        if (bagli) {
          var sw = dugme('a-ayar-anahtar', null, function () { if (mesgul) return; ac(tur, c); }); sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', c.aktif ? 'true' : 'false'); sw.setAttribute('aria-label', x[0]); s.appendChild(sw);
        } else if (!(c && c.durum === 'pending')) {
          var b = dugme('a-koyu-dugme', mesgul === tur ? 'Bağlanıyor...' : 'Bağla', function () { bagla(tur); }); b.setAttribute('data-bagla', tur); b.disabled = mesgul === tur; s.appendChild(b);
        }
        g.appendChild(s);
      });
      g.appendChild(durum);
    }
    function bagla(tur) {
      if (a.ornek || sec.ornek) { sec.giris(); return; }
      if (tur !== 'email') { durum.textContent = 'WhatsApp bağlama: 360dialog kayıt akışı yakında.'; return; }
      mesgul = tur; ciz();
      sec.K.gmailBagla().then(null, function (h) { mesgul = null; ciz(); durum.textContent = 'OAuth başlatılamadı: ' + (h && h.message || h); });
    }
    function ac(tur, c) {
      if (a.ornek || sec.ornek) { sec.giris(); return; }
      mesgul = tur;
      sec.K.kanalAktif(tur, !c.aktif).then(function () { return sec.K.ayarOku(); }).then(function (y) { mesgul = null; if (y) a = y; ciz(); if (sec.sonra) sec.sonra(a); },
        function (h) { mesgul = null; ciz(); durum.textContent = 'Kaydedilemedi: ' + (h && h.message || h); });
    }
    ciz();
    return { durum: function (m) { durum.textContent = m; } };
  }

  function Bildirim(kap, a, sec) {
    var ornek = !!(a.ornek || sec.ornek), dur = null;
    function ciz() {
      kap.textContent = '';
      var g = el('div', 'a-ayar'); g.setAttribute('data-ayar', 'bildirim'); kap.appendChild(g); bas(g, 'Onay bildirimleri', false);
      g.appendChild(el('p', 'a-ayar-et', BILDIRIM_YAZI[dur || 'kapali']));
      if ((dur || 'kapali') === 'kapali') { var b = dugme('a-koyu-dugme', 'Bildirimleri aç', ac); b.setAttribute('data-bildirim-ac', ''); g.appendChild(b); }
    }
    function ac() {
      if (ornek) { sec.giris(); return; }
      sec.K.bildirimAc().then(function (s) { dur = s.durum; ciz(); }, function (h) { ciz(); kap.appendChild(el('p', 'a-onay-durum', 'Açılamadı: ' + (h && h.message || h))); });
    }
    ciz();
    if (!ornek && sec.K.bildirimDurum) sec.K.bildirimDurum().then(function (x) { dur = x; ciz(); }, function () {});
  }

  window.RC_KABUK_AYAR = { Isletme: Isletme, Kanallar: Kanallar, Bildirim: Bildirim, ornekAyar: ornekAyar, planIzin: planIzin, BILDIRIM_YAZI: BILDIRIM_YAZI };
})();
