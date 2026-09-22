# Teşhis formu — kurulum, canlıya alma, canlı sınama (`recla.app/teshis`)

Kaynak karar: `$/Bilinc/recla/KARAR-kurulum-form.md` (22 Eyl 2026, §a–§e). Bu dosya kararı
**koda** çevirirken ne yapıldığını, canlıya almak için operatörün hangi dış aksiyonları yapacağını
ve canlı kanıtın nasıl alınacağını (CLAUDE.md §3) anlatır. Hiçbir anahtar DEĞERİ bu dosyada yok.

---

## 1 · Zincir

```
sunum sayfası (artifact) ──link──▶ recla.app/teshis            teshis.html (3 zorunlu + 1 opsiyonel alan)
    └─POST /api/teshis                                         api/teshis.js (Vercel serverless, AYNI ORIGIN)
         └─POST https://n8n.recla.app/webhook/teshis-formu     x-recla-secret başlığı (TESHIS_WEBHOOK_SECRET)
              ├─ Supabase leads          owner = Recla · source = teshis_formu · status = qualified · telefonla dedupe
              ├─ Supabase iys_consents   channel = call / opt_in / manual  (+ kutu işaretliyse email / opt_in)
              ├─ Supabase events         teshis.form_received · teshis.notified (log_event, 0048)
              ├─ e-posta verildiyse      messages (kind = notice, queued, meta.html) ─▶ /webhook/send-mail (mail-outbound)
              └─ Resend                  operatöre "5 DAKİKA SAYACI BAŞLADI" (TESHIS_BILDIRIM_EMAIL, yoksa hello@recla.app)
Cal.com (15 dk etkinlik) ──webhook──▶ /webhook/cal-booking?k=<CAL_WEBHOOK_SECRET> ─▶ leads.status = booked + events
```

Sayfa üstünde onay ekranı **her hâlde** çıkar (e-postaya bağlı değil). Randevu butonu yalnız
`CAL_BOOKING_URL` tanımlıysa basılır; tanımsızsa ölü bağlantı yerine "saati aramada birlikte
seçersiniz" cümlesi çıkar (`eYc0AuQE`: ölü href dersi).

## 2 · Bu değişiklikle gelen dosyalar

