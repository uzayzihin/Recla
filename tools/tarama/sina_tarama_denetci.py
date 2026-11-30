#!/usr/bin/env python3
"""Ağsız sınama: temiz site 0 hata; bilinçli bozulmuş site her hatayı yakalamalı (RET)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tarama_denetci as t

def sayfa(loc, baslik="Recla · probot ile işletmeni büyüten sistem, anında teşhis", noindex=False, can=None):
    return (f'<title>{baslik}</title><link rel="canonical" href="{can or loc}">'
            + ('<meta name="robots" content="noindex">' if noindex else "")
            + '<meta property="og:image" content="https://recla.app/og.png">')

def site(bozuk=False):
    R = "https://recla.app"
    locs = [R + "/", R + "/sss", R + "/cevap/a"]
    if bozuk: locs += [R + "/Buyuk", R + "/gizli", R + "/sonda/", R + "/sss"]
    sm = "<?xml version='1.0'?><urlset xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'>" + "".join(f"<url><loc>{l}</loc></url>" for l in locs) + "</urlset>"
    robots = "User-agent: *\nDisallow: /gizli\nSitemap: https://recla.app/sitemap.xml\n"
    def g(url):
        if url == R + "/robots.txt": return 200, {}, robots
        if url == R + "/sitemap.xml": return 200, {}, sm
        if url == R + "/og.png": return 200, {}, ""
        if url.startswith("https://www.recla.app") or url.startswith("http://recla.app"):
            return 308, {"location": R + url.split("recla.app", 1)[1]}, ""
        if url.endswith("/") and url != R + "/":
            return 308, {"location": url.rstrip("/")}, ""
        if bozuk and url == R + "/cevap/a": return 200, {}, sayfa(url, noindex=True)
        if bozuk and url == R + "/sss": return 200, {}, sayfa(url, can=R + "/baska", baslik="kısa")
        return 200, {}, sayfa(url)
    return g

hata = 0
r = t.denetle("https://recla.app", site(False))
if r["hata"]: print("HATA temiz site hata verdi:", r["hata"]); hata += 1
r = t.denetle("https://recla.app", site(True))
metin = json_str = str(r["hata"])
for beklenen in ("yinelenen loc", "büyük harf", "robots engelliyor", "sonda /", "robots noindex", "canonical ≠ loc"):
    if beklenen not in metin: print("HATA yakalanmadı:", beklenen); hata += 1
if not any("başlık" in u["ne"] for u in r["uyari"]): print("HATA kısa başlık uyarısı yok"); hata += 1
if t.main(["--taban", "https://recla.app"], getirici=site(True)) != 1: print("HATA bozuk sitede çıkış 1 değil"); hata += 1

# Denetim bulguları (21 Kas) için regresyon
b = t.sayfa_denetle("https://recla.app/x", '<title>x</title><meta content="noindex" name="robots"><link href="https://recla.app/x" rel="canonical">', {})
if not any("noindex" in x for x in b[0]): print("HATA ters sıralı noindex yakalanmadı"); hata += 1
if "og:image yok" not in b[1]: print("HATA eksik og:image uyarısı yok"); hata += 1
b = t.sayfa_denetle("https://recla.app/x", '<title>x</title><meta name="googlebot" content="noindex"><link rel="canonical" href="https://recla.app/x"><meta content="/og.png" property="og:image">', {})
if not any("googlebot" in x for x in b[0]): print("HATA googlebot noindex yakalanmadı"); hata += 1
if b[2] != "https://recla.app/og.png": print("HATA göreli og:image çözülmedi", b[2]); hata += 1
g0 = site(False)
def yanlis_yon(url):
    if url.startswith("https://www.recla.app"): return 308, {"location": url}, ""
    return g0(url)
r = t.denetle("https://recla.app", yanlis_yon)
if not any("çeşit" in x["ne"] for x in r["hata"]): print("HATA www→www yönlendirmesi yeşil geçti"); hata += 1
r = t.denetle("https://onizleme.vercel.app", lambda u: g0(u.replace("https://onizleme.vercel.app", "https://recla.app")))
if not any("önizleme" in x["ne"] for x in r["uyari"]): print("HATA önizlemede çeşit atlaması sessiz"); hata += 1

# Üye iş ortağı siteleri (#834): sitemap indeksi, yönlendirme, kiracı politikası
K = "https://kiraci.example"
def kiraci(indeks=True, yonlu=False, robots_sm=False):
    alt = [K + "/post-sitemap.xml", K + "/page-sitemap.xml"]
    def g(url):
        if url == K + "/robots.txt": return 200, {}, "User-agent: *\n" + (f"Sitemap: {K}/sm-gercek.xml\n" if robots_sm else "")
        if url == K + "/sitemap.xml":
            if yonlu: return 302, {"location": "/sitemap_index.xml"}, ""
            if robots_sm: return 404, {}, ""
        if url in (K + "/sitemap.xml", K + "/sitemap_index.xml", K + "/sm-gercek.xml"):
            if indeks: return 200, {}, "<sitemapindex xmlns='http://www.sitemaps.org/schemas/sitemap/0.9'>" + "".join(f"<sitemap><loc>{a}</loc></sitemap>" for a in alt) + "</sitemapindex>"
            return 200, {}, f"<urlset><url><loc>{K}/tek/</loc></url></urlset>"
        if url in alt:
            ad = url.rsplit("/", 1)[1].split("-")[0]
            return 200, {}, "<urlset>" + "".join(f"<url><loc>{K}/{ad}-{i}/</loc></url>" for i in range(3)) + "</urlset>"
        if url == K + "/og.png": return 200, {}, ""
        return 200, {}, sayfa(url).replace("https://recla.app/og.png", K + "/og.png")
    return g
r = t.denetle(K, kiraci())
if r["sayfa"] != 6 or r["hata"]: print("HATA indeks alt sitemap'leri toplanmadı", r["sayfa"], r["hata"]); hata += 1
if not any("sitemap indeksi: 2" in u["ne"] for u in r["uyari"]): print("HATA indeks uyarısı yok"); hata += 1
if not any("politikası uygulanmadı" in u["ne"] for u in r["uyari"]): print("HATA kiracı politika uyarısı yok"); hata += 1
r = t.denetle(K, kiraci(), en_cok=2)
if r["sayfa"] != 2: print("HATA --en-cok indekste aşıldı", r["sayfa"]); hata += 1
r = t.denetle(K, kiraci(yonlu=True))
if r["sayfa"] != 6 or not any("yönlendiriliyor (302" in u["ne"] for u in r["uyari"]): print("HATA 302 sitemap izlenmedi/uyarılmadı", r); hata += 1
if any("durum 302" in h["ne"] for h in r["hata"]): print("HATA 302 sitemap hata sayıldı"); hata += 1
r = t.denetle(K, kiraci(indeks=False, robots_sm=True))
if r["sayfa"] != 1 or r["hata"]: print("HATA robots Sitemap satırına düşülmedi", r); hata += 1
r = t.denetle(K, kiraci(indeks=False, robots_sm=True), pol="recla")
if not any("politika: sonda /" in h["ne"] for h in r["hata"]): print("HATA --politika recla kiracıda uygulanmadı"); hata += 1
if t.main(["--taban", K], getirici=kiraci()) != 0: print("HATA kiracı sitesi temizken çıkış 0 değil"); hata += 1
if t.main(["--taban", K, "--politika", "recla"], getirici=kiraci()) != 1: print("HATA --politika recla bayrağı çalışmadı"); hata += 1
print("sınama:", "YEŞİL" if hata == 0 else f"KIRMIZI {hata}")
sys.exit(1 if hata else 0)
