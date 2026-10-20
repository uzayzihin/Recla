#!/usr/bin/env python3
"""Hareket defteri bölümünü (kur_hareket.defter_html) BASILI sayfalara aynı baytlarla yerleştirir; sayfanın geri kalanı değişmez.

NEDEN: robots.html ve robots/hareket/index.html'i baştan basmak, içindeki basılı ölçümleri de (canlı okuyucudan) yeniler; bu iş
yalnız yeni bölümü ekler. Üretici (kur_hareket.bolum / sayfa) bölümü aynı yere koyar: sonraki tam basım aynı sonucu verir.
Yeniden koşulabilir: bölüm varsa yerine yenisi konur. Ardından sayfanın kapıları koşar (terim · metin · çip · css); biri durursa
dosya YAZILMAZ.

  python3 tools/kur/defter_yerlestir.py            iki sayfayı günceller
  python3 tools/kur/defter_yerlestir.py --sina     yazma 0; yerleştirme + kapılar + kırmızı örnek (yasak iz taşıyan bölüm durur)
"""
import pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
sys.path.insert(0, str(KUR))
import kur_hareket as K       # noqa: E402
import kur_ortak as O         # noqa: E402

BOLUM = re.compile(r'<section class="bolum hk" id="defter" data-hd="(?:ozet|tam)">.*?</script></section>', re.S)


def yerlestir(doc, kip, bolum=None):
    bolum = bolum if bolum is not None else K.defter_html(kip)
    doc = BOLUM.sub("", doc)
    if kip == "tam":
        capa = re.findall(r'<div class="hk-gunler"[^>]*>', doc)          # öznitelikler dala göre değişir (main · magician)
        if len(capa) != 1:
            raise SystemExit("robots/hareket: çapa %d kez (1 beklenir). YAZILMADI" % len(capa))
        return doc.replace(capa[0], bolum + capa[0], 1)
    bas = doc.find('id="hareket" data-hk data-hk-kip="ozet"')
    son = doc.find('</a></p></section>', bas)
    if bas < 0 or son < 0:
        raise SystemExit("robots.html: hareket bölümü bulunamadı. YAZILMADI")
    son += len('</a></p></section>')
    return doc[:son] + bolum + doc[son:]


def kapilar(doc, yer):
    O.css_kapisi(doc, yer)
    O.sayfa_ayikla(doc, yer)                 # ölü sınıf kapısı (yalnız betikle oluşan sınıfın CSS'i durur)
    O.terim_kapisi(doc, yer)
    O.cip_kapisi("<style></style>" + BOLUM.search(doc).group(0), yer)   # yalnız yeni bölümün çipleri (sayfa kendi üreticisinde)
    _metin(doc)   # KA22: iki canlı sayfa da magician çerçeveli; yalnız yeni bölümün metni (sayfanın geri kalanı kendi kapılarında)


def _metin(doc):
    """/robots için: yalnız yeni bölümün görünür metni hareket.YASAK'tan geçmeli (sayfanın geri kalanı kendi üreticisinde ölçülür)."""
    m = BOLUM.search(doc)
    duz = re.sub(r"<[^>]+>", " ", re.sub(r"<(style|script)\b.*?</\1>", " ", m.group(0), flags=re.S))
    duz += " " + " ".join(re.findall(r'data-hd-en="([^"]*)"', m.group(0)))
    x = K.H.YASAK.search(duz)
    if x:
        raise SystemExit("robots.html: bölüm metninde yasak iz (%s…). YAZILMADI" % K.H.katla(x.group(0))[:4])


def kos(yaz=True, bolum=None):
    out = {}
    for yer, kip in (("robots/hareket/index.html", "tam"), ("robots/index.html", "ozet")):
        yol = DEPO / yer   # KA22 · DKS §AD: canlı (magician) sayfalar; /robots özeti ka22_hareket.py ile önce basılır
        eski = yol.read_text(encoding="utf-8")
        yeni = yerlestir(eski, kip, bolum)
        import site_log; yeni = site_log.cip_numarala(yeni)   # KA22 · FAZ 0 Kaynak İzi çapası (canlı sayfaların hepsi)
        import kaynak_kimlik; yeni = kaynak_kimlik.gizle(yeni)[0]   # KİKS §EE2: kaynak kimliği kamu metninden kalkar (tools/kur/kaynak_kimlik.py)
        # KA22: canlı sayfanın tarih beyanı site_harita.py'de (sitemap lastmod ile tek kaynak); burada yazılmaz
        kapilar(yeni, yer)
        if yeni.count('id="defter"') != 1:
            raise SystemExit("%s: bölüm %d kez. YAZILMADI" % (yer, yeni.count('id="defter"')))
        if yaz and yeni != eski:
            yol.write_text(yeni, encoding="utf-8")
        out[yer] = (len(eski), len(yeni))
    return out


def sina():
    hata = []
    kos(yaz=False)
    for yer, kip in (("robots/hareket/index.html", "tam"), ("robots/index.html", "ozet")):
        yeni = yerlestir((DEPO / yer).read_text(encoding="utf-8"), kip)
        cipsiz = lambda x: re.sub(r' id="k-[A-Za-z0-9]+-\d+"', '', x).replace('\u00a0<code class="k"', ' <code class="k"')   # KA22: çip çapası yerleşimden sonra
        if cipsiz(BOLUM.search(yeni).group(0)) != cipsiz(K.defter_html(kip)):
            hata.append("%s: basılan bölüm üreticinin çıktısıyla aynı değil" % yer)
    tekrar = yerlestir(yerlestir((DEPO / "robots/index.html").read_text(encoding="utf-8"), "ozet"), "ozet")
    if tekrar.count('id="defter"') != 1:
        hata.append("iki kez koşunca bölüm %d kez" % tekrar.count('id="defter"'))
    kirmizi = K.defter_html("ozet").replace("Her hareket, tek tek", "Her hareket session token")
    try:
        kos(yaz=False, bolum=kirmizi)
        hata.append("kırmızı örnek: yasak iz taşıyan bölüm DURMADI")
    except (SystemExit, Exception):
        pass
    print("defter_yerlestir --sina:", "GEÇTİ" if not hata else "KALDI %s" % hata)
    return 1 if hata else 0


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(sina())
    print(kos())
