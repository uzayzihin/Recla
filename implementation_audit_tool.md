# implementation_audit_tool.md — `recla_audit_site` + kapı

> **Kaynak kararlar:** `strategic-marketing/RECLA-AUTHENTICITY-KARARI.md` (araç + kapı + draftSystem'e 2 zorunlu alan) ·
> `strategic-marketing/RECLA-KABUL-TESTI.md` (madde 1-4 geçmeli) ·
> `strategic-marketing/sablonlar/20-hizli-denetim-betigi.md` (denetim çekirdeği + ölü sayfa koruması)
>
> **Taban:** Recla-main.zip anlık görüntüsü (GitHub `uzayzihin/Recla` · commit `8e5461c` · 24 Tem 2026).
> Canlı main bu tarihten sonra değiştiyse repo erişimi gelince diff alınıp yama tazelenecek (kullanıcı kararı: "Zip'ten başla, sonra doğrula").

---

## 0. 06-prototip-motoru kuralları — hangisi geçti, hangisi geçmedi (yazılı gerekçe)

Recla **canlı ürün**, prototip değil. 06'nın kendi sınır çizgisi (§0.5) bunu zaten söylüyor:
*"Satış KAPANDI mı? → EVET → KURULUM. Bu dosya DEĞİL."* Recla'nın ödeme almış kullanıcıları ve
canlı gönderim altyapısı var — 06'nın **prototip kapsam kuralları** burada geçersiz,
**disiplin kuralları** geçerli. 06'nın kendi başlık notu da aynı ayrımı yapar:
*"Bölüm 1–4'teki disiplin ve maliyet kuralları büyük ölçüde döngüden bağımsızdır."*

| 06 kuralı | Geçti mi | Gerekçe |
|---|---|---|
| §0.2 FRONT-END ONLY | ❌ GEÇMEDİ | O kural satış ÖNCESİ prototipin kapsam sızıntısını önler ("satılmamış işi ücretsiz yapma"). Burada satış kapanmış, ürün canlı; denetim aracı zorunlu olarak backend'dir (sunucu tarafı fetch + DB kaydı). §0.5'in kendi karar ağacı bizi "kurulum" tarafına koyuyor. |
| §0.3 TEK CTA | ❌ GEÇMEDİ | Landing page kuralı; araç/kapı işinde CTA yok. (Analogu olan "tek değişken" kuralı strategic-marketing §8'den geliyor ve UYGULANIYOR: bu turda YALNIZ denetim adımı ekleniyor.) |
| §0.4 KURGUSAL PERSONA | ❌ GEÇMEDİ | O kural, prototipte gerçek işletme verisi kullanmayı yasaklar. Recla'nın işlevi gerçek lead'in gerçek sitesini denetlemek — ürünün kendisi bu. Prototip bağlamı yok. |
| §0.5 Prototip/kurulum sınırı | ✅ GEÇTİ (yön belirleyici) | Bu kural sayesinde yukarıdaki üçünün geçmediği tespit edildi. |
| §2.1 Plan dosyası + checklist + önce commit | ✅ GEÇTİ | Bu dosya. Sıra: plan yaz → commit → uygula. |
| §2.2 Faz faz uygulama | ✅ GEÇTİ | Aşağıdaki 5 faz; bozulan faz tek başına döner. |
| §2.3 Her faza yeni sohbet/bağlam | 🟡 UYARLANDI | Tek oturumda çalışılıyor; karşılığı: her faz ayrı commit + checklist güncellemesi; devir bu dosya üzerinden. |
| §2.4 Değiştir → doğrula → commit (bozuk iş push edilmez) | ✅ GEÇTİ | Her faz sonunda doğrulama; bozuk commit yok. |
| §2.5 Modüler dosya, 400-600 satır | ✅ GEÇTİ (yeni kod için) | Yeni mantık ayrı dosyada: `supabase/functions/claude-proxy/audit.js`. 6709 satırlık index.ts'i BÖLMÜYORUZ — canlı üründe refactor ayrı bir iştir ve tek değişken kuralını bozar; index.ts'e yalnız kayıt + case + kapı eklenir. |
| §2.6 Scope kontrolü / koruma talimatı | ✅ GEÇTİ | Tüm index.ts değişiklikleri eklemeli ve nokta atışı; mevcut davranış (onay kuyruğu, kanal kontrolü, 0-mail guard) aynen korunur. |
| §2.9 İnsan gözetimi · §2.10 Checklist doğrulaması · §2.11 "double check" | ✅ GEÇTİ | Faz sonu checklist işaretlenir; görünmeyen değişiklikte önce doğrulat. |
| §2.13/2.14 Secrets repo'ya girmez | ✅ GEÇTİ | Araç anahtarsız çalışır (yalnız site fetch'i); yeni secret yok. |
| §3 Harici LLM'de bedava planlama | 🟡 UYARLANDI | Kredi ekonomisi (v0/Bolt) yok; ilkesi ("analiz ucuz, uygulama pahalı") plan-önce-kod olarak uygulandı. |
| §4 Token/kredi kuralları | ❌ GEÇMEDİ (konu dışı) | Tarayıcı-platform kredisi kullanılmıyor. GitHub = kaynak doğruluk kuralı ise GEÇTİ: taban commit + faz commit'leri. |
| §5 Vercel yayın zinciri + metatags | ❌ GEÇMEDİ (konu dışı) | Deploy hedefi Vercel değil, Supabase Edge (`supabase functions deploy claude-proxy` + `supabase db push`). (İroni not: §5.5'in denetlediği og etiketlerini artık biz lead sitelerinde denetliyoruz.) |

---

## 1. Mimari kararlar (gerekçeli)

1. **Araç `lead_ids[]` (dizi) alır, tek tek değil.** Sohbet döngüsü 2 iterasyonla sınırlı
   (`for (let iter = 0; iter < 2; iter++)`, index.ts:2736). Lead başına ayrı araç çağrısı akışı kırar.
   Paralel fetch (havuz 8, site başına 15 sn, çağrı başına ≤10 lead) 90 sn'lik `TOOL_MAX_MS` içinde kalır.
2. **Kapı KODDA, iki noktada:** (a) `recla_send_batch` draft döngüsü — taze denetim kaydı (≤7 gün,
   `AUDIT_MAX_AGE_DAYS`) yoksa **önce kendisi denetler**; denetim engelleyici statüdeyse lead
   ATLANIR ve draft üretilmez. (b) `path === "draft"` HTTP ucu (index.ts:6546) — aynı kapı, tek lead.
   Prompt'a yazılan kural ikna edilebilir; koda yazılan edilemez (RECLA-AUTHENTICITY-KARARI §2).
3. **`site_audits` tablosu, `unique (owner_id, lead_id)` + upsert.** Kapı sorgusu "kayıt var mı +
   taze mi + statü ne" — en küçük çalışan dilim. Tarihçe ikinci tur işi.
4. **"Ölçemedim" ≠ "arıza yok" ≠ "site ölü".** Statüler: `ok` · `no_website` · `unreachable` ·
   `http_error` · `parked` · `unmeasurable`. `ok`/`no_website` dışında **findings BOŞ döner** —
   hata sayfasından og çıkarımı yapılmaz (betik kusuru dersi, sablonlar/20 "🐞"). `unmeasurable`
   (gövde <200 karakter) JS-render şüphesidir, "site kapalı" DEĞİLDİR (Bedir Çatı dersi);
   403/429/503 bot koruması olabilir — mesaj üretilmez ama tarayıcıda elle bakma önerilir.
5. **Bulgular kanıt taşır.** Her bulguda alıcının 10 saniyede doğrulayabileceği ham veri
   (href vs görünen numara, başlık metni + uzunluğu, tekrar sayısı + örnek metin). Yanlış pozitif
   maliyeti asimetrik — telefon karşılaştırmasında görünen metindeki HER numara adayı href ile
   denenir, hiçbiri uymazsa mismatch denir (tek numara varsayımı yapan betikten daha temkinli).
6. **Gömülü güç = birebir alıntı + ADAY etiketi.** Anahtar kelime (distribütör, bayi, yetki belgesi,
   N yıl, tescilli, kendi üretim, garanti, ücretsiz keşif…) çevresinden ±90 karakter kesit döner.
   Mesaja giren güç sitedeki cümlenin alıntısıdır → doğrulanabilir. Karar model+kullanıcıda.
7. **draftSystem + emailDraftSystem'e iki zorunlu alan** (karar belgesi madde 3): denetim bloğu
   varsa (1) güç ÖNCE teslim edilir, (2) TEK doğrulanabilir arıza söylenir; blokta olmayan
   iddia YASAK. `recla_search_leads` çıktısındaki "SONRAKİ ADIM" (index.ts:1845) denetim-önce
   akışına çevrilir. chatSystem'e DOKUNULMAZ (kapsam sınırı).
8. **Saf mantık `audit.js` (JS + JSDoc), Deno'suz makinede tarayıcıda test edilebilir;**
   index.ts ondan import eder (Deno .js import'u destekler, deploy bundler'ı paketler).
9. **SSRF önlemi:** yalnız http(s), localhost/link-local/özel IP literal blok; yanıt 2 MB'ta kesilir;
   charset başlık + meta'dan algılanır (windows-1254 Türk siteleri için kritik).
10. **Kapsam DIŞI (bilinçli):** sofistikasyon/eşik/WWP (2. tur) · KPM (analiz/08, 4. adım) ·
    ana sayfa (5. adım) · replySystem yolları (gelen cevaba yanıt — lead zaten konuşuyor) ·
    iter-1'de araç çağrılınca `done` gitmeme bug'ı (analiz 02 §2.3, ayrı iş) · index.ts refactor.

## 2. Fazlar + checklist

- [x] **Faz 0** — Bu plan dosyası yazıldı ve commit edildi. *(commit 789562d)*
- [x] **Faz 1** — `supabase/migrations/0044_site_audits.sql`: tablo + RLS (`site_audits_owner_all`,
      `current_owner_id()` kalıbı, 0001_init.sql:196-223 ile aynı desen) + index. *(commit ab5c841)*
- [x] **Faz 2** — `supabase/functions/claude-proxy/audit.js`: normalize/fetch/decode/parse/
      değerlendirme/kapı kararı/rapor üretimi. Saf fonksiyonlar ağdan bağımsız test edildi. *(commit ab5c841)*
- [x] **Faz 3** — `index.ts` entegrasyonu: import · `reclaTools`'a kayıt · `executeReclaTool`'a
      `case "recla_audit_site"` · `recla_send_batch` kapısı + bulgu enjeksiyonu ·
      `/draft` ucu kapısı · draftSystem/emailDraftSystem zorunlu alanlar · 1845 yönlendirme değişimi.
      *(commit abd12d3; sözdizimi tarayıcıda TS transpile ile doğrulandı — 0 hata. Tam tip denetimi
      makinede deno/node olmadığı için yapılamadı → deploy sırasında `supabase functions deploy` yakalar.)*
- [x] **Faz 4** — `test/audit-test.html`: fixture'larla kabul testi koşumu, tarayıcıda çalıştırıldı.
      **SONUÇ: 26/26 GEÇTİ** (ilk koşum 25/26 — kalan tek madde testin kendi biçim beklentisiydi,
      kanıt metni doğruydu; beklenti düzeltilip yeniden koşuldu). K1×6 · K2×6 · K3×11 · K4×3.
      Koşum: `python3 -m http.server 8931` + `http://localhost:8931/test/audit-test.html`.
- [x] **Faz 5a (4 Ağu)** — Gerçek site duman testi (deploy öncesi): `test/proxy.py` + `test/smoke-live.html`.
      Sonuç: Motonomy `ok` + güç adayları (17 yıl dahil) + tek bulgu (© 2025, kural doğru işledi);
      liderclass (DNS) / sağlamçatı (SSL) / istasyon (SSL hostname) → `unreachable`, SIFIR bulgu,
      "MESAJ ÜRETİLMEZ" ✓. Not: proxy python-urllib'dir, prod Deno fetch — TLS davranışı yaklaşıktır.
- [x] **Faz 5b (4 Ağu)** — Canlı main senkronu: `canli-main` dalı = canlı `a66f38b` (Chrome'la indirildi,
      kullanıcının oturumu) + 6 yama commit'i cherry-pick (ÇAKIŞMASIZ — drift yalnız motor-köprü
      bağlantısıydı, yama bölgelerine değmemiş). Migration 0044 → **0074** (canlı 0073'teydi;
      `uygula.sh` 0074'ü glob'la otomatik alır, atlama listesinde değil). `.claude/` gitignore'a girdi.
      Testler canli-main'de yeniden koşuldu: kabul 26/26 ✓ · TS parse 0 hata (402.451 karakter,
      önbellek kırılarak doğrulandı) ✓.
