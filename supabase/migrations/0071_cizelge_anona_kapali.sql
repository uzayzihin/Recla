-- ============================================================================
-- 0071 — ÇİZELGE ANONA KAPANIR  ⛔ 0070'İN EKSİK BIRAKTIĞI DELİK
-- ============================================================================
-- 0070 kiracı kilidini kurdu ve "anon'un zaten execute izni yok" varsaydı.
-- VARSAYIM YANLIŞTI. Denetim:
--
--   has_function_privilege('anon', 'zaman_cizelgesi', 'EXECUTE') → TRUE
--   has_function_privilege('anon', 'son_hareket',     'EXECUTE') → TRUE
--
-- Sebep: `revoke all ... from public` **PUBLIC sözde-rolünü** iptal eder,
-- `anon`'a AYRICA verilmiş doğrudan izni iptal ETMEZ. Şemada bir yerde
-- `grant execute on all functions in schema public to anon` çalışmış.
-- `create or replace` da ACL'i korur — yani her yeni sürüm izni taşır.
--
-- Sonuç: 0070'ten sonra bile GİRİŞ YAPMAMIŞ bir ziyaretçi, anon anahtarıyla
-- (ki o anahtar index.html'de herkese açık) bir owner id'si bilirse o
-- işletmenin çizelgesini okuyabiliyordu — 0070'in kuralı anon'da
-- `auth.uid() is null` dalına düşüp p_owner'a GÜVENİYORDU.
--
-- Bu 0070'ten daha kötü bir delikti ve onu ben açtım.
--
-- İKİ KATMANLI KAPATMA (biri yeterli değil, ikisi de kurulur):
--   1. İzin katmanı  → anon'dan execute AÇIKÇA geri alınır
--   2. Mantık katmanı→ anon rolü çözücüde NULL'a düşer; izin bir gün
--                      yanlışlıkla geri verilse bile veri gelmez
-- ============================================================================

-- ── 1. KATMAN: izin ────────────────────────────────────────────────────────
revoke execute on function zaman_cizelgesi(uuid, int)  from anon;
revoke execute on function son_hareket(uuid)           from anon;
revoke execute on function rc_cizelge_sahibi(uuid)     from anon;


-- ── 2. KATMAN: mantık — izin geri gelse bile veri gelmez ───────────────────
create or replace function rc_cizelge_sahibi(p_owner uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case
           -- ⛔ anonim ziyaretçi: hiçbir kiracı. p_owner asla dinlenmez.
           when auth.role() = 'anon'   then null
           -- giriş yapmış son kullanıcı: yalnız kendi kiracısı
           when auth.uid() is not null then current_owner_id()
           -- service_role / bakım oturumu (JWT yok): p_owner'a güvenilir
           else p_owner
         end;
$$;

comment on function rc_cizelge_sahibi(uuid) is
  '0071: çizelge kiracı kilidi. anon → NULL (izin geri verilse bile veri yok).
   Giriş yapmış kullanıcı → current_owner_id(). JWT yoksa (service_role /
   bakım) → p_owner. 0070''de anon dalı eksikti.';

revoke all on function rc_cizelge_sahibi(uuid) from public;
revoke execute on function rc_cizelge_sahibi(uuid) from anon;
grant execute on function rc_cizelge_sahibi(uuid) to authenticated, service_role;


-- ---------------------------------------------------------------------------
-- DOĞRULAMA — dört ayrı bağlam, dördü de kanıtlanır
-- ---------------------------------------------------------------------------
do $$
declare
  kurban uuid; saldirgan_uid uuid;
  n int; sahip uuid; gercek int;
begin
  select o.id into kurban from owners o
   where exists (select 1 from leads l where l.owner_id = o.id)
   order by (select count(*) from leads l where l.owner_id = o.id) desc limit 1;
  select o.auth_user_id into saldirgan_uid from owners o
   where o.auth_user_id is not null and o.id <> kurban limit 1;

  if kurban is null then
    raise notice '0071 ⚠ veri olan owner yok — izinler kuruldu, sızıntı testi ATLANDI.';
    return;
  end if;

  -- referans: servis bağlamında kurbanın gerçek satır sayısı
  select count(*) into gercek from zaman_cizelgesi(kurban, 3650);
  if gercek = 0 then raise exception '0071 KURULUM HATASI — kurbanın satırı yok'; end if;

  -- (1) ⛔ İZİN KATMANI: anon artık çağıramamalı
  if has_function_privilege('anon', 'zaman_cizelgesi(uuid,int)', 'EXECUTE') then
    raise exception '0071 BAŞARISIZ — anon hâlâ zaman_cizelgesi çağırabiliyor';
  end if;
  if has_function_privilege('anon', 'son_hareket(uuid)', 'EXECUTE') then
    raise exception '0071 BAŞARISIZ — anon hâlâ son_hareket çağırabiliyor';
  end if;

  -- (2) ⛔ MANTIK KATMANI: anon rolünde çözücü NULL vermeli
  perform set_config('request.jwt.claims',
    json_build_object('role','anon')::text, true);
  select rc_cizelge_sahibi(kurban) into sahip;
  if sahip is not null then
    raise exception '0071 BAŞARISIZ — anon bağlamında çözücü % döndü, null bekleniyordu', sahip;
  end if;
  select count(*) into n from zaman_cizelgesi(kurban, 3650);
  if n <> 0 then
    raise exception '0071 BAŞARISIZ — anon bağlamında % satır sızdı', n;
  end if;

  -- (3) giriş yapmış BAŞKA kullanıcı hâlâ göremiyor (0070 gerilemesi olmasın)
  if saldirgan_uid is not null then
    perform set_config('request.jwt.claims',
      json_build_object('sub', saldirgan_uid::text, 'role','authenticated')::text, true);
    select count(*) into n from zaman_cizelgesi(kurban, 3650);
    if n <> 0 then
      raise exception '0071 BAŞARISIZ — 0070 geriledi: başka kullanıcı % satır gördü', n;
    end if;
  end if;

  -- (4) servis bağlamı bozulmamalı
  perform set_config('request.jwt.claims', '', true);
  select count(*) into n from zaman_cizelgesi(kurban, 3650);
  if n <> gercek then
    raise exception '0071 BAŞARISIZ — servis bağlamı bozuldu: % yerine %', gercek, n;
  end if;

  raise notice '0071 ✅ anon: izin yok + mantık null · başka kullanıcı: 0 satır · servis: % satır', n;
end $$;


-- ---------------------------------------------------------------------------
-- NOT — anon'un çağırabildiği diğer security definer fonksiyonlar denetlendi:
--   motor_kurallari · motor_listesi   → BİLEREK açık (0066: robotun kuralları
--                                       giriş yapmadan da görünmeli)
--   ret_al · ret_durum                → BİLEREK açık, token ile korunuyor
--                                       (ret bağlantısı giriş istemez — m.9/4)
--   iys_enqueue_from_suppression      → `returns trigger`; tetikleyici dışında
--                                       çağrılırsa Postgres reddeder. Zararsız.
-- Kiracı verisi sızdıran başka anon fonksiyonu YOK.
-- ---------------------------------------------------------------------------
