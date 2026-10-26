# Recla n8n workflows

Hetzner VPS üzerinde n8n self-host'a import edilecek workflow taslakları.

## Mimari prensipleri

1. **Edge Function'a yeni kod EKLENMEZ** — tüm yeni iş mantığı n8n workflow olarak yazılır
2. **API key'ler kullanıcı bazlı** — Recla'nın paylaşımlı key havuzu YOK
3. **owner.meta.api_keys** üzerinden okunur (Postgres JSONB):
   ```json
   {
     "google_places": "AIza...",
     "hunter": "...",
     "resend": "...",     // Resend Recla'nın paylaşımlı, kullanıcı bağlamasın
   }
   ```
4. **Recla kararı verir** — hangi country, hangi segment, hangi provider parametreleri tool çağrısı ile
5. **Yusuf identity 0 temas** — Recla'nın Google/Meta/vs hesabı yok, hepsi kullanıcının

## Workflow listesi

| Dosya | Trigger | İş |
|---|---|---|
| `m1-isletme-bulma.json` | Manuel (When clicking 'Execute workflow') · **n8n.recla.app'te PASİF içe aktarıldı (19 Eki, `lNyQ89Nmbx9Bo3O3`), etkin değil** | **m1 ders yolu (DKS §CD · §CF, 14 Eki):** AA Lean Mean Lead Finder (03) birebir: Edit Fields → Get Coordinates (Geocoding) → Get Places (Places API New, alan maskesi dersteki) → Split Out → Append row in sheet → Aggregate → Insert row (data table `leads`, NextPageToken) → If → Wait 5 sn → Get row(s) → Get Places1 (pageToken) → … → Update row(s) → If1 → Get row(s) in sheet → Aggregate2 → Edit Fields1 (numBusinesses) → If2 (> maxItems dur). Ders dışı ek: Edit Fields2/3 `site_yok` (§CK) · **R002 iş ortağı süzgeci**: Code düğümleri `İş ortağı süzgeci` (Edit Fields2 → Append row in sheet) ve `İş ortağı süzgeci1` (Edit Fields3 → Append row in sheet1); girdi Places işletme öğesi + Edit Fields `query` + ilk Get Places yanıtı, çıktı aynı işletme + `kcs_kredibilite` (rating ≥ 4.0) · `kcs_pazar` (ilk sayfa dolu ya da sonraki sayfa) · `kcs_marj` (sorgu ders listesinde; restoran/kafe hayır) · `kcs_adayi` · `kcs_neden` (değerler evet/hayır/bilinmiyor; kural SM hdeDjMxG ASR:120-122). İşletme atılmaz (§CK1). **§CC ile ilişkisi:** süzgeç kişi akışından ÖNCE ve yalnız işletme verisiyle koşar; beyaz liste yalnız işletme sütunlarını + kcs_* geçirir, kişi alanı gelse de Sheets'e yazılmaz (§CC1); kişi verisinin §CC5 süzgeci kişi akışlarında kalır. Sheets sütunları `sema/m1-isletme-sheets-sutun.json`. **Credential:** dosyada 6 düğümde yalnız ad başvurusu, değer 0 (Get Coordinates → `Google Maps API (key)` · Get Places/Get Places1 → `Google Places API (X-Goog-Api-Key)` · Append row in sheet/sheet1 + Get row(s) in sheet → `Google Sheets account`); içe aktarırken gövdeden çıkarılır, n8n'de bağlı credential 0. Bağlayan: kullanıcı kendi Google hesabıyla (Sheets OAuth = TEK PLAN m1 c1; Places/Geocoding anahtarı + kota = m1 c2). Ağsız sınama `test/m1-isletme-bulma.test.mjs` + `test/m1-uctan-uca.test.mjs` (A018 uçtan uca + R002, kırmızı örnekli). Etkinleştirme ve ilk canlı koşu kullanıcının 'evet'i |
| `lead-search.json` | Webhook POST `/webhook/lead-search` | Google Places (kullanıcı BYO key) → lead upsert |
| `m1-get-persons-v1.json` | Manuel + Schedule 07:00 · **kuru test ✓ · canlı koşu 0 · n8n'de PASİF (`ZuqFPy8pqNx99fX5`), etkin değil, credential yok** | m1 ders yolu (AA Lean Mean Lead Finder (04) "3. GET PERSONS V1"): Sheets işletme sekmesi ('Person Searched?' boş) → Limit → Loop (1) → AI Agent (Gemini 2.5 Flash Lite · Brave Search + SerpAPI araçları) → Switch → AI Agent2 → Code in JavaScript (ajan JSON'u + kisi.py önek bağlama onarımı) → **KVKK süzgeci (§CC5)** → kişi sekmesine yalnız şirket bilgisi + kurumsal kutu + ünvan (ad/sosyal sütunlar boş, DKS §CD4) → işaret + `kurumsal_eposta_yok` → Wait 17 sn. Gmail düğümleri kapalı (§CJ2 alıcı ölçülmedi). Sınama: `test/m1-kisi-akisi.test.mjs` |
| `m1-get-persons-hunter.json` | Manuel + Schedule 07:00 · **kuru test ✓ · canlı koşu 0 · n8n'de PASİF (`f8gclaugwL1540mG`), etkin değil, credential yok** | m1 ders yolu (04) "GET PERSONS - HUNTER": Sheets ('Hunter Search' + `site_yok` boş) → Limit → Loop (1) → Hunter Domain Search (executive+management, limit 5) → If emails > 0 → Split Out → **KVKK süzgeci (§CC5)** → Hunter sekmesine kurumsal kutu + ünvan → Aggregate → Wait 2 sn → 'Hunter Search' true; boşsa 'not found'. İşletme alanları Places API (New) adlarıyla (2-b sekmesi) |
| `enrich-lead.json` | Webhook `/webhook/enrich-lead` · **Header Auth `x-recla-enrich-key` + istek sınırı (0110), 26 Eki** | Hunter.io (kullanıcı BYO key) → e-postası boş lead'e **yalnız kurumsal rol kutusu** (KVKK; kişi adı/pozisyon yazılmaz), yalnız doğrulanmış (`valid`), kaynak URL'siyle. Kurallar claude-proxy ile aynı (`test/enrich-lead.test.mjs`) |
| `mail-outbound.json` | Webhook `/webhook/send-mail` | Resend API → batch mesaj gönder, suppression check · **P-TK5a:** `Kapi karari` 7. adım adres doğrulaması (`leads.raw` → `email_status` · `email_status_adres`, sözleşme §2): soğuk ileti yalnız `good` + aynı adres (adres kimlik gibi karşılaştırılır: Türkçe harf katlanmaz); `notice` (teşhis onayı) yalnız açık `bad`/`invalid` ile durur; diğer her `kind` soğuk |
| `mail-inbound.json` | Webhook `/webhook/resend-inbound` · **svix imza kapısı (mail-bounce'unkinin aynısı, Vault `resend_inbound_webhook_secret`), 26 Eki** | Resend inbound → parse → lead match → forward · **P-TK5a:** cevap metnindeki ret isteği ("Beni listenizden çıkarın" · "STOP" · "unsubscribe"; alıntı ve künye hariç) de RET dalına gider → `email_suppressions` (`source='reply-text'`) + `unsubscribed` + İYS kuyruğu · **PR #48 2. tur:** yalnız e-posta reddi + başka kanal ("Mail atmayın, telefonla arayın") → `ret_turu='kanal'`: e-posta bastırılır + İYS e-posta reddi, lead `replied` kalır, cevap `messages`'a yazılır |
| `mail-bounce.json` | Webhook POST `/webhook/resend-bounce` | **Teslim bekçisi (0077):** Resend'in olayları (panelde 19'u da seçili; teslim durumunu `sent` · `delivered` · `delivery_delayed` · `bounced` · `complained` · `failed` · `suppressed` belirler, `opened`/`clicked`/`received`/`scheduled` ve e-posta dışı olaylar yalnız kayda geçer) → svix imza kapısı (sır Supabase Vault'ta `resend_webhook_secret` ya da n8n Environment `RESEND_WEBHOOK_SECRET`) → `resend_olay_yaz()`: her olay `events`'e (`resend.*`, aynı `svix-id` ikinci satır yazmaz) · delivered → `messages.delivered_at` (status değişmez) · bounced/complained → `email_suppressions` upsert (`Permanent`→hard_bounce, `Transient`/`Undetermined`→soft_bounce_max, complaint) + olayın mesajı `bounced` (`provider_message_id`, yoksa adres). Postgres sorguları parametreli |
| `resend-bekci.json` | Schedule `0 */2 * * *` + `0 6 * * *` UTC | **Teslim bekçisi:** `resend_bekci_raporu()` → yalnız YENİ sorun varsa (bounce · şikâyet · bastırıldı · başarısız · gecikme · 30 dk'da teslim olayı yok · webhook kırık) `yusuf@recla.app`'e Resend ile uyarı; her sabah 09:00 TR özet. Aynı sorun ikinci kez yazılmaz; iz `events` `bekci.*`. **Tek kanal:** uyarı da Resend'den gider; Resend hesap düzeyinde düşerse bekçi haber veremez, tek işaret özetin gelmemesi (rapor §5 R1). Kaynak: `$/Bilinc/recla/kararlar-24eyl/TESLIM-BEKCISI.md` |
| `resend-geriye-donuk.json` | Schedule `15 * * * *` UTC (iş bitince boş geçer) | Tek iş: 22-23 Eyl'de Resend'in id döndürdüğü 10 bildirimin `GET /emails/{id}` → `last_event` → `events` `bekci.geriye_donuk`. Okuma yetkili anahtar ister (gönderim anahtarı 401); iş bitince pasife alınır |
| `cron-followup.json` | Schedule daily 06:00 UTC | Son temastan 3–14 gün geçmiş lead'lere otomatik takip draft (14. gün sonrası yok: ders JyW8M2wX Law 6) |
| `cron-retry.json` | Schedule daily 05:30 UTC | Queued mesajları yeniden dene (lead başına 1 · gönderen kutu/owner başına günde 30: ders B8AaLbl6) |
| `wa-outbound.json` | Webhook `/webhook/send-wa` | Baileys worker'a forward (kullanıcının kendi numarası) |
| `wa-inbound.json` | Webhook `/webhook/baileys-inbound` | WA cevap → messages insert · Header Auth credential'ı **yer tutucu** `recla-n8n-webhook-auth`, canlıda YOK (aşağıda "Kimliksiz webhook onarımı") |
| `ig-outbound.json` | Webhook `/webhook/send-ig` | Meta Graph API (kullanıcı IG token) → DM gönder |
| `ig-inbound.json` | Webhook POST + GET `/webhook/ig-inbound` | IG DM cevap → ret tespiti / messages insert · POST: Meta `X-Hub-Signature-256` imza kapısı (sır Vault'ta, `0079`) · GET: `hub.challenge` doğrulaması (jeton Vault'ta) |
| `channel-connect.json` | Webhook `/webhook/channel-connect` | Universal channel connect — type switch (gmail OAuth code exchange / resend key validate / IG Meta token validate / WA Baileys init), `channels` row upsert |
| `channel-disconnect.json` | Webhook `/webhook/channel-disconnect` | Universal channel disconnect — type switch (Gmail revoke / IG Meta revoke / WA Baileys logout best-effort), `channels` row DELETE |
| `_eski/wa-command-panel.json` | ~~Webhook `/webhook/wa-command`~~ **EMEKLİ (24 Eyl)** | WA komutlarını `supabase/functions/claude-proxy/index.ts` karşılıyor (panelin 3 işlevi + 11 komut, numara bağlama). Ölçüm (yalnız GET/okuma): canlı kopya aktif, yürütme 0, çağıran 0 · `owners.wa_phone`'u yazan kod yok (canlıda 0/4) · `wa-worker`'da `/send` yok · `$env` kapalı. Canlı kopya 25 Eyl 00:09 TR pasife alındı (kullanıcı "evet"; geri: `n8n.sh aktive 4d2093e1-1b82-422d-8b36-c205dc2ff9d2 --uygula`). Karar: `$/Bilinc/recla/kararlar-24eyl/WA-PANEL-KARAR.md` |
| `teshis-formu.json` | Webhook POST `/webhook/teshis-formu` | recla.app/teshis → `/api/teshis` (Vercel) → Recla owner altına lead (telefonla dedupe) + `iys_consents` (call opt_in; kutu işaretliyse email opt_in) + `events`; e-posta verildiyse `messages` (kind=notice, meta.html) → `send-mail`; operatöre Resend bildirimi (5 dk sayacı). Kaynak: `$/Bilinc/recla/KARAR-kurulum-form.md` §b3–b4 |
| `cal-booking.json` | Webhook POST `/webhook/cal-booking` (sorgu anahtarı YOK) | Cal.com rezervasyon olayı → **`X-Cal-Signature-256` = hex HMAC-SHA256(Secret, HAM gövde)**: n8n Crypto düğümü, credential "Recla Cal.com Webhook İmza 2" (12 Eki E6 canlıda; 26 Eki depoya + ham gövdeye alındı) → lead eşle (e-posta, sonra telefon; aynı `cal.uid` + tür ikinci kez yazılmaz) → status `booked`/`qualified` + `raw.cal_booking` + `events`. Eski `?k=` + `$env.CAL_WEBHOOK_SECRET` kaldırıldı (`$env` bu n8n'de kapalı) |

**Teşhis formu sırları:** `teshis-formu` webhook'u **Header Auth credential** ile korunur ("Recla Teşhis
Webhook Header Auth", başlık `x-recla-secret`, değeri Vercel `TESHIS_WEBHOOK_SECRET` ile aynı; host env
gerekmez). n8n Environment: `TESHIS_BILDIRIM_EMAIL` (opsiyonel; boşsa hello@recla.app). ~~`CAL_WEBHOOK_SECRET`~~ (26 Eki: kullanılmıyor; Cal.com imzası
Crypto credential'ında). `send-mail` iç çağrısı `https://n8n.recla.app/webhook/send-mail`. `mail-outbound.json`
artık `messages.meta.html` varsa HTML gövdeyi de gönderir (m.8/2 footer + ret bağlantısı HTML'e de basılır);
`meta.html` yoksa davranış eskisiyle birebir aynı.

**Resend webhook imza sırrı (mail-bounce):** imza (`svix-id` · `svix-timestamp` · `svix-signature`, HMAC-SHA256)
iki yoldan biriyle doğrulanır: (1) sır Supabase **Vault**'ta (`resend_webhook_secret`) → beklenen imzayı
`resend_imza_beklenen()` (0077) veritabanında hesaplar, sır n8n'e ve koşu kaydına hiç gelmez; (2) Vault'ta yoksa
n8n Environment `RESEND_WEBHOOK_SECRET` (bu n8n'de düğüm içinden `$env` KAPALI, 22 Eyl ölçüldü). İkisi de yoksa kapı
500 verir ve hiçbir olay yazılmaz (kapalı arıza). Sırrın değeri: Resend → Webhooks → endpoint → Signing Secret
(`whsec_…`). Webhook düğümünde Options → Raw Body açık olmalı. Değişiklik canlıya yalnız n8n'e yeniden import ile
geçer; adımlar dosyadaki sticky'de.

**Teslim bekçisi canlıya geçiş sırası (24 Eyl; rapor `$/Bilinc/recla/kararlar-24eyl/TESLIM-BEKCISI.md` §3):**
Resend webhook'u **zaten açık** (24 Eyl gece, 19 olay, Enabled) ve olaylar bugün canlıdaki **eski** `resend-bounce`
akışına gidiyor (7 düğüm, imzasız). Eski akış bounce/şikâyette bastırma satırını yazıyor, `sent` · `delivered` ve
diğerlerine 200 "skip" dönüyor → Resend onları teslim edilmiş sayar, yeniden denemez, **bu olaylar kaybolur**.
Geri almanın tek yolu Resend → Webhooks → **Replay**. Yeni `mail-bounce.json` ancak şu sırayla girer:

| # | Adım | Neden bu sırada |
|---|---|---|
| 1 | `0077` canlı Supabase'e | akışın dört Postgres düğümünden ikisi (İmza sırrı: Vault · Olay kaydı) 0077 fonksiyonlarını çağırır; yoksa her olay hata → 500 |
| 2 | imza sırrı Vault'a (`resend_webhook_secret`) ya da host ortamına | sır yoksa kapı kapalı arıza verir (500); bastırma durur |
| 3 | `mail-bounce.json` import + aktif (eski sürüm pasif) | 1 ve 2 olmadan import, bugün çalışan bastırmayı durdurur |
| 4 | Replay: webhook'un açıldığı andan 3. adıma kadarki olaylar | eski akışın 200 verip yazmadığı teslim olayları; aynı `svix-id` ikinci satır yazmaz |
| 5 | `resend-bekci.json`, sonra `resend-geriye-donuk.json` | bekçi, uç bir kez güvenilir görülmeden zamanlanmaz (`lX9YlG3M`) |

**Tam kilit (PR #50, 4. tur):** bu üç akış ve `0077` bayt bayt kilitli. Kanonik özetleri `test/kilit/teslim-bekcisi.sha256`
dosyasında; `node --test test/teslim-kilit.test.mjs` farkı dosya ve bölüm adıyla KIRMIZI verir. Birini bilerek
değiştirdiysen (n8n'den yeniden dışa aktarma dahil; o da kimlik bilgisi id'lerini değiştirir) `node tools/teslim-kilidi.mjs --yaz`
koş, kilit dosyasını AYNI PR'a koy, PR gövdesine gerekçe yaz. Elle sha yazılmaz. Hariç alanlar ve gerekçeleri
`test/kilit/kanonik.mjs`'de: akış id · meta.instanceId · düğüm id · position (yerine dal sırası) · sabit path'li webhookId.
**Göç kuralı (5. tur):** kilit 0077'nin baytlarını tutar, ama Postgres'te son sözü son göç söyler. Bu yüzden 0077'nin
tanımladığı nesneler (adları 0077'den otomatik çıkar: 3 fonksiyon · `resend_teslim` · 2 indeks) `supabase/migrations/`
altındaki başka bir dosyada create / replace / alter / drop / grant / revoke edilirse test ve `node tools/teslim-kilidi.mjs`
KIRMIZI verir. Bilinçliyse `test/kilit/kanonik.mjs` → `GOC_IZINLERI`'ne `{ dosya, nesne, gerekce }` gir, sonra `--yaz`.

**0080 (25 Eyl 04:00, ilk canlı koşunun yanlış alarmı; n8n yürütme 621):** bekçi 3 × `domain.updated` (warn, BİLİNEN tip; bildirim.recla.app DNS doğrulama adımları) olayını "teslim sorunu" ve webhook'un ilk olayından (24 Eyl 18:10:31Z) ÖNCE, başka alandan (send.recla.app) giden tek gönderimi (`teshis.notified` 14:35Z) "webhook kırık" saydı; aynı pencerede 3 e-postanın `sent`+`delivered` olayı gelmişti. `supabase/migrations/0080_bekci_yanlis_alarm.sql` YALNIZ `resend_bekci_raporu`'nu değiştirir (`test/kilit/kanonik.mjs` GOC_IZINLERI): e-posta dışı olayda sorun = error/critical düzey ya da tanınmayan tip (`detay.ham_tip`); webhook doğrulayıcı yalnız ilk `resend.*` olayından sonraki kayıtları sayar (hiç olay yoksa eski davranış: kırık). Akış dosyası değişmedi → n8n import gerekmez; canlı adım yalnız göç. Sınama: `teslim_bekcisi_sinama.py` 41-44 (0077 ile kırmızı).

**Kimliksiz webhook onarımı (24 Eyl; `$/Bilinc/recla/kararlar-24eyl/RECLA-POSTGRES-KOPUK.md` §4 E):** canlıdaki 4 aktif
akış (Lead Search · WhatsApp Inbound · WA Komut Paneli · Instagram DM Inbound) var olmayan `recla-postgres` credential'ına
bağlı; eski sürümlerinin 4'ü de webhook'u kimliksiz bırakıp istek alanını SQL'e metin olarak gömüyor
(`'{{ $json.from_wa }}'`). Credential kopuk olduğu için açık bugün ilk Postgres düğümünde düşüyor; yalnız credential'ı
bağlamak açığı çalışan veritabanı kimliğiyle açar. Depo sürümleri artık teşhis-formu standardında: webhook Header Auth +
Kapı'da ikinci hat (başlık boşsa 401, alan bozuksa 400, veritabanına inilmez) + her Postgres düğümü `$1::tip` +
`queryReplacement`, sorguda `{{ }}` yok. Sınama: `test/n8n-yapi.test.mjs` "kimlik + bağlı parametre" (kırmızı örnekli).

| Akış · uç | Kimlik | Credential / sır | Canlıda (24 Eyl 22:20, yalnız GET) |
|---|---|---|---|
| `lead-search` · POST `/webhook/lead-search` | Header Auth, başlık `x-recla-lead-search-key` | "Recla Lead-Search Webhook Header Auth" (`recla-lead-search-header-auth`) | YOK |
| ~~`wa-command-panel`~~ (emekli, `_eski/`) · POST `/webhook/wa-command` | Header Auth, başlık `x-recla-wa-command-key` (arşiv kopyasında) | "Recla WA-Command Webhook Header Auth" (`recla-wa-command-header-auth`) — kurulmayacak | YOK · canlıdaki eski kopya (kimliksiz) 25 Eyl 00:09 pasife alındı |
| `wa-inbound` · POST `/webhook/baileys-inbound` | Header Auth (dosyadaki sınama adımı `X-Recla-N8N-Token`) | "Recla n8n Webhook Header Auth" — **`recla-n8n-webhook-auth` yer tutucudur** | **YOK** (ne kimlik ne ad) |
| `ig-inbound` · POST `/webhook/ig-inbound` | Meta `X-Hub-Signature-256` = `sha256=` + hex HMAC-SHA256(App Secret, ham gövde). Header Auth olamaz: Meta özel başlık göndermez | Supabase Vault `meta_app_secret` → `meta_imza_beklenen()` (`0079`); sır n8n'e gelmez | `0079` canlıda ████ (ölçülmedi) |
| `ig-inbound` · GET `/webhook/ig-inbound` | `hub.mode=subscribe` + `hub.verify_token` | Vault `meta_webhook_verify_token` → `meta_webhook_jetonu_dogru()` (`0079`); `$env` okunmaz | ████ |
| dördü de · Postgres | — | depoda yer tutucu `recla-postgres`; canlıdaki tek PG credential `0RrRQGJ2Gsb7UA1J` "Recla Supabase Postgres" → import `--cred 'postgres=0RrRQGJ2Gsb7UA1J:Recla Supabase Postgres'` | `recla-postgres` YOK |

Ölçüm: canlı n8n `GET /api/v1/credentials` → 22 credential, `httpHeaderAuth` olanlar arasında yukarıdaki üç ad ve kimlik yok.
`wa-inbound`'un bugün besleyicisi de yok (dosyanın `meta.uyari`: wa-worker gelen mesajı Edge Function'a yolluyor);
yer tutucu kimlikle import edilirse webhook düğümünün ne yapacağı ████ (ölçmek canlıya yazma ister). `lead-search`
cevabı artık yalnız `{ ok, count }`: bu ucu depoda çağıran 0 (app `lead-pipeline`'ı çağırıyor), canlı 82 akışta 0,
yürütme 0 → eski cevaptaki ilk 5 lead satırının (Places `raw` dahil) okuyucusu yoktu.

Canlıya geçiş (bu PR'da hiçbiri yapılmadı; her adım ayrı "evet"): (1) `0079` canlı Supabase'e (yalnız `ig-inbound`) ·
(2) Vault'a `meta_app_secret` + `meta_webhook_verify_token` · (3) n8n'de Header Auth credential'ları
(`n8n.sh credential httpHeaderAuth "<ad>" name=<başlık> value=--uret`) ve çağırana aynı değer · (4) import.
`n8n.sh import` eşleşeni pasife alıp yeni kopyayı **hemen aktive eder** (`n8n_araci.py:174-176`); bu 4 akışın çağıranı
0 olduğundan önce eski 4 akış pasife (RECLA-POSTGRES-KOPUK §4 C), sonra import, sticky'deki çağrı sınamaları, çağıran
bağlanınca aktive. Ders: SQL parametresi ve webhook imzası için KAPSAMIYOR (ham ai-automation'da "sql injection" 0
dosya, "prepared statement" 0, "webhook authentication" 0) → `[TÜRETİLDİ]`; Meta kısmı
`developers.facebook.com/docs/graph-api/webhooks/getting-started` (24 Eyl okundu). Kısmi dayanak yalnız "sır dosyada
değil credential'da" için: `ormd8kWA` (AI Agents atölyesi) `01-EKRAN.md:11889-11890` ekrandaki yardımcının önerisi
"move it into a proper n8n credential (eg. a Header Auth credential)" — ekran metni, öğreten cümle değil.

### Kimliksiz webhook onarımı 2 (26 Eki 2026 · `tools/n8n/webhook_kimlik_uygula.sh`)

Ölçüm (26 Eki 11:50, yalnız GET/SELECT): canlıda dört aktif webhook `authentication: none`. Karar ve Kaynak İzi:
`$/Bilinc/orkestra/plan-anlik/20261026-1150-WEBHOOK-KIMLIK/KARAR.md` (DKS hükmü `Zq08YOqu` 04-…:1741 «Then only requests
from retail can use that webhook» · `jUr8cr0P` 09-kurulum-prosedurleri.md:806, 882: webhook sırrıyla doğrulama, sır
istemciye sızmaz, «Rate limited … to avoid abuse»).

| Uç | Canlıda (26 Eki) | Depoda (bu PR) | Sır / credential | Panel adımı |
|---|---|---|---|---|
| `enrich-lead` | kimliksiz, kapı YOK · 9 günde 0 çalışma · çağıran akış/kod 0 · Hunter anahtarlı owner 1 | Header Auth `x-recla-enrich-key` + Kapı ikinci hattı (401) + UUID (400) · Hunter'dan ÖNCE `enrich_hunter_kota_al()` (0110): lead 24 saatte 1, owner İstanbul gününde 20 (`owners.meta.hunter_gunluk_tavan` 1–100) → aşımda **429, Hunter çağrılmaz, satır yazılmaz** | "Recla Enrich-Lead Webhook Header Auth"; değeri betik üretir → kasa `enrich-lead-webhook-key.txt` + credential | yok |
| `resend-inbound` | kimliksiz, kapı YOK · 0 çalışma · MX Google (gelen yol yok) | mail-bounce'un svix kapısının **aynısı** (Kapı 1 birebir, Kapı 2 yalnız sır adı) → Vault `resend_inbound_imza_beklenen()` (0110) | Vault `resend_inbound_webhook_secret` (Resend'de her ucun kendi Signing Secret'i var; bounce ucununki kullanılmaz) | **VAR**: Resend → Webhooks → endpoint `…/webhook/resend-inbound` (email.received) → Signing Secret kasaya `resend-inbound-webhook-secret.txt` → `--resend-inbound-ac`. O ana dek akış PASİF |
| `cal-booking` | Crypto HMAC kapısı VAR (12 Eki E6), ama `JSON.stringify(body)` imzalanıyor · `raw.cal_booking` 1 lead · olay 1 (12 Eki) | Raw Body + Crypto `binaryData` (HAM gövde) · canlıdaki tekrar kapısı depoya alındı · `?k=`/`$env` yok | "Recla Cal.com Webhook İmza 2" (canlıda; Cal.com Secret'iyle aynı, 12 Eki 06:29 imzalı olay geçti) | yok |
| `ig-inbound` | Meta imza kapısı VAR (canlı = depo, düğüm parametreleri birebir) · 0079 canlıda · Vault `meta_app_secret` VAR · 26 Eki 2 GET doğrulama denemesi reddedildi | değişmedi | Vault `meta_app_secret` | yok |

Canlıya alma: `bash tools/n8n/webhook_kimlik_uygula.sh` (PROVA, varsayılan) → `--uygula "<söz>"`. Sıra: ön ölçüm →
sırsız canlı yedek (Bilinç) → göç 0110 (`supabase.sh tek`, tek işlem) → sırlar (üret → kasa → credential; Vault stdin'den)
→ her akış **PASİF** kurulur → eskisi pasife + ` -eski <zaman>` → yenisi aktive (aktive olmazsa eskisi geri açılır) →
imzasız POST ret sınaması (enrich 401/403 · cal 401 · ig 401 · resend-inbound pasifse 404) + DB sayaçları önce/sonra
(yan etki 0) → manifest. Geri alma: `--uygula "geri al" --geri <manifest.json>`. Sınama: `test/webhook-kimlik.test.mjs`
(kırmızı örnekli) · `supabase/tests/webhook_kimlik_sinama.py` (0110, gerçek satırlarla, 21/21).

## S hat · döngüler (A325 · A326 · A294) — PASİF

19 Eki (fiş `20261019-1012`, DKS-KUYRUK #58 a). Üçü n8n.recla.app'te **PASİF** (active:false, credential 0,
yürütme 0; m1 kalıbı `pasif_ice_aktar.py`: yalnız `POST /workflows`, `/activate` çağrılmadı). Kural: **her döngüde
tavan (koşu sınırı) + durma ölçütü** — uzman AI Graph Engineering `00-ALTYAZI-yerel.vtt:1885-1888` «We need those
boundaries all of the times» · `:2440` «you have to limit the amount of runs». Denetçi `test/s-dongu-kurali.mjs`
döngüleri bağlantı grafiğinden bulur (geri bağlantı · kendini çağırma · Loop Over Items), elle işaret gerekmez.

| Dosya | n8n kimliği | Döngü | Tavan | Durma ölçütü |
|---|---|---|---|---|
| `s-seo-title-outline.json` (A325 SEO Title & Outline Generator) | `bR7n0zCNWBV3hYth` | form → Claude üret+puanla → Parse → Rank → **Durma ölçütü** → `Yeniden dene?` geri bağlantı | `tavan_tur` 3 (Config) + `Koşu sınırı` (throw) + 2000 token + 300 sn | en iyi başlığın her ölçütü ≥ 8/10 → bitti · tur 3 → tavan (insan) · değilse en zayıf ölçüt geri bildirimiyle yeni tur |
| `s-fix-until-green.json` (A326 Fix-Until-Green) | `HQE8sRdldMDoip7u` | soru + Data Table → Claude sorgu planı → gerçek tabloda koş → `Query Succeeded?` → `Retry - Call Self` (`$workflow.id`) | `max_deneme` 3 (Config) + `Koşu sınırı` (throw) + 2000 token + 300 sn | yeşil → Final Output - Success · `Max Attempts Reached?` → Final Output - Failed → **İnsana devret** |
| `s-speed-monitor.json` (A294 speed monitoring) | `FffmbbobkRk9Kl54` | haftalık zamanlayıcı (PASİF) → **kimlik kartı** (Data Table `kimlik_karti`, `anahtar='izlenen_sayfa'`) → Loop Over Items → PageSpeed Insights | `Limit` 5 + yeniden deneme 0 + 900 sn | kuyruk boşalınca `done` → Haftalık özet (bant · en yavaş · dikkat: puan < 80 ya da LCP > 2,5 sn) · 403/429 → DUR (SWP #11) |

- **Modele veri sınırı (§CG1):** A326 modele yalnız sütun adı + tür gönderir, satır değeri 0 (testte kırmızı örnekle).
- **Tek kod (KİKS §DO1 · §CQ2 · §CQ7):** akışta sabit adres, tablo kimliği, makine yolu ve anahtar değeri 0; A294'ün sayfa listesi iş ortağının kimlik kartından okunur (Recla'nın satırları depoda değil). Denetçi kırmızı örnekle sınar.
- **İzinli ağ (KİKS §DR · §DO1):** HTTP düğümü yalnız `www.googleapis.com` (PageSpeed, A294 için izinli §DR1); liste TEK yerde `Robotlar/motor/dis_istek_izinli.json` → `hatlar.S`, denetçideki `IZINLI_HOST` yalnız aynası (yerelde tek kaynağa karşı test edilir). Yeni adres: kuyruk satırı → hüküm → liste (§DR3). Google arama sayfası robotla 0 (SWP §4). `tools/kur/isleyenler.json` `kapsam_disi` satırı ağ izni değil, KVKK kaydıdır. Model çağrısı credential'lı model düğümünden.
- **Gönderim 0:** üç akışta da e-posta/webhook teslim düğümü yok; rapor akışın çıktısında kalır. Denetçi ileti düğümünü ve GET dışı HTTP isteğini RET eder.
- **AÇILIŞ ÖN ŞARTI: form tetiği kimlik doğrulaması** (n8n Form/Webhook auth, iş ortağının kendi credential'ı) bağlanmadan A325 ve A326 açılmaz. Bu PR'da akışlar PASİF ve credential 0; denetçi açık + kimlik doğrulamasız tetiği RET eder (`test/s-donguler.test.mjs`).
- **A326 okuma sınırı:** tablo 500 satıra dayanırsa kesik okuma sayılır, model çağrısından önce DUR (cevap doğrulanamaz).
- **Kullanıcı bağlar:** `Anthropic API (iş ortağının anahtarı)` (A325 · A326 model düğümü) · `PageSpeed Insights API (X-Goog-Api-Key)`
  (A294, httpHeaderAuth, başlık `X-Goog-Api-Key`; anahtar adreste 0 — SWP #11 ile aynı yol; Google Cloud Console → PageSpeed Insights API
  → Credentials → API key, Speed Monitoring `02-ALTYAZI-ASR-SES.txt:7-14`) · Data Table `kimlik_karti` (sütun `anahtar` · `deger`) satırları · A326 için sorulacak n8n Data Table. Aktifleştirme ayrı "evet".
- **Ölçülmedi:** Data Table (`dataTable` v1, A294 + A326) ve `lmChatAnthropic` v1.3 parametre şeması canlı arayüzde açılıp
  görülmedi (API kabul etti, düğüm türleri geri okumada var).
- Test: `node --test test/s-donguler.test.mjs` (kural + kırmızı örnekler + `test/s-dongu-sim.mjs` ağsız kuru koşu, pinli veri).

## Import nasıl yapılır?

1. Hetzner VPS'te n8n kurulu, https://n8n.recla.app aktif olduğunda
2. n8n UI → Workflows → "Import from File"
3. Bu klasördeki .json'u seç
4. Workflow editörü açılır, credential'ları bağla:
   - **Postgres** (n8n internal Postgres — workflow state) + Supabase Postgres (Recla data)
   - **Anthropic API** (PCS hesabı)
   - **Resend API** (recla.app PCS hesabı)
5. Activate → webhook URL'leri çalışır

## Credential'lar (Hetzner n8n'de ekleyeceğimiz)

| Credential adı | Ne için | Yer |
|---|---|---|
| `recla-postgres` | Supabase Postgres (owners, leads, messages, batches) | Supabase Dashboard → Database → Connection string |
| `recla-anthropic` | Claude API (Recla tool calls) | PCS Anthropic Console |
| `recla-resend` | Resend mail (outbound + inbound webhook) | PCS Resend Dashboard |
| `recla-baileys-internal` | Baileys worker auth (Hetzner içinde) | n8n auto-generate |

**NOT**: Kullanıcının BYO key'leri (Google Places, Hunter, vs) **n8n credential olarak DEĞİL**, **Postgres'ten dinamik okunur**. Çünkü her kullanıcının kendi key'i var.
