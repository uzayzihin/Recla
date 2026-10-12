// =============================================================================
// İsim göçü kapısı · kullanıcı 28 Eyl 18:02 (birebir): "Reader Claude'un adı Recla olsun." · fiş 20260928-1805 (YALNIZ PROTOTİP)
// Depodaki izli metin dosyalarını tools/kur/isim_gocu.py'den (tek dönüştürücü, tek sayaç) geçirir: robotun eski adı
// (Reader Claude · Reader Claud · Reader Robot · Reader Move · tek başına Reader) 0. Sayılmaz: "The Reader" (insan) ·
// "Your Reader" (ders adı) · kullanıcı sözü alıntısı · tarihsel kayıt yolları (TARIHSEL; c sınıfı, dokunulmaz).
//   node --test test/isim-gocu.test.mjs
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARAC = path.join(KOK, k22Eski('tools'), 'kur', 'isim_gocu.py');
const kos = (...a) => spawnSync('python3', [ARAC, ...a], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 });
// c sınıfı: uygulanmış göçler, oturum günlükleri, arşiv, eski akışlar, çıktı dökümleri, anlık envanter kesiti
// robots/hareket/gun/: eylem defterinin günlük yayın paketi (oturum günlüğü, c sınıfı). Satırlar o günün kaydı; göçün kendisini
// anlatan satırlar da var ("şef adı Reader … → Recla"): çevrilirse kayıt anlamını yitirir. Tek prototip 29 Eyl.
const TARIHSEL = /^(supabase\/migrations\/|docs\/|outputs\/|n8n-workflows\/_eski\/|implementation_|infra\/teshis|tools\/kur\/_eski\/|tools\/kur\/envanter-son\.json|robots\/hareket\/gun\/|test\/kanit\/)/;   // test/kanit: ölçüm kanıtı (eski sitenin OCR/ekran okuması, birebir kalır; birleştirici e-zincir-onizleme)
// eski adı TANIMLAMAK zorunda olan iki dosya (dönüştürücü ve bu test): ayrı sayılır, kapıdan muaf
const TANIM = new Set(['tools/kur/isim_gocu.py', 'test/isim-gocu.test.mjs']);
const METIN = /\.(html|js|mjs|ts|py|json|md|txt|css|sql|sh|xml|webmanifest|yml|yaml)$/;

test('isim_gocu --sina: ek dönüşümleri, özel cümleler, korunan alıntı', () => {
  const r = kos('--sina');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /kırmızı 0$/m);
});

test('depodaki bütün metin dosyaları (tarihsel kayıt hariç): robotun eski adı 0', () => {
  const ls = spawnSync('git', ['ls-files'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n');
  const dosyalar = ls.filter((f) => f && METIN.test(f) && !TARIHSEL.test(f) && !TANIM.has(f));
  assert.ok(dosyalar.length > 100, `taranan dosya ${dosyalar.length}`);
  const r = kos('--say', ...dosyalar);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^kalan eski ad: 0$/m);
});

// 29 Eyl (main göçü): /app SSS başlığı "<span>Re</span>ader <span>Cla</span>ud kim?" satır desenine girmedi, ekranda eski ad
// kaldı. HTML etiketleri sökülerek de sayılır.
test('HTML dosyaları etiketleri sökülünce de: robotun eski adı 0 (bölünmüş ad)', () => {
  const ls = spawnSync('git', ['ls-files', '*.html'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n');
  const dosyalar = ls.filter((f) => f && !TARIHSEL.test(f));
  assert.ok(dosyalar.length > 50, `taranan dosya ${dosyalar.length}`);
  const r = kos('--say', '--etiketsiz', ...dosyalar);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^kalan eski ad: 0$/m);
});
