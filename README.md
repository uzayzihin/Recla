# Recla

Recla, küçük işletme sahibinin elindeki — ona özel bir iPhone'da yaşayan — satış robotunun adı. İçinde **Reader Claud** koşar (Claude tabanlı AI). Sahip ne sattığını bilir; satmayı, müşteri bulmayı, mesaj yazmayı, web sitesi açmayı, takip etmeyi BİLMEK ZORUNDA KALMAZ — Recla yapar. Sahip tek ekranda konuşur, robot sahada koşar.

## Beş aşama

1. **Keşif** — Google Places + Bionluk + Armut + Instagram cross-reference
2. **Kalifikasyon** — Claude her lead'i sahibin ICP'sine göre skorlar
3. **Ulaşım** — WhatsApp Business + IG DM + email, sahibin tonunda kişisel açılış
4. **Konuşma + kapatma** — Recla cevap verir, fiyat verir, randevu alır
5. **Teslim** — Framer/Webflow ile site yayında, randevu Google Calendar'da, sipariş kargoda

## Mevcut durum

- **Canlı (yakında)** — [recla.app](https://recla.app) — PWA shell deploy edilebilir, DNS senin elinde
- **v3** — mock konsol (içeriği): `index.html` (deploy edilen) + `outputs/reader_claud_app_v3.html` (snapshot)
- **v1 backend** — scaffolding hazır (Supabase şema + Claude proxy + n8n flows). Kurulum: [`infra/setup.md`](./infra/setup.md)

## Repo yapısı

```
index.html                     deploy edilen PWA shell (manifest + sw bağlı)
manifest.webmanifest           PWA manifest (theme #F5F0E8, standalone)
sw.js                          service worker (shell cache + font SWR)
icon.svg                       512×512 Rc monogram
CNAME                          recla.app (GitHub Pages için)
vercel.json                    cache headers + Permissions-Policy
outputs/                       v3 single-file snapshot (file:// için)
supabase/migrations/           multi-tenant Postgres şeması + RLS
supabase/functions/claude-proxy/   Edge Function — draft + score + reply uçları
n8n/workflows/                 lead-pipeline + batch-fire workflow'ları
infra/setup.md                 v1 kurulum sırası (deploy, DNS, Supabase, n8n, 360dialog, Meta, Google)
.env.example                   env şablonu
```

## v1 — Pilot

İlk son-kullanıcı: uygulamanın sahibi.
İlk ICP: **İstanbul tavukçuları**.
Satılan paket: web sitesi + reklam + Instagram + içerik + video + full-stack internet satış.
İlk kanal: WhatsApp Business API (360dialog).
Veri modeli: baştan multi-tenant — v2'de ikinci pilot tek SQL insert'le açılır.

Detaylı yol haritası: `/root/.claude/plans/selam-create-a-new-witty-peacock.md` (plan dosyası).
