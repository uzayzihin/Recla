# 91 — SKILL SADAKATİ DENETİMİ: yazılan kod skill'in dediğini mi yapıyor?

**Tarih:** 2026-08-01 · **Denetlenen:** `/home/claude/recla-patch/` altındaki tüm dosyalar
**Ölçüt:** `skill-paket/ai-automation-core/SKILL.md` · `references/01` · `02` · `03` · `08`
**Boşluk listesi:** `analiz/06-bosluk-satis.md` (+ `analiz/07`, `analiz/09` — bkz. §0)

**Etiket sözlüğü:** `[KANIT]` = dosyada satırıyla gördüm · `[HIPOTEZ]` = çıkarım ·
`[ARASTIRILMADI]` = bakmadım.
**Sır politikası:** Bu dosyada hiçbir anahtar/token **değeri** yok. Geçen adlar yalnızca:
`SUPABASE_DB_URL`, `RESEND_API_KEY`, `CLAUDE_MODEL`, `GEMINI_API_KEY`, `PLACES_API_KEY`.

---

## ## TEST EDILMEDI — nasıl doğrulanır

Bu ortamda **ne veritabanı var ne ağ.** Bu denetim turunda **gerçekten koşturulan** ve
**koşturulamayan** işler:

| # | Ne | Komut | Beklenen | Sonuç |
|---|---|---|---|---|
| 1 | ✅ Kapı davranışı (5 kapı) | `cd /home/claude/recla-patch/satis && node --experimental-strip-types kapi-kurallari.smoke.mjs` | son satır `24/24 OK` | ✅ **24/24 OK** |
| 2 | ✅ Variable Y türetme | `cd …/satis && node --experimental-strip-types variable-y-gbp.smoke.mjs` | `12/12 OK` | ✅ **12/12 OK** |
| 3 | ✅ Preset denetimi | `cd …/satis && node --experimental-strip-types nis-presetleri.validate.mjs` | `76/76 OK` | ✅ **76/76 OK** |
| 4 | ✅ Router davranışı | `cd …/ts && node --experimental-strip-types engine-router.smoke.mjs` | 9 senaryo, hukuk kapısı kapalıyken outreach'e gitmiyor | ✅ **9/9** |
| 5 | ✅ Araç şeması + sayım | `cd …/edge && node --experimental-strip-types engine-tools.smoke.mjs` | `17 + 4 = 21` | ✅ **aynen** |
| 6 | ✅ "42" sayısı kaynakta var mı | `grep -rn "\b42\b" /home/claude/analiz/*.md /home/claude/recla-patch/**/*.md` | — | ✅ koştu → **satış boşluk listesinde 42 diye bir sayı YOK** (bkz. §0) |
| 6b | ✅ `fs_pressure_free_invite` skill'de var mı | `sed -n '700,740p' /home/claude/skill-paket/ai-automation-core/references/01-teklif-motoru.md` | "F. DAVET" bölümü | ✅ **var** — §3.5 `[KANIT]` + §3.7 çizelgesi (bkz. §3.4) |
| 7 | ⬜ **SQL gerçekten koşuyor mu** | `psql "$SUPABASE_DB_URL" -f sql/0046_engine_state.sql` | hatasız | **KOŞTURULAMADI** — sunucu yok |
| 8 | ⬜ **RPC ad/imza eşleşmesi** (§6 B1, B2) | `select outreach_followup_length_ok('<uuid>'::uuid, 40);` ve `select gate_param('outreach.cadence.first');` | B1: fonksiyon **`p_text` parametresi almıyor** · B2: **null döner** | **KOŞTURULAMADI** — bulgu statik okumadan `[KANIT]` |
| 9 | ⬜ **`variable_y_audit` yan hasarı** (§6 B3) | `select count(*) from leads where variable_y_verified_at is not null;` çağrı öncesi/sonrası | çağrı 1 lead için yapıldığında sayı **1 artmalı**; kod bugün **tüm satırları** günceller | **KOŞTURULAMADI** — DB yok |
| 10 | ⬜ Canlı model davranışı (anayasa itaati) | canlı `/chat` turu | ROTA satırı atlanmıyor | **KOŞTURULAMADI** — ağ yok |

**Geri alınabilirlik:** Bu dosya **rapordur, migration değildir** — uygulanacak bir şey yok,
geri alınacak bir şey yok. §6'daki düzeltmelerin her biri tek dosyalık kod yamasıdır ve
`patch -R` ile geri alınır; hiçbiri şema değiştirmiyor (B4 hariç: `add column if not exists`,
geri alma `alter table offers drop column if exists scope_client_inputs;`).

---

## 0 · ÖNCE SAYIM: "42 boşluk" diye bir liste bulamadım

Görev *"`analiz/06-bosluk-satis.md` (42 boşluğun listesi)"* diyor.

`[KANIT]` `analiz/06-bosluk-satis.md:772-796` — o dosyanın karnesi **20 satır**:
> *"**Özet:** 20 kuraldan **6'sı yok**, **4'ü çelişiyor**, **9'u eksik**, **1'i doğru**."*

