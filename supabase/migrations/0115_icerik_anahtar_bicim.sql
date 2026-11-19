-- ============================================================================
-- 0115 · İçerik motoru: bağlantı anahtarının biçimi kayıtta denetlenir (uzayzihin/recla-bilinc#326)
-- ============================================================================
-- Bulgu (19 Kas 2026): Bağlantılar formuna 27 karakterlik, EAA ile başlamayan bir metin yapıştırıldı; 0111 yalnız uzunluk (20-4096)
-- ve boşluk baktığı için "kaydedildi" dendi, Meta anahtarı reddetti. Bu göç icerik_anahtar_kaydet'i aynı imzayla yeniden kurar ve
-- anahtarı türüne göre biçimden denetler:
--   · meta, meta_sayfa : EAA ile başlar, yalnız harf ve rakam, en az 100 karakter (Meta'nın uzun ömürlü anahtarları ~200 karakter)
--   · youtube          : AIza ile başlar, toplam 39 karakter (Google API anahtarı biçimi)
-- Hata metni anahtarın kendisini içermez; ne yapıştırılması gerektiğini söyler. Ekran (app/sistem/icerik) aynı biçimi göndermeden
-- önce de denetler; asıl kapı burasıdır. Kayıt, sır kasası, son 4 karakter, olay izi ve yetkiler 0111'deki gibidir.
-- Var olan kayıtlara dokunmaz; yeniden koşulabilir.
-- ============================================================================

create or replace function icerik_anahtar_kaydet(p_tur text, p_deger text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi(); v text := btrim(coalesce(p_deger, '')); v_id uuid;
begin
  if p_tur is null or p_tur not in ('meta', 'meta_sayfa', 'youtube') then
    raise exception 'icerik: anahtar türü meta, meta_sayfa ya da youtube' using errcode = 'invalid_parameter_value';
  end if;
  if char_length(v) < 20 or char_length(v) > 4096 or v ~ '\s' then
    raise exception 'icerik: anahtar 20-4096 karakter, boşluksuz' using errcode = 'invalid_parameter_value';
  end if;
  if p_tur in ('meta', 'meta_sayfa') and (v !~ '^EAA[A-Za-z0-9]+$' or char_length(v) < 100) then
    raise exception 'icerik: anahtar biçimi: Meta anahtarı EAA ile başlar, yalnız harf ve rakamdır, yaklaşık 200 karakterdir. Meta''daki anahtarın tamamını kopyalayıp yapıştır.'
      using errcode = 'invalid_parameter_value';
  end if;
  if p_tur = 'youtube' and v !~ '^AIza[0-9A-Za-z_-]{35}$' then
    raise exception 'icerik: anahtar biçimi: YouTube API anahtarı AIza ile başlar ve 39 karakterdir. Google Cloud''daki anahtarın tamamını kopyalayıp yapıştır.'
      using errcode = 'invalid_parameter_value';
  end if;
  select b.secret_id into v_id from icerik_baglanti b where b.owner_id = v_owner and b.tur = p_tur;
  if v_id is null then
    v_id := vault.create_secret(v, 'icerik_' || v_owner || '_' || p_tur, 'Sosyal medya içerik yönetimi · işletmenin kendi anahtarı · ekrandan kaydedildi');
  else
    perform vault.update_secret(v_id, v, 'icerik_' || v_owner || '_' || p_tur);
  end if;
  insert into icerik_baglanti (owner_id, tur, secret_id, son4, guncelleyen, guncellendi_at)
  values (v_owner, p_tur, v_id, right(v, 4), auth.uid(), now())
  on conflict (owner_id, tur) do update set secret_id = excluded.secret_id, son4 = excluded.son4,
                                  guncelleyen = excluded.guncelleyen, guncellendi_at = excluded.guncellendi_at;
  perform log_event(v_owner, 'icerik.anahtar', null::uuid, jsonb_build_object('tur', p_tur), 'owner');
  return jsonb_build_object('tur', p_tur, 'son4', right(v, 4), 'guncellendi_at', now());
end $$;

revoke all on function icerik_anahtar_kaydet(text, text) from public, anon;
grant execute on function icerik_anahtar_kaydet(text, text) to authenticated;
