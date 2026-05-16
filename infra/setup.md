# Recla v1 — Infra Setup

İki haftalık v1 takvimine başlamak için bir defalık yapılacaklar. Sırayla.

---

## 0. Önkoşullar

- MacBook açık ve internete bağlı (lokal n8n + opsiyonel Supabase self-host için)
- iPhone (sahibin konsolu — Add to Home Screen ile native gibi açılır)
- Domain (önerilen: `recla.app` veya `getrecla.com`) — DNS Cloudflare üzerinden

---

## 1. Hesaplar (paralel aç, sıra önemsiz)

| Servis | Niye | URL | Ücret (v1) |
|---|---|---|---|
| **Supabase** (Cloud) | Postgres + Auth + Realtime + Edge Functions | https://supabase.com | Free tier yeter |
| **Anthropic Console** | Claude API key | https://console.anthropic.com | $5 başlangıç krediyle |
| **360dialog** (WhatsApp BSP) | WhatsApp Business API erişimi | https://www.360dialog.com/whatsapp-business-platform | ~€39/ay + msg-bazlı |
| **Meta for Developers** | Instagram Graph (App Review queue erkenden başlasın) | https://developers.facebook.com | Ücretsiz, App Review 1-4 hafta |
| **Google Cloud Console** | Places API + Calendar API | https://console.cloud.google.com | $200 ücretsiz kredi |
| **Vercel** veya **Cloudflare Pages** | HTML konsolun host'u | https://vercel.com | Free tier |

---

## 2. Supabase setup (Gün 1)

1. **Yeni proje aç**: `recla-prod` (region: `eu-central-1` veya `eu-west-1`)
2. **Şemayı uygula**:
   ```bash
   # Supabase CLI install
   brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref <PROJECT_REF>
   supabase db push        # supabase/migrations/0001_init.sql uygular
   ```
