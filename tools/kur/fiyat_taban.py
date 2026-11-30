"""DKS §BU6 (14 Eki 2026): ölçülmemiş "en az 5.000 $/ay" tabanı her yüzeyden kalkar (K99: sabit taban düştü; taban = ölçülen gider × 3,
fiyat = kârın %10-20'si; DKS: ölçülmemiş sayı yazılmaz). Yeni copy yazılmaz: yalnız taban ifadesi düşer, "%10-20" cümlesi kalır.
Kapsam: yayına giden dosyalar + üretici kaynakları (tools/kur, _eski · kaynak · .onceki hariç), tarihsel kayıt ve test dışı.
  python3 tools/kur/fiyat_taban.py --say | --uygula | --sina
Yetkili 30 Kas (#833): Recla'nın kendi fiyatı = aylık sabit abonelik + getirdiği satışlardan %1,5-6 komisyon (kâr hesabı yok). Eski "kârın %10-20'si ·
performans payı · ek kârdan" fiyat cümleleri yayına giden statik sayfalarda aynı araçla yenilenir (önce kaynak üreticiler elle düzeltilir):
  python3 tools/kur/fiyat_taban.py --komisyon [--uygula]   (--say: kalan eski cümle sayımı; kalan varsa çıkış 1)"""
import pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
KURAL = [  # (desen, yerine) · sıra önemli: uzun önce
    (re.compile(r'<div class="sa-fiyat"><small[^>]*>en az</small> 5\.000 \$ <small[^>]*>/ ay</small></div>\s*'), ''),
    (re.compile(r'; en az 5\.000 \$/ay(?=[.;])'), ''),
    (re.compile(r', en az 5\.000 \$/ay(?=[,;.)"])'), ''),
    (re.compile(r', abonelik en az 5\.000 \$/ay(?=;)'), ''),
    (re.compile(r'; at least \$5,000 per month(?=\.)'), ''),
    (re.compile(r'; at least \$5,000/month(?=\.)'), ''),
]
KALAN = re.compile(r'5\.000 \$|\$5,000')
HARIC = ("docs/", "_arsiv/", "test/", "supabase/", "outputs/", "tools/kur/_eski/", "tools/kur/kaynak/", "robots/hareket", "n8n-workflows/")
UZANTI = (".html", ".js", ".txt", ".json", ".py", ".mjs", ".md")


# --- Yetkili 30 Kas (#833): kâr dili → aylık sabit abonelik + getirdiği satışlardan komisyon (Recla'nın KENDİ fiyatı; işletmenin kendi kârı ve ders alıntısı değil)
_AP = r"(?P<ap>'|&#x27;|\\')"
_TR = "Aylık sabit abonelik ve Recla{ap}nın getirdiği satışlardan %1,5 ile %6 arası komisyon alınır; abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir."
_EN = "A fixed monthly subscription plus 1.5–6% commission on the sales Recla brings in; the subscription amount and exact rate are set in the call, with options."
KOMISYON = [  # (desen, yerine işlevi)
    (re.compile(r"Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20" + _AP + r"si\. Ölçülen yeni kârdan %10 performans payı\."), lambda m: _TR.format(ap=m["ap"])),
    (re.compile(r"The monthly subscription fee is 10-20% of the estimated new monthly profit we (?:will )?bring to your business\. (?:A|Plus a) 10% performance share of the measured new profit\."), lambda m: _EN),
    (re.compile(r"Fiyat, ölçülen ek aylık kârın yüzde 10 ile 20" + _AP + r"si\. Saatlik asla\."), lambda m: "Fiyat: aylık sabit abonelik ve Recla" + m["ap"] + "nın getirdiği satışlardan %1,5 ile %6 arası komisyon. Saatlik asla."),
    (re.compile(r"The price is 10 to 20 percent of measured added monthly profit\. Never hourly\."), lambda m: "Price: a fixed monthly subscription plus 1.5–6% commission on the sales Recla brings in. Never hourly."),
    (re.compile(r"Aylık abonelik, ay-be-ay, yıllık kilit yok; fiyat ölçülen ek kârdan\."), lambda m: "Aylık sabit abonelik, ay-be-ay, yıllık kilit yok; üstüne Recla'nın getirdiği satışlardan komisyon."),
    (re.compile(r"Monthly subscription, month to month, no annual lock-in; the price comes from measured added profit\."), lambda m: "Fixed monthly subscription, month to month, no annual lock-in; plus commission on the sales Recla brings in."),
    (re.compile(r"Aylık abonelik, ay-be-ay; fiyat ölçülen ek kârdan hesaplanır\. Reklam bütçesi hariç\."), lambda m: "Aylık sabit abonelik, ay-be-ay; üstüne Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon. Reklam bütçesi hariç."),
    (re.compile(r"Kart örneği: fiyat, iş ortağına eklenen kârın yüzde 10 ile 20" + _AP + r"si; asla saatlik\."), lambda m: "Kart örneği: fiyat, aylık sabit abonelik ve Recla" + m["ap"] + "nın getirdiği satışlardan %1,5 ile %6 arası komisyon; asla saatlik."),
    (re.compile(r"Card example: price is 10 to 20 percent of the profit added for the client; never hourly\."), lambda m: "Card example: price is a fixed monthly subscription plus 1.5–6% commission on the sales Recla brings in; never hourly."),
]
KOM_KALAN = re.compile(r"kârın %10-20|performans payı|performance share|ek kârdan|yüzde 10 ile 20|10 to 20 percent|added profit|new monthly profit")
KOM_HARIC = HARIC_KOM = ("tools/kur/parca/en-ceviri-kalkan-833.json", "tools/kur/parca/anasayfa.json", "tools/kur/kur_anasayfa_e.py", "tools/kur/fiyat_taban.py")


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


