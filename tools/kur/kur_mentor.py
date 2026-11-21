# -*- coding: utf-8 -*-
"""E dalgası · mentor · /mentor ve /zincir/cryptohighway/mentor sayfalarını basar (YALNIZ PROTOTİP, şef Recla Move [2480c3] 2 Eki).

Kaynak (elle sayı/durum yazılmaz):
  tools/kur/mentor/mentor.json               ← Robotlar/site/cikti/20261002-mentor-prototip/site/veri/mentor.json (Ö7 KABUL, 3 onarım)
  tools/kur/mentor/portal-cryptohighway.json ← aynı klasörün portal-cryptohighway.json'u (karar dosyası satırlarına iğneli)
  robots.html                                ← sistem durumları basım anında buradan okunur (açık · yapım aşamasında · satırı yok)
  tools/kur/kimlikler3.js                    ← Kaynak İzi çip sözlüğü, sayfanın kimliklerine kırpılır; eksik ad kimlik_ekle.ad_bul ile karttan
  vaka/bekirzade-kurtarma/index.html         ← ortak baş bloğu (<!--rc-proto--> … <!--/rc-proto-->) bayt bayt; son basım (kur_pb_v2_site,
                                               kur_cerceve, kur_tek_sahne) bu bloğu yeniler
Sayfa canlıdaki adresinde (E-ADIMI madde 3 · 5 · 6 · 9): tek birincil çağrı (/#teshis-formu, sitenin kendi çağrı metni), "önizleme" şeridi,
noindex, sitemap'e girmez. Zincir sayfası ad çakışmasız alt yolda (/zincir/cryptohighway/mentor).
Kapılar (biri tutmazsa DURUR, dosya yazılmaz): "müşteri" · "ders" (S15: Kaynak İzi) · "bakım" · iç unvan · #FF0033/#E0002E · sayfanın kendi
stilinde rgba(0,0,0,…) · izin dışı hex (fr.mjs izin kümesi) · tanımsız durum.

  python3 tools/kur/kur_mentor.py            # basar
  python3 tools/kur/kur_mentor.py --sina     # kırmızı örnekler: her kapı yakalamalı, yazmaz
"""
import datetime, html, json, pathlib, re, subprocess, sys
import tek_dil as TD   # tek tasarım dili: sözleşme işareti yazmadan hemen önce (TEK-DIL.md §3 K3)
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
KUR = K / "tools" / "kur"
sys.path.insert(0, str(KUR))
E = html.escape
import tek_dil
from ipucu import IZ_NASIL_TR   # çipli sayfanın açıklama cümlesi (ipucu kapısı, kural 4): elle yazılmaz
ALAN = "Strategic Marketing"   # Mentor'un 12 adımı Strategic Marketing başvuru metninden (KAYNAK-ESLEME D1); çip okunur adla (GİZLİLİK)
CAGRI_HREF = "/#teshis-formu"
CAGRI_METIN = "On beş dakikalık alıcı kaçağı teşhisini al"          # index.html k13 · vaka sayfaları ile aynı metin (madde 3: aynı forma)
CAGRI_NOT = "Basınca ana sayfadaki kısa form açılır: ad, telefon, işletme adı. Teşhis ücretsiz. Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si. Ölçülen yeni kârdan %10 performans payı. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir."   # madde 4 (K180 · K957)
YASAK = [
    (re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])[Dd]ers"), "ders (S15: Kaynak İzi)"),
    (re.compile(r"(?i)bakım"), "bakım (abonelik dili)"),
    (re.compile(r"(?i)recla move|orkestra şefi|savaş lordu|lider robot|first systemized"), "iç unvan"),
    (re.compile(r"(?i)dojo|\bTRW\b|real world|kampüs"), "kaynağın özel adı"),
    (re.compile(r"(?i)#FF0033|#E0002E"), "#FF0033 / #E0002E (PPB değil)"),
]


# GİZLİLİK (şef 18:1x, PARALEL-E-DALGASI.md): yayına giden dosyada iç yol, Mac notu, iç fiş/defter başlığı, commit kısaltması,
#   kullanıcı saat damgası 0. Kapı basılan dosyanın TAMAMINA (ortak baş bloğu dahil) uygulanır; üretici gömülü betikteki yorumları süzer.
GIZLI = re.compile(r"Bilinc/|Robotlar/|/Users/|eylem-defteri|plan-anlik|fisler/|Mac'te|LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·|TEK A[ ·]"
                   r"|[Kk]ullanıcı[^.\n<]{0,30}\d{1,2}:\d[0-9x]|\d{1,2}:\dx(?![A-Za-z])|fiş \d{8}|\.md:\d"
                   r"|(?<![0-9A-Za-z])(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,12}(?![0-9A-Za-z])"
                   r"|ONARIM \d|[Oo]narım \d|\d{1,2} (?:Eyl|Eki) \d\d:\d\d|Mac’te|[Ee]ylem defteri|Bilinc\\")


def gizli_kapi(ad, t):
    return ["%s: gizli iç bilgi → %r" % (ad, t[max(0, m.start() - 30):m.end() + 20]) for m in GIZLI.finditer(t)]


def yorum_sil(js):
    """Gömülen betikteki /* … */ yorumları (iç tarih, kullanıcı saati) yayına çıkmaz."""
    return re.sub(r"/\*.*?\*/", "", js, flags=re.S)


def dur(m):
    raise SystemExit("DURDU: " + m)


def proto_blok():
    s = (K22.yol(K, "vaka/bekirzade-kurtarma/index.html")).read_text(encoding="utf-8")
    i, j = s.index("<!--rc-proto-->"), s.index("<!--/rc-proto-->") + len("<!--/rc-proto-->")
    return blok_yorum_sil(s[i:j])


def blok_yorum_sil(b):
    """Ortak baş bloğunun satır içi betiklerindeki // iç yorumları (onarım, şef, tarih-saat izleri) yayına çıkmaz. Yalnız boşluktan sonra
    gelen // silinir (adresteki https:// dokunulmaz); /* */ da süzülür. Sonuç sayfada konsol hatası 0 ile ölçülür (mentor_olc.mjs)."""
    def sus(m):
        ac, ic, kap = m.group(1), m.group(2), m.group(3)
        if "src=" in ac:
            return m.group(0)
        ic = re.sub(r"[ \t]+//[^\n]*", "", ic)
        ic = re.sub(r"(?m)^//[^\n]*\n?", "", ic)
        return ac + yorum_sil(ic) + kap
    b = re.sub(r"(<script[^>]*>)(.*?)(</script>)", sus, b, flags=re.S)
    return re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m: m.group(1) + yorum_sil(m.group(2)) + m.group(3), b, flags=re.S)


