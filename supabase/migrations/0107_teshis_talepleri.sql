-- ============================================================================
-- 0107 — TEŞHİS TALEPLERİ: 4 adımlı teşhis talebi formunun kayıt satırı (huni adım 2)
-- ============================================================================
-- Karar: S3 huni iskeleti (Bilinc/orkestra/plan-anlik/20261011-S3-HUNI-ISKELETI.md) §2a alan listesi +
-- §2b kayıt satırı · onarım fişi 13 Eki (K4 form → webhook → tablo · K12 e-posta zorunlu) · DKS §AY-ek
-- (site adresi + "Sitem yok") · DKS §BU4 (14 Eki): web sitesi yeni teklifte ZORUNLU DEĞİL (ikisi de boş olabilir).
-- Kaynak İzi: tyFjpIeg ASR:84 "save that in our table so that we can track the contact requests" ·
--   reNTvFS0 E:45 "every prospect goes into a tracker." · FDoOKmmI ASR:124 (ad + soyad + e-posta) ·
--   QQgT5OU0 ASR:121 (sektör · darboğaz · ekip).
--
-- NEDEN AYRI TABLO (leads'e sütun değil): her gönderim bir TALEP satırıdır (aynı kişi iki kez isteyebilir;
-- leads telefonla tekilleşir, n8n teshis-formu "mevcut" CTE'si). Satır lead'e bağlanır; huni durumu
-- (talep → arandı → randevu → görüşme → teklif → ödeme → onboarding → kurulum, §2b) talep başına izlenir.
-- 0087 isletme_teshis_talepleri BAŞKA akışın (isletme-tanisi, 90 gün, telefonsuz) tablosudur; karıştırılmaz.
--
-- KİM YAZAR: yalnız n8n `teshis-formu` (form_surum 2 gövdesi) ve `cal-booking` (randevu_zamani + durum),
-- servis rolüyle. Anon/authenticated dokunmaz.
-- RIZA: metin bu tabloda YOK; yalnız sürüm adı (sunucu sabiti TESHIS_RIZA_SURUMU) + zaman. Metin [RESMİ]
-- belge fişinden gelir (iskelet §5).
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh (tüm göçler sıfırdan) + supabase/tests/teshis_talep_sinama.py
--   canlı (UYGULANDIKTAN SONRA, salt okuma):
--     select count(*) from teshis_talepleri;                                       -- 0
--     select relrowsecurity from pg_class where relname = 'teshis_talepleri';      -- t
-- ## ROLLBACK
--   drop table if exists teshis_talepleri;   -- başka nesne bu tabloya bağlı değil
-- ============================================================================

create table if not exists teshis_talepleri (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references owners(id) on delete cascade,
  lead_id             uuid references leads(id) on delete set null,
  form_surum          smallint not null default 2,
  ad                  text not null check (char_length(ad) between 2 and 80),
  soyad               text not null check (char_length(soyad) between 2 and 80),
  eposta              text not null check (char_length(eposta) between 3 and 254),   -- K12: zorunlu
  telefon             text not null check (telefon ~ '^\+[1-9][0-9]{7,14}$'),       -- E.164
  isletme             text not null check (char_length(isletme) between 2 and 120),
  sehir               text not null check (char_length(sehir) between 2 and 80),
  sektor              text not null check (char_length(sektor) between 1 and 120),
  darbogaz            text not null check (char_length(darbogaz) between 1 and 120),
  ekip                text not null check (char_length(ekip) between 1 and 120),
  site_adresi         text check (site_adresi is null or char_length(site_adresi) between 4 and 300),
  sitem_yok           boolean not null default false,
  riza_zamani         timestamptz not null,
  riza_metni_surumu   text not null check (char_length(riza_metni_surumu) between 1 and 80),
  iys_eposta          boolean not null default false,
  kaynak_sayfa        text,                         -- form sayfası (kanıt URL'si)
  olay_yer            text,                         -- CTA yeri (data-olay-yer)
  durum               text not null default 'talep'
                      check (durum in ('talep','arandi','randevu','gorusme','teklif','odeme','onboarding','kurulum','kapandi')),
  randevu_zamani      timestamptz,                  -- cal-booking (huni adım 4)
  arama_ozeti         text,                         -- huni adım 6b
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint sitem_yoksa_adres_yok check (not sitem_yok or site_adresi is null)
);

create index if not exists teshis_talepleri_owner_durum_idx on teshis_talepleri (owner_id, durum, created_at);
create index if not exists teshis_talepleri_lead_idx on teshis_talepleri (lead_id, created_at desc);

alter table teshis_talepleri enable row level security;
revoke all on table teshis_talepleri from public, anon, authenticated;
grant select, insert, update, delete on table teshis_talepleri to service_role;

comment on table teshis_talepleri is
  '4 adımlı teşhis talebi formunun satırı (S3 huni adım 2): iletişim + 3 soru + site/sitem yok + rıza sürümü; durum ve randevu huni boyunca güncellenir. Göç 0107.';

-- ── öz-denetim ──────────────────────────────────────────────────────────────
do $$
declare
  v_rls boolean;
  v_anon boolean;
begin
  select relrowsecurity into v_rls from pg_class where oid = 'teshis_talepleri'::regclass;
  if not coalesce(v_rls, false) then
    raise exception '0107: teshis_talepleri RLS kapalı';
  end if;
  select has_table_privilege('anon', 'teshis_talepleri', 'select') into v_anon;
  if v_anon then
    raise exception '0107: anon teshis_talepleri okuyabiliyor';
  end if;
end $$;
