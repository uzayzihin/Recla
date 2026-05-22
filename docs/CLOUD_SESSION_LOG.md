# Recla — Cloud Session Log (2025-05-17 → 2025-05-18)

> Bu dosya, Cloud Claude Code on the Web oturumumuzun kronolojik
> bir özetidir. Word-by-word transcript değil — ama her mesajın
> bağlamını, alınan kararı, sebebi ve yapılan commit'i içeriyor.
> Local Claude bu dosyayı okuyup ne konuştuğumuzu sırayla anlayabilir.
>
> Daha kompakt karar/persona özeti: `docs/PILOT_STATE.md`
> Local Claude pickup talimatları: `docs/LOCAL_PICKUP.md`

## Oturumun başlangıcı

Bu cloud session, daha önceki bir oturumun devamı olarak başladı.
İlk turlarda Recla'nın temel mimarisi, persona ve UX kararları zaten
yapılmıştı (chat_messages migration uygulandı, /chat endpoint canlı,
"selam" testi başarılı). Bu cloud session'da yaşananlar aşağıda
kronolojik sırada.

---

## Tur 1: Autonomous setup pivot

**Kullanıcı vizyonu (kritik):**
> "Kullanıcı recla.app'e girip Reader Claud içerisinde Recla robotuna
> sadece ürün ismi söylese bile, Recla robotu Reader Claud kullanıp
> Opus 4.7 ile research + web search + deep think yaparak internette
> derin araştırma yapar ve der ki: 'Recla Satış Robotu için plan
> çıkardım, onaylıyor musun?' Bitti."

**Kullanıcı kararı (plan kartında):**
> "Ben kullanıcının Reader Claud'dan daha iyi kurabileceğine inanmıyorum
> Recla'yı."

→ Plan kartında **TEK BUTON**: "Onayla & Çalıştır". Düzelt yok,
yeniden üret yok. Reader Claud zaten optimumu çıkarır (kullanıcı
domain expertise'inde Reader Claud'dan geride olabilir, özellikle
Reyhan gibi son kullanıcılar için).

**Yapılan:**
- Edge function'a `POST /onboard` endpoint eklendi (Opus 4.7 +
  extended thinking + web_search, structured JSON plan üretir)
