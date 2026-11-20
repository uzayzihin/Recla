# orkestra-uzak · kurulum (recla-bilinc#606)

Uzak orkestra paneli: `recla.app/app/recla` → `orkestra-uzak` Edge Function → Mac ajanı (`uzak-ajan/ajan.py`).
Bu dosyada sır DEĞERİ yoktur; yalnız adlar ve yerler.

## 1 · Google hesabı (The Reader'ın elinde · ZORUNLU)

Panelin tek kapısı `yusuf@recla.app` Google hesabıdır. Bu hesap ele geçerse panel de geçer. Bu yüzden:

- Google Workspace Yönetici Konsolu → Güvenlik → Kimlik doğrulama → **2 Adımlı Doğrulama**: `recla.app` alanında
  **zorunlu** (enforcement açık), yeni kayıt süresi en kısa.
- `yusuf@recla.app` için **geçiş anahtarı (passkey) ya da donanım güvenlik anahtarı**; SMS/sesli kod kapalı
  (Yöntemler: "Yalnız güvenlik anahtarı" ya da "Geçiş anahtarı + güvenlik anahtarı").
- Kurtarma telefonu/e-postası gözden geçirilsin; yönetici hesabı için Gelişmiş Koruma Programı önerilir.

Sunucu bunu ölçemez; ölçtüğü: Google kimliği (sub, hd, email_verified), kullanici_id, amr `oauth` ve giriş yaşı.

## 2 · Edge Function sırları (Supabase → Project Settings → Edge Functions → Secrets)

| Ad | Ne |
|---|---|
| `ORKESTRA_KIRACILAR` | JSON dizi: `[{ kiraci, owner_id, eposta, hd, sub, kullanici_id, ajan_anahtar_env?, imza_anahtar_env? }]` · `kullanici_id` zorunlu |
| `ORKESTRA_IZINLI_SUB` | virgüllü Google `sub` listesi |
| `ORKESTRA_AJAN_ANAHTARI` | ≥ 32 karakter rastgele (ajanın Bearer anahtarı) |
| `ORKESTRA_IMZA_ANAHTARI` | ≥ 32 karakter rastgele, ajan anahtarından **farklı** (komut HMAC imzası, yetkisiz kaynak özeti) |
| `ORKESTRA_OTURUM_SAAT` | isteğe bağlı; varsayılan 3, en çok 12 |
| `ORKESTRA_KOKENLER` | isteğe bağlı; varsayılan `https://recla.app` |

Anahtar üretimi (çıktı yalnız sır kasasına ve ajan.env'e gider, sohbete/kayda yazılmaz):
`python3 -c "import secrets; print(secrets.token_urlsafe(48))"` (iki kez, iki ayrı değer).

Dağıtım: `supabase functions deploy orkestra-uzak --no-verify-jwt` (ajan anahtarı JWT değil; tarayıcı jetonunu işlev
`auth.getUser` ile kendisi doğrular).

## 3 · Göç

`supabase/migrations/0117_orkestra_uzak.sql` (TASLAK): tablolar + `orkestra_komut_ekle` (atomik hız sınırı) +
`orkestra_yetkisiz_sayac` / `orkestra_yetkisiz_kaydet` (yetkisiz satır tavanı). Uygulama tek işlemde:
`begin; \i 0117_orkestra_uzak.sql; commit;` · Son blok `has_table_privilege` ile anon/authenticated yetkisi kalmışsa düşer.

## 4 · Mac ajanı anahtarı

`~/.config/recla-orkestra/ajan.env` (izin `600`):

```
ORKESTRA_AJAN_ANAHTARI=<sunucudaki ORKESTRA_AJAN_ANAHTARI>
ORKESTRA_IMZA_ANAHTARI=<sunucudaki ORKESTRA_IMZA_ANAHTARI>
ORKESTRA_OWNER_ID=<kiracının owners.id>
```

Sınama: `python3 -I sinama_ajan.py` · tek tur: `/usr/bin/python3 ajan.py --bir-tur`.
Sürekli koşu: `app.recla.orkestra-uzak-ajan.plist.ornek` → `~/Library/LaunchAgents/` ve
`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/app.recla.orkestra-uzak-ajan.plist`.

## 5 · Tarayıcı tarafı

- `/app/recla` supabase-js'i yalnız depodan yükler: `assets/vendor/supabase-js-2.117.1.min.js` (kaynak ve sha256
  dosya başında; npm imzası doğrulandı), SRI'lı. CSP `script-src 'self'`; satır içi betik yok (`assets/app-recla.js`).
- Sürüm yükseltme: npm tarball'ını indir, `dist.integrity` ve registry imzasını doğrula, `dist/umd/supabase.js`'i
  başlıkla yeni adla koy, sayfadaki `integrity` değerini güncelle; `node --test kapi.test.ts` başlık sha256'sını ve
  SRI'yı sınar.
- Adım yükseltme: `yeni`, `ust`, `yorum`, `devam` son 10 dk içinde Google girişi ister (sunucu amr `oauth` zaman
  damgasını ölçer); sayfa «Yeniden doğrula» düğmesi gösterir. Google `prompt=login` değerini tanımadığından istek
  `prompt=select_account` ile gider; asıl güvence sunucudaki giriş yaşı denetimi ve §1'deki 2 adımlı doğrulamadır.
