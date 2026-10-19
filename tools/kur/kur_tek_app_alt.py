#!/usr/bin/env python3
"""Tek prototip /app alt sayfaları (2 Eki · e-app): kabul edilmiş iki prototipi gerçek alt sayfa olarak basar.

  /app/moduller  ← E6 beş modül (CRM · Randevu · Takvim · E-posta · Ödeme)
                   kaynak: Robotlar/site/cikti/20261002-app-moduller/site/index.html
                   kabul:  Bilinc/orkestra/plan-anlik/20261002-APP-MODULLER-DENETCI-HUKUM.md
  /app/hesaplar  ← E3+E4 kiracı/roller (giriş 4 hesap · işletme sahibi · yönetici)
                   kaynak: Robotlar/site/cikti/20261002-app-kiraci-roller/prototip/index.html
                   kabul:  Bilinc/orkestra/plan-anlik/20261002-ULTIMATE-PLAN-sef-e08cb329.md:44

Kaynak okunur, DEĞİŞTİRİLMEZ. Her yama SAYIM KAPILI: beklenen eşleşme sayısı tutmazsa sys.exit ile durur.
Tekrar koşturulabilir (aynı girdi → aynı bayt). Son kapılar: tablo dışı "müşteri" 0 (KA23) · "bakım" 0 · görünür "ders" 0 · iç unvan 0 ·
#000 / rgba(0,0,0 0 · http(s) 0 (svg xmlns hariç) · fetch 0 · emoji simge 0.

  python3 tools/kur/kur_tek_app_alt.py
"""
import json
import re
import sys
if __name__ == '__main__':   # KİKS §EQ: emekli, ağır içe aktarmalardan önce (Bilinç'siz kopyada da aynı çıkış)
    sys.exit("EMEKLİ · hedef sayfalar arşivde (tek /app, KİKS §EQ); yazma 0")
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import gizlilik
import kur_app_kabuk
import robot_mod
from kur_kampus import kampus_sil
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
            ('/app/ekip', 'Patron ve çalışan'),   # D1 (6 Eki, kur_app_d1); ad plan D1 başlığından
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
        # DKS §AV (13 Eki): patronun müşterisi "müşteri" (KA23 izinli); iş ortağına "müşteri" ve tablo dışı biçim yine DURUR
        'müşteri (KA23 tablo dışı)': len(__import__('musteri_metin').gorunur_kalan(re.sub(r'<[^>]+>', ' ', re.sub(r'<style[\s\S]*?</style>|<!--[\s\S]*?-->', '', s)), ad)[0]),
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
    # 6 Eki (tek /app çekmecesi): sayfanın eski yan menüsündeki "Recla /app" grubu /app çekmecesinin öğe kopyasıydı (Robot · İşler · Onay ·
    #   Aktif İşler · Yeni iş · select system); kabuk ≡ artık /app'in kendi çekmecesini açar → grup basılmaz (kullanıcı 6 Eki 14:2x "kopyasını değil")
    yeni_grup = ('    <span class="grup">Sayfalar</span>\n'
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
    return hm_katman(s, HM_MODULLER_CSS, HM_MODULLER, 'E6')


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
    # P14 (onarım 2): kaynak logo() sağa bakan ▶ çiziyordu → site üçgeni (aynı çokgen, viewBox 0 0 5 4; renk sayfanın --vurgu'su = PPB #C85A3A)
    s = yama(s, "s.setAttribute('viewBox','0 0 24 20');", "s.setAttribute('viewBox','0 0 5 4');", 1, 'P14 logo kutusu')
    s = yama(s, "s.innerHTML='<path d=\"M2 2 L22 10 L2 18 Z\" fill=\"var(--vurgu)\"/>';", "s.innerHTML='<polygon points=\"2,1 2,4 5,4\" fill=\"var(--vurgu)\"/>';", 1, 'P14 logo biçimi')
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
             "      el('div',{class:'gec'},el('a',{class:'dugme ikincil',href:'/app'},'Recla /app'),el('a',{class:'dugme ikincil',href:'/app/moduller'},'Sistemler'),el('a',{class:'dugme ikincil',href:'/app/ekip#davet'},'Çalışan davet et'))),\n"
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
    return hm_katman(s, HM_HESAPLAR_CSS, HM_HESAPLAR, 'E34')


# ─────────────────────────── e-hesap-modul katmanı (/app/moduller · /app/hesaplar) ───────────────────────────
# Fiş 20261002-2240 (E dalı e-hesap-modul) · onarım 1: sayfaya elle yapılan fark üreticiye taşındı (35e956df ile bayt eşit).
# Ölçüt: TEKD-IPHONE §3 + TEKD-BEYIN · Claude iPhone kabuğu (/app ile aynı üst çubuk: 44 px yuvarlak düğme, ortada 17px/600 başlık,
#   bulanık zemin; çekmece her genişlikte soldan, sayfa 22 px kart olarak sağa itilir; --cekmece #F3F3F0 / #111111) · kart 22 px ·
#   dokunma ≥44 · gövde 17px · prototip şeridi/sözcüğü 0 · Kaynak İzi okunur adla (ders haritası ai-automation) · sahte canlılık 0 ·
#   Recla Beyni robotu. Katman gizlilik süzgecinden geçmiş metne uygulanır (süzgeç bu çıktıda değişiklik yapmaz; bas() yine süzer).
#   Sınama: test/e-hesap-modul.test.mjs (eski üreticinin çıktısı kırmızı).
def hm_katman(s, css, yamalar, ad):
    s = gizlilik.gizle(s)
    s = yama_re(s, r'<style>[\s\S]*?</style>', lambda m: '<style>' + css + '</style>', 1, ad + ' hm stil')
    for eski, yeni, n in yamalar:
        s = yama(s, eski, yeni, n, ad + ' hm')
    return s


HM_MODULLER_CSS = '''
:root{
  color-scheme:light dark;
  --golge-rgb:18,17,16;
  --zemin:#F9F9F7; --kart:#FFFFFF; --cip:#EDEDEC; --cip2:#F0EFEC; --cizgi:#E6E6E6; --murekkep:#0B0B0B;
  --ik:#0B0B0B; --iky:#FFFFFF; --bar:rgba(249,249,247,.86); --cekmece:#F3F3F0;
  --kod:#0B0B0B; --kod-zemin:#EDEDEC;
  --soluk:#5B564F; --vurgu:#C85A3A; --vurgu-metin:#A03F24; --iyi:#1F7A3A; --kotu:#B3261E; --bekle:#8A5A00; --pil:#34C759;
  --golge-kart:0 1px 3px rgba(var(--golge-rgb),.06),0 4px 14px rgba(var(--golge-rgb),.05); --cw:min(300px,84vw);
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;
}
@media (prefers-color-scheme: dark){
  :root{
    --zemin:#151515; --kart:#20201F; --cip:#262626; --cip2:#323232; --cizgi:#363635; --murekkep:#F0EFEC;
    --ik:#F0EFEC; --iky:#111111; --bar:rgba(21,21,21,.86); --cekmece:#111111;
    --kod:#F0EFEC; --kod-zemin:#262626;
    --soluk:#A9A69C; --vurgu:#E07A57; --vurgu-metin:#F0A188; --iyi:#6FC48A; --kotu:#F28B82; --bekle:#E8B45A;
  }
}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--zemin);color:var(--murekkep);font-family:var(--sans);font-size:17px;line-height:1.45;-webkit-font-smoothing:antialiased;overflow-x:hidden}
button{font:inherit;color:inherit}
a{color:inherit}
:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}

.kabuk{min-height:100vh;overflow-x:clip}
.yan{position:fixed;top:0;bottom:0;left:0;width:var(--cw);z-index:30;background:var(--cekmece);padding:calc(16px + env(safe-area-inset-top)) 12px 16px;display:flex;flex-direction:column;gap:2px;overflow:auto;transform:translateX(-100%);visibility:hidden;transition:transform .28s ease,visibility .28s}
.kabuk.acik .yan{transform:none;visibility:visible}
.ana{min-width:0;min-height:100vh;background:var(--zemin);transition:transform .28s ease,border-radius .28s ease}
.kabuk.acik .ana{transform:translateX(var(--cw));border-radius:22px;overflow:hidden;height:100vh;box-shadow:0 0 0 .5px var(--cizgi),0 10px 40px rgba(var(--golge-rgb),.18)}
.marka{display:flex;align-items:center;gap:10px;padding:6px 10px 12px;font-family:ui-serif,"New York","Iowan Old Style",Georgia,serif;font-weight:500;font-size:22px}
.marka svg{width:28px;height:22px}
a.marka{text-decoration:none;color:inherit}
.secici{display:flex;justify-content:space-between;align-items:center;width:100%;background:var(--kart);border:1px solid var(--cizgi);border-radius:12px;padding:10px 12px;font-weight:600;font-size:17px;margin-bottom:8px;min-height:44px;cursor:default}
.yan a{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border-radius:12px;text-decoration:none;font-size:17px}
.yan a:hover{background:var(--cip2)}
.yan a[aria-current="page"]{background:var(--cip2);font-weight:600}
.yan .alt{padding-left:28px;font-size:16px}
.yan .grup{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk);padding:14px 12px 4px}
.yan .dip{margin-top:auto;padding:12px 12px 4px;font-size:13px;color:var(--soluk)}

.ust{position:sticky;top:0;z-index:10;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:8px;min-height:60px;background:var(--bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);box-shadow:0 .5px 0 var(--cizgi)}
.ust .sol{justify-self:start}.ust .sag{justify-self:end}
.ust h1{font-size:17px;line-height:1.25;font-weight:600;margin:0;text-align:center;display:flex;flex-direction:column;align-items:center;min-width:0;max-width:min(240px,56vw)}
.ust h1 span,.ust h1 small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ust h1 small{font-size:15px;font-weight:400;color:var(--soluk)}
.yuvarlak{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--kart);color:var(--murekkep);border:1px solid var(--cizgi);box-shadow:var(--golge-kart);cursor:pointer;padding:0;position:relative;flex:none}
.zil i{position:absolute;top:9px;right:9px;width:8px;height:8px;border-radius:50%;background:var(--vurgu)}

main{padding:20px 16px 64px;min-width:0}
@media (min-width:960px){main{padding:28px 32px 80px}}
.icerik{max-width:820px;margin:0 auto}

.modul-cip{display:flex;gap:8px;margin:0 -16px 18px;padding:0 16px;overflow-x:auto;scrollbar-width:none}
.modul-cip::-webkit-scrollbar{display:none}
.modul-cip a{display:inline-flex;align-items:center;flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);text-decoration:none;font-size:15px}
.modul-cip a[aria-current="page"]{background:var(--ik);color:var(--iky);border-color:var(--ik)}

h2{font-size:28px;line-height:1.15;letter-spacing:-.02em;margin:0 0 6px;text-wrap:balance}
h3{font-size:17px;margin:0 0 6px;letter-spacing:-.01em}
.alt-baslik{color:var(--soluk);margin:0 0 16px;max-width:62ch;font-size:15px}
.rozetler{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 18px}
.rozet{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;padding:3px 10px;border-radius:999px;background:var(--cip);border:1px solid var(--cizgi)}
.rozet.ornek{color:var(--bekle)}
.rozet.kapali{color:var(--soluk)}
.kaynak{display:inline-flex;align-items:center;font:500 12px/1.4 var(--mono);color:var(--kod);background:var(--kod-zemin);border-radius:8px;padding:3px 8px;overflow-wrap:anywhere}

.kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;padding:18px}
.izgara{display:grid;gap:12px}
@media (min-width:720px){.izgara.iki{grid-template-columns:repeat(2,minmax(0,1fr))}.izgara.uc{grid-template-columns:repeat(3,minmax(0,1fr))}}
.etiket{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk)}
.not{font-size:15px;color:var(--soluk);margin:8px 0 0}

.suzgec{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px;align-items:center}
.cip-d{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);cursor:pointer;font-size:15px}
.cip-d[aria-pressed="true"]{background:var(--ik);color:var(--iky);border-color:var(--ik)}
.ara{flex:1 1 180px;min-width:0;min-height:44px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);padding:0 14px;font:inherit;font-size:17px}

.liste{display:grid;gap:8px}
.satir{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;width:100%;min-height:56px;text-align:left;background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;padding:14px 18px;cursor:pointer;text-decoration:none}
.satir:hover{border-color:var(--soluk)}
.satir .ad{font-weight:600;min-width:0;overflow-wrap:anywhere}
.satir .ek{grid-column:1/-1;font-size:15px;color:var(--soluk);overflow-wrap:anywhere}
.durum{font-size:13px;font-weight:600;padding:2px 10px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
.d-bekliyor{color:var(--bekle)} .d-onaylandi{color:var(--iyi)} .d-iptal{color:var(--kotu)} .d-tamam{color:var(--soluk)}
.d-odendi{color:var(--iyi)} .d-odenmedi{color:var(--bekle)}

.dugme{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--cizgi);background:var(--cip2);cursor:pointer;font-weight:600;font-size:15px;text-decoration:none}
.dugme.koyu{background:var(--ik);color:var(--iky);border-color:var(--ik)}
.dugme[disabled]{cursor:not-allowed;color:var(--soluk)}
.dugmeler{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}

.hafta{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.gun{display:grid;gap:6px;align-content:start}
.gun-ad{font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk);text-align:center;padding:4px 0}
.saat{min-height:44px;border-radius:12px;border:1px dashed var(--cizgi);background:transparent;font-size:13px;cursor:pointer;padding:4px 2px}
.saat.dolu{border-style:solid;background:var(--cip);font-weight:600}
.saat.cakisma{border-color:var(--kotu);color:var(--kotu)}

.akis{display:grid;gap:8px;align-items:stretch}
@media (min-width:720px){.akis{grid-template-columns:1fr auto 1fr auto 1fr}}
.akis .ok{align-self:center;justify-self:center;color:var(--soluk);font-size:20px}
@media (max-width:719px){.akis .ok{transform:rotate(90deg)}}
.akis .kart{padding:16px}

.yol{display:grid;gap:10px}
@media (min-width:720px){.yol{grid-template-columns:repeat(3,minmax(0,1fr))}}
.yol .kart[aria-pressed="true"]{border-color:var(--vurgu)}
.yer{font-family:var(--mono);letter-spacing:.04em}

.perde{position:fixed;inset:0;background:rgba(var(--golge-rgb),.4);display:none;align-items:flex-end;justify-content:center;z-index:40;padding:0}
@media (min-width:720px){.perde{align-items:center;padding:24px}}
.perde.acik{display:flex}
.pencere{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px 22px 0 0;padding:20px;width:100%;max-width:520px;max-height:88vh;overflow:auto}
@media (min-width:720px){.pencere{border-radius:22px}}
.pencere dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:10px 0 0;font-size:15px}
.pencere dt{color:var(--soluk)} .pencere dd{margin:0;overflow-wrap:anywhere}
.bildirim{position:fixed;top:12px;right:12px;left:auto;max-width:min(360px,calc(100vw - 24px));background:var(--ik);color:var(--iky);padding:12px 14px;border-radius:16px;font-size:15px;z-index:50;display:none}
.bildirim.acik{display:block}
.gizli{display:none !important}
.geri{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:15px;color:var(--vurgu-metin);font-weight:600;text-decoration:none;margin-bottom:8px}
.dip-satir{margin-top:40px;font-size:13px;color:var(--soluk);border-top:1px solid var(--cizgi);padding-top:14px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
'''

HM_HESAPLAR_CSS = '''
:root{
  --golge-rgb:18,17,16;
  --zemin:#F9F9F7;--kart:#FFFFFF;--cip:#EDEDEC;--cip2:#F0EFEC;--murekkep:#0B0B0B;--soluk:#5B564F;--cizgi:#E6E6E6;
  --vurgu:#C85A3A;--vurgu-metin:#A03F24;--pil:#34C759;--iyi:#1F7A3A;--kotu:#B3261E;--bekle:#8A5A00;
  --cta:#0B0B0B;--cta-yazi:#FFFFFF;--bar:rgba(249,249,247,.86);--cekmece:#F3F3F0;color-scheme:light;
  --golge-kart:0 1px 3px rgba(var(--golge-rgb),.06),0 4px 14px rgba(var(--golge-rgb),.05);--cw:min(300px,84vw);
}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){
  --zemin:#151515;--kart:#20201F;--cip:#262626;--cip2:#323232;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;
  --vurgu:#E07A57;--vurgu-metin:#F0A188;--pil:#34C759;--iyi:#6FC48A;--kotu:#F28B82;--bekle:#E8B45A;
  --cta:#F0EFEC;--cta-yazi:#111111;--bar:rgba(21,21,21,.86);--cekmece:#111111;color-scheme:dark}}
:root[data-theme="dark"]{
  --zemin:#151515;--kart:#20201F;--cip:#262626;--cip2:#323232;--murekkep:#F0EFEC;--soluk:#A9A69C;--cizgi:#363635;
  --vurgu:#E07A57;--vurgu-metin:#F0A188;--pil:#34C759;--iyi:#6FC48A;--kotu:#F28B82;--bekle:#E8B45A;
  --cta:#F0EFEC;--cta-yazi:#111111;--bar:rgba(21,21,21,.86);--cekmece:#111111;color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;background:var(--zemin);color:var(--murekkep)}
body{font:17px/1.45 -apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",system-ui,sans-serif;-webkit-font-smoothing:antialiased;min-height:100vh;overflow-x:hidden}
button,input,select{font:inherit;color:inherit}
a{color:var(--vurgu-metin)}
:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}
.kabuk{min-height:100vh;overflow-x:clip}
.yan{position:fixed;top:0;bottom:0;left:0;width:var(--cw);z-index:30;background:var(--cekmece);padding:calc(14px + env(safe-area-inset-top)) 10px 14px;display:flex;flex-direction:column;gap:2px;overflow-y:auto;transform:translateX(-100%);visibility:hidden;transition:transform .28s ease,visibility .28s}
.kabuk.acik .yan{transform:none;visibility:visible}
.ana{min-width:0;display:flex;flex-direction:column;min-height:100vh;background:var(--zemin);transition:transform .28s ease,border-radius .28s ease}
.kabuk.acik .ana{transform:translateX(var(--cw));border-radius:22px;overflow:hidden;height:100vh;box-shadow:0 0 0 .5px var(--cizgi),0 10px 40px rgba(var(--golge-rgb),.18)}
.marka{display:flex;align-items:center;gap:8px;font-family:ui-serif,"New York","Iowan Old Style",Georgia,serif;font-weight:500;font-size:22px;padding:6px 10px 12px}
.yan a.oge,.yan button.oge{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border-radius:12px;border:0;background:none;text-decoration:none;color:var(--murekkep);font-size:17px;cursor:pointer;text-align:left;min-height:44px}
.yan a.oge:hover,.yan button.oge:hover{background:var(--cip2)}
.yan a.oge[aria-current="page"]{background:var(--cip2);font-weight:600}
.yan .baslik{font-size:13px;color:var(--soluk);padding:14px 12px 4px;letter-spacing:.02em}
.yan .bos{color:var(--soluk);font-size:13px;padding:2px 12px 6px}
.isaret{width:6px;height:6px;border-radius:50%;background:var(--vurgu);flex:none}
.secici{display:flex;justify-content:space-between;align-items:center;width:100%;padding:10px 12px;border-radius:12px;border:1px solid var(--cizgi);background:var(--kart);cursor:pointer;min-height:44px;font-weight:600}
.ust{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:8px;min-height:60px;background:var(--bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);box-shadow:0 .5px 0 var(--cizgi)}
.ust .sol{justify-self:start}.ust .sag{justify-self:end}
.ust h1{font-size:17px;line-height:1.25;font-weight:600;margin:0;text-align:center;display:flex;flex-direction:column;align-items:center;min-width:0;max-width:min(240px,56vw)}
.ust h1 span,.ust h1 small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ust h1 small{font-size:15px;font-weight:400;color:var(--soluk)}
.yuvarlak{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--kart);color:var(--murekkep);border:1px solid var(--cizgi);box-shadow:var(--golge-kart);cursor:pointer;padding:0;flex:none;text-decoration:none}
.icerik{padding:20px 16px 150px;max-width:820px;width:100%;margin:0 auto}
.buyuk{font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-.02em;margin:8px 0 6px}
.alt{color:var(--soluk);margin:0 0 18px;font-size:15px}
.kart{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;padding:16px 18px;margin:0 0 12px}
.liste{background:var(--kart);border:1px solid var(--cizgi);border-radius:22px;overflow:hidden;margin:0 0 14px}
.satir{display:flex;align-items:center;gap:12px;padding:13px 18px;border-top:1px solid var(--cizgi);text-decoration:none;color:inherit;min-height:56px;width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer}
.satir:first-child{border-top:0}
.satir:hover{background:var(--cip2)}
.satir .orta{flex:1;min-width:0}
.satir .ad{font-weight:600;font-size:17px}
.satir .ac{color:var(--soluk);font-size:15px;overflow-wrap:anywhere}
.ok{color:var(--soluk);flex:none}
.etiket{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:3px 10px;border-radius:999px;background:var(--cip);color:var(--murekkep);white-space:nowrap}
.etiket.iyi{color:var(--iyi)} .etiket.kotu{color:var(--kotu)} .etiket.bekle{color:var(--bekle)}
.nokta{width:8px;height:8px;border-radius:50%;border:1.5px solid currentColor;display:inline-block}
.dugme{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;padding:10px 18px;background:var(--cta);color:var(--cta-yazi);font-weight:600;cursor:pointer;min-height:44px;text-decoration:none}
.dugme.ikincil{background:var(--cip2);color:var(--murekkep)}
.dugme.tehlike{background:var(--cip2);color:var(--kotu)}
.dugme:disabled{opacity:.45;cursor:not-allowed}
.yazma{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--zemin) 30%)}
.yazma .kutu{max-width:820px;margin:0 auto;background:var(--kart);border:1px solid var(--cizgi);border-radius:28px;padding:12px 12px 12px 18px;box-shadow:var(--golge-kart)}
.yazma input{width:100%;border:0;background:none;outline:none;font-size:17px;padding:6px 0;min-height:44px}
.yazma .alt-sira{display:flex;align-items:center;gap:8px;margin-top:6px}
.yazma .bosluk{flex:1}
.gonder{width:44px;height:44px;border-radius:50%;border:0;background:var(--cta);color:var(--cta-yazi);cursor:pointer;display:grid;place-items:center}
.cip-dugme{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--cizgi);background:var(--cip2);border-radius:999px;padding:0 14px;font-size:15px;cursor:pointer;min-height:44px}
table.tablo{width:100%;border-collapse:collapse;font-size:15px}
.tablo th{text-align:left;font-weight:600;color:var(--soluk);font-size:13px;padding:10px 18px;border-bottom:1px solid var(--cizgi)}
.tablo td{padding:13px 18px;border-top:1px solid var(--cizgi);vertical-align:middle}
.tablo tr:first-child td{border-top:0}
.tablo tr.tik{cursor:pointer} .tablo tr.tik:hover td{background:var(--cip2)}
.not{font-size:15px;color:var(--soluk);margin:14px 0}
.geri{display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:600;color:var(--vurgu-metin);text-decoration:none}
.ayrac{height:1px;background:var(--cizgi);margin:16px 0}
.bildirimler{position:fixed;top:12px;right:12px;z-index:50;display:flex;flex-direction:column;gap:8px;max-width:min(360px,calc(100vw - 24px))}
.bildirim{background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;padding:12px 14px;font-size:15px;box-shadow:0 6px 24px rgba(var(--golge-rgb),.12)}
.perde{position:fixed;inset:0;background:rgba(var(--golge-rgb),.35);z-index:40;display:none;align-items:flex-end;justify-content:center}
.perde.acik{display:flex}
.pencere{background:var(--kart);width:min(480px,100%);border-radius:22px 22px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));max-height:85vh;overflow:auto}
.pencere h2{margin:0 0 6px;font-size:20px}
.pencere .dugmeler{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.secenek{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--cizgi);border-radius:14px;margin:6px 0;cursor:pointer;min-height:48px;width:100%;background:none;text-align:left}
.secenek[aria-pressed="true"]{border-color:var(--murekkep)}
.giris{min-height:100vh;display:flex;justify-content:center;align-items:center;padding:calc(32px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))}
.giris .kutu{width:min(400px,100%);display:flex;flex-direction:column;align-items:center;text-align:center}
.giris a.marka{flex-direction:column;gap:10px;padding:0 0 20px;font-size:22px}
.giris a.marka svg{width:56px;height:47px}
.giris .buyuk{font-size:30px;margin:0 0 8px;text-align:center}
.giris .alt{font-size:17px;margin:0 0 20px;max-width:340px}
.giris .alan{min-height:52px;margin:0 0 10px;font-size:17px;text-align:left}
.giris .alan,.giris .ayrac,.giris .liste{width:100%}
.giris .liste .satir{text-align:left}
.giris .gezinme{justify-content:center}
.alan{width:100%;padding:12px 14px;border:1px solid var(--cizgi);border-radius:14px;background:var(--kart);margin:6px 0;min-height:46px}
.robot{width:44px;height:44px;flex:none}
.bant{font-size:13px;color:var(--soluk);text-align:center;padding:8px 16px}
.bos-sayfa{min-height:60vh}
a.marka{color:var(--murekkep);text-decoration:none}
.gezinme{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0}
.gezinme a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);text-decoration:none;font-size:15px}
.gezinme a[aria-current="page"]{background:var(--cip2);font-weight:600}
.gec{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.gonder svg,.ok svg,.cip-dugme svg{vertical-align:middle}
@media (min-width:900px){.pencere{border-radius:22px;margin-bottom:12vh}.perde{align-items:center}}
@media (max-width:860px){.buyuk{font-size:26px}.gizle-dar{display:none}.tablo th,.tablo td{padding:12px 14px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
'''

HM_MODULLER = [
    ('<title>Recla · Sistemler (prototip)</title>',
     '<title>Recla · Sistemler</title>', 1),
    ('<script src="/prototip/serit.js" defer></script>\n',
     '', 1),
    ('<div class="proto-bant" role="note">Prototip · örnek kayıtlar. Canlıda bu adreste açılacak; burada hiçbir şey kaydedilmez, hiçbir yere gönderilmez.</div>\n',
     '', 1),
    ('<a class="marka" href="/"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>Recla</a>',
     '<a class="marka" href="/"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="var(--vurgu)"/></svg>Recla</a>', 1),
    ('title="İş seçici · prototipte tek iş"',
     'title="İş seçici · tek iş"', 1),
    ('<div class="dip">Prototip · veriler örnek · canlı bağlantı 0</div>',
     '<div class="dip">Veriler örnek · canlı bağlantı 0</div>', 1),
    ('  <div>\n    <header class="ust">\n      <div class="sol">\n        <button class="menu-dugme" id="menuDugme" aria-label="Menüyü aç" aria-controls="yan" aria-expanded="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>\n        <h1 id="ustBaslik">Sistemler</h1>\n      </div>\n      <button class="zil" id="zil" aria-label="Bildirimler"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><i></i></button>\n    </header>',
     '  <div class="ana" id="ana">\n    <header class="ust">\n      <div class="sol"><button class="menu-dugme yuvarlak" id="menuDugme" aria-label="Menüyü aç" aria-controls="yan" aria-expanded="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h11M4 17h7"/></svg></button></div>\n      <h1><span id="ustBaslik">Sistemler</span><small>CryptoHighway</small></h1>\n      <div class="sag"><button class="zil yuvarlak" id="zil" aria-label="Bildirimler"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><i id="zilNokta" hidden></i></button></div>\n    </header>', 1),
    ('<nav class="serit" aria-label="Modüller">',
     '<nav class="modul-cip" aria-label="Sistemler">', 1),
    ('Kişiler, randevular, takvim, e-postalar ve ödemeler. Bu sayfa bir deneme sürümüdür: tıklayabilirsin ama hiçbir şey kaydedilmez, hiçbir yere gönderilmez.',
     'Kişiler, randevular, takvim, e-postalar ve ödemeler. Veriler örnek: tıklayabilirsin, hiçbir şey kaydedilmez, hiçbir yere gönderilmez.', 1),
    ('<span class="durum d-tamam">5 kişi</span>',
     '<span class="durum d-tamam" id="genelKisi">kişi</span>', 1),
    ('<span class="durum d-tamam">3 şablon</span>',
     '<span class="durum d-tamam" id="genelSablon">şablon</span>', 1),
    ('<p class="not">Sıralama Kaynak İzi’ndeki gibi: önce kişiler ve randevular, ödeme sonra. Kod yazılmadan önce bu prototip senin onayını bekler.</p>',
     '<p class="not">Sıralama Kaynak İzi’ndeki gibi: önce kişiler ve randevular, ödeme sonra.</p>', 1),
    ('Bu prototipte gönderim kapalı.',
     'Bu sayfada gönderim kapalı.', 1),
    ('<h2>Bu ekran bu prototipte yok</h2>',
     '<h2>Bu ekran burada yok</h2>', 1),
    ('<p class="alt-baslik">Menü adları /app\'teki gibi duruyor; bu deneme yalnız beş modülü gösteriyor.</p>',
     '<p class="alt-baslik">Menü adları /app\'teki gibi duruyor; bu sayfa beş sistemi gösteriyor.</p>', 1),
    ('<p class="dip-satir">Recla · PCS Yazılım ürünü · deneme sürümü, veriler örnek. Küçük kodlar (K1, K2 …) bu ekranın Kaynak İzi’ni gösterir; kodun üstüne gelince kimliği görünür.</p>',
     '<p class="dip-satir">Recla · PCS Yazılım · bu ekrandaki veriler örnek. Kaynak İzi etiketleri bu ekranın neye dayandığını adıyla gösterir.</p>', 1),
    ("'Gerçek sürümde önce sorulur, sonra silinir. Bu prototipte silme kapalı.'",
     "'Silmeden önce sorulur. Bu sayfada silme kapalı.'", 1),
    ("'Küçük düzenlemeler bu pencerede yapılır. Prototipte kaydetme kapalı.'",
     "'Küçük düzenlemeler bu pencerede yapılır. Bu sayfada kaydetme kapalı.'", 1),
    ("'Bu saat boş. Gerçek sürümde buradan randevu ayrılır.'",
     "'Bu saat boş. Randevu buradan ayrılır.'", 1),
    ("kapali: 'Prototipte kapalı'",
     "kapali: 'Kapalı'", 1),
    ('<code class="k" title="Kaynak İzi">K1</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Booking CRM Introduction · Booking CRM Planning</span>', 1),
    ('<code class="k" title="Kaynak İzi">K2</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Admin - Clients</span>', 1),
    ('<code class="k" title="Kaynak İzi">K3</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Booking CRM Planning</span>', 1),
    ('<code class="k" title="Kaynak İzi">K4</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Admin - Clients · Booking CRM Planning</span>', 1),
    ('<code class="k" title="Kaynak İzi">K5</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Admin - Bookins</span>', 1),
    ('<code class="k" title="Kaynak İzi">K6</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Booking CRM Planning</span>', 1),
    ('<code class="k" title="Kaynak İzi">K7</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Admin - Review · User Dashboard</span>', 1),
    ('<code class="k" title="Kaynak İzi">K8</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · CAL Overview · An Introduction To Calendly</span>', 1),
    ('<code class="k" title="Kaynak İzi">K9</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · An Introduction To Webhook</span>', 1),
    ('<code class="k" title="Kaynak İzi">K10</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · MailerLite Setup · Workflow Options</span>', 1),
    ('<code class="k" title="Kaynak İzi">K11</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Booking CRM Planning</span>', 1),
    ('<code class="k" title="Kaynak İzi">K12</code>',
     '<span class="kaynak">Kaynak İzi · AI Automation · Stripe Plan · User Dashboard</span>', 1),
    ("  const bek = randevular.filter(r => r.durum === 'Bekliyor').length; $('#genelBekleyen').textContent = bek + ' bekliyor';",
     "  const bek = randevular.filter(r => r.durum === 'Bekliyor').length; $('#genelBekleyen').textContent = bek + ' bekliyor'; $('#zilNokta').hidden = bek === 0;", 1),
    ('crmCiz(); randevuCiz(); takvimCiz(); odemeCiz(); yonlen();',
     "$('#genelKisi').textContent = kisiler.length + ' kişi'; $('#genelSablon').textContent = sablonlar.length + ' şablon';\ncrmCiz(); randevuCiz(); takvimCiz(); odemeCiz(); yonlen();", 1),
    ("function menu(ac) { $('#yan').classList.toggle('acik', ac); $('#menuDugme').setAttribute('aria-expanded', ac); }\n$('#menuDugme').onclick = () => menu(!$('#yan').classList.contains('acik'));",
     "function menu(ac) { $('.kabuk').classList.toggle('acik', ac); $('#yan').classList.toggle('acik', ac); $('#menuDugme').setAttribute('aria-expanded', ac); }\n$('#menuDugme').onclick = e => { e.stopPropagation(); menu(!$('.kabuk').classList.contains('acik')); };\n$('#ana').addEventListener('click', e => { if ($('.kabuk').classList.contains('acik')) { e.preventDefault(); e.stopPropagation(); menu(false); } }, true);", 1),
]

HM_HESAPLAR = [
    ('<title>Recla · Hesaplar ve roller (prototip)</title>',
     '<title>Recla · Hesaplar ve roller</title>', 1),
    ('<script src="/prototip/serit.js" defer></script>\n',
     '', 1),
    ('content="/app çok kiracılı yapı ve iki rol (yönetici · işletme sahibi) için tıklanır prototip. Örnek kayıtlar; canlı veri okunmaz."',
     'content="Recla /app: işletmeler ve iki rol (yönetici · işletme sahibi). Örnek kayıtlar; canlı veri okunmaz."', 1),
    ('<div class="proto-bant" role="note">Prototip · örnek kayıtlar. Canlıda bu adreste açılacak; burada hiçbir şey kaydedilmez, hiçbir yere gönderilmez.</div>\n',
     '', 1),
    ("const BASLIK='Recla · Hesaplar ve roller (prototip)';",
     "const BASLIK='Recla · Hesaplar ve roller';", 1),
    ('menu:\'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>\'',
     'menu:\'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h11M4 17h7"/></svg>\',kisi:\'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8"/></svg>\'', 1),
    ('s.innerHTML=\'<rect x="4" y="7" width="24" height="19" rx="7" fill="var(--pil)"/><rect x="8" y="12" width="16" height="9" rx="4" fill="#fff"/><circle cx="13" cy="16.5" r="1.9" fill="#0B0B0B"/><circle cx="19" cy="16.5" r="1.9" fill="#0B0B0B"/><rect x="15" y="3" width="2" height="4" rx="1" fill="var(--pil)"/>\';return s}',
     's.innerHTML=\'<rect x="3" y="3" width="26" height="26" rx="9" fill="#FFFFFF" stroke="var(--cizgi)"/><rect x="6.5" y="11" width="8.5" height="5" rx="1.6" fill="var(--pil)"/><rect x="17" y="11" width="8.5" height="5" rx="1.6" fill="var(--pil)"/><rect x="12" y="20.5" width="8" height="1.8" rx=".9" fill="#0B0B0B"/>\';return s}', 1),
    ("el('p',{class:'alt'},'Bu bir prototip: giriş yapılmaz, parola istenmez. Aşağıdan bir hesap seç.')",
     "el('p',{class:'alt'},'Örnek hesaplar: giriş yapılmaz, parola istenmez. Aşağıdan bir hesap seç.')", 1),
    ("'aria-label':'E-posta (prototipte kapalı)'",
     "'aria-label':'E-posta (bu sayfada kapalı)'", 1),
    ("'aria-label':'Parola (prototipte kapalı)'",
     "'aria-label':'Parola (bu sayfada kapalı)'", 1),
    ("el('p',{class:'bant'},'Prototip · örnek kayıtlar · canlı veri okunmaz')",
     "el('p',{class:'bant'},'Örnek kayıtlar · canlı veri okunmaz')", 2),
    ("el('p',{class:'alt'},e.ad+' için yaz. Komut bu prototipte gönderilmez.')",
     "el('p',{class:'alt'},e.ad+' için yaz. Örnek kayıtlar; komut bu sayfadan gönderilmez.')", 1),
    ("    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'Canlıda'),\n      el('p',{class:'alt',style:'margin:4px 0 0'},'İşletme sahibi Recla /app’e girer; sistemleri (CRM, randevu, takvim, e-posta, ödeme) ayrı sayfada görür.'),",
     "    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'Sistemler'),\n      el('p',{class:'alt',style:'margin:4px 0 0'},'CRM, randevu, takvim, e-posta ve ödeme ayrı sayfada.'),", 1),
    ("bildir('Prototip: komut gönderilmedi.')",
     "bildir('Komut gönderilmedi (örnek sayfa).')", 1),
    ("bildir('select system: prototipte seçim yapılmaz.')",
     "bildir('select system: bu sayfada seçim yapılmaz.')", 1),
    ("'İş geçmişi Kaynak İzi’nden okunur (#118). Prototipte örnek.'",
     "'İş geçmişi Kaynak İzi’nden okunur. Burada örnek kayıt.'", 1),
    ("bildir(d==='onaylandi'?'Onaylandı (prototip, gönderim yok).':'Reddedildi.')",
     "bildir(d==='onaylandi'?'Onaylandı (örnek, gönderim yok).':'Reddedildi.')", 1),
    ("'Karar geçmişi (decided_by · decided_at) burada okunur. Prototipte: '",
     "'Karar geçmişi (kim, ne zaman) burada okunur. Bu örnekte: '", 1),
    ("function dokunulmaz(ad){return [el('div',{class:'buyuk'},ad),el('p',{class:'alt'},'Bu ekran prototipte var; 1. aşamada dokunulmaz.')]}",
     "const APP_YOL={Sistemler:'/app/moduller',Robot:'/app#a-robotlar','İşler':'/app#a-isler','Yeni iş':'/app#a-konusma'};\nfunction dokunulmaz(ad){return [el('div',{class:'buyuk'},ad),el('p',{class:'alt'},'Bu ekran Recla /app içinde açılır.'),el('a',{class:'dugme',href:APP_YOL[ad]||'/app'},ad+' ekranına git')]}", 1),
    ("el('p',{class:'alt'},'Yalnız yönetici. Robotlara giden köprü 2. aşamada; bu kabuk komut göndermez.')",
     "el('p',{class:'alt'},'Yalnız yönetici. Komut bu sayfadan gönderilmez.')", 1),
    ("el('p',{class:'not',style:'margin:4px 0 0'},'Kaynak İzi okuyucusu burada. Prototipte kayıt okunmaz.')",
     "el('p',{class:'not',style:'margin:4px 0 0'},'Kaynak İzi okuyucusu burada. Bu sayfada kayıt okunmaz.')", 1),
    ("    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'Canlıda'),\n      el('p',{class:'alt',style:'margin:4px 0 0'},'Bu kabuk canlıda kendi adresinde açılır.'),",
     "    el('div',{class:'kart'},el('div',{style:'font-weight:600'},'The Run Keyboard'),\n      el('p',{class:'alt',style:'margin:4px 0 0'},'Kendi sayfasında açılır.'),", 1),
    ("'Üye yok · bir işletmeye birden çok kişi 3. aşamada eklenir'",
     "'Üye yok'", 1),
    ("bildir('Ödeme durumu güncellendi (prototip).')",
     "bildir('Ödeme durumu güncellendi (örnek).')", 1),
    ("el('p',{class:'alt'},'Sayılar bu prototipin örnek kayıtlarından sayılır.')",
     "el('p',{class:'alt'},'Sayılar bu sayfadaki örnek kayıtlardan sayılır.')", 1),
    ("el('p',{class:'alt'},'Türler tabloda durur, kodda sabit liste değil. Yeni tür kod değişikliği istemez.')",
     "el('p',{class:'alt'},'Rol, ödeme ve hesap durumu türleri.')", 1),
    ("el('a',{href:'#/app/aktif',class:'not',style:'display:inline-block;text-decoration:none'},'‹ Aktif İşler')",
     "el('a',{href:'#/app/aktif',class:'geri'},'‹ Aktif İşler')", 1),
    ("el('a',{href:'#/app/onay',class:'not',style:'display:inline-block;text-decoration:none'},'‹ Onay')",
     "el('a',{href:'#/app/onay',class:'geri'},'‹ Onay')", 1),
    ("el('a',{href:'#/app/yonetici/isletmeler',class:'not',style:'display:inline-block;text-decoration:none'},'‹ İşletmeler')",
     "el('a',{href:'#/app/yonetici/isletmeler',class:'geri'},'‹ İşletmeler')", 1),
    ("kok.replaceChildren(el('div',{class:'bos-sayfa'}),el('p',{class:'bant'},el('a',{href:'#/app/hesap'},'‹')));",
     "kok.replaceChildren(el('div',{class:'bos-sayfa'}),el('p',{class:'bant'},el('a',{href:'#/app/hesap',class:'geri','aria-label':'Hesaba dön'},'‹ Hesap')));", 1),
    ("  const ust=el('header',{class:'ust'},\n    el('button',{class:'menu-dugme','aria-label':'Menüyü aç',on:{click:()=>$('#yan').classList.toggle('acik')}},ikon(IK.menu)),\n    el('h1',{},baslik),\n    el('button',{class:'rol-hap',on:{click:()=>{OTURUM=null;git('#/giris')}},title:'Başka hesapla gir'},(k.rol==='yonetici'?'Yönetici':'İşletme sahibi')+' · '+k.ad));\n  const icerik=el('main',{class:'icerik'},...govde.filter(Boolean),el('p',{class:'bant'},'Örnek kayıtlar · canlı veri okunmaz'));\n  kok.replaceChildren(el('div',{class:'kabuk'},yanMenu(yol),el('div',{class:'ana'},ust,icerik)));",
     "  const ust=el('header',{class:'ust'},\n    el('div',{class:'sol'},el('button',{class:'menu-dugme yuvarlak','aria-label':'Menüyü aç','aria-controls':'yan','aria-expanded':'false',on:{click:e=>{e.stopPropagation();menu()}}},ikon(IK.menu))),\n    el('h1',{},el('span',{},baslik),el('small',{},(k.rol==='yonetici'?'Yönetici':'İşletme sahibi')+' · '+k.ad)),\n    el('div',{class:'sag'},el('button',{class:'yuvarlak','aria-label':'Başka hesapla gir',title:'Başka hesapla gir',on:{click:()=>{OTURUM=null;git('#/giris')}}},ikon(IK.kisi))));\n  const icerik=el('main',{class:'icerik'},...govde.filter(Boolean),el('p',{class:'bant'},'Örnek kayıtlar · canlı veri okunmaz'));\n  const ana=el('div',{class:'ana'},ust,icerik);\n  ana.addEventListener('click',e=>{if($('.kabuk.acik')){e.preventDefault();e.stopPropagation();menu(false)}},true);\n  kok.replaceChildren(el('div',{class:'kabuk'},yanMenu(yol),ana));", 1),
    ("el('a',{class:'marka',href:'/',style:'padding:0 0 18px'},logo(),'Recla'),\n    el('div',{class:'buyuk'},'Giriş'),",
     "el('a',{class:'marka',href:'/'},logo(),el('span',{},'Recla')),\n    el('h1',{class:'buyuk'},'Giriş'),", 1),
    ("function pencereKapa(){$('#perde').classList.remove('acik')}",
     "function pencereKapa(){$('#perde').classList.remove('acik')}\nfunction menu(ac){const k=$('.kabuk');if(!k)return;ac=ac==null?!k.classList.contains('acik'):ac;k.classList.toggle('acik',ac);const d=$('.menu-dugme');d&&d.setAttribute('aria-expanded',String(ac))}", 1),
    ("document.addEventListener('keydown',e=>{if(e.key==='Escape')pencereKapa()});",
     "document.addEventListener('keydown',e=>{if(e.key==='Escape'){pencereKapa();menu(false)}});", 1),
]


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

    # D12 · logo her yerde (kullanıcı 3 Eki: "nft gibi dusun Recla bir ve tek tane her zaman her yerde ayni sey"; 16:5x "onayli logo recla beyni
    #   icinde farkli kalmis, duzelt recla beynini de, baska nerede duzeltebiliriz"): elle çizilmiş robot (kafa rect + iki göz circle) → onaylı logo
    #   dosyasının kendisi (/prototip/recla-logo-ana.svg = Bilinc/recla/marka/logo-ana/recla-logo-ana.svg bayt eşi). Durgun robot .5 saydam.
    js = yama_re(js, r'  robot\(boy, durdu, pil\) \{[\s\S]*?"</svg>";\n  \},\n',
                 '  robot(boy, durdu, pil) {\n'
                 '    const g = durdu ? " robot-dur" : "";\n'
                 '    return \'<img class="robot-logo\' + g + \'" data-rc-robot src="\' + ' + robot_mod.SRC_JS + ' + \'" width="\' + boy + \'" height="\' + boy + \'" alt="" aria-hidden="true" decoding="async">\';\n'
                 '  },\n', 1, 'M robot = onaylı logo')
    css = yama_re(css, r'\.robot-bas\{[^}]*\}\n\.robot-goz\{[^}]*\}\n\.robot-dur \.robot-goz\{[^}]*\}',
                  '.robot-logo{display:inline-block;vertical-align:middle;flex:none}\n.robot-dur{opacity:.5}', 1, 'M robot css = logo')

    s = yama(s, '<title>Recla · Mentor adımları</title>', '<title>Recla · Mentor</title>', 1, 'M title')
    # LM eki 2 (şef 8ec51732, 5 Eki): robot zemine göre mod — tek kaynak tools/kur/robot_mod.py (açık zeminde aynı formatın açık hâli)
    s = yama(s, '</head>', robot_mod.ETIKET + '</head>', 1, 'M robot mod betiği')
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
    import alici_geri   # DKS §AV (13 Eki): kaynak prototipteki "alıcı" (patronun müşterisi) son katmanda "müşteri"
    return alici_geri.cevir(kampus_sil(mentor_claude(gizlilik.gizle(s))))[0]   # B63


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


def _kabuklu(isle, hedef):
    """P15 (onarım 2): tek /app kabuğu (üst çubuk + çekmece /app ile aynı) sayfa işlevinin içinde: katman üreticinin içinde (şef kuralı);
    yeniden basım testleri işlevi doğrudan çağırır (test/e-mentor-rk mentorBas)."""
    def f(s):
        return kur_app_kabuk.bas(hedef, isle(s))
    f.__name__, f.__doc__ = isle.__name__, isle.__doc__
    return f


moduller = _kabuklu(moduller, 'app/moduller/index.html')
hesaplar = _kabuklu(hesaplar, 'app/hesaplar/index.html')
def _yan_sok(isle):
    """TUR 3 · D2 (şef 6 Eki, denetçi 20261006-DENETCI-TEK-NAV-SONUC.md madde 3): /app/mentor'un kabukla gizlenen eski yan menüsü (aside#yan
    "Uygulama menüsü": Sistemler · Robot · İşler · Onay · Aktif İşler · Yeni iş) /app çekmecesinin ikinci kopyasıydı → basılmaz. Ona bağlı üç betik
    (robot logosu · sayaçlar · eski çekmece aç/kapa) yoksa sessizce atlar; görünür değişiklik 0 (öğe zaten display:none)."""
    def f(s):
        s = isle(s)
        b = '<aside class="yan" id="yan" aria-label="Uygulama menüsü">'
        if s.count(b) != 1:
            dur(f'D2 yan menü {s.count(b)}≠1')
        i = s.index(b); j = s.index('</aside>', i) + len('</aside>')
        s = s[:i] + s[j:]
        s = yama(s, 'document.getElementById("robotLogo").innerHTML = R.robot(30, false, true);',
                 'const rl = document.getElementById("robotLogo"); if (rl) rl.innerHTML = R.robot(30, false, true);', 1, 'D2 robot logosu')
        s = yama(s, 'function sayac() { document.getElementById("sIsler").textContent = kayit.isler.length; document.getElementById("sOnay").textContent = kayit.onay.length; }',
                 'function sayac() { const a = document.getElementById("sIsler"), b = document.getElementById("sOnay"); if (a) a.textContent = kayit.isler.length; if (b) b.textContent = kayit.onay.length; }', 1, 'D2 sayaç')
        s = yama(s, '  const cek = a => { yan.classList.toggle("acik", a);', '  const cek = a => { if (!yan) return; yan.classList.toggle("acik", a);', 1, 'D2 çekmece')
        s = yama(s, '  md.addEventListener("click", () => cek(!yan.classList.contains("acik")));\n  yan.addEventListener("click", ev => { if (ev.target.closest("a")) cek(false); });\n'
                    '  perde.addEventListener("click", () => cek(false));\n  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && yan.classList.contains("acik")) cek(false); });\n',
                 '  if (yan) { md.addEventListener("click", () => cek(!yan.classList.contains("acik")));\n  yan.addEventListener("click", ev => { if (ev.target.closest("a")) cek(false); });\n'
                    '  perde.addEventListener("click", () => cek(false));\n  document.addEventListener("keydown", ev => { if (ev.key === "Escape" && yan.classList.contains("acik")) cek(false); }); }\n', 1, 'D2 dinleyiciler')
        return s
    f.__name__, f.__doc__ = isle.__name__, isle.__doc__
    return f


mentor = _kabuklu(_yan_sok(mentor), 'app/mentor/index.html')


def bas(kaynak, isle, hedef):
    if not kaynak.exists():
        dur(f'kaynak yok: {kaynak}')
    ham = kaynak.read_bytes()
    s = isle(ham.decode('utf-8'))
    # GİZLİLİK (şef [2480c3] 2 Eki 18:1x): yayına giden sayfada yorum 0 · iç yol · saat damgası · commit kısaltması 0 (tools/kur/gizlilik.py)
    s = kampus_sil(gizlilik.gizle(s))   # B63: görünür kampüs adı 0 (tools/kur/kur_kampus.py)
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
    # KİKS §EQ (19 Eki 2026): tek /app; bu üreticinin hedefleri (eski /app kardeş sayfaları) arşivde ve 308 ile /app'e yönlenir → yazma 0
    sys.exit("EMEKLİ · hedef sayfalar arşivde (tek /app, KİKS §EQ); yazma 0")
    bas(E6, moduller, 'app/moduller/index.html')
    bas(E34, hesaplar, 'app/hesaplar/index.html')
    bas(MENTOR / 'app/index.html', mentor, 'app/mentor/index.html')
