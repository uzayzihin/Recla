# /karsilastirma · DURAĞAN karşılaştırma sayfası (E dalgası · e-karsilastirma · 2 Eki) · YALNIZ PROTOTİP
# Kaynak: anayasa kural 9 (en eski · mevcut · güncel; recla.app + /app; yan yana ve tek tek; renkler yan yana; telefondan açılır) ·
#   şef kararı B34 (ana deneyimde seçici ve başka prototip 0; karşılaştırma ayrı, durağan; canlı geçiş/seçici yok; menüde değil, alt bilgide küçük bağ).
#   Eski üretici (seçicili, iframe'li, JS ile çizilen) tools/kur/kur_tek_kars.py.onceki-20261002-e olarak taşındı.
# Girdi: tools/kur/kars-duragan.json (kars_duragan_cek.mjs: güncel + mevcut + fiyat + zincir çekimi ve renk ölçümü) ·
#   tools/kur/tek-kars.json.onceki-20261002-e (EN ESKİ renk ölçümü; eski ağaçlar değişmez) · prototip/palet-site.css (PPB jetonları).
# Çıktı: karsilastirma/index.html. Betik 0, form öğesi 0, iframe 0: her şey HTML + CSS, görsele dokununca görsel tek başına açılır.
# Kapılar (--sina): betik/seçici/palet anahtarı/ortak prototip bloğu 0 · görsel dosyası olmayan hücre ████ + sebep · gizlilik (iç yol, Mac,
#   defter başlığı, commit, kullanıcı saati, iç unvan, iç kod) 0 · "müşteri" 0 · eski kırmızı (#FF0033 · #E0002E) 0 ·
#   #fiyat ve üç zincir bloğu var · tek h1 · uzun tire 0.
# python3 tools/kur/kur_tek_kars.py [--sina] [--surum SHA SAAT]   (--surum onarım zinciri uyumu içindir: sürüm kimliği sayfaya yazılmaz, gizlilik)
import html, json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]
CIKTI = K / 'karsilastirma/index.html'
VERI = K / 'tools/kur/kars-duragan.json'
ESKI_RENK = K / 'tools/kur/tek-kars.json.onceki-20261002-e'
FIYAT_B56 = ("Aylık sabit abonelik ve Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon alınır; "
             "abonelik tutarı ve kesin oran görüşmede, seçenekli olarak belirlenir.")   # B56 · /satin-al fiyat satırıyla birebir (Yetkili 30 Kas: aylık sabit abonelik + komisyon)
ESKI_KIRMIZI = ('#FF0033', '#E0002E')   # eski prototip /app rengi: sayfada hiçbir yerde görünmez (örnek kutusu da kalktı)
SURUM = [('eski', 'En eski'), ('mevcut', 'Mevcut · canlı'), ('guncel', 'Yeni tasarım')]
YUZEY = [('site', 'recla.app ana sayfa', '/'), ('app', 'recla.app/app', '/app')]
ESKI_TARIH = {'site': '22 Eylül 2026', 'app': '16 Mayıs 2026'}   # git: 899a7e2 · 0adbd21 tarihleri
ZINCIR = [('pcssoft', 'pcssoft', '#C85A17'), ('cryptohighway', 'CryptoHighway', '#2DD4A8'), ('uzayzihin', 'uzayzihin', '#B01B38 · #202452')]
GIZLI = [
    ('iç yol', re.compile(r'(Bilinc/|Robotlar/|Masters/|eylem-defteri|plan-anlik|/Users/|cikti/2026|\.md:\d+)')),
    ('Mac', re.compile(r"\bMac'?te\b|bu Mac|ustareader|thereader", re.I)),
    ('defter başlığı', re.compile(r'\b(LOCAL ·|WORKTREE ·|DENETİM ·|TEK A\b|ÜRETİM ·|ONARIM ·|fiş )')),
    ('commit', re.compile(r'(?<![#\w])[0-9a-f]{7,12}(?![\w])')),
    ('kullanıcı saati', re.compile(r'(kullanıcı|senin|sözün)[^<]{0,40}\b\d{1,2}[:.]\d{2}|\b\d{1,2}:\d{1,2}x\b', re.I)),
    ('iç unvan', re.compile(r'Recla Move|Orkestra Şefi|Savaş Lordu|Lider robot|First Systemized|(^|[^\wçğıöşüÇĞİÖŞÜ])şef([^\wçğıöşüÇĞİÖŞÜ]|$)', re.I)),
    ('iç kod', re.compile(r'(?<![\w#])(?:[ASVDB]\d{1,2}|kural \d{1,2})(?![\w])')),
]
YASAK_ETKILESIM = re.compile(r'<script|<button|<select|<input|<iframe|<form|rc-proto|serit\.js|palet=|[?&]alt=|[?&]tema=|fiyat=a|onclick', re.I)


