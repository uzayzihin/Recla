-- ============================================================================
-- 0114 · İçerik motoru dökümü: "Harcama ve yapılan işler" (uzayzihin/recla-bilinc#262)
-- ============================================================================
-- The Reader, 19 Kas 2026, birebir: «harcadiklarini ve yapilan isleri recla.app/app icersinde de gormeli sadece gidip instagramdan
-- gormesinler recla.app/app icerisinde de True Power cabasi olmali». Ders: a0GjG6td AGE-OCR:7568 "Log everything - every action auditable".
--
-- icerik_dokum(): oturumdaki kullanıcının KENDİ işletmesinin dökümü (0111 icerik_kapisi). Başka işletmenin satırı hiç okunmaz.
--  · Sohbet ve eylem: engine_runs (engine='icerik'); bugün / son 7 gün / bu ay. Gün sınırı 0111 tavanlarıyla aynı: date_trunc('day', now()).
--    Süre: işçinin ölçtüğü output.sure_ms; yoksa basladi_at → bitti_at; ikisi de yoksa "ölçülmedi" sayılır (tahmin yok).
--  · Günlük pay: bugün açılan sohbet ve eylem / işletme payı. Pay sayıları 0111 icerik_sohbet_gonder ve icerik_eylem_iste'deki
--    sabitlerle aynıdır (0111 değişmez; sınama sina-0111/senaryo-0114.sql payın 0111 tavanıyla aynı yerde dolduğunu denetler).
--  · Videolar: işçinin anlık görüntüsü (icerik_durum.durum.kuyruk ve paylasilanlar). Ret ve atlama tarihi kayıtta yok: dönem sayısı null.
--  · Higgsfield kredisi: anlık görüntüdeki harcama özeti (işçi işletmenin kendi defterinden yazar; yalnız sayı, tarih, tür, durum).
--  · Olay izi: events, bu işletme, icerik.* ve motor.* (nabız hariç), son 50; ayrıntıda yalnız bilinen alanlar.
-- Yalnız yeni fonksiyon: tablo, kısıt ve 0111 fonksiyonu değişmez. Yeniden koşulabilir.
-- ============================================================================

-- Anlık görüntüdeki ISO tarih metnini güvenle okur (biçim dışı değer null olur; döküm düşmez).
create or replace function icerik_dokum_tarih(p text) returns timestamptz
language plpgsql stable
set search_path = public, pg_catalog
as $$
begin
  if p is null or p !~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}' then return null; end if;
  return p::timestamptz;
exception when others then return null;
end $$;

create or replace function icerik_dokum() returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_catalog
as $$
declare
  v_owner    uuid := icerik_kapisi();
  v_bugun    timestamptz := date_trunc('day', now());
  v_hafta    timestamptz := date_trunc('day', now()) - interval '6 days';
  v_ay       timestamptz := date_trunc('month', now());
  v_yonetici boolean := icerik_yonetici_isletmesi_mi(v_owner);
  v_durum    jsonb; v_guncel timestamptz;
  v_kuyruk   jsonb; v_donem jsonb := '{}'::jsonb; v_video jsonb := '{}'::jsonb;
  v_ad text; v_bas timestamptz; v_isler jsonb; v_araclar jsonb; v_vd jsonb;
  v_anlik jsonb; v_paylasilan jsonb; v_olaylar jsonb; v_harcama jsonb; v_pay jsonb;
