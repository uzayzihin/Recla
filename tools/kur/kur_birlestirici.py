#!/usr/bin/env python3
# TEK BİRLEŞTİRİCİ adımları (2 Eki · şef Recla Move [87765c] · fiş 20261002-1857 · liste plan-anlik/20261002-E-BIRLESTIRICI-LISTESI.md).
# E dalgası parçalarının (tools/kur/parca/*.json) sayfalara dokunan ortak işleri; her adım tekrar koşturulabilir (yerinde, sayım kapılı).
#   B19 · asistan: parca/asistan.json "ekle" → kapsamdaki her sayfaya <link> (</head> öncesi) + <script defer> (</body> öncesi)
#   python3 tools/kur/kur_birlestirici.py --asistan [--sina]
#   ic-bag: tek sayfadan bağ alan sayfalara kendi bağlamındaki ikinci bir sayfadan statik bağ (IC_BAG; sayfa üreticilerinden sonra koşar)
#   python3 tools/kur/kur_birlestirici.py --ic-bag [--sina]
import json, pathlib, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
PARCA = K / 'tools/kur/parca'
# birleştirmede gelen yeni Recla sayfaları (parca/asistan.json kapsam: /mentor, /satin-al, /sss, /ajan, /zincir önizleme);
# /zincir/<site> sayfaları başka markanın önizlemesi (kendi rengi), Recla asistanı konmaz.
YENI_RECLA = ('mentor/index.html', 'satin-al/index.html', 'satin-al/sirada/index.html',
              'zincir/index.html', 'teshis/takip/index.html', 'teshis/tesekkur/index.html')
# /app/runkeyboard: parca/asistan.json kapsamında yok ve sayfanın kendi kapısı (test/runkeyboard) yerel olmayan bağlantıyı reddeder → konmaz


def asistan_kume():
    e = json.loads((PARCA / 'asistan.json').read_text())['ekle']
    return e, list(dict.fromkeys(list(e['sayfalar_olculen']) + [x for x in YENI_RECLA if (K / x).exists()]))


def asistan_ekle(rel, s):
    """Tek sayfa (dosyaya dokunmaz): sayfa asistan kapsamındaysa <link> + <script> eklenmiş metin; değilse aynı metin.
    E zincir-menu (2 Eki): üretici (kur_mentor) kendi sayfasını basarken bunu çağırır; --asistan adımı sonra koşunca değişen 0."""
    e, kume = asistan_kume()
    if rel not in kume: return s
    bas, son = e['head'], e['body_sonu']
    if bas not in s:
        if s.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, s.count('</head>')))
        s = s.replace('</head>', bas + '</head>')
    if son not in s:
        if s.count('</body>') != 1: sys.exit('DURDU · %s: </body> %d kez' % (rel, s.count('</body>')))
        s = s.replace('</body>', son + '</body>')
    return s


def asistan(sina=False):
    e = json.loads((PARCA / 'asistan.json').read_text())['ekle']
    bas, son = e['head'], e['body_sonu']
    kume = list(dict.fromkeys(list(e['sayfalar_olculen']) + [x for x in YENI_RECLA if (K / x).exists()]))
    eksik, yazilan = [], []
    for rel in kume:
        p = K22.yol(K, rel)
        if not p.exists():
            eksik.append(rel); continue
        s = p.read_text(encoding='utf-8'); y = s
        if bas not in y:
            if y.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, y.count('</head>')))
            y = y.replace('</head>', bas + '</head>')
        if son not in y:
            if y.count('</body>') != 1: sys.exit('DURDU · %s: </body> %d kez' % (rel, y.count('</body>')))
            y = y.replace('</body>', son + '</body>')
        if y != s:
            yazilan.append(rel)
            if not sina: p.write_text(y, encoding='utf-8')
    if eksik: sys.exit('DURDU · asistan kapsamında dosya yok: %s' % eksik)
    print('asistan: kapsam %d sayfa · %s %d' % (len(kume), 'eklenecek' if sina else 'eklendi', len(yazilan)))
    return 0 if not (sina and yazilan) else 1


