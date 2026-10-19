#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kaynak kimliği gizleme · KİKS §EE2: ders kaynak kimlikleri (8 harflik kısa · 26 harflik uzun) kamu metninden kalkar.

NEDEN: /robots 30 sayfada görünür kimlik vardı (sistemler 443 + 86 uzun · kadro 112 · log sayfaları 15'er …; /app süzgeci ölçümü). İş
ortağı Recla'nın çekirdeğinin içini göremez; kaynak izi modül parçasıdır (READER-CORE · §DN1). Kimlik yalnız iç kayıtta kalır.

NE YAPAR (gizle): sayfada görünür konumdaki her kimliğe sayfa içi takma ad verir (kz1, kz2 …; kimlik desenine uymaz) ve
  · Kaynak İzi çipi  <code class="k" id="k-KİMLİK-1">KİMLİK</code> → <code class="k" id="k-kz1-1" data-k="kz1">Kaynak İzi</code>
    (çip kalır; balon ve kaynak sözü takma adla aynı sözlükten açılır)
  · sözlükler (window.RC_KIMLIK · window.RC_SOZ) anahtarı takma ada döner; "Kaynak İzi · KİMLİK" değeri "Kaynak İzi" olur
  · çip betiği kimliği metinden değil önce data-k'dan okur (tek satır)
  · düz metindeki kalan kimlik ("(z6R1RS6r)", " · KİMLİK") düşer; yeni metin 0
  Görünür olmayan yerler (stil · JSON-LD · yorum · sınıf · bağ adresi) ve kod adları (değişken · nesne alanı · karşılaştırma) dokunulmaz;
  tanım test/robots-kaynak-kimligi.test.mjs ve /app kabuk süzgeciyle aynı (tools/kur/gizlilik.py KIMLIK + 26 harflik).

  python3 tools/kur/kaynak_kimlik.py --sina              kırmızı örnekler + yayın dosyalarında kalan sayısı (yazma 0)
  python3 tools/kur/kaynak_kimlik.py --uygula [dosya…]   yayın dosyalarına uygular (varsayılan: robots/**.html + old/robots.html + /kaynak-izi)
  Tuz kasada (KİKS §EI2): kasa.sh kaynak-izi-tuz -- python3 tools/kur/kaynak_kimlik.py --uygula  (ya da kasa dosyasından kendisi okur)
"""
import collections
import hashlib
import html
import hmac
import json
import os
import pathlib
import re
import secrets
import subprocess
import sys

BURASI = pathlib.Path(__file__).resolve().parent
DEPO = BURASI.parent.parent
sys.path.insert(0, str(BURASI))
import gizlilik as G   # noqa: E402  kimlik tanımı tek yerde (8 harf biçimi + rakamsız gerçek kimlik listesi)

KIMLIK = re.compile(G._SINIR_ON + r"(?:(?=[A-Za-z0-9]{8}(?![\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{8}"
                    + "".join("|" + x for x in G._rakamsiz_kimlik()) + r"|[0-9A-Z]{26})" + G._SINIR_SON)
GIZLI = [r"<style[^>]*>[\s\S]*?</style>", r'<script type="application/ld\+json"[^>]*>[\s\S]*?</script>', r"/\*[\s\S]*?\*/", r"<!--[\s\S]*?-->",
         r'<meta name="keywords"[^>]*>', r'class(?:Name)?="[^"]*"', r'(?:src|href|srcset|srcSet)="[^"]*"', r'fetch\("[^"]*"', r">KPnYjr42</text>"]
GIZLI_RE = [re.compile(x) for x in GIZLI]
KOD_ONCE = re.compile(r"(?:const|let|var|function|class)\s+$|\.$|[!=]==?\s*['\"`]$|animation(?:-name)?:\s*$")
KOD_SONRA = re.compile(r"^\s*(?:\(|=(?!=)|\.|:)")
CIP_OKU_ESKI = 'var id=(el.textContent||"").trim();'
CIP_OKU_YENI = 'var id=(el.getAttribute("data-k")||el.textContent||"").trim();'
ETIKET = "Kaynak İzi"


def _maske(h):
    m = bytearray(len(h))
    for rx in GIZLI_RE:
        for x in rx.finditer(h):
            m[x.start():x.end()] = b"\x01" * (x.end() - x.start())
    return m


def _kod(h, a, b):
    return bool(KOD_ONCE.search(h[max(0, a - 16):a]) or KOD_SONRA.search(h[b:b + 3]))


def iz(h):
    """Görünür konumdaki kimlikler: [(başlangıç, bitiş, kimlik)] (test/robots-kaynak-kimligi.test.mjs kimlikIz ile aynı ölçü)."""
    m = _maske(h)
    return [(x.start(), x.end(), x.group(0)) for x in KIMLIK.finditer(h) if not m[x.start()] and not _kod(h, x.start(), x.end())]


CAPA_HAM = re.compile(r'href="[^"#]*#k-(?!kz[0-9a-f]{8}-)[A-Za-z0-9]{4,40}-\d+"')
CIP = re.compile(r'<code class="k"((?:\s+id="k-[^"]*")?)>\s*([A-Za-z0-9]{4,40})\s*</code>')   # Kaynak İzi çipi; metni kimliktir


SOZLUK = re.compile(r"window\.RC_(?:KIMLIK|SOZ)\s*=\s*\{.*?\};", re.S)
SOZLUK_ANAHTAR = re.compile(r'"((?!kz[0-9a-f]{8}")(?!CS")[A-Za-z0-9]{4,40})"\s*:')


def sozluk_kimlik(h):
    """RC_KIMLIK · RC_SOZ anahtarları (CS ve takma ad dışında): çipi olmasa da kaynak kimliğidir (old/robots.html V0COES6K · M71SLJTB)."""
    return [k for s in SOZLUK.findall(h) for k in SOZLUK_ANAHTAR.findall(s)]


def cip_kimlik(h):
    """Çipteki kimlikler, desene uymasa da (RPM72U4M · ev343gwu · uzun kimliğin kısaltması 01M080C5): çip tanımı gereği kaynak kimliğidir."""
    return [x.group(2) for x in CIP.finditer(h)]


class TuzYok(SystemExit):
    pass


TUZ_AD = "kaynak-izi-tuz"   # kasadaki dosyanın ADI (değer değil); kasa.sh eşlemesi: kaynak-izi-tuz → RECLA_KAYNAK_IZI_TUZ
_TUZ = None


def tuz():
    """KİKS §EI2: tuz sır kasasında; çalışma anında okunur (önce kasa.sh'in verdiği ortam değişkeni, yoksa kasa dosyası). Depoda,
    kodda, üretim sabitinde yok. Yoksa DURUR: tuzsuz takma ad aynı sitedeki dizgelerden geri çözülüyordu (denetçi #206: 78/152)."""
    global _TUZ
    if _TUZ is None:
        t = os.environ.get("RECLA_KAYNAK_IZI_TUZ", "").strip()
        if not t:
            p = pathlib.Path(os.environ.get("RECLA_KASA", pathlib.Path.home() / "Documents/Recla/Recla")) / TUZ_AD
            t = p.read_text(encoding="utf-8").strip() if p.is_file() else ""
        if len(t) < 32:
            raise TuzYok("kaynak_kimlik: kasada '%s' yok (kasa.sh --var %s). Takma ad tuzsuz üretilmez. YAZILMADI" % (TUZ_AD, TUZ_AD))
        _TUZ = t.encode()
    return _TUZ


def takma(k):
    """Kararlı, tuzlu, tek yönlü takma ad: kz + HMAC-SHA256(tuz, kimlik)'in 8 onaltılığı. Aynı kimlik her sayfada ve her koşuda aynı ad
    (bölüm yerleştiren üreticinin ham çipi sayfanın çevrilmiş sözlüğüyle, /robots çipi /kaynak-izi çapasıyla bağlanır); tuz bilinmeden
    sitedeki hiçbir dizgeden geri çözülmez. Küçük harf + rakam → kimlik desenine uymaz."""
    return "kz" + hmac.new(tuz(), k.encode(), hashlib.sha256).hexdigest()[:8]


def capa_bag(h):
    """href="…#k-HAM-n" → "…#k-takma-n" (yalnız çip çapası biçimi; "#k-CS-Sales-L11-1" gibi iç kısaltma biçime uymaz, kalır)."""
    return re.sub(r'(href="[^"#]*#k-)((?!kz[0-9a-f]{8}-)[A-Za-z0-9]{4,40})(-\d+")', lambda y: y.group(1) + takma(y.group(2)) + y.group(3), h)


def gizle(h):
    """Döner: (yeni metin, {kimlik: takma ad}). Kimlik yoksa metin aynen döner."""
    bulunan = [k for _, _, k in iz(h)] + cip_kimlik(h) + sozluk_kimlik(h)
    if not bulunan:
        return (capa_bag(h) if CAPA_HAM.search(h) else h), {}
    ad = {k: takma(k) for k in bulunan}
    alt = "|".join(re.escape(k) for k in sorted(ad, key=len, reverse=True))
    # 1) çip: metin "Kaynak İzi", takma ad data-k'da; id içindeki kimlik de takma ada
    def cip(x):
        k = x.group(2)
        oz = re.sub(r'(id="k-)(' + alt + r')(-\d+")', lambda y: y.group(1) + ad[y.group(2)] + y.group(3), x.group(1))
        return '<code class="k"%s data-k="%s">%s</code>' % (oz, ad[k], ETIKET)
    h = CIP.sub(cip, h)
    # 2) sözlük değeri "Kaynak İzi · KİMLİK" → "Kaynak İzi"; sözlük anahtarı "KİMLİK": → takma ad
    h = re.sub(r'"' + re.escape(ETIKET) + r' · (?:' + alt + r')"', '"%s"' % ETIKET, h)
    h = re.sub(r'"(' + alt + r')"(\s*:)', lambda y: '"%s"%s' % (ad[y.group(1)], y.group(2)), h)
    # 2b) çapa: /kaynak-izi'deki id="KİMLİK" ve sayfa içi href="…#KİMLİK" takma ada (balondaki "Kaynak İzi sayfası →" bağı aynı adla çapaya varır)
    h = re.sub(r'(\sid=")(' + alt + r')(")', lambda y: y.group(1) + ad[y.group(2)] + y.group(3), h)
    h = re.sub(r'(href="[^"#]*#)(' + alt + r')(")', lambda y: y.group(1) + ad[y.group(2)] + y.group(3), h)
    # 2c) çip çapası bağı: href="…#k-HAM-n" (başka sayfanın çipine giden bağ; /kaynak-izi geri bağları) → #k-takma-n. Hedef sayfa da
    #     aynı araçtan geçtiği için çip id'si aynı takma adı taşır; ham kimlik hiçbir öznitelikte kalmaz (denetçi #206 r2: 665/665)
    h = capa_bag(h)
    # 3) çip betiği takma adı data-k'dan okur
    if ' data-k="kz' in h:
        h = h.replace(CIP_OKU_ESKI, CIP_OKU_YENI)
    # 4) kalan görünür kimlik düz metinden düşer: "(KİMLİK)" parantezle, " · KİMLİK" ayraçla, öteki yalnız kendisi
    for a, b, k in sorted(iz(h), reverse=True):
        on, son = h[max(0, a - 4):a], h[b:b + 1]
        if on.endswith("(") and son == ")":
            a2 = a - 1 - (1 if h[a - 2:a - 1] == " " else 0)
            h = h[:a2] + h[b + 1:]
        elif on.endswith(" · "):
            h = h[:a - 3] + h[b:]
        else:
            h = h[:a] + h[b:]
    return h, ad


def hedef_dosya(depo, adres):
    yol = adres.split("#")[0].strip("/")
    for p in ((depo / yol / "index.html") if yol else depo / "index.html", depo / (yol + ".html"), depo / yol):
        if yol is not None and p.is_file():
            return p
    return None


def capa_dogrula(h, depo=DEPO):
    """Takma adlı çapa bağı hedefte bir id'ye düşmüyorsa (hedef sayfa henüz çevrilmedi: kimliği orada ham duruyor) çapa düşer, bağ sayfaya
    gider: kırık çapa 0, ham kimlik 0 (denetçi #206 r2: /kaynak-izi → kamu sayfaları). Döner: (yeni, düşen sayısı)."""
    onbellek, n = {}, 0
    def bir(m):
        nonlocal n
        adres, cap = m.group(1), m.group(2)
        if not adres.startswith("/"):
            return m.group(0)
        if adres not in onbellek:
            p = hedef_dosya(depo, adres)
            onbellek[adres] = p.read_text(encoding="utf-8") if p else None
        t = onbellek[adres]
        if t is None or ('id="%s"' % cap) in t:
            return m.group(0)
        n += 1
        return 'href="%s"' % adres
    return re.sub(r'href="([^"#]*)#(k-kz[0-9a-f]{8}-\d+)"', bir, h), n


YER_LI = re.compile(r'<li><a href="([^"]+)">(.*?)</a>(?:\s*<span class="r-iz-sayi">×(\d+)</span>)?</li>')
KAYIT_BOLUM = re.compile(r'(<section class="r-iz-kayit" id="([^"]+)">)(.*?)(</section>)', re.S)


def _ham_sayim(depo, adres, onbellek):
    """Hedef sayfadaki ham kimlikler ve geçiş sayısı (görünür + çip + sözlük); takma ada çevrilmiş sayfada boş."""
    if adres not in onbellek:
        p = hedef_dosya(depo, adres)
        h = p.read_text(encoding="utf-8") if p else ""
        c = collections.Counter([k for _, _, k in iz(h)] + cip_kimlik(h))
        onbellek[adres] = c
    return onbellek[adres]


def kesisim_coz(h, depo=DEPO):
    """Denetçi #206 r3 yöntemi (kırmızı ölçer): /kaynak-izi bölümünün bağlandığı HAM kimlikli sayfaların kimlik kümeleri, bağın ×N
    sayısından az geçenler atılarak kesişir; tek aday kalan bölüm çözülmüş sayılır, çözülen kimlik ötekilerden soyulur. Döner:
    {bölüm id: çözülen ham kimlik}. Onarımdan sonra beklenen: {} (ham sayfaya bağ ve ×N yok)."""
    onb, kume = {}, {}
    for m in KAYIT_BOLUM.finditer(h):
        ad = None
        for adres, _, n in YER_LI.findall(m.group(3)):
            c = _ham_sayim(depo, adres.split("#")[0], onb)
            if not c:
                continue
            s = {k for k, v in c.items() if v >= int(n or 1)}
            ad = s if ad is None else ad & s
        if ad is not None:
            kume[m.group(2)] = ad
    cozulen, degisti = {}, True
    while degisti:
        degisti = False
        bilinen = set(cozulen.values())
        for b, s in kume.items():
            if b in cozulen:
                continue
            kalan = s - bilinen
            if len(kalan) == 1:
                cozulen[b] = next(iter(kalan))
                degisti = True
    return cozulen


def yer_sus(h, depo=DEPO):
    """KİKS §EE2 (denetçi #206 r3 onarımı): /kaynak-izi bölümünden HAM kimlik taşıyan sayfalara giden bağ ve ×N kalkar; yalnız takma
    ada çevrilmiş sayfalara bağ + sayı kalır. Kalanların kullanımı tek toplam sayıdır (sayfa adı ve bağ yok). Döner: (yeni, kalkan bağ)."""
    onb, n_top = {}, 0
    def bolum(m):
        nonlocal n_top
        g, top = m.group(3), 0
        def li(x):
            nonlocal top, n_top
            if not _ham_sayim(depo, x.group(1).split("#")[0], onb):
                return x.group(0)
            top += int(x.group(3) or 1)
            n_top += 1
            return ""
        g = YER_LI.sub(li, g)
        var = re.search(r'<li data-iz-diger>[^<]*×(\d+)</li>', g)       # yeniden koşu: önceki toplam korunur, üstüne eklenir
        if var:
            top += int(var.group(1))
            g = g.replace(var.group(0), "")
        if top:
            ek = '<li data-iz-diger>%s ×%d</li>' % (OTEKI, top)
            g = g.replace("</ul>", ek + "</ul>", 1) if 'class="r-iz-yer"' in g else g + '<ul class="r-iz-yer">%s</ul>' % ek
        g = re.sub(r'<ul class="r-iz-yer"></ul>', "", g)
        return m.group(1) + g + m.group(4)
    return KAYIT_BOLUM.sub(bolum, h), n_top


OTEKI = "Öteki sayfalarda"
BLOK_AC = re.compile(r"<(?:p|li|td|dd|dt|h[1-6]|figcaption|summary|blockquote)\b[^>]*>")
CIP_HER = re.compile(r'<code class="k"[^>]*>([^<]*)</code>')


def _baglam(h, a):
    """Çipin (a: çip öğesinin başı) durduğu bloğun metni: blok açılışından çipe kadar, çipler çıkarılmış, boşluk katlanmış."""
    bas = max([x.end() for x in BLOK_AC.finditer(h, max(0, a - 3000), a)] or [max(0, a - 400)])
    t = CIP_HER.sub(" ", h[bas:a])
    t = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"^[^<>]*>", "", t)))
    return re.sub(r"\s+", " ", t).strip(" ·—–-:(")


