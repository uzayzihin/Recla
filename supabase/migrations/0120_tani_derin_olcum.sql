-- ============================================================================
-- 0120 — TANI DERİN ÖLÇÜM: 15 saniyelik teşhisten SONRA arkada koşan ölçümün kaydı · TASLAK
-- ============================================================================
-- İş kaydı: uzayzihin/recla-bilinc#833 (Final Liste System, Search kanalı hunisi; plan sınıfı «ardından»
-- ve «sonradan»). Yazan: api/tani-derin.js. Okuyan: aynı işletmenin sonuç sayfası (istemci, kimlikle;
-- teshis alanı istemcinin kendi gönderdiğidir, yalnız metin olarak basılır: textContent).
--
-- ████ TASLAK: canlıya UYGULANMADI. Yetkili uygular (tek satır: PR gövdesinde). Uygulanmadan önce
-- api/tani-derin.js kaydı «kapali» der, ölçüm yine koşar, sonuç yalnız yanıtta döner (sayı uydurulmaz).
-- NUMARA (30 Kas ölçüldü): dev'de en büyük 0119; açık PR #378 de 0119 kullanıyor. İlk boş: 0120.
-- Birleştirme anında dev'deki en büyük numara 0120'yi geçmişse dosya yeniden numaralanır.
--
-- NE SAKLANIR: ziyaretçinin girdiği sitenin kamuya açık ölçümleri (mobil hız, arama önerisinden alıcı
-- soruları, yapay zekâ cevabında anılma) + istemcinin gönderdiği anonim teşhis özeti (isteğe bağlı).
-- BİLEREK KONMAYANLAR (0087 ile aynı ölçü, 6698 m.4/2-ç): ad, e-posta, telefon, ham IP, tarayıcı bilgisi.
-- Sayaç yalnız sunucunun HMAC IP özetini (64 hex) tutar; 0119 tani_sayac tablosu, 'derin_' önekiyle.
-- SİLME: 90 gün (silinecek_tarih). Okuma o tarihten sonra satır döndürmez; elle silme sorgusu:
--   delete from tani_derin_olcum where silinecek_tarih < now();
-- BAĞIMLILIK: 0119 (tani_ayar.imza_anahtari + durdur, tani_imza_dogru, tani_sayac).
--
-- Sınır sayıları (IP özeti başına 3/gün yeni ölçüm, alan başına 2/gün, toplam 200/gün) [yazarın];
-- ders sayı vermiyor (_tani-kalkan.js başlığı madde 1 ile aynı durum), tavanı The Reader yazar:
-- tani_ayar sütunları, göç gerektirmeden değişir. Ücretli kol (yapay zekâda anılma) ayrıca OLCUM_TAVAN
-- para kapısının arkasında: sayaç 'derin_anilma', tavanı sunucu ortamından gelir (varsayılan 0 = kapalı).
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh → satır "0120 ✅" · davranış: supabase/tests/tani_derin_sinama.sql
--   canlı (UYGULANDIKTAN SONRA, salt okuma):
--     select count(*) from tani_derin_olcum;                                         -- 0
--     select relrowsecurity from pg_class where relname = 'tani_derin_olcum';        -- t
--
-- ## ROLLBACK
--   drop function if exists tani_derin_baslat(text,text,text,jsonb,bigint,text);
--   drop function if exists tani_derin_yaz(uuid,text,jsonb,text,bigint,text);
--   drop function if exists tani_derin_oku(uuid);
--   drop function if exists tani_derin_anilma_hak(int,bigint,text);
--   drop function if exists tani_derin_hiz_hak(uuid,bigint,text);
--   drop table if exists tani_derin_olcum;
--   alter table tani_ayar drop column if exists derin_ip_gunluk, drop column if exists derin_alan_gunluk,
--     drop column if exists derin_gunluk_tavan;
--   delete from tani_sayac where anahtar like 'derin\_%';
-- ============================================================================

