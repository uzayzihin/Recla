#!/usr/bin/env python3
"""Tek prototip · onarım tur 1 (fiş Bilinc/orkestra/fisler/uretilen/20261004-2251-tek-prototip-kusur-onar-m-tur.md).

Kusur listesi: Bilinc/orkestra/plan-anlik/20261004-TEK-PROTOTIP-KUSUR-SONUC.md (§4) · metin: …-METIN-SONUC.md (§3.3 · §4.2 · §5).
Basılı sayfalara kaynaklı yama: her sayı kaynağından okunur (kur_ortak · envanter-son.json · disk), elle sayı yok (K1).
Tekrar koşturulabilir: yama uygulanmışsa atlanır; ne eski ne yeni metin bulunursa DURUR (sayfa başka yerden değişmiş demektir).
  python3 tools/kur/kur_onarim1.py          → uygula
  python3 tools/kur/kur_onarim1.py --sina   → yazmadan say (eski kalan 0 olmalı)
"""
import datetime, json, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/
from pathlib import Path

K = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_ortak as ko  # noqa: E402
import robot_mod  # noqa: E402

AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
AY_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']


def kart_durumu():
    """Bitmiş iki alan (KAYITLI_KART) + ayrı iki alanın kart sayısı ve son kart günü (diskten)."""
    biten = ko._envanter_kart()   # #138: elle KAYITLI_KART yok; envanter-son.json kaynak_alanlari (kur_ortak ile aynı kural)
    ayri = {}
    for q in sorted(ko.KARTLAR.iterdir()):
        if q.is_dir() and q.name not in biten:
            md = list(q.glob('*.md'))
            if md:
                ayri[q.name] = (len(md), max(m.stat().st_mtime for m in md))
    return biten, ayri


def alt_bilgi_stili():
    """A34: iletisim.html rc-legal bloğundaki alt bilgi kuralları (seçicide alt-bilgi · site-alt · yasal-marka), sırası ve @media'sıyla."""
    b = re.search(r'<style id="rc-legal">(.*?)</style>', (K22.yol(K, 'iletisim.html')).read_text(), re.S).group(1)
    out = []
    for m in re.finditer(r'(@media[^{]+\{)?([^{}@]+)\{([^{}]*)\}', b):
        if re.search(r'alt-bilgi|site-alt|yasal-marka', m.group(2)):
            k = m.group(2).strip() + '{' + m.group(3).strip() + '}'
            out.append(m.group(1).strip() + k + '}' if m.group(1) else k)
    if len(out) != 12:
        raise SystemExit('DURDU: A34 iletisim alt bilgi kuralı %d (12 bekleniyordu)' % len(out))
    return '<style id="alt-bilgi">' + ''.join(out) + '</style>'


