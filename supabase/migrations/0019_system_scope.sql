-- Recla v1.5 — sistem scope kolonları
--
-- leads / messages / batches her birine system_id text eklenir.
-- Sistem ID'leri owners.meta.recla_systems[].id string formatında
-- (örn 'sys-consultant-default', 'sys-reels-1684234567890').
-- FK kullanılmaz çünkü sistemler JSONB içinde tutuluyor (ileride
-- ayrı tabloya geçilirse FK eklenir).
--
-- NULL = legacy / Consultant fallback (eski veri).
-- Reader Claud yeni insert'lerde owner.meta.active_system_id'yi yazar.

alter table leads
  add column if not exists system_id text;

alter table messages
  add column if not exists system_id text;

alter table batches
  add column if not exists system_id text;

-- Index'ler — sistem-filtreli query'ler hızlı olsun
create index if not exists leads_owner_system_idx
  on leads (owner_id, system_id);

create index if not exists messages_owner_system_idx
  on messages (owner_id, system_id);

create index if not exists batches_owner_system_idx
  on batches (owner_id, system_id);
