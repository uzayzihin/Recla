#!/usr/bin/env python3
# landing-para sayfasını (landing-kaydir kopyası + MONEY IN ucu) iki özgün sayfadan basar (elle kopya yok; özgünler değişince yeniden koş):
#   prototip/landing-beyin-kaymaz/index.html (beyin HUD'u, CSS'i .kh-b altına)
#   prototip/landing-fabrika/index.html     (fabrika HUD'u, CSS'i .kh-f altına; menü bu sayfanınki)
# Kullanım: python3 assets/landing-kaydir/_kur/sayfa_bas.py  (depo kökünden)
import re, sys, os

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
B = open(os.path.join(KOK, 'prototip/landing-beyin-kaymaz/index.html'), encoding='utf-8').read()
F = open(os.path.join(KOK, 'prototip/landing-fabrika/index.html'), encoding='utf-8').read()


def ilk_stil(h):
    return re.search(r'<style>(.*?)</style>', h, re.S).group(1)


def kurallar(css):
    """üst düzey kuralları (seçici, gövde) olarak böler; @media iç içe."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    i, n, out = 0, len(css), []
    while i < n:
        j = css.find('{', i)
        if j < 0:
            break
        sec = css[i:j].strip()
        d, k = 1, j + 1
        while d:
            if css[k] == '{': d += 1
            elif css[k] == '}': d -= 1
            k += 1
        out.append((sec, css[j + 1:k - 1]))
        i = k
    return out


def onek(css, kap):
    parca = []
    for sec, govde in kurallar(css):
        if sec.startswith('@media'):
            ic = onek(govde, kap)
            if ic.strip():
                parca.append(sec + '{' + ic + '}')
            continue
        yeni = []
        for s in [x.strip() for x in sec.split(',')]:
            if s in ('html', 'body', 'a'):  # gövde/zemin kuralları kabın kendisine (aşağıda) ya da kapsamlı
                if s == 'a':
                    yeni.append(kap + ' a')
                continue
            if s == ':root':
                yeni.append(kap)
            elif s == '*':
                yeni.append(kap + ' *')
            elif s.startswith('html'):
                bas, _, kalan = s.partition(' ')
                yeni.append(bas + ' ' + kap + (' ' + kalan if kalan else ''))
            else:
                yeni.append(kap + ' ' + s)
        if yeni:
            parca.append(','.join(yeni) + '{' + govde.strip() + '}')
    return '\n'.join(parca)


cssB = onek(ilk_stil(B), '.kh-b')
cssF = onek(ilk_stil(F), '.kh-f')

# --- beyin HUD: <main>…</main>, tuval ve "çizilemedi" satırı çıkar (tek ortak tuval), menü düğmesi kimliği ayrılır
mB = re.search(r'<main>.*?</main>', B, re.S).group(0)
mB, n1 = re.subn(r'\s*<canvas id="sb-tuval"[^>]*></canvas>', '', mB)
mB, n2 = re.subn(r'\s*<p class="sb-yok"[^>]*>.*?</p>', '', mB, flags=re.S)
mB, n3 = re.subn(r'id="lp-menu-d"', 'id="kh-menu-b"', mB)
assert (n1, n2, n3) == (1, 1, 1), (n1, n2, n3)

# --- fabrika HUD: #durum + header.ust + footer.alt + menü düğmesi + #kart
def tek(desen, h):
    m = re.findall(desen, h, re.S)
    assert len(m) == 1, (desen, len(m))
    return m[0]
fDurum = tek(r'<p id="durum".*?</p>', F)
fUst = tek(r'<header class="ust">.*?</header>', F)
fAlt = tek(r'<footer class="alt">.*?</footer>', F)
fDug = tek(r'<button type="button" class="lp-menu-d" id="lp-menu-d".*?</button>', F).replace('id="lp-menu-d"', 'id="kh-menu-f"')
fKart = tek(r'<section id="kart".*?</section>', F)
nav = tek(r'<nav id="lp-panel".*?</nav>', F)
nav, n4 = re.subn(r'<ul class="lp-git">', '<ul class="lp-git"><li><a href="#beyin" data-uc="0">Recla Beyni</a></li><li><a href="#para" data-uc="1">MONEY IN</a></li><li><a href="#fabrika" data-uc="2">Recla Fabrikası</a></li>', nav)
assert n4 == 1
aday = tek(r'<script id="lp-aday" type="application/json">.*?</script>', F)
hatVeri = tek(r'<script id="hat-veri" type="application/json">.*?</script>', F)
meta = tek(r'<meta name="description"[^>]*>', B)

SAYFA = '''<!doctype html>
<html lang="tr" data-hal="beyin" data-kip="beyin">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#04060c">
<title>Recla</title>
''' + meta + '''
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="modulepreload" href="/assets/landing-para/para.js">
<link rel="preload" href="/prototip/recla-logo-ana.svg" as="image">
<!-- BASILDI: assets/landing-kaydir/_kur/sayfa_bas.py · elle düzenleme; kaynaklar landing-beyin-kaymaz + landing-fabrika -->
<style>
/* tek sayfa: kaydırma dalışı sürer. Sahne sabit, iki HUD sabit katman; sayfa yalnız kaydırma yolu (kh-yol). */
html{background:#04060c;scrollbar-width:none;-webkit-text-size-adjust:100%;scroll-snap-type:y mandatory;overscroll-behavior:none}
html::-webkit-scrollbar{display:none}
body{margin:0;background:#04060c}
*{box-sizing:border-box}
#sahne{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;outline:none;z-index:0}
#kh-yol{position:relative;height:1300svh;pointer-events:none}
/* beynin üstü: tek parmak döndürür, iki parmak yakınlaştırır; sayfa kaymaz, büyümez (touch-action: none) */
#kh-beyin-alan{position:fixed;left:0;top:0;width:0;height:0;z-index:1;touch-action:none;pointer-events:none;cursor:grab;-webkit-user-select:none;user-select:none}
.kh-uc{position:absolute;left:0;width:1px;height:100svh;scroll-snap-align:start;scroll-snap-stop:always}
.kh-b{position:relative;z-index:1;font-family:var(--font);color:var(--yazi);-webkit-font-smoothing:antialiased}
.kh-f{position:relative;z-index:2;font:400 15px/1.4 var(--font);color:var(--metin);-webkit-font-smoothing:antialiased}
#kh-menu{position:relative;z-index:3}
#kh-f{visibility:hidden;opacity:0}
''' + cssB + '\n' + cssF + '''
/* ortak sahne: beyin sahnesi sabit katman, olayları ortak tuvale bırakır */
.kh-b .sb-sahne{position:fixed;inset:0;pointer-events:none}
#kh-kapat{position:fixed;top:calc(env(safe-area-inset-top) + 12px);right:16px;z-index:9}
/* MONEY IN ucu: beyin HUD'unun yapı taşları (sb-ust · sb-alt-blok · sb-satirlar · lp-cta); yeni metin yok */
#kh-p{visibility:hidden;opacity:0;z-index:2}
/* yükleme göstergesi: sahne hazır değilken ya da derleme bitmeden geçişe girilince (dönen ince halka, beyin renkleri) */
#kh-yukle{position:fixed;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:2px solid rgba(92,158,255,.18);border-top-color:#5c9eff;
  animation:kh-don 0.9s linear infinite;z-index:4;pointer-events:none;display:none}
html:not([data-hazir]) #kh-yukle,html:not([data-derlendi]):not([data-kip=beyin])[data-hazir] #kh-yukle{display:block}
@keyframes kh-don{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){#kh-yukle{animation:none;border-color:rgba(92,158,255,.5)}}
#kh-p .sb-hud{position:fixed}
#kh-para .sb-i{border:1.5px solid var(--altin);background:transparent}
#kh-para[data-yandi="1"] .sb-i{background:var(--altin);box-shadow:0 0 12px var(--altin)}
#kh-kapat[hidden]{display:none}
</style>
</head>
<body>
<canvas id="sahne" aria-label="Recla Beyni ve Recla Fabrikası: aşağı kaydırınca beyin bir robot düğümünden fabrikaya dalar, yukarı kaydırınca geri gelir"></canvas>
<div id="kh-beyin-alan" aria-hidden="true"></div>
<div class="kh-b" id="kh-b">
''' + mB + '''
</div>
<div class="kh-f" id="kh-f">
''' + fDurum + '\n' + fUst + '\n' + fAlt + '\n' + fDug + '\n' + fKart + '''
</div>
<div class="kh-b" id="kh-p">
<div class="sb-hud"><div><div class="sb-ust"><a class="sb-marka" href="/"><img src="/icon.svg" alt="" width="28" height="28"><span>Recla</span></a><div class="lp-sag"><button type="button" class="lp-menu-d" id="kh-menu-p" aria-label="Menü" aria-expanded="false" aria-controls="lp-panel"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 5h14M2 9h14M2 13h14"/></svg></button></div></div></div>
<div class="sb-alt-blok"><div class="sb-satirlar"><div id="kh-para" data-yandi="0"><span class="sb-i"></span><b>Gelir defteri</b> · <span id="kh-para-y">—</span></div></div><div class="sb-tekrar-s"><span></span><a class="lp-cta" href="/app?teshis=1">Ücretsiz teşhisi başlat</a></div></div></div>
</div>
<div id="kh-menu" class="kh-b">
<button type="button" class="lp-menu-d" id="kh-kapat" hidden aria-label="Kapat"><svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l10 10M14 4L4 14"/></svg></button>
''' + nav + '''
</div>
<div id="kh-yukle" role="status" aria-label="Yükleniyor"></div>
<div id="kh-yol" aria-hidden="true"><i class="kh-uc" style="top:0"></i>''' + ''.join('<i class="kh-uc" style="top:%dsvh"></i>' % (150 * k) for k in range(1, 9)) + '''</div>
''' + hatVeri + '\n' + aday + '''
<script src="/assets/landing-para/sayfa.js"></script>
<script type="module" src="/assets/landing-para/para.js"></script>
</body>
</html>
'''
open(os.path.join(KOK, 'prototip/landing-para/index.html'), 'w', encoding='utf-8').write(SAYFA)
print('basıldı', len(SAYFA), 'B')