RC_SAYFA = ('zincir/index.html', 'developers.html')   # TUR 3 · D1 (şef 6 Eki): Vercel /developers'ta developers.html'i sunar; developers/index.html prototipte gölgedeydi, kaldırıldı
# B6: ortak katmanı olmayan Recla sayfaları (/zincir/<site> başka marka: konmaz)
# Tur 2 main birleşimi (5 Eki): üreticisi bloğu basmayan veri sayfaları (kur_r · kur_hareket · kur_log). Yeniden basımda rc-proto
#   (pb2-css · bb-css · pb2-site) düşüyordu (ppb-palet F1 · tek-kars); blok tek-son'da 9 sayfada hakkimizda'nınkiyle bayt eşitti.
#   Zincirde üreticilerden sonra, kur_tek_son'dan önce koşar.
RC_SAYFA += ('robots.html', 'robots/kadro/index.html', 'robots/hareket/index.html', 'robots/satis/log/index.html',
             'robots/site/log/index.html', 'robots/kurulum/log/index.html', 'robots/organizasyon/log/index.html',
             'robots/musteri-bulma/log/index.html')
# 6 Eki (tek /app çekmecesi · kullanıcı "tüm recla.app üzerindeki her yerden aktif bir şekilde ulaşabilir"): main #145 ile gelen 16 rol günlüğü
#   ortak katmanı hiç almamıştı (sol üstte "money in" yoktu); aynı yol: rc-proto bloğu → kur_tek_son → kur_pb_v2_site.
RC_SAYFA += ('robots/altyapi/log/index.html',
             'robots/app/log/index.html',
             'robots/denetci/log/index.html',
             'robots/devir/log/index.html',
             'robots/geo/log/index.html',
             'robots/hesap/log/index.html',
             'robots/icerik/log/index.html',
             'robots/kayit/log/index.html',
             'robots/kaynak-izi/log/index.html',
             'robots/kontrol/log/index.html',
             'robots/moneyin/log/index.html',
             'robots/musteri/log/index.html',
             'robots/olcum/log/index.html',
             'robots/portal/log/index.html',
             'robots/prototip/log/index.html',
             'robots/sistem/log/index.html',
             'vaka/zincir/index.html', 'unsubscribe.html')   # aynı durum: sitemap'te, katmansız
ROBOT_SAYFA = ()
# E mentor-rk (2 Eki, şef kararı · onarım 1): /app/runkeyboard listeden çıktı. Katman o sayfada veri çekmiyordu (10 sn sonra da
#   'veri okunuyor…', tuval boş) ve kareli zemini getiriyordu; sayfa /app'in Claude iPhone dilinde, katmansız (test/e-mentor-rk).
# /app/runkeyboard: kendi kapısı (test/runkeyboard) localStorage · palet anahtarı taşıyan rc-proto bloğunu reddeder → şef kararı (2 Eki B6,
#   S5 "robotlar her yerde"): yalnız robot katmanı = Recla Beyni baş bloğu (kur_beyin_her_yer.bas_blok: bb-css + baş gözlemcisi + beyin-katman.js), rc-proto'suz.
#   Bir kez konduktan sonra kur_tek_sahne --bb öteki sayfalarla birlikte tazeler.


def rcproto(sina=False):
    """B6 · ortak katman: <!--rc-proto--> … <!--/rc-proto--> bloğu hakkimizda.html'den bayt bayt (kur_satin_al.py ile aynı yol);
    bloğu olan sayfada yenilenir, olmayanda </head> öncesine konur. Sonra kur_tek_sahne (baş blokları · --bb) ve kur_pb_v2_site tazeler."""
    BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
    k = (K22.yol(K, 'hakkimizda.html')).read_text(encoding='utf-8')
    blok = k[k.index(BAS):k.index(SON) + len(SON)]
    yaz = []
    for rel in RC_SAYFA:
        p = K22.yol(K, rel); s = p.read_text(encoding='utf-8')
        if BAS in s:
            y = s[:s.index(BAS)] + blok + s[s.index(SON) + len(SON):]
        else:
            if s.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, s.count('</head>')))
            y = s.replace('</head>', blok + '</head>')
        if y != s:
            yaz.append(rel)
            if not sina: p.write_text(y, encoding='utf-8')
    print('rc-proto: %d sayfa · %s %d' % (len(RC_SAYFA), 'yazılacak' if sina else 'yazıldı', len(yaz)))
    return 0 if not (sina and yaz) else 1


