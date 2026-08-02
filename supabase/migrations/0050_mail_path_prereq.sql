-- =============================================================================
-- 0050_mail_path_prereq.sql
-- MAIL YOLU TR UYUM KATMANININ SEMA ON KOSULU
--
-- Bu dosya `recla-patch/n8n/` altinda duruyor cunku yalnizca bu klasordeki dort
-- n8n akisi icin var. Uygulanirken `supabase/migrations/0050_...sql` olarak
-- kopyalanmali; sirasi: 0044 -> 0045 -> 0046 -> 0047 -> 0048 -> 0049 -> **0050**.
--
-- NEDEN GEREKLI
--   `[KANIT]` supabase/migrations/0001_init.sql:48-52 — lead_status enum'u:
--     'discovered','qualified','rejected','queued','reached','replied',
--     'in_conversation','booked','won','lost'
--   -> 'unsubscribed' DEGERI YOK.
--   `[KANIT]` RECLA-KOD-DENETIMI.md:85 duzeltmesi `UPDATE leads SET
--   status='unsubscribed', unsubscribed_at=NOW()` diyor; ikisi de bugun
--   sema'da yok. O yama bu dosya olmadan `invalid input value for enum
--   lead_status: "unsubscribed"` ve `column "unsubscribed_at" does not exist`
--   ile duser.
--   `[KANIT]` recla-patch/sql/0044…0049 taraninca `unsubscribed` gecmiyor
--   (grep: 0 sonuc) — yani mevcut yama paketi de bunu kapatmiyor.
--
-- SIR POLITIKASI: bu dosyada hicbir anahtar/token DEGERI yok.
-- =============================================================================

-- ## TEST EDILMEDI — nasil dogrulanir
--
-- Bu SQL bu ortamda **kosturulmadi**: ne veritabani sunucusu ne ag var
-- (`psql` istemcisi var, `postgres`/`initdb` yok). Yapilan tek dogrulama
-- yapisal (parantez / `$$` dengesi / ifade sayimi).
--
--   1) Uygula:
--        psql "$SUPABASE_DB_URL" -f 0050_mail_path_prereq.sql
--      Beklenen: hatasiz; `ALTER TYPE` / `ALTER TABLE` / `CREATE INDEX` /
--      `COMMENT` satirlari.
--
--   2) Enum degeri geldi mi:
--        select unnest(enum_range(null::lead_status));
--      Beklenen: listede **unsubscribed** var.
--
--   3) Kolon geldi mi:
--        select column_name, data_type from information_schema.columns
--         where table_schema='public' and table_name='leads'
--           and column_name in ('unsubscribed_at','unsub_token');
--      Beklenen: iki satir (`unsub_token` 0044'ten gelir).
--
--   4) Rapor fonksiyonu:
--        select * from recla_mail_path_prereq_report();
--      Beklenen: dort satirin dordu de `present = true`.
--
--   5) Yazma denemesi (AYRI bir oturumda — 6. maddeye bak):
--        update leads set status='unsubscribed', unsubscribed_at=now()
--         where id='<TEST_LEAD>';
--      Beklenen: `UPDATE 1`.
--
--   6) ⛔ ALTER TYPE ... ADD VALUE kurali: PostgreSQL'de yeni enum degeri,
--      onu ekleyen ISLEM COMMIT OLMADAN kullanilamaz. Bu yuzden bu dosya
--      'unsubscribed' degerini HICBIR YERDE kullanmaz. Supabase migration
--      kosucusu dosyayi tek islemde sararsa da sorun cikmaz; n8n akislari
--      ayri islemlerde kosar.
--
--   7) ⬜ KOSTURULAMADI: gercek `psql -f`, RLS'in canli etkisi, 0027–0041
--      arasi eksik migration'larin canlida ne yaptigi (bkz. 00-KARAR-DUZELTME.md
--      §"Bilinmeyen sema"). Bu dosya iki senaryoya da dayanacak sekilde
--      yazildi: her sey `if not exists`.
--
-- ## GERI ALMA (rollback)
--
--   ⚠️ `alter type ... add value` GERI ALINAMAZ. PostgreSQL'de enum degeri
--   silinemez (tipi yeniden yaratmak, ona bagli tum kolonlari degistirmek
--   gerekir — bu tabloyu kilitler ve veri kaybi riski tasir). Bu yuzden
--   'unsubscribed' degeri kalicidir; bilerek kabul edildi (alternatifi
--   `leads.status` yerine yalniz `unsubscribed_at` damgasi kullanmakti,
--   ama denetimin BULGU 1 yamasi acikca statuyu istiyor).
--
--   Geri alinabilir olanlar:
--     drop index if exists leads_unsubscribed_idx;
--     alter table leads drop column if exists unsubscribed_at;   -- VERI KAYBI
--     drop function if exists recla_mail_path_prereq_report();
--
--   Veri kaybetmeden geri almak icin once yedekle:
--     create table if not exists _bk_leads_unsub_0050 as
--       select id, status::text as status, unsubscribed_at
--         from leads where unsubscribed_at is not null;
-- =============================================================================


-- ── 1 · lead_status'a 'unsubscribed' ────────────────────────────────────────
-- Ret veren lead ARTIK 'replied' yazilmiyor (BULGU 1). Gidecegi bir deger lazim.
-- `if not exists`: eksik 0027–0041 migration'larindan biri eklemis olabilir.
alter type lead_status add value if not exists 'unsubscribed';


-- ── 2 · leads.unsubscribed_at ───────────────────────────────────────────────
-- Neden ayri bir damga da var (status yetmiyor mu?):
--   'won' / 'lost' ticari son durumlardir; ret gelince onlari EZMEK satis
--   raporunu bozar (analiz/07 Y-6 ile ayni aile). Bu yuzden mail-inbound.json
--   ret dali, status'u yalniz 'won'/'lost' DISINDA 'unsubscribed' yapiyor ama
--   `unsubscribed_at` damgasini HER DURUMDA basiyor. Butun secim sorgulari
--   (cron-followup, cron-retry, mail-outbound kapisi) uc bagimsiz kanita
--   birden bakiyor: suppression · status · unsubscribed_at.
alter table leads
  add column if not exists unsubscribed_at timestamptz;

comment on column leads.unsubscribed_at is
  '0050: ret damgasi. status ''won''/''lost'' ise status EZILMEZ ama bu alan '
  'yine de dolar; gonderim kapilari bu alana da bakar. Kaynak: '
  'RECLA-KOD-DENETIMI.md BULGU 1 · analiz/07 §5.';

-- Secim sorgulari `unsubscribed_at is null` ile filtreliyor; kismi indeks
-- ret VERMIS satirlari (azinlik) tutar, tarama maliyeti dusuk kalir.
create index if not exists leads_unsubscribed_idx
  on leads (owner_id, unsubscribed_at)
  where unsubscribed_at is not null;


-- ── 3 · email_suppressions: ret aramasi icin ifade indeksi ──────────────────
-- `[KANIT]` 0024:...: `ux_email_suppressions_email on email_suppressions (lower(email))`
-- ZATEN VAR ve `not exists (... where lower(s.email) = lower(l.email))`
-- sorgusunu karsiliyor. Burada YENI INDEKS YARATILMIYOR — bu blok yalniz
-- "bakildi, gerek yok" kaydidir. Uydurma indeks eklenmedi.


-- ── 4 · Uygulandi mi raporu ─────────────────────────────────────────────────
-- 0044'teki `recla_schema_baseline_report()` deseninin aynisi: deploy sonrasi
-- tek sorguyla kanit.
create or replace function recla_mail_path_prereq_report()
returns table (item text, present boolean)
language sql stable
set search_path = public, pg_catalog
as $$
  select 'lead_status.unsubscribed',
         exists (select 1 from pg_enum e
                   join pg_type t on t.oid = e.enumtypid
                  where t.typname = 'lead_status' and e.enumlabel = 'unsubscribed')
  union all
  select 'leads.unsubscribed_at',
         exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'leads'
                    and column_name = 'unsubscribed_at')
  union all
  select 'leads.unsub_token (0044)',
         exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'leads'
                    and column_name = 'unsub_token')
  union all
  select 'index leads_unsubscribed_idx',
         exists (select 1 from pg_indexes
                  where schemaname = 'public' and indexname = 'leads_unsubscribed_idx');
$$;

comment on function recla_mail_path_prereq_report() is
  '0050: mail yolu TR uyum katmaninin sema on kosulu uygulandi mi. '
  'Dort satirin dordu de true olmadan n8n akislarini etkinlestirme.';
