// Sahne HUD toplam denetimi + kab sayı sözlüğü.
//
// Neden (26 Eki 2026, DENETİM-3 "en ciddi 5 kusur" 1 · 2 · 5): /robots/kayitlar HUD'u "221 hüküm · 526 koşu" altında
// "180 geçti · 111 kaldı ya da saptı · 70 eksik" yazıyordu: 180+111+70 = 361, ne 221'e ne 526'ya eşit (geçti/kaldı beş şeritten,
// hüküm tek şeritten sayılıyordu). /unsubscribe "194 kayıt" kişi sayısı gibi okunuyordu; /robots/sistemler 521 satırın yalnız
// 126'sının durumunu söylüyordu. Karar: HUD sayısı kab sayı sözlüğünden (kzKab.sayi) sabit etiketle basılır, toplam tutmazsa basılmaz.
// Bu test yayın öncesi kapıdır:
//   1) Kaba kural: bir sahne paketinde (assets/sahne/sayfa/*.js) ya da sahne verisinde (assets/sahne/veri/*.json) aynı nesnede
//      `toplam` ve `parcalar` alanı varsa ve ikisi de düz sayı ise, toplam = parçaların toplamı. Tutmayan RET.
//      (parcalar: sayı dizisi ya da { ad: sayı }. Değeri kod ifadesi olan nesneler — çalışma anı — burada sayılmaz; onları kab denetler.)
//   2) kzKab.sayi: sözlükte olmayan anahtar ve toplamı tutmayan sayı "" döner (gösterilmez); kullanmayan sahne için API geriye uyumlu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAHNE = path.join(KOK, 'assets/sahne');

