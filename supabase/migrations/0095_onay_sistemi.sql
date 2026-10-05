-- ============================================================================
-- 0095 · Onay sistemi · dış eylem onay kapısı + Web Push abonelikleri + tek onay ayarı
-- ============================================================================
-- Kullanıcı (birebir): "recla.app/app uygualamasindan yonetilecek onay falan konustuk ya bunlari
-- kontrol et eksik istemiyorum" (3 Eki 23:2x) · "telefonda mobil siteyi ana ekrana eklicem ordan
-- bildirim gelsin bana onaylım." (27 Eyl) · "claude iostaki gibi istiyorum ben de musteri de" (17 Eyl).
-- Gereksinim: Bilinc/orkestra/plan-anlik/20261003-ONAY-GEREKSINIM.md (B1-B20).
-- Tasarım: Bilinc/recla/kararlar-27eyl/bildirim-robotu/01-TASARIM.md (D1-D19). Bu dosya o işin
-- 27 Eyl'de 0084 adıyla hazırlanıp hiçbir dala girmeyen aşama 2 göçüdür; numara B20 gereği 0095
-- (0084-0086 hiçbir dalda yok · 0090 PR #118'de · 0094 nabız taslağında).
--
-- Ders: "Human approval for sensitive / irreversible actions" · "Log everything - every action
-- auditable" · "Kill switch - pause or shut down the entire swarm" (a0GjG6td AI Graph Engineering,
-- kareler-ocr.jsonl:7568) · "Gate the sensitive actions." · "Design tools that fail closed."
-- (WebMCP, kareler-ocr.jsonl:7068) · "önce bana sor" yumuşak kuraldır, sınır teknik olmalı
-- (ormd8kWA AI Agents, 02-ALTYAZI-ASR-SES.txt:1422-1423).
--
-- Akış: robot onay_iste() → push → kullanıcı /app/onay/<id> → onay_karar() → robot onay_tuket()
-- true dönmeden GÖNDERMEZ. Kapı bu dosyadadır, robotun iyi niyetinde değil (D2).
--
-- Tek onay deposu: Recla'nın dış aksiyon onayları 0048'deki approvals tablosundadır (yeni tablo
-- AÇILMAZ; bu göç ona sütun, tetikleyici ve RPC ekler). Mesaj partileri (batches.status =
-- 'awaiting_approval') ayrı bir "onay deposu" değil, iş ortağının kendi müşterilerine giden partinin
-- yaşam döngüsüdür; onay yolu claude-proxy approve-batch'te kalır ve /app Onay ekranı ikisini iki
-- bölüm olarak gösterir (ONAY-GEREKSINIM §C Çelişki 2, şef kararı).
--
-- Kararlar:
--  · Mühür (D3): content_hash = sha256(payload::text). jsonb metni anahtar sırası ve boşluk
--    bakımından kanoniktir; robot mühürü kendisi hesaplamaz, onay_tuket'e göndereceği içeriği
--    verir, karşılaştırmayı veritabanı yapar. payload/content_hash insert sonrası DEĞİŞMEZ.
--  · Tek kullanımlık (D5): tuketildi_at. Süre (D6): expires_at, varsayılan 24 saat, en çok 7 gün.
--  · Kill switch (D7): platform_flags.send_enabled (0048 send_allowed ile aynı okuma, kapalı arıza).
--  · Tür (D10): enum'a değer eklenmez; kind='message_batch', subject_type='dis_eylem:<tur>'.
--    onay_karar YALNIZ dis_eylem:* satırlarına karar verir (sapma/teklif onayları kendi yolunda).
--  · 0048 yorumu "karar Edge Function üzerinden" diyordu; o kod hiç yazılmadı. Karar burada,
--    security definer RPC ile verilir; mühür karşılaştırması veritabanında (D9).
--  · Tek onay ayarı (I5, §8): onay_ayari tablosu, kip ∈ her_eylem · kritik · kural. Dış aksiyon
--    HER kipte sorulur (B2, B19): kip yalnız iç işlerin sorulup sorulmayacağını belirler; onay_tuket
--    kipi hiç okumaz. Recla da bir owners satırıdır → Recla ve iş ortağı için aynı ayar.
--  · 0077 (teslim bekçisi) nesnelerine dokunulmaz (test/teslim-kilit.test.mjs).
-- ============================================================================

