-- ============================================================================
-- 0122 — TANI DERİN ÖLÇÜM · YOUTUBE KOLU (YouTube Data API v3 kanal bakışı) · TASLAK
-- ============================================================================
-- İş kaydı: uzayzihin/recla-bilinc#833 (Final Liste System, iş 18). Yazan: api/tani-derin.js + api/_tani-youtube.js.
-- BAĞIMLILIK: 0121 (0120'nin üç RPC'si 0121'de 'yerel' ile yeniden tanımlandı; burada ÜÇÜ DE 0121 gövdesi + 'youtube'
-- ile yeniden tanımlanır). 0121 olmadan koşmaz (yerel sütunu aranır).
-- NUMARA (30 Kas ölçüldü): origin/dev ve origin/main'de en büyük 0120; 0121 bu dalda. Birleştirme anında dev'de
-- numara değişmişse dosya yeniden numaralanır.
--
-- ████ TASLAK: canlıya UYGULANMADI. Yetkili uygular (betik: Bilinc/orkestra/plan-anlik/20261130-FINAL-LISTE-SYSTEM/
-- youtube_ac.sh). Uygulanmadan önce api/tani-derin.js 'youtube' kolunu yazmaya çalışır, RPC 'girdi' der, kayıt
-- yalnız uyarı günlüğüne düşer; ölçüm ve yanıt bozulmaz (kol yalnız yanıtta ve kütükte kalır).
--
-- NE DEĞİŞİR
--   1) tani_derin_olcum.youtube jsonb (+ youtube_silinecek timestamptz): kanal bakışının türetilmiş özeti.
--   2) tani_derin_yaz: kol izni 'youtube' (yazılınca youtube_silinecek = şimdi + 29 gün).
--   3) tani_derin_oku: youtube döner; YALNIZ youtube_silinecek geçmemişse (süresi geçen kol null görünür).
--   4) tani_derin_baslat: önbellek kopyası youtube'u KAYNAĞIN süresiyle taşır (kopya süreyi uzatmaz);
--      her başlatmada süresi geçmiş youtube sütunları fırsatçı olarak null'lanır.
--   5) tani_derin_youtube_temizle(): temizleme (yalnız service_role). pg_cron kuruluysa GÜNLÜK iş olarak kendiliğinden
--      zamanlanır (aşağıdaki son blok); kurulu değilse zamanlanmaz ve youtube_ac.sh 'prova' kipi bunu hata sayar.
--
-- SAKLAMA: 30 GÜN, 90 gün DEĞİL. YouTube API Hizmet Politikası III.E.4.c: API'den alınan YouTube API Verisi
-- (kimlik dışı ölçüm ve yetkili veri dahil) 30 takvim gününden uzun saklanmaz; süre dolunca silinir ya da yenilenir.
-- Satırın geri kalanı (hiz, alici, anilma, yerel, teshis) 0120'deki 90 günde kalır; yalnız youtube sütunu kısa yaşar.
-- SON TARİH = YAZILDIĞI AN + 29 GÜN (30 değil): temizleme GÜNLÜK koşar, bu yüzden bir günlük gecikme payı bırakılır;
-- fiziksel saklama en kötü ihtimalle 29 gün + 1 gün = 30 gündür, aşmaz.
-- Düzenek (0087/0120 kalıbı + günlük zamanlayıcı): her satırda youtube_silinecek, okumada süresi geçeni döndürmeme,
-- silme sorgusu. 0087'deki «ayda bir ELLE» yolu 90 gün için yeterliydi, 30 gün için YETMEZ; bu yüzden:
--   - OKUMA: tani_derin_oku süresi geçmiş youtube'u döndürmez (anında, temizlemeden bağımsız).
--   - SİLME (günlük, kalıcı): pg_cron kuruluysa bu dosyanın son bloğu 'tani_derin_youtube_temizle' işini her gün 03:17
--     UTC'ye kurar (yeniden koşulunca aynı adla güncellenir, çoğalmaz). pg_cron yoksa (yerel test DB, kapalı eklenti)
--     zamanlama atlanır; canlıda youtube_ac.sh eklentiyi açar ve işin kurulduğunu doğrular.
--   - SİLME (fırsatçı): her tani_derin_baslat çağrısı süresi geçmiş youtube'ları null'lar (trafik varsa ek güvence).
--   - SİLME (elle): select tani_derin_youtube_temizle();  -- dönen sayı = null'lanan satır (service_role)
--   Satır 90 gün dolunca 0120'nin elle sorgusu satırı bütünüyle siler:
--     delete from tani_derin_olcum where silinecek_tarih < now();
--
-- NE SAKLANIR: yalnız türetilmiş ölçüm (kanal kimliği, abone/video sayıları, son yükleme tarihi, bulgular) ve
-- API'nin döndürdüğü kanal kimliği; ham API gövdesi, yorum, izleyici bilgisi SAKLANMAZ. Kişisel veri yok.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh → satır "0122 ✅" · davranış: supabase/tests/tani_derin_youtube_sinama.sql
--   canlı (UYGULANDIKTAN SONRA, salt okuma):
--     select column_name from information_schema.columns where table_name='tani_derin_olcum' and column_name in ('youtube','youtube_silinecek');  -- 2 satır
--     select tani_derin_youtube_temizle();   -- service_role ile; anon çağırırsa izin hatası
--     select jobname, schedule, active from cron.job where jobname = 'tani_derin_youtube_temizle';  -- 1 satır, active
--
-- ## ROLLBACK (SIRA ÖNEMLİ: önce fonksiyonlar 0121'e döner, sonra sütun düşer; tersi canlı okumayı bozar)
--   1) 0121 dosyasındaki tani_derin_baslat, tani_derin_yaz, tani_derin_oku tanımlarını yeniden koş
--   2) select cron.unschedule('tani_derin_youtube_temizle');   -- pg_cron kuruluysa
--      drop function if exists tani_derin_youtube_temizle();
--   3) drop index if exists tani_derin_olcum_youtube_silinecek_idx;
--   4) alter table tani_derin_olcum drop column if exists youtube, drop column if exists youtube_silinecek;
-- ============================================================================

