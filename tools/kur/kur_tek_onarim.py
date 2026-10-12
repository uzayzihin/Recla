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
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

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
    # S8: /pb karşılaştırma kopyasında da seçim isteyen söz 0 (TEK /app'teki gibi "Renk") · S8-2'den sonra tabakanın kendisi yok (pb_s82)
    if 'function AkisTabaka(' in (K / 'pb/index.html').read_text():
        n += yama('pb/index.html', '<div className="kz-etiket" style=${{marginBottom: 0}}>Renk · seçim senin</div>', '<div className="kz-etiket" style=${{marginBottom: 0}}>Renk</div>')
    # S3/S6: derin bağlantıda dokunuşsuz titreşim çağrısı yok (konsol hatası 0) · /pb de
    n += yama('pb/index.html', 'const haptik = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };',
              'const haptik = (ms = 8) => { try { const u = navigator.userActivation; if (navigator.vibrate && (!u || u.hasBeenActive)) navigator.vibrate(ms); } catch (e) {} };  // ONARIM 1: dokunuş yoksa titreşim yok')
    # S2: /pb 375 bant durum satırı kesilmez (TEK /app ADIM 4 kuralı aynen; beyin-katman sığan parçayı basar)
    p = K / 'pb/index.html'; s = p.read_text()
    PB_CSS = '<style id="pb-onarim">html .bb-app .bb-durum{align-items:flex-start}html .bb-app .bb-durum i{margin-top:4px}html .bb-app .bb-durum span{white-space:normal;text-overflow:clip;overflow:hidden;display:block;height:2.8em;line-height:1.4;overflow-wrap:normal;-webkit-line-clamp:unset;line-clamp:none}</style>'
    y = s if s.count(PB_CSS) == 1 else re.sub(r'<style id="pb-onarim">.*?</style>', '', s, flags=re.S).replace(SON, PB_CSS + SON, 1)  # ONARIM 2: yerindeyse dokunma (tekrar koşu 0)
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



# ══ ONARIM 2 (29 Eyl · ikinci doğrulama turu) ══════════════════════════════════════════════════════════════════════════
# K59b (ders kararı 20260929-K59-ISIM-METINLERI-KARAR.md · kullanıcı 29 Eyl 02:44 form cevabı "Müşteri sayfasından çıksın (Recommended)"):
#   iç unvan ve imge müşteri sayfasından çıkar: şef → lider robot (EN chief → lead robot, /app ve /robots'taki 'lider robot' ile tek ad) ·
#   ordu/army → ekip/team · komutan/commander → lider robot. Kullanıcının 25 Eyl 23:23 "GEO ordusu kostur" sözü iç ad olarak kalır; canlıdaki
#   eski metin /karsilastirma › Metin farkı'nda yan yana (kural 6). Ders kaynak adları (ör. "Command Your Subagents Army") birebir kalır.
K59B_SAYFA = ['robots.html', 'vaka/recla-geo/index.html', 'vaka/danismanlik-gorunurluk/index.html', 'vaka/supervise-geo/index.html',
              'recla/working-robots.html', 'supervise/working-robots.html']
K59B_OZEL = [  # önce özel kalıplar (anlam korunur), sonra genel ek çekimleri
    ("lider robot Recla'nın ayrı denetçisinin", "Recla'nın ayrı denetçisinin"),  # ONARIM 2 ara hâli (açıklama 165 harf) → 150-160
    ('bugün şef, yani işleri dağıtan lider robot Recla görevlendiriyor', 'bugün işleri dağıtan lider robot Recla görevlendiriyor'),
    ('Recla, yani şef,', 'Recla, yani lider robot,'),
    ('Recla şefin konuşmasından', "lider robot Recla'nın konuşmasından"),
    ('Recla şefinin', "Recla'nın"),  # /robots/organizasyon/log açıklaması 150-160 harf sınırında kalır
    ('adlı 22 · ordu 5 ·', 'adlı 22 · GEO ekibi 5 ·'),
    ('içerik ordusu', 'içerik ekibi'), ('İçerik ordusu', 'İçerik ekibi'),  # tek tam (3 Eki): canlının /robots + içerik günlüğü
    ('Robot ordusunun bedeni', 'Robot ekibinin bedeni'),
    ('GEO ordusunun', 'GEO ekibinin'), ('GEO ordusu', 'GEO ekibi'),
    ('Ordu: GEO Robotu ve asistan robotları', 'Ekip: GEO Robotu ve asistan robotları'),
    ('bir robot ordusuyla yapılıyor; ordu burada', 'bir robot ekibiyle yapılıyor; ekip burada'),
    ('Ordu düzeni', 'Ekip düzeni'), ('ordu kurulmadan', 'ekip kurulmadan'), ('Ordudan önce', 'Ekipten önce'),
    ('Komutan ölçer', 'Lider robot ölçer'), ('bir komutan robot işi böler', 'bir lider robot işi böler'),
    ('Komutan GEO Robotu;', 'Lider robot GEO Robotu;'), ('GEO Robotu · komutan', 'GEO Robotu · lider robot'),
    ('5 in the army', '5 in the GEO team'), ('The GEO army', 'The GEO robot team'), ('of the GEO army', 'of the GEO robot team'),
    ('with the GEO army', 'with the GEO robot team'), ('The army structure', 'The team structure'), ('before the army existed', 'before the team existed'),
    ('Done before the army', 'Done before the team'), ('The army: the GEO Robot', 'The team: the GEO Robot'),
    ('a robot army; the army here means', 'a robot team; the team here means'),
    ('a commander robot splits', 'a lead robot splits'), ('The commander is the GEO Robot', 'The lead robot is the GEO Robot'),
    ('GEO Robot · commander', 'GEO Robot · lead robot'), ('The commander measures', 'The lead robot measures'),
    ("Recla chief's", "Recla lead robot's"), ("the chief's", "the lead robot's"), ("chief's brief", "lead robot's brief"), ('by the chief', 'by the lead robot'), ('Recla · chief', 'Recla · lead robot'),
]
_H = 'A-Za-zÇĞİÖŞÜçğıöşü0-9_'
K59B_GENEL = [(r'(?<![%s])şefinin(?![%s])' % (_H, _H), 'lider robotunun'), (r'(?<![%s])şefe(?![%s])' % (_H, _H), 'lider robota'),
              (r'(?<![%s])şefi(?![%s])' % (_H, _H), 'lider robotu'), (r'(?<![%s])şefin(?![%s])' % (_H, _H), 'lider robotun'),
              (r'(?<![%s])Şefin(?![%s])' % (_H, _H), 'Lider robotun'), (r'(?<![%s])şef(?![%s])' % (_H, _H), 'lider robot'),
              (r'(?<![%s])Şef(?![%s])' % (_H, _H), 'Lider robot')]
