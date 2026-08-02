-- =============================================================================
-- 0051_channel_suppressions.sql — KANAL-BAĞIMSIZ BASTIRMA + TR RET (OPT-OUT)
--                                 SÖZLÜĞÜ  ·  WhatsApp + Instagram + e-posta
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   Bu ortamda ne veritabanı ne ağ var. Aşağıdaki adımların HİÇBİRİ
--   koşturulmadı; yalnız yapısal denge (parantez / $$ / ifade sayımı) kontrol
--   edildi. Sırasıyla kopyala-yapıştır:
--
--   0) Ön koşul: 0044 (enum: 'suppressed','blocked','received'), 0047
--      (`recla_norm_segment`, `email_suppressions.scope`), 0048 (`log_event`).
--      Bunlar yoksa dosya `recla_norm_segment does not exist` ile durur.
--
--   1) İki kez uygula (idempotent olmalı):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0051_channel_suppressions.sql
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0051_channel_suppressions.sql
--      BEKLENEN: ikisi de hatasız; ikinci koşuda hiçbir INSERT satır eklemez.
--
--   2) Adres normalizasyonu:
--        select recla_norm_addr('whatsapp', '+90 532 123 45 67');  -- '5321234567'
--        select recla_norm_addr('whatsapp', '0532 123 45 67');     -- '5321234567'
--        select recla_norm_addr('whatsapp', '905321234567@s.whatsapp.net'); -- '5321234567'
--        select recla_norm_addr('instagram', '@Kebapci_Ali');      -- 'kebapci_ali'
--        select recla_norm_addr('instagram', '17841400000000000'); -- rakam → IGSID
--        select recla_norm_addr('email', '  Ali@Ornek.COM ');      -- 'ali@ornek.com'
--      BEKLENEN: yorumdaki değerler birebir.
--
--   3) Ret sözlüğü — POZİTİF örnekler (hepsi 1+ satır dönmeli):
--        select * from detect_tr_optout('DUR');
--        select * from detect_tr_optout('iptal ediyorum');
--        select * from detect_tr_optout('Beni listeden çıkar');
--        select * from detect_tr_optout('stop');
--        select * from detect_tr_optout('abonelikten çıkmak istiyorum');
--
--   4) Ret sözlüğü — NEGATİF örnekler (hepsi 0 satır dönmeli):
--        select * from detect_tr_optout('durum nedir');
--        select * from detect_tr_optout('durakta bekliyorum');
--        select * from detect_tr_optout('çıkarımıza olan teklif');
--        select * from detect_tr_optout('fiyat listesi gönderir misiniz');
--      Bu dördü, kelime sınırı olmadan yazılmış bir LIKE deseninin yanlış
--      yakalayacağı cümlelerdir; regresyon testi olarak burada duruyor.
--
--   5) Yazma + okuma döngüsü:
--        select suppress_contact('whatsapp','+90 532 123 45 67','opt_out',
--                 null, null, 'inbound_keyword', 'dur');
--        select is_contact_suppressed('whatsapp','905321234567');  -- true
--        select is_contact_suppressed('whatsapp','5321234567');    -- true
--        select is_contact_suppressed('whatsapp','5329999999');    -- false
--      Aynı suppress_contact çağrısı ikinci kez → yeni satır AÇMAZ
--      (unique index), aynı id döner.
--
--   6) E-posta iki yönlü görünürlük (mevcut yol bozulmasın):
--        select suppress_contact('email','x@y.com','opt_out');
--        select is_email_suppressed('X@Y.COM');      -- true  (0024 fonksiyonu)
--        select is_contact_suppressed('email','x@y.com');  -- true
--      BEKLENEN: ikisi de true. `suppress_contact` e-posta için HER İKİ tabloya
--      da yazar; eski kod yolu (mail-outbound / mail-bounce) kırılmaz.
--
--   7) Geri alma (operatör hatası senaryosu):
--        select unsuppress_contact('whatsapp','+90 532 123 45 67','operator test');
--        select is_contact_suppressed('whatsapp','905321234567');  -- false
--      BEKLENEN: satır silinmez, `revoked_at` dolar; `events`'e kayıt düşer.
--
--   7b) Ret damgası şemaya uyum sağlıyor mu:
--        select mark_lead_optout((select id from leads limit 1));
--      BEKLENEN: 'rejected' (0050 uygulanmadıysa) ya da 'unsubscribed'
--      (uygulandıysa). İkisi de DOĞRU cevaptır — fonksiyon şemaya bakar.
--        select status from leads where id = '<yukarıdaki>';
--      won/lost bir lead'de: status DEĞİŞMEMELİ.
--
--   8) RLS (K4.1 dört adımlı desen):
--        set role authenticated;
--        select count(*) from channel_suppressions;  -- BEKLENEN: permission denied
--        select detect_tr_optout('dur');             -- BEKLENEN: permission denied
--        reset role;
--
-- ## ROLLBACK
--
--   -- Sıra önemli: önce fonksiyonlar, sonra tablolar, en sonda tip.
--   drop function if exists mark_lead_optout(uuid) cascade;
--   drop function if exists unsuppress_contact(text, text, text, uuid) cascade;
--   drop function if exists suppress_contact(text, text, text, uuid, uuid, text, text, uuid) cascade;
--   drop function if exists is_contact_suppressed_any(text, text[], uuid) cascade;
--   drop function if exists is_contact_suppressed(text, text, uuid) cascade;
--   drop function if exists detect_tr_optout(text) cascade;
--   drop function if exists recla_norm_addr(text, text) cascade;
--   drop table    if exists optout_keywords cascade;
--   drop table    if exists channel_suppressions cascade;
--   drop type     if exists suppression_channel;
--   -- `email_suppressions` ve `is_email_suppressed()` bu dosyada DEĞİŞTİRİLMEDİ
--   -- (yalnız okundu ve yazıldı) → geri almaya gerek yok.
--   -- ⚠️ Geri alma, bu tabloya yazılmış RET KAYITLARINI SİLER. Silmeden önce:
--   --   \copy (select * from channel_suppressions) to 'ret-yedek.csv' csv header
--
-- ## NEDEN YENİ TABLO — `email_suppressions` neden yetmiyor
--
--   `[KANIT]` 0024_outbound_alias_and_suppressions.sql:26-36 — tablonun tek
--   adres kolonu `email text not null` ve tek unique index'i
--   `ux_email_suppressions_email on (lower(email))`. Bir WhatsApp numarasını
--   veya IG handle'ını bu şemaya sokmanın yolu yok; `email` kolonuna telefon
--   yazmak `is_email_suppressed()`'i ve `mail-bounce` upsert'ünü kirletir.
--   `[KANIT]` analiz/05 §2.1 tablosu: WhatsApp ve Instagram satırlarında
--   "Suppression tablosu: Yok".
--   → Kanal + adres türü taşıyan ayrı tablo. E-posta tarafı MİRRORLANIR
--     (§4'teki `suppress_contact`), böylece tek yazıcı iki tabloyu da besler.
--
-- ## NUMARA ÇAKIŞMASI — neden 0050 değil 0051
--   Bu dosya önce `0050_channel_suppressions.sql` adıyla yazıldı. Aynı turda
--   mail yolu için ayrı bir dosya (`n8n/0050_mail_path_prereq.sql`) da 0050
--   numarasını aldı. İki farklı "0050" uygulanamaz → bu dosya 0051'e alındı.
--   BAĞIMLILIK YÖNÜ: 0051, 0050'ye İHTİYAÇ DUYMAZ. Ters de doğru.
--   İkisi de bağımsız uygulanabilir; sıra yalnız numara sırasıdır.
--   Kesişim tek yerde: `email_suppressions`. 0050 oraya doğrudan yazıyor,
--   bu dosyanın `is_contact_suppressed('email',…)` fonksiyonu orayı da
--   okuyor (§5) → iki tasarım birbirini görür, çakışmaz.
--
-- ## SIR POLİTİKASI
--   Bu dosyada hiçbir anahtar/token DEĞERİ yok. Geçen değişken adları:
--   `SUPABASE_DB_URL`.
-- =============================================================================


-- ── 1 · Tipler ──────────────────────────────────────────────────────────────
do $$ begin
  create type suppression_channel as enum ('email','whatsapp','instagram');
exception when duplicate_object then null; end $$;

do $$ begin
  create type suppression_addr_kind as enum ('email','phone','handle','igsid');
exception when duplicate_object then null; end $$;


-- ── 2 · Adres normalizasyonu ────────────────────────────────────────────────
--
-- ⚠️ TELEFON KARARI VE RİSKİ — `[HIPOTEZ]`, bilerek alındı:
--   Aynı numara sistemde ÜÇ ayrı biçimde duruyor:
--     (a) `leads.whatsapp` ← `lead-search.json:98` Places `nationalPhoneNumber`
--         → "0532 123 45 67"
--     (b) Baileys inbound `msg.key.remoteJid` → "905321234567@s.whatsapp.net"
--         (`wa-worker/index.js:160`)
--     (c) Edge `dispatchWhatsAppBaileys` → `lead.whatsapp || lead.phone`
--         (`index.ts:3908`) ham hâliyle worker'a gidiyor.
--   Bu üçü birbirine string olarak EŞİT DEĞİL. Ortak payda: SON 10 HANE.
--   Bu yüzden anahtar = `right(rakamlar, 10)`.
--   MALİYETİ: farklı ülkelerde son 10 hanesi aynı iki numara ÇAKIŞIR ve
--   biri diğerini bastırır. Ürün bugün TR'ye sabit (`lead-search.json:68`
--   `regionCode = body.country || 'TR'`), bu yüzden kabul edildi.
--   `[ARASTIRILMADI]` Çok ülkeli kullanım — o gün gelirse kolon
--   `country_code` ile genişletilmeli, index yeniden kurulmalı.
create or replace function recla_norm_addr(p_channel text, p_addr text)
returns text
language plpgsql immutable
set search_path = public, pg_catalog
as $$
declare
  v_raw    text := coalesce(p_addr, '');
  v_digits text;
