-- Recla v1.1 — chat_messages for the Claude-driven home
-- Persists the conversation between the owner (kullanıcı) and Reader Claud,
-- including assistant tool calls and tool results so the Claude loop can
-- resume context across reloads.

create type chat_role as enum ('user', 'assistant', 'tool');

create table chat_messages (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners(id) on delete cascade,
  role         chat_role not null,
  content      text,                          -- assistant text or user text
  tool_use     jsonb,                         -- [{id, name, input}] for assistant tool calls
  tool_results jsonb,                         -- [{tool_use_id, content, is_error}]
  thinking     text,                          -- summarized thinking text (optional)
  meta         jsonb default '{}'::jsonb,
  created_at   timestamptz default now()
);

create index chat_messages_owner_time_idx on chat_messages (owner_id, created_at desc);

alter table chat_messages enable row level security;

create policy chat_messages_owner_all on chat_messages
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());
