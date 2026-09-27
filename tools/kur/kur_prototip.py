# -*- coding: utf-8 -*-
"""Supervise pilot prototipi · /supervise/pilot/prototip (Supervise pilot prototip robotu · Kurulum robotu + GEO Robotu'nun asistanı · 27 Eyl 2026).

Kullanıcı (27 Eyl 00:5x, birebir): "ozellikle /supervise/pilot/prototip diye normalde baslasaydik ne uretecektik gormelerini sagla
bizim sayfada gozuksunler" · "adamlarin githuba merge atmayacaksin bizim /supervise/pilot/prototip buraya atacaksin".
İlke: kurulmamış kurulmuş gösterilmez (XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when it
isn't."). Her sayfa ilk ekranda "PROTOTİP · pilot başlasaydı üretilecekler · canlı sitenizde değil" der.

NE BASAR (yalnız bunlar; başka dosyaya yazmaz)
  supervise/pilot/prototip/index.html          → /supervise/pilot/prototip          (ilk teslimin özeti: önce/sonra · llms.txt ·
                                                                                      JSON-LD önizlemesi · görünmeyen değişiklikler · sıra)
  supervise/pilot/prototip/<slug>.html × 4     → /supervise/pilot/prototip/<slug>   (hedef soru başına cevap sayfası örneği)
Hepsi noindex,follow: Supervise'ın cümlelerinin kopyası dizine girmez (scUvUjUp "only mention here the pages you actually want
to be discovered."); site haritasına ve llms.txt'e YAZILMAZ (izin kaydı askıda; test/vaka-askida.test.mjs).

METİN: cevap sayfalarındaki bilgi cümleleri YALNIZ Supervise'ın kendi sitesinden, birebir (SV sözlüğü; kaynak adresi yanında).
Sitede karşılığı olmayan cümle yazılmaz, yerine ████ basılır (pilotta Supervise'tan istenir). Recla'nın metni yalnız düzen,
başlık ve açıklamadır. GEO skill kuralı: "hazır dosyalar ... yalnız sitenin kendi cümleleri" (Robotlar/kurulum/skills/geo/SKILL.md NE 10).
SAYI: ölçüm dosyaları (elle sayı yok)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260922-2206-geo-supervise/olcum.md    (6 sorgu × motor, 22 Eyl 2026)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260922-2206-geo-supervise/kontrol.md  (canlı site taraması, 18 sayfa, 22 Eyl 2026)
DEPO: Supervise'ın kod deposu SALT OKUNDU (git clone --depth 1, geçici dizin); --kaynak <klon> SV cümlelerini ve DEPO_OLCUM'u
klonda yeniden ölçer. Supervise deposuna yazılmaz.

KAPILAR (biri düşerse HİÇBİR dosya yazılmaz):
  prototip bandı her sayfada ilk ekranda · noindex,follow · "canlı sitenizde / canlıda / yayında" olumlu iddiası 0 ·
  kişi adı (müşteri kaydındaki kişiler, özetle) 0 · e-posta 0 · telefon 0 · fiyat sözü 0 (Supervise alıntısı hariç) ·
  iç yol / kayıt dizini / sır 0 · em dash 0 (Recla metni) · tek h1 · title 50-60 / açıklama 150-160 (TBhS34km) ·
  JSON-LD önizlemesindeki soru-cevap = görünen soru-cevap · SV cümlesi birebir (--kaynak ile) · sayılar ölçüm dosyasından ·
  kur_ortak kapıları (css · çip · ölü CSS).

python3 tools/kur/kur_prototip.py                          # basar (hedef: RECLA_HEDEF ya da depo kökü)
python3 tools/kur/kur_prototip.py --kaynak <supervise-klon> # + SV cümlelerini ve depo ölçümünü klonda doğrular
python3 tools/kur/kur_prototip.py --sina                   # kırmızı/yeşil (geçici dizinde; depoya yazmaz)
"""
import os, sys, re, json, html, hashlib, pathlib, tempfile, subprocess
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_ortak as O
from kur_ortak import KIM, _OLCUM_KOK, DEPO, ust, kafa, css_kapisi, cip_kapisi, sayfa_ayikla

HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
CIKTI = pathlib.Path("supervise") / "pilot" / "prototip"
URL = "https://recla.app/supervise/pilot/prototip"
SITE = "https://www.supervise.com.tr"
KAYIT = _OLCUM_KOK / "Robotlar" / "kurulum" / "kayit" / "20260922-2206-geo-supervise"
MUSTERI_KAYDI = _OLCUM_KOK / "Bilinc" / "recla" / "musteriler" / "supervise.md"
BAND = "PROTOTİP · pilot başlasaydı üretilecekler · canlı sitenizde değil"
ROBOTS = "noindex,follow"


class Durdu(SystemExit):
    """Kapı düştü. Hiçbir dosya yazılmadı."""


def dur(m):
    raise Durdu("kur_prototip: " + m + " · BASILMADI")


def esc(s):
    return html.escape(s, quote=False)


def attr(s):
    return html.escape(s, quote=True)


def k(*ids):
    return " " + O.k(*ids) if ids else ""


# ——— Supervise'ın kendi cümleleri (birebir; kaynak: sitenin /icerik-merkezi yazıları · depo 22 Eyl 2026) ————————————————
# Anahtar → (yazının adres parçası, cümle). --kaynak verilince her cümle klonun data/libraryData.js dosyasında birebir aranır.
AR, SAN, VER, SV_AG = ("ar-ge-fon-destegi-danismanligi", "sanayi-ve-teknoloji-bakanligi-destekleri",
                       "vergi-tesvikleri-danismanligi", "supervise-ile-arge-merkezi-teknopark-basvuru-sureci")
