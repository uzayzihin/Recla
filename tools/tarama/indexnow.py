#!/usr/bin/env python3
"""IndexNow bildirici · #795 madde 3 · yayın sonrası değişen sayfaları arama motorlarına bildirir.

Kaynak İzi: [tgbi10vb #19] «Push updates with IndexNow» (vaka #743 satırı; ilk elle gönderim 21 Kas, 57 adres, HTTP 200).
Kullanım: python3 tools/tarama/indexnow.py --once <git sha> --sonra <git sha> [--kuru]
  Değişen .html dosyaları → recla.app adresleri (cleanUrls) → canlı sitemap ile kesişim → api.indexnow.org.
Gönderilen yalnız bizim adreslerimizdir; kişisel veri yok. Değişen adres yoksa hiçbir şey göndermez.
"""
import argparse, json, re, subprocess, sys, urllib.request

KOK = "https://recla.app"
ANAHTAR = "c461ebc8a50aa3991960949a9c980e14"

def dosya_adres(yol):
    """index.html → /dizin · foo.html → /foo · html olmayan → None."""
    if not yol.endswith(".html") or yol.startswith(("_", ".", "test/", "tools/", "node_modules/")):
        return None
    yol = yol[:-5]
    if yol == "index": return KOK + "/"
    if yol.endswith("/index"): yol = yol[:-6]
    return KOK + "/" + yol

def sitemap_adresleri(metin):
    return set(m.strip() for m in re.findall(r"<loc>([^<]+)</loc>", metin))

def secili(degisen, harita):
    adr = {dosya_adres(d) for d in degisen} - {None}
    return sorted(a for a in adr if a in harita or a.rstrip("/") in harita)

def main(argv=None):
    p = argparse.ArgumentParser(); p.add_argument("--once", required=True); p.add_argument("--sonra", required=True); p.add_argument("--kuru", action="store_true")
    a = p.parse_args(argv)
    if set(a.once) == {"0"}:
        print("ilk push (önceki sha yok): bildirim yok"); return 0
    r = subprocess.run(["git", "diff", "--name-only", a.once, a.sonra], capture_output=True, text=True)
    if r.returncode != 0:  # force-push: önceki sha geçmişte yok → son commit'e düş
        print(f"uyarı: {a.once[:8]} bulunamadı ({r.stderr.strip()[:80]}); {a.sonra}~1 ile karşılaştırılıyor")
        r = subprocess.run(["git", "diff", "--name-only", a.sonra + "~1", a.sonra], capture_output=True, text=True)
        if r.returncode != 0:
            print("uyarı: fark alınamadı, bildirim yok"); return 0
    degisen = r.stdout.split()
    harita = sitemap_adresleri(urllib.request.urlopen(urllib.request.Request(KOK + "/sitemap.xml", headers={"User-Agent": "Recla indexnow"}), timeout=20).read().decode())
    adresler = secili(degisen, harita)
    print(f"değişen dosya {len(degisen)} · bildirilecek adres {len(adresler)}")
    for x in adresler: print(" ", x)
    if not adresler or a.kuru: return 0
    govde = json.dumps({"host": "recla.app", "key": ANAHTAR, "keyLocation": f"{KOK}/{ANAHTAR}.txt", "urlList": adresler[:10000]}).encode()
    istek = urllib.request.Request("https://api.indexnow.org/indexnow", data=govde, headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(istek, timeout=30) as y:
        print("IndexNow HTTP", y.status)
        return 0 if y.status in (200, 202) else 1

if __name__ == "__main__":
    sys.exit(main())
