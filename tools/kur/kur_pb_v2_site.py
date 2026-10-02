# PB v2 site tipi (fiş 20260929-0057) · recla.app ana sayfa + ortak baş/menü Claude iPhone diliyle · YALNIZ PROTOTİP
# Taban prototip/pb-v2 (53fdce4) basılı sayfaları. Her sayfanın işaretli baş bloğunun (<!--rc-proto-->…<!--/rc-proto-->)
# sonuna tek parça eklenir: <style id="pb2-site"> (pb2_site.src.css) + <script id="pb2-site-js"> (pb2_site.src.js).
# Tekrar koşturulabilir: eski parça silinip yenisi basılır. Blok dışına dokunmaz; /app, /pb, /pb/karsilastirma hariç.
# Kareli zeminde (?zemin=kareli) eski tip birebir kalır: CSS yalnız :root[data-zemin="duz"] altında.
# python3 tools/kur/kur_pb_v2_site.py [--sina]
import pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
SON = '<!--/rc-proto-->'
HARIC = {'app/index.html', 'pb/index.html'}  # ONARIM 1: /pb/karsilastirma da ortak çubuğu alır (S1 · 35 sayfa)
ESKI = re.compile(r'<style id="pb2-site">.*?</style><script id="pb2-site-js">.*?</script>', re.S)
Z = ':root[data-zemin="duz"]'
A = Z + '[data-pb2s="ana"]'


def css():
    s = (K / 'tools/kur/pb2_site.src.css').read_text()
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'\s*\n\s*', '', s).strip()
    s = re.sub(r'(?<![\w-])A(?=[\s.\[:])', A, s)
    s = re.sub(r'(?<![\w-])Z(?=[\s.\[:{,])', Z, s)
    assert '# ' not in s and '</' not in s, 'CSS kapısı'
    assert not re.search(r'(?<![\w"-])[AZ](?=[\s.\[:{,])', s), 'çevrilmemiş Z/A'
    return s


# ONARIM 2 (29 Eyl) · S5: ana sayfanın ilk ekranlarında çalışan sistem ve araçların GERÇEK ADI (sayı değil). Kaynak: basılı /robots
#   (envanterden basılı; elle ad yazılmaz). Kural: durumu "kurulu" sınıfında (açık · kullanıldı) olan ilk 3 sistem · farklı sağlayıcıdan ilk 3 araç.
#   EN adı sayfanın kendi EN sözlüğünden. /robots yoksa ya da ad bulunamazsa boş liste (bağlantı basılmaz).
def adlar():
    import json
    y = K / 'robots.html'
    if not y.exists(): return {'sistem': [], 'arac': []}
    s = y.read_text(); b = s[s.index('<body'):]
    i = s.find('var TR='); j = s.find(', EN=', i)
    dec = json.JSONDecoder()
    tr, _ = dec.raw_decode(s[i + 7:]) if i >= 0 else ({}, 0)
    en, _ = dec.raw_decode(s[j + 5:]) if j >= 0 else ({}, 0)
    def bolum(kimlik):
        k0 = b.find('id="' + kimlik + '"'); k1 = b.find('</section>', k0)
        out = []
        for m in re.finditer(r'<div class="sistem"><div class="ad"><span data-i18n="(k\d+)">([^<]+)</span></div><span class="durum ([\w-]+)">', b[k0:k1]):
            out.append((m.group(2), en.get(m.group(1), m.group(2)), m.group(3)))
        return out
    sis = [(t, e) for t, e, d in bolum('sistemler') if d == 'kurulu'][:3]
    ar, sag = [], set()
    for t, e, d in bolum('araclar'):
        v = t.split(' · ')[-1]
        if d != 'kurulu' or v in sag: continue
        sag.add(v); ar.append((t, e))
        if len(ar) == 3: break
    return {'sistem': [list(x) for x in sis], 'arac': [list(x) for x in ar]}


def js():
    s = (K / 'tools/kur/pb2_site.src.js').read_text()
    import json
    assert s.count('__ADLAR__') == 1
    s = s.replace('__ADLAR__', json.dumps(adlar(), ensure_ascii=False, separators=(',', ':')))
    s = re.sub(r'^/\*.*?\*/\s*', '', s, flags=re.S)
    s = '\n'.join(x.strip() for x in s.splitlines() if x.strip() and not x.strip().startswith('//'))
    assert '</script' not in s
    return s


