-- ============================================================================
-- 0098 · İşletme üyeliği · patron · çalışan · PCS yönetici + davet + üyeliğe bağlı RLS
-- ============================================================================
-- TASLAK · CANLIYA UYGULANMADI. Canlı veritabanına eklenmesi kullanıcının "evet" sözünü bekler
-- (plan-anlik/20261005-APP-YAPIM-PLANI-SONUC.md §6 U2). Numara: main son 0095; 0090 PR #118'de,
-- 0094-0097 taslaklarda (20261002-SUPABASE-RLS · 20261003-NABIZ-SAKLAMA) → 0098. Birleşme anında
-- yeniden sayılır.
--
-- Kullanıcı (31-RECLA-NEDIR, 5 Eki): /app'i "patronlar ve çalışanları" kendi işletmeleri için kullanır.
-- Bugün (0001:12) bir işletmeye tek giriş hesabı bağlanır (owners.auth_user_id unique); çalışan yok.
--
-- Ders (ham kaynak, Masters/ai-automation/…):
--  · mBKmbAf3 Logistics - PWA & Driver App ASR:8-11 "establish separate roles for human agents and
--    drivers … the two user types need completely different interfaces and permission levels."
--    · ASR:125-126 "one as a master admin and one as a driver."
--  · sfPMDbIt Logistics - Operator Dashboard ASR:107-108 "multi-tenant SaaS product where each taxi or
--    logistic company gets its own organization and dashboard" · ASR:70-72 RLS politikası yazılır,
--    tablo tablo doğrulanır.
--  · 01M0DG03 Copy Any SaaS - Notion ASR:13 "you can invite members to the organization and workspace"
--  · zioVy0ty Auth Login Roles ASR:20-21 "first set up all of the tables and authentication that we
--    need … and test those" → bu göç yalnız tablo + yetki; ekran prototipte (D1 ikinci yarı).
--
-- Kararlar:
--  · Patron = owners.auth_user_id (bugünkü tek hesap). Üyelikteki 'patron' satırı onun aynasıdır:
--    owners tetikleyicisi yazar, işletme başına tek etkin patron (benzersiz dizin), owners'la
--    uyuşmayan patron satırı service_role'dan da RET. Davet yalnız 'calisan' üretir → çalışan
--    hiçbir yoldan patron olamaz.
--  · current_owner_id() DEĞİŞMEZ ve patronundur. Onu çağıran security definer fonksiyonlar
--    (onay_karar · onay_ayari_yaz · iys_muafiyet_ac/kapat · push_abone_ol/sil · rc_cizelge_sahibi)
--    böylece çalışana kapalı kalır. [TÜRETİLDİ: current_owner_id'yi üyeliğe genişletmek bu
--    fonksiyonları çalışana açardı — 5 Eki ölçüm, plan-anlik/20261005-APP-D1-GOC-SONUC.md]
--  · Üyeye açılan politikalar uye_isletme_idleri() kullanır (16 politika, aşağıda adıyla). Kalanlar
--    patronda kalır: owners · channels (credentials) · chat_sessions/chat_messages (kullanıcı sütunu
--    yok) · push_abonelik (cihaz anahtarları) · upgrade_requests · wa_link_codes · wa_sessions ·
--    system_aliases · system_replies. Yeni göçlerin current_owner_id() politikaları da patronda
--    başlar (varsayılan kapalı).
--  · Doğrudan yazım 0: üç yeni tabloya authenticated/anon INSERT/UPDATE/DELETE yok; her değişiklik
--    security definer RPC ile, her biri events'e iz bırakır ("Log everything - every action
--    auditable", a0GjG6td kareler-ocr.jsonl:7568).
--  · Davet jetonu: 24 bayt rastgele, veritabanında yalnız sha256'sı; jeton bir kez döner, tek
--    kullanımlık, varsayılan 7 gün (en çok 14) [TÜRETİLDİ], davet e-postası ile giriş e-postası
--    aynı olmalı.
--  · PCS yönetici rolü tabloda (pcs_yoneticiler); satırı yalnız service_role/SQL yazar (kök anahtar).
--    Sunucudaki e-posta listesi (PR #131) bir sürüm yedek olarak kalır — bu göç onu değiştirmez.
--    Abonelik/ödeme tablosu D2'dedir; yönetici listesi burada ödeme sütunu taşımaz.
--  · Silme yok: çıkarılan üye 'cikarildi' olur, satır kalır; iptal edilen davet iptal_zamani alır.
-- ============================================================================

-- ── 1 · Tablolar ────────────────────────────────────────────────────────────
create table if not exists isletme_uyeleri (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references owners (id) on delete cascade,
  kullanici_id      uuid not null references auth.users (id) on delete cascade,
  rol               text not null check (rol in ('patron', 'calisan')),
  durum             text not null default 'aktif' check (durum in ('aktif', 'cikarildi')),
  eposta            text,
  davet_id          uuid,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  cikarilma_zamani  timestamptz,
  unique (owner_id, kullanici_id)
);
create unique index if not exists isletme_uyeleri_tek_patron
  on isletme_uyeleri (owner_id) where rol = 'patron' and durum = 'aktif';
create index if not exists isletme_uyeleri_kullanici_idx
  on isletme_uyeleri (kullanici_id) where durum = 'aktif';

create table if not exists isletme_davetleri (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners (id) on delete cascade,
  eposta        text not null check (eposta = lower(btrim(eposta)) and eposta ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  rol           text not null default 'calisan' check (rol = 'calisan'),
  jeton_ozet    text not null unique check (jeton_ozet ~ '^[0-9a-f]{64}$'),
  olusturan     uuid not null references auth.users (id),
  created_at    timestamptz not null default now(),
  son_kullanma  timestamptz not null,
  kabul_eden    uuid references auth.users (id),
  kabul_zamani  timestamptz,
  iptal_zamani  timestamptz,
  check (son_kullanma > created_at)
);
-- Aynı e-postaya tek açık davet (yenisi eskisini iptal eder).
create unique index if not exists isletme_davetleri_tek_acik
  on isletme_davetleri (owner_id, eposta) where kabul_zamani is null and iptal_zamani is null;

create table if not exists pcs_yoneticiler (
  kullanici_id  uuid primary key references auth.users (id) on delete cascade,
  eposta        text,
  aktif         boolean not null default true,
  ekleyen       text not null,
  not_metni     text,
  created_at    timestamptz not null default now()
);

-- ── 2 · Patron satırı owners'ın aynasıdır ───────────────────────────────────
create or replace function isletme_uyeleri_patron_koru() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if new.rol = 'patron' and new.durum = 'aktif'
     and not exists (select 1 from owners o where o.id = new.owner_id and o.auth_user_id = new.kullanici_id) then
    raise exception '0098: patron üyeliği yalnız işletmenin giriş hesabına (owners.auth_user_id) verilir'
      using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists isletme_uyeleri_patron_koru_trg on isletme_uyeleri;
create trigger isletme_uyeleri_patron_koru_trg
  before insert or update on isletme_uyeleri
  for each row execute function isletme_uyeleri_patron_koru();

create or replace function owners_patron_uyelik() returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'UPDATE' and old.auth_user_id is not null
     and old.auth_user_id is distinct from new.auth_user_id then
    update isletme_uyeleri set durum = 'cikarildi', cikarilma_zamani = now()
     where owner_id = new.id and kullanici_id = old.auth_user_id and rol = 'patron' and durum = 'aktif';
    perform log_event(new.id, 'uyelik.patron_degisti', null,
      jsonb_build_object('eski', old.auth_user_id, 'yeni', new.auth_user_id), 'system', 'warn');
  end if;
  if new.auth_user_id is not null then
    insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta)
    values (new.id, new.auth_user_id, 'patron', 'aktif',
            (select u.email from auth.users u where u.id = new.auth_user_id))
    on conflict (owner_id, kullanici_id) do update
      set rol = 'patron', durum = 'aktif', cikarilma_zamani = null;
  end if;
  return null;
end $$;
drop trigger if exists owners_patron_uyelik_trg on owners;
create trigger owners_patron_uyelik_trg
  after insert or update of auth_user_id on owners
  for each row execute function owners_patron_uyelik();

-- ── 3 · Geriye uyum: bugünkü her tek hesap → patron üyeliği ───────────────────
insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta)
select o.id, o.auth_user_id, 'patron', 'aktif', u.email
  from owners o join auth.users u on u.id = o.auth_user_id
 where o.auth_user_id is not null