begin
  if btrim(v_raw) = '' then
    return null;
  end if;

  if p_channel = 'email' then
    return lower(btrim(v_raw));
  end if;

  if p_channel = 'whatsapp' then
    -- '@s.whatsapp.net', boşluk, '+', '-', '(' ... hepsi düşer
    v_digits := regexp_replace(split_part(v_raw, '@', 1), '[^0-9]', '', 'g');
    if length(v_digits) < 7 then
      return null;                       -- kısa/bozuk numara → anahtar üretme
    end if;
    return right(v_digits, 10);
  end if;

  if p_channel = 'instagram' then
    -- IGSID sadece rakamdır (`index.ts:4172` lead.meta.igsid); handle değildir.
    v_digits := btrim(v_raw);
    if v_digits ~ '^[0-9]{6,}$' then
      return v_digits;
    end if;
    return lower(btrim(regexp_replace(v_digits, '^@', '')));
  end if;

  return null;
end $$;

comment on function recla_norm_addr(text, text) is
  'Kanal başına adres anahtarı. WhatsApp: son 10 hane (üç farklı telefon '
  'biçimini tek anahtara indirger — dosya başlığındaki risk notunu oku). '
  'Instagram: rakam ise IGSID, değilse küçük harf handle.';

-- Adres türü çıkarımı — tek yerde dursun, çağıran tahmin etmesin.
create or replace function recla_addr_kind(p_channel text, p_addr text)
returns suppression_addr_kind
language sql immutable
set search_path = public, pg_catalog
as $$
  select case
    when p_channel = 'email'    then 'email'::suppression_addr_kind
    when p_channel = 'whatsapp' then 'phone'::suppression_addr_kind
    when p_channel = 'instagram' and btrim(coalesce(p_addr,'')) ~ '^[0-9]{6,}$'
                                then 'igsid'::suppression_addr_kind
    when p_channel = 'instagram' then 'handle'::suppression_addr_kind
    else null::suppression_addr_kind
  end;
