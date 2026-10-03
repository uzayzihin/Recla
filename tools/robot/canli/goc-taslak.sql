-- TAŞINDI (Aşama 2, 29 Eyl): supabase/migrations/0091_robot_canli_nabiz.sql (yeniden koşulabilir yayın + biçim işlevi revoke'u).
-- Bu taslak Aşama 1b'nin kaydı olarak kalır (silme yok); uygulanacak dosya 0091'dir.
-- TASLAK · canlı nabız (fiş 20260929-1710 Aşama 1b). supabase/migrations'a DEĞİL: Aşama 2'de oraya NNNN_robot_canli_nabiz.sql olarak
-- taşınır; UYGULAMA ayrı "evet" ister (şef 17:58). Şef onayı 29 Eyl 18:2x: saniyede ≤1 birleştirilmiş nabız, görünür sekmede abonelik,
-- bütçe gözcüsü.
--
-- NEDEN TEK SATIR: Realtime iletisi = her değişiklik × dinleyen istemci (supabase.com/docs/guides/platform/manage-your-usage/
-- realtime-messages, ölçüldü 29 Eyl 18:1x; Free: ayda 2 milyon, aşım faturası yok, Fair Use kısıtı bütün projeye). Olay başına satır
-- yerine tek satır (anahtar = 'recla') her nabızda UPSERT edilir: tablo büyümez (Free DB 500 MB), ileti sayısı nabız × izleyen.
-- İçerik: gözcünün nabzı (gozcu.nabiz_kapisi): yalnız sayı ve sabit kod; serbest metin yok. Yazıcı biçimi yeniden denetler.
--
-- NASIL DOĞRULANIR (uygulandıktan sonra):
--   select robot_canli_oku();                                   -- anon: tek nabız (jsonb) ya da null
--   select count(*) from robot_canli_nabiz;                     -- 0 ya da 1
--   anon ile insert/update/delete → yetki hatası; robot_canli_yaz anon → yetki hatası
--   Realtime: supabase-js channel('robot-canli').on('postgres_changes', {table:'robot_canli_nabiz', filter:'anahtar=eq.recla'})
-- ROLLBACK:
--   alter publication supabase_realtime drop table public.robot_canli_nabiz;
--   drop function if exists public.robot_canli_yaz(jsonb); drop function if exists public.robot_canli_oku();
--   drop table if exists public.robot_canli_nabiz;

create table if not exists public.robot_canli_nabiz (
  anahtar   text primary key check (anahtar = 'recla'),
  nabiz     jsonb not null,
  yazildi   timestamptz not null default now(),
  surum     smallint not null default 1 check (surum = 1)
);

alter table public.robot_canli_nabiz enable row level security;
revoke all on public.robot_canli_nabiz from anon, authenticated;
-- Realtime postgres_changes RLS'e uyar: anon yalnız okur (bütün sütunlar maskelidir: nabızda serbest metin yok).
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
  if p->>'anahtar' <> 'recla' or (p->>'surum')::int <> 1 then return false; end if;
  foreach k in array array['gonderim','z_son','aralik_ms','n','arac_bugun'] loop
    if jsonb_typeof(p->k) not in ('number','null') then return false; end if;
  end loop;
  for k, v in select * from jsonb_each(p->'sinif') loop
    if k !~ '^H([1-9]|1[0-9]|2[0-6])$' or jsonb_typeof(v) <> 'number' then return false; end if;
  end loop;
  if jsonb_typeof(p->'kosan') = 'object' then
    for k, v in select * from jsonb_each(p->'kosan'->'sayim') loop
      if k not in ('lider','cip','diger','is_akisi','alt_ajan','onay') or jsonb_typeof(v) <> 'number' then return false; end if;
    end loop;
    for s in select * from jsonb_array_elements(p->'kosan'->'liste') loop
      if s->>'tur' not in ('lider','cip','diger','is_akisi','alt_ajan','onay')
         or (s->>'rol' is not null and s->>'rol' !~ '^[a-z0-9]+(-[a-z0-9]+)*$')
         or jsonb_typeof(s->'son_sn') <> 'number' or jsonb_typeof(s->'o') <> 'number' then return false; end if;
      if s->>'tur' <> 'onay' and (s->>'son_sn')::numeric >= 300 then return false; end if;   -- eski olay "koşuyor" olamaz
    end loop;
  elsif jsonb_typeof(p->'kosan') <> 'null' then return false;
  end if;
  if p->'butce'->>'kip' not in ('tam','kisik') then return false; end if;
  -- son emniyet: yol, e-posta, adres izi yok (hareket.YASAK'ın kaba eşi)
  if p::text ~* '(/Users/|/private/|~/|@[a-z0-9-]+\.|https?://|claude|supabase|session|token|secret)' then return false; end if;
  return true;
end $$;

create or replace function public.robot_canli_yaz(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public._robot_canli_bicim(p) then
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

alter publication supabase_realtime add table public.robot_canli_nabiz;