begin
  select d.durum, d.guncellendi_at into v_durum, v_guncel from icerik_durum d where d.owner_id = v_owner;
  v_kuyruk := case when jsonb_typeof(v_durum->'kuyruk') = 'array' then v_durum->'kuyruk' else '[]'::jsonb end;

  for v_ad, v_bas in select x.ad, x.bas from (values ('bugun', v_bugun), ('hafta', v_hafta), ('ay', v_ay)) x(ad, bas) loop
    -- sohbet ve eylem
    with r as (
      select e.subject_type tur, e.status,
             coalesce(nullif(e.input->>'arac', ''), substring(e.step from '^icerik\.eylem\.(.+)$'), '?') arac,
             case when jsonb_typeof(e.output->'sure_ms') = 'number' and (e.output->>'sure_ms')::numeric >= 0 then (e.output->>'sure_ms')::numeric
                  when e.basladi_at is not null and e.bitti_at is not null and e.bitti_at >= e.basladi_at
                    then round(extract(epoch from e.bitti_at - e.basladi_at) * 1000) end sure_ms
        from engine_runs e
       where e.engine = 'icerik' and e.owner_id = v_owner and e.created_at >= v_bas)
    select jsonb_build_object(
             'sohbet', jsonb_build_object(
                'istek',     count(*) filter (where tur = 'icerik_sohbet'),
                'basarili',  count(*) filter (where tur = 'icerik_sohbet' and status = 'passed'),
                'basarisiz', count(*) filter (where tur = 'icerik_sohbet' and status = 'failed'),
                'suruyor',   count(*) filter (where tur = 'icerik_sohbet' and status in ('open','calisiyor')),
                'sure_ms',   coalesce(sum(sure_ms) filter (where tur = 'icerik_sohbet' and status in ('passed','failed')), 0),
                'sure_olculen',    count(sure_ms) filter (where tur = 'icerik_sohbet' and status in ('passed','failed')),
                'sure_olculmeyen', count(*) filter (where tur = 'icerik_sohbet' and status in ('passed','failed') and sure_ms is null)),
             'eylem', jsonb_build_object(
                'istek',     count(*) filter (where tur = 'icerik_eylem'),
                'basarili',  count(*) filter (where tur = 'icerik_eylem' and status = 'passed'),
                'basarisiz', count(*) filter (where tur = 'icerik_eylem' and status = 'failed'),
                'suruyor',   count(*) filter (where tur = 'icerik_eylem' and status in ('open','calisiyor'))))
      into v_isler from r;
    with r as (
      select coalesce(nullif(e.input->>'arac', ''), substring(e.step from '^icerik\.eylem\.(.+)$'), '?') arac, e.status
        from engine_runs e
       where e.engine = 'icerik' and e.owner_id = v_owner and e.subject_type = 'icerik_eylem' and e.created_at >= v_bas)
    select coalesce(jsonb_agg(jsonb_build_object('arac', x.arac, 'istek', x.n, 'basarili', x.p, 'basarisiz', x.f) order by x.n desc, x.arac), '[]'::jsonb)
      into v_araclar
      from (select arac, count(*) n, count(*) filter (where status = 'passed') p, count(*) filter (where status = 'failed') f
              from r group by arac) x;
    v_isler := jsonb_set(v_isler, '{eylem,araclar}', v_araclar);

    -- videolar (anlık görüntüdeki tarihlerden; ret ve atlama tarihi kayıtta yok)
    select jsonb_build_object(
             'istenen',     count(*) filter (where icerik_dokum_tarih(o->>'olusturma') >= v_bas),
             'uretilen',    count(*) filter (where icerik_dokum_tarih(o#>>'{uretim,bitis}') >= v_bas and (o->'uretim'->'hata') is null),
             'onaylanan',   count(*) filter (where icerik_dokum_tarih(o->>'onay_zamani') >= v_bas),
             'paylasilan',  count(*) filter (where icerik_dokum_tarih(o->>'paylasim_zamani') >= v_bas),
             'reddedilen',  null)
      into v_vd from jsonb_array_elements(v_kuyruk) o;

    v_donem := v_donem || jsonb_build_object(v_ad, v_isler || jsonb_build_object('video', case when v_durum is null then null else v_vd end));
  end loop;

  -- videoların şimdiki hâli
  if v_durum is not null then
    select jsonb_build_object(
             'toplam',            count(*),
             'uretimde',          count(*) filter (where o->>'durum' in ('uretiliyor','kesinlesiyor','sinirsiz_bekliyor')),
             'onay_bekleyen',     count(*) filter (where o->>'durum' in ('onay_bekliyor','revize','bicim_degisti','saat_kaldirildi')),
             'onaylanan_bekleyen',count(*) filter (where o->>'durum' in ('onaylandi','zamanlandi','kismen')),
             'paylasilan',        count(*) filter (where o->>'durum' = 'paylasildi'),
             'reddedilen',        count(*) filter (where o->>'durum' = 'reddedildi'),
             'atlanan',           count(*) filter (where o->>'durum' = 'atlandi'),
             'sorunlu',           count(*) filter (where o->>'durum' in ('uretim_hatasi','uretim_belirsiz')))
      into v_anlik from jsonb_array_elements(v_kuyruk) o;
    select coalesce(jsonb_agg(x.p order by x.z desc nulls last), '[]'::jsonb) into v_paylasilan
      from (select jsonb_build_object('hesap', left(p->>'hesap', 80), 'tarz', left(p->>'tarz', 80), 'zaman', p->>'zaman',
                     'yerler', case when jsonb_typeof(p->'yerler') = 'array' then p->'yerler' else '[]'::jsonb end,
                     'instagram', (p->'sonuc'->'instagram') is not null and jsonb_typeof(p->'sonuc'->'instagram') = 'object',
                     'facebook',  (p->'sonuc'->'facebook') is not null and jsonb_typeof(p->'sonuc'->'facebook') = 'object',
                     'adres', null) p,
                   icerik_dokum_tarih(p->>'zaman') z
              from jsonb_array_elements(case when jsonb_typeof(v_durum->'paylasilanlar') = 'array' then v_durum->'paylasilanlar' else '[]'::jsonb end) p
             order by icerik_dokum_tarih(p->>'zaman') desc nulls last
             limit 10) x;
    v_video := jsonb_build_object('anlik', v_anlik, 'son_paylasilanlar', v_paylasilan);
    -- Higgsfield: işçinin yazdığı özet; yalnız bilinen alanlar geçer
    if jsonb_typeof(v_durum->'harcama') = 'object' then
      select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into v_harcama
        from jsonb_each(v_durum->'harcama') x(k, v)
       where k in ('kaynak','gun','gercek','deneme','pay_bugun','tavan','son_isler');
    end if;
  end if;

  -- günlük pay (0111 ile aynı sabitler ve aynı gün sınırı)
  v_pay := jsonb_build_object(
    'sohbet', jsonb_build_object('kullanilan', (v_donem->'bugun'->'sohbet'->>'istek')::int, 'pay', case when v_yonetici then 200 else 50 end),
    'eylem',  jsonb_build_object('kullanilan', (v_donem->'bugun'->'eylem'->>'istek')::int,  'pay', case when v_yonetici then 500 else 125 end),
    'kredi',  case when v_harcama is null then null
                   else jsonb_build_object('kullanilan', v_harcama->'pay_bugun', 'pay', v_harcama->'tavan'->'gun', 'gun', v_harcama->'gun') end,
    'ortak_havuz', not v_yonetici);

  -- olay izi: nabız hariç son 50; ayrıntıda yalnız bilinen alanlar, serbest metin kısaltılır
  select coalesce(jsonb_agg(x.o order by x.z desc, x.i desc), '[]'::jsonb) into v_olaylar
    from (select ev.id i, ev.created_at z,
                 jsonb_build_object('zaman', ev.created_at, 'tur', ev.type, 'seviye', ev.severity,
                   'ayrinti', (select coalesce(jsonb_object_agg(k, case when jsonb_typeof(v) = 'string' then to_jsonb(left(v#>>'{}', 200)) else v end), '{}'::jsonb)
                                 from jsonb_each(case when jsonb_typeof(ev.payload) = 'object' then ev.payload else '{}'::jsonb end) y(k, v)
                                where k in ('arac','durum','adim','dur','neden','tur','motor','acik','bitis'))) o
            from events ev
           where ev.owner_id = v_owner and (ev.type like 'icerik.%' or ev.type like 'motor.%') and ev.type <> 'icerik.nabiz'
           order by ev.created_at desc, ev.id desc
           limit 50) x;

  return jsonb_build_object(
    'olcum', now(),
    'gun_basi', v_bugun,
    'donem', v_donem,
    'pay', v_pay,
    'video', case when v_durum is null then null else v_video end,
    'kredi', v_harcama,
    'durum_zamani', v_guncel,
    'olaylar', v_olaylar);
end $$;

revoke all on function icerik_dokum_tarih(text) from public, anon, authenticated;
revoke all on function icerik_dokum()            from public, anon;
grant execute on function icerik_dokum()         to authenticated;