`[KANIT]` Test #6: `42` sayısı `analiz/` ve `recla-patch/` altındaki hiçbir boşluk
listesinde geçmiyor (tek isabetler: ceza bandı `42.930 TL`, `index.ts:42`, migration `0042`,
`index.html`'deki 42 girdilik Yardım akordeonu).

**Bu, denetlediğim hatanın ta kendisi.** `SKILL.md:305`: *"Hiçbir eşik uydurulmaz. Kurs sayı
vermiyorsa 'kurs sayı vermiyor' yazılır."* Aynı disiplini kendime uyguluyorum: **42'yi
uydurmuyorum, nereden geldiğini yazıyorum.**

42 satırlık tablo, paketin **kendi kapatma iddiasında bulunduğu** boşlukların birleşimidir
ve bileşimi açıkça yazılıdır:

| Blok | Kaynak | Satır |
|---|---|---|
| 1–20 | `analiz/06` §4 karne — satış motoru boşlukları (**birebir, numaraları korunarak**) | 20 |
| 21–26 | `analiz/07` §1 — motorun altı zorunlu kontrolü | 6 |
| 27–35 | `analiz/07` §6 — Y-1…Y-9 yeni bulgular | 9 |
| 36–39 | `analiz/07` §5 / `RECLA-KOD-DENETIMI` BULGU 1–4 — TR uyum | 4 |
| 40–42 | `analiz/09` K1, K2, K5 (K3 = satır 16, K4 = satır 21 ile aynı) | 3 |
| | **TOPLAM** | **42** |

`[HIPOTEZ]` Görevi veren muhtemelen bu birleşimi kastediyordu. Başka bir 42 kastediliyorsa
tablo o listeye **yeniden eşlenmelidir**; satır kimlikleri (06 §x.y / 07 Y-n / 09 Kn)
her satırda yazılı olduğu için eşleme mekanik bir iştir.

---

## 1 · 42 SATIRLIK TABLO

**Durum sözlüğü:**
`KAPANDI` = kural **kodda/şemada zorunlu**, atlanamaz ·
`KISMEN` = kural yazıldı ama ya bağlanmadı, ya yarısı yazıldı, ya yalnız bir yolda geçerli ·
`KAPANMADI` = pakette karşılığı yok.
**Sadakat sütunu:** kural skill'in dediğini mi yapıyor, yoksa **benzer ama farklı** bir şey mi?

| # | Boşluk (kaynak) | Durum | Nerede — `[KANIT]` | Sadakat |
|---|---|---|---|---|
| 1 | Tek alıcı, üç güç (06 §1.1) | **KISMEN** | `sql/0046:150-153` `buyer_can_say_yes/_no/_controls_budget` kolonları var | ⚠️ **Farklı.** Kilit kısıtı (`0046:245-258`) yalnız `buyer_role` + `recipient_class='merchant'` istiyor; **üç gücün hiçbiri kilit şartı değil** — kolonlar `null` kalabilir. `recla_enrich_emails`'e gatekeeper filtresi de **konmadı** (06'nın 3 işinden 1'i) |
| 2 | Tek acı + maliyet tipi (06 §1.2) | **KAPANDI** | `satis/kapi-kurallari.ts:131-168` G1 · `sql/0046:160-163` · enum `pain_cost_type` **3 değer** | ✅ Sadık. `reputation` **eklenmedi** (`0045:305` O5 düzeltmesi, `SKILL.md:113` = para/zaman/risk). Danışman kelimesi listesi `references/01:244-281`'in TR karşılığı, `[HIPOTEZ]` olarak işaretli |
| 3 | **90 gün acı filtresi** (06 §1.3) | **KAPANDI** | `kapi-kurallari.ts:152-162` · `sql/0046:250` kilit şartı · `ts/engine-router.ts:180-188` sorusu | ✅ **Tam sadık.** Skill "sade dille cevaplayamıyorsan başka acı seç" diyor; kod `pain_90d_cost_tl` **ve** `pain_90d_source` ikisini birden istiyor — kaynaksız sayıyı da reddediyor (`SKILL.md:113` *"Sayının kaynağı olur"*) |
| 4 | Ölçülebilir sonuç (06 §1.4) | **KISMEN** | `sql/0046:166-169` + kilit şartı `outcome_metric` + `outcome_deadline_days` | ⚠️ `outcome_value`/`outcome_unit` kilit şartı **değil** → "sayı yok, metrik adı var" bir teklif kilitlenebilir. 06'nın asıl bulgusu (**sonuç yanlış muhataba ait**, `emailDraftSystem` P2 hâlâ sosyal proof istiyor) **dokunulmadı** — prompt'lar yamalanmadı |
| 5 | **Tam 3 adımlı mekanizma** (06 §1.5) | **KAPANDI** | `kapi-kurallari.ts:197-221` G2 · `sql/0046:174-176` `array_length = 3` CHECK | ✅ **Tam sadık.** Skill `SKILL.md:121` *"Adım ekleme — sadeleştir"*; hata mesajı birebir bunu söylüyor (`:209`). Araç adı yasağı da taşındı (`references/01:327-341`) |
| 6 | Kapsam sınırları (06 §1.6) | **KISMEN** | `sql/0046:178-182` `scope_included/_excluded/_duration_days/_revisions` | 🔴 **Bir başlık düştü.** `references/01:376-424` **dört** başlık istiyor: DAHİL / HARİÇ / **MÜŞTERİ GİRDİLERİ** / TESLİM TAKVİMİ. Şemada `scope_client_inputs` **yok** — oysa `satis/nis-presetleri.json` her preset'te `client_inputs` **taşıyor** (`:91`, `:144`, `:191`…). Preset'in verisi yazılacak kolonu yok. Ayrıntı §6 B4 |
| 7 | **Fiyat tabanı = maliyet × 3** (06 §1.7) | **KAPANDI** | `kapi-kurallari.ts:274-321` G3 · `sql/0046:186-188` generated `price_floor_tl` · `:225-228` `offers_price_floor_hard` | ✅ **Tam sadık, hatta sert.** Kaçış kolonu bilerek yok; `deviation_rules.offer.price.floor → deviable=false` bileşik FK ile **sapma kaydı bile yazılamıyor**. `SKILL.md:127-128` *"tartışma, gerekçe, savunma yok"* — kod bunu harfiyen uyguluyor |
| 8 | Fiyat yalnız yukarı (06 §1.8) | **KISMEN** | `kapi-kurallari.ts:330-347` `gatePriceDirection()` | ⚠️ **Benzer ama farklı.** Skill dört **adı konmuş** yükselticiyi sayıyor (hız / üstlenilen risk / kapsam / kesinlik, `SKILL.md:132`); kod bunu tek `outcome_heavier: boolean` parametresine indirgemiş — **hangi yükseltici** olduğu kaydedilmiyor, doğrulanmıyor. Ayrıca `emailDraftSystem`'deki *"setup ücretsiz"* örneği **kaldırılmadı** (prompt yamalanmadı) |
| 9 | 15 saniye teklif testi (06 §1.9) | **KAPANDI** | `kapi-kurallari.ts:406-439` G4 · `sql/0046:194-212` `fs_*` 15 kolon · `:230-243` `offers_fifteen_sec_complete` | ✅ **Tam sadık + K5 düzeltilmiş.** Kelime eşiği **yok**; tek sayı ≤15 saniye (`references/01:706` *"dersin verdiği TEK süre eşiği"*). Ölçüm **operatör damgası** — model ölçemiyor (`fifteen_sec_attested_by`) |
| 10 | 13 aşamalı görüşme (06 §2.1) | **KISMEN** | `sql/0046:551-591` `calls` · `:593-603` `call_interrupts` | ✅ Şema sadık (O3: 7/8/9 **kesinti**, `stage not in (7,8,9)` — `SKILL.md:220-224`). ❌ Ama **motoru yok**: `call_engine_step` aracı bu pakette yazılmadı, tabloya yazan tek kod yolu yok |
| 11 | Kabul edilebilir **üç sonuç** (06 §2.2) | **KISMEN** | `sql/0046:135` enum `call_outcome('advance','disqualify','close_loop')` · `:585-590` `calls_advance_needs_all_three` | ✅ **Sadık ve iyi:** `advance` için `next_step_text` + `next_step_at` + `next_step_mutual` üçü birden zorunlu — `SKILL.md:243` *"spesifik + zamana bağlı + karşılıklı kabul edilmiş — üçü birden"*. ❌ Ama hiçbir kod yolu yazmıyor; `recla_get_stats` hâlâ `booked` saymıyor |
| 12 | **Sahte ilerleme sinyalleri** (06 §2.3) | **KISMEN** | `sql/0046:570-571` `fake_progress_flags int[]` | 🔴 **Neredeyse boş.** Kolon `int[]`, **hiçbir CHECK yok** (1..6 dışı değer girebilir), sınıflandırıcı yok, "her inbound = `replied`" hatası yalnız **unsubscribe** dalı için düzeltildi (`n8n/mail-inbound.json`). `SKILL.md:261-272`'nin 6 sinyalinden hiçbiri kodda tanınmıyor. `SKILL.md:271` *"bir kez tırmandır ya da temiz sonlandır"* eşiği de yok |
| 13 | Karar durumu testi (06 §2.4) | **KISMEN** | `sql/0046:566-568` `auth_can_say_yes/_commit_resources/_end_permanently` + `risk_owner_name` | ✅ **Sadık — ve doğru kaynağı seçmiş.** `SKILL.md:253-259` **üç** soru + *"Riski burada kim taşıyor?"*; 06 §2.4 ise `references/02:1085-1094`'ün **4/4** testinden söz ediyordu. Kod SKILL.md'yi izlemiş (§0 katman kuralı bunu meşru kılıyor). ❌ Ama hiçbir kısıt `outcome='advance'` için üçünü şart koşmuyor |
| 14 | Çıkış limitleri (06 §2.5) | **KISMEN** | `sql/0046:574-576` `structural_fix_used/escalation_used/compression_used <= 1` | ⚠️ **Farklı katman.** Bu `SKILL.md:274-275`'in **1/1/1 nicel** limiti — doğru. Ama 06 §2.5'in asıl boşluğu `references/02:1013-1055`'in **yedi nitel çıkış kriteri** (no priority / no timeline / no ability to buy …); **hiçbiri modellenmedi**. `leads.exit_reason` enum'u yok |
| 15 | Email X / Variable Y — 8 alan (06 §3.1) | **KISMEN** | `sql/0046` `leads.variable_y*` (5 kolon) · `sql/0049:101-112` `variable_y_kinds` | 🔴 **Benzer ama farklı.** `references/03:243-273` **tam 8 alan** sayıyor (first name · company · website · **page** · **website problem** · **recognizable reason** · **consequence mechanics** · subject line) ve *"Anything else is not a variable"* diyor. Kod bunları **tek `variable_y text` gözlem alanına** indirgemiş. 8 alandan 4'ü (page, reason, consequence, subject) hâlâ **hiçbir yerde yok**. Email X iskeleti de yok — `engine-tools.ts:928-935` yalnız *"metni skill_lookup getirir"* diyor, o RPC de **yazılmamış** |
| 16 | **Doğrulanmamış Y → lead atla** (06 §3.2) | **KISMEN** | `kapi-kurallari.ts:483-543` G5 · `sql/0049:267+` `outreach_lead_eligible()` · FK `leads_variable_y_kind_fk` | ✅ Kural sadık (`SKILL.md:201` birebir alıntılı, kapalı liste + kaynak host şartı). 🔴 Ama **çağıran yok**: paketin kendi itirafı `satis/DEGISIKLIK-NOTU.md:228` — *"`gateVariableY()` yazıldı, çağıran yok"*; `index.ts:2188-2202`'deki tek eleme kapısı hâlâ e-posta varlığı. Kapı **kurulu ama hattın dışında** |
| 17 | Cadence 1-3-5-7 + Gün 14 (06 §3.3) | **KISMEN** | `sql/0045:310-320` `outreach.cadence.days=[1,3,5,7]` · `escalation.days=[8,10,12]` · `decision.day=14` · `leads.cadence_day/nurture_until` | 🔴 Sayılar **doğru ve kaynaklı**, ama **okuyan kod anahtarı yanlış yazıyor** → cadence planı hiç dönmüyor (§6 B2). Ayrıca mevcut `followup-scan` cron'u (3 gün / max 2) **devredilmedi**; paket bunu `platform_flags.outreach_engine_enabled=false` ile dizginlediğini söylüyor — yani yeni motor **kapalı** |
| 18 | **Her takip bir öncekinden kısa** (06 §3.4) | **KISMEN** | `sql/0046:677-680` `outreach_followup_length_ok(uuid, int)` · `0045:331-338` `length_rule='strictly_decreasing'` + 83/69/44/15 **"ÖRNEK, EŞİK DEĞİL"** notu | ✅ **Kural sadakati örnek düzeyde:** mutlak eşik yerine **göreli** kural — `SKILL.md:203-204`'ün tam okuması, K5 hatasının tekrarlanmaması. 🔴 Ama tek çağıran (`engine-tools.ts:912`) **yanlış imzayla** çağırıyor → kapı her çağrıda hata döndürür (§6 B1) |
| 19 | Micro yes (06 §3.5) | **KAPANMADI** | `grep -rni "micro.yes\|mikro" recla-patch/` → **0 sonuç** | ❌ Pakette **hiç yok**. `emailDraftSystem` P3 hâlâ randevu + takvim linki istiyor (`references/03:223` DO NOT USE tablosunda: *"Outreach #1'de call istemek"*). 06 §5'in **3 numaralı önceliği** — "tek satırlık prompt değişikliği, en yüksek etki" denen iş yapılmadı |
| 20 | Cevap dalları (06 §3.6) | **KISMEN** | `engine-tools.ts:810-813` `REPLY_BRANCHES` 7 ad · `n8n/mail-inbound.json` `opt_out` dalı | ✅ Yedi dalın **adı** `SKILL.md:210-212` ile birebir. 🔴 Ama **metinleri yok** ve getirecek `skill_search` RPC'si **yazılmamış** (`edge/DEGISIKLIK-NOTU.md:229`) → dal seçilir, ne diyeceği bilinmez. `opt_out` dalı gerçek (n8n), kalan altısı **isim listesi** |
| 21 | En az ayrıcalık / RLS (07 §1.1) | **KISMEN** | `sql/0045 §4`, `0046 §10`, `0047 §5-6`, `0048 §8`, `0049 §6` — dört adımlı desen (`enable RLS` → `revoke` → `grant` → `policy`) | ✅ **K4.1 düzeltmesi doğru ve `analiz/08`'de yoktu**: RLS `GRANT`'in üstüne uygulanır, ikisi birlikte yazılmazsa politika ölüdür. ❌ Ama `index.ts`'in 30+ yerdeki `SERVICE_KEY` istemcisi **dokunulmadı** — sunucu tarafı savunma hattı hâlâ elle yazılan `.eq("owner_id")` filtrelerinde |
| 22 | İnsan onayı (07 §1.2) | **KISMEN** | `sql/0048:301-317` `approvals` · `:342-345` `batches.content_hash/approved_content_hash/frozen_at` | 🔴 **Şema var, kapı yok.** `0048:348` yorumu *"gönderim öncesi `content_hash` ile karşılaştırılır"* diyor — **karşılaştıran kod yok**; `send_allowed()` onayı hiç sormuyor (`0048:189-290`, 8 kontrol arasında `approval` yok). Y-3/Y-4 delikleri açık |
| 23 | Denetim logu (07 §1.3) | **KISMEN** | `sql/0048:140-175` `log_event()` tek yazıcı · `:125-137` append-only tetikleyici · Y6 `checks_run`/`checks_skipped` | ✅ **Y6 doktrini sadık uygulanmış**: kapı ne yapmadığını da yazıyor (`send_allowed` `checks_skipped`'a altı lead-seviyesi kontrolü ekliyor, `0048:283-289`). ❌ Ama `log_event`'i çağıran yalnız n8n akışları; Edge dispatcher'ları hâlâ hiçbir şey yazmıyor |
| 24 | Sert limitler (07 §1.4) | **KAPANDI** | Zaten vardı (`index.ts:3866-3872` vd.) + `0045` `outreach.touch.*` tavanları | ✅ Ürünün en olgun yanıydı, bozulmadı; sayılar `gate_params`'a **kaynağıyla** taşındı |
| 25 | İzolasyon / sandbox (07 §1.5) | **KAPANMADI** | `edge/DEGISIKLIK-NOTU.md:178-181` kendi itirafı | ❌ Sandbox dört yolda hâlâ uygulanmıyor; üstelik yeni anayasada *"🧪 Test modu açık"* satırı **kayboldu** ve `engineStateBlock()`'a `SANDBOX` alanı **eklenmedi** — bu bir **gerileme** riski `[HIPOTEZ]` |
| 26 | Kill switch (07 §1.6) | **KISMEN** | `sql/0048:189+` `send_allowed()` `robot_active`'i **ilk kez** okuyor · `n8n/cron-followup.json`, `cron-retry.json`, `*-outbound.json` çağırıyor | ✅ Ölü kolon dirildi ve tek okuma noktası doğru yer. 🔴 Ama **asıl gönderim yolu Edge** (`n8n/DEGISIKLIK-NOTU.md:413` kendi itirafı: *"Asıl gönderim yolu n8n değil, Edge Function"*) ve `dispatchEmailBatch` **yamalanmadı** |
| 27 | Y-1 `status:"pending"` → `"drafted"` (07 §6) | **KISMEN** | `n8n/cron-followup.json` düzeltildi | ❌ Edge'deki **dört** yer (`index.ts:4911, 5531, 6264, 6461`) duruyor; `catch (_)` yutucuları da duruyor |
| 28 | Y-2 iptal edilen batch gönderiliyor | **KISMEN** | `n8n/cron-retry.json` iki katmanlı düzeltme | ❌ Edge retry yolu (`index.ts:6135-6156`) yamalanmadı |
| 29 | Y-3 onay kapısında statü filtresi yok | **KAPANMADI** | — | ❌ `index.ts:5328-5331` dokunulmadı |
| 30 | Y-4 taslak onay bekleyen batch'e iliştiriliyor (TOCTOU) | **KISMEN** | `0048:342-345` `frozen_at`/`approved_content_hash` kolonları | ❌ Kolon var, **donduran/karşılaştıran kod yok** |
| 31 | Y-5 `channels.active` WA yolunda okunmuyor | **KAPANDI** | `ts/0002-y5-y7-wa-ig-suppression.patch` (dry-run OK, ters uygulanabilir) | ✅ |
| 32 | Y-6 `leads.status` geri geçiş koruması | **KISMEN** | `n8n/mail-inbound.json` `unsubscribed` + `won/lost` koruması | ❌ Edge `index.ts:4820` (`update leads set status='replied'`) korumasız duruyor |
| 33 | Y-7 fail-open webhook | **KAPANDI** | `ts/0002` — env yoksa **503**, yanlış header **401** | ✅ Fail-closed deseni cron uçlarından kopyalandı, uydurulmadı |
| 34 | Y-8 ölü yönetişim anahtarları | **KISMEN** | `robot_active` dirildi (satır 26) | ❌ `owners.approval_queue` hâlâ hiçbir kodun okumadığı ölü kolon |
| 35 | Y-9 otomatik cevap ajanında `[OWNER]` devralma yok | **KAPANMADI** | — | ❌ `index.ts:4857` inline prompt dokunulmadı |
| 36 | BULGU 1 · ret bağlantısı (m.9/4) | **KISMEN** | `0047 §4` `ensure_unsub_token()` (256 bit, `lead_id`'den bağımsız) · `n8n/0050` enum+kolon · `mail-inbound.json` ret dalı · `mail-outbound.json` RFC 8058 `List-Unsubscribe` | ✅ Tasarım sağlam ve eski **`lead_id` sızıntısını** kapatıyor. 🔴 Ama `GET /ret/:token` **sayfası yok**; paket bunu `unsub_base_url` boşken gönderimi durdurarak dengeliyor — yani **uyum, ürünü kapatarak** sağlanıyor |
| 37 | BULGU 2 · zorunlu alanlar + konu ibaresi + künye | **KISMEN** | `mail-outbound.json` `Kapi karari` + `Zorunlu alanlar…` düğümü + `Uyum ihlali -> THROW` | ✅ **n8n yolunda tam ve `throw`'lu.** İdempotent `Tanıtım:` öneki iyi. ❌ Edge yolunda **hiç yok** (`index.ts`'te `List-Unsubscribe` 0 kez geçiyor) |
| 38 | BULGU 3 · İYS | **KISMEN** | `0047 §2` `iys_consents`/`iys_queue`, `send_allowed` `iys_brand` kontrolü | ❌ Kuyruğu boşaltan yok (API yok, CSV yok) — `n8n/DEGISIKLIK-NOTU.md:415` |
| 39 | BULGU 4 · bastırma dispatcher'da | **KISMEN** | `0051` + `ts/0002` (WA/IG, **fail-closed**) · n8n cron'ları join'liyor | ✅ WA/IG için gerçek ve fail-closed. ❌ **Edge e-posta dispatcher'ında yok** — 07 §7'nin 3. maddesi ("tek nokta = unutulmaz") hâlâ açık |
| 40 | K1 · iter tavanı + `send("done")` kopması (09) | **KAPANDI** | `ts/0001-*.patch` + `edge/iter-loop.patch` (DRY-RUN OK) · `ts/engine-router.ts` | ✅ **Ve mimari çözüm doğru:** yönlendirme araçtan koda alındı; `toolMode:"ANY"`'nin **isim seçemediği** doğru teşhis (`index.ts:225`, `allowedFunctionNames` grep = 0) → prompt ricası kapıya çevrildi |
| 41 | K2 · fiyat tabanı ↔ sapma kaydı çelişkisi (09) | **KAPANDI** | `0046 §2-§4` `price_decisions(kind='floor_refusal')` + `deviation_rules.deviable` bileşik FK | ✅ **"Fiyat engellenir, KARAR kaydedilir"** — `offer_set_price()` hata **fırlatmıyor** (fırlatsaydı kayıt da geri alınırdı). Bu, `SKILL.md:127-128` ile `:134-136`'yı **birbirine karıştırmadan** çözen tek okuma |
| 42 | K5 · uydurma "60 kelime" eşiği (09) | **KAPANDI** | `0045:265-274` `gate_params_rejected` + tetikleyici · `kapi-kurallari.ts:599-602` kod tarafında da yasak · `0046:194` yorumu | ✅ **CI'dan veritabanına taşınmış** — *"CI atlanabilir, CHECK atlanamaz"*. `gate_params_source_required` + `design_needs_justification` kısıtları hatanın **tekrarını** da kapatıyor |

### Sayım

| Durum | Kaç | Hangileri |
|---|---|---|
| **KAPANDI** | **11** | 2, 3, 5, 7, 9, 24, 31, 33, 40, 41, 42 |
| **KISMEN** | **27** | 1, 4, 6, 8, 10–18, 20–23, 26–28, 30, 32, 34, 36–39 |
| **KAPANMADI** | **4** | 19 (micro yes), 25 (sandbox), 29 (Y-3), 35 (Y-9) |

`[HIPOTEZ]` "KISMEN"lerin **büyük çoğunluğu tek bir sebeple kısmi**: kural **yazıldı ama
gönderim hattına bağlanmadı.** Paketin üç ayrı DEĞİŞİKLİK-NOTU'su bunu kendisi itiraf ediyor
(`satis/…:228`, `edge/…:236`, `n8n/…:413`). Bu bir dürüstlük artısı, ama **canlıya alınırsa
kapı sayısı bugünkünden fazla değil** — yalnız şema ve modüller hazır.

---

## 2 · SADAKAT — görevin adıyla sorduğu altı kural

### 2.1 · 90 gün filtresi — ✅ **SADIK**

`[KANIT]` `SKILL.md:110-113`: *"Bu acı 90 gün daha sürerse onlara maliyeti ne? … cevap
veremiyorsan o acı değildir. Başkasını seç."* + *"Sayının kaynağı olur."*
`[KANIT]` `kapi-kurallari.ts:152-162` **iki** ayrı kontrol: `pain_90d_cost_tl > 0` **ve**
`pain_90d_source` boş değil. Hata mesajı skill'in cümlesini birebir taşıyor: *"BAŞKA ACI SEÇ"*.
`[KANIT]` `sql/0046:250` kilit kısıtı ikisini de şart koşuyor → **kaçış yok.**

**Fazlası da doğru:** `CONSULTANT_WORDS` filtresi (`:113-116`) `references/01:244-281`'in
*"That's not a pain. That's a consultant word."* kuralının uygulaması. Liste TR'ye uyarlama
olduğu **dosyada yazılı** — uydurma olarak sunulmuyor.

### 2.2 · Tam 3 adım — ✅ **SADIK**

`[KANIT]` İki katman aynı sayıyı söylüyor ve **birbirini doğruluyor**:
kod `kapi-kurallari.ts:204` (`clean.length !== 3`), şema `sql/0046:174-176`
(`array_length(mechanism_steps,1) = 3`), ve `assertGateParamsMatch()` (`:584-606`) ikisinin
ayrışmasını yakalıyor.
`[KANIT]` Hata mesajı yönü doğru: `:209` *"ADIM EKLEME — 3'e SADELEŞTİR"* = `SKILL.md:121`.
**Bu, ikisi de yanlış olabilecekken ikisinin de doğru olduğu nadir yerlerden biri.**

### 2.3 · Fiyat tabanı × 3 — ✅ **SADIK, hatta skill'den daha sert (doğru yönde)**

`[KANIT]` `sql/0046:225-228` mutlak CHECK, **`floor_override_approval_id` bilerek yok.**
`[KANIT]` `0046 §4` `deviation_rules.offer.price.floor → deviable=false` bileşik yabancı
anahtarla bağlı → taban altı için **sapma kaydı bile yazılamıyor.**
`[KANIT]` `00-KARAR-DUZELTME.md:218-227` "esnek okuma"yı gerekçeli **eliyor**: *"Override
kolonu tam olarak bir gerekçe mekanizmasıdır — kuralın metnini tersine çevirir."*

Bu, `SKILL.md:127-128` (*taban altı mutlak yasak*) ile `SKILL.md:134-136` (*taban üstü indirim
operatör kararıdır*) ayrımını **karıştırmadan** yapan tek okuma. `analiz/08` ikisini
birleştirip mutlak kapıyı aşılabilir yapmıştı; bu paket düzeltmiş.

⚠️ **Ama satır 8:** fiyatın **yukarı** hareketi için skill'in dört adlı yükselticisi
(`SKILL.md:132`) tek boolean'a indirgenmiş — burada sadakat kaybı var.

### 2.4 · Üç sonuç — ✅ **kural sadık**, ❌ **motoru yok**

`[KANIT]` `sql/0046:135` enum tam üç değer; dördüncü yol yok.
`[KANIT]` `:585-590` `calls_advance_needs_all_three` — `SKILL.md:243`'ün *"spesifik + zamana
bağlı + karşılıklı kabul edilmiş — üçü birden"* şartını **üç kolonla birden** zorluyor.
`SKILL.md:247-248`'in *"görünmez dördüncü sonuçlar"* (düşüneyim / iletirim / haftaya dönerim)
şema seviyesinde **imkânsız** — bunlar `outcome` olarak yazılamıyor. Doğru tasarım.

❌ Ama `calls`'a yazan hiçbir kod yolu yok, `recla_get_stats` hâlâ `booked`/`rejected`
saymıyor, `SKILL.md:250` filtre sorusu (*"Which of the three outcomes is this heading toward?"*)
hiçbir prompt'ta geçmiyor.

### 2.5 · Sahte ilerleme — 🔴 **EN ZAYIF HALKA**

`[KANIT]` Pakette karşılığı **tek kolon**: `sql/0046:571` `fake_progress_flags int[] not null
default '{}'`. CHECK yok, yazan yok, okuyan yok.
`[KANIT]` `SKILL.md:261-272` altı sinyali **isim isim, gösterge ve eksiğiyle** tarif ediyor;
kod bunların **hiçbirini** tanımıyor. `SKILL.md:271-272`'nin tek eşiği (*"bir kez tırmandır
ya da temiz sonlandır; ikinci tırmandırma yapıyı değil egoyu test eder"*) de yok.
`[KANIT]` `SKILL.md:215` ve `:268`: *"'Bilgi gönder' bir ilerleme DEĞİLDİR"* — `REPLY_BRANCHES`
listesinde `send_info` **bir dal olarak** var (`engine-tools.ts:812`) ama onu *ilerleme değil*
sayan bir kural yok; dal metinleri de yazılmamış.
`[KANIT]` 06 §2.3'ün asıl bulgusu — *"gelen her inbound `status='replied'` oluyor"* —
yalnızca **unsubscribe** için düzeltildi. "thanks", "not interested", "iletirim" hâlâ
**ilerleme** sayılıyor.

**Yargı:** bu boşluk kapanmadı; kapanmış gibi görünmesini sağlayan tek şey bir kolon adı.

### 2.6 · Email X / Variable Y — ⚠️ **BENZER AMA FARKLI**

`[KANIT]` `references/03:243-273` **tam 8 alan** sayar ve kapatır:
*"Anything else is not a variable. It belongs inside Email X as structure, posture and risk reversal."*
`[KANIT]` Pakette Variable Y = **tek serbest gözlem** + tür + kaynak URL
(`leads.variable_y`, `variable_y_kind`, `variable_y_source_url`, `variable_y_lane`,
`variable_y_verified_at`). 8 alandan **page · website problem · recognizable reason ·
consequence mechanics** ayrı ayrı **yok**; subject line kuralı da yok.
`[KANIT]` Email X (sabit iskelet) **hiç yazılmadı**: `engine-tools.ts:928-935` yalnız
*"iskeletin METNİ `skill_lookup` ile getirilir"* diyor, o RPC de yazılmamış
(`edge/DEGISIKLIK-NOTU.md:229-231`).

**Ama tek yönlü bir eleştiri olmaz — `gbp` şeridi doğru yapılmış bir uyarlama:**
`[KANIT]` `sql/0049 §2` beş izinli gözlem türünün her biri `references/03:296`'nın üç testine
(**visible fast · logical · decision tied**) karşı **tek tek** gerekçelendirilmiş, kapalı liste
FK'siyle bağlanmış, ve `[HIPOTEZ]` olduğu **şemaya yazılı** (`sop_gbp_needs_owner_decision`
operatör onayı istiyor). Skill bu şeridi adıyla tanımıyor ve paket bunu **saklamıyor.**
`satis/DEGISIKLIK-NOTU.md:76-87` dürüstlüğün zirvesi: *"Beşte biri makineyle doğrulanıyor"*.

---

## 3 · SKILL'DE OLMAYAN BİR KURAL UYDURULDU MU? (K5 deseni)

**Kısa cevap: sistematik uydurma YOK — ve uydurmayı engelleyen bir mekanizma kurulmuş.**
Ama **üç** kaynağı skill dışı olan şey buldum; ikisi doğru etiketli, biri değil.

### 3.1 · Uydurmayı engelleyen mekanizma `[KANIT]` — bu doğru yapılmış

| Ne | Nerede |
|---|---|
| Her `gate_params` satırı `source` **zorunlu** | `0045` `gate_params_source_required` |
| `source_kind='design'` ise **gerekçe zorunlu** | `gate_params_design_needs_justification` |
| `gate_params_rejected`'taki anahtarlar **hiç kabul edilmiyor** (tetikleyici) | `0045:265-274` |
| Kod tarafında da aynı yasak | `kapi-kurallari.ts:599-602` |
| Kaynağı çözülemeyen parametre **değeri `null`** bırakılmış | `0045` `legal.tr.iys_check_policy`, `source_kind='unresolved'` |

Bu son satır özellikle önemli: `SKILL.md:305` (*"kurs sayı vermiyorsa 'kurs sayı vermiyor'
yazılır"*) bir **veri satırı** hâline getirilmiş.

### 3.2 · O5'in üç ihlali gerçekten geri alınmış `[KANIT]`

| Uydurma | Skill ne diyor | Pakette |
|---|---|---|
| `pain_cost_type`'a `reputation` | `SKILL.md:113` *"para / zaman / risk"* — **üç** | `0046:0` enum **üç** değer · `kapi-kurallari.ts:105` **üç** |
| `corporate_local_parts`'a `destek`, `satis` | `SKILL.md:85-86` *"(`info@`, `bilgi@`, `iletisim@`)"* | `0045:349-352` **üç** eleman |
| `iys_check_max_age_days: 7` | mevzuatta doğrulanmadı | `gate_params_rejected`'a **kalıcı** yazıldı |

### 3.3 · Skill'de olmayan ama **etiketli** olanlar — kabul edilebilir

1. **`gbp` şeridi** (`sql/0049`): skill bu yolu adıyla tanımıyor. Paket bunu `[HIPOTEZ]`
   etiketiyle taşıyor, üç teste karşı gerekçelendiriyor **ve operatör onayı şart koşuyor**.
   ✅ `SKILL.md:29-30` disiplinine uygun.
2. **`CONSULTANT_WORDS` TR listesi** (`kapi-kurallari.ts:113-116`): dersin örneklerinin TR
   karşılığı olduğu yorumda yazılı. ✅ Kabul edilebilir.
3. **`TOOL_WORDS` listesi** (`:189-193`): `index.ts:817`'deki **mevcut** yasak listesinden
   türetildiği yazılı. ✅

### 3.4 · Şüphelenip **açtığım** tek kalem — `fs_pressure_free_invite`: **TEMİZ ÇIKTI**

`SKILL.md:143-152` (§3.8) "baskısız davet" diye bir kalem **saymıyor** — 4 bileşen +
4 teslim koşulu + duygu + süre. Bu yüzden `sql/0046:212` ve `kapi-kurallari.ts:373`'teki
`fs_pressure_free_invite`'ı K5'in tekrarı sandım ve kaynağı **açtım.**

`[KANIT]` `references/01-teklif-motoru.md` §3.5 (bu turda okundu):
> `☐ **Baskısız devam daveti içeriyor** [KANIT] — "each one invites continuation without pressure".`

`[KANIT]` Aynı dosya §3.7 **TAM DENETİM ÇİZELGESİ** — altı bölüm:
`A. YAPI` (4 bileşen + sıra = **5**) · `B. İÇERİK` (**4** yokluk testi) · `C. TESLİM` (**4**) ·
`D. DUYGU` (**1**) · `E. SÜRE` (≤15 sn) · **`F. DAVET` (1)**.

**Kod bunu birebir taşımış:** `FIFTEEN_SEC_CHECKS` (`kapi-kurallari.ts:369-374`) = 5 + 4 + 4 +
1 + 1 = **15 boolean**, artı ayrı `fs_seconds`. Bölüm harfleri (`A. YAPI`, `F. DAVET`) etiket
metinlerinde bile korunmuş (`:377-393`). **Uydurma değil — çizelgenin tam kopyası.**

> **Not: özet katman eksik, ders katmanı tam.** `SKILL.md` §3.8 çizelgenin altı bölümünden
> beşini özetliyor, F'yi düşürüyor. `SKILL.md:18` (§0) *"A ile B çelişirse A uygulanır"*
> diyor ve `references/` A katmanıdır → kod **doğru katmanı** izlemiş.
> Aynı desen B4'te (`scope_client_inputs`) **ters yönde** işlemiş: orada şema özet katmanı
> izleyip ders katmanının bir başlığını düşürmüş. **Aynı paket iki yerde iki farklı katman
> seçmiş** — tutarsızlık burada, sadakatsizlik değil.

**Sonuç: pakette skill'de olmayan uydurulmuş kural bulamadım.**

---

## 4 · §10 YAZARLIK SINIRI — koda yansıdı mı?

**Cevap: HAYIR. Tek karşılığı bir prompt paragrafı — ve paket bunu kapı diye sunmuyor,
ama "pazarlık edilemez" diyor.**

`[KANIT]` `SKILL.md:327-338` §10 üç şey söylüyor:
1. Claude **hazırlar**, kullanıcı üretir.
2. **"Gönder / Teslim et düğmesi" HER ZAMAN kullanıcınındır.**
3. *"Dışarıya giden her aksiyon `AKSIYON-KAYDI.md`'ye **anında** yazılır."*

**Pakette ne var:**

| Madde | Karşılığı | Tür |
|---|---|---|
| 1 (hazırlar/üretir) | `edge/system-prompts.ts:143-149` §7 — *"YAZARLIK SINIRI — pazarlık edilemez"* | **yalnız METİN** |
| 2 (gönder düğmesi) | `0048:301-317` `approvals` tablosu + `batches.approved_content_hash`/`frozen_at` | **yalnız ŞEMA** |
| 3 (aksiyon kaydı) | `0048:140-175` `log_event()` + append-only tetikleyici | **fonksiyon var, çağıran Edge yolu yok** |

**Neden kapı değil `[KANIT]`:**

- `send_allowed()` (`0048:189-290`) **sekiz** kontrol koşuyor: `platform_flag`, `owner_exists`,
  `owner_robot_active`, `owner_not_paused`, `legal_identity`, `iys_brand`, `unsub_base_url`,
  `offer_locked`. **`approval` bu listede yok.** Yani "onaysız gönderim" `send_allowed`
  tarafından **engellenmiyor**.
- `batches.approved_content_hash` için `0048:348` yorumu *"gönderim öncesi `content_hash` ile
  karşılaştırılır"* diyor — **karşılaştıran tetikleyici de kod da yok**; karşılaştırmanın
  yapılacağı Edge `approve` yolu (`index.ts:5320-5400`) bu pakette **yamalanmadı**.
- Y-3 (onay kapısında statü filtresi) ve Y-4 (onaylı batch'e sonradan taslak iliştirme)
  **tablo satır 29/30**'da: ikisi de açık. Yani bugünkü onay kuyruğunun **iki deliği** duruyor.

**Bu, `analiz/09` Y8'in yakaladığı desenin tekrarı:** anayasa §7 *"pazarlık edilemez"* diyor,
uygulaması **metin**. `edge/DEGISIKLIK-NOTU.md:219` Y8'e *"anayasada motor adım kuralı yok,
kapıların yalnız adı ve sebebi var"* diye cevap veriyor — ama §7 bir **kapı iddiası** taşımaya
devam ediyor. `system-prompts.ts:47-53`'teki kendi KPM sorusuna göre §7 ya kapı olmalı
(kodda) ya da "pazarlık edilemez" ifadesi kalkmalı.

**Yapılması gereken (tek satır, ucuz):** `send_allowed()`'a dokuzuncu kontrol —
`approval_required_and_granted`; parti gönderimi için `batches.frozen_at is not null and
approved_content_hash = content_hash`. Bugün `checks_skipped`'a bile yazılmıyor, yani kapı
**eksik olduğunu itiraf bile etmiyor** (Y6 doktrininin ihlali).

---

## 5 · §2 HUKUK KAPISI — gerçekten KAPI mı oldu?

**Cevap: KISMEN — üç katmanda gerçek bir kapı, bir katmanda hâlâ cümle. Ve kapının
bulunmadığı katman, ürünün canlı gönderim yolu.**

### 5.1 · Gerçekten kapı olan yerler `[KANIT]`

| Katman | Kanıt | Neden kapı |
|---|---|---|
| **Teklif kilidi** | `0046:245-258` `offers_lock_requires_gate` → `buyer_recipient_class = 'merchant'` | Tüketici dikeyinde teklif **kilitlenemiyor**; kilitsiz teklifle outreach başlamıyor. Bir `CHECK` kısıtı — model de kullanıcı da aşamaz |
| **Kiracı kapısı** | `0048:189-290` `send_allowed()` | Yasal kimlik (4 alan) + İYS marka + ret URL'i eksikse `allowed=false`. **Varsayılan KAPALI**: `owner_compliance` kaydı yoksa `compliance_record_missing` |
| **Segment politikası** | `0047 §3` `segment_policy` + `0052 §1` desen düzeltmesi | `SKILL.md:63-72`'de **adı geçen** beş dikey `consumer` işaretli. `0052`, `0047`'nin `'dis klinik'` deseninin `recla_norm_segment('diş kliniği') = 'dis klinigi'` ile **eşleşmediğini** yakalayıp köke indirmiş — kapının kendisi kaçak veriyordu |
| **Yol seçimi** | `0049` `sop_calls_legal_guard` tetikleyicisi | `SKILL.md:87-89`'un `[ARAŞTIRILMADI]` işaretini **kod kısıtına** çevirmiş: `calls_legal_reviewed_at` boşsa telefon yolu seçilemiyor. **Skill'in belirsizliğine sadakat** — en zor sadakat türü |
| **n8n mail yolu** | `mail-outbound.json` `Kapi karari` + `Uyum ihlali -> THROW` | m.8/2 alanları eksikse HTTP 422 + `messages.status='blocked'` + **n8n çalıştırması kırmızı** |
| **Router** | `ts/engine-router.ts:239-256` | `legalReady` false → **her cümlede** `legal` motoruna dönüyor. Smoke testi #1: kullanıcı *"hemen mail atalım"* dese bile outreach'e gitmiyor ✅ **koşturuldu** |

### 5.2 · 🔴 Kapının OLMADIĞI yer — ve bu belirleyici

`[KANIT]` `n8n/DEGISIKLIK-NOTU.md:413` paketin **kendi itirafı**:
> *"🔴 **Asıl gönderim yolu n8n değil, Edge Function** — `index.ts`'te `List-Unsubscribe`
> 0 kez, `suppress` 0 kez geçiyor … **Ayrı iş kalemi, eş öncelikli.**"*

`[KANIT]` `grep -rn "send_allowed" recla-patch/ --include=*.ts --include=*.patch` → çağıran
**tek TS satırı yok**; yalnız `engine-tools.ts:503`'teki **rapor** aracı (`compliance_gate_check`,
kendi açıklaması `:584`: *"Bu bir RAPORDUR. Gonderim izni bu araca degil…"*) ve n8n JSON'ları.

`[KANIT]` `satis/DEGISIKLIK-NOTU.md:228-229`: *"`recla_send_batch`'e kapı takılmadı … tek eleme
kapısı hâlâ e-posta varlığı."*

**Sonuç:** §2 hukuk kapısı **veritabanı ve n8n katmanında gerçek bir kapı**, **Edge gönderim
yolunda hâlâ bir prompt cümlesi** (`system-prompts.ts:103-118`). `analiz/08`'in kendi ölçütü
(*"bir kapının %97 çalışması, çalışmaması demektir"*) burada paketin kendisine dönüyor:
mesajların hangi yoldan çıktığına bağlı olarak kapı ya var ya yok.

⚠️ **Bir hafifletici gerçek `[KANIT]`:** `analiz/05` §3.3, n8n cron'larının ve GH Actions'ın
bugün zaten çalışmadığını gösteriyor. Yani bugün fiilen gönderim **elle** tetikleniyor ve
o yol Edge'den geçiyor — **kapının olmadığı yoldan.**

---

## 6 · BU DENETİMDE BULUNAN, PAKETTE OLMAYAN HATALAR

Hepsi statik okuma; hiçbiri koşturulamadı. Her biri **tek dosyalık** düzeltme.

### B1 · 🔴 `outreach_followup_length_ok` yanlış imzayla çağrılıyor → satır 18'in kapısı ölü

`[KANIT]` `sql/0046:677-680`:
```sql
create or replace function outreach_followup_length_ok(
  p_lead_id uuid,
  p_word_count int
) returns boolean
```
`[KANIT]` `edge/engine-tools.ts:912-915`:
```ts
const { data, error } = await ctx.admin.rpc("outreach_followup_length_ok", {
  p_lead_id: input.followup?.lead_id ?? null,
  p_text: input.followup?.text ?? "",          // ← fonksiyon böyle bir parametre almıyor
});
```
**Sonuç:** PostgREST eşleşen fonksiyonu bulamaz → `error` dolu → handler `length_check_error`
döner. *"Her takip bir öncekinden kısa"* kuralı **hiçbir zaman çalışmaz** ve çalışmadığı
`followup_not_shorter` yerine bir **hata** olarak görünür.
**Düzeltme:** ya çağrıyı `p_word_count: text.trim().split(/\s+/).filter(Boolean).length`
yap, ya fonksiyona `outreach_followup_length_ok(uuid, text)` sarmalayıcı ekle. **Birincisi
tercih edilir** — kelime sayma kuralı tek yerde kalsın.

### B2 · 🔴 `cadence_plan` var olmayan `gate_params` anahtarlarını okuyor → satır 17

`[KANIT]` `edge/engine-tools.ts:864`:
```ts
const keys = ["outreach.cadence.first", "outreach.cadence.escalation", "outreach.cadence.decision"];
```
`[KANIT]` `sql/0045:310-320` gerçekte tohumlanan anahtarlar:
`outreach.cadence.days` · `outreach.escalation.days` · `outreach.decision.day`
**Sonuç:** üçü de `null` döner → handler **her zaman** `gate_params_missing` ile başarısız.
Cadence planı hiç kurulamaz. İronik olarak hata mesajı doğru: *"Motor sayi vermiyorsa
uydurulmaz"* — ama motor **veriyor**, kod yanlış yere bakıyor.
**Düzeltme:** anahtar adlarını `0045`'in tohumuyla eşitle.

### B3 · 🔴 `variable_y_audit` **tüm** `leads` satırlarını güncelliyor — çapraz kiracı yazma

`[KANIT]` `edge/engine-tools.ts:890-894`:
```ts
const res = await ctx.admin.from("leads").update({
  variable_y_kind: v.kind ?? null,
  variable_y_source_url: v.source_url,
  variable_y_verified_at: new Date().toISOString(),
});                                   // ← .eq("id", v.lead_id) YOK, .eq("owner_id", …) YOK
```
`ctx.admin` **service_role** istemcisi → RLS uygulanmaz. Tek bir lead için çağrılan bu araç
**veritabanındaki bütün lead'leri** tek bir gözlemle "doğrulanmış" işaretler. `analiz/07`
§1.1'in *"tek unutma = sessiz çapraz-kiracı sızıntı"* uyarısının birebir gerçekleşmiş hâli —
ve tam da **Variable Y kapısını** hedefleyen kodda.

**İkinci hata aynı blokta:** `v.observation` **hiçbir yere yazılmıyor** (`leads.variable_y`
boş kalıyor), oysa `gateVariableY()` (`kapi-kurallari.ts:537-541`) gözlem metni boşsa lead'i
atlıyor. Yani araç "kabul edildi" derken kapı yine reddedecek.

**Düzeltme:**
```ts
.update({ variable_y: v.observation, variable_y_kind: v.kind ?? null,
          variable_y_source_url: v.source_url,
          variable_y_verified_at: new Date().toISOString() })
.eq("id", v.lead_id).eq("owner_id", ctx.owner.id)
```

### B4 · 🟠 `scope_client_inputs` kolonu yok — kapsamın dört başlığından biri düştü

`[KANIT]` `references/01:376-424` dört başlık: DAHİL / HARİÇ / **MÜŞTERİ GİRDİLERİ** / TESLİM
TAKVİMİ + operatör cümlesi *"timeline starts when inputs are received"*.
`[KANIT]` `sql/0046:178-182` yalnız dördü: `scope_included`, `scope_excluded`,
`scope_duration_days`, `scope_revisions`.
`[KANIT]` `satis/nis-presetleri.json` **her preset'te** `client_inputs` dizisi var (`:91`,
`:144`, `:191`, `:239`, `:287`, `:335`, `:381`, `:424`, `:472`, `:520`) — yazılacak kolonu yok.

`[HIPOTEZ]` Kaynak farkı: `SKILL.md:124` *"Dahil / hariç / süre / revizyon sayısı"* diyor —
müşteri girdilerini saymıyor. `references/01` (A katmanı, `SKILL.md:18` uyarınca **üstün**)
sayıyor. Yani şema özet katmanını, preset ise ders katmanını izlemiş; **iki dosya iki farklı
skill okuması yapıyor.**
**Düzeltme:** `alter table offers add column if not exists scope_client_inputs text[];`
+ `offers_lock_requires_gate`'e ekle. Geri alma: `drop column if exists scope_client_inputs;`

### B5 · 🟠 `path_select` `insert` yapıyor, oysa satır zaten var → K3'ün iki çıkışı ulaşılamaz

`[KANIT]` `sql/0049:186` `primary key (owner_id, system_id)` ve `0049:245-247` —
`filters.no_website=true` olan **her sistem** için `paused` satırı **tohumlanıyor**.
`[KANIT]` `edge/engine-tools.ts:836` `.insert({...})` — `upsert` değil.
**Sonuç:** `paused` bir sistemde kullanıcı *"gbp şeridine geçelim"* dediğinde insert
**duplicate key** ile düşer; hata eşlemesi (`:849`) yalnız `calls_legal_reviewed_at`
metnini tanıdığı için kullanıcıya jenerik `path_rejected` döner. K3'ün *"karar SENDE"*
vaadi **koda ulaşmıyor**.

**İkinci katman:** aynı çağrı `decided_actor: "engine"` yazıyor; `sop_gbp_needs_owner_decision`
(`0049:193-195`) `gbp` için `decided_actor='owner'` **ve** `approval_id is not null` istiyor
→ model `gbp` şeridini **hiçbir koşulda** seçemez. Bu **kural olarak doğru** (operatör kararı),
ama araç bunu bir hata olarak değil, **onay talebi** olarak sunmalı.

### B6 · 🟡 `hintFromUtterance` alt-dizgi eşleşmesi — Türkçede yanlış motora sapıyor

`[KANIT]` `ts/engine-router.ts:152` `if (u.includes(w)) return engine;` ve `:146`
`["list", [... "ara", ...]]`.
`"ara"` bir alt-dizgidir: **"kar**ar**ı"**, "sıra", "arada", "hazırla", "paragraf" hepsi
eşleşir. *"Fiyat kararı verelim"* → `list` motoruna sapar.
⚠️ Etkisi sınırlı: bu ipucu **yalnız** durum birden çok motora izin verdiğinde (satır 6,
`:343`) devreye giriyor — deterministik kapılar önde. Yine de gözlemlenebilir bir yanlış
yönlendirme.
**Düzeltme:** kelime sınırlı regex — `new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, "u")`.

---

## 7 · SONUÇ

**1 · Kapatılan boşluklar, kapatıldıkları yerde sadık.** Fiyat tabanı (satır 7), 3 adım (5),
90 gün (3), 15 saniye (9), K2 ve K5 (41-42) — altısı da skill'in cümlesini **kısıta**
çevirmiş, sayısını **kaynağıyla** taşımış, ve skill'in *söylemediği* şeyi eklememiş. K2'nin
"fiyat engellenir, KARAR kaydedilir" çözümü ile K3'ün `calls` yolunu skill'in kendi
`[ARAŞTIRILMADI]` işaretine bağlaması, bu pakedin en olgun iki kararı.

**2 · Ama 42'nin 11'i kapandı, 27'si yarım, 4'ü hiç.** Ve yarımların çoğu **aynı sebeple**
yarım: kural yazıldı, **hatta bağlanmadı**. `gateVariableY()` var, çağıran yok.
`send_allowed()` var, Edge dispatcher çağırmıyor. `log_event()` var, Edge yazmıyor.
`calls` şeması var, yazan yok. **Bu paket bir motor değil, motorun parçaları.**

**3 · Sadakatin en zayıf üç yeri:** sahte ilerleme (bir kolon adı), Email X / Variable Y
(8 alan → 1 alan), micro yes (hiç yok). Üçü de **outreach'in kalbi** — yani en çok kural
yazılan yer (teklif motoru) ile en çok para kazandıran yer (outreach) **ters orantılı**
kapanmış.

**4 · Uydurma kural YOK — arayıp bulamadım.** `gate_params` sicili (kaynak zorunlu +
reddedilenler tablosu + kod tarafında ikinci kontrol) K5'in tekrarını gerçekten engelliyor —
**CI'dan CHECK'e taşımak doğru hamle.** Şüphelendiğim tek kalemi (`fs_pressure_free_invite`)
kaynağında açtım: `references/01` §3.5 ve §3.7'de **var**, kod çizelgeyi birebir kopyalamış
(§3.4). Kalan sorun sadakatsizlik değil **katman tutarsızlığı**: kod bir yerde `references/`
(A katmanı, üstün), başka yerde `SKILL.md` özetini izliyor — B4 bunun bedeli.

**5 · §10 yazarlık sınırı koda yansımadı.** Prompt paragrafı + şema; `send_allowed()`
onayı sormuyor, `content_hash` karşılaştırması yazılmamış, Y-3/Y-4 delikleri açık.
"Pazarlık edilemez" ifadesi ile uygulaması arasındaki fark, `analiz/09` Y8'in eleştirisinin
**bu pakette de** geçerli olduğunu gösteriyor.

**6 · §2 hukuk kapısı üç katmanda gerçek kapı oldu** (teklif kilidi · `send_allowed()` ·
n8n mail yolu + yol seçimi tetikleyicisi) **ama canlı gönderim yolunda değil.** Paket bunu
saklamıyor, "eş öncelikli ayrı iş kalemi" diyor — **doğru ama yetersiz**: bugün mesaj o
yoldan çıkıyor.

### En kısa yol — etki sırasıyla

| # | İş | Neden önce | Dosya |
|---|---|---|---|
| 1 | **B3** — `.eq("id"/"owner_id")` ekle | Çapraz kiracı yazma; canlıya alınırsa tüm lead'leri bozar | `edge/engine-tools.ts:890` |
| 2 | **B1 + B2** — RPC imzası ve anahtar adları | İki kapı (satır 17, 18) bugün **hiç çalışmıyor** | `edge/engine-tools.ts:864, 912` |
| 3 | `gateVariableY()`'yi `recla_send_batch`'e bağla | Satır 16 = 06'nın 1 numaralı önceliği; kapı kurulu, hattın dışında | `index.ts:2188-2202` |
| 4 | `send_allowed()`'ı Edge dispatcher'larına bağla | §2 kapısını canlı yola taşır (satır 26, 37, 39 birlikte kapanır) | `dispatchEmailBatch` |
| 5 | **Micro yes** (satır 19) | Tek prompt satırı, en yüksek cevap oranı etkisi | `index.ts:2231` |
| 6 | `send_allowed()`'a onay kontrolü | §10'u metinden kapıya çevirir; Y-3/Y-4 ile birlikte | `sql/0048` + `index.ts:5320` |
| 7 | **B4** `scope_client_inputs`, **B5** upsert, **B6** kelime sınırı | Ucuz, tek satırlık | ilgili dosyalar |
| 8 | Sahte ilerleme sınıflandırıcısı (satır 12) | En büyük sadakat açığı; inbound dallandırma gerektirir | yeni |

---

## 8 · BAKILMAYANLAR — `[ARASTIRILMADI]`

- `references/01`'in **tamamı** — yalnız §2.x, §3.5-3.7 ve sayı envanteri hedefli okundu.
- `references/02` ve `04`'ün tamamı — 13 aşama ve telefon yolu sadakati satır bazında
  denetlenmedi; yalnız `SKILL.md` §6 özeti ile karşılaştırıldı.
- `satis/variable-y-gbp.ts`'in 447 satırının tamamı — smoke testi (12/12) koşturuldu,
  Places alan adlarının gerçekliği (`[HIPOTEZ]`, paketin kendi itirafı) doğrulanmadı.
- `sql/0047`, `0051`, `0052`'nin tam metni — hedefli okundu (segment deseni, RLS deseni,
  `ensure_unsub_token`), satır satır değil.
- `wa-worker/compliance.js` ve `index.js` — bu turda açılmadı.
- `n8n/wa-inbound.json`, `ig-inbound.json`, `wa-outbound.json`, `ig-outbound.json` —
  yalnız `send_allowed` çağrıları grep'lendi, düğüm grafiği denetlenmedi.
- **Hiçbir SQL koşturulmadı, hiçbir ağ isteği atılmadı, canlı veritabanı görülmedi.**
- **Avukat mütalaası alınmadı.** Bu bir kod denetimidir, hukuki görüş değildir.
