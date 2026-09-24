-- ============================================================================
-- 0076 · PANELDE MOTOR METNİ: "ders" → "kaynak izi" dili
-- ============================================================================
-- DURUM: UYGULANDI 24 Eyl 2026 (SQL Editor, şef doğrulaması).
--   24 Eyl 04:0x TSİ: kullanıcı bu metni Supabase SQL Editor'de çalıştırdı;
--   şef canlı panelden doğruladı: "ders" 47 → 2 (ikisi fiil), "kurs" 18 → 0,
--   fark 0. Onay: kullanıcı 23 Eyl 07:06 "hepsine evet"
--   (Bilinc/orkestra/20-MUTABAKAT-24eyl.md:48). Aynı gün `supabase/oneri/`'den
--   buraya taşındı (git mv, PR #42); o güne dek bilerek migrations/ dışındaydı.
--   Aşağıdaki SQL taşımada değişmedi. `comment on function` dizgelerindeki
--   "(öneri)" canlıya o hâliyle yazıldı, bilerek bırakıldı. Yeniden çalıştırmak
--   zararsız: iki fonksiyon da `create or replace`.
--
-- KARAR: kullanıcı 23 Eyl 2026: recla.app'te "ders" tabiri yerine mekanizmanın
--   adı: kaynak izi · Source Trail (Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md).
--   Kaynak izi yalnız 8 karakterlik kimliktir (§3.2); ders başlığı iz değildir.
--
-- ÖLÇÜM (neden gerekli): panelde "Bu robotun kurallarını gör" düğmesi
--   `motor_kurallari()` (0067) çıktısını basar: `heading` + `ozet` (gövdenin ilk
--   240 karakteri). Bu metinler skill_chunks'tan birebir gelir. Yerel PG16'da
--   shim + 61 migration, panel filtresiyle (app/index.html RC_MOTOR_ESLEME):
--   220 satırda 'ders' 47, 'kurs' 18, yasak ad 1 ("kampüsü"), [KANIT: <ders
--   başlığı>] 106. Canlı `motor_kurallari(null)` (anon ucu, salt okuma,
--   23 Eyl 05:3x, denetçi ölçümü) aynı: 220 · 47 · 18 · 1.
--
-- NE YAPAR: yalnız GÖRÜNTÜ katmanı. `motor_kurallari()` heading ve özeti
--   `motor_metni_kaynak_izi()` süzgecinden geçirerek döndürür:
--   · "· ders: ID Başlık" → "· kaynak izi: ID" (başlıkta; ders adı atılır)
--   · "[Ders: Başlık]" (kimliksiz) → atılır: kimliği olmayan iz gösterilmez
--   · "[KANIT: Ders Başlığı]" → "[KANIT]"; "[KANIT: ID]" olduğu gibi kalır
--   · "(ders başlığı: …)" → atılır
--   · sayı + ders → kayıt ("9 DERS" → "9 KAYIT"; §3.2 sayı cümlesi "511 kayıt")
--   · üç ifade elle: "Kurs da Google'ı kaynak alıyor" · "Kurs %0 tamamlanmış;
--     dersler sıralı açılıyor" · "Scaling Masterclass dersleri |" (sözcük sözcük
--     çevrilince anlamı bozuluyordu: "Kaynak da Google'ı kaynak alıyor")
--   · kalan "ders/kurs/kampüs" biçimleri → kaynak/müfredat (tablo aşağıda)
-- NE YAPMAZ: skill_chunks'a YAZMAZ. Modelin okuduğu kapılar (`skill_kapilar`,
--   `skill_ara`, claude-proxy motor-kopru.ts) değişmez; motorun kaynağı
--   (skill paketi + skill-yukle.mjs) ayrı iştir.
--
-- DİL KURALI (Recla/CLAUDE.md §1): `\b` yok. Metin, Türkçe harf sınıfıyla
--   sözcük ve sözcük-dışı parçalara bölünür; her sözcük tam eşleşmeyle
--   çevrilir. Biçim tablosu gövde + ek listesinden üretildi (üretici: scratchpad
--   terim-app/uret_sql.py), elle yazılmadı. Fiil okunuşu olan biçimler BİLEREK
--   YOK: derse · dersen · dersem · dersek · derseniz · dersiniz ("evet derse") ·
--   kursa · kursak · kursam ("sistemi kursa"). 'dersin' / 'kursun' yalnız
--   arkasında tek boşluk + sözcük varsa (tamlayan: "dersin verdiği") çevrilir;
--   "ne dersin?" dokunulmaz.
--
-- HIZ: ilk öneri her satıra 123 ayrı regexp_replace uyguluyordu (PG derlenmiş
--   regex önbelleği 32 desen tutar [TÜRETİLDİ: her çağrıda yeniden derleme]).
--   Bu sürüm sabit 9 desen + sözlük araması kullanır ve özetin yalnız ilk 600
--   karakterini süzer. Yerel PG16, `motor_kurallari(null)`, 7 koşunun medyanı:
--   0067 15.6 ms · ilk öneri 491 ms · bu sürüm 36.4 ms. DOĞRULAMA bloğu
--   uygulandığı makinede süreyi yeniden ölçüp yazar.
--
-- YETKİ: motor_kurallari anon'a açık (0066:57, 0067:72); bu dosya aynı yetkiyi
--   yeniden verir, genişletmez.
--
-- GERİ ALMA: 0067'deki `motor_kurallari` tanımını yeniden çalıştır; süzgeç
--   fonksiyonu zararsız kalır (drop function motor_metni_kaynak_izi(text, boolean)).
-- ============================================================================