def kurum_jsonld():
    s = (K22.yol(K, "vaka/bekirzade-kurtarma/index.html")).read_text(encoding="utf-8")
    d = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S).group(1))
    return [n for n in d["@graph"] if n.get("@id") in ("https://recla.app/#kurum", "https://recla.app/#site")]


def izin_hex():
    """fr.mjs ile aynı izin kümesi: Recla Beyni @eeab1bc3 ∪ Claude iPhone (pb2_katman.src.css) ∪ #F3F3F0 #111111 #6E6D68 (PPB, S16)."""
    def hx(t):
        out = set()
        for m in re.finditer(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b", t):
            h = m.group(1).upper()
            out.add(h if len(h) == 6 else "".join(c * 2 for c in h))
        return out
    gor = lambda t: re.sub(r"<(mask|clipPath|defs|symbol)\b[\s\S]*?</\1>", "", t)
    rb = subprocess.run(["git", "-C", str(K), "show", "eeab1bc3:beyin/index.html"], capture_output=True, text=True, check=True).stdout
    return hx(gor(rb)) | hx(gor((KUR / "pb2_katman.src.css").read_text(encoding="utf-8"))) | {"F3F3F0", "111111", "6E6D68"}


def durumlar():
    """robots.html'den sistem durumu: kurulu → açık · insa → yapım aşamasında · satırı yok → henüz tanımlanmadı."""
    s = (K22.yol(K, "robots.html")).read_text(encoding="utf-8")
    d = {}
    for m in re.finditer(r'<div class="sistem"><div class="ad"><span data-i18n="k\d+">([^<]+)</span></div><span class="durum ([\w-]+)">', s):
        d.setdefault(m.group(1), m.group(2))
    return d


DURUM = {"kurulu": ("d-acik", "açık"), "insa": ("d-insa", "yapım aşamasında, henüz çalışmıyor"), None: ("d-yok", "henüz tanımlanmadı")}


def kimlik_js(ids):
    """kimlikler3.js'i sayfanın kimliklerine kırp (kur_cevap.kim_kirp ile aynı kural); eksik ad karttan (kimlik_ekle.ad_bul),
    yasaklı kaynak adı taşıyan ad sözlüğe girmez (çip yalnız kodu gösterir)."""
    import kimlik_ekle
    t = (KUR / "kimlikler3.js").read_text(encoding="utf-8")
    tut = set(ids)
    eklenen, dusen = {}, []
    for ad in ("RC_KIMLIK", "RC_SOZ"):
        m = re.search(r"(window\.%s = )(\{.*?\})(;\n)" % ad, t, re.S)
        if not m:
            dur("kimlikler3.js: %s yok" % ad)
        d = {k: v for k, v in json.loads(m.group(2)).items() if k in tut}
        if ad == "RC_KIMLIK":
            for i in sorted(tut):
                if i not in d:
                    try:
                        import kur_kampus as _kk           # B63: karttan gelen adın kampüs eki çıkar (çip "<kimlik> · <başlık>")
                        d[i] = _kk.kampus_sil(kimlik_ekle.ad_bul(i))
                        eklenen[i] = d[i]
                    except SystemExit as e:
                        dusen.append((i, str(e)))
            for i in list(d):
                if kimlik_ekle.YASAK.search(d[i]):
                    dusen.append((i, "yasaklı ad: " + d[i]))
                    del d[i]
        t = t[:m.start(2)] + json.dumps(d, ensure_ascii=False).replace("</", "<\\/") + t[m.end(2):]
    return yorum_sil(t), eklenen, dusen


def bas_dosya(yol, baslik, aciklama, iz, govde, ids, stil):
    url = "https://recla.app" + yol
    graf = kurum_jsonld() + [
        {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
            {"@type": "ListItem", "position": n + 1, "name": ad, "item": "https://recla.app" + y} for n, (ad, y) in enumerate(iz)]},
        {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": baslik, "description": aciklama, "inLanguage": "tr",
         "isPartOf": {"@id": "https://recla.app/#site"}, "publisher": {"@id": "https://recla.app/#kurum"}, "breadcrumb": {"@id": url + "#iz"}}]
    kim, eklenen, dusen = kimlik_js(ids)
    bas = ('<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
           '<link rel="canonical" href="%s"><meta name="robots" content="noindex,nofollow"><meta property="og:type" content="website">'
           '<meta property="og:url" content="%s"><meta property="og:title" content="%s"><meta property="og:description" content="%s">'
           '<meta property="og:image" content="https://recla.app/public/og-cover.png"><meta property="og:locale" content="tr_TR">'
           '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
           '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
           '<style>\n:root{color-scheme:light dark}\nhtml,body{margin:0}\nimg{max-width:100%%}\n[hidden]{display:none!important}\n</style>\n'
           '<title>%s</title>\n<meta name="description" content="%s">\n<style>\n%s\n</style>\n<script type="application/ld+json">%s</script>\n'
           % (url, url, E(baslik), E(aciklama), E(baslik), E(aciklama), stil, json.dumps({"@context": "https://schema.org", "@graph": graf}, ensure_ascii=False).replace("</", "<\\/")))
    ust = ('<header class="ust giris"><svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'
           '<div><div class="marka">Recla</div><div class="alt">satış robotu</div></div></header>')
    izh = '<nav class="iz" aria-label="Sayfa yolu"><ol>' + "".join(
        ('<li aria-current="page">%s</li>' % E(ad)) if n == len(iz) - 1 else ('<li><a href="%s">%s</a></li>' % (y, E(ad))) for n, (ad, y) in enumerate(iz)) + "</ol></nav>"
    imza = ('<p class="imza">Recla · hello@recla.app · <a class="tel" href="tel:+905352072606">+90 535 207 26 06</a> · <a href="/kvkk">KVKK</a> · <a href="/iletisim">İletişim</a><br>PCS YAZILIM ORGANİZASYON LTD. ŞTİ. · '
            'Zaim Teknopark · Halkalı Merkez Mah. Halkalı Cad. 281/24 No:53 Küçükçekmece/İSTANBUL · MERSİS 0723082209700001</p>')
    tam = (bas + proto_blok() + '</head><body><script>document.documentElement.className+=" js"</script><main class="sayfa">' + ust + izh + govde + imza
           + "</main><script>\n" + kim + "\n</script>\n</body></html>\n")
    return tam, eklenen, dusen


