-- ============================================================================
-- 0076 (ÖNERİ) · PANELDE MOTOR METNİ: "ders" → "kaynak izi" dili
-- ============================================================================
-- DURUM: ÖNERİ. UYGULANMADI. Bu dosya bilerek `supabase/migrations/` DIŞINDA
--   duruyor: `uygula.sh` ve `tests/calistir.sh` migrations/ klasörünü tarar,
--   buradaki dosyayı görmez. Canlı veritabanına dokunmaz.
--   Uygulamak için (kullanıcı "evet" dedikten sonra): dosyayı
--   `supabase/migrations/0076_motor_kurallari_kaynak_izi.sql` adına TAŞI,
--   önce `tests/calistir.sh`, sonra `uygula.sh` (prova → --canli).
--
-- KARAR: kullanıcı 23 Eyl 2026: recla.app'te "ders" tabiri yerine mekanizmanın
--   adı: kaynak izi · Source Trail (Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md).
--
-- ÖLÇÜM (neden gerekli): panelde "Bu robotun kurallarını gör" düğmesi
--   `motor_kurallari()` (0067) çıktısını basar: `heading` + `ozet` (gövdenin ilk
--   240 karakteri). Bu metinler skill_chunks'tan birebir gelir. Yerel PG16'da
--   shim + 61 migration koşturulup panel filtresiyle (app/index.html
--   RC_MOTOR_ESLEME) sayıldı: 220 satırda 'ders' 47 (2'si fiil: "evet derse"),
--   'kurs' 18, yasak ad 1 ("kampüsü"). Canlı veritabanı OKUNMADI (izin yok);
--   canlıdaki aktif sürüm farklıysa sayı farklı olur.
--
-- NE YAPAR: yalnız GÖRÜNTÜ katmanı. `motor_kurallari()` heading ve özeti
--   `motor_metni_kaynak_izi()` süzgecinden geçirerek döndürür.
-- NE YAPMAZ: skill_chunks'a YAZMAZ. Modelin okuduğu kapılar (`skill_kapilar`,
--   `skill_ara`, claude-proxy motor-kopru.ts) değişmez; motorun kaynağı
--   (skill paketi + skill-yukle.mjs) ayrı iştir.
--
-- DİL KURALI (Recla/CLAUDE.md §1): `\b` yok. Sınır, Türkçe harf sınıfıyla:
--   önünde harf yok, arkasında harf yok. Biçim tablosu gövde + ek listesinden
--   üretildi (üretici: scratchpad terim-app/uret_sql.py), elle yazılmadı.
--   Fiil okunuşu olan biçimler BİLEREK YOK: derse · dersen · dersem · dersek ·
--   derseniz · dersiniz ("evet derse") · kursa · kursak · kursam ("sistemi
--   kursa"). 'dersin' / 'kursun' yalnız arkasında boşluk + harf varsa (tamlayan:
--   "dersin verdiği") çevrilir; "ne dersin?" dokunulmaz.
--
-- GERİ ALMA: 0067'deki `motor_kurallari` tanımını yeniden çalıştır; süzgeç
--   fonksiyonu zararsız kalır (drop function motor_metni_kaynak_izi(text)).
-- ============================================================================

