-- ============================================================================
-- 0077 — TESLİM BEKÇİSİ: Resend olayları events'e · e-posta başına teslim durumu
--        · bekçi raporu · imza sırrı Vault'tan (n8n'de $env kapalı)
-- ============================================================================
-- Neden (ölçüldü, Bilinc/recla/kararlar-23eyl/RESEND-DURUM.md §5):
--   22-23 Eyl'de Resend 10 bildirime kimlik (id) döndürdü, yusuf@ kutusuna 0 düştü.
--   "id döndü" yalnız "kuyruğa aldım" demek. Teslimi gösteren tek kaynak Resend'in
--   webhook olayları; kasadaki anahtar okuma yapamıyor (GET /emails/{id} → 401).
--   Kullanıcı Resend panelinde elle bakıyordu. Bu dosya o bakışı sisteme devreder.
--
-- Ders (ham Masters, grep -F ile birebir):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:
--     "Log everything - every action auditable"
--   lX9YlG3M · Loops For Agentic Systems · 02-ALTYAZI-ASR-SES.txt:368:
--     "the verifiers is when you literally check your results to make sure that everything makes sense"
--   Resend'e özgü kısım (webhook olay adları, svix imzası) derslerde YOK → [TÜRETİLDİ],
--   kaynak resend.com/docs/dashboard/webhooks/event-types (24 Eyl okundu).
--
-- ŞEMA: yeni tablo YOK. events (0001, append-only 0048) kullanılır.
--   type    = 'resend.' || <Resend olay tipi>   ör. resend.email.delivered
--   payload = { svix_id, email_id, to[], from, subject, olay_zamani, kaynak, tags, detay }
--   Bekçinin kendi izleri 'bekci.*' tipindedir (resend.* değil): bekci.uyari ·
--   bekci.ozet · bekci.uyari_dustu · bekci.geriye_donuk.
--
--   1 · events_resend_svix_uq    aynı Svix mesajı (Resend tekrar denemesi) 2. satır yazmaz
--   2 · resend_olay_yaz()         tek yazıcı: olay + (delivered ise) messages.delivered_at
--   3 · resend_imza_beklenen()    imza sırrı Vault'ta ise beklenen imzayı DB hesaplar;
--                                 sır DB'den hiç çıkmaz (n8n koşu kaydına düşmez)
--   4 · resend_teslim             e-posta başına son durum (görünüm)
--   5 · resend_bekci_raporu()     bekçinin tek okuma noktası (jsonb)
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh → "teslim bekçisi" bölümü (teslim_bekcisi_sinama.py):
--          n8n akışlarının GERÇEK SQL'i, bu fonksiyonlar ve Node crypto imzası karşılaştırılır.
--   canlı: select resend_bekci_raporu();   -- webhook bağlanınca sayilar.gonderilen > 0
--
-- ## ROLLBACK
--   drop function if exists resend_bekci_raporu(timestamptz, interval, interval);
--   drop view     if exists resend_teslim;
--   drop function if exists resend_imza_beklenen(text, text, text);
--   drop function if exists resend_olay_yaz(text, text, text, jsonb, text, text);
--   drop index    if exists events_resend_email_idx;
--   drop index    if exists events_resend_svix_uq;
--   (events satırları append-only; yazılmış resend.* olayları kalır — denetim izi.)
-- ============================================================================


-- ── 1 · tekrar denemede çift satır yok · e-posta kimliğiyle hızlı arama ─────
-- Resend başarısız teslimi 5 sn · 5 dk · 30 dk · 2 sa · 5 sa · 10 sa sonra yeniden
-- dener (resend.com/docs/dashboard/webhooks/introduction). Aynı mesajın svix-id'si aynıdır.
create unique index if not exists events_resend_svix_uq
  on events ((payload->>'svix_id'))
  where type like 'resend.%';

create index if not exists events_resend_email_idx
  on events ((payload->>'email_id'))
  where type like 'resend.%';


