-- ============================================================================
-- 0104 — ROBOT HAREKETİ · SAYAÇ ROL KIRILIMI (K74·2): yazıcı sürüm 6 · /robots/sayac.json'da rol alanı · kaynak.robot yayımlanmaz
-- ============================================================================
-- Neden (DKS K74·2, plan-anlik/20261009-ders-kararlari-log-everything.md:19 + uygulama 2): "Yanlış kovadan çıkan robot=0 sitede
--   yayımlanmaz." Canlı /robots/sayac.json (9 Eki 12:22Z): kaynak.robot = {cagri 0 · kosu 0 …}. Sayı eksik değil, yanlış kovada:
--   robot.sh akışı üst dökümün KOPYASI, çağrı önce 'oturum' kaynağından yazılır (hareket_sayac.py KOPYA kuralı; kural yerinde kalır).
--   Doğru sayı rol kırılımında (tools/kur/hareket_rol.py · PR #158): robot = fişli işçi + robot.sh + denetçi + alt ajan + iş akışı
--   ajanı; insan · şef · sınıflanmadı · günlük ayrı satır. Aday (9 Eki 15:26, defterin anlık kopyası, sayaç kapısından geçti):
--   plan-anlik/20261009-LOG-EVERYTHING-DEFTER-ONARIM/sayac-aday.json · robot 219.836 çağrı · 4.614 döküm · 4.270 çağrılı döküm.
--
-- Kaynak izi (ham Masters, grep -F):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34:15 · "I don't recommend any of you pretend that something is implemented when it isn't."
--     → ölçülmemiş rol 0 YAZILMAZ: tablo boşken okuyucu "rol": {} döner (sayı uydurulmaz); bilinen ama eşlenemeyen çağrı
--       'siniflanmadi' kovasında görünür kalır, robota eklenmez.
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0089 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız STABLE okuma).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ: 0078/0082/0083/0088/0089/0103'e bağlı her şey değişmeden çalışır; tablo, sütun, satır SİLİNMEZ):
--   1 · robot_hareket_sayac_rol (tek satır, ANLIK GÖRÜNTÜ): rol (kova → {cagri, dokum, dokum_cagrili}) · robot_kirilim (robot
--       kovasının beş rolü) · rol_kontrol (defterdeki çağrı = rollere dağılan çağrı, fark 0). Kova arası yer değiştirme (yeniden
--       sınıflama, örn. 9 Eki journal dökümleri robottan günlüğe: 4.799 → 4.614) bir kovayı küçültebilir; bu yüzden değerler "asla
--       azalmaz" sayacı DEĞİL, son ölçümün görüntüsüdür. Asla azalmayan toplam 0089'un birim sayacında kalır. Eski ölçüm yenisinin
--       üstüne yazılmaz; satır silinmez (tetik, service_role dahil).
--   2 · robot_hareket_yaz(jsonb) sürüm 6 = sürüm 5 paketi + rol + robot_kirilim + rol_kontrol. Sürüm 5 alanları 0089 yazıcısına
--       (robot_hareket_yaz5: adı değişti, gövdesi AYNI) gider; sürüm 1-5 ve tanınmayan paket AYNEN eskisi gibi (yaz5 → yaz4).
--       Kapı (hepsi ya da hiç; hata metni DEĞER yankılamaz, yalnız küme adı):
--         · kova kümesi TAM (robot · insan · sef · siniflanmadi · gunluk), robot kırılımı TAM (fisli_isci · robot_sh · denetci ·
--           alt_ajan · is_akisi), birim kümesi TAM (cagri · dokum · dokum_cagrili); değer negatif olmayan tamsayı ≤ 10^15
--         · dokum_cagrili ≤ dokum (her satırda)
--         · ÇİFT SAYIM YOK: robot kırılımının birim toplamı = rol.robot (her birimde); rollere dağılan çağrı = rol_kontrol.cagri_rol
--           = rol_kontrol.cagri_defter, fark 0 (bir çağrı tek kovada)
--         · rollere dağılan çağrı ≤ yayındaki birim.cagri (rol defterden sayılır, birim sayacı yüksek sudur; büyük olamaz)
--   3 · robot_hareket_sayac_oku() → /robots/sayac.json: ÜST ALANLAR tools/kur/hareket_sayac.py sayac_kapisi beyaz listesinin
--       içinde kalır (PR #158: surum · yazici · olcum_zamani · ilk_gun · guncellendi · birim · kaynak · durum · rol · robot_kirilim ·
--       rol_kontrol · robot_tanim · insan_rolu · kapsam). "surum": 1 ve "yazici": 5 DEĞİŞMEZ (toplayıcının sürüm yoklaması
--       yazici == 5 arar; değişirse yayındaki klon sayacı göndermeyi keser). Yazıcının sürüm 6'yı kabul ettiği "rol" anahtarının
--       VARLIĞIYLA okunur (boşken {}). kaynak nesnesinden 'robot' çıkar (tablodaki satır silinmez, yalnız okunmaz; KOPYA kuralı
--       ve sürüm 5 yazımı yerinde). robot_tanim · insan_rolu · kapsam yalnız rol ölçülmüşse, hareket_rol.py ile birebir sabit cümle.
--
-- GERİYE UYUM (ölçüldü, supabase/tests/robot_hareket_sayac_rol_sinama.py):
--   · yayındaki toplayıcı klonu (main, sürüm 5): yoklama yazici 5 görür, sayacı göndermeyi sürdürür; paketi aynen yazılır.
--     Main'in sayac_kapisi yeni üst alanları beyaz liste dışı sayar → yayındaki sayacı ek yüksek su kaynağı olarak KULLANMAZ
--     (paket() yine yayındaki birim/kaynak değerleriyle max alır, küçülen paket gitmez; yerel defter + iki ayna yerinde).
--     PR #158 birleşip klon çekilince kapı bu alanları tanır.
--   · site betiği (robots.html · robots/hareket/index.html): gecerli() surum 1 + yazici 5 + birim arar → değişmeden çalışır;
--     kaynak nesnesini okumaz.
--   · 0103 · 0088 okuyucuları DEĞİŞMEZ.
--
-- SIRA: PR birleşir ("birleştir #N") → 0104 canlıya (AYRI "evet"; 0103 emsali, supabase/uygula.sh) → kaynak.robot yayından
--   kalkar, "rol": {} görünür → hareket_sayac.py paket() sürüm 6 (PR #158 üstüne ayrı adım) + klon çekilir → rol dolar.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_sayac_rol_sinama.py (shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088 +
--          0089 + 0104 ×2)
--   canlı: curl -s https://recla.app/robots/sayac.json | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["yazici"], "robot" in d["kaynak"], d.get("rol"))'
--          (beklenen: 5 False {} → toplayıcı sürüm 6 gönderince rol dolu)
--
-- ## ROLLBACK (sıra önemli; rol görüntüsü kaybolur, sayaç değişmez)
--   drop function if exists robot_hareket_yaz(jsonb); alter function robot_hareket_yaz5(jsonb) rename to robot_hareket_yaz;
--   grant execute on function robot_hareket_yaz(jsonb) to service_role;
--   -- okuyucu: 0089'daki robot_hareket_sayac_oku() gövdesini yeniden koş (kaynak.robot geri gelir)
--   alter table robot_hareket_sayac_rol disable trigger user; drop table if exists robot_hareket_sayac_rol;
--   drop function if exists robot_hareket_sayac_rol_silinmez();
-- ============================================================================