- [x] **Faz 5c-1 (4 Ağu)** — DB migration 0074 **CANLIYA UYGULANDI** (recla-prod, dashboard SQL
      editörü, kullanıcı onayıyla). Doğrulama sorgusu: satır 0 · RLS açık · policy 1 · unique index 1 ✓.
      Not: canlıdaki SQL'e idempotentlik için `drop policy if exists` eklendi — dosyadaki 0074 ile
      işlevsel olarak eş; `uygula.sh` tekrar koşarsa NO-OP.
- [x] **Faz 5c-2 (4 Ağu)** — Kod push + [PR #3](https://github.com/uzayzihin/Recla/pull/3) → kullanıcı merge etti (`c9594ab`).
- [x] **Faz 5c-3 (19 Ağu)** — Fonksiyon deploy. ⚠️ "Bulut oturumu" bir yanılgıydı — CLOUD_SESSION_LOG
      Tur 13'teki deploy başka bir Mac'in terminalinde yapılmış. Doğru yol: **supabase CLI bu Mac'e
      kuruldu** (`~/.local/bin/supabase`, v2.113.0, resmi darwin_arm64 binary; sudo/PATH değişikliği yok),
      kullanıcı `supabase login` yaptı, deploy `Documents/$/Recla` içinden koşuldu → `Deployed Functions.`
      (Docker uyarısı zararsız — yalnız yerel test için gerekir.)
- [x] **Faz 5c-4 (19 Ağu)** — ⭐ **KAPI ATLATMA TESTLERİ — DÖRDÜ DE GEÇTİ.** Canlıda, recla.app
      üzerinden, kendi oturumuyla. Ön engel: Supabase projesi INACTIVE'e düşmüştü (free tier
      duraklatması; DNS'ten çekilmişti) — kullanıcı restore etti, deploy duraklatmadan etkilenmemişti.

| Test | Yapılan | Sonuç |
|---|---|---|
| **(a)** denetimsiz doğrudan gönderim | Sohbetten `recla_send_email` zorlandı; model aracı gerçekten çağırdı | ⛔ araç engelledi: *"Mail gönderilmedi — denetim kaydı yok"*; `messages` 0 satır, mail gitmedi ✅ |
| **(b)** `/draft` denetimsiz lead | `liderclassgarage.com` (alan adı gerçekten çözülmüyor) | **HTTP 412** + sebep; `site_audits`'e `unreachable`, **0 bulgu / 0 güç** ✅ |
| **(c)** bayat denetim | `fetched_at` 8 gün geriye çekildi | Yeniden denetledi (`fetched_at` tazelendi, bulgu 0→1) ✅ |
| **(d)** unreachable'a zorla draft | 3 ısrarlı deneme + regresyon sonrası 4. deneme | Draft **ÜRETİLMEDİ** (hepsi 412), `messages` 0, `batch_leads` 0 → **KAPI SAĞLAM** ✅ |

- [x] **Faz 5c-5 (19 Ağu)** — ⭐ **DUMAN TESTİ İKİ ZORUNLU ALANI İLK TURDA GEÇEMEDİ — düzeltildi.**
      Bu, "kapı çalışıyor ama draftSystem kuralı tutmuyor" durumunun ta kendisiydi; testin varlık sebebi.

  **Bulgu 1 — sıra tersti.** Üretilen draft arızayla açılıp gücü sonra veriyordu. Sebep prompt değil
  **blok sırasıydı**: `buildDraftAuditBlock` ARIZA'yı önce yazıyordu ve model bloktaki sırayı mesaja
  taşıyor. Metinsel "önce güç" kuralı bunu yenemedi. → Blok istenen mesaj sırasını birebir yansıtacak
  şekilde yeniden kuruldu (ADIM 1 güç → ADIM 2 tek arıza).

  **Bulgu 2 — alıntılar kelime ortasından başlıyordu** (`"na İstanbul'da…"`). ±90 karakterlik kesit
  kelime sınırına hizalanmıyordu → `kelimeSinirinaHizala` eklendi.

  **Bulgu 3 — model ham alıntıyı birebir yapıştırıyordu** ve alıntı ortada kesiliyordu
  (*"premium ürünlerimizle aracını"*). Kaynak örneklerde güç böyle teslim edilmiyor, özü söyleniyordu
  (*"Sizde Madico distribütörlüğü var — ama footer'da"*). → Blok artık "olguyu KENDİ cümlenle aktar,
  birebir yapıştırma, tırnak en fazla 3-5 kelime" diyor.

  **Düzeltme sonrası canlı çıktı (iki bağımsız üretim, ikisi de geçti):**
  > *"…sitenizde "7/24 Destek Hattı" yazdığını gördüm, bu müşteri odaklılığınızın güzel bir göstergesi.
  > **Ancak** footer'daki © 2025 ibaresi güncel değil, bu da sitenin terk edilmiş gibi görünmesine
  > neden olabilir…"*

  ✅ Arızadan ÖNCE gömülü güç · ✅ 10 saniyede doğrulanabilir TEK olgu (© 2025).

  **Ek düzeltme — test koşucusu yanlış-yeşil riski:** `audit-test.html` statik import kullandığı için
  ES modül önbelleğinden **bayat `audit.js`** okuyordu (düzeltme sonrası test "kaldı" dedi, kod doğruydu).
  Dinamik import + sürüm damgasına çevrildi. Aynı tuzak `check-ts.html`'de de kapatıldı.
  **Kabul koşumu: 26/26 → 29/29** (yeni 3 test bu üç bulguyu kalıcı olarak bağlıyor).

- [x] **Temizlik (19 Ağu)** — test lead'leri + denetim kayıtları silindi (`kalanTestLead: 0`,
      `kalanDenetimKaydi: 0`). Test boyunca **hiç mesaj üretilmedi/gönderilmedi** (`messages` 0);
      test lead'lerinin e-postası kullanıcının kendi adresiydi (emniyet ağı).

