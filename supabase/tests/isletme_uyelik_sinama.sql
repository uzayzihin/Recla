-- ============================================================================
-- 0098 · İşletme üyeliği · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/isletme_uyelik_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnekler (fiş 20261005-1313 + plan D1): çalışan başka işletmeyi okur · çalışan patron
-- yetkisini alır (rolünü yükseltir, davet açar, üye çıkarır, kanal anahtarı okur, onay/İYS ayarı
-- yazar) · davetsiz kişi işletmeye girer · rolsüz hesap yönetici listesini görür · anon dokunur.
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
  ('pA', '00000000-0000-4000-8000-0000000098a1'), ('pB', '00000000-0000-4000-8000-0000000098b1'),
  ('cA', '00000000-0000-4000-8000-0000000098c1'), ('x',  '00000000-0000-4000-8000-0000000098d1'),
  ('y',  '00000000-0000-4000-8000-0000000098e1'), ('w',  '00000000-0000-4000-8000-0000000098f1'),
  ('z',  '00000000-0000-4000-8000-000000009801'), ('pN', '00000000-0000-4000-8000-000000009802'),
  ('pA2','00000000-0000-4000-8000-000000009803'),
  ('A',  '00000000-0000-4000-8000-0000000098a0'), ('B',  '00000000-0000-4000-8000-0000000098b0');

