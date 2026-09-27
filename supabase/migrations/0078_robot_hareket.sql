-- ============================================================================
-- 0078 — ROBOT HAREKETİ: /robots "Canlı hareket" defteri · anon'a yalnız okuma RPC'si
-- ============================================================================
-- Neden (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor,
--   yani sayfa aciliyor ama aktif calismiyor robotlar tonlarca is yapti, neden
--   kanitlamiyorsun aktif". Ölçüm (Bilinc/recla/kararlar-24eyl/robots-canli/OLCUM.md):
--   /robots 24 Eyl 10:02'de basılıp donmuş; veri yolu yok (fetch 0), CSP connect-src 'self'.
--
-- Kaynak izi (ham Masters, grep -F ile birebir):
--   XJUqWH34 · Proof Stack or Proof Proxy · 02-ALTYAZI-ASR-SES.txt:32
--     "And you've got process proof, which is your delivery framework,"
--   SJ9l98kf · Gearing Up For Launch · 01-EKRAN.md:271  "That is not a pitch. That is a paper trail."
--   a0GjG6td · AI Graph Engineering · 01-EKRAN.md:853   "Log everything - every action auditable"
--   zuZSOozp · The Power Of Showing Up · 00-ALTYAZI-en.vtt:5
--     "AI does not reward intelligence, it rewards presence."
--   Tablo/RPC/RLS biçimi derslerde YOK → [TÜRETİLDİ] (0077 deseni: tek yazıcı SECURITY DEFINER,
--   service_role'e grant, anon'a revoke).
--
-- ONARIM (24 Eyl 20:5x, PR #60 sınayıcı GEÇTİ sonrası, canlıya uygulanmadan önce):
--   D1 tur 'sinama' (akış sınaması · sonradan değiştirilen akış sürümü): okuyucunun s24 · g7 · toplam ·
--      dağılımları yalnız GERÇEK işi sayar; sinama24 · sinama7 · sinama_toplam ayrı döner.
--   D2 toplayıcı pakete yalnız son 30 günü koyar (en çok 4000); buradaki 5000 sınırı ikinci kapı.
--   D5 boş paket nabzı TAZELEMEZ: hiçbir iş görmeyen toplayıcı sayfaya "canlı" dedirtemez.
--
-- ŞEMA
--   robot_hareket_etiket  kod → (tr, en). Sayfada basılan TEK iş metni. Tohum aşağıda;
--                         tools/kur/hareket.py ETIKET ile birebir (test/robot-hareket.test.mjs ölçer).
--   robot_hareket         bir satır = bir hareket. SERBEST METİN SÜTUNU YOK: her sütun ya sayı,
--                         ya zaman, ya CHECK kümesi, ya etiket FK'si. Dal · sha · dizin adı · görev
--                         metni · model · maliyet · müşteri adı · e-posta · akış adı yazılamaz.
--   robot_hareket_nabiz   tek satır: toplayıcının son yazımı (sayfada "son güncelleme N dk önce").
--   robot_hareket_yaz()   TEK YAZICI (jsonb paket, hepsi-ya-hiç). Yalnız service_role/postgres
--                         (n8n "Robot Hareketi" akışı Postgres credential'ıyla çağırır).
--   robot_hareket_oku()   anon'a açık STABLE okuma → {son[n], sayac, son_yazim, simdi}.
--                         recla.app/robots/hareket.json → Vercel rewrite → PostgREST GET (aynı köken).
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_sinama.py (Supabase varsayılan yetkileri taklit edilir:
--          anon'a tablo ve fonksiyon yetkisi VERİLMİŞKEN bu dosya koşar; sonra anon'un tabloyu
--          okuyamadığı, yazıcıyı çağıramadığı, okuyucuyu çağırabildiği ölçülür) · calistir.sh
--   canlı: select robot_hareket_oku(5);    -- ilk toplamadan sonra son[] dolu, son_yazim dolu
--          curl -s 'https://recla.app/robots/hareket.json' | head -c 300
--
-- ## ROLLBACK
--   drop function if exists robot_hareket_oku(integer);
--   drop function if exists robot_hareket_yaz(jsonb);
--   drop table if exists robot_hareket_nabiz;
--   drop table if exists robot_hareket;
--   drop table if exists robot_hareket_etiket;
-- ============================================================================


-- ── 1 · etiket sözlüğü ──────────────────────────────────────────────────────
create table if not exists robot_hareket_etiket (
  kod text primary key check (kod ~ '^[a-z][a-z0-9_]{1,39}$'),
  tr  text not null check (length(tr) between 2 and 80),
  en  text not null check (length(en) between 2 and 80)
);

insert into robot_hareket_etiket (kod, tr, en) values
  ('denetim_fis', 'değişikliği fişiyle karşılaştırdı', 'checked a change against its brief'),
  ('ozdenetim', 'öz-denetim raporu', 'self-audit report'),
  ('site_olcum', 'canlı site ölçümü', 'live site measurement'),
  ('robot_gorev', 'bir görevi koştu', 'ran a task'),
  ('satis_teklif', 'teklif taslağı', 'proposal draft'),
  ('satis_gorusme', 'görüşme hazırlığı', 'call preparation'),
  ('satis_karne', 'görüşme karnesi', 'call scorecard'),
  ('satis_prova', 'görüşme provası', 'call rehearsal'),
  ('geo_teshis', 'yapay zekâ aramalarında görünürlük teşhisi', 'visibility check in AI search'),
  ('aday_arama', 'müşteri adayı arama', 'prospect search'),
  ('yayin_esit', 'canlı site son sürümle eşit', 'the live site matches the latest version'),
  ('yayin_bekliyor', 'yeni sürüm canlıya kuruluyor', 'a new version is being deployed'),
  ('birlesme_robot', 'testler yeşil, denetçi onayladı, birleştirdi', 'tests green, auditor approved, merged'),
  ('birlesme_insan', 'değişiklik birleşti', 'change merged'),
  ('is_kaydi', 'iş kaydı yazıldı', 'work record written'),
  ('akis_teshis_formu', 'teşhis formu işlendi', 'diagnosis form processed'),
  ('akis_isletme_teshisi', 'işletme teşhisi hazırlandı', 'business diagnosis prepared'),
  ('akis_sesli_ozet', 'sesli görüşme özeti yazıldı', 'voice call summary written'),
  ('akis_sesli_randevu', 'sesli asistan boş saatlere baktı', 'voice assistant checked open slots'),
  ('akis_sesli_gorusme', 'sitede sesli görüşme', 'voice call on the site'),
  ('akis_sinama', 'akış sınaması · gerçek iş sayılmaz', 'flow test · not counted as real work'),
  ('akis_eski_surum', 'akışın sonradan değiştirilen sürümü · gerçek iş sayılmaz', 'a flow version replaced later · not counted as real work'),
  ('akis_randevu', 'takvimden randevu kaydı', 'booking from the calendar'),
  ('akis_test_sayfasi', 'test sayfası cevabı kaydedildi', 'test page answer recorded'),
  ('akis_takip', 'sabah takip taslakları', 'morning follow-up drafts'),
  ('akis_yeniden_deneme', 'bekleyen mesajları yeniden deneme', 'retrying queued messages'),
  ('akis_eposta_giden', 'e-posta gönderimi', 'email sending'),
  ('akis_eposta_gelen', 'gelen e-posta işlendi', 'incoming email processed'),
  ('akis_eposta_teslim', 'e-posta teslim olayı', 'email delivery event'),
  ('akis_aday_arama', 'aday arama akışı', 'prospect search flow'),
  ('akis_aday_dogrulama', 'aday bilgisi doğrulama', 'prospect detail check'),
  ('akis_mesaj_gelen', 'gelen mesaj işlendi', 'incoming message processed'),
  ('akis_mesaj_giden', 'mesaj gönderimi', 'message sending'),
  ('akis_komut', 'komut paneli', 'command panel'),
  ('akis_diger', 'bir otomasyon akışı çalıştı', 'an automation flow ran')
on conflict (kod) do update set tr = excluded.tr, en = excluded.en;


-- ── 2 · hareket defteri ─────────────────────────────────────────────────────
-- Kümeler tools/kur/hareket.py ROBOT · TUR · SONUC · KAYNAK · KANIT ile birebir.
create table if not exists robot_hareket (
  id          text primary key check (id ~ '^[0-9a-f]{40}$'),
  zaman       timestamptz not null check (zaman >= '2026-01-01T00:00:00Z'),
  robot       text not null check (robot in ('organizasyon','site','satis','kurulum','musteri-bulma',
                                             'birlestirme','yayin','akis','insan')),
  tur         text not null check (tur in ('denetim','ozdenetim','kosu','birlesme','yayin',
                                           'akis_calismasi','kayit','sinama')),
  sonuc       text not null check (sonuc in ('gecti','kaldi','eksik','sapti','basarili','hata',
                                             'bekliyor','yarim','kaydedildi')),
  pr          integer check (pr between 1 and 99999),
  sure_sn     integer check (sure_sn between 0 and 604800),
  kanit_yolu  text check (kanit_yolu in ('/robots','/robots/hareket','/robots/organizasyon/log',
                                         '/robots/site/log','/robots/satis/log','/robots/kurulum/log',
                                         '/robots/musteri-bulma/log')),
  kaynak      text not null check (kaynak in ('git','kayit','akis')),
  etiket      text not null references robot_hareket_etiket(kod),
  yazildi     timestamptz not null default now(),
  guncellendi timestamptz not null default now()
);
create index if not exists robot_hareket_zaman_idx on robot_hareket (zaman desc, id);

create table if not exists robot_hareket_nabiz (
  tek         boolean primary key default true check (tek),
  son_yazim   timestamptz not null,
  gelen       integer not null check (gelen >= 0),
  yeni        integer not null check (yeni >= 0),
  guncellenen integer not null check (guncellenen >= 0)
);

-- Anon ve authenticated tabloya HİÇ dokunmaz (Supabase varsayılan yetkisi "grant all" verir; geri alınır).
alter table robot_hareket_etiket enable row level security;
alter table robot_hareket        enable row level security;
alter table robot_hareket_nabiz  enable row level security;
revoke all on table robot_hareket_etiket, robot_hareket, robot_hareket_nabiz from public, anon, authenticated;
grant select on table robot_hareket_etiket, robot_hareket, robot_hareket_nabiz to service_role;


-- ── 3 · tek yazıcı ──────────────────────────────────────────────────────────
-- p_paket = {"surum":1,"satirlar":[{id,zaman,robot,tur,sonuc,pr,sure_sn,kanit_yolu,kaynak,etiket}, …]}
-- Hepsi ya da hiç: bir satır bile kurala uymazsa istisna, hiçbir satır yazılmaz (hata metni DEĞER yankılamaz).
-- Aynı id ikinci kez gelirse yeni satır açılmaz; bir alan değiştiyse güncellenir (ör. "yarim" kalan
-- koşu sonra biterse, ya da toplayıcının sözlük eşlemesi düzelirse). Gelecekten zaman (10 dk tolerans)
-- reddedilir. kaynak ve id değişmez (id = sha1(kaynak:kaynak_kimliği)).
create or replace function robot_hareket_yaz(p_paket jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_satirlar jsonb;
  v_s        jsonb;
  v_i        integer := 0;
  v_anahtar  text;
  v_yeni     integer := 0;
  v_guncel   integer := 0;
  v_sonuc    text;
begin
  if jsonb_typeof(p_paket) is distinct from 'object' or (p_paket->>'surum') is distinct from '1' then
    raise exception 'robot_hareket_yaz: paket biçimi ya da sürümü tanınmadı';
  end if;
  v_satirlar := p_paket->'satirlar';
  if jsonb_typeof(v_satirlar) is distinct from 'array' then
    raise exception 'robot_hareket_yaz: satirlar dizi değil';
  end if;
  if jsonb_array_length(v_satirlar) > 5000 then
    raise exception 'robot_hareket_yaz: paket 5000 satırdan büyük';
  end if;

  for v_s in select value from jsonb_array_elements(v_satirlar) loop
    v_i := v_i + 1;
    if jsonb_typeof(v_s) is distinct from 'object' then
      raise exception 'robot_hareket_yaz: % . satır nesne değil', v_i;
    end if;
    for v_anahtar in select jsonb_object_keys(v_s) loop
      if v_anahtar not in ('id','zaman','robot','tur','sonuc','pr','sure_sn','kanit_yolu','kaynak','etiket') then
        raise exception 'robot_hareket_yaz: % . satırda beyaz liste dışı alan', v_i;
      end if;
    end loop;
    if (v_s->>'zaman') !~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$' then
      raise exception 'robot_hareket_yaz: % . satırda zaman biçimi dışı', v_i;
    end if;
    if (v_s->>'zaman')::timestamptz > now() + interval '10 minutes' then
      raise exception 'robot_hareket_yaz: % . satırın zamanı gelecekte', v_i;
    end if;
    -- Etiket açıkça denetlenir: aynı id ikinci kez gelince INSERT çakışmaya düşer ve FK yalnız
    -- güncellenen değerde koşar; açık denetim hatayı her durumda aynı yerden verir.
    if not exists (select 1 from robot_hareket_etiket e where e.kod = v_s->>'etiket') then
      raise exception 'robot_hareket_yaz: % . satırın etiketi sözlükte yok', v_i;
    end if;
    if jsonb_typeof(v_s->'pr') not in ('number','null') or jsonb_typeof(v_s->'sure_sn') not in ('number','null') then
      raise exception 'robot_hareket_yaz: % . satırda sayı alanı sayı değil', v_i;
    end if;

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
    if v_sonuc = 'yeni' then v_yeni := v_yeni + 1;
    elsif v_sonuc = 'guncel' then v_guncel := v_guncel + 1;
    end if;
    v_sonuc := null;
  end loop;

  -- D5: boş paket nabzı tazelemez (sayfa "canlı · N dk önce" yazısını yalnız iş gören toplayıcıdan alır).
  if v_i = 0 then
    return jsonb_build_object('gelen', 0, 'yeni', 0, 'guncellenen', 0, 'nabiz', 'degismedi');
  end if;

  insert into robot_hareket_nabiz (tek, son_yazim, gelen, yeni, guncellenen)
  values (true, now(), v_i, v_yeni, v_guncel)
  on conflict (tek) do update
     set son_yazim = excluded.son_yazim, gelen = excluded.gelen, yeni = excluded.yeni,
         guncellenen = excluded.guncellenen;

  return jsonb_build_object('gelen', v_i, 'yeni', v_yeni, 'guncellenen', v_guncel, 'son_yazim', now());
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 4 · okuyucu (anon) ──────────────────────────────────────────────────────
-- STABLE → PostgREST GET ile çağrılabilir: /rest/v1/rpc/robot_hareket_oku?n=30
-- id dönmez (kaynak kimliğinin özeti; sayfanın işine yaramaz). Gelecek zamanlı satır sayılmaz.
-- D1: s24 · g7 · toplam · ilk · tur · sonuc · robot yalnız GERÇEK iş (tur <> 'sinama'); sınama ayrı sayaçta.
-- son[] ikisini de listeler (liste seçilmez); satırın tur'u 'sinama' ise sayfa onu soluk ve etiketiyle basar.
create or replace function robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(n, 30), 1), 500) as n, now() as simdi),
  gecmis as (select h.* from robot_hareket h, ayar a where h.zaman <= a.simdi),
  son as (
    select g.zaman, g.robot, g.tur, g.sonuc, g.pr, g.sure_sn, g.kanit_yolu, g.kaynak, g.etiket, e.tr, e.en, g.id
      from gecmis g join robot_hareket_etiket e on e.kod = g.etiket
     order by g.zaman desc, g.id desc
     limit (select n from ayar)
  ),
  gercek as (select g.* from gecmis g where g.tur <> 'sinama'),
  sinama as (select g.* from gecmis g where g.tur = 'sinama'),
  hafta as (select g.* from gercek g, ayar a where g.zaman > a.simdi - interval '7 days')
  select jsonb_build_object(
    'surum', 1,
    'simdi', (select simdi from ayar),
    'son_yazim', (select son_yazim from robot_hareket_nabiz where tek),
    'son', coalesce((select jsonb_agg(jsonb_build_object(
              'zaman', s.zaman, 'robot', s.robot, 'tur', s.tur, 'sonuc', s.sonuc, 'pr', s.pr,
              'sure_sn', s.sure_sn, 'kanit_yolu', s.kanit_yolu, 'kaynak', s.kaynak, 'etiket', s.etiket,
              'tr', s.tr, 'en', s.en) order by s.zaman desc, s.id desc) from son s), '[]'::jsonb),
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
  );
$$;

revoke all on function robot_hareket_oku(integer) from public;
grant execute on function robot_hareket_oku(integer) to anon, authenticated, service_role;

do $$ begin
  raise notice '0078 ✅ robot hareketi: robot_hareket (serbest metin 0) · robot_hareket_yaz (service) · robot_hareket_oku (anon)';
end $$;
