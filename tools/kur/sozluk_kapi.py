# -*- coding: utf-8 -*-
"""Recla sözlük kapısı (recla-bilinc #779, fabrika #759).

Kaynak: $/Bilinc/orkestra/34-RECLA-SOZLUK.md · The Reader, 21 Kas 2026 12:4x, birebir:
  «robotların» için: «probot(Pre Organized Bot)larin» · «on beş dakikalık» için: «15 saniyelik» ·
  «beyin bir yapay zeka modeli degil kaynak izi karar sistemi var ya oglum. uzman talimatlarindan geliyor robotlarin arkasindaki beyin.»

Yayına giden her metinde (sayfanın görünen metni, öznitelik metni, JSON-LD, sözlük/i18n dizgileri) yasaklı biçim aranır.
  python3 tools/kur/sozluk_kapi.py --say            yasaklı biçim sayısı; varsa çıkış 1
  python3 tools/kur/sozluk_kapi.py --say -v         her bulgunun dosya:satır ve bağlamı
  python3 tools/kur/sozluk_kapi.py --uygula [yol…]  robot → probot dönüşümünü görünen metne uygular
Tanımı (Pre Organized Bot) her yayın sayfasında en az bir kez geçmelidir (probot geçen sayfada); alt bilgi satırı taşır.
"""
import html, urllib.parse, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
# .vercelignore ile yayından çıkan klasörler (yayına gitmeyen metin kapının dışında).
DISARI = ("_arsiv/", "docs/", "tools/", "test/", "supabase/", "n8n/", "n8n-workflows/", "infra/", "outputs/",
          "wa-worker/", "palet/", "pb/", "geo/system-builder/", "node_modules/", ".github/", ".git/")
UZANTI = (".html", ".htm", ".txt", ".js", ".json", ".webmanifest", ".xml")

ANINDA_TESHIS = True    # 30 Kas 2026 · recla-bilinc#833: anında teşhis bu dalla canlıya çıkar (api/tani-site.js, /teshis tek alan, ölçülen 0,2-1,7 sn); Yetkili «15 saniyelik huniden gecerken» · önceki False gerekçesi: teshis_cevir üstündeki not
HARF = "A-Za-z0-9_çğıöşüÇĞİÖŞÜâîû"
# robot + Türkçe/İngilizce ek. robotik/robotic/robotics ayrı sözcük; /robots yolu, robots.txt, robot-sınıf adı dokunulmaz.
ROBOT = re.compile(r"(?<!name=\")(?<!name=\\\")(?<![%s/\-.#'’])(ROBOT(?=[A-ZÇĞİÖŞÜ]*(?![a-zçğıöşü]))|Robot|robot)(?!ik|ic|o(?![a-zçğıöşü]))([a-zçğıöşü]*|(?<=T)[A-ZÇĞİÖŞÜ]*)(?![%s\-/=]|\.[A-Za-z]|:[^\s])" % (HARF, HARF))
YASAK = [
    ("on beş dakika (teşhis)", re.compile(r"(?i)\bon\s*beş\s*dakika(?!da bir| sonra)|\b(?:üç|iki|beş|on|yirmi|otuz|\d+)\s*dakikalık (?:bir )?ön teşhis|\b15[\s-]*(dakikal[ıi]k|dk'?l[ıi]k)(?!\s*(?:karar|incelem|İncelem|bir görüşme (?:uygun|için)))|"
                                          r"fifteen[\s-]minute(?!s)|\b15[\s-]minute(?!s)|takes fifteen minutes|fifteen minutes, once|(?<!every )(?<!again in )\bfifteen minutes(?! later| after)")),
    ("robot → probot", ROBOT),
    ("15 saniye iddiası (anında teşhis canlı değil)", re.compile(r"(?i)\b15[\s-]*(saniye|second)(?! Offer Test)|\bon\s*beş\s*saniye(?!lik teklif|[\x22\x27])|\bfifteen[\s-]seconds?(?!s| Offer Test|[\s-]offer|[\x22\x27])") if not ANINDA_TESHIS else re.compile(r"(?!x)x")),
    ("beyin = yapay zekâ modeli", re.compile(r"(?i)yapay zek[aâ] model[a-zçğıöşü]*\s*\(Recla|AI model\s*\(Recla")),
    ("teşhis görüşmesi", re.compile(r"(?i)teşhis görüşme|diagnosis call")),
]