$$;


-- ── 3 · channel_suppressions ────────────────────────────────────────────────
create table if not exists channel_suppressions (
  id            uuid primary key default gen_random_uuid(),
  channel       suppression_channel   not null,
  addr_kind     suppression_addr_kind not null,
  addr_norm     text not null,
  addr_raw      text,                        -- ne geldiyse, denetim için
  reason        text not null
                check (reason in ('opt_out','hard_bounce','soft_bounce_max',
                                  'complaint','manual','platform_block')),
  scope         text not null default 'global'
                check (scope in ('global','owner')),
  owner_id      uuid references owners (id) on delete cascade,
  lead_id       uuid references leads  (id) on delete set null,
  source        text not null default 'inbound_keyword'
                check (source in ('inbound_keyword','provider_webhook',
                                  'operator','import','mirror_email')),
  evidence      text,                        -- yakalanan kelime / kısaltılmış metin
  ambiguous     boolean not null default false,   -- §5: yanlış pozitif riski taşıyan kelime
  revoked_at    timestamptz,                 -- operatör geri aldı (satır SİLİNMEZ)
  revoked_reason text,
  created_at    timestamptz not null default now(),

  constraint channel_suppressions_owner_scope
    check (scope = 'global' or owner_id is not null),
  constraint channel_suppressions_addr_not_blank
    check (btrim(addr_norm) <> '')
);

