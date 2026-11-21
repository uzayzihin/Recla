# vaka-geri kurulumu (recla-bilinc#785) · 21 Kas 2026 kuruldu

Anahtar sohbete, kayda ve depoya yazılmaz; yalnız müşteriye giden bağlantının `#k=` kısmında ve `~/.recla-kasa/vaka-<vaka>-anahtar.txt` (recla.app, 600) dosyasında durur. Veritabanında yalnız SHA-256 özeti (`vaka_anahtar`).

Yol (bu Mac, recla.app kullanıcısı; Supabase CLI gerekmez): Management API + kasadaki `supabase-access-token.rtf` (kapsam: database/query + functions; secrets yazma YOK → özet sır yerine tabloda).
1. **Göç:** `0118_vaka_geri_bildirim.sql` gövdesi → `POST https://api.supabase.com/v1/projects/<ref>/database/query` (idempotent).
2. **Dağıtım:** `POST …/v1/projects/<ref>/functions/deploy?slug=vaka-geri` multipart: metadata `{"entrypoint_path":"index.ts","import_map_path":"deno.json","name":"vaka-geri","verify_jwt":false}` + index.ts, kapi.ts, deno.json.
3. **Anahtar:** `python3 -c 'import secrets;print(secrets.token_urlsafe(32),end="")' > ~/.recla-kasa/vaka-<vaka>-anahtar.txt` (ekrana basma) → `insert into vaka_anahtar (vaka, ozet) values ('<vaka>', '<sha256>') on conflict (vaka) do update set ozet=excluded.ozet`.
4. **Bağlantı:** `https://recla.app/vaka/<vaka>#k=<anahtar>` yalnız müşteriye ve The Reader'a.

Canlı sınama (21 Kas, elifyatirim): yabancı köken 403 · yanlış anahtar 401 · OPTIONS izin başlığı yalnız recla.app · /onay 201 · /ses 201 · text/html 415 · /liste ses için imzalı bağlantıyla döner. Sınama satırları ve sınama sesi silindi (tablo 0, bucket 0 nesne).
Okuma (loop): `select * from vaka_geri_bildirim where vaka='elifyatirim' order by olusturma desc;`
