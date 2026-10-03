# Küçük yüzeyler · /developers ve /unsubscribe (Aşama 1, 3 Eki 2026 · fiş 20261003-1837). Elle yazılmaz, buradan basılır.
# Kullanım:  python3 tools/kur/kur_kucuk.py            (depo köküne developers.html + unsubscribe.html)
#            RECLA_HEDEF=/yol python3 tools/kur/kur_kucuk.py
#            python3 tools/kur/kur_kucuk.py --sina     (kapıların kırmızı/yeşil sınaması; depoya yazmaz)
# Çerçeve statik sayfalarınki (kur_cerceve.ust/alt + /assets/legal.css); künye, terim, K51 ve uzunluk kapıları her sayfada.
# Sitemap satırı kur_cerceve.SITEMAP_EK'ten (canonical ve noindex orada ölçülür); lastmod sitemap_lastmod'dan.
#
# Kaynak izi (görünür metinde yok, burada):
#   /developers · 01M2JG0G K8 "One landing point, for human developers and agents alike." (AA-C.md:395) ·
#                 K7 "WebMCP sits on top of the fundamentals - it doesn't replace them." (AA-C.md:394) · eşleme AA-C.md:1797.
#                 Yazma ucu ve WebMCP aracı kurulmadı (Aşama 1 listesi 1.19 ✗): sayfa bunu söyler, kurulmuş gibi göstermez
#                 (XJUqWH34 "I don't recommend any of you pretend that something is implemented when it isn't.").
#   /unsubscribe · eYc0AuQE "We need to create an unsubscribe page ... stay on brand." (AA-B.md:875). Olgular ret.html'den:
#                 kişiye özel /ret/<jeton> bağlantısı, giriş istemez (Ticari İletişim Yönetmeliği m.9/4), kayıt anında işlenir,
#                 yasal süre 3 iş günü, kaçış adresi hello@recla.app.
import json, os, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kur_ortak import (meta, ld_kurum, ld_site, css_kapisi, kunye_kapisi, terim_kapisi, k51_kapisi, uzunluk_kapisi, KURUM,
                       IzDurdu, K51Durdu, KunyeDurdu, MetaDurdu)
from kur_cerceve import ust, alt

HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", pathlib.Path(__file__).resolve().parent.parent.parent))
SITE = "https://recla.app"

def _ld(yol, title, desc):
    graf = {"@context": "https://schema.org", "@graph": [ld_kurum(), ld_site(),
      {"@type": "WebPage", "@id": SITE + yol + "#sayfa", "url": SITE + yol, "name": title, "description": desc,
       "inLanguage": "tr", "isPartOf": {"@id": SITE + "/#site"}, "about": {"@id": SITE + "/#kurum"},
       "primaryImageOfPage": KURUM["gorsel"]}]}
    g = json.dumps(graf, ensure_ascii=False, separators=(",", ":"))
    return '<script type="application/ld+json">' + g.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026") + '</script>\n'

def sayfa(yol, title, desc, govde):
    uzunluk_kapisi(title, desc, yol)
    return (meta(SITE + yol, "index,follow", title, desc, title)
            + '<title>' + title + '</title>\n<meta name="description" content="' + desc + '">\n'
            + '<link rel="stylesheet" href="/assets/legal.css">\n' + _ld(yol, title, desc)
            + '</head><body>\n' + ust(yol) + '\n<main>\n' + govde + '\n</main>\n' + alt(yol) + '\n</body></html>\n')

def tablo(baslik, satirlar):
    return ('<table><thead><tr>' + "".join('<th>%s</th>' % b for b in baslik) + '</tr></thead><tbody>'
            + "".join('<tr>' + "".join('<td>%s</td>' % h for h in s) + '</tr>' for s in satirlar) + '</tbody></table>')

DEV_TITLE = "Geliştiriciler ve yapay zekâ ajanları için tek giriş · Recla"
DEV_DESC = ("Recla'yı okuyan geliştirici ve yapay zekâ ajanı için tek giriş noktası: makinenin okuduğu dosyalar, "
            "yapılandırılmış veri, açık kayıt uçları ve tek eylem.")
