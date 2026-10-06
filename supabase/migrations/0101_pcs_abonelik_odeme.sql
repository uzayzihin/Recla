-- ============================================================================
-- 0101 · PCS B2B MONEY IN kaydı · abonelik + ödeme (ayrı tablo) + yönetici izi
-- ============================================================================
-- TASLAK · CANLIYA UYGULANMADI. Canlı veritabanına eklenmesi kullanıcının "evet" sözünü bekler
-- (plan-anlik/20261005-APP-YAPIM-PLANI-SONUC.md §4 D2). Numara: main son 0098; 0099 PR #149'da;
-- 0100 iki yerel taslakta (robot/g20-ucretli-yollar · robot/n8n-teshis-model) → 0101. Birleşme
-- anında yeniden sayılır. 0098'e bağlıdır (pcs_yonetici_mi · isletme_rolu).
--
-- Kullanıcı (31-RECLA-NEDIR, 5 Eki): PCS Yazılım için B2B MONEY IN. Fiyat: aylık abonelik, taban
-- 5.000 $ (hafıza fiyat-5000-referans, 30 Eyl · 2 Eki); referans başına ×0,9 → tutara alt sınır konmaz.
--
-- Ders (ham kaynak, Masters/…):
--  · sfPMDbIt Logistics - Operator Dashboard ASR:108-109 "multi-tenant SaaS product where each taxi or
--    logistic company gets its own organization and dashboard … charge three to four thousand dollars
--    a month for per client." → işletme başına bir aylık abonelik satırı.
--    · ASR:70-72 RLS politikası yazılır, sonra tablo tablo doğrulanır → yapı denetimi + sınama.
--  · 01M0TCVHV3YN5PDFNJ1ZVMPR38 Example Student Sales Call #001 ASR:591 "custom pricing to our clients"
--    · ASR:595 "let me just double check that on my end" → ödeme 'alindi' yalnız yöneticinin kendi
--    tarafında doğrulayıp işaretlemesiyle olur; tutar işletmeye göre (custom) yazılır.
--
-- Kararlar:
--  · Ödeme ayrı tablodadır (odemeler). Patron/çalışana tablo yetkisi 0, politika 0: hiçbir sütunu
--    okuyamaz (has_column_privilege ile göç sonunda ölçülür; hafıza 20261002-SUPABASE-RLS-SONUC.md:10).
--  · Patron yalnız aboneligim() ile kendi işletmesinin abonelik DURUMUNU görür. Tutar, para birimi,
--    plan kodu, ödeme dönmez. Mağaza kuralı (plan-anlik/20261005-MAGAZA-PLANI-SONUC.md:12, :109):
--    uygulamada fiyat 0. Çalışan ve rolsüz hesap 0 satır alır.
--  · IBAN numarası hiçbir sütunda yok. Yöntem yalnız 'IBAN' etiketi. Kanıt referansında IBAN biçimli
--    dizi RET (boşluklar atılarak ölçülür).
--  · Yazım: PCS yöneticisi security definer RPC'lerle; sunucu (service_role) doğrudan SELECT/INSERT/
--    UPDATE. DELETE ve TRUNCATE her rolde RET (tetikleyici, ENABLE ALWAYS → replica kipinde de koşar).
--    Düzeltme = durum değişimi.
--  · İz events'e YAZILMAZ: 0098 sonrası events_owner_select işletmenin bütün üyelerine açık; events'e
--    yazılsaydı çalışan tutarı görürdü. İz, yalnız service_role'ün okuduğu ekleme kaydıdır
--    (pcs_money_in_izi; "Log everything - every action auditable", a0GjG6td kareler-ocr.jsonl:7568).
--  · owners.plan / stripe_* ve upgrade_requests'e DOKUNULMAZ. /app'teki Classic/Pro/Business ekranı
--    (app/index.html, owners.plan) bu kayda prototipte geçer; o sütunun patron yazımı 0094 taslağının
--    konusudur. Ekran metni SM yazım sürecinden gelir.
--  · İşletme silinirse kayıt kalmalı: owners'a yabancı anahtar on delete restrict.
-- ============================================================================