def yamalar():
    Y = []  # (kusur, dosya, eski, yeni)
    n = ko.KAYITLI_SKILL
    # A11 · / "Kurulu 16 sistemin kanıtı" eski basım; kaynak KAYITLI_SKILL (diskten türetilir, #138)
    # main birleşimi (5 Eki): basılı sayı main basımının anındaki diskten gelir (17), KAYITLI_SKILL bugünkü diskten (19) → eski sayı
    #   sabit 16 değil, sayfadaki sayıdır (yoksa 16); yeni sayı yine tek kaynaktan
    _ix = (K22.yol(K, 'index.html')).read_text(encoding='utf-8') if (K22.yol(K, 'index.html')).exists() else ''
    _e = re.search(r'Kurulu (\d+) sistemin kanıtı', _ix); _e = _e.group(1) if _e else '16'
    _ee = re.search(r'the (\d+) installed systems', _ix); _ee = _ee.group(1) if _ee else '16'
    Y += [('A11', 'index.html', f'Kurulu {_e} sistemin kanıtı', f'Kurulu {n} sistemin kanıtı'),
          ('A11', 'index.html', f'the {_ee} installed systems', f'the {n} installed systems')]
    # A6 · K12: "okuma sürüyor" iddiası kalkar, yerine ölçülmüş durum (son kartın günü diskten)
    biten, ayri = kart_durumu()
    import datetime as dt
    secili = {k: v for k, v in ayri.items() if k in ('business-mastery', 'profit-systems')}
    son = dt.datetime.fromtimestamp(max(v[1] for v in secili.values()))
    toplam_ayri = sum(v[0] for v in secili.values())
    parca = ' + '.join(str(secili[k][0]) for k in ('business-mastery', 'profit-systems'))
    b = ' + '.join(str(biten[k]) for k in ('strategic-marketing', 'ai-automation'))
    eski_tr = f'511 kaynak kaydı, iki alanın müfredatı: 191 + 320 · 175 kart, okuma sürüyor: 98 + 77'
    eski_en = "511 source records, two fields' curriculum: 191 + 320 · 175 cards, reading in progress: 98 + 77"
    yeni_tr = (f'{sum(biten.values())} kaynak kaydı, iki alanın müfredatı: {b} · {toplam_ayri} kart: {parca} '
               f'(son kart {son.day} {AY[son.month - 1]} {son.year}; okuma o günden beri durdu)')
    yeni_en = (f"{sum(biten.values())} source records, two fields' curriculum: {b} · {toplam_ayri} cards: {parca} "
               f'(last card {AY_EN[son.month - 1]} {son.day}, {son.year}; reading has stopped since)')
    Y += [('A6', 'index.html', eski_tr, yeni_tr), ('A6', 'index.html', eski_en, yeni_en)]
    # /robots sayacı aynı iddiayı taşır ("175 · kart, okuma sürüyor")
    Y += [('A6', 'robots.html', 'kart, okuma sürüyor', f'kart · okuma durdu (son kart {son.day} {AY[son.month - 1]} {son.year})'),
          ('A6', 'robots.html', 'cards, still being read', f'cards · reading stopped (last card {AY_EN[son.month - 1]} {son.day}, {son.year})')]
    # K10 robots.html bağı: anahtar ve koşu sayısı basımla değişir (main birleşimi 5 Eki: k463 · 0 koşu → k468 · 23 koşu); bağ sayfadaki
    #   hâliyle bulunur, yoksa eski sabit dize (ne eski ne yeni → DURUR davranışı korunur)
    _rh = (K22.yol(K, 'robots.html')).read_text(encoding='utf-8') if (K22.yol(K, 'robots.html')).exists() else ''
    _m = re.search(r'<a href="/robots/olcum/log">(<span data-i18n="k\d+">koşu günlüğü · \d+ koşu</span>)</a>', _rh)
    _y = re.search(r'(?<!log">)<span data-i18n="k\d+">koşu günlüğü · \d+ koşu</span>', _rh)   # bağı zaten sökülmüş hâl
    _k10_eski, _k10_yeni = ((_m.group(0), _m.group(1)) if _m else
                            ('<a href="/robots/olcum/log">' + _y.group(0) + '</a>', _y.group(0)) if _y else
                            ('<a href="/robots/olcum/log"><span data-i18n="k463">koşu günlüğü · 0 koşu</span></a>', '<span data-i18n="k463">koşu günlüğü · 0 koşu</span>'))
    # K10 (fabrika 4 Eki · R085 fKqscbp8 "When in doubt, delete it."): yayından çekilen 5 sayfaya giden sabit bağ çıkar, dosya kalır.
    #   Menü/alt bilgi verisi üreticide (kur_pb_v2_site.YAYINDAN_CEKILEN); çekmece kur_tek_app · CH gezinme kur_mentor üreticide de.
    Y += [('K10', 'app/index.html', '\n      <a className="cm" href="/app/mentor" tabIndex=${t}><${Ik} ad="hedef"/>Mentor<span className="say">12 adım</span></a>', ''),
          ('K10', 'app/index.html', '["Mentor", "/mentor"], ', ''),
          ('K10', 'app/runkeyboard/index.html', '\n      <a href="/app/mentor">Mentor</a>', ''),
          ('K10', 'app/runkeyboard/index.html', '\n      <a href="/mentor">Mentor</a>\n      <a href="/zincir/cryptohighway/mentor" class="alt-bag">CryptoHighway yolun neresinde</a>\n      <a href="/satin-al">Satın al</a>', ''),
          ('K10', 'zincir/cryptohighway/mentor/index.html', '<li><a class="ikincil" href="/mentor" data-tr="Mentor yolu" data-en="Mentor path">Mentor yolu</a></li>', ''),
          ('K10', 'robots.html', _k10_eski, _k10_yeni),
          ('K10', 'robots/olcum/log/index.html', '<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex">'),
          ('K10', 'sitemap.xml', '\n  <url>\n    <loc>https://recla.app/robots/olcum/log</loc>\n    <lastmod>2026-10-03</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.5</priority>\n  </url>', '')]
    # P3 (onarım 2): canlı uygulamanın kendi paleti (--vurgu #E93957 · --vurgu-metin/--vurgu-dugme #AE1B39 · --bg #F6F4EF) PPB dışı → tek prototipte
    #   PPB değerleriyle ezilir (prototip/palet-site.css:2 html:root[data-pp="ppb"]: zemin #F9F9F7 · vurgu #C85A3A · vurgu-metin #A03F24 ·
    #   vurgu-acik #EDEDEC). Düğme zemini = vurgu-metin (beyaz yazı). Canlı uygulama kodu değişmez; yalnız bu sayfanın baş sonu.
    PPB_UYG = ('<style id="ppb-uygulama">html:root:root{--bg:#F9F9F7!important;--vurgu:#C85A3A!important;--vurgu-metin:#A03F24!important;'
               '--vurgu-dugme:#A03F24!important;--vurgu-acik:#EDEDEC!important}'
               'html.rc-terminal #rc-side{--vurgu-metin:#A03F24!important;--vurgu-dugme:#A03F24!important}</style>')
    # P13 (onarım 2 · kullanıcı 3 Eki "nft gibi dusun Recla bir ve tek tane her zaman her yerde ayni sey"): /app açık temada kafayı #20201F'e
    #   boyayan varyant yerine onaylı tek dosya (prototip/recla-logo-ana.svg, sha f140fc11). Açık zeminde yalnız iki pil görünür (hafıza recla-ana-logo).
    Y += [('P13', 'app/index.html', 'const robotUri = koyu => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ROBOT_SVG.replace(".kafa{fill:#FFFFFF}", `.kafa{fill:${koyu ? "#FFFFFF" : "#20201F"}}`));',
           'const robotUri = koyu => koyu ? "/prototip/recla-logo-ana.svg" : "/prototip/recla-logo-ana-acik.svg";')]   # LM ile son hâl (aşağı)
    # LM (şef 8ec51732 eki, 5 Eki · kullanıcı 17:0x "aynı formatın dark mode white modları vardı." · marka/KARAR-logo-pil.md:23 dark/white mode):
    #   /app robot karosu zemine göre: koyu tema ana logo (beyaz kafa) · açık tema aynı formatın açık hâli (kafa #1B1A17, piller #34C759).
    #   Açık dosya elle çizilmedi: marka zincirinin adımı (uretici/kafa-ana.py oyuk_simsek) logo-pil/recla-logo-yesil-acik.svg ile koştu
    #   (Robotlar/site/kayit/20261005-tek-logo-mod/logo_acik_uret.py; aynı adım koyu girdiyle ana logoyu bayt aynı verir). Seçim useRobot (data-theme · prefers-color-scheme).
    #   P13 girdisinin hedef satırı bu son hâldir (ayrı girdi, yeniden koşuda P13'ü 'ne eski ne yeni' durdurur).
    # Ö12 (onarım 2 · tur 2 devam · OA3FLuSc ASR:81 "One thing that I want on large screens is also to use the full width of the page."):
    #   1240×700 üstünde /app içeriği 733 px orta sütunda (1440'ta solda 354 px boş) ve Recla Beyni paneli sağ kenarda kopuk yüzüyordu.
    #   Cihaz + panel üst çubuğun sütununa (min(1160px,100vw-32px), .app-ust ile aynı) hizalanır: cihaz sütun başından, panel sütun sonunda,
    #   arada 24 px; panelin üstü içeriğin üstüyle aynı hizada. Panelin görünme koşulu (beyin_katman.src.css:41) aynen.
    O12 = ('<style id="o12-genis">@media (min-width:1240px) and (min-height:700px){'
           'html.rc-app:root #kok .cihaz{width:calc(min(1160px,100vw - 32px) - 324px)!important;margin-left:calc((100vw - min(1160px,100vw - 32px)) / 2)!important;margin-right:auto!important}'
           'html.rc-app:root .bb-yan{right:calc((100vw - min(1160px,100vw - 32px)) / 2);top:calc(72px + 24px);transform:none;width:300px}}</style>')
    Y += [('Ö12', 'app/index.html', '<!--rc-canli-css-->', O12 + '<!--rc-canli-css-->')]   # kur_tek_son katmanı </head> önüne alır: blok katmanın önünde
    # A40 (onarım 2 · tur 2 devam): /yatirimci Kaynak İzi simge çipleri (code.k[data-k], içi boş + üçgen ::before) dokunma alanı katmanıyla
    #   (pb2_site.src.css code.k[role=button] + betikle satır içi margin:-22.95px -16px · min-width:44px) çakışıyordu: üçgen absolute koyu gri
    #   kutuya döndü ve önceki harfin 16 px içine düştü ("CALL CONTRO'", "sıfır. ◟◟◟"). Simge çipinde yatay eksi kenar 0, üçgen kendi rengiyle
    #   yerinde; dikey dokunma alanı (44 px) aynen.
    A40 = ('<style id="a40-cip">:root[data-zemin="duz"] code.k[data-k][role=button]{margin-inline:2px!important}'
           ':root[data-zemin="duz"] code.k[data-k][role=button]::before{position:static!important;inset:auto!important;display:inline-block;'
           'background:currentColor!important;border:0!important;border-radius:0!important;z-index:auto!important}</style>')
    Y += [('A40', 'yatirimci.html', '<style id="onarim1-alt-cubuk">', A40 + '<style id="onarim1-alt-cubuk">')]
    # B19 (onarım 2 · tur 2 devam · VD3XtFoP vtt:65 tek eylem · kusur 11 tutarsız logo): /zincir'de ortak Recla çubuğunun altında sayfanın eski
    #   ikinci başlığı (siyah üçgen #0B0B0B + "Recla" + "Recla'ya gir") kalmıştı. Ortak çubuk aynı bağları taşır (marka → / · çekmece başı /app);
    #   eski başlık çıkar (yeni metin 0). Eski blok: tools/kur/parca/b19-ust-bar-eski.txt.
    Y += [('B19', 'zincir/index.html', (K / 'tools/kur/parca/b19-ust-bar-eski.txt').read_text(), '')]
    # A10 · B26 (onarım 2 · tur 2 devam · METIN §5 c-4 · c-9): aynı sayfada "canlı" üç ayrı saat veriyordu (bant: en yeni satır · bölüm:
    #   toplayıcının yazma anı · hareket: canlı + parantez). Okura tek saat, tek kaynak (en yeni satırın saati): bant ve / «Son kayıt: <gün Ay yıl>,
    #   <saat>» · /robots ve /robots/hareket «Hareket listesinin son kaydı: …», parantez çıkar · başlık «Çalışan düzen» ("Şu an" çıkar).
    #   EN metinleri METIN eşlemesinde yok → değişmedi (████, copy yazılmaz). Üreticiler: beyin_katman.src.js · kur_landing · kur_hareket.
    Y += [('A10', 'prototip/beyin-katman.js', '.format(new Date(g + "T12:00:00")); }\n  function once(iso) {\n', '.format(new Date(g + "T12:00:00")); }\n  function uzunTR(iso) { var a = new Date(iso); return new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(a)+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(a); }\n  function once(iso) {\n'),
          ('A10', 'prototip/beyin-katman.js', 'parca.unshift((durdu(v) ? t.durduSon : t.canli) + once(sonKayit(v) || v.son_yazim));', 'parca.unshift(dil() === "tr" ? "Son kayıt: " + uzunTR(sonKayit(v) || v.son_yazim) : (durdu(v) ? t.durduSon : t.canli) + once(sonKayit(v) || v.son_yazim));'),
          ('A10', 'index.html', 'y.textContent=(dk<=60?(en()?"live · last write ":"canlı · son yazım "):(en()?"last record ":"son kayıt "))+once(d.son_yazim)+" · "+', 'var zs=0;(d.son||[]).forEach(function(r){var t=Date.parse(r&&r.zaman);if(t>zs)zs=t;});var zk=new Date(zs||d.son_yazim);y.textContent=(en()?(dk<=60?"live · last write ":"last record ")+once(d.son_yazim):"Son kayıt: "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(zk)+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(zk))+" · "+'),
          ('A10', 'index.html', '<span data-tr="Şu an çalışan düzen" data-en="The system at work">Şu an çalışan düzen</span>', '<span data-tr="Çalışan düzen" data-en="The system at work">Çalışan düzen</span>')]
    Y += [('A10', 'beyin/beyin.js', '    yaz("durum-yazi", (durdu() ? t.durduSon : t.canli) + once(sonKayit() || veri.son_yazim));', '    yaz("durum-yazi", dil() === "tr" ? "Son kayıt: " + (function(a){ return new Intl.DateTimeFormat("tr-TR", {timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric"}).format(a) + ", " + new Intl.DateTimeFormat("tr-TR", {timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit"}).format(a); })(new Date(sonKayit() || veri.son_yazim)) : (durdu() ? t.durduSon : t.canli) + once(sonKayit() || veri.son_yazim));')]   # / Recla Beyni bölümünün kendi durum satırı (statik betik)
    for f in ('robots/hareket/index.html', 'robots.html'):
        Y += [('B26', f, 'else yazi.textContent=(d.kip==="canli"?M[l].canli:M[l].durdu)+once(d.dk,l)+(d.kip==="durdu"?M[l].durdu2:"");', 'else yazi.textContent=(l==="tr"?"Hareket listesinin son kaydı: "+(function(){var z=0;(v.son||[]).forEach(function(r){var t=Date.parse(r&&r.zaman);if(t>z)z=t;});var a=new Date(z||v.son_yazim);return new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(a)+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(a);})():(d.kip==="canli"?M[l].canli:M[l].durdu)+once(d.dk,l))+(d.kip==="durdu"?M[l].durdu2:"");'), ('B26', f, 'sa.textContent=l==="en"?"(live list, last written "+once(d.dk,l)+")":"(canlı listenin son yazımı "+once(d.dk,l)+")";', 'sa.textContent=l==="en"?"(live list, last written "+once(d.dk,l)+")":"";')]
    # A34 (onarım 2): /hakkimizda alt bilgisi /iletisim ile aynı işaretlemeyi taşıyor ama rc-legal stilinin alt bilgi kuralları yok
    #   (bağlar tarayıcı mavisi ve bitişik). Kurallar iletisim.html <style id="rc-legal">'dan aynen (12 kural); değişkenler sayfada tanımlı.
    Y += [('A34', 'hakkimizda.html', '<!--rc-canli-css-->', alt_bilgi_stili() + '<!--rc-canli-css-->')]
    # B48 (onarım 2): /robots/site/log özet rozeti 100 kaldı · 40 geçti iken yeşil (--iyi) çerçeveliydi → varsayılan rozet (üretici kur_log da)
    Y += [('B48', 'robots/site/log/index.html', '<span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü"><span data-i18n="k2">140 raporda',
           '<span class="rozetli" role="note" aria-label="Recla\'nın kendi ölçümü"><span data-i18n="k2">140 raporda')]
    Y += [('P3', 'app/uygulama/index.html', '<!--/rc-proto--></head>', '<!--/rc-proto-->' + PPB_UYG + robot_mod.ETIKET + '</head>')]   # + LM eki 2 robot mod betiği
    # P13 kalanı (onarım 2 · tur 2 devam · kullanıcı 3 Eki "Elle çizim, varyant, yeniden çizim YOK" · hafıza recla-ana-logo): /app/uygulama durum robotu
    #   (v2r) aynı geometriyi JS'te yeniden çiziyordu, kafa var(--ink) = açık temada #1B1A17 (varyant). Bütün kullanımlar (giriş · hero · boş durum ·
    #   bildirim · avatar) tek svg() işlevinden geçer → onaylı tek dosya. Hâl yazısı (data-v2-robot-yazi) aynen; iç çizim animasyonu gider.
    V2R_ESKI = (K / 'tools/kur/parca/v2r-svg-eski.txt').read_text()
    # LM eki 2 (şef 8ec51732, 5 Eki): v2r robotu zemine göre mod (tools/kur/robot_mod.py; açık zeminde aynı formatın açık hâli). Hedef satır son hâl.
    Y += [('P13', 'app/uygulama/index.html', V2R_ESKI, '  function svg(hal, boyut, mini){\n    return \'<img class="v2r\' + (mini ? \' v2r--mini\' : \'\') + \'" data-rc-robot src="\' + ' + robot_mod.SRC_JS + ' + \'" width="\' + boyut + \'" height="\' + boyut + \'" alt="" aria-hidden="true" decoding="async">\';\n  }\n')]
    # P13 sohbet düğmesi: kafa var(--pill-yazi) koyu temada ve /yatirimci'de #151515'e dönüyordu → dosyadaki gibi sabit #FFFFFF (kur_landing.ROBOT_SIMGE de)
    Y += [('P13', 'index.html', 'style="fill:var(--pill-yazi)" mask="url(#sbmgkarekafa)"', 'style="fill:#FFFFFF" mask="url(#sbmgkarekafa)"')]
    # K118 (şef 8ec51732 ek tur, 6 Eki · denetçi 2D24 §6 ◐): #118 Kaynak İzi "kurulmadı" hâlinde görünür iç terim ("göç 0090", "rpc'si",
    #   "tablo yazdığı") 0. Yeni copy yok: prototipteki sade "henüz kurulmadı" + yer tutucu ████ (G); sayı (KAPSAM.toplam) korunur.
    U = 'app/uygulama/index.html'
    Y += [('K118', U, "(d.goc === false ? ' · ' + G + ' göç 0090 uygulanmadı' : '')", "(d.goc === false ? ' · ' + G + ' henüz kurulmadı' : '')"),
          ('K118', U, 'Silinen sohbetin izi kalmaz (göç 0090 uygulanana dek).', 'Silinen sohbetin izi kalmaz (henüz kurulmadı).'),
          ('K118', U, "var yer = '/app\\'in doğrudan tablo yazdığı ' + KAPSAM.toplam + ' yer ve ' + KAPSAM.rpc.join(', ') + ' rpc\\'si';",
           "var yer = G + ' metin SM yazım sürecinden (' + KAPSAM.toplam + ' yer)';"),
          ('K118', U, "h += '<div class=\"rc-cz__durum\">İzlenmeyen: ' + yer + ' (göç 0090 uygulanınca izlenir) · ' + sunucu\n        + ' (göç 0090 uygulanınca izlenir). \"Her hareket\"",
           "h += '<div class=\"rc-cz__durum\">İzlenmeyen: ' + yer + ' (henüz kurulmadı) · ' + sunucu\n        + ' (henüz kurulmadı). \"Her hareket\"")]
    # P13 /pb (şef ek tur, 6 Eki · denetçi 2D24 §4): /pb robotu kafayı JS'te #1C1C1E'ye boyuyordu (elle varyant) → /app ile aynı iki onaylı dosya
    #   (koyu 56a7e958 · açık 36ea15f5; seçim sayfanın useRobot'u, /app/index.html ile aynı işlev).
    Y += [('P13', 'pb/index.html', 'const robotUri = koyu => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(ROBOT_SVG.replace(".kafa{fill:#FFFFFF}", `.kafa{fill:${koyu ? "#FFFFFF" : "#1C1C1E"}}`));',
           'const robotUri = koyu => koyu ? "/prototip/recla-logo-ana.svg" : "/prototip/recla-logo-ana-acik.svg";')]
    import kur_onarim2_metin as m2   # onarım 2 · metin isteyen ciddiler (METIN birebir)
    Y += m2.yamalar()
    return Y


