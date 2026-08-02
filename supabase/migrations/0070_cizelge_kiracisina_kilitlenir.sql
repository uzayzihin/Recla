-- ============================================================================
-- 0070 — ÇİZELGE KİRACISINA KİLİTLENİR  ⛔ GÜVENLİK DÜZELTMESİ
-- ============================================================================
-- 0068/0069'da yazdığım `zaman_cizelgesi(p_owner, p_gun)` fonksiyonu
-- `security definer` idi ve `p_owner`'ı SORGUSUZ kabul ediyordu.
-- `security definer` RLS'i atlar. Yani:
--
--   Giriş yapmış HERHANGİ bir kullanıcı, başka bir işletmenin owner_id'sini
--   tahmin edip `zaman_cizelgesi('<baskasinin-id>')` çağırabilir ve o
--   işletmenin lead sayısını, ilçelerini, parti adlarını, kaç mesaj gittiğini,
--   kaç ret aldığını görebilirdi.
--
-- Bu bir kiracı sızıntısıdır (multi-tenant leak). `leads` tablosunun kendi RLS
-- kuralı zaten doğruydu (`owner_id = current_owner_id()`); benim fonksiyonum
-- o kuralın etrafından dolaşıyordu. Hatayı ben ekledim, burada kapatıyorum.
--
-- ÇÖZÜM — tek kural:
--   auth.uid() VARSA  → ortada bir son kullanıcı oturumu var.
--                       p_owner YOK SAYILIR, kendi owner'ı kullanılır.
--   auth.uid() YOKSA  → service_role / Edge Function / bakım oturumu.
--                       p_owner'a güvenilir.
--
-- Neden bu kural güvenli:
--   · `authenticated` rolünde auth.uid() HER ZAMAN doludur → parametre etkisiz.
--   · `anon` rolüne bu fonksiyonların execute izni zaten YOK (0069 revoke/grant).
--   · Edge Function service_role ile bağlanır, auth.uid() boştur → çalışmaya
--     devam eder.
--
-- ⚠️ Parametre KALDIRILMADI, ETKİSİZLEŞTİRİLDİ. İstemci hâlâ kendi id'sini
--    gönderiyor ve doğru sonucu alıyor; sahte id gönderirse kendi verisini
--    görür, başkasınınkini değil. İmza değişmediği için 0069 istemcisi kırılmaz.
-- ============================================================================

