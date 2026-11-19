-- 0116 görsel yükleme sınaması: senaryo.sql ve senaryo-0114.sql'den sonra aynı veritabanında koşar; kendi işletmesiyle (e6) kendi kendine yeter
-- (0114'ün işletmesi E günlük eylem tavanını doldurur).
-- Göç uygulanmamışsa .png nesne adı reddedilir ve ilk denetim düşer (kırmızı).
\set ON_ERROR_STOP 1
do $$
declare
  E constant uuid := '00000000-0000-0000-0000-0000000000e6'; UE constant uuid := '00000000-0000-0000-0000-0000000000e7';
  K constant text := '11111111-2222-3333-4444-555555555555';
  v_id uuid; v_s text; v_ad text; v_m text[];
begin
  insert into owners (id, auth_user_id) values (E, UE);
  set role service_role;
  perform isletme_motoru_satin_alindi(E, 'icerik', now() + interval '30 days', 'gorsel-e6');
  reset role;
  perform set_config('test.uid', UE::text, false); perform set_config('test.owner', E::text, false); perform set_config('test.yonetici', 'f', false);
  set role authenticated;
  -- G1 görsel uzantıları (jpg, png, webp) kendi klasöründe istenir; eylem girdisi nesne adını taşır
  foreach v_ad in array array['png', 'jpg', 'webp'] loop
    v_id := icerik_eylem_iste('yuklenen_ekle', jsonb_build_object('nesne', UE::text || '/' || K || '.' || v_ad));
    if v_id is null then raise exception 'G1 % istenmedi', v_ad; end if;
  end loop;
  -- G2 video uzantıları sürer
  v_id := icerik_eylem_iste('yuklenen_ekle', jsonb_build_object('nesne', UE::text || '/' || K || '.mp4'));
  -- G3 başka uzantı, jpeg yazımı (ekran jpg'ye çevirir), başkasının klasörü ve yol kaçışı reddedilir; hata görseli de söyler
  foreach v_ad in array array['gif', 'jpeg', 'svg', 'PNG', 'exe'] loop
    begin perform icerik_eylem_iste('yuklenen_ekle', jsonb_build_object('nesne', UE::text || '/' || K || '.' || v_ad)); raise exception 'G3 .% istendi', v_ad;
    exception when invalid_parameter_value then v_s := sqlerrm; end;
  end loop;
  if v_s not like '%video ya da görsel%' then raise exception 'G3b hata metni: %', v_s; end if;
  begin perform icerik_eylem_iste('yuklenen_ekle', jsonb_build_object('nesne', '00000000-0000-0000-0000-000000000002/' || K || '.png')); raise exception 'G3c başkasının görseli istendi';
  exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('yuklenen_ekle', jsonb_build_object('nesne', UE::text || '/../' || K || '.png')); raise exception 'G3d yol kaçışı';
  exception when invalid_parameter_value then null; end;
  -- G4 öbür kapılar sürer: istenemeyen araç, toplu onay
  begin perform icerik_eylem_iste('onayla', '{}'); raise exception 'G4 onayla istendi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_eylem_iste('paylasim_kipi', '{"bekleyenler":"onaylanmis_say"}'); raise exception 'G4b toplu onay'; exception when insufficient_privilege then null; end;
  -- G5 tarz araçları ekrandan istenir (hesap başına tarz ve not)
  v_id := icerik_eylem_iste('tarz_ekle', '{"hesap":"@recla.app","ad":"Sabah kahvesi","not":"sıcak ışık, yavaş kamera"}');
  v_id := icerik_eylem_iste('tarz_duraklat', '{"hesap":"@recla.app","tarz":"Sabah kahvesi","duraklat":true}');
  reset role;
  -- G6 kova görselleri alır, videolar sürer, herkese kapalı ve sınırı aynı
  select allowed_mime_types into v_m from storage.buckets where id = 'icerik-yukleme';
  if not (v_m @> array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','video/webm','video/x-m4v']) or cardinality(v_m) <> 7 then raise exception 'G6 kova türleri: %', v_m; end if;
  if (select public from storage.buckets where id = 'icerik-yukleme') is distinct from false then raise exception 'G6b kova açık'; end if;
  if (select file_size_limit from storage.buckets where id = 'icerik-yukleme') <> 52428800 then raise exception 'G6c kova sınırı değişti'; end if;
  -- G7 yetkiler değişmedi
  if has_function_privilege('anon', 'icerik_eylem_iste(text, jsonb)', 'execute') or not has_function_privilege('authenticated', 'icerik_eylem_iste(text, jsonb)', 'execute') then raise exception 'G7 yetkiler'; end if;
  -- G8 eylem satırları isteyeni ve nesneyi taşır
  if (select count(*) from engine_runs where owner_id = E and step = 'icerik.eylem.yuklenen_ekle' and input->>'nesne' is null and input->'girdi'->>'nesne' like UE::text || '/%.png') <> 1 then raise exception 'G8 png eylemi'; end if;
  raise notice 'SENARYO 0116: 8/8 geçti';
end $$;
