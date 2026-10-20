// K50 · robot sayımında GERÇEK tekrarların birleşmesi (tools/kur/envanter.py tekrar_birlestir) · 27 Eyl 2026.
//
// Neden: 1281 robotun içinde bir denetimin on turu on robot, kart:001 … kart:110 toplu işi 110 robot sayılıyordu (öz-denetim 1
// @fbc740a A3). Ders kararları 8 / K50: "Dont downplay your stuff, but also dont inflate" · "Lying is never allowed." · "whether
// they are true duplicates". Yalnız iki gerçek tekrar birleşir (N. TUR · sıra numaralı etiket serisi); ayrı işler ayrı kalır.
// Her kural için kırmızı örnek (kural bozulursa düşer) + YANLIŞ birleşmeyi yakalayan örnekler (gevşetilen kural düşer).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { sinirliSpawnSync } from './_alt-surec.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENV = JSON.parse(readFileSync(path.join(KOK, 'tools/kur/envanter-son.json'), 'utf8'));

const satir = (ad, ilk = '2026-09-20T22:00:00', kaynak = 'is_akisi', kosu = 1) =>
  ({ ad, kosu, asistan: 0, kaynak: [kaynak], sahip: ['reader'], ilk, son: ilk, gizli: 0, alt: [] });

function birlestir(satirlar) {
  const r = sinirliSpawnSync('python3', ['-c', 'import sys, json; sys.path.insert(0, "tools/kur"); import envanter as E; '
    + 'g, o = E.tekrar_birlestir(json.load(sys.stdin)); print(json.dumps({"g": g, "o": o}, ensure_ascii=False))'],
  { cwd: KOK, input: JSON.stringify(satirlar), encoding: 'utf8' }, 60_000, 2);   // 2 × 60 sn: _alt-surec.mjs deneme notu
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}
const adlar = (g) => g.map((x) => x.ad).sort();

test('kırmızı: N. TUR birleşir (aynı fiş, yalnız tur eki farklı) · koşu toplanır, ayrı asistan sayılmaz', () => {
  const { g, o } = birlestir([satir('ÖZ-DENETİM · F7 · 1. TUR · magician standardı 12. satır.', '2026-09-22T10:00:00'),
    satir('ÖZ-DENETİM · F7 · 2. TUR · magician standardı 12. satır.', '2026-09-22T11:00:00', 'is_akisi', 2),
    satir('ÖZ-DENETİM · F7 · 3. TUR · magician standardı 12. satır.', '2026-09-22T12:00:00')]);
  assert.deepEqual(adlar(g), ['ÖZ-DENETİM · F7 · 1.–3. TUR · magician standardı 12. satır.']);
  assert.equal(g[0].kosu, 4); assert.equal(g[0].asistan, 0); assert.equal(g[0].birlesen, 3); assert.equal(g[0].kural, 'tur');
  assert.equal(o.tur_grup, 1);
});

test('kırmızı: kart:NNN birleşir (sıra numaralı etiket serisi, tek toplu iş)', () => {
  // denet:001–110 gibi birkaç eksik numara yoğunluk sınırında kalır (en büyük − en küçük + 1 ≤ üye × 1,1): 11 üye, 1–12
  const nu = ['001', '002', '003', '004', '005', '006', '007', '008', '009', '010', '012'];
  const { g, o } = birlestir(nu.map((n, i) => satir(`kart:${n}`, `2026-09-20T22:${String(10 + i)}:00`)));
  assert.deepEqual(adlar(g), ['kart:001–012']);
  assert.equal(g[0].kosu, 11); assert.equal(g[0].kural, 'seri'); assert.equal(o.seri_uye, 11);
  // seyrek seri (4 üye, 1–5 aralığı: 5 > 4,4) birleşmez
  assert.equal(birlestir(['001', '002', '003', '005'].map((n) => satir(`kart:${n}`))).g.length, 4);
});

test('kırmızı: harf önekli seri birleşir (kart:E · kart:M · denet:D); farklı önek AYRI seridir (denetçi @016dec2)', () => {
  const seri = (et, on, n, saat) => Array.from({ length: n }, (_, i) => satir(`${et}:${on}${String(i + 1).padStart(3, '0')}`, `2026-09-21T${saat}:${String(i % 60).padStart(2, '0')}:00`));
  const { g, o } = birlestir([...seri('kart', 'E', 5, '02'), ...seri('kart', 'M', 4, '03'), ...seri('denet', 'D', 3, '04'), ...seri('kart', '', 3, '05')]);
  assert.deepEqual(adlar(g), ['denet:D001–D003', 'kart:001–003', 'kart:E001–E005', 'kart:M001–M004']);
  assert.equal(o.seri_grup, 4); assert.equal(o.seri_uye, 15);
  // iki farklı önekin karışımı tek seri olmaz: E001, E002 + M003 → E serisi (2) + M tek satır
  const k = birlestir([satir('kart:E001'), satir('kart:E002'), satir('kart:M003')]).g;
  assert.deepEqual(adlar(k), ['kart:E001–E002', 'kart:M003']);
  // küçük harf önek (denetle:g1 gibi, ayrı hedef olabilir) birleşmez
  assert.equal(birlestir([satir('denetle:g1'), satir('denetle:g2')]).g.length, 2);
});