def e(s): return html.escape(str(s), quote=True)


def veri():
    v = json.loads(VERI.read_text())
    g = {x['anahtar']: x for x in v['gorsel']}
    r = {x['anahtar']: x for x in v['renk']}
    eski = json.loads(ESKI_RENK.read_text())['renk'] if ESKI_RENK.exists() else []
    er = {x['yuzey']: x for x in eski if x['surum'] == 'eski' and x['w'] == 375 and x['tema'] == 'acik'}
    return v, g, r, er


def gorsel(anahtar, w, g, eski_ad=None):
    """(dosya yolu, sebep): eski görsel klasörde hazır; yeniler çekim kaydından."""
    if eski_ad:
        d = f'/karsilastirma/gorsel/{eski_ad}-{w}-acik.webp'
        return (d, None) if (K / d.lstrip('/')).exists() else (None, 'en eski çekim dosyası bulunamadı')
    x = g.get(f'{anahtar}-{w}')
    if not x: return None, 'çekim kaydında yok'
    if not x.get('dosya'): return None, x.get('sebep')   # sebep yoksa uydurulmaz: sekil() DURUR
    return (x['dosya'], None) if (K / x['dosya'].lstrip('/')).exists() else (None, 'görsel dosyası diskte yok')


OLCUM_NOTU = 'Eski/mevcut sayfanın kendi metni; yeni sürümde bu sözler yok.'   # onarım 1 · şef kararı (2): ölçülmüş kayıt kırpılmaz
APP_EKRAN_NOTU = ('Ekranlar farklı: eski = karşılama · mevcut = giriş · yeni = ana ekran. Canlı /app girişsiz yalnız giriş ekranını açar; '
                  'aynı ekranı çekmek oturum ister, sahte oturumla çekilmedi.')   # onarım 1 · şef kararı (3)


def sekil(dosya, sebep, baslik, alt_yazi, w, not_=None):
    if not dosya:
        assert sebep, 'sebepsiz boş hücre: ' + baslik
        return f'<figure class="bos"><div class="yok">████</div><figcaption><b>{e(baslik)}</b><span>{e(sebep)}</span></figcaption></figure>'
    from PIL import Image
    en, boy = Image.open(K / dosya.lstrip('/')).size   # gerçek boyut: yer ayrılır, kayma olmaz
    return (f'<figure><a href="{e(dosya)}" title="Tek başına aç"><img src="{e(dosya)}" alt="{e(baslik)}" width="{en}" height="{boy}" loading="lazy" decoding="async"></a>'
            f'<figcaption><b>{e(baslik)}</b><span>{e(alt_yazi)}</span>'
            + (f'<small class="olcum-notu">{e(not_)}</small>' if not_ else '') + '</figcaption></figure>')


_IZIN = None


def izin_kumesi():
    """PPB izin kümesi (fr.mjs --izin: Recla Beyni @eeab1bc3 ∪ Claude iPhone ölçümü). B48 (şef 2 Eki · kullanıcı 22:0x "renk hala kirmizi"):
    renk örneği kutusu yalnız bu kümedeki renge çizilir; eski/izin dışı renk yalnız kod metniyle anılır (kırmızı zemin 0)."""
    global _IZIN
    if _IZIN is None:
        import subprocess
        ana = pathlib.Path(__file__).resolve().parent  # kopya kökte (kırmızı örnek) değil, üreticinin kendi ağacında
        r = subprocess.run(['node', str(ana / 'tek_fark/fr.mjs'), '--izin'], capture_output=True, text=True, cwd=ana.parents[1])
        _IZIN = {x.upper() for x in r.stdout.split()}
        if not _IZIN: sys.exit('DURDU · PPB izin kümesi okunamadı (fr.mjs --izin)')
    return _IZIN