- `POST /onboard/approve` endpoint (owners row'una plan yazar)
- Frontend send() fonksiyonu: `owner.icp` boş ise /onboard'a, dolu
  ise /chat'e yönlendirir
- Yeni SSE event: `plan_ready` → appendPlanCard() ile yapılandırılmış
  kart render
- CSS `.rc-plan` stilleri (Fraunces başlık, mono dark CTA, quote
  block mesaj şablonu için)

**Commit:** `21cf393` — Autonomous setup: owner says product, Recla
researches and plans

---

## Tur 2: Mimari terminoloji standardı

**Kullanıcı netleştirdi:**
> "Recla = Satış Robotu
> Recla Core = n8n
> Recla Control = Reader Claud
> gibi"

**Kabul edildi, plan dosyasında "Bilinen state (12)" olarak işlendi.**

| Katman | Karşılığı |
|---|---|
| Recla | SaaS/ürün adı, bütün |
| Recla Control | Reader Claud — Supabase Edge Function (Opus 4.7) |
| Recla Core | n8n workflow motoru (henüz host edilmedi) |

Bundan sonra: "Control katmanı canlı" / "Core katmanı bekliyor"
şeklinde konuşulacak.

---

## Tur 3: Şeffaflık prensibi

**Kullanıcı sorusu:**
> "Müşteri Recla.app ın çalıştığını nasıl anlayacak — whatsapp ına
> girdiğinde tanımadığı insanlara yazdığı sohbetleri mi görecek, ya
> da email adresinin sent kısmında mailleri mi görecek, ya da
> instagram adresinin mesajlarında insanlara yazılmış satış ve
> tanıtım mesajlarını mı görecek"

**Cevap → kural haline geldi:**
Kullanıcı Recla'nın gönderdiği her şeyi **kendi gözüyle, kendi
hesabında** da görmeli. "Fake çalışıyormuş gibi" hissi vermesin.

| Kanal | Kullanıcının native'inde görünme |
|---|---|
| WhatsApp | ✅ Kullanıcının WA Business app'inde (360dialog Cloud API) |
| Email v1 (Resend) | ⚠️ BCC kullanıcıya workaround |
| Email v1.5 (Gmail API) | ✅ Kullanıcının Gmail Sent'inde |
| Instagram DM | ✅ Kullanıcının IG inbox'ında |

Plan dosyasında "Bilinen state (13) — ŞEFFAFLIK PRENSİBİ" olarak
işlendi.

---

## Tur 4: Hibrit Claude (Core'da hangi model)

**Kullanıcı sordu:**
> "Reader Claud claude içeriyor — Recla Core da claude içeriyor mu
> yani n8n içinde de claude var mı ya da hangi agent var"

**Açıklama:**
Şu an Recla Core'da Claude YOK (n8n henüz yok zaten). Planlanan
v1.5+ hibrit:

```
Recla Control:
  Opus 4.7    → kullanıcı konuşması, plan üretimi, deep research
  Sonnet 4.6  → mesaj draft (batch, owner anayasası inject)
Recla Core (n8n):
  Haiku 4.5   → lead skorlama, intent classification, takip
```

Maliyet etkisi (100 müşteri):
- Hepsi Opus: $1500/ay
- Hibrit: $400-600/ay
- Agresif (mostly Haiku): $150-250/ay

---

## Tur 5: BYOB tier modeli + "Opus her yerde" kararı

**Kullanıcı dedi:**
> "Ya isteyen adam parasını basıp kullansın bro ya. İstemeyende para
> vermeden kullansın bro."

**Üç tier kararlaştırıldı:**

| Plan | Model dağılımı | Anthropic faturası |
|---|---|---|
| Free / BYOB | Kullanıcı kendi key + model seçer | Kullanıcı öder |
| Pro | Opus + Sonnet hybrid | Kullanıcı öder |
| Business | Opus her yerde | Kullanıcı öder |

**Kullanıcı ayrıca:**
> "Opus 4.7 her yerde deepthink websearch research bunlar açıkken
> opus 4.7 her yerde olmalı ki Recla gerçekten satış yapabilsin.
> Adam için lead skorlama gibi ucuz görevleri opus 4.7 ye vermezsek
> yine iyi olmaz ki."

→ v1 pilot için `MODEL_LIGHT` default = `claude-opus-4-7` yapıldı
(daha önce `claude-sonnet-4-6` idi). Env var ile override edilebilir.

**Commit:** `f18bb2a` — Pilot: Opus 4.7 everywhere (owner's call)

---

## Tur 6: Persona — "Hocam" → "Usta" → HİTAP YOK

**İlk istek:**
> "Hocam lafını yok et Recla. Usta diyebilir."

**Yapıldı (commit `b104310`):** chatSystem ve ONBOARD_SYSTEM'a
HİTAP KURALI eklendi: sadece "usta", esnaf/saha dili.

**Kullanıcı sonra revize etti:**
> "Ya sürekli usta deme, çok nadir. Neden zaten Recla kullanıcılarına
> bir şey ile hitap ediyorsun ki — hitap yok. Ürüne odaklan,
> ürününüz falan diye konuş."

**Final kural (commit `30f031c`):**
- "Hocam", "usta", "kanka", "abi" hepsi YASAK
- "Usta" sadece çok nadir kritik vurgu istisnası
- "Siz" profesyonel dili
- Ürüne/işe seslen: "ürününüz", "satışlarınız", "lead'leriniz"

Persona kuralı kalıcılaştı, PILOT_STATE.md'de "Ton kuralları"
bölümünde işlendi. Frontend hard-coded 3 yer ("Ne satıyorsunuz?",
"siz" form, post-approve mesaj) güncellendi.

---

## Tur 7: CORS fix + Chats routing fix

**Smoke test:**
Kullanıcı drawer "Recla" → açılan Chats screen'de
"Sohbetler yüklenemedi: Load Failed" hatası.

**Tanı 1:**
`/chat/sessions` GET çağrısı CORS preflight'ı tetikliyordu
(Authorization + apikey + Content-Type custom header'lar). Edge
function OPTIONS handler'ı yoktu, json() helper'ı da CORS
header'larını eklemiyordu.

**Fix (commit `e494d70`):**
- `CORS_HEADERS` constant
- json() helper artık CORS header'larını ekliyor
- Deno.serve başında OPTIONS preflight handler (204 + headers)

**Smoke test ikinci hata:**
Aynı endpoint'te `HTTP 400: {"error":"content (string) required"}`.

**Tanı 2:**
Dispatcher'da `path === "chat"` koşulu `/chat/sessions`'tan ÖNCE
çalışıyordu. handleChat body'de content olmadığı için 400 atıyordu.

**Fix (commit `e15346e`):**
- `/chat/sessions` check `/chat` check'ten ÖNCE
- `/onboard/approve` check `/onboard` check'ten ÖNCE
- Özel route'lar ata-route'lardan önce

---

## Tur 8: UI Claude-iPhone tarzı palet + geometri

**Kullanıcı istedi:**
> "Renklerimizi ve geometrimizi güzelleştir, Claude iPhone gibi
> istiyorum."

Karşılaştırma screenshot'u: Claude iPhone'da daha cool gri-beige,
near-invisible hairlines, rounder corner radius, soft composer pill.

**Değişiklikler (commit `6c758d3`):**

Palet:
- `--bg`: #F5F0E8 → #F3EFE7 (cooler)
- `--surface`: #FBF8F2 → #FAF7F1 (brighter)
- `--ink`: #1F1B16 → #1A1714 (deeper contrast)
- `--muted`: #7A7268 → #8A8278 (lighter)
- `--hairline`: 0.08 → 0.06 alpha (nearly invisible)

Geometri:
- Yeni token: `--radius-item: 14px`, `--shadow-soft`, `--shadow-pill`
- `--radius-msg`: 20 → 22
- `--radius-card`: 16 → 20

Drawer:
- Panel: 320 → 330px, rounded right corners (24px)
- Header: Fraunces 22 → 24px
- Rows: radius 10 → 14, daha yumuşak active state

Composer:
- Yeni `.rc-comp-inner` wrapper (pill 24px radius, soft shadow)
- + ve mic chips: border yok, transparent default, tonal hover
- Send button: 32 → 34px, snappier active

---

## Tur 9: Onboard hardening (plan onayı işlemiyor sorunu)

**Kullanıcının gözlemi:**
> "Sohbet açıyorum sürekli yeni yeni, ama Recla ya basınca açılan
> chats sayfasında gözükmüyor en eskisi var bir tane o gözüküyor."

**Tanı SQL ile:**
- `owners.icp = NULL` (plan onayı işlememiş)
- Tek chat_session: "Eski sohbet" (backfill'den)
- 5 chat_message, hepsi backfill öncesi "selam"lar
- Yeni session hiç yaratılmamış

**Sonuç:**
Kullanıcı plan kartını ya hiç görmedi ya gördüğünde onaylama başarısız
oldu. Olası kırılma noktaları:
1. Reader Claud'un JSON code-block formatı strict regex'le uyuşmuyor
2. handleOnboardApprove'da boş update objesi 500 atıyor
3. plan.icp.demographic boşsa owners.icp set edilmiyor

**Fix (commit `39170a5`):**

Plan parse:
- 3-fallback regex: ```json fence → ``` fence → en büyük {…} blok
- İlk parse-able candidate kazanır
- Parse error mesajı verbose

owners update:
- icp her zaman dolduruluyor — plan thin gelirse
  "<business> müşterileri" floor değeri
- tone + package_summary için de safe default
- Server response'unda `icp` döndürülüyor
- Frontend cache `RECLA.owner.icp` server'dan mirror

---

## Tur 10: Fake "kuruldu" mesajının kaldırılması + gerçek Places integration

**Kullanıcının patladığı an (haklı):**
> "Konu mesajda ne yazdığı değil — konu senin fake bişiler üretip
> çalışmayacak bir şeye utanmadan kuruldu diyebilmen sorun.
> Tiyatroyu bırak. Gerçek aksiyon al ve geliştir şu Recla.app ı
> Reader Claud u ve Recla Core u."

**İki gerçek değişiklik (commit `c654163`):**

1) `recla_search_leads` artık n8n'e POST yerine **doğrudan Google
   Places API v1**'i çağırıyor:
   - POST https://places.googleapis.com/v1/places:searchText
   - X-Goog-Api-Key header, FieldMask ile sadece gereken alanlar
   - Sonuçları leads schema'sına map: place_id, phone, website,
     district (addressComponents'ten), raw payload
   - Heuristic score: rating (3.5/4.0/4.5 eşikleri) + review count
     (10/30/100) + website yoksa +25 + phone varsa +20, max 100
   - Upsert by (owner_id, place_id) — re-run dup yapmaz
   - Top 5 skorlu lead'i geri döndürür
   - `GOOGLE_PLACES_API_KEY` env yoksa açık hata: "secret eklenmesi
     gerek" — n8n bağımlılığı kaldırıldı

2) Post-approve mesajı sahte vaadi keser:
   - Eski: "Recla kuruldu, satışa başla — İlk 5 lead'i ara
     diyebilirsiniz." (n8n yokken çalışmaz)
   - Yeni: "Plan kaydedildi. Şimdi ne yapmak istersiniz? Lead
     aramaya hazır olmak için Google Places API key'i Supabase
     secrets'a eklenmiş olmalı — eklendiyse 'İlk 5 lead'i ara'
     yazın, gerçek arama başlasın."

`recla_send_batch` ve `recla_send_reply` hala 360dialog'a proxy'leniyor
(360dialog yokken gerçek hata atıyor, fake "gönderildi" değil). v1.5'te
WhatsApp deep-link veya 360dialog wiring ile çözülecek.

---

## Tur 11: Cloud → Local geçiş hazırlığı

**Kullanıcının sorusu:**
> "Locale geçmek istiyorum ama bu chatten devam edebilecek miyiz?"

**Cevap stratejisi:**
- Repo + Supabase + Vercel zaten persistent (git'te / DB'de / Vercel'de)
- Cloud sandbox'ın kendi plan dosyası container'da → kayboluyor
- Çözüm: plan dosyasını repo içine kopyala + pickup talimatları yaz

**Yapılan (commit `a87ad65`):**
- `docs/PILOT_STATE.md` — 68KB, plan dosyasının tamamı (kararlar,
  persona, terminoloji, mimari, kalan işler)
- `docs/LOCAL_PICKUP.md` — kurulum + ilk mesaj template

---

## Tur 12: Local kurulum + Claude Max + iki hesap netleştirmesi

**Kullanıcının Mac'te kurulum adımları:**
1. `curl -fsSL https://claude.ai/install.sh | sh` → Claude Code 2.1.143
2. PATH ayarı: `echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc`
3. `claude` çalıştırdı → browser auth ile `uzayzihin@gmail.com`

**İki hesap kimliği (3 ay netleştirildi):**

| Hesap | Nerede | Süre |
|---|---|---|
| **uzayzihin@gmail.com** | Claude Code (Max), GitHub, Supabase, Vercel | KALICI |
| **intentionalreader@gmail.com** | Google Cloud Console (3 ay trial), Recla SaaS test owner | ⏳ 3 AY |

**Sonuç:**
intentionalreader 3 ay sonra giderse:
- Owners row + leads + chat_sessions + chat_messages CASCADE silinir
- Google Places API key intentionalreader'ın projesinde → trial bitince iptal

**3 seçenek:**
A) Pilot'u baştan uzayzihin ile yap
B) Şu anki testi intentionalreader ile bitir, sonra yeniden kur
C) 3 ay sonra owners.auth_user_id UPDATE ile migrate et (en pratik)

Şu anki test devam ediyor — karar 3 ay sonra.

---

## Tur 13: Mac terminal'de git pull + edge function deploy

**Kullanıcı Mac'te çalıştırdı:**
```
cd ~/Recla && git pull origin main && supabase functions deploy claude-proxy --no-verify-jwt --project-ref ksbxeauuxzcwsccfjgpc
```

**Sonuç (kullanıcının terminal çıktısından):**
- Pull: `39170a5..a87ad65`, claude-proxy/index.ts dahil 5 dosya güncellendi
- Deploy: `Deployed Functions on project ksbxeauuxzcwsccfjgpc: claude-proxy`
- Docker uyarısı: sadece lokal test için gerekir, deploy etkilenmedi
- Supabase CLI güncellemesi mevcut: v2.98.2 → v2.99.0 (önemsiz)

**Plugin Recommendation:**
Local Claude Code "Supabase MCP plugin yüklemek ister misin" diye
sordu. Bu plugin Claude'a DB sorgu, secret set, migration'ı doğrudan
terminal'den yaptırır (Dashboard manuel iş yok).

3 seçenek: 1) Yes install, 2) No, 3) No don't show again.

