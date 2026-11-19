-- =============================================================================
-- 0102 · YAPAY ZEKÂ HARCAMA KAPISI — UYGULANMADI ('0102 evet' bekler)
-- =============================================================================
-- G20 (6 Eki 2026, fiş 20261006-0212). Recla'nın parasını harcayan her yapay zekâ çağrısı
-- (claude-proxy Anthropic yolları + n8n Cron Follow-up) bu dosyadaki TEK veritabanı kapısından geçer:
--
--   ai_kosu_ac()       koşu açmadan önce, işlem kilidi altında: kill switch · yol başına günlük koşu
--                      tavanı · işletme günlük $ · platform günlük $ · istek başı en kötü $ → izin/ret.
--                      İzinde 'ai.kosu', retde 'ai.ret' satırı events'e yazılır (ikisi de denetim izi).
--   ai_istek_kaydet()  her model isteğinden SONRA: YALNIZ izin listesi (usd · jeton · çağrı · süre · sonuç +
--                      kosu_id · yol · model); kişisel alan 0 → 'ai.istek'.
--   ai_harcama_ozet()  bugünkü durum (düğme ekranı ve ölçüm için).
--   ai_harcama_anahtari() · ai_kosu_tavani_ayarla()  #147 teshis_anahtari deseni: yalnız girişli PCS yönetici
--                      (pcs_yonetici_mi, 0098) VE iki aşamalı doğrulanmış oturum (auth.jwt()->>'aal' = 'aal2').
--   recla_kill_switch() platform çapı KAPATMA (0055 + #147 0100 sürümünün üst kümesi): ai_harcama_enabled de
--                      kapanır → TEK panik düğmesi; açma bilinçli ve ayrı.
--
-- NUMARA: 0099 = #149 · 0100 = #147 (teshis_enabled · teshis_anahtari) · 0101 = D2 · bu 0102 (şef 6 Eki).
-- SIRA ŞART: 0100 ÖNCE, sonra 0102. Ters sıra (0102 → 0100) kırılır, denetçi #151 ✗2 ölçtü: 0100:30 kısıtı
-- işlem dışında siler, 0100:31-33 beş anahtarlı kısıtı AI satırları yüzünden kuramaz → kısıt silinmiş kalır; 0100
-- ayrıca recla_kill_switch'i AI'sız sürümüyle ezer. 0100'ün dosyası #147'nin, değiştirilmez → bu göç BAŞTA 0100'ü
-- arar (teshis_acik_mi), yoksa HİÇBİR ŞEYE DOKUNMADAN açık hatayla durur. 0100 → 0102 sırasında kısıt listesi
-- 0100'ünkinin üst kümesi, recla_kill_switch #147 sürümünün üst kümesi.
--
-- KAYNAK İZİ (ham ders satırı):
--   a0GjG6td AI Graph Engineering 02-ALTYAZI-ASR-SES.txt:5427-5432 "make sure you have boundaries hard
--     limits and make sure you audit everything … make sure you have a kill switch … not available to
--     everyone … make sure it's available to you … you have to log in to somewhere to press that kill switch
--     and that login must also have 2fa or mfa" → pcs_yonetici_mi() + aal2.
--   a0GjG6td :5359-5360 "check how many tokens you still have in your account how much money you still
--     have meaning can i still create this or not" → koşudan ÖNCE harcanan ölçülür.
--   lX9YlG3M Loops For Agentic Systems ASR:226-227 "how many tokens will i allow this system to use how much
--     money do i have available in my api key" → platform günlük $ tavanı.
--   lX9YlG3M :394-395 "we are not talking about about the cost per prompt we are talking about the cost per run"
--     → koşu (ai.kosu) ve onun istekleri (ai.istek, kosu_id ile) ayrı satır; koşu maliyeti = istek toplamı.
--   YV7bVCQO OpenAI API (Paid) ASR:48 "for safety, I want you to set your daily limit temporarily to 1 and
--     run the workflow once." → ai_gunluk_kosu_tavani başlangıç değeri 1 (yol başına).
--   HGrVMaJI Multiple Models Part 2 ASR:9 "Now your daily limit is controlled from one place."
--     → $ değerleri claude-proxy model-rol.js'te, canlı düğmeler platform_flags'te; başka kopya yok.
--
-- FAIL-CLOSED: bayrak satırı yoksa, değeri 'true' değilse, tavan sayı değilse → ret. Bu göç uygulanmadan
-- claude-proxy dağıtılırsa ai_kosu_ac bulunamaz → Recla parasıyla tek yapay zekâ çağrısı gitmez (bilerek).
--
-- ŞEMA: tek yeni tablo isletme_ai_tavani (işletme başı Gemini tavanı, §4c; şef kararı 6 Eki). events (0001 + 0048 ekle-yalnız) ve platform_flags (0048 + 0055 bilinen anahtar
-- kısıtı) kullanılır; kısıta iki anahtar eklenir.
--
-- SINAMA: supabase/tests/ai_harcama_sinama.py (yerel PG16, kırmızı örnekler dahil).
-- GERİ ALMA:
--   drop function if exists ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric);
--   drop function if exists ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int);
--   drop function if exists ai_harcama_ozet(uuid);
--   drop function if exists ai_yol_model_gecerli(text, text);
--   drop function if exists ai_yol_bilinen(text);
--   drop function if exists ai_isletme_kosu_kaydet(uuid, text, text, jsonb, text, int);
--   drop function if exists ai_isletme_kosu_izin(uuid, text, int, bigint);
--   drop function if exists isletme_gemini_tavani_ayarla(uuid, int, bigint);
--   drop table if exists isletme_ai_tavani;
--   drop function if exists ai_harcama_anahtari(boolean, text);
--   drop function if exists ai_kosu_tavani_ayarla(int, text);
--   delete from platform_flags where key in ('ai_harcama_enabled','ai_gunluk_kosu_tavani');
--   (kısıtı ve recla_kill_switch'i önceki göçün hâline döndür: #147 uygulandıysa 0100, değilse 0055)
-- =============================================================================

-- ── 0 · sıra koruması: 0100 (#147) uygulanmamışsa dur ──────────────────────
do $$
begin
  if to_regprocedure('public.teshis_acik_mi()') is null then
    raise exception '0102 durdu: önce 0100 (#147 teşhis kill switch) uygulanmalı. Dağıtım sırası 0100 → 0102; ters sırada 0100 kısıt ihlaliyle düşer ve platform_flags kısıtını silinmiş bırakır. Bu göç hiçbir şeyi değiştirmedi.'
      using errcode = 'P0001';
  end if;
end $$;

-- ── 1 · platform_flags: iki yeni bilinen anahtar ─────────────────────────────
alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;
alter table platform_flags add constraint platform_flags_bilinen_anahtar
  check (key in ('send_enabled','outreach_engine_enabled',
                 'call_engine_enabled','lead_search_enabled','teshis_enabled',
                 'ai_harcama_enabled','ai_gunluk_kosu_tavani',
                 'icerik_enabled'));

insert into platform_flags (key, value, reason) values
  ('ai_harcama_enabled',    'true'::jsonb,
   '0102: Recla parasıyla yapay zekâ çağrısı açık. Kapat: ai_harcama_anahtari(false, sebep) (PCS yönetici + aal2) ya da recla_kill_switch(false, sebep) · a0GjG6td :5427-5432'),
  ('ai_gunluk_kosu_tavani', '1'::jsonb,
   '0102: ilk canlı koşu, yol başına günde 1 (YV7bVCQO ASR:48 "temporarily to 1 and run the workflow once"); ölçtükten sonra ai_kosu_tavani_ayarla(n, sebep) ile yükselt')
on conflict (key) do nothing;

create index if not exists events_ai_harcama_idx on events (type, created_at desc)
  where type in ('ai.kosu', 'ai.istek');


-- ── 1b · değer kanalı: kayda yalnız BİLİNEN yol ve fiyatı bilinen model girer ─────
-- Yol = claude-proxy + n8n'deki kod sabitleri (kapalı liste; biçim değil: 'AhmetYilmaz-0532…' biçime uyardı, denetçi
-- 2. tur ◐), model = model-rol.js FIYAT_TARIFE anahtarları. test/ai-harcama-kapisi.test.mjs iki listeyi koddan kilitler.
create or replace function ai_yol_bilinen(p_yol text)
returns boolean
language sql immutable
set search_path = public, pg_catalog
as $$
  select coalesce(p_yol = any (array['callClaude', 'chat', 'cron-followup', 'draft-reply', 'followup', 'gemini-ping', 'inbound-reply-draft', 'lead-tip',
                         'n8n-cron-followup', 'onboard', 'poll-inbound-draft', 'send-batch-taslak', 'wa-cmd']), false);
$$;

create or replace function ai_yol_model_gecerli(p_yol text, p_model text)
returns boolean
language sql immutable
set search_path = public, pg_catalog
as $$
  select ai_yol_bilinen(p_yol)
     and coalesce(p_model = any (array['claude-opus-5-5', 'claude-opus-5', 'claude-opus-4-8', 'claude-sonnet-5-5',
                                       'claude-sonnet-5', 'claude-sonnet-4-6', 'claude-haiku-4-5']), false);
$$;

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
  select coalesce(sum((e.payload->>'usd')::numeric), 0) into platform_harcanan
    from events e where e.type = 'ai.istek' and e.created_at >= v_basi;
  select coalesce(sum((e.payload->>'usd')::numeric), 0) into isletme_harcanan
    from events e where e.type = 'ai.istek' and e.created_at >= v_basi and e.owner_id is not distinct from p_owner_id;
  kosu_tavani := v_tavan;

  v_sebep := case
    when coalesce(v_acik, 'false'::jsonb) <> 'true'::jsonb                         then 'ai_kill_switch'
    when p_yol is null or btrim(p_yol) = ''                                          then 'yol_yok'
    when not ai_yol_model_gecerli(p_yol, p_model)                                    then 'yol_model_gecersiz'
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
  '0102: Recla parasıyla yapay zekâ koşusu açmadan önce TEK karar (kill switch · yol başı günlük koşu · '
  'platform/işletme günlük $ · istek başı en kötü $). İzin → ai.kosu, ret → ai.ret. Fail-closed.';


-- ── 4 · ai_istek_kaydet — her istekten SONRA maliyet, YALNIZ izin listesi ────
-- Kayıt alanları: kosu_id · yol · model · usd · jeton {girdi, onbellek_yazma, onbellek_okuma, cikti} · cagri (1)
-- · sure_ms · sonuc ('tamam' | 'hata' | 'yarida'). Model cevabı, istem, işletme/lead adı, IP YAZILMAZ: jeton
-- nesnesi yalnız dört sayısal alandan yeniden kurulur, gelen başka anahtar düşer (#147 teshis_kosu_kaydet deseni).
create or replace function ai_istek_kaydet(
  p_kosu_id   bigint,
  p_owner_id  uuid,
  p_yol       text,
  p_model     text,
  p_jeton     jsonb,
  p_usd       numeric,
  p_sonuc     text,
  p_sure_ms   int
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_jeton jsonb := '{}'::jsonb; k text;
begin
  if p_kosu_id is null or not exists (select 1 from events where id = p_kosu_id and type = 'ai.kosu') then
    raise exception 'ai_istek_kaydet: açık koşu yok (kosu_id %)', p_kosu_id using errcode = 'raise_exception';
  end if;
  -- Değer tavanları (#147 teshis_kosu_kaydet deseni; değerler bu yolların ölçüsüne göre [TÜRETİLDİ]):
  --   usd ≤ 2 ve en çok 6 ondalık (model-rol.js maliyetUsd 5 basamağa yuvarlar; uzun ondalık sayı taşıyamaz) · sure_ms ≤ 600.000 (/chat akışı 8 dk'da kesilir) ·
  --   her jeton ≤ 1.000.000 · yol/model biçimi bilinen. Dışındaki değer kişisel veri taşıyabilir → RET.
  if p_usd is null or p_usd < 0 or p_usd > 2 or p_usd <> round(p_usd, 6) or coalesce(p_sonuc, '') not in ('tamam', 'hata', 'yarida')
     or coalesce(p_sure_ms, 0) not between 0 and 600000 or not ai_yol_model_gecerli(p_yol, p_model) then
    raise exception 'ai_istek_kaydet: geçersiz kayıt (usd 0-2, ≤ 6 ondalık · sure_ms 0-600000 · sonuc tamam/hata/yarida · bilinen yol/model)' using errcode = '22023';
  end if;
  foreach k in array array['girdi', 'onbellek_yazma', 'onbellek_okuma', 'cikti'] loop
    if jsonb_typeof(p_jeton -> k) = 'number' then
      if (p_jeton ->> k)::numeric not between 0 and 1000000 then
        raise exception 'ai_istek_kaydet: geçersiz kayıt (jeton % 0-1000000)', k using errcode = '22023';
      end if;
      v_jeton := v_jeton || jsonb_build_object(k, (p_jeton ->> k)::numeric::bigint);
    end if;
  end loop;
  return log_event(p_owner_id, 'ai.istek', null,
    jsonb_build_object('kosu_id', p_kosu_id, 'yol', p_yol, 'model', p_model,
                       'usd', p_usd, 'jeton', v_jeton, 'cagri', 1, 'sure_ms', greatest(0, coalesce(p_sure_ms, 0)),
                       'sonuc', p_sonuc),
    'system', case when p_sonuc = 'tamam' then 'info' else 'warn' end);
end $$;


-- ── 4b · ai_isletme_kosu_kaydet — işletmenin KENDİ anahtarıyla Gemini koşusu (usd 0) ──────────────────
-- a0GjG6td ASR:5428 "make sure you audit everything you do regardless of what you're doing": para işletmenin olsa da
-- her yapay zekâ koşusu denetim izine girer. Recla maliyeti 0 → usd 0; jeton · çağrı · süre · sonuç ölçülür.
-- Tavan ve koşu sayacı DIŞINDA (ai.istek değil, 'ai.isletme_kosu'): Recla'nın $ tavanını ve yol koşu tavanını yemez.
-- Aynı izin listesi ve değer tavanları; model yalnız claude-proxy GEMINI_MODEL_FAST/PRO (test kilitler).
create or replace function ai_isletme_kosu_kaydet(
  p_owner_id  uuid,
  p_yol       text,
  p_model     text,
  p_jeton     jsonb,
  p_sonuc     text,
  p_sure_ms   int
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_jeton jsonb := '{}'::jsonb; k text;
begin
  if not ai_yol_bilinen(p_yol)
     or not coalesce(p_model = any (array['gemini-2.5-flash-lite', 'gemini-2.5-flash']), false)
     or coalesce(p_sonuc, '') not in ('tamam', 'hata', 'yarida')
     or coalesce(p_sure_ms, 0) not between 0 and 600000 then
    raise exception 'ai_isletme_kosu_kaydet: geçersiz kayıt (bilinen yol/model · sonuc tamam/hata/yarida · sure_ms 0-600000)' using errcode = '22023';
  end if;
  foreach k in array array['girdi', 'onbellek_yazma', 'onbellek_okuma', 'cikti'] loop
    if jsonb_typeof(p_jeton -> k) = 'number' then
      if (p_jeton ->> k)::numeric not between 0 and 1000000 then
        raise exception 'ai_isletme_kosu_kaydet: geçersiz kayıt (jeton % 0-1000000)', k using errcode = '22023';
      end if;
      v_jeton := v_jeton || jsonb_build_object(k, (p_jeton ->> k)::numeric::bigint);
    end if;
  end loop;
  return log_event(p_owner_id, 'ai.isletme_kosu', null,
    jsonb_build_object('yol', p_yol, 'model', p_model, 'saglayici', 'gemini', 'anahtar', 'isletme', 'usd', 0,
                       'jeton', v_jeton, 'cagri', 1, 'sure_ms', greatest(0, coalesce(p_sure_ms, 0)), 'sonuc', p_sonuc),
    'system', case when p_sonuc = 'tamam' then 'info' else 'warn' end);
end $$;


-- ── 4c · işletme anahtarıyla Gemini: İŞLETME BAŞI günlük tavan (şef kararı 6 Eki) ─────────────────
-- a0GjG6td ASR:5427-5428 "make sure you have boundaries hard limits" (her ajan) · lX9YlG3M ASR:226-227 "how much money do i
-- have available in my api key" → sınır anahtarın sahibine bağlı: Recla tavanından AYRI, yalnız o işletmenin kendi
-- kullanımını sayar ('ai.isletme_kosu'). Varsayılan değer claude-proxy model-rol.js ISLETME_GEMINI_GUNLUK_VARSAYILAN
-- (yer tutucu); işletmeye özel değeri YALNIZ o işletmenin patronu yazar (isletme_gemini_tavani_ayarla). Kendi parası:
-- aal2 şartı yok, çalışan/başka işletme/anonim yazamaz.
create table if not exists isletme_ai_tavani (
  owner_id             uuid primary key references owners (id) on delete cascade,
  gemini_gunluk_cagri  int    not null check (gemini_gunluk_cagri between 0 and 100000),
  gemini_gunluk_jeton  bigint not null check (gemini_gunluk_jeton between 0 and 100000000),
  updated_by           uuid,
  updated_at           timestamptz not null default now()
);
alter table isletme_ai_tavani enable row level security;
drop policy if exists isletme_ai_tavani_uye_okur on isletme_ai_tavani;
create policy isletme_ai_tavani_uye_okur on isletme_ai_tavani
  for select using (owner_id in (select uye_isletme_idleri()));
revoke all on isletme_ai_tavani from public, anon, authenticated;
grant select on isletme_ai_tavani to authenticated;
grant all on isletme_ai_tavani to service_role;

create or replace function isletme_gemini_tavani_ayarla(p_owner_id uuid, p_gunluk_cagri int, p_gunluk_jeton bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_once jsonb;
begin
  if p_owner_id is null or isletme_rolu(p_owner_id) is distinct from 'patron' then
    raise exception 'işletme Gemini tavanını yalnız o işletmenin patronu değiştirir' using errcode = '42501';
  end if;
  if p_gunluk_cagri is null or p_gunluk_cagri not between 0 and 100000
     or p_gunluk_jeton is null or p_gunluk_jeton not between 0 and 100000000 then
    raise exception 'işletme Gemini tavanı: günlük çağrı 0-100000 · günlük jeton 0-100000000' using errcode = '22023';
  end if;
  select to_jsonb(t) - 'owner_id' into v_once from isletme_ai_tavani t where t.owner_id = p_owner_id;
  insert into isletme_ai_tavani (owner_id, gemini_gunluk_cagri, gemini_gunluk_jeton, updated_by, updated_at)
       values (p_owner_id, p_gunluk_cagri, p_gunluk_jeton, auth.uid(), now())
  on conflict (owner_id) do update set gemini_gunluk_cagri = excluded.gemini_gunluk_cagri,
         gemini_gunluk_jeton = excluded.gemini_gunluk_jeton, updated_by = excluded.updated_by, updated_at = now();
  perform log_event(p_owner_id, 'isletme.gemini_tavani', null,
    jsonb_build_object('cagri', p_gunluk_cagri, 'jeton', p_gunluk_jeton, 'onceki', v_once, 'kullanici', auth.uid()), 'owner', 'warn');
  return jsonb_build_object('gemini_gunluk_cagri', p_gunluk_cagri, 'gemini_gunluk_jeton', p_gunluk_jeton, 'onceki', v_once);
end $$;

-- Gemini isteğinden ÖNCE (claude-proxy geminiTavanIzin): işletmenin bugünkü ai.isletme_kosu çağrı ve jeton toplamı
-- tavanın altında mı. Tavan = işletmeye özel satır, yoksa çağıranın verdiği varsayılan; ikisi de yoksa 0 → RET
-- (fail-closed). Ret 'ai.isletme_ret' (denetim izi). İşletme kimliği yoksa RET.
create or replace function ai_isletme_kosu_izin(p_owner_id uuid, p_yol text, p_varsayilan_cagri int, p_varsayilan_jeton bigint)
returns table (izin boolean, sebep text, bugun_cagri int, bugun_jeton bigint, tavan_cagri int, tavan_jeton bigint)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_sebep text;
begin
  select coalesce(t.gemini_gunluk_cagri, greatest(coalesce(p_varsayilan_cagri, 0), 0)),
         coalesce(t.gemini_gunluk_jeton, greatest(coalesce(p_varsayilan_jeton, 0), 0))
    into tavan_cagri, tavan_jeton
    from (select 1) x left join isletme_ai_tavani t on t.owner_id = p_owner_id;
  select count(*)::int,
         coalesce(sum(coalesce((e.payload #>> '{jeton,girdi}')::bigint, 0) + coalesce((e.payload #>> '{jeton,onbellek_yazma}')::bigint, 0)
                    + coalesce((e.payload #>> '{jeton,onbellek_okuma}')::bigint, 0) + coalesce((e.payload #>> '{jeton,cikti}')::bigint, 0)), 0)
    into bugun_cagri, bugun_jeton
    from events e
   where e.type = 'ai.isletme_kosu' and e.owner_id = p_owner_id and e.created_at >= ai_gun_basi();
  v_sebep := case
    when p_owner_id is null                     then 'isletme_yok'
    when bugun_cagri >= tavan_cagri             then 'isletme_gemini_cagri_tavani'
    when bugun_jeton >= tavan_jeton             then 'isletme_gemini_jeton_tavani'
  end;
  izin := v_sebep is null; sebep := v_sebep;
  if not izin then
    perform log_event(p_owner_id, 'ai.isletme_ret', null,
      jsonb_build_object('yol', case when ai_yol_bilinen(p_yol) then p_yol end, 'sebep', v_sebep,
                         'bugun_cagri', bugun_cagri, 'bugun_jeton', bugun_jeton, 'tavan_cagri', tavan_cagri, 'tavan_jeton', tavan_jeton),
      'system', 'warn');
  end if;
  return next;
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
         (select coalesce(sum((payload->>'usd')::numeric), 0) from events
           where type = 'ai.istek' and created_at >= ai_gun_basi()),
         case when p_owner_id is null then null else
           (select coalesce(sum((payload->>'usd')::numeric), 0) from events
             where type = 'ai.istek' and created_at >= ai_gun_basi() and owner_id = p_owner_id) end,
         ai_gun_basi();
$$;


-- ── 6 · düğmeler · #147 teshis_anahtari deseni + iki aşamalı doğrulama ──────
-- a0GjG6td ASR:5430-5432 "not available to everyone … available to you … log in to somewhere to press that kill
-- switch and that login must also have 2fa or mfa": girişli PCS yönetici (pcs_yonetici_mi, 0098) VE oturum aal2.
-- İkisinden biri yoksa RET (42501), sessiz geçiş yok. Her çevirme events'e (kim = auth.uid(), aal).
create or replace function ai_yonetici_aal2_mi()
returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select pcs_yonetici_mi() and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function ai_harcama_anahtari(p_acik boolean, p_sebep text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_once jsonb;
begin
  if not pcs_yonetici_mi() then
    raise exception 'yapay zekâ anahtarı yalnız girişli PCS yöneticiye açık' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'yapay zekâ anahtarı iki aşamalı doğrulanmış oturum (aal2) ister' using errcode = '42501';
  end if;
  if p_acik is null then
    raise exception 'yapay zekâ anahtarı: açık/kapalı değeri zorunlu' using errcode = '22004';
  end if;
  if p_sebep is null or btrim(p_sebep) = '' then
    raise exception 'yapay zekâ anahtarı çevirmek için SEBEP zorunlu — kim, neden, ne zaman' using errcode = '22023';
  end if;
  select value into v_once from platform_flags where key = 'ai_harcama_enabled';
  insert into platform_flags (key, value, reason, updated_by, updated_at)
       values ('ai_harcama_enabled', to_jsonb(p_acik), p_sebep, auth.uid(), now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason,
                                  updated_by = excluded.updated_by, updated_at = now();
  perform log_event(null, 'platform.ai_harcama_anahtari', null,
    jsonb_build_object('acik', p_acik, 'onceki', v_once, 'sebep', p_sebep, 'kullanici', auth.uid(), 'aal', auth.jwt() ->> 'aal'),
    'owner', case when p_acik then 'info' else 'critical' end);
  return jsonb_build_object('anahtar', 'ai_harcama_enabled', 'onceki', v_once, 'simdiki', to_jsonb(p_acik));
end $$;

create or replace function ai_kosu_tavani_ayarla(p_tavan int, p_sebep text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_once jsonb;
begin
  if not pcs_yonetici_mi() then
    raise exception 'koşu tavanı yalnız girişli PCS yöneticiye açık' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'koşu tavanı iki aşamalı doğrulanmış oturum (aal2) ister' using errcode = '42501';
  end if;
  if p_tavan is null or p_tavan < 0 then
    raise exception 'koşu tavanı 0 ya da pozitif tam sayı' using errcode = '22023';
  end if;
  if p_sebep is null or btrim(p_sebep) = '' then
    raise exception 'koşu tavanı değiştirmek için SEBEP zorunlu' using errcode = '22023';
  end if;
  select value into v_once from platform_flags where key = 'ai_gunluk_kosu_tavani';
  insert into platform_flags (key, value, reason, updated_by, updated_at)
       values ('ai_gunluk_kosu_tavani', to_jsonb(p_tavan), p_sebep, auth.uid(), now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason,
                                  updated_by = excluded.updated_by, updated_at = now();
  perform log_event(null, 'platform.ai_kosu_tavani', null,
    jsonb_build_object('tavan', p_tavan, 'onceki', v_once, 'sebep', p_sebep, 'kullanici', auth.uid(), 'aal', auth.jwt() ->> 'aal'),
    'owner', 'warn');
  return jsonb_build_object('anahtar', 'ai_gunluk_kosu_tavani', 'onceki', v_once, 'simdiki', to_jsonb(p_tavan));
end $$;

-- ── 7 · recla_kill_switch: TEK panik düğmesi (0055 + #147 0100 sürümünün üst kümesi) ──
-- Kapatırken (p_acik=false) teshis_enabled (#147) ve ai_harcama_enabled (bu göç) de kapanır; açma bilinçli ve
-- ayrı (teshis_anahtari · ai_harcama_anahtari). Satırı olmayan anahtar etkilenmez (#147 uygulanmadan da doğru).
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
        or (not p_acik and f.key in ('teshis_enabled', 'ai_harcama_enabled'))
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


-- ── 8 · yetkiler: anonim hiçbirine dokunamaz; kiracı yalnız iki düğmeyi çağırabilir (içeride yönetici + aal2) ──
revoke all on function ai_gun_basi(timestamptz)                                              from public, anon, authenticated;
revoke all on function ai_yol_bilinen(text)                                                   from public, anon, authenticated;
revoke all on function ai_yol_model_gecerli(text, text)                                       from public, anon, authenticated;
revoke all on function ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric)     from public, anon, authenticated;
revoke all on function ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int)   from public, anon, authenticated;
revoke all on function ai_harcama_ozet(uuid)                                                  from public, anon, authenticated;
revoke all on function ai_isletme_kosu_kaydet(uuid, text, text, jsonb, text, int)             from public, anon, authenticated;
revoke all on function ai_isletme_kosu_izin(uuid, text, int, bigint)                         from public, anon, authenticated;
revoke all on function isletme_gemini_tavani_ayarla(uuid, int, bigint)                       from public, anon;
revoke all on function ai_yonetici_aal2_mi()                                                  from public, anon;
revoke all on function ai_harcama_anahtari(boolean, text)                                     from public, anon;
revoke all on function ai_kosu_tavani_ayarla(int, text)                                       from public, anon;
revoke all on function recla_kill_switch(boolean, text)                                       from public, anon, authenticated;
grant execute on function ai_gun_basi(timestamptz)                                            to service_role;
grant execute on function ai_yol_bilinen(text)                                                 to service_role;
grant execute on function ai_yol_model_gecerli(text, text)                                     to service_role;
grant execute on function ai_kosu_ac(uuid, text, text, text, int, numeric, numeric, numeric)  to service_role;
grant execute on function ai_istek_kaydet(bigint, uuid, text, text, jsonb, numeric, text, int) to service_role;
grant execute on function ai_harcama_ozet(uuid)                                               to service_role;
grant execute on function ai_isletme_kosu_kaydet(uuid, text, text, jsonb, text, int)          to service_role;
grant execute on function ai_isletme_kosu_izin(uuid, text, int, bigint)                       to service_role;
grant execute on function isletme_gemini_tavani_ayarla(uuid, int, bigint)                     to authenticated, service_role;
grant execute on function ai_yonetici_aal2_mi()                                               to authenticated, service_role;
grant execute on function ai_harcama_anahtari(boolean, text)                                  to authenticated, service_role;
grant execute on function ai_kosu_tavani_ayarla(int, text)                                    to authenticated, service_role;
grant execute on function recla_kill_switch(boolean, text)                                    to service_role;

do $$ begin raise notice '0102 ✅ ai harcama kapısı (kill switch · koşu tavanı · $ tavanı · koşu kaydı · aal2 düğme) kuruldu'; end $$;
