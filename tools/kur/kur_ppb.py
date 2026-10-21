# Tek prototip ADIM 2 · palet anahtarı + PPB (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# Kullanıcı 29 Eyl 04:17 (S16): "bir de renk paletlerine PPB ekle p1 p2 p3 p4 falan var ya renk paletlerinde / orada bir de
#   rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde."
# Basılı sayfalara cerrahi ek (sayfa metnine dokunmaz; tekrar koşturulabilir):
#   (1) her sayfanın rc-proto bloğunun ilk <script>'i = kur_birlesik.anahtar (varsayılan ppb · p0-p4 · taban)
#   (2) /prototip/palet-site.css = kur_palet.css(False)   (3) app/index.html PALET PROTOTİPİ bloğu = kur_palet.css(True)
#   (4) /prototip/serit.js ve /prototip/beyin-katman.js kaynaklarından, gömülü veri aynen (sürüm isteğe bağlı)
#   (5) pb2-site bloğu (kur_pb_v2_site: sabit #C85A3A yerleri --pp-* jetonuna bağlı)   (6) palet/paletler.json (P + AA tablosu)
# Kapılar: AA (düşen çift gerekçesiz 0) · basamak kapısı (her palet jetonu her tema durumunda kazanır; Claude katmanı + /app paletleri
#   karşısında) · --kirmizi: kapıyı bozuk kopyayla sınar (html öneki ya da !important düşerse DURMALI).
# /pb karşılaştırma kopyası (kural 2): yalnız ortak anahtar betiği değişir; PPB orada basılmaz (anahtar), PALET bloğu aynen.
# python3 tools/kur/kur_ppb.py [--sina] [--kirmizi] [--surum SHA "29 Eyl 06:40"]
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_palet as kp  # noqa: E402
import kur_birlesik as kb  # noqa: E402
import kur_pb_v2_site as kps  # noqa: E402

BAS, SON = kb.BAS, kb.SON
ILK = re.compile(re.escape(BAS) + r'<script>.*?</script>', re.S)
APP = {'app/index.html', 'pb/index.html'}
# KİKS §EO · §EQ: /app tek kabuk (claude.ai anatomisi, sahne/beyin rengi); eski prototipin palet bloğu ve /pb kopyası arşivde.
# /app sayfası palet bloğu taşımıyorsa /app basamağı ve /app kırmızıları atlanır; site paleti kapısı aynen koşar.
def app_paletli(s): return PALET_BAS in s and '<!--/rc-proto-->' in s
VERI = re.compile(r'^  var V = (.+);$', re.M)
PALET_BAS = '\n/* ── PALET PROTOTİPİ'


def sayfalar():
    for p in sorted(K.rglob('*.html')):
        r = p.relative_to(K).as_posix()
        if r.startswith(('tools/', 'node_modules/', '.git/', '.claude/', '_arsiv/')): continue
        s = p.read_text()
        if s.count(BAS) == 1 and s.count(SON) == 1: yield p, r, s


YALNIZ_PPB = re.compile(r'(?:@media[^{]*\{)?html:root\[data-pp="(?:p[0-4])"\][^{]*\{[^{}]*\}\}?|(?:@media[^{]*\{)?html:root\[data-pp="ppb"\]\[data-palet="mevcut"\][^{]*\{[^{}]*\}\}?')


def yalniz_ppb(css):
    """F1 + F3 (şef 2 Eki): /app'te palet seçimi yok → P0-P4 ve 'mevcut' iç paleti (#FF0033 · #E0002E · #AE1B39) /app'e yazılmaz; karşılaştırma /karsilastirma'da."""
    return YALNIZ_PPB.sub('', css)


def app_palet(s):
    i = s.index(PALET_BAS); j = s.index('</style>', i)
    return s[:i] + yalniz_ppb(kp.css(True)) + s[j:]


def gom(src, yapi, surum=None):
    b = (K / yapi).read_text(); v = json.loads(VERI.search(b).group(1))
    if surum and 'surum' in v:
        v['surum']['sha'], v['surum']['saat'] = surum
        v['surum']['kaynak']['palet'] = 'palet 461745d + PPB (tek prototip ADIM 2)'
    t = (K / src).read_text(); assert t.count('__VERI__') == 1
    return t.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':')))


