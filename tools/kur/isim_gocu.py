# İsim göçü (fiş 20260928-1805 · kullanıcı 28 Eyl 18:02: "Reader Claude'un adı Recla olsun.") · YALNIZ PROTOTİP
# Robotun eski adları (Reader Claude · Reader Claud · Reader Robot · Reader Move · tek başına Reader) → Recla, Türkçe ekiyle.
# Dokunmaz: "The Reader" (insan, kullanıcının kendisi) · "Reader Core" (kullanıcının çekirdek kavramı, KİKS §FD 20 Eki) · "Your Reader"/"of your reader" (ders adı) · küçük harfli kod adları
# (reader_claud_tip gibi veritabanı sütunları) · kullanıcı sözü alıntısı (çağıran satırı atlar: KORU).
# Çakışma (ürün adı = robot adı) tek cümleyle çözülür: CAKISMA_TR / CAKISMA_EN.
# python3 tools/kur/isim_gocu.py --say <dosya>...   · kalan eski ad (0 olmalı)
# python3 tools/kur/isim_gocu.py --yaz <dosya>...   · yerinde dönüştür (üretici kaynağı ve üreticinin yamaladığı sayfa)
# python3 tools/kur/isim_gocu.py --sina             · kırmızı/yeşil
# python3 tools/kur/isim_gocu.py --say --etiketsiz <dosya>...  · HTML etiketleri sökülerek sayar ("Re</span>ader" gibi bölünmüş ad; 29 Eyl /app SSS)
import re, sys

# K51 (k51.py): Recla'yı PCS Yazılım kurar, robot kurmaz; cümle bu yüzden "kuran robot" demez. Kesme ’ (py/js/json dizgesini bozmaz).
CAKISMA_TR = "Recla hem PCS Yazılım’ın ürününün hem de bu ürünün içinde senin için çalışan robotun adı."
CAKISMA_EN = "Recla is the name of both PCS Yazılım’s product and the robot that works for you inside it."
# Unvan (şef iletisi 28 Eyl 18:1x, kullanıcı kararı; kök CLAUDE.md kural 0). Kişi adı basılmaz (/robots: "adı yayında yok").
UNVAN = "The First Systemized"
UNVAN_TR = ("PCS Yazılım’ın ve Recla.app’in yönetici asistan robotu, orkestra şefi, savaş lordu "
            "(MONEY IN ATTACK kipinde robot ordusunu sistemli yönetir) ve usta öğrencisi")
UNVAN_EN = ("PCS Yazılım’s and Recla.app’s executive assistant robot, conductor, warlord "
            "(runs the robot army systematically in MONEY IN ATTACK mode) and master apprentice")

