# 90 — KOD DENETİMİ: `recla-patch/` çalışır mı?

**Tarih:** 2026-08-01 · **Kapsam:** `recla-patch/` altındaki 8 SQL + 8 n8n JSON + 5 TS +
2 JS + 5 patch dosyası, artı `00-KARAR-DUZELTME.md`
**Amaç:** iyileştirmek değil, **çalışmayacağını kanıtlamak.**
**Etiket sözlüğü:** `[KANIT]` = koşturdum / satırıyla gördüm · `[HIPOTEZ]` = çıkarım ·
`[ARASTIRILMADI]` = bakmadım.
**Sır politikası:** bu dosyada hiçbir anahtar/token **değeri** yok. Yalnız değişken adları:
`SUPABASE_DB_URL`, `RECLA_WEBHOOK_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`, `RESEND_API_KEY`,
`ANTHROPIC_API_KEY`, `CRON_SECRET`.

---

## ## ÖNCE BİR DÜZELTME: "ne DB var ne ağ" İDDİASI YANLIŞTI

`00-KARAR-DUZELTME.md`, `sql/UYGULAMA-SIRASI.md` ve altı SQL dosyasının başlığı aynı cümleyi
tekrarlıyor:

> "`psql` istemcisi var, `postgres`/`initdb` **yok**" → SQL koşturulamadı.

`[KANIT]` Bu yanlış:

```
$ ls /usr/lib/postgresql/16/bin/ | grep -E '^(initdb|postgres|pg_ctl)$'
initdb
pg_ctl
postgres
```

Sunucu bu ortamda **vardı** ve `PATH`'te olmadığı için görülmemiş. Sonuç: paketin
"KOŞTURULAMADI" diye işaretlediği SQL testlerinin **tamamı koşturulabilirdi**, ve
koşturulsaydı aşağıdaki K-1, K-2, K-5 blocker'ları yazıldıkları gün yakalanırdı.
Bu, tek başına bir bulgudur: **bir aracın yokluğu varsayıldı, doğrulanmadı.**

---

## ## NE TEST EDİLDİ — NE EDİLMEDİ

### ✅ Bu denetimde GERÇEKTEN koşturuldu

Yeniden üretmek için (tam komut zinciri):

```bash
# 1) Boş bir PostgreSQL 16
mkdir -p /tmp/pgd /tmp/pgrun && chown -R postgres:postgres /tmp/pgd /tmp/pgrun && chmod 700 /tmp/pgd
su -s /bin/bash postgres -c "/usr/lib/postgresql/16/bin/initdb -D /tmp/pgd -U postgres --auth=trust"
su -s /bin/bash postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pgd -l /tmp/pglog \
   -o '-p 55432 -k /tmp/pgrun' -w start"
export PGH="-h /tmp/pgrun -p 55432 -U postgres"

# 2) Supabase kabuğu (roller + auth şeması + varsayılan privilege'lar)
psql $PGH -c "create database recla;"
psql $PGH -d recla -f /tmp/shim.sql     # içeriği bu dosyanın §6'sında

# 3) Repo tabanı, sonra yama paketi
cd /home/claude/recla/supabase/migrations && for f in $(ls *.sql|sort); do psql $PGH -d recla -f $f; done
cd /home/claude/recla-patch && for f in sql/0044*.sql sql/0045*.sql sql/0046*.sql sql/0047*.sql \
     sql/0048*.sql sql/0049*.sql n8n/0050*.sql sql/0051*.sql; do
  psql $PGH -d recla -v ON_ERROR_STOP=1 -f $f || echo "DUSTU: $f"; done
```

| # | Ne | Sonuç |
|---|---|---|
| 1 | 8 migration'ın **gerçek uygulanması** (PG 16.13) | **1 dosya düştü** → K-5 |
| 2 | İkinci geçiş (idempotentlik) | ✅ 8/8 hatasız |
| 3 | Hepsi **tek transaction** içinde (`supabase db push` senaryosu) | ✅ hatasız — `ALTER TYPE ADD VALUE` sorun çıkarmadı |
| 4 | Belgelerdeki kabul testleri (T1–T25) | **4'ü yanlış çıktı** → K-1, K-2, Y-6, Y-3 |
| 5 | `tsc --noEmit --strict` · 5 TS dosyası | ✅ 0 hata |
| 6 | 5 smoke betiği | ✅ 76/76 · 24/24 · 12/12 · 9/9 · 4/4 |
| 7 | 8 n8n JSON: parse + düğüm id tekilliği + bağlantı tutarlılığı | ✅ hepsi geçerli |
| 8 | 5 patch dosyası `patch -p1 --dry-run` | ✅ tek tek temiz · **sıralı uygulamada çakışma** → O-6 |
| 9 | RLS izolasyonu — `set role authenticated` ile gerçek yazma denemeleri | **4 yazma geçti** → K-4 |

### ⬜ TEST EDİLMEDİ — nasıl doğrulanır

Ağ yok; aşağıdakiler **hiç** koşturulmadı. Canlıya almadan önce zorunlu:

| Ne | Komut | Beklenen |
|---|---|---|
| n8n çalışma zamanı (IF düğümü boolean karşılaştırması, `$env` erişimi, `queryReplacement`) | n8n UI → Import → Execute Workflow | O-1 doğrulanır/çürütülür |
| `deno check supabase/functions/claude-proxy/index.ts` | yamalı dosya üzerinde | 0 hata (tsc ≠ Deno) |
| Resend API sözleşmesi | staging anahtarı ile 1 mail | 200 + `id` |
| Gerçek Supabase `search_path` | `show search_path;` prod bağlantısında | K-5'in canlıda tetiklenip tetiklenmeyeceği |
| İYS / mevzuat yorumu | hukukçu | bu denetimin kapsamı dışında `[ARASTIRILMADI]` |

---

# 1 · KRİTİK — canlıda kırılır

## K-1 · `send_allowed()` HER ÇAĞRIDA PATLIYOR → mail ve WhatsApp gönderimi tümüyle ölü

**Ciddiyet:** BLOCKER · **Dosya:** `sql/0048_audit_killswitch.sql:212` (ve 220, 226, 232, 241×2,
246, 253, 259, 266, 278–284 — toplam 13 satır)

```sql
declare v_run text[] := '{}';
...
v_run := v_run || 'platform_flag';      -- ← satır 212
```

**Neden:** plpgsql'de `'platform_flag'` *unknown* tipindedir. `anyarray || anyarray` operatörü
`anyarray || anyelement`'ten önce eşleşir, motor literali `text[]`'e çevirmeye çalışır ve düşer.

`[KANIT]` canlı çıktı:

```
ERROR:  malformed array literal: "platform_flag"
CONTEXT: PL/pgSQL function send_allowed(uuid,text) line 12 at assignment
```

**Yıkım yarıçapı — bu tek satır şunların hepsini öldürüyor:**

| Nerede | Ne olur |
|---|---|
| `n8n/mail-outbound.json` "Mesaj + owner + alias" · `left join lateral send_allowed(...)` | Sorgu düşer → **hiçbir mail gönderilemez** |
| `n8n/wa-outbound.json` "Mesaj + WA session + kanal + bastirma" · aynı lateral join | **hiçbir WhatsApp mesajı gönderilemez** |
| `sql/0048` başlığındaki kabul testleri 3, 4, 5 | Hepsi hata verir |
| `00-KARAR-DUZELTME.md`'nin "TEK GÖNDERİM KAPISI" iddiası | Kapı yok; fonksiyon hiç çalışmadı |

Fonksiyon `create or replace` ile **başarıyla yaratılıyor** — plpgsql gövdesi çalışma anında
çözülür. Bu yüzden migration "ok" der, hata ilk çağrıda çıkar. Paketin hiçbir yerinde bu
fonksiyon çağrılmamış.

**Düzeltme** (`[KANIT]` aynı ortamda doğrulandı → `{platform_flag,owner_exists,legal_identity,iys_brand}`):

```sql
-- 0048_audit_killswitch.sql · 13 satırın hepsinde literal'i tiple:
v_run     := v_run     || 'platform_flag'::text;
v_run     := v_run     || 'owner_exists'::text;
v_run     := v_run     || 'owner_robot_active'::text;
v_run     := v_run     || 'owner_not_paused'::text;
v_skipped := v_skipped || array['legal_identity','iys_brand'];
v_run     := v_run     || 'legal_identity'::text;
v_run     := v_run     || 'iys_brand'::text;
v_run     := v_run     || 'unsub_base_url'::text;
v_run     := v_run     || 'offer_locked'::text;
v_skipped := v_skipped || array['suppression_per_lead','iys_optout_per_lead',
                                'recipient_class_per_lead','variable_y_per_lead',
                                'cadence_cap_per_lead','followup_length_per_msg'];
```

