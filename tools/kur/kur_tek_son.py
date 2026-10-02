#!/usr/bin/env python3
"""TEK SON · prototip/tek'in son hâli "canlıya alınmış gibi" (şef 1 Eki 23:4x, kullanıcı 23:2x:
"sanki prototip tek onaylanmış ve canlıya almışız gibi … sadece prototip teki görmek deneyimlemek istiyorum").

Yalnız iki şey yapar, içerik ve renk değiştirmez:
  1. Kabuğu gizler: PROTOTİP/RECLA BEYNİ/sürüm şeridi (#rc-serit · Gezin haritası · Aa paneli · senaryo/renk/palet/tema seçicileri;
     serit.js yine yüklenir: rc-app/rc-var sınıfı, gövde düzeni ve yükseklik kuralları prototip/tek'teki gibi kalsın),
     /app sol açıklama paneli (.yan-not: 'Prototip: akış ve renk', 'Mevcut /app'), telefon renk şeridi (.renk-serit),
     geniş ekran telefon çerçevesi (.cihaz maketi → uygulamanın kendisi: ortada 733 px sütun, çerçeve/gölge/durum çubuğu yok;
     733 = Recla Beyni yan panelinin (.bb-yan) prototip/tek'te hesapladığı orta alan, yan panel yine sağ boşlukta kalır).
     Gövdenin 8 px tarayıcı boşluğu /app'te sıfır (şerit kalkınca üstte açılıyordu, telefonda tam ekran); onu dengeleyen
     Recla Beyni bandının -8 px kenarı da sıfır.
  2. Başka sürüme geçişi kapatır: ?palet= ?tema= ?baslik= ?zemin= ?olcek= ?wrap= ?onizle= adresten silinir, kayıtlı seçim
     (localStorage rc-proto · rc-pb2) okunmaz; /app'te senaryo B · C, 'mevcut' rengi ve B · C derin ekranları hash'ten düşer.
     Sonuç: her açılış prototip/tek'in kendi açılış varsayılanı (palet PPB · tema cihaz · senaryo A · renk ff).

Kullanım: python3 tools/kur/kur_tek_son.py            → işaretli blokları basar (tekrar koşturulabilir, bayt eşit)
          python3 tools/kur/kur_tek_son.py --sina     → yazmadan denetler; basılmamış/eski sayfa varsa çıkış 1
"""
import pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
HARIC = ('tools/', 'test/', 'node_modules/', 'outputs/', 'docs/')
BAS, SON = '<!--rc-canli-->', '<!--/rc-canli-->'
CBAS, CSON = '<!--rc-canli-css-->', '<!--/rc-canli-css-->'
SURUM = 'prototip/tek 5f9dbd4a · tek-son: kabuk gizli, seçimler açılış varsayılanında'

# Hash belirteçleri (app/index.html isaretOku · AKIS · DERIN.kz): senaryo b/c, 'mevcut' rengi, B/C karşılama ekranları,
# Tasarım kararları ekranı ve #prototip (Daha'daki 'Prototip: akış ve renk' satırına iner)
YASAK_HASH = 'b|c|mevcut|fikir|kuruluyor|tarama|anladim|taslaklar|kararlar|prototip'

JS = ('<script>(function(){try{'
      'try{localStorage.removeItem("rc-proto");localStorage.removeItem("rc-pb2")}catch(e){}'
      'var u=new URL(location.href),q=u.searchParams,deg=0;'
      '["palet","tema","baslik","zemin","olcek","wrap","onizle"].forEach(function(k){if(q.has(k)){q.delete(k);deg=1}});'
      'var app=/^\\/(app|pb)(\\/|$)/.test(location.pathname),Y=/^(' + YASAK_HASH + ')$/;'
      'function temiz(){if(!app)return null;var t=location.hash.slice(1).split("-"),k=t.filter(function(x){return !Y.test(x.toLowerCase())});return k.length===t.length?null:k.join("-")}'
      'var h=temiz();'
      'if(deg||h!==null)history.replaceState(history.state,"",u.pathname+u.search+(h===null?location.hash:h?"#"+h:""));'
      'if(app)addEventListener("hashchange",function(){var h=temiz();if(h!==null)history.replaceState(history.state,"",location.pathname+location.search+(h?"#"+h:""))});'
      'document.documentElement.setAttribute("data-canli","1")'
      '}catch(e){}})();</script>')

