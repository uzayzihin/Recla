#!/usr/bin/env python3
"""E dalgası · e-cryptohighway (şef Recla Move [2480c3], 2 Eki) · /zincir/cryptohighway üreticisi.

Ne yapar: C3 v2 CryptoHighway prototipinin metnini (TR + EN sözlükleri) BİREBİR okur, Ö6 bulunabilirlik başlığını
(JSON-LD · OG · Twitter) yayin-onizleme'den alır, SSS'yi 10'a tamamlar (yeni 4 soru, her cevap kaynak satırıyla),
CryptoHighway'in kendi renkleriyle (ZINCIR-RENK-KARARI §3 · #2DD4A8) ve Recla çerçevesiyle (prototip şeridi + gezinme,
yalnız Recla Beyni / Claude iPhone jetonları) zincir/cryptohighway/index.html basar. llms.txt paketi birebir kopyalanır.

Kaynaklar (mutlak yol):
  C3V2   Robotlar/site/cikti/20261002-c3v2-cryptohighway/cryptohighway/index.html   (metin, TR/EN)
  ONIZ   Robotlar/site/cikti/20261002-zincir-bulunabilirlik/cryptohighway/yayin-onizleme/index.html (JSON-LD)
  LLMS   Robotlar/site/cikti/20261002-zincir-bulunabilirlik/cryptohighway/yayin-onizleme/llms.txt
  KAYNAK Robotlar/site/cikti/20261002-c3v2-cryptohighway/kaynak-cryptohighway-v2.txt (yeni SSS cevaplarının k:N satırları)
Kullanım: python3 tools/kur/kur_zincir_cryptohighway.py
"""
import html
import json
import re
import shutil
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
DOLAR = Path('/Users/thereader/Documents/$')
C3V2 = DOLAR / 'Robotlar/site/cikti/20261002-c3v2-cryptohighway/cryptohighway/index.html'
ONIZ = DOLAR / 'Robotlar/site/cikti/20261002-zincir-bulunabilirlik/cryptohighway/yayin-onizleme/index.html'
LLMS = DOLAR / 'Robotlar/site/cikti/20261002-zincir-bulunabilirlik/cryptohighway/yayin-onizleme/llms.txt'
CIKTI = KOK / 'zincir' / 'cryptohighway'

c3 = C3V2.read_text(encoding='utf-8')
m = re.search(r'var TR=(\{.*?\}),EN=(\{.*?\});', c3, re.S)
TR, EN = json.loads(m.group(1)), json.loads(m.group(2))

# Yeni 4 SSS (madde 19 · K1476: açılış sayfasında 10 soru). Her cevap ölçülmüş kaynak satırından; yeni olgu 0.
YENI = {
    # k:155-156 App Store «Only for iPhone» · «Designed for iPhone»
    'k44': ('Hangi cihazda oynanır?', 'Which device is it played on?'),
    'k45': ("iPhone'da. App Store'daki uygulama iPhone için yapıldı.", 'On iPhone. The App Store app is designed for iPhone.'),
    # k:96-103 (TR /founders) · k:128-135 (EN /founders)
    'k46': ('Kurucu hesabıyla ne gelir?', 'What comes with a founder account?'),
    'k47': ('3.000 Gold, üç master item (FIRE_MASTER, KEYBOARD, REFINE_MASTER) ve ömür boyu Basic. Basic deneme değil, ilk ay değil; kalıcı.',
            '3,000 Gold, three master items (FIRE_MASTER, KEYBOARD, REFINE_MASTER) and Basic for life. Basic is not a trial and not a first month; it is permanent.'),
    # k:68 (TR ana sayfa) · k:23 + c3v2 k15 EN
    'k48': ('LFA nedir?', 'What is LFA?'),
    'k49': ("Bir tap-chain dōjō'su: combo, drop, sıralama. Odak orada kazanılır, asla satın alınmaz.",
            'A tap-chain dōjō: combo, drop, rank. Focus is earned there, never bought.'),
    # k:84-85 (TR) · k:147-149 (EN)
    'k51': ('Sorun olursa kime yazarım?', 'Who do I write to if something goes wrong?'),
    'k52': ('support@cryptohighway.app adresine. Site «her mesajı okuyoruz» diyor.',
            'To support@cryptohighway.app. The site says «we read every message».'),
}
for k, (tr, en) in YENI.items():
    assert k not in TR, k
    TR[k], EN[k] = tr, en

