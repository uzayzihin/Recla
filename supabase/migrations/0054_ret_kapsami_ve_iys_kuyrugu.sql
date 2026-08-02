-- ============================================================================
-- 0054 — RET KAPSAMI GENİŞLETİLİR + İYS BİLDİRİM KUYRUĞU BAĞLANIR
-- ============================================================================
-- İki gerçek uyum boşluğu, davranış testiyle bulundu (test/uyum_testleri.sql):
--
--   T4 ❌  KAÇIRILAN: "bir daha yazmayın" · "istemiyorum"
--          optout_keywords'te 5 kalıp vardı: abonelikten cik · cikar · dur ·
--          iptal · stop. Türkçede en sık kullanılan ret cümleleri YOKTU.
--          Müşteri "istemiyorum" yazıyor, sistem ret saymıyor, mesaj gitmeye
--          devam ediyor. → m.9 ihlali · ceza bandı 5.723–42.930 TL,
--          toplu gönderimde on katına kadar.
--
--   T12 ❌ kuyruk satırı=0
--          iys_queue tablosu 0047'de yaratılmış ama HİÇBİR ŞEY YAZMIYOR.
--          Ret alındıktan sonra 3 iş günü içinde İYS'ye bildirim zorunlu
--          (Yön. m.9/6). Bildirilecek kayıt hiç oluşmuyordu.
--
-- Bu migration ikisini de kapatır ve ikisi de testle geri doğrulanır.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 1) RET SÖZLÜĞÜ — Türkçe ret ifadeleri
-- ---------------------------------------------------------------------------
-- `ambiguous` işareti ÖNEMLİ: tek başına anlamı belirsiz olan kelimeler
-- (dur · stop · çık · kaldır) yalnız mesajın TAMAMI o kelimeyse ret sayılır
-- (detect_tr_optout.sole_token). "Dur bakalım, fiyat nedir?" ret değildir.
-- Açık cümleler (`istemiyorum`, `bir daha yazmayın`) belirsiz DEĞİLDİR.
--
-- Normalize: recla_norm_segment() küçültür ve Türkçe aksanı düşürür
-- (ı→i, ş→s, ğ→g, ü→u, ö→o, ç→c). Kalıplar bu yüzden AKSANSIZ yazılır.

