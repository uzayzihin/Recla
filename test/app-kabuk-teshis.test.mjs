// /app kabuğu · hesap içi site teşhisi (recla-bilinc#833): karşılamada adres kaydedilince sitedeki /teshis hunisiyle aynı uç
// (POST /api/tani-site) hesabın içinde çağrılır; ilerleme (15 sn sayaç + adım listesi) → üç kart; sonuç owners.meta.site_teshis'e saklanır.
// Uç henüz dev'de değil: sözleşmeye göre sahte yanıtla sınanır.
//   node --test test/app-kabuk-teshis.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const TES = 'assets/app-kabuk-teshis.js', KAR = 'assets/app-kabuk-karsilama.js', CLAUDE = 'assets/app-kabuk-claude.js', VERI = 'assets/app-kabuk-veri.js', KABUK = 'app/index.html';

// ── sanal DOM ──
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '', value: '', disabled: false, dinle: {}, type: '', name: '', href: '', target: '', rel: '',
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; } };
}
const metinDugum = (m) => ({ tagName: '#text', children: [], attrs: {}, get textContent() { return m; } });
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
const bul = (k, f) => tumu(k).find(f);
const bekle = () => new Promise((r) => setImmediate(r));

function ortam() {
  const w = {}, saatler = [];
  vm.runInNewContext(oku(TES), { window: w, document: { createElement: oge, createTextNode: metinDugum }, Promise, String, JSON, Date, Number, Math, Object, Array, setTimeout, clearTimeout, setInterval, clearInterval, AbortController });
  const saat = { kur: (f) => { saatler.push(f); return saatler.length; }, temizle: (i) => { saatler[i - 1] = null; } };
  return { T: w.RC_KABUK_TESHIS, saat, tikla: (n = 1) => { for (let i = 0; i < n; i++) saatler.forEach((f) => f && f()); }, saatler };
}
const KOTU = '<img src=x onerror=alert(1)>';
const YANIT = {
  ok: true, site: { son_adres: 'https://firmam.com/', https: true, sure_ms: 1840 },
  kimlik: { ad: 'Firmam ' + KOTU, sehir: 'İstanbul', telefonlar: ['+902120000000'], epostalar: ['info@firmam.com'] },
  izler: [{ platform: 'Instagram', url: 'https://instagram.com/firmam', nereden: 'alt bilgi' }, { platform: 'Kötü', url: 'javascript:alert(1)', nereden: 'üst' }],
  teknik: { baslik: 'Firmam' },
  bulgular: [
    { kod: 'iletisim_yok', agirlik: 'orta', baslik: 'İletişim formu yok', aciklama: 'Ziyaretçi soru soramıyor.', kanit: 'form etiketi 0' },
    { kod: 'wa_yok', agirlik: 'yuksek', baslik: 'WhatsApp düğmesi yok', aciklama: 'Telefondan gelen yazamıyor.', kanit: { aranan: 'wa.me', bulunan: 0 } },
  ],
  tek_sey: { kod: 'wa_yok', baslik: 'WhatsApp düğmesi ekle', neden: 'Gelenlerin çoğu telefondan geliyor.' },
  adimlar: [{ ad: 'getir', ms: 900 }],
};
const sahte = (st, g) => { const cagri = []; return { cagri, f: (u, o) => { cagri.push([u, o]); return Promise.resolve({ ok: st < 400, status: st, json: () => (g === undefined ? Promise.reject(new Error('json')) : Promise.resolve(g)) }); } }; };

