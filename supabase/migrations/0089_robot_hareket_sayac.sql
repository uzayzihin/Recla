-- ============================================================================
-- 0089 — ROBOT HAREKETİ · SAYAÇ (S22 · D1): asla azalmayan toplamlar · anlık · dakika özeti · yazıcı sürüm 5
-- ============================================================================
-- Neden (kullanıcı, birebir; döküm 1495f1d1, 29 Eyl 05:26-05:27): "LOG EVERYTHING - EVERY ACTION AUDITABLE" · "dalga mi geciyorsun
--   son gunlerde milyonlarca hareket oldu bir sey degismiyor robots sayfasinda" · "25- CANLI PLANINDA MILYARLARCA CIKIYORDU O 4 GUN
--   ONCEKI PLAN SU AN 10 MILYARLARCA CIKMASI LAZIM". Plan (söz alıntısı DEĞİL): 25-CANLI-PLAN K21 · K22 · K24 · S22, sayaç asla eksilmez,
--   altındaki log zamanla arşivlenir (Context :427; oradaki 26 Eyl "birebir" sözünün döküm karşılığı yok, soz_topla bul 538 döküm: 0).
--   Ölçüm (29 Eyl 05:3x): /robots/hareket.json 7 günde 734 satır; aynı 7 günde dökümlerde 88.759 tekil araç çağrısı, 18,45 milyar
--   tekil jeton. /robots/sayac.json ve /robots/anlik.json 404: S22 hiç başlatılmamıştı (0084-0086 hiçbir dalda yok).
--
-- Kaynak izi (ham Masters, grep -F):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34:15 · "I don't recommend any of you pretend that something is implemented when it isn't."
--     → okunmamış kaynağın birimi YAZILMAZ (0 değil); tablo boşken okuyucu boş nesne döner, sayfa basılı hâlde kalır.
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078/0082/0083/0088 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız STABLE okuma).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ: 0078/0082/0083/0088'e bağlı her şey değişmeden çalışır; tablo, sütun, satır SİLİNMEZ):
--   1 · robot_hareket_sayac (birim → değer) + robot_hareket_sayac_kaynak ((kaynak, birim) → değer): YALNIZ SAYI, kapalı küme
--       (tools/kur/hareket_sayac.py BIRIM · KAYNAK · KAYNAK_BIRIM ile birebir; test/hareket-sayac.test.mjs eşliği ölçer).
--       SAYAÇ YALNIZ ARTAR: yazıcı TOPLAMI KÜÇÜLTEN paketi REDDEDER (hepsi ya da hiç); eksilten güncelleme, anahtar değişimi, silme ve
--       truncate TETİKLE reddedilir (K22 "sayaç asla eksilmez": döküm arşivlense, silinse de sayı düşmez).
--   2 · robot_hareket_sayac_nabiz (tek satır): ölçüm zamanı (yalnız ileri gider) · ilk gün · kaynak durumu (okundu | okunamadi | kurulmadi).
--   3 · robot_hareket_anlik (tek satır, her turda değişir; azalabilir): şu an koşan SINIF SINIF (K25 · 25-CANLI-PLAN:453 · :514; şef
--       kararı 29 Eyl 17:1x: surec · ust_oturum · alt_ajan · is_akisi · masaustu · robot · denetci · akis_aktif · zamanli · saglik · sekme;
--       ps alt sınırdır, toplayıcının kapısı koşan < ps'i durdurur) · ölçülemeyen sınıfların KODU (olculemedi: 0 yazılmaz, toplama girmez;
--       koşan ile kesişmez) · son 60 sn (çağrı · yanıt · jeton). Yalnız kapalı küme kodu + sayı; hesap adı, yol, kimlik YOK.
--       Eski ölçüm yenisinin üstüne yazılmaz.
--   4 · robot_hareket_dakika: hareket akışının dakikalık özeti ((dakika, sınıf H1-H4, rol) → sayı), greatest() ile, yalnız artar.
--       Rol kapalı kümeden (hareket.py ROL + KAYIT_ROBOT + üst oturum · masaüstü · robot); komut, yol, oturum kimliği HİÇBİR sütunda yok.
--   5 · robot_hareket_yaz(jsonb): sürüm 5 = sayaç + kaynak kırılımı + durum + anlık + dakika. Sürüm 1-4 AYNEN 0088 yazıcısına
--       (robot_hareket_yaz4: adı değişti, gövdesi AYNI) gider. Hata metni DEĞER yankılamaz (0082 kuralı; küme adı yankılanabilir).
--   6 · okuyucular (anon, STABLE): robot_hareket_sayac_oku() → /robots/sayac.json · robot_hareket_anlik_oku() → /robots/anlik.json
--       (vercel.json rewrite, aynı köken; CSP connect-src 'self' değişmez). İkisi de "yazici": 5 yazar: toplayıcı sürüm 5'e buradan geçer.
--       0088'in okuyucuları (robot_hareket_oku · …) DEĞİŞMEZ ("yazici": 4 kalır): 29 Eyl'de 149 commit geride koşan toplayıcı klonu
--       sürüm 4'ten düşmez.
--
-- SIRA (şef): PR birleşir → 0089 canlıya (AYRI "evet") → toplayıcı klonu main'e çekilir (git pull --ff-only) → sonraki turda
--   hareket-topla.sh hareket_sayac.py --gonder'i koşar; /robots/sayac.json okuyucusu "yazici": 5 dediği için paket gider. 0089
--   uygulanmadan toplayıcı sayaç GÖNDERMEZ ("sayaç GÖNDERİLMEDİ: okuyucu 404 döndü") ve sayfa basılı son durumda kalır.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_sayac_sinama.py (shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088 + 0089 ×2)
--   canlı: curl -s https://recla.app/robots/sayac.json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["yazici"], d["birim"].get("jeton"))'
--
-- ## ROLLBACK (sıra önemli; sayaçlar kaybolur, önce yedek: select * from robot_hareket_sayac)
--   drop function if exists robot_hareket_sayac_oku(); drop function if exists robot_hareket_anlik_oku();
--   drop function if exists robot_hareket_yaz(jsonb); alter function robot_hareket_yaz4(jsonb) rename to robot_hareket_yaz;
--   grant execute on function robot_hareket_yaz(jsonb) to service_role;
--   alter table robot_hareket_sayac disable trigger user; alter table robot_hareket_sayac_kaynak disable trigger user;
--   alter table robot_hareket_dakika disable trigger user;
--   drop table if exists robot_hareket_dakika, robot_hareket_anlik, robot_hareket_sayac_nabiz, robot_hareket_sayac_kaynak, robot_hareket_sayac;
--   drop function if exists robot_hareket_sayac_eksilmez();
-- ============================================================================


