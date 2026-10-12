/* /app E2 erişim listesi · köprü bağlı (DKS §AF4 · göç 0106). ?oturum=<site> ile: yalnız o iş ortağının profili (RLS),
   erişim durumu geo_profiller.erisimler'den; "Kaldırdım / Yeniden verdim" → rpc/geo_erisim_bildir. Oturumsuz açılışta sayfa kayıt görünümünde kalır. */
(function () {
  'use strict';
  var YEREL = { recla: '00000000-0000-4000-8000-0000000a99a1', cryptohighway: '00000000-0000-4000-8000-0000000a99b1', supervise: '00000000-0000-4000-8000-0000000a99c1' };
  var oturum = new URLSearchParams(location.search).get('oturum');
  if (!oturum || !YEREL[oturum]) { document.body.setAttribute('data-hazir', 'kayit'); return; }
  var TOKEN = 'yerel:' + YEREL[oturum];
  function iste(yol, govde) {
    return fetch('/rest/v1/' + yol, { method: govde ? 'POST' : 'GET', headers: { 'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: govde ? JSON.stringify(govde) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || r.status); return j; }); });
  }
  [].forEach.call(document.querySelectorAll('[data-site-bolum]'), function (b) { b.hidden = b.getAttribute('data-site-bolum') !== oturum; });
  var profil = null;
  function ciz() {
    var er = (profil && profil.erisimler) || {};
    [].forEach.call(document.querySelectorAll('[data-site="' + oturum + '"][data-erisim]'), function (k) {
      var a = k.getAttribute('data-erisim'), d = er[a], cip = k.querySelector('[data-durum]');
      var acik = !!d || k.getAttribute('data-kayit') === 'Açık';   /* kayıt yok = kayıttaki durum (0106: kayıt yok = verildi) */
      var kaldirildi = d && d.durum === 'kaldirildi';
      if (d) { cip.textContent = kaldirildi ? 'Kaldırıldı' : 'Verildi'; cip.className = 'f-durum ' + (kaldirildi ? 'eksik' : 'iyi');
        k.querySelector('[data-zaman]').textContent = (kaldirildi ? 'Kaldırıldı: ' : 'Verildi: ') + new Date(d.zaman).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' }) + ' (sen bildirdin)'; }
      k.querySelector('[data-eylemler]').hidden = false;
      k.querySelector('[data-ilk]').hidden = acik;                       /* hiç verilmemiş → yalnız "Verdim" */
      k.querySelector('[data-bildir="kaldirildi"]').hidden = !acik || kaldirildi;
      k.querySelector('[data-yeniden]').hidden = !kaldirildi;            /* geri açma: yalnız patron (RPC current_owner_id) */
      [].forEach.call(k.querySelectorAll('[data-bildir]'), function (x) { x.disabled = false; });
    });
  }
  function yukle() { return iste('geo_profiller?select=id,alan_adi,erisimler').then(function (r) { profil = r[0] || null; ciz(); }); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-bildir]'); if (!b || !profil) return;
    var k = b.closest('[data-erisim]'), out = k.querySelector('[data-sonuc]'); b.disabled = true;
    iste('rpc/geo_erisim_bildir', { p_profil_id: profil.id, p_erisim: k.getAttribute('data-erisim'), p_durum: b.getAttribute('data-bildir') })
      .then(function (r) { var v = (r[0] || {}).geo_erisim_bildir; out.textContent = v === 'giris_yok' ? 'Bunu yalnız işletme sahibi yapabilir.' : 'Kaydedildi: ' + v; return yukle(); }, function (h) { out.textContent = 'Kaydedilemedi: ' + h.message; b.disabled = false; });
  });
  yukle().then(function () { document.body.setAttribute('data-hazir', '1'); }, function (h) { document.body.setAttribute('data-hazir', 'hata:' + h.message); });
})();