# Teşhis sözü (The Reader 21 Kas 12:52, #779, birebir: «final listenin amaci zaten hemen aninda is vermek degil mi teshis ederek
# teshis isi teslim etmis oluyor»): teşhis 15 saniyelik, anında teslim edilen iştir; teşhis için görüşme yok. Takvime görüşme yazan
# sesli asistan gerçek bir sistemdir: onun cümlesinde «görüşme» kalır, «on beş dakikalık teşhis» düşer. Uzun kalıp önce.
TESHIS = [
    # sesli asistan / takvim (gerçek sistem: görüşme kalır)
    ("takvimden on beş dakikalık teşhis görüşmesi yazar", "takvimden görüşme yazar"),
    ("Takvimde on beş dakikalık teşhis görüşmesinin", "Takvimde görüşmenin"),
    ("takvimdeki boş saatlerden on beş dakikalık görüşmeyi yazar", "takvimdeki boş saatlerden görüşmeyi yazar"),
    ("istersen on beş dakikalık teşhis görüşmesi takvime yazılır", "istersen görüşme takvime yazılır"),
    ("On beş dakikalık teşhis randevusu.", "Görüşme randevusu."),
    ("on beş dakikalık teşhis görüşmeni takvime yazar", "görüşmeni takvime yazar"),
    ("15 saniyelik teşhis görüşmeni takvime yazar", "görüşmeni takvime yazar"),
    ("Teşhis görüşmesini ayarlaması için", "Görüşmeyi ayarlaması için"),
    ("Teşhis görüşmesini sesli bir asistan ayarlar", "Görüşmeyi sesli bir asistan ayarlar"),
    ("books a fifteen-minute diagnosis call", "books a call"),
    ("the fifteen-minute diagnosis call’s", "the call’s"), ("the fifteen-minute diagnosis call's", "the call's"),
    ("books the fifteen-minute call from", "books the call from"),
    ("The fifteen-minute diagnosis booking.", "The call booking."),
    ("sets up the diagnosis call", "sets up the call"), ("set up the diagnosis call", "set up the call"),
    # görüşme diye anlatılan teşhis
    ("on beş dakikalık bir görüşmede arar", "15 saniyelik teşhiste arar"),
    ("on beş dakikalık bir inceleme randevusu", "15 saniyelik bir teşhis"),
    ("on beş dakikalık bir görüşme (teşhis)", "15 saniyelik teşhis"),
    ("teşhisi: on beş dakikalık görüşme.", "teşhisi: 15 saniye."),
    ("her biri için on beş dakikalık görüşme", "her biri için 15 saniyelik teşhis"),
    ("On beş dakikalık görüşme, yükümlülük yok.", "15 saniyelik teşhis, yükümlülük yok."),
    ("a fifteen-minute call for each", "a 15-second diagnosis for each"),
    ("diagnosis: a fifteen-minute call.", "diagnosis: 15 seconds."),
    ("teşhiste nereden kaçtığı konuşulur", "teşhiste nereden kaçtığı ölçülür"),
    ("müşterinin nereden kaçtığı konuşulur", "müşterinin nereden kaçtığı ölçülür"),
    ("Teşhis görüşmesi ücretsizdir", "Teşhis ücretsizdir"), ("The diagnosis call is free", "The diagnosis is free"),
    ("yalnız bu teşhis görüşmesi için işlenir", "yalnız bu teşhis için işlenir"),
    ("only for this diagnosis call", "only for this diagnosis"),
    ("teşhis görüşmesinde", "teşhisten sonraki görüşmede"), ("in the diagnosis call", "in the call after the diagnosis"),
    ("teşhis görüşmesinin", "teşhisin"), ("teşhis görüşmesini", "teşhisi"), ("teşhis görüşmesine", "teşhise"),
    ("teşhis görüşmesi", "teşhis"), ("Teşhis görüşmesi", "Teşhis"),
    ("the diagnosis call", "the diagnosis"), ("The diagnosis call", "The diagnosis"), ("a diagnosis call", "a diagnosis"),
    ("diagnosis call", "diagnosis"),
    # toplayıcı aralığı (teşhis değil): süre sözü aynen kalır
    # süre
    ("On beş dakikalık", "15 saniyelik"), ("on beş dakikalık", "15 saniyelik"),
    ("on beş dakikada arar", "15 saniyede arar"),
    ("On beş dakika", "15 saniye"), ("on beş dakika", "15 saniye"),
    ("15 dakikalık", "15 saniyelik"),
    ("Fifteen minutes, once", "15 seconds, once"), ("takes fifteen minutes", "takes 15 seconds"),
    ("fifteen-minute", "15-second"), ("Fifteen-minute", "15-second"),
]