def coklu():
    """Birden çok dosyaya düzenli ifade yaması: (kusur, globlar, desen, yerine). Sıfır eşleşme hata değil; --sina kalanı sayar."""
    import kur_anasayfa_e as ke
    FT, FE = ke.FIYAT_TR, ke.FIYAT_EN
    CEVAP = ['cevap/*.html', 'tools/kur/cevap-ek/*.json', 'tools/kur/cevap_metin.py', 'tools/kur/zincir_metin.py']
    A = r'(?:<a [^>]*>|\[)?'          # bağın açılışı (HTML ya da md)
    Z = r'(?:<\\?/a>|\]\([^)]*\))?'  # bağın kapanışı (HTML, JS içi <\/a>, md)
    R = []
    # A3 (onarım 2): ortak bloğu (pb2-site) taşımayan iki sayfada site üçgeni metin rengini alıyordu (siyah) → tek logo rengi PPB #C85A3A
    R += [('A3', ['developers.html', 'unsubscribe.html'], re.escape('<svg class="rc-mark" viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"'),
           '<svg class="rc-mark" viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"')]   # yerine düz metin (geri başvuru yok)
    # K11 (fabrika 4 Eki · A138 VD3XtFoP): iş ortağı sayfasında Recla eylemi kalkar, metin yeniden yazılmaz (kabuk: kur_birlestirici.ORTAK_KABUKSUZ)
    ORTAK = ['zincir/pcssoft/index.html', 'zincir/pcssoft/marka/index.html', 'zincir/cryptohighway/mentor/index.html']
    R += [('K11', ORTAK, r'\s*<a class="pill ana" href="/#teshis-formu"><span data-i18n="z2">On beş dakikalık alıcı kaçağı teşhisini al</span></a>', ''),
          ('K11', ORTAK, r'<div class="cagri"><a class="pill" href="/#teshis-formu"[^>]*>[^<]*</a><p class="cagri-not"[^>]*>[^<]*</p></div>', ''),
          ('K11', ORTAK, r'<p><a class="ikincil" href="/app#/adim/\d+"[^>]*>[^<]*</a></p>', ''),
          ('K11', ORTAK, r'(?s)<section class="bolum" aria-labelledby="cagriBaslik">(?:(?!</section>).)*?</section>', '')]
    # C7 · A14: "fiyat sitede yok" cümleleri çıkar, yerine ana sayfa fiyat satırı birebir (METIN-SONUC §3.3; kur_anasayfa_e.FIYAT_TR)
    R += [('C7', CEVAP, re.escape('Kapsam görülmeden fiyat anlamlı değil; bu yüzden sayfada fiyat rakamı yok.'), FT),
          ('C7', CEVAP, re.escape('Without the scope a price means nothing, so there are no prices on this page.'), FE),
          ('C7', CEVAP, re.escape('Without a scope a price means little, so it comes after.'), FE),
          ('C7', CEVAP, re.escape('Without the scope a price means nothing, so the price follows the scope.'), FE),
          ('C7', CEVAP, re.escape('Fiyat neden sitede rakamla yazmıyor?'), "Recla'nın aylık abonelik fiyatı ne kadar?"),
          ('C7', CEVAP, re.escape("Why isn't the price written as a number on the site?"), "How much is Recla's monthly subscription?"),
          ('C7', CEVAP, r'; kendi sitesinde bir tutar da yazmıyor\. ' + A + r'recla\.app ana sayfasında' + Z +
           r' yazan model şu: ilk adım on beş dakikalık teşhis; fiyat, kapsam yazıldıktan sonra görüşmede verilir\.', '. ' + FT),
          ('C7', CEVAP, r'; its own site shows no amount\. The model written on ' + A + r'the recla\.app home page' + Z +
           r' is: the first step is a fifteen-minute diagnosis; the price follows in the call, once the scope is written\.', '. ' + FE),
          ('C7', CEVAP, re.escape('The site shows no price figures; how the price is given is below.'), FE),
          ('C7', CEVAP, re.escape('Sitede fiyat rakamı yok; fiyatın nasıl verildiği aşağıda.'), FT),
          ('C7', CEVAP, r'Sabit bir abonelik fiyatı sitede yazmıyor; fiyatın nasıl verildiği ' + A + r'fiyat sayfasında' + Z + r' yazılı\.', FT),
          ('C7', CEVAP, r'There is no fixed subscription price on the site; how the price is given is explained on ' + A + r'the price page' + Z + r'\.', FE)]
    import kur_onarim2_metin as m2
    R += m2.coklu()
    return R


