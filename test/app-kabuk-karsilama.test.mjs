// /app kabuğu karşılama (aşama 4 · KİKS §EH · §ET2 · fiş 0952 EK 33): ilk girişte işletme kaydında arama için gereken üç alandan biri
// eksikse sohbet ekranında B8 karşılama cümlesi + tek ekranlık form. Kayıt eski uygulamanın ilk giriş akışıyla aynı (icp · city ·
// package_summary düz yazılır); sonra ilk arama komutu yazma kutusuna kurulur, GÖNDERİLMEZ. Girişsiz örnek kipte çıkmaz.
//   node --test test/app-kabuk-karsilama.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', VERI = 'assets/app-kabuk-veri.js', OTURUM = 'assets/app-oturum.js', KAR = 'assets/app-kabuk-karsilama.js', CLAUDE = 'assets/app-kabuk-claude.js';
const ESKI = '_arsiv/app-20261019/uygulama/index.html';
const fn = (s, ad) => { const i = s.indexOf('function ' + ad + '('); if (i < 0) return ''; const j = s.indexOf('\n  }\n', i); return s.slice(i, j < 0 ? undefined : j + 4); };

export function karsilamaIz({ h, m, c, veri }) {
  const s = [];
  if (!/<script src="\/assets\/app-kabuk-karsilama\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('karşılama betiği kabukta yok');
  const kk = fn(veri, 'karsilamaKaydet');
  if (!/if \(!SAHIP\) return Promise\.reject/.test(kk) || !/g\.icp = /.test(kk) || !/g\.city = /.test(kk) || !/g\.package_summary = /.test(kk) || /meta|credentials|business_name/.test(kk)) s.push('kayıt eski ilk giriş akışının üç alanı değil');
  if (!/return O\.iste\('owners\?id=eq\.' \+ SAHIP, g, 'PATCH'\);/.test(kk)) s.push('kayıt yalnız sahibin satırına değil');
  // komut gönderilmez: yazma kutusuna kurulur; gönderme çağrısı (requestSubmit · sor · K.sohbet) yok
  const kb = fn(c, 'karsilamaBak');
  if (!/y\.value = komut;/.test(kb) || /requestSubmit|sor\(|K\.sohbet/.test(kb + m)) s.push('ilk komut kendiliğinden gönderiliyor');
  if (/\blead\b|Lead/.test(fn(m, 'komut'))) s.push('komutta "lead" (§EC: müşteri)');
  if (!/if \(!o \|\| !v\.oturum\) return false;/.test(fn(m, 'gerekli'))) s.push('girişsiz/kayıtsızda karşılama çıkabilir');
  if (!/karsilamaBak\(v\);/.test(c)) s.push('karşılama girişli açılışa bağlı değil');
  return s;
}
const dosyalar = () => ({ h: oku(KABUK), m: oku(KAR), c: oku(CLAUDE), veri: oku(VERI) });

test('karşılama zinciri: üç alan eski akışla, sahibin satırına; komut kurulur gönderilmez; "müşteri" dili; girişsizde yok', () => {
  assert.deepEqual(karsilamaIz(dosyalar()), []);
});

test('kırmızı: meta yazımı · başkasının satırı · komut kendiliğinden gönderilir · "lead" · girişsizde çıkar · açılışa bağlı değil → RET', () => {
  const t = dosyalar();
  const R = [
    { veri: t.veri.replace("    if (a && String(a.ne || '').trim()) g.package_summary = String(a.ne).trim();", "    if (a && String(a.ne || '').trim()) g.meta = { ne: a.ne };") },
    { veri: t.veri.replace("return O.iste('owners?id=eq.' + SAHIP, g, 'PATCH');\n  }\n  function isletmeKaydet", "return O.iste('owners', g, 'PATCH');\n  }\n  function isletmeKaydet") },
    { c: t.c.replace("y.value = komut; y.dispatchEvent(new Event('input', { bubbles: true }));", "y.value = komut; y.dispatchEvent(new Event('input', { bubbles: true })); y.form.requestSubmit();") },
    { m: t.m.replace("' için 20 yeni müşteri ara. Onlara '", "' için 20 yeni lead ara. Onlara '") },
    { m: t.m.replace('if (!o || !v.oturum) return false;', 'if (!o) return true;') },
    { c: t.c.replace('{ ciz(v); karsilamaBak(v); }', '{ ciz(v); }') },
  ];
  for (const [i, d] of R.entries()) {
    const b = { ...t, ...d };
    assert.ok(Object.keys(d).some((k) => b[k] !== t[k]), `kırmızı ${i + 1} kurulamadı`);
    assert.ok(karsilamaIz(b).length >= 1, `kırmızı ${i + 1} yakalanmadı`);
  }
});

test('metinler: karşılama B8 (adaylar, ONAYSIZ) · form metinleri eski uygulamadan birebir', () => {
  const m = oku(KAR), e = oku(ESKI);
  assert.match(m, /var KARSILAMA = 'Merhaba, ben Recla\. İşini bir cümleyle anlat, oradan başlayalım\.';/);
  for (const t of ['Ne satıyorsun?', 'Örn: temizlik hizmeti', 'Kime satıyorsun?', 'Örn: kuaförler', 'Nerede?', 'Örn: Kadıköy', 'Aramaya başla',
    'Üçünü de doldur. Biri eksikse doğru yerde arayamam.', 'Sadece aramak için gereken üç şey. Gerisini sonra, iş üstünde sorarım.', 'Üç satır, sonra arıyorum', 'Tek adım']) {
    assert.ok(m.includes(t), 'kabukta yok: ' + t); assert.ok(e.includes(t), 'eski uygulamada yok: ' + t);
  }
});

// ── sanal ortam: gerçek karşılama modülü ──
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '', value: '', disabled: false, dinle: {}, type: '', name: '', placeholder: '',
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; } };
}
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];
function ortamK({ ls = new Map(), kaydet = () => Promise.resolve() } = {}) {
  const w = {}, depo = { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) };
  vm.runInNewContext(oku(KAR), { window: w, document: { createElement: oge }, localStorage: depo, Promise, String });
  const cagri = [];
  return { Y: w.RC_KABUK_KARSILAMA, ls, cagri, K: { karsilamaKaydet: (a) => { cagri.push(['kaydet', JSON.parse(JSON.stringify(a))]); return kaydet(a); } } };
}
const bekle = () => new Promise((r) => setImmediate(r));

