-- Supabase yerel taklidi (shim) — SADECE TEST İÇİN.
-- Amaç: repodaki migration'ları Supabase olmadan, saf PostgreSQL 16'da
-- uçtan uca çalıştırabilmek. Üretime GİTMEZ.

create extension if not exists "pgcrypto";

create schema if not exists auth;
create schema if not exists storage;
create schema if not exists extensions;

-- auth.users — Supabase'in kimlik tablosunun asgari hâli
create table if not exists auth.users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique,
  created_at    timestamptz default now()
);

-- auth.uid() — RLS politikalarının dayandığı fonksiyon.
-- Testte oturum kullanıcısını GUC ile taklit ediyoruz.
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create or replace function auth.role() returns text
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon')
$$;

-- auth.jwt() — Supabase tanımıyla aynı: PostgREST'in koyduğu JWT iddiaları (aal = MFA düzeyi dahil).
-- Tek tanım: 0100 ve 0102 aal2 kapıları (coalesce(auth.jwt()->>'aal', '') = 'aal2') bunu okur; GUC yoksa
-- NULL → kapı kapalı. #147 ve #151 aynı fonksiyonu iki kez eklemişti, ikincisi birincisini eziyordu.
create or replace function auth.jwt() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim', true), ''),
                  nullif(current_setting('request.jwt.claims', true), ''))::jsonb
$$;

create or replace function auth.email() returns text
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.email', true), '')
$$;

-- Supabase'de var olan roller
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'postgres') then
    create role postgres login superuser;
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth   to anon, authenticated, service_role;

-- storage.objects — bazı migration'lar buna dokunuyor olabilir
create table if not exists storage.buckets (
  id text primary key, name text, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]   -- 0111 (icerik kovası) bu iki sütunu yazar
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id),
  name text, owner uuid, created_at timestamptz default now()
);

-- storage.foldername(text) — Supabase yardımcı fonksiyonu
create or replace function storage.foldername(name text) returns text[]
language plpgsql immutable as $$
declare _parts text[];
begin
  select string_to_array(name, '/') into _parts;
  return _parts[1:array_length(_parts,1)-1];
end $$;

create or replace function storage.filename(name text) returns text
language plpgsql immutable as $$
declare _parts text[];
begin
  select string_to_array(name, '/') into _parts;
  return _parts[array_length(_parts,1)];
end $$;

create or replace function storage.extension(name text) returns text
language plpgsql immutable as $$
declare _parts text[];
begin
  select string_to_array(storage.filename(name), '.') into _parts;
  return _parts[array_length(_parts,1)];
end $$;

-- vault — Supabase Vault taklidi (0111 icerik_baglanti: vault.create_secret/update_secret + vault.decrypted_secrets).
-- Gerçek Vault şifreler; burada düz metin tutulur, yalnız şema ve işlev imzası aynıdır. Üretime GİTMEZ.
create schema if not exists vault;
create table if not exists vault.secrets (
  id uuid primary key default gen_random_uuid(), name text, description text default '',
  secret text not null, created_at timestamptz default now(), updated_at timestamptz default now()
);
create or replace view vault.decrypted_secrets as
  select id, name, description, secret, secret as decrypted_secret, created_at, updated_at from vault.secrets;
create or replace function vault.create_secret(new_secret text, new_name text default null, new_description text default '')
returns uuid language sql as $$
  insert into vault.secrets (secret, name, description) values (new_secret, new_name, new_description) returning id $$;
create or replace function vault.update_secret(secret_id uuid, new_secret text default null, new_name text default null, new_description text default null)
returns void language sql as $$
  update vault.secrets set secret = coalesce(new_secret, secret), name = coalesce(new_name, name),
         description = coalesce(new_description, description), updated_at = now() where id = secret_id $$;
