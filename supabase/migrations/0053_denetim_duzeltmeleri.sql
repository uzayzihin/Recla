-- =============================================================================
-- 0053_denetim_duzeltmeleri.sql
--   `90-KOD-DENETIMI.md`nin BLOCKER bulgularinin uygulanabilir hali.
--     §1  K-1 · send_allowed() her cagrida "malformed array literal" ile dusuyor
--     §2  K-2 · events.actor listesinde 'lead' yok -> WA/IG ret dali geri aliniyor
--     §3  K-3 · events append-only tetikleyicisi kiraci silmeyi kilitliyor (KVKK m.7)
--     §4  K-5 · 0045'te dusen trigram indeksinin telafisi (sema-nitelenmis)
--     §5  Y-6 · segment_policy'de eksik kalan iki desen (ortodonti / implantoloji)
--
--   SIRA: 0044 -> 0045 -> 0046 -> 0047 -> 0048 -> 0049 -> 0050 -> 0051 -> 0052
--         -> **0053**
--   Bu dosya YALNIZ mevcut nesneleri duzeltir; yeni tablo/kolon/enum ACMAZ.
--   Hicbir yerde drop table / drop column / alter column type yok.
--
--   ⚠️ K-4 (kiraci kapi kolonlarini yazabiliyor), Y-3 (TOCTOU), Y-4/Y-5
--   (bastirma kapsami) bu dosyada YOK — davranis degistiren, gerisi test
--   isteyen isler. Metinleri `90-KOD-DENETIMI.md` icinde hazir duruyor,
--   ayri migration olarak (0054+) yazilmalidir.
--
--   SIR POLITIKASI: bu dosyada hicbir anahtar/token DEGERI yok.
-- =============================================================================
--
-- ## TEST EDILMEDI — nasil dogrulanir
--
--   Bu dosyanin govdesi, bu oturumda AYAGA KALDIRILAN gercek bir PostgreSQL
--   16.13 uzerinde kosturuldu (`90-KOD-DENETIMI.md` §6'daki shim + repo tabani
--   + 0044…0052). Yine de KOSTURULMAYANLAR var; ikisini karistirma.
--
--   ✅ BU OTURUMDA KOSTURULDU:
--     1) Uygulama + ikinci gecis (idempotentlik)  -> ikisi de hatasiz
--     2) select allowed, reason, checks_run from send_allowed('<owner>');
--        -> ONCE: ERROR malformed array literal: "platform_flag"
--           SONRA: 1 satir; checks_run = {platform_flag,...}
--     3) select log_event('<owner>','optout.received',null,'{}'::jsonb,'lead','warn');
--        -> ONCE: events_actor_chk ihlali   SONRA: bigint id doner
--     4) delete from owners where id='<test owner>';
--        -> ONCE: "events append-only" hatasi, DELETE 0
--           SONRA: DELETE 1; ayni oturumda `update events set type='x'` HALA hata veriyor
--     5) select * from segment_match('Ortodonti Merkezi');  -> 0 satir iken 1 satir
--
--   ⬜ KOSTURULAMADI — canliya almadan once ZORUNLU:
--     6) Gercek Supabase uzerinde ayni sira (shim ~= Supabase DEGILDIR;
--        farklar: `90-KOD-DENETIMI.md` §6 tablosu)
--     7) n8n akislarinin bu fonksiyonlari hangi ROL ile cagirdigi:
--          bir Postgres dugumunden `select current_user;`
--        service_role degilse `permission denied for function` alirsin.
--     8) K-3 duzeltmesinin canlida gercek bir hesap silme akisinda calismasi
--        (auth.users -> owners -> events zinciri)
-- =============================================================================


