-- =============================================================================
-- 0052_satis_kapilari.sql — satış kapılarının VERİ tarafı
--   §1  Y7 · segment_policy'de EŞLEŞMEYEN desen düzeltmesi ('dis klinik')
--   §2  K3 · variable_y_kinds.derive_tier — kod ↔ DB tek liste
--   §3  K3 · leads: operatör damgası kolonları + damgasız gönderim yasağı
--   §4  K3 · operatör doğrulama kuyruğu + variable_y_attest()
--   §5  Y7 · preset_legal_status() — preset kendi kapısına takılıyorsa ÖNCE söyle
--   §6  K4 · RLS dört adımı
--
--   SIRA: 0044 → 0045 → 0046 → 0047 → 0048 → 0049 → 0050 → 0051 → **0052**
--   (0049 ve 0047 uygulanmadan bu dosya çalışmaz — bağımlılıkları var.)
-- =============================================================================
--
-- ## TEST EDILMEDI — nasıl doğrulanır
--
--   0) Ön koşul: 0044–0051 uygulanmış olmalı.
--
--   1) Uygula İKİ KEZ (idempotent olmalı):
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0052_satis_kapilari.sql
--        psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f 0052_satis_kapilari.sql
--      BEKLENEN: iki koşuda da hatasız.
--
--   2) ⚠️ Y7 HATASININ KANITI — bu sorgu 0052'DEN ÖNCE 0 satır döner:
--        select * from segment_match('diş kliniği');
--      SEBEP: recla_norm_segment('diş kliniği') = 'dis klinigi' (ğ→g),
--             0047'deki desen ise 'dis klinik' → LIKE '%dis klinik%' TUTMAZ.
--      0052'DEN SONRA aynı sorgu:
--        BEKLENEN: pattern_norm='dis klini', recipient_klass='consumer',
--                  enforcement='block'.
--      Karşı kontrol (bozulmadı mı):
--        select * from segment_match('diş kliniği klinik');   -- yine block
--        select * from segment_match('tavukçu kasap');        -- 0 satır (doğru)
--
--   3) derive_tier tohumu:
--        select kind, derive_tier from variable_y_kinds where lane='gbp' order by 1;
--      BEKLENEN 5 satır:
--        hours_inconsistent            | manual_only
--        hours_missing                 | auto
--        no_action_button              | needs_operator
--        no_reply_to_negative_reviews  | needs_operator
--        photos_stale                  | needs_operator
--      Bu tablo `satis/variable-y-gbp.ts` içindeki tier'larla BİREBİR aynı
--      olmalı; ayrışmayı `assertKindsMatchDb()` + aşağıdaki §2 sorgusu yakalar.
--
--   4) Damgasız doğrulama engelleniyor mu?
--        update leads set variable_y='x', variable_y_lane='gbp',
--               variable_y_kind='photos_stale',
--               variable_y_source_url='https://maps.google.com/?cid=1',
--               variable_y_verified_at=now()
--         where id='<lead_uuid>';
--      BEKLENEN: HATA — check `leads_vy_operator_attestation`
--      (needs_operator türü, `variable_y_attested_by` olmadan doğrulanamaz).
--      Aynı update `variable_y_kind='hours_missing'` (auto) ile GEÇMELİ.
--
--   5) Kuyruk:
--        select * from variable_y_attestation_queue limit 5;
--      BEKLENEN: yalnız yol='written' + lane='gbp' sistemlerdeki, gözlemi
--      girilmiş ama doğrulanmamış lead'ler.
--
--   6) Preset kapısı:
--        select * from preset_legal_status('diş kliniği');
--          BEKLENEN: status='block'
--        select * from preset_legal_status('fizyoterapist klinik');
--          BEKLENEN: status='warn'
--        select * from preset_legal_status('tavukçu kasap çiğ et perakende');
--          BEKLENEN: status='ok'
--
--   7) RLS:
--        set role authenticated;
--        select count(*) from variable_y_attestation_queue;  -- kendi lead'leri
--        select * from preset_legal_status('emlakçı');       -- çalışır (kapı UI'da)
--        reset role;
--
--   ⬜ KOŞTURULAMADI: bu ortamda ne DB var ne ağ. Yapılan tek doğrulama
--      YAPISALDIR ($$ dengesi, parantez, ifade sayımı) — `psql` ile
--      çalıştırılmadı.
--
-- ## ROLLBACK (ters sırada)
--
--   drop function if exists preset_legal_status(text);
--   drop function if exists variable_y_attest(uuid, text, text, uuid);
--   drop view     if exists variable_y_attestation_queue;
--   alter table leads drop constraint if exists leads_vy_operator_attestation;
--   alter table leads drop column if exists variable_y_attested_by,
--                     drop column if exists variable_y_derive_tier;
--   alter table variable_y_kinds drop column if exists derive_tier;
--   -- §1 geri alma (Y7 desenini eski, EŞLEŞMEYEN hâline döndürür):
--   update segment_policy set pattern_norm='dis klinik' where pattern_norm='dis klini';
--   ⚠️ §1'i geri almak, 'diş kliniği' segmentinin kapıdan KAÇMASINA döner.
--      Geri alma yalnız 0052'nin başka bir yerde hata ürettiği durumda yapılmalı.
--
-- ## Sır politikası
--   Bu dosyada hiçbir anahtar/token DEĞERİ yok. Değişken adı: SUPABASE_DB_URL.
-- =============================================================================


-- ── 1 · Y7 · Eşleşmeyen desen düzeltmesi ────────────────────────────────────
--
-- `[KANIT]` sql/0047:204 — desen 'dis klinik'.
-- `[KANIT]` sql/0047:176-185 — recla_norm_segment: translate('ğ'→'g'), lower,
--   alfanümerik olmayan → boşluk.
-- `[KANIT]` index.html:6414 — preset segmenti tam olarak 'diş kliniği'.
--   → norm('diş kliniği') = 'dis klinigi'
--   → 'dis klinigi' LIKE '%dis klinik%'  ⇒ FALSE   (9. karakter g ≠ k)
-- Yani SKILL.md:63-72'de ADI GEÇEN bir dikey, kapıdan KAÇIYOR.
--
-- Kök hâli 'dis klini' hem 'dis klinik' hem 'dis klinigi' hem 'dis klinikleri'
-- dizelerini yakalar. 'dis hekim' deseni doğruydu ('diş hekimi' → 'dis hekimi'),
-- dokunulmadı.
update segment_policy
   set pattern_norm = 'dis klini',
       note = coalesce(note, '') ||
              ' [0052/Y7] Eski desen ''dis klinik'' idi; norm(''diş kliniği'')=''dis klinigi'' '
              'olduğu için EŞLEŞMİYORDU. Kök hâline indirildi.'
 where pattern_norm = 'dis klinik'
   and not exists (select 1 from segment_policy sp2 where sp2.pattern_norm = 'dis klini');

-- Eski satır zaten silinmiş/yeniden adlandırılmışsa kökü yine de garanti et.
insert into segment_policy (pattern_norm, recipient_klass, enforcement, skill_source, note)
values ('dis klini', 'consumer', 'block', 'SKILL.md:63-72',
        '[0052/Y7] Kök desen: ''dis klinik'' + ''dis klinigi'' ikisini de yakalar.')
on conflict (pattern_norm) do nothing;

-- Aynı hatanın kalanı var mı? Bu sorgu bir DOĞRULAMA aracıdır, kısıt değil.
-- Her deseni, preset segmentlerinin normalize hâlleriyle karşılaştırır.
create or replace function segment_policy_selftest()
returns table (preset_segment text, matched_pattern text, enforcement text)
language sql stable
set search_path = public, pg_catalog
as $$
  -- `[KANIT]` index.html:6413-6424 — 11 preset'in segment değerleri.
  with presets(seg) as (values
    ('fizyoterapist klinik'), ('diş kliniği'), ('fitness koçu'), ('estetik klinik'),
    ('mali müşavir SMMM'), ('emlakçı'), ('e-ticaret esnafı'),
    ('tavukçu kasap çiğ et perakende'), ('butik otel pansiyon'),
    ('düğün organizatörü'), ('aile fotoğrafçısı freelance'))
  select p.seg, m.pattern_norm, m.enforcement
    from presets p
    left join lateral (select * from segment_match(p.seg) limit 1) m on true
   order by 1;
$$;

comment on function segment_policy_selftest() is
  'Y7 kendi kendini test: 11 nis presetinin segmenti hangi desene takılıyor. '
  'BEKLENEN: dis klini/estetik/emlak/organizat → block; fizyoterap/fitness/'
  'fotograf/mali musavir → warn; tavukçu, otel, e-ticaret → NULL (serbest).';


-- ── 2 · K3 · variable_y_kinds.derive_tier ───────────────────────────────────
--
-- `satis/variable-y-gbp.ts` beş gbp türünü ÜÇ güven katmanına ayırıyor.
-- Katman DB'de de durmalı; yoksa kod tarafı sessizce "auto" davranabilir.
--   auto           = olgu, istenen alanın varlığı/yokluğu olarak yanıtta
--   needs_operator = API sinyal veriyor, olguyu vermiyor → damga şart
--   manual_only    = API hiçbir şey vermiyor → yalnız elle
alter table variable_y_kinds
  add column if not exists derive_tier text not null default 'manual_only';

do $$ begin
  alter table variable_y_kinds add constraint variable_y_kinds_tier_valid
    check (derive_tier in ('auto','needs_operator','manual_only'));
exception when duplicate_object then null; end $$;

update variable_y_kinds set derive_tier = 'auto'
 where lane = 'gbp' and kind = 'hours_missing';
update variable_y_kinds set derive_tier = 'needs_operator'
 where lane = 'gbp' and kind in ('no_action_button','no_reply_to_negative_reviews','photos_stale');
update variable_y_kinds set derive_tier = 'manual_only'
 where lane = 'gbp' and kind = 'hours_inconsistent';
-- Yazılı yol (web_page) türleri: sayfayı insan açıp bakar → damga şart.
update variable_y_kinds set derive_tier = 'needs_operator'
 where lane = 'web_page' and derive_tier = 'manual_only';

comment on column variable_y_kinds.derive_tier is
  'K3: gözlemin Places yanıtından ne kadar TÜRETİLEBİLİR olduğu. '
  'satis/variable-y-gbp.ts içindeki DeriveTier ile birebir aynı olmalı.';


-- ── 3 · K3 · leads: operatör damgası ────────────────────────────────────────
alter table leads
  add column if not exists variable_y_attested_by uuid references auth.users(id),
  add column if not exists variable_y_derive_tier text;

do $$ begin
  alter table leads add constraint leads_vy_tier_valid
    check (variable_y_derive_tier is null
           or variable_y_derive_tier in ('auto','needs_operator','manual_only'));
exception when duplicate_object then null; end $$;

-- `auto` DIŞINDAKİ her tür, operatör damgası olmadan DOĞRULANMIŞ sayılamaz.
-- `[KANIT]` SKILL.md:201 "Uydurma gözlem = güven kaybı."
-- `[KANIT]` sql/0049 sop_gbp_needs_owner_decision — şerit onayı SİSTEM
--   seviyesinde; bu kısıt LEAD seviyesinde aynı disiplini kuruyor.
do $$ begin
  alter table leads add constraint leads_vy_operator_attestation
    check (variable_y_verified_at is null
           or variable_y_derive_tier = 'auto'
           or variable_y_attested_by is not null);
exception when duplicate_object then null; end $$;

comment on constraint leads_vy_operator_attestation on leads is
  'K3: türetme güveni auto değilse gözlemi bir OPERATÖR damgalamadan lead '
  'gönderilemez. Model kendi gözlemini kendi doğrulayamaz.';


-- ── 4 · K3 · Doğrulama kuyruğu + damgalama fonksiyonu ───────────────────────
--
-- `paused` bir sessiz eleme değil GÖRÜNÜR durdurmaydı; bu kuyruk da aynı
-- fikrin devamı: gönderilemeyen lead kaybolmaz, ONAY BEKLER.
create or replace view variable_y_attestation_queue
with (security_invoker = true) as
  select l.id            as lead_id,
         l.owner_id,
         l.system_id,
         l.business_name,
         l.variable_y,
         l.variable_y_lane,
         l.variable_y_kind,
         l.variable_y_source_url,
         k.evidence_label,
         k.derive_tier,
         l.variable_y_observed_at
    from leads l
    join system_outreach_policy sop
      on sop.owner_id = l.owner_id
     and sop.system_id = coalesce(l.system_id, '')
    join variable_y_kinds k
      on k.lane = l.variable_y_lane
     and k.kind = l.variable_y_kind
   where sop.path = 'written'
     and l.variable_y_verified_at is null
     and l.excluded_reason is null;

comment on view variable_y_attestation_queue is
  'K3: gözlemi türetilmiş ama DAMGALANMAMIŞ lead''ler. security_invoker=true '
  '→ RLS kiracı bazında uygulanır (analiz/04 B-5 hatası tekrarlanmıyor).';

-- Damgalama. Tek yazıcı: bu fonksiyon. Serbest UPDATE yolu RLS ile kapalı.
create or replace function variable_y_attest(
  p_lead_id     uuid,
  p_kind        text,
  p_source_url  text,
  p_actor_user  uuid
)
returns table (ok boolean, outcome text, message text)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_lead  leads%rowtype;
  v_kind  variable_y_kinds%rowtype;
  v_lane  text;
begin
  select * into v_lead from leads where id = p_lead_id;
  if not found then
    return query select false, 'lead_not_found', 'Lead bulunamadı.'; return;
  end if;

  v_lane := v_lead.variable_y_lane;
  if v_lane is null then
    return query select false, 'lane_missing',
      'Lead''in şeridi yok — önce gözlem türetilmeli.'; return;
  end if;

  select * into v_kind from variable_y_kinds k
   where k.lane = v_lane and k.kind = p_kind;
  if not found then
    return query select false, 'kind_not_allowed',
      format('"%s" izinli gözlem türü değil (kapalı liste, sql/0049 §2).', p_kind); return;
  end if;

  if v_kind.requires_source_host is not null
     and position(v_kind.requires_source_host in coalesce(p_source_url, '')) = 0 then
    return query select false, 'source_host_mismatch',
      format('Kaynak URL "%s" içermeli.', v_kind.requires_source_host); return;
  end if;

  if v_kind.derive_tier <> 'auto' and p_actor_user is null then
    return query select false, 'attestation_required',
      'Bu gözlem türü operatör damgası ister (leads_vy_operator_attestation).'; return;
  end if;

  update leads
     set variable_y_kind        = p_kind,
         variable_y_source_url  = p_source_url,
         variable_y_derive_tier = v_kind.derive_tier,
         variable_y_attested_by = p_actor_user,
         variable_y_observed_at = coalesce(variable_y_observed_at, now()),
         variable_y_verified_at = now()
   where id = p_lead_id;

  return query select true, 'attested',
    format('Gözlem doğrulandı (%s / %s).', v_lane, p_kind);
end $$;

comment on function variable_y_attest(uuid, text, text, uuid) is
  'K3: Variable Y''nin TEK yazıcısı. Kapalı liste + kaynak host + damga '
  'kontrollerini tek yerde toplar; prompt''a güvenmez.';


-- ── 5 · Y7 · preset_legal_status() ──────────────────────────────────────────
--
-- Sorun `[KANIT]` analiz/09 Y7: 11 nis presetinin DÖRDÜ (diş kliniği, estetik
-- klinik, emlakçı, düğün organizatörü) SKILL.md:63-72'de adı geçen dikeylerdir
-- ve §2.1 alıcı kapısı bunları reddeder. Preset onboarding hunisinin yarısı
-- kendi kapısına takılır — ve bugün bunu kullanıcı ancak Dilim 2 canlıya
-- alındığında öğrenir.
--
-- Çözüm: kapı SONRA değil ÖNCE konuşsun. Bu fonksiyon preset tıklanır
-- tıklanmaz çağrılır ve üç cevaptan birini verir: ok / warn / block.
create or replace function preset_legal_status(p_segment text)
returns table (status text, pattern_norm text, recipient_klass recipient_class,
               ad_restriction text, message text)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare m record;
begin
  select * into m from segment_match(p_segment) limit 1;

  if not found then
    return query select 'ok'::text, null::text, 'unknown'::recipient_class, null::text,
      'Bu segment için bilinen bir hukuk kapısı yok. Alıcı testini yine de sen doğrula '
      '(tacir/esnaf mı?) — SKILL.md:59-72.';
    return;
  end if;

  if m.enforcement = 'block' then
    return query select 'block'::text, m.pattern_norm, m.recipient_klass, m.ad_restriction,
      format('⛔ "%s" dikeyi bu ürünle SERVİS EDİLEMEZ. Müşterisi tüketici olduğu için '
             'soğuk gönderim yasak (SKILL.md:63-72, Ticari İletişim Yön. m.6/3). '
             'Bu preset''i kullanma — komşu bir B2B dikey seç: müşterisi TACİR olan '
             'bir segment (satis/nis-presetleri.json → replacement alanı).', m.pattern_norm);
    return;
  end if;

  return query select 'warn'::text, m.pattern_norm, m.recipient_klass, m.ad_restriction,
    format('⚠️ "%s" şüpheli: %s Kararı SEN ver — sessizce elenmedi (Y7).',
           m.pattern_norm,
           coalesce(m.note, '') ||
           case when m.ad_restriction is not null
                then ' Meslek reklam kısıtı: ' || m.ad_restriction || '.' else '' end);
end $$;

comment on function preset_legal_status(text) is
  'Y7: nis preseti seçilirken hukuk kapısını ÖNCE konuşturur. '
  'block → preset kullanılamaz; warn → operatör kararı; ok → bilinen kapı yok.';


-- ── 6 · K4 · RLS dört adımı ─────────────────────────────────────────────────
-- (1 RLS aç → 2 varsayılan grant''ı geri al → 3 sadece gerekeni ver → 4 politika)
-- variable_y_attestation_queue bir VIEW; RLS'i altındaki tablolardan
-- (leads, system_outreach_policy) security_invoker ile miras alır.
revoke all on variable_y_attestation_queue from anon, authenticated;
grant select on variable_y_attestation_queue to authenticated;
grant select on variable_y_attestation_queue to service_role;

revoke all on function variable_y_attest(uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function variable_y_attest(uuid, text, text, uuid) to service_role;

revoke all on function segment_policy_selftest() from public, anon, authenticated;
grant execute on function segment_policy_selftest() to service_role;

-- preset_legal_status kiracıya AÇIK: kapının sebebini ekranda göstermek için
-- lazım ve global politika metninden başka bir şey sızdırmıyor.
revoke all on function preset_legal_status(text) from public, anon;
grant execute on function preset_legal_status(text) to authenticated, service_role;