# Özel cümleler: düz ad değişimi anlamı bozuyorsa (ikileme, döngüsel tanım) önce bunlar uygulanır. (desen, yeni) · desen regex.
_T = r'(?:\\"|"|&quot;)'      # JSON · HTML · öznitelik tırnağı
OZEL = [
 (r'<div class="alt">Reader</div>', '<div class="alt">%s</div>' % UNVAN),
 (r'logo \+ "Reader" altyazı', 'logo + "%s" altyazı' % UNVAN),
 (r'ALT_MUSTERI, "Strategic Marketing · Reader Claude"\)', 'ALT_MUSTERI, "Strategic Marketing · Claude")'),  # kırmızı sınayıcı: araç adı yine durmalı
 (r'Strategic Marketing · Reader Claude', 'Strategic Marketing · %s' % UNVAN),
 (r"yazar: Reader Claude, Recla'nın sistemlerini yazan yapay zekâ rolünün adı\.",
  'yazar: %s, Recla’nın sistemlerini yazan yapay zekâ robotunun unvanı. %s' % (UNVAN, CAKISMA_TR)),
 (r": Reader Claude is the name of the AI role that writes Recla's systems\.",
  ': %s is the title of the AI robot that writes Recla’s systems. %s' % (UNVAN, CAKISMA_EN)),
 (r"Robotların yazılımını Recla'da " + _T + r"Reader Claude" + _T + r" diye adlandırılan bir yapay zekâ yazar;",
  'Robotların yazılımını ürünle aynı adı taşıyan yapay zekâ robotu Recla yazar;'),
 (r"The robots' software is written by an AI that Recla calls " + _T + r"Reader Claude" + _T + r";",
  "The robots' software is written by Recla, the AI robot that shares the product’s name;"),
 (r'Robotun beyni <b>Reader Claude</b>:', 'Robotun adı da <b>Recla</b>; beyni'),
 (r'<p>Recla, "Reader Claude" beyni etrafında inşa edilen bir satış robotu\. İsim bilinçli seçildi: bir kelime, bir marka, kolay hatırlanır\.</p>',
  '<p>Recla bir satış robotu. İsim bilinçli seçildi: bir kelime, bir marka, kolay hatırlanır. %s</p>' % CAKISMA_TR),
 (r"<li><b>Reader Claude</b> = Recla'nın beyni \(Anthropic Claude modelleri \+ sabit yapılandırma\)</li>",
  '<li><b>Recla</b> = ürünün içinde çalışan robot; beyni Anthropic Claude modelleri + sabit yapılandırma</li>'),
 (r'\(Reader Claude beyni\)', '(Recla’nın beyni)'),
 (r'<li><b>Reader Claude:</b> yapay zekâ ortak\. Kod yazımı, planlama, içerik üretimi\.</li>',
  '<li><b>Recla · %s:</b> %s. Kod yazımı, planlama, içerik üretimi.</li>' % (UNVAN, UNVAN_TR)),
 (r'Reader Claude \(Anthropic Claude tabanlı AI asistan\) ile entegre çalışır\.',
  'Hizmetin içinde ürünle aynı adı taşıyan Recla robotu (Anthropic Claude tabanlı AI asistan) çalışır.'),
 (r"Reader Claude Recla'nın sayfalarını kurar", 'Recla kendi sayfalarını kurar'),
 (r"Reader Claude builds Recla's pages", 'Recla builds its own pages'),
 (r"şef, yani Recla'nın işleri dağıtan lider robotu Reader Claude görevlendiriyor\.",
  'şef, yani işleri dağıtan lider robot Recla görevlendiriyor.'),
 (r"the conductor, Reader Claude, Recla's lead robot that hands out the work\.",
  'the conductor Recla, the lead robot that hands out the work.'),
 (r'Reader Robot · Reader Claude \((?:şef|the conductor)\)', 'Recla · %s' % UNVAN),
 # tepe sırası kapısı (kur_kadro · test/robots-envanter): ad sayfada ilk kez tepe 2'de anılmalı; düz "Recla" ürün adı olarak
 # daha önce geçtiği için kapı unvanlı adı arar.
 (r"(['\"])Reader Robot\1(, ?['\"]One Key)", r"\1Recla · %s\1\2" % UNVAN),
 (r"Reader Robot · One Key", "Recla · %s · One Key" % UNVAN),
 (r"Recla['’]nın lider robotu: işi tek sonuçlu görevlere böler,", 'Recla’nın lider robotu; %s: işi tek sonuçlu görevlere böler,' % UNVAN_TR),
 (r"Recla['’]s lead robot: it splits work", 'Recla’s lead robot; %s: it splits work' % UNVAN_EN),
 (r'\.replace\("Reader Claude", "Reader"\)', ''),       # kısa/uzun ad ayrımı kalktı (ikisi de Recla)
 (r'A Reader in full', 'Recla in full'),
 # bas.py açıklaması 150-160 karakter kapısı: "Reader" → "Recla" bir harf kısaltır
 (r'Reader ölçer, önünde duranı sırasıyla gösterir\.', 'Recla ölçer ve önünde duranı sırasıyla gösterir.'),
 (r'Reader Robot \(Reader Claude, şef\)', 'Recla · %s (şef)' % UNVAN),
 (r'/<div class="alt">Reader<\\/div>/', '/<div class="alt">%s<\\/div>/' % UNVAN),
 (r'logo altyazısı "Reader" değil', 'logo altyazısı "%s" değil' % UNVAN),
 # landing ölçüt 8c: hero üst satırı robotun adını taşır (küçük harfe katlanmış)
 (r"""includes\(' reader '\)\) s\.push\('hero üst satırında "reader" yok \(ölçüt 8c\)'\)""",
  """includes(' recla ')) s.push('hero üst satırında "recla" yok (ölçüt 8c; 28 Eyl ad değişikliği)')"""),
 (r"'Soru: Paran'\), 'reader'\],", "'Soru: Paran'), 'recla'],"),
 # hareket.py K1 kırmızı örneği araç adı (Claude) taşımalı; robotun adı değişince araç adı kalır
 (r'\("arac", "Rapor Reader Claude tarafından yazıldı\."\)', '("arac", "Rapor Claude tarafından yazıldı.")'),
 (r"Sen Reader Claud'sun — Recla'nın beyni\. PCS Yazılım'ın sattığı satış robotu Recla'nın iç sesi",
  "Sen Recla'sın. Ürünün adı da Recla, onun içinde çalışan robotun adı da: PCS Yazılım'ın sattığı satış robotunun iç sesi"),
 (r"- Sen \(Reader Claud\) = Recla'nın beyni \+ kullanıcının Recla'ya geçtiği kapı",
  "- Sen (Recla) = ürünün beyni + kullanıcının ürüne geçtiği kapı"),
 (r"Sen Reader Claud'sun, Recla'nın beyni\.", "Sen Recla'sın, ürünün beyni."),
 (r"Reader Claud - Recla'nin beyni\.", "Sen Recla'sin, satis robotu."),
 (r"İçinde \*\*Reader Claud\*\* koşar \(Claude tabanlı AI\)\.", "Robotun kendisi de **Recla** adını taşır (Claude tabanlı AI)."), # /app (main, 29 Eyl): düz değişim ikileme üretiyordu ("SaaS, Recla, Recla" · "Recla, Recla'nın beyni" · "Beyni Recla")
 (r"SaaS, Reader Claud, Recla", "SaaS, Recla"),
 (r"Reader Claud, Recla'nın beyni\. Kullanıcının Recla'yı", "Recla, ürünün beyni. Kullanıcının Recla'yı"),
 (r"Beyni Reader Claud\b", "Beyni Anthropic Claude"),
]
_OZEL = [(re.compile(a), b) for a, b in OZEL]

