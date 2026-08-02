-- ============================================================================
-- 0057 — MOTORUN ÇALIŞMA ANI SORGUSU
-- ============================================================================
-- `0045` tabloları açtı, `skill-yukle.mjs` doldurdu. Eksik olan son halka:
-- Recla'nın karar anında motora SORABİLMESİ.
--
-- Bugün Edge Function'daki kurallar koda gömülü. Gömülü kural değişince
-- yeniden deploy gerekiyor ve kural ile motor birbirinden ayrı düşüyor.
-- Bu fonksiyonlardan sonra: motor değişir → ürünün davranışı değişir.
--
-- ÜÇ SORU, ÜÇ FONKSİYON:
--   skill_kapi(motor, adim)   → "§3.9 kapısı ne diyor?"      (tek parça)
--   skill_ara(motor, sorgu)   → "outreach'te takip kuralı?"  (arama)
--   skill_kapilar(motor)      → "bu motorda hangi kapılar var?" (liste)
--
-- Hepsi AKTİF sürümden okur. Eski sürümler durur ama okunmaz.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- yardımcı: şu an aktif sürüm hangisi
-- ---------------------------------------------------------------------------
create or replace function skill_aktif_surum()
returns uuid
language sql stable
set search_path = public, pg_catalog
as $$ select id from skill_versions where status = 'active' limit 1 $$;

comment on function skill_aktif_surum() is
  '0057: aynı anda tek aktif sürüm (skill_versions_single_active kısmi indeksi
   bunu zorlar). Sürüm değiştirmek = tek UPDATE, deploy yok.';


-- ---------------------------------------------------------------------------
-- 1) skill_kapi — belirli bir adımın kuralını getir
-- ---------------------------------------------------------------------------
create or replace function skill_kapi(p_engine text, p_step text)
returns table (section text, heading text, body text, kind text, step text, evidence_count int)
language sql stable
set search_path = public, pg_catalog
as $$
  select c.section, c.heading, c.body, c.kind, c.step, c.evidence_count
    from skill_chunks c
   where c.version_id = skill_aktif_surum()
     and c.engine = p_engine
     and (c.step = p_step or c.section = '§' || p_step)
   order by (c.kind = 'gate') desc, c.evidence_count desc
   limit 3;
$$;

comment on function skill_kapi(text, text) is
  '0057: "bana offer motorunun 3.9 adımını ver". Kapı varsa önce o gelir.
   Edge Function karar anında bunu çağırır, gömülü metin kullanmaz.';


-- ---------------------------------------------------------------------------
-- 2) skill_ara — serbest metin arama (tsv + benzerlik)
-- ---------------------------------------------------------------------------
create or replace function skill_ara(p_engine text, p_sorgu text, p_limit int default 5)
returns table (section text, heading text, body text, kind text, skor real)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare v_cfg regconfig;
begin
  -- 'turkish' konfigürasyonu varsa onu kullan, yoksa 'simple'
  select case when exists (select 1 from pg_ts_config where cfgname = 'turkish')
              then 'turkish'::regconfig else 'simple'::regconfig end into v_cfg;

  return query
    select c.section, c.heading, c.body, c.kind,
           -- ⚠️ ::real ŞART: ts_rank real döner, +0.5 onu double'a yükseltir
           -- ve fonksiyonun dönüş tipiyle çakışır. Canlı koşumda yakalandı.
           (ts_rank(c.tsv, websearch_to_tsquery(v_cfg, p_sorgu))
             + case when c.kind = 'gate' then 0.5 else 0 end)::real as skor
      from skill_chunks c
     where c.version_id = skill_aktif_surum()
       and (p_engine is null or c.engine = p_engine)
       and c.tsv @@ websearch_to_tsquery(v_cfg, p_sorgu)
     order by skor desc
     limit greatest(1, least(p_limit, 20));
end $$;

comment on function skill_ara(text, text, int) is
  '0057: "outreach motorunda takip uzunluğu kuralı ne?" — kapılar
   yapay olarak +0.5 puan alır, çünkü kapı kaçırmak kural kaçırmaktan beterdir.';


-- ---------------------------------------------------------------------------
-- 3) skill_kapilar — bir motorun bütün kapıları
-- ---------------------------------------------------------------------------
create or replace function skill_kapilar(p_engine text default null)
returns table (engine text, section text, heading text, body text)
language sql stable
set search_path = public, pg_catalog
as $$
  select c.engine, c.section, c.heading, c.body
    from skill_chunks c
   where c.version_id = skill_aktif_surum()
     and c.kind = 'gate'
     and (p_engine is null or c.engine = p_engine)
   order by c.engine, c.section;
$$;

comment on function skill_kapilar(text) is
  '0057: gönderim öncesi "hangi kapılardan geçmem gerekiyor" listesi.
   send_allowed() teknik kapıları tutar; bu, MOTORUN kapılarını verir.';


-- ---------------------------------------------------------------------------
-- 4) Erişim — yalnızca service_role. Motor müşteriye açılmaz.
-- ---------------------------------------------------------------------------
revoke all on function skill_aktif_surum()              from public, anon, authenticated;
revoke all on function skill_kapi(text, text)           from public, anon, authenticated;
revoke all on function skill_ara(text, text, int)       from public, anon, authenticated;
revoke all on function skill_kapilar(text)              from public, anon, authenticated;
grant execute on function skill_aktif_surum()           to service_role;
grant execute on function skill_kapi(text, text)        to service_role;
grant execute on function skill_ara(text, text, int)    to service_role;
grant execute on function skill_kapilar(text)           to service_role;


-- ---------------------------------------------------------------------------
-- 5) DOĞRULAMA — motor gerçekten sorgulanabiliyor mu?
-- ---------------------------------------------------------------------------
do $$
declare v_surum uuid; n int; r record;
begin
  v_surum := skill_aktif_surum();
  if v_surum is null then
    raise notice '0057 ⚠ aktif skill sürümü YOK — skill-yukle.mjs çalıştırılmamış. '
                 'Fonksiyonlar kuruldu ama boş dönecek.';
    return;
  end if;

  select count(*) into n from skill_chunks where version_id = v_surum;
  if n = 0 then raise exception '0057 DOĞRULAMA BAŞARISIZ — aktif sürümde parça yok'; end if;

  -- (a) belirli bir kapı gelebiliyor mu?
  select count(*) into n from skill_kapi('offer', '3.9');
  if n = 0 then raise exception '0057 DOĞRULAMA BAŞARISIZ — §3.9 kapısı getirilemedi'; end if;

  -- (b) arama çalışıyor mu?
  select count(*) into n from skill_ara('outreach', 'takip', 5);
  if n = 0 then raise exception '0057 DOĞRULAMA BAŞARISIZ — arama sonuç döndürmedi'; end if;

  -- (c) kapı listesi doluyor mu?
  select count(*) into n from skill_kapilar(null);
  if n < 5 then raise exception '0057 DOĞRULAMA BAŞARISIZ — kapı listesi çok kısa (%)', n; end if;

  raise notice '0057 ✅ doğrulandı — motor veritabanından sorgulanıyor: % parça, % kapı.',
    (select count(*) from skill_chunks where version_id = v_surum),
    (select count(*) from skill_chunks where version_id = v_surum and kind='gate');
end $$;
