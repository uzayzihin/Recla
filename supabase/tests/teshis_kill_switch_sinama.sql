-- ============================================================================
-- 0100 · Teşhis kill switch + koşu kaydı · DAVRANIŞ sınaması (yalnız test DB; tek işlem, sonda ROLLBACK)
-- ============================================================================
-- supabase/tests/teshis_kill_switch_sinama.py koşturur (Supabase varsayılan yetkileriyle yalıtılmış DB).
-- Kırmızı örnekler (PR #147 ek tur · a0GjG6td:5428-5431 "not available to everyone … log in to somewhere"):
-- anon / girişsiz / rolsüz girişli hesap anahtarı AÇAMAZ · varsayılan kapalı · satır yoksa kapalı (fail-closed) ·
-- platform kill switch teşhisi kapatır ama AÇMAZ · koşu kaydı kişisel alan ve bozuk kayıt kabul etmez.
-- ============================================================================
\set ON_ERROR_STOP on
begin;

create temp table _b (no int, ad text, gecti boolean, detay text);
create temp table _d (ad text primary key, deger text);
grant all on _b, _d to anon, authenticated, service_role;
create or replace function pg_temp.d(k text) returns text language sql as $$ select deger from _d where ad = k $$;
grant execute on function pg_temp.d(text) to anon, authenticated, service_role;
-- Oturum taklidi: sub (auth.uid shim) + JWT iddiaları (auth.jwt: aal = MFA düzeyi).
create or replace function pg_temp.oturum(k text, aal text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', pg_temp.d(k), true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.d(k), 'role', 'authenticated', 'aal', aal)::text, true) $$;
grant execute on function pg_temp.oturum(text, text) to anon, authenticated, service_role;

insert into _d values ('y', '00000000-0000-4000-8000-0000000100a1'), ('x', '00000000-0000-4000-8000-0000000100b1');
insert into auth.users (id, email) values
  (pg_temp.d('y')::uuid, '__t0100_y@recla.invalid'), (pg_temp.d('x')::uuid, '__t0100_x@recla.invalid');
insert into pcs_yoneticiler (kullanici_id, eposta, ekleyen) values (pg_temp.d('y')::uuid, '__t0100_y@recla.invalid', 'sınama');

-- ── Varsayılan: kapalı (YV7bVCQO:48 ilk koşu bilinçli açılır)
insert into _b select 1, 'teshis_enabled varsayılan KAPALI', not teshis_acik_mi(), teshis_acik_mi()::text;
insert into _b select 2, 'bilinen anahtar kısıtı teshis_enabled''ı kabul eder (satır var)',
  exists (select 1 from platform_flags where key = 'teshis_enabled'), null;
do $$ begin
  insert into platform_flags (key, value, reason) values ('teshis_enable', 'true'::jsonb, 'yazım hatası');
  insert into _b values (3, 'yazım hatalı anahtar reddedilir', false, 'kabul edildi');
exception when check_violation then insert into _b values (3, 'yazım hatalı anahtar reddedilir', true, sqlerrm); end $$;

-- ── Yetki: anon ve authenticated fonksiyonları nasıl görür
insert into _b select 4, 'anon teshis_anahtari çağıramaz', not has_function_privilege('anon', 'teshis_anahtari(boolean,text)', 'execute'), null;
insert into _b select 5, 'anon/authenticated teshis_acik_mi çağıramaz (yalnız service_role)',
  not has_function_privilege('anon', 'teshis_acik_mi()', 'execute') and not has_function_privilege('authenticated', 'teshis_acik_mi()', 'execute'), null;
insert into _b select 6, 'anon/authenticated teshis_kosu_kaydet çağıramaz',
  not has_function_privilege('anon', 'teshis_kosu_kaydet(jsonb)', 'execute') and not has_function_privilege('authenticated', 'teshis_kosu_kaydet(jsonb)', 'execute'), null;
insert into _b select 7, 'authenticated recla_kill_switch çağıramaz (0055 korunur)',
  not has_function_privilege('authenticated', 'recla_kill_switch(boolean,text)', 'execute'), null;

-- ── Kırmızı: girişsiz (auth.uid() yok) açamaz
do $$ begin
  perform teshis_anahtari(true, 'girişsiz deneme');
  insert into _b values (8, 'girişsiz çağrı anahtarı AÇAMAZ', false, 'açıldı');
exception when insufficient_privilege then insert into _b values (8, 'girişsiz çağrı anahtarı AÇAMAZ', true, sqlerrm); end $$;

-- ── Kırmızı: girişli ama PCS yönetici olmayan hesap açamaz
set local role authenticated; set local request.jwt.claim.role = 'authenticated';
select pg_temp.oturum('x', 'aal2');
do $$ begin
  perform teshis_anahtari(true, 'rolsüz deneme');
  insert into _b values (9, 'rolsüz girişli hesap anahtarı AÇAMAZ', false, 'açıldı');
exception when insufficient_privilege then insert into _b values (9, 'rolsüz girişli hesap anahtarı AÇAMAZ', true, sqlerrm); end $$;
reset role;
-- ── Kırmızı (a0GjG6td:5431-5432 "that login must also have 2fa or mfa"): PCS yönetici ama MFA'sız (aal1) AÇAMAZ
set local role authenticated; select pg_temp.oturum('y', 'aal1');
do $$ begin
  perform teshis_anahtari(true, 'aal1 deneme');
  insert into _b values (23, 'MFA''sız (aal1) PCS yönetici AÇAMAZ', false, 'açıldı');
exception when insufficient_privilege then insert into _b values (23, 'MFA''sız (aal1) PCS yönetici AÇAMAZ', true, sqlerrm); end $$;
-- aal iddiası hiç yoksa da RET
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.d('y'))::text, true);
do $$ begin
  perform teshis_anahtari(true, 'aal yok deneme');
  insert into _b values (24, 'aal iddiası olmayan oturum AÇAMAZ', false, 'açıldı');
