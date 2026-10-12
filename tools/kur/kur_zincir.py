# -*- coding: utf-8 -*-
"""Zincir vakası · /vaka/zincir (Site Robotu · şef 99c107ce işçisi · 29 Eyl 2026).

Karar: kullanıcı 29 Eyl 19:11 (birebir) "ucretsiz yok artik ilk ucretsiz proje haklarimizi / pcssoft.org / uzayzihin.com /
cryptohighway.app / recla.app / zincir yapilanmasi ve interneti fetih etme projesi olarak bu zincir interneti fetih ederken ucretsiz
ilk iş kontejyanını doldurmuş oldu artık killer case bu zincir olacak. / Log everything - every action auditable."
Fiş: Bilinc/orkestra/fisler/uretilen/20260929-1913-zincir-vakas-cretsiz-ilk-i-kal.md · SONUC plan-anlik/20260929-ZINCIR-VAKA-SONUC.md

Ders: vnigEOnG (GET PAID NOW) 00-ALTYAZI-en.vtt:33 "I do the first project for free, and once you're the killer case study, you'll
start to charge." · sahte vaka yasağı ve vekil XJUqWH34 02-ALTYAZI-ASR-SES.txt:79-80 "Proxies are acceptable." / "Lying is never
allowed." · önce/sonra ölçülebilir olmalı 01KYKP0G1GB762WSW12NW9SX24 vtt:376 "I want to see the before and after." (bu kimlik sitenin
kaynak izi sözlüğünde yok; çip olarak basılmaz, yalnız burada anılır).

Veri: bu dosyadaki SITELER. Her dolu hücrenin kanıtı ölçüm kökünde (RECLA_OLCUM_KOK, varsayılan ~/Documents/$) ya da depoda ("depo:")
duran bir dosyadır; hücrenin değerindeki her sayı kanıt dizgesinde geçmek ZORUNDA, dizge dosyada birebir yoksa sayfa BASILMAZ.
Ölçülmemiş hücre ████ ve nedeniyle basılır (fiş İŞ 3: "ölçülmemiş hücre ████ + neden; iddia yok, yalnız ölçüm"). Dosya adları ve kayıt
dizinleri sayfaya basılmaz (kur_vaka kuralı); kaynak izi ve kayıt bağlantısı basılır. Kanıt yolları bilerek kaynakta: denetçi açar.
Kanıt çözücünün "alan"/"kategori" biçimi prototip/vaka-oncesi-sonrasi (c8f3a53) kur_vaka_oncesi.kanit_oku ile aynı.

Kullanım: python3 tools/kur/kur_zincir.py            (vaka/zincir/index.html + sitemap satırı; sonra kur_vaka.py --dizin)
          python3 tools/kur/kur_zincir.py --sina     (kırmızı örnekler durdurur, yeşil basar; geçici dizinde)
"""
import json, os, pathlib, re, sys, tempfile
import ka22_yol as K22   # KA22: eski ad → canlı dosya
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_vaka as V
from kur_ortak import k, giris, LEJANT_TR, IZ_NASIL_TR, KURUM, _OLCUM_KOK, DEPO

SITE = V.SITE
URL = SITE + "/vaka/zincir"
CIKTI = pathlib.Path("vaka") / "zincir" / "index.html"
MASKE = "█" * 4
PA = "Bilinc/orkestra/plan-anlik/"
OT = PA + "20260928-ZINCIR-SEO-GEO/2-olcum-tablosu.md"          # 4 alan tablosu, 28 Eyl 22:34, salt GET
LH = PA + "20260928-ZINCIR-SEO-GEO/5-hiz-lighthouse.md"         # hız, mobil, 3 koşu ortancası, 28 Eyl 22:35-39
PX = PA + "20260928-ZINCIR-SEO-GEO/6-geo-perplexity.md"         # yapay zekâ cevabı, girişsiz, tek koşu, 28 Eyl 22:40-47
SB = PA + "20260929-SOSYAL-BAG-SONUC.md"                        # sosyal bağlar, 29 Eyl 01:3x
ZB = PA + "20260928-ZINCIR-BA-LAR-PROTOTIPI-PCSSOF-SONUC.md"     # siteler arası bağlar, 28 Eyl
GB = PA + "20260927-GEO-BASLANGIC-SONUC.md"                     # recla.app yapay zekâ cevabı tabanı, 27 Eyl
CH0 = PA + "20260928-CH-SEO/0-canli-once.txt"                   # cryptohighway.app canlı önce, 28 Eyl 23:13
CH4 = PA + "20260928-CH-SEO/4-yerel-once-sonra.txt"             # cryptohighway.app dal, yerel derleme, 28 Eyl 23:25
PC0 = "Robotlar/site/kayit/20260923-0504-pcssoft-kurum/canli-once.txt"
PC1 = PA + "20260928-VAKA-ONCESI-SONRASI/pcssoft-sonra-olc.txt"
PL0 = "Robotlar/site/kayit/20260923-0533-pcssoft-2tur/lighthouse-canli-once-tr.json"
PL1 = PA + "20260928-VAKA-ONCESI-SONRASI/lh-pcssoft-sonra-tr-2.json"
RC0 = "Robotlar/kurulum/kayit/20260922-2349-geo-recla/kontrol-kosu.txt"
RC1 = PA + "20260928-VAKA-ONCESI-SONRASI/recla-kontrol-sonra/kosu.txt"

