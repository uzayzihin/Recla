# Local Claude Code — pickup prompt

Bu dosya: Cloud Claude Code on the Web oturumundan **Mac M4'teki Local Claude Code**'a geçerken kullanılır.

## Local kurulum (tek seferlik, ~10 dk)

```bash
# 1. Ghostty terminal (opsiyonel ama önerilen — Terminal.app'ten 2-3x hızlı)
brew install --cask ghostty

# 2. Claude Code CLI
curl -fsSL https://claude.ai/install.sh | sh

# 3. claude.ai login (browser açılır, hesabınla auth)
claude
```

## Recla repo'ya gir + Claude başlat

```bash
cd ~/Recla
git checkout main
git pull origin main          # cloud'daki son commit'leri çek
claude
```

## İlk mesaj olarak ŞUNU YAPIŞTIR

```
Recla pilot geliştirmesini Cloud Claude Code on the Web'den buraya
Local Claude Code'a taşıdım. Tüm state docs/PILOT_STATE.md
dosyasında — onu komple oku, çünkü kararlar, persona, terminoloji,
kalan işler hep orada.

Önemli noktalar:
- Branch: claude/read-chat-messages-bFt2Q (main'e ff-merge edilmiş)
- Son commit: c654163 (recla_search_leads → real Google Places)
- Tüm değişiklikler main'e push'lu
- Supabase project: ksbxeauuxzcwsccfjgpc
- Edge function deploy'lu (c654163 dahil)
- Migration'lar: 0001, 0002, 0003 uygulanmış

Kalan işler (PILOT_STATE.md'de daha detaylı):
1. GOOGLE_PLACES_API_KEY Supabase secret eklenmesi
   (Google Cloud → Places API enable → key oluştur →
    `supabase secrets set GOOGLE_PLACES_API_KEY=...
     --project-ref ksbxeauuxzcwsccfjgpc`)
2. iPhone'da gerçek lead arama testi
   (recla.app → "Kadıköy tavukçu ara" → leads tablosuna düşmeli)
3. recla_send_batch için 360dialog wiring veya WhatsApp deep link
   geçici çözüm (kullanıcı 360dialog hesabı açmadan da çalışsın)
4. Recla Core (n8n) — şimdilik bypass'lı, v1.5'te dönülecek
5. Çoklu kanal: Email (v1.5 Resend / Gmail API), Instagram (v1.5 Meta)

Persona kuralları (sıkı):
- Hitap YOK ("hocam", "usta", "kanka" hepsi yasak; "usta" çok nadir
  istisna olabilir)
- "Siz" profesyonel dil
- Ürüne odaklı: "ürününüz", "satışlarınız", "lead'leriniz"
- Sahte "kuruldu" mesajları YOK — gerçek aksiyon ya da gerçek hata
- Kontrollü stresli müteahhit karakteri korunur, sayı odaklı dürüst

Mimari terminoloji (kullanıcı belirledi):
- Recla = Satış Robotu (bütün ürün)
- Recla Control = Reader Claud (Supabase Edge Function)
- Recla Core = n8n (workflow motoru, henüz host edilmedi)

Şu an cloud sandbox'tan local'e taşıdım. PILOT_STATE.md'yi oku,
sonra bana kalan işlerden hangisinden başlayacağımızı sor.
```

## Önemli notlar

- **Repo state:** Tüm kod main branch'te, son commit c654163. Cloud
  Claude oturumu sona erse de repo + Supabase + Vercel canlı kalır.
- **Konuşma context'i:** Local Claude bu cloud sohbetin tarihçesini
  GÖRMEZ. Ama PILOT_STATE.md kararları + persona + durumu yansıtır,
  o yüzden continuity oradan gelir.
- **iPhone test döngüsü:** Local'de Safari → Develop menüsü → iPhone
  (USB bağlı) → Disable Caches ile cache temizleme döngüsü ölür.
  Iterasyon 2.5 dk → 20-30 sn'ye düşer.
- **Cloud sandbox'ı kapatabilirsin** — local geçişten sonra cloud
  Claude'a ihtiyaç yok (iki Claude aynı branch'e push ederse merge
  conflict çıkar). Net kural: bir anda tek aktif Claude.
