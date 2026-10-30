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
// KİKS §EO · §EQ: tek /app kabuğu ve betikleri + /app/sistem/focus sayfaları ve dosyaları (denetçi #220 ✗2: Focus iz çipleri §EM1 biçimine,
// iç kodlu HTML yorumları kalktı). Eski kardeş sayfalar arşivde, adresleri /app'e yönlenir.
const SAYFA = ['app/index.html', 'assets/app-oturum.js', 'assets/app-kabuk-veri.js', 'assets/app-kabuk-claude.js', 'assets/app-kabuk-onay.js', 'assets/app-kabuk-ayarlar.js', 'assets/app-kabuk-karsilama.js', 'assets/app-kabuk-kurulum.js', 'assets/magician-app.js', 'assets/magician-app.css', 'assets/app-hizmet.json',
  'app/sistem/focus/index.html', 'app/sistem/focus/bagla/index.html', 'app/sistem/focus/erisim/index.html',
  'app/sistem/focus/degisiklik/index.html', 'app/sistem/focus/kopru/index.html', 'app/sistem/focus/rapor/index.html',
  'assets/m-app-focus.css', 'assets/m-app-focus-erisim.js', 'assets/m-app-focus-kopru.js', 'assets/m-app-focus-veri.js',
  'assets/app-isletme.js', 'assets/app-isletme.json'];   // işletme katmanı ve kamuya açık ölçüm dosyası (E5 E7 E8 E11)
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
test('kırmızı: kabuğa onarım 2 izleri eklenince kapı durur', () => {
  const tmp = join(mkdtempSync(join(tmpdir(), 'gizlilik-')), 'kirmizi-kabuk.html');
  writeFileSync(tmp, readFileSync(join(K, 'app/index.html'), 'utf8') + '<p>kampüs/Live-Captions&Screens/<Ad> · 02-ALTYAZI.md · TRW uygulamasının ölçümü · (28 Eyl kaynak izi kararları) · ölçülmüş (28 Eyl) · 2026-09-28 23:33</p>');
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