insert into auth.users (id, email) values
  (pg_temp.u('pA'), '__t0098_pa@recla.invalid'), (pg_temp.u('pB'), '__t0098_pb@recla.invalid'),
  (pg_temp.u('cA'), '__t0098_c@recla.invalid'),  (pg_temp.u('x'),  '__t0098_x@recla.invalid'),
  (pg_temp.u('y'),  '__t0098_y@recla.invalid'),  (pg_temp.u('w'),  '__t0098_w@recla.invalid'),
  (pg_temp.u('z'),  '__t0098_z@recla.invalid'),  (pg_temp.u('pN'), '__t0098_pn@recla.invalid'),
  (pg_temp.u('pA2'),'__t0098_pa2@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  (pg_temp.u('A'), pg_temp.u('pA'), '__TEST__ 0098 A'),
  (pg_temp.u('B'), pg_temp.u('pB'), '__TEST__ 0098 B');
insert into leads (owner_id, business_name)
  select pg_temp.u('A'), '__t0098 A aday ' || n from generate_series(1, 3) n
  union all select pg_temp.u('B'), '__t0098 B aday ' || n from generate_series(1, 2) n;
insert into chat_sessions (owner_id, title) values (pg_temp.u('A'), '__t0098 patron sohbeti');
update channels set credentials = '{"api_key":"__t0098_gizli"}' where owner_id = pg_temp.u('A');
insert into channels (owner_id, type, credentials)
  select pg_temp.u('A'), 'email', '{"api_key":"__t0098_gizli"}' where not exists (select 1 from channels where owner_id = pg_temp.u('A'));
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values (pg_temp.u('y'), '__t0098_y@recla.invalid', 'sınama');
select log_event(pg_temp.u('B'), '__t0098.b_olayi', null, '{}'::jsonb, 'system', 'info');

-- ── Geriye uyum: owners tetikleyicisi her işletmeye patron üyeliği yazar
insert into _b select 1, 'owners eklenince patron üyeliği yazılır (A ve B)',
  count(*) = 2, count(*)::text
  from isletme_uyeleri where owner_id in (pg_temp.u('A'), pg_temp.u('B')) and rol = 'patron' and durum = 'aktif'
   and ((owner_id = pg_temp.u('A') and kullanici_id = pg_temp.u('pA')) or (owner_id = pg_temp.u('B') and kullanici_id = pg_temp.u('pB')));

-- ── Patron A davet açar (c ve w için)
set local role authenticated; set local request.jwt.claim.role = 'authenticated';
select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _d select 'jeton_c', jeton from isletme_davet_olustur('  __T0098_C@recla.invalid ');
insert into _d select 'jeton_w', jeton from isletme_davet_olustur('__t0098_w@recla.invalid');
insert into _b select 2, 'patron davet açar · jeton 48 hex, veritabanında yalnız özeti',
  pg_temp.d('jeton_c') ~ '^[0-9a-f]{48}$', pg_temp.d('jeton_c');
insert into _b select 3, 'patron kendi davetlerini görür (e-posta küçük harfe katlanmış)',
  count(*) = 2 and bool_and(eposta = lower(eposta)), count(*)::text
  from isletme_davetleri where owner_id = pg_temp.u('A');
do $$ begin
  perform jeton_ozet from isletme_davetleri;
  insert into _b values (4, 'patron jeton_ozet sütununu okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (4, 'patron jeton_ozet sütununu okuyamaz', true, sqlerrm);
end $$;
insert into _b select 5, 'patron kendi adaylarını görür (3)', count(*) = 3, count(*)::text from leads;
insert into _b select 6, 'patron kanal anahtarını görür', count(*) >= 1, count(*)::text from channels where owner_id = pg_temp.u('A');
insert into _b select 7, 'patron isletme_rolu = patron', isletme_rolu(pg_temp.u('A')) = 'patron', isletme_rolu(pg_temp.u('A'));
reset role;
insert into _d select 'davet_w', id::text from isletme_davetleri where eposta = '__t0098_w@recla.invalid';

-- ── KIRMIZI: davetsiz kişi işletmeye girer (c henüz kabul etmedi · x hiç davetli değil)
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 8, 'kabulden önce c, A''nın adaylarını göremez', count(*) = 0, count(*)::text from leads;
insert into _b select 9, 'kabulden önce isletmelerim() boş', count(*) = 0, count(*)::text from isletmelerim();
insert into _b select 10, 'yanlış jetonla kabul RET', r = 'jeton_gecersiz', r from isletme_davet_kabul(repeat('0', 48)) r;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('x'), true);
insert into _b select 11, 'başka e-postalı hesap c''nin jetonuyla giremez', r = 'eposta_uyusmuyor', r
  from isletme_davet_kabul(pg_temp.d('jeton_c')) r;
insert into _b select 12, 'davetsiz x, A ve B adaylarını göremez', count(*) = 0, count(*)::text from leads;
insert into _b select 13, 'davetsiz x üyelik tablosunda 0 satır görür', count(*) = 0, count(*)::text from isletme_uyeleri;
do $$ begin
  insert into isletme_uyeleri (owner_id, kullanici_id, rol) values (pg_temp.u('A'), pg_temp.u('x'), 'calisan');
  insert into _b values (14, 'davetsiz x kendini üye yazamaz', false, 'insert geçti');
exception when insufficient_privilege then insert into _b values (14, 'davetsiz x kendini üye yazamaz', true, sqlerrm);
end $$;
reset role;

-- ── c daveti kabul eder → çalışan
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 15, 'c daveti kabul eder', r = 'kabul', r from isletme_davet_kabul(pg_temp.d('jeton_c')) r;
insert into _b select 16, 'aynı jeton ikinci kez kullanılamaz', r = 'kullanilmis', r from isletme_davet_kabul(pg_temp.d('jeton_c')) r;
insert into _b select 17, 'c, A''nın adaylarını görür (3)', count(*) = 3, count(*)::text from leads where owner_id = pg_temp.u('A');
insert into _b select 18, 'isletmelerim() = A · calisan', count(*) = 1 and bool_and(owner_id = pg_temp.u('A') and rol = 'calisan'),
  string_agg(rol, ',') from isletmelerim();

-- ── KIRMIZI: çalışan başka işletmeyi okur / yazar
insert into _b select 19, 'c, B''nin adaylarını göremez', count(*) = 0, count(*)::text from leads where owner_id = pg_temp.u('B');
insert into _b select 20, 'c, B''nin olay kaydını göremez', count(*) = 0, count(*)::text from events where owner_id = pg_temp.u('B');
do $$ begin
  insert into leads (owner_id, business_name) values (pg_temp.u('B'), '__t0098 sızma');
  insert into _b values (21, 'c, B adına aday yazamaz', false, 'insert geçti');
exception when insufficient_privilege then insert into _b values (21, 'c, B adına aday yazamaz', true, sqlerrm);
end $$;
do $$ begin
  insert into leads (owner_id, business_name) values (pg_temp.u('A'), '__t0098 c yazdı');
  insert into _b select 22, 'c, A adına aday yazar', count(*) = 1, count(*)::text from leads where business_name = '__t0098 c yazdı';
exception when insufficient_privilege then insert into _b values (22, 'c, A adına aday yazar', false, sqlerrm);
end $$;

-- ── KIRMIZI: çalışan patron yetkisini alır
do $$ begin
  update isletme_uyeleri set rol = 'patron' where kullanici_id = pg_temp.u('cA');
  insert into _b values (23, 'c kendi rolünü patrona çeviremez', false, 'update geçti');
exception
  when insufficient_privilege then insert into _b values (23, 'c kendi rolünü patrona çeviremez', true, sqlerrm);
  when check_violation then insert into _b values (23, 'c kendi rolünü patrona çeviremez', false, 'yazım yetkisi sızdı (tetikleyici durdurdu): ' || sqlerrm);
end $$;
do $$ begin
  perform * from isletme_davet_olustur('__t0098_baska@recla.invalid');
  insert into _b values (24, 'c davet açamaz', false, 'davet açıldı');
exception when insufficient_privilege then insert into _b values (24, 'c davet açamaz', true, sqlerrm);
end $$;
insert into _b select 25, 'c patronu çıkaramaz', r = 'giris_yok', r from isletme_uye_cikar(pg_temp.u('pA')) r;
insert into _b select 26, 'c kanal anahtarlarını göremez', count(*) = 0, count(*)::text from channels;
insert into _b select 27, 'c işletme satırını (owners) göremez', count(*) = 0, count(*)::text from owners;
update owners set business_name = '__t0098 c değiştirdi' where id = pg_temp.u('A');
insert into _b select 28, 'c patronun sohbetlerini göremez', count(*) = 0, count(*)::text from chat_sessions;
do $$ begin
  perform onay_ayari_yaz('kural');
  insert into _b values (29, 'c onay ayarını yazamaz', false, 'yazdı');
exception when insufficient_privilege then insert into _b values (29, 'c onay ayarını yazamaz', true, sqlerrm);
end $$;
do $$ begin
  perform * from iys_muafiyet_ac('__t0098 deneme');
  insert into _b values (30, 'c İYS muafiyeti açamaz', false, 'açtı');
exception when others then insert into _b values (30, 'c İYS muafiyeti açamaz', sqlerrm like '%oturuma bağlı işletme yok%', sqlerrm);
end $$;
insert into _b select 31, 'c onay kararı veremez (D6''ya dek)', r = 'giris_yok', r
  from onay_karar(gen_random_uuid(), 'approved', repeat('a', 64)) r;
insert into _b select 32, 'c üyelik tablosunda yalnız kendi satırını görür', count(*) = 1 and bool_and(kullanici_id = pg_temp.u('cA')),
  count(*)::text from isletme_uyeleri;
insert into _b select 33, 'c davet listesini göremez', count(*) = 0, count(*)::text
  from (select id from isletme_davetleri) t;
insert into _b select 34, 'c isletme_rolu(A) = calisan, (B) = null',
  isletme_rolu(pg_temp.u('A')) = 'calisan' and isletme_rolu(pg_temp.u('B')) is null, coalesce(isletme_rolu(pg_temp.u('A')), '∅');

-- ── KIRMIZI: rolsüz hesap yönetici listesini görür
insert into _b select 35, 'c pcs_yonetici_mi = false', not pcs_yonetici_mi(), pcs_yonetici_mi()::text;
do $$ begin
  perform * from pcs_isletme_listesi();
  insert into _b values (36, 'çalışan yönetici listesini göremez', false, 'liste döndü');
exception when insufficient_privilege then insert into _b values (36, 'çalışan yönetici listesini göremez', true, sqlerrm);
end $$;
reset role;
insert into _b select 37, 'c''nin owners güncellemesi 0 satır etkiledi', business_name = '__TEST__ 0098 A', business_name
  from owners where id = pg_temp.u('A');

set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
do $$ begin
  perform * from pcs_isletme_listesi();
  insert into _b values (38, 'patron yönetici listesini göremez', false, 'liste döndü');
exception when insufficient_privilege then insert into _b values (38, 'patron yönetici listesini göremez', true, sqlerrm);
end $$;
do $$ begin
  insert into pcs_yoneticiler (kullanici_id, ekleyen) values (pg_temp.u('pA'), 'kendim');
  insert into _b values (39, 'patron kendini yönetici yazamaz', false, 'insert geçti');
exception when insufficient_privilege then insert into _b values (39, 'patron kendini yönetici yazamaz', true, sqlerrm);
end $$;
insert into _b select 40, 'patron A''nın üyelerini görür (patron + c = 2)', count(*) = 2, count(*)::text from isletme_uyeleri;
reset role;

set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('y'), true);
insert into _b select 41, 'yönetici listesi: A ve B, A''da 1 patron + 1 çalışan',
  count(*) filter (where owner_id in (pg_temp.u('A'), pg_temp.u('B'))) = 2
  and bool_or(owner_id = pg_temp.u('A') and patron_sayisi = 1 and calisan_sayisi = 1 and acik_davet = 1),
  count(*)::text from pcs_isletme_listesi();
