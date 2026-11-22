"""İş ortağı sonucu cümlesi ölçülmüş gerçeğe (recla-bilinc#817 izleği, koordinatör + orkestratör 21 Kas 2026).

Eski söz (ESKI_TR / ESKI_EN; bu dosyada parçalı yazılı ki depo taramasında yalnız arşiv kalsın) artık doğru değil. Kayıttaki ölçülmüş gerçek: bir iş ortağı imzalı (sahibin sözü, recla-bilinc #623; sözleşme dosyası bekliyor) ve
canlı vaka sayfası var; ikinci iş ortağında çalışma sürüyor (#569); MONEY IN 0 TL. Yeni söz (birebir, koordinatör):
  TR «Recla'nın henüz ücretli bir iş ortağı sonucu yok; gelir 0 TL. İki iş ortağında çalışma sürüyor.»
  EN "Recla has no paid partner result yet; revenue is 0 TL. Work is under way with two partners."
İş ortağı adı yazılmaz. Vekil kanıt cümleleri («Bu vekil kanıttır, iş ortağı sonucu değildir») yerinde kalır.

Yol (zincir_metin · dogruluk_metin · musteri_metin ile aynı): tablo hem basılı dosyalara hem kaynaklarına (kur_r.py, cevap-ek/*.json,
cevap-yeni/*.json, seo/seo.json, ka22-meta.tsv) uygulanır; ardından türetilenler yeniden yazılır:
  · _dil/<özet>.js içerik adreslidir → yeni özetle yeniden adlandırılır, eski ad her anıldığı yerde (sayfa, kamu kopyası, vercel.json,
    .vercelignore, test) yeniye geçer; .kamu sözlük kopyası aynı tabloyla süzülür, «recla-kaynak» başlığı ham sözlüğün sha256'sı olur
  · _yayin/<sayfa>.htm kamu kopyası: aynı tablo + «recla-kaynak» = ham sayfanın sha256'sı
Dokunulmaz (tarihî kayıt): _arsiv/ · docs/arsiv-ka22/ · *onceki* · tools/kur/kaynak/ · bu dosya.
  python3 tools/kur/ortak_sonuc_metin.py [--uygula]   (eski söz kalan canlı dosya varsa çıkış 1)"""
import hashlib, pathlib, re, subprocess, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import ka22_seo as S        # noqa: E402

ESKI_TR = "hiçbir iş ortağına sonuç " + "üretmedi"     # «Recla bugüne kadar …» / «Bugüne kadar … üretmedik»
ESKI_EN = "produced results for " + "no client"     # "Recla has / We have … yet"

YENI_TR = "henüz ücretli bir iş ortağı sonucu yok; gelir 0 TL. İki iş ortağında çalışma sürüyor."
YENI_EN = "Recla has no paid partner result yet; revenue is 0 TL. Work is under way with two partners."
META_ESKI = ("Bugüne kadar " + ESKI_TR + "k; kurulu hizmetlerin kanıtı Recla’nın kendi işi, vekil kanıt. ",
             "Bugüne kadar " + ESKI_TR + "k; kurulu hizmetlerin kanıtı Recla’nın kendi işi. ")
META_YENI = "Recla’nın henüz ücretli iş ortağı sonucu yok, gelir 0 TL; iki iş ortağında çalışma sürüyor; kanıt kendi işi. "   # açıklama 159 (150-160)


def tablo(ap):
    """(eski, yeni) · uzun önce. ap: dosyanın kesme işareti (’ ya da ')."""
    r = "Recla" + ap + "nın " + YENI_TR
    return [(META_ESKI[0], META_YENI), (META_ESKI[1], META_YENI),
            ("Recla bugüne kadar " + ESKI_TR + "; kurulu hizmetlerin", r + " Kurulu hizmetlerin"),
            ("Recla bugüne kadar " + ESKI_TR + ".", r),
            ("Bugüne kadar " + ESKI_TR + "k.", r),
            ("Recla has " + ESKI_EN + " yet; the proof", YENI_EN + " The proof"),
            ("Recla has " + ESKI_EN + " yet.", YENI_EN),
            ("We have " + ESKI_EN + " yet.", YENI_EN)]


ESKI_RE = re.compile(ESKI_TR + "|" + ESKI_EN)
HARIC = re.compile(r"^(?:_arsiv/|docs/arsiv-ka22/|tools/kur/kaynak/|tools/kur/ortak_sonuc_metin\.py$)|onceki")


