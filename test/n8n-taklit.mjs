// =============================================================================
// n8n düğüm TAKLİDİ — test/n8n-yapi.test.mjs ile supabase/tests/akis_zinciri.mjs ortak kullanır.
//   kodKos        Code düğümü ("Run Once for All Items"): kod async fonksiyon gövdesidir
//   ifadeCoz      tam ifade ={{ … }} (IF koşulu, queryReplacement)
//   sqlImza       bir SQL fonksiyonunun parametre ADLARI, migration dosyalarından (son tanım geçerli)
//   pgArgumanlar  Postgres düğümünün KENDİ queryReplacement'ını değerlendirir; dizinin i. öğesi $i'dir
//                 (n8n Postgres v2 "Query Parameters"); sorgudaki fonksiyon çağrısında $i hangi
//                 konumdaysa fonksiyonun o konumdaki parametre ADINA eşlenir.
// Neden (24 Eyl bağımsız sınama, G1 · F4 · G2): Vault düğümünde id↔ts, Olay kaydında svixId→emailId ya da
// tip↔email_id yer değişince testler yeşil kalıyordu. Akış taklidi beklenen imzayı hazır veriyordu, SQL
// sınaması parametreleri kendisi geçiriyordu; düğümdeki sıra hiç koşmuyordu.
// =============================================================================
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WF_DIR = path.join(KOK, 'n8n-workflows');
const MIG_DIR = path.join(KOK, 'supabase', 'migrations');

export function oku(f) { return JSON.parse(fs.readFileSync(path.join(WF_DIR, f), 'utf8')); }

export function kodKos(jsCode, ctx, bu = {}) {
  return vm.runInNewContext('(async function () {\n' + jsCode + '\n}).call(__bu)', { ...ctx, __bu: bu });
}

export function ifadeCoz(deger, ctx, yer) {
  if (typeof deger !== 'string' || !deger.startsWith('=')) return deger;
  const m = deger.match(/^=\{\{([\s\S]*)\}\}$/);
  assert.ok(m, `${yer}: yalnız tam ifade (={{ … }}) taklit ediliyor, gelen: ${deger}`);
  return vm.runInNewContext('(' + m[1] + ')', { ...ctx });
}

// Parantez derinliğine bakarak `(` sonrasından eşleşen `)`'e kadar olan metni, üst düzey virgüllerden böler.
function argumanlariBol(metin, acilis, yer) {
  let derinlik = 0, tirnak = false, parca = '';
  const parcalar = [];
  for (let i = acilis + 1; i < metin.length; i++) {
    const c = metin[i];
    if (c === "'") tirnak = !tirnak;
    if (!tirnak && c === '(') derinlik++;
    if (!tirnak && c === ')') {
      if (derinlik === 0) { parcalar.push(parca.trim()); return (parcalar.length === 1 && parcalar[0] === '') ? [] : parcalar; }
      derinlik--;
    }
    if (!tirnak && c === ',' && derinlik === 0) { parcalar.push(parca.trim()); parca = ''; continue; }
    parca += c;
  }
  assert.fail(`${yer}: kapanmayan parantez`);
}

function yorumsuz(sql) { return sql.split('\n').map((l) => l.replace(/--.*$/, '')).join('\n'); }

// Fonksiyonun parametre adları, migration'larda SON `create or replace function <ad>(…)` tanımından.
export function sqlImza(ad) {
  const dosyalar = fs.readdirSync(MIG_DIR).filter((f) => f.endsWith('.sql')).sort();
  let son = null;
  for (const f of dosyalar) {
    const sql = yorumsuz(fs.readFileSync(path.join(MIG_DIR, f), 'utf8'));
    const re = new RegExp(`create\\s+(?:or\\s+replace\\s+)?function\\s+(?:public\\.)?${ad}\\s*\\(`, 'gi');
    for (const m of sql.matchAll(re)) son = { f, sql, acilis: m.index + m[0].length - 1 };
  }
  assert.ok(son, `migration'larda '${ad}' fonksiyonu yok`);
  const adlar = argumanlariBol(son.sql, son.acilis, `${son.f} ${ad}`).map((p) => p.split(/\s+/)[0]);
  for (const a of adlar) assert.match(a, /^[a-z_][a-z0-9_]*$/, `${son.f} ${ad}: parametre adı okunamadı ('${a}')`);
  return adlar;
}

// Postgres düğümünü taklit eder. Dönen: { dizi } = n8n'in $1..$n olarak gönderdiği değerler (sırasıyla);
// fonksiyon adı verilirse ayrıca { adlar } = { <fonksiyonun parametre adı>: değer }.
// Kırar: queryReplacement dizi değilse · dizi uzunluğu sorgudaki en büyük $N'e eşit değilse · çağrıda bir
// argüman ne $N::tip ne sabit ise · aynı $N iki kez geçerse · çağrıdaki argüman sayısı imzadan farklıysa.
export function pgArgumanlar(d, dugumAdi, fonksiyon, ctx) {
  const n = d.nodes.find((x) => x.name === dugumAdi);
  assert.ok(n, `'${dugumAdi}' düğümü yok`);
  assert.equal(n.type, 'n8n-nodes-base.postgres', `${dugumAdi}: Postgres düğümü değil`);
  const sorgu = yorumsuz(n.parameters.query);
  const dizi = ifadeCoz(n.parameters.options && n.parameters.options.queryReplacement, ctx, dugumAdi);
  assert.ok(Array.isArray(dizi), `${dugumAdi}: queryReplacement ={{ [ … ] }} dizisi olmalı`);
  const enBuyuk = Math.max(0, ...[...sorgu.matchAll(/\$(\d+)\b/g)].map((m) => Number(m[1])));
  assert.equal(dizi.length, enBuyuk, `${dugumAdi}: queryReplacement ${dizi.length} öğe, sorgu $1..$${enBuyuk} bekliyor`);
  if (!fonksiyon) return { dizi };
  const m = new RegExp(`\\b${fonksiyon}\\s*\\(`, 'i').exec(sorgu);
  assert.ok(m, `${dugumAdi}: sorguda ${fonksiyon}(…) çağrısı yok`);
  const cagri = argumanlariBol(sorgu, m.index + m[0].length - 1, dugumAdi);
  const imza = sqlImza(fonksiyon);
  assert.equal(cagri.length, imza.length, `${dugumAdi}: ${fonksiyon} ${imza.length} parametre alır, çağrıda ${cagri.length} argüman var`);
  const adlar = {}; const gorulen = new Set();
  cagri.forEach((arg, i) => {
    const p = arg.match(/^\$(\d+)::[a-z_][a-z0-9_]*$/i);
    if (!p) {
      assert.match(arg, /^(null|now\(\)|'[^']*')$/i, `${dugumAdi}: ${fonksiyon} ${i + 1}. argüman ne $N::tip ne sabit: ${arg}`);
      return;
    }
    const no = Number(p[1]);
    assert.ok(!gorulen.has(no), `${dugumAdi}: $${no} çağrıda iki kez`);
    gorulen.add(no);
    adlar[imza[i]] = dizi[no - 1];
  });
  return { dizi, adlar };
}
