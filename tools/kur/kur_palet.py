# Palet prototipi (fiş 20260928-0738) · YALNIZ PROTOTİP
# index.html (R4 9c9cc0d) + palet/app.html (/app Prototip 4) içine ?palet=p0..p4 &tema=acik|koyu anahtarı basar.
# Parametresiz açılış = taban sayfa, piksel farkı 0 (bütün kurallar [data-pp] altında).
# Vurgunun yandığı yerler bütün paletlerde aynı: küçük noktalar + tek CTA (#teshis-formu / .dg.birincil).
# python3 tools/kur/kur_palet.py <app-prototip-4.html>   → index.html, palet/app.html, palet/paletler.json
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]

# 60 = zemin · 30 = yüzey + ikincil (menü hapı, kullanıcı balonu, seçili, ilerleme) · 10 = nokta + tek CTA
P = {
 'p0': {'ad': 'P0 · Mevcut', 'not': 'recla.app #C85A3A · /app mevcut (#AE1B39 CTA · #E93957 nokta)',
  'acik': dict(z='#F6F4EF', kart='#FCFBF8', cip='#EFEDE7', cip2='#ECEAE3', ink='#1E1D1A', soluk='#5B564F', ik='#1C1B18', iky='#F6F4EF', ikm='#1C1B18', v='#C85A3A', cta='#C85A3A', ctay='#FFFFFF', iyi='#1F7A3A',
             app=dict(v='#E93957', cta='#AE1B39', ctay='#FFFFFF')),
  'koyu': dict(z='#1B1A17', kart='#232220', cip='#2E2C28', cip2='#33312C', ink='#F6F4EF', soluk='#A9A69C', ik='#3A3833', iky='#F6F4EF', ikm='#F6F4EF', v='#E07A57', cta='#E07A57', ctay='#1B1A17', iyi='#6FC48A',
             app=dict(v='#E93957', cta='#DA3250', ctay='#FFFFFF'))},
 'p1': {'ad': 'P1 · Siber Kurbağa', 'not': 'neon yeşil (#34C759 ana logo ailesi) + koyu antrasit',
  'acik': dict(z='#F3F5F4', kart='#FFFFFF', cip='#E6EAE8', cip2='#DFE4E1', ink='#16191B', soluk='#50585C', ik='#25292C', iky='#F3F5F4', ikm='#25292C', v='#1F9D45', cta='#34C759', ctay='#0A1F10', iyi='#1F7A3A'),
  'koyu': dict(z='#16181A', kart='#202326', cip='#2A2E31', cip2='#30353A', ink='#EEF1EF', soluk='#A3ABA7', ik='#353B40', iky='#EEF1EF', ikm='#EEF1EF', v='#30D158', cta='#30D158', ctay='#06170B', iyi='#6FC48A')},
 'p2': {'ad': 'P2 · Akıllı Güven', 'not': 'gece mavisi + canlı turkuaz',
  'acik': dict(z='#F4F7FB', kart='#FFFFFF', cip='#E7EDF5', cip2='#DFE7F1', ink='#0B1B34', soluk='#4A5A72', ik='#0B1B34', iky='#F4F7FB', ikm='#0B1B34', v='#0B929E', cta='#14B8C4', ctay='#0B1B34', iyi='#1F7A3A'),
  'koyu': dict(z='#0A1426', kart='#11203A', cip='#172A48', cip2='#1C3150', ink='#EAF1FA', soluk='#9FB0C8', ik='#1F3A63', iky='#EAF1FA', ikm='#EAF1FA', v='#2DE0D0', cta='#2DE0D0', ctay='#0A1426', iyi='#6FC48A')},
 'p3': {'ad': 'P3 · Robotik Enerji', 'not': 'metalik gri + elektrik mavisi + altın sarısı (MONEY IN)',
  'acik': dict(z='#EEF0F2', kart='#FFFFFF', cip='#E1E5EA', cip2='#D8DDE3', ink='#15181C', soluk='#4F5862', ik='#1F5BFF', iky='#FFFFFF', ikm='#1A4FE0', v='#AD7F00', cta='#F5B800', ctay='#15181C', iyi='#1F7A3A'),
  'koyu': dict(z='#1A1D21', kart='#24282D', cip='#2E3339', cip2='#353B42', ink='#EDEFF2', soluk='#A5ADB7', ik='#2A62F0', iky='#FFFFFF', ikm='#8FB0FF', v='#FFC61A', cta='#FFC61A', ctay='#15181C', iyi='#6FC48A')},
 'p4': {'ad': 'P4 · #FF0033', 'not': 'kullanıcı: "#FF0033 rengimiz de buydu cani ver" · nokta #FF0033, CTA aynı ton koyulaştırılmış (beyaz yazı AA)',
  'acik': dict(z='#F7F6F4', kart='#FFFFFF', cip='#EEECEA', cip2='#E7E5E2', ink='#161618', soluk='#56565C', ik='#161618', iky='#F7F6F4', ikm='#161618', v='#FF0033', cta='#E0002E', ctay='#FFFFFF', iyi='#1F7A3A'),
  'koyu': dict(z='#111113', kart='#1C1C1E', cip='#2C2C2E', cip2='#333336', ink='#F5F5F7', soluk='#A1A1A8', ik='#3A3A3C', iky='#F5F5F7', ikm='#F5F5F7', v='#FF0033', cta='#E0002E', ctay='#FFFFFF', iyi='#6FC48A')},
}

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def rgba(h, a): return 'rgba(%d,%d,%d,%s)' % (*rgb(h), a)
def lum(h):
    f = lambda v: v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
    r, g, b = (c / 255 for c in rgb(h)); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)