def ornek(hexler, eski=False):
    out = []
    for h in [x for x in hexler if x]:
        kutu = f'<i class="ornek-renk" style="background:{e(h)}"></i>' if h.upper() in izin_kumesi() else ''
        out.append(f'<span class="ornek{" ornek-eski" if eski else ""}">{kutu}<code>{e(h)}</code></span>')
    return ''.join(out) or '<span class="not">ölçülmedi</span>'


def ppb_jetonlari():
    css = (K / 'prototip/palet-site.css').read_text()
    acik = re.search(r'html:root\[data-pp="ppb"\]\{([^}]*)\}', css).group(1)
    koyu = re.search(r'html:root\[data-pp="ppb"\]\[data-theme="dark"\]\{([^}]*)\}', css).group(1)
    al = lambda b, k: (re.search(r'--' + k + r':(#[0-9A-Fa-f]{6})', b) or [None, None])[1]
    adlar = [('zemin', 'Zemin'), ('kart', 'Kart'), ('murekkep', 'Yazı'), ('soluk', 'İkincil yazı'), ('vurgu', 'Vurgu'), ('iyi', 'Olumlu'), ('pil', 'Probot pili')]
    return [(ad, al(acik, k), al(koyu, k)) for k, ad in adlar]


def sayfa():
    v, g, r, er = veri()
    gun = v['cekim']
    parca = []
    # ── 1-2 · recla.app ana sayfa ve /app: üç zaman yan yana, iki genişlik ──
    for yz, ad, yol in YUZEY:
        bolum = [f'<section id="{yz}" aria-labelledby="{yz}-b"><h2 id="{yz}-b">{e(ad)}</h2>']
        if yz == 'app': bolum.append(f'<p class="not ekran-notu">{e(APP_EKRAN_NOTU)}</p>')
        for w, wad in ((375, 'Telefon · 375 px'), (1280, 'Masaüstü · 1280 px')):
            bolum.append(f'<h3>{wad}</h3><div class="yan yan-{w}">')
            for s, sad in SURUM:
                if s == 'eski':
                    d, sb = gorsel(None, w, g, eski_ad=v['eski'][yz]); alt = f'{ESKI_TARIH[yz]} hâli'
                else:
                    d, sb = gorsel(f'd-{yz}-{s}', w, g); alt = ('canlı recla.app' if s == 'mevcut' else 'taslak') + f' · çekim {gun}'   # A20: görünen "prototip" 0 (denetçi 2 Eki)
                bolum.append(sekil(d, sb, sad, alt, w, OLCUM_NOTU if s in ('eski', 'mevcut') else None))
            bolum.append('</div>')
        bolum.append('</section>')
        parca.append(''.join(bolum))
    # ── 3 · renkler yan yana ──
    sat = []
    for yz, ad, _ in YUZEY:
        kayit = {'eski': er.get(yz) or {}, 'mevcut': r.get(f'd-{yz}-mevcut-375') or {}, 'guncel': r.get(f'd-{yz}-guncel-375') or {}}
        for k, kad in (('zemin', 'Zemin'), ('yazi', 'Yazı'), ('vurgu', 'Vurgu'), ('cta', 'Ana düğme')):
            hucre = []
            for s, _ in SURUM:
                x = kayit[s]
                if k == 'cta': deger = [(x.get('cta') or {}).get('bg') or (x.get('cta') or {}).get('zemin')]
                elif k == 'yazi': deger = [x.get('yazi') or x.get('metin')]
                else: deger = [x.get(k)]
                hucre.append(f'<td>{ornek(deger)}</td>')
            sat.append(f'<tr><th scope="row">{e(ad)} · {kad}</th>{"".join(hucre)}</tr>')
    ppb = ''.join(f'<tr><th scope="row">{e(a)}</th><td>{ornek([x])}</td><td>{ornek([y])}</td></tr>' for a, x, y in ppb_jetonlari())
    parca.append(
        '<section id="renkler" aria-labelledby="renkler-b"><h2 id="renkler-b">Renkler yan yana</h2>'
        f'<p>İlk ekranda ölçülen renkler (telefon, açık tema). En eski ve mevcut sütunu o sayfaların kendi rengi; yeni tasarım PPB: Recla Beyni × Claude iPhone.</p>'
        '<div class="tablo"><table><thead><tr><th scope="col">Yer</th>' + ''.join(f'<th scope="col">{e(a)}</th>' for _, a in SURUM) + '</tr></thead>'
        f'<tbody>{"".join(sat)}</tbody></table></div>'
        '<h3>Yeni tasarımın paleti (PPB)</h3><div class="tablo"><table><thead><tr><th scope="col">Jeton</th><th scope="col">Açık</th><th scope="col">Koyu</th></tr></thead>'
        f'<tbody>{ppb}</tbody></table></div>'
        '<h3>Eski taslak rengi</h3>'
        '<p>Eski kırmızı tema kaldırıldı; yeni tasarımda ve bu sayfada renk örneği yok.</p></section>')  # şef 2 Eki · A21-A23
    # ── 4 · fiyat: iki yol (varsayılan + ikinci yol), seçici yok · varsayılan cümle B56 (şef 2 Eki 23:5x, /satin-al fiyat satırıyla birebir) ──
    fv, fvs = gorsel('d-fiyat-varsayilan', 375, g); fi, fis = gorsel('d-fiyat-ikinci', 375, g)
    parca.append(
        '<section id="fiyat" aria-labelledby="fiyat-b"><h2 id="fiyat-b">Fiyat · iki yol</h2>'
        '<p>Satın alma sayfasındaki fiyat kartı. Varsayılan yol sayfada görünen: ' + e(FIYAT_B56) + ' İkinci yol yalnız burada durur: tutar sitede yazılmaz, '
        'teklif görüşmesinde söylenir.</p>'
        '<p class="not">Kaynak İzi (ikinci yol): AI Automation · Deploy Your Subagents Army · K1533 · K1535</p>'
        f'<div class="yan yan-375 yan-iki">{sekil(fv, fvs, "Varsayılan · " + FIYAT_B56, "sayfada görünen", 375)}'
        f'{sekil(fi, fis, "İkinci yol · fiyat sitede yazılmaz", "yalnız bu sayfada", 375)}</div></section>')
    # ── 5 · zincir: her sitenin PPB hâli ↔ kendi markası ──
    z = ['<section id="zincir" aria-labelledby="zincir-b"><h2 id="zincir-b">Zincir siteleri · PPB ↔ kendi rengi</h2>'
         '<p>Her zincir sitesi varsayılan olarak yeni tasarımın paletiyle (PPB) açılır; sitenin kendi markası ikinci seçenek olarak yanında durur.</p>'
         '<p class="not">Kaynak İzi: AI Automation · Deploy Your Subagents Army · K1832 (çatı altına eklenen iş kendi markasını korur)</p>']
    for k, ad, renk in ZINCIR:
        a, asb = gorsel(f'd-zincir-{k}-ppb', 375, g); b, bsb = gorsel(f'd-zincir-{k}-marka', 375, g)
        z.append(f'<h3 id="zincir-{k}">{e(ad)}</h3><div class="yan yan-375 yan-iki">'
                 f'{sekil(a, asb, "Varsayılan · PPB", "/zincir/" + k, 375)}{sekil(b, bsb, "İkinci seçenek · kendi rengi " + renk, "/zincir/" + k + "/marka/", 375)}</div>')
    z.append('</section>')
    parca.append(''.join(z))
    sys.path.insert(0, str(K / 'tools/kur'))
    from kur_kampus import kampus_sil   # B63: Kaynak İzi çipinde kampüs adı yok
    return kampus_sil(SABLON.replace('__GOVDE__', '\n'.join(parca)).replace('__GUN__', e(gun)).replace('__UST__', menu_html()))