_K = r"\\?['’]"      # iki kesme işareti de sayfada var; Python/JS dizgesinde kaçışlı (\\') da
# Türkçe ek → Recla'nın eki (Recla ünlüyle biter: kaynaştırma harfi n/y/s)
_EK = {
    "ın": "nın", "in": "nın", "un": "nın", "ün": "nın", "nın": "nın",
    "a": "ya", "e": "ya", "ya": "ya",
    "ı": "yı", "i": "yı", "u": "yı", "ü": "yı", "yı": "yı",
    "dan": "dan", "tan": "dan", "den": "dan",
    "da": "da", "ta": "da", "de": "da",
    "la": "yla", "le": "yla", "yla": "yla",
    "sun": "sın", "sın": "sın",
    "dur": "dır", "dır": "dır", "tur": "dır",
    "undur": "nındır", "ındır": "nındır",
    "lar": "lar", "ler": "lar",
    "s": "s",   # İngilizce iyelik: Reader's → Recla's
}
# iyelik (3. tekil): "Herkesin Reader Claude'u" → "Herkesin Recla'sı" (tamlayan önde)
_TAMLAYAN = re.compile(r"(?:\w+(?:ın|in|un|ün|nın|nin|nun|nün)|senin|benim|bizim|kendi)\s+$", re.I)

_AD = (r"(?P<ad>Reader[ _-]?Claude?|ReaderClaude?|Reader Robot|Reader Move|Reader Asistanlar\w*|"
       r"(?<![Tt]he )(?<![Yy]our )(?<![Tt]he )Reader(?![ _-]?Claude?)(?! Robot)(?! Move)(?![ ]Asistan)(?! Core\b))")
