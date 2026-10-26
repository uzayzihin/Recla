-- =============================================================================
-- 0110 · Kimliksiz webhook onarımı (26 Eki 2026) — YALNIZ yeni fonksiyon; tablo/sütun/eski nesne değişmez.
--
-- Ölçüm (26 Eki 11:50, salt okur): canlı n8n'de dört aktif webhook kimliksiz (enrich-lead · resend-inbound ·
-- cal-booking · ig-inbound). ig-inbound'un Meta imza kapısı canlıda VAR (0079 + Vault meta_app_secret);
-- cal-booking'in kapısı n8n Crypto credential'ında. Bu göç kalan ikisinin veritabanı yarısıdır:
--
--   1) resend_inbound_imza_beklenen(id, ts, govde_b64) — mail-inbound.json'un svix imza kapısı. 0077
--      resend_imza_beklenen'in AYNISI, yalnız Vault sırrının adı ayrı: Resend'de her webhook ucunun kendi
--      imza sırrı vardır (resend-bounce ucunun sırrı resend_webhook_secret, bu uç ayrı uç). Sır n8n'e gelmez;
--      beklenen imzayı veritabanı hesaplar. Vault'ta sır yoksa NULL → Kapı 2 kapalı arıza (500).
--   2) enrich_hunter_kota_al(owner, lead, alan_adi) — enrich-lead.json'un istek sınırı. Hunter'a gitmeden
--      ÖNCE çağrılır: lead başına 24 saatte 1 sorgu, owner başına İstanbul günü içinde üst sınır (varsayılan
--      20, owners.meta.hunter_gunluk_tavan 1–100 ile değişir). İzin varsa sayaç satırı events'e yazılır
--      ('enrich.hunter_sorgu', log_event) ve true döner; yoksa hiçbir şey yazılmaz, false + neden döner →
--      akış 429 verir, Hunter çağrılmaz. Aynı owner'ın eşzamanlı istekleri işlem kilidiyle sıraya girer
--      (iki istek aynı anda son hakkı alamaz).
--
-- Dayanak (DKS hükmü · Kaynak İzi, KARAR.md): Zq08YOqu 04-…:1741 "Then only requests from retail can use that
-- webhook" (başlık kimliği) · jUr8cr0P 09-kurulum-prosedurleri.md:806, 882 (webhook sırrıyla doğrulama, sır
-- istemciye sızmaz; "Rate limited … to avoid abuse"). Sayılar (1/24 saat · 20/gün · 1–100) dersten değil
-- [TÜRETİLDİ]: lead başına bir sorgu = aynı alan adını aynı gün iki kez sormamak; 20 = owner'ın BYO Hunter
-- kredisini tek günde boşaltmamak.
-- =============================================================================

create or replace function resend_inbound_imza_beklenen(p_id text, p_ts text, p_govde_b64 text)
returns text
language plpgsql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
declare
  v_sir text;
begin
  if coalesce(p_id, '') = '' or coalesce(p_ts, '') = '' or p_govde_b64 is null then
    return null;
  end if;
  if to_regclass('vault.decrypted_secrets') is null then
    return null;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets
            where name = $1 order by created_at desc limit 1'
     into v_sir using 'resend_inbound_webhook_secret';
  if coalesce(v_sir, '') = '' then
    return null;
  end if;
  return encode(
    hmac(convert_to(p_id || '.' || p_ts || '.', 'UTF8') || decode(p_govde_b64, 'base64'),
         decode(regexp_replace(v_sir, '^whsec_', ''), 'base64'),
         'sha256'),
    'base64');
end $$;

revoke all on function resend_inbound_imza_beklenen(text, text, text) from public, anon, authenticated;
grant execute on function resend_inbound_imza_beklenen(text, text, text) to service_role;


create or replace function enrich_hunter_kota_al(p_owner_id uuid, p_lead_id uuid, p_alan_adi text)
returns table (izin boolean, neden text, lead_24s integer, owner_gun integer, tavan integer)
language plpgsql
volatile
security invoker
set search_path = public, pg_catalog
as $$
declare
  v_tavan    integer;
  v_lead     integer;
  v_owner    integer;
  v_gun_basi timestamptz;
  v_ham      text;
begin
  if p_owner_id is null or p_lead_id is null then
    return query select false, 'kimlik_eksik'::text, 0, 0, 0;
    return;
  end if;
  -- aynı owner'ın eşzamanlı istekleri sıraya girer; kilit işlem bitince kendiliğinden düşer
  perform pg_advisory_xact_lock(hashtextextended('enrich-hunter:' || p_owner_id::text, 0));

  select o.meta->>'hunter_gunluk_tavan' into v_ham from owners o where o.id = p_owner_id;
  if not found then
    return query select false, 'owner_yok'::text, 0, 0, 0;
    return;
  end if;
  v_tavan := case when coalesce(v_ham, '') ~ '^[0-9]{1,3}$' then least(greatest(v_ham::integer, 1), 100) else 20 end;

  v_gun_basi := date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  select count(*) filter (where e.ref_id = p_lead_id and e.created_at > now() - interval '24 hours'),
         count(*) filter (where e.created_at >= v_gun_basi)
    into v_lead, v_owner
    from events e
   where e.owner_id = p_owner_id
     and e.type = 'enrich.hunter_sorgu'
     and e.created_at > least(v_gun_basi, now() - interval '24 hours');

  if v_lead >= 1 then
    return query select false, 'lead_gunluk_sinir'::text, v_lead, v_owner, v_tavan;
    return;
  end if;
  if v_owner >= v_tavan then
    return query select false, 'owner_gunluk_sinir'::text, v_lead, v_owner, v_tavan;
    return;
  end if;

  perform log_event(p_owner_id, 'enrich.hunter_sorgu', p_lead_id,
                    jsonb_build_object('workflow', 'enrich-lead', 'alan_adi', p_alan_adi), 'system', 'info');
  return query select true, null::text, v_lead + 1, v_owner + 1, v_tavan;
end $$;

revoke all on function enrich_hunter_kota_al(uuid, uuid, text) from public, anon, authenticated;
grant execute on function enrich_hunter_kota_al(uuid, uuid, text) to service_role;
