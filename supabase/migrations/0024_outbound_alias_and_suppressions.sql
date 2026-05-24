-- Recla v1 mail altyapısı — Resend + n8n hibrit geçişi.
--
-- Her sistem Recla altyapısından otomatik bir alias alır: <slug>@send.recla.app.
-- Lead inbox'ında "<system_name> <pcs@send.recla.app>" görür. Reply-To
-- alias+lead_id@send.recla.app — Recla inbound webhook yakalar, hem messages
-- tablosuna inbound yazar hem kullanıcının kendi inbox'una forward eder.
--
-- Mevcut systems modeli: owners.meta.recla_systems JSONB array. Alias
-- çakışma kontrolü için ayrı bir lookup tablosu (system_aliases).

-- 1. system_aliases — outbound alias eşleme + çakışma kontrolü
create table if not exists system_aliases (
  alias       text primary key,
  owner_id    uuid not null references owners (id) on delete cascade,
  system_id   text not null,                  -- recla_systems[i].id (JSONB uuid string)
  domain      text not null default 'send.recla.app',
  created_at  timestamptz default now()
);

create index if not exists idx_system_aliases_owner on system_aliases (owner_id);
create index if not exists idx_system_aliases_system on system_aliases (owner_id, system_id);

-- 2. email_suppressions — bounce/unsubscribe/complaint olmuş adresler.
--    Her gönderim öncesi suppression check yapılır. Owner-bağımsız (mail adresi
--    temel). Kullanıcının "şu adrese mesaj atmasam mı" listesi.
create table if not exists email_suppressions (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  reason      text not null check (reason in ('hard_bounce','soft_bounce_max','complaint','unsubscribe','manual')),
  metadata    jsonb default '{}'::jsonb,
  owner_id    uuid references owners (id) on delete set null,  -- hangi owner'ın gönderiminde geldi (audit)
  created_at  timestamptz default now()
);

create unique index if not exists ux_email_suppressions_email
  on email_suppressions (lower(email));

create index if not exists idx_email_suppressions_reason
  on email_suppressions (reason);

-- 3. system_replies — n8n inbound webhook debug/audit log.
--    To header 'alias+lead_id@send.recla.app' parse edilip lead'e bağlanır.
--    Asıl reply messages tablosuna inbound olarak yazılır; bu tablo raw payload
--    + parse durumu için audit. "Hangi mail neden eşleşmedi" debug için kritik.
create table if not exists system_replies (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references owners (id) on delete cascade,
  system_id     text,                          -- recla_systems[i].id (parse edildiyse)
  alias         text,                          -- To header'dan parse: pcs@send.recla.app
  lead_id       uuid references leads (id) on delete set null,
  message_id    uuid references messages (id) on delete set null,
  raw_payload   jsonb not null,
  parse_status  text default 'pending' check (parse_status in ('pending','parsed','no_match','error')),
  parse_error   text,
  created_at    timestamptz default now()
);

create index if not exists idx_system_replies_owner on system_replies (owner_id, created_at desc);
create index if not exists idx_system_replies_lead on system_replies (lead_id);
create index if not exists idx_system_replies_status on system_replies (parse_status);

-- 4. generate_outbound_alias — sistem adından kebab-case slug üretir.
--    Türkçe karakter transliteration, çakışma kontrolü (alias-2, alias-3, ...).
--    Recla altyapısı için tek noktadan alias üretimi — n8n + Edge'ten çağrılır.
create or replace function generate_outbound_alias(p_system_name text) returns text as $$
declare
  base_slug text;
  candidate text;
  counter   int := 1;
begin
  -- Türkçe transliteration + ASCII lowercase + kebab-case
  base_slug := lower(translate(p_system_name,
    'çÇğĞıİöÖşŞüÜâÂîÎûÛéÉ',
    'cCgGiIoOsSuUaAiIuUeE'));
  base_slug := regexp_replace(base_slug, '[^a-z0-9]+', '-', 'g');
  base_slug := trim(both '-' from base_slug);

  if length(base_slug) = 0 then base_slug := 'sistem'; end if;
  if length(base_slug) > 40 then base_slug := substring(base_slug, 1, 40); end if;

  candidate := base_slug;
  while exists (select 1 from system_aliases where alias = candidate) loop
    counter := counter + 1;
    candidate := base_slug || '-' || counter;
  end loop;

  return candidate;
end;
$$ language plpgsql;

-- 5. is_email_suppressed — gönderim öncesi tek satır check
create or replace function is_email_suppressed(p_email text) returns boolean as $$
  select exists (select 1 from email_suppressions where lower(email) = lower(p_email));
$$ language sql stable;

-- 6. RLS — kullanıcı sadece kendi alias'larını ve reply log'larını görsün
alter table system_aliases enable row level security;
alter table system_replies enable row level security;
-- email_suppressions admin-only (RLS yok, service role erişir)

drop policy if exists system_aliases_owner_read on system_aliases;
create policy system_aliases_owner_read on system_aliases
  for select using (
    owner_id in (select id from owners where auth_user_id = auth.uid())
  );

drop policy if exists system_replies_owner_read on system_replies;
create policy system_replies_owner_read on system_replies
  for select using (
    owner_id in (select id from owners where auth_user_id = auth.uid())
  );

-- 7. service_role yazma yetkisi (n8n inbound webhook için)
grant insert, update, delete on system_aliases to service_role;
grant insert, update, delete on email_suppressions to service_role;
grant insert, update, delete on system_replies to service_role;

comment on table system_aliases is 'Recla v1 mail altyapısı — sistem başına outbound alias eşlemesi (send.recla.app subdomain).';
comment on table email_suppressions is 'Bounce/unsubscribe/complaint sonrası global suppression list. Her gönderim öncesi check.';
comment on table system_replies is 'n8n inbound webhook audit log — parse durumu + raw payload debug için.';