DESEN = re.compile(r"(?<![\w/.-])" + _AD + r"(?:(?P<k>" + _K + r")(?P<ek>\w+))?(?![\w-])")
# kalan sayımı: yukarıdakiyle aynı tanım (The Reader · Your Reader hariç)
KALAN = DESEN


def _yeni(m, metin):
    ad, k, ek = m.group("ad"), m.group("k") or "'", m.group("ek")
    if ad.startswith("Reader Robot"):
        ad = "Reader"                             # Reader Robot = şef robotu = Recla (yeni tabir üretilmez)
    if ad.startswith("Reader Move"):
        return "Recla Move" + (k + ek if ek else "")
    if ad.startswith("Reader Asistan"):
        return "Recla Asistan" + ad[len("Reader Asistan"):] + (k + ek if ek else "")
    if not ek:
        return "Recla"
    if ek in ("u", "ı", "ü", "i") and _TAMLAYAN.search(metin[:m.start()]):
        return "Recla" + k + "sı"
    yeni = _EK.get(ek)
    if yeni is None:
        raise ValueError("bilinmeyen ek: %r (%s)" % (m.group(0), metin[max(0, m.start() - 40):m.end() + 20]))
    return "Recla" + k + yeni


PENCERE = 200   # koru(): eşleşmenin iki yanındaki bu kadar karakter (basılı sayfa tek uzun satırdır; bütün satır değil)
def _korunan(satir, m, koru):
    return bool(koru) and koru(satir[max(0, m.start() - PENCERE):m.end() + PENCERE])


def donustur(metin, koru=None):
    """koru(pencere) True dönerse eşleşme aynen kalır (kullanıcı sözü alıntısı); kaynakta pencere ≈ satır."""
    out = []
    for satir in metin.splitlines(keepends=True):
        for rx, yeni in _OZEL:
            satir = rx.sub(lambda m: m.group(0) if _korunan(satir, m, koru) else m.expand(yeni), satir)
        out.append(DESEN.sub(lambda m: m.group(0) if _korunan(satir, m, koru) else _yeni(m, satir), satir))
    return "".join(out)


def kalan(metin, koru=None):
    return [m.group(0) for s in metin.splitlines() for m in KALAN.finditer(s) if not _korunan(s, m, koru)]


# kullanıcı sözü alıntısı (tarihsel, c sınıfı): satırda "birebir" ya da bilinen alıntı imi varsa satır korunur
KORU_IM = ("sözü: “", "words: “", "birebir", "«…I was Web Reader I have Become The Reader…»", "satir_no(", "_YOL = re.compile(", "dan hemen sonra One Key Robotu gelir", "Kullanıcı (", "kullanıcı 2", "hiyerarsi de", "Reader Asistanlari", "TEPE_SOZ", "Reader ile The Reader da farklı", "· Reader = Recla ·")
def koru_alinti(satir):
    return any(i in satir for i in KORU_IM)


