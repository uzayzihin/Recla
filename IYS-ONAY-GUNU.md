# İYS ONAY GÜNÜ — tek komut, aranacak bir şey yok

> Onay geldiğinde bu dosyayı aç, **1. bölümdeki tek komutu** çalıştır. Hepsi bu.
> Başvuru: **PCS Yazılım / marka "Recla" / no `QL5UJ7B8`** — 20 Ağu 2026'da yapıldı.

---

## 1. TEK KOMUT — kilidi aç

**KİM:** işletme sahibi (Supabase projesinin sahibi).
**NEREDE:** Supabase Dashboard → **SQL Editor** → yeni sorgu → yapıştır → **Run**.
**BAĞLANTI:** https://supabase.com/dashboard/project/ksbxeauuxzcwsccfjgpc/sql/new

```sql
-- İYS ONAYI GELDİ — gönderim kilidini aç (owner: Recla / PCS Yazılım)
update owner_compliance
   set iys_status  = 'approved',
       iys_onay_at = now(),
       updated_at  = now()
 where owner_id in (select id from owners where business_name = 'Recla')
returning owner_id, iys_status, iys_onay_at,
          (select hazir from iys_gonderime_hazir(owner_id)) as gonderime_hazir,
          (select sebep from iys_gonderime_hazir(owner_id)) as sebep;
```

**Beklenen çıktı:** `iys_status = approved` · `gonderime_hazir = true` · `sebep = hazır`.
`gonderime_hazir` **false** dönerse `sebep` sütunu eksiği söyler (unvan/MERSİS/adres/telefon).

> ⚠️ **Deploy gerekmez.** Kilit her gönderimde veritabanından okunur; komut
> çalıştığı an açılır. Fonksiyonu yeniden dağıtmaya gerek yok.

**Geri almak** gerekirse (aynı yerde):
```sql
update owner_compliance set iys_status = 'pending', iys_onay_at = null
 where owner_id in (select id from owners where business_name = 'Recla');
```

---

## 2. Komuttan hemen sonra — sırayla

1. **Adresleri İYS'ye kaydet.** Listedeki her kurumsal adres İYS'ye "izin/ret
   sorgusu" için gider. *(Kaynak: kullanıcının 20 Ağu talimatı — "adresler
   İYS'ye kaydedilir".)* Bu adım İYS panelinden yapılır.
2. **Ret kontrolünü koştur.** İYS'de ret kaydı olanlar listeden düşer:
   ```sql
   select l.id, l.business_name, l.email
     from leads l
    where l.email is not null
      and not is_contact_suppressed('email', l.email, l.owner_id);
   ```
   Bu sorgu **gönderilebilir** listeyi verir; bastırılmış olanlar zaten dışarıda.
3. **Parti 1'i onayla.** Uygulamada onay kuyruğundaki batch → "Onayla & gönder".
   Kilit açık olduğu için bu kez akar.

---

## 3. Kilidin nerede durduğu (üç çıkış, üçü de kodda)

| Çıkış | Dosya | Ne yapar |
|---|---|---|
| `recla_send_email` | `claude-proxy/index.ts` | Gmail'e doğrudan — İYS + ret kontrolü |
| `recla_approve_batch` | aynı | kuyruğu ateşler — İYS kontrolü |
| `dispatchEmailBatch` | aynı | son çıkış (cron/n8n de tetikleyebilir) — İYS + ret kontrolü |

Kural motoru: `claude-proxy/uyum.js` → `iysKapisi()`. Tek geçerli değer
`approved`; `"Approved"`, `"approved "`, `"true"` gibi varyantlar **geçmez**
(test/uyum-test.html bunu sınar).

**Draft üretimi kilitli DEĞİL** — bilinçli: kuyruk onay beklerken dolar,
kapı açılınca akar. Kuyruktaki draft zaten imza + "Tanıtım:" öneki + ret
linkiyle **tam hâlinde** durur, yani onay günü metin değişmez.

---

## 4. Çok kiracılı not

Kilit **owner başına**. Yukarıdaki komut yalnız `business_name = 'Recla'`
satırlarını açar. Başka kiracı geldiğinde:
- kendi `owner_compliance` satırı açılır (kendi unvanı/MERSİS'i),
- kendi İYS başvurusunu yapar,
- kendi satırı `approved` olana kadar **onun** gönderimi kapalıdır.

Bir kiracının onayı diğerini kapsamaz. İmza bloğu da her zaman ilgili owner'ın
satırından basılır — `test/uyum-test.html` içinde "başka kiracının bilgisi
sızmaz" testi bunu sınar.
