# -*- coding: utf-8 -*-
"""Supervise sitesi · 'önce' ölçümü (yalnız GET, JavaScript çalıştırılmadan) → tools/kur/pilot-panel/site-<zaman>.json

    python3 tools/kur/pilot_panel_site.py            # ölçer, yeni dosya yazar, yolu basar
    python3 tools/kur/pilot_panel_site.py --kuru     # ölçer, yazmaz (çıktı ekrana)

Tanımlar 24 Eyl ölçümüyle aynı (Bilinc/recla/kararlar-24eyl/pilot-paneli/olcum-supervise-once-24eyl.json):
site haritasındaki her adres · başlık · açıklama · og:title · og:image · twitter:card · canonical · JSON-LD · html lang · ilk h1 (ana sayfa).
Ölçüm nesnesi Supervise'ın açık sitesidir; kişisel veri toplanmaz (sayfa gövdesi saklanmaz, yalnız sayım ve etiket değerleri).
"""
import datetime
import html
import json
import pathlib
import re
import ssl
import sys
import urllib.request

KOK = "https://supervise.com.tr"
CIKTI = pathlib.Path(__file__).resolve().parent / "pilot-panel"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"


def al(url, bas=False):
    req = urllib.request.Request(url, method="HEAD" if bas else "GET", headers={"User-Agent": UA})

    class Yonsuz(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None
    op = urllib.request.build_opener(Yonsuz, urllib.request.HTTPSHandler(context=ssl.create_default_context()))
    try:
        r = op.open(req, timeout=30)
        return r.status, r.headers, (b"" if bas else r.read())
    except urllib.error.HTTPError as e:
        return e.code, e.headers, b""


def meta(doc, ad, oz="name"):
    m = re.search(r'<meta[^>]*%s="%s"[^>]*content="([^"]*)"' % (oz, re.escape(ad)), doc) or \
        re.search(r'<meta[^>]*content="([^"]*)"[^>]*%s="%s"' % (oz, re.escape(ad)), doc)
    return html.unescape(m.group(1)) if m else None


def sayfa(url):
    st, bs, gv = al(url)
    doc = gv.decode("utf-8", "replace")
    t = re.search(r"<title[^>]*>([^<]*)</title>", doc)
    h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", doc)
    lang = re.search(r"<html[^>]*\blang=\"([^\"]*)\"", doc)
    can = re.search(r'<link[^>]*rel="canonical"[^>]*href="([^"]*)"', doc)
    return {
        "url": url, "durum": st,
        "baslik": html.unescape(t.group(1)) if t else None,
        "aciklama": meta(doc, "description"),
        "og_title": meta(doc, "og:title", "property"),
        "og_description": meta(doc, "og:description", "property"),
        "og_image": meta(doc, "og:image", "property"),
        "twitter_card": meta(doc, "twitter:card"),
        "robots": meta(doc, "robots"),
        "canonical": can.group(1) if can else None,
        "jsonld": len(re.findall(r'<script[^>]*type="application/ld\+json"', doc)),
        "lang": lang.group(1) if lang else None,
        "h1": re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", h1.group(1)))).strip() if h1 else None,
        "betik_goreli": len(re.findall(r'<script[^>]*src="/', doc)),
        "stil_goreli": len(re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="/', doc)),
    }


def olc():
    an = datetime.datetime.now().astimezone()
    st_sm, _, sm = al(KOK + "/sitemap.xml")
    adresler = re.findall(r"<loc>([^<]+)</loc>", sm.decode("utf-8", "replace"))
    lastmod = re.findall(r"<lastmod>([^<]+)</lastmod>", sm.decode("utf-8", "replace"))
    sayfalar = [sayfa(u) for u in adresler]
    st_rb, _, rb = al(KOK + "/robots.txt")
    st_ll, _, _ = al(KOK + "/llms.txt")
    st_kok, bas_kok, _ = al(KOK + "/", bas=True)
    st_www, _, _ = al("https://www.supervise.com.tr/", bas=True)
    st_http, bas_http, _ = al("http://supervise.com.tr/", bas=True)
    return {
        "olcum_ani": an.isoformat(timespec="seconds"),
        "yontem": "urllib GET, yönlendirme izlenmez, JavaScript çalıştırılmaz (24 Eyl ölçümüyle aynı tanım)",
        "kok": KOK,
        "barindirma": {"server": bas_kok.get_all("Server") or [], "x_powered_by": bas_kok.get_all("X-Powered-By") or []},
        "adres": {"https_kok": st_kok, "www_kok": st_www, "http_kok": st_http, "http_yonlendirme": bas_http.get("Location")},
        "robots_txt": {"durum": st_rb, "metin": rb.decode("utf-8", "replace").strip()},
        "llms_txt": st_ll,
        "sitemap": {"durum": st_sm, "adres_sayisi": len(adresler), "lastmod": lastmod},
        "sayfalar": sayfalar,
    }


if __name__ == "__main__":
    v = olc()
    if "--kuru" in sys.argv[1:]:
        print(json.dumps(v, ensure_ascii=False, indent=1))
        raise SystemExit(0)
    CIKTI.mkdir(parents=True, exist_ok=True)
    p = CIKTI / ("site-%s.json" % v["olcum_ani"][:16].replace("-", "").replace(":", "").replace("T", "-"))
    p.write_text(json.dumps(v, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("yazıldı: %s · %d adres · ölçüm %s" % (p.relative_to(CIKTI.parent.parent.parent), len(v["sayfalar"]), v["olcum_ani"]))