def ap_sec(rel, t):
    """Dosyanın kesme işareti: robots ailesi ve üreticisi kur_r ’ yazar; ötekiler '."""
    return "’" if rel.startswith("robots/") or rel in ("tools/kur/kur_r.py", "tools/kur/seo/seo.json", "tools/kur/ka22-meta.tsv") \
        or re.match(r"_dil/", rel) and "Recla’" in t and "Recla'" not in t else "'"


def cevir(rel, t):
    for a, b in tablo(ap_sec(rel, t)):
        t = t.replace(a, b)
    return t


def canli():
    g = subprocess.run(["git", "-C", str(KOK), "grep", "-l", "-E", ESKI_RE.pattern], capture_output=True, text=True)
    if g.returncode not in (0, 1): raise SystemExit("ortak_sonuc_metin: git grep okunamadı. YAZILMADI")
    return [r for r in g.stdout.split() if not HARIC.search(r)]


def ozet(t):
    return hashlib.sha256(t.encode("utf-8")).hexdigest()


def main():
    uygula = "--uygula" in sys.argv
    oku = lambda r: (KOK / r).read_text(encoding="utf-8")
    dosya = {}
    for r in canli():
        if r.startswith("_yayin/"): continue          # kopyalar ham kaynaktan aşağıda türetilir
        dosya[r] = cevir(r, oku(r))
    # sözlük yeniden adları
    ad = {}
    for r in [r for r in dosya if re.match(r"^_dil/[0-9a-f]{10}\.js$", r)]:
        eski = r[5:15]; tr, en = S._dil_oku(dosya[r]); yo, gov = S._dil_yaz(tr, en)
        ad[eski] = yo; dosya["_dil/%s.js" % yo] = gov; dosya[r] = None
        k = "_yayin/_dil/%s.js.kamu" % eski
        if (KOK / k).exists():
            kt = cevir(r, oku(k))
            kt = re.sub(r"^/\* recla-kaynak: [0-9a-f]{64} \*/", "/* recla-kaynak: %s */" % ozet(gov), kt, count=1).replace(eski, yo)
            dosya["_yayin/_dil/%s.js.kamu" % yo] = kt; dosya[k] = None
    for eski, yo in ad.items():
        g = subprocess.run(["git", "-C", str(KOK), "grep", "-l", eski], capture_output=True, text=True)
        for r in g.stdout.split():
            if HARIC.search(r) or r in ("_dil/%s.js" % eski, "_yayin/_dil/%s.js.kamu" % eski): continue
            dosya[r] = (dosya.get(r) or oku(r)).replace(eski, yo)
    # kamu kopyaları: ham sayfa değiştiyse aynı tablo + recla-kaynak
    import kamu_suzgec as K
    for r in [r for r in list(dosya) if dosya[r] is not None and not r.startswith("_yayin/") and r.endswith((".html", ".js"))]:
        k = "_yayin/" + K.kopya_yolu(r)
        if not (KOK / k).exists(): continue
        c = cevir(r, dosya.get(k) or oku(k))
        for eski, yo in ad.items(): c = c.replace(eski, yo)
        c = re.sub(r'<meta name="recla-kaynak" content="[0-9a-f]{64}">', '<meta name="recla-kaynak" content="%s">' % ozet(dosya[r]), c, count=1)
        c = re.sub(r"^/\* recla-kaynak: [0-9a-f]{64} \*/", "/* recla-kaynak: %s */" % ozet(dosya[r]), c, count=1)
        dosya[k] = c
    kalan = [r for r, t in dosya.items() if t is not None and ESKI_RE.search(t)]
    if kalan: raise SystemExit("ortak_sonuc_metin: tablo dışı kalan söz %s. YAZILMADI" % kalan)
    if uygula:
        for r, t in dosya.items():
            p = KOK / r
            if t is None: p.unlink(missing_ok=True)
            else: p.write_text(t, encoding="utf-8")
    print("ortak_sonuc_metin: dosya %d · sözlük yeniden adı %d%s" % (len(dosya), len(ad), "" if uygula else " (yazılmadı)"))
    for r in sorted(dosya): print("  %s %s" % ("sil" if dosya[r] is None else "yaz", r))
    return 0


if __name__ == "__main__":
    sys.exit(main())
