-- ============================================================================
-- 0092 — OUTREACH RET KAYDI  (C4 soğuk e-posta · kişi verisi tutmayan ret tabanı)
-- ============================================================================
-- BULUNUŞ (1 Eki 2026, C4b): recla.app/ret sayfası ve 0056 ret_durum/ret_al CANLI
-- (ölçüm: /ret 200, ret_durum sahte jetonu gecerli=false döndürüyor). Ama o yol
-- jetonu `leads.unsub_token`ta arar: alıcı veritabanında TAM e-posta adresiyle
-- kayıtlı olmalı. C4 outreach makinesi (Robotlar/musteri-bulma/skills/outreach/
-- makine) adayları yerelde tutar; ürettiği jeton veritabanında yok → bağlantı
-- "geçersiz" düşer. Ret bağlantısı görünür ama çalışmaz = m.9/4 ihlali.
--
-- BU MIGRATION adres TUTMAYAN, VERİLMİŞ JETON KAYDI açar:
--   outreach_jeton(jeton_ozeti, verildi_at, ret_at, ret_ileti)
--   · jeton_ozeti = sha256(jeton) hex. Jetonun kendisi tutulmaz: tablo sızsa bile
--     geçerli bir ret bağlantısı üretilemez.
--   · E-posta adresi, ad, firma bu tabloya HİÇ yazılmaz (KVKK: en az veri).
--     Jeton ↔ adres özeti eşlemesi yalnız makinenin yerel defterinde.
--
-- NEDEN VERİLMİŞ JETON KAYDI (imza değil) — denetçi C4b B2:
--   İlk sürümde anon, biçimi doğru RASTGELE bir jetonla satır ekleyebiliyordu (çöp).
--   İki yol vardı: (1) sunucunun doğruladığı HMAC imzası, (2) verilmiş jeton kaydı.
--   (1) makine ile veritabanı arasında YENİ bir ortak gizli değer ister: kasaya yeni
--   dosya (kullanıcı eli) + veritabanına gizli değer yerleştirme + iki uçta dönüşüm.
--   (2) kasadaki MEVCUT `supabase-db` bağlantısıyla çalışır, gizli değer çoğaltmaz;
--   üstelik gönderimden önce "bu bağlantı gerçekten çalışır mı" sorusunu da cevaplar
--   (kayıtsız jeton = ölü ret bağlantısı → gönderim kapısı durur).
--   Seçim (2). Ret = VAR OLAN satırda UPDATE; anon hiçbir koşulda satır EKLEYEMEZ.
--
-- FONKSİYONLAR:
--   outreach_jeton_ver(jetonlar[])    → yalnız service_role. Makine gönderimden önce kaydeder.
--   outreach_jeton_durum(jetonlar[])  → anon. Yalnız VERİLMİŞ jetonlar döner (ret_at ile).
--                                       Sayfa: satır yok = geçersiz bağlantı. Makine: ret tabanı.
--   outreach_ret_al(jeton, ileti)     → anon. Tek tık. Kayıtsız jeton → ok=false, satır 0.
--                                       Hız sınırı YALNIZ başarısız (bozuk/kayıtsız) denemelere ve
--                                       KAYNAK BAŞINA: bir kaynak dakikada 120'yi aşınca o kaynağın
--                                       başarısızları "Çok fazla istek" alır.
--                                       KAYITLI jetonla ret ASLA sınırlanmaz (denetçi C4b H7: tek
--                                       ortak sayaç, 121 rastgele istekle gerçek alıcının retini
--                                       engelliyordu; 01M02GSQ ASR:432 "the working unsubscribe button").
--
-- Ders: 01M02GSQ (Mapping Global AI & Outreach Regulations) OCR:168 "let you send
--   first, then honour unsubscribes" · ASR:432 "the working unsubscribe button".
--   Tek tık + giriş yok: [DERS YOK] — Ticari İletişim Yönetmeliği m.9/4 (0056 notu).
-- ============================================================================

create table if not exists outreach_jeton (
  jeton_ozeti  text primary key
               check (jeton_ozeti ~ '^[0-9a-f]{64}$'),
  verildi_at   timestamptz not null default now(),
  ret_at       timestamptz,
  ret_ileti    text
               check (ret_ileti is null or ret_ileti ~ '^[a-z0-9][a-z0-9-]{0,95}$')
);

