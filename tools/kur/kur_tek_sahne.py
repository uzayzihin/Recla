# TEK UYUM (2 Eki · şef Recla Move · kullanıcı 1 Eki 23:5x "renkleri Recla Brain gibi degil") · YALNIZ PROTOTİP
# Recla Beyni sahnesi anahtarı (data-sahne="beyin|duz", varsayılan beyin): sayfa zemini düz kalır (Claude iPhone, S3 28 Eyl 22:32), sahne Recla Beyni
# renginde (beyin/index.html @eeab1bc3: koyu sahne #1B1A17 · kâğıt beyazı noktalar · yeşil ışık · beyaz robot · amber kapı). "duz" = önceki saydam sahne.
# Kaynaklar: pb2_bas.src.js · pb2_katman.src.css · beyin_katman.src.js · beyin/beyin.js · serit.src.js (Aa › Recla Beyni sahnesi).
# Bu üretici yalnız yerinde yeniler (sayım kapılı, tekrar koşturulabilir):
#   (1) her sayfanın PB v2 baş bloğu (pb2_bas + pb2-css) = kur_pb_v2.pb2_blok() · eski blok sayfada tam 1 kez olmalı
#   (2) prototip/beyin-katman.js = beyin_katman.src.js + sayfadaki mevcut veri (__VERI__ yerinde)
# /app ve /karsilastirma sonra kendi üreticileriyle (kur_tek_app · serit.js) basılır.
# python3 tools/kur/kur_tek_sahne.py [--sina]
import pathlib, re, subprocess, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_pb_v2  # noqa: E402

BLOK = re.compile(r'<script>\(function \(\) \{\ntry \{\nvar d = document, k = d\.documentElement, OLCEK = \[1, 1\.125, 1\.25\], A = "rc-pb2".*?</script><style id="pb2-css">.*?</style>', re.S)


def sayfalar():
    return [p for p in sorted(K.rglob('*.html')) if '.git' not in p.parts and 'node_modules' not in p.parts and '<style id="pb2-css">' in p.read_text(errors='ignore')]


def bloklar():
    yeni, n, d = kur_pb_v2.pb2_blok(), 0, 0
    for p in sayfalar():
        s = p.read_text(); m = BLOK.findall(s)
        if len(m) != 1: sys.exit(f'DURDU · {p.relative_to(K)}: PB v2 baş bloğu {len(m)} kez (1 beklenir)')
        n += 1
        if m[0] != yeni: p.write_text(s.replace(m[0], yeni)); d += 1
    return n, d


def katman():
    src = (K / 'tools/kur/beyin_katman.src.js').read_text(); p = K / 'prototip/beyin-katman.js'; s = p.read_text()
    a, b = src.split('__VERI__')
    m = re.search(r'\{"basim":.*?\}(?=' + re.escape(b[:40]) + ')', s, re.S)
    if not m: sys.exit('DURDU · beyin-katman.js: veri bulunamadı')
    import json, kur_beyin_her_yer as bh
    v = json.loads(m.group(0)); v['kart'] = {i: bh.kart_suz(x) for i, x in (v.get('kart') or {}).items()}  # kur_beyin_her_yer ile aynı süzgeç: ham tür/alt/ödeme gömülmez
    veri = json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    yeni = a + veri + b
    if yeni != s: p.write_text(yeni); return 1
    return 0


def anahtarlar(yollar=None):
    # rc-proto bloğunun ilk betiği = kur_birlesik.anahtar(app) (kur_ppb ILK ile aynı yer); yollar verilirse yalnız onlar (2 Eki: önce /app, son basımda hepsi)
    import kur_birlesik as kb
    ILK = re.compile(re.escape(kb.BAS) + r'<script>.*?</script>', re.S); n = d = 0
    for p in sayfalar():
        r = p.relative_to(K).as_posix()
        if yollar and r not in yollar: continue
        s = p.read_text(); m = ILK.findall(s)
        if len(m) != 1: sys.exit(f'DURDU · {r}: rc-proto ilk betiği {len(m)} kez (1 beklenir)')
        yeni = kb.BAS + kb.anahtar(r in ('app/index.html', 'pb/index.html')); n += 1
        if m[0] != yeni: p.write_text(s.replace(m[0], yeni)); d += 1
    return n, d


