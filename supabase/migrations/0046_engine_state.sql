-- =============================================================================
-- 0046_engine_state.sql — motor durumu: teklif · fiyat kararları · sapma sicili
--                         · motor adım defteri · karar görüşmesi · lead alanları
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   0) Ön koşul: 0044 ve 0045 uygulanmış olmalı.
--        select * from recla_schema_baseline_report();  -- hepsi t
--        select count(*) from gate_params;              -- beklenen: 21
--
--   1) Uygula (iki kez — idempotent olmalı):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0046_engine_state.sql
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0046_engine_state.sql
--
--   2) K2 · TABAN ALTI YAZILAMIYOR MU? (en kritik test)
--        -- hazırlık
--        insert into offers (owner_id, operating_cost_tl, price_tl)
--          select id, 1000, 5000 from owners limit 1;
--        -- doğrudan UPDATE denemesi:
--        update offers set price_tl = 2000 where price_tl = 5000;
--      BEKLENEN: HATA — 'offers.price_tl doğrudan değiştirilemez — offer_set_price() kullan'
--        -- kısıtı devre dışı bırakmayı deneyen yol (GUC'u elle set ederek):
--        begin; select set_config('recla.price_decision','sahte',true);
--               update offers set price_tl = 2000 where price_tl = 5000;
--      BEKLENEN: HATA — check kısıtı `offers_price_floor_hard`
--                (2000 < 1000*3). Yani GUC'u taklit etmek bile yetmiyor.
--        rollback;
--
--   3) K2 · TABAN ALTI TALEBİ KAYDEDİLİYOR MU?
--        select * from offer_set_price(
--          (select id from offers limit 1), 2000, 'müşteri bütçesi yetmiyor', null);
--      BEKLENEN: (ok=false, outcome='floor_refusal', decision_id=<uuid>)
--        select kind, attempted_tl, floor_at_decision_tl, reason
--          from price_decisions order by decided_at desc limit 1;
--      BEKLENEN: kind='floor_refusal', attempted_tl=2000, floor_at_decision_tl=3000
--      → "engellendi VE kaydedildi" aynı anda sağlanıyor.
--
--   4) K2 · TABAN ÜSTÜ İNDİRİM gerekçesiz geçmiyor mu?
--        select * from offer_set_price((select id from offers limit 1), 4000, '', null);
--      BEKLENEN: HATA — 'gerekçe zorunlu (SKILL.md:134-136)'
--        select * from offer_set_price((select id from offers limit 1), 4000, 'kapsam daraldı', null);
--      BEKLENEN: (ok=true, outcome='lower_above_floor', ...)
--
--   5) K2 · SAPMA ALLOWLIST'İ — taban sapması yazılabiliyor mu?
--        insert into deviations (owner_id, rule_id, subject_type, subject_id, reason, approved_by)
--          select id, 'offer.price.floor', 'offer', gen_random_uuid(), 'müşteri ısrarcı', null
--          from owners limit 1;
--      BEKLENEN: HATA — foreign key `deviations_rule_must_be_deviable`
--                (deviation_rules'da offer.price.floor satırı deviable=false).
--      Aynı insert `rule_id='offer.price.lower_above_floor'` ile GEÇMELİ.
--
--   6) K5 · GÖRELİ UZUNLUK KURALI
--        select outreach_followup_length_ok('<lead_uuid>', 40);
--      Beklenen: son giden mesajın word_count'u 40'tan büyükse true, değilse false.
--      Hiç giden mesaj yoksa true (ilk temasın kısıtı yok).
--
--   7) K4 · RLS
--        set role authenticated;
--        select count(*) from engine_runs;   -- BEKLENEN: permission denied
--        select count(*) from offers;        -- BEKLENEN: 0 satır (kendi owner'ı yok)
--        insert into offers (owner_id, status) values (gen_random_uuid(), 'draft');
--                                            -- BEKLENEN: permission denied
--        reset role;
--
--   8) 15 saniye kapısı kilidi tutuyor mu?
--        update offers set status='locked' where id = (select id from offers limit 1);
--      BEKLENEN: HATA — check `offers_lock_requires_gate`
--      (fifteen_sec_passed_at null olduğu için).
--
-- ## ROLLBACK
--
--   drop trigger  if exists offers_price_guard_trg on offers;
--   drop function if exists offers_price_guard() cascade;
--   drop function if exists offer_set_price(uuid, numeric, text, uuid) cascade;
--   drop function if exists outreach_followup_length_ok(uuid, int) cascade;
--   drop table    if exists deviations cascade;
--   drop table    if exists deviation_rules cascade;
--   drop table    if exists price_decisions cascade;
--   drop table    if exists call_interrupts cascade;
--   drop table    if exists calls cascade;
--   drop table    if exists engine_runs cascade;
--   drop table    if exists offers cascade;
--   alter table leads    drop column if exists decision_role, drop column if exists authority_confirmed,
--                        drop column if exists recipient_klass, drop column if exists variable_y,
--                        drop column if exists variable_y_lane, drop column if exists variable_y_kind,
--                        drop column if exists variable_y_source_url,
--                        drop column if exists variable_y_observed_at,
--                        drop column if exists variable_y_verified_at,
--                        drop column if exists dns_ok, drop column if exists dns_checked_at,
--                        drop column if exists source_url, drop column if exists excluded_reason,
--                        drop column if exists cadence_day, drop column if exists cadence_started_at,
--                        drop column if exists nurture_until;
--   alter table messages drop column if exists word_count, drop column if exists cadence_step,
--                        drop column if exists offer_id, drop column if exists gate_run_id;
--   -- ⛔ enum tipleri (offer_status, pain_cost_type, recipient_class, call_outcome,
--   --    price_decision_kind) `drop type if exists ... ;` ile silinir AMA yalnız
--   --    kullanan kolon kalmadıysa. Sıra: önce tablolar, sonra tipler.
--   drop type if exists price_decision_kind;
--   drop type if exists call_outcome;
--   drop type if exists recipient_class;
--   drop type if exists pain_cost_type;
--   drop type if exists offer_status;
--
-- ## K2 — TASARIM KARARI (kısa)
--
--   Soru: taban ihlali ENGELLENMELİ mi, KAYDEDİLMELİ mi?
--   Cevap: İKİSİ DE — ama aynı satırda değil.
--     · ENGELLEME: `offers_price_floor_hard` CHECK'i mutlaktır ve kaçış kolonu
--       YOKTUR. Sapma onaylansa bile taban altı bir fiyat DB'ye yazılamaz.
--       `[KANIT]` SKILL.md:127-128 "Taban altına inilmez. ... tartışma, gerekçe,
--       savunma yok."
--     · KAYIT: Taban altı TALEBİ ve operatörün kararı `price_decisions`
--       tablosuna `kind='floor_refusal'` olarak yazılır. Yazılan şey fiyat
--       değil, KARARDIR. `[KANIT]` SKILL.md:134-136 "operatör kararıdır —
--       yazılı hâle getir ve gerekçelendir" cümlesi TABAN ÜSTÜ indirim içindir;
--       bu şema ikisini ayırıyor.
--   Ayrıntı ve elenen yol: 00-KARAR-DUZELTME.md §K2.
-- =============================================================================