insert into _b select 42, 'yönetici işletme verisini (aday) okumaz', count(*) = 0, count(*)::text from leads;
do $$ begin
  perform * from pcs_yoneticiler;
  insert into _b values (43, 'yönetici tablosu doğrudan okunmaz', false, 'okundu');
exception when insufficient_privilege then insert into _b values (43, 'yönetici tablosu doğrudan okunmaz', true, sqlerrm);
end $$;
reset role;

-- ── B patronu A'nın davet/üyesine dokunamaz
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pB'), true);
insert into _b select 44, 'B patronu A''nın davetini iptal edemez', r = 'bulunamadi', r
  from isletme_davet_iptal(pg_temp.u('davet_w')) r;
insert into _b select 45, 'B patronu A''nın davetini göremez', count(*) = 0, count(*)::text from isletme_davetleri;
insert into _b select 46, 'B patronu A''nın çalışanını çıkaramaz', r = 'bulunamadi', r from isletme_uye_cikar(pg_temp.u('cA')) r;
insert into _b select 47, 'B patronu A''nın üyelerini göremez', count(*) = 1, count(*)::text from isletme_uyeleri;
insert into _d select 'jeton_wb', jeton from isletme_davet_olustur('__t0098_w@recla.invalid');
reset role;

-- ── İki işletmeli çalışan (w: A ve B)
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('w'), true);
insert into _b select 48, 'w iki daveti de kabul eder',
  isletme_davet_kabul(pg_temp.d('jeton_w')) = 'kabul' and isletme_davet_kabul(pg_temp.d('jeton_wb')) = 'kabul', 'kabul×2';
