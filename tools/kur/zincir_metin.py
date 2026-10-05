# -*- coding: utf-8 -*-
"""Zincir vaka şeridi (29 Eyl 2026, fiş Bilinc/orkestra/fisler/uretilen/20260929-1913-zincir-vakas-cretsiz-ilk-i-kal.md ·
SONUC Bilinc/orkestra/plan-anlik/20260929-ZINCIR-VAKA-SONUC.md): üreticisi basamayan dosyalarda ücretsiz teklif sözlerinin TEK tablosu.

Karar: kullanıcı 29 Eyl 19:11 (birebir) "ucretsiz yok artik ilk ucretsiz proje haklarimizi / pcssoft.org / uzayzihin.com /
cryptohighway.app / recla.app / zincir yapilanmasi ve interneti fetih etme projesi olarak bu zincir interneti fetih ederken ucretsiz
ilk iş kontejyanını doldurmuş oldu artık killer case bu zincir olacak." Ders vnigEOnG (GET PAID NOW) 00-ALTYAZI-en.vtt:33
"I do the first project for free, and once you're the killer case study, you'll start to charge."

Ne değişir: (1) "ilk vaka bir firma için bir kez ücretsiz" ve ücretsiz proje sözlerinin hepsi kalkar; yerine Recla'nın ilk vakası =
kendi zinciri (PCS Yazılım'ın ve kurucusunun dört sitesi, /vaka/zincir). (2) Teşhis için ücretli/ücretsiz iddiası yazılmaz
(fiş İŞ 2): "Teşhis sıfır", "Fiyat: 0", "teşhis ücretsiz", "free diagnosis" kalkar; teşhisin ne olduğu kalır (on beş dakikalık
görüşme, bir kez, yükümlülük yok).
  29 Eyl 21:40 (Kaynak İzi hükmü, kullanıcı 21:24 "derslerın talimatlari karar versin"): (2) güncellendi, teşhis GÖRÜŞMESİ
  ücretsizdir; cümlenin TEK kaynağı teshis_metin.py (TESHIS_TR/EN). Aşağıdaki YASAK kalıpları o cümleyi taşımaz, geçerli kalır.
Kalan "ücretsiz/free" sözleri Recla'nın teklifi değil: üçüncü tarafların ücretsiz denemesi (GEO araçları karşılaştırması), n8n'in
ücretsiz sürümü, öğrenciye/ajans kurana verilen "ilk işi ücretsiz yap" dersi (hdeDjMxG · UlyZHxIs). Kapı: test/zincir-vaka.test.mjs.

Yol (#117 dogruluk_metin ve K59 k59_metin ile aynı): kur_cevap main'de basamıyor; tablo hem KAYNAĞA (cevap_metin.py, cevap-ek/*.json)
hem basılı dosyaya (cevap/*.html, llms.txt) uygulanır. Kaynak ile basılı metin bazı sayfalarda farklı (iddia eşleme, _duzelt); iki
biçim de tabloda. Sıra önemli: uzun kalıp önce.

Kullanım: python3 tools/kur/zincir_metin.py --say       (kalan ücretsiz teklif sözü; varsa çıkış 1)
          python3 tools/kur/zincir_metin.py --uygula    (tabloyu uygular, dosya başına değişiklik sayısı)
          python3 tools/kur/zincir_metin.py --sina      (kırmızı örnek yakalanır, yeşil örnek geçer, tablo kendi kendine tutarlı)
"""
import html, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]

ILK_TR = "Recla'nın ilk vakası kendi zinciri: PCS Yazılım'ın ve kurucusunun dört sitesi."
ILK_EN = "Recla's first case is its own chain: the four sites of PCS Yazılım and its founder."

