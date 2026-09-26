// Supervise pilot prototipi: /supervise/pilot/prototip basılı sayfaları üreticinin taze basımına eşit ve kapıları tutuyor.
//   node --test test/supervise-prototip.test.mjs
//
// Neden (27 Eyl 2026): kullanıcı "pilot başlasaydı ne üretecektik" sayfasını bizim sitede istedi. Sayfa Supervise'ın cümlelerini
// taşır; kurulmamış kurulmuş gösterilmez (XJUqWH34:15), kopya dizine girmez (scUvUjUp: noindex,follow), kişi adı/e-posta/telefon
// ve fiyat yoktur, site haritası ve llms.txt prototipi anmaz (izin kaydı askıda; test/vaka-askida.test.mjs).
// Üretici: tools/kur/kur_prototip.py (kırmızı/yeşil örnekleri --sina'da). Bu dosya basılı çıktıyı okur.
// Ölçüm dosyaları ve müşteri kaydı depo dışında (RECLA_OLCUM_KOK); yoksa üreticiye bağlı testler atlanır, basılı sayfa testleri koşar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIZIN = path.join(KOK, 'supervise', 'pilot', 'prototip');
const SAYFA = ['index', 'kosgeb-danismanligi', 'ar-ge-merkezi-danismanligi', 'tasarim-merkezi-danismanligi', 'teknopark-danismanligi'];
const BANT = 'PROTOTİP · pilot başlasaydı üretilecekler · canlı sitenizde değil';
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const GIRDI_VAR = existsSync(path.join(OLCUM_KOK, 'Robotlar', 'kurulum', 'kayit', '20260922-2206-geo-supervise', 'olcum.md'))
  && existsSync(path.join(OLCUM_KOK, 'Bilinc', 'recla', 'musteriler', 'supervise.md'));
// Supervise deposunun salt okunmuş klonu (git clone --depth 1; depo dışı). Varsa sayfadaki her Supervise cümlesi ve depo
// ölçümü (sürüm, tarih, llms.txt, JSON-LD, metasız sayfa, dil, robots) klonda yeniden ölçülür (öz-denetim 27 Eyl K2/K3).
const KLON = process.env.SUPERVISE_KLON || '/private/tmp/claude-502/supervise-okuma/supervise';
const oku = (s) => readFileSync(path.join(DIZIN, s + '.html'), 'utf8');
const gorunen = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, ' ').replace(/<style[\s>][\s\S]*?<\/style>/g, ' ')
  .replace(/<code class="k">[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ');

test('klasörde yalnız üreticinin bastığı 5 sayfa var', () => {
  assert.deepEqual(readdirSync(DIZIN).filter((a) => a !== '.DS_Store').sort(), SAYFA.map((s) => s + '.html').sort());
});

for (const s of SAYFA) {
  test(`${s}: bant ilk ekranda · noindex,follow · tek h1 · kişi verisi ve fiyat 0`, () => {
    const d = oku(s);
    assert.deepEqual([...d.matchAll(/<meta name="robots" content="([^"]+)"/g)].map((m) => m[1]), ['noindex,follow']);
    const g = gorunen(d.split('<main')[1]);
    assert.ok(g.indexOf(BANT) >= 0 && g.indexOf(BANT) < 400, 'bant ilk ekranda değil');
    assert.equal((d.match(/<h1[\s>]/g) || []).length, 1);
    assert.equal(/[\w.+-]+@[\w-]+\.[\w.]+/.test(gorunen(d)), false, 'e-posta');
    assert.equal(/(?:\+90|\b0)\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/.test(gorunen(d)), false, 'telefon');
    const recla = gorunen(d.replace(/<q class="sv">[\s\S]*?<\/q>|<pre\b[\s\S]*?<\/pre>/g, ' '));
    assert.equal(/₺|\bTL\b|fiyat|ücret/i.test(recla), false, 'fiyat sözü (Supervise alıntısı hariç)');
    for (const m of gorunen(d).matchAll(/(canlı sitenizde|canlıda|yayında)(.{0,40})/g)) {
      assert.ok(/değil|yok/.test(m[2]), `canlı iddiası: ${m[0]}`);
    }
    assert.equal(/Bilinc|Robotlar\/|\/Users\/|kayit\//.test(d.split('<script>\nwindow.RC_KIMLIK')[0]), false, 'iç yol');
  });
}

test('site haritası ve llms.txt prototipi anmaz', () => {
  for (const f of ['sitemap.xml', 'llms.txt']) {
    assert.equal(/pilot\/prototip/.test(readFileSync(path.join(KOK, f), 'utf8')), false, f);
  }
});

test('üretici kırmızı/yeşil sınaması geçer', { skip: !GIRDI_VAR && 'ölçüm dosyası ya da müşteri kaydı yok' }, () => {
  const r = spawnSync('python3', [path.join(KOK, 'tools', 'kur', 'kur_prototip.py'), '--sina'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('basılı sayfalar taze basıma bayt eşit', { skip: !GIRDI_VAR && 'ölçüm dosyası ya da müşteri kaydı yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'prototip-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, 'tools', 'kur', 'kur_prototip.py')], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    for (const s of SAYFA) {
      assert.equal(readFileSync(path.join(t, 'supervise', 'pilot', 'prototip', s + '.html'), 'utf8'), oku(s), `${s} taze basımla farklı`);
    }
  } finally { rmSync(t, { recursive: true, force: true }); }
});

test('Supervise cümleleri ve depo ölçümü klonda birebir', { skip: !(GIRDI_VAR && existsSync(path.join(KLON, 'data', 'libraryData.js'))) && 'klon yok' }, () => {
  const t = mkdtempSync(path.join(os.tmpdir(), 'prototip-k-'));
  try {
    const r = spawnSync('python3', [path.join(KOK, 'tools', 'kur', 'kur_prototip.py'), '--kaynak', KLON], { encoding: 'utf8', env: { ...process.env, RECLA_HEDEF: t } });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /\d+ Supervise cümlesi klonda birebir; depo ölçümü aynı/);
  } finally { rmSync(t, { recursive: true, force: true }); }
});