K59B_KALAN = [r'(?<![%s"\-])[Oo]rdu(?:su|sunun|suyla|dan|nun)?(?![%s"])' % (_H, _H), r'[Kk]omutan', r'\b[Cc]ommander', r'\b[Cc]hief\b',
              r'(?<![%s])[Şş]ef(?:in|inin|i|e)?(?![%s])' % (_H, _H), r'\b[Aa]rmy\b(?<!Subagents Army)(?!\.mjs)']  # army.mjs = araç dosya adı (kadro araç listesi)


def k59b():
    yollar = K59B_SAYFA + sorted(x.relative_to(K).as_posix() for x in K.glob('robots/**/*.html'))
    n = 0
    for yol in yollar:
        p = K / yol
        if not p.exists(): continue
        s = p.read_text(); y = s
        for a, b in K59B_OZEL: y = y.replace(a, b)
        for a, b in K59B_GENEL: y = re.sub(a, b, y)
        kalan = []
        for k in K59B_KALAN:
            for m in re.finditer(k, y):
                if 'Subagents Army' in y[max(0, m.start() - 12):m.end()]: continue
                kalan.append(y[max(0, m.start() - 30):m.end() + 20])
        if kalan: sys.exit(f'DURDU · K59b {yol}: kalan {len(kalan)} · {kalan[:3]}')
        if y != s: p.write_text(y); n += 1
    return n


def yatirimci_alt():
    # S15 (05:49 "suan simdiki yatirimci sayfasi siyah oyle kalsin" · 16:47 yalnız menü eklendi): canlıda alt bilgi yok; prototipte R4'ün
    #   eklediği ortak alt bilgi (SİTE · RECLA · ŞİRKET · YASAL) çıkar. Sayım kapısı: 1 bulunur ya da 0 (zaten çıkmış)
    p = K22.yol(K, 'yatirimci.html'); s = p.read_text()
    m = re.findall(r'<footer class="alt-bilgi site-alt">.*?</footer>', s, re.S)
    if not m: return 0
    if len(m) != 1: sys.exit(f'DURDU · yatirimci alt bilgi {len(m)}')
    p.write_text(s.replace(m[0], '', 1)); return 1


PB_CSS2 = ('<style id="pb-onarim2">html body{display:flex;flex-direction:column}#kok button,#kok [role=button]{min-width:44px;min-height:44px}'
           '#kok :is(.karsila img,.bos img,.kz-robot){animation-iteration-count:2!important}#kok .cip .yesil-nokta{animation-iteration-count:3!important}'
           '#kok ::placeholder{color:color-mix(in srgb,var(--etiket) 62%,var(--kart))!important;opacity:1}#kok textarea{min-height:44px;box-sizing:border-box}'
           '#kok :is(a,button,summary,select,textarea,input:not([type=hidden]),[role=button],[role=switch],label):active{opacity:.62}#kok :is(button,[role=button]):active{transform:scale(.97)}</style>')


def pb_onarim2():
    import kur_tek_app as ta
    n = 0
    # /pb: S3 44 px (41×41 düğmeler) · kural 12 sonsuz animasyon 0 (suzul · canli) · S6 geniş ekranda menü tuşu sitedeki yerinde
    p = K / 'pb/index.html'; s = p.read_text()
    ek = PB_CSS2 + '<style id="pb-app-ust">' + ta.APP_UST_CSS + '</style>'
    y = s if s.count(ek) == 1 else re.sub(r'<style id="pb-(?:onarim2|app-ust)">.*?</style>', '', s, flags=re.S).replace(SON, ek + SON, 1)
    kd = '<div id="kok"></div>'
    if y.count(ta.APP_UST + kd) != 1:
        y = re.sub(r'<header class="app-ust">.*?</script>\n', '', y, flags=re.S)
        assert y.count(kd) == 1, 'pb kok'
        y = y.replace(kd, ta.APP_UST + kd, 1)
    if 'window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>' not in y:
        assert y.count('return h`<${UI.Provider} value=${ui}>') == 1, 'pb UI.Provider'
        y = y.replace('return h`<${UI.Provider} value=${ui}>', 'window.__rcApp = ui; return h`<${UI.Provider} value=${ui}>', 1)
    if y != s: p.write_text(y); n += 1
    # /pb/karsilastirma: S3 gövde 17 px (16 px idi)
    p = K / 'pb/karsilastirma/index.html'; s = p.read_text()
    ek = '<style id="pbk-onarim2">html body{font-size:17px!important;line-height:1.6}</style>'
    y = s if s.count(ek) == 1 else re.sub(r'<style id="pbk-onarim2">.*?</style>', '', s, flags=re.S).replace(SON, ek + SON, 1)
    if y != s: p.write_text(y); n += 1
    return n


# S5 CLS ≤ 0,1 (Lighthouse mobil /karsilastirma 0,1098 ölçüldü): başlığı olmayan sayfada ortak çubuk DOMContentLoaded'da gövdenin başına
#   giriyor, bütün <main>'i aşağı itiyordu. Çubuğun yeri basılı sayfada durur (boş <header class="ust ust-menu">: CSS 72 px + 28 px ayırır,
#   pb2_site.src.js cubukKur yerinde doldurur) → ilk boyamada yer hazır, kayma 0. Yer <main>'in başı. /karsilastirma: tek_kars.src.html.
BAS_YER = '<header class="ust ust-menu pb2-yer" aria-label="Recla"></header>'
BASLIKSIZ = ['isletme-test.html', 'palet/index.html', 'pb/karsilastirma/index.html', 'randevu.html']


