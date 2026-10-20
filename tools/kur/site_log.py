#!/usr/bin/env python3
"""Canlı günlük sayfaları · /robots/<rol>/log (KA22 · DKS §AD, 12 Eki 2026). "Sayı = envanter, log var": canlı (magician) günlük
sayfaları main 4b5f27f8 anlık görüntüsünden FAZ 0-3'te elle kurulmuştu (kur_magician_ek kilitli: tam basım FAZ işlerini siler) ve 5 Eki'de
donmuştu. Bu araç kaydı taze basımdan (kur_log → _arsiv/old/robots/<rol>/log, KİKS §EI3; + kur_kelime) canlı çerçeveye taşır; çerçeveye dokunmaz.

Üç kaynak: L = canlı sayfa · S = magician'ın türediği anlık görüntü (git CANLI_SHA) · F = taze basım (old/). Kurallar:
  1 · gün bölümleri (log-bas ile log-not arası) F'den, magician dönüşümüyle: C7 yer tutucu (kur_magician_ek.yer_tutucu) · ████ maske
      (kur_magician_ek.maske) · kodumsu yol (kur_magician._kod_bolge) · K13 katlama (yalnız site/log: ilk 3 gün açık, eski günler
      <details class="gun-ac">, kalıcı bölüm açık). Dönüşümün sadakati ölçüldü: S'ye uygulanınca 19/21 sayfa L ile bayt eşit (12 Eki;
      kalan 2: denetci'de kaynak adı elle silinmiş, F zaten adsız · satış'ta tek boşluk). Anahtarlar "lg" önekli (çerçeveyle çakışma 0).
  2 · log-bas · h1 · başlık/açıklama · log-not: L'den kalır (magician eklemeleri ve elle metin düzeltmeleri korunur); yalnız SAYI değişir:
      S'nin ve F'nin log-bas satırları sırayla eşlenir (aynı üretici), S→F sayı eşlemesi kurulur; satır L'de S ile aynıysa F'nin satırı
      gelir, değilse yalnız eşlenen sayılar değişir. Serbest metinde sayı yalnız birim kelimesinin (koşu · hüküm · rapor …) önündeyse.
      Sayıdan sonraki kesme işaretli iyelik eki (40'ı · 100'ü) yeni sayıya göre yeniden yazılır.
  3 · Kaynak İzi çipleri (FAZ 0 "olay yerinde"): önceki boşluk bölünmez, id="k-<kimlik>-<sıra>" belge sırasıyla yeniden numaralanır.
  4 · tembel sözlük (_dil/<özet>.js): değişen satırlar + lg anahtarları; sayfada artık geçmeyen anahtar düşer; özet yeniden hesaplanır
      (ka22_metin._yaz biçimi), eski sözlük dosyası silinmez. ka22-meta.tsv'deki başlık/açıklama sayısı da aynı eşlemeyle.
Kullanım:  python3 tools/kur/site_log.py            → yazmadan ölçer (çıkış 1 = değişecek sayfa var)
           python3 tools/kur/site_log.py --uygula   → yazar; ikinci koşu "değişecek 0" (idempotent)
"""
import json, re, subprocess, sys
from pathlib import Path

KUR = Path(__file__).resolve().parent
KOK = KUR.parents[1]
sys.path.insert(0, str(KUR))
import kur_magician_ek as E   # noqa: E402
import kur_magician as km     # noqa: E402
import ka22_metin as M        # noqa: E402
import ka22_yol as K22        # noqa: E402

CANLI_SHA = E.CANLI_SHA
KATLA = {"site"}            # K13 (FAZ 3, f9a23f04): yalnız site/log
ACIK_GUN = 3
BIRIM = r"(?:koşu|hüküm|kayıt|rapor|raporun|koşunun|koşusunu|yapım koşusunu|runs?|verdicts?|records?|reports?)"
META = KUR / "ka22-meta.tsv"


class Dur(Exception):
    pass


def git_show(rel):
    r = subprocess.run(["git", "-C", str(KOK), "show", "%s:%s" % (CANLI_SHA, rel)], capture_output=True)
    return r.stdout.decode("utf-8") if r.returncode == 0 else None


def bolge(s):
    """(log-bas başı, log-bas sonu, log-not başı, log-not sonu)"""
    a = s.find('<section class="bolum log-bas"')
    b = s.find("</section>", a) + len("</section>")
    c = s.find('<section class="bolum log-not"')
    d = s.find("</section>", c) + len("</section>")
    if min(a, c) < 0 or not (a < b <= c < d):
        raise Dur("log-bas / log-not bölgesi bulunamadı")
    return a, b, c, d