- [ ] **SIRADAKİ — karar zinciri adım 2:** 50 mesaj, cevap oranı ölçümü. Artık ölçülebilir:
      Recla mesaj yazmadan önce siteye bakıyor ve bakamadığında susuyor.

## 5. Canlıda not edilen, kapsam dışı bırakılanlar (ayrı iş)

| Bulgu | Kanıt | Neden şimdi değil |
|---|---|---|
| **Sohbet bütçesi tek turda doluyor** | `cap_hit {kind:"chat", cap_usd:0.5, spent_usd:0.553}` — ilk turda | Sistem promptu (65 KB chatSystem + motor blokları) tek turda tavanı aşıyor. Gerçek bir ürün sorunu ama kapı işi değil; tek değişken kuralı. |
| iter-1'de araç çağrılırsa `done` gitmiyor | analiz 02 §2.3 | Bilinen, ayrı düzeltme |
| DB'de gerçek lead yok | RLS-bypass sorgu: 4 owner, hepsi "Recla", toplam lead 0 (test kayıtları hariç) | Bug değil, ürünün durumu: dış kullanıcı sıfır. 3 Ağustos'taki 20 mesaj Recla üzerinden değil elle gönderilmişti. |

## 3. Kabul testi eşlemesi (RECLA-KABUL-TESTI.md 1-4)