create or replace function motor_metni_kaynak_izi(t text, baslik boolean default false)
returns text
language plpgsql
immutable
parallel safe
set search_path = public, pg_catalog
as $$
declare
  -- sözcük → karşılık (üretildi: 105 biçim)
  kelime   constant jsonb := '{"ders":"kaynak","Ders":"Kaynak","DERS":"KAYNAK","dersi":"kaynağı","Dersi":"Kaynağı","DERSİ":"KAYNAĞI","dersine":"kaynağına","Dersine":"Kaynağına","DERSİNE":"KAYNAĞINA","dersini":"kaynağını","Dersini":"Kaynağını","DERSİNİ":"KAYNAĞINI","dersinde":"kaynağında","Dersinde":"Kaynağında","DERSİNDE":"KAYNAĞINDA","dersindeki":"kaynağındaki","Dersindeki":"Kaynağındaki","DERSİNDEKİ":"KAYNAĞINDAKİ","dersinden":"kaynağından","Dersinden":"Kaynağından","DERSİNDEN":"KAYNAĞINDAN","dersinin":"kaynağının","Dersinin":"Kaynağının","DERSİNİN":"KAYNAĞININ","dersidir":"kaynağıdır","Dersidir":"Kaynağıdır","DERSİDİR":"KAYNAĞIDIR","derste":"kaynakta","Derste":"Kaynakta","DERSTE":"KAYNAKTA","dersteki":"kaynaktaki","Dersteki":"Kaynaktaki","DERSTEKİ":"KAYNAKTAKİ","dersten":"kaynaktan","Dersten":"Kaynaktan","DERSTEN":"KAYNAKTAN","dersler":"kaynaklar","Dersler":"Kaynaklar","DERSLER":"KAYNAKLAR","dersleri":"kaynakları","Dersleri":"Kaynakları","DERSLERİ":"KAYNAKLARI","derslerin":"kaynakların","Derslerin":"Kaynakların","DERSLERİN":"KAYNAKLARIN","derslerde":"kaynaklarda","Derslerde":"Kaynaklarda","DERSLERDE":"KAYNAKLARDA","derslerden":"kaynaklardan","Derslerden":"Kaynaklardan","DERSLERDEN":"KAYNAKLARDAN","derslerine":"kaynaklarına","Derslerine":"Kaynaklarına","DERSLERİNE":"KAYNAKLARINA","derslerinde":"kaynaklarında","Derslerinde":"Kaynaklarında","DERSLERİNDE":"KAYNAKLARINDA","derslerinin":"kaynaklarının","Derslerinin":"Kaynaklarının","DERSLERİNİN":"KAYNAKLARININ","dersleridir":"kaynaklarıdır","Dersleridir":"Kaynaklarıdır","DERSLERİDİR":"KAYNAKLARIDIR","derslerle":"kaynaklarla","Derslerle":"Kaynaklarla","DERSLERLE":"KAYNAKLARLA","dersleriyle":"kaynaklarıyla","Dersleriyle":"Kaynaklarıyla","DERSLERİYLE":"KAYNAKLARIYLA","kurs":"kaynak","Kurs":"Kaynak","KURS":"KAYNAK","kursu":"kaynağı","Kursu":"Kaynağı","KURSU":"KAYNAĞI","kursta":"kaynakta","Kursta":"Kaynakta","KURSTA":"KAYNAKTA","kurstan":"kaynaktan","Kurstan":"Kaynaktan","KURSTAN":"KAYNAKTAN","kursla":"kaynakla","Kursla":"Kaynakla","KURSLA":"KAYNAKLA","kampüs":"müfredat","Kampüs":"Müfredat","KAMPÜS":"MÜFREDAT","kampüsü":"müfredatı","Kampüsü":"Müfredatı","KAMPÜSÜ":"MÜFREDATI","kampüsün":"müfredatın","Kampüsün":"Müfredatın","KAMPÜSÜN":"MÜFREDATIN","kampüsünün":"müfredatının","Kampüsünün":"Müfredatının","KAMPÜSÜNÜN":"MÜFREDATININ","kampüste":"müfredatta","Kampüste":"Müfredatta","KAMPÜSTE":"MÜFREDATTA","kampüsten":"müfredattan","Kampüsten":"Müfredattan","KAMPÜSTEN":"MÜFREDATTAN","kampüse":"müfredata","Kampüse":"Müfredata","KAMPÜSE":"MÜFREDATA"}';
  -- tamlayan: yalnız arkasında tek boşluk + sözcük varsa (6 biçim)
  tamlayan constant jsonb := '{"dersin":"kaynağın","Dersin":"Kaynağın","DERSİN":"KAYNAĞIN","kursun":"kaynağın","Kursun":"Kaynağın","KURSUN":"KAYNAĞIN"}';
  -- sayıdan sonra: "9 DERS" → "9 KAYIT" (24 biçim)
  sayili   constant jsonb := '{"ders":"kayıt","Ders":"Kayıt","DERS":"KAYIT","dersi":"kaydı","Dersi":"Kaydı","DERSİ":"KAYDI","dersin":"kaydın","Dersin":"Kaydın","DERSİN":"KAYDIN","derste":"kayıtta","Derste":"Kayıtta","DERSTE":"KAYITTA","dersten":"kayıttan","Dersten":"Kayıttan","DERSTEN":"KAYITTAN","dersler":"kayıtlar","Dersler":"Kayıtlar","DERSLER":"KAYITLAR","dersleri":"kayıtları","Dersleri":"Kayıtları","DERSLERİ":"KAYITLARI","derslerin":"kayıtların","Derslerin":"Kayıtların","DERSLERİN":"KAYITLARIN"}';
  s text;
  sonuc text;
