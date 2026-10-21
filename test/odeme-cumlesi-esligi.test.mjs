// Ödeme cümlesi eşliği kapısı: ödeme sözü taşıyan her yüzey /kosullar'daki onaylı cümleyi bayt bayt aynı yazar.
//
// Neden (FIYAT-YENIDEN.md §4 5.13, PR-ödeme düzeni kural 1 ve 7): b13d4d3'te dört yüzey ödeme için dört ayrı söz taşıyordu:
// /kosullar ve /kvkk "Stripe altyapısı üzerinden işlenir", /yatirimci k162 "İlk tahsilat 7 ile 14 gün sonra.", /app
// "Self-serve billing yakında". Stripe Türk şirketine hesap açmıyor, Recla çevrim içi ödeme almıyor. Tek ödeme cümlesinin tek
// kaynağı kosullar.html; öbür yüzeyler ona eşitlenir. Kullanıcı ya da hukukçu bir sözcük değiştirirse bu kapı öbürlerini durdurur.
//
// Metin birimleri dosyaya göre (Onarım 5, D1):
//   (a) kosullar.html · kvkk.html: görünür metin (<script> ve <style> silinir).
//   (b) yatirimci.html: görünür metin + TR sözlüğü (`var TR={…}` betikten çıkarılır, JSON olarak çözülür, her değer ayrı).
//       EN sözlüğü eşitliğe girmez: EN çeviridir.
//   (c) app/index.html + assets/magician-app.js: kaynak olduğu gibi (tek /app kabuğu; bugün ödeme cümlesi taşımaz, en az 0).
// Aday: "çevrim içi ödeme" gövdesini taşıyan cümle. Arama katlanmış uzayda (rcTrKatla eşdeğeri), `\b` yok (Recla/CLAUDE.md
// §1 · §2). Cümle sınırı nokta, soru, ünlem ve HTML etiketi; (c)'de ters tırnak ve çift tırnak da. Noktalı virgül ve tek tırnak
// sınır değil (tek cümlede iki noktalı virgül var; "Recla'ya" Türkçe kesme). Eşitlik katlamasız: tek harf farkı da düşer.
// Her birimde en az aday sayısı var: sayfa yeniden yazılır da kalıp tutmazsa kapı sessizce geçmez, durur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { k22Eski, k22Yeni, k22Dil } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = ['kosullar.html', 'kvkk.html', 'yatirimci.html', 'app/index.html', 'assets/magician-app.js'];
const KAYNAK_BIRIM = 'kosullar.html · görünür metin';
const EN_AZ = {
  'kosullar.html · görünür metin': 1,
  'kvkk.html · görünür metin': 1,
  'yatirimci.html · görünür metin': 1,
  'yatirimci.html · TR sözlüğü': 1,
  // KİKS §EO: tek /app kabuğu ödeme cümlesi taşımaz (eski ikinci kabuğun 4.12 · 4.16 · 4.20 pencereleri arşivde); yazılırsa eşit olmalı
  'app/index.html · kaynak': 0,
};

