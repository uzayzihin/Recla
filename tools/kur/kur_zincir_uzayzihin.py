#!/usr/bin/env python3
"""E dalgası · zincir halkası uzayzihin → /zincir/uzayzihin (+ /zincir/uzayzihin/hikaye)

Kaynak (salt-okur, sha256 ile sabit): Robotlar/site/cikti/20261002-zincir-bulunabilirlik/uzayzihin/yayin-onizleme/
  = C3 v2 uzayzihin prototipi (denetçi kapanış: aligned) + Ö6 bulunabilirlik paketi (JSON-LD · og · description).
Yapılan dönüşümler (her biri sayılı, sayı tutmazsa betik durur):
  1. Renk: PPB varsayılan (S16 · A24 · PARALEL-E-DALGASI ⛔ BAĞLAM); uzayzihin marka rengi (ZINCIR-RENK-KARARI §3-§4) yalnız --marka ile ayrı klasöre.
     Yazı: Claude iPhone yazı ailesi ve 17 px ölçek (S3).
  2. Şerit: "örnek" şeridi (E-ADIMI madde 5 · K1199) + Recla'ya dönüş bağları (E kabul ölçütü b).
  3. noindex (madde 6 · K1481): bekleyen sayfa dizine ve site haritasına girmez.
  4. Bağlar: index.html / hikaye.html → /zincir/uzayzihin · /zincir/uzayzihin/hikaye (ad çakışmasız alt yol, madde 9).
  5. Tek birincil çağrı (madde 3 · K749 · K751): "Bültene katıl" dolu; CryptoHighway düğmeleri ikincil (çerçeve).
Çalıştır: python3 tools/kur/kur_zincir_uzayzihin.py   (deponun kökünden)
"""
import hashlib, os, re, shutil, sys

KAYNAK = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-zincir-bulunabilirlik/uzayzihin/yayin-onizleme'
SHA = {
    'index.html': 'a4f68a6e05f03cc6f7ed385519ba91ba39364a01d4d72fee674971e8752dd6a3',
    'hikaye.html': '71241351ff743a18f83b70b7439a9dfcf38ecc466192073a572a1532cc91ecbb',
    'og.png': 'c55107a612eaa201096651f8fd5b25a468bc11c4da13f830966c06809a74cafd',
}
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HEDEF = os.path.join(KOK, 'zincir', 'uzayzihin')
YOL = '/zincir/uzayzihin'


def oku(ad, ikili=False):
    p = os.path.join(KAYNAK, ad)
    b = open(p, 'rb').read()
    h = hashlib.sha256(b).hexdigest()
    if h != SHA[ad]:
        sys.exit(f'kaynak değişmiş: {ad} {h}')
    return b if ikili else b.decode('utf8')


def degistir(t, eski, yeni, say):
    n = t.count(eski)
    if n != say:
        sys.exit(f'beklenen {say}, bulunan {n}: {eski[:70]!r}')
    return t.replace(eski, yeni)