# E dalı e-kucuk-sayfa (fiş 20261002-2333 · VAAT S6 "her yerde her yeri gezebilmeliyim"): / ile aynı ana menü, BETİKSİZ.
#   Kaynak (yalnız okunur): tools/kur/pb2_site.src.js MENU satırları + kur_pb_v2_site.menu_ek() (parca/*.json ust_menu) · sıra pb2_site.src.js
#   menuDuzelt + bas() ile aynı: MENU sırası, Giriş'in hemen altında ust="/app" girdisi, sonra gruplar (ad + alt satır), en altta hesap + Yeni iş.
#   Sayfa durağan kalır (B34 · kapı "etkileşim 0"): açılıp kapanma <details>/<summary> ile, TR · EN düğmesi yok (sayfa yalnız TR, kur_en HARIC).
UST_IKON = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>'
KISI_IKON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 19.5c1.2-3.4 4-5 7.2-5s6 1.6 7.2 5"/></svg>'


def menu_kaynak():
    js = (K / 'tools/kur/pb2_site.src.js').read_text(encoding='utf-8')
    m = re.search(r'var MENU = (\[\[.*?\]\]);', js, re.S)
    assert m, 'kapı DURDU: pb2_site.src.js MENU bulunamadı'
    sys.path.insert(0, str(K / 'tools/kur'))
    import kur_pb_v2_site
    return json.loads(m.group(1)), kur_pb_v2_site.menu_ek()


