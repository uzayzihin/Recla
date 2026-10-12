// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/ppb-palet.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/ppb-palet.test.mjs
// =============================================================================
// Palet anahtarı + PPB (tek prototip ADIM 2 · YALNIZ PROTOTİP)
// Kullanıcı 29 Eyl 04:17: "bir de renk paletlerine PPB ekle p1 p2 p3 p4 falan var ya renk paletlerinde / orada bir de
// rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde."
// Üretici: tools/kur/kur_ppb.py. Bu test üreticiden BAĞIMSIZ ölçer: basılı anahtar betiğini sahte tarayıcıda koşturur,
// AA oranını burada ayrıca hesaplar (Python'a güvenmez), kapıyı bozuk kopyayla sınar (--kirmizi, yazılan dosya 0).
//   node --test test/ppb-palet.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from '../_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const oku = (d) => fs.readFileSync(path.join(KOK, k22Eski(d)), 'utf8');
const py = (...a) => spawnSync('python3', ['tools/kur/kur_ppb.py', ...a], { cwd: KOK, encoding: 'utf8' });

// basılı sayfadaki anahtar betiği (rc-proto bloğunun ilk <script>'i)
function anahtar(dosya) {
  const s = oku(dosya);
  const m = s.match(/<!--rc-proto--><script>([\s\S]*?)<\/script>/);
  assert.ok(m, dosya + ': rc-proto anahtarı yok');
  return m[1];
}

// sahte tarayıcı: location + localStorage + matchMedia + history → <html> öznitelikleri
function kos(js, { yol = '/', arama = '', hash = '', kayit = null, koyu = false, cerceve = false } = {}) {  // cerceve: karşılaştırma iframe'i (F1: URL/kayıt yalnız orada)
  const oz = {}; const depo = new Map(); if (kayit !== null) depo.set('rc-proto', kayit);
  let adres = yol + arama + hash;
  const ctx = {
    location: { search: arama, pathname: yol, get hash() { return adres.includes('#') ? adres.slice(adres.indexOf('#')) : ''; } },
    localStorage: { getItem: (k) => (depo.has(k) ? depo.get(k) : null), setItem: (k, v) => depo.set(k, String(v)) },
    matchMedia: () => ({ matches: koyu }),
    history: { replaceState: (_a, _b, u) => { adres = u; } },
    document: { documentElement: { setAttribute: (k, v) => { oz[k] = v; }, getAttribute: (k) => (k in oz ? oz[k] : null) } },
    URLSearchParams,
    sessionStorage: { getItem: () => '1', setItem: () => {} },
  };
  ctx.window = cerceve ? { self: 1, top: 2 } : (() => { const w = {}; w.self = w; w.top = w; return w; })();
  vm.runInNewContext(js, ctx);
  return { oz, depo: depo.get('rc-proto') ?? null, adres };
}


test('F1 · doğrudan açılış tek sürüm: ?palet= ?tema= ve kayıtlı seçim yok sayılır (yalnız karşılaştırma bağlamında okunur)', () => {
  for (const [dosya, yol] of [['index.html', '/'], ['app/index.html', '/app'], ['robots.html', '/robots']]) {
    const r = kos(anahtar(dosya), { yol, arama: '?palet=p4&tema=koyu', kayit: '{"v":2,"palet":"p0","tema":"koyu"}' });
    assert.equal(r.oz['data-pp'], 'ppb', dosya); assert.equal(r.oz['data-theme'], undefined, dosya);
  }
  assert.equal(kos(anahtar('index.html'), { yol: '/karsilastirma', arama: '?palet=p4' }).oz['data-pp'], 'p4', '/karsilastirma URL anahtarını okur');
});

test('üretici · --sina: basılı hâl üreticiyle aynı (değişecek sayfa 0), kapılar yeşil', () => {
  const r = py('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /basamak kapısı: \d+ jeton × durum · kaybeden 0/);
  assert.match(r.stdout, /değişecek sayfa 0 · yazılan dosya 0/);
});
