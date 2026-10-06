-- ============================================================================
-- 0101 · PCS B2B MONEY IN kaydı · abonelik + ödeme (ayrı tablo) + yönetici izi
-- ============================================================================
-- TASLAK · CANLIYA UYGULANMADI. Canlı veritabanına eklenmesi kullanıcının "evet" sözünü bekler
-- (plan-anlik/20261005-APP-YAPIM-PLANI-SONUC.md §4 D2). Numara: main son 0098; 0099 PR #149'da;
-- 0100 iki yerel taslakta (robot/g20-ucretli-yollar · robot/n8n-teshis-model) → 0101. Birleşme
-- anında yeniden sayılır. 0098'e bağlıdır (pcs_yonetici_mi · isletme_rolu).
--
-- Kullanıcı (31-RECLA-NEDIR, 5 Eki): PCS Yazılım için B2B MONEY IN. Fiyat: aylık abonelik, taban
-- 5.000 $ (hafıza fiyat-5000-referans, 30 Eyl · 2 Eki); referans başına ×0,9 → tutara alt sınır konmaz.
--
-- Ders (ham kaynak, Masters/…):
--  · sfPMDbIt Logistics - Operator Dashboard ASR:108-109 "multi-tenant SaaS product where each taxi or
--    logistic company gets its own organization and dashboard … charge three to four thousand dollars
--    a month for per client." → işletme başına bir aylık abonelik satırı.
--    · ASR:70-72 RLS politikası yazılır, sonra tablo tablo doğrulanır → yapı denetimi + sınama.
--  · 01M0TCVHV3YN5PDFNJ1ZVMPR38 Example Student Sales Call #001 ASR:591 "custom pricing to our clients"
--    · ASR:595 "let me just double check that on my end" → ödeme 'alindi' yalnız yöneticinin kendi
--    tarafında doğrulayıp işaretlemesiyle olur; tutar işletmeye göre (custom) yazılır.
--
-- Kararlar:
--  · Ödeme ayrı tablodadır (odemeler). Patron/çalışana tablo yetkisi 0, politika 0: hiçbir sütunu
--    okuyamaz (has_column_privilege ile göç sonunda ölçülür; hafıza 20261002-SUPABASE-RLS-SONUC.md:10).
--  · Patron yalnız aboneligim() ile kendi işletmesinin abonelik DURUMUNU görür. Tutar, para birimi,
--    plan kodu, ödeme dönmez. Mağaza kuralı (plan-anlik/20261005-MAGAZA-PLANI-SONUC.md:12, :109):
--    uygulamada fiyat 0. Çalışan ve rolsüz hesap 0 satır alır.
--  · IBAN numarası hiçbir sütunda yok. Yöntem yalnız 'IBAN' etiketi. Serbest metin olan tek sütun
--    kanit_ref: metinde_iban_var() önce Unicode'u katlar (NFKC → tam genişlik harf/rakam ASCII; Arap-Hint ·
--    Doğu Arap-Hint · Devanagari rakamları → 0-9; Kiril/Yunan benzer büyük-küçük harfler → Latin), sonra
--    harf/rakam dışını atar (boşluk · tire · nokta · eğik çizgi · alt çizgi · NBSP), sonra (a) TR + 24 hane,
--    (b) ülke kodu + kayıt uzunluğunda mod-97 geçerli IBAN, (c) ülke kodsuz 24 hanelik TR gövdesi (rezerv
--    hane 0 + 'TR' ile mod-97 geçerli) arar; biri varsa RET. Mod-97 ISO 13616; ülke uzunlukları SWIFT IBAN
--    Registry'den birebir (aşağıda kaynak). EFT/FAST/dekont referansı ve Türkçe metin geçer (sınama 70-73, 83).
--    plan sütunu rakam taşımaz. (Denetçi 152 ✗1: yalnız boşluk/tire atan süzgeç 7 kanaldan IBAN kabul
--    ediyordu; 2. tur: HN eksikti, Unicode kaçışları geçiyordu.)
--  · Yazım: PCS yöneticisi security definer RPC'lerle; sunucu (service_role) doğrudan SELECT/INSERT/
--    UPDATE. DELETE ve TRUNCATE her rolde RET (tetikleyici, ENABLE ALWAYS → replica kipinde de koşar).
--    Düzeltme = durum değişimi.
--  · İz events'e YAZILMAZ: 0098 sonrası events_owner_select işletmenin bütün üyelerine açık; events'e
--    yazılsaydı çalışan tutarı görürdü. İz, yalnız service_role'ün okuduğu ekleme kaydıdır
--    (pcs_money_in_izi; "Log everything - every action auditable", a0GjG6td kareler-ocr.jsonl:7568).
--  · owners.plan / stripe_* ve upgrade_requests'e DOKUNULMAZ. /app'teki Classic/Pro/Business ekranı
--    (app/index.html, owners.plan) bu kayda prototipte geçer; o sütunun patron yazımı 0094 taslağının
--    konusudur. Ekran metni SM yazım sürecinden gelir.
--  · İşletme silinirse kayıt kalmalı: owners'a yabancı anahtar on delete restrict.
-- ============================================================================

