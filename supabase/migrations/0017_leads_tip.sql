-- Recla — leads.reader_claud_tip + tip_at
--
-- Lead detail açıldığında Reader Claud tek cümle tavsiye verir
-- (örnek: "Bu lead websitesini yenilemiyor 3+ yıl, ucuz yenileme
-- teklif et"). Tek cümle, yumuşak, somut.
--
-- Cache: backend endpoint /lead-tip/:id ilk çağrıda Haiku call ile
-- üretir + bu kolonlara yazar. Sonraki açılışlar cache'den okur.
-- Kullanıcı lead'i güncelliyorsa (status/notes değişimi) tip_at >
-- updated_at-30s ise eski sayılır, regenerate edilir.

alter table leads
  add column if not exists reader_claud_tip text,
  add column if not exists reader_claud_tip_at timestamptz;
