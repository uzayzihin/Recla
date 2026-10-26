#!/usr/bin/env python3
"""E dalgası · kalem "form" · teşhis formu → teşekkür ekranı → takip (şef Recla Move [2480c3] · 2 Eki · plan-anlik/20261002-PARALEL-E-DALGASI.md).

Ne basar (yalnız bu üç dosya; ortak dosyaya dokunmaz):
  teshis/tesekkur/index.html   /teshis/tesekkur · form gönderilince açılan teşekkür ekranı (E-ADIMI madde 14 · K185 jmTJB6AG · K1583 qfuuvKcC)
  teshis/takip/index.html      /teshis/takip    · formdan sonra ne olur, sırayla (takip adımları + gelen kutusu + e-posta örneği)
  teshis/prototip-form.js      ana sayfa formu için prototip kapısı: gönderim 0, teşekkür ekranına geçiş (ana sayfaya ekleme işi parca/form.json'da)

Kalıp: iletisim.html (aynı sayfa ailesi · rc-legal) — <head> içindeki <!--rc-proto--> katmanları (PPB palet · Claude iPhone başlık · Recla Beyni bandı)
birebir alınır, yalnız başlık/meta/JSON-LD ve <main> değişir. Böylece birleştiricinin son basımı (kur_birlesik · kur_pb_v2_site, işaretli bloklar)
bu sayfaları da öteki sayfalar gibi işler.

Metin kaynağı (uydurma yok):
  · canlı ana sayfa formunun onay metni (index.html T.tr o1-o4, k168) · canlı n8n "Teşhis Formu" 0SgKbBZQaEXdBNl9 onay e-postası ve operatör sırası
    (Robotlar/motor/n8n-yedek/20260930-054830-elle/…__0SgKbBZQaEXdBNl9.json, "Metinler" düğümü). "müşteri" kelimesi kararı gereği "alıcı" (kur_kelime.py).

  python3 tools/kur/kur_form.py            # basar
  python3 tools/kur/kur_form.py --denetle  # basmadan karşılaştırır (fark varsa çıkış 1)
"""
import json, pathlib, re, sys
import tek_dil as TD   # tek tasarım dili: sözleşme işareti yazmadan hemen önce (TEK-DIL.md §3 K3)
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
KALIP = K22.yol(K, "iletisim.html")
CIKTI = {"tesekkur": K / "teshis/tesekkur/index.html", "takip": K / "teshis/takip/index.html"}

TEL_GOSTER, TEL_E164, EPOSTA = "0535 207 26 06", "+905352072606", "hello@recla.app"
UCRET = "Teşhis görüşmesi ücretsizdir; ücret, Başlangıç ya da aylık abonelik başlatıldığında başlar."  # canlı onay e-postası (0SgKbB…) birebir

