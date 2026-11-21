-- ============================================================================
-- 0118 · Vaka sayfası geri bildirimi: «Onaylıyorum» + sesli yorum (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- Söz (The Reader, 21 Kas 2026, birebir, recla-bilinc#785): «vaka sayfasında onaylıyorum veya yorum birakma butonu
-- olsun. Ses kaydetmeye başlasın yorum birakma butonu, sonra kaydolan ses orda gozuksun, onaylaya oyle basabilsin, ya da
-- next move gorup direkt onaylayabilsin.»
-- Mimari (AA): RLS birincil güvenlik katmanı (Admin - Planning [j561jzs5] #24 «Set up **Row Level Security (RLS)** as the
-- primary security layer») · medya Supabase Storage'da (Building A Property Listing Platform, K4guyxQH :69) · RLS tablo
-- ve bucket'a (Profiles Part 1 [NRoMDNpz] #14). Tarayıcı tabloya/bucket'a DOĞRUDAN erişemez: RLS açık, ilke YOK;
-- yalnız vaka-geri Edge Function (service_role) yazar/okur. Vaka anahtarının yalnız SHA-256 özeti vaka_anahtar tablosunda; bu göç sır taşımaz.
-- Uygulama: begin; \i 0118_vaka_geri_bildirim.sql; commit;   (idempotent)
-- Geri alma: drop table if exists vaka_geri_bildirim, vaka_anahtar; delete from storage.buckets where id = 'vaka-ses';
-- ============================================================================

create table if not exists vaka_geri_bildirim (
  id          uuid primary key default gen_random_uuid(),
  vaka        text not null check (vaka ~ '^[a-z0-9-]{2,40}$'),
  tur         text not null check (tur in ('onay', 'ses')),
  adim        text check (char_length(adim) <= 300),          -- onaylanan «Sırada» metni (sayfadan)
  ses_yolu    text check (ses_yolu ~ '^[a-z0-9-]{2,40}/[0-9a-f-]{36}\.(webm|mp4|ogg)$'),
  ses_saniye  numeric(6,1) check (ses_saniye >= 0 and ses_saniye <= 300),
  olusturma   timestamptz not null default now(),
  constraint ses_tur_chk check ((tur = 'ses') = (ses_yolu is not null))
);
create index if not exists vaka_geri_bildirim_vaka_idx on vaka_geri_bildirim (vaka, olusturma desc);

alter table vaka_geri_bildirim enable row level security;
revoke all on vaka_geri_bildirim from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vaka-ses', 'vaka-ses', false, 8388608, array['audio/webm', 'audio/mp4', 'audio/ogg'])
on conflict (id) do nothing;
-- storage.objects üzerinde RLS Supabase'te zaten açık; bu bucket için anon/authenticated ilkesi EKLENMEZ.

-- Vaka başına anahtar özeti (anahtarın kendisi yalnız müşteriye giden bağlantının # kısmında). Tarayıcı erişemez.
create table if not exists vaka_anahtar (
  vaka    text primary key check (vaka ~ '^[a-z0-9-]{2,40}$'),
  ozet    text not null check (ozet ~ '^[0-9a-f]{64}$'),
  olusturma timestamptz not null default now()
);
alter table vaka_anahtar enable row level security;
revoke all on vaka_anahtar from anon, authenticated;