exception when insufficient_privilege then insert into _b values (24, 'aal iddiası olmayan oturum AÇAMAZ', true, sqlerrm); end $$;
reset role;
insert into _b select 10, 'kırmızı denemelerden sonra hâlâ KAPALI', not teshis_acik_mi(), null;

-- ── Yeşil: girişli + MFA'lı (aal2) PCS yönetici açar · sebep zorunlu · events'e yazılır
set local role authenticated; select pg_temp.oturum('y', 'aal2');
do $$ begin
  perform teshis_anahtari(true, '   ');
  insert into _b values (11, 'sebepsiz çevirme reddedilir', false, 'kabul edildi');
exception when invalid_parameter_value then insert into _b values (11, 'sebepsiz çevirme reddedilir', true, sqlerrm); end $$;
insert into _d select 'acma', teshis_anahtari(true, '__t0100 ilk canlı koşu')::text;
reset role;
insert into _b select 12, 'PCS yönetici AÇAR (girişli)', teshis_acik_mi(), pg_temp.d('acma');
insert into _b select 13, 'açma events''e yazıldı (kim · sebep · önceki)',
  exists (select 1 from events where type = 'platform.teshis_anahtari' and payload->>'sebep' = '__t0100 ilk canlı koşu'
           and payload->>'kullanici' = pg_temp.d('y') and payload->'onceki' = 'false'::jsonb and payload->>'aal' = 'aal2'
           and severity = 'info'), null;

-- ── Kırmızı: KAPATMA da MFA ister (aal1 PCS yönetici kapatamaz) · aal2 kapatır
set local role authenticated; select pg_temp.oturum('y', 'aal1');
do $$ begin
  perform teshis_anahtari(false, 'aal1 kapatma');
  insert into _b values (25, 'MFA''sız (aal1) PCS yönetici KAPATAMAZ', false, 'kapattı');
