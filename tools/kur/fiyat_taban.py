"""DKS §BU6 (14 Eki 2026): ölçülmemiş "en az 5.000 $/ay" tabanı her yüzeyden kalkar (K99: sabit taban düştü; taban = ölçülen gider × 3,
fiyat = kârın %10-20'si; DKS: ölçülmemiş sayı yazılmaz). Yeni copy yazılmaz: yalnız taban ifadesi düşer, "%10-20" cümlesi kalır.
Kapsam: yayına giden dosyalar + üretici kaynakları (tools/kur, _eski · kaynak · .onceki hariç), tarihsel kayıt ve test dışı.
  python3 tools/kur/fiyat_taban.py --say | --uygula | --sina"""
import pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
KURAL = [  # (desen, yerine) · sıra önemli: uzun önce
    (re.compile(r'<div class="sa-fiyat"><small[^>]*>en az</small> 5\.000 \$ <small[^>]*>/ ay</small></div>\s*'), ''),
    (re.compile(r'; en az 5\.000 \$/ay(?=[.;])'), ''),
    (re.compile(r', en az 5\.000 \$/ay(?=[,;.)])'), ''),
    (re.compile(r', abonelik en az 5\.000 \$/ay(?=;)'), ''),
    (re.compile(r'; at least \$5,000 per month(?=\.)'), ''),
    (re.compile(r'; at least \$5,000/month(?=\.)'), ''),
]
KALAN = re.compile(r'5\.000 \$|\$5,000')
HARIC = ("old/", "docs/", "_arsiv/", "test/", "supabase/", "outputs/", "tools/kur/_eski/", "tools/kur/kaynak/", "robots/hareket", "n8n-workflows/")
UZANTI = (".html", ".js", ".txt", ".json", ".py", ".mjs", ".md")


def dosyalar():
    for f in subprocess.check_output(["git", "-C", str(K), "ls-files"], text=True).split():
        if f.startswith(HARIC) or ".onceki" in f or not f.endswith(UZANTI) or f.endswith(".md") and "/" not in f:
            continue
        yield f


def cevir(t):
    n = 0
    for k, y in KURAL:
        t, m = k.subn(y, t); n += m
    return t, n


def calis(uygula):
    top, deg, kalan = 0, [], []
    for f in dosyalar():
        p = K / f
        try:
            t = p.read_text(encoding="utf-8")
        except (UnicodeDecodeError, IsADirectoryError):
            continue
        y, n = cevir(t)
        if n:
            top += n; deg.append((f, n))
            if uygula:
                p.write_text(y, encoding="utf-8")
        if KALAN.search(y):
            kalan.append((f, len(KALAN.findall(y))))
    return top, deg, kalan


def sina():
    ornek = [("kârın %10-20'si; en az 5.000 $/ay. Ölçülen", "kârın %10-20'si. Ölçülen"),
             ("profit we bring to your business; at least $5,000 per month. A 10%", "profit we bring to your business. A 10%"),
             ("business; at least $5,000/month. Plus", "business. Plus"),
             ("Teşhis on beş dakika, abonelik en az 5.000 $/ay; GEO", "Teşhis on beş dakika; GEO"),
             ('<div class="sa-fiyat"><small data-tr="en az" data-en="from">en az</small> 5.000 $ <small data-tr="/ ay" data-en="/ month">/ ay</small></div> <p>', '<p>'),
             ("kârın %10-20'si, en az 5.000 $/ay, ölçülen", "kârın %10-20'si, ölçülen"),
             ("0–5.000 müşteri bandında İYS", "0–5.000 müşteri bandında İYS")]
    hata = [(a, cevir(a)[0]) for a, b in ornek if cevir(a)[0] != b]
    print("sina:", "GEÇTİ" if not hata else "KALDI"); [print("  ", h) for h in hata]
    return not hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    top, deg, kalan = calis("--uygula" in sys.argv)
    print("değişen %d dosya · %d geçiş" % (len(deg), top)); [print("  ", f, n) for f, n in deg]
    print("kalan %d dosya" % len(kalan)); [print("  ", f, n) for f, n in kalan]
    if "--say" in sys.argv:
        sys.exit(0 if not kalan else 1)
