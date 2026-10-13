// DKS §AX + §AY-ek (13 Eki 2026): teşhis CTA'ları /teshis opt-in formuna · düğme metni "Ücretsiz teşhisi başlat" (DKS §AX-düzeltme) · /teshis formu GERÇEKTEN gönderir
// (#162'den beri canlı form talebi /api/teshis'e hiç göndermiyordu: _js/403ca9916e.js fetch kilidi + olcum-donusum yakalayıcısı) ·
// formda web sitesi adresi + "Sitem yok" · m/app'in sahte "Google ile devam et" teşhis adımı yok.
//   1 · kök sayfalarda /m/app?teshis=1 ve "İşletme profilini aç, ücretsiz teşhisi başlat" 0 (ka22_teshis --say)
//   2 · /teshis formu (13 Eki: onaylı v6, kur_teshis_form.py): site alanı (ad `web`/`website` DEĞİL: bal küpü) + "Sitem yok" çipi; sayfa içi
//       betik /api/teshis'e gönderir, kilit yok; olcum-donusum formu yakalamaz (v6 ayrıntısı test/teshis-v6.test.mjs)
//   3 · gönderim betiği tarayıcısız koşturulur: başarıda /api/teshis gövdesi site alanlarını taşır ve teşekkür sayfasına geçer;
//       502'de teşekkür YOK, hata yazılır
//   4 · /api/teshis → n8n Kapı düğümü (akış dosyasının kendi kodu): site_adresi ham kayda (raw) iner
//   5 · m/app: teşhis ekranında "Google ile devam et" yok, /teshis bağı var
//   6 · KIRMIZI: main 1fbcfdaf'in /teshis betiği /api/teshis'i reddeder ve 3'teki koşturmada sunucuya istek 0 iken teşekkür sayfasına geçer
//   node --test test/teshis-ax.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const ONCE = '1fbcfdaf';

// Formun gönderim betiğini sahte DOM'da koşturur. Dönüş: { istekler, gidilen, durum }
async function kostur(betik, { yanit = { status: 200, body: { ok: true, success: true } }, alan = {} } = {}) {
  const deger = { ad: 'Yerel Sınama', telefon: '0530 000 00 00', isletme: 'Sınama Kuaför', eposta: '', web: '', site_adresi: 'ornek.com', ...alan };
  const durum = { innerHTML: '', classList: { toggle() {} } };
  const kutu = (v) => ({ checked: !!v });
  const f = {
    ad: { value: deger.ad }, telefon: { value: deger.telefon }, isletme: { value: deger.isletme }, eposta: { value: deger.eposta },
    web: { value: deger.web }, iys_eposta: kutu(false), sitem_yok: kutu(alan.sitem_yok),
    site_adresi: { value: deger.site_adresi, required: true, disabled: false, reportValidity: () => true },
    matches: (s) => s === 'form[data-teshis]', querySelector: (s) => (s === '[data-durum]' ? durum : { disabled: false }),
  };
  const dinle = {}, istekler = [], olay = { gidilen: null };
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
  const e = { target: f, preventDefault() {}, stopImmediatePropagation() {}, stopPropagation() {} };
  for (const fn of dinle.submit || []) fn(e);
  await new Promise((r) => setTimeout(r, 30));
  return { istekler, gidilen: olay.gidilen, durum: durum.innerHTML };
}

test('1 · kök sayfalarda eski hedef ve eski düğme metni 0; ka22_teshis kendi sınaması geçer', () => {
  for (const kip of ['--sina', '--say']) {
    const r = spawnSync('python3', ['tools/kur/ka22_teshis.py', kip], { cwd: KOK, encoding: 'utf8' });
    assert.equal(r.status, 0, kip + ': ' + r.stdout + r.stderr);
  }
  const ana = oku('index.html');
  assert.ok(ana.includes('href="/teshis"') && ana.includes('Ücretsiz teşhisi başlat'));
  assert.ok(oku('assets/magician.css').includes('a.pill[href="/teshis"]'));
});

