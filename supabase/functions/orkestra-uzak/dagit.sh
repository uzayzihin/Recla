#!/usr/bin/env bash
# orkestra-uzak dağıtımının TEK yolu (recla-bilinc#606 ORTA-3). Supabase paketleyicisi deno.json'daki lock.frozen'u
# yok sayabilir; bu yüzden kilit burada, dağıtımdan önce, açıkça doğrulanır. Kilitsiz ya da uyuşmayan kilitle dağıtım yok.
set -euo pipefail
cd "$(dirname "$0")"
# Supabase CLI fonksiyonu proje kökünden arar; fonksiyon klasöründen çağrılınca index.ts yanlış kökte aranıp 400 ile düşer
# (recla-bilinc#839, 30 Kas 2026). Kök bu betiğin üç üstü: <kök>/supabase/functions/orkestra-uzak.
kok="$(cd ../../.. && pwd)"

hata() { echo "HATA: $*" >&2; exit 1; }

[ -f "$kok/supabase/functions/orkestra-uzak/index.ts" ] || hata "proje kökü bulunamadı ($kok)."

[ -f deno.json ] || hata "deno.json yok."
[ -f deno.lock ] || hata "deno.lock yok. KURULUM.md adım 4: 'brew install deno' sonra 'deno install --frozen=false --entrypoint index.ts' ile üret, gözden geçirip depoya işle."

# deno.json'daki her npm:/jsr: sürümü kilitte geçmeli (sürüm değişip kilit eskiyse dağıtım düşer).
sayi=0
while IFS= read -r spec; do
  [ -n "$spec" ] || continue
  grep -qF "\"$spec\"" deno.lock || hata "deno.lock, deno.json'daki '$spec' ile uyuşmuyor. Kilidi yeniden üretin (KURULUM.md adım 4)."
  sayi=$((sayi + 1))
done < <(grep -oE '"(npm|jsr):[^"]+"' deno.json | tr -d '"')
[ "$sayi" -gt 0 ] || hata "deno.json'da sürümlü (npm:/jsr:) bağımlılık bulunamadı."

command -v deno >/dev/null 2>&1 || hata "deno kurulu değil. KURULUM.md adım 4: 'brew install deno'."
command -v supabase >/dev/null 2>&1 || hata "supabase komutu yok (Supabase CLI kurulu ve giriş yapılmış olmalı)."

deno cache --lock=deno.lock --frozen index.ts || hata "deno cache --frozen düştü: kilit bağımlılıkla uyuşmuyor, dağıtım yapılmadı."
exec supabase functions deploy orkestra-uzak --no-verify-jwt --workdir "$kok"