-- ── 0 · IBAN süzgeci (check kısıtlarından önce) ──────────────────────────────
create or replace function iban_mod97_gecerli(p text) returns boolean
language plpgsql immutable strict
set search_path = pg_catalog
as $$
declare v text := substr(p, 5) || substr(p, 1, 4); r int := 0; c text; d text;
begin
  if p !~ '^[A-Z]{2}[0-9]{2}[0-9A-Z]{11,30}$' then return false; end if;
  foreach c in array regexp_split_to_array(v, '') loop
    d := case when c ~ '[0-9]' then c else (ascii(c) - 55)::text end;   -- A=10 … Z=35
    r := ((r::bigint * (case when length(d) = 2 then 100 else 10 end) + d::int) % 97)::int;
  end loop;
  return r = 1;
end $$;

create or replace function metinde_iban_var(p text) returns boolean
language plpgsql immutable strict
set search_path = public, pg_catalog
as $$
declare
  n text;
  -- ISO 13616 ülke uzunlukları: SWIFT IBAN Registry TXT (https://www.swift.com/swift-resource/11971/download),
  -- 34.846 bayt, 89 ülke, en yeni "Last update date" Sep-26 · "Effective date" Aug-26; 6 Eki 2026 yerleşik
  -- tarayıcıda okundu, "IBAN prefix country code" × "IBAN length" satırlarından birebir. Sınama 82: kaydın 89
  -- örnek IBAN'ının 89'u yakalanır.
  u jsonb := '{"AD":24,"AE":23,"AL":28,"AT":20,"AZ":28,"BA":20,"BE":16,"BG":22,"BH":22,"BI":27,"BR":29,"BY":28,
    "CH":21,"CR":22,"CY":28,"CZ":24,"DE":22,"DJ":27,"DK":18,"DO":28,"EE":20,"EG":29,"ES":24,"FI":18,"FK":18,"FO":18,
    "FR":27,"GB":22,"GE":22,"GI":23,"GL":18,"GR":27,"GT":28,"HN":28,"HR":21,"HU":28,"IE":22,"IL":23,"IQ":23,"IS":26,"IT":27,
    "JO":30,"KW":30,"KZ":20,"LB":28,"LC":32,"LI":21,"LT":20,"LU":20,"LV":21,"LY":25,"MC":27,"MD":24,"ME":22,"MK":19,
    "MN":20,"MR":27,"MT":31,"MU":30,"NI":28,"NL":18,"NO":15,"OM":23,"PK":24,"PL":28,"PS":29,"PT":25,"QA":29,"RO":24,
    "RS":22,"RU":33,"SA":24,"SC":31,"SD":18,"SE":24,"SI":19,"SK":24,"SM":27,"SO":23,"ST":25,"SV":28,"TL":23,"TN":24,
    "TR":26,"UA":29,"VA":22,"VG":24,"XK":20,"YE":30}';
  i int; l int; w text;
