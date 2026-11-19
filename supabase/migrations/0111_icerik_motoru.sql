-- ============================================================================
-- 0111 · İçerik üretim motoru · /app/sistem/icerik → kuyruk (engine_runs) → EC2 işçisi → /app (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- Söz (The Reader, 18 Kas 2026, birebir): «sistemi sunucuya taşıyalım zaten recla websitesinin altında bir sayfa açalım
-- İçerik üretim motoru diye» · K1 «1 evet» (ekran /app/sistem/icerik) · K4 «şimdilik doğrudan mcp gibi sunucuda claude desktop
-- yada clı varmış gibi yapalım istek geldiğinde chat açıp konusturalım».
-- Plan: Bilinc/orkestra/plan-anlik/20261117-PAYLASIM-PROTOTIP/SUNUCU-PLANI.md §3.2 A, §3.5 A, §4 adım 8. İş kaydı: uzayzihin/recla-bilinc#262.
-- Uygulama: The Reader `dagit.sh` ile (dagitim-betigi-kullanici); bu dosya yalnız yazılır.
--
-- Kararlar [TÜRETİLDİ, ders kapsamıyor — SUNUCU-PLANI §5 "Higgsfield, Meta, kuyruk, sır kasası için ders yok"]:
--  · YENİ KUYRUK TABLOSU AÇILMAZ (0105 §M2): istekler engine_runs'ta engine = 'icerik'.
--      subject_type 'icerik_sohbet' (subject_id = sohbet oturumu; oturum başına aynı anda tek açık/çalışan mesaj)
--      subject_type 'icerik_eylem'  (ekrandaki insanın bir köprü aracını çalıştırması; subject_id = istek kimliği)
--    'calisiyor' durumu artık geo ve icerik'te (0105'te yalnız geo idi). 0105 canlıya uygulanmamış olabilir: sütunlar ve
--    kısıtlar burada da "if not exists / drop + add" ile kurulur, 0105'in değerleri korunur.
--  · ÇOK KİRACILI (The Reader 19 Kas: «evet tabiki de herkes kendi hesabina uretip kendi hesabinda paylasacak» · «olum sayfaya
--    birini sokmak icin neden yonetici yapiyon mal misin normal uye olarak girsinler» · vizyon 23-VIZYON V1 «video üretip atmaya
--    kadar»): her girişli kullanıcı kendi işletmesinde (current_owner_id) kullanır. Anahtar (icerik_baglanti), durum (icerik_durum),
--    aç/kapat (icerik_isletme) ve işler işletme başınadır; başka işletmenin satırı görünmez. Yönetici rolü bu ekranı açmaz.
--    Kontrol yalnız yusuf@recla.app (The Reader 19 Kas «kontrol sadece yusuf@recla.app te olacak»): platform geneli DUR
--    (platform_flags icerik_enabled) yalnız icerik_platform_dur ile ve yalnız pcs_yonetici_mi().
--  · EK MOTOR (The Reader 19 Kas: «Recla karsilayacak ama bu bir upsell ekstra motor olarak satilacak The Cycle - Attention &
--    MONEY IN sistemini once recla icin (recla once recla icin calisir) ... kullanicilarina (is ortaklarina yani musterilerine)
--    upsell yapacagi cycle evresinde motor olarak satacak»; 25-CANLI-PLAN m8 Upsell): içerik motorunu Recla'nın kendi işletmesi
--    (yönetici hesabının) her zaman kullanır; müşteri işletmesi yalnız isletme_motorlari'nda 'icerik' motoru açıksa. Motor iki
--    yoldan açılır (The Reader 19 Kas: «motorlar hem satin alinarak acilabilir hem de yusuf@recla.app hesabindan ... bir baska
--    normal uye is ortagi hesabina atanabilir»): satın alma (isletme_motoru_satin_alindi, yalnız sunucu: ödeme bildirimi) ya da
--    yönetici ataması (isletme_motoru_ayarla, yalnız pcs_yonetici_mi). Maliyet (Claude, Higgsfield) Recla'da; işletme payları aşağıda.
--  · Paylaşım onayı mevcut onay sisteminde (0095), yeni tür/enum yok: işçi onay_iste(owner, 'icerik_paylas', …) açar,
--    ekip ekrandan ya da Web Push'tan onay_karar verir, işçi onay_tuket true dönmeden köprünün onayla aracını çağırmaz.
--    Bu yüzden 'onayla' ekrandan eylem olarak istenemez; paylaşım kipini "bekleyenleri onaylanmış say" ile kapatmak da istenemez.
--    Öteki eylemler (paylas, paylasim_kipi, saati_degistir, saat_kaldir, uretimi_yeniden_gonder …) ekrandaki insanın kendi
--    kararıdır; paylas onay isteyen hesapta yalnız onay sisteminden onaylanmış videoyu gönderir (köprü denetler; işçi listeyi
--    ikinci kez denetler: tools/paylasim/isci.mjs EYLEM_IZIN).
--    onay_karar owner'a bağlıdır (current_owner_id = patron): işçi onayı işin işletmesinde açar, o işletmenin patronu verir.
--  · DUR: platform_flags 'icerik_enabled' (yoksa açık; yalnız yönetici, icerik_platform_dur) ve işletme başına icerik_isletme.acik
--    (kullanıcı kendi sistemini icerik_dur ile kapatır). Kapalıysa işçi iş almaz, takvim ve onay turu durur,
--    ekran yeni istek yazamaz. owners.robot_active = false ya da paused_at dolu işletmenin işi de alınmaz (0105 süzgeci).
--  · Başsız Claude (claude -p) köprüyü PAYLASIM_BASSIZ=1 ile açar: onaylı araçlar ve takvimi_isle kapalı (tools/paylasim/README.md).
--  · Durum anlık görüntüsü icerik_durum (işletme başına bir satır): işçinin o işletmedeki durum.json'u. Ekran okur; işçi açılışta diski boşsa geri yükler.
--    Yazım sayacı geri gitmez (bayat işçi yeni durumu ezemez).
--  · Sohbet akışı icerik_parcalar: claude -p stream-json olayları, istek başına sıra; parça en çok 64 KB, istek başına 2.000 parça.
--  · Tavanlar (haftalık plan sınırını korur): günde en çok 200 sohbet mesajı ve 500 eylem; çalışan iş 30 dk'da bitmezse failed.
--  · Video: özel bucket icerik-video (herkese kapalı, 300 MB, yalnız mp4). Politikası yok: yalnız service_role; ekran işçinin
--    anlık görüntüye yazdığı imzalı adresle görür.
--  · Yükleme (hedef 4, The Reader 18 Kas: «bir video attıgımda çıkartabilsin»): özel bucket icerik-yukleme (herkese kapalı,
--    50 MB = Supabase'in varsayılan genel sınırı; proje sınırı ölçülemedi, 18 Kas: yönetim jetonunda storage_config_read yok;
--    mp4/mov/webm/m4v). PCS yöneticisi yalnız kendi klasörüne (<auth.uid()>/…) EKLER ve yalnız onu görür; üzerine yazma
--    ve silme yok (yalnız service_role). Ekran yükler → icerik_eylem_iste('yuklenen_ekle', {nesne}) → işçi indirir, kovadan kaldırır,
--    köprü bulunanlara ekler; sohbet karelere bakıp istemi çıkarır.
--  · Doğrudan yazım 0: ekip tablolara yazamaz; her değişiklik security definer RPC ile ve events'e iz bırakır. Silme yok
--    (istek çıktısı icerik işinde en çok 256 KB; parça ve çıktı büyümesi izlenir, arşiv sonra).
--  · Sıra: 0105 bu göçten SONRA uygulanırsa engine_runs kısıtlarını daraltır; o durumda 0111 yeniden koşulur (yeniden koşulabilir).
-- ============================================================================

