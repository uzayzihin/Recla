#!/usr/bin/env python3
# TEK BİRLEŞTİRİCİ adımları (2 Eki · şef Recla Move [87765c] · fiş 20261002-1857 · liste plan-anlik/20261002-E-BIRLESTIRICI-LISTESI.md).
# E dalgası parçalarının (tools/kur/parca/*.json) sayfalara dokunan ortak işleri; her adım tekrar koşturulabilir (yerinde, sayım kapılı).
#   B19 · asistan: parca/asistan.json "ekle" → kapsamdaki her sayfaya <link> (</head> öncesi) + <script defer> (</body> öncesi)
#   python3 tools/kur/kur_birlestirici.py --asistan [--sina]
#   ic-bag: tek sayfadan bağ alan sayfalara kendi bağlamındaki ikinci bir sayfadan statik bağ (IC_BAG; sayfa üreticilerinden sonra koşar)
#   python3 tools/kur/kur_birlestirici.py --ic-bag [--sina]
import json, pathlib, sys

K = pathlib.Path(__file__).resolve().parents[2]
PARCA = K / 'tools/kur/parca'
# birleştirmede gelen yeni Recla sayfaları (parca/asistan.json kapsam: /mentor, /satin-al, /sss, /ajan, /zincir önizleme);
# /zincir/<site> sayfaları başka markanın önizlemesi (kendi rengi), Recla asistanı konmaz.
YENI_RECLA = ('mentor/index.html', 'satin-al/index.html', 'satin-al/sirada/index.html', 'developers/index.html',
              'zincir/index.html', 'teshis/takip/index.html', 'teshis/tesekkur/index.html')
# /app/runkeyboard: parca/asistan.json kapsamında yok ve sayfanın kendi kapısı (test/runkeyboard) yerel olmayan bağlantıyı reddeder → konmaz


def asistan(sina=False):
    e = json.loads((PARCA / 'asistan.json').read_text())['ekle']
    bas, son = e['head'], e['body_sonu']
    kume = list(dict.fromkeys(list(e['sayfalar_olculen']) + [x for x in YENI_RECLA if (K / x).exists()]))
    eksik, yazilan = [], []
    for rel in kume:
        p = K / rel
        if not p.exists():
            eksik.append(rel); continue
        s = p.read_text(encoding='utf-8'); y = s
        if bas not in y:
            if y.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, y.count('</head>')))
            y = y.replace('</head>', bas + '</head>')
        if son not in y:
            if y.count('</body>') != 1: sys.exit('DURDU · %s: </body> %d kez' % (rel, y.count('</body>')))
            y = y.replace('</body>', son + '</body>')
        if y != s:
            yazilan.append(rel)
            if not sina: p.write_text(y, encoding='utf-8')
    if eksik: sys.exit('DURDU · asistan kapsamında dosya yok: %s' % eksik)
    print('asistan: kapsam %d sayfa · %s %d' % (len(kume), 'eklenecek' if sina else 'eklendi', len(yazilan)))
    return 0 if not (sina and yazilan) else 1


RC_SAYFA = ('zincir/index.html', 'developers/index.html')
# B6: ortak katmanı olmayan Recla sayfaları (/zincir/<site> başka marka: konmaz)
ROBOT_SAYFA = ()
# E mentor-rk (2 Eki, şef kararı · onarım 1): /app/runkeyboard listeden çıktı. Katman o sayfada veri çekmiyordu (10 sn sonra da
#   'veri okunuyor…', tuval boş) ve kareli zemini getiriyordu; sayfa /app'in Claude iPhone dilinde, katmansız (test/e-mentor-rk).
# /app/runkeyboard: kendi kapısı (test/runkeyboard) localStorage · palet anahtarı taşıyan rc-proto bloğunu reddeder → şef kararı (2 Eki B6,
#   S5 "robotlar her yerde"): yalnız robot katmanı = Recla Beyni baş bloğu (kur_beyin_her_yer.bas_blok: bb-css + baş gözlemcisi + beyin-katman.js), rc-proto'suz.
#   Bir kez konduktan sonra kur_tek_sahne --bb öteki sayfalarla birlikte tazeler.


def rcproto(sina=False):
    """B6 · ortak katman: <!--rc-proto--> … <!--/rc-proto--> bloğu hakkimizda.html'den bayt bayt (kur_satin_al.py ile aynı yol);
    bloğu olan sayfada yenilenir, olmayanda </head> öncesine konur. Sonra kur_tek_sahne (baş blokları · --bb) ve kur_pb_v2_site tazeler."""
    BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
    k = (K / 'hakkimizda.html').read_text(encoding='utf-8')
    blok = k[k.index(BAS):k.index(SON) + len(SON)]
    yaz = []
    for rel in RC_SAYFA:
        p = K / rel; s = p.read_text(encoding='utf-8')
        if BAS in s:
            y = s[:s.index(BAS)] + blok + s[s.index(SON) + len(SON):]
        else:
            if s.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, s.count('</head>')))
            y = s.replace('</head>', blok + '</head>')
        if y != s:
            yaz.append(rel)
            if not sina: p.write_text(y, encoding='utf-8')
    print('rc-proto: %d sayfa · %s %d' % (len(RC_SAYFA), 'yazılacak' if sina else 'yazıldı', len(yaz)))
    return 0 if not (sina and yaz) else 1