def robot(sina=False):
    sys.path.insert(0, str(K / 'tools/kur'))
    import kur_beyin_her_yer as bh
    blok = bh.bas_blok(); yaz = []
    for rel in ROBOT_SAYFA:
        p = K22.yol(K, rel); s = p.read_text(encoding='utf-8')
        if '<!--rc-proto-->' in s: sys.exit('DURDU · %s: rc-proto var (robot katmanı rc-proto\'suz basılır)' % rel)
        if 'id="bb-css"' in s:  # kur_tek_sahne --bb yalnız pb2-css'li sayfaları tazeler → bu sayfa burada tazelenir
            i = s.index('<style id="bb-css">'); j = s.index('<script src="/prototip/beyin-katman.js" defer></script>', i) + len('<script src="/prototip/beyin-katman.js" defer></script>')
            y = s[:i] + blok + s[j:]
            if y != s:
                yaz.append(rel)
                if not sina: p.write_text(y, encoding='utf-8')
            continue
        if s.count('</head>') != 1: sys.exit('DURDU · %s: </head> %d kez' % (rel, s.count('</head>')))
        yaz.append(rel)
        if not sina: p.write_text(s.replace('</head>', blok + '</head>'), encoding='utf-8')
    print('robot katmanı: %d sayfa · %s %d' % (len(ROBOT_SAYFA), 'yazılacak' if sina else 'yazıldı', len(yaz)))
    return 0 if not (sina and yaz) else 1


# İç bağ listesi · (bağ veren sayfa, eski parça, yeni parça). Yeni parça sayfada bir kez varsa geçer; yoksa eski parça tam bir kez bulunup değişir; başka sayı = DURUR.
IC_BAG = [
    ('mentor/index.html',  # /app/mentor
     '<a class="ikincil" href="/app" data-tr="Uygulamayı aç" data-en="Open the app">Uygulamayı aç</a>',
     '<a class="ikincil" href="/app" data-tr="Uygulamayı aç" data-en="Open the app">Uygulamayı aç</a>'
     ' <a class="ikincil" href="/app/mentor" data-tr="Mentoru uygulamada aç" data-en="Open the mentor in the app">Mentoru uygulamada aç</a>'),
    ('robots/hareket/index.html',  # /robots/kadro
     '<p class="hk-baslik"><span data-i18n="k103">',
     '<p class="hh-kisa"><a href="/robots/kadro" data-tr="Bu işleri yapan kadro, ad ad →" data-en="The team doing this work, by name →">'
     'Bu işleri yapan kadro, ad ad →</a></p><p class="hk-baslik"><span data-i18n="k103">'),
    ('vaka/recla-geo/index.html',  # /vaka/oncesi-sonrasi
     '</section><section class="son">',
     '<p><a href="/vaka/oncesi-sonrasi" data-tr="Öncesi ve sonrası: ölçülmüş işler →" data-en="Before and after: measured work →">'
     'Öncesi ve sonrası: ölçülmüş işler →</a></p></section><section class="son">'),
    ('iletisim.html',  # /teshis/tesekkur: "5 dakika içinde telefon" satırı, formdan sonra sırada ne olduğunu anlatan sayfaya
     '<td data-tr="5 dakika içinde telefon" data-en="A phone call within 5 minutes">5 dakika içinde telefon</td>',
     '<td><a href="/teshis/tesekkur" data-tr="5 dakika içinde telefon" data-en="A phone call within 5 minutes">5 dakika içinde telefon</a></td>'),
]


def ic_bag_uygula(metin, eski, yeni):
    """(yeni metin, durum) · durum: 'yerinde' | 'uygulandı' | hata dizgesi."""
    if metin.count(yeni) == 1:
        return metin, 'yerinde'
    if metin.count(yeni) > 1:
        return metin, 'yeni parça %d kez' % metin.count(yeni)
    if metin.count(eski) != 1:
        return metin, 'eski parça %d kez (1 beklenir)' % metin.count(eski)
    return metin.replace(eski, yeni, 1), 'uygulandı'


