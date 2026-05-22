# Recla v1 — Infra Setup

İki haftalık v1 takvimine başlamak için bir defalık yapılacaklar. Sırayla.

---

## 0. Önkoşullar

- MacBook açık ve internete bağlı (lokal n8n + opsiyonel Supabase self-host için)
- iPhone (kullanıcının konsolu — Add to Home Screen ile native gibi açılır)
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
   > Not: recla.app'te `/#/connect` → "Kayıt ol" yaparsan owners satırı otomatik açılır (HTML hidrate'te seed eder), bu SQL'i manuel çalıştırmana gerek kalmaz.

---

## 2b. Google OAuth provider (recla.app'te "Google ile devam" çalışsın)

Tek seferlik kurulum (~5 dk).

### Google Cloud Console (recla.app `/#/connect`'teki yeşil Google butonunu yakalar)

1. https://console.cloud.google.com → mevcut Google projeni seç (veya yeni proje: `recla-prod`)
2. **APIs & Services → OAuth consent screen**:
   - User Type: **External**
   - App name: `Recla`
   - User support email: senin Gmail'in
   - Developer contact: senin Gmail'in
   - Authorized domains: `supabase.co`
   - Scopes: `openid`, `email`, `profile`
   - Test users: kendi Google hesabını ekle (production'a almadan önce)
   - Save & continue
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**
   - Name: `Recla Auth`
   - Authorized JavaScript origins:
     - `https://recla.app`
     - `https://www.recla.app`
   - Authorized redirect URIs:
     - `https://<PROJECT_REF>.supabase.co/auth/v1/callback`
   - Create → **Client ID** + **Client Secret** çıkar, kopyala

### Supabase Dashboard

4. Authentication → **Sign In / Providers → Google** → Enable
5. Client ID + Client Secret yapıştır → Save

### Test

6. `https://recla.app/#/connect` → Supabase URL + Anon Key + (opsiyonel) n8n base yapıştır → **Google ile devam**
7. Google ekranı → kendi hesabınla onay → recla.app'e döner → sağ üst ● LIVE rozeti yanar
8. Supabase Authentication → Users sekmesinde Google hesabınla bir satır olmalı. owners tablonda otomatik bir satır açılmış olmalı (HTML hidrate seed eder).

> Çıkış: `/#/connect` → modal'ın altındaki **"Oturumu kapat"** linkine bas.

---

## 3. WhatsApp Business API (Gün 2)

1. **360dialog hesabı aç** → "Connect WhatsApp Number"
2. Yeni veya mevcut bir telefon numarası bağla (Türkiye GSM olabilir, mesaj göndermek için kullanılabilir bir hat)
3. Meta Business Manager → 360dialog'u onayla (1-2 saat)
4. **API key al** → `DIALOG360_API_KEY` env'e koy
5. **Inbound + status webhook'unu n8n'e bağla** (tek URL hem gelen mesajları hem teslim/okundu sinyallerini alır):
   - 360dialog dashboard → Webhooks → `https://<n8n-tunnel>/webhook/wa-webhook`
   - n8n'de `wa-webhook.json` workflow'u import edilmiş ve aktif olmalı (bkz. adım 5)
   - n8n env: `RECLA_OWNER_ID` = Supabase'deki kendi `owners.id` UUID'in
6. Test gönderim (kendi numarana):
   ```bash
   curl -X POST https://waba.360dialog.io/v1/messages \
     -H "D360-API-KEY: $DIALOG360_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"to":"+90...","type":"text","text":{"body":"Recla test"}}'
   ```
7. Test inbound: kendi numarandan numaraya WhatsApp at → Supabase `messages` tablosunda `direction=in` satırı, `leads` tablosunda upsert görmelisin. Görmüyorsan: n8n executions log + 360dialog webhook delivery log'una bak.

---

## 4. Meta App Review (Gün 1, paralel başlat)

Instagram DM göndermek için Meta App Review gerek; queue 1-4 hafta.

1. Meta for Developers → Create App → Type: Business
2. Add Product: **Instagram Graph API** + **Webhooks**
3. Permissions request: `instagram_business_basic`, `instagram_business_manage_messages`, `pages_messaging`
4. Test sayfa: kendi Instagram Business profilin
5. **Use case açıklaması**: "Recla, küçük işletme kullanıcıların onaylı outreach mesajları göndermesini sağlar. Kullanıcı her mesajı onaylar; ardından Instagram DM ile gönderim yapılır."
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

## 7. Frontend host + recla.app domain (Gün 3 — ŞİMDİ AKTİF)

Repo kökünde şunlar hazır:
- `index.html` (PWA shell — manifest + service worker bağlı)
- `manifest.webmanifest` (display: standalone, theme #F5F0E8)
- `sw.js` (shell cache + font stale-while-revalidate, API'ler bypass)
- `icon.svg` (512×512 Rc monogram, mercan zemin)
- `CNAME` (recla.app — GitHub Pages için)
- `vercel.json` (cache header'ları + Permissions-Policy)

### Seçenek A — Vercel (önerilen, en hızlı)

1. https://vercel.com → "Add New… → Project" → repo'yu import et (`uzayzihin/Recla`)
2. Branch: `claude/business-pwa-app-3Dvjt` (veya merge sonrası `main`)
3. Framework: **Other**, build command: **boş**, output: **`.`** (kök)
4. Deploy → `recla.vercel.app` URL alacaksın, hızlı test et
5. Project → Settings → **Domains** → `recla.app` ekle
6. Vercel sana iki DNS kaydı verir; domain registrar panelinde:
   - **A record** `@` → `76.76.21.21`
   - **CNAME** `www` → `cname.vercel-dns.com`
7. DNS yayılması 5-30 dakika; sonra `https://recla.app` Let's Encrypt sertifikasıyla açılır.

### Seçenek B — GitHub Pages (sıfır external account)

1. Repo Settings → Pages → Source: **Deploy from a branch**
2. Branch: `claude/business-pwa-app-3Dvjt`, folder: **`/ (root)`**
3. Save → 1-2 dakika sonra `https://uzayzihin.github.io/Recla/` aktif
4. Custom domain alanına `recla.app` yaz (zaten `CNAME` dosyası repo'da)
5. Domain registrar:
   - **A records** `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - **CNAME** `www` → `uzayzihin.github.io`
6. GitHub Pages'de "Enforce HTTPS" tikle (sertifika ~10 dakika)

### Seçenek C — Cloudflare Pages

1. Cloudflare Dashboard → Pages → "Connect to Git" → repo seç
2. Branch: `claude/business-pwa-app-3Dvjt`, build command boş, output `/`
3. Custom domain → `recla.app` (Cloudflare zaten DNS'i yönetiyorsa otomatik bağlanır)

### DNS özet tablosu (registrar'da neyi nereye)

| Host | Vercel | GitHub Pages | Cloudflare Pages |
|---|---|---|---|
| `@` (apex) | A → `76.76.21.21` | 4× A → `185.199.108.153`, `.109.153`, `.110.153`, `.111.153` | CNAME → `<proj>.pages.dev` (CF flatten otomatik) |
| `www` | CNAME → `cname.vercel-dns.com` | CNAME → `uzayzihin.github.io` | CNAME → `<proj>.pages.dev` |

### Doğrulama

```bash
# DNS yayıldı mı
dig +short recla.app
# HTTPS açıldı mı
curl -I https://recla.app
# PWA manifest erişilebilir mi
curl -s https://recla.app/manifest.webmanifest | head -3
# Service worker servis ediliyor mu (Content-Type: application/javascript)
curl -I https://recla.app/sw.js
```

### iPhone üzerinde test
1. Safari'de `https://recla.app` aç
2. Paylaş → "Ana Ekrana Ekle"
3. İkona dokun → status bar siyah translucent, URL bar yok, tam ekran açılmalı
4. Telefonu uçak moduna al, uygulamayı tekrar aç → service worker shell'i cache'ten getirir, uygulama yine açılır (online verilere ulaşmaz ama UI çalışır).

> Not: v3 prototip içeriği şu an mock. v1'in canlı moduna geçmesi için bir sonraki turda HTML içine Supabase JS client + auth + realtime subscription ekleyeceğiz (Supabase URL + anon key'i verince).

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
