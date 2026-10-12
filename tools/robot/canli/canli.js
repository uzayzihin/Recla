/* Canlı nabız · sayfa istemcisi (fiş 20260929-1710 Aşama 1b · şef 17:58: "live olmaliyiz her salise guncellenmeli").
 *
 * Kaynak: gözcünün nabzı (saniyede en çok 1; sayfada dürüstçe "1 sn'de bir güncellenir" yazar). Taşıma: Supabase Realtime
 * (robot_canli_nabiz tek satır UPSERT, 0091) ya da yerel ölçüm için SSE (yerel.py /akis). Aşama 2: /robots aynı kökenden 1 sn
 * yoklar (canli.json; /robots CSP'si connect-src 'self', dış köken açılmaz). Yoklamada aynı nabız tekrar gelir: gonderim
 * değişmedikçe işlenmez (gecikme örneği şişmez). Ziyaretçinin saati kaynaktan 2 sn'den fazla saparsa gecikme cevabın Date
 * başlığıyla düzeltilir (1 sn çözünürlük; altında düzeltme yok).
 * Durum: 'canli' · 'olculuyor' · 'durgun' (bağlantı var, 40 sn yeni nabız yok: akış durdu) · 'baglanti_yok' · 'bekleniyor'.
 * Kurallar (Recla Beyni: sahte canlılık yok):
 *   · Yalnız textContent. Nabızdaki her değer sayı ya da SABİT SÖZLÜKTEN kod; sözlük dışı kod "████" basılır, nabız kapıdan
 *     geçmezse hiç işlenmez (red sayacı artar).
 *   · "canlı" YALNIZ: bağlantı açık + son ileti ≤ DURGUN_SN önce + gecikme ölçülmüş (en az 1 örnek). Değilse "bağlantı yok ·
 *     son hareket X önce" ya da "hareket yok · son hareket X önce"; animasyon yok.
 *   · Koşan satırı son_sn + (şimdi − ölçüm) ≥ 300 sn olunca listeden düşer (onay bekleyen hariç).
 *   · Gecikme = nabzın alındığı an − son olayın zamanı (z_son), ms; son 200 örnekten p50/p95.
 *   · Yalnız görünür sekmede abone (Realtime ileti kotası: her istemci her değişikliği ayrı ileti sayar).
 */
