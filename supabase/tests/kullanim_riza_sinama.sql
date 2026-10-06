-- ============================================================================
-- 0099 · Kullanım öncesi rıza (G19) · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/kullanim_riza_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnekler (fiş 20261006-0052-g19): başkasının rızasını okur · geri alınan rıza 'verildi'
-- görünür · bir rıza ötekini verir · patron/üye olmayan başkası adına yazar · geçmiş değiştirilir
-- ya da silinir · eski/uydurma metin sürümüne rıza · anon dokunur.
-- Roller gerçekten değiştirilir (set local role) ve JWT iddiası (request.jwt.claim.sub) konur;
-- auth.uid() shim'i bunu okur.
-- ============================================================================
\set ON_ERROR_STOP on
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;
create or replace function pg_temp.u(k text) returns uuid language sql as $$ select deger::uuid from _d where ad = k $$;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
grant execute on function pg_temp.u(text), pg_temp.d(text) to anon, authenticated, service_role;

insert into _d values
  ('pA', '00000000-0000-4000-8000-0000000099a1'), ('pB', '00000000-0000-4000-8000-0000000099b1'),
  ('cA', '00000000-0000-4000-8000-0000000099c1'), ('x',  '00000000-0000-4000-8000-0000000099d1'),
  ('A',  '00000000-0000-4000-8000-0000000099a0'), ('B',  '00000000-0000-4000-8000-0000000099b0');

insert into auth.users (id, email) values
  (pg_temp.u('pA'), '__t0099_pa@recla.invalid'), (pg_temp.u('pB'), '__t0099_pb@recla.invalid'),
  (pg_temp.u('cA'), '__t0099_c@recla.invalid'),  (pg_temp.u('x'),  '__t0099_x@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  (pg_temp.u('A'), pg_temp.u('pA'), '__TEST__ 0099 A'),
  (pg_temp.u('B'), pg_temp.u('pB'), '__TEST__ 0099 B');
-- cA, A'nın çalışanı (0098 üyeliği; davet akışı 0098 sınamasında ölçülür)
insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta)
values (pg_temp.u('A'), pg_temp.u('cA'), 'calisan', 'aktif', '__t0099_c@recla.invalid');

-- ── Metin yokken rıza verilemez (göç metin eklemez; SM yazım süreci bekler)
set local role authenticated; set local request.jwt.claim.role = 'authenticated';
select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 1, 'metin yokken riza_ver = metin_yok', r = 'metin_yok', r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v1') r;
do $$ begin
  insert into riza_metinleri (riza_turu, surum, metin, ekleyen) values ('recla_egitimi', 'sahte', 'kullanıcının uydurduğu metin metni', 'c');
  insert into _b values (2, 'authenticated metin ekleyemez', false, 'ekledi');
exception when insufficient_privilege then insert into _b values (2, 'authenticated metin ekleyemez', true, sqlerrm);
end $$;
reset role;

-- ── Metinler service_role ile girilir (testte örnek metin; canlıda SM yazım sürecinden)
set local role service_role;
-- now() işlem içinde sabit: v1 bir saat önce yürürlüğe girmiş sayılır, v2 (aşağıda) ondan sonra.
insert into riza_metinleri (riza_turu, surum, metin, ekleyen, metin_ozet, yururluk)
select t, 'g19-v1', '__t0099 örnek ' || t || ' rıza metni (sınama)', 'sınama', repeat('0', 64), now() - interval '1 hour'
  from unnest(array['recla_egitimi', 'diger_model_egitimi', 'vaka_yayini']) t;
insert into _b select 3, 'service_role üç metin ekler · özet sunucuda sha256 (istemcinin verdiği sahte özet ezilir)',
  count(*) = 3 and bool_and(metin_ozet = encode(sha256(convert_to(metin, 'UTF8')), 'hex')), count(*)::text
  from riza_metinleri;
reset role;

-- ── Başlangıç: hiçbir rıza varsayılan değil
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 4, 'başlangıçta üç tür de verilmedi · güncel sürüm g19-v1',
  count(*) = 3 and bool_and(durum = 'verilmedi') and bool_and(guncel_surum = 'g19-v1'),
  string_agg(riza_turu || ':' || durum, ',')
  from rizalarim(pg_temp.u('A'));

-- ── Bir tür verilir; öteki ikisi verilmez (üç AYRI rıza)
insert into _b select 5, 'çalışan vaka_yayini verir', r = 'verildi', r
  from riza_ver(pg_temp.u('A'), 'vaka_yayini', 'g19-v1', 'app/ekip') r;
