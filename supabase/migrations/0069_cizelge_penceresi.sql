-- ============================================================================
-- 0069 — ÇİZELGE PENCERESİ: 30 GÜN KLAMPI YANLIŞTI
-- ============================================================================
-- 0068 canlıya uygulandı ve DOĞRULAMASI GEÇTİ — ama doğrulama bloğu kaydı
-- "az önce" ekliyordu, o yüzden 30 günlük pencereye her zaman düşüyordu.
-- Gerçek veriye bakınca hata görüldü:
--
--   leads    142 kayıt · son hareket 30 Haziran · bugün 3 Ağustos → 34 gün
--   batches    5 kayıt · son hareket 30 Haziran
--   messages   5 kayıt · son hareket 30 Haziran
--
--   zaman_cizelgesi(owner, 30) → 0 SATIR
--
-- Yani 142 lead'i olan kullanıcı "hareket yok" ekranı görecekti.
-- Doğru olurdu ("son 30 günde hareket yok" gerçekten doğru) ama İŞE YARAMAZDI:
-- prototipteki HIZ bölümünün işi çalışma ritmini göstermektir; ritim 34 gün
-- önce durduysa gösterilmesi gereken şey budur, boş ekran değil.
--
-- ⚠️ DEĞİŞMEYEN KURAL: satır yoksa satır uydurulmaz. Hiç hareketi olmayan
--    owner hâlâ BOŞ döner. Değişen tek şey pencerenin genişliği.
--
-- ⚠️ 'Bugün'/'Dün' etiketleri korunur. 34 gün önceki hareket "30 Haz" yazar —
--    arayüz bunu görüp "bugün hareket yok, son hareket 30 Haz" diyebilir.
--    Tarihi bugünmüş gibi göstermek sessiz bir yalan olurdu.
-- ============================================================================

create or replace function zaman_cizelgesi(p_owner uuid, p_gun int default 365)
returns table (
  an        timestamptz,
  saat      text,
  gun_etiketi text,
  tur       text,
  baslik    text,
  ayrinti   text,
  adet      int
)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with sinir as (
    -- tavan 30 → 3650 (10 yıl). Taban 1 gün. Varsayılan 365.
    select (now() - make_interval(days => greatest(1, least(p_gun, 3650))))::timestamptz as bas
  ),
  ham as (
    -- lead bulundu
    select date_trunc('hour', l.created_at) as an, 'lead'::text as tur,
           'Liste çıktı'::text as baslik,
           count(*)::int as adet,
           string_agg(distinct coalesce(l.district, l.segment), ' · ') as ayrinti
      from leads l, sinir s
     where l.owner_id = p_owner and l.created_at >= s.bas
     group by 1

    union all
    -- taslak onaya düştü
    select date_trunc('hour', b.created_at), 'taslak',
           'Taslak onaya düştü',
           count(*)::int,
           string_agg(distinct b.name, ' · ')
      from batches b, sinir s
     where b.owner_id = p_owner and b.created_at >= s.bas
       and b.status in ('awaiting_approval','approved','sent','sending')
     group by 1

    union all
    -- mesaj gitti
    select date_trunc('hour', m.created_at), 'gonderim',
           'Mesaj gitti',
           count(*)::int,
           null
      from messages m, sinir s
     where m.owner_id = p_owner and m.created_at >= s.bas
       and m.direction = 'out' and m.status in ('sent','delivered')
     group by 1

    union all
    -- cevap geldi
    select date_trunc('hour', m.created_at), 'cevap',
           'Cevap geldi',
           count(*)::int,
           null
      from messages m, sinir s
     where m.owner_id = p_owner and m.created_at >= s.bas
       and m.direction = 'in'
     group by 1

    union all
    -- ret geldi — bu satır ASLA gizlenmez
    select date_trunc('hour', c.created_at), 'ret',
           'Ret geldi — gönderim durduruldu',
           count(*)::int,
           null
      from channel_suppressions c, sinir s
     where c.owner_id = p_owner and c.created_at >= s.bas
     group by 1
  )
  select h.an,
         to_char(h.an at time zone 'Europe/Istanbul', 'HH24:MI') as saat,
         case
           when (h.an at time zone 'Europe/Istanbul')::date = (now() at time zone 'Europe/Istanbul')::date
             then 'Bugün'
           when (h.an at time zone 'Europe/Istanbul')::date
                = (now() at time zone 'Europe/Istanbul')::date - 1
             then 'Dün'
           else to_char(h.an at time zone 'Europe/Istanbul', 'DD Mon')
         end as gun_etiketi,
         h.tur, h.baslik, h.ayrinti, h.adet
    from ham h
   order by h.an desc
   limit 60;