on conflict (owner_id, kullanici_id) do nothing;

-- ── 4 · Okuyucu yardımcılar ─────────────────────────────────────────────────
-- Oturumdaki kullanıcının üyesi olduğu işletmeler (patron dahil). RLS politikalarının dayanağı.
create or replace function uye_isletme_idleri() returns setof uuid
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select m.owner_id from isletme_uyeleri m
   where m.kullanici_id = auth.uid() and m.durum = 'aktif'
  union
  select o.id from owners o where o.auth_user_id = auth.uid()
$$;

-- Oturumdaki kullanıcının bir işletmedeki rolü: patron · calisan · null (üye değil).
create or replace function isletme_rolu(p_owner_id uuid) returns text
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select case
    when exists (select 1 from owners o where o.id = p_owner_id and o.auth_user_id = auth.uid()) then 'patron'
    else (select m.rol from isletme_uyeleri m
           where m.owner_id = p_owner_id and m.kullanici_id = auth.uid() and m.durum = 'aktif')
  end
$$;

-- /app açılışı: hangi işletmelerde hangi rolle. Çalışan owners satırını okuyamaz; adı buradan alır.
create or replace function isletmelerim()
returns table (owner_id uuid, isletme_adi text, rol text)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select o.id, o.business_name, isletme_rolu(o.id)
    from owners o
   where o.id in (select uye_isletme_idleri())
   order by (isletme_rolu(o.id) = 'patron') desc, o.business_name
