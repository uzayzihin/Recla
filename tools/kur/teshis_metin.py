# -*- coding: utf-8 -*-
"""Teşhis metni şeridi (29 Eyl 2026, fiş Bilinc/orkestra/fisler/uretilen/20260929-2141-te-his-metni-g-r-me-cretsiz-de.md ·
SONUC Bilinc/orkestra/plan-anlik/20260929-TESHIS-METNI-SONUC.md): teşhis görüşmesinin ücret cümlesinin TEK KAYNAĞI.

Karar: kullanıcı 29 Eyl 19:11 "ucretsiz yok artik" (ücretsiz ilk iş kontenjanını 4 sitelik zincir doldurdu) + 21:24 (birebir)
"ucretiz kotamizi interneti fetih etme zinciri kaptı.; derslerın talimatlari karar versin." Kaynak İzi hükmü (eylem defteri
29 Eyl 21:40): ilk görüşme / teşhis ÜCRETSİZ, ücretsiz İŞ yok, ücret teklifte.
  RTwzCEFL (POWER UP #1097) 00-ALTYAZI-en-auto.vtt:2713 "do a free strategy call." · :2705 "You got to make sure they have
    something tangible as a bonus"
  vnigEOnG (GET PAID NOW) 00-ALTYAZI-en.vtt:3073 "let me send you an invoice" (ücret teklifte, iş ücretli)
  y7Od6Ha0 (Diagnosis First) 00-ALTYAZI-en.vtt:389 "Never pitch inside discovery or diagnosis." (cümlede satış vaadi yok)
Cümle [TÜRETİLDİ]. Fişin taslağı "ücret aylık aboneliği başlatırsan başlar"; iki fark ölçülerek:
  (1) "Başlangıç ya da" eklendi: / ve /hakkimizda "Teşhisten sonra iki yol var: Başlangıç ya da Aylık Abonelik" diyor; yalnız
      abonelik anılırsa Başlangıç ücretsiz okunur (fiş İŞ 2: ücretsiz İŞ ima eden cümle kalkar).
  (2) Kişisiz kip ("başlatıldığında"): cümle hem "sen" (/, /randevu, e-posta) hem "siz" (/yatirimci) diliyle yazılan
      sayfalarda BİREBİR aynı basılır.
"Yazılı not alırsın" cümlede YOK: 29 Eyl 21:5x ölçümü, görüşmeden sonra adaya yazılı bir şey gönderen akış 0 (SONUC §2).

Nerede basılır (hepsi bu sabitten): kur_landing (adım 1 kartı + SSS "Ne kadar tutar?" → /geo alıntısı), kur_cerceve (/randevu
dürüstlük satırı · /hakkimizda "Ne satıyor"), kur_y (/yatirimci gelir modeli teşhis satırı). Üreticisi basamayan cevap sayfaları
aşağıdaki TABLO ile (zincir_metin ile aynı yol: kaynak + basılı). Teşhis aracı (dogrula.js PAKET) ve teşhis formu e-postası
başka çalışma zamanında: test/teshis-metni.test.mjs onların bu cümleyi birebir taşıdığını sınar.

Kullanım: python3 tools/kur/teshis_metin.py --say     (yasak söz + cevaplarda eksik cümle; varsa çıkış 1)
          python3 tools/kur/teshis_metin.py --uygula  (TABLO'yu cevap kaynağına ve basılı sayfaya uygular)
          python3 tools/kur/teshis_metin.py --sina    (kırmızı örnek yakalanır, yeşil geçer)
"""
import html, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]

TESHIS_TR = "Teşhis görüşmesi ücretsizdir; ücret, Başlangıç ya da aylık abonelik başlatıldığında başlar."
TESHIS_EN = "The diagnosis call is free; charges begin when the Starter or the monthly subscription is started."
# Cümlenin yanındaki kaynak izi çipi: kimlik sözlüğünde (kimlikler3.js) kayıtlı olanlar. RTwzCEFL kartsız, sözlükte yok (SONUC §6).
DERS = ("vnigEOnG", "y7Od6Ha0")

# Üreticisi basamayan cevap sayfaları: kaynak (cevap-ek/*.json) + basılı (cevap/*.html). Uzun kalıp önce; tekrar koşunca 0.
TABLO = [
    ("Hayır: tek görüşme, bir kez, sonrasında yükümlülük yok. Kurulum ayrı fiyatlanır;",
     "Hayır: tek görüşme, bir kez, sonrasında yükümlülük yok. " + TESHIS_TR + " Kurulum ayrı fiyatlanır;"),
    ("No: one call, once, no obligation afterwards. Setup is priced separately;",
     "No: one call, once, no obligation afterwards. " + TESHIS_EN + " Setup is priced separately;"),
    ("Ad, telefon, işletme adı yeter; bir kez, yükümlülük yok. Hariç olanlar:",
     "Ad, telefon, işletme adı yeter; bir kez, yükümlülük yok. " + TESHIS_TR + " Hariç olanlar:"),
    ("Name, phone and business name are enough; once, no obligation. Excluded:",
     "Name, phone and business name are enough; once, no obligation. " + TESHIS_EN + " Excluded:"),
]
# Cümlenin bulunması gereken cevap sayfaları (basılı) ve kaynakları.
CEVAPLAR = {"cevap/musteri-kacagi-teshisi.html": "tools/kur/cevap-ek/101-musteri-kacagi-teshisi.json",
            "cevap/recla-nedir-kim-kurdu-nasil-calisir.html": "tools/kur/cevap-ek/108-recla-hakkinda-sss.json"}

