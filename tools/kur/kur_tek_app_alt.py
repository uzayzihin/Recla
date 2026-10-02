#!/usr/bin/env python3
"""Tek prototip /app alt sayfaları (2 Eki · e-app): kabul edilmiş iki prototipi gerçek alt sayfa olarak basar.

  /app/moduller  ← E6 beş modül (CRM · Randevu · Takvim · E-posta · Ödeme)
                   kaynak: Robotlar/site/cikti/20261002-app-moduller/site/index.html
                   kabul:  Bilinc/orkestra/plan-anlik/20261002-APP-MODULLER-DENETCI-HUKUM.md
  /app/hesaplar  ← E3+E4 kiracı/roller (giriş 4 hesap · işletme sahibi · yönetici)
                   kaynak: Robotlar/site/cikti/20261002-app-kiraci-roller/prototip/index.html
                   kabul:  Bilinc/orkestra/plan-anlik/20261002-ULTIMATE-PLAN-sef-e08cb329.md:44

Kaynak okunur, DEĞİŞTİRİLMEZ. Her yama SAYIM KAPILI: beklenen eşleşme sayısı tutmazsa sys.exit ile durur.
Tekrar koşturulabilir (aynı girdi → aynı bayt). Son kapılar: "müşteri" 0 · "bakım" 0 · görünür "ders" 0 · iç unvan 0 ·
#000 / rgba(0,0,0 0 · http(s) 0 (svg xmlns hariç) · fetch 0 · emoji simge 0.

  python3 tools/kur/kur_tek_app_alt.py
"""
import json
import re
import sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import gizlilik
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
CIKTI = Path('/Users/thereader/Documents/$/Robotlar/site/cikti')
E6 = CIKTI / '20261002-app-moduller/site/index.html'
E34 = CIKTI / '20261002-app-kiraci-roller/prototip/index.html'

# Görünür şerit metni: E-ADIMI madde 5 · K1199 "You're saying, this is what I would install for you."
SERIT_METIN = 'Prototip · örnek kayıtlar. Canlıda bu adreste açılacak; burada hiçbir şey kaydedilmez, hiçbir yere gönderilmez.'
SERIT_HTML = '<div class="proto-bant" role="note">' + SERIT_METIN + '</div>'
# [TÜRETİLDİ] bant görünümü: ince, ortalı, ikincil yazı; yalnız sayfanın kendi jetonları (--cip · --soluk · --cizgi)
SERIT_CSS = ('.proto-bant{font-size:12.5px;line-height:1.4;padding:6px 16px;text-align:center;background:var(--cip);'
             'color:var(--soluk);border-bottom:1px solid var(--cizgi);overflow-wrap:anywhere}')
SERIT_JS = '<script src="/prototip/serit.js" defer></script>'

# currentColor SVG simgeler (emoji/simge karakteri yerine) [TÜRETİLDİ çizim]
SVG_MENU = ('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" '
            'stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>')
SVG_ZIL = ('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" '
           'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/>'
           '<path d="M10 20a2 2 0 0 0 4 0"/></svg>')
SVG_ASAGI = ('<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" '
             'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5 6 7.5 9 4.5"/></svg>')
SVG_YUKARI = ('<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" '
              'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>')

# Tek prototip sayfaları (menüye eklenen gerçek alt sayfalar). Etiketler kullanıcının adları (şef ek kural 3).
SAYFALAR = [('/app', 'Recla /app'), ('/app/moduller', 'Sistemler'), ('/app/hesaplar', 'Hesaplar ve roller'),
            ('/app/runkeyboard', 'The Run Keyboard')]


def dur(m):
    sys.exit('kur_tek_app_alt: DURDU · ' + m)


def yama(s, eski, yeni, beklenen, ad):
    n = s.count(eski)
    if n != beklenen:
        dur(f'{ad}: beklenen {beklenen} eşleşme, bulunan {n} · {eski[:80]!r}')
    return s.replace(eski, yeni)


def yama_re(s, desen, yeni, beklenen, ad):
    n = len(re.findall(desen, s))
    if n != beklenen:
        dur(f'{ad}: beklenen {beklenen} eşleşme, bulunan {n} · /{desen}/')
    return re.sub(desen, yeni, s)


def gorunur_metin(s):
    """Kapı için kaba görünür metin: <style> · yorumlar çıkar; betikte yalnız dize içleri kalır (değişken adı sayılmaz)."""
    s = re.sub(r'<style\b[\s\S]*?</style>', ' ', s)
    s = re.sub(r'<!--[\s\S]*?-->', ' ', s)
    def betik(m):
        g = re.sub(r'/\*[\s\S]*?\*/', ' ', m.group(1))
        g = re.sub(r'(?m)^\s*//.*$', ' ', g)
        g = re.sub(r'(?<![:"\'\\])//[^\n\'"]*$', ' ', g, flags=re.M)
        return ' '.join(x[1] for x in re.findall(r"(['\"])((?:\\.|(?!\1).)*)\1", g))
    s = re.sub(r'<script\b[^>]*>([\s\S]*?)</script>', betik, s)
    return s


