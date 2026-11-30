-- ============================================================================
-- 0121 — TANI DERİN ÖLÇÜM · YEREL KOL (Haritalar: adla arama + teyit + ilk 3 yerel rakip) · TASLAK
-- ============================================================================
-- İş kaydı: uzayzihin/recla-bilinc#836 (Google AI Ultra aylık kredisi) · Final Liste iş 13-14 (#833).
-- Yazan: api/tani-derin.js + api/_tani-yerel.js (Google Places API (New) Text Search).
-- BAĞIMLILIK: 0120 (tani_derin_olcum ve RPC'leri). 0120'deki üç RPC aynı imzayla yeniden tanımlanır;
-- tek fark 'yerel' sütunu (yaz kabul eder, oku döndürür, önbellek kopyası taşır).
--
-- NE SAKLANIR: yalnız Google yer kimlikleri (işletme + en çok 3 rakip; Maps Platform şartları kimliğin süresiz
-- saklanmasına izin verir) ve türetilmiş ölçüm (teyit, rakip sayısı, yorumda önde rakip sayısı, sorgu sözü).
-- Places İÇERİĞİ (ad, adres, puan, yorum sayısı) SAKLANMAZ; gösterimde kimlikle canlı çekilir. Kişisel veri yok.
-- Para kapısı: sayaç 'derin_yerel' (0119 tani_sayac); tavan sunucu ortamındaki YEREL_TAVAN (0 = kapalı, ≤ 1000).
-- Bir hak = en çok 2 Places isteği. Places Text Search Enterprise: faturalama hesabı başına ayda 1.000 istek
-- ücretsiz (developers.google.com/maps/billing-and-pricing/pricing, 30 Kas 2026); YEREL_TAVAN=15 → ayda ≤ 900.
--
-- ## NASIL DOĞRULANIR
--   select column_name from information_schema.columns where table_name='tani_derin_olcum' and column_name='yerel'; -- yerel
--   select tani_derin_yerel_hak(0, 0, 'x');                                            -- f (imza yok)
--
-- ## ROLLBACK (SIRA ÖNEMLİ: önce fonksiyonlar 0120'ye döner, sonra sütun düşer; tersi canlı okumayı bozar)
--   1) 0120 dosyasındaki tani_derin_baslat, tani_derin_yaz, tani_derin_oku tanımlarını yeniden koş
--   2) drop function if exists tani_derin_yerel_hak(int,bigint,text);
--   3) alter table tani_derin_olcum drop column if exists yerel;
--   4) delete from tani_sayac where anahtar = 'derin_yerel';
-- ============================================================================

alter table tani_derin_olcum add column if not exists yerel jsonb
  check (yerel is null or pg_column_size(yerel) <= 65536);  -- Haritalar: işletme + ilk 3 yerel rakip

