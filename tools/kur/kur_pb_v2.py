# PB v2 (fiş 20260928-2234) · recla.app + /pb Claude iPhone zemini ve yazısıyla · robotlar zeminde · YALNIZ PROTOTİP
# Taban: kur_beyin_her_yer.py (0494972) aynen koşar; üstüne her sayfanın işaretli baş bloğuna (<!--rc-proto-->…) iki parça eklenir:
#   (1) pb2_bas.src.js (satır içi, ilk boyamadan önce): zemin/ölçek/kaydırma tercihi + tek ölçek değişkeni (--rc-olcek)
#   (2) pb2_katman.src.css (satır içi): ölçülmüş token seti, robotlar zeminde (ızgara 0, sahne kutusu yok), uzun satır kaydırma
# /pb: P4 v2 gövdesi + PB (kareli zeminde, eski) + PB v2 uygulama katmanı (düz zeminde) + sistem seçici + bağlam ekle (pb2_app.src.*)
# Sayfa metnine dokunmaz. /app (P4 v2) uygulama değişkenleri değişmez; yalnız ortak katman (zemin anahtarı, yazı, bant) gelir.
# python3 tools/kur/kur_pb_v2.py [--surum SHA "28 Eyl 23:30"] [--kart kart.json]
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_birlesik as kb  # noqa: E402
import kur_beyin_her_yer as bh  # noqa: E402
import pb2_kampus  # noqa: E402

YENI_EKRAN = [('Sistem seç', 'a-sistemsec'), ('Bağlam ekle', 'a-baglam')]


