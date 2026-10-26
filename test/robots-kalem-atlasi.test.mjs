// /robots kalem atlası (26 Eki 2026) · kurucu: "portreleri naptın 521 kalem" · önceki: "minimalist kalem portrelerini beğendim ama
// glitchy oturmamış sitede kullanırken iyi yerleştirilmemiş, düşüncesizce yerleştirilmiş gibi".
// Kural: fabrikanın 521 kalemi (hat.json 518 + arşiv 3) /robots'ta tek atlasta, her biri kendi portresiyle; 521 ayrı tuval yok (bant
// tuvalleri); ziyaretçi metninde iç kimlik yok; arşiv satırları yalnız portre alanlarını taşır. Desen dosyası (kalem-portresi.js) değişmez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const IC = /\b[RA]\d{3}\b|\b(?:YARIM|YOK|VAR)\b|iz_kalkti/;

function arsiv(doc) {
  const m = doc.match(/<script type="application\/json" id="rv-arsiv">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]).kalem : null;
}

function atlasSorun(doc, H) {
  const s = [];
  for (const id of ['rv-atlas', 'rv-a-govde', 'rv-a-say', 'rv-arsiv']) if (!doc.includes(`id="${id}"`)) s.push(`#${id} yok`);
  const A = arsiv(doc);
  if (!A) return s.concat('arşiv verisi yok');
  if (A.length !== 3) s.push(`arşiv ${A.length}/3`);
  const ids = new Set(H.kalem.map((r) => r[0]));
  for (const r of A) {
    if (r.length !== H.alanlar.length) s.push(`arşiv satırı alan sayısı ${r.length}`);
    if (ids.has(r[0])) s.push(`arşiv kalemi hat.json'da da var: ${r[0]}`);
    if (H.durumlar[r[H.alanlar.indexOf('durum')]] !== 'ölçülmedi') s.push('arşiv durumu ölçülmedi değil');
    if (IC.test(r[H.alanlar.indexOf('ad')])) s.push('arşiv adında iç bilgi');
  }
  if (H.kalem.length + A.length !== 521) s.push(`toplam ${H.kalem.length + A.length}/521`);
  // çizilen metin: her kalemin adı + huni adı + durum adı (kurulu/yarım/yok/ölçülmedi)
  const DA = doc.match(/DURUM_AD = (\{[^}]*\})/);
  if (!DA) s.push('durum adları yok');
  else for (const v of Object.values(JSON.parse(DA[1].replace(/(\w+|"[^"]+"):/g, (x, k) => (k.startsWith('"') ? k : `"${k}"`) + ':')))) if (IC.test(v)) s.push(`durum adında iç bilgi: ${v}`);
  for (const r of H.kalem.concat(A)) { const y = [r[H.alanlar.indexOf('ad')], H.huniler[r[H.alanlar.indexOf('huni')]]].join(' ').match(IC); if (y) s.push(`çizilen metinde iç bilgi: ${y[0]}`); }
  // tek yüzey: kalem başına tuval yok, bant tuvali var; desen kalem-portresi.js'in ciz'i
  if (!/el\("canvas", "rv-a-tuval"\)/.test(doc) || !/window\.kzKalemPortre\.ciz\(KAZI, PA, q\.i, AT\.S\)/.test(doc)) s.push('atlas bant tuvaliyle çizmiyor');
  if (/kare\.forEach\(function \(q\) \{[^}]*createElement\("canvas"\)/.test(doc)) s.push('kalem başına tuval');
  if (!/a0\.dataset\.kip = "atlas"/.test(doc)) s.push('atlas çipi yok');
  return s;
}

test('/robots atlas: 518 + 3 arşiv = 521 kalem · bant tuvali · atlas çipi · çizilen metinde iç kimlik 0', () => {
  const H = JSON.parse(oku('assets/sahne-fabrika/hat.json'));
  assert.deepEqual(atlasSorun(oku('robots/index.html'), H), []);
});

test('kırmızı: arşiv eksik, iç kimlikli ad, kalem başına tuval ya da çip kalkarsa atlas kuralı durur', () => {
  const H = JSON.parse(oku('assets/sahne-fabrika/hat.json'));
  const d = oku('robots/index.html');
  assert.notDeepEqual(atlasSorun(d.replace(',["A306","AA",51,303,1,3,"Sesli ajanı işlemlere bağlar",0,null,6,0]', ''), H), []);
  assert.notDeepEqual(atlasSorun(d.replace('Sesli ajanı doğal konuşturur', 'Sesli ajan A304'), H), []);
  assert.notDeepEqual(atlasSorun(d.replace('el("canvas", "rv-a-tuval")', 'el("div", "rv-a-tuval")'), H), []);
  assert.notDeepEqual(atlasSorun(d.replace('a0.dataset.kip = "atlas"', 'a0.dataset.kip = "x"'), H), []);
  assert.notDeepEqual(atlasSorun(d, { ...H, kalem: H.kalem.slice(1) }), []);
});
