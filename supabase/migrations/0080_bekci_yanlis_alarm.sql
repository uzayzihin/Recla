-- ============================================================================
-- 0080 — BEKÇİ RAPORU: ilk canlı koşunun iki yanlış alarmı (25 Eyl 04:00, n8n yürütme 621)
-- ============================================================================
-- Ölçüldü (Robotlar/kurulum/kayit/20260925-032608-resend-gecis-o2/bekci_yurutme_cikti.txt ·
-- Robotlar/site/kayit/*-bekci-yanlis-alarm/OLGULAR.md; n8n API salt okur, 25 Eyl 04:1x):
--   Konu "Recla bekçi: 4 yeni teslim sorunu · webhook kırık" · sayılar gönderilen 3 · teslim 3 · bounce 0.
--   (1) 3 "sorun" = resend.domain.updated (24 Eyl 18:11:23Z · 18:12:19Z · 18:15:31Z; bildirim.recla.app
--       alanının DNS doğrulama adımları, status pending; email_id yok). Parse (mail-bounce.json "Olay parse",
--       BILINEN satırı) bu BİLİNEN tipe severity 'warn' verir; 0077 sorun_o "severity in ('warn','error',
--       'critical')" ile warn düzeyli her e-posta dışı olayı sorun sayıyordu. Alan ayarı teslim sorunu değildir.
--   (2) "webhook kırık: bizim kaydımız 1 · olayı gelmeyen 1": tek kayıt teshis.notified 24 Eyl 14:35:42Z
--       (yürütme 582, eski Teşhis Formu Wx5wDln8e8Y7hu3q, gönderen "Recla Teşhis <…@send.recla.app>").
--       Webhook'un events'e düşen İLK olayı 24 Eyl 18:10:31Z (domain.created). 14:35Z gönderimi webhook'tan
--       3,5 saat önce ve başka Resend alanından: olayı hiç gelemezdi. Aynı pencerede webhook 3 e-postanın
--       sent+delivered olayını (00:22Z ×2, 00:58:57Z) ve 01:00:03Z'de bekçinin kendi iletisininkini taşıdı:
--       webhook SAĞLAMDI. Kimlik biçimi aynı (notify.provider_id = Resend data.email_id, ör. 01a0d3d7-…).
--
-- Değişen: YALNIZ resend_bekci_raporu (imza aynı; 0077 §5). resend_olay_yaz · resend_imza_beklenen ·
-- resend_teslim · indeksler DEĞİŞMEDİ. Bekçi akışı (n8n-workflows/resend-bekci.json) değişmedi → n8n
-- import GEREKMEZ; canlı adım yalnız bu göç.
--   a) sorun_o: error/critical düzeyli bilinen olay (domain.deleted · suppression.added) ya da tanınmayan
--      tip (parse detay.ham_tip yazar) sorun. Ders GTlPX3W1 (Stripe/Workflow Options, 02-ALTYAZI-ASR-SES.txt:29-30)
--      yalnız "işlenmeyen her olayda yöneticiye e-posta" der. [TÜRETİLDİ: "bilinen tip domain.updated beklenmeyen
--      olay sayılmaz" ayrımını ders söylemiyor; dayanak yalnız 25 Eyl 04:00 canlı ölçümü (3 domain.updated = DNS doğrulama adımı).]
--   b) bizim: webhook'un ilk olayından (min created_at, type like 'resend.%') ÖNCE yazılmış kayıt ölçülemez
--      sayılır. Hiç olay yoksa eski davranış (hepsi sayılır → 'kirik'). [TÜRETİLDİ: derste bu kural yok;
--      dayanak yalnız yukarıdaki ölçüm.]
--   Kilit: test/kilit/kanonik.mjs GOC_IZINLERI (0077 nesnesine 0077 dışı göç) + test/n8n-kilit-tablosu.mjs SQL_SABITLERI['0080_bekci_yanlis_alarm.sql'].
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/calistir.sh → teslim bekçisi sınaması 41-44 (0077 ile KIRMIZI 5 = 41-44 + 21, 0080 ile YEŞİL;
--          21-22 fikstürü ilk olaydan SONRAYA alındı: eski fikstür ilk olaydan önceydi, yeni kuralda ölçülemez; 21 bu fikstürle 0077'de t0'daki bekci.uyari'yi de sayar).
--   canlı: select resend_bekci_raporu();  -- sorunlar içinde tur = 'domain.updated' 0 · webhook.durum bekçinin
--          kendi iletisiyle 'saglikli' (01a0d613-… sent+delivered 01:00:03Z)
--
-- ## ROLLBACK
--   0077 §5'teki "create or replace function resend_bekci_raporu(...)" gövdesini yeniden çalıştır
--   (imza aynı; drop gerekmez).
-- ============================================================================


-- ── 5 · bekçi raporu (0077 §5'in yerine; a ve b dışında birebir) ─────────────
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
     and (severity in ('error', 'critical')                          -- 0080: warn düzeyli BİLİNEN olay (domain.updated) sorun değil
          or coalesce(payload->'detay'->>'ham_tip', '') <> '')      --       tanınmayan tip: parse detay.ham_tip yazar → yöneticiye
     and type not in ('resend.email.sent', 'resend.email.delivered', 'resend.email.delivery_delayed',
                      'resend.email.bounced', 'resend.email.complained', 'resend.email.failed',
                      'resend.email.suppressed', 'resend.email.opened', 'resend.email.clicked',
                      'resend.email.scheduled', 'resend.email.received')
     and created_at >  p_simdi - p_pencere
     and created_at <= p_simdi
),
ilk_olay as (   -- 0080: webhook'un canlı olduğu bilinen ilk an = events'e düşen ilk resend.* olayı (tipi ne olursa
                --       olsun). Hiç olay yoksa -infinity → eski davranış (her kayıt sayılır → 'kirik').
  select coalesce(min(created_at), '-infinity'::timestamptz) as ilk_at from events where type like 'resend.%'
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
     and x.created_at >  (select ilk_at from ilk_olay)               -- 0080: ilk olaydan önceki gönderimin olayı gelemezdi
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
  raise notice '0080 ✅ bekçi raporu: domain.updated sorun değil · webhook doğrulayıcı ilk olaydan sonrası';
end $$;