-- ── 1 · approvals'a sütunlar ────────────────────────────────────────────────
alter table approvals
  add column if not exists expires_at      timestamptz,
  add column if not exists tuketildi_at    timestamptz,
  add column if not exists bildirim_sayisi integer not null default 0,
  add column if not exists son_bildirim_at timestamptz;

create index if not exists approvals_dis_eylem_idx
  on approvals (owner_id, created_at desc) where subject_type like 'dis_eylem:%';

comment on column approvals.expires_at   is '0095: bu andan sonra karar da tüketim de geçersiz (D6).';
comment on column approvals.tuketildi_at is '0095: onay_tuket bir kez true döndürdüğü an; ikinci tüketim 0 (D5).';
comment on table approvals is
  '0048 onay kuyruğu. 0095: dis_eylem:* satırları Bildirim Robotu kapısıdır — kiracı onay_karar() ile '
  'karar verir (mühür veritabanında karşılaştırılır), robot onay_tuket() true dönmeden göndermez.';

-- ── 2 · Değişmezlik: mühürlü içerik, doğuş ve karar kuralları ───────────────
-- Denetçi #135 (4 Eki, INCOMPLETE): ilk sürüm yalnız UPDATE'te ve yalnız eski satır dis_eylem iken koşuyordu;
-- service_role anahtarıyla robot (R1) tek UPDATE ile 'approved' yapabiliyor, (R2) onaylı satırı doğrudan
-- ekleyebiliyor, (R3) parti satırını dış eyleme çevirebiliyordu → onay_tuket true, events'te karar satırı 0.
-- Kapanış (D2 "robot sordum demekle geçemez"):
--  · dis_eylem satırı YALNIZ bekliyor doğar: status pending, karar/tüketim boş, mühür = sha256(payload),
--    0 < süre ≤ 7 gün (onay_iste bunu sağlar; doğrudan INSERT de aynı kurala tabi).
--  · dış eylem olmayan satır dış eyleme çevrilemez (ve tersi: subject_type değişmez).
--  · pending → approved/rejected yalnız sahibin oturumuyla: JWT rolü authenticated, decided_by = auth.uid()
--    ve auth.uid() satırın owners.auth_user_id'si. service_role anahtarının JWT'sinde rol service_role'dür,
--    sub yoktur → bu geçişi yapamaz. Tek yol onay_karar() (kiracının approvals'a tablo yazma yetkisi yok).
--  · her karar AFTER tetikleyicisiyle events'e 'approval.decided' yazar (karar yolundan bağımsız).
-- Onarım 2 (denetçi #135 2. tur, 4 Eki): request.jwt.claims her doğrudan SQL oturumunda serbestçe konur;
-- postgres (S1) ve süper kullanıcı OLMAYAN SQL rolü (S2, n8n Postgres düğümü gibi) sahibin JWT'sini taklit edip
-- onaylayabiliyordu. Karar artık yalnız PostgREST oturumundan: session_user = 'authenticator' (API isteği bu
-- rolle bağlanır, sonra JWT rolüne geçer; doğrudan SQL bağlantısının session_user'ı kendi rolüdür ve
-- değiştirilemez — set session authorization yalnız süper kullanıcıya açık). Karar alanları (decided_by ·
-- decided_at · decision_note) karar anından sonra değişmez (Y21).
-- Kalan sınır (bilerek yazılı): authenticator parolasıyla doğrudan SQL (yalnız PostgREST'te), süper kullanıcının
-- set session authorization ile authenticator'a geçmesi ya da tetikleyiciyi kapatması (DDL, görünür).
-- Tüketim ≠ karar: onay_tuket kararı vermez, yalnız sahibin verdiği kararı bir kez harcar; doğrudan SQL
-- kullanan robot (n8n) onay_tuket'i çağırabilir ama onay üretemez.
create or replace function approvals_dis_eylem_koru() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'INSERT' then
    if new.subject_type like 'dis_eylem:%' and (
         new.status <> 'pending' or new.tuketildi_at is not null
      or new.decided_at is not null or new.decided_by is not null
      or new.content_hash is distinct from encode(sha256(convert_to(new.payload::text, 'UTF8')), 'hex')
      or new.expires_at is null or new.expires_at <= now() or new.expires_at > now() + interval '7 days') then
      raise exception '0095: dış eylem onayı yalnız bekliyor, mühürlü ve en çok 7 günlük doğar (onay_iste)'
        using errcode = 'raise_exception';
    end if;
    return new;
  end if;
  if old.subject_type not like 'dis_eylem:%' then
    if new.subject_type like 'dis_eylem:%' then
      raise exception '0095: kayıt dış eylem onayına çevrilemez; onay_iste ile yeni onay aç' using errcode = 'raise_exception';
    end if;
    return new;
  end if;
  if new.payload is distinct from old.payload
     or new.content_hash is distinct from old.content_hash
     or new.owner_id  is distinct from old.owner_id
     or new.kind      is distinct from old.kind
     or new.subject_type is distinct from old.subject_type
     or new.subject_id   is distinct from old.subject_id
     or new.expires_at   is distinct from old.expires_at
     or new.created_at   is distinct from old.created_at then
    raise exception '0095: mühürlü onay satırı değiştirilemez; içerik değiştiyse yeni onay aç'
      using errcode = 'raise_exception';
  end if;
  if old.tuketildi_at is not null and new.tuketildi_at is distinct from old.tuketildi_at then
    raise exception '0095: tüketilmiş onay geri açılamaz' using errcode = 'raise_exception';
  end if;
  if old.status <> new.status and not (
       (old.status = 'pending'  and new.status in ('approved','rejected','expired'))
    or (old.status = 'approved' and new.status = 'expired' and old.tuketildi_at is null)) then
    raise exception '0095: onay durumu % → % geçişi yasak', old.status, new.status
      using errcode = 'raise_exception';
  end if;
  if new.tuketildi_at is not null and old.tuketildi_at is null and old.status <> 'approved' then
    raise exception '0095: onaylanmamış satır tüketilemez' using errcode = 'raise_exception';
  end if;
  if (new.decided_by is distinct from old.decided_by or new.decided_at is distinct from old.decided_at
      or new.decision_note is distinct from old.decision_note)
     and not (old.status = 'pending' and new.status in ('approved', 'rejected')) then
    raise exception '0095: karar alanları karar anından sonra değiştirilemez' using errcode = 'raise_exception';
  end if;
  if old.status = 'pending' and new.status in ('approved', 'rejected') and (
       session_user <> 'authenticator'
    or coalesce(auth.role(), '') <> 'authenticated'
    or auth.uid() is null
    or new.decided_by is distinct from auth.uid()
    or new.decided_at is null
    or not exists (select 1 from owners o where o.id = old.owner_id and o.auth_user_id = auth.uid())) then
    raise exception '0095: karar yalnız sahibin oturumuyla verilir (onay_karar); robot onaylayamaz'
      using errcode = 'raise_exception';
  end if;
  return new;
end $$;

drop trigger if exists approvals_dis_eylem_koru_trg on approvals;
create trigger approvals_dis_eylem_koru_trg
  before insert or update on approvals
  for each row execute function approvals_dis_eylem_koru();

-- Her karar defterde: yol ne olursa olsun pending → approved/rejected bir 'approval.decided' satırı yazar.
create or replace function approvals_dis_eylem_karar_izi() returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if old.subject_type like 'dis_eylem:%' and old.status = 'pending' and new.status in ('approved', 'rejected') then
    perform log_event(new.owner_id, 'approval.decided', new.id,
      jsonb_build_object('karar', new.status, 'content_hash', new.content_hash, 'tur', new.subject_type,
                         'decided_by', new.decided_by), 'owner');
  end if;
  return null;
end $$;

drop trigger if exists approvals_dis_eylem_karar_izi_trg on approvals;
create trigger approvals_dis_eylem_karar_izi_trg
  after update of status on approvals
  for each row execute function approvals_dis_eylem_karar_izi();

create or replace function approvals_dis_eylem_silinmez() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if old.subject_type like 'dis_eylem:%' then
    raise exception '0095: dış eylem onayı silinmez (kanıt defteri)' using errcode = 'raise_exception';
  end if;
  return old;
end $$;

drop trigger if exists approvals_dis_eylem_silinmez_trg on approvals;
create trigger approvals_dis_eylem_silinmez_trg
  before delete on approvals
  for each row execute function approvals_dis_eylem_silinmez();

-- ── 3 · push_abonelik ───────────────────────────────────────────────────────
create table if not exists push_abonelik (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references owners(id) on delete cascade,
  auth_user_id  uuid not null references auth.users(id) on delete cascade,
  endpoint      text not null unique,
  p256dh        text not null,
  auth          text not null,
  cihaz         text,
  created_at    timestamptz not null default now(),
  son_basari_at timestamptz,
  iptal_at      timestamptz,
  -- Gönderici bu adrese POST eder: yalnız bilinen push servisleri (SSRF kapısı).
  constraint push_abonelik_endpoint_chk check (
    endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  constraint push_abonelik_anahtar_chk check (
    p256dh ~ '^[A-Za-z0-9_-]{86,88}={0,2}$' and auth ~ '^[A-Za-z0-9_-]{21,24}={0,2}$')
);
create index if not exists push_abonelik_owner_idx on push_abonelik (owner_id) where iptal_at is null;

alter table push_abonelik enable row level security;
revoke all on push_abonelik from anon, authenticated;
grant select on push_abonelik to authenticated;
grant select, insert, update, delete on push_abonelik to service_role;
drop policy if exists push_abonelik_owner_select on push_abonelik;
create policy push_abonelik_owner_select on push_abonelik
  for select to authenticated using (owner_id = current_owner_id());

comment on table push_abonelik is
  '0095: telefon/tarayıcı Web Push uçları. Kiracı yalnız görür; ekleme/iptal push_abone_ol/push_abone_sil ile.';

-- ── 4 · Kiracı RPC'leri (authenticated) ─────────────────────────────────────
create or replace function push_abone_ol(p_endpoint text, p_p256dh text, p_auth text, p_cihaz text default null)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); v_id uuid;
begin
  if v_owner is null or auth.uid() is null then
    raise exception '0095: giriş yok' using errcode = 'insufficient_privilege';
  end if;
  insert into push_abonelik (owner_id, auth_user_id, endpoint, p256dh, auth, cihaz)
  values (v_owner, auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_cihaz, 200))
  on conflict (endpoint) do update
     set auth_user_id = excluded.auth_user_id,
         p256dh = excluded.p256dh, auth = excluded.auth, cihaz = excluded.cihaz,
         iptal_at = null
   where push_abonelik.owner_id = excluded.owner_id
  returning id into v_id;
  -- Denetçi #135 ◐: uç adresi başka hesaba kayıtlıysa sahip DEĞİŞMEZ (bildirim başka hesaba çekilemez).
  if v_id is null then
    raise exception '0095: bu cihaz başka bir hesaba bağlı; önce o hesaptan bildirimi kapat' using errcode = 'unique_violation';
  end if;
  perform log_event(v_owner, 'push.abone', v_id, jsonb_build_object('cihaz', left(p_cihaz, 200)), 'owner');
  return v_id;
end $$;

create or replace function push_abone_sil(p_endpoint text)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); v_n integer;
begin
  if v_owner is null then
    raise exception '0095: giriş yok' using errcode = 'insufficient_privilege';
  end if;
  update push_abonelik set iptal_at = now()
   where endpoint = p_endpoint and owner_id = v_owner and iptal_at is null;
  get diagnostics v_n = row_count;
  if v_n > 0 then perform log_event(v_owner, 'push.iptal', null, '{}'::jsonb, 'owner'); end if;
  return v_n;
end $$;

-- Karar. Dönüş: onaylandi · reddedildi · giris_yok · bulunamadi · kapsam_disi · karar_verilmis ·
-- suresi_doldu · muhur_uyusmuyor. Başka kiracının satırı "bulunamadi" döner (varlığı sızmaz).
create or replace function onay_karar(p_id uuid, p_karar text, p_muhur text, p_not text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); r approvals%rowtype;
begin
  if v_owner is null or auth.uid() is null then return 'giris_yok'; end if;
  if p_karar not in ('approved','rejected') then
    raise exception '0095: karar approved|rejected olmalı' using errcode = 'invalid_parameter_value';
  end if;
  select * into r from approvals where id = p_id and owner_id = v_owner for update;
  if not found then return 'bulunamadi'; end if;
  if r.subject_type not like 'dis_eylem:%' then return 'kapsam_disi'; end if;
  if r.status <> 'pending' then return 'karar_verilmis'; end if;
  if r.expires_at is null or r.expires_at <= now() then
    update approvals set status = 'expired' where id = r.id;
    perform log_event(v_owner, 'approval.expired', r.id, jsonb_build_object('asama', 'karar'), 'owner', 'warn');
    return 'suresi_doldu';
  end if;
  if p_muhur is distinct from r.content_hash then
    perform log_event(v_owner, 'approval.muhur_uyusmuyor', r.id,
      jsonb_build_object('asama', 'karar'), 'owner', 'warn');
    return 'muhur_uyusmuyor';
  end if;
  update approvals
     set status = p_karar, decided_by = auth.uid(), decided_at = now(),
         decision_note = nullif(btrim(coalesce(p_not, '')), '')
   where id = r.id;
  -- 'approval.decided' satırını approvals_dis_eylem_karar_izi tetikleyicisi yazar.
  return case p_karar when 'approved' then 'onaylandi' else 'reddedildi' end;
end $$;

-- ── 5 · Robot RPC'leri (yalnız service_role) ────────────────────────────────
-- Onay aç. p_icerik: {alici:[…], konu, metin, ekler:[{ad, sha256, boyut}], …} — ne gönderilecekse o.
create or replace function onay_iste(p_owner_id uuid, p_tur text, p_ozet text, p_icerik jsonb,
                                     p_sure interval default interval '24 hours')
returns table (id uuid, content_hash text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_id uuid; v_hash text; v_bitis timestamptz;
begin
  if p_tur is null or p_tur !~ '^[a-z][a-z0-9_]{1,30}$' then
    raise exception '0095: tur küçük harf ascii olmalı (mail, wa, yayin, deneme…)' using errcode = 'invalid_parameter_value';
  end if;
  if p_icerik is null or jsonb_typeof(p_icerik) <> 'object' or p_icerik = '{}'::jsonb then
    raise exception '0095: içerik boş olamaz' using errcode = 'invalid_parameter_value';
  end if;
  if p_ozet is null or btrim(p_ozet) = '' then
    raise exception '0095: özet zorunlu' using errcode = 'invalid_parameter_value';
  end if;
  if p_sure is null or p_sure <= interval '0' or p_sure > interval '7 days' then
    raise exception '0095: süre 0 ile 7 gün arasında olmalı' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from owners o where o.id = p_owner_id) then
    raise exception '0095: owner yok' using errcode = 'foreign_key_violation';
  end if;
  v_hash  := encode(sha256(convert_to(p_icerik::text, 'UTF8')), 'hex');
  v_bitis := now() + p_sure;
  insert into approvals (owner_id, kind, subject_type, subject_id, summary, payload, content_hash, expires_at)
  values (p_owner_id, 'message_batch', 'dis_eylem:' || p_tur, gen_random_uuid(), left(p_ozet, 300),
          p_icerik, v_hash, v_bitis)
  returning approvals.id into v_id;
  perform log_event(p_owner_id, 'approval.requested', v_id,
    jsonb_build_object('tur', p_tur, 'content_hash', v_hash, 'expires_at', v_bitis), 'engine');
  id := v_id; content_hash := v_hash; expires_at := v_bitis;
  return next;
end $$;

-- TEK KAPI. Dönüş (izin, sebep). izin=true yalnız: satır var ∧ dis_eylem ∧ tüketilmemiş ∧ süresi
-- dolmamış ∧ approved ∧ sha256(p_icerik) = content_hash ∧ platform send_enabled = true.
-- true dönerse satır o anda tüketilir; ikinci çağrı 'zaten_kullanildi'. Her sonuç events'e yazılır.
create or replace function onay_tuket(p_id uuid, p_icerik jsonb)
returns table (izin boolean, sebep text)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r approvals%rowtype; v_flag jsonb; v_sebep text; v_hash text;
begin
  select * into r from approvals a where a.id = p_id for update;
  if not found then
    izin := false; sebep := 'bulunamadi'; return next; return;
  end if;
  v_hash := encode(sha256(convert_to(coalesce(p_icerik, 'null'::jsonb)::text, 'UTF8')), 'hex');
  select value into v_flag from platform_flags where key = 'send_enabled';

  if r.subject_type not like 'dis_eylem:%' then v_sebep := 'kapsam_disi';
  elsif r.tuketildi_at is not null then       v_sebep := 'zaten_kullanildi';
  elsif r.status = 'expired' or r.expires_at is null or r.expires_at <= now() then
    v_sebep := 'suresi_doldu';
    if r.status in ('pending','approved') then update approvals set status = 'expired' where id = r.id; end if;
  elsif r.status <> 'approved' then            v_sebep := 'onaylanmadi_' || r.status;
  elsif v_hash is distinct from r.content_hash then v_sebep := 'icerik_degisti';
  elsif coalesce(v_flag, 'false'::jsonb) <> 'true'::jsonb then v_sebep := 'platform_send_disabled';
  else v_sebep := null;
  end if;

  if v_sebep is not null then
    perform log_event(r.owner_id, 'approval.consume_denied', r.id,
      jsonb_build_object('sebep', v_sebep, 'tur', r.subject_type), 'engine', 'warn',
      null, array['approval_row','consumed','expiry','status','content_hash','platform_flag']);
    izin := false; sebep := v_sebep; return next; return;
  end if;

  update approvals set tuketildi_at = now() where id = r.id;
  perform log_event(r.owner_id, 'approval.consumed', r.id,
    jsonb_build_object('tur', r.subject_type, 'content_hash', r.content_hash), 'engine', 'info',
    null, array['approval_row','consumed','expiry','status','content_hash','platform_flag']);
  izin := true; sebep := 'onaylandi'; return next;
end $$;

-- Gönderici için: owner'ın açık uçları ve push sonucu kaydı.
create or replace function push_uclari(p_owner_id uuid)
returns table (id uuid, endpoint text, p256dh text, auth text)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select id, endpoint, p256dh, auth from push_abonelik
   where owner_id = p_owner_id and iptal_at is null order by created_at;
$$;

create or replace function push_sonuc(p_abonelik_id uuid, p_onay_id uuid, p_http integer)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid;
begin
  select owner_id into v_owner from push_abonelik where id = p_abonelik_id;
  if not found then return; end if;
  if p_http between 200 and 299 then
    update push_abonelik set son_basari_at = now() where id = p_abonelik_id;
    update approvals set bildirim_sayisi = bildirim_sayisi + 1, son_bildirim_at = now()
     where id = p_onay_id and owner_id = v_owner;
  elsif p_http in (404, 410) then
    update push_abonelik set iptal_at = now() where id = p_abonelik_id and iptal_at is null;
  end if;
  perform log_event(v_owner, 'push.gonderildi', p_onay_id,
    jsonb_build_object('abonelik', p_abonelik_id, 'http', p_http), 'engine',
    case when p_http between 200 and 299 then 'info' else 'warn' end);
end $$;

-- ── 6 · Yetkiler (en az yetki, D8) ──────────────────────────────────────────
revoke all on function push_abone_ol(text, text, text, text) from public, anon;
revoke all on function push_abone_sil(text)                  from public, anon;
revoke all on function onay_karar(uuid, text, text, text)    from public, anon;
grant execute on function push_abone_ol(text, text, text, text) to authenticated, service_role;
grant execute on function push_abone_sil(text)                  to authenticated, service_role;
grant execute on function onay_karar(uuid, text, text, text)    to authenticated;

revoke all on function onay_iste(uuid, text, text, jsonb, interval) from public, anon, authenticated;
revoke all on function onay_tuket(uuid, jsonb)                      from public, anon, authenticated;
revoke all on function push_uclari(uuid)                            from public, anon, authenticated;
revoke all on function push_sonuc(uuid, uuid, integer)              from public, anon, authenticated;
revoke all on function approvals_dis_eylem_koru()                   from public, anon, authenticated;
revoke all on function approvals_dis_eylem_silinmez()               from public, anon, authenticated;
revoke all on function approvals_dis_eylem_karar_izi()              from public, anon, authenticated;
grant execute on function onay_iste(uuid, text, text, jsonb, interval) to service_role;
grant execute on function onay_tuket(uuid, jsonb)                      to service_role;
grant execute on function push_uclari(uuid)                            to service_role;
grant execute on function push_sonuc(uuid, uuid, integer)             to service_role;

-- ── 8 · Tek onay ayarı (I5 · A24) ───────────────────────────────────────────
-- Kullanıcı 17 Eyl: "claude iostaki gibi istiyorum ben de musteri de". Plan §7.0: tek ayar, dış
-- aksiyonda her zaman sor. Kipler [TÜRETİLDİ; kapsamları ONAY-GEREKSINIM §C "Açık" satırında yazılı
-- değildi]: her_eylem = iç iş de sorulur (varsayılan) · kritik = iç işte yalnız kritik adım sorulur ·
-- kural = iç iş robotun kurallarıyla sormadan yürür. Üçünde de dış aksiyon sorulur.
-- Bugüne kadar bu ayarın iki tarayıcı kopyası vardı, sunucuda okuyan 0: localStorage "Onay kuyruğu"
-- anahtarı (app/index.html renderSettings) ve owners.settings.auto_approve_cap_tl (yazan /app,
-- okuyan kod yok). İkisi de /app'ten kaldırılır; tek kaynak bu tablodur. owners.settings'e
-- konmadı: owners_self_update kiracıya bütün satırı yazdırır, değişiklik deftere düşmezdi.
create table if not exists onay_ayari (
  owner_id   uuid primary key references owners(id) on delete cascade,
  kip        text not null default 'her_eylem' check (kip in ('her_eylem', 'kritik', 'kural')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table onay_ayari enable row level security;
revoke all on onay_ayari from anon, authenticated;
grant select on onay_ayari to authenticated;
grant select, insert, update, delete on onay_ayari to service_role;
drop policy if exists onay_ayari_owner_select on onay_ayari;
create policy onay_ayari_owner_select on onay_ayari
  for select to authenticated using (owner_id = (select current_owner_id()));
comment on table onay_ayari is
  '0095: tek onay ayarı (I5). Kiracı onay_ayari_yaz() ile değiştirir; robot onay_gerekli_mi() ile okur. '
  'Dış aksiyon her kipte sorulur; onay_tuket kipi okumaz.';

-- Kiracı: kendi kipini okur (satır yoksa varsayılan her_eylem).
create or replace function onay_ayari_oku()
returns text
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((select kip from onay_ayari where owner_id = current_owner_id()), 'her_eylem');
$$;

-- Kiracı: kendi kipini yazar; her değişiklik events'e (B11).
create or replace function onay_ayari_yaz(p_kip text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id(); v_eski text;
begin
  if v_owner is null or auth.uid() is null then
    raise exception '0095: giriş yok' using errcode = 'insufficient_privilege';
  end if;
  if p_kip is null or p_kip not in ('her_eylem', 'kritik', 'kural') then
    raise exception '0095: kip her_eylem|kritik|kural olmalı' using errcode = 'invalid_parameter_value';
  end if;
  select kip into v_eski from onay_ayari where owner_id = v_owner;
  insert into onay_ayari (owner_id, kip, updated_at, updated_by)
  values (v_owner, p_kip, now(), auth.uid())
  on conflict (owner_id) do update set kip = excluded.kip, updated_at = now(), updated_by = auth.uid();
  perform log_event(v_owner, 'onay_ayari.degisti', null,
    jsonb_build_object('eski', coalesce(v_eski, 'her_eylem'), 'yeni', p_kip), 'owner');
  return p_kip;
end $$;

-- Robot: bu adımı sormalı mı? Dış aksiyonda (p_dis) kipten bağımsız TRUE (B2, B19). Kayıt yoksa
-- ya da owner bilinmiyorsa TRUE (kapalı arıza). Yalnız service_role.
create or replace function onay_gerekli_mi(p_owner_id uuid, p_dis boolean, p_kritik boolean default false)
returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select case
    when p_dis is not false then true
    else case coalesce((select kip from onay_ayari where owner_id = p_owner_id), 'her_eylem')
           when 'kural'  then false
           when 'kritik' then coalesce(p_kritik, true)
           else true
         end
  end;
$$;

revoke all on function onay_ayari_oku()                          from public, anon;
revoke all on function onay_ayari_yaz(text)                      from public, anon;
revoke all on function onay_gerekli_mi(uuid, boolean, boolean)   from public, anon, authenticated;
grant execute on function onay_ayari_oku()                        to authenticated, service_role;
grant execute on function onay_ayari_yaz(text)                    to authenticated;
grant execute on function onay_gerekli_mi(uuid, boolean, boolean) to service_role;

-- ── 7 · Öz-doğrulama (YAPI; davranış sınaması supabase/tests/bildirim_onay_sinama.sql) ─────────
-- Canlıda koşan bu blok veri yazmaz ve platform_flags'e DOKUNMAZ: kill switch'i sınamak için
-- çevirmek, canlıda o anda bekleyen bir gönderimi geçirebilirdi. Davranış yalnız test DB'sinde.
do $$
declare v_eksik text[] := '{}';
begin
  if has_function_privilege('authenticated', 'onay_tuket(uuid, jsonb)', 'execute') then v_eksik := v_eksik || 'authenticated onay_tuket'::text; end if;
  if has_function_privilege('authenticated', 'onay_iste(uuid, text, text, jsonb, interval)', 'execute') then v_eksik := v_eksik || 'authenticated onay_iste'::text; end if;
  if has_function_privilege('authenticated', 'push_uclari(uuid)', 'execute') then v_eksik := v_eksik || 'authenticated push_uclari'::text; end if;
  if has_function_privilege('anon', 'onay_karar(uuid, text, text, text)', 'execute') then v_eksik := v_eksik || 'anon onay_karar'::text; end if;
  if has_function_privilege('anon', 'push_abone_ol(text, text, text, text)', 'execute') then v_eksik := v_eksik || 'anon push_abone_ol'::text; end if;
  if not has_function_privilege('authenticated', 'onay_karar(uuid, text, text, text)', 'execute') then v_eksik := v_eksik || 'authenticated onay_karar yok'::text; end if;
  if not has_function_privilege('service_role', 'onay_tuket(uuid, jsonb)', 'execute') then v_eksik := v_eksik || 'service_role onay_tuket yok'::text; end if;
  if has_table_privilege('authenticated', 'push_abonelik', 'insert') then v_eksik := v_eksik || 'authenticated push_abonelik insert'::text; end if;
  if has_table_privilege('authenticated', 'approvals', 'update') then v_eksik := v_eksik || 'authenticated approvals update'::text; end if;
  if not exists (select 1 from pg_trigger where tgname = 'approvals_dis_eylem_koru_trg' and not tgisinternal
                 and (tgtype & 4) <> 0 and (tgtype & 16) <> 0) then v_eksik := v_eksik || 'koru trigger (insert+update)'::text; end if;
  if not exists (select 1 from pg_trigger where tgname = 'approvals_dis_eylem_karar_izi_trg' and not tgisinternal) then v_eksik := v_eksik || 'karar izi trigger'::text; end if;
  if not exists (select 1 from pg_trigger where tgname = 'approvals_dis_eylem_silinmez_trg' and not tgisinternal) then v_eksik := v_eksik || 'silinmez trigger'::text; end if;
  if not (select relrowsecurity from pg_class where oid = 'push_abonelik'::regclass) then v_eksik := v_eksik || 'push_abonelik RLS'::text; end if;
  if has_function_privilege('authenticated', 'onay_gerekli_mi(uuid, boolean, boolean)', 'execute') then v_eksik := v_eksik || 'authenticated onay_gerekli_mi'::text; end if;
  if has_function_privilege('anon', 'onay_ayari_yaz(text)', 'execute') then v_eksik := v_eksik || 'anon onay_ayari_yaz'::text; end if;
  if has_table_privilege('authenticated', 'onay_ayari', 'update') then v_eksik := v_eksik || 'authenticated onay_ayari update'::text; end if;
  if not (select relrowsecurity from pg_class where oid = 'onay_ayari'::regclass) then v_eksik := v_eksik || 'onay_ayari RLS'::text; end if;
  if array_length(v_eksik, 1) > 0 then
    raise exception '0095 ❌ yapı: %', array_to_string(v_eksik, ' · ');
  end if;
  raise notice '0095 ✅ onay sistemi: 5 kiracı RPC · 5 robot RPC (yalnız service_role) · mühür değişmez · push_abonelik + onay_ayari RLS';
end $$;
