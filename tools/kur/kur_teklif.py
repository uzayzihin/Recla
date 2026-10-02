#!/usr/bin/env python3
"""Teklif dört parça · ana sayfa (/) · /yatirimci · /satin-al.

Kaynak İzi rRE438X3 (AI Automation · The Offer): bir teklif iş listesi değil, bir sonucun sözüdür. Teklif dört parçadır:
  SONUÇ (A → B) · MEKANİZMA (sade dil, araç adı yok) · SINIR (neyi kapsar, neyi kapsamaz; bugünkü düzenin üstüne oturur) · FİYAT ÇAPASI.
Kurallar: tek alıcı (tek işletme sahibi), tek acı (kaçan alıcı), tek sonuç (gelen yeni alıcı); yol en çok üç adım.
Örnek iş ortağı CryptoHighway; ölçülmemiş sayı yerine ████. Fiyat cümlesi sitedeki fiyat cümlesiyle birebir (kur_anasayfa_e.FIYAT_TR).

Her yama sayım kapılı (beklenen sayı tutmazsa DURUR, dosya yazılmaz) ve tekrar koşturulabilir (ikinci koşuda değişen 0).
Ana sayfa yaması kur_anasayfa_e.uygula() içinden de koşar (son basımda en son adım); /yatirimci kur_y.py'de aynı metinle yazılıdır,
basılı sayfaya burada anahtar eşleşmesiyle uygulanır; /satin-al el yapımı sayfadır, EN karşılıkları tools/kur/parca/en-ceviri.json.

  python3 tools/kur/kur_teklif.py           # üç sayfaya uygular (+ en-ceviri.json)
  python3 tools/kur/kur_teklif.py --sina    # yazmaz; kapı + kırmızı örnekler (çıkış 0/1)
"""
import html, json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / "tools/kur"))

FIYAT_TR = "Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı."
FIYAT_EN = "The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit."
TESHIS_TR, TESHIS_EN = "Teşhis ücretsiz.", "The diagnosis is free."

# Ortak metin: "sen" (ana sayfa) · "siz" (/satin-al) · üçüncü kişi (/yatirimci, okur yatırımcı; alıcı tek işletme)
SONUC = {
    "sen": ("Kaçan alıcıdan gelen alıcıya. Otuz günde tek sayı değişir: ayda sana gelen yeni alıcı. Örnek iş ortağı CryptoHighway için: ayda ████ yeni aboneden ████ yeni aboneye.",
            "From the buyer you lose to the buyer who arrives. In thirty days one number changes: the new buyers who reach you each month. For the example partner CryptoHighway: from ████ new subscribers a month to ████."),
    "siz": ("Kaçan alıcıdan gelen alıcıya. Otuz günde tek sayı değişir: ayda size gelen yeni alıcı. Örnek iş ortağı CryptoHighway için: ayda ████ yeni aboneden ████ yeni aboneye.",
            "From the buyer you lose to the buyer who arrives. In thirty days one number changes: the new buyers who reach you each month. For the example partner CryptoHighway: from ████ new subscribers a month to ████."),
    "o": ("Bir işletmeye, reklam bütçesini büyütmeden: kaçan alıcıdan gelen alıcıya. Örnek iş ortağı CryptoHighway için: otuz günde ayda ████ yeni aboneden ████ yeni aboneye.",
          "For one business, without growing its ad budget: from the buyer it loses to the buyer who arrives. For the example partner CryptoHighway: in thirty days, from ████ new subscribers a month to ████."),
}
MEKANIZMA = ("Üç adım: önce kaçak on beş dakikada teşhis edilir, sonra parayı getiren tek iş kurulur, sonra gelen alıcı haftada bir sayıyla takip edilir.",
             "Three steps: first the leak is diagnosed in fifteen minutes, then the one job that brings in money is built, then incoming buyers are tracked with a number once a week.")
