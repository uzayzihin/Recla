-- ============================================================================
-- 0122 · Tanı derin ölçüm · YOUTUBE KOLU · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- Koşu: göçler (0122 dahil) → psql -v ON_ERROR_STOP=1 -d recla_test -f supabase/tests/tani_derin_youtube_sinama.sql
-- Kapsam: sütun var · kol izni · imza kola bağlı · 30 gün sınırı (yazınca +29 gün + günlük temizleme = en çok 30 gün, süresi geçen okunmaz, temizleme, başlatta
-- fırsatçı temizleme, günlük pg_cron işi (sahte cron şemasıyla: kurulur, yeniden koşulunca çoğalmaz, işin komutu süresi geçeni siler), önbellek kopyası süreyi uzatmaz) · temizleme yalnız service_role · göç yeniden koşulabilir ·
-- 0120/0121 davranışı bozulmadı (hiz, yerel, teshis kolu reddi, önbellek, hak sayaçları, süresi geçen satır, durdurma).
-- NOT: işlem içinde now() sabittir; "zaman geçti" güncellemeyle (youtube_silinecek = now() - 1 sn) taklit edilir.
-- ============================================================================
\set ON_ERROR_STOP on
begin;
create temp table _b (no int, ad text, gecti boolean, detay text);
grant all on _b to anon, authenticated, service_role;
create or replace function pg_temp.imza(m text) returns jsonb language sql as $$
  select jsonb_build_object('z', extract(epoch from now())::bigint,
    'i', encode(hmac(m || '|' || extract(epoch from now())::bigint::text, 'sinama-anahtari-0123456789abcdef0123456789', 'sha256'), 'hex')) $$;
grant execute on function pg_temp.imza(text) to anon, authenticated, service_role;
-- yardımcılar: imzalı yaz / başlat / oku
create or replace function pg_temp.yaz(r text, kol text, deger jsonb, durum text) returns jsonb language sql as $$
  select tani_derin_yaz(r::uuid, kol, deger, durum, (s->>'z')::bigint, s->>'i')
    from (select pg_temp.imza('derin_yaz|' || r || '|' || kol) s) x $$;
grant execute on function pg_temp.yaz(text, text, jsonb, text) to anon, authenticated, service_role;
create or replace function pg_temp.baslat(alan text, site text, ip text) returns jsonb language sql as $$
  select tani_derin_baslat(alan, site, ip, null, (s->>'z')::bigint, s->>'i')
    from (select pg_temp.imza('derin|' || alan || '|' || ip) s) x $$;
grant execute on function pg_temp.baslat(text, text, text) to anon, authenticated, service_role;
delete from tani_ayar;
insert into tani_ayar (tek, imza_anahtari) values (true, 'sinama-anahtari-0123456789abcdef0123456789');
delete from tani_derin_olcum;
delete from tani_sayac where anahtar like 'derin%';
create temp table _d (ad text primary key, deger text);
grant all on _d to anon, authenticated, service_role;

-- 1 sütunlar
insert into _b select 1, 'youtube ve youtube_silinecek sütunları var',
  (select count(*) from information_schema.columns where table_name = 'tani_derin_olcum' and column_name in ('youtube', 'youtube_silinecek')) = 2, null;