# Anında teşhis canlı mı? (Yönetici #779 13:1x, The Reader'ın kararına dayanarak: «Metinde yalnız gerçekte olanı yaz; anında sonuç
# canlı değilse metin bunu iddia etmez.») Bugün /teshis: form → bir kez aranırsın; Ölçüm Makinesi'nin teşhisi dakikalar sürüyor (#599
# 13:0x). False iken «15 saniye» süre iddiası da yasak, SURESIZ tablosu süreyi düşürür. Anında sonuç canlıda ölçülünce True yapılır ve
# süre «15 saniye» olarak (yalnız o zaman) yazılır.
SURESIZ = [
    ("15 saniyeda bir", "on beş dakikada bir"), ("15 saniye sonra yeniden", "on beş dakika sonra yeniden"),   # yanlış dönüşümün geri alınışı
    ("Ad, telefon, işletme adı. 15 saniye, bir kez, yükümlülük yok.", "Ad, telefon, işletme adı. Bir kez, yükümlülük yok."),
    ("Name, phone, business name. 15 seconds, once, no obligation.", "Name, phone, business name. Once, no obligation."),
    ("Teşhis 15 saniye. ", ""), ("The diagnosis takes 15 seconds. ", ""),
    ("Teşhis 15 saniye sürer ve sonunda", "Teşhisin sonunda"), ("The diagnosis takes 15 seconds and at the end", "At the end of the diagnosis"),
    ("Öğrenmenin yolu 15 saniye.", "Öğrenmenin yolu ücretsiz teşhis."), ("Finding out takes 15 seconds.", "The free diagnosis tells you."),
    ("adım 1 · 15 saniye", "adım 1 · teşhis"), ("step 1 · 15 seconds", "step 1 · diagnosis"),
    ("Bir · teşhis · 15 saniye", "Bir · teşhis"), ("One · diagnosis · 15 seconds", "One · diagnosis"),
    ("Süre · 15 saniye · ", ""), ("Süre · 15 saniye", "Bir kez, yükümlülük yok"),
    ("Time · 15 seconds · ", ""), ("Time · 15 seconds", "Once, no obligation"),
    (" · 15 saniye · Recla", " · ücretsiz teşhis · Recla"),
    ("teşhisi: 15 saniye. ", "teşhisi. "), ("teşhisi: 15 saniye.", "teşhisi."), ("diagnosis: 15 seconds. ", "diagnosis. "),
    (", 15 saniye konuşulur", ""), ("15 saniyelik görüşme. ", ""), ("15 saniyelik bir görüşme. ", ""),
    ("15 saniye. Tek görüşme, bir kez", "Bir kez"), ("15 seconds. One call, once", "Once"),
    ("Üç firmanıza 15 saniye", "Üç firmanıza teşhis"), ("Your three companies, 15 seconds", "Your three companies, a diagnosis"),
    ("önce 15 saniyelik bir teşhis alıyoruz", "önce teşhis yapıyoruz"), ("we first book a 15-second review call", "we first run a diagnosis"),
    ("Süre: teşhis 15 saniye; ", "Süre: "), ("Time: diagnosis 15 seconds; ", "Time: "),
    ("bunu 15 saniyede arar", "bunu arar"), ("15 saniyelik teşhiste arar", "teşhiste arar"),
    ("15 saniyelik teşhis, yükümlülük yok.", "Teşhis, yükümlülük yok."),
    ("Timing: the diagnosis takes 15 seconds; ", "Timing: "), ("Teşhis 15 saniye; ", ""),
    ("The diagnosis takes 15 seconds and ends with", "The diagnosis ends with"),
    # /randevu: teşhisten sonraki, isteyene görüşme (gerçek Cal.com etkinliği); teşhisin süresi sanılmasın diye süre yazılmaz
    ("Kendine bir saat seç. Görüşme 15 saniye sürer.", "Kendine bir saat seç."), ("Pick a time for yourself. The call takes 15 seconds.", "Pick a time for yourself."),
    ("Görüşmede · 15 saniye", "Görüşmede"), ("In the call · fifteen minutes", "In the call"),
    ('<b data-tr="15 saniye." data-en="Fifteen minutes.">15 saniye.</b> ', ""),
    ("Teşhis gününü takvimden seç; 15 saniye konuşulur.", "Görüşme gününü takvimden seç."),
    ("Pick the diagnosis day from the calendar; the call takes 15 seconds.", "Pick the call day from the calendar."),
    ('"metin":"15 saniye. İşletmende', '"metin":"İşletmende'),
]
SURE_BAS = re.compile(r"(^|[>\"“«(]|[.!?:·]\s|\n\s*)15 saniye(?:de|da)? ([a-zçğıöşü])|(^|[>\"“«(]|[.!?:·]\s|\n\s*)15 saniyelik ([a-zçğıöşü])")
SURE_IC = re.compile(r"15 saniyelik |15 saniye(?:de|da) |(?<=\b[Aa] )15-second |(?<=\b[Aa] free )15-second |15-second ")