STIL = r"""
:root{
  --zemin:#F6F4EF; --kart:#FCFBF8; --cip:#EFEDE7; --cip2:#F0EFEC; --murekkep:#1E1D1A; --soluk:#5B564F; --cizgi:rgba(30,29,26,.10);
  --vurgu:#C85A3A; --vurgu-metin:#A03F24; --vurgu-acik:rgba(200,90,58,.14); --bekle:#E8B45A; --bekle-metin:#8A5A00; --pill:#1E1D1A; --pill-yazi:#F6F4EF;
  --golge-rgb:18,17,16; --golge:0 2px 14px rgba(var(--golge-rgb),.07); --golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.14);
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif; --serif:var(--sans); --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,monospace;
}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --zemin:#1B1A17; --kart:#232220; --cip:#2E2C28; --cip2:#363635; --murekkep:#F6F4EF; --soluk:#A9A69C; --cizgi:rgba(246,244,239,.12);
  --vurgu:#E07A57; --vurgu-metin:#F0A188; --vurgu-acik:rgba(224,122,87,.18); --bekle-metin:#E8B45A; --pill:#F6F4EF; --pill-yazi:#1B1A17;
  --golge:0 2px 14px rgba(var(--golge-rgb),.35); --golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.5);
}}
:root[data-theme="dark"]{
  --zemin:#1B1A17; --kart:#232220; --cip:#2E2C28; --cip2:#363635; --murekkep:#F6F4EF; --soluk:#A9A69C; --cizgi:rgba(246,244,239,.12);
  --vurgu:#E07A57; --vurgu-metin:#F0A188; --vurgu-acik:rgba(224,122,87,.18); --bekle-metin:#E8B45A; --pill:#F6F4EF; --pill-yazi:#1B1A17;
  --golge:0 2px 14px rgba(var(--golge-rgb),.35); --golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.5);
}
*{box-sizing:border-box}
body{margin:0;background:var(--zemin);color:var(--murekkep);font-family:var(--sans);font-size:17px;line-height:1.55;-webkit-font-smoothing:antialiased}
.sayfa{max-width:720px;margin:0 auto;padding-inline:20px;padding-block:52px 140px}
a{color:inherit;text-underline-offset:3px}
h1,h2,h3{font-family:var(--serif);font-weight:700;letter-spacing:-.02em;text-wrap:balance;margin:0}
h1{font-size:clamp(28px,6.6vw,40px);line-height:1.12}
h2{font-size:clamp(22px,5vw,27px);line-height:1.25}
h3{font-size:18px;line-height:1.3}
p{margin:0}
.ust{display:flex;align-items:center;gap:12px;margin-bottom:34px}
.ust svg{width:22px;height:32px;flex:none}
.ust .marka{font-family:var(--serif);font-size:24px;font-weight:700;letter-spacing:-.02em}
.ust .alt{font-size:14px;color:var(--soluk)}
.iz ol{list-style:none;margin:0 0 18px;padding:0;display:flex;flex-wrap:wrap;gap:4px 8px;font-size:13.5px;color:var(--soluk)}
.iz li+li::before{content:"\203A";margin-right:8px}
.iz a{color:var(--soluk);display:inline-block;min-height:24px;line-height:24px}
.hero{padding-block:6px 30px}
.hero h1{margin:14px 0 12px}
.hero .alt{font-size:17px;max-width:56ch}
.serit-ornek{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:baseline;background:var(--vurgu-acik);color:var(--vurgu-metin);border-radius:14px;padding:10px 14px;font-size:14.5px;line-height:1.5}
.serit-ornek b{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.cagri{margin-top:22px;display:grid;gap:10px;justify-items:start}
.cagri-not{font-size:14.5px;color:var(--soluk);max-width:52ch}
.pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--pill);color:var(--pill-yazi);border:0;border-radius:99px;padding:15px 24px;font:600 16px/1.25 var(--sans);cursor:pointer;box-shadow:var(--golge-buyuk);text-decoration:none;min-height:48px;text-align:center}
.pill:focus-visible,.ikincil:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.ikincil{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--murekkep);text-decoration:underline;text-decoration-color:var(--cizgi);text-decoration-thickness:2px}
.ikincil:hover{text-decoration-color:var(--vurgu)}
.olgu{display:flex;flex-wrap:wrap;gap:6px 18px;margin:18px 0 0;padding:0;list-style:none;font-size:15px;color:var(--soluk)}
.olgu b{color:var(--murekkep);font-variant-numeric:tabular-nums}
.bolum{padding-block:30px;border-top:1px solid var(--cizgi)}
.bolum>h2{margin-bottom:6px}
.bolum>p{margin-top:8px;font-size:16px;color:var(--soluk);max-width:60ch}
.ilk{background:var(--kart);border-radius:18px;box-shadow:var(--golge);padding:16px 18px;margin-top:14px;display:grid;gap:6px}
.ilk b{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--vurgu-metin)}
.sistemler{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:8px}
.sistemler li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;background:var(--kart);border-radius:14px;padding:10px 14px;box-shadow:var(--golge);font-size:15.5px}
.durum{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;color:var(--soluk)}
.durum i{width:9px;height:9px;border-radius:50%;flex:none;display:inline-block}
.d-acik i{background:var(--murekkep)}.d-acik{color:var(--murekkep);font-weight:600}
.d-insa i{background:var(--bekle)}
.d-yok i{border:2px solid var(--soluk)}
.adim-nav{display:flex;flex-wrap:wrap;gap:6px;margin:16px 0 0}
.adim-nav a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border-radius:22px;background:var(--cip);text-decoration:none;font-weight:600;font-variant-numeric:tabular-nums}
.adimlar{display:grid;gap:10px;margin-top:14px}
details.adim{background:var(--kart);border-radius:18px;box-shadow:var(--golge);min-width:0;scroll-margin-top:84px}
details.adim>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:44px minmax(0,1fr) 20px;gap:12px;align-items:center;padding:12px 16px;min-height:64px}
details.adim>summary::-webkit-details-marker{display:none}
.no{width:44px;height:44px;border-radius:22px;background:var(--cip);display:grid;place-items:center;font-weight:700;font-variant-numeric:tabular-nums}
details.adim[open] .no{background:var(--pill);color:var(--pill-yazi)}
.cikti{display:block;font-size:14px;color:var(--soluk);margin-top:2px}
.ok{width:20px;height:20px;transition:transform .15s}
details.adim[open] .ok{transform:rotate(180deg)}
.adim-ic{padding:0 16px 16px;display:grid;gap:12px}
.bag{margin:0;display:grid;gap:6px;font-size:14.5px}
.bag div{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px}
.bag dt{color:var(--soluk)}
.bag dd{margin:0;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center}
.kutular{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
.kutu{border-radius:14px;background:var(--zemin);padding:12px 14px}
.kutu h4{margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk);font-weight:600}
.kutu.hata h4{color:var(--vurgu-metin)}
.kutu p{font-size:15.5px;line-height:1.5}
.izler{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--soluk)}
ul.duz{margin:12px 0 0;padding-left:20px;display:grid;gap:6px;font-size:16px}
.sozluk{margin:12px 0 0;display:grid;gap:10px;font-size:15.5px}
.sozluk dt{font-weight:600}
.sozluk dd{margin:2px 0 0;color:var(--soluk)}
.gezin{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:4px 16px}
.imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:28px;line-height:1.6}
.imza a{display:inline-block;min-height:24px;line-height:24px}
.guncel{font-size:13px;color:var(--soluk);margin-top:18px;text-align:center}
.k{font-family:var(--mono);font-size:11px;letter-spacing:.02em;color:var(--soluk);background:var(--cip);border-radius:6px;padding:1px 6px;white-space:nowrap;vertical-align:middle;cursor:help;position:relative;border:0}
.k:hover,.k:focus,.k.acik{color:var(--murekkep);background:var(--cip2);outline:none}
.k .k-balon{display:none;position:absolute;left:0;bottom:calc(100% + 8px);background:var(--pill);color:var(--pill-yazi);font-family:var(--sans);font-size:13px;line-height:1.4;padding:10px 12px;border-radius:12px;white-space:normal;width:max-content;max-width:300px;box-shadow:var(--golge-buyuk);z-index:30;letter-spacing:0;text-align:left;font-weight:400;cursor:default}
.k.acik .k-balon{display:block}
.k .k-balon.alt{bottom:auto;top:calc(100% + 8px)}
.k .k-balon b{display:block;font-weight:600}
.k .k-balon u{display:block;margin-top:6px;text-decoration:none;opacity:.72;font-size:11.5px}
.k .k-balon i{display:block;margin-top:8px;padding-top:8px;border-top:1px solid var(--cizgi);font-style:italic;font-size:14.5px;line-height:1.45}
/* portal */
.ozet-cumle{font-size:19px;font-weight:600;margin-top:16px;max-width:52ch}
.sayim{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:15px;margin-top:14px}
.cubuk{display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--cip);margin-top:8px}
.cubuk i{display:block;height:100%}
.c-yapildi{background:var(--murekkep)}.c-plan{background:var(--vurgu)}.c-kismen{background:var(--bekle)}.c-baslamadi{background:transparent}
.isaret{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:600;white-space:nowrap}
.isaret i{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}
.isaret.yapildi i{background:var(--murekkep)}
.isaret.plan i{background:var(--vurgu)}.isaret.plan{color:var(--vurgu-metin)}
.isaret.kismen i{background:var(--bekle)}.isaret.kismen{color:var(--bekle-metin)}
.isaret.baslamadi i{border:2px solid var(--soluk)}.isaret.baslamadi{color:var(--soluk)}
.sirada{background:var(--kart);border-radius:18px;box-shadow:var(--golge-buyuk);padding:16px 18px;margin-top:18px;display:grid;gap:6px;border-left:4px solid var(--vurgu)}
.sirada .ust-sat{font-size:11.5px;font-weight:700;color:var(--vurgu-metin);text-transform:uppercase;letter-spacing:.08em}
ol.adim-liste{list-style:none;margin:14px 0 0;padding:0;background:var(--kart);border-radius:18px;box-shadow:var(--golge)}
ol.adim-liste li{display:grid;grid-template-columns:40px minmax(0,1fr);gap:2px 12px;padding:14px 16px;border-top:1px solid var(--cizgi)}
ol.adim-liste li:first-child{border-top:0}
.mno{width:40px;height:40px;border-radius:20px;background:var(--cip);display:grid;place-items:center;font-weight:700;grid-row:span 3;font-variant-numeric:tabular-nums}
.sat1{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;align-items:center}
.adim-ozet{font-size:15px}
.kanitlar{display:flex;flex-wrap:wrap;gap:0 14px;font-size:13.5px;color:var(--soluk)}
.kanitlar a{display:inline-flex;align-items:center;min-height:32px}
.kanitlar span{display:inline-flex;align-items:center;min-height:32px}
@media (min-width:760px){.kutular{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){.ok{transition:none}}
"""


