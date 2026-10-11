-- ============================================================================
-- P4-07 · teşhis paneli için EK şema (yalnız ekler; P4-06 taslağının üstüne) · TASLAK, göç DEĞİL
-- ============================================================================
-- Ders (fabrika satırları): A180 kategori + seans şablonu CRUD, kapasite + varsayılan açıklama, canlı kapasite
-- rozeti, takvim görünümü, çakışma tespitli tekrarlayan seans · A184 base_price'tan fiyat sütunu · A185 gelir /
-- bekleyen / aktif seans kartları · A354/A355 kanban paneli → CRM aşaması (S3 huni iskeleti §2b durum dizisi:
-- talep → arandı → randevu → görüşme → teklif → ödeme → onboarding → kurulum).
-- Silme yok (BbuLZKd8 ASR:4 "avoid removing any columns"); canlıya 0; ekran /app DIŞINDA (p/teshis-panel).
-- ============================================================================

create table if not exists public.teshis_kategorileri (
  id          uuid primary key default gen_random_uuid(),
  ad          text not null unique check (length(btrim(ad)) between 1 and 60),
  sira        int  not null default 0,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.teshis_seans_turleri add column if not exists kategori_id uuid references public.teshis_kategorileri (id);
alter table public.teshis_seans_turleri add column if not exists varsayilan_kapasite int not null default 1 check (varsayilan_kapasite between 1 and 20);
alter table public.teshis_seans_turleri add column if not exists varsayilan_aciklama text;
alter table public.teshis_seans_turleri add column if not exists taban_fiyat_try numeric(10,2) not null default 0 check (taban_fiyat_try >= 0);

alter table public.teshis_randevulari add column if not exists crm_asama text not null default 'randevu'
  check (crm_asama in ('talep','arandi','randevu','gorusme','teklif','odeme','onboarding','kurulum'));

-- Tekrarlayan yuva (A180): haftalık tekrar; çakışan (aynı zaman aralığı, iptal değil) yuva YARATILMAZ, sayısı döner.
create or replace function public.slot_tekrarla(p_seans uuid, p_ilk timestamptz, p_hafta int, p_kapasite int default null,
                                                p_konum text default 'cevrimici')
returns table (olusan int, cakisan int)
language plpgsql security definer set search_path = public, pg_catalog as $$
declare s public.teshis_seans_turleri%rowtype; i int; bas timestamptz; bit_ timestamptz; o int := 0; c int := 0;
begin
  if not public.pcs_yonetici_mi() and auth.uid() is not null then
    raise exception 'P4-07: yalnız yönetici' using errcode = 'insufficient_privilege';
  end if;
  if p_hafta not between 1 and 26 then raise exception 'P4-07: hafta 1-26' using errcode = 'check_violation'; end if;
  select * into s from public.teshis_seans_turleri where id = p_seans;
  if not found then raise exception 'P4-07: seans türü yok' using errcode = 'no_data_found'; end if;
  for i in 0 .. p_hafta - 1 loop
    bas := p_ilk + make_interval(weeks => i); bit_ := bas + make_interval(mins => s.sure_dk);
    if exists (select 1 from public.teshis_slotlari x where not x.iptal and x.baslangic < bit_ and x.bitis > bas) then
      c := c + 1;
    else
      insert into public.teshis_slotlari (seans_turu_id, baslangic, bitis, konum, kapasite)
      values (p_seans, bas, bit_, p_konum, coalesce(p_kapasite, s.varsayilan_kapasite));
      o := o + 1;
    end if;
  end loop;
  return query select o, c;
end $$;
revoke all on function public.slot_tekrarla(uuid, timestamptz, int, int, text) from public, anon;
grant execute on function public.slot_tekrarla(uuid, timestamptz, int, int, text) to authenticated, service_role;

-- Genel bakış kartları (A185): yalnız yönetici; gelir = 'geldi' randevuların taban fiyatı (nakit değil, liste).
create or replace function public.panel_ozet()
returns table (liste_geliri_try numeric, bekleyen int, aktif_seans int, bu_hafta_randevu int)
language sql stable security definer set search_path = public, pg_catalog as $$
  select coalesce(sum(t.taban_fiyat_try) filter (where r.durum = 'geldi'), 0),
         count(*) filter (where r.durum = 'alindi')::int,
         (select count(*)::int from public.teshis_slotlari x where not x.iptal and x.baslangic > now()),
         count(*) filter (where r.durum = 'alindi' and s.baslangic < now() + interval '7 days')::int
    from public.teshis_randevulari r
    left join public.teshis_slotlari s on s.id = r.slot_id
    left join public.teshis_seans_turleri t on t.id = s.seans_turu_id
   where public.pcs_yonetici_mi() or auth.uid() is null
$$;
revoke all on function public.panel_ozet() from public, anon;
grant execute on function public.panel_ozet() to authenticated, service_role;

-- Herkese açık haftalık takvim (A188): yalnız gelecek, iptal olmayan yuva + kalan yer; kişisel veri yok.
-- Sahip yetkisiyle çalışır (security_invoker DEĞİL): anon tablolara erişmeden yalnız bu sütunları görür.
-- teshis_slot_doluluk (security_invoker) üstünden kurulursa anon RET alır (P4-07 sınama tur 1).
create or replace view public.teshis_acik_takvim as
  select s.id as slot_id, s.baslangic, s.bitis, s.konum,
         s.kapasite - (select count(*) from public.teshis_randevulari r where r.slot_id = s.id and r.durum = 'alindi')::int as kalan_yer,
         t.ad as seans_adi, t.sure_dk
    from public.teshis_slotlari s join public.teshis_seans_turleri t on t.id = s.seans_turu_id
   where not s.iptal and s.baslangic > now() and t.aktif;
grant select on public.teshis_acik_takvim to anon, authenticated;