/* metindeki her `toplam: <sayı>` için onu taşıyan nesneyi bulur; aynı nesnede düz `parcalar` varsa { toplam, parcalar } döner */
export function toplamNesneleri(metin) {
  const out = [];
  const re = /(["']?)toplam\1\s*:\s*(-?\d+(?:\.\d+)?)(?![\w.])/g;
  let m;
  while ((m = re.exec(metin))) {
    // geri: eşlenmemiş '{'
    let i = m.index - 1, der = 0;
    for (; i >= 0 && m.index - i < 4000; i--) {
      const c = metin[i];
      if (c === '}' || c === ']') der++;
      else if (c === '{' || c === '[') { if (der === 0) break; der--; }
    }
    if (i < 0 || metin[i] !== '{') continue;
    // ileri: eşleşen '}' (yalnız " ve ' dizgeleri atlanır; veri nesneleri)
    let j = i, d = 0, q = null;
    for (; j < metin.length; j++) {
      const c = metin[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === '{' || c === '[') d++;
      else if (c === '}' || c === ']') { d--; if (d === 0) break; }
    }
    const nesne = metin.slice(i, j + 1);
    const pm = /(["']?)parcalar\1\s*:\s*([[{])/.exec(nesne);
    if (!pm) continue;
    // parcalar değeri
    let k = pm.index + pm[0].length - 1, e = 0;
    for (let t = k; t < nesne.length; t++) {
      const c = nesne[t];
      if (c === '{' || c === '[') e++;
      else if (c === '}' || c === ']') { e--; if (e === 0) { k = t; break; } }
    }
    const ham = nesne.slice(pm.index + pm[0].length - 1, k + 1);
    let par;
    try { par = JSON.parse(ham.replace(/([{,])\s*([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":').replace(/'/g, '"')); } catch { continue; }
    const v = Array.isArray(par) ? par : Object.values(par);
    if (!v.every((x) => typeof x === 'number')) continue;
    out.push({ toplam: Number(m[2]), parcalar: par, toplanan: v.reduce((a, b) => a + b, 0), yer: m.index });
  }
  return out;
}

function dosyalar() {
  const l = [];
  for (const [alt, uz] of [['sayfa', '.js'], ['veri', '.json']]) {
    const k = path.join(SAHNE, alt);
    if (!existsSync(k)) continue;
    for (const f of readdirSync(k).sort()) if (f.endsWith(uz)) l.push(path.join(k, f));
  }
  return l;
}

test('ayıklayıcı: tutan, tutmayan ve kod ifadesi olan nesne', () => {
  assert.deepEqual(toplamNesneleri('{a:1,ozet:{toplam:6,parcalar:[1,2,3]}}').map((x) => x.toplanan), [6]);
  assert.deepEqual(toplamNesneleri('{"toplam":361,"parcalar":{"gecti":180,"kaldi":111,"eksik":70}}').map((x) => [x.toplam, x.toplanan]), [[361, 361]]);
  assert.deepEqual(toplamNesneleri('{toplam:221,parcalar:{gecti:180,kaldi:111,eksik:70}}').map((x) => [x.toplam, x.toplanan]), [[221, 361]]);
  assert.equal(toplamNesneleri('S("kayit",{toplam:O.k,parcalar:[q.hk,q.n-q.hk]})').length, 0);
  assert.equal(toplamNesneleri('{toplam:5,parcalar:[a,2]}').length, 0);
  assert.equal(toplamNesneleri('{toplam:5,adet:3}').length, 0);
});

test('sahne paketi ve verisi: toplam = parçaların toplamı', () => {
  const ret = [];
  let sayilan = 0;
  for (const f of dosyalar()) {
    const metin = readFileSync(f, 'utf8');
    for (const x of toplamNesneleri(metin)) {
      sayilan++;
      if (Math.abs(x.toplam - x.toplanan) > 1e-9) ret.push(`${path.relative(KOK, f)} @${x.yer}: toplam ${x.toplam} ≠ parçalar ${x.toplanan} (${JSON.stringify(x.parcalar)})`);
    }
  }
  assert.deepEqual(ret, [], 'toplamı tutmayan HUD sayısı:\n' + ret.join('\n'));
  // boş geçmesin: sözlüğe geçen sahneler (robots-kayitlar · unsubscribe · robots-sistemler) en az 5 nesne taşır
  assert.ok(sayilan >= 5, `denetlenen toplam nesnesi ${sayilan} (< 5): sahne paketleri toplam/parcalar taşımıyor`);
});

test('üç sahne: HUD toplamları veri paketinde', () => {
  const bek = { 'robots-kayitlar.js': [747, 221], 'unsubscribe.js': [194], 'robots-sistemler.js': [521, 521] };
  for (const [f, top] of Object.entries(bek)) {
    const x = toplamNesneleri(readFileSync(path.join(SAHNE, 'sayfa', f), 'utf8')).map((n) => n.toplam);
    assert.deepEqual(x, top, f);
  }
});

function kabYukle(lang) {
  const uyari = [];
  const d = { documentElement: { getAttribute: () => lang, classList: { contains: () => false } }, addEventListener() {}, getElementById: () => null, head: null };
  const w = { document: d, navigator: {}, devicePixelRatio: 2, addEventListener() {}, matchMedia: () => ({ matches: false }), console: { warn: (m) => uyari.push(m), error() {} } };
  w.window = w;
  vm.runInNewContext(readFileSync(path.join(SAHNE, 'kab.js'), 'utf8'), w);
  return { K: w.kzKab, uyari };
}

test('kzKab.sayi: sabit etiket, bilinmeyen anahtar ve tutmayan toplam gösterilmez', () => {
  const { K, uyari } = kabYukle('tr');
  assert.ok(K && typeof K.sahne === 'function', 'kab yüklendi, sahne API yerinde');
  assert.equal(K.sayi('hukum', 221), '<b>221</b> hüküm');
  assert.equal(K.sayi('degisiklik', 194), '<b>194</b> değişiklik kaydı');
  assert.equal(K.sayi('acik', 43), '● açık <b>43</b>');
  assert.equal(K.sayi('kayit', { toplam: 747, parcalar: { hukum: 221, kosu: 526 } }), '<b>747</b> kayıt');
  assert.equal(K.sayi('kayit', { toplam: 361, parcalar: [221, 526] }), '');
  assert.equal(K.sayi('uydurma', 3), '');
  assert.equal(K.sayi('kosu', 'beş'), '');
  assert.equal(K.toplamTutar(6, [1, 2, 3]), true);
  assert.equal(K.toplamTutar(6, [1, 2, '3']), false);
  assert.ok(uyari.length >= 2);
  assert.equal(K.SOZLUK.kaldi, '# kaldı ya da saptı');
});

test('kzKab.sayi: İngilizce sayfada İngilizce kalıp', () => {
  const { K } = kabYukle('en');
  assert.equal(K.sayi('kosu', 1234), '<b>1,234</b> runs');
});