# ── basamak kapısı: :root/html üstündeki jeton kurallarını ayrıştırır, her durumda (tema × palet × zemin) kazananı hesaplar ──
def kurallar(css, kaynak, sira0=0):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out, i, n = [], 0, sira0
    def blok(metin, koyu):
        nonlocal n
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', metin):
            for sec in m.group(1).split(','):
                sec = sec.strip()
                if not re.fullmatch(r'(html)?:root(\[[^\]]+\]|:not\(\[[^\]]+\]\))*', sec): continue  # yalnız kök seçiciler (torun yok)
                d = {}
                for x in m.group(2).split(';'):
                    if ':' not in x: continue
                    k, v = x.split(':', 1); k = k.strip(); v = v.strip()
                    if not k.startswith('--'): continue
                    d[k] = (v.replace('!important', '').strip(), '!important' in v)
                if d: n += 1; out.append(dict(sec=sec, koyu=koyu, d=d, sira=n, kaynak=kaynak))
    # @media (prefers-color-scheme:dark){...} blokları ayrı; geri kalanı düz
    duz = css
    for m in re.finditer(r'@media\s*\(prefers-color-scheme:\s*dark\)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}', css):
        blok(m.group(1), True); duz = duz.replace(m.group(0), '')
    duz = re.sub(r'@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}', '', duz)
    blok(duz, False)
    return out


def ozgulluk(sec):
    a = len(re.findall(r'\[[^\]]+\]', sec)) + sec.count(':root')
    return (0, a, 1 if sec.startswith('html') else 0)


def eslesir(sec, hal):
    for m in re.finditer(r'(:not\()?\[([\w-]+)(?:="([^"]*)")?\]\)?', sec):
        olumsuz, ad, deger = m.group(1), m.group(2), m.group(3)
        v = hal.get(ad); var = v is not None and (deger is None or v == deger)
        if bool(olumsuz) == var: return False
    return True


def kazanan(kural, hal, koyu_cihaz, ozellik):
    aday = [k for k in kural if ozellik in k['d'] and (not k['koyu'] or koyu_cihaz) and eslesir(k['sec'], hal)]
    return max(aday, key=lambda k: (k['d'][ozellik][1], ozgulluk(k['sec']), k['sira'])) if aday else None


def durumlar(pid):
    # PPB: tema boşsa data-theme yok (cihaz canlı) · P0-P4: data-theme her zaman yazılı (anahtar)
    if pid == 'ppb': return [(None, False), (None, True), ('light', False), ('light', True), ('dark', False), ('dark', True)]
    return [('light', False), ('light', True), ('dark', False), ('dark', True)]