CANLI, DAL, YOK = "yayında", "taslakta, kurucunun yayın onayını bekliyor", "sonrası yok"

def D(deger, tarih, dosya, *dizge):
    """Dolu hücre: dizgelerin hepsi dosyada birebir durmalı."""
    return {"deger": deger, "tarih": tarih, "iz": {"dosya": dosya, "dizge": list(dizge)}}
def A(deger, tarih, dosya, alan, say=False):
    """Dolu hücre, JSON satırlı kanıt (Türkçe sayfa satırının alanı; say: listenin boyu)."""
    return {"deger": deger, "tarih": tarih, "iz": {"dosya": dosya, "alan": alan, "say": say}}
def L(deger, tarih, dosya, kategori):
    return {"deger": deger, "tarih": tarih, "iz": {"dosya": dosya, "kategori": kategori}}
def B(neden):
    """Ölçülmemiş hücre: ████ + neden."""
    return {"bos": neden}

SITELER = [
 {"kimlik": "pcssoft", "site": "pcssoft.org", "url": "https://pcssoft.org",
  "kim": "PCS Yazılım'ın kurumsal sitesi. Recla, PCS Yazılım'ın ürünü.",
  "yapilan": "Kurum adı, adres ve künye kaşeyle aynı yazıldı; makine okur kurum kimliğine MERSİS ve Recla bağlantısı eklendi; "
             "hiçbir yere gitmeyen bağlantılar onarıldı (23 Eylül, yayında). Sosyal hesap bağları ve arama dosyaları taslak hâlinde hazır.",
  "iz": ("XJUqWH34", "scUvUjUp"),
  "satirlar": [
   ("Sayfada yanlış teknopark adı", A("38", "23 Eyl", PC0, "yanlis_kurum", True), A("0", "28 Eyl", PC1, "yanlis_kurum", True), CANLI),
   ("Sayfada doğru teknopark adı (Zaim Teknopark)", A("0", "23 Eyl", PC0, "zaim_teknopark"), A("46", "28 Eyl", PC1, "zaim_teknopark"), CANLI),
   ("Makine okur kimlikte MERSİS numarası", A("hayır", "23 Eyl", PC0, "jsonld_mersis"), A("evet", "28 Eyl", PC1, "jsonld_mersis"), CANLI),
   ("recla.app'e bağlantı", A("0", "23 Eyl", PC0, "recla_link"), A("1", "28 Eyl", PC1, "recla_link"), CANLI),
   ("Hiçbir yere gitmeyen sayfa içi bağlantı", A("3", "23 Eyl", PC0, "olu_capa", True), A("0", "28 Eyl", PC1, "olu_capa", True), CANLI),
   ("Hız: mobil performans puanı", L("91", "23 Eyl", PL0, "performance"), L("91", "28 Eyl", PL1, "performance"), CANLI),
   ("Görünür sosyal hesap bağlantısı", D("0", "29 Eyl", SB, "| pcssoft.org |", "0 → **2**"), D("2", "29 Eyl", SB, "0 → **2**"), DAL),
   ("Yapay zekâ cevabı, marka sorusu (Perplexity, tek koşu)",
    D("başka bir firma anlatıldı", "28 Eyl", PX, "**YANLIŞ VARLIK**"), B("yeniden sorulmadı"), YOK),
   ("Yapay zekâ cevabı, kategori soruları", D("anılmadı (iki soru)", "28 Eyl", PX,
     "| 5 | kategori | pcssoft | Zaim Teknopark'ta özel yazılım geliştiren firmalar hangileri | HAYIR",
     "| 8 | kategori | pcssoft | İstanbul'da teknopark onaylı özel yazılım geliştirme firması öner | HAYIR"),
    B("yeniden sorulmadı"), YOK),
  ],
  "notlar": ["Hız puanı koşudan koşuya oynar: sonraki ölçümün üç koşusu 87, 91 ve 94; aynı akşam başka bir üç koşu 93 verdi. "
             "Değişim sayılmaz.",
             "Yapay zekâ cevabında pcssoft.org sorulduğunda ABD'deki aynı kısaltmalı bir yazılım firması anlatıldı: ad karışması."]},
 {"kimlik": "uzayzihin", "site": "uzayzihin.com", "url": "https://uzayzihin.com",
  "kim": "Recla'nın kurucusunun kişisel sitesi. Site hazır bir site yapım aracında duruyor; kodu Recla'nın elinde değil.",
  "yapilan": "Bu siteye dokunulmadı: değişikliği site yapım aracında kurucu kendisi yapar. Sosyal hesap parçası hazır, siteye konmadı.",
  "iz": ("XJUqWH34",),
  "satirlar": [
   ("Yapay zekâ cevabı, marka sorusu (Perplexity, tek koşu)", D("anılmadı; motor siteye erişemediğini yazdı", "28 Eyl", PX,
     "| 3 | marka | uzayzihin |", "siteye erişim başarısız"), B("siteye dokunulmadı, yeniden sorulmadı"), YOK),
   ("Makine okur kimliği olan sayfa", D("0", "28 Eyl", OT, "| jsonld_sayfa | 2 | 0 | 0 | 42 |"), B("siteye dokunulmadı"), YOK),
   ("Görünür sosyal hesap bağlantısı", D("0", "29 Eyl", SB, "0 → parça hazır: 3"), B("parça hazır, siteye konmadı"), YOK),
   ("Hız: mobil performans puanı", D("96", "28 Eyl", LH, "| uzayzihin_com_ | 96 (81–98) |"), B("yeniden ölçülmedi"), YOK),
   ("Zincirin öbür sitelerine bağlantı", D("0", "28 Eyl", OT, "| zincir `<a>` → | recla | 0 | 0 | 0 |"), B("siteye dokunulmadı"), YOK),
  ],
  "notlar": ["Hız puanının üç koşusu 81 ile 98 arasında oynadı; tabloda ortanca."]},
 {"kimlik": "cryptohighway", "site": "cryptohighway.app", "url": "https://cryptohighway.app",
  "kim": "PCS Yazılım'ın odak eğitimi oyunu (benzetim, gerçek para yok).",
  "yapilan": "Makine okur kimlik, yapay zekâ okurları için site özeti, tek adres yönlendirmesi, sosyal hesap bağları ve zincirin öbür "
             "sitelerine bağlantı taslak hâlinde hazır. Site sunucusuna elle yükleniyor; taslak yüklenmedi.",
  "iz": ("XJUqWH34", "scUvUjUp"),
  "satirlar": [
   ("Yapay zekâ cevabı, marka sorusu (Perplexity, tek koşu)", D("anılmadı; motor siteyi açamadığını yazdı", "28 Eyl", PX,
     "| 4 | marka | cryptohighway |", "siteyi açma denemesi başarısız"), B("yeniden sorulmadı"), YOK),
   ("Makine okur kimliği ana sayfada", D("0", "28 Eyl", CH0, "== JSON-LD sayısı /\n0"), D("1", "28 Eyl", CH4, "JSON-LD blok / = 1"), DAL),
   ("Yapay zekâ okurları için site özeti", D("açılmıyor (401)", "28 Eyl", CH0, "== https://cryptohighway.app/llms.txt\n401"),
    D("açılıyor (200)", "28 Eyl", CH4, "/llms.txt → 200"), DAL),
   ("www'lu adres", D("kopya sayfa (200)", "28 Eyl", CH0, "== https://www.cryptohighway.app/\n200"),
    D("tek adrese yönleniyor (301)", "28 Eyl", CH4, "www GET / (X-Forwarded-Host) → 301"), DAL),
   ("Görünür sosyal hesap bağlantısı", D("0", "29 Eyl", SB, "| cryptohighway.app |", "0 → **4**"), D("4", "29 Eyl", SB, "0 → **4**"), DAL),
   ("Hız: mobil performans puanı", D("100", "28 Eyl", LH, "| cryptohighway_app_ | 100 (100–100) |"), B("yeniden ölçülmedi"), YOK),
   ("Zincirin öbür sitelerine bağlantı", D("0", "28 Eyl", OT, "| zincir `<a>` → | recla | 0 | 0 | 0 |"),
    D("pcssoft.org ve recla.app", "28 Eyl", ZB, '"Pcs Yazılım" → pcssoft.org · "Recla" → recla.app'), DAL),
  ],
  "notlar": ["Taslağın sonrası, sitenin bilgisayarda kurulan kopyasında ölçüldü; yayındaki site 28 Eylül 23:26'da hâlâ öncesiyle aynıydı."]},
 {"kimlik": "recla", "site": "recla.app", "url": "https://recla.app",
  "kim": "Bu site. Recla, müşterisine satacağı işi önce kendi sitesinde yapıyor.",
  "yapilan": "Yapay zekâ okurları için site özeti, soru-cevap sayfaları ve site haritası kuruldu (22-28 Eylül, yayında). Hakkımızda "
             "sayfası şirketin sitesine bağlandı (29 Eylül, yayında). Sosyal hesap bağı taslak hâlinde hazır.",
  "iz": ("XJUqWH34", "biCkn4qo", "scUvUjUp"),
  "satirlar": [
   ("Yapay zekâ okurları için site özeti", D("yok (404)", "22 Eyl", RC0, "llms.txt: HTTP 404"),
    D("var (200)", "28 Eyl", RC1, "llms.txt: HTTP 200"), CANLI),
   ("Site haritasındaki adres", D("8", "22 Eyl", RC0, "sitemap.xml: 8 URL"), D("42", "28 Eyl", RC1, "sitemap.xml: 42 URL"), CANLI),
   ("Soru-cevap işaretli sayfa", D("2", "22 Eyl", RC0, "FAQ bloğu (FAQPage): 2 sayfada"),
    D("25", "28 Eyl", RC1, "FAQ bloğu (FAQPage): 25 sayfada"), CANLI),
   ("Telefonun farklı yazımı (kötüleşti)", D("1", "22 Eyl", RC0, "1 farklı küme"), D("3", "28 Eyl", RC1, "3 farklı küme"), CANLI),
   ("pcssoft.org'a görünür bağlantı", D("yok", "28 Eyl", OT, "| zincir `<a>` → | recla | 0 | 0 | 0 |"),
    D("var, Hakkımızda sayfasında", "29 Eyl", "depo:hakkimizda.html", '<a href="https://pcssoft.org">pcssoft.org</a>'), CANLI),
   ("Görünür sosyal hesap bağlantısı", D("2", "29 Eyl", SB, "| recla.app |", "2 → **3**"), D("3", "29 Eyl", SB, "2 → **3**"), DAL),
   ("Yapay zekâ cevabı, markasız sorular (Perplexity · Google özeti · Google modu)", D("18 soruda 1 · 19 soruda 0 · 19 soruda 0", "27 Eyl", GB,
     "**1/18**", "| Google AI Bakışı | 20/20 (AIO bloğu 18'inde) | 1/20 (q08) | **0/19** |", "| Google AI Modu | 20/20 | 1/20 (q08) | **0/19** |"),
    B("yeniden sorulmadı"), YOK),
   ("Yapay zekâ cevabı, marka sorusu (Perplexity, tek koşu)", D("doğru tanındı", "28 Eyl", PX, "**EVET, doğru**"), B("yeniden sorulmadı"), YOK),
   ("Hız: mobil performans puanı", D("100", "28 Eyl", LH, "| recla_app_ | 100 (100–100) |"), B("yeniden ölçülmedi"), YOK),
  ],
  "notlar": ["Telefon artık neredeyse her sayfada, ama üç farklı yazımla: tek yazıma inmesi açık iş.",
             "Yapay zekâ cevaplarındaki ölçümün yöntemi ve 24-25 Eylül tabanı Recla'nın yapay zekâ görünürlüğü vakasında. 24 Eylül'de marka sorusunda motorlar Recla'yı başka adlarla karıştırmıştı; 28 Eylül'deki tek koşuda Perplexity doğru tanıdı. Tek koşu olduğu için değişim sayılmaz."]},
]