def son_kapilar(ad, s):
    gm = gorunur_metin(s)
    olc = {
        'müşteri': len(re.findall('müşteri', s, re.I)) + s.count('Müşteri') + s.count('MÜŞTERİ'),
        'bakım': len(re.findall('bakım', s, re.I)) + s.count('Bakım'),
        'ders (görünür)': len(re.findall(r'ders', gm, re.I)) + gm.count('Ders'),
        'iç unvan': sum(gm.count(x) for x in ['Lider robot', 'lider robot', 'Recla Move', 'Orkestra Şefi', 'orkestra şefi',
                                               'Savaş Lordu', 'savaş lordu', 'First Systemized']),
        '#000': len(re.findall(r'#000(?:000)?\b', s)),
        'rgba(0,0,0': len(re.findall(r'rgba?\(\s*0\s*,\s*0\s*,\s*0\b', s)),
        '#FF0033/#E0002E': len(re.findall(r'#(?:FF0033|E0002E)\b', s, re.I)),
        'http(s) (xmlns hariç)': len(re.findall(r'https?://', s.replace('http://www.w3.org/2000/svg', ''))),
        'fetch': len(re.findall(r'\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket', s)),
        'emoji simge': len(re.findall('[\u2630\u25BE\u2191\U0001F300-\U0001FAFF]', s)),
        'palet/tema/senaryo seçici (sayfa içi)': len(re.findall(r'data-(?:palet|tema|senaryo)|aria-label="(?:Palet|Tema|Senaryo)|id="tema"|temaBaslat', s)),
        'ortak/veri yolu (/ortak.css · /ortak.js · /veri/)': len(re.findall(r'/ortak\.(?:css|js)|/veri/', s)),
    }
    kotu = {k: v for k, v in olc.items() if v}
    if kotu:
        dur(f'{ad} son kapı: {kotu}')
    return olc