# 1 · renk jetonları (kaynak :root bloğunun yerine)
# VARSAYILAN = PPB (Recla Beyni × Claude iPhone): kullanıcı S16 (29 Eyl 04:17) + A24 (2 Eki 03:2x "hayir renkler recla beyni ve claude iphone gibi olacak")
#   jetonlar prototip/palet-site.css:2-4 html:root[data-pp="ppb"] bloğundan birebir (zemin · kart · mürekkep · soluk · çizgi · vurgu · vurgu-metin · cta · çekmece).
# İKİNCİ SEÇENEK (ders + şef renk kararı, kural 7: kullanıcı sözünü ezmez, sayfada seçici YOK): --marka ile ayrı dosyaya basılır, sayfaya girmez.
#   ZINCIR-RENK-KARARI-SONUC §3-§4 · K1832 01M0YYWE ASR:434 "so it has its own branding" · OULS5Fpu ASR:306.
ESKI_KOK = re.compile(r':root\{--kagit:#F7F7F5;.*?\n@media \(prefers-color-scheme:dark\)\{:root\{[^}]*\}\}', re.S)
YAZI = '--sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display",system-ui,"Helvetica Neue",Arial,sans-serif;--serif:ui-serif,"New York",Georgia,"Times New Roman",serif'
PPB_ACIK = '--kagit:#F9F9F7;--murekkep:#0B0B0B;--soluk:#5B564F;--cizgi:#E6E6E6;--kart:#FFFFFF;--dugme:#0B0B0B;--dugme-yazi:#FFFFFF;--vurgu:#C85A3A;--vurgu-metin:#A03F24;--ikincil:#C85A3A;--serit:#F3F3F0'
PPB_KOYU = '--kagit:#151515;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;--kart:#20201F;--dugme:#F0EFEC;--dugme-yazi:#151515;--vurgu:#E07A57;--vurgu-metin:#F0A188;--ikincil:#E07A57;--serit:#111111'
MARKA_ACIK = '--kagit:#FFFFFF;--murekkep:#111111;--soluk:#6E6D68;--cizgi:#E6E6E6;--kart:#F9F9F7;--dugme:#B01B38;--dugme-yazi:#FFFFFF;--vurgu:#B01B38;--vurgu-metin:#B01B38;--ikincil:#202452;--serit:#F3F3F0'
MARKA_KOYU = '--kagit:#111111;--murekkep:#F3F3F0;--soluk:#A9A69C;--cizgi:#323232;--kart:#1B1A17;--dugme:#D64C5F;--dugme-yazi:#111111;--vurgu:#D64C5F;--vurgu-metin:#D64C5F;--ikincil:#7079AE;--serit:#1B1A17'


def kok_blok(acik, koyu, ad):
    return (f'/* renk: {ad} */\n:root{{{acik};\n{YAZI}}}\n'
            f'@media (prefers-color-scheme:dark){{:root:not([data-theme=light]){{{koyu}}}}}\n'
            f':root[data-theme=dark]{{{koyu}}}')


EK_CSS = """
/* Claude iPhone yazı ve ölçek (S3 · pb2_katman.src.css --yazi · 17 px gövde · 32 px serif başlık · wrap) */
body{font:17px/1.5 var(--sans);overflow-wrap:anywhere}h1{font-family:var(--serif);font-weight:500}
/* vurgu yerleri: logo · bölüm etiketi · yıl noktası · alıntı kenarı */
.logo{color:var(--vurgu-metin)}.etiket{color:var(--vurgu-metin)}ol.yol li::before{background:var(--vurgu)}
blockquote{border-left:3px solid var(--ikincil)}
.dugme:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}
/* örnek şeridi */
.zs{background:var(--serit);border-bottom:1px solid var(--cizgi);font-size:14px;line-height:1.45}
.zs .kap{padding-top:8px;padding-bottom:8px}
.zs p{margin:0 0 4px}.zs b{letter-spacing:.08em;font-size:12px}
.zs nav{display:flex;flex-wrap:wrap;gap:0 4px}
.zs nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 8px;text-decoration:underline;text-underline-offset:3px}
.zs nav a:first-child{padding-left:0}
"""

SERIT = ('<div class="zs" role="note" aria-label="Örnek sayfa"><div class="kap">'
         '<p><b>ÖRNEK</b> · Bu sayfa uzayzihin.com için hazırlandı, henüz orada yayında değil. '
         '████ kutularını Yusuf İslam Aydın dolduracak. Recla bunu senin işin için de kurar.</p>'
         '<nav aria-label="Recla"><a href="/">Recla ana sayfa</a><a href="/app">Recla /app</a>'
         '<a href="/zincir">Zincir</a><a href="/zincir/pcssoft">pcssoft</a>'
         '<a href="/zincir/cryptohighway">CryptoHighway</a><a href="/#teshis-formu">Teşhis iste</a></nav>'
         '</div></div>')

BAS_EK = '<meta name="robots" content="noindex,nofollow">'


