\set ON_ERROR_STOP 1
do $$
declare v_r1 uuid; v_o1 uuid; v_r2 uuid; v_e1 uuid; v_n int; v_s text; v_b boolean; r record;
begin
  perform set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
  perform set_config('test.owner', '00000000-0000-0000-0000-0000000000aa', false);
  -- T1 ekip dışı (yönetici değil) giremez
  perform set_config('test.yonetici', 'f', false);
  set role authenticated;
  begin perform icerik_sohbet_gonder('merhaba'); raise exception 'T1 ekip dışı geçti'; exception when insufficient_privilege then null; end;
  reset role;
  -- T2 anon hiç çağıramaz
  set role anon;
  begin perform icerik_sohbet_gonder('merhaba'); raise exception 'T2 anon geçti'; exception when insufficient_privilege then null; end;
  begin perform icerik_durum_oku(); raise exception 'T2b anon durum okudu'; exception when insufficient_privilege then null; end;
  reset role;
  -- T3 ekip: sohbet, aynı oturumda ikinci mesaj işlenirken alınmaz
  perform set_config('test.yonetici', 't', false);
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
  begin perform icerik_durum_yaz('isci-1', '{}', 1); raise exception 'T5b ekip durum yazdı'; exception when insufficient_privilege then null; end;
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
  if not icerik_durum_yaz('isci-1', '{"hesaplar":{}}', 5) then raise exception 'T7 yazılmadı'; end if;
  if icerik_durum_yaz('isci-2', '{"bayat":true}', 3) then raise exception 'T7b bayat yazım geçti'; end if;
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
  raise notice 'SENARYO 0111: 12/12 geçti';
end $$;