comment on table outreach_jeton is
  '0092: C4 outreach verilmiş ret jetonları. Yalnız sha256(jeton) + zamanlar + ileti
   kimliği. Adres/ad/firma YOK. Ret = ret_at doldurulur; anon satır ekleyemez.';

create table if not exists outreach_ret_sayac (
  dakika        timestamptz not null,
  kaynak_ozeti  text not null,
  deneme        int not null default 0,
  primary key (dakika, kaynak_ozeti)
);

comment on table outreach_ret_sayac is
  '0092: outreach_ret_al başarısız deneme sayacı, kaynak başına (kayıtlı jeton sayılmaz).
   Kaynak = istemci IP''si (PostgREST request.headers: cf-connecting-ip, yoksa x-forwarded-for
   ilk değer); HAM IP TUTULMAZ: HMAC-SHA256(ip | dakika, günlük gizli tuz). Tuzsuz sha256
   IPv4 uzayı küçük olduğu için geri çevrilebilirdi (şef 1 Eki 22:3x). Dakikada 1000 kaynaktan sonrası ortak
   "tasma" kovasına düşer (sahte başlıkla tablo şişirilemez). 1 saatten eskisi silinir.';

-- Günlük gizli tuz: YALNIZ veritabanında üretilir (gen_random_bytes), migration'da/diskte/
-- çıktıda değeri yoktur; gün dönünce yenisi üretilir, eskisi silinir. Kimse okuyamaz (RLS +
-- revoke); yalnız outreach_ret_al (security definer) kullanır.
create table if not exists outreach_ret_tuz (
  gun  date primary key,
  tuz  bytea not null check (octet_length(tuz) = 32)
);

comment on table outreach_ret_tuz is
  '0092: outreach_ret_sayac kaynak özeti için günlük gizli HMAC tuzu. Okunmaz, basılmaz.';

alter table outreach_ret_tuz   enable row level security;
revoke all on table outreach_ret_tuz from public, anon, authenticated, service_role;
alter table outreach_jeton     enable row level security;
alter table outreach_ret_sayac enable row level security;
-- Politika yok: anon/authenticated tabloları doğrudan okuyamaz, yazamaz.
revoke all on table outreach_jeton     from public, anon, authenticated;
revoke all on table outreach_ret_sayac from public, anon, authenticated;


create or replace function _outreach_jeton_ozeti(p_jeton text)
returns text
language sql
immutable
set search_path = public, pg_catalog
as $$
  select case when lower(btrim(coalesce(p_jeton, ''))) ~ '^[0-9a-f]{64}$'
              then encode(sha256(convert_to(lower(btrim(p_jeton)), 'UTF8')), 'hex') end
$$;


-- ---------------------------------------------------------------------------
-- 1) outreach_jeton_ver — yalnız service_role (makine, kasa `supabase-db`)
-- ---------------------------------------------------------------------------
create or replace function outreach_jeton_ver(p_jetonlar text[])
returns int
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_n int;
begin
  if coalesce(cardinality(p_jetonlar), 0) > 1000 then
    raise exception 'outreach_jeton_ver: en çok 1000 jeton (gelen %)', cardinality(p_jetonlar);
  end if;
  if exists (select 1 from unnest(coalesce(p_jetonlar, '{}')) x where _outreach_jeton_ozeti(x) is null) then
    raise exception 'outreach_jeton_ver: biçimi bozuk jeton (64 hex değil)';
  end if;
  insert into outreach_jeton (jeton_ozeti)
  select distinct _outreach_jeton_ozeti(x) from unnest(p_jetonlar) x
  on conflict (jeton_ozeti) do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

comment on function outreach_jeton_ver(text[]) is
  '0092: C4 makinesinin ürettiği ret jetonlarını kaydeder (yalnız özet). service_role.';


