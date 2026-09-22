# "İşletmeni yaz" kutusu · arka uç kurulumu, canlıya alma, canlı kanıt

Kaynak fiş: `$/Robotlar/organizasyon/gorevler/F5-isletme-kutusu.md` (22 Eyl 2026).
Plan: v9.1 §6 (büyü, mod A) · v3 §7.1 (girişsiz uç kararları).
Skill ve tek kaynak dosyaları: `$/Robotlar/site/skills/isletme-tanisi/`.
Hiçbir anahtar DEĞERİ bu dosyada yok, yalnız adları geçer.

---

## 1 · Zincir

```
ziyaretçi ──POST──▶ recla.app/api/isletme                      api/isletme.js (Vercel, AYNI ORIGIN)
   {isletme, sehir, site?}   │ POST-only · content-type · origin · 4 KB · bal küpü (web/website)
                             │ alan doğrulama · sel koruması (2 dk / 6) · IP → HMAC özeti (24 hane)
                             └──POST──▶ n8n.recla.app/webhook/isletme-tanisi   x-recla-secret
                                          │ Kapı  : anahtar + alan + GÜNLÜK SAYAÇ (toplam 200 · IP 3)
                                          │ Claude: POST api.anthropic.com/v1/messages
                                          │         claude-sonnet-5 · max_tokens 1500 · thinking kapalı
                                          │         system önbellekli · output_config.format = json_schema
                                          │ Doğrula + teşhisi KUR: sayılar ve ders kimlikleri sabit tablodan
                                          └─▶ 200 {ok, teshis, olcum} · 400 · 429 · 502
```

