\set ON_ERROR_STOP 1
do $$
declare v_r1 uuid; v_o1 uuid; v_r2 uuid; v_e1 uuid; v_n int; v_s text; v_b boolean; r record; v_j jsonb;
begin
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  -- T0 ek motor: motoru açık olmayan müşteri işletmesi giremez (The Reader 19 Kas upsell)
  set role authenticated;
  if icerik_kullanabilir_mi() then raise exception 'T0 motorsuz işletme kullanabiliyor'; end if;
  begin perform icerik_sohbet_gonder('motorsuz'); raise exception 'T0b motorsuz işletme yazdı'; exception when insufficient_privilege then null; end;
  begin perform isletme_motoru_ayarla('00000000-0000-0000-0000-0000000000aa', 'icerik', true); raise exception 'T0c yönetici olmayan motor açtı'; exception when insufficient_privilege then null; end;
  begin perform isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000aa', 'icerik', null, 'x'); raise exception 'T0d kullanıcı satın alma yazdı'; exception when insufficient_privilege then null; end;
  begin insert into isletme_motorlari (owner_id, motor) values ('00000000-0000-0000-0000-0000000000aa', 'icerik'); raise exception 'T0e kullanıcı motor tablosuna yazdı'; exception when insufficient_privilege then null; end;
  if (select m.acik from isletmemin_motorlari() m) then raise exception 'T0f motor açık görünüyor'; end if;
  reset role;
  -- yönetici ataması (pcs_yonetici_mi) ve satın alma (service_role) iki yoldan açar
  perform set_config('test.yonetici', 't', false);
  set role authenticated; perform isletme_motoru_ayarla('00000000-0000-0000-0000-0000000000aa', 'icerik', true, null, 'sınama ataması'); reset role;
  perform set_config('test.yonetici', 'f', false);
  insert into owners (id) values ('00000000-0000-0000-0000-0000000000bb'), ('00000000-0000-0000-0000-0000000000cc');
  set role service_role;
  perform isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000bb', 'icerik', now() + interval '30 days', 'odeme-sinama-1');
  perform isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000cc', 'icerik', now() + interval '30 days', 'odeme-sinama-2');
  reset role;
  if (select kaynak from isletme_motorlari where owner_id = '00000000-0000-0000-0000-0000000000aa') <> 'atama'
     or (select kaynak from isletme_motorlari where owner_id = '00000000-0000-0000-0000-0000000000bb') <> 'satin_alma' then raise exception 'T0g motor kaynağı'; end if;
  set role authenticated;
  if not icerik_kullanabilir_mi() or not (select m.acik from isletmemin_motorlari() m) then raise exception 'T0h atanan motor açılmadı'; end if;
  reset role;
  -- T1 işletmesi olmayan giremez
  perform set_config('test.owner', '', false);
  set role authenticated;
  begin perform icerik_sohbet_gonder('merhaba'); raise exception 'T1 ekip dışı geçti'; exception when insufficient_privilege then null; end;
  reset role;
  -- T2 anon hiç çağıramaz
  set role anon;
  begin perform icerik_sohbet_gonder('merhaba'); raise exception 'T2 anon geçti'; exception when insufficient_privilege then null; end;
  begin perform icerik_durum_oku(); raise exception 'T2b anon durum okudu'; exception when insufficient_privilege then null; end;
  reset role;
  -- T3 ekip: sohbet, aynı oturumda ikinci mesaj işlenirken alınmaz
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated;
  select g.run_id, g.oturum into v_r1, v_o1 from icerik_sohbet_gonder('Recla için bir video tarzı öner') g;
  begin perform icerik_sohbet_gonder('ikinci', v_o1); raise exception 'T3 aynı oturumda ikinci açık mesaj'; exception when lock_not_available then null; end;
  begin perform icerik_sohbet_gonder(''); raise exception 'T3b boş mesaj'; exception when invalid_parameter_value then null; end;
  -- T4 eylem: onayla, takvimi_isle ve toplu onay yok; reddet var
  begin perform icerik_eylem_iste('onayla', '{"kuyruk_kimligi":"video-1"}'); raise exception 'T4 onayla eylem olarak alındı'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('takvimi_isle'); raise exception 'T4b takvimi_isle alındı'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('paylasim_kipi', '{"hesap":"@recla.app","onay_iste":false,"bekleyenler":"onaylanmis_say"}'); raise exception 'T4c toplu onay'; exception when insufficient_privilege then null; end;
  v_e1 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-1"}');
  -- T5 ekip işçi RPC'sini ve tabloları doğrudan kullanamaz
  begin perform icerik_is_al('isci-1'); raise exception 'T5 ekip iş aldı'; exception when insufficient_privilege then null; end;
  begin perform icerik_durum_yaz('isci-1', '00000000-0000-0000-0000-0000000000aa', '{}', 1); raise exception 'T5b ekip durum yazdı'; exception when insufficient_privilege then null; end;
  begin perform count(*) from icerik_durum; raise exception 'T5c ekip tabloyu okudu'; exception when insufficient_privilege then null; end;
  begin insert into icerik_parcalar values (v_r1, 0, '{}'); raise exception 'T5d ekip parça yazdı'; exception when insufficient_privilege then null; end;
  reset role;
  -- T6 işçi: iki iş alınır, ikinci çağrıda boş; parça ve bitiş
  set role service_role;
  select count(*) into v_n from icerik_is_al('isci-1', 5);
  if v_n <> 2 then raise exception 'T6 % iş alındı (2 beklenirdi)', v_n; end if;
  select count(*) into v_n from icerik_is_al('isci-1', 5);
  if v_n <> 0 then raise exception 'T6b çift alma: %', v_n; end if;
  v_b := icerik_parca_yaz(v_r1, 0, '{"type":"system","subtype":"init"}');
  v_b := icerik_parca_yaz(v_r1, 1, '{"type":"result","result":"tamam"}');
  if icerik_is_bitir(v_r1, 'passed', '{"metin":"tamam","claude_oturumu":"s-1"}') <> 'passed' then raise exception 'T6c bitmedi'; end if;
  if icerik_is_bitir(v_r1, 'failed', '{}', 'geç') <> 'passed' then raise exception 'T6d bitmiş iş ezildi'; end if;
  begin perform icerik_parca_yaz(v_r1, 2, '{}'); raise exception 'T6e bitmiş işe parça'; exception when invalid_parameter_value then null; end;
  -- T7 durum: yazım sayacı geri gitmez
  if not icerik_durum_yaz('isci-1', '00000000-0000-0000-0000-0000000000aa', '{"hesaplar":{}}', 5) then raise exception 'T7 yazılmadı'; end if;
  if icerik_durum_yaz('isci-2', '00000000-0000-0000-0000-0000000000aa', '{"bayat":true}', 3) then raise exception 'T7b bayat yazım geçti'; end if;
  reset role;
  -- T8 ekip okur: durum, işler, parçalar; aynı oturumda yeni mesaj artık alınır
  set role authenticated;
  select * into r from icerik_durum_oku();
  if r.yazim_no <> 5 or r.durum ? 'bayat' then raise exception 'T8 durum yanlış: %', r; end if;
  select count(*) into v_n from icerik_parcalar_oku(v_r1);
  if v_n <> 2 then raise exception 'T8b parça sayısı %', v_n; end if;
  select count(*) into v_n from icerik_islerim(50) i where i.girdi ? 'isteyen';
  if v_n <> 0 then raise exception 'T8c isteyen kimliği listede'; end if;
  select g.run_id into v_r2 from icerik_sohbet_gonder('üçüncü', v_o1) g;
  reset role;
  -- T9 askıda iş 30 dk sonra düşer
  update engine_runs set basladi_at = now() - interval '31 minutes', status = 'calisiyor', kosucu = 'isci-1' where id = v_e1;
  set role service_role;
  perform icerik_is_al('isci-1', 5);
  reset role;
  select status into v_s from engine_runs where id = v_e1;
  if v_s <> 'failed' then raise exception 'T9 askıda iş düşmedi: %', v_s; end if;
  -- T10 icerik dışı motorlar 'calisiyor' kullanamaz; icerik türü dışı subject reddedilir
  begin insert into engine_runs (owner_id, engine, step, status) values ('00000000-0000-0000-0000-0000000000aa', 'offer', 'x', 'calisiyor'); raise exception 'T10 offer calisiyor'; exception when check_violation then null; end;
  begin insert into engine_runs (owner_id, engine, step, subject_type, status) values ('00000000-0000-0000-0000-0000000000aa', 'icerik', 'x', 'lead', 'open'); raise exception 'T10b icerik lead'; exception when check_violation then null; end;
  -- T11 bucket herkese kapalı
  if (select public from storage.buckets where id = 'icerik-video') is distinct from false then raise exception 'T11 bucket açık'; end if;
  -- T12 olay izi
  select count(*) into v_n from olaylar where tur in ('icerik.sohbet','icerik.eylem','icerik.bitti');
  if v_n < 4 then raise exception 'T12 olay izi eksik: %', v_n; end if;
  -- T13 DUR: ekip durdurur → iş alınmaz, yeni istek yazılamaz; açınca sürer
  set role authenticated;
  v_e1 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-3"}'); -- T9'daki icerik_is_al açık işleri aldı: yeni bir iş
  perform icerik_dur(true, 'sınama');
  begin perform icerik_sohbet_gonder('dur iken'); raise exception 'T13 dur iken mesaj'; exception when object_not_in_prerequisite_state then null; end;
  reset role;
  set role service_role;
  select count(*) into v_n from icerik_is_al('isci-1', 5);
  if v_n <> 0 then raise exception 'T13b dur iken % iş alındı', v_n; end if;
  if icerik_isletme_acik_mi('00000000-0000-0000-0000-0000000000aa') then raise exception 'T13c işletme anahtarı açık'; end if;
  if not icerik_acik_mi() then raise exception 'T13e işletme kapatınca platform da kapandı'; end if;
  reset role;
  set role authenticated; perform icerik_dur(false); reset role;
  set role service_role;
  select count(*) into v_n from icerik_is_al('isci-1', 5);
  if v_n <> 1 then raise exception 'T13d açınca % iş (1 beklenirdi)', v_n; end if;
  reset role;
  -- T14 işletme durdurulmuşsa işi alınmaz (0105 süzgeci)
  update owners set paused_at = now() where id = '00000000-0000-0000-0000-0000000000aa';
  set role authenticated; v_e1 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-2"}'); reset role;
  set role service_role; select count(*) into v_n from icerik_is_al('isci-1', 5); reset role;
  if v_n <> 0 then raise exception 'T14 durdurulmuş işletmenin işi alındı'; end if;
  update owners set paused_at = null where id = '00000000-0000-0000-0000-0000000000aa';
  -- T15 işçi ölmüşse oturum kilidi 30 dk'da açılır (alınmamış mesaj)
  set role authenticated; select g.run_id, g.oturum into v_r2, v_o1 from icerik_sohbet_gonder('kilit') g; reset role;
  update engine_runs set created_at = now() - interval '31 minutes' where id = v_r2;
  set role authenticated; perform icerik_sohbet_gonder('kilit sonrası', v_o1); reset role;
  select status into v_s from engine_runs where id = v_r2;
  if v_s <> 'failed' then raise exception 'T15 bayat kilit açılmadı: %', v_s; end if;
  -- T16 anon işçi RPC'sini ve DUR'u çağıramaz; ekip icerik_acik_mi'yi çağıramaz (yalnız işçi)
  set role anon;
  begin perform icerik_is_al('isci-1'); raise exception 'T16 anon iş aldı'; exception when insufficient_privilege then null; end;
  begin perform icerik_dur(true); raise exception 'T16b anon durdurdu'; exception when insufficient_privilege then null; end;
  reset role;
  -- T18 tür süzgeci: yalnız istenen türün işi alınır
  set role authenticated; v_e1 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-4"}'); reset role;
  set role service_role;
  select count(*) into v_n from icerik_is_al('isci-1', 5, 'icerik_sohbet') a where a.tur <> 'icerik_sohbet';
  if v_n <> 0 then raise exception 'T18 süzgeç başka tür verdi'; end if;
  select count(*) into v_n from icerik_is_al('isci-1', 5, 'icerik_eylem') a where a.run_id = v_e1;
  if v_n <> 1 then raise exception 'T18b eylem alınmadı'; end if;
  begin perform icerik_is_al('isci-1', 1, 'lead'); raise exception 'T18c yanlış tür'; exception when invalid_parameter_value then null; end;
  reset role;
  -- T17 durum yazımı tek deyimde monoton (ilk yazım dahil); büyük çıktı reddedilir
  set role service_role;
  if not icerik_durum_yaz('isci-1', '00000000-0000-0000-0000-0000000000aa', '{"a":1}', 5) then raise exception 'T17 eşit yazım reddedildi'; end if;
  reset role;
  begin update engine_runs set output = jsonb_build_object('x', repeat('a', 300000)) where id = v_r2; raise exception 'T17b 256 KB üstü çıktı'; exception when check_violation then null; end;
  -- T19 bağlantı anahtarı: kullanıcı kendi işletmesine kaydeder, değer geri dönmez; kısa, boşluklu ve yanlış türlü reddedilir; güncelleme yeni sır açmaz;
  --     authenticated okuyamaz, işçi (service_role) işletmeyle okur; işletmesi olmayan kaydedemez
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated;
  v_j := icerik_anahtar_kaydet('meta', 'EAAG' || repeat('x', 40) || 'abcd');
  if v_j->>'son4' <> 'abcd' or v_j::text like '%xxxx%' then raise exception 'T19 kayıt yanıtı değer taşıyor ya da son4 yanlış'; end if;
  begin perform icerik_anahtar_kaydet('meta', 'kisa'); raise exception 'T19b kısa anahtar'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('meta', 'EAAG xxxxxxxxxxxxxxxxxxxxxxxxxx'); raise exception 'T19c boşluklu anahtar'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('google', repeat('y', 30)); raise exception 'T19d yanlış tür'; exception when invalid_parameter_value then null; end;
  v_j := icerik_anahtar_kaydet('youtube', 'AIza' || repeat('Y', 35)); -- YouTube Data API anahtarı (denetçi #258 B1)
  if v_j->>'son4' <> 'YYYY' then raise exception 'T19l youtube anahtarı kaydedilmedi'; end if;
  v_j := icerik_anahtar_kaydet('meta', 'EAAG' || repeat('z', 40) || 'wxyz');
  v_j := icerik_baglanti_durumu();
  if jsonb_array_length(v_j->'anahtarlar') <> 2 or not (v_j->'anahtarlar') @> '[{"tur":"meta","son4":"wxyz"},{"tur":"youtube","son4":"YYYY"}]'::jsonb or (v_j->>'acik') is null then raise exception 'T19e bağlantı durumu %', v_j; end if;
  begin perform icerik_anahtar_oku('00000000-0000-0000-0000-0000000000aa', 'meta'); raise exception 'T19f authenticated anahtar okudu'; exception when insufficient_privilege then null; end;
  reset role;
  set role service_role;
  if icerik_anahtar_oku('00000000-0000-0000-0000-0000000000aa', 'meta') is distinct from 'EAAG' || repeat('z', 40) || 'wxyz' then raise exception 'T19g işçi güncel anahtarı okuyamadı'; end if;
  reset role;
  if (select count(*) from vault.secrets) <> 2 then raise exception 'T19h güncelleme yeni sır açtı (meta + youtube = 2)'; end if;
  set role service_role;
  if icerik_anahtar_oku('00000000-0000-0000-0000-0000000000aa', 'youtube') is distinct from 'AIza' || repeat('Y', 35) then raise exception 'T19m işçi youtube anahtarını okuyamadı'; end if;
  reset role;
  perform set_config('test.owner', '', false);
  set role authenticated;
  begin perform icerik_anahtar_kaydet('meta', 'EAAG' || repeat('q', 40)); raise exception 'T19i işletmesi olmayan kaydetti'; exception when insufficient_privilege then null; end;
  begin perform icerik_baglanti_durumu(); raise exception 'T19j işletmesi olmayan durumu okudu'; exception when insufficient_privilege then null; end;
  reset role;
  set role anon;
  begin perform icerik_anahtar_kaydet('meta', 'EAAG' || repeat('q', 40)); raise exception 'T19k anon kaydetti'; exception when insufficient_privilege then null; end;
  reset role;
  -- T20 ekrandan hesap ekleme ve kaldırma istenebilir
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated;
  v_e1 := icerik_eylem_iste('hesap_ekle', '{"hesap":"@ornek.yok","platformlar":["instagram"],"ig_kimlik":"17841455550000001"}');
  v_e1 := icerik_eylem_iste('hesap_kaldir', '{"hesap":"@ornek.yok"}');
  reset role;
  -- T21 yükleme: kullanıcı yalnız kendi klasörüne ve yalnız icerik-yukleme'ye EKLER, yalnız kendi klasörünü görür, silemez; işletmesi olmayan ve anon
  --     ekleyemez; eylemde nesne adı isteyenin klasöründe ve biçimde olmalı; kova herkese kapalı
  if (select public from storage.buckets where id = 'icerik-yukleme') is distinct from false then raise exception 'T21 yükleme kovası açık'; end if;
  insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '00000000-0000-0000-0000-000000000002/22222222-3333-4444-5555-666666666666.mp4'); -- başkasının yüklemesi (görünmemeli)
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated;
  insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '00000000-0000-0000-0000-000000000001/11111111-2222-3333-4444-555555555555.mp4');
  begin insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '00000000-0000-0000-0000-000000000002/11111111-2222-3333-4444-555555555555.mp4'); raise exception 'T21b başkasının klasörüne yükledi'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects (bucket_id, name) values ('icerik-video', '00000000-0000-0000-0000-000000000001/22222222-3333-4444-5555-666666666666.mp4'); raise exception 'T21c icerik-video kovasına yükledi'; exception when insufficient_privilege then null; end;
  begin insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '11111111-2222-3333-4444-555555555555.mp4'); raise exception 'T21d klasörsüz yükledi'; exception when insufficient_privilege then null; end;
  select count(*) into v_n from storage.objects;
  if v_n <> 1 then raise exception 'T21e yükleyen kendi klasörü dışını gördü ya da kendininkini göremedi (% satır)', v_n; end if;
  delete from storage.objects; get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'T21f yükleyen sildi'; end if;
  v_e1 := icerik_eylem_iste('yuklenen_ekle', '{"nesne":"00000000-0000-0000-0000-000000000001/11111111-2222-3333-4444-555555555555.mp4"}');
  begin perform icerik_eylem_iste('yuklenen_ekle', '{"nesne":"00000000-0000-0000-0000-000000000002/11111111-2222-3333-4444-555555555555.mp4"}'); raise exception 'T21g başkasının nesnesi istendi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('yuklenen_ekle', '{"nesne":"00000000-0000-0000-0000-000000000001/../11111111-2222-3333-4444-555555555555.mp4"}'); raise exception 'T21h yol kaçışı'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('yuklenen_ekle', '{"nesne":"00000000-0000-0000-0000-000000000001/11111111-2222-3333-4444-555555555555.exe"}'); raise exception 'T21i video olmayan uzantı'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('yuklenen_ekle', '{}'); raise exception 'T21j boş nesne'; exception when invalid_parameter_value then null; end;
  reset role;
  perform set_config('test.owner', '', false);
  set role authenticated;
  begin insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '00000000-0000-0000-0000-000000000001/22222222-3333-4444-5555-666666666666.mp4'); raise exception 'T21k işletmesi olmayan yükledi'; exception when insufficient_privilege then null; end;
  reset role;
  set role anon;
  begin insert into storage.objects (bucket_id, name) values ('icerik-yukleme', '00000000-0000-0000-0000-000000000001/22222222-3333-4444-5555-666666666666.mp4'); raise exception 'T21l anon yükledi'; exception when insufficient_privilege then null; end;
  reset role;
  if (select count(*) from storage.objects) <> 2 then raise exception 'T21m kovada beklenmeyen nesne sayısı'; end if;
  -- T22 ekrandan izlenen hesap eklenip çıkarılabilir
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated;
  v_e1 := icerik_eylem_iste('izlenen_ekle', '{"hesap":"@recla.app","kullanici":"ornek.hesap"}');
  v_e1 := icerik_eylem_iste('izlenen_kaldir', '{"hesap":"@recla.app","kullanici":"ornek.hesap"}');
  reset role;
  -- T23 platform DUR yalnız yönetici: kullanıcı (işletmesi olsa da) çağıramaz; yönetici kapatır ve açar
  perform set_config('test.yonetici', 'f', false);
  set role authenticated;
  begin perform icerik_platform_dur(true); raise exception 'T23 yönetici olmayan platformu durdurdu'; exception when insufficient_privilege then null; end;
  perform set_config('test.yonetici', 't', false);
  perform icerik_platform_dur(true, 'sınama');
  reset role;
  if icerik_acik_mi() then raise exception 'T23b platform kapanmadı'; end if;
  set role service_role; select count(*) into v_n from icerik_is_al('isci-1', 5); reset role;
  if v_n <> 0 then raise exception 'T23c platform kapalıyken iş alındı'; end if;
  set role authenticated; v_r2 := null; reset role;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, created_at)
    values ('00000000-0000-0000-0000-0000000000aa', 'icerik', 'icerik.eylem.paylas', 'icerik_eylem', gen_random_uuid(), 'open', '{}', now() - interval '45 minutes') returning id into v_r2;
  set role authenticated; perform icerik_platform_dur(false); reset role;
  if (select status from engine_runs where id = v_r2) <> 'failed' then raise exception 'T23e platform açılınca durdurmada bekleyen iş düşmedi'; end if;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, created_at)
    values ('00000000-0000-0000-0000-0000000000aa', 'icerik', 'icerik.eylem.paylas', 'icerik_eylem', gen_random_uuid(), 'open', '{}', now() - interval '45 minutes') returning id into v_r2;
  set role authenticated; perform icerik_platform_dur(false); reset role;
  if (select status from engine_runs where id = v_r2) = 'failed' then raise exception 'T23f açıkken yeniden aç iş düşürdü'; end if;
  update engine_runs set status = 'failed', reason = 'sınama' where id = v_r2;
  perform set_config('test.yonetici', 'f', false);
  set role anon;
  begin perform icerik_platform_dur(true); raise exception 'T23d anon platformu durdurdu'; exception when insufficient_privilege then null; end;
  reset role;
  -- T24 çok kiracı: ikinci işletme kendi anahtarını kaydeder; birincinin durumunu, işlerini, parçalarını, anahtarını, oturumunu göremez;
  --     işçi iki işletmenin anahtarını ayrı okur; kiracı listesinde ikisi de var; birinin kapatması ötekini durdurmaz
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000bb', false);
  set role authenticated;
  if exists (select 1 from icerik_durum_oku()) then raise exception 'T24 başka işletmenin durumu göründü'; end if;
  select count(*) into v_n from icerik_islerim(200);
  if v_n <> 0 then raise exception 'T24b başka işletmenin % işi göründü', v_n; end if;
  select count(*) into v_n from icerik_parcalar_oku(v_r1);
  if v_n <> 0 then raise exception 'T24c başka işletmenin parçaları göründü'; end if;
  if jsonb_array_length(icerik_baglanti_durumu()->'anahtarlar') <> 0 then raise exception 'T24d başka işletmenin anahtarı göründü'; end if;
  begin perform icerik_sohbet_gonder('karış', v_o1); raise exception 'T24e başka işletmenin oturumuna yazdı'; exception when insufficient_privilege then null; end;
  v_j := icerik_anahtar_kaydet('meta', 'EAAB' || repeat('k', 40) || 'bbbb');
  perform icerik_dur(true, 'bb kapattı');
  reset role;
  set role service_role;
  if icerik_anahtar_oku('00000000-0000-0000-0000-0000000000bb', 'meta') is distinct from 'EAAB' || repeat('k', 40) || 'bbbb' then raise exception 'T24f ikinci işletmenin anahtarı'; end if;
  if icerik_anahtar_oku('00000000-0000-0000-0000-0000000000aa', 'meta') is distinct from 'EAAG' || repeat('z', 40) || 'wxyz' then raise exception 'T24g birinci işletmenin anahtarı ezildi'; end if;
  select count(*) into v_n from icerik_kiracilar() k where k.owner_id = '00000000-0000-0000-0000-0000000000aa';
  if v_n <> 1 then raise exception 'T24h açık işletme kiracı listesinde yok'; end if;
  select count(*) into v_n from icerik_kiracilar() k where k.owner_id = '00000000-0000-0000-0000-0000000000bb';
  if v_n <> 0 then raise exception 'T24i kapatılmış işletme kiracı listesinde'; end if;
  if not icerik_isletme_acik_mi('00000000-0000-0000-0000-0000000000aa') then raise exception 'T24j bir işletmenin kapatması ötekini durdurdu'; end if;
  if not icerik_durum_yaz('isci-1', '00000000-0000-0000-0000-0000000000bb', '{"b":1}', 1) then raise exception 'T24k ikinci işletmenin durumu yazılmadı'; end if;
  if (select d.yazim_no from icerik_durum_al('00000000-0000-0000-0000-0000000000aa') d) <> 5 then raise exception 'T24l ikinci işletmenin yazımı birinciyi ezdi'; end if;
  reset role;
  if (select count(*) from vault.secrets) <> 3 then raise exception 'T24m işletme başına ayrı sır açılmadı'; end if;
  -- T25 platform geneli günlük tavan: başka işletmelerin sohbetleri de sayılır (tek Claude planı · denetçi B1)
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000bb', false);
  set role authenticated; perform icerik_dur(false); reset role;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status)
    select '00000000-0000-0000-0000-0000000000aa', 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed' from generate_series(1, 200);
  set role authenticated;
  begin perform icerik_sohbet_gonder('platform doldu'); raise exception 'T25 platform tavanı aşıldı'; exception when program_limit_exceeded then null; end;
  reset role;
  -- T26 işletme payı platformun altında: yönetici olmayan işletme günde 50 sohbetten fazlasını açamaz (tek hesap havuzu tüketemez)
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000004', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000cc', false);
  delete from engine_runs where step = 'icerik.sohbet' and status = 'passed' and owner_id = '00000000-0000-0000-0000-0000000000aa' and reason is null and output = '{}'::jsonb; -- T25 dolgusu
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status)
    select '00000000-0000-0000-0000-0000000000cc', 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed' from generate_series(1, 50);
  set role authenticated;
  begin perform icerik_sohbet_gonder('51.'); raise exception 'T26 işletme payı aşıldı'; exception when program_limit_exceeded then null; end;
  reset role;
  -- T27 Recla'nın kendi işletmesi (yönetici hesabının) havuz dışında: havuz dolu ve 50'yi geçmiş olsa da açabilir; başkaları havuza takılır
  insert into owners (id, auth_user_id) values ('00000000-0000-0000-0000-0000000000dd', '00000000-0000-0000-0000-0000000000d1');
  insert into pcs_yoneticiler values ('00000000-0000-0000-0000-0000000000d1', true);
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status)
    select '00000000-0000-0000-0000-0000000000bb', 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed' from generate_series(1, 200);
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status)
    select '00000000-0000-0000-0000-0000000000dd', 'icerik', 'icerik.sohbet', 'icerik_sohbet', gen_random_uuid(), 'passed' from generate_series(1, 60);
  perform set_config('test.uid', '00000000-0000-0000-0000-0000000000d1', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000dd', false);
  set role authenticated; perform icerik_sohbet_gonder('Recla kendi işletmesi'); reset role;
  set role service_role;
  if not icerik_yonetici_isletmesi_mi('00000000-0000-0000-0000-0000000000dd') or icerik_yonetici_isletmesi_mi('00000000-0000-0000-0000-0000000000bb') then raise exception 'T27b yönetici işletmesi ayrımı'; end if;
  reset role;
  -- T28 motor süresi dolunca ekran kapanır, iş alınmaz, kiracı listesinden düşer; Recla'nın işletmesi motorsuz da açık
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000bb', false);
  delete from engine_runs where owner_id = '00000000-0000-0000-0000-0000000000bb' and status = 'passed' and step = 'icerik.sohbet' and output = '{}'::jsonb; -- T27 dolgusu
  set role authenticated; perform icerik_dur(false); v_e1 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-m"}'); reset role;
  update isletme_motorlari set bitis = now() - interval '1 minute' where owner_id = '00000000-0000-0000-0000-0000000000bb';
  set role authenticated;
  if icerik_kullanabilir_mi() then raise exception 'T28 süresi dolan motor açık'; end if;
  begin perform icerik_durum_oku(); raise exception 'T28b süresi dolan motorla okundu'; exception when insufficient_privilege then null; end;
  reset role;
  set role service_role;
  select count(*) into v_n from icerik_is_al('isci-1', 20) a where a.run_id = v_e1;
  if v_n <> 0 then raise exception 'T28c motoru kapalı işletmenin işi alındı'; end if;
  select count(*) into v_n from icerik_kiracilar() k where k.owner_id = '00000000-0000-0000-0000-0000000000bb';
  if v_n <> 0 then raise exception 'T28d motoru kapalı işletme kiracı listesinde'; end if;
  if not isletme_motoru_var_mi('00000000-0000-0000-0000-0000000000dd', 'icerik') then raise exception 'T28e Recla işletmesi motorsuz kapalı'; end if;
  reset role;
  -- T29 alınmamış eski iş düşer (motor dönünce eski paylaşım koşmaz); işçi yalnız meşgulken 30 dk'lık iş düşmez
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  set role authenticated; v_r2 := icerik_eylem_iste('reddet', '{"kuyruk_kimligi":"video-mesgul"}'); reset role;
  update engine_runs set created_at = now() - interval '45 minutes' where id = v_r2;
  update engine_runs set created_at = now() - interval '2 days' where id = v_e1;
  set role service_role; perform icerik_is_al('isci-1', 1); reset role;
  if (select status from engine_runs where id = v_e1) <> 'failed' then raise exception 'T29 eski açık iş düşmedi'; end if;
  if (select status from engine_runs where id = v_r2) = 'failed' then raise exception 'T29b işçi meşgulken 45 dk bekleyen iş düştü'; end if;
  -- T30 satın alma: aynı ödeme ikinci kez değişiklik yapmaz; geç bildirim süreyi kısaltmaz; bitişsiz satın alma reddedilir
  set role service_role;
  if isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000cc', 'icerik', now() + interval '1 day', 'odeme-sinama-2') <> 'zaten' then raise exception 'T30 aynı ödeme yeniden işlendi'; end if;
  perform isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000cc', 'icerik', now() + interval '1 day', 'odeme-sinama-3');
  begin perform isletme_motoru_satin_alindi('00000000-0000-0000-0000-0000000000cc', 'icerik', null, 'odeme-sinama-4'); raise exception 'T30b bitişsiz satın alma'; exception when invalid_parameter_value then null; end;
  reset role;
  if (select bitis from isletme_motorlari where owner_id = '00000000-0000-0000-0000-0000000000cc') < now() + interval '29 days' then raise exception 'T30c geç bildirim süreyi kısalttı'; end if;
  raise notice 'SENARYO 0111: 31/31 geçti';
end $$;