-- ── 1 · engine_runs: icerik türü (0105'in değerleri korunur) ─────────────────
alter table engine_runs
  add column if not exists basladi_at timestamptz,
  add column if not exists bitti_at   timestamptz,
  add column if not exists kosucu     text;

alter table engine_runs drop constraint if exists engine_runs_engine_check;
alter table engine_runs add constraint engine_runs_engine_check check (engine in
  ('offer','list','outreach','call','delivery','measure','frame','prototype','swarm','legal','geo','icerik'));

alter table engine_runs drop constraint if exists engine_runs_status_check;
alter table engine_runs add constraint engine_runs_status_check check (status in
  ('open','passed','failed','skipped','overridden','calisiyor','insan'));

alter table engine_runs drop constraint if exists engine_runs_subject_type_check;
alter table engine_runs add constraint engine_runs_subject_type_check check (subject_type in
  ('offer','lead','batch','campaign','call','system','geo_profil','icerik_sohbet','icerik_eylem'));

-- 'calisiyor' / 'insan' yalnız kuyruk motorlarında (öteki motorların yaşam döngüsü değişmez).
alter table engine_runs drop constraint if exists engine_runs_geo_durum_check;
alter table engine_runs add constraint engine_runs_geo_durum_check
  check (status not in ('calisiyor','insan') or engine in ('geo','icerik'));

alter table engine_runs drop constraint if exists engine_runs_icerik_tur_check;
alter table engine_runs add constraint engine_runs_icerik_tur_check
  check (engine <> 'icerik' or subject_type in ('icerik_sohbet','icerik_eylem'));

alter table engine_runs drop constraint if exists engine_runs_icerik_cikti_check;
alter table engine_runs add constraint engine_runs_icerik_cikti_check
  check (engine <> 'icerik' or octet_length(output::text) <= 262144);

create index if not exists engine_runs_icerik_kuyruk_idx
  on engine_runs (created_at) where engine = 'icerik' and status = 'open';
-- Oturum başına aynı anda tek açık/çalışan sohbet mesajı (claude -p oturumu sırayla sürer).
create unique index if not exists engine_runs_icerik_oturum_uniq
  on engine_runs (subject_id) where engine = 'icerik' and subject_type = 'icerik_sohbet' and status in ('open','calisiyor');

-- Eski tek işletmeli 0111 bir ortama uygulandıysa (icerik_durum.id, icerik_baglanti pk tur) tablolar silinmez, kenara taşınır.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'icerik_durum' and column_name = 'id') then
    alter table icerik_durum rename to icerik_durum_tek_isletme;
  end if;
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'icerik_baglanti')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'icerik_baglanti' and column_name = 'owner_id') then
    alter table icerik_baglanti rename to icerik_baglanti_tek_isletme;
  end if;
end $$;

-- ── 2 · icerik_durum: işçinin durum.json anlık görüntüsü (işletme başına bir satır) ──
create table if not exists icerik_durum (
  owner_id       uuid primary key references owners(id) on delete cascade,
  durum          jsonb not null check (jsonb_typeof(durum) = 'object' and octet_length(durum::text) <= 4194304),
  yazim_no       bigint not null default 0 check (yazim_no >= 0),
  isci           text not null check (isci ~ '^[a-z0-9][a-z0-9._-]{1,40}$'),
  guncellendi_at timestamptz not null default now()
);

-- ── 3 · icerik_parcalar: sohbet akışı (claude -p stream-json olayları) ──────
create table if not exists icerik_parcalar (
  run_id     uuid not null references engine_runs(id) on delete cascade,
  sira       integer not null check (sira between 0 and 1999),
  veri       jsonb not null check (octet_length(veri::text) <= 65536),
  created_at timestamptz not null default now(),
  primary key (run_id, sira)
);

-- İşletmenin kendi aç/kapat anahtarı (satır yoksa açık).
create table if not exists icerik_isletme (
  owner_id       uuid primary key references owners(id) on delete cascade,
  acik           boolean not null default true,
  neden          text check (char_length(neden) <= 300),
  guncelleyen    uuid,
  guncellendi_at timestamptz not null default now()
);
alter table icerik_isletme enable row level security;
revoke all on icerik_isletme from anon, authenticated;
grant select, insert, update, delete on icerik_isletme to service_role;

alter table icerik_durum    enable row level security;
alter table icerik_parcalar enable row level security;
revoke all on icerik_durum, icerik_parcalar from anon, authenticated;
grant select, insert, update, delete on icerik_durum, icerik_parcalar to service_role;
-- authenticated için politika yok: ekip yalnız aşağıdaki RPC'lerle okur.

-- ── 4 · Ekip kapısı ─────────────────────────────────────────────────────────
-- Ekran ve yükleme kapısı: girişli ve kendi işletmesi olan herkes (normal kullanıcı; yönetici rolü gerekmez).
create or replace function icerik_kullanabilir_mi() returns boolean
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  return auth.uid() is not null and current_owner_id() is not null and isletme_motoru_var_mi(current_owner_id(), 'icerik');
end $$;

