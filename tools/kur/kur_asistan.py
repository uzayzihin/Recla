#!/usr/bin/env python3
"""Site asistanı basımı · E dalgası "asistan" (E-ADIMI-UYGULAMA.md madde 18) · 2 Eki 2026.

Kaynak (tasarım dosyası, yayımlanmaz)      →  yayımlanan
  tools/kur/asistan.src.js                 →  prototip/asistan.js
  tools/kur/asistan.src.css                →  prototip/asistan.css

Basım üç iş yapar:
 1. Robot simgesi (S13: "sembolunde bizim yesil pilli 2 gozlu kaynak kodlu robot olsun") elle çizilmez: ana sayfadaki sohbet düğmesinin
    (index.html [data-sohbet]) svg'si birebir alınır; maske kimlikleri "ra-" önekine, kafa dolgusu .ra-kafa sınıfına çevrilir.
 2. GİZLİLİK süzgeci (PARALEL-E-DALGASI.md "GİZLİLİK"): yorumların hepsi ve bilgi tabanının iç alanları (dosya · dayanak · kimlik) süzülür;
    yayımlanan dosyada iç yol, fiş/defter başlığı, commit kısaltması, iç unvan, kullanıcı saat damgası kalırsa basım DURUR.
 3. --sina: basılı dosyalar kaynağa eşit mi (yazmaz).

  python3 tools/kur/kur_asistan.py                 # basar
  python3 tools/kur/kur_asistan.py --sina          # basılı = kaynak? (eşit değilse çıkış 1)
  python3 tools/kur/kur_asistan.py --gizlilik F…   # verilen dosyalarda gizlilik bulgusu (varsa çıkış 1) · kırmızı örnek sınaması için
"""
import json, pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
JS_SRC, CSS_SRC = K / "tools/kur/asistan.src.js", K / "tools/kur/asistan.src.css"
JS_OUT, CSS_OUT = K / "prototip/asistan.js", K / "prototip/asistan.css"
IC_ALAN = ("dosya", "dayanak", "kimlik")

# Yayına giden metinde OLMAMASI gerekenler (şef 18:1x GİZLİLİK kuralı + D9 iç unvan). Her kalıp bir bulgu adıyla.
GIZLI = [
    ("iç yol", re.compile(r"Bilinc/|Robotlar/|/Users/|~/\.claude|eylem-defteri|plan-anlik|fisler/|tools/kur|\.md\b|\.py\b|:\d+\b(?=[^\"]*\.(?:md|jsonl|txt))")),
    ("(Mac'te)", re.compile(r"\(Mac'te\)")),
    ("fiş/defter başlığı", re.compile(r"LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·|TEK A\b|E-ADIMI|E dalgası|hafıza|\bfiş\b|SONUC")),
    ("commit kısaltması", re.compile(r"(?<![#0-9A-Za-z])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}(?![0-9A-Za-z])|@[0-9a-f]{7,}")),
    ("oturum kimliği", re.compile(r"\[[0-9a-f]{6}\]")),
    ("iç unvan", re.compile(r"Recla Move|Orkestra|Savaş Lordu|Lider robot|First Systemized|(?<![A-Za-zçğıöşü])şef(?![A-Za-zçğıöşü])", re.I)),
    ("kullanıcı saat damgası", re.compile(r"kullanıcı\s+\d{1,2}[:.]\d|\b\d{1,2}:\d[0-9x]\b")),
    ("kişisel ad", re.compile(r"Yusuf|İslam Aydın|intentionalreader|thereader")),
]


def gizlilik(metin):
    return [(ad, m.group(0)) for ad, rx in GIZLI for m in rx.finditer(metin)]