insert into _b select 6, 'KIRMIZI · bir rıza ötekini vermez (yalnız vaka_yayini verildi)',
  string_agg(riza_turu || ':' || durum, ',' order by riza_turu) = 'diger_model_egitimi:verilmedi,recla_egitimi:verilmedi,vaka_yayini:verildi',
  string_agg(riza_turu || ':' || durum, ',' order by riza_turu)
  from rizalarim(pg_temp.u('A'));
insert into _b select 7, 'aynı sürüme ikinci kez = zaten_verildi, yeni satır 0',
  r = 'zaten_verildi' and (select count(*) from kullanim_rizalari) = 1, r
  from riza_ver(pg_temp.u('A'), 'vaka_yayini', 'g19-v1') r;
insert into _b select 8, 'kanıt satırı: kendisi · işletme · sürüm · metin özeti · sunucu zamanı · kaynak',
  count(*) = 1 and bool_and(kullanici_id = pg_temp.u('cA') and owner_id = pg_temp.u('A') and metin_surumu = 'g19-v1'
    and metin_ozet = (select m.metin_ozet from riza_metinleri m where m.riza_turu = 'vaka_yayini' and m.surum = 'g19-v1')
    and zaman = now() and kaynak = 'app/ekip' and durum = 'verildi'),
  count(*)::text
  from kullanim_rizalari;
insert into _b select 9, 'uydurma/eski sürüm = surum_eski', r = 'surum_eski', r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v0') r;
insert into _b select 10, 'bilinmeyen tür = tur_gecersiz', r = 'tur_gecersiz', r
  from riza_ver(pg_temp.u('A'), 'hepsi', 'g19-v1') r;
insert into _b select 11, 'KIRMIZI · çalışan üyesi olmadığı işletmeye (B) rıza yazamaz', r = 'uye_degil', r
  from riza_ver(pg_temp.u('B'), 'recla_egitimi', 'g19-v1') r;
reset role;

set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('x'), true);
insert into _b select 12, 'KIRMIZI · üye olmayan kişi A''ya rıza yazamaz', r = 'uye_degil', r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v1') r;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', '', true);
insert into _b select 13, 'girişsiz = giris_yok · rizalarim boş',
  r = 'giris_yok' and (select count(*) from rizalarim(pg_temp.u('A'))) = 0, r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v1') r;
reset role;

-- ── KIRMIZI: başkasının rızasını okumak (patron çalışanınkini · başka işletme)
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _b select 14, 'patron kendi recla_egitimi rızasını verir', r = 'verildi', r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v1') r;
insert into _b select 15, 'KIRMIZI · patron çalışanının rıza satırını okuyamaz (yalnız kendi 1 satırı)',
  count(*) = 1 and bool_and(kullanici_id = pg_temp.u('pA')), count(*)::text
  from kullanim_rizalari;
insert into _b select 16, 'KIRMIZI · patronun rizalarim''ı çalışanın vaka_yayini rızasını göstermez',
  (select durum from rizalarim(pg_temp.u('A')) where riza_turu = 'vaka_yayini') = 'verilmedi',
  (select durum from rizalarim(pg_temp.u('A')) where riza_turu = 'vaka_yayini');
do $$ begin
  insert into kullanim_rizalari (kullanici_id, owner_id, riza_turu, durum, metin_id, metin_surumu, metin_ozet)
  select pg_temp.u('cA'), pg_temp.u('A'), 'diger_model_egitimi', 'verildi', id, surum, metin_ozet
    from riza_metinleri where riza_turu = 'diger_model_egitimi';
  insert into _b values (17, 'KIRMIZI · patron çalışan adına doğrudan satır ekleyemez', false, 'ekledi');
exception when insufficient_privilege then insert into _b values (17, 'KIRMIZI · patron çalışan adına doğrudan satır ekleyemez', true, sqlerrm);
end $$;
do $$ begin
  update kullanim_rizalari set durum = 'geri_alindi';
  insert into _b values (18, 'authenticated kendi satırını değiştiremez', false, 'değiştirdi');
exception when insufficient_privilege then insert into _b values (18, 'authenticated kendi satırını değiştiremez', true, sqlerrm);
end $$;
do $$ begin
  delete from kullanim_rizalari;
  insert into _b values (19, 'authenticated kendi satırını silemez', false, 'sildi');
exception when insufficient_privilege then insert into _b values (19, 'authenticated kendi satırını silemez', true, sqlerrm);
end $$;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 20, 'KIRMIZI · çalışan patronun rıza satırını okuyamaz (yalnız kendi 1 satırı)',
  count(*) = 1 and bool_and(kullanici_id = pg_temp.u('cA')), count(*)::text
  from kullanim_rizalari;