-- Aynı adres iki kez yazılmasın. Kısmi unique index: iptal edilmiş (revoked)
-- kayıt yolu kapatmaz, yenisi açılabilir.
create unique index if not exists channel_suppressions_global_uidx
  on channel_suppressions (channel, addr_kind, addr_norm)
  where scope = 'global' and revoked_at is null;

create unique index if not exists channel_suppressions_owner_uidx
  on channel_suppressions (owner_id, channel, addr_kind, addr_norm)
  where scope = 'owner' and revoked_at is null;

create index if not exists channel_suppressions_lookup_idx
  on channel_suppressions (channel, addr_norm) where revoked_at is null;

create index if not exists channel_suppressions_lead_idx
  on channel_suppressions (lead_id) where lead_id is not null;

comment on table channel_suppressions is
  'analiz/05 §2.1: WhatsApp ve Instagram''da bastırma listesi HİÇ YOKTU. '
  'Bu tablo üç kanalı da taşır. E-posta satırları `email_suppressions` ile '
  'AYNA tutulur (suppress_contact her ikisine yazar).';

comment on column channel_suppressions.ambiguous is
  'true → kayıt, çok anlamlı bir kelimeyle (ör. "dur", "stop") tetiklendi. '
  'Bastırma YİNE DE yazılır (güvenli yön göndermemektir), ama operatör '
  'ekranında "gözden geçir" olarak işaretlenir. unsuppress_contact() ile geri alınır.';


-- ── 4 · TR ret (opt-out) sözlüğü ────────────────────────────────────────────
--
-- Kelimeler VERİDE, kodda değil: yeni kelime eklemek migration istemez,
-- kod dağıtımı istemez. `active=false` olan satırlar operatör kararı bekler.
create table if not exists optout_keywords (
  id          uuid primary key default gen_random_uuid(),
  pattern     text not null unique,       -- NORMALİZE edilmiş hâli yazılır
  match_kind  text not null default 'word'
              check (match_kind in ('word','phrase')),
  lang        text not null default 'tr',
  active      boolean not null default true,
  ambiguous   boolean not null default false,
  source      text not null,              -- K5 disiplini: kaynaksız satır yok
  note        text,
  created_at  timestamptz not null default now()
);

comment on column optout_keywords.match_kind is
  'word  = tam sözcük eşleşmesi (normalize metinde boşlukla çevrili). '
  '        "dur" → "durum nedir" EŞLEŞMEZ. '
  'phrase = alt dizi eşleşmesi; çok sözcüklü kalıplar için.';

comment on column optout_keywords.ambiguous is
  '`[HIPOTEZ]` Bu kelime günlük Türkçede ret dışı anlamda da kullanılır '
  '("Dur bakalım", "bizim çıkarımıza"). Kapı yine de bastırır — göndermemek '
  'güvenli yöndür — ama kayıt `channel_suppressions.ambiguous=true` ile '
  'işaretlenir ve operatör geri alabilir.';

