-- ============================================================================
-- 0121 · Tanı derin ölçüm · YEREL KOL · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- Koşu: göçler (0121 dahil) → psql -v ON_ERROR_STOP=1 -d recla_test -f supabase/tests/tani_derin_yerel_sinama.sql
-- Kırmızı örnekler: tavan 0 · tavan > 1000 · yanlış imza · tavan dolunca · durdurma · bozuk kol adı.
-- ============================================================================
\set ON_ERROR_STOP on
begin;
create temp table _b (no int, ad text, gecti boolean, detay text);
grant all on _b to anon, authenticated, service_role;
create or replace function pg_temp.imza(m text) returns jsonb language sql as $$
  select jsonb_build_object('z', extract(epoch from now())::bigint,
    'i', encode(hmac(m || '|' || extract(epoch from now())::bigint::text, 'sinama-anahtari-0123456789abcdef0123456789', 'sha256'), 'hex')) $$;
grant execute on function pg_temp.imza(text) to anon, authenticated, service_role;
create or replace function pg_temp.hak(t int) returns boolean language sql as $$
  select tani_derin_yerel_hak(t, (pg_temp.imza('derin_yerel|' || t)->>'z')::bigint, pg_temp.imza('derin_yerel|' || t)->>'i') $$;
grant execute on function pg_temp.hak(int) to anon, authenticated, service_role;
delete from tani_ayar;
insert into tani_ayar (tek, imza_anahtari) values (true, 'sinama-anahtari-0123456789abcdef0123456789');
delete from tani_sayac where anahtar = 'derin_yerel';
create temp table _d (ad text primary key, deger text);
grant all on _d to anon, authenticated, service_role;

set local role anon;
insert into _b select 1, 'tavan 0 = kapalı', not pg_temp.hak(0), null;
insert into _b select 2, 'tavan > 1000 reddedilir', not pg_temp.hak(1001), null;
insert into _b select 3, 'yanlış imza reddedilir', not tani_derin_yerel_hak(2, extract(epoch from now())::bigint, repeat('0', 64)), null;
insert into _b select 4, 'tavan 2: iki hak verilir, üçüncü yok', pg_temp.hak(2) and pg_temp.hak(2) and not pg_temp.hak(2), null;
insert into _b select 5, 'anılma imzası yerel hakkı açmaz',
  not tani_derin_yerel_hak(9, (pg_temp.imza('derin_anilma|9')->>'z')::bigint, pg_temp.imza('derin_anilma|9')->>'i'), null;
-- yerel kolu yazılır ve okunur; bozuk kol adı girdi
insert into _d select 'r', (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('a', 64), null, (s->>'z')::bigint, s->>'i') ->> 'id')
  from (select pg_temp.imza('derin|ornek.com|' || repeat('a', 64)) s) x;
insert into _b select 6, 'yerel kolu yazılır',
  (tani_derin_yaz(r::uuid, 'yerel', '{"durum":"OLCULDU","teyit":true}', 'bitti', (s->>'z')::bigint, s->>'i') ->> 'ok')::boolean, null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|yerel') s) x;
insert into _b select 7, 'oku yerel döndürür', (tani_derin_oku((select deger from _d where ad = 'r')::uuid) -> 'yerel' ->> 'teyit') = 'true', null;
insert into _b select 8, 'bozuk kol adı girdi',
  (tani_derin_yaz(r::uuid, 'yerelx', '{"a":1}', null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'girdi', null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|yerelx') s) x;
-- önbellek kopyası yerel'i taşır (24 sa içinde aynı site, başka IP)
insert into _d select 'k', (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('e', 64), null, (s->>'z')::bigint, s->>'i') ->> 'id')
  from (select pg_temp.imza('derin|ornek.com|' || repeat('e', 64)) s) x;
insert into _b select 9, 'önbellek kopyası yerel taşır (oku ayrı deyimde: stable işlev deyim anlık görüntüsünü görür)',
  (tani_derin_oku((select deger from _d where ad = 'k')::uuid) -> 'yerel' ->> 'teyit') = 'true', (select deger from _d where ad = 'k');
reset role;
update tani_ayar set durdur = true;
set local role anon;
insert into _b select 10, 'durdurma anahtarı hakkı keser', not pg_temp.hak(50), null;
reset role;

select no, case when gecti then '✅' else '❌' end as s, ad, detay from _b order by no;
do $$ declare n int; t int; begin
  select count(*) filter (where gecti), count(*) into n, t from _b;
  if n <> t then raise exception 'tani_derin_yerel_sinama ❌ %/%', n, t; end if;
  raise notice 'tani_derin_yerel_sinama ✅ %/%', n, t;
end $$;
rollback;