def robot_svg():
    # TUR 6 (şef 7 Eki #147): ana sayfa sohbet düğmesi artık onaylı logo DOSYASINI taşır (img[data-rc-robot]); asistan aynısını birebir alır.
    #   Zemine göre recla-logo-ana / -acik seçimi prototip/robot-mod.js'te (asistan.js sayfada yoksa yükler). Satır içi svg kopyası 0.
    t = (K22.yol(K, "index.html")).read_text(encoding="utf-8")
    m = re.search(r'<button[^>]*\bdata-sohbet\b[^>]*>(<img data-rc-robot [^>]*>)</button>', t)
    if not m:
        sys.exit("DUR: index.html'de [data-sohbet] düğmesinde onaylı logo dosyası (img[data-rc-robot]) yok; robot simgesi elle çizilmez")
    return m.group(1)


def bilgi(src):
    a, b = src.index("/*BILGI*/") + 9, src.index("/*BILGI-SON*/")
    return a, b, json.loads(src[a:b])


def suz(x):
    if isinstance(x, dict):
        return {k: suz(v) for k, v in x.items() if k not in IC_ALAN}
    if isinstance(x, list):
        return [suz(v) for v in x]
    return x


def js_bas():
    src = JS_SRC.read_text(encoding="utf-8")
    a, b, B = bilgi(src)
    src = src[:a] + json.dumps(suz(B), ensure_ascii=False, separators=(",", ":")) + src[b:]
    if src.count('"__ROBOT_SVG__"') != 1:
        sys.exit("DUR: kaynakta robot yer tutucusu tek değil")
    src = re.sub(r"/\*(?!BILGI\*/|BILGI-SON\*/)[\s\S]*?\*/\n?", "", src)      # blok yorumlar (BILGI işaretleri kalır)
    src = re.sub(r"(?m)^[ \t]*//[^\n]*\n", "", src)                           # tam satır yorumlar
    src = re.sub(r"(?m)([;{)])[ \t]+//[^\n]*$", r"\1", src)                   # satır sonu yorumlar (yalnız ; { ) sonrası)
    if "//" in src.replace("http://", "").replace("https://", ""):
        sys.exit("DUR: süzülmemiş satır yorumu kaldı")
    return src.replace('"__ROBOT_SVG__"', json.dumps(robot_svg(), ensure_ascii=False))


def css_bas():
    css = CSS_SRC.read_text(encoding="utf-8")
    css = re.sub(r"/\*[\s\S]*?\*/\n?", "", css)
    return "\n".join(l for l in css.split("\n") if l.strip()) + "\n"


if __name__ == "__main__":
    if "--gizlilik" in sys.argv:
        bulgu = [(f, ad, s) for f in sys.argv[sys.argv.index("--gizlilik") + 1:] for ad, s in gizlilik(pathlib.Path(f).read_text(encoding="utf-8"))]
        for f, ad, s in bulgu:
            print(f"✗ {pathlib.Path(f).name}: {ad} «{s}»")
        print(f"gizlilik bulgusu {len(bulgu)}")
        sys.exit(1 if bulgu else 0)
    js, css = js_bas(), css_bas()
    bulgu = gizlilik(js) + gizlilik(css)
    if bulgu:
        sys.exit("DUR: yayımlanacak dosyada gizlilik bulgusu: " + " · ".join(f"{a} «{s}»" for a, s in bulgu))
    if "--sina" in sys.argv:
        esit = JS_OUT.exists() and CSS_OUT.exists() and JS_OUT.read_text(encoding="utf-8") == js and CSS_OUT.read_text(encoding="utf-8") == css
        print("asistan.js + asistan.css kaynağa", "EŞİT" if esit else "EŞİT DEĞİL", "· gizlilik bulgusu 0")
        sys.exit(0 if esit else 1)
    JS_OUT.write_text(js, encoding="utf-8")
    CSS_OUT.write_text(css, encoding="utf-8")
    print(f"yazıldı prototip/asistan.js {len(js.encode('utf-8'))} B · prototip/asistan.css {len(css.encode('utf-8'))} B · gizlilik bulgusu 0")
