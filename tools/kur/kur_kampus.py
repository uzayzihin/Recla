#!/usr/bin/env python3
"""B63 · kampüs/kurs adı görünür metinde 0 (hafıza kuralı: "kampüs/kurs adı da pazarlama cümlesine girmez").

Kaynak İzi çipi "<kimlik> · <başlık>" biçiminde kalır; yalnız kampüs adı çıkar:
  "XJUqWH34 · AI Automation · Proof Stack" → "XJUqWH34 · Proof Stack" · "Kaynak İzi · Strategic Marketing · Pricing" → "Kaynak İzi · Pricing"
  "Motor Strategic Marketing · §2" → "Motor §2" · RC_KIMLIK adı "Tao of Marketing · Strategic Marketing" → "Tao of Marketing"
Ayırıcısız (cümle içi) geçiş yalnız OZEL tablosundaki birebir karşılıkla değişir (en kısa nötr biçim; sayım kapılı). Tabloda olmayan
ayırıcısız geçiş değişmez; kapı (test/yayin-ic-iz.test.mjs) yakalar.
Korunan: ölçülmüş firma adı (DIS_AD) · alıntı (span.m-ham · <q> · <blockquote>) · RC_SOZ değerleri (kaynağın birebir cümlesi; anahtar çevrilir).

  python3 tools/kur/kur_kampus.py --sina           # kırmızı/yeşil örnekler, yazmaz
  python3 tools/kur/kur_kampus.py --say            # kalan ayırıcılı + OZEL geçişi, yazmaz
  python3 tools/kur/kur_kampus.py --bas [dosya…]   # yayımlanan dosyalara uygular (zincir/ · pb/ · palet/ · ham gün kaydı hariç)
"""
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
KAMPUS = ("Strategic Marketing", "AI Automation", "Business Mastery", "Profit Systems", "Crypto Altcoins", "Trading Campus",
          "Self Improvement (HQ)", "Self Improvement", "Health &amp; Fitness", "Health & Fitness", "Social Media", "Crypto Investing",
          "AI Creative", "Ecommerce")
DIS_AD = ("AI Automation Agency",)          # ölçülmüş rakip listesindeki firma adı (vaka/recla-geo): birebir kalır
_K = "(?:" + "|".join(re.escape(k) for k in KAMPUS) + ")"
_HARF = "A-Za-zÇĞİÖŞÜçğıöşü0-9"
# kampüs adı dizisi (ardışık "A · B" tek parça) + iki yandaki "·" ayırıcıları
DIZI = re.compile(r"(?P<on>[ \t]*·[ \t]*)?(?<![" + _HARF + r"])(?P<kk>" + _K + r"(?:[ \t]*·[ \t]*" + _K + r")*)(?![" + _HARF + r"’'])(?P<arka>[ \t]*·[ \t]*)?")
ALINTI = re.compile(r'<span class="m-ham">[^<]*</span>|<q[\s>].*?</q>|<blockquote[\s>].*?</blockquote>', re.S)
RC_SOZ = re.compile(r"(window\.RC_SOZ\s*=\s*)(\{.*?\})(;)", re.S)
_DEGER = re.compile(r'(:\s*)("(?:[^"\\\n]|\\.)*")')