-- ── 2 · tek yazıcı ───────────────────────────────────────────────────────────
-- Her zaman tam 1 satır döner (0 satır dönen Postgres düğümü ardındaki düğümü
-- hiç çalıştırmaz — mail-outbound "Mesaj + owner + alias" notu).
--   yeni=false → aynı svix_id daha önce yazılmış (tekrar deneme); hiçbir şey değişmez.
-- delivered olayı messages.status'u DEĞİŞTİRMEZ, yalnız delivered_at yazar:
--   app/index.html ve 0068-0070 'sent' durumunu sayıyor; durum değişirse o sayımlar kayar.
create or replace function resend_olay_yaz(
  p_svix_id     text,
  p_tip         text,
  p_email_id    text,
  p_payload     jsonb,
  p_severity    text default 'info',
  p_olay_zamani text default null
) returns table (event_id bigint, yeni boolean, message_id uuid, teslim_isaretlendi boolean)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_zaman  timestamptz;
  v_ham    text;
  v_msg    uuid;
  v_owner  uuid;
  v_id     bigint;
  v_teslim boolean := false;
begin
  if coalesce(p_svix_id, '') = '' then
    raise exception 'resend_olay_yaz: svix_id boş — tekrar denemede çift satır olurdu';
  end if;
  if p_tip is null or p_tip not like 'resend.%' then
    raise exception 'resend_olay_yaz: tip ''resend.'' ile başlamalı (gelen: %)', p_tip;
  end if;

  -- Resend'in olay zamanı; okunamazsa satırın zamanı kullanılır, ham değer payload'da kalır (görünür)
  begin
    v_zaman := nullif(p_olay_zamani, '')::timestamptz;
  exception when others then
    v_zaman := null; v_ham := p_olay_zamani;
  end;

  if coalesce(p_email_id, '') <> '' then
    select m.id, m.owner_id into v_msg, v_owner
      from messages m
     where m.provider_message_id = p_email_id
       and m.direction = 'out'
     order by m.created_at desc
     limit 1;
  end if;

  insert into events (owner_id, type, ref_id, payload, actor, severity)
  values (v_owner, p_tip, v_msg,
          coalesce(p_payload, '{}'::jsonb)
            || jsonb_build_object('svix_id', p_svix_id,
                                  'email_id', nullif(p_email_id, ''),
                                  'olay_zamani', v_zaman)
            || case when v_ham is not null then jsonb_build_object('olay_zamani_ham', v_ham)
                    else '{}'::jsonb end,
          'system', coalesce(p_severity, 'info'))
  on conflict ((payload->>'svix_id')) where type like 'resend.%' do nothing
  returning id into v_id;

  if v_id is null then
    return query
      select (select e.id from events e
               where e.type like 'resend.%' and e.payload->>'svix_id' = p_svix_id
               limit 1),
             false, v_msg, false;
    return;
  end if;

  if p_tip = 'resend.email.delivered' and v_msg is not null then
    update messages
       set delivered_at = coalesce(v_zaman, now())
     where id = v_msg and delivered_at is null;
    v_teslim := found;
  end if;

  return query select v_id, true, v_msg, v_teslim;
end $$;

revoke all on function resend_olay_yaz(text, text, text, jsonb, text, text)
  from public, anon, authenticated;
grant execute on function resend_olay_yaz(text, text, text, jsonb, text, text) to service_role;


-- ── 3 · imza sırrı Vault'ta ise beklenen imza ────────────────────────────────
-- n8n'de düğüm içinden $env okumak KAPALI (22 Eyl 15:21 ölçüldü: "access to env vars
-- denied"). Açmak konteyneri yeniden başlatmak ve tüm Code düğümlerine tüm ortamı
-- açmak demek. Bu fonksiyon üçüncü yolu verir: sır Supabase Vault'ta
-- (ad: resend_webhook_secret) durur, HMAC'i veritabanı hesaplar, dışarı yalnız bu
-- mesaja özel imza çıkar. Sır n8n koşu kaydına, akış JSON'una, diske düşmez.
--   Svix: imza = base64( HMAC-SHA256( base64decode(sırrın whsec_ sonrası),
--                                     "<svix-id>.<svix-timestamp>.<ham gövde>" ) )
-- Vault yoksa ya da sır yoksa NULL → akış $env yoluna düşer (o da kapalıysa 500).
-- Yetki: çağıran rol Vault'u okuyabilmeli (security invoker). anon/authenticated
-- hiç çağıramaz: bu fonksiyonla imza üretmek webhook sahteciliği demek.
create or replace function resend_imza_beklenen(p_id text, p_ts text, p_govde_b64 text)
returns text
language plpgsql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
declare
  v_sir text;
