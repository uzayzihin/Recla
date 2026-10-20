-- ============================================================================
-- 0108 · Parti onayı · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/parti_onay_sinama.py koşturur (calistir.sh). Kırmızı örnekler: onay kaydı yokken gönderim
-- izni 0 · metin onaydan sonra değişti → izin 0 (yeniden onay gerekir) · robot (service_role) onaylı satır
-- ekleyemez/değiştiremez/silemez · doğrudan SQL taklidi onaylayamaz · başka kiracı onaylayamaz · mühür
-- uyuşmazsa satır 0 · iptal/boş parti onaylanmaz. Yeşil: onay ekranı → kim · zaman · metin özeti → izin 1.
-- Roller onay_sistemi_sinama.sql gibi gerçekten değiştirilir (authenticator → JWT rolü).
-- ============================================================================
\set ON_ERROR_STOP on
begin;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator noinherit login;
  end if;
end $$;
grant anon, authenticated, service_role to authenticator;
create temp table _b (no int, ad text, gecti boolean, detay text);
grant all on _b to anon, authenticated, service_role;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000108a1', '__t0108_a@recla.invalid'),
  ('00000000-0000-4000-8000-0000000108b1', '__t0108_b@recla.invalid');
insert into owners (id, auth_user_id, business_name) values
  ('00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000000108a1', '__TEST__ 0108 A'),
  ('00000000-0000-4000-8000-00000108b0b0', '00000000-0000-4000-8000-0000000108b1', '__TEST__ 0108 B');
insert into leads (id, owner_id, business_name) values
  ('00000000-0000-4000-8000-0000010801e1', '00000000-0000-4000-8000-00000108a0a0', '__TEST__ lead 1'),
  ('00000000-0000-4000-8000-0000010801e2', '00000000-0000-4000-8000-00000108a0a0', '__TEST__ lead 2');
-- P1: iki iletili onay bekleyen parti · P2: onaysız parti · P3: iptal · P4: boş
insert into batches (id, owner_id, name, status) values
  ('00000000-0000-4000-8000-000001080b01', '00000000-0000-4000-8000-00000108a0a0', 'P1', 'awaiting_approval'),
  ('00000000-0000-4000-8000-000001080b02', '00000000-0000-4000-8000-00000108a0a0', 'P2', 'awaiting_approval'),
  ('00000000-0000-4000-8000-000001080b03', '00000000-0000-4000-8000-00000108a0a0', 'P3', 'cancelled'),
  ('00000000-0000-4000-8000-000001080b04', '00000000-0000-4000-8000-00000108a0a0', 'P4', 'awaiting_approval'),
  ('00000000-0000-4000-8000-000001080b05', '00000000-0000-4000-8000-00000108a0a0', 'P5', 'awaiting_approval')
  on conflict do nothing;
insert into messages (id, owner_id, lead_id, batch_id, direction, content, status) values
  ('00000000-0000-4000-8000-000001080c01', '00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e1',
   '00000000-0000-4000-8000-000001080b01', 'out', 'Subject: Örnek\n\nMerhaba 1', 'drafted'),
  ('00000000-0000-4000-8000-000001080c02', '00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e2',
   '00000000-0000-4000-8000-000001080b01', 'out', 'Subject: Örnek\n\nMerhaba 2', 'drafted'),
  ('00000000-0000-4000-8000-000001080c03', '00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e1',
   '00000000-0000-4000-8000-000001080b02', 'out', 'Subject: Onaysız\n\nMerhaba', 'drafted'),
  ('00000000-0000-4000-8000-000001080c04', '00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e1',
   '00000000-0000-4000-8000-000001080b03', 'out', 'Subject: İptal\n\nMerhaba', 'drafted'),
  ('00000000-0000-4000-8000-000001080c05', '00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e1',
   '00000000-0000-4000-8000-000001080b05', 'out', 'Subject: Bekleyen\n\nMerhaba', 'drafted');

-- ── Kırmızı · onay kaydı yokken gönderim izni 0 (service_role, gönderici) ──
set local session authorization authenticator; set local role service_role;
set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 1, 'onay kaydı yok → izin 0', not t.izin and t.sebep = 'onay_kaydi_yok', t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
do $$ begin  -- robot onaylı parti satırı ekleyemez (sahibin kimliğini yazsa da)
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, status, decided_by, decided_at, content_hash)
  values ('00000000-0000-4000-8000-00000108a0a0', 'message_batch', 'batches', '00000000-0000-4000-8000-000001080b01',
          'robot', 'approved', '00000000-0000-4000-8000-0000000108a1', now(),
          parti_metin_ozeti('00000000-0000-4000-8000-000001080b01'));
  insert into _b values (2, 'robot onaylı parti satırı ekleyemez', false, 'insert geçti');
