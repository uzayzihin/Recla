# Tek prototip · ONARIM 1 (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# Anayasa: Bilinc/orkestra/plan-anlik/20260929-PROTOTIP-TALIMAT-ANALIZI/03-ANAYASA.md (S1-S16 · kural 1-12 · yasaklar).
# Doğrulama bulgularını üreticilerden kapatır; basılı sayfaya elle dokunulmaz. Sıra:
#   (1) sayım kapılı metin yamaları (S2 ad: "Recla Beyni" · /pb "seçim senin" 0 · /pb titreşim kapısı)
#   (2) prototip katmanı (rc-proto) eksik sayfalara: /karsilastirma (kur_tek_kars) · /vaka/oncesi-sonrasi (birleşen dal)
#   (3) bant CSS'i (kur_beyin_her_yer.bas_blok) her sayfada tazelenir · beyin-katman verisine envanterin sistem/araç sayısı
#   (4) Gezin haritasına /robotla-konus · /ret · /vaka/oncesi-sonrasi (S6: her sayfaya ≤2 tık)
#   (5) kur_tek_app (TEK /app) · kur_tek_kars (/karsilastirma) · kur_ppb (palet + ortak çubuk + şerit + bant betiği)
# Tekrar koşturulabilir: her yama ya yeni hâli bulur (geçer) ya eskisini bir kez bulur (uygular); başka sayı = DURUR.
# python3 tools/kur/kur_tek_onarim.py [--surum SHA "29 Eyl 10:00"]
import json, pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_birlesik as kb  # noqa: E402
import kur_beyin_her_yer as bh  # noqa: E402

BAS, SON = kb.BAS, kb.SON
VERI = re.compile(r'^  var V = (.+);$', re.M)
REF = 'vaka/recla-geo/index.html'  # prototip katmanı tam olan bir sayfa (baş bloğu kaynak)


def yama(yol, eski, yeni):
    p = K / yol; s = p.read_text()
    if s.count(yeni) >= 1 and s.count(eski) == 0: return 0
    if s.count(eski) != 1: sys.exit(f'DURDU · {yol}: "{eski[:60]}" {s.count(eski)} kez (1 beklenir)')
    p.write_text(s.replace(eski, yeni)); return 1


def metin_yamalari():
    n = 0
    # S2: deneyimin adı tek (kullanıcı 28 Eyl 18:42 "recla beyni o görsel deneyimin kendisinin adı.")
    n += yama('index.html', '"kb2": "Robotların beyni: ışıklar gerçek kayıttan →"', '"kb2": "Recla Beyni: ışıklar gerçek kayıttan →"')
    n += yama('index.html', '"kb2": "The robots\' brain: lights come from real records →"', '"kb2": "Recla Brain: lights come from real records →"')
    n += yama('index.html', '<span data-i18n="kb2">Robotların beyni: ışıklar gerçek kayıttan →</span>', '<span data-i18n="kb2">Recla Beyni: ışıklar gerçek kayıttan →</span>')
    n += yama('beyin/index.html', '<h1>Robotların beyni. Her ışık gerçek bir kayıt.</h1>', '<h1>Recla Beyni. Her ışık gerçek bir kayıt.</h1>')
    # S8: /pb karşılaştırma kopyasında da seçim isteyen söz 0 (TEK /app'teki gibi "Renk")
    n += yama('pb/index.html', '<div className="kz-etiket" style=${{marginBottom: 0}}>Renk · seçim senin</div>', '<div className="kz-etiket" style=${{marginBottom: 0}}>Renk</div>')
    # S3/S6: derin bağlantıda dokunuşsuz titreşim çağrısı yok (konsol hatası 0) · /pb de
    n += yama('pb/index.html', 'const haptik = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };',
              'const haptik = (ms = 8) => { try { const u = navigator.userActivation; if (navigator.vibrate && (!u || u.hasBeenActive)) navigator.vibrate(ms); } catch (e) {} };  // ONARIM 1: dokunuş yoksa titreşim yok')
    # S2: /pb 375 bant durum satırı kesilmez (TEK /app ADIM 4 kuralı aynen; beyin-katman sığan parçayı basar)
    p = K / 'pb/index.html'; s = p.read_text()
    PB_CSS = '<style id="pb-onarim">html .bb-app .bb-durum{align-items:flex-start}html .bb-app .bb-durum i{margin-top:4px}html .bb-app .bb-durum span{white-space:normal;text-overflow:clip;overflow:hidden;display:block;height:2.8em;line-height:1.4;overflow-wrap:normal;-webkit-line-clamp:unset;line-clamp:none}</style>'
    y = re.sub(r'<style id="pb-onarim">.*?</style>', '', s, flags=re.S).replace(SON, PB_CSS + SON, 1)
    if y != s: p.write_text(y); n += 1
    return n


