-- Recla v2.5 — Sahip WhatsApp outbound (baileys) altyapısı
--
-- Kullanıcı kendi WA'sını QR ile Recla'ya bağlar (Option C). Baileys
-- session disk'te encrypted saklanır. Recla → Lead mesajları kullanıcının
-- kendi numarasından çıkar (marka tutarlı, Meta ban riski paylaşılmaz).
--
-- Baileys worker AYRI process (Fly.io / Railway Node.js). Bu tablo
-- worker ↔ Edge function arasında state senkronu için.

create table if not exists wa_sessions (
  id            uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners(id) on delete cascade,
  system_id    text,                       -- aktif sistem (Reels/Consultant/...)
  status       text not null default 'pending', -- pending|connecting|qr_ready|connected|disconnected|banned
  phone        text,                       -- bağlandıktan sonra kullanıcının WA numarası
  qr_data_url  text,                       -- pending durumda QR base64 PNG (5dk TTL)
  qr_expires_at timestamptz,
  session_b64   text,                       -- baileys auth state (encrypted gerekirse)
  worker_id    text,                       -- hangi worker pod tutuyor (multi-worker için)
  last_ping_at timestamptz,
  meta         jsonb default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create unique index if not exists wa_sessions_owner_uniq
  on wa_sessions (owner_id) where status != 'disconnected';

create index if not exists wa_sessions_status_idx
  on wa_sessions (status);

-- RLS — kullanıcı sadece kendi session'ını okuyabilsin
alter table wa_sessions enable row level security;

drop policy if exists "wa_sessions_owner_read" on wa_sessions;
create policy "wa_sessions_owner_read" on wa_sessions
  for select using (
    owner_id in (select id from owners where auth_user_id = auth.uid())
  );
