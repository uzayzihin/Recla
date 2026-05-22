-- Recla v2 — Kullanıcı WhatsApp surface
--
-- Kullanıcı recla.app PWA dışında, kendi WhatsApp'ından Reader Claud'la
-- konuşabilsin. Akış:
-- 1. Kullanıcı PWA'da Drawer → "WhatsApp ile Reader Claud" → kod üret
--    ('RECLA-X7B2', 10dk geçerli, wa_link_codes tablosu)
-- 2. Kullanıcı kendi WhatsApp'ından Recla numarasına o kodu yazar
-- 3. 360dialog webhook kodu yakalar → owner.whatsapp_phone = sender
-- 4. Bundan sonra o numaradan gelen her mesaj OWNER chat'i sayılır
--    (lead inbound değil), Reader Claud direkt cevap verir
--
-- handleInbound (whatsapp branch) bu kolonu okur: sender_phone =
-- owners.whatsapp_phone ise = owner mesajı, değilse = lead inbound.

alter table owners
  add column if not exists whatsapp_phone text;

-- Unique partial: aynı telefon iki kullanıcıya bağlanamaz (NULL'lar serbest)
create unique index if not exists owners_whatsapp_phone_uidx
  on owners (whatsapp_phone) where whatsapp_phone is not null;

create table if not exists wa_link_codes (
  code text primary key,
  owner_id uuid not null references owners(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  used_at timestamptz,
  used_by_phone text
);

create index if not exists wa_link_codes_owner_idx
  on wa_link_codes (owner_id);

-- RLS — kullanıcı kendi kodlarını okuyabilsin
alter table wa_link_codes enable row level security;

drop policy if exists "wa_link_codes_owner_read" on wa_link_codes;
create policy "wa_link_codes_owner_read" on wa_link_codes
  for select using (
    owner_id in (
      select id from owners where auth_user_id = auth.uid()
    )
  );
