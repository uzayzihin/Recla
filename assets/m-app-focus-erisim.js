/* /app E2 erişim listesi (app/kabuk-gercek · DKS §AF4 · göç 0106). Patronun kendi oturumuyla (RC_OTURUM · assets/m-app-focus-veri.js):
   GET geo_profiller (RLS: yalnız kendi işletmesi) → her site için erişim kartları geo_profiller.erisimler'den basılır;
   "Verdim / Kaldırdım / Yeniden verdim" → rpc/geo_erisim_bildir(p_profil_id, p_erisim, p_durum). Başka işletmenin satırı/sabit kaydı 0. */
(function () {
  'use strict';
  var F = window.RC_FOCUS, e = F.e;
  var KALDIR_NOT = 'Kaldırdığında bize haber verirsin; senin siten için profili durdururuz ve robotlar o işi almaz. Siteye daha önce eklenen değişiklikler sende kalır.';
  var TUR = {
    gsc: { ad: 'Google site paneli (Search Console)', adim: ['Search Console\'u aç ve siteni seç', 'Sol altta Ayarlar › Kullanıcılar ve izinler', 'Recla kullanıcısının yanındaki ⋮ › Erişimi kaldır'] },
    bing: { ad: 'Bing site paneli (Bing Webmaster)', adim: ['Bing Webmaster\'ı kendi hesabınla aç', 'Ayarlar › Kullanıcı yönetimi', 'Recla kullanıcısını sil'] },
    depo: { ad: 'Site deposu (GitHub)', adim: ['GitHub\'da deponu aç', 'Settings › Collaborators and teams', 'Recla kullanıcısının yanında Remove'] },
    cms: { ad: 'Site paneli', adim: null }
  };
  var SIRA = ['gsc', 'bing', 'depo', 'cms'];
  var liste = [];
  function zaman(d) {
    try { return new Date(d.zaman).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' }); } catch (x) { return ''; }
  }
  function kart(p, a) {
    var d = (p.erisimler || {})[a], t = TUR[a], kaldirildi = !!d && d.durum === 'kaldirildi', acik = !!d;
    var cip = !d ? ['Bekleniyor', 'eksik'] : kaldirildi ? ['Kaldırıldı', 'eksik'] : ['Verildi', 'iyi'];
    var ne = !d ? 'Ne zaman: henüz verilmedi' : (kaldirildi ? 'Kaldırıldı: ' : 'Verildi: ') + zaman(d) + (d.kaynak === 'patron' ? ' (sen bildirdin)' : '');
    var dugme = function (durum, etiket, gizli, ek) { return '<button class="f-dugme acik" type="button" data-bildir="' + durum + '"' + (ek || '') + (gizli ? ' hidden' : '') + '>' + etiket + '</button>'; };
    return '<div class="f-kart" data-profil="' + e(p.id) + '" data-erisim="' + a + '"><div class="f-satir"><span class="f-simge" aria-hidden="true">◎</span><span class="f-ad">' + e(t.ad) +
      '<small data-zaman>' + e(ne) + '</small></span><span class="f-durum ' + cip[1] + '" data-durum>' + cip[0] + '</span></div>' +
      '<div class="f-dugmeler" data-eylemler>' + dugme('verildi', 'Verdim', acik, ' data-ilk') + dugme('kaldirildi', 'Kaldırdım', !acik || kaldirildi) + dugme('verildi', 'Yeniden verdim', !kaldirildi, ' data-yeniden') + '</div>' +
      '<p class="f-not" data-sonuc style="margin:0 16px 8px"></p>' +
      (t.adim ? '<details class="f-kaldir"><summary>Nasıl kaldırırsın</summary><ol>' + t.adim.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ol><p>' + e(KALDIR_NOT) + '</p></details>' : '') + '</div>';
  }
  function ciz() {
    var ray = document.querySelector('[data-ray-siteler]'), yer = document.querySelector('[data-erisim-liste]');
    ray.innerHTML = liste.map(function (p, i) { return '<a class="adim" href="#s' + (i + 1) + '"><span>◎</span>' + e(p.alan_adi) + '</a>'; }).join('');
    if (!liste.length) {
      yer.innerHTML = '<p class="f-bolum">Henüz site yok</p><a class="f-site f-site-yeni" href="' + F.adres('/bagla', null) + '"><span class="f-site-ad">+ Site ekle</span><span class="f-site-alt">alan adını yaz, robot siteni okusun</span></a>';
      return;
    }
    yer.innerHTML = liste.map(function (p, i) {
      var turler = SIRA.filter(function (a) { return a !== 'cms' || (p.erisimler || {}).cms; });
      return '<section><p class="f-bolum" id="s' + (i + 1) + '">' + e(p.alan_adi) + '</p>' + turler.map(function (a) { return kart(p, a); }).join('') + '</section>';
    }).join('');
  }
  function yukle() { return F.profiller('id,alan_adi,erisimler').then(function (r) { liste = r || []; ciz(); }); }
  var SONUC = { verildi: 'Kaydedildi: verildi', kaldirildi: 'Kaydedildi: kaldırıldı', giris_yok: 'Bunu yalnız işletme sahibi yapabilir.', bulunamadi: 'Site bulunamadı.' };
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-bildir]'); if (!b) return;
    var k = b.closest('[data-erisim]'), out = k.querySelector('[data-sonuc]'); b.disabled = true;
    F.iste('rpc/geo_erisim_bildir', { p_profil_id: k.getAttribute('data-profil'), p_erisim: k.getAttribute('data-erisim'), p_durum: b.getAttribute('data-bildir') })
      .then(function (r) {
        var v = F.skaler(r, 'geo_erisim_bildir');
        return yukle().then(function () {
          var y = document.querySelector('[data-profil="' + k.getAttribute('data-profil') + '"][data-erisim="' + k.getAttribute('data-erisim') + '"] [data-sonuc]');
          if (y) y.textContent = SONUC[v] || 'Kaydedildi.';
        });
      }, function (h) { F.uyar('erişim bildirimi', h); out.textContent = 'Kaydedilemedi. Biraz sonra yeniden dene.'; b.disabled = false; });
  });
  yukle().then(function () { document.body.setAttribute('data-hazir', '1'); },
    function (h) { F.uyar('yükleme', h); document.querySelector('[data-erisim-liste]').innerHTML = '<div class="f-karar"><b>Okunamadı</b><span>Kayıtların şu an okunamadı. Biraz sonra yeniden dene.</span></div>'; document.body.setAttribute('data-hazir', 'hata'); });
})();