def _yayin_html(depo):
    dis = ("tools/", "test/", "docs/", "outputs/", "infra/", "n8n/", "n8n-workflows/", "supabase/", "wa-worker/", "geo/system-builder/",
           "palet/", "pb/", "_arsiv/", ".github/", "node_modules/", "_yayin/")
    fs = subprocess.run(["git", "ls-files", "*.html"], cwd=depo, capture_output=True, text=True).stdout.split()
    return [f for f in fs if not f.startswith(dis) and (depo / f).is_file()]


def yayin_sayfalari(depo=DEPO):
    """Yayına giden HTML'ler (KİKS §EM): gizlenmeyen kaynaklar + _yayin kopyaları; çıktı süzgeci yoksa depodaki kamu HTML'leri."""
    try:
        import kamu_suzgec as KS   # noqa: E402
        return KS.yayin_kumesi(depo)
    except ImportError:
        return [(f, (depo / f).read_text(encoding="utf-8")) for f in _yayin_html(depo)]


def _pencere(b, n):
    w = b.split()
    return " ".join(w[-n:]) if len(w) >= n else None


def baglam_coz(depo=DEPO, sayfalar=None, pencere=None):
    """Denetçi #206 r5-r6 yöntemi (kırmızı ölçer): takma adlı çipin durduğu cümle (ya da çipe komşu son `pencere` kelime), yayındaki bir
    sayfada ham çipin durduğu cümleyle birebir aynı ve tek ham kimliğe gidiyorsa takma ad çözülür. Döner: {(sayfa, takma): ham}.
    sayfalar: [(yol, metin)] (varsayılan yayın kümesi: gizlenen ham kaynaklar dışarıda, _yayin kopyaları içeride)."""
    sayfalar = yayin_sayfalari(depo) if sayfalar is None else sayfalar
    ham_bag, takma_bag = collections.defaultdict(set), []
    for f, h in sayfalar:
        for m in CIP_HER.finditer(h):
            dk = re.search(r'data-k="([^"]+)"', m.group(0))
            b = _baglam(h, m.start())
            if pencere:
                b = _pencere(b, pencere)
            if not b or len(b) < 12:
                continue
            if dk and re.fullmatch(r"kz[0-9a-f]{8}", dk.group(1)):
                takma_bag.append((f, dk.group(1), b))
            elif re.fullmatch(r"[A-Za-z0-9]{4,40}", m.group(1).strip()):
                ham_bag[b].add(m.group(1).strip())
    return {(f, t): next(iter(ham_bag[b])) for f, t, b in takma_bag if len(ham_bag.get(b, ())) == 1}


