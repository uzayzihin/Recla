# GEO System Builder

Yapay zekâ cevaplarında **kim, neye göre, hangi sırayla öneriliyor** sorusunu sürekli soran ve cevabı işleyen ölçüm sistemi.
Mimari: `Bilinc/orkestra/plan-anlik/20260928-GEO-SYSTEM-BUILDER.md`.

| Dosya | İş |
|---|---|
| `sorular.json` | Recla'nın 12 hedef sorusu → `recla.app/cevap/…` sayfası |
| `tarayici/chatgpt-yakala.js` | (a)+(b) yerleşik tarayıcıda: soru → T1 T2 T3 aynı sohbette → kayıt sunucusuna gönder |
| `takip.mjs` | (b) takip soruları: v1 "neden" (T1-T3, hipotez) · ders planı L (20 şirket tablo) + S (listedekiler hariç 20 daha) · aynı-oturum sınaması |
| `elle-kayit.mjs` | Google AI Modu takip kolu: kullanıcının kendi tarayıcısında elle koşu → şablon + doğrulayıcı içe alma (robot Google'a istek atmaz) |
| `motor-kapisi.mjs` | engel (CAPTCHA · Cloudflare · doğrulama · kota) → motor durur · dakikada ≤ 6 · tek engel listesi |
| `kosu.mjs` | koşu defteri (`defter.json`): ajan her zincirden önce `izin` sorar; sayfa engeli `/engel` ile işler |
| `kayit-sunucusu.mjs` | 127.0.0.1 kayıt: sağlama, izinli yol, üzerine yazmama |
| `kriter.mjs` | (c) kriter çıkarımı (hipotez), seçim beyanı, kaynak türü, ad sırası |
| `dogrulayici.mjs` | (d) önce-sonra: kriteri yalnız ölçüm doğrular |
| `pr-fisi.mjs` | (e) değişiklik fişi (doğrulanmış) · deney fişi (hipotez) |
| `isle.mjs` | kayıt dizini → `sonuc.json` · `tablo.md` · `kriter-fisi.md` |

Sınırlar: bot doğrulaması aşılmaz · ücretli API yok · başsız claude yok · canlıya alma PR ile, birleştirme kullanıcıda.

```
node geo/system-builder/kayit-sunucusu.mjs <kayit-dizini> 8792      # koşu boyunca; bitince durdur
node geo/system-builder/kosu.mjs izin <kayit-dizini> chatgpt       # her sorudan önce: 0 İZİN · 3 DUR
node geo/system-builder/elle-kayit.mjs sablon <kayit-dizini> q05   # kullanıcıya: birebir istemli AI Modu şablonu
node geo/system-builder/elle-kayit.mjs ice <kayit-dizini> q05      # doldurulan kayıt → google-aimode/q05.json (engel → DUR)
node geo/system-builder/isle.mjs <kayit-dizini> --motor chatgpt
node geo/system-builder/isle.mjs <kayit-dizini> --motor google-aimode
node --test test/geo-system-builder.test.mjs
```