# A53 · U4: teşhis formu ölçüldü (index.html #teshis-formu: ad · telefon · işletme `required`; api/teshis.js:63 "3 zorunlu").
# METIN önerisindeki "web adresi" çıktı: t-web tabindex=-1 · aria-hidden kutuda, okurun alanı değil tuzak alanı (api/teshis.js:148-150).
# KVKK/Gizlilik bunu birebir söyler (METIN-SONUC §3.3 A53). /app kaydında telefonun kuralı kullanıcı kararı (U4) → ████.
TESHIS_TR = 'Teşhis formu: ad, telefon ve işletme adı zorunlu; e-posta isteğe bağlı.'
TESHIS_EN = 'Diagnosis form: name, phone and business name are required; email is optional.'
TEL_ESKI = ('Telefon numarası (opsiyonel, kullanıcı isterse)', 'Phone number (optional, if the user wants)')
TEL_YENI = ('Telefon numarası (teşhis formunda zorunlu; öteki akışlarda ████)', 'Phone number (required on the diagnosis form; other flows ████)')
GIZ_KAYIT = 'Kayıt sırasında: ad, e-posta, şirket adı'


def esc(t):
    return t.replace("'", '&#x27;')


def kvkk_telefon(sina):
    """Sayfa + EN sözlüğü (tools/kur/parca/en-ceviri.json, anahtar = görünür TR) aynı adımda (tuzak 3)."""
    n = 0
    sp = K / 'tools/kur/parca/en-ceviri.json'
    st = sp.read_text()
    d = json.loads(st)
    p = K22.yol(K, 'kvkk.html')
    s = p.read_text()
    eski = f'<li data-tr="{TEL_ESKI[0]}" data-en="{TEL_ESKI[1]}">{TEL_ESKI[0]}</li>'
    yeni = f'<li data-tr="{TEL_YENI[0]}" data-en="{TEL_YENI[1]}">{TEL_YENI[0]}</li>'
    if eski in s:
        n += 1
        s = s.replace(eski, yeni)
        d['kvkk.html'] = {(TEL_YENI[0] if k == TEL_ESKI[0] else k): (TEL_YENI[1] if k == TEL_ESKI[0] else v) for k, v in d['kvkk.html'].items()}
    elif yeni not in s:
        raise SystemExit('DURDU: A53 kvkk telefon satırı yok')
    g = K22.yol(K, 'gizlilik.html')
    t = g.read_text()
    li = f'<li data-tr="{TESHIS_TR}" data-en="{TESHIS_EN}">{TESHIS_TR}</li>'
    kayit = f'<li data-tr="{GIZ_KAYIT}"'
    if li not in t:
        if t.count(kayit) != 1:
            raise SystemExit('DURDU: A53 gizlilik kayıt satırı bulunamadı')
        n += 1
        t = t.replace(kayit, li + ' ' + kayit)
        yeni_g = {}
        for k, v in d['gizlilik.html'].items():
            if k == GIZ_KAYIT:
                yeni_g[TESHIS_TR] = TESHIS_EN
            yeni_g[k] = v
        d['gizlilik.html'] = yeni_g
    if n and not sina:
        p.write_text(s)
        g.write_text(t)
        sp.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')
    return n


