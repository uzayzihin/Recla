# PB v2 (fiş 20260928-2234) · sistem seçicinin kampüs listesi DİSKTEN ölçülür (elle liste yok) · YALNIZ PROTOTİP
# Masters/<klasör>/Live-Captions&Screens/<Ad>/<kategori>/… → ad (klasör adı) · ders = 02-ALTYAZI.md taşıyan klasör · en büyük iki kategori
# Açıklama satırı uydurulmaz: "<ders> ders · <kategori 1> · <kategori 2>" (kategori adları diskteki klasör adı, baştaki sıra numarası atılır)
# python3 tools/kur/pb2_kampus.py [--json çıktı]
import datetime, json, os, re, sys

MASTERS = '/Users/thereader/Documents/$/Masters'
ANA = ['strategic-marketing', 'ai-automation', 'business-mastery', 'profit-systems']  # kullanıcı 28 Eyl 22:3x birebir sırası
DIS = ('00-', '_', '.')  # 00-AGAC-DISI-DERSLER gibi iç klasörler kategori sayılmaz (dersleri sayıma girer)
# Kayıt yığınları (arşiv · günlük video · canlı çağrı kaydı) müfredat değil: açıklama satırına girmez, ders sayısına girer
YIGIN = re.compile(r'archive|daily|live call|recordings', re.I)


def olc(kok=MASTERS):
    out = []
    for k in sorted(os.listdir(kok)):
        lc = os.path.join(kok, k, 'Live-Captions&Screens')
        if not os.path.isdir(lc): continue
        adlar = [a for a in sorted(os.listdir(lc)) if os.path.isdir(os.path.join(lc, a)) and not a.startswith('.')]
        if not adlar: continue
        ad = adlar[0]; r = os.path.join(lc, ad); ders = 0; kat = []
        for c in sorted(os.listdir(r)):
            if not os.path.isdir(os.path.join(r, c)) or c.startswith(('.', '_')): continue
            n = sum(1 for _, _, fs in os.walk(os.path.join(r, c)) if '02-ALTYAZI.md' in fs)
            ders += n
            if not c.startswith(DIS) and not YIGIN.search(c): kat.append((re.sub(r'^\d+\s*[.\-]\s*', '', c).strip(), n))
        ust = [c for c, n in sorted(kat, key=lambda x: -x[1]) if n][:2]
        out.append({'klasor': k, 'ad': ad, 'ders': ders, 'ust': ust})
    sira = {k: i for i, k in enumerate(ANA)}
    out.sort(key=lambda x: (sira.get(x['klasor'], 99), -x['ders']))
    return {'olcum': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'), 'kaynak': 'Masters/<klasör>/Live-Captions&Screens/<Ad> · ders = 02-ALTYAZI.md taşıyan klasör',
            'ana': [k for k in ANA if any(x['klasor'] == k for x in out)], 'kampus': out}


if __name__ == '__main__':
    d = olc()
    if '--json' in sys.argv: open(sys.argv[sys.argv.index('--json') + 1], 'w').write(json.dumps(d, ensure_ascii=False, indent=1))
    for x in d['kampus']: print(x['klasor'], '|', x['ad'], '|', x['ders'], '|', ' · '.join(x['ust']))
