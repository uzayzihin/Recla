-- Recla — leads phone/email unique constraint'i kaldır
--
-- Sebep (2026-06-04 audit + 2026-06-03 Reader Claud test'inde tespit):
-- Google Places aynı işletmenin farklı şubelerine **aynı telefonu**
-- döndürebilir (merkez ofis numarası). Mevcut unique index ikinci
-- insert'te violation veriyor → recla_search_leads fail.
--
-- (owner_id, place_id) constraint zaten tutarlı (0012'de eklenmiş).
-- Phone/email duplicate'i normal — application-level dedupe yeter.
--
-- 0001'deki leads_owner_phone_unique + 0012'deki leads_owner_phone_uniq +
-- leads_owner_email_uniq → hepsini kaldır.

drop index if exists public.leads_owner_phone_unique;
drop index if exists public.leads_owner_phone_uniq;
drop index if exists public.leads_owner_email_uniq;

-- Sadece (owner_id, place_id) kalır — Google Places source-of-truth.
-- Manuel girilen lead'lerde place_id NULL olabilir, partial index olmadığı
-- için duplicate phone NULL place_id ile insert edilebilir → uygulama
-- tarafında dedupe (Settings → Müşteriler → manuel ekleme confirm dialog).

-- Note: (owner_id, place_id) zaten 0012'de unique constraint olarak var.
