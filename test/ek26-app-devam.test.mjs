// TEK PLAN EK-26 (Alfa5 KD-12.3B): /teshis sonucunda tek eylem «Uygulamada devam et» → /app?site=…&kaynak=teshis;
// «Görüşme istiyorum» ikincil bağlantı /satin-al'a gider; /app karşılaması ?site= değerini doğrulayıp dolu açar ve teşhisi kendiliğinden başlatır.
//   node --test test/ek26-app-devam.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const bekle = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const tumu = (e) => [e, ...(e.children || []).flatMap(tumu)];

// ── huni: sonuç ekranındaki düğmeler ──
function mk(kayit, reg) {
  const e = { children: [], attrs: {}, dinle: {}, className: '', _t: '', _id: '', hidden: false, style: {}, value: '', disabled: false, href: '' };
  Object.defineProperty(e, 'textContent', { get() { return e._t + e.children.map((c) => c.textContent).join(''); }, set(v) { e._t = String(v); e.children = []; } });
  Object.defineProperty(e, 'id', { get() { return e._id; }, set(v) { e._id = String(v); reg[e._id] = e; } });
  Object.defineProperty(e, 'firstChild', { get() { return e.children[0] || null; } });
  Object.defineProperty(e, 'lastChild', { get() { return e.children[e.children.length - 1] || null; } });
  Object.assign(e, { appendChild(c) { e.children.push(c); return c; }, setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
    addEventListener(t, fn) { (e.dinle[t] = e.dinle[t] || []).push(fn); }, focus() {}, querySelector: () => mk(kayit, reg) });
  return e;
}
async function huni(tani) {
  const reg = {}, olaylar = [];
  for (const i of ['hn-gir', 'hn-izle', 'hn-sonuc', 'hn-form', 'hn-site', 'hn-hata', 'hn-izle-bas', 'hn-sn', 'hn-dolgu', 'hn-adimlar']) reg[i] = mk(0, reg);
  reg['hn-hata'].hidden = true; reg['hn-izle'].hidden = true; reg['hn-sonuc'].hidden = true; reg['hn-site'].value = 'bekirzade.com';
  const dok = { hidden: false, readyState: 'complete', documentElement: { lang: 'tr' }, getElementById: (i) => reg[i] || null, createElement: () => mk(0, reg), addEventListener() {} };
  const p = { document: dok, location: { href: 'https://recla.app/teshis', pathname: '/teshis', search: '', origin: 'https://recla.app' }, history: { replaceState() {} },
    performance: { now: () => Date.now() }, setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URLSearchParams, JSON, Promise, Error, String, Math, Array, Object, RegExp, encodeURIComponent, isFinite };
  p.window = p; p.matchMedia = () => ({ matches: true }); p.rcOlcum = (ad, o) => olaylar.push([ad, o.tur]);
  p.fetch = (u) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(String(u) === '/api/tani-site' ? tani : { ok: false }) });
  vm.runInNewContext(oku('teshis/huni.js'), p);
  for (const fn of reg['hn-form'].dinle.submit || []) fn({ preventDefault() {} });
  const t0 = Date.now(); while (reg['hn-sonuc'].hidden && Date.now() - t0 < 3000) await bekle(5);
  return { reg, olaylar, bag: () => tumu(reg['hn-sonuc']).filter((x) => x.href) };
}
const TANI = { ok: true, kimlik: { ad: 'Bekirzade' }, site: { kok: 'bekirzade.com', son_adres: 'https://bekirzade.com/' }, izler: [],
  bulgular: [{ kod: 'telefon', agirlik: 'yuksek', baslik: 'Telefon görünmüyor' }], tek_sey: { kod: 'telefon', baslik: 'Telefon görünmüyor', neden: 'x' }, adimlar: [] };

test('huni: birincil düğme «Uygulamada devam et» → /app?site&kaynak&sorun; ikincil «Görüşme istiyorum» → /satin-al aynı parametreler; ölçüm olayları', async () => {
  const h = await huni(TANI), b = h.bag();
  const bir = b.find((x) => x.textContent === 'Uygulamada devam et'), iki = b.find((x) => x.textContent === 'Görüşme istiyorum');
  assert.equal(bir.href, '/app?site=bekirzade.com&kaynak=teshis&sorun=telefon');
  assert.equal(iki.href, '/satin-al?site=bekirzade.com&kaynak=teshis&sorun=telefon');
  assert.ok(!b.some((x) => x.textContent === 'Bunu Recla düzeltsin'), 'eski birincil metin kalktı');
  assert.ok(h.reg['hn-sonuc'].textContent.indexOf('Uygulamada devam et') < h.reg['hn-sonuc'].textContent.indexOf('Görüşme istiyorum'));
  bir.dinle.click[0](); iki.dinle.click[0]();
  assert.deepEqual(h.olaylar.filter((o) => /_tik$/.test(o[0])).map((o) => o[0]), ['app_devam_tik', 'satin_al_tik']);
  assert.match(h.reg['hn-sonuc'].textContent, /Sonucu telefonuma gönder/, 'telefon formu yerinde');
});

test('huni: sorun kodu geçersizse parametre eklenmez', async () => {
  const h = await huni({ ...TANI, tek_sey: { kod: 'KÖTÜ&x=1', baslik: 'a', neden: 'b' } });
  assert.equal(h.bag().find((x) => x.textContent === 'Uygulamada devam et').href, '/app?site=bekirzade.com&kaynak=teshis');
});

