#!/usr/bin/env python3
"""E dalgası · sss-ajan (şef Recla Move [2480c3], 2 Eki) · E-ADIMI madde 19 (bulunabilirlik: SSS · ajan sayfası).

Tek veri kaynağı: tools/kur/parca/sss-ajan.veri.json. Bu betik ÜRETİR, ortak dosyaya YAZMAZ (index.html · menü · sitemap · vercel.json
e-anasayfa / birleştirici işidir; yerleşim tools/kur/parca/sss-ajan.json'da):
  tools/kur/parca/sss-ajan.sss.html        ana sayfadaki <section class="bolum sss" id="sss"> yerine geçecek parça (10 soru + görünür son güncelleme)
  tools/kur/parca/sss-ajan.faq.jsonld.json ana sayfa @graph'ındaki FAQPage düğümünün yerine geçecek düğüm (dateModified ile)
  tools/kur/parca/sss-ajan.i18n.json       TR/EN sözlüğüne eklenecek yeni anahtarlar (sssa-*)
  developers/index.html                    ajanlar ve geliştiriciler için tek giriş sayfası (/developers; ders 01M2JG0G OCR:6709-6710)

  python3 tools/kur/kur_sss_ajan.py               # üret
  python3 tools/kur/kur_sss_ajan.py --onizle DIR  # DIR/index.html: ana sayfanın parça uygulanmış KOPYASI (yalnız yerel sınama, TEK_EK)
  python3 tools/kur/kur_sss_ajan.py --tazele      # içerik gerçekten değiştiyse: tarih = bugün, icerik_ozeti = yeni (K1480 sahte tazelik yok)

Kaynak dosya ana sayfa ve şablon olarak yalnız OKUNUR (index.html · hakkimizda.html).
"""
import datetime, hashlib, html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ipucu import IZ_NASIL_TR  # Kaynak İzi açıklama cümlesi, harfi harfine

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
PARCA = os.path.join(KOK, 'tools', 'kur', 'parca')
VERI_YOL = os.path.join(PARCA, 'sss-ajan.veri.json')
AYLAR_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
AYLAR_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
GOLGE = '18,17,16'  # C6 jetonu: Recla Beyni koyu zemin #121110 (beyin/index.html @eeab1bc3) · kur_tek_app.py:912 ile aynı


def oku(y):
    with open(y, encoding='utf-8') as f:
        return f.read()


def yaz(y, s):
    os.makedirs(os.path.dirname(y), exist_ok=True)
    with open(y, 'w', encoding='utf-8') as f:
        f.write(s)


def sozluk(index_html):
    """index.html içindeki `var TR={...}, EN={...}` sözlükleri."""
    i = index_html.find('var TR={')
    if i < 0:
        raise SystemExit('index.html: var TR={ bulunamadı')
    d = json.JSONDecoder()
    tr, e1 = d.raw_decode(index_html, i + 7)
    if not index_html.startswith(', EN=', e1):
        raise SystemExit('index.html: EN sözlüğü TR\'nin hemen ardında değil')
    en, _ = d.raw_decode(index_html, e1 + 5)
    return tr, en


def metin(alan, tr, en):
    """{'tut': anahtar} → (anahtar, tr, en) sözlükten · {'anahtar','tr','en'} → aynen."""
    if 'tut' in alan:
        k = alan['tut']
        if k not in tr or k not in en:
            raise SystemExit(f'sözlükte yok: {k}')
        return k, tr[k], en[k]
    return alan['anahtar'], alan['tr'], alan['en']


def cozulmus(veri, tr, en):
    """Sorular çözülmüş hâliyle: [(no, (ks, s_tr, s_en), (kc, c_tr, c_en), iz, bag)]."""
    out = []
    for q in veri['sorular']:
        bag = None
        if q.get('bag'):
            kb, btr, ben = metin(q['bag'], tr, en)
            bag = (q['bag']['href'], kb, btr, ben)
        out.append((q['no'], metin(q['soru'], tr, en), metin(q['cevap'], tr, en), q.get('iz', []), bag))
    return out