-- ── 1 · sayaç tabloları (kümeler tools/kur/hareket_sayac.py ile birebir) ──
create table if not exists robot_hareket_sayac (
  birim       text primary key check (birim in ('jeton','jeton_okunan','jeton_yazilan','yanit','cagri','arac_adi','dokum','kosu',
                                                'oturum','git_satir','git_commit','eylem','akis_calismasi','arsiv_dosya')),
  deger       bigint not null check (deger between 0 and 1000000000000000),
  ilk         timestamptz not null default now(),
  guncellendi timestamptz not null default now()
);

create table if not exists robot_hareket_sayac_kaynak (
  kaynak      text not null check (kaynak in ('oturum','masaustu','robot','eylem','git','akis','arsiv')),
  birim       text not null check (birim in ('jeton','jeton_okunan','jeton_yazilan','yanit','cagri','arac_adi','dokum','kosu',
                                              'oturum','git_satir','git_commit','eylem','akis_calismasi','arsiv_dosya')),
  deger       bigint not null check (deger between 0 and 1000000000000000),
  ilk         timestamptz not null default now(),
  guncellendi timestamptz not null default now(),
  primary key (kaynak, birim),
  constraint robot_hareket_sayac_kaynak_eslesme check (
    (kaynak in ('oturum','masaustu','robot') and birim in ('jeton','jeton_okunan','jeton_yazilan','yanit','cagri','dokum','kosu','oturum'))
    or (kaynak = 'eylem' and birim = 'eylem') or (kaynak = 'git' and birim in ('git_satir','git_commit'))
    or (kaynak = 'akis' and birim = 'akis_calismasi') or (kaynak = 'arsiv' and birim = 'arsiv_dosya'))
);