exception when insufficient_privilege then insert into _b values (25, 'MFA''sız (aal1) PCS yönetici KAPATAMAZ', true, sqlerrm); end $$;
reset role;
insert into _b select 26, 'aal1 kapatma denemesinden sonra hâlâ AÇIK', teshis_acik_mi(), null;
set local role authenticated; select pg_temp.oturum('y', 'aal2');
select teshis_anahtari(false, '__t0100 aal2 kapatma');
reset role;
insert into _b select 27, 'MFA''lı (aal2) PCS yönetici KAPATIR', not teshis_acik_mi(), null;
set local role authenticated; select pg_temp.oturum('y', 'aal2');
select teshis_anahtari(true, '__t0100 yeniden aç');
reset role;

-- ── Platform kill switch: KAPATIR (teşhis dahil) ama AÇMAZ
select count(*) from recla_kill_switch(false, '__t0100 panik');
insert into _b select 14, 'recla_kill_switch(false) teşhisi de KAPATIR', not teshis_acik_mi(), null;
select count(*) from recla_kill_switch(true, '__t0100 gönderim geri');
insert into _b select 15, 'recla_kill_switch(true) teşhisi AÇMAZ (açma yalnız teshis_anahtari)', not teshis_acik_mi(),
  (select value::text from platform_flags where key = 'teshis_enabled');
insert into _b select 16, 'recla_kill_switch(true) gönderimi yine açar (0055 davranışı)',
  (select value = 'true'::jsonb from platform_flags where key = 'send_enabled'), null;

-- ── Fail-closed: satır yoksa / değer bozuksa KAPALI
update platform_flags set value = '"true"'::jsonb where key = 'teshis_enabled';
insert into _b select 17, 'değer metin "true" ise KAPALI (yalnız jsonb true açar)', not teshis_acik_mi(), null;
delete from platform_flags where key = 'teshis_enabled';
insert into _b select 18, 'satır yoksa KAPALI (fail-closed)', not teshis_acik_mi(), null;
set local role authenticated; select pg_temp.oturum('y', 'aal2');
select teshis_anahtari(true, '__t0100 satır yeniden');
reset role;
insert into _b select 19, 'satır yokken yönetici açarsa satır yeniden yazılır', teshis_acik_mi(), null;

-- ── Koşu kaydı (lX9YlG3M:394-399 cost per run)
-- n8n kosuKapat çıktısının birebir biçimi (test/n8n-teshis-model.test.mjs aynı alanları sınar)
insert into _d select 'kosu', teshis_kosu_kaydet(jsonb_build_object('sonuc', 'ok', 'neden', null, 'cagri', 1, 'basarili', 1,
  'usd', 0.03912, 'jeton', jsonb_build_object('girdi', 120, 'onbellek_yazma', 0, 'onbellek_okuma', 5041, 'cikti', 900),
  'model', 'claude-opus-5-5', 'sure_ms', 9100, 'gun', '2026-10-06'))::text;
insert into _b select 20, 'koşu kaydı events''e teshis.kosu (info) olarak yazılır',
  exists (select 1 from events where id = pg_temp.d('kosu')::bigint and type = 'teshis.kosu' and severity = 'info'
           and (payload->>'usd')::numeric = 0.03912 and owner_id is null), pg_temp.d('kosu');
insert into _d select 'kosu_hata', teshis_kosu_kaydet('{"sonuc":"hata","cagri":2,"usd":0.77,"jeton":{}}'::jsonb)::text;
insert into _b select 29, 'tavan sınırındaki gerçekçi koşu kabul (usd 1,157 · 40 sn · 48.000 çıktı · bilinen model)',
  teshis_kosu_kaydet(jsonb_build_object('sonuc', 'hata', 'neden', 'upstream', 'cagri', 3, 'basarili', 0, 'usd', 1.15737,
    'jeton', jsonb_build_object('girdi', 39000, 'onbellek_yazma', 0, 'onbellek_okuma', 0, 'cikti', 48000),
    'model', 'claude-opus-5-5', 'sure_ms', 40000, 'gun', '2026-10-06')) is not null, null;
