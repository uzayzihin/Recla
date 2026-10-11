-- P4-07 · A181 test tohumu (rol 'user' test kullanıcıları + kategori + seans + sahte randevu) + ek şema sınaması
-- YEREL PG16 · kalıcı (panel veri.json bu veritabanından basılır) · canlı 0. Kişiler kurgusal, e-postalar .test alan adında.
-- Koşu: psql -d p407 -v profiles=<P3-09 profiles.sql> -f p4-07_tohum_ve_sinama.sql
\set ON_ERROR_STOP 1
alter table auth.users add column if not exists raw_user_meta_data jsonb default '{}'::jsonb;
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update on storage.objects to anon, authenticated;
\i :profiles
\i p4-06_teshis_randevu_crm.sql
\i p4-07_panel_ek.sql

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000ad01', 'yonetici@recla.test', '{"full_name":"Test Yönetici"}'),
  ('00000000-0000-0000-0000-00000000c001', 'deniz@ornek.test',   '{"full_name":"Deniz Test"}'),
  ('00000000-0000-0000-0000-00000000c002', 'ece@ornek.test',     '{"full_name":"Ece Test"}'),
  ('00000000-0000-0000-0000-00000000c003', 'mert@ornek.test',    '{"full_name":"Mert Test"}');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values ('00000000-0000-0000-0000-00000000ad01', 'yonetici@recla.test', 'p4-07 tohum');

insert into teshis_kategorileri (id, ad, sira) values
  ('00000000-0000-0000-0000-0000000ca701', 'Teşhis', 1), ('00000000-0000-0000-0000-0000000ca702', 'Takip', 2);
insert into teshis_seans_turleri (id, ad, sure_dk, kategori_id, varsayilan_kapasite, varsayilan_aciklama, taban_fiyat_try) values
  ('00000000-0000-0000-0000-0000000005e1', 'Müşteri kaçağı teşhisi', 15, '00000000-0000-0000-0000-0000000ca701', 1, '████', 0),
  ('00000000-0000-0000-0000-0000000005e2', 'Kurulum görüşmesi',      45, '00000000-0000-0000-0000-0000000ca702', 2, '████', 1500);

-- Yönetici oturumuyla tekrarlayan yuva + çakışma
set role authenticated; set request.jwt.claim.role = 'authenticated';
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000ad01';
create temp table sonuc (no int, ad text, gecti boolean, ayrinti text);
grant all on sonuc to anon, authenticated;
insert into sonuc select 1, 'tekrarla 6 hafta (çakışma 0)', olusan = 6 and cakisan = 0, olusan||'/'||cakisan
  from slot_tekrarla('00000000-0000-0000-0000-0000000005e1', date_trunc('day', now()) + interval '1 day 10 hours', 6);
insert into sonuc select 2, 'aynı saate tekrar → 6 çakışma', olusan = 0 and cakisan = 6, olusan||'/'||cakisan
  from slot_tekrarla('00000000-0000-0000-0000-0000000005e2', date_trunc('day', now()) + interval '1 day 10 hours', 6);
insert into sonuc select 3, 'kurulum 4 hafta', olusan = 4, olusan||'/'||cakisan
  from slot_tekrarla('00000000-0000-0000-0000-0000000005e2', date_trunc('day', now()) + interval '2 day 14 hours', 4);

-- Kullanıcılar randevu alır (randevu_al tek yol)
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000c001';
select randevu_al((select id from teshis_slotlari where seans_turu_id='00000000-0000-0000-0000-0000000005e1' order by baslangic limit 1), 'Deniz Test', 'deniz@ornek.test') is not null as ok \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000c002';
select randevu_al((select id from teshis_slotlari where seans_turu_id='00000000-0000-0000-0000-0000000005e2' order by baslangic limit 1), 'Ece Test', 'ece@ornek.test') is not null as ok \gset
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000c003';
select randevu_al((select id from teshis_slotlari where seans_turu_id='00000000-0000-0000-0000-0000000005e1' order by baslangic offset 1 limit 1), 'Mert Test', 'mert@ornek.test') is not null as ok \gset
select randevu_al((select id from teshis_slotlari where seans_turu_id='00000000-0000-0000-0000-0000000005e2' order by baslangic limit 1), 'Mert Test', 'mert@ornek.test') is not null as ok \gset
reset role;
-- Geçmiş bir kurulum görüşmesi 'geldi' (gelir kartı) + bir iptal + CRM aşamaları (yönetici güncellemesi yerine servis yolu)
insert into teshis_slotlari (id, seans_turu_id, baslangic, bitis, kapasite) values
  ('00000000-0000-0000-0000-00000000510f', '00000000-0000-0000-0000-0000000005e2', now() - interval '3 day', now() - interval '3 day' + interval '45 min', 2);
