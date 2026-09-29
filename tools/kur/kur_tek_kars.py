# Tek prototip ADIM 4 · S10 karşılaştırma sayfası (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# Kullanıcı 28 Eyl 06:35 (birebir): "en eskisini de mevcutu da protopi de birlikte gorerek hem de tek tek gorerek degerlendirmek
#   istiyorum / renkleri de tek tek yan yana gormek istriyorum"
# Anayasa kural 9: tek sayfa · en eski · mevcut · güncel prototip · recla.app + /app · yan yana + tek tek + renkler yan yana ·
#   telefondan açılır bağlantı (yalnız Mac'te dosya yok).
# Girdi: tools/kur/tek-kars.json (tek_kars_cek.mjs çıktısı: görsel listesi + renk ölçümü + künye) · palet/paletler.json
# Çıktı: /karsilastirma/index.html (tek_kars.src.html + gömülü veri) · /prototip/serit.js Gezin haritasının en üstünde bağlantı
# Kapılar: görsel dosyası olmayan hücre ████ + ölçülmüş sebep (boş hücre 0) · soru/onay kalıbı 0 · yerel dosya yolu 0 · eski ad 0
# python3 tools/kur/kur_tek_kars.py [--sina] [--harita] [--surum SHA "29 Eyl 08:10"]
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
VERI = re.compile(r'^  var V = (.+);$', re.M)
SORU = re.compile(r'onay ver|onaylıyor musun|seçer misin|hangisi\?|bu mu\?|karar ver|A/B/C seçimi|renk seç', re.I)
KARS = ['Karşılaştırma · en eski · mevcut canlı · güncel prototip', 'En eski · mevcut · güncel · recla.app + /app', '/karsilastirma']


def harita(surum=None):
    yapi = K / 'prototip/serit.js'
    v = json.loads(VERI.search(yapi.read_text()).group(1))
    v['harita']['kars'] = KARS
    if surum: v['surum']['sha'], v['surum']['saat'] = surum
    t = (K / 'tools/kur/serit.src.js').read_text(); assert t.count('__VERI__') == 1
    yeni = t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':')))
    if yapi.read_text() != yeni: yapi.write_text(yeni)
    return v


def palet():
    p = json.loads((K / 'palet/paletler.json').read_text())
    out = []
    for pid in p['sira']:
        x = p['paletler'][pid]
        tema = {}
        for t in ('acik', 'koyu'):
            y = x[t]
            tema[t] = {'zemin': y['z'], 'kart': y['kart'], 'metin': y['ink'], 'vurgu': y['v'], 'cta': y['cta'], 'ctay': y['ctay'],
                       'app': y.get('app')}
        aa = [a for a in p['aa'] if a['palet'] == pid and 'CTA' in a['cift']]
        out.append({'id': pid, 'ad': x['ad'], 'not': x.get('not', ''), 'tema': tema,
                    'aa': [{'tema': a['tema'], 'yuzey': a['yuzey'], 'oran': a['oran'], 'gecti': a['gecti'], 'on': a['on'], 'arka': a['arka']} for a in aa]})
    return out


def sayfa():
    v = json.loads((K / 'tools/kur/tek-kars.json').read_text())
    eksik = []
    for g in v['gorsel']:
        if g.get('dosya') and not (K / g['dosya'].lstrip('/')).exists(): eksik.append(g['dosya'])
        if not g.get('dosya') and not g.get('sebep'): eksik.append('sebepsiz boş hücre: ' + g['anahtar'])
    assert not eksik, eksik[:5]
    v['palet'] = palet()
    t = (K / 'tools/kur/tek_kars.src.html').read_text(); assert t.count('__VERI__') == 1
    html = t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
    return html


def sina(html):
    bulgu = []
    def say(ad, ok): bulgu.append((ad, bool(ok)))
    v = json.loads((K / 'tools/kur/tek-kars.json').read_text())
    gor = v['gorsel']
    say('3 sürüm × 2 yüzey', {g['surum'] for g in gor} == {'eski', 'mevcut', 'guncel'} and {g['yuzey'] for g in gor} == {'site', 'app'})
    say('her hücre görsel ya da ████ + sebep (boş 0)', all(g.get('dosya') or g.get('sebep') for g in gor))
    say('iki genişlik × iki tema', {(g['w'], g['tema']) for g in gor} == {(375, 'acik'), (375, 'koyu'), (1280, 'acik'), (1280, 'koyu')})
    say('künye: en eski 899a7e2 + 0adbd21 · güncel dal ucu', '899a7e2' in html and '0adbd21' in html and v['kunye']['guncel']['sha'] in html)
    say('kipler: yan yana · tek tek · renkler', all(x in html for x in ('data-kip="yan"', 'data-kip="tek"', 'data-kip="renk"')))
    say('#FF0033 ve PPB kareleri', '#FF0033' in html and '"ppb"' in html)
    say('soru/onay kalıbı 0', not SORU.search(re.sub(r'<script>.*?</script>', '', html, flags=re.S)) and not SORU.search(json.dumps(v, ensure_ascii=False)))
    say('yerel dosya yolu 0', '/Users/' not in html and 'file://' not in html)
    say('eski ad 0', ('Rea' + 'der Cla' + 'ude') not in html)
    say('noindex', '<meta name="robots" content="noindex">' in html)
    k = sum(1 for _, ok in bulgu if ok)
    for ad, ok in bulgu: print(('✓ ' if ok else '✗ ') + ad)
    print(f'sına: {k}/{len(bulgu)}')
    return k == len(bulgu)


if __name__ == '__main__':
    a = sys.argv[1:]
    sv = (a[a.index('--surum') + 1], a[a.index('--surum') + 2]) if '--surum' in a else None
    if '--harita' in a:
        harita(sv); print('tamam · harita: /karsilastirma en üstte'); sys.exit(0)
    html = sayfa()
    ok = sina(html)
    if '--sina' in a: sys.exit(0 if ok else 1)
    if not ok: print('DURDU · yazılan dosya 0'); sys.exit(1)
    (K / 'karsilastirma').mkdir(exist_ok=True)
    y = K / 'karsilastirma/index.html'
    if not y.exists() or y.read_text() != html: y.write_text(html)
    harita(sv)
    print('tamam · /karsilastirma', len(html), 'bayt')
