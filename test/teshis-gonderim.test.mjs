// /teshis gönderimi (13 Eki 2026, fix/teshis-gonderim · şef e4f37a21 ACİL): #162'den beri canlı /teshis formu talebi sunucuya hiç göndermiyordu
// (_js/403ca9916e.js fetch kilidi "prototip: teşhis gönderimi kapalı" + assets/olcum-donusum.js window yakalayıcısı). 30 Kas 2026: /teshis artık
// tek alanlı 15 saniyelik huni (teshis/huni.js: adres → /api/tani-site → sonuç; telefon bırakma /api/teshis'e sonuçtaki eylem formundan gider).
// Aynı ölçütler yeni huninin öğelerine uygulanır (gevşetilmedi):
//   1 · /teshis'i yükleyen betiklerde kilit yok; huni betiği /api/tani-site'a gönderir; olcum-donusum formu yakalamaz; kilitli eski kopyayı yükleyen sayfa yok
//   2 · betik tarayıcısız koşturulur: ok:true → sonuç ekranı; 502 / ok'suz 200 → sonuç YOK, görünür hata, giriş ekranı açık; adres dışı girdide istek 0
//   2b · geçersiz girişte de preventDefault: adres çubuğuna GET ?site=… düşmez (form novalidate, action/method yok)
//   3 · KIRMIZI: main 1fbcfdaf'in betiği (eski form) aynı koşturmada sunucuya istek 0 iken teşekkür sayfasına geçer; geçersiz girişte GET'i engellemez
//   node --test test/teshis-gonderim.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const ONCE = '1fbcfdaf';

// (Yalnız 3. test) Eski formun gönderim betiğini sahte DOM'da koşturur. Dönüş: { istekler, gidilen, durum }
async function kosturEski(betik, { yanit = { status: 200, body: { ok: true, success: true } }, alan = {} } = {}) {
  const deger = { ad: 'Yerel Sınama', telefon: '0530 000 00 00', isletme: 'Sınama Kuaför', eposta: '', web: '', ...alan };
  const durum = { innerHTML: '', classList: { toggle() {} } }, dugme = { disabled: false };
  const kutu = (v) => ({ checked: !!v });
  const f = {
    ad: { value: deger.ad, focus() {} }, telefon: { value: deger.telefon, focus() {} }, isletme: { value: deger.isletme, focus() {} }, eposta: { value: deger.eposta, focus() {} },
    web: { value: deger.web }, iys_eposta: kutu(false),
    matches: (s) => s === 'form[data-teshis]', querySelector: (s) => (s === '[data-durum]' ? durum : dugme),
  };
  const dinle = {}, istekler = [], olay = { gidilen: null, engellendi: false };
  const pencere = {
    document: { addEventListener: (t, fn) => { (dinle[t] = dinle[t] || []).push(fn); }, documentElement: { lang: 'tr' }, querySelector: () => null },
    location: { href: 'https://recla.app/teshis', assign: (u) => { olay.gidilen = u; } },
    sessionStorage: { setItem() {}, getItem() { return null; } },
    setTimeout, clearTimeout, AbortController, JSON, Promise, Error, String,
  };
  pencere.window = pencere;
  pencere.fetch = (u, o) => { istekler.push({ u: String(u), govde: o && o.body ? JSON.parse(o.body) : null });
    return Promise.resolve({ ok: yanit.status < 300, status: yanit.status, json: () => Promise.resolve(yanit.body) }); };
  vm.runInNewContext(betik, pencere);
  const e = { target: f, preventDefault() { olay.engellendi = true; }, stopImmediatePropagation() {}, stopPropagation() {} };
  for (const fn of dinle.submit || []) fn(e);
  await new Promise((r) => setTimeout(r, 30));
  return { istekler, gidilen: olay.gidilen, durum: durum.innerHTML, dugme: dugme.disabled, engellendi: olay.engellendi };
}

