-- 0115 anahtar biçimi sınaması: senaryo.sql ve senaryo-0114.sql'den sonra aynı veritabanında koşar; 0114'ün işletmesi E'yi (ee) kullanır.
-- Göç uygulanmamışsa 19 Kas olayındaki 27 karakterlik metin kabul edilir ve ilk denetim düşer (kırmızı).
\set ON_ERROR_STOP 1
do $$
declare
  E constant uuid := '00000000-0000-0000-0000-0000000000ee'; UE constant uuid := '00000000-0000-0000-0000-0000000000e1';
  v_olay text := 'IGQWRPaXhVZAkFDc2Rrb0x1aTJQ'; -- 19 Kas olayındaki biçim: 27 karakter, EAA ile başlamıyor
  v_meta text := 'EAAG' || repeat('Ab1', 65) || 'wxyz'; -- 203 karakter, yalnız harf ve rakam
  v_sayfa text := 'EAAB' || repeat('k9', 70) || 'pqrs';
  v_yt text := 'AIza' || repeat('A_-', 11) || 'b9';  -- 39 karakter; _ ve - geçerli
  v_j jsonb; v_s text; v_n int; v_once int;
begin
  perform set_config('test.uid', UE::text, false); perform set_config('test.owner', E::text, false); perform set_config('test.yonetici', 'f', false);
  select count(*) into v_once from events where owner_id = E and type = 'icerik.anahtar';
  set role authenticated;
  -- B1 olaydaki metin: reddedilir; hata ne yapıştırılacağını söyler, metnin kendisini taşımaz
  begin perform icerik_anahtar_kaydet('meta', v_olay); raise exception 'B1 27 karakterlik EAA''sız metin kaydedildi';
  exception when invalid_parameter_value then v_s := sqlerrm; end;
  if v_s not like '%EAA ile başlar%' or v_s not like '%tamamını%' or position(v_olay in v_s) > 0 then raise exception 'B1b hata metni: %', v_s; end if;
  -- B2 EAA ile başlayan ama kısa (yarım kopyalanmış) anahtar
  begin perform icerik_anahtar_kaydet('meta', 'EAA' || repeat('x', 60)); raise exception 'B2 kısa EAA kaydedildi'; exception when invalid_parameter_value then null; end;
  -- B3 EAA ile başlayıp harf ve rakam dışı işaret taşıyan
  begin perform icerik_anahtar_kaydet('meta', 'EAA' || repeat('x', 120) || '|abc'); raise exception 'B3 işaretli EAA kaydedildi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('meta', 'eaa' || repeat('x', 150)); raise exception 'B3b küçük harfli eaa kaydedildi'; exception when invalid_parameter_value then null; end;
  -- B4 doğru biçimli Meta anahtarı kaydedilir (baştaki ve sondaki boşluk kırpılır)
  v_j := icerik_anahtar_kaydet('meta', '  ' || v_meta || ' ');
  if v_j->>'son4' <> 'wxyz' or position(v_meta in v_j::text) > 0 then raise exception 'B4 doğru anahtar: %', v_j; end if;
  -- B5 Sayfa anahtarı aynı kurala bağlı
  begin perform icerik_anahtar_kaydet('meta_sayfa', 'EAAB' || repeat('k', 40)); raise exception 'B5 kısa sayfa anahtarı kaydedildi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('meta_sayfa', v_olay || repeat('q', 100)); raise exception 'B5b EAA''sız sayfa anahtarı kaydedildi'; exception when invalid_parameter_value then null; end;
  v_j := icerik_anahtar_kaydet('meta_sayfa', v_sayfa);
  if v_j->>'son4' <> 'pqrs' then raise exception 'B5c sayfa anahtarı: %', v_j; end if;
  -- B6 YouTube: AIza + 35 karakter
  begin perform icerik_anahtar_kaydet('youtube', 'AIza' || repeat('Y', 34)); raise exception 'B6 38 karakter youtube kaydedildi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('youtube', 'AIza' || repeat('Y', 36)); raise exception 'B6b 40 karakter youtube kaydedildi'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('youtube', 'AIzb' || repeat('Y', 35)); raise exception 'B6c AIza''sız youtube kaydedildi'; exception when invalid_parameter_value then v_s := sqlerrm; end;
  if v_s not like '%AIza ile başlar%' then raise exception 'B6d youtube hata metni: %', v_s; end if;
  begin perform icerik_anahtar_kaydet('youtube', v_meta); raise exception 'B6e Meta anahtarı youtube diye kaydedildi'; exception when invalid_parameter_value then null; end;
  v_j := icerik_anahtar_kaydet('youtube', v_yt);
  if v_j->>'son4' is distinct from right(v_yt, 4) then raise exception 'B6f youtube anahtarı: %', v_j; end if;
  -- B7 reddedilen deneme kayıtlı anahtarı ezmez
  begin perform icerik_anahtar_kaydet('meta', v_olay); exception when invalid_parameter_value then null; end;
  v_j := icerik_baglanti_durumu();
  if not (v_j->'anahtarlar') @> jsonb_build_array(jsonb_build_object('tur', 'meta', 'son4', 'wxyz')) then raise exception 'B7 ret kaydı ezdi: %', v_j; end if;
  reset role;
  set role service_role;
  if icerik_anahtar_oku(E, 'meta') is distinct from v_meta then raise exception 'B7b işçi doğru anahtarı okuyamadı'; end if;
  if icerik_anahtar_oku(E, 'meta_sayfa') is distinct from v_sayfa or icerik_anahtar_oku(E, 'youtube') is distinct from v_yt then raise exception 'B7c sayfa ya da youtube'; end if;
  reset role;
  -- B8 olay izine yalnız başarılı kayıtlar düşer (3: meta, meta_sayfa, youtube)
  select count(*) - v_once into v_n from events where owner_id = E and type = 'icerik.anahtar';
  if v_n <> 3 then raise exception 'B8 olay sayısı %', v_n; end if;
  -- B9 yetkiler değişmedi: anon çağıramaz, authenticated çağırır
  if has_function_privilege('anon', 'icerik_anahtar_kaydet(text, text)', 'execute') or not has_function_privilege('authenticated', 'icerik_anahtar_kaydet(text, text)', 'execute')
     or has_function_privilege('authenticated', 'icerik_anahtar_oku(uuid, text)', 'execute') then raise exception 'B9 yetkiler değişti'; end if;
  -- B10 eski kurallar sürer: yanlış tür, boşluk
  set role authenticated;
  begin perform icerik_anahtar_kaydet('google', v_meta); raise exception 'B10 yanlış tür'; exception when invalid_parameter_value then null; end;
  begin perform icerik_anahtar_kaydet('meta', 'EAA' || repeat('x', 60) || ' ' || repeat('y', 60)); raise exception 'B10b boşluklu'; exception when invalid_parameter_value then null; end;
  reset role;
  raise notice 'SENARYO 0115: 10/10 geçti';
end $$;