def cagri(baslik=None, ac=None):
    s = ""
    if baslik:
        s += "<h2>%s</h2>" % E(baslik)
    if ac:
        s += "<p>%s</p>" % E(ac)
    return s + '<div class="cagri"><a class="pill" href="%s">%s</a><p class="cagri-not">%s</p></div>' % (CAGRI_HREF, E(CAGRI_METIN), E(CAGRI_NOT))


def gezin(liste):
    return '<section class="bolum" aria-labelledby="gezinBaslik"><h2 id="gezinBaslik">Buradan nereye</h2><ul class="gezin">' + "".join(
        '<li><a class="ikincil" href="%s">%s</a></li>' % (y, E(ad)) for ad, y in liste) + "</ul></section>"


def tarih(s):
    """'2026-10-02 10:08' → '2 Ekim 2026, 10:08' (sayfada sabit saat değil, verinin kendi saati)."""
    AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
    d = datetime.datetime.strptime(s[:16], "%Y-%m-%d %H:%M")
    return "%d %s %d, %s" % (d.day, AY[d.month - 1], d.year, d.strftime("%H:%M"))


def mentor_sayfa(v, dur_tab, basim):
    sis = []
    for a in v["adimlar"]:
        for s in a["sistem"]:
            if s not in sis:
                sis.append(s)
    def dz(s):
        sinif, yazi = DURUM.get(dur_tab.get(s), DURUM[None])
        return '<span class="durum %s"><i></i>%s</span>' % (sinif, E(yazi))
    onayli = [str(a["no"]) for a in v["adimlar"] if a["onay"]]
    ids = []
    g = []
    g.append('<section class="hero"><p class="serit-ornek" role="note"><b>Önizleme</b><span>Recla\'nın senin işinde kuracağı yol bu. '
             'Sayfa henüz yayında değil; adımların uygulamadaki tuşu yapım aşamasında. Sistem durumları gerçek kayıttan.</span></p>'
             '<h1>Mentor: işin 12 adımda</h1>'
             '<p class="alt">İşin üç bölümde, 12 adımda ilerler. Recla her adımın işini yapar; dışarı giden her şeyi önce sen onaylarsın. '
             'Her adımın altında dayandığı kaynağın Kaynak İzi kodu yazar.</p>'
             + cagri() +
             '<ul class="olgu"><li><b>%d</b> adım</li><li><b>%d</b> bölüm</li><li><b>%d</b> kutu</li><li>Onay isteyen adım: <b>%s</b></li></ul></section>'
             % (len(v["adimlar"]), len(v["bolumler"]), v["kutu"], ", ".join(onayli)))
    g.append('<section class="bolum" aria-labelledby="ilkBaslik"><h2 id="ilkBaslik">İlk adım</h2><div class="ilk"><b>Kendin başlamak istersen</b>'
             '<p>1. adımla başla: işini kimin için yaptığını tek cümleyle yaz.</p>'
             '<a class="ikincil" href="#adim-1">1. adımı aç</a></div>'
             '<div class="ilk"><b>Birlikte başlamak istersen</b><p>Teşhis görüşmesi iste; görüşmede işinin bu yolun hangi adımında durduğunu ve sıradakini yazılı alırsın.</p>'
             '<a class="ikincil" href="#cagriBaslik">Görüşmeye git</a></div></section>')
    g.append('<section class="bolum" aria-labelledby="sisBaslik" id="sistemler"><h2 id="sisBaslik">Bu yolu yürüten sistemler</h2>'
             '<p>Durumlar <a href="/robots">robotlar sayfasından</a> okunur; robotlar sayfasının ölçüm anı: %s. Robotlar sayfasında satırı olmayan sistem «henüz tanımlanmadı» görünür.</p>'
             '<ul class="sistemler">%s</ul></section>'
             % (E(tarih(basim)), "".join("<li><span>%s</span>%s</li>" % (E(s), dz(s)) for s in sis)))
    g.append('<section class="bolum" aria-labelledby="yolBaslik"><h2 id="yolBaslik">12 adım</h2><p>Bir adıma dokun: ne, neden, nasıl ve kaçınılacak hata açılır.</p>'
             '<nav class="adim-nav" aria-label="Adımlar">%s</nav>' % "".join(
                 '<a href="#adim-%d" aria-label="%d. adım: %s">%d</a>' % (a["no"], a["no"], E(a["ad"]), a["no"]) for a in v["adimlar"]))
    KUTU = [("ne", "Ne"), ("neden", "Neden"), ("nasil", "Nasıl"), ("hata", "Kaçınılacak hata")]
    for b in v["bolumler"]:
        g.append('<h3 style="margin-top:26px">%d. bölüm · %s</h3><p style="margin-top:4px;font-size:15.5px;color:var(--soluk)">%s</p><div class="adimlar">'
                 % (b["no"], E(b["ad"]), E(b["ac"])))
        for a in [x for x in v["adimlar"] if x["bolum"] == b["no"]]:
            ids += a["iz"]["kimlik"]
            g.append(
                '<details class="adim" id="adim-%d"%s><summary><span class="no">%d</span><span><b>%s</b><span class="cikti">Çıktı: %s</span></span>'
                '<svg class="ok" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg></summary>'
                '<div class="adim-ic"><dl class="bag"><div><dt>Motor</dt><dd>%s · %s</dd></div><div><dt>Sistem</dt><dd>%s</dd></div><div><dt>Robot</dt><dd>Recla</dd></div>'
                '<div><dt>Araç</dt><dd>%s</dd></div><div><dt>Onay</dt><dd>%s</dd></div></dl><div class="kutular">%s</div>'
                '<div class="izler"><span>Kaynak İzi</span>%s</div><p><a class="ikincil" href="/app#/adim/%d">Bu adımı uygulamada aç</a></p></div></details>'
                % (a["no"], " open" if a["no"] == 1 else "", a["no"], E(a["ad"]), E(a["cikti"]), E(ALAN), E(a["motor"]),
                   " ".join(E(s) + " " + dz(s) for s in a["sistem"]),
                   E(" · ".join(a["arac"])) if a["arac"] else "araç yok, iş Recla'nın kendi yazısı",
                   "<b>dışarı gitmeden önce sen onaylarsın</b>" if a["onay"] else "gerekmez, iş içeride kalır",
                   "".join('<div class="kutu%s"><h4>%s</h4><p>%s</p></div>' % (" hata" if k == "hata" else "", ad, E(a[k])) for k, ad in KUTU),
                   " ".join('<span class="iz-ad">%s ·</span> <code class="k">%s</code>' % (E(ALAN), E(i)) for i in a["iz"]["kimlik"]), a["no"]))
        g.append("</div>")
    g.append("</section>")
    z = v["zincir"]
    g.append('<section class="bolum" aria-labelledby="ornekBaslik"><h2 id="ornekBaslik">Örnek iş: CryptoHighway</h2>'
             '<p>Bir iş ortağı bu yolu kendi sayfasında böyle izler: hangi adımın kararı yazıldı, hangisi bitti, sırada ne var. Örnek iş CryptoHighway, PCS Yazılım\'ın kendi işi.</p>'
             '<p><a class="ikincil" href="/zincir/cryptohighway/mentor">CryptoHighway yolun neresinde</a></p>'
             '<p>Dört site (%s) beşer halkadan geçiyor: %s. %d halkanın %d tanesi tam, %d tanesi kısmen, %d tanesi yapılmadı (kayıt %s). Bu halkalar Mentor\'un 12 adımı değil, zincir işinin kendi basamakları.</p>'
             '<p><a class="ikincil" href="/zincir">Zinciri aç</a></p></section>'
             % (E(", ".join(z["siteler"])), E(", ".join(z["halkalar"]).lower()), z["toplam"], z["tam"], z["kismen"], z["yok"], E(tarih(z["saat"]))))
    g.append('<section class="bolum" aria-labelledby="neBaslik"><h2 id="neBaslik">Mentor ne değildir</h2><ul class="duz">'
             '<li>Satılan bir kurs değil. Recla aylık abonelikle çalışır; adımların senin işinde yürütülmesi aboneliğin içindedir.</li>'
             '<li>Ücretsiz olan: teşhis görüşmesi ve bu sayfa.</li>'
             '<li>Dışarı giden her mesaj (davet, taslak, karşılaştırma) senin onayınla gider.</li></ul></section>')
    g.append('<section class="bolum" aria-labelledby="sozBaslik"><h2 id="sozBaslik">Bu sayfadaki adlar</h2><dl class="sozluk">'
             '<div><dt>Uygulamada</dt><dd>recla.app/app\'te select system\'den Strategic Marketing seçilince bu 12 adım tuş olur. Tuşa basınca iş Aktif İşler\'e, '
             'onay isteyen iş Onay\'a düşer. Bu bölüm yapım aşamasında. <a class="ikincil" href="/app">Uygulamayı aç</a> '
             '</dd></div>'   # KİKS §EQ: /app/mentor emekli (tek /app); bağ kalktı
             '<div><dt>Motor · §</dt><dd>Strategic Marketing motorunun bölüm numarası; adım uygulamada bu bölümün altında durur.</dd></div>'
             '<div><dt>Onay</dt><dd>Dışarı gidecek her iş önce senin önüne gelir; sen onaylamadan gitmez.</dd></div>'
             '<div><dt>Kaynak İzi</dt><dd>Adımın altındaki kısa kod, adımın dayandığı kayıtlı kaynağın kimliği. %s</dd></div>'
             '<div><dt>Recla Beyni</dt><dd>Sayfanın üstündeki şerit: Recla\'nın robotlarını ve sistemlerini durumuyla gösterir.</dd></div></dl></section>' % E(IZ_NASIL_TR))
    g.append('<section class="bolum" aria-labelledby="cagriBaslik">' + cagri("Yolun hangi adımında olduğunu birlikte bulalım",
             "Teşhis görüşmesinde işinin nereden alıcı kaçırdığına birlikte bakarız.").replace("<h2>", '<h2 id="cagriBaslik">', 1) + "</section>")
    g.append(gezin([("Ana sayfa", "/"), ("Uygulama", "/app"), ("Robotlar", "/robots"), ("Zincir", "/zincir"),
                    ("CryptoHighway yolun neresinde", "/zincir/cryptohighway/mentor"), ("CryptoHighway sitesi", "/zincir/cryptohighway"),
                    ("Vakalar", "/vaka")]))   # KİKS §EQ: tek /app, kamuda The Run Keyboard bağı yok
    g.append('<p class="guncel">Son güncelleme: %s</p>' % E(tarih(v["uretildi"])))
    return "".join(g), ids