# ─────────────────────────── /app/moduller (E6) ───────────────────────────
def moduller(s):
    s = yama(s, '<title>Recla /app · beş modül</title>', '<title>Recla · Sistemler (prototip)</title>\n' + SERIT_JS, 1, 'E6 title')
    yama(s, '<meta name="robots" content="noindex">', '<meta name="robots" content="noindex">', 1, 'E6 noindex var')
    s = yama(s, ':root{\n  color-scheme:light dark;\n',
             ':root{\n  color-scheme:light dark;\n  --golge-rgb:18,17,16; /* gölge/perde = Recla Beyni koyu zemin #121110 (@eeab1bc3), /app ile aynı jeton */\n',
             1, 'E6 golge jetonu')
    s = yama_re(s, r'rgba\(0,0,0,', 'rgba(var(--golge-rgb),', 2, 'E6 rgba siyah')
    # koyu düğme: #242423 / #F9F9F8 izin kümesinde yok → Claude iPhone "birincil" (pb2_katman.src.css:3-4) #0B0B0B / #F0EFEC
    s = yama(s, '--ik:#242423; --iky:#FFFFFF;', '--ik:#0B0B0B; --iky:#FFFFFF;', 1, 'E6 ik açık')
    s = yama(s, '--ik:#F9F9F8; --iky:#111111;', '--ik:#F0EFEC; --iky:#111111;', 1, 'E6 ik koyu')
    s = yama(s, '.marka svg{width:28px;height:22px}',
             '.marka svg{width:28px;height:22px}\na.marka{text-decoration:none;color:inherit}\n' + SERIT_CSS, 1, 'E6 css')
    s = yama(s, '<body>\n', '<body>\n' + SERIT_HTML + '\n', 1, 'E6 şerit')
    s = yama(s, '<div class="marka"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>Recla</div>',
             '<a class="marka" href="/"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>Recla</a>',
             1, 'E6 marka')
    s = yama(s, 'CryptoHighway <span aria-hidden="true">▾</span>', 'CryptoHighway ' + SVG_ASAGI, 1, 'E6 seçici simge')
    eski_grup = ('    <span class="grup">Prototipte kapalı</span>\n'
                 '    <a class="pasif" href="#/kapali/robot">Robot</a>\n'
                 '    <a class="pasif" href="#/kapali/isler">İşler</a>\n'
                 '    <a class="pasif" href="#/kapali/onay">Onay</a>\n'
                 '    <a class="pasif" href="#/kapali/aktif">Aktif İşler</a>\n'
                 '    <a class="pasif" href="#/kapali/yeni">Yeni iş</a>\n'
                 '    <a class="pasif" href="#/kapali/select">select system</a>\n'
                 '    <div class="dip">Yerel prototip · canlı bağlantı 0 · veriler örnek</div>\n')
    yeni_grup = ('    <span class="grup">Recla /app</span>\n'
                 '    <a href="/app#a-robotlar">Robot</a>\n'
                 '    <a href="/app#a-isler">İşler</a>\n'
                 '    <a href="/app#a-onay">Onay</a>\n'
                 '    <a href="/app#a-aktifisler">Aktif İşler</a>\n'
                 '    <a href="/app#a-konusma">Yeni iş</a>\n'
                 '    <a href="/app#a-sistemsec">select system</a>\n'
                 '    <span class="grup">Sayfalar</span>\n'
                 # B40 (S6): bu sayfanın kendisi "Sistemler" grubunun başında; Sayfalar'da ikinci "Sistemler" basılmaz
                 + ''.join(f'    <a href="{h}">{t}</a>\n' for h, t in SAYFALAR if h != '/app/moduller') +
                 '    <div class="dip">Prototip · veriler örnek · canlı bağlantı 0</div>\n')
    s = yama(s, eski_grup, yeni_grup, 1, 'E6 Recla /app grubu')
    s = yama(s, 'aria-expanded="false">☰</button>', 'aria-expanded="false">' + SVG_MENU + '</button>', 1, 'E6 menü simge')
    # B40 (S6 menü kalitesi): 375'te açık menü dışarı tıklayınca ve Esc ile kapanır (kaynakta yalnız düğme ve bağ kapatıyordu)
    s = yama(s, "$$('#yan a').forEach(a => a.addEventListener('click', () => menu(false)));",
             "$$('#yan a').forEach(a => a.addEventListener('click', () => menu(false)));\n"
             "document.addEventListener('click', e => { if ($('#yan').classList.contains('acik') && !$('#yan').contains(e.target) && !$('#menuDugme').contains(e.target)) menu(false); });\n"
             "document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#yan').classList.contains('acik')) menu(false); });",
             1, 'E6 dışarı tık kapanır')
    s = yama(s, '<span aria-hidden="true">🔔</span>', SVG_ZIL, 1, 'E6 zil simge')
    # şef ek kural 1 (anayasa S15): görünür "ders" → "Kaynak İzi"
    s = yama(s, 'Sıralama dersteki gibi:', 'Sıralama Kaynak İzi’ndeki gibi:', 1, 'E6 ders 1')
    s = yama(s, '· derslerde iyzico anlatılmıyor.', '· Kaynak İzi’nde iyzico yok.', 1, 'E6 ders 2')
    s = yama(s, 'Küçük kodlar (K1, K2 …) bu ekranın hangi dersten geldiğini gösterir; eşleme yanındaki KAYNAK-ESLEME.md dosyasında.',
             'Küçük kodlar (K1, K2 …) bu ekranın Kaynak İzi’ni gösterir; kodun üstüne gelince kimliği görünür.', 1, 'E6 dip satır')
    return s


