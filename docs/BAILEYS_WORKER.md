# Baileys Worker — Recla v2.5 WA Outbound

Recla'nın "Recla → Lead" outbound WhatsApp mesajları kullanıcının kendi WA'sından çıkar. Baileys (WhatsApp Web protocol library) ile QR-bridge.

## Mimari

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────┐
│  recla.app PWA  │ ←REST→  │ Supabase Edge    │ ←HTTPS→ │  Baileys    │
│  (Settings UI)  │         │ /owner/wa-out-*  │         │  Worker     │
└─────────────────┘         └──────────────────┘         │  (Fly.io)   │
                                     ↑                    └──────┬──────┘
                                     │ wa_sessions table         │
                                     │                          QR/auth
                                     └──────────────────────────→│
                                                                 ↓
                                                          ┌─────────────┐
                                                          │ Kullanıcının│
                                                          │ Telefonu    │
                                                          │ (WA app)    │
                                                          └─────────────┘
```

## Deploy

**Yeni proje:** `recla-wa-worker` (Fly.io / Railway / kendi VPS)

```bash
# Stack: Node 20 + @whiskeysockets/baileys + Express + Supabase JS
npm init -y
npm install @whiskeysockets/baileys @supabase/supabase-js express qrcode
```

**Env değişkenleri:**
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `WORKER_API_SECRET` (Edge function ↔ worker auth)

**Endpoint'ler (worker side):**
- `POST /sessions/start` { owner_id, system_id } → yeni baileys session başlat → QR data_url üret → `wa_sessions` row insert
- `POST /sessions/:id/send` { to, text } → mesaj at
- `GET /sessions/:id/status` → connected/disconnected
- `POST /sessions/:id/disconnect` → kapat

**Edge function ↔ worker bridge:**
- `/owner/wa-outbound-qr` (auth) → worker'a `/sessions/start` çağır → qr döndür
- `/owner/wa-outbound-status` (auth) → DB'den wa_sessions oku, son durum
- Dispatcher (`dispatchWhatsAppBatch`) → worker `/sessions/:id/send` çağır

## DB

Migration 0023_wa_outbound_sessions.sql:
- `wa_sessions` (owner_id, status, phone, qr_data_url, session_b64, worker_id, last_ping_at)
- RLS: kullanıcı sadece kendi row'unu okur

## Limitler (Recla Reach ile entegre)

`channels.type='whatsapp'` row'u + `wa_sessions` her ikisi de eşleştirildikten sonra:
- Reach tier hesabı `channels.created_at` veya `wa_sessions.created_at`'tan
- Dispatcher `dispatchWhatsAppBatch` → cap check → worker'a forward
- Mesaj başı 60-90sn random delay (anti-spam, worker tarafında)

## Şu an

- ✅ DB tablosu (0023)
- ✅ Reach tier tanımları (WA için)
- ⏳ Worker repo: AYRI deploy
- ⏳ Edge function endpoint'leri: worker URL'i belirlenince eklenecek
- ⏳ Dispatcher entegrasyonu

## Sonraki adım

1. Fly.io account aç (veya Railway)
2. `recla-wa-worker` repo'su oluştur (yukarıdaki stack ile)
3. Worker deploy + URL al (örn `https://recla-wa.fly.dev`)
4. Edge function'a `WA_WORKER_URL` + `WA_WORKER_SECRET` env ekle
5. `/owner/wa-outbound-qr` endpoint'i ekle (worker'a proxy)
6. `dispatchWhatsAppBatch` worker'a yönlendir
7. Settings → Recla Reach kartında "QR bağla" CTA aktif et
