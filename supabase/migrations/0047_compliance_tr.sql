-- =============================================================================
-- 0047_compliance_tr.sql — TR uyum verisi: yasal kimlik · İYS · segment
--                          politikası · ret (unsubscribe) altyapısı
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   0) Ön koşul: 0044, 0045, 0046 uygulanmış.
--
--   1) Uygula iki kez (idempotent):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0047_compliance_tr.sql
--
--   2) O1 · İfade içeren UNIQUE kısıtı düzeldi mi?
--        \d iys_consents
--      Beklenen: tablo kısıtlarında `lower(address)` YOK; ayrı bir
--      `iys_consents_addr_uidx` UNIQUE INDEX var.
--      (analiz/08 §5.4'teki `unique (owner_id, channel, lower(address))` PostgreSQL'de
--       sözdizimi hatasıdır — tablo düzeyi UNIQUE yalnız kolon adı alır.)
--
--   3) O7 · Segment eşleştirmesi Türkçe'de tutuyor mu?
--        select recla_norm_segment('DİŞ KLİNİĞİ');      -- beklenen: 'dis klinigi'
--        select recla_norm_segment('Düğün Organizatörü'); -- beklenen: 'dugun organizatoru'
--        select * from segment_match('düğün organizatörü');
--      BEKLENEN: 'organizat' kök deseni eşleşir, recipient_klass='consumer'.
--      (analiz/08'in `'%organizasyon%'` deseni `'düğün organizatörü'` ile EŞLEŞMEZ.)
--        select * from segment_match('Diş Kliniği');    -- consumer, enforcement='block'
--        select * from segment_match('tavukçu');        -- 0 satır → unknown
--
--   4) B-1 · email_suppressions artık kapalı mı?
--        set role authenticated; select count(*) from email_suppressions;
--      BEKLENEN: HATA — permission denied.
--        select is_email_suppressed('x@y.com');
--      BEKLENEN: HATA — permission denied for function.
--        reset role;
--
--   5) Ret jetonu üretimi:
--        select ensure_unsub_token((select id from leads limit 1));
--      Beklenen: 64 haneli hex. İkinci çağrı AYNI değeri döner (idempotent).
--
--   6) RLS:
--        set role authenticated;
--        select count(*) from owner_compliance;   -- 0 satır (kendi kaydı yoksa)
--        update owner_compliance set mersis_no = '1';   -- BEKLENEN: permission denied
--        select count(*) from iys_consents;       -- BEKLENEN: permission denied
--        reset role;
--
-- ## ROLLBACK
--
--   drop function if exists segment_match(text) cascade;
--   drop function if exists recla_norm_segment(text) cascade;
--   drop function if exists ensure_unsub_token(uuid) cascade;
--   drop table if exists segment_policy cascade;
--   drop table if exists iys_queue cascade;
--   drop table if exists iys_consents cascade;
--   drop table if exists owner_compliance cascade;
--   drop type  if exists iys_state;
--   alter table email_suppressions drop column if exists scope;
--   alter table owners drop column if exists paused_reason, drop column if exists paused_at;
--   -- ⚠️ email_suppressions RLS'ini GERİ AÇMAK (yani güvenliği geri almak)
--   --    bilerek yazılmadı. Gerekirse:
--   --      alter table email_suppressions disable row level security;
--   --      grant select on email_suppressions to authenticated;   -- B-1'i geri getirir
--   --    Bunu yapmadan önce analiz/04 B-1'i okuyun.
--
-- ## NEDEN `owners.meta` DEĞİL, AYRI TABLO
--
--   `[KANIT]` index.html:6500, 6521, 6612 —
--     `await sb.from('owners').update({ meta: newMeta }).eq('id', owner.id)`
--   Kiracı, tarayıcıdan anon key ile kendi `owners.meta`'sını yazabiliyor
--   (0001'deki `owners_self_update` politikası kolon kısıtı içermiyor —
--   analiz/04 B-9). MERSİS / vergi no / ticaret unvanı oraya konursa kiracı
--   kendi yasal kimliğini uydurabilir. Ticari İletişim Yön. m.8/2 bu bilgilerin
--   her iletide DOĞRU görünmesini şart koşuyor.
--   → Yasal kimlik `owner_compliance` tablosunda: kiracı OKUR, yazamaz.
-- =============================================================================