def eski_sozluk(s):
    i = s.index("var TR=") + len("var TR=")
    dec = json.JSONDecoder()
    tr, j = dec.raw_decode(s, i)
    k = s.index("EN=", j) + 3
    en, _ = dec.raw_decode(s, k)
    return tr, en


SPAN = re.compile(r'<span data-i18n="([^"]+)">([^<]*)</span>')
SAYI = re.compile(r"(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?![\d])")


def _n(x):
    return int(x.replace(".", ""))


# Türkçe iyelik eki (3. tekil) sayının okunuşunun son sesine göre: 40'ı · 100'ü · 2'si · 6'sı
_SON = {0: ("ı", False), 1: ("i", False), 2: ("i", True), 3: ("ü", False), 4: ("ü", False), 5: ("i", False), 6: ("ı", True),
        7: ("i", True), 8: ("i", False), 9: ("u", False)}
_ONLAR = {1: ("u", False), 2: ("i", True), 3: ("u", False), 4: ("ı", False), 5: ("i", True), 6: ("ı", False), 7: ("i", False),
          8: ("i", False), 9: ("ı", False)}


def iyelik(n):
    if n == 0:
        return "ı"                      # sıfır
    if n % 10:
        v, ara = _SON[n % 10]
    elif n % 100:
        v, ara = _ONLAR[(n // 10) % 10]
    elif n % 1000:
        v, ara = "ü", False             # yüz
    elif n % 10 ** 6:
        v, ara = "i", False             # bin
    elif n % 10 ** 9:
        v, ara = "u", False             # milyon
    else:
        v, ara = "ı", False             # milyar
    return ("s" if ara else "") + v


EK = re.compile(r"(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(['’])(s?[ıiuü])(?![a-zçğıöşü])")


def ek_duzelt(metin, degisen):
    """yalnız sayısı değişmiş konumlardaki iyelik eki yeniden yazılır"""
    return EK.sub(lambda m: m.group(1) + m.group(2) + iyelik(_n(m.group(1))) if _n(m.group(1)) in degisen else m.group(0), metin)


# tarih ve saat içindeki sayı eşlemeye girmez ve değiştirilmez ("ölçüm 5 Eki 17:57" satırı bütünüyle F'den gelir)
TARIH = re.compile(r"\d{1,2} (?:Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara|Jan|Feb|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-zçğıöşü.]*(?: \d{4})?"
                   r"|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z.]* \d{1,2}(?:, \d{4})?|\d{1,2}:\d{2}|\b20\d\d-\d\d-\d\d\S*|\b20\d\d\b")


def _tarihsiz(metin):
    return TARIH.sub(lambda m: "#" * len(m.group(0)), metin)


def sayi_esle(s_satir, f_satir, harita):
    """iki aynı üretici satırı: sayı sayısı eşitse sıra ile eşle (çelişen eşleme işaretlenir)"""
    a, b = [_n(x) for x in SAYI.findall(_tarihsiz(s_satir))], [_n(x) for x in SAYI.findall(_tarihsiz(f_satir))]
    if len(a) != len(b):
        return
    for x, y in zip(a, b):
        if x in harita and harita[x] != y:
            harita[x] = None            # belirsiz: aynı eski sayı iki yeni değere gidiyor → dokunulmaz
        elif x not in harita:
            harita[x] = y


def sayi_uygula(metin, harita, birimli):
    """birimli: yalnız birim kelimesinin önündeki sayı (serbest metin) · birimsiz: satırdaki her eşlenen sayı (aynı üretici satırı)"""
    degisen = set()
    if birimli:
        desen = re.compile(r"(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)((?:['’][a-zçğıöşü]+)?(?:\s|\u00a0)+" + BIRIM + r"(?![a-zçğıöşü]))")
    else:
        desen = re.compile(r"(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(?!\d)()")
    def r(m):
        x = _n(m.group(1))
        y = harita.get(x)
        if y is None or y == x:
            return m.group(0)
        degisen.add(y)
        return ("{:,}".format(y).replace(",", ".") if "." in m.group(1) else str(y)) + m.group(2)
    koru = [m.span() for m in TARIH.finditer(metin)]
    def r2(m):
        return m.group(0) if any(a <= m.start() < b for a, b in koru) else r(m)
    y = desen.sub(r2, metin)
    return ek_duzelt(y, degisen) if degisen else y


def gun_donustur(g, rol, onek="lg"):
    g = km._kod_bolge(E.maske(E.yer_tutucu(g, {})))
    g = re.sub(r'(data-i18n(?:-[a-z]+)?=")([^"]+)"', lambda m: m.group(1) + onek + m.group(2) + '"', g)
    if rol in KATLA:
        n = [0]
        def katla(m):
            sec = m.group(0)
            h2 = re.match(r'<section class="bolum"[^>]*>(<h2 class="gozetim">.*?</h2>)', sec, re.S)
            if not h2 or "kalıcı" in h2.group(1) or not re.search(r"\d{4} · ", h2.group(1)):
                return sec
            n[0] += 1
            if n[0] <= ACIK_GUN:
                return sec
            ac = sec[:h2.start(1)]
            ic = sec[h2.end(1):-len("</section>")]
            return ac + '<details class="gun-ac"><summary>' + h2.group(1) + "</summary>" + ic + "</details></section>"
        g = re.sub(r'<section class="bolum"[^>]*>.*?</section>', katla, g, flags=re.S)
    return g


def cip_numarala(h):
    i, j = h.find("<main"), h.rfind("</main>")
    govde = h[i:j]
    govde = re.sub(r'<code class="k" id="k-[A-Za-z0-9]+-\d+">', '<code class="k">', govde)
    govde = re.sub(r' <code class="k">', ' <code class="k">', govde)
    say = {}
    def r(m):
        k = m.group(1)
        say[k] = say.get(k, 0) + 1
        return '<code class="k" id="k-%s-%d">%s</code>' % (k, say[k], k)
    govde = re.sub(r'<code class="k">([A-Za-z0-9]+)</code>', r, govde)
    return h[:i] + govde + h[j:]


def ld_esitle(h):
    """JSON-LD sayfa adı = sayfanın <title>'ı; yol izinin son adı = başlığın ilk bölümü (DKS §AW, 13 Eki). Sayı başlıktan (günlük/envanter)
    gelir; bas_r'nin sayı eşlemesi data-kaynak öznitelikli bloğu yakalamıyordu → günlüklerin JSON-LD'si bayattı (musteri-bulma "4 koşu" ·
    site "361" · organizasyon "204"). Blok biçimi korunur (ka22_seo._dok)."""
    import json as _json, html as _html, ka22_seo as _S
    t = re.search(r"<title>(.*?)</title>", h, re.S)
    if not t:
        return h
    ad = _html.unescape(t.group(1).strip()); kirinti = ad.split(" · ")[0]
    def bir(m):
        try:
            d = _json.loads(m.group(2))
        except ValueError:
            return m.group(0)
        def gez(x):
            if isinstance(x, list):
                for y in x: gez(y)
            elif isinstance(x, dict):
                if x.get("@type") == "WebPage" and "name" in x: x["name"] = ad
                if x.get("@type") == "ListItem" and x.get("position") == 3 and "name" in x: x["name"] = kirinti
                for v in x.values(): gez(v)
        gez(d)
        return m.group(1) + _S._dok(d, m.group(2)) + m.group(3)
    return re.sub(r'(<script type="application/ld\+json"[^>]*>)(.*?)(</script>)', bir, h, flags=re.S)


def sayfa(rol):
    rel = "robots/%s/log/index.html" % rol
    L = (KOK / rel).read_text(encoding="utf-8")
    F = K22.yol(KOK, rel).read_text(encoding="utf-8")   # KİKS §EI3: eski log arşivde (_arsiv/old/robots)
    S = git_show(rel)
    if S is None:
        raise Dur("%s: anlık görüntü (%s) yok" % (rel, CANLI_SHA))
    la, lb, lc, ld = bolge(L)
    fa, fb, fc, fd = bolge(F)
    sa, sb, _, _ = bolge(S)
    ftr, fen = eski_sozluk(F)
    str_, sen = eski_sozluk(S)
    oz = re.findall(r"/_dil/([0-9a-f]{10})\.js", L)
    if len(set(oz)) != 1:
        raise Dur("%s: tembel sözlük %d" % (rel, len(set(oz))))
    oz = oz[0]
    tr, en = M._oku(oz)

    # 2 · sayı eşlemesi: S log-bas ↔ F log-bas (h1 dahil), satır satır
    s_sat, f_sat = SPAN.findall(S[sa:sb]), SPAN.findall(F[fa:fb])
    if len(s_sat) != len(f_sat):
        raise Dur("%s: log-bas satırı S %d · F %d (üretici yapısı değişti)" % (rel, len(s_sat), len(f_sat)))
    harita = {}
    satir = {}                                    # S anahtarı → (F TR, F EN, S TR, S EN)
    for (sk, stxt), (fk, ftxt) in zip(s_sat, f_sat):
        sayi_esle(str_.get(sk, stxt), ftr.get(fk, ftxt), harita)
        satir[sk] = (ftr.get(fk, ftxt), fen.get(fk, ftxt), str_.get(sk, stxt), sen.get(sk, stxt))
    harita = {k: v for k, v in harita.items() if v is not None}

    # log-bas (canlı): satır L'de S ile aynıysa F'ninki; değilse yalnız sayılar
    bas = L[la:lb]
    def satir_r(m):
        k, t = m.group(1), m.group(2)
        if k not in satir:
            return m.group(0)
        f_tr, _, s_tr, _ = satir[k]
        return '<span data-i18n="%s">%s</span>' % (k, f_tr if t == s_tr else sayi_uygula(t, harita, False))
    bas = SPAN.sub(satir_r, bas)
    for k, (f_tr, f_en, s_tr, s_en) in satir.items():
        if k in tr:
            tr[k] = f_tr if tr[k] == s_tr else sayi_uygula(tr[k], harita, False)
        if k in en:
            en[k] = f_en if en[k] == s_en else sayi_uygula(en[k], harita, False)
    # rozet rengi (B48): F'nin sınıfı
    f_rozet = re.findall(r'class="(rozetli(?: olcum)?)"', F[fa:fb])
    sira = iter(f_rozet)
    bas = re.sub(r'class="rozetli(?: olcum)?"', lambda m: 'class="%s"' % next(sira, m.group(0)[7:-1]), bas)
    # magician eklemeleri (log-bas içinde data-i18n'siz paragraflar): birimli sayılar
    bas = re.sub(r'(<p class="duz m-log-kanit">)(.*?)(</p>)', lambda m: m.group(1) + sayi_uygula(m.group(2), harita, False) + m.group(3), bas, flags=re.S)   # kanıt cümlesi log-bas sayılarını tekrar eder

    # 1 · gün bölümleri
    gun = gun_donustur(F[fb:fc], rol)

    yeni = L[:la] + bas + gun + L[lc:]
    # h1 + head (başlık · açıklama · og/twitter · JSON-LD) + log-not: birimli sayılar
    def bas_r(h):
        h = re.sub(r'(<h1 class="m-n-h1">)(.*?)(</h1>)', lambda m: m.group(1) + sayi_uygula(m.group(2), harita, True) + m.group(3), h, flags=re.S)
        h = re.sub(r"(<title>)(.*?)(</title>)", lambda m: m.group(1) + sayi_uygula(m.group(2), harita, True) + m.group(3), h, flags=re.S)
        h = re.sub(r'(<meta (?:name|property)="(?:description|og:title|og:description|twitter:title|twitter:description)" content=")([^"]*)(")',
                   lambda m: m.group(1) + sayi_uygula(m.group(2), harita, True) + m.group(3), h)
        h = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', lambda m: m.group(1) + sayi_uygula(m.group(2), harita, True) + m.group(3), h, flags=re.S)
        return h
    yeni = bas_r(yeni)
    yeni = ld_esitle(yeni)
    h1k = re.search(r'<h1 class="m-n-h1">.*?data-i18n="([^"]+)"', yeni, re.S)
    if h1k:
        for d in (tr, en):
            if h1k.group(1) in d:
                d[h1k.group(1)] = sayi_uygula(d[h1k.group(1)], harita, True)
    yeni = cip_numarala(yeni)
    import kaynak_kimlik; yeni = kaynak_kimlik.gizle(yeni)[0]   # KİKS §EE2: kaynak kimliği kamu metninden kalkar (tools/kur/kaynak_kimlik.py)

    # 4 · sözlük: lg anahtarları F'den; sayfada geçmeyen anahtar düşer
    for d in (tr, en):
        for k in [k for k in d if k.startswith("lg")]:
            del d[k]
    for k in dict.fromkeys(re.findall(r'data-i18n(?:-[a-z]+)?="lg([^"]+)"', yeni)):   # görünme sırası: özet her koşuda aynı
        if k not in ftr:
            raise Dur("%s: lg%s F sözlüğünde yok" % (rel, k))
        tr["lg" + k], en["lg" + k] = ftr[k], fen.get(k, ftr[k])
    kullan = set(re.findall(r'data-i18n(?:-[a-z]+)?="([^"]+)"', yeni)) | set(re.findall(r'["\'](k\d+)["\']', yeni))
    for d in (tr, en):
        for k in [k for k in d if k not in kullan]:
            del d[k]
    yoz, govde = M._yaz(tr, en)
    yeni = yeni.replace(oz, yoz)   # yol VE betikteki window.__rcDil["<özet>"] araması (ka22_metin ile aynı: bütün geçişler)
    return rel, L, yeni, (oz, yoz, govde), harita


def meta_satir(metin, rol, harita):
    yol = "/robots/%s/log\t" % rol
    return "\n".join(sayi_uygula(x, harita, True) if x.startswith(yol) else x for x in metin.split("\n"))


AY_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
AY_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
BAG = re.compile(r'<a\b[^>]*href="/robots/([a-z-]+)/log"[^>]*>(.*?)</a>', re.S)


def gunluk_olcu(sayfalar, bekleyen=None):
    """{rol: (h1 sayısı ya da None, kalıcı koşu sayısı, son satır (TR, EN) ya da None)} · rozet (TR, EN) · canlı günlük sayfalarından."""
    o, rozet = {}, None
    for rol, h in sayfalar.items():
        h1 = re.sub(r"<[^>]+>", "", re.search(r'<h1 class="m-n-h1">(.*?)</h1>', h, re.S).group(1))
        n = re.search(r"· (\d+) (?:koşu|hüküm)", h1)
        a, b, c, _ = bolge(h)
        t = re.search(r'<time datetime="(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)', h[b:c])
        son = ("%d %s %s" % (int(t.group(3)), AY_TR[int(t.group(2)) - 1], t.group(4)), "%s %d, %s" % (AY_EN[int(t.group(2)) - 1], int(t.group(3)), t.group(4))) if t else None
        o[rol] = (int(n.group(1)) if n else None, len(re.findall(r'<details class="kkosu"', h)), son)
        if rol == "organizasyon":
            r = re.search(r'class="rozetli[^"]*"[^>]*><span data-i18n="([^"]+)">([^<]+)</span>', h)
            if r:
                oz = re.findall(r"/_dil/([0-9a-f]{10})\.js", h)[0]
                if bekleyen and oz in bekleyen:   # bu koşuda yeni basılan (henüz yazılmamış) sözlük
                    t = bekleyen[oz]; tr, en = json.loads(t[t.index("=[") + 1:t.rindex("]") + 1])
                else:
                    tr, en = M._oku(oz)
                rozet = (r.group(2), en.get(r.group(1)))
    return o, rozet


def bag_metni(t, rol, o):
    """günlük bağının metnindeki sayı ve son satır anı (TR + EN) · yalnız bağın gösterdiği günlükten."""
    n, kalici, son = o.get(rol, (None, None, None))
    if n is not None:
        t = re.sub(r"(\((?:tamamı|all of it)\): )\d+( (?:koşu|hüküm|runs?|verdicts?))", lambda m: m.group(1) + str(n) + m.group(2), t)
    if kalici:
        t = re.sub(r"(koşu günlüğü · )\d+( koşu)", lambda m: m.group(1) + str(kalici) + m.group(2), t)
        t = re.sub(r"(run log · )\d+( runs?)", lambda m: m.group(1) + str(kalici) + (" runs" if kalici != 1 else " run"), t)
    if son:
        t = re.sub(r"(günlük · son satırı )\d{1,2} \S+ \d\d:\d\d", lambda m: m.group(1) + son[0], t)
        t = re.sub(r"(log · last entry )[A-Z][a-z]{2} \d{1,2}, \d\d:\d\d", lambda m: m.group(1) + son[1], t)
    return t


ROZET_TR = re.compile(r"\d+ hükümden \d+['’]\S+ geçti(?: \(\d{1,2} \S+ \d\d:\d\d\))?")
ROZET_EN = re.compile(r"\d+ of \d+ verdicts passed(?: \([A-Z][a-z]{2} \d{1,2}, \d\d:\d\d\))?")


def rozet_metni(t, rozet, dil):
    if not rozet or not rozet[0]:
        return t
    tam = rozet[0] if dil == "tr" else rozet[1]
    if not tam:
        return t
    kisa = re.sub(r" \([^)]*\)$", "", tam)
    return (ROZET_TR if dil == "tr" else ROZET_EN).sub(lambda m: tam if "(" in m.group(0) else kisa, t)


def baglar(h, o, rozet):
    """canlı (günlük dışı) sayfa: günlük bağlarının sayısı/anı ve denetçi rozeti · sözlük dahil · (yeni html, eski özet, yeni özet, gövde)"""
    anahtar = {}
    def r(m):
        ic = bag_metni(m.group(2), m.group(1), o)
        for k in re.findall(r'data-i18n="([^"]+)"', m.group(2)):
            anahtar[k] = m.group(1)
        return m.group(0).replace(m.group(2), ic, 1)
    y = BAG.sub(r, h)
    y = re.sub(r"(<[^>]*>)|([^<]+)", lambda m: m.group(1) or rozet_metni(m.group(2), rozet, "tr"), y)
    ozler = re.findall(r"/_dil/([0-9a-f]{10})\.js", y)
    if not ozler:
        return y, None, None, None
    oz = ozler[0]
    tr, en = M._oku(oz)
    tr2 = {k: rozet_metni(bag_metni(v, anahtar[k], o) if k in anahtar else v, rozet, "tr") if isinstance(v, str) else v for k, v in tr.items()}
    en2 = {k: rozet_metni(bag_metni(v, anahtar[k], o) if k in anahtar else v, rozet, "en") if isinstance(v, str) else v for k, v in en.items()}
    if tr2 == tr and en2 == en:
        return y, None, None, None
    yoz, govde = M._yaz(tr2, en2)
    return y.replace(oz, yoz), oz, yoz, govde


def roller():
    return sorted(p.parent.parent.name for p in (KOK / "robots").glob("*/log/index.html") if K22.yol(KOK, "robots/%s/log/index.html" % p.parent.parent.name).is_file())


def main():
    uygula = "--uygula" in sys.argv
    meta0 = META.read_text(encoding="utf-8")
    meta = meta0
    degisen, sozluk, sorun = [], {}, []
    for rol in roller():
        try:
            rel, eski, yeni, (oz, yoz, govde), harita = sayfa(rol)
        except Dur as e:
            sorun.append(str(e)); continue
        meta = meta_satir(meta, rol, harita)
        if yeni != eski:
            degisen.append((rel, yeni, harita))
            if yoz != oz:
                sozluk[yoz] = govde
    # günlük bağları: canlı (günlük dışı) sayfalardaki "(tamamı): N" · "koşu günlüğü · N koşu" · "son satırı" · denetçi rozeti
    son_hal = {rel.split("/")[1]: y for rel, y, _ in degisen}
    for rol in roller():
        son_hal.setdefault(rol, (KOK / ("robots/%s/log/index.html" % rol)).read_text(encoding="utf-8"))
    o, rozet = gunluk_olcu(son_hal, sozluk)
    bag_sayfa = 0
    for p in sorted(KOK.glob("**/*.html")):
        rel = p.relative_to(KOK).as_posix()
        if rel.startswith(("old/", "_arsiv/", "node_modules/", "docs/", "test/", "tools/", "m/app/")) or re.match(r"robots/[^/]+/log/", rel):
            continue
        h = p.read_text(encoding="utf-8")
        if "/robots/" not in h and "hükümden" not in h:
            continue
        y, oz, yoz, govde = baglar(h, o, rozet)
        if y != h:
            degisen.append((rel, y, {})); bag_sayfa += 1
            if yoz:
                sozluk[yoz] = govde
    if uygula and not sorun:
        for yoz, govde in sozluk.items():
            (KOK / "_dil" / ("%s.js" % yoz)).write_text(govde, encoding="utf-8")
        for rel, yeni, _ in degisen:
            (KOK / rel).write_text(yeni, encoding="utf-8")
        if meta != meta0:
            META.write_text(meta, encoding="utf-8")
    print("site_log: günlük %d · %s %d sayfa (günlük bağı %d) · sözlük %d · meta %s · sorun %d" % (
        len(roller()), "yazılan" if uygula else "değişecek", len(degisen), bag_sayfa, len(sozluk), "değişti" if meta != meta0 else "aynı", len(sorun)))
    for rel, _, harita in degisen:
        print("  %s: %s" % (rel, " · ".join("%d→%d" % kv for kv in sorted(harita.items()) if kv[0] != kv[1])[:200]))
    for x in sorun:
        print("  SORUN " + x)
    return 1 if sorun or (degisen and not uygula) else 0


if __name__ == "__main__":
    sys.exit(main())
