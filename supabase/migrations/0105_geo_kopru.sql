-- ============================================================================
-- 0105 · recla-geo köprüsü · /app → kuyruk (engine_runs) → koşucu → /app (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- Kullanıcı 12 Eki 11:2x (birebir, şeften): "recla.app cryptohighway.app supervise.com.tr focus yolu işlerini
-- recla.app/app üzerinden yapmayı becermek zorundayım binlerce müşteri böyle kendi işini kendisi yaptırtacak".
-- Mimari hüküm: DKS §M (Bilinc/orkestra/plan-anlik/20261012-DKS-SEF-KARARLARI-VE-SIRA.md:333-408).
--  · M1a «clients, your client logs in, you have to apply the correct RLS policies in superbase.»
--    (01M3Q6YPVG OMNI AI · 00-ALTYAZI-yerel.vtt:1843) → iş ortağı = owners satırı; GEO verisi owner_id + RLS.
--  · M2: /app motoru çağırmaz, Supabase'e iş yazar. YENİ KUYRUK TABLOSU AÇILMAZ: engine_runs kuyruktur
--    (engine += 'geo'). Eksik yalnız geo_profiller + geo_sonuclar + koşucu.
--  · M1c «requests hit your AI model almost simultaneously. And because we are using AI models with rate limits,»
--    (cYcwbfsJ Batch runs · 02-ALTYAZI-ASR-SES.txt:10) → koşucu sırayla ve tavanla çeker (geo_is_al p_azami).
--  · Onay: approvals'a yeni tür/enum eklenmez (0095 D10). Plan · soru listesi · yayın onayı mevcut
--    onay_iste(owner, 'geo_plan' | 'geo_soru' | 'geo_yayin', …) ile açılır → subject_type 'dis_eylem:geo_*';
--    patron /app'te onay_karar() ile karar verir; koşucu onay_tuket() true dönmeden 6 (uygula) ve 9 (ölçüm) koşmaz.
--  · Ayrılınca (M5): owners.robot_active=false ya da paused_at dolu, ya da profil 'durduruldu'/'ayrildi' ya da
--    profil.dur=true → koşucu o işi ALMAZ (geo_is_al süzgeci).
--
-- Kararlar [TÜRETİLDİ, ders kapsamıyor — sayılar ilk ölçümden sonra değişir]:
--  · engine_runs.status += 'calisiyor' (koşucunun aldığı iş; çift alma 0) · 'insan' (§M2 insan kolu).
--  · engine_runs.subject_type += 'geo_profil'; üç nullable sütun: basladi_at · bitti_at · kosucu.
--  · Profil başına aynı anda tek açık/çalışan iş (benzersiz kısmi dizin) → site başına tek koşu; site başına istek
--    aralığını motor uygular (≥2 sn, motor.py ISTEK_ARASI_TABAN; §M4 "1/sn"den sıkı).
--  · İş ortağı başına günde en çok 20 iş isteği; askıda kalan (calisiyor > 2 saat) iş 'failed · zaman aşımı'.
--  · Politikalar patronda başlar (0098 kuralı: "Yeni göçlerin current_owner_id() politikaları da patronda başlar").
--  · Doğrudan yazım 0: iş ortağı tablolara INSERT/UPDATE/DELETE yapamaz; her değişiklik security definer RPC ile
--    ve events'e iz bırakır (a0GjG6td kareler-ocr.jsonl:7568 "Log everything - every action auditable").
--  · Silme yok: ayrılan profil 'ayrildi' olur, satır kalır.
-- ============================================================================

-- ── 1 · engine_runs: geo türü + kuyruk durumları ────────────────────────────
alter table engine_runs drop constraint if exists engine_runs_engine_check;
alter table engine_runs add constraint engine_runs_engine_check check (engine in
  ('offer','list','outreach','call','delivery','measure','frame','prototype','swarm','legal','geo'));

alter table engine_runs drop constraint if exists engine_runs_status_check;
alter table engine_runs add constraint engine_runs_status_check check (status in
  ('open','passed','failed','skipped','overridden','calisiyor','insan'));

alter table engine_runs drop constraint if exists engine_runs_subject_type_check;
alter table engine_runs add constraint engine_runs_subject_type_check check (subject_type in
  ('offer','lead','batch','campaign','call','system','geo_profil'));

alter table engine_runs
  add column if not exists basladi_at timestamptz,
  add column if not exists bitti_at   timestamptz,
  add column if not exists kosucu     text;

-- 'calisiyor' / 'insan' yalnız geo işlerinde (öteki motorların yaşam döngüsü değişmez).
alter table engine_runs drop constraint if exists engine_runs_geo_durum_check;
alter table engine_runs add constraint engine_runs_geo_durum_check
  check (status not in ('calisiyor','insan') or engine = 'geo');

create index if not exists engine_runs_geo_kuyruk_idx
  on engine_runs (created_at) where engine = 'geo' and status = 'open';

-- ── 2 · geo_profiller: iş ortağının sitesi = motor profili (DKS §J2) ─────────
create table if not exists geo_profiller (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references owners(id) on delete cascade,
  alan_adi    text not null check (alan_adi ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'),
  profil      jsonb not null check (jsonb_typeof(profil) = 'object' and octet_length(profil::text) <= 65536),
  durum       text not null default 'taslak' check (durum in ('taslak','aktif','durduruldu','ayrildi')),
  dur         boolean not null default false,          -- iş ortağı başına DUR bayrağı (§M2 kill switch)
  siklik_gun  integer not null default 30 check (siklik_gun between 1 and 90),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Bir alan adı aynı anda tek iş ortağında (ayrılan profil yeniden bağlanabilir).
create unique index if not exists geo_profiller_alan_adi_uniq
  on geo_profiller (alan_adi) where durum <> 'ayrildi';
create index if not exists geo_profiller_owner_idx on geo_profiller (owner_id);

-- Profil başına tek açık/çalışan geo işi (FK değil: engine_runs.subject_id genel uuid).
create unique index if not exists engine_runs_geo_tek_is_uniq
  on engine_runs (subject_id) where engine = 'geo' and status in ('open','calisiyor');

-- ── 3 · geo_sonuclar: adım başına sonuç (/app E5 · E8 okur) ──────────────────
create table if not exists geo_sonuclar (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references owners(id) on delete cascade,
  profil_id   uuid not null references geo_profiller(id) on delete cascade,
  run_id      uuid not null references engine_runs(id) on delete cascade,
  adim        integer not null check (adim between 0 and 11),
  ad          text not null,
  durum       text not null,
  ozet        jsonb not null default '{}'::jsonb check (octet_length(ozet::text) <= 262144),
  created_at  timestamptz not null default now(),
  unique (run_id, adim)
);
create index if not exists geo_sonuclar_profil_idx on geo_sonuclar (profil_id, created_at desc);

-- ── 4 · RLS + yetki (0046 §10 deseni: önce REVOKE, sonra yalnız SELECT) ─────
alter table geo_profiller enable row level security;
alter table geo_sonuclar  enable row level security;
revoke all on geo_profiller, geo_sonuclar from anon, authenticated;
grant select on geo_profiller, geo_sonuclar to authenticated;
grant select, insert, update, delete on geo_profiller, geo_sonuclar to service_role;

drop policy if exists geo_profiller_owner_select on geo_profiller;
create policy geo_profiller_owner_select on geo_profiller
  for select to authenticated using (owner_id = current_owner_id());
drop policy if exists geo_sonuclar_owner_select on geo_sonuclar;
create policy geo_sonuclar_owner_select on geo_sonuclar
  for select to authenticated using (owner_id = current_owner_id());
-- engine_runs kiracıya kapalı kalır (0046: "kiracıya HİÇ açılmaz"); iş durumu geo_islerim() ile görülür.

-- ── 5 · İş ortağı RPC'leri (/app) ────────────────────────────────────────────
-- Siteyi bağla / profili güncelle. Dönüş: profil id. Ayrılmış (ayrildi) profil güncellenmez, yenisi açılır.
create or replace function geo_profil_kaydet(p_alan_adi text, p_profil jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); v_alan text := lower(btrim(coalesce(p_alan_adi, ''))); v_id uuid;
begin
  if v_owner is null or auth.uid() is null then
    raise exception 'geo: giriş yok' using errcode = 'insufficient_privilege';
  end if;
  if p_profil is null or jsonb_typeof(p_profil) <> 'object' then
    raise exception 'geo: profil json nesnesi olmalı' using errcode = 'invalid_parameter_value';
  end if;
  if coalesce(lower(p_profil->>'alan_adi'), '') <> v_alan then
    raise exception 'geo: profil.alan_adi (%) ile alan adı (%) aynı olmalı', p_profil->>'alan_adi', v_alan
      using errcode = 'invalid_parameter_value';
  end if;
  select id into v_id from geo_profiller where alan_adi = v_alan and durum <> 'ayrildi' for update;
  if v_id is not null and not exists (select 1 from geo_profiller where id = v_id and owner_id = v_owner) then
    raise exception 'geo: alan adı başka bir işletmede kayıtlı' using errcode = 'unique_violation';
  end if;
  if v_id is null then
    insert into geo_profiller (owner_id, alan_adi, profil) values (v_owner, v_alan, p_profil) returning id into v_id;
  else
    update geo_profiller set profil = p_profil, updated_at = now() where id = v_id;
  end if;
  perform log_event(v_owner, 'geo.profil_kaydet', v_id, jsonb_build_object('alan_adi', v_alan), 'owner');
  return v_id;
end $$;

-- Profil durumu: aktif · durduruldu · ayrildi (iş ortağı kendi siteleri için). dur bayrağı ayrı.
create or replace function geo_profil_durum(p_profil_id uuid, p_durum text, p_dur boolean default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r geo_profiller%rowtype;
begin
  if v_owner is null or auth.uid() is null then return 'giris_yok'; end if;
  if p_durum not in ('aktif','durduruldu','ayrildi') then
    raise exception 'geo: durum aktif|durduruldu|ayrildi' using errcode = 'invalid_parameter_value';
  end if;
  select * into r from geo_profiller where id = p_profil_id and owner_id = v_owner for update;
  if not found then return 'bulunamadi'; end if;
  if r.durum = 'ayrildi' then return 'ayrildi'; end if;
  update geo_profiller set durum = p_durum, dur = coalesce(p_dur, dur), updated_at = now() where id = r.id;
  -- Ayrılan/durdurulan profilin bekleyen işi kapanır (çalışan iş koşucunun DUR bakışında durur).
  if p_durum <> 'aktif' then
    update engine_runs set status = 'skipped', reason = 'profil ' || p_durum, bitti_at = now()
     where engine = 'geo' and subject_id = r.id and status = 'open';
  end if;
  perform log_event(v_owner, 'geo.profil_durum', r.id, jsonb_build_object('durum', p_durum, 'dur', coalesce(p_dur, r.dur)), 'owner');
  return p_durum;
end $$;

-- İş iste. p_adimlar: '0-5' · '7,8,10' · 'dongu'. 6 (uygula) ve 9 (soru ölçümü) onay ister: p_onay_id
-- ilgili dis_eylem:geo_yayin / dis_eylem:geo_soru satırı olmalı (koşucu onay_tuket ile tüketir).
-- Dönüş: engine_runs.id. Aynı profilde açık iş varsa onu döndürür (çift iş 0).
create or replace function geo_is_iste(p_profil_id uuid, p_adimlar text, p_onay_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r geo_profiller%rowtype; v_liste int[]; v_id uuid; v_bugun int;
        v_a text := btrim(coalesce(p_adimlar, ''));
begin
  if v_owner is null or auth.uid() is null then
    raise exception 'geo: giriş yok' using errcode = 'insufficient_privilege';
  end if;
  select * into r from geo_profiller where id = p_profil_id and owner_id = v_owner;
  if not found then raise exception 'geo: profil bulunamadı' using errcode = 'no_data_found'; end if;
  if r.durum in ('durduruldu','ayrildi') or r.dur then
    raise exception 'geo: profil % (dur=%)', r.durum, r.dur using errcode = 'invalid_parameter_value';
  end if;
  if v_a = 'dongu' then v_liste := array[7,8,9,10,11];
  elsif v_a ~ '^[0-9]{1,2}-[0-9]{1,2}$' then
    v_liste := array(select generate_series(split_part(v_a,'-',1)::int, split_part(v_a,'-',2)::int));
  elsif v_a ~ '^[0-9]{1,2}(,[0-9]{1,2})*$' then
    v_liste := string_to_array(v_a, ',')::int[];
  else
    raise exception 'geo: adımlar biçimi (0-5 · 7,8 · dongu)' using errcode = 'invalid_parameter_value';
  end if;
  if cardinality(v_liste) = 0 or exists (select 1 from unnest(v_liste) x where x not between 0 and 11) then
    raise exception 'geo: adım 0-11 arası' using errcode = 'invalid_parameter_value';
  end if;
  if (6 = any (v_liste) or 9 = any (v_liste)) then
    if p_onay_id is null or not exists (
         select 1 from approvals a where a.id = p_onay_id and a.owner_id = v_owner and a.status = 'approved'
            and a.tuketildi_at is null
            and a.subject_type = case when 6 = any (v_liste) then 'dis_eylem:geo_yayin' else 'dis_eylem:geo_soru' end) then
      raise exception 'geo: adım 6/9 onaylı geo_yayin/geo_soru ister (onaysız madde koşmaz)' using errcode = 'insufficient_privilege';
    end if;
    if 6 = any (v_liste) and 9 = any (v_liste) then
      raise exception 'geo: 6 ve 9 ayrı işlerde (her biri kendi onayıyla)' using errcode = 'invalid_parameter_value';
    end if;
  end if;
  select id into v_id from engine_runs
   where engine = 'geo' and subject_id = r.id and status in ('open','calisiyor') limit 1;
  if v_id is not null then return v_id; end if;
  select count(*) into v_bugun from engine_runs
   where engine = 'geo' and owner_id = v_owner and created_at >= date_trunc('day', now());
  if v_bugun >= 20 then
    raise exception 'geo: günlük iş tavanı (20)' using errcode = 'program_limit_exceeded';
  end if;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, actor)
  values (v_owner, 'geo', 'geo.' || v_a, 'geo_profil', r.id, 'open',
          jsonb_build_object('adimlar', to_jsonb(v_liste), 'onay_id', p_onay_id, 'isteyen', auth.uid()), 'owner')
  returning id into v_id;
  perform log_event(v_owner, 'geo.is_iste', v_id, jsonb_build_object('profil', r.id, 'adimlar', to_jsonb(v_liste)), 'owner');
  return v_id;
end $$;

-- /app iş listesi (engine_runs kiracıya kapalı; yalnız kendi geo işleri, iç alanlar olmadan).
create or replace function geo_islerim(p_limit integer default 50)
returns table (id uuid, profil_id uuid, adimlar jsonb, durum text, sebep text, ozet jsonb,
               istendi_at timestamptz, basladi_at timestamptz, bitti_at timestamptz)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select e.id, e.subject_id, e.input->'adimlar', e.status, e.reason, e.output, e.created_at, e.basladi_at, e.bitti_at
    from engine_runs e
   where e.engine = 'geo' and e.owner_id = current_owner_id() and auth.uid() is not null
   order by e.created_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

-- ── 6 · Koşucu RPC'leri (yalnız service_role) ───────────────────────────────
-- Sıradaki işleri al: open + profil koşulabilir + işletme etkin. İşletme başına en çok 1 (adalet), toplam p_azami.
-- SKIP LOCKED: paralel koşucular aynı işi alamaz. Askıda kalanlar (calisiyor > 2 saat) önce 'failed' olur.
create or replace function geo_is_al(p_kosucu text, p_azami integer default 1)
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

-- Adım sonucu yaz (yalnız çalışan işe; aynı adım ikinci kez yazılırsa günceller).
create or replace function geo_sonuc_yaz(p_run_id uuid, p_adim integer, p_ad text, p_durum text, p_ozet jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare e engine_runs%rowtype; v_id uuid;
begin
  select * into e from engine_runs where id = p_run_id and engine = 'geo';
  if not found then raise exception 'geo: iş yok' using errcode = 'no_data_found'; end if;
  if e.status <> 'calisiyor' then
    raise exception 'geo: iş çalışmıyor (%)', e.status using errcode = 'invalid_parameter_value';
  end if;
  insert into geo_sonuclar (owner_id, profil_id, run_id, adim, ad, durum, ozet)
  values (e.owner_id, e.subject_id, e.id, p_adim, left(coalesce(p_ad, ''), 40), left(coalesce(p_durum, ''), 40),
          coalesce(p_ozet, '{}'::jsonb))
  on conflict (run_id, adim) do update set durum = excluded.durum, ozet = excluded.ozet, ad = excluded.ad
  returning id into v_id;
  return v_id;
end $$;

-- İşi bitir: passed · failed · skipped · insan. Yalnız 'calisiyor'dan.
create or replace function geo_is_bitir(p_run_id uuid, p_durum text, p_ozet jsonb, p_sebep text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare e engine_runs%rowtype;
begin
  if p_durum not in ('passed','failed','skipped','insan') then
    raise exception 'geo: bitiş durumu passed|failed|skipped|insan' using errcode = 'invalid_parameter_value';
  end if;
  select * into e from engine_runs where id = p_run_id and engine = 'geo' for update;
  if not found then return 'bulunamadi'; end if;
  if e.status <> 'calisiyor' then return 'calismiyor:' || e.status; end if;
  update engine_runs set status = p_durum, output = coalesce(p_ozet, '{}'::jsonb), reason = left(p_sebep, 500),
         bitti_at = now()
   where id = e.id;
  perform log_event(e.owner_id, 'geo.is_bitti', e.id,
    jsonb_build_object('durum', p_durum, 'kosucu', e.kosucu, 'sebep', left(p_sebep, 200)), 'engine');
  return p_durum;
end $$;

-- ── 7 · Fonksiyon yetkileri (fail closed) ───────────────────────────────────
revoke all on function geo_profil_kaydet(text, jsonb)            from public, anon;
revoke all on function geo_profil_durum(uuid, text, boolean)     from public, anon;
revoke all on function geo_is_iste(uuid, text, uuid)             from public, anon;
revoke all on function geo_islerim(integer)                      from public, anon;
grant execute on function geo_profil_kaydet(text, jsonb)         to authenticated;
grant execute on function geo_profil_durum(uuid, text, boolean)  to authenticated;
grant execute on function geo_is_iste(uuid, text, uuid)          to authenticated;
grant execute on function geo_islerim(integer)                   to authenticated;

revoke all on function geo_is_al(text, integer)                         from public, anon, authenticated;
revoke all on function geo_sonuc_yaz(uuid, integer, text, text, jsonb)  from public, anon, authenticated;
revoke all on function geo_is_bitir(uuid, text, jsonb, text)            from public, anon, authenticated;
grant execute on function geo_is_al(text, integer)                        to service_role;
grant execute on function geo_sonuc_yaz(uuid, integer, text, text, jsonb) to service_role;
grant execute on function geo_is_bitir(uuid, text, jsonb, text)           to service_role;

do $$ begin raise notice '0105 ✅ recla-geo köprüsü: engine_runs geo · geo_profiller · geo_sonuclar · 7 RPC'; end $$;