# Onarım 1 (denetçi E-CRYPTOHIGHWAY: kural 12 + şef kararı): koltuk sayacı ilk ekran şeridinden çıkar, gövdede kaynaklı ölçüm
# cümlesi olarak kalır. Şeritteki sayı da sözlüğe girer ki EN'de EN biçimiyle görünsün.
EK = {
    'k53': ("cryptohighway.app ana sayfasında 2 Eki 03:59'da okunan: 3 / 10.000",
            'Read on the cryptohighway.app home page on 2 Oct at 03:59: 3 / 10,000'),
    'n1': ('3.000', '3,000'),
}
for k, (tr, en) in EK.items():
    assert k not in TR, k
    TR[k], EN[k] = tr, en


def en_sayi(s):
    """TR sayı biçimi → EN (1.799,99 → 1,799.99 · 29,99 → 29.99 · 10.000 → 10,000). EN'de zaten EN olan 3,000 değişmez."""
    s = re.sub(r'(?<![\d.,])(\d{1,3}(?:\.\d{3})+)(?:,(\d+))?(?!\d)',
               lambda m: m.group(1).replace('.', ',') + ('.' + m.group(2) if m.group(2) else ''), s)
    return re.sub(r'(?<![\d.,])(\d+),(\d{1,2})(?!\d)', r'\1.\2', s)


EN = {k: en_sayi(v) for k, v in EN.items()}
TR_BICIM = re.compile(r'\d\.\d{3}(?!\d)|\d,\d{1,2}(?!\d)')
assert not [k for k, v in EN.items() if TR_BICIM.search(v)], 'EN sözlükte TR sayı biçimi kaldı'

SSS = [('k28', 'k29'), ('k30', 'k31'), ('k32', 'k33'), ('k34', 'k35'), ('k36', 'k37'), ('k38', 'k39'),
       ('k44', 'k45'), ('k46', 'k47'), ('k48', 'k49'), ('k51', 'k52')]

# JSON-LD: Ö6 paketinin grafiği; FAQPage görünen 10 soruyla eşitlenir, WebPage'e gerçek güncelleme tarihi (K1480: sahte tazelik yok).
oniz = ONIZ.read_text(encoding='utf-8')
ld = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', oniz, re.S).group(1))
for d in ld['@graph']:
    if d.get('@type') == 'FAQPage':
        d['mainEntity'] = [{'@type': 'Question', 'name': TR[s], 'acceptedAnswer': {'@type': 'Answer', 'text': TR[c]}} for s, c in SSS]
    if d.get('@type') == 'WebPage':
        d['dateModified'] = '2026-10-02'
LD = json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def t(k):
    return f'<span data-i18n="{k}">{html.escape(TR[k], quote=False)}</span>'


IOS = 'https://apps.apple.com/tr/app/id6758083635'
HALKA = ("<svg class=\"ch-logo\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><circle cx=\"16\" cy=\"16\" r=\"13\" fill=\"none\" "
         "stroke=\"currentColor\" stroke-width=\"3\"/><circle cx=\"16\" cy=\"16\" r=\"4\" fill=\"currentColor\"/></svg>")
UCGEN = '<svg class="rc-ucgen" viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>'
FAV = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='13' "
       "fill='none' stroke='%232DD4A8' stroke-width='3'/%3E%3Ccircle cx='16' cy='16' r='4' fill='%232DD4A8'/%3E%3C/svg%3E")
BASLIK = 'CryptoHighway · simüle kripto dünyasında odak antrenmanı'
ACIKLAMA = 'Simüle bir kripto dünyasında odak antrenmanı. Canlı fiyatlar, %100 simüle para. İlk 10.000 hesap 3.000 Gold ile başlar.'


def cagri(ek=''):
    return (f'<div class="eylem"{ek}><a class="pill" href="{IOS}" rel="noopener" data-cta data-cta-hedef="app-store">{t("k2")}</a>'
            f'<small>{t("k9")}</small></div>')