begin
  n := normalize(p, NFKC);                                             -- tam genişlik · uyumluluk biçimleri
  n := translate(n, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹०१२३४५६७८९', '012345678901234567890123456789');
  n := translate(n, 'АВЕКМНОРСТУХІЈЅавекмнорстухіјѕΑΒΕΖΗΙΚΜΝΟΡΤΥΧοκνρτυχ',
                    'ABEKMHOPCTYXIJSabekmhopctyxijsABEZHIKMNOPTYXokvptux');
  n := upper(regexp_replace(n, '[^0-9A-Za-z]', '', 'g'));
  if n ~ 'TR[0-9]{24}' then return true; end if;                       -- (a) TR yapısı (sağlama hanesi bozuk olsa da)
  for i in 1 .. greatest(length(n) - 14, 0) loop                       -- (b) ülke kodlu, kayıt uzunluğunda, mod-97
    l := (u ->> substr(n, i, 2))::int;
    if l is not null and substr(n, i + 2, 2) ~ '^[0-9]{2}$' and i + l - 1 <= length(n)
       and iban_mod97_gecerli(substr(n, i, l)) then return true; end if;
  end loop;
  for i in 1 .. greatest(length(n) - 23, 0) loop                       -- (c) ülke kodsuz TR gövdesi
    w := substr(n, i, 24);
    if w ~ '^[0-9]{24}$' and substr(w, 8, 1) = '0' and iban_mod97_gecerli('TR' || w) then return true; end if;
  end loop;
  return false;
end $$;

-- ── 1 · Tablolar ────────────────────────────────────────────────────────────
create table if not exists abonelikler (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners (id) on delete restrict,
  plan         text not null default 'taban' check (plan ~ '^[a-z_]{2,40}$'),   -- rakam yok → IBAN taşıyamaz
  tutar        numeric(12, 2) not null check (tutar > 0),
  para_birimi  text not null default 'USD' check (para_birimi in ('USD', 'EUR', 'TRY')),
  donem        text not null default 'aylik' check (donem = 'aylik'),
  baslangic    date not null,
  durum        text not null default 'bekliyor' check (durum in ('bekliyor', 'acik', 'askida', 'kapali')),
  olusturan    uuid,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, owner_id)
);
-- İşletme başına tek kapanmamış abonelik.
create unique index if not exists abonelikler_tek_acik
  on abonelikler (owner_id) where durum <> 'kapali';

create table if not exists odemeler (
  id            uuid primary key default gen_random_uuid(),
  abonelik_id   uuid not null,
  owner_id      uuid not null references owners (id) on delete restrict,
  tutar         numeric(12, 2) not null check (tutar > 0),
  para_birimi   text not null check (para_birimi in ('USD', 'EUR', 'TRY')),
  donem_ayi     date not null check (donem_ayi = date_trunc('month', donem_ayi)::date),
  odeme_tarihi  date,
  yontem        text not null default 'IBAN' check (yontem = 'IBAN'),
  durum         text not null default 'bekleniyor' check (durum in ('bekleniyor', 'alindi', 'iade', 'iptal')),
  kanit_ref     text check (kanit_ref is null or (length(kanit_ref) between 1 and 200 and not metinde_iban_var(kanit_ref))),
  kaydeden      uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (durum <> 'alindi' or odeme_tarihi is not null),
  -- Ödemenin işletmesi aboneliğinkiyle aynı olmak zorunda (sunucu doğrudan yazsa da).
  foreign key (abonelik_id, owner_id) references abonelikler (id, owner_id) on delete restrict
);
create index if not exists odemeler_owner_idx on odemeler (owner_id, donem_ayi desc);

-- Ekleme kaydı: abonelik ve ödemedeki her ekleme/değişiklik (kim · ne · önce · sonra).
create table if not exists pcs_money_in_izi (
  id         bigint generated always as identity primary key,
  tablo      text not null check (tablo in ('abonelikler', 'odemeler')),
  kayit_id   uuid not null,
  owner_id   uuid not null,
  islem      text not null check (islem in ('INSERT', 'UPDATE')),
  eski       jsonb,
  yeni       jsonb not null,
  yapan      uuid,
  yapan_rol  text not null,
  zaman      timestamptz not null default clock_timestamp()
);

