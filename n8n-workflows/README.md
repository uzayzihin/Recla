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
| `enrich-lead.json` | Webhook `/webhook/enrich-lead` | Hunter.io (kullanıcı BYO key) → mail/telefon zenginleştir |
| `mail-outbound.json` | Webhook `/webhook/send-mail` | Resend API → batch mesaj gönder, suppression check |
| `mail-inbound.json` | Webhook `/webhook/resend-inbound` | Resend inbound → parse → lead match → forward |
| `mail-bounce.json` | Webhook `/webhook/resend-bounce` | Bounce/complaint → email_suppressions insert |
| `cron-followup.json` | Schedule daily 06:00 UTC | Stale lead'lere otomatik takip draft |
| `cron-retry.json` | Schedule daily 05:30 UTC | Queued mesajları yeniden dene |
| `wa-outbound.json` | Webhook `/webhook/send-wa` | Baileys worker'a forward (kullanıcının kendi numarası) |
| `wa-inbound.json` | Webhook `/webhook/baileys-inbound` | WA cevap → messages insert |
| `ig-outbound.json` | Webhook `/webhook/send-ig` | Meta Graph API (kullanıcı IG token) → DM gönder |
| `ig-inbound.json` | Webhook `/webhook/ig-message` | IG DM cevap → messages insert |
| `channel-connect.json` | Webhook `/webhook/channel-connect` | Universal channel connect — type switch (gmail OAuth code exchange / resend key validate / IG Meta token validate / WA Baileys init), `channels` row upsert |
| `channel-disconnect.json` | Webhook `/webhook/channel-disconnect` | Universal channel disconnect — type switch (Gmail revoke / IG Meta revoke / WA Baileys logout best-effort), `channels` row DELETE |
| `wa-command-panel.json` | Webhook `/webhook/wa-command` | Yusuf/kullanıcı ↔ Recla WhatsApp komut paneli |
| `teshis-formu.json` | Webhook POST `/webhook/teshis-formu` (header auth) | recla.app/teshis formu → Recla lead (owner Recla, source `teshis_formu`) + `iys_consents` (call; e-posta verildiyse email) + hello@ bildirimi + anında onay e-postası (`messages` queued → `mail-outbound`). Çağıran: Vercel `api/teshis.js` |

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
| `recla-teshis-webhook` | Header Auth `x-recla-teshis-key` — `teshis-formu` webhook'unu yalnız Vercel `/api/teshis` çağırabilsin | Değer Vercel env `N8N_TESHIS_SECRET` ile aynı |

**NOT**: Kullanıcının BYO key'leri (Google Places, Hunter, vs) **n8n credential olarak DEĞİL**, **Postgres'ten dinamik okunur**. Çünkü her kullanıcının kendi key'i var.
