# Tek prototip ADIM 4 · S10 karşılaştırma sayfası (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# Kullanıcı 28 Eyl 06:35 (birebir): "en eskisini de mevcutu da protopi de birlikte gorerek hem de tek tek gorerek degerlendirmek
#   istiyorum / renkleri de tek tek yan yana gormek istriyorum"
# Anayasa kural 9: tek sayfa · en eski · mevcut · güncel prototip · recla.app + /app · yan yana + tek tek + renkler yan yana ·
#   telefondan açılır bağlantı (yalnız Mac'te dosya yok).
# Girdi: tools/kur/tek-kars.json (tek_kars_cek.mjs çıktısı: görsel listesi + renk ölçümü + künye) · palet/paletler.json
# Çıktı: /karsilastirma/index.html (tek_kars.src.html + gömülü veri) · /prototip/serit.js Gezin haritasının en üstünde bağlantı
# Kapılar: görsel dosyası olmayan hücre ████ + ölçülmüş sebep (boş hücre 0) · soru/onay kalıbı 0 · yerel dosya yolu 0 · eski ad 0
# python3 tools/kur/kur_tek_kars.py [--sina] [--teslim] [--galeri] [--harita] [--surum SHA "29 Eyl 08:10"]
#   --galeri: karsilastirma/galeri.json yeniden ölçülür (git ls-remote 'prototip/*' + son commit + önizleme HTTP) · S10-4
#   --teslim: --sina + künye ↔ şerit ↔ git (S10-1): künye sha = prototip/serit.js sürümü, künye ile HEAD arasında içerik farkı 0
import json, pathlib, re, subprocess, sys, urllib.request, urllib.error, datetime

K = pathlib.Path(__file__).resolve().parents[2]
VERI = re.compile(r'^  var V = (.+);$', re.M)
SORU = re.compile(r'onay ver|onaylıyor musun|seçer misin|hangisi\?|bu mu\?|karar ver|A/B/C seçimi|renk seç', re.I)
GALERI = K / 'karsilastirma/galeri.json'
ESKI_GALERI = pathlib.Path('/Users/thereader/Documents/$/Bilinc/orkestra/plan-anlik/20260929-PROTOTIP-GALERISI/olcum')
# S10-1: künye sha'sı ile dal ucu arasında yalnız bu yollar değişebilir (karşılaştırma sayfasının kendisi + çekim kaydı + şerit damgası)
SERBEST = ('karsilastirma/', 'tools/kur/tek-kars.json', 'prototip/serit.js')
# Recla Beyni paleti (beyin/index.html @eeab1bc3 · şef 2 Eki 03:1x)
BEYIN = [('#34C759', 'yeşil · ışık'), ('#F6F4EF', 'kâğıt'), ('#1B1A17', 'koyu'), ('#E8B45A', 'amber · onay kapısı'), ('#A9A69C', 'gri')]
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


def git(*a):
    r = subprocess.run(['git', *a], cwd=K, capture_output=True, text=True)
    if r.returncode: raise RuntimeError('git ' + ' '.join(a) + ': ' + r.stderr.strip()[:200])
    return r.stdout


def eski_ad(t):
    """isim göçü dalının açıklaması eski adı anıyor; sayfada eski ad 0 kapısı (sina) · ad parçalı yazılır (kendi kaynağı da taranır)"""
    return re.sub(r'\\?"?' + 'Rea' + r'der\s+Cla' + r'ude\\?"?', 'eski ad', t)


