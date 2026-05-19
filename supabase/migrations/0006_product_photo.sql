-- Recla — product photo upload at plan approval.
-- Owner uploads a single product image alongside autonomous setup so
-- Reader Claud can attach it to outbound email/IG drafts. Stored in the
-- public `product-photos` bucket under <owner_id>/<filename> so RLS keeps
-- writes scoped to the owner while reads stay public (fine — these are
-- promotional images the owner already publishes).

alter table owners
  add column if not exists product_photo_url text;

-- Public bucket; idempotent so re-running is safe.
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do nothing;

-- Public read: anyone with the URL can fetch (owner intentionally exposes).
drop policy if exists "product-photos public read" on storage.objects;
create policy "product-photos public read" on storage.objects
  for select using (bucket_id = 'product-photos');

-- Authenticated owner can upload only inside their own folder. The frontend
-- prefixes uploads with auth.uid()/ so the owner can never overwrite
-- another owner's photo.
drop policy if exists "product-photos owner upload" on storage.objects;
create policy "product-photos owner upload" on storage.objects
  for insert with check (
    bucket_id = 'product-photos'
    and auth.role() = 'authenticated'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "product-photos owner delete" on storage.objects;
create policy "product-photos owner delete" on storage.objects
  for delete using (
    bucket_id = 'product-photos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