begin
  if coalesce(p_id, '') = '' or coalesce(p_ts, '') = '' or p_govde_b64 is null then
    return null;
  end if;
  if to_regclass('vault.decrypted_secrets') is null then
    return null;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets
            where name = $1 order by created_at desc limit 1'
     into v_sir using 'resend_webhook_secret';
  if coalesce(v_sir, '') = '' then
    return null;
  end if;
  return encode(
    hmac(convert_to(p_id || '.' || p_ts || '.', 'UTF8') || decode(p_govde_b64, 'base64'),
         decode(regexp_replace(v_sir, '^whsec_', ''), 'base64'),
         'sha256'),
    'base64');
end $$;

revoke all on function resend_imza_beklenen(text, text, text) from public, anon, authenticated;
grant execute on function resend_imza_beklenen(text, text, text) to service_role;


-- ── 4 · e-posta başına teslim durumu ─────────────────────────────────────────
-- durum önceliği: sikayet > bounce > bastirildi > basarisiz > teslim > gecikmede > bekliyor
-- (teslimden SONRA gelen şikâyet/bounce durumu ezer: son söz alıcı tarafınındır)
-- Yalnız TESLİM YAŞAM DÖNGÜSÜ olayları sayılır. opened · clicked · received · scheduled events'e yazılır
-- ama durumu belirlemez: 24 Eyl gece Resend panelinde 19 olayın hepsi seçildi. Webhook'tan önce
-- gönderilip sonra açılan bir e-postanın tek olayı `opened` olur; o sayılsaydı 'bekliyor' → 30 dk sonra
-- yanlış "sessiz" uyarısı giderdi (teslim_bekcisi_sinama.py test 34, eski hâlde kırmızı ölçüldü).
create or replace view resend_teslim with (security_invoker = true) as
with o as (
  select payload->>'email_id'                                   as email_id,
         substr(type, 8)                                        as olay,   -- 'email.delivered'
         coalesce((payload->>'olay_zamani')::timestamptz, created_at) as zaman,
         created_at,
         payload
    from events
   where type like 'resend.email.%'   -- kısmi indeks (events_resend_email_idx) kullanılabilsin diye kalır
     and type in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed',
                  'resend.email.bounced', 'resend.email.complained', 'resend.email.failed',
                  'resend.email.suppressed')
     and coalesce(payload->>'email_id', '') <> ''
)
select email_id,
       (array_agg(payload->'to'->>0 order by zaman)
          filter (where payload->'to'->>0 is not null))[1]            as alici,
       (array_agg(payload->>'from' order by zaman)
          filter (where coalesce(payload->>'from', '') <> ''))[1]     as gonderen,
       (array_agg(payload->>'subject' order by zaman)
          filter (where coalesce(payload->>'subject', '') <> ''))[1]  as konu,
       (array_agg(payload->>'kaynak' order by zaman)
          filter (where coalesce(payload->>'kaynak', '') <> ''))[1]   as kaynak,
       min(zaman)                                                     as ilk_olay_at,
       min(zaman) filter (where olay = 'email.sent')                  as gonderildi_at,
       min(zaman) filter (where olay = 'email.delivered')             as teslim_at,
       min(zaman) filter (where olay = 'email.bounced')               as bounce_at,
       min(zaman) filter (where olay = 'email.complained')            as sikayet_at,
       min(zaman) filter (where olay = 'email.failed')                as basarisiz_at,
       min(zaman) filter (where olay = 'email.suppressed')            as bastirildi_at,
       count(*)   filter (where olay = 'email.delivery_delayed')      as gecikme_sayisi,
       (array_agg(olay order by zaman desc, created_at desc))[1]      as son_olay,
       max(zaman)                                                     as son_olay_at,
       (array_agg(payload->'detay' order by zaman desc, created_at desc)
          filter (where payload->'detay' is not null
                    and payload->'detay' <> '{}'::jsonb))[1]          as son_detay,
       case
         when bool_or(olay = 'email.complained')       then 'sikayet'
         when bool_or(olay = 'email.bounced')          then 'bounce'
         when bool_or(olay = 'email.suppressed')       then 'bastirildi'
         when bool_or(olay = 'email.failed')           then 'basarisiz'
         when bool_or(olay = 'email.delivered')        then 'teslim'
         when bool_or(olay = 'email.delivery_delayed') then 'gecikmede'
         else 'bekliyor'
       end                                                            as durum
  from o
 group by email_id;