create table if not exists robot_hareket_sayac_nabiz (
  tek          boolean primary key default true check (tek),
  olcum_zamani timestamptz not null,
  ilk_gun      date,
  durum        jsonb not null default '{}'::jsonb,
  guncellendi  timestamptz not null default now()
);

create table if not exists robot_hareket_anlik (
  tek          boolean primary key default true check (tek),
  olcum_zamani timestamptz not null,
  kosan        jsonb not null,
  olculemedi   jsonb not null default '[]'::jsonb check (jsonb_typeof(olculemedi) = 'array'),
  son60        jsonb not null,
  kosan_sn     integer not null check (kosan_sn between 1 and 86400),
  pencere_sn   integer not null check (pencere_sn between 1 and 86400),
  guncellendi  timestamptz not null default now()
);

create table if not exists robot_hareket_dakika (
  dk          timestamptz not null check (date_trunc('minute', dk) = dk),
  sinif       text not null check (sinif in ('H1','H2','H3','H4')),
  rol         text not null check (rol in ('ust_oturum','masaustu','robot','kaynak-okuyucu','soguk-okur','yazim','birlestirici',
    'denetci','curutucu','sinayici','is-akisi','kod','olcum','arastirma','sayfa-okuyucu','konusma-okuyucu','kanit-toplayici',
    'envanter','tasarim','planlama','genel','organizasyon','site','satis','kurulum','musteri-bulma')),
  sayi        bigint not null check (sayi between 1 and 1000000000),
  ilk         timestamptz not null default now(),
  guncellendi timestamptz not null default now(),
  primary key (dk, sinif, rol)
);
create index if not exists robot_hareket_dakika_dk_idx on robot_hareket_dakika (dk desc);

alter table robot_hareket_sayac enable row level security;
alter table robot_hareket_sayac_kaynak enable row level security;
alter table robot_hareket_sayac_nabiz enable row level security;
alter table robot_hareket_anlik enable row level security;
alter table robot_hareket_dakika enable row level security;
revoke all on table robot_hareket_sayac, robot_hareket_sayac_kaynak, robot_hareket_sayac_nabiz, robot_hareket_anlik,
  robot_hareket_dakika from public, anon, authenticated;
grant select on table robot_hareket_sayac, robot_hareket_sayac_kaynak, robot_hareket_sayac_nabiz, robot_hareket_anlik,
  robot_hareket_dakika to service_role;

-- Sayaç yalnız artar: eksilten güncelleme, anahtar değişimi, silme, truncate reddedilir (yazıcı küçülen paketi zaten reddeder; bu tetik
-- ikinci emniyet, service_role dahil). Argüman: değer sütununun adı (deger | sayi).
create or replace function robot_hareket_sayac_eksilmez()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare
  v_alan text := tg_argv[0];
  v_n    jsonb;
  v_o    jsonb;
begin
  if tg_op = 'DELETE' or tg_op = 'TRUNCATE' then
    raise exception '%: sayaç silinmez (ekle-yalnız)', tg_table_name;
  end if;
  v_n := to_jsonb(new);
  v_o := to_jsonb(old);
  if (v_n->>v_alan)::numeric < (v_o->>v_alan)::numeric then
    raise exception '%: sayaç eksilmez', tg_table_name;
  end if;
  if (v_n - v_alan - 'guncellendi') is distinct from (v_o - v_alan - 'guncellendi') then
    raise exception '%: sayacın anahtarı değişmez', tg_table_name;
  end if;
  return new;
