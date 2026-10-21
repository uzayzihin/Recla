#!/usr/bin/env python3
"""Kod sarma deseni sınaması (kur_magician.KOD_KAYNAK · tek kaynak; şef 8 Eki "TEK DESEN").
Denetler: (1) kırmızı = sarılmalı (beklenen parça) · (2) yeşil = sarılmamalı (eğik çizgili düz metin) · (3) metin karakteri değişmez
(4) Python ↔ tarayıcı: assets/magician.js'teki kodParcala() aynı dizgiyle bütün /m sayfa metinlerinde (main · script/style/code/pre/textarea/title/svg dışı)
parça parça eşit (node) · (5) --bozuk: bilinen eski (yanlış pozitifli) desenle sınama KALMALI · (6) K7 (/app, bu ağaçta m/app + assets/magician-app.js) tek kaynak: sayfadaki window.RC_KOD_KAYNAK = KOD_KAYNAK ve K7 kodParcala() aynı parçalar (yoksa/farklıysa KALDI).
Geçici dosya yazmaz (node'a stdin). Çıkış 0 = GEÇTİ.
Kullanım: python3 tools/kur/kod_sina.py [--bozuk]
"""
import glob
import html
import json
import re
import subprocess
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools" / "kur"))
import kur_magician as km  # noqa: E402

KIRMIZI = [("robots.txt ve llms.txt", "robots.txt"), ("sitemap.xml gönder", "sitemap.xml"), ("hat.json oku", "hat.json"),
           ("uret.py koş", "uret.py"), ("kanca.py", "kanca.py"), ("/llms.txt adresinde", "/llms.txt"), ("sayfa /app altında", "/app"),
           ("(/app)", "/app"), ("/opt/n8n klasörü", "/opt/n8n"), ("/robots/hareket.json", "/robots/hareket.json"),
           ("(/robots", "/robots"), ("/robots. Sonra", "/robots"), ("recla.app/app açılır", "recla.app/app"),
           ("recla.app/insider-test.", "recla.app/insider-test"), ("removatech.com/istanbul-ai-agency.html", "removatech.com/istanbul-ai-agency.html"),
           ("bkz. https://example.com, sonra", "https://example.com"), ("{{ $json.emails.length }} > 0", "{{ $json.emails.length }}"),
           ("{{ ad }}", "{{ ad }}"), ("robots.txt'te", "robots.txt"),
           ("[https://validator.schema.org/]", "https://validator.schema.org/"), ("(bkz. https://x.com/a)", "https://x.com/a"),
           ("[recla.app/app]", "recla.app/app"),
           # genişletme (şef 8 Eki · bağımsız 3. tur)
           ("=COUNTIF($B:$B,B1)>1 ise", "=COUNTIF($B:$B,B1)>1"), ("next_page_token alanı", "next_page_token"), ("spreadsheet_id", "spreadsheet_id"),
           ("row_number sütunu", "row_number"), ("displayName", "displayName"), ("numBusinesses", "numBusinesses"),
           ("encodeURIComponent() ile", "encodeURIComponent()"), ("hunterStatus", "hunterStatus"), ("maxItems: 20", "maxItems"),
           ("row_number() döner", "row_number()"), ("$json.emails boşsa", "$json.emails"), ("$A:$A aralığı", "$A:$A"), ("menuA.cjs", "menuA.cjs")]
