/* /app kabuğu (KİKS §EO · §EQ): claude.ai anatomili kabuk (magician-app.js) gerçek kayda ve sohbet ucuna bağlanır.
   Girişsiz (§EB): kabuk vitrin metinleriyle açılır, sahte veri yok; her eylem (yazma · Google ile devam) girişi açar.
   Girişli: Aktif İşler = sohbetlerin · Onay = onay bekleyenler · Müşteriler = müşteri kayıtların · Raporlar = sayıların; yazma kutusu
   claude-proxy /chat ucuna gider (§EH aşama 1, hazır cevap yok). Onay dokunuşu · ayarlar/bağla · karşılama sonraki aşamalarda. */
(function () {
  'use strict';
  var d = document, k = d.documentElement, O = window.RC_OTURUM, K = window.RC_KABUK;
  var GERCEK = false, oturumId = null, kes = null, son = null;
  var kip = function () { return k.getAttribute('data-oturum'); };
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }

  /* ekran: magician-app.js'in git() davranışı (çekmece kapanır, tek ekran görünür) */
  function ekran(ad) {
    [].forEach.call(d.querySelectorAll('[data-ekran]'), function (e) { e.hidden = e.getAttribute('data-ekran') !== ad; });
    var c = d.querySelector('[data-cekmece]'); if (c) c.classList.remove('a-acik');
    var x = d.querySelector('[data-cekmece-x]'); if (x) x.hidden = true;
  }

  /* Oturumu kapat: girişli → çıkış; girişsiz → giriş */
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cikis]'); if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (GERCEK) O.cikis(); else O.girisAc();
  }, true);
  /* giriş: "Google ile devam et" ve örnek kipteki yazma kutusu */
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.a-kapi-dugme[href="/app"]'); if (!t) return;
    e.preventDefault(); O.girisAc();
  }, true);
  d.addEventListener('submit', function (e) {
    if (!e.target.matches || !e.target.matches('[data-kutu]')) return;
    if (!GERCEK) { e.preventDefault(); e.stopImmediatePropagation(); O.girisAc(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var y = e.target.querySelector('[data-yazi]'); var v = ((y && y.value) || '').trim(); if (!v) return;
    y.value = ''; y.dispatchEvent(new Event('input', { bubbles: true }));
    sor(v, e.target.closest('[data-ekran="sohbet"]') ? 'devam' : 'yeni');
  }, true);

  /* ── girişli çizim ── */
  var DURUM = { yeni: 'Yeni', kuyruk: 'Yeni', ulasildi: 'yazıldı', cevap: 'cevap geldi', gorusuyor: 'görüşme', randevu: 'görüşme', kazanildi: 'kazanıldı' };
  var KANAL = { posta: 'E-posta', wa: 'WhatsApp', site: 'Site', magaza: 'App Store' };
  function kapiYerine(adEkran, cizici) {
    var s = d.querySelector('[data-ekran="' + adEkran + '"]'); if (!s) return;
    var kap = s.querySelector('.a-kapi'); if (!kap) kap = s.querySelector('[data-gercek="' + adEkran + '"]'); if (!kap) return;
    var g = el('div', 'a-gercek'); g.setAttribute('data-gercek', adEkran); cizici(g); kap.replaceWith(g);
  }
  function satirListe(g, satirlar) {
    var ul = el('ul', 'a-evre-liste'); g.appendChild(ul);
    satirlar.forEach(function (x) { var li = el('li', 'a-evre-satir a-iki-satir'); li.appendChild(el('b', null, x[0])); if (x[1]) li.appendChild(el('span', null, x[1])); ul.appendChild(li); });
  }
  function bos(g, bas, alt) { var p = el('p', 'a-kapi-ozet', bas); g.appendChild(p); if (alt) g.appendChild(el('p', 'a-kapi-not', alt)); }
  function aktifCiz(liste) {
    var ana = d.querySelector('[data-aktif-ana]'), anaL = d.querySelector('[data-aktif-ana-liste]'), ck = d.querySelector('[data-aktif-cekmece]');
    var b = d.querySelector('[data-aktif-bos]');
    if (anaL) { anaL.textContent = ''; liste.slice(0, 3).forEach(function (s) { var li = el('li'); li.appendChild(isDugme(s, true)); anaL.appendChild(li); }); }
    if (b) b.hidden = liste.length > 0;
    if (ana) ana.hidden = false;
    if (ck) { ck.textContent = ''; liste.slice(0, 20).forEach(function (s) { ck.appendChild(isDugme(s, false)); }); }
  }
  function isDugme(s, ana) {
    var b = el('button', ana ? 'a-son-oge' : 'a-satir a-satir-yalin'); b.type = 'button'; b.setAttribute('data-sohbet-ac', s.id);
    if (ana) { b.appendChild(el('span', 'a-son-ad', s.ad)); if (s.saat) b.appendChild(el('span', 'a-son-alt', s.saat)); }
    else b.appendChild(el('span', 'a-satir-ad', s.ad));
    return b;
  }
  /* girişsiz vitrin notu ("Girişten sonra bu ekran kendi verinle dolar…") girişli kipte görünmez */
  function vitrinNotuGizle() { [].forEach.call(d.querySelectorAll('.a-kapi-not, .a-son-bos'), function (p) { if (/^Girişten sonra bu ekran/.test((p.textContent || '').trim())) p.hidden = true; }); }
  function ciz(v) {
    son = v; vitrinNotuGizle();
    var pa = d.querySelector('.a-profil-ad'), av = d.querySelector('.a-avatar'), ad = v.kisi || (v.owner && v.owner.ad) || '';
    if (pa && ad) pa.textContent = ad; if (av && ad) av.textContent = ad.charAt(0).toLocaleUpperCase('tr-TR');
    aktifCiz((v.sohbet || []).map(function (s) { return { id: s.id, ad: s.ad, saat: s.saat }; }));
    var orn = d.querySelector('[data-onay-ornek]'); if (orn) orn.remove();
    kapiYerine('onay', function (g) {
      var parti = v.parti || [];
      if (!v.onay.length && !parti.length) { bos(g, 'Şu an onay bekleyen mesaj yok. Bekleyen olunca burada listelenir.'); return; }
      if (parti.length && window.RC_KABUK_ONAY) {
        var kap = el('div', 'a-onay'); g.appendChild(kap);
        RC_KABUK_ONAY.Onay(kap, { ornek: false, partiler: parti, giris: O.girisAc, K: K, sonra: function (l) { v.parti = l; raporCiz(v); } });
      }
      if (v.onay.length) satirListe(g, v.onay.map(function (o) { return [o.kime + ' · ' + (KANAL[o.kanal] || o.kanal), (o.konu ? o.konu + ' · ' : '') + o.metin]; }));
    });
    kapiYerine('musteriler', function (g) {
      if (!v.musteri.length) { bos(g, 'Müşterilerin burada tek listede durur. Şu an boş.'); return; }
      satirListe(g, v.musteri.map(function (m) { return [m.ad, [m.tur, m.ilce, DURUM[m.durum] || m.durum].filter(Boolean).join(' · ')]; }));
    });
    raporCiz(v);
    ayarCiz(v);
    kurulumCiz(v);
    /* işletme katmanı (app-isletme.js): işletme kaydının adı ölçümü olan bir işletmeyle eşleşirse Aktif İşler · Onay · Raporlar o ölçümle */
    if (window.RC_KABUK_ISLETME) RC_KABUK_ISLETME.ciz(v);
  }
  /* kurulum listesi (Ayarlar › Kurulum listesi): girişli kayıttan, girişsiz örnek kipte örnek */
  function kurulumCiz(v) { var U = window.RC_KABUK_KURULUM, yer = d.querySelector('[data-kurulum]'); if (U && yer) U.Kurulum(yer, v || null); }
  /* aşama 3: işletme kaydı · kanallar · bildirim · hesap (girişli: gerçek kayıt; girişsiz: örnek kayıt, eylem girişi açar) */
  var kanalKutu = null;
  function ayarCiz(v) {
    var A = window.RC_KABUK_AYAR; if (!A) return;
    var a = v ? v.ayar : null, ornek = !v;
    if (ornek) a = A.ornekAyar('Örnek İşletme'); if (!a) return;
    var sec = { ornek: ornek, giris: O.girisAc, K: K, sonra: function (y) { if (v) { v.ayar = y; ayarCiz(v); } } };
    var ik = d.querySelector('[data-ayar-isletme]'); if (ik) A.Isletme(ik, a, sec);
    var i = a.isletme || {}, eksik = d.querySelector('[data-isletme-eksik]'); if (eksik) eksik.hidden = !ornek && !!(i.site || (i.ad && i.icp && i.sehir));
    var he = d.querySelector('[data-hesap-eposta]'), ho = d.querySelector('[data-hesap-ornek]');
    if (ho) ho.hidden = !ornek; if (he && !ornek && v.oturum && v.oturum.eposta) he.textContent = v.oturum.eposta;
    if (ornek) return;
    var bk = d.querySelector('[data-ayar-baglanti]'); if (!bk) return;
    var vit = d.querySelector('[data-baglanti-vitrin]'); if (vit) vit.hidden = true;
    bk.textContent = ''; var kk = el('div'), bb = el('div'); bk.appendChild(kk); bk.appendChild(bb);
    kanalKutu = A.Kanallar(kk, a, sec); A.Bildirim(bb, a, sec);
    var bos = d.querySelector('[data-baglanti-bos]'), kn = a.kanal || {}; if (bos) bos.hidden = Object.keys(kn).some(function (t) { return kn[t] && kn[t].durum === 'connected'; });
    if (a.bag) { var bg = a.bag; a.bag = null; var g = d.querySelector('[data-git="baglantilar"]'); if (g) g.click(); kanalKutu.durum(bg === 'baglandi' ? 'Email bağlandı.' : 'Bağlama kaydedilemedi.'); }
  }
  /* §FH: zamanlanan parti (parti_durumu 'scheduled') onaylıdır, "onay bekliyor" sayılmaz */
  function bekleyenParti(l) { return (l || []).filter(function (x) { return x.parti_durumu !== 'scheduled'; }); }
  function raporCiz(v) {
    kapiYerine('raporlar', function (g) {
      satirListe(g, [['müşteri', String(v.musteri.length)], ['onay bekliyor', String(v.onay.length + bekleyenParti(v.parti).length)], ['cevap', String(v.cevap.length)], ['kazanılan', String(v.gun.kazanilan)]]);
    });
  }
  /* girişsiz örnek kip: Onay ekranında örnek parti ("örnek" işaretli); her dokunuş girişi açar, dış istek yok */
  function ornekOnay() {
    var s = d.querySelector('[data-ekran="onay"] .a-liste-govde'); if (!s || !window.RC_KABUK_ONAY || s.querySelector('[data-onay-ornek]')) return;
    var kap = el('div', 'a-onay'); kap.setAttribute('data-onay-ornek', ''); s.insertBefore(kap, s.firstChild);
    RC_KABUK_ONAY.Onay(kap, { ornek: true, partiler: RC_KABUK_ONAY.ornekParti('Örnek İşletme'), giris: O.girisAc, K: K });
    /* örnek kart varken boş durum cümlesi aynı ekranda durmaz */
    var b5 = d.querySelector('[data-ekran="onay"] [data-onay-bos]'); if (b5) b5.hidden = true;
  }

  /* girişli Projeler: proje kaydı henüz yok → boş durum metni hizmet listesinin üstünde (magician-app.js listeyi her açılışta yeniden çizer) */
  var PROJE_BOS = 'Henüz proje yok. Aynı amaca giden işler burada tek başlık altında toplanır.';
  function projeBos() {
    var k = d.querySelector('[data-projeler]'); if (!k || !GERCEK || k.querySelector('[data-proje-bos]')) return;
    var p = el('p', 'a-son-bos', PROJE_BOS); p.setAttribute('data-proje-bos', ''); k.insertBefore(p, k.firstChild);
  }
  if (window.MutationObserver) { var pk = d.querySelector('[data-projeler]'); if (pk) new MutationObserver(projeBos).observe(pk, { childList: true }); }

  /* ── sohbet: claude-proxy /chat (§EH aşama 1) ── */
  function mesajKutusu(temizle) { var m = d.querySelector('[data-ekran="sohbet"] [data-mesajlar]'); if (m && temizle) m.textContent = ''; return m; }
  function balon(m, metin) { var b = el('div', 'a-balon', metin); m.appendChild(b); m.scrollTop = m.scrollHeight; }
  function cevap(m) { var c = el('div', 'a-yanit'); var p = el('p'); c.appendChild(p); m.appendChild(c); return p; }
  function hata(m, metin) { var c = el('div', 'a-cevap a-cevap-hata', metin); c.setAttribute('role', 'status'); m.appendChild(c); m.scrollTop = m.scrollHeight; }
  /* taslak kuran sohbet aracından sonra: Onay bekleyenler kartı kabuğun Onay ekranına götürür */
  var TASLAK_ARAC = /^recla_(?:send_batch|send_email|send_reply|approve_batch)$/;
  function onayKarti(m, n) {
    var k = el('div', 'a-onay-sohbet'); k.appendChild(el('b', null, 'Onay bekleyenler')); k.appendChild(el('span', null, n + ' taslak'));
    var b = el('button', 'a-koyu-dugme', 'Onay\'ı aç'); b.type = 'button'; b.setAttribute('data-onay-ac', '');
    b.addEventListener('click', function () { var g = d.querySelector('[data-git="onay"]'); if (g) g.click(); });
    k.appendChild(b); m.appendChild(k); m.scrollTop = m.scrollHeight;
  }
  function sor(metin, tur) {
    if (tur === 'yeni') oturumId = null;
    ekran('sohbet');
    var bas = d.querySelector('[data-sohbet-baslik]'); if (bas && tur === 'yeni') bas.textContent = metin.slice(0, 60);
    var m = mesajKutusu(tur === 'yeni'); if (!m) return;
    balon(m, metin);
    var p = null, araclar = {}, taslak = false;
    if (kes) { try { kes(); } catch (e) {} kes = null; }
    K.sohbet(metin, oturumId, function (x) {
      if (x.tur === 'oturum') oturumId = x.id;
      else if (x.tur === 'arac') araclar[x.id] = x.ad;
      else if (x.tur === 'arac_bitti') { if (!x.hata && TASLAK_ARAC.test(araclar[x.id] || '')) taslak = true; }
      else if (x.tur === 'metin') { if (!p) p = cevap(m); p.textContent += x.parca; m.scrollTop = m.scrollHeight; }
      else if (x.tur === 'hata') hata(m, '████ ' + x.mesaj);
      else if (x.tur === 'sinir') { var q = cevap(m); q.textContent = x.mesaj; }
    }, function (f) { kes = f; }).then(function () { kes = null; return K.yukle().then(function (v) {
        if (!v || !v.owner) return;
        ciz(v);
        if (taslak && (v.parti || []).length) onayKarti(m, v.parti.length);
      }); },
      function (h) { kes = null; if (!(h && h.name === 'AbortError')) hata(m, '████ ' + (h && h.message || h)); });
  }
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-sohbet-ac]'); if (!t || !GERCEK) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var id = t.getAttribute('data-sohbet-ac'); oturumId = id; ekran('sohbet');
    var bas = d.querySelector('[data-sohbet-baslik]'); if (bas) bas.textContent = (t.textContent || '').trim().slice(0, 60);
    var m = mesajKutusu(true);
    K.mesajlar(id).then(function (l) { l.forEach(function (x) { if (x.kim === 's') balon(m, x.metin); else cevap(m).textContent = x.metin; }); });
  }, true);

  /* karşılama (aşama 4 · tek alan): ilk girişte web sitesi adresi yoksa sohbet ekranında; kayıttan sonra ilk komut
     yazma kutusuna kurulur, gönderilmez */
  function karsilamaBak(v) {
    var Y = window.RC_KABUK_KARSILAMA; if (!Y || !Y.gerekli(v)) return;
    ekran('sohbet'); var m = mesajKutusu(true); if (!m) return;
    var T = window.RC_KABUK_TESHIS;
    Y.Karsilama(m, v, { K: K, uid: v.oturum.uid, teshis: T ? function (kap, site, devam) { T.Teshis(kap, site, { kaydet: K.teshisKaydet, devam: devam }); } : null, bitti: function (komut) {
      ekran('yeni'); var y = d.querySelector('[data-ekran="yeni"] [data-yazi]'); if (!y) return;
      y.value = komut; y.dispatchEvent(new Event('input', { bubbles: true })); try { y.focus({ preventScroll: true }); } catch (e) {}
      K.yukle().then(function (x) { if (x && x.owner) { ciz(x); teshisBak(x); } });
    } });
  }

  /* site teşhisi (recla-bilinc#833): girişli hesapta «Teşhis» ekranı örnek akış yerine hesabın kendi teşhisini gösterir
     (kayıtlı sonuç ya da kayıtlı adresle yeni teşhis); çekmeceye «Site teşhisi» satırı yalnız girişli kipte eklenir */
  function teshisBak(v) {
    var T = window.RC_KABUK_TESHIS, Y = window.RC_KABUK_KARSILAMA; if (!T) return;
    var e = d.querySelector('[data-ekran="teshis"]'), g = e && e.querySelector('.a-teshis-govde'); if (!g) return;
    var bas = e.querySelector('.a-oturum-baslik span'); if (bas) bas.textContent = 'Site teşhisi';
    e.setAttribute('aria-label', 'Site teşhisi'); g.setAttribute('data-teshis-hesap', '');
    T.Panel(g, v, { kaydet: K.teshisKaydet, adres: Y ? Y.adres : null });
    var s = d.querySelector('[data-kip-satir="sohbet"] .a-satirlar');
    if (s && !s.querySelector('[data-git="teshis"]')) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'a-satir'; b.setAttribute('data-git', 'teshis');
      var si = d.createElement('span'); si.className = 'a-satir-simge';
      var NS = 'http://www.w3.org/2000/svg', svg = d.createElementNS(NS, 'svg'); svg.setAttribute('width', '20'); svg.setAttribute('height', '20'); svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('aria-hidden', 'true');
      [['circle', { cx: '9', cy: '9', r: '5.75' }], ['path', { d: 'm13.25 13.25 3.5 3.5M6.75 9l1.6 1.6 3-3.2' }]].forEach(function (x) {
        var e = d.createElementNS(NS, x[0]); Object.keys(x[1]).forEach(function (k) { e.setAttribute(k, x[1][k]); });
        e.setAttribute('fill', 'none'); e.setAttribute('stroke', 'currentColor'); e.setAttribute('stroke-width', '1.4'); e.setAttribute('stroke-linecap', 'round'); e.setAttribute('stroke-linejoin', 'round'); svg.appendChild(e); });
      si.appendChild(svg);
      var ad = d.createElement('span'); ad.className = 'a-satir-ad'; ad.textContent = 'Site teşhisi';
      b.appendChild(si); b.appendChild(ad); s.appendChild(b);
    }
  }

  /* ── açılış ── */
  function devam() {
    GERCEK = true; k.removeAttribute('data-oturum'); k.setAttribute('data-kayit', 'okunuyor');
    var don = O.donus(); if (don) { location.replace(don); return; }
    if (location.hash === '#giris') history.replaceState(null, '', '/app');
    K.yukle().then(function (v) { k.setAttribute('data-kayit', v && v.owner ? 'var' : 'yok'); if (v && v.owner) teshisBak(v); if (v && v.owner) { ciz(v); karsilamaBak(v); } },
      function (h) { k.setAttribute('data-kayit', 'yok'); console.warn('[kabuk] kayıt okunamadı: ' + (h && h.message || h)); });
  }
  /* eski adreslerin yönlendirme çapası (/app#sistemler · /app#ayarlar) ilgili ekranı açar; /app#onay = sunucunun
     iş ortağına verdiği Onay ekranı bağlantısı (claude-proxy ONAY_EKRANI_ADRESI, WA komutu · sohbet onayı · taslak cevapları) */
  var CAPA = { sistemler: '[data-git="sistemler"]', ayarlar: '[data-sayfa-ac="uc"]', onay: '[data-git="onay"]' };
  function capaAc() {
    var h = CAPA[(location.hash || '').slice(1)]; if (!h) return;
    var b = d.querySelector(h); if (!b) return;
    history.replaceState(null, '', '/app'); b.click();
  }
  /* eski uygulamadan kalan servis çalışanı: yeni sürüm (eski önbelleği silen) hemen insin; kayıt ve bildirim aboneliği korunur */
  function swTazele() {
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) navigator.serviceWorker.getRegistrations().then(function (l) { l.forEach(function (r) { r.update(); }); }, function () {}); } catch (e) {}
  }
  function basla() {
    swTazele();
    capaAc();
    if (O.oku()) { devam(); return; }
    if (kip() === 'ornek') { ornekOnay(); ayarCiz(null); kurulumCiz(null); }
    if (kip() === 'tazele' || location.hash === '#giris') {
      O.tazele().then(function (o) {
        if (o) { if (O.izinDonusu()) { location.replace(O.donus() || '/app'); return; } devam(); return; }
        k.setAttribute('data-oturum', 'ornek'); ornekOnay(); ayarCiz(null); kurulumCiz(null);
        if (location.hash === '#giris') O.girisAc();
      });
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', basla); else basla();
  window.RC_KABUK_CLAUDE = { ciz: ciz, sor: sor, ekran: ekran };
})();
