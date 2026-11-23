#!/usr/bin/env python3
"""Elif prototip1 gövdesini metin makinesinin JSON'undan kurar (recla-bilinc#756, #773).
Bu betik metin YAZMAZ: görünür her cümle PROTOTIP1-METIN.json'dan harfiyen gelir; görseller ve CSS sayfada kalır.
kullanım: elif_makine_metni.py <PROTOTIP1-METIN.json> <prototip1/index.html>"""
import json, re, sys, html
J, P = sys.argv[1], sys.argv[2]
d = json.load(open(J, encoding='utf-8'))
b = {x['kimlik']: x for x in d['bolumler']}
ONAY_BEKLER = {k for k, x in b.items() if any(t in (x.get('yayin_kosulu') or '').lower() for t in ('onay', 'teyit', 'yayında yok', 'bekir bey'))}
e_ = lambda k: '' if k in ONAY_BEKLER else html.escape(b[k]['metin'], quote=False)
e = lambda k: html.escape(b[k]['metin'], quote=False)
og = lambda k: [html.escape(o, quote=False) for o in b[k]['ogeler']]
s = open(P, encoding='utf-8').read()
WA = 'https://wa.me/905322011910?text=Merhaba%2C%20Elif%20Yat%C4%B1r%C4%B1m%20F%C4%B1rsat%20Hatt%C4%B1na%20kat%C4%B1lmak%20istiyorum.'
def cta(k): return f'<a class="wa" href="{WA}">{e(k)}</a>'
simge = re.findall(r'<svg aria-hidden="true".*?</svg>', s.split('<div class="sayilar">')[1].split('</div></div>')[0])
kay = re.search(r'<div class="kay">.*</div></div>(?=\s*</div></section>\s*<footer)', s, re.S).group(0)
kay = re.sub(r'<div class="kay-u">.*?</div>', '', kay)
kay = re.sub(r' alt="[^"]*"', ' alt=""', kay)
foto = {'Gayrimenkul alım satımı': 'arsa', 'Kat karşılığı arsa geliştirme': 'insaat', 'Kentsel dönüşüm': 'donusum', 'Ortak arsa yatırımı': 'ortaklik'}
I = '/vaka/elifyatirim/img/anlatim/'
govde = f'''<body>
<div class="taslak"><span>TASLAK</span> · <a href="/vaka/elifyatirim">vakaya dön</a></div>
<header><div class="kap">
<a class="logo" href="#"><i><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M17 5H7v14h10M7 12h8"/></svg></i></a>
<nav class="menu" aria-label="Ana menü"><a href="#firsat-hatti">Fırsat Hattı</a><a href="#portfoy">Portföy</a><a href="#kurumsal">Kurumsal</a><a href="#faaliyet">Faaliyet Alanları</a><a href="#medya">Medya</a><a href="#iletisim">İletişim</a></nav>
</div></header>

<div class="kahraman"><div class="kap">
<div class="ust">{e('hero-ust')}</div>
<h1>{e('hero-baslik')}</h1>
<p>{e('hero-alt')}</p>
{cta('hero-cta')}
<p class="guven">{e('hero-kaygi')}</p>
</div></div>

<div class="sayilar"><div class="kap">
<p class="seridi">{e('guven-seridi')}</p>
</div></div>

''' + ('' if 'yol-baslik' not in b else f'<section id="yol"><div class="kap">\n<h2>{e("yol-baslik")}</h2>\n<p class="govde">{e("yol-paragraf")}</p>\n<p class="seridi-yol">{e("yol-kunye")}</p>\n</div></section>\n\n') + f'''<section id="yonetim" class="koyu"><div class="kap">
<div class="kurucu">
<img class="foto" src="/vaka/elifyatirim/img/bekir-aydin-resmi.jpg" alt="{e('kurucu-ad')}">
<div><p class="kad"><b>{e('kurucu-ad')}</b></p>''' + ('' if 'kurucu-unvan' in ONAY_BEKLER else f'<p class="kunvan"><span>{e("kurucu-unvan")}</span></p>') + f'''''' + (f"\n<p class=\"kpar\">{e('kurucu-paragraf')}</p>" if 'kurucu-paragraf' in b and 'kurucu-paragraf' not in ONAY_BEKLER else '') + (f"\n<p class=\"kpar\">{e('kurucu-gecmis')}</p>" if 'kurucu-gecmis' in b and 'kurucu-gecmis' not in ONAY_BEKLER else '') + f'''
''' + ('' if 'ilke' in ONAY_BEKLER else f"<h3>{e('ilke-baslik')}</h3>\n<p>{e('ilke')}</p>") + f'''</div>
</div>
</div></section>

<section id="firsat-hatti"><div class="kap">
<div class="emlakci gorselli">
<img src="{I}firsat-hatti.jpg" alt="" loading="lazy" width="900" height="508">
<div>
<div class="etiket">Fırsat Hattı</div>
<h2>{e('hat-baslik')}</h2>
<p class="alt">{e('hat-adimlar')}</p>
{cta('hat-cta')}
</div>
</div>
</div></section>

<section id="portfoy"><div class="kap">
<div class="etiket">Portföy</div>
<h2>{e('portfoy-baslik')}</h2>
<p class="alt">{e('portfoy-not')}</p>
''' + ('' if 'portfoy-ilanlar' in ONAY_BEKLER else f'<div class="izgara"><div class="ilan"><span class="ornek">ÖRNEK</span><div class="g">fotoğraf</div><div class="i"><div class="bas">{e("portfoy-ilanlar")}</div></div></div></div>') + f'''
</div></section>

<section id="ortak-yatirim"><div class="kap">
<div class="emlakci">
<h2>{e('ortak-baslik')}</h2>
''' + ('' if 'ortak-paragraf' in ONAY_BEKLER else f'<p class="alt">{e("ortak-paragraf")}</p>') + f'''
{cta('ortak-cta')}
</div>
</div></section>

<section id="ortaklik"><div class="kap">
<div class="emlakci">
<h2>{e('ikincil-baslik')}</h2>
<p class="alt">{e('ikincil-paragraf')}</p>
</div>
</div></section>

<section id="kurumsal"><div class="kap">
<div class="etiket">Kurumsal</div>
<h2>{e('kurumsal-baslik')}</h2>
<p class="govde">{e('kurumsal-paragraf')}</p>
</div></section>

<section id="faaliyet"><div class="kap">
<h2>{e('faaliyet-baslik')}</h2>
<p class="govde">{e('faaliyet-liste')}</p>
<div class="faaliyet">''' + ''.join(f'<div><img src="{I}{f}.jpg" alt="" loading="lazy" width="800" height="452"></div>' for f in ('arsa','insaat','donusum','ortaklik')) + f'''</div>
</div></section>

''' + ('' if ('projeler-liste' not in b or 'projeler-liste' in ONAY_BEKLER) else f'<section id="projeler"><div class="kap">\n<h2>{e("projeler-baslik")}</h2>\n<p class="govde">{e("projeler-liste")}</p>\n</div></section>\n\n') + f'''<section id="medya"><div class="kap">
<h2>{e('medya-baslik')}</h2>
{kay}
</div></section>

<footer id="iletisim"><div class="kap">
<h2>{e('iletisim-baslik')}</h2>
<p>{e('iletisim-adres')}</p>
{cta('iletisim-cta')}
<p>{e('alt-bilgi')}</p>
</div></footer>

<div class="yapiskan">{cta('yapiskan-cta')}</div>
'''
bas = s.index('<body>'); son = s.index('<script>', s.index('<div class="yapiskan">'))
s = s[:bas] + govde + s[son:]
s = re.sub(r'<title>.*?</title>', f'<title>{e("meta-baslik")}</title>', s, 1)
s = re.sub(r'<meta name="description"[^>]*>\n?', '', s)
s = s.replace('</title>', f'</title>\n<meta name="description" content="{html.escape(b["meta-aciklama"]["metin"])}">', 1)
s = s.replace('</style>', '.sayilar .seridi{grid-column:1/-1;text-align:center;margin:0;padding:18px 8px;font-weight:600;color:var(--yazi)}.kurucu-mini{display:grid!important;grid-template-columns:44px minmax(0,1fr);column-gap:12px;align-items:center}.kurucu-mini img{grid-row:span 2}.kurucu-mini p{margin:0}.kurucu .kad,.kurucu .kunvan{margin:0}.kurucu .kpar{margin:12px 0 0}.seridi-yol{font-weight:600;color:var(--yazi)}.kurucu-mini .ad{color:#fff;font-weight:700}\n</style>', 1) if '.sayilar .seridi' not in s else s
open(P, 'w', encoding='utf-8').write(s)
print('kuruldu', len(d['bolumler']), 'bölüm · onay bekleyen yayında değil:', sorted(ONAY_BEKLER))