do $$ begin
  insert into kullanim_rizalari (kullanici_id, owner_id, riza_turu, durum, metin_id, metin_surumu, metin_ozet, zaman)
  select pg_temp.u('cA'), pg_temp.u('B'), 'diger_model_egitimi', 'verildi', id, 'uydurma', repeat('a', 64), '2020-01-01'
    from riza_metinleri where riza_turu = 'diger_model_egitimi';
  insert into _b values (47, 'KIRMIZI · kullanıcı kendi adına bile doğrudan satır yazamaz (zaman · sürüm · işletme elle yazılmaz)', false, 'ekledi');
exception when insufficient_privilege then insert into _b values (47, 'KIRMIZI · kullanıcı kendi adına bile doğrudan satır yazamaz (zaman · sürüm · işletme elle yazılmaz)', true, sqlerrm);
end $$;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pB'), true);
insert into _b select 21, 'KIRMIZI · başka işletmenin patronu A''nın rızalarını okuyamaz',
  count(*) = 0, count(*)::text from kullanim_rizalari;
insert into _b select 22, 'KIRMIZI · pB rizalarim(A) yalnız kendi (boş) durumunu döner',
  bool_and(durum = 'verilmedi'), string_agg(durum, ',') from rizalarim(pg_temp.u('A'));
reset role;
insert into _b select 23, 'RPC kullanıcı kimliği parametresi almaz (başkası adına rıza yolu yok)',
  count(*) = 2 and bool_and(not (p.proargnames @> array['p_kullanici_id'])), string_agg(p.proname, ',')
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('riza_ver', 'riza_geri_al');

-- ── KIRMIZI: geri alınan rıza 'verildi' görünmez
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 24, 'çalışan vaka_yayini rızasını geri alır', r = 'geri_alindi', r
  from riza_geri_al(pg_temp.u('A'), 'vaka_yayini') r;
insert into _b select 25, 'KIRMIZI · geri alınan rıza rizalarim''da geri_alindi (verilme zamanı boş, geri alma zamanı dolu)',
  durum = 'geri_alindi' and verilme_zamani is null and geri_alma_zamani is not null and metin_surumu = 'g19-v1',
  durum || ' · ' || coalesce(verilme_zamani::text, '-') || ' · ' || coalesce(geri_alma_zamani::text, '-')
  from rizalarim(pg_temp.u('A')) where riza_turu = 'vaka_yayini';
insert into _b select 26, 'geçmiş silinmez: vaka_yayini 2 satır (verildi → geri_alindi)',
  string_agg(durum, ',' order by id) = 'verildi,geri_alindi', string_agg(durum, ',' order by id)
  from kullanim_rizalari where riza_turu = 'vaka_yayini';
insert into _b select 27, 'ikinci geri alma = zaten_yok', r = 'zaten_yok', r
  from riza_geri_al(pg_temp.u('A'), 'vaka_yayini') r;
insert into _b select 28, 'hiç verilmemiş türü geri alma = zaten_yok', r = 'zaten_yok', r
  from riza_geri_al(pg_temp.u('A'), 'diger_model_egitimi') r;
reset role;
set local role service_role;
insert into _b select 29, 'KIRMIZI · Recla sunucusu geri alınan rızayı geçerli saymaz (riza_gecerli_mi = false)',
  not riza_gecerli_mi(pg_temp.u('cA'), pg_temp.u('A'), 'vaka_yayini'),
  riza_gecerli_mi(pg_temp.u('cA'), pg_temp.u('A'), 'vaka_yayini')::text;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _d select 'yeniden', riza_ver(pg_temp.u('A'), 'vaka_yayini', 'g19-v1');
insert into _b select 30, 'yeniden verilebilir: verildi · geçmiş 3 satır',
  pg_temp.d('yeniden') = 'verildi' and count(*) = 3, pg_temp.d('yeniden') || ' · ' || count(*)
  from kullanim_rizalari where riza_turu = 'vaka_yayini';
reset role;

-- ── Ekleme kaydı: değiştirme/silme her rolde RET
set local role service_role;
do $$ begin
  insert into kullanim_rizalari (kullanici_id, owner_id, riza_turu, durum, metin_id, metin_surumu, metin_ozet, zaman)
  select pg_temp.u('cA'), pg_temp.u('A'), 'diger_model_egitimi', 'verildi', id, 'uydurma', repeat('b', 64), '2020-01-01'
    from riza_metinleri where riza_turu = 'diger_model_egitimi';
  insert into _b values (49, 'KIRMIZI · service_role bile çalışan adına geçmiş tarihli / uydurma sürümlü rıza satırı ekleyemez', false, 'ekledi');
