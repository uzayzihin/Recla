# -*- coding: utf-8 -*-
"""Timeturk portalı · recla.app/timeturk (müşteri adayı; teşhis aşama 3'ün web hâli).

    python3 tools/kur/kur_timeturk.py           # timeturk/index.html basar (RECLA_HEDEF, varsayılan depo)
    python3 tools/kur/kur_timeturk.py --sina    # kapıları kırmızı + yeşil örnekle sınar, yazmaz

Neden ayrı dosya: kur_musteri.py yolu (kayıt → sayı kaydı → kapı → yazım kapısı) aynen izlenir ve kapıları oradan içe aktarılır
(katla · sitemapte_yol · baglanti_veriyor · OlcumDurdu · KapiKaldi). kur_musteri.py'nin kendisi değişmez: test/pzt-sayfalar.test.mjs
"kur_musteri.py bu dalda değişmedi" kapısı ve supervise/recla basımının bayt kilidi. İşletme-bağımsız üretici (kur_portal.py)
Portföy portal robotunun dalında; bu dosya ona bağlı değil.

İçerik kaynağı (sayfa metni bu kayıtlardan; her rakam N() ile kayda geçer, kayıtsız rakam = DUR):
  · gonderim/02-teshis-tek-sayfa.md: WhatsApp ekinin yapısı ve sözü (tek sayfa ek ile portal aynı şeyi söyler)
  · gonderim/01-whatsapp-mesaji-v3.txt: görüşme süresi ("N-M dakikalık"), CTA e-postasının görüşme satırında
  · ham/aio-S1.txt · ham/aio-S2.txt: sorgu (birebir), zaman, AI Bakışı var/yok, sayfada Timeturk ve kişi adı
  · asama3-olcum.md: yanıtta adı geçen yayınlar · gizli kaynak sayısı · V4 · V5 · V7 · D1 · D3 · D4
  · Bilinc/recla/musteriler/timeturk.md: önce ölçümü günü; kişi adı ve telefon YALNIZ kapı için okunur, basılmaz
  · Bilinc/recla/OLGULAR.md: tek CTA'nın adresi (Recla e-postası)

Kurallar (her biri aşağıda KAPI; biri kalırsa sayfa BASILMAZ):
  · noindex,nofollow · sitemap'te yok · başka sayfadan bağlantı yok (yalnız WhatsApp/e-postayla paylaşılır).
  · Kişi adı yok, unvan yok (musteriler/timeturk.md: "karar verici ve iletişim bilgisi yalnız bu dosyaya yazılır; sayfalara, PR'lara,
    kayıt dizinlerine yazılmaz"). Telefon yok. E-posta yalnız OLGULAR'daki Recla adresi.
  · Fiyat yok (tek sayfa ek ve WhatsApp v3 fiyat 0; ücret görüşmede). Em dash ve uzun tire yok. Tek h1, tek CTA, başka bağlantı yok.
  · Hitap "siz"; "biz" dili yok (kur_musteri kuralı; edilgen: "denendi", "soruldu"). Araç adı, iç yol, kayıt işareti yok.
"""
import html
import pathlib
import re
import sys
import urllib.parse

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_musteri as km  # noqa: E402  (kapılar ve kökler: KOK · HEDEF · KAYIT)
from kur_musteri import OlcumDurdu, KapiKaldi, katla  # noqa: E402

SLUG = "timeturk"
KOSU = km.KAYIT / "20260926-2341-geo-timeturk"
KAYNAK = {
    "aio1": KOSU / "ham" / "aio-S1.txt",
    "aio2": KOSU / "ham" / "aio-S2.txt",
    "olcum": KOSU / "asama3-olcum.md",
    "ek": KOSU / "gonderim" / "02-teshis-tek-sayfa.md",
    "wa": KOSU / "gonderim" / "01-whatsapp-mesaji-v3.txt",   # görüşme süresi (mesajla aynı söz)
    "musteri": km.KOK / "Bilinc" / "recla" / "musteriler" / "timeturk.md",
    "olgular": km.KOK / "Bilinc" / "recla" / "OLGULAR.md",
}
AY = {"Eyl": "Eylül", "Eki": "Ekim"}