def ic_bag(sina=False):
    hata, yazilan = [], []
    for yol, eski, yeni in IC_BAG:
        f = K / yol
        if not f.exists():
            hata.append('%s yok' % yol); continue
        s = f.read_text(encoding='utf-8')
        t, durum = ic_bag_uygula(s, eski, yeni)
        if durum not in ('yerinde', 'uygulandı'):
            hata.append('%s: %s' % (yol, durum)); continue
        if durum == 'uygulandı':
            yazilan.append(yol)
            if not sina: f.write_text(t, encoding='utf-8')
    if sina:
        kirmizi = 0
        ornekler = [('<p>z</p>', 'hata'), ('<i>a</i><i>a</i>', 'hata'), ('<b>a</b><b>a</b>', 'hata'), ('<i>a</i>', 'uygulandı'), ('<b>a</b>', 'yerinde')]
        for metin, beklenen in ornekler:
            _, d = ic_bag_uygula(metin, '<i>a</i>', '<b>a</b>')
            kirmizi += (d if d in ('uygulandı', 'yerinde') else 'hata') == beklenen
        print('ic-bag kırmızı sınama %d/%d' % (kirmizi, len(ornekler)))
        if kirmizi != len(ornekler): hata.append('kırmızı sınama %d/%d' % (kirmizi, len(ornekler)))
    if hata: sys.exit('DURDU · ic-bag: ' + ' · '.join(hata))
    print('ic-bag: %d bağ · %s %d %s' % (len(IC_BAG), 'uygulanacak' if sina else 'uygulandı', len(yazilan), yazilan))
    return 1 if (sina and yazilan) else 0


# E zincir-menu (2 Eki · şef Recla Move [87765c] · fiş 20261002-2332 · VAAT S6 "her yerden her yere"): /zincir/<site> sayfalarına
#   / ve /app'teki ana menü (ortak Claude iPhone çubuğu + çekmece, pb2-site-js) aynı kaynaktan gelir: hakkimizda.html'in rc-proto bloğu
#   bayt bayt alınır, yalnız iki parça çıkarılır: Recla Beyni baş bloğu (bb-css + gözlemci + beyin-katman.js; robotlar başka markanın
#   sayfasında uçmaz, B6 kararı) ve prototip şeridi (serit.js). Çubuğun yeri sayfanın başında ortak yer tutucudur (kur_tek_onarim.BAS_YER):
#   sayfanın kendi <header class="ust"> başlığı (uzayzihin) çubuğa dönüşmez, işletmenin başlığı olarak kalır.
#   Üreticiler (kur_zincir_cryptohighway · kur_zincir_uzayzihin) basarken zincir_menu_bas()'ı çağırır; /zincir/pcssoft'un üreticisi yok →
#   ortak katman değişince bu adım üçünü birden tazeler: python3 tools/kur/kur_birlestirici.py --zincir-menu [--sina]
# Onarım 1 (3 Eki · denetçi hükmü E-ZINCIR-MENU-DENETCI-HUKUM "ana menü 4 sayfada yok"): marka sayfaları + uzayzihin/hikaye de
#   aynı menüyü taşır. pcssoft/marka'nın üreticisi yok → yalnız bu adım basar; ötekiler kendi üreticisinde de basılır (tekrar koşturulabilir).
ZINCIR_MENU = ('zincir/pcssoft/index.html', 'zincir/cryptohighway/index.html', 'zincir/uzayzihin/index.html',
               'zincir/pcssoft/marka/index.html', 'zincir/cryptohighway/marka/index.html',
               'zincir/uzayzihin/marka/index.html', 'zincir/uzayzihin/hikaye/index.html')
BB_RE = r'<style id="bb-css">.*?</style><script>\(function\(\)\{try\{var d=document,y=location\.pathname.*?</script><script src="/prototip/beyin-katman\.js" defer></script>'
SERIT_ETIKET = '<script src="/prototip/serit.js" defer></script>'
# Sayfanın kendi gövde kuralı (pcssoft · uzayzihin: body{overflow-wrap:anywhere}) menüye miras kalıyordu: çekmecedeki "The Run Keyboard"
#   alt satırı 375'te harf harf kırılıyordu (189 px ↔ /hakkimizda 78 px). Menü, sayfa CSS'inden bu tek kuralla ayrılır; ortak bileşen değişmez.
#   Çekmece açılınca gövdeye taşındığı için (pb2_site.src.js) seçici başlık değil #menu-panel.
YALITIM = '<style id="zincir-menu">header.ust-menu,#menu-panel{overflow-wrap:normal}</style>'