create or replace function motor_metni_kaynak_izi(t text)
returns text
language plpgsql
immutable
set search_path = public, pg_catalog
as $$
declare
  harf constant text := '[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]';
  sinir constant text := '(^|[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])';
  ifade  constant text[] := array[array['ders: ','kaynak izi: '],
      array['Ders: ','Kaynak izi: '],
      array['DERS: ','KAYNAK İZİ: '],
      array['kaynak ders','kaynak izi'],
      array['Kaynak ders','Kaynak izi'],
      array['KAYNAK DERS','KAYNAK İZİ'],
      array['kursa ait','kaynağa ait'],
      array['Kursa ait','Kaynağa ait'],
      array['KURSA AİT','KAYNAĞA AİT'],
      array['kursa göre','kaynağa göre'],
      array['Kursa göre','Kaynağa göre'],
      array['KURSA GÖRE','KAYNAĞA GÖRE']];
  kelime constant text[] := array[array['ders','kaynak'],
      array['Ders','Kaynak'],
      array['DERS','KAYNAK'],
      array['dersi','kaynağı'],
      array['Dersi','Kaynağı'],
      array['DERSİ','KAYNAĞI'],
      array['dersine','kaynağına'],
      array['Dersine','Kaynağına'],
      array['DERSİNE','KAYNAĞINA'],
      array['dersini','kaynağını'],
      array['Dersini','Kaynağını'],
      array['DERSİNİ','KAYNAĞINI'],
      array['dersinde','kaynağında'],
      array['Dersinde','Kaynağında'],
      array['DERSİNDE','KAYNAĞINDA'],
      array['dersindeki','kaynağındaki'],
      array['Dersindeki','Kaynağındaki'],
      array['DERSİNDEKİ','KAYNAĞINDAKİ'],
      array['dersinden','kaynağından'],
      array['Dersinden','Kaynağından'],
      array['DERSİNDEN','KAYNAĞINDAN'],
      array['dersinin','kaynağının'],
      array['Dersinin','Kaynağının'],
      array['DERSİNİN','KAYNAĞININ'],
      array['dersidir','kaynağıdır'],
      array['Dersidir','Kaynağıdır'],
      array['DERSİDİR','KAYNAĞIDIR'],
      array['derste','kaynakta'],
      array['Derste','Kaynakta'],
      array['DERSTE','KAYNAKTA'],
      array['dersteki','kaynaktaki'],
      array['Dersteki','Kaynaktaki'],
      array['DERSTEKİ','KAYNAKTAKİ'],
      array['dersten','kaynaktan'],
      array['Dersten','Kaynaktan'],
      array['DERSTEN','KAYNAKTAN'],
      array['dersler','kaynaklar'],
      array['Dersler','Kaynaklar'],
      array['DERSLER','KAYNAKLAR'],
      array['dersleri','kaynakları'],
      array['Dersleri','Kaynakları'],
      array['DERSLERİ','KAYNAKLARI'],
      array['derslerin','kaynakların'],
      array['Derslerin','Kaynakların'],
      array['DERSLERİN','KAYNAKLARIN'],
      array['derslerde','kaynaklarda'],
      array['Derslerde','Kaynaklarda'],
      array['DERSLERDE','KAYNAKLARDA'],
      array['derslerden','kaynaklardan'],
      array['Derslerden','Kaynaklardan'],
      array['DERSLERDEN','KAYNAKLARDAN'],
      array['derslerine','kaynaklarına'],
      array['Derslerine','Kaynaklarına'],
      array['DERSLERİNE','KAYNAKLARINA'],
      array['derslerinde','kaynaklarında'],
      array['Derslerinde','Kaynaklarında'],
      array['DERSLERİNDE','KAYNAKLARINDA'],
      array['derslerinin','kaynaklarının'],
      array['Derslerinin','Kaynaklarının'],
      array['DERSLERİNİN','KAYNAKLARININ'],
      array['dersleridir','kaynaklarıdır'],
      array['Dersleridir','Kaynaklarıdır'],
      array['DERSLERİDİR','KAYNAKLARIDIR'],
      array['derslerle','kaynaklarla'],
      array['Derslerle','Kaynaklarla'],
      array['DERSLERLE','KAYNAKLARLA'],
      array['dersleriyle','kaynaklarıyla'],
      array['Dersleriyle','Kaynaklarıyla'],
      array['DERSLERİYLE','KAYNAKLARIYLA'],
      array['kurs','kaynak'],
      array['Kurs','Kaynak'],
      array['KURS','KAYNAK'],
      array['kursu','kaynağı'],
      array['Kursu','Kaynağı'],
      array['KURSU','KAYNAĞI'],
      array['kursta','kaynakta'],
      array['Kursta','Kaynakta'],
      array['KURSTA','KAYNAKTA'],
      array['kurstan','kaynaktan'],
      array['Kurstan','Kaynaktan'],
      array['KURSTAN','KAYNAKTAN'],
      array['kursla','kaynakla'],
      array['Kursla','Kaynakla'],
      array['KURSLA','KAYNAKLA'],
      array['kampüs','müfredat'],
      array['Kampüs','Müfredat'],
      array['KAMPÜS','MÜFREDAT'],
      array['kampüsü','müfredatı'],
      array['Kampüsü','Müfredatı'],
      array['KAMPÜSÜ','MÜFREDATI'],
      array['kampüsün','müfredatın'],
      array['Kampüsün','Müfredatın'],
      array['KAMPÜSÜN','MÜFREDATIN'],
      array['kampüsünün','müfredatının'],
      array['Kampüsünün','Müfredatının'],
      array['KAMPÜSÜNÜN','MÜFREDATININ'],
      array['kampüste','müfredatta'],
      array['Kampüste','Müfredatta'],
      array['KAMPÜSTE','MÜFREDATTA'],
      array['kampüsten','müfredattan'],
      array['Kampüsten','Müfredattan'],
      array['KAMPÜSTEN','MÜFREDATTAN'],
      array['kampüse','müfredata'],
      array['Kampüse','Müfredata'],
      array['KAMPÜSE','MÜFREDATA']];
  tamlayan constant text[] := array[array['dersin','kaynağın'],
      array['Dersin','Kaynağın'],
      array['DERSİN','KAYNAĞIN'],
      array['kursun','kaynağın'],
      array['Kursun','Kaynağın'],
      array['KURSUN','KAYNAĞIN']];
  c text[];