-- ── 1 · Tablolar ────────────────────────────────────────────────────────────
create table if not exists abonelikler (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners (id) on delete restrict,
  plan         text not null default 'taban' check (plan ~ '^[a-z0-9_]{2,40}$'),
  tutar        numeric(12, 2) not null check (tutar > 0),
  para_birimi  text not null default 'USD' check (para_birimi in ('USD', 'EUR', 'TRY')),
  donem        text not null default 'aylik' check (donem = 'aylik'),
  baslangic    date not null,
  durum        text not null default 'bekliyor' check (durum in ('bekliyor', 'acik', 'askida', 'kapali')),
  olusturan    uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, owner_id)
);
-- İşletme başına tek kapanmamış abonelik.
create unique index if not exists abonelikler_tek_acik
  on abonelikler (owner_id) where durum <> 'kapali';

create table if not exists odemeler (
  id            uuid primary key default gen_random_uuid(),
  abonelik_id   uuid not null,
  owner_id      uuid not null references owners (id) on delete restrict,
  tutar         numeric(12, 2) not null check (tutar > 0),
  para_birimi   text not null check (para_birimi in ('USD', 'EUR', 'TRY')),
  donem_ayi     date not null check (donem_ayi = date_trunc('month', donem_ayi)::date),
  odeme_tarihi  date,
  yontem        text not null default 'IBAN' check (yontem = 'IBAN'),
  durum         text not null default 'bekleniyor' check (durum in ('bekleniyor', 'alindi', 'iade', 'iptal')),
  kanit_ref     text check (kanit_ref is null or (
                  length(kanit_ref) between 1 and 200
                  and upper(regexp_replace(kanit_ref, '[\s-]', '', 'g')) !~ '[A-Z]{2}[0-9]{2}[0-9A-Z]{12,30}')),
  kaydeden      uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (durum <> 'alindi' or odeme_tarihi is not null),
  -- Ödemenin işletmesi aboneliğinkiyle aynı olmak zorunda (sunucu doğrudan yazsa da).
  foreign key (abonelik_id, owner_id) references abonelikler (id, owner_id) on delete restrict
);
create index if not exists odemeler_owner_idx on odemeler (owner_id, donem_ayi desc);

-- Ekleme kaydı: abonelik ve ödemedeki her ekleme/değişiklik (kim · ne · önce · sonra).
create table if not exists pcs_money_in_izi (
  id         bigint generated always as identity primary key,
  tablo      text not null check (tablo in ('abonelikler', 'odemeler')),
  kayit_id   uuid not null,
  owner_id   uuid not null,
  islem      text not null check (islem in ('INSERT', 'UPDATE')),
  eski       jsonb,
  yeni       jsonb not null,
  yapan      uuid,
  yapan_rol  text not null,
  zaman      timestamptz not null default clock_timestamp()
);

-- ── 2 · Silme yok · iz tetikleyicileri ──────────────────────────────────────
create or replace function pcs_money_in_silme_yok() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception '0101: % kaydı silinmez/değiştirilemez (%); düzeltme = durum değişimi', tg_table_name, tg_op
    using errcode = 'insufficient_privilege';
end $$;

create or replace function pcs_money_in_guncel() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function pcs_money_in_iz() returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into pcs_money_in_izi (tablo, kayit_id, owner_id, islem, eski, yeni, yapan, yapan_rol)
  values (tg_table_name, new.id, new.owner_id, tg_op,
          case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new),
          auth.uid(),
          -- security definer current_user'ı değiştirir, 'role' ayarını (PostgREST SET ROLE) değiştirmez.
          case when pcs_yonetici_mi() then 'pcs_yonetici'
               else coalesce(nullif(current_setting('role', true), 'none'), session_user::text) end);
  return null;
end $$;

drop trigger if exists abonelikler_guncel_trg on abonelikler;
create trigger abonelikler_guncel_trg before update on abonelikler
  for each row execute function pcs_money_in_guncel();
drop trigger if exists odemeler_guncel_trg on odemeler;
create trigger odemeler_guncel_trg before update on odemeler
  for each row execute function pcs_money_in_guncel();

drop trigger if exists abonelikler_iz_trg on abonelikler;
create trigger abonelikler_iz_trg after insert or update on abonelikler
  for each row execute function pcs_money_in_iz();
drop trigger if exists odemeler_iz_trg on odemeler;
create trigger odemeler_iz_trg after insert or update on odemeler
  for each row execute function pcs_money_in_iz();

drop trigger if exists abonelikler_silme_yok_trg on abonelikler;
create trigger abonelikler_silme_yok_trg before delete on abonelikler
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists abonelikler_bosaltma_yok_trg on abonelikler;
create trigger abonelikler_bosaltma_yok_trg before truncate on abonelikler
  for each statement execute function pcs_money_in_silme_yok();