$$;

create or replace function pcs_yonetici_mi() returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select auth.uid() is not null
     and exists (select 1 from pcs_yoneticiler y where y.kullanici_id = auth.uid() and y.aktif)
$$;

-- ── 5 · Patronun RPC'leri ───────────────────────────────────────────────────
-- Davet: jeton BİR KEZ döner (veritabanında yalnız özeti). Aynı e-postaya açık davet varsa iptal edilir.
create or replace function isletme_davet_olustur(p_eposta text, p_gecerlilik interval default interval '7 days')
returns table (davet_id uuid, jeton text, son_kullanma timestamptz)
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_owner uuid := current_owner_id();
  v_eposta text := lower(btrim(coalesce(p_eposta, '')));
  v_jeton text;
  v_id uuid;
  v_son timestamptz;
begin
  if auth.uid() is null or v_owner is null then
    raise exception '0098: davet yalnız patron' using errcode = 'insufficient_privilege';
  end if;
  if v_eposta !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception '0098: geçersiz e-posta' using errcode = 'invalid_parameter_value';
  end if;
  if p_gecerlilik is null or p_gecerlilik < interval '1 hour' or p_gecerlilik > interval '14 days' then
    raise exception '0098: geçerlilik 1 saat ile 14 gün arası' using errcode = 'invalid_parameter_value';
  end if;
  if exists (select 1 from isletme_uyeleri m join auth.users u on u.id = m.kullanici_id
              where m.owner_id = v_owner and m.durum = 'aktif' and lower(u.email) = v_eposta) then
    raise exception '0098: bu e-posta zaten üye' using errcode = 'unique_violation';
  end if;
  update isletme_davetleri d set iptal_zamani = now()
   where d.owner_id = v_owner and d.eposta = v_eposta and d.kabul_zamani is null and d.iptal_zamani is null;
  v_jeton := encode(gen_random_bytes(24), 'hex');
  v_son := now() + p_gecerlilik;
  insert into isletme_davetleri (owner_id, eposta, rol, jeton_ozet, olusturan, son_kullanma)
  values (v_owner, v_eposta, 'calisan', encode(sha256(convert_to(v_jeton, 'UTF8')), 'hex'), auth.uid(), v_son)
  returning id into v_id;
  perform log_event(v_owner, 'uyelik.davet', v_id,
    jsonb_build_object('rol', 'calisan', 'son_kullanma', v_son), 'owner', 'info');
  return query select v_id, v_jeton, v_son;
end $$;

-- Dönüş: iptal · giris_yok · bulunamadi · kapanmis
create or replace function isletme_davet_iptal(p_davet_id uuid) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r isletme_davetleri%rowtype;
begin
  if auth.uid() is null or v_owner is null then return 'giris_yok'; end if;
  select * into r from isletme_davetleri where id = p_davet_id and owner_id = v_owner for update;
  if not found then return 'bulunamadi'; end if;
  if r.kabul_zamani is not null or r.iptal_zamani is not null then return 'kapanmis'; end if;
  update isletme_davetleri set iptal_zamani = now() where id = r.id;
  perform log_event(v_owner, 'uyelik.davet_iptal', r.id, '{}'::jsonb, 'owner', 'info');
  return 'iptal';
