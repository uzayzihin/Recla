#!/usr/bin/env bash
# ============================================================================
# RECLA — CANLIYA UYGULAMA
# ============================================================================
# Bu script migration'ları CANLI Supabase veritabanına uygular.
# VARSAYILAN DAVRANIŞI: hiçbir şey yapmaz, sadece ne olacağını gösterir.
#
#   ./supabase/uygula.sh                  → PROVA (kuru koşum). Hiçbir yazma yok.
#   ./supabase/uygula.sh --canli          → GERÇEKTEN uygular.
#   ./supabase/uygula.sh --geri-al        → geri alma talimatını yazdırır.
#
# GEREKLİ ORTAM DEĞİŞKENİ:
#   DATABASE_URL   postgresql://postgres:<sifre>@db.<ref>.supabase.co:5432/postgres
#                  (Supabase panel → Project Settings → Database → Connection string)
#
# ⚠️ ŞİFREYİ BU DOSYAYA YAZMA. Kabuğa şöyle ver:
#      read -rs DATABASE_URL && export DATABASE_URL
#   Böylece komut geçmişine düşmez.
#
# ============================================================================
# NEDEN GÜVENLİ (ama yine de önce staging)
# ----------------------------------------------------------------------------
# Bu paketteki 14 migration'ın tamamı İDEMPOTENT:
#   · add column IF NOT EXISTS      → kolon varsa hiçbir şey yapmaz
#   · create index IF NOT EXISTS    → index varsa hiçbir şey yapmaz
#   · enum değeri eklemeden önce pg_enum kontrolü
#   · ON CONFLICT DO NOTHING / DO UPDATE
# Canlıda bu yapılar zaten varsa (0027–0041'in canlıdaki karşılığı) migration
# NO-OP olur ve sonundaki DOĞRULAMA bloğu "zaten yerinde" der.
#
# TEK YIKICI İŞLEM: 0028, `channels` tablosundaki ÇAKIŞAN satırları siler
#   (aynı owner+type+system için birden fazla satır varsa EN YENİSİ kalır).
#   Prova modu bu satırları ÖNCEDEN sayar ve gösterir. Sıfırsa risk yok.
# ============================================================================
set -uo pipefail

BURASI="$(cd "$(dirname "$0")" && pwd)"
MIG="$BURASI/migrations"
MOD="prova"

case "${1:-}" in
  --canli)   MOD="canli" ;;
  --geri-al) MOD="geri" ;;
  ""|--prova) MOD="prova" ;;
  *) echo "bilinmeyen argüman: $1"; exit 2 ;;
esac

# ── geri alma talimatı ───────────────────────────────────────────────────────
if [ "$MOD" = "geri" ]; then
cat <<'GERI'
════════════════════════════════════════════════════════════════════════════
GERİ ALMA
════════════════════════════════════════════════════════════════════════════
Bu paket kolon EKLER, kolon SİLMEZ. "Geri alma" çoğunlukla gereksizdir —
eklenen kolonlar boş durur, eski kod onları görmez.

Gerçekten geri almak istersen, sırayı TERSİNDEN uygula:

  -- 0055
  drop function if exists recla_kill_switch(boolean, text);
  drop function if exists recla_kill_switch_durum();
  alter table platform_flags drop constraint if exists platform_flags_bilinen_anahtar;

  -- 0054
  drop trigger if exists trg_iys_enqueue_from_suppression on channel_suppressions;
  drop function if exists iys_enqueue_from_suppression();
  drop view if exists iys_gecikmis;
  update optout_keywords set active = false where source = '0054';

  -- 0028   ⚠️ silinen channels satırları GERİ GELMEZ
  drop index if exists channels_owner_type_system_key;
  alter table channels add constraint channels_owner_id_type_key unique (owner_id, type);
  -- seed_owner_channels()'ı 0004'teki hâline döndür (ON CONFLICT (owner_id, type))

  -- 0027   kolonları düşürmek İSTEMİYORSAN dokunma. Düşüreceksen:
  --   ⛔ ÖNCE canlı kodun bu kolonları kullanmadığından emin ol.
  --   alter table messages drop column if exists channel_type;   -- vb.
  --   enum değerleri (message_status/lead_status) PostgreSQL'de DÜŞÜRÜLEMEZ.

