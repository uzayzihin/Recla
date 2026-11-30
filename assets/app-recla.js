(function () {
  'use strict';
  var O = window.RC_OTURUM, kok = document.documentElement;
  var FN = O.URL + '/functions/v1/orkestra-uzak';
  var D = { anlik: null, guncellendi: null, sec: null, sohbet: {}, ara: '' };
  var $ = function (s) { return document.querySelector(s); };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function gh(u) { return typeof u === 'string' && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+(#[\w-]+)?$/.test(u) ? u : null; }
  function saat(s) { var t = Date.parse(s); if (!t) return ''; var d = new Date(t); return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function bildir(m, hata) { var b = $('#bildirim'); b.textContent = m; b.className = 'bildirim' + (hata ? ' hata' : ''); b.hidden = false; clearTimeout(bildir.z); bildir.z = setTimeout(function () { b.hidden = true; }, hata ? 6000 : 3000); }
  function yetkisiz() { kok.setAttribute('data-yetki', 'yok'); document.title = 'Recla'; D = null; }

  var TAZE_YAZI = {
    oturum_eski: 'Oturum 3 saati geçti. Devam etmek için Google ile yeniden doğrula.',
    taze_giris: 'Bu işlem için son 10 dakika içinde yeniden Google doğrulaması gerekir.',
    taze_okuma: 'Sohbeti okumak için son 30 dakika içinde yeniden Google doğrulaması gerekir.',
    onden: 'İstem, yeni orkestra ve devam için son 10 dakika içinde Google doğrulaması gerekir.'
  };
  function tazeIste(neden) {
    if (neden === 'oturum_eski' || kok.getAttribute('data-yetki') !== 'var') { kok.setAttribute('data-yetki', 'taze'); return; }
    $('#tazeYazi').textContent = TAZE_YAZI[neden] || TAZE_YAZI.taze_giris;
    $('#tazeSerit').hidden = false;
  }

  function nonce() { var a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  function cagir(yol, govde) {
    return O.tazele().then(function (o) {
      if (!o) { kok.setAttribute('data-yetki', 'giris'); throw { durum: 401 }; }
      return fetch(FN + yol, {
        method: govde ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { Authorization: 'Bearer ' + o.token, apikey: O.ANON, 'Content-Type': 'application/json' },
        body: govde ? JSON.stringify(govde) : undefined
      });
    }).then(function (r) {
      if (r.status === 403) { yetkisiz(); throw { durum: 403 }; }
      if (r.status === 401) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          if (j && j.yeniden_dogrula === true) { tazeIste(j.neden); throw { durum: 401, taze: true, j: j }; }
          throw { durum: 401, j: j };
        });
      }
      return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} if (!r.ok) throw { durum: r.status, j: j }; return j; });
    });
  }

  /* Komut: izinli uç + gövde + tek kullanımlık nonce; sonuç 2 sn'de bir sorulur (ömür 120 sn). */
  function komut(uc, govde) {
    return cagir('/komut', { uc: uc, govde: govde, nonce: nonce() }).then(function (r) {
      var bas = Date.now();
      return new Promise(function (coz, red) {
        (function sor() {
          cagir('/komut?id=' + encodeURIComponent(r.id)).then(function (k) {
            if (k.durum === 'bekliyor' || k.durum === 'alindi') {
              if (Date.now() - bas > 130000) return red(new Error('Mac ajanı komutu almadı (bilgisayar kapalı ya da ajan durmuş).'));
              return setTimeout(sor, 2000);
            }
            if (k.durum === 'tamam') return coz(k.sonuc || {});
            red(new Error(k.durum === 'suresi_gecti' ? 'Komutun süresi geçti; Mac ajanı 120 sn içinde almadı.' : ((k.sonuc && k.sonuc.yanit && k.sonuc.yanit.hata) || k.durum)));
          }, red);
        })();
      });
    }, function (h) {
      throw new Error(h && h.taze ? (TAZE_YAZI[h.j && h.j.neden] || TAZE_YAZI.taze_giris) : h && h.durum === 429 ? 'Dakikada en çok 30 komut.' : ((h && h.j && h.j.hata) || 'Komut gönderilemedi.'));
    });
  }

  /* ---------- çizim ---------- */
  function orkestralar() { var a = D.anlik && D.anlik.orkestralar; return (a && a.orkestralar) || []; }
  function satirCiz(o) {
    var alt = o.durum_yazi || '';
    return '<button type="button" class="satir" data-id="' + esc(o.id) + '"' + (D.sec === o.id ? ' aria-current="true"' : '') + '>' +
      '<span class="isik' + (o.isik === 'yesil' || o.canli ? ' yesil' : '') + '"></span><span style="min-width:0">' +
      '<span class="ad">' + esc(o.ad) + '</span>' + (o.gorev_kaydi ? ' <span class="soluk">#' + esc(o.gorev_kaydi) + '</span>' : '') +
      (o.rozet ? '<span class="rozet">' + esc(o.rozet) + '</span>' : '') + '<span class="alt">' + esc(alt) + '</span></span></button>';
  }
  function listeCiz() {
    var q = D.ara.toLocaleLowerCase('tr'), hepsi = orkestralar().filter(function (o) {
      return !q || [o.ad, o.durum_yazi, o.gorev_kaydi ? '#' + o.gorev_kaydi : ''].join(' ').toLocaleLowerCase('tr').indexOf(q) >= 0;
    });
    var h = '', ust = hepsi.filter(function (o) { return o.ust; })[0];
    if (ust) h += '<div class="bolum-bas">İğneli</div>' + satirCiz(ust);
    var bolumler = (D.anlik && D.anlik.orkestralar && D.anlik.orkestralar.bolumler) || [{ ad: 'Atak' }, { ad: 'Lazer' }, { ad: 'Fokus' }];
    bolumler.forEach(function (b) {
      var ks = hepsi.filter(function (o) { return o.bolum === b.ad && !o.ust; });
      if (ks.length) h += '<div class="bolum-bas bolum-oncelik">' + esc(b.ad) + ' · ' + ks.length + '</div>' + ks.map(satirCiz).join('');
    });
    var kalan = hepsi.filter(function (o) { return !o.ust && !o.bolum; });
    var ig = kalan.filter(function (o) { return o.igneli && !o.kapali; }), cn = kalan.filter(function (o) { return !o.igneli && !o.kapali && o.canli; });
    var ac = kalan.filter(function (o) { return !o.igneli && !o.kapali && !o.canli; }), ka = kalan.filter(function (o) { return o.kapali; });
    if (ig.length) h += '<div class="bolum-bas">İğneli</div>' + ig.map(satirCiz).join('');
    if (cn.length) h += '<div class="bolum-bas">Canlı · ' + cn.length + '</div>' + cn.map(satirCiz).join('');
    if (ac.length) h += '<div class="bolum-bas">Öteki orkestralar</div>' + ac.map(satirCiz).join('');
    if (ka.length) h += '<details><summary class="bolum-bas">Kapananlar · ' + ka.length + '</summary>' + ka.map(satirCiz).join('') + '</details>';
    $('#liste').innerHTML = h || '<p class="soluk">Henüz durum gelmedi. Mac ajanı çalışıyor mu?</p>';
  }
  function secili() { var id = D.sec; return orkestralar().filter(function (o) { return o.id === id; })[0] || orkestralar().filter(function (o) { return o.ust; })[0] || null; }
  function sohbetCiz() {
    var o = secili();
    $('#secAd').textContent = o ? o.ad : 'Üst yönetici';
    var u = o && gh(o.kayit_url);
    $('#secAlt').innerHTML = o ? ((o.gorev_kaydi ? (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">#' + esc(o.gorev_kaydi) + '</a> · ' : '#' + esc(o.gorev_kaydi) + ' · ') : '') + esc(o.durum_yazi || '')) : '';
    var s = (o && (D.sohbet[o.id] || (D.anlik && D.anlik.sohbetler && D.anlik.sohbetler[o.id]))) || null;
    if (!o) { $('#mesajlar').innerHTML = ''; return; }
    if (!s) { $('#mesajlar').innerHTML = '<div><button type="button" id="sohbetGetir">Sohbeti getir</button> <span class="soluk">Mac üstünden okunur (en çok ~20 sn).</span></div>'; return; }
    var m = (s.mesajlar || []).slice(-40);
    $('#mesajlar').innerHTML = m.map(function (x) {
      return '<div class="mesaj"><div class="bas">' + esc(saat(x.saat)) + ' · ' + esc(x.rol || x.kimlik || '') + (x.konu ? ' · ' + esc(x.konu) : '') + '</div>' + esc(x.metin || '') + '</div>';
    }).join('') || '<p class="soluk">Mesaj yok.</p>';
    var mm = $('#mesajlar'); mm.scrollTop = mm.scrollHeight;
  }
  function yanCiz() {
    var a = D.anlik || {}, b = (a.bekleyen && a.bekleyen.bekleyen) || [];
    $('#bekleyen').innerHTML = b.slice(0, 30).map(function (x) {
      var u = gh(x.yorum_url) || gh(x.url);
      return '<div class="kart"><div class="soluk">#' + esc(x.kayit) + ' · ' + esc(x.soran || '') + ' · ' + esc(saat(x.saat)) + '</div>' +
        (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(x.soru) + '</a>' : esc(x.soru)) + '</div>';
    }).join('') || '<p class="soluk">Bekleyen karar yok.</p>';
    var oz = (a.ozet && a.ozet.satirlar) || [];
    $('#ozet').innerHTML = oz.filter(function (x) { return !x.kapali; }).slice(0, 25).map(function (x) {
      var not = (x.son_yorum && x.son_yorum.metin) || (x.bildirim && (x.bildirim.not || x.bildirim.konu)) || x.durum || '';
      return '<div class="kart"><b>' + esc(x.ad) + '</b> <span class="soluk">' + esc(saat(x.son_hareket)) + '</span><div class="soluk">' + esc(not) + '</div></div>';
    }).join('') || '<p class="soluk">—</p>';
    var aktif = (a.durdur && a.durdur.aktif) || [];
    $('#devam').hidden = !aktif.length;
    $('#kirmizi span').textContent = aktif.length ? 'Durduruldu · ' + aktif.length : 'Durdur · 3 sn basılı tut';
  }
  function komutlarCiz(ks) {
    $('#komutlar').innerHTML = (ks || []).slice(0, 10).map(function (k) {
      return '<div class="kart"><b>' + esc(k.uc) + '</b> · ' + esc(k.durum) + ' <span class="soluk">' + esc(saat(k.olusturuldu)) + '</span></div>';
    }).join('') || '<p class="soluk">—</p>';
  }
  function tazelikCiz() {
    var t = Date.parse(D.guncellendi || ''), yas = t ? Math.round((Date.now() - t) / 1000) : null;
    var el = $('#tazelik');
    el.textContent = yas == null ? 'Mac ajanından henüz durum gelmedi.' : 'Mac durumu ' + (yas < 60 ? yas + ' sn' : Math.round(yas / 60) + ' dk') + ' önce';
    el.className = 'bilgi' + (yas == null || yas > 60 ? ' eski' : '');
  }
  /* ---------- üst şerit (G10a, #841): her sayı orkestra_durum.anlik'ten; yoksa "Henüz Ölçülmedi" + sade neden ---------- */
  var HEDEF_MONEY = 90000, NEDEN_AJAN = 'Mac ajanı bu ölçümü henüz göndermiyor';
  /* paket ve ücret Yetkili'nin 30 Kas listesinden (sabit bilgi, ölçüm değil); kullanım yalnız anlik.abonelik'ten */
  var ABONELIK = [
    { ad: 'Claude', paket: '10x', ucret: '200 $/ay' }, { ad: 'Antigravity', paket: '20x', ucret: '200 $/ay' },
    { ad: 'Higgsfield', paket: 'Ultimate · 9.000 kredi', ucret: '375 $/ay' }, { ad: 'Grok', paket: '4x · 2 hesap', ucret: null },
    { ad: 'Claude API kredisi', paket: 'PCS YAZILIM organizasyonu', ucret: '200 $/ay kredi' },
    { ad: 'Google AI Ultra kredisi', paket: 'Recla Kredi · proje recla-kredi', ucret: '100 $/ay kredi (bu ay ₺4.983,71 yüklü)' },
    { ad: 'Gemini Tier 1', paket: 'Recla Olcum · Search ve Maps grounding', ucret: 'ayda 5.000 + 5.000 istek ücretsiz' }
  ];
  var ROLLER = 'İş rolleri (abonelik değil): Alfa · planlayan ve denetleyen (Antigravity) · Core · omurgayı kuran (Claude) · Recla · yüzeyleri kuran (Claude) · Reader · makineleri kuran (Claude)';
  var MOTORLAR = ['ChatGPT', 'Gemini', 'Perplexity', 'Google', 'Bing', 'Claude'], BAYAT_MS = 6 * 3600 * 1000;
  function bayat(z) { var t = Date.parse(z || ''); return !t || Date.now() - t > BAYAT_MS; }
  function olc(neden) { return '<span class="olc">Henüz Ölçülmedi</span><span class="neden">Neden: ' + esc(neden || NEDEN_AJAN) + '</span>'; }
  function sayi(v) { return Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 }); }
  function olcSaat(z) { return z ? '<span class="neden' + (bayat(z) ? ' eski' : '') + '">' + (bayat(z) ? 'ölçüm eski · ' : 'ölçüm ') + esc(saat(z)) + '</span>' : ''; }
  function parca(ad) { var a = D.anlik && D.anlik[ad]; return a && typeof a === 'object' ? a : null; }
  function aramaCiz() {
    var a = parca('arama'), m = a && Array.isArray(a.motorlar) ? a.motorlar : null;
    if (!m || !m.length) { $('#aramaK').innerHTML = olc(a && a.neden); return; }
    $('#aramaK').innerHTML = MOTORLAR.map(function (ad) {
      var x = m.filter(function (y) { return y && y.ad === ad; })[0] || { ad: ad, neden: 'bu motor bu ölçümde yok' };
      var d = x.anildi === true ? 'anılıyor' + (x.sira ? ' · ' + esc(x.sira) + '. sıra' : '') : x.anildi === false ? 'anılmıyor' : olc(x.neden);
      return '<div class="motor"><span>' + esc(x.ad) + '</span><span>' + d + '</span></div>';
    }).join('') + olcSaat(a.zaman);
  }
  function moneyCiz() {
    var a = parca('money_in'), t = a && typeof a.toplam_usd === 'number' ? a.toplam_usd : null;
    $('#moneyK').innerHTML = '<div class="deger">' + (t == null ? olc(a && a.neden || 'tahsilat kaydı henüz bu ekrana bağlı değil') : sayi(t) + ' $') + '</div>' +
      '<div class="bar"><i style="width:' + (t == null ? 0 : Math.min(100, t / HEDEF_MONEY * 100).toFixed(1)) + '%"></i></div>' +
      '<div class="soluk">Hedef 90.000 $/ay · 30 üye iş ortağı × 3.000 $ · Gün 30: ilk doğrulanmış nakit · Gün 90: 15.000–24.000 $/ay · Gün 180: 90.000 $/ay</div>' + (t == null ? '' : olcSaat(a.zaman));
  }
  function darbogazCiz() {
    var a = parca('darbogaz');
    $('#darbogazK').innerHTML = a && a.ne ? '<b>' + esc(a.ne) + '</b>' + (a.neden ? '<div class="soluk">' + esc(a.neden) + '</div>' : '') + olcSaat(a.zaman)
      : olc(a && a.neden || 'tek darboğaz yalnız 7 aşamanın hepsi ölçülünce seçilir');
  }
  function kullanim(o) {
    if (typeof o.hafta === 'number') { var f = typeof o.fable === 'number' ? o.fable : null, en = Math.max(o.hafta, f || 0); return { y: en, t: 'bu hafta %' + o.hafta + (f != null ? ' · Fable (en güçlü model) %' + f : '') + (o.yenilenme ? ' · ' + esc(saat(o.yenilenme)) + ' yenilenir' : '') }; }
    if (typeof o.kalan === 'number' && typeof o.toplam === 'number' && o.toplam > 0) { var y = Math.round((o.toplam - o.kalan) / o.toplam * 1000) / 10; return { y: y, t: 'kalan ' + sayi(o.kalan) + ' / ' + sayi(o.toplam) + ' kredi · %' + sayi(y) + ' harcandı' }; }
    return null;
  }
  function nabizCiz() {
    var a = parca('abonelik'), k = a && Array.isArray(a.kalemler) ? a.kalemler : [];
    $('#nabizK').innerHTML = ABONELIK.map(function (s) {
      var o = k.filter(function (x) { return x && x.ad === s.ad; })[0], u = o && kullanim(o), z = o && (o.zaman || a.zaman), b = u && bayat(z), y = u && !b ? u.y : null;
      return '<div class="hesap"><b>' + esc(s.ad) + '</b><div class="soluk">' + esc(s.paket) + ' · ' + (s.ucret ? esc(s.ucret) : 'ücret listede yazmıyor') + '</div>' +
        '<div class="kota' + (y == null ? '' : y >= 100 ? ' kirmizi' : y >= 75 ? ' sari' : '') + '"><i style="width:' + Math.min(y || 0, 100) + '%"></i></div>' +
        (u ? u.t + (b ? '<span class="neden eski">ölçüm eski ya da saatsiz olduğu için uyarı hesaplanmadı</span>' : y >= 85 && typeof o.hafta === 'number' ? ' · yeni iş yok, devir' : '') + olcSaat(z) : olc(o && o.neden)) + '</div>';
    }).join('');
    $('#rollerK').textContent = ROLLER;
  }
  function seritCiz() { aramaCiz(); moneyCiz(); darbogazCiz(); nabizCiz(); }
  function ciz() { if (!D) return; seritCiz(); listeCiz(); sohbetCiz(); yanCiz(); tazelikCiz(); }

  /* ---------- akış ---------- */
  function yukle() {
    return cagir('/durum').then(function (j) {
      kok.setAttribute('data-yetki', 'var');
      D.anlik = j.anlik; D.guncellendi = j.guncellendi;
      /* önden uyarı: giriş taze_sn'den eskiyse yazan komutlardan önce düğme görünür */
      if (typeof j.giris_yas_sn === 'number' && typeof j.taze_sn === 'number' && j.giris_yas_sn > j.taze_sn && $('#tazeSerit').hidden) {
        $('#tazeYazi').textContent = TAZE_YAZI.onden; $('#tazeSerit').hidden = false;
      } else if (typeof j.giris_yas_sn === 'number' && j.giris_yas_sn <= j.taze_sn) { $('#tazeSerit').hidden = true; }
      $('#kim').textContent = j.eposta || '';
      komutlarCiz(j.komutlar);
      ciz();
    });
  }
  function dongu() { if (!D) return; yukle().catch(function () {}).then(function () { if (D) setTimeout(dongu, 10000); }); }

  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('.satir');
    if (s) { D.sec = s.getAttribute('data-id'); ciz(); return; }
    if (e.target.id === 'sohbetGetir') {
      var o = secili(); if (!o) return;
      e.target.disabled = true; e.target.textContent = 'Getiriliyor…';
      komut('sohbet', { id: o.id }).then(function (r) { if (r && r.yanit) D.sohbet[o.id] = r.yanit; ciz(); }, function (h) { bildir(h.message, true); ciz(); });
    }
  });
  $('#ara').addEventListener('input', function () { D.ara = this.value; listeCiz(); });
  $('#yazForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var metin = $('#istem').value.trim(); if (!metin) return;
    var o = secili(), loop = $('#loop').checked, g = $('#gonder');
    var uc = !o || o.ust ? 'ust' : 'yorum', govde = uc === 'ust' ? { metin: metin, loop: loop } : { id: o.id, metin: metin, loop: loop };
    g.disabled = true; g.textContent = 'Gönderiliyor…';
    komut(uc, govde).then(function (r) {
      if (r && r.kod === 200) { $('#istem').value = ''; bildir('Gönderildi.'); delete D.sohbet[o ? o.id : '']; }
      else bildir((r && r.yanit && r.yanit.hata) || 'Gönderilemedi.', true);
    }, function (h) { bildir(h.message, true); }).then(function () { g.disabled = false; g.textContent = 'Gönder'; });
  });

  /* Kırmızı düğme: 3 sn basılı tutulunca bütün orkestralar durur (kademe hepsi). Bırakılırsa iptal. */
  (function () {
    var tut = $('#kirmizi'), z = 0;
    function birak() { clearTimeout(z); z = 0; tut.classList.remove('basili'); }
    tut.addEventListener('pointerdown', function (e) {
      if (tut.disabled) return; e.preventDefault(); tut.classList.add('basili');
      z = setTimeout(function () {
        z = 0; tut.classList.remove('basili'); tut.disabled = true;
        komut('durdur', { kademe: 'hepsi' }).then(function (r) {
          bildir(r && r.kod === 200 ? 'Durduruldu.' : ((r && r.yanit && r.yanit.hata) || 'Durdurulamadı.'), !(r && r.kod === 200));
        }, function (h) { bildir(h.message, true); }).then(function () { tut.disabled = false; yukle().catch(function () {}); });
      }, 3000);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { tut.addEventListener(t, birak); });
    tut.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  $('#devam').addEventListener('click', function () {
    var b = this; b.disabled = true;
    komut('devam', {}).then(function (r) { bildir(r && r.kod === 200 ? 'Durdurma kalktı.' : 'Kaldırılamadı.', !(r && r.kod === 200)); }, function (h) { bildir(h.message, true); })
      .then(function () { b.disabled = false; yukle().catch(function () {}); });
  });
  $('#cikis').addEventListener('click', function () { O.cikis(); });
  $('#girisDugme').addEventListener('click', function () { O.girisAc(); });
  ['#tazeDugme', '#tazeDugme2'].forEach(function (s) {
    $(s).addEventListener('click', function () {
      this.disabled = true;
      O.tazeGiris().then(null, function () { bildir('Yeniden doğrulama başlatılamadı.', true); });
    });
  });
  setInterval(function () { if (D && kok.getAttribute('data-yetki') === 'var') tazelikCiz(); }, 5000);

  O.tazele().then(function (o) {
    if (!o) { kok.setAttribute('data-yetki', 'giris'); return; }
    dongu();
  }, function () { kok.setAttribute('data-yetki', 'giris'); });
})();