def kontrast(a, b): x, y = sorted((lum(a), lum(b)), reverse=True); return round((x + .05) / (y + .05), 2)

def site_css(pid, t, c):
    kok = f':root[data-pp="{pid}"]'
    sec = [f'{kok}'] if t == 'acik' else [f'{kok}[data-theme="dark"]']
    return ','.join(sec) + '{' + ';'.join([
        f'--zemin:{c["z"]}', f'--kart:{c["kart"]}', f'--cip:{c["cip"]}', f'--cip2:{c["cip2"]}', f'--murekkep:{c["ink"]}', f'--soluk:{c["soluk"]}',
        f'--cizgi:{rgba(c["ink"], ".10" if t == "acik" else ".12")}', f'--vurgu:{c["v"]}', f'--vurgu-metin:{c["ikm"]}', f'--vurgu-acik:{c["cip"]}',
        f'--iyi:{c["iyi"]}', f'--pill:{c["ik"]}', f'--pill-yazi:{c["iky"]}', f'--cta:{c["cta"]}', f'--cta-yazi:{c["ctay"]}']) + '}'

# ana sayfa: --vurgu-metin/--vurgu-acik ikincile ve yüzeye döner → vurgu yalnız doğrudan var(--vurgu) kullanan küçük işaretlerde kalır
SITE_DISIPLIN = '''
:root[data-pp] .pill.vurgu{background:var(--cta);color:var(--cta-yazi)}
:root[data-pp] .kart.onerilen,:root[data-pp] .onay{outline-color:var(--pill)}
:root[data-pp] .yol .rozet-one{background:var(--pill);color:var(--pill-yazi)}
:root[data-pp] .sema .hat,:root[data-pp] .sema .dugum.robot{stroke:var(--soluk)}
:root[data-pp] .teshis .kutu input{accent-color:var(--pill)}
:root[data-pp] polygon[fill="#C85A3A"]{fill:var(--vurgu)}
'''

