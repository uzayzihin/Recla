# RECLA — SKILL GÜDÜMLÜ DÖNÜŞÜM · UYGULAMA PAKETİ

**Tarih:** 2026-08-01 · **Okuyucu:** paketi canlıya alacak operatör
**Bu dosya:** paketin tamamının tek kapısı. Sırayla oku; her bölüm bir sonrakinin ön koşulu.

**Etiket sözlüğü:** `[KANIT]` = kodda satırıyla gördüm / bu ortamda koşturdum ·
`[HİPOTEZ]` = çıkarım, doğrulanmadı · `[ARAŞTIRILMADI]` = bakılmadı.
**Sır politikası:** Bu pakette hiçbir anahtar/token **değeri** yok. Yalnız değişken adları
geçiyor (`SUPABASE_DB_URL`, `RESEND_API_KEY`, `RECLA_WEBHOOK_SECRET`, `CRON_SECRET`,
`META_WEBHOOK_VERIFY_TOKEN`, `PLACES_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`).

---

## ⚠️ ÖNCE ÜÇ CÜMLE

1. **Bu paket bir motor değil, motorun parçalarıdır.** Şema ve modüller yazıldı; çoğu
   gönderim hattına **bağlanmadı**. 42 boşluğun **11'i kapandı, 27'si yarım, 4'ü hiç**
   (§4).
2. **Bugün olduğu gibi canlıya alınırsa mail ve WhatsApp gönderimi tümüyle ölür.**
   `90-KOD-DENETIMI.md` beş BLOCKER buldu. Dördü bu turda **düzeltildi ve koşturuldu**
   (`sql/0053`); biri (K-4) hâlâ açık ve davranış değiştiren bir iş (§5).
3. **Hiçbir şey canlı Supabase'de denenmedi.** Bu turda gerçek bir PostgreSQL 16.13
   ayağa kaldırıldı ve migration'lar orada koşturuldu — ama o bir **Supabase taklidi**
   (`90-KOD-DENETIMI.md` §6 `shim.sql`), Supabase değil. §2 bir **doğrulama listesidir,
   garanti değil.**

---

## 0. Bu pakette ne var — dosya listesi + her birinin işi

51 dosya (bu turda eklenen `README.md` ve `sql/0053` dahil), 10'u migration.
Her satırın "işi" sütunu, o dosyanın **tek** sorumluluğudur.

### 0.1 · Karar ve denetim belgeleri (önce bunlar okunur)

| Dosya | İşi |
|---|---|
| `00-KARAR-DUZELTME.md` | Denetimin beş kritiğinin (K1–K5) çözümü: **seçilen yol + elenen yollar + gerekçe**. Paketin "neden böyle" dosyası. |
| `90-KOD-DENETIMI.md` | Paketi **kırmaya çalışan** kod denetimi. 5 BLOCKER · 10 yüksek · 11 orta · 9 doğrulanmamış iddia. Düzeltme SQL'leri **metin olarak içinde**. |
| `91-SKILL-SADAKATI.md` | Yazılan kod skill'in dediğini mi yapıyor? 42 satırlık karne + 6 yeni hata (B1–B6). |
| `README.md` | **bu dosya** |

### 0.2 · Migration'lar — 10 dosya, **üç ayrı klasöre dağılmış**

Numaralar sıralı ama klasörler değil. Uygularken sıra numarasına bak, klasöre değil.

