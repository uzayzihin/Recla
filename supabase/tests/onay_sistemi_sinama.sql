-- ============================================================================
-- 0095 · Onay sistemi · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- 1-36: 27 Eyl aşama 2 sınaması (0084 adıyla yazıldı, aynen) · 37-48: tek onay ayarı (I5): dış
-- aksiyon her kipte sorulur, kip yalnız iç işi belirler, kiracı yalnız kendi ayarını görür/yazar.
-- ============================================================================
-- supabase/tests/calistir.sh koşturur. Kırmızı örnekler (fiş, 27 Eyl): içerik sha değişince onay
-- geçersiz · süresi dolmuş onay geçersiz · kill switch açıkken gönderim 0 · başka kullanıcının
-- onayı 0 · onaysız dış aksiyon 0. Ek: reddedilen 0 · ikinci tüketim 0 · mühür değişmez · silinmez ·
-- anon/authenticated robot RPC'sini çağıramaz · push ucu yalnız bilinen servis · B, A'nın ucunu görmez.
-- Roller gerçekten değiştirilir (set local role) ve PostgREST gibi JWT iddiası da konur (request.jwt.claim.role/sub);
-- auth.uid()/auth.role() shim'i bunları okur. 49-56: robot (service_role) kapıyı atlatamaz (denetçi R1-R3, 4 Eki) · 57-63: doğrudan SQL taklidi (S1/S2) ve Y21 (onarım 2).
-- Yetki durumu göçten sonra olduğu gibi sınanır (göç public/anon/authenticated'dan açıkça geri alır;
-- Supabase'in yeni fonksiyonlara verdiği varsayılan EXECUTE de bu revoke'larla düşer).
-- ============================================================================
\set ON_ERROR_STOP on
begin;

-- PostgREST oturumu: canlıda API isteği 'authenticator' olarak bağlanır, sonra JWT rolüne geçer (set role).
-- Karar kapısı session_user = 'authenticator' ister (onarım 2); sınama bunu set session authorization ile taklit eder.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator noinherit login;
  end if;
  if not exists (select 1 from pg_roles where rolname = '__t0095_sql_rolu') then
    create role __t0095_sql_rolu nologin;   -- S2: süper kullanıcı OLMAYAN doğrudan SQL rolü (n8n gibi)
  end if;
end $$;
grant anon, authenticated, service_role to authenticator;
grant service_role to __t0095_sql_rolu;
create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role, __t0095_sql_rolu;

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
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _d select 'id' || n, (select id::text from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'Supervise maili',
  jsonb_build_object('alici', jsonb_build_array('ozgur@ornek.invalid'), 'konu', 'Pilot', 'metin', 'Merhaba ' || n,
                     'ekler', jsonb_build_array(jsonb_build_object('ad', 'teklif.pdf', 'sha256', repeat('a', 64), 'boyut', 1024)))))
  from generate_series(1, 4) n;
insert into _d select 'h' || n, a.content_hash from generate_series(1, 4) n
  join approvals a on a.id = (select deger::uuid from _d where ad = 'id' || n);
reset role; reset session authorization;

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
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 2, 'onaysız (pending) tüketim 0', not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;
reset role; reset session authorization;