def baslik_yeri():
    n = 0
    for yol in BASLIKSIZ:
        p = K / yol; s = p.read_text()
        if BAS_YER in s: continue
        m = re.findall(r'<main[^>]*>', s); assert len(m) == 1, yol  # sayfanın sütununda, öteki sayfalar gibi (bant da başlığın altına girer)
        p.write_text(s.replace(m[0], m[0] + BAS_YER, 1)); n += 1
    return n


def bas_js():
    # S1: /beyin'de de Recla Beyni bandı (baş gözlemcisi; kur_beyin_her_yer.BAS_JS) · her sayfanın satır içi kopyası aynı
    eski, yeni = 'if(y==="/"||y==="/beyin")t=null;', 'if(y==="/")t=null;'
    n = 0
    for p in sorted(K.rglob('*.html')):
        r = p.relative_to(K).as_posix()
        if r.startswith(('tools/', 'node_modules/', '.git/', 'test/')): continue
        s = p.read_text()
        if eski in s: p.write_text(s.replace(eski, yeni)); n += 1
    return n


def yasak5():
    # yasak 5: 25 Eyl logo işindeki söz (Y5, aşağıda parçalı: dönüştürücü sözü tanımlamak zorunda, kendi kaynağında geçmez) renk gerekçesi
    #   olarak kod yorumunda durmaz (icon.svg:2 · sw.js:17)
    Y5 = 'site vurgu' + 'suna dok' + 'unma'
    n = 0
    p = K / 'icon.svg'; s = p.read_text()
    y = s.replace('Renk C85A3A = site vurgusu ve başlık üçgeni (kullanıcı 25 Eyl 19:39 "' + Y5 + '"; kaynak marka/recla-ucgen-1024.svg).',
                  'Renk C85A3A = başlık üçgeniyle aynı site işareti (P0 paleti; kaynak marka/recla-ucgen-1024.svg). Biçim: kullanıcı 28 Eyl 00:04 "Recla nın logosu bizim üçgen var ya yatay üçgen o olacak". Prototipte renk palet anahtarında (P0 · PPB · #FF0033).')
    if y != s:
        p.write_text(y); n += 1
        import kur_logo; kur_logo.kayit_yaz(str(K))
    p = K / 'sw.js'; s = p.read_text()
    a = '// 28 Eyl 00:0x "logo = yatay üçgen", renk 25 Eyl 19:39 "' + Y5 + '"). Sürüm'
    b = '// 28 Eyl 00:04 "logo = yatay üçgen"; renk başlık üçgeniyle aynı P0 site işareti). Sürüm'
    if a in s: p.write_text(s.replace(a, b)); n += 1
    for yol in ('icon.svg', 'sw.js'):
        if Y5 in (K / yol).read_text(): sys.exit(f'DURDU · yasak 5 {yol}')
    return n


# S8-2 deneme 2 (doğrulayıcı d1 çürüttü: /pb 1280 açık+koyu sol panelde "Akışı ve rengi seç" + A/B/C + #FF0033 | Mevcut /app düğme kümesi):
#   /pb sol panelinde seçim isteyen cümle ve renk düğmeleri yok (A/B/C satırı kur_tek_app.S82_YAMA'da, iki sayfada ortak). /pb'nin şeridinde
#   Senaryo seçici yok (karşılaştırma kopyası): akış Gezin haritasında ve derin bağlantıda (#a · #b · #c), renk derin bağlantıda (-ff · -mevcut).
S82_PB_YAMA = [
    ('        <span>Prototip 4 · Prototip 3 tabanı. Akışı ve rengi seç; telefondan açınca tam ekran çalışır.</span>\n'
     '        <div className="palet-dugmeler">\n'
     '          <button aria-pressed=${palet === "ff"} onClick=${() => paletDegis("ff")}><i style=${{background: "#FF0033"}}></i>#FF0033</button>\n'
     '          <button aria-pressed=${palet === "mevcut"} onClick=${() => paletDegis("mevcut")}><i style=${{background: "#AE1B39"}}></i>Mevcut /app</button></div>\n',
     '        <span>Prototip 4 · Prototip 3 tabanı. Akış (A · B · C) üst şeritteki Gezin haritasında; adresle de açılır: #a · #b · #c, renk #a-ff · #a-mevcut. Telefondan açınca tam ekran çalışır.</span>\n'),
]


def pb_s82():
    """S8-2 (SONUC S8 · dogrula:gezinme:3[3] · dogrula:dil-her-yer:3[8] · anayasa yasak 1 · kural 6): /pb karşılaştırma kopyasında da
    "Prototip · akış ve renk" tabakası yok (375 ve 430'da açılışta kendiliğinden çıkıyordu). TEK /app'le aynı yamalar (kur_tek_app.S82_YAMA)
    + tabaka işlevi yerine şeridin Gezin haritasını açan gezinAc (tek_app.src.js AKIS) + sol panelde seçim kümesi 0 (S82_PB_YAMA).
    Tekrar koşu 0; başka sayı = DURUR. Ölçüm: tek_app_akis.mjs"""
    import kur_tek_app as ta
    n = 0
    p = K / 'pb/index.html'; s = p.read_text()
    AK = ta.parcalar()['AKIS']
    m = list(re.finditer(r'^function AkisTabaka\(\{akis, palet, sec\}\) \{\n.*?\n\}\n', s, re.S | re.M))
    if m:
        if len(m) != 1 or 'Bu akışı başlat' not in m[0].group(0): sys.exit(f'DURDU · /pb AkisTabaka {len(m)}')
        p.write_text(s[:m[0].start()] + AK + s[m[0].end():]); n += 1
    else:  # basılmış: blok (S8-2 yorumu → Prototip 4 başlığı) kaynaktakiyle aynı olmalı, değilse tazelenir
        m = list(re.finditer(r'^// S8-2 \(SONUC S8 · dogrula:gezinme.*?\n\n?(?=// ── Prototip 4 · eksiksiz gezinme)', s, re.S | re.M))
        if len(m) != 1: sys.exit(f'DURDU · /pb: ne AkisTabaka ne S8-2 bloğu ({len(m)})')
        if m[0].group(0) != AK + '\n': p.write_text(s[:m[0].start()] + AK + '\n' + s[m[0].end():]); n += 1
    for a, b in ta.S82_YAMA + S82_PB_YAMA: n += yama('pb/index.html', a, b)
    s = p.read_text()
    for x in ('AkisTabaka', 'Bu akışı başlat', 'if (akisSor)', 'prototip: akisAc', '<div className="akis-dugmeler">', '<div className="palet-dugmeler">', 'Akışı ve rengi seç'):
        if x in s: sys.exit(f'DURDU · /pb S8-2 kalan: {x}')
    return n