def app_css(pid, t, c):
    a = c.get('app', {})
    v, cta, ctay = a.get('v', c['v']), a.get('cta', c['cta']), a.get('ctay', c['ctay'])
    if t == 'acik': sec = f':root[data-pp="{pid}"]'
    else: sec = f':root[data-pp="{pid}"][data-theme="dark"]'
    ink = c['ink']
    return sec + '{' + ';'.join([
        f'--bg:{c["z"]}', f'--kart:{c["kart"]}', f'--kart2:{c["cip"]}', f'--balon:{c["cip2"]}', f'--etiket:{ink}',
        f'--etiket2:{rgba(ink, ".64")}', f'--etiket3:{rgba(ink, ".36")}', f'--ayrac:{rgba(ink, ".14")}', f'--dolgu:{rgba(ink, ".06" if t == "acik" else ".10")}',
        f'--dolgu2:{rgba(ink, ".10" if t == "acik" else ".16")}', f'--bar:{rgba(c["z"], ".84")}', f'--basili:{rgba(ink, ".07")}',
        f'--sahne:{c["cip2"] if t == "acik" else "#08090A"}', f'--cerceve:{"#16181A" if t == "acik" else c["cip"]}',
        f'--kirmizi:{cta}', f'--cta-yazi:{ctay}', f'--vurgu:{v}', f'--avatar-ust:{c["ik"]}', f'--kirmizi-metin:{c["ikm"]}', f'--kirmizi-ton:{rgba(ink, ".08")}',
        f'--kirmizi-golge:{rgba(cta, ".30")}', f'--ikincil:{c["ik"]}', f'--ikincil-yazi:{c["iky"]}', f'--ikincil-metin:{c["ikm"]}', f'--yesil:{c["iyi"]}']) + '}'

# /app: kırmızı kullanan her şey ikincile döner; kalan: .dg.birincil (tek CTA) + nokta/rozet (okunmadı · sayaç · sekme rozeti · aşama · seri)
_IK_ZEMIN = ['.gorev.tamam .cember', '.kay-arka.onay', '.m.s .balon', '.hap.dolu-hap', '.gonder', '.gonder2', '.bildirim .ik', '.acilis .simge',
             '.cz.gecti .n', '.cz.simdi .n', '.cip.secili', '.fikir.secik .fikir-bas .secim', '.secim-ciple button[aria-pressed="true"]', '.akis-kart .harf']
_IK_KENAR = ['.yol-kart.secik', '.fikir.secik', '.akis-kart.secik', '.yan-not .akis-dugmeler button[aria-pressed="true"]', '.yan-not .palet-dugmeler button[aria-pressed="true"]']
_IK_DOLGU = ['.xp i', '.kz-ilerleme i::after', '.tarama-cubuk i', '.cz.gecti::before']
APP_DISIPLIN = '\n'.join([
    ','.join(f':root[data-pp] {s}' for s in _IK_ZEMIN) + '{background:var(--ikincil);border-color:var(--ikincil);color:var(--ikincil-yazi);box-shadow:none}',
    ','.join(f':root[data-pp] {s}' for s in _IK_KENAR) + '{border-color:var(--ikincil);box-shadow:none}',
    ','.join(f':root[data-pp] {s}' for s in _IK_DOLGU) + '{background:var(--ikincil-metin)}',
    ':root[data-pp] .halka .dolu{stroke:var(--ikincil-metin);filter:none}',
    ':root[data-pp] .robot-kart.aktif{box-shadow:0 0 0 2px var(--ikincil-metin)}',
    ':root[data-pp] .sekme[aria-current="page"]{color:var(--ikincil-metin)}',
    ':root[data-pp] .dusunme .sat .bekle{border-top-color:var(--ikincil-metin)}',
    ':root[data-pp] .anlama input{border-bottom-color:var(--ikincil-metin)}',
    ':root[data-pp] .avatar.sicak{background:var(--ikincil);color:var(--ikincil-yazi)}',
    ':root[data-pp] [style*="background: var(--kirmizi)"],:root[data-pp] [style*="var(--avatar-ust),var(--kirmizi)"]{background:var(--ikincil)!important;color:var(--ikincil-yazi)!important}',
    ':root[data-pp] :focus-visible{outline-color:var(--ikincil-metin)}',
    ':root[data-pp] .dg.birincil{background:var(--kirmizi);color:var(--cta-yazi)}',
    ':root[data-pp] .sayac,:root[data-pp] .sekme .rozet{background:var(--vurgu);color:var(--cta-yazi)}',
    ':root[data-pp] .okunmadi{background:var(--vurgu);box-shadow:none}',
])

