# vaka-geri kurulumu (recla-bilinc#785) · 4 adım

Anahtar sohbete, kayda ve depoya yazılmaz; yalnız müşteriye giden bağlantının `#k=` kısmında ve kasada durur.

1. **Tablo + bucket:** `begin; \i supabase/migrations/0118_vaka_geri_bildirim.sql; commit;` (idempotent). Ön koşul: `DATABASE_URL` (supabase/uygula.sh başlığı).
2. **Anahtar üret ve özetini sırra yaz:**
   ```bash
   K=$(python3 -c 'import secrets;print(secrets.token_urlsafe(32))')
   H=$(printf %s "$K" | shasum -a 256 | cut -d' ' -f1)
   supabase secrets set VAKA_ANAHTARLARI="{\"elifyatirim\":\"$H\"}"
   printf %s "$K" > ~/kasa/vaka-elifyatirim-anahtar.txt   # kasaya; ekrana basma
   ```
3. **Dağıt:** `./supabase/functions/vaka-geri/dagit.sh` (kilit doğrulaması + `supabase functions deploy vaka-geri --no-verify-jwt`).
4. **Bağlantı:** `https://recla.app/vaka/elifyatirim#k=<K>` → yalnız Bekir Bey'e (ve The Reader'a). Anahtarsız açan düğmeleri görmez.

Sınama: `deno test --no-lock supabase/functions/vaka-geri/kapi.test.ts` (4/4) · canlıda `curl -X POST …/vaka-geri/liste -H 'Origin: https://recla.app' -d '{"vaka":"elifyatirim","anahtar":"yanlis…"}'` → 401.
Okuma (Recla tarafı): `select * from vaka_geri_bildirim where vaka='elifyatirim' order by olusturma desc;` — loop her turda okur, yeni onay/ses varsa #785'e yazar.