-- 4a · Göreve verilen KAPALI LİSTE. Beşi de aynen, normalize hâlleriyle.
--      ("çıkar" → recla_norm_segment → "cikar")
insert into optout_keywords (pattern, match_kind, ambiguous, source, note) values
  ('dur',              'word',   true,
   'gorev-tanimi 2026-08-01', 'Tek başına ret; "durum/durak/duruyor" ile karışmasın diye word.'),
  ('iptal',            'word',   false,
   'gorev-tanimi 2026-08-01', '"iptal ediyorum", "iptal et" → token olarak yakalanır.'),
  ('cikar',            'word',   true,
   'gorev-tanimi 2026-08-01', '"listeden çıkar". "çıkarımıza" ile karışmasın diye word.'),
  ('stop',             'word',   true,
   'gorev-tanimi 2026-08-01', 'Uluslararası ret kelimesi.'),
  ('abonelikten cik',  'phrase', false,
   'gorev-tanimi 2026-08-01', '"abonelikten çıkmak istiyorum" → phrase.')
on conflict (pattern) do nothing;

-- 4b · ADAYLAR — `[HIPOTEZ]`, KAPALI (active=false).
--      Göreve verilen listede yoklar; kapıya kendiliğinden eklenmezler.
--      Operatör açmak isterse: update optout_keywords set active=true where pattern='...';
insert into optout_keywords (pattern, match_kind, active, ambiguous, source, note) values
  ('unsubscribe',        'word',   false, false, '[HIPOTEZ] tasarim',
   'İngilizce muadil. Göreve verilen listede yok → kapalı.'),
  ('listeden cikar',     'phrase', false, false, '[HIPOTEZ] tasarim',
   '"cikar" word kuralı zaten yakalıyor; ayrı kayıt tutulursa kanıt netleşir.'),
  ('bir daha yazma',     'phrase', false, false, '[HIPOTEZ] tasarim', null),
  ('rahatsiz etmeyin',   'phrase', false, false, '[HIPOTEZ] tasarim', null),
  ('mesaj gondermeyin',  'phrase', false, false, '[HIPOTEZ] tasarim', null),
  ('spam',               'word',   false, true,  '[HIPOTEZ] tasarim',
   'Şikâyet sinyali; ret beyanı olup olmadığı tartışmalı → kapalı + ambiguous.')
on conflict (pattern) do nothing;

-- Eşleştirici. Normalizasyon 0047'nin `recla_norm_segment`'i ile AYNI
-- (Türkçe İ/ı tuzağı orada bir kez çözüldü, tekrar yazılmıyor).
create or replace function detect_tr_optout(p_text text)
returns table (pattern text, match_kind text, ambiguous boolean, sole_token boolean)
language sql stable
set search_path = public, pg_catalog
as $$
  with norm as (
    select recla_norm_segment(p_text) as t
  )
  select k.pattern,
         k.match_kind,
         k.ambiguous,
         (n.t = k.pattern) as sole_token
    from optout_keywords k, norm n
   where k.active
     and n.t <> ''
     and (
          (k.match_kind = 'word'   and (' ' || n.t || ' ') like ('% ' || k.pattern || ' %'))
       or (k.match_kind = 'phrase' and n.t like ('%' || k.pattern || '%'))
     )
   order by (n.t = k.pattern) desc, k.ambiguous asc, length(k.pattern) desc;
$$;

comment on function detect_tr_optout(text) is
  'Gelen mesajda ret beyanı var mı. `sole_token=true` → mesaj SADECE o '
  'kelimeden ibaret (en yüksek güven). Çağıran bunu evidence''a yazar.';