insert into _b select 49, 'w iki işletmenin adaylarını görür (A 4 + B 2)', count(*) = 6, count(*)::text from leads;
insert into _b select 50, 'isletmelerim() w için 2 satır', count(*) = 2, count(*)::text from isletmelerim();
reset role;

-- ── Süre ve iptal
insert into isletme_davetleri (owner_id, eposta, jeton_ozet, olusturan, created_at, son_kullanma)
values (pg_temp.u('A'), '__t0098_z@recla.invalid', encode(sha256(convert_to('eskijeton', 'UTF8')), 'hex'), pg_temp.u('pA'),
        now() - interval '9 days', now() - interval '2 days');
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('z'), true);
insert into _b select 51, 'süresi dolmuş davet RET', r = 'suresi_doldu', r from isletme_davet_kabul('eskijeton') r;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _d select 'jeton_z', jeton from isletme_davet_olustur('__t0098_z@recla.invalid', interval '2 days');
insert into _b select 52, 'patron daveti iptal eder', r = 'iptal', r
  from isletme_davet_iptal((select id from isletme_davetleri where eposta = '__t0098_z@recla.invalid'
                             and iptal_zamani is null and kabul_zamani is null and son_kullanma > now())) r;
do $$ begin
  perform * from isletme_davet_olustur('__t0098_q@recla.invalid', interval '30 days');
  insert into _b values (53, 'geçerlilik en çok 14 gün', false, '30 gün kabul edildi');
exception when invalid_parameter_value then insert into _b values (53, 'geçerlilik en çok 14 gün', true, sqlerrm);
end $$;
do $$ begin
  perform * from isletme_davet_olustur('__t0098_c@recla.invalid');
  insert into _b values (54, 'zaten üye olana davet açılmaz', false, 'davet açıldı');
exception when unique_violation then insert into _b values (54, 'zaten üye olana davet açılmaz', true, sqlerrm);
end $$;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('z'), true);
insert into _b select 55, 'iptal edilmiş davet RET', r = 'iptal_edilmis', r from isletme_davet_kabul(pg_temp.d('jeton_z')) r;
reset role;

-- ── Patron çalışanı çıkarır → erişim biter; patron çıkarılamaz
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _b select 56, 'patron çalışanı çıkarır', r = 'cikarildi', r from isletme_uye_cikar(pg_temp.u('cA')) r;
insert into _b select 57, 'patron kendini çıkaramaz', r = 'patron_cikarilamaz', r from isletme_uye_cikar(pg_temp.u('pA')) r;
reset role;
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('cA'), true);
insert into _b select 58, 'çıkarılan c artık A''yı göremez', count(*) = 0, count(*)::text from leads;
reset role;

-- ── KIRMIZI: servis yolundan bile çalışan patron yapılamaz; davet rolü yalnız çalışan
set local role service_role;
do $$ begin
  update isletme_uyeleri set rol = 'patron', durum = 'aktif' where kullanici_id = pg_temp.u('w') and owner_id = pg_temp.u('A');
  insert into _b values (59, 'service_role çalışanı patron yapamaz', false, 'update geçti');