test('gerekli: girişsiz/kayıtsız → yok · üç alan dolu → yok · biri eksik → var · bu kişi için tamamlandıysa → yok', () => {
  const o = ortamK({ ls: new Map([['recla.karsilama.u-2', '1']]) });
  assert.equal(o.Y.gerekli(null), false);
  assert.equal(o.Y.gerekli({ owner: null, oturum: { uid: 'u-1' } }), false);
  assert.equal(o.Y.gerekli({ owner: { ozet: 'a', tur: 'b', sehir: 'c' } }), false);
  assert.equal(o.Y.gerekli({ owner: { ozet: 'a', tur: 'b', sehir: 'c' }, oturum: { uid: 'u-1' } }), false);
  assert.equal(o.Y.gerekli({ owner: { ozet: 'a', tur: '', sehir: 'c' }, oturum: { uid: 'u-1' } }), true);
  assert.equal(o.Y.gerekli({ owner: { ozet: '', tur: '', sehir: '' }, oturum: { uid: 'u-2' } }), false);
  assert.equal(o.Y.komut({ ne: 'temizlik hizmeti', kim: 'kuaförler', nerede: 'Kadıköy' }), 'Kadıköy bölgesindeki kuaförler için 20 yeni müşteri ara. Onlara temizlik hizmeti satıyorum.');
});