# Ayırıcısız geçiş: birebir karşılık (sayfa · beklenen en az 1). Kampüs adı çıkar, cümle en kısa nötr biçimde kalır; yeni tanım/teklif yok.
OZEL = (
    # /zincir bağımsız kontrol satırı (e-zincir-menu birleşimi sonrası)
    ("form Strategic Marketing Kaynak İzi'ne göre kalktı", "form Kaynak İzi'ne göre kalktı"),
    ("form Strategic Marketing Kaynak İzi&#x27;ne göre kalktı", "form Kaynak İzi&#x27;ne göre kalktı"),
    ("per the Strategic Marketing Source Trace", "per the Source Trace"),
    # ana sayfa + /yatirimci + sözlük: alan sayıları adsız
    ("iki alanın müfredatı: Strategic Marketing 191 · AI Automation 320 · 175 kart, okuma sürüyor: Business Mastery 98 · Profit Systems 77",
     "iki alanın müfredatı: 191 + 320 · 175 kart, okuma sürüyor: 98 + 77"),
    ("two fields' curriculum: Strategic Marketing 191 · AI Automation 320 · 175 cards, reading in progress: Business Mastery 98 · Profit Systems 77",
     "two fields' curriculum: 191 + 320 · 175 cards, reading in progress: 98 + 77"),
    ("(iki alanın müfredatı: Strategic Marketing 191 · AI Automation 320)", "(iki alanın müfredatı: 191 + 320)"),
    ("(two fields' curriculum: Strategic Marketing 191 · AI Automation 320)", "(two fields' curriculum: 191 + 320)"),
    # /robots: dört alan sırayla numaralı
    ("<span>Strategic Marketing</span>", "<span>1. alan</span>"), ("<span>AI Automation</span>", "<span>2. alan</span>"),
    ("<span>Business Mastery</span>", "<span>3. alan</span>"), ("<span>Profit Systems</span>", "<span>4. alan</span>"),
    ("Strategic Marketing ve AI Automation okuması bitti. Business Mastery ve Profit Systems okuması sürüyor.",
     "1. ve 2. alanın okuması bitti. 3. ve 4. alanın okuması sürüyor."),
    ("Reading of Strategic Marketing and AI Automation is finished. Reading of Business Mastery and Profit Systems is still going on.",
     "Reading of fields 1 and 2 is finished. Reading of fields 3 and 4 is still going on."),
    ("21’i Profit Systems’ten, 12’si Business Mastery’den.", "21’i 4. alandan, 12’si 3. alandan."),
    ("21 from Profit Systems, 12 from Business Mastery.", "21 from field 4, 12 from field 3."),
    # /robots/kadro: maskeli robot adının önündeki alan adı
    ("Bağımsız çürütme: Profit Systems kararları robotu", "Bağımsız çürütme: 4. alan kararları robotu"),   # tek tam: canlı kadro (30 Eyl)
    ("████ tarama: Business Mastery robotu", "████ tarama: 3. alan robotu"), ("████ tarama: Strategic Marketing robotu", "████ tarama: 1. alan robotu"),
    ("<td>SM ████: görsel katman kuralları robotu</td>", "<td>████: görsel katman kuralları robotu</td>"),
    ("<td>AI Automation ████: görsel katman robotu</td>", "<td>████: görsel katman robotu</td>"),
    ("<td>AI Creative ████: hareket/hook robotu</td>", "<td>████: hareket/hook robotu</td>"),
    # /robots/hareket: kayıt satırındaki etiket
    ("9 portal &#x27;Strategic Marketing · AI Automation&#x27; →", "9 portal etiketi →"),
    ("9 portal 'Strategic Marketing · AI Automation' →", "9 portal etiketi →"),
    # /mentor: Kaynak İzi çipinin önündeki alan adı öğesi kalkar (çip yalnız kimlik)
    ('<span class="iz-ad" data-tr="Strategic Marketing ·" data-en="Strategic Marketing ·">Strategic Marketing ·</span> ', ""),
    ('<span class="iz-ad">Strategic Marketing ·</span> ', ""),
    ("select system&#x27;den Strategic Marketing seçilince", "select system&#x27;den seçilince"),
    ("select system'den Strategic Marketing seçilince", "select system'den seçilince"),
    ("select system\\'den Strategic Marketing seçilince", "select system\\'den seçilince"),
    ("choosing Strategic Marketing from select system", "choosing it from select system"),
    ("Strategic Marketing motorunun bölüm numarası", "Motorun bölüm numarası"),
    ("The section number of the Strategic Marketing engine", "The section number of the engine"),
    # /app/mentor (betikle basılan)
    ('aria-label="Mentor · select system: Strategic Marketing"', 'aria-label="Mentor · select system"'),
    ('R.e("Strategic Marketing başvuru modülü, "', 'R.e("Başvuru modülü, "'),
    ('R.e("Strategic Marketing ham kaydı. Bu adımın kararına dayanak.")', 'R.e("Ham kayıt. Bu adımın kararına dayanak.")'),
    ('"<h1>Strategic Marketing</h1>', '"<h1>Mentor</h1>'),
    ("'<a class=\"geri\" href=\"#/\">‹ Strategic Marketing</a>", "'<a class=\"geri\" href=\"#/\">‹ Mentor</a>"),
    ("'<p class=\"alt\">Strategic Marketing ' + R.e(a.motor)", "'<p class=\"alt\">' + R.e(a.motor)"),
    ("yalnız Strategic Marketing adımlarını", "yalnız Mentor adımlarını"),
    # /app/runkeyboard (adım adı: Kaynak İzi kararı; kart başlığı çip biçimi)
    ("Her site beş adımdan geçer: Strategic Marketing kararı,", "Her site beş adımdan geçer: Kaynak İzi kararı,"),
    ('el("div", "tt", r.kampus + " · " + r.ad)', 'el("div", "tt", "Kaynak İzi · " + r.ad)'),
    # /app y.ders: "<kampüs> Bölüm N" → "Bölüm N"; parantezli alan adı çıkar
    ('ders: "Strategic Marketing Bölüm ', 'ders: "Bölüm '), ('ders: "AI Automation Bölüm ', 'ders: "Bölüm '),
    ("teklif iskeleti AI Automation Bölüm ", "teklif iskeleti Bölüm "),
    ("ilk para 2-6 hafta (Business Mastery)", "ilk para 2-6 hafta"),
    # Kaynak İzi sözlüğü: kısaltmanın adı (/robots alan numarasıyla)
    ('"PS": "Profit Systems"', '"PS": "4. alan"'),
    # /app/runkeyboard veri: 1. adımın adı ve açıklaması (üretici tools/kur/runkeyboard/kur_runkeyboard.py ADLAR ile aynı)
    ('"etiket": "Strategic Marketing"', '"etiket": "Kaynak İzi kararı"'),
    ('"aciklama": "Kaynak İzi: Strategic Marketing\'in site için verdiği kararlar"', '"aciklama": "Kaynak İzi: site için verilen kararlar"'),
)