# ?palet=p1&tema=koyu → data-pp + data-theme; /app P0 = mevcut /app paleti (#-mevcut işareti)
def anahtar(app):
    js = ('(function(){try{var q=new URLSearchParams(location.search),p=(q.get("palet")||"").toLowerCase(),t=(q.get("tema")||"").toLowerCase();'
          'if(/^p[0-4]$/.test(p)){var d=document.documentElement;d.setAttribute("data-pp",p);'
          'd.setAttribute("data-theme",t==="koyu"||t==="dark"?"dark":t==="acik"||t==="light"?"light":(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));')
    if app:
        js += ('var h=location.hash.slice(1).split("-").filter(function(x){return x&&x!=="mevcut"&&x!=="ff"});h.push(p==="p0"?"mevcut":"ff");'
               'history.replaceState(null,"",location.pathname+location.search+"#"+h.join("-"));')
    js += '}}catch(e){}})();'
    return '<script>' + js + '</script>'

def css(app):
    bloklar = []
    for pid, pal in P.items():
        for t in ('acik', 'koyu'):
            f = app_css if app else site_css
            if app and pid == 'p0':  # /app mevcut paleti taban dosyada; yalnız ikincil + CTA jetonları eklenir
                c = pal[t]; a = c['app']
                sec = f':root[data-pp="p0"]' + ('' if t == 'acik' else '[data-theme="dark"]')
                bloklar.append(sec + '{' + f'--kirmizi:{a["cta"]};--cta-yazi:{a["ctay"]};--vurgu:{a["v"]};--avatar-ust:{c["ik"]};--kirmizi-metin:{c["ikm"]};--kirmizi-ton:{rgba(c["ink"], ".08")};--ikincil:{c["ik"]};--ikincil-yazi:{c["iky"]};--ikincil-metin:{c["ikm"]}' + '}')
            else:
                bloklar.append(f(pid, t, pal[t]))
    return ('\n/* ── PALET PROTOTİPİ (fiş 20260928-0738) · yalnız ?palet= ile etkin · YALNIZ PROTOTİP ── */\n'
            + '\n'.join(bloklar) + '\n' + (APP_DISIPLIN if app else SITE_DISIPLIN) + '\n')

def bas(yol, app):
    s = yol.read_text()
    assert 'PALET PROTOTİPİ' not in s, f'{yol} zaten basılı'
    i = s.index('</style>'); s = s[:i] + css(app) + s[i:]
    j = s.index('<style>') if app else s.index('<style>')
    s = s[:j] + anahtar(app) + s[j:]
    yol.write_text(s)

# AA tablosu: her metin/düğme çifti (4,5 metin · 3,0 metin dışı işaret)
def aa():
    sat = []
    for pid, pal in P.items():
        for t in ('acik', 'koyu'):
            c = pal[t]
            ciftler = [('metin / zemin (60)', c['ink'], c['z'], 4.5), ('soluk metin / zemin', c['soluk'], c['z'], 4.5),
                       ('metin / kart (30)', c['ink'], c['kart'], 4.5), ('soluk metin / kart', c['soluk'], c['kart'], 4.5),
                       ('metin / çip (30)', c['ink'], c['cip'], 4.5), ('ikincil hap yazısı / ikincil (30)', c['iky'], c['ik'], 4.5),
                       ('ikincil metin / zemin', c['ikm'], c['z'], 4.5), ('CTA yazısı / CTA (10) · site', c['ctay'], c['cta'], 4.5),
                       ('nokta (10) / zemin · işaret', c['v'], c['z'], 3.0)]
            if 'app' in c: ciftler.append(('CTA yazısı / CTA · /app', c['app']['ctay'], c['app']['cta'], 4.5))
            for ad, on, arka, esik in ciftler:
                k = kontrast(on, arka); sat.append(dict(palet=pid, tema=t, cift=ad, on=on, arka=arka, oran=k, esik=esik, gecti=k >= esik))
    return sat

if __name__ == '__main__':
    app_kaynak = pathlib.Path(sys.argv[1])
    bas(K / 'index.html', False)
    (K / 'palet').mkdir(exist_ok=True)
    (K / 'palet/app.html').write_text(app_kaynak.read_text()); bas(K / 'palet/app.html', True)
    (K / 'palet/paletler.json').write_text(json.dumps({'paletler': P, 'aa': aa()}, ensure_ascii=False, indent=1))
    g = aa(); print('tamam · AA', sum(x['gecti'] for x in g), '/', len(g), '· düşen:', [(x['palet'], x['tema'], x['cift'], x['oran']) for x in g if not x['gecti']])
