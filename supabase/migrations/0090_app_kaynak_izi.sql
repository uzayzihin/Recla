-- ============================================================================
-- 0090 — /app KAYNAK İZİ: kullanıcının /app'teki her komutu, Recla'nın her cevabı, oturum silme ve iş durumu denetim
--        günlüğüne (events) · Realtime · kiracıya kilitli iki okuyucu (kaynak_izi_oku · app_robot_hareket_oku)
-- ============================================================================
-- TASLAK · UYGULANMADI. Canlıya uygulamak ayrı "evet" ister (kullanıcı: "0090 evet").
-- SIRA (29 Eyl ölçümü): main f497735'te son göç 0089 (#115 birleşti; canlıda robot_hareket_sayac VAR, app_robot_eslesme ve
--   kaynak_izi_oku YOK). 0090 0089'a DAYANIR (§7 robot_hareket_sayac_oku · robot_hareket_anlik_oku). #119 0091'i tutuyor, çakışma yok.
--   1 · "birleştir #118" → 2 · "0090 evet" → yalnız bu dosya canlıya (supabase.sh tek; uygula.sh --canli TABAN'sız KOŞULMAZ) →
--   3 · ayar satırı (§5b, Recla'nın kendi hesabı; kimlik göçte YOK) → 4 · aşağıdaki salt okuma doğrulaması.
--   Yerel: shim + origin/main'in 0001…0089 göçlerinin HEPSİ sırayla + bu dosya (iki kez) temiz koşar (test/app-kaynak-izi.test.mjs).
--
-- Neden (kullanıcı 29 Eyl 18:0x, birebir): "the run keyboard u recla.app/app in icine tasiyoruz e o zaman orada bu isleri
--   nasil yurutucem auditable yapmamassin" · "LOG everything - every action auditable."
--   Ölçüm (29 Eyl, depo origin/main 9ea3456):
--     · /app komutu chat_messages'a yazılıyor (claude-proxy index.ts:3199 role 'user'), ama /app oturumu silebiliyor
--       (app/index.html chat_sessions.delete iki yerde) → 0003:25 "on delete cascade" komut satırlarını da siler.
--       Komut geçmişi SİLİNEBİLİR = denetlenemez.
--     · events (0001:158) ekle-yalnız (0048 §2 tetik; 0053 §3 yalnız sahibi silinmiş satırın kaskadına izin verir, KVKK m.7),
--       kiracı kendi satırını okur (0001:231 events_owner_select), yazıcı yalnız service_role/log_event (0048:401-402).
--       claude-proxy events'e HİÇ yazmıyor; yazanlar n8n akışları ve 0051/0053/0055/0056/0073 işlevleri.
--     · supabase_realtime yayını HİÇBİR göçte yok (grep 0); events yayında mı: ████ canlı katalog okuması yapılmadı.
--     · Canlı yetki (29 Eyl 18:xx salt okuma, şef ölçümü): events'te anon ve authenticated'da TRUNCATE · TRIGGER · REFERENCES ·
--       SELECT var.
--
-- Kaynak izi (ham Masters):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34 · ASR:78-80 · "Proof is best." / "Proxies are acceptable." / "Lying is never allowed."
--   Tetik/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0048 deseni: events ekle-yalnız, tek yazıcı log_event; 0070 deseni: kiracı kilidi).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ; tablo, sütun, satır silinmez; mevcut işlev gövdesi değişmez):
--   1 · app_komut_izi(): chat_messages INSERT → log_event 'app.komut' (user) · 'app.cevap' (assistant) · 'app.arac_sonucu' (tool).
--       İÇERİK KOPYALANMAZ: yalnız oturum kimliği, karakter sayısı, araç çağrısı sayısı. Oturum silinse de iz kalır.
--       AKTÖR YAZANDAN türetilir, role alanından değil: Recla'nın sunucusu (claude-proxy) service_role ile yazar (auth.uid() boş).
--       Kullanıcı oturumuyla (JWT) doğrudan yazılan mesaj (0002:24 politikası sahibin role='assistant' yazmasına izin veriyor)
--       'app.elle_mesaj' olur, aktör 'owner': sahibin elle eklediği satır izde "Recla cevap yazdı" diye GÖRÜNMEZ (denetçi R8).
--   1b · app_yazim_izi(): kullanıcı oturumuyla (JWT) yapılan HER doğrudan tablo yazımı → 'app.yazim' {tablo, islem, alan}.
--       Tablolar /app'in yazdığı yerlerin hepsi (app/index.html'den sayılır, test/app-kaynak-izi.test.mjs eşler): owners ·
--       owner_compliance (uyum_kaydet rpc'si buraya yazar; rpc gövdesi depoda yok, ████) · channels · leads · messages ·
--       batch_leads · offers · batches · upgrade_requests · chat_sessions (ekle/değiştir; silme §2'de) · chat_messages
--       (değiştir/sil; ekleme §1'de). DEĞER KOPYALANMAZ: yalnız tablo adı, işlem, değişen SÜTUN ADLARI. Tek mesaj silme ve
--       düzenleme artık iz bırakır (denetçi R9). Başka tetiğin yaptığı yazım (pg_trigger_depth() > 1) ve FK kaskadı (ebeveyn
--       satırı artık yok: "on delete cascade" silmesi, "on delete set null" boşaltması) ayrıca yazılmaz: asıl hareket zaten izde.
--       Recla'nın sunucu yazımları (service_role · doğrudan bağlantı) bu tetikte YOK: §8'de.
--   2 · app_oturum_silme_izi(): chat_sessions DELETE → 'app.oturum_silindi' (silinen mesaj sayısı: YALNIZ oturum sahibinin
--       satırları; başka kiracının aynı oturum kimliğine yazdığı satır sayılmaz, denetçi R5). Silme de harekettir.
--       Sahip silinirken (owners → chat_sessions kaskadı) iz yazılmaz: sahip satırı yoktur, KVKK imhası durmaz (0053 §3).
--   3 · is_durum_izi(): batches INSERT / status değişimi → 'is.durum' (eski · yeni: batch_status kümesi, serbest metin yok).
--   4 · events → supabase_realtime, SÜTUN LİSTESİYLE (id · owner_id · type · actor · severity · created_at): payload yayına girmez.
--       Realtime'ın sütun listesine uyduğu ████ ölçülmedi; istemci olayı yalnız "yeniden oku" tetiği sayar, satırı basmaz.
--   5 · Yetki temizliği: anon events'e hiç dokunmaz; authenticated yalnız SELECT (TRUNCATE · TRIGGER · REFERENCES geri alınır).
--   6 · kaynak_izi_oku(p_once, p_n): SECURITY INVOKER (RLS uygulanır) + açık kiracı süzgeci. payload DÖNMEZ (n8n olaylarında
--       e-posta/telefon olabilir); yalnız id · zaman · tür · aktör · ciddiyet · atlanan kontrol sayısı · ref + son_hareket + simdi.
--       Kapalı kümeli türlerin kapalı alanları ayrıca döner: app.yazim · sunucu.yazim → tablo · islem · alan (sütun adları)
--       (+ sunucu.yazim'de yol · kim) · is.durum → eski · yeni (batch_status) · app.elle_mesaj → rol (chat_role) ·
--       ayar.robot_defteri → islem · sahip. Serbest metin yok. Ayar satırı 'recla' olan hesap sahipsiz sunucu izini de okur (§8).
--   5b · AYAR SATIRI: app_robot_eslesme (owner_id → sahip kodu) = Recla'nın kendi hesabını robot defterine bağlayan tek satır.
--       Sahip kimliği göçe GÖMÜLMEZ; göçten sonra service_role ile yazılır (canlıda 4 owners, 4'ü "Recla" adlı; hangisi ████).
--       Kiracı tabloyu okuyamaz/yazamaz; owners.business_name kiracının yazdığı alan olduğu için ada göre bağ YOK. Bağlama,
--       değiştirme, kaldırma izde: 'ayar.robot_defteri' {islem, sahip} (aktör system, warn). recla_hesabi_mi(): oturumdaki hesap
--       sahip = 'recla' ile bağlı mı (RLS ve okuyucular buna dayanır).
--   7 · app_robot_hareket_oku(n): Recla robot defteri yalnız EŞLENMİŞ hesapta görünür (sözleşme §4 KARAR-f).
--       Sözleşme "robot_hareket_musteri.owner_id" diyordu; o tablonun kod CHECK'i 'recla'yı dışlıyor (0083:159), bu yüzden
--       eşleme ayrı tabloda (§5b). Eşleme yoksa okuyucu {"eslesme": false} döner, satır 0. Okuyucu robot_hareket_sahip_oku'nun
--       cevabından yalnız kapalı kümeli alanları taşır (zaman · robot · tur · sonuc · etiket · tr · kanit_yolu + son_yazim ·
--       kosan); ozet, pr, sahip, musteri_adlari ÇIKMAZ. sahip = 'recla' eşlemesinde ek olarak 0089'un sayacı (birim → asla
--       azalmayan toplam + ölçüm zamanı) ve anlığı (şu an koşan sınıf sınıf · ölçülemeyen sınıf kodları · son 60 sn) döner;
--       ikisi Recla'nın bütünü olduğu için müşteri portalı eşlemesinde (ör. 'supervise') DÖNMEZ. 0090 bu yüzden 0089'a dayanır.
--   8 · sunucu_yazim_izi(): claude-proxy (106 yazım · 11 tablo), n8n (8 tablo), wa-worker (1) ve /app'in (11) yazdığı 19 tablonun
--       her INSERT · UPDATE · DELETE'i → 'sunucu.yazim' {tablo, islem, alan, yol, kim}; kod yolundan bağımsız (Postgres tetiği).
--       Değer, içerik, kişisel veri yok; satır kimliği yalnız uuid. Sahipli satırın izi sahibinin /app'inde; sahipsiz satırın izi
--       yalnız ayar satırı 'recla' olan hesapta (politika events_recla_sahipsiz_select). Oturumlu (JWT) yazımı §1b izlemiyorsa
--       burada 'app.yazim' olur. Bu 19 tablo DIŞINDAKİ tablolara yazım ve okumalar izlenmez (sayfada yazar).
--
-- NASIL DOĞRULANIR
--   yerel: node --test test/app-kaynak-izi.test.mjs (PG16: shim + 0001…0089 hepsi sırayla + bu dosya ×2; T01-T30 + E1 + kırmızı mutasyonlar)
--   canlı (uygulandıktan sonra, salt okuma):
--     select pubname, tablename, attnames from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events';
--     select grantee, privilege_type from information_schema.role_table_grants where table_name = 'events'
--       and grantee in ('anon','authenticated');                                  → yalnız authenticated · SELECT
--     select count(*) from events where type like 'app.%';                         → /app'te bir komut yazınca artar
--     select type, payload->>'tablo', count(*) from events where type = 'app.yazim' group by 1, 2;  → /app'te bir kayıt değişince artar
--     select payload->>'yol', payload->>'kim', payload->>'tablo', count(*) from events where type = 'sunucu.yazim' group by 1, 2, 3;
--                                                                                  → Recla sunucusu/akışı yazınca artar (kim ölçülür)
--     select count(*) from pg_trigger where tgname = 'sunucu_yazim_izi_trg';       → 19 (canlıda olmayan tablo atlanır: sayı ████)
--
-- ROLLBACK (sıra önemli; yazılmış events satırları KALIR, ekle-yalnız)
--   drop function if exists app_robot_hareket_oku(integer); drop function if exists kaynak_izi_oku(bigint, integer);
--   drop policy if exists events_recla_sahipsiz_select on events;
--   do $$ declare t text; begin foreach t in array array['owners','owner_compliance','channels','leads','messages','batch_leads',
--     'offers','batches','upgrade_requests','chat_sessions','chat_messages','site_audits','wa_link_codes','email_suppressions',
--     'iys_consents','iys_queue','system_replies','channel_suppressions','wa_sessions'] loop
--     execute format('drop trigger if exists sunucu_yazim_izi_trg on %I', t); end loop; end $$;
--   drop function if exists sunucu_yazim_izi();
--   drop function if exists recla_hesabi_mi(); drop table if exists app_robot_eslesme; drop function if exists app_robot_eslesme_izi();
--   drop trigger if exists is_durum_izi_trg on batches;              drop function if exists is_durum_izi();
--   drop trigger if exists app_oturum_silme_izi_trg on chat_sessions; drop function if exists app_oturum_silme_izi();
--   drop trigger if exists app_komut_izi_trg on chat_messages;        drop function if exists app_komut_izi();
--   do $$ declare t text; begin foreach t in array array['owners','owner_compliance','channels','leads','messages','batch_leads',
--     'offers','batches','upgrade_requests','chat_sessions','chat_messages'] loop
--     execute format('drop trigger if exists app_yazim_izi_trg on %I', t); end loop; end $$;
--   drop function if exists app_yazim_izi();
--   alter publication supabase_realtime drop table public.events;      -- yalnız bu göç eklediyse
-- ============================================================================


-- ── 1 · komut izi ───────────────────────────────────────────────────────────
create or replace function app_komut_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is not null then
    -- Kullanıcı oturumuyla (JWT) doğrudan yazılmış: Recla'nın sunucusu yazmadı. Rol ne olursa olsun aktör sahibin kendisi.
    perform log_event(
      new.owner_id, 'app.elle_mesaj', new.id,
      jsonb_build_object('oturum', new.session_id, 'rol', new.role::text,
                         'karakter', coalesce(char_length(new.content), 0)),
      'owner', 'warn');
    return null;
  end if;
  perform log_event(
    new.owner_id,
    case new.role::text when 'user' then 'app.komut' when 'assistant' then 'app.cevap' else 'app.arac_sonucu' end,
    new.id,
    jsonb_build_object(
      'oturum',   new.session_id,
      'karakter', coalesce(char_length(new.content), 0),
      'arac',     case when jsonb_typeof(new.tool_use) = 'array' then jsonb_array_length(new.tool_use) else 0 end),
    case new.role::text when 'user' then 'owner' when 'assistant' then 'model' else 'engine' end,
    'info');
  return null;
end $$;

revoke all on function app_komut_izi() from public, anon, authenticated;

drop trigger if exists app_komut_izi_trg on chat_messages;
create trigger app_komut_izi_trg
  after insert on chat_messages
  for each row execute function app_komut_izi();


-- ── 1b · /app'in her doğrudan tablo yazımı (kullanıcı oturumuyla) ───────────
-- Değer kopyalanmaz: yalnız tablo adı, işlem (ekle · degistir · sil) ve değişen sütun ADLARI.
create or replace function app_yazim_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_satir jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_eski  jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_sahip uuid;
  v_ref   uuid;
  v_alan  text[];
  v_var   boolean;
  fk      record;
begin
  if auth.uid() is null then return null; end if;          -- sunucu yazımı (service_role): bu tetiğin kapsamı değil
  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yaptığı yazım: asıl hareket zaten izde

  -- Kaskad (FK "on delete cascade"): ebeveyn satırı artık yoksa bu silme ebeveynin silinmesidir; o hareket kendi izinde
  -- (oturum silme §2, müşteri adayı silme bu tetik). RI kaskadı tetiği dışarıdaki sorgunun seviyesinde koşturur
  -- (pg_trigger_depth() 1 kalır), bu yüzden ayrı denetlenir.
  if tg_op = 'DELETE' then
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'c' and cardinality(c.conkey) = 1
    loop
      if v_satir->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_satir->>fk.col;
        if not v_var then return null; end if;
      end if;
    end loop;
  end if;

  v_sahip := case tg_table_name
               when 'owners'      then (v_satir->>'id')::uuid
               when 'batch_leads' then (select b.owner_id from batches b where b.id = (v_satir->>'batch_id')::uuid)
               else (v_satir->>'owner_id')::uuid
             end;
  if v_sahip is null or not exists (select 1 from owners o where o.id = v_sahip) then return null; end if;

  v_ref := case
             when tg_table_name = 'owner_compliance' then v_sahip
             when tg_table_name = 'batch_leads' then (v_satir->>'batch_id')::uuid
             when (v_satir->>'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (v_satir->>'id')::uuid
           end;

  if tg_op = 'UPDATE' then
    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan
      from jsonb_each(v_satir) y(k, v)
     where v_eski->y.k is distinct from y.v
       and y.k <> 'updated_at'
       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)
    -- Kaskad (FK "on delete set null"): sütun boşa döndü VE eski ebeveyn artık yok → ebeveynin silinmesi, bu satırın hareketi değil.
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'n' and cardinality(c.conkey) = 1
    loop
      if fk.col = any(v_alan) and v_satir->>fk.col is null and v_eski->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_eski->>fk.col;
        if not v_var then v_alan := array_remove(v_alan, fk.col::text); end if;
      end if;
    end loop;
    if cardinality(v_alan) = 0 then return null; end if;
  elsif tg_op = 'INSERT' and tg_table_name = 'batches' then
    return null;                                                  -- partinin oluşması §3'te
  end if;

  perform log_event(
    v_sahip, 'app.yazim', v_ref,
    jsonb_build_object('tablo', tg_table_name,
                       'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end)
      || case when tg_op = 'UPDATE' then jsonb_build_object('alan', to_jsonb(v_alan)) else '{}'::jsonb end,
    'owner',
    case when tg_op = 'DELETE' or (tg_op = 'UPDATE' and 'content' = any(v_alan)) then 'warn' else 'info' end);
  return null;
end $$;

revoke all on function app_yazim_izi() from public, anon, authenticated;

do $$
declare
  t record;
begin
  for t in select * from (values
      ('owners',           'insert or update'),
      ('owner_compliance', 'insert or update or delete'),
      ('channels',         'insert or update or delete'),
      ('leads',            'insert or update or delete'),
      ('messages',         'insert or update or delete'),
      ('batch_leads',      'insert or update or delete'),
      ('offers',           'insert or update or delete'),
      ('batches',          'insert or update or delete'),
      ('upgrade_requests', 'insert or update or delete'),
      ('chat_sessions',    'insert or update'),
      ('chat_messages',    'update or delete')) x(tablo, islem)
  loop
    if to_regclass('public.' || t.tablo) is not null then
      execute format('drop trigger if exists app_yazim_izi_trg on public.%I', t.tablo);
      execute format('create trigger app_yazim_izi_trg after %s on public.%I for each row execute function app_yazim_izi()',
                     t.islem, t.tablo);
    end if;
  end loop;
end $$;


-- ── 2 · oturum silme izi ────────────────────────────────────────────────────
create or replace function app_oturum_silme_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Sahip silinirken (owners → chat_sessions kaskadı) sahip satırı artık yok: iz yazılmaz, silme durmaz.
  if exists (select 1 from owners o where o.id = old.owner_id) then
    perform log_event(
      old.owner_id, 'app.oturum_silindi', old.id,
      jsonb_build_object('mesaj', (select count(*) from chat_messages m where m.session_id = old.id and m.owner_id = old.owner_id)),
      case when auth.uid() is null then 'system' else 'owner' end,
      'warn');
  end if;
  return old;
end $$;

revoke all on function app_oturum_silme_izi() from public, anon, authenticated;

drop trigger if exists app_oturum_silme_izi_trg on chat_sessions;
create trigger app_oturum_silme_izi_trg
  before delete on chat_sessions
  for each row execute function app_oturum_silme_izi();


-- ── 3 · iş durumu izi ───────────────────────────────────────────────────────
create or replace function is_durum_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    perform log_event(
      new.owner_id, 'is.durum', new.id,
      jsonb_build_object('eski', case when tg_op = 'INSERT' then null else old.status::text end,
                         'yeni', new.status::text),
      case when auth.uid() is null then 'system' else 'owner' end,
      'info');
  end if;
  return null;
end $$;

revoke all on function is_durum_izi() from public, anon, authenticated;

drop trigger if exists is_durum_izi_trg on batches;
create trigger is_durum_izi_trg
  after insert or update of status on batches
  for each row execute function is_durum_izi();


-- ── 4 · Realtime (sütun listesi: payload yayına girmez) ─────────────────────
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events') then
    alter publication supabase_realtime add table public.events (id, owner_id, type, actor, severity, created_at);
  end if;
end $$;


-- ── 5 · yetki temizliği ─────────────────────────────────────────────────────
revoke all on table events from anon;
revoke insert, update, delete, truncate, references, trigger on table events from authenticated;
grant select on table events to authenticated;


-- ── 5b · ayar satırı: Recla'nın kendi hesabı (robot defteri · sahipsiz sunucu izi) ──
-- Hangi owners satırının Recla'nın kendi işletme hesabı olduğu GÖÇE GÖMÜLMEZ. Canlı sayım (29 Eyl 21:1x, salt okuma, yalnız sayı):
-- owners 4 satır, 4'ü giriş hesabına bağlı, 4'ünün adı "Recla"; hangisinin bağlanacağı ████ (kimlik okuması yapılmadı).
-- Bağ, göçten SONRA service_role ile tek satırla kurulur (PR #118 kullanıcı adımı):
--   insert into app_robot_eslesme (owner_id, sahip) values ('<Recla hesabının owners.id>', 'recla');
-- Kiracı bu tabloyu okuyamaz, yazamaz. owners.business_name kiracının kendi yazdığı alan: "adı Recla olan hesap" kuralı KULLANILMAZ
-- (başka kiracı adını "Recla" yapıp Recla'nın defterini göremez). Bağlama · değiştirme · kaldırma da harekettir: izde (ayar.robot_defteri).
create table if not exists app_robot_eslesme (
  owner_id   uuid primary key references owners(id) on delete cascade,
  sahip      text not null check (sahip ~ '^[a-z][a-z0-9-]{1,39}$'),
  created_at timestamptz not null default now()
);
alter table app_robot_eslesme enable row level security;
revoke all on table app_robot_eslesme from public, anon, authenticated;
grant select, insert, update, delete on table app_robot_eslesme to service_role;

create or replace function app_robot_eslesme_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Yeni bağın sahibi izini görür; bağ başka hesaba taşınırsa ya da kaldırılırsa eski sahip de görür.
  -- Sahip silinirken (owners → app_robot_eslesme kaskadı) iz yazılmaz: sahip satırı yok, KVKK imhası durmaz.
  if tg_op <> 'DELETE' then
    if exists (select 1 from owners o where o.id = new.owner_id) then
      perform log_event(new.owner_id, 'ayar.robot_defteri', null,
        jsonb_build_object('islem', case tg_op when 'INSERT' then 'ekle' else 'degistir' end, 'sahip', new.sahip), 'system', 'warn');
    end if;
    if tg_op = 'INSERT' then return null; end if;
    if old.owner_id is not distinct from new.owner_id then return null; end if;
  end if;
  if exists (select 1 from owners o where o.id = old.owner_id) then
    perform log_event(old.owner_id, 'ayar.robot_defteri', null, jsonb_build_object('islem', 'sil', 'sahip', old.sahip), 'system', 'warn');
  end if;
  return null;
end $$;
revoke all on function app_robot_eslesme_izi() from public, anon, authenticated;

drop trigger if exists app_robot_eslesme_izi_trg on app_robot_eslesme;
create trigger app_robot_eslesme_izi_trg
  after insert or update or delete on app_robot_eslesme
  for each row execute function app_robot_eslesme_izi();

-- Oturumdaki hesap Recla'nın kendi hesabı mı (ayar satırı sahip = 'recla'). RLS politikası ve okuyucular buna dayanır.
create or replace function recla_hesabi_mi()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (select 1 from app_robot_eslesme x where x.owner_id = current_owner_id() and x.sahip = 'recla');
$$;
revoke all on function recla_hesabi_mi() from public, anon;
grant execute on function recla_hesabi_mi() to authenticated, service_role;


-- ── 6 · okuyucu: senin izin ─────────────────────────────────────────────────
-- p_once: bu id'den ESKİ satırlar (sayfalama; null = en yeni). p_n: 1-200.
create or replace function kaynak_izi_oku(p_once bigint default null, p_n integer default 50)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(p_n, 50), 1), 200) as n, now() as simdi, current_owner_id() as sahip,
                       recla_hesabi_mi() as recla),
  sec as (
    select e.id, e.created_at, e.type, e.actor, e.severity, e.ref_id,
           coalesce(array_length(e.checks_skipped, 1), 0) as atlanan,
           -- Kapalı kümeli alanlar (serbest metin değil): yalnız bu üç türde, yalnız bu anahtarlar.
           case when e.type in ('app.yazim', 'sunucu.yazim') then jsonb_strip_nulls(jsonb_build_object(
                  'tablo', e.payload->>'tablo', 'islem', e.payload->>'islem',
                  'alan', case when jsonb_typeof(e.payload->'alan') = 'array' then e.payload->'alan' end,
                  'yol', case when e.type = 'sunucu.yazim' then e.payload->>'yol' end,
                  'kim', case when e.type = 'sunucu.yazim' then e.payload->>'kim' end))
                when e.type = 'is.durum' then jsonb_strip_nulls(jsonb_build_object(
                  'eski', e.payload->>'eski', 'yeni', e.payload->>'yeni'))
                when e.type = 'app.elle_mesaj' then jsonb_strip_nulls(jsonb_build_object('rol', e.payload->>'rol'))
                when e.type = 'ayar.robot_defteri' then jsonb_strip_nulls(jsonb_build_object(
                  'islem', e.payload->>'islem', 'sahip', e.payload->>'sahip'))
                else '{}'::jsonb end as kapali
      from events e, ayar a
     where (e.owner_id = a.sahip or (a.recla and e.owner_id is null and e.type = 'sunucu.yazim'))
       and (p_once is null or e.id < p_once)
     order by e.id desc
     limit (select n from ayar))
  select jsonb_build_object(
    'surum', 1,
    'simdi', (select simdi from ayar),
    'son_hareket', (select max(e.created_at) from events e, ayar a
                     where e.owner_id = a.sahip or (a.recla and e.owner_id is null and e.type = 'sunucu.yazim')),
    'satirlar', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', s.id, 'zaman', s.created_at, 'tur', s.type, 'aktor', s.actor, 'ciddiyet', s.severity,
                   'ref', s.ref_id, 'atlanan', s.atlanan) || s.kapali order by s.id desc) from sec s), '[]'::jsonb));