-- ── 5 · Okuma: is_contact_suppressed ────────────────────────────────────────
create or replace function is_contact_suppressed(
  p_channel  text,
  p_addr     text,
  p_owner_id uuid default null
) returns boolean
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_norm text := recla_norm_addr(p_channel, p_addr);
begin
  if v_norm is null then
    return false;                        -- adres yoksa bastırma da yok
  end if;

  if exists (
    select 1 from channel_suppressions cs
     where cs.channel   = p_channel::suppression_channel
       and cs.addr_norm = v_norm
       and cs.revoked_at is null
       and (cs.scope = 'global'
            or (p_owner_id is not null and cs.owner_id = p_owner_id))
  ) then
    return true;
  end if;

  -- E-posta: eski tablo hâlâ otorite; mirror kaçmışsa da yakalanır.
  if p_channel = 'email'
     and to_regclass('public.email_suppressions') is not null then
    return exists (
      select 1 from email_suppressions es where lower(es.email) = v_norm
    );
  end if;

  return false;
end $$;

-- Instagram'da lead'in İKİ anahtarı olabilir (handle + IGSID); WhatsApp'ta
-- `whatsapp` ve `phone` ayrı kolonlar (`index.ts:3908` ikisini de deniyor).
-- Çağıran hepsini tek seferde sorabilsin.
create or replace function is_contact_suppressed_any(
  p_channel  text,
  p_addrs    text[],
  p_owner_id uuid default null
) returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce(bool_or(is_contact_suppressed(p_channel, a, p_owner_id)), false)
    from unnest(coalesce(p_addrs, '{}'::text[])) as a
   where a is not null and btrim(a) <> '';
$$;


-- ── 6 · Yazma: suppress_contact / unsuppress_contact ────────────────────────
--
-- TEK YAZICI. Kod hiçbir yerde `insert into channel_suppressions` yazmaz;
-- böylece normalizasyon, ayna ve denetim kaydı unutulamaz.
create or replace function suppress_contact(
  p_channel   text,
  p_addr      text,
  p_reason    text    default 'opt_out',
  p_owner_id  uuid    default null,
  p_lead_id   uuid    default null,
  p_source    text    default 'inbound_keyword',
  p_evidence  text    default null,
  p_message_id uuid   default null
) returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_norm      text := recla_norm_addr(p_channel, p_addr);
  v_kind      suppression_addr_kind := recla_addr_kind(p_channel, p_addr);
  v_ambiguous boolean := false;
  v_id        uuid;
begin
  if v_norm is null or v_kind is null then
    return null;                          -- sessiz geçmiyoruz: null = yazılmadı
  end if;

  -- Kanıt bir ret kelimesiyse belirsizlik bayrağını ondan al.
  if p_evidence is not null then
    select k.ambiguous into v_ambiguous
      from optout_keywords k
     where k.pattern = recla_norm_segment(p_evidence)
     limit 1;
  end if;
  v_ambiguous := coalesce(v_ambiguous, false);

  insert into channel_suppressions
    (channel, addr_kind, addr_norm, addr_raw, reason, scope, owner_id,
     lead_id, source, evidence, ambiguous)
  values
    (p_channel::suppression_channel, v_kind, v_norm, left(coalesce(p_addr,''), 200),
     p_reason, 'global', p_owner_id, p_lead_id, p_source,
     left(coalesce(p_evidence,''), 500), v_ambiguous)
  on conflict do nothing
  returning id into v_id;

  if v_id is null then
    select cs.id into v_id
      from channel_suppressions cs
     where cs.channel = p_channel::suppression_channel
       and cs.addr_kind = v_kind
       and cs.addr_norm = v_norm
       and cs.scope = 'global'
       and cs.revoked_at is null
     limit 1;
  end if;

  -- AYNA: e-posta tarafında eski tablo otorite olmaya devam ediyor.
  -- `mail-outbound.json:44` ve `is_email_suppressed()` oraya bakıyor.
  if p_channel = 'email' and to_regclass('public.email_suppressions') is not null then
    begin
      insert into email_suppressions (email, reason, owner_id, metadata)
      values (v_norm,
              case when p_reason = 'opt_out' then 'unsubscribe' else p_reason end,
              p_owner_id,
              jsonb_build_object('mirrored_from', 'channel_suppressions',
                                 'source', p_source));
    exception when unique_violation then null;   -- zaten var → sorun değil
    end;
  end if;

  -- Denetim kaydı (0048 §2 tek yazıcısı).
  if to_regprocedure(
       'public.log_event(uuid,text,uuid,jsonb,text,text,uuid,text[],text[])'
     ) is not null then
    perform log_event(
      p_owner_id,
      'suppression.added',
      p_lead_id,
      jsonb_build_object(
        'channel',   p_channel,
        'addr_kind', v_kind,
        'reason',    p_reason,
        'source',    p_source,
        'ambiguous', v_ambiguous,
        'message_id', p_message_id
      ),
      case when p_source = 'operator' then 'owner' else 'system' end,
      case when v_ambiguous then 'warn' else 'info' end
    );
  end if;

  return v_id;