SINIR = {
    "sen": ("Kapsar: teşhiste seçilen tek iş ve onun ölçümü. Kapsamaz: reklam bütçesi, sitenin yeniden yapılması, sonuç garantisi. Şu anki düzeninin üstüne oturur: siten ve hesapların yerinde kalır; onayın olmadan hiçbir şey değişmez.",
            "Covers: the one job picked in the diagnosis and its measurement. Doesn't cover: the ad budget, rebuilding your site, a guaranteed result. It sits on top of what you already run: your site and accounts stay where they are; nothing changes without your approval."),
    "siz": ("Kapsar: teşhiste seçilen tek iş ve onun ölçümü. Kapsamaz: reklam bütçesi, sitenin yeniden yapılması, sonuç garantisi. Şu anki düzeninizin üstüne oturur: siteniz ve hesaplarınız yerinde kalır; onayınız olmadan hiçbir şey değişmez.",
            "Covers: the one job picked in the diagnosis and its measurement. Doesn't cover: the ad budget, rebuilding your site, a guaranteed result. It sits on top of what you already run: your site and accounts stay where they are; nothing changes without your approval."),
    "o": ("Kapsar: teşhiste seçilen tek iş ve onun ölçümü. Kapsamaz: reklam bütçesi, sitenin yeniden yapılması, sonuç garantisi. İşletmenin şu anki düzeninin üstüne oturur; onaysız hiçbir şey değişmez.",
          "Covers: the one job picked in the diagnosis and its measurement. Doesn't cover: the ad budget, rebuilding the site, a guaranteed result. It sits on top of what the business already runs; nothing changes without approval."),
}
AD = {"sonuc": ("Sonuç", "Outcome"), "mekanizma": ("Mekanizma", "Mechanism"), "sinir": ("Sınır", "Boundary"), "fiyat": ("Fiyat", "Price")}
SIRA = ("sonuc", "mekanizma", "sinir", "fiyat")

# ── Kapı ölçütleri
ARAC = re.compile(r"\b(?:n8n|Supabase|Claude|Anthropic|Vercel|GPT\w*|ChatGPT|OpenAI|Gemini|Zapier|Make\.com|Stripe|Postgres\w*|Twilio|Retell|Vapi|"
                  r"GoHighLevel|HubSpot|Airtable|WhatsApp|Cloudflare|Lovable|Cursor|Python|JavaScript|API|webhook|LLM)\b", re.I)
# çoğul alıcı: alıcı kesimi adının çoğulu (işletmeler, firmalarınıza, KOBİ'ler, ajanslar …) ya da "X'ler ve Y'ler için" dizisi
COGUL = re.compile(r"(?i)\b(?:ajans|kobi|işletme|firma|şirket|girişim|teknopark|marka|üye|kurum|e-ticaret|mağaza|klinik|restoran|danışman)'?"
                   r"(?:ler|lar)\w*|\b\w+'?(?:ler|lar)\w* (?:ve|veya|ya da|ile) \w+'?(?:ler|lar) için|"
                   r"\b(?:agencies|businesses|companies|firms|SMBs|SMEs|brands|members|clinics|stores|teams) (?:and|or|&)\b")