# S6-2 (SONUC S6 · dogrula:gezinme:3[1] · anayasa S6 "her yerde her yeri gezebilmeliyim" · S13 "Recla nın logosu bizim üçgen … yatay üçgen"):
#   /pb karşılaştırma kopyası P4 v2 gövdesinde kaldı: (a) ana ekran üst çubuğu düz "Recla" yazısı, üçgen yok → 375'te üst çubuk logosu 0 (geniş
#   ekran çubuğu .app-ust 640 px altında gizli), 1280'de cihaz çubuğunda 0 · (b) çekmecenin başı iş seçici + Ara; "Recla → /" satırı yalnız TEK
#   /app'e basılmıştı (kur_tek_app govde_yamala (1)) → recla.app'e yalnız Gezin ile gidiliyordu. Onarım P/app'in aynısı: çekmecenin en üstünde
#   yatay üçgen + Recla bağlantısı (href="/") ve Ara, altında iş seçici · ana ekran başlığında .nb-ad üçgeni. İşaretleme kur_tek_app'in
#   parçalarından (ARA · UCGEN_YATAY), CSS tek_app.src.css'teki aynı kurallardan okunur: iki sayfa ayrışmaz. Metin eklenmez (başlık yine "Recla").
#   Tekrar koşu 0; başka sayı = DURUR. Ölçüm: tek_pb_gezin.mjs (375 · 1280 · 1440 × açık/koyu, /pb ve /app; çekmece tarifi dahil).
S62_SECICI = ('.cm-ust', '.cm-marka', '.cm-marka svg', '.cm-is', 'a.cm-marka', 'a.cm-marka:active', '.nb-ad', '.nb-ad::before')
S62_ESKI_BAS = '    <div style=${{display: "flex", alignItems: "center", gap: 6, padding: "2px 12px 12px 16px"}}>\n'
# S6-2 deneme 2 (doğrulayıcı çürüttü): çekmecenin başı değişince çekmeceyi tarif eden metinler yanlış kaldı. /pb 1280 ve üstünde sol panelde
#   (.yan-not) "Sol üstteki ≡ → en üstte iş seçici" yazıyordu; ölçülen çekmecede en üstte Recla, iş seçici onun altında. P/app aynı değişiklikte
#   (kur_tek_app govde_yamala (1) + KARARLAR_ONARIM) bu tarifleri düzeltmişti; /pb aynı üç tarifi P/app'in metniyle alır (yeni söz yok, kapı:
#   'yeni' P/app'te birebir var, 'eski' P/app'te 0). (1) geniş ekran sol panel · (2) A senaryosu tanımı (AKIS.a) · (3) Daha › Tasarım kararları başlığı.
S62_TARIF = (
    ('<li>Sol üstteki ≡ → en üstte iş seçici. Sol alttaki profil de aynı listeyi açar.</li>',
     '<li>Sol üstteki ≡ → en üstte Recla, altında iş seçici. Sol alttaki profil de aynı listeyi açar.</li>'),
    ('İş seçici sol menünün en üstünde.", kisi: "Yusuf"', 'İş seçici menüde Recla\'nın hemen altında.", kisi: "Yusuf"'),
    ('\n  ["İş seçici sol menünün en üstünde", "', '\n  ["İş seçici menüde Recla\'nın altında", "'),
)


def s62_css():
    css = re.sub(r'/\*.*?\*/', '', (K / 'tools/kur/tek_app.src.css').read_text(), flags=re.S)
    out = []
    for sec in S62_SECICI:
        m = re.findall(r'(?m)^' + re.escape(sec) + r'\{[^{}]*\}', css)
        if len(m) != 1: sys.exit(f'DURDU · S6-2 tek_app.src.css "{sec}" {len(m)} kural (1 beklenir)')
        out.append(m[0])
    return '<style id="pb-s62">' + ''.join(out) + '</style>'


