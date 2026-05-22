-- Recla — upgrade_requests
--
-- Pilot dönem manuel billing: kullanıcı (Reyhan tipi end-user) "Pro'ya
-- yükselt" veya "Business'a geç" dediğinde bu tabloya bir satır düşer.
-- Platform kullanıcıyı (PCS / uzayzihin@gmail.com) bu kuyruğu görür ve
-- manuel olarak owners.plan'i upgrade eder; Iyzico/Stripe entegrasyonu
-- v1.5'te otomatikleştirir. Bu tablo, billing araç gelene kadar talep
-- kuyruğunu kayıp etmeden tutar.

create table if not exists upgrade_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references owners(id) on delete cascade not null,
  current_plan owner_plan not null,
  target_plan owner_plan not null,
  contact_phone text,
  contact_name text,
  note text,
  status text not null default 'pending',
  created_at timestamptz default now(),
  processed_at timestamptz,
  check (status in ('pending', 'contacted', 'approved', 'rejected', 'cancelled'))
);

create index if not exists upgrade_requests_owner_id_idx on upgrade_requests(owner_id);
create index if not exists upgrade_requests_status_idx on upgrade_requests(status) where status = 'pending';

alter table upgrade_requests enable row level security;

-- Owner can read + create their own upgrade requests.
create policy "owner reads own upgrade requests"
  on upgrade_requests for select
  using (owner_id in (select id from owners where auth_user_id = auth.uid()));

create policy "owner creates own upgrade requests"
  on upgrade_requests for insert
  with check (owner_id in (select id from owners where auth_user_id = auth.uid()));

create policy "owner cancels own pending upgrade requests"
  on upgrade_requests for update
  using (
    owner_id in (select id from owners where auth_user_id = auth.uid())
    and status = 'pending'
  )
  with check (status in ('pending', 'cancelled'));
