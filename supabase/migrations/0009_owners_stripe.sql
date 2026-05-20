-- Recla — owners.stripe_* columns
--
-- Stripe Subscription state'i owners tablosuna doğrudan yazılır:
-- webhook ödeme/abonelik event'leri geldiğinde plan + stripe_status
-- güncellenir. Iyzico (hibrit) eklenirse owners.iyzico_subscription_id
-- diye paralel kolon açılır.

alter table owners
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists stripe_status text;

create index if not exists owners_stripe_customer_idx on owners(stripe_customer_id) where stripe_customer_id is not null;
create index if not exists owners_stripe_subscription_idx on owners(stripe_subscription_id) where stripe_subscription_id is not null;