end $$;
revoke all on function robot_hareket_sayac_eksilmez() from public, anon, authenticated;

drop trigger if exists robot_hareket_sayac_eksilmez_satir on robot_hareket_sayac;
create trigger robot_hareket_sayac_eksilmez_satir before update or delete on robot_hareket_sayac
  for each row execute function robot_hareket_sayac_eksilmez('deger');
drop trigger if exists robot_hareket_sayac_eksilmez_tablo on robot_hareket_sayac;
create trigger robot_hareket_sayac_eksilmez_tablo before truncate on robot_hareket_sayac
  for each statement execute function robot_hareket_sayac_eksilmez('deger');
drop trigger if exists robot_hareket_sayac_kaynak_eksilmez_satir on robot_hareket_sayac_kaynak;
create trigger robot_hareket_sayac_kaynak_eksilmez_satir before update or delete on robot_hareket_sayac_kaynak
  for each row execute function robot_hareket_sayac_eksilmez('deger');
drop trigger if exists robot_hareket_sayac_kaynak_eksilmez_tablo on robot_hareket_sayac_kaynak;
create trigger robot_hareket_sayac_kaynak_eksilmez_tablo before truncate on robot_hareket_sayac_kaynak
  for each statement execute function robot_hareket_sayac_eksilmez('deger');
drop trigger if exists robot_hareket_dakika_eksilmez_satir on robot_hareket_dakika;
create trigger robot_hareket_dakika_eksilmez_satir before update or delete on robot_hareket_dakika
  for each row execute function robot_hareket_sayac_eksilmez('sayi');
drop trigger if exists robot_hareket_dakika_eksilmez_tablo on robot_hareket_dakika;
create trigger robot_hareket_dakika_eksilmez_tablo before truncate on robot_hareket_dakika
  for each statement execute function robot_hareket_sayac_eksilmez('sayi');


-- ── 5 · yazıcı: sürüm 5 (0088 yazıcısı robot_hareket_yaz4 adıyla, gövdesi aynı) ──
do $$
begin
  if to_regprocedure('public.robot_hareket_yaz4(jsonb)') is null then
    alter function robot_hareket_yaz(jsonb) rename to robot_hareket_yaz4;
  end if;