KAYIT = [
 ("uzayzihin/pcssoft-web#1", "23 Eylül", "pcssoft.org kurum düzeltmesi ve recla.app bağlantısı", CANLI),
 ("uzayzihin/Recla#74", "27 Eylül", "recla.app kurum kimliği, başlık ve açıklama boyları, yapay zekâ okurları için site özeti", CANLI),
 ("uzayzihin/Recla#75", "27 Eylül", "recla.app soru-cevap sayfaları ve Recla'nın kendi GEO vakası", CANLI),
 ("uzayzihin/Recla#117", "29 Eylül", "recla.app Hakkımızda sayfasından pcssoft.org'a bağlantı", CANLI),
 ("taslaklar (üç sitede)", "28-29 Eylül", "siteler arası bağlar, arama dosyaları, sosyal hesap bağları", DAL),
]


class Durdu(V.VakaDurdu):
    """Kanıt, dürüstlük ya da sayfa kapısı düştü. Hiçbir dosya yazılmadı."""
def dur(m):
    raise Durdu("kur_zincir: " + m + ". BASILMADI")


# --- KANIT ------------------------------------------------------------------------------------------------------------
def _dosya(yol, kok, depo):
    return K22.yeni_yol(depo, yol[5:]) if yol.startswith("depo:") else (pathlib.Path(kok) / yol)   # KA22: depodaki kanıt = canlı sayfa

