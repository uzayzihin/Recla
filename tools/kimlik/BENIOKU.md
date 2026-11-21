# tools/kimlik · M-K Kimlik motoru araçları (O5 İçerik makinesi, recla-bilinc#792)

Girdi: tek adres (Instagram profili ya da site). Çıktı: Higgsfield Soul ID'ye hazır, yalnız hedef kişinin 20–80 karesi.
Dayanak: AA · Loops For Agentic Systems (lX9YlG3M) «That's the only data you have to send in that web hook. This system will do the rest.» · AI Creative · AI UGC - No Face No Case (01KZBXEP3FYPPVY08W0R3WX24E) «IT CANNOT MAINTAIN A CONSISTENT IDENTITY LOCKED CHARACTER». Ayrıntı: MIMARI.md.

| Probot | Tool | Komut |
|---|---|---|
| P1 Toplayıcı | `tarayici-ig-topla.js` (yerleşik tarayıcı, instagram.com) + `al.html` + `alici.py` (yerel alıcı :8793) | `python3 -I alici.py` → tarayıcıda betik |
| P1 Toplayıcı | `site_topla.py` | `python3 -I site_topla.py https://site/ <çıktı>` |
| P2 Yüz seçici | `yuzbul.swift` (Apple Vision) | `swiftc -O yuzbul.swift -o yuzbul && ./yuzbul <gelen> <kirp> <ref.jpg>` |
| P2 Yüz seçici | `tabaka.py` (numaralı tabaka; kimlik gözle/denetçi ile) | `python3 -I tabaka.py <kirp> tabaka.png 100 120` |
| P3 Soul ID | `paket.py` (1024 px, ~2 MB partiler) + `al.html?mod=yuk&parti=N` + `tarayici-higgsfield-ekle.js` + `tarayici-higgsfield-temizle.js` | parti parti; sonunda Characters › New › ad › **Create (kredi kapısı)** |
| P5 denetim | `ciz.py` (SVG → PNG, kapak yaması ve tabaka) | `python3 -I ciz.py girdi.svg çıktı.png G Y` |

Ölçülen tuzaklar (21 Kas, Elif):
- Referans fotoğrafla yüz kayar; Soul ID şart.
- Vision feature print kimliği ayırmıyor; seçim gözle ya da denetçiyle yapılır.
- Instagram iç API'si izin denetiminden geçmiyor; yalnız açık gömme sayfası kullanılır.
- Kurumsal site haberleri çoğunlukla başkası; 360 fotoğraftan 2 kare çıktı.
- Higgsfield yükleme alanı partiler arası kalıcı; önce temizle.
- 600 px «Bad», 1024 px «Perfect».
- «Create» (kredi) izin denetiminde insana kalıyor.
