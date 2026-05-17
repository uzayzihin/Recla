-- Recla v1.2 — chat_sessions for cross-device sync
-- Groups chat_messages into named threads so the owner can pick up
-- where they left off from any device. Drawer "Recla" tap routes to a
-- session list (Claude.ai iPhone Chats pattern).

create table chat_sessions (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references owners(id) on delete cascade,
  title      text not null default 'Yeni sohbet',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index chat_sessions_owner_updated_idx
  on chat_sessions (owner_id, updated_at desc);

alter table chat_sessions enable row level security;

create policy chat_sessions_owner_all on chat_sessions
  for all using (owner_id = current_owner_id())
  with check (owner_id = current_owner_id());

-- Link existing chat_messages to a session. Nullable first so backfill
-- can populate, then tightened to NOT NULL.
alter table chat_messages add column session_id uuid references chat_sessions(id) on delete cascade;

create index chat_messages_session_time_idx
  on chat_messages (session_id, created_at);

-- Backfill: every owner with orphan messages gets a single "Eski sohbet"
-- session that gathers their existing history. Idempotent (skips owners
-- whose messages already have a session_id).
do $$
declare
  o record;
  s uuid;
begin
  for o in select distinct owner_id from chat_messages where session_id is null loop
    insert into chat_sessions (owner_id, title)
      values (o.owner_id, 'Eski sohbet')
      returning id into s;
    update chat_messages
      set session_id = s
      where owner_id = o.owner_id and session_id is null;
  end loop;
end $$;

alter table chat_messages alter column session_id set not null;

-- Auto-touch session.updated_at whenever a new message lands; powers
-- "most recent first" sort in the Chats screen.
create or replace function chat_sessions_touch_updated() returns trigger
language plpgsql as $$
begin
  update chat_sessions set updated_at = now() where id = new.session_id;
  return new;
end $$;

create trigger chat_messages_session_touch
  after insert on chat_messages
  for each row execute function chat_sessions_touch_updated();
