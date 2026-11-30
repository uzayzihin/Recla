// DKS §AX + §AY-ek (13 Eki 2026): teşhis CTA'ları /teshis opt-in formuna · düğme metni "Ücretsiz teşhisi başlat" (DKS §AX-düzeltme) · /teshis formu GERÇEKTEN gönderir
// (#162'den beri canlı form talebi /api/teshis'e hiç göndermiyordu: _js/403ca9916e.js fetch kilidi + olcum-donusum yakalayıcısı) ·
// formda web sitesi adresi · m/app'in sahte "Google ile devam et" teşhis adımı yok.
//   1 · kök sayfalarda /app?teshis=1 ve "İşletme profilini aç, ücretsiz teşhisi başlat" 0 (ka22_teshis --say)
//   2 · /teshis (30 Kas 2026: tek alanlı huni, teshis/huni.js): site alanı (ad `web`/`website` DEĞİL: bal küpü) etiketli (yer tutucu: alan Instagram bağlantısını da kabul eder);
//       ilerleme çubuğu/adım listesi/hata erişilebilirlik öğeleri; kilit yok; olcum-donusum formu yakalamaz
//   3 · huni betiği tarayıcısız koşturulur: adres /api/tani-site'a gider, sonuç çizilir; telefon formu etiketli, /api/teshis'e site alanlarıyla gider
//       (eski dört alanlı formun gönderim sınaması 6'da KIRMIZI olarak kalır)
//   4 · /api/teshis → n8n Kapı düğümü (akış dosyasının kendi kodu): site_adresi ham kayda (raw) iner
//   5 · /app (eski /m/app): teşhis ekranında "Google ile devam et" yok, /teshis bağı var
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
async function kosturEski(betik, { yanit = { status: 200, body: { ok: true, success: true } }, alan = {} } = {}) {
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

// Huni betiğini (teshis/huni.js) sahte DOM'da koşturur; dönüş: { istekler, placeholder }
function mk(etiket) {
  const e = { etiket, children: [], attrs: {}, dinle: {}, className: '', _t: '', hidden: false, style: {}, value: '', placeholder: '', tabIndex: 0 };
  Object.defineProperty(e, 'textContent', { get() { return e._t + e.children.map((c) => c.textContent).join(''); }, set(v) { e._t = String(v); e.children = []; } });
  Object.defineProperty(e, 'firstChild', { get() { return e.children[0] || null; } });
  Object.defineProperty(e, 'lastChild', { get() { return e.children[e.children.length - 1] || null; } });
  Object.assign(e, { appendChild(c) { e.children.push(c); return c; }, setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
    addEventListener(t, fn) { (e.dinle[t] = e.dinle[t] || []).push(fn); }, focus() {}, querySelector: () => mk('x') });
  return e;
}
async function huniKostur(betik, { girdi = 'ornek.com', yanit = { status: 200, body: {} } } = {}) {
  const ID = {};
  for (const i of ['hn-gir', 'hn-izle', 'hn-sonuc', 'hn-form', 'hn-site', 'hn-hata', 'hn-izle-bas', 'hn-sn', 'hn-dolgu', 'hn-adimlar']) ID[i] = mk('x');
  ID['hn-hata'].hidden = true; ID['hn-izle'].hidden = true; ID['hn-sonuc'].hidden = true; ID['hn-site'].value = girdi;
  const istekler = [];
  const pencere = {
    document: { getElementById: (i) => ID[i] || null, createElement: mk, readyState: 'complete', documentElement: { lang: 'tr' } },
    location: { href: 'https://recla.app/teshis', pathname: '/teshis', search: '', origin: 'https://recla.app' },
    history: { replaceState() {} }, performance: { now: () => Date.now() },
    setTimeout, clearTimeout, setInterval, clearInterval, AbortController, URLSearchParams, JSON, Promise, Error, String, Math, Array, Object, RegExp,
  };
  pencere.window = pencere; pencere.matchMedia = () => ({ matches: true });
  pencere.fetch = (u, o) => { istekler.push({ u: String(u), govde: o && o.body ? JSON.parse(o.body) : null });
    const y = String(u) === '/api/tani-site' ? yanit : { status: 200, body: { ok: false } };
    return Promise.resolve({ ok: y.status < 300, status: y.status, json: () => Promise.resolve(y.body) }); };
  vm.runInNewContext(betik, pencere);
  for (const fn of ID['hn-form'].dinle.submit || []) fn({ preventDefault() {} });
  await new Promise((r) => setTimeout(r, 60));
  return { istekler, placeholder: ID['hn-site'].placeholder, sonuc: ID['hn-sonuc'].textContent };
}

test('2 · /teshis huni: site alanı (etiketli, adres klavyesi) (yer tutucu: alan Instagram bağlantısını da kabul eder); betik gerçek gönderim; ölçüm betiği formu yakalamaz', () => {
  const h = oku('teshis/index.html');
  const form = h.match(/<form class="hn-form" id="hn-form"[^>]*>[\s\S]*?<\/form>/)[0];
  // alan: görünür etiket + for/id eşleşmesi, adres klavyesi, otomatik doldurma, hata alanına bağlı, gönderen düğme
  assert.match(form, /<label for="hn-site">[^<]+<\/label>/);
  const giris = form.match(/<input id="hn-site"[^>]*>/)[0];
  for (const o of [/name="site"/, /type="text"/, /inputmode="url"/, /autocomplete="url"/, /maxlength="\d+"/, /aria-describedby="hn-hata"/]) assert.match(giris, o, String(o));
  assert.ok(!/name="(web|website)"/.test(h), 'bal küpü adı');
  assert.match(form, /<button class="pill hn-dugme" type="submit">Teşhisi başlat<\/button>/);
  assert.match(h, /<p class="hn-hata" id="hn-hata" role="alert" hidden><\/p>/);
  assert.match(giris, /placeholder="ornek\.com ya da Instagram bağlantın"/);
  assert.ok(!h.includes('hn-siteyok'), 'kalkan "site yok" düğmesi geri gelmiş');
  // bekleme ekranı: ilerleme çubuğu rol + sınırlar, adım listesi canlı bölge; sonuç ekranı başlığa bağlı
  assert.match(h, /role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuemax="15"[^>]*aria-valuenow="0"/);
  assert.match(h, /<ol class="hn-adimlar" id="hn-adimlar" aria-live="polite">/);
  for (const e of ['gir', 'izle', 'sonuc']) assert.match(h, new RegExp(`id="hn-${e}" aria-labelledby="hn-${e}-bas"`));
  // /api/teshis'e gönderen eski dört alanlı form yok; huni betiği yüklenir; ölçüm betiği formu yakalamaz
  assert.ok(!h.includes('form[data-teshis]') && !h.includes('name="site_adresi"') && !h.includes('<form data-teshis'), 'eski form kalmış');
  assert.ok(h.includes('<script src="/teshis/huni.js" defer></script>'), 'huni betiği yüklenmiyor');
  const huni = oku('teshis/huni.js');
  assert.ok(huni.includes('"/api/tani-site"') && !huni.includes('gönderimi kapalı'), 'huni betiği gönderim yapmıyor');
  assert.ok(!/addEventListener\("submit"/.test(oku('assets/olcum-donusum.js')), 'olcum-donusum formu yakalıyor');
});

test('3 · gönderim: adres /api/tani-site\'a gider ve sonuç gelir; sonuç ekranında telefon formu etiketli ve /api/teshis\'e gider; kaldırılan "site yok" yolu betikte yok', async () => {
  const b = oku('teshis/huni.js');
  const tani = { status: 200, body: { ok: true, kimlik: { ad: 'Sınama' }, site: { kok: 'ornek.com', son_adres: 'https://ornek.com/' }, izler: [], bulgular: [], adimlar: [] } };
  const iyi = await huniKostur(b, { yanit: tani });
  const g = iyi.istekler.filter((i) => i.u === '/api/tani-site');
  assert.equal(g.length, 1); assert.deepEqual(g[0].govde, { site: 'ornek.com' });
  assert.match(iyi.sonuc, /Bunu Recla düzeltsin/);
  assert.ok(!iyi.istekler.some((i) => i.u === '/api/teshis'), 'kişisel veri sorulmadan /api/teshis\'e istek gitti');
  // sonuçtaki telefon formu: her alanın etiketi alanla eşli, durum alanı canlı bölge, gönderim /api/teshis'e
  for (const x of ['alan("hn-t-ad", "Adın"', 'alan("hn-t-tel", "Telefonun"', 'alan("hn-t-ep", "E-posta (isteğe bağlı)"', 'setAttribute("role", "status")', 'setAttribute("aria-live", "polite")', 'setAttribute("aria-expanded"', 'setAttribute("aria-controls", "hn-tel-form")'])
    assert.ok(b.includes(x), x);
  assert.ok(b.includes('l.setAttribute("for", id)') && b.includes('http("/api/teshis"') && b.includes('site_adresi: v.son_adres || ""') && b.includes('sitem_yok: !v.son_adres'));
  // hn-siteyok öğesi olmadan betik hatasız bağlanır (sahte DOM'da yok); ayrı bir /api/tani-site isteği kendiliğinden gitmez
  assert.ok(!b.includes('hn-siteyok'), 'huni betiği kalkan düğmeyi hâlâ arıyor');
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

test('5 · /app: teşhis ekranında sahte Google adımı yok, /teshis bağı var', () => {
  const h = oku('app/index.html');   // KİKS §EO: /m/app kabuğu artık tek /app
  const i = h.indexOf('data-ekran="teshis"'), ekran = h.slice(i, h.indexOf('</section>', i));
  assert.ok(!ekran.includes('Google ile devam et') && !ekran.includes('data-akis-uye'), 'teşhis ekranında Google adımı');
  assert.ok(ekran.includes('href="/teshis">Teşhisi başlat</a>'));   // KİKS §ES3 · §EA1: girişsiz /app'te "ücretsiz" yok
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
  const r = await kosturEski(js);
  assert.equal(r.istekler.length, 0, 'eski betik sunucuya istek attı');
  assert.equal(r.gidilen, '/tesekkur', 'eski betik teşekkür sayfasına geçmedi');
  assert.ok(!h.includes('name="site_adresi"'), 'eski formda site alanı var');
});