def developers():
    a = lambda yol: '<a href="%s"><code>%s</code></a>' % (yol, yol)
    govde = ('<h1>Geliştiriciler ve yapay zekâ ajanları</h1>\n'
      '<p class="rc-legal__sub">Recla\'yı okuyan insan ve yazılım için tek giriş noktası. Burada yazanlar sitede bugün çalışanlardır; '
      'kurulmamış olan kurulmadı diye yazılır.</p>\n'
      '<h2>Makinenin okuduğu dosyalar</h2>\n'
      + tablo(("Adres", "Ne verir"), (
          (a("/llms.txt"), "Sitenin kısa tanımı ve sayfa listesi, düz metin."),
          (a("/sitemap.xml"), "Dizine girmesi istenen sayfalar ve her birinin son değişiklik günü."),
          (a("/robots.txt"), "Tarama kuralları. Giriş isteyen yollar ve sunucu uçları kapalı, öbürü açık."))) + '\n'
      '<h2>Yapılandırılmış veri</h2>\n'
      '<p>Her sayfanın başında tek bir yapılandırılmış veri bloğu durur (<code>application/ld+json</code>). Düğümler:</p>\n'
      + tablo(("Tür", "Ne anlatır", "Nerede"), (
          ("<code>Organization</code>", "Şirket: PCS Yazılım Organizasyon Limited Şirketi, adres, vergi numarası, kurucu.", "her sayfa"),
          ("<code>Brand</code>", "Marka: Recla, web adresi, logo, marka hesabı.", "her sayfa"),
          ("<code>WebSite</code>", "Site: recla.app, yayıncısı şirket.", "her sayfa"),
          ("<code>FAQPage</code>", "Sık sorulanlar; görünen soru ve cevapla birebir.", "ana sayfa, cevap sayfaları"),
          ("<code>Service</code>", "Hizmet: alıcı kaçağı teşhisi ve tek proje kurulumu.", "ana sayfa"))) + '\n'
      '<h2>Açık kayıt uçları</h2>\n'
      '<p>Robotların yaptığı işin kaydı herkese açık ve salt okunur. Kişi adı, işletme adı ve dosya yolu basılmaz.</p>\n'
      + tablo(("Adres", "Ne verir"), (
          (a("/robots/hareket.json"), "Robotların hareket defterinin makinenin okuduğu biçimi."),
          (a("/robots/canli.json"), "Robotların günlük sayımı ve şu anki durumu."),
          ('<a href="/robots/hareket">/robots/hareket</a>', "Aynı defter, insan için sayfa."))) + '\n'
      '<h2>Tek eylem</h2>\n'
      '<p>Recla\'da bir eylem var: on beş dakikalık ücretsiz teşhis için form (ad, telefon, işletme adı), '
      '<a href="/#teshis-formu">recla.app/#teshis-formu</a>. Form bir işletme sahibi içindir; onun adına ajan doldurmaz.</p>\n'
      '<p>Programla çağrılan yazma ucu ve WebMCP araçları henüz kurulmadı. Kurulunca bu sayfada listelenir.</p>\n'
      '<h2>İletişim</h2>\n'
      '<p>Teknik soru ve hata bildirimi: <a href="mailto:hello@recla.app">hello@recla.app</a>.</p>\n'
      '<h2 lang="en">In English</h2>\n'
      '<p lang="en">One landing point for developers and AI agents reading Recla: <a href="/llms.txt">/llms.txt</a>, '
      '<a href="/sitemap.xml">/sitemap.xml</a> and <a href="/robots.txt">/robots.txt</a>; a single structured-data block '
      '(Organization, Brand, WebSite; FAQPage and Service on the home page); read-only logs at '
      '<a href="/robots/hareket.json">/robots/hareket.json</a> and <a href="/robots/canli.json">/robots/canli.json</a>. '
      'The one action is the free fifteen-minute diagnosis form. No write API or WebMCP tools are built yet.</p>')
    return sayfa("/developers", DEV_TITLE, DEV_DESC, govde)

UNS_TITLE = "E-posta listesinden çıkmak: tek tık, giriş yok · Recla"
UNS_DESC = ("Recla'nın e-posta listesinden çıkmak için her e-postadaki sana özel bağlantıya bir kez dokunman yeter; "
            "giriş istemez. Bağlantı yoksa hello@recla.app'e yaz.")
