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
import hashlib
import hmac
import os
import pathlib
import re
import secrets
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


SOZLUK = re.compile(r"window\.RC_(?:KIMLIK|SOZ) = \{.*?\};", re.S)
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


def yayin_dosyalari(depo=DEPO):
    return sorted(str(p.relative_to(depo)) for p in (depo / "robots").rglob("*.html")) + ["old/robots.html", "kaynak-izi/index.html"]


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
            if yeni != eski:
                p.write_text(yeni, encoding="utf-8")
            top += n0
            print("%-40s %4d → %d · takma ad %d · çapa düşen %d" % (f, n0, len(iz(yeni)) + len(cip_kimlik(yeni)) + len(sozluk_kimlik(yeni)) + len(CAPA_HAM.findall(yeni)), len(ad), dusen))
        print("toplam %d → kalan bakınız --sina" % top)
        sys.exit(0)
    print(__doc__)
