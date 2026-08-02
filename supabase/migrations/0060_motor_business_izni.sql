-- ============================================================================
-- 0060 — MOTOR LİSTESİNE 'business' EKLENİR
-- ============================================================================
-- BULUNUŞ (canlı koşum, 2026-08-02):
--   `0045` `skill_chunks.engine` sütununa kapalı bir liste koydu:
--     offer · list · outreach · call · delivery · measure · frame ·
--     prototype · swarm · legal · meta
--   İkinci motor (`business-mastery-core`) yüklenmek istendiğinde:
--     ERROR: new row for relation "skill_chunks" violates check constraint
--            "skill_chunks_engine_check"
--   Yükleme tamamen geri alındı, eski sürüm aktif kaldı — kısıt görevini yaptı.
--
-- NEDEN LİSTEYİ AÇIP SERBEST BIRAKMIYORUZ:
--   Kapalı liste yazım hatasını yakalar ('outreach' yerine 'outrech' yazılırsa
--   satır reddedilir). Serbest metin olsaydı hatalı motor adı sessizce girer,
--   `skill_kapilar('outreach')` o parçayı hiç görmezdi. **Sessiz kayıp,
--   gürültülü hatadan beterdir.** Liste kapalı kalır, sadece genişler.
--
-- YENİ DEĞER:
--   'business' — işletme yönetimi motoru: sayılar, kısıt, fiyat-marj, nakit,
--   müzakere, sistem, delege, karar. Satış motorlarının ALTINDA durur:
--   onlar "ne satacağını", bu "işin ayakta kalıp kalmadığını" söyler.
-- ============================================================================

alter table skill_chunks drop constraint if exists skill_chunks_engine_check;

alter table skill_chunks add constraint skill_chunks_engine_check
  check (engine in (
    'offer','list','outreach','call','delivery','measure',
    'frame','prototype','swarm','legal','meta',
    'business'                                   -- 0060: işletme yönetimi motoru
  ));

comment on column skill_chunks.engine is
  '0045 açtı, 0060 genişletti. KAPALI LİSTE — bilerek. Yeni motor eklerken
   bu kısıt da genişletilir; serbest metne çevrilmez, çünkü yazım hatası
   sessizce kaybolan kural üretir.';


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — hem yeni değer kabul ediliyor hem hatalı değer hâlâ reddediliyor
-- ---------------------------------------------------------------------------
do $$
declare v uuid; reddedildi boolean := false;
begin
  insert into skill_versions (version, source_sha256, doc_count, chunk_count,
                              evidence_count, status, notes)
  values ('__0060_dogrulama__', repeat('0',64), 0, 0, 0, 'staged', '0060 testi')
  on conflict (version) do update set status = 'staged'
  returning id into v;

  -- (a) 'business' kabul edilmeli
  insert into skill_chunks (version_id, doc, section, heading, body, kind,
                            engine, evidence_count, token_estimate, sha256)
  values (v, 't.md', '§0', 'test', 'gövde', 'text', 'business', 0, 1, repeat('a',64));

  -- (b) uydurma motor adı REDDEDİLMELİ — kısıt hâlâ görevde mi?
  begin
    insert into skill_chunks (version_id, doc, section, heading, body, kind,
                              engine, evidence_count, token_estimate, sha256)
    values (v, 't.md', '§0', 'test', 'gövde', 'text', 'uydurma_motor', 0, 1, repeat('b',64));
  exception when check_violation then reddedildi := true;
  end;

  if not reddedildi then
    raise exception '0060 DOĞRULAMA BAŞARISIZ — kapalı liste artık hiçbir şeyi reddetmiyor';
  end if;

  delete from skill_chunks where version_id = v;
  delete from skill_versions where id = v;
  raise notice '0060 ✅ doğrulandı — ''business'' kabul ediliyor, uydurma ad hâlâ reddediliyor.';
end $$;