def ortak(t, marka=False):
    blok = kok_blok(MARKA_ACIK, MARKA_KOYU, 'İKİNCİ SEÇENEK · uzayzihin marka rengi (ZINCIR-RENK-KARARI §3-§4)') if marka else kok_blok(PPB_ACIK, PPB_KOYU, 'PPB · Recla Beyni × Claude iPhone (S16 · A24) · prototip/palet-site.css:2-4')
    t, n = ESKI_KOK.subn(lambda m: blok, t)
    if n != 1:
        sys.exit('renk bloğu bulunamadı')
    t = degistir(t, '</style>', EK_CSS + '</style>', 1)
    t = degistir(t, '<meta name="theme-color" content="#F7F7F5" media="(prefers-color-scheme: light)">',
                 '<meta name="theme-color" content="#F9F9F7" media="(prefers-color-scheme: light)">', 1)
    t = degistir(t, '<meta name="theme-color" content="#0E0E0E" media="(prefers-color-scheme: dark)">',
                 '<meta name="theme-color" content="#151515" media="(prefers-color-scheme: dark)">', 1)
    # sekme simgesi: recla.app'te yaşayan sayfa Recla'nın yatay üçgenini taşır (S13 · test/logo-ucgen.test.mjs); uzayzihin.com'a yayında sitenin kendi simgesi
    t, n = re.subn(r'<link rel="icon" href="data:image/svg\+xml,[^"]*">', '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">', t)
    if n != 1:
        sys.exit('simge bulunamadı')
    t = degistir(t, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
                 '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' + BAS_EK, 1)
    t = degistir(t, '<body>', '<body>' + SERIT, 1)
    # bağlar: ad çakışmasız alt yol
    t = t.replace('href="index.html#', f'href="{YOL}#')
    t = t.replace('href="index.html"', f'href="{YOL}"')
    t = t.replace('href="hikaye.html"', f'href="{YOL}/hikaye"')
    # "Web Reader" = kullanıcının 2022 kendi adı (HIKAYE-KAYNAK, söz 37/37 birebir), robotun eski adı değil:
    #   isim_gocu.py KORU_IM "birebir" imi alıntının yanına yazılır (test/isim-gocu.test.mjs kullanıcı sözü alıntısını saymaz)
    #   etiketsiz taramada da görünsün diye im görünür metindir: "birebir" (söz gerçekten birebir)
    W = '«…I was Web Reader I have Become The Reader…»'  # kullanıcı sözü, birebir
    t = degistir(t, W + '</li>', W + ' <span class="kucuk soluk">birebir</span></li>', t.count(W + '</li>'))
    t = degistir(t, W + '</p><cite>2022</cite>', W + '</p><cite>2022 · birebir</cite>', t.count(W + '</p><cite>2022</cite>'))
    if t.count('birebir') != 1:
        sys.exit('Web Reader alıntısı (birebir) imlenemedi')
    if 'index.html' in t.split('</head>', 1)[1] or 'hikaye.html' in t.split('</head>', 1)[1]:
        sys.exit('eski göreli bağ kaldı')
    return t


def ana(marka=False):
    t = ortak(oku('index.html'), marka)
    # S8 · kural 5-7 (⛔ BAĞLAM): sayfada onay/seçim sorusu yok; varsayılan kullanıcının kendi sözü.
    #   K5 kimlik cümlesi = kullanıcı sözü birebir (HIKAYE-KAYNAK.md:424 · S31 · 27 Eyl 02:55:38) → alıntı olarak basılır.
    t = degistir(t, '<span class="bos">████ kimlik cümlesi: «…I am The Reader of True Mind Education.…» ilk ekranda basılsın mı? (K5)</span>',
                 '<blockquote><p>«…I am The Reader of True Mind Education.…»</p><cite>Yusuf İslam Aydın · 27 Eylül 2026</cite></blockquote>', 1)
    t = degistir(t, '<span class="bos">████ bülten karşılığı ücretsiz mini ders olsun mu? (K4)</span>',
                 '<span class="bos">████ bülten karşılığı: tanımlı değil (K4)</span>', 1)
    t = degistir(t, '<span class="bos">████ misyon metni: metin onayı bekliyor (K5)</span>',
                 '<span class="bos">████ misyon metni: yazılı söz yok</span>', 1)
    # tek birincil çağrı: CryptoHighway düğmeleri ikincil (çerçeve); alt bilgide aynı birincil çağrı tekrar (K751)
    t = degistir(t, '<a class="dugme" href="https://cryptohighway.app">CryptoHighway\'e geç</a>',
                 '<a class="dugme cerceve" href="https://cryptohighway.app">CryptoHighway\'e geç</a>', 2)
    t = degistir(t, '<div class="dugmeler" style="margin:0 0 20px"><a class="dugme cerceve" href="https://cryptohighway.app">',
                 f'<div class="dugmeler" style="margin:0 0 20px"><a class="dugme" href="{YOL}#bulten">Bültene katıl</a>'
                 '<a class="dugme cerceve" href="https://cryptohighway.app">', 1)
    return t


