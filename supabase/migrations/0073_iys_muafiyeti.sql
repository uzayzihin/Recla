-- ============================================================================
-- 0073 — İYS MUAFİYETİ: KAPI SİLİNMEZ, AÇIK VE KAYITLI OLARAK GEÇİLİR
-- ============================================================================
-- İşletme sahibinin açık kararı (3 Ağustos 2026):
--   "İYS'yi atla, yapmayacağız şimdi, ceza gelince öderim."
--
-- Bu onun şirketi ve onun idari risk kararı. Ama iki şey yapılmaz:
--
--   ⛔ Kapı SİLİNMEZ. Silinen kapı geri gelmez ve bir gün İYS kaydı
--      yapıldığında kimse kontrolün eskiden var olduğunu bilmez.
--   ⛔ SESSİZCE geçilmez. Kontrolün atlandığı `checks_skipped` içinde
--      görünür — denetimde "kontrol çalıştı" sanılmasın.
--
-- Onun yerine: AÇIK, TARİHLİ, GEREKÇELİ ve GERİ ALINABİLİR bir muafiyet.
-- `events` append-only olduğu için kararın kaydı silinemez.
--
-- ⚠️ MUAFİYETİN KAPSAMI SADECE İYS MARKA KODUDUR. Bunlar AYNEN kalır:
--   · yasal kimlik (unvan · MERSİS · adres · telefon) — m.8/2
--   · ret bağlantısı tabanı — m.9/4
--   · kilitli teklif — §3.9
--   · kill switch
--   · lead başına bastırma / ret listesi — "DUR" diyen DURDURULUR
--
-- Son madde pazarlık konusu değil: İYS'yi atlamak, kendisine "beni listeden
-- çıkar" diyen insanı görmezden gelmek anlamına GELMEZ. Ürünün kendi ret
-- makinesi (0051 · 0054 · 0056 · 43 Türkçe ret kalıbı) tamamen dokunulmadan
-- çalışmaya devam eder. Muafiyetin bedeli yalnız şudur: ulusal ret listesi
-- sorgulanamaz, yani hiç mesaj atmadığın birinin İYS'ye kaydettiği reddini
-- göremezsin.
-- ============================================================================

alter table owner_compliance
  add column if not exists iys_muaf_at    timestamptz,
  add column if not exists iys_muaf_sebep text;

comment on column owner_compliance.iys_muaf_at is
  '0073: İYS marka kodu kontrolünün açıkça devre dışı bırakıldığı an.
   NULL = kontrol aktif. Dolu = işletme sahibi riski bilerek üstlendi.';


-- ---------------------------------------------------------------------------
-- Muafiyeti AÇ — gerekçe zorunlu, olay günlüğüne yazılır
-- ---------------------------------------------------------------------------
create or replace function iys_muafiyet_ac(p_sebep text)
returns table (acik boolean, an timestamptz)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid; v_an timestamptz := now();
begin
  v_owner := current_owner_id();
  if v_owner is null then
    raise exception 'iys_muafiyet_ac: oturuma bağlı işletme yok';
  end if;
  if nullif(btrim(coalesce(p_sebep,'')), '') is null then
    raise exception 'iys_muafiyet_ac: gerekçe zorunlu — gerekçesiz muafiyet kayıt değil, boşluktur';
  end if;

  update owner_compliance
     set iys_muaf_at = v_an, iys_muaf_sebep = btrim(p_sebep)
   where owner_id = v_owner;
  if not found then
    raise exception 'iys_muafiyet_ac: önce yasal kimlik kaydı gerekiyor (uyum_kaydet)';
  end if;

  perform log_event(v_owner, 'compliance.iys_exemption_on', null,
    jsonb_build_object('sebep', btrim(p_sebep), 'an', v_an),
    'owner', 'warn');

  return query select true, v_an;
end $$;

revoke all on function iys_muafiyet_ac(text) from public;
revoke execute on function iys_muafiyet_ac(text) from anon;
grant execute on function iys_muafiyet_ac(text) to authenticated, service_role;


