-- ============================================================================
-- 0095 · Onay sistemi · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- 1-36: 27 Eyl aşama 2 sınaması (0084 adıyla yazıldı, aynen) · 37-48: tek onay ayarı (I5): dış
-- aksiyon her kipte sorulur, kip yalnız iç işi belirler, kiracı yalnız kendi ayarını görür/yazar.
-- ============================================================================
-- supabase/tests/calistir.sh koşturur. Kırmızı örnekler (fiş, 27 Eyl): içerik sha değişince onay
-- geçersiz · süresi dolmuş onay geçersiz · kill switch açıkken gönderim 0 · başka kullanıcının
-- onayı 0 · onaysız dış aksiyon 0. Ek: reddedilen 0 · ikinci tüketim 0 · mühür değişmez · silinmez ·
-- anon/authenticated robot RPC'sini çağıramaz · push ucu yalnız bilinen servis · B, A'nın ucunu görmez.
-- Roller gerçekten değiştirilir (set local role); auth.uid() shim'i request.jwt.claim.sub okur.
-- Yetki durumu göçten sonra olduğu gibi sınanır (göç public/anon/authenticated'dan açıkça geri alır;
-- Supabase'in yeni fonksiyonlara verdiği varsayılan EXECUTE de bu revoke'larla düşer).
-- ============================================================================
\set ON_ERROR_STOP on
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', '__t0095_a@recla.invalid'),
  ('00000000-0000-4000-8000-0000000000b1', '__t0095_b@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  ('00000000-0000-4000-8000-00000000a0a0', '00000000-0000-4000-8000-0000000000a1', '__TEST__ 0095 A'),
  ('00000000-0000-4000-8000-00000000b0b0', '00000000-0000-4000-8000-0000000000b1', '__TEST__ 0095 B');
insert into platform_flags (key, value, reason) values
  ('send_enabled', 'true', 'sınama'), ('outreach_engine_enabled', 'true', 'sınama'), ('call_engine_enabled', 'true', 'sınama')
  on conflict (key) do update set value = 'true';

-- ── Robot (service_role) onay açar: id1 (onaylanacak), id2 (süresi dolacak), id3 (reddedilecek), id4 (onay sonrası süre dolacak)
set local role service_role;
insert into _d select 'id' || n, (select id::text from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'Supervise maili',
  jsonb_build_object('alici', jsonb_build_array('ozgur@ornek.invalid'), 'konu', 'Pilot', 'metin', 'Merhaba ' || n,
                     'ekler', jsonb_build_array(jsonb_build_object('ad', 'teklif.pdf', 'sha256', repeat('a', 64), 'boyut', 1024)))))
  from generate_series(1, 4) n;
insert into _d select 'h' || n, a.content_hash from generate_series(1, 4) n
  join approvals a on a.id = (select deger::uuid from _d where ad = 'id' || n);
reset role;