CSS = ('<style id="rc-canli-css">'
       '#rc-serit,#rc-harita,#rc-gorunum,#rc-serit-yer{display:none!important}'
       'html.rc-app .yan-not,html.rc-app .renk-serit{display:none!important}'
       'html.rc-app body{margin:0}html.rc-app .bb-app{margin:0}'
       '@media (min-width:640px) and (min-height:700px){'
       'html.rc-app:root{--gu:0px;--ga:0px}'
       'html.rc-app body{background:var(--bg)}'
       'html.rc-app #kok .sahne{padding:0!important;gap:0!important}'
       'html.rc-app #kok .cihaz{width:min(733px,100%)!important;height:100%!important;border-radius:0!important;box-shadow:none!important}'
       'html.rc-app .durum-cubugu,html.rc-app .ada,html.rc-app .ev-cizgisi{display:none!important}'
       '}</style>')

BLOK = BAS + '<meta name="rc-surum" content="' + SURUM + '">' + JS + SON

# 3 · Kırmızı jeton çevirisi (2 Eki 19:1x şef fişi · bağlam: #FF0033 hiçbir yerde yok; F3 vurgu = Recla Beyni --vurgu).
#     Bu iki dosya her sayfada yüklenir (serit.js gizli kabuk · palet-site.css P4 paleti, tek-son'da seçilemez);
#     yine de yayına giden metinde kırmızı kalmasın: #FF0033 → #C85A3A (Recla Beyni --vurgu) · #E0002E → #A03F24 (--vurgu-metin).
KIRMIZI_DOSYA = ('prototip/serit.js', 'prototip/palet-site.css')
KIRMIZI = ((re.compile('#FF0033', re.I), '#C85A3A'), (re.compile('#E0002E', re.I), '#A03F24'))


def kirmizi_cevir(s):
    for k, y in KIRMIZI:
        s = k.sub(y, s)
    return s
CBLOK = CBAS + CSS + CSON
# sekme başlığı: /app ve /app'in Recla Beyni bandından açılan /beyin (ikisi de / ve /app'ten tıklanır)
BASLIK = [('<title>Recla · tek prototip</title>', '<title>Recla · satış robotu</title>'),
          ('<title>Recla Beyni · prototip</title>', '<title>Recla Beyni</title>')]

# /app içi (yalnız app/index.html): kabuk satırları ve görünür 'Prototip' sözcüğü.
#  · Daha › 'Prototip: akış ve renk' (sürüm seçiciyi açar = kabuk), 'Tasarım kararları' (prototip karar belgesi: kaynak kod satırları)
#    ve Ayarlar › renk anahtarı (#FF0033 ↔ Mevcut /app) çıkar.
#  · Örnek veri notları KALIR (sahte canlılık yok · hafıza recla-beyni-tasarim-dili); yalnız 'Prototip' → 'Önizleme'.
#  · Dokunulmayan: 'Tip prototipi robotu' (robot adı) · '§13 Prototip / araç' (ders bölüm adı) · kod yorumları.
APP_SATIR = [
    '\n        <${Satir} ik="hedef" renk="var(--kirmizi)" ad="Prototip: akış ve renk" deger=${ui.akis.toUpperCase() + " · " + (ui.palet === "mevcut" ? "mevcut" : "#FF0033")} onClick=${() => ui.akisAc()}/>',
    '\n        <${Satir} ik="kitap" renk="#0A84FF" ad="Tasarım kararları" deger="Kaynak izi kimlikleri" onClick=${() => ui.push({tur: "kararlar"})}/>',
    # Ayarlar › Görünüm: renk anahtarı (#FF0033 ↔ Mevcut /app = sürüm seçici) çıkar; tema (Sistem · Açık · Koyu) ürünün ayarıdır, kalır
    '\n        <${Bolumlu} secenekler=${[["ff", "#FF0033"], ["mevcut", "Mevcut /app"]]} deger=${ui.palet} degis=${ui.paletDegis}/>',
]
APP_METIN = [
    ('Prototip · örnek veri, gerçek müşteri değil', 'Önizleme · örnek veri, gerçek müşteri değil'),
    ('Prototip · örnek veri, gerçek kurum değil', 'Önizleme · örnek veri, gerçek kurum değil'),
    ('>Prototip · örnek veri<', '>Önizleme · örnek veri<'),
    ('Prototip · adaylar örnek, gerçek kişi ya da kurum değil', 'Önizleme · adaylar örnek, gerçek kişi ya da kurum değil'),
    ('Prototipte bu cevap örnek:', 'Önizlemede bu cevap örnek:'),
    ('"Prototip · gerçek kurum değil"', '"Önizleme · gerçek kurum değil"'),
    ('aramada çıktı. Prototip: gerçek kurum değil.', 'aramada çıktı. Önizleme: gerçek kurum değil.'),
    ('`prototip veritabanına bağlı değil (', '`önizleme veritabanına bağlı değil ('),
    ('boş halka: boşta. Prototipte örnek.', 'boş halka: boşta. Önizlemede örnek.'),
    ('"bağlandı"} · prototip`', '"bağlandı"} · önizleme`'),
    ('Prototip · gerçek bağlantı yapılmaz', 'Önizleme · gerçek bağlantı yapılmaz'),
    (': "Prototip"}</div>', ': "Önizleme"}</div>'),
    ('Recla · tek prototip · olgular kayıttan, adaylar örnek', 'Recla · olgular kayıttan, adaylar örnek'),
    ('ui.bildir("Prototip: istek gönderilmedi")', 'ui.bildir("Önizleme: istek gönderilmedi")'),
    ('Prototip gerçek tarama yapmaz.', 'Önizleme gerçek tarama yapmaz.'),
    ('████ · prototip tarama yapmaz;', '████ · önizleme tarama yapmaz;'),
    ('· prototip hiçbir siteye bağlanmaz</div>', '· önizleme hiçbir siteye bağlanmaz</div>'),
    ('Prototip: dosya yüklenmez, yalnız adı mesaja eklenir', 'Önizleme: dosya yüklenmez, yalnız adı mesaja eklenir'),
    ('. Prototip: cevap üretilmez; derinlik yalnız arayüz.', '. Önizleme: cevap üretilmez; derinlik yalnız arayüz.'),
    ('ui.bildir("Prototip: kamera açılmaz")', 'ui.bildir("Önizleme: kamera açılmaz")'),
    ('<small>prototipte okunmaz</small>', '<small>önizlemede okunmaz</small>'),
    ('Prototip: dosya yüklenmez, kamera açılmaz; yalnız arayüz.', 'Önizleme: dosya yüklenmez, kamera açılmaz; yalnız arayüz.'),
    ('Prototip: hesap bilgisi gösterilmez.', 'Önizleme: hesap bilgisi gösterilmez.'),
    ('Prototip: bağlantı gönderilmedi.', 'Önizleme: bağlantı gönderilmedi.'),
    ('Prototip · hesap açılmaz, giriş yapılmaz', 'Önizleme · hesap açılmaz, giriş yapılmaz'),
    ('"prototip: gerçek tarama yok · örnek"', '"önizleme: gerçek tarama yok · örnek"'),
]


