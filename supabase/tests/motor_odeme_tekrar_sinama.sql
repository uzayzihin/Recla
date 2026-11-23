-- ============================================================================
-- 0119 · Ek motor ödeme defteri · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/motor_odeme_tekrar_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnek (recla-bilinc#325 · denetçi r5 Ö2): A ile satın al → B ile yenile → A yeniden gelir → «zaten» dönmeli,
-- süre uzamamalı, kapatılmış motor açılmamalı. Atama (aktif) odeme_ref'i siler: aynı tekrar orada da «zaten».
-- ============================================================================
\set ON_ERROR_STOP on
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
grant all on _b to anon, authenticated, service_role;

-- Kişiler: yönetici (0112: yalnız bu kimlik) ve iki müşteri işletmesi.
insert into auth.users (id, email) values ('a05b00d4-a946-4c37-a2a3-cba8336a6498', '__t0119_y@recla.invalid');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values ('a05b00d4-a946-4c37-a2a3-cba8336a6498', '__t0119_y@recla.invalid', 'sınama');
insert into owners (id, business_name) values
  ('00000000-0000-4000-8000-0000000119a1', '__t0119_bir'), ('00000000-0000-4000-8000-0000000119b1', '__t0119_iki');

create or replace function pg_temp.yonetici(p_acik boolean, p_owner uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', 'a05b00d4-a946-4c37-a2a3-cba8336a6498', true);
  perform set_config('request.jwt.claims', '{"sub":"a05b00d4-a946-4c37-a2a3-cba8336a6498","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  perform isletme_motoru_ayarla(p_owner, 'icerik', p_acik, null, 'sınama');
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
grant execute on function pg_temp.yonetici(boolean, uuid) to anon, authenticated, service_role;
create or replace function pg_temp.m(p_owner uuid) returns isletme_motorlari language sql as $$
  select * from isletme_motorlari where owner_id = p_owner and motor = 'icerik' $$;

-- ── Yetki
insert into _b select 1, 'anon/authenticated 5 bağımsız değişkenli satın alma ucunu çağıramaz',
  not has_function_privilege('anon', 'isletme_motoru_satin_alindi(uuid,text,timestamptz,text,text)', 'execute')
  and not has_function_privilege('authenticated', 'isletme_motoru_satin_alindi(uuid,text,timestamptz,text,text)', 'execute')
  and has_function_privilege('service_role', 'isletme_motoru_satin_alindi(uuid,text,timestamptz,text,text)', 'execute'), null;
insert into _b select 2, 'anon/authenticated eski 4 bağımsız değişkenli ucu da çağıramaz',
  not has_function_privilege('anon', 'isletme_motoru_satin_alindi(uuid,text,timestamptz,text)', 'execute')
  and not has_function_privilege('authenticated', 'isletme_motoru_satin_alindi(uuid,text,timestamptz,text)', 'execute'), null;
insert into _b select 3, 'defter: anon/authenticated hiçbir yetki · service_role yalnız okur/ekler (güncelleme/silme yok)',
  not has_table_privilege('anon', 'isletme_motoru_odemeleri', 'select,insert,update,delete')
  and not has_table_privilege('authenticated', 'isletme_motoru_odemeleri', 'select,insert,update,delete')
  and has_table_privilege('service_role', 'isletme_motoru_odemeleri', 'select')
  and has_table_privilege('service_role', 'isletme_motoru_odemeleri', 'insert')
  and not has_table_privilege('service_role', 'isletme_motoru_odemeleri', 'update,delete,truncate'), null;

-- ── Ö2 asıl sıra: A → B → A yeniden
set role service_role;
insert into _b select 4, 'A ile satın alma motoru açar',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'app_store', 'A-2000000111') = 'acik', null;
insert into _b select 5, 'B ile yenileme açık döner, süre 60 güne uzar',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '60 days', 'app_store', 'B-2000000222') = 'acik'
  and (pg_temp.m('00000000-0000-4000-8000-0000000119a1')).bitis > now() + interval '59 days', null;
reset role;
create temp table _o as select (pg_temp.m('00000000-0000-4000-8000-0000000119a1')).*;
set role service_role;
insert into _b select 6, 'A yeniden geldi (son ref B iken): «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '90 days', 'app_store', 'A-2000000111') = 'zaten', null;
reset role;
insert into _b select 7, 'A tekrarı motor satırını değiştirmedi (bitis aynı · odeme_ref hâlâ B)',
  (m).bitis = o.bitis and (m).odeme_ref = 'B-2000000222',
  format('bitis %s→%s ref %s', o.bitis, (m).bitis, (m).odeme_ref)
  from _o o, lateral (select pg_temp.m('00000000-0000-4000-8000-0000000119a1') m) x;

-- ── Kapatılan motor eski bildirimle açılmaz
select pg_temp.yonetici(false, '00000000-0000-4000-8000-0000000119a1');
set role service_role;
insert into _b select 8, 'yönetici kapattıktan sonra A ve B tekrarı «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '90 days', 'app_store', 'A-2000000111') = 'zaten'
  and isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '90 days', 'app_store', 'B-2000000222') = 'zaten', null;
