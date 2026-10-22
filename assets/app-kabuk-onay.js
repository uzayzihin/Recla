/* /app kabuğu · Onay ekranı (aşama 2): onay bekleyen partiler listesi ve ayrıntısı.
   Kart yalnız ayrıntıyı açar; gönderim yalnız ayrıntıdaki "Onayla & gönder" dokunuşuyla (veri katmanı partiOnayla: görülen metnin parmak izi
   yeniden okunur, değiştiyse istek yok; sonra sahibin jetonuyla sunucunun onay ucu). Düzenle sürerken gönderim kapalı. Reddet partiyi iptal eder.
   Girişsiz örnek kipte örnek parti "örnek" işaretiyle görünür; her dokunuş girişi açar, dış istek yok. */
(function () {
  'use strict';
  var d = document;
  var KANAL = { wa: 'WhatsApp', posta: 'E-posta', site: 'Site', magaza: 'App Store', ig: 'Instagram' };
  var KARAR_YAZI = { muhur_uyusmuyor: 'Taslak değişmiş; yeni onay gerekir.', bulunamadi: 'Taslak bulunamadı.', giris_yok: 'Bunu yalnız işletme sahibi yapabilir.' };
  var ORNEK_TASLAK = function (ad) { return 'Merhaba,\n' + ad + ' olarak size kısa bir önerimiz var. Gerçek sürümde bu cümleyi sitenden okuduğum teklifle yazarım.\n15 dakikalık bir görüşme uygun mu?'; };
  /* Onay penceresi gönderilecek metnin tamamını gösterir, örnek kipte de: gövde + yasal imza + ret bağlantısı. Satırlar sunucunun yasal ekiyle
     birebir (claude-proxy/uyum.js imzaBlogu, yer tutuculu); ret bağlantısı kişiye özel olduğu için yerinde sabit yer tutucu durur. Örnekte
     yalnız unvan satırı var (MERSİS · adres · telefon örnek kayıtta yok, uydurulmaz). Konu sunucunun öneğiyle. */
  var KONU_ONEKI = 'Tanıtım: ', RET_YER_TUTUCU = '[kişiye özel ret bağlantısı]';
  function yasalEk(unvan) { return [unvan, '', 'Bu ileti ticari elektronik iletidir.', 'Listeden çıkmak için: ' + RET_YER_TUTUCU].join('\n'); }
  function ornekParti(ad) {
    return [{ id: 'ornek-p1', kanal: 'posta', saat: '', ornek: true, parmak: 'ornek',
      mesajlar: [1, 2, 3].map(function (n) { return { id: 'ornek-m' + n, kime: 'Müşteri ' + n + ' (örnek)', tur: 'örnek', ilce: '', konu: KONU_ONEKI + ad + ' ile tanışma', metin: ORNEK_TASLAK(ad) + '\n\n' + yasalEk(ad), neden: 'örnek' }; }) }];
  }
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function dugme(c, m, f) { var b = el('button', c, m); b.type = 'button'; b.addEventListener('click', f); return b; }
  function ornekIsaret() { var s = el('span', 'a-onay-ornek', 'örnek'); s.setAttribute('data-ornek', 'parti'); return s; }
  /* §FH: zamanlanan parti (parti_durumu 'scheduled' — sınır doldu, onay korundu). Pencere metni sunucunun pencereMetni'yle birebir (claude-proxy/onay-kapisi.js). */
  function zamanlandiMi(x) { return x.parti_durumu === 'scheduled'; }
  function pencereMetni(iso) {
    var t = new Date(iso).getTime(); if (!iso || isNaN(t)) return 'sonraki gönderim penceresi';
    var g = new Date(t + 3 * 3600 * 1000), p = function (n) { return String(n).padStart(2, '0'); };
    return p(g.getUTCDate()) + '.' + p(g.getUTCMonth() + 1) + '.' + g.getUTCFullYear() + ' ' + p(g.getUTCHours()) + ':' + p(g.getUTCMinutes()) + ' (TSİ)';
  }
  function zamanIsaret() { var s = el('span', 'a-onay-ornek', 'Zamanlandı'); s.setAttribute('data-parti-durumu', 'scheduled'); return s; }
  /* gönderim sonucu 'zamanlandi': kaç mesaj gitti, kaçı hangi pencereye kaldı. "Gönderilemedi" yazılmaz (zamanlama başarısızlık değil). */
  function zamanYazi(s) {
    var kalan = s.ertelenen ? ' · ' + s.ertelenen + ' mesaj o saatte gider (günlük sınır doldu)' : ' · günlük sınır doldu';
    return (s.sayi > 0 ? 'Tamam. ' + s.sayi + ' mesaj gönderildi. ' : '') + 'Zamanlandı: ' + pencereMetni(s.pencere) + kalan + '.';
  }

  /* kap: çizim yeri · sec: { ornek, partiler, giris (girişi açar), K (veri katmanı), sonra (yeniden okuma sonrası) } */
  function Onay(kap, sec) {
    var acik = null, duzen = null, gidiyor = false, durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status');
    function bildir(m) { durum.textContent = m; }
    function liste() {
      kap.textContent = '';
      var p = sec.partiler; if (!p.length) { kap.appendChild(durum); return; }
      /* onay bekleyenler önce; zamanlananlar (onaylı, sınır yüzünden sonraki pencerede) ayrı başlıkta, onay sayısına girmez */
      [['Onay bekleyenler', p.filter(function (x) { return !zamanlandiMi(x); })], ['Zamanlananlar', p.filter(zamanlandiMi)]].forEach(function (gr) {
        if (!gr[1].length) return;
        var bas = el('h2', 'a-grup-bas a-onay-bas'); bas.appendChild(el('span', null, gr[0])); bas.appendChild(el('span', 'a-onay-say', String(gr[1].length))); kap.appendChild(bas);
        gr[1].forEach(function (x) {
          var ilk = x.mesajlar[0], k = el('button', 'a-onay-kart'); k.type = 'button'; k.setAttribute('data-parti', x.id);
          var ust = el('span', 'a-onay-ust'); ust.appendChild(el('b', null, ilk.kime + (x.mesajlar.length > 1 ? ' +' + (x.mesajlar.length - 1) : '')));
          if (x.ornek) ust.appendChild(ornekIsaret()); if (zamanlandiMi(x)) ust.appendChild(zamanIsaret()); ust.appendChild(el('span', 'a-onay-kanal', KANAL[x.kanal] || x.kanal)); k.appendChild(ust);
          k.appendChild(el('span', 'a-onay-alt', x.mesajlar.length + ' mesaj · ' + (KANAL[x.kanal] || x.kanal) + (x.saat ? ' · ' + x.saat : '')));
          k.appendChild(el('span', 'a-onay-govde', ilk.metin));
          k.addEventListener('click', function () { acik = x.id; duzen = null; ayrinti(); });
          kap.appendChild(k);
        });
      });
      kap.appendChild(durum);
    }
    function ayrinti() {
      var p = sec.partiler.filter(function (x) { return x.id === acik; })[0];
      kap.textContent = '';
      kap.appendChild(dugme('a-onay-geri', 'Geri', function () { acik = null; duzen = null; liste(); }));
      if (!p) { kap.appendChild(el('p', 'a-kapi-not', KARAR_YAZI.bulunamadi)); kap.appendChild(durum); return; }
      var ornek = !!(p.ornek || sec.ornek), zm = zamanlandiMi(p), ic = el('div', 'a-onay-detay'); ic.setAttribute('data-parti-detay', p.id); kap.appendChild(ic);
      p.mesajlar.forEach(function (m) {
        var s = el('div', 'a-onay-mesaj');
        var ust = el('div', 'a-onay-kime'); ust.appendChild(d.createTextNode('Kime ')); ust.appendChild(el('b', null, m.kime));
        var tur = [m.tur, m.ilce].filter(Boolean).join(' · '); if (tur) ust.appendChild(el('span', null, tur)); ust.appendChild(el('span', 'a-onay-kanal', KANAL[p.kanal] || p.kanal));
        s.appendChild(ust);
        if (m.konu) s.appendChild(el('div', 'a-onay-konu', m.konu));
        if (duzen === m.id) {
          var t = el('textarea', 'a-onay-yazi'); t.value = m.metin; t.setAttribute('aria-label', 'Mesaj metni'); s.appendChild(t);
          var ar = el('div', 'a-onay-arac');
          ar.appendChild(dugme('a-acik-dugme', 'Vazgeç', function () { duzen = null; ayrinti(); }));
          ar.appendChild(dugme('a-koyu-dugme', 'Kaydet', function () { kaydet(m, t.value); }));
          s.appendChild(ar);
        } else {
          s.appendChild(el('div', 'a-onay-metin', m.metin));
          if (m.neden) s.appendChild(el('div', 'a-onay-neden', 'Neden bu mesaj: ' + m.neden));
          if (!zm) {
            var ar2 = el('div', 'a-onay-arac');
            ar2.appendChild(dugme('a-acik-dugme', 'Düzenle', function () { if (ornek) { sec.giris(); return; } duzen = m.id; ayrinti(); }));
            s.appendChild(ar2);
          }
        }
        ic.appendChild(s);
      });
      if (zm) {
        /* onaylı, zamanlanmış parti: yeniden onay/düzenleme yok (metin değişirse onay düşer); sunucunun notu aynen (pencere notta) */
        var zs = el('p', 'a-onay-sonra', 'Zamanlandı. Onaylandı, günlük sınır dolduğu için sonraki gönderim penceresinde gider.' + (p.not ? ' Not: ' + p.not : ''));
        zs.setAttribute('data-parti-durumu', 'scheduled'); ic.appendChild(zs);
        var za = el('div', 'a-onay-arac'); za.appendChild(dugme('a-acik-dugme', 'İptal et', function () { reddet(p, ornek); })); ic.appendChild(za);
        ic.appendChild(durum); return;
      }
      ic.appendChild(el('p', 'a-onay-sonra', 'Onaylayınca ' + (KANAL[p.kanal] || p.kanal) + ' ile hemen gider.'));
      var alt = el('div', 'a-onay-arac'); alt.appendChild(dugme('a-acik-dugme', 'Reddet', function () { reddet(p, ornek); })); ic.appendChild(alt);
      var g = dugme('a-koyu-dugme a-onay-gonder', gidiyor ? 'Gönderiliyor…' : 'Onayla & gönder', function () { gonder(p, ornek); });
      g.setAttribute('data-parti-gonder', p.id); g.disabled = !!duzen || gidiyor; if (ornek) g.appendChild(ornekIsaret());
      ic.appendChild(g); ic.appendChild(durum);
    }
    function tazele() { return sec.K.partiOku().then(function (l) { sec.partiler = l || []; if (sec.sonra) sec.sonra(sec.partiler); }); }
    function gonder(p, ornek) {
      if (ornek) { sec.giris(); return; }
      if (duzen || gidiyor) return;
      gidiyor = true; ayrinti();
      sec.K.partiOnayla(p.id, p.parmak).then(function (s) { return s; }, function (h) { return { durum: 'hata', mesaj: h && h.message || String(h) }; }).then(function (s) {
        gidiyor = false;
        if (s.durum === 'zamanlandi') { acik = null; return tazele().then(function () { liste(); bildir(zamanYazi(s)); }); }
        if (s.durum === 'gonderildi') { acik = null; return tazele().then(function () { liste(); bildir('Tamam. ' + s.sayi + ' mesaj gönderildi.' + (s.hatalar && s.hatalar.length ? ' Gönderilemedi: ' + s.hatalar.join('; ') : '')); }); }
        /* gönderilemedi (sunucu sent 0 + hata): sebep görünür, parti listede kalır (yeniden okuma yok, "Tamam" yok) */
        var yazi = s.durum === 'hata' ? 'Hata: ' + s.mesaj : KARAR_YAZI[s.durum] || 'Gönderilemedi: ' + (s.mesaj || s.durum);
        return (s.durum === 'muhur_uyusmuyor' || s.durum === 'bulunamadi' ? tazele() : Promise.resolve()).then(function () { ayrinti(); bildir(yazi); });
      });
    }
    function reddet(p, ornek) {
      if (ornek) { sec.giris(); return; }
      if (!window.confirm('Bu parti iptal edilsin mi? Mesajlar gönderilmeyecek.')) return;
      sec.K.partiReddet(p.id).then(function () { acik = null; return tazele().then(function () { liste(); bildir('Parti iptal edildi.'); }); },
        function (h) { bildir('İptal başarısız: ' + (h && h.message || h)); });
    }
    function kaydet(m, metin) {
      if (!String(metin).trim()) { bildir('Mesaj boş olamaz.'); return; }
      sec.K.mesajDuzenle(m.id, m.konu, String(metin).trim()).then(function () { duzen = null; return tazele().then(function () { ayrinti(); bildir('Mesaj güncellendi.'); }); },
        function (h) { bildir('Kaydedilemedi: ' + (h && h.message || h)); });
    }
    liste();
    return { liste: liste };
  }
  window.RC_KABUK_ONAY = { Onay: Onay, ornekParti: ornekParti, KANAL: KANAL, pencereMetni: pencereMetni };
})();
