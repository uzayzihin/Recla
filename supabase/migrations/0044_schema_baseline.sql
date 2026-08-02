-- =============================================================================
-- 0044_schema_baseline.sql — repo şeması ile canlı şema arasındaki drift'i kapat
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   1) Kuru koşu (yeni/boş veritabanında):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0044_schema_baseline.sql
--      Beklenen: hata yok, çıktıda yalnızca NOTICE satırları.
--
--   2) Idempotenlik:
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0044_schema_baseline.sql
--      (ikinci kez) Beklenen: yine hata yok, hiçbir NOTICE "eklendi" demiyor.
--
--   3) Enum doğrulama:
--        select enumlabel from pg_enum
--         where enumtypid = 'message_status'::regtype order by enumsortorder;
--      Beklenen 10 satır: drafted, queued, sent, delivered, read, failed,
--                         received, bounced, suppressed, blocked
--
--   4) Kolon doğrulama:
--        select table_name, column_name from information_schema.columns
--         where table_schema='public'
--           and (table_name, column_name) in
--               (('batches','note'),('messages','channel_type'),('messages','kind'),
--                ('messages','source_address'),('messages','provider_id'),
--                ('leads','last_sent_at'),('leads','last_reply_at'),
--                ('leads','unsub_token'))
--         order by 1,2;
--      Beklenen: 8 satır.
--
--   4b) Tek sorguyla hepsi:
--        select * from recla_schema_baseline_report();
--      Beklenen: 12 satır, `present` sütunu hepsinde t.
--
--   5) 0042'nin artık çalıştığını doğrula (0042 bugün `batches.note` yok diye
--      düşüyor `[KANIT]` analiz/04 §1.4):
--        psql -f ../recla/supabase/migrations/0042_cleanup_empty_batches.sql
--      Beklenen: UPDATE n (hata yok).
--
-- ## ROLLBACK
--
--   Kolonlar geri alınabilir:
--     alter table batches  drop column if exists note;
--     alter table messages drop column if exists channel_type, drop column if exists kind,
--                          drop column if exists source_address, drop column if exists provider_id;
--     alter table leads    drop column if exists last_sent_at, drop column if exists last_reply_at,
--                          drop column if exists unsub_token;
--     drop index if exists messages_provider_id_idx;
--     drop index if exists leads_last_sent_idx;
--     drop index if exists leads_unsub_token_uidx;
--     drop function if exists recla_schema_baseline_report() cascade;
--
--   ⚠️ `leads.unsub_token` düşürülürse 0047'deki `ensure_unsub_token()`
--   çalışmaz — 0044'ü geri almadan önce 0047 geri alınmalı.
--
--   ⛔ ENUM DEĞERLERİ GERİ ALINAMAZ. PostgreSQL'de `ALTER TYPE ... DROP VALUE`
--   yoktur. Geri almak için tipi yeniden yaratıp tüm bağımlı kolonları
--   dönüştürmek gerekir (kesinti). Bu yüzden bu dosyaya YALNIZCA gerçekten
--   yazıldığı kanıtlanmış değerler eklendi (aşağıdaki gerekçeye bak).
--
-- ## BU DOSYA NEDEN VAR
--
--   `[KANIT]` analiz/04 §0: repoda 0027–0041 arası 15 migration YOK. Yani repo
--   şeması ile canlı şemanın aynı olduğu VARSAYILAMAZ. analiz/04 §8 dokuz
--   kalemlik bir drift tablosu çıkarmış: kodda/n8n'de kullanılan ama hiçbir
--   migration'da yaratılmayan kolonlar.
--
--   Bu dosya o drift'i `if not exists` ile kapatır. Eksik migration'lar canlıda
--   uygulanmışsa bu dosya NO-OP'tur; uygulanmamışsa eksikleri tamamlar.
--   Her iki durumda da güvenlidir — hiçbir yerde `drop`/`alter column type` yok.
--
--   ⚠️ Bu dosya `pg_dump` YERİNE GEÇMEZ. Canlıya erişim sağlandığında
--   `pg_dump --schema-only` alınıp bu dosyayla karşılaştırılmalı; farkı 0044b
--   olarak eklenmeli. Bkz. 00-KARAR-DUZELTME.md §"Bilinmeyen şema".
--
-- ## SIRA
--
--   ⛔ Bu dosya `ALTER TYPE ... ADD VALUE` içerdiği için eklediği enum
--   değerlerini KENDİSİ KULLANAMAZ (PostgreSQL kuralı: yeni değer, onu ekleyen
--   işlem commit olmadan kullanılamaz). Bu yüzden 0044 hiçbir yerde
--   'received'/'blocked' vb. yazmaz; onları 0045+ tüketir.
-- =============================================================================


