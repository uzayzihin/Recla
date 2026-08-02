-- ============================================================================
-- 0055 — KILL SWITCH SERTLEŞTİRME
-- ============================================================================
-- NASIL BULUNDU: uyum_testleri.sql T4 kırmızı yandı —
--   "önce=true → sonra=true (ok)"
--   Yani anahtarı kapattığımı sanırken gönderim AÇIK kaldı.
--
-- SEBEP: send_allowed() `platform_flags.key = 'send_enabled'` okuyor.
--   Test `sending_enabled` yazdı. platform_flags hangi anahtarın yazıldığını
--   denetlemediği için YENİ ve İŞE YARAMAZ bir satır açıldı, hata verilmedi.
--
-- ⚠️ SESSİZCE ÇALIŞMAYAN BİR KILL SWITCH, KILL SWITCH DEĞİLDİR.
--   Panik anında "kapattım" deyip kapanmamış olmak, hiç anahtar olmamasından
--   daha tehlikelidir — çünkü kapandığını sanırsın.
--   §13.3 kontrol 6: "Kill switch — tümünü anında durdur."
--
-- İYİ HABER: send_allowed() zaten FAIL-CLOSED —
--   coalesce(v_flag, 'false') → satır yoksa gönderim KAPALI.
--   Yani yön doğru; eksik olan, yanlış anahtarın sessizce kabul edilmesi.
--
-- BU MIGRATION:
--   1) platform_flags'e bilinen-anahtar kısıtı koyar (yazım hatası REDDEDİLİR)
--   2) recla_kill_switch(boolean, text) — anahtar adını ezberlemek gerekmez
--   3) recla_kill_switch_durum() — "şu an açık mı?" tek soruyla
--   4) her çevirme events'e yazılır (kontrol 3: her eylemi logla)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Bilinen anahtar kısıtı — yazım hatası artık HATA verir
-- ---------------------------------------------------------------------------
-- Önce mevcut bilinmeyen anahtarları göster (varsa) — sessizce silmiyoruz.
do $$
declare v_bilinmeyen text;
begin
  select string_agg(key, ', ') into v_bilinmeyen
    from platform_flags
   where key not in ('send_enabled','outreach_engine_enabled',
                     'call_engine_enabled','lead_search_enabled');
  if v_bilinmeyen is not null then
    raise notice '0055: ⚠️ platform_flags''ta TANINMAYAN anahtar(lar): %', v_bilinmeyen;
    raise notice '0055:    Bunlar hiçbir kod tarafından okunmuyor — birileri anahtarı';
    raise notice '0055:    çevirdiğini sanıp çevirmemiş olabilir. Siliniyor.';
    delete from platform_flags
     where key not in ('send_enabled','outreach_engine_enabled',
                       'call_engine_enabled','lead_search_enabled');
  end if;
end $$;

alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;
alter table platform_flags add constraint platform_flags_bilinen_anahtar
  check (key in ('send_enabled','outreach_engine_enabled',
                 'call_engine_enabled','lead_search_enabled'));

comment on constraint platform_flags_bilinen_anahtar on platform_flags is
  '0055: yeni bir anahtar EKLEMEK, onu OKUYAN kodu yazmayı zorunlu kılar.
   Kısıt olmadan yazım hatası sessizce kabul ediliyordu ve kill switch
   çalışmıyordu — uyum_testleri T4 bunu yakaladı.';

-- Varsayılan satırlar dursun (fail-closed davranışı bozmadan)
insert into platform_flags (key, value, reason) values
  ('send_enabled',            'true'::jsonb,  'varsayılan açık'),
  ('outreach_engine_enabled', 'false'::jsonb, 'motor canlıya alınana kadar kapalı'),
  ('call_engine_enabled',     'false'::jsonb, 'telefon yolu hukuk incelemesi bekliyor'),
  ('lead_search_enabled',     'true'::jsonb,  'varsayılan açık')
on conflict (key) do nothing;


-- ---------------------------------------------------------------------------
-- 2) recla_kill_switch — tek çağrı, anahtar adı ezberlemek yok
-- ---------------------------------------------------------------------------
create or replace function recla_kill_switch(p_acik boolean, p_sebep text)
returns table (anahtar text, onceki jsonb, simdiki jsonb)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare r record;
begin
  if p_sebep is null or btrim(p_sebep) = '' then
    raise exception 'kill switch çevirmek için SEBEP zorunlu — kim, neden, ne zaman'
      using errcode = 'raise_exception';
  end if;

  for r in
    update platform_flags f
       set value = to_jsonb(p_acik), reason = p_sebep, updated_at = now()
     where f.key in ('send_enabled','outreach_engine_enabled','call_engine_enabled')
    returning f.key,
              (select value from platform_flags o where o.key = f.key) as eski,
              f.value as yeni
  loop
    anahtar := r.key; onceki := r.eski; simdiki := r.yeni;
    return next;
  end loop;

  -- kontrol 3: her eylemi logla (owner_id yok — platform seviyesi)
  perform log_event(
    null, 'platform.kill_switch',
    null,
    jsonb_build_object('acik', p_acik, 'sebep', p_sebep),
    'owner',
    case when p_acik then 'info' else 'critical' end);