create or replace function rc_cizelge_sahibi(p_owner uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case
           when auth.uid() is null then p_owner        -- servis/bakım bağlamı
           else current_owner_id()                     -- son kullanıcı: kendi kiracısı
         end;
$$;

comment on function rc_cizelge_sahibi(uuid) is
  '0070: çizelge fonksiyonlarının kiracı kilidi. Son kullanıcı oturumu varsa
   istenen owner yok sayılır ve current_owner_id() kullanılır.';

revoke all on function rc_cizelge_sahibi(uuid) from public;
grant execute on function rc_cizelge_sahibi(uuid) to authenticated, service_role;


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
  with sahip as (
    -- ⛔ p_owner doğrudan KULLANILMAZ. 0070 kiracı kilidi.
    select rc_cizelge_sahibi(p_owner) as id
  ),
  sinir as (
    select (now() - make_interval(days => greatest(1, least(p_gun, 3650))))::timestamptz as bas
  ),
  ham as (
    select date_trunc('hour', l.created_at) as an, 'lead'::text as tur,
           'Liste çıktı'::text as baslik,
           count(*)::int as adet,
           string_agg(distinct coalesce(l.district, l.segment), ' · ') as ayrinti
      from leads l, sinir s, sahip o
     where l.owner_id = o.id and l.created_at >= s.bas
     group by 1

    union all
    select date_trunc('hour', b.created_at), 'taslak',
           'Taslak onaya düştü',
           count(*)::int,
           string_agg(distinct b.name, ' · ')
      from batches b, sinir s, sahip o
     where b.owner_id = o.id and b.created_at >= s.bas
       and b.status in ('awaiting_approval','approved','sent','sending')
     group by 1

    union all
    select date_trunc('hour', m.created_at), 'gonderim',
           'Mesaj gitti',
           count(*)::int,
           null
      from messages m, sinir s, sahip o
     where m.owner_id = o.id and m.created_at >= s.bas
       and m.direction = 'out' and m.status in ('sent','delivered')
     group by 1

    union all
    select date_trunc('hour', m.created_at), 'cevap',
           'Cevap geldi',
           count(*)::int,
           null
      from messages m, sinir s, sahip o
     where m.owner_id = o.id and m.created_at >= s.bas
       and m.direction = 'in'
     group by 1

    union all
    -- ret satırı ASLA gizlenmez
    select date_trunc('hour', c.created_at), 'ret',
           'Ret geldi — gönderim durduruldu',
           count(*)::int,
           null
      from channel_suppressions c, sinir s, sahip o
     where c.owner_id = o.id and c.created_at >= s.bas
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
  '0070: HIZ çizelgesi. Kiracı kilidi rc_cizelge_sahibi() ile uygulanır —
   son kullanıcı p_owner ne gönderirse göndersin kendi verisini görür.
   Pencere varsayılan 365 gün, tavan 3650. Hareket yoksa BOŞ döner.';

revoke all on function zaman_cizelgesi(uuid, int) from public;
grant execute on function zaman_cizelgesi(uuid, int) to authenticated, service_role;


create or replace function son_hareket(p_owner uuid)
returns table (an timestamptz, gun_once int, etiket text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  -- zaman_cizelgesi zaten kilitli; buradan geçen id de kilitten geçer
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

revoke all on function son_hareket(uuid) from public;
grant execute on function son_hareket(uuid) to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — sızıntı gerçekten kapandı mı?
-- Test GERÇEK kullanıcı kimlikleriyle yapılır (auth.users'a FK var), ama
-- yalnızca OKUR. Hiçbir kullanıcı verisi değiştirilmez.
-- ---------------------------------------------------------------------------
do $$
declare
  a_owner uuid; a_uid uuid;
  b_owner uuid; b_uid uuid;
  n_sizinti int; n_kendi int; n_servis int; n_b_gercek int;
begin
  -- B = veri OLAN owner (kurban), A = başka bir owner (saldırgan konumundaki)
  select o.id, o.auth_user_id into b_owner, b_uid
    from owners o
   where o.auth_user_id is not null
     and exists (select 1 from leads l where l.owner_id = o.id)
   order by (select count(*) from leads l where l.owner_id = o.id) desc
   limit 1;

  select o.id, o.auth_user_id into a_owner, a_uid
    from owners o
   where o.auth_user_id is not null and o.id <> b_owner
   limit 1;

  if b_owner is null or a_owner is null then
    raise notice '0070 ⚠ iki ayrı auth''lu owner bulunamadı — kilit kuruldu, sızıntı testi ATLANDI.';
    return;
  end if;

  -- servis bağlamında B''nin gerçek satır sayısı (referans)
  select count(*) into n_b_gercek from zaman_cizelgesi(b_owner);
  if n_b_gercek = 0 then
    raise exception '0070 KURULUM HATASI — kurban owner''ın hiç satırı yok, test anlamsız';
  end if;

  -- ► A kullanıcısı gibi davran
  perform set_config('request.jwt.claims',
    json_build_object('sub', a_uid::text, 'role', 'authenticated')::text, true);

  -- (1) ⛔ ASIL TEST: A, B''nin çizelgesini isteyince B''nin verisi GELMEMELİ
  select count(*) into n_sizinti from zaman_cizelgesi(b_owner);
  if n_sizinti > 0 then
    raise exception '0070 BAŞARISIZ — SIZINTI AÇIK: A kullanıcısı B''nin % satırını gördü', n_sizinti;
  end if;

  select count(*) into n_sizinti from son_hareket(b_owner) where an is not null;
  if n_sizinti > 0 then
    raise exception '0070 BAŞARISIZ — son_hareket() B''nin son hareketini sızdırdı';
  end if;

  -- (2) A kendi çizelgesini SORUNSUZ görebilmeli (kilit fazla kısıtlamamalı)
  select count(*) into n_kendi from zaman_cizelgesi(a_owner);
  -- A''nın verisi olmayabilir; kritik olan hata vermemesi. Sadece kayda geçir.

  -- ► servis bağlamına dön
  perform set_config('request.jwt.claims', '', true);

  -- (3) service/bakım bağlamı hâlâ çalışmalı — Edge Function kırılmamalı
  select count(*) into n_servis from zaman_cizelgesi(b_owner);
  if n_servis <> n_b_gercek then
    raise exception '0070 BAŞARISIZ — servis bağlamı bozuldu: % yerine % satır', n_b_gercek, n_servis;
  end if;

  raise notice '0070 ✅ sızıntı kapalı (A→B: 0 satır) · A kendi çizelgesi: % satır · servis bağlamı: % satır',
    n_kendi, n_servis;
end $$;
