-- ============================================================================
-- 0099 · Kullanım öncesi rıza (G19) · üç ayrı rıza · metin sürümü · zaman · geri alma · ekleme kaydı
-- ============================================================================
-- TASLAK · CANLIYA UYGULANMADI. Canlı veritabanına eklenmesi kullanıcının "evet" sözünü bekler
-- (fiş 20261006-0052-g19). Numara: main son 0098; 0090 PR #118'de, 0094-0097 taslaklarda
-- (20261002-SUPABASE-RLS · 20261003-NABIZ-SAKLAMA) → 0099. Birleşme anında yeniden sayılır.
--
-- Kullanıcı (5 Eki 14:0x): "gerçek çözüm herkesin kullanmadan önce hem bizim Recla yı eğitmemiz hem
-- diğer yapay zekaların modeli eğitmesi için izin verdiklerine dair onaylamaları gerekir."
-- Prototip /app/ekip ekran 4 (plan-anlik/20261006-PROTOTIP-D1-SONUC.md:8,39): üç AYRI kutu, hiçbiri
-- işaretli gelmez, hizmet onaya bağlı değil; kayıt yeri yoktu → bu göç.
--
-- Ders (ham kaynak, Masters/ai-automation/…/Mapping Global AI & Outreach Regulations, 01M02GSQ):
--  · ASR:11 "two ideas do most of the work consent architecture and relevance"
--  · ASR:32 "any processing of personal data needs a lawful basis usually consent"
-- Hukuk (6698 KVKK md.3): açık rıza = belirli bir konuya ilişkin, bilgilendirilmeye dayanan ve özgür
-- iradeyle açıklanan rıza; geri alınabilir ve kanıtlanabilir olmalı (fiş). Yurt dışına aktarım (md.9)
-- AYRI konudur; bu göç onu çözmez (PR gövdesi hukuk notu).
--
-- Kararlar:
--  · Üç rıza türü ayrı satırdır: recla_egitimi · diger_model_egitimi · vaka_yayini. Biri ötekini
--    vermez; tür başına ayrı ver/geri al. Hiçbir rıza varsayılan değildir (satır yoksa 'verilmedi').
--  · Rıza yalnız kullanıcının KENDİSİNDEN gelir: RPC'ler kullanıcı kimliğini parametre almaz,
--    auth.uid() kullanır → patron çalışan adına rıza veremez. Zaman sunucuda (now()), istemci veremez.
--  · Kanıt: her satır rızanın verildiği metnin sürümünü ve metnin sha256 özetini taşır. Metinler
--    riza_metinleri tablosunda; satırı yalnız service_role/SQL yazar. Metin henüz yok (SM yazım
--    süreci, prototip yer tutucu Y9-Y12) → göç metin EKLEMEZ; metin girilene kadar riza_ver 'metin_yok'
--    döner. Yalnız yürürlükteki son sürüme rıza verilir (eski sürüm 'surum_eski').
--  · Ekleme kaydı: kullanim_rizalari'na her ver/geri al YENİ satır ekler; UPDATE/DELETE/TRUNCATE
--    tetikleyiciyle RET (service_role dahil). Tetikleyiciler ENABLE ALWAYS: session_replication_role
--    = replica kipinde de koşar (denetçi 6 Eki P5b: olağan tetikleyici replica'da atlanıyordu).
--    İstisna: süper kullanıcı (kök anahtar) DDL ile tetikleyiciyi kaldırabilir; bu göç onu önleyemez.
--    riza_metinleri de değişmez (yeni metin = yeni sürüm). Geçerli durum = (kullanıcı, işletme, tür)
--    için en son satır.
--  · Doğrudan INSERT kimsede yok: kullanim_rizalari'na yalnız security definer RPC'ler (riza_ver ·
--    riza_geri_al) ekler; service_role yalnız okur (denetçi 6 Eki ✗: service_role INSERT ile başkası
--    adına geçmiş tarihli, uydurma sürümlü satır üretilebiliyordu).
--  · Rıza yalnız yürürlükteki metin sürümü için geçerlidir: yeni sürüm yürürlüğe girince eski sürüme
--    verilmiş rıza riza_gecerli_mi'de false, rizalarim'da gecerli=false olur; kişi yeni metne yeniden
--    rıza verir. Kaynak: KVKK md.3 açık rıza "belirli bir konuya ilişkin, bilgilendirilmeye dayanan"
--    → yeni metin yeni bilgilendirmedir, eski rıza onu kapsadığı varsayılamaz.
--  · Yalnız sahibi okur: politika kullanici_id = auth.uid(). Patron çalışanının rızasını görmez.
--    events'e yazılmaz (events işletme üyelerine açık, 0098 events_owner_select) → iz bu tablonun
--    kendisidir ("Log everything - every action auditable", a0GjG6td kareler-ocr.jsonl:7568).
--  · Rıza vermek işletme üyeliği ister (0098 uye_isletme_idleri). Geri almak İSTEMEZ: işletmeden
--    çıkarılan kişi de rızasını geri alabilir (geri alma, vermek kadar kolay olmalı).
--  · Kullanıcı ve işletmeye yabancı anahtar yok: hesap/işletme silinse de kanıt kalır (ekleme kaydı
--    cascade ile silinemez). Saklama süresi ████ (hukuk kararı, PR gövdesi).
--  · Recla'nın sunucu tarafı tek soruyu sorar: riza_gecerli_mi(kullanıcı, işletme, tür) — yalnız
--    service_role çalıştırır.
-- ============================================================================

-- ── 1 · Tablolar ────────────────────────────────────────────────────────────
create table if not exists riza_metinleri (
  id          uuid primary key default gen_random_uuid(),
  riza_turu   text not null check (riza_turu in ('recla_egitimi', 'diger_model_egitimi', 'vaka_yayini')),
  surum       text not null check (surum ~ '^[a-z0-9][a-z0-9._-]{0,39}$'),
  metin       text not null check (length(btrim(metin)) >= 20),
  metin_ozet  text not null check (metin_ozet ~ '^[0-9a-f]{64}$'),   -- ekleme tetikleyicisi hesaplar
  yururluk    timestamptz not null default now(),
  ekleyen     text not null,
  created_at  timestamptz not null default now(),
  unique (riza_turu, surum)
);

create table if not exists kullanim_rizalari (
  id            bigint generated always as identity primary key,
  kullanici_id  uuid not null,
  owner_id      uuid not null,
  riza_turu     text not null check (riza_turu in ('recla_egitimi', 'diger_model_egitimi', 'vaka_yayini')),
  durum         text not null check (durum in ('verildi', 'geri_alindi')),
  metin_id      uuid not null references riza_metinleri (id),
  metin_surumu  text not null,
  metin_ozet    text not null check (metin_ozet ~ '^[0-9a-f]{64}$'),
  kaynak        text not null default 'app' check (kaynak ~ '^[a-z0-9/_-]{1,40}$'),
  zaman         timestamptz not null default now()
);
create index if not exists kullanim_rizalari_son_idx
  on kullanim_rizalari (kullanici_id, owner_id, riza_turu, id desc);

-- Metin özeti sunucuda hesaplanır (istemcinin verdiği özet ezilir). convert_to 'stable' olduğu için
-- üretilmiş sütun olamaz → tetikleyici.
create or replace function riza_metni_ozetle() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  new.metin_ozet := encode(sha256(convert_to(new.metin, 'UTF8')), 'hex');
  return new;
end $$;
drop trigger if exists riza_metinleri_ozet on riza_metinleri;
create trigger riza_metinleri_ozet
  before insert on riza_metinleri
  for each row execute function riza_metni_ozetle();

-- ── 2 · Ekleme kaydı: değiştirme ve silme her rolde RET ──────────────────────
create or replace function riza_ekleme_kaydi() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception '0099: % ekleme kaydıdır; % yapılmaz (yeni satır ekle)', tg_table_name, tg_op
    using errcode = 'insufficient_privilege';
end $$;
drop trigger if exists kullanim_rizalari_degismez on kullanim_rizalari;
create trigger kullanim_rizalari_degismez
  before update or delete on kullanim_rizalari
  for each row execute function riza_ekleme_kaydi();
drop trigger if exists kullanim_rizalari_bosaltilmaz on kullanim_rizalari;
create trigger kullanim_rizalari_bosaltilmaz
  before truncate on kullanim_rizalari
  for each statement execute function riza_ekleme_kaydi();
drop trigger if exists riza_metinleri_degismez on riza_metinleri;
create trigger riza_metinleri_degismez
  before update or delete on riza_metinleri
  for each row execute function riza_ekleme_kaydi();
drop trigger if exists riza_metinleri_bosaltilmaz on riza_metinleri;
create trigger riza_metinleri_bosaltilmaz
  before truncate on riza_metinleri
  for each statement execute function riza_ekleme_kaydi();
-- replica kipinde de koşsun (olağan tetikleyici session_replication_role=replica'da atlanır)
alter table kullanim_rizalari enable always trigger kullanim_rizalari_degismez;
alter table kullanim_rizalari enable always trigger kullanim_rizalari_bosaltilmaz;
alter table riza_metinleri    enable always trigger riza_metinleri_degismez;
alter table riza_metinleri    enable always trigger riza_metinleri_bosaltilmaz;
-- özet de replica kipinde hesaplansın (denetçi 6 Eki 2. tur gözlemi: aksi hâlde sahte özet yazılır)
alter table riza_metinleri    enable always trigger riza_metinleri_ozet;

-- ── 3 · Okuyucular ──────────────────────────────────────────────────────────
-- Yürürlükteki metin (tür başına en son yururluk ≤ now()).
create or replace function riza_metni_guncel(p_tur text)
returns table (metin_id uuid, riza_turu text, surum text, metin text, metin_ozet text, yururluk timestamptz)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select m.id, m.riza_turu, m.surum, m.metin, m.metin_ozet, m.yururluk
    from riza_metinleri m
   where m.riza_turu = p_tur and m.yururluk <= now()
   order by m.yururluk desc, m.created_at desc
   limit 1
$$;

-- Oturumdaki kullanıcının bir işletmedeki üç rızası (her tür için tek satır; satır yoksa 'verilmedi').
create or replace function rizalarim(p_owner_id uuid)
returns table (riza_turu text, durum text, metin_surumu text, verilme_zamani timestamptz,
               geri_alma_zamani timestamptz, guncel_surum text, gecerli boolean)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select t.tur,
         coalesce(s.durum, 'verilmedi'),
         s.metin_surumu,
         case when s.durum = 'verildi' then s.zaman end,
         case when s.durum = 'geri_alindi' then s.zaman end,
         g.surum,
         coalesce(s.durum = 'verildi' and s.metin_surumu = g.surum, false)
    from unnest(array['recla_egitimi', 'diger_model_egitimi', 'vaka_yayini']) with ordinality as t(tur, sira)
    left join lateral (
      select r.durum, r.metin_surumu, r.zaman from kullanim_rizalari r
       where r.kullanici_id = auth.uid() and r.owner_id = p_owner_id and r.riza_turu = t.tur
       order by r.id desc limit 1
    ) s on true
    left join lateral (select x.surum from riza_metni_guncel(t.tur) x) g on true
   where auth.uid() is not null
   order by t.sira
$$;

-- Recla sunucusu için: bu kullanıcı bu işletmede bu türe şu an, YÜRÜRLÜKTEKİ metin sürümüyle rıza
-- vermiş mi? (yalnız service_role) Eski sürüme verilmiş rıza false.
create or replace function riza_gecerli_mi(p_kullanici_id uuid, p_owner_id uuid, p_tur text) returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((
    select r.durum = 'verildi' and r.metin_surumu = (select g.surum from riza_metni_guncel(p_tur) g)
      from kullanim_rizalari r
     where r.kullanici_id = p_kullanici_id and r.owner_id = p_owner_id and r.riza_turu = p_tur
     order by r.id desc limit 1), false)
$$;

-- ── 4 · Kullanıcının RPC'leri ───────────────────────────────────────────────
-- Dönüş: verildi · zaten_verildi · giris_yok · uye_degil · tur_gecersiz · metin_yok · surum_eski
create or replace function riza_ver(p_owner_id uuid, p_tur text, p_metin_surumu text, p_kaynak text default 'app')
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  g record;
  v_son text;
begin
  if v_uid is null then return 'giris_yok'; end if;
  if p_tur is null or p_tur not in ('recla_egitimi', 'diger_model_egitimi', 'vaka_yayini') then return 'tur_gecersiz'; end if;
  if p_owner_id is null or p_owner_id not in (select uye_isletme_idleri()) then return 'uye_degil'; end if;
  select * into g from riza_metni_guncel(p_tur);
  if not found then return 'metin_yok'; end if;
  if p_metin_surumu is distinct from g.surum then return 'surum_eski'; end if;
  -- Aynı (kullanıcı, işletme, tür) için eşzamanlı iki çağrı tek sırayla yazılır.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || p_owner_id::text || p_tur, 99));
  select r.durum || ':' || r.metin_surumu into v_son from kullanim_rizalari r
   where r.kullanici_id = v_uid and r.owner_id = p_owner_id and r.riza_turu = p_tur
   order by r.id desc limit 1;
  if v_son = 'verildi:' || g.surum then return 'zaten_verildi'; end if;
  insert into kullanim_rizalari (kullanici_id, owner_id, riza_turu, durum, metin_id, metin_surumu, metin_ozet, kaynak)
  values (v_uid, p_owner_id, p_tur, 'verildi', g.metin_id, g.surum, g.metin_ozet, coalesce(p_kaynak, 'app'));
  return 'verildi';
