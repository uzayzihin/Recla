-- ============================================================================
-- 0106 · recla-geo erişim durumu · DAVRANIŞ sınaması (yalnız test DB; tek işlem, ROLLBACK)
-- ============================================================================
-- geo_erisim_sinama.py koşturur. Kırmızı örnekler: başka işletme / anon erişim yazamaz · kiracı koşucu RPC'sini çağıramaz ·
-- bozuk anahtar/durum RET · koşucunun "kaldırıldı"sını koşucu geri açamaz (yalnız patron) · geo_is_al erisimler döndürür.
-- ============================================================================
\set ON_ERROR_STOP on
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then create role authenticator noinherit login; end if;
end $$;
grant anon, authenticated, service_role to authenticator;
begin;
create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
grant execute on function pg_temp.d(text) to anon, authenticated, service_role;
create or replace function pg_temp.giris(k text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', pg_temp.d(k), true), set_config('request.jwt.claim.role', 'authenticated', true) $$;
grant execute on function pg_temp.giris(text) to anon, authenticated, service_role;

insert into _d values ('ua', '00000000-0000-4000-8000-0000000106a1'), ('ub', '00000000-0000-4000-8000-0000000106b1');
insert into auth.users (id, email) values (pg_temp.d('ua')::uuid, '__t0106_a@recla.invalid'), (pg_temp.d('ub')::uuid, '__t0106_b@recla.invalid');
insert into owners (auth_user_id, business_name) values (pg_temp.d('ua')::uuid, 'T0106 A'), (pg_temp.d('ub')::uuid, 'T0106 B');

insert into _b select 1, 'anon geo_erisim_bildir çağıramaz', not has_function_privilege('anon', 'geo_erisim_bildir(uuid,text,text)', 'execute'), null;
insert into _b select 2, 'authenticated geo_erisim_yaz (koşucu) çağıramaz', not has_function_privilege('authenticated', 'geo_erisim_yaz(uuid,text,text)', 'execute'), null;
insert into _b select 3, 'authenticated geo_is_al çağıramaz (0106 yeniden kurulumu yetkiyi korur)', not has_function_privilege('authenticated', 'geo_is_al(text,integer)', 'execute'), null;

set local role authenticated; select pg_temp.giris('ua');
insert into _d select 'pa', geo_profil_kaydet('erisim-a.test', '{"ad":"a","alan_adi":"erisim-a.test"}'::jsonb)::text;
insert into _b select 4, 'yeni profil erisimler {} ile doğar', (select erisimler = '{}'::jsonb from geo_profiller where id = pg_temp.d('pa')::uuid), null;
insert into _b select 5, 'patron gsc verildi bildirir', geo_erisim_bildir(pg_temp.d('pa')::uuid, 'gsc', 'verildi') = 'verildi', null;
insert into _d select 'b6', geo_erisim_bildir(pg_temp.d('pa')::uuid, 'depo', 'kaldirildi');   -- ayrı ifade: aynı ifadedeki alt sorgu güncellemeyi görmez
insert into _b select 6, 'patron depo kaldirildi bildirir · kayıt kaynak=patron + zaman', pg_temp.d('b6') = 'kaldirildi'
  and (select erisimler->'depo'->>'kaynak' = 'patron' and erisimler->'depo'->>'zaman' ~ '^\d{4}-\d\d-\d\dT' from geo_profiller where id = pg_temp.d('pa')::uuid), null;
do $$ begin
  perform geo_erisim_bildir(pg_temp.d('pa')::uuid, 'facebook', 'verildi');
  insert into _b values (7, 'bilinmeyen erişim RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (7, 'bilinmeyen erişim RET', true, null); end $$;
do $$ begin
  perform geo_erisim_bildir(pg_temp.d('pa')::uuid, 'gsc', 'belki');
  insert into _b values (8, 'bilinmeyen durum RET', false, 'kabul');
exception when invalid_parameter_value then insert into _b values (8, 'bilinmeyen durum RET', true, null); end $$;
insert into _d select 'ra', geo_is_iste(pg_temp.d('pa')::uuid, '0-5')::text;
reset role;

set local role authenticated; select pg_temp.giris('ub');
insert into _b select 9, 'B, A''nın profiline erişim yazamaz (bulunamadi)', geo_erisim_bildir(pg_temp.d('pa')::uuid, 'gsc', 'kaldirildi') = 'bulunamadi', null;
reset role;
insert into _b select 10, 'B''nin denemesi A''nın gsc kaydını değiştirmedi', (select erisimler->'gsc'->>'durum' = 'verildi' from geo_profiller where id = pg_temp.d('pa')::uuid), null;

do $$ begin
  update geo_profiller set erisimler = '{"gsc":{"durum":"verildi","kaynak":"robot"}}'::jsonb where id = pg_temp.d('pa')::uuid;
  insert into _b values (11, 'biçim kuralı: bozuk kaynak doğrudan yazımda da RET (CHECK)', false, 'kabul');
exception when check_violation then insert into _b values (11, 'biçim kuralı: bozuk kaynak doğrudan yazımda da RET (CHECK)', true, null); end $$;

set local role service_role;
create temp table _al as select * from geo_is_al('sinama-0106', 5);
insert into _b select 12, 'geo_is_al erisimler döndürür (depo kaldirildi · gsc verildi)',
  (select count(*) = 1 and bool_and(erisimler->'depo'->>'durum' = 'kaldirildi' and erisimler->'gsc'->>'durum' = 'verildi') from _al), (select string_agg(erisimler::text, ';') from _al);
insert into _d select 'b13', geo_erisim_yaz(pg_temp.d('pa')::uuid, 'bing', '403 erişim yok');
insert into _b select 13, 'koşucu bing kaldırıldı yazar (kaynak=kosucu, neden, GÖVDEDE durum=kaldirildi)', pg_temp.d('b13') = 'kaldirildi'
  and (select erisimler->'bing'->>'kaynak' = 'kosucu' and erisimler->'bing'->>'neden' = '403 erişim yok'
              and erisimler->'bing'->>'durum' = 'kaldirildi' from geo_profiller where id = pg_temp.d('pa')::uuid), null;
-- denetçi #165 DM6: koşucu "verildi" olan erişimi kendi yazımıyla açamaz; gsc patron "verildi" iken koşucu yazarsa yine kaldirildi olur
insert into _d select 'b13b', geo_erisim_yaz(pg_temp.d('pa')::uuid, 'gsc', 'sınama');
insert into _b select 19, 'kırmızı (DM6): koşucu yazımı her zaman kaldirildi (verildi''yi açık bırakmaz/yazmaz)',
  (select erisimler->'gsc'->>'durum' = 'kaldirildi' and erisimler->'gsc'->>'kaynak' = 'kosucu' from geo_profiller where id = pg_temp.d('pa')::uuid),
  (select erisimler->'gsc' from geo_profiller where id = pg_temp.d('pa')::uuid)::text;
reset role;
insert into _b select 14, 'koşucunun geri açma yolu yok (geo_erisim_yaz yalnız kaldirildi yazar; imzada durum yok)',
  not exists (select 1 from pg_proc where proname = 'geo_erisim_yaz' and pg_get_function_identity_arguments(oid) like '%durum%'), null;
set local role authenticated; select pg_temp.giris('ua');
insert into _b select 15, 'patron bing''i yeniden verildi yapabilir (geri açma patronda)', geo_erisim_bildir(pg_temp.d('pa')::uuid, 'bing', 'verildi') = 'verildi', null;
insert into _b select 16, 'patron kendi profilinin erisimler alanını okur (RLS)', (select count(*) = 1 from geo_profiller where erisimler ? 'bing'), null;
reset role;
set local role authenticated; select pg_temp.giris('ub');
insert into _b select 17, 'B, A''nın erişim kayıtlarını göremez', (select count(*) = 0 from geo_profiller where erisimler ? 'bing'), null;
reset role;
insert into _b select 18, 'events: geo.erisim satırları yazıldı (patron + koşucu)', (select count(*) >= 3 from events where type = 'geo.erisim'), null;
insert into _b select 20, 'kırmızı (DM7): koşucu yazımları ayrı sayılır: kaynak=kosucu event ≥ 2 (bing + gsc)',
  (select count(*) >= 2 from events where type = 'geo.erisim' and payload->>'kaynak' = 'kosucu'),
  (select count(*)::text from events where type = 'geo.erisim' and payload->>'kaynak' = 'kosucu');
-- denetçi #165 DM10 (0105 mirası): dur=true profilin açık işi geo_is_al ile ALINMAZ (0106 yeniden kurulumunda süzgeç korunur)
set local role authenticated; select pg_temp.giris('ub');
insert into _d select 'pb', geo_profil_kaydet('erisim-b.test', '{"ad":"b","alan_adi":"erisim-b.test"}'::jsonb)::text;
insert into _d select 'rb', geo_is_iste(pg_temp.d('pb')::uuid, '0')::text;
reset role;
update geo_profiller set dur = true where id = pg_temp.d('pb')::uuid;
set local role service_role;
insert into _b select 21, 'kırmızı (DM10): dur=true profilin işi geo_is_al ile alınmaz (iş open kalır)',
  not exists (select 1 from geo_is_al('sinama-dur', 5) where profil_id::text = pg_temp.d('pb')), null;
reset role;
insert into _b select 22, 'DM10: alınmayan iş hâlâ open', (select status = 'open' from engine_runs where id = pg_temp.d('rb')::uuid), null;

do $$ declare n int; g int; r record; begin
  select count(*), count(*) filter (where gecti) into n, g from _b;
  for r in select * from _b order by no loop
    raise notice '% %. % %', case when r.gecti then '✅' else '❌' end, r.no, r.ad, case when r.gecti or r.detay is null then '' else ' · ' || r.detay end;
  end loop;
  if g = n and n >= 22 then raise notice '0106 ✅ geo erişim sınaması %/%', g, n; else raise notice '0106 ❌ geo erişim sınaması %/%', g, n; end if;
end $$;
rollback;