end $$;

comment on function recla_kill_switch(boolean, text) is
  '0055: TÜM gönderim yollarını tek çağrıyla açar/kapatır.
     select * from recla_kill_switch(false, ''şikayet geldi — 2026-08-02 Yusuf'');
   Sebep ZORUNLU. Her çevirme events''e yazılır. §13.3 kontrol 6.';

revoke all on function recla_kill_switch(boolean, text) from public, anon, authenticated;
grant execute on function recla_kill_switch(boolean, text) to service_role;


-- ---------------------------------------------------------------------------
-- 3) recla_kill_switch_durum — "şu an gönderim açık mı?"
-- ---------------------------------------------------------------------------
create or replace function recla_kill_switch_durum()
returns table (anahtar text, acik boolean, sebep text, guncellendi timestamptz)
language sql stable
set search_path = public, pg_catalog
as $$
  select key, (value = 'true'::jsonb), reason, updated_at
    from platform_flags order by key;
$$;

comment on function recla_kill_switch_durum() is
  '0055: tek bakışta "gönderim açık mı" cevabı. Panik anında aranacak fonksiyon.';


-- ---------------------------------------------------------------------------
-- 4) DOĞRULAMA — anahtar GERÇEKTEN kapatıyor mu?
-- ---------------------------------------------------------------------------
do $$
declare
  o uuid; r record;
  v_once boolean; v_sonra boolean;
  v_yazim_reddedildi boolean := false;
begin
  -- (a) yazım hatası reddediliyor mu?
  begin
    insert into platform_flags (key, value, reason)
    values ('sending_enabled', 'false'::jsonb, 'yazım hatası testi');
  exception when check_violation then
    v_yazim_reddedildi := true;
  end;
  if not v_yazim_reddedildi then
    raise exception '0055 DOĞRULAMA BAŞARISIZ — yanlış anahtar adı hâlâ kabul ediliyor';
  end if;

  -- (b) tam donanımlı bir owner kur, kapı AÇIK olsun
  insert into owners (business_name) values ('__0055_dogrulama__') returning id into o;
  insert into owner_compliance (owner_id, legal_name, mersis_no, address, contact_phone,
                                iys_brand_code, iys_verified_at, sender_domain, unsub_base_url)
  values (o, 'T A.Ş.', '0000000000000001', 'İstanbul', '+900000000000',
          'BRAND', now(), 'x.test', 'https://x.test/ret');
  insert into offers (
    owner_id, buyer_role, buyer_recipient_class, buyer_can_say_yes, buyer_can_say_no,
    buyer_controls_budget, pain_label, pain_cost_kind, pain_90d_cost_tl, pain_90d_source,
    outcome_metric, outcome_deadline_days, mechanism_steps, scope_included, scope_excluded,
    scope_duration_days, scope_revisions, operating_cost_tl, price_tl, proof_kind,
    fifteen_sec_text, fifteen_sec_passed_at, status, locked_at,
    fs_has_outcome, fs_has_mechanism, fs_has_difference, fs_has_next_step, fs_order_ok,
    fs_no_steps, fs_no_tool_names, fs_no_proof, fs_no_price, fs_standing, fs_no_notes,
    fs_mid_conversation, fs_no_filler, fs_neutral, fs_pressure_free_invite, fs_seconds)
  values (
    o, 'sahip', 'merchant', true, true, true, 'acı', 'money', 1000, 'beyan',
    'ölçüt', 30, array['a','b','c'], array['x'], array['y'], 30, 1, 1000, 5000, 'paid_pilot',
    'metin', now(), 'locked', now(),
    true,true,true,true,true,true,true,true,true,true,true,true,true,true,true, 12);

  update platform_flags set value = 'true'::jsonb where key = 'send_enabled';
  select allowed into v_once from send_allowed(o) limit 1;

  -- (c) anahtarı çevir
  perform recla_kill_switch(false, '__0055__ doğrulama');
  select allowed into v_sonra from send_allowed(o) limit 1;

  if not (v_once is true and v_sonra is false) then
    raise exception '0055 DOĞRULAMA BAŞARISIZ — anahtar kapatmadı (önce=% sonra=%)',
      v_once, v_sonra;
  end if;

  -- (d) geri aç ve temizle
  perform recla_kill_switch(true, '__0055__ doğrulama bitti');
  delete from owners where id = o;

  raise notice '0055 ✅ doğrulandı — yanlış anahtar reddediliyor, kill switch gerçekten kapatıyor.';
end $$;