YESIL = ["7/24 çalışır", "1/2 oranı", "TR/EN dil", "ve/veya", "Fiyat / gelir", "A/B testi", "and/or", "24/7 support", "w/o", "s/n",
         "puan 4/5", "8/10 tarihinde", "8/10/2026", "0/6 taban", "3.5/10 puan", "4.1/5 yıldız", "1.000/ay", "%50/50", "x/y", "km/s",
         "Ölçüm 18/18", "ÖNCE/SONRA", "sayfa 2/3", "İş/özel", "v2.0/beta", "1.2.3/4", "e.g./örnek", "tekrar 4/30", "3/30 · 6 Eki",
         "saat 14:58/15:00", "KVKK m.5/2-f", "Yönetmelik m.6/6", "çağrı/yanıt", "giriş/çıkış", "iPhone ve iPad", "3.5 kat",
         "e-posta at", "peec .ai keyword", "pazartesi (ve perşembe)", "İşi bitti ölçütü",
         "iPhone sistem fontu", "WhatsApp", "e-posta", "TR/EN", "iPad ve iOS", "macOS", "eBay", "iCloud", "YouTube", "LinkedIn", "TikTok",
         "PayPal", "OpenAI", "ChatGPT", "kWh", "5 mAh", "dB", "pH", "$5 fiyat", "%20 indirim", "Fiyat_ yok", "İş_Ortağı", "çağrı()",
         "jsDelivr CDN", "reCAPTCHA", "nicheCRM", "partnrUP"]
# eski desen (yanlış pozitifli: sayısal alan adı · /llms.txt bölünür) — sınama bunu KALDIRMALI
BOZUK = km.KOD_KAYNAK.replace("\\b(?=[a-z0-9-]*[a-z])[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.[a-z]{2,}/", "\\b[a-z0-9-]+(?:\\.[a-z0-9-]+)+/")


def parcala(desen, m):
    d = re.compile(desen, re.ASCII)
    out, i = [], 0
    for x in d.finditer(m):
        k, bas = x.group(0), x.start()
        if x.group(2) is not None:
            k, bas = x.group(2), x.start() + len(x.group(1))
        if bas > i:
            out.append((False, m[i:bas]))
        out.append((True, k))
        i = x.end()
    if i < len(m):
        out.append((False, m[i:]))
    return out


def site_metinleri():
    s = set()
    # KA22 (12 Eki): /m/ sayfaları köke taşındı; site sayfası = ortak katmanı (assets/recla-ortak.css) bağlayan kök sayfa (old/ · m/app hariç)
    for f in sorted(glob.glob(str(KOK / "**" / "index.html"), recursive=True)):
        r = Path(f).relative_to(KOK).as_posix()
        if r.startswith(("old/", "m/app/", "_arsiv/", "node_modules/")):
            continue
        h = Path(f).read_text(encoding="utf-8")
        if "assets/recla-ortak.css" not in h:
            continue
        i, j = h.find("<main"), h.rfind("</main>")
        if i < 0:
            continue
        g = re.sub(r'<code class="m-kod">([^<]*)</code>', r"\1", h[i:j])
        g = re.sub(r"<(script|style|code|pre|textarea|title|svg)\b.*?</\1>", " ", g, flags=re.S)
        for t in re.split(r"<[^>]+>", g):
            t = html.unescape(t)
            if t.strip():
                s.add(t)
    return sorted(s)


def js_parcala(desen, metinler, kaynak_js):
    """kaynak_js içindeki kodParcala() gövdesiyle (KOD = new RegExp(desen, 'g')) her metni parçalar."""
    src = Path(kaynak_js).read_text(encoding="utf-8") if not str(kaynak_js).startswith("git:") else \
        subprocess.run(["git", "-C", str(KOK), "show", str(kaynak_js)[4:]], capture_output=True, text=True).stdout
    fn = re.search(r"function kodParcala\(m\) \{.*?return out; \}", src, re.S).group(0)
    prog = ("const fs=require('fs');const g=JSON.parse(fs.readFileSync(0,'utf8'));const KOD=new RegExp(g.desen,'g');" + fn +
            ";process.stdout.write(JSON.stringify(g.m.map(x=>kodParcala(x).filter(p=>p[0]).map(p=>p[1]))));")
    r = subprocess.run(["node", "-e", prog], input=json.dumps({"desen": desen, "m": metinler}), capture_output=True, text=True)
    if r.returncode:
        raise SystemExit("node: " + r.stderr[:400])
    return json.loads(r.stdout)