alter table tani_derin_olcum add column if not exists youtube_silinecek timestamptz;  -- youtube'un son tarihi (yazılınca +29 gün)
alter table tani_derin_olcum add column if not exists youtube jsonb
  check (youtube is null or (jsonb_typeof(youtube) = 'object' and pg_column_size(youtube) <= 65536 and youtube_silinecek is not null));

create index if not exists tani_derin_olcum_youtube_silinecek_idx on tani_derin_olcum (youtube_silinecek) where youtube is not null;

comment on column tani_derin_olcum.youtube is
  'YouTube Data API v3 kanal bakışı (türetilmiş özet). En çok 30 gün (yazılınca +29 gün, günlük temizleme): youtube_silinecek geçince okunmaz, temizlemede null. YouTube API Hizmet Politikası III.E.4.c. #833 · göç 0122.';

-- Süresi geçmiş youtube sütunlarını null'lar; dönen sayı = temizlenen satır. Yalnız service_role (ve aşağıdaki başlat içinden).
create or replace function tani_derin_youtube_temizle()
returns int language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_n int;
begin
  update tani_derin_olcum set youtube = null, youtube_silinecek = null
   where youtube is not null and youtube_silinecek <= now();
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- 0121 ile aynı; önbellek kopyası youtube'u kaynağın süresiyle taşır; süresi geçmiş youtube fırsatçı temizlenir.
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
    insert into tani_derin_olcum (alan, site, teshis, hiz, alici, anilma, yerel, youtube, youtube_silinecek, durum, kaynak_id, created_at)
      values (v_r.alan, v_r.site, p_teshis, v_r.hiz, v_r.alici, v_r.anilma, v_r.yerel,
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

-- 0121 ile aynı; 'youtube' kolu da yazılır ve yazıldığı anda son tarih konur (+29 gün; 30 günü günlük temizleme tamamlar).
create or replace function tani_derin_yaz(p_id uuid, p_kol text, p_deger jsonb, p_durum text, p_zaman bigint, p_imza text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_n int;
begin
  if not tani_imza_dogru('derin_yaz|' || coalesce(p_id::text,'') || '|' || coalesce(p_kol,''), p_zaman, p_imza) then
    return jsonb_build_object('ok', false, 'neden', 'imza');
  end if;
  if p_kol not in ('hiz', 'alici', 'anilma', 'yerel', 'youtube', 'durum') or (p_durum is not null and p_durum not in ('basladi', 'bitti', 'hata'))
     or (p_kol <> 'durum' and (p_deger is null or jsonb_typeof(p_deger) <> 'object' or pg_column_size(p_deger) > 65536)) then
    return jsonb_build_object('ok', false, 'neden', 'girdi');
  end if;
  update tani_derin_olcum set
    hiz    = case when p_kol = 'hiz'    then p_deger else hiz end,
    alici  = case when p_kol = 'alici'  then p_deger else alici end,
    anilma = case when p_kol = 'anilma' then p_deger else anilma end,
    yerel  = case when p_kol = 'yerel'  then p_deger else yerel end,
    youtube = case when p_kol = 'youtube' then p_deger else youtube end,
    youtube_silinecek = case when p_kol = 'youtube' then now() + interval '29 days' else youtube_silinecek end,
    durum  = coalesce(p_durum, durum),
    guncelleme = now()
  where id = p_id and silinecek_tarih > now();
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'neden', 'yok'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- 0121 ile aynı; 'youtube' de döner (yalnız süresi geçmemişse).
create or replace function tani_derin_oku(p_id uuid)
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object('id', id, 'alan', alan, 'site', site, 'durum', durum, 'teshis', teshis, 'hiz', hiz,
                            'alici', alici, 'anilma', anilma, 'yerel', yerel,
                            'youtube', case when youtube_silinecek > now() then youtube end,
                            'created_at', created_at, 'guncelleme', guncelleme)
    from tani_derin_olcum where id = p_id and silinecek_tarih > now();
$$;

revoke all on function tani_derin_youtube_temizle() from public, anon, authenticated;
grant execute on function tani_derin_youtube_temizle() to service_role;
revoke all on function tani_derin_baslat(text,text,text,jsonb,bigint,text) from public;
revoke all on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) from public;
revoke all on function tani_derin_oku(uuid) from public;
grant execute on function tani_derin_baslat(text,text,text,jsonb,bigint,text) to anon, authenticated;
grant execute on function tani_derin_yaz(uuid,text,jsonb,text,bigint,text) to anon, authenticated;
grant execute on function tani_derin_oku(uuid) to anon, authenticated;

-- GÜNLÜK ZAMANLAYICI (30 gün sınırı için asıl yol). pg_cron kuruluysa 'tani_derin_youtube_temizle' işi her gün 03:17 UTC.
-- Aynı adla yeniden schedule işi günceller (pg_cron >= 1.3), çoğaltmaz. Eklenti yoksa sessizce atlanır: bu göç yerel test
-- DB'sinde de koşmalı; canlıda youtube_ac.sh eklentiyi açar ve cron.job'da işi doğrular.
do $$
begin
  if to_regprocedure('cron.schedule(text,text,text)') is not null then
    execute $c$select cron.schedule('tani_derin_youtube_temizle', '17 3 * * *', 'select public.tani_derin_youtube_temizle()')$c$;
    raise notice '0122: günlük temizleme işi kuruldu (cron.job tani_derin_youtube_temizle, 03:17 UTC)';
  else
    raise notice '0122: pg_cron yok — günlük temizleme zamanlanmadı (canlıda youtube_ac.sh pg_cron ister)';
  end if;
end $$;

do $$
begin
  if (select count(*) from information_schema.columns where table_name = 'tani_derin_olcum' and column_name in ('youtube', 'youtube_silinecek')) <> 2 then
    raise exception '0122: youtube / youtube_silinecek sütunu yok';
  end if;
  if has_function_privilege('anon', 'tani_derin_youtube_temizle()', 'execute') then
    raise exception '0122: anon temizleme işlevini çalıştırabiliyor';
  end if;
  raise notice '0122 ✅ tani_derin_olcum.youtube · kol izni · oku döndürür · en çok 30 gün (+29 gün son tarih, günlük temizleme, okumada süre)';
end $$;