end $$;
revoke all on function robot_hareket_yaz4(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz4(jsonb) to service_role;

create or replace function robot_hareket_yaz(p_paket jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  c_birim   constant text[] := array['jeton','jeton_okunan','jeton_yazilan','yanit','cagri','arac_adi','dokum','kosu','oturum',
                                     'git_satir','git_commit','eylem','akis_calismasi','arsiv_dosya'];
  c_kaynak  constant text[] := array['oturum','masaustu','robot','eylem','git','akis','arsiv'];
  c_kosan   constant text[] := array['surec','ust_oturum','alt_ajan','is_akisi','masaustu','robot','denetci','akis_aktif','zamanli',
                                     'saglik','sekme'];
  c_son60   constant text[] := array['cagri','yanit','jeton'];
  v_anahtar text;
  v_k       text;
  v_d       jsonb;
  v_b       text;
  v_v       jsonb;
  v_x       jsonb;
  v_n       bigint;
  v_eski    bigint;
  v_gelen   integer := 0;
  v_artan   integer := 0;
  v_i       integer := 0;
  v_yeni    integer := 0;
  v_guncel  integer := 0;
  v_ekli    boolean;
  v_kisit   text;
  v_olcum   timestamptz;
  v_ilk     date;
  v_anlik   jsonb;
begin
  if jsonb_typeof(p_paket) is distinct from 'object' or (p_paket->>'surum') is distinct from '5' then
    return robot_hareket_yaz4(p_paket);                                     -- sürüm 1 · 2 · 3 · 4 (ve tanınmayan): 0088 aynen
  end if;
  for v_anahtar in select jsonb_object_keys(p_paket) loop
    if v_anahtar not in ('surum', 'olcum_zamani', 'ilk_gun', 'sayac', 'sayac_kaynak', 'durum', 'anlik', 'dakika') then
      raise exception 'robot_hareket_yaz: pakette beyaz liste dışı üst alan';
    end if;
  end loop;

  -- ölçüm zamanı (ISO, saat dilimli) · ilk gün
  if jsonb_typeof(p_paket->'olcum_zamani') is distinct from 'string'
     or (p_paket->>'olcum_zamani') !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$' then
    raise exception 'robot_hareket_yaz: ölçüm zamanı biçim dışı';
  end if;
  v_olcum := (p_paket->>'olcum_zamani')::timestamptz;
  if v_olcum > now() + interval '10 minutes' then
    raise exception 'robot_hareket_yaz: ölçüm zamanı gelecekte';
  end if;
  if coalesce(jsonb_typeof(p_paket->'ilk_gun'), 'null') <> 'null' then
    if jsonb_typeof(p_paket->'ilk_gun') <> 'string' or (p_paket->>'ilk_gun') !~ '^\d{4}-\d\d-\d\d$' then
      raise exception 'robot_hareket_yaz: ilk gün biçim dışı';
    end if;
    v_ilk := (p_paket->>'ilk_gun')::date;
  end if;

  -- sayaç: birim kümeden, değer tamsayı; YAYINDAKİNDEN KÜÇÜK TEK DEĞER BÜTÜN PAKETİ REDDEDER (sayaç asla azalmaz)
  if jsonb_typeof(p_paket->'sayac') is distinct from 'object' then
    raise exception 'robot_hareket_yaz: sayaç nesne değil';
  end if;
  for v_b, v_v in select key, value from jsonb_each(p_paket->'sayac') loop
    if not (v_b = any(c_birim)) then
      raise exception 'robot_hareket_yaz: sayaçta küme dışı birim';
    end if;
    if jsonb_typeof(v_v) is distinct from 'number' or (v_v::text) !~ '^\d{1,16}$' or (v_v::text)::numeric > 1000000000000000 then
      raise exception 'robot_hareket_yaz: sayaç değeri tamsayı değil ya da aralık dışı (%)', v_b;
    end if;
    v_n := (v_v::text)::bigint;
    select deger into v_eski from robot_hareket_sayac where birim = v_b;
    if v_eski is not null and v_n < v_eski then
      raise exception 'robot_hareket_yaz: % toplamı yayındakinden küçük (sayaç asla azalmaz)', v_b;
    end if;
    v_gelen := v_gelen + 1;
    if v_eski is null or v_n > v_eski then
      v_artan := v_artan + 1;
      insert into robot_hareket_sayac as s (birim, deger) values (v_b, v_n)
      on conflict (birim) do update set deger = excluded.deger, guncellendi = now() where excluded.deger > s.deger;
    end if;
    v_eski := null;
  end loop;

  -- kaynak kırılımı: aynı kural
  if coalesce(jsonb_typeof(p_paket->'sayac_kaynak'), 'null') <> 'null' then
    if jsonb_typeof(p_paket->'sayac_kaynak') <> 'object' then
      raise exception 'robot_hareket_yaz: kaynak kırılımı nesne değil';
    end if;
    for v_k, v_d in select key, value from jsonb_each(p_paket->'sayac_kaynak') loop
      if not (v_k = any(c_kaynak)) or jsonb_typeof(v_d) is distinct from 'object' then
        raise exception 'robot_hareket_yaz: kaynak kırılımında küme dışı kaynak';
      end if;
      for v_b, v_v in select key, value from jsonb_each(v_d) loop
        if not (v_b = any(c_birim)) then
          raise exception 'robot_hareket_yaz: kaynak kırılımında küme dışı birim';
        end if;
        if jsonb_typeof(v_v) is distinct from 'number' or (v_v::text) !~ '^\d{1,16}$' or (v_v::text)::numeric > 1000000000000000 then
          raise exception 'robot_hareket_yaz: kaynak kırılımında değer tamsayı değil (% · %)', v_k, v_b;
        end if;
        v_n := (v_v::text)::bigint;
        select deger into v_eski from robot_hareket_sayac_kaynak where kaynak = v_k and birim = v_b;
        if v_eski is not null and v_n < v_eski then
          raise exception 'robot_hareket_yaz: % · % toplamı yayındakinden küçük (sayaç asla azalmaz)', v_k, v_b;
        end if;
        begin
          insert into robot_hareket_sayac_kaynak as s (kaynak, birim, deger) values (v_k, v_b, v_n)
          on conflict (kaynak, birim) do update set deger = excluded.deger, guncellendi = now() where excluded.deger > s.deger;
        exception when check_violation then
          raise exception 'robot_hareket_yaz: kaynak kırılımında kaynak ile birim eşleşmiyor (% · %)', v_k, v_b;
        end;
        v_eski := null;
      end loop;
    end loop;
  end if;

  -- kaynak durumu
  if jsonb_typeof(p_paket->'durum') is distinct from 'object' then
    raise exception 'robot_hareket_yaz: kaynak durumu nesne değil';
  end if;
  for v_k, v_v in select key, value from jsonb_each(p_paket->'durum') loop
    if not (v_k = any(c_kaynak)) or jsonb_typeof(v_v) is distinct from 'string' or (v_v#>>'{}') not in ('okundu', 'okunamadi', 'kurulmadi') then
      raise exception 'robot_hareket_yaz: kaynak durumu beyaz liste dışı';
    end if;
  end loop;
  insert into robot_hareket_sayac_nabiz as n (tek, olcum_zamani, ilk_gun, durum) values (true, v_olcum, v_ilk, p_paket->'durum')
  on conflict (tek) do update set olcum_zamani = excluded.olcum_zamani, ilk_gun = coalesce(least(n.ilk_gun, excluded.ilk_gun), n.ilk_gun, excluded.ilk_gun),
                                  durum = excluded.durum, guncellendi = now()
   where excluded.olcum_zamani >= n.olcum_zamani;

  -- anlık: yalnız beklenen alanlar, yalnız sayı; eski ölçüm yenisinin üstüne yazılmaz
  v_anlik := p_paket->'anlik';
  if jsonb_typeof(v_anlik) is distinct from 'object' then
    raise exception 'robot_hareket_yaz: anlık nesne değil';
  end if;
  for v_anahtar in select jsonb_object_keys(v_anlik) loop
    if v_anahtar not in ('kosan', 'olculemedi', 'son60', 'kosan_sn', 'pencere_sn') then
      raise exception 'robot_hareket_yaz: anlıkta beyaz liste dışı alan';
    end if;
  end loop;
  if jsonb_typeof(v_anlik->'kosan') is distinct from 'object' or jsonb_typeof(v_anlik->'son60') is distinct from 'object' then
    raise exception 'robot_hareket_yaz: anlıkta koşan ya da son 60 sn nesne değil';
  end if;
  for v_b, v_v in select key, value from jsonb_each(v_anlik->'kosan') loop
    if not (v_b = any(c_kosan)) or jsonb_typeof(v_v) is distinct from 'number' or (v_v::text) !~ '^\d{1,7}$' then
      raise exception 'robot_hareket_yaz: anlıkta koşan kümesi dışı';
    end if;
  end loop;
  -- ölçülemeyen sınıflar: kapalı kümeden, tekrarsız, koşan ile kesişmez (bir sınıf ya sayılır ya ölçülemeyendir; 0 yazılmaz)
  if coalesce(jsonb_typeof(v_anlik->'olculemedi'), 'array') <> 'array' then
    raise exception 'robot_hareket_yaz: anlıkta ölçülemeyen listesi dizi değil';
  end if;
  if exists (select 1 from jsonb_array_elements(coalesce(v_anlik->'olculemedi', '[]'::jsonb)) e
              where jsonb_typeof(e) <> 'string' or not ((e#>>'{}') = any(c_kosan)) or (v_anlik->'kosan') ? (e#>>'{}'))
     or (select count(*) <> count(distinct e#>>'{}') from jsonb_array_elements(coalesce(v_anlik->'olculemedi', '[]'::jsonb)) e) then
    raise exception 'robot_hareket_yaz: anlıkta ölçülemeyen listesi kümesi dışı';
  end if;
  for v_b, v_v in select key, value from jsonb_each(v_anlik->'son60') loop
    if not (v_b = any(c_son60)) or jsonb_typeof(v_v) is distinct from 'number' or (v_v::text) !~ '^\d{1,16}$' then
      raise exception 'robot_hareket_yaz: anlıkta son 60 sn kümesi dışı';
    end if;
  end loop;
  if jsonb_typeof(v_anlik->'kosan_sn') is distinct from 'number' or ((v_anlik->>'kosan_sn')) !~ '^\d{1,5}$'
     or jsonb_typeof(v_anlik->'pencere_sn') is distinct from 'number' or ((v_anlik->>'pencere_sn')) !~ '^\d{1,5}$' then
    raise exception 'robot_hareket_yaz: anlık penceresi biçim dışı';
  end if;
  begin
    insert into robot_hareket_anlik as a (tek, olcum_zamani, kosan, olculemedi, son60, kosan_sn, pencere_sn)
    values (true, v_olcum, v_anlik->'kosan', coalesce(v_anlik->'olculemedi', '[]'::jsonb), v_anlik->'son60',
            (v_anlik->>'kosan_sn')::integer, (v_anlik->>'pencere_sn')::integer)
    on conflict (tek) do update set olcum_zamani = excluded.olcum_zamani, kosan = excluded.kosan, olculemedi = excluded.olculemedi,
                                    son60 = excluded.son60, kosan_sn = excluded.kosan_sn, pencere_sn = excluded.pencere_sn,
                                    guncellendi = now()
     where excluded.olcum_zamani >= a.olcum_zamani;
  exception when check_violation then
    raise exception 'robot_hareket_yaz: anlık penceresi aralık dışı';
  end;

  -- dakika özeti: biçim burada, küme ve aralık tablonun CHECK'inde. Tek yakalayıcı: hata satır sırasını ve kısıtın ADINI taşır.
  if coalesce(jsonb_typeof(p_paket->'dakika'), 'null') <> 'null' then
    if jsonb_typeof(p_paket->'dakika') <> 'array' or jsonb_array_length(p_paket->'dakika') > 5000 then
      raise exception 'robot_hareket_yaz: dakika dizi değil ya da 5000''den uzun';
    end if;
    begin
      for v_x in select value from jsonb_array_elements(p_paket->'dakika') loop
        v_i := v_i + 1;
        if jsonb_typeof(v_x) is distinct from 'array' or jsonb_array_length(v_x) <> 4
           or jsonb_typeof(v_x->0) <> 'string' or jsonb_typeof(v_x->1) <> 'string' or jsonb_typeof(v_x->2) <> 'string'
           or jsonb_typeof(v_x->3) <> 'number' or (v_x->>0) !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:00[+-]\d\d:\d\d$'
           or ((v_x->3)::text) !~ '^\d{1,10}$' then
          raise exception 'robot_hareket_yaz: % . dakika satırı biçim dışı', v_i;
        end if;
        if (v_x->>0)::timestamptz > now() + interval '10 minutes' then
          raise exception 'robot_hareket_yaz: % . dakika satırı gelecekte', v_i;
        end if;
        insert into robot_hareket_dakika as d (dk, sinif, rol, sayi)
        values ((v_x->>0)::timestamptz, v_x->>1, v_x->>2, ((v_x->3)::text)::bigint)
        on conflict (dk, sinif, rol) do update set sayi = greatest(d.sayi, excluded.sayi), guncellendi = now()
         where excluded.sayi > d.sayi
        returning (xmax = 0) into v_ekli;
        if v_ekli is true then v_yeni := v_yeni + 1;
        elsif v_ekli is false then v_guncel := v_guncel + 1;
        end if;
        v_ekli := null;
      end loop;
    exception
      when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range
        or datetime_field_overflow or invalid_datetime_format or unique_violation then
        get stacked diagnostics v_kisit = constraint_name;
        raise exception 'robot_hareket_yaz: % . dakika satırı kısıta uymuyor%', v_i,
          case when coalesce(v_kisit, '') <> '' then ' (' || v_kisit || ')' else '' end;
    end;
  end if;

  return jsonb_build_object('surum', 5, 'sayac_gelen', v_gelen, 'sayac_artan', v_artan, 'dakika_gelen', v_i,
                            'dakika_yeni', v_yeni, 'dakika_guncellenen', v_guncel);
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 6 · okuyucular (anon, STABLE): yalnız sayı · zaman · küme kodu ──
-- /robots/sayac.json. Tablo boşken birim {} döner (0 uydurulmaz); "yazici": 5 toplayıcının sürüm yoklamasıdır.
create or replace function robot_hareket_sayac_oku()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with n as (select olcum_zamani, ilk_gun, durum from robot_hareket_sayac_nabiz where tek)
  select jsonb_build_object(
    'surum', 1,
    'yazici', 5,
    'olcum_zamani', (select olcum_zamani from n),
    'ilk_gun', (select ilk_gun from n),
    'guncellendi', (select max(guncellendi) from robot_hareket_sayac),
    'birim', coalesce((select jsonb_object_agg(birim, deger) from robot_hareket_sayac), '{}'::jsonb),
    'kaynak', coalesce((select jsonb_object_agg(kaynak, d) from (select kaynak, jsonb_object_agg(birim, deger) d
                                                                   from robot_hareket_sayac_kaynak group by kaynak) x), '{}'::jsonb),
    'durum', coalesce((select durum from n), '{}'::jsonb));
$$;

-- /robots/anlik.json: şu an koşan (sınıf sınıf) + ölçülemeyen sınıfların kodu + son 60 sn (son ölçümün) + son 60 dakikanın dakika özeti.
create or replace function robot_hareket_anlik_oku()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with a as (select olcum_zamani, kosan, olculemedi, son60, kosan_sn, pencere_sn from robot_hareket_anlik where tek)
  select jsonb_build_object(
    'surum', 1,
    'yazici', 5,
    'simdi', now(),
    'olcum_zamani', (select olcum_zamani from a),
    'kosan_sn', (select kosan_sn from a),
    'pencere_sn', (select pencere_sn from a),
    'kosan', coalesce((select kosan from a), '{}'::jsonb),
    'kosan_toplam', coalesce((select sum((e.value#>>'{}')::bigint) from a, jsonb_each(a.kosan) e), 0),
    'olculemedi', coalesce((select olculemedi from a), '[]'::jsonb),
    'son60', coalesce((select son60 from a), '{}'::jsonb),
    'dakika', coalesce((select jsonb_agg(jsonb_build_array(d.dk, d.sinif, d.rol, d.sayi) order by d.dk, d.sinif, d.rol)
                          from robot_hareket_dakika d where d.dk > now() - interval '60 minutes'), '[]'::jsonb));
$$;

revoke all on function robot_hareket_sayac_oku() from public;
revoke all on function robot_hareket_anlik_oku() from public;
grant execute on function robot_hareket_sayac_oku() to anon, authenticated, service_role;
grant execute on function robot_hareket_anlik_oku() to anon, authenticated, service_role;

do $$ begin raise notice '0089 ✅ robot_hareket_sayac + anlık + dakika + yazıcı sürüm 5 (0088 yazıcısı yaz4 olarak aynen)'; end $$;