test('huni: görünür metinde yasak kelime yok', () => {
  const k = oku('teshis/huni.js').match(/"(Uygulamada devam et|Görüşme istiyorum)"/g).join(' ');
  assert.doesNotMatch(k, /müşteri|robot|şef|istersen|dilersen|yapayım mı|düşünülmeli/i);
});

// ── /app karşılaması ──
function oge(t) {
  return { tagName: t, children: [], attrs: {}, className: '', _m: '', value: '', disabled: false, dinle: {}, type: '', name: '', placeholder: '',
    get textContent() { return this._m + this.children.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = String(v); this.children = []; },
    appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
    addEventListener(tur, f) { this.dinle[tur] = f; } };
}
function kar(search, ls = new Map()) {
  const w = { rcOlcum: (ad, o) => olaylar.push([ad, o.tur]) }, olaylar = [];
  vm.runInNewContext(oku('assets/app-kabuk-karsilama.js'), { window: w, document: { createElement: oge }, location: { search, pathname: '/app' }, URLSearchParams,
    localStorage: { getItem: (k) => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: (k) => ls.delete(k) }, Date, JSON, encodeURIComponent, Promise, String });
  return { Y: w.RC_KABUK_KARSILAMA, olaylar };
}
test('/app ?site= doğrulama: yalnız [a-z0-9.-], ≤253, nokta içerir; geçersiz sessizce yok sayılır', () => {
  const s = (q) => kar(q).Y.urlSite();
  assert.equal(s('?site=bekirzade.com&kaynak=teshis'), 'bekirzade.com');
  assert.equal(s('?site=BekirZade.com'), 'bekirzade.com');
  for (const q of ['', '?site=', '?site=localhost', '?site=a b.com', '?site=a.com/yol', '?site=https://a.com', '?site=a.com%3Cx%3E', '?site=a_b.com', '?site=-a.com', '?site=a..com', '?site=' + 'a'.repeat(250) + '.com'])
    assert.equal(s(q), '', q);
});
test('/app karşılama: ?site= varsa alan dolu gelir, kayıt ve teşhis kendiliğinden başlar; olay yazılır', async () => {
  const { Y, olaylar } = kar('?site=bekirzade.com&kaynak=teshis'), kap = oge('div'), kayit = [], devam = [];
  Y.Karsilama(kap, { owner: { site: '' }, oturum: { uid: 'u-1' } }, { K: { karsilamaKaydet: (a) => { kayit.push(a.site); return Promise.resolve(); } }, uid: 'u-1',
    teshis: (k, site, d) => devam.push(site), bitti() {} });
  assert.equal(tumu(kap).find((x) => x.tagName === 'input').value, 'bekirzade.com');
  await bekle(5);
  assert.deepEqual(kayit, ['https://bekirzade.com']); assert.deepEqual(devam, ['https://bekirzade.com']);
  assert.deepEqual(olaylar, [['app_devam_acildi', 'teshis']]);
});
test('/app karşılama: geçersiz ?site= → alan boş, kendiliğinden başlamaz; ?site= yok → eski akış', async () => {
  for (const q of ['?site=a b.com&kaynak=teshis', '']) {
    const { Y } = kar(q), kap = oge('div'), kayit = [];
    Y.Karsilama(kap, { owner: { site: '' }, oturum: { uid: 'u-1' } }, { K: { karsilamaKaydet: (a) => { kayit.push(a); return Promise.resolve(); } }, uid: 'u-1', bitti() {} });
    await bekle(5);
    assert.equal(tumu(kap).find((x) => x.tagName === 'input').value, ''); assert.deepEqual(kayit, []);
    assert.equal(tumu(kap).find((x) => x.attrs['data-karsilama-gonder'] === '').disabled, true);
  }
});

const KARSI = (Y, kayit, devam) => { const kap = oge('div'); Y.Karsilama(kap, { owner: { site: '' }, oturum: { uid: 'u-1' } }, { K: { karsilamaKaydet: (a) => { kayit.push(a.site); return Promise.resolve(); } }, uid: 'u-1', teshis: (k, site) => devam.push(site), bitti() {} }); return kap; };
test('/app girişsiz açılış: ?site= saklanır; girişten dönüşte (sorgu düşmüş /app) alan dolu gelir ve teşhis başlar', async () => {
  const ls = new Map(); kar('?site=bekirzade.com&kaynak=teshis', ls);
  const { Y } = kar('', ls), kayit = [], devam = [], kap = KARSI(Y, kayit, devam);
  assert.equal(tumu(kap).find((x) => x.tagName === 'input').value, 'bekirzade.com');
  await bekle(5); assert.deepEqual(devam, ['https://bekirzade.com']);
  assert.equal(ls.has('recla.teshis_bekleyen'), false, 'kullanılınca silinir');
});
test('/app saklanan site: 1 saat sonra geçersiz; geçersiz değer saklanmaz', () => {
  const ls = new Map(); kar('?site=a b.com&kaynak=teshis', ls); assert.equal(ls.size, 0);
  ls.set('recla.teshis_bekleyen', JSON.stringify({ site: 'bekirzade.com', kaynak: true, t: Date.now() - 3700000 }));
  assert.equal(kar('', ls).Y.gelen(), null);
});
test('/app kaynak=teshis yoksa: alan dolu gelir ama kendiliğinden kayıt yazılmaz (kullanıcı eylemi şart)', async () => {
  const { Y } = kar('?site=baskasi.com'), kayit = [], devam = [], kap = KARSI(Y, kayit, devam);
  await bekle(5);
  assert.equal(tumu(kap).find((x) => x.tagName === 'input').value, 'baskasi.com');
  assert.deepEqual(kayit, []); assert.deepEqual(devam, []);
});
