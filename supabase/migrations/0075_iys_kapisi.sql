-- ============================================================================
-- 0075 — İYS KAPISI: onay gelmeden tek ileti çıkmaz (owner başına)
-- ============================================================================
-- KARAR DEĞİŞİKLİĞİ (20 Ağustos 2026). 0073 şunu kaydetmişti:
--   "İYS'yi atla, yapmayacağız şimdi, ceza gelince öderim."
-- Bu karar GERİ ALINDI. Yeni durum:
--   PCS Yazılım / marka "Recla" / İYS başvuru no QL5UJ7B8 → ONAY BEKLİYOR.
--   Kullanıcının kuralı: "onay gelene kadar HİÇBİR gönderim yok — email de WA da."
--
-- 0073'ün muafiyet alanları SİLİNMEDİ (kapı silinmez ilkesi). Ama artık
-- muafiyet TEK BAŞINA yetmiyor: gönderim için `iys_status = 'approved'` şart.
-- Muafiyet yolu ileride tekrar açılırsa bilinçli bir migration gerekir —
-- sessizce geri gelemez.
--
-- ⚠️ KİLİT OWNER BAŞINA, GLOBAL DEĞİL. Recla çok kiracılı: bir kiracının
-- İYS onayı diğerini kapsamaz. Her owner kendi satırından geçer.
-- ============================================================================

-- ── 1 · İYS durumu ───────────────────────────────────────────────────────────
-- none     : başvuru yok (varsayılan — gönderim KAPALI)
-- pending  : başvuruldu, onay bekleniyor (gönderim KAPALI)
-- approved : onaylı (gönderim açık — kodda tek geçerli değer)
alter table owner_compliance
  add column if not exists iys_status     text not null default 'none',
  add column if not exists iys_basvuru_no text,
  add column if not exists iys_basvuru_at timestamptz,
  add column if not exists iys_onay_at    timestamptz;

do $$ begin
  alter table owner_compliance
    add constraint owner_compliance_iys_status_chk
    check (iys_status in ('none','pending','approved'));
exception when duplicate_object then null; end $$;

comment on column owner_compliance.iys_status is
  'Gönderim kapısı. Yalnız ''approved'' iletiye izin verir; kontrol claude-proxy '
  'içinde iysKapisi() ile YAPILIR — prompta değil koda gömülü (ikna edilemez).';

-- Onay damgası tutarlılığı: approved ise onay tarihi zorunlu.
do $$ begin
  alter table owner_compliance
    add constraint owner_compliance_iys_onay_pair
    check (iys_status <> 'approved' or iys_onay_at is not null);
exception when duplicate_object then null; end $$;

-- ── 2 · Owner #1 (Recla / PCS Yazılım) yasal kimliği + başvuru durumu ────────
-- Değerler işletme sahibinin 20 Ağu 2026 tarihli bildirimi.
-- ⚠️ Bu satır YALNIZ bu owner içindir. Başka kiracı girdiğinde KENDİ değerleri
-- yazılır; imza bloğu her zaman ilgili owner'ın satırından basılır.
insert into owner_compliance (
  owner_id, legal_name, mersis_no, address, contact_phone,
  iys_status, iys_basvuru_no, iys_basvuru_at, unsub_base_url
)
select
  o.id,
  'PCS Yazılım Organizasyon Limited Şirketi',
  '0723082209700001',
  'Halkalı Merkez Mah. Halkalı Cad. No: 281/24 İç Kapı No: 53, Küçükçekmece / İstanbul',
  '0535 207 26 06',
  'pending',
  'QL5UJ7B8',
  now(),
  'https://recla.app/ret.html'
from owners o
where o.business_name = 'Recla'
on conflict (owner_id) do update set
  legal_name     = excluded.legal_name,
  mersis_no      = excluded.mersis_no,
  address        = excluded.address,
  contact_phone  = excluded.contact_phone,
  iys_status     = case
                     -- Zaten onaylıysa geri alma; değilse pending'e çek.
                     when owner_compliance.iys_status = 'approved' then 'approved'
                     else 'pending'
                   end,
  iys_basvuru_no = excluded.iys_basvuru_no,
  iys_basvuru_at = coalesce(owner_compliance.iys_basvuru_at, excluded.iys_basvuru_at),
  unsub_base_url = coalesce(owner_compliance.unsub_base_url, excluded.unsub_base_url),
  updated_at     = now();

-- ── 3 · Kapının okunabilir hâli (denetim/panel için) ─────────────────────────
create or replace function iys_gonderime_hazir(p_owner uuid)
returns table (hazir boolean, sebep text)
language sql stable security definer set search_path = public as $$
  select
    (c.iys_status = 'approved'
      and coalesce(nullif(trim(c.legal_name), ''), null) is not null
      and coalesce(nullif(trim(c.mersis_no), ''), null) is not null
      and coalesce(nullif(trim(c.address), ''), null) is not null
      and coalesce(nullif(trim(c.contact_phone), ''), null) is not null) as hazir,
    case
      when c.owner_id is null then 'uyum kaydı yok'
      when c.iys_status <> 'approved' then 'İYS durumu: ' || c.iys_status || ' — onay bekleniyor'
      when coalesce(trim(c.legal_name), '') = '' then 'ticaret unvanı boş (m.8/2)'
      when coalesce(trim(c.mersis_no), '') = '' then 'MERSİS no boş (m.8/2)'
      when coalesce(trim(c.address), '') = '' then 'adres boş (m.8/2)'
      when coalesce(trim(c.contact_phone), '') = '' then 'telefon boş (m.8/2)'
      else 'hazır'
    end as sebep
  from (select p_owner as owner_id) k
  left join owner_compliance c on c.owner_id = k.owner_id;
$$;

comment on function iys_gonderime_hazir is
  'Owner gönderime hazır mı? Hem İYS onayı hem m.8/2 kimlik alanları dolu olmalı. '
  'Edge function aynı kontrolü kod içinde yapar; bu fonksiyon panel/denetim içindir.';