exception when raise_exception then insert into _b values (2, 'robot onaylı parti satırı ekleyemez', true, sqlerrm);
end $$;
insert into _b select 3, 'robot ekleme denemesinden sonra izin hâlâ 0', not t.izin, t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
reset role; reset session authorization;

-- ── Yetkiler ──
set local session authorization authenticator; set local role anon;
set local request.jwt.claim.role = 'anon'; set local request.jwt.claim.sub = '';
do $$ begin
  perform parti_onay_ver('00000000-0000-4000-8000-000001080b01');
  insert into _b values (4, 'anon parti_onay_ver çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (4, 'anon parti_onay_ver çağıramaz', true, sqlerrm);
end $$;
reset role; reset session authorization;
set local session authorization authenticator; set local role authenticated;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000108a1';
do $$ begin
  perform * from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01');
  insert into _b values (5, 'kiracı parti_onay_gecerli çağıramaz', false, 'çağrı geçti');
exception when insufficient_privilege then insert into _b values (5, 'kiracı parti_onay_gecerli çağıramaz', true, sqlerrm);
end $$;
reset role; reset session authorization;

-- ── Başka kiracı onaylayamaz ──
set local session authorization authenticator; set local role authenticated;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000108b1';
insert into _b select 6, 'başka kiracının partisi bulunamadi', r = 'bulunamadi', r
  from parti_onay_ver('00000000-0000-4000-8000-000001080b01') r;
reset role; reset session authorization;

-- ── Doğrudan SQL taklidi (session_user ≠ authenticator) onaylayamaz ──
set local role authenticated;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000108a1';
do $$ begin
  perform parti_onay_ver('00000000-0000-4000-8000-000001080b01');
  insert into _b values (7, 'doğrudan SQL taklidi onaylayamaz', false, 'çağrı geçti');
exception when raise_exception then insert into _b values (7, 'doğrudan SQL taklidi onaylayamaz', true, sqlerrm);
end $$;
reset role;

-- ── Sahip: mühür uyuşmazsa satır 0; iptal ve boş parti onaylanmaz; doğru onay ──
set local session authorization authenticator; set local role authenticated;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000108a1';
insert into _b select 8, 'mühür uyuşmazsa muhur_uyusmuyor', r = 'muhur_uyusmuyor', r
  from parti_onay_ver('00000000-0000-4000-8000-000001080b01', repeat('0', 64)) r;
insert into _b select 9, 'iptal parti onaylanmaz', r = 'iptal', r from parti_onay_ver('00000000-0000-4000-8000-000001080b03') r;
insert into _b select 10, 'boş parti onaylanmaz', r = 'bos_parti', r from parti_onay_ver('00000000-0000-4000-8000-000001080b04') r;
do $$ begin  -- kiracı approvals'a doğrudan yazamaz
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, status, decided_by, decided_at, content_hash)
  values ('00000000-0000-4000-8000-00000108a0a0', 'message_batch', 'batches', '00000000-0000-4000-8000-000001080b02',
          'elle', 'approved', '00000000-0000-4000-8000-0000000108a1', now(), 'x');
  insert into _b values (11, 'kiracı approvals''a doğrudan yazamaz', false, 'insert geçti');
exception when insufficient_privilege or raise_exception then
  insert into _b values (11, 'kiracı approvals''a doğrudan yazamaz', true, sqlerrm);
end $$;
insert into _b select 12, 'onay ekranı dokunuşu → onaylandi', r = 'onaylandi', r
  from parti_onay_ver('00000000-0000-4000-8000-000001080b01') r;
reset role; reset session authorization;

insert into _b select 13, 'mühür hatasından ve iptal/boştan satır doğmadı; P1 için tek onaylı satır',
  count(*) = 1, count(*)::text from approvals where subject_type = 'batches' and status = 'approved'
   and owner_id = '00000000-0000-4000-8000-00000108a0a0';
insert into _b select 14, 'onay kaydı: kim · ne zaman · metin özeti',
  a.decided_by = '00000000-0000-4000-8000-0000000108a1' and a.decided_at is not null
  and a.content_hash = parti_metin_ozeti('00000000-0000-4000-8000-000001080b01') and length(a.content_hash) = 64,
  coalesce(a.content_hash, 'yok')
  from approvals a where a.subject_type = 'batches' and a.subject_id = '00000000-0000-4000-8000-000001080b01';
insert into _b select 15, 'karar izi events''te', count(*) = 1, count(*)::text
  from events e join approvals a on a.id = e.ref_id
 where e.type = 'approval.decided' and a.subject_id = '00000000-0000-4000-8000-000001080b01';

