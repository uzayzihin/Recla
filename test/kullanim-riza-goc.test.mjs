// 0099 kullanım öncesi rıza göçü (G19) · durağan kilit.
//
// Davranış sınaması veritabanında: supabase/tests/kullanim_riza_sinama.{py,sql} (calistir.sh koşar,
// 52 satır, 13 mutasyonla kırmızısı ölçüldü). Bu dosya veritabanısız ağaçta da koşar ve şunları kilitler:
// üç rıza türü ayrı ve tabloda/RPC'de aynı liste · RPC kullanıcı kimliği almaz (başkası adına rıza yok) ·
// ekleme kaydı tetikleyicisi (update/delete/truncate) · yalnız sahibi okur · göç rıza ya da metin
// satırı eklemez · events'e yazılmaz · her fonksiyon anon'dan geri alınır · sınama tam yığına bağlı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIG = readFileSync(path.join(KOK, 'supabase/migrations/0099_kullanim_rizasi.sql'), 'utf8');
const CALISTIR = readFileSync(path.join(KOK, 'supabase/tests/calistir.sh'), 'utf8');
const SINAMA = readFileSync(path.join(KOK, 'supabase/tests/kullanim_riza_sinama.sql'), 'utf8');

const KOD = MIG.replace(/--[^\n]*/g, '');
const TURLER = ['recla_egitimi', 'diger_model_egitimi', 'vaka_yayini'];

test('göç canlıya uygulanmadı diye işaretli', () => {
  assert.match(MIG, /TASLAK · CANLIYA UYGULANMADI/);
  assert.match(MIG, /kullanıcının "evet" sözünü bekler/);
});

test('üç rıza türü her yerde aynı ve ayrı', () => {
  const listeler = [...KOD.matchAll(/riza_turu in \(([^)]*)\)|p_tur not in \(([^)]*)\)|unnest\(array\[([^\]]*)\]\)/g)]
    .map((m) => [...(m[1] || m[2] || m[3]).matchAll(/'([^']+)'/g)].map((x) => x[1]));
  assert.ok(listeler.length >= 5, `tür listesi sayısı ${listeler.length}`);
  for (const l of listeler) assert.deepEqual(l, TURLER);
});

test('RPC kullanıcı kimliği almaz; zaman sunucuda', () => {
  for (const ad of ['riza_ver', 'riza_geri_al']) {
    const imza = KOD.match(new RegExp(`function ${ad}\\(([^)]*)\\)`));
    assert.ok(imza, ad);
    assert.doesNotMatch(imza[1], /kullanici|zaman/, `${ad} imzası: ${imza[1]}`);
  }
  assert.doesNotMatch(KOD, /insert into kullanim_rizalari \([^)]*\bzaman\b/);
  for (const ad of ['riza_ver', 'riza_geri_al']) {
    const govde = KOD.match(new RegExp(`function ${ad}\\([\\s\\S]*?\\$\\$([\\s\\S]*?)\\$\\$`));
    assert.ok(govde && /v_uid uuid := auth\.uid\(\);/.test(govde[1]), `${ad} kimliği auth.uid()'den almıyor`);
  }
});

