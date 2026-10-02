#!/usr/bin/env python3
# TEK BİRLEŞTİRİCİ adımları (2 Eki · şef Recla Move [87765c] · fiş 20261002-1857 · liste plan-anlik/20261002-E-BIRLESTIRICI-LISTESI.md).
# E dalgası parçalarının (tools/kur/parca/*.json) sayfalara dokunan ortak işleri; her adım tekrar koşturulabilir (yerinde, sayım kapılı).
#   B19 · asistan: parca/asistan.json "ekle" → kapsamdaki her sayfaya <link> (</head> öncesi) + <script defer> (</body> öncesi)
#   python3 tools/kur/kur_birlestirici.py --asistan [--sina]
import json, pathlib, sys

K = pathlib.Path(__file__).resolve().parents[2]
PARCA = K / 'tools/kur/parca'
# birleştirmede gelen yeni Recla sayfaları (parca/asistan.json kapsam: /mentor, /satin-al, /sss, /ajan, /zincir önizleme);
# /zincir/<site> sayfaları başka markanın önizlemesi (kendi rengi), Recla asistanı konmaz.
YENI_RECLA = ('mentor/index.html', 'satin-al/index.html', 'satin-al/sirada/index.html', 'developers/index.html',
              'zincir/index.html', 'teshis/takip/index.html', 'teshis/tesekkur/index.html', 'app/runkeyboard/index.html')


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


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--asistan' in a:
        sys.exit(asistan('--sina' in a))
    sys.exit(__doc__ or 'kullanım: --asistan [--sina]')