def pb_s62():
    import kur_tek_app as ta
    ust = ('    <div className="cm-ust"><a className="cm-marka" href="/" aria-label="Recla · recla.app ana sayfa" tabIndex=${t}>' + ta.UCGEN_YATAY
           + 'Recla</a>\n      ' + ta.ARA + '</div>\n    <div className="cm-is">')
    son = '\n      ' + ta.ARA + '</div>\n    <nav>'
    n = 0
    p = K / 'pb/index.html'; s = p.read_text(); y = s
    # (b) çekmecenin başı: Recla → / + Ara, altında iş seçici (P/app'le aynı sıra)
    if y.count(S62_ESKI_BAS) == 1:
        i = y.index(S62_ESKI_BAS); j = y.index(son, i); dug = y[i + len(S62_ESKI_BAS):j]
        if not (dug.startswith('      <button className="is-dugme"') and dug.endswith('</button>') and dug.count('className="is-dugme"') == 1):
            sys.exit('DURDU · S6-2 /pb çekmece başı beklenen iş seçici değil')
        y = y[:i] + ust + '\n' + dug + '</div>\n    <nav>' + y[j + len(son):]
    elif y.count(ust) != 1 or S62_ESKI_BAS in y:
        sys.exit(f'DURDU · S6-2 /pb çekmece başı: eski {y.count(S62_ESKI_BAS)} · yeni {y.count(ust)}')
    # (a) ana ekran üst çubuğu: "Recla" başlığında yatay üçgen (P/app .nb-ad)
    ea, ya = 'return h`<${Sayfa} baslik="Recla" sinif="ana-ekran"', 'return h`<${Sayfa} baslik=${h`<span className="nb-ad">Recla</span>`} sinif="ana-ekran"'
    if y.count(ea) == 1 and y.count(ya) == 0: y = y.replace(ea, ya)
    elif not (y.count(ea) == 0 and y.count(ya) == 1): sys.exit(f'DURDU · S6-2 /pb ana ekran başlığı: eski {y.count(ea)} · yeni {y.count(ya)}')
    ek = s62_css()
    if y.count(ek) != 1: y = re.sub(r'<style id="pb-s62">.*?</style>', '', y, flags=re.S).replace(SON, ek + SON, 1)
    # (c) çekmeceyi tarif eden metinler P/app'teki gibi (yeni çekmece sırası: en üstte Recla, altında iş seçici)
    app = (K / 'app/index.html').read_text()
    for eski, yeni in S62_TARIF:
        if app.count(yeni) < 1 or app.count(eski) != 0: sys.exit(f'DURDU · S6-2 tarif P/app\'te değil: {yeni[:60]!r} {app.count(yeni)} · eski {app.count(eski)}')
        if y.count(eski) == 1 and y.count(yeni) == 0: y = y.replace(eski, yeni)
        elif not (y.count(eski) == 0 and y.count(yeni) == 1): sys.exit(f'DURDU · S6-2 /pb tarif: eski {y.count(eski)} · yeni {y.count(yeni)} · {yeni[:60]!r}')
    if y != s: p.write_text(y); n += 1
    # kapı: /pb çekmece başı P/app'inkiyle bayt aynı (iki sayfa ayrışmaz) · üçgen hem çekmecede hem başlıkta · tarifler P/app metniyle
    if app.count(ust) != 1: sys.exit(f'DURDU · S6-2 P/app çekmece başı {app.count(ust)} (kur_tek_app değişmiş: bu yama da güncellenmeli)')
    y = p.read_text()
    for x in (ust, ya, ek) + tuple(t[1] for t in S62_TARIF):
        if y.count(x) != 1: sys.exit(f'DURDU · S6-2 /pb kalan: {x[:60]!r} {y.count(x)}')
    for x in (t[0] for t in S62_TARIF):
        if x in y: sys.exit(f'DURDU · S6-2 /pb eski tarif kaldı: {x[:60]!r}')
    return n


# S3-4 (liste35 · SONUC S3 · dogrula:app-kullanici:3[2] · dogrula:dil-her-yer:3[12] · anayasa S3 "claude iphone gibi yazi karakteri ve
#   olceklendirmesi"): /pb'de görünür her dokunma hedefi ≥ 44×44 CSS px, karşılama sorusu (h1) P/app'teki ölçekte (375: 30 px · 1280: 40 px).
#   Kök neden (ölçüldü, tek_pb_hedef.mjs): Onarım 2'nin 44 px kuralı (PB_CSS2 #kok button) 37a40b3'te de yerindeydi; 12 hedef 40,9×40,9 çıktı
#   çünkü o uçta ilk açılışta "Prototip · akış ve renk" tabakası açılıyor, arkadaki ekran .ekranlar.arkada scale(.93) ile küçülüyordu
#   (44 × 0,93 = 40,9). S8-2 (9549f5a1) tabakayı kaldırdı → ilk açılışta 12 hedef 44. d4d3eaf9'da kalan: h1 28 px (sayfanın kendi .karsila h1
#   kuralı; P/app'te tek_app.src.css:135 clamp) · 1280'de geniş ekran çubuğunun "Recla · satış robotu" bağlantısı 40,8 px yüksek · alt ekranlarda
#   arama girdisi 24 px (44 px kutunun içinde), form girdisi 26 px (56 px satırın içinde), anahtar (role=switch) 51×31 px.
#   Onarım yalnız /pb'ye <style id="pb-s34">. Blok sayfanın kendi CSS'inden ÖNCE basılı (rc-proto): eşit özgüllükte sayfa kazanır, bu yüzden
#   seçiciler html / #kok önekli. h1 kuralı tek_app.src.css'ten okunur (iki sayfa ayrışmaz). Hedefler görünüşü değiştirmeden büyür: eşit eksi
#   kenar boşluğu (dizilim aynı, Aa ölçeğinde de: artan iç boşluk = eksi dış boşluk), anahtarın izi saydam kenarla (görünen 51×31, dokunma
#   51×45; kenar 7 px: 6,5 px kenar cihaz pikseline 6'ya yuvarlanıp 43 ölçüldü; iç köşe yarıçapı 16 px kalır). Metin değişikliği 0. Tekrar koşu 0; başka sayı = DURUR. Ölçüm: tek_pb_hedef.mjs.
#   Bedel (ölçüldü, yazılı): 1280×812'de cihaz çerçevesinde karşılama bandı 174 px (üst çubuk altı → yazma kutusu); robot 76 px + 40 px h1 sığmaz,
#   h1'in 4/5 satır parçası yazma kutusunun altında kalır (28 px'te 0/4 idi). P/app aynı görünümde 5/5, 1280×900 ve 1440×900'de 4/5 örtülü;
#   /pb 1280×900 ve 1440×900'de 0/5. Ölçüt 1280'de 40 px istiyor; kutu (S4) ve ölçek (S3) başka maddelerin kararı, değiştirilmedi.
S34_HEDEF = ('html .app-ust .orta{min-height:44px;justify-content:center}'
             '#kok .arama input{align-self:stretch}'
             '#kok .kz-girdi input:not([type=file]){padding-block:11px;margin-block:-9px}'
             '#kok .anahtar[role=switch]{box-sizing:content-box;border-block:7px solid transparent;margin-block:-7px;background-clip:padding-box;border-radius:16px/23px}')
