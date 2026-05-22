-- Recla v1.5 — Channels sistem başına ayrı
--
-- v1.5'in son maddesi: bir kullanıcı birden çok sistem işletirken
-- (Consultant + Reels + SEO + Web + Reklam) her birinin ayrı kanalı
-- olabilsin. Örn: Reyhan Consultant sisteminde gmail-A, Reels'de
-- gmail-B bağlayabilir; sistem değiştikçe ilgili kanalları görür.
--
-- NULL system_id = legacy / tüm sistemler için ortak. Eski kayıtlar
-- bu olarak kalır, kullanıcının bağladığı yeni kanallar active_system_id
-- ile etiketlenir. Dispatcher önce sistem match arar, bulunmazsa
-- NULL fallback yapar.

alter table channels
  add column if not exists system_id text;

create index if not exists channels_owner_system_idx
  on channels (owner_id, system_id);