drop trigger if exists odemeler_silme_yok_trg on odemeler;
create trigger odemeler_silme_yok_trg before delete on odemeler
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists odemeler_bosaltma_yok_trg on odemeler;
create trigger odemeler_bosaltma_yok_trg before truncate on odemeler
  for each statement execute function pcs_money_in_silme_yok();
drop trigger if exists pcs_money_in_izi_degismez_trg on pcs_money_in_izi;
create trigger pcs_money_in_izi_degismez_trg before update or delete on pcs_money_in_izi
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists pcs_money_in_izi_bosaltma_yok_trg on pcs_money_in_izi;
create trigger pcs_money_in_izi_bosaltma_yok_trg before truncate on pcs_money_in_izi
  for each statement execute function pcs_money_in_silme_yok();

-- Replica kipinde (session_replication_role = replica) de koşsunlar.
alter table abonelikler      enable always trigger abonelikler_iz_trg;
alter table abonelikler      enable always trigger abonelikler_silme_yok_trg;
alter table abonelikler      enable always trigger abonelikler_bosaltma_yok_trg;
alter table odemeler         enable always trigger odemeler_iz_trg;
alter table odemeler         enable always trigger odemeler_silme_yok_trg;
alter table odemeler         enable always trigger odemeler_bosaltma_yok_trg;
alter table pcs_money_in_izi enable always trigger pcs_money_in_izi_degismez_trg;
alter table pcs_money_in_izi enable always trigger pcs_money_in_izi_bosaltma_yok_trg;

-- ── 3 · PCS yöneticisinin RPC'leri ──────────────────────────────────────────
create or replace function pcs_yonetici_kapisi() returns void
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if not pcs_yonetici_mi() then
    raise exception '0101: yalnız PCS yöneticisi' using errcode = 'insufficient_privilege';
  end if;
end $$;