test('kırmızı: ayrı iş birleşmez (başka hedef numarası · aralıklı sonek · maskeli ikiz · başka gövde · eksiz ikiz · TURU)', () => {
  const { g } = birlestir([
    satir('onar:42', '2026-09-24T05:43:00'), satir('onar:51', '2026-09-24T05:43:00'),        // iki ayrı değişikliğin onarımı
    satir('onar:55-3', '2026-09-24T13:31:00'), satir('onar:55-4', '2026-09-24T14:17:00'),  // aralıklı sonek: belirsiz, birleşmez
    satir('ölç:████ · 1/2'), satir('ölç:████ · 2/2'),                                       // süzgeçte aynı görünen ayrı görevler
    satir('ÖZ-DENETİM 1. TUR · dal a · magician standardı 12. satır.'),
    satir('ÖZ-DENETİM 2. TUR · dal b · magician standardı 12. satır.'),                   // gövde farklı: ayrı fiş
    satir('ÖZ-DENETİM · magician standardı 12. satır.'),
    satir('ÖZ-DENETİM 2. TUR · magician standardı 12. satır.'),                            // eksiz genel ad başka fiş olabilir
    satir('ÖZ-DENETİM · terim · DÜZELTME TURU'), satir('ÖZ-DENETİM · terim · 1. TUR'),       // "TURU" tur eki değil
  ]);
  assert.equal(g.length, 12, adlar(g).join(' | '));
  assert.ok(g.every((x) => !x.birlesen), adlar(g).join(' | '));
});

test('kırmızı: yanlış birleşme yakalanır (farklı kaynak · 12 saati aşan seri · seyrek numara)', () => {
  const { g } = birlestir([
    satir('sına:1', '2026-09-23T11:00:00', 'is_akisi'), satir('sına:2', '2026-09-23T11:05:00', 'alt_ajan'),  // görev tipi farklı
    satir('kart:001', '2026-09-20T22:00:00'), satir('kart:002', '2026-09-21T23:00:00'),                     // tek toplu iş değil
    satir('güncelle:1', '2026-09-24T10:00:00'), satir('güncelle:52', '2026-09-24T10:01:00'),                // 1 ve 52: sıra değil
  ]);
  assert.equal(g.length, 6, adlar(g).join(' | '));
});

test('yeşil: birleştirme ikinci kez uygulanınca değişiklik 0 (birleşmiş satır yeniden gruplanmaz)', () => {
  const { g, o } = birlestir(ENV.gorev_robotlari);
  assert.equal(o.once, o.sonra);
  assert.equal(g.length, ENV.gorev_robotlari.length);
});

test('yeşil: kayıtlı envanter · koşu korunur, sayılar tutarlı, ayrı işler ayrı kaldı', () => {
  const S = ENV.sayilar, gr = ENV.gorev_robotlari;
  assert.equal(gr.reduce((t, x) => t + x.kosu, 0), S.gorev_kosu);                        // koşu sayısı değişmedi
  assert.equal(gr.reduce((t, x) => t + (x.birlesen || 1), 0), S.gorev_ad);                // her görev adı bir satırda
  assert.equal(S.robot_ham - S.robot, S.gorev_ad - S.gorev_robot);
  assert.equal(S.birlesen_grup, gr.filter((x) => x.birlesen).length);
  assert.equal(S.birlesen_grup, S.birlesen_tur + S.birlesen_seri);
  const ad = new Set(gr.map((x) => x.ad));
  for (const ayri of ['onar:42', 'onar:51', 'sına:42', 'sına:51', 'öz-denetim:42', 'öz-denetim:51']) assert.ok(ad.has(ayri), `${ayri} ayrı robot kalmalı`);
  assert.ok(ad.has('kart:001–110') && !ad.has('kart:001'), 'kart serisi tek robot olmalı');
  for (const [seri, ilk] of [['kart:E001–E059', 'kart:E001'], ['kart:M001–M085', 'kart:M001'], ['denet:D001–D035', 'denet:D001']]) {
    assert.ok(ad.has(seri) && !ad.has(ilk), `${seri} tek robot olmalı`);
  }
  assert.ok(![...ad].some((a) => /^(?:kart|denet):[A-Z]?\d+$/.test(a)), 'kart/denet serisinden birleşmemiş satır kaldı');
  assert.ok(gr.filter((x) => / · \d+\/\d+$/.test(x.ad)).every((x) => !x.birlesen), 'maskeli ikiz birleşmiş');
});
