/* /app × focus · adımlar (app/kabuk-gercek). Veri yalnız Supabase uçlarından, patronun kendi oturumuyla (RC_OTURUM.iste · assets/m-app-focus-veri.js):
   rpc/geo_islerim · rpc/geo_is_iste · rpc/onay_karar + GET geo_profiller · geo_sonuclar · approvals (RLS: yalnız oturumdaki işletme).
   Site ?p=<geo_profiller.id> ile seçilir (yalnız kendi profilleri). Sabit veri 0, kimlik taklidi 0. */
(function () {
  'use strict';
  var F = window.RC_FOCUS;
  var ADIM = [['Siteni bağla', 'Taramayı başlat', 'PATRON ONAYI'], ['Profil ve sorular', 'Soruları onayla', 'PATRON ONAYI'], ['Plan', 'Planı onayla', 'PATRON ONAYI'],
    ['Değişiklik', 'Değişikliği onayla', 'PATRON ONAYI'], ['Yayın', 'Yayını onayla', 'PATRON ONAYI'], ['Ölçüm', 'Ölçüm kağıdını doldur', 'RECLA İNSANI · OTOMATİK'],
    ['Rapor', 'Raporu gör', 'OTOMATİK'], ['Her ay', 'Sıklığı onayla', 'PATRON ONAYI']];
  var KURAL = { K0: 'Tek asıl adres', K1: 'llms.txt', K2: 'Kurum bilgisi (yapılandırılmış veri)', K3: 'Başlık ve açıklama', K4: 'Site haritası', K5: 'robots.txt', K6: 'www adresi tek adrese yönlensin',
    K7: 'Başlık/açıklama uzunluğu', K8: 'Tek ana başlık', K9: 'Sayfa dili', K10: 'Paylaşım görseli', K11: 'robots CSS/JS engeli', K12: 'Site haritasında dürüst tarih', K13: 'Görsel alt metni', K14: 'İletişim bilgisi tutarlı', K15: 'SSS işareti' };
  var DUZ = { 'JSON-LD Organization': 'Kurum bilgisi (yapılandırılmış veri) yok', 'açıklama 150-160': 'Açıklama 150-160 karakter değil', 'başlık 50-60': 'Başlık 50-60 karakter değil', 'canonical yok': 'Asıl adres etiketi yok',
    'og:image yok': 'Paylaşım görseli yok', 'dil işareti': 'Sayfa dili işareti', 'tek h1': 'Sayfada birden çok ana başlık', "tek adres (https, www'suz)": 'www adresi tek adrese yönlenmiyor',
    'robots.txt site haritasını tek adresle göstermeli': 'robots.txt site haritasını göstermiyor', 'site haritası yalnız tek adres': 'Site haritasında www adresleri', 'sayfa site haritasında yok': 'Sayfa site haritasında yok' };
  var e = F.e, iste = F.iste;
  function satir(s, a, alt, d, c) { return '<div class="f-satir"><span class="f-simge" aria-hidden="true">' + e(s) + '</span><span class="f-ad">' + e(a) + '<small>' + e(alt) + '</small></span><span class="f-durum ' + (c || '') + '">' + e(d) + '</span></div>'; }
  function kapi(m) { return '<div class="f-karar"><b>Köprüde yok</b><span>' + e(m) + '</span></div>'; }
  function uc(t) { return '<span class="f-iz">Köprü ucu · ' + e(t) + '</span> '; }
  var V = {};
  function yukle() {
    return F.profiller('id,alan_adi,profil,durum,dur,siklik_gun').then(function (liste) {
      var p = F.sec(liste);
      if (!p) { V = { profil: null, isler: [], sonuc: [], onay: [], ad: {} }; return; }
      F.baglantilariTasi(p);
      return Promise.all([iste('rpc/geo_islerim', { p_limit: 50 }),
        iste('geo_sonuclar?select=run_id,adim,ad,durum,ozet&profil_id=eq.' + encodeURIComponent(p.id) + '&order=adim'),
        iste('approvals?select=id,subject_type,status,content_hash,payload,created_at&subject_type=like.dis_eylem:geo_*&payload->>alan_adi=eq.' + encodeURIComponent(p.alan_adi) + '&order=created_at.desc')])
        .then(function (r) {
          var isler = (r[0] || []).filter(function (i) { return i.profil_id === p.id; }).slice(0, 20);
          V = { profil: p, isler: isler, sonuc: r[1] || [], onay: r[2] || [] }; V.ad = {}; var son = (isler[0] || {}).id;
          V.sonuc.forEach(function (s) { if (!son || s.run_id === son) V.ad[s.adim] = s; });   /* yalnız en son işin adımları */
        });
    });
  }
  function kapiDurum() { var k = {}; [3, 4, 5].forEach(function (a) { var o = V.ad[a] && V.ad[a].ozet && V.ad[a].ozet.teknik && V.ad[a].ozet.teknik.once; if (o) Object.keys(o).forEach(function (x) { k[x] = o[x]; }); }); return k; }
  function ekran(n) {
    var p = V.profil, o0 = (V.ad[0] || {}).ozet || {}, o1 = (V.ad[1] || {}).ozet || {}, o2 = (V.ad[2] || {}).ozet || {}, is0 = V.isler[0];
    var plan = V.onay.filter(function (a) { return a.subject_type === 'dis_eylem:geo_plan'; })[0];
    if (!p) return '<h1 class="f-h1">Henüz site yok</h1>' + kapi('Bu oturumda geo_profiller satırı yok; Siteni bağla ile geo_profil_kaydet çağrılır.');
    switch (n) {
      case 1: return '<h1 class="f-h1">' + e(p.alan_adi) + ' sitesini bağla</h1><p class="f-alt">Probotlar yalnız verdiğin erişimle çalışır.</p><div class="f-kart">' +
        satir('◎', p.alan_adi, 'profil ' + p.durum + ' · son tarama ' + (is0 ? is0.durum : 'yok'), is0 && is0.durum === 'passed' ? 'Okundu' : 'Bekliyor', is0 && is0.durum === 'passed' ? 'iyi' : 'eksik') +
        satir('G', 'Search Console + Bing', (o0.eksik || []).indexOf('panel') >= 0 ? 'yetki iş ortağından bekleniyor' : 'profilde eksik değil', (o0.eksik || []).indexOf('panel') >= 0 ? 'Yetki bekliyor' : 'Tamam', (o0.eksik || []).indexOf('panel') >= 0 ? 'eksik' : 'iyi') + '</div>' +
        kapi('Search Console/Bing/depo yetki akışı (OAuth) köprüde yok; DKS §L5-1.') + uc('GET geo_profiller') + uc('rpc/geo_islerim') + uc('rpc/geo_is_iste');
      case 2: return '<h1 class="f-h1">Probotun bulduğu profil</h1><p class="f-alt">Keşif sonucu; eksikleri sen tamamlarsın.</p><div class="f-kart">' +
        satir('≡', 'Yapılandırılmış veri', Object.keys(o0.sema || {}).length ? Object.keys(o0.sema).slice(0, 4).map(function (k) { return k + ' ' + o0.sema[k]; }).join(' · ') : 'yok', Object.keys(o0.sema || {}).length ? 'Bulundu' : 'Yok', Object.keys(o0.sema || {}).length ? 'iyi' : 'eksik') +
        satir('@', 'İletişim', ((o0.nap || {}).eposta || []).length + ' e-posta · ' + ((o0.nap || {}).telefon || []).length + ' telefon', 'Bulundu', 'iyi') +
        (o0.eksik || []).map(function (x) { return satir('?', x, 'profil alanı', 'Eksik', 'eksik'); }).join('') + '</div>' +
        '<p class="f-bolum">Sorular · ' + (o2.soru || 0) + '</p><div class="f-kart">' + satir('?', o2.durum === 'EKSİK' ? 'Soru listesi yok' : (o2.soru + ' soru'), o2.sebep || o2.focus2 || '', o2.durum || '—', o2.durum === 'BITTI' ? 'iyi' : 'eksik') + '</div>' +
        kapi('Koşucu soru listesi onayını (geo_soru) henüz açmıyor; düğme pasif.') + uc('GET geo_sonuclar adim 0, 2');
      case 3: return '<h1 class="f-h1">Uygulama planı</h1><p class="f-alt">Probot siteni okudu, kod yazmadı. ' + (o1.madde || 0) + ' bulgu.</p><div class="f-kart">' +
        Object.keys(o1.bolum || {}).map(function (b, i) { var D = { 'JSON-LD': 'Kurum bilgisi (yapılandırılmış veri)', 'robots + tek adres': 'robots.txt ve tek adres', 'metadata + site haritası': 'Başlık, açıklama ve site haritası' }, a = b.replace(/^\d+\s*/, ''); return satir(String(i + 1), D[a] || a, o1.bolum[b] + ' madde', o1.bolum[b] ? 'Taslak' : 'Temiz', o1.bolum[b] ? '' : 'iyi'); }).join('') + '</div>' +
        (plan ? '<div class="f-kart">' + satir('✓', 'Plan onayı', 'mühür ' + String(plan.content_hash || '').slice(0, 12) + '…', plan.status === 'approved' ? 'Onaylandı' : plan.status, plan.status === 'approved' ? 'iyi' : '') + '</div>' : kapi('Plan onayı açılmamış.')) +
        uc('GET geo_sonuclar adim 1') + uc('GET approvals geo_plan') + uc('rpc/onay_karar');
      case 4: var k = kapiDurum(), kal = Object.keys(k).filter(function (x) { return k[x][0] !== 'GEÇTİ'; });
        var md = ((plan && plan.payload && plan.payload.plan_md) || '').split('\n').filter(function (l) { return /^- \[ \]/.test(l); });
        var ust = Object.keys(k).length ? 'Teknik denetim: ' + (Object.keys(k).length - kal.length) + '/' + Object.keys(k).length + ' kapı geçti.' : 'Plan metninden ' + md.length + ' değişiklik maddesi.';
        var gov = kal.length ? kal.map(function (x) { return satir(x, KURAL[x] || x, k[x][1], 'Önce', 'eksik'); }).join('')
          : md.length ? md.slice(0, 6).map(function (l, i) { var t = l.replace(/^- \[ \]\s*/, '').split(' · '), m = t[0].match(/^(K\d+)\s+(.*)$/), baslik = DUZ[m ? m[2] : t[0]] || (m ? m[2] : t[0]), iz = (t.filter(function (x) { return /^ders /.test(x); })[0] || '').replace(/^ders\s+/, '').split(' «')[0]; return satir(String(i + 1), baslik, (t[1] || '') + (iz ? ' · Kaynak İzi ' + iz : ''), 'Önce', 'eksik'); }).join('') + (md.length > 6 ? satir('+', (md.length - 6) + ' madde daha', 'plan metninde', '') : '')
          : satir('✓', 'Kalan madde yok', '', '—');
        return '<h1 class="f-h1">Değişikliği onayla</h1><p class="f-alt">' + ust + '</p><div class="f-kart">' + gov + '</div>' +
          kapi('Madde başına önce/sonra onayı (geo_yayin) koşucuda açılmıyor; düğme pasif.') + uc('GET geo_sonuclar adim 3-5 ozet.teknik') + uc('GET approvals geo_plan payload.plan_md');
      case 5: return '<h1 class="f-h1">Yayın</h1><p class="f-alt">Onaysız yayın işi reddedilir; PR’ı sitenin sahibi birleştirir.</p><div class="f-kart">' +
        V.isler.map(function (i) { return satir('▸', 'İş ' + String(i.id).slice(0, 8), (i.adimlar || []).join(',') + ' · ' + (i.bitti_at || '').slice(0, 16).replace('T', ' '), i.durum, i.durum === 'passed' ? 'iyi' : ''); }).join('') + '</div>' +
        kapi('Yayın (6) onaylı geo_yayin ister; köprü onu henüz açmıyor.') + uc('rpc/geo_islerim') + uc('rpc/geo_is_iste 6');
      case 6: var olc = V.sonuc.filter(function (s) { return s.adim === 9; });
        return '<h1 class="f-h1">Yapay zekâ ' + e(p.alan_adi) + '’yı anıyor mu</h1><p class="f-alt">Claude’u probot (ücretli, onayla), ChatGPT/Google/Gemini’yi insan eli sorar.</p><div class="f-kart">' +
          (olc.length ? olc.map(function (s) { return satir('◷', 'Ölçüm', JSON.stringify(s.ozet).slice(0, 80), s.durum); }).join('') : satir('◷', 'Köprüde ölçüm satırı 0', 'adım 9 onaylı soru listesiyle koşar', 'Yok', 'eksik')) + '</div>' + uc('GET geo_sonuclar adim 9');
      case 7: return '<h1 class="f-h1">Öncesi / sonrası</h1><p class="f-alt">Rapor yapılacaklara döner.</p><div class="f-kart"><table class="f-tablo"><thead><tr><th>Ölçü</th><th>Öncesi</th><th>Sonrası</th></tr></thead><tbody>' +
        '<tr><td>Plan bulgusu</td><td class="f-sayi">' + (o1.madde || 0) + '</td><td>yayından sonra</td></tr><tr><td>Adım 0-5</td><td class="f-sayi">' + V.sonuc.filter(function (s) { return s.adim <= 5 && s.durum === 'BITTI'; }).length + '/6 bitti</td><td>—</td></tr></tbody></table></div>' +
        kapi('Rapor adımları (10-11) henüz koşmadı.') + uc('GET geo_sonuclar');
      case 8: return '<h1 class="f-h1">Her ay</h1><p class="f-alt">Kurulu sistem her ' + (p.siklik_gun || '—') + ' günde bir döner.</p><div class="f-kart">' +
        satir('↻', 'Sıklık', p.siklik_gun + ' gün (geo_profiller.siklik_gun)', 'Kayıtlı', 'iyi') + satir('⏸', 'Durum', 'profil ' + p.durum + (p.dur ? ' · durdurulmuş' : ''), p.dur ? 'Durdu' : 'Açık') + '</div>' +
        kapi('Takvim (gece koşusu) köprüde yok; §M6/7.') + uc('GET geo_profiller') + uc('rpc/geo_profil_durum');
    }
  }
  var SONUC = { onaylandi: 'Onaylandı.', reddedildi: 'Reddedildi.', suresi_doldu: 'Onayın süresi dolmuş.', karar_verilmis: 'Bu onaya daha önce karar verilmiş.', muhur_uyusmuyor: 'Plan değişmiş; sayfayı yenile.', giris_yok: 'Bunu yalnız işletme sahibi yapabilir.', bulunamadi: 'Onay bulunamadı.' };
  var EYLEM = {
    1: function () { return iste('rpc/geo_is_iste', { p_profil_id: V.profil.id, p_adimlar: '0-5' }); },
    3: function () { var a = V.onay.filter(function (x) { return x.subject_type === 'dis_eylem:geo_plan' && x.status === 'pending'; })[0]; if (!a) return Promise.reject(new Error('bekleyen plan onayı yok')); return iste('rpc/onay_karar', { p_id: a.id, p_karar: 'approved', p_muhur: a.content_hash, p_not: null }); }
  };
  function ciz() {
    var n = parseInt(location.hash.slice(1), 10); if (!(n >= 1 && n <= 8)) n = 1;
    document.querySelector('[data-adim-yazi]').textContent = n + '/8';
    [].forEach.call(document.querySelectorAll('[data-site]'), function (x) { x.textContent = V.profil ? V.profil.alan_adi : 'site yok'; });
    [].forEach.call(document.querySelectorAll('.f-serit'), function (x, i) { x.className = 'f-serit' + (i < n - 1 ? ' bitti' : i === n - 1 ? ' simdi' : ''); });
    [].forEach.call(document.querySelectorAll('.f-ray a.adim'), function (x, i) { x.classList.toggle('acik', i === n - 1); x.classList.toggle('bitti', i < n - 1); });
    document.querySelector('main').innerHTML = '<p class="f-ust-etiket">Adım ' + n + ' / 8 · ' + ADIM[n - 1][0] + '</p><span class="f-sinif">' + ADIM[n - 1][2] + '</span>' + ekran(n) + '<p class="f-not" data-sonuc></p>';
    var b = document.querySelector('[data-eylem]'); b.textContent = ADIM[n - 1][1]; b.disabled = !EYLEM[n] || !V.profil || (n === 3 && !V.onay.some(function (x) { return x.subject_type === 'dis_eylem:geo_plan' && x.status === 'pending'; }));
    b.onclick = function () { if (!EYLEM[n] || !V.profil) return; b.disabled = true; EYLEM[n]().then(function (r) { var v = F.skaler(r, n === 3 ? 'onay_karar' : 'geo_is_iste'); return yukle().then(function () { ciz(); document.querySelector('[data-sonuc]').textContent = n === 3 ? (SONUC[v] || 'Kaydedildi.') : 'İş sıraya alındı.'; }); }, function (h) { F.uyar('eylem ' + n, h); document.querySelector('[data-sonuc]').textContent = 'Kaydedilemedi. Biraz sonra yeniden dene.'; b.disabled = false; }); };
    document.querySelector('[data-geri]').href = '#' + Math.max(1, n - 1); document.querySelector('[data-ileri]').href = '#' + Math.min(8, n + 1);
    document.body.setAttribute('data-hazir', '1');
  }
  addEventListener('hashchange', ciz);
  yukle().then(ciz, function (h) { F.uyar('yükleme', h); document.querySelector('main').innerHTML = '<div class="f-karar"><b>Okunamadı</b><span>Kayıtların şu an okunamadı. Biraz sonra yeniden dene.</span></div>'; document.body.setAttribute('data-hazir', 'hata'); });
})();
