# Recla

Recla, küçük işletme kullanıcının elindeki — ona özel bir iPhone'da yaşayan — satış robotunun adı. Robotun kendisi de **Recla** adını taşır (Claude tabanlı AI). Kullanıcı ne sattığını bilir; satmayı, müşteri bulmayı, mesaj yazmayı, web sitesi açmayı, takip etmeyi BİLMEK ZORUNDA KALMAZ — Recla yapar. Kullanıcı tek ekranda konuşur, robot sahada koşar.

## Beş aşama

1. **Keşif** — Google Places + Bionluk + Armut + Instagram cross-reference
2. **Kalifikasyon** — Claude her lead'i kullanıcının ICP'sine göre skorlar
3. **Ulaşım** — WhatsApp Business + IG DM + email, kullanıcının tonunda kişisel açılış
4. **Konuşma + kapatma** — Recla cevap verir, fiyat verir, randevu alır
5. **Teslim** — Framer/Webflow ile site yayında, randevu Google Calendar'da, sipariş kargoda

## Mevcut durum

- **Canlı (yakında)** — [recla.app](https://recla.app) — PWA shell deploy edilebilir, DNS senin elinde
- **v3** — konsol (içeriği): `index.html` (deploy edilen, Recla/tavukçu reality + live wiring) + `outputs/reader_claud_app_v3.html` (eski snapshot)
- **v1 backend** — scaffolding hazır (Supabase şema + Claude proxy + n8n flows: lead-pipeline + batch-fire + wa-webhook). Kurulum: [`infra/setup.md`](./infra/setup.md)

## Canlı moda geçiş (mock → live)

App default'ta mock veriyle çalışır. Supabase'i bağlamak için:

1. Supabase projeni aç (bkz. `infra/setup.md` §2), migration'ı uygula.
2. recla.app'i tarayıcıda aç → URL'ye `#/connect` ekle (`https://recla.app/#/connect`)
3. Açılan modal'a yapıştır:
   - Supabase URL (`https://xxx.supabase.co`)
   - Supabase Anon Key (Settings → API → `anon public`)
   - n8n Webhook Base (opsiyonel, ileride lead-pipeline tetiklemek için)
4. Email + şifre → "Kayıt ol" (ilk sefer) veya "Giriş yap"
5. Sayfa reload → sağ üstte yeşil **● LIVE** badge görürsün, `owners` tablosuna kendi satırın açılmış olur, CONFIG.BUSINESS_NAME owner row'undan hidrate edilir.

Kredensiyaller `localStorage`'da kalır; tarayıcıyı temizlersen ya da yanlış yapıştırırsan tekrar `#/connect` aç.

## Repo yapısı

```
index.html                     deploy edilen PWA shell (manifest + sw bağlı)
manifest.webmanifest           PWA manifest (theme #F5F0E8, standalone)
sw.js                          service worker (shell cache + font SWR)
icon.svg                       512×512 Rc monogram
CNAME                          recla.app (GitHub Pages için)
vercel.json                    cache headers + Permissions-Policy
.vercelignore                  iç karar/denetim belgeleri + n8n/supabase/test/infra/docs/outputs/wa-worker canlıya gitmesin
outputs/                       v3 single-file snapshot (file:// için)
supabase/migrations/           multi-tenant Postgres şeması + RLS
supabase/functions/claude-proxy/   Edge Function — draft + score + reply uçları
n8n/workflows/                 lead-pipeline + batch-fire workflow'ları
infra/setup.md                 v1 kurulum sırası (deploy, DNS, Supabase, n8n, 360dialog, Meta, Google)
.env.example                   env şablonu
```

## v1 — Pilot

İlk son-kullanıcı: uygulamanın kullanıcıyı.
İlk ICP: **İstanbul tavukçuları**.
Satılan paket: web sitesi + reklam + Instagram + içerik + video + full-stack internet satış.
İlk kanal: WhatsApp Business API (360dialog).
Veri modeli: baştan multi-tenant — v2'de ikinci pilot tek SQL insert'le açılır.

Detaylı yol haritası: `/root/.claude/plans/selam-create-a-new-witty-peacock.md` (plan dosyası).

## Üretici · sayfalar elle yazılmaz

`index.html` · `yatirimci.html` · `robots.html` **basılır**, elle düzenlenmez: bir sonraki basımda kaybolur.
Üretici `tools/kur/` altında; nasıl basılacağı, ortam değişkenleri ve kapılar `tools/kur/README.md`'de.
Sayfadaki hiçbir sayı elle yazılmaz; hepsi `kur_ortak.olcum()` ile diskten sayılır ve sayım kayıtla
tutmazsa üretici durur.