$$;

revoke all on function kaynak_izi_oku(bigint, integer) from public, anon;
grant execute on function kaynak_izi_oku(bigint, integer) to authenticated, service_role;


-- ── 7 · okuyucu: Recla robot defteri, yalnız eşlenmiş hesapta ───────────────
-- Eşleme tablosu §5b'de (ayar satırı). Eşleme satırı BU GÖÇTE YAZILMAZ.
-- Sayaç (0089 robot_hareket_sayac: asla azalmayan toplamlar) ve anlık (0089 robot_hareket_anlik: şu an koşan, sınıf sınıf)
-- Recla'nın BÜTÜNÜDÜR, sahip kırılımı yok: yalnız sahip = 'recla' eşlemesinde döner; müşteri portalı eşlemesinde (ör. 'supervise')
-- dönmez. İkisi de yalnız kapalı küme kodu + sayı + zaman taşır (0089 yazıcısı böyle kabul eder).

create or replace function app_robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with es as (select e.sahip from app_robot_eslesme e where e.owner_id = current_owner_id()),
  h as (select robot_hareket_sahip_oku((select sahip from es), least(greatest(coalesce(n, 30), 1), 100)) as j),
  sy as (select robot_hareket_sayac_oku() as j where (select sahip from es) = 'recla'),
  an as (select robot_hareket_anlik_oku() as j where (select sahip from es) = 'recla')
  select case
    when not exists (select 1 from es) or (select j from h) is null
      then jsonb_build_object('surum', 1, 'eslesme', false)
    else jsonb_build_object(
      'surum', 1,
      'eslesme', true,
      'simdi', (select j->'simdi' from h),
      'son_yazim', (select j->'son_yazim' from h),
      'kosan', (select j->'ajan'->'kosan' from h),
      'satirlar', coalesce((select jsonb_agg(jsonb_build_object(
                    'zaman', x->'zaman', 'robot', x->'robot', 'tur', x->'tur', 'sonuc', x->'sonuc',
                    'etiket', x->'etiket', 'tr', x->'tr', 'kanit_yolu', x->'kanit_yolu'))
                    from h, jsonb_array_elements(h.j->'son') x), '[]'::jsonb))
      || coalesce((select jsonb_build_object('sayac', jsonb_build_object(
                    'olcum_zamani', sy.j->'olcum_zamani', 'birim', sy.j->'birim')) from sy), '{}'::jsonb)
      || coalesce((select jsonb_build_object('anlik', jsonb_build_object(
                    'olcum_zamani', an.j->'olcum_zamani', 'kosan_toplam', an.j->'kosan_toplam', 'kosan', an.j->'kosan',
                    'olculemedi', an.j->'olculemedi', 'son60', an.j->'son60')) from an), '{}'::jsonb)
  end;
