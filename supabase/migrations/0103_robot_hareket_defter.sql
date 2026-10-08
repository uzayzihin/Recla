-- ============================================================================
-- 0103 — ROBOT HAREKET DEFTERİ: her araç çağrısı ve her kullanıcı mesajı TEK satır (ayrıntı), günlük mutabakat (döküm ↔ defter)
-- ============================================================================
-- Neden (kullanıcı, fiş 20261008-2346; 8 Eki 23:5x): "kayıt tutuyor sanıyorsun ama tutmuyor … aslında milyarlarca hareket oldu
--   günlerdir hareketlerimizi yok ediyorsun" · "Log everything - every action auditable mı? Authenticity is True Power."
--   Ölçüm 9 Eki 00:0x (Bilinc/orkestra/plan-anlik/20261009-LOG-EVERYTHING/olcum.py, bağımsız sayım): dökümlerde 29 Tem – 8 Eki
--   261.105 tekil araç çağrısı; 0089 sayacı aynı sayıyı tutuyor (fark yalnız süren oturumlar) ama "NE yapıldı" satırı yalnız elle
--   yazılan eylem defterinde (2.912 satır, %1,1). Alt ajan adımları 0083'te var; ana oturum ve masaüstü ajanı çağrılarının satırı YOK.
-- Kaynak izi (ham Masters, grep -F): a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078/0083/0089/0091 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız okuma).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ: önceki hiçbir tablo, işlev, satır değişmez):
--   1 · robot_hareket_defter: satır = bir hareket. Yalnız kapalı küme kodu + zaman + süzgeçten geçmiş kısa açıklama:
--       i  satır kimliği (sha1(döküm kimliği)[:16]; döküm kimliği YAYINA ÇIKMAZ)   z  zaman
--       k  kaynak (ust · alt_ajan · is_akisi · masaustu)   a  araç kodu (hareket_sinif.arac_kodu)   s  adım türü (0083 ile aynı küme)
--       d  dört sınıf: okunan · yapilan · uretilen · reddedilen · sonucsuz (sonucu 1 saat gelmeyen) · gelen (kullanıcı mesajı)
--       r  ret türü (yalnız reddedilen)   t  açıklama (hareket.adim_suz + özel ad kuralı; geçmeyen satır SİLİNMEZ: g = gizli)
--       Komut, dosya yolu, içerik, çıktı, oturum kimliği, kişi/iş ortağı adı HİÇBİR sütunda yok. SATIR SİLİNMEZ, DEĞİŞMEZ (tetik).
--   2 · robot_hareket_defter_gun: gün → dökümde görülen tekil hareket · defterde yazılan · bekleyen (yalnız artar: greatest()).
--   3 · robot_hareket_defter_yaz(p jsonb): service_role. Paket {surum:1, satirlar:[…]} ya da {surum:1, mutabakat:[…]}; hepsi ya da
--       hiç (bir satır biçim dışı ya da 10 dk'dan çok gelecek zamanlıysa paket reddedilir, toplayıcı satırı gönderildi saymaz;
--       hata metni değer yankılamaz). Aynı kimlik ikinci kez gelirse yok sayılır.
--   4 · robot_hareket_defter_oku(n, once, kaynak, sinif): anon, STABLE → /robots/hareket-defter.json (vercel.json rewrite, aynı
--       köken; CSP connect-src 'self' değişmez). Son n satır (≤500, once'den eski sayfa) + son 14 günün dört sınıf sayısı ve
--       mutabakatı + tüm zaman toplamı + son yazım anı.
--
-- BÜYÜME (ölçüldü 9 Eki): 0083 robot_hareket_adim 114.147 satır = 31 MB; bu tablo benzer genişlikte → geriye dönük 277 bin satır
--   ≈ 50-75 MB, sonra günde ~10 bin satır ≈ 2-3 MB. Veritabanı 81 MB (Free sınır 500 MB): sınıra ~5-6 ay. Satır silinmez; sınır
--   yaklaşınca karar şefte (eski günleri yerel deftere bırakıp tabloyu günlük özete indirmek ayrı göç ister).
--
-- NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_defter_sinama.py (shim + Supabase varsayılan yetkileri + 0103 ×2; anon yazamaz, okur)
--   canlı: curl -s https://recla.app/robots/hareket-defter.json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["son_yazim"], d["toplam"])'
--
-- ROLLBACK (satırlar kaybolur; önce yedek: copy robot_hareket_defter to …):
--   drop function if exists public.robot_hareket_defter_oku(integer, timestamptz, text, text);
--   drop function if exists public.robot_hareket_defter_yaz(jsonb); drop function if exists public._robot_hareket_defter_satir(jsonb);
--   drop table if exists public.robot_hareket_defter_gun; drop table if exists public.robot_hareket_defter;
--   drop function if exists public.robot_hareket_defter_silinmez();
-- ============================================================================

create table if not exists public.robot_hareket_defter (
  i        text primary key check (i ~ '^[0-9a-f]{16}$'),
  z        timestamptz not null,
  k        text not null check (k in ('ust', 'alt_ajan', 'is_akisi', 'masaustu')),
  a        text check (a is null or a ~ '^[a-z][a-z0-9_]{0,39}$'),
  s        text check (s is null or s in ('komut', 'okuma', 'yazma', 'arama', 'alt_ajan', 'tarayici', 'rapor', 'diger')),
  d        text not null check (d in ('okunan', 'yapilan', 'uretilen', 'reddedilen', 'sonucsuz', 'gelen')),
  r        text check (r is null or r in ('izin', 'cikis', 'zaman', 'arac', 'kesilen', 'diger')),
  t        text check (t is null or (char_length(t) between 2 and 160 and t = btrim(t)
                       and t !~ '[<>{}\\@\x01-\x1f]' and t !~* '(https?:|www\.|/users/|/private/|~/|sk-|ghp_|gho_|sbp_|eyj[a-z0-9_-]{8}|whsec_|token|secret|session)')),
  g        boolean not null default false,
  yazildi  timestamptz not null default now(),
  constraint robot_hareket_defter_gizli_check check (not (g and t is not null)),
  constraint robot_hareket_defter_ret_check check ((r is null) or d = 'reddedilen')
);
create index if not exists robot_hareket_defter_z on public.robot_hareket_defter (z desc);

create table if not exists public.robot_hareket_defter_gun (
  gun          date primary key,
  dokum        integer not null check (dokum >= 0),
  defter       integer not null check (defter >= 0),
  bekleyen     integer not null default 0 check (bekleyen >= 0),
  guncellendi  timestamptz not null default now()
);

alter table public.robot_hareket_defter enable row level security;
alter table public.robot_hareket_defter_gun enable row level security;
revoke all on public.robot_hareket_defter, public.robot_hareket_defter_gun from anon, authenticated;

-- Satır silinmez, değişmez (defter); günlük mutabakat yalnız artar (dokum · defter), silinmez.
create or replace function public.robot_hareket_defter_silinmez() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'defter: satır silinmez';
  end if;
  if tg_table_name = 'robot_hareket_defter' then
    raise exception 'defter: satır değişmez';
  end if;
  if new.dokum < old.dokum or new.defter < old.defter or new.gun <> old.gun then
    raise exception 'defter: mutabakat azalmaz';
  end if;
  return new;
end $$;
drop trigger if exists robot_hareket_defter_silinmez on public.robot_hareket_defter;
create trigger robot_hareket_defter_silinmez before update or delete on public.robot_hareket_defter
  for each row execute function public.robot_hareket_defter_silinmez();
drop trigger if exists robot_hareket_defter_gun_silinmez on public.robot_hareket_defter_gun;
create trigger robot_hareket_defter_gun_silinmez before update or delete on public.robot_hareket_defter_gun
  for each row execute function public.robot_hareket_defter_silinmez();
revoke truncate on public.robot_hareket_defter, public.robot_hareket_defter_gun from anon, authenticated, service_role;

-- Bir satırın biçimi: yalnız bilinen anahtarlar, doğru tipler (sütun CHECK'leri değerleri ayrıca denetler).
create or replace function public._robot_hareket_defter_satir(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(p) = 'object'
     and (select coalesce(bool_and(k in ('i', 'z', 'k', 'a', 's', 'd', 'r', 't', 'g')), true) from jsonb_object_keys(p) k)
     and jsonb_typeof(p->'i') = 'string' and jsonb_typeof(p->'z') = 'string'
     and jsonb_typeof(p->'k') = 'string' and jsonb_typeof(p->'d') = 'string'
     and coalesce(jsonb_typeof(p->'a'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'s'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'r'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'t'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'g'), 'null') in ('number', 'boolean', 'null')
$$;

create or replace function public.robot_hareket_defter_yaz(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_satirlar jsonb := p->'satirlar';
  v_mt jsonb := p->'mutabakat';
  v_yeni integer := 0;
  v_gun integer := 0;
begin
  if jsonb_typeof(p) is distinct from 'object' or (p->>'surum') is distinct from '1' then
    raise exception 'defter: sürüm 1 bekleniyor';
  end if;
  if exists (select 1 from jsonb_object_keys(p) k where k not in ('surum', 'satirlar', 'mutabakat')) then
    raise exception 'defter: bilinmeyen anahtar';
  end if;
  if v_satirlar is not null then
    if jsonb_typeof(v_satirlar) <> 'array' or jsonb_array_length(v_satirlar) > 5000 then
      raise exception 'defter: satirlar dizi ve en çok 5000';
    end if;
    if exists (select 1 from jsonb_array_elements(v_satirlar) e(s) where not coalesce(public._robot_hareket_defter_satir(e.s), false)) then
      raise exception 'defter: satır biçimi';
    end if;
    if exists (select 1 from jsonb_array_elements(v_satirlar) e(s) where (e.s->>'z')::timestamptz > now() + interval '10 minutes') then
      raise exception 'defter: gelecek zamanlı satır (saat kayması)';
    end if;
    with gelen as (
      select e.s->>'i' as i, (e.s->>'z')::timestamptz as z, e.s->>'k' as k, e.s->>'a' as a, e.s->>'s' as s, e.s->>'d' as d,
             e.s->>'r' as r, e.s->>'t' as t,
             coalesce(case jsonb_typeof(e.s->'g') when 'boolean' then (e.s->>'g')::boolean else (e.s->>'g')::integer = 1 end, false) as g
      from jsonb_array_elements(v_satirlar) e(s)
    ), ekle as (
      insert into public.robot_hareket_defter (i, z, k, a, s, d, r, t, g)
      select i, z, k, a, s, d, r, t, g from gelen
      on conflict (i) do nothing
      returning 1
    )
    select count(*) into v_yeni from ekle;
  end if;
  if v_mt is not null then
    if jsonb_typeof(v_mt) <> 'array' or jsonb_array_length(v_mt) > 1000 then
      raise exception 'defter: mutabakat dizi ve en çok 1000';
    end if;
    if exists (select 1 from jsonb_array_elements(v_mt) e(m)
               where jsonb_typeof(e.m) <> 'object'
                  or exists (select 1 from jsonb_object_keys(e.m) k where k not in ('gun', 'dokum', 'defter', 'bekleyen'))
                  or coalesce(e.m->>'gun', '') !~ '^\d{4}-\d\d-\d\d$'
                  or jsonb_typeof(e.m->'dokum') is distinct from 'number' or jsonb_typeof(e.m->'defter') is distinct from 'number'
                  or coalesce(jsonb_typeof(e.m->'bekleyen'), 'number') <> 'number') then
      raise exception 'defter: mutabakat biçimi';
    end if;
    insert into public.robot_hareket_defter_gun as g (gun, dokum, defter, bekleyen)
    select (e.m->>'gun')::date, (e.m->>'dokum')::integer, (e.m->>'defter')::integer, coalesce((e.m->>'bekleyen')::integer, 0)
    from jsonb_array_elements(v_mt) e(m)
    on conflict (gun) do update set dokum = greatest(g.dokum, excluded.dokum), defter = greatest(g.defter, excluded.defter),
                                    bekleyen = excluded.bekleyen, guncellendi = now()
    where (g.dokum, g.defter, g.bekleyen) is distinct from (greatest(g.dokum, excluded.dokum), greatest(g.defter, excluded.defter), excluded.bekleyen);
    get diagnostics v_gun = row_count;
  end if;
  return jsonb_build_object('surum', 1, 'yeni', v_yeni, 'gun', v_gun);
end $$;
revoke all on function public.robot_hareket_defter_yaz(jsonb) from public, anon, authenticated;
grant execute on function public.robot_hareket_defter_yaz(jsonb) to service_role;

create or replace function public.robot_hareket_defter_oku(n integer default 200, once timestamptz default null,
                                                           kaynak text default null, sinif text default null)
returns jsonb language sql stable security definer set search_path = public as $$
  with son as (
    select i, z, k, a, s, d, r, t, g from public.robot_hareket_defter
    where (once is null or z < once) and (kaynak is null or k = kaynak) and (sinif is null or d = sinif)
    order by z desc, i desc limit greatest(1, least(coalesce(n, 200), 500))
  ), gunluk as (
    select (z at time zone 'UTC')::date as gun, d, count(*) as say
    from public.robot_hareket_defter where z >= now() - interval '14 days' group by 1, 2
  )
  select jsonb_build_object(
    'surum', 1,
    'simdi', now(),
    'son_yazim', (select max(yazildi) from public.robot_hareket_defter),
    'son_hareket', (select max(z) from public.robot_hareket_defter),
    'toplam', (select jsonb_build_object('satir', count(*), 'ilk', min(z),
                 'okunan', count(*) filter (where d = 'okunan'), 'yapilan', count(*) filter (where d = 'yapilan'),
                 'uretilen', count(*) filter (where d = 'uretilen'), 'reddedilen', count(*) filter (where d = 'reddedilen'),
                 'sonucsuz', count(*) filter (where d = 'sonucsuz'), 'gelen', count(*) filter (where d = 'gelen'),
                 'gizli', count(*) filter (where g)) from public.robot_hareket_defter),
    'mutabakat', (select jsonb_build_object('dokum', coalesce(sum(dokum), 0), 'defter', coalesce(sum(defter), 0),
                    'bekleyen', coalesce(sum(bekleyen), 0), 'guncellendi', max(guncellendi)) from public.robot_hareket_defter_gun),
    'gunluk', coalesce((select jsonb_agg(jsonb_build_object('gun', x.gun, 'dokum', mg.dokum, 'defter', mg.defter,
                 'bekleyen', mg.bekleyen, 'sinif', x.sinif) order by x.gun desc)
               from (select gun, jsonb_object_agg(d, say) as sinif from gunluk group by gun) x
               left join public.robot_hareket_defter_gun mg on mg.gun = x.gun), '[]'::jsonb),
    'satirlar', coalesce((select jsonb_agg(jsonb_build_object('i', i, 'z', z, 'k', k, 'a', a, 's', s, 'd', d, 'r', r, 't', t, 'g', g)
                 order by z desc, i desc) from son), '[]'::jsonb)
  )
$$;
revoke all on function public.robot_hareket_defter_oku(integer, timestamptz, text, text) from public;
grant execute on function public.robot_hareket_defter_oku(integer, timestamptz, text, text) to anon, authenticated, service_role;