end $$;

-- Dönüş: cikarildi · giris_yok · bulunamadi · patron_cikarilamaz
create or replace function isletme_uye_cikar(p_kullanici_id uuid) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r isletme_uyeleri%rowtype;
begin
  if auth.uid() is null or v_owner is null then return 'giris_yok'; end if;
  select * into r from isletme_uyeleri
   where owner_id = v_owner and kullanici_id = p_kullanici_id and durum = 'aktif' for update;
  if not found then return 'bulunamadi'; end if;
  if r.rol = 'patron' then return 'patron_cikarilamaz'; end if;
  update isletme_uyeleri set durum = 'cikarildi', cikarilma_zamani = now() where id = r.id;
  perform log_event(v_owner, 'uyelik.cikarildi', r.id, jsonb_build_object('kullanici', p_kullanici_id), 'owner', 'info');
  return 'cikarildi';
end $$;

-- ── 6 · Davetlinin RPC'si ───────────────────────────────────────────────────
-- Dönüş: kabul · giris_yok · jeton_gecersiz · kullanilmis · iptal_edilmis · suresi_doldu ·
-- eposta_uyusmuyor · zaten_patron
create or replace function isletme_davet_kabul(p_jeton text) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_eposta text;
  r isletme_davetleri%rowtype;
begin
  if v_uid is null then return 'giris_yok'; end if;
  select * into r from isletme_davetleri
   where jeton_ozet = encode(sha256(convert_to(coalesce(p_jeton, ''), 'UTF8')), 'hex') for update;
  if not found then return 'jeton_gecersiz'; end if;
  if r.kabul_zamani is not null then return 'kullanilmis'; end if;
  if r.iptal_zamani is not null then return 'iptal_edilmis'; end if;
  if r.son_kullanma <= now() then return 'suresi_doldu'; end if;
  select lower(u.email) into v_eposta from auth.users u where u.id = v_uid;
  if v_eposta is distinct from r.eposta then
    perform log_event(r.owner_id, 'uyelik.davet_eposta_uyusmuyor', r.id, '{}'::jsonb, 'system', 'warn');
    return 'eposta_uyusmuyor';
  end if;
  if exists (select 1 from owners o where o.id = r.owner_id and o.auth_user_id = v_uid) then
    return 'zaten_patron';
  end if;
  update isletme_davetleri set kabul_eden = v_uid, kabul_zamani = now() where id = r.id;
  insert into isletme_uyeleri (owner_id, kullanici_id, rol, durum, eposta, davet_id)
  values (r.owner_id, v_uid, 'calisan', 'aktif', v_eposta, r.id)
  on conflict (owner_id, kullanici_id) do update
    set rol = 'calisan', durum = 'aktif', cikarilma_zamani = null, davet_id = excluded.davet_id;
  perform log_event(r.owner_id, 'uyelik.kabul', r.id, jsonb_build_object('kullanici', v_uid, 'rol', 'calisan'), 'owner', 'info');
  return 'kabul';
end $$;

-- ── 7 · PCS yöneticisinin RPC'si (ödeme sütunu yok; abonelik D2'de) ──────────
create or replace function pcs_isletme_listesi()
returns table (owner_id uuid, isletme_adi text, patron_sayisi int, calisan_sayisi int,
               acik_davet int, created_at timestamptz)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if not pcs_yonetici_mi() then
    raise exception '0098: yalnız PCS yöneticisi' using errcode = 'insufficient_privilege';
  end if;
  return query
  select o.id, o.business_name,
         (select count(*)::int from isletme_uyeleri m where m.owner_id = o.id and m.durum = 'aktif' and m.rol = 'patron'),
         (select count(*)::int from isletme_uyeleri m where m.owner_id = o.id and m.durum = 'aktif' and m.rol = 'calisan'),
         (select count(*)::int from isletme_davetleri d where d.owner_id = o.id
            and d.kabul_zamani is null and d.iptal_zamani is null and d.son_kullanma > now()),
         o.created_at
    from owners o
   order by o.created_at;
end $$;

-- ── 8 · Yetkiler + RLS (yeni tablolar) ──────────────────────────────────────
alter table isletme_uyeleri   enable row level security;
alter table isletme_davetleri enable row level security;
alter table pcs_yoneticiler   enable row level security;