insert into _b select 9, 'kapatılan motor kapalı kalır',
  (pg_temp.m('00000000-0000-4000-8000-0000000119a1')).durum = 'kapali' and not isletme_motoru_var_mi('00000000-0000-4000-8000-0000000119a1', 'icerik'),
  (pg_temp.m('00000000-0000-4000-8000-0000000119a1')).durum;

-- ── Atama ref'i siler (0111:232): tekrar yine «zaten»
insert into _b select 10, 'ikinci işletme C ile satın alır',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119b1', 'icerik', now() + interval '30 days', 'google_play', 'GPA.3311-0000-0000-00001') = 'acik', null;
reset role;
select pg_temp.yonetici(true, '00000000-0000-4000-8000-0000000119b1');
insert into _b select 11, 'atama sonrası motor satırında ödeme izi yok (0111 davranışı)',
  (pg_temp.m('00000000-0000-4000-8000-0000000119b1')).odeme_ref is null and (pg_temp.m('00000000-0000-4000-8000-0000000119b1')).kaynak = 'atama', null;
select pg_temp.yonetici(false, '00000000-0000-4000-8000-0000000119b1');
set role service_role;
insert into _b select 12, 'atama + kapatma sonrası C tekrarı «zaten», motor kapalı kalır',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119b1', 'icerik', now() + interval '30 days', 'google_play', 'GPA.3311-0000-0000-00001') = 'zaten'
  and (pg_temp.m('00000000-0000-4000-8000-0000000119b1')).durum = 'kapali', null;

-- ── Bir ödeme iki işletme açmaz
do $$ begin
  perform isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119b1', 'icerik', now() + interval '30 days', 'app_store', 'A-2000000111');
  insert into _b values (13, 'A işlem kimliği başka işletmede reddedilir', false, 'kabul edildi');
exception when unique_violation then insert into _b values (13, 'A işlem kimliği başka işletmede reddedilir', true, sqlerrm); end $$;
insert into _b select 14, 'red sonrası ikinci işletme kapalı kalır',
  (pg_temp.m('00000000-0000-4000-8000-0000000119b1')).durum = 'kapali', null;

-- ── Biçim: boşluklu aynı kimlik tekrar sayılır · uzun kimlik kesilmez, reddedilir · süresi geçmiş tekrar hata değil
insert into _b select 15, 'baştaki/sondaki boşluklu aynı kimlik «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'app_store', '  A-2000000111 ') = 'zaten', null;
do $$ begin
  perform isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'app_store', repeat('x', 121));
  insert into _b values (16, '121 karakterli işlem kimliği reddedilir (kesilmez)', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (16, '121 karakterli işlem kimliği reddedilir (kesilmez)', true, sqlerrm); end $$;
insert into _b select 17, 'süresi geçmiş bitişle gelen tekrar hata değil «zaten» (bildirimci sonsuz denemez)',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() - interval '1 day', 'app_store', 'B-2000000222') = 'zaten', null;
do $$ begin
  perform isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'stripe', 'S-1');
  insert into _b values (18, 'tanımsız kanal reddedilir', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (18, 'tanımsız kanal reddedilir', true, sqlerrm); end $$;
do $$ begin
  perform isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', null, 'app_store', 'YENI-bitissiz');
  insert into _b values (19, 'yeni ödemede bitişsiz satın alma reddedilir', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (19, 'yeni ödemede bitişsiz satın alma reddedilir', true, sqlerrm); end $$;

-- ── Yeni gerçek ödeme kapalı motoru açar · eski 4 bağımsız değişkenli uç aynı deftere yazar
-- (çağrı ve okuma ayrı ifadede: aynı ifadedeki okuma çağrıdan önceki anlık görüntüyü görür)
create temp table _r (ad text primary key, sonuc text);
grant all on _r to service_role;
insert into _r select 'E', isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'havale', 'E-havale-0001');
insert into _r select 'D', isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119b1', 'icerik', now() + interval '30 days', 'D-eski-uc');
insert into _b select 20, 'yeni işlem kimliği (E) kapalı motoru yeniden açar',
  (select sonuc from _r where ad = 'E') = 'acik' and isletme_motoru_var_mi('00000000-0000-4000-8000-0000000119a1', 'icerik'),
  (select sonuc from _r where ad = 'E');
insert into _b select 21, 'eski uç (4 değişken) D ile açar, deftere «belirtilmedi» yazar',
  (select sonuc from _r where ad = 'D') = 'acik'
  and (select kanal from isletme_motoru_odemeleri where islem_kimligi = 'D-eski-uc') = 'belirtilmedi',
  (select sonuc from _r where ad = 'D');
insert into _b select 22, 'D yeni uçtan (app_store) tekrar gelince «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119b1', 'icerik', now() + interval '30 days', 'app_store', 'D-eski-uc') = 'zaten', null;

