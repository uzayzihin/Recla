// 0101 PCS B2B MONEY IN kaydı (abonelik · ödeme ayrı tablo · yönetici RPC · iz) · durağan kilit.
//
// Davranış sınaması veritabanında: supabase/tests/pcs_abonelik_odeme_sinama.{py,sql} (calistir.sh koşar,
// 58 satır, 15 mutasyonla kırmızısı ölçüldü). Bu dosya veritabanısız ağaçta da koşar ve şunları kilitler:
// IBAN numarası sütunu 0 · kanıt referansında IBAN deseni RET · üç tabloya anon/authenticated yetkisi 0 ·
// patronun okuyucusu yalnız durum döner · ödeme izi events'e yazılmaz · owners/plan sütunlarına dokunulmaz ·
// her fonksiyon anon'dan geri alınır · sunucuya silme yok · sınama tam yığına bağlı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIG = readFileSync(path.join(KOK, 'supabase/migrations/0101_pcs_abonelik_odeme.sql'), 'utf8');
const CALISTIR = readFileSync(path.join(KOK, 'supabase/tests/calistir.sh'), 'utf8');
const SINAMA = readFileSync(path.join(KOK, 'supabase/tests/pcs_abonelik_odeme_sinama.sql'), 'utf8');

// Yorumları at (-- satır sonuna kadar); kilitler yalnız çalışan SQL'e bakar.
const KOD = MIG.replace(/--[^\n]*/g, '');
const TABLOLAR = ['abonelikler', 'odemeler', 'pcs_money_in_izi'];

test('göç canlıya uygulanmadı diye işaretli, 0098 yardımcılarına bağlı', () => {
  assert.match(MIG, /TASLAK · CANLIYA UYGULANMADI/);
  assert.match(MIG, /kullanıcının "evet" sözünü bekler/);
  assert.match(KOD, /pcs_yonetici_mi\(\)/);
  assert.match(KOD, /isletme_rolu\(a\.owner_id\) = 'patron'/);
});

test('IBAN numarası tutan sütun yok; kanıt referansında IBAN deseni (boşluk/tire atılarak) RET', () => {
  for (const m of KOD.matchAll(/create table if not exists (\w+) \(([\s\S]*?)\n\);/g)) {
    assert.doesNotMatch(m[2], /^\s*\w*iban\w*\s/im, `${m[1]} tablosunda IBAN sütunu`);
  }
  assert.match(KOD, /yontem\s+text not null default 'IBAN' check \(yontem = 'IBAN'\)/);
  assert.match(KOD, /upper\(regexp_replace\(kanit_ref, '\[\\s-\]', '', 'g'\)\) !~ '\[A-Z\]\{2\}\[0-9\]\{2\}\[0-9A-Z\]\{12,30\}'/);
});

test('üç tabloya anon/authenticated hiçbir yetki verilmez; politika yok; sunucuya silme yok', () => {
  assert.match(KOD, /revoke all on abonelikler, odemeler, pcs_money_in_izi from public, anon, authenticated, service_role;/);
  for (const [satir, tablolar, kime] of KOD.matchAll(/grant [^;]*? on ([\w, ]+) to ([^;]+);/g)) {
    if (!TABLOLAR.some((t) => tablolar.split(/,\s*/).includes(t))) continue;
    assert.doesNotMatch(kime, /authenticated|anon|public/, `yetki sızıyor: ${satir}`);
    assert.doesNotMatch(satir, /\b(delete|truncate|all)\b/, `silme/boşaltma yetkisi: ${satir}`);
  }
  for (const t of TABLOLAR) {
    assert.match(KOD, new RegExp(`alter table ${t}\\s+enable row level security`), `${t} RLS`);
    assert.doesNotMatch(KOD, new RegExp(`create policy \\w+ on ${t}\\b`), `${t} politikası`);
  }
});

test('patronun okuyucusu yalnız durum döner (tutar · para birimi · plan · ödeme 0)', () => {
  const m = KOD.match(/function aboneligim\(\)\s*returns table \(([^)]*)\)/);
  assert.ok(m, 'aboneligim() yok');
  assert.equal(m[1].replace(/\s+/g, ' ').trim(), 'owner_id uuid, abonelik_durum text');
});

test('ödeme izi events\'e yazılmaz (events bütün üyelere açık); iz ayrı ekleme kaydında', () => {
  assert.doesNotMatch(KOD, /log_event\s*\(/);
  assert.doesNotMatch(KOD, /insert into events/i);
  assert.match(KOD, /insert into pcs_money_in_izi/);
});

test('owners · plan · stripe · upgrade_requests değişmez', () => {
  assert.doesNotMatch(KOD, /alter table owners|update owners|owners\.plan|stripe_|upgrade_requests/i);
  assert.doesNotMatch(KOD, /alter policy/i);
});

test('silme/boşaltma tetikleyicileri ENABLE ALWAYS; işletme silinince kayıt kalır', () => {
  for (const t of ['abonelikler_silme_yok_trg', 'abonelikler_bosaltma_yok_trg', 'odemeler_silme_yok_trg',
    'odemeler_bosaltma_yok_trg', 'pcs_money_in_izi_degismez_trg', 'pcs_money_in_izi_bosaltma_yok_trg',
    'abonelikler_iz_trg', 'odemeler_iz_trg']) {
    assert.match(KOD, new RegExp(`enable always trigger ${t};`), t);
  }
  assert.doesNotMatch(KOD, /on delete cascade/);
  assert.match(KOD, /foreign key \(abonelik_id, owner_id\) references abonelikler \(id, owner_id\) on delete restrict/);
});

test('her yeni fonksiyon public/anon\'dan geri alınır', () => {
  const adlar = [...KOD.matchAll(/create or replace function (\w+)\s*\(/g)].map((m) => m[1]);
  assert.ok(adlar.length >= 11, `beklenenden az fonksiyon: ${adlar.length}`);
  for (const ad of adlar) {
    assert.match(KOD, new RegExp(`revoke all on function ${ad}\\([^)]*\\) from public, anon`), ad);
  }
});

test('davranış sınaması tam yığına bağlı ve 58 satır bekler', () => {
  assert.match(CALISTIR, /pcs_abonelik_odeme_sinama\.py/);
  assert.match(CALISTIR, /\[ "\$ab_kod" -eq 0 \]/);
  assert.match(SINAMA, /v_top < 58/);
  assert.match(SINAMA, /^rollback;\s*$/m);
});