-- ── 1b · Başka göçün olay tetiğinin taktığı yazım izi (PR #118 0090) bu üç tabloda olmaz ──
-- 0090'ın sunucu_yazim_izi_yeni_tablo_trg'si CREATE TABLE'da her yeni tabloya sunucu_yazim_izi_trg ·
-- sunucu_bosaltma_izi_trg takar ve events'e yazar; events üyelere açık → çalışan ödeme olayını görürdü
-- (denetçi 152 ✗2: birleşik ağaçta 4 olay). Burada düşürülür; yapı denetimi yabancı tetik 0 ister.
do $$
declare r record; n int := 0;
begin
  for r in select tgname, tgrelid::regclass as t from pg_trigger
            where tgrelid in ('abonelikler'::regclass, 'odemeler'::regclass, 'pcs_money_in_izi'::regclass)
              and not tgisinternal and tgname like 'sunucu\_%' loop
    execute format('drop trigger %I on %s', r.tgname, r.t);
    n := n + 1;
  end loop;
  raise notice '0101: başka göçün yazım izi tetiği düşürüldü: %', n;
end $$;

-- ── 2 · Silme yok · iz tetikleyicileri ──────────────────────────────────────
create or replace function pcs_money_in_silme_yok() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception '0101: % kaydı silinmez/değiştirilemez (%); düzeltme = durum değişimi', tg_table_name, tg_op
    using errcode = 'insufficient_privilege';
end $$;

create or replace function pcs_money_in_guncel() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function pcs_money_in_iz() returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into pcs_money_in_izi (tablo, kayit_id, owner_id, islem, eski, yeni, yapan, yapan_rol)
  values (tg_table_name, new.id, new.owner_id, tg_op,
          case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new),
          auth.uid(),
          -- security definer current_user'ı değiştirir, 'role' ayarını (PostgREST SET ROLE) değiştirmez.
          case when pcs_yonetici_mi() then 'pcs_yonetici'
               else coalesce(nullif(current_setting('role', true), 'none'), session_user::text) end);
  return null;
end $$;

drop trigger if exists abonelikler_guncel_trg on abonelikler;
create trigger abonelikler_guncel_trg before update on abonelikler
  for each row execute function pcs_money_in_guncel();
drop trigger if exists odemeler_guncel_trg on odemeler;
create trigger odemeler_guncel_trg before update on odemeler
  for each row execute function pcs_money_in_guncel();

drop trigger if exists abonelikler_iz_trg on abonelikler;
create trigger abonelikler_iz_trg after insert or update on abonelikler
  for each row execute function pcs_money_in_iz();
drop trigger if exists odemeler_iz_trg on odemeler;
create trigger odemeler_iz_trg after insert or update on odemeler
  for each row execute function pcs_money_in_iz();

drop trigger if exists abonelikler_silme_yok_trg on abonelikler;
create trigger abonelikler_silme_yok_trg before delete on abonelikler
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists abonelikler_bosaltma_yok_trg on abonelikler;
create trigger abonelikler_bosaltma_yok_trg before truncate on abonelikler
  for each statement execute function pcs_money_in_silme_yok();
drop trigger if exists odemeler_silme_yok_trg on odemeler;
create trigger odemeler_silme_yok_trg before delete on odemeler
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists odemeler_bosaltma_yok_trg on odemeler;
create trigger odemeler_bosaltma_yok_trg before truncate on odemeler
  for each statement execute function pcs_money_in_silme_yok();
drop trigger if exists pcs_money_in_izi_degismez_trg on pcs_money_in_izi;
create trigger pcs_money_in_izi_degismez_trg before update or delete on pcs_money_in_izi
  for each row execute function pcs_money_in_silme_yok();
