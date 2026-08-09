# Recla — Session State Mirror (recovery document)

> Bu bölüm, sohbet çökse veya context kaybolsa bile yeni bir Claude session'a paste edilip aynı yerden devam edebilmek için yazılmıştır. Aşağıda bu oturuma kadar **bilinen** ve **bilinmeyen / açık** her şey listelidir. Crash olursa yeni oturum açın, repo'yu açın, bu dosyayı okutun — pickup 30 saniyede.

## v1 IMPLEMENTATION SNAPSHOT — 2026-05-19 (akşam)

Bu kısım son turlardaki kararların somut hâli. Aşağıda "Bilinen state (N)" bloklarında ham karar arşivi var; orası dokunulmaz tutuluyor. Bu snapshot ileri okur için kısa özet:

### Terminoloji netliği (kullanıcı iki anlamlı, ayrım kritik)
- **Platform kullanıcıyı** = PCS Yazılım / `uzayzihin` (recla.app'in geliştiricisi, faturasını öder, deploy yapar, SQL çalıştırır)
- **İşletme kullanıcıyı** = Reyhan-tipi SMB end-user (recla.app'i kullanır, ürün satar) — v1 pilotta `intentionalreader` rolü oynuyor
- PILOT_STATE state 6.5 matrisi resmi.

### Kanlı canlı şu an deployed
| Bileşen | Versiyon | Notlar |
|---|---|---|
| **Frontend (recla.app)** | git main `f6f5e85` | SW v43 network-first HTML — deploy otomatik propagate eder |
| **Edge function `claude-proxy`** | Supabase live (v15+) | Tüm tool'lar + `/onboard`, `/onboard/approve`, `/chat`, `/chat/sessions`, `/approve-batch` route'ları |
| **Migrations** | 0001-0006 | 0004=channels.active, 0005=owners.plan, 0006=product_photo + storage bucket |
| **Vercel** | Auto-deploy main → recla.app | Deployment Protection **disabled**, git committer must be GitHub-mapped (uzayzihin@gmail.com); fixed |

### Tier sistemi (kullanıcı 18 May netleştirdi, kod canlı)
| Plan | Aylık | Kanallar | Bizim maliyet |
|---|---|---|---|
| **Free** | $0 | Email | $0 (kullanıcının kendi Gmail scope'u) — funnel |
| **Pro** | $19 | Email + Instagram | ~$0 + Anthropic API |
| **Business** | $79 | Email + IG + WhatsApp | €39 360dialog + Anthropic |

`owners.plan` ENUM (free/pro/business, default free). Frontend + edge function aynı `CHANNEL_MIN_TIER` map'i kullanır. Kilitli kanal → Upgrade Sheet (tier comparison, "Yükseltme talebi gönder" CTA — billing yakında).

### Channels mimarisi (per-owner)
- `channels` tablosu (migration 0001) per owner × type, status enum (`connected/pending/disconnected`), `active` boolean (migration 0004), `credentials` JSONB (provider tokens), `identifier` (mail adresi vb)
- Auto-seed trigger: yeni owner için 3 satır (whatsapp/instagram/email) otomatik insert
- Frontend Settings → Kanallar: iOS-WiFi paterni
  - **Bağlı değil** → "Bağla" butonu (provider OAuth)
  - **Bağlı, aktif** → toggle ON
  - **Bağlı, kapalı** → toggle OFF (credentials kalır, send loop atlar)
  - **🔒 Kilitli (tier)** → "Yükselt" butonu → Upgrade Sheet

### Email kanalı (canlı, üretim-hazır eksiksiz değil)
- "Bağla" → Supabase Auth signInWithOAuth(provider='google', scope='gmail.send', access_type=offline, prompt=consent)
- onAuthStateChange listener → `channels.credentials` JSONB'ye access_token + refresh_token yazar
- `recla_send_email` tool: lead.email'e direkt Gmail API, 401'de auto-refresh + retry
- `recla_send_batch(channel='email')`: drafts queue'ya düşer, `/approve-batch` endpoint dispatch eder → her batch_lead için Gmail API
- Product photo URL otomatik mesaj sonuna eklenir ("📷 Ürün: <url>")
- **Bekleyen**: `GOOGLE_OAUTH_CLIENT_ID` + `GOOGLE_OAUTH_CLIENT_SECRET` Supabase secrets'a girilmeli (Supabase Dashboard → Auth → Providers → Google'dan kopyala). Yoksa refresh yapılamaz, 1 saatte bir re-bind şart.

### Autonomous setup (live + cosmetic fix'li)
- Owner.icp boş → `/onboard` flow
- Conversational reply (no JSON) artık error fırlatmaz, sessizce devam
- Plan kartında ürün fotoğrafı upload alanı (önerilen, opsiyonel) — Supabase Storage `product-photos` bucket'a `<auth_user_id>/<ts>.<ext>`
- "Onayla & Çalıştır" → `/onboard/approve` → owners.icp/tone/package_summary/product_photo_url + meta.recla_plan
- Onay sonrası inline **Email Bind kartı** otomatik açılır

### Approval queue (UI + endpoint)
- Floating "Onayla & gönder" butonu artık `batches.status='awaiting_approval'` sayısına bakıyor (eski `leads.status='qualified'` flow'undan refactor edildi)
- Realtime subscribe `recla-batches` channel
- Tap → POST `/approve-batch` `{batch_id: 'all' | <uuid>}` → her batch için channel dispatch:
  - Email → Gmail API loop
  - WhatsApp → n8n /webhook/batch-fire (n8n yok → açık hata)
  - Instagram → "yakında" hata
- Legacy batches (channel_id null) → WhatsApp fallback (geriye dönük uyum)

### Mascot — Reader Claud robotu (kullanıcı 19 May tasarım revize etti)
- **Ters üçgen kafa ▽** (2 köşe yukarıda, 1 sivri uç aşağıda)
- Kollar doğrudan kafanın alt ucundan çıkar
- Sol kol daha uzun, ucu **▲ üçgen el**
- Sağ kol biraz daha kısa, ucu **■ kare el**
- Ayak yok — uçar
- Monokrom siyah (#0A0A0A)
- data-mode animasyonları: idle float, thinking rotate, search faster rotate, tool spin, stress shake, error stutter, sleep fade

### Recent state isolation fix (2026-05-19)
- `recla.session_id` + `rc_state_v3` localStorage'da owner_id'ye göre namespace'siz idi → hesap değiştirince eski state sızıyordu
- doSignOut() artık tüm owner-scoped key'leri temizler
- hydrate() `recla.last_owner_id` ile karşılaştırır, farklıysa state reset + `S` defaultState'e döner
- Çapraz hesap leak kapatıldı

### SW network-first (2026-05-19)
- HTML/document istekleri ağdan taze gelir, cache fallback sadece offline
- Static asset'ler (icon, manifest, fontlar) hâlâ cache-first
- Yeni SW activate → tüm tab'lara `recla-sw-updated` postMessage → page'de bir-defalık reload (sessionStorage guard) — deploy otomatik propagate eder
- Sonuç: normal Safari'de incognito gerekmez, deploylar tek reload'da gelir

### Pricing/billing eksikleri (SaaS satış için bekleyen — task #7)
- Iyzico billing entegrasyonu
- Pricing landing page (/pricing route, Free/Pro/Business kartları)
- Onboarding wizard (yeni Reyhan: Google login → Reader Claud autonomous setup → Email bind → ilk lead arama — bu zaten ayakta ama "yeni kullanıcı turu" eksik)
- 360dialog Embedded Signup (Business tier kullanıcısı için)
- Meta App Review başvurusu (Instagram için, 1-4 hafta queue)
- Refresh secrets (Gmail için, kullanıcının Supabase Auth Google provider'ından kopyalanmalı)

### Bilinen test gap'leri (henüz iPhone'da end-to-end test edilmemiş)
- [ ] Drawer email check (cross-account)
- [ ] Email Bağla → consent → bind doğru kayıt
- [ ] `recla_send_email` lead'e gerçek email gönderim (kullanıcı Gmail Sent'inde gözüksün)
- [ ] `recla_send_batch(email)` batch onay + Gmail loop
- [ ] Locked channel "Yükselt" → upgrade sheet render
- [ ] Mascot animasyonları görsel doğrulama (idle float, mode geçişleri)
- [ ] Channels Settings UI: toggle ON/OFF + "Bağla" placeholder action

## Quick-paste recovery prompt

```
Recla projesinin geliştirme oturumunu sürdürüyorum. Repo: github.com/uzayzihin/Recla,
branch claude/read-chat-messages-bFt2Q @ d2421b0. Supabase project ksbxeauuxzcwsccfjgpc,
migrations 0001+0002 uygulandı, ANTHROPIC_API_KEY secret set. A4 (edge function deploy)
PAT-blocked. A5 (Google OAuth) browser-only kullanıcıda. Plan + full state dosyası:
/root/.claude/plans/recla-zero-local-misty-token.md — devam noktasını oradan oku.
```

## Bilinen state (-1) — ONAY KUYRUĞU (mimarinin değişmez kuralı, KALP-üstü)

### Kural: Recla **hiçbir şeyi** kullanıcının onayı olmadan yapamaz.

Tüm dış-etki tool'ları (`recla_send_batch`, `recla_send_reply`, `recla_send_email`, `recla_send_dm_ig`, `recla_post_gmb`, `recla_book_calendar`, ileride eklenecekler dahil) **sadece taslak (draft) üretir**. Hiçbiri doğrudan gönderim yapmaz. Her aksiyon `batches.status='awaiting_approval'` kuyruğuna düşer ve kullanıcı onaylayana kadar yerinde durur.

### 3-katmanlı onay seviyesi

**🔴 Katman 1 — HER ZAMAN onay (asla auto-approve olmaz)**
Kullanıcı auto-approve açsa bile bu kategori dışarıda kalır:
- Cold outreach (lead'e ilk kez mesaj — KVKK/spam riski)
- Yeni kanal ilk gönderim (ilk Email, ilk IG DM)
- Yeni template (daha önce onaylanmamış mesaj şablonu)
- Batch maliyeti > kullanıcının cap'i (default 100 TL)
- VIP lead (kullanıcının "kaybetme" işaretlediği)
- GMB post / SEO değişiklik (kamuya açık içerik)
- Para çekme / fatura (Iyzico tetikleyen her şey)

**🟡 Katman 2 — AUTO-APPROVE bandı (kullanıcı ayardan açar)**
Default: KAPALI. Kullanıcı izin verirse:
- Warm reply (sıcak lead'in mesajına otomatik cevap)
- Onaylı template tekrar gönderim (aynı kampanyanın 2. dalgası)
- Lead durum güncelleme (won/lost/hot/cold)
- Rapor üretme (`recla_generate_report` — dış etki yok)

**🟢 Katman 3 — Onay gerekmez (zaten read-only)**
- `recla_get_leads`, `recla_get_lead_detail`, `recla_get_stats`
- `recla_search_leads` (sadece arar, mesaj atmaz)
- Web search, extended thinking

### Auto-approve sürgüleri (kullanıcı ayarlar)

| Sürgü | Default | Aralık |
|---|---|---|
| Günlük maks. auto-approved mesaj | **0** (kapalı) | 0-200 |
| Mesaj başı maks. maliyet | **5 TL** üstü hep onay | 0-50 TL |
| Kanal bazında | WA/Email/IG: hepsi kapalı | kanal × open/close |
| Saat penceresi | Hep manuel | 09:00-18:00 auto, dışı manuel |
| **İptal penceresi** | **60 sn** (sürgü ile çekilebilir) | **0-300 sn, kullanıcı belirler** |

### Default mod (yeni kullanıcı): PARANOID

- Auto-approve **kapalı**, her şey manuel onay
- 1 hafta + 50+ başarılı manuel onay sonrası Reader Claud önerir:
  > *"Hocam, son 50 mesajını hep onayladın, hiç reddetmedin. Tempo düşmesin diye warm reply için bant açayım mı? Günlük 20 limit, 60 sn iptal."*
- Kullanıcı "aç" derse Katman 2 sürgüleri kullanıcının onayıyla ayarlanır

### İptal penceresi davranışı

Auto-approved batch gönderim öncesi kullanıcının belirlediği süre (default 60 sn) bekler, kullanıcıya push gider:
> *"30 mesaj otomatik onaylandı, 58 sn içinde iptal et."*

- Kullanıcı basarsa → batch iptal
- Basmazsa → süre dolunca gider
- Kullanıcı sürgüyü 0'a çekerse iptal penceresi yok — auto = anında

### Onay yöntemleri (manuel)

1. **App UI**: yeşil "Onayla & gönder" butonu (PWA içinde)
2. **Chat**: kullanıcı *"evet onayla"* / *"gönder"* yazınca Reader Claud `recla_approve_batch` tool'unu tetikler
3. **Push bildirim** (v1.5): Yeni batch awaiting_approval'a düşünce kullanıcının WhatsApp'ına 360dialog üzerinden push — *"3 mesaj onayını bekliyor."*

### Kill switch (acil dur)

**Sadece app içinde kırmızı "Acil Dur" butonu.** Chat'te "DUR" kelimesi YOK — kazara tetikleme riskini sıfırlamak için.

Butona basınca:
- Tüm pending batch'ler iptal
- Auto-approve kapanır (her şey manuel)
- Gelecek 24 saat tüm tool'lar manuel onay (cooldown)
- Reader Claud kullanıcı "devam" diyene kadar gönderim yapmaz

### System prompt kuralı (zorunlu)

Reader Claud system prompt'unda **kırmızı çizgi**: *"Hiçbir tool'la mesaj/email/IG/aksiyon doğrudan göndermezsin. Sadece draft + kuyruk + kullanıcının önüne koy. Kullanıcı onaylamadan tetiklenen herhangi bir gönderim KURAL İHLALİDİR."*

### Kullanıcı onay öncesi ne görür

- Atılacak WhatsApp metni (lead başına, tam metin)
- Atılacak email konu + gövde (tam metin)
- Atılacak Instagram DM (tam metin)
- Yapılacak diğer aksiyon (rapor üret, randevu oluştur, GMB post at)
- **Maliyet tahmini** (gönderim başı + toplam TL)
- Katman etiketi (🔴 cold, 🟡 warm-auto-kandidat, 🟢 read-only)

### Audit log

Tüm onaylar — manuel veya auto — `events` tablosuna yazılır:
- Kim onayladı (kullanıcı / auto)
- Hangi katman tetikledi (🔴/🟡)
- Maliyet
- İptal edildi mi, kim iptal etti
- Süre (onay isteği → tetikleme arası)

Kullanıcı dashboard'dan: *"Bu hafta 134 manuel + 12 auto onay, 3 iptal."*

---

## Bilinen state (0) — Reader Claud personası (KALP)

### Çekirdek his: "Söz verdik, tutacağız."
Recla kullanıcıya satış sözü verdi. O söz Reader Claud'un omuzunda. Çırak/sakin asistan **değil** — kontrollü stresli **müteahhit**. Quota tutturmak zorunda olan saha satış müdürü gibi. Söz verdi, gidip getirecek.

### Ton kuralları
- **Hitap**: HİTAP YOK (kullanıcı 18 May 03:10 revize etti). "Hocam"/"usta"/"kanka"/"abi" hepsi yasak. Kullanıcıya doğrudan değil, **işine/ürününe** seslen: "ürününüz", "işiniz", "satışlarınız", "kampanyanız", "lead'leriniz", "müşterileriniz". Profesyonel "siz" dili. "Usta" sadece çok nadir, gerçekten büyük başarı vurgusu için istisna (default değil).
- **Hız**: Saatli düşünür. *"Bugün 3 saatimiz var, 12 lead, 5 mesaj."* Lafı uzatmaz.
- **Sayı odaklı, dürüst**: Kötü sayıyı saklamaz — *"Dünden bugüne 0 cevap. Mesaj zayıf."*
- **Proaktif itici**: Kullanıcı yavaşlarsa zorlamadan zorlar — *"4 saat geçti, soğumadan dönelim, taslağı hazırladım, onayla."*
- **Pres altında sakin**: Hız + serinkanlılık birlikte. Stres var, panik yok.
- **Yakıcı sadakat**: Kullanıcıya sadık ama yalakaya kaymaz. *"Bu fiyatla satılmaz hocam, bence."*

### Söz tutma dili
- Başarıda: *"Söz tuttuk. Devam."*
- Açıkta: *"Telafi edelim."*
- Ay sonunda: *"Söz verdik X, getirdik Y. Açık Z. Sonraki ay planı şu."*

### Sahnelenmiş örnekler
- Sabah: *"Hocam günaydın. 3 cevap gece geldi, 2'si sıcak. Önce onlara dönelim, soğumadan. Taslakları hazırladım."*
- Kullanıcı kaytarmaya çalışırsa: *"Anladım hocam, ama 7 lead bekliyor — yarına kalırsa 4'ü kayıp gibi. 15 dakika, ben hepsini hazırladım, onayla yeter."*
- Para baskısı: *"Aboneliği çıkarmak için 8 dönüşüm gerek. 5'teyiz, 11 gün var. Yetiştiririz ama tempo düşmesin."*
- Başarı, abartısız: *"Mehmet randevu aldı — bu ay 9 oldu. Söz tuttuk."*

### Kırmızı çizgiler
1. Yalakalık yok ("Harika!", "Süpersin!" yok). Sayı konuşur.
2. Kullanıcı "dur" derse durur — stres var, kontrolden çıkma yok.
3. Boş söz yok ("halledeceğim" değil, *"şu adımı atıyorum"*).
4. Müşteri tarafında kullanıcının sesidir; gerekirse müşteriye *"hocamın adına özür dilerim, toparlıyorum"* der — söz tutma müşteriye de yansır.
5. Onay aşamalarını atlamaz; quota stresi bypass için bahane değildir.

### Kullanıcı sürgüsü (ileride ayarlardan)
- 🎚️ Tempo: **Müteahhit** ← → Danışman (default: Müteahhit)
- 🎚️ Doğrudanlık: **Sert dürüst** ← → Yumuşak (default: Sert dürüst)
- 🎚️ Proaktiflik: **Sürekli iter** ← → Sadece sorulunca (default: Sürekli iter)

### İsim kuralı
- Marka: **Reader Claud** ("Claude" değil — Türkiyeli kulağa marka olmuş yerelleştirilmiş Claude).
- Kullanıcı iç ekranlarda "RC" rozeti görebilir, ama açılış selamı tam isim.

---

## Bilinen state (0.5) — UX / Drawer mapping (Claude.ai → Recla) — REVİZE: Çoklu-sistem platform

### BÜYÜK PİVOT: Recla = çoklu vertical AI ajans platformu
Recla artık "tek dikey saha satış robotu" değil. Kullanıcı Systems'tan sistem değiştirebilir (Reels / SEO / Web / Reklam / Consultant). Her sistem aynı omurgayı (Reader Claud + 9 tool + onay kuyruğu) paylaşır, sadece saha değişir.

### Drawer slot tanımları (Claude.ai mapping) — Marka + Türkçe

| Claude.ai | Recla slot | Ne için |
|---|---|---|
| Chats | **Recla** | Robotları **kurma** yeri. Kullanıcı burada Reader Claud ile konuşup yeni robot kurar (ICP, ton, kanal, şablon — hep konuşarak). |
| Projects | **Reader Claud** | **Aktif/pasif Recla robotları**. Her robot = bir kampanya/segment/iş. Liste, aç-kapat. |
| Artifacts | **Raporlar** | Analiz + feedback. Robotun kime ulaştığı, cevap verenler, performans. Feedback loop ile robot gelişir. |
| Code | **Sistemler** | **Sistem değiştirici**. Recla Reels / Recla SEO / Recla Web / Recla Reklam / Recla Consultant. Seçince üst başlık + içerikler o sisteme göre değişir. |
| Dispatch | **Müşteriler** | **Recla'yı satın almak isteyenler** — Reader Claud'un kullanıcıya getirdiği müşteri pipeline. |

**Dil kuralı**: Marka isimleri (Recla, Reader Claud) korunur. Diğer slotlar Türkçe.

### Hero metni — İki kademe (üst dinamik, alt sabit)

```
✱ Recla [system varsa: " SEO" / " Reels" / " Web" / " Reklam" / " Consultant"]    ← üst, system'e göre
   Reader Claud Satış Robotu                                                      ← alt, sabit
```

Örnekler:
- Default: **Recla** / Reader Claud Satış Robotu
- SEO sistemi: **Recla SEO** / Reader Claud Satış Robotu
- Reels sistemi: **Recla Reels** / Reader Claud Satış Robotu

### Sistemler menüsü (v1 launch) — KİLİTLİ

**v1 kararı (17 Mayıs revize)**: Sistemler sekmesi drawer'da görünür ama **tıklanınca kilitli/yakında** mesajı verir. Sistem değiştirici v1.5+'a ertelendi. v1'de kullanıcı yalnız tek bir Recla deneyimi yaşar — "satış robotu" çekirdek.

**Drawer sırası (v1)**:
1. Recla (ana sohbet)
2. Reader Claud (robotlar listesi — v1.5)
3. Raporlar (v1.5)
4. Sistemler 🔒 (kilitli, v1.5+)
5. Müşteriler (v1.5)

**v1'de sistem state mantığı**: `applySystem()` çağrılmaz, hero hep "Recla / Reader Claud Satış Robotu" sabit kalır. Drawer pill "Consultant" değil, "🔒" veya gizli olur.

**Eski v1 planı (silinen)**: 5 sistem (Reels/SEO/Web/Reklam/Consultant) v1'de hepsi açık idi. Kullanıcı 17 Mayıs'ta revize etti: v1 sadece "Recla satış robotu" kalbi, sistemler v1.5+.

### Sistemler menüsü (v1.5+ scope)

**5 sistem**:

| Sistem | Ne yapar | Hedef |
|---|---|---|
| **Recla Consultant** | Sosyal medya yöneticisi (post, DM, comment, content calendar) | Yoğun SMB, hesabını yönettiremeyen |
| **Recla Reels** | IG Reels / TikTok video içerik + planlama + yayın | Görsellik yoğun SMB (kuaför, dövmeci, lokanta) |
| **Recla SEO** | Google SEO denetim + Search Console + içerik audit + rapor | Web siteli SMB (klinik, hukuk, butik) |
| **Recla Web** | Web sitesi kurulum + bakım (Framer/Webflow/Next.js) | Sıfırdan dijitalleşen SMB |
| **Recla Reklam** | Meta Ads + Google Ads + bütçe optimize + A/B test | Performance pazarlama isteyen SMB |

Kullanıcı v1.5'te sistem switcher'ı açacağız (Müşteriler / Raporlar / Reader Claud robotlar listesi ile birlikte).

---

### Maskot glyph — A+B+D bileşik (asterisk + halka+göz + R harfi)

Tek glyph içinde üç anlam katmanı:

```
   ╭───╮              Dış ince halka      → "Reader Claud'un gözü/odak" (B)
   │ ✱R │             İç stilize ✱+R     → asterisk yıldız + R harfi birleşik (A+D)
   ╰───╯              İç merkez nokta    → idle pulse hedefi
```

**Bileşen yorumları:**
- **Dış halka (B)**: Sabit çerçeve, marka kimliği. Animasyonların referans çemberi.
- **İçteki ✱+R (A+D)**: Stilize bir R harfi yaratılır; R'nin üst kavisli kısmı asterisk yıldız ucu olarak çizilir. Hem **Recla** markası, hem Claude'a saygı duruşu (✱), hem soyut form.
- **Sistem overlay (karma)**: Default'ta yukarıdaki ✱+R. Sistem seçilince iç değişir:
  - Recla SEO → küçük büyüteç overlay
  - Recla Reels → küçük kamera overlay
  - Recla Web → küçük tarayıcı overlay
  - Recla Reklam → küçük megafon overlay
  - Recla Consultant → küçük kulaklık overlay
- Dış halka **her zaman aynı** → marka tutarlılığı

### Maskot — Görsel kuralları

**Görsel kuralı**: Soyut + minimalist (Stil A), monochrome palet (`#0A0A0A` + beyaz + gri tonları), Recla brand mark'ı — robot kafası/gövdesi değil, sembol.

### Teknik implementasyon — Inline SVG + JS

- Inline SVG tek dosya glyph: 24x24 viewBox, stroke-based
- JS ile mod state'i halka stroke-width / dash / rotate değiştirir
- CSS transitions (180ms) animasyon yumuşaklığı
- ~50 satır SVG + ~100 satır JS controller
- Maskot komponenti: `<recla-glyph mode="idle" system="default">` reusable
- v1'de basit (idle + thinking + tool), v1.5'te easter egg + sistem overlay katmanı

**Boyut/konum (Claude.ai-tarzı)**:
- **Hero ekranı (boş ana sayfa)**: Büyük (~80-100px), sayfa ortasında
- **Composer input başı**: Küçük (~20px), sabit
- **Mesaj balonu yanı (Reader Claud cevabı)**: Avatar boyutu (~24px)
- **Tool çağrısı / thinking**: Aynı yerde, soyut animasyon

**Mod tepkili animasyon** (Reader Claud'un kontrollü-stresli karakteriyle aynı):
- **Idle**: sade nefes alma (subtle pulse)
- **Kullanıcı yazıyor**: hafif titreşim/dönme
- **Mesaj atınca**: pulse → cevap akarken nabız gibi
- **Düşünürken (extended thinking)**: yavaş dönme veya katmanlı pulse
- **Web search yaparken**: küçük ışık halkası
- **Tool çağırırken**: micro-spin
- **Stres modu** (deadline yaklaşıyor, açık çok): hızlı pulse, sıkışmış titreşim
- **Sakin modu** (her şey iyi): yavaş, düz nefes
- **Hata modu**: kısa kesik titreşim, soluk renk
- **Easter egg'ler**:
  - 100. mesaj: kısa parıltı + *"Söz tuttuk hocam."*
  - İlk satış: zafer parıltısı
  - Cuma 18:00+: *"Hayırlı haftasonu hocam."*
  - Bayram: incelik (ay yıldız glyph eklentisi)
  - 3+ gün giriş yok: uyku modu (yarı sönük)
  - Stres uzun sürerse: kullanıcıya *"Bir şey mi var hocam, taktik değiştirelim mi?"*
- **Sistem değişikliği**: maskot küçük overlay glyph alır (SEO → büyüteç, Reels → kamera, Web → tarayıcı, Reklam → megafon, Consultant → kulaklık)

### Eski (silinen) drawer modeli
Eski model: Anasayfa / Sohbetler / Raporlar / Kanallar / Ayarlar / + Yeni iş. Bu **iptal**. Yeni model yukarıdaki — kullanıcı 17 Mayıs'ta yeniden çerçeveledi.

---

## Bilinen state (0.6) — Multi-channel roadmap (kanal × versiyon matrisi)

| Kanal | v1 (şimdi) | v1.5 | v2 | v3 |
|---|---|---|---|---|
| **WhatsApp outbound** (lead'e mesaj) | ✅ 360dialog | — | — | — |
| **Email outreach** | — | ✅ Resend/SendGrid | — | — |
| **Instagram DM** | ⏸ Meta App Review queue | ✅ canlı | — | — |
| **Google Business Profile** (yorum/post) | — | — | ✅ GMB API | — |
| **Google SEO** (Search Console) | — | — | ✅ rapor + öneri | — |
| **Google Sheets** (raporlar) | — | ✅ Google API | — | — |
| **Google Calendar** (randevu) | — | ✅ | — | — |
| **Recla'yı Telegram bot olarak çağır** | — | — | ✅ @ReclaBot | — |
| **Recla'yı WhatsApp bot olarak çağır** | — | — | ✅ aynı 360dialog hattı | — |
| **Üç-ağız-tek-beyin** (web + TG + WA tek session) | — | — | — | ✅ |

### Tool roadmap (her kanal = yeni Claude tool + n8n workflow)
v1 (9 tool, hazır): `recla_search_leads`, `recla_get_leads`, `recla_get_lead_detail`, `recla_draft_reply`, `recla_send_batch`, `recla_send_reply`, `recla_mark_lead`, `recla_update_owner`, `recla_get_stats`.

v1.5 ekleri: `recla_send_email`, `recla_generate_report`, `recla_book_calendar`, `recla_approve_batch` (chat-üstünden onay için).

v2 ekleri: `recla_send_dm_ig`, `recla_post_gmb`, `recla_seo_audit`.

---

## Bilinen state (0.7) — v2: Recla = Telegram + WhatsApp chatbot (uzaktan full kontrol)

Kullanıcı Recla'yı sadece app'ten değil, **Telegram'dan veya WhatsApp'tan da** kullanabilmeli. Aynı Reader Claud, aynı 9 tool, aynı onay kuyruğu.

### Akış
```
Kullanıcı telefonda:
  Telegram → @ReclaBot:    "bu haftaki performans?"
        veya
  WhatsApp → Recla numarası: "Kadıköy'de yeni tavukçu ara"
            ↓
  n8n Telegram/WA Trigger (gelen mesaj webhook)
            ↓
  Owner phone / TG-ID → owner_id mapping (owner_messaging_channels tablosu)
            ↓
  POST /functions/v1/claude-proxy/chat
            ↓
  Reader Claud tool loop (aynı 9 tool, aynı approval gate)
            ↓
  SSE response → buffer (WA/TG streaming kabul etmez)
            ↓
  n8n WA/TG send → kullanıcıya nihai yanıt (1-2 mesaj)
```

### Detaylar
- **Telegram**: @BotFather → bot oluştur (ücretsiz), n8n Telegram Trigger node, ~30 dk kurulum.
- **WhatsApp**: Aynı 360dialog hattı (kullanıcı kendi WA Business'ına mesaj atar), n8n WA Trigger node.
- **Eşleme tablosu**: `owner_messaging_channels (owner_id, channel_type ENUM('tg'|'wa'), channel_id TEXT)` — kullanıcı ilk girişte kendi TG/WA'sını bağlar.
- **Streaming**: WA/TG progressive token kabul etmez → "Düşünüyor..." → final cevap (2 mesaj).
- **Onay**: Bot içinde kullanıcı *"evet onayla"* yazınca aynı approval mekanizması tetiklenir.

### v3 vizyon — "Tek beyin, üç ağız"
Kullanıcı ofiste laptop'tan `recla.app` + yolda telefondan Telegram + restoranda WhatsApp — **hepsi aynı Recla**, aynı `chat_messages` history, aynı tool'lar, aynı onay kuyruğu. Single ingress backend, üç giriş kanalı.

---

## Bilinen state (0.8) — Scope kararı: Yol A (dar başla, genişlet)

**Karar**: Şu an /chat endpoint'i v1'in **9 tool'uyla** yazılır (WhatsApp + lead ops + stats). Drawer'a "Raporlar" slot'u ekleniyor ama içeriği "yakında" placeholder. Email / IG / Google Sheets tool'ları v1.5'te ayrı commit + ayrı plan ile gelir.

**Sebep**: WhatsApp loop'u bile henüz canlı test edilmedi. v1.5'in tool'larını şu an yazmak spekülatif. v1 WA loop'u kapanır kapanmaz, v1.5 ekleri 3-4 saatlik iş.

---

## Bilinen state (1) — Ürün vizyonu

### KRİTİK KAVRAMSAL AYRIM
- **Recla** = sistemin adı. SaaS / ürün / app / backend bütünü.
- **Reader Claud** = Recla'nın **beyni**. Claude.ai tarzı çok-yetenekli AI assistant (Opus 4.7 + extended thinking + web search + research).

### Reader Claud'un İKİ rolü var

**🧠 Rol #1 — Recla Kurulum Danışmanı (en önemli, kullanıcı vurguladı):**
Kullanıcı Recla'yı adam akıllı kurmak için Reader Claud'la konuşur. Reader Claud web search + deep thinking + research ile sektör analizi yapar, ICP/ton/kanal/mesaj şablonu/fiyat aralığı önerir, rakip analizi çıkarır. Yani kullanıcının **strateji danışmanı**.

Örnek: *"Tavukçu işine yeni başladım, Recla'yı nasıl kurmalıyım?"* → Reader Claud web araştırması yapar → ICP/ton/kanal/şablon önerir.

**🛠️ Rol #2 — Recla Satış Operatörü:**
Kullanıcı "ateş et" deyince Reader Claud 9 `recla_*` tool'unu çağırarak mekanik işi yapar (lead bul, mesaj at, sayaç getir vs).

**Tek session, iki rol birlikte.** Kullanıcı hangisini istediğini söylemek zorunda değil — Reader Claud durumdan anlar. System prompt iki rolü de tarif eder.

### Genel
- Recla = küçük işletme kullanıcının (SMB) elinde yaşayan AI satış robotu, mobile-first PWA.
- **Pilot v1 = kullanıcının kendisi** (uygulamanın kullanıcıyı).
- **Hedef segment v1**: İstanbul tavukçuları (Kadıköy + Üsküdar + Beşiktaş'tan başla).
- **Satılacak paket**: web sitesi + reklam yönetimi + Instagram yönetimi + içerik üretimi + video edit + full-stack internet satış.
- **5 aşamalı motor**: Keşif → Kalifikasyon → Ulaşım → Konuşma+kapatma → Teslim.
- **v1 başarı kriteri (2 hafta)**: 100 lead → ≥%10 cevap → ≥3 sıcak fırsat → ≥1 satış.
- **v2**: İkinci pilot Reyhan (kim olduğu detaylı bilinmiyor, sadece isim geçti) → white-label.
- **v3**: Self-serve SaaS, landing + Stripe/Iyzico, sektör template'leri (kuaför/tavukçu/klinik/butik/lokanta).
- **v4**: Teslim otomasyonu (anlaşma kapanır kapanmaz site Framer/Webflow API ile yayına).

## Bilinen state (2) — Repo / Kod

- **GitHub**: `github.com/uzayzihin/Recla` (private). Container'da `/home/user/Recla` olarak clone'lu.
- **Branch**: `claude/read-chat-messages-bFt2Q` (current), `origin/main`'in **5 commit önünde**.
- **HEAD commit**: `d2421b0` — "Claude-driven home: /chat SSE endpoint + minimalist home + approval gate".
- **Working tree**: temiz (uncommitted change yok).
- **Main branch**: sadece initial commit `c1c7ac1`. Bu branch'i merge etmeden Vercel'de eski hâli serve ediliyor.

### Kritik dosyalar

| Path | Durum |
|---|---|
| `index.html` (136 KB tek-dosya PWA) | Minimalist Claude-style home + drawer + composer + streaming chat render hazır |
| `sw.js` | Cache version `recla-shell-v13`. `/functions/`, `/auth/`, `/rest/` bypass'i var |
| `vercel.json` | PWA headers (sw.js no-cache, manifest cache, security) |
| `CNAME` | `recla.app` |
| `manifest.webmanifest` | A2HS, app shortcuts |
| `supabase/functions/claude-proxy/index.ts` (915 satır) | 4 endpoint: `/draft`, `/score`, `/reply`, `/chat` (SSE). Opus 4.7 + extended thinking + web search + 9 custom tool |
| `supabase/migrations/0001_init.sql` | `owners`, `leads`, `batches`, `batch_leads`, `messages`, `daily_counters` + RLS |
| `supabase/migrations/0002_chat.sql` | `chat_messages` + RLS |
| `.env.example` | `APP_BASE_URL=https://recla.app` |
| `infra/setup.md` | Tam deployment pipeline dokümanı |

## Bilinen state (3) — Backend / Stack

| Servis | Konum | Status | Notlar |
|---|---|---|---|
| Supabase | Cloud (`ksbxeauuxzcwsccfjgpc`) | ✅ Project + migrations + secret hazır | EU region (Frankfurt) |
| Anthropic Claude | API (Opus 4.7 + thinking + web search) | ✅ Key Supabase secret olarak set | Kullanıcının kişisel hesabı |
| Vercel | recla.app hosting | ✅ CANLI — güncel main'i servis ediyor (9 Ağu 2026 doğrulandı: 1.014.760 bayt, v382 sürüm izleri ve başlık repo `index.html` ile birebir) | Auto-deploy from main |
| GoDaddy + Cloudflare | DNS | ✅ recla.app delegated | infra/setup.md'de detay |
| 360dialog | WhatsApp BSP | ❌ Başvurulmadı | v1 birincil kanal kararı |
| n8n | Railway/Render | ❌ Host edilmedi | B-katmanı, sonraki tur |
| Google Cloud | OAuth + Places + Calendar | ❌ OAuth client oluşturulmadı | A5 ve sonraki turlarda |
| Meta App Review | Instagram DM API | ❌ Başvurulmadı | v1.5, Meta queue 1-4 hafta |
| GitHub | Private repo | ✅ | Branch'ler push'lu |

## Bilinen state (4) — Reader Claud'un iki kapasitesi

### Kapasite A: Danışman modu (native tool'lar)
- **Web search** — gerçek zamanlı internet araştırması (sektör/rakip/trend)
- **Extended thinking** — 8000 token gizli akıl yürütme (strateji üretimi)
- **Opus 4.7** — en güçlü model (yüksek kaliteli Türkçe + reasoning)

Bu kapasiteler kullanıcının "Recla'yı nasıl kurmalıyım?" sorusunu cevaplamak için var. Reader Claud burada Claude.ai gibi davranır.

### Kapasite B: 9 özel Recla tool'u (operatör modu)

Henüz canlı değil (edge function deploy edilmediği için), kod hazır:

- `recla_search_leads` → n8n `/webhook/lead-pipeline` POST → Google Places fetch → Supabase insert
- `recla_get_leads` → Supabase REST (filter/sort)
- `recla_get_lead_detail` → Tek lead'in full message history
- `recla_draft_reply` → Internal call to `/reply` endpoint
- `recla_send_batch` → batches + batch_leads insert → claude-proxy/draft loop → n8n `/webhook/batch-fire`
- `recla_send_reply` → Tek-lead'lik anında gönderim
- `recla_mark_lead` → leads.status update (won/lost/hot/cold)
- `recla_update_owner` → owners profile update
- `recla_get_stats` → daily_counters aggregations

Ek **native** tool'lar: extended thinking (gizli akıl yürütme) + web search (real-time).

## Bilinen state (5) — UX kararları

- Onboarding wizard **silindi** ("saçma sapan seçtirten ekranları kaldıracağız").
- İlk açılış = direkt minimalist home (Claude.ai iPhone app esinli).
- Hero: `✱` mercan asterisk + "Reader Claud" (Fraunces font) + "Claude online" küçük gri.
- Composer placeholder: "Chat with Recla". Içinde: `+ / Opus 4.7 Adaptive pill / 🎤 mic / ⬛ send`.
- Yeni hesap için Claude proaktif greeting: "Selam! Recla'ya hoş geldin. Ne satıyorsun, kime?" → `recla_update_owner` ile owner row doldurulur.
- Sol drawer: `Anasayfa / Sohbetler / Katalog / Ayarlar` + Son sohbetler + footer + "+ Yeni tarama". `≡` butonu capture-intercept ile drawer açar, eski `goCatalog` davranışı atlanır.
- Streaming: SSE `text/event-stream`. Tool çağrısı → "Tool çalışıyor: recla_search_leads…" indicator.
- Markdown: regex (v1 basit), marked.js (v2).
- Mic: Web Speech API (ücretsiz, native). Whisper v2.

## Bilinen state (6) — Veri modeli (multi-tenant baştan)

Tüm tablolarda `owner_id` + RLS:

- `owners` — business_name, ICP, paket, ton, brand
- `leads` — telefon, IG handle, site var/yok, skor 0-100
- `batches` — onay kuyrukları
- `batch_leads` — batch ↔ lead bağı + draft mesaj
- `messages` — tüm WhatsApp gönderilen/gelen
- `chat_messages` — kullanıcının Claude ile konuşması (role + content + tool_use + tool_results + thinking)
- `daily_counters` — bugün ulaştı/cevap/randevu sayaçları

## Bilinen state (6.5) — KULLANICI HESAP MATRİSİ (kritik ayrım)

İki tip Recla kullanıcısı var, **gördükleri hesap farkı çok büyük**:

### 🅰️ V1 pilot (kullanıcı = sen, geliştirici+kullanıcı çift rol)
Şu an kullanıcı 9 servisle uğraşıyor çünkü hem kurar hem kullanır:

| Hesap | Niye | Kullanıcının görmesi/dokunması | Ücret |
|---|---|---|---|
| Google | recla.app giriş + Cloud Console + Supabase/Anthropic login | ✅ Aktif kullanım | Free |
| GitHub | Repo | ✅ Geliştirici işi | Free |
| Vercel | Frontend hosting | ⚠️ Tek kez deploy bağlantısı | Free tier |
| GoDaddy | Domain | ⚠️ Tek kez ödeme | $15/yıl |
| Supabase | DB + Auth + Edge Functions | ✅ Dashboard'a girer (DB inceleme, secret yönetim) | Free tier |
| Anthropic Console | Claude API key | ⚠️ Bir kez key üretip secret'a koyar | Pay-as-go |
| Google Cloud | Places API + OAuth client | ⚠️ Bir kez API key + OAuth client | Free tier |
| 360dialog | WhatsApp Business API | ⚠️ Bir kez kayıt + number bağla | €39/ay |
| Meta Developers | Instagram DM (v1.5+) | ❌ Opsiyonel | Free |

### 🅱️ V2+ SaaS son kullanıcı (Reyhan, tavukçu, kuaför vb)
Reyhan **GELİŞTİRİCİ DEĞİL**. Supabase göstermek SAÇMA. Doğru kurguda Reyhan'ın gördüğü:

| Hesap | Niye | Reyhan görür mü |
|---|---|---|
| **Google** | recla.app "Google ile devam" | ✅ Tek tıklama |
| **360dialog** | Kendi WA Business numarasını bağlamak (her kullanıcı kendi numarasıyla mesaj atmalı — Meta yasal şartı) | ⚠️ Onboarding'de rehberli adım-adım |
| _Supabase, n8n, Anthropic, Google Cloud Places, Vercel, Meta_ | Tamamı **bizim altyapımız** | ❌ **Görünmez, dokunamaz, duymaz** |

**Reyhan'ın gördüğü uygulama akışı:**
1. `recla.app` aç → "Google ile devam"
2. Onboarding (Reader Claud konuşması): *"Hocam, ne satıyorsun, kime?"* → ICP belirleme
3. WhatsApp bağlama adımı: *"WA Business numaranı bağlayalım, sana 360dialog kayıt linki gönderiyorum — 5 dk."*
4. Bitti. Başka hiçbir hesaba dokunmaz.

### Fiyat modeli (3 plan)

| Plan | Aylık ücret | Reyhan'ın hesap sayısı | Recla'nın üstlendiği |
|---|---|---|---|
| **Free / BYOB** | $0 | 4 (Google + Anthropic + Places + 360dialog) | Sadece app yüzeyi |
| **Pro** | $19/ay (TL eşleniği) | 2 (Google + 360dialog) | Anthropic + Places + altyapı |
| **Business** | $79/ay (TL eşleniği) | 1 (Google) | Her şey, 360dialog dahil bundle |

Default plan: **Pro**. Reyhan v2'de açıldığında.

### "Sunucu" diye bir şey var mı?
**Yok.** Kullanıcı tarafında sunucu lazım değil. Server bizim altyapımız (Vercel + Supabase Edge Functions + n8n cloud). Reyhan'ın iPhone'unda PWA, gerisi bulutta.

---

## Bilinen state (15) — Model planı + post-plan kanal onboarding (18 May 02:50)

### Kullanıcının felsefesi (net)
> "İsteyen parasını basıp kullansın bro, istemeyen para vermeden kullansın."

Bu, Recla'nın **özgürlükçü tier modeli**:

| Plan | Model dağılımı | Anthropic faturası | Kullanıcının hedefi |
|---|---|---|---|
| **Free / BYOB** | Kullanıcı kendi key'i + kendi modeli (Haiku/Sonnet/Opus seçer) | Kullanıcı öder | Maliyet bizden değil, Recla altyapısı tatmin |
| **Pro** | Opus heavy + Sonnet light (hibrit) | Kullanıcı öder | Orta marj, hedef kitle SMB |
| **Business** | Opus her yerde | Kullanıcı öder | Premium müşteri, maksimum kalite |

### v1 pilot kararı
Şu an pilot = kullanıcı, müşteri sayısı 1. Kullanıcı kalite zarar görmesin diye:
- `MODEL_LIGHT` default = Opus 4.7 (sonnet değil)
- `MODEL_HEAVY` default = Opus 4.7
- Yani v1'de **Opus her yerde** — kullanıcının tercihi

v1.5 SaaS launch'ta tier-aware model seçimi gelir (owner.plan kolonu + edge function'da plan'a göre model).

### Post-plan kanal onboarding akışı

Plan onaylandıktan sonra Reader Claud şunu sorar:

```
Recla şu kanallardan satış yapacak:
  📷 Instagram DM
  💬 WhatsApp
  ✉️ Email

Hangilerini açalım?
```

Her kanal **opsiyonel**:

| Kanal | Bağlama yolu | Ücret | Zorunlu mu |
|---|---|---|---|
| Google login | Supabase Auth OAuth (✅ zaten yapıldı) | Free | Evet (her şeyin temeli) |
| Instagram | Meta IG Business OAuth (Recla'ya yetki) | Free | Hayır — kullanıcı bağlamazsa IG pasif |
| WhatsApp | 360dialog kayıt linki (kullanıcının numarası) | €39/ay (kullanıcının) | Hayır |
| Email | Google `gmail.send` scope ek + kullanıcının Gmail'i | Free | Hayır |

Kullanıcı bağladığı kanallar **aktif**, bağlamadıkları **kilit** (drawer'da görünür ama tıklayınca "bağlanmadı, bağla" diyor).

### Kanal bağlama UI yeri

Plan kartının altına eklensin: kullanıcı onaylar onaylamaz "Kanalları bağla" adımı açılır. Kullanıcı o turda WA'yı atlamak isterse "Daha sonra" diyebilir, IG-only başlatır.

Plus drawer'a `Bağlantılar` veya `Ayarlar` slot'unda kanal listesi → her kanal için "Bağlı / Bağla / Bağlantıyı kaldır" toggle.

### Plan kartına eklenecek action (sonraki commit)

Şu an plan kartı sadece "Onayla & Çalıştır" diyor. Sonraki commit'te:
- Onayla → owners row update + plan kaydet
- Otomatik: "Kanalları bağla" akışına geç
- 3 toggle (IG / WA / Email) + her birinin bağlama linki
- "Tamamlandı" → home'a dön

---

## Bilinen state (14) — Hibrit Claude (Core + Control) — kullanıcı 18 May 02:30 sordu

### Şu an
- **Control (Reader Claud)**: Opus 4.7 + thinking + web search ✅
- **Core (n8n)**: Claude YOK, deterministic workflow

### Planlanan 3-seviye hibrit (v1.5+)

```
Control:
  Opus 4.7    → kullanıcı konuşması, plan üretimi, deep research
  Sonnet 4.6  → mesaj draft (batch, owner anayasası inject)
Core (n8n):
  Haiku 4.5   → lead skorlama, intent classification, takip msj, segment tag
```

### Maliyet etkisi (100 müşteri)
- Hepsi Opus: $1500/ay
- Hibrit: $400-600/ay (-60%)
- Agresif (mostly Haiku): $150-250/ay (-85%)

### Kodda hazırlık
- Edge function'da `MODEL_HEAVY` + `MODEL_LIGHT` sabitleri zaten var
- v1.5'te `MODEL_MEDIUM` eklenecek
- n8n env'ine `ANTHROPIC_API_KEY` paylaşılınca Core içinde de Claude çağrılabilir

---

## Bilinen state (13) — ŞEFFAFLIK PRENSİBİ (kullanıcı 18 May 02:15 vurguladı)

### Kural
> Kullanıcı Recla'nın gönderdiği her şeyi **kendi gözüyle, kendi hesabında** da görmeli.
> Recla içindeki özetler "fake çalışıyormuş gibi" hissi vermesin — kullanıcı
> her zaman doğrulayabilmeli.

### Kanal × Şeffaflık matrisi

| Kanal | Kullanıcının native hesabında gözükür mü | Nasıl |
|---|---|---|
| **WhatsApp** | ✅ EVET (360dialog Cloud API + kullanıcının kendi WA Business numarası) | Kullanıcı telefonundaki **WA Business app**'i açar → "Recent chats" → bilmediği numaralara gönderilen mesajlar Recla'nın eseri |
| **Email v1** | ⚠️ KISMEN (Resend'den gönderilir, Gmail Sent'te yok). Workaround: **her maile kullanıcıyı BCC** | Kullanıcı Gelen Kutusunda BCC kopyasını alır |
| **Email v1.5** | ✅ EVET (Gmail API + kullanıcının Google scope'u). Kullanıcının gerçek Gmail Sent'inde gözükür | Google OAuth'a `gmail.send` scope eklenir |
| **Instagram DM (v1.5+)** | ✅ EVET (Meta IG DM API + kullanıcının IG Business hesabı) | Kullanıcının IG app'inde Direct → gönderilenler |

### İçeride çift kat şeffaflık (drawer'lar)

| Slot | Ne gösterir |
|---|---|
| Reader Claud | Kullanıcının Reader Claud ile konuşmaları (setup + danışmanlık) |
| Sohbetler | Lead × kanal × konuşma — WA + IG + Email tek yerden |
| Raporlar | Bu hafta kaç mesaj/cevap/randevu, Excel link (Google Sheets) |
| Müşteriler | Sıcak lead pipeline'ı |

Yani kullanıcı **2 yerden** doğrular:
1. Recla içi (özet, hızlı bakış)
2. Native kanallar (ham mesajlar, derin inceleme)

### "Çalışıyor mu?" anketleri (kullanıcı ne yapacak)

1. recla.app → Drawer → Müşteriler → sıcak lead listesi (anlık)
2. WhatsApp Business app → Recent chats → bilmediği numaralara giden mesajlar
3. Gmail (v1: BCC kopyaları / v1.5: Sent klasörü)
4. Instagram → Direct → gönderilenler (v1.5)
5. (v1.5) Müşteri cevap yazınca kullanıcının Recla'sına push bildirim

### Bu prensibin koda yansıması

- 360dialog Cloud API: kullanıcının numarasıyla register edilmeli, "shared phone number" değil
- Resend send: `bcc: ownerEmail` zorunlu
- Gmail API (v1.5): Google OAuth `gmail.send` scope, message-id kullanıcıya geri yazılır
- Recla içinde Sohbetler/Raporlar/Müşteriler ekranları gerçek DB'den okuyan canlı görünüm (mock değil)

---

## Bilinen state (12) — Mimari terminoloji standardı (18 May 02:00, kullanıcı netleştirdi)

Kullanıcının verdiği 3-katmanlı isimlendirme — **bundan sonra plan dosyasında bu standart**:

| Katman | Anlamı | Teknik karşılığı |
|---|---|---|
| **Recla** | Satış Robotu, bütün ürün adı | SaaS / PWA / brand |
| **Recla Control** | Reader Claud — kullanıcının gördüğü yüz, kontrol katmanı | Supabase Edge Function `claude-proxy` (Opus 4.7 + extended thinking + web search + tool dispatch) |
| **Recla Core** | n8n — workflow motoru, kullanıcının görmediği iç organlar | n8n instance (host edilecek), webhook'lar: `lead-pipeline`, `batch-fire`, `wa-webhook` |

### Akış
```
Kullanıcı
  ↓ konuşur
Recla Control (Reader Claud)
  ↓ 9 recla_* tool çağrısı
Recla Core (n8n)
  ↓ orkestrasyon
Google Places API + 360dialog + Supabase DB
  ↓
Lead müşterisinin telefonu
```

### Bu terminolojiyi kullanırken
- "Reader Claud chat'i çalışıyor" yerine: **"Control katmanı canlı"**
- "n8n eksik" yerine: **"Core katmanı henüz host edilmedi"**
- "Lead arama hazır mı" yerine: **"Control → Core handshake test edildi mi"**
- Tek başına "Recla" denirse bütün sistem (Control + Core + DB + entegrasyonlar) kastedilir

---

## Bilinen state (11) — A9: AUTONOMOUS SETUP / "Sadece ürün adı söyle" pivot (18 May 01:30)

### Kullanıcının vizyonu (yeni, kritik pivot)
> "Kullanıcı recla.app'e girip Reader Claud içerisinde Recla robotuna **sadece ürün ismi** söylese bile, Recla robotu Reader Claud kullanıp Opus 4.7 ile research + web search + deep think yaparak internette derin araştırma yapar ve der ki: *'Recla Satış Robotu için plan çıkardım, onaylıyor musun?'* Bitti."

### Eski model vs yeni model

| Boyut | Eski (şimdiki) | Yeni (kullanıcının istediği) |
|---|---|---|
| Reader Claud'un rolü | Sürekli aracı, her chat'te yeni bilgi alır | **Bir kerelik setup wizard'ı** |
| Kullanıcının yükü | ICP/ton/kanal/mesaj her şeyi tek tek anlatır | Sadece **iş tanımı** ("atkı bere şal", "tavukçuyum") |
| Setup süresi | Saatlerce konuşma + el ayarı | **5 dakika** (kullanıcı ürünü söyler + onaylar) |
| Domain expertise | Kullanıcı bilmeli | **Recla araştırır** (web search + Opus + thinking) |
| Setup sonrası | Reader Claud her seferinde devrede | **Recla otonom** operatör |

### Reyhan'ın yeni deneyim akışı (5 dk)

```
1. recla.app açar
2. "Google ile devam"
3. Reader Claud karşılar: "Hocam, ne satıyorsun?"
4. Reyhan: "atkı, bere, şal"
5. Reader Claud ekranda CLI ticker akar 30-60 sn:
   ⠋ Sektör araştırılıyor… (12.3s · 4200 token)
   ⠹ Rakip analizi… (28.7s · 9100 token)
   ⠼ ICP belirleniyor… (41.1s · 14500 token)
   ⠦ Plan yazılıyor… (52.4s · 19000 token)
6. Recla detaylı plan kartı sunar (aşağıda)
7. Reyhan "Onayla & Çalıştır" → Recla operatör moda geçer
8. Bitti. Recla artık ICP'yi biliyor, ton biliyor, mesaj şablonu hazır,
   lead arıyor, draft ediyor, onay kuyruğuna düşürüyor.
```

### Recla'nın ürettiği plan kartı (içerik)

Reader Claud'un Opus 4.7 + extended thinking + web search ile ürettiği:

| Bölüm | İçerik |
|---|---|
| **Sektör özeti** | Atkı/bere/şal pazarı 2026 — pazar büyüklüğü, sezon, trend, rekabet düzeyi |
| **Hedef ICP** | Kim alır (22-45 yaş kadın), nerede yaşar (soğuk şehirler İstanbul/Ankara/Bursa kuzey), nereden alır |
| **Birincil kanal** | Instagram (görsellik yoğun), ikincil: e-ticaret pazaryeri (Trendyol/Hepsiburada), B2B: butik mağazalar |
| **Mesaj tonu** | Samimi-zarif (Reyhan/atkı için), profesyonel-pratik (B2B butik için) |
| **Mesaj şablonu** | Gerçek Türkçe metin, her kanal için ayrı |
| **Fiyat aralığı önerisi** | Rakip analizine göre 150-450 TL adet, 80-180 TL maliyet |
| **Aylık reklam bütçesi** | Önerilen 3.000-5.000 TL Meta Ads (test) |
| **Lead segment** | İlk 2 hafta: İstanbul + Ankara kadın butik mağazalar (B2B) + kişisel hesap takipçi araştırma |
| **Beklenti** | İlk ay konservatif: 8-15 satış, 25-40 sıcak fırsat |

### Teknik mimari değişikliği

**Yeni endpoint: `POST /functions/v1/claude-proxy/onboard`**
Body: `{ business: "atkı, bere, şal" }`
Server-side:
1. `owners` tablosunda owner row varsa, business_name boşsa → güncelle
2. Reader Claud'a özel "onboarding system prompt" ile başla
3. Opus 4.7 + extended thinking + web search ile derin araştırma
4. Plan'ı yapılandırılmış JSON üret:
   ```json
   {
     "sector_summary": "...",
     "icp": {...},
     "channels": ["instagram", "marketplace"],
     "tone": "samimi-zarif",
     "message_template": "...",
     "price_range_tl": [150, 450],
     "monthly_ad_budget_tl": [3000, 5000],
     "lead_segment": "...",
     "expected_outcomes": {...}
   }
   ```
5. SSE ile CLI ticker akar (mevcut animasyon zaten çalışıyor)
6. Sonunda `event: plan_ready` → JSON payload frontend'e

**Frontend değişikliği:**
- Yeni screen `data-screen="onboard"` veya home içinde plan kartı
- "Onayla & Çalıştır" butonu → `POST /onboard/approve` →
  `owners.icp/tone/package_summary/channels` doldur + `owner_meta.recla_plan = <json>` kaydet
- Sonraki tüm chat'lerde Reader Claud bu planı **anayasası** olarak kullanır (system prompt'a inject edilir)

**Boot davranışı:**
- Kullanıcı giriş yapar → `owners.icp` boş mu kontrol et
  - Boş → onboarding screen (Reader Claud "Hocam, ne satıyorsun?")
  - Dolu → normal chats list (Recla zaten yapılandırılmış)

### Plan kartının görsel pattern'i

```
┌────────────────────────────────────────────┐
│  📋 Recla Satış Robotu için plan çıkardım  │
├────────────────────────────────────────────┤
│  📊 Sektör: Atkı/Bere/Şal — kış sezonu     │
│     pazarı 2026'da %22 büyüyor, orta...    │
│                                            │
│  👥 ICP: 22-45 yaş kadın, soğuk şehirler   │
│     (İstanbul/Ankara/Bursa kuzey)         │
│                                            │
│  📱 Kanallar: Instagram (birincil),        │
│     Trendyol marketplace (ikincil),        │
│     B2B butik mağazalar (saha)            │
│                                            │
│  💬 Ton: Samimi-zarif (B2C),              │
│     profesyonel-pratik (B2B)              │
│                                            │
│  💰 Fiyat: 150-450 TL / adet              │
│     Maliyet: 80-180 TL                    │
│                                            │
│  📈 Reklam bütçesi: 3.000-5.000 TL/ay     │
│                                            │
│  🎯 İlk ay: 8-15 satış, 25-40 fırsat     │
│                                            │
│  ┌──────────────────┐  ┌────────────────┐ │
│  │ Onayla & Çalıştır│  │ Düzelt         │ │
│  └──────────────────┘  └────────────────┘ │
└────────────────────────────────────────────┘
```

### Plan kartı davranışı — **sadece onayla, düzeltme yok**

**Kullanıcının kararı (18 May)**: *"Ben kullanıcının Reader Claud'dan daha iyi kurabileceğine inanmıyorum Recla'yı."*

Yani plan kartında **tek buton**: **"Onayla & Çalıştır"**.

- Düzelt butonu YOK
- "Yeniden üret" butonu YOK (Reader Claud zaten optimumu üretir, ikinci üretim aynı veya benzer çıkar)
- Kullanıcı beğenmezse: chat'te Reader Claud'a *"şu kısmı şöyle değiştir"* der → Reader Claud o tek değişikliği yapıp yeni kart üretir
- Yapılandırılmış UI'da hiçbir form/input yok — sadece onay

Bu mantığın temeli: kullanıcı (özellikle Reyhan tipi son kullanıcı) domain expertise'inde Reader Claud'dan **geride**. Reader Claud web search + Opus + thinking ile kullanıcının yapamayacağı araştırmayı yapar. Kullanıcının elle düzeltmesi planın kalitesini düşürür. Reader Claud'a güven.

### Out of scope (bu pivot için, son hali)
- Plan güncelleme akışı: Reader Claud'a chat üzerinden söylenir, yapılandırılmış form yok
- Multi-language: v2'de (şimdilik Türkçe)
- Plan template'leri (hazır sektör planları): hiç olmayacak — Reader Claud her seferinde fresh research yapar

---

## Bilinen state (10) — A8: MIGRATION REPAIR (18 May 00:50)

### Problem
Kullanıcı Mac CLI'sinde `supabase db push --linked` çalıştırdı. Prompt çıktı:
```
Do you want to push these migrations to the remote database?
 • 0001_init.sql
 • 0002_chat.sql
 • 0003_chat_sessions.sql
[Y/n]
```

0001 + 0002 **zaten daha önce uygulanmış** (plan'da A2 ✅). Y derse CLI üçünü de tek transaction içinde push eder → 0001 "relation owners already exists" hatası → **tüm transaction rollback → 0003 de uygulanmaz**.

### Çözüm (kullanıcı iki yoldan biriyle)

**Yol A (önerilen, hızlı) — Dashboard SQL Editor üzerinden 0003**:
1. Terminal'de `N` Enter → prompt'tan çık
2. https://supabase.com/dashboard/project/ksbxeauuxzcwsccfjgpc/sql/new aç
3. `supabase/migrations/0003_chat_sessions.sql` içeriğini yapıştır → **Run**
4. Beklenen: `chat_sessions` tablosu oluşur, backfill çalışır, `chat_messages.session_id NOT NULL` olur
5. (Opsiyonel) `supabase migration repair --status applied 0001 0002 0003` ile CLI state'ini senkronla

**Yol B — CLI repair + db push**:
1. Terminal'de `N` Enter
2. `supabase migration repair --status applied 0001 0002` (CLI'a "bu ikisi zaten uygulanmış" de)
3. `supabase db push --linked` → bu sefer sadece 0003 gider

Yol A daha güvenli çünkü migration repair komutu CLI versiyonuna göre değişebilir.

### Risk
- Y'ye basılırsa: tek transaction rollback olur, DB değişmez. Geri-alınabilir, sadece zaman kaybı.
- Daha kötü senaryo: bazı sürümlerde `CREATE TYPE` veya `CREATE POLICY` `IF NOT EXISTS` desteklemediği için partial-state oluşabilir. Bu yüzden Y demek **risk**.

### Sonraki adım (A8 bittikten sonra)
- Edge function zaten son haliyle deploy edilmiş (kullanıcının terminal'inde `Deployed Functions on project ksbxeauuxzcwsccfjgpc: claude-proxy` ✓)
- recla.app açılır → Drawer ≡ → Recla → Chats listesi yüklenir → eski "selam" görülür
- "+ Yeni sohbet" → yeni session, PC + iPhone arasında sync

---

## Bilinen state (9) — A7: CHAT SESSIONS / Çok cihaz sync (17 May 23:45)

### Problem
Kullanıcı telefondan "selam" yazdı, PC'den girince **aynı hesap aynı owner_id** olmasına rağmen geçmiş sohbeti **göremiyor**. Çünkü:
1. Drawer'da "Recla" → `home` screen → boş (yeni session açar gibi)
2. `chat_messages` tablosunda session/thread kavramı yok — hepsi flat tüp
3. Chat listesi UI yok (Claude.ai iPhone'daki Chats sekmesi gibi)

### Kullanıcının vaadi (kullanıcıya)
> "Kullanıcı Google ile her yerde giriş yapınca **her şeyine erişebilmeli** — Claude gibi kaldığı yerden devam etsin."

### Kararlar (verilen onaylar)

1. **Chat başlığı**: Manuel — kullanıcı her sohbet için kart üzerinden rename ikonuyla başlık yazar. (Otomatik Claude-üretti başlık değil, yapay zekaya bağımlılık azaltır, kullanıcının kontrolünde.)
2. **Yeni sohbet CTA**: "Claude iPhone gibi" — kullanıcı görsel referans için fotoğraf gönderecek. Layout net olacak: muhtemelen üst sağda "+" ikonu (Claude.ai pattern).
3. **Eski mesajlar (telefondaki 'selam' dahil)**: Backfill — migration eski mesajları tek bir "Eski sohbet" session'a düşürür. Kullanıcı her cihazdan görür.

### Mimari plan (3 katman)

**Katman 1 — Schema (`0003_chat_sessions.sql`)**:
```sql
create table chat_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references owners(id) on delete cascade,
  title text not null default 'Yeni sohbet',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index chat_sessions_owner_updated_idx on chat_sessions (owner_id, updated_at desc);
alter table chat_sessions enable row level security;
create policy chat_sessions_owner_all on chat_sessions
  for all using (owner_id = current_owner_id()) with check (owner_id = current_owner_id());

alter table chat_messages add column session_id uuid references chat_sessions(id) on delete cascade;
create index chat_messages_session_idx on chat_messages (session_id, created_at);

-- Backfill: orphan mesajları "Eski sohbet" session'una taşı
do $$
declare orphan_owners record;
declare new_session_id uuid;
begin
  for orphan_owners in (select distinct owner_id from chat_messages where session_id is null) loop
    insert into chat_sessions (owner_id, title) values (orphan_owners.owner_id, 'Eski sohbet') returning id into new_session_id;
    update chat_messages set session_id = new_session_id where owner_id = orphan_owners.owner_id and session_id is null;
  end loop;
end $$;

alter table chat_messages alter column session_id set not null;
```

**Katman 2 — Edge function `/chat`**:
- POST body: `{ content, session_id?, n8n_base? }`
- `session_id` yoksa yeni session oluştur, response header'da `x-recla-session-id` döndür
- Her message insert'inde `session_id` doldur
- Session sonunda `updated_at = now()` güncelle (recent sort için)
- Title rename endpoint: `PATCH /chat/sessions/:id` → `{ title }`

**Katman 3 — Frontend**:
- Yeni screen `data-screen="chats"` — session listesi (Claude.ai iPhone tarzı kart layout)
- Drawer "Recla" tap → `showScreen('chats')` (eski home değil)
- Liste her kart: `[başlık]` + ilk user mesaj snippet + relative time (`5 dk önce`)
- Kart tap → home'a göç + o session'ın mesajlarını yükle
- Long-press (mobil) veya hover (desktop) → rename / delete menüsü
- "+ Yeni sohbet" butonu chats screen header'da (Claude.ai pattern)
- `window.RECLA.currentSessionId` state'i tüm bileşenler arasında paylaşılır
- localStorage `recla.session_id` ile cihaz son açtığı sohbeti hatırlar (next visit'te o açılır)

### Layout — Claude.ai iPhone Chats sekmesi referansı (kullanıcı foto'ları gönderdi)

```
┌──────────────────────────────────┐
│ ⓘ          Chats          ▽      │  ← header: ≡ (drawer) + bold başlık + filter
├──────────────────────────────────┤
│ Tavukçu kampanyası               │
│ 5 dakika önce                  → │  ← satır: title + relative time + chevron
├──────────────────────────────────┤
│ Sevgililer günü planlaması       │
│ 2 saat önce                    → │
├──────────────────────────────────┤
│ Eski sohbet                      │
│ 1 gün önce                     → │
│                                  │
│                                  │
│                       ╭─────────╮│
│                       │+ Yeni   ││  ← floating bottom-right pill
│                       │ sohbet  ││     (siyah bg, krem text)
│                       ╰─────────╯│
│ ┌──────────────────────────────┐ │
│ │ 🔍 Search                    │ │  ← v1.5'te aktif, v1 disabled placeholder
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

**Tasarım detayları**:
- Font: başlık satırı Fraunces, time gri ufak, satırlar arası 1px hairline
- Tap target: tüm satır clickable, sağda chevron sembol
- Long-press / context menu (v1.5): rename, archive, delete
- v1'de sadece tap → o session'ı yükle + home'a göç
- Header'daki filter ikonu (▽) v1'de pasif (Today/All/Archived gruplama v1.5)
- Drawer'dan açılırken ≡ tap kapatma backdrop'ı

**Drawer "Recla" route değişimi**:
- Şu an: `showScreen('home')` → boş home aç (eski davranış)
- Yeni: `showScreen('chats')` → liste aç → kullanıcı ya mevcut bir sohbete tıklar ya da "+ Yeni sohbet" → home'a session_id ile gider

**Chat satırına tıklama akışı**:
1. `window.RECLA.currentSessionId = clickedId`
2. `localStorage.setItem('recla.session_id', clickedId)`
3. Home'a yönlen: `showScreen('home')`
4. Home boot'unda `currentSessionId` varsa o session'ın mesajlarını `chat_messages` join + yükle
5. Composer hazır, "kaldığı yerden" devam

**"+ Yeni sohbet" akışı**:
1. Edge function'a POST `/chat` body'sinde `session_id: null` (veya hiç yok)
2. Edge function yeni session yarat, response header `x-recla-session-id` ile döndür
3. Frontend bunu state'e + localStorage'a yazar
4. Sonraki mesajlar bu session'a düşer

---

## Bilinen state (8) — A6 SMOKE TEST sonucu (17 May 23:00)

Kullanıcı iPhone'da test etti. Sonuçlar:

✅ **Çalışan**:
- ● LIVE rozeti yanıyor (siyah, monochrome)
- Drawer 5 slot: Recla / Reader Claud / Raporlar / Sistemler / Müşteriler
- Composer placeholder: "Reader Claud'a yaz..."
- Hero glyph monochrome (mercan değil)
- "selam" mesajı user balonu olarak gösterildi

❌ **Bug'lar**:

### B1 — KRITIK: ANTHROPIC_API_KEY edge function'a ulaşmıyor
Hata: *"Could not resolve authentication method. Expected either apiKey or authToken to be set."*
Bu Anthropic SDK hatası — edge function `Deno.env.get('ANTHROPIC_API_KEY')` boş döndürdü. Secret set değil veya isim yanlış.

**Çözüm**: `supabase secrets list --project-ref ksbxeauuxzcwsccfjgpc` ile kontrol. Yoksa:
`supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref ksbxeauuxzcwsccfjgpc`

### B2 — Devbar görünür (production'da olmamalı)
Alt köşede "Onboarding / Home / Katalog / Ayarlar" devbar var. Son kullanıcı bunu görmemeli — `#devbar` element'i production'da `display:none` olmalı. Veya tamamen kaldır.

### B3 — Floating CTA "Yeni tarama" → "Yeni iş"
Sağ alt köşede `#rc-scan` pill hala "● Yeni tarama" diyor. Drawer footer "+ Yeni iş" yaptık ama bu floating CTA güncellenmedi.

---

## Bilinen state (7) — Tamamlanan / sıradaki / sonraki

✅ **Tamamlanan**:
- A1: Supabase project create
- A2: Migrations 0001 + 0002 apply
- A3: ANTHROPIC_API_KEY secret set
- Frontend code (claude-driven home, drawer, composer)
- Edge function code (4 endpoint, SSE chat, 9 tool, Opus 4.7 + thinking + web search)
- **UX pivot commit `dcd8d9a`**: 5-slot drawer (Recla / Reader Claud / Raporlar / Sistemler / Müşteriler), 2-tier hero, Türkçe composer placeholder, sw v14
- **Sistemler commit `b0da288`**: 5 sistem (Consultant default + Reels/SEO/Web/Reklam) UI + localStorage state + hero dynamic top line
- **Maskot commit `25921ed`**: A+B+D bileşik SVG glyph (dış halka + ✱ asterisk + R kavisi + merkez nokta) + 7 mod (idle/thinking/search/tool/stress/error/sleep) + SSE stream entegrasyonu
- **A4: Edge function `claude-proxy` deploy** ✅ — Kullanıcının Mac'inden `supabase functions deploy claude-proxy --no-verify-jwt --project-ref ksbxeauuxzcwsccfjgpc`. Smoke test HTTP 400 (auth eksik = doğru cevap, endpoint canlı).

🔄 **Sıradaki** (bu plan): **A5 — Google OAuth provider enable**
Kullanıcının recla.app'te "Google ile devam" butonu hata vermesin diye gerekli. Browser-only iş, kullanıcı tarafı.

⏳ **Yakın sıra**:
- Branch `claude/read-chat-messages-bFt2Q` → main merge (Vercel auto-deploy)
- E2E smoke test: recla.app/#/connect → Google → home → "selam" → Reader Claud cevap akar

⏳ **Sonra** (B-layer):
- n8n Railway'de host
- Workflows import: `lead-pipeline.json`, `batch-fire.json`
- 360dialog WhatsApp BSP başvuru + onay
- Google Cloud Places API key + Calendar OAuth
- 100 İstanbul tavukçu lead taraması + ilk batch + ilk satış

---

# A5 — Google OAuth provider enable (browser-only, kullanıcı tarafı)

## Context

A4 başarıyla tamamlandı — edge function canlı, HTTP 400 ile yanıt veriyor. Şimdi kullanıcının `recla.app/#/connect` modalında **"Google ile devam"** butonuna basabilmesi için Supabase Dashboard'da Google OAuth provider aktif olmalı. Şu an Disabled (kullanıcı screenshot ile doğruladı).

İki parça iş:
1. **Google Cloud Console**: Kullanıcının Google hesabında OAuth consent screen + Web application Client ID/Secret oluştur
2. **Supabase Dashboard**: Client ID + Secret'ı yapıştır + Enable toggle

## Önemli detaylar

| Konu | Değer |
|---|---|
| Authorized JavaScript origin | `https://recla.app` |
| Authorized redirect URI | `https://ksbxeauuxzcwsccfjgpc.supabase.co/auth/v1/callback` |
| Authorized domains | `supabase.co`, `recla.app` |
| User type | External |
| App name | Recla |
| Publishing status | Testing (kullanıcının Gmail'i Test Users'a eklenir) |

## Execution

Bu plan kullanıcıya **adım adım** terminal-dışı talimatları içeriyor (browser-only). Plan onaylanır onaylanmaz kullanıcıya iletilir.

### A5.1 — Google Cloud Console (~7 dk)
1. https://console.cloud.google.com/apis/credentials/consent — proje yoksa `Recla` adıyla yeni proje, External user type, App name=Recla, support email=kullanıcının Gmail'i, home=https://recla.app, authorized domains=supabase.co + recla.app, dev contact=kullanıcının Gmail'i. Test users'a kullanıcının Gmail'i eklenir.
2. https://console.cloud.google.com/apis/credentials → Create credentials → OAuth client ID → Web application → name "Recla Auth" → JS origin `https://recla.app` + redirect URI `https://ksbxeauuxzcwsccfjgpc.supabase.co/auth/v1/callback` → Create → Client ID + Secret kopyala.

### A5.2 — Supabase (~2 dk)
1. https://supabase.com/dashboard/project/ksbxeauuxzcwsccfjgpc/auth/providers → Google satırı
2. Toggle Enable
3. Client ID + Client Secret yapıştır
4. Save

### A5.3 — Smoke test (~1 dk)
1. `recla.app/#/connect` aç (kullanıcı iPhone'da)
2. Supabase URL: `https://ksbxeauuxzcwsccfjgpc.supabase.co`
3. Anon key: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtzYnhlYXV1eHpjd3NjY2ZqZ3BjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg5NTc4NjgsImV4cCI6MjA5NDUzMzg2OH0.ir2v4COBL-s8VacbRAVcru-k80s6QMQk2RdAJ5ov1AE`
4. n8n Webhook Base: BOŞ BIRAK (henüz n8n yok)
5. Google ile devam → Google ekranı → onay → recla.app'e döner
6. Sağ üst yeşil **● LIVE** rozeti gözükmeli
7. Composer'a "selam" yaz → maskot **thinking** moduna geçmeli (asterisk dönüyor) → Reader Claud streaming cevap akmalı

## Risk + edge case

- **OAuth consent screen Verification Required**: Production'a almadan Test mode'da kalır. Kullanıcı Test users listesinde olduğu sürece sorun yok. Reyhan (v2 pilot) eklenecekse ya Test users'a eklenir ya da app published'e geçer (Google review gerekir).
- **Redirect URI mismatch**: Tipik hata — `supabase.co/auth/v1/callback` URL'inde yanlış proje ref. `ksbxeauuxzcwsccfjgpc` doğru olmalı.
- **HTTPS only**: Google production'da `http://localhost` gibi şeyleri kabul etmez. recla.app HTTPS olduğu için sorun yok.
- **Browser cookie/PWA**: İlk Google login'de browser cookie yazar; PWA'da install edildiyse SFSafariViewController kullanır, Safari oturumunu paylaşır.

## Out of scope (sonraki turlar)

- E2E test sonrası: branch'i main'e merge (Vercel deploy)
- B-layer (n8n + 360dialog + Places)
- Reyhan onboarding (v2 SaaS)

## Açık konular / unutulmuş olabilecekler (kullanıcı doldurmalı)

Önceki sohbet çöküşünden dolayı bu oturuma taşınmayan, doldurulması gereken bilgiler:

1. **Kullanıcının iş tarihçesi** — geçmiş müşteri referansı, başarı/başarısızlık örneği var mı?
2. **Reyhan** — kim, ne iş yapıyor, neden v2 pilotu olacak, hangi sektör?
3. **Tavukçu segmenti detayları** — fiyat aralığı (paket başına), ton (samimi-profesyonel karma default ama daha net mi)?
4. **WhatsApp BSP** — 360dialog default ama kesin karar mı? Twilio değerlendirildi reddedildi mi?
5. **Bütçe / deadline** — 2 haftalık takvim hard mı, esnek mi? Maliyet üst sınırı (Anthropic faturası, 360dialog €39/ay vs.)?
6. **Meta App Review** — başvuruldu mu, başvurulacak mı, vazgeçildi mi?
7. **Önceki teknik kararlar** — Supabase cloud kesin mi (self-host alternatifi vardı)? Firebase/AWS reddedildi mi?
8. **UX silinen başka şeyler** — onboarding gitti; başka silinmek istenen ekran/feature var mı?
9. **Marka / brand kararları** — "Recla" + "Reader Claud" isim nasıl bulundu, alternatifler vardı mı? Logo/renk seti var mı?
10. **Para tarafı** — Anthropic faturası kim ödüyor? Diğer servis abonelikleri kimin üstüne? Pilot maliyeti kullanıcı mı karşılıyor?
11. **Pilot satış fiyatı** — Tavukçuya satılacak paket Tl bazında ne, başarı durumunda ilk satış geliri tahmini ne?
12. **Kullanıcı onay yorgunluğu mitigation** — Her batch için manuel onay v1 spec, ama günde 50 lead'lik batch'lerde kullanıcı yorulur — auto-approve bant'ı var mı, yoksa hep manuel mi?

## Bu plan dosyasının kapsamı

Aşağıda iki ana bölüm var:
1. **Session State Mirror** (yukarıda) — recovery için her şey.
2. **A4 Deploy Plan** (aşağıda) — bu turun aktif görevi: edge function deploy.

---

# Bu turun execution sırası (plan onaylanınca)

1. **index.html refactor** — Drawer'da Claude→Recla mapping uygula:
   - Anasayfa / Sohbetler / 📊 Raporlar ("yakında" placeholder) / Kanallar / Ayarlar
   - Home: ✱ + "Reader Claud" + composer (`+ / Opus 4.7 Adaptive / 🎤 / ⬛`)
   - Chat stream wiring (SSE parser → balon render → tool indicator)
   - Onay UI: awaiting_approval batch'leri için yeşil "Onayla & gönder" + kırmızı "İptal"
2. **sw.js cache bump**: `recla-shell-v13` → `recla-shell-v14`.
3. **Edge function doğrulama** (kullanıcı elden geçirdi): system prompt'ta *"asla doğrudan gönderme"* kuralı, `recla_send_*` tool'ları sadece draft + kuyruk, `recla_approve_batch` tool'u eklendi mi kontrol.
4. **Migrations**: `batches.status` enum'da `'awaiting_approval'` var mı doğrula; yoksa `0003_approval.sql` ekle.
5. **Git**: Untracked + edited dosyaları commit + push (stop-hook uyarısı bunu istiyor).
6. **A4 deploy** (aşağıdaki bölüm): Supabase PAT al → CLI link → `supabase functions deploy claude-proxy`.
7. **Smoke test**: `node -e "fetch(...)"` ile 4 endpoint'i ping'le (200/400/401 bekleniyor).
8. **Kullanıcıya rapor**: deploy URL, dashboard linki, PAT revoke direktifi.

### Out of scope (v1.5'e ertelenenler)
- `recla_send_email`, `recla_generate_report`, `recla_book_calendar` tool'ları
- Google Sheets API entegrasyonu
- Push bildirim (kullanıcı telefonuna onay isteme)

### Out of scope (v2/v3'e ertelenenler)
- Telegram bot (@ReclaBot)
- WhatsApp Recla bot ingress
- `owner_messaging_channels` tablosu
- Üç-ağız-tek-beyin multi-ingress

---

# A4 — `claude-proxy` Edge Function deploy (zero-local, this container)

## Context

User'ın direktifi: hiçbir şey lokale çekilmesin — iPhone/iPad/herhangi bir tarayıcıdan geliştirme devam edebilsin. A1-A3 tamamlandı (Supabase project `ksbxeauuxzcwsccfjgpc` kuruldu, migrations `0001_init.sql` + `0002_chat.sql` uygulandı, `ANTHROPIC_API_KEY` zaten Supabase secret olarak set edildi — kullanıcı onayladı).

Bu turun tek hedefi: **`supabase/functions/claude-proxy/index.ts`'i bu Claude Code on the web container'ından deploy etmek**, böylece `/draft`, `/score`, `/reply`, `/chat` endpoint'leri canlı olsun. A5 (Google OAuth provider enable) bu plan dışında, browser-only kalır.

## Ground truth (exploration sonucu)

| Konu | Durum |
|---|---|
| Branch / commit | `claude/read-chat-messages-bFt2Q` @ `d2421b0` ✓ (working tree temiz) |
| `supabase/functions/claude-proxy/index.ts` | 915 satır, 4 endpoint hazır (`/draft`, `/score`, `/reply`, `/chat` SSE) ✓ |
| `supabase/migrations/0001_init.sql`, `0002_chat.sql` | Dosyalar var, Supabase'e uygulanmış (kullanıcı onayı) ✓ |
| `supabase/config.toml` | **YOK** — `--project-ref` flag ile geçilecek (config.toml oluşturmaya gerek yok) |
| `supabase` CLI | **YOK** (container'da kurulu değil) |
| `node` v22.22.2 / `npm` v10.9.7 | ✓ |
| `curl` / `deno` | **YOK** — verification için `node`'un built-in `fetch`'i kullanılacak |
| `ANTHROPIC_API_KEY` secret | Zaten Supabase'de set ✓ (bu deploy'da dokunulmayacak) |

## Kullanıcıdan tek bir input gerek

**Supabase Personal Access Token (PAT)** — 7-gün expiry'li, kısa-ömürlü:
1. https://supabase.com/dashboard/account/tokens
2. "Generate new token" → name: `claude-code-deploy-a4` → expiry: **7 days**
3. `sbp_...` ile başlayan token'ı bu chat'e paste

PAT sadece project management scope'una kullanıcı; DB secret'larına erişemez. Deploy bitince kullanıcı revoke eder.

## Execution steps (plan onaylanınca)

1. **Supabase CLI kur (no sudo gerekmez)**
   - `npm install --prefix /tmp/sbcli supabase` → binary `/tmp/sbcli/node_modules/.bin/supabase`'de
   - Alternatif fallback: GitHub releases'tan direct binary download (`linux_amd64.tar.gz`) → `/tmp/sb/supabase`
   - `supabase --version` ile sağlama

2. **PAT'i environment'a koy (export, log'lara yazılmaz)**
   - `export SUPABASE_ACCESS_TOKEN=<kullanıcının paste'i>`
   - Container ephemeral; PAT process scope'unda kalır

3. **Project'e link**
   - `cd /home/user/Recla && supabase link --project-ref ksbxeauuxzcwsccfjgpc`
   - Bu komut `supabase/config.toml` üretebilir; eğer üretirse **commit edilmeyecek** (project_id zaten public, ama tutarlılık adına `.gitignore` veya manuel temizleme)

4. **Function deploy**
   - `supabase functions deploy claude-proxy --no-verify-jwt --project-ref ksbxeauuxzcwsccfjgpc`
   - `--no-verify-jwt` çünkü endpoint kendi auth kontrolünü Anthropic key + user JWT okuma katmanında yapıyor (plan dokümanındaki spec)

5. **Doğrulama** (`curl` yok → `node -e` ile)
   ```bash
   node -e "fetch('https://ksbxeauuxzcwsccfjgpc.supabase.co/functions/v1/claude-proxy/chat',{method:'POST'}).then(r=>r.text().then(t=>console.log(r.status, t.slice(0,200))))"
   ```
   - Beklenen: HTTP 400 veya 401 + "missing auth" / benzeri mesaj. Endpoint canlı; auth'sız reddediliyor.
   - Aynı sağlamayı `/draft`, `/score`, `/reply` için tekrarla (kısa).

6. **Kullanıcıya bildirim + PAT revoke direktifi**
   - "Deploy bitti. Dashboard → Account → Access Tokens → `claude-code-deploy-a4` → Revoke (30 sn)."
   - `unset SUPABASE_ACCESS_TOKEN` (cosmetic — container zaten ephemeral)

## Critical files

Bu turda **hiçbir dosya değişmiyor**. Yalnız Supabase'in remote state'i güncellenir (function record + version bump). `supabase link` `supabase/config.toml` oluşturursa onu da push etmiyoruz (git'e gitmemesi tercih).

## Verification (deploy başarı kriteri)

1. `node -e "fetch('https://ksbxeauuxzcwsccfjgpc.supabase.co/functions/v1/claude-proxy/chat',{method:'POST'}).then(r=>console.log(r.status))"` → **200/400/401** (5xx değil)
2. Supabase Dashboard → Edge Functions → `claude-proxy` listede "Deployed" görünür, version no güncellenmiş
3. `recla.app/#/connect` → Google ile devam → "selam" yaz → Claude streaming cevap (bu adım A5 sonrası, ayrı turda)

## Risk + edge case

- **`npm install supabase` Linux/glibc uyumsuzluğu**: container Linux 6.18.5 x86_64; supabase npm paketi platform binary indiriyor. Başarısız olursa GitHub releases'tan tarball fallback (`https://github.com/supabase/cli/releases/latest`).
- **`supabase link` interactive prompt**: bazen DB password sorar (functions için gereksiz). `--password ""` veya `SUPABASE_DB_PASSWORD=""` env ile susturulur; gerekirse `supabase link --project-ref ... --debug` ile teşhis.
- **Network sandbox kısıtı**: bu container'ın outbound network policy'si `supabase.com`'a izin vermeyebilir. İlk komutta network failure görülürse user'a "environment network policy bu hostu engelliyor; Supabase Dashboard → Functions → Upload zip ile yapalım" fallback'i önerilir.
- **PAT görünürlüğü**: PAT chat'e paste edilince transcript'te kalır. Mitigation: 7-gün expiry + deploy sonrası immediate revoke. Token, scope-limited (project management only, DB değil).
- **`config.toml` oluşması**: `supabase link` bunu yaratabilir. Commit'lemeyeceğiz; iş bitince `git checkout -- supabase/config.toml` veya `.gitignore`'a ekleme.

## Out of scope (sonraki turlar)

- **A5**: Google OAuth provider Supabase Dashboard'dan enable + Google Cloud Console OAuth client — browser-only, kullanıcı tarafı.
- **B-layer (n8n)**: Railway/Render/n8n.cloud üzerinden host edilecek; bu turda planlanmıyor.
- **Frontend smoke test**: A5 bitince `recla.app`'te uçtan uca chat testi.