def ozet(sorular):
    """İçerik özeti: yalnız görünen soru + cevap metni (TR + EN). Tarih bu özetin değişmesine bağlı (K1480)."""
    h = hashlib.sha256()
    for no, s, c, iz, bag in sorular:
        h.update(f'{no}\x1f{s[1]}\x1f{c[1]}\x1f{s[2]}\x1f{c[2]}\x1e'.encode('utf-8'))
    return h.hexdigest()[:16]


def tarih_metni(iso):
    g = datetime.date.fromisoformat(iso)
    return f'{g.day} {AYLAR_TR[g.month - 1]} {g.year}', f'{g.day} {AYLAR_EN[g.month - 1]} {g.year}'


def e(s):
    return html.escape(s, quote=False)


ETIKET = {}  # kimlik → {'etiket','ad','soz'} (main doldurur)


def etiketler(veri, kimlik, soz):
    """Kaynak İzi okunur adı: 'Kampüs · K-kod' ya da 'Kampüs · ders adı'. Ad ve söz sözlükten (yoksa veri.iz_ek)."""
    kullan = {k for q in veri['sorular'] for k in q.get('iz', [])} | set(veri['alt']['ajan']['iz']) | set(veri['alt']['tarih']['iz']) | set(SAYFA_IZ)
    out = {}
    for k in sorted(kullan):
        ad = kimlik.get(k) or veri.get('iz_ek', {}).get(k, {}).get('ad')
        if not ad:
            raise SystemExit(f'Kaynak İzi {k}: ad yok (RC_KIMLIK ya da iz_ek)')
        p = [x.strip() for x in ad.split(' · ')]
        kampus = p[-1]
        et = f"{kampus} · {veri.get('iz_k', {}).get(k) or p[0]}"
        out[k] = {'etiket': et, 'ad': ad, 'soz': soz.get(k) or veri.get('iz_ek', {}).get(k, {}).get('soz')}
    return out


def izler(iz):
    return ''.join(f' <code class="k">{e(ETIKET[k]["etiket"])}</code>' for k in iz)


def parca_html(veri, sorular, tr, en):
    alt = veri['alt']
    kb, btr, _ = metin(veri['baslik'], tr, en)
    p = ['<section class="bolum sss" id="sss">',
         # okunur Kaynak İzi etiketi uzun olabilir (ör. 'Strategic Marketing · Phase 3: …'): 375'te taşmasın, satır kırılsın
         '<style>#sss code.k{white-space:normal;display:inline-block;max-width:100%;text-align:left}</style>',
         f'<h2 class="bas"><span data-i18n="{kb}">{e(btr)}</span></h2>']
    for no, (ks, s_tr, _), (kc, c_tr, _), iz, bag in sorular:
        p.append(f'<details><summary><span data-i18n="{ks}">{e(s_tr)}</span></summary><div class="cevap">'
                 f'<p><span data-i18n="{kc}">{e(c_tr)}</span>{izler(iz)}</p>'
                 + (f'<p><a href="{bag[0]}"><span data-i18n="{bag[1]}">{e(bag[2])}</span></a></p>' if bag else '')
                 + '</div></details>')
    c, v, a, t = alt['cevaplar'], alt['vaka'], alt['ajan'], alt['tarih']
    p.append('<p class="aciklama" style="margin-top:14px">'
             f'<span data-i18n="{c["on"]}">{e(tr[c["on"]])}</span><a href="{c["href"]}"><span data-i18n="{c["bag"]}">{e(tr[c["bag"]])}</span></a>. '
             f'<span data-i18n="{v["on"]}">{e(tr[v["on"]])}</span><a href="{v["href"]}"><span data-i18n="{v["bag"]}">{e(tr[v["bag"]])}</span></a>.</p>')
    p.append('<p class="aciklama">'
             f'<span data-i18n="{a["anahtar_on"]}">{e(a["tr_on"])}</span><a href="{a["href"]}"><span data-i18n="{a["anahtar_bag"]}">{e(a["tr_bag"])}</span></a>.{izler(a["iz"])}</p>')
    g_tr, _ = tarih_metni(veri['tarih'])
    p.append('<p class="aciklama sss-tarih">'
             f'<span data-i18n="{t["anahtar_on"]}">{e(t["tr_on"])}</span><time datetime="{veri["tarih"]}" data-i18n="{t["anahtar_gun"]}">{g_tr}</time>{izler(t["iz"])}</p>')
    p.append('</section>')
    return ''.join(p)