def hareket_baslik(sina):
    """B25: /robots ve /robots/hareket başlığı (üretici kur_hareket.baslik_html ile aynı çıktı; ölçüm anı son24_oku())."""
    import datetime as dt
    import kur_hareket as h
    d = h.son24_oku()
    t = dt.datetime.fromtimestamp(d['olcum'] / 1000, h.H.TR_SAAT)
    hm = t.strftime('%H:%M')
    tr = '%d %s %d%s, %s%s kadarki 24 saatte robotlar' % (t.day, h.AY_TAM[t.month], t.year, h.ek_bulunma(t.year), hm, h.ek_yonelme(hm))
    en = 'On %s %d, %d, in the 24 hours up to %s, the robots processed' % (h.AY_EN[t.month], t.day, t.year, hm)
    rx = re.compile(r'<span data-i18n="(k\d+)">Recla 7/24 çalışıyor</span> · <span data-i18n="(k\d+)">son 24 saatte \([^)]*ölçümü\):</span>'
                    r' <b><span data-i18n="(k\d+)">([^<]*)</span></b> <span data-i18n="(k\d+)">jeton işlendi</span>')
    n = 0
    for f in ('robots.html', 'robots/hareket/index.html'):
        p = K / f
        s = p.read_text()
        m = rx.search(s)
        if not m:
            if 'kadarki 24 saatte robotlar' in s:
                continue
            raise SystemExit('DURDU: B25 %s başlık bulunamadı' % f)
        k1, k2, kb, sayi, k3 = m.groups()
        s = s[:m.start()] + (f'<span data-i18n="{k1}">Recla 7/24 çalışıyor.</span></p><p class="hk-alt"><span data-i18n="{k2}">{tr}</span>'
                             f' <b><span data-i18n="{kb}">{sayi}</span></b> <span data-i18n="{k3}">jeton işledi (jeton: yapay zekânın okuduğu ve yazdığı metin birimi)</span>') + s[m.end():]
        for k, eski, yeni in ((k1, 'Recla 7/24 çalışıyor', 'Recla 7/24 çalışıyor.'), (k1, 'Recla runs 24/7', 'Recla runs 24/7.'),
                              (k3, 'jeton işlendi', 'jeton işledi (jeton: yapay zekânın okuduğu ve yazdığı metin birimi)'),
                              (k3, 'units of model text processed', 'units of model text (a unit is a piece of text an AI reads or writes)')):
            a = f'"{k}": "{eski}"'
            if s.count(a) != 1:
                raise SystemExit(f'DURDU: B25 {f} sözlük {a} sayısı {s.count(a)}')
            s = s.replace(a, f'"{k}": "{yeni}"')
        s, c = re.subn(r'"%s": "son 24 saatte \([^"]*ölçümü\):"' % k2, f'"{k2}": "{tr}"', s)
        s, c2 = re.subn(r'"%s": "in the last 24 hours \(measured [^"]*\):"' % k2, f'"{k2}": "{en}"', s)
        if (c, c2) != (1, 1):
            raise SystemExit(f'DURDU: B25 {f} k2 sözlüğü {c} {c2}')
        n += 1
        if not sina:
            p.write_text(s)
    return n