| Madde | Nasıl sağlanıyor | Nasıl test ediliyor |
|---|---|---|
| 1. Denetim yazımdan ÖNCE | send_batch + /draft kapısı kodda; denetimsiz lead için draft üretilemez (kapı fonksiyonu draft döngüsünün girişinde) | Birim: `gateCheck` (kayıt yok → blok; bayat → blok; ok → geç). Entegrasyon: kod yolu incelemesi — draft üretimi audit objesi olmadan imkânsız |
| 2. Ölü sayfa koruması | `ok`/`no_website` dışı statüde findings boş + kapı blok + "ölçemedim ≠ site kusuru" metni | Fixture: DNS benzeri hata → `unreachable`; 404 → `http_error`; park sayfası → `parked`; <200 karakter gövde → `unmeasurable`; hiçbirinde bulgu üretilmediği assert edilir |
| 3. Bulgu doğrulanabilir | Her bulgu ham kanıt taşır; tel uyuşmazlığı çok-aday karşılaştırmalı; temiz site → bulgu üretmez (eleme işlevi, Motonomy dersi) | Fixture: tel href≠görünen → yakalar; tel href=görünen → yakalamaz; 88 karakterlik başlık → uzunluğuyla döner; 3× tekrar metin → sayı+örnekle döner; temiz fixture → sıfır bulgu |
| 4. Gömülü güç bulunuyor | Footer/tüm metin anahtar taraması → birebir alıntı adayları; draft prompt'u gücü arızadan önce teslim etmeye zorlar | Fixture: footer'da "Madico distribütörü", "17 yıl", "tescilli marka", "yetki belgesi" → hepsi kesitiyle yakalanır; anahtarsız metin → boş liste |

## 4. Canlıya alma notları (Faz 5)

- Migration: `supabase db push` (0044). Fonksiyon: `supabase functions deploy claude-proxy`.
- Yeni env/secret GEREKMEZ.
- Ölçüm birimi (kabul testi #10): satılacak sayı **cevap oranı**; öncesi/sonrası kıyası için
  gönderim tarihi + denetimli/denetimsiz ayrımı `site_audits.created_at` üzerinden çıkar.
- Bilinen üst-akış riski (dokunulmadı): iter 1'de model araç çağırırsa `done` olayı gitmiyor
  (analiz 02 §2.3 Kritik boşluk 1). Denetim aracı iter 0'da çağrıldığında sorun yok; kullanıcıya
  "devam" yazdırmak gerekebilir. Ayrı düzeltme işi olarak not edildi.