def bbler():
    # Recla Beyni baş bloğu (bb-css + baş gözlemcisi + beyin-katman.js) = kur_beyin_her_yer.bas_blok(); sayfadaki eski blok tam 1 kez olmalı
    import kur_beyin_her_yer as bh
    yeni = bh.bas_blok(); RE = re.compile(r'<style id="bb-css">.*?</style><script>\(function\(\)\{try\{var d=document,y=location\.pathname.*?</script><script src="/prototip/beyin-katman\.js" defer></script>', re.S)
    n = d = 0
    for p in sayfalar():
        s = p.read_text(); m = RE.findall(s)
        if not m: continue
        if len(m) != 1: sys.exit(f'DURDU · {p.relative_to(K)}: Recla Beyni baş bloğu {len(m)} kez')
        n += 1
        if m[0] != yeni: p.write_text(s.replace(m[0], yeni)); d += 1
    return n, d


def palet(sina=False):
    # 2 Eki şef kararı (PPB = Recla Beyni renkleri): /app palet bloğu + prototip/palet-site.css + palet/paletler.json; kur_ppb'nin kapıları aynen
    #   (AA gerekçesiz düşen 0 · basamak kapısı). 84 sayfanın rc-proto/pb2-site bloklarına dokunmaz (onlar son basımda, kur_ppb).
    import json, kur_palet as kp, kur_ppb as kpp
    a = K / 'app/index.html'; s = a.read_text(); y = kpp.app_palet(s)
    site = kp.css(False).strip() + '\n'; tablo = kp.aa()
    say, hata = kpp.basamak_kapisi(site, kp.css(True), kpp.app_taban_css(y))
    dusen = [x for x in tablo if not x['gecti']]; gerekcesiz = [x for x in dusen if not x['gerekce']]
    print(f'AA {len(tablo) - len(dusen)}/{len(tablo)} · düşen {len(dusen)} (gerekçesiz {len(gerekcesiz)}) · basamak {say} · kaybeden {len(hata)}')
    for x in gerekcesiz: print(f'  GEREKÇESİZ {x["palet"]} {x["tema"]} {x["yuzey"]} · {x["cift"]} {x["on"]}/{x["arka"]} {x["oran"]}')
    for h in hata[:8]: print('  ', h)
    if gerekcesiz or hata or sina: return 1 if (gerekcesiz or hata) else 0
    a.write_text(y); (K / 'prototip/palet-site.css').write_text(site)
    (K / 'palet/paletler.json').write_text(json.dumps({'sira': kp.SIRA, 'varsayilan': 'ppb', 'paletler': kp.P, 'aa': tablo, 'kaynak': {'ppb': kp.PPB_KAYNAK}}, ensure_ascii=False, indent=1) + '\n')
    print('yazıldı: app/index.html · prototip/palet-site.css · palet/paletler.json'); return 0


def sina():
    ok = []
    t = (K22.yol(K, 'index.html')).read_text()
    ok.append(('baş betiği sahne anahtarı (varsayılan beyin)', 'sh = al("sahne", ["beyin", "duz"])' in t and 'k.setAttribute("data-sahne", sh)' in t))
    ok.append(('saydam sahne kuralları yalnız sahne≠beyin', ':root[data-zemin="duz"] .bb{' not in t and ':root[data-zemin="duz"]:not([data-sahne="beyin"]) .bb{' in t))
    ok.append(('bant betiği sahne anahtarını okur', 'kok.getAttribute("data-sahne") !== "beyin"' in (K / 'prototip/beyin-katman.js').read_text()))
    ok.append(('beyin.js sahne anahtarını okur', 'k.getAttribute("data-sahne") !== "beyin"' in (K / 'beyin/beyin.js').read_text()))
    ok.append(('şerit Aa › Recla Beyni sahnesi', 'data-sh="beyin"' in (K / 'prototip/serit.js').read_text()))
    for ad, d in ok: print(('✓ ' if d else '✗ ') + ad)
    return all(d for _, d in ok)


if __name__ == '__main__':
    if '--bb' in sys.argv: print('Recla Beyni baş bloğu: %d sayfa · %d yenilendi' % bbler()); sys.exit(0)
    if '--palet' in sys.argv: sys.exit(palet('--sina' in sys.argv))
    if '--anahtar' in sys.argv:  # yalnız seçici sıfırlama betiği: --anahtar [yol …] (yol yoksa bütün sayfalar)
        a = sys.argv[sys.argv.index('--anahtar') + 1:]; print('anahtar betiği: %d sayfa · %d yenilendi' % anahtarlar(set(a) or None)); sys.exit(0)
    if '--sina' not in sys.argv:
        n, d = bloklar(); k = katman()
        print(f'baş bloğu: {n} sayfa · {d} yenilendi · beyin-katman.js {"yenilendi" if k else "aynı"}')
    sys.exit(0 if sina() else 1)