-- ── 1 · rol görüntüsü (tek satır) ──
create table if not exists robot_hareket_sayac_rol (
  tek           boolean primary key default true check (tek),
  olcum_zamani  timestamptz not null,
  rol           jsonb not null check (jsonb_typeof(rol) = 'object'),
  robot_kirilim jsonb not null check (jsonb_typeof(robot_kirilim) = 'object'),
  rol_kontrol   jsonb not null check (jsonb_typeof(rol_kontrol) = 'object'),
  ilk           timestamptz not null default now(),
  guncellendi   timestamptz not null default now()
);

alter table robot_hareket_sayac_rol enable row level security;
revoke all on table robot_hareket_sayac_rol from public, anon, authenticated;
grant select on table robot_hareket_sayac_rol to service_role;

-- Satır silinmez; eski ölçüm yenisinin üstüne yazılmaz (yazıcı zaten "where excluded.olcum_zamani >= …" der; tetik ikinci emniyet,
-- service_role dahil).
create or replace function robot_hareket_sayac_rol_silinmez()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'DELETE' or tg_op = 'TRUNCATE' then
    raise exception '%: rol görüntüsü silinmez', tg_table_name;
  end if;
  if new.olcum_zamani < old.olcum_zamani then
    raise exception '%: eski ölçüm yenisinin üstüne yazılmaz', tg_table_name;
  end if;
  if new.ilk is distinct from old.ilk then
    raise exception '%: ilk yazım anı değişmez', tg_table_name;
  end if;
  return new;
