-- Recla — owners.plan tier column
-- Tier → channels mapping (frontend & edge function enforce):
--   free     → email
--   pro      → email + instagram
--   business → email + instagram + whatsapp
-- Default 'free' keeps the funnel zero-friction; upgrades happen via
-- billing in v1.5 (Iyzico/Stripe), set here for now.

create type owner_plan as enum ('free', 'pro', 'business');

alter table owners
  add column if not exists plan owner_plan default 'free' not null;

create index if not exists owners_plan_idx on owners (plan);