TABLO = [
    # ---- TR · bileşik cümleler (önce) ----
    ("Recla da aynısını yapıyor: İlk vaka çalışması ücretsizdir; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi.",
     "Recla da aynısını yaptı: ilk vakası kendi zinciri, PCS Yazılım'ın ve kurucusunun dört sitesi."),
    ("İlk vaka, Recla'nın yayımlayacağı ilk ölçülmüş müşteri örneğidir; ilk projenin karşılığı, sonucun öncesi ve sonrasıyla yayımlanma izni ve kısa bir müşteri yorumudur (teyit cümlesi).",
     ILK_TR[:-1] + "; bu bir müşteri sonucu değil."),
    (" yazan model şu: teşhis ücretsiz. İlk proje de ücretsiz, ama tek bir işletme için: Recla'nın ilk vaka çalışması olacak işletme için. Vaka çıktıktan sonra her proje ücretlidir;",
     " yazan model şu: ilk adım on beş dakikalık teşhis; her proje ücretlidir;"),
    ("kendi sitesinde teşhis dışında bir tutar da yazmıyor.", "kendi sitesinde bir tutar da yazmıyor."),
    ("Ücretsiz proje tek bir işletmeye yapılır: Recla'nın ilk vaka çalışması olacak işletmeye. Karşılığında işletme, işin adıyla yayımlanmasına izin verir, sonuç önce ve sonra ölçülür ve işletme kısa bir görüş cümlesi yazar. Vaka çıktıktan sonra ücretsiz proje yapılmaz. Ondan sonraki projelerde: ",
     "Her proje ücretlidir. " + ILK_TR + " "),
    ("Ücretsiz proje tek bir işletmeye, Recla'nın ilk vaka çalışması olacak işletmeye yapılır. İlk vakanın karşılığında işletme adıyla yayımlanmaya izin verir; öncesi ve sonrası ölçülür, kısa bir görüş cümlesi yazar. Vaka çıktıktan sonra ücretsiz proje yapılmaz. Ondan sonraki projelerde: ",
     "Her proje ücretlidir. " + ILK_TR + " "),
    ("Müşteri sonucu olan vaka yok. Ücretsiz proje tek bir işletmeye yapılır: Recla'nın ilk vaka çalışması olacak işletmeye. Karşılığında işletme, işin adıyla yayımlanmasına izin verir, sonuç önce ve sonra ölçülür ve işletme kısa bir görüş cümlesi yazar. Vaka çıktıktan sonra ücretsiz proje yapılmaz. Yayında iki kayıt var:",
     "Müşteri sonucu olan vaka yok. " + ILK_TR + " Yayında ayrıca iki kayıt var:"),
    ("Evet. Fiyat: 0. Ad, telefon, işletme adı. Ücretsiz, bir kez, yükümlülük yok.",
     "On beş dakikalık bir görüşme: müşterinin nereden kaçtığı konuşulur ve parayı getiren tek proje önerilir. Ad, telefon, işletme adı yeter; bir kez, yükümlülük yok."),
    ("Recla'nın teşhisi gerçekten ücretsiz mi?", "Recla'nın teşhisinde ne var, ne yok?"),
    ("Müşteri kaçağı teşhisi ücretli mi?", "Müşteri kaçağı teşhisinden sonra bir şey almak zorunda mıyım?"),
    ("Hayır, Recla'da teşhis ücretsiz: tek görüşme, bir kez, sonrasında yükümlülük yok.", "Hayır: tek görüşme, bir kez, sonrasında yükümlülük yok."),
    ("Teşhis. Recla'da on beş dakikalık müşteri kaçağı teşhisi ücretsizdir; tek görüşme, bir kez, sonrasında yükümlülük yok.",
     "Teşhis. Recla'da ilk adım on beş dakikalık müşteri kaçağı teşhisidir; tek görüşme, bir kez, sonrasında yükümlülük yok."),
    ("Fiyat: 0. İşletmende para nereden kaçıyor.", "İşletmende para nereden kaçıyor."),
    ("Teşhis sıfır, ilk vaka projesi ücretsiz; GEO'yu", "Fiyat kapsamdan sonra verilir; GEO'yu"),
    ("Teşhis ücretsiz, ilk vaka projesi ücretsiz; öbürlerinin fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
     "Fiyat kapsam yazıldıktan sonra görüşmede verilir."),
    ("İlk vaka projesi ücretsiz. Sonraki bir kurulumun sabit", "Bir kurulumun sabit"),
    ("İlk görüşme olan teşhis ücretsiz.", "İlk görüşme teşhistir."),
    ("Teşhis ücretsiz; ilk teşhisin adı çıkarılmış kaydı ", "İlk teşhisin adı çıkarılmış kaydı "),
    ("Recla'da teşhis ücretsizdir. İlk vaka bir firma için bir kez ücretsiz. ", ""),
    ("Fiyat: Teşhis sıfır. İlk vaka bir firma için bir kez ücretsiz. ", "Fiyat: "),
    ("fiyat şöyle: Teşhis sıfır. İlk vaka bir firma için bir kez ücretsiz. ", "fiyat şöyle: "),
    ("Teşhis sıfır. İlk vaka bir firma için bir kez ücretsiz. ", ""),
    ("Teşhis sıfır. Kapsamı görmeden", "Kapsamı görmeden"),
    ("Teşhis sıfır, ilk vaka projesi ücretsiz; GEO&#x27;yu", "Fiyat kapsamdan sonra verilir; GEO&#x27;yu"),
    ("İlk vaka bir firma için bir kez ücretsiz. ", ""),
    ('  "Fiyat: 0.",\n', ""),
    ("İlk vaka sen olabilirsin: ilk vaka bir firma için bir kez ücretsiz.", ILK_TR),
    ("İlk vaka çalışması ücretsizdir; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi.", ILK_TR),
    ("İlk vaka bir firma için bir kez ücretsiz: karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi.", ILK_TR),
    ("Ücretsiz projenin koşulları ", "Fiyatın nasıl verildiği "),
    ("Fiyatın ve ilk vakanın koşulları ", "Fiyatın nasıl verildiği "),
    ("İlk vakanın koşulu ", "Fiyatın nasıl verildiği "),
    ("Fiyat: Fiyatın nasıl verildiği", "Fiyatın nasıl verildiği"),
    ("fiyat şöyle: Fiyatın nasıl verildiği", "fiyatın nasıl verildiği"),
    ("Fiyat: Sonraki işin fiyatı kapsam", "Fiyat kapsam"),
    ("Sonraki işin fiyatı", "İşin fiyatı"),
    ("Vaka çıktıktan sonra her proje ücretlidir;", "Her proje ücretlidir;"),
    (" Vaka çıktıktan sonra ücretsiz proje yapılmaz.", ""),
    # ---- TR · teşhis sıfatı ----
    ("on beş dakikalık ücretsiz müşteri kaçağı teşhisi", "on beş dakikalık müşteri kaçağı teşhisi"),
    ("Ücretsiz teşhis bir kezdir.", "Teşhis bir kezdir."),
    ("önce ücretsiz teşhis, sonra", "önce teşhis, sonra"),
    ("on beş dakikalık ücretsiz bir teşhisle başlar", "on beş dakikalık bir teşhisle başlar"),
    ("işe ücretsiz on beş dakikalık teşhisle başlıyor", "işe on beş dakikalık teşhisle başlıyor"),
    ("müşteri kaçağını ücretsiz teşhis eder", "müşteri kaçağını teşhis eder"),
    ("on beş dakikalık ücretsiz bir görüşme (teşhis)", "on beş dakikalık bir görüşme (teşhis)"),
    ("; Recla'da ücretsiz, sonucu henüz sıfır.", "; Recla'da sonucu henüz sıfır."),
    ("ürünü ve bu teşhisi ücretsiz yapıyor;", "ürünü ve bu teşhisi yapıyor;"),
    ("Müşteri kaçağı teşhisi · 15 dakika, ücretsiz.", "Müşteri kaçağı teşhisi · 15 dakika."),
    ("On beş dakikalık ücretsiz teşhis;", "On beş dakikalık teşhis;"),
    ("Ücretsiz, bir kez, yükümlülük yok.", "On beş dakika, bir kez, yükümlülük yok."),
    # ---- EN · bileşik cümleler (önce) ----
    ("Recla does the same: The first case study is free; in return you give permission to use the case, the measured before and after, and a testimonial.",
     "Recla did the same: its first case is its own chain, the four sites of PCS Yazılım and its founder."),
    ("The first case study is the first measured client example Recla will publish; in return for the first project, you allow the result to be published with its before and after, plus a short client comment (a testimonial).",
     ILK_EN[:-1] + "; it is not a client result."),
    (" is: the diagnosis is free. The first case is free too, once for one firm: the one that becomes Recla's first case study. After the case study, every project is paid;",
     " is: the first step is a fifteen-minute diagnosis; every project is paid;"),
    ("its own site shows no amount other than for the diagnosis.", "its own site shows no amount."),
    ("The free project is done for one business only: the one that becomes Recla's first case study. In return the business allows the work to be published under its name, the result is measured before and after, and the business writes a short testimonial. Once the case study is out, no more free projects are done. For projects after that: ",
     "Every project is paid. " + ILK_EN + " "),
    ("The free project is for one business only: the one that becomes Recla's first case study. In return for the first case, the business lets the work be published under its name; the before and after are measured, and it writes a short testimonial. After the case study, there are no more free projects. For projects after that: ",
     "Every project is paid. " + ILK_EN + " "),
    ("There is no case with a client result. The free project is done for one business only: the one that becomes Recla's first case study. In return the business allows the work to be published under its name, the result is measured before and after, and the business writes a short testimonial. Once the case study is out, no more free projects are done. Two records are published:",
     "There is no case with a client result. " + ILK_EN + " Two more records are published:"),
    ("Yes. Price: 0. Name, phone, business name. Free, once, no obligation.",
     "A fifteen-minute call: where customers slip away is discussed and the one project that brings in money is recommended. Name, phone and business name are enough; once, no obligation."),
    ("Is Recla's diagnosis really free?", "What is in Recla's diagnosis, and what isn't?"),
    ("Does the customer-leak diagnosis cost anything?", "Do I have to buy anything after the customer-leak diagnosis?"),
    ("No, at Recla the diagnosis is free: one call, once, no obligation afterwards.", "No: one call, once, no obligation afterwards."),
    ("Diagnosis. At Recla the fifteen-minute customer-leak diagnosis is free: one call, once, no obligation afterwards.",
     "Diagnosis. At Recla the first step is the fifteen-minute customer-leak diagnosis: one call, once, no obligation afterwards."),
    ("Price: 0. Where money leaks", "Where money leaks"),
    ("The diagnosis is free and the first case-study project is free; the price of the rest is given in a conversation after the scope is written.",
     "The price is given in a conversation after the scope is written."),
    ("The first case-study project is free. A later setup has no fixed", "A setup has no fixed"),
    ("The first conversation, the diagnosis, is free.", "The first conversation is the diagnosis."),
    ("The diagnosis is free; the anonymised record of the first one is ", "The anonymised record of the first diagnosis is "),
    ("At Recla the diagnosis is free. The first case is free, once for one firm. ", ""),
    ("Price: Diagnosis: zero. The first case is free, once for one firm. ", "Price: "),
    ("is this: Diagnosis: zero. The first case is free, once for one firm. ", "is this: "),
    ("Diagnosis: zero. The first case is free, once for one firm. ", ""),
    ("Diagnosis: zero. Without", "Without"),
    ("The first case is free, once for one firm. ", ""),
    ("The first case study could be yours: the first case is free, once for one firm.", ILK_EN),
    ("The first case study is free; in return you give permission to use the case, the measured before and after, and a testimonial.", ILK_EN),
    ("The free project's terms are on ", "How the price is set is on "),
    ("The free project's terms: ", "How the price is set: "),
    ("The first case study's terms: ", "How the price is set: "),
    ("What Recla charges, and what the free first case asks in return, is in ", "What Recla charges is in "),
    ("What the free first case asks in return is in ", "How the price is set is in "),
    (" In return for the first case, the business lets the work be published under its name; the before and after are measured, and it writes a short testimonial.", ""),
    ("Price: The price of any later work is given", "Price: given"),
    ("Price: the price of the work is given", "Price: given"),
    ("The price of any later work", "The price of the work"),
    ("Price: Later work is priced", "Price: the work is priced"),
    ("After the case study, every project is paid;", "Every project is paid;"),
    (" Once the case study is out, no more free projects are done.", ""),
    (" After the case study, there are no more free projects.", ""),
    # ---- EN · teşhis sıfatı ----
    ("a free fifteen-minute customer-leak diagnosis", "a fifteen-minute customer-leak diagnosis"),
    ("The free diagnosis happens once.", "The diagnosis happens once."),
    ("first a free diagnosis, then", "first a diagnosis, then"),
    ("it starts with a free fifteen-minute diagnosis", "it starts with a fifteen-minute diagnosis"),
    ("starts with a free fifteen-minute diagnosis", "starts with a fifteen-minute diagnosis"),
    ("a free fifteen-minute call (a diagnosis)", "a fifteen-minute call (a diagnosis)"),
    ("does this diagnosis for free;", "does this diagnosis;"),
    ("its diagnosis is free and prices come after a written scope.", "prices come after a written scope."),
    ("Free, once, no obligation.", "Fifteen minutes, once, no obligation."),
    # soğuk okur (29 Eyl 20:0x) 8: "sonraki projelerde" ilk projenin farklı (ücretsiz) olduğunu ima ediyordu
    ("kapsamla ve, sonraki projelerde, hedef tutarsa ödenen primle hesaplanır.", "kapsamla ve hedef tutarsa ödenen primle hesaplanır."),
    ("based on scope and, for later projects, a bonus paid only if the target is hit.", "based on scope and a bonus paid only if the target is hit."),
    # açıklama boyu 150-160 (TBhS34km; test/baslik-uzunlugu): sıfat çıkınca kısalan dört açıklama anlamlı sözle tamamlanır
    ("Recla's client installer is still being built; prices come after a written scope.",
     "Recla's client installer is still being built; its prices come after a written scope and a short call."),
    ("Müşteri kaçağı teşhisi bunu on beş dakikada arar; Recla'da sonucu henüz sıfır.",
     "Müşteri kaçağı teşhisi bunu on beş dakikada arar; Recla'da müşteri sonucu henüz sıfır."),
    ("müşteri kaçağını teşhis eder, tek projeyi kurar.", "müşteri kaçağını görüşmede teşhis eder, tek projeyi kurar."),
    ("Recla piyasa fiyatını ölçmedi; kendi fiyatı yazılı kapsamdan çıkar. Fiyat kapsamdan sonra verilir; GEO'yu müşteriye kuran robot henüz hazır değil.",
     "Recla piyasa fiyatını ölçmedi; kendi fiyatı yazılı kapsamdan çıkar ve teşhis görüşmesinde verilir. GEO'yu müşteri sitesine kuran robot henüz hazır değil."),
]