**Rollback:** yok — yalnız `create or replace function` tekrar koşturulur; şema değişmez.
**Regresyon testi (dosyaya EKLENMELİ):**
`select allowed, reason from send_allowed('<owner>');` → satır dönmeli, hata değil.

---

## K-2 · WhatsApp/Instagram RET DALI HER SEFERİNDE GERİ ALINIYOR — ret kaydedilmiyor

**Ciddiyet:** BLOCKER (uyum) · **Dosya:** `n8n/wa-inbound.json:200`, `n8n/ig-inbound.json:283`
↔ `sql/0048_audit_killswitch.sql:105-108`

Her iki akışın "Bastir + lead reddedildi" düğümü tek bir CTE'nin sonunda şunu çağırıyor:

```sql
log_event(..., 'optout.received', ..., 'lead', 'warn')
                                        ^^^^^^  actor
```

0048 ise `actor`'ü şöyle kısıtlıyor:

```sql
check (actor is null or actor in ('engine','model','owner','cron','system'))
```

`'lead'` bu listede **yok**. `[KANIT]` canlı çıktı:

```
ERROR:  new row for relation "events" violates check constraint "events_actor_chk"
DETAIL: Failing row contains (1, ..., optout.received, ..., lead, warn, ...)
```

**Neden ölümcül:** dört iş (suppression · messages.in · `mark_lead_optout` · denetim kaydı)
**tek ifadede**. Bu, wa-inbound.json'un kendi yorumunun deyişiyle "ya hepsi ya hiçbiri".
`log_event` düşünce **hepsi geri alınır**: bastırma yazılmaz, ret damgası basılmaz, mesaj
kaydedilmez. Müşteri "DUR" yazar, sistem hiçbir şey yapmaz ve **ertesi gün tekrar mesaj atar.**
Bu, paketin var oluş sebebi olan tek şeyin tam tersidir.

**Düzeltme — iki seçenek, ikincisi tercih edilmeli:**

```sql
-- (a) hızlı: n8n'de actor'ü 'system' yap (iki dosyada bir kelime)
--     wa-inbound.json:200 ve ig-inbound.json:283 →  'lead', 'warn'  ⇒  'system', 'warn'

-- (b) doğru: 'lead' meşru bir aktör; kısıtı genişlet (0052 olarak)
alter table events drop constraint if exists events_actor_chk;
alter table events add  constraint events_actor_chk
  check (actor is null or actor in ('engine','model','owner','cron','system','lead'));
-- ROLLBACK: aynı iki satır, 'lead' çıkarılarak. Veri kaybı yok.
-- ⚠️ 0046 engine_runs.actor ve price_decisions.actor CHECK'leri de 'lead' içermiyor;
--    aynı kararı orada da vermek gerekir yoksa üç yerde üç farklı aktör sözlüğü olur.
```

**Regresyon testi:** `select log_event('<owner>','x',null,'{}'::jsonb,'lead','warn');` → hata olmamalı.

---

## K-3 · `events` append-only tetikleyicisi KİRACI SİLMEYİ İMKÂNSIZ KILIYOR (KVKK imha hakkı)

**Ciddiyet:** KRİTİK · **Dosya:** `sql/0048_audit_killswitch.sql:134-137`
↔ `recla/supabase/migrations/0001_init.sql:160`

0001'de: `events.owner_id uuid references owners(id) **on delete cascade**`
0048'de: `create trigger events_append_only_trg before update or delete on events ... raise exception`

Kiracı silinince cascade `events`'e DELETE gönderir, tetikleyici onu reddeder, **tüm işlem düşer.**

`[KANIT]` canlı çıktı:

```
ERROR:  events append-only: UPDATE/DELETE yasak (denetim günlüğü)
CONTEXT: SQL statement "DELETE FROM ONLY "public"."events" WHERE $1 = "owner_id""
-- ardından: select count(*) from owners where id='1111...' → 1  (silinemedi)
```

Aynı zincir `auth.users` → `owners` → `events` üzerinden **hesap silmeyi de** kilitler.
Bu paketin tamamı KVKK/6563 uyumu için yazılmışken, KVKK m.7 **imha hakkını** teknik olarak
imkânsız hâle getirmesi ironiden fazlasıdır — denetimde doğrudan bulgu olur.

0048:122-124 "bu kısıt hiçbir mevcut davranışı bozmaz" diyor; gerekçesi
`grep 'from("events")' index.ts → 0 sonuç`. **Eksik gerekçe:** `events`'e kimsenin *yazmıyor*
olması, kimsenin *silmiyor* olması demek değildir — silmeyi PostgreSQL'in kendisi yapıyor.

**Düzeltme** — tetikleyiciyi cascade'den muaf tut:

```sql
-- 0048_audit_killswitch.sql §2 yerine:
create or replace function events_append_only() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  if tg_op = 'DELETE' then
    -- Sahibi silinmiş satırın cascade DELETE'ine izin ver (KVKK m.7 imha).
    -- Elle silme hâlâ yasak: sahip hâlâ duruyorsa reddet.
    if old.owner_id is not null
       and not exists (select 1 from owners o where o.id = old.owner_id) then
      return old;
    end if;
  end if;
  raise exception 'events append-only: UPDATE/DELETE yasak (denetim günlüğü)'
    using errcode = 'raise_exception';
end $$;
-- ROLLBACK: drop trigger events_append_only_trg on events;
--           drop function events_append_only() cascade;
--   ⚠️ arada silinmiş kayıt geri gelmez.
```

**Regresyon testi:** `delete from owners where id='<test>';` → `DELETE 1` olmalı;
`update events set type='x';` → hâlâ HATA vermeli.

---

## K-4 · YENİ KAPILARIN HEPSİ KİRACIYA YAZILABİLİR — K4 sadece yeni tabloları sertleştirdi

**Ciddiyet:** KRİTİK · **Dosya:** `recla/supabase/migrations/0001_init.sql:203, 212, 215, 225`
↔ `sql/0046:611-654`, `sql/0048:341-346`, `sql/0047:287-289`