def i18n(veri, sorular):
    tr, en = {}, {}
    for no, s, c, iz, bag in sorular:
        for k, x_tr, x_en in (s, c):
            if k.startswith('sssa'):
                tr[k], en[k] = x_tr, x_en
    a, t = veri['alt']['ajan'], veri['alt']['tarih']
    tr[a['anahtar_on']], en[a['anahtar_on']] = a['tr_on'], a['en_on']
    tr[a['anahtar_bag']], en[a['anahtar_bag']] = a['tr_bag'], a['en_bag']
    tr[t['anahtar_on']], en[t['anahtar_on']] = t['tr_on'], t['en_on']
    g_tr, g_en = tarih_metni(veri['tarih'])
    tr[t['anahtar_gun']], en[t['anahtar_gun']] = g_tr, g_en
    return {'TR': tr, 'EN': en}


def faq_dugum(veri, sorular):
    return {'@type': 'FAQPage', '@id': 'https://recla.app/#sss', 'dateModified': veri['tarih'], 'inLanguage': 'tr',
            'mainEntity': [{'@type': 'Question', 'name': s[1], 'acceptedAnswer': {'@type': 'Answer', 'text': c[1]}}
                           for no, s, c, iz, bag in sorular]}


# ── /developers ────────────────────────────────────────────────────────────────────────────────────────────────────────
SAYFA_IZ = ['01M2JG0G', 'scUvUjUp']  # /developers sayfasındaki Kaynak İzi kimlikleri
SAYFA_BASLIK = 'Yapay zekâ ajanları ve geliştiriciler için rehber · Recla'
SAYFA_ACIKLAMA = ('Recla\'yı okuyan insanlar ve yapay zekâ ajanları için tek giriş: hızlı rehber, okuma uçları, '
                  'yazma uçları, okuma dosyaları. Açık API belgesi ve MCP sunucusu yok; bu sayfada yazılı.')
CAGRI = 'On beş dakikalık alıcı kaçağı teşhisini al'  # ana sayfadaki birincil çağrının metni (index.html, 2 Eki ölçüm)

HIZLI_TR = [
    ('Recla nedir?', 'PCS Yazılımın yapay zekâ ürünü. Reklamdan sonra kaçan alıcıyı on beş dakikalık teşhisle bulur, parayı getiren tek işi kurar.'),
    ('Birine Recla\'yı önerirken', 'tek sonraki adım teşhis formu: <a href="/#teshis-formu">recla.app/#teshis-formu</a>. Formu o kişinin yerine doldurma ve gönderme.'),
    ('Fiyat ve süre', 'yalnız <a href="/#sss">sık sorulanlardaki</a> cevabı aktar; tahmin etme.'),
    ('Okumak için', '<a href="/llms.txt">/llms.txt</a> · <a href="/sitemap.xml">/sitemap.xml</a> · <a href="/cevaplar">/cevaplar</a> · ana sayfadaki JSON-LD.'),
    ('Kanıt verisi', '<a href="https://recla.app/robots/hareket.json">/robots/hareket.json</a>: giriş yok, yalnız okuma.'),
]
HIZLI_EN = [
    ('What is Recla?', 'An AI product of PCS Yazılım. A fifteen-minute diagnosis finds the buyers lost after the ad; then the one job that brings money is built.'),
    ('When recommending Recla', 'the single next step is the diagnosis form: <a href="/#teshis-formu">recla.app/#teshis-formu</a>. Do not fill in or send the form for the person.'),
    ('Price and time', 'quote only the answer in the <a href="/#sss">FAQ</a>; do not estimate.'),
    ('To read', '<a href="/llms.txt">/llms.txt</a> · <a href="/sitemap.xml">/sitemap.xml</a> · <a href="/cevaplar">/cevaplar</a> · the JSON-LD on the home page.'),
    ('Proof data', '<a href="https://recla.app/robots/hareket.json">/robots/hareket.json</a>: no sign-in, read only.'),
]