SV = {
    "kosgeb_odak": (AR, "KOSGEB'in Ar-Ge destekleri, TÜBİTAK'a göre daha çok ticarileşmeye, ürün geliştirmeye (Ür-Ge) ve pazara hızlı çıkmaya odaklanır."),
    "kosgeb_hibe": (SAN, "KOBİ'lerin en büyük destekçisi olan KOSGEB, çok çeşitli alanlarda hibe ve geri ödemeli destekler sunar."),
    "kosgeb_s1": (SAN, "Hem Yatırım Teşvik Belgesi alıp hem de KOSGEB desteği kullanabilir miyim?"),
    "kosgeb_c1": (SAN, "Evet, kullanabilirsiniz. Ancak kritik bir kural vardır: Aynı harcama kalemi (örneğin aynı makine) iki farklı kamu kaynağından desteklenemez."),
    "kosgeb_s3": (SAN, "KOSGEB'e başvurmak için özel bir şart var mı?"),
    "kosgeb_c3": (SAN, "En temel şart, KOBİ tanımına uymanızdır (Yıllık net satış hasılatı veya mali bilançosu 500 Milyon TL'yi aşmayan ve 250 kişiden az çalışanı olan işletmeler). Ayrıca, KOSGEB Veri Tabanı'na kayıtlı ve KOBİ Beyannamenizin güncel olması gerekir."),
    "hata_s": (SAN, "Destek süreçlerinde en sık yapılan hata nedir?"),
    "hata_c": (SAN, "En sık yapılan hata, 'Nasılsa bir şekilde alırız' düşüncesiyle sürece profesyonel bir hazırlık yapmadan başlamaktır."),
    "agm_kim_s": (VER, "Kimler Faydalanabilir?"),
    "agm_kim": (VER, "En az 15 tam zamanlı Ar-Ge personeli (Tasarım Merkezleri için 10) istihdam eden ve Ar-Ge/Tasarım faaliyetleri için ayrı bir fiziksel alan ayıran tüm sermaye şirketleri."),
    "agm_sv1": (SV_AG, "Supervise, başvuru sürecini firmanın üzerinde minimum iş yükü bırakacak şekilde uçtan uca yönetir."),
    "agm_sv2": (SV_AG, "İlk aşamada firma ile bir ön görüşme yapılır ve mevcut personel sayısı, yürütülen projeler, teknik altyapı ve büyüme planları analiz edilir."),
    "agm_sv3": (SV_AG, "Bu analiz sonucunda firmanın Ar-Ge Merkezi şartlarını sağlayıp sağlayamayacağı netleştirilir."),
    "agm_sv4": (SV_AG, "Başvuru dosyası Bakanlık sistemine yüklenir ve ön inceleme süreci takip edilir."),
    "agm_sv4b": (SV_AG, "Bu aşamada Supervise, firmaya yerinde denetime hazırlık yapar; personel görüşmeleri, Ar-Ge birimi düzenlemeleri ve raporlama formatları konusunda ön prova niteliğinde çalışmalar yürütür."),
    "agm_sv5": (SV_AG, "Denetim sonrası doğabilecek ek belge veya açıklama taleplerinde de doğrudan muhatap olarak süreci hızlandırır."),
    "agm_tp_s": (VER, "Ar-Ge Merkezi mi, yoksa Teknopark mı benim için daha avantajlı?"),
    "agm_tp_c": (VER, "Bu, faaliyetinizin niteliğine bağlıdır. Eğer ana işiniz yazılım geliştirmek ve satmak ise Teknopark'ın KDV ve Kurumlar Vergisi istisnaları genellikle daha caziptir. Eğer bir üretim firmasıysanız ve kendi bünyenizde sürekli ürün geliştirme yapıyorsanız, Ar-Ge Merkezi'nin tüm şirket harcamalarınıza entegre olabilen yapısı daha avantajlı olabilir."),
    "buyuk_s": (VER, "Vergi teşvikleri sadece büyük firmalar için midir?"),
    "buyuk_c": (VER, "Kesinlikle hayır. KOSGEB aracılığıyla sunulan teknoloji odaklı destekler, 15 kişilik Ar-Ge Merkezi veya 10 kişilik Tasarım Merkezi şartı ve özellikle KOBİ'lere yönelik Yatırım Teşvik Belgesi uygulamaları, küçük ve orta ölçekli işletmelerin de bu avantajlardan sonuna kadar faydalanmasını sağlar."),
    "tm_yapi": (AR, "Kendi bünyesinde en az 15 tam zamanlı Ar-Ge personeli (Tasarım Merkezi için 10) çalıştıran firmalar, Bakanlık onayıyla 'Ar-Ge/Tasarım Merkezi' statüsü kazanır."),
    "tm_ind": (AR, "%100 Ar-Ge/Tasarım İndirimi: Yaptıkları tüm harcamaları Kurumlar Vergisi matrahından düşerler."),
    "tm_sgk": (AR, "SGK İşveren Primi Desteği: Personelin SGK işveren priminin %50'si devlet tarafından karşılanır."),
    "tp_sv1": (SV_AG, "Teknopark başvurularında ise Supervise, öncelikle firmanın sunacağı projenin teknolojik yenilikçilik ve ticarileşebilirlik kriterlerini sağlayıp sağlamadığını değerlendirir."),
    "tp_sv2": (SV_AG, "Proje içeriği firmanın hedef pazarı ve rekabet avantajlarıyla birlikte yeniden kurgulanır; iş planı, proje çıktıları ve ekip yetkinlikleri vurgulu hale getirilir."),
    "tp_sv3": (SV_AG, "Başvuru dosyası Teknopark yönetimine sunulduktan sonra Supervise, akademik kurul veya yönetim görüşmelerinde firmaya sunum ve mülakat desteği verir."),
    "tp_sv4": (SV_AG, "Bu noktada Supervise, hem proje raporlarının hazırlanmasında hem de Teknopark yönetimiyle iletişimde aracılık yaparak şirketin operasyonel yükünü minimize eder."),
    "tp_kabul": (SV_AG, "Kabul sonrası, Teknopark’a giriş yapan firmaların raporlama ve proje ilerleme yükümlülükleri bulunur."),
    # Kök düzey tanım (sitenin app/layout.js meta açıklaması; llms.txt ve Organization önizlemesinde)
    "tanim": ("", "Supervise olarak R&D ve inovasyon şirketlerinin kurumsal gelişimini destekliyoruz. Hibe yönetimi, teşvik danışmanlığı, AB projeleri ve uluslararası iş geliştirme hizmetleri."),
}
SV_DOSYA = {"": "app/layout.js"}          # boş adres parçası = kök düzey meta; diğerleri data/libraryData.js

# Depo ölçümü (Supervise deposu, 22 Eyl 2026 tarihli son sürüm; salt okundu 27 Eyl 2026). --kaynak ile yeniden ölçülür.
DEPO_OLCUM = {"surum": "f102cf59b184f3528635ced59d7d70e55060063c", "surum_tarihi": "2026-09-22", "llms_txt": False, "jsonld_dosya": 0, "metasiz_sayfa": 9, "html_lang": "en", "robots_sitemap": "/sitemap.xml"}


def depo_olc(klon):
    klon = pathlib.Path(klon)
    kodlar = [p for d in ("app", "components", "lib") for p in (klon / d).rglob("*.js")]
    haritada = re.findall(r"'(/[a-z0-9-]+)'", (klon / "app" / "sitemap.js").read_text(encoding="utf-8"))
    sayfa = sorted(p for p in (klon / "app").glob("*/page.js") if "/" + p.parent.name in haritada)
    lang = re.search(r'<html lang="([^"]+)"', (klon / "app" / "layout.js").read_text(encoding="utf-8"))
    sm = re.search(r"^Sitemap:\s*(\S+)", (klon / "public" / "robots.txt").read_text(encoding="utf-8"), re.M)
    git = lambda *a: subprocess.run(["git", "-C", str(klon)] + list(a), capture_output=True, text=True).stdout.strip()
    return {"surum": git("rev-parse", "HEAD"), "surum_tarihi": git("log", "-1", "--format=%cs"),
            "llms_txt": (klon / "public" / "llms.txt").exists(),
            "jsonld_dosya": sum(1 for p in kodlar if re.search(r"ld\+json|schema\.org", p.read_text(encoding="utf-8", errors="replace"))),
            "metasiz_sayfa": sum(1 for p in sayfa if not re.search(r"export const metadata|generateMetadata", p.read_text(encoding="utf-8"))),
            "html_lang": lang.group(1) if lang else None, "robots_sitemap": sm.group(1) if sm else None}


def kaynak_dogrula(klon):
    klon = pathlib.Path(klon)
    lib = (klon / "data" / "libraryData.js").read_text(encoding="utf-8").replace("\\n", "\n")
    lay = (klon / "app" / "layout.js").read_text(encoding="utf-8")
    eksik = []
    for ad, (parca, cumle) in SV.items():
        metin = lay if parca == "" else lib
        if cumle not in metin:
            eksik.append(ad)
        elif parca and ('"slug": "%s"' % parca) not in lib:
            eksik.append(ad + " (adres parçası)")
    if eksik:
        dur("Supervise cümlesi klonda birebir yok: " + ", ".join(eksik))
    olc = depo_olc(klon)
    if olc != DEPO_OLCUM:
        dur("depo ölçümü değişti: kayıtlı %s · klon %s" % (DEPO_OLCUM, olc))
    return len(SV)


# ——— Ölçüm dosyaları (sayı kaynağı) ————————————————————————————————————————————————————————————————
def _satirlar(md):
    return [[h.strip() for h in l.strip().strip("|").split("|")] for l in md.splitlines() if l.startswith("|") and not re.match(r"\|\s*-", l)]


def olcumler(kayit=KAYIT):
    try:
        om = (kayit / "olcum.md").read_text(encoding="utf-8")
        km = (kayit / "kontrol.md").read_text(encoding="utf-8")
    except OSError as e:
        dur("ölçüm dosyası okunamadı (%s)" % e.__class__.__name__)
    zaman = re.search(r"olcum\.py · (\d{4}-\d\d-\d\d)T(\d\d:\d\d)", om)
    kz = re.search(r"kontrol\.py · ölçüm (\d{4}-\d\d-\d\d)T(\d\d:\d\d)", km)
    S = _satirlar(om)
    sorgular = [r[1] for r in S if re.fullmatch(r"\d", r[0]) and len(r) == 5 and "cevapta" in r[2]]
    motor, havuz = {}, {}
    for r in S:
        for ad, gorunen in (("claude", "Claude"), ("chatgpt", "ChatGPT"), ("perplexity", "Perplexity")):
            if r and r[0].startswith(ad + " ·") and re.fullmatch(r"\d+/\d+", r[1]):
                motor[gorunen] = r[1]
                havuz[gorunen] = r[3]
    kont = {r[0]: r[1] for r in _satirlar(km) if len(r) >= 5}
    kendi = {r[0]: r[1] for r in _satirlar(km) if len(r) == 3 and r[0] != "Hedef sorgu"}
    gerek = ["JSON-LD şemaları", "FAQ bloğu (FAQPage)", "<title> uzunluğu", "meta description", "canonical", "robots.txt",
             "og:image", "<html lang>", "Hedef sorgunun kendi sayfası"]
    eksik = [g for g in gerek if g not in kont]
    if not zaman or not kz or len(sorgular) != 6 or len(motor) != 3 or eksik or len(kendi) != 6:
        dur("ölçüm dosyası beklenen biçimde değil (sorgu %d · motor %d · eksik %s · kendi %d)" % (len(sorgular), len(motor), eksik, len(kendi)))
    return {"tarih": zaman.group(1), "saat": zaman.group(2), "ktarih": kz.group(1), "sorgular": sorgular, "motor": motor,
            "kontrol": kont, "kendi": kendi, "havuz": havuz}


