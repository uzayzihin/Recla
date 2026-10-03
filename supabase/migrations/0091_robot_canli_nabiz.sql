-- ============================================================================
-- 0091 — ROBOT CANLI NABIZ: /robots tepe panosunun canlı bacağı (tek satır UPSERT + Realtime yayını)
-- ============================================================================
-- Neden (kullanıcı 29 Eyl 17:58, fiş 20260929-1836): "implement et o zaman live olmaliyiz her salise guncellenmeli" · 18:0x
--   "IMPLEMENT / LOG everything - every action auditable.". Şef onayı 18:2x: saniyede en çok 1 BİRLEŞTİRİLMİŞ nabız, yalnız görünür
--   sekmede abonelik, bütçe gözcüsü; sayfada dürüstçe "1 sn'de bir güncellenir" yazar (Recla Beyni: sahte canlılık yok).
-- Kaynak izi (ham Masters): a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable".
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078/0082/0083/0088/0089 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız okuma).
-- Taslak: tools/robot/canli/goc-taslak.sql (Aşama 1b). Numara 0091: 0089 #115'te, 0090 robot/app-kaynak-izi dalında (29 Eyl 18:5x
--   ölçüldü); birleşme anında yeniden ölç.
--
-- NEDEN TEK SATIR: Realtime iletisi = her değişiklik × dinleyen istemci (supabase.com/docs/guides/platform/manage-your-usage/
-- realtime-messages, ölçüldü 29 Eyl 18:1x; Free: ayda 2 milyon, aşım faturası yok, Fair Use kısıtı bütün projeye). Olay başına satır
-- yerine tek satır (anahtar = 'recla') her nabızda UPSERT edilir: tablo büyümez (Free DB 500 MB), ileti sayısı nabız × izleyen.
-- İçerik: gözcünün nabzı (tools/robot/canli/gozcu.py nabiz_kapisi): yalnız sayı ve sabit kod; serbest metin yok. Yazıcı biçimi
-- yeniden denetler (_robot_canli_bicim). Sınama: supabase/tests/robot_canli_nabiz_sinama.py (gerçek gözcü koduyla nabız).
--
-- UYGULAMA AYRI "EVET" İSTER (fiş YETKİ: göç uygulaması yok). Sıra: bu göç canlıya → gözcü (tools/launchd/app.recla.canli-gozcu.plist)
--   yüklenir. Göç yokken sayfa "bağlantı yok" der (sahte canlılık yok), basılı son ölçüm görünür.
--
-- NASIL DOĞRULANIR (uygulandıktan sonra):
--   select robot_canli_oku();                                   -- anon: tek nabız (jsonb) ya da null
--   select count(*) from robot_canli_nabiz;                     -- 0 ya da 1
--   anon ile insert/update/delete → yetki hatası; robot_canli_yaz anon → yetki hatası
--   Realtime: supabase-js channel('robot-canli').on('postgres_changes', {table:'robot_canli_nabiz', filter:'anahtar=eq.recla'})
-- ROLLBACK:
--   alter publication supabase_realtime drop table public.robot_canli_nabiz;
--   drop function if exists public.robot_canli_yaz(jsonb); drop function if exists public.robot_canli_oku();
--   drop function if exists public._robot_canli_bicim(jsonb); drop table if exists public.robot_canli_nabiz;
-- ============================================================================

create table if not exists public.robot_canli_nabiz (
  anahtar   text primary key check (anahtar = 'recla'),
  nabiz     jsonb not null,
  yazildi   timestamptz not null default now(),
  surum     smallint not null default 1 check (surum = 1)
);

alter table public.robot_canli_nabiz enable row level security;
revoke all on public.robot_canli_nabiz from anon, authenticated;
-- Realtime postgres_changes RLS'e uyar: anon yalnız okur (nabızda serbest metin yok).
grant select (anahtar, nabiz, yazildi, surum) on public.robot_canli_nabiz to anon;
drop policy if exists robot_canli_nabiz_oku on public.robot_canli_nabiz;
create policy robot_canli_nabiz_oku on public.robot_canli_nabiz for select to anon using (anahtar = 'recla');