PPB_GOVDE = r"""
/* Gövde · PPB (varsayılan, A24 · S16): prototip/palet-site.css data-pp="ppb" değerleri · işaret = vurgu-metin (küçük yazıda AA) */
:root{--ch-zemin:#F9F9F7;--ch-panel:#FFFFFF;--ch-yazi:#0B0B0B;--ch-soluk:#5B564F;--ch-vurgu:#0B0B0B;--ch-vurgu-ustu:#FFFFFF;--ch-isaret:#A03F24;--ch-logo:#C85A3A;--ch-cizgi:#E6E6E6}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--ch-zemin:#151515;--ch-panel:#20201F;--ch-yazi:#F0EFEC;--ch-soluk:#A9A69C;--ch-vurgu:#F0EFEC;--ch-vurgu-ustu:#151515;--ch-isaret:#F0A188;--ch-logo:#E07A57;--ch-cizgi:#363635}}
:root[data-theme="dark"]{--ch-zemin:#151515;--ch-panel:#20201F;--ch-yazi:#F0EFEC;--ch-soluk:#A9A69C;--ch-vurgu:#F0EFEC;--ch-vurgu-ustu:#151515;--ch-isaret:#F0A188;--ch-logo:#E07A57;--ch-cizgi:#363635}
.rc{border-bottom-color:var(--rc-cizgi)}
"""

