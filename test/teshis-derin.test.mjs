// /teshis huni sonucundaki «Derin ölçüm» bölümü (30 Kas 2026, iş #833): site girdisinde arkada POST /api/tani-derin, 202'de GET ?is= yoklaması.
// Ağ yok: huni betiği (teshis/huni.js) sahte DOM ve sahte fetch ile koşar. Ana akış (15 sn, birincil düğme) derin ölçümü hiç beklemez.
//   1 · 200 hemen: ölçülenler basılır (tek ölçüm / 8 arama sınırı / kapalı anılma yazılmaz); düz biçim {is,durum,hiz,alici,anilma} de aynı
//   2 · 202 → GET yoklaması: bekleme satırı, sonra sonuç; 3 koşuda ortanca
//   3 · 503 / 4xx / 5xx / ağ hatası / ok:false / durum hata → bölüm sessizce kalkar, ziyaretçiye hata yok, ana sonuç yerinde
//   4 · platform girdisinde (Instagram) ve düz adda /api/tani-derin çağrısı 0
//   5 · XSS: sonuçtaki <script> metni düz basılır, öğe üretilmez
//   6 · süre dolması: 36 yoklamadan sonra bölüm kalkar
//   7 · sekme gizliyken yoklama durur, görünür olunca sürer
//   8 · derin uç yanıt vermezken ana sonuç ve birincil düğme yerinde
//   node --test test/teshis-derin.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BETIK = readFileSync(path.join(KOK, 'teshis/huni.js'), 'utf8');

const TANI_OK = { status: 200, body: { ok: true, kimlik: { ad: 'Gül Diş' }, site: { kok: 'ornek.com', son_adres: 'https://ornek.com/' }, izler: [],
  bulgular: [{ kod: 'telefon', agirlik: 'yuksek', baslik: 'Seni arayacak numara görünmüyor', aciklama: 'a', kanit: 'k' }, { kod: 'harita', agirlik: 'orta', baslik: 'Harita kaydı yok' }],
  tek_sey: { kod: 'telefon', baslik: 'Seni arayacak numara görünmüyor', neden: 'x' }, adimlar: [] } };
const IS = '11111111-2222-4333-8444-555555555555';
const ARAMALAR = ['kuaför fiyatları', 'en iyi kuaför kadıköy', 'kuaför yakınımda', 'kuaför yorumları', 'kuaför şikayet', 'kuaför ajansı', 'kuaför firma', 'kuaför teklif', 'kuaför paket', 'kuaför sipariş'];
const hiz1 = { kaynak: 'PageSpeed Insights · mobil', kosular: [], bagimsiz_kosu: 1, degerler: [71], ortanca: null, aralik: [71, 71] };
const SONUC = { hiz: hiz1, alici: { durum: 'OLCULDU', istek: 12, alici_niyetli: ARAMALAR.map((oneri, i) => ({ oneri, tohum_sayisi: 10 - i })) }, anilma: { durum: 'KAPALI', neden: 'para_kapisi' } };