-- Tutar işletmeye göre yazılır (custom); varsayılan taban 5.000 USD.
create or replace function pcs_abonelik_ac(p_owner_id uuid, p_tutar numeric default 5000,
  p_para_birimi text default 'USD', p_baslangic date default current_date, p_plan text default 'taban')
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_id uuid;
begin
  perform pcs_yonetici_kapisi();
  if not exists (select 1 from owners where id = p_owner_id) then
    raise exception '0101: işletme yok' using errcode = 'foreign_key_violation';
  end if;
  insert into abonelikler (owner_id, plan, tutar, para_birimi, baslangic, olusturan)
  values (p_owner_id, p_plan, p_tutar, p_para_birimi, p_baslangic, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- Dönüş: degisti · ayni · kapali (kapanan abonelik açılmaz; yenisi açılır) · bulunamadi
create or replace function pcs_abonelik_durum(p_abonelik_id uuid, p_durum text) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r abonelikler%rowtype;
begin
  perform pcs_yonetici_kapisi();
  select * into r from abonelikler where id = p_abonelik_id for update;
  if not found then return 'bulunamadi'; end if;
  if r.durum = 'kapali' then return 'kapali'; end if;
  if r.durum = p_durum then return 'ayni'; end if;
  update abonelikler set durum = p_durum where id = r.id;
  return 'degisti';
end $$;

-- Ödeme kaydı. 'alindi' yalnız ödeme tarihiyle; bekleyen/askıdaki aboneliği açar.
create or replace function pcs_odeme_kaydet(p_abonelik_id uuid, p_donem_ayi date, p_durum text default 'bekleniyor',
  p_odeme_tarihi date default null, p_kanit_ref text default null, p_tutar numeric default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare a abonelikler%rowtype; v_id uuid;
begin
  perform pcs_yonetici_kapisi();
  select * into a from abonelikler where id = p_abonelik_id for update;
  if not found then raise exception '0101: abonelik yok' using errcode = 'foreign_key_violation'; end if;
  if a.durum = 'kapali' then raise exception '0101: kapalı aboneliğe ödeme yazılmaz' using errcode = 'check_violation'; end if;
  insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi, odeme_tarihi, durum, kanit_ref, kaydeden)
  values (a.id, a.owner_id, coalesce(p_tutar, a.tutar), a.para_birimi, date_trunc('month', p_donem_ayi)::date,
          p_odeme_tarihi, p_durum, p_kanit_ref, auth.uid())
  returning id into v_id;
  if p_durum = 'alindi' and a.durum in ('bekliyor', 'askida') then
    update abonelikler set durum = 'acik' where id = a.id;
  end if;
  return v_id;
end $$;

-- Dönüş: degisti · ayni · bulunamadi
create or replace function pcs_odeme_isaretle(p_odeme_id uuid, p_durum text,
  p_odeme_tarihi date default null, p_kanit_ref text default null) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare o odemeler%rowtype;
begin
  perform pcs_yonetici_kapisi();
  select * into o from odemeler where id = p_odeme_id for update;
  if not found then return 'bulunamadi'; end if;
  if o.durum = p_durum then return 'ayni'; end if;
  update odemeler set durum = p_durum,
         odeme_tarihi = coalesce(p_odeme_tarihi, odeme_tarihi),
         kanit_ref = coalesce(p_kanit_ref, kanit_ref)
   where id = o.id;
  if p_durum = 'alindi' then
    update abonelikler set durum = 'acik' where id = o.abonelik_id and durum in ('bekliyor', 'askida');
  end if;
  return 'degisti';
end $$;

-- Yönetici paneli: her işletme · kapanmamış abonelik · son ödeme.
create or replace function pcs_money_in_listesi()
returns table (owner_id uuid, isletme_adi text, abonelik_id uuid, abonelik_durum text, plan text,
               tutar numeric, para_birimi text, baslangic date, son_odeme_ayi date, son_odeme_durum text,
               alinan_toplam numeric)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  perform pcs_yonetici_kapisi();
  return query
  select o.id, o.business_name, a.id, a.durum, a.plan, a.tutar, a.para_birimi, a.baslangic,
         so.donem_ayi, so.durum,
         (select coalesce(sum(x.tutar), 0) from odemeler x where x.abonelik_id = a.id and x.durum = 'alindi')
    from owners o
    left join abonelikler a on a.owner_id = o.id and a.durum <> 'kapali'
    left join lateral (select y.donem_ayi, y.durum from odemeler y where y.abonelik_id = a.id
                        order by y.donem_ayi desc, y.created_at desc limit 1) so on true
   order by o.created_at;
end $$;

create or replace function pcs_odemeler(p_owner_id uuid)
returns table (odeme_id uuid, abonelik_id uuid, donem_ayi date, tutar numeric, para_birimi text,
               durum text, odeme_tarihi date, kanit_ref text, created_at timestamptz)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  perform pcs_yonetici_kapisi();
  return query
  select x.id, x.abonelik_id, x.donem_ayi, x.tutar, x.para_birimi, x.durum, x.odeme_tarihi, x.kanit_ref, x.created_at
    from odemeler x where x.owner_id = p_owner_id
   order by x.donem_ayi desc, x.created_at desc;
end $$;

-- ── 4 · Patronun okuyucusu: yalnız durum ────────────────────────────────────
create or replace function aboneligim()
returns table (owner_id uuid, abonelik_durum text)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select a.owner_id, a.durum
    from abonelikler a
   where a.durum <> 'kapali'
     and auth.uid() is not null
     and isletme_rolu(a.owner_id) = 'patron'
$$;

-- ── 5 · Yetkiler + RLS ──────────────────────────────────────────────────────
alter table abonelikler      enable row level security;
alter table odemeler         enable row level security;
alter table pcs_money_in_izi enable row level security;
-- Politika yok → anon/authenticated 0 satır; tablo yetkisi de 0 (sütun düzeyinde ölçülür).

revoke all on abonelikler, odemeler, pcs_money_in_izi from public, anon, authenticated, service_role;
grant select, insert, update on abonelikler, odemeler to service_role;
grant select on pcs_money_in_izi to service_role;

revoke all on function pcs_money_in_silme_yok() from public, anon, authenticated, service_role;
revoke all on function pcs_money_in_guncel() from public, anon, authenticated, service_role;
revoke all on function pcs_money_in_iz() from public, anon, authenticated, service_role;
revoke all on function pcs_yonetici_kapisi() from public, anon, authenticated, service_role;
revoke all on function pcs_abonelik_ac(uuid, numeric, text, date, text) from public, anon;
revoke all on function pcs_abonelik_durum(uuid, text) from public, anon;
revoke all on function pcs_odeme_kaydet(uuid, date, text, date, text, numeric) from public, anon;
revoke all on function pcs_odeme_isaretle(uuid, text, date, text) from public, anon;
revoke all on function pcs_money_in_listesi() from public, anon;
revoke all on function pcs_odemeler(uuid) from public, anon;
revoke all on function aboneligim() from public, anon;
grant execute on function pcs_abonelik_ac(uuid, numeric, text, date, text), pcs_abonelik_durum(uuid, text),
  pcs_odeme_kaydet(uuid, date, text, date, text, numeric), pcs_odeme_isaretle(uuid, text, date, text),
  pcs_money_in_listesi(), pcs_odemeler(uuid), aboneligim() to authenticated;

-- ── 6 · Yapı denetimi (göç kendi kendini ölçer) ─────────────────────────────
do $$
declare
  v_eksik text[] := '{}';
  t text; c record; f text; g text;
begin
  foreach t in array array['abonelikler', 'odemeler', 'pcs_money_in_izi'] loop
    if not (select relrowsecurity from pg_class where oid = t::regclass) then v_eksik := v_eksik || (t || ' RLS'); end if;
    if exists (select 1 from pg_policy where polrelid = t::regclass) then v_eksik := v_eksik || (t || ' politika var'); end if;
    for c in select attname from pg_attribute where attrelid = t::regclass and attnum > 0 and not attisdropped loop
      foreach g in array array['anon', 'authenticated'] loop
        if has_column_privilege(g, t, c.attname, 'select') or has_column_privilege(g, t, c.attname, 'insert')
           or has_column_privilege(g, t, c.attname, 'update') then
          v_eksik := v_eksik || (g || ' sütun ' || t || '.' || c.attname);
        end if;
      end loop;
      if c.attname ilike '%iban%' then v_eksik := v_eksik || ('IBAN sütunu ' || t || '.' || c.attname); end if;
    end loop;
    foreach g in array array['anon', 'authenticated', 'service_role'] loop
      if has_table_privilege(g, t, 'delete') or has_table_privilege(g, t, 'truncate') then
        v_eksik := v_eksik || (g || ' siler ' || t);
      end if;
    end loop;
  end loop;
  if has_table_privilege('service_role', 'pcs_money_in_izi', 'insert') or has_table_privilege('service_role', 'pcs_money_in_izi', 'update') then
    v_eksik := v_eksik || 'service_role iz yazar'::text;
  end if;
  if exists (select 1 from pg_trigger
              where tgrelid in ('abonelikler'::regclass, 'odemeler'::regclass, 'pcs_money_in_izi'::regclass)
                and not tgisinternal and tgname not like '%_guncel_trg' and tgenabled <> 'A') then
    v_eksik := v_eksik || 'tetikleyici ENABLE ALWAYS değil'::text;
  end if;
  if (select count(*) from pg_trigger where not tgisinternal and tgname in
       ('abonelikler_silme_yok_trg', 'abonelikler_bosaltma_yok_trg', 'odemeler_silme_yok_trg', 'odemeler_bosaltma_yok_trg',
        'pcs_money_in_izi_degismez_trg', 'pcs_money_in_izi_bosaltma_yok_trg', 'abonelikler_iz_trg', 'odemeler_iz_trg')) <> 8 then
    v_eksik := v_eksik || 'tetikleyici eksik'::text;
  end if;
  if pg_get_function_result('aboneligim()'::regprocedure) ~* '(tutar|para_birimi|plan|odeme|kanit)' then
    v_eksik := v_eksik || 'aboneligim durum dışı sütun döner'::text;
  end if;
  foreach f in array array['pcs_abonelik_ac(uuid,numeric,text,date,text)', 'pcs_abonelik_durum(uuid,text)',
      'pcs_odeme_kaydet(uuid,date,text,date,text,numeric)', 'pcs_odeme_isaretle(uuid,text,date,text)',
      'pcs_money_in_listesi()', 'pcs_odemeler(uuid)', 'aboneligim()', 'pcs_yonetici_kapisi()', 'pcs_money_in_iz()'] loop
    if has_function_privilege('anon', f, 'execute') then v_eksik := v_eksik || ('anon ' || f); end if;
    if not (select prosecdef from pg_proc where oid = f::regprocedure) then v_eksik := v_eksik || ('security definer değil ' || f); end if;
  end loop;
  if has_function_privilege('authenticated', 'pcs_yonetici_kapisi()', 'execute') then v_eksik := v_eksik || 'authenticated kapı fonksiyonu'::text; end if;
  if array_length(v_eksik, 1) > 0 then
    raise exception '0101 ❌ yapı: %', array_to_string(v_eksik, ' · ');
  end if;
  raise notice '0101 ✅ PCS MONEY IN kaydı: 3 tablo (RLS, patron/çalışan sütun yetkisi 0, silme 0, IBAN sütunu 0) · 6 yönetici RPC · patron yalnız durum';
end $$;