def hucre_dogrula(ad, taraf, h, kok, depo):
    if "bos" in h:
        if not isinstance(h["bos"], str) or len(h["bos"].strip()) < 6:
            dur("%s · %s: ölçülmemiş hücrenin nedeni yok" % (ad, taraf))
        return
    d, iz = h.get("deger"), h.get("iz") or {}
    if not isinstance(d, str) or not d.strip() or MASKE in d or re.search(r"ölçül|tahmin|yaklaşık", d, re.I):
        dur("dürüstlük: %s · %s: değer boş ya da ölçülmemiş (%r)" % (ad, taraf, d))
    if not re.match(r"^\d{1,2} Eyl$", h.get("tarih") or ""):
        dur("%s · %s: tarih yok" % (ad, taraf))
    f = _dosya(iz.get("dosya", ""), kok, depo)
    if not f.is_file():
        dur("kanıt dosyası yok: %s" % iz.get("dosya"))
    t = f.read_text(encoding="utf-8")
    if "dizge" in iz:
        if not iz["dizge"]:
            dur("%s · %s: kanıt dizgesi yok" % (ad, taraf))
        for z in iz["dizge"]:
            if z not in t:
                dur("kanıtta birebir dizge yok: %r (%s)" % (z, iz["dosya"]))
        hepsi = " ".join(iz["dizge"])
        for sayi in re.findall(r"\d+", d):
            if sayi not in hepsi:
                dur("kanıt: %s · %s: değerdeki %s kanıt dizgesinde yok" % (ad, taraf, sayi))
        return
    if "kategori" in iz:
        g = str(round(json.loads(t)["categories"][iz["kategori"]]["score"] * 100))
    else:
        g = None
        for l_ in t.splitlines():
            if l_.startswith("{"):
                x = json.loads(l_)
                if x.get("dil") == "tr":
                    v = x[iz["alan"]]
                    g = str(len(v)) if iz.get("say") else ("evet" if v is True else "hayır" if v is False else str(v))
                    break
        if g is None:
            dur("kanıtta Türkçe sayfa satırı yok: %s" % iz["dosya"])
    if g != d:
        dur("kanıt: %s · %s: sayfada %r, kanıtta %r" % (ad, taraf, d, g))

