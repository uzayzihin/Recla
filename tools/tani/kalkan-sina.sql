-- #591 kalkanının SQL sınaması (geçici Postgres 16; canlıya DEĞİL). Sıra: kalkan-sina-hazir.sql → göç 0119 → bu dosya.
-- Beklenen: 1. bölümde altı «permission denied», 2-7 açıklamadaki sıra, 8 «t». 23 Kas 2026 koşusu bu çıktıyı verdi.
\set ON_ERROR_STOP 0
insert into tani_ayar(imza_anahtari) values (repeat('k',40)) on conflict do nothing;
update tani_ayar set alan_gunluk = 3, ip_gunluk = 5, gunluk_tavan = 4, durdur = false;
create or replace function pg_temp.imza(m text) returns text language sql as $$ select encode(extensions.hmac(m || '|' || extract(epoch from now())::bigint::text, repeat('k',40), 'sha256'),'hex') $$;
create or replace function pg_temp.hak(ip text, alan text, anahtar text) returns text language sql as $$
  select tani_hak_al(ip, alan, anahtar, extract(epoch from now())::bigint, pg_temp.imza('hak|'||ip||'|'||alan||'|'||anahtar))::text $$;
\echo '--- 1 anon: tablolar ve istatistik kapalı (HATA beklenir)'
set role anon;
select 'SIZDI sayac', count(*) from tani_sayac;
select 'SIZDI onbellek', count(*) from tani_onbellek;
select 'SIZDI ayar', count(*) from tani_ayar;
select 'SIZDI kosu', count(*) from tani_kosu;
select 'SIZDI istatistik', tani_istatistik_oku();
select 'SIZDI sayim', tani_sayim_oku();
select 'imzasiz istatistik_imzali (null beklenir):', coalesce(tani_istatistik_oku_imzali(0, 'x')::text, 'null');
select 'imzasiz hak:', tani_hak_al(repeat('a',64), 'ornek.com', 'ornek.com', 0, 'x');
reset role;
\echo '--- 2 alan başına 3 canlı okuma, sonra alan'
select pg_temp.hak(repeat('1',64), 'ornek.com', 'ornek.com');
select pg_temp.hak(repeat('2',64), 'ornek.com', 'a.ornek.com');
select pg_temp.hak(repeat('3',64), 'ornek.com', 'b.ornek.com');
select pg_temp.hak(repeat('4',64), 'ornek.com', 'c.ornek.com');
\echo '--- 3 önbellek: yazılan anahtar 24 sa içinde canlı okuma saymadan döner'
select tani_onbellek_yaz('ornek.com', '{"kok":"https://ornek.com","kimlik":{"alan":"ornek.com"}}', extract(epoch from now())::bigint, pg_temp.imza('onbellek|ornek.com'));
select pg_temp.hak(repeat('5',64), 'ornek.com', 'ornek.com');
select 'imzasiz onbellek_yaz:', tani_onbellek_yaz('kotu.com', '{}', 0, 'x');
\echo '--- 4 günlük toplam tavan (4): 3 ornek + 1 baska = 4, sonra toplam'
select pg_temp.hak(repeat('6',64), 'baska.com', 'baska.com');
select pg_temp.hak(repeat('7',64), 'ucuncu.com', 'ucuncu.com');
\echo '--- 5 IP günlük (5)'
update tani_ayar set gunluk_tavan = 1000;
select pg_temp.hak(repeat('9',64), 'd'||g||'.com', 'd'||g||'.com') from generate_series(1,6) g;
\echo '--- 6 acil durdurma'
update tani_ayar set durdur = true;
select pg_temp.hak(repeat('8',64), 'yeni.com', 'yeni.com');
update tani_ayar set durdur = false;
\echo '--- 7 girdi denetimi'
select pg_temp.hak('ham-ip', 'yeni.com', 'yeni.com');
\echo '--- 8 imzalı istatistik (sunucu yolu)'
select (tani_istatistik_oku_imzali(extract(epoch from now())::bigint, pg_temp.imza('istatistik')) ? 'sayim');
\echo '--- 9 sayaç: ham IP yok'
select anahtar, sayi from tani_sayac order by anahtar limit 4;
