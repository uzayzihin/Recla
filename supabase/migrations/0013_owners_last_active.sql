-- Recla — owners.last_active_at
--
-- Kullanıcı ne zaman son chat/aksiyon yaptı izleme. Reports + admin sheet
-- "30 gün hareketsiz" filtresine girer. Auth.users.last_sign_in_at
-- yetersiz çünkü kullanıcı giriş yapıp sekmeyi kapatabilir; gerçek aksiyon
-- timestamp'ı lazım.
--
-- Backend her /chat ve /onboard çağrısında bunu touch eder
-- (claude-proxy index.ts'te owner lookup sonrası).

alter table owners
  add column if not exists last_active_at timestamptz default now();

create index if not exists owners_last_active_idx
  on owners (last_active_at desc);
