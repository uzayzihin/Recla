-- Recla v2 — Lead short_id (per-owner sequence)
--
-- UUID'ler WA komutlarında pratiksiz (/lead 64a8e9b2-... yazılmaz).
-- Her kullanıcının kendi sıralı sayacı: 1, 2, 3, ... Lead silinince
-- boşluk kalır (gap'leri doldurmuyoruz), eski numara yeniden
-- kullanılmıyor (audit clarity).
--
-- WA komutları: /lead N, /lead N kazandı X, /mesaj N "...", /onay N

alter table leads
  add column if not exists short_id int;

create unique index if not exists leads_owner_short_uniq
  on leads (owner_id, short_id) where short_id is not null;

-- Trigger: insert'te short_id boşsa otomatik next sequence
create or replace function set_lead_short_id() returns trigger
language plpgsql as $$
begin
  if NEW.short_id is null then
    select coalesce(max(short_id), 0) + 1 into NEW.short_id
    from leads where owner_id = NEW.owner_id;
  end if;
  return NEW;
end;
$$;

drop trigger if exists leads_short_id_set on leads;
create trigger leads_short_id_set
  before insert on leads
  for each row execute function set_lead_short_id();

-- Backfill mevcut lead'ler için: per-owner, created_at sırasına göre
-- 1, 2, 3... numaralandır.
with ranked as (
  select id, owner_id,
    row_number() over (partition by owner_id order by created_at, id) as rn
  from leads where short_id is null
)
update leads l
set short_id = r.rn
from ranked r
where l.id = r.id;
