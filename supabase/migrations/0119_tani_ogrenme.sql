-- ============================================================================
-- 0119 · Tanıma motorunun öğrenme ve yönetim kaydı (uzayzihin/recla-bilinc#552, Mustafa hattı)
-- ============================================================================
-- Mustafa (iş ortağı), 19 Kas 2026, birebir: «ve bu sistem sürekli kendinide geliştirsin yeni internet bilgielri
-- doğruoluğa göre öğrensin denenen sistemleri başarı oranları ve dir çok oran ve istatistikle tutsun ve sğrekli
-- gkendini geliştiren stratejileri test eden bir yönetim motoruna dönüşsün». Ders: a0GjG6td AGE-OCR:7568
-- "Log everything - every action auditable".
--
-- tani_kosu       : her tanıma koşusu (alan adı, ilk düzeltme adayı, gösterilen kollar). Kişisel veri yok.
-- tani_sonuc      : bir koşunun bir karar noktasındaki sonucu (uygulandı mı, işe yaradı mı, ölçülen sayı).
-- İnternet bilgisi burada tutulmaz ve kol olmaz (recla-bilinc#590; Mustafa, 20 Kas 2026, birebir: «olur. bu zaten
-- uzman talimati.»): yalnız «araştır» diyen bir ders kuralının altında Kaynak İzi PAZAR satırı olarak durur
-- (tools/tani/pazar_ekle.mjs → tools/tani/pazar/01-PAZAR-TANI.md). Eski tani_bilgi_aday yan yolu kaldırıldı.
-- Tablolara doğrudan erişim yok (RLS açık, politika yok); yazma ve okuma yalnız aşağıdaki RPC'lerle.
-- Yazma RPC'leri SUNUCU İMZASI ister (HMAC-SHA256, 5 dk pencere): anon anahtar halka açık olduğu için imzasız
-- çağrı reddedilir; böylece /api/tani'nin köken ve hız sınırı atlanamaz. Anahtar tani_ayar tablosunda, aynı değer
-- Vercel ortamında TANI_IMZA_ANAHTARI. Canlıya alma (The Reader'ın sözüyle): göç → anahtar satırı → Vercel ortamı.
-- Zehirlemeye karşı: sayımda bir alan adı her karar için günde en çok bir gösterim ve bir sonuç oyu verir.
-- Yeniden koşulabilir.
-- ============================================================================

create table if not exists tani_kosu (
  id          uuid primary key default gen_random_uuid(),
  alan        text not null check (length(alan) between 3 and 253),
  ilk         text not null check (ilk in ('talep','trafik','satis','icerik','yok')),
  kollar      jsonb not null default '{}'::jsonb,
  sosyal_sayi int not null default 0 check (sosyal_sayi between 0 and 50),
  created_at  timestamptz not null default now()
);
create index if not exists tani_kosu_zaman on tani_kosu (created_at desc);

create table if not exists tani_sonuc (
  id         uuid primary key default gen_random_uuid(),
  kosu_id    uuid not null references tani_kosu(id) on delete cascade,
  karar      text not null check (karar ~ '^[a-z_]{2,40}$'),
  kol        text not null check (kol ~ '^[a-z_\-]{2,40}$'),
  uygulandi  boolean not null,
  basari     boolean,
  metrik     jsonb not null default '{}'::jsonb check (pg_column_size(metrik) < 4096),
  kaynak     text not null default 'ziyaretci' check (kaynak in ('ziyaretci','olcum','yonetici')),
  created_at timestamptz not null default now(),
  unique (kosu_id, karar, kaynak)
);

create table if not exists tani_ayar (
  tek        boolean primary key default true check (tek),
  imza_anahtari text not null check (length(imza_anahtari) >= 32)
);
alter table tani_ayar enable row level security;

create or replace function tani_imza_dogru(p_metin text, p_zaman bigint, p_imza text)
returns boolean language plpgsql stable security definer set search_path = pg_catalog, extensions, public as $$
declare v_anahtar text;
begin
  select imza_anahtari into v_anahtar from tani_ayar where tek;
  if v_anahtar is null or p_imza is null or p_zaman is null then return false; end if;
  if abs(extract(epoch from now())::bigint - p_zaman) > 300 then return false; end if;
  return encode(hmac(p_metin || '|' || p_zaman::text, v_anahtar, 'sha256'), 'hex') = lower(p_imza);
end $$;
revoke all on function tani_imza_dogru(text,bigint,text) from public, anon, authenticated;

alter table tani_kosu enable row level security;
alter table tani_sonuc enable row level security;

-- Koşu yaz: motor (sunucu) çağırır. Kollar yalnız bilinen karar adlarıyla.
drop function if exists tani_kosu_yaz(text,text,jsonb,int);
drop function if exists tani_sonuc_yaz(uuid,text,boolean,boolean,jsonb);

create or replace function tani_kosu_yaz(p_alan text, p_ilk text, p_kollar jsonb, p_sosyal int, p_zaman bigint, p_imza text)
returns uuid language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_id uuid;
begin
  if not tani_imza_dogru('kosu|' || lower(p_alan) || '|' || p_ilk, p_zaman, p_imza) then raise exception 'imza'; end if;
  if p_kollar is null or jsonb_typeof(p_kollar) <> 'object' or pg_column_size(p_kollar) > 1024 then raise exception 'kollar'; end if;
  if exists (select 1 from jsonb_each(p_kollar) e where e.key not in ('video_kalibi','ilk_teklif','hook_bicimi') or jsonb_typeof(e.value) <> 'string' or (e.value #>> '{}') !~ '^[a-z_\-]{2,40}$') then raise exception 'karar'; end if;
  insert into tani_kosu (alan, ilk, kollar, sosyal_sayi) values (lower(p_alan), p_ilk, p_kollar, coalesce(p_sosyal,0)) returning id into v_id;
  return v_id;
end $$;

-- Sonuç yaz: ziyaretçi kendi koşusunun sonucunu bildirir. Kol, o koşuda gösterilen kolla aynı olmalı.
create or replace function tani_sonuc_yaz(p_kosu uuid, p_karar text, p_uygulandi boolean, p_basari boolean, p_metrik jsonb, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_kol text;
begin
  if not tani_imza_dogru('sonuc|' || p_kosu::text || '|' || p_karar, p_zaman, p_imza) then return jsonb_build_object('ok', false, 'neden', 'imza'); end if;
  select kollar->>p_karar into v_kol from tani_kosu where id = p_kosu and created_at > now() - interval '90 days';
  if v_kol is null then return jsonb_build_object('ok', false, 'neden', 'koşu ya da karar yok'); end if;
  insert into tani_sonuc (kosu_id, karar, kol, uygulandi, basari, metrik, kaynak)
  values (p_kosu, p_karar, v_kol, p_uygulandi, case when p_uygulandi then p_basari else null end, coalesce(p_metrik,'{}'::jsonb), 'ziyaretci')
  on conflict (kosu_id, karar, kaynak) do update set uygulandi = excluded.uygulandi, basari = excluded.basari, metrik = excluded.metrik, created_at = now();
  return jsonb_build_object('ok', true, 'kol', v_kol);
end $$;

-- Sayım: karar → kol → {gosterim, uygulama, basari}. Ölçüm kaynağı varsa ziyaretçi beyanının önüne geçer.
create or replace function tani_sayim_oku()
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  -- Bir alan adı, bir karar, bir gün: en çok bir gösterim ve bir sonuç oyu. Ölçüm (olcum) beyanın önüne geçer.
  with g as (
    select karar, kol, count(*) as gosterim from (
      select distinct on (t.alan, date_trunc('day', t.created_at), k.key) k.key as karar, k.value #>> '{}' as kol
      from tani_kosu t, jsonb_each(t.kollar) k
      order by t.alan, date_trunc('day', t.created_at), k.key, t.created_at desc
    ) x group by 1, 2
  ), s as (
    select distinct on (t.alan, date_trunc('day', t.created_at), r.karar) r.karar, r.kol, r.uygulandi, r.basari
    from tani_sonuc r join tani_kosu t on t.id = r.kosu_id
    order by t.alan, date_trunc('day', t.created_at), r.karar, (r.kaynak = 'olcum') desc, (r.kaynak = 'yonetici') desc, r.created_at desc
  ), u as (
    -- "uygulandı ama sonucu henüz bilinmiyor" (basari null) satırı ne uygulama ne başarı sayılır.
    select karar, kol, count(*) filter (where uygulandi and basari is not null) as uygulama, count(*) filter (where uygulandi and basari) as basari
    from s group by 1, 2
  ), o as (
    -- Kanıt (T0093 "the row in the database"): yalnız ölçüm kaynağı; son 30 gün (T0855 penceresi); gün = ilk ölçümden bu yana (T0378).
    select r.karar, r.kol,
           count(*) filter (where r.uygulandi and r.basari is not null) as olcum_uygulama,
           count(*) filter (where r.uygulandi and r.basari) as olcum_basari,
           extract(day from now() - min(r.created_at))::int as olcum_gun
    from tani_sonuc r where r.kaynak = 'olcum' and r.created_at > now() - interval '30 days'
    group by 1, 2
  ), b as (
    select coalesce(g.karar, u.karar, o.karar) as karar, coalesce(g.kol, u.kol, o.kol) as kol,
           jsonb_build_object('gosterim', coalesce(g.gosterim,0), 'uygulama', coalesce(u.uygulama,0), 'basari', coalesce(u.basari,0),
                              'olcum_uygulama', coalesce(o.olcum_uygulama,0), 'olcum_basari', coalesce(o.olcum_basari,0), 'olcum_gun', coalesce(o.olcum_gun,0)) as v
    from g full join u on g.karar = u.karar and g.kol = u.kol
           full join o on o.karar = coalesce(g.karar, u.karar) and o.kol = coalesce(g.kol, u.kol)
  )
  select coalesce(jsonb_object_agg(karar, kollar), '{}'::jsonb)
  from (select karar, jsonb_object_agg(kol, v) as kollar from b group by karar) x;
$$;

-- Genel tablo: koşu sayısı, alan sayısı, darboğaz dağılımı, sonuç sayısı, kol sayımı.
create or replace function tani_istatistik_oku()
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object(
    'kosu', (select count(*) from tani_kosu),
    'alan', (select count(distinct alan) from tani_kosu),
    'son7', (select count(*) from tani_kosu where created_at > now() - interval '7 days'),
    'ilk', (select coalesce(jsonb_object_agg(ilk, n), '{}'::jsonb) from (select ilk, count(*) n from tani_kosu group by ilk) x),
    'sonuc', (select count(*) from tani_sonuc),
    'uygulandi', (select count(*) from tani_sonuc where uygulandi),
    'basari', (select count(*) from tani_sonuc where uygulandi and basari),
    'sayim', tani_sayim_oku()
  );
$$;

revoke all on function tani_kosu_yaz(text,text,jsonb,int,bigint,text) from public;
revoke all on function tani_sonuc_yaz(uuid,text,boolean,boolean,jsonb,bigint,text) from public;
revoke all on function tani_sayim_oku() from public;
revoke all on function tani_istatistik_oku() from public;
grant execute on function tani_kosu_yaz(text,text,jsonb,int,bigint,text) to anon, authenticated;
grant execute on function tani_sonuc_yaz(uuid,text,boolean,boolean,jsonb,bigint,text) to anon, authenticated;
-- #591 madde 5: toplu oranlar herkese açık değil. Okuma RPC'leri anon/authenticated'a kapalı (yalnız service_role,
-- yönetici). Motorun kendi sayım okuması aşağıdaki imzalı sarmalayıcıdan (sunucu imzası olmadan boş döner).
revoke all on function tani_sayim_oku() from anon, authenticated;
revoke all on function tani_istatistik_oku() from anon, authenticated;
grant execute on function tani_sayim_oku() to service_role;
grant execute on function tani_istatistik_oku() to service_role;
create or replace function tani_istatistik_oku_imzali(p_zaman bigint, p_imza text)
returns jsonb language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
  if not tani_imza_dogru('istatistik', p_zaman, p_imza) then return null; end if;
  return tani_istatistik_oku();
end $$;
revoke all on function tani_istatistik_oku_imzali(bigint,text) from public;
grant execute on function tani_istatistik_oku_imzali(bigint,text) to anon, authenticated;

-- Ölçüm yazımı (tek kayıt, #498 ile birleşik): içerik hattının Deney motoru, bir tanıma koşusunun önerdiği videoyu
-- üretip paylaşınca ölçülen sayıyı buraya yazar (kaynak='olcum'; ör. kaydirma_orani T0463, izlenme_24s). Yalnız service_role.
create or replace function tani_olcum_yaz(p_kosu uuid, p_karar text, p_basari boolean, p_metrik jsonb, p_deney text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_kol text;
begin
  select kollar->>p_karar into v_kol from tani_kosu where id = p_kosu;
  if v_kol is null then return jsonb_build_object('ok', false, 'neden', 'koşu ya da karar yok'); end if;
  insert into tani_sonuc (kosu_id, karar, kol, uygulandi, basari, metrik, kaynak)
  values (p_kosu, p_karar, v_kol, true, p_basari, coalesce(p_metrik,'{}'::jsonb) || jsonb_build_object('deney', p_deney), 'olcum')
  on conflict (kosu_id, karar, kaynak) do update set basari = excluded.basari, metrik = excluded.metrik; -- created_at korunur: ilk ölçüm günü (T0378) sıfırlanmaz
  return jsonb_build_object('ok', true, 'kol', v_kol);
end $$;
revoke all on function tani_olcum_yaz(uuid,text,boolean,jsonb,text) from public, anon, authenticated;
grant execute on function tani_olcum_yaz(uuid,text,boolean,jsonb,text) to service_role;

-- ============================================================================
-- #591 · herkese açık uçta kalıcı kalkan (uzayzihin/recla-bilinc#591, #596)
-- ============================================================================
-- 1 kalıcı hız sınırı: sayaç örnek belleğinde değil burada (IP özeti başına günlük).
-- 3 başkasının sitesine istek: hedef alan adı (kayıtlı alan) başına günlük canlı okuma sınırı + 24 sa önbellek.
-- 4 maliyet: günün toplam canlı okuma tavanı + acil durdurma anahtarı (tani_ayar.durdur).
-- IP ham yazılmaz: sunucu HMAC özeti (64 hex) gelir. Çağrı sunucu imzası ister (anon anahtar halka açık).
-- Sınır değerleri tani_ayar'da; sayılar [yazarın], tavanı The Reader yazar (#557).
alter table tani_ayar add column if not exists durdur boolean not null default false;
alter table tani_ayar add column if not exists gunluk_tavan int not null default 300 check (gunluk_tavan between 0 and 100000);
alter table tani_ayar add column if not exists ip_gunluk int not null default 10 check (ip_gunluk between 0 and 10000);
alter table tani_ayar add column if not exists alan_gunluk int not null default 3 check (alan_gunluk between 0 and 1000);
alter table tani_ayar add column if not exists uye_gunluk int not null default 20 check (uye_gunluk between 0 and 10000);

create table if not exists tani_sayac (
  anahtar text not null check (length(anahtar) <= 300),
  gun     date not null,
  sayi    int  not null default 0,
  primary key (anahtar, gun)
);
alter table tani_sayac enable row level security;

create table if not exists tani_onbellek (
  anahtar    text primary key check (length(anahtar) <= 600),
  tarama     jsonb not null,
  created_at timestamptz not null default now()
);
alter table tani_onbellek enable row level security;

-- Tablolara doğrudan yol yok (RLS politikasız + izin geri alınır); yalnız aşağıdaki imzalı RPC'ler.
revoke all on table tani_kosu, tani_sonuc, tani_ayar, tani_sayac, tani_onbellek from anon, authenticated;

-- Hak al: canlı okuma öncesi tek çağrı. Sıra: imza → durdurma → IP günlük → önbellek (varsa canlı okuma yok,
-- alan ve toplam sayılmaz) → alan günlük → günlük tavan. Eşzamanlı çağrılar tek kilitte sıralanır.
create or replace function tani_hak_al(p_ip text, p_alan text, p_anahtar text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a tani_ayar%rowtype;
  v_gun date := (now() at time zone 'utc')::date;
  v_t jsonb; v_ip int; v_alan int; v_top int;
begin
  if not tani_imza_dogru('hak|' || coalesce(p_ip,'') || '|' || coalesce(p_alan,'') || '|' || coalesce(p_anahtar,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_ip !~ '^[0-9a-f]{64}$' or p_alan !~ '^[a-z0-9][a-z0-9.-]{0,252}$' or p_anahtar is null or length(p_anahtar) > 600 then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  select * into a from tani_ayar where tek;
  if not found or a.durdur then return jsonb_build_object('ok', false, 'neden', 'durdu'); end if;
  perform pg_advisory_xact_lock(hashtext('tani_hak_al'));
  select coalesce(sum(sayi) filter (where anahtar = 'ip:' || p_ip), 0),
         coalesce(sum(sayi) filter (where anahtar = 'alan:' || p_alan), 0),
         coalesce(sum(sayi) filter (where anahtar = 'toplam'), 0)
    into v_ip, v_alan, v_top
    from tani_sayac where gun = v_gun and anahtar in ('ip:' || p_ip, 'alan:' || p_alan, 'toplam');
  if v_ip >= a.ip_gunluk then return jsonb_build_object('ok', false, 'neden', 'ip'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('ip:' || p_ip, v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  select tarama into v_t from tani_onbellek where anahtar = p_anahtar and created_at > now() - interval '24 hours';
  if v_t is not null then return jsonb_build_object('ok', true, 'onbellek', v_t); end if;
  if v_alan >= a.alan_gunluk then return jsonb_build_object('ok', false, 'neden', 'alan'); end if;
  if v_top >= a.gunluk_tavan then return jsonb_build_object('ok', false, 'neden', 'toplam'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('alan:' || p_alan, v_gun, 1), ('toplam', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  if random() < 0.02 then
    delete from tani_sayac where gun < v_gun - 7;
    delete from tani_onbellek where created_at < now() - interval '2 days';
  end if;
  return jsonb_build_object('ok', true, 'onbellek', null);
end $$;

-- Önbellek yaz: yalnız sunucunun canlı okuduğu tarama (imzasız tarama alanlarıyla), en çok ~300 KB.
create or replace function tani_onbellek_yaz(p_anahtar text, p_tarama jsonb, p_zaman bigint, p_imza text)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if not tani_imza_dogru('onbellek|' || coalesce(p_anahtar,''), p_zaman, p_imza) then return false; end if;
  if p_anahtar is null or length(p_anahtar) > 600 or p_tarama is null or pg_column_size(p_tarama) > 300000 then return false; end if;
  insert into tani_onbellek (anahtar, tarama) values (p_anahtar, p_tarama)
    on conflict (anahtar) do update set tarama = excluded.tarama, created_at = now();
  return true;
end $$;

-- Üye hakkı: karar yolu (strateji, sonuç) için üye özeti başına günlük sınır; acil durdurma burada da geçerli.
create or replace function tani_uye_hak_al(p_uye text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare a tani_ayar%rowtype; v_gun date := (now() at time zone 'utc')::date; v_n int;
begin
  if not tani_imza_dogru('uye|' || coalesce(p_uye,''), p_zaman, p_imza) then return jsonb_build_object('ok', false, 'neden', 'imza'); end if;
  if p_uye !~ '^[0-9a-f]{64}$' then return jsonb_build_object('ok', false, 'neden', 'girdi'); end if;
  select * into a from tani_ayar where tek;
  if not found or a.durdur then return jsonb_build_object('ok', false, 'neden', 'durdu'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('uye:' || p_uye, v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1 returning sayi into v_n;
  if v_n > a.uye_gunluk then return jsonb_build_object('ok', false, 'neden', 'uye'); end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function tani_uye_hak_al(text,bigint,text) from public;
grant execute on function tani_uye_hak_al(text,bigint,text) to anon, authenticated;
revoke all on function tani_hak_al(text,text,text,bigint,text) from public;
revoke all on function tani_onbellek_yaz(text,jsonb,bigint,text) from public;
grant execute on function tani_hak_al(text,text,text,bigint,text) to anon, authenticated;
grant execute on function tani_onbellek_yaz(text,jsonb,bigint,text) to anon, authenticated;
