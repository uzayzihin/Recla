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
--   2 · robot_hareket_defter_gun: (gün, hesap, kullanıcı) → dökümde görülen tekil hareket · bekleyen · jeton (yalnız artar:
--       greatest()). "Defterde" sayısı toplayıcıdan ALINMAZ (denetçi 9 Eki C: yerel sayı döngüsel kanıttı): sunucu kendi yazdığı
--       satırı robot_hareket_defter_ozet'te sayar; kayıp = döküm − sunucudaki satır − bekleyen.
--   2b · robot_hareket_defter_ozet: (gün, hesap, kullanıcı, sınıf) → satır · gizli; yazıcı her eklemede artırır. Okuyucu büyük
--       tabloyu saymaz (denetçi C: 278 bin satırda 250-310 ms × herkese açık uç).
--   Hesap (h): Claude hesabının kalıcı numarası (1, 2, 3 …; 0 = başsız robot, hesabı ölçülemedi). Hesap kimliği ve e-posta YOK.
--   Kullanıcı (u): 0 = Recla'nın Mac kullanıcısı · 1 = aynı Mac'teki öteki kullanıcılar (yalnız sayı; açıklama her zaman boş).
--   3 · robot_hareket_defter_yaz(p jsonb): service_role. Paket {surum:1, satirlar:[…]} ya da {surum:1, mutabakat:[…]}; hepsi ya da
--       hiç (bir satır biçim dışı ya da 10 dk'dan çok gelecek zamanlıysa paket reddedilir, toplayıcı satırı gönderildi saymaz;
--       hata metni değer yankılamaz). Aynı kimlik ikinci kez gelirse yok sayılır.
--   4 · robot_hareket_defter_oku(n, once, once_i, kaynak, sinif, hesap): anon, STABLE → /robots/hareket-defter.json (vercel.json
--       rewrite, aynı köken; CSP connect-src 'self' değişmez). Son n satır (≤500; (once, once_i) bileşik imleçten eski sayfa:
--       aynı saniyedeki satır atlanmaz) + hesap kırılımı + son 14 gün + tüm zaman toplamı + son yazım anı (hepsi özet tablolarından).
--
-- BÜYÜME (ölçüldü 9 Eki 01:3x, yerel PG16): geriye dönük 568.782 satır (dört hesap + öteki iki Mac kullanıcısı) = 142 MB (dizin
--   dahil); son günlerde günde ~10-30 bin satır ≈ 3-7 MB. Canlı veritabanı 81 MB (Free sınır 500 MB) → yükleme sonrası ~225 MB,
--   sınıra ~40-55 gün. Satır silinmez; karar şefte: (a) öteki Mac kullanıcılarını satır olarak değil yalnız sayı olarak tut
--   (toplayıcıda RECLA_DIGER_KULLANICI="" → büyüme ~yarıya), (b) eski günleri yerel deftere bırakıp tabloyu özete indir (ayrı göç),
--   (c) ücretli plana geç (para kararı, MONEY IN kuralı).
--
-- NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_defter_sinama.py (shim + Supabase varsayılan yetkileri + 0103 ×2; anon yazamaz, okur)
--   canlı: curl -s https://recla.app/robots/hareket-defter.json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["son_yazim"], d["toplam"])'
--
-- ROLLBACK (satırlar kaybolur; önce yedek: copy robot_hareket_defter to …):
--   drop function if exists public.robot_hareket_defter_oku(integer, timestamptz, text, text, text, integer);
--   drop function if exists public.robot_hareket_defter_yaz(jsonb); drop function if exists public._robot_hareket_defter_satir(jsonb);
--   drop table if exists public.robot_hareket_defter_nabiz;
--   drop table if exists public.robot_hareket_defter_ozet; drop table if exists public.robot_hareket_defter_gun;
--   drop table if exists public.robot_hareket_defter;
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
                       and t !~ '[<>{}\\@\x01-\x1f]' and t !~* '(https?:|www\.|/users/|/private/|~/|sk-|ghp_|gho_|sbp_|eyj[a-z0-9_-]{8}|whsec_|token|secret|session|password)')),
  g        boolean not null default false,
  h        smallint not null default 0 check (h between 0 and 99),
  u        smallint not null default 0 check (u in (0, 1)),
  yazildi  timestamptz not null default now(),
  constraint robot_hareket_defter_gizli_check check (not (g and t is not null)),
  constraint robot_hareket_defter_ret_check check ((r is null) or d = 'reddedilen'),
  constraint robot_hareket_defter_diger_check check (u = 0 or t is null)
);
create index if not exists robot_hareket_defter_zi on public.robot_hareket_defter (z desc, i desc);

