-- =============================================================================
-- 0045_skill_registry.sql — skill'i VERİ olarak kaydet + kapı sayılarını
--                           KAYNAK ZORUNLULUĞU ile sakla (K5'in çözümü)
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   1) Uygula:
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0045_skill_registry.sql
--      Beklenen: hata yok. İkinci kez koş → yine hata yok (idempotent).
--
--   2) K5 kapısı — uydurma eşik reddediliyor mu?
--        insert into gate_params (key, value, source, source_kind)
--        values ('offer.fifteen_sec.max_words', '60'::jsonb, 'SKILL.md:145-149', 'skill');
--      BEKLENEN: HATA —
--        'gate_params: bu anahtar reddedilmiş listede: offer.fifteen_sec.max_words'
--      (Reddedilme sebebi gate_params_rejected tablosunda okunabilir.)
--
--   3) Kaynaksız sayı reddediliyor mu?
--        insert into gate_params (key, value, source, source_kind)
--        values ('outreach.test', '7'::jsonb, '', 'skill');
--      BEKLENEN: HATA — check kısıtı `gate_params_source_required`.
--
--   4) Tasarım kaynaklı sayı gerekçe olmadan giremiyor mu?
--        insert into gate_params (key, value, source, source_kind)
--        values ('outreach.test2', '7'::jsonb, 'tasarim', 'design');
--      BEKLENEN: HATA — `gate_params_design_needs_justification`.
--
--   5) Tohum sayıları geldi mi?
--        select key, value, source, source_kind, tunable from gate_params order by key;
--      Beklenen: 21 satır (19 skill + 1 unresolved + 1 design);
--                `offer.price.floor_multiplier` = 3, tunable = false.
--        select count(*) from gate_params_rejected;   -- beklenen: 3
--
--   6) RLS kapalı mı (deny-by-default)?
--        set role authenticated; select count(*) from skill_chunks;
--      BEKLENEN: HATA — permission denied for table skill_chunks.
--        reset role;
--
--   7) tsvector tetikleyicisi çalışıyor mu?
--        insert into skill_versions (version, source_sha256) values ('test@0', 'x');
--        insert into skill_chunks (version_id, doc, section, body, kind, sha256)
--          select id, 'SKILL.md', '§3.6', 'Taban altına inilmez', 'gate', 'y'
--          from skill_versions where version='test@0';
--        select tsv is not null from skill_chunks limit 1;   -- beklenen: t
--        delete from skill_versions where version='test@0';  -- cascade temizler
--
-- ## ROLLBACK
--
--   drop table if exists gate_params_rejected cascade;
--   drop table if exists gate_params cascade;
--   drop table if exists skill_chunks cascade;      -- skill_versions'a FK ile bağlı
--   drop table if exists skill_versions cascade;
--   drop function if exists skill_chunks_tsv_trigger() cascade;
--   drop function if exists gate_params_guard() cascade;
--   drop function if exists gate_param(text) cascade;
--   drop function if exists gate_param_int(text) cascade;
--   drop function if exists assert_gate_params_match_schema() cascade;
--   -- pg_trgm uzantısı BIRAKILIR (başka nesneler kullanıyor olabilir).
--
--   ⚠️ 0046 `skill_versions(id)` ve `gate_param_int()`'e bağımlıdır. Geri alma
--   sırası: 0049 → 0048 → 0047 → 0046 → 0045.
--
-- ## K5 — "60 kelime" eşiği neden burada YOK
--
--   `[KANIT]` skill-paket/ai-automation-core/SKILL.md:143-152 (§3.8 15 SANİYE
--   KAPISI) hiçbir kelime sayısı vermiyor.
--   `[KANIT]` references/01-teklif-motoru.md:706:
--     "☐ **Süre ≤ 15 saniye** `[KANIT]` — dersin verdiği TEK süre eşiği."
--   `[KANIT]` references/01-teklif-motoru.md:800 (sayı envanteri tablosu):
--     "| **15 saniye** | Sıkıştırma testi süresi | X6bW5BcZ | **Eşik [KANIT]** |"
--     ...ve aynı tabloda kelime sayısı diye bir satır YOK.
--   `[KANIT]` SKILL.md:305: "Hiçbir eşik uydurulmaz."
--
--   Yerine gelen gerçek kurallar:
--     · 15 saniye kapısı  → 6 maddelik denetim çizelgesi (0046, offers.fs_*)
--     · takip uzunluğu    → GÖRELİ kural: "Her takip bir öncekinden kısa"
--       `[KANIT]` SKILL.md:203-204 (saha ölçümü 83→69→44→15 — ÖRNEK, eşik değil)
--       → 0046'daki outreach_followup_length_ok() fonksiyonu
-- =============================================================================


