-- P4-06 sınaması · yerel PG16: shim + origin/main göçleri + P3-09 profiles.sql + p4-06 taslağı · BEGIN…ROLLBACK
-- Koşu: psql -d <db> -v profiles=<P3-09 profiles.sql yolu> -f p4-06_sinama.sql
\set ON_ERROR_STOP 1
begin;
alter table auth.users add column if not exists raw_user_meta_data jsonb default '{}'::jsonb;  -- shim'de yok, Supabase'te var
-- Supabase storage.objects'te RLS açıktır ve roller tabloya erişir; shim bunu taklit etmez.
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update on storage.objects to anon, authenticated;
grant execute on all functions in schema storage to anon, authenticated;
\i :profiles
\i p4-06_teshis_randevu_crm.sql

create temp table sonuc (no int, ad text, gecti boolean, ayrinti text);
grant all on sonuc to anon, authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000ad01', 'admin@recla.app'),
  ('00000000-0000-0000-0000-00000000a001', 'ali@ornek.com'),
  ('00000000-0000-0000-0000-00000000b002', 'berk@ornek.com');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values ('00000000-0000-0000-0000-00000000ad01', 'admin@recla.app', 'sinama');

-- ADMIN oturumu: CRUD (A169)
set role authenticated; set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000ad01';
insert into sonuc select 1, 'rol admin', public.benim_rolum() = 'admin', public.benim_rolum();
insert into teshis_seans_turleri (id, ad, sure_dk) values ('00000000-0000-0000-0000-0000000005e1', 'Müşteri kaçağı teşhisi', 15);
insert into teshis_slotlari (id, seans_turu_id, baslangic, bitis, kapasite) values
  ('00000000-0000-0000-0000-00000000510a', '00000000-0000-0000-0000-0000000005e1', now() + interval '1 day', now() + interval '1 day 15 min', 1),
  ('00000000-0000-0000-0000-00000000510b', '00000000-0000-0000-0000-0000000005e1', now() + interval '2 day', now() + interval '2 day 15 min', 2);
update teshis_slotlari set kapasite = 2 where id = '00000000-0000-0000-0000-00000000510b';
insert into sonuc select 2, 'admin oluştur/güncelle', count(*) = 2, count(*)::text from teshis_slotlari;
-- geçmiş yuva (admin servis yoluyla eklenir, RPC reddetmeli)
reset role; insert into teshis_slotlari (id, seans_turu_id, baslangic, bitis) values
  ('00000000-0000-0000-0000-00000000510c', '00000000-0000-0000-0000-0000000005e1', now() - interval '1 hour', now() - interval '45 min');

-- KULLANICI ali
set role authenticated; set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000a001';
insert into sonuc select 3, 'rol user', public.benim_rolum() = 'user', public.benim_rolum();
insert into sonuc select 4, 'user geleceği görür, geçmişi görmez', count(*) = 2, count(*)::text from teshis_slotlari;
select public.randevu_al('00000000-0000-0000-0000-00000000510a', 'Ali Yılmaz', 'Ali@Ornek.com', '0532 000 00 00') \gset r_
insert into sonuc select 5, 'randevu alındı (e-posta küçük harf)', count(*) = 1, max(eposta) from teshis_randevulari where eposta = 'ali@ornek.com';
insert into sonuc select 6, 'kalan yer 1→0', kalan_yer = 0, kalan_yer::text from teshis_slot_doluluk where slot_id = '00000000-0000-0000-0000-00000000510a';
do $$ begin
  begin perform public.randevu_al('00000000-0000-0000-0000-00000000510c', 'Ali', 'ali@ornek.com'); insert into sonuc values (7,'geçmiş yuva RET',false,'aldı');
  exception when others then insert into sonuc values (7, 'geçmiş yuva RET', sqlerrm like '%geçmiş%' or sqlerrm like '%yok%', sqlerrm); end;
  begin insert into teshis_slotlari (seans_turu_id, baslangic, bitis) values ('00000000-0000-0000-0000-0000000005e1', now()+interval '3 day', now()+interval '3 day 15 min');
        insert into sonuc values (8,'user yuva ekleyemez',false,'ekledi');
  exception when insufficient_privilege then insert into sonuc values (8,'user yuva ekleyemez',true,sqlstate); end;
  begin insert into teshis_randevulari (slot_id, ad, eposta) values ('00000000-0000-0000-0000-00000000510b','x','x@y.co');
        insert into sonuc values (9,'doğrudan randevu INSERT RET',false,'yazdı');
  exception when insufficient_privilege then insert into sonuc values (9,'doğrudan randevu INSERT RET',true,sqlstate); end;