# CSS'in bağlandığı işaretleme /pb'de var olmalı (ölü kural yazılmaz)
S34_ISARET = ('<header class="app-ust">', '<a class="orta" href="/"', 'className="arama"', 'className="kz-girdi"', '<span role="switch" className="anahtar"', '<div className="karsila')
# S3-4 deneme 2 (bağımsız doğrulayıcı çürüttü, bbc2dae4): alt tabakanın sürükleme tutamağı (div.tutamak) 375'te 359×13, 1280'de 393×13 px.
#   Düğme rolü yok, yalnız React onPointerDown/Move/Up bağlı: standart seçiciyle (a, button, [role]…) ölçen tek_pb_hedef.mjs onu görmüyordu
#   (ölçüm kör noktası; ölçüm artık React olay bağlarını ve imleci de hedef sayar). Aynı genişletilmiş ölçüm /pb'de açılan iki prototip
#   katmanında da 44 altı buldu: şeridin Gezin haritası (bağlantılar 36 px, "Sayfa ara" 40, "Kapat" 40; /pb'nin kendi Daha › "Prototip: akış ve
#   renk" satırı da bu haritayı açar, S8-2) ve Aa paneli ("Yazı boyutu" etiketi 88×20, "Uzun satırları kaydır" anahtarı 51×31).
#   Onarım yine yalnız /pb'nin pb-s34 bloğunda (şerit ortak dosyası serit.src.js 83 sayfada; ona dokunulmadı, öteki sayfalar bu maddenin dışı):
#   · tutamak 44 px: alt iç boşluk +31, alt dış boşluk −31 (başlık satırı yerinde, çubuk yerinde), iki yandan %25 içeride. Başlık satırının
#     sağındaki "Bitti" (sağdan ≤55 px, Aa 1,25'te de) tutamağın altında kalmaz; tutamak başlık yazısının üstüne biner (saydam, yazı görünür):
#     başlıktan tutup sürüklemek tabakayı indirir (iPhone tabakası gibi). z-index 1: başlık satırı sonra gelen kardeş, yoksa isabeti o alırdı.
#   · Gezin haritası: bağlantı, arama ve Kapat en az 44 px (satırlar 8 px uzar; harita kaydırılır).
#   · Aa paneli: etiket 12 px iç boşluk + 12 px eksi dış boşluk (satır aynı), anahtar /pb'deki anahtarla aynı saydam kenar (görünen 51×31,
#     dokunma 51×45; yarıçap 15,5/22,5 → iç köşe 15,5 = eski hap). :checked kuralı background kısaltmasıyla kırpmayı sıfırlar: ayrı satır.
#   Şerit kuralları eşit özgüllükte sonra basılan şerit stiline yenilir: html önekli. Kaynak kurallar serit.src.js'te yoksa DURUR.
S34_TUTAMAK = '#kok .tutamak{position:relative;z-index:1;padding-bottom:33px;margin:0 25% -31px}'
S34_SERIT = ('html #rc-harita li a,html #rc-harita input,html #rc-harita .rc-kapat{min-height:44px}'
             'html #rc-gorunum .rc-g-boyut>label{display:inline-block;padding-block:12px;margin-block:-12px}'
             'html #rc-gorunum .rc-g-anahtar{box-sizing:content-box;border-block:7px solid transparent;margin-block:-7px;background-clip:padding-box;border-radius:15.5px/22.5px}'
             'html #rc-gorunum .rc-g-anahtar:checked{background-clip:padding-box}')
# tutamak geometrisi bu işaretlemeye bağlı: çubuk 6+5+2 px, başlık satırı [boş · başlık · Bitti]
S34_ISARET2 = ('.tutamak{padding:6px 0 2px;display:grid;place-items:center;touch-action:none;cursor:grab}',
               '.tutamak i{width:36px;height:5px;border-radius:3px;background:var(--etiket3)}',
               '<div className="tutamak" onPointerDown=${tDown} onPointerMove=${tMove} onPointerUp=${tUp} onPointerCancel=${tUp}><i></i></div>\n'
               '          <div className="tabaka-bas"><span></span><b>${tabaka.baslik}</b><span style=${{justifySelf: "end"}}><button className="nav-dugme" onClick=${tabakaKapat}>Bitti</button></span></div>',
               '.tabaka-bas{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:4px 8px 8px}')
S34_SERIT_ISARET = ('"#rc-harita li a{display:flex;align-items:center;min-height:36px;', '"#rc-harita input{flex:1 1 220px;min-height:40px;',
                    '"#rc-harita .rc-kapat{min-height:40px;', '<div class="rc-g-satir rc-g-boyut"><label for="rc-g-olcek">Yazı boyutu</label>',
                    '#rc-gorunum .rc-g-boyut{display:block;padding:12px 0 10px}', '#rc-gorunum *{box-sizing:border-box;',
                    '#rc-gorunum .rc-g-anahtar{-webkit-appearance:none;appearance:none;flex:none;position:relative;width:51px;height:31px;border-radius:99px;',
                    '#rc-gorunum .rc-g-anahtar:checked{background:#34C759}', "#rc-gorunum .rc-g-anahtar::after{content:'';position:absolute;top:2px;left:2px;")


def s34_css():
    css = re.sub(r'/\*.*?\*/', '', (K / 'tools/kur/tek_app.src.css').read_text(), flags=re.S)
    m = re.findall(r'(?m)^\.karsila h1\{([^{}]*)\}', css)
    if len(m) != 1 or 'clamp(30px' not in m[0]: sys.exit(f'DURDU · S3-4 tek_app.src.css ".karsila h1" {len(m)} kural (1, clamp(30px…) beklenir)')
    return '<style id="pb-s34">html .karsila h1{' + m[0] + '}' + S34_HEDEF + S34_TUTAMAK + S34_SERIT + '</style>'


def pb_s34():
    p = K / 'pb/index.html'; s = p.read_text()
    for x in S34_ISARET:
        if x not in s: sys.exit(f'DURDU · S3-4 /pb işaretleme yok: {x!r}')
    for x in S34_ISARET2:
        if s.count(x) != 1: sys.exit(f'DURDU · S3-4 /pb tutamak işaretlemesi {s.count(x)} (1 beklenir): {x[:70]!r}')
    sr = (K / 'tools/kur/serit.src.js').read_text()
    for x in S34_SERIT_ISARET:
        if sr.count(x) != 1: sys.exit(f'DURDU · S3-4 serit.src.js kural {sr.count(x)} (1 beklenir): {x[:70]!r}')
    ek = s34_css()
    y = s if s.count(ek) == 1 else re.sub(r'<style id="pb-s34">.*?</style>', '', s, flags=re.S).replace(SON, ek + SON, 1)
    if y.count(ek) != 1 or y.count('<style id="pb-s34">') != 1 or y.index(ek) > y.index(SON): sys.exit('DURDU · S3-4 /pb blok 1 değil ya da rc-proto dışında')
    if y != s: p.write_text(y); return 1
    return 0