-- ── Gönderici: onaylı aynı metin → izin 1; durum değişimi metni değiştirmez ──
set local session authorization authenticator; set local role service_role;
set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 16, 'YEŞİL onaylı + aynı metin → izin 1', t.izin, t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
update messages set status = 'sent' where id = '00000000-0000-4000-8000-000001080c01';
insert into _b select 17, 'gönderim (durum) metin özetini değiştirmez → izin 1', t.izin, t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
insert into _b select 18, 'onaysız P2 → izin 0', not t.izin and t.sebep = 'onay_kaydi_yok', t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b02') t;
-- Kırmızı · metin onaydan sonra değişti
update messages set content = 'Subject: Örnek\n\nMerhaba 2 — sonradan değişti' where id = '00000000-0000-4000-8000-000001080c02';
insert into _b select 19, 'KIRMIZI metin onaydan sonra değişti → izin 0', not t.izin and t.sebep = 'metin_degisti', t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
-- Kırmızı · onaya yeni ileti eklendi
update messages set content = 'Subject: Örnek\n\nMerhaba 2' where id = '00000000-0000-4000-8000-000001080c02';
insert into messages (owner_id, lead_id, batch_id, direction, content, status) values
  ('00000000-0000-4000-8000-00000108a0a0', '00000000-0000-4000-8000-0000010801e2', '00000000-0000-4000-8000-000001080b01',
   'out', 'Subject: Eklenen\n\nOnaysız ek', 'drafted');
insert into _b select 20, 'KIRMIZI onaydan sonra partiye ileti eklendi → izin 0', not t.izin and t.sebep = 'metin_degisti', t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
do $$ begin
  update approvals set content_hash = parti_metin_ozeti('00000000-0000-4000-8000-000001080b01')
   where subject_type = 'batches' and subject_id = '00000000-0000-4000-8000-000001080b01';
  insert into _b values (21, 'robot onay satırının özetini güncelleyemez', false, 'update geçti');
exception when raise_exception then insert into _b values (21, 'robot onay satırının özetini güncelleyemez', true, sqlerrm);
end $$;
do $$ begin
  delete from approvals where subject_type = 'batches' and subject_id = '00000000-0000-4000-8000-000001080b01';
  insert into _b values (22, 'parti onayı silinmez', false, 'delete geçti');
exception when raise_exception then insert into _b values (22, 'parti onayı silinmez', true, sqlerrm);
end $$;
reset role; reset session authorization;

-- ── Yeniden onay: değişen metin sahibin yeni dokunuşuyla geçer ──
set local session authorization authenticator; set local role authenticated;
set local request.jwt.claim.role = 'authenticated'; set local request.jwt.claim.sub = '00000000-0000-4000-8000-0000000108a1';
insert into _b select 23, 'yeniden onay → onaylandi', r = 'onaylandi', r from parti_onay_ver('00000000-0000-4000-8000-000001080b01') r;
reset role; reset session authorization;
set local session authorization authenticator; set local role service_role;
set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into _b select 24, 'yeniden onaydan sonra izin 1 (en son onay sayılır)', t.izin, t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b01') t;
reset role; reset session authorization;
-- ── B2 (denetçi #205) · KIRMIZI: onaylı OLMAYAN satır doğru özetle de izin vermez ──
-- Tetikleyici bekleyen (pending) parti satırını robota açık bırakır (0048 biçimi); kapı durumu ayrıca sınamalı.
set local session authorization authenticator; set local role service_role;
set local request.jwt.claim.role = 'service_role'; set local request.jwt.claim.sub = '';
insert into approvals (owner_id, kind, subject_type, subject_id, summary, status, content_hash)
values ('00000000-0000-4000-8000-00000108a0a0', 'message_batch', 'batches', '00000000-0000-4000-8000-000001080b05',
        'robot bekleyen', 'pending', parti_metin_ozeti('00000000-0000-4000-8000-000001080b05'));
insert into _b select 26, 'B2 KIRMIZI bekleyen satır + doğru metin özeti → izin 0',
  not t.izin and t.sebep = 'onaylanmadi_pending', t.sebep
  from parti_onay_gecerli('00000000-0000-4000-8000-000001080b05') t;
insert into _b select 27, 'B2 bekleyen satırın özeti gerçekten doğru (kırmızı örnek yalnız durumla ayrılır)',
  a.content_hash = parti_metin_ozeti('00000000-0000-4000-8000-000001080b05'), a.status
  from approvals a where a.subject_id = '00000000-0000-4000-8000-000001080b05';
reset role; reset session authorization;

insert into _b select 25, 'red izleri events''te (consume_denied ≥ 3)', count(*) >= 3, count(*)::text
  from events where type = 'approval.consume_denied' and owner_id = '00000000-0000-4000-8000-00000108a0a0';

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 27 then
    raise exception '0108 ❌ parti onayı sınaması: % / % kırmızı', v_kir, v_top;
  end if;
  raise notice '0108 ✅ parti onayı sınaması % / % (onay kaydı yok 0 · metin değişti 0 · ileti eklendi 0 · robot onaylayamaz · doğrudan SQL taklidi 0 · başka kiracı 0 · onaylı aynı metin 1)', v_top - v_kir, v_top;
end $$;
rollback;
