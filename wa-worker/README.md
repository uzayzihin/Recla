# Recla WA Worker

Node.js worker that runs **baileys** (WhatsApp Web protocol) per Recla user. Recla → Lead outbound WhatsApp messages go through this worker, originating from the user's own WhatsApp number.

## Why separate from Edge Function

Baileys keeps a long-lived WebSocket per user (their phone ↔ WA server ↔ this worker). Supabase Edge Functions are short-lived request-response. So this worker must run as a persistent Node.js process — Fly.io Machines, Railway, fly.io, or your own VPS.

## Deploy to Fly.io (15 minutes)

```bash
cd wa-worker
fly launch --name recla-wa-worker --copy-config --no-deploy
fly secrets set \
  SUPABASE_URL="https://ksbxeauuxzcwsccfjgpc.supabase.co" \
  SUPABASE_SERVICE_ROLE_KEY="<service-role-key>" \
  WORKER_API_SECRET="<random-long-string>" \
  RECLA_WEBHOOK_SECRET="<same-as-supabase-RECLA_WEBHOOK_SECRET>"
fly volumes create wa_auth --size 1 --region fra
fly deploy
```

After deploy you get a URL like `https://recla-wa-worker.fly.dev`. Add to Supabase Edge Function secrets:
- `WA_WORKER_URL = https://recla-wa-worker.fly.dev`
- `WA_WORKER_SECRET = <same as WORKER_API_SECRET>`

## API

**Auth header:** `X-Worker-Secret: <WORKER_API_SECRET>`

- `POST /sessions/start { owner_id, system_id? }` → returns `{ session_id }`. QR is persisted in `wa_sessions` table (`qr_data_url`). Poll status to know when ready.
- `GET /sessions/:id/status` → `{ status: connecting|qr_ready|connected|disconnected, phone, qr_data_url }`
- `POST /sessions/:id/send { to, text }` → sends WA message. Anti-spam: 45-90sn random delay before send.
- `POST /sessions/:id/disconnect` → ends session.

## Inbound flow

When a lead replies in WhatsApp, baileys catches the message and forwards it to:
```
POST https://<supabase>/functions/v1/claude-proxy/inbound/whatsapp
Headers: x-recla-webhook-secret: <RECLA_WEBHOOK_SECRET>
Body: 360dialog-compatible JSON shape
```

So `handleInbound` (Edge Function) handles inbound the same whether from 360dialog or baileys — same code path.

## Persistence

- `wa_sessions` table (Supabase) — owner_id, status, phone, worker_id, last_ping_at
- `/data/wa-auth/<session_id>/` (Fly.io volume) — baileys auth credentials, encrypted by baileys
- Reconnect after restart: worker reads recent `wa_sessions` rows with status='connected' and restores from auth dir

## Reach + cap

Outbound rate limiting is enforced by **Edge Function** before calling worker. Worker doesn't do its own cap — Edge `dispatchWhatsAppBatch` checks `channels.created_at` → Reach tier → daily cap → over → queued. Worker just receives `/sessions/:id/send` and sends with anti-spam delay.

## Cost

- Fly.io free tier: 3 shared-cpu-1x VMs free → fits 100-300 owners
- Each owner = 1 baileys WebSocket + ~30 MB RAM
- Scale by adding fly machines (multi-region)

## Risks

- Meta WhatsApp Web ToS technically forbids "unofficial automation"
- Practice: most Turkish small-business SaaS use baileys, ban rate is low if anti-spam rules respected (~50-150 msg/day per number)
- Worker enforces 45-90sn delay between sends to mimic human behavior
- Edge Function Reach tier caps additionally protect
