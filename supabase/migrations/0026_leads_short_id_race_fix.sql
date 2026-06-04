-- Recla — leads.short_id race fix
--
-- 0022'deki trigger SELECT max() ile sequence üretiyordu. İki paralel insert
-- aynı anda max'i okursa (örn. recla_search_leads paralel 5 lead insert),
-- her ikisi de aynı next_id'yi alıp duplicate violation veriyor.
--
-- Çözüm: per-owner advisory lock (transaction süresince).
-- pg_advisory_xact_lock(hashtext(owner_id::text)) → aynı owner için
-- concurrent insert'ler sıraya girer, farklı owner'lar engellenmez.

create or replace function set_lead_short_id() returns trigger
language plpgsql as $$
begin
  if NEW.short_id is null then
    -- Per-owner advisory lock — transaction süresince
    perform pg_advisory_xact_lock(hashtextextended(NEW.owner_id::text, 0));
    select coalesce(max(short_id), 0) + 1 into NEW.short_id
    from leads where owner_id = NEW.owner_id;
  end if;
  return NEW;
end;
$$;

-- Trigger zaten 0022'de var, fonksiyonun yeni body'sini kullanır.