revoke all on isletme_uyeleri, isletme_davetleri, pcs_yoneticiler from public, anon, authenticated;
grant all on isletme_uyeleri, isletme_davetleri, pcs_yoneticiler to service_role;
grant select on isletme_uyeleri to authenticated;
-- jeton_ozet sütunu verilmez
grant select (id, owner_id, eposta, rol, olusturan, created_at, son_kullanma, kabul_eden, kabul_zamani, iptal_zamani)
  on isletme_davetleri to authenticated;

drop policy if exists isletme_uyeleri_oku on isletme_uyeleri;
create policy isletme_uyeleri_oku on isletme_uyeleri
  for select to authenticated
  using (kullanici_id = auth.uid() or owner_id = current_owner_id());

drop policy if exists isletme_davetleri_patron_oku on isletme_davetleri;
create policy isletme_davetleri_patron_oku on isletme_davetleri
  for select to authenticated
  using (owner_id = current_owner_id());
-- pcs_yoneticiler: politika yok → authenticated/anon 0 satır (yalnız service_role ve RPC).

revoke all on function isletme_uyeleri_patron_koru() from public, anon, authenticated;
revoke all on function owners_patron_uyelik() from public, anon, authenticated;
revoke all on function uye_isletme_idleri() from public, anon;
revoke all on function isletme_rolu(uuid) from public, anon;
revoke all on function isletmelerim() from public, anon;
revoke all on function pcs_yonetici_mi() from public, anon;
revoke all on function isletme_davet_olustur(text, interval) from public, anon;
revoke all on function isletme_davet_iptal(uuid) from public, anon;
revoke all on function isletme_uye_cikar(uuid) from public, anon;
revoke all on function isletme_davet_kabul(text) from public, anon;
revoke all on function pcs_isletme_listesi() from public, anon;
grant execute on function uye_isletme_idleri(), isletme_rolu(uuid), isletmelerim(), pcs_yonetici_mi(),
  isletme_davet_olustur(text, interval), isletme_davet_iptal(uuid), isletme_uye_cikar(uuid),
  isletme_davet_kabul(text), pcs_isletme_listesi() to authenticated, service_role;

-- ── 9 · İşletme tablolarında "üyesi olduğu işletme" (16 politika) ────────────
-- Politika adları ve komutları aynı kalır; yalnız koşul current_owner_id() → uye_isletme_idleri().
alter policy approvals_owner_select           on approvals              using (owner_id in (select uye_isletme_idleri()));
alter policy batches_owner_all                on batches                using (owner_id in (select uye_isletme_idleri()))
                                                                        with check (owner_id in (select uye_isletme_idleri()));
alter policy batch_leads_owner_all            on batch_leads            using (exists (select 1 from batches b where b.id = batch_leads.batch_id and b.owner_id in (select uye_isletme_idleri())))
                                                                        with check (exists (select 1 from batches b where b.id = batch_leads.batch_id and b.owner_id in (select uye_isletme_idleri())));
alter policy call_interrupts_owner_select     on call_interrupts        using (owner_id in (select uye_isletme_idleri()));
alter policy calls_owner_select               on calls                  using (owner_id in (select uye_isletme_idleri()));
alter policy conversations_owner_all          on conversations          using (owner_id in (select uye_isletme_idleri()))
                                                                        with check (owner_id in (select uye_isletme_idleri()));
alter policy deviations_owner_select          on deviations             using (owner_id in (select uye_isletme_idleri()));
alter policy events_owner_select              on events                 using (owner_id in (select uye_isletme_idleri()));
alter policy leads_owner_all                  on leads                  using (owner_id in (select uye_isletme_idleri()))
                                                                        with check (owner_id in (select uye_isletme_idleri()));
alter policy messages_owner_all               on messages               using (owner_id in (select uye_isletme_idleri()))
                                                                        with check (owner_id in (select uye_isletme_idleri()));
alter policy offers_owner_select              on offers                 using (owner_id in (select uye_isletme_idleri()));
alter policy onay_ayari_owner_select          on onay_ayari             using (owner_id in (select uye_isletme_idleri()));
alter policy owner_compliance_owner_select    on owner_compliance       using (owner_id in (select uye_isletme_idleri()));
alter policy price_decisions_owner_select     on price_decisions        using (owner_id in (select uye_isletme_idleri()));
alter policy site_audits_owner_all            on site_audits            using (owner_id in (select uye_isletme_idleri()))
                                                                        with check (owner_id in (select uye_isletme_idleri()));