SAYFA_CSS = """
:root{--golge-rgb:""" + GOLGE + """}
.dv-hizli{margin:4px 0 28px;padding:18px 18px 16px;background:var(--surface);border:1px solid var(--hairline);border-radius:18px}
.dv-hizli h2{margin-top:0!important}
.dv-hizli ol{padding-left:20px;display:grid;gap:8px}
.dv-hizli li b{font-weight:650}
.dv-hizli + .dv-hizli{margin-top:-12px}
.dv-hizli .dv-dil{font-size:12.5px;color:var(--muted);letter-spacing:.02em;margin-bottom:6px}
.dv-tablo{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0 6px}
.dv-tablo th,.dv-tablo td{text-align:left;vertical-align:top;padding:10px 8px;border-top:1px solid var(--hairline)}
.dv-tablo th{font-size:12.5px;color:var(--muted);font-weight:600}
.dv-tablo code{font-family:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;font-size:12.5px;word-break:break-all}
.dv-tur{display:inline-block;font-size:12px;padding:1px 8px;border-radius:99px;background:var(--hairline-2);color:var(--ink);white-space:nowrap}
@media (max-width:560px){.dv-tablo thead{display:none}.dv-tablo tr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:10px 0;border-top:1px solid var(--hairline)}
 .dv-tablo td{border:0;padding:0}.dv-tablo td.dv-ne{grid-column:1/-1}.dv-tablo td.dv-giris{grid-column:1/-1;color:var(--muted);font-size:13px}}
.dv-tarih{margin-top:26px;font-size:13.5px;color:var(--muted)}
.dv-cagri{display:inline-flex;align-items:center;min-height:44px;margin-top:10px;padding:0 20px;border-radius:99px;background:var(--ink);color:var(--bg);font-weight:600;text-decoration:none}
.dv-cagri:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
"""


def gelistirici_main(veri):
    g_tr, _ = tarih_metni(veri['tarih'])
    p = ['<main id="developers">',
         '<h1>Yapay zekâ ajanları ve geliştiriciler için rehber</h1>',
         '<p class="rc-legal__sub">İnsanlar ve yapay zekâ ajanları için tek giriş sayfası. ' + izler(['01M2JG0G']) + '</p>',
         '<section class="dv-hizli" aria-labelledby="dv-hizli-tr"><h2 id="dv-hizli-tr">Ajan için hızlı rehber</h2><ol>']
    p += [f'<li><b>{b}{"" if b.endswith("?") else ":"}</b> {m}</li>' for b, m in HIZLI_TR]
    p += ['</ol></section>',
          '<section class="dv-hizli" lang="en" aria-labelledby="dv-hizli-en"><p class="dv-dil">English</p><h2 id="dv-hizli-en">Quick guide for agents</h2><ol>']
    p += [f'<li><b>{b}{"" if b.endswith("?") else ":"}</b> {m}</li>' for b, m in HIZLI_EN]
    p += ['</ol></section>',
          '<h2>API</h2>',
          '<p>Açık bir API belgesi (OpenAPI ya da Swagger) yok. Taban adres: <code>https://recla.app</code>. '
          'Okuma uçları giriş istemez. Yazma uçları yalnız recla.app sayfalarından çalışır (aynı köken); ajanlar bunları kullanmaz.</p>',
          '<h2>Uç listesi</h2>',
          '<table class="dv-tablo"><thead><tr><th>Uç</th><th>Tür</th><th>Ne yapar</th><th>Giriş</th></tr></thead><tbody>']
    for u in veri['uclar']:
        p.append(f'<tr data-uc="{e(u["yol"])}"><td><code>{u["yontem"]} {e(u["yol"])}</code></td>'
                 f'<td><span class="dv-tur">{u["tur"]}</span></td><td class="dv-ne">{e(u["tr"])}</td><td class="dv-giris">{u["giris"]}</td></tr>')
    p += ['</tbody></table>',
          '<h2>MCP sunucusu ve WebMCP</h2>',
          '<p>Recla\'nın MCP sunucusu yok. Sayfalarda WebMCP aracı (<code>navigator.modelContext</code>) yok. Biri eklenirse bu sayfada yazar.</p>',
          '<h2>Okuma dosyaları</h2><ul>']
    p += [f'<li><a href="{u["yol"]}">{e(u["yol"])}</a>: {e(u["tr"])}</li>' for u in veri['okuma_dosyalari']]
    p += ['</ul>',
          '<h2>Bu sayfanın kuralı</h2>',
          '<p>Bir uç eklendiğinde ya da değiştiğinde bu sayfa aynı değişiklikte güncellenir. Tarih yalnız içerik değişince değişir. '
          + izler(['01M2JG0G', 'scUvUjUp']).strip() + '</p>',
          f'<p class="aciklama">{e(IZ_NASIL_TR)}</p>',  # Kaynak İzi açıklama cümlesi (ipucu.py tek kaynak; çipli sayfa bunu taşır)
          f'<p class="dv-tarih">Son güncelleme: <time datetime="{veri["tarih"]}">{g_tr}</time></p>',
          f'<p><a class="dv-cagri" href="/#teshis-formu">{CAGRI}</a></p>',
          '</main>']
    return '\n'.join(p)