def veri_dogrula(siteler=None, kok=None, depo=None):
    siteler, kok, depo = siteler or SITELER, kok or _OLCUM_KOK, depo or DEPO
    if [s["site"] for s in siteler] != ["pcssoft.org", "uzayzihin.com", "cryptohighway.app", "recla.app"]:
        dur("zincirin dört sitesi sırasıyla yok")
    for s in siteler:
        if not s["satirlar"]:
            dur("%s: satır yok" % s["site"])
        for ad, once, sonra, canli in s["satirlar"]:
            if "bos" in once:
                dur("%s · %s: önce ölçümü yok (satır sayfaya girmez)" % (s["site"], ad))
            hucre_dogrula(s["site"] + " · " + ad, "önce", once, kok, depo)
            hucre_dogrula(s["site"] + " · " + ad, "sonra", sonra, kok, depo)
            if canli not in (CANLI, DAL, YOK):
                dur("%s · %s: yayın durumu bilinmiyor" % (s["site"], ad))
            if ("bos" in sonra) != (canli == YOK):
                dur("%s · %s: sonrası boşken yayın durumu '%s' olamaz" % (s["site"], ad, canli))
    return siteler


# --- HTML -------------------------------------------------------------------------------------------------------------
esc, attr = V.esc, V.attr

def hucre(h):
    if "bos" in h:
        return '<span class="bos">%s</span> <small>%s</small>' % (MASKE, esc(h["bos"]))
    return "%s <small>%s</small>" % (esc(h["deger"]), esc(h["tarih"]))

def say(s):
    n = len(s["satirlar"])
    iki = sum(1 for _, _, so, _ in s["satirlar"] if "bos" not in so)
    yay = sum(1 for _, _, _, c in s["satirlar"] if c == CANLI)
    return n, iki, yay

def site_html(s):
    tid = "t-" + s["kimlik"]
    th = "".join('<th scope="col">%s</th>' % h for h in ("Ölçüt", "Önce", "Sonra", "Sonrası nerede"))
    tr = "".join('<tr><td class="uzun" data-etiket="Ölçüt"><span>%s</span></td><td data-etiket="Önce"><span>%s</span></td>'
                 '<td data-etiket="Sonra"><span>%s</span></td><td data-etiket="Sonrası nerede"><span>%s</span></td></tr>'
                 % (esc(ad), hucre(o), hucre(so), esc(c)) for ad, o, so, c in s["satirlar"])
    n, iki, yay = say(s)
    ozet = "%d ölçüt · %d ölçütte sonrası ölçüldü · %d ölçütün sonrası yayında" % (n, iki, yay)
    return ('<section class="bolum" id="%s"><h2>%s</h2><p class="vo-tarih">Site: <a href="%s" rel="noopener">%s</a> · %s</p>'
            '<p>%s</p><p>%s</p><h3 id="%s">Önce ve sonra</h3>'
            '<table class="vaka-tablo" aria-labelledby="%s"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>%s'
            '<p class="not">%s %s</p></section>'
            % (s["kimlik"], esc(s["site"]), attr(s["url"]), esc(s["site"]), esc(ozet), esc(s["kim"]), esc(s["yapilan"]), tid, tid,
               th, tr, "".join('<p class="not">%s</p>' % esc(x) for x in s["notlar"]), esc(V.KANIT_NOTU.split(" <")[0]),
               k(*s["iz"])))

