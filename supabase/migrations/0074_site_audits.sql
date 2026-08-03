-- 0044_site_audits.sql — recla_audit_site denetim kayıtları.
--
-- Neden var: draftSystem çağrılmadan önce lead'in sitesi DENETLENMİŞ olmalı
-- (RECLA-KABUL-TESTI madde 1). Kapı koddadır: recla_send_batch ve /draft ucu
-- bu tabloda taze (AUDIT_MAX_AGE_DAYS) kayıt yoksa draft üretmez.
--
-- Statü sözlüğü — "ölçemedim" ile "arıza yok" AYRI ŞEYLERDİR:
--   ok           → sayfa okundu, findings/strengths dolu olabilir
--   no_website   → lead'in kayıtlı sitesi yok (bu kendisi bir bulgudur)
--   unreachable  → fetch başarısız (DNS/TLS/timeout) — site kusuru DEĞİL, ölçüm yok
--   http_error   → HTTP >= 400 (403/429/503 bot koruması olabilir) — ölçüm yok
--   parked       → park/satılık alan adı sayfası — ölçüm yok
--   unmeasurable → gövde metni eşiğin altında (JS-render şüphesi) — ölçüm yok
-- ok ve no_website dışındaki statülerde findings BOŞTUR ve mesaj üretilmez.

create table if not exists site_audits (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references owners (id) on delete cascade,
  lead_id      uuid not null references leads (id) on delete cascade,
  url          text,                            -- denetlenen (normalize) adres
  final_url    text,                            -- redirect sonrası varılan adres
  status       text not null check (status in
                 ('ok','no_website','unreachable','http_error','parked','unmeasurable')),
  http_status  int,
  findings     jsonb not null default '[]'::jsonb,  -- doğrulanabilir arızalar (kanıtlı)
  strengths    jsonb not null default '[]'::jsonb,  -- gömülü güç ADAYLARI (birebir alıntı)
  meta         jsonb not null default '{}'::jsonb,  -- title, h1, wa/ig/mailto sayıları vb.
  fetched_at   timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

-- Kapı sorgusu "en son durum" ister; tarihçe ikinci tur işi → tek satır / lead.
create unique index if not exists ux_site_audits_owner_lead
  on site_audits (owner_id, lead_id);

-- RLS — 0001_init.sql'deki generic owner-scoped kalıbın aynısı.
alter table site_audits enable row level security;

create policy site_audits_owner_all on site_audits
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());