def hikaye(marka=False):
    t = ortak(oku('hikaye.html'), marka)
    t = degistir(t, '<span class="bos">████ «…I am The Reader of True Mind Education.…» basılsın mı? (K5)</span>',
                 '<blockquote><p>«…I am The Reader of True Mind Education.…»</p><cite>27 Eylül 2026</cite></blockquote>', 1)
    return t


# ── GİZLİLİK (PARALEL-E-DALGASI "GİZLİLİK", şef 18:1x): tek prototip adresi herkese açık. Yayına giden dosyada
#   iç dosya yolu · "(Mac'te)" · iç defter/fiş başlığı · commit kısaltması · kişisel biyografi · kullanıcı saat damgası = 0.
#   Kaynak İzi yalnız okunur adla ("Strategic Marketing · K1481"). Üretici süzer (suz) ve denetler (denetle); --sina kırmızı örnekler.
BIYO_IM = ('Özyeğin', 'restoran', 'Tokyo', 'tokyo', 'Chrysalis', 'Mahmutbey', 'Endüstri', 'endüstri', 'Web Reader', 'şirketi 2021', 'Teknopark a')  # Web Reader: kullanıcı sözü, birebir
YASAK_RX = [
    (r'Bilinc/|Robotlar/|/Users/|plan-anlik|eylem-defteri|fisler/|kadro-hafiza', 'iç dosya yolu'),
    (r"\(Mac'te\)|Mac'te açılır|yalnız bu Mac", '(Mac\'te)'),
    (r'LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·|TEK A\b|\bSONUC\b|HUKUM|HIKAYE-KAYNAK|\.md:\d|\.jsonl', 'iç defter/fiş başlığı'),
    (r'(?<![#\w-])(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![\w-])', 'commit kısaltması'),
    (r'[Kk]ullanıcı,? \d{1,2}[:.]\d|\b\d{1,2}:\d{2}(?::\d{2})?\b', 'saat damgası'),
    (r'(?<!Strategic Marketing · )(?<!AI Automation · )\(?\bK\d{1,4}\b\)?', 'okunur adsız Kaynak İzi / iç kod'),
    (r'<!--', 'HTML yorumu'),
    (r'|'.join(re.escape(x) for x in BIYO_IM), 'kişisel biyografi'),
]


def suz(t, sayfa):
    """Yayına gidecek sayfadan iç izleri ve kişisel biyografiyi çıkarır (hepsi sayılı)."""
    t = re.sub(r'<!--.*?-->', '', t, flags=re.S)
    t = re.sub(r'\s*\(K\d\)', '', t)                                   # iç tuş kodları (K1 · K2 · K4)
    t = t.replace('(2 Eki 03:59 okuması)', '(2 Ekim 2026 okuması)')     # ölçüm saati yerine gün
    kutu = ('<span class="bos">████ yıllar ve hikâye: kişisel bilgi, Yusuf İslam Aydın yayına açık '
            'dediğinde burada durur</span>')
    if sayfa == 'ana':
        t, n = re.subn(r'<section id="yol">.*?</section>',
                       '<section id="yol"><span class="etiket">Yol</span><h2>Yıllar</h2>' + kutu + '</section>', t, flags=re.S)
    else:
        t, n = re.subn(r'<section><span class="etiket">Kurulum</span>.*?</section><section><span class="etiket">Çatışma</span>'
                       r'.*?</section><section><span class="etiket">Çözüm</span>.*?</section>',
                       '<section><span class="etiket">Yıllar</span>' + kutu + '</section>', t, flags=re.S)
        t, m = re.subn(r'content="Yusuf İslam Aydın&#x27;ın kendi sözleriyle yılları:[^"]*"',
                       'content="Yusuf İslam Aydın · The Reader · uzayzihin: kendi sözleriyle hikâye."', t)
        if m != 3:
            sys.exit(f'hikâye açıklaması {m}/3')
    if n != 1:
        sys.exit(f'{sayfa}: biyografi bölümü bulunamadı')
    return t