begin
  if t is null then return null; end if;
  -- 1) ifadeler: kimlik biçimi ("· ders: ID", "[Ders: başlık]") ve "Kaynak ders"
  foreach c slice 1 in array ifade loop
    t := regexp_replace(t, sinir || c[1] || case when right(c[1], 1) ~ harf then '(?!' || harf || ')' else '' end,
                        '\1' || c[2], 'g');
  end loop;
  -- 2) tek sözcük biçimleri: önünde ve arkasında harf yok
  foreach c slice 1 in array kelime loop
    t := regexp_replace(t, sinir || c[1] || '(?!' || harf || ')', '\1' || c[2], 'g');
  end loop;
  -- 3) tamlayan: yalnız arkasında boşluk + harf varsa ("dersin verdiği"); "ne dersin?" kalır
  foreach c slice 1 in array tamlayan loop
    t := regexp_replace(t, sinir || c[1] || '(?= ' || harf || ')', '\1' || c[2], 'g');
  end loop;
  return t;
end $$;

comment on function motor_metni_kaynak_izi(text) is
  '0076 (öneri): panelde görünen motor metnini kaynak izi diline çevirir. Yalnız görüntü; skill_chunks değişmez.
   ifade 12 · kelime 105 · tamlayan 6 biçim.';

revoke all on function motor_metni_kaynak_izi(text) from public;

-- 0067 ile BİREBİR aynı gövde; tek fark heading ve özetin süzgeçten geçmesi.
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
       and c.step is not null
       and c.step !~ '\.'
       and length(c.body) > 200
  )
  select t.engine, t.section, motor_metni_kaynak_izi(t.heading),
         left(btrim(regexp_replace(regexp_replace(motor_metni_kaynak_izi(t.body),'\s+',' ','g'),'^[#>*\-\s]+','','')), 240) as ozet,
         t.tur
    from (select * from kapilar union all select * from bolumler) t
   order by t.engine, t.section
   limit 220;
$$;

comment on function motor_kurallari(text) is
  '0066 açtı · 0067 geri düşüş ekledi · 0076 (öneri) heading ve özeti kaynak izi diline çevirir (yalnız görüntü).
   Kapısı olan motor KAPILARINI gösterir; kapısı olmayan motor numaralı BÖLÜMLERİNİ gösterir.';