def galeri_olc():
    """S10-4 · uzaktaki her prototip/* dalı bir kart: son commit + açıklama (eski galeriden, yoksa son commit konusu) + önizleme HTTP."""
    dallar = sorted((l.split('\t')[1][len('refs/heads/'):], l.split('\t')[0]) for l in git('ls-remote', '--heads', 'origin', 'prototip/*').splitlines() if l)
    git('fetch', '-q', 'origin', *[f'+refs/heads/{d}:refs/remotes/origin/{d}' for d, _ in dallar])
    ne, yol = {}, {}
    if (ESKI_GALERI / 'kartlar.py').exists():
        g = {}; exec((ESKI_GALERI / 'kartlar.py').read_text(), g)
        ne = {k[1]: k[3] for k in g.get('KARTLAR', [])}
    if (ESKI_GALERI / 'http.txt').exists():
        for l in (ESKI_GALERI / 'http.txt').read_text().splitlines():
            x = l.split('|')
            if len(x) > 2 and x[1] not in yol: yol[x[1]] = x[2]
    out = []
    for d, sha in dallar:
        h, t, konu = git('log', '-1', '--format=%h%x09%cI%x09%s', sha).rstrip('\n').split('\t', 2)
        slug = d.lower().replace('/', '-')
        adres = f'https://recla-git-{slug}-uzayzihin.vercel.app' + yol.get(d, '/')
        try:
            with urllib.request.urlopen(urllib.request.Request(adres, headers={'User-Agent': 'Mozilla/5.0 recla-galeri'}), timeout=25) as r: st = r.status
        except urllib.error.HTTPError as e: st = e.code
        except Exception as e: st = 'hata: ' + type(e).__name__
        out.append({'dal': d, 'sha': sha[:8], 'tarih': t[:16].replace('T', ' '), 'konu': eski_ad(konu[:160]), 'ne': eski_ad(ne.get(d) or ''),
                    'ne_kaynak': 'eski galeri (29 Eyl)' if ne.get(d) else 'son commit konusu', 'adres': adres, 'http': st,
                    'tek_link': 'https://recla-tek-prototip.vercel.app/app' if d == 'prototip/tek' else None})
    v = {'olcum': datetime.datetime.now().strftime('%d.%m %H:%M'), 'kaynak': "git ls-remote --heads origin 'prototip/*'", 'dallar': out}
    GALERI.write_text(json.dumps(v, ensure_ascii=False, indent=1) + '\n')
    print('galeri:', len(out), 'dal ·', sum(1 for x in out if x['http'] == 200), 'önizleme 200')
    return v


def serit_surum():
    return json.loads(VERI.search((K / 'prototip/serit.js').read_text()).group(1))['surum']


def teslim(v):
    """S10-1 · künye ↔ şerit ↔ git. Döner: [(ad, ok, ayrıntı)]"""
    g, sr = v['kunye']['guncel'], serit_surum()
    out = [('künye sha = şerit sha (prototip/serit.js)', g['sha'] == sr['sha'], f"künye {g['sha']} · şerit {sr['sha']}")]
    try:
        fark = [f for f in git('diff', '--name-only', g['sha'], 'HEAD').split() if not f.startswith(SERBEST)]
        kirli = [l[3:] for l in git('status', '--porcelain').splitlines() if not l[3:].startswith(SERBEST)]
        out.append(('künye → HEAD içerik farkı 0 (karsilastirma/ · tek-kars.json · serit.js dışında)', not fark and not kirli, ' '.join((fark + kirli)[:6]) or 'boş'))
        if g.get('dal_ucu'):
            f2 = [f for f in git('diff', '--name-only', g['sha'], g['dal_ucu']).split() if not f.startswith(SERBEST)]
            out.append(('çekilen dal ucu ↔ künye farkı 0', not f2, g['dal_ucu'] + ' ' + (' '.join(f2[:6]) or 'boş')))
    except RuntimeError as e:
        out.append(('git ölçümü', False, str(e)))
    return out


def palet():
    p = json.loads((K / 'palet/paletler.json').read_text())
    out = []
    for pid in p['sira']:
        x = p['paletler'][pid]
        tema = {}
        for t in ('acik', 'koyu'):
            y = x[t]
            # ONARIM 1 (S10/S11): site CTA = sayfada gerçekte basılan ana düğme (mürekkep hap) · /app CTA anahtarı her palette aynı adla
            #   (PPB /app sözlüğünde CTA 'kirmizi' adıyla duruyordu → kart "/app CTA ████" basıyordu)
            ap = y.get('app') or {}
            app = {'v': ap.get('v', y['v']), 'cta': ap.get('cta') or ap.get('kirmizi') or y['cta'], 'ctay': ap.get('ctay', y['ctay'])} if ap or pid != 'ppb' else None
            tema[t] = {'zemin': y['z'], 'kart': y['kart'], 'metin': y['ink'], 'vurgu': y['v'], 'cta': y['ik'], 'ctay': y['iky'], 'app': app}
        aa = [a for a in p['aa'] if a['palet'] == pid and 'CTA' in a['cift']]
        out.append({'id': pid, 'ad': x['ad'], 'not': x.get('not', ''), 'tema': tema,
                    'aa': [{'tema': a['tema'], 'yuzey': a['yuzey'], 'cift': a['cift'], 'oran': a['oran'], 'esik': a['esik'], 'gecti': a['gecti'], 'on': a['on'], 'arka': a['arka']} for a in aa]})
    return out


