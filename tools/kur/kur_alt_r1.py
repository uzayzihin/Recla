# S15-1 (liste35 · SONUC S15 · dogrula:app-kullanici:3[5] · dogrula:dil-her-yer:3[10]) · YALNIZ PROTOTİP
# Kullanıcı 28 Eyl 05:49 (söz tablosu #15, birebir): "en alt kismi protipteki gibi istiyorum" · o saatteki prototip R1 (prototip/tip-ana-sayfa 9684132, 05:11).
# Çelişki: R4 (28 Eyl 07:17 "derslerin dedigine gore guzel bir anatomi ve gezinme deneyimi") ana sayfanın Site haritası satırına 4 bağlantı ekledi
#   (Giriş · GEO robotu · Vakalar · Cevaplar). Kural 7: türetme kullanıcının açık sözünü ezmez → varsayılan R1 birebir; kural 6: ikinci hâl anahtarla
#   (?alt=ek · şerit Aa › Alt kısım · localStorage rc-alt). Bağlantılar DOM'da kalır (span.r4-ek), yalnız varsayılanda gizli; menü ve Gezin aynı yerlere götürür.
# Basılı index.html'e cerrahi yama (sayım kapılı; tekrar koşturulabilir). Üretici kaynak: tools/kur/kur_landing.py (aynı sarmalayıcı).
# python3 tools/kur/kur_alt_r1.py [--sina] [--kirmizi]
import pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
EK = ('<a href="/app"><span data-tr="Giriş" data-en="Sign in">Giriş</span></a> · <a href="/geo"><span data-tr="GEO robotu" data-en="The GEO robot">GEO robotu</span></a>'
      ' · <a href="/vaka"><span data-tr="Vakalar" data-en="Cases">Vakalar</span></a> · <a href="/cevaplar"><span data-tr="Cevaplar" data-en="Answers">Cevaplar</span></a>')
ESKI = '<span data-i18n="k187">İletişim</span></a> · ' + EK + '</div>'
YENI = '<span data-i18n="k187">İletişim</span></a><span class="r4-ek"> · ' + EK + '</span></div>'


def yama(s):
    if s.count(YENI) == 1 and s.count(ESKI) == 0: return s, 0
    if s.count(ESKI) != 1: sys.exit(f'DURDU · index.html: ek bağlantı satırı {s.count(ESKI)} kez (1 beklenir), yeni hâl {s.count(YENI)} kez')
    return s.replace(ESKI, YENI), 1


def kapi(s):
    """Site haritası satırında R1'in altı bağlantısı r4-ek dışında, dört ek bağlantı r4-ek içinde."""
    j = s.find('<span data-i18n="k182">')  # Site haritası satırının ilk bağlantısı (Ana sayfa)
    g = s[s.rfind('<div class="grup">', 0, j):]; g = g[:g.find('</div>') + 6]
    m = re.search(r'<span class="r4-ek">(.*)</span></div>$', g, re.S)
    dis = g[:m.start()] if m else g
    return re.findall(r'<a href="([^"]+)"', dis), re.findall(r'<a href="([^"]+)"', m.group(1)) if m else []


def main():
    a = sys.argv[1:]
    p = K22.yol(K, 'index.html'); s = p.read_text()
    if '--kirmizi' in a:  # kapı yamasız hâli yakalamalı: ESKI'yi bulur (değişecek 1); yazılan dosya 0
        _, n = yama(s.replace(YENI, ESKI)); print(f'kırmızı · yamasız kopyada değişecek {n} (1 beklenir) · yazılan dosya 0'); sys.exit(0 if n == 1 else 1)
    y, n = yama(s)
    r1, ek = kapi(y)
    print('R1 bağlantıları:', ' · '.join(r1)); print('ek (r4-ek, varsayılanda gizli):', ' · '.join(ek))
    assert r1 == ['/', '/#misyon', '/robots', '/vaka/danismanlik-gorunurluk', '/hakkimizda', '/iletisim'], r1
    assert ek == ['/app', '/geo', '/vaka', '/cevaplar'], ek
    if '--sina' in a: print(f'sına · değişecek {n} · yazılan dosya 0'); sys.exit(1 if n else 0)
    if n: p.write_text(y)
    print(f'tamam · yazılan dosya {n}')


if __name__ == '__main__':
    main()
