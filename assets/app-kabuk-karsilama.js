/* /app kabuğu · karşılama (aşama 4): ilk girişte işletme kaydında arama için gereken üç alandan biri eksikse sohbet ekranında
   Recla'nın karşılama cümlesi ve tek ekranlık form (ne satıyorsun · kime · nerede) çıkar. Kaydedince üç alan işletme kaydına yazılır
   (eski uygulamanın ilk giriş akışı) ve ilk arama komutu yazma kutusuna kurulur: gönderilmez, kişi görüp kendisi gönderir.
   Bir kez çıkar (bu cihazda kişi başına işaret); alanlar doluysa hiç çıkmaz. Girişsiz örnek kipte çıkmaz. */
(function () {
  'use strict';
  var d = document;
  var KARSILAMA = 'Merhaba, ben Recla. İşini bir cümleyle anlat, oradan başlayalım.';
  var ALAN = [['ne', 'Ne satıyorsun?', 'Örn: temizlik hizmeti', 3], ['kim', 'Kime satıyorsun?', 'Örn: kuaförler', 3], ['nerede', 'Nerede?', 'Örn: Kadıköy', 2]];
  var ISARET = 'recla.karsilama.';
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* v: kayıt (RC_KABUK.yukle) · gerekli: girişli, işletme kaydı var, üç alandan biri eksik, bu kişi için daha önce tamamlanmadı */
  function gerekli(v) {
    var o = v && v.owner; if (!o || !v.oturum) return false;
    if (oku(ISARET + v.oturum.uid)) return false;
    return !o.ozet || !o.tur || !o.sehir;
  }
  /* ilk arama komutu: eski uygulamanın rcIlkAramayiKur'u ("lead" → "müşteri", §EC) */
  function komut(a) {
    var ne = a.ne.trim(), kim = a.kim.trim(), nerede = a.nerede.trim();
    return kim && nerede ? nerede + ' bölgesindeki ' + kim + ' için 20 yeni müşteri ara. Onlara ' + ne + ' satıyorum.'
      : kim ? kim + ' için 20 yeni müşteri ara. Onlara ' + ne + ' satıyorum.' : ne + '. Bu işi alabilecek 20 yeni müşteri ara.';
  }
  function gecerli(a) { return ALAN.every(function (x) { return String(a[x[0]] || '').trim().length >= x[3]; }); }

  /* kap: sohbet mesaj alanı · sec: { K, uid, bitti(komutMetni) } */
  function Karsilama(kap, v, sec) {
    var o = v.owner || {}, a = { ne: o.ozet || '', kim: o.tur || '', nerede: o.sehir || '' };
    kap.textContent = '';
    var m = el('div', 'a-yanit'); m.setAttribute('data-karsilama', ''); m.appendChild(el('p', null, KARSILAMA)); kap.appendChild(m);
    var f = el('form', 'a-yanit a-akis-form a-karsilama'); f.setAttribute('novalidate', ''); kap.appendChild(f);
    f.appendChild(el('p', 'a-yanit-bas', 'Tek adım · Üç satır, sonra arıyorum'));
    f.appendChild(el('p', null, 'Sadece aramak için gereken üç şey. Gerisini sonra, iş üstünde sorarım.'));
    var cta = el('button', 'a-koyu-dugme a-akis-gonder', 'Aramaya başla'); cta.type = 'submit'; cta.setAttribute('data-karsilama-gonder', '');
    var ipucu = el('p', 'a-kapi-not'), durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status');
    function denetle() { var ok = gecerli(a); cta.disabled = !ok; ipucu.textContent = ok ? '' : 'Üçünü de doldur. Biri eksikse doğru yerde arayamam.'; }
    ALAN.forEach(function (x) {
      var l = el('label', 'a-akis-alan'); l.appendChild(el('span', null, x[1]));
      var i = el('input'); i.name = x[0]; i.type = 'text'; i.placeholder = x[2]; i.autocomplete = 'off'; i.value = a[x[0]];
      i.addEventListener('input', function () { a[x[0]] = i.value; denetle(); }); l.appendChild(i); f.appendChild(l);
    });
    f.appendChild(cta); f.appendChild(ipucu); f.appendChild(durum);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation(); if (!gecerli(a) || cta.disabled) return;
      cta.disabled = true;
      sec.K.karsilamaKaydet(a).then(function () { yaz(ISARET + sec.uid, '1'); kap.textContent = ''; sec.bitti(komut(a)); },
        function (h) { cta.disabled = false; durum.textContent = 'Kaydedilemedi: ' + (h && h.message || h); });
    }, true);
    denetle();
  }
  window.RC_KABUK_KARSILAMA = { gerekli: gerekli, Karsilama: Karsilama, komut: komut, KARSILAMA: KARSILAMA, ISARET: ISARET };
})();
