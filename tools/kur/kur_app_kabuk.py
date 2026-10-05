#!/usr/bin/env python3
"""Tek /app kabuğu (P15 · tek prototip onarım 2) · 5 Eki 2026.

Kusur P15: /app ailesinde beş ayrı kabuk vardı (/app üst çubuk + açılır çekmece · /app/mentor ve /app/runkeyboard 1000 px üstünde kalıcı
sol menü · /app/moduller kendi çubuğu · /app/hesaplar çubuksuz); menüdeki aynı bağ her sayfada başka düzene götürüyordu
(fKqscbp8 video2:93-96 "baton handoff"). Kullanıcı S3 "claude iphone gibi görsel feedbackli ve düzenli" · S6 "her yerde her yeri gezebilmeliyim".

Bu katman dört alt sayfaya /app'in kendi kabuğunu basar:
  · üst çubuk = /app .app-ust ölçüleri (640×700 üstünde 72 px · 48 px yuvarlak düğme · 1160 px sütun; altında 60 px · 44 px)
  · çekmece = /app çekmecesinin öğeleri aynı sırada (kaynak: kur_tek_app.e_menu() + E_MODUL; SPA düğmeleri /app#a-… işaretlerine bağ)
    768 px üstünde çubuğun altından 300 px panel (P4), altında %84 genişlik
  · sayfanın kendi çubuğu ve yan menüsü DOM'da kalır ama gizlenir ([data-ak-eski]); canlı orta başlık (köprü durumu, ustBaslik) ve sağ
    düğme (zil, /app'e dön, teşhis) çalışma anında yeni çubuğa TAŞINIR (dinleyiciler korunur). Yeni metin 0: başlıklar sayfanın kendisinden.
SPA'nın canlı satırları (Sabah özeti gibi sohbetler) statik kabukta yok; sayaçlar (Sistemler 4 · İşler 0) veri olmadan basılmaz.

  python3 tools/kur/kur_app_kabuk.py           # basar (tekrar koşturulabilir, bayt eşit)
  python3 tools/kur/kur_app_kabuk.py --sina    # yazmadan: basılmamış/eski sayfa varsa çıkış 1
"""
import html, json, re, sys
from pathlib import Path

K = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))

# sayfa → (taşınacak orta seçici, taşınacak sağ seçici) · eski çubuk = sayfanın tek header.ust'u, eski yan menü = #yan (dokunulmaz, CSS ile gizli)
SAYFA = {
    'app/mentor/index.html': ('.cb-orta', '.cb-sag > *'),
    'app/runkeyboard/index.html': ('.cb-orta', '.cb-sag > *'),
    'app/moduller/index.html': ('h1', '.sag > *'),
    'app/hesaplar/index.html': (None, None),
    'app/ekip/index.html': (None, None),   # D1 patron · çalışan (kur_app_d1); başlık Hesaplar ve roller ailesi
}
HESAPLAR_BASLIK = 'Hesaplar ve roller'   # sayfanın kendi gezinme çipindeki ad (app/hesaplar "Hesaplar ve roller"), yeni metin değil

IK = {   # /app çekmecesindeki simgeler (app/index.html Ik bileşeni çıktısı, 5 Eki DOM'dan birebir)
    'ara': '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m20 20-4.6-4.6"/>',
    'asagi': '<path d="m9 5 7 7-7 7"/>',
    'sistem': '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="3.5"/>',
    'robot': '<rect x="4" y="7" width="16" height="12.5" rx="3.5"/><path d="M12 7V4M9 12.2v1.6M15 12.2v1.6M9.5 16.5h5"/><circle cx="12" cy="3.5" r=".8"/>',
    'isler': '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
    'onay': '<path d="M3.5 13.5 6.2 5.2c.2-.5.6-.7 1.1-.7h9.4c.5 0 .9.2 1.1.7l2.7 8.3v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/><path d="M3.5 13.5h4.8l1.4 2.4h4.6l1.4-2.4h4.8"/><path d="m9.3 9.4 1.9 1.9 3.6-3.6"/>',
    'hiz': '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    'site': '<circle cx="12" cy="12" r="8.6"/><path d="M3.6 12h16.8M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6s1.2-6.2 3.6-8.6z"/>',
    'arti': '<path d="M12 5v14M5 12h14"/>',
}
MENU_SVG = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>'   # /app .app-ust ≡