CSS = r"""
:root{color-scheme:light dark;--golge-rgb:18,17,16;
  /* Recla çerçevesi · PPB = Recla Beyni × Claude iPhone (S16 · A13 · A24; prototip/palet-site.css data-pp="ppb" jetonları) · #FF0033 yok */
  --rc-zemin:#F9F9F7;--rc-kart:#FFFFFF;--rc-mur:#0B0B0B;--rc-sol:#5B564F;--rc-vurgu:#A03F24;--rc-ucgen:#C85A3A;--rc-rozet:#A03F24;--rc-rozet-yazi:#FFFFFF;--rc-cizgi:#E6E6E6;
  /* CryptoHighway · kendi markası (ZINCIR-RENK-KARARI §3-4: logo SVG + canlı --cyan · yalnız koyu tema) */
  --ch-zemin:#031822;--ch-panel:#0A2230;--ch-yazi:#DBE7EE;--ch-soluk:#7D95A3;--ch-vurgu:#2DD4A8;--ch-vurgu-ustu:#03231A;--ch-isaret:#2DD4A8;--ch-logo:#2DD4A8;--ch-cizgi:rgba(219,231,238,.12);
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--rc-zemin:#151515;--rc-kart:#20201F;--rc-mur:#F0EFEC;--rc-sol:#A9A69C;--rc-vurgu:#F0A188;--rc-ucgen:#E07A57;--rc-rozet:#F0A188;--rc-rozet-yazi:#151515;--rc-cizgi:#363635}}
:root[data-theme="dark"]{--rc-zemin:#151515;--rc-kart:#20201F;--rc-mur:#F0EFEC;--rc-sol:#A9A69C;--rc-vurgu:#F0A188;--rc-ucgen:#E07A57;--rc-rozet:#F0A188;--rc-rozet-yazi:#151515;--rc-cizgi:#363635}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--ch-zemin);color:var(--ch-yazi);font-family:var(--sans);font-size:17px;line-height:1.55;-webkit-font-smoothing:antialiased}
a{color:inherit}
[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--ch-vurgu);outline-offset:2px}

/* ── Recla çerçevesi (prototip şeridi + gezinme) ── */
.rc{background:var(--rc-zemin);color:var(--rc-mur);border-bottom:1px solid var(--rc-cizgi);font-size:14px;line-height:1.45}
.rc a{color:var(--rc-mur)}
.rc :focus-visible{outline-color:var(--rc-vurgu)}
.rc-ic{max-width:720px;margin:0 auto;padding:6px 20px 10px}
.rc-ust{display:flex;align-items:center;justify-content:space-between;gap:10px}
.rc-iz ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;align-items:center}
.rc-iz li{display:flex;align-items:center}
.rc-iz li+li::before{content:"›";color:var(--rc-sol);padding:0 6px}
.rc-iz a{display:inline-flex;align-items:center;gap:6px;min-height:44px;text-decoration:none;font-weight:600}
.rc-iz a:hover{text-decoration:underline}
.rc-iz [aria-current]{color:var(--rc-sol)}
.rc-ucgen{width:15px;height:12px;color:var(--rc-ucgen);flex:none}
.rc-app{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:99px;border:1px solid var(--rc-cizgi);background:var(--rc-kart);text-decoration:none;font-weight:600;white-space:nowrap}
.rc-serit{margin:2px 0 0;color:var(--rc-sol)}
.rc-serit a{color:var(--rc-mur);font-weight:600}
.rc-serit a{display:inline-block;min-height:24px}
.rc-rozet{display:inline-block;margin-right:6px;padding:1px 7px;border-radius:5px;background:var(--rc-rozet);color:var(--rc-rozet-yazi);font-weight:700;font-size:11.5px;letter-spacing:.06em;vertical-align:1px}
.rc-alt{border-top:1px solid var(--rc-cizgi);border-bottom:0}
.rc-alt .rc-ic{padding:18px 20px 28px}
.rc-alt h2{margin:0 0 6px;font-size:15px}
.rc-alt ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 18px}
.rc-alt li a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
.rc-alt p{margin:4px 0 0;color:var(--rc-sol);font-size:13px}

/* ── CryptoHighway sayfası ── */
.ch{max-width:680px;margin:0 auto;padding:20px 20px 40px}
.ch-ust{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:28px}
.ch-marka{display:flex;align-items:center;gap:12px;min-width:0}
.ch-logo{width:32px;height:32px;flex:none;color:var(--ch-logo)}
.ch-ad{font-size:22px;font-weight:700;letter-spacing:-.02em}
.ch-alt{font-size:13.5px;color:var(--ch-soluk)}
.dil{display:flex;flex:none;background:var(--ch-panel);border-radius:99px;padding:3px;border:1px solid var(--ch-cizgi)}
.dil button{border:0;background:transparent;color:var(--ch-soluk);font:600 13px/1 var(--sans);padding:0 12px;border-radius:99px;cursor:pointer;min-height:44px;min-width:44px}
.dil button[aria-pressed="true"]{background:var(--ch-vurgu);color:var(--ch-vurgu-ustu)}
h1,h2{font-weight:700;letter-spacing:-.02em;text-wrap:balance;margin:0}
h1{font-size:clamp(30px,7vw,44px);line-height:1.1}
h2{font-size:clamp(22px,5vw,27px);line-height:1.25}
p{margin:0}
.hero{padding-bottom:30px}
.hero h1{margin-bottom:14px}
.hero .ch-giris{font-size:17.5px;max-width:56ch}
.serit{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.serit>span{background:var(--ch-panel);border:1px solid var(--ch-cizgi);border-radius:14px;padding:8px 12px;font-size:14px;color:var(--ch-soluk)}
.serit b{color:var(--ch-yazi);font-weight:700}
.serit-kaynak{font-size:12.5px;color:var(--ch-soluk);margin-top:8px}
.eylem{margin-top:22px;display:grid;gap:10px;justify-items:start}
.eylem small{font-size:14px;color:var(--ch-soluk)}
.pill{display:inline-flex;align-items:center;justify-content:center;background:var(--ch-vurgu);color:var(--ch-vurgu-ustu);border-radius:99px;padding:15px 26px;font:700 16px/1 var(--sans);text-decoration:none;min-height:48px;box-shadow:0 6px 20px rgba(var(--golge-rgb),.45);transition:transform .15s ease}
.pill:hover{transform:translateY(-1px)}
.pill:active{transform:scale(.98)}
.bolum{padding-block:30px;border-top:1px solid var(--ch-cizgi)}
.gozetim{display:block;font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ch-isaret);margin-bottom:12px}
.gorunen{font-size:clamp(18px,4.4vw,21px);line-height:1.45;font-weight:600}
.duz{font-size:16px;line-height:1.6;color:var(--ch-yazi)}
.duz+.duz{margin-top:8px}
.adimlar,.kanitlar{display:grid;gap:12px;margin-top:16px}
.adim,.kart{background:var(--ch-panel);border:1px solid var(--ch-cizgi);border-radius:20px;padding:16px 18px}
.adim{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start}
.adim .no{font-size:26px;font-weight:700;color:var(--ch-isaret);line-height:1}
.adim p,.kart p{font-size:15.5px}
.kart .kaynak{font-size:13px;color:var(--ch-soluk);margin-top:8px}
.ara{margin:4px 0 28px}
.sss details{border-top:1px solid var(--ch-cizgi)}
.sss details:last-of-type{border-bottom:1px solid var(--ch-cizgi)}
.sss summary{list-style:none;cursor:pointer;padding:10px 0;font-weight:600;font-size:16.5px;display:flex;gap:10px;align-items:center;min-height:48px}
.sss summary::-webkit-details-marker{display:none}
.sss summary::before{content:"+";color:var(--ch-isaret);font-weight:600;font-size:20px;width:18px;flex:none}
.sss details[open] summary::before{content:"\2013"}
.sss .cevap{padding:0 0 14px 28px;font-size:16px;line-height:1.6}
.son{padding-block:30px;border-top:1px solid var(--ch-cizgi)}
.son .olcum{margin-top:10px;font-size:14px;color:var(--ch-soluk)}
.altbilgi{max-width:680px;margin:0 auto;padding:22px 20px 30px;border-top:1px solid var(--ch-cizgi);color:var(--ch-soluk);font-size:14px;line-height:1.5}
.altbilgi p{margin:4px 0}
.altbilgi a{color:var(--ch-yazi);display:inline-flex;align-items:center;min-height:44px}
@media (prefers-reduced-motion:reduce){.pill{transition:none}.pill:hover,.pill:active{transform:none}}
@media (max-width:420px){.ch-ad{font-size:20px}.ch-alt{font-size:12.5px}}
"""