def basamak_kapisi(site_css, app_css_metin, app_taban_css):
    ret = []
    claude = kurallar((K / 'tools/kur/pb2_katman.src.css').read_text(), 'pb2_katman', 1000)
    z = kps.css()  # pb2-site (Z/A çevrilmiş)
    claude += kurallar(z, 'pb2_site', 2000)
    pal = kurallar(site_css, 'palet-site', 0)  # bağlantı pb2-css'ten ÖNCE (sıra düşük): kazanmak özgüllükle olmalı
    say = 0
    for pid in kp.SIRA:
        for zemin in ('duz', 'kareli'):
            for th, koyu in durumlar(pid):
                hal = {'data-pp': pid, 'data-zemin': zemin, 'data-pb2s': 'ana'}
                if th: hal['data-theme'] = th
                bekle_koyu = th == 'dark' or (th is None and koyu)
                kendi = [k for k in pal if eslesir(k['sec'], hal) and (not k['koyu'] or koyu) and f'"{pid}"' in k['sec']]
                for oz in sorted({o for k in kendi for o in k['d']}):
                    w = kazanan(pal + claude, hal, koyu, oz); say += 1
                    if not w or w['kaynak'] != 'palet-site' or f'"{pid}"' not in w['sec']:
                        ret.append(f'site {pid} zemin={zemin} tema={th} cihaz={"koyu" if koyu else "açık"} {oz}: kazanan {w and w["kaynak"]} {w and w["sec"]}')
                    elif ('[data-theme="dark"]' in w['sec'] or w['koyu']) != bekle_koyu:
                        ret.append(f'site {pid} tema={th} cihaz={"koyu" if koyu else "açık"} {oz}: yanlış tema kuralı {w["sec"]}')
    if app_taban_css is None: return say, ret   # /app palet bloğu yok (KİKS §EO tek kabuk)
    # /app: baş bloğundaki Claude katmanı (--kart !important) + taban (iOS 'ff' + 'mevcut' iç paleti) karşısında; sıra: blok → ana stil → palet
    at = kurallar((K / 'tools/kur/pb2_katman.src.css').read_text(), 'pb2_katman', 0) + kurallar(app_taban_css, 'app-taban', 1000)
    ap = kurallar(app_css_metin, 'app-palet', 2000)
    for pid in kp.SIRA:
        for ic, zemin in (('ff', 'duz'), ('mevcut', 'duz'), ('ff', 'kareli')):
            for th, koyu in durumlar(pid):
                hal = {'data-pp': pid, 'data-palet': ic, 'data-zemin': zemin}
                if th: hal['data-theme'] = th
                bekle_koyu = th == 'dark' or (th is None and koyu)
                kendi = [k for k in ap if eslesir(k['sec'], hal) and (not k['koyu'] or koyu) and f'"{pid}"' in k['sec']]
                for oz in sorted({o for k in kendi for o in k['d']}):
                    w = kazanan(at + ap, hal, koyu, oz); say += 1
                    if not w or w['kaynak'] != 'app-palet' or f'"{pid}"' not in w['sec']:
                        ret.append(f'/app {pid} iç={ic} tema={th} cihaz={"koyu" if koyu else "açık"} {oz}: kazanan {w and w["kaynak"]} {w and w["sec"]}')
                    elif pid == 'ppb' and ('[data-theme="dark"]' in w['sec'] or w['koyu']) != bekle_koyu:
                        ret.append(f'/app {pid} tema={th} {oz}: yanlış tema kuralı {w["sec"]}')
    # S11-2 · değer kapısı (SONUC S11 · dogrula:dil-her-yer:3[2]): PPB'de iç anahtar CTA'yı gerçekten değiştirir. "#FF0033" (ff) → PPB /app
    #   #E0002E · "Mevcut /app" → P0 /app #AE1B39 (açık) / #DA3250 (koyu); her tema durumunda (cihaz canlı · ?tema=) ve iki zeminde.
    #   Eski kapı yalnız "kazanan PPB kuralı mı" soruyordu; mevcut da PPB'ye düşünce (düğme ölü) geçiyordu.
    for ic in ('ff', 'mevcut'):
        for zemin in ('duz', 'kareli'):
            for th, koyu in durumlar('ppb'):
                hal = {'data-pp': 'ppb', 'data-palet': ic, 'data-zemin': zemin}
                if th: hal['data-theme'] = th
                t = 'koyu' if (th == 'dark' or (th is None and koyu)) else 'acik'
                a, m = kp.P['ppb'][t]['app'], kp.APP_MEVCUT[t]
                bek = ({'--kirmizi': a['kirmizi'], '--cta-yazi': a['ctay'], '--vurgu': a['v'], '--kirmizi-metin': a['km']} if ic == 'ff'
                       else {'--kirmizi': m['cta'], '--cta-yazi': m['ctay'], '--vurgu': m['v'], '--kirmizi-metin': m['km']})
                for oz, deger in bek.items():
                    w = kazanan(at + ap, hal, koyu, oz); say += 1
                    if not w or w['d'][oz][0].upper() != deger.upper():
                        ret.append(f'/app ppb iç={ic} zemin={zemin} tema={th} cihaz={"koyu" if koyu else "açık"} {oz}: {w and w["d"][oz][0]} ≠ {deger} (S11-2 değer)')
    return say, ret


def app_taban_css(s):
    i = s.index('<!--/rc-proto-->'); j = s.index('<style>', i); k = s.index(PALET_BAS, j)
    return s[j + 7:k]


def _ana_suz(y):
    """E anasayfa onarım 1: ana sayfa yayında iç not taşıyan yorumu ortak bloklarda da süzer (kur_anasayfa_e.suz). Kaynak
    (pb2_bas.src.js · pb2_site.src.js) temizlenene dek (birleştirici B21) bu kıyas ve basım süzülmüş hâle göre yapılır."""
    import kur_anasayfa_e as E
    return E.suz(y)[0]