drop trigger if exists pcs_money_in_izi_bosaltma_yok_trg on pcs_money_in_izi;
create trigger pcs_money_in_izi_bosaltma_yok_trg before truncate on pcs_money_in_izi
  for each statement execute function pcs_money_in_silme_yok();

-- Replica kipinde (session_replication_role = replica) de koşsunlar.
alter table abonelikler      enable always trigger abonelikler_iz_trg;
alter table abonelikler      enable always trigger abonelikler_silme_yok_trg;
alter table abonelikler      enable always trigger abonelikler_bosaltma_yok_trg;
alter table odemeler         enable always trigger odemeler_iz_trg;
alter table odemeler         enable always trigger odemeler_silme_yok_trg;
alter table odemeler         enable always trigger odemeler_bosaltma_yok_trg;
alter table pcs_money_in_izi enable always trigger pcs_money_in_izi_degismez_trg;
alter table pcs_money_in_izi enable always trigger pcs_money_in_izi_bosaltma_yok_trg;

-- ── 3 · PCS yöneticisinin RPC'leri ──────────────────────────────────────────
create or replace function pcs_yonetici_kapisi() returns void
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if not pcs_yonetici_mi() then
    raise exception '0101: yalnız PCS yöneticisi' using errcode = 'insufficient_privilege';
  end if;
end $$;

