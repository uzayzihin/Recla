# 00 — KARAR & DÜZELTME: denetimin beş kritiğinin çözümü

**Tarih:** 2026-08-01 · **Girdi:** `analiz/09-DENETIM.md` K1–K5
**Çıktı:** `recla-patch/sql/0044…0049` (altı migration) + `recla-patch/ts/` (bir yama, bir modül)

**Etiket sözlüğü:** `[KANIT]` = dosyada satırıyla gördüm · `[HIPOTEZ]` = çıkarım ·
`[ARASTIRILMADI]` = bakmadım.
**Sır politikası:** Bu pakette hiçbir anahtar/token **değeri** yok. Yalnız değişken adları geçti:
`SUPABASE_DB_URL`, `CLAUDE_MODEL`, `GEMINI_API_KEY`, `CRON_SECRET`, `owners.meta.api_keys.gemini`.

---

## ## TEST EDILMEDI — nasıl doğrulanır

Bu ortamda **ne veritabanı var ne ağ**. Doğrulanabilen ve doğrulanamayan işler:

| # | Ne | Nasıl | Sonuç |
|---|---|---|---|
| 1 | ✅ **TS yaması gerçekten uygulanıyor mu** | `patch -p1 --dry-run < ts/0001-k1-*.patch` temiz kopya üzerinde | `DRY-RUN OK`, sonra gerçek uygulama → çıktı dosyası referansla **birebir aynı** |
| 2 | ✅ **`engine-router.ts` sözdizimi** | `node --experimental-strip-types --check engine-router.ts` | çıkış kodu 0 |
| 3 | ✅ **Router davranışı (9 senaryo)** | `node --experimental-strip-types ts/engine-router.smoke.mjs` | 9/9 beklenen sonuç — çıktı `ts/engine-router.ts` başlığında |
| 4 | ✅ **SQL yapısal denge** | özel betik: `$$` blokları + parantez + ifade sayımı | 6 dosya, hepsi dengeli |
| 5 | ⬜ **SQL gerçekten koşuyor mu** | `psql -f …` | **KOŞTURULAMADI** — sunucu yok (`psql` istemcisi var, `postgres`/`initdb` yok), `pip install pglast` → "No matching distribution" (ağ yok) |
| 6 | ⬜ **Tam tip denetimi** | `npx typescript --noEmit --strict` | **KOŞTURULAMADI** — ağ yok |
| 7 | ⬜ **RLS'in gerçek etkisi** | canlı `GRANT` durumu | **KOŞTURULAMADI** — canlı DB yok |

Her SQL dosyasının kendi başlığında numaralı, kopyala-yapıştır doğrulama adımları var.
Sıra ve kabul kontrolü: `sql/UYGULAMA-SIRASI.md`.

---

## ⚠️ ÖNCE: BİLİNMEYEN ŞEMA (bu paketin en büyük belirsizliği)

`[KANIT]` `analiz/04` §0 ve `ls /home/claude/recla/supabase/migrations/`:
repoda `0001…0026`, sonra **0027–0041 YOK**, sonra `0042`, `0043`.
**15 migration eksik.**

İki olasılık var ve hangisi olduğu **bu repodan belirlenemez** `[HIPOTEZ]`:

- **(a)** O migration'lar prod'da elle uygulandı, repoya girmedi → repo ile canlı ayrışmış.
  Bu doğruysa 0044'ün kapattığı kolonlar canlıda **zaten var** ve 0044 no-op olur.
- **(b)** Hiç yazılmadı → `analiz/04` §8'in dokuz kalemlik drift'i canlıda **gerçek hata**
  veriyor: inbound mail/WA/IG kaydı, bounce işleme, suppress işaretleme ve followup cron'unun
  tamamı `column does not exist` / `invalid input value for enum` ile düşüyor.

**Bu paket ikisine de dayanacak şekilde yazıldı:**

- Her yeni kolon `add column if not exists`.
- Her enum değeri `add value if not exists`.
- Her tip `do $$ … exception when duplicate_object then null; end $$;`.
- Her indeks/politika `if not exists` ya da `drop … if exists` + `create`.
- **Hiçbir yerde `drop column`, `alter column type`, `drop table` yok.**

**Ama bu `pg_dump`'ın yerine geçmez.** `0044` çalıştıktan sonra
`select * from recla_schema_baseline_report();` çıktısı **kaydedilmeli** — canlının
gerçek durumunun tek kanıtı o olacak. Prod'a `pg_dump` erişimi yoksa yedek yol
(`analiz/09` O9): `information_schema` üzerinden okuma-only bir Edge ucu
(`/admin/schema-report`, service_role), ~30 satır.

**Ayrıca bu paket, canlıda ne olduğunu bilmediği için şunları YAPMADI:**
`messages.provider_id` ile `provider_message_id`'yi birleştirmedi (hangisinde veri
olduğu bilinmiyor), `messages.channel_type` ile `channel_id`'yi tekilleştirmedi,
`0012`'nin çift `(owner_id, place_id)` indeksini temizlemedi. Üçü de ayrı iş kalemi.

---

# K1 · İter tavanı 2, mimari 3 tur istiyor; son turda `send("done")` hiç çağrılmıyor

## Bulgunun doğrulanması (birincil kaynak, bu turda açıldı)

`[KANIT]` `index.ts:2736` — `for (let iter = 0; iter < 2; iter++) {`
`[KANIT]` `index.ts:3075-3086` — `tool_use` dalında `toolResultsBlocks.length > 0` ise
`messages.push(...)` yapılıp döngü **devam ediyor**; `break` yok, `send("done")` yok.
`[KANIT]` `index.ts:3103-3106` — `finally` yalnız `clearTimeout` + `send("close")` gönderiyor.
→ Son iter `stop_reason === "tool_use"` ile biterse kullanıcı `tool_result` olaylarını görür,
**asistan metnini hiç görmez.** Bugün nadir; iki zorunlu araç çağrısı gerektiren bir mimaride
**varsayılan yol** olur.

