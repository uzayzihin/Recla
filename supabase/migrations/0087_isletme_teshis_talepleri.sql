-- ============================================================================
-- 0087 — İŞLETME TEŞHİSİ TALEPLERİ: kutudan alınan iletişim bilgisi (lead), 90 gün
-- ============================================================================
-- Karar: K44 (ders kararları 6, "teşhisten ÖNCE ad+e-posta") · K46 (ders kararları 7, "rıza ayrı,
-- isteğe bağlı") · tasarım Bilinc/recla/kararlar-27eyl/teshis-lead/01-TASARIM.md §4a (şema birebir;
-- yalnız indekslere ad, yetkilere revoke/grant ve öz-denetim eklendi).
--
-- NUMARA (27 Eyl ölçüldü): main'deki en büyük göç 0080. 0081 (#70 palet-app-eposta) ve 0082-0083
-- (#71 h1-h2-konusma-hareket) açık PR'larda; 0084 Bildirim Robotu'na (02-OTURUMLAR:213) ve S22 sayaca
-- (25-CANLI-PLAN:403) ayrılmış; 0085 S23'e, 0086 S24'e ayrılmış (25-CANLI-PLAN:404-405). İlk boş: 0087.
-- Birleştirme anında main'deki en büyük numara 0087'yi geçmişse dosya yeniden numaralanır.
--
-- KİM YAZAR: yalnız n8n akışı `isletme-tanisi` (faz B'de eklenecek "Talep yaz" / "Talep güncelle"
-- düğümleri, servis rolüyle). /api/isletme bu tabloya DOĞRUDAN yazmaz; ad ve e-postayı yalnız
-- LEAD_ALANLARI bayrağı açıkken `iletisim` nesnesiyle n8n'e iletir. Bayrak varsayılan KAPALI.
--
-- BİLEREK KONMAYANLAR (01-TASARIM §4a · 6698 m.4/2-ç "amaçla bağlantılı, sınırlı ve ölçülü"):
--   IP, IP özeti, tarayıcı bilgisi (user_agent), telefon. `leads` tablosuna yazılmaz: saklama
--   rejimi farklı; görüşme başlarsa operatör satırı elle `leads`e taşır.
-- SİLME: pg_cron yok (göçlerde `cron.schedule` 0 sonuç) → ayda bir ELLE, 02-METINLER §6 sorgusu
--   (`silinecek_tarih < now()`). iys_consents satırları o sorguyla silinmez (01-TASARIM §4c).
-- ████ KVKK açık rıza metni YAZILMADI (01-TASARIM §3a: işleme açık rızaya dayandırılmıyor; hukuki
--   sebep §6-S1 hukukçu cevabı bekliyor). Bu tablo rıza METNİ tutmaz, yalnız sürüm adını tutar.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh (tüm göçler sıfırdan) → satır "0087 ✅"
--   canlı (UYGULANDIKTAN SONRA, salt okuma):
--     select count(*) from isletme_teshis_talepleri;                       -- 0
--     select relrowsecurity from pg_class where relname = 'isletme_teshis_talepleri';  -- t
--
-- ## ROLLBACK
--   drop table if exists isletme_teshis_talepleri;   -- başka nesne bu tabloya bağlı değil
-- ============================================================================

create table if not exists isletme_teshis_talepleri (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references owners(id) on delete cascade,  -- Recla satırı (0075 ile aynı seçim)
  ad                  text not null check (char_length(ad) between 2 and 80),
  eposta              text not null check (char_length(eposta) <= 254),      -- küçük harf (api/isletme.js epostaNormalle)
  isletme             text not null check (char_length(isletme) between 2 and 120),
  sehir               text not null check (char_length(sehir) between 2 and 80),
  aydinlatma_surumu   text not null,                 -- sunucu sabiti, istemciden gelmez
  ticari_onay         boolean not null default false,
  onay_surumu         text,                          -- ticari_onay=true ise zorunlu
  onay_ani            timestamptz,
  iys_consent_id      uuid references iys_consents(id) on delete set null,
  kaynak_sayfa        text,                          -- form sayfası (kanıt URL'si)
  durum               text not null default 'alindi'
                      check (durum in ('alindi','teshis_verildi','teshis_hatasi','sonuc_gonderildi')),
  teshis              jsonb,                         -- ekranda gösterilen teşhis; elle e-posta için
  model               text,
  sonuc_gonderim_ani  timestamptz,
  gonderen            text,                          -- elle gönderen kişi
  created_at          timestamptz not null default now(),
  silinecek_tarih     timestamptz not null default (now() + interval '90 days'),
  constraint onay_tutarli check (not ticari_onay or (onay_surumu is not null and onay_ani is not null))
);

create index if not exists isletme_teshis_talepleri_owner_durum_idx
  on isletme_teshis_talepleri (owner_id, durum, created_at);
create index if not exists isletme_teshis_talepleri_silinecek_idx
  on isletme_teshis_talepleri (silinecek_tarih);

-- Politika YOK: yalnız servis rolü. Anon ve authenticated tabloya HİÇ dokunmaz (Supabase varsayılan
-- yetkisi "grant all" verir; geri alınır — 0078 ile aynı desen).
alter table isletme_teshis_talepleri enable row level security;
revoke all on table isletme_teshis_talepleri from public, anon, authenticated;
grant select, insert, update, delete on table isletme_teshis_talepleri to service_role;

comment on table isletme_teshis_talepleri is
  'İşletme Teşhisi kutusundan alınan talep (ad, e-posta, işletme, şehir, teşhis). 90 gün sonra elle silinir. K44/K46 · göç 0087.';

-- ── öz-denetim ──────────────────────────────────────────────────────────────
do $$
declare
  v_rls boolean;
  v_anon boolean;
begin
  select relrowsecurity into v_rls from pg_class where oid = 'isletme_teshis_talepleri'::regclass;
  if not coalesce(v_rls, false) then
    raise exception '0087: RLS açık değil';
  end if;
  select exists (
    select 1 from information_schema.role_table_grants
     where table_name = 'isletme_teshis_talepleri' and grantee in ('anon', 'authenticated')
  ) into v_anon;
  if v_anon then
    raise exception '0087: anon/authenticated yetkisi kaldı';
  end if;
  raise notice '0087 ✅ isletme_teshis_talepleri · RLS açık · anon/authenticated yetkisiz · 90 gün';
end $$;