# ─────────────────────────── /app/hesaplar (E3+E4) ───────────────────────────
def hesaplar(s):
    s = yama(s, '<title>Recla · roller prototipi</title>',
             '<title>Recla · Hesaplar ve roller (prototip)</title>\n<meta name="robots" content="noindex">\n' + SERIT_JS, 1, 'E34 title')
    s = yama(s, 'için tıklanır yerel prototip.', 'için tıklanır prototip.', 1, 'E34 açıklama')
    s = yama(s, ':root{\n  --zemin:#F9F9F7;', ':root{\n  --golge-rgb:18,17,16;\n  --zemin:#F9F9F7;', 1, 'E34 golge jetonu')
    s = yama_re(s, r'rgba\(0,0,0,', 'rgba(var(--golge-rgb),', 4, 'E34 rgba siyah')
    s = yama(s, '--cta:#242423;', '--cta:#0B0B0B;', 1, 'E34 cta açık')
    s = yama(s, '--cta:#F9F9F8;', '--cta:#F0EFEC;', 2, 'E34 cta koyu')
    css_ek = ('a.marka{color:var(--murekkep);text-decoration:none}\n'
              '.gezinme{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0}\n'
              '.gezinme a{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--cizgi);'
              'background:var(--kart);color:var(--murekkep);text-decoration:none;font-size:14px}\n'
              '.gezinme a[aria-current="page"]{background:var(--cip);font-weight:600}\n'
              '.gec{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}\n'
              '.menu-dugme{color:var(--murekkep)}.gonder svg,.ok svg,.cip-dugme svg{vertical-align:middle}\n'
              + SERIT_CSS + '\n')
    s = yama(s, '.bos-sayfa{min-height:60vh}\n', '.bos-sayfa{min-height:60vh}\n' + css_ek, 1, 'E34 css')
    s = yama(s, '<body>\n', '<body>\n' + SERIT_HTML + '\n', 1, 'E34 şerit')
    yardimci = ("function git(h){location.hash=h}\n"
                "const BASLIK='Recla · Hesaplar ve roller (prototip)';\n"
                f"const IK={{menu:'{SVG_MENU}',asagi:'{SVG_ASAGI}',yukari:'{SVG_YUKARI}'}};\n"
                "function ikon(h){const s=document.createElement('span');s.style.display='inline-flex';s.innerHTML=h;return s}\n"
                "const SAYFALAR=" + '[' + ','.join(f"['{h}','{t}']" for h, t in SAYFALAR) + "];\n"
                "const burada=location.pathname.replace(/\\/$/,'');\n"
                "function gezinme(){return el('nav',{class:'gezinme','aria-label':'Recla /app sayfaları'},SAYFALAR.map(([h,t])=>el('a',{href:h,'aria-current':burada===h?'page':false},t)))}\n")
    s = yama(s, "function git(h){location.hash=h}\n", yardimci, 1, 'E34 yardımcılar')
    # marka → recla.app ana sayfa
    s = yama(s, "el('div',{class:'marka',style:'padding:0 0 18px'},logo(),'Recla')",
             "el('a',{class:'marka',href:'/',style:'padding:0 0 18px'},logo(),'Recla')", 1, 'E34 marka giriş')
    s = yama(s, "el('nav',{class:'yan',id:'yan','aria-label':'Ana menü'},el('div',{class:'marka'},logo(),'Recla'),...ogeler)",
             "el('nav',{class:'yan',id:'yan','aria-label':'Ana menü'},el('a',{class:'marka',href:'/'},logo(),'Recla'),...ogeler)", 1, 'E34 marka menü')
    # giriş ekranından her yere: dört sayfa bağı
    s = yama(s, "    el('p',{class:'bant'},'Prototip · örnek kayıtlar · canlı veri okunmaz')))\n}",
             "    gezinme(),\n    el('p',{class:'bant'},'Prototip · örnek kayıtlar · canlı veri okunmaz')))\n}", 1, 'E34 giriş gezinme')
    # yan menü: "Recla /app" grubu (kullanıcının adları)
    s = yama(s, "  ogeler.push(el('div',{style:'flex:1'}),a('#/app/hesap','Hesap'),",
             # B40 (S6): sahip menüsünde Sistemler zaten var → grup aynı adresi ikinci kez basmaz
             "  const menudeki=new Set(ogeler.map(o=>o.getAttribute&&o.getAttribute('href')).filter(Boolean));\n"
             "  ogeler.push(el('div',{class:'baslik'},'Recla /app'),...SAYFALAR.filter(([h])=>!menudeki.has(h)).map(([h,t])=>el('a',{class:'oge',href:h,'aria-current':burada===h?'page':false},t)));\n"
             "  ogeler.push(el('div',{style:'flex:1'}),a('#/app/hesap','Hesap'),", 1, 'E34 menü grubu')
    # işletme sahibi: Sistemler gerçek /app/moduller
    s = yama(s, "a('#/app/sistemler','Sistemler')", "el('a',{class:'oge',href:'/app/moduller'},'Sistemler')", 1, 'E34 sahip Sistemler')
    s = yama(s, "    yazmaKutusu('Recla’ya yaz…')];",
             "    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'Canlıda'),\n"
             "      el('p',{class:'alt',style:'margin:4px 0 0'},'İşletme sahibi Recla /app’e girer; sistemleri (CRM, randevu, takvim, e-posta, ödeme) ayrı sayfada görür.'),\n"
             "      el('div',{class:'gec'},el('a',{class:'dugme ikincil',href:'/app'},'Recla /app'),el('a',{class:'dugme ikincil',href:'/app/moduller'},'Sistemler'))),\n"
             "    yazmaKutusu('Recla’ya yaz…')];", 1, 'E34 sahip bağları')
    # yönetici: The Run Keyboard kabuğu → /app/runkeyboard
    s = yama(s, "    yazmaKutusu('Komut yaz…')];",
             "    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'Canlıda'),\n"
             "      el('p',{class:'alt',style:'margin:4px 0 0'},'Bu kabuk canlıda kendi adresinde açılır.'),\n"
             "      el('div',{class:'gec'},el('a',{class:'dugme ikincil',href:'/app/runkeyboard'},'The Run Keyboard'))),\n"
             "    yazmaKutusu('Komut yaz…')];", 1, 'E34 yönetici bağı')
    # simgeler
    s = yama(s, "on:{click:()=>$('#yan').classList.toggle('acik')}},'☰')",
             "on:{click:()=>$('#yan').classList.toggle('acik')}},ikon(IK.menu))", 1, 'E34 menü simge')
    s = yama(s, "el('span',{class:'ok'},'▾')", "el('span',{class:'ok'},ikon(IK.asagi))", 1, 'E34 seçici simge')
    s = yama(s, "'select system ▾')", "'select system ',ikon(IK.asagi))", 1, 'E34 select system simge')
    s = yama(s, "on:{click:gonder}},'↑')", "on:{click:gonder}},ikon(IK.yukari))", 1, 'E34 gönder simge')
    # sayfa adı: başlık sabit kökle
    s = yama(s, "document.title='Recla · giriş'", "document.title=BASLIK", 1, 'E34 title giriş')
    s = yama(s, "document.title='';", "document.title=BASLIK;", 1, 'E34 title boş')
    s = yama(s, "document.title='Recla · '+baslik", "document.title=BASLIK+' · '+baslik", 1, 'E34 title ekran')
    return s