revoke all on resend_teslim from anon, authenticated;
grant select on resend_teslim to service_role;


-- ── 5 · bekçi raporu ─────────────────────────────────────────────────────────
-- Ders: EteCuAzU · Notification Automation · 02-ALTYAZI-ASR-SES.txt:21:
--   "Finally, add a schedule trigger, set it to run every two hours and connect it to the"
-- lX9YlG3M · Loops For Agentic Systems · 02-ALTYAZI-ASR-SES.txt:967:
--   "But this email will trigger only if this thing happens."
-- Bekçi akışı (n8n-workflows/resend-bekci.json) bu fonksiyonu 2 saatte bir ve her
-- sabah çağırır. Uyarıyı yalnız yeni_sorunlar boş değilse atar.
--
-- Dönen jsonb:
--   sayilar        pencerede (varsayılan 24 sa) e-posta sayıları; bekçinin kendi iletileri hariç
--   sorunlar       sorunlu e-postalar + uyarı düzeyindeki diğer Resend olayları
--   yeni_sorunlar  sorunlar − daha önce bekci.uyari/bekci.ozet ile bildirilenler (anahtar: email_id:tur;
--                  webhook anahtarı 24 saatte bir yeniden bildirilir)
--   webhook        DOĞRULAYICI: bizim akışlarımızın kaydettiği Resend kimlikleri
--                  (message.sent · teshis.notified · payload.resend_id) Resend'den olay
--                  olarak geri geldi mi? Hiçbiri gelmediyse webhook kırık (sır yanlış,
--                  uç tanımsız, akış pasif) — bunu Resend panelini açmadan söyler.
--   kanal          bekçinin kendi uyarısı yusuf@'a teslim edildi mi (kendi kanalını ölçer)
--   geriye_donuk   22-23 Eyl 10 bildirimin tek seferlik okuma sonucu (bekci.geriye_donuk)
create or replace function resend_bekci_raporu(
  p_simdi       timestamptz default now(),
  p_pencere     interval    default '24 hours',
  p_sessiz_esik interval    default '30 minutes'
) returns jsonb
language sql
stable
security definer   -- events RLS'i (owner_id = current_owner_id()) owner'sız satırları gizler; n8n'in
                   -- bağlandığı rolün RLS'i atlayıp atlamadığı ÖLÇÜLMEDİ → rapor sahibinin yetkisiyle okur.
                   -- Çağırma yetkisi yalnız service_role (aşağıda); anon/authenticated çağıramaz.