# C · site sayfaları (2 Eki): S3-1 asıl metin 17 px · S12-1 sınıfsız h2 /yatirimci tipi · S3-2 kod yığını. Ölçüm tek_site (scratch olc.mjs) sayfada
# yapılır; bu kapı yalnız kuralların CSS'te durduğunu sınar (kırmızı: biri silinince yakalanır).
C_KURAL = {
    'S3-1': (r'\(p,li,dd,dt,td,blockquote\):not\(\[class\]\):not\(:is\([^)]*\) \*\)\{font-size:17px!important', ),
    'S12-1': (r'h2:not\(\[class\]\):not\(:is\([^)]*\) \*\)\{[^}]*font-size:clamp\(22px,5vw,27px\)!important[^}]*letter-spacing:-\.02em!important', ),
    'S3-2': (r':is\(code,pre,kbd,samp,tt\)\{font-family:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace!important', ),
    'B8-wrap': (r' pre\{white-space:pre-wrap!important;overflow-wrap:anywhere!important\}', ),
}


# F3 (fark listesi 2 Eki · kullanıcı 29 Eyl 04:17 "rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde"):
# ortak katmanda her renk İKİ kaynaktan birinden ölçülür ve kaynağı burada yazar. iP = Claude iPhone referansı
# (Bilinc/orkestra/plan-anlik/20260928-PB-CLAUDE-IPHONE/referans/<ekran>.png'de birebir piksel, ≥20 px) · Bey = Recla Beyni beyin/index.html @eeab1bc3.
# Kaynağı olmayan renk (kırmızı #E0002E/#FF0033/#E5484D, kaynaksız turuncu #D67554, iOS sistem renkleri) basılmaz. #C85A3A/#E07A57 RB --vurgu (F3 düzeltme 05:3x).
RENK_KAYNAK = {
    "#FFFFFF": "iP 13-select-model · 1-ayarlar kart", "#FFF": "iP 13-select-model · 1-ayarlar kart", "#F9F9F8": "iP 4-menu-koyu · 5-menu-acik hap",
    "#FAFAF9": "iP 2-sohbet-acik yazma kutusu", "#F3F3F0": "iP 5-menu-acik çekmece", "#F0EFEC": "iP 2-sohbet-acik hap · 6-ayarlar-koyu metin",
    "#EDEDEC": "iP 2-sohbet-acik kod zemini", "#E7E6E1": "iP 9-yazma-kutusu seçili satır", "#E6E6E6": "iP 1-ayarlar ayırıcı",
    "#C5C5C7": "iP 1-ayarlar anahtar kapalı", "#7AA5E6": "iP 3-sohbet-koyu kod yazısı", "#284E90": "iP 2-sohbet-acik kod yazısı",
    "#434343": "iP 3-sohbet-koyu hap", "#3A3A39": "iP 4-menu-koyu yuvarlak kenarı", "#323232": "iP 3-sohbet-koyu yazma kutusu",
    "#303030": "iP 9-yazma-kutusu yuvarlak", "#262626": "iP 3-sohbet-koyu kod zemini", "#262625": "iP 9-yazma-kutusu · 5-menu-acik seçili koyu",
    "#242423": "iP 5-menu-acik koyu hap", "#20201F": "iP 6-ayarlar-koyu kart", "#151515": "iP 3-sohbet-koyu zemin", "#111111": "iP 4-menu-koyu çekmece",
    "#97958D": "iP 6-ayarlar-koyu ikincil metin",
    "#34C759": "Bey --pil / iyi ışık", "#E8B45A": "Bey --bekle (amber kapı)", "#1B1A17": "Bey --sahne / koyu zemin", "#F6F4EF": "Bey --sahne-yazi / kâğıt",
    "#A9A69C": "Bey --sahne-soluk / gri", "#1F7A3A": "Bey --iyi (açık)", "#6FC48A": "Bey --iyi (koyu)", "#232220": "Bey --kart (koyu)",
    "#FCFBF8": "Bey --kart (açık)", "#1E1D1A": "Bey --murekkep (açık)", "#5B564F": "Bey --soluk (açık)",
    "#F9F9F7": "iP 1-ayarlar · 2-sohbet-acik zemin (baskın piksel %69; denetçi 2 Eki)",
    # F3 DÜZELTME (şef fc9292 2 Eki 05:3x, fark listesi): vurgu = Recla Beyni --vurgu; iyi/kötü/bekle/soluk RB. beyin/index.html @eeab1bc3 :16-18 açık · :23-25 koyu
    "#C85A3A": "Bey --vurgu (açık) · logo üçgeni (24 Eyl 02:15 'o da turuncu ucgen logo olacak'; marka/recla-ucgen-1024.svg)", "#E07A57": "Bey --vurgu (koyu)",
    "#A03F24": "Bey --vurgu-metin (açık)", "#F0A188": "Bey --vurgu-metin (koyu)", "#B3261E": "Bey --kotu (açık)", "#F28B82": "Bey --kotu (koyu)",
    "#8A5A00": "Bey --bekle (açık)", "#EFEDE7": "Bey --cip (açık)", "#2E2C28": "Bey --cip (koyu)", "#121110": "Bey --sahne (koyu tema)",
}
# C2 · B4 (denetçi 2 Eki): kapı YASAK listesi değil İZİN listesi. Her yazım biçimi (#rgb · #rgba · #rrggbb · #rrggbbaa · rgb()/rgba() · hsl()/hsla()
# · adlı renk "red") önce rgb'ye çevrilir; RENK_KAYNAK'ta yoksa düşer. Adlı renk her zaman düşer (kaynaklı hex yazılır).
# Tek istisna saydam siyah rgba(0,0,0,a<1): gölge/perde, renk değil karartma [TÜRETİLDİ: Claude iPhone çekmece perdesi ve kart gölgesi
# referans ekranlarında piksel kodu olarak ölçülmez; tonsuz, kırmızıya kayamaz]. Anahtar sözcükler (transparent · currentColor · inherit) renk değil.
ADLI_RENK = set("""aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen
darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray
dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred
indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey
lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon
mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue
mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred
papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna
silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow
yellowgreen""".split())
_RENK_OZ = r"(?:color|background(?:-color)?|border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-color)?|outline(?:-color)?|fill|stroke|" \
           r"(?:box|text)-shadow|caret-color|accent-color|text-decoration(?:-color)?|column-rule(?:-color)?|stop-color|flood-color|lighting-color|--[\w-]+)"