insert into optout_keywords (pattern, match_kind, lang, active, ambiguous, source, note) values
  -- ── açık ret cümleleri (belirsiz değil) ────────────────────────────────
  ('istemiyorum',            'phrase', 'tr', true,  false, '0054', 'en sık kullanılan tek cümlelik ret'),
  ('istemem',                'phrase', 'tr', true,  false, '0054', null),
  ('bir daha yazmayin',      'phrase', 'tr', true,  false, '0054', null),
  ('bir daha yazma',         'phrase', 'tr', true,  false, '0054', null),
  ('bir daha mail atmayin',  'phrase', 'tr', true,  false, '0054', null),
  ('mail atmayin',           'phrase', 'tr', true,  false, '0054', null),
  ('mesaj atmayin',          'phrase', 'tr', true,  false, '0054', null),
  ('gondermeyin',            'phrase', 'tr', true,  false, '0054', null),
  ('gonderme',               'phrase', 'tr', true,  false, '0054', null),
  ('listeden cikar',         'phrase', 'tr', true,  false, '0054', null),
  ('listeden cikarin',       'phrase', 'tr', true,  false, '0054', null),
  ('listenizden cikarin',    'phrase', 'tr', true,  false, '0054', null),
  ('beni cikar',             'phrase', 'tr', true,  false, '0054', null),
  ('beni cikarin',           'phrase', 'tr', true,  false, '0054', null),
  ('uyelikten cik',          'phrase', 'tr', true,  false, '0054', null),
  ('abonelikten cikar',      'phrase', 'tr', true,  false, '0054', null),
  ('rahatsiz etmeyin',       'phrase', 'tr', true,  false, '0054', null),
  ('rahatsiz etme',          'phrase', 'tr', true,  false, '0054', null),
  ('ilgilenmiyorum',         'phrase', 'tr', true,  false, '0054', 'hem ret hem "şu an değil" olabilir; §5.6 cevap dalı ayrıştırır'),
  ('taciz',                  'word',   'tr', true,  false, '0054', 'şikâyet sinyali — gönderim derhal durur'),
  ('sikayet edecegim',       'phrase', 'tr', true,  false, '0054', null),
  ('savciliga',              'phrase', 'tr', true,  false, '0054', 'hukuki tehdit — insana yükselt'),
  ('kvkk',                   'word',   'tr', true,  false, '0054', 'KVKK anıldıysa gönderim durur, insana gider'),
  ('ticaret bakanligi',      'phrase', 'tr', true,  false, '0054', null),
  ('e-devlet uzerinden',     'phrase', 'tr', true,  false, '0054', null),
  ('spam',                   'word',   'tr', true,  false, '0054', null),
  -- ── ARAMA kanalı (6563 ticari aramaları da kapsar) ────────────────────
  ('aramayin',               'phrase', 'tr', true,  false, '0054', 'ARAMA kanalı reddi'),
  ('bir daha aramayin',      'phrase', 'tr', true,  false, '0054', null),
  ('numarami silin',         'phrase', 'tr', true,  false, '0054', null),
  ('numaramizi silin',       'phrase', 'tr', true,  false, '0054', null),
  -- ── İngilizce (Instagram/WhatsApp''ta sık) ─────────────────────────────
  ('unsubscribe',            'word',   'en', true,  false, '0054', null),
  ('remove me',              'phrase', 'en', true,  false, '0054', null),
  ('opt out',                'phrase', 'en', true,  false, '0054', null),
  ('do not contact',         'phrase', 'en', true,  false, '0054', null),
  -- ── tek başına belirsiz: yalnız TÜM mesaj buysa ret sayılır ───────────
  ('cik',                    'word',   'tr', true,  true,  '0054', 'sole_token şart'),
  ('kaldir',                 'word',   'tr', true,  true,  '0054', 'sole_token şart'),
  ('hayir',                  'word',   'tr', true,  true,  '0054', 'sole_token şart'),
  ('yeter',                  'word',   'tr', true,  true,  '0054', 'sole_token şart')
on conflict (pattern) do update
  set active = true,                                   -- ⬅ AŞAĞIDAKİ NOTA BAK
      lang   = coalesce(optout_keywords.lang, excluded.lang),
      note   = coalesce(optout_keywords.note, excluded.note);

-- ⚠️ ÜÇÜNCÜ BULGU — `set active = true` neden zorunlu:
--   Tabloda ZATEN VARDI ama KAPALIYDI (active=false, kaynak "[HIPOTEZ] tasarim"):
--     bir daha yazma · listeden cikar · mesaj gondermeyin ·
--     rahatsiz etmeyin · spam · unsubscribe
--   Yani sistem bu ret cümlelerini tanıyor ama GÖRMEZDEN GELİYORDU.
--   Asimetri açık: yanlış POZİTİF bir lead kaybettirir; yanlış NEGATİF
--   mevzuat ihlalidir (m.9). H katmanı A'yı ezer → hepsi açılır.
--   `ambiguous` bayrağı DEĞİŞTİRİLMEZ — belirsizlik kararı yerinde kalır.

-- Kaç kalıp aktif olduğunu görünür kıl
do $$
declare n int;
begin
  select count(*) into n from optout_keywords where active;
  raise notice '0054: optout_keywords aktif kalıp sayısı = %', n;
end $$;