3. **Auth ayarları**: Authentication → Providers → Phone (Twilio Verify üzerinden — başlangıçta Email + Password yeterli, phone OTP v2'de)
4. **Storage**: v1'de gerekli değil
5. **Edge Function deploy**:
   ```bash
   supabase functions deploy claude-proxy --no-verify-jwt
   # Secrets:
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   supabase secrets set CLAUDE_MODEL=claude-sonnet-4-6
   supabase secrets set CLAUDE_MODEL_HEAVY=claude-opus-4-7
   ```
6. **İlk owner row insert** (SQL Editor'da):
   ```sql
   -- Önce Auth → Users → Add user ile bir email/password oluştur
   -- Sonra:
   insert into owners (auth_user_id, business_name, city, icp, package_summary, tone, language)
   values (
     '<AUTH_USER_UUID>',
     'Recla',
     'İstanbul',
     'İstanbul tavukçuları (lokanta, döner, ızgara, fast-food)',
     'Web sitesi + reklam yönetimi + Instagram yönetimi + içerik üretimi + video edit + full-stack internet satış',
     'samimi-profesyonel',
     'tr'
   );
   ```

---

## 3. WhatsApp Business API (Gün 2)

1. **360dialog hesabı aç** → "Connect WhatsApp Number"
2. Yeni veya mevcut bir telefon numarası bağla (Türkiye GSM olabilir, mesaj göndermek için kullanılabilir bir hat)
3. Meta Business Manager → 360dialog'u onayla (1-2 saat)
4. **API key al** → `DIALOG360_API_KEY` env'e koy
5. **Webhook URL'i n8n'e bağla**: 360dialog dashboard → Webhooks → `https://<n8n-url>/webhook/wa-inbound`
6. Test mesajı (kendi numarana):
   ```bash
   curl -X POST https://waba.360dialog.io/v1/messages \
     -H "D360-API-KEY: $DIALOG360_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"to":"+90...","type":"text","text":{"body":"Recla test"}}'
   ```

---

## 4. Meta App Review (Gün 1, paralel başlat)

Instagram DM göndermek için Meta App Review gerek; queue 1-4 hafta.

1. Meta for Developers → Create App → Type: Business
2. Add Product: **Instagram Graph API** + **Webhooks**
3. Permissions request: `instagram_business_basic`, `instagram_business_manage_messages`, `pages_messaging`
4. Test sayfa: kendi Instagram Business profilin
5. **Use case açıklaması**: "Recla, küçük işletme sahiplerinin onaylı outreach mesajları göndermesini sağlar. Sahip her mesajı onaylar; ardından Instagram DM ile gönderim yapılır."
6. Submit → bekle

v1'in hafta 2'sinde onay gelmezse Instagram'sız çalış, sadece WhatsApp.

---

## 5. n8n self-host (Gün 2, MacBook)

```bash
# docker-compose.yml
cat > ~/recla/n8n/docker-compose.yml <<'EOF'
version: '3'
services:
  n8n:
    image: n8nio/n8n:latest
    restart: unless-stopped
    ports: ["5678:5678"]
    environment:
      - N8N_HOST=n8n.recla.local
      - N8N_PROTOCOL=http
      - WEBHOOK_URL=https://<ngrok-or-cloudflare-tunnel-url>/
      - GENERIC_TIMEZONE=Europe/Istanbul
      - SUPABASE_URL=${SUPABASE_URL}
      - SUPABASE_SERVICE_KEY=${SUPABASE_SERVICE_KEY}
      - GOOGLE_PLACES_KEY=${GOOGLE_PLACES_KEY}
      - DIALOG360_API_KEY=${DIALOG360_API_KEY}
    volumes:
      - ~/.n8n:/home/node/.n8n
EOF
docker compose up -d
```

Tunnel: `cloudflared tunnel --url http://localhost:5678` → halka açık URL al.

**Workflow import**:
- n8n UI → Workflows → Import from File → `n8n/workflows/lead-pipeline.json`
- Aynı şekilde → `batch-fire.json`
- Her ikisini de activate et.

---

## 6. Google Places API (Gün 4)

1. Google Cloud Console → Yeni proje: `recla-prod`
2. APIs & Services → Library → enable: **Places API (New)**, **Geocoding API**, **Calendar API**
3. Credentials → Create API Key → restrict to your IPs / referrers
4. Env: `GOOGLE_PLACES_KEY=AIza...`
5. Test:
   ```bash
   curl -X POST 'https://places.googleapis.com/v1/places:searchText' \
     -H 'X-Goog-Api-Key: '$GOOGLE_PLACES_KEY \
     -H 'X-Goog-FieldMask: places.id,places.displayName,places.formattedAddress' \
     -d '{"textQuery":"tavukçu İstanbul Kadıköy","languageCode":"tr"}'
   ```

---

## 7. Frontend host (Gün 3)

`outputs/reader_claud_app_v3.html` Vercel'e deploy:

```bash
cd outputs
vercel --prod
# domain bağla: console → Domain → recla.app
```

v3 prototip standalone çalışıyor (mock veriyle). v1'in canlı moduna geçmesi için bir sonraki turda HTML içine Supabase JS client + auth + realtime subscription ekleyeceğiz.

---

## 8. Env örneği

Repo kökünde `.env.example` var; kendi `.env` dosyanı oluştur (commit etme):

```bash
cp .env.example .env
# doldur ve kullan
```

---

## 9. Doğrulama testleri (her adımdan sonra)

| Test | Geçti? |
|---|---|
| `supabase db push` hatasız uygulandı | ⬜ |
| Edge function `/claude-proxy/score` JWT'li POST'a 200 dönüyor | ⬜ |
| 360dialog'tan kendi numarana test mesaj geldi | ⬜ |
| n8n UI'da iki workflow aktif | ⬜ |
| Google Places API 5+ tavukçu döndürüyor | ⬜ |
| `recla.app` üzerinden v3 konsol açılıyor | ⬜ |
| Meta App Review submit edildi (status: in review) | ⬜ |

Hepsi yeşilse v1 hafta 2'ye geç: konuşma akışı + ilk satış.

---

## 10. Sırada — bir sonraki tur

HTML'in canlıya bağlanması:
- Supabase JS SDK CDN
- Auth: email/password login screen
- Realtime: `messages` ve `daily_counters` subscribe
- "Tarama başlat" CTA'sı → n8n webhook'una POST
- "Hepsini onayla" CTA'sı → batch status `approved` + n8n batch-fire webhook
- Owner CONFIG → Supabase `owners` row'undan dinamik yüklenir

Bu tur scope dışı çünkü gerçek Supabase URL'i + anon key sende olunca yapılır.