sss_html = ''.join(f'<details><summary>{t(s)}</summary><div class="cevap">{t(c)}</div></details>' for s, c in SSS)

GOVDE = f"""<header class="rc" aria-label="Recla">
<div class="rc-ic">
<div class="rc-ust"><nav class="rc-iz" aria-label="Sayfa yolu"><ol><li><a href="/">{UCGEN}recla.app</a></li><li><a href="/zincir">zincir</a></li><li aria-current="page">CryptoHighway</li></ol></nav><a class="rc-app" href="/app">/app</a></div>
<p class="rc-serit"><span class="rc-rozet">ÖRNEK</span>@@SERIT@@ Henüz yayında değil. Canlı site: <a href="https://cryptohighway.app/" rel="noopener">cryptohighway.app</a></p>
</div>
</header>
<main class="ch" lang="tr">
<div class="ch-ust"><div class="ch-marka">{HALKA}<div><div class="ch-ad">CryptoHighway</div><div class="ch-alt">{t('k1')}</div></div></div><div class="dil" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button><button type="button" data-dil="en" aria-pressed="false">EN</button></div></div>
<section class="hero"><h1>{t('k3')}</h1><p class="ch-giris">{t('k4')}</p>
<div class="serit"><span><b>{t('n1')} Gold</b> {t('k6')}</span><span><b>18+</b> {t('k7')}</span></div>
<p class="serit-kaynak">{t('k8')}</p>
{cagri()}</section>
<section class="bolum"><span class="gozetim">{t('k10')}</span><p class="gorunen">{t('k11')}</p><p class="duz" style="margin-top:12px">{t('k12')}</p></section>
<section class="bolum"><span class="gozetim">{t('k13')}</span><p class="gorunen">{t('k14')}</p><div class="adimlar"><div class="adim"><div class="no">1</div><p>{t('k15')}</p></div><div class="adim"><div class="no">2</div><p>{t('k16')}</p></div><div class="adim"><div class="no">3</div><p>{t('k17')}</p></div></div><p class="duz" style="margin-top:14px">{t('k18')}</p><p class="duz">{t('k19')}</p></section>
<section class="bolum"><span class="gozetim">{t('k20')}</span><div class="kanitlar">
<div class="kart"><p>{t('k21')}</p><div class="kaynak">{t('k22')}</div></div>
<div class="kart"><p>{t('k23')}</p><div class="kaynak">{t('k24')}</div></div>
<div class="kart"><p>{t('k25')}</p><div class="kaynak">{t('k26')}</div></div>
</div></section>
<div class="eylem ara"><a class="pill" href="{IOS}" rel="noopener" data-cta data-cta-hedef="app-store">{t('k2')}</a></div>
<section class="bolum sss"><h2 class="gozetim">{t('k27')}</h2>{sss_html}</section>
<section class="son" id="indir"><h2>{t('k43')}</h2><p class="olcum">{t('k53')}</p>{cagri()}</section>
</main>
<footer class="altbilgi" lang="tr"><p>CryptoHighway · PCS Yazılım, İstanbul</p><p><time datetime="2026-10-02">{t('k50')}</time></p><p>PCS Yazılım Organizasyon Ltd. Şti. · Destek: support@cryptohighway.app</p><p>Yapımcı: PCS Yazılım · <a href="https://pcssoft.org/" rel="noopener">pcssoft.org</a> · Aynı şirketten: Recla · <a href="https://recla.app/" rel="noopener">recla.app</a></p></footer>
<nav class="rc rc-alt" aria-label="Recla zincir gezinmesi"><div class="rc-ic"><h2>Zincirin halkaları</h2><ul><li><a href="/zincir">Zincir önizlemesi</a></li><li><a href="/zincir/pcssoft">PCS Yazılım</a></li><li><a href="/zincir/uzayzihin">uzayzihin</a></li><li><a href="/">recla.app</a></li><li><a href="/app">/app</a></li><li><a href="/zincir/cryptohighway/llms.txt">llms.txt (ajanlar için)</a></li></ul><p>CryptoHighway tek iş; Satoshi's Keyboard bu işin içindeki oyun projesi.</p><p>Bu sayfa prototiptir: arama motorlarına kapalı, site haritasında yok.</p></div></nav>"""

