// GİZLİLİK (şef Recla Move [2480c3] 2 Eki 18:1x): tek prototip adresi herkese açık → yayına giden /app sayfalarında iç dosya yolu,
// "(Mac'te)", iç defter/fiş başlığı, commit kısaltması, kullanıcı saat damgası 0. Süzgeç ve sayım: tools/kur/gizlilik.py.
import { test } from 'node:test';
import assert from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = ['app/index.html', 'app/moduller/index.html', 'app/hesaplar/index.html', 'app/mentor/index.html'];
// KA22 · denetçi #162 B6: rakamsız ders kimlikleri depoda (tools/kur/gizlilik-rakamsiz-kimlik.json, B1) → kırmızı örnek her kopyada koşar, atlama yok
const sina = (...f) => spawnSync('python3', [join(K, 'tools/kur/gizlilik.py'), '--sina', ...f], { cwd: K, encoding: 'utf8' });

test('yeşil: yayına giden /app sayfalarında iz 0', () => {
  const r = sina(...SAYFA);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kalan iz 0/);
});

test('kırmızı: her desen yakalanır ve süzgeç kodu bozmadan yalnız yorumu siler', () => {
  const out = execFileSync('python3', [join(K, 'tools/kur/gizlilik.py'), '--kirmizi'], { cwd: K, encoding: 'utf8' });
  assert.doesNotMatch(out, /KAÇTI|^✗/m);
});

test('kırmızı: sayfaya iz eklenince kapı durur', () => {
  // geçici kopya depo DIŞINDA (paralel koşan testlerin git status ölçümünü bozmasın; silme yok, işletim sisteminin geçici klasörü)
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi.html');
  writeFileSync(tmp, readFileSync(join(K, SAYFA[0]), 'utf8') + '<p>kaynak Bilinc/orkestra/plan-anlik/a.md:3 · kullanıcı 28 Eyl 06:47 · uç 9aacc462</p>');
  const r = sina(tmp); assert.notStrictEqual(r.status, 0); assert.match(r.stdout, /iç yol': [1-9]/);
});

test('kırmızı: genişletilmiş desenler (onarım 1) sayfaya eklenince kapı durur', () => {
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi2.html');
  writeFileSync(tmp, readFileSync(join(K, SAYFA[0]), 'utf8') + '<p>D-A2 · S14 · N6 gw3Zs3Zn · Strategic Marketing §9 · fiş 20260928-0738 · KARAR-logo-pil:104 · 28 Eyl 06:29 · BM vtt:244 · app/index.html:2540</p><div data-k="K646"></div>');
  const r = sina(tmp); assert.notStrictEqual(r.status, 0);
  for (const d of ['tasarım kodu', 'anayasa kodu', 'kaynak kimliği', 'bölüm işareti', 'fiş numarası', 'karar dosyası', 'gün ay saat', 'ders altyazı satırı', 'dosya:satır', 'data-k kodu'])
    assert.match(r.stdout, new RegExp(`'${d}': [1-9]`), d);
});

// Onarım 2 (denetçi E-APP 2. tur): kampüs yolu · numaralı iç belge · iç referans adı · tarihli iç kayıt · ölçüm saati
const YENI = ['kampüs yolu', 'iç belge adı', 'iç referans adı', 'tarihli iç kayıt', 'ölçüm saat damgası'];
test('kırmızı: mentor sayfasına onarım 2 izleri eklenince kapı durur', () => {
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi-mentor.html');
  writeFileSync(tmp, readFileSync(join(K, 'app/mentor/index.html'), 'utf8') + '<p>kampüs/Live-Captions&Screens/<Ad> · 02-ALTYAZI.md · TRW uygulamasının ölçümü · (28 Eyl kaynak izi kararları) · ölçülmüş (28 Eyl) · 2026-09-28 23:33</p>');
  const r = sina(tmp); assert.notStrictEqual(r.status, 0);
  for (const d of YENI) assert.match(r.stdout, new RegExp(`'${d}': [1-9]`), d);
});

test('kırmızı: onarım 2 öncesi uç (130dbd7d) /app sayfası KALDI, yeni basım GEÇTİ', (t) => {
  const g = spawnSync('git', ['show', '130dbd7d:app/index.html'], { cwd: K, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (g.status !== 0) { t.skip('git geçmişi yok (arşiv kopyası): eski uç okunamadı'); return; }
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'eski-uc.html');
  writeFileSync(tmp, g.stdout);
  const r = sina(tmp); assert.notStrictEqual(r.status, 0, 'eski uç geçmemeli');
  for (const d of ['kampüs yolu', 'iç referans adı', 'tarihli iç kayıt', 'ölçüm saat damgası']) assert.match(r.stdout, new RegExp(`'${d}': [1-9]`), d);
  const y = sina('app/index.html'); assert.strictEqual(y.status, 0, y.stdout);
});

// denetçi #203 r2 B2 · KİKS §EE2: kaynak kimliği kuralı tek kaynaktan — gizlilik.py kimlik_bul ile test/_kimlik.mjs kimlikBul aynı külliyatta aynı sonucu verir
// (bilinen kimlik her biçimde · listede olmayan sürüm adı muaf · listede olmayan kimlik biçimi yakalanır). /app süzgeci ve /robots ölçümü _kimlik.mjs'den okur.
test('kaynak kimliği: Python (gizlilik.py) ve JS (test/_kimlik.mjs) aynı kural · kırmızı kod biçimleri · sürüm adı yanlış alarm 0', async () => {
  const { kimlikBul } = await import('./_kimlik.mjs');
  const KULLIYAT = ['#XWobK9US', 'Kaynak.XWobK9US', 'XWobK9US-1', 'XWobK9US=ders', 'ders XWobK9US(1)', 'x.XWobK9US', '{gw3Zs3Zn: 1}', 'ders VyrcSmS5',
    'yeni Zq7TkW2x', 'adım XRBKfcUR', 'iPhone15 · MacBook2 · Galaxy23', 'WhatsApp · SusuTown · ReactDOM', 'const useState2 = 1;', 'N6 gw3Zs3Zn · D-B7 fibPdlDw'];
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kulliyat.json');
  writeFileSync(tmp, JSON.stringify(KULLIYAT));
  const py = execFileSync('python3', ['-c', "import sys,json; sys.path.insert(0,'tools/kur'); import gizlilik as g; print(json.dumps([[w for _, w in g.kimlik_bul(t)] for t in json.load(open(sys.argv[1]))]))", tmp], { cwd: K, encoding: 'utf8' });
  const js = KULLIYAT.map((t) => kimlikBul(t).map((x) => x.w));
  assert.deepStrictEqual(js, JSON.parse(py));
  for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) assert.ok(js[k].length >= 1, `${KULLIYAT[k]} yakalanmadı`);
  assert.deepStrictEqual(js[10], [], 'sürüm adı yanlış alarm');
  // kaynak sayfalarda (/app 7 · /robots kökü) iki taraf aynı sayıyı verir
  for (const f of ['app/index.html', 'app/uygulama/index.html', 'robots/index.html', 'robots/sistemler/index.html']) {
    const s = readFileSync(join(K, f), 'utf8');
    const n = Number(execFileSync('python3', ['-c', "import sys; sys.path.insert(0,'tools/kur'); import gizlilik as g; print(len(g.kimlik_bul(open(sys.argv[1],encoding='utf-8').read())))", f], { cwd: K, encoding: 'utf8' }));
    assert.strictEqual(kimlikBul(s).length, n, f);
  }
});