def menu_html():
    satirlar, ek = menu_kaynak()
    def bag(yol, ad, sinif='', alt=''):
        return ('<a href="' + e(yol) + '"' + (' class="' + e(sinif) + '"' if sinif else '') + '>' + e(ad)
                + ('<small>' + e(alt) + '</small>' if alt else '') + '</a>')
    grup = lambda g, sinif: (f'<div class="{sinif}">' + bag(g['yol'], g['tr'])
                             + (('<p class="menu-alt">' + ' · '.join(bag(x['yol'], x['tr']) for x in g['alt']) + '</p>') if g.get('alt') else '') + '</div>')
    p = []
    for m in satirlar:
        p.append(bag(m[0], m[1], m[4] if len(m) > 4 and m[4] else '', m[3] if len(m) > 3 and m[3] else ''))
        if m[0] == '/app':
            p += [grup(g, 'menu-alt-giris') for g in ek if g.get('ust') == '/app']
    p += [grup(g, 'menu-ek') for g in ek if g.get('ust') != '/app']
    giris = next(m[1] for m in satirlar if m[0] == '/app')
    p.append(f'<div class="menu-dip"><a class="yuvarlak" href="/app" aria-label="{e(giris)}">{KISI_IKON}</a><a class="yeni" href="/app#b">Yeni iş</a></div>')
    return ('<header class="ust">\n'
            f'  <details class="menu"><summary class="yuvarlak" aria-label="Menü">{UST_IKON}</summary>'
            '<nav class="menu-panel" aria-label="Menü"><p class="menu-bas">Recla</p>' + ''.join(p) + '</nav></details>\n'
            '  <a class="logo" href="/" aria-label="Recla ana sayfa"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>Recla</a>\n'
            f'  <a class="yuvarlak sag" href="/app" aria-label="{e(giris)}">{KISI_IKON}</a>\n'
            '</header>')


