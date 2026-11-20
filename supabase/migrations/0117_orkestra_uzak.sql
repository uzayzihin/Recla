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
-- Geri alma: drop table if exists orkestra_komut, orkestra_durum, orkestra_yetkisiz_sayac cascade;
--            drop function if exists orkestra_komut_ekle, orkestra_yetkisiz_kaydet;  (orkestra_denetim append-only; bırakılır)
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

-- ── 3b · Yetkisiz istek sayacı: kaynak (IP HMAC özeti) × dakika; '*' = toplam ──
-- Yetkisiz denetim satırı yalnız kaynak başı ve toplam dakikalık tavanın altındaysa yazılır; fazlası yalnız burada sayılır.
create table if not exists orkestra_yetkisiz_sayac (
  kaynak  text not null,
  dakika  timestamptz not null,
  sayi    integer not null default 0,
  primary key (kaynak, dakika),
  constraint orkestra_yetkisiz_sayac_kaynak_chk check (kaynak = '*' or kaynak ~ '^[0-9a-f]{64}$')
);

create or replace function orkestra_yetkisiz_kaydet(p_kaynak text, p_simdi timestamptz, p_tavan integer, p_genel_tavan integer,
                                                    p_eylem text, p_sonuc text, p_ayrinti jsonb)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_catalog
as $$
declare
  v_dakika timestamptz := date_trunc('minute', p_simdi);
  v_kaynak integer;
  v_genel  integer;
begin
  insert into orkestra_yetkisiz_sayac as s (kaynak, dakika, sayi) values (p_kaynak, v_dakika, 1)
    on conflict (kaynak, dakika) do update set sayi = s.sayi + 1 returning s.sayi into v_kaynak;
  insert into orkestra_yetkisiz_sayac as s (kaynak, dakika, sayi) values ('*', v_dakika, 1)
    on conflict (kaynak, dakika) do update set sayi = s.sayi + 1 returning s.sayi into v_genel;
  if v_kaynak > p_tavan or v_genel > p_genel_tavan then
    return false;
  end if;
  insert into orkestra_denetim (owner_id, kim, eylem, sonuc, ayrinti)
    values (null, 'yetkisiz', left(p_eylem, 120), left(p_sonuc, 60),
            coalesce(p_ayrinti, '{}'::jsonb) || jsonb_build_object('kaynak', p_kaynak, 'kaynak_dakika_sayi', v_kaynak));
  return true;
end $$;

-- ── 3c · Komut ekleme: hız sınırı atomik (kiracı kilidi + sayım + ekleme tek işlemde) ──
create or replace function orkestra_komut_ekle(p_owner uuid, p_uc text, p_govde jsonb, p_nonce text,
                                               p_olusturuldu timestamptz, p_son timestamptz, p_tavan integer)
returns table (o_sonuc text, o_id uuid, o_sayi integer)
language plpgsql
security invoker
set search_path = public, pg_catalog
as $$
declare
  v_sayi integer;
  v_id   uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('orkestra_komut:' || p_owner::text, 0));
  select count(*) into v_sayi from orkestra_komut k
   where k.owner_id = p_owner and k.olusturuldu >= p_olusturuldu - interval '60 seconds';
  if v_sayi >= p_tavan then
    return query select 'hiz'::text, null::uuid, v_sayi;
    return;
  end if;
  begin
    insert into orkestra_komut (owner_id, uc, govde, nonce, durum, olusturuldu, son_gecerlilik)
      values (p_owner, p_uc, p_govde, p_nonce, 'bekliyor', p_olusturuldu, p_son)
      returning orkestra_komut.id into v_id;
  exception when unique_violation then
    return query select 'tekrar'::text, null::uuid, v_sayi;
    return;
  end;
  return query select 'tamam'::text, v_id, v_sayi + 1;
end $$;

revoke all on function orkestra_yetkisiz_kaydet(text, timestamptz, integer, integer, text, text, jsonb) from public, anon, authenticated;
revoke all on function orkestra_komut_ekle(uuid, text, jsonb, text, timestamptz, timestamptz, integer) from public, anon, authenticated;
grant execute on function orkestra_yetkisiz_kaydet(text, timestamptz, integer, integer, text, text, jsonb) to service_role;
grant execute on function orkestra_komut_ekle(uuid, text, jsonb, text, timestamptz, timestamptz, integer) to service_role;

-- ── 4 · Tarayıcıya kapalı: RLS açık, ilke yok, yetki yok ─────────────────────
alter table orkestra_durum   enable row level security;
alter table orkestra_komut   enable row level security;
alter table orkestra_denetim enable row level security;
alter table orkestra_yetkisiz_sayac enable row level security;
alter table orkestra_durum   force row level security;
alter table orkestra_komut   force row level security;
alter table orkestra_denetim force row level security;
alter table orkestra_yetkisiz_sayac force row level security;
revoke all on orkestra_durum, orkestra_komut, orkestra_denetim, orkestra_yetkisiz_sayac from public, anon, authenticated;
grant select, insert, update on orkestra_durum, orkestra_komut, orkestra_yetkisiz_sayac to service_role;
grant select, insert on orkestra_denetim to service_role;

-- ── Doğrulama: tarayıcı rolleri için ilke ya da yetki kalmışsa göç düşer ─────
-- has_table_privilege rol üyeliğini ve PUBLIC'i de hesaba katar (information_schema yalnız doğrudan yetkiyi gösterir).
do $$
declare
  t text;
  r text;
begin
  if exists (select 1 from pg_policies
             where tablename in ('orkestra_durum','orkestra_komut','orkestra_denetim','orkestra_yetkisiz_sayac')) then
    raise exception '0117: orkestra tablolarında ilke olmamalı (yalnız service_role)';
  end if;
  foreach r in array array['anon','authenticated'] loop
    if not exists (select 1 from pg_roles where rolname = r) then continue; end if;
    foreach t in array array['orkestra_durum','orkestra_komut','orkestra_denetim','orkestra_yetkisiz_sayac'] loop
      if has_table_privilege(r, t, 'select,insert,update,delete,truncate,references,trigger') then
        raise exception '0117: % rolünün % tablosunda yetkisi kalmış', r, t;
      end if;
    end loop;
    if has_function_privilege(r, 'orkestra_komut_ekle(uuid, text, jsonb, text, timestamptz, timestamptz, integer)', 'execute')
       or has_function_privilege(r, 'orkestra_yetkisiz_kaydet(text, timestamptz, integer, integer, text, text, jsonb)', 'execute') then
      raise exception '0117: % rolü orkestra işlevlerini çağırabiliyor', r;
    end if;
  end loop;
end $$;