begin
  if t is null then return null; end if;
  -- 1) sözcük sözcük çevrilince anlamı bozulan üç ifade (motor metninden birebir)
  s := replace(t, 'Kurs da Google''ı kaynak alıyor', 'Kaynak da Google''ı kullanıyor');
  s := replace(s, 'Kurs %0 tamamlanmış; dersler sıralı açılıyor', 'Hiçbir bölüme erişilemedi');
  s := replace(s, 'Scaling Masterclass dersleri |', 'Scaling Masterclass kayıtları |');  -- "Kaç" sütunu kayıt sayar
  -- 2) ders başlıkları: iz değildir, panelde gösterilmez (strpos: desen yalnız gerekince koşar)
  if strpos(s, ' başlığı: ') > 0 then
    s := regexp_replace(s, '\s*\((?:[Dd]ers|[Kk]urs) başlığı: [^)]*\)', '', 'g');
  end if;
  if strpos(s, '[Ders: ') + strpos(s, '[ders: ') + strpos(s, '[DERS: ') > 0 then
    s := regexp_replace(s, '\s*\[(?:[Dd]ers|DERS): (?:[^][]|\[[^][]*\])*\]', '', 'g');
  end if;
  if strpos(s, '[KANIT: ') > 0 then
    s := regexp_replace(s, '\[KANIT: (?![A-Za-z0-9]{8}\])(?:[^][]|\[[^][]*\])*\]', '[KANIT]', 'g');
  end if;
  if baslik then
    -- "· ders: ID Başlık" → "· ders: ID" (başlık satırın sonuna kadar gider)
    s := regexp_replace(s, '((?:^|[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])(?:[Dd]ers|DERS): [A-Za-z0-9]{8})(?![A-Za-z0-9]).*$', '\1');
  end if;
  -- 3) çevrilecek gövde yoksa dön
  if s !~ '[Dd]ers|DERS|[Kk]urs|KURS|[Kk]ampüs|KAMPÜS' then return s; end if;
  -- 4) sözcük ve sözcük-dışı parçalara böl, her sözcüğü bağlamıyla çevir
  select string_agg(case
           when k in ('ders','Ders','DERS') and s1 like ': %'
             then case k when 'ders' then 'kaynak izi' when 'Ders' then 'Kaynak izi' else 'KAYNAK İZİ' end
           when k = 'ders' and o1 = ' ' and o2 in ('kaynak','Kaynak') then 'izi'
           when k = 'DERS' and o1 = ' ' and o2 = 'KAYNAK' then 'İZİ'
           when k in ('kursa','Kursa') and s1 = ' ' and s2 in ('ait','göre')
             then case k when 'kursa' then 'kaynağa' else 'Kaynağa' end
           when k = 'KURSA' and s1 = ' ' and s2 in ('AİT','GÖRE') then 'KAYNAĞA'
           when sayili ? k and o1 ~ '[0-9] $' then sayili ->> k
           when kelime ? k then kelime ->> k
           when tamlayan ? k and s1 = ' ' and s2 is not null then tamlayan ->> k
           else k end, '' order by n)
    into sonuc
    from (select n, k,
                 lag(k, 2) over w as o2, lag(k) over w as o1,
                 lead(k) over w as s1, lead(k, 2) over w as s2
            from regexp_matches(s, '([A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]+|[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]+)', 'g') with ordinality as x(m, n),
                 lateral (select x.m[1] as k) y
          window w as (order by n)) q;
  return coalesce(sonuc, '');