-- 0120 ile aynı; önbellek kopyası yerel'i de taşır.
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
    insert into tani_derin_olcum (alan, site, teshis, hiz, alici, anilma, yerel, durum, kaynak_id, created_at)
      values (v_r.alan, v_r.site, p_teshis, v_r.hiz, v_r.alici, v_r.anilma, v_r.yerel, 'bitti', v_r.id, v_r.created_at) returning id into v_id;
    return jsonb_build_object('ok', true, 'onbellek', true, 'id', v_id);
  end if;
  if v_alan >= a.derin_alan_gunluk then return jsonb_build_object('ok', false, 'neden', 'alan'); end if;
  if v_top >= a.derin_gunluk_tavan then return jsonb_build_object('ok', false, 'neden', 'toplam'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('derin_ip:' || p_ip, v_gun, 1), ('derin_alan:' || p_alan, v_gun, 1), ('derin_toplam', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  insert into tani_derin_olcum (alan, site, teshis) values (p_alan, p_site, p_teshis) returning id into v_id;
  return jsonb_build_object('ok', true, 'onbellek', false, 'id', v_id);
end $$;

-- 0120 ile aynı; 'yerel' kolu da yazılır.
create or replace function tani_derin_yaz(p_id uuid, p_kol text, p_deger jsonb, p_durum text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_n int;
begin
  if not tani_imza_dogru('derin_yaz|' || coalesce(p_id::text,'') || '|' || coalesce(p_kol,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_kol not in ('hiz', 'alici', 'anilma', 'yerel', 'durum') or (p_durum is not null and p_durum not in ('basladi', 'bitti', 'hata'))
     or (p_kol <> 'durum' and (p_deger is null or jsonb_typeof(p_deger) <> 'object' or pg_column_size(p_deger) > 65536)) then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  update tani_derin_olcum set
    hiz    = case when p_kol = 'hiz'    then p_deger else hiz end,
    alici  = case when p_kol = 'alici'  then p_deger else alici end,
    anilma = case when p_kol = 'anilma' then p_deger else anilma end,
    yerel  = case when p_kol = 'yerel'  then p_deger else yerel end,
    durum  = coalesce(p_durum, durum),
    guncelleme = now()
  where id = p_id and silinecek_tarih > now();
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'neden', 'yok'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- 0120 ile aynı; 'yerel' de döner.
create or replace function tani_derin_oku(p_id uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object('id', id, 'alan', alan, 'site', site, 'durum', durum, 'teshis', teshis, 'hiz', hiz,
                            'alici', alici, 'anilma', anilma, 'yerel', yerel, 'created_at', created_at, 'guncelleme', guncelleme)
    from tani_derin_olcum where id = p_id and silinecek_tarih > now();
$$;

-- Para kapısı (ücretli kota, Places): günün 'derin_yerel' sayacı p_tavan'ın altındaysa bir hak verir.
-- p_tavan sunucu ortamındaki YEREL_TAVAN'dır (0 = kapalı → her zaman false). Durdurma anahtarı burada da geçerli.
create or replace function tani_derin_yerel_hak(p_tavan int, p_zaman bigint, p_imza text)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare a tani_ayar%rowtype; v_gun date := (now() at time zone 'utc')::date; v_n int;
begin
  if not tani_imza_dogru('derin_yerel|' || coalesce(p_tavan::text,''), p_zaman, p_imza) then return false; end if;
  if p_tavan is null or p_tavan <= 0 or p_tavan > 1000 then return false; end if;
  select * into a from tani_ayar where tek;
  if not found or a.durdur then return false; end if;
  perform pg_advisory_xact_lock(hashtext('tani_derin_yerel_hak'));
  select coalesce(sum(sayi), 0) into v_n from tani_sayac where gun = v_gun and anahtar = 'derin_yerel';
  if v_n >= p_tavan then return false; end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('derin_yerel', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  return true;
end $$;

revoke all on function tani_derin_yerel_hak(int,bigint,text) from public;
grant execute on function tani_derin_yerel_hak(int,bigint,text) to anon, authenticated;
revoke all on function tani_derin_baslat(text,text,text,jsonb,bigint,text) from public;
revoke all on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) from public;
revoke all on function tani_derin_oku(uuid) from public;
grant execute on function tani_derin_baslat(text,text,text,jsonb,bigint,text) to anon, authenticated;
grant execute on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) to anon, authenticated;
grant execute on function tani_derin_oku(uuid) to anon, authenticated;

do $$
begin
  if not exists (select 1 from information_schema.columns where table_name = 'tani_derin_olcum' and column_name = 'yerel') then
    raise exception '0121: yerel sütunu yok';
  end if;
  if tani_derin_yerel_hak(0, 0, 'x') then raise exception '0121: imzasız hak verildi'; end if;
  raise notice '0121 ✅ tani_derin_olcum.yerel · tani_derin_yerel_hak (sayaç derin_yerel, YEREL_TAVAN)';
end $$;