TITLE = "Recla'nın vakası: kendi zinciri, dört site · Recla"
DESC = ("Recla ilk vakasını kendi dört sitesinde yaptı: pcssoft.org, uzayzihin.com, cryptohighway.app ve recla.app. Ölçülen "
        "öncesi ve sonrası; ölçülmeyen hücre boş.")

ZINCIR_CSS = """
.vo-tarih{font-size:14.5px;color:var(--soluk)}
.vaka-tablo small{color:var(--soluk);font-size:12.5px}
.vk-ozet{display:grid;gap:12px;margin-top:16px}
@media (min-width:720px){.vk-ozet{grid-template-columns:1fr 1fr}}
.vk-ozet a{display:block;padding:16px;border-radius:18px;background:var(--kart);box-shadow:var(--golge);text-decoration:none;color:inherit}
.vk-ozet b{display:block;font-size:17px;line-height:1.35}
.vk-ozet span{display:block;margin-top:6px;font-size:15px;line-height:1.55;color:var(--soluk)}
"""

TERIMLER = ("Terimler: makine okur kimlik, arama motorlarının ve yapay zekânın okuduğu, sayfaya gömülü kurum bilgisidir. Marka sorusu "
            "firmanın adını içerir; kategori sorusu adı geçmeyen \"hangi firma\" sorusudur. Tek koşu: soru bir kez soruldu. 200 sayfa "
            "açılıyor, 301 tek adrese yönleniyor, 401 ve 404 açılmıyor demek. Taslak: hazırlanmış ama yayına alınmamış değişiklik.")
KOTU = {"Telefonun farklı yazımı (kötüleşti)"}

def yonlu_ozet(siteler):
    """Yayındaki satırların yönü veriden: önce = sonra → aynı; KOTU'daki ölçüt → kötüleşti; öbürü iyileşti. Yapay zekâ cevabı satırları ayrı."""
    yay = [(ad, o, so) for s in siteler for ad, o, so, c in s["satirlar"] if c == CANLI]
    ayni = sum(1 for ad, o, so in yay if o["deger"] == so["deger"])
    kotu = sum(1 for ad, o, so in yay if ad in KOTU)
    if any(ad in KOTU and o["deger"] == so["deger"] for ad, o, so in yay):
        dur("kötüleşti denen satırda önce = sonra")
    iyi = len(yay) - ayni - kotu
    taslak = sum(1 for s in siteler for _, _, _, c in s["satirlar"] if c == DAL)
    yz = [(ad, so) for s in siteler for ad, _, so, _ in s["satirlar"] if ad.startswith("Yapay zekâ cevabı")]
    yz_bos = sum(1 for _, so in yz if "bos" in so)
    n = sum(len(s["satirlar"]) for s in siteler)
    return ("%d ölçüt. Sonrası yayında olan ölçüt: %d (iyileşen %d · aynı kalan %d · kötüleşen %d). Sonrası taslakta ölçülen, yayında "
            "olmayan ölçüt: %d. Yapay zekâ cevabı ölçütü: %d; sonrası ölçülmeyen: %d."
            % (n, len(yay), iyi, ayni, kotu, taslak, len(yz), yz_bos))

