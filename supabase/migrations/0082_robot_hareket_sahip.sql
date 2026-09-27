-- ============================================================================
-- 0082 — ROBOT HAREKETİ · sahip (portal) · konuşma kaynağı (ozet) · yazıcı sürüm 2 · sahip okuyucusu
-- ============================================================================
-- Neden (kullanıcı 25 Eyl 16:43, birebir): "tum bu sureci logluyorsun di mi calisan robotlar ve sistemlerde gozukecek".
--   Ölçüm (25 Eyl 15:30, Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md "YAYIN YERLERİ"): /recla/working-robots ve
--   /supervise/working-robots sabit sayfa (hareket verisi 0); toplayıcı konuşma kaynağını okumuyor. Fişler aynı dosyanın
--   137-138. satırında: H1 (konuşma kaynağı) · H2 (working-robots sahibe göre canlı veri; müşterinin hareketi yalnız kendi
--   portalında).
--
-- Kaynak izi (ham Masters; fişte ve 0078'de birebir alıntılı):
--   a0GjG6td · AI Graph Engineering · "Log everything - every action auditable"
--   XJUqWH34:15 · "I don't recommend any of you pretend that something is implemented when it isn't."
--     → kurulmamış kaynak "kurulmadi" diye yazılır, 0 diye değil (robot_hareket_nabiz.kaynaklar)
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız STABLE okuma).
--
-- DEĞİŞİKLİK (0078'in üstüne; 0078'in yazıcısına ve okuyucusuna bağlı her şey çalışmaya devam eder):
--   1 · etiket sözlüğüne konuşma etiketleri (tools/kur/hareket.py ETIKET ile birebir; test/robot-hareket.test.mjs ölçer)
--   2 · kümeler: robot + 'sef' · tur + 'konusma' · kaynak + 'konusma'
--   3 · robot_hareket.sahip: 'recla' | 'supervise' | null. Sürüm 1 paketle gelen satır sahipsizdir (null) ve hiçbir portalda
--       görünmez; sürüm 2 toplayıcı pencere içindeki her satırı sahibiyle yeniden gönderir.
--       robot_hareket.ozet: YALNIZ konuşma satırında dolu; toplayıcının gizlilik süzgecinden geçmiş tek cümle. Burada ikinci
--       kapı: 10-300 karakter, < > @ \ { } yok, adres yok, denetim karakteri yok, konuşma satırının sahibi Recla.
--       robot_hareket_nabiz.kaynaklar: kaynak durumu (okundu · okunamadi · kurulmadi) + sayılar; beyaz liste, serbest metin 0.
--   4 · robot_hareket_yaz(jsonb): sürüm 1 (0078 alanları; sahip · ozet'e DOKUNMAZ) ya da sürüm 2 (+ sahip · ozet · kaynaklar).
--       Hepsi ya da hiç (0078 gibi). Sürüm 1 konuşma satırı taşıyamaz: ozet'siz konuşma satırı kısıtta durur.
--   5 · robot_hareket_oku(n): imza aynı; cevaba 'yazici': 2 ve satıra 'ozet' eklendi; konuşma satırı BU cevapta yok (/robots
--       bölümü değişmez). robot_hareket_konusmali_oku(n): /robots/hareket; konuşma satırı listede, sayacı ayrı (konusma24 ·
--       konusma7 · konusma_toplam), "hareket" sayısına girmez (bir birleşme hem git hem konuşma satırı olabilir).
--   6 · robot_hareket_sahip_oku(p_sahip, n): /<sahip>/hareket.json (working-robots). Yalnız o sahibin satırı; müşteriye
--       konuşma kaynağının durumu da gitmez.
--
-- SIRA (şef): bu migration canlıya, PR BİRLEŞMEDEN ÖNCE uygulanır (0078 gibi): yeni okuma yolları (vercel.json) birleşince
--   ilk istekte bu fonksiyonları arar; yoksa sayfa basılı durumda kalır ve konsola bir 404 düşer. Geri uyumlu: bugünkü toplayıcı
--   (sürüm 1) ve bugünkü sayfalar değişmeden çalışır. Toplayıcı sürüm 2'ye kendiliğinden geçer: okuyucunun cevabında
--   "yazici": 2 görünce (tools/kur/hareket.py yazici_surumu).
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_sahip_sinama.py (shim + Supabase varsayılan yetkileri + 0078 + 0082; sonra yığın)
--   canlı: curl -s 'https://recla.app/robots/hareket.json' | head -c 120        → "yazici": 2 görünür
--          select robot_hareket_sahip_oku('recla', 1);                         → {"sahip": "recla", …}
--
-- ## ROLLBACK (sıra önemli)
--   drop function if exists robot_hareket_sahip_oku(text, integer);
--   drop function if exists robot_hareket_konusmali_oku(integer);
--   drop function if exists robot_hareket_ozet_ic(text, boolean, integer);
--   delete from robot_hareket where kaynak = 'konusma';
--   0078'in robot_hareket_yaz ve robot_hareket_oku gövdeleri 0078 dosyasından yeniden koşulur;
--   alter table robot_hareket drop constraint if exists robot_hareket_konusma_check,
--     drop constraint if exists robot_hareket_ozet_check, drop constraint if exists robot_hareket_sahip_check,
--     drop column if exists ozet, drop column if exists sahip;
--   alter table robot_hareket_nabiz drop column if exists kaynaklar;
--   kümeler (robot · tur · kaynak) 0078'deki hâline; delete from robot_hareket_etiket where kod like 'konusma\_%';
-- ============================================================================


-- ── 1 · etiket sözlüğü: konuşma ─────────────────────────────────────────────
insert into robot_hareket_etiket (kod, tr, en) values
  ('konusma_is', 'konuşmada yapılan iş', 'work done in the conversation'),
  ('konusma_duzeltme', 'konuşmada düzeltme', 'fix made in the conversation'),
  ('konusma_hata', 'konuşmada bulunan hata', 'error found in the conversation'),
  ('konusma_karar', 'konuşmada karar', 'decision made in the conversation'),
  ('konusma_olcum', 'konuşmada ölçüm', 'measurement made in the conversation'),
  ('konusma_ogrenme', 'konuşmada öğrenilen', 'learned in the conversation')
on conflict (kod) do update set tr = excluded.tr, en = excluded.en;


-- ── 2 · kümeler (tools/kur/hareket.py ROBOT · TUR · KAYNAK ile birebir) ────────
alter table robot_hareket drop constraint if exists robot_hareket_robot_check;
alter table robot_hareket add constraint robot_hareket_robot_check
  check (robot in ('organizasyon','site','satis','kurulum','musteri-bulma','birlestirme','yayin','akis','insan','sef'));
alter table robot_hareket drop constraint if exists robot_hareket_tur_check;
alter table robot_hareket add constraint robot_hareket_tur_check
  check (tur in ('denetim','ozdenetim','kosu','birlesme','yayin','akis_calismasi','kayit','sinama','konusma'));
alter table robot_hareket drop constraint if exists robot_hareket_kaynak_check;
alter table robot_hareket add constraint robot_hareket_kaynak_check
  check (kaynak in ('git','kayit','akis','konusma'));


-- ── 3 · sahip · ozet · kaynak durumu ────────────────────────────────────────
alter table robot_hareket add column if not exists sahip text;
alter table robot_hareket add column if not exists ozet text;
alter table robot_hareket drop constraint if exists robot_hareket_sahip_check;
alter table robot_hareket add constraint robot_hareket_sahip_check
  check (sahip is null or sahip in ('recla','supervise'));
-- Konuşma satırı dörtlüsü birlikte (kaynak · tür · robot · etiket) ve özeti yalnız onda; sahibi Recla.
alter table robot_hareket drop constraint if exists robot_hareket_konusma_check;
alter table robot_hareket add constraint robot_hareket_konusma_check check (
      ((kaynak = 'konusma') = (tur = 'konusma'))
  and ((kaynak = 'konusma') = (robot = 'sef'))
  and ((kaynak = 'konusma') = (etiket like 'konusma\_%'))
  and ((kaynak = 'konusma') = (ozet is not null))
  and (kaynak <> 'konusma' or sahip = 'recla'));
-- İkinci kapı: birincisi toplayıcının gizlilik süzgeci (tools/kur/hareket.py ozet_suz). Burada biçim ve bariz iz.
alter table robot_hareket drop constraint if exists robot_hareket_ozet_check;
alter table robot_hareket add constraint robot_hareket_ozet_check check (
  ozet is null or (char_length(ozet) between 10 and 300
                   and ozet !~ '[<>@\\{}]'
                   and ozet !~* '(https?://|www\.)'
                   and ozet !~ '[[:cntrl:]]'
                   and ozet = btrim(ozet)));
create index if not exists robot_hareket_sahip_zaman_idx on robot_hareket (sahip, zaman desc, id) where sahip is not null;

alter table robot_hareket_nabiz add column if not exists kaynaklar jsonb;
alter table robot_hareket_nabiz drop constraint if exists robot_hareket_nabiz_kaynaklar_check;
alter table robot_hareket_nabiz add constraint robot_hareket_nabiz_kaynaklar_check
  check (kaynaklar is null or jsonb_typeof(kaynaklar) = 'object');


-- ── 4 · tek yazıcı: sürüm 1 ya da 2 ─────────────────────────────────────────
-- p_paket = {"surum":1,"satirlar":[0078 alanları]}
--         | {"surum":2,"satirlar":[… + sahip · ozet],"kaynaklar":{"<kaynak>":{"durum":…,"satir":n,…}}}
-- Hata metni DEĞER yankılamaz (0078 gibi): müşteri adı hata kaydına düşmez.
create or replace function robot_hareket_yaz(p_paket jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_surum     text;
  v_satirlar  jsonb;
  v_s         jsonb;
  v_i         integer := 0;
  v_anahtar   text;
  v_izinli    text[];
  v_yeni      integer := 0;
  v_guncel    integer := 0;
  v_sonuc     text;
  v_kaynaklar jsonb;
  v_k         text;
  v_d         jsonb;
  v_a         text;
  v_kisit     text;
begin
  v_surum := p_paket->>'surum';
  if jsonb_typeof(p_paket) is distinct from 'object' or v_surum is null or v_surum not in ('1', '2') then
    raise exception 'robot_hareket_yaz: paket biçimi ya da sürümü tanınmadı';
  end if;
  for v_anahtar in select jsonb_object_keys(p_paket) loop
    if v_anahtar not in ('surum', 'satirlar') and not (v_surum = '2' and v_anahtar = 'kaynaklar') then
      raise exception 'robot_hareket_yaz: pakette beyaz liste dışı üst alan';
    end if;
  end loop;
  v_satirlar := p_paket->'satirlar';
  if jsonb_typeof(v_satirlar) is distinct from 'array' then
    raise exception 'robot_hareket_yaz: satirlar dizi değil';
  end if;
  if jsonb_array_length(v_satirlar) > 5000 then
    raise exception 'robot_hareket_yaz: paket 5000 satırdan büyük';
  end if;
  v_izinli := array['id','zaman','robot','tur','sonuc','pr','sure_sn','kanit_yolu','kaynak','etiket']
              || case when v_surum = '2' then array['sahip','ozet'] else array[]::text[] end;

  -- Kaynak durumu (yalnız sürüm 2): kaynak adı ve durum kümeden, sayılar negatif olmayan tamsayı, başka alan yok.
  if v_surum = '2' and p_paket ? 'kaynaklar' and jsonb_typeof(p_paket->'kaynaklar') <> 'null' then
    v_kaynaklar := p_paket->'kaynaklar';
    if jsonb_typeof(v_kaynaklar) <> 'object' then
      raise exception 'robot_hareket_yaz: kaynaklar nesne değil';
    end if;
    for v_k, v_d in select key, value from jsonb_each(v_kaynaklar) loop
      if v_k not in ('git','kayit','akis','olay','konusma') or jsonb_typeof(v_d) is distinct from 'object'
         or coalesce(v_d->>'durum', '') not in ('okundu','okunamadi','kurulmadi') then
        raise exception 'robot_hareket_yaz: kaynak durumu beyaz liste dışı';
      end if;
      for v_a in select jsonb_object_keys(v_d) loop
        if v_a not in ('durum','satir','reddedilen','kanitsiz') then
          raise exception 'robot_hareket_yaz: kaynak durumunda beyaz liste dışı alan';
        end if;
        if v_a <> 'durum' and (jsonb_typeof(v_d->v_a) is distinct from 'number'
                               or (v_d->>v_a)::numeric < 0 or (v_d->>v_a)::numeric > 1000000
                               or (v_d->>v_a)::numeric <> trunc((v_d->>v_a)::numeric)) then
          raise exception 'robot_hareket_yaz: kaynak durumunda sayı alanı sayı değil';
        end if;
      end loop;
    end loop;
  end if;

  -- Kısıt hatası (CHECK · FK · tür dönüşümü) Postgres'in DETAIL satırında reddedilen SATIRI yankılar ("Failing row contains
  -- (…, özet, …)"); o metin n8n'in çalışma kaydına düşer. Döngü tek bir yakalayıcıyla sarılır (tek alt işlem, satır başına değil):
  -- hata yalnız satır sırasını ve kısıtın ADINI taşır, değeri değil (0078'in kuralı; sınama robot_hareket_sahip_sinama.py).
  begin
  for v_s in select value from jsonb_array_elements(v_satirlar) loop
    v_i := v_i + 1;
    if jsonb_typeof(v_s) is distinct from 'object' then
      raise exception 'robot_hareket_yaz: % . satır nesne değil', v_i;
    end if;
    for v_anahtar in select jsonb_object_keys(v_s) loop
      if not (v_anahtar = any(v_izinli)) then
        raise exception 'robot_hareket_yaz: % . satırda beyaz liste dışı alan', v_i;
      end if;
    end loop;
    if (v_s->>'zaman') !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$' then
      raise exception 'robot_hareket_yaz: % . satırda zaman biçimi dışı', v_i;
    end if;
    if (v_s->>'zaman')::timestamptz > now() + interval '10 minutes' then
      raise exception 'robot_hareket_yaz: % . satırın zamanı gelecekte', v_i;
    end if;
    if not exists (select 1 from robot_hareket_etiket e where e.kod = v_s->>'etiket') then
      raise exception 'robot_hareket_yaz: % . satırın etiketi sözlükte yok', v_i;
    end if;
    if jsonb_typeof(v_s->'pr') not in ('number','null') or jsonb_typeof(v_s->'sure_sn') not in ('number','null') then
      raise exception 'robot_hareket_yaz: % . satırda sayı alanı sayı değil', v_i;
    end if;

    if v_surum = '2' then
      if jsonb_typeof(v_s->'sahip') is distinct from 'string' then
        raise exception 'robot_hareket_yaz: % . satırın sahibi yok (sürüm 2)', v_i;
      end if;
      if coalesce(jsonb_typeof(v_s->'ozet'), 'null') not in ('string','null') then
        raise exception 'robot_hareket_yaz: % . satırın özeti metin değil', v_i;
      end if;
      insert into robot_hareket as h (id, zaman, robot, tur, sonuc, pr, sure_sn, kanit_yolu, kaynak, etiket, sahip, ozet)
      values (v_s->>'id', (v_s->>'zaman')::timestamptz, v_s->>'robot', v_s->>'tur', v_s->>'sonuc',
              (v_s->>'pr')::integer, (v_s->>'sure_sn')::integer, v_s->>'kanit_yolu', v_s->>'kaynak', v_s->>'etiket',
              v_s->>'sahip', v_s->>'ozet')
      on conflict (id) do update
         set zaman = excluded.zaman, robot = excluded.robot, tur = excluded.tur, sonuc = excluded.sonuc,
             pr = excluded.pr, sure_sn = excluded.sure_sn, kanit_yolu = excluded.kanit_yolu,
             etiket = excluded.etiket, sahip = excluded.sahip, ozet = excluded.ozet, guncellendi = now()
       where (h.zaman, h.robot, h.tur, h.sonuc, h.pr, h.sure_sn, h.kanit_yolu, h.etiket, h.sahip, h.ozet)
             is distinct from (excluded.zaman, excluded.robot, excluded.tur, excluded.sonuc, excluded.pr,
                               excluded.sure_sn, excluded.kanit_yolu, excluded.etiket, excluded.sahip, excluded.ozet)
      returning case when xmax = 0 then 'yeni' else 'guncel' end into v_sonuc;
    else
      -- Sürüm 1: 0078 ile aynı. sahip ve ozet'e dokunulmaz (sürüm 2'nin koyduğu sahip korunur).
      insert into robot_hareket as h (id, zaman, robot, tur, sonuc, pr, sure_sn, kanit_yolu, kaynak, etiket)
      values (v_s->>'id', (v_s->>'zaman')::timestamptz, v_s->>'robot', v_s->>'tur', v_s->>'sonuc',
              (v_s->>'pr')::integer, (v_s->>'sure_sn')::integer, v_s->>'kanit_yolu', v_s->>'kaynak', v_s->>'etiket')
      on conflict (id) do update
         set zaman = excluded.zaman, robot = excluded.robot, tur = excluded.tur, sonuc = excluded.sonuc,
             pr = excluded.pr, sure_sn = excluded.sure_sn, kanit_yolu = excluded.kanit_yolu,
             etiket = excluded.etiket, guncellendi = now()
       where (h.zaman, h.robot, h.tur, h.sonuc, h.pr, h.sure_sn, h.kanit_yolu, h.etiket)
             is distinct from (excluded.zaman, excluded.robot, excluded.tur, excluded.sonuc, excluded.pr,
                               excluded.sure_sn, excluded.kanit_yolu, excluded.etiket)
      returning case when xmax = 0 then 'yeni' else 'guncel' end into v_sonuc;
    end if;
    if v_sonuc = 'yeni' then v_yeni := v_yeni + 1;
    elsif v_sonuc = 'guncel' then v_guncel := v_guncel + 1;
    end if;
    v_sonuc := null;
  end loop;
  exception
    when check_violation or not_null_violation or foreign_key_violation or invalid_text_representation
      or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format then
      get stacked diagnostics v_kisit = constraint_name;
      raise exception 'robot_hareket_yaz: % . satır kısıta uymuyor%', v_i,
        case when coalesce(v_kisit, '') <> '' then ' (' || v_kisit || ')' else '' end;
  end;

  -- D5 (0078): boş paket nabzı tazelemez.
  if v_i = 0 then
    return jsonb_build_object('gelen', 0, 'yeni', 0, 'guncellenen', 0, 'nabiz', 'degismedi');
  end if;

  -- Kaynak durumu yalnız sürüm 2'den; sürüm 1 yazımı onu siler (eski durum "güncel" diye okunmasın).
  insert into robot_hareket_nabiz (tek, son_yazim, gelen, yeni, guncellenen, kaynaklar)
  values (true, now(), v_i, v_yeni, v_guncel, v_kaynaklar)
  on conflict (tek) do update
     set son_yazim = excluded.son_yazim, gelen = excluded.gelen, yeni = excluded.yeni,
         guncellenen = excluded.guncellenen, kaynaklar = excluded.kaynaklar;

  return jsonb_build_object('gelen', v_i, 'yeni', v_yeni, 'guncellenen', v_guncel, 'son_yazim', now(),
                            'surum', v_surum::integer);
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 5-6 · okuyucular ────────────────────────────────────────────────────────
-- Ortak gövde (anon'a KAPALI): p_sahip null = bütün sahipler; p_konusma = konuşma satırı listede ve ayrı sayaçta.
-- D1 (0078): s24 · g7 · toplam · ilk · tur · sonuc · robot yalnız GERÇEK iş; sınama ve konuşma kaydı ayrı sayılır.
create or replace function robot_hareket_ozet_ic(p_sahip text, p_konusma boolean, n integer)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(n, 30), 1), 500) as n, now() as simdi,
                       coalesce(p_konusma, false) as k, p_sahip as s),
  gecmis as (select h.* from robot_hareket h, ayar a
              where h.zaman <= a.simdi and (a.k or h.kaynak <> 'konusma') and (a.s is null or h.sahip = a.s)),
  son as (
    select g.zaman, g.robot, g.tur, g.sonuc, g.pr, g.sure_sn, g.kanit_yolu, g.kaynak, g.etiket, g.ozet, e.tr, e.en, g.id
      from gecmis g join robot_hareket_etiket e on e.kod = g.etiket
     order by g.zaman desc, g.id desc
     limit (select n from ayar)
  ),
  gercek as (select g.* from gecmis g where g.tur not in ('sinama', 'konusma')),
  sinama as (select g.* from gecmis g where g.tur = 'sinama'),
  konus  as (select g.* from gecmis g where g.tur = 'konusma'),
  hafta  as (select g.* from gercek g, ayar a where g.zaman > a.simdi - interval '7 days'),
  nabiz  as (select son_yazim, kaynaklar from robot_hareket_nabiz where tek)
  select jsonb_build_object(
    'surum', 1,
    'yazici', 2,
    'simdi', (select simdi from ayar),
    'son_yazim', (select son_yazim from nabiz),
    'son', coalesce((select jsonb_agg(jsonb_build_object(
              'zaman', s.zaman, 'robot', s.robot, 'tur', s.tur, 'sonuc', s.sonuc, 'pr', s.pr,
              'sure_sn', s.sure_sn, 'kanit_yolu', s.kanit_yolu, 'kaynak', s.kaynak, 'etiket', s.etiket,
              'ozet', s.ozet, 'tr', s.tr, 'en', s.en) order by s.zaman desc, s.id desc) from son s), '[]'::jsonb),
    'sayac', jsonb_build_object(
      's24',    (select count(*) from gercek g, ayar a where g.zaman > a.simdi - interval '24 hours'),
      'g7',     (select count(*) from hafta),
      'toplam', (select count(*) from gercek),
      'ilk',    (select min(zaman) from gercek),
      'sinama24', (select count(*) from sinama g, ayar a where g.zaman > a.simdi - interval '24 hours'),
      'sinama7',  (select count(*) from sinama g, ayar a where g.zaman > a.simdi - interval '7 days'),
      'sinama_toplam', (select count(*) from sinama),
      'tur',    coalesce((select jsonb_object_agg(tur, c) from (select tur, count(*) c from hafta group by tur) x), '{}'::jsonb),
      'sonuc',  coalesce((select jsonb_object_agg(sonuc, c) from (select sonuc, count(*) c from hafta group by sonuc) x), '{}'::jsonb),
      'robot',  coalesce((select jsonb_object_agg(robot, c) from (select robot, count(*) c from hafta group by robot) x), '{}'::jsonb)
    )
    || case when (select k from ayar) then jsonb_build_object(
         'konusma24', (select count(*) from konus g, ayar a where g.zaman > a.simdi - interval '24 hours'),
         'konusma7',  (select count(*) from konus g, ayar a where g.zaman > a.simdi - interval '7 days'),
         'konusma_toplam', (select count(*) from konus)) else '{}'::jsonb end
    || case when (select s from ayar) is not null then jsonb_build_object(
         'kaynak', coalesce((select jsonb_object_agg(kaynak, c) from (
                     select g.kaynak, count(*) c from gecmis g, ayar a where g.zaman > a.simdi - interval '30 days'
                      group by g.kaynak) x), '{}'::jsonb)) else '{}'::jsonb end
  )
  || case when (select k from ayar) then jsonb_build_object(
       'kaynaklar', (select case when (select s from ayar) is null or (select s from ayar) = 'recla' then nb.kaynaklar
                                 else nb.kaynaklar - 'konusma' end from nabiz nb)) else '{}'::jsonb end
  || case when (select s from ayar) is not null then jsonb_build_object('sahip', (select s from ayar)) else '{}'::jsonb end;