# ─────────────────────────── /app/mentor (Ö7 Mentor'un /app yüzü) ───────────────────────────
#   kaynak: Robotlar/site/cikti/20261002-mentor-prototip/site/app/index.html + site/ortak.css + site/ortak.js + site/veri/mentor.json
#   kabul:  Bilinc/orkestra/plan-anlik/20261002-MENTOR-PROTOTIP-DENETCI-HUKUM.md (Onarım 3 şef kabulü)
#   Ortak dosyalar sayfaya gömülür (/mentor sayfası başka işçinin; /ortak.* ve /veri/ yollarına bağ 0, fetch 0).
MENTOR = CIKTI / '20261002-mentor-prototip/site'
MENTOR_GRUP = SAYFALAR + [('/mentor', 'Mentor haritası')]


def mentor(s):
    css = (MENTOR / 'ortak.css').read_text(encoding='utf-8')
    js = (MENTOR / 'ortak.js').read_text(encoding='utf-8')
    veri = json.loads((MENTOR / 'veri/mentor.json').read_text(encoding='utf-8'))
    # ortak.css: gölge jetonu
    css = yama(css, ':root{\n  --zemin:#F9F9F7;', ':root{\n  --golge-rgb:18,17,16;\n  --zemin:#F9F9F7;', 1, 'M css golge jetonu')
    css = yama_re(css, r'rgba\(0,0,0,', 'rgba(var(--golge-rgb),', 2, 'M css rgba siyah')
    # ortak.js: veri gömülü sabitten (fetch 0) · tema anahtarı yok (şef ek kural 4)
    js = yama(js, '  async veri(ad) {\n    const y = await fetch("/veri/" + ad, { cache: "no-store" });\n'
                  '    if (!y.ok) throw new Error(ad + " " + y.status);\n    return y.json();\n  },',
              '  async veri(ad) {\n    if (!Object.prototype.hasOwnProperty.call(VERI, ad)) throw new Error(ad);\n'
              '    return JSON.parse(JSON.stringify(VERI[ad]));\n  },', 1, 'M veri gömülü')
    js = yama_re(js, r'  temaBaslat\(\) \{[\s\S]*?\n  \},\n', '', 1, 'M temaBaslat işlevi')
    js = yama(js, 'R.temaBaslat();', '', 1, 'M temaBaslat çağrısı')
    # yalnız sayfanın okuduğu alanlar gömülür (adimlar · sistemler); ölçüm saati ve iç kaynak yolları gömülmez
    # Onarım 1 (gizlilik · 8 harfli kaynak kimliği yayında 0): adımın ham kimlikleri gömülmez; kaynak izi CS çipiyle kalır
    adimlar = [{**a, 'iz': {**a['iz'], 'kimlik': []}} for a in veri['adimlar']]
    gomulu = {'mentor.json': {'adimlar': adimlar, 'sistemler': veri['sistemler']}}
    vj = json.dumps(gomulu, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    js = yama(js, '"use strict";\n', '"use strict";\nconst VERI = ' + vj + ';\n', 1, 'M VERI sabiti')

    s = yama(s, '<title>Recla · Mentor adımları</title>', '<title>Recla · Mentor</title>', 1, 'M title')
    yama(s, '<meta name="robots" content="noindex">', '<meta name="robots" content="noindex">', 1, 'M noindex var')
    s = yama_re(s, r'rgba\(0,0,0,', 'rgba(var(--golge-rgb),', 3, 'M rgba siyah')
    css_ek = ('a.yan-logo{text-decoration:none;color:var(--murekkep)}\n'
              '.yan .grup{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);margin:14px 12px 0}\n'
              '@media (min-width:1000px){.yan{overflow-y:auto}}\n'
              '.is-secici svg,.sistem-sec svg{flex:none}\n'
              # Onarım 1: durum yazısı uzadı ("yapım aşamasında, henüz çalışmıyor"); 1280'de 140 px düğüm kelimeyi ortadan kırıyordu
              + '@media (min-width:1000px){.beyin-dugum{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}}\n.dugum .durum{overflow-wrap:normal}\n')
    s = yama(s, '.beyin-dugum{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}\n</style>',
             '.beyin-dugum{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}\n' + css_ek + '</style>', 1, 'M css ek')
    s = yama(s, '<div class="yan-logo"><span id="robotLogo"></span>Recla</div>',
             '<a class="yan-logo" href="/"><span id="robotLogo"></span>Recla</a>', 1, 'M marka')
    s = yama(s, '<span aria-hidden="true">▾</span>', SVG_ASAGI, 2, 'M ▾ simge')
    s = yama_re(s, r'\n\s*<button class="tema" id="tema"[\s\S]*?</button>', '', 1, 'M tema düğmesi')
    s = yama(s, '    </nav>\n    <p class="not">Prototip · robota giden istek 0</p>',
             '    </nav>\n    <p class="grup">Recla /app</p>\n    <nav aria-label="Recla /app sayfaları">\n'
             + ''.join(f'      <a href="{h}">{t}</a>\n' for h, t in MENTOR_GRUP) +
             '    </nav>\n    <p class="not">Bu ekrandan robota giden istek: 0</p>', 1, 'M Recla /app grubu')
    # Onarım 1: kimlik gömülmediği için "Sekiz harfli kodlar" sözlük satırı düşer; bölüm adı "Bölüm N" olunca komut "Bölüm N içinde" okunur
    s = yama(s, '"<div><dt>Sekiz harfli kodlar</dt><dd>Adımın dayandığı kayıtlı kaynağın kimliği.</dd></div></dl>" +', '"</dl>" +', 1, 'M sözlük kimlik satırı')
    s = yama(s, '" bölümünde Mentor "', '" içinde Mentor "', 1, 'M komut bölüm sözü')
    # Recla Beyni şeridi: ölçüm saati yerine "örnek" etiketi (şef ek kural 6: sabit saat yok)
    s = yama(s, '<span>/robots ölçümü \' + R.e(v.robots_olcum.slice(11)) + "</span>',
             '<span>Durumlar /robots ölçümünden; canlı değil.</span>\' + "', 1, 'M beyin saati')
    s = yama(s, '\'</h1><p class="bos">Bu ekran tek prototipte duruyor; Mentor prototipi yalnız Strategic Marketing adımlarını, İşler ve Onay listesini gösterir.</p>\';',
             '\'</h1><p class="bos">Bu ekranın yeri Recla /app. Bu sayfa yalnız Strategic Marketing adımlarını, İşler ve Onay listesini gösterir.</p>'
             '<a class="dugme2" href="\' + { sistemler: "/app/moduller", robot: "/app#a-robotlar", aktif: "/app#a-aktifisler" }[yol] + \'">\' + '
             '{ sistemler: "Sistemler", robot: "Robot", aktif: "Aktif İşler" }[yol] + \' ekranını aç</a>\';', 1, 'M yer tutucu bağ')
    # ortak dosyalar en son gömülür (sayfa yamaları ortak metne değmesin)
    s = yama(s, '<link rel="stylesheet" href="/ortak.css">', '<style>\n' + css + '</style>', 1, 'M ortak.css göm')
    s = yama(s, '<script src="/ortak.js"></script>', '<script>\n' + js + '</script>', 1, 'M ortak.js göm')
    # E mentor-rk: /app'in Claude iPhone dili, gizlilik süzgecinden SONRA (süzgeç idempotent; bas() yine süzer)
    return mentor_claude(gizlilik.gizle(s))


# ─────────── E mentor-rk · /app/mentor'u /app'in Claude iPhone diline taşır (TEKD-IPHONE #25) ───────────
#   üst çubuk = app/index.html .nav (60 px · saturate(180%) blur(20px) · 44 px yuvarlak düğme · ortada 17 px + 15 px)
#   kart 22 px · dokunma ≥44 · PPB (--bekle açık #8A5A00 · çekmece #F3F3F0/#111111) · 375 tek sütun
#   çekmece = app/index.html .cekmece + .ekranlar.cekik (84 % · ana içerik 28 px köşeli kart olarak itilir · karartma yok)
CB_CSS = ('.cb{position:sticky;top:0;z-index:20;height:60px;padding:0 8px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;'
          'background:var(--bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);box-shadow:0 .5px 0 var(--cizgi);border-bottom:0}\n'
          '.cb-sol{justify-self:start;display:flex}.cb-sag{justify-self:end;display:flex;gap:4px}\n'
          '.cb-yuv{width:44px;height:44px;min-width:44px;padding:0;border-radius:50%;display:inline-grid;place-items:center;background:var(--kart);border:1px solid var(--cizgi);'
          'box-shadow:0 1px 3px rgba(var(--golge-rgb),.06),0 4px 14px rgba(var(--golge-rgb),.05);color:var(--murekkep);cursor:pointer;text-decoration:none;flex:none}\n'
          '.cb-yuv svg{width:22px;height:22px}\n'
          '.cb-orta{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;min-width:0;max-width:240px;line-height:1.25;text-align:center;'
          'border:0;background:transparent;padding:0 4px;color:var(--murekkep);cursor:pointer;font:inherit}\n'
          '.cb-ad{font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}\n'
          '.cb-alt{display:inline-flex;align-items:center;gap:4px;font-size:15px;font-weight:400;color:var(--soluk);white-space:nowrap;max-width:100%}\n'
          '.cb-alt span{overflow:hidden;text-overflow:ellipsis}\n'
          '@media (min-width:1000px){.cb #menuDugme{display:none !important}}\n')
CEKMECE_CSS = ('@media (max-width:999px){\n'
               '.yan,.yan.acik{display:flex;position:fixed;inset:0 auto 0 0;width:84vw;z-index:1;box-shadow:none;overflow-y:auto}\n'
               '.yan{opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s linear .45s}\n'
               '.yan.acik{opacity:1;visibility:visible;transition:opacity .3s}\n'
               '.govde{position:relative;z-index:2;background:var(--zemin);min-height:100vh;transition:transform .45s var(--yay),border-radius .45s var(--yay),box-shadow .45s}\n'
               'body.cekik{overflow:hidden}\n'
               'body.cekik .govde{transform:translateX(84vw);border-radius:28px;box-shadow:-12px 0 40px rgba(var(--golge-rgb),.18);height:100vh;overflow:hidden}\n'
               '.cekik-perde{position:absolute;inset:0;z-index:40;background:transparent}\n'
               '}\n.cekik-perde[hidden]{display:none}\n'
               '@media (prefers-reduced-motion:reduce){.govde,.yan{transition:none}}\n')
SVG_MENU_CB = ('<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">'
               '<path d="M4 7h14M4 11h10M4 15h12"/></svg>')
SVG_APP_CB = ('<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">'
              '<rect x="3.5" y="3.5" width="6" height="6" rx="2"/><rect x="12.5" y="3.5" width="6" height="6" rx="2"/>'
              '<rect x="3.5" y="12.5" width="6" height="6" rx="2"/><rect x="12.5" y="12.5" width="6" height="6" rx="2"/></svg>')


def mentor_claude(s):
    # palet jetonları (PPB) + çubuk/çekmece/yay jetonu
    s = yama(s, '  --bekle:#E8B45A;\n', '  --bekle:#8A5A00; --bar:rgba(249,249,247,.86); --cekmece:#F3F3F0; --yay:cubic-bezier(.32,.72,0,1);\n', 1, 'MC açık jetonlar')
    s = yama(s, '--vurgu:#E07A57; --vurgu-metin:#F0A188; --dugme:#E07A57; --dugme-yazi:#151515; --kotu:#F28B82; color-scheme:dark;',
             '--vurgu:#E07A57; --vurgu-metin:#F0A188; --dugme:#E07A57; --dugme-yazi:#151515; --kotu:#F28B82; --bekle:#E8B45A; --bar:rgba(21,21,21,.86); --cekmece:#111111; color-scheme:dark;', 2, 'MC koyu jetonlar')
    # kart 22 px · dokunma ≥44
    for eski, yeni, ad in [
            ('.kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:20px;', '.kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;', 'kart'),
            ('.cip{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 10px;border-radius:16px;', '.cip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:22px;', 'cip'),
            ('.dugum{display:flex;align-items:center;gap:10px;min-width:0;padding:8px 10px;border-radius:14px;', '.dugum{display:flex;align-items:center;gap:10px;min-width:0;padding:12px 14px;border-radius:22px;', 'dugum'),
            ('.hata-kutu{padding:14px;border-radius:14px;', '.hata-kutu{padding:14px;border-radius:22px;', 'hata-kutu'),
            ('.bolum-kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:20px;', '.bolum-kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;', 'bolum-kart'),
            ('.kutu{border-radius:14px;', '.kutu{border-radius:22px;', 'kutu'),
            ('dialog{border:0;border-radius:20px;', 'dialog{border:0;border-radius:22px;', 'dialog'),
            ('.uyari{display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:14px;', '.uyari{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border-radius:22px;', 'uyari'),
            # 375 tek sütun (durum ≤2 satır) · çekmece zemini PPB
            ('.beyin-dugum{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}',
             '.beyin-dugum{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}\n@media (max-width:599px){.beyin-dugum{grid-template-columns:minmax(0,1fr)}}', 'tek sütun'),
            ('.yan{display:none;background:var(--cip2);', '.yan{display:none;background:var(--cekmece);', 'çekmece zemini')]:
        s = yama(s, eski, yeni, 1, 'MC ' + ad)
    # şerit kalıntıları: sayfa içi deneme şeridi + ölü CSS'i · pencere uyarısı (köprü durumu düz söylenir)
    s = yama_re(s, r'\.prototip-serit\{[^}]*\}\n\.prototip-serit \.ornek\{[^}]*\}\n', '', 1, 'MC ölü şerit css')
    s = yama(s, '    <div class="prototip-serit" id="prototipSerit" role="note"><span class="ornek">prototip</span><span>Deneme ekranı: «Çalıştır» robota bir şey göndermez; İşler ve Onay\'a düşen kayıtlar örnektir.</span></div>\n', '', 1, 'MC deneme şeridi')
    s = yama(s, '<div class="uyari"><span class="ornek">örnek</span><span>Prototipte komut robota gitmez. Sonuç listeye örnek kayıt olarak düşer.</span></div>',
             '<div class="uyari"><span>Köprü bağlı değil: komut bugün robota gitmez. Sonuç listeye örnek kayıt olarak düşer.</span></div>', 1, 'MC pencere uyarısı')
    # üst çubuk + çekmece
    s = yama(s, '.dugum .durum{overflow-wrap:normal}\n</style>', '.dugum .durum{overflow-wrap:normal}\n' + CB_CSS + CEKMECE_CSS + '</style>', 1, 'MC çubuk css')
    i = s.index('    <header class="ust"><div class="ust-ic">'); j = s.index('</div></header>\n', i) + len('</div></header>\n')
    if 'menuDugme' not in s[i:j] or 'sistem-sec' not in s[i:j]:
        dur('MC çubuk: eski üst çubuk beklenen biçimde değil')
    s = s[:i] + ('    <header class="ust cb">\n'
                 '      <div class="cb-sol"><button class="cb-yuv" id="menuDugme" type="button" aria-label="Menüyü aç" aria-controls="yan" aria-expanded="false">' + SVG_MENU_CB + '</button></div>\n'
                 '      <button class="cb-orta" type="button" title="select system" aria-label="Mentor · select system: Strategic Marketing"><span class="cb-ad">Mentor</span><span class="cb-alt"><span>Strategic Marketing</span>' + SVG_ASAGI + '</span></button>\n'
                 '      <div class="cb-sag"><a class="cb-yuv" href="/app" aria-label="Recla /app\'e dön">' + SVG_APP_CB + '</a></div>\n'
                 '    </header>\n'
                 '    <div class="cekik-perde" id="cekikPerde" hidden></div>\n') + s[j:]
    s = yama(s, '  md.addEventListener("click", () => { const a = !yan.classList.contains("acik"); yan.classList.toggle("acik", a); md.setAttribute("aria-expanded", a); });\n'
                '  yan.addEventListener("click", ev => { if (ev.target.closest("a")) { yan.classList.remove("acik"); md.setAttribute("aria-expanded", "false"); } });\n',
             '  const perde = document.getElementById("cekikPerde");\n'
             '  const cek = a => { yan.classList.toggle("acik", a); document.body.classList.toggle("cekik", a); md.setAttribute("aria-expanded", a); perde.hidden = !a; };\n'
             '  md.addEventListener("click", () => cek(!yan.classList.contains("acik")));\n'
             '  yan.addEventListener("click", ev => { if (ev.target.closest("a")) cek(false); });\n'
             '  perde.addEventListener("click", () => cek(false));\n'
             '  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && yan.classList.contains("acik")) cek(false); });\n', 1, 'MC çekmece betiği')
    return s


def bas(kaynak, isle, hedef):
    if not kaynak.exists():
        dur(f'kaynak yok: {kaynak}')
    ham = kaynak.read_bytes()
    s = isle(ham.decode('utf-8'))
    # GİZLİLİK (şef [2480c3] 2 Eki 18:1x): yayına giden sayfada yorum 0 · iç yol · saat damgası · commit kısaltması 0 (tools/kur/gizlilik.py)
    s = gizlilik.gizle(s)
    iz = {k: v for k, v in gizlilik.tara(s).items() if v}
    if iz:
        dur(f'GİZLİLİK iz kaldı {hedef}: {iz}')
    olc = son_kapilar(hedef, s)
    yol = KOK / hedef
    yol.parent.mkdir(parents=True, exist_ok=True)
    yeni = s.encode('utf-8')
    eski = yol.read_bytes() if yol.exists() else None
    if eski != yeni:
        yol.write_bytes(yeni)
    if kaynak.read_bytes() != ham:
        dur(f'kaynak değişti: {kaynak}')
    print(f'{hedef}: {len(yeni)} bayt · {"değişmedi" if eski == yeni else "yazıldı"} · ' + ' · '.join(f'{k} {v}' for k, v in olc.items()))


if __name__ == '__main__':
    bas(E6, moduller, 'app/moduller/index.html')
    bas(E34, hesaplar, 'app/hesaplar/index.html')
    bas(MENTOR / 'app/index.html', mentor, 'app/mentor/index.html')