_HEX = re.compile(r"#([0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{3})(?![0-9A-Fa-f\w])")
_FN = re.compile(r"\b(rgba?|hsla?)\(\s*([^)]*)\)", re.I)


def _hex(r, g, b):
    return "#%02X%02X%02X" % tuple(max(0, min(255, int(round(v)))) for v in (r, g, b))


def _fn_rgb(ad, arg):
    """rgb()/hsl() → ('#RRGGBB', alfa). Virgüllü ya da boşluklu (/ alfa) yazım."""
    p = [x for x in re.split(r"[\s,/]+", arg.strip()) if x]
    def sayi(x, olcek):
        return float(x[:-1]) * olcek / 100 if x.endswith("%") else float(x)
    if len(p) < 3:
        return None, 1
    a = sayi(p[3], 1) if len(p) > 3 else 1
    if ad.lower().startswith("rgb"):
        return _hex(*(sayi(x, 255) for x in p[:3])), a
    h = float(re.sub(r"deg$", "", p[0])) % 360 / 360; s_ = sayi(p[1], 1) / (100 if not p[1].endswith("%") else 1); l = sayi(p[2], 1) / (100 if not p[2].endswith("%") else 1)
    import colorsys
    r, g, b = colorsys.hls_to_rgb(h, l, s_)
    return _hex(r * 255, g * 255, b * 255), a


def renk_kapi(metin):
    """İzin listesinde (RENK_KAYNAK) olmayan her renk; /* yorum */ dışı. Boş liste = geçti. Dönen değer yazıldığı biçimle (#hex büyük harf)."""
    metin = re.sub(r"/\*.*?\*/", "", metin, flags=re.S)
    izin, dus = set(RENK_KAYNAK), set()
    for m in _HEX.finditer(metin):
        h = m.group(1)
        h6 = "".join(c * 2 for c in h[:3]) if len(h) in (3, 4) else h[:6]
        if "#" + h6.upper() not in izin and "#" + h.upper() not in izin:
            dus.add("#" + h.upper())
    for m in _FN.finditer(metin):
        h, a = _fn_rgb(m.group(1), m.group(2))
        if h is None or (h == "#000000" and a < 1):
            continue
        if h not in izin:
            dus.add(m.group(0).replace(" ", ""))
    for m in re.finditer(r"(?<![\w-])" + _RENK_OZ + r"\s*:\s*([^;{}\"'\n]*)", metin, re.I):
        for w in re.findall(r"(?<![\w#-])[A-Za-z]+(?![\w-]|\()", m.group(1)):
            if w.lower() in ADLI_RENK:
                dus.add(w.lower())
    for m in re.finditer(r"\.(?:color|fill|stroke|background(?:Color)?|fillStyle|strokeStyle|shadowColor|borderColor)\s*=\s*[\"']([A-Za-z]+)[\"']", metin):
        if m.group(1).lower() in ADLI_RENK:
            dus.add(m.group(1).lower())
    return sorted(dus)