def portal_sayfa(m, p):
    ad = lambda n: next(a["ad"] for a in m["adimlar"] if a["no"] == n)
    def kanit(k):
        if not k:
            return "<span>kanıt yok</span>"
        out = []
        for x in k:
            if x["kimlik"] == "k6fe4a151":        # CryptoHighway prototip sayfası → zincirdeki yeri (e-cryptohighway işçisinin sayfası)
                out.append('<a href="/zincir/cryptohighway">%s</a>' % E(x["ad"]))
            else:
                out.append("<span>%s</span>" % E(x["ad"]))   # iç kaydın satır numarası yayına çıkmaz (GİZLİLİK)
        return "".join(out)
    sira = ["yapildi", "plan", "kismen", "baslamadi"]
    top = len(p["adimlar"])
    if sum(p["sayim"].values()) != top or any(sum(1 for x in p["adimlar"] if x["durum"] == d) != p["sayim"][d] for d in sira):
        dur("portal sayımı adımlarla tutmuyor")
    s = p["sirada"]
    g = []
    # Onarım 1 (3 Eki · A20 "sanki prototip tek onaylanmış ve canlıya almışız gibi" · test/e-zincir-menu /zincir'in tamamı): "Önizleme" etiketi ve
    #   "henüz yayında değil" kalkar; sayfanın ne olduğunu söyleyen açıklama kalır (EN: parca/en-ceviri.json aynı anahtar).
    g.append('<section class="hero"><p class="serit-ornek" role="note"><span>Bir iş ortağının kendi Mentor sayfası böyle görünür: '
             'CryptoHighway, PCS Yazılım\'ın kendi işi. Durumlar karar kaydından okunur.</span></p>'
             '<h1>CryptoHighway yolun neresinde</h1>'
             '<p class="alt">Mentor\'un 12 adımının her biri için bugün kayıtta ne var. Kayıt yoksa adım «başlamadı» görünür.</p>'
             '<p class="ozet-cumle">CryptoHighway şu an %d. adımda: %s. %d adımın kararı yazıldı; biten adım %s.</p>'
             '<div class="sayim">%s</div><div class="cubuk" aria-hidden="true">%s</div>%s</section>'
             % (s["no"], E(ad(s["no"])), p["sayim"]["plan"], str(p["sayim"]["yapildi"]) if p["sayim"]["yapildi"] else "yok",
                "".join('<span class="isaret %s"><i></i>%s %d</span>' % (d, E(p["durumlar"][d]), p["sayim"][d]) for d in sira),
                "".join('<i class="c-%s" style="width:%.4g%%"></i>' % (d, 100 * p["sayim"][d] / top) for d in sira), ""))   # K11: iş ortağı sayfasında Recla eylemi yok
    g.append('<section class="bolum" aria-labelledby="sBaslik"><div class="sirada"><div class="ust-sat">Sırada</div><h2 id="sBaslik">%d. %s</h2><p>%s</p>'
             '<div class="kanitlar">%s</div></div></section>'   # K11: Recla /app eylemi (/app/mentor, K10) iş ortağı sayfasında yok
             % (s["no"], E(ad(s["no"])), E(s["neden"]), kanit([s["kanit"]])))
    g.append('<section class="bolum" aria-labelledby="lBaslik"><h2 id="lBaslik">On iki adım</h2>'
             '<p>Kaynak: CryptoHighway için yazılan pazarlama karar dosyası ve prototip sayfası; ikisinden en yeni değişiklik %s. '
             'Karar dosyası Recla\'nın iç kaydı; adı yazar, bu sayfadan açılmaz.</p><ol class="adim-liste">%s</ol></section>'
             % (E(tarih(p["kayit_saati"])), "".join(
                 '<li><span class="mno">%d</span><div class="sat1"><b>%s</b><span class="isaret %s"><i></i>%s</span></div><p class="adim-ozet">%s</p>'
                 '<div class="kanitlar">%s</div></li>' % (x["no"], E(ad(x["no"])), x["durum"], E(p["durumlar"][x["durum"]]), E(x["ozet"]), kanit(x["kanit"]))
                 for x in p["adimlar"])))
    g.append('<section class="bolum" aria-labelledby="sayBaslik"><h2 id="sayBaslik">Bu sayfa neyi saymaz</h2>'
             '<p>«Plan yazıldı» işin yapıldığı demek değil; yalnız kararın yazıya geçtiği demek. «Yapıldı» için adımın çıktısı ve onay kaydı gerekir. Bugün yapıldı: %d. '
             'Mentor\'un kendi adım kaydı: %d.</p></section>' % (p["sayim"]["yapildi"], p["mentor_kaydi"]))
    # K11 (fabrika 4 Eki · A138 VD3XtFoP "only one conversion goal and one action for the visitor."): Recla teşhis çağrısı bölümü çıktı
    g.append(gezin([("CryptoHighway sitesi", "/zincir/cryptohighway"), ("Zincir", "/zincir"),
                    ("Uygulama", "/app"), ("Ana sayfa", "/"), ("Robotlar", "/robots")]))
    g.append('<p class="guncel">Son güncelleme: %s</p>' % E(tarih(p["uretildi"])))
    return "".join(g)


