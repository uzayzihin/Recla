# -*- coding: utf-8 -*-
"""Canlı doğruluk şeridi (29 Eyl 2026, fiş Bilinc/orkestra/fisler/uretilen/20260929-1741-canl-do-ruluk-eridi-recla-app.md ·
SONUC Bilinc/orkestra/plan-anlik/20260929-CANLI-DOGRULUK-SONUC.md): üreticisi basamayan dosyalarda yanlış iki sözün TEK tablosu.

Neden bu araç: kur_cevap main'de basamıyor ("site cümlesi sitede birebir yok (50)": landing v6'dan sonra eski site cümleleri
aranıyor; bu şeridin işi değil). K59'un yolu (k59_metin.py --uygula) izlenir: aynı tablo hem KAYNAĞA (cevap_metin.py,
cevap-ek/*.json) hem basılı dosyaya (cevap/*.html, llms.txt) uygulanır; kur_cevap bir gün yeniden basarsa aynı metni basar.

İ03 · "ilk proje ücretsiz, yalnız ilk vaka için" → "ilk vaka bir firma için bir kez ücretsiz". Ana sayfa tek kaynak
(kur_landing.py :396 "Teşhis ücretsiz. İlk vaka bir firma için bir kez ücretsiz." · :397 "The first case is free, once for one
firm."); "İlk Proje" orada ücretli Başlangıç'ın adı ("Otuz Günlük İlk Proje"). Ders Bodmxk4H (Pricing) 02-ALTYAZI-ASR-SES-video1.txt
:284-285 "you're going to do that first project for free." · :292 "You want the killer case study."
İ02 · "Beş dakika içinde … aranırsın" → sayısız. Formdan ilk aramaya geçen süreyi tutan kayıt yok (aktif teşhis akışı 25 Eyl'den
beri 0 koşu; arama insan işi, KARAR-kurulum-form b5). XJUqWH34 02-ALTYAZI-ASR-SES.txt:80 "Lying is never allowed."
İ07 · llms.txt'deki iç unvan "şef" → "lider robot" (EN karşılığı "lead robot", #114 K59; kullanıcı 29 Eyl 02:43 iç unvanlar "Müşteri
sayfasından çıksın"). /robots ailesi ve vaka sayfaları bu şeridin değil (şef kararı K2, 29 Eyl).

Kullanım: python3 tools/kur/dogruluk_metin.py --say       (kalan eski söz; varsa çıkış 1)
          python3 tools/kur/dogruluk_metin.py --uygula    (tabloyu uygular, dosya başına değişiklik sayısı)
          python3 tools/kur/dogruluk_metin.py --sina      (kırmızı örnek yakalanır, yeşil örnek geçer, tablo kendi kendine tutarlı)
"""
import pathlib, sys

KOK = pathlib.Path(__file__).resolve().parents[2]

# Sıra önemli: uzun kalıp önce (kısa kalıp uzununun içinde geçer).
TABLO = [
    # İ03 · TR
    ("İlk vaka sen olabilirsin; bu yüzden ilk proje ücretsiz: yalnız ilk vaka için.",
     "İlk vaka sen olabilirsin: ilk vaka bir firma için bir kez ücretsiz."),
    ("İlk proje ücretsiz, yalnız ilk vaka için", "İlk vaka bir firma için bir kez ücretsiz"),
    ("ilk proje ücretsiz, yalnız ilk vaka için", "ilk vaka bir firma için bir kez ücretsiz"),
    # İ03 · EN
    ("The first case study could be yours; so the first project is free: first case study only.",
     "The first case study could be yours: the first case is free, once for one firm."),
    ("The first project is free too, but for one business only: the one that becomes Recla's first case study.",
     "The first case is free too, once for one firm: the one that becomes Recla's first case study."),
    ("The first project is free, only for the first case study", "The first case is free, once for one firm"),
    # İ02 · TR
    ("Beş dakika içinde bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.",
     "Bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter."),
    ("formu dolduran kişiyi beş dakika içinde bir insan bir kez arar;", "formu dolduran kişiyi bir insan bir kez arar;"),
    # İ02 · EN
    ("You get one call within five minutes; if there's no answer", "You get one call; if there's no answer"),
    ("a person calls whoever fills in the form once within five minutes; if there's no answer",
     "a person calls whoever fills in the form once; if there's no answer"),
    # İ07 · llms.txt
    ("; şef işi böler ve çıkan işi", "; lider robot işi böler ve çıkan işi"),
    ("Üst rol. Şefin denetçisinin hükümlerinin", "Üst rol. Lider robotun denetçisinin hükümlerinin"),
]
# Kalmaması gereken çekirdek sözler (tablonun kaçırdığı bir biçim de yakalansın diye kalıptan geniş).
YASAK = ("ilk proje ücretsiz", "İlk proje ücretsiz", "first project is free", "Beş dakika içinde", "beş dakika içinde bir insan",
         "within five minutes", "şef işi böler", "Şefin denetçisinin")

