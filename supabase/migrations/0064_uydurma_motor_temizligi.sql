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
do $$
declare n_business int; n_toplam int; n_kapi int; n_motor int;
begin
  select count(*) into n_business from skill_chunks where engine = 'business';
  if n_business > 0 then
    raise exception '0064 BAŞARISIZ — hâlâ % adet business parçası var', n_business;
  end if;

  select count(*), count(*) filter (where kind = 'gate'), count(distinct engine)
    into n_toplam, n_kapi, n_motor
    from skill_chunks where version_id = skill_aktif_surum();

  if n_toplam = 0 then
    raise exception '0064 BAŞARISIZ — aktif beyin boşaldı';
  end if;

  -- iki gerçek motor da hâlâ SORGULANABİLİYOR mu? (silme yan hasar yapmadı mı)
  if (select count(*) from skill_kapi('offer','3.9')) = 0 then
    raise exception '0064 BAŞARISIZ — ai-automation kapısı sorgulanamıyor';
  end if;
  if (select count(*) from skill_chunks
       where version_id = skill_aktif_surum() and engine = 'marketing') = 0 then
    raise exception '0064 BAŞARISIZ — strategic-marketing parçaları kayboldu';
  end if;

  raise notice '0064 ✅ business=0 · aktif beyin: % parça · % kapı · % motor dalı',
    n_toplam, n_kapi, n_motor;
end $$;