def gorunen(t):
    t = re.sub(r"<(script|style)\b.*?</\1>", " ", t, flags=re.S)
    t = re.sub(r"<!--.*?-->", " ", t, flags=re.S)
    return html.unescape(re.sub(r"<[^>]+>", " ", t))


def _ag(t):
    """DKS §AV (13 Eki): patronun müşterisi "müşteri" — kaynaktaki "alıcı" son katmanda (tools/kur/alici_geri.py)."""
    import alici_geri
    return alici_geri.cevir(t)[0]


def kapilar(ad, govde, stil, izin):
    sorun = []
    metin = gorunen(govde)
    # DKS §AV: 1 Eki "müşteri 0" yerine KA23 — iş ortağına "müşteri" ve tablo dışı biçim durur; patronun müşterisi izinli
    import musteri_metin
    for w in musteri_metin.gorunur_kalan(metin, ad)[0]:
        sorun.append("%s: tablo dışı \"müşteri\" (KA23) → %r" % (ad, w))
    for rx, neden in YASAK:
        for m in rx.finditer(metin):
            sorun.append("%s: %s → %r" % (ad, neden, metin[max(0, m.start() - 25):m.end() + 25]))
    for rx, neden in YASAK[-1:]:
        if rx.search(stil) or rx.search(govde):
            sorun.append("%s: %s (kaynakta)" % (ad, neden))
    if re.search(r"rgba\(\s*0\s*,\s*0\s*,\s*0", stil + govde):
        sorun.append("%s: sayfanın kendi stilinde rgba(0,0,0,…) (gölge = rgba(var(--golge-rgb),a))" % ad)
    for h in re.findall(r"#([0-9A-Fa-f]{6})\b", stil + govde):
        if h.upper() not in izin:
            sorun.append("%s: izin dışı renk #%s (PPB: Recla Beyni × Claude iPhone)" % (ad, h.upper()))
    if "d-yok" in govde and "henüz tanımlanmadı" not in govde:
        sorun.append("%s: tanımsız durum yazısız" % ad)
    return sorun