// Huni betiğini (teshis/huni.js) sahte DOM'da koşturur. Dönüş: { istekler, hata, hataGorunur, ekran, sonuc, engellendi }
function mk(etiket) {
  const e = { etiket, children: [], attrs: {}, dinle: {}, className: '', _t: '', hidden: false, style: {}, value: '', disabled: false, tabIndex: 0 };
  Object.defineProperty(e, 'textContent', { get() { return e._t + e.children.map((c) => c.textContent).join(''); }, set(v) { e._t = String(v); e.children = []; } });
  Object.defineProperty(e, 'firstChild', { get() { return e.children[0] || null; } });
  Object.defineProperty(e, 'lastChild', { get() { return e.children[e.children.length - 1] || null; } });
  Object.assign(e, {
    appendChild(c) { e.children.push(c); return c; }, setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
    addEventListener(t, fn) { (e.dinle[t] = e.dinle[t] || []).push(fn); }, focus() {}, querySelector: () => mk('x'),
  });
  return e;
}
async function kostur(betik, { girdi = 'ornek.com', yanit = { status: 200, body: {} } } = {}) {
  const ID = {};
  for (const i of ['hn-gir', 'hn-izle', 'hn-sonuc', 'hn-form', 'hn-site', 'hn-hata', 'hn-izle-bas', 'hn-sn', 'hn-dolgu', 'hn-adimlar']) ID[i] = mk('x');
  ID['hn-hata'].hidden = true; ID['hn-izle'].hidden = true; ID['hn-sonuc'].hidden = true; ID['hn-site'].value = girdi;
  const istekler = []; let engellendi = false;
  const pencere = {
    document: { getElementById: (i) => ID[i] || null, createElement: mk, readyState: 'complete', documentElement: { lang: 'tr' } },
    location: { href: 'https://recla.app/teshis', pathname: '/teshis', search: '', origin: 'https://recla.app' },
    history: { replaceState() {} }, performance: { now: () => Date.now() },
    setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URLSearchParams, JSON, Promise, Error, String, Math, Array, Object, RegExp,
  };
  pencere.window = pencere; pencere.matchMedia = () => ({ matches: true });
  pencere.fetch = (u, o) => {
    istekler.push({ u: String(u), govde: o && o.body ? JSON.parse(o.body) : null });
    const y = String(u) === '/api/tani-site' ? yanit : { status: 200, body: { ok: false } };
    return Promise.resolve({ ok: y.status < 300, status: y.status, json: () => Promise.resolve(y.body) });
  };
  vm.runInNewContext(betik, pencere);
  const e = { preventDefault() { engellendi = true; } };
  for (const fn of ID['hn-form'].dinle.submit || []) fn(e);
  await new Promise((r) => setTimeout(r, 80));
  const ekran = ['gir', 'izle', 'sonuc'].filter((k) => !ID['hn-' + k].hidden);
  return { istekler, engellendi, ekran, hata: ID['hn-hata'].textContent, hataGorunur: !ID['hn-hata'].hidden, sonuc: ID['hn-sonuc'].textContent };
}
const TANI_OK = { status: 200, body: { ok: true, kimlik: { ad: 'Gül Diş' }, site: { kok: 'ornek.com', son_adres: 'https://ornek.com/' }, izler: [],
  bulgular: [{ kod: 'telefon', agirlik: 'yuksek', baslik: 'Seni arayacak numara görünmüyor', aciklama: 'Sitende dokununca arayan bir numara ya da WhatsApp yolu yok; alıcı sana kısa yoldan ulaşamıyor.', kanit: 'bulunamadı: tel:' }],
  tek_sey: { kod: 'telefon', baslik: 'Seni arayacak numara görünmüyor', neden: 'x' }, adimlar: [] } };