test('istek: POST /api/tani-site {"site"} · JSON başlığı; başarıda sonuç, 400/422/429 sunucunun mesajı, ağ hatası kendi mesajı; hiçbir zaman reddedilmez', async () => {
  const { T } = ortam();
  const s = sahte(200, YANIT); const r = await T.iste('https://firmam.com', s.f);
  assert.equal(s.cagri.length, 1); assert.equal(s.cagri[0][0], '/api/tani-site'); assert.equal(s.cagri[0][1].method, 'POST');
  assert.equal(s.cagri[0][1].headers['Content-Type'], 'application/json'); assert.deepEqual(JSON.parse(s.cagri[0][1].body), { site: 'https://firmam.com' });
  assert.equal(r.ok, true); assert.equal(r.sonuc.tek_sey.kod, 'wa_yok');
  for (const st of [400, 422, 429]) {
    const h = await T.iste('x.com', sahte(st, { ok: false, hata: 'h', mesaj: 'Sunucu: ' + st }).f);
    assert.deepEqual({ ok: h.ok, durum: h.durum, mesaj: h.mesaj }, { ok: false, durum: st, mesaj: 'Sunucu: ' + st });
  }
  const b = await T.iste('x.com', sahte(429, undefined).f); assert.equal(b.mesaj, T.METIN.hata[429]);
  const c = await T.iste('x.com', sahte(500, { ok: false }).f); assert.equal(c.durum, 'bilinmez');
  const ag = await T.iste('x.com', () => Promise.reject(new TypeError('Failed to fetch'))); assert.equal(ag.durum, 'ag');
  const ok200 = await T.iste('x.com', sahte(200, { ok: false, mesaj: 'olmadı' }).f); assert.equal(ok200.ok, false, '200 ama ok:false başarı sayılmaz');
  // uçtaki yeni kodlar: 500 ic_hata ve 422 erisim_engelli · sayfa_yok · html_degil · ulasilamadi → sunucunun düz Türkçe mesajı aynen
  const ic = await T.iste('x.com', sahte(500, { ok: false, hata: 'ic_hata', mesaj: 'Teşhis şu an yapılamadı, biraz sonra yeniden dene.' }).f);
  assert.equal(ic.mesaj, 'Teşhis şu an yapılamadı, biraz sonra yeniden dene.');
  for (const h of ['erisim_engelli', 'sayfa_yok', 'html_degil', 'ulasilamadi']) {
    const x = await T.iste('x.com', sahte(422, { ok: false, hata: h, mesaj: 'Mesaj ' + h + '.' }).f);
    assert.deepEqual({ durum: x.durum, mesaj: x.mesaj }, { durum: 422, mesaj: 'Mesaj ' + h + '.' });
  }
  const bos = await T.iste('x.com', sahte(500, { ok: false, hata: 'ic_hata', mesaj: '  ' }).f); assert.equal(bos.mesaj, T.METIN.hata.bilinmez);
});

test('ilerleme: 15 sn sayaç geri sayar, adımlar sırayla ilerler; yanıtla üç kart: tek şey · nereden kaçıyor (kanıtlı, ağırlığa göre) · dijital izler; sonuç saklanır; «Devam et» komutu kurar', async () => {
  const { T, saat, tikla } = ortam();
  const kap = oge('div'), kayit = [], devam = [];
  let coz; const f = () => new Promise((r) => { coz = r; });
  const p = T.Teshis(kap, 'https://firmam.com', { fetch: f, saat, kaydet: (o) => { kayit.push(o); return Promise.resolve(); }, devam: () => devam.push(1) });
  const sayac = bul(kap, (x) => x.attrs['data-teshis-sayac'] === '');
  assert.equal(sayac.textContent, '15 sn');
  const adim = () => tumu(kap).filter((x) => x.attrs['data-teshis-adim'] != null).map((x) => x.attrs['data-durum']);
  assert.equal(adim().length, T.ADIMLAR.length); assert.equal(adim()[0], 'suruyor'); assert.ok(adim().slice(1).every((x) => x === 'bekliyor'));
  tikla(5); assert.equal(sayac.textContent, '10 sn'); assert.equal(adim()[0], 'tamam'); assert.ok(adim().includes('suruyor'));
  tikla(10); assert.equal(sayac.textContent, 'Az kaldı'); assert.equal(adim().at(-1), 'suruyor', 'son adım yanıt gelene dek sürer');
  coz({ ok: true, status: 200, json: () => Promise.resolve(YANIT) }); await p; await bekle();
  const kartlar = tumu(kap).filter((x) => x.attrs['data-teshis-kart']).map((x) => x.attrs['data-teshis-kart']);
  assert.deepEqual(kartlar, ['tek', 'kacak', 'iz']);
  const t = kap.textContent;
  for (const m of ['İlk düzeltilecek tek şey', 'WhatsApp düğmesi ekle', 'Nereden kaçıyor', 'Dijital izlerin', 'Kanıt', 'form etiketi 0', 'wa.me · 0', 'instagram.com/firmam', 'Bulunduğu yer: alt bilgi', 'İstanbul', 'info@firmam.com', '1,8 sn'])
    assert.ok(t.includes(m), 'yok: ' + m);
  const bulgu = tumu(kap).filter((x) => x.className === 'a-teshis-bulgu').map((x) => x.attrs['data-kod']);
  assert.deepEqual(bulgu, ['wa_yok', 'iletisim_yok'], 'ağırlığa göre sıralı değil');
  // güvenlik: javascript: bağlantı açılmaz; siteden gelen HTML düz metin
  const a = tumu(kap).filter((x) => x.tagName === 'a');
  assert.equal(a.length, 1); assert.equal(a[0].href, 'https://instagram.com/firmam'); assert.equal(a[0].rel, 'noopener noreferrer nofollow');
  assert.ok(t.includes(KOTU), 'kötü metin düz metin olarak basılmalı');
  // saklama + devam
  assert.equal(kayit.length, 1); assert.equal(kayit[0].site, 'https://firmam.com/'); assert.equal(kayit[0].tek_sey.kod, 'wa_yok'); assert.ok(kayit[0].zaman);
  assert.equal(bul(kap, (x) => x.attrs['data-teshis-kayit'] != null).attrs['data-teshis-kayit'], 'tamam');
  bul(kap, (x) => x.attrs['data-teshis-devam'] === '').dinle.click(); assert.deepEqual(devam, [1]);
});