-- ── 0 · Enum tipleri (idempotent — O1 düzeltmesi) ────────────────────────────
-- PostgreSQL'de `CREATE TYPE ... IF NOT EXISTS` YOKTUR. Tek doğru desen budur.
do $$ begin create type offer_status    as enum ('draft','locked','retired');
exception when duplicate_object then null; end $$;

do $$ begin create type pain_cost_type  as enum ('money','time','risk');
exception when duplicate_object then null; end $$;
-- ⚠️ O5: analiz/08'in eklediği 'reputation' YOK. `[KANIT]` SKILL.md:113
--    "Maliyet tipi belirtilir: para / zaman / risk." — üç değer, dördüncüsü uydurma.

do $$ begin create type recipient_class as enum ('merchant','consumer','unknown');
exception when duplicate_object then null; end $$;

do $$ begin create type call_outcome    as enum ('advance','disqualify','close_loop');
exception when duplicate_object then null; end $$;

do $$ begin create type price_decision_kind as enum
       ('raise','lower_above_floor','floor_refusal','withdraw','initial');
exception when duplicate_object then null; end $$;


-- ── 1 · offers — §3 TEKLİF MOTORU ────────────────────────────────────────────
create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  system_id text,                                   -- owners.meta.recla_systems[].id
  status offer_status not null default 'draft',

  -- §3.1 TEK ALICI — şirket adı değil, KİŞİ/ROL  `[KANIT]` SKILL.md:101-107
  buyer_role            text,
  buyer_segment         text,
  buyer_city            text,
  buyer_recipient_class recipient_class not null default 'unknown',
  buyer_can_say_yes     boolean,
  buyer_can_say_no      boolean,
  buyer_controls_budget boolean,

  -- §3.2 TEK ACI + 90 gün filtresi  `[KANIT]` SKILL.md:109-113
  pain_label       text,
  pain_cost_kind   pain_cost_type,
  pain_90d_cost_tl numeric(14,2),
  pain_90d_source  text,                            -- sayının KAYNAĞI zorunlu

  -- §3.3 SONUÇ — ölçülebilir + tarihli  `[KANIT]` SKILL.md:115-116
  outcome_metric        text,
  outcome_value         numeric,
  outcome_unit          text,
  outcome_deadline_days int,

  -- §3.4 MEKANİZMA — TAM 3 ADIM  `[KANIT]` SKILL.md:118-121
  mechanism_steps text[]
    constraint offers_mechanism_exactly_three
      check (mechanism_steps is null or array_length(mechanism_steps, 1) = 3),

  -- §3.5 KAPSAM SINIRLARI  `[KANIT]` SKILL.md:123-124
  scope_included      text[],
  scope_excluded      text[],
  scope_duration_days int,
  scope_revisions     int,

  -- §3.6 FİYAT — Pricing Gravity  `[KANIT]` SKILL.md:126-136
  operating_cost_tl numeric(14,2),
  price_floor_tl    numeric(14,2)
    generated always as (coalesce(operating_cost_tl, 0) * 3) stored,
  price_tl          numeric(14,2),

  -- §3.7 KANIT AÇIĞI  `[KANIT]` SKILL.md:138-140
  proof_kind     text check (proof_kind in ('reference','paid_pilot','none')),
  pilot_scope    text,
  pilot_price_tl numeric(14,2),

  -- §3.8 15 SANİYE KAPISI — 6 maddelik denetim çizelgesi
  -- `[KANIT]` references/01-teklif-motoru.md:717-735 (TAM DENETİM ÇİZELGESİ)
  -- ⚠️ K5: kelime sayısı kolonu BİLEREK YOK. Skill kelime eşiği vermiyor.
  fifteen_sec_text text,
  -- A. YAPI — 4 bileşen + sıra
  fs_has_outcome    boolean, fs_has_mechanism boolean,
  fs_has_difference boolean, fs_has_next_step boolean, fs_order_ok boolean,
  -- B. İÇERİK — yokluk testleri
  fs_no_steps boolean, fs_no_tool_names boolean, fs_no_proof boolean, fs_no_price boolean,
  -- C. TESLİM — 4 koşul (references/01-...:802)
  fs_standing boolean, fs_no_notes boolean, fs_mid_conversation boolean, fs_no_filler boolean,
  -- D. DUYGU
  fs_neutral boolean,
  -- E. SÜRE — dersin verdiği TEK eşik
  fs_seconds numeric(5,2) check (fs_seconds is null or fs_seconds > 0),
  -- F. DAVET
  fs_pressure_free_invite boolean,
  -- Operatör damgası — 15 saniye ölçümü İNSAN onayıdır, model ölçemez.
  fifteen_sec_passed_at   timestamptz,
  fifteen_sec_attested_by uuid references auth.users(id),

  -- §3.9 KİLİT
  locked_at timestamptz,
  locked_by uuid references auth.users(id),

  skill_version_id uuid references skill_versions(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- K2 · FİYAT TABANI — MUTLAK. Kaçış kolonu YOK, override YOK.
  -- Çarpan 3, gate_params'ta tunable=false olarak kayıtlı (O2).
  -- Bu kısıtın adı 0045'teki assert_gate_params_match_schema() tarafından okunur.
  constraint offers_price_floor_hard
    check (price_tl is null
           or operating_cost_tl is null
           or price_tl >= operating_cost_tl * 3),

  -- 15 saniye damgası, çizelgenin TAMAMI geçmeden atılamaz.
  constraint offers_fifteen_sec_complete
    check (fifteen_sec_passed_at is null or (
      fifteen_sec_text is not null
      and fs_has_outcome and fs_has_mechanism and fs_has_difference and fs_has_next_step
      and fs_order_ok
      and fs_no_steps and fs_no_tool_names and fs_no_proof and fs_no_price
      and fs_standing and fs_no_notes and fs_mid_conversation and fs_no_filler
      and fs_neutral
      and fs_seconds is not null and fs_seconds <= 15
      and fs_pressure_free_invite
    )),

  -- §3.9 ⛔ KAPI — kilit için 3.1–3.8'in HEPSİ dolu olmalı.
  -- `[KANIT]` SKILL.md:151-152 "15 saniye testinden geçmeyen teklifle outreach başlatılmaz."
  constraint offers_lock_requires_gate
    check (status <> 'locked' or (
      buyer_role is not null
      and buyer_recipient_class = 'merchant'          -- §2.1 hukuk kapısı
      and pain_label is not null and pain_cost_kind is not null
      and pain_90d_cost_tl is not null and pain_90d_source is not null
      and outcome_metric is not null and outcome_deadline_days is not null
      and mechanism_steps is not null
      and scope_included is not null and scope_excluded is not null
      and scope_duration_days is not null and scope_revisions is not null
      and operating_cost_tl is not null and price_tl is not null
      and proof_kind is not null
      and fifteen_sec_passed_at is not null
      and locked_at is not null
    ))
);