end $$;

comment on function motor_metni_kaynak_izi(text, boolean) is
  '0076 (öneri): panelde görünen motor metnini kaynak izi diline çevirir. Yalnız görüntü; skill_chunks değişmez.
   kelime 105 · tamlayan 6 · sayılı 24 biçim · baslik=true: "ders: ID" sonrası ders adı atılır.';

revoke all on function motor_metni_kaynak_izi(text, boolean) from public;

-- 0067 ile aynı seçim; fark: heading ve özet süzgeçten geçer. Özet önce
-- boşlukları toplar ve baştaki işaretleri atar (0067 ile aynı sıra), ilk 600
-- karakteri süzer, sonra 240 karaktere keser. Süzgeç ders başlıklarını attığı için
-- metni kısaltabilir; 600'lük pay bunu karşılar. DOĞRULAMA 4) tam gövdeyle
-- süzülmüş sonuçla karakter karakter aynı olduğunu ölçer.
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
  select t.engine, t.section, motor_metni_kaynak_izi(t.heading, true),
         left(btrim(regexp_replace(motor_metni_kaynak_izi(
                left(btrim(regexp_replace(regexp_replace(t.body,'\s+',' ','g'),'^[#>*\-\s]+','','')), 600)),
              '\s+',' ','g')), 240) as ozet,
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
  -- {girdi, beklenen, başlık mı (1/0)}; karşı örnekler (değişmemesi gerekenler) dahil
  kulliyat constant text[] := array[
      array['3.1 ÖN ŞART KAPISI — iki varlık [KANIT] · ders: xcjCJlOG Calibration','3.1 ÖN ŞART KAPISI — iki varlık [KANIT] · kaynak izi: xcjCJlOG','1'],
      array['2.0 TEŞHİS KAPISI — kök neden her zaman teklif [KANIT] · ders: uc2OeGUL Reeeaaaal Badman','2.0 TEŞHİS KAPISI — kök neden her zaman teklif [KANIT] · kaynak izi: uc2OeGUL','1'],
      array['1.2 ÜÇ KOŞUL KAPISI — para neden gelmiyor [KANIT] · ders: ivAdwJYz $0 to $100k','1.2 ÜÇ KOŞUL KAPISI — para neden gelmiyor [KANIT] · kaynak izi: ivAdwJYz','1'],
      array['5.4 ⭐ SIRA KURALI — kasadan başlanmaz [KANIT] · ders: MRu45EBq','5.4 ⭐ SIRA KURALI — kasadan başlanmaz [KANIT] · kaynak izi: MRu45EBq','1'],
      array['5.1 NİCELİK — Ders: B7qro138 · Quantity','5.1 NİCELİK — Kaynak izi: B7qro138','1'],
      array['11.3 VERGİ [Ders: Taxes]','11.3 VERGİ','1'],
      array['3.5 TAKİBİN TEMELİ [Ders: How To Get Unlimited Clients [5]]','3.5 TAKİBİN TEMELİ','1'],
      array['9.1 İŞE ALIM [Ders: How To Hire Great Staff]','9.1 İŞE ALIM','1'],
      array['azdır (kaynak "belki bir, belki iki" diyor) [KANIT: Sales Mastery: 27 - Handling Objections] ve','azdır (kaynak "belki bir, belki iki" diyor) [KANIT] ve','0'],
      array['vardır. `[KANIT: How To Get Unlimited Clients [5]]` - Sahte','vardır. `[KANIT]` - Sahte','0'],
      array['| **A — Kaynak** (`THAiMzs3`) [KANIT: THAiMzs3] |','| **A — Kaynak** (`THAiMzs3`) [KANIT: THAiMzs3] |','0'],
      array['✅ **VAR** — Google Places | Kurs da Google''ı kaynak alıyor (ders başlığı: *"Using Google To Find Business"*) | | 2 |','✅ **VAR** — Google Places | Kaynak da Google''ı kullanıyor | | 2 |','0'],
      array['| 8 | **KİLİTLİ.** Kurs %0 tamamlanmış; dersler sıralı açılıyor (`cursor-not-allowed`). Kilit aşılmaya çalışılmadı. |','| 8 | **KİLİTLİ.** Hiçbir bölüme erişilemedi (`cursor-not-allowed`). Kilit aşılmaya çalışılmadı. |','0'],
      array['⛔ ALINAMAYAN 9 DERS — motorda YOK','⛔ ALINAMAYAN 9 KAYIT — motorda YOK','1'],
      array['0.3 Kapsanan 47 ders ve gittikleri bölüm','0.3 Kapsanan 47 kayıt ve gittikleri bölüm','1'],
      array['01-satis-motoru.md 697 sa · Sales Mastery 46 ders satışın tanımı','01-satis-motoru.md 697 sa · Sales Mastery 46 kayıt satışın tanımı','0'],
      array['5.2 ⛔ FİYATLANDIRMA — ders sayı vermiyor','5.2 ⛔ FİYATLANDIRMA — kaynak sayı vermiyor','1'],
      array['Derste anlatılan vaka: telefonda','Kaynakta anlatılan vaka: telefonda','0'],
      array['Dersin botoks örneği: normal fiyat','Kaynağın botoks örneği: normal fiyat','0'],
      array['| Kategori | Ders | Transkript |','| Kategori | Kaynak | Transkript |','0'],
      array['| # | Kursun makinesindeki parça | Kaynak ders | Recla''da |','| # | Kaynağın makinesindeki parça | Kaynak izi | Recla''da |','0'],
      array['KAYNAK DERS DİZİNİ (17)','KAYNAK İZİ DİZİNİ (17)','1'],
      array['neyin kursa ait, neyin eklenti olduğu','neyin kaynağa ait, neyin eklenti olduğu','0'],
      array['Scaling Masterclass dersleri | 8 | **KİLİTLİ.**','Scaling Masterclass kayıtları | 8 | **KİLİTLİ.**','0'],
      array['Masterclass dersleri kilitli','Masterclass kaynakları kilitli','0'],
      array['(Strategic Marketing kampüsü materyalleri)','(Strategic Marketing müfredatı materyalleri)','0'],
      array['DERSİN VERDİĞİ TÜM SAYILAR','KAYNAĞIN VERDİĞİ TÜM SAYILAR','0'],
      array['Ders, işe alım konusunun ortasında','Kaynak, işe alım konusunun ortasında','0'],
      array['(ders "belki bir, belki iki" diyor)','(kaynak "belki bir, belki iki" diyor)','0'],
      array['"evet" derse onun için değişen şey','"evet" derse onun için değişen şey','0'],
      array['karşı taraf ne derse desin','karşı taraf ne derse desin','0'],
      array['Hayır dersen ne olur','Hayır dersen ne olur','0'],
      array['Siz ne derseniz o','Siz ne derseniz o','0'],
      array['Buna ne dersin?','Buna ne dersin?','0'],
      array['Recla sistemi kursa bile','Recla sistemi kursa bile','0'],
      array['önce robot kursun.','önce robot kursun.','0'],
      array['Anders ve orders ile kaderse','Anders ve orders ile kaderse','0'],
      array['kurşun kalem, kursiyer, kursor','kurşun kalem, kursiyer, kursor','0'],
      array['dersane ve derslik','dersane ve derslik','0'],
      array['Kaynak: üç katman','Kaynak: üç katman','0'],
      array['[KANIT] · [ÇIKARIM] · [ARAŞTIRILMADI]','[KANIT] · [ÇIKARIM] · [ARAŞTIRILMADI]','0'],
      array['2 derse ayrılır','2 derse ayrılır','0'],
      array['','','0']];
  c text[]; cikan text; kotu int := 0; n int; k int; t text; kalan int; ornek text;
  t0 timestamptz; ms numeric;
