-- Recla — channels.active toggle + per-owner seed
-- "Connection exists" (channels.status='connected') is separate from
-- "channel currently sends right now" (channels.active=true). Owner can
-- pause WhatsApp/Email/Instagram from Settings without tearing down the
-- underlying OAuth / 360dialog wiring.

alter table channels
  add column if not exists active boolean default true not null;

-- Seed three channel rows for every new owner so the Settings UI has a
-- stable list to bind to (no UI null-handling needed on the frontend).
create or replace function seed_owner_channels() returns trigger
language plpgsql as $$
begin
  insert into channels (owner_id, type, status, active) values
    (new.id, 'whatsapp',  'disconnected', false),
    (new.id, 'instagram', 'disconnected', false),
    (new.id, 'email',     'disconnected', false)
  on conflict (owner_id, type) do nothing;
  return new;
end $$;

drop trigger if exists trg_owners_seed_channels on owners;
create trigger trg_owners_seed_channels
  after insert on owners
  for each row execute function seed_owner_channels();

-- Backfill: existing owners get any missing channel rows.
insert into channels (owner_id, type, status, active)
select o.id, t::channel_type, 'disconnected'::channel_status, false
from owners o
cross join unnest(array['whatsapp','instagram','email']) t
on conflict (owner_id, type) do nothing;