def _buyuk(h):
    return {"i": "İ", "ı": "I"}.get(h, h.upper())


KORU = ["on beş dakikada bir", "on beş dakika sonra yeniden", "every fifteen minutes", "again in fifteen minutes",   # toplayıcı aralığı, teşhis değil
        "15 dakikalık karar", "15 dakikalık incelem", "15 dakikalık İncelem",
        "15 dakikalık bir görüşme uygun", "15 dakikalık bir görüşme için"]   # satış e-postası şablonu: gerçek görüşme isteği, teşhis değil   # Supervise pilotunun kendi karar/inceleme görüşmesi, teşhis değil


def teshis_cevir(s):
    n = 0
    for i, k in enumerate(KORU):
        s = s.replace(k, "\x02%d\x03" % i)
    for a, b in TESHIS + ([] if ANINDA_TESHIS else SURESIZ):
        if a in s and a != b:
            n += s.count(a)
            s = s.replace(a, b)
    if not ANINDA_TESHIS:
        s, k1 = SURE_BAS.subn(lambda m: (m.group(1) or m.group(3) or "") + _buyuk(m.group(2) or m.group(4)), s)
        s, k2 = SURE_IC.subn("", s)
        s = re.sub(r"\b([Aa])n (?=free\b)", r"\1 ", s)
        n += k1 + k2
    for i, k in enumerate(KORU):
        s = s.replace("\x02%d\x03" % i, k)
    return s, n


def yayin_dosyalari():
    for p in sorted(KOK.rglob("*")):
        if not p.is_file() or p.suffix not in UZANTI:
            continue
        r = p.relative_to(KOK).as_posix()
        if r.startswith(DISARI) or "/node_modules/" in r:
            continue
        if "/kanit/kayit/" in r:
            continue   # vaka kanıtı: iş kaydının birebir kopyası (kayıt, metin değil); log alanı gibi dokunulmaz
        if p.suffix == ".json" and not r.startswith(("_dil/", "_yayin/", "assets/")):
            continue   # .json ölçüm/veri kaydıdır (robots/**/*.json): metin değil, kayıt; dokunulmaz
        yield p, r


DIZGI = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'|`(?:[^`\\]|\\.)*`')
METIN_OZ = re.compile(r'\b(content|alt|title|aria-label|placeholder|value|data-tr|data-en|data-[a-z0-9-]*-(?:tr|en)|data-etiket|data-ornek)\s*=\s*("[^"]*"|\'[^\']*\')', re.I)
MAILTO = re.compile(r'\bhref\s*=\s*"(mailto:[^"]*)"', re.I)   # e-postanın konusu ve gövdesi kullanıcıya görünür
SOZLUK_ANAHTAR = re.compile(r'["\'][a-z]{1,3}\d+["\']\s*:\s*$')   # kN · cN · ykN i18n anahtarları


