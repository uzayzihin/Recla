-- ============================================================================
-- 0083 — ROBOT HAREKETİ · ajan koşuları (rol · asistan robotu · tuş · adım adım log) · görünürlük kuralı
-- ============================================================================
-- Neden (kullanıcı 25 Eyl, birebir): "sen neden robotlari sistemleri yok sayiyior log vermiyorsun robots/hareket sayfasinda da
--   eksik her sey" · "e mail botu soguk okuyucu whats app asistanlar tool sahipleri yuzlerce belki binlerce robot ve sistem var." ·
--   "recla app her salise 7/24 hem kendine hem de musterisine calismis oluyor sistem bu kadar uzay o yuzden recla app tum
--   musterilerde olur, tum musteriler de /recla da olur, ama bir baska musteri bir baska musteride olmaz." ·
--   "I said Authenticity is True Power." · "boyle durumlarda mesela hangi robotun ajanlariysa onlara o robotun asistan robotu de
--   ve robotlarin gercek logunu paylsalim."
--   Ölçüm (25 Eyl): bütün Claude Code oturumlarında 1.475 alt ajan koşusu ve 125 iş akışı; hareket defterinde hiçbiri yoktu.
--
-- Kaynak izi (ham Masters, grep -n -F ile birebir):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34:15 · "I don't recommend any of you pretend that something is implemented when it isn't."
--     → toplanamayan jeton null ("ölçülemedi"); kurulmamış kaynak "kurulmadi"; bitmemiş koşu satır olmaz, sayılır.
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078/0082 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız STABLE okuma).
--
-- DEĞİŞİKLİK (0082'nin üstüne; 0078/0082'ye bağlı her şey çalışmaya devam eder):
--   1 · etiket: ajan_kosusu (tools/kur/hareket.py ETIKET ile birebir; test/robot-hareket.test.mjs ölçer)
--   2 · kümeler: robot + 18 rol (hareket.py ROL; "ders okuyucu" yayında "kaynak okuyucu") · tur + ajan · sonuc + bitti, durduruldu ·
--       kaynak + ajan · sahip + musteri (portalı olmayan ya da iki müşteriye birden ait müşteri işi: yalnız /recla'da görünür)
--   3 · ajan alanları: tus (şef fişi | iş akışı) · arac (araç çağrısı sayısı = adım sayısı) · jeton (son model çağrısının dört
--       kullanım alanının toplamı; null = ölçülemedi) · ust (açan robotun rolü; "reader" = şefin kendisi; kurulamayan "belirsiz").
--       Ajan satırının özeti şablon cümledir (toplayıcı kurar, ad yok). İç kanıt (oturum · ajan · üst ajan kimliği) BURADA YOK:
--       yalnız toplayıcının defterinde. Bir koşunun "üst koşusu" kimliğiyle yayına çıkmaz; yalnız üstün ROLÜ çıkar.
--   4 · robot_hareket_adim: ajan koşusunun adımları sırasıyla (ofset · tür · kısa açıklama ya da gizli). Açıklaması süzgeçte
--       kalan adım silinmez: metni boş, gizli = true ("adım · ayrıntı gizli (gizlilik)"); adım sayısı korunur (arac = adım sayısı).
--   5 · robot_hareket_musteri: portalı olan müşteriler ve ad izni. Supervise'ın ad izni 25 Eyl 18:32'den beri ASKIDA
--       (Bilinc/recla/vakalar/supervise-geo.izin.json "durum_25eyl") → ad_izni false. Sahibin yazılı onayı gelince şef:
--       update robot_hareket_musteri set ad_izni = true where kod = 'supervise';
--   6 · robot_hareket_yaz(jsonb): sürüm 1 ve 2 0082 ile aynı; sürüm 3 = + ajan alanları + adımlar. Hepsi ya da hiç; hata metni
--       DEĞER yankılamaz.
--   7 · GÖRÜNÜRLÜK (okuyucular): müşteri portalı → sahibi Recla ya da o müşteri olan satır · /recla → bütün satırlar, ad izni kayıtlı
--       olmayan müşterinin satırında sahip "musteri" · bir müşterinin satırı başka bir müşterinin portalında ASLA görünmez ·
--       /robots (robot_hareket_oku) değişmez: konuşma ve ajan satırı yok, satırda sahip yok.
--   8 · ajan okuyucuları: robot_hareket_ajan_oku(sayfa, n) (bütün koşular, sayfalı; hiçbiri atlanmaz) ·
--       robot_hareket_log_oku(kosu, sayfa) (bir koşunun adımları; kosu = kimliğin ilk 12 hanesi).
--
-- SIRA (şef): 0082 → 0083 canlıya, PR BİRLEŞMEDEN ÖNCE (0078/0082 gibi): yeni okuma yolları (vercel.json) birleşince ilk istekte bu
--   fonksiyonları arar. Geri uyumlu: bugünkü toplayıcı (sürüm 1 ya da 2) ve bugünkü sayfalar değişmeden çalışır. Toplayıcı sürüm 3'e
--   kendiliğinden geçer: okuyucunun cevabında "yazici": 3 görünce (tools/kur/hareket.py yazici_surumu).
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_ajan_sinama.py (shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083; sonra yığın)
--   canlı: curl -s 'https://recla.app/robots/hareket.json' | head -c 120          → "yazici": 3 görünür
--          curl -s 'https://recla.app/robots/hareket-ajan/1' | head -c 300       → ilk sayfa (koşular)
--
-- ## ROLLBACK (sıra önemli)
--   drop function if exists robot_hareket_log_oku(text, integer);
--   drop function if exists robot_hareket_ajan_oku(integer, integer);
--   drop function if exists robot_hareket_ajan_json(text, text, text[]);
--   drop function if exists robot_hareket_sahip_goster(text, text, text[]);
--   0082'nin robot_hareket_yaz, robot_hareket_ozet_ic, robot_hareket_oku, robot_hareket_konusmali_oku ve robot_hareket_sahip_oku
--   gövdeleri 0082 dosyasından yeniden koşulur;
--   drop table if exists robot_hareket_adim; drop table if exists robot_hareket_musteri;
--   delete from robot_hareket where kaynak = 'ajan';
--   alter table robot_hareket drop constraint if exists robot_hareket_ajan_check, drop constraint if exists robot_hareket_tus_check,
--     drop constraint if exists robot_hareket_ust_check, drop constraint if exists robot_hareket_arac_check,
--     drop constraint if exists robot_hareket_jeton_check, drop column if exists tus, drop column if exists arac,
--     drop column if exists jeton, drop column if exists ust;
--   kümeler (robot · tur · sonuc · kaynak · sahip) ve robot_hareket_konusma_check 0082'deki hâline;
--   delete from robot_hareket_etiket where kod = 'ajan_kosusu';
-- ============================================================================


-- ── 1 · etiket sözlüğü: ajan koşusu ─────────────────────────────────────────
insert into robot_hareket_etiket (kod, tr, en) values
  ('ajan_kosusu', 'ajan koşusu', 'agent run')
on conflict (kod) do update set tr = excluded.tr, en = excluded.en;


-- ── 2 · kümeler (tools/kur/hareket.py ROBOT + ROL · TUR · SONUC + AJAN_SONUC · KAYNAK · SAHIP ile birebir) ──
alter table robot_hareket drop constraint if exists robot_hareket_robot_check;
alter table robot_hareket add constraint robot_hareket_robot_check
  check (robot in ('organizasyon','site','satis','kurulum','musteri-bulma','birlestirme','yayin','akis','insan','sef',
                   'kaynak-okuyucu','soguk-okur','yazim','birlestirici','denetci','curutucu','sinayici','is-akisi','kod','olcum',
                   'arastirma','sayfa-okuyucu','konusma-okuyucu','kanit-toplayici','envanter','tasarim','planlama','genel'));
alter table robot_hareket drop constraint if exists robot_hareket_tur_check;
alter table robot_hareket add constraint robot_hareket_tur_check
  check (tur in ('denetim','ozdenetim','kosu','birlesme','yayin','akis_calismasi','kayit','sinama','konusma','ajan'));
alter table robot_hareket drop constraint if exists robot_hareket_sonuc_check;
alter table robot_hareket add constraint robot_hareket_sonuc_check
  check (sonuc in ('gecti','kaldi','eksik','sapti','basarili','hata','bekliyor','yarim','kaydedildi','bitti','durduruldu'));
alter table robot_hareket drop constraint if exists robot_hareket_kaynak_check;
alter table robot_hareket add constraint robot_hareket_kaynak_check
  check (kaynak in ('git','kayit','akis','konusma','ajan'));
alter table robot_hareket drop constraint if exists robot_hareket_sahip_check;
alter table robot_hareket add constraint robot_hareket_sahip_check
  check (sahip is null or sahip in ('recla','supervise','musteri'));


-- ── 3 · ajan alanları ───────────────────────────────────────────────────────
alter table robot_hareket add column if not exists tus text;
alter table robot_hareket add column if not exists arac integer;
alter table robot_hareket add column if not exists jeton bigint;
alter table robot_hareket add column if not exists ust text;
alter table robot_hareket drop constraint if exists robot_hareket_tus_check;
alter table robot_hareket add constraint robot_hareket_tus_check
  check (tus is null or tus in ('sef_fisi','is_akisi'));
alter table robot_hareket drop constraint if exists robot_hareket_ust_check;
alter table robot_hareket add constraint robot_hareket_ust_check
  check (ust is null or ust in ('reader','belirsiz',
                                'kaynak-okuyucu','soguk-okur','yazim','birlestirici','denetci','curutucu','sinayici','is-akisi','kod',
                                'olcum','arastirma','sayfa-okuyucu','konusma-okuyucu','kanit-toplayici','envanter','tasarim','planlama',
                                'genel'));
alter table robot_hareket drop constraint if exists robot_hareket_arac_check;
alter table robot_hareket add constraint robot_hareket_arac_check check (arac is null or arac between 0 and 20000);
alter table robot_hareket drop constraint if exists robot_hareket_jeton_check;
alter table robot_hareket add constraint robot_hareket_jeton_check check (jeton is null or jeton between 0 and 10000000000);
-- Ajan satırı kümesi birlikte (kaynak · tür · etiket · tuş · üst · araç); ajan alanları YALNIZ onda; rol ve ajan durumu yalnız onda.
alter table robot_hareket drop constraint if exists robot_hareket_ajan_check;
alter table robot_hareket add constraint robot_hareket_ajan_check check (
      ((kaynak = 'ajan') = (tur = 'ajan'))
  and ((kaynak = 'ajan') = (etiket = 'ajan_kosusu'))
  and ((kaynak = 'ajan') = (tus is not null))
  and ((kaynak = 'ajan') = (ust is not null))
  and ((kaynak = 'ajan') = (arac is not null))
  and (kaynak = 'ajan' or jeton is null)
  and ((kaynak = 'ajan') = (robot in ('kaynak-okuyucu','soguk-okur','yazim','birlestirici','denetci','curutucu','sinayici',
                                      'is-akisi','kod','olcum','arastirma','sayfa-okuyucu','konusma-okuyucu','kanit-toplayici',
                                      'envanter','tasarim','planlama','genel')))
  and (kaynak <> 'ajan' or sonuc in ('bitti','durduruldu','hata','yarim'))
  and (kaynak = 'ajan' or sonuc not in ('bitti','durduruldu')));
-- 0082'nin konuşma kısıtı: özet artık konuşma VE ajan satırında dolu (ajanınki şablon cümle); öteki koşullar aynı.
alter table robot_hareket drop constraint if exists robot_hareket_konusma_check;
alter table robot_hareket add constraint robot_hareket_konusma_check check (
      ((kaynak = 'konusma') = (tur = 'konusma'))
  and ((kaynak = 'konusma') = (robot = 'sef'))
  and ((kaynak = 'konusma') = (etiket like 'konusma\_%'))
  and ((kaynak in ('konusma','ajan')) = (ozet is not null))
  and (kaynak <> 'konusma' or sahip = 'recla'));
create index if not exists robot_hareket_ajan_zaman_idx on robot_hareket (zaman desc, id desc) where kaynak = 'ajan';


-- ── 4 · adımlar ─────────────────────────────────────────────────────────────
-- Metin yalnız toplayıcının adım süzgecinden (tools/kur/hareket.py adim_suz) geçen kısa açıklama; burada ikinci kapı: biçim ve
-- bariz iz. Komut, dosya yolu, dosya içeriği, çıktı, kişi ve müşteri adı, oturum ve ajan kimliği bu tabloya YAZILAMAZ.
create table if not exists robot_hareket_adim (
  hareket_id text not null references robot_hareket(id) on delete cascade,
  sira       integer not null check (sira between 1 and 20000),
  ofset_sn   integer not null check (ofset_sn between 0 and 604800),
  tur        text not null check (tur in ('komut','okuma','yazma','arama','alt_ajan','tarayici','rapor','diger')),
  aciklama   text check (aciklama is null or (char_length(aciklama) between 2 and 160
                                              and aciklama !~ '[<>@\\{}]'
                                              and aciklama !~* '(https?://|www\.|/Users/|~/)'
                                              and aciklama !~ '[[:cntrl:]]'
                                              and aciklama = btrim(aciklama))),
  gizli      boolean not null default false,
  primary key (hareket_id, sira),
  constraint robot_hareket_adim_gizli_check check (not (gizli and aciklama is not null))
);
alter table robot_hareket_adim enable row level security;
revoke all on table robot_hareket_adim from public, anon, authenticated;
grant select on table robot_hareket_adim to service_role;


-- ── 5 · müşteriler: portal ve ad izni ───────────────────────────────────────
create table if not exists robot_hareket_musteri (
  kod     text primary key check (kod ~ '^[a-z][a-z0-9-]{1,39}$' and kod not in ('recla', 'musteri')),
  ad      text not null check (char_length(ad) between 2 and 80),
  ad_izni boolean not null default false,
  portal  boolean not null default true
);
-- Ad izni kaydı şefin kararıdır: bu migration yeniden koşarsa kayıtlı izni EZMEZ (do nothing).
insert into robot_hareket_musteri (kod, ad, ad_izni, portal) values ('supervise', 'Supervise', false, true)
on conflict (kod) do nothing;
alter table robot_hareket_musteri enable row level security;
revoke all on table robot_hareket_musteri from public, anon, authenticated;
grant select on table robot_hareket_musteri to service_role;


-- ── 6 · tek yazıcı: sürüm 1 · 2 · 3 ─────────────────────────────────────────
-- p_paket = sürüm 1 (0078) | sürüm 2 (0082: + sahip · ozet · kaynaklar)
--         | {"surum":3,"satirlar":[… + tus · arac · jeton · ust · adimlar],"kaynaklar":{… + "ajan":{durum, satir, suruyor, kosan, …}}}
-- adimlar = [[ofset_sn, tür, açıklama | null, gizli 0/1], …] (yalnız ajan satırında; arac = adım sayısı).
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
  v_adim      integer := 0;
  v_ajan      boolean;
begin
  v_surum := p_paket->>'surum';
  if jsonb_typeof(p_paket) is distinct from 'object' or v_surum is null or v_surum not in ('1', '2', '3') then
    raise exception 'robot_hareket_yaz: paket biçimi ya da sürümü tanınmadı';
  end if;
  for v_anahtar in select jsonb_object_keys(p_paket) loop
    if v_anahtar not in ('surum', 'satirlar') and not (v_surum in ('2', '3') and v_anahtar = 'kaynaklar') then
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
              || case when v_surum in ('2', '3') then array['sahip','ozet'] else array[]::text[] end
              || case when v_surum = '3' then array['tus','arac','jeton','ust','adimlar'] else array[]::text[] end;

  -- Kaynak durumu (sürüm 2 ve 3): kaynak adı ve durum kümeden, sayılar negatif olmayan tamsayı, başka alan yok. "ajan" yalnız sürüm 3.
  if v_surum in ('2', '3') and p_paket ? 'kaynaklar' and jsonb_typeof(p_paket->'kaynaklar') <> 'null' then
    v_kaynaklar := p_paket->'kaynaklar';
    if jsonb_typeof(v_kaynaklar) <> 'object' then
      raise exception 'robot_hareket_yaz: kaynaklar nesne değil';
    end if;
    for v_k, v_d in select key, value from jsonb_each(v_kaynaklar) loop
      if v_k not in ('git','kayit','akis','olay','konusma','ajan') or (v_k = 'ajan' and v_surum <> '3')
         or jsonb_typeof(v_d) is distinct from 'object'
         or coalesce(v_d->>'durum', '') not in ('okundu','okunamadi','kurulmadi') then
        raise exception 'robot_hareket_yaz: kaynak durumu beyaz liste dışı';
      end if;
      for v_a in select jsonb_object_keys(v_d) loop
        if v_a not in ('durum','satir','reddedilen','kanitsiz','suruyor','kosan','adim','gizli','dokumsuz') then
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

  -- Kısıt hatası (CHECK · FK · tür dönüşümü) Postgres'in DETAIL satırında reddedilen SATIRI yankılar; o metin n8n'in çalışma kaydına
  -- düşer. Döngü tek bir yakalayıcıyla sarılır (0082): hata yalnız satır sırasını ve kısıtın ADINI taşır, değeri değil.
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

    if v_surum in ('2', '3') then
      if jsonb_typeof(v_s->'sahip') is distinct from 'string' then
        raise exception 'robot_hareket_yaz: % . satırın sahibi yok (sürüm %)', v_i, v_surum;
      end if;
      if coalesce(jsonb_typeof(v_s->'ozet'), 'null') not in ('string','null') then
        raise exception 'robot_hareket_yaz: % . satırın özeti metin değil', v_i;
      end if;
    end if;

    if v_surum = '3' then
      v_ajan := (v_s->>'kaynak') = 'ajan';
      if coalesce(jsonb_typeof(v_s->'tus'), 'null') not in ('string','null') or coalesce(jsonb_typeof(v_s->'ust'), 'null') not in ('string','null')
         or coalesce(jsonb_typeof(v_s->'arac'), 'null') not in ('number','null') or coalesce(jsonb_typeof(v_s->'jeton'), 'null') not in ('number','null') then
        raise exception 'robot_hareket_yaz: % . satırın ajan alanları biçim dışı', v_i;
      end if;
      if v_ajan then
        if jsonb_typeof(v_s->'adimlar') is distinct from 'array' or jsonb_array_length(v_s->'adimlar') > 20000
           or (v_s->>'arac') is distinct from jsonb_array_length(v_s->'adimlar')::text then
          raise exception 'robot_hareket_yaz: % . satırın adımları yok ya da araç sayısına eşit değil', v_i;
        end if;
        if exists (select 1 from jsonb_array_elements(v_s->'adimlar') e(a)
                    where jsonb_typeof(e.a) is distinct from 'array' or jsonb_array_length(e.a) <> 4
                       or jsonb_typeof(e.a->0) <> 'number' or jsonb_typeof(e.a->1) <> 'string'
                       or jsonb_typeof(e.a->2) not in ('string','null') or coalesce(e.a->>3, '') not in ('0','1')) then
          raise exception 'robot_hareket_yaz: % . satırın adımları biçim dışı', v_i;
        end if;
      elsif coalesce(jsonb_typeof(v_s->'adimlar'), 'null') <> 'null' then
        raise exception 'robot_hareket_yaz: % . satırda adım var ama ajan satırı değil', v_i;
      end if;
      insert into robot_hareket as h (id, zaman, robot, tur, sonuc, pr, sure_sn, kanit_yolu, kaynak, etiket, sahip, ozet,
                                      tus, arac, jeton, ust)
      values (v_s->>'id', (v_s->>'zaman')::timestamptz, v_s->>'robot', v_s->>'tur', v_s->>'sonuc',
              (v_s->>'pr')::integer, (v_s->>'sure_sn')::integer, v_s->>'kanit_yolu', v_s->>'kaynak', v_s->>'etiket',
              v_s->>'sahip', v_s->>'ozet', v_s->>'tus', (v_s->>'arac')::integer, (v_s->>'jeton')::bigint, v_s->>'ust')
      on conflict (id) do update
         set zaman = excluded.zaman, robot = excluded.robot, tur = excluded.tur, sonuc = excluded.sonuc,
             pr = excluded.pr, sure_sn = excluded.sure_sn, kanit_yolu = excluded.kanit_yolu,
             etiket = excluded.etiket, sahip = excluded.sahip, ozet = excluded.ozet, tus = excluded.tus,
             arac = excluded.arac, jeton = excluded.jeton, ust = excluded.ust, guncellendi = now()
       where (h.zaman, h.robot, h.tur, h.sonuc, h.pr, h.sure_sn, h.kanit_yolu, h.etiket, h.sahip, h.ozet, h.tus, h.arac, h.jeton, h.ust)
             is distinct from (excluded.zaman, excluded.robot, excluded.tur, excluded.sonuc, excluded.pr, excluded.sure_sn,
                               excluded.kanit_yolu, excluded.etiket, excluded.sahip, excluded.ozet, excluded.tus, excluded.arac,
                               excluded.jeton, excluded.ust)
      returning case when xmax = 0 then 'yeni' else 'guncel' end into v_sonuc;
      if v_ajan then
        -- Adımlar koşunun bütünüyle değişir (toplayıcı yalnız yeni ya da değişen koşuyu gönderir): önce silinir, sonra sırasıyla yazılır.
        delete from robot_hareket_adim where hareket_id = v_s->>'id';
        insert into robot_hareket_adim (hareket_id, sira, ofset_sn, tur, aciklama, gizli)
        select v_s->>'id', e.sira::integer, (e.a->>0)::integer, e.a->>1, e.a->>2, (e.a->>3) = '1'
          from jsonb_array_elements(v_s->'adimlar') with ordinality as e(a, sira);
        v_adim := v_adim + jsonb_array_length(v_s->'adimlar');
      end if;
    elsif v_surum = '2' then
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
      -- Sürüm 1: 0078 ile aynı. sahip · ozet · ajan alanlarına dokunulmaz.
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
      or numeric_value_out_of_range or datetime_field_overflow or invalid_datetime_format or unique_violation then
      get stacked diagnostics v_kisit = constraint_name;
      raise exception 'robot_hareket_yaz: % . satır kısıta uymuyor%', v_i,
        case when coalesce(v_kisit, '') <> '' then ' (' || v_kisit || ')' else '' end;
  end;

  -- D5 (0078): boş paket nabzı tazelemez.
  if v_i = 0 then
    return jsonb_build_object('gelen', 0, 'yeni', 0, 'guncellenen', 0, 'nabiz', 'degismedi');
  end if;

  -- Kaynak durumu sürüm 2 ve 3'ten; sürüm 1 yazımı onu siler (eski durum "güncel" diye okunmasın). Toplayıcı her pakete BÜTÜN
  -- kaynak durumunu koyar (ana paket ve ajan paketleri aynı turda aynı durumu taşır).
  insert into robot_hareket_nabiz (tek, son_yazim, gelen, yeni, guncellenen, kaynaklar)
  values (true, now(), v_i, v_yeni, v_guncel, v_kaynaklar)
  on conflict (tek) do update
     set son_yazim = excluded.son_yazim, gelen = excluded.gelen, yeni = excluded.yeni,
         guncellenen = excluded.guncellenen, kaynaklar = excluded.kaynaklar;

  return jsonb_build_object('gelen', v_i, 'yeni', v_yeni, 'guncellenen', v_guncel, 'son_yazim', now(),
                            'surum', v_surum::integer, 'adim', v_adim);
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 7 · yardımcılar (anon'a KAPALI) ─────────────────────────────────────────
-- Yayına çıkan sahip: "recla" · izleyenin kendisi · ad izni kayıtlı müşteri · öteki müşteri "musteri" (hareket.py sahip_goster).
create or replace function robot_hareket_sahip_goster(p_sahip text, p_izleyen text, p_izinli text[])
returns text
language sql
immutable
set search_path = public, pg_catalog
as $$
  select case when p_sahip is null then null
              when p_sahip = 'recla' or p_sahip = p_izleyen or p_sahip = any(coalesce(p_izinli, array[]::text[])) then p_sahip
              else 'musteri' end;
$$;

-- Ajan satırının yayın biçimi (hareket.py ajan_satiri): iç kanıt, kimlik ve adım metni yok; kosu = kimliğin ilk 12 hanesi.
create or replace function robot_hareket_ajan_json(p_id text, p_izleyen text, p_izinli text[])
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'zaman', h.zaman, 'rol', h.robot, 'ust', h.ust, 'tus', h.tus, 'sonuc', h.sonuc, 'sure_sn', h.sure_sn, 'arac', h.arac,
    'jeton', h.jeton, 'ozet', h.ozet, 'sahip', robot_hareket_sahip_goster(h.sahip, p_izleyen, p_izinli), 'kosu', left(h.id, 12),
    'adim', h.arac, 'gizli', (select count(*) from robot_hareket_adim d where d.hareket_id = h.id and d.gizli))
    from robot_hareket h where h.id = p_id and h.kaynak = 'ajan';
$$;

revoke all on function robot_hareket_sahip_goster(text, text, text[]) from public, anon, authenticated;
revoke all on function robot_hareket_ajan_json(text, text, text[]) from public, anon, authenticated;
grant execute on function robot_hareket_sahip_goster(text, text, text[]) to service_role;
grant execute on function robot_hareket_ajan_json(text, text, text[]) to service_role;


-- ── 8 · okuyucular: GÖRÜNÜRLÜK ──────────────────────────────────────────────
-- Ortak gövde (anon'a KAPALI). p_sahip: null = genel görünüm (/robots, /robots/hareket) · 'recla' = /recla portalı · müşteri kodu =
-- o müşterinin portalı. p_konusma = false yalnız /robots (robot_hareket_oku): 0082'deki biçim (konuşma ve ajan satırı yok, satırda
-- sahip yok, ajan bölümü yok). Liste (son) ve D1 sayaçları ajan satırı taşımaz; ajan koşuları "ajan" bölümünde rol başına sayılır.
create or replace function robot_hareket_ozet_ic(p_sahip text, p_konusma boolean, n integer)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(n, 30), 1), 500) as n, now() as simdi,
                       coalesce(p_konusma, false) as k, p_sahip as s),
  izin as (select coalesce(array_agg(m.kod order by m.kod) filter (where m.ad_izni), array[]::text[]) as izinli,
                  coalesce(jsonb_object_agg(m.kod, m.ad) filter (where m.ad_izni), '{}'::jsonb) as adlar
             from robot_hareket_musteri m),
  gorunen as (select h.* from robot_hareket h, ayar a
               where h.zaman <= a.simdi
                 and (a.s is null or a.s = 'recla' or h.sahip in ('recla', a.s))),
  gecmis as (select g.* from gorunen g, ayar a where g.kaynak <> 'ajan' and (a.k or g.kaynak <> 'konusma')),
  son as (
    select g.zaman, g.robot, g.tur, g.sonuc, g.pr, g.sure_sn, g.kanit_yolu, g.kaynak, g.etiket, g.ozet, g.sahip, e.tr, e.en, g.id
      from gecmis g join robot_hareket_etiket e on e.kod = g.etiket
     order by g.zaman desc, g.id desc
     limit (select n from ayar)
  ),
  gercek as (select g.* from gecmis g where g.tur not in ('sinama', 'konusma')),
  sinama as (select g.* from gecmis g where g.tur = 'sinama'),
  konus  as (select g.* from gecmis g where g.tur = 'konusma'),
  hafta  as (select g.* from gercek g, ayar a where g.zaman > a.simdi - interval '7 days'),
  ajan   as (select g.* from gorunen g where g.kaynak = 'ajan'),
  ajan_son as (select g.* from ajan g order by g.zaman desc, g.id desc limit 10),
  nabiz  as (select son_yazim, kaynaklar from robot_hareket_nabiz where tek)
  select jsonb_build_object(
    'surum', 1,
    'yazici', 3,
    'simdi', (select simdi from ayar),
    'son_yazim', (select son_yazim from nabiz),
    'son', coalesce((select jsonb_agg(jsonb_build_object(
              'zaman', s.zaman, 'robot', s.robot, 'tur', s.tur, 'sonuc', s.sonuc, 'pr', s.pr,
              'sure_sn', s.sure_sn, 'kanit_yolu', s.kanit_yolu, 'kaynak', s.kaynak, 'etiket', s.etiket,
              'ozet', s.ozet, 'tr', s.tr, 'en', s.en)
              || case when (select k from ayar)
                      then jsonb_build_object('sahip', robot_hareket_sahip_goster(s.sahip, (select s from ayar), (select izinli from izin)))
                      else '{}'::jsonb end
              order by s.zaman desc, s.id desc) from son s), '[]'::jsonb),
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
                     select g.kaynak, count(*) c from gorunen g, ayar a where g.zaman > a.simdi - interval '30 days'
                      group by g.kaynak) x), '{}'::jsonb)) else '{}'::jsonb end
  )
  || case when (select k from ayar) then jsonb_build_object(
       'kaynaklar', (select nb.kaynaklar from nabiz nb),
       'ajan', jsonb_build_object(
         'sayac', jsonb_build_object(
           'toplam', (select count(*) from ajan),
           's24', (select count(*) from ajan g, ayar a where g.zaman > a.simdi - interval '24 hours'),
           'g7',  (select count(*) from ajan g, ayar a where g.zaman > a.simdi - interval '7 days'),
           'rol',   coalesce((select jsonb_object_agg(robot, c) from (select robot, count(*) c from ajan group by robot) x), '{}'::jsonb),
           'sonuc', coalesce((select jsonb_object_agg(sonuc, c) from (select sonuc, count(*) c from ajan group by sonuc) x), '{}'::jsonb),
           'tus',   coalesce((select jsonb_object_agg(tus, c) from (select tus, count(*) c from ajan group by tus) x), '{}'::jsonb)),
         'kosan', (select case when nb.kaynaklar->'ajan'->>'durum' = 'okundu' then nb.kaynaklar->'ajan'->'kosan' end from nabiz nb),
         'son', coalesce((select jsonb_agg(robot_hareket_ajan_json(x.id, (select s from ayar), (select izinli from izin))
                                           order by x.zaman desc, x.id desc) from ajan_son x), '[]'::jsonb)))
     else '{}'::jsonb end
  || case when (select k from ayar) and ((select s from ayar) is null or (select s from ayar) = 'recla')
          then jsonb_build_object('musteri_adlari', (select adlar from izin)) else '{}'::jsonb end
  || case when (select s from ayar) is not null then jsonb_build_object('sahip', (select s from ayar)) else '{}'::jsonb end;