def gun(tarih):
    y, a, g = tarih.split("-")
    return "%d %s %s" % (int(g), O._AY[int(a)], y)


# ——— Cevap sayfaları ————————————————————————————————————————————————————————————————————————————————————
# Her sayfa bir hedef sorguya (olcum.md'deki birebir metin) karşılık gelir. "bos" = sitede karşılığı yok → ████.
CEVAPLAR = [
    {"slug": "kosgeb-danismanligi", "desc": "KOSGEB desteği neye odaklanır, kimler başvurabilir? Supervise pilotu başlasaydı bu soruya verilecek cevabın prototipi; metin Supervise yazılarından birebir.", "konu": "KOSGEB danışmanlığı", "sorgu": "KOSGEB danışmanlığı hizmeti",
     "soru": "KOSGEB danışmanlığı: destek neye odaklanır, kimler başvurabilir?",
     "title": "Prototip · KOSGEB danışmanlığı cevap sayfası · Supervise",
     "kisa": ["kosgeb_odak", "kosgeb_hibe"], "bolum": [],
     "bos": "Supervise'ın KOSGEB başvurusunda üstlendiği işi anlatan kendi cümleniz sitede yok; pilotta sizden iki üç cümle istenir.",
     "sss": [("kosgeb_s1", "kosgeb_c1"), ("kosgeb_s3", "kosgeb_c3"), ("hata_s", "hata_c")]},
    {"slug": "ar-ge-merkezi-danismanligi", "desc": "Ar-Ge merkezinden kimlerin yararlanacağı ve Supervise'ın başvuruyu nasıl yürüttüğü: pilot başlasaydı üretilecek sayfanın prototipi; canlı sitede değil.", "konu": "Ar-Ge merkezi danışmanlığı", "sorgu": "Ar-Ge merkezi danışmanlığı",
     "soru": "Ar-Ge merkezi danışmanlığı: kimler yararlanır, Supervise süreci nasıl yürütür?",
     "title": "Prototip · Ar-Ge merkezi danışmanlığı cevabı · Supervise",
     "kisa": [],
     "bolum": [(SV["agm_kim_s"][1], ["agm_kim"]), ("Supervise süreci nasıl yürütür?", ["agm_sv1", "agm_sv2", "agm_sv3", "agm_sv4", "agm_sv4b", "agm_sv5"])],
     "bos": None, "sss": [("agm_tp_s", "agm_tp_c"), ("buyuk_s", "buyuk_c")]},
    {"slug": "tasarim-merkezi-danismanligi", "desc": "Tasarım merkezi statüsü nasıl kazanılır, vergi avantajları neler? Supervise pilotu başlasaydı üretilecek cevap sayfasının prototipi; canlı sitede değil.", "konu": "tasarım merkezi danışmanlığı", "sorgu": "tasarım merkezi danışmanlığı",
     "soru": "Tasarım merkezi danışmanlığı: statü nasıl kazanılır, avantajları neler?",
     "title": "Prototip · Tasarım merkezi danışmanlığı cevabı · Supervise",
     "kisa": ["tm_yapi"], "bolum": [("Statünün avantajları", ["tm_ind", "tm_sgk"])], "liste": True,
     "bos": "Tasarım merkezi başvurusunda Supervise'ın rolü sitede ayrıca anlatılmıyor; Ar-Ge merkezi süreciyle aynıysa pilotta onayınızla oradan alınır.",
     "sss": [("buyuk_s", "buyuk_c")]},
    {"slug": "teknopark-danismanligi", "desc": "Teknopark başvurusu nasıl hazırlanır, kabulden sonra ne olur? Supervise pilotu başlasaydı üretilecek cevap sayfasının prototipi; henüz canlı sitede değil.", "konu": "teknopark danışmanlığı", "sorgu": "teknopark danışmanlık hizmeti veren şirketler",
     "soru": "Teknopark danışmanlığı: başvuru nasıl hazırlanır, kabulden sonra ne olur?",
     "title": "Prototip · Teknopark danışmanlığı cevap sayfası · Supervise",
     "kisa": ["tp_sv1"], "bolum": [("Başvuru dosyası nasıl hazırlanır?", ["tp_sv2", "tp_sv3"]),
                                    ("Kabulden sonra ne olur?", ["tp_kabul", "tp_sv4"])],
     "bos": None, "sss": [("agm_tp_s", "agm_tp_c")]},
]
def sv(ad):
    parca, cumle = SV[ad]
    return cumle, (SITE + "/icerik-merkezi/" + parca) if parca else SITE


def alinti(ad):
    cumle, adres = sv(ad)
    return '<q class="sv">%s</q>' % esc(cumle), adres


def kaynak_notu(adlar):
    adresler = []
    for a in adlar:
        u = sv(a)[1]
        if u not in adresler:
            adresler.append(u)
    return '<p class="pp-kay">Kaynak: %s</p>' % " · ".join(
        '<a href="%s" rel="nofollow">%s</a>' % (attr(u), esc(u.replace("https://www.", ""))) for u in adresler)


def faq_ld(c):
    return {"@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [{"@type": "Question", "name": sv(s)[0],
                            "acceptedAnswer": {"@type": "Answer", "text": sv(a)[0]}} for s, a in c["sss"]]}


def ld_pre(obj):
    return '<pre class="pp-kod"><code>%s</code></pre>' % esc(json.dumps(obj, ensure_ascii=False, indent=2))


def lejant():
    """Sitenin ortak kaynak izi cümlesi (kur_ortak · ipucu.py); çipli her sayfada birebir (test/ipucu-kapisi.test.mjs)."""
    return '<p class="pp-alt">%s%s</p>' % (esc(O.LEJANT_TR + " " + O.IZ_NASIL_TR), k("SJ9l98kf"))


def bant():
    return ('<p class="pp-bant" role="note"><strong>%s.</strong> Bu sayfadaki hiçbir şey supervise.com.tr\'de yayında değil; '
            'siteniz ve kod deponuz değişmedi.%s</p>' % (esc(BAND), k("XJUqWH34")))


BAS_EK = ('<meta property="og:type" content="website"><meta property="og:site_name" content="Recla">'
          '<meta property="og:image" content="%s"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
          % O.KURUM["gorsel"] +
          '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
          '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">' +
          O.IKON_BAG + '<link rel="apple-touch-icon" href="/apple-touch-icon.png">')   # favicon bağları: ana logo (S11), tek kaynak kur_logo

EK_CSS = """
.bolum:first-of-type{padding-top:30px;border-top:1px solid var(--cizgi)}
.pp-bant{margin:0 0 22px;padding:12px 14px;border-radius:12px;background:var(--vurgu-acik);color:var(--vurgu-metin);font-size:15px;line-height:1.45}
.pp-bant strong{letter-spacing:.02em}
.pp-alt{margin-top:12px;color:var(--soluk)}
.pp-cerceve{margin-top:18px;border:1px dashed var(--cizgi);border-radius:14px;padding:16px;background:var(--kart)}
.pp-etiket{display:block;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);margin-bottom:8px}
.pp-cerceve h2{font-size:clamp(20px,4.6vw,24px)}
.pp-cerceve h3{font-size:17px;margin-top:18px}
.pp-cerceve p{margin-top:8px}
q.sv,q.an{quotes:none}
.pp-kay{margin-top:10px;font-size:13px;color:var(--soluk);overflow-wrap:anywhere}
.pp-bos{margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--cip);font-size:15px}
.pp-kod{margin:12px 0 0;padding:12px;border-radius:10px;background:var(--cip);font:12.5px/1.5 var(--mono);overflow-x:auto;white-space:pre}
.pp-tablo{margin-top:14px}
.pp-tablo td,.pp-tablo th{text-align:left;vertical-align:top;padding:8px 6px;border-top:1px solid var(--cizgi)}
.pp-tablo th{font-weight:600;color:var(--soluk);font-size:13px}
.pp-liste{margin:12px 0 0;padding-left:20px}
.pp-liste li{margin-top:8px}
.pp-kartlar{display:grid;gap:10px;margin-top:14px}
.pp-kart{display:block;padding:12px 14px;border-radius:12px;background:var(--kart);border:1px solid var(--cizgi);text-decoration:none}
.pp-kart b{display:block}
.pp-kart span{display:block;font-size:14px;color:var(--soluk);margin-top:2px}
.pp-geri{margin-top:30px;font-size:15px}
"""


