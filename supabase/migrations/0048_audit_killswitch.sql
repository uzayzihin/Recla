-- =============================================================================
-- 0048_audit_killswitch.sql — denetim günlüğü (append-only) · durdurma anahtarı
--                             · onay kuyruğu · TOCTOU kapatma
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   0) Ön koşul: 0044–0047 uygulanmış.
--
--   1) Uygula iki kez (idempotent):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0048_audit_killswitch.sql
--
--   2) Denetim günlüğü append-only mi?
--        select log_event(null, 'test.event', null, '{}'::jsonb, 'system', 'info');
--        update events set type = 'hack' where type = 'test.event';
--      BEKLENEN: HATA — 'events append-only: UPDATE/DELETE yasak'
--        delete from events where type = 'test.event';
--      BEKLENEN: aynı hata.
--
--   3) Kill switch — platform seviyesi:
--        select * from send_allowed((select id from owners limit 1));
--      Temiz kurulumda beklenen: allowed=false, reason='compliance_record_missing'
--      (owner_compliance henüz doldurulmadı). Kapı VARSAYILAN OLARAK KAPALI —
--      bu doğru davranış: eksik yasal kimlikle gönderim olmaz.
--      Tam yol açık olduğunda checks_run 8 eleman olur:
--        platform_flag, owner_exists, owner_robot_active, owner_not_paused,
--        legal_identity, iys_brand, unsub_base_url, offer_locked
--        update platform_flags set value='false'::jsonb where key='send_enabled';
--        select * from send_allowed((select id from owners limit 1));
--      BEKLENEN: allowed=false, reason='platform_send_disabled', checks_run TEK eleman
--                (platform anahtarı ilk sırada, gerisi hiç koşmuyor).
--        update platform_flags set value='true'::jsonb where key='send_enabled';
--
--   4) Kill switch — kiracı seviyesi (BUGÜN ÖLÜ OLAN KOLON):
--        update owners set robot_active=false where id=(select id from owners limit 1);
--        select * from send_allowed((select id from owners limit 1));
--      BEKLENEN: allowed=false, reason='owner_robot_inactive'.
--
--   5) Y6 · Kapı DÜRÜSTLÜĞÜ — atlanan kontroller raporlanıyor mu?
--        select checks_skipped from send_allowed((select id from owners limit 1));
--      Beklenen: owner_compliance kaydı yoksa 'legal_identity' ve 'iys_brand'
--      checks_skipped içinde görünür — yani kapı eksik olduğunu İTİRAF EDER.
--
--   6) TOCTOU:
--        \d batches
--      Beklenen kolonlar: content_hash, approved_content_hash, approved_by,
--      frozen_at, offer_id.
--
--   7) RLS:
--        set role authenticated;
--        select count(*) from platform_flags;   -- BEKLENEN: permission denied
--        select count(*) from approvals;        -- 0 satır (kendi owner'ı yok)
--        insert into approvals (owner_id, kind, subject_type, subject_id, summary)
--          values (gen_random_uuid(),'offer_lock','offer',gen_random_uuid(),'x');
--                                               -- BEKLENEN: permission denied
--        reset role;
--
--   8) daily_counters RLS sızıntısı (analiz/04 B-5) kapandı mı?
--        select relrowsecurity, reloptions from pg_class where relname='daily_counters';
--      Beklenen: reloptions içinde security_invoker=true (PG15+).
--
-- ## ROLLBACK
--
--   drop trigger  if exists events_append_only_trg on events;
--   drop function if exists events_append_only() cascade;
--   drop function if exists log_event(uuid, text, uuid, jsonb, text, text, uuid, text[], text[]) cascade;
--   drop function if exists send_allowed(uuid, text) cascade;
--   drop table    if exists approvals cascade;
--   drop type     if exists approval_kind;
--   drop table    if exists platform_flags cascade;
--   alter table events   drop column if exists actor, drop column if exists severity,
--                        drop column if exists gate_run_id, drop column if exists skill_version_id,
--                        drop column if exists checks_run, drop column if exists checks_skipped;
--   alter table batches  drop column if exists content_hash,
--                        drop column if exists approved_content_hash,
--                        drop column if exists approved_by, drop column if exists frozen_at,
--                        drop column if exists offer_id;
--   alter table deviations drop constraint if exists deviations_approval_fk;
--   -- daily_counters geri alma (B-5'i geri getirir, tavsiye edilmez):
--   --   alter view daily_counters set (security_invoker = false);
--
-- ## BULGU — "KILL SWITCH" BUGÜN YOK
--
--   `[KANIT]` `owners.robot_active boolean default true` YALNIZCA
--   `0001_init.sql:20`'de geçiyor. Tüm repoda başka HİÇBİR yerde okunmuyor:
--     grep -rn "robot_active" --include=*.ts --include=*.sql --include=*.json .
--       → tek sonuç: supabase/migrations/0001_init.sql:20
--     grep -c "robot_active" index.html  → 0
--   Yani analiz/08 Dilim 0'ın 1. maddesi ("kill switch var, bağla") aslında
--   "kill switch YOK, yaz" işidir. Bu dosya onu gerçek yapar: tek okuma
--   noktası `send_allowed()`, ve her gönderim yolu onu çağırmak zorunda.
-- =============================================================================


-- ── 1 · events genişletmesi — analiz/07 §1.3: bugün BOŞ BİR KABUK ───────────
alter table events
  add column if not exists actor    text,
  add column if not exists severity text not null default 'info',
  add column if not exists gate_run_id uuid,
  add column if not exists skill_version_id uuid references skill_versions(id),
  -- Y6 · kapı dürüstlüğü: hangi kontrol koştu, hangisi ATLANDI
  add column if not exists checks_run     text[] not null default '{}',
  add column if not exists checks_skipped text[] not null default '{}';

do $$ begin
  alter table events add constraint events_actor_chk
    check (actor is null or actor in ('engine','model','owner','cron','system'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table events add constraint events_severity_chk
    check (severity in ('debug','info','warn','error','critical'));
exception when duplicate_object then null; end $$;

create index if not exists events_severity_idx on events (severity, created_at desc)
  where severity in ('warn','error','critical');
create index if not exists events_gaps_idx on events (created_at desc)
  where array_length(checks_skipped, 1) > 0;


-- ── 2 · Append-only zorlaması ────────────────────────────────────────────────
-- Denetim günlüğü değiştirilemez olmalı. Bugün `events`'e yazan tek bir kod
-- yolu bile yok `[KANIT]` (grep: index.ts'te `from("events")` 0 sonuç), yani
-- bu kısıt hiçbir mevcut davranışı bozmaz.
create or replace function events_append_only() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception 'events append-only: UPDATE/DELETE yasak (denetim günlüğü)'
    using errcode = 'raise_exception';
end $$;

drop trigger if exists events_append_only_trg on events;
create trigger events_append_only_trg
  before update or delete on events
  for each row execute function events_append_only();

-- Tek yazıcı. Kod her yerde bunu çağırır → format tutarlı, alan unutulmaz.
create or replace function log_event(
  p_owner_id uuid,
  p_type     text,
  p_ref_id   uuid          default null,
  p_payload  jsonb         default '{}'::jsonb,
  p_actor    text          default 'system',
  p_severity text          default 'info',
  p_gate_run_id uuid       default null,
  p_checks_run     text[]  default '{}',
  p_checks_skipped text[]  default '{}'
) returns bigint
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_id bigint;
begin
  insert into events (owner_id, type, ref_id, payload, actor, severity,
                      gate_run_id, checks_run, checks_skipped)
  values (p_owner_id, p_type, p_ref_id, coalesce(p_payload, '{}'::jsonb),
          p_actor, p_severity, p_gate_run_id,
          coalesce(p_checks_run, '{}'), coalesce(p_checks_skipped, '{}'))
  returning id into v_id;
  return v_id;
end $$;


-- ── 3 · platform_flags — platform çapında durdurma ──────────────────────────
create table if not exists platform_flags (
  key        text primary key,
  value      jsonb not null,
  reason     text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into platform_flags (key, value, reason) values
  ('send_enabled', 'true'::jsonb, 'varsayılan açık'),
  ('outreach_engine_enabled', 'false'::jsonb,
   'Dilim 3 canlıya alınana kadar kapalı — eski followup cron''u ile çakışmasın (O4).')
on conflict (key) do nothing;


-- ── 4 · send_allowed() — TEK GÖNDERİM KAPISININ VERİ TARAFI ─────────────────
--
-- Y6 · Kapı EKSİK KONTROL LİSTESİ taşır. "TEK GÖNDERİM KAPISI" adını taşıyan
-- ama yarım gelen bir nesne, kapı olmamasından daha tehlikelidir: gönderim
-- "kapıdan geçmiş" görünür ve denetim kaydına öyle yazılır. Bu fonksiyon
-- neyi kontrol ETMEDİĞİNİ de döndürür; çağıran onu events'e yazmak zorunda.
create or replace function send_allowed(
  p_owner_id  uuid,
  p_system_id text default null
)
returns table (
  allowed boolean,
  reason  text,
  checks_run     text[],
  checks_skipped text[]
)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare
  v_run     text[] := '{}';
  v_skipped text[] := '{}';
  v_owner   owners%rowtype;
  v_comp    owner_compliance%rowtype;
  v_flag    jsonb;
  v_locked  int;
begin
  -- ⚠️ ::text KASITLI (2026-08-02'de canlı koşumda yakalandı)
  --   `text[] || 'literal'`  PostgreSQL'de belirsizdir: `array_cat(anyarray,anyarray)`
  --   ile `array_append(anyarray,anyelement)` arasında kalır ve bazı bağlamlarda
  --   cat'e çözülüp  ERROR: malformed array literal  verir.
  --   ::text yazınca array_append kesinleşir. Kaldırma.
  --   (Bu hata 0053'te yamanmıştı; yama kaldırıldı, kök burada düzeltildi —
  --    yığın 0048 ile 0053 arasında durursa fonksiyon bozuk kalıyordu.)

  -- 1) platform anahtarı
  select value into v_flag from platform_flags where key = 'send_enabled';
  v_run := v_run || 'platform_flag'::text;
  if coalesce(v_flag, 'false'::jsonb) <> 'true'::jsonb then
    allowed := false; reason := 'platform_send_disabled';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- 2) kiracı kill switch  (bugün ÖLÜ olan kolon — bkz. dosya başlığı)
  select * into v_owner from owners where id = p_owner_id;
  v_run := v_run || 'owner_exists'::text;
  if not found then
    allowed := false; reason := 'owner_not_found';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'owner_robot_active'::text;
  if coalesce(v_owner.robot_active, true) = false then
    allowed := false; reason := 'owner_robot_inactive';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'owner_not_paused'::text;
  if v_owner.paused_at is not null then
    allowed := false; reason := 'owner_paused:' || coalesce(v_owner.paused_reason, '');
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- 3) yasal kimlik (m.8/2) — kayıt yoksa kontrol ATLANDI olarak raporlanır
  select * into v_comp from owner_compliance where owner_id = p_owner_id;
  if not found then
    v_skipped := v_skipped || 'legal_identity'::text || 'iys_brand'::text;
    allowed := false; reason := 'compliance_record_missing';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'legal_identity'::text;
  if v_comp.legal_name is null or v_comp.mersis_no is null
     or v_comp.address is null or v_comp.contact_phone is null then
    allowed := false; reason := 'legal_identity_incomplete';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'iys_brand'::text;
  if v_comp.iys_brand_code is null or v_comp.iys_verified_at is null then
    allowed := false; reason := 'iys_brand_missing';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'unsub_base_url'::text;
  if v_comp.unsub_base_url is null then
    allowed := false; reason := 'unsub_url_missing';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- 4) kilitli teklif (SKILL.md:151-152)
  v_run := v_run || 'offer_locked'::text;
  select count(*) into v_locked from offers o
   where o.owner_id = p_owner_id
     and o.status = 'locked'
     and (p_system_id is null or coalesce(o.system_id, '') = coalesce(p_system_id, ''));
  if v_locked = 0 then
    allowed := false; reason := 'no_locked_offer';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- ⚠️ BU FONKSİYONUN KAPSAMADIKLARI — çağıran bunları AYRICA çalıştırmalı.
  -- Burada yapılamazlar çünkü lead/parti bağlamı gerekiyor:
  v_skipped := v_skipped
    || 'suppression_per_lead'      -- is_email_suppressed(), lead başına
    || 'iys_optout_per_lead'       -- iys_consents.state='opt_out'
    || 'recipient_class_per_lead'  -- segment_match() → consumer ise blok
    || 'variable_y_per_lead'       -- leads.variable_y_verified_at
    || 'cadence_cap_per_lead'      -- gate_params.outreach.touch.*
    || 'followup_length_per_msg';  -- outreach_followup_length_ok()

  allowed := true; reason := 'ok';
  checks_run := v_run; checks_skipped := v_skipped; return next;
end $$;

comment on function send_allowed(uuid, text) is
  'Kapının KİRACI SEVİYESİ yarısı. Lead seviyesindeki kontroller checks_skipped ile '
  'AÇIKÇA raporlanır (Y6) — çağıran onları koşmadan gönderim yapamaz ve events''e '
  'hangi kontrollerin koşmadığını yazmak zorundadır.';


-- ── 5 · approvals — §8 onay kuyruğu (üç irtifa) ─────────────────────────────
do $$ begin create type approval_kind as enum
       ('offer_lock','campaign_gate','message_batch','deviation');
exception when duplicate_object then null; end $$;

create table if not exists approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  kind approval_kind not null,
  subject_type text not null,
  subject_id   uuid not null,
  summary      text not null,          -- kullanıcıya gösterilen tek cümle
  payload      jsonb not null default '{}'::jsonb,
  gate_report  jsonb not null default '{}'::jsonb,  -- hangi kapı geçti/kaldı
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','expired')),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  decision_note text,
  content_hash  text,
  created_at timestamptz not null default now(),

  -- Sapmada gerekçe ZORUNLU (SKILL.md:134-136)
  constraint approvals_deviation_needs_note
    check (kind <> 'deviation' or status <> 'approved'
           or (decision_note is not null and char_length(btrim(decision_note)) > 0)),
  -- Karar verildiyse kim ve ne zaman dolu olmalı
  constraint approvals_decided_shape
    check (status in ('pending','expired')
           or (decided_at is not null))
);

create index if not exists approvals_pending_idx
  on approvals (owner_id, status, created_at desc) where status = 'pending';
create index if not exists approvals_subject_idx on approvals (subject_type, subject_id);

-- 0046'da bırakılan FK burada bağlanıyor (approvals o an henüz yoktu).
do $$ begin
  alter table deviations
    add constraint deviations_approval_fk
    foreign key (approval_id) references approvals(id) on delete set null;
exception when duplicate_object then null; end $$;


-- ── 6 · TOCTOU kapatma — analiz/07 §1.2 Delik B ─────────────────────────────
alter table batches
  add column if not exists content_hash          text,
  add column if not exists approved_content_hash text,
  add column if not exists approved_by           uuid references auth.users(id),
  add column if not exists frozen_at             timestamptz,
  add column if not exists offer_id              uuid references offers(id) on delete set null;

comment on column batches.approved_content_hash is
  'Onay anındaki içerik özeti. Gönderim öncesi content_hash ile karşılaştırılır; '
  'tutmuyorsa gönderim reddedilir (onay-gönderim arası değişiklik = TOCTOU).';

create index if not exists batches_offer_idx on batches (offer_id) where offer_id is not null;


-- ── 7 · analiz/04 B-5 · daily_counters RLS baypası ──────────────────────────
-- View, sahibinin haklarıyla çalıştığı için RLS'i baypas ediyor → tüm
-- owner'ların günlük metrikleri okunabiliyor. PG15+ `security_invoker` bunu
-- kapatır. Sürüm eskiyse NOTICE bırakıp geçer (kırmaz).
do $$
begin
  if to_regclass('public.daily_counters') is null then
    raise notice '0048: daily_counters görünümü yok — atlandı.';
  elsif current_setting('server_version_num')::int >= 150000 then
    execute 'alter view daily_counters set (security_invoker = true)';
  else
    raise notice '0048: PostgreSQL < 15 → security_invoker yok. daily_counters '
                 'için ayrı çözüm gerekli (analiz/04 B-5).';
  end if;
end $$;


-- ── 8 · K4 · RLS ────────────────────────────────────────────────────────────
alter table platform_flags enable row level security;
alter table approvals      enable row level security;

revoke all on platform_flags from anon, authenticated;
revoke all on approvals      from anon, authenticated;

-- Kiracı kendi onay kuyruğunu GÖRÜR (ekranda listelenecek), KARAR VEREMEZ.
-- Karar Edge Function üzerinden gider (content_hash doğrulaması orada).
grant select on approvals to authenticated;
drop policy if exists approvals_owner_select on approvals;
create policy approvals_owner_select on approvals
  for select using (owner_id = current_owner_id());

-- platform_flags: politika yok + grant yok → yalnız service_role.
grant select, insert, update, delete on platform_flags to service_role;
grant select, insert, update, delete on approvals      to service_role;

-- events zaten 0001:193'te RLS'li ve `events_owner_select` politikası var.
-- Ama INSERT/UPDATE/DELETE grant'ı geri alınmalı (append-only tetikleyicisi
-- UPDATE/DELETE'i durdurur ama INSERT'i kiracı yapabiliyorsa günlük kirletilir).
revoke insert, update, delete on events from anon, authenticated;
grant select, insert on events to service_role;

revoke all on function log_event(uuid, text, uuid, jsonb, text, text, uuid, text[], text[])
  from public, anon, authenticated;
revoke all on function send_allowed(uuid, text) from public, anon, authenticated;
revoke all on function events_append_only()     from public, anon, authenticated;
grant execute on function events_append_only() to service_role;   -- tetikleyici, bkz. 0046 notu
grant execute on function log_event(uuid, text, uuid, jsonb, text, text, uuid, text[], text[])
  to service_role;
grant execute on function send_allowed(uuid, text) to service_role;