def sayfa_html(siteler):
    title, desc = TITLE, DESC
    n_top = sum(say(s)[0] for s in siteler); iki = sum(say(s)[1] for s in siteler); yay = sum(say(s)[2] for s in siteler)
    ozet = "".join('<a href="#%s"><b>%s</b><span>%s</span></a>'
                   % (s["kimlik"], esc(s["site"]), esc("%d ölçüt · sonrası ölçülen %d · sonrası yayında %d" % say(s)))
                   for s in siteler)
    kayit = "".join("<li><b>%s</b> · %s · %s · %s</li>" % (esc(a), esc(t), esc(n), esc(c)) for a, t, n, c in KAYIT)
    govde = ('<nav class="iz" aria-label="Sayfa yolu"><ol><li><a href="/">recla.app</a></li><li><a href="/vaka">vaka</a></li>'
             '<li aria-current="page">kendi zinciri</li></ol></nav><section class="hero">'
             + "<h1%s>Recla'nın vakası: kendi zinciri</h1>" % giris(1)
             + '<p class="vaka-rozet"%s><time datetime="2026-09-29">Son ölçüm: 29 Eylül 2026</time> '
               '<span class="rozetli" role="note">kendi işi, müşteri sonucu değil</span></p>' % giris(2)
             + '<p class="alt"%s>Recla ilk vakasını kendi zincirinde yaptı: PCS Yazılım\'ın ve kurucusunun dört sitesi. '
               'Recla, müşterisine satacağı işi önce kendi sitelerinde yapıyor; bu yüzden ilk vaka bir müşteri değil. Bu sayfa her sitede neyin ölçüldüğünü, öncesini ve sonrasını ve sonrasının yayında olup olmadığını gösterir. %s</p>'
               % (giris(3), k("vnigEOnG"))
             + '<p class="alt">Ölçülmeyen hücre ████ ile boş durur ve nedeni yanında yazar; kötüleşen satır da yazılır. '
               'Müşteri sonucu henüz yok. %s</p>' % k("XJUqWH34")
             + '<p class="vaka-lejant">%s %s</p>' % (esc(LEJANT_TR + " " + IZ_NASIL_TR), k("SJ9l98kf"))
             + '<p class="vaka-lejant">%s</p>' % esc(TERIMLER)
             + "</section>"
             + '<section class="bolum"><h2>Dört site, tek bakışta</h2><p>%s %s</p><div class="vk-ozet">%s</div>'
               '</section>' % (esc(yonlu_ozet(siteler)), k("XJUqWH34"), ozet)
             + "".join(site_html(s) for s in siteler)
             + '<section class="bolum"><h2>Her adımın kaydı</h2><p>İşi yapan robotların koşuları açık kayıtta: '
               '<a href="/robots/hareket">hareket defteri</a> · <a href="/robots/site/log">site robotunun kaydı</a> · '
               '<a href="/robots/kurulum/log">kurulum robotunun kaydı</a>. %s</p>'
               '<p>Değişikliklerin kayıt numaraları (kod depoları kamuya kapalı; numaralar denetim içindir):</p>'
               '<ul class="liste">%s</ul>'
               '<p>Yapay zekâ cevaplarındaki ölçümün yöntemi <a href="/vaka/recla-geo">Recla\'nın yapay zekâ görünürlüğü vakasında</a>. %s</p>'
               '<p class="vk-cta"><a class="pill" href="/#teshis-formu">%s</a></p></section>'
               % (k("SJ9l98kf"), kayit, k("biCkn4qo", "tgbi10vb"), esc(V.TESHIS_CTA)))
    sayfa_d = {"@type": "WebPage", "@id": URL + "#sayfa", "url": URL, "name": title, "description": desc, "inLanguage": "tr",
               "isPartOf": {"@id": SITE + "/#site"}, "publisher": {"@id": SITE + "/#kurum"}, "breadcrumb": {"@id": URL + "#iz"},
               "primaryImageOfPage": KURUM["gorsel"],
               "about": [{"@type": "WebSite", "url": s["url"], "name": s["site"]} for s in siteler]}
    iz_d = {"@type": "BreadcrumbList", "@id": URL + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "recla.app", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "vaka", "item": SITE + "/vaka"},
        {"@type": "ListItem", "position": 3, "name": "kendi zinciri", "item": URL}]}
    # _bas: /vaka ve /geo ile aynı çerçeve (ortak başlık, künye, kaynak izi betiği, ölü CSS ayıklama). Tip korunur, yeni renk yok.
    eski = V.DIZIN_CSS
    V.DIZIN_CSS = eski + ZINCIR_CSS
    try:
        doc = V._bas(URL, title, desc, sayfa_d, iz_d, govde)
    finally:
        V.DIZIN_CSS = eski
    return doc

def kapilar(doc):
    if re.search(r"#[0-9A-Fa-f]{3,8}\b|\brgba?\(|url\(|@font-face", ZINCIR_CSS):
        dur("ZINCIR_CSS yeni renk ya da görsel taşıyor")
    g = V._gorunen(doc)
    if re.search(r"ücretsiz|\bfree\b|bedava", g, re.I):
        dur("sayfada ücretsiz sözü var")
    if V.KAYIT_DIZIN.search(g) or V.DOSYA_METIN.search(g):
        dur("sayfada kayıt dizini ya da dosya adı var")
    if len(re.findall(r"<h1\b", doc)) != 1:
        dur("tek h1 değil")
    if "—" in g:
        dur("em dash var")
    for s in ("pcssoft.org", "uzayzihin.com", "cryptohighway.app", "recla.app"):
        if s not in g:
            dur("%s sayfada yok" % s)