def robots_kalici(sina):
    """B29: /robots canlı pano başlığı ölçüm anını söyler (tools/robot/sayfa.olcum_basligi), maskeli kart «ölçülmedi»."""
    sys.path.insert(0, str(K / 'tools/robot'))
    import sayfa as S
    pano = json.loads((K / 'robots/pano.json').read_text())
    kl = json.loads((K / 'robots/kalici.json').read_text())
    tr, en = S.olcum_basligi(pano['nabiz']['gonderim'], kl['robot_sayisi'])
    p = K22.yol(K, 'robots.html')
    s = p.read_text()
    n = 0
    for eski, yeni in ((f'"Şu an: koşan işler ve {kl["robot_sayisi"]} kalıcı robot"', f'"{tr}"'),
                       (f'"Right now: running jobs and {kl["robot_sayisi"]} permanent robots"', f'"{en}"'),
                       (f'>Şu an: koşan işler ve {kl["robot_sayisi"]} kalıcı robot<', f'>{tr}<'),
                       ('data-kaynak="surec"><b><b>████</b></b>', 'data-kaynak="surec"><b><b><span data-tr="ölçülmedi" data-en="not measured">ölçülmedi</span></b></b>')):
        c = s.count(eski)
        if c:
            n += c
            s = s.replace(eski, yeni)
        elif yeni not in s and not (eski.startswith('data-kaynak') and re.search(r'data-kaynak="surec"><b><b><span data-i18n="k\d+">ölçülmedi</span>', s)):
            # main birleşimi (5 Eki): sayfa.py «ölçülmedi»yi artık kendi basıyor (i18n anahtarıyla) → yama gereksiz, durmaz
            raise SystemExit('DURDU: B29 ' + eski[:50])
    if n and not sina:
        p.write_text(s)
    return n


def pcssoft_form(sina):
    """B42 · METIN §4.2 b-21: gönderilmeyen form çıkar; yerine sayfanın kendi çıkış satırı (z6 + pcssoft.org) görünür.
    Yeni metin yazılmaz (copy robotta değil); PCS'nin kendi form ucu/e-postası U5 (kullanıcıdan)."""
    p = K / 'zincir/pcssoft/index.html'
    s = p.read_text()
    a = s.find('<p class="ornek-not"><span data-i18n="z4">Bu form şimdilik hiçbir yere gönderilmez.</span></p>')
    if a < 0:
        if 'data-pcs-cikis' in s:
            return 0
        raise SystemExit('DURDU: B42 pcssoft form notu yok')
    b = s.find('</section>', a)
    blok = s[a:b]
    m = re.search(r'<p><span data-i18n="z6">[^<]*</span> <a href="https://www.pcssoft.org/tr" rel="noopener">pcssoft.org</a></p>', blok)
    if not m or '<form class="form" data-form' not in blok:
        raise SystemExit('DURDU: B42 beklenen form/çıkış satırı yok')
    yeni = m.group(0).replace('<p>', '<p class="duz" data-pcs-cikis>', 1) + '\n'
    if not sina:
        p.write_text(s[:a] + yeni + s[b:])
    return 1


def uzayzihin_kanal(ana_html):
    m = re.search(r'<a class="dugme cerceve" href="https://www\.youtube\.com/@uzayzihin">[^<]*</a><a class="dugme cerceve" href="https://www\.instagram\.com/uzayzihin/">[^<]*</a>', ana_html)
    if not m:
        raise SystemExit('DURDU: uzayzihin kanal düğmeleri bulunamadı')
    return '<div class="dugmeler">' + m.group(0) + '</div>'