-- Sistem başına tek kilitli teklif.
create unique index if not exists offers_one_locked_per_system
  on offers (owner_id, coalesce(system_id, '')) where status = 'locked';
create index if not exists offers_owner_status_idx on offers (owner_id, status);

drop trigger if exists trg_offers_touch on offers;
create trigger trg_offers_touch before update on offers
  for each row execute function touch_updated_at();   -- 0001_init.sql:174

comment on constraint offers_price_floor_hard on offers is
  'K2: TABAN ALTINA İNİLMEZ (SKILL.md:127-128). Override kolonu bilerek yok. '
  'Taban altı TALEP price_decisions(kind=floor_refusal) satırına yazılır.';


-- ── 2 · price_decisions — K2'nin "yazılı hâle getir" tarafı ──────────────────
create table if not exists price_decisions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  offer_id uuid not null references offers(id) on delete cascade,
  kind price_decision_kind not null,

  from_tl      numeric(14,2),   -- önceki fiyat (initial'da null)
  to_tl        numeric(14,2),   -- yazılan fiyat (floor_refusal'da null — YAZILMADI)
  attempted_tl numeric(14,2),   -- talep edilen fiyat (floor_refusal'da dolu)

  -- Kararın verildiği andaki taban — operating_cost sonradan değişse bile
  -- kaydın anlamı bozulmasın diye anlık görüntü.
  floor_at_decision_tl numeric(14,2) not null,

  reason      text not null,
  actor       text not null check (actor in ('owner','engine','model','cron')),
  decided_by  uuid references auth.users(id),
  decided_at  timestamptz not null default now(),
  engine_run_id uuid,

  -- Gerekçe boş olamaz `[KANIT]` SKILL.md:134-136
  constraint price_decisions_reason_required
    check (char_length(btrim(reason)) > 0),

  -- Yazılan hiçbir fiyat taban altında olamaz (ikinci savunma hattı).
  constraint price_decisions_written_never_below_floor
    check (to_tl is null or to_tl >= floor_at_decision_tl),

  -- floor_refusal = fiyat YAZILMADI, talep KAYDEDİLDİ.
  constraint price_decisions_refusal_shape
    check (kind <> 'floor_refusal'
           or (to_tl is null and attempted_tl is not null
               and attempted_tl < floor_at_decision_tl)),

  -- Taban üstü indirim = yazıldı ve taban üstünde.
  constraint price_decisions_lower_shape
    check (kind <> 'lower_above_floor'
           or (to_tl is not null and from_tl is not null and to_tl < from_tl))
);

create index if not exists price_decisions_offer_idx on price_decisions (offer_id, decided_at desc);
create index if not exists price_decisions_refusal_idx on price_decisions (owner_id, decided_at desc)
  where kind = 'floor_refusal';

comment on table price_decisions is
  'K2: fiyat hareketlerinin ve REDDEDİLEN taban altı taleplerinin defteri. '
  'Taban altı fiyat asla offers''a yazılmaz; buraya kind=floor_refusal olarak yazılır.';


-- ── 3 · offers.price_tl için tek giriş kapısı ────────────────────────────────
--
-- Doğrudan UPDATE'i engelle: fiyat yalnız offer_set_price() üzerinden değişir.
-- Fonksiyon işlem-yerel bir GUC set eder, tetikleyici onu görür.
create or replace function offers_price_guard() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if new.price_tl is distinct from old.price_tl
     and coalesce(current_setting('recla.price_decision', true), '') = '' then
    raise exception
      'offers.price_tl doğrudan değiştirilemez — offer_set_price() kullan (K2)'
      using errcode = 'raise_exception';
  end if;
  if new.operating_cost_tl is distinct from old.operating_cost_tl
     and old.status = 'locked' then
    raise exception 'kilitli teklifin maliyeti değiştirilemez (taban kayardı)'
      using errcode = 'raise_exception';
  end if;
  return new;
end $$;

drop trigger if exists offers_price_guard_trg on offers;
create trigger offers_price_guard_trg
  before update on offers
  for each row execute function offers_price_guard();

-- Tek yazma yolu. Taban altı talebi REDDEDER ama KAYDEDER (hata fırlatmaz —
-- fırlatsaydı kayıt da geri alınırdı; K2'nin can alıcı noktası budur).
create or replace function offer_set_price(
  p_offer_id uuid,
  p_new_price numeric,
  p_reason text,
  p_actor_user uuid default null
)
returns table (ok boolean, outcome text, decision_id uuid, floor_tl numeric, message text)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_offer   offers%rowtype;
  v_floor   numeric(14,2);
  v_kind    price_decision_kind;
  v_dec_id  uuid;
begin
  select * into v_offer from offers where id = p_offer_id for update;
  if not found then
    raise exception 'offer % bulunamadı', p_offer_id using errcode = 'no_data_found';
  end if;

  if v_offer.status = 'locked' then
    raise exception 'kilitli teklifin fiyatı değiştirilemez (SKILL.md:151-152)'
      using errcode = 'raise_exception';
  end if;

  if p_reason is null or char_length(btrim(p_reason)) = 0 then
    raise exception 'gerekçe zorunlu (SKILL.md:134-136)' using errcode = 'raise_exception';
  end if;

  if v_offer.operating_cost_tl is null then
    raise exception 'operating_cost_tl olmadan fiyat yazılamaz — taban hesaplanamaz (SKILL.md:126)'
      using errcode = 'raise_exception';
  end if;

  v_floor := v_offer.operating_cost_tl * 3;   -- gate_params: floor_multiplier, tunable=false

  -- ── TABAN ALTI: yazma YOK, kayıt VAR ──────────────────────────────────────
  if p_new_price < v_floor then
    insert into price_decisions
      (owner_id, offer_id, kind, from_tl, to_tl, attempted_tl,
       floor_at_decision_tl, reason, actor, decided_by)
    values
      (v_offer.owner_id, v_offer.id, 'floor_refusal', v_offer.price_tl, null, p_new_price,
       v_floor, p_reason, case when p_actor_user is null then 'engine' else 'owner' end,
       p_actor_user)
    returning id into v_dec_id;

    ok := false; outcome := 'floor_refusal'; decision_id := v_dec_id; floor_tl := v_floor;
    message := format(
      'Taban %s TL. Talep %s TL taban altında — yazılmadı. SKILL.md:127-128: taban altına '
      'inilmez, karşılayamıyorlarsa sakince çekilirsin. Karar kaydedildi (%s).',
      v_floor, p_new_price, v_dec_id);
    return next;
    return;
  end if;

  -- ── TABAN ÜSTÜ ────────────────────────────────────────────────────────────
  if v_offer.price_tl is null then
    v_kind := 'initial';
  elsif p_new_price > v_offer.price_tl then
    v_kind := 'raise';
  elsif p_new_price < v_offer.price_tl then
    v_kind := 'lower_above_floor';
  else
    ok := true; outcome := 'noop'; decision_id := null; floor_tl := v_floor;
    message := 'Fiyat değişmedi.';
    return next; return;
  end if;

  insert into price_decisions
    (owner_id, offer_id, kind, from_tl, to_tl, attempted_tl,
     floor_at_decision_tl, reason, actor, decided_by)
  values
    (v_offer.owner_id, v_offer.id, v_kind, v_offer.price_tl, p_new_price, null,
     v_floor, p_reason, case when p_actor_user is null then 'engine' else 'owner' end,
     p_actor_user)
  returning id into v_dec_id;

  perform set_config('recla.price_decision', v_dec_id::text, true);  -- true = işlem-yerel
  update offers set price_tl = p_new_price where id = p_offer_id;
  perform set_config('recla.price_decision', '', true);

  ok := true; outcome := v_kind::text; decision_id := v_dec_id; floor_tl := v_floor;
  message := format('Fiyat %s TL olarak yazıldı (taban %s TL).', p_new_price, v_floor);
  return next;
end $$;


-- ── 4 · deviation_rules / deviations — "kapı ikna edilemez"in şeması ─────────
--
-- K2'nin ikinci yarısı: `deviation_record` aracının KAPSAMINI veri olarak
-- kısıtla. Sapılamayacak kurallar deviable=false; onlara sapma kaydı
-- YAZILAMAZ (bildirimsel FK ile, tetikleyiciyle değil → atlanamaz).
create table if not exists deviation_rules (
  rule_id      text primary key,
  title        text not null,
  deviable     boolean not null,
  skill_source text not null,
  note         text,
  constraint deviation_rules_source_required check (char_length(btrim(skill_source)) > 0)
);

-- Bileşik FK için gerekli tekil anahtar.
do $$ begin
  alter table deviation_rules
    add constraint deviation_rules_rule_deviable_uniq unique (rule_id, deviable);
exception when duplicate_table or duplicate_object then null; end $$;

insert into deviation_rules (rule_id, title, deviable, skill_source, note) values
  ('offer.price.floor', 'Fiyat tabanı = operating cost × 3', false,
   'SKILL.md:127-128 + references/01-teklif-motoru.md:794',
   'K2: "Taban altına inilmez. Karşılayamıyorlarsa sakince çekilirsin — tartışma, gerekçe, savunma yok." SAPMA YOK.'),
  ('offer.mechanism.three_steps', 'Mekanizma tam 3 adım', false,
   'SKILL.md:118-121',
   '"4+ adım gerekiyorsa teklif şişkindir. Adım ekleme — mekanizmayı sadeleştir." SAPMA YOK.'),
  ('offer.fifteen_sec.gate', '15 saniye kapısı', false,
   'SKILL.md:151-152', 'Outreach ön şartı. SAPMA YOK.'),
  ('legal.tr.recipient_test', 'Alıcı tacir/esnaf testi', false,
   'SKILL.md:63-72', 'Hukuk kapısı. Tüketiciye soğuk gönderim yasak. SAPMA YOK.'),
  ('outreach.variable_y.verified', 'Variable Y doğrulanmamışsa lead atlanır', false,
   'SKILL.md:201 + references/03-outreach-motoru-yazili.md:327 (F4)',
   'Uydurma gözlem = güven kaybı. SAPMA YOK — yol değiştir ya da lead''i atla.'),

  ('offer.price.lower_above_floor', 'Taban ÜSTÜNDE fiyat indirimi', true,
   'SKILL.md:132-136',
   'K2: "Fiyatı düşürüyorsan bu bir motor sonucu değil, OPERATÖR KARARIDIR — yazılı hâle getir ve gerekçelendir."'),
  ('outreach.cadence.days', 'Cadence gün dizisi', true,
   'SKILL.md:192-195', 'gate_params üzerinden ayarlanabilir.'),
  ('outreach.touch.caps', 'Dokunuş tavanları', true,
   'SKILL.md:196', 'gate_params üzerinden ayarlanabilir.'),
  ('offer.scope.revisions', 'Revizyon sayısı', true,
   'SKILL.md:123-124', 'Skill sayı vermiyor; kapsam kararı operatörün.')
on conflict (rule_id) do nothing;

create table if not exists deviations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  rule_id  text not null,
  -- Bileşik FK'nın sabit tarafı: her zaman true. CHECK bunu garanti eder.
  rule_deviable boolean not null default true
    constraint deviations_rule_deviable_is_true check (rule_deviable),
  subject_type text not null check (subject_type in ('offer','lead','batch','campaign','call','system')),
  subject_id   uuid not null,
  reason       text not null constraint deviations_reason_required
                 check (char_length(btrim(reason)) > 0),
  approved_by  uuid references auth.users(id),
  approval_id  uuid,                       -- 0048'de approvals(id)'ye FK eklenir
  engine_run_id uuid,
  created_at   timestamptz not null default now(),

  -- ⛔ Sapılamayan kurala sapma kaydı YAZILAMAZ. Bildirimsel, atlanamaz.
  constraint deviations_rule_must_be_deviable
    foreign key (rule_id, rule_deviable) references deviation_rules (rule_id, deviable)
);

create index if not exists deviations_owner_idx on deviations (owner_id, created_at desc);
create index if not exists deviations_subject_idx on deviations (subject_type, subject_id);

comment on table deviations is
  'K2: motor kuralından sapma sicili. FK, deviation_rules.deviable=false olan kurallara '
  'sapma yazılmasını ŞEMA DÜZEYİNDE imkânsız kılar — prompt disiplini değil.';


-- ── 5 · engine_runs — motor adım defteri ─────────────────────────────────────
create table if not exists engine_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  engine text not null check (engine in
    ('offer','list','outreach','call','delivery','measure','frame','prototype','swarm','legal')),
  step   text not null,                              -- 'offer.3.6', 'call.stage.4'
  subject_type text check (subject_type in ('offer','lead','batch','campaign','call','system')),
  subject_id   uuid,
  status text not null check (status in ('open','passed','failed','skipped','overridden')),
  input  jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  reason text,                                       -- geçmediyse NEDEN

  -- Y6 · KISMİ KAPI İTİRAFI: hangi kontroller koştu, hangileri ATLANDI.
  -- "TEK GÖNDERİM KAPISI" adını taşıyan bir nesnenin eksik kontrollerle
  -- gelmesi, kapı olmamasından daha tehlikelidir (sahte güvence).
  checks_run     text[] not null default '{}',
  checks_skipped text[] not null default '{}',

  actor  text not null check (actor in ('engine','model','owner','cron')),
  skill_version_id uuid references skill_versions(id),
  created_at timestamptz not null default now()
);

create index if not exists engine_runs_owner_idx   on engine_runs (owner_id, engine, created_at desc);
create index if not exists engine_runs_subject_idx on engine_runs (subject_type, subject_id, created_at desc);
create index if not exists engine_runs_gaps_idx    on engine_runs (owner_id, created_at desc)
  where array_length(checks_skipped, 1) > 0;


-- ── 6 · calls — §6 KARAR GÖRÜŞMESİ MOTORU ───────────────────────────────────
create table if not exists calls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  lead_id  uuid references leads(id) on delete set null,
  offer_id uuid references offers(id) on delete set null,

  -- O3 · 13 aşama LİNEER DEĞİL: 7/8/9 "kesinti"dir, sıra dışı tetiklenir.
  -- `[KANIT]` SKILL.md:220-224. Bu yüzden akış aşaması 1-6 ve 10-13 ile sınırlı;
  -- kesintiler ayrı tabloda (call_interrupts) zaman damgalı tutulur.
  stage int not null default 1
    constraint calls_stage_is_flow_stage
      check (stage between 1 and 13 and stage not in (7, 8, 9)),

  -- §6.3 karar durumu testi
  auth_can_say_yes boolean, auth_can_commit_resources boolean, auth_can_end_permanently boolean,
  risk_owner_name  text,                             -- "Riski burada kim taşıyor?"

  -- §6.4 sahte ilerleme sinyalleri (1..6)
  fake_progress_flags int[] not null default '{}',

  -- §6.5 çıkış limitleri — gate_params ile aynı sayılar (call.limits.*)
  structural_fix_used int not null default 0 check (structural_fix_used <= 1),
  escalation_used     int not null default 0 check (escalation_used     <= 1),
  compression_used    int not null default 0 check (compression_used    <= 1),

  -- §6.2 üç sonuçtan biri
  outcome call_outcome,
  next_step_text text, next_step_at timestamptz, next_step_mutual boolean,

  created_at timestamptz not null default now(),
  closed_at  timestamptz,

  constraint calls_advance_needs_all_three check (
    outcome is distinct from 'advance'
    or (next_step_text is not null and next_step_at is not null and next_step_mutual is true)
  )
);
create index if not exists calls_owner_idx on calls (owner_id, created_at desc);