-- ── 1 · owner_compliance — §2.2'nin veri karşılığı ──────────────────────────
create table if not exists owner_compliance (
  owner_id       uuid primary key references owners(id) on delete cascade,
  legal_name     text,          -- ticaret unvanı (m.8/2)
  mersis_no      text,
  tax_office     text,
  tax_no         text,
  address        text,
  contact_phone  text,
  kep_address    text,

  iys_brand_code   text,        -- İYS marka kaydı (m.6/6)
  iys_verified_at  timestamptz,
  iys_last_sync_at timestamptz,

  sender_domain  text,
  unsub_base_url text,          -- girişsiz tek tık ret sayfası (m.9/4)

  -- K3 · TELEFON YOLU HUKUK BEKLEMESİ
  -- `[KANIT]` SKILL.md:87-89: "Telefonla ticari arama 6563 kapsamında
  -- [ARAŞTIRILMADI] — incelenmeden arama eskalasyonu başlatma."
  -- Skill'in kendisi telefon yolunu beklemeye almış. Bu alan doldurulmadan
  -- `calls` yoluna geçiş 0049'daki kapıdan geçemez.
  calls_legal_reviewed_at timestamptz,
  calls_legal_review_ref  text,     -- mütalaanın referansı (dosya no / tarih / kim)

  terms_version text,
  accepted_at   timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint owner_compliance_calls_review_pair
    check ((calls_legal_reviewed_at is null) = (calls_legal_review_ref is null))
);

drop trigger if exists trg_owner_compliance_touch on owner_compliance;
create trigger trg_owner_compliance_touch before update on owner_compliance
  for each row execute function touch_updated_at();

comment on table owner_compliance is
  'Kiracının yasal kimliği (m.8/2) ve İYS durumu. owners.meta''ya KONMADI: '
  'meta kiracı tarafından tarayıcıdan yazılabiliyor (index.html:6500) → kimlik uydurulabilirdi.';


-- ── 2 · İYS izin/ret kaydı ───────────────────────────────────────────────────
do $$ begin create type iys_state as enum ('unknown','opt_in','opt_out','pending_check');
exception when duplicate_object then null; end $$;

create table if not exists iys_consents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  channel  text not null check (channel in ('email','sms','call')),
  address  text not null,
  state    iys_state not null default 'unknown',
  source   text check (source in ('merchant_exemption','iys_pull','manual','inbound_optout')),
  evidence_url text,
  evidence_at  timestamptz,
  checked_at   timestamptz,
  created_at   timestamptz not null default now()
  -- ⚠️ O1: `unique (owner_id, channel, lower(address))` BURAYA YAZILAMAZ —
  --    tablo düzeyi UNIQUE kısıtı ifade almaz, yalnız kolon adı alır.
  --    Doğru yol aşağıdaki UNIQUE INDEX.
);

create unique index if not exists iys_consents_addr_uidx
  on iys_consents (owner_id, channel, lower(address));
create index if not exists iys_consents_state_idx
  on iys_consents (owner_id, state, checked_at);

