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
4. **Reader Claud kararı verir** — hangi country, hangi segment, hangi provider parametreleri tool çağrısı ile
5. **Yusuf identity 0 temas** — Recla'nın Google/Meta/vs hesabı yok, hepsi kullanıcının

## Workflow listesi

| Dosya | Trigger | İş |
|---|---|---|
| `lead-search.json` | Webhook POST `/webhook/lead-search` | Google Places (kullanıcı BYO key) → lead upsert |
| `enrich-lead.json` | Webhook `/webhook/enrich-lead` | Hunter.io (kullanıcı BYO key) → e-postası boş lead'e **yalnız kurumsal rol kutusu** (KVKK; kişi adı/pozisyon yazılmaz), yalnız doğrulanmış (`valid`), kaynak URL'siyle. Kurallar claude-proxy ile aynı (`test/enrich-lead.test.mjs`) |
| `mail-outbound.json` | Webhook `/webhook/send-mail` | Resend API → batch mesaj gönder, suppression check · **P-TK5a:** `Kapi karari` 7. adım adres doğrulaması (`leads.raw` → `email_status` · `email_status_adres`, sözleşme §2): soğuk ileti yalnız `good` + aynı adres (adres kimlik gibi karşılaştırılır: Türkçe harf katlanmaz); `notice` (teşhis onayı) yalnız açık `bad`/`invalid` ile durur; diğer her `kind` soğuk |
| `mail-inbound.json` | Webhook `/webhook/resend-inbound` | Resend inbound → parse → lead match → forward · **P-TK5a:** cevap metnindeki ret isteği ("Beni listenizden çıkarın" · "STOP" · "unsubscribe"; alıntı ve künye hariç) de RET dalına gider → `email_suppressions` (`source='reply-text'`) + `unsubscribed` + İYS kuyruğu · **PR #48 2. tur:** yalnız e-posta reddi + başka kanal ("Mail atmayın, telefonla arayın") → `ret_turu='kanal'`: e-posta bastırılır + İYS e-posta reddi, lead `replied` kalır, cevap `messages`'a yazılır |
| `mail-bounce.json` | Webhook POST `/webhook/resend-bounce` | **Teslim bekçisi (0077):** Resend'in olayları (panelde 19'u da seçili; teslim durumunu `sent` · `delivered` · `delivery_delayed` · `bounced` · `complained` · `failed` · `suppressed` belirler, `opened`/`clicked`/`received`/`scheduled` ve e-posta dışı olaylar yalnız kayda geçer) → svix imza kapısı (sır Supabase Vault'ta `resend_webhook_secret` ya da n8n Environment `RESEND_WEBHOOK_SECRET`) → `resend_olay_yaz()`: her olay `events`'e (`resend.*`, aynı `svix-id` ikinci satır yazmaz) · delivered → `messages.delivered_at` (status değişmez) · bounced/complained → `email_suppressions` upsert (`Permanent`→hard_bounce, `Transient`/`Undetermined`→soft_bounce_max, complaint) + olayın mesajı `bounced` (`provider_message_id`, yoksa adres). Postgres sorguları parametreli |
| `resend-bekci.json` | Schedule `0 */2 * * *` + `0 6 * * *` UTC | **Teslim bekçisi:** `resend_bekci_raporu()` → yalnız YENİ sorun varsa (bounce · şikâyet · bastırıldı · başarısız · gecikme · 30 dk'da teslim olayı yok · webhook kırık) `yusuf@recla.app`'e Resend ile uyarı; her sabah 09:00 TR özet. Aynı sorun ikinci kez yazılmaz; iz `events` `bekci.*`. **Tek kanal:** uyarı da Resend'den gider; Resend hesap düzeyinde düşerse bekçi haber veremez, tek işaret özetin gelmemesi (rapor §5 R1). Kaynak: `$/Bilinc/recla/kararlar-24eyl/TESLIM-BEKCISI.md` |
| `resend-geriye-donuk.json` | Schedule `15 * * * *` UTC (iş bitince boş geçer) | Tek iş: 22-23 Eyl'de Resend'in id döndürdüğü 10 bildirimin `GET /emails/{id}` → `last_event` → `events` `bekci.geriye_donuk`. Okuma yetkili anahtar ister (gönderim anahtarı 401); iş bitince pasife alınır |
| `cron-followup.json` | Schedule daily 06:00 UTC | Stale lead'lere otomatik takip draft |
| `cron-retry.json` | Schedule daily 05:30 UTC | Queued mesajları yeniden dene |
| `wa-outbound.json` | Webhook `/webhook/send-wa` | Baileys worker'a forward (kullanıcının kendi numarası) |
| `wa-inbound.json` | Webhook `/webhook/baileys-inbound` | WA cevap → messages insert |
| `ig-outbound.json` | Webhook `/webhook/send-ig` | Meta Graph API (kullanıcı IG token) → DM gönder |
| `ig-inbound.json` | Webhook `/webhook/ig-message` | IG DM cevap → messages insert |
| `channel-connect.json` | Webhook `/webhook/channel-connect` | Universal channel connect — type switch (gmail OAuth code exchange / resend key validate / IG Meta token validate / WA Baileys init), `channels` row upsert |
| `channel-disconnect.json` | Webhook `/webhook/channel-disconnect` | Universal channel disconnect — type switch (Gmail revoke / IG Meta revoke / WA Baileys logout best-effort), `channels` row DELETE |
| `wa-command-panel.json` | Webhook `/webhook/wa-command` | Yusuf/kullanıcı ↔ Recla WhatsApp komut paneli |
| `teshis-formu.json` | Webhook POST `/webhook/teshis-formu` | recla.app/teshis → `/api/teshis` (Vercel) → Recla owner altına lead (telefonla dedupe) + `iys_consents` (call opt_in; kutu işaretliyse email opt_in) + `events`; e-posta verildiyse `messages` (kind=notice, meta.html) → `send-mail`; operatöre Resend bildirimi (5 dk sayacı). Kaynak: `$/Bilinc/recla/KARAR-kurulum-form.md` §b3–b4 |
| `cal-booking.json` | Webhook POST `/webhook/cal-booking?k=<CAL_WEBHOOK_SECRET>` | Cal.com rezervasyon olayı → lead eşle (e-posta, sonra telefon) → status `booked`/`qualified` + `raw.cal_booking` + `events`. İmza doğrulaması yok (paylaşılan anahtar), KARAR §e [ARAŞTIRILMADI] 7 |

**Teşhis formu sırları:** `teshis-formu` webhook'u **Header Auth credential** ile korunur ("Recla Teşhis
Webhook Header Auth", başlık `x-recla-secret`, değeri Vercel `TESHIS_WEBHOOK_SECRET` ile aynı; host env
gerekmez). n8n Environment: `TESHIS_BILDIRIM_EMAIL` (opsiyonel; boşsa hello@recla.app) · `CAL_WEBHOOK_SECRET`
(Cal.com açılınca). `send-mail` iç çağrısı `https://n8n.recla.app/webhook/send-mail`. `mail-outbound.json`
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
| `recla-anthropic` | Claude API (Reader Claud tool calls) | PCS Anthropic Console |
| `recla-resend` | Resend mail (outbound + inbound webhook) | PCS Resend Dashboard |
| `recla-baileys-internal` | Baileys worker auth (Hetzner içinde) | n8n auto-generate |

**NOT**: Kullanıcının BYO key'leri (Google Places, Hunter, vs) **n8n credential olarak DEĞİL**, **Postgres'ten dinamik okunur**. Çünkü her kullanıcının kendi key'i var.