# Kalmaması gereken çekirdek sözler (Recla'nın teklifi olarak ücretsiz). Tablonun kaçırdığı biçimi de yakalasın diye geniş;
# üçüncü taraf ve öğrenci dersi cümleleri bu sözleri taşımaz (--sina yeşil örnekleri).
YASAK = ("bir kez ücretsiz", "ilk vaka projesi ücretsiz", "İlk vaka projesi ücretsiz", "İlk vaka çalışması ücretsiz", "ücretsizdir: bir firma",
         "Teşhis sıfır", "teşhis ücretsiz", "Teşhis ücretsiz", "teşhisi ücretsiz", "ücretsiz teşhis", "Ücretsiz teşhis", "ücretsiz müşteri kaçağı",
         "ücretsiz bir teşhis", "Ücretsiz proje", "ücretsiz proje", "Ücretsiz, bir kez", "Fiyat: 0", "İlk proje de ücretsiz",
         "Recla'da ücretsiz", "bu teşhisi ücretsiz", "15 dakika, ücretsiz", "gerçekten ücretsiz", "ücretsiz on beş",
         "first case is free", "first case study is free", "case-study project is free", "Diagnosis: zero", "diagnosis is free",
         "free diagnosis", "free fifteen", "free project", "Free, once", "Price: 0", "diagnosis for free", "really free",
         "free first case", "first case is separate from the Starter and free")