BETIK = ("(function(){var TR=%s,EN=%s;\n"
         " function uygula(l){var d=l===\"en\"?EN:TR;\n"
         "  document.querySelectorAll(\"[data-i18n]\").forEach(function(e){var k=e.getAttribute(\"data-i18n\");if(d[k]!=null)e.textContent=d[k];});\n"
         "  document.querySelectorAll(\"main.ch,footer.altbilgi\").forEach(function(e){e.lang=l;});\n"
         "  document.querySelectorAll(\"[data-dil]\").forEach(function(b){b.setAttribute(\"aria-pressed\",b.getAttribute(\"data-dil\")===l?\"true\":\"false\");});\n"
         "  try{localStorage.setItem(\"rc-dil\",l);}catch(e){}}\n"
         " var l=\"tr\";try{l=localStorage.getItem(\"rc-dil\")||\"tr\";}catch(e){}\n"
         " if(l===\"en\")uygula(\"en\");\n"
         " document.querySelectorAll(\"[data-dil]\").forEach(function(b){b.addEventListener(\"click\",function(){uygula(b.getAttribute(\"data-dil\"));});});})();"
         ) % (json.dumps(TR, ensure_ascii=False), json.dumps(EN, ensure_ascii=False))

SAYFA = f"""<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>{BASLIK}</title>
<meta name="description" content="{ACIKLAMA}">
<link rel="canonical" href="https://cryptohighway.app/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://cryptohighway.app/">
<meta property="og:title" content="{BASLIK}">
<meta property="og:description" content="{ACIKLAMA}">
<meta property="og:image" content="https://cryptohighway.app/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{BASLIK}">
<meta name="twitter:description" content="{ACIKLAMA}">
<meta name="twitter:image" content="https://cryptohighway.app/og.png">
@@TEMA@@
<link rel="icon" href="{FAV}">
<script type="application/ld+json">{LD}</script>
<style>@@CSS_EK@@{CSS}</style>
</head><body>
{GOVDE}
<script>
{BETIK}
</script>
</body></html>
"""

# GİZLİLİK (şef 18:1x): yayına giden dosyada iç yol, iç başlık, commit kısaltması, kullanıcı saat damgası = 0
GIZLI = [r'Bilinc/', r'Robotlar/', r'/Users/', r'eylem-defteri', r'fisler/', r'plan-anlik', r"Mac'te", r'LOCAL ·', r'DENETİM ·',
         r'TEK A[ ·]', r'kullanıcı \d{1,2}:\d', r'Recla Move', r'Orkestra Şefi', r'Savaş Lordu', r'[Ll]ider robot',
         r'(?<![0-9A-Za-z])(?=[0-9a-f]*[0-9])(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![0-9A-Za-z])',
         # Onarım 1 (denetçi E-CRYPTOHIGHWAY): yorum ve meta izleri. Karar dosyası adı · anayasa/anlaşma kodları · iç dosya ve
         # üretici adları · bölüm işareti · iç kod adları. Anayasa kodu (A/V/D) yalnız bağlamda: başka kodla '·' ya da ',' ile
         # yan yana, ardından tırnak, ya da önünde anayasa/kural/vaat/anlaşma (ürün adındaki tek başına 'A15' gibi şeyler serbest).
         r'ZINCIR-RENK', r'\bS1[0-6]\b', r'\b[AVD]\d{1,2}\s*[·,/]\s*(?:S1[0-6]|[AVD]\d{1,2})\b',
         r'(?:\bS1[0-6]|\b[AVD]\d{1,2})\s*[·,/]\s*[AVD]\d{1,2}\b', r'\b[AVD]\d{1,2}\s*[«"“]',
         r'(?i)(?:anayasa|kural|vaat|anla[şs]ma)[^<\n]{0,20}\b[SAVD]\d{1,2}\b',
         r'palet-site', r'\bkur_', r'recla-uretici', r'(?i)#FF0033', r'tools/', r'\.py\b', r'\.mjs\b', r'§\s?\d',
         r'\bPPB\b', r'\bC3 ?v2\b', r'Ö6', r'[Dd]enetçi', r'\bSONUC\b', r'ANAYASA', r'data-pp']