| Dosya | Ne |
|---|---|
| `teshis.html` | Halka açık form sayfası. Sistem yazı tipi, sunum sayfasıyla aynı tasarım katmanı, koyu mod, bal küpü alanı, alan bazlı hata, onay ekranı, düşerse `0535 207 26 06` |
| `api/teshis.js` | Tek arka kapı. Doğrulama (telefon E.164), aynı-origin kapısı, hız sınırı, `N8N_WEBHOOK_URL` + gizli başlık, 502 genel hata |
| `vercel.json` | `/teshis → /teshis.html` rewrite (catch-all'dan önce) |
| `n8n-workflows/teshis-formu.json` | Yeni akış: kapı → lead/rıza/olay (tek sorgu) → metinler → (e-posta dalı) → bildirim → sonuç → yanıt |
| `n8n-workflows/cal-booking.json` | Yeni akış: paylaşılan anahtar → lead eşle → booked/qualified + olay |
| `n8n-workflows/mail-outbound.json` | 4 satır: `messages.meta.html` varsa Resend'e `html` de gider; footer + ret bağlantısı HTML'e de basılır ve `href` dolu mu diye **kontrol edilir**. `meta.html` yoksa davranış eskisiyle birebir |
| `iletisim.html` | D11 satırı: "Müşteri kaçağı teşhisi · recla.app/teshis · 5 dakika içinde telefon" |
| `sitemap.xml` · `robots.txt` | `/teshis` sitemap'te; `/api/` indekslenmez |
| `.env.example` · `n8n-workflows/README.md` | Ortam değişkeni adları ve akış tablosu |
| `test/teshis-api.test.mjs` | Külliyat: telefon eşleşen/eşleşmeyen 26 yazım, alan kuralları, handler senaryoları (405/415/403/400/413/429/500/502/200) |
| `test/n8n-yapi.test.mjs` | Tüm akışlar: JSON, bağlantı, `$('düğüm')` başvuruları, sır taraması; yeni akışlara özel şartlar |

## 3 · Canlıya alma sırası — dış aksiyonlar, operatör yapar

| # | Nerede | Ne | Not |
|---|---|---|---|
| 1 | n8n → Credentials → New → **Header Auth** | Ad: `Recla Teşhis Webhook Header Auth` · Name: `x-recla-secret` · Value: `openssl rand -hex 32` çıktısı (aynı değer Vercel'e girilir) | Host env gerekmez; n8n API ile de oluşturulabilir (`POST /api/v1/credentials`, type `httpHeaderAuth`) |
| 2 | n8n → Workflows → Import from File | `teshis-formu.json` → webhook düğümüne 1. adımdaki credential, Postgres düğümlerine `Recla Supabase Postgres` → **Activate** | Import sonrası `GET /webhook/teshis-formu` "not registered for GET" demeli (aktif işareti); anahtarsız POST → 403 |
| 3 | n8n → Import from File | `cal-booking.json` → Postgres credential bağla → Activate. Anahtarı `CAL_WEBHOOK_SECRET` **host env** ister (0055: `platform_flags` bilinmeyen anahtar kabul etmez); Cal.com açılınca girilir, o zamana kadar akış her çağrıyı `secret_not_configured` ile reddeder | Opsiyonel `TESHIS_BILDIRIM_EMAIL` de host env |
| 4 | n8n → mevcut "Recla - Mail Outbound" | Yeni `mail-outbound.json`'u içe aktar, eskisini devre dışı bırak | **Opsiyonel:** eski sürüm kalırsa onay e-postası düz metin gider, HTML gitmez; başka hiçbir şey değişmez |
| 5 | Vercel → Project → Settings → Environment Variables | `N8N_WEBHOOK_URL` = `https://n8n.recla.app/webhook/teshis-formu` · `TESHIS_WEBHOOK_SECRET` = 1. adımdaki **aynı** değer · `CAL_BOOKING_URL` (Cal.com açılınca) | Production **ve** Preview. Env değişikliği yeni deploy ister |
| 6 | GitHub | PR merge → Vercel `main`'i otomatik yayınlar | `/teshis` ve `/api/teshis` bu deploy ile açılır |
| 7 | Cal.com | Hesap · Google ile giriş · 15 dk etkinlik tipi · müsaitlik + Europe/Istanbul · Workflow 1 (onay e-postası) · Workflow 2 (1 saat önce hatırlatma) · Webhooks → `https://n8n.recla.app/webhook/cal-booking?k=<CAL_WEBHOOK_SECRET>` (Booking Created / Cancelled / Rescheduled) · Appearance renkleri `#` işaretsiz | `KARAR` §b7 prosedürü. Ücretsiz katman 1 kullanıcı. Etkinlik bağlantısı → Vercel `CAL_BOOKING_URL` |

## 4 · Canlı sınama — "canlıda görünüyor" kanıtı (CLAUDE.md §3)

| # | Adım | Beklenen |
|---|---|---|
| 1 | `curl -sI https://recla.app/teshis` | `HTTP/2 200` · `content-type: text/html` (bugün: 404) |
| 2 | `curl -s -X POST https://recla.app/api/teshis -H 'Content-Type: application/json' -d '{"ad":"A","telefon":"123","isletme":"B"}'` | `400 {"ok":false,"reason":"validation","hatalar":{"ad":…,"telefon":…}}` |
| 3 | `curl -s https://recla.app/api/teshis` | `405` · `Allow: POST` |
| 4 | Sayfada gerçek gönderim: ad · **kendi telefonun** · işletme (e-posta boş) | Onay ekranı: "Alındı, {ad}. {işletme} için teşhis sırasına girdin. Beş dakika içinde {telefon}…" |
| 5 | hello@recla.app (ya da `TESHIS_BILDIRIM_EMAIL`) gelen kutusu | Saniyeler içinde "Teşhis isteği: {işletme} · {ad} · {telefon}" · gövdede "5 DAKİKA SAYACI BAŞLADI" |
| 6 | Supabase SQL: `select short_id, contact_name, phone, business_name, source, status from leads where source='teshis_formu' order by created_at desc limit 3;` | 1 satır, `status=qualified`, telefon E.164 |
| 7 | `select channel, address, state, source, evidence_url from iys_consents where source='manual' order by created_at desc limit 3;` | `call · +90… · opt_in · manual · https://recla.app/teshis` |
| 8 | `select type, severity, payload from events where type like 'teshis.%' order by id desc limit 4;` | `teshis.form_received (info)` + `teshis.notified (info/warn)`; warn ise payload'da neden |
| 9 | Aynı telefonla ikinci gönderim | Onay ekranı yine çıkar; `leads`'te ikinci satır **yok**; `raw->'teshis_formu'` 2 elemanlı; bildirim konusunda "(tekrar)" |
| 10 | E-posta + İYS kutusu ile gönderim | `messages` 1 satır (`kind=notice`, `status` sent/blocked) · gelen e-postada konu `Bilgilendirme: {işletme} için teşhis saatin`, m.8/2 imza, `https://recla.app/ret.html/<64 hex>` bağlantısı **href dolu** (HTML görünümde de) · `iys_consents` email/opt_in |
| 11 | `send-mail` 422 döndüyse (`no_locked_offer`, `plan_requires_own_channel` …) | Form yine 200 + onay ekranı; e-posta gitmez; `events.teshis.notified` severity **warn**, `payload.email.reason` sebebi söyler. Sebep giderilene kadar onay e-postası kapalı, geri arama açık |
| 12 | Beş dakika içinde telefon | İnsan arar (Faz 1). Aramadan önce işletme adına açık kaynaklara bakılır |
| 13 | Yanlış anahtar denemesi: Vercel `TESHIS_WEBHOOK_SECRET`'i bozup gönder | Sayfa "Gönderilemedi (kod 502)… hemen ara: 0535 207 26 06"; n8n Header Auth 403 (akış hiç başlamaz); veritabanına satır **yok** |

Kanıt = 4, 5, 6 ve 10'un ekran görüntüleri; "kod doğru" kanıt değildir.

## 5 · Geri alma

| Katman | Nasıl |
|---|---|
| Vercel | `N8N_WEBHOOK_URL`'i kaldır → form `500 config` verir, sessiz "alındı" **demez**; ya da PR revert |
| n8n | `teshis-formu` / `cal-booking` akışlarını devre dışı bırak (webhook kaydı düşer) |
| mail-outbound | Eski `mail-outbound.json`'u yükle. Şema değişikliği yok |
| Supabase | Migration yok; yazılan satırlar `leads.source='teshis_formu'` ile ayırt edilir |

## 6 · Kararın koda çevrilirken çıkan sapmalar ve boşluklar (dürüstlük notu)

| Konu | Karar dosyası | Kodda ne oldu · neden |
|---|---|---|
| `0017_leads_tip` | "kaynak etiketi" sanılmış | 0017 `reader_claud_tip` = Reader Claud'un tek cümlelik tavsiyesi, lead tipi değil. Kaynak etiketi `leads.source = 'teshis_formu'` (0001'deki mevcut kolon) |
| `site_audits` (0074) | akışta yazılır | **Yazılmıyor.** Form site adresi almıyor (3 alan kuralı); denetim aracı (`recla_audit_site`) konsol içi tool, HTTP ucu değil. Lead Recla owner'ının altına düştüğü için konsoldaki mevcut denetim ona uygulanabilir |
| `cron-followup` (b6 adım 2) | aynı gün hatırlatma için yeniden kullanılır | **Kullanılamıyor:** akış `last_sent_at` 3 günden eski lead'leri seçiyor ve `Tanıtım:` önekli outreach taslağı üretiyor. Aynı gün hatırlatma Faz 1'de insan; sıra bildirim e-postasında yazılı |
| `call` rıza satırının state'i | belirtilmemiş | `opt_in`, `source=manual`, `evidence_url=https://recla.app/teshis`, `evidence_at=now()` — kişi aramayı kendisi istedi, kanıt bu. [ARAŞTIRILMADI 1] hukuk sorusu operatörde; kayıt her yoruma hazır |
| Onay e-postası kapısı | "gönderim kapısı hazır" | mail-outbound'un kapısı (`send_allowed`, 0073) **kilitli teklif** ister; Recla owner'da yoksa e-posta `no_locked_offer` ile engellenir. Form ve geri arama etkilenmez, `events` warn yazar. Canlıda görülecek (§4 adım 11) |
| Markalı HTML e-posta | sıfırdan kurulacak | mail-outbound yalnız `text` gönderiyordu; 4 satırlık geriye dönük uyumlu ek: `meta.html` varsa `html` de gider, footer HTML'e de basılır, ret `href` doğrulanır |
| Cal.com imza doğrulaması | [ARAŞTIRILMADI 7] | Yok; `?k=` paylaşılan anahtar. HMAC hesap açılınca ayrı iş |
| GA4 `form_submit` | [ARAŞTIRILMADI 5] | **Ölçüldü:** `index.html`'de `gtag` 0 eşleşme, GA4 yok. Sayım sunucu tarafında: `select count(*) from events where type='teshis.form_received';` |
| WhatsApp bildirim | [ARAŞTIRILMADI 6] | `wa-command` webhook'u n8n'de aktif ama `iletisim.html` "yakında" diyor; Faz 1 e-posta bildirimi |
| KVKK metni kapsamı | [ARAŞTIRILMADI 2] | `kvkk.html` §1.1 ad · e-posta · telefon · işletme adını sayıyor; forma özel satır yok, "iletişim formu" ifadesi genel. Operatör isterse tek cümle eklenir |
| `showSetupGuide` (index.html) | env adları rehbere eklenir | **Dokunulmadı:** CLAUDE.md §4 (index.html ayrı oturum). Adlar `.env.example` ve bu dosyada |
| Dil | — | Sayfa yalnız Türkçe. Sunum sayfasının EN sürümünden gelen okuyucu Türkçe form görür; EN form ayrı iş |
| SMS · sesli ajan | Faz 2 / kullanılmıyor | Yok |

## 7 · Bu oturumda ölçülenler (tahmin değil)

| Ölçüm | Sonuç |
|---|---|
| `n8n.recla.app` | canlı (`/healthz` ok); aktif POST webhook'lar: `send-mail` `enrich-lead` `wa-command` `resend-inbound` `resend-bounce` `lead-search`; kayıtsız: `teshis-formu` `cal-booking` `lead-pipeline` `channel-connect` |
| `recla.app/teshis` · `/api/teshis` | **404** (deploy öncesi) · `/hakkimizda` 200 (cleanUrls çalışıyor) |
| Migration'lar | 63/63 yalıtılmış PostgreSQL 16'da hatasız (38 tablo) |
| n8n SQL denetimi (`n8n_sql_denetimi.py`) | 46/46 sorgu geçti (yeni 4 + yamalı mail-outbound dahil) |
| SQL işlev testi (gerçek değerlerle, rollback) | yeni lead → tekrar (existed) → rıza ×2 → messages → cal booked → iptal → eşleşmeyen → owner yok: hepsi beklendiği gibi |
| Node testleri | `node --test test/teshis-api.test.mjs test/n8n-yapi.test.mjs`: 33 geçti, 1 todo (eski kusur: `mail-bounce.json` `$('Parse bounce event')` düğümü yok) |
| Vercel CLI · Supabase CLI | ikisi de oturumsuz; canlı DB'ye buradan erişim yok — §4 SQL'leri Supabase panelinden koşulur |