-- ── 0 · pg_trgm (skill_chunks benzerlik araması için) ────────────────────────
-- Supabase uzantıları `extensions` şemasında tutar; şema yoksa public'e düş.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'extensions') then
    execute 'create extension if not exists pg_trgm with schema extensions';
  else
    execute 'create extension if not exists pg_trgm';
  end if;
exception when insufficient_privilege then
  raise notice '0045: pg_trgm kurulamadı (yetki). Trigram indeksi atlanacak.';
end $$;


-- ── 1 · skill_versions — sürümlenmiş skill paketi ────────────────────────────
create table if not exists skill_versions (
  id             uuid primary key default gen_random_uuid(),
  version        text not null unique,               -- 'ai-automation-core@2026.08.01'
  source_sha256  text not null,                      -- paketin birleşik hash'i
  doc_count      int  not null default 0,
  chunk_count    int  not null default 0,
  evidence_count int  not null default 0,            -- toplam [KANIT] etiketi sayısı
  status         text not null default 'staged'
                 check (status in ('staged','active','retired')),
  ingested_at    timestamptz not null default now(),
  activated_at   timestamptz,
  retired_at     timestamptz,
  notes          text
);

-- Aynı anda tek aktif sürüm. (Kısmi tekil indeks — status='active' satırlar
-- arasında status kolonu tekil olmak zorunda → en fazla bir tane olabilir.)
create unique index if not exists skill_versions_single_active
  on skill_versions (status) where status = 'active';

comment on table skill_versions is
  'Skill paketinin sürümlenmiş kopyası. Edge Function bundle''a değil BURAYA bakar.';


-- ── 2 · skill_chunks — motor metninin parçaları ──────────────────────────────
create table if not exists skill_chunks (
  id             uuid primary key default gen_random_uuid(),
  version_id     uuid not null references skill_versions(id) on delete cascade,
  doc            text not null,       -- 'SKILL.md' | 'references/03-outreach-motoru-yazili.md'
  section        text not null,       -- '§5.3'
  heading        text,
  body           text not null,
  kind           text not null check (kind in ('gate','procedure','text','example')),
  engine         text check (engine in
                   ('offer','list','outreach','call','delivery','measure',
                    'frame','prototype','swarm','legal','meta')),
  step           text,                -- 'offer.3.6' — procedure/gate için
  evidence_count int  not null default 0,
  token_estimate int  not null default 0,
  sha256         text not null,
  tsv            tsvector,
  created_at     timestamptz not null default now()
);

create index if not exists skill_chunks_lookup_idx   on skill_chunks (version_id, engine, step);
create index if not exists skill_chunks_section_idx  on skill_chunks (version_id, doc, section);
create index if not exists skill_chunks_tsv_idx      on skill_chunks using gin (tsv);