def robot(sina=False):
    sys.path.insert(0, str(K / 'tools/kur'))
    import kur_beyin_her_yer as bh
    blok = bh.bas_blok(); yaz = []
    for rel in ROBOT_SAYFA:
        p = K / rel; s = p.read_text(encoding='utf-8')
        if '<!--rc-proto-->' in s: sys.exit('DURDU · %s: rc-proto var (robot katmanı rc-proto\'suz basılır)' % rel)
        if 'id="bb-css"' in s:  # kur_tek_sahne --bb yalnız pb2-css'li sayfaları tazeler → bu sayfa burada tazelenir
            i = s.index('<style id="bb-css">'); j = s.index('<script src="/prototip/beyin-katman.js" defer></script>', i) + len('<script src="/prototip/beyin-katman.js" defer></script>')
            y = s[:i] + blok + s[j:]
            if y != s:
                yaz.append(rel)
                if not sina: p.write_text(y, encoding='utf-8')
            continue
        if s.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, s.count('</head>')))
        yaz.append(rel)
        if not sina: p.write_text(s.replace('</head>', blok + '</head>'), encoding='utf-8')
    print('robot katmanı: %d sayfa · %s %d' % (len(ROBOT_SAYFA), 'yazılacak' if sina else 'yazıldı', len(yaz)))
    return 0 if not (sina and yaz) else 1


# İç bağ listesi · (bağ veren sayfa, eski parça, yeni parça). Yeni parça sayfada bir kez varsa geçer; yoksa eski parça tam bir kez bulunup değişir; başka sayı = DURUR.
IC_BAG = [
    ('mentor/index.html',  # /app/mentor
     '<a class="ikincil" href="/app" data-tr="Uygulamayı aç" data-en="Open the app">Uygulamayı aç</a>',
     '<a class="ikincil" href="/app" data-tr="Uygulamayı aç" data-en="Open the app">Uygulamayı aç</a>'
     ' <a class="ikincil" href="/app/mentor" data-tr="Mentoru uygulamada aç" data-en="Open the mentor in the app">Mentoru uygulamada aç</a>'),
    ('robots/hareket/index.html',  # /robots/kadro
     '<p class="hk-baslik"><span data-i18n="k103">',
     '<p class="hh-kisa"><a href="/robots/kadro" data-tr="Bu işleri yapan kadro, ad ad →" data-en="The team doing this work, by name →">'
     'Bu işleri yapan kadro, ad ad →</a></p><p class="hk-baslik"><span data-i18n="k103">'),
    ('vaka/recla-geo/index.html',  # /vaka/oncesi-sonrasi
     '</section><section class="son">',
     '<p><a href="/vaka/oncesi-sonrasi" data-tr="Öncesi ve sonrası: ölçülmüş işler →" data-en="Before and after: measured work →">'
     'Öncesi ve sonrası: ölçülmüş işler →</a></p></section><section class="son">'),
    ('iletisim.html',  # /teshis/tesekkur: "5 dakika içinde telefon" satırı, formdan sonra sırada ne olduğunu anlatan sayfaya
     '<td data-tr="5 dakika içinde telefon" data-en="A phone call within 5 minutes">5 dakika içinde telefon</td>',
     '<td><a href="/teshis/tesekkur" data-tr="5 dakika içinde telefon" data-en="A phone call within 5 minutes">5 dakika içinde telefon</a></td>'),
]


def ic_bag_uygula(metin, eski, yeni):
    """(yeni metin, durum) · durum: 'yerinde' | 'uygulandı' | hata dizgesi."""
    if metin.count(yeni) == 1:
        return metin, 'yerinde'
    if metin.count(yeni) > 1:
        return metin, 'yeni parça %d kez' % metin.count(yeni)
    if metin.count(eski) != 1:
        return metin, 'eski parça %d kez (1 beklenir)' % metin.count(eski)
    return metin.replace(eski, yeni, 1), 'uygulandı'


def ic_bag(sina=False):
    hata, yazilan = [], []
    for yol, eski, yeni in IC_BAG:
        f = K / yol
        if not f.exists():
            hata.append('%s yok' % yol); continue
        s = f.read_text(encoding='utf-8')
        t, durum = ic_bag_uygula(s, eski, yeni)
        if durum not in ('yerinde', 'uygulandı'):
            hata.append('%s: %s' % (yol, durum)); continue
        if durum == 'uygulandı':
            yazilan.append(yol)
            if not sina: f.write_text(t, encoding='utf-8')
    if sina:
        kirmizi = 0
        ornekler = [('<p>z</p>', 'hata'), ('<i>a</i><i>a</i>', 'hata'), ('<b>a</b><b>a</b>', 'hata'), ('<i>a</i>', 'uygulandı'), ('<b>a</b>', 'yerinde')]
        for metin, beklenen in ornekler:
            _, d = ic_bag_uygula(metin, '<i>a</i>', '<b>a</b>')
            kirmizi += (d if d in ('uygulandı', 'yerinde') else 'hata') == beklenen
        print('ic-bag kırmızı sınama %d/%d' % (kirmizi, len(ornekler)))
        if kirmizi != len(ornekler): hata.append('kırmızı sınama %d/%d' % (kirmizi, len(ornekler)))
    if hata: sys.exit('DURDU · ic-bag: ' + ' · '.join(hata))
    print('ic-bag: %d bağ · %s %d %s' % (len(IC_BAG), 'uygulanacak' if sina else 'uygulandı', len(yazilan), yazilan))
    return 1 if (sina and yazilan) else 0


if __name__ == '__main__':
    if '--robot' in sys.argv[1:]:
        sys.exit(robot('--sina' in sys.argv[1:]))
    if '--rcproto' in sys.argv[1:]:
        sys.exit(rcproto('--sina' in sys.argv[1:]))
    a = sys.argv[1:]
    if '--ic-bag' in a:
        sys.exit(ic_bag('--sina' in a))
    if '--asistan' in a:
        sys.exit(asistan('--sina' in a))
    sys.exit(__doc__ or 'kullanım: --asistan [--sina]')