def oku(ad):
    p = KAYNAK[ad]
    if not p.is_file():
        raise OlcumDurdu("kaynak yok: %s (%s)" % (ad, p.name))
    return p.read_text(encoding="utf-8")


def bul(desen, metin, ne, bayrak=re.M):
    m = re.search(desen, metin, bayrak)
    if not m:
        raise OlcumDurdu("kayıtta bulunamadı: %s" % ne)
    return m


def satir(metin, bas, ne):
    """Markdown tablo satırının hücreleri (ilk hücre `bas` ile başlar)."""
    m = bul(r"^\|\s*%s[^|]*\|(.*)\|\s*$" % re.escape(bas), metin, ne)
    return [h.strip().replace("\\|", "|") for h in re.split(r"(?<!\\)\|", m.group(1))]


class Sayilar:
    """Sayfadaki her rakam buradan geçer (kur_musteri.Sayilar'ın dar hâli: yalnız tamsayı ve hazır metin)."""
    def __init__(self):
        self.kayit = set()

    def __call__(self, x):
        s = str(x)
        self.kayit.update(re.findall(r"\d+", s))
        return s


# ——— kayıtlar ——————————————————————————————————————————————————————————————————————————————————
def topla():
    v = {}
    for i, ad in ((1, "aio1"), (2, "aio2")):
        t = oku(ad)
        z = bul(r"^zaman: (\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})", t, "%s zaman" % ad)
        v["s%d" % i] = {
            "sorgu": bul(r"^sorgu \(birebir\): (.+)$", t, "%s sorgu" % ad).group(1).strip(),
            "yil": z.group(1), "ay": int(z.group(2)), "gun": str(int(z.group(3))), "saat": "%s:%s" % (z.group(4), z.group(5)),
            "aio": bul(r"AI Bakışı: (VAR|YOK)", t, "%s AI Bakışı" % ad).group(1) == "VAR",
            "timeturk": bul(r'sayfa gövdesinde "timeturk": (VAR|YOK)', t, "%s timeturk" % ad).group(1) == "VAR",
            "kisi": bul(r"sahibin adı: (VAR|YOK)", t, "%s kişi" % ad).group(1) == "VAR",
        }
    if v["s1"]["ay"] != 9 or v["s2"]["ay"] != 9 or v["s1"]["gun"] != v["s2"]["gun"]:
        raise OlcumDurdu("iki ölçüm aynı gün (Eylül) değil; sayfa cümlesi tek gün söylüyor")
    o = oku("olcum")
    yay = satir(o, "Metinde adı geçen yayınlar", "yayınlar satırı")
    v["s1"]["kaynak"] = [x.strip() for x in yay[0].split("·")]
    v["s2"]["kaynak"] = [x.strip() for x in yay[1].split(";")[0].split("·")]
    v["s2"]["bagsiz"] = [x.strip() for x in bul(r"bağlantısız: (.+)$", yay[1], "S2 bağlantısız anılanlar", 0).group(1).split("·")]
    bag = satir(o, "AI Bakışı bloğundaki bağlantılar", "bağlantılar satırı")
    v["s2"]["gizli"] = bul(r"\+(\d+) gizli kaynak açılmadı", bag[1], "S2 gizli kaynak", 0).group(1)
    v["yazi"] = bul(r"(\d+) Makale", satir(o, "V7", "V7")[1], "V7 makale sayısı", 0).group(1)
    v["ilce"] = bul(r"…?([A-ZÇĞİÖŞÜ][a-zçğıöşü]+)/İstanbul", satir(o, "V5", "V5")[1], "V5 idare merkezi", 0).group(1)
    if "JSON-LD geçersiz" not in satir(o, "V5", "V5")[2] or "geçersiz" not in satir(o, "V8", "V8")[1]:
        raise OlcumDurdu("V5/V8 JSON-LD geçersiz ölçümü kayıtta yok; karakter hatası cümlesi basılmaz")
    if "içerik yok" not in satir(o, "V4", "V4")[1]:
        raise OlcumDurdu("V4 Hakkımızda boş ölçümü yok")
    if '"İstanbul" 0' not in satir(o, "V2", "V2")[2]:
        raise OlcumDurdu("V2 başlık/tanıtımda İstanbul 0 ölçümü yok")
    if "**yok**" not in satir(o, "D1", "D1")[1]:
        raise OlcumDurdu("D1 Vikipedi maddesi yok ölçümü yok")
    v["vp_adres"] = bul(r"\*\*(\d+)\*\*", satir(o, "D3", "D3")[1], "D3 tekil adres", 0).group(1)
    d4 = satir(o, "D4", "D4")
    v["vp_ornek"] = bul(r"rastgele (\d+) örnek", d4[0], "D4 örnek", 0).group(1)
    v["vp_404"] = bul(r"\*\*(\d+) × 404", d4[1], "D4 404", 0).group(1)
    m = oku("musteri")
    once = satir(m, "Önce ölçümü (elle)", "önce ölçümü")[0]
    g = bul(r"^(\d{1,2}) (Eyl|Eki)\b", once, "önce ölçümü günü", 0)
    v["once"] = {"gun": g.group(1), "ay": AY[g.group(2)]}
    if "çıkmadı" not in once:
        raise OlcumDurdu("önce ölçümü 'çıkmadı' demiyor")
    # Kapı girdileri: basılmaz
    kv = [h for h in re.findall(r"^\| Karar verici \| ([^|]+)\|", m, re.M) if "████" not in h]
    v["gizli_ad"] = kv[-1].split("·")[0].strip() if kv else None
    tel = re.search(r"^\| Telefon \(WhatsApp\) \| ([\d ]+) \|", m, re.M)
    v["gizli_tel"] = re.sub(r"\D", "", tel.group(1)) if tel else None
    if not v["gizli_ad"] or len(v["gizli_ad"].split()) < 2 or not v["gizli_tel"]:
        raise OlcumDurdu("kişi adı ya da telefon kapı için okunamadı (kapısız basım yapılmaz)")
    v["eposta"] = satir(oku("olgular"), "E-posta", "OLGULAR e-posta")[0]
    if not re.fullmatch(r"[\w.+-]+@recla\.app", v["eposta"]):
        raise OlcumDurdu("OLGULAR e-postası Recla adresi değil")
    v["sure"] = bul(r"(\d+-\d+) dakikalık", oku("wa"), "WhatsApp v3 görüşme süresi", 0).group(1)
    ek = oku("ek")
    for soz in ("İlk üç adım", "Sizden üç cevap", "Sitenin kendini doğru tanıtması", "Yeniden ölçüm", "tarih verilmez"):
        if soz not in ek:
            raise OlcumDurdu("tek sayfa ekte '%s' yok; portal ekle aynı şeyi söylemeli" % soz)
    return v


