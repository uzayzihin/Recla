-- ============================================================================
-- 0062 — MOTOR LİSTESİNE 'marketing' EKLENİR
-- ============================================================================
-- NEDEN: Recla'nın beyni üç motordan oluşacak. Kullanıcı Recla'ya girdiği an
-- üçüne birden sahip olur — "neden seni dinleyeyim" sorusunun cevabı budur:
--
--   ai-automation-core   → NE satacağını ve NASIL ulaşacağını söyler
--   business-mastery-core→ İŞİN ayakta kalıp kalmadığını söyler
--   strategic-marketing  → KİME, HANGİ SÖZLE seslenileceğini söyler   ← 0062
--
-- `0060` 'business' eklemişti; bu da 'marketing' ekler. Liste yine KAPALI
-- kalır — yazım hatası sessizce kaybolan kural üretir, gürültülü hata üretmez.
-- ============================================================================

alter table skill_chunks drop constraint if exists skill_chunks_engine_check;

alter table skill_chunks add constraint skill_chunks_engine_check
  check (engine in (
    'offer','list','outreach','call','delivery','measure',
    'frame','prototype','swarm','legal','meta',
    'business',                                  -- 0060: işletme yönetimi
    'marketing'                                  -- 0062: pazarlama stratejisi
  ));

comment on column skill_chunks.engine is
  '0045 açtı · 0060 business ekledi · 0062 marketing ekledi. KAPALI LİSTE —
   bilerek. Yeni motor eklenirken bu kısıt da genişletilir.';


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — yeni değer kabul, uydurma değer hâlâ ret
-- ---------------------------------------------------------------------------
do $$
declare v uuid; reddedildi boolean := false;
begin
  insert into skill_versions (version, source_sha256, doc_count, chunk_count,
                              evidence_count, status, notes)
  values ('__0062_dogrulama__', repeat('0',64), 0, 0, 0, 'staged', '0062 testi')
  on conflict (version) do update set status = 'staged'
  returning id into v;

  insert into skill_chunks (version_id, doc, section, heading, body, kind,
                            engine, evidence_count, token_estimate, sha256)
  values (v, 't.md', '§0', 'test', 'gövde', 'text', 'marketing', 0, 1, repeat('c',64));

  begin
    insert into skill_chunks (version_id, doc, section, heading, body, kind,
                              engine, evidence_count, token_estimate, sha256)
    values (v, 't.md', '§0', 'test', 'gövde', 'text', 'uydurma2', 0, 1, repeat('d',64));
  exception when check_violation then reddedildi := true;
  end;

  if not reddedildi then
    raise exception '0062 DOĞRULAMA BAŞARISIZ — kapalı liste artık hiçbir şeyi reddetmiyor';
  end if;

  delete from skill_chunks where version_id = v;
  delete from skill_versions where id = v;
  raise notice '0062 ✅ doğrulandı — ''marketing'' kabul, uydurma ad ret.';
end $$;