-- O3 · kesintiler: 7 Meydan Okuma · 8 İtiraz Önleme · 9 İtiraz Karşılama
create table if not exists call_interrupts (
  id uuid primary key default gen_random_uuid(),
  call_id uuid not null references calls(id) on delete cascade,
  owner_id uuid not null references owners(id) on delete cascade,
  interrupt_stage int not null check (interrupt_stage in (7, 8, 9)),
  from_stage int not null,                 -- kesinti geldiğinde akış hangi aşamadaydı
  observed   text,                         -- karşı tarafın söylediği, birebir
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists call_interrupts_call_idx on call_interrupts (call_id, created_at);

comment on table call_interrupts is
  'O3: SKILL.md:220-224 — 7/8/9 sıradan aşama değil KESİNTİDİR. Tek stage sayacı '
  'geri dönüşü kaybeder; bu tablo kesintiyi zaman damgasıyla saklar.';


-- ── 7 · leads genişletmesi — §4 liste + §5 outreach ─────────────────────────
alter table leads
  add column if not exists decision_role text
    check (decision_role in ('owner','founder','manager','gatekeeper','unknown')),
  add column if not exists authority_confirmed boolean not null default false,
  add column if not exists recipient_klass recipient_class not null default 'unknown',

  -- §5.3 Variable Y — doğrulanmamışsa lead ATLANIR  `[KANIT]` SKILL.md:201
  -- K3 · `lane` alanı YENİ: gözlemin hangi yüzeyden geldiğini ayırır.
  --   'web_page' → references/03-...:305-318 tablosundaki alanlar (site şart)
  --   'gbp'      → Google İşletme Profili yüzeyi (K3'ün üçüncü yolu; opt-in)
  add column if not exists variable_y text,
  add column if not exists variable_y_lane text
    check (variable_y_lane in ('web_page','gbp')),
  add column if not exists variable_y_kind text,
  add column if not exists variable_y_source_url  text,
  add column if not exists variable_y_observed_at timestamptz,
  add column if not exists variable_y_verified_at timestamptz,

  -- §4.3 zorunlu kalite adımları
  add column if not exists dns_ok         boolean,
  add column if not exists dns_checked_at timestamptz,
  add column if not exists source_url     text,      -- §4.2 her adresin kaynağı

  -- §4.4 eleme
  add column if not exists excluded_reason text,

  -- §5.2 cadence
  add column if not exists cadence_day        int not null default 0,
  add column if not exists cadence_started_at timestamptz,
  add column if not exists nurture_until      date;

create index if not exists leads_cadence_idx on leads (owner_id, cadence_day, last_sent_at);
create index if not exists leads_excluded_idx on leads (owner_id, excluded_reason)
  where excluded_reason is not null;

-- Variable Y bütünlüğü: doğrulandı damgası varsa kaynak URL ve lane ZORUNLU.
do $$ begin
  alter table leads add constraint leads_variable_y_needs_source
    check (variable_y_verified_at is null
           or (variable_y_source_url is not null
               and char_length(btrim(variable_y_source_url)) > 0
               and variable_y_lane is not null
               and variable_y is not null));
exception when duplicate_object then null; end $$;


-- ── 8 · messages genişletmesi — §5.4 göreli uzunluk ölçümü ──────────────────
alter table messages
  add column if not exists word_count   int,
  add column if not exists cadence_step int,
  add column if not exists offer_id     uuid references offers(id) on delete set null,
  add column if not exists gate_run_id  uuid;         -- hangi engine_runs satırı geçirdi

create index if not exists messages_cadence_idx
  on messages (lead_id, cadence_step) where direction = 'out';


-- ── 9 · K5'in YERİNE GEÇEN KURAL: göreli uzunluk kapısı ─────────────────────
--
-- `[KANIT]` SKILL.md:203-204 (§5.4 Uzunluk kuralı):
--   "**Her takip bir öncekinden kısa.** Saha ölçümü: 83 → 69 → 44 → 15 kelime."
-- Bu GÖRELİ bir kuraldır. 83/69/44/15 ÖLÇÜMDÜR, eşik değildir.
-- `[KANIT]` references/03-outreach-motoru-yazili.md:648 aynı kuralı tablo hâlinde
--   veriyor: "Baz | #1'den kısa | #2'den kısa | Dizinin en kısası".
--
-- Mutlak kelime eşiği YOK — çünkü skill vermiyor (K5).
create or replace function outreach_followup_length_ok(
  p_lead_id uuid,
  p_word_count int
) returns boolean
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare v_prev int;
begin
  if p_word_count is null then
    return false;   -- ölçülmemiş metin kapıdan geçemez
  end if;
  select m.word_count into v_prev
    from messages m
   where m.lead_id = p_lead_id
     and m.direction = 'out'
     and m.word_count is not null
   order by coalesce(m.sent_at, m.created_at) desc
   limit 1;

  if v_prev is null then
    return true;    -- ilk temas: önceki yok, göreli kural uygulanmaz
  end if;
  return p_word_count < v_prev;
end $$;

comment on function outreach_followup_length_ok(uuid, int) is
  'K5: mutlak kelime eşiği yerine skill''in gerçek kuralı — her takip bir öncekinden kısa '
  '(SKILL.md:203-204). Eşik sayısı BİLEREK yok.';


-- ── 10 · K4 · RLS — yedi yeni tablonun HEPSİ ────────────────────────────────
--
-- Desen kaynağı: 0001_init.sql:186-231 (enable + policy + current_owner_id())
-- ve 0024:97-116 (revoke/grant + service_role). İkisi birleştirildi.
--
-- ⚠️ KRİTİK: RLS'i açmak tek başına yetmez. Supabase varsayılan privilege'ları
-- yeni tablolara anon/authenticated GRANT'ı verebilir; önce REVOKE, sonra
-- gerekiyorsa yalnız SELECT GRANT'ı. GRANT olmadan politika ÖLÜDÜR
-- (analiz/08 §5.5 `approvals` bloğunun hatası buydu).

alter table offers          enable row level security;
alter table price_decisions enable row level security;
alter table deviation_rules enable row level security;
alter table deviations      enable row level security;
alter table engine_runs     enable row level security;
alter table calls           enable row level security;
alter table call_interrupts enable row level security;

revoke all on offers, price_decisions, deviation_rules, deviations,
              engine_runs, calls, call_interrupts
  from anon, authenticated;

-- Kiracı OKUMASI gereken tablolar: yalnız SELECT, yalnız kendi satırı.
grant select on offers          to authenticated;
grant select on price_decisions to authenticated;
grant select on deviations      to authenticated;
grant select on calls           to authenticated;
grant select on call_interrupts to authenticated;

drop policy if exists offers_owner_select on offers;
create policy offers_owner_select on offers
  for select using (owner_id = current_owner_id());

drop policy if exists price_decisions_owner_select on price_decisions;
create policy price_decisions_owner_select on price_decisions
  for select using (owner_id = current_owner_id());

drop policy if exists deviations_owner_select on deviations;
create policy deviations_owner_select on deviations
  for select using (owner_id = current_owner_id());

drop policy if exists calls_owner_select on calls;
create policy calls_owner_select on calls
  for select using (owner_id = current_owner_id());

drop policy if exists call_interrupts_owner_select on call_interrupts;
create policy call_interrupts_owner_select on call_interrupts
  for select using (owner_id = current_owner_id());

-- INSERT/UPDATE/DELETE politikası YOK → kiracı kendi teklifini/sapmasını
-- doğrudan yazamaz. Yazma yalnız service_role (Edge Function) üzerinden.
--
-- engine_runs + deviation_rules: kiracıya HİÇ açılmaz (motorun iç defteri ve
-- kural sicili). Politika yok, grant yok → deny-by-default.

grant select, insert, update, delete on offers          to service_role;
grant select, insert, update, delete on price_decisions to service_role;
grant select, insert, update, delete on deviation_rules to service_role;
grant select, insert, update, delete on deviations      to service_role;
grant select, insert, update, delete on engine_runs     to service_role;
grant select, insert, update, delete on calls           to service_role;
grant select, insert, update, delete on call_interrupts to service_role;

-- Fonksiyonlar RPC olarak dışarı açılmasın (analiz/04 B-10 deseni).
revoke all on function offer_set_price(uuid, numeric, text, uuid)
  from public, anon, authenticated;
revoke all on function outreach_followup_length_ok(uuid, int)
  from public, anon, authenticated;
revoke all on function offers_price_guard() from public, anon, authenticated;
-- Tetikleyici fonksiyonuna service_role EXECUTE'u bilerek veriliyor: PostgreSQL
-- tetikleyici ateşlerken EXECUTE denetimi yapmaz ama sürümler arası davranışa
-- güvenmemek için açık bırakıldı (maliyeti sıfır, belirsizliği kaldırır).
grant execute on function offers_price_guard() to service_role;
grant execute on function offer_set_price(uuid, numeric, text, uuid) to service_role;
grant execute on function outreach_followup_length_ok(uuid, int)     to service_role;
