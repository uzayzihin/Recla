-- =============================================================================
-- 0100 · YAPAY ZEKÂ HARCAMA KAPISI — UYGULANMADI ('0100 evet' bekler)
-- =============================================================================
-- G20 (6 Eki 2026, fiş 20261006-0212). Recla'nın parasını harcayan her yapay zekâ çağrısı
-- (claude-proxy Anthropic yolları + n8n Cron Follow-up) bu dosyadaki TEK veritabanı kapısından geçer:
--
--   ai_kosu_ac()       koşu açmadan önce, işlem kilidi altında: kill switch · yol başına günlük koşu
--                      tavanı · işletme günlük $ · platform günlük $ · istek başı en kötü $ → izin/ret.
--                      İzinde 'ai.kosu', retde 'ai.ret' satırı events'e yazılır (ikisi de denetim izi).
--   ai_istek_kaydet()  her model isteğinden SONRA: usage + resmi fiyatla $ + süre → 'ai.istek'.
--   ai_harcama_ozet()  bugünkü durum (düğme ekranı ve ölçüm için).
--   recla_ai_kill_switch() · recla_ai_kosu_tavani()  yalnız service_role; claude-proxy /admin/ai-kill
--                      ucu bunları YALNIZ girişli yönetici hesabıyla çağırır.
--
-- KAYNAK İZİ (ham ders satırı):
--   a0GjG6td AI Graph Engineering 02-ALTYAZI-ASR-SES.txt:5428-5431 "make sure you have boundaries hard
--     limits and make sure you audit everything … make sure you have a kill switch … not available to
--     everyone … make sure it's available to you … you have to log in to somewhere to press that kill switch"
--   a0GjG6td :5358-5360 "check how many tokens you still have in your account how much money you still
--     have meaning can i still create this or not" → koşudan ÖNCE harcanan ölçülür.
--   lX9YlG3M Loops For Agentic Systems ASR:226-227 "how many tokens will i allow this system to use how much
--     money do i have available in my api key" → platform günlük $ tavanı.
--   lX9YlG3M :395 "we are not talking about the cost per prompt we are talking about the cost per run"
--     → koşu (ai.kosu) ve onun istekleri (ai.istek, kosu_id ile) ayrı satır; koşu maliyeti = istek toplamı.
--   YV7bVCQO OpenAI API (Paid) ASR:48 "for safety, I want you to set your daily limit temporarily to 1 and
--     run the workflow once." → ai_gunluk_kosu_tavani başlangıç değeri 1 (yol başına).
--   HGrVMaJI Multiple Models Part 2 ASR:9 "Now your daily limit is controlled from one place."
--     → $ değerleri claude-proxy model-rol.js'te, canlı düğmeler platform_flags'te; başka kopya yok.
--
-- FAIL-CLOSED: bayrak satırı yoksa, değeri 'true' değilse, tavan sayı değilse → ret. Bu göç uygulanmadan
-- claude-proxy dağıtılırsa ai_kosu_ac bulunamaz → Recla parasıyla tek yapay zekâ çağrısı gitmez (bilerek).
--
-- ŞEMA: yeni tablo YOK. events (0001 + 0048 ekle-yalnız) ve platform_flags (0048 + 0055 bilinen anahtar
-- kısıtı) kullanılır; kısıta iki anahtar eklenir.
--
-- SINAMA: supabase/tests/ai_harcama_sinama.py (yerel PG16, kırmızı örnekler dahil).
-- GERİ ALMA:
--   drop function if exists ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric);
--   drop function if exists ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int);
--   drop function if exists ai_harcama_ozet(uuid);
--   drop function if exists recla_ai_kill_switch(boolean, text, text);
--   drop function if exists recla_ai_kosu_tavani(int, text, text);
--   delete from platform_flags where key in ('ai_harcama_enabled','ai_gunluk_kosu_tavani');
--   (kısıtı 0055 hâline döndür)
-- =============================================================================

