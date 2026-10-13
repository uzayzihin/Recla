"""KA22 · DKS §V V3 (12 Eki 2026): main'deki ONAYLI cümleler köke taşınan (magician) sayfalarda birebir korunur. Yeni metin yazılmaz:
cümle ve EN karşılığı tek kaynaktan (tools/kur/teshis_metin.py TESHIS_TR/TESHIS_EN). Her ekleme yeni bir i18n anahtarı (TR + EN) alır;
sayfanın tembel sözlüğü (_dil/<özet>.js, özet = sha1("[TR,EN]")[:10], kur_magician.hizlandir ile aynı) yeniden adlandırılır, sayfadaki
bütün özet geçişleri güncellenir. İdempotent: cümle sayfada zaten varsa o ekleme atlanır.
  python3 tools/kur/ka22_cumle.py --uygula | --denetle"""
import hashlib, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import teshis_metin as T

ODEME_TR = "Recla bugün çevrim içi ödeme almıyor; ödeme e-fatura ve banka havalesiyle yapılır; kart bilgisi alınmaz ve saklanmaz."   # kosullar onaylı cümlesi
ODEME_EN = "Recla doesn't take online payments today; payment is made by e-invoice and bank transfer; card details are neither collected nor stored."   # main yatirimci.html EN k149
# (sayfa, çapa = birebir dizge, çapanın ardına eklenen HTML şablonu, anahtar, TR, EN); {s} = <span data-i18n=anahtar>TR</span>
EKLE = [
    ("index.html", "Bir firma için bir kez; yükümlülük yok.</span>", " {s}", "kka22ts", T.TESHIS_TR, T.TESHIS_EN),   # teşhis kartı (§Y'de kart metni onaylı cümleye döndü; TR varsa atlanır)
    ("yatirimci/index.html", '<p class="gorunen">MONEY IN.</p>', '<p class="gorunen">{s}</p>', "kka22ts", T.TESHIS_TR, T.TESHIS_EN),   # "Recla ne yapıyor" (eski gelir modeli · Teşhis satırı)
    ("yatirimci/index.html", '<span data-i18n="kka22ts">' + T.TESHIS_TR + "</span></p>", '<p class="gorunen">{s}</p>', "kka22od", ODEME_TR, ODEME_EN),   # eski /yatirimci ödeme satırı (k149)
    ("geo/index.html", '<span data-i18n="k74">On beş dakikalık ücretsiz teşhisi al</span></a></div>',   # DKS §AX3 (ka22_teshis)
     '<p class="gorunen" style="margin-top:10px">{s}</p>', "kka22ts", T.TESHIS_TR, T.TESHIS_EN),   # alt çağrının "ücretsiz"ini açıklar
]


def _dil(h):
    m = re.search(r"/_dil/([0-9a-f]{10})\.js", h)
    return m.group(1) if m else None


def _oku_dil(oz):
    t = (KOK / "_dil" / ("%s.js" % oz)).read_text(encoding="utf-8")
    tr, i = json.JSONDecoder().raw_decode(t, t.index("=[") + 2)
    en, _ = json.JSONDecoder().raw_decode(t, t.index(",", i) + 1)
    return tr, en


def _yaz_dil(tr, en):
    veri = "[" + json.dumps(tr, ensure_ascii=False) + "," + json.dumps(en, ensure_ascii=False) + "]"
    oz = hashlib.sha1(veri.encode()).hexdigest()[:10]
    return oz, "(window.__rcDil=window.__rcDil||{})[" + json.dumps(oz) + "]=" + veri + ";\n"


def main():
    uygula = "--uygula" in sys.argv
    sorun, yapilan = [], []
    for rel, capa, sab, anahtar, TR, EN in EKLE:
        p = KOK / rel; h = p.read_text(encoding="utf-8")
        span = '<span data-i18n="%s">%s</span>' % (anahtar, TR)
        if TR in h:
            continue
        if h.count(capa) != 1:
            sorun.append("%s: çapa %d kez (1 olmalı)" % (rel, h.count(capa))); continue
        eski = _dil(h)
        if not eski:
            sorun.append("%s: sözlük dosyası yok" % rel); continue
        tr, en = _oku_dil(eski); tr[anahtar] = TR; en[anahtar] = EN
        yeni, govde = _yaz_dil(tr, en)
        h2 = h.replace(capa, capa + sab.format(s=span), 1).replace(eski, yeni)
        yapilan.append("%s: +1 cümle (%s) · _dil %s → %s" % (rel, anahtar, eski, yeni))
        if uygula:
            (KOK / "_dil" / ("%s.js" % yeni)).write_text(govde, encoding="utf-8"); p.write_text(h2, encoding="utf-8")
    print("ka22_cumle: %d ekleme%s · sorun %d" % (len(yapilan), "" if uygula else " (yazılmadı)", len(sorun)))
    for x in yapilan + sorun: print("  " + x)
    return 1 if sorun else 0


if __name__ == "__main__":
    sys.exit(main())