alter policy sop_owner_select                 on system_outreach_policy using (owner_id in (select uye_isletme_idleri()));

-- ── 10 · Yapı denetimi (göç kendi kendini ölçer) ────────────────────────────
do $$
declare
  v_eksik text[] := '{}';
  v_uye text[] := array['approvals_owner_select','batches_owner_all','batch_leads_owner_all','call_interrupts_owner_select',
    'calls_owner_select','conversations_owner_all','deviations_owner_select','events_owner_select','leads_owner_all',
    'messages_owner_all','offers_owner_select','onay_ayari_owner_select','owner_compliance_owner_select',
    'price_decisions_owner_select','site_audits_owner_all','sop_owner_select'];
  v_patron text[] := array['channels_owner_all','chat_sessions_owner_all','chat_messages_owner_all','push_abonelik_owner_select'];
  v_ad text; v_ifade text; t text;
begin
  foreach v_ad in array v_uye loop
    select coalesce(pg_get_expr(polqual, polrelid), '') || ' ' || coalesce(pg_get_expr(polwithcheck, polrelid), '')
      into v_ifade from pg_policy where polname = v_ad;
    if v_ifade is null or v_ifade not like '%uye_isletme_idleri()%' or v_ifade like '%current_owner_id()%' then
      v_eksik := v_eksik || ('üye politikası ' || v_ad);
    end if;
  end loop;
  foreach v_ad in array v_patron loop
    select coalesce(pg_get_expr(polqual, polrelid), '') into v_ifade from pg_policy where polname = v_ad;
    if v_ifade is null or v_ifade not like '%current_owner_id()%' then
      v_eksik := v_eksik || ('patron politikası ' || v_ad);
    end if;
  end loop;
  foreach t in array array['isletme_uyeleri','isletme_davetleri','pcs_yoneticiler'] loop
    if not (select relrowsecurity from pg_class where oid = t::regclass) then v_eksik := v_eksik || (t || ' RLS'); end if;
    if has_table_privilege('authenticated', t, 'insert') or has_table_privilege('authenticated', t, 'update')
       or has_table_privilege('authenticated', t, 'delete') then v_eksik := v_eksik || ('authenticated yazar ' || t); end if;
    if has_table_privilege('anon', t, 'select') then v_eksik := v_eksik || ('anon okur ' || t); end if;
  end loop;
  if has_column_privilege('authenticated', 'isletme_davetleri', 'jeton_ozet', 'select') then v_eksik := v_eksik || 'jeton_ozet okunur'::text; end if;
  if has_table_privilege('authenticated', 'pcs_yoneticiler', 'select') then v_eksik := v_eksik || 'authenticated pcs_yoneticiler select'::text; end if;
  if has_function_privilege('anon', 'isletme_davet_kabul(text)', 'execute') then v_eksik := v_eksik || 'anon davet_kabul'::text; end if;
  if has_function_privilege('anon', 'pcs_isletme_listesi()', 'execute') then v_eksik := v_eksik || 'anon pcs_isletme_listesi'::text; end if;
  if has_function_privilege('authenticated', 'owners_patron_uyelik()', 'execute') then v_eksik := v_eksik || 'authenticated owners_patron_uyelik'::text; end if;
  if (select prosecdef from pg_proc where oid = 'current_owner_id()'::regprocedure) then v_eksik := v_eksik || 'current_owner_id değişmiş'::text; end if;
  if exists (select 1 from owners o where o.auth_user_id is not null and not exists (
               select 1 from isletme_uyeleri m where m.owner_id = o.id and m.kullanici_id = o.auth_user_id
                  and m.rol = 'patron' and m.durum = 'aktif')) then v_eksik := v_eksik || 'patronsuz owners satırı'::text; end if;
  if array_length(v_eksik, 1) > 0 then
    raise exception '0098 ❌ yapı: %', array_to_string(v_eksik, ' · ');
  end if;
  raise notice '0098 ✅ işletme üyeliği: 3 tablo (RLS, doğrudan yazım 0) · 16 üye politikası · patron fonksiyonları current_owner_id''de · % patron üyeliği',
    (select count(*) from isletme_uyeleri where rol = 'patron' and durum = 'aktif');
end $$;
