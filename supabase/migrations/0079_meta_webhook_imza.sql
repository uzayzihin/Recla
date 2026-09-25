-- ============================================================================
-- 0079 — META (Instagram DM) WEBHOOK: imza sırrı + doğrulama jetonu Vault'tan
--        (n8n'de düğüm içinden $env kapalı; sır n8n'e hiç gelmez)
-- ============================================================================
-- Neden (ölçüldü, Bilinc/recla/kararlar-24eyl/RECLA-POSTGRES-KOPUK.md §2):
--   n8n-workflows/ig-inbound.json POST ucu kimliksizdi ve Meta'nın X-Hub-Signature-256
--   imzasını denetlemiyordu → uç adresini bilen herkes sahte DM ve sahte RET yazabilirdi
--   (ret = suppress_contact + lead 'rejected'). GET doğrulaması $env.META_WEBHOOK_VERIFY_TOKEN
--   okuyordu; bu n8n'de düğüm içinden $env KAPALI (22 Eyl ölçümü, 0077 başlığı) → doğrulama
--   hep başarısız kalırdı. Meta özel başlık gönderemez → Header Auth credential kullanılamaz.
--   Tek credential yolu: sır Supabase Vault'ta, n8n'in Postgres credential'ıyla yalnız SONUÇ
--   (beklenen imza / doğru-yanlış) okunur. mail-bounce + 0077 resend_imza_beklenen ile aynı desen.
--
-- Ders: KAPSAMIYOR. Ham ai-automation kaynaklarında "sql injection" 0 dosya; webhook imzası /
--   kimliği öğreten cümle yok (RECLA-POSTGRES-KOPUK.md §4 taraması). [TÜRETİLDİ]
--   Meta'ya özgü kısım: developers.facebook.com/docs/graph-api/webhooks/getting-started
--   ("Validate Payloads" · "Verification Requests"), 24 Eyl okundu.
--     imza  = "sha256=" || hex( HMAC-SHA256( App Secret, HAM gövde baytları ) )
--     GET   = hub.mode = 'subscribe' ve hub.verify_token = kayıtta girilen jeton → hub.challenge
--
-- Vault adları (DEĞER bu dosyada yok):
--   meta_app_secret             Meta App Dashboard → App settings → Basic → App Secret
--   meta_webhook_verify_token   Webhooks aboneliğinde girilen "Verify token" (serbest metin)
--   select vault.create_secret('<değer>', 'meta_app_secret');            -- canlıda insan/robot, ayrı "evet"
--   select vault.create_secret('<değer>', 'meta_webhook_verify_token');
--
--   1 · meta_imza_beklenen(p_govde_b64)        beklenen X-Hub-Signature-256 değeri; sır yoksa NULL
--   2 · meta_webhook_jetonu_dogru(p_jeton)     GET doğrulama jetonu Vault'takiyle aynı mı (boolean, NULL değil)
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/meta_imza_sinama.py <db>  (ig-inbound.json'un GERÇEK SQL'i + Python hmac)
--   canlı: select meta_imza_beklenen('e30=') is not null;   -- Vault'a sır girildiyse true
--
-- ## ROLLBACK
--   drop function if exists meta_webhook_jetonu_dogru(text);
--   drop function if exists meta_imza_beklenen(text);
-- ============================================================================


-- ── 1 · beklenen imza ───────────────────────────────────────────────────────
-- Girdi: ham gövde, base64 (n8n Webhook → Options → Raw Body; ig-inbound "Kapı 1").
-- Anahtar App Secret'ın kendisi (UTF-8 baytları; whsec_ gibi bir önek ya da base64 yok).
-- NULL = Vault yok · sır yok · gövde yok → ig-inbound "Kapı 2" 500 verir (kapalı arıza).
create or replace function meta_imza_beklenen(p_govde_b64 text)
returns text
language plpgsql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
declare
  v_sir text;
begin
  if p_govde_b64 is null then
    return null;
  end if;
  if to_regclass('vault.decrypted_secrets') is null then
    return null;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets
            where name = $1 order by created_at desc limit 1'
     into v_sir using 'meta_app_secret';
  if coalesce(v_sir, '') = '' then
    return null;
  end if;
  return 'sha256=' || encode(
    hmac(decode(p_govde_b64, 'base64'), convert_to(v_sir, 'UTF8'), 'sha256'),
    'hex');
end $$;

-- anon/authenticated RPC ile çağırabilseydi herkese imza üreten bir kâhin olurdu.
revoke all on function meta_imza_beklenen(text) from public, anon, authenticated;
grant execute on function meta_imza_beklenen(text) to service_role;


-- ── 2 · GET doğrulama jetonu ─────────────────────────────────────────────────
-- Her zaman true/false (NULL değil): IF düğümü NULL'u "yanlış" saysa da sayısı açık olsun.
-- Karşılaştırma özetler üzerinden: ortak ön ek uzunluğu süreye yansımaz.
create or replace function meta_webhook_jetonu_dogru(p_jeton text)
returns boolean
language plpgsql
stable
security invoker
set search_path = public, extensions, pg_catalog
as $$
declare
  v_sir text;
begin
  if coalesce(p_jeton, '') = '' then
    return false;
  end if;
  if to_regclass('vault.decrypted_secrets') is null then
    return false;
  end if;
  execute 'select decrypted_secret from vault.decrypted_secrets
            where name = $1 order by created_at desc limit 1'
     into v_sir using 'meta_webhook_verify_token';
  if coalesce(v_sir, '') = '' then
    return false;
  end if;
  return digest(convert_to(v_sir, 'UTF8'), 'sha256') = digest(convert_to(p_jeton, 'UTF8'), 'sha256');
end $$;

revoke all on function meta_webhook_jetonu_dogru(text) from public, anon, authenticated;
grant execute on function meta_webhook_jetonu_dogru(text) to service_role;