def betik_dizgileri(govde, g0, ld):
    """Betik içi görünen dizgiler: JSON-LD'nin bütün dizgileri; öteki betikte boşluklu dizgi ya da i18n sözlük değeri ("kN": …).
    Tek sözcüklü kod dizgisi ("robots" sayfa adı, data-bb değeri) görünen metin değildir, dokunulmaz."""
    out = []
    for s in DIZGI.finditer(govde):
        v = s.group(0)[1:-1]
        if ld or re.search(r"\s", v) or SOZLUK_ANAHTAR.search(govde[max(0, s.start() - 12):s.start()]):
            out.append((g0 + s.start(), g0 + s.end()))
    return out


def gorunen_parcalar(t):
    """(başlangıç, bitiş) aralıkları: etiket dışı metin, metin öznitelikleri, betik içi görünen dizgiler."""
    out = []
    i = 0
    for m in re.finditer(r"<(script|style)\b([^>]*)>(.*?)</\1\s*>|<[^>]+>", t, flags=re.S | re.I):
        out.append((i, m.start()))
        if m.group(1) and m.group(1).lower() == "script":
            out += betik_dizgileri(m.group(3), m.start(3), "ld+json" in (m.group(2) or ""))
        elif not m.group(1):
            for a in METIN_OZ.finditer(m.group(0)):
                out.append((m.start() + a.start(2), m.start() + a.end(2)))
            for a in MAILTO.finditer(m.group(0)):
                out.append((m.start() + a.start(1), m.start() + a.end(1)))
        i = m.end()
    out.append((i, len(t)))
    return out


# assets/**/*.json doğrudan yayınlanır (/app kartları, sahne verisi): yalnız ekranda basılan alanların değeri metindir;
# kod değeri (gorunum, tur, id) ve kayıt günlüğü (log, kaynak) dokunulmaz. #779 denetçi bulgusu (app-hizmet.json).
GORUNEN_ALAN = ("ad", "baslik", "alt", "etiket", "tur_etiketi", "yer_satiri", "durum_gorunen", "ai_oneri", "yeni_ad", "tr", "en",
                "aciklama", "ozet", "metin", "is", "ne")
ALAN_DEGER = re.compile(r'"(%s)"\s*:\s*"((?:[^"\\]|\\.)*)"' % "|".join(GORUNEN_ALAN))


def parcalar(p, t):
    if p.suffix == ".json" and p.as_posix().split("/")[-3:][0] != "_dil" and "assets/" in p.as_posix():
        return [(m.start(2), m.end(2)) for m in ALAN_DEGER.finditer(t)]
    if p.suffix in (".html", ".htm", ".xml"):
        return gorunen_parcalar(t)
    if p.suffix in (".js", ".json", ".webmanifest"):
        return betik_dizgileri(t, 0, p.suffix != ".js")
    return [(0, len(t))]


def bulgular(p, t):
    for a, b in parcalar(p, t):
        seg = t[a:b]
        if "%20" in seg:
            seg = urllib.parse.unquote(seg)   # mailto konusu: yüzde kodlu görünen metin (#779 denetçi bulgusu)
        if "&quot;" in seg or "&#" in seg:
            seg = html.unescape(seg)   # öznitelik içindeki kaçışlı JSON (data-ornek): aynı uzunlukta değil, konum yaklaşık
        for ad, rx in YASAK:
            for m in rx.finditer(seg):
                yield ad, a + m.start(), seg


def probot(m):
    kok, ek = m.group(1), m.group(2)
    yeni = {"ROBOT": "PROBOT", "Robot": "Probot", "robot": "probot"}[kok]
    return yeni + ek


def uygula(p, t):
    parca = parcalar(p, t)
    son, n = [], 0
    i = 0
    for a, b in parca:
        son.append(t[i:a])
        seg, k = ROBOT.subn(probot, t[a:b])
        seg, k2 = teshis_cevir(seg)
        n += k + k2
        son.append(seg)
        i = b
    son.append(t[i:])
    return "".join(son), n


SURE_ORNEK = re.compile(r"(?i)fifteen seconds|beş saniye")


