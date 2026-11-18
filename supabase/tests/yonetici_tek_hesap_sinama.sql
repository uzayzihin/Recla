-- 0112 sınaması (yerel Postgres, Supabase taklidiyle): psql -v ON_ERROR_STOP=1 -f bu dosya (boş veritabanında).
-- Kırmızı ölçüm: 0112 uygulanmadan T1 ve T3 düşer (yönetici tablosu her hesabı alır, kullanıcı planını yükseltir).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create type owner_plan as enum ('free', 'pro', 'business');
create table owners (id uuid primary key default gen_random_uuid(), auth_user_id uuid, business_name text, plan owner_plan not null default 'free',
  stripe_customer_id text, stripe_subscription_id text, stripe_status text, robot_active boolean default true, paused_at timestamptz, paused_reason text);
alter table owners enable row level security;
create policy owners_self_update on owners for update using (auth_user_id = auth.uid());
create policy owners_self_select on owners for select using (auth_user_id = auth.uid());
create policy owners_self_insert on owners for insert with check (auth_user_id = auth.uid());
grant select, insert, update on owners to authenticated;
grant all on owners to service_role;
create table pcs_yoneticiler (kullanici_id uuid primary key, eposta text, aktif boolean not null default true, ekleyen text);
insert into pcs_yoneticiler values ('a05b00d4-a946-4c37-a2a3-cba8336a6498', 'domain-sahibi', true, 'sınama');
insert into owners (id, auth_user_id, business_name) values ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-000000000001', 'A');
\i supabase/migrations/0112_yonetici_tek_hesap.sql
\i supabase/migrations/0112_yonetici_tek_hesap.sql
do $$
declare v text;
begin
  -- T1 domain sahibi dışında yönetici eklenemez (service anahtarıyla bile)
  begin insert into pcs_yoneticiler values ('00000000-0000-0000-0000-000000000002', 'baska', true, 'x'); raise exception 'T1 başka hesap yönetici oldu';
  exception when insufficient_privilege then null; end;
  -- T2 var olan satır başka hesaba çevrilemez; domain sahibi pasif/aktif yapılabilir
  begin update pcs_yoneticiler set kullanici_id = '00000000-0000-0000-0000-000000000002'; raise exception 'T2 satır başka hesaba çevrildi';
  exception when insufficient_privilege then null; end;
  update pcs_yoneticiler set aktif = false; update pcs_yoneticiler set aktif = true;
  -- T3 kullanıcı kendi planını ve ödeme sütunlarını değiştiremez; adını değiştirebilir
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
  set role authenticated;
  begin update owners set plan = 'business'; raise exception 'T3 kullanıcı planını yükseltti'; exception when insufficient_privilege then null; end;
  begin update owners set stripe_status = 'active'; raise exception 'T3b kullanıcı ödeme durumunu değiştirdi'; exception when insufficient_privilege then null; end;
  update owners set business_name = 'A yeni';
  reset role;
  select business_name into v from owners;
  if v <> 'A yeni' then raise exception 'T3c kullanıcı adını değiştiremedi'; end if;
  -- T4 sunucu (service_role) planı değiştirir
  set role service_role; update owners set plan = 'business'; reset role;
  if (select plan from owners) <> 'business' then raise exception 'T4 sunucu planı değiştiremedi'; end if;
  -- T5 kayıtta ücretli plan, ödeme bilgisi ya da durdurma yazılamaz; ücretsiz ekleme sürer (bağımsız denetçi B1)
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000005', false);
  set role authenticated;
  begin insert into owners (auth_user_id, business_name, plan) values ('00000000-0000-0000-0000-000000000005', 'B', 'business'); raise exception 'T5 kayıtta business plan';
  exception when insufficient_privilege then null; end;
  begin insert into owners (auth_user_id, business_name, stripe_status) values ('00000000-0000-0000-0000-000000000005', 'B', 'active'); raise exception 'T5b kayıtta ödeme durumu';
  exception when insufficient_privilege then null; end;
  insert into owners (auth_user_id, business_name) values ('00000000-0000-0000-0000-000000000005', 'B');
  reset role;
  -- T6 Recla'nın durdurmasını kullanıcı kaldıramaz (robot_active, paused_at, paused_reason · 0048 · 90-KOD-DENETIMI T19)
  update owners set robot_active = false, paused_at = now(), paused_reason = 'sınama' where business_name = 'B';
  set role authenticated;
  begin update owners set paused_at = null; raise exception 'T6 kullanıcı durdurmayı kaldırdı'; exception when insufficient_privilege then null; end;
  begin update owners set robot_active = true; raise exception 'T6b kullanıcı robotu açtı'; exception when insufficient_privilege then null; end;
  reset role;
  raise notice 'SINAMA 0112: 6/6 geçti';
end $$;
