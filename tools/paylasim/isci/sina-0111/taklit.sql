do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
-- Supabase'in public şemasındaki varsayılan yetkileri (yeni tablo ve fonksiyonlar anon ve authenticated'a açık doğar):
-- göçün açık revoke'larını sınamak için (denetim T-a).
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table auth.users (id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001');
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
-- storage.objects ve foldername (Supabase'teki tanımla aynı; RLS açık, politikaları göç yazar)
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language plpgsql as $$
declare _parts text[]; begin select string_to_array(name, '/') into _parts; return _parts[1:array_length(_parts,1)-1]; end $$;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated, service_role;
create table owners (id uuid primary key default gen_random_uuid(), auth_user_id uuid, robot_active boolean default true, paused_at timestamptz);
create table pcs_yoneticiler (kullanici_id uuid primary key, aktif boolean not null default true); -- 0098 (0111 icerik_yonetici_isletmesi_mi)
create function current_owner_id() returns uuid language sql stable as $$ select nullif(current_setting('test.owner', true), '')::uuid $$;
create function pcs_yonetici_mi() returns boolean language sql stable as $$ select coalesce(nullif(current_setting('test.yonetici', true), ''), 'f')::boolean $$;
create table olaylar (id bigserial primary key, tur text, ref uuid, veri jsonb, seviye text);
-- Canlıdaki events (0001 + 0048 + 0053 sütunları; 0114 dökümü okur): sahibi işletme, zaman ve seviyeyle. Okuma kuralı 0001'deki gibi.
create table events (id bigserial primary key, owner_id uuid, type text not null, ref_id uuid, payload jsonb not null default '{}'::jsonb,
  actor text, severity text not null default 'info', created_at timestamptz not null default now());
create index events_owner_type_idx on events (owner_id, type, created_at desc);
alter table events enable row level security;
create policy events_owner_select on events for select using (owner_id = current_owner_id());
create function log_event(p_owner_id uuid, p_type text, p_ref_id uuid default null, p_payload jsonb default '{}'::jsonb, p_actor text default 'system',
  p_severity text default 'info', p_gate_run_id uuid default null, p_checks_run text[] default '{}', p_checks_skipped text[] default '{}')
  returns bigint language plpgsql security definer as $$ declare v bigint; begin insert into olaylar(tur, ref, veri, seviye) values (p_type, p_ref_id, p_payload, p_severity) returning id into v;
    insert into events (owner_id, type, ref_id, payload, actor, severity) values (p_owner_id, p_type, p_ref_id, p_payload, p_actor, p_severity); return v; end $$;
create table engine_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  engine text not null check (engine in ('offer','list','outreach','call','delivery','measure','frame','prototype','swarm','legal')),
  step text not null,
  subject_type text check (subject_type in ('offer','lead','batch','campaign','call','system')),
  subject_id uuid,
  status text not null check (status in ('open','passed','failed','skipped','overridden')),
  input jsonb not null default '{}'::jsonb, output jsonb not null default '{}'::jsonb, reason text, actor text,
  created_at timestamptz not null default now());
grant usage on schema public to anon, authenticated, service_role;
insert into owners (id) values ('00000000-0000-0000-0000-0000000000aa');
create type approval_kind as enum ('message_batch','deviation');
create table approvals (id uuid primary key default gen_random_uuid(), owner_id uuid not null references owners(id), kind approval_kind not null,
  subject_type text not null, subject_id uuid not null, summary text not null, payload jsonb not null default '{}', status text not null default 'pending',
  content_hash text, expires_at timestamptz, tuketildi_at timestamptz, created_at timestamptz not null default now());
create table platform_flags (key text primary key, value jsonb not null, reason text, updated_by uuid references auth.users(id), updated_at timestamptz not null default now());
-- Canlıdaki 0055 kısıtı (yalnız bilinen anahtarlar): 0111'in icerik_enabled yazımı 0113 olmadan düşer (19 Kas canlı kurulum bulgusu).
alter table platform_flags add constraint platform_flags_bilinen_anahtar check (key in ('send_enabled','outreach_engine_enabled','call_engine_enabled','lead_search_enabled'));
-- Supabase Vault taklidi (0111 bağlantı anahtarları): yalnız sahibin (security definer) eriştiği şema
create schema vault;
create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text not null, description text not null default '', updated_at timestamptz default now());
create view vault.decrypted_secrets as select id, name, description, secret as decrypted_secret from vault.secrets;
create function vault.create_secret(new_secret text, new_name text default null, new_description text default '', new_key_id uuid default null)
  returns uuid language sql as $$ insert into vault.secrets (secret, name, description) values (new_secret, new_name, coalesce(new_description, '')) returning id $$;
create function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null, new_key_id uuid default null)
  returns void language sql as $$ update vault.secrets set secret = coalesce(new_secret, secret), name = coalesce(new_name, name), description = coalesce(new_description, description), updated_at = now() where id = secret_id $$;
revoke all on schema vault from public;
