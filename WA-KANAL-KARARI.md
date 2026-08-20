# WhatsApp kanal kararı — baileys vs 360dialog

> **Parti 2 = WhatsApp** (kullanıcı kararı, 20 Ağu). Kurulum Parti 1'e paralel
> yürür, gönderim Parti 1'den sonra. **Karar kullanıcıya aittir** — bu dosya
> 06-prototip-motoru §1'in kuralına uyar: *araç seçimi tabloyla ve gerekçeyle.*
>
> ⛔ Hangi yol seçilirse seçilsin **İYS kapısı WhatsApp'a da uygulanır.**
> Onay gelmeden WA'dan da tek ileti çıkmaz.

---

## Karar tablosu

| | **baileys** (gayriresmî) | **360dialog** (resmî BSP) |
|---|---|---|
| **Ne** | WhatsApp Web protokolünü taklit eden açık kaynak kütüphane | Meta'nın yetkili iş ortağı üzerinden WhatsApp Business API |
| **Kurulum maliyeti** | Sunucu gerekir (Fly.io worker zaten yazılmış: `docs/BAILEYS_WORKER.md`, `wa-worker/`). QR ile telefon eşleştirme. **Yeni hesap onayı yok** | Meta Business doğrulaması + numara kaydı + **şablon onayı** (her mesaj kalıbı önceden onaylanır). Başvuru süresi `[ARAŞTIRILMADI]` |
| **Mesaj başı maliyet** | **0** (kendi numaran, kendi bağlantın) | Meta'nın konuşma bazlı ücretlendirmesi + BSP payı. Güncel tarife `[ARAŞTIRILMADI]` — 360dialog fiyat sayfasından teyit edilmeli |
| **Cold outreach uygunluğu** | Serbest metin gönderebilirsin | **Şablon zorunlu.** Onaylı şablon dışına çıkamazsın; "sitenizde şunu gördüm" gibi lead'e özel cümle şablona sığmayabilir |
| **Ban riski** | ⚠️ **Yüksek.** Meta'nın ToS'una aykırı; yeni numara + toplu mesaj = tipik ban profili. Numara yanarsa geri gelmez | Düşük. Resmî yol; kural ihlali olursa uyarı/kısıt gelir, numara yanmaz |
| **Kimin adına** | Kendi numaran | Kurumsal numara, Meta'da kayıtlı |
| **Recla'daki hazırlık** | `wa-worker/` + `docs/BAILEYS_WORKER.md` yazılmış, `channels.whatsapp` şeması hazır | `n8n-workflows/` içinde 360dialog düğümleri var; `recla_approve_batch` zaten `webhook/batch-fire`'a gidiyor |

## Günlük tavan

| Kaynak | Sayı | Etiket |
|---|---|---|
| Motorun genel erişim tavanı (§9d) | **25 mesaj/gün** | `[KANIT]` — kampüs materyali |
| Yeni numarada **soğuk** WA için sıkılaştırma | **15–20/gün** | `[EKLENTİ]` — kullanıcının işletme kestirimi, skillerde yok |

> Kullanıcının kendi notu (20 Ağu): *"cold WA tavanı 15-20/gün rakamı
> skillerden değil, benim işletme kestirimim"* — bu dosyada etiketiyle duruyor.

## Değerlendirme

**Erişim tarafı:** havuzda **93 telefon** var, **4 kurumsal e-posta**. WhatsApp
erişimi ~23 kat geniş. Kanal kararının tek sağlam gerekçesi bu — cevap oranı
verisi **hiçbir kanalda yok** (31 Tem: 11 e-posta, 0 cevap; WA hiç denenmedi).

**Risk tarafı:** baileys ucuz ve esnek ama numara yanma riski taşıyor;
360dialog güvenli ama şablon zorunluluğu Recla'nın **asıl değer önerisiyle**
çelişebilir — çünkü Recla'nın mesajı tanım gereği lead'e özeldir
("sitenizde şu ayrıntıyı gördüm"). Şablon içine değişken sığdırılabilir mi,
360dialog şablon kurallarından teyit edilmeli → `[ARAŞTIRILMADI]`.

**Önerilen sıra (karar kullanıcının):**
1. 360dialog şablon kurallarını teyit et — lead'e özel tek cümle değişkenle
   geçiyorsa **360dialog**, geçmiyorsa kanalın değeri düşer.
2. Geçmiyorsa: baileys'i **ayrı ve gözden çıkarılabilir** bir numarayla dene,
   günlük 15–20 tavanla, ilk 20 mesajda cevap oranını ölç.
3. Her hâlükârda Parti 1 (e-posta) ile **ayrı ölçülür** — kanal başına
   gönderim/cevap/tarih.
