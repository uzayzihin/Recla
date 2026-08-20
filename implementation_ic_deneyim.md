# implementation_ic_deneyim.md — recla.app ürün içi deneyim

> **Neden bu dosya var:** 19 Ağustos 2026'da kullanıcı sırayı düzeltti —
> *"önce recla.app'e giren adamı strategic-marketlemeliyiz, sonra dışarıyı."*
> `strategic-marketing` motorunun **§1 DAL 0**'ı aynı sonucu veriyor:
> kısıt pazarlama değil, **teslimat kırık** → *"daha çok lead zararı büyütür."*
>
> Kardeş dosya: `implementation_audit_tool.md` (recla_audit_site + kapı).

---

## 1. TEŞHİS — §0 taban metrikler `[KANIT]`

RLS bypass sorgusuyla (dashboard, postgres rolü) ölçüldü:

| owner | kayıt | sohbet | lead | giden mesaj | bağlı kanal |
|---|---|---|---|---|---|
| aa531e1f | 17 May | 0 | 0 | 0 | 1 |
| c26b44a5 | 17 May | 0 | 0 | 0 | 0 |
| 8dd40c16 | 1 Haz | 0 | 0 | 0 | 0 |
| adb79079 | 2 Haz | 5* | 0 | 0 | 1 |

\* o 5 mesaj 19 Ağu'da yapılan kapı testine ait. **Üç ayda dört kayıt, sıfır kullanım.**

Dört owner'ın da adı "Recla" — dış kullanıcı `[KANIT]` **sıfır**.
Belgelenmiş gerçek kullanıcı denemesi: **1** (PILOT_STATE:1072, 17 May,
geliştiricinin kendi telefonu; sonucu 3 bug, biri kritik "chat cevap vermedi").

### §1 dört dal

| Dal | Durum | Kanıt |
|---|---|---|
| **DAL 0 — kısıt** | ⛔ **Pazarlama DEĞİL — teslimat kırık** | aşağıdaki üç kırık |
| A — Erişim | `[ARAŞTIRILMADI]` | ziyaret sayısı ölçülmüyor, analytics yok |
| B — Teklif | `[ARAŞTIRILMADI]` | fiyat sayfası var (`#/pricing`), dönüşüm verisi yok |
| C — Kanal | `[ARAŞTIRILMADI]` | dış kullanıcı yok, kanal denenmemiş |
| D — Mesaj | ölçülemez | ürün açılmadığı için mesaja sıra gelmiyor |

**Tek cümlelik asıl problem:** *Ürün, giren kullanıcıya kendini göstermiyor ve
yazdığı ilk cümleyi sessizce yutuyor.*

---

## 2. ÜÇ KIRIK — bulundu, düzeltildi, canlıda doğrulandı

### Kırık 1 — giriş sonrası ekran açılmıyor (`ec41095`)
`rcBaslangicKarti()` kartı oturum hydrate olmadan basıyor; sonra
`if (zatenVar) return;` yüzünden bir daha çizmiyor. Kodu yazan sorunu sezmiş ve
`[800, 2000, 4000]` ms tazeleme koymuş — **ama o denemeler de aynı `return`'e
çarptığı için etkisiz.** Yarım kalmış düzeltme.

- **Kullanıcı ne yaşıyor:** giriş yapıyor, ekran hâlâ "Google ile devam et" ve
  "Girişten sonra bu ekran kendi işinle dolar" diyor. Ürün kendi vaadini
  yalanlıyor → §5'teki **üçüncü hata** (*metnin kendi hatalarıyla seviyeleri
  kazara düşürmek*), güven eşiği ilk 10 saniyede kırılıyor.
- **Düzeltme:** kart hangi giriş durumuyla basıldığını damgalıyor
  (`data-girisli`), durum değişince tazeleniyor; ayrıca `RECLA.live = true`
  anında bir kez çağrılıyor.
- **Canlı kanıt:** ekran artık *"ROBOT SEÇ · Hangi motorla çalışacağız?"*

### Kırık 2 — sohbet kutusu ölü (`975b4aa`)
`rcRobotaGonder()` `document.getElementById("chat")`'e yazıyor; `id="chat"`
HTML'de **sıfır kez** geçiyor → `Cannot read properties of null (appendChild)`.
Fonksiyon `async` olduğu için hata konsola bile düşmüyor. Aynı fonksiyon
**üç yerden** çağrılıyor: sohbet kutusu + iki hızlı-başlangıç butonu grubu.

- **Kullanıcı ne yaşıyor:** yazıyor → kutu temizleniyor → ekranda hiçbir şey →
  **sunucuya istek gitmiyor** → hata da görünmüyor. Sessiz ölüm.