test('hata: sunucunun mesajı durum satırında, «Yeniden dene» aynı adresle yeniden ister, «Devam et» yine açık; saklama 0 · saklama hatası sonucu silmez', async () => {
  const { T, saat } = ortam();
  const kap = oge('div'), kayit = [];
  const s = sahte(422, { ok: false, hata: 'icerik_yok', mesaj: 'Sayfada okunacak metin yok.' });
  await T.Teshis(kap, 'https://bos.com', { fetch: s.f, saat, kaydet: (o) => { kayit.push(o); return Promise.resolve(); }, devam: () => {} });
  assert.match(kap.textContent, /Sayfada okunacak metin yok\./); assert.equal(kayit.length, 0);
  assert.ok(bul(kap, (x) => x.attrs['data-teshis-devam'] === ''));
  bul(kap, (x) => x.attrs['data-teshis-yeniden'] === '').dinle.click(); await bekle(); await bekle();
  assert.equal(s.cagri.length, 2); assert.deepEqual(JSON.parse(s.cagri[1][1].body), { site: 'https://bos.com' });
  const k2 = oge('div');
  await T.Teshis(k2, 'https://firmam.com', { fetch: sahte(200, YANIT).f, saat, kaydet: () => Promise.reject(new Error('RLS')) });
  assert.ok(tumu(k2).some((x) => x.attrs['data-teshis-kart'] === 'tek'));
  assert.equal(bul(k2, (x) => x.attrs['data-teshis-kayit'] != null).attrs['data-teshis-kayit'], 'hata');
  assert.match(k2.textContent, /kaydedilemedi/);
});