# ——— sayfa ———————————————————————————————————————————————————————————————————————————————————————
CSS = """:root{color-scheme:light dark;
  --zemin:#F6F4EF; --kart:#FCFBF8; --murekkep:#1E1D1A; --soluk:#5B564F; --cizgi:rgba(30,29,26,.12);
  --vurgu:#C85A3A; --vurgu-metin:#A03F24; --vurgu-acik:#F3DCD3; --pill:#1C1B18; --pill-yazi:#F6F4EF; --golge-buyuk:0 6px 20px rgba(0,0,0,.14);
  --sans:-apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){
  --zemin:#1B1A17; --kart:#232220; --murekkep:#F6F4EF; --soluk:#A9A69C; --cizgi:rgba(246,244,239,.14);
  --vurgu:#E07A57; --vurgu-metin:#F0A188; --vurgu-acik:#4A2A20; --pill:#F6F4EF; --pill-yazi:#1B1A17; --golge-buyuk:0 6px 20px rgba(0,0,0,.5)}}
:root[data-theme="dark"]{
  --zemin:#1B1A17; --kart:#232220; --murekkep:#F6F4EF; --soluk:#A9A69C; --cizgi:rgba(246,244,239,.14);
  --vurgu:#E07A57; --vurgu-metin:#F0A188; --vurgu-acik:#4A2A20; --pill:#F6F4EF; --pill-yazi:#1B1A17; --golge-buyuk:0 6px 20px rgba(0,0,0,.5)}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--zemin);color:var(--murekkep);font-family:var(--sans);font-size:17px;line-height:1.55;-webkit-font-smoothing:antialiased}
.sayfa{max-width:680px;margin:0 auto;padding:24px 16px 96px}
.ust{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:28px;color:var(--soluk);font-size:14px}
.ust b{color:var(--murekkep);font-size:17px;letter-spacing:-.01em}
h1,h2{font-weight:700;letter-spacing:-.02em;text-wrap:balance;margin:0}
h1{font-size:clamp(27px,6.4vw,38px);line-height:1.14}
h2{font-size:clamp(21px,4.8vw,25px);line-height:1.25;margin-top:40px}
p{margin:12px 0 0}
.giris{color:var(--soluk)}
.soru{background:var(--kart);border:1px solid var(--cizgi);border-radius:14px;padding:16px;margin-top:14px}
.soru q{display:block;font-weight:700;font-size:18px;quotes:"\\201C" "\\201D"}
.soru dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:12px 0 0}
.soru dt{color:var(--soluk)}
.soru dd{margin:0}
.yok{color:var(--vurgu-metin);font-weight:700}
.not{color:var(--soluk);font-size:15px}
ul,ol{padding-left:22px;margin:12px 0 0}
li{margin-top:10px}
.cevap{background:var(--vurgu-acik);border-radius:14px;padding:18px 16px;margin-top:40px}
.cevap h2{margin-top:0}
/* S12-2: tek düğme /robots ve /yatirimci ile aynı mürekkep hap (.pill, yatirimci.html ile birebir); ayrı .cta tipi yok */
.pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--pill);color:var(--pill-yazi);border:0;border-radius:99px;padding:15px 24px;font:600 16px/1 var(--sans);cursor:pointer;box-shadow:var(--golge-buyuk);text-decoration:none;min-height:48px}
.eylem{margin-top:16px}
.eylem .pill{width:100%}
.pill:focus-visible{outline:3px solid var(--vurgu);outline-offset:3px}
footer{margin-top:40px;color:var(--soluk);font-size:14px}"""