- **Düzeltme:** çalışan akış motoru `window.__reclaSend` olarak açıldı; ölü
  fonksiyon ona delege ediyor (üç çağrı yeri birden düzeliyor).

### Kırık 3 — sohbet bütçesi sahte doluyor (`975b4aa` + `2d8443a`)
İki ayrı hata üst üste:
1. `usageWithCost`, Gemini turunun `cost_usd: 0` (Gemini Free) değerini spread
   sırası yüzünden **eziyor** ve yeniden hesaplıyordu.
2. Tarife tekti ve **Opus** (15/75), ama `isPremium` dört yerde `false` sabit →
   chat/draft/reply **hep Sonnet**. Sonnet turu Opus fiyatıyla → **~5 kat şişme.**

- **Kullanıcı ne yaşıyor:** ilk turda "Reader Claud bu sohbette geniş bir
  araştırma yaptı, yeni sohbet açalım" duvarı; tek CTA ekranı temizliyor.
- **Düzeltme:** sağlayıcı maliyeti bildirmişse korunuyor; tarife modele göre
  (`opus`/`sonnet`/`haiku`) seçiliyor.
- **Canlı kanıt:** tur maliyeti **$1.42 → $0.02967**, cap uyarısı **yok**,
  Gemini turu `$0` + `gemini-2.5-flash` damgalı.

### Uçtan uca canlı doğrulama (19 Ağu)
İki bağımsız mesaj gönderildi, ikisine de gerçek cevap geldi. Örnek:
> *"Merhaba — ben Reader Claud… Segment: toptan ayakkabı… **Google Places API
> key**'i kontrol et… İstersen bunu başlatayım mı?"*

**Ürün üç aydır ilk kez uçtan uca çalıştı.**

---

## 3. PLACES ENGELİ AŞILDI — zincir uçtan uca çalıştı `[KANIT]` (19 Ağu)

Recla'nın kendi tespiti (*"Places key 403 veriyor"*) doğruydu. Kullanıcı yeni
Google Cloud projesi (`weighty-wonder-506012-u8`, `yusuf@recla.app`) kurdu,
Places API (New) + fatura bağladı, yeni anahtarı **kendi terminalinde**
`supabase secrets set` ile koydu (anahtar hiçbir aşamada sohbete/komut
geçmişine girmedi), fonksiyon yeniden dağıtıldı.

**Canlı zincir — ilk kez baştan sona:**

1. `recla_search_leads` → **10 gerçek lead** (İstanbul toptan ayakkabı:
   Fatih, Küçükçekmece, Güngören)
2. `recla_audit_site` → 10 denetim:

| Durum | Sayı | Bulgu üretti mi |
|---|---|---|
| `ok` | 6 | 0–4 bulgu |
| `no_website` | 2 | 1 (site yok — kendisi bulgu) |
| `unreachable` | 1 | **0** ✓ |
| `unmeasurable` | 1 | **0** ✓ |

⭐ **Ölü sayfa koruması sahada doğrulandı:** ulaşılamayan ve ölçülemeyen
sitelerden tek bir iddia üretilmedi. Bir site dört testten temiz çıktı
(0 bulgu) — eleme kuralı da çalıştı.

