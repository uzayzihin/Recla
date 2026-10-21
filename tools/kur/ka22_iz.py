"""KA22 · Kaynak İzi açıklama cümlesi (ipucu kapısı 4. kural; DKS §V V3 · §AD: main'in onaylı cümlesi birebir). Çipli ve baloncuk
betikli canlı sayfa açıklama cümlesini iki dilde taşır. Cümle tek kaynaktan: tools/kur/ipucu.py IZ_NASIL_TR / IZ_NASIL_EN; paragrafın baş
cümlesi main'in p.aciklama (c9) cümlesi. Yeni metin 0. Üç durum (ölçüm 12 Eki: 16 sayfa):
  A · cümle hiç yok → main'deki biçimiyle <p class="aciklama"> sayfanın </main>'inden önce (cevap sayfalarındaki yerleşim)
  B · TR cümle görünür ama sözlük anahtarsız (dil düğmesi EN'ye çeviremez) → TR cümle yeni anahtarla sarılır, EN sözlüğe
  C · EN sayfanın sözlüğünde açıklama anahtarının TR değeri yok → TR değer sözlüğe
Sözlük özeti yeniden hesaplanır (ka22_cumle._yaz_dil), sayfadaki bütün özet geçişleri değişir. İdempotent.
  python3 tools/kur/ka22_iz.py --uygula | --denetle"""
import pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import ipucu as I                       # noqa: E402
from ka22_cumle import _dil, _oku_dil, _yaz_dil   # noqa: E402

BAS_TR = "Cümlelerin yanındaki küçük kod o cümlenin kaynak izi: dayandığı yazılı talimatın kimliği. "   # main p.aciklama c9 baş cümlesi
BAS_EN = "The small code beside a sentence is its Source Trail: the ID of the written rule behind it. "
TAM_TR, TAM_EN = BAS_TR + I.IZ_NASIL_TR, BAS_EN + I.IZ_NASIL_EN
ANAHTAR = "kka22iz"


def onar(rel, h):
    """(yeni sayfa, yeni sözlük gövdesi ya da None, durum) · durum None = dokunulmadı"""
    k = KOK.resolve()
    if not any("açıklama cümlesi yok" in x for x in I.sorunlar(h, ek_css=I.bagli_css(h, k), sozluk=I.bagli_sozluk(h, k), diller=I.sozluk_dilleri(h, k))):
        return h, None, None
    oz = _dil(h)
    if not oz:
        return h, None, "sözlük yok"
    tr, en = _oku_dil(oz)
    c = I.coz(h)
    en_sayfa = re.search(r'<html lang="en"', h) is not None
    if en_sayfa:
        m = re.search(r'<p class="aciklama"><span data-i18n="([^"]+)">' + re.escape(BAS_EN[:30]), h)
        if not m:
            return h, None, "EN sayfa: açıklama paragrafı yok"
        tr[m.group(1)] = TAM_TR
        durum = "C"
    elif I.IZ_NASIL_TR in c:
        i = h.find(I.IZ_NASIL_TR)
        if i < 0:
            return h, None, "TR cümle varlıklı/bölünmüş yazılmış"
        acik = h.rfind("<span data-i18n=", h.rfind("<p", 0, i), i)
        if acik >= 0 and h.find("</span>", acik, i) < 0:   # D · cümle bir anahtarın içinde: o anahtarın EN değeri eksik
            dis = re.match(r'<span data-i18n="([^"]+)"', h[acik:]).group(1)
            if tr.get(dis) != TAM_TR or en.get(dis) not in (None, ""):
                return h, None, "TR cümle başka bir anahtarın içinde (%s), EN değeri dolu ya da TR farklı" % dis
            en[dis] = TAM_EN
            yoz, govde = _yaz_dil(tr, en)
            return h.replace(oz, yoz), (yoz, govde), "D"
        h = h[:i] + '<span data-i18n="%s">%s</span>' % (ANAHTAR, I.IZ_NASIL_TR) + h[i + len(I.IZ_NASIL_TR):]
        tr[ANAHTAR], en[ANAHTAR] = I.IZ_NASIL_TR, I.IZ_NASIL_EN
        durum = "B"
    else:
        if h.count("</main>") != 1:
            return h, None, "</main> %d" % h.count("</main>")
        h = h.replace("</main>", '<p class="aciklama"><span data-i18n="%s">%s</span></p></main>' % (ANAHTAR, TAM_TR), 1)
        tr[ANAHTAR], en[ANAHTAR] = TAM_TR, TAM_EN
        durum = "A"
    yoz, govde = _yaz_dil(tr, en)
    return h.replace(oz, yoz), (yoz, govde), durum


def main():
    uygula = "--uygula" in sys.argv
    yap, sorun = [], []
    for p in I.depo_dosyalari(KOK):
        rel = pathlib.Path(p).resolve().relative_to(KOK.resolve()).as_posix()
        if not rel.endswith(".html") or rel.startswith(("old/", "_arsiv/old/")):   # KİKS §EI3: eski /robots alt sayfaları arşivde
            continue
        h = pathlib.Path(p).read_text(encoding="utf-8")
        y, soz, durum = onar(rel, h)
        if durum is None:
            continue
        if soz is None:
            sorun.append("%s: %s" % (rel, durum)); continue
        yap.append("%s: %s" % (rel, durum))
        if uygula:
            (KOK / "_dil" / ("%s.js" % soz[0])).write_text(soz[1], encoding="utf-8")
            pathlib.Path(p).write_text(y, encoding="utf-8")
    print("ka22_iz: %d sayfa%s · sorun %d" % (len(yap), "" if uygula else " (yazılmadı)", len(sorun)))
    for x in yap + sorun:
        print("  " + x)
    return 1 if sorun or (yap and not uygula) else 0


if __name__ == "__main__":
    sys.exit(main())