En temiz geri alma: Supabase panelinden UYGULAMA ÖNCESİ point-in-time restore.
Bu yüzden aşağıdaki 1. adım (yedek) atlanamaz.
════════════════════════════════════════════════════════════════════════════
GERI
exit 0
fi

# ── ön kontroller ────────────────────────────────────────────────────────────
if [ -z "${DATABASE_URL:-}" ]; then
  echo "✗ DATABASE_URL yok."
  echo "  read -rs DATABASE_URL && export DATABASE_URL"
  exit 1
fi
command -v psql >/dev/null || { echo "✗ psql bulunamadı"; exit 1; }

# psql sarmalayıcı — eval YOK (tırnak/parantez bozuluyordu)
q(){ psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -Atq -c "$1" 2>&1; }
say(){ printf '%s\n' "$*"; }

say "════════════════════════════════════════════════════════════════"
say " RECLA — CANLIYA UYGULAMA   [mod: $MOD]"
say "════════════════════════════════════════════════════════════════"

say ""
say "▸ 1. bağlantı"
SUNUCU=$(q "select current_database()||' @ '||coalesce(inet_server_addr()::text,'yerel')") || {
  say "  ✗ bağlanılamadı: $SUNUCU"; exit 1; }
say "  ✅ $SUNUCU"

say ""
say "▸ 2. YEDEK — bu adım atlanamaz"
say "  Supabase panel → Database → Backups → şu anki noktayı NOT AL:"
q "select '     ' || now()"
say "  Geri dönmen gerekirse point-in-time restore bu noktaya yapılır."

say ""
say "▸ 3. canlıda hangi yapılar ZATEN var?"
q "
select '  ' ||
  case when exists (select 1 from information_schema.columns
        where table_name='messages' and column_name='channel_type')
       then '✅ var    ' else '⬜ yok    ' end || 'messages.channel_type'
union all select '  ' ||
  case when exists (select 1 from information_schema.columns
        where table_name='leads' and column_name='last_reply_at')
       then '✅ var    ' else '⬜ yok    ' end || 'leads.last_reply_at'
union all select '  ' ||
  case when exists (select 1 from information_schema.columns
        where table_name='batches' and column_name='note')
       then '✅ var    ' else '⬜ yok    ' end || 'batches.note'
union all select '  ' ||
  case when exists (select 1 from pg_class where relname='wa_outbound_sessions')
       then '✅ var    ' else '⬜ yok    ' end || 'wa_outbound_sessions'
union all select '  ' ||
  case when exists (select 1 from pg_indexes
        where indexname='channels_owner_type_system_key')
       then '✅ var    ' else '⬜ yok    ' end || 'channels (owner,type,system) benzersiz'
union all select '  ' ||
  case when exists (select 1 from information_schema.tables where table_name='owner_compliance')
       then '✅ var    ' else '⬜ yok    ' end || 'owner_compliance (uyum katmanı)'
;"

say ""
say "▸ 4. 0028 kaç channels satırı silecek?  (aynı owner+type+system → en yenisi kalır)"
CAKISMA=$(q "  select coalesce(sum(adet-1),0) from (
    select count(*) as adet from channels
    group by owner_id, type, coalesce(system_id,'')
    having count(*) > 1) t;" || echo "?")
if [ "$CAKISMA" = "0" ]; then
  say "  ✅ 0 satır — yıkıcı işlem YOK."
else
  say "  ⚠️  $CAKISMA satır silinecek. Devam etmeden önce bunlara bak:"
  q "
    select '     ' || owner_id || ' · ' || type || ' · ' || coalesce(system_id,'(null)')
             || '  → ' || count(*) || ' satır'
      from channels group by owner_id, type, coalesce(system_id,''), owner_id, type, system_id
     having count(*) > 1 limit 20;"
fi

