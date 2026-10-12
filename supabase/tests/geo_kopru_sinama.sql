-- ============================================================================
-- 0105 · recla-geo köprüsü · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/geo_kopru_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnekler: anon/kiracı doğrudan okuyamaz-yazamaz · başka işletmenin sitesi/işi görünmez ·
-- onaysız 6/9 isteği RET · kiracı koşucu RPC'si çağıramaz · çift iş 0 · durdurulan/ayrılan/duraklatılan iş alınmaz.
-- ============================================================================
\set ON_ERROR_STOP on
-- PostgREST oturumu taklidi (onay_sistemi_sinama.sql:18-28 deseni): onay_karar session_user = 'authenticator' ister.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator noinherit login;
  end if;
end $$;
grant anon, authenticated, service_role to authenticator;
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
grant execute on function pg_temp.d(text) to anon, authenticated, service_role;
create or replace function pg_temp.giris(k text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', pg_temp.d(k), true),
         set_config('request.jwt.claim.role', 'authenticated', true) $$;
grant execute on function pg_temp.giris(text) to anon, authenticated, service_role;

insert into _d values ('ua', '00000000-0000-4000-8000-0000000105a1'), ('ub', '00000000-0000-4000-8000-0000000105b1'),
                      ('uc', '00000000-0000-4000-8000-0000000105c1');
insert into auth.users (id, email) values
  (pg_temp.d('ua')::uuid, '__t0105_a@recla.invalid'), (pg_temp.d('ub')::uuid, '__t0105_b@recla.invalid'),
  (pg_temp.d('uc')::uuid, '__t0105_c@recla.invalid');
with o as (insert into owners (auth_user_id, business_name) values
  (pg_temp.d('ua')::uuid, 'T0105 A'), (pg_temp.d('ub')::uuid, 'T0105 B'), (pg_temp.d('uc')::uuid, 'T0105 C') returning id, business_name)
insert into _d select case business_name when 'T0105 A' then 'oa' when 'T0105 B' then 'ob' else 'oc' end, id::text from o;

-- ── Yetki (fail closed)
insert into _b select 1, 'anon geo_profiller/geo_sonuclar SELECT yetkisi yok',
  not has_table_privilege('anon', 'geo_profiller', 'select') and not has_table_privilege('anon', 'geo_sonuclar', 'select'), null;
insert into _b select 2, 'authenticated geo_profiller INSERT/UPDATE/DELETE yetkisi yok',
  not has_table_privilege('authenticated', 'geo_profiller', 'insert') and not has_table_privilege('authenticated', 'geo_profiller', 'update')
  and not has_table_privilege('authenticated', 'geo_profiller', 'delete') and not has_table_privilege('authenticated', 'geo_sonuclar', 'insert'), null;
insert into _b select 3, 'authenticated koşucu RPC''lerini (geo_is_al · geo_sonuc_yaz · geo_is_bitir) çağıramaz',
  not has_function_privilege('authenticated', 'geo_is_al(text,integer)', 'execute')
  and not has_function_privilege('authenticated', 'geo_sonuc_yaz(uuid,integer,text,text,jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'geo_is_bitir(uuid,text,jsonb,text)', 'execute'), null;
insert into _b select 4, 'anon iş ortağı RPC''lerini çağıramaz',
  not has_function_privilege('anon', 'geo_profil_kaydet(text,jsonb)', 'execute')
  and not has_function_privilege('anon', 'geo_is_iste(uuid,text,uuid)', 'execute'), null;
insert into _b select 5, 'engine_runs kiracıya kapalı kalır (SELECT yok)', not has_table_privilege('authenticated', 'engine_runs', 'select'), null;

-- ── İş ortağı A siteyi bağlar
set local role authenticated; select pg_temp.giris('ua');
insert into _d select 'pa', geo_profil_kaydet('a-ornek.test', '{"ad":"a","alan_adi":"a-ornek.test"}'::jsonb)::text;
insert into _d select 'pa2', geo_profil_kaydet('a2-ornek.test', '{"ad":"a2","alan_adi":"a2-ornek.test"}'::jsonb)::text;
insert into _b select 6, 'A siteyi bağlar (profil satırı A''nın)', (select count(*) = 2 from geo_profiller), null;
do $$ begin
  perform geo_profil_kaydet('b-ornek.test', '{"ad":"x","alan_adi":"baska.test"}'::jsonb);
  insert into _b values (7, 'profil.alan_adi ≠ alan adı RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (7, 'profil.alan_adi ≠ alan adı RET', true, null); end $$;
do $$ begin
  perform geo_profil_kaydet('KÖTÜ alan', '{"alan_adi":"kötü alan"}'::jsonb);
  insert into _b values (8, 'geçersiz alan adı RET', false, 'kabul');
exception when check_violation then insert into _b values (8, 'geçersiz alan adı RET', true, null); end $$;
insert into _d select 'ra', geo_is_iste(pg_temp.d('pa')::uuid, '0-5')::text;
insert into _b select 9, 'aynı profilde ikinci istek aynı işi döndürür (çift iş 0)',
  geo_is_iste(pg_temp.d('pa')::uuid, '0-5')::text = pg_temp.d('ra'), null;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa2')::uuid, '6');
  insert into _b values (10, 'onaysız 6 (uygula) isteği RET', false, 'kabul');
exception when insufficient_privilege then insert into _b values (10, 'onaysız 6 (uygula) isteği RET', true, null); end $$;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa2')::uuid, 'dongu');
  insert into _b values (11, 'onaysız döngü (içinde 9 ölçüm) RET', false, 'kabul');
exception when insufficient_privilege then insert into _b values (11, 'onaysız döngü (içinde 9 ölçüm) RET', true, null); end $$;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa2')::uuid, '0-12');
  insert into _b values (12, 'adım 12 RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (12, 'adım 12 RET', true, null); end $$;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa2')::uuid, '1;drop');
  insert into _b values (13, 'bozuk adım biçimi RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (13, 'bozuk adım biçimi RET', true, null); end $$;
insert into _d select 'ra2', geo_is_iste(pg_temp.d('pa2')::uuid, '7,8,10')::text;
reset role;

-- ── İş ortağı B: A'nın sitesini alamaz, göremez, işine dokunamaz
set local role authenticated; select pg_temp.giris('ub');
do $$ begin
  perform geo_profil_kaydet('a-ornek.test', '{"ad":"b","alan_adi":"a-ornek.test"}'::jsonb);
  insert into _b values (14, 'B, A''nın alan adını alamaz', false, 'kabul');
exception when unique_violation then insert into _b values (14, 'B, A''nın alan adını alamaz', true, null); end $$;
insert into _b select 15, 'B, A''nın profillerini görmez', (select count(*) = 0 from geo_profiller), null;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa')::uuid, '0-5');
  insert into _b values (16, 'B, A''nın profiline iş isteyemez', false, 'kabul');
exception when no_data_found then insert into _b values (16, 'B, A''nın profiline iş isteyemez', true, null); end $$;
insert into _d select 'pb', geo_profil_kaydet('b-ornek.test', '{"ad":"b","alan_adi":"b-ornek.test"}'::jsonb)::text;
insert into _d select 'rb', geo_is_iste(pg_temp.d('pb')::uuid, '0-5')::text;
insert into _b select 17, 'B geo_islerim yalnız kendi işini görür', (select count(*) = 1 and bool_and(id::text = pg_temp.d('rb')) from geo_islerim()), null;
do $$ begin
  perform 1 from engine_runs limit 1;
  insert into _b values (18, 'kiracı engine_runs okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (18, 'kiracı engine_runs okuyamaz', true, null); end $$;
reset role;

-- ── C: duraklatılmış işletme (paused_at) işi alınmaz
set local role authenticated; select pg_temp.giris('uc');
insert into _d select 'pc', geo_profil_kaydet('c-ornek.test', '{"ad":"c","alan_adi":"c-ornek.test"}'::jsonb)::text;
insert into _d select 'rc', geo_is_iste(pg_temp.d('pc')::uuid, '0-5')::text;
reset role;
update owners set paused_at = now() where id = pg_temp.d('oc')::uuid;

-- ── Koşucu (service_role): adalet + skip locked + süzgeç
set local role service_role;
create temp table _al as select * from geo_is_al('sinama-1', 10);
reset role;
insert into _b select 19, 'koşucu işletme başına 1 iş alır (A: 2 açık işten 1) + B 1 = 2',
  (select count(*) = 2 and count(distinct owner_id) = 2 from _al), (select string_agg(alan_adi, ',') from _al);
insert into _b select 20, 'duraklatılmış işletmenin (C) işi alınmaz', not exists (select 1 from _al where owner_id::text = pg_temp.d('oc')), null;
insert into _b select 21, 'alınan iş calisiyor + kosucu yazılı',
  (select bool_and(status = 'calisiyor' and kosucu = 'sinama-1' and basladi_at is not null) from engine_runs where id in (select run_id from _al)), null;
set local role service_role;
-- A'nın iki işi aynı işlemde açıldı (created_at eşit): ilk alımda hangisinin geleceği id sırasıdır, sınama ona bağlanmaz.
insert into _b select 22, 'ikinci koşucu çalışan işi tekrar almaz, yalnız A''nın öteki profilinin işini alır',
  (select count(*) = 1 and bool_and(g.run_id not in (select run_id from _al)
                                    and g.profil_id::text in (pg_temp.d('pa'), pg_temp.d('pa2'))) from geo_is_al('sinama-2', 10) g), null;
insert into _d select 'sa', geo_sonuc_yaz(pg_temp.d('ra')::uuid, 0, 'profil', 'BITTI', '{"sayfa":3}'::jsonb)::text;
insert into _b select 23, 'geo_sonuc_yaz çalışan işe yazar; aynı adım ikinci kez günceller',
  geo_sonuc_yaz(pg_temp.d('ra')::uuid, 0, 'profil', 'BITTI', '{"sayfa":4}'::jsonb)::text = pg_temp.d('sa'), null;
do $$ begin
  perform geo_sonuc_yaz(pg_temp.d('rc')::uuid, 0, 'profil', 'BITTI', '{}'::jsonb);
  insert into _b values (24, 'açık (alınmamış) işe sonuç yazılamaz', false, 'yazdı');
exception when invalid_parameter_value then insert into _b values (24, 'açık (alınmamış) işe sonuç yazılamaz', true, null); end $$;
insert into _b select 25, 'geo_is_bitir passed', geo_is_bitir(pg_temp.d('ra')::uuid, 'passed', '{"0":"BITTI"}'::jsonb) = 'passed', null;
insert into _b select 26, 'bitmiş işe ikinci bitiş yok', geo_is_bitir(pg_temp.d('ra')::uuid, 'failed', '{}'::jsonb) like 'calismiyor:%', null;
reset role;

-- ── RLS: A kendi sonucunu görür, B görmez
set local role authenticated; select pg_temp.giris('ua');
insert into _b select 27, 'A kendi geo_sonuclar satırını görür', (select count(*) = 1 from geo_sonuclar), null;
insert into _b select 28, 'A geo_islerim: biten işin durumu passed', exists (select 1 from geo_islerim() where id::text = pg_temp.d('ra') and durum = 'passed'), null;
reset role;
set local role authenticated; select pg_temp.giris('ub');
insert into _b select 29, 'B, A''nın sonucunu görmez', (select count(*) = 0 from geo_sonuclar), null;
reset role;

-- ── Ayrılma: ayrildi → açık iş skipped, yeni istek RET, koşucu almaz
set local role authenticated; select pg_temp.giris('ua');
insert into _d select 'ra3', geo_is_iste(pg_temp.d('pa')::uuid, '7')::text;
insert into _b select 30, 'geo_profil_durum ayrildi', geo_profil_durum(pg_temp.d('pa')::uuid, 'ayrildi') = 'ayrildi', null;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa')::uuid, '0-5');
  insert into _b values (31, 'ayrılan profile yeni iş RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (31, 'ayrılan profile yeni iş RET', true, null); end $$;
reset role;
insert into _b select 32, 'ayrılınca bekleyen iş skipped', (select status = 'skipped' from engine_runs where id = pg_temp.d('ra3')::uuid), null;

-- ── Askıda kalan iş (calisiyor > 2 saat) bir sonraki alımda failed olur
update engine_runs set basladi_at = now() - interval '3 hours' where id = pg_temp.d('rb')::uuid;
set local role service_role; select count(*) from geo_is_al('sinama-3', 1); reset role;
insert into _b select 33, 'askıda iş (>2 saat) failed · zaman aşımı',
  (select status = 'failed' and reason like 'zaman aşımı%' from engine_runs where id = pg_temp.d('rb')::uuid), null;

-- ── Tablo kuralları
do $$ begin
  insert into engine_runs (owner_id, engine, step, status, actor) values (pg_temp.d('ob')::uuid, 'offer', 'x', 'calisiyor', 'engine');
  insert into _b values (34, 'calisiyor durumu geo dışı motorda RET', false, 'kabul');
exception when check_violation then insert into _b values (34, 'calisiyor durumu geo dışı motorda RET', true, null); end $$;
insert into engine_runs (owner_id, engine, step, status, actor) values (pg_temp.d('ob')::uuid, 'offer', 'x', 'open', 'engine');
insert into _b values (35, 'eski motor türleri (offer) yazılmaya devam eder', true, null);
do $$ begin
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, actor)
  values (pg_temp.d('ob')::uuid, 'geo', 'geo.x', 'geo_profil', pg_temp.d('pb')::uuid, 'open', 'engine');
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, actor)
  values (pg_temp.d('ob')::uuid, 'geo', 'geo.y', 'geo_profil', pg_temp.d('pb')::uuid, 'open', 'engine');
  insert into _b values (36, 'profil başına tek açık geo işi (service_role doğrudan yazsa da)', false, 'iki açık iş');
exception when unique_violation then insert into _b values (36, 'profil başına tek açık geo işi (service_role doğrudan yazsa da)', true, null); end $$;

-- ── Günlük tavan (20) · döngü süper kullanıcıyla (açık işi kapatmak için), istek B'nin oturumuyla
select pg_temp.giris('ub');
do $$ declare i int; begin
  for i in 1..25 loop
    update engine_runs set status = 'skipped' where engine = 'geo' and subject_id = pg_temp.d('pb')::uuid and status = 'open';
    perform geo_is_iste(pg_temp.d('pb')::uuid, '7');
  end loop;
  insert into _b values (37, 'günlük iş tavanı (20) aşılmaz', false, 'aşıldı');
exception
  when program_limit_exceeded then insert into _b values (37, 'günlük iş tavanı (20) aşılmaz', true, null);
end $$;

-- ── Onaylı 9 (ölçüm) isteği: geo_soru onayı varsa kabul
reset role;
select set_config('request.jwt.claim.sub', '', true);
create temp table _onay as select * from onay_iste(pg_temp.d('oa')::uuid, 'geo_soru', 'soru listesi', '{"sorular":["x"]}'::jsonb);
grant all on _onay to authenticated;
set local session authorization authenticator; set local role authenticated; select pg_temp.giris('ua');
select onay_karar((select id from _onay), 'approved', (select content_hash from _onay), null);
insert into _b select 38, 'onaylı geo_soru ile 9 (ölçüm) isteği kabul',
  geo_is_iste(pg_temp.d('pa2')::uuid, '9', (select id from _onay)) is not null, null;
do $$ begin
  perform geo_is_iste(pg_temp.d('pa2')::uuid, '6', (select id from _onay));
  insert into _b values (39, 'geo_soru onayı 6 (yayın) için geçmez', false, 'kabul');
exception when insufficient_privilege then insert into _b values (39, 'geo_soru onayı 6 (yayın) için geçmez', true, null); end $$;
reset role; reset session authorization;

-- ── Sonuç
do $$ declare n int; g int; r record; begin
  select count(*), count(*) filter (where gecti) into n, g from _b;
  for r in select * from _b order by no loop
    raise notice '% %. % %', case when r.gecti then '✅' else '❌' end, r.no, r.ad,
      case when r.gecti or r.detay is null then '' else ' · ' || r.detay end;
  end loop;
  if g = n and n >= 39 then raise notice '0105 ✅ geo köprü sınaması %/%', g, n;
  else raise notice '0105 ❌ geo köprü sınaması %/%', g, n; end if;
end $$;
rollback;