-- ── KIRMIZI: başka kullanıcının onayı 0 (B, A'nın satırına karar veremez, göremez)
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000b1';
insert into _b select 3, 'B, A''nın onayına karar veremez', r = 'bulunamadi', r
  from onay_karar(pg_temp.d('id1')::uuid, 'approved', pg_temp.d('h1')) r;
insert into _b select 4, 'B, A''nın onay satırını göremez (RLS)', count(*) = 0, count(*)::text
  from approvals where id = pg_temp.d('id1')::uuid;
reset role; reset session authorization;

-- ── KIRMIZI: anon karar veremez; authenticated robot RPC'lerini çağıramaz
set local session authorization authenticator; set local role anon; set local request.jwt.claim.role = 'anon'; set local request.jwt.claim.sub = '';
do $$ begin
  perform onay_karar(pg_temp.d('id1')::uuid, 'approved', pg_temp.d('h1'));
  insert into _b values (5, 'anon onay_karar çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then
  insert into _b values (5, 'anon onay_karar çağıramaz', true, sqlerrm);
end $$;
reset role; reset session authorization;
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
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
reset role; reset session authorization;

-- ── Süre dolması: now() işlem boyunca sabit → expires_at geçmişe çekilir (yalnız test; koruma tetikleyicisi kapatılarak)
alter table approvals disable trigger approvals_dis_eylem_koru_trg;
update approvals set expires_at = now() - interval '1 minute'
 where id in (pg_temp.d('id2')::uuid, pg_temp.d('id4')::uuid);
alter table approvals enable trigger approvals_dis_eylem_koru_trg;

-- ── KIRMIZI: süresi dolmuş onay geçersiz (karar da tüketim de)
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _b select 14, 'süresi dolmuş satıra karar verilmez', r = 'suresi_doldu', r
  from onay_karar(pg_temp.d('id2')::uuid, 'approved', pg_temp.d('h2')) r;
reset role; reset session authorization;
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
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
reset role; reset session authorization;

-- ── KIRMIZI: kill switch açıkken (send_enabled=false) gönderim 0 — onay olsa bile
select * from recla_kill_switch(false, 'sınama 0095') \g /dev/null
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 21, 'kill switch kapalıyken tüketim 0', not t.izin and t.sebep = 'platform_send_disabled', t.sebep
  from onay_tuket(pg_temp.d('id1')::uuid, pg_temp.icerik(1)) t;
reset role; reset session authorization;
select * from recla_kill_switch(true, 'sınama 0095 geri') \g /dev/null

-- ── Geçerli yol: 1 kez true, ikinci 0
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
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
reset role; reset session authorization;

-- ── Push abonelikleri
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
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
reset role; reset session authorization;
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 34, 'robot A''nın açık uçlarını alır', count(*) = 1, count(*)::text
  from push_uclari('00000000-0000-4000-8000-00000000a0a0');
select push_sonuc(pg_temp.d('abA')::uuid, pg_temp.d('id1')::uuid, 410);
insert into _b select 35, '410 dönen uç iptal', count(*) = 0, count(*)::text
  from push_uclari('00000000-0000-4000-8000-00000000a0a0');
reset role; reset session authorization;

-- ── Denetim kaydı: her adım events'te
insert into _b select 36, 'events: istek 4 · karar ≥3 · tüketim 1 · ret ≥7',
  count(*) filter (where type = 'approval.requested') = 4
  and count(*) filter (where type = 'approval.decided') >= 3
  and count(*) filter (where type = 'approval.consumed') = 1
  and count(*) filter (where type = 'approval.consume_denied') >= 7,
  string_agg(distinct type, ',')
  from events where owner_id = '00000000-0000-4000-8000-00000000a0a0';

-- ── Tek onay ayarı (I5 · B2 · B19)
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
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
reset role; reset session authorization;
set local session authorization authenticator; set local role anon; set local request.jwt.claim.role = 'anon'; set local request.jwt.claim.sub = '';
do $$ begin
  perform onay_ayari_yaz('kural');
  insert into _b values (44, 'anon onay_ayari_yaz çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (44, 'anon onay_ayari_yaz çağıramaz', true, sqlerrm);
end $$;
reset role; reset session authorization;
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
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
reset role; reset session authorization;
insert into _b select 48, 'events: ayar değişikliği 2 satır (A kural · B kritik)',
  count(*) = 2, string_agg(payload::text, ' ')
  from events where type = 'onay_ayari.degisti';

-- ── KIRMIZI: robot (service_role anahtarı) kapıyı kendi kendine açamaz (denetçi #135 R1-R3, 4 Eki)
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _d select 'id6', (select id::text from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'R1 sınaması', pg_temp.icerik(6)));
do $$ begin  -- R1: tek UPDATE ile 'approved'
  update approvals set status = 'approved', decided_at = now() where id = pg_temp.d('id6')::uuid;
  insert into _b values (49, 'R1 robot tek UPDATE ile onaylayamaz', false, 'update geçti');
exception when raise_exception then insert into _b values (49, 'R1 robot tek UPDATE ile onaylayamaz', true, sqlerrm);
end $$;
do $$ begin  -- R1b: sahibin kimliğini decided_by'a yazsa da (JWT rolü service_role)
  update approvals set status = 'approved', decided_at = now(), decided_by = '00000000-0000-4000-8000-0000000000a1'
   where id = pg_temp.d('id6')::uuid;
  insert into _b values (50, 'R1b robot sahibin kimliğini yazarak onaylayamaz', false, 'update geçti');
exception when raise_exception then insert into _b values (50, 'R1b robot sahibin kimliğini yazarak onaylayamaz', true, sqlerrm);
end $$;
do $$ begin  -- R2: doğrudan INSERT approved, 30 gün
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, payload, content_hash, status, decided_at, expires_at)
  values ('00000000-0000-4000-8000-00000000a0a0', 'message_batch', 'dis_eylem:mail', gen_random_uuid(), 'R2', pg_temp.icerik(7),
          encode(sha256(convert_to(pg_temp.icerik(7)::text, 'UTF8')), 'hex'), 'approved', now(), now() + interval '30 days');
  insert into _b values (51, 'R2 robot onaylı satırı doğrudan ekleyemez', false, 'insert geçti');
exception when raise_exception then insert into _b values (51, 'R2 robot onaylı satırı doğrudan ekleyemez', true, sqlerrm);
end $$;
do $$ begin  -- R2b: pending ama mühür içerikle uyuşmuyor
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, payload, content_hash, expires_at)
  values ('00000000-0000-4000-8000-00000000a0a0', 'message_batch', 'dis_eylem:mail', gen_random_uuid(), 'R2b', pg_temp.icerik(7),
          repeat('0', 64), now() + interval '1 day');
  insert into _b values (52, 'R2b mührü içerikle uyuşmayan satır doğmaz', false, 'insert geçti');
exception when raise_exception then insert into _b values (52, 'R2b mührü içerikle uyuşmayan satır doğmaz', true, sqlerrm);
end $$;
with i as (insert into approvals (owner_id, kind, subject_type, subject_id, summary, payload, content_hash)
  values ('00000000-0000-4000-8000-00000000a0a0', 'message_batch', 'batches', gen_random_uuid(), 'parti', pg_temp.icerik(8), 'x')
  returning id)
insert into _d select 'id8', id::text from i;
do $$ begin  -- R3: batch satırını dış eyleme çevirip onaylı yapma
  update approvals set subject_type = 'dis_eylem:mail', status = 'approved', decided_at = now(),
         payload = pg_temp.icerik(8), content_hash = encode(sha256(convert_to(pg_temp.icerik(8)::text, 'UTF8')), 'hex'),
         expires_at = now() + interval '1 day'
   where id = pg_temp.d('id8')::uuid;
  insert into _b values (53, 'R3 batch satırı dış eyleme çevrilemez', false, 'update geçti');
exception when raise_exception then insert into _b values (53, 'R3 batch satırı dış eyleme çevrilemez', true, sqlerrm);
end $$;
insert into _b select 54, 'R1-R3 sonrası robotun tüketimi 0 (id6 bekliyor)', not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from onay_tuket(pg_temp.d('id6')::uuid, pg_temp.icerik(6)) t;
reset role; reset session authorization;
-- Push ucu ele geçirilemez: B, A'nın uç adresiyle abone olursa satır A'da kalır
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _d select 'abA2', push_abone_ol('https://web.push.apple.com/A-ikinci-uc', repeat('B', 87), repeat('a', 22), 'iPhone A')::text;
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000b1';
do $$ begin
  perform push_abone_ol('https://web.push.apple.com/A-ikinci-uc', repeat('C', 87), repeat('c', 22), 'iPhone B');
  insert into _b values (55, 'B, A''nın push ucunu kendine çekemez', false, 'çağrı geçti');
exception when unique_violation then insert into _b values (55, 'B, A''nın push ucunu kendine çekemez', true, sqlerrm);
end $$;
reset role; reset session authorization;
insert into _b select 56, 'uç A''da kaldı, anahtarı değişmedi', owner_id = '00000000-0000-4000-8000-00000000a0a0' and p256dh = repeat('B', 87),
  owner_id::text from push_abonelik where endpoint = 'https://web.push.apple.com/A-ikinci-uc';

-- ── KIRMIZI (onarım 2): doğrudan SQL bağlantısı JWT iddiasını kendisi koyup karar veremez (denetçi #135 2. tur S1/S2)
set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _d select 'id9', (select id::text from onay_iste('00000000-0000-4000-8000-00000000a0a0', 'mail', 'S1/S2 sınaması', pg_temp.icerik(9)));
insert into _d select 'h9', content_hash from approvals where id = pg_temp.d('id9')::uuid;
reset role;
-- S1: postgres oturumu, sahibin JWT iddiasını taklit eder, rolü authenticated yapar, onay_karar çağırır
set local role authenticated; set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
do $$ begin
  perform onay_karar(pg_temp.d('id9')::uuid, 'approved', pg_temp.d('h9'));
  insert into _b values (57, 'S1 postgres oturumu sahip taklidiyle onaylayamaz', false, 'karar geçti');
exception when raise_exception then insert into _b values (57, 'S1 postgres oturumu sahip taklidiyle onaylayamaz', true, sqlerrm);
end $$;
reset role;
-- S2: süper kullanıcı OLMAYAN SQL rolü (service_role üyesi), aynı taklit: onay_karar ve doğrudan UPDATE
set local session authorization __t0095_sql_rolu;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
set local role service_role;
do $$ begin
  update approvals set status = 'approved', decided_at = now(), decided_by = '00000000-0000-4000-8000-0000000000a1'
   where id = pg_temp.d('id9')::uuid;
  insert into _b values (58, 'S2 süper kullanıcı olmayan SQL rolü sahip taklidiyle onaylayamaz', false, 'update geçti');
exception when raise_exception then insert into _b values (58, 'S2 süper kullanıcı olmayan SQL rolü sahip taklidiyle onaylayamaz', true, sqlerrm);
end $$;
reset role; reset session authorization;
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 59, 'S1/S2 sonrası tüketim 0 (id9 bekliyor)', not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from onay_tuket(pg_temp.d('id9')::uuid, pg_temp.icerik(9)) t;
reset role; reset session authorization;
-- Sahibin /app yolu (authenticator → authenticated → onay_karar) aynı satırda onaylar
set local session authorization authenticator; set local role authenticated; set local request.jwt.claim.role = 'authenticated';
set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000000a1';
insert into _b select 60, 'sahibin /app oturumu onaylar', r = 'onaylandi', r from onay_karar(pg_temp.d('id9')::uuid, 'approved', pg_temp.d('h9')) r;
reset role; reset session authorization;
-- Y21: karar alanları karardan sonra değişmez (robot bile)
set local session authorization authenticator; set local role service_role; set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
do $$ begin
  update approvals set decided_by = '00000000-0000-4000-8000-0000000000b1', decision_note = 'robot yazdı' where id = pg_temp.d('id9')::uuid;
  insert into _b values (61, 'Y21 karar veren ve not karardan sonra değişmez', false, 'update geçti');
exception when raise_exception then insert into _b values (61, 'Y21 karar veren ve not karardan sonra değişmez', true, sqlerrm);
end $$;
do $$ begin
  update approvals set decided_at = now() - interval '1 hour' where id = pg_temp.d('id9')::uuid;
  insert into _b values (62, 'Y21 karar anı karardan sonra değişmez', false, 'update geçti');
exception when raise_exception then insert into _b values (62, 'Y21 karar anı karardan sonra değişmez', true, sqlerrm);
end $$;
reset role; reset session authorization;
insert into _b select 63, 'karar izi: id9 için tek approval.decided, karar veren sahip',
  count(*) = 1 and bool_and(payload->>'decided_by' = '00000000-0000-4000-8000-0000000000a1'), count(*)::text
  from events where type = 'approval.decided' and ref_id = pg_temp.d('id9')::uuid;

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 63 then
    raise exception '0095 ❌ onay sistemi sınaması: % / % kırmızı', v_kir, v_top;
  end if;
  raise notice '0095 ✅ onay sistemi sınaması % / % (onaysız 0 · başka kullanıcı 0 · süre dolmuş 0 · içerik değişti 0 · ikinci tüketim 0 · kill switch 0 · kural kipinde dış aksiyon sorulur · robot kendi onaylayamaz · doğrudan SQL taklidi 0)', v_top - v_kir, v_top;
end $$;
rollback;
