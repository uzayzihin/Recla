// =============================================================================
// SUPERVISE · v7 ÇELİŞKİLERİ (şef 27 Eyl 23:2x, Pazartesi sayfaları robotu ölçümü)
//   node --test test/supervise-celiski.test.mjs
//
// Basılı pilot anlaşması v7 (Bilinc/recla/kararlar-24eyl/supervise-paket/PILOT-ANLASMASI-v7.md) ile /supervise sayfaları arasında
// üç çelişki kaldı; üçünde de v7 doğru:
//   (2) "Tarih verilmez."  ↔ v7 §3 "Kurulum 14 takvim günüdür … ölçümü 14. gün yapmaktır"
//   (3) Bing "site Search Console'dan içe aktarılır"  ↔ v7 §2 m.8 "onayınızla eklenen doğrulama dosyasıyla kaydedilir"
//   (4) "Henüz bir randevu yok" + recla.app/randevu düğmesi  ↔ v7 §8 (iki görüşme tarihi görüşmede yazılır; onay, görüşme sonrası
//       özet e-postasına "Onaylıyorum" cevabı)
// Üretici tools/kur/kur_musteri.py bu cümleleri v7'den okur (sozlesme_oku); v7'de dayanak cümlesi yoksa basım DURUR. Bing
// cümlesinde "ücretsiz" sıfatı sayfaya girmez (fiyat kapısı "ücret" gövdesini durdurur); yöntem v7 ile aynı.
// Kırmızı: main @0c02098 basımında (2) 3 sayfada · (3) 2 sayfada · (4) e-postada ve düğme 5 sayfada vardı (16/17 düştü). Öz-denetim
// onarımı (28 Eyl, #102 sonrası): main @958c696 basımında 6/20 düşer (onay cümlesi · okunur · v7 ek süre).
// =============================================================================
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OLCUM_KOK = process.env.RECLA_OLCUM_KOK || path.join(os.homedir(), 'Documents', '$');
const V7 = path.join(OLCUM_KOK, 'Bilinc', 'recla', 'kararlar-24eyl', 'supervise-paket', 'PILOT-ANLASMASI-v7.md');
const SAYFA = ['index', 'e-posta', 'next-steps', 'musteri-ozet', 'working-robots'];
const oku = (a) => fs.readFileSync(path.join(KOK, 'supervise', `${a}.html`), 'utf8');
const say = (s, p) => s.split(p).length - 1;

// Görünen metin: betik, stil ve kaynak izi çipi çıkar, etiket boşluk, boşluk teklenir.
const gorunen = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<code class="k">[^<]*<\/code>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const YASAK = [
  ['(2) tarih', 'Tarih verilmez'],
  ['(2) gün yazılmıyor', 'gün yazılmıyor'],
  ['(3) Bing içe aktarma', "Search Console'dan içe aktarılır"],
  ['(4) randevu yok', 'Henüz bir randevu yok'],
  ['(4) randevu düğmesi', 'recla.app/randevu'],
  ['(4) inceleme saati', 'incelemenin saati'],
  ['(4) gün ve saat seçimi', 'Gün ve saati siz seç'],
  ['öz-denetim: kırık fiil', 'birlikte yürünür'],
];

for (const [ad, s] of YASAK) {
  test(`${ad}: "${s}" beş sayfada 0`, () => {
    const bulunan = SAYFA.map((a) => [a, say(gorunen(oku(a)) + oku(a), s)]).filter(([, n]) => n);
    assert.deepEqual(bulunan, []);
  });
}

const GEREKEN = [
  ['(2) /supervise Sıradaki', 'index', 'Sonuç sözü verilmez; ölçüm 14. gün yapılır.'],
  ['(2) e-posta İstenen sonuç', 'e-posta', 'Sonuç sözü verilmez; ölçüm 14. gün yapılır.'],
  ['(2) next-steps Zaman', 'next-steps', 'Sonuç sözü verilmez; ölçüm 14. gün yapılır. Kurulum 14 takvim günüdür. Onayınızı ya da bir değişikliğin sitenize eklenmesini beklerken geçen günler ve "Durdur" ile duraklatılan günler süreye eklenir.'],
  ['(4) /supervise son bölüm fiili (öz-denetim)', 'index', 'Pilotun kapsamı ve karşılığı 28 Eylül görüşmesinde birlikte okunur.'],
  ['(4) next-steps son bölüm', 'next-steps', 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
  ['(3) e-posta 7. satır', 'e-posta', "Bing ayrı yetki istemez; site Bing'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir."],
  ['(3) next-steps Sizden gereken', 'next-steps', "Bing ayrı yetki istemez; site Bing'in paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir"],
  ['(4) e-posta 8. satır', 'e-posta', 'Sonraki görüşme 28 Eylül görüşmesinde iki tarih yazılır: pilot ortasında kısa ara görüşme ve 14. günden sonra 15 dakikalık karar görüşmesi.'],
  ['(4) e-posta son bölüm', 'e-posta', 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
  ['(4) /supervise son bölüm', 'index', 'Onay, 28 Eylül görüşmesinden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla verilir; pilot bu cevapla başlar.'],
];

for (const [ad, a, s] of GEREKEN) {
  test(`${ad}: v7 cümlesi ${a} sayfasında 1`, () => {
    assert.equal(say(gorunen(oku(a)), s), 1, s);
  });
}

test('(4) düğme yok: beş sayfada pill ve alt çubuk 0', () => {
  for (const a of SAYFA) {
    assert.equal(say(oku(a), 'class="pill"'), 0, a);
    assert.equal(say(oku(a), 'class="alt-cubuk"'), 0, a);
  }
});

test('v7 dayanakları kaynakta birebir (üretici bunları okur)', { skip: !fs.existsSync(V7) && 'v7 yok (başka makine)' }, () => {
  const v7 = fs.readFileSync(V7, 'utf8');
  for (const s of ['Kurulum 14 takvim günüdür', 'ölçümü 14. gün yapmaktır',
    "site Bing'in ücretsiz paneline, onayınızla eklenen doğrulama dosyasıyla kaydedilir",
    'görüşme sonrası özet e-postasına "Onaylıyorum" cevabı; pilot bu cevapla başlar', '28 Eylül görüşmesinden sonra',
    '"Durdur" ile duraklatılan günler süreye eklenir',
    '| Ara görüşme (pilot ortasında, kısa) | ____ |', '| Karar görüşmesi (14. günden sonra, 15 dk) | ____ |']) {
    assert.ok(v7.includes(s), s);
  }
});
