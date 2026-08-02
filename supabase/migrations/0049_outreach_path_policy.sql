-- =============================================================================
-- 0049_outreach_path_policy.sql — K3'ün çözümü: yol seçimi VERİDE, kapı KODDA
--   "no_website" nişi yazılı yoldan çıkarılır; telefon yolu hukuk beklemesine
--   bağlanır; üçüncü yol (Google İşletme Profili yüzeyi) opt-in olarak tanımlanır.
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   0) Ön koşul: 0044–0048 uygulanmış.
--
--   1) Uygula iki kez (idempotent):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0049_outreach_path_policy.sql
--
--   2) Tohumlama tuttu mu? (no_website sistemleri duraklatıldı mı)
--        select owner_id, system_id, path, path_reason from system_outreach_policy;
--      Beklenen: `filters.no_website=true` taşıyan her sistem için path='paused'.
--      Hiç satır gelmiyorsa: owners.meta.recla_systems şekli varsayımı tutmadı
--      → aşağıdaki §2 [HIPOTEZ] notunu oku, elle tohumla.
--
--   3) Yazılı yol, lane olmadan seçilebiliyor mu?
--        insert into system_outreach_policy (owner_id, system_id, path, path_reason, decided_actor)
--          select id, 'sys-x', 'written', 'deneme', 'owner' from owners limit 1;
--      BEKLENEN: HATA — check `sop_written_needs_lane`.
--
--   4) Telefon yolu hukuk mütalaası olmadan seçilebiliyor mu?
--        insert into system_outreach_policy (owner_id, system_id, path, path_reason, decided_actor)
--          select id, 'sys-y', 'calls', 'esnaf telefona çıkar', 'owner' from owners limit 1;
--      BEKLENEN: HATA — 'K3: calls yolu için owner_compliance.calls_legal_reviewed_at gerekli'
--      (tetikleyici `sop_calls_legal_guard`).
--      owner_compliance'a mütalaa yazıldıktan sonra AYNI insert GEÇMELİ.
--
--   5) Variable Y kapısı:
--        select * from outreach_lead_eligible('<lead_uuid>');
--      Beklenen: sistemin path'i 'paused' ise eligible=false, reason='path_paused'.
--      lane='gbp' seçili ve lead'in variable_y_kind'i izinli listede değilse
--      → reason='variable_y_kind_not_allowed'.
--
--   6) Uydurma gözlem türü giremiyor mu?
--        update leads set variable_y_lane='gbp', variable_y_kind='sitesi eski görünüyor'
--          where id='<lead_uuid>';
--      BEKLENEN: HATA — FK `leads_variable_y_kind_fk` (izinli tür listesinde yok).
--
--   7) RLS:
--        set role authenticated;
--        select count(*) from variable_y_kinds;         -- BEKLENEN: permission denied
--        select count(*) from system_outreach_policy;   -- 0 satır
--        reset role;
--
-- ## ROLLBACK
--
--   alter table leads drop constraint if exists leads_variable_y_kind_fk;
--   drop function if exists outreach_lead_eligible(uuid) cascade;
--   drop trigger  if exists sop_calls_legal_guard on system_outreach_policy;
--   drop function if exists sop_calls_legal_check() cascade;
--   drop table    if exists system_outreach_policy cascade;
--   drop table    if exists variable_y_kinds cascade;
--   drop type     if exists outreach_path;
--
-- ## K3 — KARAR ÖZETİ (tam gerekçe: 00-KARAR-DUZELTME.md §K3)
--
--   Sorun `[KANIT]`:
--     · index.html:6418 — amiral preset `filters: { no_website: true }`
--     · index.ts:1714  — `if (!website) score += 25;` sitesi olmayana bonus
--     · references/03-outreach-motoru-yazili.md:305-318 — Variable Y'nin BEŞ
--       alanının da kaynağı SİTE (website / page / website problem /
--       recognizable reason / consequence mechanics)
--     → Sitesi olmayan lead için yazılı yolda Variable Y İNŞA EDİLEMEZ.
--       `variable_y_source_url` zorunluluğu bu nişte HER lead'i eler.
--
--   SEÇİLEN: yol seçimini VERİYE al, kapıyı KODDA tut.
--     · Varsayılan: no_website sistemleri `paused` — sessizce boş batch üretmek
--       yerine AÇIKÇA durur ve kullanıcıya iki çıkış gösterilir.
--     · Çıkış 1 — `calls`: `[KANIT]` references/03:70 Pathway Selector S1→S2
--       ve aynı satırdaki Türkiye uyarlaması ("esnaf telefona çıkar → Calls
--       First"). AMA `[KANIT]` SKILL.md:87-89 telefonla ticari aramayı
--       6563 kapsamında `[ARAŞTIRILMADI]` sayıp "incelenmeden arama
--       eskalasyonu başlatma" diyor → bu yol hukuk mütalaasına bağlandı.
--     · Çıkış 2 — `gbp` lane (ÜÇÜNCÜ YOL): gözlem sitede değil, Google
--       İşletme Profili yüzeyinde. Yalnız 10 saniyede doğrulanabilir,
--       KARARA BAĞLI gözlem türleri izinli (aşağıdaki tablo). `[HIPOTEZ]` —
--       skill bu yolu ADIYLA tanımıyor; kural uyarlaması olduğu her satırda
--       yazılı. Operatör onayı zorunlu.
--     · Elenen: preset'i sessizce silmek (00-KARAR-DUZELTME.md §K3'te gerekçe).
-- =============================================================================


