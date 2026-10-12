// =============================================================================
// Tek prototip ADIM 4 · 5 fark + 375 bant + S10 karşılaştırma (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
// Kullanıcı 28 Eyl 06:35 (birebir): "en eskisini de mevcutu da protopi de birlikte gorerek hem de tek tek gorerek degerlendirmek
//   istiyorum / renkleri de tek tek yan yana gormek istriyorum" · 06:29 "claude iphone gibi görsel feedbackli ve düzenli olsun"
//   node --test test/tek-kars.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, k22Eski(y)), 'utf8');
const blok = (s) => { const m = s.match(/<style id="pb2-site">([\s\S]*?)<\/style><script id="pb2-site-js">([\s\S]*?)<\/script>/); return m ? { css: m[1], js: m[2] } : null; };

test('5 fark kapandı: menü simgesi · serif çekmece başı · arama yuvarlağı (X görünmez) · hesap + dar hap · itilen kart, karartma yok', () => {
  for (const y of ['index.html', 'robots.html', 'yatirimci.html', 'hakkimizda.html']) {
    const b = blok(oku(y)); assert.ok(b, y + ': pb2-site bloğu');
    assert.match(b.js, /pb2-uc/, y + ' menü simgesi');
    assert.match(b.js, /M4 6\.5h14M4 11h10\.5M4 15\.5h6\.5/, y + ' üç çizgi, boyları kısalır');
    assert.match(b.css, /\.pb2-cekmece-bas b\{[^}]*ui-serif/, y + ' serif başlık');
    assert.match(b.js, /pb2-ara[\s\S]*Sayfa ara/, y + ' arama yuvarlağı');
    // kullanıcı 7 Eki ("panelden baska yere tıklayınca kendisi kapanıyor"): Kapat × fareyle görünmez, klavye odağında görünür
    assert.match(b.css, /\.menu-panel \.menu-kapat\{position:absolute!important;width:1px!important/, y + ' X görünmez (klavye için var)');
    assert.match(b.js, /pb2-hesap[\s\S]*pb2-yeni/, y + ' alt: hesap + hap');
    assert.match(b.js, /pb2-kart/, y + ' kart');
    assert.doesNotMatch(b.js, /pb2-perde/, y + ' karartma perdesi 0');
    assert.match(b.css, /\.pb2-kart\{[^}]*box-shadow:0 0 0 100vmax var\(--pb2-cekmece\)/, y + ' kartın dışı çekmece renginde');
  }
});

test('menü: ilk satır recla.app/app girişi, sonra GEO robotu (05:49)', () => {
  const s = oku('index.html'), b = blok(s);
  assert.match(b.css, /\.menu-panel a\.giris\{order:-1/);
  const p = s.slice(s.indexOf('<nav id="menu-panel"'), s.indexOf('</nav>', s.indexOf('<nav id="menu-panel"')));
  const sira = [...p.matchAll(/<a[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(sira.slice(0, 2), ['/app', '/geo']);
});

test('375 bant: ana sayfa ve /app şeridinde durum satırı kesilmez (iki satır, sığan parça) · dar ekranda RECLA BEYNİ + MONEY IN çizilir', () => {
  const k = oku('prototip/beyin-katman.js');
  assert.match(k, /cw = kap \? kap\.clientWidth - 18 : 0;[\s\S]*sinir = Math\.min\(sinir, Math\.floor\(cw \/ \(fs \* \.62\)\) \* sat - 8\)/);
  assert.match(oku('app/index.html'), /html \.bb-app \.bb-durum span\{white-space:normal;text-overflow:clip/, '/app şeridi de iki satır');
  assert.match(k, /else \{ cy \+= 6; this\.yazi\(T\(\)\.baslik, 12, 8/);
  const b = blok(oku('index.html'));
  assert.doesNotMatch(b.css, /\.bb-ana \.bb-durum span\{white-space:nowrap/);
  // ONARIM 1 (S5): ana sayfa bandı öteki sayfaların küme bandı (robots türü, 1160 × 200) · robotlar · sistemler · araçlar bağlantıları
  assert.match(b.js, /setAttribute\("data-bb", "robots"\)/);
  assert.match(b.js, /bb-uclu[\s\S]*\/robots#sistemler[\s\S]*\/robots#araclar/);
});

test('Gezin haritasının en üstünde /karsilastirma', () => {
  const s = oku('prototip/serit.js'), v = JSON.parse(s.match(/^ {2}var V = (.+);$/m)[1]);
  assert.equal(v.harita.kars[2], '/karsilastirma');
  assert.match(s, /ic\.push\(s0, s1/);
});

// E dalgası e-karsilastirma (2 Eki · B34): sayfa durağan üreticiyle basılır (kur_tek_kars.py yeniden yazıldı; eski seçicili üretici
//   .onceki-20261002-e). Çekim kaydı tools/kur/kars-duragan.json; ayrıntılı kapılar test/kars-duragan.test.mjs.
test('S10 karşılaştırma sayfası: üretici sınaması yeşil, her hücre görsel ya da ████ + sebep', () => {
  assert.ok(existsSync(path.join(KOK, k22Eski('karsilastirma/index.html'))));
  const r = spawnSync('python3', ['tools/kur/kur_tek_kars.py', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const v = JSON.parse(oku('tools/kur/kars-duragan.json'));
  const bos = v.gorsel.filter((g) => !g.dosya && !g.sebep);
  assert.equal(bos.length, 0);
  const kayip = v.gorsel.filter((g) => g.dosya && !existsSync(path.join(KOK, k22Eski(g.dosya))));
  assert.deepEqual(kayip.map((g) => g.dosya), []);
  const h = oku('karsilastirma/index.html');
  assert.equal(h, h.replace('—', ''), 'em dash 0');
  assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, 'tek h1');
  assert.equal(h.includes('/Users/'), false, 'yerel dosya yolu 0');
});

test('kırmızı: sebepsiz boş hücre üreticiyi DURDURUR', () => {
  const kod = `
import json, sys, pathlib
sys.path.insert(0, 'tools/kur')
import kur_tek_kars as t
v = json.loads(pathlib.Path('tools/kur/kars-duragan.json').read_text())
g = v['gorsel'][0]; g['dosya'] = None; g.pop('sebep', None)
orig = pathlib.Path.read_text
def sahte(self, *a, **k):
    if self.name == 'kars-duragan.json': return json.dumps(v)
    return orig(self, *a, **k)
pathlib.Path.read_text = sahte
try:
    t.sayfa(); print('DURMADI')
except AssertionError as e:
    print('DURDU', str(e)[:80])
`;
  const r = spawnSync('python3', ['-c', kod], { cwd: KOK, encoding: 'utf8' });
  assert.match(r.stdout, /^DURDU/m, r.stdout + r.stderr);
});
