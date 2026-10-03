# -*- coding: utf-8 -*-
"""Kaynak İzi baloncuğunun SİTE adı (Aşama 1b, 3 Eki 2026 · fiş Bilinc/orkestra/fisler/uretilen/20261003-1916-a-ama-1b-pr-130-st-ne-kaynak-i.md).

Sorun (şef ölçümü, önizleme recla-2nco4qo3x): işarete dokununca baloncuk kaydın adını gösteriyordu ("Pricing · Strategic Marketing"
gibi); ham HTML'de kurs ve kampüs adı ana sayfada 153 kez. Kural (hafıza sayfada-ders-yok-copy-wwp): kampüs/kurs adı pazarlama
cümlesine girmez; ziyaretçinin gördüğü karşılık yalnız "Kaynak İzi". Baloncuk ve çipin aria-label'ı (kimlikler3.js tek():
setAttribute("aria-label", bul(M,id))) aynı değerden okur: değer "Kaynak İzi · <kimlik>" olur, kayıt adı yalnız iç kayıtta
(tools/kur/kimlikler3.js RC_KIMLIK) kalır.

Neden ortak dosyada değil: kimlikler3.js kilitli supervise çıktısına (supervise/e-posta.html) gömülü; değişirse taze basım bayt
farklı olur, supervise-kilit kırılır (site HAFIZA, 20261003-ASAMA1-RECLAAPP-SONUC.md:38). Dönüşüm yalnız SİTE sayfasının gömülü
kopyasına, basımın son adımında (kur_cerceve.iz_ad_adimi) uygulanır. Anahtarlar (kimlikler) değişmez: çip bağlama ve çip kapısı
aynı kalır. RC_SOZ (kaynağın kendi cümlesi, ikinci dokunuş) bu işin konusu değil, değişmez.

Kullanım: python3 tools/kur/iz_ad.py --say [kök]   (sözlük değerinde kayıt adı kalan sayfa; varsa çıkış 1)
          python3 tools/kur/iz_ad.py --sina         (kırmızı örnek dönüşür, yeşil örnek değişmez, ikinci geçiş etkisiz)
"""
import json, pathlib, re, sys

ETIKET = "Kaynak İzi"
_BAS = re.compile(r"window\.RC_KIMLIK\s*=\s*")

def ad(kimlik):
    return "%s · %s" % (ETIKET, kimlik)

def _sozlukler(s):
    """(başlangıç, bitiş, sözlük) üçlüleri: her window.RC_KIMLIK = {...} ataması (sayfada birden çok olabilir: /robots)."""
    dec = json.JSONDecoder()
    for m in _BAS.finditer(s):
        if s[m.end():m.end() + 1] != "{":
            continue          # var M=window.RC_KIMLIK||{} gibi okuma, atama değil
        d, son = dec.raw_decode(s, m.end())
        yield m.end(), son, d

def site_sozluk(s):
    """Sayfadaki her RC_KIMLIK sözlüğünün değerini "Kaynak İzi · <kimlik>" yapar. Dönüş: (yeni metin, değişen değer sayısı)."""
    parca, n, i = [], 0, 0
    for a, b, d in list(_sozlukler(s)):
        yeni = {k: ad(k) for k in d}
        n += sum(1 for k in d if d[k] != yeni[k])
        parca += [s[i:a], json.dumps(yeni, ensure_ascii=False)]; i = b
    parca.append(s[i:])
    return "".join(parca), n

def kalan(s):
    """Değeri site adı olmayan kimlikler."""
    return [k for _, _, d in _sozlukler(s) for k in d if d[k] != ad(k)]

def sina():
    hata = []
    kirmizi = ['<script>window.RC_KIMLIK = {"X6bW5BcZ": "15 Second Offer Test · Offer Blueprint · AI Automation", "PS": "Profit Systems"};\nwindow.RC_SOZ = {"X6bW5BcZ": "söz"};</script>',
               '<script>window.RC_KIMLIK={"jn2JStve": "The Text · Strategic Marketing"};</script><script>window.RC_KIMLIK = {"a}b": "x } y"};</script>']
    for k in kirmizi:
        if not kalan(k): hata.append("kırmızı yakalanmadı: %r" % k[:60])
        y, n = site_sozluk(k)
        if n == 0 or kalan(y): hata.append("dönüşmedi: %r" % y[:80])
        if "Strategic Marketing" in y or "AI Automation" in y or "Profit Systems" in y: hata.append("kurs adı kaldı: %r" % y[:80])
        if '"söz"' in k and '"söz"' not in y: hata.append("RC_SOZ değişti")
        if site_sozluk(y) != (y, 0): hata.append("ikinci geçiş etkili")
    yesil = ['<script>var M=window.RC_KIMLIK||{};</script>', '<p>window.RC_KIMLIK yok</p>',
             '<script>window.RC_KIMLIK = {"X6bW5BcZ": "Kaynak İzi · X6bW5BcZ"};</script>']
    for g in yesil:
        if kalan(g) or site_sozluk(g) != (g, 0): hata.append("yeşil değişti: %r" % g)
    for h in hata: print("  ✗", h)
    print("iz_ad --sina: kırmızı %d · yeşil %d · hata %d" % (len(kirmizi), len(yesil), len(hata)))
    return 1 if hata else 0

def site_dosyalari(kok):
    """Sitenin ziyaretçi sayfaları: sitemap.xml'deki her adres + /yatirimci (noindex, sitemap dışı). Portallar (supervise, iş
    ortağı klasörleri) kapsam dışı: kendi üreticileri ve kilitleri var."""
    kok = pathlib.Path(kok); out = []
    for y in re.findall(r"<loc>https://recla\.app/?([^<]*)</loc>", (kok/"sitemap.xml").read_text(encoding="utf-8")) + ["yatirimci"]:
        y = y.strip("/")
        for rel in ([y + ".html", y + "/index.html"] if y else ["index.html"]):
            if (kok/rel).is_file(): out.append(kok/rel); break
    return out

def say(kok):
    kok = pathlib.Path(kok); kotu = 0
    for p in site_dosyalari(kok):
        k = kalan(p.read_text(encoding="utf-8"))
        if k: kotu += 1; print("  KALDI %s %d" % (p.relative_to(kok), len(k)))
    print("iz_ad: kayıt adı kalan sayfa %d" % kotu)
    return 1 if kotu else 0

if __name__ == "__main__":
    a = sys.argv[1:] or ["--say"]
    if "--sina" in a: sys.exit(sina())
    sys.exit(say(a[1] if len(a) > 1 else pathlib.Path(__file__).resolve().parents[2]))