-- Kapı: oturumdaki kullanıcının kendi işletmesini döndürür; bütün ekran RPC'leri yalnız bu işletmenin satırına dokunur.
create or replace function icerik_kapisi() returns uuid
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := current_owner_id();
begin
  if auth.uid() is null or v_owner is null then
    raise exception 'icerik: giriş ve işletme gerekir' using errcode = 'insufficient_privilege';
  end if;
  if not isletme_motoru_var_mi(v_owner, 'icerik') then
    raise exception 'icerik: bu işletmede içerik motoru açık değil (ek motor)' using errcode = 'insufficient_privilege';
  end if;
  return v_owner;
end $$;

-- Recla'nın kendi işletmesi: yönetici hesabının (pcs_yoneticiler, 0112 ile yalnız domain sahibi) işletmesi. Tavanlarda ortak havuzun
-- dışındadır ve tam paya sahiptir; öteki işletmeler ortak havuzu paylaşır (denetçi r2 B2). İşçi de bununla ayırır.
create or replace function icerik_yonetici_isletmesi_mi(p_owner_id uuid) returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (select 1 from owners o join pcs_yoneticiler y on y.kullanici_id = o.auth_user_id and y.aktif where o.id = p_owner_id)
$$;

-- Ek motorlar (upsell): hangi işletmede hangi motor açık. Satırı yalnız yönetici RPC'si ve service_role yazar; kullanıcı okuyamaz,
-- kendi motorlarını isletmemin_motorlari ile görür. Silme yok: kapatılan motor durum='kapali' olur.
create table if not exists isletme_motorlari (
  owner_id       uuid not null references owners(id) on delete cascade,
  motor          text not null check (motor in ('icerik')),
  durum          text not null default 'aktif' check (durum in ('aktif', 'kapali')),
  kaynak         text not null default 'atama' check (kaynak in ('atama', 'satin_alma')),
  odeme_ref      text check (char_length(odeme_ref) <= 120),
  baslangic      timestamptz not null default now(),
  bitis          timestamptz,
  not_metni      text check (char_length(not_metni) <= 300),
  veren          uuid,
  guncellendi_at timestamptz not null default now(),
  primary key (owner_id, motor)
);
alter table isletme_motorlari enable row level security;
revoke all on isletme_motorlari from anon, authenticated;
grant select, insert, update on isletme_motorlari to service_role;

-- Motor bu işletmede kullanılabilir mi: Recla'nın kendi işletmesi her zaman; öteki işletmeler satın alınmış (açık, süresi dolmamış) motorla.
create or replace function isletme_motoru_var_mi(p_owner_id uuid, p_motor text) returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select p_owner_id is not null and (icerik_yonetici_isletmesi_mi(p_owner_id) or exists (
    select 1 from isletme_motorlari m where m.owner_id = p_owner_id and m.motor = p_motor and m.durum = 'aktif'
       and (m.bitis is null or m.bitis > now())))
$$;