def uret(hedef=None, sessiz=False, siteler=None, kok=None):
    hedef = pathlib.Path(hedef or os.environ.get("RECLA_HEDEF", DEPO))
    siteler = veri_dogrula(siteler, kok)
    doc = sayfa_html(siteler)
    kapilar(doc)
    (hedef / CIKTI).parent.mkdir(parents=True, exist_ok=True)
    (hedef / CIKTI).write_text(doc, encoding="utf-8")
    sm = hedef / "sitemap.xml"
    if sm.is_file():
        import kur_cevap as C, kur_cerceve as KC
        s = sm.read_text(encoding="utf-8")
        s2 = C.sitemap_yaz(s, [(URL, KC.sayfa_tarihi(CIKTI.as_posix(), doc).isoformat(), "weekly", "0.7")])
        if s2 != s:
            sm.write_text(s2, encoding="utf-8")
    # llms.txt satırı sayfanın üreticisinden (elle değil): "## Kanıt" altında Recla'nın kendi GEO vakasının ardına; varsa tazelenir.
    lt = hedef / "llms.txt"
    if lt.is_file():
        t = lt.read_text(encoding="utf-8")
        satir = "- [%s](%s): %s" % (TITLE.replace(" · Recla", ""), URL, DESC)
        eski = re.search(r"^- \[[^\]]*\]\(%s\):[^\n]*$" % re.escape(URL), t, re.M)
        if eski:
            t2 = t.replace(eski.group(0), satir)
        else:
            capa = re.search(r"^- \[[^\]]*\]\(https://recla\.app/vaka/recla-geo\):[^\n]*$", t, re.M)
            if not capa:
                dur("llms.txt'de Recla'nın GEO vakası satırı yok (bağlama noktası)")
            t2 = t.replace(capa.group(0), capa.group(0) + "\n" + satir, 1)
        if t2 != t:
            lt.write_text(t2, encoding="utf-8")
    if not sessiz:
        n = sum(len(s["satirlar"]) for s in siteler)
        print("kur_zincir: %s · %d site · %d satır" % (CIKTI, len(siteler), n))
    return doc

def sina():
    import copy
    sonuc = []
    def dene(ad, boz, beklenen):
        s = copy.deepcopy(SITELER); boz(s)
        with tempfile.TemporaryDirectory() as t:
            try:
                uret(t, sessiz=True, siteler=s)
                sonuc.append((ad, beklenen is None, "bastı"))
            except Durdu as e:
                sonuc.append((ad, beklenen is not None and beklenen in str(e), str(e)[:110]))
    dene("yeşil: veri olduğu gibi", lambda s: None, None)
    dene("uydurma sayı (kanıtta yok)", lambda s: s[0]["satirlar"].__setitem__(0, (s[0]["satirlar"][0][0], A("37", "23 Eyl", PC0, "yanlis_kurum", True)) + s[0]["satirlar"][0][2:]), "kanıtta")
    dene("dizge kanıtta yok", lambda s: s[3]["satirlar"].__setitem__(1, (s[3]["satirlar"][1][0], D("9", "22 Eyl", RC0, "sitemap.xml: 9 URL")) + s[3]["satirlar"][1][2:]), "birebir dizge yok")
    dene("değerdeki sayı dizgede yok", lambda s: s[3]["satirlar"].__setitem__(1, (s[3]["satirlar"][1][0], D("80", "22 Eyl", RC0, "sitemap.xml: 8 URL")) + s[3]["satirlar"][1][2:]), "dizgesinde yok")
    dene("neden yazılmamış boş hücre", lambda s: s[1]["satirlar"].__setitem__(0, s[1]["satirlar"][0][:2] + (B(""), YOK)), "nedeni yok")
    dene("boş sonra 'yayında' diyor", lambda s: s[1]["satirlar"].__setitem__(0, s[1]["satirlar"][0][:3] + (CANLI,)), "yayın durumu")
    dene("ölçülmemiş değer dolu hücrede", lambda s: s[0]["satirlar"].__setitem__(7, (s[0]["satirlar"][7][0], D("yaklaşık 3", "28 Eyl", PX, "**YANLIŞ VARLIK**")) + s[0]["satirlar"][7][2:]), "dürüstlük")
    dene("site eksik", lambda s: s.pop(1), "dört sitesi")
    dene("ücretsiz sözü sayfaya girer", lambda s: s[0].__setitem__("yapilan", s[0]["yapilan"] + " İlk iş ücretsiz yapıldı."), "ücretsiz")
    dene("kanıt dosyası yok", lambda s: s[2]["satirlar"].__setitem__(1, (s[2]["satirlar"][1][0], D("0", "28 Eyl", PA + "yok.txt", "0")) + s[2]["satirlar"][1][2:]), "dosyası yok")
    kaldi = [x for x in sonuc if not x[1]]
    for ad, ok, m in sonuc:
        print("  %s %-36s %s" % ("✓" if ok else "✗", ad, m))
    print("kur_zincir --sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return 1 if kaldi else 0

if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(sina())
    uret()