-- Trigram indeksi yalnız pg_trgm kuruluysa.
--
-- ⚠️ TUZAK (canlıda görüldü, 2026-08-02):
--   Supabase pg_trgm'i `extensions` şemasına kurar. `gin_trgm_ops` operatör
--   sınıfı da o şemada olur. search_path'te `extensions` yoksa:
--     ERROR: operator class "gin_trgm_ops" does not exist for access method "gin"
--   Bu yüzden opclass ADI ŞEMA İLE NİTELENİR — katalogdan okunarak.
do $$
declare ext_sema text;
begin
  select n.nspname into ext_sema
  from pg_extension e join pg_namespace n on n.oid = e.extnamespace
  where e.extname = 'pg_trgm';

  if ext_sema is null then
    raise notice '0045: pg_trgm yok → skill_chunks_trgm_idx atlandı.';
    return;
  end if;

  execute format(
    'create index if not exists skill_chunks_trgm_idx
       on skill_chunks using gin (body %I.gin_trgm_ops)', ext_sema);
  raise notice '0045: skill_chunks_trgm_idx kuruldu (%.gin_trgm_ops)', ext_sema;
end $$;

-- tsvector doldurucu. 'turkish' text search konfigürasyonu yoksa 'simple'a düşer.
-- (08 §5.2'deki sürüm satır başına exception yakalıyordu; burada katalogdan
--  tek sorguyla çözülüyor — aynı davranış, daha ucuz.)
create or replace function skill_chunks_tsv_trigger() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare cfg regconfig;
begin
  select oid::regconfig into cfg from pg_ts_config where cfgname = 'turkish' limit 1;
  if cfg is null then cfg := 'simple'::regconfig; end if;
  new.tsv := setweight(to_tsvector(cfg, coalesce(new.heading, '')), 'A')
          || setweight(to_tsvector(cfg, coalesce(new.body,    '')), 'B');
  return new;
end $$;

-- `create trigger if not exists` yok → drop + create (idempotent).
drop trigger if exists skill_chunks_tsv on skill_chunks;
create trigger skill_chunks_tsv
  before insert or update of heading, body on skill_chunks
  for each row execute function skill_chunks_tsv_trigger();


-- ── 3 · gate_params — K5'in çözümü: KAYNAKSIZ SAYI GİREMEZ ───────────────────
--
-- Reddedilen anahtarlar önce tanımlanır (gate_params_guard bu tabloyu okur).
create table if not exists gate_params_rejected (
  key         text primary key,
  reason      text not null,
  rejected_at timestamptz not null default now()
);

comment on table gate_params_rejected is
  'Uydurulduğu kanıtlanmış eşikler. gate_params bu anahtarları KABUL ETMEZ. K5.';

create table if not exists gate_params (
  key           text primary key,
  value         jsonb,                 -- null = "kurs sayı vermiyor" (SKILL.md:305)
  source        text not null,         -- 'SKILL.md:192-195' | 'references/01-...:794' | 'mevzuat'
  source_kind   text not null check (source_kind in ('skill','law','design','unresolved')),
  justification text,                  -- source_kind='design' ise ZORUNLU
  tunable       boolean not null default true,  -- false = değiştirmek migration ister
  unit          text,
  note          text,
  updated_by    uuid references auth.users(id),
  updated_at    timestamptz not null default now(),

  -- K5 · kaynaksız sayı olamaz
  constraint gate_params_source_required
    check (char_length(btrim(source)) > 0),

  -- K5 · tasarım kaynaklı sayı gerekçesiz olamaz
  constraint gate_params_design_needs_justification
    check (source_kind <> 'design'
           or (justification is not null and char_length(btrim(justification)) > 0)),

  -- SKILL.md:305 · "Kurs sayı vermiyorsa 'kurs sayı vermiyor' yazılır."
  constraint gate_params_unresolved_is_null
    check (source_kind <> 'unresolved' or value is null)
);

comment on table gate_params is
  'Kapıların SAYISAL parametreleri. Her satır KAYNAK taşımak zorundadır (K5). '
  'tunable=false olanlar DB kısıtına da gömülüdür → değiştirmek migration ister (O2).';

-- Reddedilen anahtar koruması (CHECK alt sorgu yapamaz → tetikleyici).
create or replace function gate_params_guard() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare r record;
begin
  select * into r from gate_params_rejected where key = new.key;
  if found then
    raise exception 'gate_params: bu anahtar reddedilmiş listede: % — %', new.key, r.reason
      using errcode = 'check_violation';
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists gate_params_guard_trg on gate_params;
create trigger gate_params_guard_trg
  before insert or update on gate_params
  for each row execute function gate_params_guard();

-- Okuma yardımcıları (kodun tek giriş noktası).
create or replace function gate_param(p_key text) returns jsonb
language sql stable
set search_path = public, pg_catalog
as $$ select value from gate_params where key = p_key $$;

create or replace function gate_param_int(p_key text) returns int
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare v jsonb;
begin
  select value into v from gate_params where key = p_key;
  if v is null then
    raise exception 'gate_params: % tanımsız ya da değeri yok (kurs sayı vermiyor)', p_key
      using errcode = 'no_data_found';
  end if;
  return (v #>> '{}')::int;
end $$;


-- ── 3a · Reddedilen eşikler (uydurma sayı sicili) ────────────────────────────
insert into gate_params_rejected (key, reason) values
  ('offer.fifteen_sec.max_words',
   'K5: SKILL.md:143-152 hiçbir kelime sayısı vermiyor. references/01-teklif-motoru.md:706 '
   '"dersin verdiği TEK süre eşiği" = 15 saniye. 60 sayısı analiz/08''in kendi icadı.'),
  ('offer.fifteen_sec.min_words',
   'K5 ile aynı gerekçe — kelime tabanlı hiçbir eşik yok.'),
  ('legal.tr.iys_check_max_age_days',
   'O5: SKILL.md:76-82 ret KONTROLÜ tazeliği için gün sayısı vermiyor; verdiği 3 iş günü ret '
   'İŞLEME süresidir (m.10, m.9/6). 7 sayısı kaynaksız. Yerine: her partide kontrol '
   '(bkz. gate_params.legal.tr.iys_check_policy).')
on conflict (key) do nothing;


-- ── 3b · Tohum: yalnız BİRİNCİL KAYNAKTA DOĞRULANMIŞ sayılar ─────────────────
--
-- Aşağıdaki her satırın `source` alanı skill paketinde satırıyla açılıp
-- doğrulandı. Doğrulanmayan hiçbir sayı buraya girmedi.
insert into gate_params (key, value, source, source_kind, tunable, unit, note) values

  -- §3 TEKLİF MOTORU ---------------------------------------------------------
  ('offer.price.floor_multiplier', '3'::jsonb,
   'SKILL.md:126-128 + references/01-teklif-motoru.md:794', 'skill', false, 'x',
   'TABAN = operating cost × 3. tunable=false — 0046''daki CHECK kısıtına da gömülü (O2).'),

  ('offer.mechanism.steps', '3'::jsonb,
   'SKILL.md:118-121 + references/01-teklif-motoru.md:798', 'skill', false, 'adet',
   'TAM 3 adım. 4+ gerekiyorsa teklif şişkindir — adım ekleme, sadeleştir.'),

  ('offer.fifteen_sec.max_seconds', '15'::jsonb,
   'references/01-teklif-motoru.md:706,800', 'skill', false, 'saniye',
   'Dersin verdiği TEK süre eşiği. Kelime sayısı YOK (K5).'),

  ('offer.fifteen_sec.components', '4'::jsonb,
   'SKILL.md:145-147 + references/01-teklif-motoru.md:801', 'skill', false, 'adet',
   'sonuç / mekanizma / fark / sonraki adım. Fiyat ve kanıt YOK.'),

  ('offer.fifteen_sec.delivery_conditions', '4'::jsonb,
   'references/01-teklif-motoru.md:802', 'skill', false, 'adet',
   'ayakta / notsuz / konuşma ortasında / doldurma kelimesiz.'),

  ('offer.pain.cost_kinds', '["money","time","risk"]'::jsonb,
   'SKILL.md:113', 'skill', false, null,
   'O5 DÜZELTMESİ: analiz/08''in eklediği "reputation" skill''de YOK → çıkarıldı.'),

  -- §5 OUTREACH MOTORU -------------------------------------------------------
  ('outreach.cadence.days', '[1,3,5,7]'::jsonb,
   'SKILL.md:192-195', 'skill', true, 'gün',
   'G1 ilk temas → G3 → G5 → G7 checkpoint.'),

  ('outreach.escalation.days', '[8,10,12]'::jsonb,
   'SKILL.md:192-195', 'skill', true, 'gün', 'G7 checkpoint sonrası eskalasyon.'),

  ('outreach.decision.day', '14'::jsonb,
   'SKILL.md:192-195', 'skill', true, 'gün', 'G14 karar kapısı: booked / nurture / close.'),

  ('outreach.touch.max_per_day', '1'::jsonb,
   'SKILL.md:196', 'skill', true, 'dokunuş', 'Günde en fazla 1 dokunuş.'),

  ('outreach.touch.max_per_7d.written_phone', '4'::jsonb,
   'SKILL.md:196', 'skill', true, 'dokunuş', 'Yazılı + Telefon toplamı, 7 günde.'),

  ('outreach.touch.max_per_7d.irl', '3'::jsonb,
   'SKILL.md:196', 'skill', true, 'dokunuş', 'Yüz yüze, 7 günde.'),

  ('outreach.followup.length_rule', '"strictly_decreasing"'::jsonb,
   'SKILL.md:203-204', 'skill', false, null,
   'K5''İN YERİNE GEÇEN KURAL: her takip bir öncekinden KISA. Mutlak sayı YOK — GÖRELİ kural.'),

  ('outreach.followup.field_measurement_example', '[83,69,44,15]'::jsonb,
   'SKILL.md:204', 'skill', false, 'kelime',
   '⚠️ ÖRNEK, EŞİK DEĞİL. Saha ölçümü. Kapı olarak KULLANILAMAZ — kapı görelidir.'),

  ('outreach.variable_y.source_url_required', 'true'::jsonb,
   'SKILL.md:201 + references/03-outreach-motoru-yazili.md:305-318', 'skill', false, null,
   'Variable Y doğrulanmamışsa lead ATLANIR. Uydurma gözlem = güven kaybı.'),

  -- §6 KARAR GÖRÜŞMESİ MOTORU ------------------------------------------------
  ('call.limits.structural_fix', '1'::jsonb, 'SKILL.md:277', 'skill', true, 'adet',
   'Çıkış limiti: 1 yapısal düzeltme.'),
  ('call.limits.escalation',     '1'::jsonb, 'SKILL.md:277', 'skill', true, 'adet',
   'Çıkış limiti: 1 tırmandırma.'),
  ('call.limits.compression',    '1'::jsonb, 'SKILL.md:277', 'skill', true, 'adet',
   'Çıkış limiti: 1 sıkıştırma.'),

  -- §2 HUKUK KAPISI ----------------------------------------------------------
  ('legal.tr.corporate_local_parts', '["info","bilgi","iletisim"]'::jsonb,
   'SKILL.md:85-86', 'skill', false, null,
   'O5 DÜZELTMESİ: analiz/08''in eklediği "destek" ve "satis" skill''de YOK → çıkarıldı.')

on conflict (key) do nothing;

-- Kaynağı çözülmemiş parametre — SKILL.md:305 gereği DEĞERİ NULL bırakılır.
insert into gate_params (key, value, source, source_kind, tunable, note) values
  ('legal.tr.iys_check_policy', null,
   'SKILL.md:76-82 — ret KONTROLÜ tazeliği için mevzuat hükmü doğrulanmadı [ARASTIRILMADI]',
   'unresolved', false,
   'Sayı verilene kadar davranış: HER PARTİDE ret kontrolü. "Kaç gün taze sayılır" sorusuna '
   'skill cevap vermiyor → uydurulmaz (O5).')
on conflict (key) do nothing;

-- Tasarım kaynaklı tek parametre — gerekçesi zorunlu alanla birlikte.
insert into gate_params (key, value, source, source_kind, justification, tunable, unit, note) values
  ('engine.route.output_max_tokens', '1500'::jsonb, 'tasarim', 'design',
   'analiz/08 iki farklı tavan veriyor (300-800 ve 1500, bkz. denetim Y5.4). Büyük olan '
   'seçildi çünkü küçüğü kural metnini kırpıyordu. Skill kaynaklı DEĞİLDİR.',
   true, 'token', 'Router çıktısının üst sınırı.')
on conflict (key) do nothing;


-- ── 3c · Şema ↔ gate_params tutarlılık testi (O2) ────────────────────────────
-- tunable=false parametreler DB kısıtına gömülüdür. İkisi ayrışırsa bu fonksiyon
-- bağırır. CI'da ve deploy sonrası çalıştır.
create or replace function assert_gate_params_match_schema()
returns table (param text, db_value text, gate_value text, ok boolean)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare
  v_db   text;
  v_gate text;
begin
  -- offers tablosu 0046'da yaratılıyor; henüz yoksa 'offers-yok' döner.
  select substring(pg_get_constraintdef(c.oid) from 'operating_cost_tl \* \(?([0-9]+)')
    into v_db
    from pg_constraint c
   where c.conname  = 'offers_price_floor_hard'
     and c.conrelid = to_regclass('public.offers');

  select value #>> '{}' into v_gate
    from gate_params where key = 'offer.price.floor_multiplier';

  param      := 'offer.price.floor_multiplier';
  db_value   := coalesce(v_db,   'offers-yok');
  gate_value := coalesce(v_gate, 'gate_params-yok');
  ok         := (v_db is not null and v_gate is not null and v_db = v_gate);
  return next;
end $$;


-- ── 4 · RLS — deny-by-default ────────────────────────────────────────────────
--
-- ⚠️ ÖNEMLİ: Supabase'de `public` şemasındaki yeni tablolara varsayılan
-- privilege'lar üzerinden anon/authenticated GRANT'ı gelebilir. RLS'i AÇMAK
-- TEK BAŞINA YETMEZ — GRANT'ı da geri almak gerekir. (analiz/04 B-1'in kökü
-- tam olarak budur; analiz/08 §5 bunu `approvals` için yarım yapmıştı:
-- `revoke all` + `for select` politikası = politika ölü, çünkü GRANT yok.)
alter table skill_versions      enable row level security;
alter table skill_chunks        enable row level security;
alter table gate_params         enable row level security;
alter table gate_params_rejected enable row level security;

revoke all on skill_versions       from anon, authenticated;
revoke all on skill_chunks         from anon, authenticated;
revoke all on gate_params          from anon, authenticated;
revoke all on gate_params_rejected from anon, authenticated;

-- Politika YOK → yalnız service_role okur/yazar. Frontend skill metnine
-- ve kapı parametrelerine HİÇ erişmez.
grant select, insert, update, delete on skill_versions       to service_role;
grant select, insert, update, delete on skill_chunks         to service_role;
grant select, insert, update, delete on gate_params          to service_role;
grant select, insert, update, delete on gate_params_rejected to service_role;

-- Yardımcı fonksiyonlar PostgREST üzerinden RPC olarak açık kalmasın
-- (analiz/04 B-10 deseni).
revoke all on function gate_param(text)       from public, anon, authenticated;
revoke all on function gate_param_int(text)   from public, anon, authenticated;
revoke all on function assert_gate_params_match_schema() from public, anon, authenticated;
grant execute on function gate_param(text)     to service_role;
grant execute on function gate_param_int(text) to service_role;
grant execute on function assert_gate_params_match_schema() to service_role;
