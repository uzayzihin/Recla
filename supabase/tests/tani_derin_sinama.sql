-- ============================================================================
-- 0120 · Tanı derin ölçüm · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- Koşu: tüm göçler sıfırdan (calistir.sh) → psql -v ON_ERROR_STOP=1 -d recla_test -f supabase/tests/tani_derin_sinama.sql
-- Kırmızı örnekler: imzasız/yanlış imzalı çağrı · anon tabloya doğrudan · sınır aşımı · bozuk kol · durdurma ·
-- para kapısı tavanı 0 · süresi geçen satır okunur mu.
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
-- 1 imza
insert into _b select 1, 'yanlış imza reddedilir',
  (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('a', 64), null, extract(epoch from now())::bigint, repeat('0', 64)) ->> 'neden') = 'imza', null;
-- 2 tabloya doğrudan yol yok
do $$ begin perform 1 from tani_derin_olcum; insert into _b values (2, 'anon tabloyu okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (2, 'anon tabloyu okuyamaz', true, null); end $$;
-- 3 başlat + girdi
insert into _d select 'r1', (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('a', 64), '{"k":1}', (s->>'z')::bigint, s->>'i') ->> 'id')
  from (select pg_temp.imza('derin|ornek.com|' || repeat('a', 64)) s) x;
insert into _b select 3, 'doğru imzayla satır açılır', (select deger from _d where ad = 'r1') ~ '^[0-9a-f-]{36}$', (select deger from _d where ad = 'r1');
insert into _b select 4, 'bozuk alan girdi sayılır',
  (tani_derin_baslat('ORNEK com', 'https://ornek.com/', repeat('a', 64), null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'girdi', null
  from (select pg_temp.imza('derin|ORNEK com|' || repeat('a', 64)) s) x;
-- 5 alan sınırı (2/gün): ikinci açılır, üçüncü 'alan'
insert into _b select 5, 'alan günlük sınırı 2',
  (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('b', 64), null, (s->>'z')::bigint, s->>'i') ->> 'ok')::boolean
  and (tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('c', 64), null, (t->>'z')::bigint, t->>'i') ->> 'neden') = 'alan', null
  from (select pg_temp.imza('derin|ornek.com|' || repeat('b', 64)) s, pg_temp.imza('derin|ornek.com|' || repeat('c', 64)) t) x;
-- 6 IP sınırı (3/gün): a özeti zaten 1 kullandı; iki alan daha açılır, dördüncü 'ip'
insert into _b select 6, 'IP günlük sınırı 3',
  (tani_derin_baslat('bir.com', 'https://bir.com/', repeat('a', 64), null, (pg_temp.imza('derin|bir.com|' || repeat('a', 64))->>'z')::bigint, pg_temp.imza('derin|bir.com|' || repeat('a', 64))->>'i') ->> 'ok')::boolean
  and (tani_derin_baslat('iki.com', 'https://iki.com/', repeat('a', 64), null, (pg_temp.imza('derin|iki.com|' || repeat('a', 64))->>'z')::bigint, pg_temp.imza('derin|iki.com|' || repeat('a', 64))->>'i') ->> 'ok')::boolean
  and (tani_derin_baslat('uc.com', 'https://uc.com/', repeat('a', 64), null, (pg_temp.imza('derin|uc.com|' || repeat('a', 64))->>'z')::bigint, pg_temp.imza('derin|uc.com|' || repeat('a', 64))->>'i') ->> 'neden') = 'ip', null;
-- 7 yaz: doğru imza, yanlış kol, yanlış imza
insert into _b select 7, 'kol yazılır, bilinmeyen kol ve başka kimliğin imzası reddedilir',
  (tani_derin_yaz(r::uuid, 'hiz', '{"degerler":[71]}', null, (pg_temp.imza('derin_yaz|' || r || '|hiz')->>'z')::bigint, pg_temp.imza('derin_yaz|' || r || '|hiz')->>'i') ->> 'ok')::boolean
  and (tani_derin_yaz(r::uuid, 'teshis', '{}', null, (pg_temp.imza('derin_yaz|' || r || '|teshis')->>'z')::bigint, pg_temp.imza('derin_yaz|' || r || '|teshis')->>'i') ->> 'neden') = 'girdi'
  and (tani_derin_yaz(r::uuid, 'alici', '{}', null, (pg_temp.imza('derin_yaz|00000000-0000-4000-8000-000000000000|alici')->>'z')::bigint, pg_temp.imza('derin_yaz|00000000-0000-4000-8000-000000000000|alici')->>'i') ->> 'neden') = 'imza', null
  from (select deger r from _d where ad = 'r1') x;