end $$;

-- Dönüş: geri_alindi · zaten_yok · giris_yok · tur_gecersiz
-- Üyelik istemez: işletmeden çıkarılan kişi de rızasını geri alabilir.
create or replace function riza_geri_al(p_owner_id uuid, p_tur text, p_kaynak text default 'app')
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  s kullanim_rizalari%rowtype;
begin
  if v_uid is null then return 'giris_yok'; end if;
  if p_tur is null or p_tur not in ('recla_egitimi', 'diger_model_egitimi', 'vaka_yayini') then return 'tur_gecersiz'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || coalesce(p_owner_id::text, '') || p_tur, 99));
  select * into s from kullanim_rizalari r
   where r.kullanici_id = v_uid and r.owner_id = p_owner_id and r.riza_turu = p_tur
   order by r.id desc limit 1;
  if not found or s.durum <> 'verildi' then return 'zaten_yok'; end if;
  insert into kullanim_rizalari (kullanici_id, owner_id, riza_turu, durum, metin_id, metin_surumu, metin_ozet, kaynak)
  values (v_uid, p_owner_id, p_tur, 'geri_alindi', s.metin_id, s.metin_surumu, s.metin_ozet, coalesce(p_kaynak, 'app'));
  return 'geri_alindi';
end $$;