def gizlilik(metin):
    return [(k, m.group(0)) for k in GIZLI for m in re.finditer(k, metin)]


def yorumsuz(css):
    """Yayına giden CSS'te yorum 0: karar adları, anayasa kodları ve iç dosya yolları yorumda kalır, sayfaya gitmez."""
    return re.sub(r'/\*.*?\*/', '', css, flags=re.S)


if '--kirmizi' in sys.argv:
    ornek = ['Bilinc/orkestra/x.md', 'Robotlar/site', '/Users/thereader', 'eylem-defteri/20261002.jsonl:12', 'fisler/uretilen/a.md',
             'plan-anlik/X.md', "yalnız Mac'te açılır", 'LOCAL · iş', 'DENETİM · tek', 'TEK A denetçisi', 'kullanıcı 06:5x', 'Recla Move',
             'Orkestra Şefi', 'Savaş Lordu', 'Lider robot', 'uç 7e51674d',
             # Onarım 1: denetçinin bulduğu üç iz birebir + aynı ailenin kardeşleri
             '/* CryptoHighway · kendi markası (ZINCIR-RENK-KARARI §3-4: logo SVG) */', '(S16 · A13 · A24; jetonlar)',
             'prototip/palet-site.css data-pp="ppb"', '<meta name="recla-uretici" content="kur_zincir_cryptohighway">',
             '#FF0033 yok', 'Gövde · S16 değerleri', 'A24 "hayir renkler"', 'anayasa A7 gereği', 'D9 · V3', 'tools/kur/x.js',
             'uret.py', 'olc.mjs', 'karar §3', 'PPB jetonları', 'C3 v2 metni', 'Ö6 paketi', 'denetçi bulgusu', 'SONUC dosyası', '03-ANAYASA']
    kacan = [o for o in ornek if not gizlilik(o)]
    temiz = ['CryptoHighway · 2 Eki 2026', 'Strategic Marketing · K1481', '%232DD4A8', 'id6758083635', '03:59 okuması',
             'Highway Pass - Premium (Season 3) ₺249,99', 'App Store yaş sınırı 18+', 'iPhone 15 · A16 çipi', 'FIRE_MASTER, KEYBOARD',
             "cryptohighway.app ana sayfasında 2 Eki 03:59'da okunan: 3 / 10.000", 'Ultimate ₺1,799.99', 'support@cryptohighway.app']
    yanlis = [o for o in temiz if gizlilik(o)]
    print(f'kırmızı örnek: {len(ornek) - len(kacan)}/{len(ornek)} yakalandı · temizde yanlış alarm {len(yanlis)}/{len(temiz)}', kacan, yanlis)
    sys.exit(0 if not kacan and not yanlis else 1)

if '--tara' in sys.argv:
    # yayın dosyalarını (ya da '-' ile stdin) yeni desenle tara: iz varsa çıkış 1
    toplam = 0
    for y in sys.argv[sys.argv.index('--tara') + 1:]:
        bul = gizlilik(sys.stdin.read() if y == '-' else Path(y).read_text(encoding='utf-8'))
        toplam += len(bul)
        print(f'{y}: iz {len(bul)}', sorted({b for _, b in bul})[:12])
    sys.exit(1 if toplam else 0)