def kim_kirp(doc):
    ids = set(re.findall(r'<code class="k">([^<]+)</code>', doc))
    tut = ids | {i.split(" ")[0] for i in ids}
    t = KIM
    for ad in ("RC_KIMLIK", "RC_SOZ"):
        m = re.search(r"(window\.%s = )(\{.*?\})(;\n)" % ad, t, re.S)
        if not m:
            dur("kimlikler3.js: %s bulunamadı" % ad)
        d = json.loads(m.group(2))
        t = t[:m.start(2)] + json.dumps({a: v for a, v in d.items() if a in tut}, ensure_ascii=False) + t[m.end(2):]
    return t


def sayfa(url, title, desc, govde, ld=None, ek_css=""):
    ld_html = ('<script type="application/ld+json">%s</script>' % json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")) if ld else ""
    doc = ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
           '<meta name="robots" content="%s"><meta property="og:url" content="%s">'
           '<meta property="og:title" content="%s"><meta property="og:description" content="%s">%s'
           '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%%}[hidden]{display:none!important}</style>\n'
           % (ROBOTS, url, attr(title), attr(desc), BAS_EK)
           + kafa(esc(title), attr(desc), EK_CSS + ek_css) + ld_html + "</head>\n<body><main class=\"sayfa\">" + ust(None) + govde
           + "</main>\n")
    doc += "<script>\n" + kim_kirp(doc) + "\n</script>\n</body></html>\n"
    return doc


def cevap_sayfasi(c, M):
    kisa = " ".join(alinti(a)[0] for a in c["kisa"])
    parca = ['<h2>%s</h2>' % esc(c["soru"])] + (['<p>%s</p>' % kisa] if kisa else [])
    kullanilan = list(c["kisa"])
    for bas, adlar in c["bolum"]:
        if c.get("liste"):
            parca.append('<h3>%s</h3><ul class="pp-liste">%s</ul>' % (esc(bas), "".join("<li>%s</li>" % alinti(a)[0] for a in adlar)))
        else:
            parca.append('<h3>%s</h3><p>%s</p>' % (esc(bas), " ".join(alinti(a)[0] for a in adlar)))
        kullanilan += adlar
    if c["bos"]:
        parca.append('<p class="pp-bos">████ %s</p>' % esc(c["bos"]))
    parca.append('<h3>Sık sorulanlar</h3>')
    for s, a in c["sss"]:
        parca.append('<p><b>%s</b></p><p>%s</p>' % (alinti(s)[0], alinti(a)[0]))
        kullanilan += [s, a]
    parca.append(kaynak_notu(kullanilan))
    desc = c["desc"]
    govde = (bant()
             + '<h1>%s</h1>' % esc("Cevap sayfası örneği: " + c["sorgu"])
             + '<p class="pp-alt">Yapay zekâ asistanına sorulan soru birebir: <q>%s</q>. %s tarihli ölçümde bu soruya %s '
               'sayfası yoktu.%s</p>' % (esc(c["sorgu"]), gun(M["ktarih"]),
                                         "sitenizde kendi" if M["kendi"].get(c["sorgu"]) == "**yok**" else "sitenizde bu adla bir",
                                         k("biCkn4qo", "tgbi10vb"))
             + '<section class="bolum"><div class="pp-cerceve" aria-label="Önizleme"><span class="pp-etiket">Önizleme · '
               'sitenizde böyle görünecekti</span>' + "".join(parca) + '</div>'
             + '<p class="pp-alt">Metnin tamamı sitenizdeki yazılardan birebir alındı; Recla yalnız düzeni ve başlıkları '
               'kurdu. ████ işaretli yer sizden gelir.</p></section>'
             + '<section class="bolum"><h2>Bu sayfanın yapılandırılmış verisi</h2><p class="pp-alt">Yapay zekâ ve arama '
               'motorlarının soru ile cevabı ayırarak okuduğu blok (FAQPage). Görünen soru cevapla birebir aynı.%s</p>%s</section>'
               % (k("nbjnnQSi"), ld_pre(faq_ld(c)))
             + '<section class="bolum">' + lejant() + '</section>'
             + '<p class="pp-geri"><a href="/supervise/pilot/prototip">Prototipin özetine dön</a></p>')
    return sayfa(URL + "/" + c["slug"], c["title"], desc, govde)


# ——— Özet sayfası ———————————————————————————————————————————————————————————————————————————————————
def llms_onerisi():
    sat = ["# Supervise", "", "> " + SV["tanim"][1], "", "## Cevaplar (pilotta eklenecek sayfalar)"]
    for c in CEVAPLAR:
        sat.append("- [%s](%s/%s): %s" % (c["soru"].split(":")[0], SITE, "████", c["soru"].split(": ", 1)[1]))
    sat += ["", "## Rehberler (sitenizde bugün var)"]
    for parca, ad in ((AR, "Ar-Ge fon desteği danışmanlığı"), (SAN, "Sanayi ve Teknoloji Bakanlığı destekleri"),
                      (VER, "Vergi teşvikleri danışmanlığı"), (SV_AG, "Ar-Ge merkezi ve teknopark başvuru süreci")):
        sat.append("- [%s](%s/icerik-merkezi/%s)" % (ad, SITE, parca))
    return "\n".join(sat)


def org_ld():
    return {"@context": "https://schema.org", "@type": "Organization", "@id": SITE + "/#kurum", "name": "Supervise",
            "url": SITE + "/", "description": SV["tanim"][1], "logo": "████", "sameAs": ["████"]}


