// /app kabuk üreticisi emekli · KİKS §EJ (19 Eki): kabuğun tek kaynağı depodaki app/index.html. Üreticinin (tools/kur/kur_tek_app.py) değerli
// kapıları burada doğrudan app/index.html üzerinde koşar; üretici kabuğu yazmaz; F5 "müşteri → aday" çevirisi düştü (§EC1).
//   1 · başlık kapısı: tek <title> ve tek <meta charset> baştaki yerinde; başlıkta "prototip" yok
//   2 · A20 (§EB2): görünür "prototip" 0 (üreticinin muaf listesi + kod içi rota adı); örnek kipte "örnek" işareti var
//   3 · gizlilik (§AS · §EE2 · §EI): tools/kur/gizlilik.py --sina app/index.html → iz 0
//   4 · §DL4: yol seçim paneli kodu (ParaTabaka · paraAc · yolSec · TOKEN_YOK) yorum dışında 0
//   5 · F5 düştü: üretici "müşteri"yi "aday"a çevirmez (kırmızı: eski F5 → "Adaylar" → RET) · 6 · üretici app/index.html'e yazmaz
//   node --test test/app-kabuk-uretici.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const SAYFA = 'app/index.html', URETICI = 'tools/kur/kur_tek_app.py';
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');

export function baslikIz(h) {
  const s = [];
  if ((h.match(/<title>/g) || []).length !== 1) s.push(`<title> ${(h.match(/<title>/g) || []).length}`);
  if (!h.startsWith('<!doctype html><html lang="tr"><head><meta charset="utf-8">') || (h.match(/<meta charset=/g) || []).length !== 1) s.push('meta charset başta tek değil');
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (!t.trim()) s.push('başlık boş');
  if (/prototip/i.test(t)) s.push(`başlıkta prototip: ${t}`);
  return s;
}
// üreticinin PROTOTIP_MUAF listesi (kur_tek_app.py) + kabuğun kod içi rota adı (yalnız düzenli ifade, görünmez)
const PROTOTIP_MUAF = /\/prototip\/|tip-prototip|prototip: \{sk: "daha"\}|d === "prototip"|Prototip: akış ve renk|PALET PROTOTİPİ|#a-prototip|\|prototip\)\$\//g;
export function prototipIz(h) {
  const t = yorumsuz(h).replace(PROTOTIP_MUAF, ' ');
  return [...t.matchAll(/prototip|PROTOT[İI]P/gi)].map((m) => t.slice(Math.max(0, m.index - 40), m.index + 48).replace(/\s+/g, ' '));
}
export const dl4Iz = (h) => (yorumsuz(h).match(/ParaTabaka|paraAc|yolSec|TOKEN_YOK/g) || []);

test('EJ2 · başlık kapısı: tek <title> ve tek meta charset baştaki yerinde; kırmızı: iki başlık · "Recla Prototip 4" → RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(baslikIz(h), []);
  assert.ok(baslikIz(h.replace('</title>', '</title><title>x</title>')).length >= 1);
  assert.ok(baslikIz(h.replace(/<title>[^<]*<\/title>/, '<title>Recla Prototip 4</title>')).length >= 1);
});

test('EJ2 · A20 (§EB2): görünür "prototip" 0, örnek kipte "örnek" işareti; kırmızı: "Prototip · örnek veri" → RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(prototipIz(h), []);
  assert.match(h, /\$\{ORNEK && h`<span className="[^"]*" data-ornek="">örnek<\/span>`\}/, 'örnek kipte "örnek" işareti');
  for (const k of ['<span>Prototip · örnek veri</span>', 'ui.bildir("Prototip: istek gönderilmedi")', '<small>prototipte okunmaz</small>'])
    assert.ok(prototipIz(h + k).length >= 1, k);
});

