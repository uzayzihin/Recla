/* /app kabuğu · karşılama (aşama 4 · tek alan): ilk girişte işletme kaydında web sitesi adresi yoksa sohbet ekranında
   Recla'nın karşılama cümlesi ve tek alanlı form (yalnız web sitesi adresi) çıkar; ziyaretçiden adres dışında bir şey istenmez.
   Kaydedince adres işletme kaydına (owners.meta.website) yazılır ve ilk komut yazma kutusuna kurulur: gönderilmez, kişi görüp kendisi gönderir.
   Bir kez çıkar (bu cihazda kişi başına işaret); adres kayıtlıysa hiç çıkmaz. Girişsiz örnek kipte çıkmaz. */
(function () {
  'use strict';
  var d = document;
  var KARSILAMA = 'Merhaba, ben Recla. Web sitenin adresini yaz, oradan başlayalım.';
  var ALAN = ['site', 'Web sitenin adresi', 'Örn: firmam.com'];
  /* adres: boşluksuz, en az bir nokta ve uzantı; etiket yalnız harf, rakam ve tire (tireyle başlamaz, bitmez; Unicode harf sınıfı, noktalama değil); en çok 2048 karakter;
     şema yazılmadıysa https:// eklenir */
  var ADRES = /^(https?:\/\/)?[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?(\.[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?)*\.([\p{L}\p{M}]{2,}|xn--[a-z0-9-]+)(:\d+)?([\/?#]\S*)?$/iu;
  var ADRES_UST = 2048;
  function adres(t) { t = String(t || '').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').trim(); if (t.length > ADRES_UST || !ADRES.test(t)) return ''; return /^https?:\/\//i.test(t) ? t : 'https://' + t; }
  var ISARET = 'recla.karsilama.';
  /* /app?site=alan.adı&kaynak=teshis (recla.app/teshis → «Uygulamada devam et»): yalnız [a-z0-9.-], en çok 253, en az bir nokta; geçersiz değer sessizce yok sayılır */
  function urlSite(q) {
    try { q = q == null ? location.search : q; var s = String(new URLSearchParams(q).get('site') || '').trim().toLowerCase();
      return s.length <= 253 && /^[a-z0-9.-]+$/.test(s) && s.indexOf('.') > 0 && !/^[.-]|[.-]$|\.\./.test(s) ? s : ''; } catch (e) { return ''; }
  }
  function kaynakTeshis(q) { try { return new URLSearchParams(q == null ? location.search : q).get('kaynak') === 'teshis'; } catch (e) { return false; } }
  /* Girişsiz gelen teşhis bağlantısı: giriş yönlendirmesi sorguyu düşürür (redirectTo = /app); geçerli ?site= sayfa açılırken saklanır (1 saat),
     girişten dönüşte aynı kayıttan okunur. Kendiliğinden başlama yalnız kaynak=teshis ile; yoksa alan yalnız dolu gelir. */
  var BEKLEYEN = 'recla.teshis_bekleyen', BEKLEME_MS = 3600000;
  function bekleyenOku() {
    try { var b = JSON.parse(oku(BEKLEYEN) || 'null'); if (b && urlSite('?site=' + encodeURIComponent(b.site)) && Date.now() - b.t < BEKLEME_MS) return { site: b.site, kaynak: !!b.kaynak }; } catch (e) {}
    return null;
  }
  function bekleyenYaz() { var s = urlSite(); if (s) yaz(BEKLEYEN, JSON.stringify({ site: s, kaynak: kaynakTeshis(), t: Date.now() })); }
  function bekleyenSil() { try { localStorage.removeItem(BEKLEYEN); } catch (e) { yaz(BEKLEYEN, ''); } }
  function gelen() { var s = urlSite(); return s ? { site: s, kaynak: kaynakTeshis() } : bekleyenOku(); }
  function olcum(ad) { try { if (typeof window.rcOlcum === 'function') window.rcOlcum(ad, { sayfa: '/app', tur: 'teshis' }); } catch (e) {} }
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function oku(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function yaz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* v: kayıt (RC_KABUK.yukle) · gerekli: girişli, işletme kaydı var, web sitesi adresi yok, bu kişi için daha önce tamamlanmadı */
  function gerekli(v) {
    var o = v && v.owner; if (!o || !v.oturum) return false;
    if (oku(ISARET + v.oturum.uid)) return false;
    return !o.site;
  }
  /* ilk komut: yalnız adresle ("lead" değil "müşteri", §EC) */
  function komut(a) { return 'Web sitem: ' + adres(a.site) + '. Siteme bak, ne sattığımı ve kime sattığımı çıkar; sonra bu işi alabilecek 20 yeni müşteri ara.'; }
  function gecerli(a) { return !!adres(a.site); }

  /* kap: sohbet mesaj alanı · sec: { K, uid, bitti(komutMetni), teshis?(kap, site, devam) } */
  function Karsilama(kap, v, sec) {
    var o = v.owner || {}, g = gelen(), on = g ? g.site : '', a = { site: o.site || on };
    kap.textContent = '';
    var m = el('div', 'a-yanit'); m.setAttribute('data-karsilama', ''); m.appendChild(el('p', null, KARSILAMA)); kap.appendChild(m);
    var f = el('form', 'a-yanit a-akis-form a-karsilama'); f.setAttribute('novalidate', ''); kap.appendChild(f);
    f.appendChild(el('p', 'a-yanit-bas', 'Tek adım · Yalnız web siten'));
    f.appendChild(el('p', null, 'Başka bir şey sormuyorum. Gerisini sonra, iş üstünde sorarım.'));
    var cta = el('button', 'a-koyu-dugme a-akis-gonder', 'Aramaya başla'); cta.type = 'submit'; cta.setAttribute('data-karsilama-gonder', '');
    var ipucu = el('p', 'a-kapi-not'), durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status');
    function denetle() { var ok = gecerli(a); cta.disabled = !ok; ipucu.textContent = ok ? '' : 'Web sitenin adresini yaz (örn: firmam.com).'; }
    var l = el('label', 'a-akis-alan'); l.appendChild(el('span', null, ALAN[1]));
    var i = el('input'); i.name = ALAN[0]; i.type = 'url'; i.inputMode = 'url'; i.placeholder = ALAN[2]; i.autocomplete = 'url'; i.value = a.site;
    i.setAttribute('autocapitalize', 'off'); i.setAttribute('spellcheck', 'false'); i.setAttribute('required', '');
    i.addEventListener('input', function () { a.site = i.value; denetle(); }); l.appendChild(i); f.appendChild(l);
    f.appendChild(cta); f.appendChild(ipucu); f.appendChild(durum);
    function gonder() {
      if (!gecerli(a) || cta.disabled) return;
      cta.disabled = true;
      var k = { site: adres(a.site) };
      sec.K.karsilamaKaydet(k).then(function () { yaz(ISARET + sec.uid, '1'); kap.textContent = '';
          if (sec.teshis) sec.teshis(kap, k.site, function () { sec.bitti(komut(k)); }); else sec.bitti(komut(k)); },
        function (h) { cta.disabled = false; durum.textContent = 'Kaydedilemedi: ' + (h && h.message || h); });
    }
    f.addEventListener('submit', function (e) { e.preventDefault(); e.stopImmediatePropagation(); gonder(); }, true);
    denetle();
    if (on && !o.site && g.kaynak) { olcum('app_devam_acildi'); bekleyenSil(); gonder(); }
    else if (o.site) bekleyenSil();
  }
  bekleyenYaz();
  window.RC_KABUK_KARSILAMA = { gerekli: gerekli, Karsilama: Karsilama, komut: komut, adres: adres, urlSite: urlSite, gelen: gelen, KARSILAMA: KARSILAMA, ISARET: ISARET };
})();