$$;

revoke all on function app_robot_hareket_oku(integer) from public, anon;
grant execute on function app_robot_hareket_oku(integer) to authenticated, service_role;

-- ── 8 · sunucu yazım izi: kod yolundan BAĞIMSIZ (claude-proxy · n8n · WhatsApp işçisi · doğrudan bağlantı) ──
-- Ölçüm (depo, 29 Eyl): claude-proxy 106 doğrudan yazım (service_role) · 11 tablo; n8n akışları 8 tablo (SQL + mark_lead_optout ·
-- suppress_contact rpc'leri); wa-worker 1 tablo; /app 11 tablo. Birleşimleri (19 tablo) aşağıdaki listede; test/app-kaynak-izi.test.mjs
-- depodaki her yazımı bu listeyle yeniden eşler (listede olmayan tabloya yazım = kırmızı).
-- Her INSERT · UPDATE · DELETE → events 'sunucu.yazim' {tablo, islem, alan (UPDATE'te değişen SÜTUN ADLARI), yol, kim}:
--   yol = 'api' (API anahtarıyla, PostgREST service_role: claude-proxy · Edge) · 'ziyaretci' (anon anahtarı) · 'dogrudan' (JWT'siz
--         doğrudan veritabanı bağlantısı: n8n akışları · zamanlı iş · göç · yönetici SQL'i; hangisi olduğu AYRILMAZ) · 'diger'
--   kim = sunucu rolü: JWT'deki rol ya da doğrudan bağlantının oturum rolü (yalnız ^[a-z_][a-z0-9_]{0,62}$ biçiminde; değilse yazılmaz)
-- DEĞER, İÇERİK, KİŞİSEL VERİ KOPYALANMAZ. Satır kimliği yalnız uuid 'id' sütunundan (wa_link_codes'un anahtarı bağlama KODU: sır,
-- yazılmaz; batch_leads → parti kimliği). Sahip: owners → id · batch_leads → partinin sahibi · öteki → owner_id. Sahipsiz satır
-- (email_suppressions · channel_suppressions · system_replies'te owner_id boş olabilir) owner_id boş yazılır ve YALNIZ ayar satırı
-- 'recla' olan hesapta görünür (politika events_recla_sahipsiz_select + kaynak_izi_oku).
-- Kullanıcı oturumuyla (JWT) yazım: app_yazim_izi (§1b) o tablo × işlemi izliyorsa onun işi; izlemiyorsa (oturumlu rpc'nin yazdığı
-- tablo) burada 'app.yazim' (aktör owner) yazılır: hiçbir yol izsiz kalmaz.
-- Çift iz yok: sohbet mesajı ekleme §1 · oturum silme §2 · parti oluşma ve durum §3 kendi izinde. Başka tetiğin yazımı
-- (pg_trigger_depth() > 1) ve FK kaskadı ayrıca yazılmaz (§1b ile aynı kural). Etkinlik yoklaması (yalnız last_active_at) 'debug'.
-- İz yazılamazsa yazım DURUR (§1b gibi: izsiz yazım olmaz). Tetik gövdesinde hata verebilecek dönüşüm yok: JWT metni jsonb'ye
-- çevrilmez, düzenli ifadeyle okunur (bozuk ayar yazımı durdurmaz, yol 'dogrudan' olur).
create or replace function sunucu_yazim_izi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_satir jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_eski  jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) end;
  v_bit   integer := case tg_op when 'INSERT' then 4 when 'DELETE' then 8 else 16 end;
  v_uid   uuid := auth.uid();
  v_sahip uuid;
  v_ref   uuid;
  v_alan  text[];
  v_var   boolean;
  v_jwt   text;
  v_yol   text;
  v_kim   text;
  fk      record;
begin
  if pg_trigger_depth() > 1 then return null; end if;      -- başka tetiğin yazımı: asıl hareket zaten izde
  if (tg_table_name = 'chat_messages' and tg_op = 'INSERT') or (tg_table_name = 'chat_sessions' and tg_op = 'DELETE')
     or (tg_table_name = 'batches' and tg_op = 'INSERT') then
    return null;                                            -- §1 · §2 · §3 kendi izinde
  end if;
  if v_uid is not null and exists (select 1 from pg_trigger t where t.tgrelid = tg_relid and t.tgname = 'app_yazim_izi_trg'
                                     and t.tgenabled <> 'D' and (t.tgtype & v_bit) <> 0) then
    return null;                                            -- kullanıcı oturumu: §1b bu tablo × işlemi izliyor
  end if;

  -- FK kaskadı (§1b ile aynı): ebeveyn artık yoksa bu silme ebeveynin silinmesidir.
  if tg_op = 'DELETE' then
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'c' and cardinality(c.conkey) = 1
    loop
      if v_satir->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_satir->>fk.col;
        if not v_var then return null; end if;
      end if;
    end loop;
  end if;

  if tg_op = 'UPDATE' then
    select coalesce(array_agg(y.k order by y.k), '{}') into v_alan
      from jsonb_each(v_satir) y(k, v)
     where v_eski->y.k is distinct from y.v
       and y.k <> 'updated_at'
       and not (tg_table_name = 'batches' and y.k = 'status');   -- durum değişimi §3'te (eski · yeni ile)
    for fk in select c.confrelid::regclass as ebeveyn, pa.attname as ecol, ca.attname as col,
                     format_type(pa.atttypid, pa.atttypmod) as tip
                from pg_constraint c
                join pg_attribute ca on ca.attrelid = c.conrelid  and ca.attnum = c.conkey[1]
                join pg_attribute pa on pa.attrelid = c.confrelid and pa.attnum = c.confkey[1]
               where c.conrelid = tg_relid and c.contype = 'f' and c.confdeltype = 'n' and cardinality(c.conkey) = 1
    loop
      if fk.col = any(v_alan) and v_satir->>fk.col is null and v_eski->>fk.col is not null then
        execute format('select exists (select 1 from %s where %I = ($1)::%s)', fk.ebeveyn, fk.ecol, fk.tip)
           into v_var using v_eski->>fk.col;
        if not v_var then v_alan := array_remove(v_alan, fk.col::text); end if;
      end if;
    end loop;
    if cardinality(v_alan) = 0 then return null; end if;
  end if;

  v_sahip := case tg_table_name
               when 'owners'      then (v_satir->>'id')::uuid
               when 'batch_leads' then (select b.owner_id from batches b where b.id = (v_satir->>'batch_id')::uuid)
               else case when v_satir ? 'owner_id' then (v_satir->>'owner_id')::uuid end
             end;
  if v_uid is not null then v_sahip := coalesce(v_sahip, current_owner_id()); end if;
  if v_sahip is not null and not exists (select 1 from owners o where o.id = v_sahip) then
    return null;                                            -- sahip silinirken (KVKK imhası) iz yazılmaz, silme durmaz
  end if;

  v_ref := case
             when tg_table_name = 'batch_leads' then (v_satir->>'batch_id')::uuid
             when (v_satir->>'id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (v_satir->>'id')::uuid
           end;

  if v_uid is not null then
    perform log_event(
      v_sahip, 'app.yazim', v_ref,
      jsonb_build_object('tablo', tg_table_name,
                         'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end)
        || case when tg_op = 'UPDATE' then jsonb_build_object('alan', to_jsonb(v_alan)) else '{}'::jsonb end,
      'owner', case when tg_op = 'DELETE' then 'warn' else 'info' end);
    return null;
  end if;

  -- KİM: API anahtarıyla gelen yazımın JWT rolü (PostgREST: request.jwt.claims ya da eski request.jwt.claim.role);
  -- JWT yoksa doğrudan bağlantının oturum rolü. Metin jsonb'ye çevrilmez: bozuk ayar yazımı durdurmaz.
  v_jwt := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''),
                    substring(coalesce(current_setting('request.jwt.claims', true), '') from '"role"\s*:\s*"([a-z_]{1,40})"'));
  v_yol := case when v_jwt = 'service_role' then 'api' when v_jwt = 'anon' then 'ziyaretci'
                when v_jwt is null then 'dogrudan' else 'diger' end;
  v_kim := coalesce(v_jwt, session_user::text);
  if v_kim !~ '^[a-z_][a-z0-9_]{0,62}$' then v_kim := null; end if;

  perform log_event(
    v_sahip, 'sunucu.yazim', v_ref,
    jsonb_build_object('tablo', tg_table_name,
                       'islem', case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'degistir' else 'sil' end,
                       'yol', v_yol)
      || case when v_kim is not null then jsonb_build_object('kim', v_kim) else '{}'::jsonb end
      || case when tg_op = 'UPDATE' then jsonb_build_object('alan', to_jsonb(v_alan)) else '{}'::jsonb end,
    'system',
    case when tg_op = 'DELETE' then 'warn'
         when tg_op = 'UPDATE' and v_alan <@ array['last_active_at']::text[] then 'debug'
         else 'info' end);
  return null;
end $$;

revoke all on function sunucu_yazim_izi() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
      -- /app (§1b) ile ortak
      'owners', 'owner_compliance', 'channels', 'leads', 'messages', 'batch_leads', 'offers', 'batches', 'upgrade_requests',
      'chat_sessions', 'chat_messages',
      -- yalnız sunucunun yazdığı
      'site_audits', 'wa_link_codes', 'email_suppressions', 'iys_consents', 'iys_queue', 'system_replies', 'channel_suppressions',
      'wa_sessions']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists sunucu_yazim_izi_trg on public.%I', t);
      execute format('create trigger sunucu_yazim_izi_trg after insert or update or delete on public.%I '
                     'for each row execute function sunucu_yazim_izi()', t);
    end if;
  end loop;
end $$;

-- Sahipsiz sunucu izi yalnız Recla'nın kendi hesabında (ayar satırı 'recla'); öteki kiracı görmez.
drop policy if exists events_recla_sahipsiz_select on events;
create policy events_recla_sahipsiz_select on events
  for select to authenticated
  using (owner_id is null and type = 'sunucu.yazim' and recla_hesabi_mi());


do $$ begin raise notice '0090 ✅ /app kaynak izi: komut → events (içeriksiz) · /app tablo yazımları (değersiz) · oturum silme · iş durumu · sunucu yazımları (19 tablo, değersiz) · ayar satırı · Realtime · iki okuyucu'; end $$;