create table if not exists public.robot_hareket_defter_gun (
  gun          date not null,
  h            smallint not null check (h between 0 and 99),
  u            smallint not null check (u in (0, 1)),
  dokum        integer not null check (dokum >= 0),
  bekleyen     integer not null default 0 check (bekleyen >= 0),
  jeton        bigint not null default 0 check (jeton >= 0),
  guncellendi  timestamptz not null default now(),
  primary key (gun, h, u)
);

create table if not exists public.robot_hareket_defter_ozet (
  gun          date not null,
  h            smallint not null,
  u            smallint not null,
  d            text not null,
  sayi         integer not null check (sayi >= 0),
  gizli        integer not null default 0 check (gizli >= 0),
  son_z        timestamptz,
  guncellendi  timestamptz not null default now(),
  primary key (gun, h, u, d)
);

-- Nabız (denetçi 2. tur C): toplayıcının her turu (yeni satır olmasa da) mutabakat gönderir → tur damgası. Sayfa canlılığı buradan:
-- "son yazım" yalnız yeni satırla değişir, hareketsiz 15 dk'da yanlış "durdu" derdi.
create table if not exists public.robot_hareket_defter_nabiz (
  anahtar     text primary key check (anahtar = 'defter'),
  tur         timestamptz not null,
  tur_sayisi  bigint not null default 1 check (tur_sayisi >= 1)
);

alter table public.robot_hareket_defter enable row level security;
alter table public.robot_hareket_defter_nabiz enable row level security;
revoke all on public.robot_hareket_defter_nabiz from anon, authenticated;
alter table public.robot_hareket_defter_gun enable row level security;
alter table public.robot_hareket_defter_ozet enable row level security;
revoke all on public.robot_hareket_defter, public.robot_hareket_defter_gun, public.robot_hareket_defter_ozet from anon, authenticated;

-- Satır silinmez, değişmez (defter); günlük mutabakat ve özet yalnız artar, silinmez.
create or replace function public.robot_hareket_defter_silinmez() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'defter: satır silinmez';
  end if;
  if tg_table_name = 'robot_hareket_defter' then
    raise exception 'defter: satır değişmez';
  end if;
  -- PL/pgSQL "and" kısa devre garantisi vermez: alan adı tabloya göre ayrı blokta okunur
  if tg_table_name = 'robot_hareket_defter_gun' then
    if new.dokum < old.dokum or new.jeton < old.jeton or new.gun <> old.gun or new.h <> old.h or new.u <> old.u then
      raise exception 'defter: mutabakat azalmaz';
    end if;
  elsif tg_table_name = 'robot_hareket_defter_ozet' then
    if new.sayi < old.sayi or new.gizli < old.gizli or new.gun <> old.gun or new.h <> old.h or new.u <> old.u or new.d <> old.d then
      raise exception 'defter: özet azalmaz';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists robot_hareket_defter_silinmez on public.robot_hareket_defter;
create trigger robot_hareket_defter_silinmez before update or delete on public.robot_hareket_defter
  for each row execute function public.robot_hareket_defter_silinmez();
drop trigger if exists robot_hareket_defter_gun_silinmez on public.robot_hareket_defter_gun;
create trigger robot_hareket_defter_gun_silinmez before update or delete on public.robot_hareket_defter_gun
  for each row execute function public.robot_hareket_defter_silinmez();
drop trigger if exists robot_hareket_defter_nabiz_silinmez on public.robot_hareket_defter_nabiz;
create trigger robot_hareket_defter_nabiz_silinmez before delete on public.robot_hareket_defter_nabiz
  for each row execute function public.robot_hareket_defter_silinmez();
drop trigger if exists robot_hareket_defter_ozet_silinmez on public.robot_hareket_defter_ozet;
create trigger robot_hareket_defter_ozet_silinmez before update or delete on public.robot_hareket_defter_ozet
  for each row execute function public.robot_hareket_defter_silinmez();
revoke truncate on public.robot_hareket_defter, public.robot_hareket_defter_gun, public.robot_hareket_defter_ozet,
  public.robot_hareket_defter_nabiz from anon, authenticated, service_role;