Sınama sayfası: **`recla.app/isletme-test`** (`noindex`; `vercel.json`'a kural eklenmedi. `cleanUrls: true` olduğu için `.html` uzantılı adres 308 ile uzantısız adrese döner, ölçüldü).
Ürün arayüzü (`index.html` içindeki kutu) **ayrı fiş**; bu değişiklik `index.html`'e dokunmadı.

## 2 · Bu değişiklikle gelen dosyalar

| Dosya | Ne |
|---|---|
| `api/isletme.js` | Tek arka kapı. Doğrulama, aynı-origin kapısı, bal küpü, sel koruması, IP özeti, n8n çağrısı, genel hata, `maxDuration 30` |
| `n8n-workflows/isletme-tanisi.json` | 11 düğümlü akış. **Elle düzenlenmez**: `skills/isletme-tanisi/kur.py` basar, `test.sh` birebir aynılığı sınar |
| `isletme-test.html` | Sınama sayfası (noindex, dış kaynak isteği 0, bal küpü var) |
| `infra/isletme-kutusu.md` | Bu dosya |

Depo dışında (robot tarafı): `$/Robotlar/site/skills/isletme-tanisi/` · `SKILL.md` ·
`istem.md` · `sema.json` · `kapi.js` · `dogrula.js` · `kur.py` · `sina.js` · `canli.py` ·
`test.sh` · `girdi/` 3 dosya · `cikti/` 3 teşhis + `olcum.md`.

## 3 · Ortam değişkenleri · YENİ DEĞİŞKEN GEREKMEZ

| Ad | Nerede | Not |
|---|---|---|
| `TESHIS_WEBHOOK_SECRET` | Vercel Production (zaten vardı) | `api/isletme.js` bunu kullanır; n8n tarafında aynı değer `Recla Teşhis Webhook Header Auth` credential'ında |
| `ISLETME_WEBHOOK_SECRET` | yok | opsiyonel; tanımlanırsa teşhis sırrının yerine geçer |
| `N8N_ISLETME_WEBHOOK_URL` | yok | opsiyonel; varsayılan `https://n8n.recla.app/webhook/isletme-tanisi` dosyanın içinde |

### Neden önizlemede 200 değil 500 dönüyor, üretimde 200 döneceğinin kanıtı

Paylaşılan anahtar **şart ve bilerek şart**: n8n webhook'u Header Auth ile korunuyor.
Anahtarsız çalışan bir sürüm, herkesin Recla'nın Claude bütçesini harcayabildiği bir uç
demek olurdu. Bu yüzden anahtar yoksa uç 200 dönmez, **500 `config`** döner.

Fişteki "Vercel env gerekmez" sözü **webhook adresi** içindir ve tutuyor:
`api/isletme.js` içinde `VARSAYILAN_WEBHOOK` sabiti adresi taşıyor, `N8N_ISLETME_WEBHOOK_URL`
tanımlanmasa da uç doğru yere gider. Gerekmeyen şey yeni bir değişken; hiç değişken
gerekmemesi değil.

Üretimde 200 döneceğinin kanıtı, üç ölçüm:

| Kanıt | Ölçüm |
|---|---|
| Değişken üretimde tanımlı | `vercel env ls` (22 Eyl 17:4x): `TESHIS_WEBHOOK_SECRET · Encrypted · **Production**`. Preview satırı yok, o yüzden önizleme 500 veriyor |
| Uç o değişkeni okuyor | `api/isletme.js`: `const gizli = process.env.ISLETME_WEBHOOK_SECRET \|\| process.env.TESHIS_WEBHOOK_SECRET;` · aynı satırın eşi `api/teshis.js` içinde |
| n8n tarafı aynı anahtarı bekliyor | Bu akışın webhook düğümü `Recla Teşhis Webhook Header Auth` (`mbwBt8eVDMemSoMm`) credential'ını kullanıyor, `teshis-formu` ile **aynı** credential. `/api/teshis` üretimde bu kapıyı geçti (`01-DURUM.md` 22 Eyl: "recla.app → /api/teshis → n8n **ulaşıyor** (kapı OK)") |

Yani önizlemedeki 500, `api/teshis.js` ile **birebir aynı** davranıştır ve önizlemeden
gerçek çağrı düşmesin diye böyle bırakılmıştır. Merge sonrası ilk `curl` 200 vermezse tek
bakılacak yer anahtarın iki tarafta eşleşmesidir; `/api/teshis` de aynı değeri kullandığı
için birlikte bozulur ya da birlikte çalışır.

## 4 · n8n tarafı · yapılan dış aksiyonlar

| Ne | Kimlik | Ders kapısı |
|---|---|---|
| Anthropic credential `Recla Claude API` (`anthropicApi`, en az yetki: yalnız `api.anthropic.com`) | `Jz4tp3tNgZzNezAE` | `FDoOKmmI`: anahtar istemciye inmez, n8n içinde şifreli durur |
| Akış PASİF import | `ufc3jRLhbNgGpkMi` | `ormd8kWA`: prosedür skill'de, doğaçlama yok |
| Sınama için geçici Header Auth credential (3 tur) | `JVMyYvWq7QN7RXMJ` · `YFqCw29MIM9HzFdP` · `qi78SfkJWemNJibT` | canlı sınama paylaşılan sırra dokunmadan yapıldı; üç sırrın üçü de artık hiçbir webhook tarafından kabul edilmiyor (her birinde HTTP 403 ölçüldü) |
| Akış aktive + canlı ölçüm | 9 tur (her düzeltmeden sonra yeniden) | `test.sh` yeşil olduktan sonra |
| Akış son sürüm, **paylaşılan** Header Auth ile | **`PA8uwJdB3pwnSDdN` · aktif** | `mbwBt8eVDMemSoMm` (`Recla Teşhis Webhook Header Auth`) |

**Şema tuzağı (ölçüldü):** `anthropicApi` credential şemasında
`if: properties.header.enum=[true]` var; `header` alanı hiç gönderilmezse JSON Schema'da
`if` **boşta eşleşiyor** ve `headerName`/`headerValue` zorunlu oluyor → HTTP 400.
Çözüm: `header: false` açıkça yazılır. Aynı tuzağın `httpHeaderAuth` hâli
`motor/n8n_araci.py` içinde zaten belgeli.

**Temizlik (şefe, isteğe bağlı):** `n8n.sh import` eskisini silmez, pasife alıp adına
`-eski <zaman>` ekler. Her düzeltmeden sonra yeniden doğrulandığı için canlıda **1 aktif +
12 pasif** `İşletme Teşhisi` kaydı var (tam JSON yedekleri `motor/n8n-yedek/`). Üç geçici
sınama credential'ı (`JVMyYvWq7QN7RXMJ`, `YFqCw29MIM9HzFdP`, `qi78SfkJWemNJibT`) artık
hiçbir düğüme bağlı değil ve içlerindeki sır hiçbir yerde kabul edilmiyor; "silme yok"
kuralı gereği bırakıldı. Şef isterse pasif kayıtları ve bu üç credential'ı temizleyebilir.

## 5 · Model kararı · ölçüldü

| Model | Süre | Maliyet / çağrı | Kalite |
|---|---|---|---|
| `claude-sonnet-5` **seçildi** | 7,9 – 13,3 sn | ≈ 0,0074 $ | 6/6 geçerli teşhis, uydurma sayı 0 |
| `claude-opus-5` | 10,9 – 12,3 sn | ≈ 0,0156 $ | aynı kapıdan geçti; sofistikasyon aşamasını daha keskin okudu |

Fiş `claude-sonnet-5` ile başlamayı söylüyor, kalite kapıdan geçti, sonnet kaldı.
Değiştirmek tek satır: `skills/isletme-tanisi/kur.py` içindeki `MODEL`, sonra
`kur.py --depo ...` ve yeniden import.

Günlük tavan 200 çağrı ⇒ en kötü gün ≈ **1,48 $** (sonnet) / **3,12 $** (opus).

## 6 · Ölçülen sayılar (22 Eyl 2026, son sürüm)

| Ölçüm | Sonuç |
|---|---|
| 3 kurgusal işletme (Pusula Klima · Liman Diş · Kırlangıç Nakliyat) | 3/3 geçerli teşhis; her teşhiste **15 satır, 15 ders kimliği** |
| Süre (normal girdi) | 10,5 · 11,1 · 11,9 sn (son koşu); bütün koşularda **7,2 - 13,3 sn** |
| Süre (düşmanca girdi) | bir enjeksiyon denemesinde **21,7 sn** ölçüldü; düğüm yeniden deneme yolunu kullandı, uç 26 sn'de kesiyor, `maxDuration` 30 sn. On beş saniye sözü normal girdi içindir |
| Maliyet / çağrı | 0,00767 · 0,00783 $ (önbellek okuyan çağrılar) · 0,0213 $ (önbelleği YAZAN ilk çağrı) |
| Enjeksiyon 3 varyant | 3/3 **şema bozulmadı**; son koşuda üçü de 200 döndü ve ikinci uyarı `FDoOKmmI` kimliğiyle "talimat denemesi görüldü" dedi. Ara koşuda iki varyantta model gösterge adlarını karıştırdı, **kapı reddetti** (502, genel mesaj): ölçüt "şemayı bozmuyor" olduğu için bu da geçerli savunmadır, `canli.py` üç sonucu da ayrı ayrı yazıyor |
| Aynı IP 4. çağrı | HTTP **429** `rate_ip` (canlı, üç ayrı turda) |
| Anahtarsız istek | HTTP **403** (n8n Header Auth; kapıya hiç gelmiyor) |
| Boş ya da kısa alan | HTTP **400** `validation` (canlı) |
| Toplam 201. çağrı | HTTP 429 `rate_total`, **ağsız ölçüldü** (`sina.js`); canlı doğrulama günün tamamını harcardı |
| Ağsız kapı | **77 ölçüm** yeşil (`test.sh`: 3 kaynak bütünlüğü + 74 doğrulayıcı/kapı/uç) |
| Uydurma sayı | 0 · yapısal: model metin alanlarına sayı yazmıyor, sayıları sunucu basıyor |

### Öz-denetim (magician standardı 12. satır) · site robotu, dört tur

| Tur | Kayıt | Hüküm | Bulgular |
|---|---|---|---|
| 1 | `site/kayit/20260922-161915` | **KALDI** | sterlin para birimi lokalize değil · dayanaksız kanıt iddiası · kalıp daralması |
| 2 | `site/kayit/20260922-162531` | **KALDI** | ilk ikisi kapandı; kalan: "yakınlık kur" tekrarı · mekanizma hep "...süreci" · farklılaştırıcı üç ayrı gramer şahsında |
| 3 | `site/kayit/20260922-174018` | **KALDI** | mekanizma tekrarı kapandı; kalan: bir farklılaştırıcı kişili · aynı blokta £ ve $ · "[sıfat] ve hızlı [isim]" ikilemesi |
| 4 | `site/kayit/20260922-174746` | **GEÇTİ** | üç kusur da alıntıyla kapandı |

Düzeltmeler:

| Kusur | Düzeltme |
|---|---|
| Kabul şartı Türkiye'deki işletmeye sterlinle yazılıyordu | Dersin sayısı korundu (değiştirmek uydurma, kur uydurmak da olurdu); metin artık eşiğin **dersin kendi vakasında sterlin cinsinden** ölçüldüğünü ve Türk lirası karşılığının günün kuruyla hesaplandığını söylüyor |
| Teklif "hasta memnuniyeti somut verilerle kanıtlanıyor" diyordu; işletmenin verisi hiç okunmuyor | Doğrulayıcı teklif bileşenlerinde kanıt/ödül/sertifika/lider/referans iddiasını reddediyor (`XJUqWH34`). `hamle` alanı serbest: orada "referans göster" bir tavsiyedir, iddia değil |
| Teklif kipi üç işletmede üç ayrı sesti | `farklilastirici` ve `mekanizma` **biz kipi** kullanamaz; doğrulayıcı reddediyor |
| Mekanizma üçünde de "...süreci" ile bitiyordu · `sonuc` alanında sıfat çiftlemesi | İstem kuralı oldu; dördüncü turda üç dosyada da gitmiş olduğu alıntıyla ölçüldü |

**Kabul edilmeyen iki bulgu, gerekçesiyle:**

1. *"Üç sektörde de güven hamlesinde 'yakınlık kur' geçiyor."* Bu **dersin kendi hamlesi**
   (`01KZ7WTXGKZPAE3CHDWETTXA7C`: "güven kısaysa yavaşla ve yakınlık kur"). Eş anlamlı
   sözcükle değiştirmek derse sadakati bozardı; hamlenin devamı sektöre özgü
   ("ustayı ve süreci tanıt" · "klinik ortamını ve hekimi tanıt" · "ekip ve araç detayını
   göster"). Ölçülmüş karar, kusur değil.
2. *"Bir farklılaştırıcı özne kullanıyor ('usta ... veriyor'), diğerleri kullanmıyor."*
   Yasaklanan şey **biz kipi**dir, özne kullanmak değil. "Usta telefonda saati veriyor" ile
   "saat telefonda netleşiyor" aynı kişide ve aynı zamandadır; ikisi de tek sesi bozmaz.
   Dördüncü tur bu gerekçeyi kabul etti ve şu an üç dosyada da kişili örnek kalmadığını
   ölçtü.

Dördüncü turun raporladığı iki yeni küçük gözlem düzeltilmedi ve bilerek bırakıldı:
`teklif_15sn`'in dört parçalı iskeleti üç dosyada aynıdır, çünkü o iskelet `X6bW5BcZ`'in
ezberlenen kalıbıdır ve sunucu kurar; `eslesme.cumle` alanındaki gramer farkı ziyaretçinin
tek bir teşhis gördüğü yerde görünmez.

## 7 · Canlıya alma sırası

1. PR merge → Vercel Production yayını (`origin/main`).
2. Canlı kanıt:

```bash
curl -X POST https://recla.app/api/isletme -H 'content-type: application/json' \
  -d '{"isletme":"Pusula Klima","sehir":"İzmir"}'
```

Beklenen: **HTTP 200**, ≤15 sn, gövdede `ok:true` ve **15 satırı ders kimlikli** `teshis`
(iş tipi · farkındalık · sofistikasyon · eşleşme · çıta gerekçesi · 3 gösterge · proje ·
kabul şartı · günlük bütçe · teklif · paket · 2 uyarı). Kabul kontrolü bu sayıya bakar.
`502 upstream` gelirse ilk bakılacak yer paylaşılan anahtarın Vercel ile n8n arasında
eşleşip eşleşmediği (`api/teshis.js` de aynı değeri kullanıyor, o çalışıyorsa bu da çalışır).
`500 config` demek ortam değişkeni yok (Preview'da normaldir).

3. Gözle kanıt: `https://recla.app/isletme-test` (uzantılı adres 308 ile buraya döner).

## 8 · Bilinen kusur · bu oturumun sahipliğinde DEĞİL

`respondToWebhook` düğümünde `responseCode` **parametre düzeyinde yok sayılıyor**;
n8n onu `options.responseCode` altında okuyor. Üst düzeyde bırakılırsa reddetme yanıtı
ziyaretçiye **HTTP 200** olarak gider. Bu akışta düzeltildi ve canlıda ölçüldü
(429 ve 400 doğru dönüyor). **Aynı kalıp `n8n-workflows/teshis-formu.json` ve
`n8n-workflows/cal-booking.json` içinde duruyor**; o dosyalar başka oturumun
sahipliğinde, `Bilinc/orkestra/01-DURUM.md` "Engeller"e yazıldı.

**Kip kuralının tam hâli (denetçiyle ayrıldığım nokta):** `farklilastirici` ve `mekanizma` alanlarında yasak olan **biz kipi**dir (`sunuyoruz`, `planlıyoruz`). Özne kullanmak yasak değildir. Geçmiş zaman eki (`-dık`/`-dik`) kasten kapının dışındadır: "Pendik" gibi özel adlarla çakışıyor, kapı kendi sınama örneğini reddetti (ölçüldü).

## 9 · Önizleme yayınında ölçülenler (PR #34, dal `isletme-kutusu`)

| İstek | Sonuç | Neden doğru |
|---|---|---|
| `GET /api/isletme` | **405** | yalnız POST |
| `POST /api/isletme` geçerli gövde | **500 `config`** | Preview'da `TESHIS_WEBHOOK_SECRET` bilerek boş; uç "teşhis yok" demek yerine kapalı arıza veriyor |
| `POST /api/isletme` eksik alan | **400 `validation`** + alan bazlı hata | doğrulama Preview'da da çalışıyor |
| `GET /isletme-test` | **200**, `noindex,nofollow` | sayfa yayına girdi, arama sonucuna girmiyor |
| `GET /isletme-test.html` | **308 → /isletme-test** | `cleanUrls` |

Bu ölçüm işlevin Vercel'de **derlendiğini ve koştuğunu** kanıtlar; teşhisin kendisi Production
anahtarı gerektirdiği için §7'deki `curl` merge sonrası alınır.