test('EJ2 · gizlilik (§AS · §EE2 · §EI): app/index.html iz 0; kırmızı: iç yol + kaynak kimliği eklenince kapı durur', () => {
  const sina = (f) => spawnSync('python3', [path.join(KOK, 'tools/kur/gizlilik.py'), '--sina', f], { cwd: KOK, encoding: 'utf8' });
  const r = sina(SAYFA); assert.equal(r.status, 0, r.stdout.slice(-400)); assert.match(r.stdout, /kalan iz 0/);
  const tmp = path.join(mkdtempSync(path.join(tmpdir(), 'kabuk-kapi-')), 'kirmizi.html');
  writeFileSync(tmp, oku(SAYFA) + '<p>Bilinc/orkestra/plan-anlik/a.md · N6 gw3Zs3Zn</p>');
  const k = sina(tmp); assert.notEqual(k.status, 0); assert.match(k.stdout, /'iç yol': [1-9]/); assert.match(k.stdout, /'kaynak kimliği': [1-9]/);
});

test('EJ2 · §DL4: yol seçim paneli kodu yorum dışında 0; kırmızı: function ParaTabaka geri gelirse RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(dl4Iz(h), []);
  assert.ok(dl4Iz(h.replace('</script>', 'function ParaTabaka() {}</script>')).length >= 1);
});

// F5: üreticinin musterisiz'i "müşteri"yi olduğu gibi bırakır; kırmızı örnek eski F5 (git geçmişindeki çeviri) "Adaylar" üretir → RET
const f5Cikti = (kok) => execFileSync('python3', ['-c', "import sys; sys.path.insert(0, sys.argv[1]); import kur_tek_app as t; print(t.musterisiz('Müşteriler · müşteri · İlk müşteri', False))", path.join(kok, 'tools/kur')], { cwd: kok, encoding: 'utf8' }).trim();
export const adayIz = (metin) => (metin.match(/(?<![\p{L}])[Aa]day\p{L}*/gu) || []);
test('EJ2 · F5 düştü: üretici "müşteri"yi çevirmez, f5_kelime.json okunmaz; kırmızı: eski F5 çevirisi "Adaylar" üretir → RET', (t) => {
  assert.equal(f5Cikti(KOK), 'Müşteriler · müşteri · İlk müşteri');
  assert.deepEqual(adayIz(f5Cikti(KOK)), []);
  const u = oku(URETICI);
  assert.doesNotMatch(u, /f5_kelime\.json'\)\.read_text|\(\[Mm\]\)üşteri|'ADAY' \+/, 'F5 çevirisi kodda');
  // kırmızı: F5'in kaldırılmadan önceki hâli (git geçmişi) geçici kopyada koşar
  const eski = spawnSync('git', ['show', '1b1bd160:' + URETICI], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (eski.status !== 0) { t.skip('git geçmişi yok (arşiv kopyası): eski üretici okunamadı'); return; }
  const T = mkdtempSync(path.join(tmpdir(), 'kabuk-f5-'));
  mkdirSync(path.join(T, 'tools/kur'), { recursive: true });
  writeFileSync(path.join(T, URETICI), eski.stdout);
  copyFileSync(path.join(KOK, 'tools/kur/f5_kelime.json'), path.join(T, 'tools/kur/f5_kelime.json'));
  const k = f5Cikti(T);
  assert.ok(adayIz(k).length >= 1, `eski F5 yakalanmadı: ${k}`);
  assert.match(k, /Adaylar/);
});

test('EJ1 · üretici app/index.html\'e yazmaz: kodda yazma 0, kapı var; koşulunca app/index.html bayt eşit kalır', () => {
  const u = oku(URETICI);
  assert.doesNotMatch(u, /\(K \/ 'app\/index\.html'\)\.write_text/, 'kabuğa yazma satırı');
  assert.match(u, /sys\.exit\('KİKS §EJ2: \/app kabuğunun tek kaynağı app\/index\.html; kur_tek_app\.py yazmaz/);
  const md5 = () => createHash('md5').update(readFileSync(path.join(KOK, SAYFA))).digest('hex');
  const once = md5();
  const r = spawnSync('python3', [URETICI], { cwd: KOK, encoding: 'utf8', timeout: 120000 });
  assert.notEqual(r.status, 0, 'üretici başarıyla bitmemeli');
  assert.equal(md5(), once, 'app/index.html değişti');
});
