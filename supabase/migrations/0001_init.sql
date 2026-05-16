-- Recla v1 — initial multi-tenant schema
-- Single active tenant in v1 (the app owner), but every row carries owner_id
-- and every table has RLS so v2 can drop in additional tenants with one insert.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- owners (tenants)
-- ---------------------------------------------------------------------------
create table owners (
  id              uuid primary key default gen_random_uuid(),
  auth_user_id    uuid unique references auth.users (id) on delete cascade,
  business_name   text not null,
  brand_color     text default '#C85A3A',
  city            text,
  icp             text,                          -- "İstanbul tavukçuları" etc.
  package_summary text,                          -- what the owner sells
  tone            text default 'samimi',         -- default outreach tone
  language        text default 'tr',
  robot_active    boolean default true,
  approval_queue  boolean default true,
  settings        jsonb default '{}'::jsonb,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- channels (per-owner connected channels: whatsapp / instagram / email)
-- ---------------------------------------------------------------------------
create type channel_type as enum ('whatsapp', 'instagram', 'email');
create type channel_status as enum ('connected', 'pending', 'disconnected');

create table channels (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners (id) on delete cascade,
  type          channel_type not null,
  status        channel_status default 'disconnected',
  identifier    text,                            -- phone number / IG handle / email
  credentials   jsonb default '{}'::jsonb,       -- BSP api keys, IG tokens (encrypted at app layer)
  created_at    timestamptz default now(),
  updated_at    timestamptz default now(),
  unique (owner_id, type)
);

-- ---------------------------------------------------------------------------
-- leads (candidates discovered for an owner)
-- ---------------------------------------------------------------------------
create type lead_status as enum (
  'discovered', 'qualified', 'rejected',
  'queued', 'reached', 'replied',
  'in_conversation', 'booked', 'won', 'lost'
);

create table leads (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references owners (id) on delete cascade,
  business_name   text,
  contact_name    text,
  phone           text,
  whatsapp        text,
  ig_handle       text,
  email           text,
  website         text,
  place_id        text,                          -- Google Places id
  source          text,                          -- 'google_places' | 'instagram' | 'bionluk' | 'manual_csv'
  district        text,
  raw             jsonb default '{}'::jsonb,     -- original payload from source
  segment         text,                          -- "no-website" | "stuck" | "premium" etc.
  score           int default 0 check (score between 0 and 100),
  score_reasoning text,
  status          lead_status default 'discovered',
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create index leads_owner_status_idx on leads (owner_id, status);
create index leads_owner_score_idx  on leads (owner_id, score desc);

-- inbound webhooks find the right lead by phone/whatsapp; one row per (owner, contact)
create unique index leads_owner_phone_unique
  on leads (owner_id, phone) where phone is not null;
create unique index leads_owner_whatsapp_unique
  on leads (owner_id, whatsapp) where whatsapp is not null;
create unique index leads_owner_place_unique
  on leads (owner_id, place_id) where place_id is not null;

-- ---------------------------------------------------------------------------
-- batches (a group of leads the owner approves for outreach)
-- ---------------------------------------------------------------------------
create type batch_status as enum ('draft', 'awaiting_approval', 'approved', 'sending', 'sent', 'cancelled');

create table batches (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners (id) on delete cascade,
  channel_id    uuid references channels (id) on delete set null,
  name          text,
  tone          text,
  variant_label text,                            -- 'A' | 'B' for A/B testing in v2
  status        batch_status default 'draft',
  approved_at   timestamptz,
  fired_at      timestamptz,
  created_at    timestamptz default now()
);

create table batch_leads (
  batch_id  uuid not null references batches (id) on delete cascade,
  lead_id   uuid not null references leads (id) on delete cascade,
  primary key (batch_id, lead_id)
);

-- ---------------------------------------------------------------------------
-- messages (every outbound + inbound message, scoped to owner + lead + channel)
-- ---------------------------------------------------------------------------
create type message_direction as enum ('out', 'in');
create type message_status as enum ('drafted', 'queued', 'sent', 'delivered', 'read', 'failed');

create table messages (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references owners (id) on delete cascade,
  lead_id             uuid references leads (id) on delete set null,
  batch_id            uuid references batches (id) on delete set null,
  channel_id          uuid references channels (id) on delete set null,
  direction           message_direction not null,
  content             text not null,
  status              message_status default 'drafted',
  provider_message_id text,
  sent_at             timestamptz,
  delivered_at        timestamptz,
  read_at             timestamptz,
  error               text,
  meta                jsonb default '{}'::jsonb,
  created_at          timestamptz default now()
);

create index messages_owner_lead_idx     on messages (owner_id, lead_id, created_at desc);
create index messages_provider_idx       on messages (provider_message_id);

-- ---------------------------------------------------------------------------
-- conversations (Claude-driven thread state per lead)
-- ---------------------------------------------------------------------------
create type conversation_status as enum ('open', 'handed_off_to_owner', 'closed_won', 'closed_lost', 'archived');

create table conversations (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references owners (id) on delete cascade,
  lead_id         uuid unique not null references leads (id) on delete cascade,
  channel_id      uuid references channels (id) on delete set null,
  status          conversation_status default 'open',
  claude_state    jsonb default '{}'::jsonb,     -- summary, next-step, pending prompts
  last_message_at timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- events (append-only log: pipeline kicks, batch fires, errors, owner actions)
-- ---------------------------------------------------------------------------
create table events (
  id          bigserial primary key,
  owner_id    uuid references owners (id) on delete cascade,
  type        text not null,                     -- 'lead.discovered' | 'batch.fired' | 'msg.replied' etc.
  ref_id      uuid,                              -- generic ref to leads/batches/messages
  payload     jsonb default '{}'::jsonb,
  created_at  timestamptz default now()
);

create index events_owner_type_idx on events (owner_id, type, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger trg_owners_touch        before update on owners        for each row execute function touch_updated_at();
create trigger trg_channels_touch      before update on channels      for each row execute function touch_updated_at();
create trigger trg_leads_touch         before update on leads         for each row execute function touch_updated_at();
create trigger trg_conversations_touch before update on conversations for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table owners        enable row level security;
alter table channels      enable row level security;
alter table leads         enable row level security;
alter table batches       enable row level security;
alter table batch_leads   enable row level security;
alter table messages      enable row level security;
alter table conversations enable row level security;
alter table events        enable row level security;

-- helper: current owner_id from the requesting JWT
create or replace function current_owner_id() returns uuid language sql stable as $$
  select id from owners where auth_user_id = auth.uid() limit 1
$$;

-- owners: an authenticated user can read and update their own owner row
create policy owners_self_select on owners
  for select using (auth_user_id = auth.uid());
create policy owners_self_update on owners
  for update using (auth_user_id = auth.uid());
create policy owners_self_insert on owners
  for insert with check (auth_user_id = auth.uid());

-- generic owner-scoped policies
create policy channels_owner_all on channels
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

create policy leads_owner_all on leads
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

create policy batches_owner_all on batches
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

create policy batch_leads_owner_all on batch_leads
  for all using (
    exists (select 1 from batches b where b.id = batch_leads.batch_id and b.owner_id = current_owner_id())
  ) with check (
    exists (select 1 from batches b where b.id = batch_leads.batch_id and b.owner_id = current_owner_id())
  );

create policy messages_owner_all on messages
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

create policy conversations_owner_all on conversations
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

create policy events_owner_select on events
  for select using (owner_id = current_owner_id());
-- events are written only by service-role (server side); no insert policy for regular users.

-- ---------------------------------------------------------------------------
-- Convenience views for the home dashboard (counters)
-- ---------------------------------------------------------------------------
create or replace view daily_counters as
select
  owner_id,
  current_date as day,
  count(*) filter (where direction = 'out' and status in ('sent','delivered','read')
                   and sent_at::date = current_date)               as today_reached,
  count(*) filter (where direction = 'in'  and created_at::date = current_date) as today_replies
from messages
group by owner_id;

-- Appointments view depends on a future appointments table — placeholder for v1.