-- ---------------------------------------------------------------------------
-- 2) İYS BİLDİRİM KUYRUĞU — ret alınınca OTOMATİK düşsün
-- ---------------------------------------------------------------------------
-- Yön. m.9/6: alınan ret 3 İŞ GÜNÜ içinde İYS'ye bildirilir.
-- Elle hatırlanacak bir iş değildir — bastırma kaydı açıldığı anda kuyruğa
-- düşer. Kuyruk boş kalırsa bildirilecek bir şey de yok demektir.
--
-- Kanal eşlemesi:  email → 'email' · phone/call → 'call' · sms → 'sms'
--   WhatsApp/Instagram İYS kapsamında DEĞİL (İYS e-posta/SMS/arama tutar)
--   → onlar kuyruğa girmez, sadece bastırma listesinde kalır. [ARAŞTIRILMADI:
--     platformların kendi kuralları ayrıca geçerli — bkz. PLATFORM-KURALLARI]

create or replace function iys_enqueue_from_suppression() returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_iys_channel text;
  v_addr        text;
begin
  -- yalnızca GERÇEK ret kayıtları; bounce/complaint İYS'ye bildirilmez
  if new.reason is distinct from 'opt_out' then
    return new;
  end if;

  -- geri alınmış (revoked) kayıt kuyruğa girmez
  if new.revoked_at is not null then
    return new;
  end if;

  -- ⚠️ KÜRESEL KAPSAMLI RET (owner_id NULL) KUYRUĞA GİRMEZ.
  --   Bulunuş: 0051'in kendi doğrulama bloğu owner'sız bir suppress_contact
  --   çağırıyor; bu tetikleyici eklendikten sonra ikinci koşumda
  --     ERROR: null value in column "owner_id" of relation "iys_queue"
  --   ile PATLADI. Test artefaktı değil — `scope='global'` gerçek bir
  --   kullanım (platform geneli kara liste) ve o durumda gönderim çökerdi.
  --
  --   Neden atlanıyor, neden hata değil: İYS bildirimi MARKA bazlıdır.
  --   Owner yoksa hangi markanın adına bildirileceği belirsizdir. Bastırma
  --   yine de kaydedilir — sadece İYS kuyruğuna düşmez.
  if new.owner_id is null then
    return new;
  end if;

  v_iys_channel := case new.channel::text
                     when 'email' then 'email'
                     when 'phone' then 'call'
                     when 'call'  then 'call'
                     when 'sms'   then 'sms'
                     else null
                   end;

  if v_iys_channel is null then
    return new;      -- WhatsApp / Instagram → İYS kapsamı dışı
  end if;

  v_addr := coalesce(new.addr_norm, new.addr_raw);
  if v_addr is null or btrim(v_addr) = '' then
    return new;
  end if;

  insert into iys_queue (owner_id, op, channel, address, status)
  values (new.owner_id, 'remove', v_iys_channel, v_addr, 'pending')
  on conflict do nothing;

  return new;
end $$;

comment on function iys_enqueue_from_suppression() is
  '0054: ret kaydı açıldığı anda İYS bildirim kuyruğuna düşürür (Yön. m.9/6 —
   3 iş günü). op=''remove'' → "bu adres artık izinli değil". WhatsApp/Instagram
   İYS kapsamı dışı olduğu için kuyruğa girmez.';

drop trigger if exists trg_iys_enqueue_from_suppression on channel_suppressions;
create trigger trg_iys_enqueue_from_suppression
  after insert on channel_suppressions
  for each row execute function iys_enqueue_from_suppression();


-- ---------------------------------------------------------------------------
-- 3) GECİKMİŞ BİLDİRİM GÖRÜNÜMÜ — 3 iş günü aşıldı mı?
-- ---------------------------------------------------------------------------
-- "3 iş günü" hafta sonlarını saymaz. Resmî tatiller BURADA YOK
-- [ARAŞTIRILMADI: resmî tatil takvimi] — bu yüzden görünüm İYİMSER değil,
-- KÖTÜMSER tarafta durur: tatil varsa gerçek süre daha da azdır.
create or replace view iys_gecikmis as
with hesap as (
  select q.*,
         (select count(*)
            from generate_series(q.created_at::date, current_date, interval '1 day') d
           where extract(isodow from d) < 6) - 1 as is_gunu
    from iys_queue q
   where q.status = 'pending'
)
select id, owner_id, op, channel, address, created_at, is_gunu,
       (is_gunu > 3) as gecikti