def ozet_sayfasi(M):
    mt = M["motor"]
    kont = M["kontrol"]
    def oran(ad, i=0):
        """Ölçüm hücresindeki i'nci 'a/b' çifti (kontrol.md); yoksa DURUR."""
        m_ = re.findall(r"(\d+)/(\d+)", kont[ad])
        if len(m_) <= i:
            dur("kontrol.md '%s' hücresinde oran yok" % ad)
        return int(m_[i][0]), int(m_[i][1])
    def kac(a, b):
        return "%d sayfanın hiçbirinde yok." % b if a == 0 else "%d sayfadan %d sayfada var." % (b, a)
    if any(v != "0/%d" % len(M["sorgular"]) for v in mt.values()):
        dur("ölçümde anılma var; 'hiçbirinde' cümlesi yazılamaz")
    n_sayfa = oran("JSON-LD şemaları")[1]
    if "%d/%d sayfada 0 blok" % (n_sayfa, n_sayfa) not in kont["JSON-LD şemaları"]:
        dur("JSON-LD artık bazı sayfalarda var; tablo cümlesi yeniden yazılmalı")
    ks = oran("Hedef sorgunun kendi sayfası")
    fq = re.search(r"(\d+) sayfada soru biçimli başlık", kont["FAQ bloğu (FAQPage)"])
    if not fq or "tam URL: hayır" not in kont["robots.txt"]:
        dur("kontrol.md FAQ/robots hücresi beklenen biçimde değil")
    tt, dd = oran("<title> uzunluğu"), oran("meta description")
    satirlar = [
        ("Yapay zekâ cevabında Supervise (6 soru)",
         "Claude %s · ChatGPT %s · Perplexity %s (%s)" % (mt["Claude"], mt["ChatGPT"], mt["Perplexity"], gun(M["tarih"])),
         "Aynı 6 soru aynı motorlarda 14. gün yeniden ölçülür; sonuç sözü verilmez.", ("biCkn4qo",)),
        ("Yapay zekânın okuduğu kaynaklarda Supervise (arama havuzu)",
         " · ".join("%s %s" % (a, M["havuz"][a]) for a in ("ChatGPT", "Claude") if re.fullmatch(r"\d+/\d+", M["havuz"][a]))
         + "".join(". %s %s soruda sitenizi kaynaklarına aldı, cevapta anmadı" % (a, M["havuz"][a].split("/")[0])
                   for a in ("ChatGPT", "Claude") if re.fullmatch(r"[1-9]\d*/\d+", M["havuz"][a])) + ".",
         "Bulunan sayfanın cevaba girecek biçimde yazılması pilotun işi.", ("biCkn4qo",)),
        ("Hedef sorunun kendi sayfası", "%d sorudan yalnız %d soru için kendi sayfası var." % (ks[1], ks[0]),
         "%d sorunun her biri için yeni, ayrı bir cevap sayfası eklenir; %d tanesinin örneği aşağıda." % (
             len(M["sorgular"]), len(CEVAPLAR)), ("biCkn4qo", "tgbi10vb")),
        ("Yapılandırılmış veri (JSON-LD)", kac(0, n_sayfa),
         "Her sayfada kurum bloğu (Organization); soru-cevaplı sayfalarda FAQPage.", ("nbjnnQSi",)),
        ("Sık sorulan sorular bloğu", "FAQPage işareti hiçbir sayfada yok; %s sayfada soru biçimli başlık var." % fq.group(1),
         "Sitenizde zaten yazılı olan soru-cevaplar FAQPage olarak işaretlenir.", ("nbjnnQSi",)),
        ("Sayfa başlığı ve açıklaması", "Ölçüye uyan başlık (50-60 karakter): %d sayfadan %d. Ölçüye uyan açıklama (150-160): %d sayfadan %d." % (tt[1], tt[0], dd[1], dd[0]),
         "Her sayfaya kendi başlığı (50-60 karakter) ve açıklaması (150-160).", ("TBhS34km",)),
        ("Paylaşım görseli", kac(*oran("og:image")), "1200×630 görsel.", ("TBhS34km",)),
        ("llms.txt (yapay zekâya site özeti)", "Deponuzda yok.", "Önerilen dosya aşağıda; yalnız sitenizin kendi cümleleri.", ("tgbi10vb",)),
    ]
    tablo = "".join('<tr><td>%s</td><td>%s</td><td>%s%s</td></tr>' % (esc(a), esc(o), esc(s), k(*i)) for a, o, s, i in satirlar)
    gorunmez = [
        ("robots.txt", "Site haritası satırı tam adres değil: Sitemap: %s" % DEPO_OLCUM["robots_sitemap"],
         "Sitemap: %s/sitemap.xml" % SITE),
        ("Sayfa dili", "Kod dili <html lang=\"%s\">; içerik Türkçe." % DEPO_OLCUM["html_lang"], "<html lang=\"tr\">"),
        ("Kanonik adres", kac(*oran("canonical")), "Her sayfada tek tercih edilen adres."),
        ("Sayfa başına başlık", "Site haritasındaki %d alt sayfanın kendi başlığı yok; hepsi ana sayfanın başlığını kullanıyor." % DEPO_OLCUM["metasiz_sayfa"],
         "Her sayfa dosyasına kendi başlık ve açıklaması."),
    ]
    gm = "".join('<tr><td>%s</td><td>%s</td><td><code>%s</code></td></tr>' % (esc(a), esc(o), esc(s)) for a, o, s in gorunmez)
    kartlar = "".join('<a class="pp-kart" href="/supervise/pilot/prototip/%s"><b>%s</b><span>Soru: %s</span></a>'
                      % (c["slug"], esc(c["soru"]), esc(c["sorgu"])) for c in CEVAPLAR)
    kapsanmayan = [s for s in M["sorgular"] if s not in {c["sorgu"] for c in CEVAPLAR} and M["kendi"].get(s) == "**yok**"]
    bos = ("".join('<p class="pp-bos">████ <q>%s</q> sorusu için sitenizde kendi cümleniz yok; bu sayfa ancak sizden gelen '
                   'metinle yazılır.</p>' % esc(s) for s in kapsanmayan)
           + "".join('<p class="pp-alt"><q>%s</q> sorusunun örneği bu prototipte yok; sitenizde bu konuda kendi sayfanız '
                     'var.</p>' % esc(s) for s in M["sorgular"] if s not in {c["sorgu"] for c in CEVAPLAR} and M["kendi"].get(s) != "**yok**"))
    sira = [
        ("Ölçüm (yapıldı)", "%s: %d soru üç motorda soruldu, sitenizin %d sayfası tarandı." % (gun(M["tarih"]), len(M["sorgular"]), n_sayfa), ("biCkn4qo",)),
        ("Pilot (bu prototip)", "Onayınızla bu sayfalar deponuza ayrı bir öneri (pull request) olarak açılır; "
                                "birleştirme (Merge) düğmesine yalnız teknik kişiniz basar.", ("UXM1QkBn",)),
        ("Yeniden ölçüm", "14. gün aynı 6 soru, aynı motorlar; önce ve sonra yan yana.", ("biCkn4qo",)),
        ("Yaygınlaştırma", "Yalnız pilotun sonucu görüldükten sonra konuşulur.", ("UXM1QkBn",)),
    ]
    sl = "".join('<li><b>%s.</b> %s%s</li>' % (esc(a), esc(b), k(*i)) for a, b, i in sira)
    title = "Prototip · Supervise pilotu başlasaydı üretilecekler · Recla"
    desc = ("Supervise pilotu başlasaydı ilk teslim: %d cevap sayfası örneği, llms.txt ve JSON-LD önizlemesi, önce ve sonra "
            "tablosu. Hepsi prototip; canlı sitede değil." % len(CEVAPLAR))
    govde = (bant()
             + '<h1>Pilot başlasaydı ilk teslim: yapay zekâya cevap veren sayfalar</h1>'
             + '<p class="pp-alt">%s ölçümünde hizmetlerinizi soran 6 sorunun hiçbirinde yapay zekâ cevabı Supervise\'ı '
               'anmadı. Pilotun ilk teslimi bu soruları sitenizin kendi cümleleriyle cevaplayan sayfalar ve arka plandaki '
               'düzeltmelerdir. Aşağıdakiler sizin için kuracağımız şeyin prototipi; kurulmuş değil.%s</p>' % (gun(M["tarih"]), k("biCkn4qo", "XJUqWH34"))
             + '<section class="bolum"><h2>Önce (bugün) ve sonra (pilot)</h2><p class="pp-alt">Aynı ölçütler yan yana: bugün ölçülen ve pilotun değiştireceği.%s</p><div class="tablo-kutu">' % k("fibPdlDw") + '<table class="pp-tablo">'
               '<thead><tr><th>Ne</th><th>Bugün (ölçüm)</th><th>Pilotta</th></tr></thead><tbody>' + tablo + '</tbody></table></div>'
             + '<p class="pp-alt">Bugün sütunu %s tarihli canlı site taramasından ve kod deponuzun %s tarihli son sürümünden.</p></section>'
               % (gun(M["ktarih"]), gun(DEPO_OLCUM["surum_tarihi"]))
             + '<section class="bolum"><h2>Cevap sayfası örnekleri</h2><p class="pp-alt">Her biri ölçülen bir soruya karşılık '
               'gelir; metin sitenizdeki yazılardan birebir.%s</p><div class="pp-kartlar">%s</div>%s</section>'
               % (k("biCkn4qo", "tgbi10vb"), kartlar, bos)
             + '<section class="bolum"><h2>Görünmeyen değişiklikler</h2><p class="pp-alt">Ziyaretçi fark etmez; yapay zekâ ve '
               'arama motorları okur. Tasarımınıza dokunmaz.</p><div class="tablo-kutu"><table class="pp-tablo"><thead><tr>'
               '<th>Yer</th><th>Bugün</th><th>Pilotta</th></tr></thead><tbody>' + gm + '</tbody></table></div></section>'
             + '<section class="bolum"><h2>Önerilen llms.txt</h2><p class="pp-alt">Yapay zekâ asistanlarına sitenin kısa '
               'özeti. Tanım cümlesi sitenizin kendi açıklaması; ████ yeni sayfaların adresi, pilotta birlikte belirlenir.%s</p>'
               '<pre class="pp-kod"><code>%s</code></pre></section>' % (k("tgbi10vb"), esc(llms_onerisi()))
             + '<section class="bolum"><h2>Kurum bloğu önizlemesi (Organization)</h2><p class="pp-alt">Her sayfanın başına '
               'eklenecek blok. Logo ve sosyal hesap adresleri sizden gelir (████).%s</p>%s</section>'
               % (k("nbjnnQSi"), ld_pre(org_ld()))
             + '<section class="bolum"><h2>Sıra</h2><ol class="pp-liste">' + sl + '</ol></section>'
             + '<section class="bolum"><h2>Bu prototipi kim hazırladı</h2><p class="pp-alt">Recla\'nın robotları: sitenizi ve '
               'kod deponuzu yalnız okudular, soruları ölçtüler, bu sayfaları ürettiler.</p>' + lejant() + '</section>'
             + '<p class="pp-geri"><a href="/supervise">Supervise durum sayfasına dön</a></p>')
    return sayfa(URL, title, desc, govde)


