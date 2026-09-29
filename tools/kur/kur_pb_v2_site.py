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


def js():
    s = (K / 'tools/kur/pb2_site.src.js').read_text()
    s = re.sub(r'^/\*.*?\*/\s*', '', s, flags=re.S)
    s = '\n'.join(x.strip() for x in s.splitlines() if x.strip() and not x.strip().startswith('//'))
    assert '</script' not in s
    return s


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
