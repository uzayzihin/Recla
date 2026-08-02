-- ============================================================================
-- 0068 — ZAMAN ÇİZELGESİ (prototipteki "HIZ" bölümünün gerçek veriyle karşılığı)
-- ============================================================================
-- Onaylanan prototipte bir "HIZ" bölümü var: bir pazartesinin saat saat ne
-- olduğu. 09:00 kurulum → 09:12 ilk liste → 09:40 12 taslak onayda →
-- 09:55 9 mesaj gitti → Salı ilk cevaplar → Cuma karar.
--
-- Prototipte bu KURGU. Üründe kurgu olamaz.
-- Bu fonksiyon aynı çizelgeyi ÜRETİR ama satırları gerçek tablolardan okur:
--   leads · batches · messages · channel_suppressions
--
-- ⚠️ SATIR YOKSA SATIR UYDURULMAZ. O gün hiçbir şey olmadıysa çizelge boş
--    döner ve arayüz "bugün hareket yok" yazar. Prototipteki kurgu sayıları
--    ürüne KOPYALANMAZ — kullanıcı kendi sayısını görür.
--
-- ⚠️ SAAT DİLİMİ: sunucu UTC. Kullanıcı Türkiye'de. Saatler bu yüzden
--    'Europe/Istanbul'a çevrilir — yoksa sabah 09:00 hareketi bir önceki
--    günün 06:00'sı gibi görünür ve çizelge yanlış gün altında toplanır.
-- ============================================================================

create or replace function zaman_cizelgesi(p_owner uuid, p_gun int default 1)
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
    select (now() - make_interval(days => greatest(1, least(p_gun, 30))))::timestamptz as bas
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
  '0068: prototipteki HIZ bölümünün gerçek veriyle karşılığı. Satırlar
   leads/batches/messages/channel_suppressions tablolarından saat bazında
   toplanır. Hareket yoksa BOŞ döner — kurgu satır üretilmez. Saatler
   Europe/Istanbul''a çevrilir, yoksa gün sınırı kayar.';

revoke all on function zaman_cizelgesi(uuid, int) from public;
grant execute on function zaman_cizelgesi(uuid, int) to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — boş owner boş döner, veri olan owner satır döner, saat kayması yok
-- ---------------------------------------------------------------------------
do $$
declare o uuid; n int; s text; l uuid;
begin
  insert into owners (business_name) values ('__0068_dogrulama__') returning id into o;

  -- (a) hiç hareket yokken BOŞ dönmeli — uydurma satır olmamalı
  select count(*) into n from zaman_cizelgesi(o, 7);
  if n <> 0 then
    raise exception '0068 BAŞARISIZ — hareket yokken % satır uyduruldu', n;
  end if;

  -- (b) bir lead ekle → çizelgede görünmeli
  insert into leads (owner_id, business_name, district)
  values (o, 'Kurgu Test', 'Ataşehir') returning id into l;

  select count(*) into n from zaman_cizelgesi(o, 7);
  if n = 0 then raise exception '0068 BAŞARISIZ — lead eklendi ama çizelge boş'; end if;

  select saat into s from zaman_cizelgesi(o, 7) limit 1;
  if s !~ '^\d{2}:\d{2}$' then
    raise exception '0068 BAŞARISIZ — saat biçimi bozuk: %', s;
  end if;

  -- (c) gün etiketi bugünü doğru yazmalı
  select gun_etiketi into s from zaman_cizelgesi(o, 7) limit 1;
  if s <> 'Bugün' then
    raise exception '0068 BAŞARISIZ — az önce eklenen kayıt "%s" olarak etiketlendi', s;
  end if;

  delete from owners where id = o;
  raise notice '0068 ✅ doğrulandı — boş owner boş döner, hareket görünür, saat Europe/Istanbul.';
end $$;