$$;

revoke all on function robot_hareket_ozet_ic(text, boolean, integer) from public, anon, authenticated;
grant execute on function robot_hareket_ozet_ic(text, boolean, integer) to service_role;

-- /robots/hareket.json (robots.html "Canlı hareket"): imza 0078'deki gibi; konuşma satırı yok.
create or replace function robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, false, n);
$$;

-- /robots/hareket-tam.json (/robots/hareket): konuşma satırıyla, ayrı sayaçla.
create or replace function robot_hareket_konusmali_oku(n integer default 500)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, true, n);
$$;

-- /<sahip>/hareket.json (working-robots): yalnız o sahibin satırı. Kümede olmayan sahip → null (satır 0, sayfa basılı kalır).
create or replace function robot_hareket_sahip_oku(p_sahip text, n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case when p_sahip in ('recla', 'supervise') then robot_hareket_ozet_ic(p_sahip, true, n) end;
$$;

revoke all on function robot_hareket_oku(integer) from public;
revoke all on function robot_hareket_konusmali_oku(integer) from public;
revoke all on function robot_hareket_sahip_oku(text, integer) from public;
grant execute on function robot_hareket_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_konusmali_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_sahip_oku(text, integer) to anon, authenticated, service_role;

-- PostgREST'in şema önbelleği yeni fonksiyonları görsün (Supabase bunu DDL'de kendisi de yapar; zararsız).
notify pgrst, 'reload schema';

do $$ begin
  raise notice '0082 ✅ robot hareketi: sahip · konuşma (ozet, süzgeçli) · yazıcı sürüm 2 · sahip okuyucusu (anon)';
end $$;