alter table tani_ayar add column if not exists derin_ip_gunluk int not null default 3 check (derin_ip_gunluk between 0 and 10000);
alter table tani_ayar add column if not exists derin_alan_gunluk int not null default 2 check (derin_alan_gunluk between 0 and 1000);
alter table tani_ayar add column if not exists derin_gunluk_tavan int not null default 200 check (derin_gunluk_tavan between 0 and 100000);

create table if not exists tani_derin_olcum (
  id               uuid primary key default gen_random_uuid(),
  alan             text not null check (alan ~ '^[a-z0-9][a-z0-9.-]{0,252}$'),   -- kayıtlı alan (_tani-kalkan kayitliAlan)
  site             text not null check (char_length(site) between 8 and 600),    -- ölçülen kök adres
  teshis           jsonb check (teshis is null or (jsonb_typeof(teshis) = 'object' and pg_column_size(teshis) <= 32768)),
  hiz              jsonb check (hiz is null or pg_column_size(hiz) <= 65536),        -- PageSpeed mobil koşuları
  alici            jsonb check (alici is null or pg_column_size(alici) <= 65536),    -- arama önerisi, alıcı niyetli
  anilma           jsonb check (anilma is null or pg_column_size(anilma) <= 65536),  -- yapay zekâ cevabında anılma
  durum            text not null default 'basladi' check (durum in ('basladi', 'bitti', 'hata')),
  hiz_ek_ani       timestamptz,                                                    -- son ek hız koşusu hakkı (kilit)
  kaynak_id        uuid,                                                           -- önbellekten kopyalandıysa ilk ölçüm
  created_at       timestamptz not null default now(),
  guncelleme       timestamptz not null default now(),
  silinecek_tarih  timestamptz not null default (now() + interval '90 days')
);
create index if not exists tani_derin_olcum_alan_idx on tani_derin_olcum (alan, created_at desc);
create index if not exists tani_derin_olcum_silinecek_idx on tani_derin_olcum (silinecek_tarih);

-- Politika YOK: tabloya doğrudan yol yok; yalnız aşağıdaki RPC'ler (0119 ile aynı desen).
alter table tani_derin_olcum enable row level security;
revoke all on table tani_derin_olcum from public, anon, authenticated;
grant select, insert, update, delete on table tani_derin_olcum to service_role;

comment on table tani_derin_olcum is
  'Teşhisten sonra arkada koşan derin ölçüm (mobil hız, alıcı soruları, yapay zekâda anılma) + anonim teşhis özeti. 90 gün. #833 · göç 0120.';