-- ---------------------------------------------------------------------------
-- 2) outreach_jeton_durum — anon: verilmiş mi, ret var mı
-- ---------------------------------------------------------------------------
create or replace function outreach_jeton_durum(p_jetonlar text[])
returns table (jeton text, ret_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if coalesce(cardinality(p_jetonlar), 0) > 1000 then
    raise exception 'outreach_jeton_durum: en çok 1000 jeton (gelen %)', cardinality(p_jetonlar);
  end if;
  return query
    select lower(btrim(x)), j.ret_at
      from unnest(coalesce(p_jetonlar, '{}')) x
      join outreach_jeton j on j.jeton_ozeti = _outreach_jeton_ozeti(x);
end $$;

comment on function outreach_jeton_durum(text[]) is
  '0092: verilen jetonlardan KAYITLI olanlar ve ret zamanı. Kayıtsız jeton satır döndürmez.';


-- ---------------------------------------------------------------------------
-- 3) outreach_ret_al — tek tıkla ret (yalnız kayıtlı jeton), hız sınırlı
-- ---------------------------------------------------------------------------
create or replace function outreach_ret_al(p_jeton text, p_ileti text default null)
returns table (ok boolean, mesaj text, zaten boolean)
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare v_ozet  text := _outreach_jeton_ozeti(p_jeton);
        v_ileti text := nullif(lower(btrim(coalesce(p_ileti, ''))), '');
        v_dk    timestamptz := date_trunc('minute', now());
        v_say   int;
        v_bas   json := nullif(current_setting('request.headers', true), '')::json;
        v_kay   text;
        v_tuz   bytea;
        v_once  timestamptz;
        v_var   boolean;
begin
  if v_ozet is not null then
    select true, j.ret_at into v_var, v_once from outreach_jeton j where j.jeton_ozeti = v_ozet;
  end if;

  if v_var is null then
    -- Başarısız deneme (bozuk ya da kayıtsız jeton): satır EKLENMEZ, yalnız sayaç artar.
    -- Kayıtlı jeton bu dala hiç girmez → sayaç ne kadar dolsa da gerçek ret engellenmez.
    v_kay := btrim(split_part(coalesce(v_bas->>'cf-connecting-ip', v_bas->>'x-forwarded-for', ''), ',', 1));
    insert into outreach_ret_tuz (gun, tuz) values (current_date, gen_random_bytes(32))
    on conflict (gun) do nothing;
    delete from outreach_ret_tuz where gun < current_date;
    select t.tuz into v_tuz from outreach_ret_tuz t where t.gun = current_date;
    v_kay := encode(hmac(convert_to(coalesce(nullif(v_kay, ''), 'bilinmiyor') || '|' || v_dk::text, 'UTF8'),
                         v_tuz, 'sha256'), 'hex');
    if not exists (select 1 from outreach_ret_sayac where dakika = v_dk and kaynak_ozeti = v_kay)
       and (select count(*) from outreach_ret_sayac where dakika = v_dk) >= 1000 then
      v_kay := 'tasma';
    end if;
    insert into outreach_ret_sayac (dakika, kaynak_ozeti, deneme) values (v_dk, v_kay, 1)
    on conflict (dakika, kaynak_ozeti) do update set deneme = outreach_ret_sayac.deneme + 1
    returning deneme into v_say;
    delete from outreach_ret_sayac where dakika < now() - interval '1 hour';
    ok := false; zaten := false;
    mesaj := case when v_say > 120 then 'Çok fazla istek. Bir dakika sonra tekrar dene.'
                  when v_ozet is null then 'Bağlantı geçersiz.'
                  else 'Bağlantı geçersiz ya da süresi dolmuş.' end;
    return next; return;
  end if;

  if v_ileti is not null and v_ileti !~ '^[a-z0-9][a-z0-9-]{0,95}$' then
    v_ileti := null;          -- bozuk ileti kimliği reti ENGELLEMEZ, yalnız yazılmaz
  end if;

  update outreach_jeton
     set ret_at = coalesce(ret_at, now()),
         ret_ileti = coalesce(ret_ileti, v_ileti)
   where jeton_ozeti = v_ozet;

  ok := true;
  zaten := (v_once is not null);
  mesaj := 'Kaydedildi. Bu adrese bir daha ticari ileti gönderilmeyecek.';
  return next;
end $$;

