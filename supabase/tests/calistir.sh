#!/usr/bin/env bash
# ============================================================================
# RECLA — TAM YIĞIN DOĞRULAMASI
# ============================================================================
# supabase/migrations/ altındaki TÜM migration'ları sıfırdan çalıştırır,
# sonra n8n SQL denetimini, teslim bekçisi sınamasını ve uyum davranış testlerini koşar.
#
#   ./supabase/tests/calistir.sh
#
# Çıkış kodu 0 = her şey yeşil. CI kapısı olarak kullan.
# Kırmızı varsa GÖNDERİM YAPILMAZ — ceza doğuran hatalar bu testlerde yakalanır.
#
# GEREKSİNİM: yerel PostgreSQL 15+ (NULLS NOT DISTINCT için 15, test 16'da koştu)
#   Supabase gerekmez — supabase/tests/00_supabase_shim.sql auth/storage
#   şemalarının asgari hâlini kurar. Shim ÜRETİME GİTMEZ.
#   node (18+): teslim bekçisi sınamasının akış zinciri (akis_zinciri.mjs) için; yoksa o bölüm KIRMIZI.
# ============================================================================
set -uo pipefail

BURASI="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$BURASI/../.." && pwd)"
DB="${RECLA_TEST_DB:-recla_test}"
PGHOST_ARG="${PGHOST_ARG:--h /var/run/postgresql -U postgres}"
PSQL="psql $PGHOST_ARG -v ON_ERROR_STOP=1 --quiet"
LOG="${TMPDIR:-/tmp}/recla-migrate.log"
: > "$LOG"

hata_sayisi=0

calistir() {
  local f="$1" etiket="${2:-$(basename "$1")}"
  [ -f "$f" ] || { printf '  %-46s ⚠️  dosya yok\n' "$etiket"; return 0; }
  printf '  %-46s ' "$etiket"
  local tmp; tmp=$(mktemp)
  if $PSQL -d "$DB" -f "$f" >"$tmp" 2>&1; then
    cat "$tmp" >> "$LOG"
    local not; not=$(grep -o 'NOTICE:  [0-9]\{4\} ✅.*' "$tmp" | tail -1)
    echo "✅ ${not#NOTICE:  }"
    rm -f "$tmp"
  else
    cat "$tmp" >> "$LOG"
    echo "❌"
    hata_sayisi=$((hata_sayisi+1))
    grep -E 'ERROR|HINT|CONTEXT' "$tmp" | head -4 | sed 's/^/     /'
    rm -f "$tmp"
    return 1
  fi
}

echo "▸ veritabanı sıfırlanıyor: $DB"
psql $PGHOST_ARG -q -c "drop database if exists $DB;" >/dev/null 2>&1
psql $PGHOST_ARG -q -c "create database $DB;"          >/dev/null 2>&1

echo "▸ supabase shim (yalnızca test — üretime gitmez)"
calistir "$BURASI/00_supabase_shim.sql" || exit 1