(function (kok) {
  'use strict';
  var KOSAN_SN = 300;
  var DURGUN_SN = 40;
  var BAYAT_SN = 600;             // onarım 1 B29: nabzın kendi gönderim anı 10 dk'dan eskiyse (saat kayması payı) akış durmuş sayılır            // gözcü olay yokken 30 sn'de bir yaşam işareti gönderir
  var ORNEK_UST = 200;
  var GIZLI = '████';
  var TUR = ['lider', 'cip', 'diger', 'is_akisi', 'alt_ajan', 'onay'];
  var TUR_AD = {
    lider: ['lider robot', 'lead robot'], cip: ['iş fişi robotu', 'work-order robot'], diger: ['oturum', 'session'],
    is_akisi: ['iş akışı ajanı', 'workflow agent'], alt_ajan: ['asistan robotu', 'assistant robot'],
    onay: ['onayını bekliyor', 'awaiting your approval']
  };
  var ROL_AD = {
    denetci: ['Bağımsız Denetçi', 'Independent Auditor'], kayit: ['Kayıt Robotu', 'Record Robot'],
    kontrol: ['Kontrol Robotu', 'Control Robot'], devir: ['Gündoğumu-Günbatımı Robotu', 'Sunrise-Sunset Robot'],
    hesap: ['Hesap ve Giriş Robotu', 'Account Robot'], ders: ['Kaynak İzi Robotu', 'Source Trail Robot'],
    prototip: ['Prototip Robotu', 'Prototype Robot'], app: ['/app Robotu', '/app Robot'], geo: ['GEO/SEO Robotu', 'GEO/SEO Robot'],
    portal: ['Portal ve Vaka Robotu', 'Portal and Case Robot'], musteri: ['İş ortağı Teslim Robotu', 'Client Delivery Robot'],
    moneyin: ['MONEY IN Robotu', 'MONEY IN Robot'], satis: ['Satış Robotu', 'Sales Robot'], icerik: ['İçerik Robotu', 'Content Robot'],
    site: ['Site Robotu', 'Site Robot'], altyapi: ['Altyapı Robotu', 'Infrastructure Robot'],
    sistem: ['Sistem İnşa Robotu', 'System Builder Robot'], olcum: ['Ölçüm Robotu', 'Measurement Robot']
  };
  var ROL_YOL = { ders: 'kaynak-izi' };   // yayın adresi (kart kimliği · günlük yolu): tabir kararı 23 Eyl
  var SINIF = /^H(?:[1-9]|1[0-9]|2[0-6])$/;
  var BUGUN = ['yazilan_mesaj', 'cip_tiklama', 'run_dugmesi', 'yalniz_gorsel', 'komut_kaydi', 'baglam_ozeti', 'oturumlar_arasi',
    'gorev_bildirimi', 'kesme', 'insan_diger', 'diger_kayit', 'arac_cagrisi', 'asistan_arac_cagrisi', 'fis_denetimi', 'fis_ret',
    'kisit_kapisi', 'kisit_ret', 'bildirim', 'defter_cip', 'defter_kullanici_onayi'];
  /* Tanım sürümü (kosan.TANIM, onarım 30 Eyl): sayfadaki tanım cümleleri bu sürümün. Eski gözcünün nabzı (tanım yok) kapıdan geçer
     ama o kutular basılı değer ve basılı damgasıyla kalır: değer ile damgası hep birlikte güncellenir (donuk damga 0). */
  var TANIM = 2;
  var TR_MS = 3 * 3600 * 1000;   // Türkiye saati (UTC+3, yaz saati yok): "bugün" o günün ölçümüne bakar

  function sayi(v) { return v === null || (typeof v === 'number' && isFinite(v) && v >= 0 && Math.floor(v) === v); }
  function ad(sozluk, kod, dil) { var x = Object.prototype.hasOwnProperty.call(sozluk, kod) ? sozluk[kod] : null; return x ? x[dil || 0] : GIZLI; }

  /* Nabız kapısı: gözcünün nabiz_kapisi ile aynı biçim. Geçmezse null. */
  function kapi(nb) {
    if (!nb || typeof nb !== 'object' || nb.anahtar !== 'recla' || nb.surum !== 1) return null;
    var alan = ['gonderim', 'z_son', 'aralik_ms', 'n', 'arac_bugun'];
    for (var i = 0; i < alan.length; i++) if (!sayi(nb[alan[i]])) return null;
    if (!nb.sinif || typeof nb.sinif !== 'object') return null;
    for (var s in nb.sinif) if (!SINIF.test(s) || !sayi(nb.sinif[s])) return null;
    var ko = nb.kosan;
    if (ko) {
      if (!ko.sayim || !Array.isArray(ko.liste) || !sayi(ko.olcum) || !sayi(ko.bosta)) return null;
      for (var t in ko.sayim) if (TUR.indexOf(t) < 0 || !sayi(ko.sayim[t])) return null;
      for (var j = 0; j < ko.liste.length; j++) {
        var x = ko.liste[j];
        if (!x || TUR.indexOf(x.tur) < 0 || !sayi(x.son_sn) || !sayi(x.o) || (x.rol !== null && typeof x.rol !== 'string')) return null;
      }
    }
    if (nb.bugun) {
      for (var b in nb.bugun.sayim || {}) if (BUGUN.indexOf(b) < 0 || !sayi(nb.bugun.sayim[b])) return null;
      if (nb.bugun.gun !== undefined && !/^\d{4}-\d\d-\d\d$/.test(String(nb.bugun.gun))) return null;
    }
    if (!nb.gecikme || !sayi(nb.gecikme.ornek) || !sayi(nb.gecikme.p50) || !sayi(nb.gecikme.p95)) return null;
    return nb;
  }

  function yuzdelik(dizi, p) {
    if (!dizi.length) return null;
    var d = dizi.slice().sort(function (a, b) { return a - b; });
    return d[Math.min(d.length - 1, Math.round(p / 100 * (d.length - 1)))];
  }

  function yeni() { return { nb: null, alindi: null, ornek: [], red: 0, baglanti: false, fark: 0, fark_ornek: [], tekrar: 0 }; }

  /* Ziyaretçi saati ↔ kaynak saati: Date başlığı (1 sn'ye kesik) → fark örneği; ortanca |fark| > 2 sn ise uygulanır. */
  function saatFarki(durum, sunucu, yerel) {
    if (!isFinite(sunucu)) return durum.fark;
    durum.fark_ornek.push(sunucu + 500 - yerel);
    if (durum.fark_ornek.length > 15) durum.fark_ornek.shift();
    var f = yuzdelik(durum.fark_ornek, 50);
    durum.fark = Math.abs(f) > 2000 ? f : 0;
    return durum.fark;
  }

  /* Nabzı işle. alindi: sayfanın saati (ms). Gecikme örneği yalnız CANLI gelen ve yeni olay taşıyan nabızdan (n > 0);
     ilk okuma (bağlanınca verilen son nabız) örnek sayılmaz: eski nabız gecikmeyi şişirir, canlılık kanıtı da değildir. */
  function al(durum, ham, alindi, ilk) {
    var nb = kapi(ham);
    if (!nb) { durum.red++; return durum; }
    if (durum.nb && durum.nb.gonderim === nb.gonderim) { durum.tekrar++; return durum; }   // yoklamada aynı nabız
    durum.nb = nb; durum.alindi = alindi;
    if (!ilk && nb.n > 0 && nb.z_son !== null) {
      durum.ornek.push(Math.max(0, alindi - nb.z_son));
      if (durum.ornek.length > ORNEK_UST) durum.ornek.shift();
    }
    return durum;
  }

  /* Görünüm: saf işlev (sınama bunu ölçer). */
  function gorunum(durum, simdi, dil) {
    var nb = durum.nb, g = { durum: 'bekleniyor', son_hareket_sn: null, gecikme: { ornek: durum.ornek.length,
      p50: yuzdelik(durum.ornek, 50), p95: yuzdelik(durum.ornek, 95) }, kosan: [], sayim: {}, bugun: null, cozunurluk_ms: null,
      red: durum.red };
    if (!nb) { g.durum = durum.baglanti ? 'bekleniyor' : 'baglanti_yok'; return g; }
    g.son_hareket_sn = nb.z_son === null ? null : Math.max(0, Math.round((simdi - nb.z_son) / 1000));
    g.cozunurluk_ms = nb.aralik_ms;
    var sessiz = (simdi - durum.alindi) / 1000;
    if (!durum.baglanti) g.durum = 'baglanti_yok';
    else if (sessiz > DURGUN_SN || (isFinite(nb.gonderim) && (simdi - nb.gonderim) / 1000 > BAYAT_SN)) g.durum = 'durgun';  // onarım 1 B29: aynı kökten taze okunan ama günler önce yazılmış nabız da canlı değildir
    else if (g.gecikme.ornek < 1) g.durum = 'olculuyor';
    else g.durum = 'canli';
    g.kosan_gecerli = !!(nb.kosan && nb.kosan.tanim === TANIM);
    if (g.kosan_gecerli) {
      var yas = Math.max(0, (simdi - nb.kosan.olcum) / 1000);
      for (var i = 0; i < nb.kosan.liste.length; i++) {
        var x = nb.kosan.liste[i], sn = x.son_sn + yas;
        if (x.tur !== 'onay' && sn >= KOSAN_SN) continue;       // eski olay "koşuyor" gösterilmez
        g.kosan.push({ tur: ad(TUR_AD, x.tur, dil), rol: x.rol === null ? null : ad(ROL_AD, x.rol, dil), sn: Math.round(sn),
          anahtar: x.rol !== null && Object.prototype.hasOwnProperty.call(ROL_AD, x.rol) ? (ROL_YOL[x.rol] || x.rol) : null, kod: x.tur });
      }
      for (var t in nb.kosan.sayim) g.sayim[t] = nb.kosan.sayim[t];
      g.bosta = nb.kosan.bosta; g.oteki_hesap = nb.kosan.oteki_hesap ? nb.kosan.oteki_hesap.surec : null;
      g.kosan_olcum = nb.kosan.olcum;
    }
    // Canlı değilken yalnız onay bekleyen kalır ve o da yalnız görüntü tazeyse (< 300 sn): eski görüntü "şu an" diye gösterilmez.
    var tazeGoruntu = nb.kosan && (simdi - nb.kosan.olcum) / 1000 < KOSAN_SN;
    if (g.durum !== 'canli') g.kosan = g.kosan.filter(function (x) { return x.kod === 'onay' && tazeGoruntu; });
    var bg = nb.bugun && nb.bugun.tanim === TANIM ? nb.bugun : null;
    g.bugun = bg ? bg.sayim : null; g.bugun_olcum = bg ? bg.olcum : null; g.bugun_gun = bg ? bg.gun || null : null;
    g.bugun_etiket = bg && bg.gun ? gunEtiketi(bg.gun, simdi) : null;
    g.arac_bugun = nb.arac_bugun; g.gonderim = nb.gonderim; g.butce_kip = nb.butce ? nb.butce.kip : null;
    g.arac_gun = nb.bugun && nb.bugun.gun ? nb.bugun.gun : null;
    g.arac_etiket = g.arac_gun ? gunEtiketi(g.arac_gun, simdi) : null;
    return g;
  }

  /* "bugün" yalnız ölçümün günü ziyaretçinin şu anki Türkiye günüyse; değilse ölçümün tarihi ("29 Eyl"): dünün sayısı "bugün" olmaz. */
  var AY_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  var AY_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function gunEtiketi(gun, simdi) {
    var bugunTR = new Date(simdi + TR_MS).toISOString().slice(0, 10), p = gun.split('-');
    return gun === bugunTR ? ['bugün', 'today'] : [(+p[2]) + ' ' + AY_TR[+p[1] - 1], AY_EN[+p[1] - 1] + ' ' + (+p[2])];
  }

  var DURUM_METIN = {
    canli: ['canlı', 'live'], olculuyor: ['bağlandı · gecikme ölçülüyor', 'connected · measuring latency'],
    durgun: ['akış durdu', 'stream stopped'], baglanti_yok: ['bağlantı yok', 'no connection'], bekleniyor: ['bağlanıyor', 'connecting']
  };

  /* Ölçüm anı basılı biçimle aynı: "29 Eyl 19:23:49" · "Sep 29, 19:23:49" (tarihsiz saat bayat ölçümü bugünkü gibi gösterir). */
  function saat(ms, dil) {
    if (ms === null || ms === undefined) return GIZLI;
    var d = new Date(ms), s = d.toLocaleTimeString(dil ? 'en-GB' : 'tr-TR');
    return dil ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + s
      : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + s;
  }
  function bic(n, dil) { return typeof n === 'number' ? n.toLocaleString(dil ? 'en-US' : 'tr-TR') : GIZLI; }
  function sure(sn, dil) {
    if (sn === null) return GIZLI;
    if (sn < 60) return sn + (dil ? ' s ago' : ' sn önce');
    if (sn < 3600) return Math.round(sn / 60) + (dil ? ' min ago' : ' dk önce');
    return Math.round(sn / 3600) + (dil ? ' h ago' : ' sa önce');
  }

  /* ISO an (+03:00) → <time datetime> ve kutunun data-olcum özniteliği için (sayfa.py iso() ile aynı biçim). */
  function isoTR(ms) {
    return new Date(Math.floor(ms / 1000) * 1000 + TR_MS).toISOString().slice(0, 19) + '+03:00';
  }

  function bas(kokEl, g, dil) {
    /* Aynı adlı BÜTÜN yuvalar (onarım O1: querySelector yalnız ilkini tazeliyordu; 5 kutunun damgası basım anında kalıyordu). */
    function hepsi(ad) { return kokEl.querySelectorAll('[data-canli="' + ad + '"]'); }
    function yaz(ad, metin) { var e = hepsi(ad); for (var i = 0; i < e.length; i++) e[i].textContent = metin; }
    /* Damga yuvası: metin + <time datetime> + kutunun data-olcum'u birlikte (değer yazıldıysa damga da yazılır). */
    function damga(ad, ms) {
      if (ms === null || ms === undefined) return;
      var e = hepsi(ad);
      for (var i = 0; i < e.length; i++) {
        e[i].textContent = saat(ms, dil);
        if (e[i].setAttribute) e[i].setAttribute('datetime', isoTR(ms));
        var kutu = e[i].closest ? e[i].closest('[data-olcum]') : null;
        if (kutu) kutu.setAttribute('data-olcum', isoTR(ms));
      }
    }
    var dm = DURUM_METIN[g.durum][dil || 0];
    yaz('durum', g.durum === 'canli' ? dm : dm + ' · ' + (dil ? 'last activity ' : 'son hareket ') + sure(g.son_hareket_sn, dil));
    kokEl.setAttribute('data-canli-durum', g.durum);
    yaz('son-hareket', sure(g.son_hareket_sn, dil));
    yaz('gecikme', g.gecikme.ornek ? ('p50 ' + g.gecikme.p50 + ' ms · p95 ' + g.gecikme.p95 + ' ms · ' + g.gecikme.ornek +
      (dil ? ' samples' : ' örnek')) : (dil ? 'not measured yet' : 'henüz ölçülmedi'));
    /* "1 sn'de bir güncellenir" yalnız akış bağlıyken: "akış bağlı değil" ile aynı anda görünmez (onarım 30 Eyl). */
    var bagli = g.durum === 'canli' || g.durum === 'olculuyor';
    yaz('cozunurluk', bagli && g.cozunurluk_ms ? ' · ' + (dil ? 'updates every ' + g.cozunurluk_ms / 1000 + ' s' :
      g.cozunurluk_ms / 1000 + " sn'de bir güncellenir") : '');
    yaz('olcum', saat(g.gonderim, dil));
    if (g.arac_bugun !== undefined && g.arac_bugun !== null) {
      yaz('arac-bugun', bic(g.arac_bugun, dil)); damga('arac-olcum', g.gonderim);
      if (g.arac_etiket) yaz('arac-gun', g.arac_etiket[dil || 0]);
    }
    if (g.kosan_gecerli) {
      TUR.forEach(function (t) { if (g.sayim[t] !== undefined) yaz('sayim-' + t, String(g.sayim[t])); });
      var top = null;
      TUR.forEach(function (t) { if (t !== 'onay' && g.sayim[t] !== undefined) top = (top || 0) + g.sayim[t]; });
      if (top !== null) yaz('kosan-toplam', String(top));
      yaz('bosta', g.bosta === undefined || g.bosta === null ? GIZLI : String(g.bosta));
      yaz('oteki-hesap', g.oteki_hesap === undefined || g.oteki_hesap === null ? GIZLI : String(g.oteki_hesap));
      damga('kosan-olcum', g.kosan_olcum);
    }
    if (g.bugun) {
      BUGUN.forEach(function (b) { if (g.bugun[b] !== undefined) yaz('bugun-' + b, String(g.bugun[b])); });
      damga('bugun-olcum', g.bugun_olcum);
      if (g.bugun_etiket) yaz('bugun-gun', g.bugun_etiket[dil || 0]);
    }
    /* Robot kartları: data-canli-rol="<anahtar>" yuvası yalnız o rolün şu an koşan satırıyla dolar; öteki yuvalar boşalır. */
    var yuva = g.kosan_gecerli && kokEl.querySelectorAll ? kokEl.querySelectorAll('[data-canli-rol]') : [];
    for (var y = 0; y < yuva.length; y++) {
      var rk = yuva[y].getAttribute('data-canli-rol'), bul = null;
      for (var q = 0; q < g.kosan.length; q++) if (g.kosan[q].anahtar === rk) { bul = g.kosan[q]; break; }
      yuva[y].textContent = bul ? ((dil ? 'now: ' : 'şu an: ') + bul.tur + ' · ' + sure(bul.sn, dil)) : '';
    }
    var liste = g.kosan_gecerli || !g.gonderim ? hepsi('kosan')[0] : null;
    if (liste) {
      while (liste.firstChild) liste.removeChild(liste.firstChild);
      g.kosan.forEach(function (x) {
        var li = document.createElement('li');
        li.textContent = x.tur + (x.rol ? ' · ' + x.rol : '') + ' · ' + sure(x.sn, dil);
        liste.appendChild(li);
      });
      if (!g.kosan.length) {                                       // boş liste sessiz kalmaz: neden boş olduğu yazılır
        var bos = document.createElement('li');
        bos.textContent = g.durum === 'canli' ? (dil ? 'nothing running right now' : 'şu an koşan yok')
          : (dil ? 'stream not connected: what is running now cannot be measured' : 'akış bağlı değil: şu an koşan ölçülemiyor');
        liste.appendChild(bos);
      }
    }
  }

  /* Yoklama aralığı: taze akışta 1 sn; akış durduysa 5 sn; bağlantı yoksa 10 sn (boşuna istek yok). */
  function aralik(durum, simdi) {
    if (!durum.baglanti) return 10000;
    if (!durum.nb || (simdi - durum.alindi) / 1000 > DURGUN_SN) return 5000;
    return 1000;
  }

  /* Bağlan: {kok: Element, yoklama: adres} · {kok, sse: '/akis'} · {kok, supabase: {istemci}}. Görünür sekmede açık. */
  function bagla(o) {
    var durum = yeni(), kapat = null, dil = o.dil || 0;
    function isle(ham) { al(durum, ham, Date.now()); }
    // Basılı görüntü (sayfanın kendi anlık ölçümü): ilk okuma sayılır; alındığı an = ölçüldüğü an (bağlantı yok, "canlı" değil).
    if (o.ilk) al(durum, o.ilk, o.ilk.gonderim, true);
    function ac() {
      if (kapat) return;
      if (o.yoklama) {
        var URL = o.yoklama, dur = false, zam = null, ilk = true;
        var tur = function () {
          if (dur) return;
          fetch(URL, { cache: 'no-store', credentials: 'omit' }).then(function (r) {
            if (!r.ok) throw new Error('durum ' + r.status);
            var d = Date.parse(r.headers.get('Date') || '');
            return r.json().then(function (j) { return [j, d]; });
          }).then(function (x) {
            var simdi = Date.now();
            durum.baglanti = true;
            saatFarki(durum, x[1], simdi);
            al(durum, x[0], simdi + durum.fark, ilk);               // ilk okuma gecikme örneği değil
            ilk = false;
          }).catch(function () { durum.baglanti = false; }).then(function () {
            if (!dur) zam = setTimeout(tur, aralik(durum, Date.now()));
          });
        };
        tur();
        kapat = function () { dur = true; if (zam) clearTimeout(zam); durum.baglanti = false; };
      } else if (o.sse) {
        var es = new EventSource(o.sse);
        es.onopen = function () { durum.baglanti = true; };
        es.onerror = function () { durum.baglanti = false; };
        es.onmessage = function (e) { try { isle(JSON.parse(e.data)); } catch (_) { durum.red++; } };
        es.addEventListener('son', function (e) { try { al(durum, JSON.parse(e.data), Date.now(), true); } catch (_) { durum.red++; } });
        kapat = function () { es.close(); durum.baglanti = false; };
      } else if (o.supabase && o.supabase.istemci) {
        var sb = o.supabase.istemci, kanal = sb.channel('robot-canli')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'robot_canli_nabiz', filter: 'anahtar=eq.recla' },
            function (p) { if (p && p.new) isle(p.new.nabiz); })
          .subscribe(function (s) { durum.baglanti = s === 'SUBSCRIBED'; });
        sb.from('robot_canli_nabiz').select('nabiz').eq('anahtar', 'recla').maybeSingle().then(function (r) {
          if (r && r.data && r.data.nabiz) al(durum, r.data.nabiz, Date.now(), true);   // ilk okuma: gecikme örneği değil
        });
        kapat = function () { sb.removeChannel(kanal); durum.baglanti = false; };
      }
    }
    function gorunurluk() { if (document.hidden && !o.hepAcik) { if (kapat) { kapat(); kapat = null; } } else ac(); }
    // hepAcik YALNIZ yerel ölçüm sayfası içindir (gizli önizleme panosunda document.hidden true); yayın sayfası kullanmaz.
    document.addEventListener('visibilitychange', gorunurluk);
    gorunurluk();
    var zaman = setInterval(function () {
      var d = o.dilAl ? o.dilAl() : dil;                        // sayfanın dil düğmesi değişirse bir sonraki çizimde
      bas(o.kok, gorunum(durum, Date.now(), d), d);
    }, 250);
    return { durum: durum, dur: function () { clearInterval(zaman); if (kapat) kapat(); } };
  }

  var Canli = { ROL_AD: ROL_AD, ROL_YOL: ROL_YOL, saat: saat, kapi: kapi, yeni: yeni, al: al, gorunum: gorunum, bagla: bagla, saatFarki: saatFarki, aralik: aralik, bas: bas,
    DURUM_METIN: DURUM_METIN, KOSAN_SN: KOSAN_SN, DURGUN_SN: DURGUN_SN, TANIM: TANIM, gunEtiketi: gunEtiketi, isoTR: isoTR,
    TUR: TUR, BUGUN: BUGUN, GIZLI: GIZLI };
  if (typeof module !== 'undefined' && module.exports) module.exports = Canli;
  else kok.ReclaCanli = Canli;
})(typeof window !== 'undefined' ? window : globalThis);