-- ── 1 · Yol enum'u ───────────────────────────────────────────────────────────
do $$ begin create type outreach_path as enum ('written','calls','irl','paused');
exception when duplicate_object then null; end $$;


-- ── 2 · İzinli Variable Y gözlem türleri ────────────────────────────────────
--
-- Her satır references/03-outreach-motoru-yazili.md:296'daki ÜÇ TESTİ geçmek
-- zorunda:
--   (a) Visible fast   — 10 saniyenin altında görünür
--   (b) Logical        — tek sayfada/adımda yaşar
--   (c) Decision tied  — sonraki adımı alma isteğini/kabiliyetini etkiler
-- ve references/03:305-318'deki "Geç/Kal testi"nden geçmeli:
--   "Sahibi SANA KATILMAK ZORUNDA KALMADAN 10 saniyede doğrulayabiliyor mu?"
create table if not exists variable_y_kinds (
  lane text not null check (lane in ('web_page','gbp')),
  kind text not null,
  requires_source_host text,        -- kaynak URL bu ana makineyi içermeli (gbp için)
  visible_fast  boolean not null,
  decision_tied boolean not null,
  skill_source  text not null,
  evidence_label text not null,     -- kanıtı doğrulayan operatöre ne gösterilecek
  note text,
  primary key (lane, kind),
  constraint variable_y_kinds_must_pass_tests check (visible_fast and decision_tied)
);

-- 2a · YAZILI YOL — skill'in kendi alan tablosu (references/03:305-318)
insert into variable_y_kinds (lane, kind, requires_source_host, visible_fast, decision_tied,
                              skill_source, evidence_label, note) values
  ('web_page','booking_widget_confusing', null, true, true,
   'references/03-outreach-motoru-yazili.md:296,313 (F2)',
   'Randevu adımının ekran görüntüsü',
   'F3: "choke point closest to money" — randevu sonraki adımsa en yakın sürtünme budur.'),
  ('web_page','checkout_heavy', null, true, true,
   'references/03-outreach-motoru-yazili.md:296,313 (F2)',
   'Ödeme adımının ekran görüntüsü', null),
  ('web_page','contact_step_unclear', null, true, true,
   'references/03-outreach-motoru-yazili.md:312-313',
   'İletişim/form sayfasının ekran görüntüsü', null),
  ('web_page','next_step_missing', null, true, true,
   'references/03-outreach-motoru-yazili.md:313',
   'Sayfada sonraki adım yok — ekran görüntüsü', null)
on conflict (lane, kind) do nothing;

-- 2b · GBP LANE — K3'ün üçüncü yolu. `[HIPOTEZ]` skill bu şeridi adıyla
-- tanımıyor; aşağıdaki türler skill'in ÜÇ TESTİNE göre türetildi.
-- Hepsi Google İşletme Profili'nde 10 saniyede görünür ve "arayayım mı /
-- gideyim mi" kararına doğrudan bağlıdır.
insert into variable_y_kinds (lane, kind, requires_source_host, visible_fast, decision_tied,
                              skill_source, evidence_label, note) values
  ('gbp','hours_missing', 'google.com', true, true,
   '[HIPOTEZ] references/03:296 üç testine göre türetildi',
   'Profilde çalışma saati alanı boş — ekran görüntüsü + Places URL',
   'Soğuk ziyaretçi "açık mı" bilmeden aramaz → karara bağlı.'),
  ('gbp','hours_inconsistent', 'google.com', true, true,
   '[HIPOTEZ] references/03:296',
   'Profildeki saat ile tabela/sitedeki saat çelişiyor — iki ekran görüntüsü',
   'Çelişki tereddüt üretir; sahibi tartışmadan görebilir.'),
  ('gbp','no_reply_to_negative_reviews', 'google.com', true, true,
   '[HIPOTEZ] references/03:296',
   'Cevapsız olumsuz yorumun ekran görüntüsü + tarih',
   'Karar anında okunan son sinyal. Görüş değil, OLGU (cevap yok).'),
  ('gbp','photos_stale', 'google.com', true, true,
   '[HIPOTEZ] references/03:296',
   'Son fotoğrafın yüklenme tarihi — ekran görüntüsü',
   'Tarih olgudur; "fotoğraflar kötü" görüştür ve KABUL EDİLMEZ.'),
  ('gbp','no_action_button', 'google.com', true, true,
   '[HIPOTEZ] references/03:296',
   'Profilde randevu/sipariş düğmesi yok — ekran görüntüsü',
   'F3: paraya en yakın çoke point. Sitesi olmayan işletmede LANE profildir.')