-- icerik(n): robotun göndereceği içerik (onay_iste'ye verilenle aynı)
create or replace function pg_temp.icerik(n int) returns jsonb language sql as $$
  select jsonb_build_object('alici', jsonb_build_array('ozgur@ornek.invalid'), 'konu', 'Pilot', 'metin', 'Merhaba ' || n,
    'ekler', jsonb_build_array(jsonb_build_object('ad', 'teklif.pdf', 'sha256', repeat('a', 64), 'boyut', 1024)))
$$;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
grant execute on function pg_temp.icerik(int), pg_temp.d(text) to anon, authenticated, service_role;

insert into _b values (1, 'mühür = sha256(içerik::text), veritabanında',
  pg_temp.d('h1') = encode(sha256(convert_to(pg_temp.icerik(1)::text, 'UTF8')), 'hex'), pg_temp.d('h1'));

-- ── KIRMIZI: onaysız dış aksiyon 0
set local role service_role;
insert into _b select 2, 'onaysız (pending) tüketim 0', not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;
reset role;

-- ── KIRMIZI: başka kullanıcının onayı 0 (B, A'nın satırına karar veremez, göremez)
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000b1';
insert into _b select 3, 'B, A''nın onayına karar veremez', r = 'bulunamadi', r
  from onay_karar(pg_temp.d('id1')::uuid, 'approved', pg_temp.d('h1')) r;
insert into _b select 4, 'B, A''nın onay satırını göremez (RLS)', count(*) = 0, count(*)::text
  from approvals where id = pg_temp.d('id1')::uuid;
reset role;

-- ── KIRMIZI: anon karar veremez; authenticated robot RPC'lerini çağıramaz
set local role anon;
do $$ begin
  perform onay_karar(pg_temp.d('id1')::uuid, 'approved', pg_temp.d('h1'));
  insert into _b values (5, 'anon onay_karar çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then
  insert into _b values (5, 'anon onay_karar çağıramaz', true, sqlerrm);
end $$;
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
do $$ begin
  perform * from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1));
  insert into _b values (6, 'kiracı onay_tuket çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then
  insert into _b values (6, 'kiracı onay_tuket çağıramaz', true, sqlerrm);
end $$;
do $$ begin
  perform * from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'x', '{"a":1}'::jsonb);
  insert into _b values (7, 'kiracı onay_iste çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then
  insert into _b values (7, 'kiracı onay_iste çağıramaz', true, sqlerrm);
end $$;
do $$ begin
  update approvals set status = 'approved' where id = pg_temp.d('id1')::uuid;
  insert into _b values (8, 'kiracı approvals''a doğrudan yazamaz', false, 'update geçti');
exception when insufficient_privilege then
  insert into _b values (8, 'kiracı approvals''a doğrudan yazamaz', true, sqlerrm);
end $$;

-- ── A: yanlış mühürle karar 0, doğru mühürle onay
insert into _b select 9, 'yanlış mühürle karar geçmez', r = 'muhur_uyusmuyor', r
  from onay_karar(pg_temp.d('id1')::uuid, 'approved', repeat('0', 64)) r;
insert into _b select 10, 'A kendi onayını verir', r = 'onaylandi', r
  from onay_karar(pg_temp.d('id1')::uuid, 'approved', pg_temp.d('h1')) r;
insert into _b select 11, 'ikinci karar geçmez', r = 'karar_verilmis', r
  from onay_karar(pg_temp.d('id1')::uuid, 'rejected', pg_temp.d('h1')) r;
insert into _b select 12, 'A reddeder (id3)', r = 'reddedildi', r
  from onay_karar(pg_temp.d('id3')::uuid, 'rejected', pg_temp.d('h3')) r;
insert into _b select 13, 'A onaylar (id4)', r = 'onaylandi', r
  from onay_karar(pg_temp.d('id4')::uuid, 'approved', pg_temp.d('h4')) r;
reset role;

-- ── Süre dolması: now() işlem boyunca sabit → expires_at geçmişe çekilir (yalnız test; koruma tetikleyicisi kapatılarak)
alter table approvals disable trigger approvals_dis_eylem_koru_trg;
update approvals set expires_at = now() - interval '1 minute'
 where id in (pg_temp.d('id2')::uuid, pg_temp.d('id4')::uuid);
alter table approvals enable trigger approvals_dis_eylem_koru_trg;

-- ── KIRMIZI: süresi dolmuş onay geçersiz (karar da tüketim de)
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _b select 14, 'süresi dolmuş satıra karar verilmez', r = 'suresi_doldu', r
  from onay_karar(pg_temp.d('id2')::uuid, 'approved', pg_temp.d('h2')) r;
reset role;
set local role service_role;
insert into _b select 15, 'onaylı ama süresi dolmuş tüketim 0', not t.izin and t.sebep = 'suresi_doldu', t.sebep
  from onay_tuket(pg_temp.d('id4')::uuid, pg_temp.icerik(4)) t;
insert into _b select 16, 'süresi dolan satır expired olur', status = 'expired', status
  from approvals where id = pg_temp.d('id4')::uuid;

-- ── KIRMIZI: reddedilen 0
insert into _b select 17, 'reddedilen tüketim 0', not t.izin and t.sebep = 'onaylanmadi_rejected', t.sebep
  from onay_tuket(pg_temp.d('id3')::uuid, pg_temp.icerik(3)) t;

-- ── KIRMIZI: içerik sha değişince onay geçersiz (metin, alıcı, ek)
insert into _b select 18, 'metin değişince tüketim 0', not t.izin and t.sebep = 'icerik_degisti', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1) || '{"metin":"Merhaba 1 (değişti)"}'::jsonb) t;
insert into _b select 19, 'alıcı eklenince tüketim 0', not t.izin and t.sebep = 'icerik_degisti', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1) || '{"alici":["ozgur@ornek.invalid","baska@ornek.invalid"]}'::jsonb) t;
insert into _b select 20, 'ek sha256 değişince tüketim 0', not t.izin and t.sebep = 'icerik_degisti', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, jsonb_set(pg_temp.icerik(1), '{ekler,0,sha256}', to_jsonb(repeat('b', 64)))) t;
reset role;

