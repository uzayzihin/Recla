-- ============================================================================
-- 0066 — MOTORUN KURALLARI KULLANICIYA GÖRÜNÜR OLUR
-- ============================================================================
-- NEDEN: `0057` motor sorgusunu açtı ama yalnızca `service_role`'a. Yani
-- kurallar veritabanında duruyor, Reader Claud okuyor — ama KULLANICI
-- göremiyor. Onaylanan prototipteki "ROBOTUN BEYNİ" bölümünün karşılığı
-- üründe yoktu: kullanıcı hangi kuralın aktif olduğunu göremiyordu.
--
-- Ürünün tek ayırt edici cümlesi şu: "robot senin kurallarınla çalışır."
-- Kural görünmüyorsa bu cümle bir iddia olarak kalır. Görünürse kanıt olur.
--
-- NE AÇILIYOR: yalnızca AKTİF sürümün `kind='gate'` parçaları, kısaltılmış
-- gövdeyle. Prosedür, örnek ve tam metin AÇILMIYOR — motorun tamamı ürünün
-- fikrî varlığıdır, kapılar ise kullanıcının görmesi GEREKEN şeydir.
--
-- ⚠️ GÜVENLİK: fonksiyon `security definer` ama hiçbir parametre SQL'e
--    gömülmüyor — `p_engine` yalnız eşitlik karşılaştırmasında kullanılıyor.
--    Dönen alanlar sabit; `doc`, `sha256`, `token_estimate` gibi iç alanlar
--    dışarı verilmiyor.
-- ============================================================================

create or replace function motor_kurallari(p_engine text default null)
returns table (engine text, section text, heading text, ozet text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select c.engine,
         c.section,
         c.heading,
         -- gövde kısaltılır: ilk anlamlı satır + en fazla 240 karakter.
         -- Amaç kuralı GÖSTERMEK, motoru dışa aktarmak değil.
         left(
           btrim(
             regexp_replace(
               regexp_replace(c.body, '\s+', ' ', 'g'),   -- satır sonlarını sadeleştir
               '^[#>*\-\s]+', '', ''                       -- baştaki markdown işaretleri
             )
           ), 240
         ) as ozet
    from skill_chunks c
   where c.version_id = skill_aktif_surum()
     and c.kind = 'gate'
     and (p_engine is null or c.engine = p_engine)
   order by c.engine, c.section
   limit 200;
$$;

comment on function motor_kurallari(text) is
  '0066: kullanıcıya GÖRÜNEN kural listesi. Yalnız aktif sürümün kapıları,
   gövde 240 karaktere kısaltılmış. Prosedür ve örnekler AÇILMAZ — onlar
   ürünün fikrî varlığı. Kapılar açılır çünkü "robot senin kurallarınla
   çalışır" cümlesinin kanıtı onlardır.';

revoke all on function motor_kurallari(text) from public;
grant execute on function motor_kurallari(text) to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- Motor listesi — hangi motorlar var, kaç kuralı var
-- ---------------------------------------------------------------------------
create or replace function motor_listesi()
returns table (engine text, kural int, parca int)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select c.engine,
         count(*) filter (where c.kind = 'gate')::int as kural,
         count(*)::int as parca
    from skill_chunks c
   where c.version_id = skill_aktif_surum()
   group by c.engine
   order by count(*) filter (where c.kind = 'gate') desc, c.engine;
$$;

comment on function motor_listesi() is
  '0066: hangi motor dalları yüklü ve her birinde kaç kapı var.
   Ürün ekranında "4 kural aktif · 1 kapı" satırının kaynağı.';

revoke all on function motor_listesi() from public;
grant execute on function motor_listesi() to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA
-- ---------------------------------------------------------------------------
do $$
declare n int; m int; ornek text;
begin
  if skill_aktif_surum() is null then
    raise notice '0066 ⚠ aktif motor sürümü yok — fonksiyonlar kuruldu, boş dönecek.';
    return;
  end if;

  select count(*) into n from motor_kurallari(null);
  if n = 0 then raise exception '0066 BAŞARISIZ — hiç kural dönmedi'; end if;

  select count(*) into m from motor_listesi();
  if m = 0 then raise exception '0066 BAŞARISIZ — motor listesi boş'; end if;

  -- özet gerçekten kısaltılmış mı (motorun tamamı sızmıyor mu)
  select max(length(ozet)) into n from motor_kurallari(null);
  if n > 240 then raise exception '0066 BAŞARISIZ — özet 240 karakteri aştı: %', n; end if;

  select heading into ornek from motor_kurallari('offer') limit 1;
  raise notice '0066 ✅ % motor dalı · kurallar görünür · örnek: %', m, coalesce(ornek,'(offer kapısı yok)');
end $$;