def _dizi(m):
    on, arka = m.group("on"), m.group("arka")
    if on and arka:
        return on
    if on or arka:
        return ""
    return m.group(0)                         # ayırıcısız: yalnız OZEL değiştirir


def kampus_sil(metin):
    """Ayırıcılı kampüs adını çıkarır, OZEL karşılıkları uygular. Alıntı, firma adı ve RC_SOZ değerleri birebir."""
    if not isinstance(metin, str) or not re.search(_K, metin):
        return metin
    sakli = []

    def sakla(x):
        sakli.append(x)
        return "\x00K%d\x00" % (len(sakli) - 1)
    metin = ALINTI.sub(lambda m: sakla(m.group(0)), metin)
    for d in DIS_AD:
        metin = metin.replace(d, sakla(d))

    def soz(m):                                # RC_SOZ: anahtar çevrilir, değer (kaynağın cümlesi) bayt bayt saklanır
        return m.group(1) + _DEGER.sub(lambda d: d.group(1) + sakla(d.group(2)), m.group(2)) + m.group(3)
    metin = RC_SOZ.sub(soz, metin)
    for e, y in OZEL:
        metin = metin.replace(e, y)
    metin = DIZI.sub(_dizi, metin)
    for _ in range(2):
        metin = re.sub("\x00K(\\d+)\x00", lambda m: sakli[int(m.group(1))], metin)
    return metin


def ayiricili(metin):
    """Kalan ayırıcılı kampüs adı (alıntı/firma adı/RC_SOZ değeri hariç): kampus_sil sonrası 0 olmalı."""
    t = ALINTI.sub("", metin)
    for d in DIS_AD:
        t = t.replace(d, "")
    t = RC_SOZ.sub(lambda m: m.group(1) + _DEGER.sub(lambda d: d.group(1) + '""', m.group(2)) + m.group(3), t)
    return sum(1 for m in DIZI.finditer(t) if m.group("on") or m.group("arka"))


DISARI = re.compile(r"^(tools|test|docs|n8n|n8n-workflows|supabase|infra|outputs|wa-worker|geo/system-builder|\.github|\.git|node_modules|palet|pb|zincir)(/|$)")
HAM = re.compile(r"^robots/hareket/gun/[^/]+\.json$")   # ham gün kaydı: ölçüm verisi, dokunulmaz


def dosyalar(secili=None):
    if secili:
        return [K / s for s in secili]
    out = []
    for p in sorted(K.rglob("*")):
        r = p.relative_to(K).as_posix()
        if p.is_file() and not DISARI.match(r) and not HAM.match(r) and re.search(r"\.(html|js|json|txt|xml)$", r):
            out.append(p)
    return out + [K / "tools/kur/kimlikler3.js"]


def _json_tekrar(t):
    """RC_KIMLIK/RC_SOZ'da çeviri sonrası aynı anahtar farklı değerle iki kez geçiyorsa listeler (balon yanlış ad gösterir)."""
    sorun = []
    for m in re.finditer(r"window\.RC_(KIMLIK|SOZ)\s*=\s*(\{.*?\});", t, re.S):
        gor = {}
        for k, v in json.loads(m.group(2), object_pairs_hook=lambda ps: ps):
            if k in gor and gor[k] != v:
                sorun.append(k)
            gor[k] = v
    return sorun