def sayfa():
    v = json.loads((K / 'tools/kur/tek-kars.json').read_text())
    eksik = []
    for g in v['gorsel']:
        if g.get('dosya') and not (K / g['dosya'].lstrip('/')).exists(): eksik.append(g['dosya'])
        if not g.get('dosya') and not g.get('sebep'): eksik.append('sebepsiz boş hücre: ' + g['anahtar'])
    assert not eksik, eksik[:5]
    v['palet'] = palet()
    import kur_palet as kp
    # renk kuralı (şef 2 Eki 03:1x): Recla Beyni paleti, oranlar hesaptan (kâğıt #F6F4EF · koyu #1B1A17 üstünde)
    v['beyin'] = [{'hex': h, 'ad': ad, 'kagit': kp.kontrast(h, '#F6F4EF'), 'koyu': kp.kontrast(h, '#1B1A17')} for h, ad in BEYIN]
    v['kararlar'] = kararlar()
    # ONARIM 2 · S12 kural 11: metin farkı ayrı liste (tek_metin_farki.py) · kural 6 iki hâl yan yana + S5 raporu
    mf = K / 'tools/kur/metin-farki.json'
    v['metin'] = json.loads(mf.read_text()) if mf.exists() else None
    v['notlar'] = notlar(kp)
    v['galeri'] = json.loads(GALERI.read_text()) if GALERI.exists() else None
    t = (K / 'tools/kur/tek_kars.src.html').read_text(); assert t.count('__VERI__') == 1
    html = t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
    # ONARIM 1 (S1/S16): prototip katmanı (palet anahtarı · ortak çubuk + menü · şerit · Recla Beyni bandı) bu sayfada da; kaynak = tam katmanlı bir sayfa
    ref = (K / 'vaka/recla-geo/index.html').read_text(); b = ref[ref.index('<!--rc-proto-->'):ref.index('<!--/rc-proto-->') + len('<!--/rc-proto-->')]
    html = html.replace('<script src="/prototip/serit.js" defer></script>\n</body>', '</body>')
    i = html.index('</head>'); html = html[:i] + b + html[i:]
    return html


# ── ONARIM 2 · iki hâl yan yana (kural 6) + raporlar · oranlar hesaptan (kur_palet.kontrast) ──
def notlar(kp):
    k = kp.kontrast
    return [
        {'baslik': 'İkincil metin · S3 Claude iPhone ↔ PPB AA onarımı',
         'kare': [['#6E6D68', 'S3 Claude iPhone (referans)', 'çipte ' + str(k('#6E6D68', '#EDEDEC')).replace('.', ',')],
                  ['#6C6B66', 'PPB açık [TÜRETİLDİ, yalnız AA]', 'çipte ' + str(k('#6C6B66', '#EDEDEC')).replace('.', ',')],
                  ['#97958D', 'S3 Claude iPhone koyu', 'çip2de ' + str(k('#97958D', '#323232')).replace('.', ',')],
                  ['#9C9A93', 'PPB koyu [TÜRETİLDİ, yalnız AA]', 'çip2de ' + str(k('#9C9A93', '#323232')).replace('.', ',')]],
         'not': 'Claude iPhone ikincil metni çip zemininde 4,5:1 altında kalıyor; PPB bu yüzden bir ton koyu (açık) / açık (koyu). İki hâl yan yana; PPB varsayılan, S3 değeri referans.'},
        {'baslik': '/yatirimci koyu · S15 siyah ↔ S3/S16 Claude iPhone koyu',
         'kare': [['#1B1A17', 'S15 zemin (canlıdaki siyah) · varsayılan'], ['#20201F', 'kart (S3/S16)'], ['#F0EFEC', 'metin (S3/S16)'], ['#151515', 'ikinci hâl zemin (PPB koyu)']],
         'not': 'Kullanıcı 05:49 "suan simdiki yatirimci sayfasi siyah oyle kalsin": zemin #1B1A17. Kart ve metin Claude iPhone setinden. İkinci hâl: şeritte Aa › /yatirimci koyu zemini ya da ?yatirimci=claude.'},
        {'baslik': 'Recla Beyni yeşil ışığı · açık zeminde grafik kontrastı (S5 raporu)',
         'kare': [['#34C759', 'ışık · açık zemin #F9F9F7', str(k('#34C759', '#F9F9F7')).replace('.', ',') + ' (3:1 altında)'], ['#34C759', 'ışık · koyu zemin #151515', str(k('#34C759', '#151515')).replace('.', ',')]],
         'not': 'Işık yalnız grafik; aynı bilgi bandın durum satırında metin olarak yazılı (son yazım, 7 gün kayıt sayısı). Marka yeşili değişmedi; AA tablosunda gerekçeli düşen çift (palet/paletler.json).'},
        # S16-1 (1 Eki): tuval (fillText) yazıları AA tablosunda (yuzey "tuval"); kare = PPB açık/koyu, alt satır = bütün paletlerin en düşüğü
        (lambda T: {'baslik': 'Recla Beyni tuval yazıları · AA ≥ 4,5 (S16-1; fillText DOM taramasına görünmez, ölçüm tek_tuval_aa.mjs)',
         'kare': [[x['on'], ('açık · ' if x['tema'] == 'acik' else 'koyu · ') + x['cift'].split(' · ', 1)[1].split(' / ')[0], str(x['oran']).replace('.', ',')]
                  for x in T if x['palet'] == 'ppb'],
         'not': 'Açık zeminde yeşil yazı koyu yeşil #1F7A3A (PPB vurgu metni); #34C759 yalnız ışık, pil ve çizgide. Ödülsüz hâl soluk mürekkep. Altı palet × iki tema '
                + str(len(T)) + ' satır, en düşük ' + str(min(x['oran'] for x in T)).replace('.', ',') + ':1 (palet/paletler.json "aa", yuzey tuval).'})(
            [a for a in json.loads((K / 'palet/paletler.json').read_text())['aa'] if a['yuzey'] == 'tuval']),
        {'baslik': 'PPB vurgu ve onay kapısı · Recla Beyni paletinden (S16)',
         'kare': [['#1F9D45', 'işaret · açık', str(k('#1F9D45', '#F9F9F7')).replace('.', ',')], ['#34C759', 'işaret · koyu'], ['#8A5A00', 'onay kapısı · açık', str(k('#8A5A00', '#FFFFFF')).replace('.', ',')], ['#E8B45A', 'onay kapısı · koyu (/beyin altını)'], ['#C85A3A', 'P0 kiremit (ikinci hâl, palet anahtarında)']],
         'not': 'beyin.js paleti: #34C759 · #E8B45A · #E5484D · #1FA84A. Açık zeminde parlak yeşil ve altın 3:1 altında; aynı ailenin koyu tonu [TÜRETİLDİ, yalnız AA]. Kiremit #C85A3A P0 paletinde.'},
    ]