$$;

revoke all on function robot_hareket_ozet_ic(text, boolean, integer) from public, anon, authenticated;
grant execute on function robot_hareket_ozet_ic(text, boolean, integer) to service_role;

-- /robots/hareket.json (robots.html "Canlı hareket"): imza 0078'deki gibi; konuşma ve ajan satırı yok (bölüm değişmez).
create or replace function robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, false, n);
$$;

-- /robots/hareket-tam.json (/robots/hareket): bütün satırlar, konuşma ayrı sayılır, ajan bölümü; müşteri adı yazılmaz.
create or replace function robot_hareket_konusmali_oku(n integer default 500)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, true, n);
$$;

-- /<sahip>/hareket.json (working-robots): 'recla' ya da portalı olan müşteri; öteki her değer → null (satır 0, sayfa basılı kalır).
create or replace function robot_hareket_sahip_oku(p_sahip text, n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case when p_sahip = 'recla' or exists (select 1 from robot_hareket_musteri m where m.kod = p_sahip and m.portal)
              then robot_hareket_ozet_ic(p_sahip, true, n) end;
$$;

-- /robots/hareket-ajan/<sayfa>: BÜTÜN ajan koşuları, en yenisi üstte, sayfalı (hiçbiri atlanmaz). Genel görünüm: müşteri adı yok.
create or replace function robot_hareket_ajan_oku(sayfa integer default 1, n integer default 50)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(n, 50), 1), 200) as n, now() as simdi, coalesce(sayfa, 1) as istenen),
  izin as (select coalesce(array_agg(m.kod) filter (where m.ad_izni), array[]::text[]) as izinli,
                  coalesce(jsonb_object_agg(m.kod, m.ad) filter (where m.ad_izni), '{}'::jsonb) as adlar
             from robot_hareket_musteri m),
  ajan as (select h.* from robot_hareket h, ayar a where h.kaynak = 'ajan' and h.zaman <= a.simdi),
  say as (select count(*)::integer as toplam from ajan),
  ss as (select greatest(1, ceil((select toplam from say)::numeric / (select n from ayar)))::integer as ss),
  sf as (select least(greatest((select istenen from ayar), 1), (select ss from ss)) as s),
  secim as (select x.* from ajan x order by x.zaman desc, x.id desc
             offset ((select s from sf) - 1) * (select n from ayar) limit (select n from ayar)),
  nabiz as (select son_yazim, kaynaklar from robot_hareket_nabiz where tek)
  select jsonb_build_object(
    'surum', 1,
    'simdi', (select simdi from ayar),
    'son_yazim', (select son_yazim from nabiz),
    'kosan', (select case when nb.kaynaklar->'ajan'->>'durum' = 'okundu' then nb.kaynaklar->'ajan'->'kosan' end from nabiz nb),
    'sayac', jsonb_build_object(
      'toplam', (select toplam from say),
      's24', (select count(*) from ajan g, ayar a where g.zaman > a.simdi - interval '24 hours'),
      'g7',  (select count(*) from ajan g, ayar a where g.zaman > a.simdi - interval '7 days'),
      'rol',   coalesce((select jsonb_object_agg(robot, c) from (select robot, count(*) c from ajan group by robot) x), '{}'::jsonb),
      'sonuc', coalesce((select jsonb_object_agg(sonuc, c) from (select sonuc, count(*) c from ajan group by sonuc) x), '{}'::jsonb),
      'tus',   coalesce((select jsonb_object_agg(tus, c) from (select tus, count(*) c from ajan group by tus) x), '{}'::jsonb)),
    'sayfa', (select s from sf),
    'n', (select n from ayar),
    'sayfa_sayisi', (select ss from ss),
    'musteri_adlari', (select adlar from izin),
    'kosular', coalesce((select jsonb_agg(robot_hareket_ajan_json(x.id, null, (select izinli from izin)) order by x.zaman desc, x.id desc)
                           from secim x), '[]'::jsonb));
