// /zincir önizleme sayfası kapısı (E dalgası · zincir-onizleme): yayına giden dosyada gizlilik sızıntısı 0, izin dışı renk 0,
//   yasak kelime 0, iç bağlar beklenen yollarda, sitemap'te yok. Her denetçi kırmızı örnekle sınanır (kapı kör değil).
//   node --test test/zincir-onizleme.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAYFA = readFileSync(join(K, 'zincir/index.html'), 'utf8');

// GİZLİLİK: iç dosya yolu · "(Mac'te)" · iç defter/fiş başlığı · commit kısaltması · kullanıcı saat damgası · iç unvan
const GIZLI = [
  ['iç yol', /(Bilinc\/|Robotlar\/|eylem-defteri|plan-anlik|\/Users\/|cikti\/2026|\.md:\d+)/],
  ['Mac', /\bMac'?te\b|bu Mac|ustareader|thereader/i],
  ['defter başlığı', /\b(LOCAL ·|WORKTREE ·|DENETİM ·|TEK A\b|ÜRETİM ·|ONARIM ·|fiş )/],
  ['commit', /(?<![#\w])[0-9a-f]{7,12}(?![\w])/],
  ['kullanıcı saati', /(kullanıcı|senin|sözün)[^<]{0,40}\b\d{1,2}[:.]\d{2}|\b\d{1,2}:\d{1,2}x\b/i],
  ['iç unvan', /Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|First Systemized|(^|[^\p{L}])şef([^\p{L}]|$)/iu],  // Türkçe harfte \b YOK (CLAUDE.md §1)
];
const metin = h => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
const sizinti = h => GIZLI.filter(([, r]) => r.test(h)).map(([ad]) => ad);

test('gizlilik: sayfada iç yol, Mac, defter başlığı, commit, kullanıcı saati, iç unvan yok', () => {
  assert.deepEqual(sizinti(SAYFA), []);
});

test('gizlilik kırmızı örnek: her kalıp kendi sızıntısını yakalar', () => {
  const ornek = {
    'iç yol': 'kaynak Bilinc/orkestra/plan-anlik/x.md:12',
    'Mac': 'Kod bu Mac\'teki öbür kullanıcıda (ustareader)',
    'defter başlığı': 'LOCAL · Fişi uygula',
    'commit': 'uç 9aacc462 birleşti',
    'kullanıcı saati': 'senin 2 Ekim 01:55 sözün',
    'iç unvan': 'iki bağlantı şef kararıyla kaldı',
  };
  for (const [ad, s] of Object.entries(ornek)) assert.ok(sizinti(s).includes(ad), `${ad} yakalanmadı: ${s}`);
});

// RENK: yalnız PPB (Recla Beyni beyin/index.html ∪ Claude iPhone pb2_katman.src.css); #FF0033 / #E0002E hiçbir yerde yok
const hexler = t => [...t.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)].map(m => { let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return h; });
const gorunur = t => t.replace(/<(mask|clipPath|defs|symbol)\b[\s\S]*?<\/\1>/g, '');
const IZIN = new Set([...hexler(gorunur(readFileSync(join(K, 'beyin/index.html'), 'utf8'))), ...hexler(readFileSync(join(K, 'tools/kur/pb2_katman.src.css'), 'utf8')), 'F3F3F0', '111111', '6E6D68']);
const izinDisi = h => [...new Set(hexler(h))].filter(x => !IZIN.has(x));

test('renk: sayfadaki her hex PPB kümesinde; #FF0033 ve #E0002E yok', () => {
  assert.deepEqual(izinDisi(SAYFA), []);
  assert.ok(!/#FF0033|#E0002E/i.test(SAYFA));
  assert.ok(!/#000000|#000\b|rgba?\(0,\s*0,\s*0/i.test(SAYFA), 'saf siyah');
});

test('renk kırmızı örnek: zincir sitelerinin kendi renkleri ve kırmızı izin dışı sayılır', () => {
  assert.deepEqual(izinDisi('a{color:#C85A17}b{color:#2DD4A8}c{color:#FF0033}'), ['C85A17', '2DD4A8', 'FF0033']);
});

// DİL: "müşteri" yok · "ders" tabiri yok (Kaynak İzi) · uzun tire yok
const gorunenMetin = metin(SAYFA).replace(/<[^>]+>/g, ' ');
test('dil: müşteri 0 · ders tabiri 0 · uzun tire 0 · Kaynak İzi var', () => {
  assert.equal((gorunenMetin.match(/müşteri/gi) || []).length, 0);
  assert.equal((gorunenMetin.match(/(^|[\s«(])ders/gi) || []).length, 0);
  assert.equal((SAYFA.match(/—/g) || []).length, 0);
  assert.ok((gorunenMetin.match(/Kaynak İzi/g) || []).length >= 10);
});

test('dil kırmızı örnek: ders tabiri ve müşteri yakalanır', () => {
  const s = 'Ders HmSdY9kP: alıntı · müşteri kelimesi';
  assert.ok(/(^|[\s«(])ders/i.test(s) && /müşteri/i.test(s));
});

// GEZİNME: ana sayfa, /app ve üç zincir sitesi bağlı; görseller diskte var; sitemap'te /zincir yok; noindex var
test('gezinme: ana sayfa · /app · üç zincir sitesi bağlı, görseller var, sitemap dışı', () => {
  const baglar = new Set([...SAYFA.matchAll(/href="([^"]+)"/g)].map(m => m[1]));
  for (const y of ['/', '/app', '/zincir/pcssoft', '/zincir/cryptohighway', '/zincir/uzayzihin']) assert.ok(baglar.has(y), y);
  const gorseller = [...SAYFA.matchAll(/src="(\/zincir\/gorsel\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(gorseller.length, 14);
  for (const g of gorseller) assert.ok(existsSync(join(K, g)), g);
  assert.ok(/<meta name="robots" content="noindex">/.test(SAYFA));
  assert.ok(!/\/zincir/.test(readFileSync(join(K, 'sitemap.xml'), 'utf8')));
});