def ik(ad, cls='ak-i'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{IK[ad]}</svg>'


def cekmece(yol):
    import kur_tek_app as kta
    modul = json.loads(re.search(r'const E_MODUL = (\[.*?\]);', kta.E_BILESEN).group(1))
    cur = lambda h: ' aria-current="page"' if h.split('#')[0] == yol and '#' not in h else ''
    e = html.escape
    s = ['<aside class="ak-cek" id="ak-cek" aria-label="Menü" aria-hidden="true">',
         '<div class="ak-cm-ust"><a class="ak-marka" href="/" aria-label="Recla · recla.app ana sayfa"><svg viewBox="0 0 5 4" aria-hidden="true">'
         '<polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>Recla</a><a class="ak-yuvarlak" href="/app#a-ara" aria-label="Ara">' + ik('ara') + '</a></div>',
         '<div class="ak-cm-is"><a class="ak-is" href="/app" aria-label="İş seçici: CryptoHighway"><span class="ak-karo" aria-hidden="true">C</span>'
         '<span class="ak-ad"><b>CryptoHighway' + ik('asagi', 'ak-i ak-asagi') + '</b><small>Oyun + Satoshi\'s Keyboard</small></span></a></div>',
         '<nav aria-label="Recla /app">',
         f'<a class="ak-cm" href="/app/moduller"{cur("/app/moduller")}>' + ik('sistem') + 'Sistemler</a>',
         '<div class="ak-cm-alt" aria-label="Sistemler · beş modül">' + ''.join(f'<a class="ak-mod" href="/app/moduller#/{y}">{e(a)}</a>' for a, y in modul) + '</div>',
         '<a class="ak-cm" href="/app#a-robotlar">' + ik('robot') + 'Robot</a>',
         '<a class="ak-cm" href="/app#a-isler">' + ik('isler') + 'İşler</a>',
         '<a class="ak-cm" href="/app#a-onay">' + ik('onay') + 'Onay</a>',
         '<a class="ak-bas" href="/app#a-aktifisler"><span>Aktif İşler</span><span>Tümü</span></a>',
         f'<a class="ak-cm" href="/app/runkeyboard"{cur("/app/runkeyboard")}>' + ik('hiz') + 'The Run Keyboard</a>',
         '<a class="ak-cm" href="/beyin">' + ik('site') + 'Recla Beyni</a>']
    s += [f'<a class="ak-cm ak-gecmis" href="{e(y)}">' + ik('site') + f'<span>{e(a)}</span></a>' for a, y in kta.e_menu()]
    s += ['</nav>',
          f'<div class="ak-cek-alt"><a class="ak-avatar" href="/app/hesaplar" aria-label="{HESAPLAR_BASLIK}"{cur("/app/hesaplar")}>Y</a><span></span>'
          '<a class="ak-yeni" href="/app">' + ik('arti') + 'Yeni iş</a></div>',
          '</aside><div class="ak-perde" id="ak-perde" hidden></div>']
    return ''.join(s)


CSS = '''<style id="app-kabuk-css">
html{--ak-bar:rgba(249,249,247,.86);--ak-ayrac:#E6E6E6;--ak-kart:#FFFFFF;--ak-etiket:#0B0B0B;--ak-etiket2:#5B564F;--ak-vurgu:#C85A3A;--ak-cek:#F3F3F0;--ak-h:60px}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]){--ak-bar:rgba(21,21,21,.86);--ak-ayrac:#363635;--ak-kart:#20201F;--ak-etiket:#F0EFEC;--ak-etiket2:#A9A69C;--ak-vurgu:#E07A57;--ak-cek:#111111}}
html[data-theme="dark"]{--ak-bar:rgba(21,21,21,.86);--ak-ayrac:#363635;--ak-kart:#20201F;--ak-etiket:#F0EFEC;--ak-etiket2:#A9A69C;--ak-vurgu:#E07A57;--ak-cek:#111111}
header.ust,#yan{display:none!important}
.kabuk{grid-template-columns:minmax(0,1fr)!important}
.ak-ust{position:sticky;top:0;z-index:40;background:var(--ak-bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);border-bottom:1px solid var(--ak-ayrac);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
.ak-ic{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;column-gap:8px;box-sizing:border-box;min-height:60px;padding:8px}
.ak-yuv{box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ak-kart);border:1px solid var(--ak-ayrac);box-shadow:0 1px 3px rgba(18,17,16,.06),0 4px 14px rgba(18,17,16,.05);color:var(--ak-etiket);cursor:pointer;text-decoration:none}
.ak-yuv svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ak-yuv:active{opacity:.62;transform:scale(.97)}
.ak-orta{justify-self:center;min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;text-decoration:none;color:var(--ak-etiket)}
.ak-orta>button,.ak-orta>h1{all:unset;display:flex;flex-direction:column;align-items:center;min-width:0;max-width:100%;cursor:pointer;color:var(--ak-etiket)}
.ak-orta b,.ak-orta .cb-ad,.ak-orta #ustBaslik{display:inline-flex;align-items:center;gap:6px;font-size:17px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ak-orta b::before,.ak-orta .cb-ad::before,.ak-orta #ustBaslik::before{content:"";width:15px;height:12px;flex:none;background:var(--ak-vurgu);clip-path:polygon(40% 25%,40% 100%,100% 100%)}
.ak-orta small,.ak-orta .cb-alt{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:400;line-height:1.3;color:var(--ak-etiket2);white-space:nowrap;max-width:100%}
.ak-sag{justify-self:end;display:flex;align-items:center;gap:8px}
.ak-sag .cb-yuv,.ak-sag .yuvarlak{box-sizing:border-box;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ak-kart);border:1px solid var(--ak-ayrac);color:var(--ak-etiket)}
@media (min-width:640px) and (min-height:700px){
  .ak-ic{grid-template-columns:48px minmax(0,1fr) 48px;column-gap:12px;min-height:72px;padding:12px 0;width:min(1160px,calc(100vw - 32px));margin:0 auto}
  .ak-yuv,.ak-sag .cb-yuv,.ak-sag .yuvarlak{width:48px;height:48px}
  html{--ak-h:72px}
}
.ak-cek{position:fixed;top:0;bottom:0;left:0;width:84vw;z-index:1000;box-sizing:border-box;background:var(--ak-cek);color:var(--ak-etiket);padding:6px 0 8px;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;font-size:17px;box-shadow:12px 0 40px rgba(18,17,16,.18);opacity:0;visibility:hidden;transform:translateX(-8px);transition:opacity .2s,transform .2s,visibility 0s linear .2s}
.ak-cek.acik{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .2s}
@media (min-width:768px){.ak-cek{top:var(--ak-h);width:300px}}
.ak-perde{position:fixed;inset:0;z-index:999;background:rgba(18,17,16,.18)}
@media (min-width:768px){.ak-perde{top:var(--ak-h);background:transparent}}
.ak-cek a{color:inherit;text-decoration:none}
.ak-cm-ust{display:flex;align-items:center;justify-content:space-between;padding:2px 12px 4px 18px}
.ak-marka{display:flex;align-items:center;gap:6px;min-height:44px;font-size:22px;font-weight:500}
.ak-marka svg{width:30px;height:24px}
.ak-yuvarlak{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ak-kart);box-shadow:0 2px 10px rgba(18,17,16,.08)}
.ak-i{width:24px;height:24px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ak-yuvarlak .ak-i{width:19px;height:19px}
.ak-cm-is{padding:0 12px 8px}
.ak-is{display:flex;align-items:center;gap:12px;padding:4px 8px;border-radius:14px}
.ak-karo{width:40px;height:40px;flex:none;border-radius:11px;background:#A03F24;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:18px;font-weight:700}
.ak-ad{display:flex;flex-direction:column;min-width:0}
.ak-ad b{display:inline-flex;align-items:center;gap:4px;font-size:22px;font-weight:700;line-height:1.3}
.ak-ad .ak-asagi{width:18px;height:18px;transform:rotate(90deg);color:var(--ak-etiket2)}
.ak-ad small{font-size:13px;color:var(--ak-etiket2)}
.ak-cek nav{flex:1;overflow-y:auto;padding:0 8px;scrollbar-width:none}
.ak-cm{display:flex;align-items:center;gap:14px;box-sizing:border-box;width:100%;min-height:46px;padding:11px 10px;border-radius:12px;font-size:17px;font-weight:500}
.ak-cm[aria-current="page"],.ak-mod[aria-current="page"]{background:var(--ak-kart);font-weight:600}
.ak-gecmis{gap:14px;font-size:16px;font-weight:400;padding:9px 10px}
.ak-gecmis .ak-i{width:20px;height:20px;color:var(--ak-etiket2)}
.ak-gecmis span{flex:1}
.ak-cm-alt{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 8px 48px}
.ak-mod{display:inline-flex;align-items:center;height:44px;padding:0 13px;border-radius:22px;background:var(--ak-kart);font-size:14px;font-weight:500}
.ak-bas{display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:18px 10px 6px;font-size:13px;font-weight:600;color:var(--ak-etiket2)}
.ak-cek-alt{display:flex;align-items:center;gap:10px;padding:10px 16px 0;border-top:.5px solid var(--ak-ayrac);margin:0 8px}
.ak-cek-alt span{flex:1}
.ak-avatar{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#5B564F;color:#fff!important;font-size:17px;font-weight:600}
.ak-yeni{display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 20px;border-radius:24px;background:var(--ak-etiket);color:var(--ak-cek)!important;font-weight:600}
.ak-yeni .ak-i{width:20px;height:20px}
@media (prefers-reduced-motion:reduce){.ak-cek{transition:none}}
.ak-cek a:focus-visible,.ak-yuv:focus-visible{outline:3px solid var(--ak-vurgu);outline-offset:2px}
</style>'''

JS = '''<script id="app-kabuk-js">document.addEventListener("DOMContentLoaded",function(){var d=document,c=d.getElementById("ak-cek"),p=d.getElementById("ak-perde"),m=d.getElementById("ak-menu"),son=null;
d.documentElement.classList.add("ak");
var u=d.querySelector(".ak-ust"),o=u.getAttribute("data-orta"),s=u.getAttribute("data-sag"),e=d.querySelector("header.ust");
if(e&&o){var x=e.querySelector(o);if(x){var t=d.getElementById("ak-orta");t.textContent="";t.appendChild(x);}}
if(e&&s){var y=d.getElementById("ak-sag");[].slice.call(e.querySelectorAll(s)).forEach(function(n){if(!n.matches('a[href="/app"]'))y.appendChild(n);});}
function ac(v){c.classList.toggle("acik",v);c.setAttribute("aria-hidden",v?"false":"true");p.hidden=!v;m.setAttribute("aria-expanded",v?"true":"false");
if(v){son=d.activeElement;var f=c.querySelector("a");if(f)f.focus();}else if(son){son.focus();son=null;}}
m.addEventListener("click",function(){ac(!c.classList.contains("acik"));});p.addEventListener("click",function(){ac(false);});
d.addEventListener("keydown",function(k){if(k.key==="Escape"&&c.classList.contains("acik"))ac(false);});});</script>'''


def ust(orta_html, orta_sec, sag_sec):
    return ('<header class="ak-ust" data-orta="%s" data-sag="%s"><div class="ak-ic">'
            '<button type="button" class="ak-yuv" id="ak-menu" aria-label="Menüyü aç" aria-controls="ak-cek" aria-expanded="false">%s</button>'
            '<div class="ak-orta" id="ak-orta">%s</div><div class="ak-sag" id="ak-sag"></div></div></header>') % (
        html.escape(orta_sec or ''), html.escape(sag_sec or ''), MENU_SVG, orta_html)


def sok(s):
    """Bu katmanın bastığı her parçayı söker (tekrar koşturulabilir; HTML yorumu kullanılmaz, yayın kapısı yorum 0 ister)."""
    s = re.sub(r'<style id="app-kabuk-css">.*?</style>\n', '', s, flags=re.S)
    return re.sub(r'<header class="ak-ust".*?</header><aside class="ak-cek".*?</aside><div class="ak-perde" id="ak-perde" hidden></div><script id="app-kabuk-js">.*?</script>', '', s, flags=re.S)


def bas(dosya, s):
    orta_sec, sag_sec = SAYFA[dosya]
    yol = '/' + dosya.rsplit('/index.html', 1)[0]
    s = sok(s)
    orta = f'<b>{HESAPLAR_BASLIK}</b>'
    if orta_sec:
        i = s.index('<body')
        blok = s[s.index('<header class="ust', i):]
        blok = blok[:blok.index('</header>')]
        if orta_sec == '.cb-orta':
            ad = re.search(r'<span class="cb-ad">(.*?)</span>', blok).group(1)
            alt = re.sub(r'<[^>]+>', '', re.search(r'<span class="cb-alt">(.*?)</button>', blok, re.S).group(1)).strip()
        else:
            ad = re.search(r'<span id="ustBaslik">(.*?)</span>', blok).group(1)
            alt = re.search(r'<small>(.*?)</small>', blok).group(1)
        orta = f'<b>{ad}</b><small>{alt}</small>'
    h = s.rindex('</head>', 0, s.index('<body'))   # gerçek </head> (CSS yorumundaki yazı değil; P1 dersi). Sayfanın stillerinden SONRA:
    s = s[:h] + CSS + '\n' + s[h:]                 # üreticiler (kur_tek_app_alt · kur_rk_menu) katmanı önce söker, desenleri bozulmaz
    m = re.search(r'<body[^>]*>', s)
    return s[:m.end()] + ust(orta, orta_sec, sag_sec) + cekmece(yol) + JS + s[m.end():]


def main():
    sina = '--sina' in sys.argv
    eski = 0
    for dosya in SAYFA:
        p = K / dosya
        s = p.read_text(encoding='utf-8')
        y = bas(dosya, s)
        if y != s:
            eski += 1
            if not sina:
                p.write_text(y, encoding='utf-8')
    print(f'kur_app_kabuk: sayfa {len(SAYFA)} · {"eski" if sina else "yazılan"} {eski}')
    if sina and eski:
        sys.exit(1)


if __name__ == '__main__':
    main()