end $$;

comment on function suppress_contact(text,text,text,uuid,uuid,text,text,uuid) is
  'Bastırma listesine yazan TEK yol. E-posta için email_suppressions''a da '
  'ayna yazar (eski kod yolu kırılmasın). Her çağrı events''e düşer.';

-- Geri alma — yanlış pozitif düzeltmesi. Satır SİLİNMEZ, işaretlenir.
create or replace function unsuppress_contact(
  p_channel text,
  p_addr    text,
  p_reason  text default null,
  p_owner_id uuid default null
) returns int
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_norm text := recla_norm_addr(p_channel, p_addr);
  v_n    int  := 0;
begin
  if v_norm is null then return 0; end if;

  update channel_suppressions
     set revoked_at = now(),
         revoked_reason = coalesce(p_reason, 'operator')
   where channel = p_channel::suppression_channel
     and addr_norm = v_norm
     and revoked_at is null;
  get diagnostics v_n = row_count;

  if p_channel = 'email' and to_regclass('public.email_suppressions') is not null then
    delete from email_suppressions where lower(email) = v_norm;
  end if;

  if v_n > 0 and to_regprocedure(
       'public.log_event(uuid,text,uuid,jsonb,text,text,uuid,text[],text[])'
     ) is not null then
    perform log_event(p_owner_id, 'suppression.revoked', null,
      jsonb_build_object('channel', p_channel, 'rows', v_n, 'reason', p_reason),
      'owner', 'warn');
  end if;

  return v_n;
end $$;


-- ── 6b · mark_lead_optout — lead'e ret damgası, ŞEMAYA UYUM SAĞLAYARAK ──────
--
-- Neden dinamik: ret veren lead'in `leads.status`'u ne olmalı?
--   · `rejected`      → `[KANIT]` 0001_init.sql:48'de VAR, bugün uygulanabilir.
--   · `unsubscribed`  → mail yolu paketi (`n8n/0050_mail_path_prereq.sql`) bu
--                       değeri ekliyor. Ama enum değeri eklemek GERİ ALINAMAZ
--                       ve o dosya uygulanmamış olabilir.
-- Sabit bir değer yazmak iki paketten birini kırar. Bu fonksiyon çalışma
-- anında bakar: `unsubscribed` etiketi varsa onu, yoksa `rejected` kullanır;
-- `leads.unsubscribed_at` kolonu varsa damgayı da basar.
--
-- Y-6 koruması: `won`/`lost` ticari son durumları EZİLMEZ (analiz/07 Y-6),
-- ama damga her hâlükârda basılır — gönderim kapıları damgaya da bakabilsin.
create or replace function mark_lead_optout(p_lead_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_label   text := 'rejected';
  v_has_col boolean;
  v_applied text;
begin
  if p_lead_id is null then return null; end if;

  if exists (select 1 from pg_enum
              where enumtypid = 'lead_status'::regtype and enumlabel = 'unsubscribed') then
    v_label := 'unsubscribed';
  end if;

  select exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'leads'
                    and column_name = 'unsubscribed_at')
    into v_has_col;

  execute format(
    'update leads set status = case when status in (''won'',''lost'') then status
                                    else %L::lead_status end%s
      where id = $1
      returning status::text', v_label,
    case when v_has_col then ', unsubscribed_at = coalesce(unsubscribed_at, now())'
         else '' end)
  into v_applied using p_lead_id;   -- INTO, USING'den ONCE gelmeli (plpgsql grameri)

  return v_applied;
end $$;