$$;

-- /robots/hareket-log/<kosu>/<sayfa>: bir koşunun adımları sırasıyla, sayfa başı 200. kosu = kimliğin ilk 12 hanesi (küçük harf
-- onaltılık); biçim dışı ya da bulunmayan kosu → null. Adım: [ofset_sn, tür, açıklama | null, gizli 0/1].
create or replace function robot_hareket_log_oku(kosu text, sayfa integer default 1)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select 200 as n, now() as simdi, lower(coalesce(kosu, '')) as k, coalesce(sayfa, 1) as istenen),
  izin as (select coalesce(array_agg(m.kod) filter (where m.ad_izni), array[]::text[]) as izinli from robot_hareket_musteri m),
  h as (select r.* from robot_hareket r, ayar a
         where a.k ~ '^[0-9a-f]{12}$' and r.kaynak = 'ajan' and r.zaman <= a.simdi
           and r.id >= a.k and r.id < a.k || 'g' and left(r.id, 12) = a.k
         order by r.id limit 1),
  adim as (select d.* from robot_hareket_adim d where d.hareket_id = (select id from h)),
  ss as (select greatest(1, ceil((select count(*) from adim)::numeric / (select n from ayar)))::integer as ss),
  sf as (select least(greatest((select istenen from ayar), 1), (select ss from ss)) as s),
  secim as (select d.* from adim d where d.sira > ((select s from sf) - 1) * (select n from ayar)
                                     and d.sira <= (select s from sf) * (select n from ayar))
  select case when exists (select 1 from h) then
    (select robot_hareket_ajan_json(x.id, null, (select izinli from izin)) from h x)
    || jsonb_build_object(
      'surum', 1,
      'adim_toplam', (select count(*) from adim),
      'gizli_toplam', (select count(*) from adim where gizli),
      'sayfa', (select s from sf),
      'n', (select n from ayar),
      'sayfa_sayisi', (select ss from ss),
      'adimlar', coalesce((select jsonb_agg(jsonb_build_array(d.ofset_sn, d.tur, d.aciklama, case when d.gizli then 1 else 0 end)
                                            order by d.sira) from secim d), '[]'::jsonb))
  end;
$$;

revoke all on function robot_hareket_oku(integer) from public;
revoke all on function robot_hareket_konusmali_oku(integer) from public;
revoke all on function robot_hareket_sahip_oku(text, integer) from public;
revoke all on function robot_hareket_ajan_oku(integer, integer) from public;
revoke all on function robot_hareket_log_oku(text, integer) from public;
grant execute on function robot_hareket_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_konusmali_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_sahip_oku(text, integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_ajan_oku(integer, integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_log_oku(text, integer) to anon, authenticated, service_role;

-- PostgREST'in şema önbelleği yeni fonksiyonları görsün (Supabase bunu DDL'de kendisi de yapar; zararsız).
notify pgrst, 'reload schema';

do $$ begin
  raise notice '0083 ✅ robot hareketi: ajan koşuları (rol · tuş · jeton · adım logu) · görünürlük (müşteri ↔ Recla) · ajan ve log okuyucusu (anon)';
end $$;
