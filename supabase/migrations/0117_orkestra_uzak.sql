-- ============================================================================
-- 0117 · Uzaktan orkestra paneli (recla.app/app/recla) · durum, komut kuyruğu, denetim (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- Söz (The Reader, 20 Kas 2026, birebir, recla-bilinc#606): «Kimse oraya ulaşamasın. Oraya ulaşmanın tek yolu recla app
-- slash app mobil domainden … yusuf@reclaapp adresiyle, Google hesabıyla» · «bunun gibi sana bir sürü benim kullanıcı iş
-- ortaklarım var».
--
-- Akış: Mac'teki ajan (uzak-ajan/ajan.py) yalnız DIŞA bağlanır, yerel panelin anlık görüntüsünü orkestra_durum'a yazar,
-- orkestra_komut'tan bekleyen komutları çeker, sonucu yazar. Tarayıcı yalnız orkestra-uzak Edge Function'ını çağırır.
-- Üç tabloya da tarayıcı (anon/authenticated) erişemez: RLS açık, ilke YOK, yetkiler geri alındı; yalnız service_role
-- (Edge Function) okur/yazar.
--
-- Çok kiracılı: owner_id = owners.id (kiracı). Kiracı → izinli Google sub ve ajan anahtarı eşlemesi Edge Function
-- ortamındadır (ORKESTRA_KIRACILAR); bu göç sır taşımaz.
--
-- Uygulama: begin; \i 0117_orkestra_uzak.sql; commit;   (idempotent; iki kez koşmak zararsız)
-- Geri alma: drop table if exists orkestra_komut, orkestra_durum cascade;  (orkestra_denetim append-only; bırakılır)
-- ============================================================================

-- ── 1 · Son anlık görüntü: kiracı başına tek satır ──────────────────────────
create table if not exists orkestra_durum (
  owner_id    uuid primary key references owners(id) on delete cascade,
  anlik       jsonb not null default '{}'::jsonb,
  guncellendi timestamptz not null default now(),
  constraint orkestra_durum_boyut_chk check (pg_column_size(anlik) <= 2 * 1024 * 1024)
);

-- ── 2 · Komut kuyruğu: tek kullanımlık (nonce unique), 120 sn geçerli ────────
create table if not exists orkestra_komut (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references owners(id) on delete cascade,
  uc              text not null,
  govde           jsonb not null default '{}'::jsonb,
  nonce           text not null unique,
  durum           text not null default 'bekliyor',
  sonuc           jsonb,
  olusturuldu     timestamptz not null default now(),
  son_gecerlilik  timestamptz not null,
  alindi          timestamptz,
  bitti           timestamptz,
  constraint orkestra_komut_uc_chk check (uc in ('yorum','ust','yeni','durdur','devam','igne','sohbet','baglilar')),
  constraint orkestra_komut_durum_chk check (durum in ('bekliyor','alindi','tamam','hata','reddedildi','suresi_gecti')),
  constraint orkestra_komut_nonce_chk check (nonce ~ '^[A-Za-z0-9_-]{16,64}$'),
  constraint orkestra_komut_sure_chk check (son_gecerlilik > olusturuldu and son_gecerlilik <= olusturuldu + interval '120 seconds'),
  constraint orkestra_komut_govde_chk check (pg_column_size(govde) <= 32 * 1024)
);
create index if not exists orkestra_komut_bekleyen_idx on orkestra_komut (owner_id, olusturuldu) where durum = 'bekliyor';
create index if not exists orkestra_komut_son_idx on orkestra_komut (owner_id, olusturuldu desc);

-- ── 3 · Denetim: her eylem bir satır, append-only ───────────────────────────
create table if not exists orkestra_denetim (
  id          bigint generated always as identity primary key,
  owner_id    uuid,
  kim         text not null,
  eylem       text not null,
  sonuc       text not null,
  ayrinti     jsonb not null default '{}'::jsonb,
  olusturuldu timestamptz not null default now(),
  constraint orkestra_denetim_kim_chk check (kim in ('tarayici','ajan','yetkisiz'))
);
create index if not exists orkestra_denetim_zaman_idx on orkestra_denetim (olusturuldu desc);

create or replace function orkestra_denetim_append_only() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception 'orkestra_denetim append-only: UPDATE/DELETE yasak' using errcode = 'insufficient_privilege';
end $$;

drop trigger if exists orkestra_denetim_append_only_trg on orkestra_denetim;
create trigger orkestra_denetim_append_only_trg before update or delete on orkestra_denetim
  for each row execute function orkestra_denetim_append_only();
revoke all on function orkestra_denetim_append_only() from public, anon, authenticated;

-- ── 4 · Tarayıcıya kapalı: RLS açık, ilke yok, yetki yok ─────────────────────
alter table orkestra_durum   enable row level security;
alter table orkestra_komut   enable row level security;
alter table orkestra_denetim enable row level security;
alter table orkestra_durum   force row level security;
alter table orkestra_komut   force row level security;
alter table orkestra_denetim force row level security;
revoke all on orkestra_durum, orkestra_komut, orkestra_denetim from public, anon, authenticated;
grant select, insert, update on orkestra_durum, orkestra_komut to service_role;
grant select, insert on orkestra_denetim to service_role;

-- ── Doğrulama: tarayıcı rolleri için ilke ya da yetki kalmışsa göç düşer ─────
do $$
begin
  if exists (select 1 from pg_policies where tablename in ('orkestra_durum','orkestra_komut','orkestra_denetim')) then
    raise exception '0117: orkestra tablolarında ilke olmamalı (yalnız service_role)';
  end if;
  if exists (select 1 from information_schema.role_table_grants
             where table_name in ('orkestra_durum','orkestra_komut','orkestra_denetim') and grantee in ('anon','authenticated','PUBLIC')) then
    raise exception '0117: anon/authenticated yetkisi kalmış';
  end if;
end $$;