3. `/draft` → NADİR AYAKKABICILIK için mesaj. **İki zorunlu alan yapı olarak
   tuttu:** önce güç, sonra TEK doğrulanabilir olgu (*"metin altı kez
   tekrarlanıyor"* — alıcı 10 saniyede sayar).

## 3b. ⚠️ AÇIK KALAN KALİTE SORUNU — gömülü güç zayıf `[KANIT]`

10 firmadan **yalnız 2'sinde** güç adayı bulundu, bulunanlar da jenerik:

> `Garanti :: "…Yeni Ürünler ÖNEMLİ BİLGİLER Garanti ve İade"`

Bu bir **menü listesi**, cümle değil — ve "garanti/iade koşulları var" her
e-ticaret sitesinde bulunur, ayırt edici bir koz değil. Model bununla zorlama
bir güç cümlesi kurdu (*"işinize verdiğiniz önemi gösteriyor"*).

**Kök sebep:** `findStrengths` kalıpları oto detay / çatı / yerel hizmet
sektöründen çıkarıldı (distribütörlük · N yıllık · tescilli marka · yetki
belgesi). Toptan ayakkabıda bu kalıplar yok. Nitekim bu sitede **gerçek bir
güç iddiası vardı ama yakalanmadı**: başlıktaki *"Türkiye'nin En Büyük Toptan
Terlik ve Ayakkabı Tedarikçisi"*.

**Karar bekliyor (kapsam):** güç kalıplarını sektör-bağımsız hale getirmek
2. tur işi mi, yoksa 50 mesajdan önce mi? Ölçüt: gömülü güç, cevap oranının
iki bileşeninden biri — zayıf güç, mesajı "sadece arıza sayan" tarafa iter
(RECLA-KABUL-TESTI madde 4).

---

## 4. HENÜZ DOKUNULMAYANLAR — teşhiste çıktı, sıraya girdi

Tek değişken kuralı gereği bu turda **yalnız ürünü açan üç kırık** düzeltildi.
Aşağıdakiler ölçülü, kanıtlı ve bekliyor:

| Bulgu | Kanıt | Neden şimdi değil |
|---|---|---|
| **5 adımlı zorunlu form sihirbazı hâlâ canlıda** — kod yorumu "Onboarding wizard removed" diyor (index.html:10930) ama `renderHome` gate'i (3584) her yeni kullanıcıda açıyor. Atla/geri yok, sayaç "1/4" derken kod 5 sayıyor, son adımdaki kanal toggle'ı sahte | teşhis raporu | Ürün açılmadan sihirbazı tartışmak erken; önce gerçek kullanıcı akışı ölçülmeli |
| Sohbet karşılaması ile sihirbaz **çarpışıyor** — "Selam, ben Recla" kartı basılıyor, saniyesinde form ezip gizliyor | index.html:11511 → 3584 | Aynı sebep |
| **İsim karmaşası:** "Reader Claud'a giriş" / "Selam — ben Recla" / "Reader Claud Satış Robotu" — tek üründe üç isim | index.html:11073, 11515, 2439 | §2 avatar çalışmasıyla birlikte ele alınmalı |
| **Ölü kod:** "İlk sistemi kur" pazar/niş kartı (8 örnek niş) birbirini dışlayan iki `if` yüzünden hiç render edilmiyor | teşhis raporu | Boş durum tasarımıyla birlikte |
| `chatSystem`in **~%60'ı n8n/Coolify/Sheets kurulum ders notu** (36.318/60.414 karakter) — işletme sahibini ilgilendirmiyor, her turda token yakıyor | ölçüldü | Prompt küçültme ayrı bir tur; maliyet artık tavanı patlatmıyor, aciliyeti düştü |
| Arayüzde teknik jargon: *"Opus 4.8 · Adaptive Thinking · Max Effort · Plan Mode…"* — `draftSystem` lead'lere "AI/otomasyon/platform deme" derken ürün kendi ekranında bunu yazıyor | index.html:2469 | Metin turu |
| Vaat–gerçek boşluğu: *"Üç adım. Fazlası yok"* ama ilk mesaja ~10-11 adım; ürünün kendi yardım metni *"gerçek satış ortalama 12 günde çıkar"* diyor | index.html:8275 | §5 eşik çalışmasıyla |
| iter-1'de araç çağrılırsa `done` gitmiyor | analiz 02 §2.3 | Ayrı düzeltme |

---

## 5. SIRA

```
0. Ürün açılsın            ✅ üç kırık düzeltildi, canlıda doğrulandı
   └─ Places API 403       ⛔ kullanıcı düzeltecek — lead arama buna bağlı
1. recla_audit_site + kapı ✅ canlıda, dört bypass testinden geçti
2. 50 mesaj → CEVAP ORANI  ← asıl ölçüm
3. Vaka çalışması
4. KPM mimarisi (analiz/08)
5. Ana sayfa (en son)
```

---

## 6. GÜÇ KALIPLARI v2 + HAVUZ (19 Ağu, kullanıcı onayıyla)

**Kabul kriteri (kullanıcının adıyla koyduğu):** NADİR'in *"Türkiye'nin En
Büyük Toptan Terlik ve Ayakkabı Tedarikçisi"* başlığı güç olarak yakalanacak.
→ ✅ **Yakalandı** (`Üstünlük iddiası @baslik`).

| Ölçüt | Önce | Sonra |
|---|---|---|
| Güç bulunan lead | 2/10 | **4/10** |
| `ok` durumundakilerde | 2/6 | **4/6** |
| Kabul testi | 29/29 | **33/33** |

Yapılan: sektör-bağımsız aileler · başlık/og:title/h1 taraması (ÖNCE gelir) ·
`STRENGTH_BLACKLIST` (garanti-iade, kargo, gizlilik…) · retestte çıkan
"%100 müşteri memnuniyeti → Ölçek" yanlış pozitifi düzeltildi.

**Havuz:** 106 lead (7 ilçe × toptan ayakkabı/imalatçı).

### ⛔ Gönderim engeli — e-posta yok

| Ne | Sayı |
|---|---|
| E-posta adresi olan lead | **5 / 106** |
| Telefon numarası olan | **93 / 106** |
| Bağlı kanal | email ✅ · WhatsApp ❌ · Instagram ❌ |

Places e-posta vermiyor; Hunter enrichment %40 buluyor (10'da 4). 60 siteli
lead'den ~24 e-posta çıkar → ilk 25'lik parti sınırda, 50 mesaj yetmez.
**93 telefon** ise hazır bekliyor ama WA kanalı kapalı.
Karar kullanıcıda: (A) Hunter'ı sürdür · (B) WhatsApp'ı aç · (C) ikisi birden.


---

## 7. DRAFT KALİTE KAPILARI — 20 Ağustos turu

Okuma turları sonucunda **on kapı** birikti. Hepsi aynı desende: kural prompta
YAZILIR ve koda GÖMÜLÜR; prompta yazılan ikna edilebilir, koda yazılan edilemez.

| # | Kapı | Neden (canlı vaka) |
|---|---|---|
| 1 | Yer tutucu | "Merhaba [Lead Adı]," kuyruğa girmişti |
| 2 | Uydurma sosyal kanıt | "73 müşterimize yardımcı olduk" — Recla'nın müşterisi yok |
| 3 | Lead rakamı sızması | O 73, lead'in kendi Google yorum sayısıydı |
| 4 | Olmayan kampanya | "indirimimiz olmasa da…" — olumsuzlayarak anmak da yasak |
| 5 | Teklif taahhüdü | "ilk ay kurulum ücretsiz" — teklif görüşmede verilir |
| 6 | Açılış (üç çapa) | ilk cümle bu mesajın sadece bu firmaya yazılabildiğini kanıtlar |
| 7 | Paragraf (2–4) | tek blok sıkışık, beş paragraf mektup |
| 8 | Tek gözlem | aynı bulgu iki paragrafta = baskı |
| 9 | **Tek bulgu** | farklı bulguların birikmesi de yasak — ikincisi görüşme cephanesi |
| 10 | Marka tekrarı | "Recla olarak … Recla ile" |

### ⚠️ REGEN TURLARI KAPILARIN BEDELİDİR — ama bir eşik var

Kullanıcı kararı (20 Ağu): *"25'lik partide bir kısmın elenip yeniden
üretilmesi normaldir."* Doğru. **Ama 20 Ağu akşamı ölçülen şey bundan fazlası:**

`Başaran Saraciye` draft'ı **üç ayrı denemede üç ayrı kapıya** takıldı —
sırasıyla tek-gözlem → açılış → (üçüncüde de üretilemedi). Model on kapıyı
aynı anda tutturamıyor.

**Bu bir sinyaldir, tesadüf değil.** İki okuması var:
1. Kapılar fazla sıkı ve birbirini kesiyor olabilir.
2. Kapı reddettiğinde model **öğrenmiyor** — lead sessizce atlanıyor,
   sebep `skipped`'e yazılıyor ama modele geri dönmüyor.

**Önerilen çözüm (kullanıcı onayı bekliyor):** draft döngüsüne **geri
bildirimli yeniden deneme** eklensin — kapı reddederse sebep modele verilip
bir kez daha yazdırılsın (en fazla 1–2 tur). Bu, "regen turu"nun elle değil
otomatik yapılmasıdır ve 25'lik partide elenme oranını düşürür.
Alternatif: kapıları önem sırasına koyup bir kısmını "uyarı" seviyesine
indirmek — ama bu, kuralların bağlayıcılığını zayıflatır.

### Teknik borç turu (aynı gün, onaylı)

`\b` taraması yapıldı. audit.js'teki `\b`'lerin çoğu HTML etiketi için
(ASCII, güvenli). **İki gerçek mayın** bulundu ve temizlendi:
- `BIZ_CERCEVESI` — "müşterimiz" ü ile başladığı için baştaki `\b` hiç
  oluşmuyordu; kalıp yalnız "sağladık" gibi ASCII fiiller sayesinde çalışıyor
  *görünüyordu*. Fiilsiz cümlede sızma kaçıyordu.
- `öncü(?:sü)?\b` — "öncü" ü ile bittiği için sondaki `\b` oluşmuyordu;
  "sektörün öncüsü" gibi güçlü bir üstünlük iddiası hiç yakalanmıyordu.

Ayrıca **Türkçe morfolojisi** düzeltildi: `BULGU_CEKIRDEK` kalıpları köke
indirgendi ("başlık" aranırken metinde "başlığınızı" vardı — k→ğ yumuşaması).

> ⭐ **Kalıcı kural:** Türkçe üründe `\b` mayındır. `uyum.js` başındaki
> `TR_ONCE` sabiti kullanılır. Bu oturumda **üç kez** aynı aileden bug çıktı.