def bas_app(s):
    # 2 Eki: taban metni değişebilir (ör. 'gerçek müşteri değil' → 'gerçek kurum değil'). Tabanda OLMAYAN kaynak cümle
    # hata değildir, atlanır; tabanda OLAN her cümlenin karşılığı basılmış olmalı (eksik) ve kaynağı kalmamalı (kalan).
    var = [(a, b) for a, b in APP_METIN if a in s]
    for x in APP_SATIR:
        s = s.replace(x, '')
    for a, b in var:
        s = s.replace(a, b)
    kalan = [x[:50] for x in APP_SATIR if x in s] + [a for a, _ in var if a in s]
    eksik = [b for _, b in var if b not in s]
    if kalan or eksik:
        raise SystemExit(f'kur_tek_son: app/index.html kalan {kalan} · eksik {eksik}')
    return s


def bas(s):
    s = re.sub(re.escape(BAS) + '.*?' + re.escape(SON), '', s, flags=re.S)
    s = re.sub(re.escape(CBAS) + '.*?' + re.escape(CSON), '', s, flags=re.S)
    # koruma, anahtar betiğinden ÖNCE koşar; rc-proto bloğunun ilk <script>'i yine anahtar betiğidir (test/ppb-palet.test.mjs onu okur)
    s = s.replace('<!--rc-proto-->', BLOK + '<!--rc-proto-->', 1)
    i = s.find('</head>')
    s = s[:i] + CBLOK + s[i:]
    for a, b in BASLIK:
        s = s.replace(a, b)
    return s


def sayfalar():
    for f in sorted(K.rglob('*.html')):
        y = f.relative_to(K).as_posix()
        if y.startswith(HARIC) or '/node_modules/' in y:
            continue
        s = f.read_text(encoding='utf-8')
        if '<!--rc-proto-->' in s:
            yield f, y, s


def main():
    sina = '--sina' in sys.argv
    eski = yazilan = 0
    for f, y, s in sayfalar():
        t = bas(s)
        if y == 'app/index.html':
            t = bas_app(t)
        if t != s:
            eski += 1
            if sina:
                print('ESKİ', y)
            else:
                f.write_text(t, encoding='utf-8'); yazilan += 1
    for y in KIRMIZI_DOSYA:
        f = K / y
        if not f.exists():
            continue
        s = f.read_text(encoding='utf-8'); t = kirmizi_cevir(s)
        if t != s:
            eski += 1
            if sina:
                print('ESKİ', y)
            else:
                f.write_text(t, encoding='utf-8'); yazilan += 1
    toplam = sum(1 for _ in sayfalar())
    print(f'kur_tek_son: sayfa {toplam} · {"eski" if sina else "yazılan"} {eski if sina else yazilan}')
    return 1 if sina and eski else 0


if __name__ == '__main__':
    sys.exit(main())