def zincir_menu_blok():
    import re
    BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
    k = (K22.yol(K, 'hakkimizda.html')).read_text(encoding='utf-8')
    blok = k[k.index(BAS):k.index(SON) + len(SON)]
    if blok.count(SERIT_ETIKET) != 1: sys.exit('DURDU · zincir menü: hakkimizda bloğunda serit.js %d kez' % blok.count(SERIT_ETIKET))
    if len(re.findall(BB_RE, blok, re.S)) != 1: sys.exit('DURDU · zincir menü: hakkimizda bloğunda Recla Beyni baş bloğu 1 değil')
    blok = re.sub(BB_RE, '', blok.replace(SERIT_ETIKET, ''), flags=re.S)
    for zorunlu in ('id="pb2-css"', 'id="pb2-site"', 'id="pb2-site-js"'):
        if zorunlu not in blok: sys.exit('DURDU · zincir menü: blokta %s yok' % zorunlu)
    return blok


# Onarım 2 (3 Eki · şef kararı: "zincir marka sayfaları kendi markalarının nötr tonlarını korur. pcssoft/marka'nın zemini #FFFFFF kalacak" ·
#   denetçi 2. tur: "marka sayfalarında blok uygulanmayacak"): ortak blok sayfanın değişkenlerini !important ile ezer — pb2-css
#   :root[data-zemin="duz"] (nötr 7) ve palet-site.css html:root[data-pp="ppb"] (vurgu · yazı ailesi · gölge …). Ölçüldü (d7498014):
#   pcssoft/marka --zemin #FFFFFF→#F9F9F7 · uzayzihin/marka --vurgu #B01B38→#C85A3A · uzayzihin --serif → sans.
#   Blok bayt bayt aynı kalır; arkasına sayfanın KENDİ :root kurallarından türetilen tek stil gelir: sayfanın tanımladığı her değişken,
#   aynı seçici yapısıyla, daha yüksek özgüllükle (:root → html:root:root:root = 0,3,1; palet en çok 0,3,1, koyu kural +1) ve !important.
#   Menünün kendi değişkenleri (--pb2-* · sayfanın tanımlamadığı ad) bloktan gelir; değişken tanımlamayan sayfaya stil basılmaz.
RENK_RE = r'<style id="zincir-renk">.*?</style>'
RENK_SECICI = 'html:root:root:root'


def zincir_renk(s):
    import re
    t = re.sub(r'<!--rc-proto-->.*?<!--/rc-proto-->', '', s, flags=re.S)
    t = re.sub(r'<!--rc-canli-css-->.*?<!--/rc-canli-css-->', '', t, flags=re.S)  # tek-son katmanı (kur_tek_son) sayfanın :root'u değil
    t = re.sub(RENK_RE, '', t, flags=re.S)
    css = ' '.join(re.findall(r'<style(?: id="[^"]*")?>(.*?)</style>', t, re.S))
    kural = []
    for m in re.finditer(r'(@media[^{]*\{)?\s*(:root[^{},]*)\{([^{}]*)\}', css):
        tok = [(n, v.strip()) for n, v in re.findall(r'(--[\w-]+)\s*:\s*([^;}]+)', m.group(3))]
        if not tok: continue
        r = RENK_SECICI + m.group(2).strip()[len(':root'):] + '{' + ';'.join('%s:%s!important' % nv for nv in tok) + '}'
        kural.append(m.group(1).strip() + r + '}' if m.group(1) else r)
    return '<style id="zincir-renk">' + ''.join(kural) + '</style>' if kural else ''


# K11 (fabrika kararı 4 Eki, plan-anlik/20261004-FABRIKA-KARARLARI-K-U.md · A138 VD3XtFoP "only one conversion goal and one action
#   for the visitor." · "No distractions, no multiple offers, no competing buttons."): iş ortağı sayfasında Recla kabuğu (ortak çubuk +
#   "Teşhis al" + çekmece + Recla Beyni) ve Recla eylemi kalkar; tek eylem markanın kendisidir. Sayfanın KENDİ metni ve kendi "Recla"
#   bağı kalır (S6). Yukarıdaki menü katmanı (2-3 Eki) bu sayfalardan sökülür; blok, yalıtım, renk ezmesi ve yer tutucu birlikte gider.
ORTAK_KABUKSUZ = ZINCIR_MENU + ('zincir/cryptohighway/mentor/index.html', 'p/sigma-center/index.html')


