-- ============================================================================
-- 0123 · Tanı derin ölçüm · BAŞLIK KOLU · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- Koşu: göçler (0123 dahil) → psql -v ON_ERROR_STOP=1 -d recla_test -f supabase/tests/tani_derin_baslik_sinama.sql
-- Kırmızı örnekler: yanlış imza · bozuk kol adı · başka kolun imzasıyla yazma · dizi (nesne olmayan) değer.
-- ============================================================================
\set ON_ERROR_STOP on
begin;
create temp table _b (no int, ad text, gecti boolean, detay text);
grant all on _b to anon, authenticated, service_role;
create or replace function pg_temp.imza(m text) returns jsonb language sql as $$
  select jsonb_build_object('z', extract(epoch from now())::bigint,
    'i', encode(hmac(m || '|' || extract(epoch from now())::bigint::text, 'sinama-anahtari-0123456789abcdef0123456789', 'sha256'), 'hex')) $$;
grant execute on function pg_temp.imza(text) to anon, authenticated, service_role;
delete from tani_ayar;
insert into tani_ayar (tek, imza_anahtari) values (true, 'sinama-anahtari-0123456789abcdef0123456789');
create temp table _d (ad text primary key, deger text);
grant all on _d to anon, authenticated, service_role;

set local role anon;
insert into _d select 'r', (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('a', 64), null, (s->>'z')::bigint, s->>'i') ->> 'id')
  from (select pg_temp.imza('derin|ornek.com|' || repeat('a', 64)) s) x;
insert into _b select 1, 'baslik kolu yazılır',
  (tani_derin_yaz(r::uuid, 'baslik', '{"durum":"OLCULDU","kaynak_izi":"T0982","rakip_siniflari":["abartili","duz"]}', 'bitti', (s->>'z')::bigint, s->>'i') ->> 'ok')::boolean, null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|baslik') s) x;
insert into _b select 2, 'oku baslik döndürür', (tani_derin_oku((select deger from _d where ad = 'r')::uuid) -> 'baslik' ->> 'kaynak_izi') = 'T0982', null;
insert into _b select 3, 'bozuk kol adı girdi',
  (tani_derin_yaz(r::uuid, 'baslikx', '{"a":1}', null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'girdi', null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|baslikx') s) x;
insert into _b select 4, 'başka kolun imzasıyla baslik yazılamaz',
  (tani_derin_yaz(r::uuid, 'baslik', '{"a":1}', null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'imza', null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|yerel') s) x;
insert into _b select 5, 'dizi değer girdi (yalnız nesne)',
  (tani_derin_yaz(r::uuid, 'baslik', '[1]', null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'girdi', null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|baslik') s) x;
insert into _b select 6, 'eski kollar hâlâ yazılır (yerel)',
  (tani_derin_yaz(r::uuid, 'yerel', '{"durum":"OLCULDU"}', null, (s->>'z')::bigint, s->>'i') ->> 'ok')::boolean, null
  from (select deger r from _d where ad = 'r') a, lateral (select pg_temp.imza('derin_yaz|' || a.r || '|yerel') s) x;
-- önbellek kopyası baslik taşır (24 sa içinde aynı site, başka IP); kopya için önce satır 'bitti' olmalı (yukarıda 'bitti' yazıldı)
insert into _d select 'k', (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('e', 64), null, (s->>'z')::bigint, s->>'i') ->> 'id')
  from (select pg_temp.imza('derin|ornek.com|' || repeat('e', 64)) s) x;
reset role;
set local role anon;
insert into _b select 7, 'önbellek kopyası baslik taşır (oku ayrı deyimde: stable işlev deyim anlık görüntüsünü görür)',
  (tani_derin_oku((select deger from _d where ad = 'k')::uuid) -> 'baslik' ->> 'kaynak_izi') = 'T0982', (select deger from _d where ad = 'k');
reset role;

select no, case when gecti then '✅' else '❌' end as s, ad, detay from _b order by no;
do $$ declare n int; t int; begin
  select count(*) filter (where gecti), count(*) into n, t from _b;
  if n <> t then raise exception 'tani_derin_baslik_sinama ❌ %/%', n, t; end if;
  raise notice 'tani_derin_baslik_sinama ✅ %/%', n, t;
end $$;
rollback;