def kur(sina=False, surum=None):
    yaz, degisen = {}, []
    b2 = kps.blok()
    for p, r, s in sayfalar():
        y = ILK.sub(lambda m: BAS + kb.anahtar(r in APP), s, count=1)
        if r not in kps.HARIC: y = kps.ESKI.sub('', y).replace(SON, b2 + SON)
        if r == 'app/index.html' and app_paletli(y): y = app_palet(y)
        if r == 'index.html': y = _ana_suz(y)
        if y != s: yaz[p] = y; degisen.append(r)
    site = kp.css(False).strip() + '\n'
    yaz[K / 'prototip/palet-site.css'] = site
    yaz[K / 'prototip/serit.js'] = gom('tools/kur/serit.src.js', 'prototip/serit.js', surum)
    yaz[K / 'prototip/beyin-katman.js'] = gom('tools/kur/beyin_katman.src.js', 'prototip/beyin-katman.js')
    tablo = kp.aa()
    yaz[K / 'palet/paletler.json'] = json.dumps({'sira': kp.SIRA, 'varsayilan': 'ppb', 'paletler': kp.P, 'aa': tablo, 'kaynak': {'ppb': kp.PPB_KAYNAK}}, ensure_ascii=False, indent=1) + '\n'
    app = yaz.get(K / 'app/index.html') or (K / 'app/index.html').read_text()
    say, hata = basamak_kapisi(site, kp.css(True), app_taban_css(app) if app_paletli(app) else None)
    dusen = [x for x in tablo if not x['gecti']]
    gerekcesiz = [x for x in dusen if not x['gerekce']]
    print(f'AA {len(tablo) - len(dusen)}/{len(tablo)} · düşen {len(dusen)} (gerekçeli {len(dusen) - len(gerekcesiz)} · gerekçesiz {len(gerekcesiz)})')
    for x in dusen: print(f'  {x["palet"]} {x["tema"]} {x["yuzey"]} · {x["cift"]} {x["on"]}/{x["arka"]} {x["oran"]} → {x["gerekce"] or "GEREKÇESİZ"}')
    print(f'basamak kapısı: {say} jeton × durum · kaybeden {len(hata)}')
    for h in hata[:12]: print('  ', h)
    if gerekcesiz or hata:
        print('DURDU · yazılan dosya 0'); return 1
    if sina:
        print('sına · değişecek sayfa', len(degisen), '· yazılan dosya 0'); return 0
    n = 0
    for p, t in yaz.items():
        if not p.exists() or p.read_text() != t: p.write_text(t); n += 1
    print('tamam · değişen sayfa', len(degisen), '· yazılan dosya', n)
    return 0


def kirmizi():
    # bozuk kopya: html öneki düşerse (özgüllük 0,2,0 = Claude ile eşit, sıra kaybettirir) ya da !important düşerse kapı DURMALI
    site = kp.css(False)
    app = (K / 'app/index.html').read_text()
    sonuc = []
    for ad, boz in (('html öneki yok', site.replace('html:root[data-pp', ':root[data-pp')), ('!important yok', site.replace('!important', ''))):
        assert boz != site
        say, hata = basamak_kapisi(boz, kp.css(True), app_taban_css(app) if app_paletli(app) else None)
        sonuc.append((ad, len(hata))); print(f'kırmızı · {ad}: kaybeden {len(hata)} → {"DURDU ✓" if hata else "DURMADI ✗"}')
    if not app_paletli(app):
        print('kırmızı · /app palet bloğu yok (KİKS §EO tek kabuk): /app kırmızıları atlandı')
        return 0 if all(n for _, n in sonuc) else 1
    # /app'te palet bloğu Claude bloğundan SONRA gelir (sıra korur); orada kırılma !important'ın düşmesidir (--kart Claude'da kalır)
    boz = kp.css(True).replace('!important', '')
    say, hata = basamak_kapisi(site, boz, app_taban_css(app))
    sonuc.append(('/app !important yok', len(hata))); print(f'kırmızı · /app !important yok: kaybeden {len(hata)} → {"DURDU ✓" if hata else "DURMADI ✗"}')
    # S11-2: PPB × "Mevcut /app" blokları düşerse (29 Eyl 20:34 basılı hâl: düğme basılı, CTA #E0002E) değer kapısı DURMALI
    boz, n = re.subn(r'(?:@media \(prefers-color-scheme:dark\)\{)?html:root\[data-pp="ppb"\]\[data-palet="mevcut"\][^{]*\{[^{}]*\}\}?', '', kp.css(True))
    assert n == 3, n
    say, hata = basamak_kapisi(site, boz, app_taban_css(app))
    sonuc.append(('/app PPB Mevcut /app yok', len(hata))); print(f'kırmızı · /app PPB "Mevcut /app" blokları yok: kaybeden {len(hata)} → {"DURDU ✓" if hata else "DURMADI ✗"}')
    return 0 if all(n for _, n in sonuc) else 1


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--kirmizi' in a: sys.exit(kirmizi())
    sv = None
    if '--surum' in a: i = a.index('--surum'); sv = (a[i + 1], a[i + 2])
    sys.exit(kur('--sina' in a, sv))
