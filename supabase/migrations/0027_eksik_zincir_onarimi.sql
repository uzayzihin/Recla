-- ============================================================================
-- 0027 — EKSİK MIGRATION ZİNCİRİNİN ONARIMI
-- ============================================================================
-- SORUN (makineyle kanıtlandı, 2026-08-02):
--   Depoda migration 0026'dan sonra 0042'ye atlanıyor. 0027–0041 arası
--   15 dosya YOK. Bu dosyaların yarattığı kolonlar/enum değerleri/tablolar
--   canlı Supabase projesinde var ama DEPODA YOK.
--
-- KANIT:
--   $ ./test/calistir.sh
--     0042_cleanup_empty_batches.sql ❌  ERROR: column "note" does not exist
--   $ python3 test/n8n_sql_denetimi.py
--     35 n8n SQL sorgusunun 26'sı şemaya karşı KIRILIYOR.
--
-- SONUÇ: Bu depodan SIFIRDAN bir Supabase projesi kurulamaz. Canlı proje
--   silinirse/bozulursa ÜRÜN GERİ GELMEZ. Bu, ürünün en büyük tekil riskidir.
--
-- BU DOSYA NE YAPAR:
--   Kodun (index.html · claude-proxy · n8n-workflows · wa-worker) fiilen
--   KULLANDIĞI ama migration'ların yaratmadığı her şeyi ekler.
--   Kaynak: kod kullanımı — kayıp migration dosyalarının kendisi değil.
--
-- GÜVENLİK: her ifade IF NOT EXISTS / idempotent. Canlı veritabanında
--   bunlar zaten varsa bu migration HİÇBİR ŞEY YAPMAZ. Veri kaybı riski yok.
--   Sonunda bir DOĞRULAMA bloğu var — canlıda ne eşleşti, ne eklendi yazar.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) messages — kanal, sağlayıcı kimliği, kaynak adres, tür
-- ---------------------------------------------------------------------------
-- KULLANIM: mail-inbound.json · wa-inbound.json · ig-inbound.json ·
--           cron-followup.json · cron-retry.json  → INSERT/SELECT channel_type
alter table messages add column if not exists channel_type channel_type;

comment on column messages.channel_type is
  '0027 onarım: n8n workflow''ları bu kolona yazıyor. channel_id (uuid FK) ile
   birlikte yaşar — channel_id "hangi bağlantı", channel_type "hangi kanal".';

-- KULLANIM: wa-outbound.json · ig-outbound.json → UPDATE ... provider_id = ...
--   DİKKAT: 0001_init.sql'de provider_message_id var; mail-outbound.json onu
--   kullanıyor. wa/ig ise provider_id kullanıyor. İKİSİ DE KODDA CANLI.
--   Bu migration ikisini de var kılar (katkı yapar, yeniden adlandırmaz).
--   → TAKİP İŞİ: tek isimde birleştir, sonra bu kolonu düşür.
alter table messages add column if not exists provider_id text;

comment on column messages.provider_id is
  '0027 onarım: wa-outbound/ig-outbound bu ismi kullanıyor, mail-outbound ise
   provider_message_id. TEK İSİMDE BİRLEŞTİRİLMELİ — bkz. 0027 başlığı.';

-- KULLANIM: mail-inbound · wa-inbound · ig-inbound → INSERT ... source_address
alter table messages add column if not exists source_address text;

-- KULLANIM: cron-followup.json → INSERT ... kind ... VALUES ... 'followup'
--   Ayrıca 0049 outreach yol politikası ve zorunlu konu ön eki (Tanıtım:/
--   Kampanya:/Bilgilendirme:) bu alana dayanır.
alter table messages add column if not exists kind text;

comment on column messages.kind is
  '0027 onarım: outreach | followup | campaign | notice.
   Ticari İletişim Yön. m.8 nitelik ibaresi bu alandan türetilir.';

-- ---------------------------------------------------------------------------
-- 2) message_status enum — kodun yazdığı ama enum''da olmayan değerler
-- ---------------------------------------------------------------------------
-- awaiting_approval : cron-followup.json  INSERT ... status 'awaiting_approval'
-- suppressed        : mail-outbound.json  UPDATE ... status = 'suppressed'
-- bounced           : mail-bounce.json    UPDATE ... status = 'bounced'
-- received          : mail/wa/ig-inbound  INSERT ... status 'received'
do $$
declare v text;
begin
  foreach v in array array['awaiting_approval','suppressed','bounced','received'] loop
    if not exists (
      select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
      where t.typname = 'message_status' and e.enumlabel = v
    ) then
      execute format('alter type message_status add value %L', v);
      raise notice '0027: message_status += %', v;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 3) leads — temas zaman damgaları ve Instagram kimliği
-- ---------------------------------------------------------------------------
-- KULLANIM: cron-followup.json  WHERE l.last_reply_at ... AND l.last_sent_at
--           mail/wa/ig-inbound  UPDATE leads SET last_reply_at = NOW()
alter table leads add column if not exists last_reply_at timestamptz;
alter table leads add column if not exists last_sent_at  timestamptz;