-- ── 5 · Yetkiler + RLS ──────────────────────────────────────────────────────
alter table riza_metinleri    enable row level security;
alter table kullanim_rizalari enable row level security;

-- service_role da geri alınır (Supabase varsayılanı 'grant all'). Metni ekler; rıza kaydını YALNIZ okur
-- (rıza satırını yalnız riza_ver/riza_geri_al ekler: kişinin kendisi, sunucu zamanı, yürürlükteki sürüm).
revoke all on riza_metinleri, kullanim_rizalari from public, anon, authenticated, service_role;
grant select, insert on riza_metinleri to service_role;
grant select on kullanim_rizalari to service_role;
grant select on riza_metinleri, kullanim_rizalari to authenticated;

drop policy if exists riza_metinleri_oku on riza_metinleri;
create policy riza_metinleri_oku on riza_metinleri
  for select to authenticated
  using (true);

drop policy if exists kullanim_rizalari_sahibi_okur on kullanim_rizalari;
create policy kullanim_rizalari_sahibi_okur on kullanim_rizalari
  for select to authenticated
  using (kullanici_id = auth.uid());

revoke all on function riza_ekleme_kaydi() from public, anon, authenticated;
revoke all on function riza_metni_ozetle() from public, anon, authenticated;
revoke all on function riza_metni_guncel(text) from public, anon;
revoke all on function rizalarim(uuid) from public, anon;
revoke all on function riza_gecerli_mi(uuid, uuid, text) from public, anon, authenticated;
revoke all on function riza_ver(uuid, text, text, text) from public, anon;
revoke all on function riza_geri_al(uuid, text, text) from public, anon;
grant execute on function riza_metni_guncel(text), rizalarim(uuid), riza_ver(uuid, text, text, text),
  riza_geri_al(uuid, text, text) to authenticated, service_role;
