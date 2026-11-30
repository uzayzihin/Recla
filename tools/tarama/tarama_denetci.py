#!/usr/bin/env python3
"""Tarama denetçisi · #795 · insan kapısı → makine (#793).

Dayanak: AA · WEO 332 (04) Robots & Sitemap · #21984 «By the end, you will have a repeatable
pre/post-deployment crawl-control workflow for any new website section.» · bitti ölçütü #22040
«Priority pages are crawlable, sitemap entries are clean, and duplicate variants point to one preferred URL».

Tek komut: python3 tarama_denetci.py [--taban https://recla.app] [--json cikti.json]
Yayın öncesi Vercel önizleme adresine, yayın sonrası canlıya koşturulur. Yalnız GET/HEAD okur.

Denetimler: robots.txt çekilir · sitemap XML geçerli · her <loc>: URL politikası (https, www'siz, küçük harf,
sonda / yok, parametre yok) · robots izin veriyor · 200 ve yönlendirme yok · noindex yok · canonical = loc ·
başlık 50-60 (uyarı, WEO 330) · og:image 200 · çeşitler (www, http, sonda /) tek adrese yönleniyor.
Çıkış kodu: hata varsa 1, yalnız uyarı varsa 0.

Üye iş ortağı siteleri (#834): sitemap indeksi (<sitemapindex>) alt sitemap'leriyle taranır (en çok ALT_EN_COK),
3xx sitemap izlenir ama uyarı olur, robots'taki Sitemap satırları da denenir. URL politikası Recla'nındır:
--politika recla|yok · varsayılan recla.app tabanında (ya da recla.app adresli loc'ta) recla, başka tabanda yok.
"""
import argparse, html as _html, json, re, sys, urllib.request, urllib.error, urllib.robotparser, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, urljoin

UA = "Mozilla/5.0 (Recla tarama-denetci)"