end $$;
revoke all on function robot_hareket_sayac_rol_silinmez() from public, anon, authenticated;

drop trigger if exists robot_hareket_sayac_rol_silinmez_satir on robot_hareket_sayac_rol;
create trigger robot_hareket_sayac_rol_silinmez_satir before update or delete on robot_hareket_sayac_rol
  for each row execute function robot_hareket_sayac_rol_silinmez();
drop trigger if exists robot_hareket_sayac_rol_silinmez_tablo on robot_hareket_sayac_rol;
create trigger robot_hareket_sayac_rol_silinmez_tablo before truncate on robot_hareket_sayac_rol
  for each statement execute function robot_hareket_sayac_rol_silinmez();


-- ── 2 · yazıcı: sürüm 6 (0089 yazıcısı robot_hareket_yaz5 adıyla, gövdesi aynı) ──
do $$
begin
  if to_regprocedure('public.robot_hareket_yaz5(jsonb)') is null then
    alter function robot_hareket_yaz(jsonb) rename to robot_hareket_yaz5;
  end if;
end $$;
revoke all on function robot_hareket_yaz5(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz5(jsonb) to service_role;

create or replace function robot_hareket_yaz(p_paket jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  c_kova    constant text[] := array['robot','insan','sef','siniflanmadi','gunluk'];
  c_robot   constant text[] := array['fisli_isci','robot_sh','denetci','alt_ajan','is_akisi'];
  c_birim   constant text[] := array['cagri','dokum','dokum_cagrili'];
  c_kontrol constant text[] := array['cagri_defter','cagri_rol','fark'];
  v_alan    text;
  v_kume    text[];
  v_d       jsonb;
  v_k       text;
  v_v       jsonb;
  v_b       text;
  v_x       jsonb;
  v_top     numeric;
  v_cagri   numeric;
  v_sonuc   jsonb;
  v_yazildi boolean;
begin
  if jsonb_typeof(p_paket) is distinct from 'object' or (p_paket->>'surum') is distinct from '6' then
    return robot_hareket_yaz5(p_paket);                                     -- sürüm 1-5 (ve tanınmayan): 0089 → 0088 aynen
  end if;
  if not (p_paket ? 'rol' and p_paket ? 'robot_kirilim' and p_paket ? 'rol_kontrol') then
    raise exception 'robot_hareket_yaz: sürüm 6 pakette rol · robot_kirilim · rol_kontrol üçü de şart';
  end if;

  -- rol ve robot kırılımı: küme TAM (eksik kova 0 sayılmaz, fazla kova yok), birim TAM, değer tamsayı, çağrılı ≤ döküm
  foreach v_alan in array array['rol', 'robot_kirilim'] loop
    v_kume := case v_alan when 'rol' then c_kova else c_robot end;
    v_d := p_paket->v_alan;
    if jsonb_typeof(v_d) is distinct from 'object'
       or (select array_agg(k order by k) from jsonb_object_keys(v_d) k) is distinct from (select array_agg(k order by k) from unnest(v_kume) k) then
      raise exception 'robot_hareket_yaz: % kümesi tam değil ya da küme dışı', v_alan;
    end if;
    for v_k, v_v in select key, value from jsonb_each(v_d) loop
      if jsonb_typeof(v_v) is distinct from 'object'
         or (select array_agg(k order by k) from jsonb_object_keys(v_v) k) is distinct from (select array_agg(k order by k) from unnest(c_birim) k) then
        raise exception 'robot_hareket_yaz: % birim kümesi tam değil (%)', v_alan, v_k;
      end if;
      for v_b, v_x in select key, value from jsonb_each(v_v) loop
        if jsonb_typeof(v_x) is distinct from 'number' or (v_x::text) !~ '^\d{1,16}$' or (v_x::text)::numeric > 1000000000000000 then
          raise exception 'robot_hareket_yaz: % değeri tamsayı değil ya da aralık dışı (% · %)', v_alan, v_k, v_b;
        end if;
      end loop;
      if (v_v->>'dokum_cagrili')::numeric > (v_v->>'dokum')::numeric then
        raise exception 'robot_hareket_yaz: % çağrılı döküm dökümden büyük (%)', v_alan, v_k;
      end if;
    end loop;
  end loop;

  -- çift sayım yok: robot kırılımı toplamı = rol.robot (her birimde)
  foreach v_b in array c_birim loop
    select sum((value->>v_b)::numeric) into v_top from jsonb_each(p_paket->'robot_kirilim');
    if v_top <> (p_paket->'rol'->'robot'->>v_b)::numeric then
      raise exception 'robot_hareket_yaz: robot kırılımı toplamı rol.robot ile aynı değil (%)', v_b;
    end if;
  end loop;

  -- rol kontrolü: defterdeki çağrı = rollere dağılan çağrı, fark 0
  v_d := p_paket->'rol_kontrol';
  if jsonb_typeof(v_d) is distinct from 'object'
     or (select array_agg(k order by k) from jsonb_object_keys(v_d) k) is distinct from (select array_agg(k order by k) from unnest(c_kontrol) k)
     or exists (select 1 from jsonb_each(v_d) e where jsonb_typeof(e.value) is distinct from 'number' or (e.value::text) !~ '^-?\d{1,16}$') then
    raise exception 'robot_hareket_yaz: rol kontrolü biçim dışı';
  end if;
  select sum((value->>'cagri')::numeric) into v_top from jsonb_each(p_paket->'rol');
  if (v_d->>'cagri_rol')::numeric <> v_top or (v_d->>'cagri_defter')::numeric <> v_top or (v_d->>'fark')::numeric <> 0 then
    raise exception 'robot_hareket_yaz: rol kontrolü tutmuyor (bir çağrı tek kovada; fark 0 olmalı)';
  end if;

  -- rollere dağılan çağrı ≤ birim.cagri (paketteki ya da yayındaki; ikisi de yoksa karşılaştırılacak sayı yok)
  v_cagri := greatest(coalesce(case when jsonb_typeof(p_paket->'sayac'->'cagri') = 'number' and (p_paket->'sayac'->>'cagri') ~ '^\d{1,16}$'
                                    then (p_paket->'sayac'->>'cagri')::numeric end, 0),
                      coalesce((select deger from robot_hareket_sayac where birim = 'cagri'), 0));
  if v_cagri > 0 and v_top > v_cagri then
    raise exception 'robot_hareket_yaz: rollere dağılan çağrı birim sayacından büyük';
  end if;

  -- önce sürüm 5 (sayaç · kırılım · durum · anlık · dakika; kendi kapısı, hepsi ya da hiç), sonra rol görüntüsü (aynı işlem)
  v_sonuc := robot_hareket_yaz5((p_paket - 'rol' - 'robot_kirilim' - 'rol_kontrol') || '{"surum": 5}'::jsonb);
  insert into robot_hareket_sayac_rol as r (tek, olcum_zamani, rol, robot_kirilim, rol_kontrol)
  values (true, (p_paket->>'olcum_zamani')::timestamptz, p_paket->'rol', p_paket->'robot_kirilim', p_paket->'rol_kontrol')
  on conflict (tek) do update set olcum_zamani = excluded.olcum_zamani, rol = excluded.rol, robot_kirilim = excluded.robot_kirilim,
                                  rol_kontrol = excluded.rol_kontrol, guncellendi = now()
   where excluded.olcum_zamani >= r.olcum_zamani
  returning true into v_yazildi;

  return v_sonuc || jsonb_build_object('surum', 6, 'rol_yazildi', coalesce(v_yazildi, false));
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 3 · okuyucu (anon, STABLE): /robots/sayac.json · kaynak.robot yok · rol alanı ──
-- Sabit cümleler tools/kur/hareket_rol.py ROBOT_TANIM · INSAN_ROLU ve hareket_sayac.py KAPSAM ile birebir (sınama ölçer).
create or replace function robot_hareket_sayac_oku()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with n as (select olcum_zamani, ilk_gun, durum from robot_hareket_sayac_nabiz where tek),
       r as (select rol, robot_kirilim, rol_kontrol from robot_hareket_sayac_rol where tek)
  select jsonb_build_object(
    'surum', 1,
    'yazici', 5,
    'olcum_zamani', (select olcum_zamani from n),
    'ilk_gun', (select ilk_gun from n),
    'guncellendi', (select max(guncellendi) from robot_hareket_sayac),
    'birim', coalesce((select jsonb_object_agg(birim, deger) from robot_hareket_sayac), '{}'::jsonb),
    'kaynak', coalesce((select jsonb_object_agg(kaynak, d) from (select kaynak, jsonb_object_agg(birim, deger) d
                                                                   from robot_hareket_sayac_kaynak
                                                                  where kaynak <> 'robot'           -- K74·2: yanlış kovadan 0 yayımlanmaz
                                                                  group by kaynak) x), '{}'::jsonb),
    'durum', coalesce((select durum from n), '{}'::jsonb),
    'rol', coalesce((select rol from r), '{}'::jsonb))                  -- boş = ölçülmedi (0 uydurulmaz); anahtar = yazıcı sürüm 6
  || coalesce((select jsonb_build_object(
       'robot_kirilim', r.robot_kirilim,
       'rol_kontrol', r.rol_kontrol,
       'robot_tanim', 'robot = fişli işçi + robot.sh koşusu + denetçi + alt ajan + iş akışı ajanı (K74·2); insanın açtığı şef ve '
                      'kullanıcı oturumu sayılmaz; masaüstü ve başka başsız oturum ayrı satırda ''sınıflanmadı'' (robota eklenmez, '
                      '0 yazılmaz); bir döküm tek role girer, aynı çağrı bir kez sayılır',
       'insan_rolu', 'insan yön verir, sınar, onaylar ve ana dala birleştirir',
       'kapsam', 'yalnız bu Mac kullanıcısının dökümleri (üst döküm · alt ajan · iş akışı ajanı · masaüstü · robot.sh akışı); öteki '
                 'Mac kullanıcıları, dış servisler ve silinmiş döküm içeriği dahil değil; çağrı tekil kimlikle bir kez sayılır; rolü '
                 'eşlenemeyen çağrı ''sınıflanmadı'' satırında') from r), '{}'::jsonb);
$$;

revoke all on function robot_hareket_sayac_oku() from public;
grant execute on function robot_hareket_sayac_oku() to anon, authenticated, service_role;

do $$ begin raise notice '0104 ✅ robot_hareket_sayac_rol + yazıcı sürüm 6 (0089 yazıcısı yaz5 olarak aynen) + sayac.json rol alanı, kaynak.robot yok'; end $$;