`[KANIT]` `index.ts:225` — Gemini isteğinde gönderilen tek şey mod:
```ts
body.toolConfig = { functionCallingConfig: { mode: opts.toolMode ?? "AUTO" } };
```
`allowedFunctionNames` dosyada **hiç geçmiyor** (grep sayısı: **0**).
`[KANIT]` `index.ts:2945` ve `:2956` — Anthropic tarafında da `tool_choice = { type: "any" }`,
isimle kısıtlama yok.

## SEÇİLEN YOL — (b) Yönlendirmeyi **koda** al; router araç olmaktan çıkar

`recla-patch/ts/engine-router.ts` — saf, bağımlılıksız, deterministik bir fonksiyon.
İstek başında çalışır, sonucu `system[2] = engineStateBlock(...)` olarak basılır.
Tur başına model çağrısı: **iter 0 = araç, iter 1 = cevap. Bitti.**

**Kritik tasarım kararı:** yönlendirme cümleden değil **DB DURUMUNDAN** çıkar.
Motorun hangi adımda olduğu zaten deterministik: kilitli teklif yoksa `offer`;
yasal kimlik eksikse `legal`; yol kararı yoksa `outreach.5.1_path_select`. Cümle ipucu
**yalnızca durum birden çok motora izin verdiğinde** devreye giriyor.

Ölçülen davranış (`ts/engine-router.smoke.mjs`, bu oturumda koşturuldu):

| Durum | Kullanıcı ne dedi | Router ne dedi |
|---|---|---|
| hukuk kapısı kapalı | "hemen mail atalım" | `legal / legal.2.2_identity` |
| hukuk ok, teklif yok | "hemen mail atalım" | `offer / offer.3.1_buyer` |
| kilitli teklif var, yol kararı yok | "mail atalım" | `outreach / 5.1_path_select` |
| yol `paused` | "mail" | `outreach / 5.1_path_blocked` |
| her şey hazır | "görüşme var" | `call / call.stage.1` |

İlk iki satır kararın özü: **kullanıcı sıra atlamak istese bile atlayamıyor** ve bu bir
prompt cümlesi değil, bir `if`.

## ELENEN YOL — (a) tavanı 3'e çıkar, router'ı araç olarak bırak

Üç sebeple elendi:

1. **Kapı olmuyor.** `toolMode:"ANY"` "bir fonksiyon çağır" der, "**şu** fonksiyonu çağır"
   demez `[KANIT]` `index.ts:225`. 23 aracın olduğu bir listede model `recla_search_leads`'i
   de çağırabilir. `analiz/08`'in kendi ölçütü: *"Bir kapının %97 çalışması, çalışmaması
   demektir"* (08:148). Kendi ölçütüne göre bu bir kapı değil.
2. **Tur başına maliyeti ~%50 artırır** ve bu artışın karşılığında elde edilen şey
   olasılıksal bir garanti.
3. **Sorunu bir seviye öteler.** Tavan 3 olsa ve iter 2 de `tool_use` dönse aynı sessiz
   kopma yaşanır. Tavan yükseltmek semptomu tedavi eder.

**Ara yol da elendi:** `allowedFunctionNames` eklemek (Gemini) + `tool_choice:{type:"tool",
name:"engine_route"}` (Anthropic). Teknik olarak doğru ve `analiz/09` Y4 bunu öneriyor.
Elendi çünkü **üç tur sorununu çözmüyor** — router hâlâ ayrı bir model turu tüketiyor.
Kodda yönlendirme hem Y4'ü hem K1'i tek hamlede kapatıyor.

## AMA: (a)'nın `done` garantisi **yine de gidiyor** — ayrı bir hata düzeltmesi olarak

Bu bir mimari tercih değil, **bugün canlıda sessiz kopma üreten bir bug** `[KANIT]`.
Mimari kararı beklemez. `recla-patch/ts/0001-k1-iter-cap-and-done-guarantee.patch`:

1. `send()` sarmalandı: `doneSent` / `errorSent` bayrakları, çift `done` engellendi.
2. `for (iter < 2)` → `const CHAT_ITER_CAP = 3;` **Not:** bu, (a)'yı seçmek değil.
   Kod yönlendirmesiyle beklenen yol hâlâ 2 iter; 3 sadece **baş boşluğu** (meşru ikinci
   araç çağrısı, ör. `skill_lookup`). Maliyet tavana göre değil **gerçekleşen iter
   sayısına** göre oluşur.
3. Döngü sonrası blok: tavan dolduysa / bütçe cap'i vurduysa / süre dolduysa kullanıcıya
   **metin + `done`** gönderiliyor. Eskiden hiçbir terminal olay gitmiyordu.
4. `finally` içinde son savunma hattı: `if (!doneSent && !errorSent) send("done", {stop_reason:"stream_end"})`.

**Yamanın uygulanabilirliği bu oturumda kanıtlandı:** temiz bir kopyada
`patch -p1 --dry-run` → `DRY-RUN OK`; gerçek uygulama sonrası çıktı referans dosyayla
`diff -q` ile **birebir aynı**.

## Etkilenen dosyalar

