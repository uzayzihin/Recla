# Eski üreticiler · `tools/kur/_eski`

Koşturulmayan, silinmeyen üreticiler. Dosya bayt bayt taşındı (içerik değişmedi). `tools/kur/*` `.vercelignore`'da: bu klasör canlıya çıkmaz.

**Buradan basma.** Buradaki bir dosyanın çıktısı depodaki güncel dosyadan geridedir; koşturmak güncel dosyanın üstüne eski biçimi yazar.

| Dosya | Taşındığı gün | Neden |
|---|---|---|
| `kur_n8n.py` | 24 Eyl 2026 | `n8n-workflows/teshis-formu.json` üreticisi (22 Eyl, `$/Bilinc/recla/kur/`'den `af8f571` ile geldi). Depodaki dört sürümün (`77cd631` · `342be42` · `514793f` · `77a6d2c`) hiçbiri bu üreticinin çıktısı değil: ilk sürüm bile 14 düğüm + webhook Header Auth, üreticiyle ortak düğüm adı 3. Akış elle ilerliyor (açık PR #61 send-mail kimliğini ekliyor); üretici hiç ilerlemedi. Ölçüm (24 Eyl, depo dışı kopyada): depoda, `$/Robotlar`'da, `test/`'te ve `*.sh`'lerde çağıran 0; `Robotlar`'da 47 dosyada anılıyor (46 kayıt: `jsonl` · `patch` · `sha` · `md` · `txt`; 1 görev fişi `S15-uretici-repoya.md`), hiçbiri çalıştırılabilir betik değil. Dosya depoya girdiği günden (`af8f571`) beri 3. satırda `NameError: name 'os' is not defined` ile düşüyor, yazdığı dosya 0. `import os` eklenince 11 düğümlük ESKİ akışı yazıyor: webhook'ta `authentication: headerAuth` yok, send-mail düğümü credential'sız (`mail-outbound'a ver (/webhook/send-mail)`), Resend anahtarı `$env.RESEND_API_KEY`'den (bu n8n'de `$env` kapalı), not "Webhook dugumunde kimlik dogrulamasi YOK" diyor; güncel dosyanın 14 düğümünden 11'inin adı üreticide yok. Kapı: `test/kur-teshis-uretici.test.mjs` (`tools/kur` altındaki, `_eski` dahil, bu dosyayı yazan her üretici depo dışı kopyada koşar; yazdığı akışta webhook Header Auth yoksa test kırmızı). |