say ""
say "▸ 5. uygulanacak migration'lar"
# ⚠️ BU LİSTE ARTIK ELLE TUTULMUYOR — iki kez elle tutuldu, iki kez geri kaldı:
#    · 2026-08-02: aralık 005[0-5] idi; 0056/0057/0058 dışarıda kalmıştı.
#    · 2026-08-03: aralık 005[0-8] idi; 0059–0071 dışarıda kalmıştı —
#      içlerinde 0070/0071 GÜVENLİK düzeltmeleri de vardı. Yani taze kurulan
#      bir ortam, kiracı sızıntısı AÇIK hâlde ayağa kalkardı.
#
#    Sessiz eksik = en kötü hata. Elle tutulan liste kaçınılmaz olarak geri kalır.
#    Kural artık şu: TABAN'dan büyük/eşit numaralı HER migration alınır.
#    Yeni dosya eklemek için bu script'e dokunmak gerekmez.
TABAN=${TABAN:-0027}
ATLANAN_LISTE="0029 0030 0031 0032 0033 0034 0035 0036 0037 0038 0039 0040 0041 0042 0043"
# ↑ bu aralık BİLEREK dışarıda: 0029–0043 eski şema denemeleriydi, 0044 ile
#   yeniden yazıldılar. Atlanan her numara burada AÇIKÇA yazılır ki
#   "listede yok" ile "bilerek atlandı" birbirine karışmasın.

DOSYALAR=""
for f in $(ls "$MIG"/[0-9][0-9][0-9][0-9]_*.sql 2>/dev/null | sort -V); do
  NUM=$(basename "$f" | cut -c1-4)
  [ "$NUM" \< "$TABAN" ] && continue
  case " $ATLANAN_LISTE " in *" $NUM "*) continue ;; esac
  DOSYALAR="$DOSYALAR$f
"
done
DOSYALAR=$(printf '%s' "$DOSYALAR" | sed '/^$/d')

SAYI=$(printf '%s\n' "$DOSYALAR" | sed '/^$/d' | wc -l | tr -d ' ')
if [ "$SAYI" -eq 0 ]; then
  say "  ⛔ HİÇ migration bulunamadı ($MIG). Yol yanlış olabilir — durduruluyor."
  exit 1
fi
echo "$DOSYALAR" | while read -r f; do [ -n "$f" ] && say "    $(basename "$f")"; done

# son dosyanın numarası ile klasördeki en büyük numara aynı mı? (kapsama kanıtı)
SON_DISK=$(ls "$MIG"/[0-9][0-9][0-9][0-9]_*.sql 2>/dev/null | sed 's#.*/##' | cut -c1-4 | sort -V | tail -1)
SON_LISTE=$(printf '%s\n' "$DOSYALAR" | sed '/^$/d' | tail -1 | sed 's#.*/##' | cut -c1-4)
say ""
say "  $SAYI migration seçildi · diskteki en yeni: $SON_DISK · listedeki en yeni: $SON_LISTE"
if [ "$SON_DISK" != "$SON_LISTE" ]; then
  say "  ⛔ EN YENİ MIGRATION LİSTEDE YOK ($SON_DISK). Sessiz eksik olurdu — durduruluyor."
  exit 1
fi

if [ "$MOD" = "prova" ]; then
  say ""
  say "════════════════════════════════════════════════════════════════"
  say " PROVA BİTTİ — HİÇBİR ŞEY YAZILMADI."
  say ""
  say " Yukarıdakiler doğruysa:   ./supabase/uygula.sh --canli"
  say " Önce staging'de dene.     Yedek noktasını not ettin mi?"
  say "════════════════════════════════════════════════════════════════"
  exit 0
fi

# ── gerçekten uygula ─────────────────────────────────────────────────────────
say ""
say "▸ 6. UYGULANIYOR"
say "  Her migration TEK transaction. Biri patlarsa o migration geri alınır"
say "  ve script durur — yarım uygulanmış migration kalmaz."
say ""
read -r -p "  Yedek noktasını not ettin mi? Devam için 'evet' yaz: " ONAY
[ "$ONAY" = "evet" ] || { say "  iptal edildi."; exit 1; }

HATA=0
echo "$DOSYALAR" | while read -r f; do
  [ -n "$f" ] || continue
  printf '  %-46s ' "$(basename "$f")"
  TMP=$(mktemp)
  if psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --quiet --single-transaction \
       -f "$f" >"$TMP" 2>&1; then
    NOT=$(grep -o 'NOTICE:  [0-9]\{4\} ✅.*' "$TMP" | tail -1)
    echo "✅ ${NOT#NOTICE:  }"
  else
    echo "❌"
    grep -E 'ERROR|HINT|DETAIL' "$TMP" | head -4 | sed 's/^/       /'
    rm -f "$TMP"
    exit 1
  fi
  rm -f "$TMP"
done || HATA=1