-- ── 1 · message_status enum genişletmesi ─────────────────────────────────────
-- `[KANIT]` analiz/04 §6.2: n8n akışları enum'da olmayan 4 değer yazıyor →
-- `invalid input value for enum message_status` ile düşüyorlar.
--   received   → mail/wa/ig-inbound.json:98/77/77
--   bounced    → mail-bounce.json
--   suppressed → mail-outbound.json
-- 'blocked' → YENİ: gönderim kapısı reddetti (analiz/08 §5.1 önerisi).
--
-- ⚠️ `awaiting_approval` BİLEREK EKLENMEDİ. `[KANIT]` analiz/04 §6.2:
-- cron-followup.json:82 bu değeri messages.status'a yazıyor, ama o bir
-- `batch_status` değeri — mesaj durumu değil. Enum değeri eklemek geri
-- alınamaz bir işlemdir; yanlış bir değeri kalıcılaştırmaktansa n8n akışı
-- düzeltilmeli (zaten analiz/08 §4 o dizini siliyor).
alter type message_status add value if not exists 'received';
alter type message_status add value if not exists 'bounced';
alter type message_status add value if not exists 'suppressed';
alter type message_status add value if not exists 'blocked';


-- ── 2 · batches.note ─────────────────────────────────────────────────────────
-- `[KANIT]` analiz/04 §1.4: 0042_cleanup_empty_batches.sql:14 bu kolona yazıyor
-- ama hiçbir migration onu yaratmıyor → 0042 bugün çalışmaz.
alter table batches
  add column if not exists note text;

comment on column batches.note is
  '0044: 0042 migration''ının varsaydığı kolon. Serbest metin denetim notu.';


-- ── 3 · messages drift kolonları ─────────────────────────────────────────────
-- `[KANIT]` analiz/04 §8. Bu kolonlar n8n akışlarının yazdığı ama şemada
-- olmayan alanlar. n8n dizini silinse bile inbound webhook'ların Edge'e
-- taşınması sırasında aynı alanlara ihtiyaç var (kanal + kaynak adres +
-- sağlayıcı id).
--
-- NOT: `channel_type` bir kolon adı olarak `channel_type` ENUM TİPİYLE aynı
-- adı taşıyor. PostgreSQL'de bu geçerlidir (ad alanları ayrı). analiz/04 §6.4
-- bunu bir "iki farklı şey aynı isimle" bulgusu saymış — doğru; ama tek doğru
-- kaynak `channel_id` FK'sı olduğu için `channel_type` yalnızca DENORMALİZE
-- KOLAYLIK alanıdır ve yazma zorunluluğu yoktur.
alter table messages
  add column if not exists channel_type   channel_type,
  add column if not exists kind           text,
  add column if not exists source_address text,
  add column if not exists provider_id    text;

comment on column messages.channel_type is
  '0044: denormalize kanal tipi. TEK DOĞRU KAYNAK channel_id FK''sıdır; bu alan yalnız okuma kolaylığı.';
comment on column messages.kind is
  '0044: mesaj sınıfı. Gözlenen tek değer ''followup'' (analiz/04 §6.3). CHECK bilerek konmadı — değer kümesi kanıtlanmadı.';
comment on column messages.provider_id is
  '0044: n8n''in kullandığı ad. Şemadaki karşılığı provider_message_id — ikisi birlikte yaşar, tekilleştirme ayrı iş kalemi.';

create index if not exists messages_provider_id_idx
  on messages (provider_id) where provider_id is not null;