def e(s):
    return html.escape(s, quote=True)


def uret(v):
    N = Sayilar()
    s1, s2 = v["s1"], v["s2"]
    gun = "%s %s %s" % (N(s1["gun"]), "Eylül", N(s1["yil"]))

    def durum(var):
        return "var" if var else '<span class="yok">yok</span>'

    def kart(s, ek=""):
        return ('<div class="soru"><q>%s</q><dl><dt>Yapay zekâ yanıtı</dt><dd>%s</dd><dt>Timeturk</dt><dd>%s</dd>'
                '<dt>Adınız</dt><dd>%s</dd><dt>Yanıtta görünen kaynaklar</dt><dd>%s%s</dd></dl></div>'
                % (e(s["sorgu"]), "var" if s["aio"] else "yok", durum(s["timeturk"]), durum(s["kisi"]), e(", ".join(s["kaynak"])), ek))

    konu = "Timeturk: üç cevap ve görüşme saati"
    govde = ("%s) Esas site adresi: timeturk.com / timeturk.com.tr\n"
             "%s) Türkçe Vikipedi'de benimle aynı adı taşıyan kişi maddesi: beni anlatıyor / ad benzerliği\n"
             "%s) \"Bağımsız\" ve \"İstanbul merkezli\" diye tanıtmak, beni kurucu olarak yazmak: doğru / doğru değil\n\n"
             "%s dakikalık görüşme için size uyan gün ve saat: \n") % (N(1), N(2), N(3), N(v["sure"]))
    mailto = "mailto:%s?subject=%s&body=%s" % (v["eposta"], urllib.parse.quote(konu), urllib.parse.quote(govde))
    title = "Timeturk · Google'ın yapay zekâ yanıtında iki soru · Recla"
    desc = ("Timeturk için hazırlandı: iki soruda Google'ın en üstteki yapay zekâ yanıtı, Timeturk ve adınızın durumu, "
            "sitede ölçülen eksikler ve ilk üç adım.")
    ana = [
        '<header class="ust"><b>Recla</b><span>Timeturk için hazırlandı</span></header>',
        "<main>",
        "<h1>Sizin iki sorunuz: Google'ın en üstündeki yapay zekâ yanıtında Timeturk</h1>",
        '<p class="giris">Son ölçüm ve eksikler bölümlerindeki her satır bir ölçümdür, tahmin değildir. Sonda ilk üç adım ve sizden istenen üç kısa cevap var.</p>',
        "<h2>Önce: restoranda, elle</h2>",
        "<p>%s %s'de restoranda iki soru birlikte Google'da denendi. İkisinde de Timeturk ve adınız çıkmadı.</p>"
        % (N(v["once"]["gun"]), v["once"]["ay"]),
        "<h2>Son ölçüm: aynı iki soru, aynı yazımla</h2>",
        "<p>%s gecesi, saat %s ve %s'de iki soru yeniden soruldu. Google'ın en üstteki yapay zekâ yanıtı ikisinde de var.</p>"
        % (gun, N(s1["saat"]), N(s2["saat"])),
        kart(s1),
        kart(s2, " (yanıtta açılmayan %s kaynak daha var; yanıt ayrıca şu adları bağlantısız anıyor: %s)"
             % (N(s2["gizli"]), e(", ".join(s2["bagsiz"])))),
        '<p class="not">Ölçüm tek seferdir ve Google hesabı açık bir tarayıcıda yapıldı; yanıt kişiye ve zamana göre değişebilir.</p>',
        "<h2>Neden: sitede görülen eksikler</h2>",
        "<p>Yapay zekânın bir kaynağı neden seçmediği kesin bilinemez. Aşağıdakiler ölçülen eksiklerdir.</p>",
        "<ul>",
        "<li><b>Birinci soru.</b> Yanıt, bağımsız gazetecilik hakkında yazı ya da rapor yayımlayanları gösteriyor. Bakılan sayfalarda "
        "(ana sayfa, künye, Hakkımızda, yazar sayfanız) bu soruya cevap veren bir sayfa yok; Hakkımızda sayfası %s Eylül ölçümünde boştu.</li>" % N(s1["gun"]),
        "<li><b>İkinci soru.</b> Yanıt, adında ve başlığında İstanbul geçen yerel siteleri seçiyor. Timeturk'ün idare merkezi İstanbul'da "
        "(künye: %s), ama site bunu başlığında, tanıtım cümlesinde ve kurum bilgisinde söylemiyor.</li>" % e(v["ilce"]),
        "<li><b>Adınız.</b> Yazar sayfanızda %s yazı var, ama sayfa sizi yalnız “Yazar” olarak tanıtıyor; yayındaki rolünüz yalnız "
        "künye metninde yazıyor. Künye sayfasında arama motorları ve yapay zekâ için yazılan, ekranda görünmeyen tanıtım bilgisi bir "
        "karakter hatası yüzünden okunamıyor; aynı hata son yazınız dahil bazı yazılarda da var. Sayfada biyografi yok.</li>" % N(v["yazi"]),
        "<li><b>Dışarıdaki izler.</b> Türkçe Vikipedi'den Timeturk'e %s ayrı adresle bağlantı var; rastgele açılan %s adresin %s'si "
        "“sayfa bulunamadı” veriyor (sitenin eski adres biçimleri). Timeturk'ün kendi Vikipedi maddesi yok.</li>"
        % (N(v["vp_adres"]), N(v["vp_ornek"]), N(v["vp_404"])),
        "</ul>",
        "<h2>İlk üç adım</h2>",
        "<ol>",
        "<li><b>Sizden üç cevap.</b> Esas adres timeturk.com mu olsun (timeturk.com.tr güvenli bağlantıda hata veriyor)? Türkçe "
        "Vikipedi'de sizinle aynı adı taşıyan bir kişi maddesi var; o madde sizi mi anlatıyor, yoksa ad benzerliği mi? Timeturk'ü “bağımsız” ve “İstanbul merkezli” "
        "diye tanıtmak ve sizi kurucusu olarak yazmak doğru mu? Sizin söylemediğiniz bir şey yazılmaz.</li>",
        "<li><b>Sitenin kendini doğru tanıtması.</b> Künye ve yazılardaki karakter hatasının düzeltilmesi; kurum bilgisine sahibi olarak "
        "sizin ve merkez olarak İstanbul'un eklenmesi; yazar sayfanızın rolünüzü ve biyografinizi söylemesi; Hakkımızda sayfasının "
        "doldurulması. Metinler sizin verdiğiniz bilgiyle yazılır ve size onaya gelir; düzeltmeler sitenizin teknik ekibine yazılı "
        "olarak verilir, site şifresi istenmez.</li>",
        "<li><b>Yeniden ölçüm.</b> Bu düzeltmeler yayına çıkınca aynı iki soru aynı yazımla yeniden sorulur ve sonuç bu sayfaya eklenir. "
        "Yapay zekâ yanıtlarının ne zaman değişeceğine kimse gün veremez; tarih verilmez.</li>",
        "</ol>",
        '<section class="cevap" id="cevap">',
        "<h2>Üç cevap ve görüşme saati</h2>",
        "<p>Düğme, üç soruyu ve görüşme satırını hazır yazılmış bir e-posta açar. Her soruda seçeneklerden birini bırakıp görüşme "
        "satırına size uyan gün ve saati yazmanız yeter. Timeturk alan "
        "adlı kurumsal adresinizden gönderirseniz sayfanın devamı da o adrese gelir. Aynı cevapları WhatsApp'tan da yazabilirsiniz.</p>",
        '<p class="eylem"><a class="pill" href="%s">Cevapları e-postayla gönderin</a></p>' % e(mailto),
        "</section>",
        "</main>",
        "<footer>Bu sayfa yalnız size gönderildi; arama motorlarına kapalıdır ve başka bir sayfadan bağlantı verilmez.</footer>",
    ]
    doc = "\n".join([
        '<!doctype html><html lang="tr"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">',
        "<title>%s</title>" % e(title),
        '<meta name="description" content="%s">' % e(desc),
        '<meta property="og:type" content="website"><meta property="og:url" content="https://recla.app/%s">' % SLUG,
        '<meta property="og:title" content="%s"><meta property="og:description" content="%s">' % (e(title), e(desc)),
        '<meta name="theme-color" content="#F6F4EF"><link rel="icon" href="/icon.svg" type="image/svg+xml">',
        "<style>%s</style>" % CSS,
        '</head><body><div class="sayfa">',
    ] + ana + ["</div></body></html>", ""])
    return doc, N


