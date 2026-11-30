-- 0122 · Orkestra onay jetonu (recla-bilinc#839, G9) · canlıda (recla-prod, 30 Kas 2026; schema_migrations 20261130000122)
-- Onay kartının "evet"i: 5 dk ömürlü, tek kullanımlık, HMAC imzalı jeton. Jetonun kendisi saklanmaz, yalnız sha256 özeti.
-- 0117 düzeni: RLS açık, ilke yok, tarayıcı rollerine yetki yok; yalnız service_role. 120 sn komut kuralına dokunulmaz.
-- Geri alma: drop table if exists orkestra_onay; komut uç listesi 0117'deki haline döner.

alter table orkestra_komut drop constraint if exists orkestra_komut_uc_chk;
alter table orkestra_komut add constraint orkestra_komut_uc_chk
  check (uc in ('yorum','ust','yeni','durdur','devam','igne','sohbet','baglilar','onay'));

create table if not exists orkestra_onay (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references owners(id) on delete cascade,
  ozet            text not null unique,
  kart            text not null,
  eylem           text not null,
  durum           text not null default 'bekliyor',
  olusturuldu     timestamptz not null default now(),
  son_gecerlilik  timestamptz not null,
  kullanildi      timestamptz,
  constraint orkestra_onay_ozet_chk check (ozet ~ '^[0-9a-f]{64}$'),
  constraint orkestra_onay_kart_chk check (length(kart) between 1 and 160 and length(eylem) between 1 and 120),
  constraint orkestra_onay_durum_chk check (durum in ('bekliyor','kullanildi','suresi_gecti','reddedildi')),
  constraint orkestra_onay_sure_chk check (son_gecerlilik > olusturuldu and son_gecerlilik <= olusturuldu + interval '300 seconds'),
  constraint orkestra_onay_tek_chk check ((durum = 'kullanildi') = (kullanildi is not null))
);
create index if not exists orkestra_onay_son_idx on orkestra_onay (owner_id, olusturuldu desc);

alter table orkestra_onay enable row level security;
alter table orkestra_onay force row level security;
revoke all on orkestra_onay from public, anon, authenticated;
grant select, insert, update on orkestra_onay to service_role;

do $$
declare
  r text;
begin
  if exists (select 1 from pg_policies where tablename = 'orkestra_onay') then
    raise exception '0122: orkestra_onay tablosunda ilke olmamalı (yalnız service_role)';
  end if;
  foreach r in array array['anon','authenticated'] loop
    if not exists (select 1 from pg_roles where rolname = r) then continue; end if;
    if has_table_privilege(r, 'orkestra_onay', 'select,insert,update,delete,truncate,references,trigger') then
      raise exception '0122: % rolünün orkestra_onay yetkisi kalmış', r;
    end if;
  end loop;
end $$;