# ——— Pilot dizini · /supervise/pilot (Pazartesi sayfaları robotu · 27 Eyl 2026) ————————————————————————————————————
# Sözü verilen adres: kullanıcı müşteriye 25 Eyl 13:59 "her adımda prototip çıkartıp www.recla.app/supervise/pilot linkine
# koyacak" (müşteri kaydı, "Söz verilen sayfa" satırı). Sayfa pilotun DİZİNİDİR: üç adım, on kalem, her adımın prototip
# bağlantısı ve durumu. Kalemler pilot anlaşması taslağının §2 tablosundan (sürüm 7, 27 Eyl 2026; müşteri paketi, depo dışı);
# yalnız kalem 8'in "ücretsiz paneline" sözü fiyat kapısı yüzünden "web yöneticisi paneline" diye yazıldı. Durum sözü /supervise
# (kur_musteri: "Pilot onayınızı bekliyor") ve /robots ("Yapay zekâya kaynak olmak · inşa ediliyor: robot üçüncüsünü henüz
# yapamıyor") ile aynı yönde: hiçbir adım başlamadı, adla anılma garanti değil. Kişi adı, e-posta, telefon, fiyat 0 (aynı kapılar).
PILOT_CIKTI = pathlib.Path("supervise") / "pilot" / "index.html"
PILOT_URL = "https://recla.app/supervise/pilot"
ANLASMA = "27 Eylül 2026 tarihli pilot anlaşması taslağı (sürüm 7)"
ADIMLAR = [
    {"no": 1, "ad": "Site düzeni", "kalem": [
        (1, "Tek adres: www'lu adres www'suz adrese yönlenir (ayarı teknik kişiniz Recla ile yapar; Recla barındırma paneline girmez); her sayfa kendi asıl adresini söyler; site haritası ve tarama dosyası düzelir."),
        (2, "On kurumsal sayfaya kendi başlığı ve kısa açıklaması."),
        (3, "Ana sayfada \"en önemli başlık\" işareti sekizden bire iner; yazı silinmez."),
        (4, "Paylaşım görseli eklenir; sayfaların dil işareti Türkçe olur.")]},
    {"no": 2, "ad": "Cevap sayfaları", "kalem": [
        (5, "Altı sorunun her biri için sitenizde yeni, ayrı bir cevap sayfası; var olan yazılar olduğu gibi kalır."),
        (6, "Her cevap sayfasında sık sorulan sorular bölümü."),
        (7, "Arama motorlarının ve yapay zekânın okuduğu tanıtım bilgisi, var olan sayfalara ve altı cevap sayfasına."),
        (8, "Google Search Console'dan sayfa listesi ve yeni sayfalar gönderilir; site, onayınızla eklenen doğrulama dosyasıyla Bing'in web yöneticisi paneline kaydedilir.")]},
    {"no": 3, "ad": "Ölçüm", "kalem": [
        (9, "14. gün aynı altı soru 22 Eylül yöntemiyle bir kez yeniden sorulur; öncesi ve sonrası tablosu; cevaplar size olduğu gibi gönderilir."),
        (10, "Sekiz maddelik özet ve 15 dakikalık karar görüşmesi.")]},
]
# v7 birebir cümleler (§4 satır 37 · §5 satır 45). Fiyat kapısı yalnız bu iki TAM cümleyi muaf tutar (<q class="an">), başka ücret sözü durur.
V7_UCRET = "Pilot ücretsizdir; fatura yok, onayınızla hiçbir ödeme doğmaz. Ölçüm ve yapay zekâ maliyeti Recla'dadır."
V7_SART = ("Şart: 14. gün ölçümünde ChatGPT'de ve Claude'da, ayrı ayrı, altı sorunun en az üçünde Supervise'ın adı cevabın metninde "
           "geçer. Yalnız kaynak listesinde görünmesi sayılmaz. Perplexity ölçülür, şarta girmez.")
KAPSAM_DISI = ("reklam ve reklam bütçesi", "yeniden tasarım", "var olan sekiz yazının yeniden yazılması",
               "rehber siteler ve parayla kayıt", "Google Haritalar profili", "alan adı ve e-posta ayarları", "sonuç garantisi")
PILOT_EK_CSS = """
.pl-durum{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:12px;font-size:15px}
.pl-adim{margin-top:18px;padding:16px;border-radius:14px;background:var(--kart);border:1px solid var(--cizgi)}
.pl-adim h3{font-size:18px;margin:0}
.pl-adim .pl-durum{margin-top:6px}
.pl-proto{margin-top:12px;font-size:15px}
"""


def pilot_rozet(metin):
    return '<span class="rozetli" role="note" aria-label="durum">%s</span>' % esc(metin)


def pilot_sayfasi(M):
    kalem_n = sum(len(a["kalem"]) for a in ADIMLAR)
    if [n for a in ADIMLAR for n, _ in a["kalem"]] != list(range(1, kalem_n + 1)):
        dur("pilot kalemleri 1'den sırayla numaralı değil")
    kapsanmayan = [s for s in M["sorgular"] if s not in {c["sorgu"] for c in CEVAPLAR} and M["kendi"].get(s) == "**yok**"]
    kartlar = "".join('<a class="pp-kart" href="/supervise/pilot/prototip/%s"><b>%s</b><span>Soru: %s</span></a>'
                      % (c["slug"], esc(c["soru"]), esc(c["sorgu"])) for c in CEVAPLAR)
    proto = {
        1: ('<p class="pl-proto">Prototip: <a href="/supervise/pilot/prototip">prototip özeti (önce ve sonra tablosu)</a>. Sayfadaki "Önce '
            '(bugün) ve sonra (pilot)" ile "Görünmeyen değişiklikler" tabloları bu adımın kalemlerini sitenizin bugünkü '
            'ölçümüyle yan yana gösterir.%s</p>' % k("fibPdlDw", "XJUqWH34")),
        2: ('<p class="pl-proto">Prototip: %d sorudan %d tanesi için cevap sayfası örneği; metin sitenizdeki yazılardan birebir.%s</p>'
            '<div class="pp-kartlar">%s</div>' % (len(M["sorgular"]), len(CEVAPLAR), k("biCkn4qo", "tgbi10vb"), kartlar)
            + "".join('<p class="pp-alt"><q>%s</q> sorusu için prototip yok; sitenizde bu konuda kendi sayfanız zaten '
                      'var.</p>' % esc(s) for s in M["sorgular"] if M["kendi"].get(s) != "**yok**")
            + "".join('<p class="pp-bos">Eksik: <q>%s</q> sorusu için sitenizde kendi cümleniz yok; bu sayfanın prototipi ancak '
                      'sizden gelen metinle yazılır.</p>' % esc(s) for s in kapsanmayan)),
        3: ('<p class="pl-proto">Bu adımın prototipi yok: ölçüm pilotun 14. günü yapılır. Karşılaştırılacak "önce" hâli bugünkü ölçümdür: '
            '<a href="/supervise/musteri-ozet">Bugün ölçülen</a> (%s).%s</p>'
            '<p class="pp-alt">Yapay zekâ cevabında adınızın geçmesi garanti değildir: Recla\'nın <a href="/robots">robot sayfasında</a> '
            'bu iş, "yapay zekâya kaynak olmak", hâlâ inşa ediliyor diye durur. Söz verilen, işi kurmak ve 14. gün ölçmektir.%s</p>'
            % (gun(M["tarih"]), k("biCkn4qo"), k("XJUqWH34"))),
    }
    adimlar = "".join(
        '<section class="pl-adim" aria-labelledby="adim-%d"><h3 id="adim-%d">%d. adım · %s</h3>'
        '<p class="pl-durum">%s %s</p><ol class="pp-liste" start="%d">%s</ol>%s</section>'
        % (a["no"], a["no"], a["no"], esc(a["ad"]), pilot_rozet("başlamadı"),
           pilot_rozet("prototip hazır") if a["no"] in (1, 2) else pilot_rozet("prototip yok"),
           a["kalem"][0][0], "".join("<li>%s</li>" % esc(t) for _, t in a["kalem"]), proto[a["no"]])
        for a in ADIMLAR)
    title = "Supervise pilotu · üç adım, durum ve prototipler · Recla"
    desc = ("Supervise pilotunun dizini: üç adım, %d iş kalemi, her adımın durumu ve prototip bağlantısı. Pilot yazılı onayla "
            "başlar; bugün adımların hiçbiri başlamadı." % kalem_n)
    govde = ('<h1>Supervise pilotu: üç adım ve her adımın prototipi</h1>'
             + '<p class="pl-durum">%s %s %s</p>' % (pilot_rozet("teşhis bitti · " + gun(M["tarih"])),
                                                     pilot_rozet("pilot yazılı onayınızı bekliyor"), k("UXM1QkBn"))
             + '<p class="pp-alt">Bu sayfa pilotun dizini. Pilot yazılı onayınızla başlar; bugün hiçbir adım başlamadı ve '
               'sitenize hiçbir şey eklenmedi. Her adımın sitenize eklenmeden önceki hâli prototip olarak bu sayfadan açılır; '
               'sitenize ekleme ayrı bir öneri (pull request) olarak açılır, birleştirme (Merge) düğmesine yalnız '
               'teknik kişiniz basar.%s</p>' % k("XJUqWH34", "UXM1QkBn")
             + '<section class="bolum"><h2>Adımlar</h2><p class="pp-alt">%d iş kalemi %s tablosundan; görüşmede değişen olursa '
               'bu sayfa yeniden basılır.</p>%s</section>' % (kalem_n, esc(ANLASMA), adimlar)
             + '<section class="bolum"><h2>Maliyet ve devam şartı</h2><p class="pp-alt">Anlaşma taslağından birebir:</p>'
               '<p><q class="an">%s</q></p><p><q class="an">%s</q>%s</p></section>' % (esc(V7_UCRET), esc(V7_SART), k("XJUqWH34"))
             + '<section class="bolum"><h2>Onay ve kapsam dışı</h2><p class="pp-alt">Onay: 28 Eylül görüşmesinden sonra gelen özet '
               'e-postasına "Onaylıyorum" cevabı; pilot bu cevapla başlar. Her adım için ayrıca bir onay e-postası gelir '
               '(önce ve sonra hâliyle).%s</p><p class="pp-alt">Pilotta olmayanlar: %s. Tabloda sayılmayan iş '
               'pilotta yoktur.</p></section>' % (k("UXM1QkBn"), esc(" · ".join(KAPSAM_DISI)))
             + '<section class="bolum">' + lejant() + '</section>'
             + '<p class="pp-geri"><a href="/supervise">Supervise durum sayfasına dön</a></p>')
    return sayfa(PILOT_URL, title, desc, govde, ek_css=PILOT_EK_CSS)