def baglam_sus(depo=DEPO):
    """Onarım (çıktı süzgecinden önceki tek yol): çipli cümlesi yayındaki ham kimlikli bir sayfada birebir duran takma adlı çip kalkar.
    §EM ile ham kaynaklar yayından çıktığından yayın kümesinde çözüm 0'dır ve bu adım bir şey kaldırmaz. Döner: kalkan çip sayısı."""
    say = yayin_sayfalari(depo)
    ham_b = {}
    for f, h in say:
        for m in CIP_HER.finditer(h):
            if 'data-k="kz' not in m.group(0) and re.fullmatch(r"[A-Za-z0-9]{4,40}", m.group(1).strip()):
                ham_b.setdefault(_baglam(h, m.start()), set()).add(m.group(1).strip())
    ham_b = {b for b, k in ham_b.items() if len(k) == 1 and len(b) >= 12}
    sayfa = collections.defaultdict(set)
    for f, t in baglam_coz(depo, say):
        if not f.startswith("_yayin/"):
            sayfa[f].add(t)
    n = 0
    for f, ts in sayfa.items():
        p = depo / f
        h = p.read_text(encoding="utf-8")
        parca, i = [], 0
        for m in CIP_HER.finditer(h):
            dk = re.search(r'data-k="([^"]+)"', m.group(0))
            if dk and dk.group(1) in ts and _baglam(h, m.start()) in ham_b:
                parca.append(h[i:m.start()].rstrip(" "))
                i = m.end()
                n += 1
        parca.append(h[i:])
        p.write_text("".join(parca), encoding="utf-8")
    return n


