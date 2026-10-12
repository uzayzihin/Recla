-- ============================================================================
-- 0106 · recla-geo erişim durumu · iş ortağı erişimi kaldırınca koşucu o erişime bağlı işi ALMAZ (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- DKS §AF4 (plan-anlik/20261012-DKS-SEF-KARARLARI-VE-SIRA.md:798): "focus yolunda Recla iş ortağı adına hesap AÇMAZ ve SAHİPLENMEZ;
-- her erişim /app E2'de listelenir … erişim kaldırılınca koşucu o işi almaz (§M5)". Bu göç kuralın veri tarafıdır; koşucu tarafı
-- Robotlar/motor/recla-geo/runner.py (erişime bağlı adım düşer, hepsi düşerse iş skipped, siteye istek 0, patrona bildirim).
--  · Ders: XJUqWH34 · ASR satır 80 (DKS §E Q118) · 01M3Q6YPVG OMNI AI · 00-ALTYAZI-yerel.vtt:1843 (RLS, iş ortağı yalnız kendi satırı).
-- Kararlar [TÜRETİLDİ]:
--  · geo_profiller.erisimler jsonb: {"gsc"|"bing"|"depo"|"cms": {"durum": "verildi"|"kaldirildi", "zaman": ISO, "kaynak": "patron"|"kosucu"}}.
--    Ayrı sütun (profil jsonb'si değil): iş ortağı profil_kaydet ile koşucunun yazdığı "kaldırıldı" kaydını ezemez.
--  · Patron yazar: geo_erisim_bildir (E2 "Kaldırdım" / "Yeniden verdim"). Koşucu yazar: geo_erisim_yaz (erişim hatası algılarsa;
--    yalnız service_role). Koşucunun "kaldırıldı"sını yalnız patron "verildi" ile geri açar (koşucu kendi kendine açamaz).
--  · geo_is_al dönüşüne erisimler eklenir (dönüş tipi değiştiği için düşürülüp yeniden kurulur; gövde 0105 ile aynı).
-- ============================================================================

-- ── 1 · alan + biçim kuralı ─────────────────────────────────────────────────
create or replace function geo_erisim_gecerli(e jsonb) returns boolean
language sql immutable
set search_path = public, pg_catalog
as $$
  select jsonb_typeof(e) = 'object' and not exists (
    select 1 from jsonb_each(e) j
     where j.key not in ('gsc','bing','depo','cms')
        or jsonb_typeof(j.value) <> 'object'
        or coalesce(j.value->>'durum', '') not in ('verildi','kaldirildi')
        or coalesce(j.value->>'kaynak', '') not in ('patron','kosucu'))
$$;

alter table geo_profiller add column if not exists erisimler jsonb not null default '{}'::jsonb;
alter table geo_profiller drop constraint if exists geo_profiller_erisimler_check;
alter table geo_profiller add constraint geo_profiller_erisimler_check check (geo_erisim_gecerli(erisimler));

-- ── 2 · patron: erişimi bildir (E2) ─────────────────────────────────────────
create or replace function geo_erisim_bildir(p_profil_id uuid, p_erisim text, p_durum text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r geo_profiller%rowtype;
begin
  if v_owner is null or auth.uid() is null then return 'giris_yok'; end if;
  if p_erisim not in ('gsc','bing','depo','cms') or p_durum not in ('verildi','kaldirildi') then
    raise exception 'geo: erişim gsc|bing|depo|cms · durum verildi|kaldirildi' using errcode = 'invalid_parameter_value';
  end if;
  select * into r from geo_profiller where id = p_profil_id and owner_id = v_owner for update;
  if not found then return 'bulunamadi'; end if;
  update geo_profiller
     set erisimler = erisimler || jsonb_build_object(p_erisim,
           jsonb_build_object('durum', p_durum, 'zaman', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), 'kaynak', 'patron')),
         updated_at = now()
   where id = r.id;
  perform log_event(v_owner, 'geo.erisim', r.id, jsonb_build_object('erisim', p_erisim, 'durum', p_durum, 'kaynak', 'patron'), 'owner');
  return p_durum;
end $$;

-- ── 3 · koşucu: erişim hatası algılandı (yalnız "kaldirildi"; geri açmak patronun) ──
create or replace function geo_erisim_yaz(p_profil_id uuid, p_erisim text, p_neden text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r geo_profiller%rowtype;
begin
  if p_erisim not in ('gsc','bing','depo','cms') then
    raise exception 'geo: erişim gsc|bing|depo|cms' using errcode = 'invalid_parameter_value';
  end if;
  select * into r from geo_profiller where id = p_profil_id for update;
  if not found then return 'bulunamadi'; end if;
  update geo_profiller
     set erisimler = erisimler || jsonb_build_object(p_erisim,
           jsonb_build_object('durum', 'kaldirildi', 'zaman', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
                              'kaynak', 'kosucu', 'neden', left(coalesce(p_neden, ''), 200))),
         updated_at = now()
   where id = r.id;
  perform log_event(r.owner_id, 'geo.erisim', r.id, jsonb_build_object('erisim', p_erisim, 'durum', 'kaldirildi', 'kaynak', 'kosucu',
                    'neden', left(coalesce(p_neden, ''), 200)), 'engine');
  return 'kaldirildi';
end $$;

-- ── 4 · geo_is_al: dönüşe erisimler (gövde 0105 ile aynı) ───────────────────
drop function if exists geo_is_al(text, integer);
create function geo_is_al(p_kosucu text, p_azami integer default 1)
returns table (run_id uuid, owner_id uuid, profil_id uuid, alan_adi text, profil jsonb, adimlar jsonb, onay_id uuid, erisimler jsonb)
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
  select a.id, a.owner_id, a.subject_id, g.alan_adi, g.profil, a.input->'adimlar', nullif(a.input->>'onay_id', '')::uuid, g.erisimler
    from alinan a join geo_profiller g on g.id = a.subject_id;
end $$;

-- ── 5 · yetkiler ────────────────────────────────────────────────────────────
revoke all on function geo_erisim_gecerli(jsonb)            from public, anon, authenticated;
grant execute on function geo_erisim_gecerli(jsonb)         to authenticated, service_role;
revoke all on function geo_erisim_bildir(uuid, text, text)  from public, anon;
grant execute on function geo_erisim_bildir(uuid, text, text) to authenticated;
revoke all on function geo_erisim_yaz(uuid, text, text)     from public, anon, authenticated;
grant execute on function geo_erisim_yaz(uuid, text, text)  to service_role;
revoke all on function geo_is_al(text, integer)             from public, anon, authenticated;
grant execute on function geo_is_al(text, integer)          to service_role;

do $$ begin raise notice '0106 ✅ recla-geo erişim durumu: geo_profiller.erisimler · geo_erisim_bildir · geo_erisim_yaz · geo_is_al(+erisimler)'; end $$;
