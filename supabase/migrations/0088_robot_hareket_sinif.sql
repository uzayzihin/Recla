-- ============================================================================
-- 0088 — ROBOT HAREKETİ · SINIF SAYAÇLARI (29-HAREKET-ANAYASASI §2: H1-H26) · dal eşitleme ayrımı · proxy çağrı sayacı
-- ============================================================================
-- Neden (kullanıcı 27 Eyl, birebir): "uretilen hareket ayri · yapian hareket ayri · denenen hareket ayri · okunan ayri · yuzlerce
--   robot ve sistemler yuzlerce tool kullaniyor · … sadece uretilen hareket olamaz her sey hareket" · "Log everything - every action
--   auditable." · "kullanilan tokenlar limitler ve dis dunyadaki araclarin hareketleri … kodlanan kodlar harfler rakamlar … hepsi hareket".
--   Ölçüm (tarama A, 27 Eyl 16:1x): ana oturumların 31.768 araç çağrısının %100'ü ve 4.985 ret/hatanın %100'ü toplayıcıda yoktu;
--   tarama B: 59 üretim + 283 önizleme dağıtımı, 67 PR, 285 push, 19 toplayıcı kesintisi (exit 127) sayaçta 0; main'deki 84
--   birleşmenin 25'i PR birleşmesi değil, dala main'in alınmasıydı ("insan birleştirdi" diye sayılıyordu).
--
-- Kaynak izi (ham Masters, grep -F):
--   a0GjG6td · AI Graph Engineering · kareler-ocr.jsonl:7568 · "Log everything - every action auditable"
--   XJUqWH34:15 · "I don't recommend any of you pretend that something is implemented when it isn't."
--     → ölçülemeyen sayaç 0 yazılmaz, satırı hiç olmaz; kurulmamış kaynak "kurulmadi".
--   Tablo/RPC biçimi derslerde YOK → [TÜRETİLDİ] (0078/0082/0083 deseni: tek yazıcı SECURITY DEFINER, anon'a yalnız STABLE okuma).
--
-- DEĞİŞİKLİK (EKLE-YALNIZ: 0078/0082/0083'e bağlı her şey değişmeden çalışır; tablo, sütun, satır SİLİNMEZ):
--   1 · etiket: dal_esitleme (tools/kur/hareket.py ETIKET ile birebir): main'in dala alınması (gerçek iş, PR birleşmesi değil).
--       Aynı birleşmenin satır kimliği değişmez: toplayıcı sürüm 4'te bu 25 satırı yeni etiketiyle GÜNCELLER. Tür "birlesme" kalır
--       (tür kümesi ve sayfa sözlüğü değişmez); "birleşen değişiklik" sayacının etiketle sayılması sayfa PR'ının işi (K51 sonrası).
--   2 · robot_hareket_sinif: sınıf sayaçları. Anahtar (kaynak, oturum, gün, sınıf, alt, sv). YALNIZ SAYI: kaynak kümeden, oturum =
--       döküm kimliğinin ilk 8 onaltılık hanesi ya da "-" (gün toplamı), gün, sınıf H1-H26, alt kapalı kümeden (ret türü · gelen kökeni ·
--       araç kodu · jeton alanı …; "" = sınıfın toplamı), sv = sınıflayıcı sürümü. Komut, yol, mesaj, çıktı, model adı, akış adı
--       HİÇBİR sütunda yok (hepsi kapalı küme ya da biçim CHECK'i).
--       SAYAÇ YALNIZ ARTAR: yazıcı greatest() ile yazar; eksilten güncelleme ve silme TETİKLE reddedilir (anayasa §4.1 "sayaç asla
--       eksilmez"; döküm silinse, dış API penceresi kaysa da sayı düşmez). Sınıflayıcı kuralı değişirse sv artar: eski sürümün sayacı
--       kalır, okuyucu her anahtarın en yeni sürümünü okur ("düzeltme yeni satırdır").
--   3 · robot_hareket_yaz(jsonb): sürüm 4 = sürüm 3 + "siniflar" ([[kaynak, oturum, gün, sınıf, alt, sayı], …], en çok 20 000) + "sv"
--       + yeni kaynak durumları (oturum · dagitim · depo · toplayici). Satırlar 0083 yazıcısına (robot_hareket_yaz3, adı değişti,
--       gövdesi AYNI) sürüm 3 olarak devredilir; sayaç ve satır tek işlemde: hepsi ya da hiç. Sürüm 1/2/3 aynen 0083'e gider.
--       Hata metni DEĞER yankılamaz (0082 kuralı).
--   4 · proxy_cagri_gunluk(p_gun): claude-proxy'nin model çağrısı sayısı (chat_messages.usage'dan; gün × sağlayıcı: "birincil" |
--       "ikincil" = ücretsiz sağlayıcı), jeton toplamı ve nominal maliyet. İçerik, sahip, oturum OKUNMAZ. YALNIZ service_role (maliyet
--       iş verisidir; yayına açılması şefin kararı). Okuyucuya yalnız çağrı SAYISI çıkar. Hata sayısı ████ (proxy hatayı tabloya yazmıyor).
--   5 · okuyucular: /robots/hareket.json ve /robots/hareket-tam.json cevabına "sinif" bölümü (yalnız TOPLAM sayaçlar: sınıf başına
--       toplam · 7 gün · bugün · kaynak başına · alt döküm (araç adı dökümü H3 HARİÇ) · proxy çağrı sayısı) ve "yazici": 4. Oturum
--       kimliği anon'a ÇIKMAZ. /<sahip>/hareket.json yalnız "yazici": 4 alır (müşteri portalında sınıf tablosu yok, K51).
--
-- SIRA (şef): 0088 canlıya uygulanınca toplayıcı sürüm 4'e KENDİLİĞİNDEN geçer (okuyucu "yazici": 4 der → yazici_surumu). Uygulanmadan
--   toplayıcı sürüm 3 gönderir: sınıf sayacı gitmez, dal eşitleme satırı eski etiketiyle gider (bugünkü davranış). Geri uyumlu.
--
-- ## NASIL DOĞRULANIR
--   yerel: supabase/tests/robot_hareket_sinif_sinama.py (shim + Supabase varsayılan yetkileri + 0078 + 0082 + 0083 + 0088)
--   canlı: curl -s 'https://recla.app/robots/hareket.json' | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d["yazici"], d["sinif"]["toplam"])'
--
-- ## ROLLBACK (sıra önemli)
--   0083'ün robot_hareket_oku · robot_hareket_konusmali_oku · robot_hareket_sahip_oku gövdeleri 0083 dosyasından yeniden koşulur;
--   drop function if exists robot_hareket_sinif_ozet(); drop function if exists proxy_cagri_gunluk(integer);
--   drop function if exists robot_hareket_yaz(jsonb); alter function robot_hareket_yaz3(jsonb) rename to robot_hareket_yaz;
--   grant execute on function robot_hareket_yaz(jsonb) to service_role;
--   alter table robot_hareket_sinif disable trigger user; drop table if exists robot_hareket_sinif;
--   drop function if exists robot_hareket_sinif_eksilmez();
--   update robot_hareket set etiket = case when robot = 'birlestirme' then 'birlesme_robot' else 'birlesme_insan' end
--     where etiket = 'dal_esitleme';
--   delete from robot_hareket_etiket where kod = 'dal_esitleme';
-- ============================================================================


-- ── 1 · etiket: dal eşitleme ───────────────────────────────────────────────
insert into robot_hareket_etiket (kod, tr, en) values
  ('dal_esitleme', 'dal ana sürümle eşitlendi', 'branch synced with main')
on conflict (kod) do update set tr = excluded.tr, en = excluded.en;


-- ── 2 · sınıf sayaçları (tools/kur/hareket.py SINIF_KAYNAK · hareket_sinif.SINIF · ALT_KOD ile birebir) ──
create table if not exists robot_hareket_sinif (
  kaynak      text not null check (kaynak in ('oturum','ajan','git','dagitim','depo','akis','toplayici')),
  oturum      text not null check (oturum ~ '^([0-9a-f]{8}|-)$'),
  gun         date not null,
  sinif       text not null check (sinif in ('H1','H2','H3','H4','H5','H6','H7','H8','H9','H10','H11','H12','H13','H14','H15',
                                             'H16','H17','H18','H19','H20','H21','H22','H23','H24','H25','H26')),
  alt         text not null check (alt in ('','agent','akis_surum','akis_yeni','arac','arac_kancasi','arka_plan','artifact','artifactcomments','artifactdata',
    'askuserquestion','basarili','bash','bashoutput','bildirim','cikis','cikti','cikti_buyuk','cikti_diger','cikti_kucuk',
    'cikti_orta','commit','dal','dal_silindi','diger','diger_mod','dosya','dosya_yok','durma_kancasi','edit','eklenen',
    'elle','emek_commit','emek_dosya','emek_eklenen','emek_silinen','enterplanmode','enterworktree','exitplanmode',
    'exitworktree','gercek','girdi','girdi_buyuk','girdi_diger','girdi_kucuk','girdi_orta','glob','gonderim','grep','hata',
    'istem_kancasi','izin','kesilen','killshell','kullanici','listagents','ls','mcp_bekleme','mcp_devir','mcp_ileti',
    'mcp_kapatma','mcp_okuma','mcp_tarayici','mcp_yazma','mesaj','monitor','multiedit','notebookedit','notebookread',
    'onbellek_okuma','onbellek_okuma_buyuk','onbellek_okuma_diger','onbellek_okuma_kucuk','onbellek_okuma_orta',
    'onbellek_yazma','onbellek_yazma_buyuk','onbellek_yazma_diger','onbellek_yazma_kucuk','onbellek_yazma_orta','onizleme',
    'oturum_basi','oturumlar_arasi','powershell','pr_acildi','pr_birlesti','pr_kapandi','pr_yorum','push','read',
    'schedulewakeup','sendmessage','senduserfile','sikistirma','silinen','sinama','skill','sonucsuz','structuredoutput',
    'subagenthandback','task','taskoutput','taskstop','todowrite','toolsearch','toplayici','uretim','webfetch','webhook',
    'websearch','workflow','write','zaman','zamanli')),
  sv          smallint not null check (sv between 1 and 100),
  sayi        bigint not null check (sayi between 0 and 10000000000000),
  ilk         timestamptz not null default now(),
  guncellendi timestamptz not null default now(),
  primary key (kaynak, oturum, gun, sinif, alt, sv)
);
create index if not exists robot_hareket_sinif_gun_idx on robot_hareket_sinif (gun desc, sinif);

alter table robot_hareket_sinif enable row level security;
revoke all on table robot_hareket_sinif from public, anon, authenticated;
grant select on table robot_hareket_sinif to service_role;

-- Sayaç yalnız artar: eksilten güncelleme ve silme reddedilir (yazıcı greatest() ile yazar; bu tetik ikinci emniyet).
create or replace function robot_hareket_sinif_eksilmez()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if tg_op = 'DELETE' or tg_op = 'TRUNCATE' then
    raise exception 'robot_hareket_sinif: sayaç silinmez (ekle-yalnız)';
  end if;
  if new.sayi < old.sayi or (new.kaynak, new.oturum, new.gun, new.sinif, new.alt, new.sv)
                             is distinct from (old.kaynak, old.oturum, old.gun, old.sinif, old.alt, old.sv) then
    raise exception 'robot_hareket_sinif: sayaç eksilmez, anahtarı değişmez';
  end if;
  return new;
end $$;
revoke all on function robot_hareket_sinif_eksilmez() from public, anon, authenticated;

drop trigger if exists robot_hareket_sinif_eksilmez_satir on robot_hareket_sinif;
create trigger robot_hareket_sinif_eksilmez_satir before update or delete on robot_hareket_sinif
  for each row execute function robot_hareket_sinif_eksilmez();
drop trigger if exists robot_hareket_sinif_eksilmez_tablo on robot_hareket_sinif;
create trigger robot_hareket_sinif_eksilmez_tablo before truncate on robot_hareket_sinif
  for each statement execute function robot_hareket_sinif_eksilmez();


-- ── 3 · yazıcı: sürüm 4 (0083 yazıcısı robot_hareket_yaz3 adıyla, gövdesi aynı) ──
do $$
begin
  if to_regprocedure('public.robot_hareket_yaz3(jsonb)') is null then
    alter function robot_hareket_yaz(jsonb) rename to robot_hareket_yaz3;
  end if;
end $$;
revoke all on function robot_hareket_yaz3(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz3(jsonb) to service_role;

create or replace function robot_hareket_yaz(p_paket jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_surum    text;
  v_anahtar  text;
  v_sv       integer;
  v_siniflar jsonb;
  v_x        jsonb;
  v_i        integer := 0;
  v_yeni     integer := 0;
  v_guncel   integer := 0;
  v_eski     jsonb := '{}'::jsonb;
  v_dis      jsonb := '{}'::jsonb;
  v_k        text;
  v_d        jsonb;
  v_a        text;
  v_ic       jsonb;
  v_sonuc    jsonb;
  v_ekli     boolean;
  v_kisit    text;
  v_bugun    date := (now() at time zone 'Europe/Istanbul')::date;
begin
  v_surum := p_paket->>'surum';
  if jsonb_typeof(p_paket) is distinct from 'object' or v_surum is distinct from '4' then
    return robot_hareket_yaz3(p_paket);                                          -- sürüm 1 · 2 · 3 (ve tanınmayan): 0083 aynen
  end if;
  for v_anahtar in select jsonb_object_keys(p_paket) loop
    if v_anahtar not in ('surum', 'satirlar', 'kaynaklar', 'siniflar', 'sv') then
      raise exception 'robot_hareket_yaz: pakette beyaz liste dışı üst alan';
    end if;
  end loop;
  if jsonb_typeof(p_paket->'sv') is distinct from 'number' or (p_paket->>'sv')::numeric not between 1 and 100
     or (p_paket->>'sv')::numeric <> trunc((p_paket->>'sv')::numeric) then
    raise exception 'robot_hareket_yaz: sınıflayıcı sürümü (sv) biçim dışı';
  end if;
  v_sv := (p_paket->>'sv')::integer;
  v_siniflar := coalesce(p_paket->'siniflar', '[]'::jsonb);
  if jsonb_typeof(v_siniflar) is distinct from 'array' or jsonb_array_length(v_siniflar) > 20000 then
    raise exception 'robot_hareket_yaz: siniflar dizi değil ya da 20000''den büyük';
  end if;

  -- Kaynak durumu: 0083'ün kaynakları yaz3'e gider; yeni kaynaklar (oturum · dagitim · depo · toplayici) burada doğrulanır.
  if p_paket ? 'kaynaklar' and jsonb_typeof(p_paket->'kaynaklar') <> 'null' then
    if jsonb_typeof(p_paket->'kaynaklar') <> 'object' then
      raise exception 'robot_hareket_yaz: kaynaklar nesne değil';
    end if;
    for v_k, v_d in select key, value from jsonb_each(p_paket->'kaynaklar') loop
      if v_k in ('oturum', 'dagitim', 'depo', 'toplayici') then
        if jsonb_typeof(v_d) is distinct from 'object' or coalesce(v_d->>'durum', '') not in ('okundu','okunamadi','kurulmadi') then
          raise exception 'robot_hareket_yaz: kaynak durumu beyaz liste dışı';
        end if;
        for v_a in select jsonb_object_keys(v_d) loop
          if v_a not in ('durum', 'satir', 'dosya', 'suruyor') then
            raise exception 'robot_hareket_yaz: kaynak durumunda beyaz liste dışı alan';
          end if;
          if v_a <> 'durum' and (jsonb_typeof(v_d->v_a) is distinct from 'number' or (v_d->>v_a)::numeric < 0
                                 or (v_d->>v_a)::numeric > 1000000 or (v_d->>v_a)::numeric <> trunc((v_d->>v_a)::numeric)) then
            raise exception 'robot_hareket_yaz: kaynak durumunda sayı alanı sayı değil';
          end if;
        end loop;
        v_dis := v_dis || jsonb_build_object(v_k, v_d);
      else
        v_eski := v_eski || jsonb_build_object(v_k, v_d);
      end if;
    end loop;
  end if;

  -- Sınıf sayaçları: biçim burada, küme ve aralık tablonun CHECK'inde. Tek yakalayıcı: hata satır sırasını ve kısıtın ADINI taşır.
  begin
    for v_x in select value from jsonb_array_elements(v_siniflar) loop
      v_i := v_i + 1;
      if jsonb_typeof(v_x) is distinct from 'array' or jsonb_array_length(v_x) <> 6
         or jsonb_typeof(v_x->0) <> 'string' or jsonb_typeof(v_x->1) <> 'string' or jsonb_typeof(v_x->2) <> 'string'
         or jsonb_typeof(v_x->3) <> 'string' or jsonb_typeof(v_x->4) <> 'string' or jsonb_typeof(v_x->5) <> 'number' then
        raise exception 'robot_hareket_yaz: % . sınıf sayacı biçim dışı', v_i;
      end if;
      if (v_x->>2) !~ '^\d{4}-\d\d-\d\d$' or (v_x->>2)::date > v_bugun + 1 then
        raise exception 'robot_hareket_yaz: % . sınıf sayacının günü biçim dışı ya da gelecekte', v_i;
      end if;
      if (v_x->>5)::numeric <> trunc((v_x->>5)::numeric) then
        raise exception 'robot_hareket_yaz: % . sınıf sayacı tamsayı değil', v_i;
      end if;
      insert into robot_hareket_sinif as s (kaynak, oturum, gun, sinif, alt, sv, sayi)
      values (v_x->>0, v_x->>1, (v_x->>2)::date, v_x->>3, v_x->>4, v_sv, (v_x->>5)::bigint)
      on conflict (kaynak, oturum, gun, sinif, alt, sv) do update
         set sayi = greatest(s.sayi, excluded.sayi), guncellendi = now()
       where excluded.sayi > s.sayi
      returning (xmax = 0) into v_ekli;
      if v_ekli is true then v_yeni := v_yeni + 1;
      elsif v_ekli is false then v_guncel := v_guncel + 1;
      end if;
      v_ekli := null;
    end loop;
  exception
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range
      or datetime_field_overflow or invalid_datetime_format or unique_violation then
      get stacked diagnostics v_kisit = constraint_name;
      raise exception 'robot_hareket_yaz: % . sınıf sayacı kısıta uymuyor%', v_i,
        case when coalesce(v_kisit, '') <> '' then ' (' || v_kisit || ')' else '' end;
  end;

  -- Satırlar 0083 yazıcısına sürüm 3 olarak (aynı işlem: yaz3 reddederse sayaçlar da geri alınır).
  v_ic := jsonb_build_object('surum', 3, 'satirlar', coalesce(p_paket->'satirlar', '[]'::jsonb));
  if p_paket ? 'kaynaklar' and jsonb_typeof(p_paket->'kaynaklar') <> 'null' then
    v_ic := v_ic || jsonb_build_object('kaynaklar', v_eski);
  end if;
  v_sonuc := robot_hareket_yaz3(v_ic);
  -- D5: satırsız (yalnız sayaç) paket nabzı tazelemez; satırlı pakette yeni kaynak durumu nabza eklenir.
  if jsonb_array_length(coalesce(p_paket->'satirlar', '[]'::jsonb)) > 0 and v_dis <> '{}'::jsonb then
    update robot_hareket_nabiz set kaynaklar = coalesce(kaynaklar, '{}'::jsonb) || v_dis where tek;
  end if;
  return v_sonuc || jsonb_build_object('surum', 4, 'sv', v_sv, 'sinif_gelen', v_i, 'sinif_yeni', v_yeni, 'sinif_guncellenen', v_guncel);
end $$;

revoke all on function robot_hareket_yaz(jsonb) from public, anon, authenticated;
grant execute on function robot_hareket_yaz(jsonb) to service_role;


-- ── 4 · proxy çağrı sayacı (service_role; içerik okunmaz) ──
-- plpgsql: gövde oluşturulurken doğrulanmaz (yalıtılmış sınamada chat_messages yoksa göç yine kurulur; çağrı o zaman "[]" döner).
create or replace function proxy_cagri_gunluk(p_gun integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v jsonb;
begin
  if to_regclass('public.chat_messages') is null then
    return '[]'::jsonb;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('gun', x.gun, 'saglayici', x.saglayici, 'cagri', x.cagri, 'girdi_jeton', x.girdi,
                                               'cikti_jeton', x.cikti, 'maliyet_usd', round(x.maliyet, 4))
                            order by x.gun, x.saglayici), '[]'::jsonb)
    into v
    from (select (m.created_at at time zone 'Europe/Istanbul')::date as gun,
                 case when m.usage->>'source' = 'gemini' then 'ikincil' else 'birincil' end as saglayici,
                 count(*) as cagri,
                 sum(case when jsonb_typeof(m.usage->'input_tokens') = 'number' then (m.usage->>'input_tokens')::numeric else 0 end) as girdi,
                 sum(case when jsonb_typeof(m.usage->'output_tokens') = 'number' then (m.usage->>'output_tokens')::numeric else 0 end) as cikti,
                 sum(case when jsonb_typeof(m.usage->'cost_usd') = 'number' then (m.usage->>'cost_usd')::numeric else 0 end) as maliyet
            from chat_messages m
           where m.role = 'assistant' and m.usage is not null
             and m.created_at > now() - make_interval(days => least(greatest(coalesce(p_gun, 30), 1), 400))
           group by 1, 2) x;
  return v;
end $$;
revoke all on function proxy_cagri_gunluk(integer) from public, anon, authenticated;
grant execute on function proxy_cagri_gunluk(integer) to service_role;


-- ── 5 · okuyucular ──
-- Sınıf özeti (anon'a KAPALI; okuyucular çağırır). Her anahtarın EN YENİ sınıflayıcı sürümü (distinct on … sv desc). Oturum kimliği ve
-- araç adı dökümü (H3 alt) ÇIKMAZ; H25'in model katmanlı gün toplamı (oturum "-") alt dökümde ikinci kez sayılmaz.
create or replace function robot_hareket_sinif_ozet()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with ayar as (select (now() at time zone 'Europe/Istanbul')::date as bugun),
  s as (select distinct on (kaynak, oturum, gun, sinif, alt) kaynak, oturum, gun, sinif, alt, sv, sayi
          from robot_hareket_sinif order by kaynak, oturum, gun, sinif, alt, sv desc),
  top as (select s.sinif, sum(s.sayi) n from s where s.alt = '' group by s.sinif),
  g7  as (select s.sinif, sum(s.sayi) n from s, ayar a where s.alt = '' and s.gun > a.bugun - 7 group by s.sinif),
  bug as (select s.sinif, sum(s.sayi) n from s, ayar a where s.alt = '' and s.gun = a.bugun group by s.sinif),
  kay as (select s.kaynak, s.sinif, sum(s.sayi) n from s where s.alt = '' group by s.kaynak, s.sinif),
  alt as (select s.sinif, s.alt, sum(s.sayi) n from s
           where s.alt <> '' and s.sinif <> 'H3' and not (s.sinif = 'H25' and s.oturum = '-') group by s.sinif, s.alt),
  px  as (select e.value as v from jsonb_array_elements(proxy_cagri_gunluk(30)) e)
  select jsonb_build_object(
    'surum', 1,
    'sv', (select max(sv) from s),
    'ilk_gun', (select min(gun) from s),
    'son_gun', (select max(gun) from s),
    'toplam', coalesce((select jsonb_object_agg(sinif, n) from top), '{}'::jsonb),
    'g7',     coalesce((select jsonb_object_agg(sinif, n) from g7), '{}'::jsonb),
    'bugun',  coalesce((select jsonb_object_agg(sinif, n) from bug), '{}'::jsonb),
    'kaynak', coalesce((select jsonb_object_agg(kaynak, d) from (select kaynak, jsonb_object_agg(sinif, n) d from kay group by kaynak) x),
                       '{}'::jsonb),
    'alt',    coalesce((select jsonb_object_agg(sinif, d) from (select sinif, jsonb_object_agg(alt, n) d from alt group by sinif) x),
                       '{}'::jsonb),
    'proxy',  jsonb_build_object(
                'cagri30', coalesce((select sum((v->>'cagri')::numeric) from px), 0),
                'cagri7',  coalesce((select sum((v->>'cagri')::numeric) from px, ayar a where (v->>'gun')::date > a.bugun - 7), 0),
                'bugun',   coalesce((select sum((v->>'cagri')::numeric) from px, ayar a where (v->>'gun')::date = a.bugun), 0),
                'saglayici', coalesce((select jsonb_object_agg(k, n) from (select v->>'saglayici' k, sum((v->>'cagri')::numeric) n
                                                                          from px group by 1) y), '{}'::jsonb))
  );
$$;
revoke all on function robot_hareket_sinif_ozet() from public, anon, authenticated;
grant execute on function robot_hareket_sinif_ozet() to service_role;

-- /robots/hareket.json: 0083 cevabı + "yazici": 4 + "sinif" (toplayıcı sürüm 4'e buradan geçer).
create or replace function robot_hareket_oku(n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, false, n) || jsonb_build_object('yazici', 4, 'sinif', robot_hareket_sinif_ozet());
$$;

-- /robots/hareket-tam.json: aynı ekle.
create or replace function robot_hareket_konusmali_oku(n integer default 500)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select robot_hareket_ozet_ic(null, true, n) || jsonb_build_object('yazici', 4, 'sinif', robot_hareket_sinif_ozet());
$$;

-- /<sahip>/hareket.json: yalnız yazıcı sürümü (müşteri portalında sınıf tablosu yok).
create or replace function robot_hareket_sahip_oku(p_sahip text, n integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select case when p_sahip = 'recla' or exists (select 1 from robot_hareket_musteri m where m.kod = p_sahip and m.portal)
              then robot_hareket_ozet_ic(p_sahip, true, n) || jsonb_build_object('yazici', 4) end;
$$;

revoke all on function robot_hareket_oku(integer) from public;
revoke all on function robot_hareket_konusmali_oku(integer) from public;
revoke all on function robot_hareket_sahip_oku(text, integer) from public;
grant execute on function robot_hareket_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_konusmali_oku(integer) to anon, authenticated, service_role;
grant execute on function robot_hareket_sahip_oku(text, integer) to anon, authenticated, service_role;

do $$ begin raise notice '0088 ✅ robot_hareket_sinif + yazıcı sürüm 4 + dal eşitleme + proxy sayacı'; end $$;