// app/index.html rcTrKatla ile aynı: aksan silinir, İ · I · ı · i hepsi i.
const katla = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase();
// Gövde katlanmış yazılır. "çevrimiçi" bitişik yazımı da aday olur, eşitlikte düşer.
const GOVDE = /cevrim\s*ici\s+odeme/;
const SINIR = /<[^<>]*>|[.?!]/;
const SINIR_KAYNAK = /<[^<>]*>|[.?!`"]/;
const gorunur = (s) => s.replace(/<script[\s>][\s\S]*?<\/script>/g, '').replace(/<style[\s>][\s\S]*?<\/style>/g, '');

// `var TR={…}` nesnesini dizgi ve kaçış bilerek ayraç sayımıyla keser, JSON olarak çözer. Çözülemezse null.
function trSozlugu(s) {
  const i = s.indexOf('var TR=');
  if (i < 0) return null;
  const bas = s.indexOf('{', i);
  let derin = 0, dizgi = false, kacis = false;
  for (let k = bas; k >= 0 && k < s.length; k++) {
    const c = s[k];
    if (dizgi) {
      if (kacis) kacis = false;
      else if (c === '\\') kacis = true;
      else if (c === '"') dizgi = false;
      continue;
    }
    if (c === '"') dizgi = true;
    else if (c === '{') derin++;
    else if (c === '}' && --derin === 0) {
      try { return JSON.parse(s.slice(bas, k + 1)); } catch { return null; }
    }
  }
  return null;
}

// Birim: { ad, metinler: [[yer, metin]], sinir, hata }
function birimler(d) {
  // KA22: yeni sayfada TR sözlüğü satır içi değil, bağlı /_dil/<özet>.js dosyasında ([TR, EN] dizisi)
  const tr0 = trSozlugu(d['yatirimci.html']);
  const tr1 = (() => { const t = d['yatirimci.html#dil'] ?? k22Dil(d['yatirimci.html']); const i = t.indexOf('=[');
    return i < 0 ? null : trSozlugu('var TR=' + t.slice(i + 2)); })();
  const tr = tr0 || tr1 ? { ...(tr0 || {}), ...(tr1 || {}) } : null;
  return [
    { ad: 'kosullar.html · görünür metin', metinler: [['', gorunur(d['kosullar.html'])]], sinir: SINIR },
    { ad: 'kvkk.html · görünür metin', metinler: [['', gorunur(d['kvkk.html'])]], sinir: SINIR },
    { ad: 'yatirimci.html · görünür metin', metinler: [['', gorunur(d['yatirimci.html'])]], sinir: SINIR },
    { ad: 'yatirimci.html · TR sözlüğü', metinler: tr ? Object.entries(tr).map(([k, v]) => [k, String(v)]) : [], sinir: SINIR,
      hata: tr ? null : '`var TR=` sözlüğü bulunamadı ya da JSON olarak çözülemedi' },
    { ad: 'app/index.html · kaynak', metinler: [['', d['app/index.html']], ['', d['assets/magician-app.js']]], sinir: SINIR_KAYNAK },
  ];
}

const adaylar = (metin, sinir) => metin.split(sinir).map((x) => x.trim()).filter((x) => GOVDE.test(katla(x)));

function denetle(d) {
  const sorun = [];
  const B = birimler(d);
  const aday = {};
  for (const b of B) {
    if (b.hata) sorun.push(`${b.ad}: ${b.hata}`);
    aday[b.ad] = b.metinler.flatMap(([yer, m]) => adaylar(m, b.sinir).map((c) => [yer, c]));
    if (aday[b.ad].length < EN_AZ[b.ad]) {
      sorun.push(`${b.ad}: ödeme cümlesi adayı ${aday[b.ad].length} (en az ${EN_AZ[b.ad]})`
        + (b.ad === KAYNAK_BIRIM ? '; kaynak cümle yok, eşitlik ölçülemedi' : ''));
    }
  }
  const kaynak = aday[KAYNAK_BIRIM][0];
  if (!kaynak) return sorun;
  for (const b of B) {
    for (const [yer, c] of aday[b.ad]) {
      if (c !== kaynak[1]) sorun.push(`${b.ad}${yer ? ' ' + yer : ''}: "${c}" kaynaktan (kosullar.html) farklı`);
    }
  }
  return sorun;
}

const TEMIZ = Object.fromEntries(DOSYA.map((f) => [f, readFileSync(path.join(KOK, k22Yeni(f)), 'utf8')]));
TEMIZ['yatirimci.html#dil'] = k22Dil(TEMIZ['yatirimci.html']);   // KA22: /yatirimci TR sözlüğü bağlı /_dil/ dosyasında
const kopya = () => ({ ...TEMIZ });
const kaynakCumle = () => adaylar(gorunur(TEMIZ['kosullar.html']), SINIR)[0];

test('yeşil: basılı sayfalar ve /app kaynağı kosullar.html\'deki ödeme cümlesini bayt bayt aynı yazıyor', () => {
  assert.deepEqual(denetle(TEMIZ), []);
});

test('kırmızı 1: /app kabuğuna kaynaktan tek sözcük farklı ödeme cümlesi yazılırsa dosya adıyla düşer; aynısı geçer', () => {
  const d = kopya();
  const c = kaynakCumle();
  assert.ok(c && c.includes('alınmaz'), 'kırmızı kurulamadı: kaynak cümlede "alınmaz" yok');
  d['app/index.html'] = TEMIZ['app/index.html'].replace('</body>', `<p>${c.replace('alınmaz', 'istenmez')}.</p></body>`);
  const s = denetle(d);
  assert.equal(s.length, 1, s.join('\n'));
  assert.ok(s[0].startsWith('app/index.html · kaynak: ') && s[0].includes('istenmez'), s.join('\n'));
  d['app/index.html'] = TEMIZ['app/index.html'].replace('</body>', `<p>${c}.</p></body>`);
  assert.deepEqual(denetle(d), []);
});

// Anahtar basımla kayar (b13d4d3'te k162, #54 dört satırı kaldırınca k150): elle yazılmaz, cümleden bulunur.
test('kırmızı 2: /yatirimci yalnız TR sözlüğündeki ödeme anahtarında tek sözcük farkı, görünür metin doğru: sözlük birimiyle düşer', () => {
  const d = kopya();
  // KA22: sözlük /_dil/ dosyasında ("…=[{TR},{EN}];"); mutasyon oraya yapılır
  const DIL = 'yatirimci.html#dil';
  const s0 = d[DIL];
  const i = s0.indexOf('=[');
  const tr = trSozlugu('var TR=' + s0.slice(i + 2));
  const anahtar = tr && Object.keys(tr).find((x) => String(tr[x]).includes(kaynakCumle()));
  assert.ok(anahtar, 'kırmızı kurulamadı: TR sözlüğünde ödeme cümlesini taşıyan anahtar yok');
  const j = s0.indexOf(`"${anahtar}": "`, i);
  const k = s0.indexOf('alınmaz', j);
  const son = s0.indexOf('", "', j + anahtar.length + 5);
  assert.ok(i >= 0 && j > i && k > j && k < son, `kırmızı kurulamadı: TR sözlüğünde ${anahtar} değeri kesilemedi`);
  d[DIL] = s0.slice(0, k) + 'istenmez' + s0.slice(k + 'alınmaz'.length);
  const s = denetle(d);
  assert.equal(s.length, 1, s.join('\n'));
  assert.ok(s[0].startsWith(`yatirimci.html · TR sözlüğü ${anahtar}: `), s.join('\n'));
});