exception when insufficient_privilege then insert into _b values (49, 'KIRMIZI · service_role bile çalışan adına geçmiş tarihli / uydurma sürümlü rıza satırı ekleyemez', true, sqlerrm);
end $$;
do $$ begin
  update kullanim_rizalari set durum = 'verildi';
  insert into _b values (31, 'service_role satır değiştiremez', false, 'değiştirdi');
exception when insufficient_privilege then insert into _b values (31, 'service_role satır değiştiremez', true, sqlerrm);
end $$;
reset role;
do $$ begin
  update kullanim_rizalari set durum = 'verildi' where durum = 'geri_alindi';
  insert into _b values (32, 'KIRMIZI · süper kullanıcı bile geçmişi değiştiremez (tetikleyici)', false, 'değiştirdi');
exception when insufficient_privilege then insert into _b values (32, 'KIRMIZI · süper kullanıcı bile geçmişi değiştiremez (tetikleyici)', true, sqlerrm);
end $$;
do $$ begin
  delete from kullanim_rizalari;
  insert into _b values (33, 'KIRMIZI · süper kullanıcı geçmişi silemez (tetikleyici)', false, 'sildi');
exception when insufficient_privilege then insert into _b values (33, 'KIRMIZI · süper kullanıcı geçmişi silemez (tetikleyici)', true, sqlerrm);
end $$;
do $$ begin
  truncate kullanim_rizalari;
  insert into _b values (34, 'süper kullanıcı tabloyu boşaltamaz (tetikleyici)', false, 'boşalttı');
exception when insufficient_privilege then insert into _b values (34, 'süper kullanıcı tabloyu boşaltamaz (tetikleyici)', true, sqlerrm);
end $$;
do $$ begin
  set local session_replication_role = replica;
  delete from kullanim_rizalari;
  insert into _b values (50, 'KIRMIZI · replica kipinde de süper kullanıcı geçmişi silemez (ENABLE ALWAYS)', false, 'sildi');
exception when insufficient_privilege then insert into _b values (50, 'KIRMIZI · replica kipinde de süper kullanıcı geçmişi silemez (ENABLE ALWAYS)', true, sqlerrm);
end $$;
set local session_replication_role = origin;
-- replica kipinde süper kullanıcı sahte özetli metin ekler → özet yine sunucuda hesaplanır
set local session_replication_role = replica;
insert into riza_metinleri (riza_turu, surum, metin, ekleyen, metin_ozet, yururluk)
values ('vaka_yayini', 'g19-replica', '__t0099 replica kipinde eklenen metin (sınama)', 'sınama', repeat('c', 64), now() + interval '2 days');
set local session_replication_role = origin;
insert into _b select 52, 'KIRMIZI · replica kipinde de metin özeti sunucuda hesaplanır (sahte özet ezilir)',
  metin_ozet = encode(sha256(convert_to(metin, 'UTF8')), 'hex'), metin_ozet
  from riza_metinleri where surum = 'g19-replica';
do $$ begin
  update riza_metinleri set metin = metin || ' (sonradan değişti)';
  insert into _b values (35, 'rıza metni sonradan değiştirilemez (yeni metin = yeni sürüm)', false, 'değiştirdi');
exception when insufficient_privilege then insert into _b values (35, 'rıza metni sonradan değiştirilemez (yeni metin = yeni sürüm)', true, sqlerrm);
end $$;

-- ── Metin sürümü değişince: eski rıza eski sürümle görünür, yeni sürüme yeniden rıza
set local role service_role;
insert into riza_metinleri (riza_turu, surum, metin, ekleyen, yururluk)
values ('recla_egitimi', 'g19-v2', '__t0099 recla_egitimi rıza metni sürüm 2 (sınama)', 'sınama', now() - interval '1 second'),
       ('recla_egitimi', 'g19-v3', '__t0099 recla_egitimi gelecek sürüm 3 (sınama)', 'sınama', now() + interval '1 day');
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _b select 36, 'yeni metin: patronun rızası g19-v1 ile görünür, güncel sürüm g19-v2 (gelecek tarihli v3 yürürlükte değil)',
  durum = 'verildi' and metin_surumu = 'g19-v1' and guncel_surum = 'g19-v2',
  durum || ' · ' || metin_surumu || ' · ' || guncel_surum
  from rizalarim(pg_temp.u('A')) where riza_turu = 'recla_egitimi';
insert into _b select 48, 'KIRMIZI · eski sürüme (v1) verilmiş rıza v2 yürürlükteyken geçerli değil (rizalarim gecerli=false)',
  durum = 'verildi' and not gecerli, durum || ' · gecerli=' || gecerli
  from rizalarim(pg_temp.u('A')) where riza_turu = 'recla_egitimi';