SABLON = '''<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Karşılaştırma · Recla</title>
<style>
:root{--zemin:#F9F9F7;--kart:#FFFFFF;--murekkep:#0B0B0B;--soluk:#5B564F;--cizgi:#E6E6E6;--vurgu:#C85A3A;--cip:#EDEDEC;--cip2:#F0EFEC;--cekmece:#F3F3F0;--bar:rgba(249,249,247,.86);color-scheme:light}
@media (prefers-color-scheme:dark){:root{--zemin:#151515;--kart:#20201F;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;--vurgu:#E07A57;--cip:#262626;--cip2:#323232;--cekmece:#111111;--bar:rgba(21,21,21,.86);color-scheme:dark}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--zemin);color:var(--murekkep);font:17px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Arial,sans-serif}
.ust{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:8px;min-height:60px;box-shadow:0 .5px 0 var(--cizgi);isolation:isolate}
/* bulanık zemin ayrı katmanda: backdrop-filter sabit konumlu çekmeceyi çubuğun içine hapsetmesin */
.ust::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)}
.ust a{color:var(--murekkep);text-decoration:none}
.logo{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:17px;min-height:44px}
.logo svg{width:15px;height:12px;flex:none}
.yuvarlak{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--kart);color:var(--murekkep);border:1px solid var(--cizgi);box-shadow:0 1px 3px rgba(18,17,16,.06),0 4px 14px rgba(18,17,16,.05);cursor:pointer;list-style:none;flex:none}
.yuvarlak svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ust .sag{justify-self:end}
.menu{justify-self:start}
.menu>summary::-webkit-details-marker{display:none}
.menu-panel{position:fixed;top:60px;left:0;bottom:0;width:min(300px,84vw);overflow-y:auto;background:var(--cekmece);padding:12px 12px 20px;display:flex;flex-direction:column;gap:2px;box-shadow:0 10px 40px rgba(18,17,16,.18)}
.menu-panel a{display:flex;flex-direction:column;justify-content:center;min-height:44px;padding:0 12px;border-radius:12px;font-size:17px}
.menu-panel a:hover{background:var(--cip2)}
.menu-panel small{font-size:13px;color:var(--soluk)}
.menu-panel a.silik{color:var(--soluk)}
.menu-bas{font:500 22px/1.2 ui-serif,"New York",Georgia,serif;margin:4px 12px 10px}
.menu-alt{display:flex;flex-wrap:wrap;align-items:center;gap:0 2px;margin:0 0 4px 12px;font-size:15px;color:var(--soluk);max-width:none}
.menu-alt a{display:inline-flex;font-size:15px;padding:0 8px}
.menu-dip{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding:16px 4px 0}
.menu-dip .yuvarlak{display:grid;padding:0;min-height:44px}
.menu-dip .yeni{flex-direction:row;align-items:center;background:var(--murekkep);color:var(--zemin);border-radius:999px;padding:0 18px;font-weight:600}
main{max-width:1180px;margin:0 auto;padding:24px 16px 48px}
h1{font:600 30px/1.2 ui-serif,Georgia,"Times New Roman",serif;margin:8px 0 12px}
h2{font:600 22px/1.25 ui-serif,Georgia,"Times New Roman",serif;margin:40px 0 8px;padding-top:8px;border-top:1px solid var(--cizgi)}
h3{font-size:15px;font-weight:600;color:var(--soluk);margin:20px 0 8px}
p{margin:0 0 12px;max-width:68ch}
.not{color:var(--soluk);font-size:14px}
.icindekiler{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0;padding:0;list-style:none}
.icindekiler a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;background:var(--cip);color:var(--murekkep);text-decoration:none;font-size:15px}
.yan{display:grid;grid-auto-flow:column;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}
.yan-375{grid-auto-columns:minmax(220px,1fr)}
.yan-1280{grid-auto-columns:minmax(300px,1fr)}
.yan-iki{grid-auto-columns:minmax(220px,360px)}
@media (max-width:700px){.yan-375,.yan-iki{grid-auto-columns:72vw}.yan-1280{grid-auto-columns:86vw}}
figure{margin:0;scroll-snap-align:start;background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;overflow:hidden}
figure a{display:block}
figure img{display:block;width:100%;height:auto;background:var(--cip)}
figcaption{display:flex;flex-direction:column;gap:2px;padding:10px 12px;font-size:14px}
figcaption span{color:var(--soluk)}
.olcum-notu{color:var(--soluk);font-size:13px;margin-top:4px}
section,h3[id]{scroll-margin-top:76px}
.yok{display:grid;place-items:center;aspect-ratio:375/812;font-size:28px;color:var(--soluk);background:var(--cip)}
.tablo{overflow-x:auto}
table{border-collapse:collapse;min-width:520px;width:100%;font-size:15px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--cizgi);vertical-align:middle}
thead th{color:var(--soluk);font-weight:600}
.ornek{display:inline-flex;align-items:center;gap:6px;margin-right:10px}
.ornek-renk{display:inline-block;width:22px;height:22px;border-radius:6px;border:1px solid var(--cizgi)}
code{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.alt{max-width:1180px;margin:0 auto;padding:24px 16px 40px;border-top:1px solid var(--cizgi);font-size:14px;color:var(--soluk)}
.alt a{color:var(--murekkep)}
</style>
</head>
<body>
__UST__
<main>
<h1>Karşılaştırma</h1>
<p>recla.app ana sayfası ve /app, üç zamanda: en eski hâli, bugün canlıda olan ve yeni tasarım. Hepsi yan yana; bir görsele dokununca tek başına büyük açılır. Telefonda sütunlar yana kayar.</p>
<p class="not">Bu sayfa durağandır: görüntüler çekimden alınmıştır, içinde seçici ya da canlı geçiş yoktur. Son çekim: __GUN__.</p>
<ul class="icindekiler"><li><a href="#site">Ana sayfa</a></li><li><a href="#app">/app</a></li><li><a href="#renkler">Renkler</a></li><li><a href="#fiyat">Fiyat</a></li><li><a href="#zincir">Zincir</a></li></ul>
__GOVDE__
</main>
<footer class="alt"><a href="/">Ana sayfa</a> · <a href="/app">/app</a></footer>
</body>
</html>
'''