-- Biçim denetimi: gözcünün nabiz_kapisi'nin SQL eşi (alan kümesi, sayı alanları, sabit kodlar). Serbest metin taşıyan nabız RET.
create or replace function public._robot_canli_bicim(p jsonb) returns boolean
language plpgsql immutable as $$
declare
  k text; v jsonb; s jsonb;
begin
  if jsonb_typeof(p) <> 'object' then return false; end if;
  if (select array_agg(x order by x) from jsonb_object_keys(p) x) <>
     array['anahtar','arac_bugun','aralik_ms','bugun','butce','gecikme','gonderim','kosan','n','sinif','surum','z_son'] then
    return false;
  end if;
  if p->>'anahtar' <> 'recla' or jsonb_typeof(p->'surum') <> 'number' or (p->>'surum')::numeric <> 1 then return false; end if;
  foreach k in array array['gonderim','z_son','aralik_ms','n','arac_bugun'] loop
    if jsonb_typeof(p->k) not in ('number','null') then return false; end if;
  end loop;
  if jsonb_typeof(p->'sinif') <> 'object' then return false; end if;
  for k, v in select * from jsonb_each(p->'sinif') loop
    if k !~ '^H([1-9]|1[0-9]|2[0-6])$' or jsonb_typeof(v) <> 'number' then return false; end if;
  end loop;
  if jsonb_typeof(p->'kosan') = 'object' then
    if jsonb_typeof(p->'kosan'->'sayim') <> 'object' or jsonb_typeof(p->'kosan'->'liste') <> 'array' then return false; end if;
    for k, v in select * from jsonb_each(p->'kosan'->'sayim') loop
      if k not in ('lider','cip','diger','is_akisi','alt_ajan','onay') or jsonb_typeof(v) <> 'number' then return false; end if;
    end loop;
    for s in select * from jsonb_array_elements(p->'kosan'->'liste') loop
      if s->>'tur' is null or s->>'tur' not in ('lider','cip','diger','is_akisi','alt_ajan','onay')
         or (s->>'rol' is not null and s->>'rol' !~ '^[a-z0-9]+(-[a-z0-9]+)*$')
         or jsonb_typeof(s->'son_sn') <> 'number' or jsonb_typeof(s->'o') <> 'number' then return false; end if;
      if s->>'tur' <> 'onay' and (s->>'son_sn')::numeric >= 300 then return false; end if;   -- eski olay "koşuyor" olamaz
    end loop;
  elsif jsonb_typeof(p->'kosan') <> 'null' then return false;
  end if;
  if jsonb_typeof(p->'gecikme') <> 'object' then return false; end if;
  if coalesce(p->'butce'->>'kip', '') not in ('tam','kisik') then return false; end if;
  -- son emniyet: yol, e-posta, adres, sır izi yok (hareket.YASAK'ın kaba eşi)
  if p::text ~* '(/Users/|/private/|~/|@[a-z0-9-]+\.|https?://|claude|supabase|session|token|secret)' then return false; end if;
  return true;
end $$;
revoke all on function public._robot_canli_bicim(jsonb) from public, anon, authenticated;

create or replace function public.robot_canli_yaz(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public._robot_canli_bicim(p), false) then
    raise exception 'robot_canli_yaz: nabız biçim dışı' using errcode = '22023';
  end if;
  insert into public.robot_canli_nabiz (anahtar, nabiz, yazildi) values ('recla', p, now())
  on conflict (anahtar) do update set nabiz = excluded.nabiz, yazildi = excluded.yazildi;
end $$;
revoke all on function public.robot_canli_yaz(jsonb) from public, anon, authenticated;
grant execute on function public.robot_canli_yaz(jsonb) to service_role;

create or replace function public.robot_canli_oku() returns jsonb
language sql stable security definer set search_path = public as $$
  select nabiz from public.robot_canli_nabiz where anahtar = 'recla'
$$;
revoke all on function public.robot_canli_oku() from public;
grant execute on function public.robot_canli_oku() to anon, authenticated;

-- Realtime yayını: yeniden koşulabilir (yayın yoksa ya da tablo zaten içindeyse dokunmaz).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'robot_canli_nabiz') then
    alter publication supabase_realtime add table public.robot_canli_nabiz;
  end if;
end $$;
