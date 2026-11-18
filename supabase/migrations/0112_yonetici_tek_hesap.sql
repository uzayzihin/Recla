-- ============================================================================
-- 0112 · Kontrol yalnız domain sahibi hesapta · kullanıcı kendi planını yükseltemez (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- Söz (The Reader, 19 Kas 2026, birebir): «kodlari kontrol et kayip kacak olmasin kontrol sadece yusuf@recla.app te olacak
-- diger herkes kullanici ve is ortagi olabilir» · «yonetici yalniz ben degil yalniz domain sahibi yusuf@recl.app» ·
-- «bir daha birisi bir sayfayi gorsun ya da kullansin diye onu yonetici yapma».
-- İş kaydı: uzayzihin/recla-bilinc#262 (19 Kas kaçak denetimi).
--
-- Kaçaklar (19 Kas, canlıda ölçüldü):
--  K2 · owners_self_update (0001) kullanıcının kendi satırının BÜTÜN sütunlarını güncellemesine, owners_self_insert de ilk
--       satırı istediği değerle eklemesine izin veriyor: authenticated owners.plan'ı (free → business), Stripe sütunlarını ve
--       Recla'nın işletme durdurmasını (robot_active, paused_at, paused_reason · 0048; 90-KOD-DENETIMI T19) kendisi
--       değiştirebiliyor, kayıtta ücretli planla başlayabiliyor (bağımsız denetçi B1). → aşağıdaki tetikleyici (ekleme + güncelleme).
--  K4 · pcs_yoneticiler (0098) kimin yönetici olabileceğini sınırlamıyor; service anahtarı olan her süreç herhangi bir hesabı
--       yönetici yapabilir (18 Kas'ta iki hesap böyle eklendi, 19 Kas'ta The Reader'ın sözüyle silindi). → aşağıdaki tetikleyici.
--
-- Yönetici kimliği e-postayla değil auth.users kimliğiyle sabitlenir (e-posta değişse de kayma olmaz):
-- yusuf@recla.app = auth.users a05b00d4-a946-4c37-a2a3-cba8336a6498 (19 Kas canlı ölçüm: pcs_yoneticiler'in tek etkin satırı;
-- owners adb79079-b55a-49a4-9cf9-09b07bbbd2c1 bu kullanıcının işletmesi). Değiştirmek yalnız yeni bir göçle olur.
-- ============================================================================

-- ── K4 · pcs_yoneticiler yalnız domain sahibi hesabı kabul eder ─────────────
create or replace function pcs_yonetici_tek_hesap() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if new.kullanici_id is distinct from 'a05b00d4-a946-4c37-a2a3-cba8336a6498'::uuid then
    raise exception '0112: yönetici yalnız domain sahibi hesap (yusuf@recla.app); sayfa kullanmak için yönetici yapılmaz, normal üye olunur'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

drop trigger if exists pcs_yonetici_tek_hesap_trg on pcs_yoneticiler;
create trigger pcs_yonetici_tek_hesap_trg before insert or update on pcs_yoneticiler
  for each row execute function pcs_yonetici_tek_hesap();

-- ── K2 · plan, ödeme ve Recla durdurması kullanıcıdan değişmez ─────────────
-- Kullanıcı (authenticated) kendi işletmesinin adını, rengini, ayarlarını güncellemeyi sürdürür; plan, Stripe ve durdurma
-- sütunları yalnız sunucu (service_role: Stripe webhook, yönetici ucu) ve security definer işlevleriyle değişir.
-- Kayıtta (ekleme) kullanıcı ilk satırı yalnız ücretsiz planla, ödeme bilgisiz ve durdurulmamış açabilir.
-- current_user PostgREST'te isteğin rolüdür; security definer içinde sahibidir (bu yüzden onaylı yollar etkilenmez).
create or replace function owners_odeme_sutunlari_korunur() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then
    if new.plan is distinct from 'free'::owner_plan or new.stripe_customer_id is not null or new.stripe_subscription_id is not null
       or new.stripe_status is not null or new.paused_at is not null or new.paused_reason is not null then
      raise exception '0112: işletme ücretsiz planla, ödeme bilgisiz ve durdurulmamış açılır' using errcode = 'insufficient_privilege';
    end if;
    return new;
  end if;
  if new.plan is distinct from old.plan
    or new.stripe_customer_id is distinct from old.stripe_customer_id
    or new.stripe_subscription_id is distinct from old.stripe_subscription_id
    or new.stripe_status is distinct from old.stripe_status
    or new.robot_active is distinct from old.robot_active
    or new.paused_at is distinct from old.paused_at
    or new.paused_reason is distinct from old.paused_reason then
    raise exception '0112: plan, ödeme ve durdurma bilgisi kullanıcı tarafından değiştirilemez' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;

drop trigger if exists owners_odeme_sutunlari_korunur_trg on owners;
create trigger owners_odeme_sutunlari_korunur_trg before insert or update on owners
  for each row execute function owners_odeme_sutunlari_korunur();

revoke all on function pcs_yonetici_tek_hesap()         from public, anon, authenticated;
revoke all on function owners_odeme_sutunlari_korunur() from public, anon, authenticated;

-- Canlıya elle uygulanırsa tek işlemde: begin; \i 0112_yonetici_tek_hesap.sql; commit; (doğrulama düşerse hiçbir şey değişmez).
-- ── Doğrulama: canlıdaki satırlar kurala uyuyor mu (uymuyorsa göç düşer, hiçbir şey değişmez) ──
do $$
begin
  if exists (select 1 from pcs_yoneticiler where kullanici_id <> 'a05b00d4-a946-4c37-a2a3-cba8336a6498'::uuid) then
    raise exception '0112: pcs_yoneticiler domain sahibi dışında satır içeriyor; önce The Reader''ın sözüyle temizlenmeli';
  end if;
end $$;