on conflict (lane, kind) do nothing;

comment on table variable_y_kinds is
  'K3: Variable Y gözleminin İZİNLİ türleri. Serbest metin gözlem kabul edilmez — '
  'uydurma gözlem = güven kaybı (SKILL.md:201). gbp şeridi [HIPOTEZ] uyarlamadır.';

-- Lead'in gözlem türü bu listede olmak zorunda. Bileşik FK: iki kolondan biri
-- NULL ise (MATCH SIMPLE) kısıt uygulanmaz → henüz gözlem girilmemiş lead'ler
-- etkilenmez.
do $$ begin
  alter table leads add constraint leads_variable_y_kind_fk
    foreign key (variable_y_lane, variable_y_kind)
    references variable_y_kinds (lane, kind);
exception when duplicate_object then null; end $$;


-- ── 3 · system_outreach_policy — yol kararı ─────────────────────────────────
create table if not exists system_outreach_policy (
  owner_id  uuid not null references owners(id) on delete cascade,
  system_id text not null default '',
  path outreach_path not null default 'paused',
  variable_y_lane text check (variable_y_lane in ('web_page','gbp')),
  path_reason  text not null,
  decided_actor text not null check (decided_actor in ('engine','owner')),
  decided_by   uuid references auth.users(id),
  decided_at   timestamptz not null default now(),
  approval_id  uuid references approvals(id) on delete set null,
  created_at   timestamptz not null default now(),
  primary key (owner_id, system_id),

  -- Yazılı yol lane olmadan seçilemez.
  constraint sop_written_needs_lane
    check (path <> 'written' or variable_y_lane is not null),

  -- gbp şeridi [HIPOTEZ] uyarlamadır → OPERATÖR onayı zorunlu.
  constraint sop_gbp_needs_owner_decision
    check (variable_y_lane is distinct from 'gbp'
           or (decided_actor = 'owner' and approval_id is not null)),

  constraint sop_reason_required check (char_length(btrim(path_reason)) > 0)
);