set search_path = public, pg_catalog
as $$
with
t as (
  select *
    from resend_teslim
   where coalesce(gonderildi_at, ilk_olay_at) >  p_simdi - p_pencere
     and coalesce(gonderildi_at, ilk_olay_at) <= p_simdi
),
is_t as (   -- işin e-postaları (bekçinin kendi uyarı/özet iletileri hariç)
  select * from t where coalesce(kaynak, '') <> 'bekci'
),
sorun_e as (
  select email_id || ':' || (case when durum = 'bekliyor' then 'sessiz' else durum end) as anahtar,
         'eposta'::text                                                  as sinif,
         case when durum = 'bekliyor' then 'sessiz' else durum end       as tur,
         email_id, alici, konu,
         coalesce(son_olay_at, ilk_olay_at)                              as zaman,
         son_detay                                                       as detay
    from is_t
   where durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz', 'gecikmede')
      or (durum = 'bekliyor' and ilk_olay_at <= p_simdi - p_sessiz_esik)
),
sorun_o as (   -- e-posta dışı ya da tanınmayan Resend olayları (GTlPX3W1: beklenmeyen olay → yöneticiye)
  select 'olay:' || (payload->>'svix_id')                              as anahtar,
         'olay'::text                                                   as sinif,
         substr(type, 8)                                                as tur,
         payload->>'email_id'                                           as email_id,
         payload->'to'->>0                                              as alici,
         payload->>'subject'                                            as konu,
         created_at                                                     as zaman,
         payload->'detay'                                               as detay
    from events
   where type like 'resend.%'
     and severity in ('warn', 'error', 'critical')
     and type not in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed',
                      'resend.email.bounced', 'resend.email.complained', 'resend.email.failed',
                      'resend.email.suppressed', 'resend.email.opened', 'resend.email.clicked',
                      'resend.email.scheduled', 'resend.email.received')
     and created_at >  p_simdi - p_pencere
     and created_at <= p_simdi
),
bizim as (   -- webhook'tan BAĞIMSIZ kayıt: gönderen akışın kendi yazdığı Resend kimliği
  select distinct x.rid
    from (
      select payload->>'provider_message_id' as rid, created_at from events where type = 'message.sent'
      union all
      select payload#>>'{notify,provider_id}', created_at from events where type = 'teshis.notified'
      union all
      select payload->>'resend_id', created_at from events
       where type not like 'resend.%' and payload ? 'resend_id'
    ) x
   where coalesce(x.rid, '') <> ''
     and x.created_at >  p_simdi - p_pencere
     and x.created_at <= p_simdi - p_sessiz_esik
),
w as (
  select count(*)                                                         as bizim,
         count(*) filter (where not exists (
                    select 1 from events e
                     where e.type like 'resend.email.%'
                       and e.payload->>'email_id' = b.rid))               as gormedi
    from bizim b
),
w2 as (
  select w.bizim, w.gormedi,
         case when w.bizim = 0              then 'trafik_yok'
              when w.gormedi = w.bizim      then 'kirik'
              when w.gormedi > 0            then 'eksik'
              else 'saglikli' end                                         as durum,
         (select max(created_at) from events where type like 'resend.%')  as son_olay_at
    from w
),
sorun_w as (
  select 'webhook:' || w2.durum                                           as anahtar,
         'webhook'::text                                                  as sinif,
         'webhook_' || w2.durum                                           as tur,
         null::text as email_id, null::text as alici, null::text as konu,
         p_simdi                                                          as zaman,
         jsonb_build_object('bizim_kayit', w2.bizim, 'resend_gormedi', w2.gormedi,
                            'son_resend_olayi', w2.son_olay_at)          as detay
    from w2
   where w2.durum in ('kirik', 'eksik')
),
sorunlar as (
  select * from sorun_e
  union all select * from sorun_o
  union all select * from sorun_w
),
uyarilan as (
  select jsonb_array_elements_text(payload->'anahtarlar') as anahtar, created_at
    from events
   where type in ('bekci.uyari', 'bekci.ozet')   -- yalnız GİDEN ileti sayılır; bekci.uyari_dustu sayılmaz
     and jsonb_typeof(payload->'anahtarlar') = 'array'
),
yeni as (
  select s.*
    from sorunlar s
   where not exists (
           select 1 from uyarilan u
            where u.anahtar = s.anahtar
              and (s.sinif <> 'webhook' or u.created_at > p_simdi - interval '24 hours'))
),
k_son as (   -- bekçinin kendi son iletisi (eşik kadar eski olmalı ki olayı gelmiş olsun)
  select payload->>'resend_id' as rid, created_at
    from events
   where type in ('bekci.uyari', 'bekci.ozet')
     and coalesce(payload->>'resend_id', '') <> ''
     and created_at <= p_simdi - p_sessiz_esik
   order by created_at desc
   limit 1
),
k as (
  select (select rid from k_son)                                          as son_id,
         (select created_at from k_son)                                   as son_at,
         (select rt.durum from resend_teslim rt
           where rt.email_id = (select rid from k_son))                   as son_durum,
         (select count(*) from t
           where coalesce(t.kaynak, '') = 'bekci'
             and t.durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz'))  as bekci_sorun
),
g as (
  select payload from events where type = 'bekci.geriye_donuk'
)
select jsonb_build_object(
  'simdi',          p_simdi,
  'pencere_saat',   round(extract(epoch from p_pencere) / 3600, 2),
  'sessiz_esik_dk', round(extract(epoch from p_sessiz_esik) / 60, 2),
  'sayilar', (
    select jsonb_build_object(
      'eposta',     count(*),
      'gonderilen', count(*) filter (where gonderildi_at is not null),
      'teslim',     count(*) filter (where durum = 'teslim'),
      'bounce',     count(*) filter (where durum = 'bounce'),
      'sikayet',    count(*) filter (where durum = 'sikayet'),
      'basarisiz',  count(*) filter (where durum = 'basarisiz'),
      'bastirildi', count(*) filter (where durum = 'bastirildi'),
      'gecikmede',  count(*) filter (where durum = 'gecikmede'),
      'bekliyor',   count(*) filter (where durum = 'bekliyor'))
      from is_t),
  'sorunlar', coalesce((
    select jsonb_agg(jsonb_build_object('anahtar', anahtar, 'sinif', sinif, 'tur', tur,
                                        'email_id', email_id, 'alici', alici, 'konu', konu,
                                        'zaman', zaman, 'detay', detay) order by zaman, anahtar)
      from sorunlar), '[]'::jsonb),
  'yeni_sorunlar', coalesce((
    select jsonb_agg(jsonb_build_object('anahtar', anahtar, 'sinif', sinif, 'tur', tur,
                                        'email_id', email_id, 'alici', alici, 'konu', konu,
                                        'zaman', zaman, 'detay', detay) order by zaman, anahtar)
      from yeni), '[]'::jsonb),
  'webhook', (
    select jsonb_build_object('durum', durum, 'bizim_kayit', bizim, 'resend_gormedi', gormedi,
                              'son_resend_olayi', son_olay_at)
      from w2),
  'kanal', (
    select jsonb_build_object(
      'son_ileti_id', son_id, 'son_ileti_at', son_at, 'son_ileti_durum', son_durum,
      'bekci_sorun', bekci_sorun,
      'durum', case
                 when bekci_sorun > 0
                   or son_durum in ('sikayet', 'bounce', 'bastirildi', 'basarisiz') then 'kirik'
                 when son_durum = 'teslim'                                         then 'saglam'
                 when son_id is null                                               then 'olcum_yok'
                 else 'belirsiz' end)
      from k),
  'geriye_donuk', jsonb_build_object(
      'okunan', (select count(*) from g),
      'hata',   (select count(*) from g where payload->>'hata' is not null),
      'son_olaylar', coalesce((
         select jsonb_object_agg(le, n)
           from (select payload->>'last_event' as le, count(*) as n
                   from g where payload->>'last_event' is not null
                  group by 1) x), '{}'::jsonb))
);
$$;

revoke all on function resend_bekci_raporu(timestamptz, interval, interval)
  from public, anon, authenticated;
grant execute on function resend_bekci_raporu(timestamptz, interval, interval) to service_role;

do $$ begin
  raise notice '0077 ✅ teslim bekçisi: resend_olay_yaz · resend_imza_beklenen · resend_teslim · resend_bekci_raporu';
end $$;
