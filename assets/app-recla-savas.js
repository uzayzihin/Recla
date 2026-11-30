(function () {
  'use strict';
  /* Savaş Odası: maketteki kutular gerçek orkestra_durum.anlik verisiyle. Ölçülmeyen her alan "Henüz Ölçülmedi" ve nedenini yazar. */
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
  function h(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var OLCM = '<span class="olculmedi">Henüz Ölçülmedi</span>';
  var OLC = OLCM + ' <span class="maske">████</span>';
  function olc(n) { return OLC + (n ? '<span class="neden-sade">Neden: ' + h(n) + '</span>' : ''); }
  function olcGelir(n) { return OLCM + (n ? '<span class="neden-sade">Neden: ' + h(n) + '</span>' : ''); }
  function tarih(t) { var x = Date.parse(t || ''); if (!x) return ''; var d = new Date(x); return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function gun(t) { var x = Date.parse(t || ''); return x ? new Date(x).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : ''; }
  function para(v) { return Number(v).toLocaleString('tr-TR') + ' $'; }
  function sayiTR(v) { return Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1 }); }
  function yas(sn) { sn = Math.max(0, Math.round(sn)); return sn < 3600 ? Math.floor(sn / 60) + ' dk' : sn < 172800 ? Math.floor(sn / 3600) + ' sa ' + Math.floor(sn % 3600 / 60) + ' dk' : Math.floor(sn / 86400) + ' gün'; }
  var BAYAT_MS = 6 * 3600 * 1000;
  function bayat(z) { var t = Date.parse(z || ''); return !t || Date.now() - t > BAYAT_MS; }

  var S = { D: null, api: null, sekme: 'web', tel: 'yusuf', onay: {}, onaySec: 0, cizildi: false };
  function A() { return (S.D && S.D.anlik) || {}; }
  function V() { var v = A().savas; return v && typeof v === 'object' ? v : null; }
  function VY() { var v = V(); return !v ? 'Mac ajanı bu ölçümü henüz göndermiyor' : v.neden || null; }
  function alan(ad) { var v = V(); return v && v[ad] && typeof v[ad] === 'object' ? v[ad] : null; }

  var DURUM = {
    hazir: { ad: 'Hazır Bekliyor', c: 'd-hazir', w: 'c-hazir' }, dinliyor: { ad: 'Dinliyor', c: 'd-dinliyor', w: 'c-dinliyor' },
    dusunuyor: { ad: 'Düşünüyor', c: 'd-dusunuyor', w: 'c-dusunuyor' }, calisiyor: { ad: 'Çalışıyor', c: 'd-calisiyor', w: 'c-calisiyor' },
    bekliyor: { ad: 'SENİ BEKLİYOR', c: 'd-bekliyor', w: 'c-bekliyor' }, durdu: { ad: 'Durduruldu', c: 'd-durdu', w: 'c-durdu' }
  };
  var DURUM_ANLAM = {
    hazir: 'turu bitti, senden bir şey beklemiyor', dinliyor: 'yeni ileti geldi, okunuyor', dusunuyor: 'model yanıt üretiyor',
    calisiyor: 'bir araç koşuyor (komut, dosya, tarayıcı)', bekliyor: 'turu bitti ve senin kararını bekliyor', durdu: 'DURDUR listesinde'
  };
  function rozet(d) { var x = DURUM[d] || DURUM.hazir; return '<span class="durum ' + x.c + '"><span class="n"></span>' + x.ad + '</span>'; }

  var KANIT = {
    hud: { k: 'AI Automation', a: 'The goal of the HUD is to inform me, the user of whatever is going on.', t: 'Ekranın işi, olan biteni sana kayıt okutmadan söylemek.' },
    durumlar: { k: 'AI Automation', a: 'you know whether it is listening, thinking, working, waiting for you, or stopped', t: 'Her birim 6 durumdan birini gösterir: Hazır Bekliyor · Dinliyor · Düşünüyor · Çalışıyor · SENİ BEKLİYOR · Durduruldu.' },
    durdur: { k: 'AI Automation', a: 'So here on the top, I have a stop button. Anytime I click for three seconds and everything stops.', t: 'DURDUR 3 saniye basılı tutulunca çalışır; yanlışlıkla dokunuş durdurmaz.' },
    kaydedici: { k: 'AI Automation', a: 'THE FLIGHT RECORDER Every decision, written down', t: 'Reddedilen deneme dahil her adım yazılır, silinmez.' },
    tek: { k: 'AI Automation', a: "SINGLE USE approving uses it up - it can't be replayed", t: 'Onay bir kez çalışır, yeniden oynatılamaz.' },
    gurultu: { k: 'Strategic Marketing', a: '4 clicks is not enough to be a signal. It is just noise at this point.', t: 'Az sayıda tıklama işaret değil, gürültüdür; 50–100 görüntüleme birikmeden çalışan sayfa bozulmaz.' },
    arama: { k: 'AI Automation', a: "If Al answers your audience's question and your site is not cited, you lose high-intent visibility.", t: 'Yapay zekâ cevap verip seni anmıyorsa, en sıcak aramayı kaybediyorsun.' }
  };

  /* ---------- üst şerit ---------- */
  var MOTORLAR = ['ChatGPT', 'Gemini', 'Perplexity', 'Google', 'Bing', 'Claude'];
  function kisaNeden(n) { if (!n) return 'ölçüm yok'; n = String(n); if (/anahtar/i.test(n)) return 'ölçüm anahtarı yok'; if (/SerpAPI|DataForSEO/.test(n)) return 'ölçüm aracı yok'; if (/sıra alanı yok/.test(n)) return 'sıra bu kaynakta yok'; if (/kısmi ölçüm/.test(n)) return 'kısmi ölçüm, kota hatası'; return n.replace(/^ölçüm dosyası yok; /, ''); }
  function aramaCiz() {
    var a = A().arama, m = a && Array.isArray(a.motorlar) ? a.motorlar : null;
    if (!m || !m.length) { $('#motorlar').innerHTML = olc(a && a.neden || VY()); $('#taraNot').textContent = ''; return; }
    $('#motorlar').innerHTML = MOTORLAR.map(function (ad) {
      var x = m.filter(function (y) { return y && y.ad === ad; })[0] || { neden: 'bu motor bu ölçümde yok' };
      var z = x.zaman ? 'ölçüm ' + gun(x.zaman) : '';
      var d = x.anildi === true ? '<span class="sonuc-ok">anılıyor</span>' + (x.sira ? ' · ' + h(x.sira) + '. sıra' : '') : x.anildi === false ? '<span class="sonuc-red">anılmıyor</span>' : OLC + '<br><small class="kilit">Neden: ' + h(kisaNeden(x.neden)) + '</small>';
      return '<div class="motor"><span class="d">' + ad + '</span><span style="text-align:right">' + d + (z && x.anildi != null ? '<br><small class="kilit">' + h(z) + '</small>' : '') + '</span></div>';
    }).join('');
    $('#taraNot').innerHTML = 'Yoklama Mac\'te 30 dakikada bir kendiliğinden koşar · ekrana aktarım ' + h(tarih(a.zaman)) + (bayat(a.zaman) ? ' <span class="eski">· ölçüm eski</span>' : '');
  }
  var HEDEF = 90000, ESIK = [{ gun: 30, yazi: 'ilk doğrulanmış nakit' }, { gun: 90, alt: 15000, ust: 24000, yazi: '15.000–24.000 $/ay · 5–8 üye iş ortağı' }, { gun: 180, alt: 90000, yazi: '90.000 $/ay · 30 üye iş ortağı' }];
  function moneyCiz() {
    var a = A().money_in, t = a && typeof a.toplam_usd === 'number' ? a.toplam_usd : null, e = ESIK[1];
    $('#mDeger').innerHTML = t == null ? OLCM : h(para(t));
    $('#mBar').classList.toggle('bos', t == null);
    $('#mDolu').style.width = t == null ? '0' : Math.min(100, t / HEDEF * 100).toFixed(1) + '%';
    $('#mEsik').innerHTML = '<span class="esik-aralik" style="left:' + (e.alt / HEDEF * 100).toFixed(1) + '%;width:' + ((e.ust - e.alt) / HEDEF * 100).toFixed(1) + '%" aria-hidden="true"></span><span class="esik" style="left:' + (e.alt / HEDEF * 100).toFixed(1) + '%" aria-hidden="true"></span><span class="esik" style="left:' + (e.ust / HEDEF * 100).toFixed(1) + '%" aria-hidden="true"></span>';
    $('#mEsikYazi').innerHTML = '<div class="esikler">' + ESIK.map(function (x) { return '<span><b>Gün ' + x.gun + '</b> · ' + x.yazi + '</span>'; }).join('') + '</div>';
    $('#mAlt1').innerHTML = t == null ? 'Neden: ' + h(String((a && a.neden) || VY() || 'tahsilat kaydı bu ekrana bağlı değil').replace(/0101 ödeme şeması/, 'ödeme kayıt tablosu')) : 'ölçüm ' + h(tarih(a.zaman));
    $('#mAlt2').innerHTML = t == null ? '' : 'Kalan ' + h(para(Math.max(0, HEDEF - t)));
  }
  var KIRACI_AD = { 'k0-recla': 'Recla', 'k1-cryptohighway': 'CryptoHighway', 'k2-uzayzihin': '@uzayzihin', 'k3-pcs-yazilim': 'PCS Yazılım', 'm1-supervise': 'Supervise', 'm2-timeturk': 'Timeturk', 'm3-bekirzade': 'Bekirzade', 'm4-elif-yatirim': 'Elif Yatırım' };
  var ASAMA_AD = { trafik: 'Trafik', aday_yakalama: 'Aday Yakalama', aday_yonetimi: 'Aday Yönetimi', satis: 'Satış', deneyim: 'Deneyim', operasyon: 'Operasyon', zeka_sayilar: 'Zekâ/Sayılar' };
  function rontgen() { var r = V() && V().rontgen; return Array.isArray(r) ? r.filter(function (k) { return k && typeof k === 'object'; }) : null; }
  function rontgenSatir(k) {
    var ol = (k.asamalar || []).filter(function (a) { return a && typeof a.puan === 'number'; });
    return ol.length ? ol.length + '/7 ölçüldü · ' + ol.map(function (a) { return (ASAMA_AD[a.asama] || 'aşama') + ' ' + sayiTR(a.puan); }).join(' · ') + ' · ötekiler Henüz Ölçülmedi ████' : 'Henüz Ölçülmedi ████ · 7 aşamanın hiçbiri ölçülmedi';
  }
  function darbogazCiz() {
    var a = A().darbogaz, l = rontgen();
    $('#spotNe').innerHTML = a && a.ne ? h(a.ne) : OLCM;
    $('#spotNeden').innerHTML = a && a.ne ? h(a.neden || '') : 'Neden: ' + h((a && a.neden) || VY() || 'tek darboğaz yalnız 7 aşamanın hepsi ölçülünce seçilir');
    $('#koruma').textContent = 'Gürültü koruması: ziyaret Henüz Ölçülmedi (ziyaret sayacı bu ekrana bağlı değil) · 50–100 ziyaret birikmeden sayfanın metni ve düzeni değiştirilmez';
    if (!l) { $('#rontgen').innerHTML = '<div class="rontgen"><div class="et">7 aşamalı röntgen · gerçek ölçüm</div>' + olc(VY() || 'röntgen ölçümü yok') + '</div>'; return; }
    var d = l.filter(function (k) { return k.donem; })[0];
    $('#rontgen').innerHTML = '<div class="rontgen"><div class="et">7 aşamalı röntgen · gerçek ölçüm' + (d ? ' · ' + h(gun(d.donem)) : '') + '</div><ul>' +
      l.map(function (k) { return '<li><span>' + h(KIRACI_AD[k.kiraci] || 'Kayıtlı iş') + '</span><span>' + h(rontgenSatir(k)) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="kilit">Tek darboğaz yalnız 7 aşamanın hepsi ölçülünce seçilir.</div></div>';
  }
  var ABONELIK = [
    { ad: 'Claude', paket: '10x', ucret: '200 $/ay' }, { ad: 'Antigravity', paket: '20x', ucret: '200 $/ay', neden: 'Antigravity kullanımını bu bilgisayardan okuyan bir yol yok' },
    { ad: 'Higgsfield', paket: 'Ultimate · 9.000 kredi', ucret: '375 $/ay' }, { ad: 'Grok', paket: '4x · 2 hesap', ucret: null, ucretNeden: 'fiyat listede yazmıyor', neden: 'Grok hesaplarının kullanımını okuyan bir yol yok' },
    { ad: 'Claude API kredisi', paket: 'PCS YAZILIM organizasyonu', ucret: '200 $/ay kredi', neden: 'API kredisinin kalanını bu ekrana okuyan bir yol yok; kullanılmayan kredi 20 Ara\'da yanar' },
    { ad: 'Google AI Ultra kredisi', paket: 'Recla Kredi · proje recla-kredi', ucret: '100 $/ay kredi (bu ay ₺4.983,71 yüklü)', neden: 'kredi kalanını bu ekrana okuyan bir yol yok' },
    { ad: 'Gemini Tier 1', paket: 'Recla Olcum · Search ve Maps grounding', ucret: 'ayda 5.000 + 5.000 istek ücretsiz', neden: 'grounding sayacını bu ekrana okuyan bir yol yok' }
  ];
  function kullanim(o) {
    if (typeof o.hafta === 'number') { var f = typeof o.fable === 'number' ? o.fable : null, en = Math.max(o.hafta, f || 0); return { y: en, yuzde: true, t: 'bu hafta %' + o.hafta + (f != null ? ' · Fable (en güçlü model) %' + f : '') }; }
    if (typeof o.kalan === 'number' && typeof o.toplam === 'number' && o.toplam > 0) { var y = Math.round((o.toplam - o.kalan) / o.toplam * 1000) / 10; return { y: y, t: 'kalan ' + sayiTR(o.kalan) + ' / ' + sayiTR(o.toplam) + ' kredi · %' + sayiTR(y) + ' harcandı' }; }
    return null;
  }
  function nabizCiz() {
    var a = A().abonelik, k = a && Array.isArray(a.kalemler) ? a.kalemler : [];
    $('#nabiz').innerHTML = ABONELIK.map(function (s) {
      var o = k.filter(function (x) { return x && x.ad === s.ad; })[0], u = o && kullanim(o), z = o && (o.zaman || a.zaman), b = u && bayat(z), y = u ? u.y : null;
      var sn = y == null ? 'bos' : b ? 'bayat' : y >= 100 ? 'kirmizi' : y >= 75 ? 'sari' : '';
      var ek = '';
      if (u && !b && u.yuzde) { var kal = 85 - y; ek = ' · ' + (kal > 0 ? 'devir eşiğine (%85) ' + kal + ' puan' : 'devir eşiği (%85): yeni iş yok, devir'); }
      if (u && !b) ek += y >= 100 ? ' · sert durdurma' : y >= 75 ? ' · sarı uyarı' : '';
      return '<div class="hesap"><div class="ad">' + h(s.ad) + (u ? ' <span class="olcum-yasi">' + (b ? 'ölçüm eski · ' : 'ölçüm ') + h(tarih(z)) + '</span>' : '') + '</div><div class="rol">' + h(s.paket) + '</div>' +
        '<div class="kota ' + sn + '"><i style="width:' + Math.min(y || 0, 100) + '%"></i></div>' +
        '<dl><dt>Ücret</dt><dd>' + (s.ucret ? h(s.ucret) : olc(s.ucretNeden)) + '</dd><dt>Kullanım</dt><dd>' +
        (u ? h(u.t) + h(ek) + (b ? '<br><small class="kilit">ölçüm eski ya da saatsiz olduğu için uyarı hesaplanmadı</small>' : '') + (o.yenilenme ? '<br><small class="kilit">haftalık sınır ' + h(tarih(o.yenilenme)) + ' yenilenir</small>' : '')
          : olc((o && o.neden) || s.neden || (a && a.neden) || 'Mac ajanı bu ölçümü henüz göndermiyor')) + '</dd></dl></div>';
    }).join('');
    var mo = alan('karar') && alan('karar').deger && alan('karar').deger.money_out;
    $('#roller').innerHTML = '<div class="kilit" style="margin-top:6px">İş rolleri (abonelik değil): Alfa · planlayan ve denetleyen (Antigravity) · Core · omurgayı kuran (Claude) · Recla · yüzeyleri kuran (Claude) · Reader · makineleri kuran (Claude)</div>' +
      '<div class="kilit">Yeni ücretli harcama (ödenmiş abonelikler dışında): ' + (mo && mo.kayit ? h(para(mo.toplam_usd || 0) + ' · ' + mo.kayit + ' karar kaydında ölçüldü' + (mo.son_zaman ? ' (son kayıt ' + gun(mo.son_zaman) + ')' : '') + '; bugünkü genel harcamayı kanıtlamaz') + (mo.alansiz ? ' · ' + h(mo.alansiz) + ' kayıtta harcama alanı yok' : '') : olc(VY() || 'harcama kaydı yok')) + '</div>';
    $('#kotaKural').innerHTML = '<div class="motor" style="margin-top:8px"><span class="d">Kabul oranı · denetimden geçen işçi işi payı</span><span style="text-align:right">' + olc('işçi işlerinin denetim sonucu bu ekrana bağlı değil') + '</span></div>' +
      '<div class="bilgi-not">Paralel işçiler kotayı baştan ayırır: %75 sarı uyarı · %85\'te yeni iş açılmaz, devir yazılır · %100 sert durdurma · kabul oranı %50 altına inerse budama uyarısı. Bayat ölçümde çubuk taralı çizilir, uyarı hesaplanmaz.</div>';
  }

  /* ---------- 6 durum ve iş kartları ---------- */
  function oturumlar() { var o = A().oturumlar; return o && Array.isArray(o.oturumlar) ? o.oturumlar.filter(function (x) { return x && typeof x.id === 'string' && DURUM[x.durum]; }) : []; }
  function onayHedef(x) {
    var o = orkestraBul(x.id); if (o) return { kart: o.id, yazi: (o.gorev_kaydi ? 'iş kaydı #' + o.gorev_kaydi : o.ad) };
    var k = kisaKimlik(x.id); return x.kayit && k ? { kart: 'kayit:' + x.kayit + ':' + k, yazi: 'oturumun kendi iş kaydı #' + x.kayit } : null;
  }
  function duzMetin(t) { return String(t || '').replace(/\s*⏎\s*/g, ' ').replace(/\[([^\]]{1,200})\]\([^)]{0,300}\)/g, '$1').replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim(); }
  function orkestraBul(sid) { var a = A().orkestralar, l = (a && a.orkestralar) || []; return l.filter(function (o) { return o && (o.oturum_tam === sid || o.oturum === sid) && !o.kapali; })[0] || null; }
  function durumCiz() {
    var l = oturumlar(), say = {};
    l.forEach(function (x) { say[x.durum] = (say[x.durum] || 0) + 1; });
    $('#durumAciklama').innerHTML = Object.keys(DURUM).map(function (d) { return '<span title="' + h(DURUM_ANLAM[d]) + '">' + rozet(d) + ' <span class="kilit" style="margin:0">' + (say[d] || 0) + '</span></span>'; }).join(' ');
    var bek = l.filter(function (x) { return x.durum === 'bekliyor'; });
    $('#genelDurum').innerHTML = '<span class="durum ' + (bek.length ? 'd-bekliyor' : 'd-calisiyor') + '"><span class="n"></span>' + (bek.length ? bek.length + ' iş SENİ BEKLİYOR' : 'Seni bekleyen iş yok') + '</span>';
    var o = A().oturumlar;
    var en = bek.reduce(function (m, x) { return Math.max(m, Date.now() / 1000 - x.son); }, 0);
    $('#durtme').innerHTML = '<div class="kilit" style="margin:-4px 0 8px">Hedef: iç teknik soru sana düşmez, seni dürten bekleme 0. Ölçüm: ' + (o && !o.neden ? (bek.length ? '<b>' + bek.length + ' oturum seni bekliyor</b>, en eskisi ' + h(yas(en)) + ' önce' : 'seni bekleyen oturum yok') + ' · ' + h(o.kapsam || '') + ' · okuma ' + h(tarih(o.zaman)) : olc((o && o.neden) || 'Mac ajanı oturum durumlarını henüz göndermiyor')) + '</div>';
    if (!l.length) { $('#kartlar').innerHTML = '<div class="kutu">' + olc((o && o.neden) || 'Mac ajanı oturum durumlarını henüz göndermiyor') + '</div>'; return; }
    var SIRA = { bekliyor: 0, calisiyor: 1, dusunuyor: 1, dinliyor: 1, durdu: 2, hazir: 3 }, simdi = Date.now() / 1000;
    l = l.slice().sort(function (a, b) { return SIRA[a.durum] - SIRA[b.durum] || b.son - a.son; });
    var on = l.filter(function (x) { return x.durum !== 'hazir' || simdi - x.son < 6 * 3600; }), arka = l.filter(function (x) { return on.indexOf(x) < 0; });
    $('#kartlar').innerHTML = on.map(kartHTML).join('') + (arka.length ? '<details class="kutu" style="grid-column:1/-1"><summary><b>6 saatten uzun süredir Hazır Bekliyor · ' + arka.length + ' oturum</b></summary><div class="kartlar" style="margin-top:10px">' + arka.map(kartHTML).join('') + '</div></details>' : '');
  }
  function kartHTML(x) {
    var canli = x.durum === 'calisiyor' || x.durum === 'dusunuyor' || x.durum === 'dinliyor', ork = orkestraBul(x.id);
    return '<button type="button" class="kart ' + (x.durum === 'bekliyor' ? 'bekliyor' : '') + '" data-oturum="' + h(x.id) + '">' +
      '<div class="kart-bas"><div><div class="ad">' + h(x.ad || 'Adsız oturum') + '</div><div class="rol">' + h([x.model, x.efor].filter(Boolean).join(' · ') || 'model kayıtsız') + ' · son hareket ' + h(yas(Date.now() / 1000 - x.son)) + ' önce' + (x.kayit ? ' · iş kaydı #' + h(x.kayit) : ork && ork.gorev_kaydi ? ' · iş kaydı #' + h(ork.gorev_kaydi) : '') + '</div></div>' + rozet(x.durum) + '</div>' +
      '<div class="akis">' +
        '<div class="adim"><div class="no">1 · Ne istendi</div><div class="m">' + h(x.ad || '—') + '</div></div><div class="ok ' + (canli ? 'canli' : '') + '"></div>' +
        '<div class="adim"><div class="no">2 · Şu an</div><div class="m">' + h(DURUM_ANLAM[x.durum]) + (x.neden ? ' · ' + h(x.neden) : '') + '</div></div><div class="ok ' + (canli ? 'canli' : '') + '"></div>' +
        '<div class="adim"><div class="no">3 · Senden beklenen</div><div class="m">' + (x.bekleyen ? h(x.bekleyen) : 'yok') + '</div></div>' +
      '</div>' +
      '<div class="serit"><div><b>Ne yaptık · son tur raporu</b>' + (x.rapor ? '<span class="kirp">' + h(duzMetin(x.rapor)) + '</span>' : (x.ozet ? h(x.ozet) : olc('bu oturum son tur raporu yazmadı'))) + '</div>' +
      '<div><b>Ne öğrendik → hafızaya</b>' + olc('oturum kaydı öğrenmeyi ayrı alanda tutmuyor') + '</div>' +
      '<div class="hamle"><b>Sıradaki hamle</b>' + (x.bekleyen ? h(x.bekleyen) + ' · <b class="engel">Engel:</b> senin kararın' : x.ozet ? h(x.ozet) : olc('oturum sıradaki adımı ayrı alanda yazmıyor')) + '</div></div>' +
      '</button>';
  }
  function oturumAc(sid) {
    var x = oturumlar().filter(function (y) { return y.id === sid; })[0]; if (!x) return;
    var ork = orkestraBul(sid);
    ac('<div style="margin-bottom:6px">' + rozet(x.durum) + '</div><h3>' + h(x.ad || 'Adsız oturum') + '</h3><div class="kilit">' + h(x.id) + ' · ' + h([x.model, x.efor].filter(Boolean).join(' · ')) + '</div>' +
      '<h4>Durum</h4><div>' + h(DURUM[x.durum].ad + ': ' + DURUM_ANLAM[x.durum]) + (x.neden ? ' · ' + h(x.neden) : '') + '</div>' +
      '<h4>Son tur raporu</h4><div class="kanit">' + (x.rapor ? h(duzMetin(x.rapor)) : olc('bu oturum son tur raporu yazmadı')) + '</div>' +
      '<h4>Senden beklenen</h4><div>' + (x.bekleyen ? h(x.bekleyen) : 'yok') + '</div>' +
      '<h4>İş kaydı</h4><div>' + (x.kayit ? '#' + h(x.kayit) + ' · oturumun dökümünde en son yorum yazdığı kayıt' : ork && ork.gorev_kaydi ? '#' + h(ork.gorev_kaydi) + ' · ' + h(ork.ad) : olc('oturumun yazdığı iş kaydı dökümünde bulunamadı')) + '</div>' +
      '<h4>Durdur</h4><div class="kilit">Bu oturumu durdurmak için DURDUR kutusunda "Tek işçi" hedefini seç ve 3 saniye basılı tut.</div>' + kanitHTML('durumlar'));
  }

  /* ---------- DURDUR ---------- */
  function durdurmalar() { var d = A().durdur; return (d && Array.isArray(d.aktif)) ? d.aktif : []; }
  function kisaKimlik(id) { var m = /^local_([0-9a-f]{8})/.exec(id || ''); return m ? 'local_' + m[1] : ''; }
  function hatlar() {
    var g = {};
    oturumlar().forEach(function (x) { var p = String(x.ad || '').split(/[:·(]/)[0].trim(); if (p.length >= 3 && p.length <= 60 && /^[\w .\-çğıöşüÇĞİÖŞÜ]+$/.test(p)) g[p] = (g[p] || 0) + 1; });
    return Object.keys(g).sort(function (a, b) { return g[b] - g[a] || a.localeCompare(b, 'tr'); });
  }
  function secimKoru(sel, secenekler) {
    var once = sel.value, ic = secenekler.map(function (o) { return '<option value="' + h(o[0]) + '">' + h(o[1]) + '</option>'; }).join('');
    if (sel.getAttribute('data-ic') !== ic) { sel.innerHTML = ic; sel.setAttribute('data-ic', ic); if (once) sel.value = once; }
  }
  function durdurCiz() {
    var l = oturumlar().filter(function (x) { return x.durum !== 'durdu'; });
    secimKoru($('#hedefIsci'), [['', 'İşçi seç (' + l.length + ' oturum)']].concat(l.map(function (x) { return [kisaKimlik(x.id), (x.ad || 'Adsız').slice(0, 70) + ' · ' + DURUM[x.durum].ad]; })));
    secimKoru($('#hedefDal'), [['', 'İş kolu seç']].concat(hatlar().map(function (x) { return [x, x]; })));
    $('#hedefIsciYazi').textContent = $('#hedefIsci').value ? 'hedef: ' + ($('#hedefIsci').selectedOptions[0] || {}).textContent : 'önce aşağıdan hedef seç';
    $('#hedefDalYazi').textContent = $('#hedefDal').value ? 'hedef: başlığı "' + $('#hedefDal').value + '" içeren işler' : 'önce aşağıdan hedef seç';
    var d = durdurmalar(), KAD = { isci: 'Tek işçi', dal: 'İş kolu', hepsi: 'HEPSİ' };
    $('#durdurulanlar').innerHTML = d.length ? '<div class="kilit" style="font-weight:650">Durdurulanlar · ' + d.length + '</div><ul class="temiz">' + d.map(function (x) {
      return '<li>' + h(KAD[x.kademe] || x.kademe) + (x.kademe !== 'hepsi' ? ' · ' + h(x.hedef) : '') + ' · ' + h(tarih(x.saat)) + (x.gecerli === false ? ' <span class="sonuc-red">imza tutmuyor</span>' : '') + '</li>';
    }).join('') + '</ul><button class="devam" type="button" id="devamBtn" style="width:100%;margin-top:6px">Durdurulanları yeniden başlat</button>' : '<div class="kilit">Durdurulmuş iş yok.</div>';
  }
  function durdurBas(b) {
    var k = b.getAttribute('data-kademe'), hedef = k === 'isci' ? $('#hedefIsci').value : k === 'dal' ? $('#hedefDal').value : '';
    if (k !== 'hepsi' && !hedef) { S.api.bildir('Önce hedef seç.', true); return; }
    b.disabled = true;
    S.api.komut('durdur', { kademe: k, hedef: hedef }).then(function (r) {
      S.api.bildir(r && r.kod === 200 ? 'Durduruldu.' : ((r && r.yanit && r.yanit.hata) || 'Durdurulamadı.'), !(r && r.kod === 200));
    }, function (e) { S.api.bildir(e.message, true); }).then(function () { b.disabled = false; S.api.yukle().catch(function () {}); });
  }
  function basiliTut(b) {
    var zam = null;
    function bas(e) { if (zam || b.disabled) return; if (e.type === 'pointerdown' && e.button > 0) return; if (e.preventDefault) e.preventDefault(); b.classList.add('basili'); zam = setTimeout(function () { zam = null; b.classList.remove('basili'); durdurBas(b); }, 3000); }
    function birak() { if (zam) { clearTimeout(zam); zam = null; b.classList.remove('basili'); S.api.bildir('3 saniyeden önce bırakıldı; durdurulmadı.'); } }
    b.addEventListener('pointerdown', bas);
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { b.addEventListener(t, birak); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); bas(e); } });
    b.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') birak(); });
  }

  /* ---------- onay kartı ---------- */
  var ONAY_MS = 5 * 60 * 1000;
  function onayAdaylari() { return oturumlar().filter(function (x) { return x.durum === 'bekliyor' && x.bekleyen; }); }
  function onayDurum(sid) { var o = S.onay[sid]; if (!o) { o = S.onay[sid] = { acildi: Date.now(), durum: 'acik', yorum: null, taslak: '' }; } if (o.durum === 'acik' && Date.now() - o.acildi > ONAY_MS) o.durum = 'dustu'; return o; }
  function sureYaz(o) { if (o.durum !== 'acik') return 'kart kapandı'; var s = Math.ceil(Math.max(0, ONAY_MS - (Date.now() - o.acildi)) / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function onayCiz() {
    var l = onayAdaylari(), kutu = $('#onayKutu');
    if (!l.length) { kutu.innerHTML = '<h2>Onay kartı · tek kullanımlık <button class="ki" data-kanit="tek" type="button">Kaynak İzi</button></h2><div class="bilgi">Şu an onayını bekleyen kart yok.</div><div class="kilit">Bir oturum senin kararını beklediğinde kart burada dört alanla açılır; 5 dakika sonra düşer.</div>'; return; }
    if (S.onaySec >= l.length) S.onaySec = 0;
    var x = l[S.onaySec], o = onayDurum(x.id), hd = onayHedef(x), kapali = o.durum !== 'acik' || !hd;
    var s = '<h2>Onay kartı · tek kullanımlık <button class="ki" data-kanit="tek" type="button">Kaynak İzi</button></h2>' +
      (l.length > 1 ? '<div class="kilit" style="margin:-4px 0 6px">' + (S.onaySec + 1) + ' / ' + l.length + ' <button type="button" class="ki" data-onay-gez="-1">‹ önceki</button> <button type="button" class="ki" data-onay-gez="1">sonraki ›</button></div>' : '') +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>' + h((x.ad || '').slice(0, 60)) + ' · SENİ BEKLİYOR</b><span>Kalan süre <span class="sure" data-sure="' + h(x.id) + '">' + sureYaz(o) + '</span></span></div>' +
      '<dl><dt>Kart türü</dt><dd>Yetkili kapısı · oturum senin kararını bekliyor</dd>' +
      '<dt>Araç</dt><dd>' + h(x.ad || 'Adsız oturum') + (x.model ? ' · ' + h(x.model) : '') + '</dd>' +
      '<dt>Yapılacak eylem</dt><dd>' + h(x.bekleyen) + '</dd>' +
      '<dt>Kısa özet</dt><dd>' + (x.rapor ? h(duzMetin(x.rapor)) : x.ozet ? h(x.ozet) : olc('oturum son tur raporu yazmadı')) + '</dd>' +
      '<dt>Bağlantı</dt><dd>' + (hd ? h(hd.yazi) + ' · onay bu kayda oturuma seslenen imzalı yorum olarak yazılır; oturum kaydı okuyunca uygular' : olc('oturumun yazdığı iş kaydı dökümünde bulunamadı; onay iletilemez, oturuma uygulamadan yanıt ver')) + '</dd></dl>' +
      '<div class="tuslar"><button type="button" class="evet" data-onay="onayla" aria-disabled="' + kapali + '">Onayla<small>öneriye onay ver</small></button><button type="button" class="hayir" data-onay="reddet" aria-disabled="' + kapali + '">Reddet</button><button type="button" data-onay="yorum" aria-disabled="' + (kapali || !!o.yorum) + '">Yorum</button><button type="button" data-onay="bekle" aria-disabled="' + (o.durum !== 'acik' || !!o.bekle) + '">Bekle<small>şimdilik</small></button></div>' +
      '<div class="kilit">Onay sunucuda 5 dakikalık tek kullanımlık jetonla geçer; aynı jeton ikinci kez kullanılamaz. Basılmazsa 5 dakikada kart düşer; sessizlik onay sayılmaz.</div>';
    if (o.durum === 'yorum') s += '<div class="yorum-alan"><label for="onayYorum" class="kilit">Yorumun oturuma gider, kart açık kalır (en çok 110 harf)</label><textarea id="onayYorum" maxlength="110" data-taslak>' + h(o.taslak) + '</textarea><button type="button" class="devam" data-onay="yorum-gonder">Yorumu gönder</button></div>';
    if (o.durum === 'kullanildi') s += '<div class="bilgi">' + (o.sonuc === 'onayla' ? '✔ Onaylandı' : '✕ Reddedildi') + ' · kart kullanıldı, yeniden oynatılamaz</div>';
    if (o.durum === 'dustu') s += '<div class="bilgi">5 dakika doldu · kart düştü: sessizlik onay sayılmaz. Oturum hâlâ bekliyorsa sayfayı yenileyince yeni kart açılır.</div>';
    if (o.durum === 'gidiyor') s += '<div class="bilgi">Gönderiliyor…</div>';
    if (o.bekle && o.durum === 'acik') s += '<div class="bilgi">Bekletiliyor · 5 dakika dolunca kart düşer</div>';
    if (o.yorum) s += '<div class="kanit">Yorumun: ' + h(o.yorum) + '</div>';
    kutu.innerHTML = s;
  }
  function onayGonder(x, eylem, sonra) {
    var hd = onayHedef(x); if (!hd) return;
    var o = onayDurum(x.id), once = o.durum; o.durum = 'gidiyor'; onayCiz();
    S.api.cagir('/onay', { kart: hd.kart, eylem: eylem }).then(function (j) {
      return S.api.komut('onay', { kart: hd.kart, eylem: eylem, jeton: j.jeton });
    }).then(function (r) {
      var ok = r && r.kod === 200; S.api.bildir(ok ? 'Onay kartı iletildi.' : ((r && r.yanit && r.yanit.hata) || 'İletilemedi.'), !ok);
      sonra(ok);
    }, function (e) { o.durum = once; S.api.bildir((e && e.message) || (e && e.j && e.j.hata) || 'Onay gönderilemedi.', true); onayCiz(); })
      .then(function () { S.api.yukle().catch(function () {}); });
  }
  function onayTus(eylem) {
    var l = onayAdaylari(), x = l[S.onaySec]; if (!x) return;
    var o = onayDurum(x.id);
    if (o.durum !== 'acik' && !(o.durum === 'yorum' && eylem === 'yorum-gonder')) { onayCiz(); return; }
    if (eylem === 'bekle') { o.bekle = true; onayCiz(); return; }
    if (!onayHedef(x)) return;
    if (eylem === 'yorum') { if (!o.yorum) { o.durum = 'yorum'; onayCiz(); } return; }
    if (eylem === 'yorum-gonder') {
      var t = (o.taslak || '').trim(); if (!t) return;
      o.durum = 'acik';
      onayGonder(x, 'Yorum: ' + t.slice(0, 110), function (ok) { if (ok) { o.yorum = t; o.taslak = ''; } o.durum = 'acik'; onayCiz(); });
      return;
    }
    if (eylem === 'onayla' || eylem === 'reddet') {
      onayGonder(x, (eylem === 'onayla' ? 'Onaylandı: ' : 'Reddedildi: ') + String(x.bekleyen).slice(0, 100), function (ok) { o.durum = ok ? 'kullanildi' : 'acik'; o.sonuc = eylem; onayCiz(); });
    }
  }

  /* ---------- uçuş kaydedici ve köprü ---------- */
  var UC_AD = { durdur: 'DURDUR', devam: 'Yeniden başlat', onay: 'Onay kartı', yorum: 'İstem (orkestra)', ust: 'İstem (üst yönetici)', yeni: 'Yeni orkestra', igne: 'İğne', sohbet: 'Sohbet okuma', baglilar: 'Bağlılar okuma' };
  var DURUM_AD = { bekliyor: ['Mac ajanını bekliyor', 'sari'], alindi: ['Mac ajanı aldı', 'sari'], tamam: ['Tamam', 'ok'], hata: ['Hata', 'red'], reddedildi: ['Reddedildi', 'red'], suresi_gecti: ['Süresi geçti', 'red'] };
  function kayitHTML(sutun) {
    var k = (S.D && S.D.komutlar) || [];
    if (!k.length) return '<tr><td colspan="' + sutun + '" class="bos">Henüz komut yok. DURDUR, onay ya da istem verdiğinde adım burada saatiyle yazılır.</td></tr>';
    return k.map(function (x) {
      var d = DURUM_AD[x.durum] || [x.durum, 'sari'];
      var kesen = x.durum === 'reddedildi' ? 'Mac ajanı imza ya da şema denetimi' : x.durum === 'suresi_gecti' ? 'süre (120 sn)' : x.durum === 'hata' ? 'yerel panel' : '—';
      return '<tr><td class="s">' + h(tarih(x.olusturuldu)) + '</td><td>' + h(UC_AD[x.uc] || x.uc) + '</td><td>' + h((UC_AD[x.uc] || x.uc) + ' komutu') + '</td><td class="sonuc-' + d[1] + '">' + h(d[0]) + '</td>' +
        (sutun > 4 ? '<td>' + h(S.D.eposta || '—') + '</td><td>' + h(kesen) + '</td>' : '') + '</tr>';
    }).join('');
  }
  var OLAY_AD = { 'gozcu-kart-bas': 'İş kartı açıldı', 'sevk-paralel': 'İşçi paralel gönderildi', 'hesap-nabzi': 'Hesap nabzı ölçüldü', 'issue-kapanis': 'İş kaydı kapandı', 'issue-kapat': 'İş kaydı kapandı', 'otonom-devir-ac': 'Otomatik devir açıldı', 'otonom-devir-hazirlik': 'Otomatik devir hazırlandı', 'gozcu-kart': 'Gözcü kartı okundu', preflight: 'Ön-uçuş denetimi yapıldı', 'worktree-hazirla': 'Ayrı çalışma klasörü hazırlandı', 'gun0-rontgen-salt-okur': 'Gün 0 röntgeni okundu', 'kapi-sunum-dogrula': 'Onay kartı doğrulandı', 'prove-one-manual-run': 'Tek elle koşu kanıtlandı' };
  var MODEL_AD = { opus: 'Opus', sonnet: 'orta model', haiku: 'hızlı model', fable: 'Fable (en güçlü model)' };
  function sadeIslem(t) { var p = String(t || '').split(' · '); return OLAY_AD[p[0]] || 'Köprü adımı (adı henüz sade dile çevrilmedi)'; }
  function sadeArac(t) { if (!t) return null; t = String(t); var m = t.match(/^(\w+)\s+(opus|sonnet|haiku|fable)-[\d.]+/i); if (m && ['Alfa', 'Core', 'Recla', 'Reader'].indexOf(m[1]) >= 0) return m[1] + ' hesabı · ' + MODEL_AD[m[2].toLowerCase()]; if (/^gemini/i.test(t)) return 'Alfa hesabı'; return 'Kayıtlı araç'; }
  function sadeSonuc(t) { if (!t) return null; t = String(t); if (/^kod=0$/.test(t)) return 'başarılı'; if (/^kod=/.test(t)) return 'hata'; if (/dogrulandi=True/i.test(t)) return 'doğrulandı'; if (/dogrulandi=False/i.test(t)) return 'doğrulanmadı'; var m = t.match(/^durum=([A-Za-zÇĞİÖŞÜçğıöşü ]+)$/); return m ? m[1].toLocaleLowerCase('tr') : 'sonuç sade dile çevrilmedi'; }
  function gercekKayitCiz() {
    var u = V() && V().ucus_son;
    $('#gercekKayit').innerHTML = Array.isArray(u) && u.length ? u.slice().reverse().map(function (r) {
      return '<tr><td class="s">' + h(tarih(r.saat)) + '</td><td>' + (sadeArac(r.arac) ? h(sadeArac(r.arac)) : '<span class="olculmedi">kayıtta yok</span>') + '</td><td>' + h(sadeIslem(r.islem)) + '</td><td>' + (sadeSonuc(r.sonuc) ? h(sadeSonuc(r.sonuc)) : '<span class="olculmedi">kayıtta yok</span>') + '</td></tr>';
    }).join('') : '<tr><td colspan="4" class="bos">' + h(VY() || 'Köprüde kayıt yok.') + '</td></tr>';
  }
  var EFOR_AD = { low: 'düşük', medium: 'orta', high: 'yüksek', max: 'en yüksek' };
  function sevkCiz() {
    var k = alan('sevk');
    if (!k || !k.deger) { $('#sevkKutu').innerHTML = olc((k && k.neden) || VY() || 'sevk kaydı yok'); return; }
    var d = k.deger;
    var sat = (d.son || []).map(function (x) { return h(tarih(x.zaman)) + ' · ' + h((x.hesap || 'kayıtsız') + ' hesabı · ' + (MODEL_AD[x.model] || 'model kayıtsız') + ' · ') + (x.efor === 'low' ? '<span class="sonuc-red">düşük efor (kural dışı)</span>' : h((EFOR_AD[x.efor] || 'kayıtsız') + ' efor')) + h(' · ' + (x.ayri_klasor ? 'ayrı klasör' : 'ortak klasör') + ' · ' + (x.sonuc_kodu === 0 ? 'başarılı' : x.sonuc_kodu == null ? 'sonuç kayıtsız' : 'hata')); });
    var dk = d.devre_kesici || {};
    $('#sevkKutu').innerHTML = '<div class="kilit" style="margin:0 0 4px">' + h(d.toplam + ' sevk · ' + d.ayri_klasorde + ' ayrı çalışma klasöründe · ' + (d.hatali ? d.hatali + ' hatalı' : 'hatasız') + ' · ') + (d.dusuk_efor ? '<span class="sonuc-red">' + h(d.dusuk_efor) + ' kural dışı düşük efor</span>' : 'düşük efor yok') + '</div>' +
      '<ul class="temiz">' + sat.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<div class="kilit">yetki sınırı ' + olc(d.yetki_siniri_neden || 'yetki sınırı kayıtta yok') + '</div>' +
      '<div class="kilit">devre kesici' + (dk.kural ? ' (en çok ' + h(dk.kural) + ' deneme)' : '') + ' ' + (dk.deneme != null ? h(dk.deneme) + ' deneme' : olc(dk.neden || 'deneme sayısı kayıtta yok')) + '</div>';
  }
  var DEPO_AD = { 'recla-bilinc': 'Bilinç kayıtları', 'recla-hq': 'Merkez kayıtları' };
  function kopruCiz() {
    var k = alan('kopru');
    if (!k) { $('#kopruKutu').innerHTML = olc(VY() || 'köprü ölçümü yok'); return; }
    var g = k.gozcu && k.gozcu.deger, a = k.acik_is_kaydi || {};
    var gz = g ? (g.calisiyor ? '<span class="sonuc-ok">çalışıyor</span>' : '<span class="sonuc-red">durmuş</span> · son yoklama ' + h(tarih(g.son_yoklama)) + (g.saat_once != null ? ' (' + Math.floor(g.saat_once) + ' saat önce)' : '')) + (g.sevk_edilen != null ? ' · ' + h(g.sevk_edilen) + ' kart işçiye gönderildi' : '') + (g.gorulen_yorum != null ? ' · ' + h(g.gorulen_yorum) + ' yorum okundu' : '') : olc(k.gozcu && k.gozcu.neden);
    var ac = Object.keys(a).map(function (d) { var x = a[d] || {}; return h(DEPO_AD[d] || 'Kayıt deposu') + ': ' + (x.deger != null ? h(x.deger) + ' açık iş' : OLC); }).join(' · ');
    $('#kopruKutu').innerHTML = '<div class="motor"><span class="d">Gözcü</span><span style="text-align:right">' + gz + '</span></div><div class="motor" style="margin-top:4px"><span class="d">Açık iş kayıtları</span><span style="text-align:right">' + ac + '</span></div><div class="kilit">Ölçüm ' + h(tarih(k.olcum_zamani)) + ' · gözcü bu ekrandan başlatılmaz; yeniden başlatma Yetkili\'nin sözüyle.</div>';
  }
  function gundogumuCiz() {
    var k = alan('gundogumu');
    if (!k || !k.deger) { $('#gundogumuKutu').innerHTML = olc((k && k.neden) || VY() || 'gündoğumu ölçümü yok'); return; }
    var d = k.deger;
    $('#gundogumuKutu').innerHTML = '<div class="kilit">' + h('Yazılı devir fişi: ' + d.devir_fisi + (d.devir_fisi_neden ? ' · ' + d.devir_fisi_neden : '')) + '</div>' +
      '<div class="kilit">' + (d.son_devir_yorumu ? h('Son devir notu (iş kaydında): ' + tarih(d.son_devir_yorumu)) : 'Son devir notu: ' + olc(d.son_devir_neden)) + '</div>' +
      '<div class="kilit">Devir notu ile canlı durum karşılaştırması: ' + (d.karsilastirma != null ? h(d.karsilastirma) : olc(d.karsilastirma_neden)) + '</div>';
  }
  function sistemDenetciHTML() {
    var k = alan('denetci'); if (!k) return olc(VY() || 'denetçi ölçümü yok');
    var i = k.isik && k.isik.deger, m = k.merkle && k.merkle.deger;
    if (!i) return olc((k.isik && k.isik.neden) || 'denetçi ölçülemedi');
    var tz = k.teshis_zamani, ys = tz ? (Date.now() - Date.parse(tz)) / 36e5 : null, eski = !(ys >= 0 && ys <= 24);
    var renk = i.isik === 'GREEN' && eski ? 'AMBER' : i.isik;
    var ad = { GREEN: 'YEŞİL', AMBER: 'SARI', RED: 'KIRMIZI' }[renk] || 'bilinmiyor', sinif = { GREEN: 'sonuc-ok', AMBER: 'sonuc-sari', RED: 'sonuc-red' }[renk] || '';
    var satir = (String(i.karar_neden || '').match(/(\d+) satır/) || [])[1];
    var karar = i.karar_kaniti ? 'karar kayıtları zinciri sağlam' + (satir ? ' (' + satir + ' kayıt)' : '') + ', son karar kural kaynağına bağlanıyor' : 'karar kayıtları doğrulanamadı';
    var olcum = (tz ? 'recla.app son ölçüm (' + tarih(tz) + '): ' : 'recla.app son ölçüm (tarih kayıtta yok): ') + (i.olcum_kaniti ? 'sayfa açılıyordu, güvenli bağlantı geçerliydi' : 'doğrulanamadı') + (eski ? ' · ölçüm 24 saatten eski, ışık bu yüzden sarı; site ölçümü tazelenmeli' : '');
    var kaynak = m ? 'kural kaynağı ' + m.modul_sayisi + ' modül · ' + Number(m.modul_kural_sayisi).toLocaleString('tr-TR') + ' kural (' + gun(m.zaman) + ')' : '';
    return '<div class="motor" style="margin-bottom:8px"><span class="d">Sistem denetçisi · gerçek ölçüm</span><span style="text-align:right"><b class="' + sinif + '">' + ad + '</b><br><small class="kilit">' + h(karar) + '<br>' + h(olcum) + (kaynak ? '<br>' + h(kaynak) : '') + '<br>okuma ' + h(tarih(k.olcum_zamani)) + '</small></span></div>';
  }
  function kararKutukHTML() {
    var k = alan('karar'), d = k && k.deger;
    if (!d) return olc((k && k.neden) || VY() || 'karar kütüğü yok');
    return '<div class="motor" style="margin-top:6px"><span class="d">Karar kütüğü · gerçek kayıt</span><span style="text-align:right">' + h(d.karar + ' karar · kaynağı bulunamayan ' + d.kaynaksiz + (d.baska_kayit ? ' · ' + d.baska_kayit + ' kapı geçiş kaydı (kural kimlikli, ders alıntısı yok)' : '')) +
      '<br><small class="kilit">Kural bulunamazsa karar hücresi "Kaynak yok" yazar ve iş sana düşer.<br>Kuyruk kaydı: ' + olc(d.kuyruk_neden) + '</small></span></div>';
  }
  function portHTML() {
    var k = alan('port'), d = k && k.deger;
    if (!d) return olc((k && k.neden) || VY() || 'port ölçümü yok');
    var sis = (d.sistem_dis_port || []).map(function (x) { return x.ad; }).join(', ');
    return '<div class="motor" style="margin-top:6px"><span class="d">Dışa açık port</span><span style="text-align:right">' + (d.recla_dis_port === 0 ? '<span class="sonuc-sari">Bu Mac kullanıcısının görünen süreçlerinde Recla için dışa açık port 0</span>' : '<span class="sonuc-red">Recla için dışa açık port ' + h(d.recla_dis_port) + '</span>') + (d.baska_dis_port ? ' · başka uygulamada ' + h(d.baska_dis_port) : '') +
      '<br><small class="kilit">' + h((sis ? 'bu kullanıcıda dışa açık dinleyenler yalnız macOS servisleri: ' + sis : '') + ' · ölçüm ' + tarih(k.olcum_zamani)) + '<br>Öteki Mac kullanıcılarının süreçleri: ' + olc(d.kapsam_neden) + '</small></span></div>';
  }
  function denetciCiz() {
    $('#denetciKutu').innerHTML = '<h2>Gerçeklik denetçisi · salt okur</h2>' + sistemDenetciHTML() + kararKutukHTML() + portHTML() +
      '<div class="kilit" style="margin-top:8px">Dış eylemin beş durumu (Hazırlandı · Denendi · Zamanlandı · Teslim Edildi · Doğrulandı): ' + olc('onay sonrası dış eylemin teslim ve doğrulama kaydı bu ekrana bağlı değil') + '</div>';
  }

  /* ---------- huni ve WhatsApp kurulumu ---------- */
  function waKurulumHTML() {
    var w = alan('wa_kurulum');
    var bas = '<div class="kilit" style="margin:0 0 4px;font-weight:650">Resmi WhatsApp hattı kurulumu</div>';
    if (!w) return bas + olc(VY() || 'kurulum ölçümü yok');
    var d = w.dogrulama || {}, dv = d.deger;
    function sat(ad, deg) { return '<div class="motor" style="margin-top:4px"><span class="d">' + ad + '</span><span style="text-align:right">' + deg + '</span></div>'; }
    return bas + sat('Meta işletme doğrulaması', dv ? (dv.tamam ? '<span class="sonuc-ok">doğrulandı</span>' + (dv.kapanis ? ' · ' + h(gun(dv.kapanis)) : '') : '<span class="sonuc-red">bekliyor</span>') : olc(d.neden)) +
      sat('Resmi WhatsApp bağlantısı kurulumu', (w.kurulum_tamam != null ? '<span class="' + (w.kurulum_tamam === w.kurulum_toplam ? 'sonuc-ok' : 'sonuc-red') + '">' + h(w.kurulum_tamam + '/' + w.kurulum_toplam) + ' adım tamam</span>' : olc('kurulum adımlarının biri okunamadı')) +
        '<br><small class="kilit">' + h((w.kurulum || []).map(function (k) { return k.ad + ': ' + (k.deger ? (k.deger.tamam ? 'tamam' : 'açık') : 'okunamadı'); }).join(' · ')) + '</small>') +
      (w.sonraki || []).map(function (k) { return sat(h(k.ad), k.deger ? (k.deger.tamam ? '<span class="sonuc-ok">tamam</span>' : 'açık · kurulumdan sonra') : olc(k.neden)); }).join('') +
      '<div class="kilit">Ölçüm ' + h(tarih(w.olcum_zamani)) + ' · resmi hat seçimi Yetkili\'nin kararı.</div>';
  }
  function huniCiz() {
    var u = alan('huni'), pr = u && u.pr && typeof u.pr === 'object' ? Object.keys(u.pr) : [], acik = pr.filter(function (n) { return u.pr[n] && u.pr[n].durum === 'OPEN'; });
    var ho = V() && V().huni_olcum, c = (ho && ho.canli_http) || {}, sayfa = null, yeni = ho && ho.yeni_huni_canli;
    Object.keys(c).forEach(function (k) { if (!/\.js$/.test(k)) sayfa = c[k]; });
    var p = []; if (sayfa && sayfa.deger != null) p.push('Teşhis sayfası ' + (sayfa.deger === 200 ? 'açılıyor' : 'açılmıyor')); if (yeni && yeni.deger != null) p.push('yeni huninin dosyası ' + (yeni.deger ? 'yayında' : 'yayında bulunamadı'));
    var z = (yeni && yeni.olcum_zamani) || (sayfa && sayfa.olcum_zamani);
    $('#huniKutu').innerHTML = '<h2>recla.app satış hunisi</h2>' +
      '<div class="motor"><span class="d">Yeni huni</span><span>' + (u ? (u.canli ? '<span class="sonuc-ok">canlı</span>' : '<span class="sonuc-red">canlı değil</span>') : olc(VY() || 'huni ölçümü yok')) + '</span></div>' +
      (p.length ? '<div class="kilit">' + h(p.join(' · ')) + (z ? ' · ölçüm ' + h(tarih(z)) : '') + '</div>' : '') +
      '<div class="motor" style="margin-top:6px"><span class="d">Bekleyen değişiklik</span><span>' + (u ? (acik.length ? acik.length + ' paket · birleşmedi' : 'yok') : olc(VY() || 'değişiklik ölçümü yok')) + '</span></div>' +
      '<div style="margin-top:8px">' + waKurulumHTML() + '</div>' +
      '<div class="kilit">Huniyi ayrı bir ekip kuruyor; burada izleme var, başlatma kararı birleştirme sözüyle verilir.</div>';
  }

  /* ---------- WhatsApp sekmesi: gerçek verinin kart hâli; gönderim yok ---------- */
  function waKartHTML(ayna) {
    var m = A().money_in, l = oturumlar(), say = {};
    l.forEach(function (x) { say[x.durum] = (say[x.durum] || 0) + 1; });
    var ar = A().arama, an = ar && Array.isArray(ar.motorlar) ? ar.motorlar.filter(function (x) { return x.anildi === true; }).length : null, ol = ar && Array.isArray(ar.motorlar) ? ar.motorlar.filter(function (x) { return x.anildi != null; }).length : null;
    var gri = function (n) { return '<span class="gri">Henüz Ölçülmedi · ' + h(n) + '</span>'; };
    if (ayna) {
      var r = (rontgen() || []).filter(function (k) { return k.kiraci === 'm3-bekirzade'; })[0];
      return '<div class="wa-kart"><div class="k1"><b>Bekirzade · Recla</b><span>' + h(tarih(new Date().toISOString())) + '</span></div><div class="k2">' +
        '<div class="blok"><span class="et">Recla\'dan gelen ek gelir</span><span class="deger">' + gri('tahsilat kaydı bağlı değil') + '</span></div>' +
        '<div class="blok"><span class="et">7 aşamalı röntgen</span><span>' + (r ? h(rontgenSatir(r)) : gri('bu şirket için röntgen yok')) + '</span></div>' +
        '<div class="blok"><span class="et">Ödeme tetiği</span><span>' + tetikMetin('m3-bekirzade', true) + '</span></div></div></div>';
    }
    return '<div class="wa-kart"><div class="k1"><b>Savaş Alanı</b><span>' + h(tarih(new Date().toISOString())) + '</span></div><div class="k2">' +
      '<div class="blok"><span class="et">MONEY IN · bu ay</span><span class="deger">' + (m && typeof m.toplam_usd === 'number' ? h(para(m.toplam_usd)) : gri(String((m && m.neden) || 'tahsilat kaydı bağlı değil').replace(/0101 ödeme şeması/, 'ödeme kayıt tablosu'))) + '</span><div class="mbar"><i style="width:' + (m && typeof m.toplam_usd === 'number' ? Math.min(100, m.toplam_usd / HEDEF * 100) : 0) + '%"></i></div></div>' +
      '<div class="blok"><span class="et">Tek darboğaz</span><span>' + (A().darbogaz && A().darbogaz.ne ? h(A().darbogaz.ne) : gri((A().darbogaz && A().darbogaz.neden) || 'ölçüm yok')) + '</span></div>' +
      '<div class="blok"><span class="et">Yapay zekâ arama</span><span>' + (ol ? h(an + '/' + ol + ' ölçülen motorda anılıyor') : gri('motorların hiçbiri ölçülemedi')) + '</span></div>' +
      '<div class="blok"><span class="et">İşler · 6 durum</span><div class="iki">' + Object.keys(DURUM).map(function (d) { return '<span><span class="chip ' + DURUM[d].w + '">' + DURUM[d].ad + '</span> ' + (say[d] || 0) + '</span>'; }).join('') + '</div></div>' +
      '</div></div>';
  }
  function waCiz() {
    var ayna = S.tel === 'ayna';
    $('#telefonKim').textContent = ayna ? 'resmi işletme hesabı · Bekirzade\'nin telefonu' : 'resmi işletme hesabı · Yusuf\'un telefonu';
    $$('#telefonSec button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tel') === S.tel)); });
    var w = alan('wa_kurulum'), hazir = w && w.kurulum_tamam != null && w.kurulum_tamam === w.kurulum_toplam;
    $('#waAkis').innerHTML = '<div class="balon">' + waKartHTML(ayna) + '<div class="wa-tuslar"><button type="button" aria-disabled="true">Paneli aç</button><button type="button" aria-disabled="true">DURDUR listesi</button></div><div class="saat">bugünkü gerçek veri</div></div>' +
      '<div class="balon"><b>Bu kart henüz telefona gitmiyor.</b> ' + (hazir ? 'Resmi hat kurulumu tamam; gönderim Yetkili\'nin ayrı sözüyle açılır.' : 'Resmi WhatsApp hattı kurulumu ' + h(w && w.kurulum_tamam != null ? w.kurulum_tamam + '/' + w.kurulum_toplam : 'Henüz Ölçülmedi') + ' adımda; hat kurulmadan mesaj gönderilmez.') + '<div class="saat">Recla</div></div>';
    $('#waKurulum').innerHTML = waKurulumHTML();
    $('#waKayit').innerHTML = kayitHTML(6);
  }

  /* ---------- Ayna (Bekirzade) ---------- */
  function kiraciVeri(ad, kir) { var t = alan(ad), k = t && t.kiracilar; return k && k[kir] ? k[kir] : null; }
  function tetikMetin(kir, duz) {
    var k = kiraciVeri('tetik', kir), o = function (n) { return duz ? '<span class="gri">Henüz Ölçülmedi · ' + h(n) + '</span>' : olc(n); };
    if (!k) return o(VY() || 'yazılı protokol kaydı yok');
    if (!k.deger) return o(k.neden || 'protokol kaydı yok');
    var d = k.deger;
    return h('yazılı protokol var' + (d.zaman ? ' (' + gun(d.zaman) + ')' : '') + (d.tutar ? ' · ' + para(d.tutar) + '/' + (d.periyot || 'ay') : '') + ' · tetik ' + (d.tetik_hazir === true ? 'hazır' : d.tetik_hazir === false ? 'hazır değil' : 'durumu kayıtta yok') + ' · ilk 3 eşik ') + (d.ilk_3_esik != null ? h(d.ilk_3_esik) : (duz ? '<span class="gri">Henüz Ölçülmedi</span>' : OLC));
  }
  function gun0Metin(kir) {
    var k = kiraciVeri('gun0', kir);
    if (!k) return olc(VY() || 'Gün 0 kaydı yok');
    if (!k.deger) return olc(k.neden || 'Gün 0 kaydı yok');
    var d = k.deger, b = d.gun0_bulgu_oncelik || {}, bs = Object.keys(b).map(function (x) { return b[x] + ' ' + ({ YUKSEK: 'yüksek', ORTA: 'orta', DUSUK: 'düşük' }[x] || 'belirsiz'); }).join(', ');
    return h('Gün 0 (' + gun(d.dosya_tarihi) + '): ' + (d.alan_adi || 'site') + ' sağlık puanı ') + (d.gun0_saglik_puani != null ? h(d.gun0_saglik_puani + '/100') : OLC) + h(bs ? ' · ' + bs + ' öncelikli bulgu' : '') +
      ' → Bugün: ' + (d.bugun != null ? h(d.bugun) : olc(d.bugun_neden)) + ' · karar kuralının sahadaki nakit kanıtı ' + (d.pomi_usd != null ? h(para(d.pomi_usd)) : OLCM);
  }
  function aynaCiz() {
    var r = (rontgen() || []).filter(function (k) { return k.kiraci === 'm3-bekirzade'; })[0];
    var isler = oturumlar().filter(function (x) { return /bekirzade/i.test(x.ad || ''); });
    $('#aynaGovde').innerHTML = '<section class="ust"><div class="kutu"><h2>Recla\'dan gelen ek gelir · bu ay</h2>' +
      '<div class="bar-ust"><span class="bar-deger">' + OLCM + '</span><span class="bar-hedef">Hedef: ödediğinin en az 5 katı</span></div><div class="bar bos"><i></i></div>' +
      '<div class="kilit">Neden: tahsilat kaydı bu ekrana henüz bağlı değil (canlı veritabanında ödeme tablosu yok)</div>' +
      '<div class="kilit">Ödeme tetiği: ' + tetikMetin('m3-bekirzade', false) + '</div></div>' +
      '<div class="kutu spot"><h2>Şirketindeki tek darboğaz</h2><div class="ne">' + OLCM + '</div><div class="neden">' + (r ? h(rontgenSatir(r)) : olc(VY() || 'bu şirket için röntgen yok')) + '</div><div class="koruma">Gürültü koruması: ziyaret Henüz Ölçülmedi · 50–100 ziyaret birikmeden sayfa değiştirilmez</div></div></section>' +
      '<div class="sahne-bas"><h2>Şirketin için çalışan iş</h2></div>' +
      '<section class="kartlar tek">' + (isler.length ? isler.map(kartHTML).join('') : '<div class="kutu">' + olc('son 48 saatte başlığında Bekirzade geçen açık oturum yok') + '</div>') + '</section>' +
      '<section class="ayna-alt"><div class="kutu"><h2>Gün 0 → Bugün</h2><div class="kilit">' + gun0Metin('m3-bekirzade') + '</div></div>' +
      '<div class="kutu"><h2>Şirketinin yapay zekâ aramasında görünürlüğü</h2><div class="motorlar">' + MOTORLAR.slice(0, 5).map(function (m) { return '<div class="motor"><span class="d">' + m + '</span><span>' + OLC + '</span></div>'; }).join('') + '</div><div class="kilit">Neden: bu şirket için yapay zekâ arama yoklaması henüz kurulmadı.</div></div></section>' +
      '<section class="ayna-alt"><div class="kutu"><h2>Recla\'nın sistem denetçisi</h2>' + sistemDenetciHTML() + '</div></section>' +
      '<div class="bilgi-not">Öteki üye iş ortaklarının hiçbir verisi bu ekrana gelmez. Recla\'nın abonelik nabzı ve DURDUR bu ekranda yoktur.</div>';
  }

  /* ---------- çekmece ve sekmeler ---------- */
  function kanitHTML(k) { var x = KANIT[k]; return x ? '<div class="kanit"><div class="kaynak">Kaynak İzi · ' + h(x.k) + '</div><div class="anlam">' + h(x.t) + '</div><div class="ozgun">Özgün söz: «' + h(x.a) + '»</div></div>' : ''; }
  function ac(html) { var c = $('#cekmece'); c.innerHTML = '<button type="button" class="kapat" aria-label="Kapat">✕</button>' + html; c.classList.remove('gizli'); $('#perde').classList.remove('gizli'); }
  function kapat() { $('#cekmece').classList.add('gizli'); $('#perde').classList.add('gizli'); }
  function sekmeAc(s) {
    S.sekme = s;
    $$('.sekme').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-s') === s)); });
    ['web', 'wa', 'ayna'].forEach(function (x) { $('#s-' + x).classList.toggle('gizli', x !== s); });
  }

  function baglan() {
    $$('.durdur').forEach(basiliTut);
    $('#hedefIsci').addEventListener('change', durdurCiz);
    $('#hedefDal').addEventListener('change', durdurCiz);
    $('#perde').addEventListener('click', kapat);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') kapat(); });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'onayYorum') { var x = onayAdaylari()[S.onaySec]; if (x) onayDurum(x.id).taslak = e.target.value; }
    });
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t.closest) return;
      if (t.closest('#cekmece .kapat')) { kapat(); return; }
      var k = t.closest('[data-kanit]'); if (k) { e.stopPropagation(); ac('<h3>Neden böyle</h3>' + kanitHTML(k.getAttribute('data-kanit'))); return; }
      var sk = t.closest('.sekme'); if (sk) { sekmeAc(sk.getAttribute('data-s')); return; }
      var tl = t.closest('#telefonSec button'); if (tl) { S.tel = tl.getAttribute('data-tel'); waCiz(); return; }
      var og = t.closest('[data-onay-gez]'); if (og) { var n = onayAdaylari().length; S.onaySec = (S.onaySec + Number(og.getAttribute('data-onay-gez')) + n) % n; onayCiz(); return; }
      var ob = t.closest('[data-onay]'); if (ob) { if (ob.getAttribute('aria-disabled') === 'true') return; onayTus(ob.getAttribute('data-onay')); return; }
      var kr = t.closest('.kart[data-oturum]'); if (kr) { oturumAc(kr.getAttribute('data-oturum')); return; }
      if (t.closest('#devamBtn')) {
        var b = t.closest('#devamBtn'); b.disabled = true;
        S.api.komut('devam', {}).then(function (r) { S.api.bildir(r && r.kod === 200 ? 'Durdurulanlar yeniden başlatıldı.' : 'Kaldırılamadı.', !(r && r.kod === 200)); }, function (er) { S.api.bildir(er.message, true); })
          .then(function () { S.api.yukle().catch(function () {}); });
      }
    });
    setInterval(function () {
      var x = onayAdaylari()[S.onaySec]; if (!x) return;
      var o = onayDurum(x.id), el = $('[data-sure]');
      if (o.durum === 'dustu' && !o.dustuCizildi) { o.dustuCizildi = true; onayCiz(); return; }
      if (el) el.textContent = sureYaz(o);
    }, 1000);
  }

  window.RC_SAVAS = {
    ciz: function (D, api) {
      S.D = D; S.api = api;
      if (!S.cizildi) { S.cizildi = true; baglan(); }
      aramaCiz(); moneyCiz(); darbogazCiz(); nabizCiz(); durumCiz(); durdurCiz(); huniCiz();
      if (!$('#onayKutu').querySelector('textarea:focus')) onayCiz();
      $('#kayit').innerHTML = kayitHTML(6); sevkCiz(); kopruCiz(); gundogumuCiz(); gercekKayitCiz(); denetciCiz();
      waCiz(); aynaCiz();
    }
  };
})();