begin
  -- 1) külliyat
  foreach c slice 1 in array kulliyat loop
    cikan := motor_metni_kaynak_izi(c[1], c[3] = '1');
    if cikan is distinct from c[2] then
      kotu := kotu + 1;
      raise notice '0076 külliyat ✗  girdi: %  ·  beklenen: %  ·  çıkan: %', c[1], c[2], cikan;
    end if;
  end loop;
  if kotu > 0 then raise exception '0076 BAŞARISIZ: külliyatta % hata', kotu; end if;

  if skill_aktif_surum() is null then
    raise notice '0076 ✅ külliyat 43/43 · aktif motor yok, panel sayımı atlandı'; return;
  end if;

  -- 2) panelde kalan 'ders' sözcükleri: yalnız fiil biçimleri kalabilir
  select count(*), min(x[1]) into kalan, ornek
    from motor_kurallari(null) m,
         regexp_matches(coalesce(m.heading,'') || ' ' || coalesce(m.ozet,''),
                        '(?:^|[^A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])((?:[Dd]ers|DERS)[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]*)', 'g') as x
   where x[1] not in ('derse','dersen','dersem','dersek','derseniz','dersiniz','dersin');
  if kalan > 0 then raise exception '0076 BAŞARISIZ: panelde % "ders" kaldı (örnek: %)', kalan, ornek; end if;

  -- 3) kaynak izi yalnız kimlik taşır; ders başlığı panelde kalmaz
  select count(*), min(v) into kalan, ornek
    from (select coalesce(m.heading,'') as h, coalesce(m.heading,'') || ' ' || coalesce(m.ozet,'') as v
            from motor_kurallari(null) m) z
   where v ~ '(kaynak izi|Kaynak izi|KAYNAK İZİ): (?![A-Za-z0-9]{8}(?![A-Za-z0-9]))'   -- etiketten sonra kimlik yok
      or h ~ '(kaynak izi|Kaynak izi|KAYNAK İZİ): [A-Za-z0-9]{8} '                     -- kimlikten sonra ders adı
      or v ~ '\[KANIT: (?![A-Za-z0-9]{8}\])'
      or v ~ '([Dd]ers|[Kk]urs|[Kk]aynak) başlığı:'
      or v ~ '\[(Ders|Kaynak izi):';
  if kalan > 0 then raise exception '0076 BAŞARISIZ: % satırda ders başlığı kaldı (örnek: %)', kalan, left(ornek, 160); end if;

  -- 4) 0067'nin güvenceleri bozulmadı
  select count(*) into n from motor_kurallari('marketing');
  if n = 0 then raise exception '0076 BAŞARISIZ: marketing boş'; end if;
  select tur into t from motor_kurallari('marketing') limit 1;
  if t <> 'bölüm' then raise exception '0076 BAŞARISIZ: marketing türü "%"', t; end if;
  select count(*) into k from motor_kurallari('business') where tur = 'kapı';
  if k = 0 then raise exception '0076 BAŞARISIZ: business kapıları kayboldu'; end if;
  select max(length(ozet)) into n from motor_kurallari(null);
  if n > 240 then raise exception '0076 BAŞARISIZ: özet 240 karakteri aştı'; end if;
  select count(*) into n from motor_kurallari(null) where coalesce(btrim(heading), '') = '';
  if n > 0 then raise exception '0076 BAŞARISIZ: % satırın başlığı boş kaldı', n; end if;

  -- 4b) 600'lük kesim özeti değiştirmiyor: tam gövdeyle süzülen özetle aynı
  select count(*) into n
    from skill_chunks c
   where c.version_id = skill_aktif_surum()
     and left(btrim(regexp_replace(motor_metni_kaynak_izi(
            left(btrim(regexp_replace(regexp_replace(c.body,'\s+',' ','g'),'^[#>*\-\s]+','','')), 600)),'\s+',' ','g')), 240)
         is distinct from
         left(btrim(regexp_replace(motor_metni_kaynak_izi(
            btrim(regexp_replace(regexp_replace(c.body,'\s+',' ','g'),'^[#>*\-\s]+','',''))),'\s+',' ','g')), 240);
  if n > 0 then raise exception '0076 BAŞARISIZ: 600 karakter kesimi % özeti değiştirdi', n; end if;

  -- 5) süre (bilgi): panelin tek çağrısı
  t0 := clock_timestamp();
  perform count(*) from motor_kurallari(null);
  ms := round(extract(epoch from clock_timestamp() - t0) * 1000, 1);

  raise notice '0076 ✅ külliyat 43/43 · panelde "ders" (fiil dışı) 0 · ders başlığı 0 · marketing % bölüm · business % kapı · motor_kurallari(null) % ms',
    (select count(*) from motor_kurallari('marketing')), k, ms;
end $$;