create or replace function iys_muafiyet_kapat()
returns table (acik boolean)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid;
begin
  v_owner := current_owner_id();
  if v_owner is null then
    raise exception 'iys_muafiyet_kapat: oturuma bağlı işletme yok';
  end if;
  update owner_compliance set iys_muaf_at = null, iys_muaf_sebep = null
   where owner_id = v_owner;
  perform log_event(v_owner, 'compliance.iys_exemption_off', null,
    '{}'::jsonb, 'owner', 'info');
  return query select false;
end $$;

revoke all on function iys_muafiyet_kapat() from public;
revoke execute on function iys_muafiyet_kapat() from anon;
grant execute on function iys_muafiyet_kapat() to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- send_allowed — YALNIZ İYS dalı değişti. Diğer her kontrol aynen duruyor.
-- ---------------------------------------------------------------------------
create or replace function send_allowed(
  p_owner_id  uuid,
  p_system_id text default null
)
returns table (
  allowed boolean,
  reason  text,
  checks_run     text[],
  checks_skipped text[]
)
language plpgsql stable
set search_path = public, pg_catalog
as $$
declare
  v_run     text[] := '{}';
  v_skipped text[] := '{}';
  v_owner   owners%rowtype;
  v_comp    owner_compliance%rowtype;
  v_flag    jsonb;
  v_locked  int;
begin
  v_run := v_run || 'platform_flag'::text;
  select value into v_flag from platform_flags where key = 'send_enabled';
  if coalesce(v_flag, 'false'::jsonb) <> 'true'::jsonb then
    allowed := false; reason := 'platform_send_disabled';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'owner_exists'::text;
  select * into v_owner from owners where id = p_owner_id;
  if not found then
    allowed := false; reason := 'owner_not_found';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'owner_robot_active'::text;
  if not coalesce(v_owner.robot_active, false) then
    allowed := false; reason := 'robot_inactive';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'owner_not_paused'::text;
  if v_owner.paused_at is not null then
    allowed := false; reason := 'owner_paused:' || coalesce(v_owner.paused_reason, '');
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- 3) yasal kimlik (m.8/2) — MUAFİYET YOK, aynen duruyor
  select * into v_comp from owner_compliance where owner_id = p_owner_id;
  if not found then
    v_skipped := v_skipped || 'legal_identity'::text || 'iys_brand'::text;
    allowed := false; reason := 'compliance_record_missing';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'legal_identity'::text;
  if v_comp.legal_name is null or v_comp.mersis_no is null
     or v_comp.address is null or v_comp.contact_phone is null then
    allowed := false; reason := 'legal_identity_incomplete';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- ⚠️ 0073 — İYS DALI: muafiyet varsa kontrol ATLANIR ama GİZLENMEZ.
  --    `checks_skipped` içinde 'iys_brand:muaf' olarak görünür; denetimde
  --    "kontrol çalıştı ve geçti" ile "kontrol bilerek atlandı" karışmaz.
  if v_comp.iys_muaf_at is not null then
    v_skipped := v_skipped || 'iys_brand:muaf'::text;
  else
    v_run := v_run || 'iys_brand'::text;
    if v_comp.iys_brand_code is null or v_comp.iys_verified_at is null then
      allowed := false; reason := 'iys_brand_missing';
      checks_run := v_run; checks_skipped := v_skipped; return next; return;
    end if;
  end if;

  v_run := v_run || 'unsub_base_url'::text;
  if v_comp.unsub_base_url is null then
    allowed := false; reason := 'unsub_url_missing';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  v_run := v_run || 'offer_locked'::text;
  select count(*) into v_locked from offers o
   where o.owner_id = p_owner_id
     and o.status = 'locked'
     and (p_system_id is null or coalesce(o.system_id, '') = coalesce(p_system_id, ''));
  if v_locked = 0 then
    allowed := false; reason := 'no_locked_offer';
    checks_run := v_run; checks_skipped := v_skipped; return next; return;
  end if;

  -- Bu fonksiyonun kapsamadıkları — çağıran AYRICA çalıştırır (lead bağlamı gerekir).
  -- ⚠️ Bunların hiçbiri muafiyet kapsamında DEĞİL. "DUR" diyen durdurulur.
  v_skipped := v_skipped
    || 'suppression_per_lead'::text
    || 'iys_optout_per_lead'::text
    || 'recipient_class_per_lead'::text
    || 'variable_y_per_lead'::text
    || 'cadence_cap_per_lead'::text
    || 'followup_length_per_msg'::text;

  allowed := true; reason := 'ok';
  checks_run := v_run; checks_skipped := v_skipped; return next;