test('form: eksikken düğme kapalı + ipucu; doldurup gönderince tek kayıt, işaret yazılır, komut kurulur; kayıt hatasında düğme açılır, komut yok', async () => {
  const o = ortamK(), kap = oge('div'), bitti = [];
  o.Y.Karsilama(kap, { owner: { ozet: 'temizlik hizmeti', tur: '', sehir: '' }, oturum: { uid: 'u-1' } }, { K: o.K, uid: 'u-1', bitti: (k) => bitti.push(k) });
  assert.ok(tumu(kap).some((x) => x.attrs['data-karsilama'] === ''));
  assert.match(kap.textContent, /Merhaba, ben Recla\./);
  const cta = tumu(kap).find((x) => x.attrs['data-karsilama-gonder'] === '');
  assert.equal(cta.disabled, true); assert.match(kap.textContent, /Üçünü de doldur/);
  const g = tumu(kap).filter((x) => x.tagName === 'input');
  assert.deepEqual(g.map((x) => x.value), ['temizlik hizmeti', '', '']);
  g[1].value = 'kuaförler'; g[1].dinle.input(); g[2].value = 'Kadıköy'; g[2].dinle.input();
  assert.equal(cta.disabled, false);
  const form = tumu(kap).find((x) => x.tagName === 'form');
  form.dinle.submit({ preventDefault() {}, stopImmediatePropagation() {} }); await bekle();
  assert.deepEqual(o.cagri, [['kaydet', { ne: 'temizlik hizmeti', kim: 'kuaförler', nerede: 'Kadıköy' }]]);
  assert.equal(o.ls.get('recla.karsilama.u-1'), '1');
  assert.deepEqual(bitti, ['Kadıköy bölgesindeki kuaförler için 20 yeni müşteri ara. Onlara temizlik hizmeti satıyorum.']);
  // kırmızı (önizleme ölçümü): başarıdan sonra form gizli sohbet ekranında kalmaz, geri dönünce eski form görünmez
  assert.equal(tumu(kap).some((x) => x.tagName === 'form' || x.attrs['data-karsilama'] === ''), false);
  // kırmızı: kayıt başarısız → işaret yok, komut yok, düğme yeniden açık
  const h = ortamK({ kaydet: () => Promise.reject(new Error('RLS')) }), k2 = oge('div'), b2 = [];
  h.Y.Karsilama(k2, { owner: { ozet: 'a b c', tur: 'xyz', sehir: 'ab' }, oturum: { uid: 'u-3' } }, { K: h.K, uid: 'u-3', bitti: (k) => b2.push(k) });
  tumu(k2).find((x) => x.tagName === 'form').dinle.submit({ preventDefault() {}, stopImmediatePropagation() {} }); await bekle(); await bekle();
  assert.deepEqual(b2, []); assert.equal(h.ls.get('recla.karsilama.u-3'), undefined);
  assert.equal(tumu(k2).find((x) => x.attrs['data-karsilama-gonder'] === '').disabled, false);
  assert.match(k2.textContent, /Kaydedilemedi: RLS/);
});

// ── sahte sunucu: gerçek veri katmanı ──
test('veri: karsilamaKaydet → sahibin satırına tek PATCH {icp, city, package_summary}; boş alan yazılmaz; oturumsuz istek 0', async () => {
  const kur = (oturumsuz) => {
    const istek = [], ls = new Map(oturumsuz ? [] : [['sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'j', expires_at: 4102444800, user: { id: 'u-0', email: '', user_metadata: {} } })]]);
    const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
    const cevap = (g, st = 200) => ({ ok: st < 400, status: st, headers: { get: () => null }, text: () => Promise.resolve(g == null ? '' : JSON.stringify(g)) });
    const fetch = (url, o = {}) => { const y = o.method || 'GET'; istek.push({ url, yontem: y, govde: o.body ? JSON.parse(o.body) : null });
      if (y !== 'GET') return Promise.resolve(cevap(null, 204));
      if (new URL(url).pathname.endsWith('/owners')) return Promise.resolve(cevap([{ id: 'own-1', business_name: 'Örnek İşletme', meta: {} }]));
      return Promise.resolve(cevap([])); };
    const window = {};
    const ctx = vm.createContext({ window, localStorage: depo(ls), sessionStorage: depo(new Map()), console: { warn() {}, log() {} }, Date,
      document: { documentElement: { setAttribute() {} } }, location: { pathname: '/app', search: '', hash: '', origin: 'https://recla.app', replace() {}, assign() {} },
      history: { replaceState() {} }, TextDecoder, AbortController, setTimeout, Promise, JSON, URL, Math, Object, fetch });
    vm.runInContext(oku(OTURUM), ctx); vm.runInContext(oku(VERI), ctx);
    return { R: window.RC_KABUK, istek };
  };
  const a = kur(false); await a.R.yukle();
  const once = a.istek.length;
  await a.R.karsilamaKaydet({ ne: ' temizlik ', kim: 'kuaförler', nerede: '' });
  const y = a.istek.slice(once);
  assert.equal(y.length, 1); assert.equal(y[0].yontem, 'PATCH'); assert.match(y[0].url, /\/owners\?id=eq\.own-1$/);
  assert.deepEqual(y[0].govde, { icp: 'kuaförler', package_summary: 'temizlik' });
  const b = kur(true);
  await assert.rejects(() => b.R.karsilamaKaydet({ ne: 'x', kim: 'y', nerede: 'z' }), /oturum yok/);
  assert.equal(b.istek.length, 0);
});
