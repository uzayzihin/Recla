// /teshis formu gerçek gönderim (13 Eki 2026, fix/teshis-gonderim · şef e4f37a21 ACİL): #162'den beri canlı /teshis formu talebi /api/teshis'e
// hiç göndermiyordu (_js/403ca9916e.js fetch kilidi "prototip: teşhis gönderimi kapalı" + assets/olcum-donusum.js window yakalayıcısı) ve
// ziyaretçiye "Teşhis isteğin alındı" sayfası açılıyordu. Bu dal yalnız gönderimi onarır (site alanı, CTA, düğme metni #173'te).
//   1 · /teshis'i yükleyen betiklerde kilit yok; form betiği /api/teshis'e gönderir; olcum-donusum formu yakalamaz; 6 sayfa aynı kopyayı yükler
//   2 · betik tarayıcısız koşturulur: {ok:true} → teşekkür; 502 / ok'suz 200 → teşekkür YOK, görünür hata, düğme yeniden açık; bal küpü istek 0
//   2b · geçersiz girişte de preventDefault: kişisel veri URL'ye düşmez
//   3 · KIRMIZI: main 1fbcfdaf'in betiği aynı koşturmada sunucuya istek 0 iken teşekkür sayfasına geçer; geçersiz girişte GET'i engellemez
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

// Formun gönderim betiğini sahte DOM'da koşturur. Dönüş: { istekler, gidilen, durum }
async function kostur(betik, { yanit = { status: 200, body: { ok: true, success: true } }, alan = {} } = {}) {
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

test('1 · kilit yok, form betiği /api/teshis\'e gönderir, ölçüm betiği formu yakalamaz', () => {
  const h = oku('teshis/index.html');
  const oz = [...h.matchAll(/src="\/_js\/([0-9a-f]{10})\.js"/g)].map((m) => m[1]);
  const yuk = oz.map((o) => oku(`_js/${o}.js`));
  const form = yuk.find((x) => x.includes('form[data-teshis]'));
  assert.ok(form, 'form betiği yüklenmiyor');
  assert.ok(form.includes('fetch("/api/teshis"'), 'gönderim yok');
  for (const x of [...yuk, oku('assets/olcum.js'), oku('assets/olcum-donusum.js')]) assert.ok(!x.includes('gönderimi kapalı'), 'fetch kilidi duruyor');
  assert.ok(!/addEventListener\("submit"/.test(oku('assets/olcum-donusum.js')), 'olcum-donusum formu yakalıyor');
  const kopya = form;
  for (const s of ['index.html', 'calisan/index.html', 'geo/index.html', 'misyon/index.html', 'sss/index.html'])
    assert.ok(!oku(s).includes('/_js/403ca9916e.js'), s + ' kilitli eski kopyayı yüklüyor');
  assert.ok(kopya.includes('location.assign(HEDEF)') && oku('teshis/prototip-form.js').includes('HEDEF = "/tesekkur"'));
});

test('2 · {ok:true} → teşekkür; 502 / ok\'suz 200 → teşekkür yok, görünür hata, tekrar denenebilir; bal küpü istek 0', async () => {
  const b = oku('teshis/prototip-form.js');
  const iyi = await kostur(b);
  assert.equal(iyi.istekler.length, 1); assert.equal(iyi.istekler[0].u, '/api/teshis');
  assert.deepEqual(Object.keys(iyi.istekler[0].govde).sort(), ['ad', 'dil', 'eposta', 'isletme', 'iys_eposta', 'kaynak', 'site_adresi', 'sitem_yok', 'telefon']);   // #173 DKS §AY-ek: + site alanları
  assert.equal(iyi.istekler[0].govde.telefon, '+905300000000');
  assert.equal(iyi.gidilen, '/tesekkur');
  for (const yanit of [{ status: 502, body: { ok: false, reason: 'upstream' } }, { status: 200, body: {} }]) {
    const k = await kostur(b, { yanit });
    assert.equal(k.gidilen, null, 'hatada teşekkür sayfası açıldı'); assert.match(k.durum, /Gönderilemedi/); assert.equal(k.dugme, false, 'düğme kilitli kaldı');
  }
  assert.equal((await kostur(b, { alan: { web: 'http://spam' } })).istekler.length, 0);
});

test('2b · geçersiz girişte de varsayılan gönderim engellenir: kişisel veri adres çubuğuna (GET ?ad=…&telefon=…) düşmez', async () => {
  // form novalidate, action/method yok: preventDefault olmazsa tarayıcı /teshis?ad=…&telefon=… adresine gider (S3 huni ölçümü, bb051f42)
  const b = oku('teshis/prototip-form.js');
  for (const alan of [{ telefon: '0530' }, { ad: 'A' }, { eposta: 'bozuk@' }]) {
    const r = await kostur(b, { alan });
    assert.equal(r.engellendi, true, JSON.stringify(alan) + ': varsayılan gönderim engellenmedi');
    assert.equal(r.istekler.length, 0); assert.equal(r.gidilen, null); assert.ok(r.durum.length > 0, 'hata metni yok');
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
  const r = await kostur(js);
  assert.equal(r.istekler.length, 0, 'eski betik sunucuya istek attı');
  assert.equal(r.gidilen, '/tesekkur', 'eski betik teşekkür sayfasına geçmedi');
  const kisa = await kostur(js, { alan: { telefon: '0530' } });
  assert.equal(kisa.engellendi, false, 'eski betik geçersiz girişte varsayılan GET gönderimini engelliyordu');
});