# PPB (S16 · palet-site.css data-pp="ppb") jetonlarıyla; gölge jetonu --golge-rgb = Recla Beyni #121110 (TEK-A C6). Saf siyah 0, #FF0033 0.
STIL = """<style id="tf-css">
/* Ortak başlık katmanının (pb2-site) PPB'de karşılığı olmayan 5 jetonu bu sayfada PPB'ye bağlanır: menü düğmesi zemini/kenarı, gölge (saf siyah → #121110),
   çekmece perdesi, seçili satır; çekmece kartının iç gölgesi de. Ölçüm: /iletisim'de aynı 3 izin dışı renk (#000000 gölge · #303030 · #3A3A39) var; ortak katmanın onarımı birleştiricide. */
:root[data-zemin="duz"]{--pb2-yuvarlak:#FFFFFF;--pb2-yuvarlak-kenar:#E6E6E6;--pb2-golge:0 1px 3px rgba(18,17,16,.06),0 4px 14px rgba(18,17,16,.05);--pb2-perde:rgba(18,17,16,.18);--pb2-secili:#F0EFEC}
@media (prefers-color-scheme:dark){:root[data-zemin="duz"]:not([data-theme="light"]){--pb2-yuvarlak:#323232;--pb2-yuvarlak-kenar:#363635;--pb2-golge:0 1px 3px rgba(18,17,16,.4);--pb2-perde:rgba(18,17,16,.5);--pb2-secili:#262626}}
:root[data-zemin="duz"][data-theme="dark"]{--pb2-yuvarlak:#323232;--pb2-yuvarlak-kenar:#363635;--pb2-golge:0 1px 3px rgba(18,17,16,.4);--pb2-perde:rgba(18,17,16,.5);--pb2-secili:#262626}
:root[data-zemin="duz"] .pb2-kart{box-shadow:0 0 0 100vmax var(--pb2-cekmece),inset 0 0 0 1px var(--cizgi),inset 14px 0 24px -14px rgba(18,17,16,.10)}
.tf{--golge-rgb:18,17,16}
.tf h1{margin-bottom:6px}
.tf section{margin-top:28px}
.tf .tf-ust{margin-top:4px}
.tf .tf-tik{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:var(--iyi);color:var(--kart);margin-bottom:14px}
.tf .tf-tik svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.tf .tf-not{margin:14px 0 0;padding:10px 14px;border:1px dashed var(--cizgi);border-radius:12px;font-size:14px;line-height:1.45;color:var(--soluk);background:var(--kart)}
.tf .tf-not b{color:var(--murekkep)}
.tf ol.tf-adim{list-style:none;counter-reset:tf;margin:12px 0 0;padding:0;display:grid;gap:10px}
.tf ol.tf-adim>li{counter-increment:tf;position:relative;padding:14px 16px 14px 56px;background:var(--kart);border:1px solid var(--cizgi);border-radius:16px;line-height:1.5;box-shadow:0 1px 2px rgba(var(--golge-rgb),.05)}
.tf ol.tf-adim>li::before{content:counter(tf);position:absolute;left:14px;top:13px;width:28px;height:28px;border-radius:50%;background:var(--pill);color:var(--pill-yazi);font-weight:700;font-size:14px;line-height:28px;text-align:center}
.tf ol.tf-adim>li>b{display:block;color:var(--murekkep)}
.tf ol.tf-zaman>li .tf-ne{display:block;font-size:12.5px;font-weight:600;letter-spacing:.02em;color:var(--soluk);margin-bottom:2px}
.tf .tf-kutu{padding:16px 18px;border-radius:18px;background:var(--cip2);border:1px solid var(--cizgi)}
.tf .tf-kutu h2{margin-top:0}
.tf a.tf-cagri{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;margin-top:6px;border-radius:99px;background:var(--pill);color:var(--pill-yazi);font-weight:600;text-decoration:none;box-shadow:0 2px 8px rgba(var(--golge-rgb),.12)}
.tf a.tf-cagri:focus-visible{outline:2px solid var(--vurgu);outline-offset:3px}
.tf a.tf-cagri:active{transform:scale(.98)}
.tf ul.tf-yol{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.tf ul.tf-yol a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:99px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);font-weight:600;text-decoration:none}
.tf .tf-kucuk{font-size:14px;color:var(--soluk)}
.tf nav.tf-sonraki{margin-top:28px;display:flex;flex-wrap:wrap;gap:6px 18px}
.tf nav.tf-sonraki a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--vurgu-metin)}
.tf .tf-iz{margin-top:22px;font-size:12.5px;color:var(--soluk)}
.tf .tf-iz code{font-family:var(--mono);font-size:12px;background:var(--cip2);border-radius:6px;padding:1px 6px;color:var(--murekkep)}
.tf .tf-posta{margin-top:12px;background:var(--kart);border:1px solid var(--cizgi);border-radius:18px;overflow:hidden;box-shadow:0 2px 10px rgba(var(--golge-rgb),.06)}
.tf .tf-posta-bas{padding:12px 16px;border-bottom:1px solid var(--cizgi);font-size:14px;line-height:1.45;color:var(--soluk)}
.tf .tf-posta-bas b{color:var(--murekkep)}
.tf .tf-posta-govde{padding:16px;line-height:1.55}
.tf .tf-posta-govde p{margin:0 0 10px}
.tf .tf-posta-govde .tf-ilk{font-size:18px;font-weight:700;line-height:1.3}
.tf .tf-posta-alt{padding:10px 16px;border-top:1px solid var(--cizgi);font-size:13px;color:var(--soluk)}
.tf .tf-yer{border-bottom:1px dashed currentColor}
@media (prefers-reduced-motion:reduce){.tf a.tf-cagri:active{transform:none}}
</style>"""