def uret():
    v = json.loads((KUR / "mentor/mentor.json").read_text(encoding="utf-8"))
    p = json.loads((KUR / "mentor/portal-cryptohighway.json").read_text(encoding="utf-8"))
    # B33 (2 Eki): sayfada basım saati değil verinin kendi saati: durumların kaynağı robots.html, o da envanter-son.json ölçümünden basılır ("an")
    basim = json.loads((KUR / "envanter-son.json").read_text(encoding="utf-8"))["an"].replace("T", " ")[:16]
    dt = durumlar()
    g1, ids = mentor_sayfa(v, dt, basim)
    g2 = portal_sayfa(v, p)
    return v, p, dt, g1, ids, g2


def basilan():
    t1, ek1, dus1 = bas_dosya("/mentor", "Mentor: işin 12 adımda · Recla", "Recla'nın iş ortağının işinde kurduğu 12 adımlık pazarlama yolu: "
                              "her adımda ne, neden, nasıl, kaçınılacak hata ve dayandığı Kaynak İzi. Önizleme.",
                              [("recla.app", "/"), ("mentor", "/mentor")], G1, IDS, STIL)
    t2, _, _ = bas_dosya("/zincir/cryptohighway/mentor", "CryptoHighway yolun neresinde · Mentor · Recla",
                         # Onarım 2 (3 Eki · denetçi 2. tur): açıklamada "Önizleme." 0 (A20; og:description + JSON-LD aynı metni taşır)
                         "CryptoHighway'in Mentor yolundaki durumu: 12 adımın her biri için kayıtta ne var, sırada hangi adım var.",
                         [("recla.app", "/"), ("zincir", "/zincir"), ("cryptohighway", "/zincir/cryptohighway"), ("mentor", "/zincir/cryptohighway/mentor")],
                         G2, [], STIL)
    # B63 (3 Eki): Kaynak İzi okunur adında kampüs adı yok (çip "<kimlik> · <başlık>"); ad sözlüğünde kampüs eki kalırsa basım durur
    import kur_kampus as _kk
    sozluk = json.loads(re.search(r"window\.RC_KIMLIK = (\{.*?\});", t1, re.S).group(1))
    yanlis = [k for k, a in sozluk.items() if any(a.endswith(" · " + x) for x in _kk.KAMPUS)]
    if yanlis:
        dur("Kaynak İzi adında kampüs eki kaldı: %s" % yanlis)
    return t1, t2, ek1, dus1


