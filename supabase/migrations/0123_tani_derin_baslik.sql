-- ============================================================================
-- 0123 — TANI DERİN ÖLÇÜM · BAŞLIK KOLU (pazar aşaması: başlık taraması) · TASLAK
-- ============================================================================
-- İş kaydı: uzayzihin/recla-bilinc#833 (Final Liste System, iş 10). Yazan: api/tani-derin.js + api/_tani-baslik.js.
-- Ders (tek dayanak): api/_tani-bilgi.json kuralı T0982 (Strategic Marketing · Tao of Marketing · Market Sophistication,
-- «Pazar hangi aşamada?»): pazardaki herkesin başlıklarına bak → düz iddia, abartılı iddia, yeni mekanizma.
-- BAĞIMLILIK: 0122 (0122'nin üç RPC'si burada 0122 gövdesi + 'baslik' ile yeniden tanımlanır; 0122 olmadan koşmaz).
-- NUMARA (30 Kas ölçüldü): bu dalda en büyük 0122 (PR #397 dalı). Birleştirme anında dev'de numara değişmişse yeniden numaralanır.
--
-- ████ TASLAK: canlıya UYGULANMADI. Yetkili uygular. Uygulanmadan önce api/tani-derin.js 'baslik' kolunu yazmaya
-- çalışır, RPC 'girdi' der, kayıt yalnız uyarı günlüğüne düşer; ölçüm ve yanıt bozulmaz (kol yanıtta ve kütükte kalır).
--
-- NE DEĞİŞİR: tani_derin_olcum.baslik jsonb; tani_derin_yaz kol izni 'baslik'; tani_derin_oku döndürür;
-- tani_derin_baslat önbellek kopyası baslik'i taşır.
-- NE SAKLANIR (90 GÜN, 0120 satır ömrü; ayrı kısa süre YOK): işletmenin KENDİ sitesinin başlık metni (title, h1, meta açıklama)
-- ve sınıfı; rakipler için YALNIZ sınıf listesi ve sayılar. Rakip ADI ya da ADRESİ yazılmaz: Places içeriği (rakip site adresi dahil)
-- kalıcı saklanmaz (api/_tani-yerel.js SAKLAMA notu); adresler bellekte kalır, kayda gitmeden ayıklanır. Kişisel veri yok.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh → satır "0123 ✅" · davranış: supabase/tests/tani_derin_baslik_sinama.sql
--   canlı (UYGULANDIKTAN SONRA, salt okuma):
--     select column_name from information_schema.columns where table_name='tani_derin_olcum' and column_name='baslik';  -- 1 satır
--
-- ## ROLLBACK (SIRA ÖNEMLİ: önce fonksiyonlar 0122'ye döner, sonra sütun düşer; tersi canlı okumayı bozar)
--   1) 0122 dosyasındaki tani_derin_baslat, tani_derin_yaz, tani_derin_oku tanımlarını yeniden koş
--   2) alter table tani_derin_olcum drop column if exists baslik;
-- ============================================================================

alter table tani_derin_olcum add column if not exists baslik jsonb
  check (baslik is null or (jsonb_typeof(baslik) = 'object' and pg_column_size(baslik) <= 65536));

comment on column tani_derin_olcum.baslik is
  'Başlık taraması (sözcük kuralı, T0982): kendi sitenin başlığı + sınıfı, rakipler için yalnız sınıf listesi. Rakip adı/adresi YOK. 90 gün (satır ömrü). #833 · göç 0123.';