ONIZ_JS = """<script>(function(){var v=null;try{v=JSON.parse(sessionStorage.getItem("rc-teshis-prototip")||"null")}catch(e){}
if(!v||typeof v!=="object")return;function e(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
document.querySelectorAll("[data-tf]").forEach(function(n){var k=n.getAttribute("data-tf"),t=n.getAttribute("data-tf-"+(k==="eposta"?(v.eposta?"var":"yok"):"dolu"));
if(!t)return;n.innerHTML=t.replace(/\\{ad\\}/g,e(v.ad)).replace(/\\{is\\}/g,e(v.isletme)).replace(/\\{tel\\}/g,e(v.tel));});})();</script>"""


def sayfa(kalip, yol, baslik, aciklama, tur, govde):
    s = kalip
    url = "https://recla.app" + yol
    s = re.sub(r"<title>[^<]*</title>", f"<title>{baslik}</title>", s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{aciklama}">', s, count=1)
    s = s.replace('<link rel="canonical" href="https://recla.app/iletisim">', f'<link rel="canonical" href="{url}">', 1)
    # E-ADIMI madde 6 (K1481): bekleyen sayfa aranmaz, site haritasına girmez · teşekkür sayfası zaten aranmaz
    s = s.replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex,follow">', 1)
    s = s.replace('<meta property="og:url" content="https://recla.app/iletisim">', f'<meta property="og:url" content="{url}">', 1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{baslik}">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{aciklama}">', s, count=1)
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
    ld = json.loads(m.group(1))
    ld["@graph"] = [g for g in ld["@graph"] if g.get("@type") in ("Organization", "WebSite")] + [{
        "@type": tur, "@id": url + "#sayfa", "url": url, "name": baslik, "description": aciklama, "inLanguage": "tr",
        "isPartOf": {"@id": "https://recla.app/#site"}, "about": {"@id": "https://recla.app/#kurum"}}]
    s = s[:m.start(1)] + json.dumps(ld, ensure_ascii=False, separators=(",", ":")) + s[m.end(1):]
    s = s.replace(' aria-current="page"', "")
    s = s.replace("</head>", STIL + "\n</head>", 1)
    a, b = s.index("<main>"), s.index("</main>") + len("</main>")
    return s[:a] + govde + s[b:]


IZ = '<p class="tf-iz">Kaynak İzi: <code>jmTJB6AG</code> <code>qfuuvKcC</code></p>'
# E dalı e-kucuk-sayfa (fiş 20261002-2333 · A20 "sanki onaylanmış" · D9/S15): /teshis/takip'te prototip notu yok, Kaynak İzi kodun yanında
#   okunur adla (ders haritası başlığı). /teshis/tesekkur bu işin kapsamı dışında, IZ ve NOT orada aynı kalır.
IZ_TAKIP = '<p class="tf-iz">Kaynak İzi: <code>jmTJB6AG · Strategic Marketing · FULL GOOGLE SEARCH ADS PROJECT WALKTHROUGH (2026)</code> <code>qfuuvKcC · AI Automation · Speed To Lead</code></p>'
NOT = ('<p class="tf-not" data-prototip-notu><b>Prototip.</b> Bu ekranda form hiçbir yere gönderilmez: arama ve e-posta gelmez. '
       'Canlıda aynı ekran formdan sonra açılır.</p>')
ULAS = (f'<section aria-labelledby="tf-ulas"><h2 id="tf-ulas">Bize ulaş</h2>'
        f'<ul class="tf-yol"><li><a href="tel:{TEL_E164}">Ara: {TEL_GOSTER}</a></li><li><a href="mailto:{EPOSTA}">Yaz: {EPOSTA}</a></li></ul>'
        f'<p class="tf-kucuk">{UCRET}</p></section>')
TIK = '<span class="tf-tik" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>'


def tesekkur():
    g = f"""<main class="tf">
<section class="tf-ust" aria-labelledby="tf-baslik">{TIK}
<h1 id="tf-baslik" data-tf="ad" data-tf-dolu="Alındı, {{ad}}.">Teşhis isteğin alındı.</h1>
<p class="rc-legal__sub" data-tf="is" data-tf-dolu="&lt;b&gt;{{is}}&lt;/b&gt; için teşhis sırasına girdin.">İşletmen teşhis sırasına girdi.</p>
{NOT}
</section>
<section aria-labelledby="tf-sira"><h2 id="tf-sira">Sırada ne var</h2>
<ol class="tf-adim">
<li><b>Önce bakılır.</b> <span data-tf="is" data-tf-dolu="Aramadan önce &lt;b&gt;{{is}}&lt;/b&gt; adına açık kaynaklardan bakılır.">Aramadan önce işletmenin adına açık kaynaklardan bakılır.</span></li>
<li><b>Beş dakika içinde aranırsın.</b> <span data-tf="tel" data-tf-dolu="&lt;b&gt;{{tel}}&lt;/b&gt; numaran bir kez aranır.">Formdaki numaran bir kez aranır.</span> Cevap veremezsen aynı gün bir hatırlatma gelir, sonra biter.</li>
<li><b>On beş dakika konuşulur.</b> İki şey çıkar: alıcının nereden kaçtığı ve parayı getiren tek proje önerisi.</li>
</ol></section>
<section class="tf-kutu" aria-labelledby="tf-gelen"><h2 id="tf-gelen">Gelen kutuna bak</h2>
<p data-tf="eposta" data-tf-var="Az sonra bir e-posta gelir. Konusu: “{{is}} için teşhis saatin”. Gelen kutunda yoksa istenmeyen (spam) klasörüne bak." data-tf-yok="E-posta adresi yazmadın, o yüzden e-posta gelmez. Her şey telefonla olur.">E-posta adresini yazdıysan az sonra bir e-posta gelir. Konusu: “işletmenin adı + için teşhis saatin”. Gelen kutunda yoksa istenmeyen (spam) klasörüne bak.</p>
<p><a href="/teshis/takip#eposta">E-postada ne yazdığını gör</a></p></section>
<section aria-labelledby="tf-saat"><h2 id="tf-saat">Şimdi konuşamıyor musun?</h2>
<p>Kendine bir saat seç. Görüşme on beş dakika sürer.</p>
<a class="tf-cagri" href="/randevu">15 dakikalık teşhis saati seç</a></section>
{ULAS}
<nav class="tf-sonraki" aria-label="Buradan sonra"><a href="/teshis/takip">Formdan sonra ne olur →</a><a href="/">Ana sayfa</a><a href="/app">Giriş</a></nav>
{IZ}
</main>
{ONIZ_JS}"""
    return g


def takip():
    yer = lambda t: f'<span class="tf-yer">{t}</span>'
    g = f"""<main class="tf">
<section class="tf-ust" aria-labelledby="tf-baslik">
<h1 id="tf-baslik">Formdan sonra ne olur?</h1>
<p class="rc-legal__sub">Teşhis formunu gönderince olanlar, sırayla. Fazlası yok.</p>
</section>
<section aria-labelledby="tf-sira"><h2 id="tf-sira">Sırayla</h2>
<ol class="tf-adim tf-zaman">
<li><span class="tf-ne">Hemen</span><b>Form Recla'ya ulaşır.</b> Kaydın açılır, ekibe haber gider. Beş dakikalık süre başlar.</li>
<li><span class="tf-ne">Hemen · e-posta yazdıysan</span><b>Onay e-postası gelir.</b> Gelen kutunda yoksa istenmeyen (spam) klasörüne bak. <a href="#eposta">Ne yazdığını gör</a></li>
<li><span class="tf-ne">Beş dakika içinde</span><b>Telefonun bir kez çalar.</b> Aramadan önce işletmenin adına açık kaynaklardan bakılır.</li>
<li><span class="tf-ne">Cevap veremezsen</span><b>Aynı gün bir hatırlatma.</b> E-posta yazdıysan e-postayla, yazmadıysan ikinci bir aramayla.</li>
<li><span class="tf-ne">Sonra</span><b>Biter.</b> Başka arama ya da ileti gelmez. Haber e-postası kutusunu işaretlediysen o ayrı; her e-postada tek tıkla çıkış var.</li>
<li><span class="tf-ne">Görüşmede · on beş dakika</span><b>İki şey çıkar.</b> Alıcının nereden kaçtığı ve parayı getiren tek proje önerisi. {UCRET}</li>
</ol></section>
<section id="eposta" aria-labelledby="tf-eposta"><h2 id="tf-eposta">E-postada ne yazar</h2>
<p class="tf-kucuk">Altı çizgili yerlere formdaki bilgilerin gelir.</p>
<div class="tf-posta" role="group" aria-label="Onay e-postası örneği">
<div class="tf-posta-bas"><b>Konu:</b> Bilgilendirme: <span data-tf="is" data-tf-dolu="{{is}}">{yer('işletmenin adı')}</span> için teşhis saatin</div>
<div class="tf-posta-govde">
<p class="tf-ilk"><span data-tf="ad" data-tf-dolu="{{ad}}">{yer('Adın')}</span>, teşhis isteğin alındı.</p>
<p>Beş dakika içinde <b data-tf="tel" data-tf-dolu="{{tel}}">{yer('telefonun')}</b> numarasından aranacaksın.</p>
<p>Uygun değilse saatini kendin seç:</p>
<p><a class="tf-cagri" href="/randevu">15 dakikalık teşhis saati seç</a></p>
<p>Görüşmede çıkacak şey: işletmende alıcının nereden kaçtığı ve parayı getiren tek proje önerisi.</p>
<p>{UCRET}</p>
<p>Bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.</p>
<p class="tf-kucuk">Bu e-postayı teşhis formunu doldurduğun için alıyorsun.</p>
</div>
<div class="tf-posta-alt">En altta şirket bilgisi ve tek tıkla çıkış bağlantısı.</div>
</div></section>
<section aria-labelledby="tf-cagri-b"><h2 id="tf-cagri-b">Henüz doldurmadın mı?</h2>
<p>Ad, telefon ve işletmenin adı yeter.</p>
<a class="tf-cagri" href="/#teshis-formu">On beş dakikalık alıcı kaçağı teşhisini al</a></section>
{ULAS}
<nav class="tf-sonraki" aria-label="Buradan sonra"><a href="/teshis/tesekkur">Teşekkür ekranı →</a><a href="/">Ana sayfa</a><a href="/app">Giriş</a></nav>
{IZ_TAKIP}
</main>
{ONIZ_JS}"""
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
    from kur_kampus import kampus_sil   # B63: Kaynak İzi çipinde kampüs adı yok
    return kampus_sil(g)


def bas():
    k = KALIP.read_text(encoding="utf-8")
    return {
        "tesekkur": sayfa(k, "/teshis/tesekkur", "Teşhis isteğin alındı · sırada ne var · Recla",
                          "Teşhis formu gönderildi. Sırada ne var: önce işletmene bakılır, beş dakika içinde aranırsın, on beş dakika konuşulur. Gelen kutuna bak.",
                          "WebPage", tesekkur()),
        "takip": sayfa(k, "/teshis/takip", "Formdan sonra ne olur · teşhis takibi · Recla",
                       "Teşhis formundan sonra sırayla ne olur: kayıt, onay e-postası, beş dakika içinde arama, aynı gün bir hatırlatma, sonra biter.",
                       "WebPage", takip()),
    }


def main():
    yeni = {ad: TD.uygula(s, ad) for ad, s in bas().items()}
    if "--denetle" in sys.argv:
        fark = [ad for ad, s in yeni.items() if not CIKTI[ad].exists() or CIKTI[ad].read_text(encoding="utf-8") != s]
        print("fark:", fark or 0)
        sys.exit(1 if fark else 0)
    for ad, s in yeni.items():
        CIKTI[ad].parent.mkdir(parents=True, exist_ok=True)
        CIKTI[ad].write_text(s, encoding="utf-8")
        print("basıldı", CIKTI[ad].relative_to(K), len(s.encode()))


if __name__ == "__main__":
    main()