-- ── 1 · K-1 · send_allowed() — 16 metin literali text'e tiplendi ─────────────
-- NEDEN: plpgsql'de `'platform_flag'` unknown tipindedir; `anyarray||anyarray`
-- operatoru `anyarray||anyelement`ten once eslesir ve motor literali text[]'e
-- cevirmeye calisip duser. Govde 0048'deki halinden MEKANIK olarak uretildi:
-- yalnizca `v_run :=` / `v_skipped :=` satirlarindaki literallere `::text`
-- eklendi, baska hicbir sey degismedi.
-- ROLLBACK: 0048'deki `create or replace function send_allowed(...)` blogunu
--           tekrar kostur. Sema degismiyor, veri degismiyor.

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
    || 'suppression_per_lead'::text      -- is_email_suppressed(), lead başına
    || 'iys_optout_per_lead'::text       -- iys_consents.state='opt_out'
    || 'recipient_class_per_lead'::text  -- segment_match() → consumer ise blok
    || 'variable_y_per_lead'::text       -- leads.variable_y_verified_at
    || 'cadence_cap_per_lead'::text      -- gate_params.outreach.touch.*
    || 'followup_length_per_msg'::text;  -- outreach_followup_length_ok()

  allowed := true; reason := 'ok';
  checks_run := v_run; checks_skipped := v_skipped; return next;
end $$;


-- ── 2 · K-2 · events.actor sozlugune 'lead' ─────────────────────────────────
-- NEDEN: `n8n/wa-inbound.json` ve `ig-inbound.json` ret dali
-- `log_event(..., 'lead', 'warn')` cagiriyor ve dort is (bastirma + messages.in
-- + mark_lead_optout + denetim kaydi) TEK ifadede. Kisit patlayinca dordu de
-- geri aliniyor: musteri "DUR" yaziyor, sistem hicbir sey yapmiyor.
-- KARAR: 'lead' mesru bir aktordur (eylemi baslatan odur). n8n tarafini
-- 'system'e cevirmek yerine sozluk genisletildi — kayit, olani anlatmali.
-- ⚠️ `engine_runs.actor` ve `price_decisions.actor` BILEREK genisletilmedi:
--    bir lead motor kosturmaz ve fiyat belirlemez. Uc tabloda uc farkli liste
--    olmasi bir tutarsizlik degil, kapsam farkidir.
-- ROLLBACK: asagidaki iki satiri 'lead' cikarilmis haliyle tekrar kostur.
--           ⚠️ once `delete from events where actor='lead';` gerekir, yoksa
--           kisit dogrulanamaz. O silme DENETIM KAYDI KAYBIDIR.
alter table events drop constraint if exists events_actor_chk;
alter table events add  constraint events_actor_chk
  check (actor is null or actor in ('engine','model','owner','cron','system','lead'));

comment on constraint events_actor_chk on events is
  '0053/K-2: ret (opt-out) olaylarinin aktoru lead''in kendisidir; '
  'wa-inbound / ig-inbound log_event(...,''lead'',...) cagiriyor.';


-- ── 3 · K-3 · append-only tetikleyicisi cascade DELETE'i engellemesin ────────
-- NEDEN: `0001_init.sql:160` events.owner_id ... on delete cascade.
-- Kiraci silinince cascade events'e DELETE gonderiyor, tetikleyici reddediyor,
-- TUM islem dusuyor -> KVKK m.7 imha hakki teknik olarak imkansiz.
-- 0048'in "bu kisit hicbir mevcut davranisi bozmaz" gerekcesi yalniz
-- YAZICILARI aramis, cascade'i degil.
-- KURAL: sahibi ARTIK YOKSA satir silinebilir (cascade). Sahip duruyorsa
-- elle silme HALA yasak. UPDATE her kosulda yasak.
-- ROLLBACK: 0048 §2'deki events_append_only() govdesini tekrar kostur.
--           ⚠️ Arada cascade ile silinmis denetim kayitlari geri gelmez.
create or replace function events_append_only() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $fn$
begin
  if tg_op = 'DELETE' then
    if old.owner_id is not null
       and not exists (select 1 from owners o where o.id = old.owner_id) then
      return old;   -- sahibi silinmis: cascade imhaya izin ver (KVKK m.7)
    end if;
  end if;
  raise exception 'events append-only: UPDATE/DELETE yasak (denetim gunlugu)'
    using errcode = 'raise_exception';
end $fn$;

