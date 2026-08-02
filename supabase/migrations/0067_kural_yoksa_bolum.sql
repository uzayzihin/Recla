-- ============================================================================
-- 0067 — KAPISI OLMAYAN MOTOR İÇİN DÜRÜST GERİ DÜŞÜŞ
-- ============================================================================
-- BULUNUŞ (0066 canlıya uygulandıktan hemen sonra, tek sorguyla):
--   select engine||'='||kural from motor_listesi();
--   → business=101 · outreach=39 · offer=26 · list=11 · prototype=9
--     frame=7 · legal=7 · call=2 · meta=2 · swarm=1 · **marketing=0**
--
-- `strategic-marketing` motorunda SIFIR kapı çıktı. Sebep uydurma değil,
-- ölçülebilir: o motor metninde ⛔ / "KAPI" / "geçilmez" işaretleri yok —
-- bölümleri numaralı prosedür olarak yazılmış (§0 taban metrikler, §1 teşhis…).
-- Yükleyicinin tür sınıflandırması bu yüzden hepsini 'procedure' saydı.
--
-- SONUÇ: kullanıcı "Strategic Marketing → Kurallar" dediğinde BOŞ ekran
-- görecekti. En kötü seçenek buydu: ürün "kuralları görürsün" diyor,
-- kural göstermiyor.
--
-- ⚠️ YANLIŞ ÇÖZÜM: prosedürleri 'gate' diye etiketlemek. O zaman kapı
--    olmayan şey kapı gibi görünürdü — sessiz yalan.
-- ✅ DOĞRU ÇÖZÜM: geri düşüş + TÜR ETİKETİ. Kapı varsa kapı gösterilir;
--    yoksa motorun numaralı bölümleri gösterilir ve `tur` sütunu bunu
--    açıkça söyler. Arayüz iki durumu farklı yazar.
-- ============================================================================

drop function if exists motor_kurallari(text);

create or replace function motor_kurallari(p_engine text default null)
returns table (engine text, section text, heading text, ozet text, tur text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with kapilar as (
    select c.engine, c.section, c.heading, c.body, 'kapı'::text as tur
      from skill_chunks c
     where c.version_id = skill_aktif_surum()
       and c.kind = 'gate'
       and (p_engine is null or c.engine = p_engine)
  ),
  -- kapısı OLMAYAN motorlar: numaralı üst bölümleri getir
  kapisiz as (
    select distinct c.engine
      from skill_chunks c
     where c.version_id = skill_aktif_surum()
       and (p_engine is null or c.engine = p_engine)
       and c.engine not in (select k.engine from kapilar k)
  ),
  bolumler as (
    select c.engine, c.section, c.heading, c.body, 'bölüm'::text as tur
      from skill_chunks c
      join kapisiz z on z.engine = c.engine
     where c.version_id = skill_aktif_surum()
       and c.step is not null                       -- numarası olan üst bölüm
       and c.step !~ '\.'                            -- alt bölüm değil (§1.3 gibi değil)
       and length(c.body) > 200                      -- başlık-altı boş parçaları alma
  )
  select t.engine, t.section, t.heading,
         left(btrim(regexp_replace(regexp_replace(t.body,'\s+',' ','g'),'^[#>*\-\s]+','','')), 240) as ozet,
         t.tur
    from (select * from kapilar union all select * from bolumler) t
   order by t.engine, t.section
   limit 220;
$$;

comment on function motor_kurallari(text) is
  '0066 açtı · 0067 geri düşüş ekledi. Kapısı olan motor KAPILARINI gösterir;
   kapısı olmayan motor numaralı BÖLÜMLERİNİ gösterir ve `tur` sütunu hangisi
   olduğunu söyler. Prosedürü kapı diye etiketlemek yasak — sessiz yalan olur.';

revoke all on function motor_kurallari(text) from public;
grant execute on function motor_kurallari(text) to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — marketing artık boş dönmüyor, ama kapı da demiyor
-- ---------------------------------------------------------------------------
do $$
declare n int; t text; k int;
begin
  if skill_aktif_surum() is null then
    raise notice '0067 ⚠ aktif motor yok'; return;
  end if;

  select count(*) into n from motor_kurallari('marketing');
  if n = 0 then raise exception '0067 BAŞARISIZ — marketing hâlâ boş'; end if;

  select tur into t from motor_kurallari('marketing') limit 1;
  if t <> 'bölüm' then
    raise exception '0067 BAŞARISIZ — marketing kapısı yokken tür "%s" döndü', t;
  end if;

  select count(*) into k from motor_kurallari('business') where tur = 'kapı';
  if k = 0 then raise exception '0067 BAŞARISIZ — business kapıları kayboldu'; end if;

  select max(length(ozet)) into n from motor_kurallari(null);
  if n > 240 then raise exception '0067 BAŞARISIZ — özet 240 karakteri aştı'; end if;

  raise notice '0067 ✅ marketing % bölüm · business % kapı · tür etiketi çalışıyor',
    (select count(*) from motor_kurallari('marketing')), k;
end $$;