def uzayzihin_temizle(t, kanal):
    """B10 · B11 · B14 · B17 (METIN §4.2 b-14..b-17): yapım notları (████) ve kayıt tutmayan bülten okura gitmez.
    Yeni metin yok: bültenin yerine sayfanın kendi kanal bağları (#icerik'teki YouTube · Instagram düğmeleri, birebir).
    Eksik bilgiler U8 (kullanıcıdan). Saf işlev: üretici (kur_zincir_uzayzihin) de bunu çağırır (katman üreticinin içinde)."""
    b = t.find('<body')
    h, y = t[:b], t[b:]
    y = re.sub(r'<li><span>İletişim ████</span></li>', '', y)
    y = re.sub(r'<span class="bos">[^<]*████[^<]*</span>', '', y)
    y = re.sub(r'<p class="kucuk soluk" style="margin-top:10px">[^<]*████[^<]*</p>', '', y)
    y = re.sub(r'<section id="bulten">.*?</section>', '', y, flags=re.S)
    y = re.sub(r'<section id="sss"><span class="etiket">[^<]*</span></section>', '', y)
    y = re.sub(r'<li><span class="yil">[^<]*</span>████[^<]*</li>', '', y)
    y = re.sub(r'<cite>████ yıl</cite>', '', y)
    y = y.replace('<div class="dugmeler"><a class="dugme" href="#bulten">Bültene katıl</a></div>', kanal)
    y = y.replace('<section><div class="dugmeler"><a class="dugme" href="/zincir/uzayzihin#bulten">Bültene katıl</a></div></section>', '<section>' + kanal + '</section>')
    y = y.replace('<a class="dugme" href="/zincir/uzayzihin#bulten">Bültene katıl</a>', '')
    if '████' in y or 'Bültene katıl' in y:
        raise SystemExit('DURDU: uzayzihin maske/bülten kaldı: %d %d' % (y.count('████'), y.count('Bültene katıl')))
    return h + y


def uzayzihin(sina):
    kanal = uzayzihin_kanal((K / 'zincir/uzayzihin/index.html').read_text())
    n = 0
    for f in ('zincir/uzayzihin/index.html', 'zincir/uzayzihin/hikaye/index.html'):
        p = K / f
        s = p.read_text()
        y = uzayzihin_temizle(s, kanal)
        if y != s:
            n += 1
            if not sina:
                p.write_text(y)
    return n

def satin_al(sina):
    """A45 (METIN §4.2 b-10): unvan · vergi dairesi · vergi no OLGULAR kaşe satırından (kur_ortak.KASE; MERSİS = 0 + VKN + 00001 kapısı).
    Hesap sahibi · banka · IBAN · para birimi · ödeme günü · iptal: kullanıcıdan (U1-U3) → ████ kalır; sayfanın yayını K10."""
    k = ko.KASE
    p = K / 'satin-al/index.html'
    s = p.read_text()
    n = 0
    # Şef sınırı (5 Eki 00:2x, FABRIKA-KARARLARI U2 "FABRİKA SÖYLEMİYOR"): vergi dairesi · vergi no kullanıcıdan gelir → ████ kalır
    # (OLGULAR kaşe satırında var; yayına koyma kararı kullanıcıda). Unvan künyede zaten yayında (METIN b-10).
    for dt_, deger in (('<dt data-tr="Unvan" data-en="Company title">Unvan</dt>', k['unvan']),):
        eski, yeni = dt_ + '<dd>████</dd>', dt_ + '<dd>' + deger + '</dd>'
        if eski in s:
            n += 1
            s = s.replace(eski, yeni)
        elif yeni not in s:
            raise SystemExit('DURDU: A45 ' + dt_)
    if n and not sina:
        p.write_text(s)
    return n


def beyin_envanter():
    """A39 · B30: Recla Beyni bandı 27 Eyl'in gömülü kopyasını değil envanter-son.json'u okur (kur_beyin_her_yer.envanter)."""
    import kur_beyin_her_yer as kbh
    p = K / 'prototip/beyin-katman.js'
    s = p.read_text()
    m = re.search(r'"envanter":(\{[^}]*\})', s)
    if not m:
        raise SystemExit('DURDU: beyin-katman.js gömülü envanter bulunamadı')
    yeni = json.dumps(kbh.envanter(), ensure_ascii=False, separators=(',', ':'))
    return p, s, m, yeni


def vaka_sayisi(sina):
    """B38 (onarım 2 · METIN §3 B38 «Yayındaki vakalar (4)»): /vaka başlığı vaka eklenmeden önceki basımdan kalmıştı (3 ↔ 4 kart).
    Sayı kur_vaka.yayindaki_vakalar()'dan (index,follow taşıyan vaka sayfası); sayfadaki kart sayısıyla tutmazsa DURUR.
    Dizin üreticisi (kur_vaka --dizin) ana sayfa cümlesi değiştiği için bugün basmıyor; bu yama o güne kadar köprü."""
    import kur_vaka as kv
    p = K22.yol(K, 'vaka/index.html')
    s = p.read_text()
    n = len(kv.yayindaki_vakalar(K))
    kart = s.count('<a class="vk-kart"')
    if kart != n:
        raise SystemExit(f'DURDU: B38 vaka sayısı {n} ama sayfada kart {kart}')
    m = re.search(r'<h2>Yayındaki vakalar \((\d+)\)</h2>', s)
    if not m or int(m.group(1)) == n:
        return 0
    if not sina:
        p.write_text(s[:m.start(1)] + str(n) + s[m.end(1):])
    return 1


def log_ay(sina):
    """B52 (onarım 2 · METIN b-23 "Tarih maskelenmez"): /robots/*/log koşu başlığında iğne maskesi ay adını yutuyordu ("26 ████ 2026 17:58").
    Üretici düzeltildi (tools/robot/sayfa.py igne_maske: ay adı gizlenmez); basılı sayfada ay, aynı satırdaki <span data-zaman="YYYY-MM-DD…">
    ya da <time datetime>'dan geri yazılır. Başlıktaki tarih kaynağın tarihidir: yıl aynı ve başlık günü koşu gününden 0-7 gün önceyse ay
    kesin aynıdır; değilse dokunulmaz (kalan sayılır)."""
    rx = re.compile(r'(\d{1,2}) ████ (20\d\d)([^<]*</span> · <(?:span class="zaman" data-zaman|time datetime)="(\d{4})-(\d\d)-(\d\d))')
    n = 0
    for p in sorted(K.glob('robots/*/log/index.html')):
        s = p.read_text()
        y = rx.sub(lambda m: (m.group(1) + ' ' + AY[int(m.group(5)) - 1] + ' ' + m.group(2) + m.group(3))
                   if m.group(2) == m.group(4) and 0 <= int(m.group(6)) - int(m.group(1)) <= 7 else m.group(0), s)
        k = len(rx.findall(s)) - len(rx.findall(y))
        if k:
            n += k
            if not sina:
                p.write_text(y)
    return n


