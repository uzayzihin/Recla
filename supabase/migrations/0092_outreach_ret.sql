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
-- BU MIGRATION ayrı, adres TUTMAYAN bir ret kaydı açar:
--   outreach_ret(jeton, ileti_kimligi, ret_at)
--   · jeton: makinenin alıcı başına ürettiği 64 haneli rastgele hex (secrets.token_hex(32)).
--     Jeton ↔ adres eşlemesi YALNIZ makinenin yerel defterinde (adres özeti, sha256).
--   · ileti_kimligi: hangi iletinin bağlantısı tıklandı (c4-<aday>-h<hafta>-g<gün>).
--   · ret_at: zaman.
--   E-posta adresi, ad, firma bu tabloya HİÇ yazılmaz (KVKK: en az veri).
--
-- İKİ FONKSİYON, ikisi de anon (ret sayfası oturumsuz çalışır, m.9/4):
--   outreach_ret_al(jeton, ileti)  → kayıt. İdempotent: ikinci tık zarar vermez.
--   outreach_ret_sorgu(jetonlar[]) → hangi jetonlar ret verdi. Makine HER gönderim
--     kapısından önce sorar; sayfa "zaten ret" demek için tek jetonla sorar.
--
-- GÜVENLİK: jeton 256 bit rastgele; bilmeyen başkası adına ret veremez, sorgu
--   bilinmeyen jeton için boş döner (adres yok, sızacak bir şey yok).
--   Bilinen açık: anon biçimi doğru rastgele jetonla satır ekleyebilir (çöp satır,
--   kimseye bağlı değil). Hız sınırı yok — ölçülmüş risk, sahibi bu migration değil.
--
-- Ders: 01M02GSQ (Mapping Global AI & Outreach Regulations) OCR:168 "let you send
--   first, then honour unsubscribes" · ASR:432 "the working unsubscribe button".
--   Tek tık + giriş yok: [DERS YOK] — Ticari İletişim Yönetmeliği m.9/4 (0056 notu).
-- ============================================================================

create table if not exists outreach_ret (
  jeton          text primary key
                 check (jeton ~ '^[0-9a-f]{64}$'),
  ileti_kimligi  text
                 check (ileti_kimligi is null or ileti_kimligi ~ '^[a-z0-9][a-z0-9-]{0,95}$'),
  ret_at         timestamptz not null default now()
);

comment on table outreach_ret is
  '0092: C4 outreach ret kaydı. Adres/ad/firma YOK; yalnız rastgele jeton + ileti
   kimliği + zaman. Jeton ↔ adres özeti eşlemesi makinenin yerel defterinde.';

alter table outreach_ret enable row level security;
-- Politika yok: anon/authenticated tabloyu doğrudan okuyamaz, yazamaz. Erişim yalnız
-- aşağıdaki iki security definer fonksiyonla.
revoke all on table outreach_ret from public, anon, authenticated;


-- ---------------------------------------------------------------------------
-- 1) outreach_ret_al — tek tıkla ret
-- ---------------------------------------------------------------------------
create or replace function outreach_ret_al(p_jeton text, p_ileti text default null)
returns table (ok boolean, mesaj text, zaten boolean)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_jeton text := lower(btrim(coalesce(p_jeton, '')));
        v_ileti text := nullif(lower(btrim(coalesce(p_ileti, ''))), '');
        v_n int;
begin
  if v_jeton !~ '^[0-9a-f]{64}$' then
    ok := false; mesaj := 'Bağlantı geçersiz.'; zaten := false; return next; return;
  end if;
  -- Bozuk ileti kimliği reti ENGELLEMEZ (ret her koşulda alınır); yalnız kaydedilmez.
  if v_ileti is not null and v_ileti !~ '^[a-z0-9][a-z0-9-]{0,95}$' then
    v_ileti := null;
  end if;

  insert into outreach_ret (jeton, ileti_kimligi) values (v_jeton, v_ileti)
  on conflict (jeton) do nothing;
  get diagnostics v_n = row_count;

  ok := true;
  zaten := (v_n = 0);
  mesaj := 'Kaydedildi. Bu adrese bir daha ticari ileti gönderilmeyecek.';
  return next;
end $$;

comment on function outreach_ret_al(text, text) is
  '0092: C4 outreach tek tıkla ret. Giriş İSTEMEZ (m.9/4). İdempotent.';