CS_BOLUM = re.compile(r'<section class="r-iz-kayit" id="(CS[^"]*)"><h2><code class="k" data-k="([^"]+)">')


def cs_gizle(h):
    """/kaynak-izi "CS …" kayıtları: kaynak adı öznitelikte de kalmaz (denetçi #206 r5). Bölüm id'si ve çipin data-k'sı takma ada, sayfa
    sözlüklerinde (RC_KIMLIK · RC_SOZ) aynı anahtar takma ada; bu kayıtların başka sayfadaki ham çipe giden çapası düşer (bağ sayfaya)."""
    adlar = {m.group(2) for m in CS_BOLUM.finditer(h)}
    if not adlar:
        return h, 0
    h = CS_BOLUM.sub(lambda m: '<section class="r-iz-kayit" id="%s"><h2><code class="k" data-k="%s">' % (takma(m.group(2)), takma(m.group(2))), h)
    for rx in (r"window\.RC_KIMLIK\s*=\s*(\{.*?\});", r"window\.RC_SOZ\s*=\s*(\{.*?\});"):
        m = re.search(rx, h, re.S)
        if m:
            d = json.loads(m.group(1))
            d = {(takma(k) if k in adlar else k): v for k, v in d.items()}
            h = h[:m.start(1)] + json.dumps(d, ensure_ascii=False) + h[m.end(1):]
    h = re.sub(r'(href="[^"#]*)#k-CS-[^"]*"', r'\1"', h)
    return h, len(adlar)


