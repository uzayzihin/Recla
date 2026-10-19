-- m3 outreach · yerel bellek (canlı (07) (03) 00-ALTYAZI-yerel.vtt:118-121 "agent memory … a small database").
-- İş ortağının SUNUCUSUNDA SQLite; yol M3_VERI_DIZINI ortam değişkeninden (sabit yol 0, DKS §DP3c).
-- Kişi verisi en az (DKS §CC2): ad/soyad sütunu açık ama boş kalır (§CD4); e-posta yalnız kurumsal kutu (§CC1).

CREATE TABLE IF NOT EXISTS lead (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,          -- kurumsal kutu (info@ …); kapi.py süzer
  first_name    TEXT NOT NULL DEFAULT '',      -- §CD4: boş
  last_name     TEXT NOT NULL DEFAULT '',      -- §CD4: boş
  position      TEXT NOT NULL DEFAULT '',      -- ünvan (§CC1)
  company_name  TEXT NOT NULL,
  website_domain TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',      -- yalnız işletmenin yayımladığı iş telefonu (§CK3); bildirim içindir ((03) vtt:442)
  kaynak        TEXT NOT NULL DEFAULT '',      -- CSV dosya adı · satır
  eklendi       TEXT NOT NULL,
  durum         TEXT NOT NULL DEFAULT 'bekliyor'   -- bekliyor · dizide · cevapladi · otomatik_cevap · bitti_cevapsiz · durduruldu
);

CREATE TABLE IF NOT EXISTS temas (
  id         INTEGER PRIMARY KEY,
  lead_id    INTEGER NOT NULL REFERENCES lead(id),
  adim       TEXT NOT NULL CHECK (adim IN ('pitch','fu1','fu2','fu3')),
  planlanan  TEXT NOT NULL,                    -- ISO zaman (iş ortağının saat dilimi)
  gonderildi TEXT,                             -- pasifte hep NULL
  thread_id  TEXT,
  message_id TEXT,
  UNIQUE (lead_id, adim)
);

CREATE TABLE IF NOT EXISTS cevap (
  id        INTEGER PRIMARY KEY,
  lead_id   INTEGER NOT NULL REFERENCES lead(id),
  goruldu   TEXT NOT NULL,
  tur       TEXT NOT NULL CHECK (tur IN ('cevap','otomatik')),
  dal       TEXT NOT NULL DEFAULT ''           -- A062 dalı (engaged · soft · not_now · not_interested); insan/AI sınıflar, nabız yazmaz
);

CREATE TABLE IF NOT EXISTS bildirim (
  id       INTEGER PRIMARY KEY,
  lead_id  INTEGER NOT NULL REFERENCES lead(id),
  sebep    TEXT NOT NULL CHECK (sebep IN ('cevap_geldi','cevapsiz_ara')),
  olustu   TEXT NOT NULL,
  gonderildi TEXT                              -- pasifte hep NULL (giden kutusu)
);

CREATE TABLE IF NOT EXISTS olay (
  id    INTEGER PRIMARY KEY,
  zaman TEXT NOT NULL,
  tur   TEXT NOT NULL,
  ayrinti TEXT NOT NULL DEFAULT ''
);