def hedefler(kok=KOK):
    """Üreticisi basamayan dosyalar + onların kaynağı. robots*.html ve robots/** bu şeridin değil (şef, 29 Eyl)."""
    h = sorted((kok/"cevap").glob("*.html")) + [kok/"llms.txt"]
    h += sorted((kok/"tools"/"kur"/"cevap-ek").glob("*.json")) + [kok/"tools"/"kur"/"cevap_metin.py"]
    return [p for p in h if p.is_file()]

def uygula_metin(s):
    n = 0
    for a, b in TABLO:
        n += s.count(a); s = s.replace(a, b)
    return s, n

def kalan(s):
    return {y: s.count(y) for y in YASAK if y in s}

def uygula(kok=KOK):
    top = 0
    for p in hedefler(kok):
        s = p.read_text(encoding="utf-8"); y, n = uygula_metin(s)
        if n:
            p.write_text(y, encoding="utf-8"); top += n
            print("  %-100s %d" % (p.relative_to(kok), n))
    print("dogruluk_metin: %d değişiklik" % top)
    return top

def say(kok=KOK):
    kotu = {}
    for p in hedefler(kok):
        k = kalan(p.read_text(encoding="utf-8"))
        if k: kotu[str(p.relative_to(kok))] = k
    for d, k in kotu.items(): print("  KALDI %s %s" % (d, k))
    print("dogruluk_metin: kalan eski söz %d dosyada" % len(kotu))
    return 1 if kotu else 0

def sina():
    hata = []
    kirmizi = ["Bu yüzden ilk proje ücretsiz, yalnız ilk vaka için.", "The first project is free, only for the first case study.",
               "Formu doldurunca: Beş dakika içinde bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.",
               "You get one call within five minutes; if there's no answer, one reminder the same day, then it stops."]
    for k in kirmizi:
        if not kalan(k): hata.append("kırmızı örnek yakalanmadı: %r" % k)
        y, n = uygula_metin(k)
        if n == 0 or kalan(y): hata.append("tablo kırmızı örneği düzeltmedi: %r → %r" % (k, y))
    yesil = ["Teşhis ücretsiz. İlk vaka bir firma için bir kez ücretsiz.", "Başlangıç: Otuz Günlük İlk Proje.",
             "The first case is free, once for one firm.", "On beş dakikalık müşteri kaçağı teşhisi."]
    for g in yesil:
        if kalan(g): hata.append("yeşil örnekte yanlış alarm: %r" % g)
        if uygula_metin(g)[1]: hata.append("tablo yeşil örneği değiştirdi: %r" % g)
    for a, b in TABLO:
        if kalan(b): hata.append("tablonun yeni metni yasak söz taşıyor: %r" % b)
    for h in hata: print("  ✗", h)
    print("dogruluk_metin --sina: kırmızı %d · yeşil %d · hata %d" % (len(kirmizi), len(yesil), len(hata)))
    return 1 if hata else 0

if __name__ == "__main__":
    a = sys.argv[1:] or ["--say"]
    if "--sina" in a: sys.exit(sina())
    if "--uygula" in a: uygula()
    sys.exit(say())