comment on function events_append_only() is
  '0053/K-3: sahibi silinmis satirin cascade DELETE''ine izin verir (KVKK m.7 imha). '
  'Elle silme ve her turlu UPDATE hala yasak.';


-- ── 4 · K-5 · 0045'te dusen trigram indeksinin telafisi ─────────────────────
-- NEDEN: 0045:150 `gin (body gin_trgm_ops)` — operator sinifi SEMA-NITELENMIS
-- bir nesnedir; uzanti `extensions` semasina kuruluyor ve search_path'te o sema
-- yoksa cozulemez. Ustelik o `do $$` blogunun exception handler'i YOK -> dosya
-- orada oluyor ve gate_params / gate_param() / assert_gate_params_match_schema()
-- HIC yaratilmiyor, ama migration kosucusu geri kalanina "yesil" diyor.
-- ⚠️ BU BLOK YALNIZ INDEKSI TELAFI EDER. 0045 zaten dustuyse once 0045'i
--    duzeltip TEKRAR kosturmalisin (metin: 90-KOD-DENETIMI.md K-5) ve
--    `select count(*) from gate_params;` -> 21 gormelisin.
-- ROLLBACK: drop index if exists skill_chunks_trgm_idx;   (veri kaybi yok)
do $$
declare v_ns text;
begin
  if to_regclass('public.skill_chunks') is null then
    raise notice '0053: skill_chunks yok -> trigram indeksi atlandi (once 0045).';
    return;
  end if;
  select n.nspname into v_ns from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pg_trgm';
  if v_ns is null then
    raise notice '0053: pg_trgm yok -> trigram indeksi atlandi.';
  else
    execute format('create index if not exists skill_chunks_trgm_idx
                      on skill_chunks using gin (body %I.gin_trgm_ops)', v_ns);
  end if;
exception when others then
  raise notice '0053: trigram indeksi kurulamadi (%) - atlandi, dosya devam ediyor.', sqlerrm;
end $$;


-- ── 5 · Y-6 · segment_policy'de eksik kalan iki desen ────────────────────────
-- `satis/0052` §1 asil hatayi ('dis klinik' deseni 'dis klinigi' ile
-- eslesmiyor) zaten duzeltti ve bu oturumda DOGRULANDI:
--   segment_match('Dis Klinigi') -> 1 satir (pattern 'dis klini', block)
--   segment_match('Dis Hekimi')  -> 2 satir
-- Acik kalan tek sey ayni dikeyin diger yazimlari:
--   segment_match('Ortodonti Merkezi') -> 0 satir  `[KANIT]` bu oturumda kostu.
-- `[HIPOTEZ]` SKILL.md:63-72 "dis klinigi" diyor, "ortodonti" demiyor —
-- ayni dikeyin uzantisi oldugu icin ekleniyor, kaynak boyle etiketlendi.
-- ROLLBACK: delete from segment_policy where pattern_norm in ('ortodont','implantolo');
insert into segment_policy (pattern_norm, recipient_klass, enforcement, skill_source, note) values
  ('ortodont',   'consumer', 'block', 'SKILL.md:63-72 (ayni dikey)',
   '[0053/Y-6] dis klinigi dikeyinin diger yazimi; kaynak dogrudan adini vermiyor.'),
  ('implantolo', 'consumer', 'block', 'SKILL.md:63-72 (ayni dikey)',
   '[0053/Y-6] ayni dikey.')
on conflict (pattern_norm) do nothing;


-- ── KABUL KONTROLU (uygulamadan hemen sonra kosturulacak) ───────────────────
--   select allowed, reason, checks_run from send_allowed('<owner_uuid>');
--     -> HATA DEGIL, 1 SATIR donmeli
--   select log_event('<owner_uuid>','optout.received',null,'{}'::jsonb,'lead','warn');
--     -> bigint donmeli
--   select count(*) from segment_match('Ortodonti Merkezi');   -- >0
--   update events set severity='info' where id=(select min(id) from events);
--     -> HALA HATA vermeli (append-only bozulmadi)