| Dosya | Ne oluyor |
|---|---|
| `supabase/functions/claude-proxy/index.ts` | 4 blok yaması (`ts/0001-k1-*.patch`) |
| `supabase/functions/claude-proxy/engine/router.ts` **(yeni)** | `ts/engine-router.ts` buraya konur |
| `supabase/functions/claude-proxy/prompts/anayasa.ts` | §2'deki *"HER SOHBET TURUNDA İLK ARACIN engine_route"* maddesi **silinir** — artık kod yapıyor |
| `analiz/08` §6.1 | `engine_route` **araç listesinden çıkar** → araç sayısı 23 → 22 (Y3'ü de bir miktar rahatlatır) |
| `sql/0046`, `sql/0048`, `sql/0049` | Router'ın okuduğu durum: `offers`, `send_allowed()`, `system_outreach_policy` |

---

# K2 · Fiyat tabanı: DB `CHECK` ile `deviation_record` birbirini imkânsız kılıyor

## Sorunun tam hâli

`[KANIT]` 08:508-509 — `offers` tablosunda sert kısıt: `price_tl >= operating_cost_tl * 3`.
`[KANIT]` 08:1012 — `deviation_record`: *"**Fiyat tabanı altına inmenin tek yolu.**"*
İkisi aynı anda doğru olamaz: DB kısıtı, sapma onaylansa bile satırın **yazılmasını** engeller.

`[KANIT]` `SKILL.md:127-128`:
> *"**Taban altına inilmez.** Karşılayamıyorlarsa sakince çekilirsin — tartışma, gerekçe, savunma yok."*

`[KANIT]` `SKILL.md:134-136`:
> *"Fiyatı düşürüyorsan bu bir motor sonucu değil, **operatör kararıdır** — yazılı hâle getir ve gerekçelendir."*

`[KANIT]` `references/01-teklif-motoru.md:794` (sayı envanteri):
> `| **× 3** | Operating cost → fiyat tabanı | FKndB1AL | **Eşik [KANIT]** |`

## SEÇİLEN YOL — İkisi de doğru, ama **aynı satırda değil**

Denetimin sorduğu soru — *"engellenmeli mi, kaydedilmeli mi?"* — yanlış ikilem kuruyor.
Doğru cevap: **fiyat engellenir, KARAR kaydedilir.** Yazılan şey fiyat değil, kararın kendisi.

Üç parça:

**1 · Taban mutlak, kaçış kolonu yok.** (`sql/0046` §1)
```sql
constraint offers_price_floor_hard
  check (price_tl is null or operating_cost_tl is null
         or price_tl >= operating_cost_tl * 3)
```
`floor_override_approval_id` gibi bir kolon **bilerek yok**. Onay ne olursa olsun taban altı
bir fiyat DB'ye yazılamaz.

**2 · Taban altı TALEBİ ve operatörün kararı kaydedilir.** (`sql/0046` §2-§3)
`price_decisions` tablosu, `kind='floor_refusal'`:
`attempted_tl` (talep edilen), `to_tl = null` (**yazılmadı**), `floor_at_decision_tl`
(o andaki taban), `reason` (boş olamaz), `decided_by`, `decided_at`.

Can alıcı nokta: `offer_set_price()` taban altı talepte **hata fırlatmaz**, `(ok=false,
outcome='floor_refusal')` döner. Hata fırlatsaydı işlem geri alınır ve **kayıt da silinirdi** —
"engelle ve kaydet" ancak böyle aynı anda mümkün.

**3 · `deviation_record`'un kapsamı VERİ ile kısıtlanır.** (`sql/0046` §4)
`deviation_rules` tablosu her kuralı `deviable` bayrağıyla tutuyor:
`offer.price.floor` → **`deviable = false`**.
`deviations` tablosu bileşik yabancı anahtarla bu bayrağa bağlı:
```sql
rule_deviable boolean not null default true check (rule_deviable),
constraint deviations_rule_must_be_deviable
  foreign key (rule_id, rule_deviable) references deviation_rules (rule_id, deviable)
```
→ `deviable=false` olan bir kurala sapma kaydı **yazılamaz**. Bu bildirimseldir; tetikleyici
değil, `if` değil, prompt değil. **Atlanamaz.**

Aynı korumaya alınan diğer mutlak kurallar: `offer.mechanism.three_steps`,
`offer.fifteen_sec.gate`, `legal.tr.recipient_test`, `outreach.variable_y.verified`.
Sapılabilir olanlar: `offer.price.lower_above_floor` (taban ÜSTÜ indirim — skill'in
"operatör kararı" cümlesinin gerçek adresi), `outreach.cadence.days`, `outreach.touch.caps`.

## ELENEN YOL — "Esnek okuma": `CHECK`'i kaldır, `floor_override_approval_id` koy

`analiz/09` bunu ikinci seçenek olarak sunuyor. Elendi:

- `SKILL.md:127-128` mutlak bir cümle: *"tartışma, gerekçe, savunma yok."* Override kolonu
  tam olarak bir gerekçe mekanizmasıdır — kuralın metnini tersine çevirir.
- `analiz/08`'in en çok övündüğü şey *"kapı ikna edilemez"*. En sert kapıya bir ikna kanalı
  açmak, tasarımın kendi iddiasını çürütür.
- Ticari olarak da yanlış yön: taban altı satış zarar değil, **teklifin yanlış olduğunun
  sinyali**. Kaydedilmesi gereken şey indirim değil, **çekilme kararı**.

## ELENEN YOL 2 — "Kaydı `events`'e yaz, şemayı değiştirme"

Yetersiz: `events` bugün **boş bir kabuk** `[KANIT]` (`grep -rn 'from("events")' index.ts`
→ **0 sonuç**). Yapısı olmayan bir jsonb'ye yazılan karar, aranabilir ve kısıtlanabilir
değildir; "yazılı hâle getir" şartını harfiyen karşılar, ruhen karşılamaz.

## Yan karar — O2 (kapı sayıları veride mi şemada mı)

`× 3` çarpanı **hem** DB CHECK'inde **hem** `gate_params`'ta duruyor, ama
`gate_params.tunable = false` ve `assert_gate_params_match_schema()` fonksiyonu ikisinin
ayrışmasını yakalıyor. Gerekçe: `× 3` skill'in **eşik** olarak işaretlediği bir sayıdır
`[KANIT]` `references/01-teklif-motoru.md:794`, ayarlanabilir bir parametre değil.
Ayarlanabilir olanlar (cadence günleri, dokunuş tavanları) DB kısıtına **hiç girmedi**.

## Etkilenen dosyalar

`sql/0046_engine_state.sql` (offers, price_decisions, deviation_rules/deviations,
`offer_set_price()`, `offers_price_guard`) · `sql/0045` (`gate_params.offer.price.floor_multiplier`,
`tunable=false`) · `analiz/08` §6.7 `deviation_record` açıklaması · 08 §8 (08:1217-1225) ·
08 T3 kabul testi (08:1573 — beklenti `overridden` değil `floor_refusal` olmalı).

---

# K3 · Variable Y kapısı amiral nişi sıfıra indiriyor

## Sorunun tam hâli — üç kaynak, tek sonuç

`[KANIT]` `index.html:6418` — amiral preset: `{ id: 'tavukcu-web', … filters: { no_website: true } }`
`[KANIT]` `index.ts:1714` — `if (!website) score += 25;` → sitesi olmayana **+25 bonus**
`[KANIT]` `references/03-outreach-motoru-yazili.md:305-318` (ALAN ALAN GEÇERLİLİK TABLOSU) —
Variable Y'nin **beş alanının da** kaynağı site:

| Alan | "Nereden bulunur" sütunu |
|---|---|
| `website` | Tarayıcı URL çubuğu, footer linkleri |
| `page` `<SAYFA>` | **Site navigasyonu** + aksiyonun gerçekleştiği tam adım |
| `website problem` `<ACI>` | **Siteyi alıcı gibi tara**, choke point ara |
| `recognizable reason` | Soğuk **ziyaretçilerin online davranışı** |
| `consequence mechanics` | friction → hesitation → exit zinciri |

→ Sitesi olmayan lead için yazılı yolda Variable Y **fiziken inşa edilemez**.
`variable_y_source_url` zorunluluğu bu nişte **her lead'i** eler → batch boş → ürün hiç
mesaj göndermez. Kullanıcı için bu "kapı çalıştı" gibi değil, **"robot bozuldu"** gibi görünür.

## Üçüncü yolun değerlendirmesi (görev bunu açıkça istedi)

Soru: Maps verisinden doğrulanabilir gözlem türetilebilir mi — yorum metni, fotoğraf tarihi,
çalışma saati tutarsızlığı?

Skill'in kendi testleri bu soruyu yanıtlıyor `[KANIT]` `references/03:296` (F/friction seçimi):
> **3 test:** (a) **Visible fast** — 10 saniyenin altında görünür. (b) **Logical** — tek
> sayfada/adımda yaşar. (c) **Decision tied** — sonraki adımı alma isteğini/kabiliyetini etkiler.

ve `[KANIT]` `references/03:313` (Geç/Kal testi):
> *"Sahibi **sana katılmak zorunda kalmadan 10 saniyede** doğrulayabiliyor mu? Evet → geçer.
> Tartışması gerekiyorsa → kalır."*

**Değerlendirme:** Bazı Maps gözlemleri bu testleri **geçiyor**, bazıları geçmiyor.

| Gözlem | Testler | Karar |
|---|---|---|
| Çalışma saati **yok** | 10 sn'de görünür ✓ · tek yerde ✓ · "açık mı" bilmeden aranmaz ✓ | **GEÇER** |
| Saat profilde ≠ tabelada | ✓ ✓ ✓ (çelişki olgudur) | **GEÇER** |
| Olumsuz yoruma **cevap yok** | ✓ ✓ ✓ ("cevap yok" olgu, "yorumlar kötü" görüş) | **GEÇER** |
| Son fotoğraf 3 yıl önce | ✓ ✓ ✓ (**tarih** olgudur) | **GEÇER** |
| Randevu/sipariş düğmesi yok | ✓ ✓ ✓ (F3: paraya en yakın choke point) | **GEÇER** |
| "Fotoğrafları kötü / profil özensiz" | ✗ görüş, tartışma gerektirir | **KALIR** |

`[KANIT]` `references/03:328` (F5) ve `:213` (T11) ise ters yönde bir uyarı veriyor:
> *"Bir nişte **sürekli** geçerli friction bulamıyorsan **liste yanlıştır**."*
> *"Gerçek trafiği ve gerçek müşteri yolculuğu olan işletmeler gerekir."*

Yani üçüncü yol **var ama koşullu**: gözlem türü kapalı bir listeden gelmeli ve olgu olmalı,
görüş olmamalı. Skill bu şeridi **adıyla tanımıyor** → `[HIPOTEZ]` etiketiyle taşınmalı ve
operatör onayı gerektirmeli.

## SEÇİLEN YOL — Yol seçimi VERİYE, kapı KODA. Varsayılan: **açıkça durdur.**

`sql/0049_outreach_path_policy.sql`:

**1 · `system_outreach_policy`** — sistem başına yol kararı: `written | calls | irl | paused`.
`filters.no_website=true` taşıyan her sistem otomatik **`paused`** tohumlanıyor
(özyinelemeli JSONPath ile `owners.meta.recla_systems` taranarak).
`paused` = sessiz eleme değil, **görünür durdurma**: router `outreach.5.1_path_blocked`
döndürüyor ve kullanıcıya sebebi + iki çıkışı gösteriyor.

**2 · Çıkış 1 — `calls`, hukuk beklemesine bağlı.**
`[KANIT]` `references/03:70` Pathway Selector S1→S2 ve Türkiye uyarlaması:
*"S1'in cevabı çoğu yerel işletmede 'hayır' (sadece `info@` var), S2 ise genelde 'evet'
(esnaf telefona çıkar). Bu durumda ders **Calls First** diyor."*
**AMA** `[KANIT]` `SKILL.md:87-89`:
> *"**Telefonla ticari arama** 6563 kapsamında `[ARAŞTIRILMADI]` — incelenmeden arama
> eskalasyonu başlatma."*

Skill'in kendisi telefon yolunu beklemeye almış. Bu yüzden `calls` seçimi
`owner_compliance.calls_legal_reviewed_at` dolu değilse **tetikleyici tarafından reddediliyor**.
`analiz/06`'nın "yazılı yoldan telefona geç" tavsiyesi **olduğu gibi alınamaz** — skill'in
kendi `[ARAŞTIRILMADI]` işareti onu koşullu kılıyor. Denetim bunu görmemiş.

**3 · Çıkış 2 — `gbp` şeridi (üçüncü yol), kapalı listeyle.**
`variable_y_kinds` tablosu: `lane='gbp'` için **beş** izinli gözlem türü (yukarıdaki
tablodan geçenler), her biri `requires_source_host='google.com'`, `evidence_label`
(operatöre ne gösterileceği) ve `skill_source` alanıyla. Serbest metin gözlem **kabul
edilmiyor** — `leads.variable_y_kind` bileşik FK ile bu listeye bağlı.
Ayrıca `sop_gbp_needs_owner_decision` kısıtı: bu şerit `decided_actor='owner'` **ve**
bir `approval_id` olmadan seçilemiyor. `[HIPOTEZ]` uyarlaması olduğu şemaya yazılı.

## ELENEN YOL 1 — `no_website` preset'ini sil

`analiz/09` K3'ün üçüncü önerisi. Elendi:
- Ürünün **amiral hunisini** karşılıksız kapatır. `[KANIT]` `index.ts:1714` skorlama motoru
  o nişe göre ayarlı (+25 bonus); preset silinse skorlama hâlâ o lead'leri en üste taşır.
- Sorunu çözmez, **taşır**: kullanıcı aynı segmenti elle yazınca aynı boşluğa düşer.
- Ticari bir karardır ve **operatöre sorulmadan** verilemez. `sql/0049` bunu bir
  `paused` satırı + görünür sebep hâline getirerek kararı operatöre iade ediyor.

## ELENEN YOL 2 — Variable Y zorunluluğunu bu nişte gevşet

Elendi: `[KANIT]` `SKILL.md:201` *"Variable Y doğrulanmamışsa o lead atlanır. **Uydurma
gözlem = güven kaybı.**"* ve `[KANIT]` `references/03:327` (F4): *"Gerçek bir friction
bulamıyorsan **zorlama**… Zayıf friction'ları zorlamaya devam edersen **kendine spam
yazmayı öğretirsin.**"*
Bugün Recla tam olarak bunu yapıyor `[KANIT:ikincil]` (`analiz/06` §3.2): `emailDraftSystem`
*"bu ham verilerden bir tanesini paragraf 1'in açılış cümlesine **mutlaka koy**"* diyor —
motorun "kalırsa kullanma" kapısının tersi. Gevşetme, mevcut hatayı kurumsallaştırır.

## Etkilenen dosyalar

`sql/0049_outreach_path_policy.sql` (yeni) · `sql/0046` (`leads.variable_y_lane/kind/observed_at`) ·
`sql/0047` (`owner_compliance.calls_legal_reviewed_at`) · `ts/engine-router.ts`
(`5.1_path_select` / `5.1_path_blocked` adımları) · `index.html` `nichePresets`
(preset'ler kalıyor ama `paused` uyarısı gösterilecek — frontend işi) ·
`analiz/08` §11 Dilim 3 (Variable Y kapısıyla **aynı** dilime yol politikası girmeli).

---

# K4 · Yeni tabloların 7'sinde RLS yok

## Mevcut desen — `0001_init.sql`den kopyalandı, uydurulmadı

`[KANIT]` `0001_init.sql:186-193` — sekiz tabloda `alter table … enable row level security;`
`[KANIT]` `0001_init.sql:196-198` — yardımcı fonksiyon:
```sql
create or replace function current_owner_id() returns uuid language sql stable as $$
  select id from owners where auth_user_id = auth.uid() limit 1
$$;
```
`[KANIT]` `0001_init.sql:209-232` — iki politika şekli:
`for all using (owner_id = current_owner_id()) with check (…)` (yazma da serbest) ve
`for select using (owner_id = current_owner_id())` (yalnız okuma, `events`).
`[KANIT]` `0024:97-116` — ikinci desen: `enable` + `drop policy if exists` + `create policy` +
`grant insert, update, delete on … to service_role;`

Bu paket ikisini **birleştiriyor** ve bir eksiği kapatıyor.

## K4.1 · `analiz/08`'in kaçırdığı hata: RLS tek başına yetmez

`[KANIT]` 08:760-763 `approvals` bloğu:
```sql
alter table approvals enable row level security;
create policy approvals_owner_select on approvals for select using (owner_id = current_owner_id());
```
ve aynı spec'te `revoke all on <t> from anon, authenticated;` önerisi (08:190).

**İkisi birlikte yazılırsa politika ÖLÜDÜR.** PostgreSQL'de RLS, `GRANT`'in **üstüne**
uygulanır: `GRANT` yoksa politikanın izin vermesinin bir anlamı yok. Supabase varsayılan
privilege'ları yeni tablolara `anon`/`authenticated` grant'ı verdiği için sıra şu olmalı:

```sql
alter table X enable row level security;      -- 1. RLS aç
revoke all on X from anon, authenticated;     -- 2. varsayılan grant'ı geri al
grant select on X to authenticated;           -- 3. SADECE gereken yetkiyi geri ver
create policy X_owner_select on X             -- 4. sonra politika anlamlı olur
  for select using (owner_id = current_owner_id());
grant select, insert, update, delete on X to service_role;
```

Bu paketteki **her** tablo bu dört adımı sırayla uyguluyor.

## K4.2 · Yedi tablonun (ve fazlasının) sınıflandırması

| Tablo | Dosya | Kiracı okur? | Kiracı yazar? | Gerekçe |
|---|---|---|---|---|
| `offers` | 0046 | ✅ SELECT | ❌ | Teklif ekranı gösterecek; yazma motorun (kapı kod tarafında) |
| `price_decisions` | 0046 | ✅ SELECT | ❌ | Fiyat geçmişi kullanıcıya görünmeli; yazma yalnız `offer_set_price()` |
| `deviations` | 0046 | ✅ SELECT | ❌ | "Hangi kuraldan saptım" görünür olmalı |
| `calls`, `call_interrupts` | 0046 | ✅ SELECT | ❌ | Görüşme notları kiracının kendi verisi |
| `engine_runs` | 0046 | ❌ | ❌ | Motorun iç defteri; `input jsonb` prompt/kural metni taşıyabilir |
| `deviation_rules` | 0046 | ❌ | ❌ | Global kural sicili, `owner_id` yok |
| `owner_compliance` | 0047 | ✅ SELECT | ❌ | Eksikleri ekranda göstermek için okur; **yazamaz** (K4.3) |
| `iys_consents` | 0047 | ❌ | ❌ | **KVKK kapsamı** — e-posta/telefon + ret durumu. Sayı gerekiyorsa Edge toplar |
| `iys_queue` | 0047 | ❌ | ❌ | Aynı adresler |
| `segment_policy` | 0047 | ❌ | ❌ | Global politika, `owner_id` yok; dikey stratejisini sızdırır |
| `platform_flags` | 0048 | ❌ | ❌ | Platform çapında durdurma anahtarı |
| `approvals` | 0048 | ✅ SELECT | ❌ | Onay kuyruğu listelenecek; **karar Edge'den** (`content_hash` doğrulaması orada) |
| `system_outreach_policy` | 0049 | ✅ SELECT | ❌ | "Bu niş neden durdu" gösterilecek |
| `variable_y_kinds` | 0049 | ❌ | ❌ | Global kural tablosu |
| `skill_versions`, `skill_chunks` | 0045 | ❌ | ❌ | Skill metni kiracıya hiç açılmaz |
| `gate_params`, `gate_params_rejected` | 0045 | ❌ | ❌ | Kapı parametreleri |

**Ek olarak kapatılanlar (denetimin listesinde yoktu, `analiz/04`'ten geldi):**

| Ne | Bulgu | Nerede |
|---|---|---|
| `email_suppressions` RLS'i **kapalıydı** | B-1 🔴 `[KANIT]` `0024:99` yorumu | `0047` §6 |
| `is_email_suppressed()` / `generate_outbound_alias()` PostgREST RPC olarak **açıktı** | B-10 🟡 (adres sorgulama oracle'ı) | `0047` §6 |
| `daily_counters` view'i `security_invoker` **değildi** → RLS baypası | B-5 🟠 | `0048` §7 |
| `events`'e kiracı INSERT yapabiliyordu | — (bu turda fark edildi) | `0048` §8 |

## K4.3 · "`owners.meta` yasal alanlar" — istenen yapılmadı, gerekçesi

Görev "`owners.meta` yasal alanlar" dedi. **Yapılmadı** ve bu bilinçli bir sapmadır:

`[KANIT]` `index.html:6500`, `:6521`, `:6612`:
```js
const { error } = await sb.from('owners').update({ meta: newMeta }).eq('id', owner.id);
```
Kiracı, tarayıcıdan **anon key ile** kendi `owners.meta`'sını yazıyor.
`[KANIT]` `0001_init.sql:203-204` — `owners_self_update` politikası **kolon kısıtı içermiyor**
(`analiz/04` B-9 aynı şeyi `plan`/`stripe_status` için de bulmuş).

→ MERSİS / vergi no / ticaret unvanı `owners.meta`'ya konursa **kiracı kendi yasal
kimliğini uydurabilir.** Ticari İletişim Yönetmeliği m.8/2 bu bilgilerin her iletide
**doğru** görünmesini şart koşuyor; uydurulabilir bir alan bu şartı karşılamaz.

**Yerine:** `owner_compliance` tablosu (`sql/0047` §1) — kiracı **okur**, yazma yalnız
`service_role`. `leads.unsub_token` ise istendiği gibi temel çizgide (`sql/0044` §4b).

## Etkilenen dosyalar

`sql/0045` §4 · `sql/0046` §10 · `sql/0047` §5-§6 · `sql/0048` §8 · `sql/0049` §6 ·
`analiz/08` §14.3 (*"analiz/04 B-1'deki hata tekrarlanmıyor"* iddiası **düzeltilmeli** —
07 tabloda tekrarlanıyordu) · 08 T16 kabul testi (yedi tabloyu da kapsayacak şekilde
genişletilmeli; `sql/UYGULAMA-SIRASI.md` §5'te 20 tablolu sorgu var).

---

# K5 · "60 kelime" eşiği uydurma

## Aranan yer ve bulunan şey

Görev şunu sordu: *"Skill'de böyle bir sayı var mı?
`/home/claude/skill-paket/ai-automation-core/references/03-*.md` içinde ara."*

**Arandı. Yok.** Ne `03-outreach-motoru-yazili.md`'de, ne `SKILL.md`'de, ne
`01-teklif-motoru.md`'de.

`[KANIT]` `SKILL.md:143-152` (§3.8 15 SANİYE KAPISI) — tam metin:
> *"Teklifi **ayakta, notsuz, konuşma ortasında, doldurma kelimesiz**, yalnızca 4 bileşenle
> söyle: **sonuç / mekanizma / fark / sonraki adım**. *(Fiyat ve kanıt yok.)* Hissin **nötr
> ve kayıtsız** olmalı."*
→ **Hiçbir kelime sayısı yok.**

`[KANIT]` `references/01-teklif-motoru.md:706`:
> `☐ **Süre ≤ 15 saniye** [KANIT] — dersin verdiği **TEK süre eşiği.**`

`[KANIT]` `references/01-teklif-motoru.md:800-802` (sayı envanteri tablosu — dersin verdiği
**bütün** sayıların dökümü):
> `| **15 saniye** | Sıkıştırma testi süresi | X6bW5BcZ | **Eşik [KANIT]** |`
> `| 4 | 15 saniyelik versiyonun bileşeni | X6bW5BcZ | Kapalı liste [KANIT] |`
> `| 4 | Teslim koşulu (ayakta/notsuz/konuşma içinde/doldurmasız) | X6bW5BcZ | Kapalı liste [KANIT] |`

Aynı tabloda **kelime sayısı diye bir satır yok.** Yani 60 sayısı yalnızca kaynaksız değil,
kaynağın kendisi tarafından **yokluğu belgelenmiş** bir sayı.

`[KANIT]` `SKILL.md:305`: *"**Hiçbir eşik uydurulmaz.** Kurs sayı vermiyorsa 'kurs sayı vermiyor' yazılır."*

## SEÇİLEN YOL — Sayı silinir; yerine skill'in **iki gerçek kuralı** gelir

**1 · 15 saniye kapısı → 6 maddelik denetim çizelgesi** (`sql/0046` §1, `offers.fs_*`)
`[KANIT]` `references/01-teklif-motoru.md:717-735` (TAM DENETİM ÇİZELGESİ) birebir kolona çevrildi:

| Bölüm | Kolonlar |
|---|---|
| A. YAPI | `fs_has_outcome`, `fs_has_mechanism`, `fs_has_difference`, `fs_has_next_step`, `fs_order_ok` |
| B. İÇERİK | `fs_no_steps`, `fs_no_tool_names`, `fs_no_proof`, `fs_no_price` |
| C. TESLİM | `fs_standing`, `fs_no_notes`, `fs_mid_conversation`, `fs_no_filler` |
| D. DUYGU | `fs_neutral` |
| E. SÜRE | `fs_seconds` ≤ **15** ← dersin verdiği tek eşik |
| F. DAVET | `fs_pressure_free_invite` |

`offers_fifteen_sec_complete` kısıtı: `fifteen_sec_passed_at` ancak **hepsi** true ve
`fs_seconds <= 15` ise atılabiliyor. `fifteen_sec_attested_by` operatör damgası — 15 saniye
**insan ölçümüdür**, model ölçemez.

**2 · Takip uzunluğu → GÖRELİ kural** (`sql/0046` §9)
`[KANIT]` `SKILL.md:203-204` (§5.4 Uzunluk kuralı):
> *"**Her takip bir öncekinden kısa.** Saha ölçümü: 83 → 69 → 44 → 15 kelime."*
`[KANIT]` `references/03-outreach-motoru-yazili.md:648` aynı kuralın tablo hâli:
> `| Uzunluk | Baz | **#1'den kısa** | **#2'den kısa** | **Dizinin en kısası** |`

```sql
outreach_followup_length_ok(p_lead_id uuid, p_word_count int) returns boolean
-- son giden mesajın word_count'undan KÜÇÜK mü? İlk temasta kısıt yok.
```
83/69/44/15 `gate_params`'a **`field_measurement_example`** adıyla ve
*"⚠️ ÖRNEK, EŞİK DEĞİL"* notuyla girdi — kapı olarak kullanılamaz.

**3 · Uydurma sayının geri gelmesini engelleyen sicil** (`sql/0045` §3)
`gate_params` tablosunda her satır `source` taşımak zorunda (`gate_params_source_required`),
`source_kind='design'` olan gerekçe taşımak zorunda
(`gate_params_design_needs_justification`), ve `gate_params_rejected` tablosundaki
anahtarlar **hiç kabul edilmiyor** (tetikleyici). Reddedilenler:

| Anahtar | Sebep |
|---|---|
| `offer.fifteen_sec.max_words` | K5 — skill kelime eşiği vermiyor |
| `offer.fifteen_sec.min_words` | aynı |
| `legal.tr.iys_check_max_age_days` | O5 — `7` kaynaksız; skill'in verdiği 3 iş günü ret **İŞLEME** süresidir, ret **KONTROLÜ tazeliği** değil |

Bu, `analiz/09` K5'in *"her sayı için `source` alanı zorunlu yapılmalı"* önerisinin
CI'dan **veritabanına** taşınmış hâli — CI atlanabilir, `CHECK` atlanamaz.

## Aynı desendeki iki küçük ihlal daha (O5) — birlikte düzeltildi

| Ne | Kanıt | Düzeltme |
|---|---|---|
| `pain_cost_type`'a eklenen `reputation` | `[KANIT]` `SKILL.md:113` *"para / zaman / risk"* — üç değer | `sql/0046` §0: enum **üç** değerle yaratıldı |
| `corporate_local_parts`'a eklenen `destek`, `satis` | `[KANIT]` `SKILL.md:85-86` *"(`info@`, `bilgi@`, `iletisim@`)"* | `sql/0045` §3b: liste **üç** elemanla tohumlandı |

## ELENEN YOL — "60'ı bırak ama `source: tasarim` etiketle"

Elendi: eşik **doldurma kelimesi** ve **4 bileşen** kontrolleriyle zaten karşılanıyor;
kelime sayısı ek bir şey ölçmüyor, sadece yanlış olanı reddediyor. Kısa ama doldurma
kelimeli bir teklif 60'ın altında kalır ve kapıdan geçer — yani eşik **yanlış şeyi**
ölçüyor. Ölçülmesi gereken **süre** ve o zaten var.

## Etkilenen dosyalar

`sql/0045` (`gate_params`, `gate_params_rejected`) · `sql/0046` (`offers.fs_*`,
`outreach_followup_length_ok()`) · `analiz/08` §6.2 kabul kriterleri tablosu satır 3.8
(08:884) · 08 §5.3 SQL `fifteen_sec_word_count` kolonu (08:518) **silinir** ·
08 `gate-contract.json` (08:1375) `offer.fifteen_sec.max_words` **silinir**.

---

## Bu turda ortaya çıkan, denetimde OLMAYAN bulgular

| # | Bulgu | Kanıt | Nerede ele alındı |
|---|---|---|---|
| 1 | **Kill switch bugün YOK.** `owners.robot_active` yalnız `0001_init.sql:20`'de var; `index.ts`, `index.html` ve n8n JSON'larında **hiç okunmuyor** | `grep -rn "robot_active" --include=*.ts --include=*.sql --include=*.json .` → tek sonuç `0001:20`; `grep -c robot_active index.html` → **0** | `sql/0048` §4 `send_allowed()` onu ilk kez okuyor. `analiz/08` Dilim 0 madde 1 *"kill switch var, bağla"* değil **"kill switch yok, yaz"** olarak düzeltilmeli |
| 2 | **`analiz/08`'in `approvals` RLS bloğu ölü politika üretiyordu** — `revoke all` + `for select` politikası, `GRANT` olmadan çalışmaz | 08:760-763 + 08:190 | Bu paketteki dört adımlı desen (K4.1) |
| 3 | **`events`'e yazan tek bir kod yolu yok** — denetim günlüğü boş kabuk | `grep -n 'from("events")' index.ts` → **0 sonuç** | `sql/0048` §2 `log_event()` tek yazıcı + append-only tetikleyici |
| 4 | **`unsub` kelimesi `index.ts`'te hiç geçmiyor** — ret akışı Edge tarafında yok | `grep -n "unsub" index.ts` → 0 sonuç | `sql/0044` §4b kolon + `sql/0047` §4 `ensure_unsub_token()` |
| 5 | **`awaiting_approval`'ı `message_status` enum'una eklemek yanlış olurdu** — o bir `batch_status` değeri, `cron-followup.json:82` yanlış yazıyor. Enum değeri eklemek **geri alınamaz** | `analiz/04` §6.2 | `sql/0044` §1: dört değer eklendi, beşincisi gerekçeli reddedildi |

---

## Bu paketin YAPMADIKLARI — `[ARASTIRILMADI]` / kapsam dışı

- **Canlı veritabanı hiç görülmedi.** Gerçek RLS, gerçek `GRANT`'lar, 0027–0041'in prod
  durumu. K4'ün "anon okuyabilir" kısmı hâlâ `[HIPOTEZ]`.
- **Hiçbir SQL koşturulmadı.** Sunucu yok, parser kurulamadı (ağ yok). Yapılan tek
  doğrulama yapısal (`$$` dengesi, parantez, ifade sayımı).
- **`analiz/09`'un Y1–Y8 ve O1–O13 bulgularının çoğu bu pakette YOK.** Yalnız şemaya
  dokunanlar çözüldü: O1 (idempotent tip + ifade indeksi), O2 (kapı sayılarının sınıflandırması),
  O3 (13 aşama → `call_interrupts`), O5 (kaynaksız üç ekleme), O7 (segment eşleştirme
  normalizasyonu), Y6 (`checks_run`/`checks_skipped`).
  **Çözülmeyenler:** Y1 (fiyat tarifesi `chatModel`'a göre seçilmeli), Y2, Y3 (araç sayısı
  19 vs 23), Y5 (maliyet paydası), Y7 (`nichePresets` temizliği — `segment_policy`'de
  `warn` olarak işaretlendi ama silinmedi; **ticari karar operatörün**), Y8 (anayasa
  etiketlemesi), O4 (mevcut `followup-scan` cron'u ile çakışma — `platform_flags`'te
  `outreach_engine_enabled=false` ile geçici olarak dizginlendi, gerçek devir ayrı iş),
  O6, O8, O9, O10, O11, O12, O13.
- **Avukat mütalaası alınmadı.** `owner_compliance.calls_legal_reviewed_at` alanı bunun
  için var; içeriğini bu paket dolduramaz.
- **Frontend hiç değişmedi.** `paused` sistemlerin ekranda nasıl görüneceği, `/teklif`
  ekranındaki 6 maddelik çizelge, onay kuyruğu — hepsi ayrı iş.
- **`channels.credentials` ve `owners.meta.api_keys` düz metin sorunu** (`analiz/04` B-7)
  bu pakette **çözülmedi**. Ayrı ve öncelikli bir iş kalemi.

---

## Dosya listesi

```
/home/claude/recla-patch/
├── 00-KARAR-DUZELTME.md                          ← bu dosya
├── sql/
│   ├── UYGULAMA-SIRASI.md                        ← sıra · bağımlılık · geri alma · kabul kontrolü
│   ├── 0044_schema_baseline.sql                  ← drift kapatma · enum · unsub_token
│   ├── 0045_skill_registry.sql                   ← skill_versions/chunks · gate_params (K5)
│   ├── 0046_engine_state.sql                     ← offers · price_decisions (K2) · deviations (K2)
│   │                                                engine_runs · calls · leads/messages (K5)
│   ├── 0047_compliance_tr.sql                    ← owner_compliance (K4.3) · İYS · segment (O7)
│   ├── 0048_audit_killswitch.sql                 ← events append-only · platform_flags
│   │                                                send_allowed() (Y6) · approvals · TOCTOU
│   └── 0049_outreach_path_policy.sql             ← K3: yol politikası · variable_y_kinds
└── ts/
    ├── 0001-k1-iter-cap-and-done-guarantee.patch ← K1 hata düzeltmesi (uygulanabilirliği kanıtlandı)
    ├── engine-router.ts                          ← K1 mimari: yönlendirme kodda
    └── engine-router.smoke.mjs                   ← 9 senaryo, bu oturumda koşturuldu
```
