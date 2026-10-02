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


# F3 (fark listesi 2 Eki · kullanıcı 29 Eyl 04:17 "rekla beyni calismasindaki renk paletini istiyorum ama claude iphone ile birlesmis halde"):
# ortak katmanda her renk İKİ kaynaktan birinden ölçülür ve kaynağı burada yazar. iP = Claude iPhone referansı
# (Bilinc/orkestra/plan-anlik/20260928-PB-CLAUDE-IPHONE/referans/<ekran>.png'de birebir piksel, ≥20 px) · Bey = Recla Beyni beyin/index.html @eeab1bc3.
# Kaynağı olmayan renk (kırmızı #E0002E/#FF0033/#E5484D, turuncu onay kapısı #D67554, eski terracotta #C85A3A ailesi) basılmaz.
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
}


def renk_kapi(metin):
    """Kaynaksız renk kodları (yorum dışı). Boş liste = geçti."""
    return sorted({h.upper() for h in re.findall(r"#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b(?![0-9A-Fa-f])", metin)} - set(RENK_KAYNAK))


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
        print('C kapısı: yeşil 3/3 · kırmızı %d/3 yakalandı' % sum(kirmizi))
        rk = [renk_kapi(c0 + 'x{color:%s}' % h) == [h] for h in ('#D67554', '#E0002E', '#FF0033', '#E5484D', '#C85A3A')]
        assert all(rk) and not renk_kapi(c0 + js()), 'F3 renk kapısı'
        print('F3 renk kapısı: yeşil (kaynaksız 0, %d renk kaynaklı) · kırmızı %d/5 yakalandı' % (len(set(re.findall(r'#[0-9A-Fa-f]{6}\b', c0))), sum(rk)))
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