-- Başlat: sıra imza → girdi → durdurma → IP günlük → 24 sa önbellek (aynı kök adresin bitmiş ölçümü varsa dış
-- istek yok: ölçüm bu ziyaretçinin kendi teşhisiyle YENİ satıra kopyalanır, başkasının teşhisi paylaşılmaz; alan ve
-- toplam sayılmaz) → alan günlük → günlük tavan → satır. 'hata' satırı önbellek sayılmaz. Tek kilitte sıralanır.
create or replace function tani_derin_baslat(p_alan text, p_site text, p_ip text, p_teshis jsonb, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a tani_ayar%rowtype;
  v_gun date := (now() at time zone 'utc')::date;
  v_ip int; v_alan int; v_top int; v_id uuid; v_r tani_derin_olcum%rowtype;
begin
  if not tani_imza_dogru('derin|' || coalesce(p_alan,'') || '|' || coalesce(p_ip,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_ip !~ '^[0-9a-f]{64}$' or p_alan !~ '^[a-z0-9][a-z0-9.-]{0,252}$' or p_site is null or char_length(p_site) not between 8 and 600
     or p_site !~ '^https?://' or (p_teshis is not null and (jsonb_typeof(p_teshis) <> 'object' or pg_column_size(p_teshis) > 32768)) then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  select * into a from tani_ayar where tek;
  if not found or a.durdur then return jsonb_build_object('ok', false, 'neden', 'durdu'); end if;
  perform pg_advisory_xact_lock(hashtext('tani_derin_baslat'));
  select coalesce(sum(sayi) filter (where anahtar = 'derin_ip:' || p_ip), 0),
         coalesce(sum(sayi) filter (where anahtar = 'derin_alan:' || p_alan), 0),
         coalesce(sum(sayi) filter (where anahtar = 'derin_toplam'), 0)
    into v_ip, v_alan, v_top
    from tani_sayac where gun = v_gun and anahtar in ('derin_ip:' || p_ip, 'derin_alan:' || p_alan, 'derin_toplam');
  if v_ip >= a.derin_ip_gunluk then return jsonb_build_object('ok', false, 'neden', 'ip'); end if;
  select * into v_r from tani_derin_olcum
   where site = p_site and durum = 'bitti' and kaynak_id is null and created_at > now() - interval '24 hours' and silinecek_tarih > now()
   order by created_at desc limit 1;
  if found then
    insert into tani_sayac (anahtar, gun, sayi) values ('derin_ip:' || p_ip, v_gun, 1)
      on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
    insert into tani_derin_olcum (alan, site, teshis, hiz, alici, anilma, durum, kaynak_id, created_at)
      values (v_r.alan, v_r.site, p_teshis, v_r.hiz, v_r.alici, v_r.anilma, 'bitti', v_r.id, v_r.created_at) returning id into v_id;
    return jsonb_build_object('ok', true, 'onbellek', true, 'id', v_id);
  end if;
  if v_alan >= a.derin_alan_gunluk then return jsonb_build_object('ok', false, 'neden', 'alan'); end if;
  if v_top >= a.derin_gunluk_tavan then return jsonb_build_object('ok', false, 'neden', 'toplam'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('derin_ip:' || p_ip, v_gun, 1), ('derin_alan:' || p_alan, v_gun, 1), ('derin_toplam', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  insert into tani_derin_olcum (alan, site, teshis) values (p_alan, p_site, p_teshis) returning id into v_id;
  return jsonb_build_object('ok', true, 'onbellek', false, 'id', v_id);
end $$;

-- Yaz: bir kolun sonucu (hiz | alici | anilma) ve isteğe bağlı durum. Yalnız sunucu (imza kimliğe ve kola bağlı).
create or replace function tani_derin_yaz(p_id uuid, p_kol text, p_deger jsonb, p_durum text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_n int;
begin
  if not tani_imza_dogru('derin_yaz|' || coalesce(p_id::text,'') || '|' || coalesce(p_kol,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_kol not in ('hiz', 'alici', 'anilma', 'durum') or (p_durum is not null and p_durum not in ('basladi', 'bitti', 'hata'))
     or (p_kol <> 'durum' and (p_deger is null or jsonb_typeof(p_deger) <> 'object' or pg_column_size(p_deger) > 65536)) then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  update tani_derin_olcum set
    hiz    = case when p_kol = 'hiz'    then p_deger else hiz end,
    alici  = case when p_kol = 'alici'  then p_deger else alici end,
    anilma = case when p_kol = 'anilma' then p_deger else anilma end,
    durum  = coalesce(p_durum, durum),
    guncelleme = now()
  where id = p_id and silinecek_tarih > now();
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'neden', 'yok'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Ek hız koşusu hakkı: yalnız bitmiş ölçümde, son haktan ≥ 70 sn sonra, bağımsız koşu < 3 ve deneme < 5 iken;
-- hak anı satıra yazılır (aynı anda iki çağrıdan yalnız biri geçer: satır kilidi).
create or replace function tani_derin_hiz_hak(p_id uuid, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_r tani_derin_olcum%rowtype; v_bekle int;
begin
  if not tani_imza_dogru('derin_hiz|' || coalesce(p_id::text,''), p_zaman, p_imza) then return jsonb_build_object('ok', false, 'neden', 'imza'); end if;
  select * into v_r from tani_derin_olcum where id = p_id and silinecek_tarih > now() for update;
  if not found then return jsonb_build_object('ok', false, 'neden', 'yok'); end if;
  if v_r.durum <> 'bitti' then return jsonb_build_object('ok', false, 'neden', 'suruyor'); end if;
  if coalesce((v_r.hiz ->> 'bagimsiz_kosu')::int, 0) >= 3 or coalesce(jsonb_array_length(v_r.hiz -> 'kosular'), 0) >= 5 then
    return jsonb_build_object('ok', false, 'neden', 'tamam');
  end if;
  v_bekle := 70 - extract(epoch from now() - greatest(coalesce(v_r.hiz_ek_ani, '-infinity'), v_r.guncelleme))::int;
  if v_bekle > 0 then return jsonb_build_object('ok', false, 'neden', 'erken', 'bekle_sn', v_bekle); end if;
  update tani_derin_olcum set hiz_ek_ani = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Oku: kimliği bilen okur (uuid v4, tahmin edilemez; sonuç sayfası bu kimliği taşır). İmza istemez:
-- istemci doğrudan da çağırabilir. Süresi geçen satır dönmez.
create or replace function tani_derin_oku(p_id uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object('id', id, 'alan', alan, 'site', site, 'durum', durum, 'teshis', teshis, 'hiz', hiz,
                            'alici', alici, 'anilma', anilma, 'created_at', created_at, 'guncelleme', guncelleme)
    from tani_derin_olcum where id = p_id and silinecek_tarih > now();
$$;

-- Para kapısı (ücretli kol): günün 'derin_anilma' sayacı p_tavan'ın altındaysa bir hak verir. p_tavan sunucu
-- ortamındaki OLCUM_TAVAN'dır (0 = kapalı → her zaman false). Durdurma anahtarı burada da geçerli.
create or replace function tani_derin_anilma_hak(p_tavan int, p_zaman bigint, p_imza text)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare a tani_ayar%rowtype; v_gun date := (now() at time zone 'utc')::date; v_n int;
begin
  if not tani_imza_dogru('derin_anilma|' || coalesce(p_tavan::text,''), p_zaman, p_imza) then return false; end if;
  if p_tavan is null or p_tavan <= 0 or p_tavan > 1000 then return false; end if;
  select * into a from tani_ayar where tek;
  if not found or a.durdur then return false; end if;
  perform pg_advisory_xact_lock(hashtext('tani_derin_anilma_hak'));
  select coalesce(sum(sayi), 0) into v_n from tani_sayac where gun = v_gun and anahtar = 'derin_anilma';
  if v_n >= p_tavan then return false; end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('derin_anilma', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  return true;
end $$;

revoke all on function tani_derin_baslat(text,text,text,jsonb,bigint,text) from public;
revoke all on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) from public;
revoke all on function tani_derin_oku(uuid) from public;
revoke all on function tani_derin_anilma_hak(int,bigint,text) from public;
revoke all on function tani_derin_hiz_hak(uuid,bigint,text) from public;
grant execute on function tani_derin_hiz_hak(uuid,bigint,text) to anon, authenticated;
grant execute on function tani_derin_baslat(text,text,text,jsonb,bigint,text) to anon, authenticated;
grant execute on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) to anon, authenticated;
grant execute on function tani_derin_oku(uuid) to anon, authenticated;
grant execute on function tani_derin_anilma_hak(int,bigint,text) to anon, authenticated;

-- ── öz-denetim ──────────────────────────────────────────────────────────────
do $$
declare v_rls boolean; v_anon boolean;
begin
  select relrowsecurity into v_rls from pg_class where oid = 'tani_derin_olcum'::regclass;
  if not coalesce(v_rls, false) then raise exception '0120: RLS açık değil'; end if;
  select exists (select 1 from information_schema.role_table_grants
                  where table_name = 'tani_derin_olcum' and grantee in ('anon', 'authenticated')) into v_anon;
  if v_anon then raise exception '0120: anon/authenticated tablo yetkisi kaldı'; end if;
  raise notice '0120 ✅ tani_derin_olcum · RLS açık · tabloya doğrudan yol yok · 5 imzalı/kimlikli RPC · 90 gün';
end $$;
