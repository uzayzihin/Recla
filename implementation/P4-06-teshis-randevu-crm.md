# Uygulama planı · P4-06 · Recla'nın kendi teşhis randevusu + CRM (arka uç)
Durum: TASLAK · yerel dal `robot/p4-06-booking-taslak` · canlıya/main'e 0. Kayıt: `Bilinc/orkestra/plan-anlik/20261011-FABRIKA-YURUTME/kosu/P4-06/`.
Ders A172 (ozE4xGWv ASR:2 · :12): uygulama planları `implementation/` klasöründe toplanır, ilerledikçe güncellenir. Kökteki eski `implementation_*.md` dosyalarına bu dalda dokunulmadı (taşıma ayrı iş, sahipleri başka).

## Sıra (A169: her adım için önce plan)
| # | Adım | Durum | Dosya |
|---|---|---|---|
| 1 | Bütün tablolar arayüzden önce (A176) | ✓ taslak | `supabase/taslak/p4-06_teshis_randevu_crm.sql` §1 |
| 2 | Roller: admin = pcs_yonetici_mi() (0098) · user = profiles (P3-09) · `benim_rolum()` (A174) | ✓ taslak | §2 |
| 3 | Randevu tek yazım yolu `randevu_al()` (kilit + kapasite + geçmiş yuva RET) | ✓ taslak | §3 |
| 4 | Admin CRUD RLS; kullanıcı yalnız kendi randevusu; silme yok (A169) | ✓ taslak | §4 |
| 5 | Profil resmi özel bucket + imzalı URL (A175) | ✓ taslak | §5 |
| 6 | Site görselleri public bucket, yalnız select (A178) | ✓ taslak | §6 |
| 7 | Takvim webhook (Cal.com) → `teshis_randevulari` kaynak 'cal' | ○ m1 a0 / A189 işi; bu tablo hedef | — |
| 8 | Ekranlar: giriş · admin · kullanıcı panosu · profil sayfası · "yetkisiz" sayfası | **kullanıcıya sorulacak** (/app tasarımı kullanıcının) | — |
| 9 | Göç olarak main'e | kullanıcı "evet" | — |

## Sınama
`supabase/taslak/p4-06_sinama.sql` · yerel PG16 (shim + origin/main d80dbc77 göçleri + P3-09 profiles.sql) · BEGIN…ROLLBACK · 19/19, kırmızı örnek dahil.