def katman(yol, t):
    """E zincir-menu (2 Eki · şef: "katman gerekiyorsa üreticinin içine al"): basım zincirinin bu sayfaya dokunan adımları, aynı
    işlevlerle ve zincirdeki sırayla, yazmadan önce burada uygulanır → üretici tek başına son sayfayı basar; zincir sonradan koşunca
    bu sayfada değişen 0 (test/e-zincir-menu). Sıra: asistan bağı (kur_birlestirici --asistan) ·
    kelime katmanı (kur_kelime: "müşteri" · görünür "prototip") · EN metni (kur_en, kelime katmanından sonra) · iç bağ (--ic-bag, EN'den sonra)."""
    import kur_birlestirici as kb, kur_kelime as kk, kur_en
    if yol in kb.ORTAK_KABUKSUZ: t = kb.ortak_kabuk_kaldir(t)   # K11: iş ortağı sayfası Recla kabuğu taşımaz (CH mentor)
    t = kb.asistan_ekle(yol, t)
    if not getattr(kk, "_toplandi", False): kk.sorgu_topla(); kk._toplandi = True
    t = kk.prototip_html(kk.donustur(t, yol)[0])
    if kk.kalan(t): dur("%s: kelime katmanından sonra 'müşteri' %d" % (yol, kk.kalan(t)))
    m = kur_en.sozluk().get(yol)
    if m:
        t, _, _, _, hata, _ = kur_en.sayfa_uygula(yol, m, t)
        if hata: dur("EN: " + " · ".join(hata))
    for y_, eski, yeni in kb.IC_BAG:                # iç bağın eski parçası EN öznitelikli metindir → EN'den sonra
        if y_ == yol:
            t, durum = kb.ic_bag_uygula(t, eski, yeni)
            if durum not in ("yerinde", "uygulandı"): dur("%s iç bağ: %s" % (yol, durum))
    return t


def main():
    global G1, G2, IDS
    izin = izin_hex()
    v, p, dt, G1, IDS, G2 = uret()
    t1, t2, ek1, dus1 = basilan()
    if "--sina" in sys.argv:
        ham_yorum = (KUR / "kimlikler3.js").read_text(encoding="utf-8").split("*/")[0] + "*/"
        kirmizi = [("müşteri", G1 + "<p>müşteri</p>", STIL), ("ders", G1 + "<p>Bu ders der ki</p>", STIL), ("bakım", G1 + "<p>aylık bakım</p>", STIL),
                   ("iç unvan", G1 + "<p>Recla Move</p>", STIL), ("FF0033", G1, STIL + ".x{color:#FF0033}"), ("siyah gölge", G1, STIL + ".x{box-shadow:0 0 1px rgba(0,0,0,.2)}"),
                   ("izin dışı", G1, STIL + ".x{color:#2DD4A8}")]
        gizli = [("iç yol", "<p>kaynak Bilinc/orkestra/plan-anlik/x.md:12</p>"), ("Users", '<a title="/Users/thereader/Documents">x</a>'),
                 ("Mac", "<p>(Mac'te) açılır</p>"), ("fiş başlığı", "<p>LOCAL · Mentor</p>"), ("kullanıcı saati", "<p>kullanıcı 06:5x dedi</p>"),
                 ("commit", "<p>sürüm 7e51674d</p>"), ("satır iğnesi", "<p>CRYPTOHIGHWAY-SM-KARARLARI.md:115</p>"),
                 ("süzülmemiş betik yorumu", "<script>" + ham_yorum + "</script>"),
                 ("ONARIM n", "<script>var a=1;  // ONARIM 2 · S15: x</script>"), ("onarım n", "<p>C2 onarım 1 · Y4</p>"),
                 ("tarih-saat", "<p>(28 Eyl 04:55)</p>"), ("kıvrık Mac", "<p>(Mac’te)</p>"), ("eylem defteri", "<p>eylem defteri satırı</p>"),
                 ("Bilinc ters bölü", "<p>Bilinc\\orkestra</p>"),
                 ("süzülmemiş baş bloğu", (K22.yol(K, "vaka/bekirzade-kurtarma/index.html")).read_text(encoding="utf-8"))]
        yakalanan = 0
        for ad, gv, st in kirmizi:
            s = kapilar("kırmızı-" + ad, gv, st, izin)
            print(("✓ yakalandı " if s else "✗ KAÇTI ") + ad + (" · " + s[0] if s else ""))
            yakalanan += bool(s)
        for ad, ek in gizli:
            s = gizli_kapi("kırmızı-" + ad, t1.replace("</main>", ek + "</main>"))
            print(("✓ yakalandı " if s else "✗ KAÇTI ") + "gizli " + ad + (" · " + s[0] if s else ""))
            yakalanan += bool(s)
        yesil = kapilar("mentor", G1, STIL, izin) + kapilar("portal", G2, STIL, izin) + gizli_kapi("mentor", t1) + gizli_kapi("portal", t2)
        print("yeşil (gerçek sayfalar, dosyanın tamamı) sorun %d" % len(yesil))
        for x in yesil:
            print("  " + x)
        n = len(kirmizi) + len(gizli)
        print("kırmızı %d/%d yakalandı" % (yakalanan, n))
        sys.exit(0 if yakalanan == n and not yesil else 1)
    # tek tasarım dili (TEK-DIL.md K4): iş ortağı sayfası sözleşmenin dilini giyer (yazısız logo · koyu kip); K11 (iş ortağı sayfası
    # Recla kabuğu taşımaz, tek eylem) yüzünden menüsüz; /mentor bu işin dışında · EN katmanı kabuğu da çevirsin diye katmandan önce
    t2 = tek_dil.giydir(t2, eski_ust=re.compile(r'<header class="ust giris">.*?</header>', re.S), ek_css=tek_dil.KREM_CSS, menu=False)
    t1, t2 = katman("mentor/index.html", _ag(t1)), katman("zincir/cryptohighway/mentor/index.html", _ag(t2))
    t1 = TD.uygula(t1, "mentor/index.html")   # iş ortağı kopyası (zincir/cryptohighway) kendi markasında kalır
    sorun = kapilar("mentor", _ag(G1), STIL, izin) + kapilar("portal", _ag(G2), STIL, izin) + gizli_kapi("mentor", t1) + gizli_kapi("portal", t2)
    if sorun:
        dur("\n  " + "\n  ".join(sorun))
    for yol, t in (("mentor/index.html", t1), ("zincir/cryptohighway/mentor/index.html", t2)):
        f = K22.yol(K, yol)
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(t, encoding="utf-8")
        print("yazıldı %s %d bayt" % (yol, len(t.encode())))
    print("sistem durumu (robots.html):", {s: dt.get(s, "satırı yok") for a in v["adimlar"] for s in a["sistem"]})
    print("Kaynak İzi: karttan eklenen ad %d %s · sözlüğe girmeyen %d %s" % (len(ek1), sorted(ek1), len(dus1), [x[0] for x in dus1]))


if __name__ == "__main__":
    main()
