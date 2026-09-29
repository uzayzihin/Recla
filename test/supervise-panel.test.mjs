// Supervise pilot paneli · recla.app/supervise/p-<kod> (api/supervise-panel.js; üretici tools/kur/kur_pilot_panel.py)
//   node --test test/supervise-panel.test.mjs
// Kırmızı örnekler: kapı sınaması (--sina: bayat sayı · işlevsiz düğme · noindex eksik · kişisel veri · ücretsiz · iç unvan …)
// ve işlevin kendisi (yanlış kod, kodsuz, POST → 404, gövdede içerik yok). Kod depoda yok: kasadan okunabiliyorsa doğru kod
// da sınanır ve taze basım bayt eşitliği ölçülür; kasa yoksa o iki test atlanır (atlandığı çıktıda yazar).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ISLEV = path.join(KOK, 'api', 'supervise-panel.js');
const panel = require(ISLEV);
const KASA = path.join(process.env.RECLA_KASA || path.join(os.homedir(), 'Documents', 'Recla', 'Recla'), 'supervise-panel-kod.txt');
const KOD = process.env.SUPERVISE_PANEL_KOD || (fs.existsSync(KASA) ? fs.readFileSync(KASA, 'utf8').trim() : '');

function cagir(yontem, kod) {
  const baslik = {};
  const res = { statusCode: 0, govde: undefined, setHeader(k, v) { baslik[k.toLowerCase()] = v; }, end(g) { this.govde = g; } };
  panel({ method: yontem, query: kod === undefined ? {} : { kod } }, res);
  return { durum: res.statusCode, govde: res.govde || '', baslik };
}

test('yetkisiz erişimde içerik yok: yanlış kod · kodsuz · kısa kod · POST → 404', () => {
  for (const [y, k] of [['GET', 'yanlisKod_0123456789abcdefghij'], ['GET', 'p-yanlisKod_0123456789abcdefghij'], ['GET', undefined], ['GET', 'kisa'], ['GET', '../../etc/passwd'], ['POST', KOD || 'x'.repeat(32)]]) {
    const r = cagir(y, k);
    assert.equal(r.durum, 404, `${y} ${k}`);
    assert.ok(!r.govde.includes('Supervise için yapılan'), 'gövdede panel içeriği var');
    assert.equal(r.baslik['x-robots-tag'], 'noindex, nofollow');
    assert.equal(r.baslik['referrer-policy'], 'no-referrer');
    assert.equal(r.baslik['cache-control'], 'private, no-store');
  }
});