grant execute on function riza_gecerli_mi(uuid, uuid, text) to service_role;

-- ── 6 · Yapı denetimi (göç kendi kendini ölçer) ─────────────────────────────
do $$
declare
  v_eksik text[] := '{}';
  t text;
begin
  foreach t in array array['riza_metinleri', 'kullanim_rizalari'] loop
    if not (select relrowsecurity from pg_class where oid = t::regclass) then v_eksik := v_eksik || (t || ' RLS'); end if;
    if has_table_privilege('authenticated', t, 'insert') or has_table_privilege('authenticated', t, 'update')
       or has_table_privilege('authenticated', t, 'delete') or has_table_privilege('authenticated', t, 'truncate') then
      v_eksik := v_eksik || ('authenticated yazar ' || t);
    end if;
    if has_table_privilege('anon', t, 'select') then v_eksik := v_eksik || ('anon okur ' || t); end if;
    if has_table_privilege('service_role', t, 'update') or has_table_privilege('service_role', t, 'delete') then
      v_eksik := v_eksik || ('service_role değiştirir ' || t);
    end if;
  end loop;
  if has_table_privilege('service_role', 'kullanim_rizalari', 'insert') then
    v_eksik := v_eksik || 'service_role rıza satırı ekler (başkası adına kanıt üretir)'::text;
  end if;
  if exists (select 1 from pg_trigger where tgrelid in ('kullanim_rizalari'::regclass, 'riza_metinleri'::regclass)
               and tgfoid = 'riza_ekleme_kaydi()'::regprocedure and tgenabled <> 'A') then
    v_eksik := v_eksik || 'ekleme kaydı tetikleyicisi ALWAYS değil (replica kipinde atlanır)'::text;
  end if;
  if (select tgenabled from pg_trigger where tgrelid = 'riza_metinleri'::regclass and tgname = 'riza_metinleri_ozet')
       is distinct from 'A' then
    v_eksik := v_eksik || 'özet tetikleyicisi ALWAYS değil (replica kipinde sahte özet yazılır)'::text;
  end if;
  if (select count(*) from pg_trigger where tgrelid = 'kullanim_rizalari'::regclass and not tgisinternal
        and tgfoid = 'riza_ekleme_kaydi()'::regprocedure) <> 2 then
    v_eksik := v_eksik || 'kullanim_rizalari ekleme kaydı tetikleyicisi'::text;
  end if;
  if (select pg_get_expr(polqual, polrelid) from pg_policy where polname = 'kullanim_rizalari_sahibi_okur')
       is distinct from '(kullanici_id = auth.uid())' then
    v_eksik := v_eksik || 'sahibi okur politikası'::text;
  end if;
  if (select count(*) from pg_policy where polrelid = 'kullanim_rizalari'::regclass) <> 1 then
    v_eksik := v_eksik || 'kullanim_rizalari tek politika değil'::text;
  end if;
  if has_function_privilege('authenticated', 'riza_gecerli_mi(uuid, uuid, text)', 'execute') then
    v_eksik := v_eksik || 'authenticated riza_gecerli_mi'::text;
  end if;
  if has_function_privilege('anon', 'riza_ver(uuid, text, text, text)', 'execute')
     or has_function_privilege('anon', 'riza_geri_al(uuid, text, text)', 'execute')
     or has_function_privilege('anon', 'rizalarim(uuid)', 'execute') then
    v_eksik := v_eksik || 'anon rıza RPC'::text;
  end if;
  if exists (select 1 from kullanim_rizalari) or exists (select 1 from riza_metinleri) then
    v_eksik := v_eksik || 'göç satır ekledi (varsayılan rıza / uydurma metin yok)'::text;
  end if;
  if array_length(v_eksik, 1) > 0 then
    raise exception '0099 ❌ yapı: %', array_to_string(v_eksik, ' · ');
  end if;
  raise notice '0099 ✅ kullanım rızası: 2 tablo (RLS · ekleme kaydı · doğrudan yazım 0) · 3 ayrı tür · yalnız sahibi okur · metin 0 (SM yazım süreci bekler)';
end $$;
