-- ============================================================================
-- P4-06 · Recla'nın KENDİ teşhis randevusu + CRM arka ucu · TASLAK (göç DEĞİL)
-- ============================================================================
-- supabase/taslak/ altında: migrations/ dışında, canlıya uygulanmaz. Göç olarak girmesi kullanıcının
-- "evet" sözünü bekler (numara birleşme anında). Ön koşul: P3-09 profiles.sql (public.profiles +
-- profil_ac tetik çifti) — Bilinc/orkestra/plan-anlik/20261011-FABRIKA-YURUTME/kosu/P3-09/profiles.sql.
-- Görünüm (ekran) YOK: /app ve m/app tasarımına dokunulmaz (kullanıcı kuralı); ekran işi kullanıcıya sorulur.
--
-- Ders (fabrika satırları A169 A172 A174 A175 A176 A178 · Backend Booking CRM):
--  A169 Wxi5vXCh ASR:16/:19 "from the admin, we are going to crude our database, create, read, update,
--       and delete." — seans türleri · konum · gün/saat · kalan yer.
--  A174 zioVy0ty ASR:20-24 önce tüm tablolar, sonra giriş/roller; kareler-ocr :323 yeni kullanıcıya
--       rollü profil (P3-09 profil_ac). Admin rolü Recla'da 0098 pcs_yoneticiler + pcs_yonetici_mi().
--  A175 NRoMDNpz OCR:360 özel bucket + imzalı URL → profil resmi özel bucket'ta, RLS'li.
--  A176 j561jzs5 ASR:7 arayüzden önce bütün tablolar · BbuLZKd8 ASR:4 "avoid removing any columns"
--       → bu taslak yalnız EKLER (create if not exists · add column if not exists), silme 0.
--  A178 rXr1tswR ASR:9/:568 görseller proje klasörüne değil bucket'a; public bucket yalnız select.
--
-- Recla'ya uyarlama [TÜRETİLDİ]:
--  · S3 huni adım 4 (takvim) Cal.com'la çalışıyor (api/teshis.js CAL_BOOKING_URL). İkinci takvim kaynağı
--    açılmaz: teshis_randevulari hem Recla'nın kendi yuvalarını (kaynak 'recla') hem takvim webhook'undan
--    gelen kaydı (kaynak 'cal', dis_kimlik benzersiz) tutar → A189 takvim webhook → tablo ile aynı hedef.
--  · Kalan yer sayılmaz, hesaplanır (görünüm); yarış koşulu RPC'de satır kilidiyle kapanır.
--  · Doğrudan yazım 0 (0098 kararıyla aynı): kullanıcı randevuyu yalnız randevu_al() RPC'siyle alır;
--    admin CRUD RLS'le (pcs_yonetici_mi()).
-- ============================================================================