test('1 · kilit yok, huni betiği /api/tani-site\'a gönderir, ölçüm betiği formu yakalamaz', () => {
  const h = oku('teshis/index.html');
  assert.ok(h.includes('<script src="/teshis/huni.js" defer></script>'), 'huni betiği yüklenmiyor');
  const huni = oku('teshis/huni.js');
  assert.ok(huni.includes('"/api/tani-site"'), 'gönderim yok');
  const yuk = [...h.matchAll(/src="\/_js\/([0-9a-f]{10})\.js"/g)].map((m) => oku(`_js/${m[1]}.js`));
  for (const x of [huni, ...yuk, oku('assets/olcum.js'), oku('assets/olcum-donusum.js')]) assert.ok(!x.includes('gönderimi kapalı'), 'fetch kilidi duruyor');
  assert.ok(!/addEventListener\("submit"/.test(oku('assets/olcum-donusum.js')), 'olcum-donusum formu yakalıyor');
  const form = h.match(/<form class="hn-form"[^>]*>[\s\S]*?<\/form>/)[0];
  assert.ok(/\snovalidate\b/.test(form) && !/\saction=|\smethod=/.test(form), 'form action/method taşıyor: GET ile veri adres çubuğuna düşebilir');
  for (const s of ['index.html', 'calisan/index.html', 'geo/index.html', 'misyon/index.html', 'sss/index.html'])
    assert.ok(!oku(s).includes('/_js/403ca9916e.js'), s + ' kilitli eski kopyayı yüklüyor');
  assert.ok(huni.includes('"/api/teshis"') && huni.includes('iys_eposta'), 'sonuç ekranındaki telefon bırakma /api/teshis\'e gitmiyor');
});

test('2 · ok:true → sonuç ekranı; 502 / ok\'suz 200 → sonuç yok, görünür hata, giriş açık; adres dışı girdide istek 0', async () => {
  const b = oku('teshis/huni.js');
  const iyi = await kostur(b, { yanit: TANI_OK });
  assert.equal(iyi.istekler[0].u, '/api/tani-site'); assert.deepEqual(iyi.istekler[0].govde, { site: 'ornek.com' });
  assert.deepEqual(iyi.ekran, ['sonuc']);
  assert.match(iyi.sonuc, /Seni arayacak numara görünmüyor/); assert.match(iyi.sonuc, /Bunu Recla düzeltsin/); assert.match(iyi.sonuc, /Sonucu telefonuma gönder/);
  for (const yanit of [{ status: 502, body: { ok: false } }, { status: 200, body: {} }]) {
    const k = await kostur(b, { yanit });
    assert.deepEqual(k.ekran, ['gir'], 'hatada sonuç ya da bekleme ekranı açık kaldı'); assert.equal(k.hataGorunur, true); assert.match(k.hata, /teşhis çıkaramadım/);
    assert.equal(k.sonuc, '');
  }
  const sel = await kostur(b, { yanit: { status: 429, body: {} } });
  assert.match(sel.hata, /Çok sık denedin/);
  const bozuk = await kostur(b, { girdi: 'merhaba dünya' });
  assert.equal(bozuk.istekler.filter((i) => i.u === '/api/tani-site').length, 0, 'adres olmayan girdi site teşhisine gitti');
});

test('2b · geçersiz girişte de varsayılan gönderim engellenir: adres çubuğuna GET ?site=… düşmez', async () => {
  const b = oku('teshis/huni.js');
  for (const girdi of ['', 'ornek', 'a b.com', 'http://']) {
    const r = await kostur(b, { girdi, yanit: TANI_OK });
    assert.equal(r.engellendi, true, JSON.stringify(girdi) + ': varsayılan gönderim engellenmedi');
    assert.equal(r.istekler.filter((i) => i.u === '/api/tani-site').length, 0, JSON.stringify(girdi) + ': istek gitti');
    assert.equal(r.hataGorunur, true, JSON.stringify(girdi) + ': hata metni yok');
  }
});

test('3 · KIRMIZI: main\'in betiği sunucuya istek 0 iken teşekkür sayfasına geçer', async (t) => {
  let js;
  try {
    const h = execSync(`git -C "${KOK}" show ${ONCE}:teshis/index.html`, { maxBuffer: 1 << 26 }).toString();
    const oz = [...h.matchAll(/src="\/_js\/([0-9a-f]{10})\.js"/g)].map((m) => m[1]);
    js = oz.map((o) => execSync(`git -C "${KOK}" show ${ONCE}:_js/${o}.js`).toString()).find((x) => x.includes('form[data-teshis]'));
  } catch { t.skip('git geçmişi yok'); return; }
  assert.ok(js.includes('gönderimi kapalı'));
  const r = await kosturEski(js);
  assert.equal(r.istekler.length, 0, 'eski betik sunucuya istek attı');
  assert.equal(r.gidilen, '/tesekkur', 'eski betik teşekkür sayfasına geçmedi');
  const kisa = await kosturEski(js, { alan: { telefon: '0530' } });
  assert.equal(kisa.engellendi, false, 'eski betik geçersiz girişte varsayılan GET gönderimini engelliyordu');
});