# ── Kararlar (kural 8: kullanıcının sözü birebir; kural 7: ders türevi ikinci seçenek burada) · kaynak 01-SOZ-TABLOSU.md ──
SOZ = pathlib.Path('/Users/thereader/Documents/$/Bilinc/orkestra/plan-anlik/20260929-PROTOTIP-TALIMAT-ANALIZI/01-SOZ-TABLOSU.md')
KARAR_SOZ = [  # (saat, tablo satırından birebir parça, uygulama)
    ('28 Eyl 06:47', 'Sol en üstte bizde (Claude) yerine Recla yazacak, / (Projects) yerine Sistemler yazacak / (Code) yerine Robot yazacak oraya girip Robot seçtiler se seçili robot yazacak',
     '/app çekmecesi: Recla (recla.app bağlantısı) · Sistemler · seçili robotun adı · İşler · Onay'),
    ('28 Eyl 06:47', '(Artifacts) yerine İşler gelecek / Sheduled yerine Onay konulur mu?', '/app çekmecesi: İşler · Onay'),
    ('28 Eyl 06:50', 'Son Sohbet tabirini istemiyorum, onun yerine  Aktif İşler olabilir. dersler karar versin.',
     '/app: Aktif İşler (varsayılan, her ekranda). Ders türevi ikinci seçenek yalnız bu sayfada: aşağıda.'),
    ('28 Eyl 06:35', 'Systems / Sol tarafi acinca / Systems / Robots / Tools / Claude Iphone versiyonunda ki gibi / Strategic Marketing / AI Automation / Business Mastery',
     '/app › Sistemler: Sistemler · Robotlar · Araçlar'),
    ('28 Eyl 22:34', 'select model dediğimiz yerde select system olabilir Strategic Marketing AI Automation Business Mastery Profit Systems gibi',
     '/app yazma kutusu: sistem hapı (Masters/ ölçümü)'),
    ('28 Eyl 07:03', 'sol alttan ve sag alltan acilan yere en uste iş, manage ya da işletmenin adı falan olabilir bilmiyorum',
     '/app: iş seçici çekmecede Recla\'nın altında ve sol alttaki profilde'),
]
DERS_TUREVI = {'ad': 'Ders türevi (ABC ders kararı §3) · ikinci seçenek, /app\'te kullanılmaz', 'aktif': 'Şu an çalışılanlar', 'ciktilar': 'Çıktılar', 'yeni': 'Yeni sohbet'}


