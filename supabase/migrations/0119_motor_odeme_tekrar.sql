-- ============================================================================
-- 0119 · Ek motor satın alma: ödeme defteri · işlem kimliği eşsiz · eski bildirim motoru yeniden açamaz (TASLAK · canlıya uygulanmadı)
-- ============================================================================
-- İş kaydı: uzayzihin/recla-bilinc#325 (b) · ana #619 · ölçüm yorumu 7088263941 · bağımsız denetçi r5 Ö2.
-- Söz (The Reader, 19 Kas 2026, birebir, #325): «motorlar hem satin alinarak acilabilir hem de yusuf@recla.app hesabindan ...
-- bir baska normal uye is ortagi hesabina atanabilir».
-- Kaynak İzi: GTlPX3W1 · AI Automation · Processing Payments › Stripe › Workflow Options ·
--   $/Masters/ai-automation/Live-Captions&Screens/AI Automation/(05) 4. Installing The Current AI Awareness Cycle/
--   (06) Processing Payments/(01) Stripe/(05) Workflow Options/02-ALTYAZI-ASR-SES.txt:8-9 ·
--   «let's actually also include the transaction id here if we need to troubleshoot this for any reason».
--
-- Açık (0111, canlıda): isletme_motoru_satin_alindi tekrar korumasını yalnız satırdaki SON odeme_ref ile yapıyordu (0111:250).
--   A ile satın al → B ile yenile (odeme_ref = B) → A bildirimi yeniden gelir → «zaten» dönmez, süre uzar ya da kapatılmış motor
--   yeniden açılır. Yönetici ataması (isletme_motoru_ayarla, aktif) odeme_ref'i siler (0111:232): atamadan sonra aynı açık.
-- Çözüm: her işlenen ödeme bildirimi isletme_motoru_odemeleri defterine bir satır olur; islem_kimligi (mağaza/ödeme işlem
--   kimliği) BÜTÜN defterde eşsizdir. Tekrar kontrolü motor satırından değil defterden yapılır; isletme_motorlari.odeme_ref
--   yalnız "son ödeme" bilgisidir, korumada kullanılmaz. Eşzamanlı iki aynı bildirim: eşsiz dizin ikinciyi bekletir,
--   birincisi işlenince ikincisi «zaten» döner (insert … on conflict do nothing).
--   Aynı işlem kimliği başka işletme ya da başka motor için gelirse REDDEDİLİR (unique_violation): bir ödeme iki motor açmaz.
-- Bağımlılık: 0111 (isletme_motorlari, log_event). 0101 odemeler'e BAĞLI DEĞİL: o tablo abonelik + IBAN içindir
--   (yontem = 'IBAN', abonelik_id zorunlu) ve canlıda henüz yok (goc-0101 oturumu uyguluyor). Mağaza kanalları (App Store,
--   Google Play) ve havale bu deftere `p_kanal` ile yazar.
-- Kararlar [TÜRETİLDİ, ders kapsamıyor]: işlem kimliği 120 karakteri aşarsa KESİLMEZ, reddedilir (0111 left(…,120) kesiyordu:
--   kesme iki ayrı ödemeyi aynı kimliğe çevirip yanlış «zaten» döndürebilir). Tekrar kontrolü bitiş denetiminden ÖNCE yapılır:
--   süresi geçmiş bir bildirim yeniden gelirse hata değil «zaten» döner (bildirimci sonsuz yeniden deneme yapmaz).
--   Defter ekle-yalnız: güncelleme, silme ve truncate tetikleyiciyle reddedilir; sahibi silinen işletme defteri tutar (restrict).
-- Eski çağrı: 4 bağımsız değişkenli isletme_motoru_satin_alindi(uuid, text, timestamptz, text) korunur, kanal 'belirtilmedi'
--   ile yeni uca iletir (imza ve yetki aynı kalır). Yeni bağlantı 5 bağımsız değişkenli ucu kullanır.
-- Geriye dönük: isletme_motorlari'nda kalan odeme_ref'ler deftere 'belirtilmedi' kanalıyla taşınır. SINIR (denetçi 0119 Ö1/Ö3):
--   0111 yalnız SON ref'i tuttuğu için, 0119'dan önce yenilenmiş (A → B) ya da atamayla silinmiş eski ref'ler geri getirilemez
--   (motor.satin_alindi olayı da ref taşımıyor); o eski bildirimler 0119'dan sonra bir kez daha işlenebilir. Uygulamadan önce
--   canlıda ölç: isletme_motorlari'nda kaynak = 'satin_alma' satır sayısı ve events'te motor.satin_alindi sayısı (işletme başına > 1
--   ise açık sürer). 0111'de aynı ref iki işletmede olabilirdi: taşımada biri kalır, ötekinin tekrarı «zaten» yerine reddedilir.
-- Mağaza kimliği: App Store'dan her yenilemenin kendi `transactionId`'si verilir (`originalTransactionId` DEĞİL: o bütün
--   yenilemelerde aynıdır, ikinci yenileme «zaten» olur). Google Play'den `orderId` (yenilemede ..0, ..1 ekiyle değişir).
-- Sahip silme (denetçi 0119 Ö2): owner_id `on delete restrict` (0101 odemeler ile aynı; ödeme kaydı saklanır). Satın almış
--   işletmenin auth kullanıcısı silinemez; KVKK silme isteği gelirse ayrı göç ve The Reader kararı gerekir.
-- Boşluk: baştaki/sondaki her türlü boşluk kırpılır; denetim karakteri (satır sonu, sekme …) içeren kimlik reddedilir.
-- Uygulama: begin; \i 0119_motor_odeme_tekrar.sql; commit;   (yeniden koşulabilir)
-- Geri alma: drop function isletme_motoru_satin_alindi(uuid, text, timestamptz, text, text); 0111'in 4 bağımsız değişkenli
--   gövdesi yeniden uygulanır; drop table isletme_motoru_odemeleri; drop function isletme_motoru_odemeleri_degismez();
-- Sınama: supabase/tests/motor_odeme_tekrar_sinama.py (+ .sql).
-- ============================================================================

-- ── 1 · Ödeme defteri ───────────────────────────────────────────────────────
create table if not exists isletme_motoru_odemeleri (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references owners (id) on delete restrict,
  motor          text not null check (motor in ('icerik')),
  kanal          text not null check (kanal in ('app_store', 'google_play', 'havale', 'belirtilmedi')),
  islem_kimligi  text not null check (char_length(islem_kimligi) between 1 and 120 and islem_kimligi !~ '[[:cntrl:]]'
                                      and islem_kimligi !~ '^[[:space:]]' and islem_kimligi !~ '[[:space:]]$'),
  bitis          timestamptz,                    -- satın alınan süre sonu (geriye dönük taşınan eski satırda boş olabilir)
  islendi_at     timestamptz not null default now(),
  constraint isletme_motoru_odemeleri_islem_essiz unique (islem_kimligi)
);
create index if not exists isletme_motoru_odemeleri_owner_idx on isletme_motoru_odemeleri (owner_id, motor, islendi_at desc);

alter table isletme_motoru_odemeleri enable row level security;
revoke all on isletme_motoru_odemeleri from public, anon, authenticated, service_role;
grant select, insert on isletme_motoru_odemeleri to service_role;

create or replace function isletme_motoru_odemeleri_degismez() returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  raise exception 'motor ödeme defteri ekle-yalnız: % reddedildi', tg_op using errcode = 'insufficient_privilege';
end $$;
revoke all on function isletme_motoru_odemeleri_degismez() from public, anon, authenticated;

drop trigger if exists isletme_motoru_odemeleri_degismez_trg on isletme_motoru_odemeleri;
create trigger isletme_motoru_odemeleri_degismez_trg before update or delete on isletme_motoru_odemeleri
  for each row execute function isletme_motoru_odemeleri_degismez();
drop trigger if exists isletme_motoru_odemeleri_truncate_trg on isletme_motoru_odemeleri;
create trigger isletme_motoru_odemeleri_truncate_trg before truncate on isletme_motoru_odemeleri
  for each statement execute function isletme_motoru_odemeleri_degismez();

-- ── 2 · Geriye dönük: motor satırlarında kalan ödeme izleri deftere ─────────
insert into isletme_motoru_odemeleri (owner_id, motor, kanal, islem_kimligi, bitis, islendi_at)
select m.owner_id, m.motor, 'belirtilmedi', x.k, m.bitis, m.guncellendi_at
  from isletme_motorlari m
  cross join lateral (select regexp_replace(m.odeme_ref, '^[[:space:]]+|[[:space:]]+$', '', 'g') as k) x
 where m.odeme_ref is not null and char_length(x.k) between 1 and 120 and x.k !~ '[[:cntrl:]]'
on conflict (islem_kimligi) do nothing;

-- ── 3 · Satın alma ucu (yalnız sunucu: ödeme/mağaza bildirimi) ──────────────
create or replace function isletme_motoru_satin_alindi(p_owner_id uuid, p_motor text, p_bitis timestamptz, p_kanal text, p_islem_kimligi text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_islem text := regexp_replace(coalesce(p_islem_kimligi, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_yeni  uuid;
  v_var   isletme_motoru_odemeleri%rowtype;
begin
  if p_owner_id is null then raise exception 'motor: işletme gerekir' using errcode = 'invalid_parameter_value'; end if;
  if p_motor is null or p_motor not in ('icerik') then raise exception 'motor: tür icerik' using errcode = 'invalid_parameter_value'; end if;
  if p_kanal is null or p_kanal not in ('app_store', 'google_play', 'havale', 'belirtilmedi') then
    raise exception 'motor: kanal app_store|google_play|havale' using errcode = 'invalid_parameter_value';
  end if;
  if v_islem = '' then raise exception 'motor: ödeme kaydı gerekir' using errcode = 'invalid_parameter_value'; end if;
  if char_length(v_islem) > 120 then raise exception 'motor: işlem kimliği 120 karakteri aşıyor' using errcode = 'invalid_parameter_value'; end if;
  if v_islem ~ '[[:cntrl:]]' then raise exception 'motor: işlem kimliğinde denetim karakteri' using errcode = 'invalid_parameter_value'; end if;

  -- Tekrar: bu işlem kimliği daha önce işlendiyse hiçbir şey değişmez (r5 Ö2: yalnız son ref değil, bütün defter).
  select * into v_var from isletme_motoru_odemeleri o where o.islem_kimligi = v_islem;
  if found then
    if v_var.owner_id = p_owner_id and v_var.motor = p_motor then return 'zaten'; end if;
    raise exception 'motor: işlem kimliği başka işletme ya da motor için işlenmiş' using errcode = 'unique_violation';
  end if;

  if p_bitis is null or p_bitis <= now() then raise exception 'motor: satın almada bitiş gelecekte olmalı' using errcode = 'invalid_parameter_value'; end if;
  if not exists (select 1 from owners o where o.id = p_owner_id) then raise exception 'motor: işletme yok' using errcode = 'no_data_found'; end if;

  insert into isletme_motoru_odemeleri (owner_id, motor, kanal, islem_kimligi, bitis)
  values (p_owner_id, p_motor, p_kanal, v_islem, p_bitis)
  on conflict (islem_kimligi) do nothing
  returning id into v_yeni;
  if v_yeni is null then
    -- Eşzamanlı aynı bildirim: öteki işlem önce yazdı (eşsiz dizin bu işlemi onun bitmesine kadar bekletti).
    select * into v_var from isletme_motoru_odemeleri o where o.islem_kimligi = v_islem;
    if v_var.owner_id = p_owner_id and v_var.motor = p_motor then return 'zaten'; end if;
    raise exception 'motor: işlem kimliği başka işletme ya da motor için işlenmiş' using errcode = 'unique_violation';
  end if;

  insert into isletme_motorlari (owner_id, motor, durum, kaynak, odeme_ref, baslangic, bitis, guncellendi_at)
  values (p_owner_id, p_motor, 'aktif', 'satin_alma', v_islem, now(), p_bitis, now())
  on conflict (owner_id, motor) do update set durum = 'aktif', kaynak = 'satin_alma', odeme_ref = excluded.odeme_ref,
       -- geç gelen bildirim süreyi kısaltmaz; süresiz (atama) motor süresiz kalır (0111 ile aynı)
       bitis = case when isletme_motorlari.durum = 'aktif' and isletme_motorlari.bitis is null then null
                    when isletme_motorlari.durum = 'aktif' then greatest(isletme_motorlari.bitis, excluded.bitis) else excluded.bitis end,
       guncellendi_at = now(),
       baslangic = case when isletme_motorlari.durum = 'kapali' then now() else isletme_motorlari.baslangic end;
  perform log_event(p_owner_id, 'motor.satin_alindi', null, jsonb_build_object('motor', p_motor, 'bitis', p_bitis, 'kanal', p_kanal), 'system', 'info');
  return 'acik';
end $$;

-- Eski imza (0111): aynı yetkiyle kalır, kanal 'belirtilmedi' ile yeni uca iletir.
create or replace function isletme_motoru_satin_alindi(p_owner_id uuid, p_motor text, p_bitis timestamptz, p_odeme_ref text)
returns text
language sql
security definer
set search_path = public, pg_catalog
as $$
  select isletme_motoru_satin_alindi(p_owner_id, p_motor, p_bitis, 'belirtilmedi'::text, p_odeme_ref)
$$;

revoke all on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text, text) from public, anon, authenticated;
revoke all on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text)       from public, anon, authenticated;
grant execute on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text, text) to service_role;
grant execute on function isletme_motoru_satin_alindi(uuid, text, timestamptz, text)       to service_role;

do $$ begin raise notice '0119 ✅ motor ödeme defteri (işlem kimliği eşsiz · eski bildirim motoru yeniden açamaz)'; end $$;