Paket K4'ü yedi/dört/iki yeni tabloda titizlikle çözüyor ve **kabul sorgusu birebir tutuyor**
(§5'e bak — hak teslim edilmeli). Ama kapıların okuduğu **durum** yeni tablolarda değil,
eski tablolarda duruyor ve onların politikaları 0001'den beri `FOR ALL`:

```sql
create policy leads_owner_all    on leads    for all using (owner_id = current_owner_id()) ...
create policy batches_owner_all  on batches  for all using (...)
create policy messages_owner_all on messages for all using (...)
create policy owners_self_update on owners   for update using (auth_user_id = auth.uid());
```

`[KANIT]` `set role authenticated` ile gerçek yazma denemeleri — **dördü de geçti:**

| Test | Ne yapıldı | Sonuç | Ne öldü |
|---|---|---|---|
| T19 | `update owners set robot_active=true, paused_at=null` | `UPDATE 1` | 0048'in kill switch'i — hedeflediği kiracı kapatıyor |
| T20 | `update leads set variable_y_verified_at=now(), variable_y_lane='web_page', variable_y_kind='next_step_missing', recipient_klass='merchant'` | `UPDATE 1` | K3 Variable Y kapısı — kiracı kendi gözlemini "doğrulanmış" yapıyor, üstelik `leads_variable_y_kind_fk` izinli listeden geçerli bir tür seçerek |
| T21 | `update batches set approved_content_hash='HASH-YENI'` | `UPDATE 1` → `content_hash = approved_content_hash` | TOCTOU kolonları (zaten Y-3'te ölü) |
| T22 | `update leads set unsub_token='deadbeef'` | `UPDATE 1` | Gönderilmiş **tüm** ret bağlantıları geçersizleşir (m.9/4) |
| T23 | `update messages set status='queued' where status='suppressed'` | `UPDATE 1` | Bastırılmış mesaj yeniden kuyruğa girer |

**Düzeltme** — kapı kolonlarını kiracı yazımından çıkar. En küçük müdahale, `FOR ALL`'ı
bölmek + `WITH CHECK`'e kolon koruması koymak:

```sql
-- 0052_lock_gate_columns.sql
-- ROLLBACK: bu dosyadaki her create policy için drop policy, sonra 0001'deki
--           dört FOR ALL politikasını yeniden yarat (metni 0001_init.sql:203-226).

drop policy if exists leads_owner_all on leads;
create policy leads_owner_select on leads for select using (owner_id = current_owner_id());
create policy leads_owner_insert on leads for insert with check (
  owner_id = current_owner_id()
  and variable_y_verified_at is null and unsub_token is null and unsubscribed_at is null);
create policy leads_owner_update on leads for update
  using (owner_id = current_owner_id())
  with check (owner_id = current_owner_id());
-- Kolon bazlı koruma CHECK ile yazılamaz → tetikleyici:
create or replace function leads_guard_gate_cols() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  if current_user in ('anon','authenticated') then
    new.variable_y_verified_at := old.variable_y_verified_at;
    new.variable_y_lane       := old.variable_y_lane;
    new.variable_y_kind       := old.variable_y_kind;
    new.variable_y_source_url := old.variable_y_source_url;
    new.recipient_klass       := old.recipient_klass;
    new.unsub_token           := old.unsub_token;
    new.unsubscribed_at       := old.unsubscribed_at;
  end if;
  return new;
end $$;
drop trigger if exists leads_guard_gate_cols_trg on leads;
create trigger leads_guard_gate_cols_trg before update on leads
  for each row execute function leads_guard_gate_cols();

-- Aynı desen: batches (content_hash, approved_content_hash, approved_by, frozen_at),
--             messages (status, gate_run_id, offer_id),
--             owners  (robot_active, paused_at, paused_reason).
```

**Regresyon testi:** `set role authenticated;` + yukarıdaki beş UPDATE → hepsi ya HATA
vermeli ya da `select` ile eski değerin korunduğu görülmeli. `reset role;`

---

## K-5 · `0045` STOK POSTGRESQL'DE DÜŞÜYOR — `gate_params` HİÇ YARATILMIYOR, sonrası "yeşil" diyor

**Ciddiyet:** KRİTİK · **Dosya:** `sql/0045_skill_registry.sql:150-151`

```sql
execute 'create index if not exists skill_chunks_trgm_idx
           on skill_chunks using gin (body gin_trgm_ops)';
```

Aynı dosya 88. satırda uzantıyı **`extensions` şemasına** kuruyor. Operatör sınıfı
şema-nitelenmiş bir nesnedir; `search_path`'te `extensions` yoksa çözülemez.
Üstelik 147–155 arasındaki `do $$ ... end $$` bloğunun (83–94'tekinin aksine) **exception
handler'ı yok** → dosya orada ölür.

`[KANIT]` canlı çıktı ve sonrası:

```
psql:sql/0045_skill_registry.sql:155: ERROR:  operator class "gin_trgm_ops"
                                     does not exist for access method "gin"

-- ardından hangi nesneler var:
 sv             | sc           | gp | gpr | fn
 skill_versions | skill_chunks |    |     |
```

Yani **`gate_params`, `gate_params_rejected`, `gate_param()`, `gate_param_int()`,
`gate_params_guard()`, `assert_gate_params_match_schema()` hiç yaratılmadı** — yani K5'in
("uydurma sayı giremez") tamamı. Ve en kötüsü:

```
>>> DUSTU: sql/0045_skill_registry.sql
ok   sql/0046_engine_state.sql
ok   sql/0047_compliance_tr.sql
...
ok   sql/0051_channel_suppressions.sql
```

**7/8 yeşil.** Operatör "bir tanesi patladı, tekrar koşarım" der; koşmaz. Ve
`UYGULAMA-SIRASI.md §5`'in kabul sorgusu (`select * from assert_gate_params_match_schema();`)
"function does not exist" der — yani **ayrışmayı bildirmesi gereken fonksiyon, kendisi
yokken sessiz kalır.**

**Düzeltme:**

```sql
-- 0045_skill_registry.sql:147-155 yerine — hem şema nitele hem sarmala:
do $$
declare v_ns text;
begin
  select n.nspname into v_ns from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pg_trgm';
  if v_ns is null then
    raise notice '0045: pg_trgm yok → skill_chunks_trgm_idx atlandı.';
  else
    execute format('create index if not exists skill_chunks_trgm_idx
                      on skill_chunks using gin (body %I.gin_trgm_ops)', v_ns);
  end if;
exception when others then
  raise notice '0045: trigram indeksi kurulamadı (%) — atlandı, dosya devam ediyor.', sqlerrm;
end $$;
```

**Rollback:** `drop index if exists skill_chunks_trgm_idx;` (veri kaybı yok).
**Ayrıca zorunlu:** `UYGULAMA-SIRASI.md`'deki döngü `|| { echo "DUSTU"; break; }` yerine
`|| { echo "DUSTU: $f"; exit 1; }` olmalı — bugün `break` sonrası betik 0 ile çıkıyor.
`[KANIT]` `sql/UYGULAMA-SIRASI.md` §"Gerçek doğrulama komutu".

---

# 2 · YÜKSEK

## Y-1 · E-POSTA CEVABIYLA VERİLEN RET HİÇ YAKALANMIYOR — ret dalındaki asıl kaçak

**Dosya:** `n8n/mail-inbound.json` (13 düğüm) · **Görev sorusu 4'ün cevabı budur.**

Üç gelen kanalın ret tespiti:

| Kanal | `detect_tr_optout` çağrısı | Ret tespiti neye dayanıyor |
|---|---|---|
| WhatsApp | ✅ var (`wa-inbound.json` "Ret (opt-out) tespiti") | mesaj **metni** |
| Instagram | ✅ var (`ig-inbound.json` aynı düğüm) | mesaj **metni** |
| **E-posta** | ❌ **YOK** | yalnız `To:` başlığındaki `unsubscribe+<lead_id>@` **alias'ı** |

`[KANIT]` `mail-inbound.json` düğüm listesi: Webhook · To header parse · system_replies audit ·
IF "Lead ID parse oldu mu?" · IF "Ret (unsubscribe) mi?" · RET postgres · Respond unsubscribed ·
Lead bilgisi oku · messages.in insert · leads.status=replied · Respond matched · Respond no match.
`detect_tr_optout` hiçbirinde geçmiyor.

**Somut kaçak senaryosu:** Lead, gelen tanıtım mailine **cevap yazar**: "Beni listeden çıkarın."
Cevap `alias+<lead_id>@` adresine gider (`unsubscribe+` değil) → `is_unsubscribe=false` →
akış "gerçek cevap" dalına girer → `messages.in insert` + **`leads.status='replied'`** →
`cron-followup` bu lead'i `status in ('reached','in_conversation')` filtresiyle almasa da,
`replied` lead insan tarafından tekrar sıraya sokulur ve bastırma listesine **hiçbir şey
yazılmaz**. Aynı metin WhatsApp'tan gelseydi bastırılırdı.

`[KANIT]` Bu cümlenin ret olduğu 0051'de zaten kanıtlı:
`select count(*) from detect_tr_optout('Beni listeden çıkar');` → **1** (canlı koştu, T4).

**Düzeltme:** `mail-inbound.json`'a "Lead ID parse oldu mu?" ile "Ret (unsubscribe) mi?"
arasına bir Postgres düğümü ekle (wa-inbound'daki ile birebir aynı sorgu):

```json
{ "name": "Ret (opt-out) tespiti (govde)", "type": "n8n-nodes-base.postgres",
  "parameters": { "operation": "executeQuery",
    "query": "select ((select count(*) from detect_tr_optout($1)) > 0) as is_optout,\n       (select pattern from detect_tr_optout($1) limit 1) as optout_pattern",
    "options": { "queryReplacement": "={{ [ $('To header parse (alias+lead_id)').item.json.content ] }}" } } }
```

ve "Ret (unsubscribe) mi?" koşulunu `is_unsubscribe **veya** is_optout` yap. `[HIPOTEZ]`
Yanlış pozitif riski `optout_keywords.ambiguous` ile zaten yönetiliyor (0051 §4).

---

## Y-2 · `unsub_token`'ın TÜKETİCİSİ YOK — tek çalışan ret yolu hâlâ forge edilebilen `lead_id`

**Dosya:** `n8n/mail-outbound.json` "Zorunlu alanlar + konu + footer" düğümü

Üretilen başlık:

```js
'List-Unsubscribe': '<' + retUrl + '>, <mailto:unsubscribe+' + p.lead_id + '@' + p.domain + '>'
```

`[KANIT]` `grep -rn "unsub_token" recla-patch/ recla/` → yalnız **üreten** taraf var
(0044 kolon · 0047 `ensure_unsub_token` · mail-outbound gövde/başlık). **Tüketen hiçbir şey yok:**
ne bir Edge route, ne bir n8n webhook, ne repoda bir `/ret/:token` sayfası.

Sonuç zinciri:

1. `retUrl` = `<unsub_base_url>/<64 hex>` → **404**. Gövdedeki "tek tıkla reddedebilirsiniz"
   cümlesi (m.9/4 gereği zorunlu olan ret imkânı) **çalışmayan bir bağlantıya** işaret ediyor.
2. RFC 8058 One-Click, `List-Unsubscribe-Post` varken **ilk https URI'ye** POST atar → 404 →
   Gmail/Yahoo nezdinde ret **başarısız** görünür.
3. Geriye tek çalışan yol `mailto:unsubscribe+<lead_id>@` kalır — yani `analiz/04 B-3`'ün
   *tam olarak* kapatıldığı iddia edilen açığı: **lead_id'yi bilen üçüncü kişi başkası adına
   ret verebilir ve iç tanımlayıcı hâlâ dışarı sızıyor.**

`n8n/DEGISIKLIK-NOTU.md:414` bunu açık kalem olarak **kabul ediyor** ("🔴 `GET/POST /ret/:token`
sayfası yok") — dürüstlük hanesine yazılır. Ama gerekçesi (*"unsub_base_url boşken gönderim
zaten durur"*) yanıltıcı: `send_allowed` ve "Kapi karari" o alanı **doldurmaya zorluyor**;
dolduran operatör, çalışmayan bir söz veren mailler göndermeye başlıyor. Kapı, kendi
kırıklığını dayatıyor.

**Düzeltme — üçü de yapılmalı:**

```
(a) /ret/:token ucunu yaz (≈30 satır Edge, service_role):
      select id, owner_id from leads where unsub_token = :token;   -- yoksa 404
      perform suppress_contact('email', lead.email, 'opt_out', lead.owner_id, lead.id,
                               'operator', 'one-click');
      perform mark_lead_optout(lead.id);
      -- GET → onay sayfası, POST (RFC 8058) → 200 boş gövde
(b) O uç canlıya çıkana kadar mailto'yu token'a çevir:
      '<mailto:unsubscribe+' + token + '@' + p.domain + '>'
    ve mail-inbound regex'ini 36 haneli uuid yerine >=32 hex kabul edecek şekilde genişlet.
(c) 0047'ye kısıt: unsub_base_url doldurulmadan önce ucun ayakta olduğu
    ELLE doğrulanmalı — bu bir insan adımı, koda gömülmez.
```

---

## Y-3 · TOCTOU (analiz/07 §1.2 Delik B) KAPANMADI — sadece kolon eklendi

**Dosya:** `sql/0048_audit_killswitch.sql:340-352` · **Görev sorusu 5'in cevabı.**

Bölüm başlığı: *"── 6 · TOCTOU kapatma — analiz/07 §1.2 Delik B ──"*. İçinde yapılan **tek** iş
beş kolon eklemek: `content_hash`, `approved_content_hash`, `approved_by`, `frozen_at`, `offer_id`.

`[KANIT]` canlı doğrulama:

```
-- batches üzerinde kullanıcı tetikleyicisi:                     0
-- batches üzerinde content_hash geçen CHECK kısıtı:             0
-- insert ... content_hash='HASH-YENI', approved_content_hash='HASH-ESKI'  → INSERT 0 1
```

`grep -rn "approved_content_hash" recla-patch/` → yalnız 0048'in kolon tanımı ve `comment`.
**Karşılaştıran hiçbir kod yok** — ne `send_allowed()` içinde, ne dispatcher'larda, ne n8n'de.
`send_allowed()` bunu `checks_skipped`'a bile yazmıyor; yani Y6 "kapı dürüstlüğü" ilkesinin
kendisi ihlal ediliyor: kapı, *bu kontrolü yapmadığını* itiraf etmiyor.

**Delik büyüdü mü?** Evet, iki kat:
1. `\d batches` çıktısında `approved_content_hash` görünüyor → denetçi/operatör "TOCTOU
   kapatılmış" sanır. Sahte güvence, açık delikten tehlikelidir — 0048'in **kendi** Y6
   gerekçesi bu.
2. K-4 gereği kolon **kiracıya yazılabilir** (T21: `UPDATE 1`), yani ileride bir karşılaştırma
   yazılsa bile kiracı onu tek UPDATE ile yeşile boyayabilir.

**Düzeltme:**

```sql
-- 0052_toctou_enforce.sql
-- ROLLBACK: drop trigger batches_freeze_guard_trg on batches;
--           drop function batches_freeze_guard() cascade;
create or replace function batches_freeze_guard() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  -- Onay anında içerik özeti dondurulur.
  if new.status = 'approved' and (old.status is distinct from 'approved') then
    if new.content_hash is null then
      raise exception 'batch % onaylanamaz: content_hash bos (TOCTOU)', new.id
        using errcode = 'raise_exception';
    end if;
    new.approved_content_hash := new.content_hash;
    new.frozen_at := coalesce(new.frozen_at, now());
  end if;
  -- Dondurulmus partinin ozeti degistirilemez.
  if old.frozen_at is not null
     and new.approved_content_hash is distinct from old.approved_content_hash then
    raise exception 'onaylanmis partinin approved_content_hash''i degistirilemez (TOCTOU)'
      using errcode = 'raise_exception';
  end if;
  -- Gonderime gecis: onay sonrasi icerik degistiyse DUR.
  if new.status in ('sending','sent') and old.approved_content_hash is not null
     and new.content_hash is distinct from old.approved_content_hash then
    raise exception 'TOCTOU: onay sonrasi icerik degisti (onay=% simdi=%)',
      old.approved_content_hash, new.content_hash using errcode = 'raise_exception';
  end if;
  return new;
end $$;
drop trigger if exists batches_freeze_guard_trg on batches;
create trigger batches_freeze_guard_trg before update on batches
  for each row execute function batches_freeze_guard();
```

Ve `send_allowed()` `checks_skipped`'ına `'batch_content_hash'` eklenmeli — kapı, parti
bağlamı olmadan bunu koşamadığını **söylemeli**.

---

## Y-4 · BASTIRMA HER ZAMAN `scope='global'` — çapraz kiracı susturma

**Dosya:** `sql/0051_channel_suppressions.sql:454`

```sql
values (p_channel::suppression_channel, v_kind, v_norm, ..., 'global', p_owner_id, ...)
                                                              ^^^^^^^^ sabit
```

`suppress_contact` **tek yazıcıdır** (dosyanın kendi iddiası, §6). Yani `scope='owner'` satırı
üretecek hiçbir yol yok; `channel_suppressions.scope` kolonu, `channel_suppressions_owner_uidx`
kısmi indeksi, `channel_suppressions_owner_scope` kısıtı ve `is_contact_suppressed`'in
`or (p_owner_id is not null and cs.owner_id = p_owner_id)` dalı — **hepsi ölü kod.**

`[KANIT]` canlı:

```
suppress_contact('whatsapp','+90 532 …','opt_out', <KİRACI-A>, …)
  → channel_suppressions: scope=global, owner_id=<KİRACI-A>
is_contact_suppressed_any('whatsapp', array['05321234567'], <KİRACI-B>)  → t
```

Kiracı A'nın lead'i "dur" yazınca o numara **platformdaki her kiracı için** susar. Bu hem
gereksiz iş kaybı, hem `analiz/04 B-1`'in aynısı: bir kiracının eylemi başkasının gönderimini
bastırıyor. `edge/`'deki dispatcher yaması da `p_owner_id: ownerRow.id` gönderiyor
(`ts/0002-…patch`) — parametre okunuyor ama hiçbir etkisi yok.

**Düzeltme:**

```sql
-- 0051 §6 · suppress_contact imzasina scope ekle, varsayilani 'owner' yap.
create or replace function suppress_contact(
  p_channel text, p_addr text, p_reason text default 'opt_out',
  p_owner_id uuid default null, p_lead_id uuid default null,
  p_source text default 'inbound_keyword', p_evidence text default null,
  p_message_id uuid default null,
  p_scope text default null                      -- YENI
) ...
  v_scope text := coalesce(p_scope,
                    case when p_reason in ('hard_bounce','soft_bounce_max','complaint')
                              or p_owner_id is null
                         then 'global' else 'owner' end);
-- INSERT'te 'global' yerine v_scope, ve conflict kurtarma SELECT'inde de v_scope.
-- ROLLBACK: eski govdeyi create or replace ile geri koy; veri degismez, ama
--           arada yazilmis scope='owner' satirlari global sorgularda gorunmez —
--           geri almadan once: update channel_suppressions set scope='global'
--           where scope='owner';   (BILINCLI genisletme)
```

Ayrıca `bounce`/`complaint` gerçekten globaldir (adres ölü), `opt_out` ise kiracıya özgüdür —
yukarıdaki `case` bunu ayırıyor.

---

## Y-5 · `unsuppress_contact` E-POSTA SATIRINI SİLİYOR — `hard_bounce` dahil

**Dosya:** `sql/0051_channel_suppressions.sql:537-539` ↔ aynı dosya satır 231 ve 512
("satır **SİLİNMEZ**, işaretlenir")

```sql
if p_channel = 'email' and to_regclass('public.email_suppressions') is not null then
  delete from email_suppressions where lower(email) = v_norm;
end if;
```

`[KANIT]` canlı:

```
insert into email_suppressions (email, reason) values ('bounce@x.com','hard_bounce');
select suppress_contact('email','bounce@x.com','opt_out');
select unsuppress_contact('email','bounce@x.com','operator hatasi');   -- 1
select count(*) from email_suppressions where lower(email)='bounce@x.com';   -- 0  ← SILINDI
select revoked_at is not null from channel_suppressions where addr_norm='bounce@x.com'; -- t
```

Yani: operatör yanlış pozitif bir **ret**'i geri alırken, aynı adresin **hard bounce** kaydını
da yok ediyor. Ölü adrese gönderim yeniden başlar → bounce oranı → domain itibarı.
Ayrıca ret kaydının fiziksel olarak silinmesi, ret talebinin ispatını ortadan kaldırır.

**Düzeltme:**

```sql
-- 0051 §6 · unsuppress_contact icinde delete yerine:
if p_channel = 'email' and to_regclass('public.email_suppressions') is not null then
  delete from email_suppressions
   where lower(email) = v_norm
     and reason = 'unsubscribe'                    -- yalniz RET kaydi
     and metadata->>'mirrored_from' = 'channel_suppressions';  -- yalniz AYNA satiri
end if;
-- ROLLBACK: eski govde. (Zaten silinmis satirlar geri gelmez → once yedek:
--   \copy (select * from email_suppressions) to 'es-yedek.csv' csv header)
```

---

## Y-6 · `segment_match('Diş Kliniği')` **0 SATIR** — hukuk kapısının amiral örneği çalışmıyor

**Dosya:** `sql/0047_compliance_tr.sql:204` (desen) · `:26` (yanlış kabul testi)

`0047` başlığı, 3. testte şunu yazıyor:

```
select * from segment_match('Diş Kliniği');    -- consumer, enforcement='block'
```

`[KANIT]` gerçek çıktı:

```
select recla_norm_segment('DİŞ KLİNİĞİ');            → 'dis klinigi'
select count(*) from segment_match('Diş Kliniği');   → 0
select * from segment_match('Diş Klinik');           → dis klinik | consumer | block
```

Neden: tohum deseni `'dis klinik'`; Türkçe'de iyelik eki **k → ğ** yumuşamasına uğrar
(`klinik` → `kliniği` → normalize `klinigi`). `'dis klinigi' LIKE '%dis klinik%'` **yanlıştır.**
Dosya O7'de tam bu sınıftaki hatayı (`%organizasyon%` ↔ "organizatörü") teşhis edip
`'organizat'` kökünü ekliyor — ama aynı düzeltmeyi `'dis klinik'` için yapmıyor.

Sonuç: Türkçe'de bir diş kliniğinin en yaygın yazımı hukuk kapısından **geçer**,
`recipient_klass` `unknown` kalır, tüketiciye soğuk gönderim engellenmez (`SKILL.md:63-72`).

**Düzeltme** — kökü kısalt (tekrar koşturulabilir, `on conflict do nothing` zaten var):

```sql
-- 0052 · O7'nin eksik kalan yarisi
insert into segment_policy (pattern_norm, recipient_klass, enforcement, skill_source, note) values
  ('dis klini',  'consumer', 'block', 'SKILL.md:63-72',
   'Y-6: ''dis klinik'' deseni ''dis kliniği'' (→ dis klinigi) ile ESLESMIYOR. Kok kisaltildi.'),
  ('dis hekim',  'consumer', 'block', 'SKILL.md:63-72', 'iyelik ekli hallerini de yakalar'),
  ('ortodont',   'consumer', 'block', 'SKILL.md:63-72 (ayni dikey)', null),
  ('implantolo', 'consumer', 'block', 'SKILL.md:63-72 (ayni dikey)', null)
on conflict (pattern_norm) do nothing;
-- ROLLBACK: delete from segment_policy where pattern_norm in
--   ('dis klini','ortodont','implantolo');
```

**Ve `0047:26`'daki kabul testi düzeltilmeli** — bugün yanlış bir beklenti yazılı, yani test
koşturulsa bile "geçti" sanılırdı. Regresyon seti şu olmalı:

```sql
select 'dis kliniği' k, count(*) from segment_match('Diş Kliniği')      -- >0
union all select 'dis klinik',  count(*) from segment_match('Diş Klinik')       -- >0
union all select 'dis hekimi',  count(*) from segment_match('Diş Hekimi')       -- >0
union all select 'tavukcu',     count(*) from segment_match('tavukçu');         -- 0
```

---

## Y-7 · `cron-retry` KANAL AYRIMI YAPMIYOR — kuyruktaki WhatsApp mesajı e-posta olarak gidiyor

**Dosya:** `n8n/cron-retry.json` — 5 düğüm, hiç IF yok

Seçim sorgusu `m.channel_type::text as channel_type` **seçiyor** ama akış onu hiç kullanmıyor;
bağlantı grafiği düz: `Queued mesajlar → Mail outbound workflow tetikle`
(`POST https://n8n.recla.app/webhook/send-mail`, gövde `{ message_id }`).

`mail-outbound.json`'un "Kapi karari" düğümü de `channel_type` bakmıyor (kontrol listesi:
message_id, message_status, lead_email, suppressed, lead_status, unsubscribed_at, iys_opt_out,
gate_allowed, missing_fields, plan). Sonuç:

* `channel_type='whatsapp'` + lead'in e-postası var → mesaj **e-posta olarak gönderilir**.
  WhatsApp için yazılmış metin, m.8 "Tanitim:" öneki ve TR uyum footer'ı ile mail olarak çıkar.
* Aksi yönde: e-postası olmayan lead'lerin kuyruktaki WA/IG mesajları `and l.email is not null`
  yüzünden **hiç işlenmez** — WA/IG kuyruğu için retry fiilen yoktur, ama dosya adı ve
  DEGISIKLIK-NOTU öyle demiyor.

**Düzeltme:** seçim sorgusuna `and coalesce(m.channel_type::text, 'email') = 'email'` ekle
(en küçük, en güvenli müdahale) **ve** notta WA/IG retry'ın kapsam dışı olduğunu yaz.
Kanal başına dallanma isteniyorsa `channel_type` üzerinde bir Switch düğümü gerekir — ayrı iş kalemi.

---

## Y-8 · `wa-inbound` ret damgasını EZİYOR; `mail-inbound` aynı düğümde koruyor

**Dosya:** `n8n/wa-inbound.json` "leads.status = replied" ↔ `n8n/mail-inbound.json` aynı isimli düğüm

```sql
-- wa-inbound:
update leads set status='replied' where id=$1 and status not in ('won','lost','rejected');
-- mail-inbound:
update leads set status='replied', last_reply_at=now() where id=$1
  and status not in ('won','lost','rejected','unsubscribed') and unsubscribed_at is null;
```

`[KANIT]` canlı:

```
select mark_lead_optout('2222…');            → unsubscribed
-- wa-inbound sorgusu:                        → UPDATE 1 → status = replied  (damga EZILDI)
select mark_lead_optout('2222…');            → unsubscribed
-- mail-inbound sorgusu:                      → UPDATE 0 → status = unsubscribed  (KORUNDU)
```

Senaryo: lead "DUR" yazar (bastırılır, `unsubscribed` olur), üç gün sonra "tamam teşekkürler"
yazar → WhatsApp yolu onu `replied` yapar. `unsubscribed_at` damgası kaldığı için gönderim
durur, ama **lead durumu yanlış** ve ekranda "cevap verdi" görünür; operatör elle tekrar sıraya
sokar. Bu, `analiz/07 Y-6` korumasının tam olarak yarısının uygulanmış olmasıdır.

**Düzeltme:** `wa-inbound.json` ve `ig-inbound.json`'daki sorguyu mail-inbound ile birebir
hizala (`'unsubscribed'` + `unsubscribed_at is null`). ⚠️ `'unsubscribed'` literali `0050`'ye
bağımlıdır — bkz. O-9; `status not in ('won','lost','rejected')
and unsubscribed_at is null` yazımı 0050'siz de çalışır ve aynı korumayı verir. **Bunu tercih et.**

---

## Y-9 · `edge/` ve `ts/` MODÜLLERİ HİÇBİR YAMAYLA BAĞLANMIYOR — K1 mimarisi teslim edilmemiş

**Dosyalar:** `edge/engine-tools.ts` (984 satır) · `edge/system-prompts.ts` (268) ·
`ts/engine-router.ts` (405)

`[KANIT]` `grep -rn "engine-tools\|system-prompts\|ENGINE_TOOLS\|buildSystemBlocks\|
executeEngineTool\|routeFromState\|engineStateBlock" recla-patch/**/*.patch` → **0 sonuç.**
`[KANIT]` `grep -rn "loadEngineState" recla-patch/` → tek sonuç, `engine-router.ts:37`'de bir
**yorum satırı**. Fonksiyon hiçbir yerde yazılmamış.

Yani:

* `ENGINE_TOOLS` (4 araç) `reclaTools` dizisine eklenmiyor → `edge/DEGISIKLIK-NOTU.md`'nin
  "17 + 4 = 21 araç" ölçümü **teslim edilen dosyalarda gerçekleşmiyor**. Smoke betiği 4 şemayı
  doğruluyor (`4/4 sema OK`) ama şema doğrulaması ≠ kayıt.
* `RECLA_ANAYASA` / `buildSystemBlocks()` `chatSystem`'ın yerine geçmiyor → "65 KB → 7,8 KB"
  kazancı da gerçekleşmiyor. (Not: `edge/DEGISIKLIK-NOTU.md:35-37` bu kazancın ölçülmediğini
  **zaten kabul ediyor** — dürüstlük hanesine yazılır.)
* `routeFromState()` saf ve doğru çalışıyor (9/9 senaryo, canlı koştu) ama **girdisini
  üretecek şey yok**: `EngineState`'i DB'den okuyacak `loadEngineState()` yazılmamış, ve onu
  çağıran hiçbir kod yok.

**Fiilen teslim edilen tek K1 değişikliği** `ts/0001-…patch`: iter tavanını **2'den 3'e çıkarmak**.
Bu, `engine-router.ts:51`'in *"router araç olmaktan çıkınca tur başına model çağrısı 3'ten
2'ye iner"* cümlesinin **tersi yönde** bir değişikliktir ve aynı pakette yan yana duruyorlar.
Router bağlanmadan tavan yükseltilirse tek net etki **istek başına maliyet artışıdır.**

**Düzeltme — sırayla:**

```
1. `loadEngineState(admin, ownerId, systemId): Promise<EngineState>` yaz.
   Kaynaklar hazır: owner_compliance · offers · system_outreach_policy ·
   outreach_lead_eligible() · approvals · owners.robot_active · platform_flags.
2. index.ts'e uygulanabilir bir yama yaz: import + routeFromState çağrısı +
   engineStateBlock'un system[2]'ye basılması + ENGINE_TOOLS'un reclaTools'a eklenmesi +
   executeEngineTool'un executeReclaTool'a dallandırılması.
3. Tavan yükseltmesini (2→3) 1 ve 2 CANLIYA ÇIKANA KADAR uygulama.
   `edge/DEGISIKLIK-NOTU.md:259` zaten "kademeli açılış" öneriyor ama sırayı ters veriyor.
```

---

## Y-10 · `offers` INSERT'i fiyat kapısız — K2'nin defteri delik

**Dosya:** `sql/0046_engine_state.sql:349-352`

```sql
create trigger offers_price_guard_trg before update on offers ...
```

Yalnız **UPDATE**. `[KANIT]` canlı:

```
insert into offers (owner_id, operating_cost_tl, price_tl) values (…, 1000, 5000);  → INSERT 0 1
select count(*) from price_decisions;                                               → 0
```

`offers_price_floor_hard` CHECK'i taban altını hâlâ engelliyor (**hak teslim**), ama
"fiyat yalnız `offer_set_price()` üzerinden değişir" (0046:328) iddiası INSERT için yanlış.
5.000 TL'lik ilk fiyat, `price_decisions`'ta **hiçbir iz bırakmadan** yazılıyor —
`kind='initial'` satırının var olma sebebi tam da buydu. 0046 başlığındaki 2. test bile
tam olarak bu kayıtsız INSERT'i yapıyor.

**Düzeltme:**

```sql
-- 0046 · tetikleyiciyi INSERT'e de bagla, INSERT'te sifirdan farkli fiyat icin karar iste.
create or replace function offers_price_guard() returns trigger
language plpgsql set search_path = public, pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.price_tl is not null
       and coalesce(current_setting('recla.price_decision', true), '') = '' then
      raise exception 'offers.price_tl INSERT ile yazilamaz — once satiri fiyatsiz ac, '
                      'sonra offer_set_price() cagir (K2)' using errcode = 'raise_exception';
    end if;
    return new;
  end if;
  ... (mevcut UPDATE govdesi)
end $$;
drop trigger if exists offers_price_guard_trg on offers;
create trigger offers_price_guard_trg before insert or update on offers
  for each row execute function offers_price_guard();
-- ROLLBACK: create trigger … before update on offers …  (eski hali)
-- ⚠️ 0046 basligindaki 2. test ve satis/kapi-kurallari.smoke.mjs'in fixture'lari
--    bu degisiklikten sonra guncellenmelidir.
```

---

# 3 · ORTA

| # | Bulgu | Dosya:satır | Neden | Düzeltme |
|---|---|---|---|---|
| **O-1** | n8n IF düğümlerinde `"value2": "true"` (**string**) — mail akışlarında ise `true` (**boolean**) | `wa-inbound.json:183,241` · `ig-inbound.json:156,266,324` · `wa-outbound.json:177` · `ig-outbound.json:168` ↔ `mail-inbound.json:101` · `mail-outbound.json:80` | `[HIPOTEZ]` n8n IF v1 boolean karşılaştırması `value1 === value2` yapar; `true === "true"` **false**'tur → WA/IG **ret dalı hiç tetiklenmez**, Meta doğrulaması hiç geçmez. En azından iki yazım biçiminden biri yanlıştır. | Yedi yerde `"true"` → `true`. **Doğrulama:** n8n'e import et, `Ret beyani var mi?` düğümüne `is_optout=true` ver, true dalının çalıştığını gör. |
| **O-2** | `approvals` satırı silinemez hâle geliyor | `sql/0049:184` + `:193-195` | `approval_id … on delete set null` ile `sop_gbp_needs_owner_decision` CHECK'i çakışıyor. `[KANIT]` canlı: `delete from approvals …` → `violates check constraint "sop_gbp_needs_owner_decision"`. Onay arşivleme/retention işi kalıcı olarak düşer. | `on delete set null` → `on delete restrict` (niyet zaten bu) **veya** CHECK'i `(approval_id is not null or decided_actor <> 'owner')` yerine gevşet. Rollback: kısıtı `drop constraint` + eski hâliyle `add constraint`. |
| **O-3** | Türkçe locale küçültme, hint kelimelerini kırıyor | `ts/engine-router.ts:151` | `"MAIL ATALIM".toLocaleLowerCase("tr-TR")` → `"maıl atalım"` (noktasız ı) → `includes("mail")` **false**. `[KANIT]` node ile koşturuldu. Aynı şey `TESLIM`→`teslım`. Paket bu tuzağı SQL tarafında (0047 `recla_norm_segment`) özenle çözüyor, TS tarafında düşüyor. | `u.toLocaleLowerCase("tr-TR")` yerine `recla_norm_segment` ile aynı translate haritasını TS'e taşı, sonra `toLowerCase()`. |
| **O-4** | Hint eşleşmesi alt dize — kelime sınırı yok | `ts/engine-router.ts:150-158` | `"karar"` içinde `"ara"` (call listesinde) var → `[KANIT]` node ile doğrulandı. "Fiyat kararını verdik, listeyi gönder" → `call` motoruna gider. `"sonuc"`, `"bul"`, `"liste"` da aynı riski taşır. | `\b` sınırlı regex ya da normalize metinde `' '+u+' '` içinde `' '+w+' '` araması (0051'in `detect_tr_optout` deseninin aynısı — pakette zaten var, tekrar yazılmasın). |
| **O-5** | `platform_flags.outreach_engine_enabled` hiçbir yerde okunmuyor | `sql/0048:178-179` | Tohumlanıyor ve gerekçesi yazılı ("eski followup cron'u ile çakışmasın — O4"), ama `send_allowed()` yalnız `send_enabled`'ı okuyor; `cron-followup.json` hiçbir bayrak okumuyor. Operatör bayrağı açar, hiçbir şey olmaz. | `cron-followup` seçim sorgusuna `and (select value from platform_flags where key='outreach_engine_enabled') = 'true'::jsonb` ekle **veya** bayrağı sil. |
| **O-6** | `ts/0001-k1-…patch` ile `edge/iter-loop.patch` **birebir aynı dosya** | md5 `9b42b751…` her ikisi | İki DEGISIKLIK-NOTU ayrı ayrı "uygula" diyor. `[KANIT]` sırayla uygulandığında: `Reversed (or previously applied) patch detected! … saving rejects to index.ts.rej`. `edge/iter-loop.patch.md:5` aynılığı **kabul ediyor** (kredi), ama merkezî bir "yalnız bir kez uygula" talimatı yok. | İkisinden birini sil, kalanı tek yerden referansla; `00-KARAR-DUZELTME.md`'nin uygulama sırası tablosuna "bu yama TEK KEZ" satırı ekle. |
| **O-7** | `ts/0002-…patch` ön koşul listesinde **0044 yok** | patch başlığı "## ÖN KOŞUL: sql/0051 … UYGULANMIŞ OLMALI" | Yama `messages.status`'a `'suppressed'` ve `'blocked'` yazıyor; bu iki enum değeri **0044**'ten gelir. 0044'süz `.update()` sessizce hata döner (sonuç hiç kontrol edilmiyor) → lead atlanır ama denetim kaydı **yanlış**. | Ön koşula `0044` ekle; ayrıca `const { error: updErr } = await admin.from("messages").update(...)` yapıp `errors.push()` ile raporla. |
| **O-8** | `ensure_unsub_token` var olmayan lead için **DB'ye yazılmayan** jeton dönüyor | `sql/0047:259-274` | `select … into v_token … for update` 0 satır bulunca `v_token` null kalır, fonksiyon yeni jeton üretir, `update` 0 satır etkiler, jeton yine de **döner**. Çağıran (mail-outbound) onu maile basar; o bağlantı hiçbir lead'e karşılık gelmez. | `if not found then raise exception 'lead % bulunamadi', p_lead_id using errcode='no_data_found'; end if;` ekle. Rollback: eski gövde. |
| **O-9** | `'unsubscribed'` literali sert bağımlılık; aynı paket başka yerde dinamik çözüyor | `cron-followup.json` · `cron-retry.json` · `mail-inbound.json` (2 yer) ↔ `sql/0051:566-599` `mark_lead_optout` | 0051 `mark_lead_optout`'u özellikle "0050 uygulanmış da olsa uygulanmamış da olsa çalışsın" diye şemaya bakacak şekilde yazmış. Ama dört n8n sorgusu `l.status not in ('unsubscribed')` yazıyor → 0050 yoksa **`invalid input value for enum lead_status`** ile takip cron'u ve retry cron'u tümüyle düşer. Tek pakette iki farklı savunma politikası. | Ya 0050'yi bu dört akış için **sert ön koşul** ilan et (DEGISIKLIK-NOTU'da yaz, `recla_mail_path_prereq_report()` çıktısını deploy kapısı yap), ya da literali `status::text not in ('unsubscribed')` yaz — enum'a dokunmadan çalışır. İkincisi tercih edilmeli. |
| **O-10** | Taban çarpanı `3`'ün **üçüncü** kopyası, `assert` kapsamı dışında | `ts/engine-router.ts:211` (`o.operating_cost_tl * 3`) | `assert_gate_params_match_schema()` yalnız DB CHECK'i ile `gate_params`'ı karşılaştırıyor. `satis/kapi-kurallari.ts:245` bunu doğru yapmış (`PRICE_FLOOR_MULTIPLIER` + smoke testinde ayrışma kontrolü var — **kredi**). `engine-router.ts` aynı disipline uymuyor. | `import { PRICE_FLOOR_MULTIPLIER } from "../satis/kapi-kurallari"` ya da `EngineState`'e `priceFloorMultiplier` alanı ekleyip DB'den taşı. |
| **O-11** | `approvals_decided_shape` yorumla çelişiyor | `sql/0048:322-325` | Yorum "kim **ve** ne zaman dolu olmalı" diyor; kısıt yalnız `decided_at`'e bakıyor. `decided_by` null bırakılarak onay verilebilir → onayın kimden geldiği kayıtsız kalır. Onay kuyruğunun tüm anlamı budur. | `check (status in ('pending','expired') or (decided_at is not null and decided_by is not null))`. ⚠️ Edge Function service_role ile karar veriyorsa `decided_by` doldurulamayabilir — o hâlde kısıtı `decided_by is not null or decision_note is not null` yap ve yorumu düzelt. |

---

# 4 · UYDURMA / DOĞRULANMAMIŞ İDDİA

| # | İddia | Nerede | Gerçek |
|---|---|---|---|
| **U-1** | "`psql` istemcisi var, `postgres`/`initdb` **yok**" → SQL koşturulamadı | `00-KARAR-DUZELTME.md` (test tablosu, satır 5) · `sql/UYGULAMA-SIRASI.md` · altı SQL başlığı · `n8n/0050:27-29` | `[KANIT]` `/usr/lib/postgresql/16/bin/{initdb,postgres,pg_ctl}` **var**. Aracın yokluğu **varsayıldı**. Koşturulsaydı K-1, K-2, K-5 aynı gün yakalanırdı. |
| **U-2** | `segment_match('Diş Kliniği')` → `consumer, enforcement='block'` | `sql/0047:26` | `[KANIT]` **0 satır**. Kabul testi yanlış yazılmış — koşturulsa bile "geçti" sanılırdı. |
| **U-3** | `send_allowed()` kabul testleri (3, 4, 5) | `sql/0048:20-42` | `[KANIT]` fonksiyon **her çağrıda** `malformed array literal` ile düşüyor. Üç testin hiçbiri geçemez. |
| **U-4** | "araç sayısı: 17 + 4 = 21" | `edge/DEGISIKLIK-NOTU.md:26` (tablo #3) · `edge/engine-tools.smoke.mjs` | Smoke betiği **şemaları** sayıyor, kaydı değil. `[KANIT]` hiçbir yama `reclaTools`'a dokunmuyor → canlıda araç sayısı **17** kalır. Ölçüm doğru, **etiketi** yanlış. |
| **U-5** | "tur başına model çağrısı 3'ten 2'ye iner" | `ts/engine-router.ts:51` | Aynı paketteki `ts/0001-…patch` tavanı **2'den 3'e çıkarıyor** ve router bağlanmıyor (Y-9). Net etki tersine. |
| **U-6** | "TOCTOU kapatma" | `sql/0048:340` bölüm başlığı | `[KANIT]` sıfır tetikleyici, sıfır kısıt, sıfır karşılaştırma. Yalnız kolon eklendi (Y-3). |
| **U-7** | "`suppress_contact` … TEK YAZICI" / bastırma kiracıya özel olabilir | `sql/0051:414` ve `scope` kolonu | `[KANIT]` `scope='owner'` üreten hiçbir yol yok (Y-4). Kolon, indeks ve okuma dalı ölü. |
| **U-8** | "satır **SİLİNMEZ**, işaretlenir" | `sql/0051:231, 512`, test 7 | `[KANIT]` e-posta tarafında satır **siliniyor** (Y-5). |
| **U-9** | "bu kısıt hiçbir mevcut davranışı bozmaz" (`events` append-only) | `sql/0048:122-124` | `[KANIT]` `delete from owners` bozuluyor (K-3). Gerekçe yalnız *yazıcıları* aradı, *cascade*'i değil. |

**Kaynaksız sayı taraması:** `gate_params` disipliniyle tutarlı — pakette kaynaksız eşik
bulamadım. `outreach.followup.field_measurement_example = [83,69,44,15]` açıkça "ÖRNEK, EŞİK
DEĞİL" etiketli; `engine.route.output_max_tokens = 1500` `source_kind='design'` + gerekçeli;
üç uydurma eşik `gate_params_rejected`'a kaydedilmiş. **Bu bölüm gerçekten iyi yapılmış.**
Tek istisna O-10 (TS'te üçüncü kopya) ve `cron-followup.json`'daki `interval '3 days'` /
`limit 200` — bunların `gate_params`'ta karşılığı yok, kaynağı yazılmamış.

---

# 5 · DOĞRULANDI — hak teslimi

Bu paketi kırmaya çalıştım; aşağıdakiler **kırılmadı** ve iddia edildiği gibi çalışıyor:

| Ne | Kanıt |
|---|---|
| 8 migration ikinci geçişte **hatasız** (idempotentlik) | 8/8 `ok`, K-5 düzeltildikten sonra |
| Tümü **tek transaction**'da koşuyor | `ALTER TYPE ADD VALUE` PG12+'da transaction içinde serbest; endişe gerçekti ama PG16'da sorun yok. Ayrı dosyaya alınması yine de doğru karar (yeni değer aynı işlemde kullanılamaz). |
| `0042` gerçekten `batches.note` yokluğundan düşüyordu | `[KANIT]` taban kurulumunda `ERROR: column "note" does not exist`; 0044 sonrası `UPDATE 0`. İddia **doğru**. |
| `recla_schema_baseline_report()` | 12/12 `present = t` |
| `gate_params` = **21**, `gate_params_rejected` = **3**, `assert_gate_params_match_schema()` `ok = t` | Belgedeki üç sayı da birebir |
| K4 kabul sorgusu | Tam olarak 8 satır, hepsi `SELECT`, hepsi doğru tablo; `relrowsecurity` **20/20** |
| `detect_tr_optout` — 5 pozitif / 4 negatif | 9/9 birebir. "durum nedir", "durakta", "çıkarımıza", "fiyat listesi" hiçbiri yanlış yakalanmıyor. Kelime sınırı tasarımı **doğru**. |
| `recla_norm_addr` — 4 örnek | 4/4 birebir (`5321234567`, `kebapci_ali`, `ali@ornek.com`) |
| `recla_norm_segment` — Türkçe İ/ı | `'DİŞ KLİNİĞİ'`→`'dis klinigi'`, `'Düğün Organizatörü'`→`'dugun organizatoru'` ✅ (desen yanlış, **normalizasyon doğru**) |
| K2 · doğrudan `update offers set price_tl` | Engelleniyor, doğru mesajla |
| K2 · `offer_set_price` taban altı | `ok=f · floor_refusal · floor=3000` + `price_decisions` satırı `attempted=2000, to_tl=null` — **hata fırlatmadan kaydediyor**, tasarımın can alıcı noktası tutuyor |
| `mark_lead_optout` şemaya uyum | `unsubscribed` döndü, `won/lost` ezilmiyor, `unsubscribed_at` damgalandı |
| TS derlenir mi | `tsc 6.0.3 --noEmit --strict` · 5 dosya · **0 hata**. Mevcut kodla çakışan sembol adı yok (`ENGINE_TOOLS`, `RECLA_ANAYASA`, `routeFromState` — hiçbiri `index.ts`'te geçmiyor). |
| Smoke testleri | `nis-presetleri` **76/76** · `kapi-kurallari` **24/24** · `variable-y-gbp` **12/12** · `engine-router` **9/9** · `engine-tools` **4/4** |
| n8n JSON geçerliliği | 8 dosya parse ediyor; düğüm **id**'leri ve **adları** tekil; `connections`'taki her kaynak ve hedef gerçek bir düğüm; izole düğümler yalnız sticky note. `{{ }}` ifadeleri sözdizimsel olarak tutarlı. |
| Yamalar | 5 patch **tek tek** `--dry-run` temiz; `-R` ile geri alınabilir |
| Ölçü tutarlılığı | `edge/DEGISIKLIK-NOTU.md:35-37` "net kazanç iddia edilenden küçüktür ve bu pakette ölçülmemiştir" — **kendi ölçümünü kendi çürütüyor.** `n8n/DEGISIKLIK-NOTU.md:414` ret sayfasının yokluğunu açık kalem yazmış. Bu dürüstlük istisna değil, paketin geneli. |

---

# 6 · YENİDEN ÜRETİM — `shim.sql`

Yukarıdaki testlerin hepsi bu kabukla koşturuldu (Supabase'in sağladığı rol/şema ortamının
en küçük taklidi):

```sql
-- /tmp/shim.sql
create role anon          nologin;
create role authenticated nologin;
create role service_role  nologin bypassrls;
create schema if not exists auth;
create schema if not exists extensions;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create or replace function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.uid', true), '')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
-- K4 testleri icin:
grant usage on schema public, auth to anon, authenticated;
grant select on auth.users to anon, authenticated;
```

⚠️ Bu bir Supabase taklididir, Supabase **değildir**. Farklar ve bunların hangi bulguyu
etkileyebileceği:

| Fark | Etkilenen bulgu |
|---|---|
| Gerçek Supabase'de `search_path`'e `extensions` eklenmiş olabilir | **K-5** canlıda tetiklenmeyebilir. Yine de düzeltilmeli: şema niteleme koşulsuz doğrudur ve exception handler'ın yokluğu kalıcı bir kırılganlıktır. |
| `service_role`'ün gerçek `bypassrls` ve grant durumu | K-4'ün *service_role tarafı* değişmez; kiracı tarafı (`authenticated`) aynen geçerlidir. |
| PostgREST'in fonksiyon görünürlüğü | `is_contact_suppressed` vb.'nin RPC olarak dışarı açık olup olmadığı `[ARASTIRILMADI]` |
| n8n'in Postgres bağlantısının **hangi rolle** kurulduğu | Fonksiyonların hepsi yalnız `service_role`'a `grant execute`'lu. n8n `postgres` (sahip) ile bağlanıyorsa sorun yok; başka bir rolle bağlanıyorsa **tüm** n8n akışları `permission denied for function` alır. `[ARASTIRILMADI]` — deploy öncesi `select current_user;` ile bir Postgres düğümünden doğrulanmalı. |

Sunucuyu kapat: `su -s /bin/bash postgres -c "/usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pgd stop"`

---

# 7 · ÖZET — ne çalışır, ne çalışmaz

**Bugün canlıya alınırsa:**

* Mail gönderilemez (K-1) · WhatsApp gönderilemez (K-1)
* WhatsApp/Instagram'dan gelen ret **kaydedilmez** (K-2)
* E-postadan gelen ret **hiç aranmaz** (Y-1)
* Ret bağlantısı **404** verir (Y-2)
* Kiracı hesabı **silinemez** (K-3)
* Kiracı, kendine kurulmuş her kapıyı tarayıcıdan **kapatabilir** (K-4)
* `gate_params` (K5'in tamamı) muhtemelen **hiç kurulmamıştır** ve kurulum "yeşil" demiştir (K-5)

**Buna karşılık:** şema tasarımı, idempotentlik disiplini, `[KANIT]` etiketleme kültürü,
kaynaksız sayı reddi (`gate_params_rejected`), K2'nin "engelle **ve** kaydet" ayrımı, TR
normalizasyonu ve smoke test kapsamı **gerçekten iyi ve gerçekten çalışıyor**. Sorun tasarımda
değil; sorun, **hiçbir SQL'in bir kez bile koşturulmamış olmasında** — ve koşturmanın mümkün
olduğunun fark edilmemesinde (U-1).

**Önerilen sıra:** K-1 → K-2 → K-5 → K-3 → K-4 → Y-1 → Y-3 → Y-2 → Y-4/Y-5 → Y-6 → gerisi.
K-1 ve K-2 birer satırlık düzeltmedir; ikisi yapılmadan bu paketin hiçbir parçası çalışmaz.