revoke all on function motor_kurallari(text) from public;
grant execute on function motor_kurallari(text) to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA
-- ---------------------------------------------------------------------------
do $$
declare
  kulliyat constant text[] := array[
      array['3.1 ÖN ŞART KAPISI — iki varlık [KANIT] · ders: xcjCJlOG Calibration','3.1 ÖN ŞART KAPISI — iki varlık [KANIT] · kaynak izi: xcjCJlOG Calibration'],
      array['11.3 VERGİ [Ders: Taxes]','11.3 VERGİ [Kaynak izi: Taxes]'],
      array['5.2 ⛔ FİYATLANDIRMA — ders sayı vermiyor','5.2 ⛔ FİYATLANDIRMA — kaynak sayı vermiyor'],
      array['Derste anlatılan vaka: telefonda','Kaynakta anlatılan vaka: telefonda'],
      array['Dersin botoks örneği: normal fiyat','Kaynağın botoks örneği: normal fiyat'],
      array['⛔ ALINAMAYAN 9 DERS — motorda YOK','⛔ ALINAMAYAN 9 KAYNAK — motorda YOK'],
      array['| Kategori | Ders | Transkript |','| Kategori | Kaynak | Transkript |'],
      array['| # | Kursun makinesindeki parça | Kaynak ders | Recla''da |','| # | Kaynağın makinesindeki parça | Kaynak izi | Recla''da |'],
      array['neyin kursa ait, neyin eklenti olduğu','neyin kaynağa ait, neyin eklenti olduğu'],
      array['Scaling Masterclass dersleri | 8 | **KİLİTLİ.**','Scaling Masterclass kaynakları | 8 | **KİLİTLİ.**'],
      array['(Strategic Marketing kampüsü materyalleri)','(Strategic Marketing müfredatı materyalleri)'],
      array['DERSİN VERDİĞİ TÜM SAYILAR','KAYNAĞIN VERDİĞİ TÜM SAYILAR'],
      array['Ders, işe alım konusunun ortasında','Kaynak, işe alım konusunun ortasında'],
      array['(ders "belki bir, belki iki" diyor)','(kaynak "belki bir, belki iki" diyor)'],
      array['"evet" derse onun için değişen şey','"evet" derse onun için değişen şey'],
      array['karşı taraf ne derse desin','karşı taraf ne derse desin'],
      array['Hayır dersen ne olur','Hayır dersen ne olur'],
      array['Siz ne derseniz o','Siz ne derseniz o'],
      array['Buna ne dersin?','Buna ne dersin?'],
      array['Recla sistemi kursa bile','Recla sistemi kursa bile'],
      array['önce robot kursun.','önce robot kursun.'],
      array['Anders ve orders ile kaderse','Anders ve orders ile kaderse'],
      array['kurşun kalem, kursiyer, kursor','kurşun kalem, kursiyer, kursor'],
      array['dersane ve derslik','dersane ve derslik'],
      array['Kaynak: üç katman','Kaynak: üç katman']];
  c text[]; cikan text; kotu int := 0; n int; k int; t text; kalan int; ornek text;
  harf constant text := '[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]';
begin
  -- 1) külliyat: 25 örnek, karşı örnekler dahil (eşleşmemesi gerekenler aynen kalmalı)
  foreach c slice 1 in array kulliyat loop
    cikan := motor_metni_kaynak_izi(c[1]);
    if cikan is distinct from c[2] then
      kotu := kotu + 1;
      raise notice '0076 külliyat ✗  girdi: %  ·  beklenen: %  ·  çıkan: %', c[1], c[2], cikan;
    end if;
  end loop;
  if kotu > 0 then raise exception '0076 BAŞARISIZ: külliyatta % hata', kotu; end if;

  if skill_aktif_surum() is null then
    raise notice '0076 ✅ külliyat 25/25 · aktif motor yok, panel sayımı atlandı'; return;
  end if;

  -- 2) panelde kalan 'ders' sözcükleri: yalnız fiil biçimleri kalabilir
  select count(*), min(x[1]) into kalan, ornek
    from motor_kurallari(null) m,
         regexp_matches(coalesce(m.heading,'') || ' ' || coalesce(m.ozet,''),
                        '(?:^|[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])((?:[Dd]ers|DERS)[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]*)', 'g') as x
   where x[1] not in ('derse','dersen','dersem','dersek','derseniz','dersiniz','dersin');
  if kalan > 0 then raise exception '0076 BAŞARISIZ: panelde % "ders" kaldı (örnek: %)', kalan, ornek; end if;

  -- 3) 0067'nin güvenceleri bozulmadı
  select count(*) into n from motor_kurallari('marketing');
  if n = 0 then raise exception '0076 BAŞARISIZ: marketing boş'; end if;
  select tur into t from motor_kurallari('marketing') limit 1;
  if t <> 'bölüm' then raise exception '0076 BAŞARISIZ: marketing türü "%"', t; end if;
  select count(*) into k from motor_kurallari('business') where tur = 'kapı';
  if k = 0 then raise exception '0076 BAŞARISIZ: business kapıları kayboldu'; end if;
  select max(length(ozet)) into n from motor_kurallari(null);
  if n > 240 then raise exception '0076 BAŞARISIZ: özet 240 karakteri aştı'; end if;

  raise notice '0076 ✅ külliyat 25/25 · panelde "ders" (fiil dışı) 0 · marketing % bölüm · business % kapı',
    (select count(*) from motor_kurallari('marketing')), k;
end $$;
