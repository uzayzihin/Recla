-- ============================================================================
-- 0106 GERİ · erişim durumunu geri al (TEK İŞLEM · yalnız elle) · public şema 0105 hâline döner
-- ============================================================================
-- Silme yok: geo_profiller.erisimler verisi önce geri_0106.erisimler tablosuna KOPYALANIR (o doluysa damgalı şema), sonra sütun kalkar.
-- geo_is_al 0105'teki tanımına (erisimler dönüşü olmadan) döner. Kullanım:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f supabase/rollback/0106_geo_erisim_geri.sql
-- ============================================================================
\set ON_ERROR_STOP on

do $$
declare v_sema text := 'geri_0106';
begin
  if to_regclass('geri_0106.erisimler') is not null then
    v_sema := 'geri_0106_' || to_char(clock_timestamp(), 'YYYYMMDD_HH24MISS');
  end if;
  execute format('create schema if not exists %I', v_sema);
  execute format('revoke all on schema %I from public, anon, authenticated', v_sema);
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'geo_profiller' and column_name = 'erisimler') then
    execute format('create table %I.erisimler as select id as profil_id, owner_id, alan_adi, erisimler, now() as tasindi_at from public.geo_profiller where erisimler <> %L::jsonb', v_sema, '{}');
    execute format('revoke all on all tables in schema %I from public, anon, authenticated', v_sema);
  end if;
  raise notice '0106 GERİ · erişim kayıtları % şemasına kopyalandı', v_sema;
end $$;

drop function if exists public.geo_erisim_bildir(uuid, text, text);
drop function if exists public.geo_erisim_yaz(uuid, text, text);
drop function if exists public.geo_is_al(text, integer);
alter table public.geo_profiller drop constraint if exists geo_profiller_erisimler_check;
alter table public.geo_profiller drop column if exists erisimler;
drop function if exists public.geo_erisim_gecerli(jsonb);

-- geo_is_al: 0105 tanımı (birebir kopya)
create function geo_is_al(p_kosucu text, p_azami integer default 1)
returns table (run_id uuid, owner_id uuid, profil_id uuid, alan_adi text, profil jsonb, adimlar jsonb, onay_id uuid)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_kosucu is null or p_kosucu !~ '^[a-z0-9][a-z0-9._-]{1,40}$' then
    raise exception 'geo: koşucu adı' using errcode = 'invalid_parameter_value';
  end if;
  update engine_runs set status = 'failed', reason = 'zaman aşımı: koşucu bitirmedi (' || coalesce(kosucu, '?') || ')',
         bitti_at = now()
   where engine = 'geo' and status = 'calisiyor' and basladi_at < now() - interval '2 hours';
  return query
  with aday as (
    select e.id, e.owner_id as eo, row_number() over (partition by e.owner_id order by e.created_at, e.id) as sira, e.created_at
      from engine_runs e
      join geo_profiller g on g.id = e.subject_id
      join owners o on o.id = e.owner_id
     where e.engine = 'geo' and e.status = 'open'
       and g.durum in ('taslak','aktif') and not g.dur
       and coalesce(o.robot_active, true) and o.paused_at is null
  ), secilen as (
    select e.id from engine_runs e join aday a on a.id = e.id
     where a.sira = 1
     order by a.created_at, a.id
     limit least(greatest(coalesce(p_azami, 1), 1), 50)
     for update of e skip locked
  ), alinan as (
    update engine_runs e set status = 'calisiyor', basladi_at = now(), kosucu = p_kosucu
      from secilen s where e.id = s.id
    returning e.id, e.owner_id, e.subject_id, e.input
  )
  select a.id, a.owner_id, a.subject_id, g.alan_adi, g.profil, a.input->'adimlar', nullif(a.input->>'onay_id', '')::uuid
    from alinan a join geo_profiller g on g.id = a.subject_id;
end $$;

revoke all on function geo_is_al(text, integer) from public, anon, authenticated;
grant execute on function geo_is_al(text, integer) to service_role;

do $$ begin raise notice '0106 GERİ ✅ public şema 0105 hâlinde; erişim kayıtları geri_0106 şemasında'; end $$;