-- ---------------------------------------------------------------------------
-- 2) outreach_ret_sorgu — gönderimden önce ret tabanı
-- ---------------------------------------------------------------------------
create or replace function outreach_ret_sorgu(p_jetonlar text[])
returns table (jeton text, ret_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
begin
  if coalesce(cardinality(p_jetonlar), 0) > 1000 then
    raise exception 'outreach_ret_sorgu: en çok 1000 jeton (gelen %)', cardinality(p_jetonlar);
  end if;
  return query
    select r.jeton, r.ret_at
      from outreach_ret r
     where r.jeton = any (select lower(btrim(x)) from unnest(coalesce(p_jetonlar, '{}')) x);
end $$;

comment on function outreach_ret_sorgu(text[]) is
  '0092: verilen jetonlardan ret verenler. Bilinmeyen jeton boş döner.';

revoke all on function outreach_ret_al(text, text)  from public;
revoke all on function outreach_ret_sorgu(text[])   from public;
grant execute on function outreach_ret_al(text, text) to anon, authenticated, service_role;
grant execute on function outreach_ret_sorgu(text[])  to anon, authenticated, service_role;


-- ---------------------------------------------------------------------------
-- 3) DOĞRULAMA — kırmızı örnekler dahil
-- ---------------------------------------------------------------------------
do $$
declare
  j1 text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);
  j2 text := md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text);
  r record; n int;
begin
  -- (a) ret alınıyor mu?
  select * into r from outreach_ret_al(j1, 'c4-dogrulama-h1-g1') limit 1;
  if not r.ok or r.zaten then raise exception '0092 DOĞRULAMA BAŞARISIZ — ret alınamadı (%)', r.mesaj; end if;

  -- (b) ikinci tık zarar vermiyor, "zaten" diyor
  select * into r from outreach_ret_al(upper(j1), null) limit 1;
  if not r.ok or not r.zaten then raise exception '0092 DOĞRULAMA BAŞARISIZ — idempotens'; end if;
  select count(*) into n from outreach_ret where jeton = j1;
  if n <> 1 then raise exception '0092 DOĞRULAMA BAŞARISIZ — çift satır (%)', n; end if;

  -- (c) sorgu: ret veren döner, vermeyen dönmez
  select count(*) into n from outreach_ret_sorgu(array[j1, j2]);
  if n <> 1 then raise exception '0092 DOĞRULAMA BAŞARISIZ — sorgu % satır (1 beklenir)', n; end if;
  select count(*) into n from outreach_ret_sorgu(array[j2]);
  if n <> 0 then raise exception '0092 DOĞRULAMA BAŞARISIZ — ret vermeyen jeton döndü'; end if;

  -- (d) KIRMIZI: bozuk jeton kabul edilmemeli
  select * into r from outreach_ret_al('abc', null) limit 1;
  if r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — KISA JETON KABUL EDİLDİ'; end if;
  select * into r from outreach_ret_al(repeat('g', 64), null) limit 1;
  if r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — HEX DIŞI JETON KABUL EDİLDİ'; end if;

  -- (e) bozuk ileti kimliği reti engellemez, yalnız kaydedilmez
  select * into r from outreach_ret_al(j2, '<script>') limit 1;
  if not r.ok then raise exception '0092 DOĞRULAMA BAŞARISIZ — bozuk ileti kimliği reti engelledi'; end if;
  if (select ileti_kimligi from outreach_ret where jeton = j2) is not null then
    raise exception '0092 DOĞRULAMA BAŞARISIZ — bozuk ileti kimliği yazıldı';
  end if;

  -- (f) KIRMIZI: 1000'den büyük sorgu reddedilmeli
  begin
    perform * from outreach_ret_sorgu(array_fill('0'::text, array[1001]));
    raise exception '0092 DOĞRULAMA BAŞARISIZ — 1001 jetonluk sorgu kabul edildi';
  exception when raise_exception then
    if sqlerrm like '0092 DOĞRULAMA%' then raise; end if;
  end;

  delete from outreach_ret where jeton in (j1, j2);
  raise notice '0092 ✅ doğrulandı — oturumsuz ret, idempotens, sorgu, bozuk jeton reddi, adres tutulmuyor.';
end $$;
