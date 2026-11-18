create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table owners (id uuid primary key default gen_random_uuid(), robot_active boolean default true, paused_at timestamptz);
create function current_owner_id() returns uuid language sql stable as $$ select nullif(current_setting('test.owner', true), '')::uuid $$;
create function pcs_yonetici_mi() returns boolean language sql stable as $$ select coalesce(nullif(current_setting('test.yonetici', true), ''), 'f')::boolean $$;
create table olaylar (id bigserial primary key, tur text, ref uuid, veri jsonb, seviye text);
create function log_event(p_owner_id uuid, p_type text, p_ref_id uuid default null, p_payload jsonb default '{}'::jsonb, p_actor text default 'system',
  p_severity text default 'info', p_gate_run_id uuid default null, p_checks_run text[] default '{}', p_checks_skipped text[] default '{}')
  returns bigint language plpgsql security definer as $$ declare v bigint; begin insert into olaylar(tur, ref, veri, seviye) values (p_type, p_ref_id, p_payload, p_severity) returning id into v; return v; end $$;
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