class _YonlendirmeYok(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None

_ACICI = urllib.request.build_opener(_YonlendirmeYok)

def getir(url, zaman=20):
    """(durum, başlıklar dict küçük harf, gövde str, konum) · yönlendirme izlenmez."""
    try:
        y = _ACICI.open(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=zaman)
        return y.status, {k.lower(): v for k, v in y.headers.items()}, y.read(800_000).decode("utf-8", "replace")
    except urllib.error.HTTPError as h:
        return h.code, {k.lower(): v for k, v in (h.headers or {}).items()}, ""
    except Exception as e:
        return 0, {}, str(e)

ALT_EN_COK = 20

def _izle(url, getirici, U, yer, adim=3):
    """3xx'i en çok `adim` kez izler; her yönlendirme uyarıdır. (durum, gövde, son adres)"""
    for _ in range(adim + 1):
        d, bas, gov = getirici(url)
        if d not in (301, 302, 303, 307, 308) or not bas.get("location"): return d, gov, url
        yeni = urljoin(url, bas["location"]); U(yer, f"sitemap yönlendiriliyor ({d} → {yeni})"); url = yeni
    return d, gov, url

def _cocuklar(agac, ad):
    return [l.text.strip() for u in agac if u.tag.endswith("}" + ad) or u.tag == ad
            for l in u if (l.tag.endswith("}loc") or l.tag == "loc") and l.text]

def sitemap_topla(kok, robots, getirici, H, U, en_cok):
    """/sitemap.xml (yoksa robots Sitemap satırları) → loc listesi; indeksse alt sitemap'ler toplanır."""
    adaylar = [kok + "/sitemap.xml"] + [a for a in re.findall(r"(?im)^sitemap:\s*(\S+)", robots) if a.rstrip("/") != kok + "/sitemap.xml" and not urlsplit(a).netloc == "recla.app" != urlsplit(kok).netloc]
    for i, aday in enumerate(adaylar):
        yer = "/sitemap.xml" if i == 0 else aday
        d, sm, son = _izle(aday, getirici, U, yer)
        if d != 200:
            if i == len(adaylar) - 1: H(yer, f"durum {d}")
            else: U(yer, f"durum {d}; robots Sitemap satırı deneniyor")
            continue
        try: agac = ET.fromstring(sm.encode("utf-8"))
        except ET.ParseError as e: H(yer, f"XML geçersiz: {e}"); return []
        if not agac.tag.endswith("sitemapindex"): return _cocuklar(agac, "url")
        alt = list(dict.fromkeys(_cocuklar(agac, "sitemap"))); locs = []
        U(yer, f"sitemap indeksi: {len(alt)} alt sitemap")
        if len(alt) > ALT_EN_COK: U(yer, f"yalnız ilk {ALT_EN_COK} alt sitemap okunur")
        for a in alt[:ALT_EN_COK]:
            if len(set(locs)) >= en_cok: break
            hedef = kok + urlsplit(a).path if urlsplit(a).netloc == "recla.app" != urlsplit(kok).netloc else a
            da, ag, _ = _izle(hedef, getirici, U, a)
            if da != 200: H(a, f"alt sitemap durum {da}"); continue
            try: locs += _cocuklar(ET.fromstring(ag.encode("utf-8")), "url")
            except ET.ParseError as e: H(a, f"alt sitemap XML geçersiz: {e}")
        return locs
    return []

def politika(loc, kok):
    s = urlsplit(loc); sorun = []
    if s.scheme != "https": sorun.append("https değil")
    if s.netloc.startswith("www."): sorun.append("www'li")
    if s.netloc != urlsplit(kok).netloc: sorun.append("başka alan adı")
    if s.path != s.path.lower(): sorun.append("büyük harf")
    if len(s.path) > 1 and s.path.endswith("/"): sorun.append("sonda /")
    if s.query or s.fragment: sorun.append("parametre/parça")
    return sorun

def _etiketler(gov, ad):
    """<meta …>/<link …> etiketlerinin öznitelikleri, sıradan bağımsız (denetim bulgusu 2)."""
    for m in re.finditer(r"<%s\b([^>]*)>" % ad, gov, re.I):
        yield {k.lower(): _html.unescape(v1 if v1 is not None else v2)
               for k, v1, v2 in re.findall(r'([\w:-]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\')', m.group(1))}

def sayfa_denetle(loc, gov, bas, onizleme=False):
    hata, uyari = [], []
    if "noindex" in bas.get("x-robots-tag", "").lower():
        (uyari if onizleme else hata).append("X-Robots-Tag noindex" + (" (önizleme)" if onizleme else ""))
    metalar = list(_etiketler(gov, "meta"))
    for m in metalar:
        if m.get("name", "").lower() in ("robots", "googlebot", "bingbot") and "noindex" in m.get("content", "").lower():
            hata.append(f"meta {m.get('name')} noindex")
    can = [l.get("href") for l in _etiketler(gov, "link") if "canonical" in l.get("rel", "").lower().split()]
    if not can: hata.append("canonical yok")
    elif len(set(can)) > 1: hata.append(f"birden çok canonical {can}")
    elif can[0].rstrip("/") != loc.rstrip("/"): hata.append(f"canonical ≠ loc ({can[0]})")
    t = re.search(r"<title\b[^>]*>(.*?)</title>", gov, re.S | re.I)
    if not t: hata.append("başlık yok")
    else:
        n = len(re.sub(r"\s+", " ", _html.unescape(t.group(1))).strip())
        if not 50 <= n <= 60: uyari.append(f"başlık {n} karakter (50-60)")
    og = next((m.get("content") for m in metalar if m.get("property", "").lower() == "og:image" and m.get("content")), None)
    if not og: uyari.append("og:image yok")
    return hata, uyari, (urljoin(loc, og) if og else None)

def denetle(kok, getirici=getir, en_cok=400, pol=None):
    kok = kok.rstrip("/"); rapor = {"taban": kok, "hata": [], "uyari": [], "sayfa": 0}
    H = lambda yer, ne: rapor["hata"].append({"yer": yer, "ne": ne})
    U = lambda yer, ne: rapor["uyari"].append({"yer": yer, "ne": ne})
    d, _, robots = getirici(kok + "/robots.txt")
    if d != 200: H("/robots.txt", f"durum {d}"); robots = ""
    rp = urllib.robotparser.RobotFileParser(); rp.parse(robots.splitlines())
    if robots and not re.search(r"(?im)^sitemap:\s*\S+", robots): U("/robots.txt", "Sitemap satırı yok")
    locs = sitemap_topla(kok, robots, getirici, H, U, en_cok)
    if len(locs) != len(set(locs)): H("/sitemap.xml", "yinelenen loc")
    if len(locs) > 1000: U("/sitemap.xml", "1000+ adres: sitemap indeksi (WEO 332 #22001)")
    locs = list(dict.fromkeys(locs))
    if len(locs) > en_cok: U("/sitemap.xml", f"{len(locs)} adresten yalnız ilk {en_cok} tarandı (--en-cok)")
    locs = locs[:en_cok]; rapor["sayfa"] = len(locs)
    onizleme = urlsplit(kok).netloc != "recla.app"
    if onizleme: U(kok, "önizleme tabanı: www/http/sonda / çeşit denetimi yalnız canlıda koşar")
    recla_taban = urlsplit(kok).netloc == "recla.app"
    if pol is None and not recla_taban and not any(urlsplit(l).netloc == "recla.app" for l in locs): U(kok, "kiracı tabanı: Recla URL politikası uygulanmadı (--politika recla ile açılır)")
    og_gorulen = set()
    def tek(loc):
        sonuc = []
        if pol == "recla" or (pol is None and (recla_taban or urlsplit(loc).netloc == "recla.app")):
            for p in politika(loc, kok if "recla.app" not in loc else "https://recla.app"): sonuc.append(("h", loc, "politika: " + p))
        if not rp.can_fetch("*", loc): sonuc.append(("h", loc, "robots engelliyor ama sitemap'te"))
        hedef = kok + urlsplit(loc).path if urlsplit(loc).netloc != urlsplit(kok).netloc else loc
        dd, bas, gov = getirici(hedef)
        if dd != 200: sonuc.append(("h", loc, f"durum {dd}" + (f" → {bas.get('location')}" if bas.get("location") else "")))
        else:
            h, u, og = sayfa_denetle(loc, gov, bas, onizleme)
            sonuc += [("h", loc, x) for x in h] + [("u", loc, x) for x in u]
            if og: sonuc.append(("og", loc, og))
        return sonuc
    with ThreadPoolExecutor(8) as hav:
        for sonuc in hav.map(tek, locs):
            for tur, yer, ne in sonuc:
                if tur == "h": H(yer, ne)
                elif tur == "u": U(yer, ne)
                else: og_gorulen.add(ne)
    for og in sorted(og_gorulen):
        hedef = kok + urlsplit(og).path if onizleme and urlsplit(og).netloc == "recla.app" else og
        if getirici(hedef)[0] != 200: H(og, "og:image 200 değil")
    # çeşitler tek adrese yönlenmeli (yalnız kanonik alan adında)
    if urlsplit(kok).netloc == "recla.app" and locs:
        ornek = next((l for l in locs if urlsplit(l).path not in ("", "/")), locs[0])
        yol = urlsplit(ornek).path
        for cesit in ("https://www.recla.app" + yol, "http://recla.app" + yol, "https://recla.app" + yol + "/"):
            dd, bas, _ = getirici(cesit)
            hedef = urljoin(cesit, bas.get("location", ""))  # göreli Location da kabul
            if dd not in (301, 308) or hedef != "https://recla.app" + yol:
                H(cesit, f"çeşit tek adrese yönlenmiyor (durum {dd}, {bas.get('location')})")
    return rapor

def main(argv=None, getirici=getir):
    p = argparse.ArgumentParser(); p.add_argument("--taban", default="https://recla.app"); p.add_argument("--json"); p.add_argument("--en-cok", type=int, default=400)
    p.add_argument("--politika", choices=("recla", "yok"), help="URL politikası; varsayılan: recla.app tabanında recla, başkasında yok")
    a = p.parse_args(argv)
    r = denetle(a.taban, getirici, a.en_cok, a.politika)
    print(f"# Tarama denetimi · {r['taban']} · {r['sayfa']} sayfa · hata {len(r['hata'])} · uyarı {len(r['uyari'])}\n")
    for tur in ("hata", "uyari"):
        if r[tur]:
            print(f"## {tur}\n| yer | ne |\n|---|---|")
            for s in r[tur]: print(f"| {s['yer']} | {s['ne']} |")
            print()
    if a.json: json.dump(r, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return 1 if r["hata"] else 0

if __name__ == "__main__":
    sys.exit(main())