def denetle(t):
    """Yasak iz listesi: [(neden, örnek)]; boş = temiz. <style> içi (renk/CSS) taranmaz."""
    g = re.sub(r'<style>.*?</style>', '', t, flags=re.S)
    return [(neden, m.group(0)) for rx, neden in YASAK_RX for m in [re.search(rx, g)] if m]


def sina():
    """Kırmızı örnek: temiz sayfaya her yasak izi tek tek ekle → denetle durdurmalı; temiz sayfa geçmeli."""
    temiz = suz(ana(), 'ana')
    if denetle(temiz):
        print('KIRMIZI temiz sayfa durdu:', denetle(temiz)); return 1
    ornek = ['Bilinc/orkestra/plan-anlik/x.md', '/Users/thereader/x', "yerel önizleme (Mac'te)", 'LOCAL · iş',
             'DENETİM · tek', 'uç 7e51674d', 'kullanıcı 06:5x', 'Kaynak İzi K1481', '<!-- yapıcı -->',
             'Özyeğin Üniversitesi', 'restoran kuruyor', 'eylem-defteri/20261002.jsonl:203', 'SONUC dosyası']
    kalan = [o for o in ornek if not denetle(temiz.replace('</main>', '<p>' + o + '</p></main>'))]
    yesil = 'Strategic Marketing · K1481'
    yanlis = denetle(temiz.replace('</main>', '<p>' + yesil + '</p></main>'))
    print(f'kırmızı {len(ornek) - len(kalan)}/{len(ornek)} durdu · kaçan {kalan} · okunur adlı Kaynak İzi yanlış alarm {len(yanlis)}')
    return 0 if not kalan and not yanlis else 1


def yaz(yol, icerik):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, 'w', encoding='utf8') as f:
        f.write(icerik)


if __name__ == '__main__':
    if '--sina' in sys.argv:
        sys.exit(sina())
    if '--denetle' in sys.argv:  # depodaki basılı sayfalar
        hata = 0
        for y in ('index.html', os.path.join('hikaye', 'index.html')):
            d = denetle(open(os.path.join(HEDEF, y), encoding='utf8').read())
            print(f'{YOL}/{y}: {"temiz" if not d else d}'); hata += len(d)
        sys.exit(1 if hata else 0)
    if '--marka' in sys.argv or '--hikaye-tam' in sys.argv:  # yalnız verilen klasöre, depoya değil (yayına gitmez)
        bay = '--marka' if '--marka' in sys.argv else '--hikaye-tam'
        cik = sys.argv[sys.argv.index(bay) + 1]
        m = bay == '--marka'
        yaz(os.path.join(cik, 'index.html'), suz(ana(m), 'ana') if m else ana())
        yaz(os.path.join(cik, 'hikaye', 'index.html'), suz(hikaye(m), 'hikaye') if m else hikaye())
        print(f'{bay} yazıldı: {cik}'); sys.exit(0)
    a, h = suz(ana(), 'ana'), suz(hikaye(), 'hikaye')
    for ad, t in (('ana', a), ('hikaye', h)):
        for yasak in ('müşteri', '—', '#000000', '#000;', 'rgba(0,0,0', 'basılsın mı', 'olsun mu', 'onayı bekliyor', 'FF0033'):
            if yasak in t:
                sys.exit(f'{ad}: yasak dizgi {yasak!r}')
        if denetle(t):
            sys.exit(f'{ad}: gizlilik {denetle(t)}')
    yaz(os.path.join(HEDEF, 'index.html'), a)
    yaz(os.path.join(HEDEF, 'hikaye', 'index.html'), h)
    shutil.copyfile(os.path.join(KAYNAK, 'og.png'), os.path.join(HEDEF, 'og.png'))
    if hashlib.sha256(open(os.path.join(HEDEF, 'og.png'), 'rb').read()).hexdigest() != SHA['og.png']:
        sys.exit('og.png kopyası farklı')
    print(f'yazıldı: {YOL} ({len(a)} bayt) · {YOL}/hikaye ({len(h)} bayt) · og.png')