def c_kapi(c):
    return [k for k, (rx,) in C_KURAL.items() if not re.search(rx, c)]


def blok():
    return '<style id="pb2-site">' + css() + '</style><script id="pb2-site-js">' + js() + '</script>'


def sayfalar():
    for p in sorted(K.rglob('*.html')):
        r = p.relative_to(K).as_posix()
        if r in HARIC or r.startswith(('tools/', 'node_modules/', '.git/')):
            continue
        s = p.read_text()
        if s.count(SON) == 1:
            yield p, r, s


if __name__ == '__main__':
    eksik = c_kapi(css())
    if eksik:
        sys.exit('KAPI: ortak katmanda kural yok: %s. BASILMADI' % ', '.join(eksik))
    kaynaksiz = renk_kapi(css() + js())
    if kaynaksiz:
        sys.exit('KAPI (F3): kaynağı olmayan renk: %s. BASILMADI' % ', '.join(kaynaksiz))
    if '--sina' in sys.argv:
        c0 = css()
        kirmizi = [c_kapi(re.sub(rx, '', c0, count=1)) == [k] for k, (rx,) in C_KURAL.items()]
        assert all(kirmizi), 'C kapısı kırmızı örneği kaçırdı'
        print('C kapısı: yeşil %d/%d · kırmızı %d/%d yakalandı' % (len(C_KURAL), len(C_KURAL), sum(kirmizi), len(C_KURAL)))
        # kırmızı: önceki yasak listesindekiler + C2 · B4 izin listesi örnekleri (rgb · rgba · hsl · 8 haneli hex · adlı renk · JS ataması · liste dışı kiremit)
        KIRMIZI = [('x{color:%s}' % h, h) for h in ('#D67554', '#E0002E', '#FF0033', '#E5484D', '#0066CC', '#FF3B30', '#FF9500', '#5856D6', '#0A84FF')] + [
            ('x{color:rgb(255,0,51)}', 'rgb(255,0,51)'), ('x{color:red}', 'red'), ('x{background:rgba(255, 0, 51, .5)}', 'rgba(255,0,51,.5)'),
            ('x{border-color:hsl(348 100% 50%)}', 'hsl(348100%50%)'), ('x{color:#FF0033CC}', '#FF0033CC'), ('x{box-shadow:0 0 0 2px tomato}', 'tomato'),
            ('e.style.color = "crimson";', 'crimson'), ('x{--vurgu-yazi:#A64425}', '#A64425'), ('x{color:#f03}', '#F03')]
        rk = [renk_kapi(c0 + k) == [b] for k, b in KIRMIZI]
        for (k, b), ok in zip(KIRMIZI, rk):
            if not ok:
                print('  KAÇTI: %s → %s' % (k, renk_kapi(c0 + k)))
        YESIL = ['x{color:#C85A3A}', 'x{color:rgb(224,122,87)}', 'x{color:rgba(0,0,0,.18)}', 'x{color:rgba(249,249,247,.86)}', 'x{color:transparent;fill:currentColor}', 'x{color:#34c759}', 'x{color:rgb(52 199 89 / .5)}']
        ry = [renk_kapi(c0 + k) == [] for k in YESIL]
        assert all(rk) and all(ry) and not renk_kapi(c0 + js()), 'F3 renk kapısı'
        print('F3 renk kapısı (izin listesi): yeşil (kaynaksız 0, %d renk kaynaklı) · yeşil örnek %d/%d · kırmızı %d/%d yakalandı'
              % (len(set(re.findall(r'#[0-9A-Fa-f]{6}\b', c0))), sum(ry), len(YESIL), sum(rk), len(KIRMIZI)))
    b = blok()
    n = 0
    for p, r, s in sayfalar():
        yeni = ESKI.sub('', s).replace(SON, b + SON)
        if '--sina' in sys.argv:
            assert ESKI.sub('', yeni) == ESKI.sub('', s), r
            continue
        if yeni != s:
            p.write_text(yeni)
        n += 1
    print('tamam · pb2-site basılan', n, '· blok', len(b), 'bayt')