function fabrika(kayit) {
  const reg = {};
  const mk = (etiket) => {
    const e = { etiket, children: [], attrs: {}, dinle: {}, className: '', _t: '', _id: '', hidden: false, style: {}, value: '', disabled: false, tabIndex: 0 };
    kayit.etiketler.push(etiket);
    Object.defineProperty(e, 'textContent', { get() { return e._t + e.children.map((c) => c.textContent).join(''); }, set(v) { e._t = String(v); e.children = []; } });
    Object.defineProperty(e, 'id', { get() { return e._id; }, set(v) { e._id = String(v); reg[e._id] = e; } });
    Object.defineProperty(e, 'firstChild', { get() { return e.children[0] || null; } });
    Object.defineProperty(e, 'lastChild', { get() { return e.children[e.children.length - 1] || null; } });
    Object.assign(e, { appendChild(c) { e.children.push(c); return c; }, setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
      addEventListener(t, fn) { (e.dinle[t] = e.dinle[t] || []).push(fn); }, focus() {}, querySelector: () => mk('x') });
    return e;
  };
  return { reg, mk };
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function kadar(kosul, ms = 3000) { const t0 = Date.now(); while (!kosul()) { if (Date.now() - t0 > ms) throw new Error('beklenen durum gelmedi'); await bekle(5); } }

// derin: (url, opsiyon, sira) => { status, body } | Promise | throw ; tani: tani-site yanıtı
async function kostur({ aralik = 1, girdi = 'ornek.com', tani = TANI_OK, derin = () => ({ status: 200, body: { ok: true, is: IS, sonuc: SONUC } }), gizli = false, isletme = null, sureler = null } = {}) {
  const kayit = { etiketler: [] }, { reg, mk } = fabrika(kayit);
  for (const i of ['hn-gir', 'hn-izle', 'hn-sonuc', 'hn-form', 'hn-site', 'hn-hata', 'hn-izle-bas', 'hn-sn', 'hn-dolgu', 'hn-adimlar']) reg[i] = mk('x');
  reg['hn-hata'].hidden = true; reg['hn-izle'].hidden = true; reg['hn-sonuc'].hidden = true; reg['hn-site'].value = girdi;
  const istekler = [], dok = { hidden: gizli, dinle: {} };
  Object.assign(dok, { getElementById: (i) => reg[i] || null, createElement: mk, readyState: 'complete', documentElement: { lang: 'tr' },
    addEventListener(t, fn) { (dok.dinle[t] = dok.dinle[t] || []).push(fn); } });
  const zamanlayici = (fn, ms, ...a) => { if (sureler) sureler.push(ms); const t = setTimeout(fn, ms === 5000 ? aralik : ms, ...a); if (t.unref) t.unref(); return t; };   // 5 sn yoklama aralığı → 1 ms; zamanlayıcılar süreci tutmaz
  const pencere = {
    document: dok, location: { href: 'https://recla.app/teshis', pathname: '/teshis', search: '', origin: 'https://recla.app' },
    history: { replaceState() {} }, performance: { now: () => Date.now() },
    setTimeout: zamanlayici, clearTimeout, setInterval, clearInterval, AbortController, URLSearchParams, JSON, Promise, Error, String, Math, Array, Object, RegExp, encodeURIComponent, isFinite,
  };
  pencere.window = pencere; pencere.matchMedia = () => ({ matches: true });
  let derinSira = 0;
  pencere.fetch = (u, o = {}) => {
    const url = String(u), govde = o.body ? JSON.parse(o.body) : null;
    istekler.push({ u: url, yontem: o.method || 'GET', govde });
    const iptal = new Promise((_, red) => { if (o.signal) o.signal.addEventListener('abort', () => red(Object.assign(new Error('iptal'), { name: 'AbortError' }))); });
    iptal.catch(() => {});
    let y;
    if (url === '/api/tani-site') y = tani;
    else if (url.startsWith('/api/tani-derin')) { try { y = derin(url, o, derinSira++); } catch (e) { return Promise.reject(e); } }
    else if (url === '/api/isletme' && isletme) y = isletme();
    else y = { status: 200, body: { ok: false } };
    return Promise.race([Promise.resolve(y).then((r) => ({ ok: r.status < 300, status: r.status, json: () => (r.bozuk ? Promise.reject(new Error('json')) : Promise.resolve(r.body)) })), iptal]);
  };
  vm.runInNewContext(BETIK, pencere);
  for (const fn of reg['hn-form'].dinle.submit || []) fn({ preventDefault() {} });
  await kadar(() => !reg['hn-sonuc'].hidden || !reg['hn-hata'].hidden);
  const derinler = () => istekler.filter((i) => i.u.startsWith('/api/tani-derin'));
  return { reg, istekler, derinler, kayit, dok, yer: () => (reg['hn-derin-yer'] ? reg['hn-derin-yer'].textContent : ''), sonuc: () => reg['hn-sonuc'].textContent,
    gorunur: (g) => { dok.hidden = !g; for (const fn of dok.dinle.visibilitychange || []) fn({}); } };
}

test('1 · 200 {is, sonuc}: hemen basılır; tek ölçüm yazılır, 8 aramayla sınırlı, kapalı anılma hiçbir şey yazmaz', async () => {
  const k = await kostur();
  await kadar(() => /Mobil hız puanı/.test(k.yer()));
  const d = k.derinler();
  assert.equal(d.length, 1); assert.equal(d[0].yontem, 'POST');
  assert.equal(d[0].govde.site, 'https://ornek.com/');
  assert.deepEqual(d[0].govde.teshis, { kok: 'ornek.com', kimlik: { ad: 'Gül Diş' }, bulgular: ['telefon', 'harita'], tek_sey: { kod: 'telefon' } });
  const t = k.yer();
  assert.match(t, /Derin ölçüm/); assert.match(t, /71 \/ 100 \(tek ölçüm\)/);
  assert.match(t, /Müşterinin Google'da yazdığı aramalar/);
  for (const a of ARAMALAR.slice(0, 8)) assert.ok(t.includes(a), a);
  for (const a of ARAMALAR.slice(8)) assert.ok(!t.includes(a), 'sekizden fazla arama basıldı: ' + a);
  assert.ok(!/anıl/.test(t), 'kapalı anılma kolu bir şey yazdı'); assert.ok(!/sürüyor/.test(t));
  assert.equal(k.derinler().length, 1, 'yoklama yok');
  assert.ok(k.sonuc().indexOf('Dijital izlerin') < k.sonuc().indexOf('Derin ölçüm'), 'bölüm dijital izlerin altında değil');
});

test('1b · api\'nin düz biçimi {is, durum:"bitti", hiz, alici, anilma} de basılır; anılma ölçüldüyse yazılır; ölçülmemiş kol yazılmaz', async () => {
  const k = await kostur({ derin: () => ({ status: 200, body: { ok: true, is: IS, durum: 'bitti', hiz: { degerler: [], bagimsiz_kosu: 0, ortanca: null },
    alici: { durum: 'OLCULEMEDI', neden: 'x' }, anilma: { durum: 'OLCULDU', anilan: 1, gecerli: 3 } } }) });
  await kadar(() => /anıldı/.test(k.yer()));
  assert.match(k.yer(), /3 sorudan 1 tanesinde işletmen anıldı/);
  assert.ok(!/Mobil hız/.test(k.yer()) && !/aramalar/.test(k.yer()));
});

test('1c · yerel ve youtube kolları: teyit / rakip / hiçbiri / gizli abone / eksik alanlar', async () => {
  const tek = async (yerel, youtube) => { const k = await kostur({ derin: () => ({ status: 200, body: { ok: true, is: IS, durum: 'bitti', hiz: null, alici: null, anilma: null, yerel, youtube } }) }); try { await kadar(() => /Derin ölçüm/.test(k.yer()) && !/sürüyor/.test(k.yer()), 400); } catch (e) {} return k.yer(); };
  let t = await tek({ durum: 'OLCULDU', teyit: false }, null);
  assert.match(t, /adınla aranınca sitene bağlı bir kayıt çıkmadı/); assert.ok(!/görmüyor/.test(t));
  t = await tek({ durum: 'OLCULDU', teyit: true, rakip_sayisi: 3, yorumda_onde_rakip: 2 }, null); assert.match(t, /ilk 3 rakipten 2 tanesi senden çok yorum almış/);
  t = await tek({ durum: 'OLCULDU', teyit: true, rakip_sayisi: 3, yorumda_onde_rakip: 0 }, null); assert.match(t, /ilk 3 rakibin hiçbiri/);
  t = await tek({ durum: 'OLCULDU', teyit: true, rakip_sayisi: 3, yorumda_onde_rakip: null }, null); assert.match(t, /kaydın var ve siteye bağlı/);
  t = await tek({ durum: 'OLCULDU', teyit: true, rakip_sayisi: 0, yorumda_onde_rakip: 0 }, null); assert.match(t, /kaydın var ve siteye bağlı/);
  t = await tek({ durum: 'KAPALI', neden: 'anahtar_yok' }, null); assert.ok(!/Derin ölçüm/.test(t));
  t = await tek(null, { durum: 'OLCULDU', kanal: { abone: 'gizli', video: 4, son_yukleme: new Date().toISOString() }, bulgular: [{ metin: '<img src=x>' }] });
  assert.match(t, /abone sayısı gizli · 4 video · son yükleme bugün/); assert.match(t, /<img src=x>/);
  t = await tek(null, { durum: 'OLCULDU', kanal: { abone: null, video: null, son_yukleme: 'bozuk' } }); assert.ok(!/YouTube kanalı/.test(t), 'boş kanal yazıldı');
  t = await tek(null, { durum: 'OLCULDU', kanal: { abone: '', video: 2, son_yukleme: null } }); assert.ok(!/abone/.test(t)); assert.match(t, /2 video/);
  t = await tek(null, { durum: 'OLCULDU', kanal: null }); assert.ok(!/YouTube/.test(t));
});

test('1c2 · Haritalar çelişkisi (#836): teyit + teşhis google_harita → «siten bu kayda bağlantı vermiyor»; yoksa ya da teyit yok → eski cümle', async () => {
  const YR = (teyit) => ({ durum: 'OLCULDU', teyit, rakip_sayisi: 3, yorumda_onde_rakip: 2 });
  const tek = async (tani, yerel) => { const k = await kostur({ tani, derin: () => ({ status: 200, body: { ok: true, is: IS, durum: 'bitti', hiz: null, alici: null, anilma: null, yerel } }) }); try { await kadar(() => /Derin ölçüm/.test(k.yer()) && !/sürüyor/.test(k.yer()), 400); } catch (e) {} return k.yer(); };
  const HM = { ...TANI_OK, body: { ...TANI_OK.body, bulgular: [{ kod: 'google_harita', agirlik: 'yuksek', baslik: 'Sitende Google Haritalar izi yok' }], tek_sey: { kod: 'google_harita', baslik: 'Sitende Google Haritalar izi yok', neden: 'x' } } };
  let t = await tek(HM, YR(true));
  assert.match(t, /Haritalar'da kaydın var, ama siten bu kayda bağlantı vermiyor\. Yakınındaki ilk 3 rakipten 2 tanesi senden çok yorum almış/);
  t = await tek(HM, { durum: 'OLCULDU', teyit: true, rakip_sayisi: 0, yorumda_onde_rakip: 0 });
  assert.match(t, /ama siten bu kayda bağlantı vermiyor/); assert.ok(!/ve siteye bağlı/.test(t));
  t = await tek(TANI_OK, YR(true)); assert.ok(!/siten bu kayda/.test(t)); assert.match(t, /Haritalar'da kaydın var\. Yakınındaki ilk 3 rakipten 2/);
  t = await tek(HM, YR(false)); assert.ok(!/siten bu kayda/.test(t)); assert.match(t, /adınla aranınca sitene bağlı bir kayıt çıkmadı/);
});

test('1d · baslik kolu (T0982): kendi sınıfı + pazar aşaması düz Türkçe; ölçülmeyen yazılmaz, null 0 sayılmaz; textContent', async () => {
  const tek = async (baslik) => { const k = await kostur({ derin: () => ({ status: 200, body: { ok: true, is: IS, durum: 'bitti', hiz: null, alici: null, anilma: null, baslik } }) }); try { await kadar(() => /Derin ölçüm/.test(k.yer()) && !/sürüyor/.test(k.yer()), 400); } catch (e) {} return k.yer(); };
  const asama = (deger, sinif, okunan = 3, dagilim = { duz: 0, abartili: 3, mekanizma: 0 }) => ({ durum: 'OLCULDU', isletme: { okundu: true, baslik: 'x', sinif }, rakip_okunan: okunan, pazar_asama: { durum: 'OLCULDU', deger, dagilim } });
  let t = await tek(asama(2, 'duz'));
  assert.match(t, /Pazardaki başlıklar/); assert.match(t, /Yakınındaki rakiplerin çoğu başlıkta abartılı bir iddia öne çıkarıyor \(3 rakibin sitesi okundu\)/);
  assert.match(t, /Senin başlığın düz bir iddia olarak okunuyor; bundan farklı bir aşamadasın/);
  assert.ok(!/robot|şef|istersen|dilersen|yapayım mı|düşünülmeli/.test(t));
  t = await tek(asama(3, 'mekanizma', 3, { duz: 0, abartili: 0, mekanizma: 3 })); assert.match(t, /yeni bir yöntem olarak okunuyor; sen de aynı aşamadasın/);
  // rakip yok: yalnız kendi başlığı; aşama satırı yok
  t = await tek({ durum: 'OLCULDU', isletme: { sinif: 'abartili' }, rakip_okunan: 0, pazar_asama: { durum: 'OLCULEMEDI', neden: 'rakip_yok' } });
  assert.match(t, /Senin başlığın abartılı bir iddia olarak okunuyor\./); assert.ok(!/rakiplerin çoğu/.test(t));
  // ölçülmeyen: kendi sınıfı yok + aşama yok → bölüm hiç yok; bozuk aşama (0, 7, metin, null) yazılmaz
  t = await tek({ durum: 'OLCULDU', isletme: { okundu: false, sinif: null }, pazar_asama: { durum: 'OLCULEMEDI', neden: 'rakip_yok' } }); assert.ok(!/Pazardaki başlıklar/.test(t));
  for (const bozuk of [0, 7, '2', null, NaN]) { t = await tek({ durum: 'OLCULDU', isletme: { sinif: 'bilinmeyen' }, pazar_asama: { durum: 'OLCULDU', deger: bozuk } }); assert.ok(!/Pazardaki başlıklar/.test(t), String(bozuk)); }
  t = await tek({ durum: 'OLCULEMEDI', isletme: { sinif: 'duz' } }); assert.ok(!/Pazardaki başlıklar/.test(t));
  t = await tek({ durum: 'OLCULDU', isletme: { sinif: '__proto__' } }); assert.ok(!/Pazardaki başlıklar/.test(t));
  // rakip_okunan null: parantez yazılmaz (0 gibi okunmaz)
  t = await tek(asama(1, 'duz', null)); assert.match(t, /Rakip başlıklarında en sık görülen: düz bir iddia\./); assert.ok(!/rakibin sitesi okundu|çoğu/.test(t));
  // çoğunluk yoksa «çoğu» yazılmaz: 3 rakipte 1-1-1 ve 2 rakipte 1-1 (en büyük sınıf okunanın yarısını geçmiyor)
  t = await tek(asama(3, 'duz', 3, { duz: 1, abartili: 1, mekanizma: 1 })); assert.ok(!/çoğu/.test(t)); assert.match(t, /Okunan 3 rakipte başlıkta en sık görülen: yeni bir yöntem \(1 rakip\)\./);
  t = await tek(asama(2, 'duz', 4, { duz: 2, abartili: 2, mekanizma: 0 })); assert.ok(!/çoğu/.test(t));
  // dagilim yoksa da «çoğu» yazılmaz
  t = await tek({ durum: 'OLCULDU', isletme: { sinif: 'duz' }, rakip_okunan: 3, pazar_asama: { durum: 'OLCULDU', deger: 2 } }); assert.ok(!/çoğu/.test(t)); assert.match(t, /en sık görülen: abartılı bir iddia\./);
  assert.ok(!/müşterinin gözünde/.test(t));
});

test('2 · 202 → GET ?is= yoklaması: bekleme satırı görünür, sonra sonuç; 3 koşuda ortanca', async () => {
  const hiz3 = { degerler: [60, 70, 90], bagimsiz_kosu: 3, ortanca: 70 };
  const k = await kostur({ aralik: 60, derin: (url, o, n) => {
    if (n === 0) return { status: 202, body: { ok: true, is: IS, durum: 'basladi' } };
    if (n < 3) return { status: 200, body: { ok: true, id: IS, durum: 'basladi', hiz: null } };
    return { status: 200, body: { ok: true, id: IS, durum: 'bitti', hiz: hiz3, alici: SONUC.alici, anilma: SONUC.anilma } };
  } });
  assert.match(k.yer(), /Derin ölçüm sürüyor: mobil hız ve müşterinin Google'da yazdığı aramalar/);
  await kadar(() => /Mobil hız puanı/.test(k.yer()));
  assert.match(k.yer(), /70 \/ 100 \(3 koşunun ortancası\)/); assert.ok(!/sürüyor/.test(k.yer()));
  const d = k.derinler();
  assert.deepEqual(d.map((x) => x.yontem), ['POST', 'GET', 'GET', 'GET']);
  assert.ok(d.slice(1).every((x) => x.u === '/api/tani-derin?is=' + IS));
});

test('3 · 503 kapali / 4xx / 5xx / ağ hatası / ok:false / durum hata → bölüm sessizce kalkar, hata görünmez, ana sonuç yerinde', async () => {
  const durumlar = [
    () => ({ status: 503, body: { ok: false, reason: 'kapali' } }), () => ({ status: 400, body: { ok: false, reason: 'adres' } }), () => ({ status: 429, body: { ok: false } }),
    () => ({ status: 502, body: { ok: false, reason: 'motor' } }), () => { throw new TypeError('ağ'); }, () => ({ status: 200, body: { ok: false } }),
    () => ({ status: 200, body: { ok: true, is: IS, durum: 'hata' } }), () => ({ status: 200, bozuk: true }),
    (u, o, n) => (n === 0 ? { status: 202, body: { ok: true, is: IS } } : { status: 404, body: { ok: false, reason: 'yok' } }),
    (u, o, n) => (n === 0 ? { status: 202, body: { ok: true, is: IS } } : { status: 503, body: { ok: false, reason: 'kapali' } }),
  ];
  for (const [i, derin] of durumlar.entries()) {
    const k = await kostur({ derin });
    await kadar(() => k.derinler().length >= 1);
    await bekle(40);
    assert.equal(k.yer(), '', 'durum ' + i + ': bölüm kalkmadı: ' + k.yer());
    assert.ok(!/Derin ölçüm/.test(k.sonuc()), 'durum ' + i);
    assert.equal(k.reg['hn-hata'].hidden, true, 'durum ' + i + ': hata görünür');
    assert.deepEqual(['gir', 'izle', 'sonuc'].filter((e) => !k.reg['hn-' + e].hidden), ['sonuc']);
    assert.match(k.sonuc(), /Bunu Recla düzeltsin/); assert.match(k.sonuc(), /Seni arayacak numara görünmüyor/);
  }
});

test('4 · platform girdisinde ve düz adda /api/tani-derin çağrısı yok', async () => {
  const sos = await kostur({ girdi: 'https://instagram.com/gul.dis', tani: { status: 200, body: { ...TANI_OK.body, site: { kok: '', son_adres: '' } } } });
  await bekle(60);
  assert.equal(sos.derinler().length, 0, 'Instagram girdisinde derin ölçüm çağrıldı'); assert.ok(!/Derin ölçüm/.test(sos.sonuc()));
  const ad = await kostur({ girdi: 'Gül Diş Kliniği' }).catch(() => null);   // düz ad: yapay zekâ teşhisi, sahte uç ok:false → giriş ekranı
  if (ad) assert.equal(ad.derinler().length, 0);
  const site = await kostur({ girdi: 'ornek.com' });
  await kadar(() => site.derinler().length === 1);
});

test('5 · XSS: sonuçtaki <script> ve etiket metni düz yazı basılır, öğe üretilmez', async () => {
  const kotu = '<script>alert(1)</script> fiyat <img src=x onerror=alert(2)>';
  const k = await kostur({ derin: () => ({ status: 200, body: { ok: true, is: IS, sonuc: { hiz: hiz1, alici: { durum: 'OLCULDU', alici_niyetli: [{ oneri: kotu, tohum_sayisi: 3 }] }, anilma: null } } }) });
  await kadar(() => /alert\(1\)/.test(k.yer()));
  assert.ok(k.yer().includes(kotu), 'metin birebir basılmadı');
  assert.ok(!k.kayit.etiketler.some((t) => /^(script|img|iframe)$/i.test(t)), 'öğe üretildi: ' + k.kayit.etiketler.filter((t) => /script|img|iframe/i.test(t)));
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(BETIK), 'huni betiği HTML enjekte ediyor');
});

test('6 · süre dolması: 36 yoklamadan sonra bölüm sessizce kalkar, yoklama durur', async () => {
  const k = await kostur({ derin: (u, o, n) => (n === 0 ? { status: 202, body: { ok: true, is: IS } } : { status: 200, body: { ok: true, durum: 'basladi' } }) });
  assert.match(k.yer(), /sürüyor/);
  await kadar(() => k.yer() === '', 5000);
  await bekle(30);
  assert.equal(k.derinler().filter((x) => x.yontem === 'GET').length, 36, '3 dakika = 36 yoklama (5 sn arayla)');
  assert.equal(k.reg['hn-hata'].hidden, true); assert.ok(!/Derin ölçüm/.test(k.sonuc()));
});

test('7 · sekme gizliyken yoklama durur, görünür olunca sürer', async () => {
  const k = await kostur({ gizli: true, derin: (u, o, n) => (n === 0 ? { status: 202, body: { ok: true, is: IS } } : { status: 200, body: { ok: true, durum: 'bitti', ...SONUC } }) });
  await bekle(80);
  assert.equal(k.derinler().filter((x) => x.yontem === 'GET').length, 0, 'gizli sekmede yoklandı');
  assert.match(k.yer(), /sürüyor/);
  k.gorunur(true);
  await kadar(() => /Mobil hız puanı/.test(k.yer()));
  assert.equal(k.derinler().filter((x) => x.yontem === 'GET').length, 1);
});

test('8 · derin uç yanıt vermese de ana sonuç ve birincil düğme hemen yerinde; bekleme tek satır', async () => {
  const k = await kostur({ derin: () => new Promise(() => {}) });
  assert.deepEqual(['gir', 'izle', 'sonuc'].filter((e) => !k.reg['hn-' + e].hidden), ['sonuc']);
  assert.match(k.sonuc(), /Bunu Recla düzeltsin/);
  const s = k.sonuc();
  assert.ok(s.indexOf('Bunu Recla düzeltsin') < s.indexOf('Nereden kaçıyor') && s.indexOf('Bunu Recla düzeltsin') < s.indexOf('Derin ölçüm'), 'birincil düğme itildi');
  assert.match(k.yer(), /Derin ölçüm sürüyor: mobil hız ve müşterinin Google'da yazdığı aramalar/);
  assert.ok(!/alıcı/i.test(k.yer()));
});

test('1e · Google yorumları (iş 17): atıf yoksa bölüm yok; en çok 3 kart; <script> düz yazı; javascript: bağlantısı kartı düşürür; bağlantılar güvenli', async () => {
  const G = 'https://www.google.com/maps/contrib/1/reviews', M = 'https://www.google.com/maps/reviews/data=1';
  const yk = (i, ek = {}) => ({ metin: 'Yorum ' + i, kisaltildi: false, cevrildi: false, puan: 5, tarih: new Date(Date.now() - 70 * 86400000).toISOString(), yazar: 'Yazar ' + i, yazar_uri: G, yazar_foto: 'https://lh3.googleusercontent.com/a/x=s64', harita: M, ...ek });
  const yer = async (gy) => { const k = await kostur({ derin: () => ({ status: 200, body: { ok: true, is: IS, durum: 'bitti', hiz: null, alici: null, anilma: null, yerel: { durum: 'OLCULDU', teyit: true, google_yorumlari: gy } } }) });
    try { await kadar(() => /Derin ölçüm/.test(k.yer()) && !/sürüyor/.test(k.yer()), 400); } catch (e) {} return k; };
  const bagla = (d, o = []) => { if (d.etiket === 'a') o.push(d); (d.children || []).forEach(c => bagla(c, o)); return o; };
  const kartlar = (d, o = []) => { if (d.etiket === 'blockquote') o.push(d); (d.children || []).forEach(c => kartlar(c, o)); return o; };
  // atıf yok ya da yanlış → bölüm yok
  assert.ok(!/Google yorumları/.test((await yer({ yorumlar: [yk(1)] })).yer()));
  assert.ok(!/Google yorumları/.test((await yer({ atif: 'Başka', yorumlar: [yk(1)] })).yer()));
  assert.ok(!/Google yorumları/.test((await yer({ atif: 'Google yorumlarından', yorumlar: [] })).yer()));
  // 5 kart gelir, 3 çizilir; atıf en üstte; yıldız, yazar, tarih, bağlantılar
  const k = await yer({ atif: 'Google yorumlarından', yorumlar: [1, 2, 3, 4, 5].map(i => yk(i)) });
  const t = k.yer(); const kok = k.reg['hn-derin-yer'];
  assert.match(t, /Google yorumları[\s\S]*Google yorumlarından/); assert.equal(kartlar(kok).length, 3); assert.ok(!/Yorum 4/.test(t));
  assert.match(t, /★★★★★/); assert.match(t, /Yazar 1/); assert.match(t, /2 ay önce/); assert.match(t, /Google Maps'te gör/);
  for (const a of bagla(kok)) { assert.equal(a.target, '_blank'); assert.equal(a.rel, 'noopener nofollow'); assert.match(a.href, /^https:\/\/www\.google\.com\//); }
  assert.equal(bagla(kok).filter(a => a.href === G).length, 3); assert.equal(bagla(kok).filter(a => a.href === M).length, 3);
  // kırpılmış yorumda «…devamı Google'da» bağlantısı, çevrilmişte not
  const kk = await yer({ atif: 'Google yorumlarından', yorumlar: [yk(1, { kisaltildi: true, cevrildi: true })] });
  assert.match(kk.yer(), /Yorum 1…/); assert.match(kk.yer(), /…devamı Google'da/); assert.match(kk.yer(), /Google tarafından çevrildi/);
  // XSS: script düz yazı, öğe üretilmez; javascript: bağlantılı kart çizilmez; yazar bağlantısı kötüyse yazar düz yazı
  const x = await yer({ atif: 'Google yorumlarından', yorumlar: [yk(1, { metin: '<script>alert(1)</script>', yazar: '<b>x</b>' }), yk(2, { harita: 'javascript:alert(1)' }), yk(3, { yazar_uri: 'javascript:alert(1)' }), yk(4, { harita: 'https://evil.example/' })] });
  assert.match(x.yer(), /<script>alert\(1\)<\/script>/); assert.ok(!x.kayit.etiketler.includes('script') && !x.kayit.etiketler.includes('b'));
  assert.ok(!/Yorum 2|Yorum 4/.test(x.yer()), 'güvensiz bağlantılı kart çizildi'); assert.match(x.yer(), /Yorum 3/);
  assert.ok(!bagla(x.reg['hn-derin-yer']).some(a => /javascript:|evil/.test(a.href)));
  assert.match(t, /Google Maps/); assert.match(t, /alaka sırasıyla verdiği yorumlardan metni olan ilk 3/);
  const imgler = (d, o = []) => { if (d.etiket === 'img') o.push(d); (d.children || []).forEach(c => imgler(c, o)); return o; };
  const im = imgler(kok); assert.equal(im.length, 3); for (const i of im) { assert.match(i.src, /^https:\/\/lh3\.googleusercontent\.com\//); assert.equal(i.referrerPolicy, 'no-referrer'); assert.ok(i.alt.startsWith('Yazar ')); assert.ok(i.width >= 24 && i.width <= 32); }
  const kt = await yer({ atif: 'Google yorumlarından', yorumlar: [yk(1, { yazar_foto: 'https://evil.example/a.png' }), yk(2, { yazar_foto: 'javascript:1' })] });
  assert.equal(imgler(kt.reg['hn-derin-yer']).length, 0); assert.match(kt.yer(), /Yorum 1/);
  // yasak sözler arayüz metninde yok
  assert.ok(!/robot|şef|istersen|dilersen|yapayım mı|düşünülmeli/i.test(k.yer()));
});

test('9 · site yolunda yapay zekâ bölümü (/api/isletme) istek başından 27,5 sn beklenir; sonuç ekranı beklemez, 15 sn çubuğu ayrı (Yetkili 30 Kas «25 saniye beklesin»)', async () => {
  const sureler = [];
  const k = await kostur({ sureler, isletme: () => new Promise(() => {}) });   // cevap hiç gelmez
  assert.equal(k.reg['hn-sonuc'].hidden, false, 'sonuç ekranı yapay zekâyı beklemeden açılmalı');
  await kadar(() => k.istekler.some((i) => i.u === '/api/isletme'));
  const kesme = sureler.filter((ms) => ms > 15000 && ms < 30000);   // 65000 derin ölçüm POST zamanlayıcısı, ayrı
  assert.ok(kesme.includes(27500), 'isletme kesme süresi istek başından 27,5 sn olmalı: ' + JSON.stringify(sureler));
  assert.ok(/var BUTCE_MS = 15000/.test(BETIK) && /gecen \/ BUTCE_MS/.test(BETIK), 'çubuk hâlâ 15 sn');
});

test('9b · düz ad yolunda (site değil) yapay zekâ 15 sn sözü içinde kesilir; 27,5 sn bekleme yalnız site yolunda', async () => {
  const sureler = [];
  const k = await kostur({ girdi: 'Gül Diş Kliniği', sureler, isletme: () => new Promise(() => {}) }).catch(() => null);
  const kesme = sureler.filter((ms) => ms > 1000 && ms < 30000 && ms !== 12000);
  assert.ok(kesme.length >= 1 && kesme.every((ms) => ms <= 15000), 'düz ad yolunda bekleme ≤15 sn olmalı: ' + JSON.stringify(sureler));
});

test('10 · yapay zekâ bölümü iç alanları basmaz (30 Kas canlı bulgu): farkındalık/sofistikasyon ve uyarılar ziyaretçiye görünmez', async () => {
  const ai = { ok: true, teshis: { is_tipi: { sektor: 'Diş polikliniği' }, farkindalik: 'Solution Aware', sofistikasyon: 'mekanizma kopyalandı',
    proje: { ad: 'Google Arama Reklamı', neden: 'yerel arama' }, teklif_15sn: { metin: 'Diş muayenesi arayanlara hızlı randevu.', ders: 'x' },
    uyarilar: [{ metin: 'Bu müşteri 30 günde $10.000 kâr getirme potansiyeli taşımıyorsa iyi bir başlangıç müşterisi değildir', ders: 'y' }] } };
  const k = await kostur({ isletme: () => ({ status: 200, body: ai }) });
  await kadar(() => /Diş polikliniği/.test(k.sonuc()));
  const t = k.sonuc();
  assert.match(t, /İşletme türü/); assert.match(t, /Önerilen ilk proje/); assert.match(t, /15 saniyelik teklif/);
  for (const yasak of ['Seni nasıl görüyor', 'Solution Aware', 'mekanizma kopyalandı', 'Dikkat', 'başlangıç müşterisi', '$10.000', 'kâr']) assert.ok(!t.includes(yasak), 'ziyaretçiye iç alan basıldı: ' + yasak);
});

test('10b · proje önerilmediğinde (oneri:false, iç eleme) «Önerilen ilk proje» satırı basılmaz', async () => {
  const ai = { ok: true, teshis: { is_tipi: { sektor: 'Kafe' }, proje: { no: 0, aday: 2, ad: 'Bugün proje önerilmez (Meta Reklamı → açılış sayfası için kabul şartı eksik)', neden: 'x', oneri: false },
    teklif_15sn: { metin: 'Kahve arayanlara sıcak karşılama.', ders: 'x' } } };
  const k = await kostur({ isletme: () => ({ status: 200, body: ai }) });
  await kadar(() => /Kafe/.test(k.sonuc()));
  const t = k.sonuc();
  assert.ok(!/Önerilen ilk proje/.test(t) && !/kabul şartı/.test(t) && !/proje önerilmez/.test(t), 'iç eleme satırı basıldı');
  assert.match(t, /15 saniyelik teklif/);
});