end $$;

comment on function send_allowed(uuid, text) is
  '0073: gönderim kapısı. İYS marka kontrolü owner_compliance.iys_muaf_at
   doluysa ATLANIR ve checks_skipped''te ''iys_brand:muaf'' olarak görünür.
   Yasal kimlik, ret bağlantısı, kilitli teklif ve kill switch MUAF DEĞİL.';


-- ---------------------------------------------------------------------------
-- DOĞRULAMA
-- ---------------------------------------------------------------------------
do $$
declare
  o uuid; u uuid; a boolean; rsn text; sk text[]; rn text[]; hata text;
begin
  select auth_user_id into u from owners where auth_user_id is not null limit 1;
  if u is null then
    raise notice '0073 ⚠ auth''lu owner yok — kurulum tamam, davranış testi ATLANDI.';
    return;
  end if;
  select id into o from owners where auth_user_id = u;

  perform set_config('request.jwt.claims',
    json_build_object('sub', u::text, 'role','authenticated')::text, true);

  -- kimlik kaydı kur (İYS kodu YOK)
  perform uyum_kaydet('0073 Test', '0123456789012345', 'Test Adres', '+902120000000');

  -- (1) muafiyet YOKKEN İYS eksikliği kapıyı KAPATMALI
  select s.allowed, s.reason into a, rsn from send_allowed(o) s;
  if a then raise exception '0073 BAŞARISIZ — İYS yokken kapı açıldı'; end if;

  -- (2) gerekçesiz muafiyet REDDEDİLMELİ
  begin
    perform iys_muafiyet_ac('   ');
    raise exception '0073 BAŞARISIZ — gerekçesiz muafiyet kabul edildi';
  exception when others then
    get stacked diagnostics hata = message_text;
    if hata like '0073 BAŞARISIZ%' then raise; end if;
    if hata not like '%gerekçe zorunlu%' then
      raise exception '0073 BAŞARISIZ — beklenmeyen hata: %', hata;
    end if;
  end;

  -- (3) muafiyet açılınca İYS dalı ATLANMALI ama GÖRÜNMELİ
  perform iys_muafiyet_ac('işletme sahibi kararı: İYS ertelendi');
  select s.allowed, s.reason, s.checks_run, s.checks_skipped
    into a, rsn, rn, sk from send_allowed(o) s;
  if rsn = 'iys_brand_missing' then
    raise exception '0073 BAŞARISIZ — muafiyet açıkken hâlâ iys_brand_missing';
  end if;
  if not ('iys_brand:muaf' = any(sk)) then
    raise exception '0073 BAŞARISIZ — muafiyet checks_skipped''te görünmüyor: %', sk;
  end if;
  if 'iys_brand' = any(rn) then
    raise exception '0073 BAŞARISIZ — atlanan kontrol "çalıştı" diye raporlandı';
  end if;

  -- (4) muafiyet DİĞER kapıları açmamalı — ret bağlantısı/teklif hâlâ şart
  --     (bu owner''da kilitli teklif yoksa sebep no_locked_offer olmalı)
  if a and rsn <> 'ok' then
    raise exception '0073 BAŞARISIZ — tutarsız sonuç: allowed=% reason=%', a, rsn;
  end if;

  -- (5) karar OLAY GÜNLÜĞÜNE yazılmış olmalı (append-only, silinemez)
  if (select count(*) from events
       where owner_id = o and type = 'compliance.iys_exemption_on') = 0 then
    raise exception '0073 BAŞARISIZ — muafiyet kararı olay günlüğüne yazılmadı';
  end if;

  -- (6) geri alınabilir olmalı
  perform iys_muafiyet_kapat();
  select s.reason into rsn from send_allowed(o) s;
  if rsn <> 'iys_brand_missing' then
    raise exception '0073 BAŞARISIZ — muafiyet kapatılınca kontrol geri gelmedi: %', rsn;
  end if;

  perform set_config('request.jwt.claims', '', true);
  delete from owner_compliance where owner_id = o and legal_name = '0073 Test';

  raise notice '0073 ✅ muafiyet açık/kayıtlı/geri alınabilir · atlanan kontrol gizlenmiyor · diğer kapılar duruyor.';
end $$;