Önerim: 1 — Recla pilot'unda SQL/secret/migration sürekli olacak,
plugin Dashboard manuel işini bypass'lar.

---

## Cloud session'da yapılan tüm commit'ler (kronolojik)

```
21cf393  Autonomous setup: owner says product, Recla researches and plans
f18bb2a  Pilot: Opus 4.7 everywhere (owner's call)
b104310  Persona hitap: "usta", "hocam" yok
30f031c  Persona: hitapsız profesyonel "siz" dili
e494d70  CORS fix: OPTIONS preflight + headers on JSON responses
6c758d3  UI: Claude-iPhone palette + geometry pass
e15346e  Routing: /chat/sessions before /chat, /onboard/approve before /onboard
39170a5  Onboard hardening: tolerant JSON parse + always-write owners.icp
c654163  Real action: recla_search_leads → direct Google Places, no fake banner
a87ad65  docs: PILOT_STATE + LOCAL_PICKUP for cloud → local handoff
```

Plus bu log dosyası bir commit daha eklenecek.

---

## Local'de kalan işler (önem sırasıyla)

1. **Supabase plugin yüklenmesi** (eğer 1 seçildiyse) + PAT girişi
2. **GOOGLE_PLACES_API_KEY** Supabase secret'a eklenmesi
   - Google Cloud Console'da Places API enable
   - Key oluştur
   - `supabase secrets set GOOGLE_PLACES_API_KEY=... --project-ref ksbxeauuxzcwsccfjgpc`