comment on function mark_lead_optout(uuid) is
  'Ret damgası. Enum''da `unsubscribed` varsa onu, yoksa `rejected` kullanır; '
  '`leads.unsubscribed_at` kolonu varsa damgalar. Böylece mail yolu paketi '
  '(0050) uygulanmış da olsa uygulanmamış da olsa doğru çalışır. '
  'won/lost EZİLMEZ (analiz/07 Y-6).';


-- ── 7 · Mevcut e-posta listesini taşı (tek yönlü, kayıpsız) ─────────────────
insert into channel_suppressions
  (channel, addr_kind, addr_norm, addr_raw, reason, scope, owner_id, source, evidence)
select 'email'::suppression_channel,
       'email'::suppression_addr_kind,
       lower(es.email),
       es.email,
       case when es.reason = 'unsubscribe' then 'opt_out' else es.reason end,
       'global',
       es.owner_id,
       'mirror_email',
       'backfill 0051'
  from email_suppressions es
 where to_regclass('public.email_suppressions') is not null
on conflict do nothing;


-- ── 8 · K4.1 · RLS — dört adım, sırasıyla ───────────────────────────────────
--   1) RLS aç  2) varsayılan grant'ı geri al  3) yalnız gerekeni ver
--   4) politika (burada: kiracıya politika YOK → deny-by-default)
alter table channel_suppressions enable row level security;
alter table optout_keywords      enable row level security;

revoke all on channel_suppressions, optout_keywords from anon, authenticated;

-- Kiracı bastırma listesini GÖREMEZ: liste PII taşır ve çapraz kiracı
-- okunursa rakip gönderimi bastırılabilir (analiz/04 B-1'in aynısı).
-- Kendi listesini ekranda göstermek gerekirse owner-scoped ayrı görünüm
-- yazılmalı — ayrı iş kalemi.
grant select, insert, update, delete on channel_suppressions to service_role;
grant select, insert, update, delete on optout_keywords      to service_role;

-- B-10 · Fonksiyonlar PostgREST üzerinden RPC olarak AÇILMASIN:
-- `is_contact_suppressed('whatsapp','+90…')` açık kalırsa numara sorgulama
-- oracle'ı olur (bir numaranın listede olup olmadığı dışarıdan öğrenilir).
revoke all on function recla_norm_addr(text, text)                   from public, anon, authenticated;
revoke all on function recla_addr_kind(text, text)                   from public, anon, authenticated;
revoke all on function detect_tr_optout(text)                        from public, anon, authenticated;
revoke all on function is_contact_suppressed(text, text, uuid)       from public, anon, authenticated;
revoke all on function is_contact_suppressed_any(text, text[], uuid) from public, anon, authenticated;
revoke all on function suppress_contact(text,text,text,uuid,uuid,text,text,uuid)
                                                                     from public, anon, authenticated;
revoke all on function unsuppress_contact(text, text, text, uuid)    from public, anon, authenticated;
revoke all on function mark_lead_optout(uuid)                        from public, anon, authenticated;

grant execute on function recla_norm_addr(text, text)                   to service_role;
grant execute on function recla_addr_kind(text, text)                   to service_role;
grant execute on function detect_tr_optout(text)                        to service_role;
grant execute on function is_contact_suppressed(text, text, uuid)       to service_role;
grant execute on function is_contact_suppressed_any(text, text[], uuid) to service_role;
grant execute on function suppress_contact(text,text,text,uuid,uuid,text,text,uuid) to service_role;
grant execute on function unsuppress_contact(text, text, text, uuid)    to service_role;
grant execute on function mark_lead_optout(uuid)                        to service_role;


-- ── 9 · Kabul kontrolü (uygulamadan sonra ELLE koş) ─────────────────────────
--
--   select 'keywords_active' k, count(*) v from optout_keywords where active
--   union all select 'suppressions', count(*) from channel_suppressions
--   union all select 'backfilled', count(*) from channel_suppressions
--             where source = 'mirror_email';
--   BEKLENEN: keywords_active = 5 (görevin kapalı listesi),
--             backfilled = email_suppressions satır sayısı.
-- =============================================================================
