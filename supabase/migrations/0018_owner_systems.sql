-- Recla v1.5 — owner.meta.recla_systems
--
-- Sistemler: bir owner birden çok 'sistem' işletebilir. Her sistem
-- ayrı bir Recla varyantı: Consultant (default = mevcut), Reels
-- (kısa video yönetimi), SEO (içerik + ranking), Web (site satış),
-- Reklam (Meta/Google ads ops).
--
-- v1.5 başlangıcı: data taşıyıcı olarak owner.meta.recla_systems
-- (JSONB array). İleride ayrı tablo gerekirse migrate edilir.
--
-- Format:
--   recla_systems: [
--     { id, kind: 'consultant'|'reels'|'seo'|'web'|'ads',
--       name, plan (JSON), active, created_at, channels: [...] }
--   ]
--   active_system_id: hangisi aktif (chat + arama bağlamı)
--
-- Migration zorunlu değil — JSONB zaten var. Bu file dokümantasyon
-- + indeks niyetiyle hazırlanıyor.

-- Aktif sistem hızlı lookup için (opsiyonel, lazım olunca kullanılır)
create index if not exists owners_active_system_idx
  on owners ((meta->>'active_system_id'))
  where meta ? 'active_system_id';

-- Sistem sayısı için yardımcı view (admin stats için)
-- (view şimdilik atla — gerek yok)