def sina(h):
    """Kapılar: (ad, geçti mi, ayrıntı) listesi."""
    gor = re.sub(r'<style[\s\S]*?</style>', ' ', h)
    metin = re.sub(r'<[^>]+>', ' ', gor)
    sonuc = [('etkileşim 0 (betik/seçici/palet anahtarı/ortak prototip bloğu)', not YASAK_ETKILESIM.search(h), (YASAK_ETKILESIM.search(h) or [''])[0])]
    for ad, rx in GIZLI:
        m = rx.search(metin) or rx.search(re.sub(r'<style[\s\S]*?</style>', ' ', h))
        sonuc.append(('gizlilik · ' + ad, not m, m.group(0) if m else ''))
    sonuc.append(('"müşteri" 0', not re.search(r'[mM]üşteri', metin), ''))
    sonuc.append(('eski kırmızı 0 (renk örneği dahil)', not any(x.lower() in h.lower() for x in ESKI_KIRMIZI), ''))
    dis = sorted({x.upper() for x in re.findall(r'ornek-renk" style="background:(#[0-9A-Fa-f]{6})', h)} - izin_kumesi())
    sonuc.append(('renk örneği kutusu yalnız PPB izin kümesinde', not dis, ' '.join(dis)))
    eksik = [s for s in re.findall(r'src="(/karsilastirma/gorsel/[^"]+)"', h) if not (K / s.lstrip('/')).exists()]
    sonuc.append(('her görsel diskte', not eksik, ' '.join(eksik[:3])))
    sonuc.append(('#fiyat bloğu', 'id="fiyat"' in h, ''))
    sonuc.append(('zincir 3 blok', all(f'id="zincir-{k}"' in h for k, _, _ in ZINCIR), ''))
    notlu = [f for f in re.findall(r'<figure>.*?</figure>', h, re.S) if re.search(r'<b>(En eski|Mevcut · canlı)</b>', f)]
    sonuc.append(('eski/mevcut her görselin altında ölçüm notu', len(notlu) == 8 and all(OLCUM_NOTU in f for f in notlu), str(len(notlu))))
    sonuc.append(('/app ekran notu', APP_EKRAN_NOTU in h, ''))
    sonuc.append(('tek h1', len(re.findall(r'<h1[\s>]', h)) == 1, ''))
    sonuc.append(('uzun tire 0', '—' not in h, ''))
    sonuc.append(('boş hücre sebepli', all('<span>' in x for x in re.findall(r'<figure class="bos">.*?</figure>', h, re.S)), ''))
    return sonuc


def main(a):
    h = sayfa()
    if '--sina' in a:
        mevcut = CIKTI.read_text() if CIKTI.exists() else ''
        sonuc = sina(mevcut)
        sonuc.append(('basılı sayfa üreticiyle eşit', mevcut == h, '' if mevcut == h else 'yeniden bas'))
        for ad, ok, ay in sonuc: print(('✓ ' if ok else '✗ ') + ad + (' · ' + ay if ay and not ok else ''))
        n = sum(1 for _, ok, _ in sonuc if ok)
        print(f'{n}/{len(sonuc)}')
        return 0 if n == len(sonuc) else 1
    sonuc = sina(h)
    kalan = [f'{ad} · {ay}' for ad, ok, ay in sonuc if not ok]
    assert not kalan, 'kapı DURDU: ' + ' | '.join(kalan)
    if not CIKTI.exists() or CIKTI.read_text() != h: CIKTI.write_text(h)
    print('karsilastirma/index.html', len(h), 'bayt · görsel', h.count('<img'), '· boş hücre', h.count('class="bos"'), '· kapı', len(sonuc), '/', len(sonuc))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