# KARAR A (şef a0fe6e37, 3 Eki 22:51, eylem-defteri/20261003.jsonl; TEK-TAM-SONUC §3): "'ücretsiz' yalnız 15 dk teşhis görüşmesi,
# yalnız index + llms.txt; öteki her yerde 29 Eyl-1 Eki 'ücretsiz 0' testleri sürer". #130 A3 ilk ekran sözü (kur_landing.py:50) llms.txt
# başlığına da basılır. İzin dosya + birebir kalıp: yalnız llms.txt'te, yalnız "on beş dakikalık" + "ücretsiz teşhis" birlikteliği
# sayımdan düşer; teşhis dışı "ücretsiz" (ör. "ücretsiz proje"), on beş dakikasız "ücretsiz teşhis" ve cevap sayfalarındaki aynı söz KALIR.
IZINLI = {"llms.txt": ("on beş dakikalık ücretsiz teşhis",)}

def hedefler(kok=KOK):
    """Üreticisi basamayan dosyalar + onların kaynağı (dogruluk_metin ile aynı küme). robots*.html ve robots/** bu şeridin değil."""
    h = sorted((kok/"cevap").glob("*.html")) + [kok/"llms.txt"]
    h += sorted((kok/"tools"/"kur"/"cevap-ek").glob("*.json")) + [kok/"tools"/"kur"/"cevap_metin.py"]
    return [p for p in h if p.is_file()]