def unsubscribe():
    govde = ('<h1>E-posta listesinden çık</h1>\n'
      '<p class="rc-legal__sub">Recla\'dan gelen her ticari e-postanın altında sana özel bir çıkış bağlantısı var.</p>\n'
      '<h2>Bağlantıyla, tek tıkla</h2>\n'
      '<p>E-postadaki çıkış bağlantısına bir kez dokunman yeter. Giriş istemez, şifre istemez: ret imkânı giriş şartına '
      'bağlanamaz (Ticari İletişim ve Ticari Elektronik İletiler Hakkında Yönetmelik, m.9/4).</p>\n'
      '<p>Kaydın anında işlenir; yasal süre 3 iş günüdür. O adrese bir daha ticari ileti gönderilmez.</p>\n'
      '<h2>Bağlantı elinde değilse</h2>\n'
      '<p><a href="mailto:hello@recla.app">hello@recla.app</a> adresine, listeden çıkmak istediğin e-posta adresiyle yaz. '
      'Adres elle listeden çıkarılır.</p>\n'
      '<h2 lang="en">In English</h2>\n'
      '<p lang="en">To leave Recla\'s email list, tap the personal unsubscribe link at the bottom of any commercial email from Recla. '
      'No login, no password. It is recorded at once; no further commercial messages go to that address. '
      'No link at hand? Write to <a href="mailto:hello@recla.app">hello@recla.app</a> from the address you want removed.</p>')
    return sayfa("/unsubscribe", UNS_TITLE, UNS_DESC, govde)

SAYFALAR = (("developers.html", developers), ("unsubscribe.html", unsubscribe))

def kapilar(d, ad):
    css_kapisi(d, ad); kunye_kapisi(d, ad); terim_kapisi(d, ad); k51_kapisi(d, ad)
    gor = re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>|<style.*?</style>", " ", d.split("</head>", 1)[1], flags=re.S))
    yasak = [k for k in ("müşteri", "Müşteri", "⏎") if k in gor]
    if yasak:
        raise IzDurdu("%s: görünür metinde %s. BASILMADI" % (ad, yasak))

def bas(hedef=None):
    hedef = pathlib.Path(hedef or HEDEF)
    basim = [(ad, f()) for ad, f in SAYFALAR]
    for ad, d in basim:
        kapilar(d, ad)                      # ikisi de geçmeden hiçbiri yazılmaz (yarım basım yok)
    for ad, d in basim:
        (hedef / ad).write_text(d, encoding="utf-8")
        print("%-17s %6d bayt" % (ad, len(d)))

def sina():
    """Kırmızı: her kapı bozulmuş sayfada DURMALI. Yeşil: temiz sayfa geçmeli. Depoya yazmaz."""
    temiz = developers()
    kirmizi = (("görünür 'müşteri'", temiz.replace("<h2>Tek eylem</h2>", "<h2>Müşteri için tek eylem</h2>")),
               ("⏎ kalıntısı", temiz.replace("recla.app/#teshis-formu</a>", "recla.app/#teshis-formu ⏎</a>")),
               ("künye yok", re.sub(r'<div class="rc-legal__foot-copy">.*?</div>', "", temiz, flags=re.S)),
               ("yasak terim 'ders'", temiz.replace("<h2>İletişim</h2>", "<h2>İletişim ve ders</h2>")))
    kalan = 0
    for ad, d in kirmizi:
        try:
            kapilar(d, "sina"); print("KAÇTI  (kırmızı) %s" % ad); kalan += 1
        except (IzDurdu, K51Durdu, KunyeDurdu, MetaDurdu, SystemExit) as e:
            print("DURDU  (kırmızı) %s · sebep: %s" % (ad, str(e)[:110]))
    for ad, f in SAYFALAR:
        try:
            kapilar(f(), ad); print("GEÇTİ  (yeşil)   %s" % ad)
        except SystemExit as e:
            print("DURDU  (yeşil, yanlış alarm) %s: %s" % (ad, e)); kalan += 1
    try:
        sayfa("/x", "kısa", DEV_DESC, ""); print("KAÇTI  (kırmızı) kısa başlık"); kalan += 1
    except MetaDurdu:
        print("DURDU  (kırmızı) kısa başlık")
    print("kalan %d" % kalan)
    return kalan

if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(1 if sina() else 0)
    bas()
