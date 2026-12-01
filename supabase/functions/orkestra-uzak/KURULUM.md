# orkestra-uzak · kurulum (recla-bilinc#606)

Uzak orkestra paneli: `recla.app/app/recla` → `orkestra-uzak` Edge Function → Mac ajanı (`uzak-ajan/ajan.py`).
Bu dosyada sır DEĞERİ yoktur; yalnız adlar ve yerler.

## Sıra (The Reader'ın Mac'inde, yukarıdan aşağı; her adım tek satır)

1. Google hesabını sertleştir (2 adımlı doğrulama zorunlu, passkey/güvenlik anahtarı; SMS kapalı): Yönetici Konsolu → Güvenlik → 2 Adımlı Doğrulama (ayrıntı §1).
2. Girişten sonra panele dönülsün: Supabase → Authentication → URL Configuration → Redirect URLs'e `https://recla.app/app/recla` ekle (ayrıntı §5).
3. Veritabanı göçünü uygula: `begin; \i supabase/migrations/0117_orkestra_uzak.sql; commit;` (ayrıntı §3).
4. Deno'yu kur ve bağımlılık kilidini üret (bir kez): `brew install deno` · `cd supabase/functions/orkestra-uzak && deno install --frozen=false --entrypoint index.ts` · üretilen `deno.lock`'u gözden geçirip depoya işle (ayrıntı §2b).
5. Sırları Supabase'e gir (adlar §2; değerleri sohbete yazma): Project Settings → Edge Functions → Secrets.
6. Fonksiyonu dağıt (TEK yol; kilit yoksa ya da uyuşmuyorsa kendisi durur): `supabase/functions/orkestra-uzak/dagit.sh`
7. Siteyi yayınla: `vercel --prod` (ya da deponun her zamanki Vercel yayın yolu).
8. Mac ajanını kur: `~/.config/recla-orkestra/ajan.env` (izin 600) yaz, sonra launchd ile sürekli koştur (ayrıntı §4).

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

Kiracılar arası aynı ajan ya da imza anahtarı (aynı değişken adı ya da aynı değer; bir kiracının ajan anahtarı başka
kiracının imza anahtarı da olamaz) varsa işlev açılmaz (açık hata, kapalı başarısız; hata metninde yalnız adlar).

Dağıtım yalnız `dagit.sh` ile (§2b); elle `supabase functions deploy` çalıştırılmaz (paketleyici `lock.frozen`'u yok sayabilir).
İşlev `--no-verify-jwt` ile açılır: ajan anahtarı JWT değil; tarayıcı jetonunu işlev `auth.getUser` ile kendisi doğrular.

## 2b · Bağımlılık kilidi (deno.lock · dağıtımdan ÖNCE, bir kez)

`index.ts` supabase-js'i esm.sh'ten değil npm kayıt defterinden alır: `deno.json` import haritası
`"@supabase/supabase-js": "npm:@supabase/supabase-js@2.117.1"` (istemcideki `assets/vendor` ile aynı sürüm) ve
`"lock": { "path": "./deno.lock", "frozen": true }`. Bu depoda `deno.lock` YOK (bu Mac'te Deno kurulu değildi; uydurma
kilit yazılmadı). Dondurulmuş kilit dosyası olmadan dağıtım bilerek düşer. Deno kurulumu (`brew install deno`; bu belge çalıştırmaz) sonrası:

```
cd supabase/functions/orkestra-uzak
deno install --frozen=false --entrypoint index.ts     # deno.lock'u üretir (npm integrity özetleriyle)
grep -n '"npm:@supabase/supabase-js@2.117.1"' deno.lock   # sürüm doğru mu
deno check index.ts
```

Üretilen `deno.lock` gözden geçirilip depoya işlenir; sonra `./dagit.sh`: kilit yoksa ya da `deno.json` sürümleriyle uyuşmuyorsa çıkış 1, varsa `deno cache --lock=deno.lock --frozen index.ts` ve ardından `supabase functions deploy orkestra-uzak --no-verify-jwt --workdir <depo kökü>` (kökü betik kendisi bulur). Sürüm yükseltmede deno.json, vendor dosyası ve
kilit birlikte değişir.

## 3 · Göç

`supabase/migrations/0117_orkestra_uzak.sql` (TASLAK): tablolar + `orkestra_komut_ekle` (atomik hız sınırı) +
`orkestra_yetkisiz_sayac` / `orkestra_yetkisiz_kaydet` (yetkisiz satır tavanı; dakika kovası, toplam 16 dilim) +
`orkestra_yetkisiz_sayac_temizle` (1 saatten eski kovalar; her dakikanın ilk yetkisiz isteğinde kendiliğinden koşar.
pg_cron varsa isteğe bağlı: `select cron.schedule('orkestra-sayac', '17 * * * *', 'select orkestra_yetkisiz_sayac_temizle()');`). Uygulama tek işlemde:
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

- `/app/recla` öteki `/app` sayfalarının oturumunu KULLANMAZ (onlarda `'unsafe-inline'` + esm.sh var): kendi Supabase
  istemcisi (`assets/app-recla-oturum.js`), kendi `storageKey`'i (`recla.orkestra.oturum.v1`), `sessionStorage` (sekme
  kapanınca biter) ve kendi Google girişi (PKCE). **Supabase → Authentication → URL Configuration → Redirect URLs**'e
  `https://recla.app/app/recla` eklenmeli; yoksa girişten sonra /app'e düşülür ve panel açılmaz (kapalı başarısız).
  Google'a `prompt=select_account` ve `max_age=0` gider (tanınmazsa zararsız); asıl güvence sunucunun amr zamanı.
- Taze giriş eşikleri (sunucu): bütün uçlar oturum yaşı ≤ 3 sa; `sohbet`/`baglilar` ≤ 30 dk; `yeni`/`ust`/`yorum`/
  `devam` ≤ 10 dk.
- `/app/recla` supabase-js'i yalnız depodan yükler: `assets/vendor/supabase-js-2.117.1.min.js` (kaynak ve sha256
  dosya başında; npm imzası doğrulandı), SRI'lı. CSP `script-src 'self'`; satır içi betik yok (`assets/app-recla-ana.js`).
- Sürüm yükseltme: npm tarball'ını indir, `dist.integrity` ve registry imzasını doğrula, `dist/umd/supabase.js`'i
  başlıkla yeni adla koy, sayfadaki `integrity` değerini güncelle; `node --test kapi.test.ts` başlık sha256'sını ve
  SRI'yı sınar.
- Adım yükseltme: `yeni`, `ust`, `yorum`, `devam` son 10 dk içinde Google girişi ister (sunucu amr `oauth` zaman
  damgasını ölçer); sayfa «Yeniden doğrula» düğmesi gösterir. Google `prompt=login` değerini tanımadığından istek
  `prompt=select_account` ile gider; asıl güvence sunucudaki giriş yaşı denetimi ve §1'deki 2 adımlı doğrulamadır.