test('panel: kayıtlı sonuç varsa üç kart + «Yeniden teşhis et»; yoksa tek alan kayıtlı adresle dolu, geçersiz adreste düğme kapalı', async () => {
  const { T, saat } = ortam();
  const oz = T.ozet(YANIT, Date.UTC(2026, 10, 30, 9, 0));
  const k = oge('div'); T.Panel(k, { owner: { site: 'https://firmam.com', teshis: oz } }, {});
  assert.deepEqual(tumu(k).filter((x) => x.attrs['data-teshis-kart']).map((x) => x.attrs['data-teshis-kart']), ['tek', 'kacak', 'iz']);
  assert.match(k.textContent, /Son teşhis: 30 Kasım/); assert.ok(bul(k, (x) => x.attrs['data-teshis-tekrar'] === ''));
  const k2 = oge('div'), s = sahte(200, YANIT), adres = (t) => (/\./.test(t) ? 'https://' + String(t).replace(/^https?:\/\//, '') : '');
  T.Panel(k2, { owner: { site: 'https://firmam.com', teshis: null } }, { fetch: s.f, adres });
  const i = bul(k2, (x) => x.tagName === 'input'); const cta = bul(k2, (x) => x.attrs['data-teshis-baslat'] === '');
  assert.equal(i.value, 'https://firmam.com'); assert.equal(cta.disabled, false);
  i.value = 'firma'; i.dinle.input(); assert.equal(cta.disabled, true);
  i.value = 'firmam.com'; i.dinle.input();
  bul(k2, (x) => x.tagName === 'form').dinle.submit({ preventDefault() {} }); await bekle(); await bekle();
  assert.equal(s.cagri.length, 1); assert.ok(tumu(k2).some((x) => x.attrs['data-teshis-kart'] === 'iz'));
  void saat;
});

test('ozet: saklanan biçim sınırlı (bulgu ≤10, iz ≤20, telefon/e-posta ≤5) ve yalnız basılan alanlar; ham teknik ve adimlar saklanmaz', () => {
  const { T } = ortam();
  const cok = { ...YANIT, bulgular: Array.from({ length: 30 }, (_, i) => ({ kod: 'b' + i, agirlik: i === 29 ? 'yuksek' : i % 2 ? 'orta' : 'dusuk', baslik: 'B' + i })), izler: Array.from({ length: 40 }, (_, i) => ({ platform: 'p', url: 'https://x.com/' + i })) };
  const o = T.ozet(cok, 0);
  assert.equal(o.bulgular.length, 10); assert.equal(o.bulgular[0].kod, 'b29'); assert.equal(o.izler.length, 20);
  // ağırlık metin olarak saklanır (0'a düşmez); sıralama yuksek > orta > dusuk, eşitte uçtaki sıra korunur
  assert.equal(o.bulgular[0].agirlik, 'yuksek'); assert.ok(o.bulgular.slice(1).every((b) => b.agirlik === 'orta'));
  assert.deepEqual(o.bulgular.slice(1, 4).map((b) => b.kod), ['b1', 'b3', 'b5']);
  assert.deepEqual(['yuksek', 'orta', 'dusuk', 'YUKSEK', '', null, 5].map(T.agirlik), [3, 2, 1, 3, 0, 0, 0]);
  const k = T.ozet(YANIT, 0); assert.deepEqual(k.bulgular.map((b) => [b.kod, b.agirlik]), [['wa_yok', 'yuksek'], ['iletisim_yok', 'orta']]);
  assert.deepEqual(Object.keys(o).sort(), ['bulgular', 'izler', 'kimlik', 'site', 'sure_ms', 'tek_sey', 'zaman']);
  assert.ok(JSON.stringify(o).length < 20000);
});

test('görünür metin: Türkçe, "robot" · "şef" · "istersen" · "alıcı" yok; innerHTML yok', () => {
  const m = oku(TES);
  const gorunur = (m.match(/'[^'\n]*'/g) || []).join(' ');
  for (const y of [/robot/i, /şef/i, /istersen/i, /alıcı/i]) assert.doesNotMatch(gorunur, y, String(y));
  assert.doesNotMatch(m, /innerHTML|insertAdjacentHTML|outerHTML/);
  const c = oku(CLAUDE); const tb = c.slice(c.indexOf('function teshisBak('), c.indexOf('/* ── açılış ── */'));
  assert.ok(tb.length > 50); assert.doesNotMatch(tb, /robot|şef|istersen|alıcı|innerHTML/i);
});

// zincir: karşılama → teşhis → «Devam et» → ilk komut; kabuk betiği yüklü; veri katmanı meta.site_teshis'e yazar ve okur
export function teshisIz({ h, k, c, veri }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-karsilama\.js" defer><\/script>\n<script src="\/assets\/app-kabuk-teshis\.js" defer><\/script>/.test(h)) s.push('teşhis betiği kabukta yok');
  if (!/if \(sec\.teshis\) sec\.teshis\(kap, k\.site, function \(\) \{ sec\.bitti\(komut\(k\)\); \}\); else sec\.bitti\(komut\(k\)\);/.test(k)) s.push('karşılama teşhise bağlı değil');
  if (!/T\.Teshis\(kap, site, \{ kaydet: K\.teshisKaydet, devam: devam \}\)/.test(c)) s.push('kabuk karşılamaya teşhisi vermiyor');
  if (!/if \(v && v\.owner\) teshisBak\(v\);/.test(c)) s.push('hesap ekranı açılışa bağlı değil');
  if (!/teshis:meta->site_teshis/.test(veri) || !/m\.site_teshis = oz;/.test(veri) || !/teshisKaydet: teshisKaydet/.test(veri)) s.push('saklama/okuma yok');
  if (!/m\.site_teshis = oz;\n      return O\.iste\('owners\?id=eq\.' \+ SAHIP, \{ meta: m \}, 'PATCH'\);/.test(veri)) s.push('saklama yalnız sahibin satırına değil');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), k: oku(KAR), c: oku(CLAUDE), veri: oku(VERI) });
test('zincir: karşılama → teşhis → devam; kabukta betik; sahibin meta.site_teshis satırı · kırmızı 5/5', () => {
  const t = dosyalar(); assert.deepEqual(teshisIz(t), []);
  const R = [
    { h: t.h.replace('<script src="/assets/app-kabuk-teshis.js" defer></script>\n', '') },
    { k: t.k.replace('if (sec.teshis) sec.teshis(kap, k.site, function () { sec.bitti(komut(k)); }); else sec.bitti(komut(k));', 'sec.bitti(komut(k));') },
    { c: t.c.replace('T.Teshis(kap, site, { kaydet: K.teshisKaydet, devam: devam })', 'devam()') },
    { c: t.c.replace('if (v && v.owner) teshisBak(v); ', '') },
    { veri: t.veri.replace('m.site_teshis = oz;', 'm = { site_teshis: oz };') },
  ];
  for (const [i, d] of R.entries()) { const b = { ...t, ...d }; assert.ok(Object.keys(d).some((x) => b[x] !== t[x]), `kırmızı ${i + 1} kurulamadı`); assert.ok(teshisIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`); }
});

test('karşılama: kayıttan sonra sec.teshis varsa komut hemen kurulmaz, teşhisin «Devam et»iyle kurulur', async () => {
  const w = {}, ls = new Map();
  vm.runInNewContext(oku(KAR), { window: w, document: { createElement: oge }, localStorage: { getItem: (x) => ls.get(x) ?? null, setItem: (x, v) => ls.set(x, v) }, Promise, String });
  const Y = w.RC_KABUK_KARSILAMA, kap = oge('div'), bitti = [], ts = [];
  Y.Karsilama(kap, { owner: { site: '' }, oturum: { uid: 'u-1' } }, { K: { karsilamaKaydet: () => Promise.resolve() }, uid: 'u-1', bitti: (x) => bitti.push(x), teshis: (k, site, devam) => ts.push([site, devam]) });
  const i = bul(kap, (x) => x.tagName === 'input'); i.value = 'firmam.com'; i.dinle.input();
  bul(kap, (x) => x.tagName === 'form').dinle.submit({ preventDefault() {}, stopImmediatePropagation() {} }); await bekle();
  assert.equal(ts.length, 1); assert.equal(ts[0][0], 'https://firmam.com'); assert.deepEqual(bitti, []);
  ts[0][1](); assert.equal(bitti.length, 1); assert.match(bitti[0], /^Web sitem: https:\/\/firmam\.com\./);
});

test('veri: teshisKaydet → meta okunur, sahibin satırına tek PATCH (öteki anahtarlar korunur); yukle owner.teshis\'i okur; oturumsuz istek 0', async () => {
  const kur = (oturumsuz) => {
    const istek = [], ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'j', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
    const depo = (m) => ({ getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => m.set(x, String(v)), removeItem: (x) => m.delete(x) });
    const cevap = (g, st = 200) => ({ ok: st < 400, status: st, headers: { get: () => null }, text: () => Promise.resolve(g == null ? '' : JSON.stringify(g)) });
    const fetch = (url, o = {}) => { const y = o.method || 'GET'; istek.push({ url, yontem: y, govde: o.body ? JSON.parse(o.body) : null });
      if (y !== 'GET') return Promise.resolve(cevap(null, 204));
      if (new URL(url).pathname.endsWith('/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek', site: 'https://firmam.com', teshis: { zaman: '2026-11-30T09:00:00Z', site: 'https://firmam.com/' }, meta: { website: 'https://firmam.com' } }]));
      return Promise.resolve(cevap([])); };
    const window = {};
    const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, Date,
      document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: '', origin: 'https://recla.app', replace() {}, assign() {} },
      history: { replaceState() {} }, TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, Object, fetch });
    vm.runInContext(oku('assets/app-oturum.js'), ctx); vm.runInContext(oku(VERI), ctx);
    return { R: window.RC_KABUK, istek };
  };
  const a = kur(false); const v = await a.R.yukle();
  assert.equal(v.owner.teshis.site, 'https://firmam.com/');
  assert.match(decodeURIComponent(a.istek[0].url), /teshis:meta->site_teshis/);
  const once = a.istek.length, oz = { zaman: '2026-11-30T10:00:00Z', site: 'https://firmam.com/', bulgular: [], izler: [], kimlik: {}, tek_sey: null };
  await a.R.teshisKaydet(oz);
  const y = a.istek.slice(once).filter((x) => x.yontem !== 'GET');
  assert.equal(y.length, 1); assert.match(y[0].url, /\/owners\?id=eq\.own-1$/);
  assert.deepEqual(y[0].govde, { meta: { website: 'https://firmam.com', site_teshis: oz } });
  await assert.rejects(() => a.R.teshisKaydet(null), /boş/);
  const b = kur(true); await assert.rejects(() => b.R.teshisKaydet(oz), /oturum yok/); assert.equal(b.istek.length, 0);
});