-- 0122 ile aynı; önbellek kopyası baslik'i de taşır (baslik 90 günlük satırın ömrünü paylaşır, ayrı süre yok).
create or replace function tani_derin_baslat(p_alan text, p_site text, p_ip text, p_teshis jsonb, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  a tani_ayar%rowtype;
  v_gun date := (now() at time zone 'utc')::date;
  v_ip int; v_alan int; v_top int; v_id uuid; v_r tani_derin_olcum%rowtype; v_yt boolean;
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
  perform tani_derin_youtube_temizle();   -- 30 gün: günlük iş asıl yol, trafik ek güvence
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
    v_yt := v_r.youtube is not null and v_r.youtube_silinecek > now();
    insert into tani_sayac (anahtar, gun, sayi) values ('derin_ip:' || p_ip, v_gun, 1)
      on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
    insert into tani_derin_olcum (alan, site, teshis, hiz, alici, anilma, yerel, baslik, youtube, youtube_silinecek, durum, kaynak_id, created_at)
      values (v_r.alan, v_r.site, p_teshis, v_r.hiz, v_r.alici, v_r.anilma, v_r.yerel, v_r.baslik,
              case when v_yt then v_r.youtube end, case when v_yt then v_r.youtube_silinecek end,
              'bitti', v_r.id, v_r.created_at) returning id into v_id;
    return jsonb_build_object('ok', true, 'onbellek', true, 'id', v_id);
  end if;
  if v_alan >= a.derin_alan_gunluk then return jsonb_build_object('ok', false, 'neden', 'alan'); end if;
  if v_top >= a.derin_gunluk_tavan then return jsonb_build_object('ok', false, 'neden', 'toplam'); end if;
  insert into tani_sayac (anahtar, gun, sayi) values ('derin_ip:' || p_ip, v_gun, 1), ('derin_alan:' || p_alan, v_gun, 1), ('derin_toplam', v_gun, 1)
    on conflict (anahtar, gun) do update set sayi = tani_sayac.sayi + 1;
  insert into tani_derin_olcum (alan, site, teshis) values (p_alan, p_site, p_teshis) returning id into v_id;
  return jsonb_build_object('ok', true, 'onbellek', false, 'id', v_id);
end $$;

-- 0122 ile aynı; 'baslik' kolu da yazılır (90 günlük satır ömrü; ayrı son tarih yok).
create or replace function tani_derin_yaz(p_id uuid, p_kol text, p_deger jsonb, p_durum text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_n int;
begin
  if not tani_imza_dogru('derin_yaz|' || coalesce(p_id::text,'') || '|' || coalesce(p_kol,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_kol not in ('hiz', 'alici', 'anilma', 'yerel', 'baslik', 'youtube', 'durum') or (p_durum is not null and p_durum not in ('basladi', 'bitti', 'hata'))
     or (p_kol <> 'durum' and (p_deger is null or jsonb_typeof(p_deger) <> 'object' or pg_column_size(p_deger) > 65536)) then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  update tani_derin_olcum set
    hiz    = case when p_kol = 'hiz'    then p_deger else hiz end,
    alici  = case when p_kol = 'alici'  then p_deger else alici end,
    anilma = case when p_kol = 'anilma' then p_deger else anilma end,
    yerel  = case when p_kol = 'yerel'  then p_deger else yerel end,
    baslik = case when p_kol = 'baslik' then p_deger else baslik end,
    youtube = case when p_kol = 'youtube' then p_deger else youtube end,
    youtube_silinecek = case when p_kol = 'youtube' then now() + interval '29 days' else youtube_silinecek end,
    durum  = coalesce(p_durum, durum),
    guncelleme = now()
  where id = p_id and silinecek_tarih > now();
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'neden', 'yok'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- 0122 ile aynı; 'baslik' de döner.
create or replace function tani_derin_oku(p_id uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object('id', id, 'alan', alan, 'site', site, 'durum', durum, 'teshis', teshis, 'hiz', hiz,
                            'alici', alici, 'anilma', anilma, 'yerel', yerel, 'baslik', baslik,
                            'youtube', case when youtube_silinecek > now() then youtube end,
                            'created_at', created_at, 'guncelleme', guncelleme)
    from tani_derin_olcum where id = p_id and silinecek_tarih > now();
$$;

revoke all on function tani_derin_baslat(text,text,text,jsonb,bigint,text) from public;
revoke all on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) from public;
revoke all on function tani_derin_oku(uuid) from public;
grant execute on function tani_derin_baslat(text,text,text,jsonb,bigint,text) to anon, authenticated;
grant execute on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) to anon, authenticated;
grant execute on function tani_derin_oku(uuid) to anon, authenticated;

do $$
begin
  if (select count(*) from information_schema.columns where table_name = 'tani_derin_olcum' and column_name = 'baslik') <> 1 then
    raise exception '0123: baslik sütunu yok';
  end if;
  if has_function_privilege('anon', 'tani_derin_youtube_temizle()', 'execute') then
    raise exception '0123: anon temizleme işlevini çalıştırabiliyor';
  end if;
  raise notice '0123 ✅ tani_derin_olcum.baslik · kol izni · oku döndürür · önbellek kopyası taşır (90 gün, satır ömrü)';
end $$;
