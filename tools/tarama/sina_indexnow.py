#!/usr/bin/env python3
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import indexnow as i
h = 0
for yol, b in [("index.html", "https://recla.app/"), ("sss/index.html", "https://recla.app/sss"), ("cevap/x/index.html", "https://recla.app/cevap/x"),
               ("kvkk.html", "https://recla.app/kvkk"), ("_yayin/index.htm", None), ("tools/a.html", None), ("assets/x.css", None)]:
    if i.dosya_adres(yol) != b: print("HATA", yol, i.dosya_adres(yol)); h += 1
harita = i.sitemap_adresleri("<urlset><url><loc>https://recla.app/</loc></url><url><loc>https://recla.app/sss</loc></url></urlset>")
if i.secili(["sss/index.html", "gizli/index.html", "index.html"], harita) != ["https://recla.app/", "https://recla.app/sss"]: print("HATA seçim"); h += 1
if "https://recla.app/gizli" in i.secili(["gizli/index.html"], harita): print("HATA sitemap dışı adres bildirildi"); h += 1
if i.main(["--once", "0000000000000000000000000000000000000000", "--sonra", "HEAD"]) != 0: print("HATA ilk push"); h += 1
if i.main(["--once", "deadbeef" * 5, "--sonra", "HEAD", "--kuru"]) != 0: print("HATA force-push sha'sı çöktü"); h += 1
print("sınama:", "YEŞİL" if h == 0 else f"KIRMIZI {h}"); sys.exit(1 if h else 0)