end $$;

-- KULLANICI berk: dolu yuva + başkasının randevusu
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000b002';
do $$ begin
  begin perform public.randevu_al('00000000-0000-0000-0000-00000000510a', 'Berk', 'berk@ornek.com'); insert into sonuc values (10,'dolu yuva RET',false,'aldı');
  exception when others then insert into sonuc values (10,'dolu yuva RET', sqlerrm like '%dolu%', sqlerrm); end;
end $$;
insert into sonuc select 11, 'başkasının randevusunu görmez', count(*) = 0, count(*)::text from teshis_randevulari;
select public.randevu_al('00000000-0000-0000-0000-00000000510b', 'Berk', 'berk@ornek.com') \gset r2_
do $$ begin
  begin perform public.randevu_al('00000000-0000-0000-0000-00000000510b', 'Berk', 'BERK@ornek.com'); insert into sonuc values (12,'aynı yuvaya aynı e-posta RET',false,'aldı');
  exception when unique_violation then insert into sonuc values (12,'aynı yuvaya aynı e-posta RET',true,sqlstate); end;
end $$;

-- Profil resmi bucket (A175)
insert into storage.objects (bucket_id, name) values ('profil-resimleri', '00000000-0000-0000-0000-00000000b002/foto.png');
do $$ begin
  begin insert into storage.objects (bucket_id, name) values ('profil-resimleri', '00000000-0000-0000-0000-00000000a001/foto.png');
        insert into sonuc values (13,'başkasının klasörüne yükleme RET',false,'yükledi');
  exception when insufficient_privilege then insert into sonuc values (13,'başkasının klasörüne yükleme RET',true,sqlstate); end;
end $$;
update public.profiles set resim_yolu = '00000000-0000-0000-0000-00000000b002/foto.png';
insert into sonuc select 14, 'profil resim_yolu güncellendi', resim_yolu is not null, resim_yolu from public.profiles;
reset role;

-- ANON
set role anon; set request.jwt.claim.role = 'anon'; reset request.jwt.claim.sub;
do $$ begin
  begin perform 1 from teshis_slotlari; insert into sonuc values (15,'anon tablo RET',false,'okudu');
  exception when insufficient_privilege then insert into sonuc values (15,'anon tablo RET',true,sqlstate); end;
  begin perform public.randevu_al('00000000-0000-0000-0000-00000000510b','A','a@b.co'); insert into sonuc values (16,'anon RPC RET',false,'aldı');
  exception when insufficient_privilege then insert into sonuc values (16,'anon RPC RET',true,sqlstate); end;
end $$;
insert into storage.objects (bucket_id, name) select 'recla-gorseller', 'x.png' where false; -- yükleme yok
reset role;
insert into storage.objects (bucket_id, name) values ('recla-gorseller', 'logo.png'), ('profil-resimleri', '00000000-0000-0000-0000-00000000a001/gizli.png');
set role anon;
insert into sonuc select 17, 'anon public bucket okur, özel bucket okumaz',
  count(*) filter (where bucket_id='recla-gorseller') = 1 and count(*) filter (where bucket_id='profil-resimleri') = 0, count(*)::text from storage.objects;
reset role;

-- KIRMIZI ÖRNEK: kilit/kapasite denetimi kaldırılmış RPC dolu yuvaya yazar → sınama gerçekten ölçüyor
create or replace function pg_temp.randevu_al_kirmizi(p_slot uuid) returns void language sql as $$
  insert into public.teshis_randevulari (slot_id, ad, eposta) values (p_slot, 'Kırmızı', 'kirmizi@ornek.com') $$;
select pg_temp.randevu_al_kirmizi('00000000-0000-0000-0000-00000000510a');
insert into sonuc select 18, 'KIRMIZI: denetimsiz yol kapasiteyi aşar (kalan < 0)', kalan_yer < 0, kalan_yer::text
  from teshis_slot_doluluk where slot_id = '00000000-0000-0000-0000-00000000510a';

-- Yapı yalnız ekler (A176): taslakta drop column / drop table yok
insert into sonuc values (19, 'taslak yalnız ekler (drop 0)', :'dropsayisi' = '0', :'dropsayisi');

select no, ad, case when gecti then 'GEÇTİ' else 'KALDI' end as hukum, ayrinti from sonuc order by no;
select count(*) filter (where gecti) || '/' || count(*) as toplam from sonuc;
rollback;
