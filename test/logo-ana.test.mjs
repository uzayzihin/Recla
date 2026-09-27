// Ana logo siteye (S11 fişi, 26 Eyl 2026). Kırmızı örnekler: eski işaret · #C85A3A · PNG sha256 · site dışı yol · yinelenen kimlik;
// B8 canlı hâl külliyatı (alan yoksa durağan). Kaynak: tools/kur/kur_logo.py · kayıt tools/kur/logo-ana.sha256.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const py = (...a) => spawnSync('python3', [path.join(KOK, 'tools/kur/kur_logo.py'), ...a], { cwd: KOK, encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } });
const ANA = path.join(process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$'), 'Bilinc/recla/marka/logo-ana/recla-logo-ana.svg');

test('kur_logo --denetle: basılı sayfalarda eski işaret 0 · JSON-LD logosunun hepsi yeni · site dışı yol 0 · kimlik tekil · sha256 kayıtla aynı', () => {
  const r = py('--denetle');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // Sabit sayı değil (26 Eyl 18 · main'e /robots/kadro gelince 19): basılı sayfalardaki BÜTÜN JSON-LD "logo" alanı sayılır,
  // denetimin yeni logo sayımı ona eşit olmalı. Yeni sayfa eklenince test kendiliğinden izler; eski logolu sayfa eşitliği bozar.
  const ls = spawnSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8' }).stdout.split('\n').filter(Boolean)
    .filter((a) => !/^(app|docs|outputs|test|public|infra|n8n|supabase|tools|p|design_handoff)[/-]/.test(a) && existsSync(path.join(KOK, a)));
  // Yalnız Recla'nın kendi logosu (recla.app/…): /supervise/pilot/prototip'teki maskeli "logo": "████" müşteri örneğidir.
  const hepsi = ls.reduce((t, a) => t + (oku(a).match(/"logo": ?"https:\/\/recla\.app\//g) || []).length, 0);
  assert.ok(hepsi > 0);
  assert.match(r.stdout, new RegExp(`jsonld_logo ${hepsi} `), `JSON-LD logo alanı ${hepsi}; denetim: ${r.stdout}`);
});

test('kur_logo --sina: altı kırmızı örnek DURDURUR, temiz kopya geçer', { skip: !existsSync(ANA) && 'ölçüm kökü yok' }, () => {
  const r = py('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal((r.stdout.match(/✓ kırmızı/g) || []).length, 6, r.stdout);
});

test('site PNG/ICO/SVG sha256 = üretici kaydı (logo-ana.sha256)', () => {
  const kayit = JSON.parse(oku('tools/kur/logo-ana.sha256'));
  for (const [f, v] of Object.entries(kayit)) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(KOK, f))).digest('hex'), v.sha256, f);
  }
  assert.deepEqual(Object.keys(kayit).sort(), ['apple-touch-icon.png', 'favicon-16.png', 'favicon-32.png', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon.svg', 'public/og-recla.png']);
});

test('site vurgusu #C85A3A değişmedi · logo yeşili #34C759', () => {
  assert.match(oku('tools/kur/ortak.css'), /--vurgu:#C85A3A;/);
  assert.match(oku('icon.svg'), /\.kr\{fill:#34C759\}/);
  assert.match(oku('icon.svg'), /@media \(prefers-color-scheme:dark\)\{\.kafa\{fill:#FFFFFF\}\}/);
});

test('üretici = yama: kur_ortak.ISARET ile basılı / başlığı birebir', () => {
  const isaret = /^ISARET='([^']+)'/m.exec(oku('tools/kur/kur_ortak.py'))[1];
  assert.ok(oku('index.html').includes('<header class="ust giris">' + isaret), 'index.html başlığı kur_ortak.ISARET değil');
  assert.ok(!isaret.includes('points="2,1 2,4 5,4"'));
});

// B8: betik kur_ortak.ISARET'ten çıkarılır, sahte fetch/document ile koşar. Uydurma yok: alan yoksa hareket yok.
const BETIK = /<script>(.*?)<\/script>/.exec(/^ISARET='([^']+)'/m.exec(oku('tools/kur/kur_ortak.py'))[1])[1];
async function kos(cevap) {
  const sinif = new Set();
  const document = { documentElement: { classList: { add: (c) => sinif.add(c) } } };
  const window = { fetch: true };
  const fetch = async () => (cevap === 404 ? { ok: false } : { ok: true, json: async () => { if (cevap === 'bozuk') throw new Error('json'); return cevap; } });
  new Function('window', 'document', 'fetch', BETIK)(window, document, fetch);
  await new Promise((r) => setTimeout(r, 10));
  return sinif.has('rl-canli');
}
const S = '2026-09-26T14:14:28Z', TAZE = '2026-09-26T14:03:41Z', BAYAT = '2026-09-26T12:00:00Z';
const KULLIYAT = [
  ['ajan.kosan 2 · nabız taze (0083 okuyucu)', { ajan: { kosan: 2 }, son_yazim: TAZE, simdi: S }, true],
  ['üst düzey kosan 1 · taze (0083 ajan okuyucu)', { kosan: 1, son_yazim: TAZE, simdi: S }, true],
  ['kosan 0', { ajan: { kosan: 0 }, son_yazim: TAZE, simdi: S }, false],
  ['alan YOK (bugünkü canlı biçim: son · sayac · simdi · surum · yazici · son_yazim)', { son: [], sayac: {}, simdi: S, surum: 1, yazici: 3, son_yazim: TAZE }, false],
  ['kosan null (nabız okunmadı)', { ajan: { kosan: null }, son_yazim: TAZE, simdi: S }, false],
  ['kosan "2" (dizge)', { kosan: '2', son_yazim: TAZE, simdi: S }, false],
  ['kosan 2 · nabız 2 sa bayat', { kosan: 2, son_yazim: BAYAT, simdi: S }, false],
  ['kosan 2 · son_yazim yok', { kosan: 2, simdi: S }, false],
  ['404', 404, false],
  ['bozuk JSON', 'bozuk', false],
];
for (const [ad, cevap, bek] of KULLIYAT) {
  test(`B8 canlı hâl · ${ad} → ${bek ? 'hareketli' : 'durağan'}`, async () => { assert.equal(await kos(cevap), bek); });
}
