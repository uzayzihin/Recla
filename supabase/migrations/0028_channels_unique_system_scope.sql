-- ============================================================================
-- 0028 — channels: BENZERSİZLİK KISITI SİSTEM KAPSAMINA ALINIR
-- ============================================================================
-- SORUN (makineyle kanıtlandı, 2026-08-02):
--   0021_channels_system_scope.sql "her sistemin ayrı kanalı olsun" diye
--   channels.system_id kolonunu ekledi — AMA benzersizlik kısıtını
--   değiştirmedi. Kısıt hâlâ 0001'den gelen  UNIQUE (owner_id, type).
--
-- İKİ AYRI SONUÇ, İKİSİ DE ÖLÜMCÜL:
--
--   1) KANAL BAĞLAMA TAMAMEN ÇALIŞMIYOR.
--      channel-connect.json'un DÖRT upsert düğümü de
--        ON CONFLICT (owner_id, type, system_id)
--      diyor. Böyle bir kısıt yok →
--        ERROR: there is no unique or exclusion constraint
--               matching the ON CONFLICT specification
--      Gmail · Resend · Instagram · WhatsApp — dördü de düşüyor.
--      Kanal bağlanamıyorsa TEK MESAJ GİDEMEZ. Ürün başlayamıyor.
--
--   2) 0021'in AMACI ZATEN İMKÂNSIZ.
--      UNIQUE (owner_id, type) → bir sahibin toplam BİR e-posta kanalı
--      olabilir. 0021'in kendi yorumu ise "Consultant'ta gmail-A,
--      Reels'de gmail-B". Kısıt bunu yasaklıyor.
--
-- KANIT:
--   $ python3 test/n8n_sql_denetimi.py recla_test
--     ❌ channel-connect.json ▸ Channels upsert (Gmail)     [ve 3 kardeşi]
--
-- ÇÖZÜM:
--   UNIQUE (owner_id, type)  →  UNIQUE (owner_id, type, system_id)
--   NULLS NOT DISTINCT ile (PostgreSQL 15+).
--
--   NULLS NOT DISTINCT neden şart: system_id NULL olabilir (0021: "NULL =
--   legacy / tüm sistemler ortak"). Sıradan bir unique index'te NULL'lar
--   birbirinden farklı sayılır → aynı sahip için SINIRSIZ legacy satır
--   birikir ve upsert her seferinde YENİ satır açar, güncellemez.
--   NULLS NOT DISTINCT bunu kapatır ve ON CONFLICT çıkarımı da eşleşir.
--
-- GÜVENLİK: önce çakışan satırlar temizlenir (en yenisi kalır), sonra kısıt
--   konur. Kısıt zaten doğruysa hiçbir şey yapılmaz.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Kısıt konmadan önce mevcut çakışmaları çöz — en YENİ satır kalır
-- ---------------------------------------------------------------------------
do $$
declare n int;
begin
  with sirali as (
    select id,
           row_number() over (
             partition by owner_id, type, coalesce(system_id, '')
             order by coalesce(updated_at, created_at) desc nulls last, id desc
           ) as sira
    from channels
  )
  delete from channels c using sirali s
  where c.id = s.id and s.sira > 1;

  get diagnostics n = row_count;
  if n > 0 then
    raise notice '0028: % çakışan channels satırı temizlendi (en yenisi korundu)', n;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2) Eski kısıtı kaldır
-- ---------------------------------------------------------------------------
alter table channels drop constraint if exists channels_owner_id_type_key;

-- ---------------------------------------------------------------------------
-- 3) Sistem kapsamlı benzersiz index
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_indexes
    where schemaname='public' and indexname='channels_owner_type_system_key'
  ) then
    execute 'create unique index channels_owner_type_system_key
               on channels (owner_id, type, system_id) nulls not distinct';
    raise notice '0028: channels_owner_type_system_key oluşturuldu';
  end if;
end $$;

comment on index channels_owner_type_system_key is
  '0028: channel-connect.json ON CONFLICT (owner_id, type, system_id) bu
   index''e dayanır. NULLS NOT DISTINCT — 0021''in NULL=legacy sözleşmesi.
   KALDIRMA: kaldırırsan kanal bağlama sessizce ölür.';