# ——— kapılar (kur_musteri.py kuralları, bu sayfanın dar yüzeyinde) ————————————————————————————————
FIYAT = re.compile(r"fiyat|ucret|bedava|\blira\b|\btl\b|₺|€|\$|odeme|abonelik|indirim|butce|maliyet|price|free\b")
BIZ = re.compile(r"\b(biz|bizim|bize|bizi|sorduk|denedik|actik|baktik|olctuk|gorduk|yazdik|bulduk|topladik)\b"
                 r"|\b\w+(?:iyoruz|uyoruz|acagiz|ecegiz|imiz|umuz)\b")
SEN = re.compile(r"\b(sen|senin|sana|seni|sende|abi)\b")
UNVAN = re.compile(r"imtiyaz sahibi|genel yayin yonetmeni")
IC = re.compile(r"/Users/|Bilinc|Robotlar|\.md\b|~/|file:|████|\[ÇIKARIM\]|\[TÜRETİLDİ\]|Claude|curl|JSON-LD|asama3|aio-S", re.I)


def gorunen(doc):
    g = re.sub(r"<style[\s>][\s\S]*?</style>", " ", doc)
    g = re.sub(r"<[^>]+>", " ", g)
    return re.sub(r"\s+", " ", html.unescape(g))


def kapi(doc, N, v):
    h = []
    govde = doc.split("</head>", 1)[1] if "</head>" in doc else ""
    ozn = " ".join(html.unescape(x) for x in re.findall(r'(?:content|href|alt|title|aria-label)="([^"]*)"', doc))
    ozn = urllib.parse.unquote(ozn)
    g = gorunen(govde)
    tum = katla(g + " " + ozn + " " + gorunen(doc.split("</head>", 1)[0]))
    rb = re.findall(r'<meta name="robots" content="([^"]+)"', doc)
    if rb != ["noindex,nofollow"]:
        h.append("robots: %r (beklenen yalnız noindex,nofollow)" % rb)
    if len(re.findall(r"<h1[\s>]", doc)) != 1:
        h.append("h1 sayısı 1 değil")
    hr = re.findall(r'href="([^"]*)"', govde)
    if len(re.findall(r'class="pill"', govde)) != 1 or re.search(r'class="cta"', govde) or len(hr) != 1 or not html.unescape(hr[0]).startswith("mailto:%s?" % v["eposta"]):
        h.append("tek CTA değil (bağlantı %d)" % len(hr))
    if re.search(r"[—–‒―⸺]|&mdash;|&#8212;|&ndash;|&#8211;", doc):
        h.append("em dash / uzun tire")
    for ad_, rx in (("fiyat", FIYAT), ("biz dili", BIZ), ("sen dili", SEN), ("unvan", UNVAN)):
        m = rx.search(tum)
        if m:
            h.append("%s: %r" % (ad_, m.group(0)))
    for p in v["gizli_ad"].split():
        if re.search(r"\b%s\b" % re.escape(katla(p)), tum):
            h.append("kişi adı parçası")
    rakam = re.sub(r"\D", "", doc)
    if v["gizli_tel"][-7:] in rakam:
        h.append("müşteri telefonu")
    if re.search(r"(?:\d[\s.-]?){10,}", g + " " + ozn):
        h.append("telefon biçimli sayı")
    posta = [x for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", doc) if x != v["eposta"]]
    if posta:
        h.append("başka e-posta: %s" % posta)
    if IC.search(doc):
        h.append("iç yol / araç adı / kayıt işareti: %r" % IC.search(doc).group(0))
    # metin taşıyan head alanları (renk kodu gibi öznitelikler sayı değil)
    meta = " ".join(re.findall(r"<title>([^<]*)</title>", doc)
                    + re.findall(r'<meta (?:name|property)="(?:description|og:title|og:description)" content="([^"]*)"', doc))
    # gövdedeki bağlantılar (CTA e-postasının konu ve gövdesi) URL çözülmüş hâliyle; denetçi #107 @d459cd6: mailto kapsam dışıydı
    bag = urllib.parse.unquote(" ".join(html.unescape(x) for x in hr))
    kayitsiz = sorted(set(re.findall(r"\d+", g + " " + html.unescape(meta) + " " + bag)) - N.kayit)
    if kayitsiz:
        h.append("kayıtsız sayı: %s" % kayitsiz)
    return h


def yazim_kapisi(hedef):
    """kur_musteri.yaz'ın bağlantı kapıları: sitemap'te yol yok, başka sayfadan bağlantı yok (YAZMADAN önce)."""
    sm = hedef / "sitemap.xml"
    if not sm.is_file():
        sm = km.DEPO / "sitemap.xml"
    if km.sitemapte_yol(SLUG, sm.read_text(encoding="utf-8")):
        raise KapiKaldi("sitemap.xml /%s içeriyor; bu sayfa sitemap'e girmez" % SLUG)
    for p in sorted(km.DEPO.rglob("*.html")):
        r = p.relative_to(km.DEPO).parts
        if r[0].startswith(".") or r[0] in ("node_modules", "tools", "test", "docs", "outputs", SLUG):
            continue
        if km.baglanti_veriyor(SLUG, p.read_text(encoding="utf-8", errors="ignore")):
            raise KapiKaldi("%s /%s'e bağlantı veriyor; bağlantı verilmez" % ("/".join(r), SLUG))


def bas():
    v = topla()
    doc, N = uret(v)
    h = kapi(doc, N, v)
    if h:
        raise KapiKaldi("KAPI KALDI: %s. Sayfa BASILMADI." % " · ".join(h))
    hedef = km.HEDEF
    yazim_kapisi(hedef)
    p = hedef / SLUG / "index.html"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(doc, encoding="utf-8")
    print("basıldı: %s/index.html (%d bayt) · sayılar kayıtlı: %s" % (SLUG, len(doc.encode("utf-8")), " ".join(sorted(N.kayit, key=lambda x: (int(x), x)))))


def sina():
    v = topla()
    doc, N = uret(v)
    yesil = kapi(doc, N, v)
    ad = v["gizli_ad"].split()
    ic = "</main>"
    kirmizi = [
        ("robots index", doc.replace("noindex,nofollow", "index,follow"), "robots"),
        ("robots meta yok", doc.replace('<meta name="robots" content="noindex,nofollow">', ""), "robots"),
        ("iki h1", doc.replace(ic, "<h1>x</h1>" + ic), "h1"),
        ("ikinci bağlantı", doc.replace(ic, '<a href="https://recla.app">x</a>' + ic), "tek CTA"),
        ("CTA başka adres", doc.replace("mailto:" + v["eposta"], "mailto:x@recla.app"), "tek CTA"),
        ("em dash", doc.replace("</h1>", " — x</h1>"), "em dash"),
        ("em dash varlık", doc.replace("</h1>", " &mdash; x</h1>"), "em dash"),
        ("fiyat", doc.replace(ic, "<p>Ücretsiz başlangıç</p>" + ic), "fiyat"),
        ("fiyat büyük harf İ", doc.replace(ic, "<p>ÜCRETİ görüşmede</p>" + ic), "fiyat"),
        ("fiyat mailto gövdesinde", doc.replace("%s%%20dakikal" % v["sure"], "%%C3%%BCcret%%20%s%%20dakikal" % v["sure"]), "fiyat"),
        ("biz dili", doc.replace(ic, "<p>Sonucu yeniden sorduk.</p>" + ic), "biz dili"),
        ("biz eki", doc.replace(ic, "<p>Ekibimiz hazır.</p>" + ic), "biz dili"),
        ("sen dili", doc.replace(ic, "<p>Adem abi selam, senin siten.</p>" + ic), "sen dili"),
        ("unvan", doc.replace(ic, "<p>İMTİYAZ SAHİBİ olarak</p>" + ic), "unvan"),
        ("kişi adı", doc.replace(ic, "<p>Sayın %s</p>" % ad[0] + ic), "kişi adı"),
        ("kişi soyadı büyük harf", doc.replace(ic, "<p>%s</p>" % ad[-1].upper() + ic), "kişi adı"),
        ("kişi adı açıklamada", doc.replace('<meta name="description" content="', '<meta name="description" content="%s ' % ad[0]), "kişi adı"),
        ("telefon", doc.replace(ic, "<p>%s</p>" % " ".join(v["gizli_tel"][i:i + 3] for i in range(0, 10, 3)) + ic), "müşteri telefonu"),
        ("başka telefon", doc.replace(ic, "<p>0212 555 44 33</p>" + ic), "telefon biçimli"),
        ("başka e-posta", doc.replace(ic, "<p>info@timeturk.com</p>" + ic), "başka e-posta"),
        ("iç yol", doc.replace(ic, "<!-- /Users/x/Bilinc/a.md -->" + ic), "iç yol"),
        ("araç adı", doc.replace(ic, "<p>Claude in Chrome ile ölçüldü</p>" + ic), "iç yol"),
        ("kayıt işareti", doc.replace(ic, "<p>[ÇIKARIM]</p>" + ic), "iç yol"),
        ("kayıtsız sayı", doc.replace(ic, "<p>9 sayfa bakıldı</p>" + ic), "kayıtsız sayı"),
        ("kayıtsız sayı mailto gövdesinde", doc.replace("%s%%20dakikal" % v["sure"], "45-90%20dakikal"), "kayıtsız sayı"),
        ("kayıtsız madde no mailto gövdesinde", doc.replace("body=1%29", "body=7%29"), "kayıtsız sayı"),
        ("kayıtsız sayı açıklamada", doc.replace('<meta name="description" content="', '<meta name="description" content="12 bulgu '), "kayıtsız sayı"),
    ]
    kacti = []
    for ad_, bozuk, bek in kirmizi:
        if not any(x.startswith(bek) for x in kapi(bozuk, N, v)):
            kacti.append(ad_)
    # yazım kapısı: sitemap'e ve başka sayfaya eklenen bağlantı (geçici dizinde)
    import tempfile
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t)
        (t / "sitemap.xml").write_text("<urlset><url><loc>https://recla.app/timeturk</loc></url></urlset>", encoding="utf-8")
        try:
            yazim_kapisi(t)
            kacti.append("sitemap")
        except KapiKaldi:
            pass
    n = len(kirmizi) + 1
    print("kur_timeturk --sina: kırmızı %d/%d yakalandı · yeşil %d hata%s%s" % (
        n - len(kacti), n, len(yesil), (" · KAÇAN: " + ", ".join(kacti)) if kacti else "", (" · " + " · ".join(yesil)) if yesil else ""))
    if kacti or yesil:
        raise SystemExit(1)


if __name__ == "__main__":
    try:
        sina() if "--sina" in sys.argv[1:] else bas()
    except (OlcumDurdu, KapiKaldi) as x:
        print(str(x), file=sys.stderr)
        raise SystemExit(1)
