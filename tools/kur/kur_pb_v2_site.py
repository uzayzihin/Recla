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
}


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
    if '--sina' in sys.argv:
        c0 = css()
        kirmizi = [c_kapi(re.sub(rx, '', c0, count=1)) == [k] for k, (rx,) in C_KURAL.items()]
        assert all(kirmizi), 'C kapısı kırmızı örneği kaçırdı'
        print('C kapısı: yeşil 3/3 · kırmızı %d/3 yakalandı' % sum(kirmizi))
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