if [ "$HATA" -ne 0 ]; then
  say ""
  say "════ DURDURULDU ════"
  say "Patlayan migration kendi transaction'ında geri alındı."
  say "Ondan öncekiler uygulandı ve geçerli. Hatayı düzelt, scripti tekrar çalıştır"
  say "— uygulanmış olanlar idempotent olduğu için yeniden koşmak zararsız."
  exit 1
fi

# ── uygulama sonrası doğrulama ───────────────────────────────────────────────
say ""
say "▸ 7. UYGULAMA SONRASI DOĞRULAMA"
q "
with k(tbl,col) as (values
  ('messages','channel_type'),('messages','provider_id'),
  ('messages','source_address'),('messages','kind'),
  ('leads','last_reply_at'),('leads','last_sent_at'),
  ('leads','instagram_id'),('owners','wa_phone'),('batches','note'))
select '  ' || case when exists (
    select 1 from information_schema.columns
     where table_schema='public' and table_name=k.tbl and column_name=k.col)
  then '✅ ' else '❌ EKSİK ' end || k.tbl||'.'||k.col
from k;"

q "
select '  ' || case when count(*) >= 40 then '✅ ' else '❌ ' end
       || 'ret sözlüğü: ' || count(*) || ' aktif kalıp'
  from optout_keywords where active;"

q "
select '  ' || case when acik then '✅ ' else '⛔ ' end
       || 'gönderim anahtarı: ' || anahtar || ' = ' || acik
  from recla_kill_switch_durum() where anahtar = 'send_enabled';"

# ── 8. MOTOR YÜKLEME — atlanırsa ürün BEYİNSİZ açılır ────────────────────────
# 2026-08-02 canlı koşumda görüldü: veritabanı yeniden kurulduğunda skill_chunks
# BOŞALIYOR. 0057'nin fonksiyonları duruyor ama boş dönüyor; Edge Function
# motoru okuyamayınca sessizce gömülü kurallara düşüyor. Yani ürün "çalışıyor"
# görünür, ama kapıları bilmez. Bu yüzden yükleme kurulumun PARÇASI oldu.
say ""
say "▸ 8. MOTOR YÜKLEME (skill_chunks)"
MOTOR_KOK="${MOTOR_KOK:-$HOME/skill-paket/ai-automation-core}"
PARCA=$(q "select count(*) from skill_chunks c
             where c.version_id = (select id from skill_versions where status='active');" || echo 0)
if [ "${PARCA:-0}" -gt 0 ] 2>/dev/null; then
  say "  ✅ aktif sürümde $PARCA parça var — yükleme gerekmiyor."
elif [ -d "$MOTOR_KOK" ]; then
  say "  ⬜ aktif sürüm boş → yükleniyor: $MOTOR_KOK"
  if command -v node >/dev/null; then
    node "$BURASI/skill-yukle.mjs" "$MOTOR_KOK" --canli 2>&1 | tail -3 | sed 's/^/     /'
  else
    say "  ⚠️  node yok — motor YÜKLENMEDİ. Elle: node supabase/skill-yukle.mjs $MOTOR_KOK --canli"
  fi
else
  say "  ⚠️  motor klasörü bulunamadı: $MOTOR_KOK"
  say "     Ürün AÇILIR ama kapıları bilmez. Yükle:"
  say "       MOTOR_KOK=/yol/ai-automation-core ./supabase/uygula.sh --canli"
fi
q "
select '  ' || case when count(*) > 0 then '✅ ' else '❌ ' end
       || 'motor: ' || count(*) || ' parça · '
       || count(*) filter (where kind='gate') || ' kapı'
  from skill_chunks
 where version_id = (select id from skill_versions where status='active');"

say ""
say "════════════════════════════════════════════════════════════════"
say " UYGULANDI."
say ""
say " ⚠️ GÖNDERİM HÂLÂ KAPALI olabilir — kasıtlı."
say "    send_allowed() şunları ister:"
say "      · owner_compliance dolu (unvan · MERSİS · adres · telefon)"
say "      · iys_brand_code + iys_verified_at dolu   ← İYS kaydı"
say "      · unsub_base_url dolu"
say "      · en az bir KİLİTLİ teklif"
say "    Durumu görmek için:"
say "      select * from send_allowed('<owner_id>');"
say ""
say " Sıradaki: n8n panelinden 8 workflow'u YENİDEN İÇE AKTAR."
say "   Repodaki JSON'lar değişti ama n8n onları otomatik okumaz."
say "════════════════════════════════════════════════════════════════"