echo "▸ migration'lar"
for f in $(ls "$REPO"/supabase/migrations/*.sql | sort -V); do
  calistir "$f" || exit 1
done

# Shim'deki vault taklidi yalnız 0111'in yüklenebilmesi içindi (vault.decrypted_secrets'a bakan sql işlevi). Teslim bekçisi ve
# webhook sınamaları «Vault YOK» durumunu sınar ve kendi vault.decrypted_secrets tablosunu kurar: taklit göçlerden sonra kalkar.
# (İşlev gövdeleri nesne bağımlılığı sayılmaz; 0111'in işlevleri kalır.)
psql $PGHOST_ARG -q -d "$DB" -c "drop schema if exists vault cascade;" >/dev/null 2>&1

echo
# ── MOTOR YÜKLEME — testin parçası, opsiyon değil ────────────────────────────
# 2026-08-02: bu adım YOKTU. Sonuç: yığın "yeşil" diyordu ama skill_chunks BOŞTU.
# Yani ürün, kapılarını bilmeden yeşil alıyordu. 0057'nin fonksiyonları var
# olduğu için hata da vermiyordu — sessizce boş dönüyordu. En tehlikeli hata tipi.
echo "▸ motor yükleniyor (skill_chunks) — kapılar olmadan yeşil sayılmaz"
MOTOR_KOK="${MOTOR_KOK:-$HOME/skill-paket/ai-automation-core}"
motor_kod=0
if [ -d "$MOTOR_KOK" ] && command -v node >/dev/null; then
  DATABASE_URL="postgres://postgres@/$DB?host=/var/run/postgresql" \
    node "$REPO/supabase/skill-yukle.mjs" "$MOTOR_KOK" --canli 2>&1 | tail -1 | sed 's/^/  /'
else
  echo "  ⚠️  motor klasörü yok ($MOTOR_KOK) — yükleme atlandı"
fi
MOTOR_SAY=$($PSQL -d "$DB" -tAc "select count(*) from skill_chunks
   where version_id = (select id from skill_versions where status='active');" 2>/dev/null || echo 0)
MOTOR_KAPI=$($PSQL -d "$DB" -tAc "select count(*) from skill_chunks
   where kind='gate' and version_id = (select id from skill_versions where status='active');" 2>/dev/null || echo 0)
if [ "${MOTOR_SAY:-0}" -gt 0 ] && [ "${MOTOR_KAPI:-0}" -gt 0 ]; then
  # motor gerçekten SORGULANABİLİYOR mu — tablo dolu olması yetmez
  KAPI_CVP=$($PSQL -d "$DB" -tAc "select count(*) from skill_kapi('offer','3.9');" 2>/dev/null || echo 0)
  if [ "${KAPI_CVP:-0}" -gt 0 ]; then
    echo "  ✅ motor: $MOTOR_SAY parça · $MOTOR_KAPI kapı · §3.9 sorgusu cevap veriyor"
  else
    echo "  ❌ motor yüklü ama SORGULANAMIYOR — skill_kapi('offer','3.9') boş döndü"
    motor_kod=1
  fi
else
  echo "  ❌ motor BOŞ — ürün kapılarını bilmeden açılır"
  motor_kod=1
fi

echo
echo "▸ n8n SQL denetimi (workflow'lar şemaya karşı)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/n8n_sql_denetimi.py" "$DB" | tail -16
n8n_kod=${PIPESTATUS[0]}
echo "▸ cron pencere sınaması (cron-followup 14 gün · cron-retry kutu başına 30/gün; gerçek satırlarla, ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/cron_pencere_sinama.py" "$DB" | tail -16
[ "${PIPESTATUS[0]}" -eq 0 ] || n8n_kod=1

echo
echo "▸ teslim bekçisi sınaması (0077 + Resend akışlarının SQL'i, gerçek satırlarla, ROLLBACK; 35-37 akış zinciri node ister)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/teslim_bekcisi_sinama.py" "$DB" | tail -80
tb_kod=${PIPESTATUS[0]}

echo
echo "▸ enrich-lead sınaması (akışın iki sorgusu, gerçek satırlarla, ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/enrich_lead_sinama.py" "$DB" | tail -16
el_kod=${PIPESTATUS[0]}

echo
echo "▸ kimliksiz webhook onarımı 2 (0110: enrich istek sınırı + resend-inbound Vault imzası, ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/webhook_kimlik_sinama.py" "$DB" | tail -24
wk_kod=${PIPESTATUS[0]}

echo
echo "▸ robot hareketi sınaması (0078 + robot-hareket.json'un SQL'i; Supabase varsayılan yetkileriyle yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_sinama.py" "$DB" | tail -80
rh_kod=${PIPESTATUS[0]}
echo "▸ robot hareketi sahip + konuşma sınaması (0078 + 0082: sürüm 1/2 yazıcı, sahip okuyucusu, özet kısıtı; yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_sahip_sinama.py" "$DB" | tail -80
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "▸ robot hareketi ajan + görünürlük sınaması (0078 + 0082 + 0083: sürüm 3 yazıcı, adımlar, sahte ikinci müşteriyle sızıntı, sayfalı okuyucu; yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_ajan_sinama.py" "$DB" | tail -90
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "▸ robot hareketi sınıf sayaçları sınaması (0078 + 0082 + 0083 + 0088: sürüm 4 yazıcı, ekle-yalnız sayaç, kırmızı paketler, okuyucuda oturum kimliği 0; yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_sinif_sinama.py" "$DB" | tail -60
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "▸ robot hareketi sayaç sınaması (0078 + 0082 + 0083 + 0088 + 0089: sürüm 5 yazıcı, asla azalmayan toplam, küçülen paket REDDİ, anlık + dakika, okuyucuda yol 0; yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_sayac_sinama.py" "$DB" | tail -80
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "▸ robot hareketi sayaç rol sınaması (0089 + 0104: sürüm 6 yazıcı, rol kırılımı = aday şema, çift sayım REDDİ, kaynak.robot yayında 0, yazici 5 aynen; yalıtılmış DB + yığın ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_sayac_rol_sinama.py" "$DB" | tail -80
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "── robot canlı nabız (0091): tek satır · anon yalnız okur · biçim dışı nabız reddi ──"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_canli_nabiz_sinama.py" "$DB" | tail -40
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1
echo "── robot hareket defteri (0103): her araç çağrısı tek satır · silinmez/değişmez · anon yalnız okur · biçim dışı paket reddi ──"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/robot_hareket_defter_sinama.py" "$DB" | tail -40
[ "${PIPESTATUS[0]}" -eq 0 ] || rh_kod=1

echo
echo "▸ onay sistemi sınaması (0095: onaysız 0 · başka kullanıcı 0 · süre · mühür · ikinci tüketim · kill switch · tek onay ayarı; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/onay_sistemi_sinama.py" "$DB" | tail -60
oy_kod=${PIPESTATUS[0]}

echo
echo "▸ parti onayı sınaması (0108: onay kaydı yok 0 · metin onaydan sonra değişti 0 · robot onaylayamaz · onaylı aynı metin 1; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/parti_onay_sinama.py" "$DB" | tail -40
po_kod=${PIPESTATUS[0]}
[ "$po_kod" -eq 0 ] || { echo "  ❌ parti onayı sınaması KIRIK (çıkış $po_kod)"; hata_sayisi=$((hata_sayisi+1)); }

echo
echo "▸ yapay zekâ harcama kapısı sınaması (0102: kill switch · aal2 düğme · yol başına günlük koşu tavanı · işletme/platform \$ · koşu kaydı · eşzamanlılık; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/ai_harcama_sinama.py" "$DB" | tail -50
ai_kod=${PIPESTATUS[0]}
# Kırık genel sayaca da eklenir; #152 rebase'te ai_kod YEŞİL kapısına alındı (blok bütün silinirse set -u kırmızı).
[ "$ai_kod" -eq 0 ] || { echo "  ❌ ai harcama sınaması KIRIK (çıkış $ai_kod)"; hata_sayisi=$((hata_sayisi+1)); }

echo
echo "▸ işletme üyeliği sınaması (0098: patron · çalışan · PCS yönetici · davet; çalışan başka işletmeyi okumaz · patron yetkisi almaz · davetsiz girmez; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/isletme_uyelik_sinama.py" "$DB" | tail -80
uy_kod=${PIPESTATUS[0]}

echo
echo "▸ kullanım rızası sınaması (0099 G19: üç ayrı rıza · metin sürümü · zaman · geri alma; başkasının rızası okunmaz · geri alınan 'verildi' görünmez · geçmiş değişmez; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/kullanim_riza_sinama.py" "$DB" | tail -60
rz_kod=${PIPESTATUS[0]}

echo "▸ teşhis kill switch sınaması (0100: girişsiz/rolsüz açamaz · varsayılan ve satırsız kapalı · platform kapatır açmaz · koşu kaydı; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/teshis_kill_switch_sinama.py" "$DB" | tail -40
tk_kod=${PIPESTATUS[0]}

echo "▸ PCS MONEY IN sınaması (0101: abonelik · ödeme ayrı tablo; patron yalnız durum · patron/çalışan ödeme 0 · IBAN 0 · silme 0 · iz events dışında; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/pcs_abonelik_odeme_sinama.py" "$DB" | tail -70
ab_kod=${PIPESTATUS[0]}

echo "▸ ek motor ödeme tekrarı sınaması (0119: A→B→A «zaten» · kapalı motor eski bildirimle açılmaz · atama sonrası «zaten» · bir ödeme iki işletme açmaz · defter ekle-yalnız · eşzamanlı aynı bildirim; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/motor_odeme_tekrar_sinama.py" "$DB" | tail -40
mo_kod=${PIPESTATUS[0]}

echo "▸ recla-geo köprü sınaması (0105: kiracı yalnız kendi sitesi · onaysız 6/9 RET · koşucu RPC yalnız service_role · çift iş 0; yalıtılmış DB + ROLLBACK)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/geo_kopru_sinama.py" "$DB" | tail -45
gk_kod=${PIPESTATUS[0]}
echo "▸ 0105 ters göç sınaması (0104 → 0105 → geri → 0105: pg_dump fark 0 · veri geri_0105'te; PG_DUMP ortamdan)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/geo_kopru_geri_sinama.py" "$DB" | tail -12
gg_kod=${PIPESTATUS[0]}
echo "▸ 0106 erişim durumu sınaması (patron/koşucu erişim yazımı · geo_is_al erişimleri döndürür · ters göç pg_dump fark 0; PG_DUMP ortamdan)"
PGHOST_ARG="$PGHOST_ARG" RECLA_REPO="$REPO" python3 "$BURASI/geo_erisim_sinama.py" "$DB" | tail -12
ge_kod=${PIPESTATUS[0]}

echo
echo "▸ tanı derin ölçüm sınamaları (0120 hız/alıcı/anılma · 0121 yerel kol · 0122 YouTube kolu + 30 gün temizliği · 0123 başlık kolu; her biri tek işlem + ROLLBACK, son satır 'sinama ✅ n/n')"
td_kod=0
for td in tani_derin_sinama tani_derin_yerel_sinama tani_derin_youtube_sinama tani_derin_baslik_sinama; do
  printf '  %-46s ' "$td"
  td_cikti=$($PSQL -d "$DB" -f "$BURASI/$td.sql" 2>&1); td_rc=$?
  td_son=$(printf '%s\n' "$td_cikti" | grep -o "NOTICE:  ${td}[^[:cntrl:]]*" | tail -1)
  if [ "$td_rc" -eq 0 ] && [ -n "$td_son" ]; then echo "${td_son#NOTICE:  }"
  else echo "❌"; td_kod=1; printf '%s\n' "$td_cikti" | grep -E 'ERROR|HINT|CONTEXT|❌' | head -6 | sed 's/^/     /'; fi
done
[ "$td_kod" -eq 0 ] || hata_sayisi=$((hata_sayisi+1))

echo
echo "▸ uyum ve motor davranış testleri"
$PSQL -d "$DB" -f "$BURASI/uyum_testleri.sql" 2>&1 | sed -n '/RECLA — UYUM/,/TOPLAM/p'
kirmizi=$(psql $PGHOST_ARG -d "$DB" -tAc "select count(*) from _sonuc where not gecti" 2>/dev/null || echo 99)

echo
echo "▸ şema özeti"
$PSQL -d "$DB" -tAc "
  select '  tablo: '||count(*) from information_schema.tables
   where table_schema='public' and table_type='BASE TABLE'
  union all select '  görünüm: '||count(*) from information_schema.views where table_schema='public'
  union all select '  kolon: '||count(*) from information_schema.columns where table_schema='public'
  union all select '  fonksiyon: '||count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public';"

echo
if [ "$hata_sayisi" -eq 0 ] && [ "$n8n_kod" -eq 0 ] && [ "$tb_kod" -eq 0 ] && [ "$el_kod" -eq 0 ] && [ "$wk_kod" -eq 0 ] && [ "$rh_kod" -eq 0 ] && [ "$oy_kod" -eq 0 ] && [ "$po_kod" -eq 0 ] && [ "$uy_kod" -eq 0 ] && [ "$rz_kod" -eq 0 ] && [ "$tk_kod" -eq 0 ] && [ "$ab_kod" -eq 0 ] && [ "$mo_kod" -eq 0 ] && [ "$gk_kod" -eq 0 ] && [ "$gg_kod" -eq 0 ] && [ "$ge_kod" -eq 0 ] && [ "$ai_kod" -eq 0 ] && [ "${kirmizi:-99}" -eq 0 ] && [ "$motor_kod" -eq 0 ]; then
  echo "════ TÜM YIĞIN YEŞİL ════  (motor dahil: $MOTOR_SAY parça · $MOTOR_KAPI kapı)"
  exit 0
else
  echo "════ KIRIK ════  migration: $hata_sayisi · n8n: $n8n_kod · teslim bekçisi: $tb_kod · enrich-lead: $el_kod · webhook kimlik: $wk_kod · robot hareketi: $rh_kod · onay sistemi: $oy_kod · parti onayı: $po_kod · işletme üyeliği: $uy_kod · kullanım rızası: $rz_kod · teşhis kill switch: $tk_kod · PCS MONEY IN: $ab_kod · motor ödeme: $mo_kod · ai harcama: $ai_kod · kırmızı test: ${kirmizi:-?} · motor: $motor_kod"
  echo "log: $LOG"
  exit 1
fi