def bas(secili=None):
    yeni, n_ozel = {}, 0
    for p in dosyalar(secili):
        s = p.read_text(encoding="utf-8")
        if not re.search(_K, s):
            continue
        y = kampus_sil(s)
        r = p.relative_to(K).as_posix()
        if ayiricili(y):
            sys.exit("%s: ayırıcılı kampüs adı kaldı (%d). BASILMADI" % (r, ayiricili(y)))
        tk = _json_tekrar(y)
        if tk:
            sys.exit("%s: çeviri sonrası çakışan anahtar %s. BASILMADI" % (r, tk[:3]))
        if p.suffix == ".json" and not r.endswith("kimlikler3.js"):
            json.loads(y)
        if y != s:
            yeni[p] = y
            n_ozel += sum(s.count(e) for e, _ in OZEL)
    for p, y in yeni.items():
        p.write_text(y, encoding="utf-8")
    print("kur_kampus: %d dosya değişti · birebir karşılık %d" % (len(yeni), n_ozel))


def sina():
    yesil = [
        ('<code data-tr="XJUqWH34 · AI Automation · Proof Stack" title="Kaynak İzi · AI Automation · Proof Stack">XJUqWH34 · AI Automation · Proof Stack</code>',
         '<code data-tr="XJUqWH34 · Proof Stack" title="Kaynak İzi · Proof Stack">XJUqWH34 · Proof Stack</code>'),
        ("Motor Strategic Marketing · §2", "Motor §2"),
        ("Kaynak İzi Strategic Marketing · HmSdY9kP Strategic Marketing · c222SgTu", "Kaynak İzi HmSdY9kP c222SgTu"),
        ('"pJsSIo92": "Tao of Marketing - How to get attention · Strategic Marketing"', '"pJsSIo92": "Tao of Marketing - How to get attention"'),
        ('"x": "Sales Mastery: 4 - Numbers Game · Phase 1 · Business Mastery"', '"x": "Sales Mastery: 4 - Numbers Game · Phase 1"'),
        ("9 portal 'Strategic Marketing · AI Automation' → x", "9 portal etiketi → x"),
        ("AI Automation Agency New York · AI Automation · K1", "AI Automation Agency New York · K1"),
        ('<span class="m-ham">Strategic Marketing · x</span>', '<span class="m-ham">Strategic Marketing · x</span>'),
        ('window.RC_SOZ = {"AI Automation · K1831": "One · AI Automation · x"};', 'window.RC_SOZ = {"K1831": "One · AI Automation · x"};'),
        ('ders: "Strategic Marketing Bölüm 9", robot', 'ders: "Bölüm 9", robot'),
        ("Cheat with AI: E-commerce · Strategic Marketing", "Cheat with AI: E-commerce"),
    ]
    g = 0
    for a, b in yesil:
        if kampus_sil(a) == b:
            g += 1
        else:
            print("  YEŞİL KALDI: %r → %r (beklenen %r)" % (a, kampus_sil(a), b))
    kirmizi = 0
    kirmizi += ayiricili("a · Strategic Marketing · b") == 1                 # ayırıcılı geçiş sayılır
    kirmizi += ayiricili(kampus_sil("a · Strategic Marketing · b")) == 0
    kirmizi += kampus_sil("Strategic Marketing okuması") == "Strategic Marketing okuması"   # ayırıcısız: tablo dışı değişmez (kapı yakalar)
    kirmizi += ayiricili("AI Automation Agency New York") == 0               # firma adı sayılmaz
    kirmizi += _json_tekrar('window.RC_KIMLIK = {"K1": "a", "K1": "b"};') == ["K1"]
    print("kur_kampus --sina: yeşil %d/%d · kırmızı %d/5" % (g, len(yesil), kirmizi))
    return g == len(yesil) and kirmizi == 5


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    if "--say" in sys.argv:
        n = {p.relative_to(K).as_posix(): (ayiricili(p.read_text(encoding="utf-8")), sum(p.read_text(encoding="utf-8").count(e) for e, _ in OZEL)) for p in dosyalar(a)}
        for r, (x, y) in n.items():
            if x or y:
                print("  %s: ayırıcılı %d · birebir %d" % (r, x, y))
        print("ayırıcılı %d · birebir karşılık %d" % (sum(v[0] for v in n.values()), sum(v[1] for v in n.values())))
        sys.exit(0)
    if "--bas" in sys.argv:
        if not sina():
            sys.exit("sınama kaldı. BASILMADI")
        bas(a)
        sys.exit(0)
    print(__doc__)