def _bicimler(a, b):
    """Aynı söz basılı HTML'in öznitelik ve meta içeriğinde kesme işareti &#x27; olarak durur (html.escape): iki biçim de uygulanır."""
    yield a, b
    if "'" in a: yield a.replace("'", "&#x27;"), b.replace("'", "&#x27;")

def uygula_metin(s):
    n = 0
    for a0, b0 in TABLO:
        for a, b in _bicimler(a0, b0):
            c = s.count(a)
            if c: n += c; s = s.replace(a, b)
    return s, n

def kalan(s, rel=None):
    s = html.unescape(s)   # öznitelikteki &#x27;/&quot; biçimi de sayılır
    for izin in IZINLI.get(rel, ()):
        s = s.replace(izin, " ")
    return {y: s.count(y) for y in YASAK if y in s}

def uygula(kok=KOK):
    top = 0
    for p in hedefler(kok):
        s = p.read_text(encoding="utf-8"); y, n = uygula_metin(s)
        if n:
            p.write_text(y, encoding="utf-8"); top += n
            print("  %-100s %d" % (p.relative_to(kok), n))
    print("zincir_metin: %d değişiklik" % top)
    return top

def say(kok=KOK):
    kotu = {}
    for p in hedefler(kok):
        k = kalan(p.read_text(encoding="utf-8"), p.relative_to(kok).as_posix())
        if k: kotu[str(p.relative_to(kok))] = k
    for d, k in kotu.items(): print("  KALDI %s %s" % (d, k))
    print("zincir_metin: kalan ücretsiz teklif sözü %d dosyada" % len(kotu))
    return 1 if kotu else 0