test('2 · /teshis formu: site alanı + "Sitem yok"; betik gerçek gönderim; ölçüm betiği formu yakalamaz', () => {
  // 13 Eki /teshis v6 KOD: form 8 adımlı (tools/kur/kur_teshis_form.py); site adresi adım 5 (işletme adımından sonra, e-posta adımından önce),
  // "Sitem yok" = durum çipi düğmesi. Adın `web`/`website` OLMAMASI bal küpü kuralı (api/teshis.js).
  const h = oku('teshis/index.html');
  assert.match(h, /<div class="tf-yigin" data-adim="5" hidden><label class="tf-alan" data-k="site_adresi">[^<]*<input name="site_adresi"/);
  assert.match(h, /<button type="button" class="sb-durum" id="tf-sitem-yok" aria-pressed="false"><i><\/i><span>Sitem yok<\/span><\/button>/);
  assert.ok(!/name="(web|website)"/.test(h), 'site alanı bal küpü adında');
  assert.ok(h.indexOf('name="site_adresi"') > h.indexOf('name="isletme"') && h.indexOf('name="site_adresi"') < h.indexOf('name="eposta"'));
  const form = h.match(/<script id="tf-betik">([\s\S]*?)<\/script>/)[1];
  assert.ok(form.includes('fetch("/api/teshis"') && !form.includes('gönderimi kapalı'), 'form betiği gönderim yapmıyor');
  assert.ok(form.includes('site_adresi: sitemYok ? "" : v("site_adresi"), sitem_yok: sitemYok'), '"Sitem yok" adresi göndermeme kuralı yok');
  assert.ok(!/addEventListener\("submit"/.test(oku('assets/olcum-donusum.js')), 'olcum-donusum formu yakalıyor');
});

test('3 · gönderim: başarıda site alanları gider ve teşekkür; 502\'de teşekkür yok; "Sitem yok" adresi göndermez', async () => {
  const b = oku('teshis/prototip-form.js');
  const iyi = await kostur(b);
  assert.equal(iyi.istekler.length, 1); assert.equal(iyi.istekler[0].u, '/api/teshis');
  assert.equal(iyi.istekler[0].govde.site_adresi, 'ornek.com'); assert.equal(iyi.istekler[0].govde.sitem_yok, false);
  assert.equal(iyi.gidilen, '/tesekkur');
  const kotu = await kostur(b, { yanit: { status: 502, body: { ok: false } } });
  assert.equal(kotu.gidilen, null, 'sunucu hatasında teşekkür sayfası açıldı'); assert.match(kotu.durum, /Gönderilemedi/);
  const yok = await kostur(b, { alan: { sitem_yok: true } });
  assert.equal(yok.istekler[0].govde.site_adresi, ''); assert.equal(yok.istekler[0].govde.sitem_yok, true);
  const bal = await kostur(b, { alan: { web: 'http://spam' } });
  assert.equal(bal.istekler.length, 0);
});

test('4 · /api/teshis → n8n Kapı düğümü: site_adresi ham kayda iner', async () => {
  const require = createRequire(import.meta.url);
  const handler = require(path.join(KOK, 'api/teshis.js'));
  const akis = JSON.parse(oku('n8n-workflows/teshis-formu.json'));
  const kapi = new Function('$json', akis.nodes.find((n) => n.name.startsWith('Kapı')).parameters.jsCode);
  const eskiFetch = globalThis.fetch, eskiOrtam = { ...process.env };
  let giden = null;
  process.env.N8N_WEBHOOK_URL = 'https://n8n.example/webhook/teshis-formu'; process.env.TESHIS_WEBHOOK_SECRET = 'sinama';
  globalThis.fetch = async (u, o) => { giden = JSON.parse(o.body); return { ok: true, status: 200, text: async () => '{"ok":true,"lead_id":"x"}' }; };
  try {
    const res = { statusCode: 0, h: {}, setHeader(k, v) { this.h[k] = v; }, end(x) { this.govde = x; } };
    await handler({ method: 'POST', headers: { 'content-type': 'application/json' }, socket: {}, body: { ad: 'Yerel Sınama', telefon: '0530 000 00 00', isletme: 'Sınama Kuaför', site_adresi: 'Ornek.com/', sitem_yok: false } }, res);
    assert.equal(res.statusCode, 200, res.govde);
    const k = kapi({ headers: { 'x-recla-secret': 'sinama' }, body: giden })[0].json;
    assert.equal(k.ok, true); assert.equal(k.raw.site_adresi, 'https://ornek.com'); assert.equal(k.raw.sitem_yok, false);
  } finally { globalThis.fetch = eskiFetch; process.env = eskiOrtam; }
  assert.match(oku('n8n-workflows/teshis-formu.json'), /'Web sitesi: ' \+/, 'operatör bildiriminde site satırı yok');
});

test('5 · m/app: teşhis ekranında sahte Google adımı yok, /teshis bağı var', () => {
  const h = oku('m/app/index.html');
  const i = h.indexOf('data-ekran="teshis"'), ekran = h.slice(i, h.indexOf('</section>', i));
  assert.ok(!ekran.includes('Google ile devam et') && !ekran.includes('data-akis-uye'), 'teşhis ekranında Google adımı');
  assert.ok(ekran.includes('href="/teshis">Ücretsiz teşhisi başlat</a>'));
  assert.ok(!/el\("button", "a-koyu-dugme a-kapi-dugme", "Google ile devam et"\)/.test(oku('assets/magician-app.js')));
});

test('6 · KIRMIZI: main\'in /teshis betiği /api/teshis\'i reddeder ve istek 0 iken teşekkür sayfasına geçer', async (t) => {
  let h, js;
  try {
    h = execSync(`git -C "${KOK}" show ${ONCE}:teshis/index.html`, { maxBuffer: 1 << 26 }).toString();
    const oz = [...h.matchAll(/src="\/_js\/([0-9a-f]{10})\.js"/g)].map((m) => m[1]);
    js = oz.map((o) => execSync(`git -C "${KOK}" show ${ONCE}:_js/${o}.js`).toString()).find((x) => x.includes('form[data-teshis]'));
  } catch { t.skip('git geçmişi yok'); return; }
  assert.ok(js.includes('gönderimi kapalı'));
  const r = await kostur(js);
  assert.equal(r.istekler.length, 0, 'eski betik sunucuya istek attı');
  assert.equal(r.gidilen, '/tesekkur', 'eski betik teşekkür sayfasına geçmedi');
  assert.ok(!h.includes('name="site_adresi"'), 'eski formda site alanı var');
});