def ortak_kabuk_kaldir(s):
    """Recla kabuğunu söker (tekrar koşturulabilir): rc-proto bloğu · zincir-menu yalıtımı · zincir-renk · çubuk yer tutucusu · tek-son katmanı."""
    import re
    sys.path.insert(0, str(K / 'tools/kur'))
    from kur_tek_onarim import BAS_YER
    BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
    if s.count(BAS) > 1 or s.count(SON) != s.count(BAS): sys.exit('DURDU · ortak kabuk: rc-proto işareti bozuk')
    if BAS in s:
        s = s[:s.index(BAS)] + s[s.index(SON) + len(SON):]
    s = re.sub(RENK_RE, '', s.replace(YALITIM, ''), flags=re.S).replace(BAS_YER, '')
    # tek-son katmanı (kur_tek_son: rc-canli + rc-canli-css) yalnız kabuğu gizler; kabuksuz sayfada işi yok, kur_tek_son da basmaz
    s = re.sub(r'<!--rc-canli-->.*?<!--/rc-canli-->', '', s, flags=re.S)
    s = re.sub(r'<!--rc-canli-css-->.*?<!--/rc-canli-css-->', '', s, flags=re.S)
    return s


def zincir_menu_bas(s, blok=None):
    """K11: iş ortağı sayfası kabuksuz (ortak_kabuk_kaldir). Üreticiler (kur_zincir_*) bunu çağırır; eski menü basımı aşağıda, kullanılmaz."""
    return ortak_kabuk_kaldir(s)


def _zincir_menu_bas_k11_oncesi(s, blok=None):
    """Sayfaya menü bloğunu (</head> öncesi; varsa yenilenir) ve çubuğun yer tutucusunu (<body> hemen arkası) koyar. Tekrar koşturulabilir."""
    import re
    sys.path.insert(0, str(K / 'tools/kur'))
    from kur_tek_onarim import BAS_YER
    BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
    blok = blok or zincir_menu_blok()
    if s.count(BAS) > 1 or s.count(SON) != s.count(BAS): sys.exit('DURDU · zincir menü: rc-proto işareti bozuk')
    if BAS in s:
        s = s[:s.index(BAS)] + blok + s[s.index(SON) + len(SON):]
    else:
        if s.count('</head>') != 1: sys.exit('DURDU · zincir menü: </head> %d kez' % s.count('</head>'))
        s = s.replace('</head>', blok + '</head>')
    if YALITIM not in s:
        if s.count(SON) != 1: sys.exit('DURDU · zincir menü: rc-proto sonu 1 değil')
        s = s.replace(SON, SON + YALITIM)
    s = re.sub(RENK_RE, '', s, flags=re.S)
    if s.count(SON + YALITIM) != 1: sys.exit('DURDU · zincir menü: yalıtım stili blok arkasında değil')
    s = s.replace(SON + YALITIM, SON + YALITIM + zincir_renk(s))
    if BAS_YER not in s:
        m = re.search(r'<body[^>]*>', s)
        if not m or len(re.findall(r'<body[^>]*>', s)) != 1: sys.exit('DURDU · zincir menü: <body> 1 değil')
        s = s[:m.end()] + BAS_YER + s[m.end():]
    return s


def zincir_menu(sina=False):
    blok = zincir_menu_blok(); yaz = []
    for rel in ORTAK_KABUKSUZ:
        p = K22.yol(K, rel); s = p.read_text(encoding='utf-8'); y = zincir_menu_bas(s, blok)   # KA22: eski sayfa old/
        if y != s:
            yaz.append(rel)
            if not sina: p.write_text(y, encoding='utf-8')
    print('ortak kabuk (K11): %d sayfa · %s %d · blok %d bayt' % (len(ORTAK_KABUKSUZ), 'yazılacak' if sina else 'yazıldı', len(yaz), len(blok)))
    return 0 if not (sina and yaz) else 1


if __name__ == '__main__':
    if '--zincir-menu' in sys.argv[1:]:
        sys.exit(zincir_menu('--sina' in sys.argv[1:]))
    if '--robot' in sys.argv[1:]:
        sys.exit(robot('--sina' in sys.argv[1:]))
    if '--rcproto' in sys.argv[1:]:
        sys.exit(rcproto('--sina' in sys.argv[1:]))
    a = sys.argv[1:]
    if '--ic-bag' in a:
        sys.exit(ic_bag('--sina' in a))
    if '--asistan' in a:
        sys.exit(asistan('--sina' in a))
    sys.exit(__doc__ or 'kullanım: --asistan [--sina]')