from hesap
order by created_at;

comment on view iys_gecikmis is
  '0054: İYS''ye bildirilmemiş retler ve kaç iş günüdür beklediği.
   gecikti=true olan tek satır bile varsa gönderim durdurulmalı — m.9/6.';


-- ---------------------------------------------------------------------------
-- 4) DOĞRULAMA
-- ---------------------------------------------------------------------------
do $$
declare
  eksik text[] := '{}';
  s text;
  o uuid; l uuid; n int;
  v_adres text; v_badres text;
begin
  -- (a) sözlük: test edilen ifadelerin hepsi yakalanıyor mu?
  foreach s in array array['iptal','çıkar beni','bir daha yazmayın',
                           'listeden çıkar','abonelikten çık','istemiyorum',
                           'aramayın','unsubscribe'] loop
    if not exists (select 1 from detect_tr_optout(s)) then
      eksik := eksik || s;
    end if;
  end loop;
  if array_length(eksik,1) > 0 then
    raise exception '0054 DOĞRULAMA BAŞARISIZ — hâlâ yakalanmayan ret ifadesi: %',
      array_to_string(eksik, ' · ');
  end if;

  -- (b) tetikleyici: ret kaydı gerçekten kuyruğa düşüyor mu?
  --
  -- ⚠️ HER KOŞUMDA BENZERSİZ ADRES — sabit adres KULLANILAMAZ.
  --   suppress_contact() zaten bastırılmış bir adresi TEKRAR bastırmaz (doğru
  --   davranış: aynı ret İYS'ye iki kez bildirilmez). Sabit adres kullanınca
  --   migration ikinci koşumda "kuyruğa düşmedi" diye PATLIYORDU — fonksiyon
  --   değil, doğrulama bloğu yanlıştı. Bu satır migration'ı idempotent yapar.
  v_adres := 'ret-'  || gen_random_uuid() || '@0054.dogrulama';
  v_badres:= 'bnc-'  || gen_random_uuid() || '@0054.dogrulama';

  insert into owners (business_name) values ('__0054_dogrulama__') returning id into o;
  insert into leads (owner_id, business_name, email)
  values (o, '__0054__', v_adres) returning id into l;

  perform suppress_contact('email', v_adres, 'opt_out',
                           o, l, 'inbound_keyword', 'istemiyorum');

  select count(*) into n from iys_queue
   where owner_id = o and op = 'remove' and channel = 'email';
  if n <> 1 then
    raise exception '0054 DOĞRULAMA BAŞARISIZ — ret İYS kuyruğuna düşmedi (% satır)', n;
  end if;

  -- (c) bounce kuyruğa DÜŞMEMELİ
  perform suppress_contact('email', v_badres, 'hard_bounce',
                           o, null, 'provider_webhook', 'smtp 550');
  select count(*) into n from iys_queue where owner_id = o;
  if n <> 1 then
    raise exception '0054 DOĞRULAMA BAŞARISIZ — bounce yanlışlıkla İYS kuyruğuna düştü';
  end if;

  -- temizlik: owner CASCADE eder ama küresel kapsamlı (owner_id NULL)
  -- bastırma satırları cascade ETMEZ — elle sil, yoksa birikirler.
  delete from owners where id = o;
  delete from channel_suppressions where addr_norm like '%@0054.dogrulama';
  raise notice '0054 ✅ doğrulandı — %s ret kalıbı aktif, ret İYS kuyruğuna düşüyor, bounce düşmüyor.',
    (select count(*) from optout_keywords where active);
end $$;
