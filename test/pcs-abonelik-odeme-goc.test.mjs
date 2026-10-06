// 0101 PCS B2B MONEY IN kaydı (abonelik · ödeme ayrı tablo · yönetici RPC · iz) · durağan kilit.
//
// Davranış sınaması veritabanında: supabase/tests/pcs_abonelik_odeme_sinama.{py,sql} (calistir.sh koşar,
// 83 satır, mutasyonla kırmızısı ölçüldü). Bu dosya veritabanısız ağaçta da koşar ve şunları kilitler:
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

test('IBAN numarası tutan sütun yok; kanıt referansı harf/rakam dışı atılıp TR yapısı + mod-97 ile süzülür; plan rakamsız', () => {
  for (const m of KOD.matchAll(/create table if not exists (\w+) \(([\s\S]*?)\n\);/g)) {
    assert.doesNotMatch(m[2], /^\s*\w*iban\w*\s/im, `${m[1]} tablosunda IBAN sütunu`);
  }
  assert.match(KOD, /yontem\s+text not null default 'IBAN' check \(yontem = 'IBAN'\)/);
  assert.match(KOD, /kanit_ref\s+text check \(kanit_ref is null or \(length\(kanit_ref\) between 1 and 200 and not metinde_iban_var\(kanit_ref\)\)\)/);
  assert.match(KOD, /upper\(regexp_replace\(n, '\[\^0-9A-Za-z\]', '', 'g'\)\)/, 'harf/rakam dışı atılmıyor');
  assert.match(KOD, /if n ~ 'TR\[0-9\]\{24\}' then return true;/, 'TR yapısı');
  assert.match(KOD, /n := normalize\(p, NFKC\);/, 'NFKC yok');
  assert.match(KOD, /n := translate\(n, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९', '012345678901234567890123456789'\);/, 'Arap-Hint/Devanagari rakam yok');
  assert.match(KOD, /n := translate\(n, 'АВЕКМНОРСТУХ/, 'Kiril benzer harf yok');
  const ulke = KOD.match(/u jsonb := '(\{[\s\S]*?\})';/);
  assert.ok(ulke, 'ülke tablosu yok');
  const tablo = JSON.parse(ulke[1]);
  assert.equal(Object.keys(tablo).length, 89, 'SWIFT IBAN Registry 89 ülke');
  assert.equal(tablo.HN, 28); assert.equal(tablo.TR, 26);
  assert.match(MIG, /SWIFT IBAN Registry TXT \(https:\/\/www\.swift\.com\/swift-resource\/11971\/download\)/);
  assert.match(KOD, /iban_mod97_gecerli\('TR' \|\| w\)/, 'ülke kodsuz TR gövdesi');
  assert.match(KOD, /plan\s+text not null default 'taban' check \(plan ~ '\^\[a-z_\]\{2,40\}\$'\)/, 'plan rakam alabiliyor');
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

test('başka göçün yazım izi tetiği (sunucu_*) 3 tabloda düşürülür ve yapı denetimi yabancı tetiği sayar', () => {
  assert.match(KOD, /tgname like 'sunucu\\_%'[\s\S]*?execute format\('drop trigger %I on %s'/);
  assert.match(KOD, /yabancı tetik \(events''e iz akıtabilir\)/);
});

test('her yeni fonksiyon public/anon\'dan geri alınır', () => {
  const adlar = [...KOD.matchAll(/create or replace function (\w+)\s*\(/g)].map((m) => m[1]);
  assert.ok(adlar.length >= 13, `beklenenden az fonksiyon: ${adlar.length}`);
  for (const ad of adlar) {
    assert.match(KOD, new RegExp(`revoke all on function ${ad}\\([^)]*\\) from public, anon`), ad);
  }
});

test('davranış sınaması tam yığına bağlı ve 83 satır bekler', () => {
  assert.match(CALISTIR, /pcs_abonelik_odeme_sinama\.py/);
  assert.match(CALISTIR, /\[ "\$ab_kod" -eq 0 \]/);
  assert.match(SINAMA, /v_top < 83/);
  assert.match(SINAMA, /^rollback;\s*$/m);
});

test('0099 · 0100 · 0101 · 0102 sınamaları tam yığında birlikte: adım düşerse kilit kırmızı', () => {
  // #152 rebase (323b9499): calistir.sh çakışması "hepsini tut" ile çözüldü; bir tarafın adımı düşmesin.
  for (const [betik, kod] of [['kullanim_riza_sinama.py', 'rz_kod'], ['teshis_kill_switch_sinama.py', 'tk_kod'],
    ['pcs_abonelik_odeme_sinama.py', 'ab_kod'], ['ai_harcama_sinama.py', 'ai_kod']]) {
    assert.match(CALISTIR, new RegExp(`python3 "\\$BURASI/${betik.replace('.', '\\.')}"`), betik);
    assert.match(CALISTIR, new RegExp(`^${kod}=\\$\\{PIPESTATUS\\[0\\]\\}$`, 'm'), kod);
  }
  const yesil = CALISTIR.split('\n').find((s) => s.includes('TÜM YIĞIN YEŞİL') === false && /^if \[ "\$hata_sayisi" -eq 0 \]/.test(s));
  assert.ok(yesil, 'YEŞİL kapısı bulunamadı');
  for (const kod of ['rz_kod', 'tk_kod', 'ab_kod', 'ai_kod']) assert.match(yesil, new RegExp(`\\[ "\\$${kod}" -eq 0 \\]`), kod);
  // 0102 kodu hem YEŞİL kapısında hem genel sayaçta: adım bloğu bütün silinirse set -u 'ai_kod: unbound variable' verir
  assert.match(CALISTIR, /\[ "\$ai_kod" -eq 0 \] \|\| \{[^}]*hata_sayisi=\$\(\(hata_sayisi\+1\)\)/);
});

test('test şiminde auth.jwt() tek tanım (iki create or replace yan yana birleşirse sonraki ezer)', () => {
  const SHIM = readFileSync(path.join(KOK, 'supabase/tests/00_supabase_shim.sql'), 'utf8').replace(/--[^\n]*/g, '');
  assert.equal((SHIM.match(/create or replace function auth\.jwt\(\)/g) || []).length, 1);
});