def sina():
    ornek = [
        ("Reader'ın sorusu: Paran neden girmiyor?", "Recla'nın sorusu: Paran neden girmiyor?"),
        ("Reader's question", "Recla's question"),
        ("Ben Reader Claude. İki alanın", "Ben Recla. İki alanın"),
        ("Sen Reader Claud'sun, satış robotusun.", "Sen Recla'sın, satış robotusun."),
        ("Sen Reader Claud'sun, Recla'nın beyni.", "Sen Recla'sın, ürünün beyni."),
        ('ALT_MUSTERI, "Strategic Marketing · Reader Claude")', 'ALT_MUSTERI, "Strategic Marketing · Claude")'),
        ("Reader Robot · Reader Claude (şef)", "Recla · The First Systemized"),
        ("Şimdi Reader Claude'a yeni bir iş ver.", "Şimdi Recla'ya yeni bir iş ver."),
        ("Reader Claude'dan aday iste", "Recla'dan aday iste"),
        ("Reader Claude'la konuşmak", "Recla'yla konuşmak"),
        ("Reader Claude'un önerileri", "Recla'nın önerileri"),
        ("üst rol olarak Reader Claude'undur.", "üst rol olarak Recla'nındır."),
        ("Herkesin Reader Claude'u", "Herkesin Recla'sı"),
        ("Reader Robot’un hemen ardından", "Recla’nın hemen ardından"),
        ("Reader Robot'a iletir", "Recla'ya iletir"),
        ('<div class="alt">Reader</div>', '<div class="alt">The First Systemized</div>'),
        ("A Reader in full", "Recla in full"),
        ('Sitenin üst satırında \\"Strategic Marketing · Reader Claude\\" yazar', 'Sitenin üst satırında \\"Strategic Marketing · The First Systemized\\" yazar'),
        ("The Reader’ın yazıp Enter’a bastığı", "The Reader’ın yazıp Enter’a bastığı"),
        ("Reader Core'a yalnız The Reader yazar.", "Reader Core'a yalnız The Reader yazar."),
        ("Reader Claude · Reader Core · Reader'ın", "Recla · Reader Core · Recla'nın"),
        ("In the Mind Of Your Reader", "In the Mind Of Your Reader"),
        ("Reader Move", "Recla Move"),
        ("reader_claud_tip = Reader Claud'un", "reader_claud_tip = Recla'nın"),
        ("Baştan sona Reader", "Baştan sona Recla"),
        ("aria-label=\"Reader\\'ın asistanıyla konuş\"", "aria-label=\"Recla\\'nın asistanıyla konuş\""),
        ("the Reader Claude chief's", "the Recla chief's"),
        ("Türkiye, SaaS, Reader Claud, Recla\" />", "Türkiye, SaaS, Recla\" />"),
        ("Reader Claud, Recla'nın beyni. Kullanıcının Recla'yı çalıştırdığı kapı.", "Recla, ürünün beyni. Kullanıcının Recla'yı çalıştırdığı kapı."),
        ("Beyni Reader Claud, eli bağlı Gmail.", "Beyni Anthropic Claude, eli bağlı Gmail."),
        ("TEPE_AD = ['The Reader', 'Reader Robot', 'One Key']", "TEPE_AD = ['The Reader', 'Recla · The First Systemized', 'One Key']"),
        ('for a in ("The Reader", "Reader Robot", "One Key")', 'for a in ("The Reader", "Recla · The First Systemized", "One Key")'),
    ]
    kirmizi = 0
    for a, b in ornek:
        y = donustur(a)
        if y != b:
            print("KIRMIZI  %r → %r (beklenen %r)" % (a, y, b)); kirmizi += 1
        if kalan(y):
            print("KIRMIZI  kalan %r" % kalan(y)); kirmizi += 1
    # alıntı korunur
    if donustur('# Kullanıcı (birebir): "Reader Robot - One Key"\n', koru_alinti) != '# Kullanıcı (birebir): "Reader Robot - One Key"\n':
        print("KIRMIZI  alıntı değişti"); kirmizi += 1
    print("isim_gocu sınama: %d örnek · kırmızı %d" % (len(ornek) + 1, kirmizi))
    return kirmizi


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--sina" in a:
        sys.exit(1 if sina() else 0)
    yaz = "--yaz" in a
    toplam = 0
    for f in [x for x in a if not x.startswith("--")]:
        s = open(f, encoding="utf-8").read()
        if "--etiketsiz" in a:
            s = re.sub(r"<[^>]+>", "", s)   # yalnız sayım: etikete bölünmüş ad birleşir
        elif yaz:
            y = donustur(s, koru_alinti)
            if y != s:
                open(f, "w", encoding="utf-8").write(y)
            s = y
        k = kalan(s, koru_alinti)
        toplam += len(k)
        if k: print("%s: %d  %s" % (f, len(k), sorted(set(k))[:6]))
    print("kalan eski ad: %d" % toplam)
    sys.exit(1 if toplam and "--say" in a else 0)