-- API yerine önce CSV döngüsü (analiz/07 §5 BULGU 3 kararı).
create table if not exists iys_queue (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  op      text not null check (op in ('add','remove','check')),
  channel text not null check (channel in ('email','sms','call')),
  address text not null,
  status  text not null default 'pending'
          check (status in ('pending','exported','confirmed','failed')),
  exported_at  timestamptz,
  confirmed_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists iys_queue_pending on iys_queue (owner_id, status)
  where status = 'pending';


-- ── 3 · segment_policy — §2.1 alıcı testinin veri hâli (O7 düzeltmesi) ──────
--
-- O7: analiz/08 `ILIKE '%diş%klinik%'` kullanıyordu. İki sorun:
--   (a) `'%organizasyon%'` deseni `'düğün organizatörü'` ile EŞLEŞMEZ
--       (`[KANIT]` index.html:6423 preset segmenti "düğün organizatörü").
--   (b) Türkçe İ/ı/I/i dönüşümü collation'a bağlı; `lower('DİŞ')` C collation'da
--       'İ'yi dönüştürmez.
-- Çözüm: aksan/Türkçe harf ASCII'ye çevrilir, SONRA lower alınır, kök desenle
-- karşılaştırılır. Normalizasyon 0024'teki generate_outbound_alias ile aynı
-- translate haritasını kullanır (repoda kanıtlanmış desen).
create or replace function recla_norm_segment(p_text text) returns text
language sql immutable
set search_path = pg_catalog
as $$
  select btrim(regexp_replace(
           lower(translate(coalesce(p_text, ''),
                 'çÇğĞıİöÖşŞüÜâÂîÎûÛéÉ',
                 'cCgGiIoOsSuUaAiIuUeE')),
           '[^a-z0-9]+', ' ', 'g'));
$$;

create table if not exists segment_policy (
  id uuid primary key default gen_random_uuid(),
  pattern_norm    text not null unique,     -- NORMALİZE kök desen: 'dis klinik'
  recipient_klass recipient_class not null,
  enforcement     text not null default 'block'
                  check (enforcement in ('block','warn')),
  ad_restriction  text,                     -- '3568 s.K. m.44' / '12.11.2025 tanıtım yön.'
  skill_source    text not null,
  note            text,
  created_at timestamptz not null default now()
);

comment on column segment_policy.enforcement is
  'block = SKILL.md:63-72''de açıkça sayılan dikey, kapı reddeder. '
  'warn = tasarımın çıkarımı (Y7), operatöre sorulur — sessizce elenmez.';

-- 3a · SKILL'in AÇIKÇA saydığı dikeyler → block
insert into segment_policy (pattern_norm, recipient_klass, enforcement, skill_source, note) values
  ('dis klinik', 'consumer', 'block', 'SKILL.md:63-72', 'müşterisi tüketici'),
  ('dis hekim',  'consumer', 'block', 'SKILL.md:63-72', 'müşterisi tüketici'),
  ('estetik',    'consumer', 'block', 'SKILL.md:63-72', null),
  ('emlak',      'consumer', 'block', 'SKILL.md:63-72', null),
  ('ozel egitim','consumer', 'block', 'SKILL.md:63-72', null),
  ('organizasyon','consumer','block', 'SKILL.md:63-72', null),
  -- O7: kök hâli — "organizatör" de yakalanır
  ('organizat',  'consumer', 'block', 'SKILL.md:63-72',
   'O7: analiz/08''in %organizasyon% deseni "düğün organizatörü"nü kaçırıyordu.')
on conflict (pattern_norm) do nothing;

-- 3b · Meslek reklam yasakları (tacir ama teklifin değeri düşük)
insert into segment_policy (pattern_norm, recipient_klass, enforcement, ad_restriction, skill_source, note) values
  ('mali musavir', 'merchant', 'warn', '3568 s.K. m.44', 'SKILL.md:84-86',
   'Kendisi reklam yapamaz → teklifin değeri düşer. Dikey seçiminde ele.'),
  ('avukat',       'merchant', 'warn', 'Meslek kuralları', 'SKILL.md:84-86', null),
  ('hekim',        'merchant', 'warn', '12.11.2025 tanıtım yön.', 'SKILL.md:84-86', null)
on conflict (pattern_norm) do nothing;

-- 3c · Y7 · nichePresets'ten türeyen ŞÜPHELİLER → warn (operatör kararı)
-- `[KANIT]` index.html:6413-6424. Bunlar SKILL.md'de ADI GEÇMİYOR; çıkarımdır.
-- Bu yüzden 'block' değil 'warn': ürünün onboarding hunisinin yarısı sessizce
-- kapanmasın, operatöre sorulsun (00-KARAR-DUZELTME.md §K4.4).
insert into segment_policy (pattern_norm, recipient_klass, enforcement, skill_source, note) values
  ('fizyoterap', 'consumer', 'warn', 'SKILL.md:63-72 (çıkarım)',
   'Y7: hasta = tüketici. Preset fizyo-web. Operatör onayı gerekir.'),
  ('fotograf',   'consumer', 'warn', 'SKILL.md:63-72 (çıkarım)',
   'Y7: bireysel müşteri. Preset fotograf-rezervasyon.'),
  ('fitness',    'consumer', 'warn', 'SKILL.md:63-72 (çıkarım)',
   'Y7: bireysel üye. Preset fitness-online.')
on conflict (pattern_norm) do nothing;

-- Eşleştirici. Kolon belirsizliğini (O7) ortadan kaldırır: çağıran ne verirse
-- (leads.segment ya da offers.buyer_segment) aynı normalizasyondan geçer.
create or replace function segment_match(p_segment text)
returns table (pattern_norm text, recipient_klass recipient_class,
               enforcement text, ad_restriction text, note text)
language sql stable
set search_path = public, pg_catalog
as $$
  select sp.pattern_norm, sp.recipient_klass, sp.enforcement, sp.ad_restriction, sp.note
    from segment_policy sp
   where recla_norm_segment(p_segment) like '%' || sp.pattern_norm || '%'
   order by (sp.enforcement = 'block') desc, length(sp.pattern_norm) desc;
$$;

comment on function segment_match(text) is
  'O7: leads.segment VE offers.buyer_segment için TEK eşleştirici. '
  'Normalize edilmiş kök desen karşılaştırması — ILIKE + Türkçe collation tuzağı yok.';


-- ── 4 · Ret (unsubscribe) altyapısı — analiz/04 B-3 ─────────────────────────
--
-- Jeton üretimi. pgcrypto'ya bağımlı olmamak için gen_random_uuid() tabanlı
-- (PG13+ çekirdekte). 2×32 hex = 256 bit girdi alanı.
create or replace function ensure_unsub_token(p_lead_id uuid) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_token text;
begin
  select unsub_token into v_token from leads where id = p_lead_id for update;
  if v_token is not null then
    return v_token;
  end if;
  v_token := replace(gen_random_uuid()::text, '-', '')
          || replace(gen_random_uuid()::text, '-', '');
  update leads set unsub_token = v_token where id = p_lead_id;
  return v_token;
end $$;

comment on function ensure_unsub_token(uuid) is
  'analiz/04 B-3: bugünkü List-Unsubscribe başlığı ham lead_id UUID''si taşıyor '
  '(mail-outbound.json:135) → başkası adına ret verilebilir. Bu fonksiyon '
  'tahmin edilemez jeton üretir ve tekrar çağrıda AYNI jetonu döner.';

-- email_suppressions: kapsam ayrımı (global vs owner) — analiz/04 B-12.
alter table email_suppressions
  add column if not exists scope text not null default 'global'
    check (scope in ('global','owner'));

-- Kiracı duraklatma sebebi (kill switch'in kullanıcıya görünen yüzü, 0048 kullanır).
alter table owners
  add column if not exists paused_reason text,
  add column if not exists paused_at     timestamptz;


-- ── 5 · K4 · RLS ────────────────────────────────────────────────────────────
alter table owner_compliance enable row level security;
alter table iys_consents     enable row level security;
alter table iys_queue        enable row level security;
alter table segment_policy   enable row level security;

revoke all on owner_compliance, iys_consents, iys_queue, segment_policy
  from anon, authenticated;

-- Kiracı KENDİ uyum kaydını GÖRÜR (eksikleri ekranda göstermek için), yazamaz.
grant select on owner_compliance to authenticated;
drop policy if exists owner_compliance_owner_select on owner_compliance;
create policy owner_compliance_owner_select on owner_compliance
  for select using (owner_id = current_owner_id());

-- iys_consents / iys_queue: KVKK kapsamı (e-posta/telefon + ret durumu).
-- Kiracıya AÇILMAZ. Ekranda yalnız SAYI gösterilecekse Edge Function toplar.
-- Politika yok + grant yok → deny-by-default.

-- segment_policy: global politika tablosu, owner_id yok. Kiracıya okuma
-- vermek dikey stratejisini sızdırır → kapalı. Kod service_role ile okur.

grant select, insert, update, delete on owner_compliance to service_role;
grant select, insert, update, delete on iys_consents     to service_role;
grant select, insert, update, delete on iys_queue        to service_role;
grant select, insert, update, delete on segment_policy   to service_role;


-- ── 6 · analiz/04 B-1 + B-10 düzeltmesi ─────────────────────────────────────
--
-- `[KANIT]` 0024_outbound_alias_and_suppressions.sql:99 yorumu:
--   "-- email_suppressions admin-only (RLS yok, service role erişir)"
-- RLS açılmamış ve REVOKE yazılmamış → varsayılan GRANT'lar geçerliyse
-- ret listesi (PII) çapraz kiracı okunabilir ve rakip gönderimi bastırılabilir.
alter table email_suppressions enable row level security;
revoke all on email_suppressions from anon, authenticated;
grant select, insert, update, delete on email_suppressions to service_role;
-- Politika YOK → kiracı hiç göremez. Kendi bastırma listesini görmek isterse
-- ayrı bir owner-scoped görünüm gerekir (ayrı iş kalemi).

-- B-10: adres sorgulama oracle'ı — PostgREST RPC olarak açık fonksiyonlar.
do $$ begin
  if to_regprocedure('public.is_email_suppressed(text)') is not null then
    execute 'revoke all on function is_email_suppressed(text) from public, anon, authenticated';
    execute 'grant execute on function is_email_suppressed(text) to service_role';
  end if;
  if to_regprocedure('public.generate_outbound_alias(text)') is not null then
    execute 'revoke all on function generate_outbound_alias(text) from public, anon, authenticated';
    execute 'grant execute on function generate_outbound_alias(text) to service_role';
  end if;
end $$;

revoke all on function ensure_unsub_token(uuid)  from public, anon, authenticated;
revoke all on function segment_match(text)       from public, anon, authenticated;
revoke all on function recla_norm_segment(text)  from public, anon, authenticated;
grant execute on function ensure_unsub_token(uuid) to service_role;
grant execute on function segment_match(text)      to service_role;
grant execute on function recla_norm_segment(text) to service_role;
