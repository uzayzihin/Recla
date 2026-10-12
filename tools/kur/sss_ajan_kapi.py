#!/usr/bin/env python3
"""sss-ajan kapısı (E dalgası, madde 19). Yeşil = çıkış 0 · KALDI = çıkış 1.

  python3 tools/kur/sss_ajan_kapi.py              # bu ağaç
  python3 tools/kur/sss_ajan_kapi.py --kok DIR    # başka ağaç (kırmızı örnek)
  python3 tools/kur/sss_ajan_kapi.py --kirmizi    # 9 bozulmuş kopya üretir; her biri KALDI olmalı (kapı kör değil)

Ölçütler:
  K1 SSS parçası ve FAQPage düğümü tam 10 soru; HTML ↔ JSON-LD soru/cevap metni birebir (TBhS34km ASR:33 "10 relevant")
  K2 Görünür son güncelleme: SSS'te ve /developers'ta <time datetime=TARİH>, FAQPage/WebPage dateModified = TARİH (TBhS34km ASR:36)
  K3 Sahte tazelik yok: veri.json icerik_ozeti = yeniden hesaplanan özet VE parçadaki data-icerik; içerik değişip tarih aynı
     kalırsa da, tarih değişip içerik aynı kalırsa da KALDI (scUvUjUp ASR:49) — tarih geçmişi tools/kur/parca/sss-ajan.tarih.jsonl
  K4 /developers uç listesi = vercel.json'daki dış veri rewrite'ları + api/ altındaki her uç (hariç listesi gerekçeli) (01M2JG0G OCR:6709 "kept in sync")
  K5 "müşteri" 0 · iç unvan 0 (Orkestra Şefi · Savaş Lordu · Lider robot · Recla Move · First Systemized) · uzun çizgi 0
  K6 Renk: üretilen dosyaların kendi CSS'inde #FF0033 / #E0002E 0, rgba(0,0,0,…) 0, izin dışı hex 0 (Recla Beyni ∪ Claude iPhone)
  K7 Ders alıntıları ham dosyada grep -F birebir (D18) ve satır numarası tutuyor
  K8 Parçadaki ve sayfadaki her Kaynak İzi etiketi sayfanın RC_KIMLIK sözlüğünde (bağlanmamış çip = kırık iz)
  K9 GİZLİLİK: iç dosya yolu · (Mac'te) · iç fiş/defter başlığı · commit kısaltması · kullanıcı saat damgası · kişisel biyografi 0; Kaynak İzi okunur adla
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile

BURASI = os.path.dirname(os.path.abspath(__file__))
DOLAR = '/Users/thereader/Documents/$'


def arg(ad, vars=None):
    return sys.argv[sys.argv.index(ad) + 1] if ad in sys.argv else vars


def oku(y):
    with open(y, encoding='utf-8') as f:
        return f.read()


def hexler(t):
    out = set()
    for m in re.finditer(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', t):
        h = m.group(1).upper()
        out.add(''.join(c * 2 for c in h) if len(h) == 3 else h)
    return out


def izin_kumesi(kok):
    gorunur = lambda t: re.sub(r'<(mask|clipPath|defs|symbol)\b[\s\S]*?</\1>', '', t)
    try:
        rb = subprocess.run(['git', '-C', kok, 'show', 'eeab1bc3:beyin/index.html'], capture_output=True, text=True, check=True).stdout
    except Exception:
        rb = subprocess.run(['git', '-C', DOLAR + '/Recla', 'show', 'eeab1bc3:beyin/index.html'], capture_output=True, text=True).stdout
    ci = oku(os.path.join(kok, 'tools/kur/pb2_katman.src.css'))
    return hexler(gorunur(rb)) | hexler(gorunur(ci)) | {'F3F3F0', '111111', '6E6D68'}


def kapi(kok):
    hata = []
    H = lambda k, m: hata.append(f'{k} · {m}')
    P = os.path.join(kok, 'tools/kur/parca')
    veri = json.loads(oku(os.path.join(P, 'sss-ajan.veri.json')))
    parca = oku(os.path.join(P, 'sss-ajan.sss.html'))
    faq = json.loads(oku(os.path.join(P, 'sss-ajan.faq.jsonld.json')))
    dev = oku(os.path.join(kok, 'developers/index.html'))
    tarih = veri['tarih']

    # K1 · 10 soru, HTML = JSON-LD
    soru = re.findall(r'<summary><span data-i18n="[^"]+">(.*?)</span></summary><div class="cevap"><p><span data-i18n="[^"]+">(.*?)</span>', parca)
    import html as H_
    soru = [(H_.unescape(s), H_.unescape(c)) for s, c in soru]
    if len(soru) != 10: H('K1', f'parçada soru {len(soru)} ≠ 10')
    ld = [(q['name'], q['acceptedAnswer']['text']) for q in faq.get('mainEntity', [])]
    if len(ld) != 10: H('K1', f'FAQPage soru {len(ld)} ≠ 10')
    if soru != ld: H('K1', 'parça ↔ FAQPage metni birebir değil')
    if parca.count('<details>') != 10: H('K1', f'<details> {parca.count("<details>")} ≠ 10')

    # K2 · görünür tarih
    if f'<time datetime="{tarih}"' not in parca: H('K2', 'SSS parçasında görünür <time datetime=tarih> yok')
    if f'<time datetime="{tarih}"' not in dev: H('K2', '/developers görünür <time datetime=tarih> yok')
    if faq.get('dateModified') != tarih: H('K2', f'FAQPage dateModified {faq.get("dateModified")} ≠ {tarih}')
    m = re.search(r'"@type":"WebPage"[^}]*"dateModified":"([^"]+)"', dev)
    if not m or m.group(1) != tarih: H('K2', '/developers WebPage dateModified ≠ tarih')
    gun = re.search(r'<time datetime="' + re.escape(tarih) + r'"[^>]*>([^<]+)</time>', parca)
    if not gun or gun.group(1) != veri['tarih_tr']: H('K2', 'SSS görünür tarih metni veri.json tarih_tr ile aynı değil')

    # K3 · sahte tazelik yok
    # özet: üreticiyle aynı formül (kur_sss_ajan.ozet, TR + EN)
    i18 = json.loads(oku(os.path.join(P, 'sss-ajan.i18n.json')))
    idx = oku(os.path.join(kok, 'index.html'))
    sys.path.insert(0, os.path.join(kok, 'tools/kur'))
    import importlib
    ku = importlib.import_module('kur_sss_ajan')
    ku.KOK = kok
    TR, EN = ku.sozluk(idx)
    try:
        coz = ku.cozulmus(veri, TR, EN)
        oz = ku.ozet(coz)
    except SystemExit as x:
        oz = None; H('K3', f'veri çözülemedi: {x}')
    if oz and oz != veri['icerik_ozeti']: H('K3', f'içerik değişti (özet {oz}) ama kayıtlı özet {veri["icerik_ozeti"]}: tarih + özet birlikte güncellenmeli (--tazele)')
    if oz and [(s[1], c[1]) for _, s, c, _, _ in coz] != soru: H('K3', 'parça metni veriden üretilmiş metinle aynı değil (elle düzenleme)')
    gecmis_yol = os.path.join(P, 'sss-ajan.tarih.jsonl')
    gecmis = [json.loads(x) for x in oku(gecmis_yol).splitlines() if x.strip()] if os.path.exists(gecmis_yol) else []
    if not gecmis: H('K3', 'tarih geçmişi (sss-ajan.tarih.jsonl) yok')
    else:
        son = gecmis[-1]
        if (son['tarih'], son['ozet']) != (tarih, veri['icerik_ozeti']): H('K3', f'geçmişin son satırı {son} ≠ (tarih {tarih}, özet {veri["icerik_ozeti"]})')
        for a, b in zip(gecmis, gecmis[1:]):
            if a['ozet'] == b['ozet'] and a['tarih'] != b['tarih']: H('K3', f'sahte tazelik: özet {a["ozet"]} aynı, tarih {a["tarih"]} → {b["tarih"]}')
    # aynı tarih iki farklı özet taşıyabilir (aynı gün iki gerçek güncelleme); ters yön (özet aynı, tarih farklı) yasak

    # K4 · uç listesi senkron
    vj = json.loads(oku(os.path.join(kok, 'vercel.json')))
    gerek = set()
    for r in vj.get('rewrites', []):
        if r['destination'].startswith('https://'):
            gerek.add(re.sub(r':([a-z]+)(\([^)]*\))?', lambda m: '{' + m.group(1) + '}', r['source']))
    for d, _, fs in os.walk(os.path.join(kok, 'api')):
        for f in fs:
            if f.endswith('.js'):
                gerek.add('/' + os.path.relpath(os.path.join(d, f[:-3]), kok))
    haric = {u['yol'] for u in veri.get('uc_haric', []) if u.get('neden')}
    sayfa = set(re.findall(r'<tr data-uc="([^"]+)"', dev))
    norm = lambda y: re.sub(r'\{[^}]+\}', '{}', y)
    sayfa_n = {norm(y) for y in sayfa}
    for g in sorted(gerek):
        if g in haric: continue
        if norm(g) not in sayfa_n: H('K4', f'uç sayfada yok: {g}')
    for y in sorted(sayfa):
        if norm(y) not in {norm(g) for g in gerek}: H('K4', f'sayfadaki uç kaynakta yok (ölü satır): {y}')
    for h_ in haric:
        if h_ in sayfa or h_ in dev: H('K4', f'hariç uç sayfada geçiyor: {h_}')

    # K5 · kelime
    for ad, t in (('parça', parca), ('developers', dev), ('faq', json.dumps(faq, ensure_ascii=False)), ('i18n', json.dumps(i18, ensure_ascii=False))):
        gor = re.sub(r'<script[\s\S]*?</script>|<style[\s\S]*?</style>', ' ', t) if ad in ('parça', 'developers') else t
        n = len(re.findall(r'[Mm]üşteri|MÜŞTERİ', gor))
        if n: H('K5', f'{ad}: "müşteri" {n}')
        for u in ('Orkestra Şefi', 'Savaş Lordu', 'Lider robot', 'Recla Move', 'First Systemized', 'savaş lordu'):
            if u in gor: H('K5', f'{ad}: iç unvan "{u}"')
        if '—' in gor: H('K5', f'{ad}: uzun çizgi')

    # K6 · renk (üretilenin kendi CSS'i: parça + sayfaya eklenen <style> + sayfanın tamamında yasaklılar)
    izin = izin_kumesi(kok)
    kendi = parca + ''.join(re.findall(r'<style>(\n:root\{--golge-rgb[\s\S]*?)</style>', dev))
    for x in ('FF0033', 'E0002E'):
        if x in dev.upper() or x in parca.upper(): H('K6', f'#{x} geçiyor')
    if re.search(r'rgba\(0,\s*0,\s*0,', dev + parca): H('K6', 'rgba(0,0,0,…) (görünen saf siyah) geçiyor')
    dis = sorted(hexler(kendi) - izin)
    if dis: H('K6', f'izin dışı hex (kendi CSS): {" ".join("#" + d for d in dis)}')

    # K7 · ders alıntıları ham dosyada
    for d in veri.get('dersler', []):
        yol = os.path.join(DOLAR, d['ham'])
        if not os.path.exists(yol): H('K7', f'{d["k"]} ham dosya yok'); continue
        r = subprocess.run(['grep', '-n', '-F', d['alinti'], yol], capture_output=True, text=True).stdout
        satirlar = {int(x.split(':', 1)[0]) for x in r.splitlines() if x}
        n = int(d['atif'].split(':')[1])
        if not satirlar: H('K7', f'{d["k"]} alıntı hamda yok (grep -F 0)')
        elif n not in satirlar: H('K7', f'{d["k"]} alıntı {d["atif"]} satırında değil ({sorted(satirlar)[:3]})')

    # K8 · Kaynak İzi kodları bağlanabilir
    def sozluk_kimlik(t):
        m = re.search(r'window\.RC_KIMLIK = (\{.*?\});', t, re.S)
        return json.loads(m.group(1)) if m else {}
    ek = set(json.loads(oku(os.path.join(P, 'sss-ajan.kimlik.json'))))  # ana sayfa sözlüğüne birleştiricinin ekleyeceği okunur etiketler
    for ad, t, kim in (('parça', parca, set(sozluk_kimlik(idx)) | ek), ('developers', dev, set(sozluk_kimlik(dev)))):
        for k in map(H_.unescape, re.findall(r'<code class="k">([^<]+)</code>', t)):
            if k not in kim: H('K8', f'{ad}: Kaynak İzi {k} RC_KIMLIK\'te yok')
    # K9 · GİZLİLİK (şef 2 Eki 18:1x): yayına giden dosyada iç yol · fiş/defter başlığı · commit kısaltması · kullanıcı saat damgası · kişisel biyografi 0
    for ad, t in (('sss.html', parca), ('faq', json.dumps(faq, ensure_ascii=False)), ('i18n', json.dumps(i18, ensure_ascii=False)), ('developers', dev)):
        for tur, orn in ku.gizlilik(t):
            H('K9', f'{ad}: {tur} · …{orn[:70]}…')
    for k in re.findall(r'<code class="k">([^<]+)</code>', parca + dev):
        if ' · ' not in k: H('K9', f'Kaynak İzi okunur adla değil: {k}')
    return hata


def kirmizi(kok):
    """Kırmızı örnek: her bozulma ayrı kopyada; kapı her birinde KALDI demeli."""
    P = 'tools/kur/parca/'
    def sub(dosya, a, b, say=1):
        def f(k):
            y = os.path.join(k, dosya); t = oku(y)
            if a not in t: raise SystemExit(f'kırmızı örnek kurulamadı: {dosya} içinde {a[:40]!r} yok')
            open(y, 'w', encoding='utf-8').write(t.replace(a, b, say))
        return f
    def veri(fn):
        def f(k):
            y = os.path.join(k, P + 'sss-ajan.veri.json'); v = json.loads(oku(y)); fn(v); open(y, 'w', encoding='utf-8').write(json.dumps(v, ensure_ascii=False))
        return f
    def gecmis_ekle(k):
        y = os.path.join(k, P + 'sss-ajan.tarih.jsonl'); s = [json.loads(x) for x in oku(y).splitlines() if x.strip()]
        open(y, 'a', encoding='utf-8').write(json.dumps({'tarih': '2026-10-09', 'ozet': s[-1]['ozet']}) + '\n')
    def tarih_ilerlet(v):
        v['tarih'] = '2026-10-09'; v['tarih_tr'] = '9 Ekim 2026'
    ornek = [
        ('9 soru', sub(P + 'sss-ajan.sss.html', '<details>', '<div hidden>', 1), 'K1'),
        ('müşteri kelimesi', sub(P + 'sss-ajan.sss.html', 'İş ortağı sonucu henüz yok', 'Müşteri sonucu henüz yok'), 'K5'),
        ('sahte tazelik (tarih ileri, içerik aynı)', lambda k: (veri(tarih_ilerlet)(k), gecmis_ekle(k)), 'K3'),
        ('içerik değişti, tarih aynı', veri(lambda v: v['sorular'][0]['cevap'].__setitem__('tr', v['sorular'][0]['cevap']['tr'] + ' Ek cümle.')), 'K3'),
        ('uç sayfadan düştü', sub('developers/index.html', '<tr data-uc="/api/insider">', '<tr data-x="/api/insider">'), 'K4'),
        ('hariç uç sayfada', sub('developers/index.html', '</tbody>', '<tr data-uc="/supervise/hareket.json"><td>x</td></tr></tbody>'), 'K4'),
        ('#FF0033', sub('developers/index.html', '.dv-tarih{', '.dv-tarih{color:#FF0033;'), 'K6'),
        ('sahte ders alıntısı', veri(lambda v: v['dersler'][0].__setitem__('alinti', 'create a hundred FAQs on every page')), 'K7'),
        ('bağlanmamış Kaynak İzi', sub('developers/index.html', '<code class="k">AI Automation · K1831</code>', '<code class="k">AI Automation · K9999</code>'), 'K8'),
        ('iç dosya yolu', sub('developers/index.html', '</main>', '<p>kaynak: Bilinc/orkestra/plan-anlik/x.md</p></main>'), 'K9'),
        ('kullanıcı saat damgası', sub(P + 'sss-ajan.sss.html', '</section>', '<p>kullanıcı 06:5x kararı</p></section>'), 'K9'),
        ('commit kısaltması', sub('developers/index.html', '</main>', '<p>sürüm 7e51674d</p></main>'), 'K9'),
        ('kişisel biyografi', sub('developers/index.html', '"founder":{"@type":"Person"', '"founder":{"alumniOf":"x","@type":"Person"'), 'K9'),
        ('Kaynak İzi ham kod', sub(P + 'sss-ajan.sss.html', '<code class="k">AI Automation · K1476</code>', '<code class="k">TBhS34km</code>'), 'K9'),
    ]
    kalan = 0
    for ad, boz, bek in ornek:
        t = tempfile.mkdtemp(prefix='sssk-', dir=os.environ.get('TMPDIR'))
        k = os.path.join(t, 'k')
        shutil.copytree(kok, k, ignore=shutil.ignore_patterns('.git', 'node_modules', '*.png', 'public', 'assets', 'Robotlar'), symlinks=True)
        boz(k)
        sys.modules.pop('kur_sss_ajan', None)
        if k + '/tools/kur' in sys.path: sys.path.remove(k + '/tools/kur')
        hata = kapi(k)
        yak = [h for h in hata if h.startswith(bek)]
        print(f'  {"KALDI ✓" if yak else "GEÇTİ ✗ (kapı kör)"} · {ad} · beklenen {bek} · {yak[0] if yak else hata[:1]}')
        if not yak: kalan += 1
        shutil.move(t, t + '.onceki-kirmizi')  # silme yok
    print(f'kırmızı örnek: {len(ornek) - kalan}/{len(ornek)} yakalandı')
    return kalan == 0


if __name__ == '__main__':
    kok = os.path.abspath(arg('--kok', os.path.join(BURASI, '..', '..')))
    if '--kirmizi' in sys.argv:
        sys.exit(0 if kirmizi(kok) else 1)
    hata = kapi(kok)
    for h in hata: print('✗', h)
    print('KAPI GEÇTİ · sss-ajan' if not hata else f'KAPI KALDI · {len(hata)} hata')
    sys.exit(1 if hata else 0)
