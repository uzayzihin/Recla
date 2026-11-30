/* /app kabuğu · hesap içi site teşhisi (recla-bilinc#833): sitedeki /teshis hunisiyle AYNI teşhis, giriş yapmış iş ortağının kendi hesabında.
   Uç: POST /api/tani-site {"site"} → { ok, site, kimlik, izler, bulgular, tek_sey, adimlar } · hata 400/422/429 { ok:false, hata, mesaj }.
   Akış: ilerleme (15 sn sayaç + adım listesi) → üç kart: «İlk düzeltilecek tek şey» · «Nereden kaçıyor» (kanıtlı) · «Dijital izlerin».
   Sonuç hesaba bağlı saklanır (sec.kaydet → owners.meta.site_teshis; site_audits lead satırına bağlı olduğu için kullanılmaz).
   Güvenlik: siteden gelen her metin textContent ile basılır; bağlantı yalnız http(s) adresse açılır (rel noopener); metin HTML olarak basılmaz. */
(function () {
  'use strict';
  var d = document;
  var UC = '/api/tani-site', SURE = 15, ZAMAN_ASIMI = 30000;
  var ADIMLAR = ['Siteni açıyorum', 'İşletme bilgilerini okuyorum', 'Dijital izlerini topluyorum', 'Teknik ölçüm yapıyorum',
    'Kaçak noktalarını kanıtla işaretliyorum', 'İlk düzeltilecek tek şeyi seçiyorum'];
  var METIN = {
    bas: 'Siten okunuyor', alt: 'Yaklaşık 15 saniye sürer. Sonuç hesabına kaydedilir.',
    bitti: 'Teşhis hazır', tek: 'İlk düzeltilecek tek şey', kacak: 'Nereden kaçıyor', iz: 'Dijital izlerin',
    kanit: 'Kanıt', kacakYok: 'Bu okumada kanıtlı bir kaçak noktası çıkmadı.', izYok: 'Sitede başka bir platforma bağlantı bulunamadı.',
    devam: 'Devam et', yeniden: 'Yeniden dene', tekrar: 'Yeniden teşhis et', kayitYok: 'Sonuç bu hesaba kaydedilemedi; ekranda duruyor.', kayitVar: 'Sonuç hesabına kaydedildi.',
    hata: { 400: 'Bu adres okunamadı. Adresi kontrol edip yeniden dene.', 422: 'Site açıldı ama okunacak içerik bulunamadı.',
      429: 'Kısa sürede çok teşhis istendi. Biraz sonra yeniden dene.', ag: 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',
      sure: 'Site 30 saniyede cevap vermedi. Biraz sonra yeniden dene.', bilinmez: 'Teşhis tamamlanamadı. Biraz sonra yeniden dene.' }
  };
  function el(t, c, m) { var e = d.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e; }
  function yazi(x) {
    if (x == null) return '';
    if (typeof x === 'string') return x.trim();
    if (typeof x === 'number' || typeof x === 'boolean') return String(x);
    if (Array.isArray(x)) return x.map(yazi).filter(Boolean).join(' · ');
    if (typeof x === 'object') return Object.keys(x).map(function (k) { return yazi(x[k]); }).filter(Boolean).join(' · ');
    return '';
  }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function guvenliAdres(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }
  function sn(ms) { return (Math.round((Number(ms) || 0) / 100) / 10).toLocaleString('tr-TR') + ' sn'; }

  /* istek: f = fetch (testte sahte) · çözülür { ok:true, sonuc } ya da { ok:false, durum, mesaj } — hiçbir zaman reddedilmez */
  function iste(site, f) {
    f = f || (typeof fetch === 'function' ? fetch : null);
    if (!f) return Promise.resolve({ ok: false, durum: 'ag', mesaj: METIN.hata.ag });
    var ac = typeof AbortController === 'function' ? new AbortController() : null, saat = null;
    if (ac) saat = setTimeout(function () { ac.abort(); }, ZAMAN_ASIMI);
    function bitir(x) { if (saat) clearTimeout(saat); return x; }
    return f(UC, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: String(site || '') }), signal: ac ? ac.signal : undefined })
      .then(function (r) {
        return r.json().then(function (g) { return g; }, function () { return null; }).then(function (g) {
          if (r.ok && g && g.ok) return bitir({ ok: true, sonuc: g });
          var durum = METIN.hata[r.status] ? r.status : 'bilinmez';
          var m = g && typeof g.mesaj === 'string' && g.mesaj.trim() ? g.mesaj.trim() : METIN.hata[durum];
          return bitir({ ok: false, durum: durum, mesaj: m });
        });
      }, function (h) { return bitir({ ok: false, durum: h && h.name === 'AbortError' ? 'sure' : 'ag', mesaj: METIN.hata[h && h.name === 'AbortError' ? 'sure' : 'ag'] }); });
  }

  /* ozet: saklanacak biçim (owners.meta.site_teshis) — boyut sınırlı, yalnız ekrana basılan alanlar */
  function ozet(g, simdi) {
    var k = g.kimlik || {};
    return {
      site: String((g.site && g.site.son_adres) || ''), zaman: new Date(simdi || Date.now()).toISOString(), sure_ms: Number(g.site && g.site.sure_ms) || null,
      kimlik: { ad: yazi(k.ad), sehir: yazi(k.sehir), telefonlar: liste(k.telefonlar).map(yazi).filter(Boolean).slice(0, 5), epostalar: liste(k.epostalar).map(yazi).filter(Boolean).slice(0, 5) },
      izler: liste(g.izler).slice(0, 20).map(function (z) { return { platform: yazi(z && z.platform), url: String((z && z.url) || ''), nereden: yazi(z && z.nereden) }; }),
      bulgular: sirali(g.bulgular).slice(0, 10).map(function (b) { return { kod: yazi(b.kod), agirlik: Number(b.agirlik) || 0, baslik: yazi(b.baslik), aciklama: yazi(b.aciklama), kanit: yazi(b.kanit) }; }),
      tek_sey: g.tek_sey ? { kod: yazi(g.tek_sey.kod), baslik: yazi(g.tek_sey.baslik), neden: yazi(g.tek_sey.neden) } : null
    };
  }
  function sirali(b) { return liste(b).filter(function (x) { return x && (x.baslik || x.aciklama); }).slice().sort(function (a, c) { return (Number(c.agirlik) || 0) - (Number(a.agirlik) || 0); }); }

  function kart(bas, veri) { var k = el('section', 'a-yanit a-teshis-kart'); k.setAttribute('data-teshis-kart', veri); k.appendChild(el('h3', 'a-teshis-kart-bas', bas)); return k; }

  /* sonucCiz: kap içine üç kart (g: uç yanıtı ya da ozet) */
  function sonucCiz(kap, g) {
    var o = typeof g.site === 'string' && g.zaman ? g : ozet(g);
    o.bulgular = liste(o.bulgular); o.izler = liste(o.izler);
    var bas = el('div', 'a-yanit a-teshis-ust'); bas.setAttribute('data-teshis-sonuc', '');
    bas.appendChild(el('p', 'a-yanit-bas', METIN.bitti));
    var alt = [o.site, o.sure_ms ? sn(o.sure_ms) : ''].filter(Boolean).join(' · ');
    if (alt) bas.appendChild(el('p', 'a-kapi-not', alt));
    kap.appendChild(bas);

    var t = kart(METIN.tek, 'tek');
    if (o.tek_sey && (o.tek_sey.baslik || o.tek_sey.neden)) {
      t.appendChild(el('p', 'a-teshis-tek', o.tek_sey.baslik));
      if (o.tek_sey.neden) t.appendChild(el('p', 'a-teshis-neden', o.tek_sey.neden));
    } else t.appendChild(el('p', 'a-teshis-neden', METIN.kacakYok));
    kap.appendChild(t);

    var k = kart(METIN.kacak, 'kacak');
    if (o.bulgular.length) {
      var ul = el('ul', 'a-teshis-liste'); k.appendChild(ul);
      o.bulgular.forEach(function (b) {
        var li = el('li', 'a-teshis-bulgu'); if (b.kod) li.setAttribute('data-kod', b.kod);
        if (b.baslik) li.appendChild(el('b', null, b.baslik));
        if (b.aciklama) li.appendChild(el('span', null, b.aciklama));
        if (b.kanit) { var kn = el('small', 'a-teshis-kanit'); kn.appendChild(el('span', 'a-kurulum-cip', METIN.kanit)); kn.appendChild(d.createTextNode(' ' + b.kanit)); li.appendChild(kn); }
        ul.appendChild(li);
      });
    } else k.appendChild(el('p', 'a-teshis-neden', METIN.kacakYok));
    kap.appendChild(k);

    var z = kart(METIN.iz, 'iz'), km = o.kimlik || {};
    var satir = [['İşletme adı', km.ad], ['Şehir', km.sehir], ['Telefon', (km.telefonlar || []).join(', ')], ['E-posta', (km.epostalar || []).join(', ')]].filter(function (x) { return x[1]; });
    if (satir.length) {
      var dl = el('dl', 'a-teshis-kimlik'); z.appendChild(dl);
      satir.forEach(function (x) { dl.appendChild(el('dt', null, x[0])); dl.appendChild(el('dd', null, x[1])); });
    }
    if (o.izler.length) {
      var iz = el('ul', 'a-teshis-liste'); z.appendChild(iz);
      o.izler.forEach(function (x) {
        var li = el('li', 'a-teshis-iz'); li.appendChild(el('b', null, x.platform || 'Bağlantı'));
        var u = guvenliAdres(x.url);
        if (u) { var a = el('a', null, u.replace(/^https?:\/\//i, '')); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; li.appendChild(a); }
        if (x.nereden) li.appendChild(el('small', 'a-teshis-kanit', 'Bulunduğu yer: ' + x.nereden));
        iz.appendChild(li);
      });
    } else z.appendChild(el('p', 'a-teshis-neden', METIN.izYok));
    kap.appendChild(z);
    return o;
  }

  /* Teshis: kap içinde ilerleme → sonuç. sec: { fetch?, kaydet?(ozet) → Promise, devam?() , devamMetin?, saat? (test: { kur, temizle }) } */
  function Teshis(kap, site, sec) {
    sec = sec || {};
    var S = sec.saat || { kur: function (f, ms) { return setInterval(f, ms); }, temizle: function (i) { clearInterval(i); } };
    kap.textContent = '';
    var ilk = el('div', 'a-yanit a-teshis-ilerleme'); ilk.setAttribute('data-teshis-ilerleme', '');
    var ust = el('p', 'a-teshis-satir'); ust.appendChild(el('b', null, METIN.bas));
    var sayac = el('span', 'a-teshis-sayac', SURE + ' sn'); sayac.setAttribute('data-teshis-sayac', ''); sayac.setAttribute('aria-live', 'off'); ust.appendChild(sayac); ilk.appendChild(ust);
    ilk.appendChild(el('p', 'a-kapi-not', site));
    ilk.appendChild(el('p', 'a-kapi-not', METIN.alt));
    var ul = el('ul', 'a-kurulum a-teshis-adimlar'); ilk.appendChild(ul);
    var li = ADIMLAR.map(function (a, i) {
      var x = el('li', 'a-kurulum-adim'); x.setAttribute('data-teshis-adim', String(i)); x.setAttribute('data-durum', i ? 'bekliyor' : 'suruyor');
      var c = el('span', 'a-kurulum-cember'); c.setAttribute('aria-hidden', 'true'); x.appendChild(c);
      x.appendChild(el('span', 'a-kurulum-ad', a)); ul.appendChild(x); return x;
    });
    var durum = el('p', 'a-onay-durum'); durum.setAttribute('role', 'status'); ilk.appendChild(durum);
    kap.appendChild(ilk);

    var gecen = 0, adim = 0;
    function adimYaz(n) { li.forEach(function (x, i) { var dm = i < n ? 'tamam' : i === n ? 'suruyor' : 'bekliyor'; x.setAttribute('data-durum', dm); x.className = 'a-kurulum-adim' + (dm === 'tamam' ? ' tamam' : dm === 'suruyor' ? ' suruyor' : ''); }); }
    adimYaz(0);
    var tik = S.kur(function () {
      gecen++; var kalan = SURE - gecen; sayac.textContent = kalan > 0 ? kalan + ' sn' : 'Az kaldı';
      var n = Math.min(ADIMLAR.length - 1, Math.floor(gecen / (SURE / ADIMLAR.length))); if (n !== adim) { adim = n; adimYaz(n); }
    }, 1000);

    return iste(site, sec.fetch).then(function (c) {
      S.temizle(tik);
      if (!c.ok) {
        ilk.setAttribute('data-teshis-hata', String(c.durum)); sayac.textContent = '';
        durum.textContent = c.mesaj;
        var y = el('button', 'a-koyu-dugme a-akis-gonder', METIN.yeniden); y.type = 'button'; y.setAttribute('data-teshis-yeniden', '');
        y.addEventListener('click', function () { Teshis(kap, site, sec); });
        ilk.appendChild(y);
        if (sec.devam) { var g = el('button', 'a-acik-dugme', sec.devamMetin || METIN.devam); g.type = 'button'; g.setAttribute('data-teshis-devam', ''); g.addEventListener('click', function () { sec.devam(); }); ilk.appendChild(g); }
        return c;
      }
      adimYaz(ADIMLAR.length);
      kap.textContent = '';
      var o = sonucCiz(kap, c.sonuc);
      var son = el('div', 'a-yanit a-teshis-son'), not = el('p', 'a-kapi-not'); not.setAttribute('data-teshis-kayit', '');
      son.appendChild(not);
      if (sec.devam) { var b = el('button', 'a-koyu-dugme a-akis-gonder', sec.devamMetin || METIN.devam); b.type = 'button'; b.setAttribute('data-teshis-devam', ''); b.addEventListener('click', function () { sec.devam(); }); son.appendChild(b); }
      kap.appendChild(son);
      if (!sec.kaydet) return c;
      return Promise.resolve().then(function () { return sec.kaydet(o); }).then(function () { not.setAttribute('data-teshis-kayit', 'tamam'); not.textContent = METIN.kayitVar; return c; },
        function () { not.setAttribute('data-teshis-kayit', 'hata'); not.textContent = METIN.kayitYok; return c; });
    });
  }

  /* Panel: hesaptaki «Site teşhisi» ekranı — kayıtlı sonuç varsa onu gösterir, yoksa ya da yeniden istenirse kayıtlı adresle teşhis başlatır.
     v: kayıt (RC_KABUK.yukle) · sec: { fetch?, kaydet?, adres(t) (karşılamanın adres doğrulayıcısı) } */
  function Panel(kap, v, sec) {
    sec = sec || {};
    var o = (v && v.owner) || {};
    kap.textContent = '';
    if (o.teshis && o.teshis.zaman) {
      sonucCiz(kap, o.teshis);
      var s = el('div', 'a-yanit a-teshis-son');
      var zt = ''; try { zt = new Date(o.teshis.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }); } catch (e) {}
      if (zt) s.appendChild(el('p', 'a-kapi-not', 'Son teşhis: ' + zt));
      var b = el('button', 'a-koyu-dugme a-akis-gonder', METIN.tekrar); b.type = 'button'; b.setAttribute('data-teshis-tekrar', '');
      b.addEventListener('click', function () { Panel(kap, { owner: { site: o.site || o.teshis.site } }, sec); });
      s.appendChild(b); kap.appendChild(s);
      return;
    }
    var f = el('form', 'a-yanit a-akis-form'); f.setAttribute('novalidate', ''); f.setAttribute('data-teshis-form', '');
    f.appendChild(el('p', 'a-yanit-bas', 'Siteni teşhis et'));
    f.appendChild(el('p', null, 'Siten okunur; ilk düzeltilecek tek şey, kaçak noktaları ve dijital izlerin çıkar.'));
    var l = el('label', 'a-akis-alan'); l.appendChild(el('span', null, 'Web sitenin adresi'));
    var i = el('input'); i.name = 'site'; i.type = 'url'; i.inputMode = 'url'; i.placeholder = 'Örn: firmam.com'; i.autocomplete = 'url'; i.value = o.site || '';
    i.setAttribute('autocapitalize', 'off'); i.setAttribute('spellcheck', 'false'); l.appendChild(i); f.appendChild(l);
    var cta = el('button', 'a-koyu-dugme a-akis-gonder', 'Teşhisi başlat'); cta.type = 'submit'; cta.setAttribute('data-teshis-baslat', ''); f.appendChild(cta);
    var ip = el('p', 'a-kapi-not'); f.appendChild(ip);
    function gecerli() { return sec.adres ? sec.adres(i.value) : String(i.value || '').trim(); }
    function denetle() { var ok = !!gecerli(); cta.disabled = !ok; ip.hidden = ok; ip.textContent = ok ? '' : 'Web sitenin adresini yaz (örn: firmam.com).'; }
    i.addEventListener('input', denetle);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); var a = gecerli(); if (!a) return;
      var g = el('div', 'a-teshis-kap'); kap.textContent = ''; kap.appendChild(g);
      Teshis(g, a, { fetch: sec.fetch, kaydet: sec.kaydet });
    }, true);
    kap.appendChild(f); denetle();
  }

  window.RC_KABUK_TESHIS = { iste: iste, ozet: ozet, sonucCiz: sonucCiz, Teshis: Teshis, Panel: Panel, ADIMLAR: ADIMLAR, METIN: METIN, SURE: SURE, UC: UC };
})();