def kararlar():
    tablo = SOZ.read_text() if SOZ.exists() else ''
    out = []
    for saat, soz, uyg in KARAR_SOZ:
        birebir = soz in tablo
        if tablo and not birebir: sys.exit(f'DURDU · söz tabloda birebir yok (kural 8): {soz[:60]}')
        out.append({'saat': saat, 'soz': soz, 'uyg': uyg, 'birebir': birebir})
    return {'soz': out, 'ders': DERS_TUREVI, 'kaynak': '01-SOZ-TABLOSU.md (63 söz)'}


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
    say('Recla Beyni paleti 5 kare + PPB · şablonda kırmızı vurgu etiketi 0', all(h in html for h, _ in BEYIN) and '"ppb"' in html
        and not re.search('(?i)ff' + '0033|e0' + '002e', (K / 'tools/kur/tek_kars.src.html').read_text() + pathlib.Path(__file__).read_text()))
    say('soru/onay kalıbı 0', not SORU.search(re.sub(r'<script>.*?</script>', '', html, flags=re.S)) and not SORU.search(json.dumps(v, ensure_ascii=False)))
    say('yerel dosya yolu 0', '/Users/' not in html and 'file://' not in html)
    say('eski ad 0', ('Rea' + 'der Cla' + 'ude') not in html)
    say('noindex', '<meta name="robots" content="noindex">' in html)
    g = v['kunye']['guncel']
    say('S10-1 künye: içerik (şerit) sha + dal ucu birlikte', bool(re.fullmatch(r'[0-9a-f]{7,40}', g.get('sha') or '')) and bool(re.fullmatch(r'[0-9a-f]{7,40}', g.get('dal_ucu') or '')))
    # S10-2: /app mevcut + güncel kartlarında CTA hex + beyaz yazı oranı; ölçülen öğe doygun dolgulu düğme (mürekkep hap değil)
    ra = [r for r in v['renk'] if r['yuzey'] == 'app' and r['surum'] in ('mevcut', 'guncel')]
    say('S10-2 /app mevcut + güncel CTA kareleri (8 ölçüm, ████ 0)', len(ra) == 8 and all(r.get('cta') and re.fullmatch(r'#[0-9A-F]{6}', r['cta']['bg']) and r['cta']['yazi'] == '#FFFFFF' for r in ra))
    # S10-3: renk kayıtları görünürlük sınamalı ölçümden ('elenen' alanı yeni ölçümde var) · CTA da aynı sınamayla ('gorunur')
    say('S10-3 alan + CTA aynı görünürlük sınamasıyla ölçüldü', bool(v['renk']) and all('elenen' in r and (r['cta'] is None or 'gorunur' in r['cta']) for r in v['renk']))
    gl = json.loads(GALERI.read_text()) if GALERI.exists() else {'dallar': []}
    say('S10-4 dal listesi: her dalın kartı + önizleme bağlantısı, emekli 0', bool(gl['dallar']) and all(x['dal'] in html and x['adres'] in html for x in gl['dallar']) and 'emekli' not in json.dumps(gl, ensure_ascii=False).lower())
    k = sum(1 for _, ok in bulgu if ok)
    for ad, ok in bulgu: print(('✓ ' if ok else '✗ ') + ad)
    print(f'sına: {k}/{len(bulgu)}')
    return k == len(bulgu)


if __name__ == '__main__':
    a = sys.argv[1:]
    sv = (a[a.index('--surum') + 1], a[a.index('--surum') + 2]) if '--surum' in a else None
    if '--galeri' in a: galeri_olc()
    if '--harita' in a:
        harita(sv); print('tamam · harita: /karsilastirma en üstte'); sys.exit(0)
    html = sayfa()
    ok = sina(html)
    if '--teslim' in a:
        for ad, t, ay in teslim(json.loads((K / 'tools/kur/tek-kars.json').read_text())): print(('✓ ' if t else '✗ ') + ad + ' · ' + ay); ok = ok and t
    if '--sina' in a or '--teslim' in a: sys.exit(0 if ok else 1)
    if not ok: print('DURDU · yazılan dosya 0'); sys.exit(1)
    (K / 'karsilastirma').mkdir(exist_ok=True)
    y = K / 'karsilastirma/index.html'
    if not y.exists() or y.read_text() != html: y.write_text(html)
    harita(sv)
    print('tamam · /karsilastirma', len(html), 'bayt')