$$;

comment on function zaman_cizelgesi(uuid, int) is
  '0069: prototipteki HIZ bölümünün gerçek veriyle karşılığı. Pencere
   varsayılan 365 gün, tavan 3650. 0068''deki 30 günlük tavan gerçek veride
   142 lead''i olan owner''a boş ekran gösteriyordu. Hareket yoksa hâlâ BOŞ
   döner — kurgu satır üretilmez.';

revoke all on function zaman_cizelgesi(uuid, int) from public;
grant execute on function zaman_cizelgesi(uuid, int) to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- SON HAREKET — arayüzün "bugün hareket yok, son hareket X gün önce"
-- cümlesini kurabilmesi için. Tahmin değil, ölçüm.
-- ---------------------------------------------------------------------------
create or replace function son_hareket(p_owner uuid)
returns table (an timestamptz, gun_once int, etiket text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with h as (select max(an) as an from zaman_cizelgesi(p_owner, 3650))
  select h.an,
         case when h.an is null then null
              else (extract(day from now() - h.an))::int end as gun_once,
         case
           when h.an is null then 'hiç hareket yok'
           when (h.an at time zone 'Europe/Istanbul')::date
                = (now() at time zone 'Europe/Istanbul')::date then 'bugün'
           when (h.an at time zone 'Europe/Istanbul')::date
                = (now() at time zone 'Europe/Istanbul')::date - 1 then 'dün'
           else to_char(h.an at time zone 'Europe/Istanbul', 'DD Mon YYYY')
         end as etiket
    from h;
$$;

comment on function son_hareket(uuid) is
  '0069: owner''ın son hareketinin ne zaman olduğu. Hiç hareket yoksa
   an=null, etiket=''hiç hareket yok''. Arayüz boş çizelgeyi bununla açıklar.';

revoke all on function son_hareket(uuid) from public;
grant execute on function son_hareket(uuid) to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — 0068'in kaçırdığı hâli test eder: ESKİ veri görünüyor mu?
-- ---------------------------------------------------------------------------
do $$
declare o uuid; n int; s text; g int;
begin
  insert into owners (business_name) values ('__0069_dogrulama__') returning id into o;

  -- (a) hiç hareket yokken BOŞ dönmeli — bu kural değişmedi
  select count(*) into n from zaman_cizelgesi(o);
  if n <> 0 then
    raise exception '0069 BAŞARISIZ — hareket yokken % satır uyduruldu', n;
  end if;

  select gun_once into g from son_hareket(o);
  if g is not null then
    raise exception '0069 BAŞARISIZ — hareketsiz owner için son_hareket % döndü', g;
  end if;

  -- (b) ⭐ ASIL TEST: 34 gün önceki kayıt görünmeli (0068 bunu kaçırıyordu)
  insert into leads (owner_id, business_name, district, created_at)
  values (o, 'Eski Kayit', 'Kadıköy', now() - interval '34 days');

  select count(*) into n from zaman_cizelgesi(o);
  if n = 0 then
    raise exception '0069 BAŞARISIZ — 34 gün önceki kayıt hâlâ görünmüyor (0068 hatası sürüyor)';
  end if;

  -- (c) eski kayıt "Bugün" diye ETİKETLENMEMELİ — tarih yalanı olmaz
  select gun_etiketi into s from zaman_cizelgesi(o) limit 1;
  if s in ('Bugün','Dün') then
    raise exception '0069 BAŞARISIZ — 34 gün önceki kayıt "%" olarak etiketlendi', s;
  end if;

  -- (d) son_hareket doğru gün sayısını vermeli
  select gun_once into g from son_hareket(o);
  if g is null or g < 33 or g > 35 then
    raise exception '0069 BAŞARISIZ — son_hareket % gün dedi, 34 bekleniyordu', g;
  end if;

  -- (e) 30 günlük dar pencere istenirse gerçekten daraltmalı
  select count(*) into n from zaman_cizelgesi(o, 30);
  if n <> 0 then
    raise exception '0069 BAŞARISIZ — 30 günlük pencere 34 günlük kaydı içeri aldı';
  end if;

  delete from owners where id = o;
  raise notice '0069 ✅ eski hareket görünür · tarih yalanı yok · dar pencere hâlâ daraltıyor.';
end $$;
