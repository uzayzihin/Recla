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
create or replace function auth.jwt() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim', true), ''),
                  nullif(current_setting('request.jwt.claims', true), ''))::jsonb
$$;

create or replace function auth.email() returns text
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.email', true), '')
$$;

-- auth.jwt() — Supabase'in kendi tanımı gibi request.jwt.claims GUC'undan (jsonb). 0102 aal2 kapısı
-- (auth.jwt()->>'aal' = 'aal2', iki aşamalı doğrulama) bunu okur; GUC yoksa boş nesne → kapı kapalı.
create or replace function auth.jwt() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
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
  id text primary key, name text, public boolean default false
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