reset role;
set local role service_role;
insert into _b select 51, 'KIRMIZI · Recla sunucusu v1 rızasını v2 yürürlükteyken geçerli saymaz (riza_gecerli_mi = false)',
  not riza_gecerli_mi(pg_temp.u('pA'), pg_temp.u('A'), 'recla_egitimi'),
  riza_gecerli_mi(pg_temp.u('pA'), pg_temp.u('A'), 'recla_egitimi')::text;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _d select 'v1_tekrar', riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v1');
insert into _d select 'v2', riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v2');
insert into _b select 37, 'eski sürüme rıza = surum_eski · yeni sürüme = verildi',
  pg_temp.d('v1_tekrar') = 'surum_eski' and pg_temp.d('v2') = 'verildi'
  and (select metin_surumu from rizalarim(pg_temp.u('A')) where riza_turu = 'recla_egitimi') = 'g19-v2',
  (select string_agg(metin_surumu, ',' order by id) from kullanim_rizalari where riza_turu = 'recla_egitimi');
reset role;

-- ── İşletmeden çıkarılan kişi rızasını yine geri alabilir; yenisini veremez
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _d select 'cikar', isletme_uye_cikar(pg_temp.u('cA'));
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 38, 'çıkarılan çalışan yeni rıza veremez (uye_degil)',
  pg_temp.d('cikar') = 'cikarildi' and r = 'uye_degil', pg_temp.d('cikar') || ' · ' || r
  from riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v2') r;
insert into _b select 39, 'çıkarılan çalışan rızasını geri alabilir (geri alma üyelik istemez)', r = 'geri_alindi', r
  from riza_geri_al(pg_temp.u('A'), 'vaka_yayini') r;
insert into _b select 40, 'çıkarılan çalışan kendi geçmişini okur (4 satır)', count(*) = 4, count(*)::text
  from kullanim_rizalari;
reset role;

-- ── anon hiçbir şeye dokunamaz; riza_gecerli_mi yalnız service_role
set local role anon; set local request.jwt.claim.role = 'anon'; select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  perform 1 from kullanim_rizalari;
  insert into _b values (41, 'anon rıza kaydını okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (41, 'anon rıza kaydını okuyamaz', true, sqlerrm);
end $$;
do $$ begin
  perform 1 from riza_metinleri;
  insert into _b values (42, 'anon rıza metinlerini okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (42, 'anon rıza metinlerini okuyamaz', true, sqlerrm);
end $$;
do $$ begin
  perform riza_ver(pg_temp.u('A'), 'recla_egitimi', 'g19-v2');
  insert into _b values (43, 'anon riza_ver çağıramaz', false, 'çağırdı');
exception when insufficient_privilege then insert into _b values (43, 'anon riza_ver çağıramaz', true, sqlerrm);
end $$;
reset role;
set local role authenticated; set local request.jwt.claim.role = 'authenticated';
select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
do $$ begin
  perform riza_gecerli_mi(pg_temp.u('pA'), pg_temp.u('A'), 'recla_egitimi');
  insert into _b values (44, 'KIRMIZI · girişli kullanıcı riza_gecerli_mi ile başkasının rızasını sorgulayamaz', false, 'çağırdı');
exception when insufficient_privilege then insert into _b values (44, 'KIRMIZI · girişli kullanıcı riza_gecerli_mi ile başkasının rızasını sorgulayamaz', true, sqlerrm);
end $$;
reset role;
set local role service_role;
insert into _b select 45, 'riza_gecerli_mi: pA recla_egitimi doğru · cA diger_model_egitimi yanlış (hiç verilmedi)',
  riza_gecerli_mi(pg_temp.u('pA'), pg_temp.u('A'), 'recla_egitimi')
  and not riza_gecerli_mi(pg_temp.u('cA'), pg_temp.u('A'), 'diger_model_egitimi'), 'pA/cA';
reset role;

-- ── İşletme olay akışına rıza izi düşmez (events üyelere açık; rıza yalnız sahibinin)
insert into _b select 46, 'events''e rıza satırı yazılmaz', count(*) = 0, count(*)::text
  from events where type ilike '%riza%';

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 52 then
    raise exception '0099 ❌ kullanım rızası sınaması: % kırmızı / % (beklenen 52)', v_kir, v_top;
  end if;
  raise notice '0099 ✅ kullanım rızası sınaması % / % (başkasının rızası okunmaz · geri alınan verildi görünmez · üç ayrı tür · geçmiş değişmez · anon 0)', v_top - v_kir, v_top;
end $$;
rollback;