-- ── KIRMIZI: kill switch açıkken (send_enabled=false) gönderim 0 — onay olsa bile
select * from recla_kill_switch(false, 'sınama 0095') \g /dev/null
set local role service_role;
insert into _b select 21, 'kill switch kapalıyken tüketim 0', not t.izin and t.sebep = 'platform_send_disabled', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;
reset role;
select * from recla_kill_switch(true, 'sınama 0095 geri') \g /dev/null

-- ── Geçerli yol: 1 kez true, ikinci 0
set local role service_role;
insert into _b select 22, 'onaylı + aynı içerik + süre içinde + switch açık: izin', t.izin and t.sebep = 'onaylandi', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;
insert into _b select 23, 'ikinci tüketim 0', not t.izin and t.sebep = 'zaten_kullanildi', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;

-- ── Mühür değişmez, satır silinmez (service_role bile)
do $$ begin
  update approvals set payload = '{"metin":"sonradan"}' where id = pg_temp.d('id1')::uuid;
  insert into _b values (24, 'payload sonradan değişmez', false, 'update geçti');
exception when raise_exception then insert into _b values (24, 'payload sonradan değişmez', true, sqlerrm);
end $$;
do $$ begin
  update approvals set tuketildi_at = null where id = pg_temp.d('id1')::uuid;
  insert into _b values (25, 'tüketim geri açılamaz', false, 'update geçti');
exception when raise_exception then insert into _b values (25, 'tüketim geri açılamaz', true, sqlerrm);
end $$;
do $$ begin
  delete from approvals where id = pg_temp.d('id3')::uuid;
  insert into _b values (26, 'dış eylem onayı silinmez', false, 'delete geçti');
exception when raise_exception then insert into _b values (26, 'dış eylem onayı silinmez', true, sqlerrm);
end $$;
do $$ begin
  update approvals set status = 'approved', decided_at = now() where id = pg_temp.d('id3')::uuid;
  insert into _b values (27, 'reddedilen sonradan onaylanamaz', false, 'update geçti');
exception when raise_exception then insert into _b values (27, 'reddedilen sonradan onaylanamaz', true, sqlerrm);
end $$;
do $$ begin
  perform * from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'x', '{"a":1}'::jsonb, interval '8 days');
  insert into _b values (28, 'süre 7 günü aşamaz', false, 'geçti');
exception when invalid_parameter_value then insert into _b values (28, 'süre 7 günü aşamaz', true, sqlerrm);
end $$;
reset role;

-- ── Push abonelikleri
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _d select 'abA', push_abone_ol('https://web.push.apple.com/QGuQyavXutnMH3bP-test', repeat('B', 87), repeat('a', 22), 'iPhone')::text;
do $$ begin
  perform push_abone_ol('https://evil.example.com/topla', repeat('B', 87), repeat('a', 22), 'x');
  insert into _b values (29, 'push ucu yalnız bilinen servis (SSRF)', false, 'geçti');
exception when check_violation then insert into _b values (29, 'push ucu yalnız bilinen servis (SSRF)', true, sqlerrm);
end $$;
do $$ begin
  insert into push_abonelik (owner_id, auth_user_id, endpoint, p256dh, auth)
  values ('00000000-0000-4000-8000-00000000a0a0', '00000000-0000-4000-8000-0000000000a1', 'https://fcm.googleapis.com/x', repeat('B', 87), repeat('a', 22));
  insert into _b values (30, 'kiracı push_abonelik''e doğrudan yazamaz', false, 'insert geçti');
exception when insufficient_privilege then insert into _b values (30, 'kiracı push_abonelik''e doğrudan yazamaz', true, sqlerrm);
end $$;
insert into _b select 31, 'A kendi ucunu görür', count(*) = 1, count(*)::text from push_abonelik;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000b1';
insert into _b select 32, 'B, A''nın ucunu görmez', count(*) = 0, count(*)::text from push_abonelik;
insert into _b select 33, 'B, A''nın ucunu iptal edemez', push_abone_sil('https://web.push.apple.com/QGuQyavXutnMH3bP-test') = 0, 'satır';
reset role;
set local role service_role;
insert into _b select 34, 'robot A''nın açık uçlarını alır', count(*) = 1, count(*)::text
  from push_uclari('00000000-0000-4000-8000-00000000a0a0');
select push_sonuc(pg_temp.d('abA')::uuid, pg_temp.d('id1')::uuid, 410);
insert into _b select 35, '410 dönen uç iptal', count(*) = 0, count(*)::text
  from push_uclari('00000000-0000-4000-8000-00000000a0a0');
reset role;