-- Tutar işletmeye göre yazılır (custom); varsayılan taban 5.000 USD.
create or replace function pcs_abonelik_ac(p_owner_id uuid, p_tutar numeric default 5000,
  p_para_birimi text default 'USD', p_baslangic date default current_date, p_plan text default 'taban')
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_id uuid;
begin
  perform pcs_yonetici_kapisi();
  if not exists (select 1 from owners where id = p_owner_id) then
    raise exception '0101: işletme yok' using errcode = 'foreign_key_violation';
  end if;
  insert into abonelikler (owner_id, plan, tutar, para_birimi, baslangic, olusturan)
  values (p_owner_id, p_plan, p_tutar, p_para_birimi, p_baslangic, auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- Dönüş: degisti · ayni · kapali (kapanan abonelik açılmaz; yenisi açılır) · bulunamadi
create or replace function pcs_abonelik_durum(p_abonelik_id uuid, p_durum text) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r abonelikler%rowtype;
begin
  perform pcs_yonetici_kapisi();
  select * into r from abonelikler where id = p_abonelik_id for update;
  if not found then return 'bulunamadi'; end if;
  if r.durum = 'kapali' then return 'kapali'; end if;
  if r.durum = p_durum then return 'ayni'; end if;
  update abonelikler set durum = p_durum where id = r.id;
  return 'degisti';
end $$;

-- Ödeme kaydı. 'alindi' yalnız ödeme tarihiyle; bekleyen/askıdaki aboneliği açar.
create or replace function pcs_odeme_kaydet(p_abonelik_id uuid, p_donem_ayi date, p_durum text default 'bekleniyor',
  p_odeme_tarihi date default null, p_kanit_ref text default null, p_tutar numeric default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare a abonelikler%rowtype; v_id uuid;
begin
  perform pcs_yonetici_kapisi();
  select * into a from abonelikler where id = p_abonelik_id for update;
  if not found then raise exception '0101: abonelik yok' using errcode = 'foreign_key_violation'; end if;
  if a.durum = 'kapali' then raise exception '0101: kapalı aboneliğe ödeme yazılmaz' using errcode = 'check_violation'; end if;
  insert into odemeler (abonelik_id, owner_id, tutar, para_birimi, donem_ayi, odeme_tarihi, durum, kanit_ref, kaydeden)
  values (a.id, a.owner_id, coalesce(p_tutar, a.tutar), a.para_birimi, date_trunc('month', p_donem_ayi)::date,
          p_odeme_tarihi, p_durum, p_kanit_ref, auth.uid())
  returning id into v_id;
  if p_durum = 'alindi' and a.durum in ('bekliyor', 'askida') then
    update abonelikler set durum = 'acik' where id = a.id;
  end if;
  return v_id;
end $$;

-- Dönüş: degisti · ayni · bulunamadi
create or replace function pcs_odeme_isaretle(p_odeme_id uuid, p_durum text,
  p_odeme_tarihi date default null, p_kanit_ref text default null) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare o odemeler%rowtype;
begin
  perform pcs_yonetici_kapisi();
  select * into o from odemeler where id = p_odeme_id for update;
  if not found then return 'bulunamadi'; end if;
  if o.durum = p_durum then return 'ayni'; end if;
  update odemeler set durum = p_durum,
         odeme_tarihi = coalesce(p_odeme_tarihi, odeme_tarihi),
         kanit_ref = coalesce(p_kanit_ref, kanit_ref)
   where id = o.id;
  if p_durum = 'alindi' then
    update abonelikler set durum = 'acik' where id = o.abonelik_id and durum in ('bekliyor', 'askida');
  end if;
  return 'degisti';
end $$;

-- Yönetici paneli: her işletme · kapanmamış abonelik · son ödeme.
create or replace function pcs_money_in_listesi()
returns table (owner_id uuid, isletme_adi text, abonelik_id uuid, abonelik_durum text, plan text,
               tutar numeric, para_birimi text, baslangic date, son_odeme_ayi date, son_odeme_durum text,
               alinan_toplam numeric)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  perform pcs_yonetici_kapisi();
  return query
  select o.id, o.business_name, a.id, a.durum, a.plan, a.tutar, a.para_birimi, a.baslangic,
         so.donem_ayi, so.durum,
         (select coalesce(sum(x.tutar), 0) from odemeler x where x.abonelik_id = a.id and x.durum = 'alindi')
    from owners o
    left join abonelikler a on a.owner_id = o.id and a.durum <> 'kapali'
    left join lateral (select y.donem_ayi, y.durum from odemeler y where y.abonelik_id = a.id
                        order by y.donem_ayi desc, y.created_at desc limit 1) so on true
   order by o.created_at;
end $$;

create or replace function pcs_odemeler(p_owner_id uuid)
returns table (odeme_id uuid, abonelik_id uuid, donem_ayi date, tutar numeric, para_birimi text,
               durum text, odeme_tarihi date, kanit_ref text, created_at timestamptz)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  perform pcs_yonetici_kapisi();
  return query
  select x.id, x.abonelik_id, x.donem_ayi, x.tutar, x.para_birimi, x.durum, x.odeme_tarihi, x.kanit_ref, x.created_at
    from odemeler x where x.owner_id = p_owner_id
   order by x.donem_ayi desc, x.created_at desc;
end $$;

-- ── 4 · Patronun okuyucusu: yalnız durum ────────────────────────────────────
create or replace function aboneligim()
returns table (owner_id uuid, abonelik_durum text)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select a.owner_id, a.durum
    from abonelikler a
   where a.durum <> 'kapali'
     and auth.uid() is not null
     and isletme_rolu(a.owner_id) = 'patron'
$$;

-- ── 5 · Yetkiler + RLS ──────────────────────────────────────────────────────
alter table abonelikler      enable row level security;
alter table odemeler         enable row level security;
alter table pcs_money_in_izi enable row level security;
-- Politika yok → anon/authenticated 0 satır; tablo yetkisi de 0 (sütun düzeyinde ölçülür).

revoke all on abonelikler, odemeler, pcs_money_in_izi from public, anon, authenticated, service_role;
grant select, insert, update on abonelikler, odemeler to service_role;
grant select on pcs_money_in_izi to service_role;

revoke all on function iban_mod97_gecerli(text) from public, anon;
revoke all on function metinde_iban_var(text) from public, anon;
revoke all on function pcs_money_in_silme_yok() from public, anon, authenticated, service_role;
revoke all on function pcs_money_in_guncel() from public, anon, authenticated, service_role;
revoke all on function pcs_money_in_iz() from public, anon, authenticated, service_role;
revoke all on function pcs_yonetici_kapisi() from public, anon, authenticated, service_role;
revoke all on function pcs_abonelik_ac(uuid, numeric, text, date, text) from public, anon;
revoke all on function pcs_abonelik_durum(uuid, text) from public, anon;
revoke all on function pcs_odeme_kaydet(uuid, date, text, date, text, numeric) from public, anon;
revoke all on function pcs_odeme_isaretle(uuid, text, date, text) from public, anon;
revoke all on function pcs_money_in_listesi() from public, anon;
revoke all on function pcs_odemeler(uuid) from public, anon;
revoke all on function aboneligim() from public, anon;
grant execute on function pcs_abonelik_ac(uuid, numeric, text, date, text), pcs_abonelik_durum(uuid, text),
  pcs_odeme_kaydet(uuid, date, text, date, text, numeric), pcs_odeme_isaretle(uuid, text, date, text),
  pcs_money_in_listesi(), pcs_odemeler(uuid), aboneligim() to authenticated;

-- ── 6 · Yapı denetimi (göç kendi kendini ölçer) ─────────────────────────────
do $$
declare
  v_eksik text[] := '{}';
  t text; c record; f text; g text;
begin
  foreach t in array array['abonelikler', 'odemeler', 'pcs_money_in_izi'] loop
    if not (select relrowsecurity from pg_class where oid = t::regclass) then v_eksik := v_eksik || (t || ' RLS'); end if;
    if exists (select 1 from pg_policy where polrelid = t::regclass) then v_eksik := v_eksik || (t || ' politika var'); end if;
    for c in select attname from pg_attribute where attrelid = t::regclass and attnum > 0 and not attisdropped loop
      foreach g in array array['anon', 'authenticated'] loop
        if has_column_privilege(g, t, c.attname, 'select') or has_column_privilege(g, t, c.attname, 'insert')
           or has_column_privilege(g, t, c.attname, 'update') then
          v_eksik := v_eksik || (g || ' sütun ' || t || '.' || c.attname);
        end if;
      end loop;
      if c.attname ilike '%iban%' then v_eksik := v_eksik || ('IBAN sütunu ' || t || '.' || c.attname); end if;
    end loop;
    foreach g in array array['anon', 'authenticated', 'service_role'] loop
      if has_table_privilege(g, t, 'delete') or has_table_privilege(g, t, 'truncate') then
        v_eksik := v_eksik || (g || ' siler ' || t);
      end if;
    end loop;
  end loop;
  if has_table_privilege('service_role', 'pcs_money_in_izi', 'insert') or has_table_privilege('service_role', 'pcs_money_in_izi', 'update') then
    v_eksik := v_eksik || 'service_role iz yazar'::text;
  end if;
  if exists (select 1 from pg_trigger
              where tgrelid in ('abonelikler'::regclass, 'odemeler'::regclass, 'pcs_money_in_izi'::regclass)
                and not tgisinternal and tgname not like '%_guncel_trg' and tgenabled <> 'A') then
    v_eksik := v_eksik || 'tetikleyici ENABLE ALWAYS değil'::text;
  end if;
  if (select count(*) from pg_trigger where not tgisinternal and tgname in
       ('abonelikler_silme_yok_trg', 'abonelikler_bosaltma_yok_trg', 'odemeler_silme_yok_trg', 'odemeler_bosaltma_yok_trg',
        'pcs_money_in_izi_degismez_trg', 'pcs_money_in_izi_bosaltma_yok_trg', 'abonelikler_iz_trg', 'odemeler_iz_trg')) <> 8 then
    v_eksik := v_eksik || 'tetikleyici eksik'::text;
  end if;
  if exists (select 1 from pg_trigger
              where tgrelid in ('abonelikler'::regclass, 'odemeler'::regclass, 'pcs_money_in_izi'::regclass)
                and not tgisinternal and tgname not in
                  ('abonelikler_guncel_trg', 'odemeler_guncel_trg', 'abonelikler_iz_trg', 'odemeler_iz_trg',
                   'abonelikler_silme_yok_trg', 'abonelikler_bosaltma_yok_trg', 'odemeler_silme_yok_trg',
                   'odemeler_bosaltma_yok_trg', 'pcs_money_in_izi_degismez_trg', 'pcs_money_in_izi_bosaltma_yok_trg')) then
    v_eksik := v_eksik || 'yabancı tetik (events''e iz akıtabilir)'::text;
  end if;
  if exists (select 1 from pg_constraint where conrelid = 'abonelikler'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) like '%plan%' and pg_get_constraintdef(oid) like '%0-9%') then
    v_eksik := v_eksik || 'plan rakam alır'::text;
  end if;
  -- Süzgeç öz sınaması (sentetik IBAN'lar, gerçek hesap değil)
  if not (metinde_iban_var('TR28 0009.9000/0000_0000' || chr(160) || '1234 56') and metinde_iban_var('280009900000000000123456')
          and metinde_iban_var('de66 0000 0000 0000 0000 42') and not metinde_iban_var('EFT20261006AB12345678')
          and not metinde_iban_var('Dekont 20261006 000123456789')
          and metinde_iban_var('TR99 0009 9000 0000 0000 1234 56')
          and metinde_iban_var(chr(1058) || 'R28 0009 9000 0000 0000 1234 56')                       -- Kiril Т
          and metinde_iban_var('TR' || translate('280009900000000000123456', '0123456789', '٠١٢٣٤٥٦٧٨٩'))  -- Arap-Hint
          and metinde_iban_var(translate('TR28 0009 9000 0000 0000 1234 56', 'TR0123456789', 'ＴＲ０１２３４５６７８９'))
          and metinde_iban_var('D' || chr(1045) || '66 0000 0000 0000 0000 42')                       -- Kiril Е
          and metinde_iban_var('HN88 CABF 0000 0000 0002 5000 5469')                                  -- SWIFT kayıt örneği
          and not metinde_iban_var('Ödeme ağustos dönemi · güncel · çeşitli · ışık')
          and not metinde_iban_var('Havale açıklaması: ŞUBAT 2026 · 5.000 USD · ref 20261006123456')) then
    v_eksik := v_eksik || 'IBAN süzgeci'::text;
  end if;
  if (select count(*) from regexp_matches(pg_get_functiondef('metinde_iban_var(text)'::regprocedure), '"[A-Z]{2}":[0-9]{2}', 'g')) <> 89 then
    v_eksik := v_eksik || 'ülke tablosu SWIFT kaydındaki 89 değil'::text;
  end if;
  if pg_get_function_result('aboneligim()'::regprocedure) ~* '(tutar|para_birimi|plan|odeme|kanit)' then
    v_eksik := v_eksik || 'aboneligim durum dışı sütun döner'::text;
  end if;
  foreach f in array array['pcs_abonelik_ac(uuid,numeric,text,date,text)', 'pcs_abonelik_durum(uuid,text)',
      'pcs_odeme_kaydet(uuid,date,text,date,text,numeric)', 'pcs_odeme_isaretle(uuid,text,date,text)',
      'pcs_money_in_listesi()', 'pcs_odemeler(uuid)', 'aboneligim()', 'pcs_yonetici_kapisi()', 'pcs_money_in_iz()'] loop
    if has_function_privilege('anon', f, 'execute') then v_eksik := v_eksik || ('anon ' || f); end if;
    if not (select prosecdef from pg_proc where oid = f::regprocedure) then v_eksik := v_eksik || ('security definer değil ' || f); end if;
  end loop;
  if has_function_privilege('authenticated', 'pcs_yonetici_kapisi()', 'execute') then v_eksik := v_eksik || 'authenticated kapı fonksiyonu'::text; end if;
  if array_length(v_eksik, 1) > 0 then
    raise exception '0101 ❌ yapı: %', array_to_string(v_eksik, ' · ');
  end if;
  raise notice '0101 ✅ PCS MONEY IN kaydı: 3 tablo (RLS, patron/çalışan sütun yetkisi 0, silme 0, IBAN sütunu 0) · 6 yönetici RPC · patron yalnız durum';
end $$;