insert into teshis_randevulari (slot_id, kaynak, kullanici_id, ad, eposta, durum, crm_asama) values
  ('00000000-0000-0000-0000-00000000510f', 'recla', '00000000-0000-0000-0000-00000000c002', 'Ece Test', 'ece@ornek.test', 'geldi', 'teklif');
insert into teshis_randevulari (kaynak, dis_kimlik, ad, eposta, durum, crm_asama) values
  ('cal', 'cal-test-001', 'Takvimden Test', 'takvim@ornek.test', 'alindi', 'talep'),
  ('cal', 'cal-test-002', 'İptal Test', 'iptal@ornek.test', 'iptal', 'arandi');
update teshis_randevulari set crm_asama = 'gorusme' where eposta = 'mert@ornek.test';

-- Sınama: özet kartları (yönetici), açık takvim (anon), RET'ler
set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000ad01';
insert into sonuc select 4, 'özet: gelir 1500 · bekleyen 5', liste_geliri_try = 1500 and bekleyen = 5, liste_geliri_try||' · '||bekleyen||' · '||aktif_seans from panel_ozet();
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000c001';
do $$ begin
  begin perform slot_tekrarla('00000000-0000-0000-0000-0000000005e1', now() + interval '60 day', 1); insert into sonuc values (5,'user tekrarla RET',false,'oluşturdu');
  exception when insufficient_privilege then insert into sonuc values (5,'user tekrarla RET',true,sqlstate); end;
end $$;
insert into sonuc select 6, 'user özet görmez (0 satır değer)', bekleyen = 0, bekleyen::text from panel_ozet();
reset role;
set role anon; set request.jwt.claim.role = 'anon'; reset request.jwt.claim.sub;
insert into sonuc select 7, 'anon açık takvimi okur', count(*) >= 9, count(*)::text from teshis_acik_takvim;
do $$ begin
  begin perform 1 from teshis_randevulari; insert into sonuc values (8,'anon randevu tablosu RET',false,'okudu');
  exception when insufficient_privilege then insert into sonuc values (8,'anon randevu tablosu RET',true,sqlstate); end;
end $$;
reset role; reset request.jwt.claim.role;
-- KIRMIZI: çakışma denetimi olmayan elle ekleme aynı aralığa ikinci yuva koyar → denetim gerçekten ölçüyor
insert into teshis_slotlari (seans_turu_id, baslangic, bitis) select seans_turu_id, baslangic, bitis from teshis_slotlari where seans_turu_id='00000000-0000-0000-0000-0000000005e1' order by baslangic limit 1;
insert into sonuc select 9, 'KIRMIZI: denetimsiz ekleme çakışma üretir', count(*) > 0, count(*)::text
  from teshis_slotlari a join teshis_slotlari b on a.id < b.id and not a.iptal and not b.iptal and a.baslangic < b.bitis and a.bitis > b.baslangic;
update teshis_slotlari set iptal = true where id = (select a.id from teshis_slotlari a where exists (select 1 from teshis_slotlari b where b.id < a.id and b.baslangic = a.baslangic and b.seans_turu_id = a.seans_turu_id) limit 1); -- kırmızı yuva iptal (silme yok)

select no, ad, case when gecti then 'GEÇTİ' else 'KALDI' end hukum, ayrinti from sonuc order by no;
select count(*) filter (where gecti) || '/' || count(*) as toplam from sonuc;