# Kalmaması gereken sözler: ücretsiz İŞ ve teşhis aracının eski paketi (29 Eyl 21:5x canlıda ölçüldü: dogrula.js:151).
# Katlanmış metinde aranır (Recla/CLAUDE.md §2: "İlk" büyük İ ile de yakalansın; JS'te /iu İ'yi i'ye katlamıyor). Kalıplar katlı yazılır.
# test/teshis-metni.test.mjs YASAK aynı küme; iki taraf da --sina / kırmızı örnekle sınanır.
YASAK = re.compile(r"ucretsiz,? ilk (?:is|proje|vaka)|ilk (?:is|proje|vaka)[^.;]{0,20}ucretsiz|pilot · ucretsiz|"
                   r"ucretsiz, yalniz ilk vaka|\"ad\": ?\"pilot\"|ad: 'pilot'|ucretsiz pilot|ucretsiz paket|free first (?:job|project|case)|"
                   r"first (?:job|project|case) (?:is )?(?:for )?free|free package")
# Recla'nın teklifi olmayan izinli bağlamlar (zincir-vaka IZIN ile aynı: öğrenciye "ilk işi ücretsiz yap" dersi).
IZINLI = re.compile(r"ilk isi[^.?]{0,70}ucretsiz|first job for free")
_KATLA = str.maketrans("ÇĞIİÖŞÜÂÎÛçğıöşüâîû", "cgiiosuaiucgiosuaiu")


def katla(s):
    return s.translate(_KATLA).lower()


def yasak_bul(metin):
    s = katla(html.unescape(metin))
    return [m.group(0) for m in YASAK.finditer(s) if not IZINLI.search(s[max(0, m.start() - 20):m.end() + 70])]


def uygula_metin(s):
    n = 0
    for a, b in TABLO:
        c = s.count(a)
        if c: n += c; s = s.replace(a, b)
    return s, n


def hedefler(kok=KOK):
    return [kok/p for kv in CEVAPLAR.items() for p in kv]


def uygula(kok=KOK):
    top = 0
    for p in hedefler(kok):
        s = p.read_text(encoding="utf-8")
        y, n = uygula_metin(s)
        if n:
            p.write_text(y, encoding="utf-8"); top += n
            print("  %-60s %d" % (p.relative_to(kok), n))
    print("teshis_metin: %d değişiklik" % top)
    return top


def say(kok=KOK):
    sorun = []
    for p in hedefler(kok):
        s = p.read_text(encoding="utf-8")
        if TESHIS_TR not in html.unescape(s):
            sorun.append("%s: teşhis cümlesi yok" % p.relative_to(kok))
        sorun += ["%s: yasak söz %r" % (p.relative_to(kok), y) for y in yasak_bul(s)]
    print("teshis_metin: sorun %d%s" % (len(sorun), "".join("\n  " + x for x in sorun)))
    return sorun


def sina():
    hata = []
    kirmizi = ["Pilot · ücretsiz, yalnız ilk vaka için", "İlk proje ücretsiz.", "ücretsiz ilk iş", "Ücretsiz ilk vaka çalışması",
               '"paket": {"ad": "Pilot", "ucret": "x"}', "const PAKET = { ad: 'Pilot' }", "The first project is free.",
               "Ücretsiz paket", "ilk vaka için ücretsiz"]
    yesil = [TESHIS_TR, TESHIS_EN, "Önce tanıdıklarından başla, ilk işi ölçülmüş bir vaka karşılığında ücretsiz yap.",
             "Recla'nın ilk vakası kendi zinciri: PCS Yazılım'ın ve kurucusunun dört sitesi."]
    for k in kirmizi:
        if not yasak_bul(k): hata.append("kırmızı geçti: %r" % k)
    for y in yesil:
        if yasak_bul(y): hata.append("yeşil durdu: %r → %r" % (y, yasak_bul(y)))
    # tablo tutarlılığı: her yeni metin cümleyi taşır, eskisi yeninin içinde değil (ikinci koşu 0)
    for a, b in TABLO:
        if TESHIS_TR not in b and TESHIS_EN not in b: hata.append("tablo satırı cümleyi taşımıyor: %r" % a[:40])
        if uygula_metin(b)[1]: hata.append("tablo iki kez uygulanıyor: %r" % a[:40])
    print("teshis_metin --sina: kırmızı %d · yeşil %d · hata %d%s" % (len(kirmizi), len(yesil), len(hata),
                                                                     "".join("\n  " + x for x in hata)))
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv: sys.exit(1 if sina() else 0)
    if "--uygula" in sys.argv: uygula(); sys.exit(0)
    sys.exit(1 if say() else 0)