3. **iPhone test:** recla.app → "Kadıköy tavukçu ara" → gerçek lead
   listesi gelmeli, leads tablosuna düşmeli
4. **SQL doğrulama:** `select * from leads where owner_id = ...`
5. **Recla_send_batch için 360dialog wiring veya WhatsApp deep-link**
   geçici çözüm (kullanıcının 360dialog hesabı + Meta onayı 2-5 gün)
6. **Recla Core (n8n):** Railway/Render'da host, workflow'lar import
   (v1.5'te lead scoring + cevap intent + takip için Haiku ekle)
7. **Drawer "Sohbetler" listesi:** CORS + routing fix sonrası test
8. **Multi-channel:** Email (v1.5), Instagram (v1.5+ Meta App Review)

---

## Kullanıcı'in cümlelerinden kalıcı kurallar (özet)

- "Recla = Satış Robotu, Recla Core = n8n, Recla Control = Reader Claud"
- "Recla'yı kullanıcının Reader Claud'dan daha iyi kurabileceğine inanmıyorum"
- "Opus 4.7 her yerde olmalı ki Recla gerçekten satış yapabilsin"
- "İsteyen parasını basıp kullansın, istemeyene ücretsiz olsun"
- "Hocam lafını yok et... hitap yok, ürüne odaklan, ürününüz falan diye konuş"
- "Renkleri ve geometrimizi güzelleştir Claude iPhone gibi istiyorum"
- "Tiyatroyu bırak, gerçek aksiyon al ve geliştir"
- "Kullanıcı Recla'nın gönderdiği her şeyi kendi gözüyle de görmeli"

Bu kurallar PILOT_STATE.md'de dağılmış halde, tek bakışta görmek
istersen burada.