test('depoda yalnız özet: OZET 64 hex, kod dosyada yok', () => {
  assert.match(panel.OZET, /^[0-9a-f]{64}$/);
  const metin = fs.readFileSync(ISLEV, 'utf8');
  assert.ok(!/SUPERVISE_PANEL_KOD\s*=|kod:\s*['"][A-Za-z0-9_-]{24,}/.test(metin));
  if (KOD) {
    assert.ok(!metin.includes(KOD), 'gizli kod işlev dosyasında');
    // kod süreç argümanına konmaz (ps'te görünür): izlenen dosyalar node içinde taranır
    const dosyalar = spawnSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: KOK, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
    const icinde = dosyalar.filter((f) => { try { return fs.readFileSync(path.join(KOK, f), 'latin1').includes(KOD); } catch { return false; } });
    assert.deepEqual(icinde, [], 'gizli kod depoda');
  }
});

test('doğru kod → 200 ve sayfanın kendisi (kasa varsa)', { skip: KOD ? false : 'kasada supervise-panel-kod yok' }, () => {
  assert.equal(crypto.createHash('sha256').update(KOD).digest('hex'), panel.OZET, 'kasadaki kod basılı özetle tutmuyor');
  const r = cagir('GET', KOD);
  assert.equal(r.durum, 200);
  assert.equal(cagir('GET', 'p-' + KOD).durum, 200, 'vercel.json p- önekiyle');
  assert.equal(r.govde, panel.SAYFA);
  assert.equal(cagir('HEAD', KOD).durum, 200);
});

test('sayfa: noindex · no-referrer · tek h1 · devre dışı düğme ve TASLAK yok · yalnız hello@recla.app', () => {
  const s = panel.SAYFA;
  assert.deepEqual([...s.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]), ['noindex,nofollow']);
  assert.ok(s.includes('<meta name="referrer" content="no-referrer">'));
  assert.equal((s.match(/<h1[\s>]/g) || []).length, 1);
  assert.ok(!/\sdisabled[\s>=]/.test(s), 'disabled');
  assert.ok(!/TASLAK|çalışmaz/.test(s.replace(/<script type="application\/json" id="iz">[\s\S]*?<\/script>/, '')), 'taslak sözü');
  const hrefs = [...s.matchAll(/<a\s[^>]*href="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  assert.ok(hrefs.length >= 7, 'onay/değişiklik/yorum bağlantıları');
  for (const h of hrefs) assert.ok(h.startsWith('mailto:hello@recla.app?subject='), h);
  for (const k of ['SPV-1', 'SPV-2', 'SPV-3']) assert.ok(hrefs.some((h) => decodeURIComponent(h).includes('ONAY · ' + k)), k);
  const posta = [...(s + ' ' + hrefs.map((h) => decodeURIComponent(h)).join(' ')).matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]).filter((x) => x !== 'hello@recla.app');
  assert.deepEqual(posta, []);
});

test('sayfa: ücretsiz / hediye / iç unvan / eski ad / og:url yok', () => {
  const s = panel.SAYFA;
  assert.ok(!/ücretsiz|ÜCRETSİZ|hediye|HEDİYE|bedava/i.test(s));
  assert.ok(!/savaş lordu|orkestra şefi|First Systemized|(^|[^a-zçğıöşü])şef([^a-zçğıöşü]|$)/i.test(s));
  const eski = spawnSync('python3', ['tools/kur/isim_gocu.py', '--say', 'api/supervise-panel.js'], { cwd: KOK, encoding: 'utf8' });
  assert.match(eski.stdout, /^kalan eski ad: 0$/m, 'eski ad (isim_gocu)');
  assert.ok(!/og:url|rel="canonical"/.test(s));
});

test('vercel.json: /supervise/p-<kod> işleve gider, başlıkları noindex + no-referrer', () => {
  const v = JSON.parse(fs.readFileSync(path.join(KOK, 'vercel.json'), 'utf8'));
  const YOL = '/supervise/:kod(p-[A-Za-z0-9_-]{24,64})';
  assert.ok(v.rewrites.some((r) => r.source === YOL && r.destination === '/api/supervise-panel?kod=:kod'));
  const h = v.headers.find((x) => x.source === YOL);
  assert.ok(h, 'başlık bloğu yok');
  const m = Object.fromEntries(h.headers.map((x) => [x.key, x.value]));
  assert.equal(m['X-Robots-Tag'], 'noindex, nofollow');
  assert.equal(m['Referrer-Policy'], 'no-referrer');
});

test('site haritası, llms.txt ve basılı sayfalar panel yoluna bağlantı vermez', () => {
  for (const f of ['sitemap.xml', 'llms.txt']) assert.ok(!fs.readFileSync(path.join(KOK, f), 'utf8').includes('supervise/p-'), f);
  const git = spawnSync('git', ['grep', '-l', 'supervise/p-', '--', '*.html'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(git.stdout.trim(), '');
});

test('kapı sınaması: kırmızı örneklerin hepsi yakalanır, yeşil 0 hata (kur_pilot_panel --sina)', { skip: KOD ? false : 'kasada kod yok (kapı kodsuz koşmaz)' }, () => {
  const r = spawnSync('python3', ['tools/kur/kur_pilot_panel.py', '--sina'], { cwd: KOK, encoding: 'utf8', timeout: 240000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kırmızı (\d+)\/\1 yakalandı · yeşil 0 hata/);
});

test('taze basım bayt aynı (bayat kesit ya da elle düzenleme KIRMIZI)', { skip: KOD ? false : 'kasada kod yok' }, () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'pilot-panel-'));
  const r = spawnSync('python3', ['tools/kur/kur_pilot_panel.py'], { cwd: KOK, encoding: 'utf8', timeout: 240000, env: { ...process.env, RECLA_HEDEF: t } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.readFileSync(path.join(t, 'api', 'supervise-panel.js'), 'utf8'), fs.readFileSync(ISLEV, 'utf8'));
});

test('2. PR: yedi bölüm; asistan düğmesi yok (çalışmayan düğme konmaz); ölçülemeyenler sebepli', () => {
  const s = panel.SAYFA;
  for (let i = 1; i <= 7; i++) assert.ok(s.includes(`<span class="no">${i} / 7</span>`), `bölüm ${i} / 7`);
  for (const id of ['harita', 'kartlar', 'onizleme', 'sinir', 'yorum', 'gecmis', 'bosluk']) assert.ok(s.includes(`id="${id}"`), id);
  assert.ok(!/asistan-btn|asistanBtn/.test(s), 'asistan düğmesi');
  const bos = s.split('id="bosluk"')[1] || '';
  const satir = [...bos.matchAll(/<tr><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)];
  assert.ok(satir.length >= 10, 'ölçülemeyenler satırı');
  for (const [, ne, neden] of satir) assert.ok(ne.trim() && neden.trim(), 'sebepsiz satır: ' + ne);
});