def _metin(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


PARCA = re.compile(r'data-parca="(\w+)"[^>]*>([\s\S]*?</p>)</div>')


def parcalar(s):
    """Teklif kabındaki parçalar: [(ad, iç html)]. Kap yoksa None."""
    i = s.find("data-teklif-dort")
    if i < 0: return None
    return PARCA.findall(s[i:i + 20000])[:6]


def _sozluk(s, dil):
    m = re.search(r'var TR=(\{.*?\}), EN=(\{.*?\});', s, flags=re.S)
    if not m: return {}
    try: return json.loads(m.group(1 if dil == "TR" else 2))
    except Exception: return {}


def kapi(s, sayfa):
    """Boş liste = geçer."""
    b, p = [], parcalar(s)
    if p is None: return ["%s: teklif kabı (data-teklif-dort) yok" % sayfa]
    adlar = [a for a, _ in p]
    if tuple(adlar[:4]) != SIRA or len(adlar) != 4: b.append("%s: dört parça sırayla değil: %s" % (sayfa, adlar))
    d = dict(p)
    tr = {a: _metin(h) for a, h in d.items()}
    # EN karşılığı: data-i18n sözlüğü (ana sayfa, /yatirimci) ya da data-en niteliği (/satin-al)
    en_s, EN = {}, _sozluk(s, "EN")
    for a, h in d.items():
        en_s[a] = " ".join([EN.get(k, "") for k in re.findall(r'data-i18n="(k\w+)"', h)] + [html.unescape(x) for x in re.findall(r'data-en="([^"]*)"', h)])
    for a in SIRA:
        if a in d and len(tr[a]) < 12: b.append("%s: %s parçası boş" % (sayfa, a))
    if "rRE438X3" not in "".join(h for _, h in p): b.append("%s: Kaynak İzi rRE438X3 teklif kabında yok" % sayfa)
    for a in d:
        for dil, t in (("TR", tr[a]), ("EN", en_s.get(a, ""))):
            m = ARAC.search(_metin(t) if dil == "EN" else t)
            if m and a == "mekanizma": b.append("%s: mekanizmada araç adı (%s): %s" % (sayfa, dil, m.group(0)))
            m = COGUL.search(t)
            if m: b.append("%s: %s parçasında çoğul alıcı (%s): %s" % (sayfa, a, dil, m.group(0)))
        if re.search(r"[Mm]üşteri", tr[a]): b.append('%s: %s parçasında "müşteri"' % (sayfa, a))
    s_ = tr.get("sonuc", "")
    if "CryptoHighway" not in s_ or "████" not in s_: b.append("%s: sonuç tek örnek iş ortağıyla (CryptoHighway, ölçülmemiş sayı ████) değil" % sayfa)
    if not re.search(r"\b\w+(?:dan|den|tan|ten)\b[^.]*\b\w+(?:a|e|ya|ye)\b", s_): b.append("%s: sonuç A → B kalıbında değil" % sayfa)
    n_ = tr.get("sinir", "")
    for w in ("Kapsar:", "Kapsamaz:", "üstüne oturur"):
        if w not in n_: b.append("%s: sınırda '%s' yok" % (sayfa, w))
    f_ = tr.get("fiyat", "")
    if FIYAT_TR not in f_: b.append("%s: fiyat cümlesi sitedeki cümleyle birebir değil" % sayfa)
    if TESHIS_TR not in f_: b.append("%s: fiyat çapasında 'Teşhis ücretsiz.' yok" % sayfa)
    if FIYAT_EN.split(";")[0] not in en_s.get("fiyat", "") and "10-20%" not in en_s.get("fiyat", ""): b.append("%s: fiyat EN karşılığı yok" % sayfa)
    for a in SIRA:
        if a in d and not en_s.get(a, "").strip(): b.append("%s: %s parçasının EN karşılığı yok" % (sayfa, a))
    return b


def _bir(s, eski, yeni, n, ad):
    c = s.count(eski)
    if c != n: raise SystemExit("DURDU (yazılmadı) %s: beklenen %d, bulunan %d (%r)" % (ad, n, c, eski[:80]))
    return s.replace(eski, yeni)


# ── Ana sayfa (data-i18n sözlüklü)
KAD = '<span class="k-ad" style="font-size:13px;font-weight:400;letter-spacing:0;white-space:nowrap;color:var(--soluk)">The Offer</span>'
A_ESKI_K117 = re.compile(r'<p class="duz" style="margin-top:14px">(<span data-i18n="k117">[^<]*</span>) <code class="k">01M1A5A5</code></p>')
A_ODEME = re.compile(r'(<p class="duz"><span data-i18n="k118">[^<]*</span> <code class="k">vnigEOnG</code></p>)(<p class="duz"><span data-i18n="k119">[^<]*</span></p>)')
A_BASLIK = '<section class="bolum" id="teklif"><h2 class="bas"><span data-i18n="k103">Nasıl başlanır</span></h2>'
A_SOZ = {"kt1": AD["sonuc"], "kt2": SONUC["sen"], "kt3": AD["mekanizma"], "kt4": MEKANIZMA, "kt5": AD["sinir"], "kt6": SINIR["sen"],
         "kt7": AD["fiyat"], "kt8": (TESHIS_TR, TESHIS_EN)}


def _a_kart(ad, k_ad, k_m, ic):
    return ('<div class="kart" data-parca="%s"><div class="no"><span data-i18n="%s">%s</span></div><p><span data-i18n="%s">%s</span>%s</p></div>'
            % (ad, k_ad, A_SOZ[k_ad][0].lower(), k_m, A_SOZ[k_m][0] if k_m in A_SOZ else "", ic))


def anasayfa(s):
    if "data-teklif-dort" in s: return s
    m = A_ESKI_K117.findall(s)
    if len(m) != 1: raise SystemExit("DURDU (yazılmadı) ana sayfa k117 paragrafı: beklenen 1, bulunan %d" % len(m))
    s = A_ESKI_K117.sub("", s)
    blok = ('<div class="kartlar teklif-dort" data-teklif-dort>'
            + _a_kart("sonuc", "kt1", "kt2", ' <code class="k">fibPdlDw</code> <code class="k">rRE438X3</code> ' + KAD)
            + _a_kart("mekanizma", "kt3", "kt4", ' <code class="k">uhgWRc4g</code> <code class="k">y7Od6Ha0</code>')
            + _a_kart("sinir", "kt5", "kt6", ' <code class="k">y4NFj4Nv</code>')
            + ('<div class="kart" data-parca="fiyat"><div class="no"><span data-i18n="kt7">fiyat</span></div><p><span data-i18n="kt8">%s</span> %s '
               '<code class="k">01M1A5A5</code> <code class="k">Bodmxk4H</code></p></div>' % (TESHIS_TR, m[0]))
            + '</div>')
    s = _bir(s, A_BASLIK, A_BASLIK + blok, 1, "ana sayfa teklif başlığı")
    # fiyat paragrafı yukarı taşınınca ödeme cümlesi (k118) bir önceki kartın kaynak adıyla aynı cümleye bitişiyordu: iptal cümlesi (k119) önüne alınır
    o = A_ODEME.findall(s)
    if len(o) != 1: raise SystemExit("DURDU (yazılmadı) ana sayfa ödeme + iptal paragrafı: beklenen 1, bulunan %d" % len(o))
    s = A_ODEME.sub(lambda m: m.group(2) + m.group(1), s)
    tr = ", ".join("%s: %s" % (json.dumps(k), json.dumps(v[0], ensure_ascii=False)) for k, v in A_SOZ.items())
    en = ", ".join("%s: %s" % (json.dumps(k), json.dumps(v[1], ensure_ascii=False)) for k, v in A_SOZ.items())
    s = _bir(s, "var TR={", "var TR={" + tr + ", ", 1, "TR sözlüğü")
    s = _bir(s, ", EN={", ", EN={" + en + ", ", 1, "EN sözlüğü")
    return s


# ── /yatirimci (data-i18n sözlüklü; kur_y.py aynı metni basar)
Y_ESKI = {"k3": ("Firmalarınıza, reklam bütçesini büyütmeden, ölçülebilir alıcı kazandırıyoruz.", "We bring your companies measurable customers, without growing their ad budgets."),
          "k6": ("Neden işe yarıyor", "Why it works"),
          "k7": ("Çünkü robotların yazdığı satırlar tahmine değil yazılı talimata dayanır; talimatın kimliği, yani kaynak izi, satırın yanında görünür.",
                 "Because the lines the robots write rest on written rules, not guesses; the rule's ID, its Source Trail, sits next to the line."),
          "k8": ("Sonraki adım", "Next step"),
          "k9": ("Firmalarınızdan üçüne on beş dakikalık teşhis.", "A fifteen-minute diagnosis for three of your companies.")}
Y_YENI = {"k3": SONUC["o"], "k6": AD["sinir"], "k7": SINIR["o"], "k8": AD["fiyat"], "k9": (TESHIS_TR + " " + FIYAT_TR, TESHIS_EN + " " + FIYAT_EN)}
Y_CIP = {"k3": ('<code class="k">X6bW5BcZ</code> <code class="k">jmTJB6AG</code>', '<code class="k">fibPdlDw</code> <code class="k">rRE438X3</code> <code class="k">jmTJB6AG</code>'),
         "k7": ('<code class="k">SJ9l98kf</code> <code class="k">HK7J3lxd</code> <code class="k">X6bW5BcZ</code>', '<code class="k">y4NFj4Nv</code>'),
         "k9": ('<code class="k">UXM1QkBn</code> <code class="k">X6bW5BcZ</code>', '<code class="k">Bodmxk4H</code> <code class="k">hdeDjMxG</code>')}
Y_PARCA = {"k2": "sonuc", "k4": "mekanizma", "k6": "sinir", "k8": "fiyat"}


def yatirimci(s):
    if "data-teklif-dort" in s: return s
    s = _bir(s, '<div class="onbes" data-giris="2">', '<div class="onbes" data-giris="2" data-teklif-dort>', 1, "yatırımcı kap")
    for k, p in Y_PARCA.items():
        s = _bir(s, '<div class="p"><span><span data-i18n="%s">' % k, '<div class="p" data-parca="%s"><span><span data-i18n="%s">' % (p, k), 1, "yatırımcı parça " + k)
    for k, (tr0, en0) in Y_ESKI.items():
        tr1, en1 = Y_YENI[k]
        if k in Y_CIP:
            s = _bir(s, 'data-i18n="%s">%s</span> %s' % (k, tr0, Y_CIP[k][0]), 'data-i18n="%s">%s</span> %s' % (k, tr1, Y_CIP[k][1]), 1, "yatırımcı görünür " + k)
        else:
            s = _bir(s, 'data-i18n="%s">%s<' % (k, tr0), 'data-i18n="%s">%s<' % (k, tr1), 1, "yatırımcı görünür " + k)
        s = _bir(s, '"%s": %s' % (k, json.dumps(tr0, ensure_ascii=False)), '"%s": %s' % (k, json.dumps(tr1, ensure_ascii=False)), 1, "yatırımcı TR " + k)
        s = _bir(s, '"%s": %s' % (k, json.dumps(en0, ensure_ascii=False)), '"%s": %s' % (k, json.dumps(en1, ensure_ascii=False)), 1, "yatırımcı EN " + k)
    return s


# ── /satin-al (data-tr / data-en; EN sözlüğü en-ceviri.json)
CIP_AD = {"rRE438X3": "The Offer", "fibPdlDw": "Define The Outcome", "uhgWRc4g": "Create The Mechanism", "y4NFj4Nv": "Set Scope Boundaries",
          "y7Od6Ha0": "Diagnosis First", "Bodmxk4H": "Pricing", "vnigEOnG": "GET PAID NOW"}
CIP_ALAN = {"Bodmxk4H": "Strategic Marketing", "vnigEOnG": "Strategic Marketing"}


def _sa_cip(kod):
    alan = CIP_ALAN.get(kod, "AI Automation"); ad = CIP_AD[kod]
    t = "%s · %s · %s" % (kod, alan, ad)
    return ('<code class="k" title="Kaynak İzi · {a} · {d}" data-tr-title="Kaynak İzi · {a} · {d}" data-en-title="Source Trace · {a} · {d}" '
            'data-tr="{t}" data-en="{t}">{t}</code>').format(a=alan, d=ad, t=t)


def _sa_parca(ad, tr, en, cipler):
    A = lambda x: html.escape(x, quote=True)
    return ('      <div class="p" data-parca="%s"><span data-tr="%s" data-en="%s">%s</span><p><span data-tr="%s" data-en="%s">%s</span> %s</p></div>\n'
            % (ad, A(AD[ad][0]), A(AD[ad][1]), AD[ad][0], A(tr), A(en), html.escape(tr, quote=False), " ".join(_sa_cip(c) for c in cipler)))


# /satin-al kendi EN fiyat cümlesini taşır (sayfadaki fiyat kartıyla aynı)
SA_FIYAT = (TESHIS_TR + " " + FIYAT_TR, TESHIS_EN + " The monthly subscription fee is 10-20% of the estimated new monthly profit we will bring to your business; "
            "at least $5,000/month. Plus a 10% performance share of the measured new profit.")
SA_ESKI = re.compile(r'    <div class="sa-onbes">\n(?:      <div class="p">[^\n]*\n){5}    </div>\n')


def satin_al_blok():
    return ('    <div class="sa-onbes" data-teklif-dort>\n'
            + _sa_parca("sonuc", *SONUC["siz"], ["fibPdlDw", "rRE438X3"])
            + _sa_parca("mekanizma", *MEKANIZMA, ["uhgWRc4g", "y7Od6Ha0"])
            + _sa_parca("sinir", *SINIR["siz"], ["y4NFj4Nv", "rRE438X3"])
            + _sa_parca("fiyat", *SA_FIYAT, ["Bodmxk4H", "vnigEOnG"])
            + '    </div>\n')


def satin_al(s):
    if "data-teklif-dort" in s: return s
    if len(SA_ESKI.findall(s)) != 1: raise SystemExit("DURDU (yazılmadı) /satin-al beş parçalı blok: beklenen 1, bulunan %d" % len(SA_ESKI.findall(s)))
    return SA_ESKI.sub(lambda _: satin_al_blok(), s)


def en_ceviri(d, sa):
    """/satin-al EN sözlüğü: sayfada artık olmayan TR anahtarı çıkar, yeni metinler girer."""
    m = d["satin-al/index.html"]
    yeni = {AD[a][0]: AD[a][1] for a in SIRA}
    yeni.update({SONUC["siz"][0]: SONUC["siz"][1], MEKANIZMA[0]: MEKANIZMA[1], SINIR["siz"][0]: SINIR["siz"][1], SA_FIYAT[0]: SA_FIYAT[1]})
    for kod, ad in CIP_AD.items():
        alan = CIP_ALAN.get(kod, "AI Automation")
        yeni["%s · %s · %s" % (kod, alan, ad)] = "%s · %s · %s" % (kod, alan, ad)
        yeni["Kaynak İzi · %s · %s" % (alan, ad)] = "Source Trace · %s · %s" % (alan, ad)
    gorunen = set(html.unescape(x) for x in re.findall(r'data-tr(?:-[a-z-]+)?="([^"]*)"', sa))
    duz = html.unescape(sa)
    for k in list(m):
        if k not in gorunen and (">" + k + "<") not in duz and ('"' + k + '"') not in duz and k not in yeni: del m[k]
    for k, v in yeni.items():
        if k in gorunen: m[k] = v
    return d


SAYFALAR = {"anasayfa": ("index.html", anasayfa), "yatirimci": ("yatirimci.html", yatirimci), "satin-al": ("satin-al/index.html", satin_al)}
EN_JSON = K / "tools/kur/parca/en-ceviri.json"


def _bolge(s):
    i = s.find("data-teklif-dort")
    son = list(PARCA.finditer(s, i))[:4]
    return i, (son[-1].end() if son else i)


def kirmizilar(s, sayfa):
    """Her biri kapıda düşmeli (mutasyon yalnız teklif kabının içinde)."""
    i, j = _bolge(s)
    kap = s[i:j]
    def P(ad):
        m = re.search(r'data-parca="%s"[^>]*>[\s\S]*?</p></div>' % ad, kap)
        return m.group(0) if m else "@@yok@@"
    def deg(eski, yeni):
        return s[:i] + kap.replace(eski, yeni) + s[j:]
    bas = lambda ad, ek: deg(P(ad), re.sub(r'(<p><span[^>]*>)', lambda m: m.group(1) + ek, P(ad), count=1))
    k = {
        "sınır parçası düşer": deg('data-parca="sinir"', 'data-parca="x"'),
        "mekanizmada araç adı": bas("mekanizma", "n8n ve Supabase ile: "),
        "çoğul alıcı (ajanslar ve KOBİ'ler için)": bas("sonuc", "Ajanslar ve KOBİ'ler için: "),
        "fiyat cümlesi sapar": deg(P("fiyat"), P("fiyat").replace("en az 5.000 $/ay", "en az 4.000 $/ay")),
        "rRE438X3 çipi düşer": deg("rRE438X3", "XXXXXXXX"),
        "teşhis ücretsiz düşer": deg(P("fiyat"), P("fiyat").replace(TESHIS_TR, "Teşhis.")),
        "CryptoHighway düşer": deg(P("sonuc"), P("sonuc").replace("CryptoHighway", "bir firma")),
        "sınırda 'üstüne oturur' düşer": deg(P("sinir"), P("sinir").replace("üstüne oturur", "yerine geçer")),
        "dört parça sırası bozulur": deg('data-parca="fiyat"', 'data-parca="fiyat2"'),
    }
    if sayfa == "anasayfa":
        k["EN sözlükte mekanizmada araç adı"] = s.replace(json.dumps(MEKANIZMA[1], ensure_ascii=False),
                                                         json.dumps(MEKANIZMA[1].replace("is built", "is built with Zapier"), ensure_ascii=False), 1)
    if sayfa == "yatirimci":
        k["EN sözlükte çoğul alıcı"] = s.replace(json.dumps(SONUC["o"][1], ensure_ascii=False), json.dumps("We bring agencies and SMBs buyers.", ensure_ascii=False), 1)
    if sayfa == "satin-al":
        k["data-en'de araç adı"] = deg(P("mekanizma"), P("mekanizma").replace('data-en="Three steps', 'data-en="With n8n, three steps'))
    return k


def main(argv):
    sina, kotu = "--sina" in argv, 0
    if sina:
        for sayfa, (yol, _) in SAYFALAR.items():
            s = (K / yol).read_text(encoding="utf-8")
            b = kapi(s, sayfa)
            kk = kirmizilar(s, sayfa)
            kor = [a for a, h in kk.items() if h == s or not kapi(h, sayfa)]
            print("%-10s %s · kırmızı %d/%d düştü%s" % (sayfa, "GEÇTİ" if not b else "KALDI " + "; ".join(b), len(kk) - len(kor), len(kk),
                                                     (" · KÖR: " + ", ".join(kor)) if kor else ""))
            kotu += bool(b or kor)
        d = json.loads(EN_JSON.read_text(encoding="utf-8"))
        sa = (K / "satin-al/index.html").read_text(encoding="utf-8")
        eksik = [t for t in (AD[a][0] for a in SIRA) if t not in d["satin-al/index.html"]] + \
                [t for t in (SONUC["siz"][0], MEKANIZMA[0], SINIR["siz"][0], SA_FIYAT[0]) if t not in d["satin-al/index.html"]]
        print("en-ceviri /satin-al teklif anahtarı eksik %d" % len(eksik)); kotu += bool(eksik)
        return 1 if kotu else 0
    for sayfa, (yol, f) in SAYFALAR.items():
        p = K / yol; s = p.read_text(encoding="utf-8"); y = f(s)
        b = kapi(y, sayfa)
        if b: print("DURDU (yazılmadı) %s: %s" % (sayfa, "; ".join(b))); return 1
        if y != s: p.write_text(y, encoding="utf-8"); print("yazıldı", yol)
        else: print("değişen 0", yol)
    d = json.loads(EN_JSON.read_text(encoding="utf-8"))
    y = json.dumps(en_ceviri(d, (K / "satin-al/index.html").read_text(encoding="utf-8")), ensure_ascii=False, indent=1) + "\n"
    if y != EN_JSON.read_text(encoding="utf-8"): EN_JSON.write_text(y, encoding="utf-8"); print("yazıldı", EN_JSON.relative_to(K))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