def yayin_dosyalari(depo=DEPO):
    return sorted(str(p.relative_to(depo)) for p in (depo / "robots").rglob("*.html")) + ["_arsiv/old/robots.html", "kaynak-izi/index.html"]


KIRMIZI = [
    ('<p>Kural <span class="kaynak"><code class="k" id="k-XWobK9US-1">XWobK9US</code></span></p>', "çip"),
    ('<p>Örnek site (z6R1RS6r) → skill</p>', "parantezli atıf"),
    ('<p>Kaynak <code>iycsZcQC</code> der</p>', "düz kod öğesi"),
    ('<script>window.RC_KIMLIK = {"gw3Zs3Zn": "Kaynak İzi · gw3Zs3Zn"};</script>', "sözlük"),
    ('<p>01M3Q6YPVGABCDEFGHJKMNPQRS</p>', "26 harflik"),
]
KIRMIZI_SOZLUK = '<script>window.RC_SOZ = {"CS": "x", "V0COES6K": "Master Sales"};</script>'
KIRMIZI_CIP = ['<code class="k">RPM72U4M</code>', '<code class="k" id="k-01M080C5-1">01M080C5</code>', '<code class="k">ev343gwu</code>']
YESIL = ['<p>WhatsApp · LinkedIn · Strategic · YouTube</p>', "<script>const b64uBayt = 1; x.v2rNabiz(); f = {gw3Zs3Zn: 1}; if (n === 'v2rNabiz') g()</script>"]