-- ── Defter: her kimlik tek satır · ekle-yalnız
insert into _b select 23, 'defterde 5 eşsiz satır (A · B · C · E · D), tekrarlar satır eklemedi',
  count(*) = 5 and count(distinct islem_kimligi) = 5, count(*)::text from isletme_motoru_odemeleri where owner_id::text like '00000000-0000-4000-8000-0000000119%';
do $$ begin
  update isletme_motoru_odemeleri set bitis = now() + interval '999 days' where islem_kimligi = 'A-2000000111';
  insert into _b values (24, 'service_role defteri güncelleyemez', false, 'güncellendi');
exception when insufficient_privilege then insert into _b values (24, 'service_role defteri güncelleyemez', true, sqlerrm); end $$;
reset role;
do $$ begin
  delete from isletme_motoru_odemeleri where islem_kimligi = 'A-2000000111';
  insert into _b values (25, 'sahip (postgres) bile defterden silemez (tetikleyici)', false, 'silindi');
exception when insufficient_privilege then insert into _b values (25, 'sahip (postgres) bile defterden silemez (tetikleyici)', true, sqlerrm); end $$;
do $$ begin
  update isletme_motoru_odemeleri set owner_id = '00000000-0000-4000-8000-0000000119b1' where islem_kimligi = 'A-2000000111';
  insert into _b values (26, 'sahip (postgres) defter satırını başka işletmeye taşıyamaz', false, 'taşındı');
exception when insufficient_privilege then insert into _b values (26, 'sahip (postgres) defter satırını başka işletmeye taşıyamaz', true, sqlerrm); end $$;

-- ── Geriye dönük taşıma + yeniden koşulabilirlik: 0111 döneminden kalan ref göç yeniden koşunca deftere girer
insert into owners (id, business_name) values ('00000000-0000-4000-8000-0000000119c1', '__t0119_uc');
insert into isletme_motorlari (owner_id, motor, durum, kaynak, odeme_ref, bitis)
values ('00000000-0000-4000-8000-0000000119c1', 'icerik', 'aktif', 'satin_alma', 'ESKI-0111-ref', now() + interval '10 days');
\ir ../migrations/0119_motor_odeme_tekrar.sql
insert into _b select 27, 'göç yeniden koşulabilir ve eski ref deftere taşınır (kanal belirtilmedi)',
  exists (select 1 from isletme_motoru_odemeleri where islem_kimligi = 'ESKI-0111-ref' and kanal = 'belirtilmedi'
           and owner_id = '00000000-0000-4000-8000-0000000119c1'), null;
set role service_role;
insert into _b select 28, 'taşınan eski ref tekrar gelince «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119c1', 'icerik', now() + interval '40 days', 'app_store', 'ESKI-0111-ref') = 'zaten', null;
reset role;
insert into _b select 29, 'yeniden koşu defteri çoğaltmadı (A hâlâ tek satır)',
  count(*) = 1, count(*)::text from isletme_motoru_odemeleri where islem_kimligi = 'A-2000000111';

-- ── Denetçi 0119 Ö4/Ö5: satır sonu/sekme ile aynı kimlik yeni sayılmaz · boş işletme açık hata verir
set role service_role;
insert into _b select 30, 'sondaki satır sonu/sekme kırpılır: B tekrarı «zaten»',
  isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '90 days', 'app_store', E'B-2000000222\n') = 'zaten'
  and isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '90 days', 'app_store', E'\tB-2000000222') = 'zaten', null;
do $$ begin
  perform isletme_motoru_satin_alindi('00000000-0000-4000-8000-0000000119a1', 'icerik', now() + interval '30 days', 'app_store', E'B-20\t00000222');
  insert into _b values (31, 'ortasında denetim karakteri olan kimlik reddedilir', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (31, 'ortasında denetim karakteri olan kimlik reddedilir', true, sqlerrm); end $$;
do $$ begin
  perform isletme_motoru_satin_alindi(null, 'icerik', now() + interval '30 days', 'app_store', 'A-2000000111');
  insert into _b values (32, 'boş işletme parametre hatası verir (başka işletme hatası değil)', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (32, 'boş işletme parametre hatası verir (başka işletme hatası değil)', true, sqlerrm); end $$;
reset role;

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where gecti is not true) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 32 then
    raise exception '0119 ❌ motor ödeme tekrarı sınaması: % kırmızı / % (beklenen 32)', v_kir, v_top;
  end if;
  raise notice '0119 ✅ motor ödeme tekrarı sınaması % / % (A→B→A «zaten» · kapalı motor açılmaz · atama sonrası «zaten» · bir ödeme iki işletme açmaz · defter ekle-yalnız)', v_top - v_kir, v_top;
end $$;
rollback;