def sina():
    hata = []
    kirmizi = ["Fiyat: Teşhis sıfır. İlk vaka bir firma için bir kez ücretsiz. Fiyatın ve ilk vakanın koşulları ",
               "Müşteri sonucu yok. İlk vaka çalışması ücretsizdir; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi.",
               "Ad, telefon, işletme adı. Ücretsiz, bir kez, yükümlülük yok.",
               "Price: Diagnosis: zero. The first case is free, once for one firm. The price of any later work is given in a conversation.",
               "Recla's answer to this question: a free fifteen-minute customer-leak diagnosis, followed by building the one project.",
               '<meta name="description" content="Müşteri kaçağı teşhisi bunu on beş dakikada arar; Recla&#x27;da ücretsiz, sonucu henüz sıfır.">']
    for k in kirmizi:
        if not kalan(k): hata.append("kırmızı örnek yakalanmadı: %r" % k)
        y, n = uygula_metin(k)
        if n == 0 or kalan(y): hata.append("tablo kırmızı örneği düzeltmedi: %r → %r" % (k, y))
    yesil = ["Dördünün sayfasında da ücretsiz deneme var: seçmeden önce kendi sorularını sor.",
             "n8n'in kendi fiyat sayfasına göre kendi sunucunda kurabileceğin ücretsiz bir sürümü var.",
             "İlk işi ücretsiz yapmak doğru mu?", "All four list a free trial.",
             "do the first job for free in exchange for a measured case.", ILK_TR, ILK_EN,
             "On beş dakika, bir kez, yükümlülük yok."]
    for g in yesil:
        if kalan(g): hata.append("yeşil örnekte yanlış alarm: %r" % g)
        if uygula_metin(g)[1]: hata.append("tablo yeşil örneği değiştirdi: %r" % g)
    for a, b in TABLO:
        if kalan(b): hata.append("tablonun yeni metni yasak söz taşıyor: %r" % b)
    # Karar A izni: yalnız llms.txt + yalnız on beş dakikalık teşhis (kırmızılar izinli dosyada da, izinli sözün yanında da yakalanır)
    izin_kirmizi = [("llms.txt", "İlk adım on beş dakikalık ücretsiz teşhis; ilk vaka projesi ücretsiz."),
                    ("llms.txt", "Aydan aya abonelik; Ücretsiz proje tek bir işletmeye."),
                    ("llms.txt", "Aydan aya abonelik; ilk adım ücretsiz teşhis."),
                    ("cevap/recla-nedir-kim-kurdu-nasil-calisir.html", "ilk adım on beş dakikalık ücretsiz teşhis.")]
    izin_yesil = [("llms.txt", "Aydan aya abonelik; ilk adım on beş dakikalık ücretsiz teşhis.")]
    for rel, k in izin_kirmizi:
        if not kalan(k, rel): hata.append("Karar A kırmızısı yakalanmadı (%s): %r" % (rel, k))
    for rel, g in izin_yesil:
        if kalan(g, rel): hata.append("Karar A yeşilinde yanlış alarm (%s): %r" % (rel, g))
    kirmizi += [k for _, k in izin_kirmizi]; yesil += [g for _, g in izin_yesil]
    for h in hata: print("  ✗", h)
    print("zincir_metin --sina: kırmızı %d · yeşil %d · hata %d" % (len(kirmizi), len(yesil), len(hata)))
    return 1 if hata else 0

if __name__ == "__main__":
    a = sys.argv[1:] or ["--say"]
    if "--sina" in a: sys.exit(sina())
    if "--uygula" in a: uygula()
    sys.exit(say())