exception when check_violation or unique_violation then insert into _b values (59, 'service_role çalışanı patron yapamaz', true, sqlerrm);
end $$;
do $$ begin
  insert into isletme_davetleri (owner_id, eposta, rol, jeton_ozet, olusturan, son_kullanma)
  values (pg_temp.u('A'), '__t0098_p@recla.invalid', 'patron', repeat('b', 64), pg_temp.u('pA'), now() + interval '1 day');
  insert into _b values (60, 'patron rolüyle davet yazılamaz', false, 'insert geçti');
exception when check_violation then insert into _b values (60, 'patron rolüyle davet yazılamaz', true, sqlerrm);
end $$;
reset role;

-- ── anon hiçbir şeye dokunamaz
set local role anon; set local request.jwt.claim.role = 'anon'; select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  perform isletme_davet_kabul(pg_temp.d('jeton_w'));
  insert into _b values (61, 'anon davet_kabul çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (61, 'anon davet_kabul çağıramaz', true, sqlerrm);
end $$;
do $$ begin
  perform * from isletme_uyeleri;
  insert into _b values (62, 'anon üyelik tablosunu okuyamaz', false, 'okudu');
exception when insufficient_privilege then insert into _b values (62, 'anon üyelik tablosunu okuyamaz', true, sqlerrm);
end $$;
reset role; set local request.jwt.claim.role = 'authenticated';

-- ── Geriye uyum: yeni işletme kaydı ve giriş hesabı değişimi
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pN'), true);
insert into owners (auth_user_id, business_name) values (pg_temp.u('pN'), '__TEST__ 0098 N');
insert into _b select 63, 'kendi kaydını açan patron üyeliği kendiliğinden alır',
  count(*) = 1 and bool_and(rol = 'patron'), count(*)::text from isletmelerim();
reset role;
update owners set auth_user_id = pg_temp.u('pA2') where id = pg_temp.u('A');
insert into _b select 64, 'giriş hesabı değişince eski patron çıkarılır, yeni patron etkin',
  (select durum from isletme_uyeleri where owner_id = pg_temp.u('A') and kullanici_id = pg_temp.u('pA')) = 'cikarildi'
  and (select durum from isletme_uyeleri where owner_id = pg_temp.u('A') and kullanici_id = pg_temp.u('pA2') and rol = 'patron') = 'aktif',
  (select string_agg(rol || ':' || durum, ',') from isletme_uyeleri where owner_id = pg_temp.u('A'));
set local role authenticated; select set_config('request.jwt.claim.sub', pg_temp.d('pA'), true);
insert into _b select 65, 'eski patron artık A''yı göremez', count(*) = 0, count(*)::text from leads;
reset role;

-- ── İz: her üyelik değişikliği events'te
insert into _b select 66, 'events: davet · kabul · iptal · çıkarma · patron değişimi izli',
  count(distinct type) = 5, string_agg(distinct type, ',')
  from events where owner_id = pg_temp.u('A')
   and type in ('uyelik.davet', 'uyelik.kabul', 'uyelik.davet_iptal', 'uyelik.cikarildi', 'uyelik.patron_degisti');

-- ── Geriye uyum: göçten önce var olan işletmeler (koşucu 0098'den hemen önce ekler)
insert into _b select 67, 'göç öncesi işletme: hesaplı olana 1 patron üyeliği, hesapsıza 0',
  (select count(*) from isletme_uyeleri where owner_id = '00000000-0000-4000-8000-000000009810'
     and kullanici_id = '00000000-0000-4000-8000-000000009811' and rol = 'patron' and durum = 'aktif') = 1
  and (select count(*) from isletme_uyeleri where owner_id = '00000000-0000-4000-8000-000000009820') = 0,
  (select count(*)::text from isletme_uyeleri where owner_id in ('00000000-0000-4000-8000-000000009810', '00000000-0000-4000-8000-000000009820'));

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 67 then
    raise exception '0098 ❌ işletme üyeliği sınaması: % kırmızı / % (beklenen 67)', v_kir, v_top;
  end if;
  raise notice '0098 ✅ işletme üyeliği sınaması % / % (çalışan başka işletmeyi okumaz · patron yetkisi almaz · davetsiz girmez · rolsüz yönetici listesini görmez · anon 0)', v_top - v_kir, v_top;
end $$;
rollback;