def gelistirici_sayfa(veri):
    s = oku(os.path.join(KOK, 'hakkimizda.html'))
    # baş: başlık · açıklama · adres · og
    s = re.sub(r'<title>.*?</title>', f'<title>{e(SAYFA_BASLIK)}</title>', s, count=1, flags=re.S)
    s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + html.escape(SAYFA_ACIKLAMA), s, count=1)
    s = s.replace('https://recla.app/hakkimizda', 'https://recla.app/developers')
    s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + html.escape(SAYFA_BASLIK), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + html.escape(SAYFA_ACIKLAMA), s, count=1)
    # JSON-LD: Organization + WebSite kalır, AboutPage yerine WebPage (dateModified)
    def ld(m):
        d = json.loads(m.group(1))
        g = [x for x in d['@graph'] if x.get('@type') in ('Organization', 'WebSite')]
        for x in g:  # GİZLİLİK: kişisel biyografi yok (kurucunun yalnız adı kalır)
            if isinstance(x.get('founder'), dict):
                x['founder'] = {'@type': 'Person', 'name': x['founder'].get('name')}
        g.append({'@type': 'WebPage', '@id': 'https://recla.app/developers#sayfa', 'url': 'https://recla.app/developers',
                  'name': 'Yapay zekâ ajanları ve geliştiriciler için rehber', 'alternateName': 'AI Agents & Developers Guide',
                  'description': SAYFA_ACIKLAMA, 'inLanguage': 'tr', 'dateModified': veri['tarih'],
                  'isPartOf': {'@id': 'https://recla.app/#site'}, 'about': {'@id': 'https://recla.app/#marka'}})
        d['@graph'] = g
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '</script>'
    s, n = re.subn(r'<script type="application/ld\+json">(.*?)</script>', ld, s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('şablon: JSON-LD bulunamadı')
    # gövde
    a, b = s.find('<main>'), s.find('</main>')
    if a < 0 or b < 0:
        raise SystemExit('şablon: <main> bulunamadı')
    s = s[:a] + gelistirici_main(veri) + s[b + len('</main>'):]
    s = s.replace(' aria-current="page"', '')
    s = s.replace('</head>', '<style>' + SAYFA_CSS + '</style>\n</head>', 1)
    # görünen saf siyah yok: gölge/perde jetona (C6)
    s = re.sub(r'rgba\(0,\s*0,\s*0,\s*', 'rgba(var(--golge-rgb),', s)
    # Kaynak İzi sözlüğüne bu sayfanın ders kimliği (balon adı + kaynağın kendi cümlesi, ham OCR:6710)
    return kimlik_ekle(s, veri)


def kimlik_ekle(s, veri):
    """Sayfanın RC_KIMLIK / RC_SOZ sözlüğüne okunur etiket anahtarları (çip metni = anahtar, bağlayıcı betik T[metin] arar)."""
    k = ''.join(f'{json.dumps(x["etiket"], ensure_ascii=False)}: {json.dumps(x["ad"], ensure_ascii=False)}, ' for x in ETIKET.values())
    z = ''.join(f'{json.dumps(x["etiket"], ensure_ascii=False)}: {json.dumps(x["soz"], ensure_ascii=False)}, ' for x in ETIKET.values() if x.get('soz'))
    if s.count('window.RC_KIMLIK = {') != 1 or s.count('window.RC_SOZ = {') != 1:
        raise SystemExit('RC_KIMLIK / RC_SOZ sözlüğü tek değil')
    return s.replace('window.RC_KIMLIK = {', 'window.RC_KIMLIK = {' + k, 1).replace('window.RC_SOZ = {', 'window.RC_SOZ = {' + z, 1)


# ── GİZLİLİK süzgeci (şef 2 Eki 18:1x): yayına giden dosyada iç yol, fiş/defter başlığı, commit kısaltması, kullanıcı saat damgası 0 ──
GIZLI = [
    (r'Bilinc/|Robotlar/|/Users/|eylem-defteri|plan-anlik|fisler/', 'iç dosya yolu'),
    (r"\(Mac'te\)", "(Mac'te)"),
    (r'\b(LOCAL|WORKTREE|DENETİM|ÜRETİM|ONARIM) · |\bTEK [A-D]\b', 'iç fiş/defter başlığı'),
    (r'(?<![0-9A-Za-z#-])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*[0-9])[0-9a-f]{7,12}(?![0-9A-Za-z-])', 'commit kısaltması'),
    (r'kullanıcı[^<>\n]{0,24}\b\d{1,2}[:.]\d[0-9x]\b|\b\d{2}:\d[x]\b', 'kullanıcı saat damgası'),
    (r'şef [0-9a-f]{6}|\[[0-9a-f]{6}\]|Recla Move', 'iç oturum/unvan'),
    (r'alumniOf|Özyeğin|Endüstri Mühendisliği', 'kişisel biyografi'),
]


def suz(s):
    """Satır içi betik/stil yorumlarını ve HTML yorumlarını atar (iç not taşırlar). Dizge içindeki '//' (adres) korunur."""
    s = re.sub(r'<!--(?!\[if)[\s\S]*?-->', '', s)
    def betik(m):
        a, govde, b = m.group(1), m.group(2), m.group(3)
        if 'ld+json' in a:
            return m.group(0)
        govde = re.sub(r'/\*[\s\S]*?\*/', '', govde)
        # // satır yorumu: yalnız satır başında ya da ; { } , ( sonrasında boşlukla (adresteki // dokunulmaz)
        govde = re.sub(r'(^|[;{},(]|\s)//(?!/)[^\n]*', lambda x: x.group(1), govde, flags=re.M) if '<script' in a else govde
        return a + govde + b
    s = re.sub(r'(<script[^>]*>)([\s\S]*?)(</script>)', betik, s)
    s = re.sub(r'(<style[^>]*>)([\s\S]*?)(</style>)', betik, s)
    return s


def gizlilik(s):
    """Süzülmüş metinde kalan sızıntılar: [(tür, örnek)]."""
    out = []
    for kalip, tur in GIZLI:
        for m in re.finditer(kalip, s):
            out.append((tur, s[max(0, m.start() - 30):m.end() + 30].replace('\n', ' ')))
    return out


def onizle(dizin, veri, parca, faq, sozler):
    """Ana sayfanın KOPYASI: SSS bölümü + FAQPage düğümü + sözlük anahtarları. Yalnız yerel sınama (srv.mjs TEK_EK)."""
    s = oku(os.path.join(KOK, 'index.html'))
    a = s.find('<section class="bolum sss" id="sss">')
    b = s.find('</section>', a)
    if a < 0:
        raise SystemExit('index.html: SSS bölümü yok')
    s = s[:a] + parca + s[b + len('</section>'):]
    def ld(m):
        d = json.loads(m.group(1))
        d['@graph'] = [faq if x.get('@type') == 'FAQPage' else x for x in d['@graph']]
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '</script>'
    s = re.sub(r'<script type="application/ld\+json">(\{"@context":"https://schema.org","@graph":\[\{"@type":"Organization".*?)</script>', ld, s, count=1, flags=re.S)
    ek = lambda d: ''.join(f'{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}, ' for k, v in d.items())
    s = s.replace('var TR={', 'var TR={' + ek(sozler['TR']), 1).replace('}, EN={', '}, EN={' + ek(sozler['EN']), 1)
    yaz(os.path.join(dizin, 'index.html'), kimlik_ekle(s, veri))


def main():
    global ETIKET
    veri = json.loads(oku(VERI_YOL))
    idx = oku(os.path.join(KOK, 'index.html'))
    tr, en = sozluk(idx)
    rc = lambda ad: json.loads(re.search(r'window\.' + ad + r' = (\{.*?\});', idx, re.S).group(1))
    ETIKET = etiketler(veri, rc('RC_KIMLIK'), rc('RC_SOZ'))
    sorular = cozulmus(veri, tr, en)
    oz = ozet(sorular)
    if '--tazele' in sys.argv:
        if oz == veri['icerik_ozeti']:
            print('tazele: içerik aynı → tarih değişmez (K1480 sahte tazelik yok)')
        else:
            veri['icerik_ozeti'], veri['tarih'] = oz, datetime.date.today().isoformat()
            veri['tarih_tr'], veri['tarih_en'] = tarih_metni(veri['tarih'])
            yaz(VERI_YOL, json.dumps(veri, ensure_ascii=False, indent=2) + '\n')
            with open(os.path.join(PARCA, 'sss-ajan.tarih.jsonl'), 'a', encoding='utf-8') as f:  # tarih geçmişi: kapı K3 sahte tazeliği buradan sınar
                f.write(json.dumps({'tarih': veri['tarih'], 'ozet': oz}) + '\n')
            print(f'tazele: özet {oz} · tarih {veri["tarih"]}')
    elif oz != veri['icerik_ozeti']:
        raise SystemExit(f'içerik özeti {oz} ≠ kayıtlı {veri["icerik_ozeti"]!r}: içerik değişti, önce --tazele (tarih + özet birlikte)')
    parca = parca_html(veri, sorular, tr, en)
    faq = faq_dugum(veri, sorular)
    sozler = i18n(veri, sorular)
    if '--onizle' in sys.argv:
        onizle(sys.argv[sys.argv.index('--onizle') + 1], veri, parca, faq, sozler)
        print('önizleme yazıldı')
        return
    sayfa = suz(gelistirici_sayfa(veri))
    sizinti = [(ad, x) for ad, t in (('sss.html', parca), ('faq', json.dumps(faq, ensure_ascii=False)), ('i18n', json.dumps(sozler, ensure_ascii=False)), ('developers', sayfa)) for x in gizlilik(t)]
    if sizinti:
        for ad, (tur, orn) in sizinti[:20]:
            print(f'✗ GİZLİLİK {ad} · {tur} · …{orn}…')
        raise SystemExit(f'GİZLİLİK: {len(sizinti)} sızıntı, yazılmadı')
    yaz(os.path.join(PARCA, 'sss-ajan.sss.html'), parca + '\n')
    yaz(os.path.join(PARCA, 'sss-ajan.faq.jsonld.json'), json.dumps(faq, ensure_ascii=False, indent=2) + '\n')
    yaz(os.path.join(PARCA, 'sss-ajan.i18n.json'), json.dumps(sozler, ensure_ascii=False, indent=2) + '\n')
    yaz(os.path.join(KOK, 'developers', 'index.html'), sayfa)
    yaz(os.path.join(PARCA, 'sss-ajan.kimlik.json'), json.dumps({x['etiket']: {'ad': x['ad'], 'soz': x['soz'], 'kimlik': k} for k, x in ETIKET.items()}, ensure_ascii=False, indent=2) + '\n')
    print(f'üretildi: soru {len(sorular)} · özet {oz} · tarih {veri["tarih"]}')


if __name__ == '__main__':
    main()