def proto_blok():
    s = (K / REF).read_text(); i = s.index(BAS); j = s.index(SON) + len(SON)
    return s[i:j]


def katman_ekle(yol):
    p = K / yol; s = p.read_text()
    if BAS in s: return 0
    b = proto_blok()
    # sayfanın kendi sonradan eklenmiş şerit betiği tek olsun (blokta var)
    s = s.replace('<script src="/prototip/serit.js" defer></script>\n</body>', '</body>')
    i = s.index('</head>'); p.write_text(s[:i] + b + s[i:]); return 1


def bant_css():
    css = bh.bas_blok()
    yeni = re.search(r'<style id="bb-css">.*?</style>', css, re.S).group(0)
    n = 0
    for p in sorted(K.rglob('*.html')):
        r = p.relative_to(K).as_posix()
        if r.startswith(('tools/', 'node_modules/', '.git/', 'test/')): continue
        s = p.read_text()
        if s.count('<style id="bb-css">') != 1: continue
        y = re.sub(r'<style id="bb-css">.*?</style>', lambda m: yeni, s, flags=re.S)
        if y != s: p.write_text(y); n += 1
    return n


def veri_yama(yol, f):
    p = K / yol; t = p.read_text(); m = VERI.search(t); v = json.loads(m.group(1)); f(v)
    y = t[:m.start(1)] + json.dumps(v, ensure_ascii=False, separators=(',', ':')) + t[m.end(1):]
    if y != t: p.write_text(y); return 1
    return 0


def harita_ek(v):
    site = v['harita']['site']; var = {x[1] for x in site}
    for ad, y in (('Robotla konuş', '/robotla-konus'), ('İleti tercihi', '/ret'), ('Öncesi ve sonrası: ölçülmüş işler', '/vaka/oncesi-sonrasi')):
        f1, f2 = K / (y.lstrip('/') + '.html'), K / y.lstrip('/') / 'index.html'
        if y not in var and (f1.exists() or f2.exists()): site.append([ad, y])


def envanter_ek(v):
    v['envanter'] = bh.envanter()


def kos(*a):
    r = subprocess.run([sys.executable, *a], cwd=K, capture_output=True, text=True)
    print(r.stdout.strip().splitlines()[-1] if r.stdout.strip() else '', r.stderr.strip()[-400:] if r.returncode else '')
    if r.returncode: sys.exit(f'DURDU · {a[0]} çıkış {r.returncode}\n{r.stdout[-1500:]}')


if __name__ == '__main__':
    a = sys.argv[1:]
    sv = [a[a.index('--surum') + 1], a[a.index('--surum') + 2]] if '--surum' in a else []
    print('metin yamaları', metin_yamalari())
    print('prototip katmanı eklenen', katman_ekle('vaka/oncesi-sonrasi/index.html'))
    print('bant CSS tazelenen', bant_css())
    print('beyin verisi', veri_yama('prototip/beyin-katman.js', envanter_ek), '· harita', veri_yama('prototip/serit.js', harita_ek))
    kos('tools/kur/kur_tek_app.py', *(['--surum'] + sv if sv else []))
    kos('tools/kur/kur_tek_kars.py', *(['--surum'] + sv if sv else []))
    kos('tools/kur/kur_ppb.py', *(['--surum'] + sv if sv else []))
    # sitemap lastmod = içeriğin git'te ilk göründüğü gün (kur_cerceve'nin kendi işlevi; birleşen /vaka/oncesi-sonrasi bugün değişti)
    import kur_cerceve as kc
    print('sitemap', kc.sitemap_lastmod())
    print('tamam · ONARIM 1 basıldı')
