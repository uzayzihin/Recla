-- ============================================================================
-- 0116 · İçerik motoru: ekrandan görsel de yüklenir ("bu tarzda" de) (uzayzihin/recla-bilinc#390 madde 15)
-- ============================================================================
-- İstek (Mustafa, iş ortağı, 17 Kas 2026; recla-bilinc#390 madde 15): «görsel atıp 'bu tarzda' deme».
-- 0111 yükleme kovası (icerik-yukleme) ve icerik_eylem_iste('yuklenen_ekle') yalnız videoyu alıyordu. Bu göç:
--   · kovanın izinli türlerine jpg, png ve webp görseli ekler (kova sınırı 50 MB kalır; görsel sınırı 15 MB ekranda,
--     işçide ve köprüde denetlenir);
--   · icerik_eylem_iste'yi aynı imzayla yeniden kurar: yuklenen_ekle nesne adı .jpg, .png ya da .webp de olabilir.
--     Araç listesi, paylar, tavanlar, kapılar ve yetkiler 0111'deki gibidir (create or replace yetkileri korur).
-- 0115'e dokunmaz; var olan kayıtlara dokunmaz; yeniden koşulabilir.
-- ============================================================================

update storage.buckets
   set allowed_mime_types = array['video/mp4','video/quicktime','video/webm','video/x-m4v','image/jpeg','image/png','image/webp']
 where id = 'icerik-yukleme';

-- Eylem: 0111'deki gövde; tek fark yuklenen_ekle nesne adında görsel uzantıları (jpg, png, webp).
create or replace function icerik_eylem_iste(p_arac text, p_girdi jsonb default '{}'::jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare v_owner uuid := icerik_kapisi(); v_id uuid; v_bugun int; v_yonetici boolean; v_tavan int; v_girdi jsonb := coalesce(p_girdi, '{}'::jsonb);
begin
  if not icerik_acik_mi() then raise exception 'icerik: motor durduruldu' using errcode = 'object_not_in_prerequisite_state'; end if;
  if not icerik_isletme_acik_mi(v_owner) then raise exception 'icerik: bu işletmenin içerik sistemi kapalı' using errcode = 'object_not_in_prerequisite_state'; end if;
  if p_arac is null or p_arac not in ('reddet','revize_iste','onayi_geri_al','aciklama_degistir','saati_degistir','saat_ekle',
       'saat_kaldir','gunleri_ayarla','tarz_ekle','tarz_duraklat','paylasim_kipi','paylas','uretimi_yeniden_gonder','video_uret',
       'disaridan_al','izlenen_ekle','izlenen_kaldir','bulucu_tara','bicim_karti_yaz','bulunandan_tarz','hesap_ekle','hesap_kaldir',
       'yuklenen_ekle') then
    raise exception 'icerik: bu araç ekrandan istenemez (%)', coalesce(p_arac, 'boş') using errcode = 'invalid_parameter_value';
  end if;
  if jsonb_typeof(v_girdi) <> 'object' or octet_length(v_girdi::text) > 65536 then
    raise exception 'icerik: girdi json nesnesi (en çok 64 KB)' using errcode = 'invalid_parameter_value';
  end if;
  if p_arac = 'yuklenen_ekle' and coalesce(v_girdi->>'nesne', '') !~
       ('^' || auth.uid()::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|webm|m4v|jpg|png|webp)$') then
    raise exception 'icerik: yüklenen video ya da görsel adı geçersiz (kendi klasörün/<rastgele kimlik>.mp4 ya da .jpg)' using errcode = 'invalid_parameter_value';
  end if;
  if p_arac = 'paylasim_kipi' and v_girdi->>'bekleyenler' = 'onaylanmis_say' then
    raise exception 'icerik: bekleyenler toplu onaylanmaz; her video onay sisteminden tek tek onaylanır' using errcode = 'insufficient_privilege';
  end if;
  select count(*) into v_bugun from engine_runs e
   where e.engine = 'icerik' and e.owner_id = v_owner and e.subject_type = 'icerik_eylem' and e.created_at >= date_trunc('day', now());
  v_yonetici := icerik_yonetici_isletmesi_mi(v_owner);
  v_tavan := case when v_yonetici then 500 else 125 end; -- işletme payı: Recla'nın işletmesi tam, ötekiler havuzun dörtte biri
  if v_bugun >= v_tavan then
    raise exception 'icerik: günlük eylem tavanı (%)', v_tavan using errcode = 'program_limit_exceeded';
  end if;
  perform pg_advisory_xact_lock(hashtext('icerik_platform_eylem'));
  select count(*) into v_bugun from engine_runs e -- platform havuzu (B1; üretim Recla'nın tek Higgsfield girişinden)
   where e.engine = 'icerik' and e.subject_type = 'icerik_eylem' and e.created_at >= date_trunc('day', now())
     and not icerik_yonetici_isletmesi_mi(e.owner_id);
  if not v_yonetici and v_bugun >= 500 then
    raise exception 'icerik: günlük platform eylem tavanı (500)' using errcode = 'program_limit_exceeded';
  end if;
  insert into engine_runs (owner_id, engine, step, subject_type, subject_id, status, input, actor)
  values (v_owner, 'icerik', 'icerik.eylem.' || p_arac, 'icerik_eylem', gen_random_uuid(), 'open',
          jsonb_build_object('arac', p_arac, 'girdi', v_girdi, 'isteyen', auth.uid()), 'owner')
  returning id into v_id;
  perform log_event(v_owner, 'icerik.eylem', v_id, jsonb_build_object('arac', p_arac), 'owner');
  return v_id;
end $$;