-- ---------------------------------------------------------------------------
-- 4) seed_owner_channels() tetikleyicisini yeni kısıta göre güncelle
-- ---------------------------------------------------------------------------
-- 0004_channels_active.sql'deki tetikleyici  ON CONFLICT (owner_id, type)
-- diyor. Adım 2'de o kısıtı kaldırdık → tetikleyici artık PATLAR ve
-- HİÇBİR YENİ OWNER OLUŞTURULAMAZ:
--   ERROR: there is no unique or exclusion constraint matching the
--          ON CONFLICT specification
--   CONTEXT: PL/pgSQL function seed_owner_channels()
-- Yani kısıtı düzeltip burayı atlarsan KAYIT OLMA akışını öldürürsün.
-- (Bu, canlı çalıştırılmadan görülmeyen türden bir hatadır — görüldü.)
create or replace function seed_owner_channels() returns trigger
language plpgsql as $$
begin
  insert into channels (owner_id, type, status, active) values
    (new.id, 'whatsapp',  'disconnected', false),
    (new.id, 'instagram', 'disconnected', false),
    (new.id, 'email',     'disconnected', false)
  on conflict (owner_id, type, system_id) do nothing;   -- 0028: system_id eklendi
  return new;
end $$;

comment on function seed_owner_channels() is
  '0028: ON CONFLICT hedefi channels_owner_type_system_key index''idir.
   channels benzersizlik kısıtını değiştirirsen BURAYI DA değiştir.';

-- ---------------------------------------------------------------------------
-- 5) DOĞRULAMA — ON CONFLICT çıkarımı gerçekten eşleşiyor mu?
--    Bu blok kısıtı GERÇEKTEN test eder: eşleşmezse migration patlar.
-- ---------------------------------------------------------------------------
do $$
declare oid_ uuid; n int;
begin
  -- (a) Yeni owner oluşabiliyor mu? — tetikleyici 3 kanal tohumlar
  insert into owners (business_name) values ('__0028_dogrulama__') returning id into oid_;
  select count(*) into n from channels where owner_id = oid_;
  if n <> 3 then
    raise exception '0028 DOĞRULAMA BAŞARISIZ — seed_owner_channels 3 yerine % satır açtı', n;
  end if;

  -- (b) Aynı (owner, email, NULL system) upsert'i YENİ SATIR AÇMAMALI, güncellemeli
  insert into channels (owner_id, type, status, identifier)
  values (oid_, 'email', 'connected', 'a@x.test')
  on conflict (owner_id, type, system_id)
  do update set status = 'connected', identifier = excluded.identifier;

  insert into channels (owner_id, type, status, identifier)
  values (oid_, 'email', 'connected', 'b@x.test')
  on conflict (owner_id, type, system_id)
  do update set status = 'connected', identifier = excluded.identifier;

  select count(*) into n from channels where owner_id = oid_;
  if n <> 3 then
    raise exception '0028 DOĞRULAMA BAŞARISIZ — NULL system_id çakışması yakalanmadı (% satır)', n;
  end if;
  if (select identifier from channels
      where owner_id = oid_ and type='email' and system_id is null) <> 'b@x.test' then
    raise exception '0028 DOĞRULAMA BAŞARISIZ — upsert GÜNCELLEMEDİ';
  end if;

  -- (c) Farklı sistem → AYRI satır olmalı (0021''in asıl amacı)
  insert into channels (owner_id, type, status, identifier, system_id)
  values (oid_, 'email', 'connected', 'c@x.test', 'reels')
  on conflict (owner_id, type, system_id)
  do update set identifier = excluded.identifier;

  select count(*) into n from channels where owner_id = oid_;
  if n <> 4 then
    raise exception '0028 DOĞRULAMA BAŞARISIZ — sistem başına ayrı kanal açılamadı (% satır)', n;
  end if;

  delete from owners where id = oid_;   -- cascade channels
  raise notice '0028 ✅ doğrulandı — owner açılıyor, upsert güncelliyor, sistem başına ayrı kanal var.';
end $$;