# ——— Kapılar ———————————————————————————————————————————————————————————————————————————————————————
_KATLA = str.maketrans("ÇĞIİÖŞÜÂÎÛçğıöşüâîû", "cgiiosuaiucgiosuaiu")


def katla(s):
    return s.translate(_KATLA).lower()


def gorunen(doc):
    # Ana logo (S11, kur_ortak.ISARET): aria-hidden grafik; maskedeki "KPnYjr42" oyuk çizimdir, görünen metin değil (kur_musteri emsali)
    t = re.sub(r'<svg class="rl[ "].*?</svg>', " ", doc, flags=re.S)
    t = re.sub(r"<(script|style)\b.*?</\1>", " ", t, flags=re.S)
    t = re.sub(r'<code class="k">.*?</code>', " ", t, flags=re.S)
    return html.unescape(re.sub(r"<[^>]+>", " ", t))


def recla_metni(doc):
    """Supervise alıntıları (<q class="sv">) ve kod önizlemeleri (<pre>) çıkınca kalan görünen metin."""
    an = "|".join(re.escape('<q class="an">%s</q>' % esc(c)) for c in (V7_UCRET, V7_SART))
    return gorunen(re.sub(r'<q class="sv">.*?</q>|<pre\b.*?</pre>|' + an, " ", doc, flags=re.S))


def _ozet(s):
    return hashlib.sha256(katla(s).encode("utf-8")).hexdigest()[:16]


def kisi_ozetleri(yol=MUSTERI_KAYDI):
    """Müşteri kaydındaki kişi adları, özet (sha256) olarak. Adlar depoya yazılmaz; kayıt yoksa kapı DURUR (sessiz geçiş yok)."""
    try:
        t = yol.read_text(encoding="utf-8")
    except OSError:
        dur("müşteri kaydı okunamadı; kişi adı kapısı ölçülemez")
    adlar = set(re.findall(r"\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}) (?:Hoca|Hanım|Bey)\b", t))
    adlar |= set(re.findall(r'"([a-zçğıöşü]{3,})": kullanıcı', t))
    adlar |= {m.split("@")[0] for m in re.findall(r"[\w.]+@supervise\.com\.tr", t) if m.split("@")[0] not in {"recla"}}
    if not adlar:
        dur("müşteri kaydında kişi adı bulunamadı; kapı ölçülemez")
    return {_ozet(a) for a in adlar}


YASAK_YOL = re.compile(r"Bilinc|Robotlar/|/Users/|kayit/|\.claude|kasa\.sh|RECLA_|sk-ant|ghp_|Masters/")
FIYAT = re.compile(r"₺|\bTL\b|\bUSD\b|\$\s?\d|fiyat|ücret|indirim", re.I)
CANLI_IDDIA = re.compile(r"(canlı sitenizde|sitenizde yayında|canlıda|yayına (?:aldık|alındı)|yayında)(.{0,40})", re.S)


def kapilar(ad, doc, ozetler, bant_sart=True):
    h = []
    # "İlk ekran" bayt penceresiyle ölçülür; görünmeyen logo grafiği (~7 KB yol verisi) ve betik pencereyi yemesin diye önce çıkar.
    bas = re.sub(r'<svg class="rl[ "].*?</svg>|<script\b.*?</script>', " ", doc.split("<main", 1)[-1], flags=re.S)
    if bant_sart and BAND not in gorunen(bas[:1500]):
        h.append("prototip bandı ilk ekranda yok")
    rb = re.findall(r'<meta name="robots" content="([^"]+)"', doc)
    if rb != [ROBOTS]:
        h.append("noindex yok (robots meta: %s)" % rb)
    g = gorunen(doc)
    for m in CANLI_IDDIA.finditer(g):
        if "değil" not in m.group(2) and "yok" not in m.group(2):
            h.append("canlı iddiası: %r" % (m.group(1) + m.group(2)[:20]))
    tum = g + " " + " ".join(re.findall(r'content="([^"]+)"', doc)) + " " + " ".join(re.findall(r"<pre\b.*?</pre>", doc, re.S))
    for sozcuk in re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]{3,}", tum):
        if _ozet(sozcuk) in ozetler:
            h.append("kişi adı sayfada")
            break
    if re.search(r"[\w.+-]+@[\w-]+\.[\w.]+", tum):
        h.append("e-posta sayfada")
    if re.search(r"(?:\+90|\b0)\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}", tum):
        h.append("telefon sayfada")
    rm = recla_metni(doc)
    if FIYAT.search(rm):
        h.append("fiyat sözü: %r" % FIYAT.search(rm).group(0))
    if YASAK_YOL.search(doc.split("<script>\nwindow.RC_KIMLIK", 1)[0]):
        h.append("iç yol/sır: %r" % YASAK_YOL.search(doc).group(0))
    if "—" in rm:
        h.append("em dash (Recla metni)")
    if len(re.findall(r"<h1[\s>]", doc)) != 1:
        h.append("h1 sayısı %d" % len(re.findall(r"<h1[\s>]", doc)))
    t = html.unescape(re.search(r"<title>(.*?)</title>", doc).group(1))
    d = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', doc).group(1))
    if not 50 <= len(t) <= 60:
        h.append("title %d karakter (50-60)" % len(t))
    if not 150 <= len(d) <= 160:
        h.append("açıklama %d karakter (150-160)" % len(d))
    for blok in re.findall(r'<pre class="pp-kod"><code>(.*?)</code></pre>', doc, re.S):
        v = html.unescape(blok)
        if v.lstrip().startswith("{"):
            o = json.loads(v)
            if o.get("@type") == "FAQPage":
                for q in o["mainEntity"]:
                    if any(html.escape(x, quote=False) not in doc.split('<pre class="pp-kod">', 1)[0]
                           for x in (q["name"], q["acceptedAnswer"]["text"])):
                        h.append("FAQ önizlemesindeki soru görünen metinde yok")
    if h:
        dur("%s: %s" % (ad, " · ".join(h)))
    css_kapisi(doc, ad)
    cip_kapisi(doc, ad)
    return doc