| # | Dosya | İşi |
|---|---|---|
| 0044 | `sql/0044_schema_baseline.sql` | Şema drift kapatma · `message_status` enum'una 4 değer · `leads.unsub_token` · `batches.note` (0042'nin düştüğü yer) · `recla_schema_baseline_report()` |
| 0045 | `sql/0045_skill_registry.sql` | `skill_versions` / `skill_chunks` · **`gate_params`** = K5'in çözümü: her eşik kaynağını taşımak zorunda, `gate_params_rejected`'taki üç uydurma eşik hiç kabul edilmiyor |
| 0046 | `sql/0046_engine_state.sql` | `offers` (fiyat tabanı CHECK'i + 15 saniye çizelgesinin 15 kolonu) · `price_decisions` (K2) · `deviation_rules`/`deviations` (K2) · `engine_runs` · `calls` / `call_interrupts` |
| 0047 | `sql/0047_compliance_tr.sql` | `owner_compliance` (yasal kimlik — **`owners.meta`'ya bilerek konmadı**, K4.3) · İYS tabloları · `segment_policy` · `ensure_unsub_token()` · `email_suppressions` RLS'i |
| 0048 | `sql/0048_audit_killswitch.sql` | `events` append-only + `log_event()` tek yazıcı · `platform_flags` · **`send_allowed()`** = tek gönderim kapısı · `approvals` · TOCTOU kolonları |
| 0049 | `sql/0049_outreach_path_policy.sql` | K3: `system_outreach_policy` (yol kararı: written/calls/irl/**paused**) · `variable_y_kinds` (beş izinli GBP gözlemi) · `outreach_lead_eligible()` |
| 0050 | `n8n/0050_mail_path_prereq.sql` | `lead_status`'a `unsubscribed` + `leads.unsubscribed_at`. **Dört n8n akışının sert ön koşulu** — bu olmadan ret dalı ilk satırda düşer |
| 0051 | `sql/0051_channel_suppressions.sql` | Kanal-bağımsız bastırma (`channel_suppressions`) + TR ret sözlüğü (`detect_tr_optout`) + `suppress_contact()` / `mark_lead_optout()` |
| 0052 | `satis/0052_satis_kapilari.sql` | Y7 segment deseni düzeltmesi · `variable_y_kinds.derive_tier` · operatör damgası kolonları + damgasız doğrulama yasağı · `preset_legal_status()` |
| **0053** | `sql/0053_denetim_duzeltmeleri.sql` | **BU TURDA YAZILDI.** Denetimin dört BLOCKER'ının uygulanabilir hâli: K-1 · K-2 · K-3 · K-5 telafisi · Y-6 kalanı. Bu ortamda koşturuldu (§2.1) |
| — | `sql/UYGULAMA-SIRASI.md` | 0044–0049 için sıra/bağımlılık/geri alma. **0050–0053'ü bilmiyor** — bu README onu genişletir |

### 0.3 · Edge Function (TypeScript) — `supabase/functions/claude-proxy/`

| Dosya | Hedef yol | İşi | Durum |
|---|---|---|---|
| `ts/0001-k1-iter-cap-and-done-guarantee.patch` | `index.ts` | K1 hata düzeltmesi: iter tavanı sabitlendi + `send("done")` garantisi | ✅ uygulanabilir |
| `edge/iter-loop.patch` | `index.ts` | **Yukarıdakiyle birebir aynı dosya** (md5 eşit) | ⚠️ **YALNIZ BİRİ UYGULANIR** |
| `ts/0002-y5-y7-wa-ig-suppression.patch` | `index.ts` | Y-5 (`channels.active`) + Y-7 (fail-open webhook → 503/401) + WA/IG gönderim öncesi bastırma, **fail-closed** | ✅ uygulanabilir · ön koşul 0044 **ve** 0051 |
| `satis/0003-places-fieldmask-and-gbp-derive.patch` | `index.ts` | Places FieldMask'e 7 alan (yalnız `no_website` aramalarda) + GBP gözlem türetme | ✅ uygulanabilir · ön koşul: aşağıdaki `.ts` kopyalanmış olmalı |
| `satis/variable-y-gbp.ts` | `engine/variable-y-gbp.ts` | Places yanıtından **izinli** gözlem türetme. "İstenmemiş alanın yokluğu kanıt değildir" kuralı burada | ✅ 12/12 smoke |
| `satis/kapi-kurallari.ts` | (henüz çağrılmıyor) | Beş kapı: 90 gün · 3 adım · fiyat tabanı · 15 saniye · Variable Y | ✅ 24/24 smoke · ❌ **çağıran yok** |
| `ts/engine-router.ts` | `engine/router.ts` | K1 mimarisi: yönlendirme araçtan **koda** alındı | ✅ 9/9 smoke · ❌ **bağlanmadı** (Y-9) |
| `edge/engine-tools.ts` | `engine/engine-tools.ts` | 4 yeni araç (offer/compliance/skill/outreach) | 🔴 **BAĞLAMA** — B1/B2/B3 hataları var (§5) |
| `edge/system-prompts.ts` | `prompts/system-prompts.ts` | Yeni anayasa (65 KB → 7,8 KB, yalnız `system[0]`) | ⏸️ bağlanmadı, en riskli adım |
| `*.smoke.mjs` · `_measure.mjs` · `nis-presetleri.validate.mjs` | repo dışı | Ağsız doğrulama betikleri (76/76 · 24/24 · 12/12 · 9/9 · 4/4) | ✅ |

### 0.4 · n8n akışları — 8 JSON

| Dosya | Webhook / tetik | İşi | Durum |
|---|---|---|---|
| `n8n/mail-outbound.json` | `POST /send-mail` | `Kapi karari` (tek karar noktası) + m.8/2 künye + `Tanıtım:` öneki + RFC 8058 `List-Unsubscribe` + uyum ihlalinde **throw** | ✅ |
| `n8n/mail-inbound.json` | `POST /resend-inbound` | Ret dalı (alias `unsubscribe+`) · parse mantığı 4 payload şeklini birden çözüyor | ⚠️ **Y-1: gövdeden ret aranmıyor** |
| `n8n/cron-followup.json` | `0 6 * * *` | Takip taslakları · bastırma/İYS/kill switch/yasal kimlik filtreleri · `awaiting_approval` → `drafted` | ✅ |
| `n8n/cron-retry.json` | `30 5 * * *` | Kuyruk yeniden deneme · Y-2 (iptal edilen parti) iki katmanlı | ⚠️ **Y-7: kanal ayrımı yok** |
| `n8n/wa-inbound.json` | `POST /baileys-inbound` | WhatsApp ret yakalama + bastırma | ⚠️ **O-1 + Y-8** |
| `n8n/wa-outbound.json` | `POST /send-wa` | `send_allowed()` + bastırma join | ⚠️ **O-1** |
| `n8n/ig-inbound.json` | `POST/GET /ig-inbound` | Instagram ret + Meta doğrulaması | ⚠️ **O-1 + Y-8** |
| `n8n/ig-outbound.json` | `POST /send-ig` | 24 saat penceresi kapısı | ⚠️ **O-1** · pencerenin kaynağı kendi kodumuz `[ARAŞTIRILMADI]` |
| `n8n/_gen_*.py` | — | JSON üreticileri (teslimat değil, kaynak) | — |
| `n8n/PLATFORM-KURALLARI-ACIK.md` | — | Meta/WhatsApp platform kuralları: **bir soru listesi**, cevap listesi değil. Hepsi `[ARAŞTIRILMADI]` | — |

### 0.5 · WhatsApp worker

| Dosya | İşi |
|---|---|
| `wa-worker/0001-wa-worker-compliance.patch` | 4 değişiklik: `RECLA_WEBHOOK_SECRET` zorunlu (yoksa `exit 1`) · ret yakalama · `channels.active` kontrolü · gönderim öncesi bastırma |
| `wa-worker/compliance.js` | Yeni dosya — yamanın çağırdığı yardımcılar |
| `wa-worker/index.js` | Yamalanmış tam dosya (yama yerine kopyalanabilir) |

### 0.6 · Değişiklik notları (her klasörün kendi hesabı)

`n8n/DEGISIKLIK-NOTU.md` · `edge/DEGISIKLIK-NOTU.md` · `satis/DEGISIKLIK-NOTU.md` ·
`satis/variable-y-cozumu.md` · `edge/iter-loop.patch.md` — her biri kendi
**"yapmadıkları"** listesini taşıyor. Onları atlama; §5'in yarısı oradan geliyor.

---

## 1. UYGULAMA SIRASI — adım adım, komutlarıyla

> **Kural:** her adımın kabul kontrolü geçmeden bir sonrakine geçme. Adım 2 ile 3
> arasında durursan sistem tutarsız değil, sadece **eksik** kalır — güvenlidir.

### Adım 0 · ÖN KOŞUL — canlı şemayı öğren (atlanamaz)

`[KANIT]` `ls recla/supabase/migrations/` → `0001…0026`, sonra **0027–0041 YOK**, sonra
`0042`, `0043`. **15 migration eksik** ve prod'da ne olduğu bu repodan **belirlenemez**.

```bash
# (a) pg_dump erişimin varsa — tercih edilen yol
pg_dump --schema-only "$SUPABASE_DB_URL" > /tmp/prod-schema-$(date +%F).sql

# (b) yoksa: 0044 uygulandıktan SONRA bu çıktıyı SAKLA — canlının tek kanıtı bu olur
#     select * from recla_schema_baseline_report();
```

Paketin tamamı `add column if not exists` / `add value if not exists` /
`exception when duplicate_object` ile yazıldı; **hiçbir yerde `drop column`,
`alter column type`, `drop table` yok.** Yani her iki durumda da güvenli — ama bu
`pg_dump`'ın yerine geçmez.

**Gönderimi baştan kapat** (paket uygulanırken yarım kapıdan mesaj çıkmasın):

```sql
-- 0048 uygulandıktan hemen sonra, adım 2'nin içinde:
update platform_flags set value = 'false'::jsonb where key = 'send_enabled';
```

`[KANIT]` bu oturumda ölçüldü: `send_enabled` **`true`** olarak tohumlanıyor —
yani varsayılan **açık**. Kasıtlı olarak kapatmazsan kapı ilk günden geçirgen olur.

### Adım 1 · ⛔ `0045`'i UYGULAMADAN ÖNCE DÜZELT (K-5)

**Bu adım atlanırsa geri kalan her şey "yeşil" der ve K5'in tamamı kurulmamış olur.**

`[KANIT]` bu oturumda birebir tekrarlandı:

```
psql:sql/0045_skill_registry.sql:155: ERROR: operator class "gin_trgm_ops"
                                      does not exist for access method "gin"
-- sonrasında: skill_versions ✓ · skill_chunks ✓ · gate_params ✗ · gate_param() ✗
-- ve 0046…0052'nin hepsi "ok" dedi.  →  7/8 yeşil, K5 yok.
```

`sql/0045_skill_registry.sql` içindeki `do $$ … end $$;` bloğunu (satır ~147-155)
`90-KOD-DENETIMI.md` K-5'teki sürümle değiştir: operatör sınıfını **şema-nitele**
(`%I.gin_trgm_ops`) ve bloğu **exception handler** ile sar.

### Adım 2 · Migration'lar — 0044 → 0053

```bash
cd /home/claude/recla-patch

# ⚠️ break DEĞİL exit: bir dosya düşerse betik DURMALI (90 · K-5 notu)
for f in sql/0044*.sql sql/0045*.sql sql/0046*.sql sql/0047*.sql sql/0048*.sql \
         sql/0049*.sql n8n/0050*.sql sql/0051*.sql satis/0052*.sql sql/0053*.sql; do
  echo "==> $f"
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$f" || { echo "DUSTU: $f"; exit 1; }
done

# İKİNCİ GEÇİŞ — idempotentlik. Aynı döngüyü tekrar koştur, tek hata bile olmamalı.
```

Dosyalar `supabase/migrations/` altına **numarasıyla** kopyalanmalı
(`0050_mail_path_prereq.sql`, `0052_satis_kapilari.sql`, `0053_denetim_duzeltmeleri.sql`).

**Neden bu sıra** (`sql/UYGULAMA-SIRASI.md` §1'in genişletilmiş hâli):

| Dosya | Neye bağımlı |
|---|---|
| 0044 | — · **enum genişletmesi burada, tek başına**: `ALTER TYPE ADD VALUE` ile eklenen değer, onu ekleyen işlem commit olmadan kullanılamaz |
| 0045 | 0044 (sıra) · `skill_versions(id)` 0046'nın FK hedefi |
| 0046 | 0045 · `offers` burada doğar; 0047/0048/0049 ona bakar |
| 0047 | 0046 (`recipient_class` tipi) |
| 0048 | 0045 + 0046 (`events.skill_version_id`, `batches.offer_id`, `send_allowed()` gövdesi) |
| 0049 | 0046 + 0047 + 0048 (üçüne birden) |
| 0050 | 0044 · dört n8n akışının **sert** ön koşulu |
| 0051 | 0044 (enum) + 0047 (`recla_norm_segment`) + 0048 (`log_event`) |
| 0052 | 0047 + 0049 |
| 0053 | 0048 (`send_allowed`, `events`) + 0047 (`segment_policy`) + 0045 (`skill_chunks`) |

### Adım 3 · Edge Function yamaları

```bash
cd /home/claude/recla      # repo kökü

# 3a) K1 hata düzeltmesi — send("done") garantisi.  ⚠️ TEK KEZ.
#     ts/0001-…patch ile edge/iter-loop.patch BİREBİR AYNI DOSYADIR (md5 eşit).
#     İkisini de uygularsan: "Reversed (or previously applied) patch detected"
patch -p1 --dry-run < ../recla-patch/ts/0001-k1-iter-cap-and-done-guarantee.patch
patch -p1          < ../recla-patch/ts/0001-k1-iter-cap-and-done-guarantee.patch

# 3b) Y-5 + Y-7 + WA/IG bastırma.  ÖN KOŞUL: 0044 VE 0051 uygulanmış olmalı.
#     (Yama fail-closed'dır: RPC yoksa WhatsApp/Instagram gönderimi TAMAMEN durur.)
patch -p1 --dry-run < ../recla-patch/ts/0002-y5-y7-wa-ig-suppression.patch
patch -p1          < ../recla-patch/ts/0002-y5-y7-wa-ig-suppression.patch

# 3c) Places GBP şeridi.  ÖNCE modülü kopyala, SONRA yamala.
cp ../recla-patch/satis/variable-y-gbp.ts \
   supabase/functions/claude-proxy/engine/variable-y-gbp.ts
patch -p1 --dry-run < ../recla-patch/satis/0003-places-fieldmask-and-gbp-derive.patch
patch -p1          < ../recla-patch/satis/0003-places-fieldmask-and-gbp-derive.patch

deno check supabase/functions/claude-proxy/index.ts     # ⬜ bu ortamda koşturulamadı
```

> **3a hakkında dürüst not.** Yama iki şey yapıyor: (i) `send("done")` garantisi —
> bugün canlıda **sessiz kopma üreten gerçek bir bug**; (ii) `CHAT_ITER_CAP` 2 → 3.
> `engine-router.ts` **bağlı olmadığı için** (ii)'nin tek net etkisi **istek başına
> maliyet artışıdır** (`90` · U-5, Y-9). Maliyeti hiç değiştirmek istemiyorsan:
> yamayı uygula, sonra `const CHAT_ITER_CAP = 3;` satırını `= 2` yap. (i) her tavanda
> çalışır.

**3d) `edge/engine-tools.ts` ve `edge/system-prompts.ts` BU TURDA BAĞLANMAZ.** Sebep §5'te.

### Adım 4 · WhatsApp worker

```bash
cd /home/claude/recla
cp ../recla-patch/wa-worker/compliance.js wa-worker/compliance.js
patch -p1 < ../recla-patch/wa-worker/0001-wa-worker-compliance.patch
node --check wa-worker/index.js && node --check wa-worker/compliance.js
```

⚠️ **Ön koşul:** `0048` + `0051` uygulanmış olmalı **ve** `RECLA_WEBHOOK_SECRET`
ortam değişkeni set edilmiş olmalı — değilse worker açılışta `exit 1` verir (Y-7,
bilinçli fail-closed).

### Adım 5 · n8n akışları

**Önce dört düzeltme, sonra import.** Bunlar `90`'ın bulguları; import etmeden önce
JSON'da yapılması en ucuzu:

| Ne | Nerede | Düzeltme |
|---|---|---|
| **O-1** IF düğümlerinde `"true"` **string** | `wa-inbound:183,241` · `ig-inbound:156,266,324` · `wa-outbound:177` · `ig-outbound:168` | 7 yerde `"true"` → `true`. `[HİPOTEZ]` `true === "true"` false'tur → WA/IG **ret dalı hiç tetiklenmez** |
| **Y-7** `cron-retry` kanal ayrımı yok | `cron-retry.json` seçim sorgusu | `and coalesce(m.channel_type::text,'email') = 'email'` ekle; yoksa WhatsApp mesajı **e-posta olarak** gider |
| **Y-8** `wa/ig-inbound` ret damgasını eziyor | `wa-inbound.json` · `ig-inbound.json` "leads.status = replied" | `and unsubscribed_at is null` ekle (0050'ye bağımlı olmayan yazım) |
| **O-9** `'unsubscribed'` sert enum literali | `cron-followup` · `cron-retry` · `mail-inbound` (2 yer) | `status::text not in ('unsubscribed')` — 0050 olmadan da çalışır |

```bash
# Sonra sekiz akışı içe aktar
for f in mail-outbound mail-inbound cron-followup cron-retry \
         wa-outbound wa-inbound ig-outbound ig-inbound; do
  n8n import:workflow --input=recla-patch/n8n/$f.json
done
```

**Etkinleştirmeden önce üç kontrol:**

1. Bir Postgres düğümünden `select current_user;` — paketin fonksiyonlarının hepsi
   yalnız `service_role`'a `grant execute`'lu. Başka bir rolse **tüm akışlar**
   `permission denied for function` alır. `[ARAŞTIRILMADI]`
2. `select * from recla_mail_path_prereq_report();` → **dört satır da `true`** olmadan
   mail akışlarını etkinleştirme.
3. `unsub_base_url` alanını **doldurma** — `GET/POST /ret/:token` sayfası bu pakette
   **yok** (Y-2). Boş kaldığı sürece `Kapi karari` gönderimi zaten durdurur; doldurursan
   **çalışmayan bir ret linki taşıyan mailler** göndermeye başlarsın.

### Adım 6 · Gönderimi aç

Yukarıdakilerin hepsi geçtiyse ve §2 kabul listesi temizse:

```sql
update platform_flags set value = 'true'::jsonb where key = 'send_enabled';
```

---

## 2. TEST PLANI — her adımdan sonra ne kontrol edilir, ne beklenir

> ⚠️ **Hiçbiri canlı Supabase'de test edilmedi. Bu bölüm bir doğrulama listesidir,
> garanti değil.** Aşağıda ✅ ile işaretli olanlar bu ortamda **gerçekten koşturuldu**;
> ortam bir **shim**'dir (`90-KOD-DENETIMI.md` §6) — roller, `auth` şeması ve varsayılan
> privilege'lar taklit edilmiştir, Supabase'in kendisi değildir.

### 2.1 · Bu turda gerçekten koşturulanlar `[KANIT]`

PostgreSQL 16.13 ayağa kaldırıldı, repo tabanı (`0001…0043`) + paket (`0044…0053`)
uygulandı.

| Ne | Sonuç |
|---|---|
| Repo tabanı | `0042` **düştü** (`column "note" does not exist`) — 0044'ün var oluş sebebi doğrulandı |
| `0045` düzeltilmeden | **düştü** (`gin_trgm_ops`), sonraki 7 dosya "ok" dedi → **K-5 birebir tekrarlandı** |
| `0045` düzeltildikten sonra | `gate_params` = **21** · `gate_params_rejected` = **3** · `assert_gate_params_match_schema()` → `ok = t` (belgedeki üç sayı da tuttu) |
| `satis/0052` — **daha önce hiç koşturulmamıştı** | ✅ uygulandı, ikinci geçiş de hatasız (idempotent) |
| `send_allowed()` — 0053 öncesi | `ERROR: malformed array literal: "platform_flag"` |
| `send_allowed()` — 0053 sonrası | 1 satır: `allowed=f · reason=compliance_record_missing · checks_run={platform_flag,owner_exists,owner_robot_active,owner_not_paused}` |
| `log_event(...,'lead','warn')` — önce / sonra | `events_actor_chk` ihlali / **başarılı** |
| `delete from owners where id=…` — önce / sonra | `events append-only` hatası, `DELETE 0` / **`DELETE 1`** |
| `update events set severity=…` — 0053 sonrası | **hâlâ HATA** (append-only bozulmadı) |
| `segment_match('Diş Kliniği')` | **1 satır** (`dis klini` · consumer · block) — `satis/0052` §1 Y-6'nın çekirdeğini kapatıyor |
| `segment_match('Diş Hekimi')` | 2 satır |
| `segment_match('Ortodonti Merkezi')` — 0053 öncesi / sonrası | 0 satır / **1 satır** |
| `segment_policy_selftest()` | 11 preset: 4 `block` · 4 `warn` · 3 serbest |
| `preset_legal_status()` | `diş kliniği`→`block` · `fizyoterapist klinik`→`warn` · `tavukçu…`→`ok` |
| `sql/0053` ikinci geçiş | hatasız (idempotent) |

Daha önceki turlarda koşturulanlar (`90` §"NE TEST EDİLDİ", `91` §"TEST EDILMEDI"):
`tsc --noEmit --strict` 5 TS dosyası → **0 hata** · smoke testleri **76/76 · 24/24 ·
12/12 · 9/9 · 4/4** · 8 n8n JSON parse + düğüm id tekilliği + bağlantı tutarlılığı →
geçti · 5 patch `--dry-run` → tek tek temiz.

### 2.2 · Her adımdan sonra ne kontrol edilir

**Adım 2'den sonra (migration'lar):**

```sql
-- (1) Temel çizgi — 12 satır, hepsi t
select * from recla_schema_baseline_report();

-- (2) K5 sicili
select count(*) from gate_params;             -- 21
select count(*) from gate_params_rejected;    --  3
select * from assert_gate_params_match_schema();   -- ok = t
--   "function does not exist" gelirse: 0045 DÜŞTÜ. Adım 1'e dön.

-- (3) K-1 · kapı gerçekten çalışıyor mu   ← 0053'ün ana kabul testi
select allowed, reason, checks_run, checks_skipped from send_allowed('<owner_uuid>');
--   BEKLENEN: 1 satır.  HATA gelirse 0053 uygulanmamıştır.

-- (4) K-2 · ret kaydı yazılabiliyor mu
select log_event('<owner_uuid>','optout.received',null,'{}'::jsonb,'lead','warn');
--   BEKLENEN: bigint.  Kısıt ihlali gelirse WA/IG ret dalı canlıda geri alınır.

-- (5) K-3 · KVKK m.7 imha
delete from owners where id='<TEST owner>';        -- BEKLENEN: DELETE 1
update events set severity='info' where id=(select min(id) from events);
--   BEKLENEN: HÂLÂ HATA (append-only korunmalı)

-- (6) K2 · fiyat tabanı mutlak mı
select conname from pg_constraint
 where conrelid='offers'::regclass and conname='offers_price_floor_hard';   -- 1 satır
select rule_id, deviable from deviation_rules where rule_id='offer.price.floor';
--   deviable = f  (taban altına SAPMA KAYDI bile yazılamaz)

-- (7) Hukuk kapısı · TR normalizasyonu
select 'kliniği' k, count(*) from segment_match('Diş Kliniği')     -- >0
union all select 'hekimi', count(*) from segment_match('Diş Hekimi')   -- >0
union all select 'ortodonti', count(*) from segment_match('Ortodonti Merkezi')  -- >0
union all select 'tavukçu', count(*) from segment_match('tavukçu kasap');  -- 0

-- (8) Ret sözlüğü — yanlış pozitif regresyonu
select count(*) from detect_tr_optout('DUR');                    -- >0
select count(*) from detect_tr_optout('Beni listeden çıkar');     -- >0
select count(*) from detect_tr_optout('durum nedir');            --  0
select count(*) from detect_tr_optout('fiyat listesi gönderir misiniz');  -- 0

-- (9) K-4 · RLS.  ⚠️ BU TEST BUGÜN GEÇMEZ — bilinçli, bkz. §5
select relname, relrowsecurity from pg_class
 where relnamespace='public'::regnamespace
   and relname in ('offers','engine_runs','calls','call_interrupts','owner_compliance',
                   'iys_consents','iys_queue','segment_policy','email_suppressions',
                   'platform_flags','approvals','system_outreach_policy','variable_y_kinds',
                   'deviations','deviation_rules','price_decisions',
                   'skill_versions','skill_chunks','gate_params','gate_params_rejected');
--   BEKLENEN: 20 satırın hepsinde t  (yeni tablolar için geçer)

set role authenticated;
update owners set robot_active = true;     -- BEKLENEN: hata · GERÇEKTE: UPDATE 1  🔴 K-4
update leads  set variable_y_verified_at = now();   -- aynı  🔴
reset role;
```

**Adım 3'ten sonra (Edge):**

| Ne | Komut | Beklenen |
|---|---|---|
| Tip denetimi | `deno check supabase/functions/claude-proxy/index.ts` | 0 hata. **Sözdizimi ≠ tip**; bu turda yalnız sözdizimi doğrulandı |
| Y-7 kapısı | `curl -X POST "$EDGE_URL/claude-proxy/inbound/whatsapp" -d '{}'` | env yokken **503** · yanlış header **401** · doğru header **200** (eski davranış: her zaman 200) |
| Y-5 kapısı | `update channels set active=false …` sonra WA batch onayla | `sent=0`, hata metni "WA kanalı kapalı…" |
| Bastırma | `select suppress_contact('whatsapp','<no>','opt_out');` sonra batch onayla | lead atlanır · `messages.status='suppressed'` |
| Fail-closed | RPC'yi kasten `revoke` et, batch onayla | `status='blocked'`, mesaj **gitmez** |
| Places | **tek lead** ile bir arama | 200 + `raw._recla_variable_y`. `[HİPOTEZ]` alan adları doğrulanmadı; yanlış ad **400** verir ve lead araması tümüyle düşer. İlk hafta **faturayı izle** |

**Adım 5'ten sonra (n8n):** her akış için "Execute Workflow" ve:

| Akış | Test | Beklenen |
|---|---|---|
| `mail-outbound` | eksik `mersis_no` ile bir mesaj | HTTP **422** + `messages.status='blocked'` + çalıştırma **kırmızı** |
| `mail-outbound` | tam kayıt | konu `Tanıtım: …` · footer'da künye + ret linki · `List-Unsubscribe` https **önce** |
| `mail-inbound` | `unsubscribe+<uuid>@` adresine mail | `email_suppressions` satırı + `leads.unsubscribed_at` + `iys_queue` satırı, **hepsi birden** |
| `mail-inbound` | **normal cevap adresine** "beni listeden çıkarın" | 🔴 bugün ret **yakalanmaz** (Y-1) — bu testin başarısız olması **beklenen** |
| `wa-inbound` | "DUR" mesajı | bastırma + ret damgası. O-1 düzeltilmediyse dal **hiç tetiklenmez** |
| `cron-followup` | elle çalıştır | `drafted` taslaklar; ikinci çalıştırmada **mükerrer taslak olmamalı** |
| `cron-retry` | elle çalıştır | iptal edilmiş partinin mesajları `blocked` |

---

## 3. GERİ ALMA — her adım nasıl geri alınır

**Genel kural:** geri alma sırası **uygulamanın tam tersidir**:
`0053 → 0052 → 0051 → 0050 → 0049 → 0048 → 0047 → 0046 → 0045 → 0044`.
Her migration'ın kendi başlığında birebir `drop` komutları var.

### 3.1 · Adım adım

| Adım | Geri alma | Kayıp |
|---|---|---|
| n8n akışları | Workflow'u **devre dışı bırak**, `recla/n8n-workflows/` altındaki orijinali içe aktar | Yok. (Yalnız `ensure_unsub_token` bir kez token yazar — zararsız) |
| `cron-retry` Y-2 etkisi | `update messages set status='queued', error=null where status='blocked' and error like 'batch cancelled%';` | Yok |
| `cron-followup` taslakları | `delete from messages where kind='followup' and status='drafted' and created_at > '<T>';` | Yok |
| wa-worker | `patch -R -p1 < wa-worker/0001-…patch && rm wa-worker/compliance.js` | Yok |
| Edge yamaları | `patch -R -p1 < <yama>` — üçü de ters uygulanabilir (`--dry-run` ile doğrulandı) | Yok — şema/veri değişmiyor |
| `satis/variable-y-gbp.ts` | Dosyayı **yama geri alındıktan sonra** sil (import kalırsa derleme düşer) | Yok |
| `0053` §1 (K-1) | `0048`'deki `send_allowed()` bloğunu tekrar koştur | Yok |
| `0053` §2 (K-2) | Kısıtı `'lead'` çıkarılmış hâliyle tekrar koştur — **önce** `delete from events where actor='lead';` | 🔴 **denetim kaydı kaybı** |
| `0053` §3 (K-3) | `0048` §2'deki `events_append_only()` gövdesini tekrar koştur | Arada cascade ile silinmiş kayıtlar geri gelmez |
| `0053` §4 (K-5) | `drop index if exists skill_chunks_trgm_idx;` | Yok |
| `0053` §5 (Y-6) | `delete from segment_policy where pattern_norm in ('ortodont','implantolo');` | Yok |
| `0052` | Başlığındaki ROLLBACK bloğu, ters sırada | ⚠️ §1'i geri almak **`'diş kliniği'`nin hukuk kapısından kaçmasına** döner |
| `0051` | Dosya başlığındaki drop listesi | ⚠️ Geri almadan önce `\copy (select * from channel_suppressions) to 'yedek.csv' csv header` |
| `0050` `unsubscribed_at` | `alter table leads drop column if exists unsubscribed_at;` | 🔴 **veri kaybı** — önce `_bk_leads_unsub_0050` yedeği (komut dosya başlığında) |
| `0044`–`0049` | `sql/UYGULAMA-SIRASI.md` §2'deki toplu blok | Aşağıdaki üç istisna hariç yok |

### 3.2 · ⛔ GERİ ALINAMAYAN DÖRT ŞEY

| Ne | Neden | Ne yapmalı |
|---|---|---|
| `message_status` enum değerleri (`received`, `bounced`, `suppressed`, `blocked`) | PostgreSQL'de `ALTER TYPE … DROP VALUE` **yoktur** | Tipi yeniden yaratıp bağımlı kolonu dönüştürmek gerekir → kesinti. 0044'e yalnız **yazıldığı kanıtlanmış** dört değer eklendi; şüpheli beşincisi (`awaiting_approval`) bilerek dışarıda bırakıldı |
| `lead_status.'unsubscribed'` (0050) | aynı | Bilinçli kabul; gerekçe dosya başlığında |
| `email_suppressions` RLS'i (0047) | Geri açmak "rollback" değil, **`analiz/04` B-1 açığını geri getirmek**tir | Zorunluysa dosya başlığındaki iki satır var — ama önce B-1 okunmalı |
| `events`'ten cascade ile silinmiş satırlar (0053 §3) | Denetim kaydı fiziksel olarak gitti | Silmeden önce arşivle: `\copy (select * from events) to 'events-yedek.csv' csv header` |

---

## 4. NE KAPANDI / NE KAPANMADI — 42 boşluğun karnesi

> **Önce sayının kaynağı** `[KANIT]` `91-SKILL-SADAKATI.md` §0: `analiz/06`'nın karnesi
> **20 satırdır**, "42" diye bir liste hiçbir dosyada yok. 42, paketin kendi kapatma
> iddiasında bulunduğu boşlukların birleşimidir: `analiz/06` §4'ten 20 + `analiz/07` §1'den
> 6 + `analiz/07` §6'dan 9 + TR uyum 4 + `analiz/09` K1/K2/K5'ten 3. Bileşimi açıkça
> yazılıdır; başka bir 42 kastediliyorsa tablo o listeye yeniden eşlenmelidir.

| Durum | Kaç | Hangileri |
|---|---|---|
| **KAPANDI** | **11** | 2 (tek acı + maliyet tipi) · 3 (90 gün) · 5 (3 adım) · 7 (fiyat tabanı) · 9 (15 saniye) · 24 (sert limitler) · 31 (Y-5) · 33 (Y-7) · 40 (K1) · 41 (K2) · 42 (K5) |
| **KISMEN** | **27** | 1, 4, 6, 8, 10–18, 20–23, 26–28, 30, 32, 34, 36–39 |
| **KAPANMADI** | **4** | 19 (micro yes) · 25 (sandbox) · 29 (Y-3 onay kapısı statü filtresi) · 35 (Y-9 `[OWNER]` devralma) |

### 4.1 · Kapananların ortak özelliği

Altısı — fiyat tabanı, 3 adım, 90 gün, 15 saniye, K2, K5 — skill'in cümlesini bir
**kısıta** çevirdi, sayısını **kaynağıyla** taşıdı, ve skill'in *söylemediği* şeyi
eklemedi. İki örnek:

- **K2 · "fiyat engellenir, KARAR kaydedilir."** `offers_price_floor_hard` mutlak;
  `floor_override_approval_id` gibi bir kaçış kolonu **bilerek yok**. Taban altı talep
  `offer_set_price()`'ta **hata fırlatmıyor**, `(ok=false, outcome='floor_refusal')`
  dönüyor — fırlatsaydı işlem geri alınır ve **kayıt da silinirdi**. Üstüne
  `deviation_rules.offer.price.floor → deviable=false` bileşik FK'siyle bağlı: taban altına
  **sapma kaydı bile yazılamıyor**.
- **K5 · uydurma "60 kelime" eşiği.** Sayı silindi; yerine skill'in iki gerçek kuralı
  geldi (15 saniye çizelgesi 15 kolon + "her takip bir öncekinden kısa" **göreli** kuralı).
  Tekrarını `gate_params_rejected` engelliyor — *"CI atlanabilir, `CHECK` atlanamaz."*

### 4.2 · 27 "KISMEN"in tek ortak sebebi

**Kural yazıldı, gönderim hattına bağlanmadı.** Paketin kendi üç notu bunu itiraf ediyor:

- `gateVariableY()` yazıldı — **çağıran yok** (`satis/DEGISIKLIK-NOTU.md:228`)
- `send_allowed()` yazıldı — **Edge dispatcher çağırmıyor** (`91` §5.2)
- `log_event()` yazıldı — **Edge hiçbir şey yazmıyor**
- `calls` şeması yazıldı — **yazan kod yolu yok**
- `engine-router.ts` yazıldı — **`loadEngineState()` hiç yazılmamış** (Y-9)

> **Bunun operatöre anlamı:** paket canlıya alınırsa **kapı sayısı bugünkünden fazla
> değildir.** Şema hazır, modüller hazır, hat bağlı değil.

### 4.3 · Sadakatin en zayıf üç yeri (`91` §7.3)

| Boşluk | Durum |
|---|---|
| **Sahte ilerleme** (satır 12) | Karşılığı **tek kolon adı**: `fake_progress_flags int[]`. CHECK yok, yazan yok, okuyan yok. `SKILL.md:261-272`'nin altı sinyalinden hiçbiri kodda tanınmıyor |
| **Email X / Variable Y** (satır 15) | `references/03` **8 alan** sayıyor; kod bunları **tek gözlem alanına** indirgemiş. 4 alan (page, reason, consequence, subject) hiçbir yerde yok. Email X iskeleti hiç yazılmadı |
| **Micro yes** (satır 19) | `grep -rni "micro.yes\|mikro"` → **0 sonuç**. `emailDraftSystem` hâlâ randevu + takvim linki istiyor. 06'nın *"tek satırlık prompt değişikliği, en yüksek etki"* dediği iş |

En çok kural yazılan yer (teklif motoru) ile en çok para kazandıran yer (outreach)
**ters orantılı** kapandı.

### 4.4 · Uydurma kural var mı? — **Yok, arandı bulunamadı** (`91` §3)

Şüphelenilen tek kalem (`fs_pressure_free_invite`) kaynağında açıldı:
`references/01` §3.5 ve §3.7'de **var** — kod TAM DENETİM ÇİZELGESİ'ni birebir kopyalamış.
`gate_params` sicili (kaynak zorunlu + `design` ise gerekçe zorunlu + reddedilenler tablosu
+ kod tarafında ikinci kontrol) K5'in tekrarını gerçekten engelliyor.
Kalan sorun sadakatsizlik değil **katman tutarsızlığı**: kod bir yerde `references/`
(üstün katman), başka yerde `SKILL.md` özetini izliyor — bedeli B4 (`scope_client_inputs`
kolonu düştü).

---

## 5. AÇIK RİSKLER — kod denetiminin bulduğu + araştırılmayanlar

### 5.1 · 🔴 Hâlâ açık BLOCKER — K-4

**Kiracı, kendisi için kurulmuş her kapıyı tarayıcıdan kapatabiliyor.**
`[KANIT]` `90` §K-4, `set role authenticated` ile gerçek yazma denemeleri — **beşi de geçti**:

| Test | Sonuç | Ne ölüyor |
|---|---|---|
| `update owners set robot_active=true, paused_at=null` | `UPDATE 1` | Kill switch'in tamamı |
| `update leads set variable_y_verified_at=now(), variable_y_kind=…` | `UPDATE 1` | Variable Y kapısı — kiracı kendi gözlemini "doğrulanmış" yapıyor |
| `update batches set approved_content_hash='…'` | `UPDATE 1` | TOCTOU kolonları |
| `update leads set unsub_token='deadbeef'` | `UPDATE 1` | **Gönderilmiş tüm ret bağlantıları geçersizleşir** (m.9/4) |
| `update messages set status='queued' where status='suppressed'` | `UPDATE 1` | Bastırılmış mesaj yeniden kuyruğa girer |

Sebep: paket K4'ü **yeni** tablolarda titizlikle çözdü (dört adımlı desen: `enable RLS` →
`revoke` → `grant` → `policy` — bu düzeltme `analiz/08`'de **yoktu** ve doğrudur), ama
kapıların okuduğu **durum eski tablolarda** duruyor ve onların politikaları `0001`'den beri
`FOR ALL`.

**Düzeltmesi `90` §K-4'te hazır** (politikaları böl + kolon koruma tetikleyicisi) ama
**bu pakette dosyaya dönüştürülmedi** — davranış değiştiren ve gerçek RLS testi isteyen bir
iş. Yeni bir migration olarak (`0054_lock_gate_columns.sql`) yazılmalı.

### 5.2 · 🔴 Bağlanmaması gereken modül — `edge/engine-tools.ts`

Üç hatası var ve biri **çapraz kiracı yazma** (`91` §6):

| # | Hata | Sonuç |
|---|---|---|
| **B3** | `variable_y_audit` handler'ı `.update({...})` çağırıyor — **`.eq("id")` de `.eq("owner_id")` de YOK**, üstelik `ctx.admin` = service_role (RLS uygulanmaz) | Tek bir lead için çağrılan araç **veritabanındaki bütün lead'leri** "doğrulanmış" işaretler |
| **B1** | `outreach_followup_length_ok`'a `p_text` gönderiyor; fonksiyon `p_word_count` alıyor | "Her takip bir öncekinden kısa" kuralı **hiç çalışmaz**, üstelik `followup_not_shorter` yerine **hata** olarak görünür |
| **B2** | `outreach.cadence.first/escalation/decision` anahtarlarını okuyor; `0045` `outreach.cadence.days` / `escalation.days` / `decision.day` tohumluyor | Cadence planı **her zaman** `gate_params_missing` ile düşer |
| **B5** | `path_select` `.insert()` yapıyor, satır zaten `paused` olarak tohumlu | K3'ün *"karar SENDE"* vaadi **koda ulaşmıyor** (duplicate key) |

**Üçü de tek satırlık düzeltme.** Yapılmadan bu dosya `index.ts`'e bağlanmamalı.

### 5.3 · 🔴 Uyum tarafında açık kalan üç delik

| # | Ne | Etki |
|---|---|---|
| **Y-1** | `mail-inbound` **gövdeden ret aramıyor** — yalnız `To:` başlığındaki alias'a bakıyor. WA ve IG `detect_tr_optout` çağırıyor, **e-posta çağırmıyor** | Lead tanıtım mailine "beni listeden çıkarın" diye **cevap yazarsa** bu `replied` sayılır ve bastırma listesine **hiçbir şey yazılmaz**. Aynı metin WhatsApp'tan gelse bastırılırdı. Düzeltme `90` §Y-1'de hazır JSON düğümü olarak duruyor |
| **Y-2** | `GET/POST /ret/:token` sayfası **yok** | Ret linki **404**. RFC 8058 One-Click ilk https URI'ye POST atar → Gmail/Yahoo nezdinde ret **başarısız** görünür. Geriye tek çalışan yol `mailto:unsubscribe+<lead_id>@` kalır — yani `analiz/04` B-3'ün kapatıldığı iddia edilen açığı (lead_id'yi bilen üçüncü kişi başkası adına ret verebilir). **Bu yüzden `unsub_base_url` doldurulmamalı** |
| **Y-3** | TOCTOU "kapatıldı" **değil** — yalnız beş kolon eklendi | `\d batches` çıktısında `approved_content_hash` görünüyor → denetçi "kapatılmış" sanır. **Karşılaştıran hiçbir kod yok**; `send_allowed()` bunu `checks_skipped`'a bile yazmıyor. **Sahte güvence, açık delikten tehlikelidir** — paketin kendi Y6 doktrini bunu söylüyor |

### 5.4 · 🟠 Bastırma kapsamı — Y-4 ve Y-5

| # | Ne | Etki |
|---|---|---|
| **Y-4** | `suppress_contact` **her zaman** `scope='global'` yazıyor (`0051:454` sabit) | Kiracı A'nın lead'i "DUR" yazınca o numara **platformdaki her kiracı için** susar. `scope` kolonu, kısmi indeks ve `is_contact_suppressed`'in owner dalı — **hepsi ölü kod**. Doğrusu: `bounce`/`complaint` global (adres ölü), `opt_out` kiracıya özel |
| **Y-5** | `unsuppress_contact` e-posta satırını **siliyor** — `hard_bounce` dahil | Operatör yanlış pozitif bir **ret**'i geri alırken aynı adresin **hard bounce** kaydını da yok ediyor → ölü adrese gönderim yeniden başlar → domain itibarı. Ayrıca ret kaydının fiziksel silinmesi, ret talebinin **ispatını** ortadan kaldırır |

Her ikisinin düzeltmesi `90` §Y-4 / §Y-5'te hazır; ikisi de `suppress_contact` gövdesini
değiştiriyor → tek migration'da yapılmalı (`0055`).

### 5.5 · 🟡 Orta — import öncesi ucuz düzeltmeler

`O-1` (n8n IF'lerde string `"true"`) · `O-2` (`approvals` satırı silinemiyor) ·
`O-3` (`toLocaleLowerCase("tr-TR")` → `"maıl"`, hint eşleşmesi kırılıyor) ·
`O-4` (hint alt-dize: `"karar"` içindeki `"ara"` → yanlış motor) ·
`O-5` (`outreach_engine_enabled` bayrağını hiç kimse okumuyor) ·
`O-7` (`ts/0002` ön koşul listesinde 0044 yok) ·
`O-8` (`ensure_unsub_token` var olmayan lead için **DB'ye yazılmayan** jeton döndürüyor) ·
`O-9` (`'unsubscribed'` sert enum literali) · `O-11` (`approvals_decided_shape` yorumla
çelişiyor). Hepsinin tam metni `90` §3'te.

### 5.6 · ⬜ ARAŞTIRILMADI — bilinmeyenler

| Ne | Neden önemli |
|---|---|
| **Canlı veritabanı hiç görülmedi** | 0027–0041'in prod durumu, gerçek `GRANT`'lar, gerçek `search_path`. K-4'ün ve K-5'in canlıdaki şiddeti `[HİPOTEZ]` |
| **n8n'in hangi rolle bağlandığı** | Fonksiyonların hepsi yalnız `service_role`'a `grant execute`'lu. Başka rolse **tüm akışlar** `permission denied` alır. Tek komut: bir Postgres düğümünden `select current_user;` |
| **Places alan adları** | `[HİPOTEZ]`. Yanlış ad FieldMask'i **400**'e düşürür ve lead araması tümüyle durur. İlk sorgu **tek lead** ile |
| **Platform kuralları (Meta/WhatsApp)** | `n8n/PLATFORM-KURALLARI-ACIK.md` — 15 açık soru, hiçbiri araştırılmadı. Ceza aylar sürer, **ban aynı gün** olur. `wa-worker/README.md` kendi kendini *"Meta WhatsApp Web ToS technically forbids 'unofficial automation'"* diye tarif ediyor. Ban riski **müşterinin numarasına** yükleniyor — bu ticari karar müşteriye yazılı söylendi mi? |
| **Güvenli WA hacmi çelişkisi** | `wa-worker/README.md`: ~50-150 msg/gün · `index.ts:3866-3890`: tavan 250, bonuslu **375**. Kod kendi README'sinin 2,5 katına izin veriyor |
| **Avukat mütalaası** | Alınmadı. Telefon yolu (`calls`) `SKILL.md:87-89`'un kendi `[ARAŞTIRILMADI]` işareti yüzünden `owner_compliance.calls_legal_reviewed_at` dolmadan **açılamıyor** — bu doğru davranış, ama alanı dolduracak şey bu paketin dışında |
| **`channels.credentials` / `owners.meta.api_keys` düz metin** | `analiz/04` B-7. Bu pakette **çözülmedi**. Ayrı ve öncelikli |
| **Frontend hiç değişmedi** | `paused` sistemlerin ekranda görünmesi, 15 saniye çizelgesi, onay kuyruğu, `preset_legal_status()` uyarısı — hepsi ayrı iş |

### 5.7 · Paketin kendi hakkında yanlış söylediği dokuz şey (`90` §4)

Belgelerde duran ama **doğrulanmamış** iddialar — bunlara dayanarak karar verme:

`U-1` *"ne DB var ne ağ, SQL koşturulamaz"* → **yanlıştı**, sunucu vardı (bu README §2.1
onu kullandı) · `U-2` `segment_match('Diş Kliniği')` kabul testi (0052'siz yanlıştı) ·
`U-3` `send_allowed()` kabul testleri (fonksiyon hiç çalışmıyordu) · `U-4` *"araç sayısı
21"* (hiçbir yama `reclaTools`'a dokunmuyor → canlıda **17**) · `U-5` *"tur başına çağrı
3'ten 2'ye iner"* (tersine çıkıyor) · `U-6` *"TOCTOU kapatma"* (sıfır tetikleyici) ·
`U-7` *"bastırma kiracıya özel olabilir"* (ölü kod) · `U-8` *"satır silinmez"* (siliniyor) ·
`U-9` *"bu kısıt hiçbir davranışı bozmaz"* (owner silmeyi bozuyordu).

**Bunların dördü bu turda fiilen kapandı:** U-1 (bu README §2.1 sunucuyu kullandı) ·
U-2 (`satis/0052` §1) · U-3 ve U-9 (`sql/0053` §1 ve §3). **Kalan beşi (U-4, U-5, U-6,
U-7, U-8) hâlâ geçerli** ve belgelerde düzeltilmeli — özellikle U-6 (*"TOCTOU kapatma"*
başlığı) ve U-7, çünkü ikisi de **var olmayan bir korumayı var gibi gösteriyor**.

---

## 6. SIRADAKİ TUR — bu paketten sonra ne yapılmalı

Etki sırasıyla. İlk beş kalem yapılmadan bu paketin canlı değeri **sınırlıdır**.

| # | İş | Neden bu sırada | Nerede |
|---|---|---|---|
| 1 | **B3** — `.eq("id")` + `.eq("owner_id")` ekle | Çapraz kiracı yazma. `engine-tools.ts` bağlanırsa **tüm lead'leri bozar** | `edge/engine-tools.ts:890` |
| 2 | **K-4** — kapı kolonlarını kiracı yazımından çıkar | Bugün kiracı her kapıyı tarayıcıdan kapatabiliyor. Metin `90` §K-4'te hazır | yeni `0054_lock_gate_columns.sql` |
| 3 | **Y-1** — `mail-inbound`'a gövde ret tespiti | E-postadan gelen ret **hiç aranmıyor**; düğüm JSON'u `90` §Y-1'de hazır | `n8n/mail-inbound.json` |
| 4 | **Y-2** — `GET/POST /ret/:token` ucu (~30 satır Edge) | Ret linki bugün 404. Bu yazılmadan `unsub_base_url` doldurulamaz, dolmadan mail gitmez | yeni Edge route |
| 5 | **B1 + B2** — RPC imzası ve `gate_params` anahtar adları | İki kapı (cadence, takip uzunluğu) bugün **hiç çalışmıyor** | `edge/engine-tools.ts:864, 912` |
| 6 | **`send_allowed()`'ı Edge dispatcher'a bağla** | §2 hukuk kapısı bugün **n8n yolunda** var, **Edge yolunda yok** — ve `analiz/05` §3.3'e göre bugün gönderim fiilen **elle**, yani **Edge'den** tetikleniyor. Kapının olmadığı yoldan | `dispatchEmailBatch` |
| 7 | **`gateVariableY()`'yi `recla_send_batch`'e bağla** | Kapı kurulu, **hattın dışında**. `06`'nın 1 numaralı önceliği | `index.ts:2188-2202` |
| 8 | **Y-3** — TOCTOU tetikleyicisi | Sahte güvence kaldırılmalı; metin `90` §Y-3'te hazır | yeni `0054`/`0055` |
| 9 | **Y-4 + Y-5** — bastırma kapsamı ve silme | İkisi de `suppress_contact` gövdesini değiştiriyor → tek migration | yeni `0055` |
| 10 | **Micro yes** (satır 19) | Tek prompt satırı, en yüksek cevap oranı etkisi | `index.ts:2231` |
| 11 | **`send_allowed()`'a 9. kontrol: onay** | §10 yazarlık sınırını **metinden kapıya** çevirir; Y-3/Y-4 delikleriyle birlikte | `sql/0048` + `index.ts:5320` |
| 12 | **Sahte ilerleme sınıflandırıcısı** (satır 12) | En büyük sadakat açığı; inbound dallandırma gerektirir | yeni |
| 13 | `edge/system-prompts.ts` bağlama | **En riskli adım** — 65 KB'lik davranış sözleşmesi bir anda değişir. Önce `skill_chunks` alım hattı yazılmalı, yoksa Recla n8n sorusuna sohbette cevap veremez | kademeli açılış |

### 6.1 · Kapsam dışı ama **eş öncelikli** üç kalem

1. **`channels.credentials` / `owners.meta.api_keys` düz metin** (`analiz/04` B-7).
2. **Platform kuralları araştırması** — `n8n/PLATFORM-KURALLARI-ACIK.md`'deki 15 soru.
   Ban riski, uyum riskinden **daha hızlı** vurur.
3. **Avukat mütalaası** — telefon yolu ve İYS yorumu. `owner_compliance.calls_legal_reviewed_at`
   bunun için var; içeriğini kod dolduramaz.

### 6.2 · Belgelerde düzeltilecekler

`analiz/08` Dilim 0 madde 1 *"kill switch var, bağla"* → **"kill switch yok, yaz"** ·
08 §14.3 *"B-1 tekrarlanmıyor"* iddiası (yedi tabloda tekrarlanıyordu) ·
08 §5.3 `fifteen_sec_word_count` kolonu **silinir** · 08 `gate-contract.json`
`offer.fifteen_sec.max_words` **silinir** · 08 T3 kabul testi beklentisi `overridden`
değil **`floor_refusal`** · `sql/UYGULAMA-SIRASI.md` 0050–0053'ü kapsayacak şekilde
genişletilir · `00`/`91`'deki *"ne DB var ne ağ"* cümlesi düzeltilir (U-1).

---

**Son söz.** Bu paketin sorunu tasarımda değil. Şema disiplini, idempotentlik,
`[KANIT]` etiketleme kültürü, kaynaksız sayının reddi, K2'nin "engelle **ve** kaydet"
ayrımı ve TR normalizasyonu **gerçekten iyi ve gerçekten çalışıyor**. Sorun,
kuralların **hattın dışında** durması — ve bu turdan önce hiçbir SQL'in bir kez bile
koşturulmamış olmasıydı. İkincisi artık kapandı; birincisi §6'nın işi.