def kucult_css(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    return re.sub(r'\s*\n\s*', '', css).strip()


def yorumsuz_js(js):
    """B21 (birleştirme · şef [87765c]): yayına giden ortak JS'te iç yorum 0; kaynak dosyadaki yorum kalır.
    Baştaki /* … */ ve satır başı // eskiden de süzülüyordu; kod satırının SONUNDAKİ // yorum (ör. "; // C2 onarım 1 · Y4 …") yayına
    gidiyordu (ppb-palet.test.mjs:170 e-* dallarında kırmızı). Satır, dizge ('…' "…" `…`) ve regex /…/ içi atlanarak taranır."""
    js = re.sub(r'^/\*.*?\*/\s*', '', js, flags=re.S)
    out = []
    for x in js.splitlines():
        x = x.strip()
        if not x or x.startswith('//'):
            continue
        q, i, kes = None, 0, None
        while i < len(x):
            c = x[i]
            if q:
                if c == '\\': i += 2; continue
                if c == q: q = None
            elif c in '\'"`':
                q = c
            elif c == '/' and x[i + 1:i + 2] == '/':
                kes = i; break
            elif c == '/' and x[i + 1:i + 2] not in ('*',):
                # regex başlangıcı: önceki anlamlı karakter işleç/ayraç ise kapanan /'ye kadar atla
                onc = x[:i].rstrip()[-1:] or '('
                if onc in '(,=:[!&|?{};+-*%<>~^':
                    j = i + 1
                    while j < len(x) and x[j] != '/':
                        j += 2 if x[j] == '\\' else 1
                    i = j
            i += 1
        if kes is not None:
            x = x[:kes].rstrip()
        if x:
            out.append(x)
    return '\n'.join(out)


def pb2_blok():
    js = yorumsuz_js((K / 'tools/kur/pb2_bas.src.js').read_text())
    return '<script>' + js + '</script><style id="pb2-css">' + kucult_css((K / 'tools/kur/pb2_katman.src.css').read_text()) + '</style>'


def pb_tema_v2():
    # PB (eski) yalnız kareli zeminde; düz zeminde PB v2 uygulama katmanı
    eski = kucult_css((K / 'tools/kur/pb_tema.src.css').read_text()).replace(':root[data-pb]', ':root[data-pb][data-zemin="kareli"]')
    yeni = kucult_css((K / 'tools/kur/pb2_app.src.css').read_text())
    return '<script>document.documentElement.setAttribute("data-pb","")</script><style id="pb-tema">' + eski + '</style><style id="pb2-app">' + yeni + '</style>'


def yama(s, eski, yeni, n=1):
    assert s.count(eski) == n, (eski[:80], s.count(eski))
    return s.replace(eski, yeni)


def pb_uygulama(kampus):
    p = K / 'pb/index.html'; s = p.read_text()
    bil = (K / 'tools/kur/pb2_app.src.js').read_text().replace('__KAMPUS__', json.dumps(kampus, ensure_ascii=False, separators=(',', ':')))
    s = yama(s, 'function SesTabaka() {', bil + 'function SesTabaka() {')
    # ana yazma kutusu (referans/9): + → Bağlam ekle · sistem hapı · kaynak izi satırı
    s = yama(s, '<div className="alt-sat"><button className="yuvarlak" aria-label="Ekle" onClick=${() => ui.tabakaAc(h`<${EkleTabaka}/>`, "Ekle")}><${Ik} ad="arti"/></button>',
             '<div className="alt-sat"><button className="yuvarlak" aria-label="Ekle" onClick=${() => ui.tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle")}><${Ik} ad="arti"/></button><${SistemHap}/>')
    s = yama(s, '<button className="gonder2" aria-label="Gönder" disabled=${!yazi.trim()} onClick=${gonder}><${Ik} ad="yukari"/></button></div>',
             '<button className="gonder2" aria-label="Gönder" disabled=${!yazi.trim()} onClick=${gonder}><${Ik} ad="yukari"/></button></div><${KaynakIz}/>')
    # konuşma: kaynak izi satırı yazma alanının üstünde
    s = yama(s, 'altKisim=${h`<div>\n      <div className="oneriler">', 'altKisim=${h`<div><${KaynakIz}/>\n      <div className="oneriler">')
    # derin bağlantı: /pb#a-sistemsec · /pb#a-baglam
    s = yama(s, 'ekle: {t: 1}, ses: {t: 1},', 'ekle: {t: 1}, sistemsec: {t: 1}, baglam: {t: 1}, ses: {t: 1},')
    s = yama(s, 'ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"),',
             'ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"), sistemsec: () => tabakaAc(h`<${SistemTabaka}/>`, "Sistem seç"), baglam: () => tabakaAc(h`<${BaglamTabaka}/>`, "Bağlam ekle"),')
    p.write_text(s)


if __name__ == '__main__':
    a = sys.argv[1:]
    sha, saat = ('yerel', '████')
    if '--surum' in a: i = a.index('--surum'); sha, saat = a[i + 1], a[i + 2]
    kf = a[a.index('--kart') + 1] if '--kart' in a else None
    k = bh.kartlar(kf)
    veri = {'basim': k['bugun'], 'musteri': kb.MUSTERI, 'vaka': {'recla-geo': 'recla'}, 'kart': k['kart'], 'sahip': bh.SAHIP, 'kaynak': bh.kaynak(), 'envanter': bh.envanter()}
    bh.kur_katman(veri)
    ek = pb2_blok() + bh.bas_blok()
    eski_blok = kb.blok
    kb.blok = lambda app: eski_blok(app).replace(kb.SON, ek + kb.SON)
    kb.KAYNAK['beyin'] = 'Recla Beyni her yerde + PB v2 (taban 0494972)'
    kb.HARIC = kb.HARIC + ('tools/',)
    kampus = pb2_kampus.olc()
    (K / 'tools/kur/pb2-kampus.json').write_text(json.dumps(kampus, ensure_ascii=False, indent=1))
    bh.kur_pb_govde()
    pb_uygulama(kampus)
    tum, n = [], 0
    for p in kb.sayfalar():
        r = p.relative_to(K).as_posix()
        kb.bas_sayfa(p, app=r in ('app/index.html', 'pb/index.html')); n += 1
        if r == 'pb/index.html': p.write_text(p.read_text().replace(kb.SON, pb_tema_v2() + kb.SON, 1))
        tum.append((kb.yol_of(p), kb.baslik(p.read_text())))
    js = (K / 'tools/kur/serit.src.js').read_text()
    h = kb.harita(tum)
    h['site'] = [x for x in h['site'] if x[1] not in ('/pb', '/pb/karsilastirma')]
    gruplar = [(g, list(e) + (YENI_EKRAN if i == 0 else [])) for i, (g, e) in enumerate(kb.APP)]
    h['pb'] = {'kars': '/pb/karsilastirma', 'gruplar': gruplar}
    v = {'surum': {'sha': sha, 'saat': saat, 'kaynak': kb.KAYNAK}, 'harita': h}
    (K / 'prototip/serit.js').write_text(js.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
    print('tamam · basılan', n, '· kart', len(k['kart']), '· kampüs', len(kampus['kampus']), '(ana', len(kampus['ana']), ') · pb ekran', sum(len(e) for _, e in gruplar), '· sürüm', sha, saat)