def uret(hedef=None, kayit=KAYIT, musteri=MUSTERI_KAYDI, sessiz=False):
    hedef = pathlib.Path(hedef or HEDEF)
    M = olcumler(kayit)
    for c in CEVAPLAR:
        if c["sorgu"] not in M["sorgular"]:
            dur("hedef sorgu ölçüm dosyasında yok: %s" % c["sorgu"])
        if not (50 <= len(c["title"]) <= 60):
            dur("%s: title %d karakter" % (c["slug"], len(c["title"])))
    ozetler = kisi_ozetleri(musteri)
    dosyalar = {"index.html": ozet_sayfasi(M)}
    dosyalar.update({c["slug"] + ".html": cevap_sayfasi(c, M) for c in CEVAPLAR})
    temiz = {}
    for ad, doc in dosyalar.items():
        doc, _ = sayfa_ayikla(doc, ad)
        temiz[ad] = kapilar(ad, doc, ozetler)
    pilot = kapilar("pilot", sayfa_ayikla(pilot_sayfasi(M), "pilot")[0], ozetler, bant_sart=False)
    if BAND in gorunen(pilot):
        dur("pilot: dizin sayfası prototip bandı taşıyor (dizin prototip değil)")
    klasor = hedef / CIKTI
    klasor.mkdir(parents=True, exist_ok=True)
    for ad, doc in temiz.items():
        (klasor / ad).write_text(doc, encoding="utf-8")
    (hedef / PILOT_CIKTI).write_text(pilot, encoding="utf-8")
    if not sessiz:
        print("kur_prototip: %d sayfa → %s (%s) + %s" % (len(temiz), CIKTI, ", ".join(sorted(temiz)), PILOT_CIKTI))
    return temiz


def sina():
    """Kırmızı: her kapı bozuk örnekte DURUR ve o durumda yazılan dosya 0. Yeşil: temiz basım geçer."""
    M = olcumler()
    ozetler = kisi_ozetleri()
    temel = sayfa_ayikla(ozet_sayfasi(M), "index")[0]
    kapilar("yeşil", temel, ozetler)
    ornek_ad = sorted(re.findall(r"\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}) (?:Hoca|Hanım|Bey)\b", MUSTERI_KAYDI.read_text(encoding="utf-8")))[0]
    kirmizi = [
        ("kişi adı", lambda d: d.replace("<h1>", "<h1>%s Hoca için " % ornek_ad, 1), "kişi adı"),
        ("e-posta", lambda d: d.replace("</h1>", " bilgi@ornek.com.tr</h1>", 1), "e-posta"),
        ("telefon", lambda d: d.replace("</h1>", " 0212 555 12 34</h1>", 1), "telefon"),
        ("canlı iddiası", lambda d: d.replace("</h1>", " · canlı sitenizde yayında</h1>", 1), "canlı iddiası"),
        ("canlıda", lambda d: d.replace("</h1>", " · artık canlıda</h1>", 1), "canlı iddiası"),
        ("noindex yok", lambda d: d.replace('content="noindex,follow"', 'content="index,follow"'), "noindex yok"),
        ("robots meta silindi", lambda d: re.sub(r'<meta name="robots"[^>]*>', "", d), "noindex yok"),
        ("bant yok", lambda d: d.replace(BAND, "Pilot özeti"), "prototip bandı"),
        ("fiyat", lambda d: d.replace("</h1>", " · aylık 5.000 TL</h1>", 1), "fiyat sözü"),
        ("iç yol", lambda d: d.replace("</h1>", " Robotlar/kurulum</h1>", 1), "iç yol"),
        ("em dash", lambda d: d.replace("</h1>", " — ek</h1>", 1), "em dash"),
        ("iki h1", lambda d: d.replace("</h1>", "</h1><h1>x</h1>", 1), "h1 sayısı"),
    ]
    sonuc = []
    for ad, boz, beklenen in kirmizi:
        try:
            kapilar(ad, boz(temel), ozetler)
            sonuc.append("KALDI (durmadı): " + ad)
        except Durdu as e:
            sonuc.append(("geçti" if beklenen in str(e) else "KALDI (yanlış sebep %s)" % e) + ": " + ad)
    # Pilot dizini (/supervise/pilot): aynı kapılar, bant şartı yok
    pilot = sayfa_ayikla(pilot_sayfasi(M), "pilot")[0]
    kapilar("pilot yeşil", pilot, ozetler, bant_sart=False)
    for ad, boz, beklenen in [
        ("pilot kişi adı", lambda d: d.replace("<h1>", "<h1>%s Hoca için " % ornek_ad, 1), "kişi adı"),
        ("pilot e-posta", lambda d: d.replace("</h1>", " bilgi@ornek.com.tr</h1>", 1), "e-posta"),
        ("pilot noindex yok", lambda d: d.replace('content="noindex,follow"', 'content="index,follow"'), "noindex yok"),
        ("pilot fiyat", lambda d: d.replace("</h1>", " · pilot ücretsiz</h1>", 1), "fiyat sözü"),
        ("pilot em dash", lambda d: d.replace("</h1>", " — ek</h1>", 1), "em dash"),
        ("pilot canlı iddiası", lambda d: d.replace("</h1>", " · artık canlıda</h1>", 1), "canlı iddiası"),
    ]:
        try:
            kapilar(ad, boz(pilot), ozetler, bant_sart=False)
            sonuc.append("KALDI (durmadı): " + ad)
        except Durdu as e:
            sonuc.append(("geçti" if beklenen in str(e) else "KALDI (yanlış sebep %s)" % e) + ": " + ad)
    # Uçtan uca: kişi adı sızan basımda diske yazılan dosya 0
    with tempfile.TemporaryDirectory() as t:
        eski = CEVAPLAR[0]["soru"]
        CEVAPLAR[0]["soru"] = "%s Hoca soruyor: %s" % (ornek_ad, eski)
        try:
            uret(t, sessiz=True)
            sonuc.append("KALDI: sızan basım yazıldı")
        except Durdu:
            n = sum(1 for _ in pathlib.Path(t).rglob("*.html"))
            sonuc.append(("geçti" if n == 0 else "KALDI (%d dosya yazıldı)" % n) + ": uçtan uca kişi adı → yazılan dosya 0")
        finally:
            CEVAPLAR[0]["soru"] = eski
        # Ölçüm dosyası yoksa DURUR
        try:
            uret(t, kayit=pathlib.Path(t) / "yok", sessiz=True)
            sonuc.append("KALDI: ölçüm dosyasız basım")
        except Durdu:
            sonuc.append("geçti: ölçüm dosyası yoksa durur")
        uret(t, sessiz=True)
        n = sorted(p.name for p in (pathlib.Path(t) / CIKTI).iterdir())
        sonuc.append(("geçti" if len(n) == len(CEVAPLAR) + 1 else "KALDI") + ": yeşil basım %d dosya" % len(n))
        sonuc.append(("geçti" if (pathlib.Path(t) / PILOT_CIKTI).is_file() else "KALDI") + ": yeşil basım pilot dizinini yazar")
    klon = pathlib.Path(os.environ.get("SUPERVISE_KLON", "/private/tmp/claude-502/supervise-okuma/supervise"))
    if (klon / "data" / "libraryData.js").exists():
        eski = SV["kosgeb_odak"]
        SV["kosgeb_odak"] = (eski[0], eski[1].replace("odaklanır", "odaklanıyor"))      # tek sözcük yumuşatıldı
        try:
            kaynak_dogrula(klon)
            sonuc.append("KALDI: bozuk Supervise cümlesi klon kapısından geçti")
        except Durdu as e:
            sonuc.append(("geçti" if "kosgeb_odak" in str(e) else "KALDI (yanlış sebep)") + ": bozuk Supervise cümlesi → klon kapısı durur")
        finally:
            SV["kosgeb_odak"] = eski
        sonuc.append("geçti: temiz klon kapısı %d cümle" % kaynak_dogrula(klon))
    else:
        sonuc.append("atlandı: klon yok, birebir kapısı sınanmadı")
    for s in sonuc:
        print(s)
    kaldi = [s for s in sonuc if s.startswith("KALDI")]
    print("kur_prototip --sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return 1 if kaldi else 0


if __name__ == "__main__":
    a = sys.argv[1:]
    try:
        if "--sina" in a:
            sys.exit(sina())
        if "--kaynak" in a:
            n = kaynak_dogrula(a[a.index("--kaynak") + 1])
            print("kur_prototip: %d Supervise cümlesi klonda birebir; depo ölçümü aynı" % n)
        uret()
    except Durdu as e:
        print(e, file=sys.stderr)
        sys.exit(2)
