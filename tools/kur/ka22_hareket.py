"""KA22 · DKS §AD (12 Eki 2026): "canlı hareket defteri bölümü yeni /robots + /robots/hareket'e döner". main'in /robots'u canlı hareket
özetini (kur_hareket, id="hareket" data-hk-kip="ozet") ve altında hareket defterini (#156, defter_yerlestir) taşıyordu; magician /robots
main 4b5f27f8 anlık görüntüsünden (#156 öncesi) kurulduğu için ikisi de yoktu. Bu araç hareket özetini taze basımdan (old/robots.html,
kur_hareket) canlı /robots'a taşır: öne çıkan bölümün (m-n-one-bolum) ardına, magician bölüm sarmalıyla. Metin üreticinin (yeni metin 0);
anahtarlar "hk" önekli (çerçeveyle çakışma 0), tembel sözlüğe TR+EN; sayfadaki canlı hareket betiği ([data-hk]) bölümü kendisi doldurur.
Defter bölümü aynı koşuda sarmalın içine (defter_yerlestir.yerlestir, çapa id="hareket" data-hk-kip="ozet"); çipler FAZ 0 çapalı
(site_log.cip_numarala). Sıra: ka22_hareket → defter_yerlestir → ka22_iz; idempotent (sarmal varsa yerine yenisi).
  python3 tools/kur/ka22_hareket.py --uygula | --denetle"""
import json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
from ka22_cumle import _dil, _oku_dil, _yaz_dil   # noqa: E402

CANLI = KOK / "robots/index.html"
import ka22_yol as K22   # noqa: E402
KAYNAK = K22.yol(KOK, "robots.html")   # EK 14: _arsiv/old/robots.html
SAR_BAS, SAR_SON = '<section class="m-n-bolum m-hk-bolum" id="canli-hareket">', "</section><!--/m-hk-bolum-->"
ONEK = "hk"


def oge_sonu(s, i, ad="section"):
    """s[i]'deki <ad ...> öğesinin kapanışından sonraki konum (derinlik sayılır)."""
    ac, kapa = re.compile(r"<%s\b" % ad), re.compile(r"</%s>" % ad)
    j, d = s.index(">", i) + 1, 1
    while d:
        a, k = ac.search(s, j), kapa.search(s, j)
        if a and a.start() < k.start():
            d, j = d + 1, a.end()
        else:
            d, j = d - 1, k.end()
    return j


def hareket_bolumu():
    s = KAYNAK.read_text(encoding="utf-8")
    i = s.find('id="hareket" data-hk data-hk-kip="ozet"')
    if i < 0:
        raise SystemExit("%s: hareket özeti yok. YAZILMADI" % KAYNAK.relative_to(KOK))
    a = s.rfind("<section", 0, i)
    b = oge_sonu(s, a)
    i0 = s.index("var TR=") + len("var TR=")
    dec = json.JSONDecoder()
    tr, j = dec.raw_decode(s, i0)
    en, _ = dec.raw_decode(s, s.index("EN=", j) + 3)
    return s[a:b], tr, en


def bas(h):
    blok, ftr, fen = hareket_bolumu()
    blok = re.sub(r'(data-i18n(?:-[a-z]+)?=")([^"]+)"', lambda m: m.group(1) + ONEK + m.group(2) + '"', blok)
    sar = SAR_BAS + '<div class="m-haber-kap">' + blok + "</div>" + SAR_SON
    yer = -1
    if SAR_BAS in h:                                   # yeniden basım: sarmal (ve içine yerleşmiş defter) yerine yenisi
        i = h.index(SAR_BAS)
        h = h[:i] + h[h.index(SAR_SON, i) + len(SAR_SON):]
        yer = i
    k = h.find('<section class="m-n-bolum m-n-one-bolum">')
    if k >= 0:
        son = oge_sonu(h, k)
    elif yer >= 0:                                     # 24 Eki vitrin (/robots = .rv): öne çıkan bölüm yok, sarmal olduğu yerde (vitrinin altı) yenilenir
        son = yer
    else:
        raise SystemExit("robots/index.html: öne çıkan bölüm yok. YAZILMADI")
    h = h[:son] + sar + h[son:]
    oz = _dil(h)
    tr, en = _oku_dil(oz)
    for d in (tr, en):
        for x in [x for x in d if x.startswith(ONEK) and x[len(ONEK):].startswith("k")]:
            del d[x]
    for x in dict.fromkeys(re.findall(r'data-i18n(?:-[a-z]+)?="%s([^"]+)"' % ONEK, h)):
        tr[ONEK + x], en[ONEK + x] = ftr[x], fen.get(x, ftr[x])
    yoz, govde = _yaz_dil(tr, en)
    import site_log, defter_yerlestir   # defter sarmalın içine (aynı çapa) · FAZ 0 Kaynak İzi çapası belge sırasıyla
    return site_log.cip_numarala(defter_yerlestir.yerlestir(h.replace(oz, yoz), "ozet")), yoz, govde


def main():
    uygula = "--uygula" in sys.argv
    h0 = CANLI.read_text(encoding="utf-8")
    h, yoz, govde = bas(h0)
    degisti = h != h0
    if uygula and degisti:
        (KOK / "_dil" / ("%s.js" % yoz)).write_text(govde, encoding="utf-8")
        CANLI.write_text(h, encoding="utf-8")
    print("ka22_hareket: /robots canlı hareket özeti %s" % (("yazıldı" if uygula else "değişecek") if degisti else "aynı"))
    return 1 if degisti and not uygula else 0


if __name__ == "__main__":
    sys.exit(main())