test('ekleme kaydı: update/delete/truncate tetikleyicisi iki tabloda, service_role yalnız okur+ekler', () => {
  for (const t of ['kullanim_rizalari', 'riza_metinleri']) {
    assert.match(KOD, new RegExp(`before update or delete on ${t}\\s+for each row execute function riza_ekleme_kaydi\\(\\)`));
    assert.match(KOD, new RegExp(`before truncate on ${t}\\s+for each statement execute function riza_ekleme_kaydi\\(\\)`));
  }
  assert.match(KOD, /revoke all on riza_metinleri, kullanim_rizalari from public, anon, authenticated, service_role;/);
  const grantlar = [...KOD.matchAll(/grant ([^;]+?) on (riza_metinleri|kullanim_rizalari)[^;]* to ([^;]+);/g)];
  for (const [satir, yetki] of grantlar) assert.doesNotMatch(yetki, /update|delete|truncate|all/, satir);
  for (const [satir, yetki, tablo, kime] of grantlar) {
    if (/authenticated|anon/.test(kime)) assert.match(yetki.trim(), /^select$/, satir);
    // rıza satırını kimse doğrudan eklemez (service_role dahil): yalnız security definer RPC'ler
    if (tablo === 'kullanim_rizalari') assert.match(yetki.trim(), /^select$/, satir);
  }
  for (const tetik of ['kullanim_rizalari_degismez', 'kullanim_rizalari_bosaltilmaz', 'riza_metinleri_degismez', 'riza_metinleri_bosaltilmaz', 'riza_metinleri_ozet']) {
    assert.match(KOD, new RegExp(`enable always trigger ${tetik};`), `${tetik} replica kipinde atlanır`);
  }
});

test('riza_gecerli_mi yürürlükteki metin sürümüne bakar', () => {
  const govde = KOD.match(/function riza_gecerli_mi\([\s\S]*?\$\$([\s\S]*?)\$\$/);
  assert.ok(govde, 'riza_gecerli_mi yok');
  assert.match(govde[1], /metin_surumu = \(select g\.surum from riza_metni_guncel\(p_tur\) g\)/);
});

test('yalnız sahibi okur; rıza events akışına yazılmaz; göç satır eklemez', () => {
  assert.match(KOD, /create policy kullanim_rizalari_sahibi_okur on kullanim_rizalari\s+for select to authenticated\s+using \(kullanici_id = auth\.uid\(\)\);/);
  assert.equal([...KOD.matchAll(/create policy \w+ on kullanim_rizalari/g)].length, 1);
  assert.doesNotMatch(KOD, /log_event\s*\(/);
  const fonksiyonDisi = KOD.replace(/\$\$[\s\S]*?\$\$/g, '');
  assert.doesNotMatch(fonksiyonDisi, /insert into (kullanim_rizalari|riza_metinleri)/i, 'göç gövdesi rıza/metin satırı ekliyor');
  assert.match(KOD, /göç satır ekledi/);
});

test('her yeni fonksiyon public ve anon\'dan geri alınır; riza_gecerli_mi yalnız service_role', () => {
  const fonk = [...KOD.matchAll(/create or replace function\s+(\w+)\s*\(/g)].map((m) => m[1]);
  assert.ok(fonk.length >= 7, `fonksiyon sayısı ${fonk.length}`);
  for (const ad of fonk) assert.match(KOD, new RegExp(`revoke all on function ${ad}\\([^)]*\\) from public, anon`), ad);
  assert.match(KOD, /revoke all on function riza_gecerli_mi\(uuid, uuid, text\) from public, anon, authenticated;/);
  assert.match(KOD, /grant execute on function riza_gecerli_mi\(uuid, uuid, text\) to service_role;/);
});

test('sınama tam yığına bağlı ve kırmızı örnekleri taşıyor', () => {
  assert.match(CALISTIR, /kullanim_riza_sinama\.py/);
  assert.match(CALISTIR, /\[ "\$rz_kod" -eq 0 \]/);
  for (const kirmizi of ['patron çalışanının rıza satırını okuyamaz', 'başka işletmenin patronu A\'\'nın rızalarını okuyamaz',
    'geri alınan rıza rizalarim\'\'da geri_alindi', 'Recla sunucusu geri alınan rızayı geçerli saymaz',
    'bir rıza ötekini vermez', 'süper kullanıcı bile geçmişi değiştiremez', 'kullanıcı kendi adına bile doğrudan satır yazamaz',
    'service_role bile çalışan adına', 'replica kipinde de süper kullanıcı', 'v1 rızasını v2 yürürlükteyken geçerli saymaz',
    'replica kipinde de metin özeti sunucuda hesaplanır']) {
    assert.ok(SINAMA.includes(kirmizi), kirmizi);
  }
  assert.match(SINAMA, /v_top < 52/);
});