-- `calls` yolu, kiracının hukuk mütalaası olmadan seçilemez.
-- `[KANIT]` SKILL.md:87-89 — "Telefonla ticari arama 6563 kapsamında
-- [ARAŞTIRILMADI] — incelenmeden arama eskalasyonu başlatma."
-- (Çapraz tablo koşulu CHECK'te yazılamaz → tetikleyici.)
create or replace function sop_calls_legal_check() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
declare v_ok timestamptz;
begin
  if new.path = 'calls' then
    select calls_legal_reviewed_at into v_ok
      from owner_compliance where owner_id = new.owner_id;
    if v_ok is null then
      raise exception
        'K3: calls yolu için owner_compliance.calls_legal_reviewed_at gerekli '
        '(SKILL.md:87-89 — 6563 kapsamı incelenmeden arama eskalasyonu başlatma)'
        using errcode = 'raise_exception';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists sop_calls_legal_guard on system_outreach_policy;
create trigger sop_calls_legal_guard
  before insert or update on system_outreach_policy
  for each row execute function sop_calls_legal_check();


-- ── 4 · Tohumlama: no_website sistemleri DURAKLAT ───────────────────────────
--
-- `[HIPOTEZ]` owners.meta.recla_systems bir JSONB dizisidir (0018_owner_systems.sql:19-24)
-- ve niş filtreleri o nesnenin İÇİNDE bir yerde `no_website: true` olarak durur
-- (index.html:6418 preset şekli). Tam yuvalanma seviyesi doğrulanmadı, bu yüzden
-- özyinelemeli JSONPath (`$.**`) kullanılıyor — hangi seviyede olursa bulur.
--
-- Hiç satır eklenmezse: ya böyle bir sistem yok, ya şekil varsayımı tutmadı.
-- İkinci durumda elle tohumlayın (test adımı 2).
do $$
begin
  if current_setting('server_version_num')::int < 120000 then
    raise notice '0049: PG<12 → jsonb_path_exists yok, tohumlama atlandı.';
    return;
  end if;

  insert into system_outreach_policy
    (owner_id, system_id, path, path_reason, decided_actor)
  select o.id,
         coalesce(s->>'id', ''),
         'paused'::outreach_path,
         'K3 otomatik: filters.no_website=true → Variable Y yazılı yolda inşa edilemez '
         '(references/03-outreach-motoru-yazili.md:305-318). Operatör kararı bekleniyor: '
         'calls (hukuk mütalaası şart) ya da gbp şeridi (onay şart).',
         'engine'
    from owners o
    cross join lateral jsonb_array_elements(
           case when jsonb_typeof(o.meta -> 'recla_systems') = 'array'
                then o.meta -> 'recla_systems' else '[]'::jsonb end) s
   where jsonb_path_exists(s, '$.**.no_website ? (@ == true)')
  on conflict (owner_id, system_id) do nothing;
end $$;


-- ── 5 · Lead uygunluk kapısı ────────────────────────────────────────────────
--
-- Bu fonksiyon `runSendGate()` içinden lead başına çağrılır. Tek doğru kaynak:
-- kural burada, prompt'ta değil.
create or replace function outreach_lead_eligible(p_lead_id uuid)
returns table (eligible boolean, reason text, path text, lane text)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare
  v_lead   leads%rowtype;
  v_pol    system_outreach_policy%rowtype;
  v_kind   variable_y_kinds%rowtype;
begin
  select * into v_lead from leads where id = p_lead_id;
  if not found then
    eligible := false; reason := 'lead_not_found'; path := null; lane := null;
    return next; return;
  end if;

  -- ⚠️ Bu fonksiyonun ÇIKIŞ parametreleri `path` ve `lane`; ikisi de aşağıdaki
  -- tabloların kolon adlarıyla çakışıyor. Bu yüzden HER sorgu takma adla
  -- nitelenmiş (`sop.`, `vyk.`) — niteleme olmadan plpgsql
  -- "column reference is ambiguous" hatası verir.
  select sop.* into v_pol from system_outreach_policy sop
   where sop.owner_id = v_lead.owner_id
     and sop.system_id = coalesce(v_lead.system_id, '');
  if not found then
    eligible := false; reason := 'no_path_decision';
    path := null; lane := null; return next; return;
  end if;

  path := v_pol.path::text;
  lane := v_pol.variable_y_lane;

  if v_pol.path = 'paused' then
    eligible := false; reason := 'path_paused'; return next; return;
  end if;

  -- Telefon / yüz yüze yolunda Variable Y yazılı iskelete bağlı değildir.
  if v_pol.path in ('calls', 'irl') then
    eligible := true; reason := 'ok_non_written'; return next; return;
  end if;

  -- YAZILI YOL — SKILL.md:201 kapısı
  if v_lead.variable_y_verified_at is null then
    eligible := false; reason := 'variable_y_unverified'; return next; return;
  end if;
  if v_lead.variable_y_lane is distinct from v_pol.variable_y_lane then
    eligible := false; reason := 'variable_y_lane_mismatch'; return next; return;
  end if;

  select vyk.* into v_kind from variable_y_kinds vyk
   where vyk.lane = v_lead.variable_y_lane
     and vyk.kind = v_lead.variable_y_kind;
  if not found then
    eligible := false; reason := 'variable_y_kind_not_allowed'; return next; return;
  end if;
  if v_kind.requires_source_host is not null
     and position(v_kind.requires_source_host in coalesce(v_lead.variable_y_source_url, '')) = 0 then
    eligible := false; reason := 'variable_y_source_host_mismatch'; return next; return;
  end if;

  if v_lead.excluded_reason is not null then
    eligible := false; reason := 'excluded:' || v_lead.excluded_reason; return next; return;
  end if;

  eligible := true; reason := 'ok'; return next;
end $$;

comment on function outreach_lead_eligible(uuid) is
  'K3 kapısı. Yazılı yolda Variable Y doğrulanmamış lead ATLANIR (SKILL.md:201); '
  'ama yol "paused" ise bu bir sessiz eleme değil, AÇIK bir durdurma sebebidir.';


-- ── 6 · K4 · RLS ────────────────────────────────────────────────────────────
alter table system_outreach_policy enable row level security;
alter table variable_y_kinds       enable row level security;

revoke all on system_outreach_policy, variable_y_kinds from anon, authenticated;

-- Kiracı kendi yol kararını GÖRÜR (ekranda "bu niş neden durdu" göstermek için).
grant select on system_outreach_policy to authenticated;
drop policy if exists sop_owner_select on system_outreach_policy;
create policy sop_owner_select on system_outreach_policy
  for select using (owner_id = current_owner_id());

-- variable_y_kinds global kural tablosu → kiracıya kapalı.
grant select, insert, update, delete on system_outreach_policy to service_role;
grant select, insert, update, delete on variable_y_kinds       to service_role;

revoke all on function outreach_lead_eligible(uuid) from public, anon, authenticated;
revoke all on function sop_calls_legal_check()      from public, anon, authenticated;
grant execute on function sop_calls_legal_check() to service_role;   -- tetikleyici, bkz. 0046 notu
grant execute on function outreach_lead_eligible(uuid) to service_role;