VARYANT = {
    # varsayılan: PPB (A24 birebir "hayir renkler recla beyni ve claude iphone gibi olacak") · ikinci seçenek: CH markası (K1832)
    'ppb': {'yol': CIKTI, 'css': PPB_GOVDE,
            'serit': "Prototip: Recla'nın, PCS Yazılım'ın oyunu CryptoHighway için hazırladığı yeni sayfa.",
            'tema': '<meta name="theme-color" content="#F9F9F7" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#151515" media="(prefers-color-scheme: dark)">'},
    'marka': {'yol': CIKTI / 'marka', 'css': '',
              'serit': "Prototip, CryptoHighway'in kendi renkleriyle: Recla'nın, PCS Yazılım'ın oyunu için hazırladığı yeni sayfa.",
              'tema': '<meta name="theme-color" content="#031822">'},
}
# E zincir-menu (2 Eki · fiş 20261002-2332 · A20 "sanki prototip tek onaylanmış ve canlıya almışız gibi" · S6 · G4): varsayılan sayfada
#   ÖRNEK/Prototip şeridi ve sayfa yolu kalkar; Recla gezinmesi / ve /app'teki ortak ana menüden gelir (kur_birlestirici.zincir_menu_bas,
#   gizlilik denetiminden sonra: blok bütün Recla sayfalarında aynı). Görünür "prototip/önizleme" 0, Recla bağı göreli ("/").
#   İkinci seçenek (marka) sayfası Onarım 1'e dek olduğu gibi kalıyordu (aşağı bak).
RC_UST = re.compile(r'<header class="rc" aria-label="Recla">.*?</header>\n', re.S)
MENU_DEGIS = [("<li><a href=\"/zincir\">Zincir önizlemesi</a></li>", "<li><a href=\"/zincir\">Zincir</a></li>", 1),
              ("<p>Bu sayfa prototiptir: arama motorlarına kapalı, site haritasında yok.</p>", "<p>Bu sayfa arama motorlarına kapalı, site haritasında yok.</p>", 1),
              ('<a href="https://recla.app/" rel="noopener">recla.app</a>', '<a href="/">recla.app</a>', 1)]
VARYANT['ppb']['menu'] = True
# Onarım 1 (3 Eki · denetçi hükmü: marka sayfasında ana menü yok + mutlak recla.app bağı): marka da aynı yoldan geçer (ÖRNEK şeridi 0 ·
#   ortak ana menü · Recla bağı göreli). Marka sayfası varsayılandan yalnız renkle ayrılır (pcssoft/marka ile aynı).
VARYANT['marka']['menu'] = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import kur_birlestirici as kb  # noqa: E402
for ad, v in VARYANT.items():
    sayfa = SAYFA.replace('@@SERIT@@', html.escape(v['serit'], quote=False)).replace('@@TEMA@@', v['tema']).replace('@@CSS_EK@@', '')
    sayfa = sayfa.replace(CSS, yorumsuz(CSS), 1).replace('</style>', yorumsuz(v['css']) + '</style>', 1)
    if v.get('menu'):
        sayfa, n = RC_UST.subn('', sayfa)
        if n != 1: sys.exit(f'DURDU: Recla şeridi {n} kez')
        for e, y, say in MENU_DEGIS:
            if sayfa.count(e) != say: sys.exit(f'DURDU: {e[:40]!r} {sayfa.count(e)} kez (beklenen {say})')
            sayfa = sayfa.replace(e, y)
    bul = gizlilik(sayfa)
    if bul:
        sys.exit(f'GİZLİLİK: {ad} sayfasında {len(bul)} iz: {bul[:5]}')
    if v.get('menu'):
        sayfa = kb.zincir_menu_bas(sayfa)
    # E zincir-menu (2 Eki · şef: katman üreticinin içinde): kelime katmanı (kur_kelime: "müşteri" · görünür "prototip") burada uygulanır;
    #   zincirin kur_kelime --bas adımı sonra koşunca bu sayfada değişen 0 (test/e-zincir-menu).
    import kur_kelime as kk
    rel = (v['yol'] / 'index.html').relative_to(KOK).as_posix()
    if not getattr(kk, '_toplandi', False): kk.sorgu_topla(); kk._toplandi = True
    sayfa = kk.prototip_html(kk.donustur(sayfa, rel)[0])
    if kk.kalan(sayfa): sys.exit(f'DURDU: {rel} kelime katmanından sonra müşteri {kk.kalan(sayfa)}')
    v['yol'].mkdir(parents=True, exist_ok=True)
    (v['yol'] / 'index.html').write_text(sayfa, encoding='utf-8')
    print('yazıldı', ad, v['yol'] / 'index.html', len(sayfa.encode()), 'bayt · gizlilik izi 0')
llms = LLMS.read_text(encoding='utf-8')
if gizlilik(llms):
    sys.exit(f'GİZLİLİK: llms.txt {gizlilik(llms)[:5]}')
(CIKTI / 'llms.txt').write_text(llms, encoding='utf-8')
print('SSS', len(SSS), '· TR anahtar', len(TR), '· llms.txt gizlilik izi 0')