-- ── 1 · Tablolar (A169 · A176) ──────────────────────────────────────────────
create table if not exists public.teshis_seans_turleri (
  id          uuid primary key default gen_random_uuid(),
  ad          text not null check (length(btrim(ad)) between 1 and 80),
  sure_dk     int  not null default 15 check (sure_dk between 5 and 240),
  aktif       boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.teshis_slotlari (
  id             uuid primary key default gen_random_uuid(),
  seans_turu_id  uuid not null references public.teshis_seans_turleri (id),
  baslangic      timestamptz not null,
  bitis          timestamptz not null,
  konum          text not null default 'cevrimici' check (konum in ('cevrimici', 'yuz_yuze', 'telefon')),
  adres          text,
  kapasite       int  not null default 1 check (kapasite between 1 and 20),
  iptal          boolean not null default false,
  created_at     timestamptz not null default now(),
  check (bitis > baslangic),
  check (konum <> 'yuz_yuze' or adres is not null)
);
create index if not exists teshis_slotlari_zaman_idx on public.teshis_slotlari (baslangic) where not iptal;

create table if not exists public.teshis_randevulari (
  id            uuid primary key default gen_random_uuid(),
  slot_id       uuid references public.teshis_slotlari (id),
  kaynak        text not null default 'recla' check (kaynak in ('recla', 'cal')),
  dis_kimlik    text,                                -- takvim sağlayıcısının randevu kimliği (kaynak 'cal')
  kullanici_id  uuid references auth.users (id),
  ad            text not null check (length(btrim(ad)) between 1 and 120),
  eposta        text not null check (eposta = lower(btrim(eposta)) and eposta ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefon       text,
  durum         text not null default 'alindi' check (durum in ('alindi', 'iptal', 'geldi', 'gelmedi')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (kaynak <> 'recla' or slot_id is not null),
  check (kaynak <> 'cal' or dis_kimlik is not null)
);
create unique index if not exists teshis_randevulari_dis_tek
  on public.teshis_randevulari (kaynak, dis_kimlik) where dis_kimlik is not null;
create unique index if not exists teshis_randevulari_slot_eposta_tek
  on public.teshis_randevulari (slot_id, eposta) where durum = 'alindi';

-- Kalan yer: saklanmaz, hesaplanır (A169 "kalan yer").
create or replace view public.teshis_slot_doluluk with (security_invoker = true) as
  select s.id as slot_id, s.seans_turu_id, s.baslangic, s.bitis, s.konum, s.kapasite,
         s.kapasite - count(r.id) filter (where r.durum = 'alindi') as kalan_yer
    from public.teshis_slotlari s
    left join public.teshis_randevulari r on r.slot_id = s.id
   where not s.iptal
   group by s.id;

-- ── 2 · Rol (A174): admin = 0098 pcs_yonetici_mi(); kullanıcı = profiles ────
create or replace function public.benim_rolum() returns text
language sql stable security definer set search_path = public, pg_catalog as $$
  select case when auth.uid() is null then 'anon'
              when public.pcs_yonetici_mi() then 'admin'
              else 'user' end
$$;
revoke all on function public.benim_rolum() from public;
grant execute on function public.benim_rolum() to anon, authenticated;

-- ── 3 · Randevu alma RPC (tek yazım yolu; yarışa kilit) ─────────────────────
create or replace function public.randevu_al(p_slot uuid, p_ad text, p_eposta text, p_telefon text default null)
returns uuid
language plpgsql security definer set search_path = public, pg_catalog as $$
declare s public.teshis_slotlari%rowtype; dolu int; yeni uuid;
begin
  select * into s from public.teshis_slotlari where id = p_slot for update;
  if not found or s.iptal then
    raise exception 'P4-06: yuva yok ya da iptal' using errcode = 'no_data_found';
  end if;
  if s.baslangic <= now() then
    raise exception 'P4-06: geçmiş yuvaya randevu alınmaz' using errcode = 'check_violation';
  end if;
  select count(*) into dolu from public.teshis_randevulari where slot_id = p_slot and durum = 'alindi';
  if dolu >= s.kapasite then
    raise exception 'P4-06: yuva dolu' using errcode = 'check_violation';
  end if;
  insert into public.teshis_randevulari (slot_id, kaynak, kullanici_id, ad, eposta, telefon)
  values (p_slot, 'recla', auth.uid(), btrim(p_ad), lower(btrim(p_eposta)), nullif(btrim(p_telefon), ''))
  returning id into yeni;
  return yeni;
end $$;
revoke all on function public.randevu_al(uuid, text, text, text) from public, anon;
grant execute on function public.randevu_al(uuid, text, text, text) to authenticated, service_role;

-- ── 4 · RLS (A169 admin CRUD · kullanıcı yalnız kendi randevusu) ────────────
alter table public.teshis_seans_turleri enable row level security;
alter table public.teshis_slotlari      enable row level security;
alter table public.teshis_randevulari   enable row level security;
revoke all on public.teshis_seans_turleri, public.teshis_slotlari, public.teshis_randevulari from anon, authenticated;
grant select, insert, update on public.teshis_seans_turleri, public.teshis_slotlari to authenticated;
grant select, update on public.teshis_randevulari to authenticated;
grant select on public.teshis_slot_doluluk to authenticated;

drop policy if exists seans_oku on public.teshis_seans_turleri;
create policy seans_oku on public.teshis_seans_turleri for select to authenticated
  using (aktif or public.pcs_yonetici_mi());
drop policy if exists seans_admin_yaz on public.teshis_seans_turleri;
create policy seans_admin_yaz on public.teshis_seans_turleri for insert to authenticated
  with check (public.pcs_yonetici_mi());
drop policy if exists seans_admin_guncelle on public.teshis_seans_turleri;
create policy seans_admin_guncelle on public.teshis_seans_turleri for update to authenticated
  using (public.pcs_yonetici_mi()) with check (public.pcs_yonetici_mi());

drop policy if exists slot_oku on public.teshis_slotlari;
create policy slot_oku on public.teshis_slotlari for select to authenticated
  using ((not iptal and baslangic > now()) or public.pcs_yonetici_mi());
drop policy if exists slot_admin_yaz on public.teshis_slotlari;
create policy slot_admin_yaz on public.teshis_slotlari for insert to authenticated
  with check (public.pcs_yonetici_mi());
drop policy if exists slot_admin_guncelle on public.teshis_slotlari;
create policy slot_admin_guncelle on public.teshis_slotlari for update to authenticated
  using (public.pcs_yonetici_mi()) with check (public.pcs_yonetici_mi());

drop policy if exists randevu_kendi_oku on public.teshis_randevulari;
create policy randevu_kendi_oku on public.teshis_randevulari for select to authenticated
  using (kullanici_id = auth.uid() or public.pcs_yonetici_mi());
drop policy if exists randevu_admin_guncelle on public.teshis_randevulari;
create policy randevu_admin_guncelle on public.teshis_randevulari for update to authenticated
  using (public.pcs_yonetici_mi()) with check (public.pcs_yonetici_mi());
-- Silme politikası YOK: iptal = durum 'iptal' (Recla silme yok kuralı).

-- ── 5 · Profil resmi: özel bucket + RLS (A175) ──────────────────────────────
alter table public.profiles add column if not exists resim_yolu text
  check (resim_yolu is null or resim_yolu ~ '^[0-9a-f-]{36}/[^/]+$');
grant update (resim_yolu) on public.profiles to authenticated;

insert into storage.buckets (id, name, public) values ('profil-resimleri', 'profil-resimleri', false)
  on conflict (id) do nothing;
drop policy if exists "profil-resimleri kendi oku" on storage.objects;
create policy "profil-resimleri kendi oku" on storage.objects for select to authenticated
  using (bucket_id = 'profil-resimleri' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "profil-resimleri kendi yukle" on storage.objects;
create policy "profil-resimleri kendi yukle" on storage.objects for insert to authenticated
  with check (bucket_id = 'profil-resimleri' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "profil-resimleri kendi guncelle" on storage.objects;
create policy "profil-resimleri kendi guncelle" on storage.objects for update to authenticated
  using (bucket_id = 'profil-resimleri' and (storage.foldername(name))[1] = auth.uid()::text);
-- Okuma tarayıcıya imzalı URL ile (istemci createSignedUrl); bucket public değil.

-- ── 6 · Site görselleri: public bucket, yalnız select (A178) ────────────────
insert into storage.buckets (id, name, public) values ('recla-gorseller', 'recla-gorseller', true)
  on conflict (id) do nothing;
drop policy if exists "recla-gorseller herkes okur" on storage.objects;
create policy "recla-gorseller herkes okur" on storage.objects for select
  using (bucket_id = 'recla-gorseller');
drop policy if exists "recla-gorseller admin yukler" on storage.objects;
create policy "recla-gorseller admin yukler" on storage.objects for insert to authenticated
  with check (bucket_id = 'recla-gorseller' and public.pcs_yonetici_mi());
-- Görsel URL'si ortam değişkenine (deploy'da kaybolmaz, rXr1tswR ASR:9); değer bu dosyada yok.
