-- ============================================================================
-- 0100 — TEŞHİS KILL SWITCH + KOŞU MALİYET KAYDI · TASLAK (UYGULANMADI)
-- ============================================================================
-- Canlıya uygulanması kullanıcının "evet"ini ister (PR #147 gövdesi). Yalnız test veritabanında koşar
-- (supabase/tests/teshis_kill_switch_sinama.py).
--
-- NEDEN (Kaynak İzi, AI Automation, ham ASR birebir):
--   a0GjG6td (AI Graph Engineering; 30 Eyl yeni kimlik 01M3RZCYF6S3M3NRZT99AFYSCM) 02-ALTYAZI-ASR-SES.txt:5428-5431
--     "make sure you have a kill switch if for some reason uh it goes rogue or go south make sure you have a
--      kill switch available not available to everyone that's also a cyber security break yeah make sure it's
--      available to you and easy so make sure you have to log in to somewhere to press that kill switch"
--     → anahtar platform_flags'te; AÇMA yalnız girişli PCS yönetici (pcs_yonetici_mi, 0098); KAPATMA ayrıca
--       platform çapı recla_kill_switch(false, …) ile (kök anahtar, service_role).
--   aynı ders :5420-5427 "we are also logging everything for audit" · "make sure you audit everything"
--     → her çevirme ve her teşhis koşusu events'e (log_event, 0048).
--   lX9YlG3M (Loops For Agentic Systems; 30 Eyl yeni kimlik 01M3RZF8R7XQ1W065YDQMAMMQ9) ASR:394-399
--     "we are not talking about the cost per prompt we are talking about the cost per run" → koşu başı maliyet kaydı.
--   YV7bVCQO (Lead Finder · OpenAI API Paid) ASR:48 "for safety, I want you to set your daily limit temporarily
--     to 1 and run the workflow once." → teshis_enabled VARSAYILAN KAPALI: ilk canlı koşuyu kullanıcı açar.
--
-- KALIP: 0055 (bilinen anahtar kısıtı · fail-closed okuma · sebep zorunlu · her çevirme events'e).
-- ŞEMA: yeni tablo YOK. platform_flags'e bir anahtar, dört fonksiyon.
-- ============================================================================

-- ── 1 · bilinen anahtar listesine teshis_enabled ─────────────────────────────
alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;
alter table platform_flags add constraint platform_flags_bilinen_anahtar
  check (key in ('send_enabled','outreach_engine_enabled',
                 'call_engine_enabled','lead_search_enabled','teshis_enabled'));

-- Varsayılan KAPALI (YV7bVCQO:48): ilk canlı koşu bilinçli açılır. Var olan satıra dokunulmaz.
insert into platform_flags (key, value, reason) values
  ('teshis_enabled', 'false'::jsonb, '0100: ilk canlı koşu kapalı; PCS yönetici teshis_anahtari(true, sebep) ile açar')
on conflict (key) do nothing;

-- ── 2 · teshis_acik_mi — n8n teşhis akışı model çağrısından ÖNCE okur ────────
-- FAIL-CLOSED (0055 "sessizce çalışmayan kill switch, kill switch değildir"): satır yoksa / değer true
-- değilse KAPALI.
create or replace function teshis_acik_mi()
returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((select value = 'true'::jsonb from platform_flags where key = 'teshis_enabled'), false);
$$;
revoke all on function teshis_acik_mi() from public, anon, authenticated;
grant execute on function teshis_acik_mi() to service_role;

-- ── 3 · teshis_anahtari — yalnız GİRİŞLİ PCS yönetici (a0GjG6td:5429-5431) ───
create or replace function teshis_anahtari(p_acik boolean, p_sebep text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_once jsonb;
begin
  if not pcs_yonetici_mi() then
    raise exception 'teşhis anahtarı yalnız girişli PCS yöneticiye açık' using errcode = '42501';
  end if;
  if p_acik is null then
    raise exception 'teşhis anahtarı: açık/kapalı değeri zorunlu' using errcode = '22004';
  end if;
  if p_sebep is null or btrim(p_sebep) = '' then
    raise exception 'teşhis anahtarı çevirmek için SEBEP zorunlu — kim, neden, ne zaman' using errcode = '22023';
  end if;
  select value into v_once from platform_flags where key = 'teshis_enabled';
  insert into platform_flags (key, value, reason, updated_at)
       values ('teshis_enabled', to_jsonb(p_acik), p_sebep, now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason, updated_at = now();
  -- a0GjG6td:5420-5427 "logging everything for audit"
  perform log_event(null, 'platform.teshis_anahtari', null,
    jsonb_build_object('acik', p_acik, 'onceki', v_once, 'sebep', p_sebep, 'kullanici', auth.uid()),
    'owner', case when p_acik then 'info' else 'critical' end);
  return jsonb_build_object('anahtar', 'teshis_enabled', 'onceki', v_once, 'simdiki', to_jsonb(p_acik));
end $$;
revoke all on function teshis_anahtari(boolean, text) from public, anon;
grant execute on function teshis_anahtari(boolean, text) to authenticated, service_role;

-- ── 4 · recla_kill_switch: platform çapı KAPATMA teşhisi de durdurur ─────────
-- 0055 sürümü + teshis_enabled yalnız KAPATIRKEN (p_acik=false). Açma bilinçli ve ayrı: teshis_anahtari
-- (girişli PCS yönetici). Gövdenin geri kalanı 0055 ile aynı.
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
        or (not p_acik and f.key = 'teshis_enabled')
    returning f.key,
              (select value from platform_flags o where o.key = f.key) as eski,
              f.value as yeni
  loop
    anahtar := r.key; onceki := r.eski; simdiki := r.yeni;
    return next;
  end loop;

  perform log_event(
    null, 'platform.kill_switch',
    null,
    jsonb_build_object('acik', p_acik, 'sebep', p_sebep),
    'owner',
    case when p_acik then 'info' else 'critical' end);
end $$;
revoke all on function recla_kill_switch(boolean, text) from public, anon, authenticated;
grant execute on function recla_kill_switch(boolean, text) to service_role;

-- ── 5 · teshis_kosu_kaydet — koşu başı maliyet (lX9YlG3M:394-399 "cost per run") ──
-- n8n teşhis akışı her model koşusunun sonunda (başarı ya da hata) bir satır yazar: events.type 'teshis.kosu'.
-- Zorunlu alanlar: sonuc ('ok' | 'hata') · cagri (1-3) · usd (≥ 0) · jeton {girdi, onbellek_yazma,
-- onbellek_okuma, cikti}. Kişisel veri YOK (işletme adı/şehir/IP yazılmaz).
create or replace function teshis_kosu_kaydet(p_kosu jsonb)
returns bigint
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Her koşul coalesce'li: eksik alan NULL verir, NULL'lı "or" zinciri sessizce geçerdi (sınama 22 yakaladı).
  if p_kosu is null or coalesce(jsonb_typeof(p_kosu), '') <> 'object'
     or coalesce(p_kosu->>'sonuc', '') not in ('ok', 'hata')
     or coalesce(jsonb_typeof(p_kosu->'cagri'), '') <> 'number'
     or coalesce(jsonb_typeof(p_kosu->'usd'), '') <> 'number'
     or coalesce(jsonb_typeof(p_kosu->'jeton'), '') <> 'object' then
    raise exception 'teshis_kosu_kaydet: geçersiz koşu kaydı (sonuc · cagri 1-3 · usd ≥ 0 · jeton)' using errcode = '22023';
  end if;
  if (p_kosu->>'cagri')::numeric not between 1 and 3 or (p_kosu->>'usd')::numeric < 0 then
    raise exception 'teshis_kosu_kaydet: geçersiz koşu kaydı (sonuc · cagri 1-3 · usd ≥ 0 · jeton)' using errcode = '22023';
  end if;
  if p_kosu ?| array['isletme', 'sehir', 'site', 'ip', 'ip_hash'] then
    raise exception 'teshis_kosu_kaydet: kişisel alan yazılmaz' using errcode = '22023';
  end if;
  return log_event(null, 'teshis.kosu', null, p_kosu, 'system',
                   case when p_kosu->>'sonuc' = 'ok' then 'info' else 'warn' end);
end $$;
revoke all on function teshis_kosu_kaydet(jsonb) from public, anon, authenticated;
grant execute on function teshis_kosu_kaydet(jsonb) to service_role;