-- ── 4 · leads cadence zaman damgaları ────────────────────────────────────────
-- `[KANIT]` analiz/04 §8: cron-followup.json:28 ve *-inbound.json bu iki
-- kolonu okuyor/yazıyor; şemada yok.
alter table leads
  add column if not exists last_sent_at  timestamptz,
  add column if not exists last_reply_at timestamptz;

create index if not exists leads_last_sent_idx
  on leads (owner_id, last_sent_at desc) where last_sent_at is not null;


-- ── 4b · leads.unsub_token ───────────────────────────────────────────────────
-- `[KANIT]` analiz/04 §7.1 (B-3): tüm repoda `unsub_token` GEÇMİYOR. Bugünkü
-- List-Unsubscribe başlığı ham `lead_id` UUID'si taşıyor
-- (`n8n-workflows/mail-outbound.json:135`) → lead id'sini bilen başkası adına
-- ret verebilir, ayrıca iç tanımlayıcı dışarı sızar.
--
-- Kolon burada (temel çizgi), DAVRANIŞ 0047'de (unsub_base_url, token üretici,
-- suppression bağlantısı). Bu ayrım bilerek: kolon bağımsız ve geri alınabilir.
alter table leads
  add column if not exists unsub_token text;

create unique index if not exists leads_unsub_token_uidx
  on leads (unsub_token) where unsub_token is not null;

comment on column leads.unsub_token is
  '0044: tek tık ret bağlantısı için tahmin edilemez jeton (m.9/4). Üretici 0047''de.';

-- ⚠️ NOT — "owners.meta yasal alanlar" BİLEREK BURAYA KONMADI.
-- `[KANIT]` index.html:6500/6521/6612 `sb.from('owners').update({ meta: newMeta })`
-- → `owners.meta` KİRACININ KENDİ YAZABİLDİĞİ bir jsonb alanıdır (anon key ile).
-- MERSİS / vergi no / ticaret unvanı oraya konursa kiracı kendi yasal kimliğini
-- uydurabilir; oysa m.8/2 bu bilgilerin DOĞRU olmasını şart koşuyor.
-- → Yasal alanlar 0047'deki `owner_compliance` tablosunda, service_role yazımlı.
--   Gerekçe: 00-KARAR-DUZELTME.md §K4.3.


-- ── 5 · Doğrulama yardımcısı ─────────────────────────────────────────────────
-- Bu fonksiyon 0044'ün gerçekten uygulandığını tek sorguyla kanıtlar.
-- Deploy sonrası çalıştır: select * from recla_schema_baseline_report();
create or replace function recla_schema_baseline_report()
returns table (item text, present boolean)
language sql stable
set search_path = public, pg_catalog
as $$
  select 'batches.note',            to_regclass('public.batches') is not null and exists
           (select 1 from information_schema.columns
             where table_schema='public' and table_name='batches' and column_name='note')
  union all select 'messages.channel_type', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='messages' and column_name='channel_type')
  union all select 'messages.kind', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='messages' and column_name='kind')
  union all select 'messages.source_address', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='messages' and column_name='source_address')
  union all select 'messages.provider_id', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='messages' and column_name='provider_id')
  union all select 'leads.last_sent_at', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='leads' and column_name='last_sent_at')
  union all select 'leads.last_reply_at', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='leads' and column_name='last_reply_at')
  union all select 'leads.unsub_token', exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='leads' and column_name='unsub_token')
  union all select 'enum message_status.received',   exists (select 1 from pg_enum
             where enumtypid='message_status'::regtype and enumlabel='received')
  union all select 'enum message_status.bounced',    exists (select 1 from pg_enum
             where enumtypid='message_status'::regtype and enumlabel='bounced')
  union all select 'enum message_status.suppressed', exists (select 1 from pg_enum
             where enumtypid='message_status'::regtype and enumlabel='suppressed')
  union all select 'enum message_status.blocked',    exists (select 1 from pg_enum
             where enumtypid='message_status'::regtype and enumlabel='blocked');
$$;

-- Rapor fonksiyonu şema bilgisi sızdırır → yalnız service_role.
revoke all on function recla_schema_baseline_report() from public, anon, authenticated;
grant execute on function recla_schema_baseline_report() to service_role;
