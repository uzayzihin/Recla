-- ============================================================================
-- 0090 — /app KAYNAK İZİ: kullanıcının /app'teki her komutu, Recla'nın her cevabı, oturum silme ve iş durumu denetim
--        günlüğüne (events) · Realtime · kiracıya kilitli iki okuyucu (kaynak_izi_oku · app_robot_hareket_oku)
-- ============================================================================
-- TASLAK · UYGULANMADI. Canlıya uygulamak ayrı "evet" ister (şef/kullanıcı). Numara: main'de son 0088, PR #115 0089'u tutuyor;
-- birleşme sırasında çakışırsa yeniden sayılır.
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
--   2 · app_oturum_silme_izi(): chat_sessions DELETE → 'app.oturum_silindi' (silinen mesaj sayısı). Silme de harekettir.
--       Sahip silinirken (owners → chat_sessions kaskadı) iz yazılmaz: sahip satırı yoktur, KVKK imhası durmaz (0053 §3).
--   3 · is_durum_izi(): batches INSERT / status değişimi → 'is.durum' (eski · yeni: batch_status kümesi, serbest metin yok).
--   4 · events → supabase_realtime, SÜTUN LİSTESİYLE (id · owner_id · type · actor · severity · created_at): payload yayına girmez.
--       Realtime'ın sütun listesine uyduğu ████ ölçülmedi; istemci olayı yalnız "yeniden oku" tetiği sayar, satırı basmaz.
--   5 · Yetki temizliği: anon events'e hiç dokunmaz; authenticated yalnız SELECT (TRUNCATE · TRIGGER · REFERENCES geri alınır).
--   6 · kaynak_izi_oku(p_once, p_n): SECURITY INVOKER (RLS uygulanır) + açık kiracı süzgeci. payload DÖNMEZ (n8n olaylarında
--       e-posta/telefon olabilir); yalnız id · zaman · tür · aktör · ciddiyet · atlanan kontrol sayısı · ref + son_hareket + simdi.
--   7 · app_robot_eslesme + app_robot_hareket_oku(n): Recla robot defteri yalnız EŞLENMİŞ hesapta görünür (sözleşme §4 KARAR-f).
--       Sözleşme "robot_hareket_musteri.owner_id" diyordu; o tablonun kod CHECK'i 'recla'yı dışlıyor (0083:159), bu yüzden
--       eşleme ayrı tabloda. Satır YAZILMAZ: hangi hesabın eşleneceği şef kararı (owners kimliği ████). Eşleme yoksa okuyucu
--       {"eslesme": false} döner, satır 0. Okuyucu robot_hareket_sahip_oku'nun cevabından yalnız kapalı kümeli alanları taşır
--       (zaman · robot · tur · sonuc · etiket · tr · kanit_yolu + son_yazim · kosan); ozet, pr, sahip, musteri_adlari ÇIKMAZ.
--
-- NASIL DOĞRULANIR
--   yerel: node --test test/app-kaynak-izi.test.mjs (PG16: shim + 0001…0088 + bu dosya; T1-T20 + kırmızı mutasyonlar)
--   canlı (uygulandıktan sonra, salt okuma):
--     select pubname, tablename, attnames from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'events';
--     select grantee, privilege_type from information_schema.role_table_grants where table_name = 'events'
--       and grantee in ('anon','authenticated');                                  → yalnız authenticated · SELECT
--     select count(*) from events where type like 'app.%';                         → /app'te bir komut yazınca artar
--
-- ROLLBACK (sıra önemli; yazılmış events satırları KALIR, ekle-yalnız)
--   drop function if exists app_robot_hareket_oku(integer); drop table if exists app_robot_eslesme;
--   drop function if exists kaynak_izi_oku(bigint, integer);
--   drop trigger if exists is_durum_izi_trg on batches;              drop function if exists is_durum_izi();
--   drop trigger if exists app_oturum_silme_izi_trg on chat_sessions; drop function if exists app_oturum_silme_izi();
--   drop trigger if exists app_komut_izi_trg on chat_messages;        drop function if exists app_komut_izi();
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
      jsonb_build_object('mesaj', (select count(*) from chat_messages m where m.session_id = old.id)),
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


-- ── 6 · okuyucu: senin izin ─────────────────────────────────────────────────
-- p_once: bu id'den ESKİ satırlar (sayfalama; null = en yeni). p_n: 1-200.
create or replace function kaynak_izi_oku(p_once bigint default null, p_n integer default 50)
returns jsonb
language sql
stable
security invoker
set search_path = public, pg_catalog
as $$
  with ayar as (select least(greatest(coalesce(p_n, 50), 1), 200) as n, now() as simdi, current_owner_id() as sahip),
  sec as (
    select e.id, e.created_at, e.type, e.actor, e.severity, e.ref_id,
           coalesce(array_length(e.checks_skipped, 1), 0) as atlanan
      from events e, ayar a
     where e.owner_id = a.sahip
       and (p_once is null or e.id < p_once)
     order by e.id desc
     limit (select n from ayar))
  select jsonb_build_object(
    'surum', 1,
    'simdi', (select simdi from ayar),
    'son_hareket', (select max(e.created_at) from events e, ayar a where e.owner_id = a.sahip),
    'satirlar', coalesce((select jsonb_agg(jsonb_build_object(
                   'id', s.id, 'zaman', s.created_at, 'tur', s.type, 'aktor', s.actor, 'ciddiyet', s.severity,
                   'ref', s.ref_id, 'atlanan', s.atlanan) order by s.id desc) from sec s), '[]'::jsonb));
$$;

revoke all on function kaynak_izi_oku(bigint, integer) from public, anon;
grant execute on function kaynak_izi_oku(bigint, integer) to authenticated, service_role;


-- ── 7 · okuyucu: Recla robot defteri, yalnız eşlenmiş hesapta ───────────────
create table if not exists app_robot_eslesme (
  owner_id   uuid primary key references owners(id) on delete cascade,
  sahip      text not null check (sahip ~ '^[a-z][a-z0-9-]{1,39}$'),
  created_at timestamptz not null default now()
);
alter table app_robot_eslesme enable row level security;
revoke all on table app_robot_eslesme from public, anon, authenticated;
grant select, insert, update, delete on table app_robot_eslesme to service_role;
-- Eşleme satırı BU GÖÇTE YAZILMAZ (KARAR-f). Şef kararıyla, service_role:
--   insert into app_robot_eslesme (owner_id, sahip) values ('<owners.id>', 'recla');

create or replace function app_robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with es as (select e.sahip from app_robot_eslesme e where e.owner_id = current_owner_id()),
  h as (select robot_hareket_sahip_oku((select sahip from es), least(greatest(coalesce(n, 30), 1), 100)) as j)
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
  end;
$$;

revoke all on function app_robot_hareket_oku(integer) from public, anon;
grant execute on function app_robot_hareket_oku(integer) to authenticated, service_role;

do $$ begin raise notice '0090 ✅ /app kaynak izi: komut → events (içeriksiz) · oturum silme · iş durumu · Realtime · iki okuyucu'; end $$;