def sina():
    """Kırmızı: yasaklı biçim yakalanır. Yeşil: doğru biçim ve korunan kod (adres, sınıf, kod anahtarı, aralık sözü) geçer."""
    P = pathlib.Path("x.html")
    kirmizi = ["<p>Robotların hareket defteri</p>", "<p>On beş dakikalık teşhis</p>", '<a data-tr="Robotlar">x</a>',
               "<li><b>AI:</b> yapay zekâ modeli (Recla’nın beyni)</li>", "<p>Teşhis görüşmesi ücretsizdir</p>",
               '<script>var TR={"k5": "robot"}</script>', '<script type="application/ld+json">{"name":"Robotlar"}</script>',
               "<p>the free fifteen-minute diagnosis</p>", "<p>Teşhis 15 dakikalık</p>", "<p>In fifteen seconds, see it</p>", "<p>In fifteen minutes we look together</p>", "<td>SİTE ROBOTU · canlı denetim</td>", "<p>Pick a 15-minute diagnosis time</p>", '<script>var EN={"c371": "Robot"}</script>', '<p data-hd-en="the kind of robot">x</p>', '<a href="mailto:x@y.z?subject=Teşhis%20(üç%20firmaya%20on%20beş%20dakika)">x</a>', "<p>Üç dakikalık bir ön teşhis</p>", "<p>Fifteen minutes. One call</p>", "<p>on beş saniyede teşhis</p>", "<p>işi yapan robotlar.</p>", "<dt>Robot: kurulum</dt>"]
    yesil = ['<a href="/robots">Probotlar</a>', '<meta name="robots" content="noindex">', '<div class="robot-bas">x</div>',
             '<section id="robotlar">x</section>', '<script>gb.setAttribute("data-bb", "robots")</script>',
             "<p>15 dakikada bir yazılır</p>", "<p>Every fifteen minutes it collects</p>", "<p>Next step: collects again in fifteen minutes</p>", "<p>robotik süreç</p>",
             "<p>Probotların (Pre Organized Bot) işi</p>", '<a href="/robots.txt">robots.txt</a>',
             "<p>14. günden sonra 15 dakikalık karar görüşmesi</p>", '<script>var b = "<meta name=\\"robots\\" content=\\"noindex\\">";</script>', "<p>15 dakikalık incelemeyi seçin</p>", "<p>15 dakikalık bir görüşme uygun mu?</p>", '<style>p{font-family:"Segoe UI",Roboto,Arial}</style><p>x</p>', "<h2>On beş saniyelik teklif</h2>", "<p>the fifteen-second offer, the first package</p>"]
    if ANINDA_TESHIS:   # anında teşhis canlıyken «15 saniye» süre sözü serbesttir: iki süre örneği kırmızıdan yeşile geçer (#833)
        sure = [k for k in kirmizi if SURE_ORNEK.search(k)]
        kirmizi = [k for k in kirmizi if k not in sure]
        yesil = yesil + sure
    hata = [k for k in kirmizi if not list(bulgular(P, k))] + [y for y in yesil if list(bulgular(P, y))]
    for y in yesil:
        if uygula(P, y)[0] != y and "Probot" not in y:
            hata.append("dönüşüm korunanı bozdu: " + y)
    if uygula(P, "<p>Robotların işi</p>")[0] != "<p>Probotların işi</p>":
        hata.append("dönüşüm: Robotların → Probotların")
    for h in hata:
        print("HATA:", h)
    print("sozluk_kapi --sina: kırmızı %d · yeşil %d · hata %d" % (len(kirmizi), len(yesil), len(hata)))
    return 1 if hata else 0


def main(argv):
    v = "-v" in argv
    if "--sina" in argv:
        return sina()
    if "--uygula" in argv:
        yollar = [a for a in argv if not a.startswith("-")]
        hedef = [(KOK / y, y) for y in yollar] if yollar else list(yayin_dosyalari())
        top = 0
        for p, r in hedef:
            t = p.read_text(encoding="utf-8")
            y, n = uygula(p, t)
            if n:
                p.write_text(y, encoding="utf-8")
                top += n
                if v: print(f"{r}: {n}")
        print(f"sözlük dönüşümü: {top}")
        return 0
    say = {}
    for p, r in yayin_dosyalari():
        t = p.read_text(encoding="utf-8", errors="replace")
        for ad, at, seg in bulgular(p, t):
            say[ad] = say.get(ad, 0) + 1
            if v:
                sat = t.count("\n", 0, at) + 1
                print(f"{ad} · {r}:{sat} · {t[max(0,at-50):at+60]!r}")
    for ad, _ in YASAK:
        print(f"{ad}: {say.get(ad, 0)}")
    return 1 if say else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
