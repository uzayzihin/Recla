-- ============================================================================
-- 0105 · CANLI ÖN ÖLÇÜM (yalnız okuma) · göçten ÖNCE `--on`, göçten SONRA `--sonra` kipinde
-- ============================================================================
-- Çalıştıran: supabase/canli/0105_on_olcum.sh (DATABASE_URL kasadan; bu dosya yazma yapmaz, geçici tablo da açmaz).
-- İlk satır işlemi salt-okur yapar (PGOPTIONS havuzdan geçmiyor: hafıza tuzağı, APP-ROBOT-PLANI:31).
-- Çıktı: satır başına '✅|❌ <no>. <ölçü> · <değer>'. Bölüm sonunda 'ÖN ÖLÇÜM (<kip>) bölüm <b> <n>/<m>'.
-- psql değişkeni :kip = 'on' | 'sonra'
-- ============================================================================
set session characteristics as transaction read only;
begin;
select 'ℹ️ salt-okur işlem: ' || current_setting('transaction_read_only') || ' · kip ' || :'kip';

-- ── Bölüm 1 · şema ölçümleri (rol: bağlanan kullanıcı)
with
ad(no, tur, ad, var) as (values
  (11, 'tablo', 'geo_profiller', to_regclass('public.geo_profiller') is not null),
  (12, 'tablo', 'geo_sonuclar',  to_regclass('public.geo_sonuclar') is not null),
  (13, 'dizin', 'engine_runs_geo_kuyruk_idx', to_regclass('public.engine_runs_geo_kuyruk_idx') is not null),
  (14, 'dizin', 'engine_runs_geo_tek_is_uniq', to_regclass('public.engine_runs_geo_tek_is_uniq') is not null),
  (15, 'kısıt', 'engine_runs_geo_durum_check', exists (select 1 from pg_constraint where conname = 'engine_runs_geo_durum_check')),
  (16, 'sütun', 'engine_runs.basladi_at', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'engine_runs' and column_name = 'basladi_at')),
  (17, 'sütun', 'engine_runs.bitti_at',   exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'engine_runs' and column_name = 'bitti_at')),
  (18, 'sütun', 'engine_runs.kosucu',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'engine_runs' and column_name = 'kosucu')),
  (19, 'fonk', 'geo_profil_kaydet', to_regprocedure('public.geo_profil_kaydet(text,jsonb)') is not null),
  (20, 'fonk', 'geo_profil_durum',  to_regprocedure('public.geo_profil_durum(uuid,text,boolean)') is not null),
  (21, 'fonk', 'geo_is_iste',       to_regprocedure('public.geo_is_iste(uuid,text,uuid)') is not null),
  (22, 'fonk', 'geo_islerim',       to_regprocedure('public.geo_islerim(integer)') is not null),
  (23, 'fonk', 'geo_is_al',         to_regprocedure('public.geo_is_al(text,integer)') is not null),
  (24, 'fonk', 'geo_sonuc_yaz',     to_regprocedure('public.geo_sonuc_yaz(uuid,integer,text,text,jsonb)') is not null),
  (25, 'fonk', 'geo_is_bitir',      to_regprocedure('public.geo_is_bitir(uuid,text,jsonb,text)') is not null)),
k(no, ad, beklenen_on, beklenen_sonra) as (values
  (31, 'engine_runs_engine_check',
   'CHECK ((engine = ANY (ARRAY[''offer''::text, ''list''::text, ''outreach''::text, ''call''::text, ''delivery''::text, ''measure''::text, ''frame''::text, ''prototype''::text, ''swarm''::text, ''legal''::text])))',
   'CHECK ((engine = ANY (ARRAY[''offer''::text, ''list''::text, ''outreach''::text, ''call''::text, ''delivery''::text, ''measure''::text, ''frame''::text, ''prototype''::text, ''swarm''::text, ''legal''::text, ''geo''::text])))'),
  (32, 'engine_runs_status_check',
   'CHECK ((status = ANY (ARRAY[''open''::text, ''passed''::text, ''failed''::text, ''skipped''::text, ''overridden''::text])))',
   'CHECK ((status = ANY (ARRAY[''open''::text, ''passed''::text, ''failed''::text, ''skipped''::text, ''overridden''::text, ''calisiyor''::text, ''insan''::text])))'),
  (33, 'engine_runs_subject_type_check',
   'CHECK ((subject_type = ANY (ARRAY[''offer''::text, ''lead''::text, ''batch''::text, ''campaign''::text, ''call''::text, ''system''::text])))',
   'CHECK ((subject_type = ANY (ARRAY[''offer''::text, ''lead''::text, ''batch''::text, ''campaign''::text, ''call''::text, ''system''::text, ''geo_profil''::text])))')),