-- 8 durum bitti → aynı kök adres 24 sa önbellek: alan sınırı dolu olsa bile YENİ kimlik, ölçüm kopyalanır,
--   teşhis yalnız bu ziyaretçininki (ilk ziyaretçinin teşhisi paylaşılmaz)
insert into _b select 8, 'bitti (yaz)', (tani_derin_yaz(r::uuid, 'durum', null, 'bitti', (pg_temp.imza('derin_yaz|' || r || '|durum')->>'z')::bigint, pg_temp.imza('derin_yaz|' || r || '|durum')->>'i') ->> 'ok')::boolean, null
  from (select deger r from _d where ad = 'r1') x;
insert into _d select 'r8', j->>'id' from (select tani_derin_baslat('ornek.com', 'https://ornek.com/', repeat('d', 64), '{"k":2}', (pg_temp.imza('derin|ornek.com|' || repeat('d', 64))->>'z')::bigint, pg_temp.imza('derin|ornek.com|' || repeat('d', 64))->>'i') j) y;
insert into _b select 13, 'önbellek: yeni kimlik, kendi teşhisi, kopya ölçüm',
  r8 <> r1 and (tani_derin_oku(r8::uuid) #>> '{teshis,k}') = '2' and (tani_derin_oku(r1::uuid) #>> '{teshis,k}') = '1'
  and (tani_derin_oku(r8::uuid) #>> '{hiz,degerler,0}') = '71' and (tani_derin_oku(r8::uuid) ->> 'durum') = 'bitti', r8
  from (select (select deger from _d where ad = 'r1') r1, (select deger from _d where ad = 'r8') r8) x;
insert into _b select 14, 'başka alt alan adı önbelleği paylaşmaz (kök adres anahtar)',
  (tani_derin_baslat('ornek.com', 'https://blog.ornek.com/', repeat('d', 64), null, (pg_temp.imza('derin|ornek.com|' || repeat('d', 64))->>'z')::bigint, pg_temp.imza('derin|ornek.com|' || repeat('d', 64))->>'i') ->> 'neden') = 'alan', null;
-- 'hata' satırı önbellek sayılmaz
insert into _d select 'h1', tani_derin_baslat('hata.com', 'https://hata.com/', repeat('f', 64), null, (pg_temp.imza('derin|hata.com|' || repeat('f', 64))->>'z')::bigint, pg_temp.imza('derin|hata.com|' || repeat('f', 64))->>'i') ->> 'id';
insert into _b select 15, 'hata satırı önbellekten dönmez',
  (tani_derin_yaz(h::uuid, 'durum', null, 'hata', (pg_temp.imza('derin_yaz|' || h || '|durum')->>'z')::bigint, pg_temp.imza('derin_yaz|' || h || '|durum')->>'i') ->> 'ok')::boolean
  and not (tani_derin_baslat('hata.com', 'https://hata.com/', repeat('9', 64), null, (pg_temp.imza('derin|hata.com|' || repeat('9', 64))->>'z')::bigint, pg_temp.imza('derin|hata.com|' || repeat('9', 64))->>'i') ->> 'onbellek')::boolean, null
  from (select deger h from _d where ad = 'h1') x;
reset role;
insert into _d select 'b1', id::text from tani_derin_olcum where alan = 'bir.com';
set local role anon;
-- ek hız hakkı: sürerken red, yeni güncellemeden sonra erken
insert into _b select 16, 'ek hız: sürerken suruyor, az önce güncellenen satırda erken',
  (tani_derin_hiz_hak(b::uuid, (pg_temp.imza('derin_hiz|' || b)->>'z')::bigint, pg_temp.imza('derin_hiz|' || b)->>'i') ->> 'neden') = 'suruyor'
  and (tani_derin_hiz_hak(r::uuid, (pg_temp.imza('derin_hiz|' || r)->>'z')::bigint, pg_temp.imza('derin_hiz|' || r)->>'i') ->> 'neden') = 'erken'
  and (tani_derin_hiz_hak(r::uuid, extract(epoch from now())::bigint, repeat('0', 64)) ->> 'neden') = 'imza', null
  from (select deger r from _d where ad = 'r1') x, (select deger b from _d where ad = 'b1') y;
-- 9 oku: kimlikle okunur, teşhis ve kol döner
insert into _b select 9, 'kimlikle okunur',
  (tani_derin_oku(r::uuid) #>> '{hiz,degerler,0}') = '71' and (tani_derin_oku(r::uuid) ->> 'durum') = 'bitti' and (tani_derin_oku(r::uuid) #>> '{teshis,k}') = '1', null
  from (select deger r from _d where ad = 'r1') x;
-- 10 para kapısı
insert into _b select 10, 'para kapısı: tavan 0 hak vermez; tavan 1 bir kez verir',
  not tani_derin_anilma_hak(0, (pg_temp.imza('derin_anilma|0')->>'z')::bigint, pg_temp.imza('derin_anilma|0')->>'i')
  and tani_derin_anilma_hak(1, (pg_temp.imza('derin_anilma|1')->>'z')::bigint, pg_temp.imza('derin_anilma|1')->>'i')
  and not tani_derin_anilma_hak(1, (pg_temp.imza('derin_anilma|1')->>'z')::bigint, pg_temp.imza('derin_anilma|1')->>'i')
  and not tani_derin_anilma_hak(5, extract(epoch from now())::bigint, repeat('0', 64)), null;
reset role;
update tani_derin_olcum set guncelleme = now() - interval '2 minutes' where id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _b select 17, 'ek hız: 70 sn sonra bir hak, hemen ardından erken',
  (tani_derin_hiz_hak(r::uuid, (pg_temp.imza('derin_hiz|' || r)->>'z')::bigint, pg_temp.imza('derin_hiz|' || r)->>'i') ->> 'ok')::boolean
  and (tani_derin_hiz_hak(r::uuid, (pg_temp.imza('derin_hiz|' || r)->>'z')::bigint, pg_temp.imza('derin_hiz|' || r)->>'i') ->> 'neden') = 'erken', null
  from (select deger r from _d where ad = 'r1') x;
reset role;
update tani_derin_olcum set hiz = '{"bagimsiz_kosu":3,"kosular":[{},{},{}]}', hiz_ek_ani = null, guncelleme = now() - interval '2 minutes' where id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _b select 18, 'ek hız: 3 bağımsız koşudan sonra tamam',
  (tani_derin_hiz_hak(r::uuid, (pg_temp.imza('derin_hiz|' || r)->>'z')::bigint, pg_temp.imza('derin_hiz|' || r)->>'i') ->> 'neden') = 'tamam', null
  from (select deger r from _d where ad = 'r1') x;
reset role;
-- 11 süresi geçen satır dönmez
update tani_derin_olcum set silinecek_tarih = now() - interval '1 second' where id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _b select 11, 'süresi geçen satır okunmaz', tani_derin_oku(deger::uuid) is null, null from _d where ad = 'r1';
reset role;
-- 12 durdurma
update tani_ayar set durdur = true;
set local role anon;
insert into _b select 12, 'acil durdurmada başlatma kapalı',
  (tani_derin_baslat('dort.com', 'https://dort.com/', repeat('e', 64), null, (s->>'z')::bigint, s->>'i') ->> 'neden') = 'durdu', null
  from (select pg_temp.imza('derin|dort.com|' || repeat('e', 64)) s) x;
reset role;

select no, case when gecti then '✅' else '❌' end, ad, coalesce(detay, '') from _b order by no;
do $$ declare n int; begin select count(*) into n from _b where not gecti;
  if n > 0 or (select count(*) from _b) <> 18 then raise exception 'tani_derin_sinama: % kırmızı / % satır (18 beklenir)', n, (select count(*) from _b); end if;
  raise notice 'tani_derin_sinama ✅ 18/18'; end $$;
rollback;