-- Yönetici (yalnız pcs_yonetici_mi; tek yönetici yusuf@recla.app) satış sonrası motoru açar ya da kapatır; olay izi bırakır.
create or replace function isletme_motoru_ayarla(p_owner_id uuid, p_motor text, p_acik boolean, p_bitis timestamptz default null, p_not text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null or not pcs_yonetici_mi() then
    raise exception 'motor: yalnız yönetici açar ya da kapatır' using errcode = 'insufficient_privilege';
  end if;
  if p_motor is null or p_motor not in ('icerik') or p_acik is null then
    raise exception 'motor: tür icerik, açık true|false' using errcode = 'invalid_parameter_value';
  end if;
  if not exists (select 1 from owners o where o.id = p_owner_id) then
    raise exception 'motor: işletme yok' using errcode = 'no_data_found';
  end if;
  insert into isletme_motorlari (owner_id, motor, durum, kaynak, baslangic, bitis, not_metni, veren, guncellendi_at)
  values (p_owner_id, p_motor, case when p_acik then 'aktif' else 'kapali' end, 'atama', now(), p_bitis,
          left(nullif(btrim(coalesce(p_not, '')), ''), 300), auth.uid(), now())
  on conflict (owner_id, motor) do update set durum = excluded.durum, bitis = excluded.bitis, not_metni = excluded.not_metni,
       veren = excluded.veren, guncellendi_at = now(),
       kaynak = case when excluded.durum = 'aktif' then 'atama' else isletme_motorlari.kaynak end,
       odeme_ref = case when excluded.durum = 'aktif' then null else isletme_motorlari.odeme_ref end, -- atamada ödeme izi taşınmaz (r4 Ö2)
       baslangic = case when isletme_motorlari.durum = 'kapali' and excluded.durum = 'aktif' then now() else isletme_motorlari.baslangic end;
  perform log_event(p_owner_id, 'motor.ayar', null, jsonb_build_object('motor', p_motor, 'acik', p_acik, 'bitis', p_bitis), 'owner', 'info');
  return case when p_acik then 'acik' else 'kapali' end;
end $$;

-- Satın alma: ödeme onaylanınca sunucu (service_role; Stripe bildirimi) açar. Kullanıcı ve yönetici çağıramaz (ödeme kaydı sunucuda).
create or replace function isletme_motoru_satin_alindi(p_owner_id uuid, p_motor text, p_bitis timestamptz, p_odeme_ref text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_motor is null or p_motor not in ('icerik') then raise exception 'motor: tür icerik' using errcode = 'invalid_parameter_value'; end if;
  if nullif(btrim(coalesce(p_odeme_ref, '')), '') is null then raise exception 'motor: ödeme kaydı gerekir' using errcode = 'invalid_parameter_value'; end if;
  if p_bitis is null or p_bitis <= now() then raise exception 'motor: satın almada bitiş gelecekte olmalı' using errcode = 'invalid_parameter_value'; end if;
  -- Aynı ödeme bildirimi ikinci kez gelirse hiçbir şey değişmez (r4 Ö2).
  if exists (select 1 from isletme_motorlari m where m.owner_id = p_owner_id and m.motor = p_motor and m.odeme_ref = left(p_odeme_ref, 120)) then
    return 'zaten';
  end if;
  if not exists (select 1 from owners o where o.id = p_owner_id) then raise exception 'motor: işletme yok' using errcode = 'no_data_found'; end if;
  insert into isletme_motorlari (owner_id, motor, durum, kaynak, odeme_ref, baslangic, bitis, guncellendi_at)
  values (p_owner_id, p_motor, 'aktif', 'satin_alma', left(p_odeme_ref, 120), now(), p_bitis, now())
  on conflict (owner_id, motor) do update set durum = 'aktif', kaynak = 'satin_alma', odeme_ref = excluded.odeme_ref,
       -- geç gelen bildirim süreyi kısaltmaz; süresiz (atama) motor süresiz kalır
       bitis = case when isletme_motorlari.durum = 'aktif' and isletme_motorlari.bitis is null then null
                    when isletme_motorlari.durum = 'aktif' then greatest(isletme_motorlari.bitis, excluded.bitis) else excluded.bitis end,
       guncellendi_at = now(),
       baslangic = case when isletme_motorlari.durum = 'kapali' then now() else isletme_motorlari.baslangic end;
  perform log_event(p_owner_id, 'motor.satin_alindi', null, jsonb_build_object('motor', p_motor, 'bitis', p_bitis), 'system', 'info');
  return 'acik';
end $$;

-- Kullanıcı kendi işletmesinin motorlarını görür (ekranda ek motor satırı; satın almamışsa teklif gösterilebilir).
create or replace function isletmemin_motorlari()
returns table (motor text, acik boolean, bitis timestamptz)
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select 'icerik'::text, isletme_motoru_var_mi(current_owner_id(), 'icerik'),
         (select m.bitis from isletme_motorlari m where m.owner_id = current_owner_id() and m.motor = 'icerik')
   where auth.uid() is not null and current_owner_id() is not null
$$;

-- İşletmenin kendi anahtarı (satır yoksa açık).
create or replace function icerik_isletme_acik_mi(p_owner_id uuid) returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$ select coalesce((select i.acik from icerik_isletme i where i.owner_id = p_owner_id), true) $$;

-- DUR bayrağı (yoksa açık).
create or replace function icerik_acik_mi() returns boolean
language sql stable
security definer
set search_path = public, pg_catalog
as $$ select coalesce((select f.value from platform_flags f where f.key = 'icerik_enabled'), 'true'::jsonb) = 'true'::jsonb $$;

-- Kullanıcı kendi işletmesinin içerik sistemini kapatır ya da açar (başka işletmeye ve platforma dokunmaz).
create or replace function icerik_dur(p_dur boolean, p_neden text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi();
begin
  if p_dur is null then raise exception 'icerik: dur true|false' using errcode = 'invalid_parameter_value'; end if;
  insert into icerik_isletme (owner_id, acik, neden, guncelleyen, guncellendi_at)
  values (v_owner, not p_dur, left(nullif(btrim(coalesce(p_neden, '')), ''), 300), auth.uid(), now())
  on conflict (owner_id) do update set acik = excluded.acik, neden = excluded.neden, guncelleyen = excluded.guncelleyen, guncellendi_at = now();
  perform log_event(v_owner, 'icerik.dur', null, jsonb_build_object('dur', p_dur, 'neden', p_neden), 'owner',
                    case when p_dur then 'warn' else 'info' end);
  return not p_dur;
end $$;

-- Platform geneli DUR: yalnız yönetici (pcs_yonetici_mi; tek yönetici yusuf@recla.app). Bütün işletmelerin içerik işi durur.
create or replace function icerik_platform_dur(p_dur boolean, p_neden text default null)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_onceki boolean := icerik_acik_mi();
begin
  if auth.uid() is null or not pcs_yonetici_mi() then
    raise exception 'icerik: platform anahtarı yalnız yönetici' using errcode = 'insufficient_privilege';
  end if;
  if p_dur is null then raise exception 'icerik: dur true|false' using errcode = 'invalid_parameter_value'; end if;
  insert into platform_flags (key, value, reason, updated_by, updated_at)
  values ('icerik_enabled', to_jsonb(not p_dur), left(nullif(btrim(coalesce(p_neden, '')), ''), 300), auth.uid(), now())
  on conflict (key) do update set value = excluded.value, reason = excluded.reason, updated_by = excluded.updated_by, updated_at = now();
  -- Açılırken: durdurma süresince 30 dk'dan uzun bekleyen iş düşer (işçi DUR'dayken iş almadığı için süpürme koşmaz · r6 Ö1).
  if not p_dur and not v_onceki then -- yalnız kapalıdan açığa geçişte (açıkken yeniden 'aç' iş düşürmez · r7 Ö1)
    update engine_runs set status = 'failed', bitti_at = now(), reason = 'zaman aşımı: platform durdurulmuşken bekledi'
     where engine = 'icerik' and status = 'open' and created_at < now() - interval '30 minutes';
  end if;
  perform log_event(current_owner_id(), 'icerik.platform_dur', null, jsonb_build_object('dur', p_dur, 'neden', p_neden), 'owner',
                    case when p_dur then 'warn' else 'info' end);
  return not p_dur;
end $$;

-- ── 5 · Ekranın RPC'leri (authenticated + ekip kapısı) ──────────────────────
-- Sohbet mesajı: işçi claude -p'yi bu oturumla açar (aynı oturumun önceki mesajı bitmeden yenisi alınmaz).
create or replace function icerik_sohbet_gonder(p_mesaj text, p_oturum uuid default null)
returns table (run_id uuid, oturum uuid)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi(); v_mesaj text := btrim(coalesce(p_mesaj, '')); v_oturum uuid := coalesce(p_oturum, gen_random_uuid());
        v_id uuid; v_bugun int; v_yonetici boolean; v_tavan int;
begin
  if not icerik_acik_mi() then raise exception 'icerik: motor durduruldu' using errcode = 'object_not_in_prerequisite_state'; end if;
  if not icerik_isletme_acik_mi(v_owner) then raise exception 'icerik: bu işletmenin içerik sistemi kapalı' using errcode = 'object_not_in_prerequisite_state'; end if;
  if char_length(v_mesaj) = 0 or char_length(v_mesaj) > 8000 then
    raise exception 'icerik: mesaj 1-8000 karakter' using errcode = 'invalid_parameter_value';
  end if;
  -- İşçi ölmüşse oturum kilitli kalmaz: 30 dk'dır alınmayan ya da bitmeyen mesaj düşer.
  update engine_runs set status = 'failed', bitti_at = now(),
         reason = case when status = 'open' then 'zaman aşımı: işçi almadı' else 'zaman aşımı: işçi bitirmedi (' || coalesce(kosucu, '?') || ')' end
   where engine = 'icerik' and owner_id = v_owner and subject_type = 'icerik_sohbet' and subject_id = v_oturum
     and ((status = 'open' and created_at < now() - interval '30 minutes') or (status = 'calisiyor' and basladi_at < now() - interval '30 minutes'));
  if exists (select 1 from engine_runs e where e.engine = 'icerik' and e.subject_type = 'icerik_sohbet'
               and e.subject_id = v_oturum and e.owner_id <> v_owner) then
    raise exception 'icerik: oturum bu işletmenin değil' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from engine_runs e where e.engine = 'icerik' and e.subject_type = 'icerik_sohbet'
               and e.subject_id = v_oturum and e.status in ('open','calisiyor')) then
    raise exception 'icerik: bu oturumun önceki mesajı işleniyor' using errcode = 'lock_not_available';
  end if;
  select count(*) into v_bugun from engine_runs e
   where e.engine = 'icerik' and e.owner_id = v_owner and e.subject_type = 'icerik_sohbet' and e.created_at >= date_trunc('day', now());
  v_yonetici := icerik_yonetici_isletmesi_mi(v_owner);
  v_tavan := case when v_yonetici then 200 else 50 end; -- işletme payı: Recla'nın işletmesi tam, ötekiler havuzun dörtte biri
  if v_bugun >= v_tavan then
    raise exception 'icerik: günlük sohbet tavanı (%)', v_tavan using errcode = 'program_limit_exceeded';
  end if;
  -- Platform havuzu (yönetici işletmesi dışındaki bütün işletmeler; sohbetler Recla'nın tek Claude planından koşar · denetçi B1):
  -- tek işletmeli dönemin tavanı. Kayıt olan her hesap kendi işletmesini açabildiği için şart. Sayım kilitli (eşzamanlı aşım yok).
  perform pg_advisory_xact_lock(hashtext('icerik_platform_sohbet'));
  select count(*) into v_bugun from engine_runs e
   where e.engine = 'icerik' and e.subject_type = 'icerik_sohbet' and e.created_at >= date_trunc('day', now())
     and not icerik_yonetici_isletmesi_mi(e.owner_id);
  if not v_yonetici and v_bugun >= 200 then
    raise exception 'icerik: günlük platform sohbet tavanı (200)' using errcode = 'program_limit_exceeded';
  end if;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, actor)
  values (v_owner, 'icerik', 'icerik.sohbet', 'icerik_sohbet', v_oturum, 'open',
          jsonb_build_object('mesaj', v_mesaj, 'isteyen', auth.uid()), 'owner')
  returning id into v_id;
  perform log_event(v_owner, 'icerik.sohbet', v_id, jsonb_build_object('oturum', v_oturum), 'owner');
  run_id := v_id; oturum := v_oturum;
  return next;
end $$;

-- Eylem: ekrandaki insanın köprü aracı (başsız Claude'un yapamadıkları dahil). 'onayla' yok: onay 0095 onay sisteminden geçer.
create or replace function icerik_eylem_iste(p_arac text, p_girdi jsonb default '{}'::jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi(); v_id uuid; v_bugun int; v_yonetici boolean; v_tavan int; v_girdi jsonb := coalesce(p_girdi, '{}'::jsonb);
begin
  if not icerik_acik_mi() then raise exception 'icerik: motor durduruldu' using errcode = 'object_not_in_prerequisite_state'; end if;
  if not icerik_isletme_acik_mi(v_owner) then raise exception 'icerik: bu işletmenin içerik sistemi kapalı' using errcode = 'object_not_in_prerequisite_state'; end if;
  if p_arac is null or p_arac not in ('reddet','revize_iste','onayi_geri_al','aciklama_degistir','saati_degistir','saat_ekle',
       'saat_kaldir','gunleri_ayarla','tarz_ekle','tarz_duraklat','paylasim_kipi','paylas','uretimi_yeniden_gonder','video_uret',
       'disaridan_al','izlenen_ekle','izlenen_kaldir','bulucu_tara','bicim_karti_yaz','bulunandan_tarz','hesap_ekle','hesap_kaldir',
       'yuklenen_ekle') then
    raise exception 'icerik: bu araç ekrandan istenemez (%)', coalesce(p_arac, 'boş') using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(v_girdi) <> 'object' or octet_length(v_girdi::text) > 65536 then
    raise exception 'icerik: girdi json nesnesi (en çok 64 KB)' using errcode = 'invalid_parameter_value';
  end if;
  if p_arac = 'yuklenen_ekle' and coalesce(v_girdi->>'nesne', '') !~
       ('^' || auth.uid()::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|m4v)$') then
    raise exception 'icerik: yüklenen video adı geçersiz (kendi klasörün/<rastgele kimlik>.mp4)' using errcode = 'invalid_parameter_value';
  end if;
  if p_arac = 'paylasim_kipi' and v_girdi->>'bekleyenler' = 'onaylanmis_say' then
    raise exception 'icerik: bekleyenler toplu onaylanmaz; her video onay sisteminden tek tek onaylanır' using errcode = 'insufficient_privilege';
  end if;
  select count(*) into v_bugun from engine_runs e
   where e.engine = 'icerik' and e.owner_id = v_owner and e.subject_type = 'icerik_eylem' and e.created_at >= date_trunc('day', now());
  v_yonetici := icerik_yonetici_isletmesi_mi(v_owner);
  v_tavan := case when v_yonetici then 500 else 125 end; -- işletme payı: Recla'nın işletmesi tam, ötekiler havuzun dörtte biri
  if v_bugun >= v_tavan then
    raise exception 'icerik: günlük eylem tavanı (%)', v_tavan using errcode = 'program_limit_exceeded';
  end if;
  perform pg_advisory_xact_lock(hashtext('icerik_platform_eylem'));
  select count(*) into v_bugun from engine_runs e -- platform havuzu (B1; üretim Recla'nın tek Higgsfield girişinden)
   where e.engine = 'icerik' and e.subject_type = 'icerik_eylem' and e.created_at >= date_trunc('day', now())
     and not icerik_yonetici_isletmesi_mi(e.owner_id);
  if not v_yonetici and v_bugun >= 500 then
    raise exception 'icerik: günlük platform eylem tavanı (500)' using errcode = 'program_limit_exceeded';
  end if;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, actor)
  values (v_owner, 'icerik', 'icerik.eylem.' || p_arac, 'icerik_eylem', gen_random_uuid(), 'open',
          jsonb_build_object('arac', p_arac, 'girdi', v_girdi, 'isteyen', auth.uid()), 'owner')
  returning id into v_id;
  perform log_event(v_owner, 'icerik.eylem', v_id, jsonb_build_object('arac', p_arac), 'owner');
  return v_id;
end $$;

create or replace function icerik_durum_oku()
returns table (durum jsonb, yazim_no bigint, isci text, guncellendi_at timestamptz, yas_sn integer)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  return query select d.durum, d.yazim_no, d.isci, d.guncellendi_at, extract(epoch from now() - d.guncellendi_at)::int
                 from icerik_durum d where d.owner_id = icerik_kapisi();
end $$;

create or replace function icerik_islerim(p_limit integer default 50, p_oturum uuid default null)
returns table (id uuid, tur text, oturum uuid, adim text, durum text, sebep text, girdi jsonb, cikti jsonb,
               istendi_at timestamptz, basladi_at timestamptz, bitti_at timestamptz)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  return query
  select e.id, e.subject_type, case when e.subject_type = 'icerik_sohbet' then e.subject_id end, e.step, e.status, e.reason,
         e.input - 'isteyen', e.output, e.created_at, e.basladi_at, e.bitti_at
    from engine_runs e
   where e.engine = 'icerik' and e.owner_id = icerik_kapisi() and (p_oturum is null or (e.subject_type = 'icerik_sohbet' and e.subject_id = p_oturum))
   order by e.created_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200);
end $$;

create or replace function icerik_parcalar_oku(p_run_id uuid, p_sonra integer default -1)
returns table (sira integer, veri jsonb)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  return query select p.sira, p.veri from icerik_parcalar p
                 join engine_runs e on e.id = p.run_id and e.engine = 'icerik' and e.owner_id = icerik_kapisi()
                where p.run_id = p_run_id and p.sira > coalesce(p_sonra, -1)
                order by p.sira limit 500;
end $$;

-- ── 6 · İşçinin RPC'leri (yalnız service_role) ──────────────────────────────
drop function if exists icerik_is_al(text, integer);
-- p_tur: işçi yalnız boş yuvasının türünü alır (uzun bir sohbetin arkasında alınmış iş beklemez; #245 denetimi b).
create or replace function icerik_is_al(p_isci text, p_azami integer default 1, p_tur text default null)
returns table (run_id uuid, owner_id uuid, tur text, oturum uuid, girdi jsonb, istendi_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_isci is null or p_isci !~ '^[a-z0-9][a-z0-9._-]{1,40}$' then
    raise exception 'icerik: işçi adı' using errcode = 'invalid_parameter_value';
  end if;
  if p_tur is not null and p_tur not in ('icerik_sohbet','icerik_eylem') then
    raise exception 'icerik: tür icerik_sohbet|icerik_eylem' using errcode = 'invalid_parameter_value';
  end if;
  update engine_runs set status = 'failed', reason = 'zaman aşımı: işçi bitirmedi (' || coalesce(kosucu, '?') || ')', bitti_at = now()
   where engine = 'icerik' and status = 'calisiyor' and basladi_at < now() - interval '30 minutes';
  -- Alınmamış eski iş düşer: günler önce istenmiş bir paylaşım motor ya da sistem açılınca beklenmedik anda koşmaz (denetçi r4 Ö1).
  -- Sistem, işletme ya da motor kapalıyken 30 dk; işçi yalnız meşgulken (tek sohbet + tek eylem yuvası, uzun üretim) 6 saat (r5 Ö1).
  update engine_runs e set status = 'failed', bitti_at = now(),
         reason = case when e.created_at < now() - interval '6 hours' then 'zaman aşımı: işçi 6 saatte almadı'
                       else 'zaman aşımı: sistem, işletme ya da motor kapalıyken bekledi' end
   where e.engine = 'icerik' and e.status = 'open'
     and (e.created_at < now() - interval '6 hours'
          or (e.created_at < now() - interval '30 minutes'
              and (not icerik_acik_mi() or not icerik_isletme_acik_mi(e.owner_id) or not isletme_motoru_var_mi(e.owner_id, 'icerik')
                   or exists (select 1 from owners o where o.id = e.owner_id and (not coalesce(o.robot_active, true) or o.paused_at is not null)))));
  if not icerik_acik_mi() then return; end if; -- DUR
  return query
  with secilen as (
    select e.id from engine_runs e
      join owners o on o.id = e.owner_id
     where e.engine = 'icerik' and e.status = 'open' and (p_tur is null or e.subject_type = p_tur)
       and coalesce(o.robot_active, true) and o.paused_at is null and icerik_isletme_acik_mi(e.owner_id)
       and isletme_motoru_var_mi(e.owner_id, 'icerik')
     order by e.created_at, e.id
     limit least(greatest(coalesce(p_azami, 1), 1), 20)
     for update skip locked
  ), alinan as (
    update engine_runs e set status = 'calisiyor', basladi_at = now(), kosucu = p_isci
      from secilen s where e.id = s.id
    returning e.id, e.owner_id, e.subject_type, e.subject_id, e.input, e.created_at
  )
  select a.id, a.owner_id, a.subject_type, case when a.subject_type = 'icerik_sohbet' then a.subject_id end, a.input, a.created_at
    from alinan a order by a.created_at;
end $$;

create or replace function icerik_parca_yaz(p_run_id uuid, p_sira integer, p_veri jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_durum text;
begin
  select status into v_durum from engine_runs where id = p_run_id and engine = 'icerik';
  if not found then raise exception 'icerik: iş yok' using errcode = 'no_data_found'; end if;
  if v_durum <> 'calisiyor' then
    raise exception 'icerik: iş çalışmıyor (%)', v_durum using errcode = 'invalid_parameter_value';
  end if;
  insert into icerik_parcalar (run_id, sira, veri) values (p_run_id, p_sira, p_veri) on conflict do nothing;
  return found;
end $$;

create or replace function icerik_is_bitir(p_run_id uuid, p_durum text, p_cikti jsonb default '{}'::jsonb, p_sebep text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare e engine_runs%rowtype;
begin
  if p_durum not in ('passed','failed') then
    raise exception 'icerik: durum passed|failed' using errcode = 'invalid_parameter_value';
  end if;
  select * into e from engine_runs where id = p_run_id and engine = 'icerik' for update;
  if not found then raise exception 'icerik: iş yok' using errcode = 'no_data_found'; end if;
  if e.status <> 'calisiyor' then return e.status; end if; -- zaman aşımıyla düşmüş iş ezilmez
  update engine_runs set status = p_durum, output = coalesce(p_cikti, '{}'::jsonb),
         reason = case when p_durum = 'failed' then left(coalesce(p_sebep, 'hata'), 1000) else null end, bitti_at = now()
   where id = e.id;
  perform log_event(e.owner_id, 'icerik.bitti', e.id, jsonb_build_object('durum', p_durum, 'adim', e.step), 'engine',
                    case when p_durum = 'failed' then 'warn' else 'info' end);
  return p_durum;
end $$;

drop function if exists icerik_durum_yaz(text, jsonb, bigint);
drop function if exists icerik_durum_al();
create or replace function icerik_durum_yaz(p_isci text, p_owner_id uuid, p_durum jsonb, p_yazim_no bigint)
returns boolean
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if p_owner_id is null then raise exception 'icerik: işletme' using errcode = 'invalid_parameter_value'; end if;
  -- Tek deyim: ilk yazımda da (satır yokken) bayat işçi yeni durumu ezemez.
  insert into icerik_durum (owner_id, durum, yazim_no, isci, guncellendi_at) values (p_owner_id, p_durum, p_yazim_no, p_isci, now())
  on conflict (owner_id) do update set durum = excluded.durum, yazim_no = excluded.yazim_no, isci = excluded.isci, guncellendi_at = now()
   where icerik_durum.yazim_no <= excluded.yazim_no;
  return found;
end $$;

create or replace function icerik_durum_al(p_owner_id uuid)
returns table (durum jsonb, yazim_no bigint)
language sql stable
security definer
set search_path = public, pg_catalog
as $$ select d.durum, d.yazim_no from icerik_durum d where d.owner_id = p_owner_id $$;

-- İşçinin işletme listesi: içerik sistemini kullanmış (durum, anahtar ya da son 30 günde iş), kapatılmamış ve durdurulmamış işletmeler.
create or replace function icerik_kiracilar()
returns table (owner_id uuid)
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
begin
  return query select o.id from owners o
   where coalesce(o.robot_active, true) and o.paused_at is null and icerik_isletme_acik_mi(o.id) and isletme_motoru_var_mi(o.id, 'icerik')
     and (exists (select 1 from icerik_durum d where d.owner_id = o.id)
       or exists (select 1 from icerik_baglanti b where b.owner_id = o.id)
       or exists (select 1 from engine_runs e where e.owner_id = o.id and e.engine = 'icerik' and e.created_at > now() - interval '30 days'))
   order by o.id;
end $$;

-- Nabız: SUNUCU-PLANI §4 adım 10 ölçütü "events'te 5 dk'lık nabız satırı".
create or replace function icerik_nabiz(p_isci text, p_owner_id uuid, p_ozet jsonb default '{}'::jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  perform log_event(p_owner_id, 'icerik.nabiz', null, jsonb_build_object('isci', p_isci) || coalesce(p_ozet, '{}'::jsonb), 'engine');
end $$;

-- ── 7 · Video bucket'ı (herkese kapalı) ─────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('icerik-video', 'icerik-video', false, 314572800, array['video/mp4'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- ── 7b · Yükleme bucket'ı (ekrandan video; yalnız ekleme, yalnız kendi klasörü) ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('icerik-yukleme', 'icerik-yukleme', false, 52428800, array['video/mp4','video/quicktime','video/webm','video/x-m4v'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists icerik_yukleme_ekle on storage.objects;
create policy icerik_yukleme_ekle on storage.objects for insert to authenticated
  with check (bucket_id = 'icerik-yukleme' and (storage.foldername(name))[1] = auth.uid()::text and public.icerik_kullanabilir_mi());
-- Kendi klasörünü görme: yükleme isteği eklediği satırı geri okursa (INSERT … RETURNING) ekleme düşmesin diye; başkasının klasörü görünmez.
drop policy if exists icerik_yukleme_kendi on storage.objects;
create policy icerik_yukleme_kendi on storage.objects for select to authenticated
  using (bucket_id = 'icerik-yukleme' and (storage.foldername(name))[1] = auth.uid()::text and public.icerik_kullanabilir_mi());

-- ── 8 · Yetkiler ────────────────────────────────────────────────────────────
revoke all on function icerik_kullanabilir_mi()               from public, anon;
revoke all on function icerik_isletme_acik_mi(uuid)           from public, anon, authenticated;
revoke all on function icerik_platform_dur(boolean, text)     from public, anon;
revoke all on function icerik_kapisi()                        from public, anon;
revoke all on function icerik_dur(boolean, text)              from public, anon;
revoke all on function icerik_acik_mi()                       from public, anon, authenticated;
revoke all on function icerik_sohbet_gonder(text, uuid)       from public, anon;
revoke all on function icerik_eylem_iste(text, jsonb)         from public, anon;
revoke all on function icerik_durum_oku()                     from public, anon;
revoke all on function icerik_islerim(integer, uuid)          from public, anon;
revoke all on function icerik_parcalar_oku(uuid, integer)     from public, anon;
grant execute on function icerik_kullanabilir_mi()            to authenticated, service_role;
grant execute on function icerik_isletme_acik_mi(uuid)        to service_role;
grant execute on function icerik_platform_dur(boolean, text)  to authenticated;
grant execute on function icerik_kapisi()                     to authenticated;
grant execute on function icerik_dur(boolean, text)           to authenticated;
grant execute on function icerik_acik_mi()                    to service_role;
grant execute on function icerik_sohbet_gonder(text, uuid)    to authenticated;
grant execute on function icerik_eylem_iste(text, jsonb)      to authenticated;
grant execute on function icerik_durum_oku()                  to authenticated;
grant execute on function icerik_islerim(integer, uuid)       to authenticated;
grant execute on function icerik_parcalar_oku(uuid, integer)  to authenticated;

revoke all on function icerik_is_al(text, integer, text)                from public, anon, authenticated;
revoke all on function icerik_parca_yaz(uuid, integer, jsonb)           from public, anon, authenticated;
revoke all on function icerik_is_bitir(uuid, text, jsonb, text)         from public, anon, authenticated;
revoke all on function icerik_durum_yaz(text, uuid, jsonb, bigint)      from public, anon, authenticated;
revoke all on function icerik_durum_al(uuid)                            from public, anon, authenticated;
revoke all on function icerik_kiracilar()                               from public, anon, authenticated;
revoke all on function icerik_yonetici_isletmesi_mi(uuid)               from public, anon, authenticated;
revoke all on function isletme_motoru_var_mi(uuid, text)                from public, anon, authenticated;
revoke all on function isletme_motoru_ayarla(uuid, text, boolean, timestamptz, text) from public, anon;
revoke all on function isletmemin_motorlari()                           from public, anon;
revoke all on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text) from public, anon, authenticated;
revoke all on function icerik_nabiz(text, uuid, jsonb)                  from public, anon, authenticated;
grant execute on function icerik_is_al(text, integer, text)             to service_role;
grant execute on function icerik_parca_yaz(uuid, integer, jsonb)        to service_role;
grant execute on function icerik_is_bitir(uuid, text, jsonb, text)      to service_role;
grant execute on function icerik_durum_yaz(text, uuid, jsonb, bigint)   to service_role;
grant execute on function icerik_durum_al(uuid)                         to service_role;
grant execute on function icerik_kiracilar()                            to service_role;
grant execute on function icerik_yonetici_isletmesi_mi(uuid)            to service_role;
grant execute on function isletme_motoru_var_mi(uuid, text)             to service_role;
grant execute on function isletme_motoru_ayarla(uuid, text, boolean, timestamptz, text) to authenticated; -- girişli yönetici (r4 Ö3)
grant execute on function isletmemin_motorlari()                        to authenticated;
grant execute on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text) to service_role;
grant execute on function icerik_nabiz(text, uuid, jsonb)               to service_role;

-- Bağlantı anahtarları (ekrandaki Bağlantılar formu): Meta sistem kullanıcısı anahtarı ve isteğe bağlı Sayfa anahtarı.
-- Değer Supabase Vault'ta şifreli durur, ekrana geri okunmaz (yalnız son 4 karakter ve zaman). İşçi service_role ile okur.
create table if not exists icerik_baglanti (
  owner_id       uuid not null references owners(id) on delete cascade,
  tur            text not null check (tur in ('meta', 'meta_sayfa', 'youtube')),
  secret_id      uuid not null,
  son4           text not null check (char_length(son4) <= 4),
  guncelleyen    uuid,
  guncellendi_at timestamptz not null default now(),
  primary key (owner_id, tur)
);
-- Göç yeniden koşulursa (tablo varken) tür kısıtı da genişler (youtube: resmî YouTube Data API anahtarı, 18 Kas · denetçi #258 B1).
alter table icerik_baglanti drop constraint if exists icerik_baglanti_tur_check;
alter table icerik_baglanti add constraint icerik_baglanti_tur_check check (tur in ('meta', 'meta_sayfa', 'youtube'));
alter table icerik_baglanti enable row level security;
revoke all on icerik_baglanti from anon, authenticated;
grant select, insert, update, delete on icerik_baglanti to service_role;

create or replace function icerik_anahtar_kaydet(p_tur text, p_deger text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi(); v text := btrim(coalesce(p_deger, '')); v_id uuid;
begin
  if p_tur is null or p_tur not in ('meta', 'meta_sayfa', 'youtube') then
    raise exception 'icerik: anahtar türü meta, meta_sayfa ya da youtube' using errcode = 'invalid_parameter_value';
  end if;
  if char_length(v) < 20 or char_length(v) > 4096 or v ~ '\s' then
    raise exception 'icerik: anahtar 20-4096 karakter, boşluksuz' using errcode = 'invalid_parameter_value';
  end if;
  select b.secret_id into v_id from icerik_baglanti b where b.owner_id = v_owner and b.tur = p_tur;
  if v_id is null then
    v_id := vault.create_secret(v, 'icerik_' || v_owner || '_' || p_tur, 'Sosyal medya içerik yönetimi · işletmenin kendi anahtarı · ekrandan kaydedildi');
  else
    perform vault.update_secret(v_id, v, 'icerik_' || v_owner || '_' || p_tur);
  end if;
  insert into icerik_baglanti (owner_id, tur, secret_id, son4, guncelleyen, guncellendi_at)
  values (v_owner, p_tur, v_id, right(v, 4), auth.uid(), now())
  on conflict (owner_id, tur) do update set secret_id = excluded.secret_id, son4 = excluded.son4,
                                  guncelleyen = excluded.guncelleyen, guncellendi_at = excluded.guncellendi_at;
  perform log_event(v_owner, 'icerik.anahtar', null::uuid, jsonb_build_object('tur', p_tur), 'owner');
  return jsonb_build_object('tur', p_tur, 'son4', right(v, 4), 'guncellendi_at', now());
end $$;

create or replace function icerik_baglanti_durumu()
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi();
begin
  return jsonb_build_object(
    'acik', icerik_acik_mi() and icerik_isletme_acik_mi(v_owner),
    'platform_acik', icerik_acik_mi(),
    'isletme_acik', icerik_isletme_acik_mi(v_owner),
    'anahtarlar', coalesce((select jsonb_agg(jsonb_build_object('tur', b.tur, 'son4', b.son4, 'guncellendi_at', b.guncellendi_at) order by b.tur)
                              from icerik_baglanti b where b.owner_id = v_owner), '[]'::jsonb));
end $$;

drop function if exists icerik_anahtar_oku(text);
create or replace function icerik_anahtar_oku(p_owner_id uuid, p_tur text)
returns text
language sql stable
security definer
set search_path = public, pg_catalog
as $$
  select d.decrypted_secret from icerik_baglanti b join vault.decrypted_secrets d on d.id = b.secret_id
   where b.owner_id = p_owner_id and b.tur = p_tur
$$;

revoke all on function icerik_anahtar_kaydet(text, text) from public, anon;
revoke all on function icerik_baglanti_durumu()          from public, anon;
revoke all on function icerik_anahtar_oku(uuid, text)    from public, anon, authenticated;
grant execute on function icerik_anahtar_kaydet(text, text) to authenticated;
grant execute on function icerik_baglanti_durumu()          to authenticated;
grant execute on function icerik_anahtar_oku(uuid, text)    to service_role;
