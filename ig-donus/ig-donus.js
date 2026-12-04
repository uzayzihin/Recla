(function () {
  'use strict';

  var SABIT_SEMA_ON_EK = 'recla://ig-donus?';
  var YASAK_KARAKTER = /[\u0000-\u0020\u007f]/;
  var HEDEF_DESENI = /^recla:\/\/ig-donus\?code=[^&#\s]+&state=[^&#\s]+$/;
  var EN_COK_KOD = 2048;
  var EN_COK_DURUM = 1024;

  function igDonusHedefiKur(aramaMetni) {
    if (typeof aramaMetni !== 'string' || aramaMetni.length === 0) {
      return null;
    }
    var hamSorgu = aramaMetni.charAt(0) === '?' ? aramaMetni.slice(1) : aramaMetni;
    if (hamSorgu.length === 0 || hamSorgu.length > 8192) {
      return null;
    }

    var giris = new URLSearchParams(hamSorgu);
    var kodlar = giris.getAll('code');
    var durumlar = giris.getAll('state');
    if (kodlar.length !== 1 || durumlar.length !== 1) {
      return null;
    }

    var kod = kodlar[0];
    var durum = durumlar[0];
    if (typeof kod !== 'string' || typeof durum !== 'string') {
      return null;
    }
    if (kod.endsWith('#_')) {
      kod = kod.slice(0, -2);
    }
    if (
      kod.length === 0 ||
      kod.length > EN_COK_KOD ||
      durum.length === 0 ||
      durum.length > EN_COK_DURUM ||
      YASAK_KARAKTER.test(kod) ||
      YASAK_KARAKTER.test(durum)
    ) {
      return null;
    }

    var cikis = new URLSearchParams();
    cikis.set('code', kod);
    cikis.set('state', durum);
    var hedef = SABIT_SEMA_ON_EK + cikis.toString();

    if (!HEDEF_DESENI.test(hedef)) {
      return null;
    }
    try {
      var cozulmus = new URL(hedef);
      if (
        cozulmus.protocol !== 'recla:' ||
        cozulmus.hostname !== 'ig-donus' ||
        cozulmus.username !== '' ||
        cozulmus.password !== '' ||
        cozulmus.port !== '' ||
        cozulmus.pathname !== '' ||
        cozulmus.hash !== ''
      ) {
        return null;
      }
    } catch (_) {
      return null;
    }

    return hedef;
  }

  function igDonusUygula(pencere, belge) {
    var arama = pencere && pencere.location ? String(pencere.location.search || '') : '';
    var hedef = igDonusHedefiKur(arama);
    var durumEl = belge ? belge.getElementById('ig-donus-durum') : null;
    var bagEl = belge ? belge.getElementById('ig-donus-bag') : null;

    if (!hedef) {
      if (bagEl) {
        bagEl.removeAttribute('href');
        bagEl.setAttribute('hidden', '');
      }
      if (durumEl) {
        durumEl.textContent =
          'Yetkilendirme bilgisi eksik veya geçersiz. Recla iOS uygulamasına dönüp hesap bağlama adımını yeniden başlatabilirsiniz.';
      }
      return { yonlendirildi: false, hedef: null };
    }

    if (bagEl) {
      bagEl.setAttribute('href', hedef);
      bagEl.removeAttribute('hidden');
    }
    if (durumEl) {
      durumEl.textContent = 'Recla iOS uygulamasına yönlendiriliyor...';
    }
    if (pencere && pencere.location && typeof pencere.location.replace === 'function') {
      pencere.location.replace(hedef);
    }
    return { yonlendirildi: true, hedef: hedef };
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        igDonusUygula(window, document);
      });
    } else {
      igDonusUygula(window, document);
    }
  }

  if (typeof module === 'object' && module && module.exports) {
    module.exports = {
      igDonusHedefiKur: igDonusHedefiKur,
      igDonusUygula: igDonusUygula
    };
  }
})();
