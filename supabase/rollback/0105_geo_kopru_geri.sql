-- ============================================================================
-- 0105 GERİ · recla-geo köprüsünü geri al (TEK İŞLEM · yalnız elle, kullanıcı/şef kararıyla)
-- ============================================================================
-- Ne yapar: public şemayı 0104 sonrasındaki hâline döndürür (yerel sınama: pg_dump --schema-only -n public farkı 0).
-- Silme yok (repo kuralı "silme yok, taşı"): geo verisi DÜŞÜRÜLMEZ, `geri_0105` şemasına TAŞINIR (o doluysa geri_0105_<damga>):
--   · geo_profiller, geo_sonuclar tabloları olduğu gibi geri_0105'e (satırlarıyla)
--   · engine_runs içindeki geo satırları (engine='geo') geri_0105.engine_runs_geo'ya kopyalanır, sonra engine_runs'tan çıkar
--     (eski CHECK'ler 'geo' · 'calisiyor' · 'insan' · 'geo_profil' değerlerini kabul etmez; satır kalırsa CHECK geri gelemez)
-- Dokunmaz: approvals'taki 'dis_eylem:geo_*' satırları (0095 şemasına uygun; onay kaydı kalır) · events'teki 'geo.*' satırları.
-- Geri almanın geri alınması: 0105_geo_kopru.sql yeniden uygulanır (idempotent); taşınan veri geri_0105'te durur, elle döner.
-- Kullanım: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f supabase/rollback/0105_geo_kopru_geri.sql
-- ============================================================================
\set ON_ERROR_STOP on

-- ── 1 · veri taşıma (silme yok) ─────────────────────────────────────────────
-- Arşiv şeması geri_0105; o zaten doluysa (ikinci geri alma) bu turun verisi geri_0105_<damga> şemasına gider
-- (tablo yeniden adlandırması dizin adlarını değiştirmez → aynı şemada çakışır).
do $$
declare v_sema text := 'geri_0105'; v_n int := 0;
begin
  if to_regclass('geri_0105.geo_profiller') is not null or to_regclass('geri_0105.geo_sonuclar') is not null
     or to_regclass('geri_0105.engine_runs_geo') is not null then
    v_sema := 'geri_0105_' || to_char(clock_timestamp(), 'YYYYMMDD_HH24MISS');
  end if;
  execute format('create schema if not exists %I', v_sema);
  execute format('revoke all on schema %I from public, anon, authenticated', v_sema);
  if to_regclass('public.geo_sonuclar') is not null then
    alter table public.geo_sonuclar drop constraint if exists geo_sonuclar_run_id_fkey;   -- satır çıkmadan önce
    execute format('alter table public.geo_sonuclar set schema %I', v_sema);
  end if;
  if to_regclass('public.geo_profiller') is not null then
    execute format('alter table public.geo_profiller set schema %I', v_sema);
  end if;
  execute format('create table %I.engine_runs_geo as select * from public.engine_runs where engine = %L', v_sema, 'geo');
  get diagnostics v_n = row_count;
  delete from public.engine_runs where engine = 'geo';
  execute format('revoke all on all tables in schema %I from public, anon, authenticated', v_sema);
  raise notice '0105 GERİ · geo verisi % şemasına taşındı (engine_runs geo satırı: %)', v_sema, v_n;
end $$;

-- ── 2 · RPC'ler ─────────────────────────────────────────────────────────────
drop function if exists public.geo_profil_kaydet(text, jsonb);
drop function if exists public.geo_profil_durum(uuid, text, boolean);
drop function if exists public.geo_is_iste(uuid, text, uuid);
drop function if exists public.geo_islerim(integer);
drop function if exists public.geo_is_al(text, integer);
drop function if exists public.geo_sonuc_yaz(uuid, integer, text, text, jsonb);
drop function if exists public.geo_is_bitir(uuid, text, jsonb, text);

-- ── 3 · engine_runs: dizinler, kısıtlar, sütunlar (0046 hâli) ───────────────
drop index if exists public.engine_runs_geo_tek_is_uniq;
drop index if exists public.engine_runs_geo_kuyruk_idx;
alter table public.engine_runs drop constraint if exists engine_runs_geo_durum_check;

alter table public.engine_runs drop constraint if exists engine_runs_engine_check;
alter table public.engine_runs add constraint engine_runs_engine_check check (engine in
  ('offer','list','outreach','call','delivery','measure','frame','prototype','swarm','legal'));
alter table public.engine_runs drop constraint if exists engine_runs_status_check;
alter table public.engine_runs add constraint engine_runs_status_check check (status in
  ('open','passed','failed','skipped','overridden'));
alter table public.engine_runs drop constraint if exists engine_runs_subject_type_check;
alter table public.engine_runs add constraint engine_runs_subject_type_check check (subject_type in
  ('offer','lead','batch','campaign','call','system'));

alter table public.engine_runs
  drop column if exists basladi_at,
  drop column if exists bitti_at,
  drop column if exists kosucu;

do $$ begin raise notice '0105 GERİ ✅ public şema 0104 hâlinde; geo verisi geri_0105 şemasında'; end $$;
