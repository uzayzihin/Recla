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
Aynı ölçüm yüzünden cevap 101 · 108 ve /yatirimci'deki "bir sayfalık teşhis / sonraki iş günü gelir / teşhis sayfası" sözleri de
kalkar (fiş HEDEF "somut çıktı cümlesi yalnız ölçülmüşse"; bağımsız denetçi #122 E2, 29 Eyl 22:4x). Gönderen sistem kurulup
ölçülünce YAZILI_GONDERIM > 0 yapılır ve söz geri yazılabilir (RTwzCEFL vtt:2705 "something tangible as a bonus").

Nerede basılır (hepsi bu sabitten): kur_landing (adım 1 kartı + SSS "Ne kadar tutar?" → /geo alıntısı), kur_cerceve (/randevu
dürüstlük satırı · /hakkimizda "Ne satıyor"), kur_y (/yatirimci gelir modeli teşhis satırı). Üreticisi basamayan cevap sayfaları
aşağıdaki TABLO ile (zincir_metin ile aynı yol: kaynak + basılı). Teşhis aracı (dogrula.js PAKET) ve teşhis formu e-postası
başka çalışma zamanında: test/teshis-metni.test.mjs onların bu cümleyi birebir taşıdığını sınar.

Kullanım: python3 tools/kur/teshis_metin.py --say     (yasak söz + cevaplarda eksik cümle; varsa çıkış 1)
          python3 tools/kur/teshis_metin.py --uygula  (TABLO'yu cevap kaynağına ve basılı sayfaya uygular)
          python3 tools/kur/teshis_metin.py --sina    (kırmızı örnek yakalanır, yeşil geçer)
"""
import html, pathlib, re, sys
import ka22_yol as K22   # KA22: eski ad → canlı dosya

KOK = pathlib.Path(__file__).resolve().parents[2]

TESHIS_TR = "Teşhis görüşmesi ücretsizdir; ücret, Başlangıç ya da aylık abonelik başlatıldığında başlar."
TESHIS_EN = "The diagnosis call is free; charges begin when the Starter or the monthly subscription is started."
# Görüşmeden sonra adaya yazılı bir şey gönderen, ölçülmüş akış sayısı (29 Eyl 21:5x: canlı n8n 15 aktif akış + DB READ ONLY).
YAZILI_GONDERIM = 0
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
    # Ölçülmemiş yazılı çıktı sözü (YAZILI_GONDERIM = 0): görüşmenin kendisinde çıkan şey kalır (kaçak sayısı + tek proje önerisi).
    ("sonunda bir sayfalık teşhis yazılır ve başlanacak tek proje önerilir.", "sonunda başlanacak tek proje önerilir."),
    ("at the end a one-page diagnosis is written and the one project to start with is recommended.",
     "at the end the one project to start with is recommended."),
    ("kaçan alıcı sayısının ölçümü, bir sayfalık teşhis, tek proje önerisi.", "kaçan alıcı sayısının ölçümü, tek proje önerisi."),
    ("a count of leaked customers, a one-page diagnosis, one project recommendation.", "a count of leaked customers, one project recommendation."),
    ("a count of leaked customers, a one-page diagnosis and one project recommendation.", "a count of leaked customers and one project recommendation."),
    ("numaran geldikten sonra bir kez aranırsın; teşhis, görüşmeden sonraki iş günü gelir.",
     "numaran geldikten sonra bir kez aranırsın; teşhis o görüşmede yapılır."),
    ("once your number arrives you get one call; the diagnosis comes the business day after the call.",
     "once your number arrives you get one call; the diagnosis happens in that call."),
    ("kaçan alıcı sayısının ölçümü ve bir sayfalık teşhis var.", "kaçan alıcı sayısının ölçümü ve tek proje önerisi var."),
    ("includes a count of leaked customers and a one-page diagnosis.", "includes a count of leaked customers and one project recommendation."),
]
# Kalmaması gereken ölçülmemiş yazılı çıktı sözleri (YAZILI_GONDERIM = 0 iken).
YAZILI = re.compile(r"sayfalık teşhis|teşhis sayfas|iş günü gelir|one-page diagnosis|diagnosis pages?\b|business day after the call|yazılı not", re.I)
# Cümlenin bulunması gereken cevap sayfaları (basılı) ve kaynakları.
CEVAPLAR = {"cevap/musteri-kacagi-teshisi.html": "tools/kur/cevap-ek/101-musteri-kacagi-teshisi.json",
            "cevap/recla-nedir-kim-kurdu-nasil-calisir.html": "tools/kur/cevap-ek/108-recla-hakkinda-sss.json"}
# Yalnız tabloya giren (cümle taşımayan) kaynak: cevap_metin.py'nin EN şablonları (101 · 108 "Included: …").
EK_HEDEF = ["tools/kur/cevap_metin.py"]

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
    return [K22.yeni_yol(kok, p) for kv in CEVAPLAR.items() for p in kv] + [kok/p for p in EK_HEDEF]   # KA22: canlı cevap sayfası (kök)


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
        rel = str(p.relative_to(kok))
        if rel not in EK_HEDEF and TESHIS_TR not in html.unescape(s):
            sorun.append("%s: teşhis cümlesi yok" % rel)
        if rel.endswith(".py"):   # yorum satırı ziyaretçiye basılmaz (karar notu "ücretsiz ilk vaka kalktı" diyebilir)
            s = "\n".join(x for x in s.splitlines() if not x.lstrip().startswith("#"))
        sorun += ["%s: yasak söz %r" % (rel, y) for y in yasak_bul(s)]
        if YAZILI_GONDERIM == 0:
            sorun += ["%s: ölçülmemiş yazılı çıktı sözü %r" % (rel, m.group(0)) for m in YAZILI.finditer(html.unescape(s))]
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
        if TESHIS_TR not in b and TESHIS_EN not in b and not YAZILI.search(a):
            hata.append("tablo satırı ne cümleyi taşıyor ne yazılı sözü kaldırıyor: %r" % a[:40])
        if YAZILI.search(b): hata.append("tablo yazılı sözü geri yazıyor: %r" % b[:40])
        if uygula_metin(b)[1]: hata.append("tablo iki kez uygulanıyor: %r" % a[:40])
    for k in ("sonunda bir sayfalık teşhis yazılır", "the diagnosis comes the business day after the call", "görüşme başına bir sayfalık teşhis"):
        if not YAZILI.search(k): hata.append("yazılı söz kırmızısı geçti: %r" % k)
    print("teshis_metin --sina: kırmızı %d · yeşil %d · hata %d%s" % (len(kirmizi), len(yesil), len(hata),
                                                                     "".join("\n  " + x for x in hata)))
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv: sys.exit(1 if sina() else 0)
    if "--uygula" in sys.argv: uygula(); sys.exit(0)
    sys.exit(1 if say() else 0)
