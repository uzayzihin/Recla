-- Recla — leads dedupe yardımcı index'leri
--
-- Tam unique constraint koymuyoruz çünkü:
-- 1. business_name string'i çeşitli yazımlarda (Kıraathane Cafe vs
--    "Kıraathane Cafe Ltd.") aynı işletme olabilir, exact-match aşırı katı.
-- 2. phone/email NULL olabiliyor (manuel girilen lead'lerde).
-- 3. Kullanıcı "aynı işletmeyi farklı şubelerle ayır" demek isteyebilir.
--
-- Bunun yerine partial unique index ekleyip duplicate insert'lere
-- veritabanı seviyesinde uyarı oluştururuz. application-level dedupe
-- (frontend manuel add'de confirm prompt) yeterli; bu index sadece
-- accidentle birden fazla concurrent insert'in çakışmasını önler.

-- (owner_id, lower(phone)) — phone NOT NULL ise unique. Aynı kullanıcı
-- aynı telefonu iki kez ekleyemez. Concurrent insert'te ikinci fails.
create unique index if not exists leads_owner_phone_uniq
  on public.leads (owner_id, lower(phone))
  where phone is not null and phone <> '';

-- (owner_id, lower(email)) — email NOT NULL ise unique.
create unique index if not exists leads_owner_email_uniq
  on public.leads (owner_id, lower(email))
  where email is not null and email <> '';

-- (owner_id, place_id) zaten upsert için kullanılıyor; başka migration'da
-- tanımlanmadıysa explicit constraint olarak ekleyelim.
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.leads'::regclass
      and conname = 'leads_owner_place_uniq'
  ) then
    alter table public.leads
      add constraint leads_owner_place_uniq unique (owner_id, place_id);
  end if;
exception when others then null;
end $$;