-- Bir satırın biçimi: yalnız bilinen anahtarlar, doğru tipler (sütun CHECK'leri değerleri ayrıca denetler).
create or replace function public._robot_hareket_defter_satir(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(p) = 'object'
     and (select coalesce(bool_and(k in ('i', 'z', 'k', 'a', 's', 'd', 'r', 't', 'g', 'h', 'u')), true) from jsonb_object_keys(p) k)
     and jsonb_typeof(p->'i') = 'string' and jsonb_typeof(p->'z') = 'string'
     and jsonb_typeof(p->'k') = 'string' and jsonb_typeof(p->'d') = 'string'
     and coalesce(jsonb_typeof(p->'a'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'s'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'r'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'t'), 'null') in ('string', 'null')
     and coalesce(jsonb_typeof(p->'g'), 'null') in ('number', 'boolean', 'null')
     and coalesce(jsonb_typeof(p->'h'), 'number') = 'number' and coalesce(jsonb_typeof(p->'u'), 'number') = 'number'
$$;
revoke all on function public._robot_hareket_defter_satir(jsonb) from public, anon, authenticated;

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
             coalesce(case jsonb_typeof(e.s->'g') when 'boolean' then (e.s->>'g')::boolean else (e.s->>'g')::integer = 1 end, false) as g,
             coalesce((e.s->>'h')::smallint, 0) as h, coalesce((e.s->>'u')::smallint, 0) as u
      from jsonb_array_elements(v_satirlar) e(s)
    ), ekle as (
      insert into public.robot_hareket_defter (i, z, k, a, s, d, r, t, g, h, u)
      select i, z, k, a, s, d, r, t, g, h, u from gelen
      on conflict (i) do nothing
      returning z, d, g, h, u
    ), say as (
      select (z at time zone 'UTC')::date as gun, h, u, d, count(*)::integer as n, count(*) filter (where g)::integer as gz, max(z) as son
      from ekle group by 1, 2, 3, 4
    ), oz as (
      insert into public.robot_hareket_defter_ozet as o (gun, h, u, d, sayi, gizli, son_z)
      select gun, h, u, d, n, gz, son from say
      on conflict (gun, h, u, d) do update set sayi = o.sayi + excluded.sayi, gizli = o.gizli + excluded.gizli,
        son_z = greatest(o.son_z, excluded.son_z), guncellendi = now()
      returning 1
    )
    select coalesce((select sum(n) from say), 0) into v_yeni;
  end if;
  if v_mt is not null then
    if jsonb_typeof(v_mt) <> 'array' or jsonb_array_length(v_mt) > 1000 then
      raise exception 'defter: mutabakat dizi ve en çok 1000';
    end if;
    if exists (select 1 from jsonb_array_elements(v_mt) e(m)
               where jsonb_typeof(e.m) <> 'object'
                  or exists (select 1 from jsonb_object_keys(e.m) k where k not in ('gun', 'h', 'u', 'dokum', 'bekleyen', 'jeton'))
                  or coalesce(e.m->>'gun', '') !~ '^\d{4}-\d\d-\d\d$'
                  or jsonb_typeof(e.m->'dokum') is distinct from 'number'
                  or coalesce(jsonb_typeof(e.m->'h'), 'number') <> 'number' or coalesce(jsonb_typeof(e.m->'u'), 'number') <> 'number'
                  or coalesce(jsonb_typeof(e.m->'bekleyen'), 'number') <> 'number'
                  or coalesce(jsonb_typeof(e.m->'jeton'), 'number') <> 'number') then
      raise exception 'defter: mutabakat biçimi';
    end if;
    insert into public.robot_hareket_defter_gun as g (gun, h, u, dokum, bekleyen, jeton)
    select (e.m->>'gun')::date, coalesce((e.m->>'h')::smallint, 0), coalesce((e.m->>'u')::smallint, 0), (e.m->>'dokum')::integer,
           coalesce((e.m->>'bekleyen')::integer, 0), coalesce((e.m->>'jeton')::bigint, 0)
    from jsonb_array_elements(v_mt) e(m)
    on conflict (gun, h, u) do update set dokum = greatest(g.dokum, excluded.dokum), jeton = greatest(g.jeton, excluded.jeton),
                                          bekleyen = excluded.bekleyen, guncellendi = now()
    where (g.dokum, g.jeton, g.bekleyen) is distinct from (greatest(g.dokum, excluded.dokum), greatest(g.jeton, excluded.jeton), excluded.bekleyen);
    get diagnostics v_gun = row_count;
    insert into public.robot_hareket_defter_nabiz as nb (anahtar, tur) values ('defter', now())
    on conflict (anahtar) do update set tur = now(), tur_sayisi = nb.tur_sayisi + 1;
  end if;
  return jsonb_build_object('surum', 1, 'yeni', v_yeni, 'gun', v_gun);
end $$;
revoke all on function public.robot_hareket_defter_yaz(jsonb) from public, anon, authenticated;
grant execute on function public.robot_hareket_defter_yaz(jsonb) to service_role;

create or replace function public.robot_hareket_defter_oku(n integer default 200, once timestamptz default null,
                                                           once_i text default null, kaynak text default null,
                                                           sinif text default null, hesap integer default null)
returns jsonb language sql stable security definer set search_path = public as $$
  with son as (
    select i, z, k, a, s, d, r, t, g, h, u from public.robot_hareket_defter
    where (once is null or (z, i) < (once, coalesce(once_i, 'ffffffffffffffff')))
      and (kaynak is null or k = kaynak) and (sinif is null or d = sinif) and (hesap is null or h = hesap)
    order by z desc, i desc limit greatest(1, least(coalesce(n, 200), 500))
  ), oz as (
    select gun, h, u, d, sayi, gizli, son_z, guncellendi from public.robot_hareket_defter_ozet
  ), hu as (
    select h, u from oz union select h, u from public.robot_hareket_defter_gun
  )
  select jsonb_build_object(
    'surum', 1,
    'simdi', now(),
    'son_yazim', (select max(guncellendi) from oz),
    'son_tur', (select tur from public.robot_hareket_defter_nabiz where anahtar = 'defter'),
    'son_hareket', (select max(son_z) from oz),
    'toplam', (select jsonb_build_object('satir', coalesce(sum(sayi), 0), 'ilk', min(gun),
                 'okunan', coalesce(sum(sayi) filter (where d = 'okunan'), 0), 'yapilan', coalesce(sum(sayi) filter (where d = 'yapilan'), 0),
                 'uretilen', coalesce(sum(sayi) filter (where d = 'uretilen'), 0), 'reddedilen', coalesce(sum(sayi) filter (where d = 'reddedilen'), 0),
                 'sonucsuz', coalesce(sum(sayi) filter (where d = 'sonucsuz'), 0), 'gelen', coalesce(sum(sayi) filter (where d = 'gelen'), 0),
                 'gizli', coalesce(sum(gizli), 0)) from oz),
    'mutabakat', (select jsonb_build_object('dokum', coalesce(sum(dokum), 0), 'bekleyen', coalesce(sum(bekleyen), 0),
                    'jeton', coalesce(sum(jeton), 0), 'defter', (select coalesce(sum(sayi), 0) from oz),
                    'guncellendi', max(guncellendi)) from public.robot_hareket_defter_gun),
    'hesaplar', coalesce((select jsonb_agg(jsonb_build_object('h', x.h, 'u', x.u,
                    'defter', (select coalesce(sum(sayi), 0) from oz where oz.h = x.h and oz.u = x.u),
                    'arac', (select coalesce(sum(sayi), 0) from oz where oz.h = x.h and oz.u = x.u and oz.d <> 'gelen'),
                    'dokum', (select coalesce(sum(dokum), 0) from public.robot_hareket_defter_gun g where g.h = x.h and g.u = x.u),
                    'bekleyen', (select coalesce(sum(bekleyen), 0) from public.robot_hareket_defter_gun g where g.h = x.h and g.u = x.u),
                    'jeton', (select coalesce(sum(jeton), 0) from public.robot_hareket_defter_gun g where g.h = x.h and g.u = x.u))
                  order by x.u, (x.h = 0), x.h) from hu x), '[]'::jsonb),
    'gunluk', coalesce((select jsonb_agg(jsonb_build_object('gun', y.gun, 'dokum', y.dokum, 'bekleyen', y.bekleyen,
                  'defter', y.defter, 'sinif', y.sinif) order by y.gun desc)
               from (select gs.gun,
                            (select sum(dokum) from public.robot_hareket_defter_gun g where g.gun = gs.gun) as dokum,
                            (select sum(bekleyen) from public.robot_hareket_defter_gun g where g.gun = gs.gun) as bekleyen,
                            (select coalesce(sum(sayi), 0) from oz where oz.gun = gs.gun) as defter,
                            (select jsonb_object_agg(q.d, q.n) from (select d, sum(sayi) as n from oz where oz.gun = gs.gun group by d) q) as sinif
                     from (select distinct gun from oz where gun >= (now() at time zone 'UTC')::date - 14
                           union select gun from public.robot_hareket_defter_gun where gun >= (now() at time zone 'UTC')::date - 14) gs) y),
               '[]'::jsonb),
    'satirlar', coalesce((select jsonb_agg(jsonb_build_object('i', i, 'z', z, 'k', k, 'a', a, 's', s, 'd', d, 'r', r, 't', t, 'g', g,
                 'h', h, 'u', u) order by z desc, i desc) from son), '[]'::jsonb)
  )
$$;
revoke all on function public.robot_hareket_defter_oku(integer, timestamptz, text, text, text, integer) from public;
grant execute on function public.robot_hareket_defter_oku(integer, timestamptz, text, text, text, integer) to anon, authenticated, service_role;