-- ── Denetim kaydı: her adım events'te
insert into _b select 36, 'events: istek 4 · karar ≥3 · tüketim 1 · ret ≥7',
  count(*) filter (where type = 'approval.requested') = 4
  and count(*) filter (where type = 'approval.decided') >= 3
  and count(*) filter (where type = 'approval.consumed') = 1
  and count(*) filter (where type = 'approval.consume_denied') >= 7,
  string_agg(distinct type, ',')
  from events where owner_id = '00000000-0000-4000-8000-00000000a0a0';

-- ── Tek onay ayarı (I5 · B2 · B19)
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _b select 37, 'kayıt yokken kip her_eylem (varsayılan sor)', k = 'her_eylem', k from onay_ayari_oku() k;
insert into _d select 'kipA', onay_ayari_yaz('kural');
-- okuma ayrı ifadede: stable onay_ayari_oku() aynı ifadedeki yazımı görmez (sorgu başı anlık görüntü)
insert into _b select 38, 'A kipini kural yapar', pg_temp.d('kipA') = 'kural' and k = 'kural', k from onay_ayari_oku() k;
do $$ begin
  perform onay_ayari_yaz('hic_sorma');
  insert into _b values (39, 'tanımsız kip reddedilir', false, 'geçti');
exception when invalid_parameter_value then insert into _b values (39, 'tanımsız kip reddedilir', true, sqlerrm);
end $$;
do $$ begin
  update onay_ayari set kip = 'her_eylem';
  insert into onay_ayari (owner_id, kip) values ('00000000-0000-4000-8000-00000000b0b0', 'kural');
  insert into _b values (40, 'kiracı onay_ayari''na doğrudan yazamaz', false, 'yazım geçti');
exception when insufficient_privilege then insert into _b values (40, 'kiracı onay_ayari''na doğrudan yazamaz', true, sqlerrm);
end $$;
do $$ begin
  perform onay_gerekli_mi('00000000-0000-4000-8000-00000000a0a0', true);
  insert into _b values (41, 'kiracı onay_gerekli_mi çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (41, 'kiracı onay_gerekli_mi çağıramaz', true, sqlerrm);
end $$;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000b1';
insert into _b select 42, 'B, A''nın ayarını görmez; B''nin kipi kendi varsayılanı',
  (select count(*) from onay_ayari) = 0 and onay_ayari_oku() = 'her_eylem', (select count(*) from onay_ayari)::text;
insert into _b select 43, 'B kritik yazınca A''nınki değişmez', k = 'kritik', k from onay_ayari_yaz('kritik') k;
reset role;
set local role anon;
do $$ begin
  perform onay_ayari_yaz('kural');
  insert into _b values (44, 'anon onay_ayari_yaz çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (44, 'anon onay_ayari_yaz çağıramaz', true, sqlerrm);
end $$;
reset role;
set local role service_role;
-- KIRMIZI: kip "kural" iken bile dış aksiyon sorulur ve onaysız tüketim 0
insert into _b select 45, 'kural kipinde dış aksiyon yine sorulur', onay_gerekli_mi('00000000-0000-4000-8000-00000000a0a0', true),
  (select kip from onay_ayari where owner_id = '00000000-0000-4000-8000-00000000a0a0');
insert into _d select 'id5', (select id::text from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'kural kipi sınaması',
  pg_temp.icerik(5)));
insert into _b select 46, 'kural kipinde onaysız tüketim yine 0', not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from onay_tuket(pg_temp.d('id5')::uuid, pg_temp.icerik(5)) t;
insert into _b select 47, 'iç iş: kural sormaz · kritik yalnız kritikte · varsayılan sorar · bilinmeyen owner sorar',
  onay_gerekli_mi('00000000-0000-4000-8000-00000000a0a0', false) = false
  and onay_gerekli_mi('00000000-0000-4000-8000-00000000b0b0', false, true) = true
  and onay_gerekli_mi('00000000-0000-4000-8000-00000000b0b0', false, false) = false
  and onay_gerekli_mi('00000000-0000-4000-8000-0000000000ff', false) = true
  and onay_gerekli_mi('00000000-0000-4000-8000-00000000a0a0', null) = true, 'dört kip';
reset role;
insert into _b select 48, 'events: ayar değişikliği 2 satır (A kural · B kritik)',
  count(*) = 2, string_agg(payload::text, ' ')
  from events where type = 'onay_ayari.degisti';

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 48 then
    raise exception '0095 ❌ onay sistemi sınaması: % / % kırmızı', v_kir, v_top;
  end if;
  raise notice '0095 ✅ onay sistemi sınaması % / % (onaysız 0 · başka kullanıcı 0 · süre dolmuş 0 · içerik değişti 0 · ikinci tüketim 0 · kill switch 0 · kural kipinde dış aksiyon sorulur)', v_top - v_kir, v_top;
end $$;
rollback;
