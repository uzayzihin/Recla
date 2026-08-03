-- ============================================================================
-- 0064 — UYDURMA MOTOR TEMİZLİĞİ
-- ============================================================================
-- NEDEN: `0061` ve `0063` ile yüklenen `business` motoru The Real World'ün
-- Business Mastery kampüsünden ÖĞRENİLMEMİŞTİ — sıfırdan yazılmıştı.
-- İçindeki matematik doğruydu (başabaş = SG/KP aritmetiktir) ama
-- KAYNAĞA DAYALI DEĞİLDİ. Kullanıcının talimatı açık:
--   "uydurduğun business mastery skillinin tüm kalıntılarını da sil,
--    sonradan The Real World'den edindiğimiz Strategic Marketing ya da
--    AI-Automation skiline karışmasın senin uydurmaların"
--
-- Bu doğru bir karar. İki gerçek motor ile bir uydurma motoru aynı tabloda
-- durursa, `skill_ara(null, ...)` çağrıldığında hangi cevabın kaynağa
-- dayandığı ayırt edilemez. Karışım, yalanı doğrunun içine saklar.
--
-- BU MIGRATION SADECE SİLER. Beyni yeniden yüklemez — çünkü `business`
-- parçaları çıkınca aktif sürümde tam olarak iki gerçek motor kalır:
--   · ai-automation-core   (TRW AI Automation · 133 ders transkripti · 1.251 [KANIT])
--   · strategic-marketing  (TRW Strategic Marketing)
--
-- ⚠️ `0060`'ın CHECK kısıtı ('business' izni) BİLEREK BIRAKILIYOR.
--    Business Mastery kampüsünden GERÇEKTEN öğrenilmiş motor geldiğinde
--    aynı motor adı kullanılacak. Boş izin zararsızdır — dolu yalan zararlıdır.
-- ============================================================================

-- ── SİLMEDEN ÖNCE FOTOĞRAF ÇEK ────────────────────────────────────────────
-- Doğrulama bloğu "marketing duruyor mu" diye soramaz: marketing parçaları
-- migration zincirinden GELMEZ (ayrı yükleme adımıyla gelir). Taze kurulumda
-- hiç yoktur ve "kayboldu" iddiası yanlış tetiklenir.
-- Doğru soru: **ben mi sildim?** Onun için önce/sonra karşılaştırılır.
-- ⚠️ `on commit drop` KULLANILMAZ: psql her ifadeyi kendi transaction'ında
--    çalıştırır, tablo doğrulama bloğuna kalmadan yok olur. Sonda elle düşürülür.
drop table if exists _0064_once;
create temporary table _0064_once as
select
  (select count(*) from skill_chunks where engine = 'marketing')::int as marketing,
  (select count(*) from skill_chunks where engine <> 'business')::int as business_disi;

delete from skill_chunks  where engine = 'business';
delete from skill_versions where version ilike '%business-mastery%';

-- sürüm sayaçları artık yanlış — parça sayısı düştü, kayıt düzeltilir
update skill_versions v
   set chunk_count    = (select count(*) from skill_chunks c where c.version_id = v.id),
       evidence_count = (select coalesce(sum(c.evidence_count),0) from skill_chunks c where c.version_id = v.id),
       notes          = coalesce(notes,'') || ' | 0064: uydurma business motoru silindi'
 where v.status = 'active';


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — uydurma motordan eser kaldı mı, gerçek motorlar ayakta mı?
-- ---------------------------------------------------------------------------
-- ⚠️ 2026-08-03 DÜZELTMESİ — bu blok TAZE KURULUMDA patlıyordu.
--    Eski hâli "marketing parçaları duruyor mu" diye koşulsuz soruyordu. Ama
--    motor parçaları migration zincirinden GELMEZ; ayrı bir yükleme adımıyla
--    gelir. Sıfırdan kurulan bir veritabanında `skill_chunks` boştur, dolayısıyla
--    "kayboldu" iddiası yanlış olarak tetikleniyor ve TÜM zincir duruyordu.
--    (`supabase/tests/calistir.sh` bu yüzden temiz makinede asla yeşile dönmüyordu.)
--
--    Doğru soru "marketing var mı" değil, **"ben mi sildim"**. Bu migration'ın
--    işi business parçalarını silmek ve DİĞERLERİNE ZARAR VERMEMEK. Silinecek
--    başka bir şey yoksa iddia edilecek bir şey de yoktur.
--
--    Bu yüzden ölçüm silmeden ÖNCE alınır, sonrasıyla karşılaştırılır.
do $$
declare
  n_business int; n_toplam int; n_kapi int; n_motor int;
  once_marketing int; once_bd int; simdi_marketing int; simdi_bd int;
begin
  select marketing, business_disi into once_marketing, once_bd from _0064_once;
  select count(*) filter (where engine = 'marketing'),
         count(*) filter (where engine <> 'business')
    into simdi_marketing, simdi_bd
    from skill_chunks;

  -- (1) uydurma motordan eser kalmamalı
  select count(*) into n_business from skill_chunks where engine = 'business';
  if n_business > 0 then
    raise exception '0064 BAŞARISIZ — hâlâ % adet business parçası var', n_business;
  end if;

  -- (2) ⭐ ASIL İDDİA: business DIŞINDAKİ hiçbir parçaya dokunulmamalı.
  --     "marketing var mı" değil — "ben mi eksilttim". Taze kurulumda ikisi de
  --     0'dır ve iddia yine geçerlidir (0 = 0).
  if simdi_bd <> once_bd then
    raise exception '0064 BAŞARISIZ — yan hasar: business dışı parça % iken % oldu', once_bd, simdi_bd;
  end if;
  if simdi_marketing <> once_marketing then
    raise exception '0064 BAŞARISIZ — strategic-marketing parçası % iken % oldu', once_marketing, simdi_marketing;
  end if;

  -- (3) aktif beyin hâlâ SORGULANABİLİYOR mu? (yalnız yüklüyse anlamlı)
  if skill_aktif_surum() is not null then
    select count(*), count(*) filter (where kind = 'gate'), count(distinct engine)
      into n_toplam, n_kapi, n_motor
      from skill_chunks where version_id = skill_aktif_surum();
    if n_toplam > 0 and (select count(*) from skill_kapi('offer','3.9')) = 0 then
      raise exception '0064 BAŞARISIZ — ai-automation kapısı sorgulanamıyor';
    end if;
  end if;

  raise notice '0064 ✅ business=0 · yan hasar yok (business dışı % parça, marketing %) · aktif beyin: % parça / % kapı / % motor',
    simdi_bd, simdi_marketing, coalesce(n_toplam,0), coalesce(n_kapi,0), coalesce(n_motor,0);
end $$;

drop table if exists _0064_once;
