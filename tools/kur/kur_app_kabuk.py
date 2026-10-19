#!/usr/bin/env python3
"""Tek /app kabuğu (P15 · tek prototip onarım 2) · 5 Eki 2026.

Kusur P15: /app ailesinde beş ayrı kabuk vardı (/app üst çubuk + açılır çekmece · /app/mentor ve /app/runkeyboard 1000 px üstünde kalıcı
sol menü · /app/moduller kendi çubuğu · /app/hesaplar çubuksuz); menüdeki aynı bağ her sayfada başka düzene götürüyordu
(fKqscbp8 video2:93-96 "baton handoff"). Kullanıcı S3 "claude iphone gibi görsel feedbackli ve düzenli" · S6 "her yerde her yeri gezebilmeliyim".

Bu katman dört alt sayfaya /app'in kendi kabuğunu basar:
  · üst çubuk = /app .app-ust ölçüleri (640×700 üstünde 72 px · 48 px yuvarlak düğme · 1160 px sütun; altında 60 px · 44 px)
  · çekmece = /app'in KENDİ çekmecesi (6 Eki · tek /app çekmecesi): ≡ [data-app-cekmece] → assets/app-cekmece.js /app'i çerçevede yalnız
    çekmecesiyle açar (kur_tek_cekmece.py). Kopya işaretleme 0 (eskiden burada basılan .ak-cek kopyası kalktı; kullanıcı 6 Eki 14:2x
    "kopyasını değil direkt aynınsını açabilmeliyim evrende sadece tek bir recla.app/app side navigatörü olmalı").
    768 px üstünde çubuğun altından 300 px panel, altında %84 genişlik (yükleyicide)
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

# DUR-DÜZELT (kullanıcı 6 Eki "soldakinde logomuz ve menu tusu … sagdakinde sadece menu tusu … her zaman her yerde ayni"): sol = logo + Recla +
#   MONEY IN engine (→ /) + ≡ (/app çekmecesi) · sağ = yalnız ≡ (site menüsü, assets/app-cekmece.js [data-site-menu]). Sayfanın eski sağ düğmeleri
#   (zil vb.) çubuğa taşınmaz (data-sag boş).
LOGO = '<picture><source media="(prefers-color-scheme: dark)" srcset="/prototip/recla-logo-ana.svg"><img src="/prototip/recla-logo-ana-acik.svg" alt="" width="28" height="28"></picture>'
MENU_SVG = '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M4 6.5h14M4 11h10.5M4 15.5h6.5"/></svg>'   # /app .app-ust ≡


CSS = '''<style id="app-kabuk-css">
html{--ak-bar:rgba(249,249,247,.86);--ak-ayrac:#E6E6E6;--ak-kart:#FFFFFF;--ak-etiket:#0B0B0B;--ak-etiket2:#5B564F;--ak-vurgu:#C85A3A;--ak-cek:#F3F3F0;--ak-h:60px}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]){--ak-bar:rgba(21,21,21,.86);--ak-ayrac:#363635;--ak-kart:#20201F;--ak-etiket:#F0EFEC;--ak-etiket2:#A9A69C;--ak-vurgu:#E07A57;--ak-cek:#111111}}
html[data-theme="dark"]{--ak-bar:rgba(21,21,21,.86);--ak-ayrac:#363635;--ak-kart:#20201F;--ak-etiket:#F0EFEC;--ak-etiket2:#A9A69C;--ak-vurgu:#E07A57;--ak-cek:#111111}
header.ust,#yan{display:none!important}
.kabuk{grid-template-columns:minmax(0,1fr)!important}
.ak-ust{position:sticky;top:0;z-index:40;background:var(--ak-bar);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);border-bottom:1px solid var(--ak-ayrac);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
.ak-ic{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:8px;box-sizing:border-box;min-height:60px;padding:8px}
.ak-yuv{box-sizing:border-box;width:44px;height:44px;padding:0;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ak-kart);border:1px solid var(--ak-ayrac);box-shadow:0 1px 3px rgba(18,17,16,.06),0 4px 14px rgba(18,17,16,.05);color:var(--ak-etiket);cursor:pointer;text-decoration:none}
.ak-yuv svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ak-yuv:active{opacity:.62;transform:scale(.97)}
.ak-orta{justify-self:center;min-width:0;max-width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:44px;text-decoration:none;color:var(--ak-etiket)}
.ak-orta>button,.ak-orta>h1{all:unset;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:44px;min-height:44px;max-width:100%;cursor:pointer;color:var(--ak-etiket)}
.ak-orta b,.ak-orta .cb-ad,.ak-orta #ustBaslik{display:inline-flex;align-items:center;gap:6px;font-size:17px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.ak-orta small,.ak-orta .cb-alt{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:400;line-height:1.3;color:var(--ak-etiket2);white-space:nowrap;max-width:100%}
.ak-sag{display:flex;align-items:center;gap:8px}
:is(h1,h2,h3,.dugme,a.pill,button.pill){text-wrap:balance}
p.bant{padding:10px 14px}
.ak-ust :is(a,button,[tabindex]):focus-visible,.ak-sayfa-dugme :is(a,button):focus-visible{outline:2px solid var(--ak-etiket);outline-offset:2px}
.ak-sayfa-dugme{display:flex;justify-content:flex-end;align-items:center;gap:8px;box-sizing:border-box;width:min(1160px,calc(100vw - 32px));margin:8px auto 0}
.ak-sag-grup{justify-self:end;display:flex;align-items:center;gap:8px}
.ak-sol{justify-self:start;display:flex;align-items:center;gap:8px;min-width:0}
.ak-recla{display:flex;align-items:center;gap:8px;min-width:0;min-height:44px;color:var(--ak-etiket);text-decoration:none}
.ak-recla picture,.ak-recla img{display:block;width:28px;height:28px;flex:none}.ak-recla>span{display:flex;flex-direction:column;min-width:0}
.ak-recla small{font-size:11px;font-weight:500;line-height:1.25;letter-spacing:.02em;color:var(--ak-etiket2);white-space:nowrap}
.ak-recla b{font-size:17px;font-weight:600;line-height:1.15;white-space:nowrap}
.ak-recla:active{opacity:.62}
.ak-sag .cb-yuv,.ak-sag .yuvarlak,.ak-sayfa-dugme .cb-yuv,.ak-sayfa-dugme .yuvarlak{box-sizing:border-box;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ak-kart);border:1px solid var(--ak-ayrac);color:var(--ak-etiket)}
@media (min-width:640px) and (min-height:700px){
  .ak-sag-grup{gap:12px}.ak-sol{gap:12px}
  .ak-ic{grid-template-columns:auto minmax(0,1fr) auto;column-gap:12px;min-height:72px;padding:12px 0;width:min(1160px,calc(100vw - 32px));margin:0 auto}
  .ak-yuv,.ak-sag .cb-yuv,.ak-sag .yuvarlak,.ak-sayfa-dugme .cb-yuv,.ak-sayfa-dugme .yuvarlak{width:48px;height:48px}
  html{--ak-h:72px}
}
.ak-yuv:focus-visible{outline:3px solid var(--ak-vurgu);outline-offset:2px}
@media (max-width:480px){.ak-ic{grid-template-areas:"sol . sag" "orta orta orta";row-gap:2px}.ak-sol{grid-area:sol}.ak-sag-grup{grid-area:sag}.ak-orta{grid-area:orta;justify-self:center;max-width:100%}}
</style>'''

JS = '''<script id="app-kabuk-js">document.addEventListener("DOMContentLoaded",function(){var d=document;
d.documentElement.classList.add("ak");
var u=d.querySelector(".ak-ust"),o=u.getAttribute("data-orta"),s=u.getAttribute("data-sag"),e=d.querySelector("header.ust");
if(e&&o){var x=e.querySelector(o);if(x){var t=d.getElementById("ak-orta");t.textContent="";t.appendChild(x);}}
if(e&&s){var y=d.createElement("div");y.className="ak-sayfa-dugme";[].slice.call(e.querySelectorAll(s)).forEach(function(n){if(!n.matches('a[href="/app"]'))y.appendChild(n);});
if(y.children.length)u.parentNode.insertBefore(y,u.nextSibling);}});</script><script id="app-cek-js" src="/assets/app-cekmece.js" defer></script>'''


def ust(orta_html, orta_sec, sag_sec):
    return ('<header class="ak-ust" data-orta="%s" data-sag="%s"><div class="ak-ic">'
            '<div class="ak-sol"><a class="ak-recla" href="/" aria-label="Recla · recla.app ana sayfa">' + LOGO + '<span><b>Recla</b><small>MONEY IN engine</small></span></a>'
            '<button type="button" class="ak-yuv" id="ak-menu" data-app-cekmece aria-label="Menüyü aç" aria-controls="app-cek" aria-expanded="false">%s</button></div>'
            '<div class="ak-orta" id="ak-orta">%s</div><div class="ak-sag-grup"><div class="ak-sag" id="ak-sag"></div>'
            '<button type="button" class="ak-yuv" data-site-menu aria-controls="site-cek" aria-expanded="false" aria-label="Menü">%s</button>'
            '</div></div></header>') % (
        html.escape(orta_sec or ''), html.escape(sag_sec or ''), MENU_SVG, orta_html, MENU_SVG)


# app/kabuk-gercek (13 Eki · şef e4f37a21 fişi): kardeş sayfalar girişli ve gerçek veriyle yayında. Her üretici (kur_tek_app_alt · kur_app_d1 ·
#   kur_rk_menu) son adımda bu bas()'tan geçer; GERCEK katmanı (tools/kur/app_kabuk_gercek.json: sayfa başına birebir [eski, yeni] yamaları) oturum
#   kapısını (assets/app-oturum.js · RC_OTURUM.kapi) ve kurucu örnek verisinin kaldırılmasını üreticinin çıktısına uygular. Tekrar koşturulabilir:
#   yama uygulanmışsa (yeni metin var, eski yok) atlanır; ikisi de yoksa DURUR (kaynak değişti, yama yeniden çıkarılmalı).
GERCEK = json.loads((K / 'tools/kur/app_kabuk_gercek.json').read_text(encoding='utf-8'))


def gercek_sok(s):
    """Gerçek katmanı geri alır (yamalar ters sırayla yeni → eski); sökme tabana döner kuralı (test/runkeyboard-erisim S6)."""
    # tek sayfa: yamalarının HEPSİ bu metinde olanlar içinden en çok yamalısı (kapı satırları sayfalar arasında ortak; başka sayfanın yaması uygulanmaz)
    aday = [y for y in GERCEK.values() if y and all(s.count(yeni) == 1 and s.count(eski) == 0 for eski, yeni in y)]
    if aday:
        for eski, yeni in reversed(max(aday, key=len)):
            s = s.replace(yeni, eski)
    return s


def sok(s):
    """Bu katmanın bastığı her parçayı söker (tekrar koşturulabilir; HTML yorumu kullanılmaz, yayın kapısı yorum 0 ister)."""
    s = gercek_sok(s)
    s = re.sub(r'<style id="app-kabuk-css">.*?</style>\n', '', s, flags=re.S)
    s = re.sub(r'<header class="ak-ust".*?</header><aside class="ak-cek".*?</aside><div class="ak-perde" id="ak-perde" hidden></div><script id="app-kabuk-js">.*?</script>', '', s, flags=re.S)
    return re.sub(r'<header class="ak-ust".*?</header><script id="app-kabuk-js">.*?</script><script id="app-cek-js" src="/assets/app-cekmece.js" defer></script>', '', s, flags=re.S)


def gercek(dosya, s):
    for eski, yeni in GERCEK.get(dosya, []):
        if s.count(eski) == 1:
            s = s.replace(eski, yeni)
        elif s.count(yeni) != 1:
            sys.exit(f'DURDU · kur_app_kabuk gerçek katmanı: {dosya} yaması tutmadı ({eski[:60]!r})')
    return s


def bas(dosya, s):
    orta_sec, sag_sec = SAYFA[dosya]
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
            alt = re.search(r'<small[^>]*>(.*?)</small>', blok).group(1)   # app/kabuk-gercek: işletme adı yeri boş ve data-isletme-ad işaretli (RC_KABUK doldurur)
        orta = f'<b>{ad}</b><small>{alt}</small>'
    h = s.rindex('</head>', 0, s.index('<body'))   # gerçek </head> (CSS yorumundaki yazı değil; P1 dersi). Sayfanın stillerinden SONRA:
    s = s[:h] + CSS + '\n' + s[h:]                 # üreticiler (kur_tek_app_alt · kur_rk_menu) katmanı önce söker, desenleri bozulmaz
    m = re.search(r'<body[^>]*>', s)
    return gercek(dosya, s[:m.end()] + ust(orta, orta_sec, sag_sec) + JS + s[m.end():])


def main():
    # KİKS §EQ (19 Eki 2026): tek /app; bu üreticinin hedefleri (eski /app kardeş sayfaları) arşivde ve 308 ile /app'e yönlenir → yazma 0
    sys.exit("EMEKLİ · hedef sayfalar arşivde (tek /app, KİKS §EQ); yazma 0")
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