# S4-1 (liste35 · SONUC S4 · dogrula:dil-her-yer:3[13] · dogrula:app-kullanici:3[2] · yasak 4 "Aktif İşler" → "Sohbetler" · kural 7)
#   Söz (01-SOZ-TABLOSU #29, 28 Eyl 06:50, birebir): "Son Sohbet tabirini istemiyorum, onun yerine  Aktif İşler olabilir. dersler karar versin."
#   /pb karşılaştırma kopyasında görünür
#   "Sohbetler" 0, yerinde kullanıcının adı. P/app bunu kur_tek_app govde_yamala (1)'de ETIKET.aktif ile yapmıştı; /pb'de ETIKET yok, ad
#   P/app'in ETIKET_SEN.aktif değerinden okunur (iki sayfa ayrışmaz). Yerler (ölçüldü, 33496cbf): ana ekran grup başlığı · çekmece
#   "Sohbetler Tümü" · #a-sohbetler başlığı · Ara'da ekran kısayolu ve sonuç grubu · Tasarım kararları'nda kullanıcının adını türetmeyle ezen
#   satır ('"Aktif İşler" yerine "Sohbetler"', [TÜRETİLDİ]; kural 7) → P/app'teki satır birebir. Gezin haritasındaki /pb etiketi zaten
#   "Aktif İşler" (serit.src.js: x[1] === "a-sohbetler"). Adres (#a-sohbetler) ve kod tanımlayıcıları (useSohbetler, tur: "sohbetler")
#   görünür metin değil, değişmez: eski bağlantılar kırılmaz. Yeni söz yok. Tekrar koşu 0; başka sayı = DURUR. Ölçüm: tek_pb_ad.mjs.
S41_KARAR_ESKI = '  ["\\"Aktif İşler\\" yerine \\"Sohbetler\\"", "Menüde \\"İşler\\" (robot çıktıları) varken ikinci bir \\"İş\\" kelimesi karışıklık yapar.", "[TÜRETİLDİ] · D-C1 vGwANL5J \\"A confused customer does nothing.\\""],\n'


def s41_yama(ad):
    return (
        ('return h`<${Sayfa} baslik="Sohbetler" sol=${geri', 'return h`<${Sayfa} baslik="' + ad + '" sol=${geri'),
        ('<span>Sohbetler</span><span style=${{color: "var(--kirmizi-metin)"}}>Tümü</span>', '<span>' + ad + '</span><span style=${{color: "var(--kirmizi-metin)"}}>Tümü</span>'),
        ('<span>Sohbetler</span><button style=${{color: "var(--kirmizi-metin)", minHeight: 44', '<span>' + ad + '</span><button style=${{color: "var(--kirmizi-metin)", minHeight: 44'),
        ('["Sohbetler", "sohbet", "sohbetler"]', '["' + ad + '", "sohbet", "sohbetler"]'),
        ('["Sohbetler", db.sohbet.filter(', '["' + ad + '", db.sohbet.filter('),
    )


def pb_s41():
    app = (K / 'app/index.html').read_text()
    m = re.findall(r'^const ETIKET_SEN = \{[^{}\n]*\baktif: "([^"]+)"', app, re.M)
    if len(m) != 1 or m[0] != 'Aktif İşler': sys.exit(f'DURDU · S4-1 P/app ETIKET_SEN.aktif {m} (kullanıcının adı "Aktif İşler" beklenir)')
    ad = m[0]
    kr = [ln + '\n' for ln in app.splitlines() if ln.startswith('  ["' + ad + ' · senin adın", ')]
    if len(kr) != 1: sys.exit(f'DURDU · S4-1 P/app karar satırı {len(kr)} (1 beklenir)')
    p = K / 'pb/index.html'; s = p.read_text(); y = s
    for eski, yeni in s41_yama(ad) + ((S41_KARAR_ESKI, kr[0]),):
        if y.count(eski) == 1 and y.count(yeni) == 0: y = y.replace(eski, yeni)
        elif not (y.count(eski) == 0 and y.count(yeni) == 1): sys.exit(f'DURDU · S4-1 /pb: eski {y.count(eski)} · yeni {y.count(yeni)} · {eski[:60]!r}')
    # kapı: görünür etiket olarak "Sohbetler" (JSX metni ya da dize) ve ders türevi adlar 0; kod tanımlayıcısı sayılmaz
    g = y[y.index('<div id="kok"></div>'):]
    kalan = re.findall(r'[">]Sohbetler["<]', g) + [x for x in ('Son Sohbet', 'Şu an çalışılanlar', '"Çıktılar"', '>Çıktılar<') if x in g]
    if kalan: sys.exit(f'DURDU · S4-1 /pb kalan: {kalan}')
    if y != s: p.write_text(y); return 1
    return 0


# S5-3 (liste35 · SONUC S5 · dogrula:dil-her-yer:3[7] · anayasa S5 + kural 12): P/pb 375'te mobil kısıtlamayla (CPU 4× · 1,6 Mbps · 150 ms) CLS
#   0,1209, 3/3 (kaynak DIV.cihaz + SECTION.bb.bb-app + HEADER.nav). Kök neden (ölçüldü: tek_pb_cls.mjs + gövde çocuklarının kare kare izi):
#   şerit betiği (serit.js, defer) yer tutucunun (#rc-serit-yer 72 px) yerine şeridi (71 px) koyar, ARDINDAN yer tutucusu olmayan "Karşılaştırma
#   kopyası" künyesini (#rc-kopya, 375'te 112 px) ekler → bant, cihaz ve üst çubuk 111 px aşağı iner. Kısıtlamasız ağda betik ilk boyamadan önce
#   koştuğu için 0; kısıtlamalı ağda ilk boyamadan sonra. Aynı künye /pb/karsilastirma'da da (aynı ölçümde 3 tekrarın 1'inde 0,1246, MAIN).
#   Onarım: künye iki sayfaya basılır (ilk boyamada yeri ve biçimi hazır); içerik (KOPYA) ve üç #rc-kopya kuralı serit.src.js'ten okunur, iki yer
#   ayrışmaz; şerit basılı künyeyi bulur, yenisini kurmaz (serit.src.js). CSS sayfanın rc-proto bloğunda (<style id="pb-s53">). Metin değişikliği 0.
#   /pb'de ayrıca şeridin html.rc-app #kok kuralı (esnek sütunda #kok boşluğu doldurur, min-height 0) baştan: şerit yokken #kok height:100%
#   küçülmediği için basılı künye 112 yerine 80 px'e sıkışıyor, şerit gelince 112'ye açılıyordu (yerelde ölçüldü: bant 152 → 183, 0,0067).
#   Kural serit.src.js'ten okunur (.rc-app düşer); /pb'de şerit rc-app'i her zaman ekler (app = /app | /pb), son hâl aynı.
#   Tekrar koşu 0; başka sayı = DURUR. Ölçüm: tek_pb_cls.mjs (PerformanceObserver, kısıtlamalı) + Lighthouse mobil.
S53_SAYFA = (('pb/index.html', '<header class="app-ust">', 'once', True), ('pb/karsilastirma/index.html', '<body>', 'sonra', False))