def sina():
    """Kırmızı örnekler sınama tuzuyla koşar (her koşuda yeni rastgele; yayına giden takma adla ilgisi yok): kasa olmayan makinede de
    (CI) sınama aynı sonucu verir; gerçek tuz yalnız --uygula ve üreticilerde okunur."""
    global _TUZ
    gercek, _TUZ = _TUZ, secrets.token_hex(32).encode()
    try:
        return _sina()
    finally:
        _TUZ = gercek


def _sina():
    hata = []
    for h, ad in KIRMIZI:
        if not iz(h):
            hata.append("kırmızı yakalanmadı: " + ad)
        y, _ = gizle(h)
        if iz(y):
            hata.append("gizle sonrası kaldı: %s → %s" % (ad, y))
    y, a = gizle(KIRMIZI[0][0] + '<script>' + CIP_OKU_ESKI + '</script>' + KIRMIZI[3][0])
    t = takma("XWobK9US")
    if '<code class="k" id="k-%s-1" data-k="%s">Kaynak İzi</code>' % (t, t) not in y or CIP_OKU_YENI not in y or '"%s"' % takma("gw3Zs3Zn") not in y:
        hata.append("çip/betik/sözlük dönüşümü beklenen değil: " + y)
    if gizle('<p>Örnek site (z6R1RS6r) → skill</p>')[0] != "<p>Örnek site → skill</p>":
        hata.append("parantezli atıf düşmedi")
    for h in KIRMIZI_CIP:
        if not cip_kimlik(h):
            hata.append("çip kimliği yakalanmadı: " + h)
        y, _ = gizle(h)
        if cip_kimlik(y) or ">%s<" % ETIKET not in y:
            hata.append("çip dönüşmedi: " + y)
    y, _ = gizle(KIRMIZI_SOZLUK)
    if sozluk_kimlik(y) or '"CS": "x"' not in y:
        hata.append("sözlük anahtarı dönüşmedi: " + y)
    for h in YESIL:
        if iz(h) or gizle(h)[0] != h:
            hata.append("yanlış alarm: " + h)
    return hata


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina()
        kalan = {f: (lambda t: len(iz(t)) + len(cip_kimlik(t)) + len(sozluk_kimlik(t)) + len(CAPA_HAM.findall(t)))((DEPO / f).read_text(encoding="utf-8")) for f in yayin_dosyalari()}
        kalan = {f: n for f, n in kalan.items() if n}
        print("kaynak_kimlik --sina: %s · kırmızı %d · yayında kalan %d sayfa %d kimlik" % (
            "GEÇTİ" if not h else "KALDI %s" % h, len(KIRMIZI), len(kalan), sum(kalan.values())), file=sys.stderr)
        sys.exit(1 if h else 0)
    if "--uygula" in sys.argv:
        dosyalar = [x for x in sys.argv[1:] if not x.startswith("--")] or yayin_dosyalari()
        top = 0
        for f in dosyalar:
            p = DEPO / f
            eski = p.read_text(encoding="utf-8")
            n0 = len(iz(eski)) + len(cip_kimlik(eski)) + len(sozluk_kimlik(eski)) + len(CAPA_HAM.findall(eski))
            yeni, ad = gizle(eski)
            yeni, dusen = capa_dogrula(yeni)
            if f == "kaynak-izi/index.html":
                yeni, _cs = cs_gizle(yeni)
                yeni, sus = yer_sus(yeni)
                print("kaynak-izi: ham kimlikli sayfaya bağ + ×N kalktı %d · kesişim çözümü %d" % (sus, len(kesisim_coz(yeni))))
            if yeni != eski:
                p.write_text(yeni, encoding="utf-8")
            top += n0
            print("%-40s %4d → %d · takma ad %d · çapa düşen %d" % (f, n0, len(iz(yeni)) + len(cip_kimlik(yeni)) + len(sozluk_kimlik(yeni)) + len(CAPA_HAM.findall(yeni)), len(ad), dusen))
        print("toplam %d → kalan bakınız --sina" % top)
        print("bağlam eşleşmesi: takma adlı çip kalktı %d · kalan çözüm %d" % (baglam_sus(), len(baglam_coz())))
        sys.exit(0)
    print(__doc__)