def komisyon(uygula):
    """Statik yayın dosyalarında (.html/.js/.txt/.json; _yayin .htm kamu_suzgec'in) eski kâr dili cümlelerini yeniler."""
    top, deg, kalan = 0, [], []
    for f in dosyalar():
        if f in KOM_HARIC or f.endswith(".py") or f.endswith(".mjs") or f.endswith(".md"):
            continue
        p = K / f
        try:
            t = p.read_text(encoding="utf-8")
        except (UnicodeDecodeError, IsADirectoryError):
            continue
        y, n = t, 0
        for k, fn in KOMISYON:
            y, m = k.subn(fn, y); n += m
        if n:
            top += n; deg.append((f, n))
            if uygula:
                p.write_text(y, encoding="utf-8")
        if KOM_KALAN.search(y):
            kalan.append((f, len(KOM_KALAN.findall(y))))
    return top, deg, kalan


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
    ornek = [("kârın %10-20'si. Ölçülen", "kârın %10-20'si. Ölçülen"),
             ("profit we bring to your business. A 10%", "profit we bring to your business. A 10%"),
             ("business. Plus", "business. Plus"),
             ("GEO", "GEO"),
             ('<p>', '<p>'),
             ("kârın %10-20'si, ölçülen", "kârın %10-20'si, ölçülen"),
             ("0–5.000 müşteri bandında İYS", "0–5.000 müşteri bandında İYS")]
    hata = [(a, cevir(a)[0]) for a, b in ornek if cevir(a)[0] != b]
    print("sina:", "GEÇTİ" if not hata else "KALDI"); [print("  ", h) for h in hata]
    return not hata


if __name__ == "__main__":
    if "--komisyon" in sys.argv:
        top, deg, kalan = komisyon("--uygula" in sys.argv)
        print("değişen %d dosya · %d geçiş" % (len(deg), top)); [print("  ", f, n) for f, n in deg]
        print("kalan eski cümle %d dosya" % len(kalan)); [print("  ", f, n) for f, n in kalan]
        sys.exit(0 if not ("--say" in sys.argv and kalan) else 1)
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    top, deg, kalan = calis("--uygula" in sys.argv)
    print("değişen %d dosya · %d geçiş" % (len(deg), top)); [print("  ", f, n) for f, n in deg]
    print("kalan %d dosya" % len(kalan)); [print("  ", f, n) for f, n in kalan]
    if "--say" in sys.argv:
        sys.exit(0 if not kalan else 1)