o(no, ad, gecti, deger) as (
  -- 1 · son göç 0104 mü (canlıda göç tablosu yok → imza nesneleri)
  select 1, '0103 imzası robot_hareket_defter var', to_regclass('public.robot_hareket_defter') is not null, null::text
  union all
  select 2, '0104 imzası robot_hareket_sayac_rol + robot_hareket_sayac_oku() var',
    to_regclass('public.robot_hareket_sayac_rol') is not null and to_regprocedure('public.robot_hareket_sayac_oku()') is not null, null
  union all
  select 3, 'geri_0105* arşiv şeması yok (önceki geri alma izi 0)', not exists (select 1 from pg_namespace where nspname like 'geri\_0105%'),
    (select string_agg(nspname, ',') from pg_namespace where nspname like 'geri\_0105%')
  union all
  -- 2 · 0105 adları (ön: yok = ad çakışması 0 · sonra: var)
  select no, tur || ' ' || ad || case when :'kip' = 'on' then ' yok (ad çakışması 0)' else ' var' end,
    case when :'kip' = 'on' then not var else var end, case when var then 'var' else 'yok' end from ad
  union all
  -- 3 · CHECK eşitliği
  select k.no, 'CHECK ' || k.ad || ' beklenen metinle birebir',
    coalesce(pg_get_constraintdef(c.oid), '') = case when :'kip' = 'on' then k.beklenen_on else k.beklenen_sonra end,
    case when coalesce(pg_get_constraintdef(c.oid), '') = case when :'kip' = 'on' then k.beklenen_on else k.beklenen_sonra end
         then null else coalesce(pg_get_constraintdef(c.oid), 'YOK') end
    from k left join pg_constraint c on c.conname = k.ad and c.conrelid = 'public.engine_runs'::regclass
  union all
  -- 4 · 0105'in dayandığı nesneler ve roller
  select 40, 'current_owner_id() var', to_regprocedure('public.current_owner_id()') is not null, null
  union all
  select 41, 'log_event 9 argümanlı var', exists (select 1 from pg_proc where proname = 'log_event' and pronargs = 9),
    (select string_agg(pronargs::text, ',') from pg_proc where proname = 'log_event')
  union all
  select 42, 'onay_iste · onay_karar · onay_tuket var (0095)',
    (select count(distinct proname) = 3 from pg_proc where proname in ('onay_iste', 'onay_karar', 'onay_tuket')), null
  union all
  select 43, 'approval_kind enum message_batch içerir',
    exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid where t.typname = 'approval_kind' and e.enumlabel = 'message_batch'), null
  union all
  select 44, 'roller anon · authenticated · service_role · authenticator var',
    (select count(*) = 4 from pg_roles where rolname in ('anon', 'authenticated', 'service_role', 'authenticator')), null
  union all
  select 45, 'owners.paused_at + robot_active var (geo_is_al süzgeci)',
    (select count(*) = 2 from information_schema.columns where table_schema = 'public' and table_name = 'owners' and column_name in ('paused_at', 'robot_active')), null
  union all
  select 46, 'auth.uid() tanımı (bilgi: canlı claims biçimi)', true,
    left(regexp_replace(pg_get_functiondef('auth.uid()'::regprocedure), '\s+', ' ', 'g'), 220)
  union all
  -- 5 · veri (bilgi)
  select 50, 'engine_runs dağılımı (bilgi)', true,
    coalesce((select string_agg(engine || ':' || n, ' · ' order by engine) from (select engine, count(*) n from engine_runs group by 1) x), 'boş')
  union all
  select 51, 'approvals dis_eylem:geo_* (bilgi)', true, (select count(*)::text from approvals where subject_type like 'dis_eylem:geo\_%')
  union all
  -- 6 · RLS ve yetki (sonra kipinde anlamlı; ön kipte tablo yoksa geçer)
  select 60, 'anon geo tablolarını okuyamaz',
    to_regclass('public.geo_profiller') is null or (not has_table_privilege('anon', 'public.geo_profiller', 'select')
      and not has_table_privilege('anon', 'public.geo_sonuclar', 'select')), null
  union all
  select 61, 'authenticated geo tablolarına doğrudan yazamaz',
    to_regclass('public.geo_profiller') is null or (not has_table_privilege('authenticated', 'public.geo_profiller', 'insert')
      and not has_table_privilege('authenticated', 'public.geo_sonuclar', 'insert')), null
  union all
  select 62, 'authenticated koşucu RPC çağıramaz',
    to_regprocedure('public.geo_is_al(text,integer)') is null
      or (not has_function_privilege('authenticated', 'public.geo_is_al(text,integer)', 'execute')
      and not has_function_privilege('authenticated', 'public.geo_sonuc_yaz(uuid,integer,text,text,jsonb)', 'execute')
      and not has_function_privilege('authenticated', 'public.geo_is_bitir(uuid,text,jsonb,text)', 'execute')), null
  union all
  select 63, 'RLS açık (geo_profiller · geo_sonuclar)',
    to_regclass('public.geo_profiller') is null
      or (select bool_and(relrowsecurity) from pg_class where oid in (to_regclass('public.geo_profiller'), to_regclass('public.geo_sonuclar'))), null
)
select case when gecti then '✅ ' else '❌ ' end || no || '. ' || ad || coalesce(' · ' || deger, '') from o
union all
select 'ÖN ÖLÇÜM (' || :'kip' || ') bölüm 1 ' || count(*) filter (where gecti) || '/' || count(*) from o;

-- ── Bölüm 2 · RLS salt-okur: var olmayan kullanıcının oturumu (canlı PostgREST claims biçimi + eski biçim)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true) \gset _x
select (:'kip' = 'sonra') as sonra_kipi \gset
set local role authenticated;
\if :sonra_kipi
select case when count(*) = 0 then '✅' else '❌' end || ' 64. yabancı oturumda geo_profiller satırı ' || count(*) from geo_profiller;
select case when count(*) = 0 then '✅' else '❌' end || ' 65. yabancı oturumda geo_islerim() satırı ' || count(*) from geo_islerim();
\else
select 'ℹ️ 64-65 (RLS satır sınaması) yalnız --sonra kipinde';
\endif
reset role;
rollback;
