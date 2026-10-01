# Tek prototip (1 Eki · fiş 20261001-0615) · YALNIZ PROTOTİP · tarih kapısını tazeler: içeriği değişen sayfanın tarih beyanları (dateModified ·
# "Son güncelleme") ve sitemap lastmod = içeriğin git'te ilk göründüğü gün (kur_ortak.sayfa_tarihi; tek kaynak). Neden: S15-1/S15-2 ortak katman
# (pb2-site bloğu) ve ana sayfa alt kısmı 82 sayfanın içeriğini değiştirdi; test/kur-cerceve --tarih-denetle "lastmod 2026-09-29 · içerik günü 2026-10-01".
# Sıra: içerik commit'lenir → bu betik → ikinci commit (tarih_maskele tarihleri maskeler: beyan değişimi içerik gününü değiştirmez).
# python3 tools/kur/kur_tarih_tazele.py [--sina]
import pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_cerceve as kc  # noqa: E402
from kur_ortak import sayfa_tarihi, tarih_beyanlari, tarih_yaz  # noqa: E402


def main():
    sina = '--sina' in sys.argv
    xml = (K / 'sitemap.xml').read_text(encoding='utf-8')
    rels = []
    for blok in re.findall(r'<url>.*?</url>', xml, re.S):
        loc = kc._sitemap_loclari(blok)
        rel = kc._loc_dosya(K, loc[0]) if len(loc) == 1 else None
        if rel: rels.append(rel)
    rels += [q.name for q in sorted(K.glob('*.html')) if q.name not in rels]
    yazilan = []
    for rel in rels:
        p = K / rel; metin = p.read_text(encoding='utf-8'); g = sayfa_tarihi(rel, metin)
        if all(b == g for _, b in tarih_beyanlari(metin)): continue
        yeni, n = tarih_yaz(metin, g)
        yazilan.append('%s → %s (%d alan)' % (rel, g.isoformat(), n))
        if not sina: p.write_text(yeni, encoding='utf-8')
    for x in yazilan: print('  beyan', x)
    if sina:
        sorun = kc.tarih_denetle(K, sessiz=True)
        print('sına · beyanı değişecek %d sayfa · kapı sorunu %d · yazılan dosya 0' % (len(yazilan), len(sorun))); sys.exit(1 if (yazilan or sorun) else 0)
    print('sitemap', kc.sitemap_lastmod())
    sorun = kc.tarih_denetle(K, sessiz=True)
    print('tamam · beyan yazılan %d sayfa · tarih kapısı sorunu %d' % (len(yazilan), len(sorun)))
    for x in sorun[:10]: print('  ', x)
    sys.exit(1 if sorun else 0)


if __name__ == '__main__':
    main()