def sitemap_tarih(sina):
    """Onarım yamaları görünür metni değiştirince sitemap lastmod'u ve sayfanın kendi beyanları (dateModified · "Son güncelleme")
    içerik gününe çekilir; gün kur_cerceve'nin kendi kuralıyla (kur_ortak.sayfa_tarihi: içeriğin git'te ilk göründüğü gün · tarih_yaz)."""
    from kur_ortak import sayfa_tarihi, tarih_beyanlari, tarih_yaz
    p = K / 'sitemap.xml'
    x = p.read_text()
    n = 0
    def yap(m):
        nonlocal n
        yol = m.group(1).replace('https://recla.app', '').strip('/')
        rel = next((r for r in ([yol + '/index.html', yol + '.html'] if yol else ['index.html']) if (K / r).exists()), None)
        if not rel:
            return m.group(0)
        metin = (K / rel).read_text()
        gd = sayfa_tarihi(rel, metin)
        g = gd.isoformat()
        if gd == datetime.date.today() and any(b is not None and b != gd for _, b in tarih_beyanlari(metin)):   # yalnız bu turda değişen içerik; tanınmayan biçim (None) ve eski sapmalar kur_cerceve işi
            n += 1
            if not sina:
                (K / rel).write_text(tarih_yaz(metin, gd)[0])
        if m.group(2) == g:
            return m.group(0)
        n += 1
        return m.group(0).replace('<lastmod>%s</lastmod>' % m.group(2), '<lastmod>%s</lastmod>' % g)
    y = re.sub(r'<loc>([^<]+)</loc>\s*<lastmod>([^<]*)</lastmod>', yap, x)
    if n and not sina:
        p.write_text(y)
    return n


def cevap_en_dugme(sina):
    """C5 (onarım 2 · METIN §8 C5): EN cevap sayfalarında son düğme Türkçe forma (/#teshis-formu) gidiyordu; İngilizce form yok →
    düğme «Contact us in English: hello@recla.app» (mailto, adres künyede) · Türkçe formun alanlarını anlatan alt satır çıkar.
    Sayfa içi EN sözlüğündeki aynı anahtar da yeni metne döner. Üretici: kur_cevap.son_bolum (EN dalı)."""
    from kur_ortak import KURUM
    yeni_metin = 'Contact us in English: %s' % KURUM['mail']
    rx = re.compile(r'<a class="pill" href="/#teshis-formu"><span data-i18n="(c\d+)">(Get the fifteen-minute customer-leak diagnosis|'
                    r'Request the AI visibility diagnosis)</span></a><p class="aciklama" style="text-align:center"[^>]*>.*?</p>(?=</section>)', re.S)
    n = 0
    for p in sorted(K.glob('cevap/*.html')):
        s = p.read_text()
        if '<html lang="en"' not in s[:400]:
            continue
        m = rx.search(s)
        if not m:
            continue
        k, eski = m.group(1), m.group(2)
        y = s[:m.start()] + '<a class="pill" href="mailto:%s"><span data-i18n="%s">%s</span></a>' % (KURUM['mail'], k, yeni_metin) + s[m.end():]
        de, dy = '"%s": "%s"' % (k, eski), '"%s": "%s"' % (k, yeni_metin)
        if y.count(de) != 1:
            raise SystemExit(f'DURDU: C5 {p.name}: EN sözlüğünde {k} bir kez değil')
        y = y.replace(de, dy)
        n += 1
        if not sina:
            p.write_text(y)
    return n


def hareket_bag(sina):
    """B26 (METIN c-9 «29 Eylül 2026 günü · 139 kayıt»): /robots/hareket gün bağı neyi açtığını söyler; gün ve sayı sayfanın kendisinden
    (görünen metin + sayfa içi TR sözlüğü). Üretici: kur_hareket (hh-kisa)."""
    p = K22.yol(K, 'robots/hareket/index.html')
    s = p.read_text()
    rx = re.compile(r'Her hareket · (\d{1,2} \S+ \d{4}) · (\d+) kayıt \(iş kaydı \d+ satır\) ↓')
    n = len(rx.findall(s))
    if n and not sina:
        p.write_text(rx.sub(lambda m: m.group(1) + ' günü · ' + m.group(2) + ' kayıt ↓', s))
    return n


def main():
    sina = '--sina' in sys.argv
    kalan = 0
    say = {}
    for kusur, dosya, eski, yeni in yamalar():
        p = K / dosya
        s = p.read_text()
        if eski == yeni:
            continue
        if yeni and eski in yeni and yeni in s:   # çapanın önüne eklenen blok zaten var (kur_tek_son sırasıyla değişmeli)
            continue
        if eski in s:
            say[kusur] = say.get(kusur, 0) + s.count(eski)
            if sina:
                kalan += s.count(eski)
            else:
                p.write_text(s.replace(eski, yeni))
        elif yeni not in s:
            raise SystemExit(f'DURDU: {kusur} {dosya}: ne eski ne yeni metin var: {eski[:60]!r}')
    for kural in coklu():
        kusur, globlar, desen, yerine = kural[:4]
        kosul = kural[4] if len(kural) > 4 else None     # tur 2: isteğe bağlı sayfa koşulu (ör. C8 ikiz koruması)
        rx = re.compile(desen)
        for g in globlar:
            for p in sorted(K.glob(g)):
                s = p.read_text()
                if kosul and not kosul(s):
                    continue
                n = len(rx.findall(s))
                if n:
                    say[kusur] = say.get(kusur, 0) + n
                    if sina:
                        kalan += n
                    else:
                        p.write_text(rx.sub(lambda m: yerine, s))
    n = kvkk_telefon(sina)
    if n:
        say['A53'] = n
        kalan += n if sina else 0
    n = hareket_baslik(sina)
    if n:
        say['B25'] = n
        kalan += n if sina else 0
    n = robots_kalici(sina)
    if n:
        say['B29'] = n
        kalan += n if sina else 0
    n = pcssoft_form(sina)
    if n:
        say['B42'] = n
        kalan += n if sina else 0
    n = uzayzihin(sina)
    if n:
        say['B10·B11'] = n
        kalan += n if sina else 0
    n = satin_al(sina)
    if n:
        say['A45'] = n
        kalan += n if sina else 0
    n = hareket_bag(sina)
    if n:
        say['B26 bağ'] = n
        kalan += n if sina else 0
    n = log_ay(sina)
    if n:
        say['B52'] = n
        kalan += n if sina else 0
    n = vaka_sayisi(sina)
    if n:
        say['B38'] = n
        kalan += n if sina else 0
    n = cevap_en_dugme(sina)
    if n:
        say['C5'] = n
        kalan += n if sina else 0
    n = sitemap_tarih(sina)
    if n:
        say['sitemap lastmod'] = n
        kalan += n if sina else 0
    p, s, m, yeni = beyin_envanter()
    if m.group(1) != yeni:
        say['A39·B30 envanter'] = 1
        if sina:
            kalan += 1
        else:
            p.write_text(s[:m.start(1)] + yeni + s[m.end(1):])
    print(json.dumps({'kip': 'sina' if sina else 'uygula', 'degisen': say, 'kalan': kalan}, ensure_ascii=False))
    if sina and kalan:
        sys.exit(1)


if __name__ == '__main__':
    main()