comment on function outreach_ret_al(text, text) is
  '0092: C4 outreach tek tıkla ret. Giriş İSTEMEZ (m.9/4). Yalnız kayıtlı jeton;
   idempotent; başarısız denemeler dakikada 120 ile sınırlı, kayıtlı jeton sınırsız.';

revoke all on function _outreach_jeton_ozeti(text)        from public, anon, authenticated;
revoke all on function outreach_jeton_ver(text[])         from public, anon, authenticated;
revoke all on function outreach_jeton_durum(text[])       from public;
revoke all on function outreach_ret_al(text, text)        from public;
grant execute on function outreach_jeton_ver(text[])      to service_role;
grant execute on function outreach_jeton_durum(text[])    to anon, authenticated, service_role;
grant execute on function outreach_ret_al(text, text)     to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- 4) DOĞRULAMA — kırmızı örnekler dahil
-- ---------------------------------------------------------------------------
do $$
declare
  j1 text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);   -- verilmiş
  j2 text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);   -- verilmiş, ret yok
  jx text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);   -- VERİLMEMİŞ
  r record; n int; i int; v_eski_tuz bytea;
begin
  -- (a) kayıt: yalnız özet yazılır, jetonun kendisi değil
  if outreach_jeton_ver(array[j1, j2, j1]) <> 2 then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — jeton kaydı 2 satır değil';
  end if;
  if exists (select 1 from outreach_jeton where jeton_ozeti in (j1, j2)) then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — jetonun KENDİSİ tabloda';
  end if;

  -- (b) KIRMIZI: verilmemiş rastgele jeton → ret alınmaz, satır 0
  select count(*) into n from outreach_jeton;
  select * into r from outreach_ret_al(jx, 'c4-dogrulama-h1-g1') limit 1;
  if r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — VERİLMEMİŞ JETON KABUL EDİLDİ'; end if;
  if (select count(*) from outreach_jeton) <> n then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — verilmemiş jeton satır ekledi';
  end if;
  if exists (select 1 from outreach_jeton_durum(array[jx])) then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — verilmemiş jeton durum döndü';
  end if;

  -- (c) verilmiş jetonla ret
  select * into r from outreach_ret_al(j1, 'c4-dogrulama-h1-g1') limit 1;
  if not r.ok or r.zaten then raise exception '0092 DOĞRULAMA BAŞARISIZ — ret alınamadı (%)', r.mesaj; end if;

  -- (d) ikinci tık zarar vermiyor, "zaten" diyor, ilk ret zamanı korunur
  select * into r from outreach_ret_al(upper(j1), null) limit 1;
  if not r.ok or not r.zaten then raise exception '0092 DOĞRULAMA BAŞARISIZ — idempotens'; end if;

  -- (e) durum: ikisi kayıtlı, yalnız j1 retli
  select count(*) into n from outreach_jeton_durum(array[j1, j2, jx]);
  if n <> 2 then raise exception '0092 DOĞRULAMA BAŞARISIZ — durum % satır (2 beklenir)', n; end if;
  select count(*) into n from outreach_jeton_durum(array[j1, j2]) where ret_at is not null;
  if n <> 1 then raise exception '0092 DOĞRULAMA BAŞARISIZ — retli sayısı % (1 beklenir)', n; end if;

  -- (f) KIRMIZI: bozuk jeton
  select * into r from outreach_ret_al('abc', null) limit 1;
  if r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — KISA JETON KABUL EDİLDİ'; end if;
  begin
    perform outreach_jeton_ver(array['abc']);
    raise exception '0092 DOĞRULAMA BAŞARISIZ — bozuk jeton kaydedildi';
  exception when raise_exception then
    if sqlerrm like '0092 DOĞRULAMA%' then raise; end if;
  end;

  -- (g) bozuk ileti kimliği reti engellemez, yalnız yazılmaz
  select * into r from outreach_ret_al(j2, '<script>') limit 1;
  if not r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — bozuk ileti kimliği reti engelledi'; end if;
  if (select ret_ileti from outreach_jeton where jeton_ozeti = _outreach_jeton_ozeti(j2)) is not null then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — bozuk ileti kimliği yazıldı';
  end if;

  -- (h) KIRMIZI: 1000'den büyük sorgu
  begin
    perform * from outreach_jeton_durum(array_fill('0'::text, array[1001]));
    raise exception '0092 DOĞRULAMA BAŞARISIZ — 1001 jetonluk sorgu kabul edildi';
  exception when raise_exception then
    if sqlerrm like '0092 DOĞRULAMA%' then raise; end if;
  end;

  -- (i) KIRMIZI: hız sınırı — A kaynağından 125 rastgele (kayıtsız) deneme: A sınırlanır,
  --     B kaynağı sınırlanmaz, A'dan KAYITLI jetonla ret yine alınır (denetçi C4b H7 · şef ölçütü)
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.5, 10.0.0.1"}', true);
  for i in 1..125 loop
    select * into r from outreach_ret_al(md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text), null) limit 1;
  end loop;
  if r.ok or r.mesaj not like 'Çok fazla%' then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — hız sınırı çalışmadı (%)', r.mesaj;
  end if;
  if exists (select 1 from outreach_ret_sayac where kaynak_ozeti like '%203.0.113%') then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — ham IP sayaçta';
  end if;
  -- KIRMIZI: tuzsuz özet (sha256(ip|dakika)) geri çevrilebilir → sayaçta OLMAMALI
  if exists (select 1 from outreach_ret_sayac
              where kaynak_ozeti = encode(sha256(convert_to('203.0.113.5|' || date_trunc('minute', now())::text, 'UTF8')), 'hex')) then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — TUZSUZ IP özeti sayaçta (geri çevrilebilir)';
  end if;
  if (select count(*) from outreach_ret_tuz where gun = current_date) <> 1 then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — günün tuzu yok';
  end if;
  -- KIRMIZI (denetçi 5. tur bilgisi): tuz rastgele olmalı. Sabit/sıfır tuz "tuzsuz değil" denetimini
  -- geçer ama özet yine hesaplanabilir. Ölçü: sıfır anahtarlı HMAC eşleşmez · tuz silinip yeniden
  -- üretilince öncekinden farklı. Değer basılmaz, yalnız karşılaştırılır.
  if exists (select 1 from outreach_ret_sayac
              where kaynak_ozeti = encode(hmac(convert_to('203.0.113.5|' || date_trunc('minute', now())::text, 'UTF8'),
                                               decode(repeat('00', 32), 'hex'), 'sha256'), 'hex')) then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — SABİT (sıfır) tuzla özet sayaçta';
  end if;
  select tuz into v_eski_tuz from outreach_ret_tuz where gun = current_date;
  delete from outreach_ret_tuz where gun = current_date;
  perform set_config('request.headers', '{"x-forwarded-for":"192.0.2.44"}', true);
  perform outreach_ret_al(jx, null);
  if (select tuz from outreach_ret_tuz where gun = current_date) is not distinct from v_eski_tuz then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — tuz yeniden üretilince AYNI (rastgele değil)';
  end if;
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.5"}', true);
  perform set_config('request.headers', '{"x-forwarded-for":"198.51.100.7"}', true);
  select * into r from outreach_ret_al(jx, null) limit 1;
  if r.mesaj like 'Çok fazla%' then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — B kaynağı A yüzünden sınırlandı (tek ortak sayaç)';
  end if;
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.5"}', true);
  update outreach_jeton set ret_at = null where jeton_ozeti = _outreach_jeton_ozeti(j2);
  select * into r from outreach_ret_al(j2, 'c4-dogrulama-h1-g2') limit 1;
  if not r.ok then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — sel altında GERÇEK RET ENGELLENDİ (%)', r.mesaj;
  end if;
  if (select ret_at from outreach_jeton where jeton_ozeti = _outreach_jeton_ozeti(j2)) is null then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — sel altında ret yazılmadı';
  end if;

  delete from outreach_jeton where jeton_ozeti in (_outreach_jeton_ozeti(j1), _outreach_jeton_ozeti(j2));
  delete from outreach_ret_sayac;
  raise notice '0092 ✅ doğrulandı — yalnız verilmiş jetonla ret, rastgele jeton satır 0, jeton özetle tutuluyor, idempotens, hız sınırı (yalnız başarısızlara, kaynak başına; sel altında gerçek ret alınır), IP yalnız tuzlu HMAC, adres yok.';
end $$;