def s53_parca():
    sr = (K / 'tools/kur/serit.src.js').read_text()
    m = re.findall(r"^    var KOPYA = '([^'\n]+)';$", sr, re.M)
    if len(m) != 1: sys.exit(f'DURDU · S5-3 serit.src.js KOPYA {len(m)} (1 beklenir)')
    if sr.count('var kn = d.getElementById("rc-kopya");') != 1 or sr.count('kn.innerHTML = KOPYA;') != 1:
        sys.exit('DURDU · S5-3 serit.src.js basılı künyeyi yeniden kullanmıyor (iki künye olur)')
    css = re.findall(r'^    "((?:#rc-kopya|@media \(prefers-color-scheme:dark\)\{#rc-kopya)[^"\n]*)",', sr, re.M)
    hepsi = re.findall(r'^\s*"[^"\n]*#rc-kopya', sr, re.M)  # #rc-kopya'ya dokunan her kural satırı bu üçü olmalı (yoksa basılı künye farklı biçimlenir)
    if len(css) != 3 or len(hepsi) != 3: sys.exit(f'DURDU · S5-3 serit.src.js #rc-kopya kuralları {len(css)}/{len(hepsi)} (3/3 beklenir)')
    kok = re.findall(r'html\.rc-app #kok\{([^{}]*)\}', sr)
    if len(kok) != 1 or 'min-height:0' not in kok[0]: sys.exit(f'DURDU · S5-3 serit.src.js "html.rc-app #kok" {len(kok)} kural (1, min-height:0 beklenir)')
    return '<div id="rc-kopya" role="note">' + m[0] + '</div>', ''.join(css), 'html #kok{' + kok[0] + '}'


def pb_s53():
    kn, css, kok = s53_parca(); yaz = {}  # yarım basım yok: iki sayfa da kapıdan geçerse yazılır
    for yol, capa, yon, app in S53_SAYFA:
        ek = '<style id="pb-s53">' + css + (kok if app else '') + '</style>'
        p = K / yol; s = p.read_text()
        y = s if s.count(ek) == 1 else re.sub(r'<style id="pb-s53">.*?</style>', '', s, flags=re.S).replace(SON, ek + SON, 1)
        yeni = kn + capa if yon == 'once' else capa + kn
        if y.count(yeni) != 1:
            y = re.sub(r'<div id="rc-kopya" role="note">.*?</div>', '', y, flags=re.S)
            if y.count(capa) != 1: sys.exit(f'DURDU · S5-3 {yol}: çapa {capa!r} {y.count(capa)} kez (1 beklenir)')
            y = y.replace(capa, yeni, 1)
        if y.count('id="rc-kopya"') != 1 or y.count('<style id="pb-s53">') != 1 or y.index(ek) > y.index(SON) or y.index(kn) < y.index(SON):
            sys.exit(f'DURDU · S5-3 {yol}: künye ya da blok 1 değil, ya da blok rc-proto dışında / künye rc-proto içinde')
        if y != s: yaz[p] = y
    for p, y in yaz.items(): p.write_text(y)
    return len(yaz)


if __name__ == '__main__':
    a = sys.argv[1:]
    sv = [a[a.index('--surum') + 1], a[a.index('--surum') + 2]] if '--surum' in a else []
    print('metin yamaları', metin_yamalari())
    print('ONARIM 2 · K59b sayfa', k59b(), '· /yatirimci alt bilgi', yatirimci_alt(), '· /pb', pb_onarim2(), '· bant betiği', bas_js(), '· yasak 5', yasak5(), '· çubuk yeri', baslik_yeri())
    print('S8-2 · /pb akış tabakası', pb_s82())
    print('S6-2 · /pb üst çubuk logosu + çekmecede Recla → /', pb_s62())
    print('S3-4 · /pb dokunma hedefleri 44 px + karşılama h1 30/40', pb_s34())
    print('S4-1 · /pb görünür "Sohbetler" 0, yerinde "Aktif İşler"', pb_s41())
    print('S5-3 · /pb + /pb/karsilastirma künye basılı (kısıtlamalı CLS)', pb_s53())
    print('prototip katmanı eklenen', katman_ekle('vaka/oncesi-sonrasi/index.html'))
    print('bant CSS tazelenen', bant_css())
    print('beyin verisi', veri_yama('prototip/beyin-katman.js', envanter_ek), '· harita', veri_yama('prototip/serit.js', harita_ek))
    kos('tools/kur/kur_tek_app.py', *(['--surum'] + sv if sv else []))
    if '--metin-yok' not in a: kos('tools/kur/tek_metin_farki.py')  # ONARIM 2 · S12: canlı ↔ prototip metin farkı (ağ: recla.app GET)
    kos('tools/kur/kur_tek_kars.py', *(['--surum'] + sv if sv else []))
    kos('tools/kur/kur_ppb.py', *(['--surum'] + sv if sv else []))
    # sitemap lastmod = içeriğin git'te ilk göründüğü gün (kur_cerceve'nin kendi işlevi; birleşen /vaka/oncesi-sonrasi bugün değişti)
    import kur_cerceve as kc
    print('sitemap', kc.sitemap_lastmod())
    print('tamam · ONARIM 1 + 2 basıldı')