def sina(desen, ad):
    hata = []
    for g, b in KIRMIZI:
        p = parcala(desen, g)
        if "".join(t for _, t in p) != g:
            hata.append(f"METİN DEĞİŞTİ: {g}")
        if b not in [t for k, t in p if k]:
            hata.append(f"kırmızı kaçtı: {g!r} → {[t for k, t in p if k]}")
    for y in YESIL:
        p = parcala(desen, y)
        if "".join(t for _, t in p) != y:
            hata.append(f"METİN DEĞİŞTİ: {y}")
        if any(k for k, _ in p):
            hata.append(f"yeşil sarıldı: {y!r} → {[t for k, t in p if k]}")
    metin = site_metinleri() + [g for g, _ in KIRMIZI] + YESIL
    py = [[t for k, t in parcala(desen, m) if k] for m in metin]
    js = js_parcala(desen, metin, KOK / "assets" / "magician.js")
    fark = [(m[:80], a, b) for m, a, b in zip(metin, py, js) if a != b]
    if fark:
        hata.append(f"Python ↔ magician.js farkı: {len(fark)}")
    sarilan = {t for parca in py for t in parca}
    print(f"{ad}: {'KALDI' if hata else 'GEÇTİ'} · kırmızı {len(KIRMIZI)} · yeşil {len(YESIL)} · site metni {len(metin)} · "
          f"Python↔JS eşit {len(metin) - len(fark)} · sarılan benzersiz {len(sarilan)}")
    for h in hata[:12]:
        print("  " + h)
    for f in fark[:6]:
        print("  FARK", f)
    return hata, metin, py


def main():
    hata, metin, py = sina(km.KOD_KAYNAK, "site deseni")
    bozuk_hata, _, _ = sina(BOZUK, "bozuk desen (eski)")
    if not bozuk_hata:
        hata.append("bozuk desen GEÇTİ — sınama yanlış pozitifi yakalamıyor")
    # K7 (/app): tek kaynak — sayfadaki window.RC_KOD_KAYNAK site dizgisiyle aynı olmalı ve K7 kodParcala()
    # aynı metinlerde aynı parçaları vermeli. Dizgi bulunamazsa ya da fark varsa KALDI (sessiz geçmez; şef 8 Eki).
    # K7 artık bu dalda yaşıyor (prototip/app-hizmet donduruldu, 8 Eki): dizgi ve kodParcala aynı ağaçtan (git gerekmez)
    k7_yol = KOK / "app" / "index.html"   # KİKS §EQ: /m/app kabuğu tek /app oldu
    k7_html = k7_yol.read_text(encoding="utf-8") if k7_yol.exists() else ""
    m = re.search(r'window\.RC_KOD_KAYNAK=("(?:[^"\\]|\\.)*")', k7_html)
    if not m:
        hata.append("K7: app/index.html içinde window.RC_KOD_KAYNAK bulunamadı")
        print("K7: dizgi bulunamadı → KALDI")
    else:
        k7_desen = json.loads(m.group(1))
        k7p = js_parcala(k7_desen, metin, KOK / "assets" / "magician-app.js")
        fark = [(x[:60], a, b) for x, a, b in zip(metin, py, k7p) if a != b]
        ayni = k7_desen == km.KOD_KAYNAK
        print(f"K7 (/app): dizgi aynı mı {ayni} · aynı metinlerde K7 kodParcala farkı {len(fark)} / {len(metin)}")
        for f in fark[:6]:
            print("  K7 FARK", f)
        if not ayni:
            hata.append("K7 dizgisi site KOD_KAYNAK'tan farklı")
        if fark:
            hata.append(f"K7 kodParcala farkı {len(fark)}")
    print("SONUÇ:", "KALDI" if hata else "GEÇTİ")
    return 1 if hata else 0


if __name__ == "__main__":
    if "--bozuk" in sys.argv:
        h, _, _ = sina(BOZUK, "bozuk desen (eski)")
        sys.exit(1 if h else 0)
    sys.exit(main())
