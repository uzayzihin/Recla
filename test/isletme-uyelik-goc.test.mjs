// 0098 işletme üyeliği göçü (patron · çalışan · PCS yönetici) · durağan kilit.
//
// Davranış sınaması veritabanında: supabase/tests/isletme_uyelik_sinama.{py,sql} (calistir.sh koşar,
// 67 satır, 6 mutasyonla kırmızısı ölçüldü). Bu dosya veritabanısız ağaçta da koşar ve şunları kilitler:
// current_owner_id() değişmez (patron fonksiyonları çalışana açılmaz) · davet yalnız 'calisan' üretir ·
// 0098 öncesi current_owner_id() kullanan HER politika üye ya da patron listesinde adıyla sınıflı ·
// patron listesindeki politikalara dokunulmaz · her yeni fonksiyon anon'dan geri alınır · sınama
// tam yığına bağlı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GOC_DIZIN = path.join(KOK, 'supabase/migrations');
const MIG = readFileSync(path.join(GOC_DIZIN, '0098_isletme_uyelik.sql'), 'utf8');
const CALISTIR = readFileSync(path.join(KOK, 'supabase/tests/calistir.sh'), 'utf8');
const SINAMA = readFileSync(path.join(KOK, 'supabase/tests/isletme_uyelik_sinama.sql'), 'utf8');

// Yorumları at (-- satır sonuna kadar); kilitler yalnız çalışan SQL'e bakar.
const sql = (m) => m.replace(/--[^\n]*/g, '');
const KOD = sql(MIG);

function dizi(ad) {
  const m = KOD.match(new RegExp(`${ad} text\\[\\] := array\\[([^\\]]*)\\]`));
  assert.ok(m, `${ad} dizisi yapı denetiminde yok`);
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}
const UYE = dizi('v_uye');
const PATRON = dizi('v_patron');

test('göç canlıya uygulanmadı diye işaretli ve numara 0098', () => {
  assert.match(MIG, /TASLAK · CANLIYA UYGULANMADI/);
  assert.match(MIG, /kullanıcının "evet" sözünü bekler/);
});

test('current_owner_id() yeniden tanımlanmaz (patron fonksiyonları çalışana açılmaz)', () => {
  assert.doesNotMatch(KOD, /function\s+current_owner_id\s*\(/i);
  assert.match(KOD, /prosecdef from pg_proc where oid = 'current_owner_id\(\)'::regprocedure/);
});

test('davet yalnız calisan rolü üretir; patron satırı owners aynası', () => {
  assert.match(KOD, /rol\s+text not null default 'calisan' check \(rol = 'calisan'\)/);
  assert.match(KOD, /patron üyeliği yalnız işletmenin giriş hesabına/);
  assert.match(KOD, /isletme_uyeleri_tek_patron[\s\S]*?where rol = 'patron' and durum = 'aktif'/);
});

test('üç yeni tabloya authenticated/anon doğrudan yazım verilmez', () => {
  assert.match(KOD, /revoke all on isletme_uyeleri, isletme_davetleri, pcs_yoneticiler from public, anon, authenticated;/);
  const grantlar = [...KOD.matchAll(/grant ([^;]+?) on (isletme_uyeleri|isletme_davetleri|pcs_yoneticiler)[^;]* to ([^;]+);/g)];
  for (const [satir, yetki, , kime] of grantlar) {
    if (/authenticated|anon/.test(kime)) assert.match(yetki.trim(), /^select\b/, `yazım yetkisi: ${satir}`);
  }
  assert.doesNotMatch(KOD, /grant select[^;]*jeton_ozet[^;]*to authenticated/);
});

test('0098 öncesi current_owner_id() kullanan her politika adıyla sınıflı (üye ∪ patron)', () => {
  const dosyalar = readdirSync(GOC_DIZIN).filter((f) => /^\d{4}_.*\.sql$/.test(f) && Number(f.slice(0, 4)) < 98).sort();
  const son = new Map();   // politika adı → son tanımın gövdesi
  for (const f of dosyalar) {
    const metin = sql(readFileSync(path.join(GOC_DIZIN, f), 'utf8'));
    for (const m of metin.matchAll(/create policy\s+("[^"]+"|\w+)\s+on\s+([\w.]+)([\s\S]*?);/gi)) {
      son.set(m[1].replace(/"/g, ''), m[3]);
    }
  }
  const coi = [...son].filter(([, g]) => /current_owner_id\(\)/.test(g)).map(([ad]) => ad).sort();
  assert.ok(coi.length >= 20, `beklenenden az politika bulundu: ${coi.length}`);
  assert.deepEqual(coi, [...UYE, ...PATRON].sort(), 'sınıfsız ya da fazladan politika var');
  assert.equal(new Set([...UYE, ...PATRON]).size, UYE.length + PATRON.length, 'bir politika iki listede');
});

test('üye politikaları uye_isletme_idleri() ile değişir; patron politikalarına dokunulmaz', () => {
  const degisen = [...KOD.matchAll(/alter policy\s+(\w+)\s+on\s+\w+([\s\S]*?);/g)];
  const adlar = degisen.map((m) => m[1]);
  assert.deepEqual([...adlar].sort(), [...UYE].sort(), 'alter policy listesi üye listesiyle aynı değil (tekrar ya da eksik)');
  for (const [, ad, govde] of degisen) {
    assert.match(govde, /uye_isletme_idleri\(\)/, ad);
    assert.doesNotMatch(govde, /current_owner_id\(\)/, ad);
  }
  for (const ad of PATRON) assert.ok(!adlar.includes(ad), `patron politikası değişmiş: ${ad}`);
});

test('her yeni fonksiyon public ve anon\'dan geri alınır', () => {
  const fonk = [...KOD.matchAll(/create or replace function\s+(\w+)\s*\(/g)].map((m) => m[1]);
  assert.ok(fonk.length >= 11, `fonksiyon sayısı ${fonk.length}`);
  for (const ad of fonk) {
    assert.match(KOD, new RegExp(`revoke all on function ${ad}\\([^)]*\\) from public, anon`), ad);
  }
});

test('sınama tam yığına bağlı ve kırmızı örnekleri taşıyor', () => {
  assert.match(CALISTIR, /isletme_uyelik_sinama\.py/);
  assert.match(CALISTIR, /\[ "\$uy_kod" -eq 0 \]/);
  for (const kirmizi of ['c, B\'\'nin adaylarını göremez', 'c kendi rolünü patrona çeviremez', 'c davet açamaz',
    'kabulden önce c, A\'\'nın adaylarını göremez', 'çalışan yönetici listesini göremez', 'anon davet_kabul çağıramaz']) {
    assert.ok(SINAMA.includes(kirmizi), kirmizi);
  }
  assert.match(SINAMA, /v_top < 67/);
});