-- ── 1 · platform_flags: iki yeni bilinen anahtar ─────────────────────────────
alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;
alter table platform_flags add constraint platform_flags_bilinen_anahtar
  check (key in ('send_enabled','outreach_engine_enabled',
                 'call_engine_enabled','lead_search_enabled',
                 'ai_harcama_enabled','ai_gunluk_kosu_tavani'));

insert into platform_flags (key, value, reason) values
  ('ai_harcama_enabled',    'true'::jsonb,
   '0100: Recla parasıyla yapay zekâ çağrısı açık. Kapat: /admin/ai-kill (girişli yönetici) · a0GjG6td :5428-5431'),
  ('ai_gunluk_kosu_tavani', '1'::jsonb,
   '0100: ilk canlı koşu, yol başına günde 1 (YV7bVCQO ASR:48 "temporarily to 1 and run the workflow once"); ölçtükten sonra /admin/ai-kill ile yükselt')
on conflict (key) do nothing;

create index if not exists events_ai_harcama_idx on events (type, created_at desc)
  where type in ('ai.kosu', 'ai.istek');


-- ── 2 · gün başı (İstanbul 00:00, UTC+3 sabit) ───────────────────────────────
-- vapi-web defteriyle aynı gün tanımı (akislar.py trGunBasi): sayaç her gece 00:00 TR'de sıfırlanır.
create or replace function ai_gun_basi(p_simdi timestamptz default now())
returns timestamptz
language sql stable
set search_path = public, pg_catalog
as $$
  select (date_trunc('day', p_simdi at time zone 'Europe/Istanbul')) at time zone 'Europe/Istanbul';
$$;


-- ── 3 · ai_kosu_ac — koşudan ÖNCE tek karar ─────────────────────────────────
create or replace function ai_kosu_ac(
  p_owner_id            uuid,
  p_yol                 text,
  p_saglayici           text,
  p_model               text,
  p_max_tokens          int,
  p_isletme_tavan_usd   numeric,
  p_platform_tavan_usd  numeric,
  p_istek_en_kotu_usd   numeric
)
returns table (
  izin               boolean,
  sebep              text,
  kosu_id            bigint,
  yol_bugun          int,
  kosu_tavani        int,
  isletme_harcanan   numeric,
  platform_harcanan  numeric
)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_acik    jsonb;
  v_tavan_j jsonb;
  v_tavan   int;
  v_basi    timestamptz := ai_gun_basi();
  v_sebep   text;
  v_istek_tavan numeric := 0.65;  -- model-rol.js ISTEK_TAVAN_USD ile aynı (test/ai-harcama-kapisi.test.mjs kilitler)