set local role anon;
insert into _d select 'r1', pg_temp.baslat('yt.com', 'https://yt.com/', repeat('a', 64)) ->> 'id';
-- 2 kol izni (0122): youtube yazılır; hiz ve yerel (0120/0121) yanında bozulmaz
insert into _b select 2, 'youtube kolu yazılır (kol izni)',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtube', '{"durum":"OLCULDU","kanal":{"abone":10}}', null) ->> 'ok')::boolean, null;
insert into _b select 3, 'hiz kolu (0120) hâlâ yazılır',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'hiz', '{"degerler":[71]}', null) ->> 'ok')::boolean, null;
insert into _b select 4, 'yerel kolu (0121) hâlâ yazılır',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'yerel', '{"durum":"OLCULDU","teyit":true}', 'bitti') ->> 'ok')::boolean, null;
insert into _b select 5, 'oku youtube döndürür; hiz ve yerel yerinde',
  (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{youtube,kanal,abone}') = '10'
  and (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{hiz,degerler,0}') = '71'
  and (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{yerel,teyit}') = 'true', null;
-- 6 girdi/imza
insert into _b select 6, 'bozuk kol adı (youtubex) ve nesne olmayan değer girdi sayılır',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtubex', '{"a":1}', null) ->> 'neden') = 'girdi'
  and (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtube', '[1,2]', null) ->> 'neden') = 'girdi'
  and (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtube', null, null) ->> 'neden') = 'girdi', null;
insert into _b select 7, 'başka kolun imzası youtube yazamaz; yanlış imza reddedilir',
  (tani_derin_yaz((select deger from _d where ad = 'r1')::uuid, 'youtube', '{"a":1}', null,
     (pg_temp.imza('derin_yaz|' || (select deger from _d where ad = 'r1') || '|yerel')->>'z')::bigint,
     pg_temp.imza('derin_yaz|' || (select deger from _d where ad = 'r1') || '|yerel')->>'i') ->> 'neden') = 'imza'
  and (tani_derin_yaz((select deger from _d where ad = 'r1')::uuid, 'youtube', '{"a":1}', null, extract(epoch from now())::bigint, repeat('0', 64)) ->> 'neden') = 'imza', null;
insert into _b select 8, 'teshis kolu (0120) hâlâ girdi diye reddedilir',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'teshis', '{}', null) ->> 'neden') = 'girdi', null;
insert into _b select 9, 'anon tabloya doğrudan ulaşamaz (youtube dahil)', not has_table_privilege('anon', 'tani_derin_olcum', 'select'), null;
reset role;

-- 10 yazınca tam 29 gün (günlük temizleme +1 gün = en çok 30 gün); satırın 90 günü (0120) değişmedi; check: youtube varsa son tarih zorunlu
insert into _b select 10, 'youtube yazınca youtube_silinecek = +29 gün (30 sınırı için günlük temizleme payı); satır silinecek_tarih hâlâ +90 gün',
  youtube_silinecek - now() = interval '29 days' and silinecek_tarih - created_at = interval '90 days', (youtube_silinecek - now())::text
  from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1');
do $$ begin
  update tani_derin_olcum set youtube_silinecek = null where id = (select deger::uuid from _d where ad = 'r1');
  insert into _b values (11, 'youtube varken son tarih silinemez (check)', false, 'güncelleme geçti');
exception when check_violation then insert into _b values (11, 'youtube varken son tarih silinemez (check)', true, null); end $$;

-- 12 yeniden koşulabilirlik: 0122 ikinci kez, veri yerinde
\ir ../migrations/0122_tani_derin_youtube.sql
insert into _b select 12, '0122 yeniden koşulur; youtube verisi ve süresi yerinde',
  youtube #>> '{kanal,abone}' = '10' and youtube_silinecek - now() = interval '29 days'
  from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1');

-- 13 önbellek: başka IP, aynı site → yeni kimlik; youtube + yerel + hiz kopyalanır; süre KAYNAĞIN süresi (uzamaz)
update tani_derin_olcum set youtube_silinecek = now() + interval '10 days' where id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _d select 'r2', pg_temp.baslat('yt.com', 'https://yt.com/', repeat('b', 64)) ->> 'id';
reset role;
insert into _b select 13, 'önbellek kopyası youtube, yerel ve hiz taşır; youtube süresi kaynağınki (10 gün, 29 değil)',
  c.id <> k.id and c.kaynak_id = k.id and c.youtube #>> '{kanal,abone}' = '10' and c.yerel #>> '{teyit}' = 'true' and c.hiz #>> '{degerler,0}' = '71'
  and c.youtube_silinecek = k.youtube_silinecek and c.youtube_silinecek - now() = interval '10 days', null
  from tani_derin_olcum c, tani_derin_olcum k
  where c.id = (select deger::uuid from _d where ad = 'r2') and k.id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _b select 14, 'oku: kopya youtube döndürür',
  (tani_derin_oku((select deger from _d where ad = 'r2')::uuid) #>> '{youtube,kanal,abone}') = '10', null;
reset role;

-- 15 süre dolunca OKUMA youtube döndürmez (temizleme çalışmadan da); öteki kollar döner
update tani_derin_olcum set youtube_silinecek = now() - interval '1 second' where id in (select deger::uuid from _d where ad in ('r1', 'r2'));
set local role anon;
insert into _b select 15, 'süresi geçen youtube okunmaz (null), hiz ve yerel okunur; sütun henüz dolu (temizleme beklemede)',
  (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) -> 'youtube') = 'null'::jsonb
  and (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{hiz,degerler,0}') = '71'
  and (tani_derin_oku((select deger from _d where ad = 'r2')::uuid) -> 'youtube') = 'null'::jsonb, null;
-- 16 anon temizleyemez
do $$ begin perform tani_derin_youtube_temizle(); insert into _b values (16, 'anon temizleme işlevini çalıştıramaz', false, 'çalıştı');
exception when insufficient_privilege then insert into _b values (16, 'anon temizleme işlevini çalıştıramaz', true, null); end $$;
reset role;
insert into _b select 17, 'temizleme öncesi: iki satırda youtube sütunu hâlâ dolu', count(*) = 2, count(*)::text
  from tani_derin_olcum where youtube is not null and id in (select deger::uuid from _d where ad in ('r1', 'r2'));
-- 18 service_role temizler: 2 satır null, satırlar ve hiz yerinde, süresi geçmemiş youtube'a dokunmaz
set local role service_role;
insert into _d select 't', tani_derin_youtube_temizle()::text;
reset role;
insert into _b select 18, 'service_role temizler: tam 2 satır null''lanır',
  (select deger from _d where ad = 't') = '2'
  and (select count(*) from tani_derin_olcum where id in (select deger::uuid from _d where ad in ('r1', 'r2')) and youtube is null and youtube_silinecek is null) = 2, (select deger from _d where ad = 't');
insert into _b select 19, 'temizleme satırı silmez: hiz ve yerel yerinde',
  (select count(*) from tani_derin_olcum where id in (select deger::uuid from _d where ad in ('r1', 'r2')) and hiz is not null and yerel is not null) = 2, null;
set local role service_role;
insert into _b select 20, 'ikinci temizleme 0 döndürür (tekrar koşulabilir)', tani_derin_youtube_temizle() = 0, null;
reset role;

-- 21 süresi geçmemiş youtube temizlemede korunur (süre sınırı: +1 sn okunur)
update tani_derin_olcum set youtube = '{"durum":"OLCULDU","kanal":{"abone":7}}', youtube_silinecek = now() + interval '1 second'
  where id = (select deger::uuid from _d where ad = 'r1');
set local role service_role;
insert into _d select 't2', tani_derin_youtube_temizle()::text;
reset role;
set local role anon;
insert into _b select 21, 'süresi geçmemiş youtube (+1 sn) temizlenmez ve okunur',
  (select deger from _d where ad = 't2') = '0' and (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{youtube,kanal,abone}') = '7', null;
reset role;

-- 22 başlatma fırsatçı temizler (pg_cron yok): süresi geçmiş youtube, yeni başlatmada null'lanır; kopya youtube taşımaz
update tani_derin_olcum set youtube_silinecek = now() - interval '1 second' where id = (select deger::uuid from _d where ad = 'r1');
set local role anon;
insert into _d select 'r3', pg_temp.baslat('yt.com', 'https://yt.com/', repeat('c', 64)) ->> 'id';
reset role;
insert into _b select 22, 'başlatma süresi geçmiş youtube''u temizler; yeni kopya youtube taşımaz ama hiz/yerel taşır',
  (select youtube is null and youtube_silinecek is null from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1'))
  and (select youtube is null and youtube_silinecek is null and hiz is not null and yerel is not null and kaynak_id is not null
         from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r3')), null;

-- 23 yeni ölçüm: youtube yazılınca yine +29 gün (yeniden yazma süreyi yeniler)
set local role anon;
insert into _b select 23, 'süresi dolmuş satıra yeni youtube yazılabilir',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtube', '{"durum":"OLCULDU","kanal":{"abone":11}}', null) ->> 'ok')::boolean, null;
-- oku ayrı deyimde: stable işlev deyim anlık görüntüsünü görür (0121 sınamasındaki not)
insert into _b select 24, 'yeni youtube okunur',
  (tani_derin_oku((select deger from _d where ad = 'r1')::uuid) #>> '{youtube,kanal,abone}') = '11', null;
reset role;
insert into _b select 25, 'yeniden yazma youtube_silinecek''i yeniden +29 gün yapar',
  youtube_silinecek - now() = interval '29 days', null from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1');

-- 26-30 0120/0121 regresyonu: hak sayaçları, süresi geçen satır, durdurma
set local role anon;
insert into _b select 26, 'anılma hakkı (0120): tavan 0 vermez, tavan 1 bir kez verir',
  not tani_derin_anilma_hak(0, (pg_temp.imza('derin_anilma|0')->>'z')::bigint, pg_temp.imza('derin_anilma|0')->>'i')
  and tani_derin_anilma_hak(1, (pg_temp.imza('derin_anilma|1')->>'z')::bigint, pg_temp.imza('derin_anilma|1')->>'i')
  and not tani_derin_anilma_hak(1, (pg_temp.imza('derin_anilma|1')->>'z')::bigint, pg_temp.imza('derin_anilma|1')->>'i'), null;
insert into _b select 27, 'yerel hak (0121): tavan 2 iki hak verir, üçüncü yok',
  tani_derin_yerel_hak(2, (pg_temp.imza('derin_yerel|2')->>'z')::bigint, pg_temp.imza('derin_yerel|2')->>'i')
  and tani_derin_yerel_hak(2, (pg_temp.imza('derin_yerel|2')->>'z')::bigint, pg_temp.imza('derin_yerel|2')->>'i')
  and not tani_derin_yerel_hak(2, (pg_temp.imza('derin_yerel|2')->>'z')::bigint, pg_temp.imza('derin_yerel|2')->>'i'), null;
insert into _b select 28, 'ek hız hakkı (0120): bitmiş ölçümde az önce güncellenmişse erken',
  (tani_derin_hiz_hak((select deger from _d where ad = 'r1')::uuid, (pg_temp.imza('derin_hiz|' || (select deger from _d where ad = 'r1'))->>'z')::bigint,
     pg_temp.imza('derin_hiz|' || (select deger from _d where ad = 'r1'))->>'i') ->> 'neden') = 'erken', null;
reset role;
update tani_derin_olcum set silinecek_tarih = now() - interval '1 second' where id = (select deger::uuid from _d where ad = 'r2');
set local role anon;
insert into _b select 29, 'süresi geçen satır (90 gün, 0120) okunmaz ve yazılamaz',
  tani_derin_oku((select deger from _d where ad = 'r2')::uuid) is null
  and (pg_temp.yaz((select deger from _d where ad = 'r2'), 'youtube', '{"a":1}', null) ->> 'neden') = 'yok', null;
reset role;
update tani_ayar set durdur = true;
set local role anon;
insert into _b select 30, 'acil durdurmada başlatma kapalı (0120)',
  (pg_temp.baslat('dort.com', 'https://dort.com/', repeat('e', 64)) ->> 'neden') = 'durdu', null;
reset role;

-- 31-35 GÜNLÜK ZAMANLAYICI (30 gün sınırının asıl yolu). Yerelde pg_cron yok: sahte 'cron' şeması (işlem içinde, ROLLBACK ile gider)
-- cron.schedule(ad, takvim, komut) imzasını taklit eder; göç bu imza varsa işi kurar. Gerçek pg_cron aynı adla yeniden schedule'da günceller.
create schema cron;
create table cron.job (jobname text primary key, schedule text not null, command text not null);
create function cron.schedule(p_ad text, p_takvim text, p_komut text) returns bigint language sql as $$
  insert into cron.job values (p_ad, p_takvim, p_komut)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning 1::bigint $$;
\ir ../migrations/0122_tani_derin_youtube.sql
insert into _b select 31, 'pg_cron varsa 0122 günlük işi kurar (her gün 03:17 UTC, temizleme işlevi)',
  count(*) = 1 and min(schedule) = '17 3 * * *' and min(command) like '%tani_derin_youtube_temizle()%', min(schedule)
  from cron.job where jobname = 'tani_derin_youtube_temizle';
\ir ../migrations/0122_tani_derin_youtube.sql
insert into _b select 32, 'göç yeniden koşulunca iş çoğalmaz',
  count(*) = 1, count(*)::text from cron.job where jobname = 'tani_derin_youtube_temizle';
-- 33 iş komutunun kendisi çalışır: 29 gün + 1 sn önce yazılmış youtube silinir, 28 gün önce yazılan korunur
reset role;
update tani_derin_olcum set youtube = '{"durum":"OLCULDU","kanal":{"abone":5}}', youtube_silinecek = now() - interval '1 second'
  where id = (select deger::uuid from _d where ad = 'r1');
update tani_derin_olcum set youtube = '{"durum":"OLCULDU","kanal":{"abone":6}}', youtube_silinecek = now() + interval '1 day'
  where id = (select deger::uuid from _d where ad = 'r3');
do $$ declare k text; begin
  select command into k from cron.job where jobname = 'tani_derin_youtube_temizle';
  execute k;
end $$;
insert into _b select 33, 'iş komutu süresi geçen youtube''u siler, süresi dolmamışı korur',
  (select youtube is null and youtube_silinecek is null from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1'))
  and (select youtube is not null from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r3')), null;
-- 34 üst sınır: yazıldığı andan itibaren son tarih en çok 29 gün; +1 günlük temizleme döngüsü 30 günü aşmaz
set local role anon;
insert into _b select 34, 'yazıldığı anda son tarih 29 günü aşmaz (29 + günlük temizleme 1 = 30 gün üst sınır)',
  (pg_temp.yaz((select deger from _d where ad = 'r1'), 'youtube', '{"durum":"OLCULDU"}', null) ->> 'ok')::boolean, null;
reset role;
insert into _b select 35, 'son tarih - şimdi <= 29 gün',
  youtube_silinecek - now() <= interval '29 days' and youtube_silinecek - now() > interval '28 days', (youtube_silinecek - now())::text
  from tani_derin_olcum where id = (select deger::uuid from _d where ad = 'r1');

select no, case when gecti then '✅' else '❌' end as s, ad, coalesce(detay, '') from _b order by no;
do $$ declare n int; t int; begin
  select count(*) filter (where gecti), count(*) into n, t from _b;
  if n <> t or t <> 35 then raise exception 'tani_derin_youtube_sinama ❌ %/% (35 beklenir)', n, t; end if;
  raise notice 'tani_derin_youtube_sinama ✅ %/%', n, t;
end $$;
rollback;