test('kırmızı 3: /yatirimci cümlesiz: iki birimde de en az aday sayısıyla düşer', () => {
  const d = kopya();
  const c = kaynakCumle();
  // KA22: yeni sayfada cümle tek başına bir <span>'da ("….</span>") ve sözlük ayrı dosyada → ikisinden de silinir
  d['yatirimci.html'] = d['yatirimci.html'].replaceAll(`${c}. `, '').replaceAll(`${c}.`, '');
  d['yatirimci.html#dil'] = d['yatirimci.html#dil'].replaceAll(`${c}. `, '').replaceAll(`${c}.`, '');
  const s = denetle(d);
  assert.equal(s.length, 2, s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html · görünür metin: ödeme cümlesi adayı 0')), s.join('\n'));
  assert.ok(s.some((x) => x.startsWith('yatirimci.html · TR sözlüğü: ödeme cümlesi adayı 0')), s.join('\n'));
});

test('kırmızı 4: kaynak /kosullar cümlesiz: kapı sessizce geçmez, kaynak yok diye durur', () => {
  const d = kopya();
  const c = kaynakCumle();
  d['kosullar.html'] = d['kosullar.html'].replaceAll(c, 'Ödeme yolu yazılı teklifte belirtilir');   // tek tam: EN katmanı cümleyi data-tr'de de taşır
  const s = denetle(d);
  assert.equal(s.length, 1, s.join('\n'));
  assert.ok(s[0].startsWith('kosullar.html · görünür metin: ödeme cümlesi adayı 0') && s[0].includes('kaynak cümle yok'), s.join('\n'));
});

test('kırmızı 5: /kvkk bitişik yazım ("çevrimiçi") aday olur, eşitlikte düşer', () => {
  const d = kopya();
  const once = d['kvkk.html'];
  d['kvkk.html'] = once.replaceAll('çevrim içi ödeme', 'çevrimiçi ödeme');   // tek tam: EN katmanı (data-tr) da
  assert.notEqual(d['kvkk.html'], once, 'kırmızı kurulamadı');
  const s = denetle(d);
  assert.equal(s.length, 1, s.join('\n'));
  assert.ok(s[0].startsWith('kvkk.html · görünür metin: ') && s[0].includes('çevrimiçi'), s.join('\n'));
});
