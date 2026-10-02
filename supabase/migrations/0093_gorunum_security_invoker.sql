-- ============================================================================
-- 0093 — İKİ GÖRÜNÜMÜN RLS BAYPASI KAPANIR  (B1 · iys_gecikmis · wa_outbound_sessions)
-- ============================================================================
-- BULUNUŞ (2 Eki 2026, E3+E4 kiracı/roller işi):
--   0054:185 `iys_gecikmis` (owner_id + address) ve 0027:152 `wa_outbound_sessions`
--   (owner_id + phone + meta) görünümleri `security_invoker` OLMADAN açılmış; hiçbir
--   göçte REVOKE yok. Görünüm sahibinin haklarıyla çalıştığı için alttaki tabloların
--   RLS'i atlanıyor. 0048 §7 aynı kusuru `daily_counters` için kapatmıştı (analiz/04 B-5).
--   · iys_queue zaten bilerek YALNIZ SUNUCUYA açık (0047:298 revoke). Görünüm bunu da
--     atlıyordu: kişi adresleri anon'a açık.
--   · Yerel PG16 (origin/main a1c525d2'nin 74 göçü, 72 OK; 0006 depo ve 0071 auth.role()
--     Supabase'e özgü, görünümlere dokunmaz + Supabase taklidi): bu göçten ÖNCE işletme A,
--     B'nin satırını 1, anon 2 satır görüyor (iki görünümde de). SONRA anon ve authenticated
--     RET 42501.
--   · Canlı (şef ölçümü, anon HEAD sayım, 2 Eki): iys_gecikmis AÇIK 1 satır ·
--     wa_outbound_sessions AÇIK 0 satır.
--   · YAZMA DA AÇIK (yerel PG16): wa_outbound_sessions tek tablodan basit seçim →
--     otomatik güncellenebilir görünüm. Sahibinin haklarıyla çalıştığı için anon bu
--     görünüm üzerinden wa_sessions satırını UPDATE 1 · DELETE 1 yapabiliyor (Supabase
--     varsayılan "grant all" izinleriyle). Giriş yapmış işletme A da B'nin satırını UPDATE 1
--     (kiracılar arası yazma). Canlıda yazma DENENMEDİ (ölçüm yazma ister).
--
-- BU MIGRATION:
--   1) İki görünüme security_invoker = true (PG15+): okuyan kendi RLS'iyle okur.
--   2) anon ve authenticated'dan BÜTÜN izinler geri alınır (select · insert · update ·
--      delete · truncate · references · trigger; yalnız select yetmez, bkz. YAZMA DA AÇIK).
--      İkisini de okuyan uygulama kodu yok (origin/main a1c525d2'de git grep: app/ ve
--      supabase/functions/ içinde 0 kullanım).
--      n8n OKUYUCULARI: "Recla - WhatsApp Inbound (Baileys webhook)" (2f2b5d56, düğüm
--      match-lead: FROM wa_outbound_sessions, kimlik recla-postgres; yedek 20260928-020641
--      :7 active:true, :42/:294) ve "Recla - WhatsApp Outbound (Baileys)" (3dbb8316).
--      Canlıda 2 Eki 10:1x n8n.sh liste (GET): İKİSİ DE KAPALI. Açılırlarsa doğrudan
--      Postgres bağlantısıyla okurlar: bağlantı oturum açabilen bir rolle kurulur;
--      anon/authenticated PostgREST'in geçtiği rollerdir, bu göç yalnız onların iznini
--      alır. postgres ve service_role ETKİLENMEZ (yerel: ikisi de 2 satır okur).
--   3) Görünüm yoksa ya da görünüm değilse (canlı şema kayması) NOTICE bırakıp geçer.
--
-- GERİ ALMA (önerilmez, açığı geri getirir):
--   alter view iys_gecikmis         set (security_invoker = false);
--   alter view wa_outbound_sessions set (security_invoker = false);
--   grant all on iys_gecikmis, wa_outbound_sessions to anon, authenticated;
--
-- DOĞRULAMA (uygulandıktan sonra, salt-okur):
--   select relname, reloptions from pg_class where relname in ('iys_gecikmis','wa_outbound_sessions');
--     beklenen: {security_invoker=true}
--   select grantee, privilege_type from information_schema.role_table_grants
--    where table_name in ('iys_gecikmis','wa_outbound_sessions') and grantee in ('anon','authenticated');
--     beklenen: 0 satır
--   anon ile GET /rest/v1/iys_gecikmis → 401/403 (satır 0)
-- ============================================================================

do $$
declare
  v    text;
  tur  "char";
begin
  if current_setting('server_version_num')::int < 150000 then
    raise exception '0093: PostgreSQL < 15 → security_invoker yok; görünümler açık kalırdı. Ayrı çözüm gerekli.';
  end if;

  foreach v in array array['iys_gecikmis', 'wa_outbound_sessions'] loop
    select c.relkind into tur
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = v;

    if tur is null then
      raise notice '0093: % yok — atlandı.', v;
    elsif tur <> 'v' then
      raise notice '0093: % görünüm değil (relkind=%) — atlandı; ayrı ölçüm gerekli.', v, tur;
    else
      execute format('alter view public.%I set (security_invoker = true)', v);
      execute format('revoke all on public.%I from anon, authenticated', v);
      raise notice '0093: % korundu (security_invoker + anon/authenticated bütün izinler geri alındı).', v;
    end if;
  end loop;
end $$;