insert into _b select 21, 'hatalı koşu warn olarak yazılır',
  (select severity from events where id = pg_temp.d('kosu_hata')::bigint) = 'warn', pg_temp.d('kosu_hata');
-- Denetçi 2. tur sondası: kara liste bu 5 kişisel kaydı KABUL ediyordu → izin listesi hepsini RET etmeli
do $$ declare k jsonb; n int := 0; begin
  foreach k in array array[
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{"isletme":"Pusula Kafe"}}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"neden":"Pusula Kafe Kadıköy"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"eposta":"ali@ornek.com"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"isletme_adi":"Pusula"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"ISLETME":"Pusula"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"model":"Pusula Kafe"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"gun":"Kadıköy"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{"girdi":"Pusula"}}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{"telefon":5321234567}}',
    '{"sonuc":"ok","cagri":1,"usd":5321234567,"jeton":{}}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"sure_ms":5321234567,"jeton":{}}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{"girdi":5321234567}}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"model":"claude-pusula-kafe-kadikoy"}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{"yas":42}}']::jsonb[] loop
    begin perform teshis_kosu_kaydet(k); exception when invalid_parameter_value then n := n + 1; end;
  end loop;
  insert into _b values (28, 'kişisel/serbest metin taşıyan koşu kaydı reddedilir: iç içe · neden metni · e-posta · ad türevi · büyük harf · model · gün · jeton metni · jeton içinde sayı biçimli telefon · denetçi 3. tur: usd/sure_ms/jeton.girdi telefon büyüklüğünde · uydurma claude- model adı · tavan altı iç içe kişisel sayı (14/14)', n = 14, n::text);
end $$;
do $$ declare k jsonb; n int := 0; begin
  foreach k in array array[
    '{"sonuc":"ok","cagri":0,"usd":0.1,"jeton":{}}', '{"sonuc":"ok","cagri":4,"usd":0.1,"jeton":{}}',
    '{"sonuc":"belki","cagri":1,"usd":0.1,"jeton":{}}', '{"sonuc":"ok","cagri":1,"usd":-1,"jeton":{}}',
    '{"sonuc":"ok","cagri":1,"usd":"0.1","jeton":{}}', '{"sonuc":"ok","cagri":1,"usd":0.1}',
    '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"isletme":"Pusula"}', '{"sonuc":"ok","cagri":1,"usd":0.1,"jeton":{},"ip_hash":"h"}']::jsonb[] loop
    begin perform teshis_kosu_kaydet(k); exception when invalid_parameter_value then n := n + 1; end;
  end loop;
  insert into _b values (22, 'bozuk ya da kişisel alanlı koşu kaydı reddedilir (8/8)', n = 8, n::text);
end $$;

-- ── Sonuç
\echo
select format('  %s %2s · %s%s', case when gecti then '✅' else '❌' end, no, ad,
              case when gecti then '' else '  ← ' || coalesce(detay, '') end)
  from _b order by no \g
do $$
declare v_top int; v_kir int;
begin
  select count(*), count(*) filter (where not gecti) into v_top, v_kir from _b;
  if v_kir > 0 or v_top < 29 then
    raise exception '0100 ❌ teşhis kill switch sınaması: % kırmızı / % (beklenen 29)', v_kir, v_top;
  end if;
  raise notice '0100 ✅ teşhis kill switch sınaması % / % (girişsiz/rolsüz/MFA''sız açamaz-kapatamaz · varsayılan ve satırsız kapalı · platform kapatır açmaz · koşu kaydı)', v_top - v_kir, v_top;
end $$;
rollback;