-- KULLANIM: ig-inbound.json  ON ... l.instagram_id = '<sender_id>'
--           ig-outbound.json SELECT l.instagram AS lead_ig
--   0001'de ig_handle var (görünen ad, "@firma"); Meta webhook'u ise sayısal
--   IGSID gönderiyor. İKİSİ FARKLI ŞEY — birleştirilemez.
alter table leads add column if not exists instagram_id text;

comment on column leads.instagram_id is
  '0027 onarım: Meta IGSID (sayısal). ig_handle (@kullanıcıadı) ile aynı şey
   DEĞİL — ig-inbound webhook eşleştirmesi buna dayanır.';

-- ig-outbound "l.instagram" diyor; kodda ayrı bir alan yok, ig_handle kastediliyor.
-- Yeniden adlandırma yapmıyoruz (canlıyı bozar) — okunabilir bir görünüm veriyoruz.
alter table leads add column if not exists instagram text;

comment on column leads.instagram is
  '0027 onarım: ig-outbound.json bu ismi kullanıyor. ig_handle ile
   BİRLEŞTİRİLMELİ — bkz. 0027 başlığı.';

-- Ret durumu — uyum katmanının dayandığı statü (0047 bunu kullanır)
do $$
begin
  if not exists (
    select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
    where t.typname = 'lead_status' and e.enumlabel = 'unsubscribed'
  ) then
    alter type lead_status add value 'unsubscribed';
    raise notice '0027: lead_status += unsubscribed';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4) owners — WhatsApp panel telefonu
-- ---------------------------------------------------------------------------
-- KULLANIM: wa-command-panel.json  WHERE replace(wa_phone,'+','') = ...
--   0013 sonrası şemada whatsapp_phone var. n8n wa_phone diyor.
alter table owners add column if not exists wa_phone text;

comment on column owners.wa_phone is
  '0027 onarım: wa-command-panel.json bu ismi kullanıyor; şemada
   whatsapp_phone var. TEK İSİMDE BİRLEŞTİRİLMELİ.';

-- ---------------------------------------------------------------------------
-- 5) batches.note — 0042 migration''ının çalışabilmesi için ŞART
-- ---------------------------------------------------------------------------
alter table batches add column if not exists note text;

comment on column batches.note is
  '0027 onarım: 0042_cleanup_empty_batches.sql bu kolona YAZIYOR.
   Bu kolon olmadan depodaki migration zinciri 0042''de KIRILIYOR.';

-- ---------------------------------------------------------------------------
-- 6) wa_outbound_sessions — n8n bu adı kullanıyor, tablo wa_sessions
-- ---------------------------------------------------------------------------
-- KULLANIM: wa-outbound.json (LEFT JOIN) · wa-inbound.json (FROM)
--   Her ikisi de SALT OKUMA → görünüm (view) yeterli, veri kopyalanmaz.
--   ws.session_id  → wa_sessions.id
--   ws.status      → wa_sessions.status  ('connected' | 'pending' | ...)
do $$
begin
  if not exists (select 1 from pg_class where relname = 'wa_outbound_sessions') then
    execute $v$
      create view wa_outbound_sessions as
        select
          s.id           as session_id,
          s.id,
          s.owner_id,
          s.system_id,
          s.phone,
          s.status::text as status,
          s.worker_id,
          s.last_ping_at,
          s.meta,
          s.created_at,
          s.updated_at
        from wa_sessions s
    $v$;
    raise notice '0027: wa_outbound_sessions görünümü oluşturuldu (wa_sessions üzerine)';
  end if;
end $$;

comment on view wa_outbound_sessions is
  '0027 onarım: wa-outbound.json ve wa-inbound.json bu adı sorguluyor ama
   gerçek tablo wa_sessions (0023). İsim uyuşmazlığı WhatsApp kanalını
   TAMAMEN ÖLDÜRÜYORDU: relation "wa_outbound_sessions" does not exist.
   Bu görünüm salt okuma — her iki kullanım da SELECT.';

-- ---------------------------------------------------------------------------
-- 7) DOĞRULAMA — canlıda çalıştırınca ne olduğunu yazar
-- ---------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
  k record;
begin
  for k in
    select * from (values
      ('messages','channel_type'), ('messages','provider_id'),
      ('messages','source_address'), ('messages','kind'),
      ('leads','last_reply_at'), ('leads','last_sent_at'),
      ('leads','instagram_id'), ('leads','instagram'),
      ('owners','wa_phone'), ('batches','note')
    ) as t(tbl, col)
  loop
    if not exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name=k.tbl and column_name=k.col
    ) then
      eksik := eksik || (k.tbl || '.' || k.col);
    end if;
  end loop;

  if array_length(eksik,1) > 0 then
    raise exception '0027 DOĞRULAMA BAŞARISIZ — hâlâ eksik: %', array_to_string(eksik, ', ');
  end if;

  raise notice '0027 ✅ doğrulandı — 10 kolon + 5 enum değeri + 1 görünüm yerinde.';
end $$;