begin
  -- Eşzamanlı iki koşu aynı sayıyı OKUYAMAZ (vapi-web defter deseni, 0048 events ekle-yalnız).
  perform pg_advisory_xact_lock(hashtext('recla:ai-kosu'));

  select value into v_acik    from platform_flags where key = 'ai_harcama_enabled';
  select value into v_tavan_j from platform_flags where key = 'ai_gunluk_kosu_tavani';
  v_tavan := case when jsonb_typeof(v_tavan_j) = 'number' then greatest(0, (v_tavan_j #>> '{}')::numeric)::int else 0 end;

  select count(*)::int into yol_bugun
    from events e where e.type = 'ai.kosu' and e.created_at >= v_basi and e.payload->>'yol' = p_yol;
  select coalesce(sum((e.payload->>'cost_usd')::numeric), 0) into platform_harcanan
    from events e where e.type = 'ai.istek' and e.created_at >= v_basi;
  select coalesce(sum((e.payload->>'cost_usd')::numeric), 0) into isletme_harcanan
    from events e where e.type = 'ai.istek' and e.created_at >= v_basi and e.owner_id is not distinct from p_owner_id;
  kosu_tavani := v_tavan;

  v_sebep := case
    when coalesce(v_acik, 'false'::jsonb) <> 'true'::jsonb                         then 'ai_kill_switch'
    when p_yol is null or btrim(p_yol) = ''                                          then 'yol_yok'
    when p_max_tokens is null or p_max_tokens <= 0                                   then 'max_tokens_yok'
    when p_istek_en_kotu_usd is null or p_istek_en_kotu_usd > v_istek_tavan          then 'istek_tavani'
    when p_isletme_tavan_usd is null or p_platform_tavan_usd is null                 then 'tavan_yok'
    when yol_bugun >= v_tavan                                                        then 'gunluk_kosu_tavani'
    when platform_harcanan >= p_platform_tavan_usd                                   then 'platform_gunluk_tavan'
    when isletme_harcanan >= p_isletme_tavan_usd                                     then 'isletme_gunluk_tavan'
  end;

  if v_sebep is null then
    izin := true; sebep := null;
    kosu_id := log_event(p_owner_id, 'ai.kosu', null,
      jsonb_build_object('yol', p_yol, 'saglayici', p_saglayici, 'model', p_model, 'max_tokens', p_max_tokens,
                         'istek_en_kotu_usd', p_istek_en_kotu_usd, 'yol_bugun_once', yol_bugun, 'kosu_tavani', v_tavan,
                         'isletme_harcanan', isletme_harcanan, 'platform_harcanan', platform_harcanan),
      'system', 'info');
  else
    izin := false; sebep := v_sebep; kosu_id := null;
    perform log_event(p_owner_id, 'ai.ret', null,
      jsonb_build_object('yol', p_yol, 'saglayici', p_saglayici, 'model', p_model, 'sebep', v_sebep,
                         'yol_bugun', yol_bugun, 'kosu_tavani', v_tavan,
                         'isletme_harcanan', isletme_harcanan, 'isletme_tavan_usd', p_isletme_tavan_usd,
                         'platform_harcanan', platform_harcanan, 'platform_tavan_usd', p_platform_tavan_usd),
      'system', 'warn');
  end if;
  return next;
end $$;

comment on function ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric) is
  '0100: Recla parasıyla yapay zekâ koşusu açmadan önce TEK karar (kill switch · yol başı günlük koşu · '
  'platform/işletme günlük $ · istek başı en kötü $). İzin → ai.kosu, ret → ai.ret. Fail-closed.';


-- ── 4 · ai_istek_kaydet — her istekten SONRA maliyet ────────────────────────
create or replace function ai_istek_kaydet(
  p_kosu_id   bigint,
  p_owner_id  uuid,
  p_yol       text,
  p_model     text,
  p_usage     jsonb,
  p_cost_usd  numeric,
  p_sonuc     text,
  p_sure_ms   int
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_kosu_id is null or not exists (select 1 from events where id = p_kosu_id and type = 'ai.kosu') then
    raise exception 'ai_istek_kaydet: açık koşu yok (kosu_id %)', p_kosu_id using errcode = 'raise_exception';
  end if;
  return log_event(p_owner_id, 'ai.istek', null,
    jsonb_build_object('kosu_id', p_kosu_id, 'yol', p_yol, 'model', p_model,
                       'usage', coalesce(p_usage, '{}'::jsonb), 'cost_usd', coalesce(p_cost_usd, 0),
                       'sonuc', coalesce(p_sonuc, 'bilinmiyor'), 'sure_ms', p_sure_ms),
    'system', case when p_sonuc = 'tamam' then 'info' else 'warn' end);
end $$;


-- ── 5 · ai_harcama_ozet — bugünkü durum ─────────────────────────────────────
create or replace function ai_harcama_ozet(p_owner_id uuid default null)
returns table (
  acik               boolean,
  kosu_tavani        jsonb,
  bugun_kosu         int,
  bugun_ret          int,
  platform_harcanan  numeric,
  isletme_harcanan   numeric,
  gun_basi           timestamptz
)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((select value from platform_flags where key = 'ai_harcama_enabled'), 'false'::jsonb) = 'true'::jsonb,
         (select value from platform_flags where key = 'ai_gunluk_kosu_tavani'),
         (select count(*)::int from events where type = 'ai.kosu' and created_at >= ai_gun_basi()),
         (select count(*)::int from events where type = 'ai.ret'  and created_at >= ai_gun_basi()),
         (select coalesce(sum((payload->>'cost_usd')::numeric), 0) from events
           where type = 'ai.istek' and created_at >= ai_gun_basi()),
         case when p_owner_id is null then null else
           (select coalesce(sum((payload->>'cost_usd')::numeric), 0) from events
             where type = 'ai.istek' and created_at >= ai_gun_basi() and owner_id = p_owner_id) end,
         ai_gun_basi();
$$;


-- ── 6 · düğmeler (yalnız service_role; çağıran: claude-proxy /admin/ai-kill, girişli yönetici) ──
create or replace function recla_ai_kill_switch(p_acik boolean, p_sebep text, p_kim text)
returns table (onceki jsonb, simdiki jsonb)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_acik is null then raise exception 'ai kill switch: açık/kapalı zorunlu' using errcode = 'raise_exception'; end if;
  if p_sebep is null or btrim(p_sebep) = '' or p_kim is null or btrim(p_kim) = '' then
    raise exception 'ai kill switch çevirmek için SEBEP ve KİM zorunlu' using errcode = 'raise_exception';
  end if;
  select value into onceki from platform_flags where key = 'ai_harcama_enabled';
  insert into platform_flags (key, value, reason, updated_at)
       values ('ai_harcama_enabled', to_jsonb(p_acik), p_sebep || ' · ' || p_kim, now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason, updated_at = now();
  simdiki := to_jsonb(p_acik);
  perform log_event(null, 'platform.ai_kill_switch', null,
    jsonb_build_object('acik', p_acik, 'sebep', p_sebep, 'kim', p_kim, 'onceki', onceki),
    'owner', case when p_acik then 'info' else 'critical' end);
  return next;
end $$;

create or replace function recla_ai_kosu_tavani(p_tavan int, p_sebep text, p_kim text)
returns table (onceki jsonb, simdiki jsonb)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_tavan is null or p_tavan < 0 then raise exception 'koşu tavanı 0 ya da pozitif tam sayı' using errcode = 'raise_exception'; end if;
  if p_sebep is null or btrim(p_sebep) = '' or p_kim is null or btrim(p_kim) = '' then
    raise exception 'koşu tavanı değiştirmek için SEBEP ve KİM zorunlu' using errcode = 'raise_exception';
  end if;
  select value into onceki from platform_flags where key = 'ai_gunluk_kosu_tavani';
  insert into platform_flags (key, value, reason, updated_at)
       values ('ai_gunluk_kosu_tavani', to_jsonb(p_tavan), p_sebep || ' · ' || p_kim, now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason, updated_at = now();
  simdiki := to_jsonb(p_tavan);
  perform log_event(null, 'platform.ai_kosu_tavani', null,
    jsonb_build_object('tavan', p_tavan, 'sebep', p_sebep, 'kim', p_kim, 'onceki', onceki), 'owner', 'warn');
  return next;
end $$;


-- ── 7 · yetkiler: kiracı ve anonim hiçbirine dokunamaz ───────────────────────
revoke all on function ai_gun_basi(timestamptz)                                              from public, anon, authenticated;
revoke all on function ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric)     from public, anon, authenticated;
revoke all on function ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int)   from public, anon, authenticated;
revoke all on function ai_harcama_ozet(uuid)                                                  from public, anon, authenticated;
revoke all on function recla_ai_kill_switch(boolean, text, text)                              from public, anon, authenticated;
revoke all on function recla_ai_kosu_tavani(int, text, text)                                  from public, anon, authenticated;
grant execute on function ai_gun_basi(timestamptz)                                            to service_role;
grant execute on function ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric)  to service_role;
grant execute on function ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int) to service_role;
grant execute on function ai_harcama_ozet(uuid)                                               to service_role;
grant execute on function recla_ai_kill_switch(boolean, text, text)                           to service_role;
grant execute on function recla_ai_kosu_tavani(int, text, text)                               to service_role;

do $$ begin raise notice '0100 ✅ ai harcama kapısı (kill switch · koşu tavanı · $ tavanı · koşu kaydı) kuruldu'; end $$;
