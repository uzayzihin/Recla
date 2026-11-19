-- 0114 icerik_dokum sınaması: senaryo.sql'den sonra aynı veritabanında koşar; kendi işletmeleriyle (ee, ff) kendi kendine yeter.
-- Göç uygulanmamışsa ilk çağrıda düşer (kırmızı).
\set ON_ERROR_STOP 1
do $$
declare
  E constant uuid := '00000000-0000-0000-0000-0000000000ee'; F constant uuid := '00000000-0000-0000-0000-0000000000ff';
  UE constant uuid := '00000000-0000-0000-0000-0000000000e1'; UF constant uuid := '00000000-0000-0000-0000-0000000000f1';
  v jsonb; v_n int; v_s text; v_ay_icinde boolean; v_bugun timestamptz := date_trunc('day', now()); v_i int;
begin
  -- hazırlık: iki müşteri işletmesi, motor satın alınmış
  insert into owners (id, auth_user_id) values (E, UE), (F, UF);
  set role service_role;
  perform isletme_motoru_satin_alindi(E, 'icerik', now() + interval '30 days', 'dokum-e');
  perform isletme_motoru_satin_alindi(F, 'icerik', now() + interval '30 days', 'dokum-f');
  reset role;
  -- ekrandan gerçek yolla bir sohbet ve bir eylem (open; olay izine düşer)
  perform set_config('test.uid', UE::text, false); perform set_config('test.owner', E::text, false); perform set_config('test.yonetici', 'f', false);
  set role authenticated;
  perform icerik_sohbet_gonder('döküm sınaması');
  perform icerik_eylem_iste('bulucu_tara', '{}');
  reset role;
  -- E'nin geçmişi: bugün 3 başarılı sohbet (ikisi işçi süresiyle, biri yalnız başlangıç-bitişle), 1 süresiz başarısız; 3 gün ve 40 gün önce birer sohbet
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, output, basladi_at, bitti_at, created_at) values
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{"sure_ms":1000}', null, null, v_bugun + interval '1 minute'),
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{"sure_ms":2000}', null, null, v_bugun + interval '1 minute'),
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{}', v_bugun + interval '2 minutes', v_bugun + interval '2 minutes 3 seconds', v_bugun + interval '2 minutes'),
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'failed', '{}', null, null, v_bugun + interval '3 minutes'),
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{"sure_ms":500}', null, null, v_bugun - interval '3 days'),
    (E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{"sure_ms":700}', null, null, v_bugun - interval '40 days');
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, created_at) values
    (E, 'icerik', 'icerik.eylem.video_uret', 'icerik_eylem', gen_random_uuid(), 'passed', '{"arac":"video_uret"}', v_bugun + interval '1 minute'),
    (E, 'icerik', 'icerik.eylem.video_uret', 'icerik_eylem', gen_random_uuid(), 'passed', '{"arac":"video_uret"}', v_bugun + interval '1 minute'),
    (E, 'icerik', 'icerik.eylem.video_uret', 'icerik_eylem', gen_random_uuid(), 'failed', '{"arac":"video_uret"}', v_bugun + interval '1 minute'),
    (E, 'icerik', 'icerik.eylem.paylas',     'icerik_eylem', gen_random_uuid(), 'passed', '{"arac":"paylas"}',     v_bugun + interval '1 minute');
  -- F'nin bugün 7 sohbeti ve gizli olayı (E'de görünmemeli)
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, output)
    select F, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed', '{"sure_ms":9}' from generate_series(1, 7);
  perform log_event(F, 'icerik.dur', null, '{"dur":true,"neden":"ff-gizli-neden"}', 'owner');
  -- E'nin olayları: 60 nabız (izde görünmez), uzun nedenli DUR, bilinmeyen alanlı eylem
  for v_i in 1..60 loop perform log_event(E, 'icerik.nabiz', null, '{"isci":"isci-1","isletme_sayisi":42}', 'engine'); end loop;
  perform log_event(E, 'icerik.dur', null, jsonb_build_object('dur', true, 'neden', repeat('n', 500)), 'owner');
  perform log_event(E, 'icerik.eylem', null, '{"arac":"paylas","gizli_alan":"sizmamali"}', 'owner');
  -- anlık görüntüler
  insert into icerik_durum (owner_id, durum, yazim_no, isci) values (E, jsonb_build_object(
    'kuyruk', jsonb_build_array(
      jsonb_build_object('kimlik', 'v1', 'durum', 'onay_bekliyor', 'olusturma', now(), 'uretim', jsonb_build_object('bitis', now())),
      jsonb_build_object('kimlik', 'v2', 'durum', 'revize', 'olusturma', now() - interval '10 days', 'uretim', jsonb_build_object('bitis', now() - interval '10 days')),
      jsonb_build_object('kimlik', 'v3', 'durum', 'zamanlandi', 'olusturma', now(), 'uretim', jsonb_build_object('bitis', now()), 'onay_zamani', now()),
      jsonb_build_object('kimlik', 'v4', 'durum', 'paylasildi', 'olusturma', now(), 'uretim', jsonb_build_object('bitis', now()), 'onay_zamani', now(), 'paylasim_zamani', now()),
      jsonb_build_object('kimlik', 'v5', 'durum', 'reddedildi', 'olusturma', now(), 'uretim', jsonb_build_object('bitis', now())),
      jsonb_build_object('kimlik', 'v6', 'durum', 'uretim_hatasi', 'olusturma', now(), 'uretim', jsonb_build_object('bitis', now(), 'hata', jsonb_build_object('kod', 'HF_HATA'))),
      jsonb_build_object('kimlik', 'v7', 'durum', 'atlandi', 'olusturma', 'bozuk-tarih'),
      jsonb_build_object('kimlik', 'v8', 'durum', 'uretiliyor', 'olusturma', now())),
    'paylasilanlar', jsonb_build_array(
      jsonb_build_object('kimlik', 'eski', 'hesap', '@e', 'tarz', 'Eski', 'zaman', now() - interval '20 days', 'yerler', '["instagram"]'::jsonb, 'sonuc', jsonb_build_object('instagram', jsonb_build_object('medya', '1'))),
      jsonb_build_object('kimlik', 'v4', 'hesap', '@e', 'tarz', 'Yeni', 'zaman', now(), 'yerler', '["instagram","facebook"]'::jsonb, 'sonuc', jsonb_build_object('instagram', jsonb_build_object('medya', '2'), 'facebook', jsonb_build_object('medya', '3')))),
    'harcama', jsonb_build_object('kaynak', 'higgsfield', 'gun', to_char(now(), 'YYYY-MM-DD'), 'gercek', jsonb_build_object('bugun', jsonb_build_object('kredi', 208, 'is', 2)),
      'pay_bugun', 208, 'tavan', jsonb_build_object('gun', 240, 'platform', 960), 'son_isler', '[]'::jsonb, 'dosya', '/gizli/yol.mp4')), 1, 'isci-1');
  insert into icerik_durum (owner_id, durum, yazim_no, isci) values (F, jsonb_build_object('kuyruk', jsonb_build_array(
      jsonb_build_object('kimlik', 'f1', 'durum', 'paylasildi', 'olusturma', now(), 'paylasim_zamani', now())), 'paylasilanlar', '[]'::jsonb,
    'harcama', jsonb_build_object('kaynak', 'deneme', 'pay_bugun', 77, 'tavan', jsonb_build_object('gun', 240))), 1, 'isci-1');

  -- D1 E dökümü: sohbet sayıları ve süre (tahmin yok: süresiz başarısız "ölçülmedi" sayılır)
  set role authenticated;
  v := icerik_dokum();
  reset role;
  -- bugün: 4 kayıt + ekrandan açılan 1 (sürüyor)
  if (v->'donem'->'bugun'->'sohbet'->>'istek')::int <> 5 or (v->'donem'->'bugun'->'sohbet'->>'basarili')::int <> 3
     or (v->'donem'->'bugun'->'sohbet'->>'basarisiz')::int <> 1 or (v->'donem'->'bugun'->'sohbet'->>'suruyor')::int <> 1
     or (v->'donem'->'bugun'->'sohbet'->>'sure_ms')::numeric <> 6000 or (v->'donem'->'bugun'->'sohbet'->>'sure_olculen')::int <> 3
     or (v->'donem'->'bugun'->'sohbet'->>'sure_olculmeyen')::int <> 1 then
    raise exception 'D1 bugün sohbet: %', v->'donem'->'bugun'->'sohbet'; end if;
  -- D2 hafta ve ay (40 gün önceki hiçbirinde; 3 gün önceki haftada, ayda yalnız aynı aydaysa)
  v_ay_icinde := v_bugun - interval '3 days' >= date_trunc('month', now());
  if (v->'donem'->'hafta'->'sohbet'->>'istek')::int <> 6 or (v->'donem'->'hafta'->'sohbet'->>'sure_ms')::numeric <> 6500
     or (v->'donem'->'ay'->'sohbet'->>'istek')::int <> 5 + v_ay_icinde::int then
    raise exception 'D2 hafta/ay: hafta % · ay %', v->'donem'->'hafta'->'sohbet', v->'donem'->'ay'->'sohbet'; end if;
  -- D3 eylemler araç adına göre
  if (v->'donem'->'bugun'->'eylem'->>'istek')::int <> 5 or (v->'donem'->'bugun'->'eylem'->>'basarili')::int <> 3
     or (v->'donem'->'bugun'->'eylem'->>'basarisiz')::int <> 1 or (v->'donem'->'bugun'->'eylem'->>'suruyor')::int <> 1
     or (v->'donem'->'bugun'->'eylem'->'araclar'->0) <> '{"arac":"video_uret","istek":3,"basarili":2,"basarisiz":1}'::jsonb
     or not (v->'donem'->'bugun'->'eylem'->'araclar') @> '[{"arac":"paylas","istek":1,"basarili":1,"basarisiz":0},{"arac":"bulucu_tara","istek":1,"basarili":0,"basarisiz":0}]'::jsonb
     or jsonb_array_length(v->'donem'->'bugun'->'eylem'->'araclar') <> 3 then
    raise exception 'D3 eylemler: %', v->'donem'->'bugun'->'eylem'; end if;
  -- D4 günlük pay: müşteri işletmesi 50 / 125; kredi işçinin özetinden
  if v->'pay' <> jsonb_build_object('sohbet', '{"kullanilan":5,"pay":50}'::jsonb, 'eylem', '{"kullanilan":5,"pay":125}'::jsonb,
       'kredi', jsonb_build_object('kullanilan', 208, 'pay', 240, 'gun', to_char(now(), 'YYYY-MM-DD')), 'ortak_havuz', true) then
    raise exception 'D4 pay: %', v->'pay'; end if;
  -- D5 videolar: şimdiki hâl ve bugünkü sayılar; ret tarihi yok (null), bozuk tarih düşürmez
  if v->'video'->'anlik' <> '{"toplam":8,"uretimde":1,"onay_bekleyen":2,"onaylanan_bekleyen":1,"paylasilan":1,"reddedilen":1,"atlanan":1,"sorunlu":1}'::jsonb then
    raise exception 'D5 anlık: %', v->'video'->'anlik'; end if;
  if v->'donem'->'bugun'->'video' <> '{"istenen":6,"uretilen":4,"onaylanan":2,"paylasilan":1,"reddedilen":null}'::jsonb
     or (v->'donem'->'hafta'->'video'->>'istenen')::int <> 6 or (v->'donem'->'ay'->'video'->>'uretilen')::int < 4 then
    raise exception 'D5b dönem videoları: %', v->'donem'; end if;
  -- D6 son paylaşılanlar: yeni önde, Instagram ve Facebook işaretli, adres kayıtta yok (null)
  if jsonb_array_length(v->'video'->'son_paylasilanlar') <> 2 or v->'video'->'son_paylasilanlar'->0->>'tarz' <> 'Yeni'
     or (v->'video'->'son_paylasilanlar'->0->>'instagram')::boolean is not true or (v->'video'->'son_paylasilanlar'->0->>'facebook')::boolean is not true
     or (v->'video'->'son_paylasilanlar'->1->>'facebook')::boolean is not false or v->'video'->'son_paylasilanlar'->0->'adres' <> 'null'::jsonb then
    raise exception 'D6 paylaşılanlar: %', v->'video'->'son_paylasilanlar'; end if;
  -- D7 kredi özeti yalnız bilinen alanlarla (dosya yolu geçmez)
  if v->'kredi' ? 'dosya' or v->'kredi'->>'kaynak' <> 'higgsfield' or (v->'kredi'->>'pay_bugun')::int <> 208 then
    raise exception 'D7 kredi: %', v->'kredi'; end if;
  -- D8 olay izi: nabız yok, en çok 50, yeni önde; bilinmeyen alan ve başka işletmenin olayı yok; serbest metin 200'de kesilir
  select count(*) into v_n from jsonb_array_elements(v->'olaylar') o where o->>'tur' = 'icerik.nabiz';
  if v_n <> 0 then raise exception 'D8 nabız izde (%)', v_n; end if;
  if jsonb_array_length(v->'olaylar') <> 5 then raise exception 'D8b olay sayısı % (5 beklenirdi): %', jsonb_array_length(v->'olaylar'), v->'olaylar'; end if;
  if v->'olaylar'->0->>'tur' <> 'icerik.eylem' or v->'olaylar'->0->'ayrinti' <> '{"arac":"paylas"}'::jsonb then
    raise exception 'D8c son olay ya da süzgeç: %', v->'olaylar'->0; end if;
  if char_length(v->'olaylar'->1->'ayrinti'->>'neden') <> 200 then raise exception 'D8d neden kesilmedi'; end if;
  if not (v->'olaylar') @> '[{"tur":"motor.satin_alindi"},{"tur":"icerik.sohbet"},{"tur":"icerik.eylem","ayrinti":{"arac":"bulucu_tara"}}]'::jsonb then
    raise exception 'D8e olay izi eksik: %', v->'olaylar'; end if;
  if (v::text) like '%ff-gizli%' or (v::text) like '%isletme_sayisi%' or (v::text) like '%sizmamali%' or (v::text) like '%/gizli/%' then
    raise exception 'D8f dökümde sızıntı'; end if;
  -- D9 yalıtım: F kendi dökümünü görür, E'ninkini görmez
  perform set_config('test.uid', UF::text, false); perform set_config('test.owner', F::text, false);
  set role authenticated; v := icerik_dokum(); reset role;
  if (v->'donem'->'bugun'->'sohbet'->>'istek')::int <> 7 or (v->'donem'->'bugun'->'eylem'->>'istek')::int <> 0
     or (v->'video'->'anlik'->>'toplam')::int <> 1 or (v->'kredi'->>'pay_bugun')::int <> 77
     or jsonb_array_length(v->'olaylar') <> 2 or not (v->'olaylar') @> '[{"tur":"icerik.dur","ayrinti":{"neden":"ff-gizli-neden"}}]'::jsonb then
    raise exception 'D9 F dökümü: %', v; end if;
  -- D10 işletmesi olmayan, motorsuz ve anon okuyamaz; yardımcı fonksiyon doğrudan çağrılamaz
  perform set_config('test.owner', '', false);
  set role authenticated;
  begin perform icerik_dokum(); raise exception 'D10 işletmesi olmayan okudu'; exception when insufficient_privilege then null; end;
  begin perform icerik_dokum_tarih('2026-11-19T00:00:00Z'); raise exception 'D10b yardımcı çağrıldı'; exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000bb', false); -- senaryo.sql T28: motor süresi doldu
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
  set role authenticated;
  begin perform icerik_dokum(); raise exception 'D10c motoru kapalı işletme okudu'; exception when insufficient_privilege then null; end;
  reset role;
  set role anon;
  begin perform icerik_dokum(); raise exception 'D10d anon okudu'; exception when insufficient_privilege then null; end;
  reset role;
  -- D11 Recla'nın kendi işletmesi tam pay (200 / 500), ortak havuz dışında
  perform set_config('test.uid', '00000000-0000-0000-0000-0000000000d1', false); perform set_config('test.owner', '00000000-0000-0000-0000-0000000000dd', false);
  set role authenticated; v := icerik_dokum(); reset role;
  if (v->'pay'->'sohbet'->>'pay')::int <> 200 or (v->'pay'->'eylem'->>'pay')::int <> 500 or (v->'pay'->>'ortak_havuz')::boolean or v->'video' <> 'null'::jsonb then
    raise exception 'D11 yönetici payı: %', v->'pay'; end if;
  -- D12 dökümdeki pay 0111 tavanıyla aynı yerde dolar (sabitler ayrışırsa kırmızı)
  perform set_config('test.uid', UE::text, false); perform set_config('test.owner', E::text, false);
  set role authenticated; v := icerik_dokum(); reset role;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status)
    select E, 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed'
      from generate_series(1, (v->'pay'->'sohbet'->>'pay')::int - (v->'pay'->'sohbet'->>'kullanilan')::int - 1);
  set role authenticated;
  perform icerik_sohbet_gonder('son hak');
  begin perform icerik_sohbet_gonder('fazla'); raise exception 'D12 sohbet payı dolmadı';
  exception when program_limit_exceeded then v_s := sqlerrm; end;
  if v_s not like '%günlük sohbet tavanı (50)%' then raise exception 'D12b sohbet tavanı farklı yerde: %', v_s; end if;
  v := icerik_dokum();
  if (v->'pay'->'sohbet'->>'kullanilan')::int <> (v->'pay'->'sohbet'->>'pay')::int then raise exception 'D12c dolu pay: %', v->'pay'->'sohbet'; end if;
  reset role;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input)
    select E, 'icerik', 'icerik.eylem.reddet', 'icerik_eylem', gen_random_uuid(), 'passed', '{"arac":"reddet"}'
      from generate_series(1, (v->'pay'->'eylem'->>'pay')::int - (v->'pay'->'eylem'->>'kullanilan')::int);
  set role authenticated;
  begin perform icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"x"}'); raise exception 'D12d eylem payı dolmadı';
  exception when program_limit_exceeded then v_s := sqlerrm; end;
  if v_s not like '%günlük eylem tavanı (125)%' then raise exception 'D12e eylem tavanı farklı yerde: %', v_s; end if;
  reset role;
  raise notice 'SENARYO 0114: 12/12 geçti';
end $$;
