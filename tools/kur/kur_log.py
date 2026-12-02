# -*- coding: utf-8 -*-
"""Yapım günlüğü sayfaları /robots/<ad>/log (KARAR-gorsel-katman b5, beyaz liste b3, karne b4).
Beş sayfa basar: robots/<ad>/log/index.html · <ad> ∈ ADLAR. Hedef: RECLA_HEDEF (varsayılan depo kökü).

  python3 tools/kur/kur_log.py          beşini basar, özet yazar
  python3 tools/kur/kur_log.py --sina   her robot için kırmızı (sızıntı enjekte → DURMALI) + yeşil (gerçek veri GEÇMELİ)

Satır = saat · iş türü · (varsa) hüküm. BASILAN her şey ya sabit sözlükten ya sayıdan gelir; kayıttaki
serbest metin (görev, rapor, kanıt, recap, lead) sayfaya ASLA girmez. Kaynak okunamazsa sayfa BASILMAZ.
İki kapı katmanı (biri düşerse beş sayfanın hiçbiri yazılmaz):
  ① YAPI: her satırın iş türü, hükmü, notu ve bağlantısı o robotun sabit listesinden olmalı (serbest metin
     yasak bir iz taşımasa bile sözlükte değilse durur).
  ② METİN: basılacak TR metin + EN sözlüğü + başlık/açıklama taranır: mutlak yol · e-posta · telefon · URL
     (iç bağlantılar hariç) · sha · dal adı · model/araç adı · dizin adı · slug kelimesi · işletme/kişi adı · em dash.
Ders: SJ9l98kf (paper trail) · XJUqWH34 (proof/proxy, yalan yok) · ormd8kWA (denetçi) · RPM72U4M (karne) ·
UlyZHxIs (erken, acemi değil) · DruFs8PM (kayıt = proof of work) · GsM5Mjkk (ekranda sızan iz = arıza)."""
import ast, json, re, pathlib, sys, os, html, copy, urllib.parse, hashlib
from html.parser import HTMLParser
import ka22_yol as K22   # KA22: taşınan eski sayfa old/ altında

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_ortak as O
from kur_ortak import (Metin, k, rozet, ust, dil_ui, JS_ISARET, ld, meta, kafa, kuyruk,
                       css_kapisi, hareket_kapisi, cip_kapisi, sayi_iyelik, kosu_anahtari)
import kur_kosu, kur_karne
from kur_karne import katla, slug_kelimeleri, _degerler, _parcalar, maske

HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", O.DEPO))
ROBOTLAR = O.ROBOTLAR
ADLAR = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma")
# KÜME KAPISI (öz-denetim 5. tur K5 → 6. tur Y2/Y5): KAYIT_AD · KAYIT_BASLIK · ROL kur_ortak İÇE AKTARILIRKEN diskle
# karşılaştırıldı (yukarıdaki import satırı); bu dosyanın dört sözlüğü de TANIMLANDIĞI satırın hemen altında, kullanılmadan
# önce kayıt olur. Önce kapı `AD = {…}` satırının altındaydı: KAYIT_BASLIK'ta olup KAYIT_AD'da olmayan anahtar kapıya varmadan
# çıplak KeyError veriyordu (6. tur Y5).
O.kume_kapisi("kur_log", ADLAR=ADLAR)
SITE_KOK = "https://recla.app"
# Vaka adresleri AÇIK sözlükten: kur_vaka.SLUG (anonim vakanın maskeli kayıt deseni → adsız adres; ad taşımaz).
# Adlı vaka sayfasına bağlantı verilmez: adresi müşteri adını taşır.
import kur_vaka
VAKA_SLUG = dict(kur_vaka.SLUG)
VAKA_DEPO = O.DEPO                                     # vaka sayfasının basılı olup olmadığı burada ölçülür (--sina geçici dizin koyar)
IC_BAG = {"/", "/robots", "/kvkk", "/iletisim", "tel:+905352072606"} | {"/vaka/" + s for s in VAKA_SLUG.values()}
# R4: ortak başlık ve alt bilginin yolları (kur_ortak.SITE_HARITA) iç bağlantıdır
from kur_ortak import SITE_HARITA as _SH
IC_BAG |= {y for y, *_ in _SH}
# Parça iğnesinden çıkarılan GENEL kelimeler: sayfanın kendi sözlüğünde geçerler, ad değildirler.
# "kosu": bir dizin adında ("…-kosu") · "kisi": gerçek lead kaydının kişi alanında açıklama kelimesi olarak ·
# "isletme": bir örnek girdinin unvanında. TAM ad iğnesi ve adın öteki kelimeleri yine taranır.
# "denetim" · "sayfa": 23 Eyl 03:31 ve 04:22'de iki kayıt dizini "…-sekiz-sayfa" ve "…-supervise-denetim-8" adını aldı; sayfanın
# kendi sabit metni "öz-denetim" ve "sayfalarını" dediği için kapı sayfanın KENDİ kelimesinde duruyordu (yanlış alarm, ölçüldü
# 23 Eyl 05:0x). Dizindeki müşteri adı iğnesi ("supervise") yerinde kalır.
# "canli": 23 Eyl 06:28 "…-sef-pcssoft-canli" dizini; sayfanın kendi metni "canlı" diyor (aynı yanlış alarm, ölçüldü 06:3x).
# "pcssoft" iğnesi yerinde kalır.
# "teshis": 23 Eyl 09:46 "…-kontroller-teshis" kurulum dizini (P-TK5a); /robots/kurulum/log'un kendi sabit metni "görünürlük
# teşhisi" (iş türü etiketi, 5 satır) ve künye JSON-LD'si "Pazarlama teşhisi" diyor. Kapı sayfanın KENDİ kelimesinde durdu,
# günlük basımı main'de de duruyordu (PR #47 denetçi bulgu 7, ölçüldü 10:1x). "kontroller" iğnesi yerinde kalır.
# 24 Eyl: "olcum" eklendi. Başka bir oturumun kayıt dizini (…-recla-portal-u5b-olcum) bu genel kelimeyi iğne yaptı ve
# günlük metnindeki "ölçüm" yüzünden herkesin basımı durdu (site: "ol…(5 harf)"). Kelime sır değil, sayfanın kendi dili.
# 27 Eyl: "robotu" eklendi. 25-26 Eyl kurulum dizinleri (…-olcum-robotu-recla-4motor) bu kelimeyi iğne yaptı; kurulum günlüğünün
# kendi yol izi "Kurulum robotu" diyor, basım "ro…(6 harf)" ile duruyordu. Kelime sır değil, sayfanın kendi dili.
# 28 Eyl (#99): "denetci" eklendi. Denetçi dizinleri artık "…-sef-denetci-prNN" adıyla yazılıyor; denetçi günlüğünün kendi
# başlığı "Denetçinin kaydı" (KAYIT_BASLIK), basım "de…(7 harf)" ile duruyordu. Kelime sır değil, rolün kamuya açık adı.
# Aynı gün "source": 25 Eyl dizini "…-pr67-source-url" bu kelimeyi iğne yaptı; site günlüğünün EN metni sitenin kendi terimi
# "Source Trail"i taşıyor (kullanıcı kararı 23 Eyl), basım "so…(6 harf)" ile duruyordu.
# Aynı basımda site günlüğünün kendi dili dört iğneye takıldı (ölçüldü: kapı kapalı prova, çakışan kelime listesi): "site"
# ("Sitenin yapım kaydı") · "kanit" ("bu kayıt neyi kanıtlar") · "kadro" ("kadroda sayılır") · "metin" ("görev metinleri").
GENEL_KELIME = {"kosu", "kisi", "isletme", "denetim", "sayfa", "canli", "teshis", "olcum", "robotu", "denetci", "source",
                "site", "kanit", "kadro", "metin", "system"}   # "system": 28 Eyl "…-geo-system-builder-v1"; EN metin "systems" der

# Robot adları (sayfa başlığı ve yol izi). KISA AD TEK KAYNAKTAN: kur_ortak.KAYIT_AD (/robots rol dökümü de oradan basar).
# F7 öz-denetim 3. tur Y6/Y7: ad iki sözlükte ayrı yazılıydı; İngilizcede /robots "setup robot" derken indiği sayfa
# "build robot" diyordu. Burada yalnız sayfa başlığı ("…nun kaydı") yerel; kapı aşağıda ikisini karşılaştırır.
# organizasyon ve site plan v9.1 §5'te "üst rol"dür (/robots hizmet bölümlerinde "(üst rol)"); kadro envanteri ikisini de adlı robot
# olarak SAYAR (26 Eyl, kadro-tam-sayim: günlükler önce "üç robotluk kadroda sayılmaz" diyordu). Cümle envanterden kapılı: _kadroda().
AD = {d: O.KAYIT_AD[d][:2] + O.KAYIT_BASLIK[d] for d in O.KAYIT_BASLIK}
# KAPI (Y7): kadro robotunun sayfa başlığı kısa adıyla başlamalı ("satış robotu" → "Satış robotunun kaydı"); üst rolün
# başlığı rolün kendi adını taşımaz, o yüzden onlar /robots kartındaki bağlantıyla aynı KAYIT_BASLIK dizgesinden basılır.
# assert değil: `python3 -O` kapıyı düşürmesin (öz-denetim 4. tur C3/C4).
for _d, (_tr, _en, _btr, _ben) in AD.items():
    if not O.KAYIT_AD[_d][2]:
        # katla(): CLAUDE.md §2 reçetesi (İ·I·i·ı → i, aksan düşer); yarım küçültme "EMAIL"i "emaıl" yapıyordu (5. tur K1)
        if not katla(_btr).startswith(katla(_tr)[:-1]) or _en.lower() not in _ben.lower():
            raise SystemExit("kur_log: ad ↔ başlık tutmuyor: %s (%r ↔ %r · %r ↔ %r). BASILMADI" % (_d, _tr, _btr, _en, _ben))

# ——— Sabit sözlükler (YAPI kapısı bunlara bakar) ————————————————————————————————————————————
HUKUM_ETIKET = {                               # anahtar → (TR, EN, css sınıfı)
  "aligned":    ("geçti", "passed", "h-aligned"),
  "drifted":    ("saptı", "drifted", "h-drifted"),
  "incomplete": ("eksik", "incomplete", "h-incomplete"),
  "gecti":      ("geçti", "passed", "h-aligned"),
  "kaldi":      ("kaldı", "failed", "h-drifted"),
}
IZINLI_HUKUM = {"organizasyon": {"aligned", "drifted", "incomplete"}, "site": {"gecti", "kaldi"},
                "satis": set(), "kurulum": set(), "musteri-bulma": set()}
O.kume_kapisi("kur_log", IZINLI_HUKUM=IZINLI_HUKUM)

# site: görev.txt İLK satırı → iş türü. Eşleşmeyen = "görev". Görev metni ASLA basılmaz.
SITE_TUR = [
  (re.compile(r"^\s*(ÖZ-DENETİM|Öz-denetim|öz-denetim)"), ("öz-denetim", "self-audit")),
  (re.compile(r"sitesinde\s+(ÖLÇÜM|OLCUM)\b"),             ("canlı site ölçümü", "live site measurement")),
]
SITE_TUR_YOK = ("görev", "task")
SITE_GOREVSIZ = ("görev tanımı kayıtta yok", "task brief not in the record")
# site: rapor.md hükmü YALNIZ bu açık kalıplarla okunur (23 rapor ölçülerek kuruldu, 22 Eyl).
HUKUM_KALIP = [
  re.compile(r"^\**\s*HÜKÜM:\s*\**\s*(KALDI|kaldı|Kaldı|GEÇTİ|geçti|Geçti)\b", re.M),   # HÜKÜM: kaldı / **HÜKÜM: KALDI.**
  re.compile(r"^#{1,3}\s*Sonuç:\s*\*\*(KALDI|GEÇTİ)\*\*", re.M),                       # ### Sonuç: **KALDI**
  re.compile(r"^\*\*(?:GENEL|Genel):\s*(KALDI|GEÇTİ)\.?\*\*", re.M),                    # **GENEL: KALDI.**
  re.compile(r"^#{1,3}\s*Sonuç\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),                      # ## Sonuç ⏎ **GEÇTİ**
  re.compile(r"^#{1,3}\s*\(d\)\s*Hüküm\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),            # ## (d) Hüküm ⏎ **KALDI** (öz-denetim, F7)
]
HUKUM_IZI = re.compile(r"HÜKÜM|Hüküm|hüküm|GEÇTİ|Geçti|geçti|KALDI|Kaldı|kaldı")
NOT_BICIMSIZ = ("hüküm biçimsiz, basılmadı", "verdict not in a fixed format, not printed")
NOT_HUKUMSUZ = ("raporda hüküm yok", "no verdict in the report")

# satis: dizin soneki (zaman damgasından sonraki ilk kelime) → iş türü. Sonek slug'ı ASLA basılmaz.
SATIS_TUR = {"teklif": ("teklif taslağı", "proposal draft"), "gorusme": ("görüşme hazırlığı", "call preparation"),
             "karne": ("karne", "scorecard"), "roleplay": ("prova", "rehearsal")}
KOSU = ("koşu", "run")
KOSU_CIKTISIZ = ("çıktı dizini olmayan koşu", "run without an output folder")   # satış: yalnız koşu kaydı bırakan
CIKIS_ETIKET = {"ADVANCE": ("ilerlet", "advance"), "DISQUALIFY": ("diskalifiye et", "disqualify"),
                "CLOSE THE LOOP": ("döngüyü kapat", "close the loop"),
                "GEÇERSİZ DİSKALİFİYE": ("geçersiz diskalifiye", "invalid disqualify")}
KURGUSAL = ("kurgusal sınama notu", "fictional test notes")
GERCEK_KARNE = ("gerçek görüşme karnesi; puanları yayın onayı bekliyor", "real call scorecard; its scores await publishing approval")

# kurulum
GEO = ("yapay zekâ aramalarında görünürlük teşhisi", "visibility check in AI search")
GEO_KENDI = ("Recla'nın kendi sitesi", "Recla's own site")
GEO_MUSTERI = ("bir danışmanlık iş ortağı · anonim vaka", "a consultancy client · anonymised case (page in Turkish)")   # C5: İngilizceden Türkçe sayfaya uyarısız düşülmesin
GEO_VAKASIZ = ("bir iş ortağı · vaka sayfası yok", "a client · no case page")   # müşteri görünürlük koşusu: satır sayılır, bağlantı yok

# musteri-bulma
MB_TUR = ("iş ortağı adayı arama koşusu", "prospect search run")
SAAT_YOK = ("saat yok", "no time")

IZINLI_TUR = {
  "organizasyon": [re.compile(r"^\d{1,4} numaralı değişiklik fişiyle karşılaştırıldı$"),
                   re.compile(r"^numarasız bir değişiklik fişiyle karşılaştırıldı$")],
  "site": [re.compile("^" + re.escape(t[0]) + "$") for t in [x[1] for x in SITE_TUR] + [SITE_TUR_YOK, SITE_GOREVSIZ]],
  "satis": [re.compile("^" + re.escape(t[0]) + r"( · \d{1,3} çıktı)?$") for t in list(SATIS_TUR.values()) + [KOSU_CIKTISIZ]],
  "kurulum": [re.compile("^" + re.escape(t[0]) + r"( · \d{1,3} hedef)?$") for t in (GEO, KOSU)],
  "musteri-bulma": [re.compile("^" + re.escape(MB_TUR[0]) + "$")],
}
O.kume_kapisi("kur_log", IZINLI_TUR=IZINLI_TUR)
IZINLI_NOT = {NOT_BICIMSIZ, NOT_HUKUMSUZ, GEO_KENDI, GEO_MUSTERI, GEO_VAKASIZ, GERCEK_KARNE}

# <title> eki (D4, 25 Eyl): başlığı 50-60 karaktere taşıyan kısa ek, sayfanın kendi cümlesinden. Kaynak cümleler:
# organizasyon "Geçmeyen hükümler de burada" · site ve kurulum "Bu sayfa koşuların tamamı, en yenisi üstte." ·
# satis "görüşmeyi karneyle puanlar" · musteri-bulma "Bu sayfa koşuların tamamı."
BASLIK_EK = {"organizasyon": "geçmeyen de listede", "site": "en yenisi üstte", "satis": "karneleriyle",
             "kurulum": "en yenisi üstte", "musteri-bulma": "tamamı"}
O.kume_kapisi("kur_log", BASLIK_EK=BASLIK_EK)

# ——— Genel YASAK (kur_kosu.YASAK'ı genişletir) ————————————————————————————————————————————
YASAK_EK = re.compile(
  r"/Users/|/private/|/tmp/|/Documents|~/|\$/|[A-Za-z]:\\"                           # mutlak yol
  r"|[\w.+-]+@[\w-]+\.[\w.]+"                                                          # e-posta
  r"|\+\d{2}[\s\d]{8,}|\b0\d{3}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b"                    # telefon
  r"|https?://|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|dev|ai|co|tr|app|info)\b"         # URL / alan adı
  r"|claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse"
  r"|kamp[üu]s|\bTRW\b|real world|\bdojo\b|cheatsheet|puzzle", re.I)
SHA = re.compile(r"\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b")              # küçük harf hex + rakam
YASAK_KELIME = re.compile(r"\b(Welcome|Gönder|Submit)\b", re.I)


class LogDurdu(SystemExit):
    """Kayıt okunamadı ya da beyaz liste dışı bir şey basılacaktı. Sayfa BASILMAZ."""


def _satir(gun, saat, tur, hukum=None, notlar=(), bag=None, karne=()):
    return {"gun": gun, "saat": saat, "tur": tur, "hukum": hukum, "notlar": list(notlar), "bag": bag, "karne": list(karne)}

def _damga(ad):
    """Dizin adı başındaki zaman damgası → (gün, saat, sıralama anahtarı). 6 ya da 4 haneli saat."""
    # Saat kısmı yoksa (ölçüldü 22 Eyl 23:05: "20260922-geo-supervise-motorlar") gün yazılır, saat "kayıtta yok".
    z = re.match(r"^(\d{4})(\d\d)(\d\d)(?:-(\d\d)(\d\d)(\d\d)?)?(?=-|$)", ad)
    if not z:
        return None
    return "%s-%s-%s" % z.group(1, 2, 3), ("%s:%s" % z.group(4, 5)) if z.group(4) else None, z.group(0)

def _grup(d, dm):
    """Gruplama anahtarı: kur_ortak.kosu_anahtari ile TEK tanım. Saatli damga dm'nin kendisi; saatsiz dizin kendi adıyla
    ayrı koşu (gün ve saat alanı aynı kalır, sıralama anahtarı dizin adı)."""
    k = kosu_anahtari(d.name)
    return dm if k == dm[2] else (dm[0], dm[1], k)

def _dizinler(ad):
    kok = ROBOTLAR/ad/"kayit"
    if not kok.is_dir():
        raise LogDurdu("%s kaydı okunamadı: kayıt dizini yok; sayfa BASILMADI" % ad)
    return kok, sorted(d for d in kok.iterdir() if d.is_dir())

# Kamu metni = sitenin yayındaki sayfalarının görünür metni. Günlük ve hareket sayfaları HARİÇ: onlar kayıttan basılır,
# bir sızıntı kendi basıldığı sayfayla "kamu kelimesi" olup kendini aklayamaz. Yayın dışı klasörler (.vercelignore) de hariç.
KAMU_HARIC = re.compile(r"^(?:node_modules|\.git|test|tools|supabase|docs|outputs|infra|n8n|geo/system-builder|_arsiv/old"
                        r"|(?:old/)?robots/[^/]+/log|(?:old/)?robots/hareket)(?:/|$)")   # KA22: taşınan günlük sayfaları old/ altında da kayıt metnidir, kamu değil
# KİKS §EI3 (19 Eki): eski /robots alt sayfaları _arsiv/old/ altında (yayınlanmaz) → kamu metni değil; sayılırsa içlerindeki kayıt
#   adları "sitenin dili" sanılır ve ad iğnesi gevşer (ölçüldü: kur-log-kisa-ad 9 kırmızı)
_KAMU = None
# 5 Eki (#139 denetçi ✗, şef da92227b): aynı ilke sayfa İÇİNDEKİ kayıt bölgelerine de uygulanır. /robots'un kalıcı koşular bölümü
# (sayfa.py KOK_ID "kalici") ve hareket bölümü (kur_hareket, id "hareket") kayıttan basılır: bir koşu özeti ("H9 EN etiketi 'sent'
# → 'dispatched'") /robots görünür metnine girince satış iğnesi "sent" kamu kelimesi sayıldı ve adın kısa biçimi ("Sent", "Sent'e …",
# "Sent A.Ş.") TR + EN katmanından geçti. Kayıt bölgesi kamu metnine girmez; ayrıca kur_r bu bölgede iğne geçerse basımı durdurur.
KAYIT_BOLGE = re.compile(r'<section class="bolum[^"]*" id="(?:kalici|hareket)"[^>]*>.*?</section>', re.S)

# Günlük sayfasının kalıcı koşular bölümü (tools/robot/sayfa.py log_bolumu, id "kalici-kosular"): _metin_kapisi onu AD KURALIYLA tarar.
KALICI_KOSU = re.compile(r'<section class="bolum" id="kalici-kosular">.*?</section>', re.S)

def kayit_bolgeleri(html_metin):
    """Sayfanın kayıttan basılan bölgeleri (ham HTML parçaları)."""
    return KAYIT_BOLGE.findall(html_metin)

# ——— AD KURALI (5 Eki, #139 denetçi 3. tur ✗ · şef da92227b): ad maskesi ve ad kapıları TEK kuraldan ——————————————————————
# 3. turda maske alt dizeyle arıyordu: 9 gizlenen parçanın 1'i addı; "yayımlanan" · "soruya" · "simgesi" ve 'sent' etiket alıntısı
# ████ oldu, sayaç onları "müşteri adı" saydı. Kural:
#   · Ad kümesi YALNIZ satış günlüğünün tek kelime iğneleri (KelimeIgne): aday/işletme adları satışın blueprint · teklif · karne
#     dizinlerinden gelir. Öteki robotların iğneleri (dal adı "austin", görev kelimesi "yayim", "korumasi") ad değildir; onlar
#     günlük sayfasının kendi kapısında kalır.
#   · Eşleşme KELİME BAŞINDA: kelimenin ortasında aranmaz ("soruya" ⊅ "ruya"). Ek ve kesme işareti adın parçasıdır ("Sent'e",
#     "Sentin", "Sent’in").
#   · 4. tur (denetçi ✗ · şef kararı a): büyük harf şartı KALDIRILDI. Küçük harfli tam ad ("si███ t██'a teklif") 37/47 kapılardan
#     geçiyordu. İki kural, ikisi de harf ayırmaz (katla: İ/ı dahil):
#     (1) AD İFADESİ: satış gizli değerlerinin 2-4 kelimelik ifadeleri (en az bir kelimesi ad kelimesiyle başlar; 174 ifade). Metinde
#         aynı kelime dizisi (ayraç boşluk/tire, son kelimede ek serbest) geçerse ifadenin bütün kelimeleri ad sayılır.
#     (2) TEK AD KELİMESİ yalnız bağlamla: yanındaki kelime de ad kelimesiyse ("sent demiryolu") ya da ardından şirket eki geliyorsa
#         ("Sent A.Ş." · "Ltd." · "Şti."). Komşusuz tek kelime ad değildir: cümle başındaki sıradan kelime ("Simgesi değişti") ve
#         etiket alıntısı ("'sent'") ████ olmaz. Bilinen sonuç (şef kararı): komşusuz tek kelime adın kısa biçimi ("Sent'e teklif
#         gitti") bu kuralla gizlenmez; satış günlüğü sayfasının kendi kapısı (_metin_kapisi, alt dize) onu yine durdurur.
#   · 5. tur (şef da92227b, denetçiden önce): yukarıdaki bedel kabul edilmedi; "Sent'e teklif gitti" en baştaki sızıntının kendisi.
#     (3) KAYITTAN TÜREYEN metinde (kayit=True, varsayılan: kalıcı/koşu kartı · koşu başlığı · kalici/pano/kosular.json · llms.txt ·
#         kayıt bölgesi) tek ad kelimesi şu üçünden BİRİYLE de ad sayılır: büyük harfle başlıyor ("Sent", "Sentin", "SENT") · kesme
#         işaretiyle ek almış ("sent'e", "Sent’in") · yanındaki kelime satış bağlamı (SATIS_BAGLAM: teklif · görüşme · aday · iş ortağı
#         · lead · offer · call …). Sabit metin (kayit=False; app/index.html "Gmail Sent klasörü") bu kuralın dışında: kapılar onu taramaz.
#         Kesmesiz küçük harfli ek ("simgesi") bağlamsız ad sayılmaz: Türkçe ek sıradan kelimeden ayrılamaz.
_AD_TOKEN = re.compile(r"[^\W_]+(?:['’][^\W_]+)*")
_AD_ARA = re.compile(r"[\s\-]*$")
SATIS_BAGLAM = ("teklif", "gorusme", "aday", "ortag", "ortak", "lead", "offer", "call", "proposal", "prospect", "blueprint", "karne")
_SIRKET_EKI = re.compile(r"[\s,]*(?:A\.\s?Ş\.?|AŞ|A\.S\.|Ltd\.?|Şti\.?|Sti\.)(?![^\W_])", re.I)

class AdKume(frozenset):
    """Tek ad kelimeleri (frozenset) + .ifade: çok kelimeli ad ifadeleri (katlanmış kelime demetleri)."""
    ifade = frozenset()

def ad_kume(tek, ifade=()):
    k = AdKume(katla(g) for g in tek if katla(g))
    k.ifade = frozenset(tuple(x) for x in ifade)
    return k

def ad_ifadeleri(gizli, tek):
    """Gizli değerlerin (KelimeIgne dışı) 2-4 kelimelik tam ifadeleri; en az bir kelimesi bir ad kelimesiyle başlar."""
    out = set()
    for g in gizli:
        if isinstance(g, KelimeIgne):
            continue
        w = katla(g).split()
        if 2 <= len(w) <= 4 and any(t.startswith(a) for t in w for a in tek):
            out.add(tuple(w))
    return frozenset(out)

def ad_kumesi():
    """Satış günlüğünün tek kelime ad iğneleri (katlanmış) + çok kelimeli ad ifadeleri (.ifade)."""
    gizli = OKU["satis"]()["gizli"]
    tek = frozenset(katla(g) for g in gizli if isinstance(g, KelimeIgne) and katla(g))
    return ad_kume(tek, ad_ifadeleri(gizli, tek))

def _ad_tek(igneler):
    return igneler if isinstance(igneler, AdKume) else ad_kume(igneler)

def ad_araliklari(metin, tek, kayit=True):
    """Metindeki ad kelimelerinin (başlangıç, bitiş) aralıkları; kural yukarıda. kayit=False: sabit metin (kural 3 yok)."""
    if not metin or not tek:
        return []
    toks = [(m.start(), m.end(), m.group(0)) for m in _AD_TOKEN.finditer(metin)]
    kok = [(katla(t).split() or [""])[0] for _, _, t in toks]
    bitisik = [bool(_AD_ARA.match(metin[toks[i][1]:toks[i + 1][0]])) for i in range(len(toks) - 1)]
    sec = set()
    for f in getattr(tek, "ifade", ()):                       # (1) ad ifadesi
        n = len(f)
        for i in range(len(toks) - n + 1):
            if all(kok[i + j] == f[j] for j in range(n - 1)) and kok[i + n - 1].startswith(f[-1]) \
                    and all(bitisik[i + j] for j in range(n - 1)):
                sec.update(range(i, i + n))
    ad = [any(k.startswith(g) for g in tek) for k in kok]
    baglam = [any(k.startswith(w) for w in SATIS_BAGLAM) for k in kok]
    for i, (a, b, t) in enumerate(toks):                      # (2) tek ad kelimesi + bağlam
        if not ad[i] or i in sec:
            continue
        if (i > 0 and ad[i - 1] and bitisik[i - 1]) or (i + 1 < len(toks) and ad[i + 1] and bitisik[i]) \
                or _SIRKET_EKI.match(metin, b):
            sec.add(i)
        elif kayit and (t[0].isupper() or "'" in t or "’" in t or (i > 0 and baglam[i - 1] and bitisik[i - 1])
                        or (i + 1 < len(toks) and baglam[i + 1] and bitisik[i])):
            sec.add(i)
    return [toks[i][:2] for i in sorted(sec)]

def ad_maske(metin, tek, gizli="████", kayit=True):
    """Ad kelimelerini ████ yapar. Dönüş (metin, gizlenen sayısı)."""
    ar = ad_araliklari(metin, tek, kayit)
    for a, b in reversed(ar):
        metin = metin[:a] + gizli + metin[b:]
    return metin, len(ar)

def ad_var(metin, tek, kayit=True):
    return bool(ad_araliklari(metin, tek, kayit))

# Yayımlanan kayıt dosyaları (5 Eki, #139 denetçi 2. tur ✗): /robots kartındaki maske JSON'a gitmiyordu; recla.app/robots/kalici.json
# herkese açık. Kayıttan türeyenler (kalici · pano · robots/<rol>/kosular.json) alt dize kuralıyla taranır (maske tools/robot/kalici.py
# ad_maskesi; sonrası 0 olmalı). Sabit metin dosyası llms.txt de aynı AD KURALIYLA, ama üreticisi kur_cevap'ta yazımdan önce taranır
# (3. tur ◐: kur_r'da bir basım geriden geliyordu; tam kelime kuralı kesmesiz eki "Sentin" geçiriyordu).
YAYIN_KAYIT_DOSYA = ("robots/kalici.json", "robots/pano.json", "robots/*/kosular.json")
YAYIN_SABIT_DOSYA = ("llms.txt",)

def _dizgeler(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from _dizgeler(v)
    elif isinstance(o, list):
        for v in o:
            yield from _dizgeler(v)
    elif isinstance(o, str):
        yield o

def yayin_dosya_sorunlari(depo, igneler=None, sabit=True):
    """Yayımlanan kayıt JSON'larında (her dizge ayrı) ve sabit metin dosyalarında ad kelimesi (AD KURALI): sorun listesi (maskeli).
    sabit=False: llms.txt taranmaz (kur_r onu üreticisinden ÖNCE koşar; llms.txt kapısı kur_cevap'ta, yazımdan önce)."""
    depo = pathlib.Path(depo)
    tek = ad_kumesi() if igneler is None else _ad_tek(igneler)
    sorun = []
    for desen in YAYIN_KAYIT_DOSYA:
        for f in sorted(depo.glob(desen)):
            for d in _dizgeler(json.loads(f.read_text(encoding="utf-8"))):
                ar = ad_araliklari(d, tek)
                if ar:
                    sorun.append("%s: gizli değer %s" % (f.relative_to(depo).as_posix(), maske(katla(d[ar[0][0]:ar[0][1]]))))
                    break
    for ad in (YAYIN_SABIT_DOSYA if sabit else ()):
        f = depo / ad
        if f.exists():
            sorun += ["%s: %s" % (ad, x) for x in ad_metin_sorunlari(f.read_text(encoding="utf-8"), tek)]
    return sorun

def ad_metin_sorunlari(metin, tek=None):
    """Düz metinde ad kelimesi (AD KURALI): sorun listesi (maskeli). kur_cevap llms.txt'yi yazmadan önce çağırır."""
    tek = ad_kumesi() if tek is None else tek
    ar = ad_araliklari(metin, tek)
    return ["gizli değer %s" % maske(katla(metin[ar[0][0]:ar[0][1]]))] if ar else []

def kayit_bolge_sorunlari(html_metin, igneler=None):
    """Kayıttan basılan bölgenin görünür metninde bir günlüğün AD İĞNESİ (KelimeIgne: kayıt slug'ının, sitenin sabit metninde geçmeyen
    ayırt edici tek kelimesi; aday/işletme adının parçası) geçiyorsa sorun listesi (değer maskeli). Genel iğneler (dizin adı, 2+ kelimelik
    parça, karne kelimesi) günlük sayfasının kendi kapısındadır; kayıt metninde sıradan kelime olarak geçebilirler (5 Eki ölçümü: bu
    bölgede 12 genel iğne isabeti, hepsi "lead" · "dali" · "onceki" gibi; ad iğnesi isabeti 0). igneler verilmezse beş günlükten toplanır."""
    tek = ad_kumesi() if igneler is None else _ad_tek(igneler)
    sorun = []
    for parca in kayit_bolgeleri(html_metin):
        d = re.sub(r"<(script|style)\b.*?</\1>", " ", parca, flags=re.S | re.I)
        metin = html.unescape(re.sub(r"<[^>]+>", " ", d))
        ar = ad_araliklari(metin, tek)
        if ar:
            sorun.append("kayıttan basılan bölümde gizli değer: %s" % maske(katla(metin[ar[0][0]:ar[0][1]])))
    return sorun


_VOID_ETIKET = frozenset({"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"})


class _KamuAyikla(HTMLParser):
    """Kamu metnini gerçek HTML ayrıştırıcısıyla çıkarır (#1228): data-en vb. öznitelikler (içinde '>' geçse bile) metne sızmaz;
    lang='en' taşıyan sayfa ve alt bölümler (İngilizce çeviri blokları) Türkçe kamu sözlüğüne girip aday ad iğnesini söndürmez."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.yigin = []
        self.parcalar = []

    def _ingilizce_mi(self, attrs):
        for k_, v_ in attrs:
            if k_ == "lang" and v_ is not None:
                dil = v_.strip().lower().split("-", 1)[0].split("_", 1)[0]
                if dil:
                    return dil == "en"
        return self.yigin[-1][1] if self.yigin else False

    def handle_starttag(self, tag, attrs):
        self.parcalar.append(" ")
        if tag in ("p", "li") and self.yigin and self.yigin[-1][0] == tag:
            self.yigin.pop()
        en = self._ingilizce_mi(attrs)
        if tag not in _VOID_ETIKET:
            self.yigin.append((tag, en))

    def handle_startendtag(self, tag, attrs):
        self.parcalar.append(" ")

    def handle_endtag(self, tag):
        self.parcalar.append(" ")
        for i in range(len(self.yigin) - 1, -1, -1):
            if self.yigin[i][0] == tag:
                del self.yigin[i:]
                break

    def handle_data(self, data):
        if not (self.yigin and self.yigin[-1][1]):
            self.parcalar.append(data)


def _kamu_gorunur(ham):
    ay = _KamuAyikla()
    ay.feed(ham)
    ay.close()
    return html.unescape("".join(ay.parcalar))


def kamu_metni(depo=None):
    """Sitenin basılı sayfalarının görünür metni (katlanmış, sayfalar " " ile bitişik). Elle liste değil, her basımda ölçülür."""
    global _KAMU
    if depo is None and _KAMU is not None:
        return _KAMU
    kok = pathlib.Path(depo or O.DEPO)
    p = []
    for f in sorted(kok.rglob("*.html")):
        if KAMU_HARIC.match(f.relative_to(kok).as_posix()):
            continue
        d = KAYIT_BOLGE.sub(" ", f.read_text(encoding="utf-8", errors="replace"))      # kayıt bölgesi kamu değil (#139)
        d = re.sub(r"<(script|style|head)\b.*?</\1>", " ", d, flags=re.S | re.I)
        p.append(katla(_kamu_gorunur(d)))
    if not "".join(p).strip():
        raise LogDurdu("kamu metni ölçülemedi: %s altında sayfa yok; iğne sıradan kelimeyi ayıramaz, basım DURDU" % kok)
    m = " " + " ".join(p) + " "
    if depo is None:
        _KAMU = m
    return m

def kamu_kelimeleri(depo=None):
    return set(kamu_metni(depo).split())

class KelimeIgne(str):
    """Yalnız _ortak_gizli'nin slug TEK kelimesi (aday işletme adının parçası). Şef kararı 4 (2 Eki, PR #126; karar 3'ün kelime
    sınırı ad korumasını zayıflatıyordu: kesme işaretsiz ek "Adlar", rakama bitişik "ad34", bitişik yazım "AdKafe"/"adkafe.com"
    main'de duruyordu, karar 3'te geçti): eşleme main'deki gibi ALT DİZE. Tek fark: iğneyi İÇİNDE taşıyan tam kelime elle gözden
    geçirilmiş IGNE_ISTISNA listesindeyse o geçiş sayılmaz. İğnenin kendisi tam kelime olarak geçerse liste bakılmadan DURUR.
    Öteki BÜTÜN iğneler (tam ad, URL-kodlu ad, 2+ kelimelik parça, dal, sha, karne/girdi adları) düz str: alt dize, istisnasız."""
    __slots__ = ()


# İSTİSNA LİSTESİ · ELLE. İçinde bir slug tek-kelime iğnesi geçen TAM kamu kelimeleri. Kelimenin kendisi yazılmaz (iğnenin türevi:
# gizli değer türev maskesi); anahtar = katla(kelime)'nin sha256'sının ilk 16 hanesi. Satır = (gerekçe, kaynak dosya:satır).
# Yeni satır yalnız elle: önce kapının durduğu iğne maskeli ölçülür (kaynak alan, sayfadaki bağlam), kelime sitenin sabit metni ise
# eklenir. sina_igne() her satırın kaynak satırında o kelimenin tam kelime olarak durduğunu ölçer (bayat satır = sınama düşer).
IGNE_ISTISNA = {
    "821119d79af8b9fc": ("satış günlüğü EN sözlüğünün iki sabit cümlesi (kaynak izi tabiri + baloncuk ipucu). 2 Eki teklif toplu koşusundaki "
           "bir aday işletme adının 4 harfli parçası bu sıradan kelimenin başında; tam kelime 0 (ölçüm: PR #126 SONUC 'Şef kararı 2').",
           ("tools/kur/kur_ortak.py:LEJANT_EN", "tools/kur/ipucu.py:47")),
}


def _istisna_kaynak_var(oz, ks):
    """IGNE_ISTISNA kaynak bağını ('dosya:satır' ya da 'dosya:SEMBOL') doğrular (#1228): hedef tanımda özet tam kelime olarak durmalı."""
    f, n = ks.rsplit(":", 1)
    metin = (pathlib.Path(O.DEPO) / f).read_text(encoding="utf-8")
    satirlar = metin.splitlines()
    if n.isdigit():
        hedef = [satirlar[int(n) - 1]] if 1 <= int(n) <= len(satirlar) else []
    else:
        es = [satirlar[d.lineno - 1: getattr(d, "end_lineno", d.lineno)] for d in ast.parse(metin).body
              if isinstance(d, ast.Assign) and any(isinstance(t, ast.Name) and t.id == n for t in d.targets)]
        hedef = es[0] if len(es) == 1 else []
    return bool(hedef) and any(_kelime_ozu(w) == oz for s in hedef for w in katla(s).split())


def _kelime_ozu(w):
    return hashlib.sha256(katla(w).encode()).hexdigest()[:16]


def _igne_var(g, samanlik, istisna=None):
    """samanlik = " " + katla(metin) + " ". Düz iğne: alt dize. KelimeIgne: alt dize; her geçişte iğneyi içeren tam kelime
    bulunur, kelime iğnenin kendisiyse ya da listede değilse DURUR, listedeyse o geçiş atlanır."""
    kg = katla(g)
    if not kg:
        return False
    if not isinstance(g, KelimeIgne):
        return kg in samanlik
    liste = IGNE_ISTISNA if istisna is None else istisna
    i = samanlik.find(kg)
    while i != -1:
        tam = samanlik[samanlik.rfind(" ", 0, i) + 1: samanlik.find(" ", i + len(kg))]
        if tam == kg or _kelime_ozu(tam) not in liste:
            return True
        i = samanlik.find(kg, i + 1)
    return False


def _ekle(gizli, diger):
    """İğne birleşimi: aynı değer hem KelimeIgne hem düz iğne olarak gelirse DÜZ (alt dize, daha sıkı) kazanır.
    (set | set eşit öğede soldakini tutar; sıra sınıfı belirlemesin.)"""
    diger = {str(x) for x in diger}
    return (set(gizli) - diger) | diger


# İğneden çıkan alt dizin adları · ELLE. Ad hem burada hem kamu metninde KELİME ise iğne değil; listede olmayan ad kamuda geçse de
# iğne kalır (kapı gevşemez, iğne daralır · 1 Eki şef kuralı). "robots": kayit/*/robots, yayın klasörünün kopyası (5 Eki, iki dizin).
ALT_DIZIN_KAMU = frozenset({"robots"})


def _alt_dizin_kamu(ad, kelime):
    return katla(ad) in ALT_DIZIN_KAMU and katla(ad) in kelime


def _ortak_gizli(kok, dizinler, kamu=None):
    """Gizli iğne = dizin yolu ve parçaları: tam ad (alt dizinler dahil) · URL-kodlu ad · zaman damgasız slug'ın 2+ kelimelik
    ardışık parçası (tam slug dahil), sitenin görünür metninde AYNEN geçenler hariç · slug'ın TEK kelimeleri, yalnız sitenin
    görünür metninde GEÇMEYENLER. Kamu metninde geçen parça kapıyı kendi sayfasında da tetikler (ölçüldü 1 Eki 21:5x: iki
    sıradan kelimelik parçalar dört günlüğün kendi metninde, biri 161 kez); o parça ad değil, sitenin dilidir.
    Büyük/küçük harf ve ayraç türevlerini katla() karşılaştırmada zaten eşitler.
    1 Eki (C6, şef kararı "kapı gevşemez, iğne daralır"): 29 Eyl tarihli bir dizinin 6 kelimelik slug'ından tek bir kelime
    sitenin 102 sayfasının 87'sinin görünür metninde geçiyordu ve beş günlüğün basımını durduruyordu (yanlış alarm).
    İlk daraltma (fe057be6) tek kelimeyi ve 2-4 kelimelik parçaları tümden bırakmıştı (denetçi ölçtü: gizli adın ayırt edici
    tek kelimesi ve parçaları geçiyordu). Şef kararı (1 Eki 21:4x): sıradan kelime elle listelenmez, kamu_kelimeleri() ölçer."""
    kamu = kamu_metni() if kamu is None else kamu                    # " katlanmış metin " (kelime kümesi değil)
    kelime = set(kamu.split())
    g, tek = set(), set()
    for d in dizinler:
        # Tam ad iğnesi en az 6 karakter (katlanmış): "_fis" → "fis", "fişiyle" kelimesinde yanlış alarm verirdi.
        # 5 Eki: alt dizin adı "robots" (yayın klasörünün kopyası, iki kayıt dizininde) sitenin kendi kelimesi, ad değil; beş günlüğün
        #   basımını durduruyordu. 6 Eki (#145 denetçi ◐): muafiyet YALNIZ ALT_DIZIN_KAMU'daki adlara; kamuda geçen öteki alt dizin
        #   adları (bugünkü diskte 29 ad) iğne kalır. Kayıt dizininin kendi tam adı her zaman iğne.
        g |= {x for x in [d.name] + [y.name for y in d.iterdir() if y.is_dir() and not _alt_dizin_kamu(y.name, kelime)]
              if len(katla(x)) >= 6}
        if not d.name.startswith("_"):
            g.add(urllib.parse.quote(d.name, safe=""))                # URL-kodlu tam ad
            k = katla(re.sub(r"^\d{8}-\d{4,6}-?", "", d.name)).split()
            g |= {p for p in (" ".join(k[i:j]) for i in range(len(k)) for j in range(i + 2, len(k) + 1))
                  if p not in kamu}                                   # 2+ kelimelik ardışık parça (kapıyla aynı alt dize ölçüsü)
            tek |= slug_kelimeleri(d.name) - kelime                   # ayırt edici tek kelime (kamu metninde yok)
    return g | {KelimeIgne(w) for w in tek if w not in g}             # alt dize + IGNE_ISTISNA (şef kararı 4); çakışmada düz kalır


def sina_igne():
    """Sentetik yol (gerçek kayıttan türetilmez): tam yol / tam slug / 2-4 kelimelik parça / URL-kodlu / büyük harf /
    ayırt edici tek kelime → KALDI · kamu metninde geçen tek kelime ve ayrık kelimeler → GEÇER. Kamu kelimeleri GERÇEK
    sayfalardan ölçülür; sentetik addaki sıradan kelimelerin orada olduğu da sınanır (ölçüm boş dönerse sınama düşer)."""
    import tempfile
    kamu = kamu_metni()
    # kamuda tek tek VAR, ardışık parça olarak YOK (ölçülür). 2 Eki: "kaynak robot" · "robot olcum" main'in yeni sayfalarıyla
    # kamu metnine alt dize olarak girdi (ön koşul 3 düştü) → sıra ölçülerek değişti.
    sirali = ["sayfa", "kaynak", "dosya", "robot"]
    ayirt = "qzvarnokel"                                              # hiçbir sayfada olmayan uydurma kelime
    ad = "20990101-0000-%s-%s" % (ayirt, "-".join(sirali))            # slug: 5 kelime
    tr_ad = "şiğdörnek"                                              # Türkçe harfli uydurma ad kelimesi (Ş8)
    kamu_alt = "kaynaklar"                                           # kamuda kelime (ölçülür), muafiyet listesinde yok
    with tempfile.TemporaryDirectory() as t:
        d = pathlib.Path(t) / ad
        d.mkdir()
        (d / "robots").mkdir()                                        # 5 Eki: kamu kelimesi alt dizin adı (yayın kopyası) iğne değil
        (d / "qzalttakim").mkdir()                                    # kamuda olmayan alt dizin adı iğne kalır
        (d / kamu_alt).mkdir()                                        # 6 Eki: kamu kelimesi ama ALT_DIZIN_KAMU'da değil → iğne kalır
        d2 = pathlib.Path(t) / ("20990101-0001-%s" % tr_ad)
        d2.mkdir()
        g = _ortak_gizli(pathlib.Path(t), [d, d2], kamu)
    jeton = "zq7vkx"                                                 # düz (alt dize) sınıfı temsilcisi: sha/dal/jeton türü
    g = _ekle(g, {jeton})
    # Sentetik istisna listesi (gerçek liste sınamada kullanılmaz; gerçek kelime basılmaz). İçinde ad kelimesi geçen bir "kamu" kelimesi.
    liste_kelime = "superqzvarnokeller"
    SENTETIK = {_kelime_ozu(liste_kelime): ("sentetik", ("-",))}
    def yakalar(metin, igneler=None, istisna=None):
        samanlik = " " + katla(metin) + " "
        return any(_igne_var(x, samanlik, SENTETIK if istisna is None else istisna)
                   for x in (g if igneler is None else igneler))
    kelime = set(kamu.split())
    onkosul = [("alt dizin adı 'robots' kamu metninde kelime", "robots" in kelime),
               ("alt dizin adı 'qzalttakim' kamu metninde yok", "qzalttakim" not in kamu),
               ("alt dizin adı '%s' kamu metninde kelime, ALT_DIZIN_KAMU'da yok" % kamu_alt,
                kamu_alt in kelime and kamu_alt not in ALT_DIZIN_KAMU),
               ("ALT_DIZIN_KAMU yalnız 'robots'", ALT_DIZIN_KAMU == {"robots"}),
               ("sıradan kelimeler kamu metninde ölçüldü", all(w in kelime for w in sirali)),
               ("uydurma kelime kamu metninde yok", ayirt not in kamu),
               ("2-4 kelimelik sıradan parçalar kamu metninde aynen yok", not any(" ".join(sirali[i:j]) in kamu
                                                                  for i in range(4) for j in range(i + 2, 5)))]
    durumlar = [("tam ad", "kayıt: " + ad, True), ("tam slug", "iş %s-%s bitti" % (ayirt, "-".join(sirali)), True),
                ("URL-kodlu", "/k/" + urllib.parse.quote(ad, safe=""), True), ("büyük harf", ad.upper(), True),
                ("2 kelime parça", "bu Sayfa_Kaynak satırı", True), ("3 kelime parça", "kaynak dosya robot", True),
                ("4 kelime parça", "sayfa-kaynak-dosya-robot", True), ("ayırt edici tek kelime", "Qzvarnokel geçti", True),
                ("sıradan tek kelime", "bu sayfada bir kaynak var", False),
                ("sıradan kelimeler ayrık", "robot bu sayfada kaynak gösterdi, dosya ayrı", False),
                # Şef kararı 4 (2 Eki): slug tek kelimesi ALT DİZE + elle istisna listesi; öteki iğneler alt dize, istisnasız.
                ("Ş1 ad kelimesi tek başına", "teklif Qzvarnokel için hazır", True),
                ("Ş3 jeton türü iğne başka kelimenin içinde", "aazq7vkxbb", True),
                ("Ş4 ad kelimesi kesme işaretli Türkçe ekle", "Qzvarnokel'nin teklifi", True),
                ("Ş5a kesme işaretsiz ek (-s)", "Qzvarnokels teklifi", True),
                ("Ş5b kesme işaretsiz ek (-lar)", "Qzvarnokellar geldi", True),
                ("Ş5c kesme işaretsiz ek (-de)", "Qzvarnokelde görüşüldü", True),
                ("Ş6 rakama bitişik", "kod qzvarnokel34 kayıtta", True),
                ("Ş7a bitişik yazım", "QzvarnokelKafe açıldı", True),
                ("Ş7b alan adı", "https://qzvarnokelkafe.com", True),
                ("Ş8 Türkçe harfli ad, büyük harf (İ/Ş/Ğ/Ö)", "ŞİĞDÖRNEK ile görüşme", True),
                ("Ş9 listedeki kamu kelimesinin içinde", "süperqzvarnokeller dizisi", False),
                ("Ş10 listede olmayan kelimenin içinde", "megaqzvarnokelix dizisi", True),
                ("Ş9+Ş1 aynı metinde liste kelimesi + ad tek başına", "süperqzvarnokeller ve Qzvarnokel", True),
                ("alt dizin adı kamuda yok", "çıktı qzalttakim içinde", True),
                ("alt dizin adı kamu kelimesi, muafiyet listesinde", "robots sayfasında bir satır", False),
                ("alt dizin adı kamu kelimesi, listede yok → iğne", "çıktı %s içinde" % kamu_alt.capitalize(), True)]
    # Çakışma: aynı değer hem slug tek kelimesi hem düz iğne → düz (alt dize) kazanır.
    cakisma = _ekle(g, {ayirt})
    onkosul += [("ad kelimesi KelimeIgne sınıfında", any(isinstance(x, KelimeIgne) and x == ayirt for x in g)),
                ("Türkçe harfli ad katlanıp KelimeIgne oldu", any(isinstance(x, KelimeIgne) and x == katla(tr_ad) for x in g)),
                ("çakışmada düz iğne kazanır (liste kelimesinin içinde de DURUR)", yakalar("süperqzvarnokeller", cakisma)),
                ("sentetik liste kelimesi kamu metninde yok", liste_kelime not in kamu)]
    # Gerçek IGNE_ISTISNA bayat olmasın: her satırın kaynak dosya:satır/sembolünde o kelime TAM kelime olarak durur (kelime basılmaz).
    for oz, (gerekce, kaynaklar) in IGNE_ISTISNA.items():
        for ks in kaynaklar:
            onkosul.append(("istisna %s… kaynağında tam kelime: %s" % (oz[:6], ks), _istisna_kaynak_var(oz, ks)))
    hata = 0
    for adi, ok in onkosul:
        hata += not ok
        print(("✓ " if ok else "✗ ") + adi)
    for adi, metin, beklenen in durumlar:
        ok = yakalar(metin) == beklenen
        hata += not ok
        print(("✓ " if ok else "✗ ") + adi + ": " + ("KALDI" if yakalar(metin) else "GEÇER"))
    n = len(onkosul) + len(durumlar)
    print("iğne sınaması: %d/%d" % (n - hata, n))
    if hata:
        raise SystemExit(1)


# ——— Okuyucular: her biri {satirlar, sayi, gizli, kirmizi, an} döndürür ————————————————————————
def oku_organizasyon():
    kayit = kur_kosu.oku()                                     # KosuDurdu: kaynak yoksa durur
    kok, dizinler = _dizinler("organizasyon")
    satirlar = []
    for d in kayit:
        if d["hukum"] not in IZINLI_HUKUM["organizasyon"]:
            raise LogDurdu("bilinmeyen hüküm: %r" % d["hukum"])
        z = re.match(r"^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)", d["zaman"])
        if not z:
            raise LogDurdu("zaman biçimi: %r" % d["zaman"])
        if d["pr"] in (None, ""):                                  # PR'sız denetim (pr=null/boş): numara basılmaz (kur_kosu ile aynı)
            tur = ("numarasız bir değişiklik fişiyle karşılaştırıldı", "an unnumbered change checked against its brief")
        else:
            pr = int(d["pr"])
            tur = ("%d numaralı değişiklik fişiyle karşılaştırıldı" % pr, "change %d checked against its brief" % pr)
        satirlar.append(dict(_satir(z.group(1), z.group(2), tur, d["hukum"]), _sira=d["zaman"]))
    gizli = _ekle(_ortak_gizli(kok, dizinler), {d["_dal"] for d in kayit if d["_dal"]} | {d["_sha"] for d in kayit if d["_sha"]})
    modeller = sorted({json.loads(f.read_text(encoding="utf-8")).get("model", "") for f in kok.glob("*/hukum.json")} - {""})
    ornek = kayit[-1]
    kirmizi = [("dal adı", ornek["_dal"]), ("sha", ornek["_sha"]), ("dizin adı", ornek["_dizin"])] + \
              [("model adı", x) for x in modeller[:1]]
    dag = kur_kosu.dagilim(kayit)
    return {"satirlar": satirlar, "sayi": {"toplam": len(kayit), "dagilim": dag}, "gizli": gizli,
            "kirmizi": kirmizi, "an": max(d["zaman"] for d in kayit)[:16].replace("T", " ")}


def site_hukum(metin):
    """rapor.md → ('gecti'|'kaldi', None) · (None, NOT_BICIMSIZ) · (None, NOT_HUKUMSUZ). Çelişki = biçimsiz."""
    bulunan = {("kaldi" if x.group(1)[:2] in ("KA", "ka", "Ka") else "gecti") for kal in HUKUM_KALIP for x in kal.finditer(metin)}
    if len(bulunan) == 1:
        return bulunan.pop(), None
    return None, (NOT_BICIMSIZ if (bulunan or HUKUM_IZI.search(metin)) else NOT_HUKUMSUZ)

def oku_site():
    kok, dizinler = _dizinler("site")
    satirlar, serbest = [], []
    # Tek koşu tanımı (README "Tek koşu tanımı", kur_ortak.kosu_sayisi): aynı zaman damgalı dizinler TEK koşudur, "_" arşivi
    # sayılmaz. PR #47 2. tur (denetçi bulgu 3): burada her dizin bir satırdı; bir koşunun dört kanıt dizini (…-093135-ipucu-*)
    # /robots/site/log'u 125, / ile /robots'u 122 dedirtti. Aynı anda basılan sayfalarda da ayrışıyordu (ölçüldü 10:23: 134 · 127).
    # Satır, damganın görev metni olan ilk dizininden (yoksa ilk dizinden) okunur.
    gruplar = {}
    for d in dizinler:
        if d.name.startswith("_"):
            continue
        dm = _damga(d.name)
        if not dm:
            raise LogDurdu("site: zaman damgasız kayıt dizini (sınıflanamıyor); BASILMADI")
        gruplar.setdefault(_grup(d, dm), []).append(d)
    for dm, ds in gruplar.items():
        d = next((x for x in ds if (x/"gorev.txt").is_file()), ds[0])
        gorev = d/"gorev.txt"
        if gorev.is_file():
            ilk = gorev.read_text(encoding="utf-8").split("\n", 1)[0]
            serbest.append(ilk)
            tur = next((t for rx, t in SITE_TUR if rx.search(ilk)), SITE_TUR_YOK)
        else:
            tur = SITE_GOREVSIZ
        rapor = d/"rapor.md"
        h, n = site_hukum(rapor.read_text(encoding="utf-8")) if rapor.is_file() else (None, NOT_HUKUMSUZ)
        satirlar.append(dict(_satir(dm[0], dm[1], tur, h, [n] if n else []), _sira=dm[2]))
    if not satirlar:
        raise LogDurdu("site: koşu 0; BASILMADI")
    sayac = {}
    for s in satirlar:
        sayac[s["tur"]] = sayac.get(s["tur"], 0) + 1
    hk = {"gecti": sum(s["hukum"] == "gecti" for s in satirlar), "kaldi": sum(s["hukum"] == "kaldi" for s in satirlar),
          "bicimsiz": sum(NOT_BICIMSIZ in s["notlar"] for s in satirlar), "yok": sum(NOT_HUKUMSUZ in s["notlar"] for s in satirlar)}
    yolu = next((x for x in serbest if YASAK_EK.search(x)), None)
    kirmizi = [("görev serbest metni", serbest[-1])] + ([("görev metnindeki yol/adres", yolu)] if yolu else []) + \
              [("dizin adı", dizinler[-1].name)]
    return {"satirlar": satirlar, "sayi": {"toplam": len(satirlar), "tur": sayac, "hukum": hk},
            "gizli": _ortak_gizli(kok, dizinler), "kirmizi": kirmizi, "an": max(s["_sira"] for s in satirlar)}


def oku_satis():
    kok, dizinler = _dizinler("satis")
    karne = kur_karne.veri()                                   # KarneDurdu: belirsizse durur
    gruplar = {}
    for d in dizinler:
        if d.name.startswith("_"):                             # _eski* atlanır
            continue
        dm = _damga(d.name)
        if not dm:
            raise LogDurdu("satis: zaman damgasız kayıt dizini; BASILMADI")
        sonek = d.name[len(dm[2]):].lstrip("-")
        tur_anahtar = sonek.split("-", 1)[0] if sonek else ""
        gruplar.setdefault(_grup(d, dm), []).append(tur_anahtar if tur_anahtar in SATIS_TUR else ("?" if sonek else ""))
    satirlar, tanimsiz = [], 0
    kullanilan_karne = 0
    for (gun, saat, sira), turler in gruplar.items():
        tipli = [t for t in turler if t]                       # çıplak dizin = aynı damgalı çıktının koşu kaydı
        tanimsiz += sum(t == "?" for t in tipli)
        tipli = [t for t in tipli if t != "?"]
        if not tipli:
            tur = KOSU_CIKTISIZ
        else:
            if len(set(tipli)) != 1:
                raise LogDurdu("satis: aynı damgada iki iş türü; hangisi olduğu belirsiz, BASILMADI")
            tr, en = SATIS_TUR[tipli[0]]
            tur = (tr, en) if len(tipli) == 1 else ("%s · %d çıktı" % (tr, len(tipli)), "%s · %d outputs" % (en, len(tipli)))
        kk = []
        if tipli and tipli[0] == "karne":
            kk = [x for x in karne if x["gun"] == gun and x["zaman"] == saat]
            if len(kk) != len(tipli):
                raise LogDurdu("satis: karne dizini %d, karne verisi %d; eşleşmiyor, BASILMADI" % (len(tipli), len(kk)))
            kullanilan_karne += len(kk)
        satirlar.append(dict(_satir(gun, saat, tur, karne=kk), _sira=sira, _tur=(tipli[0] if tipli else "kosu"), _cikti=len(tipli)))
    if kullanilan_karne != len(karne):
        raise LogDurdu("satis: %d karnenin %d'i bir koşuya bağlanamadı; BASILMADI" % (len(karne), len(karne) - kullanilan_karne))
    gizli = _ekle(_ortak_gizli(kok, dizinler), kur_karne.gizli_kelimeler(kur_karne.kaynaklar()))
    girdi_adlari = set()
    for f in kok.glob("*/girdi.json"):
        d = json.loads(f.read_text(encoding="utf-8"))
        for a in ("isletme", "kisi"):                          # unvan = rol ("işletme sahibi"), ad değil
            for x in _degerler(d, a):
                girdi_adlari |= set(_parcalar(x))
    girdi_adlari -= GENEL_KELIME
    gizli -= GENEL_KELIME
    gizli = _ekle(gizli, {x for x in girdi_adlari if x and x not in kur_karne.MARKA})
    sayac = {}                                                 # çıktı türüne göre ÇIKTI sayısı (karne 3 = 3 karne)
    for s in satirlar:
        if s["_cikti"]:
            sayac[s["_tur"]] = sayac.get(s["_tur"], 0) + s["_cikti"]
    ornek_karne = next(d for d in dizinler if "-karne-" in d.name)
    kirmizi = [("slug kelimesi", sorted(slug_kelimeleri(ornek_karne.name))[0]), ("dizin adı", ornek_karne.name),
               ("işletme adı (girdi)", sorted(girdi_adlari - kur_karne.MARKA, key=len)[-1])]
    notlar_dosyasi = [f for f in kur_karne.kaynaklar() if f.parent.name != ornek_karne.name and f.name != "karne.json"]
    kisiler = sorted(x for f in notlar_dosyasi for x in _degerler(json.loads(f.read_text(encoding="utf-8")), "kisi"))
    if kisiler:
        kirmizi.append(("kişi adı (karne notu)", kisiler[0]))
    return {"satirlar": satirlar, "sayi": {"toplam": len(satirlar), "tur": sayac, "karne": len(karne),
            "kurgusal": sum(x["kurgusal"] for x in karne), "dizin": sum(1 for d in dizinler if not d.name.startswith("_")),
            "cikti": sum(s["_cikti"] for s in satirlar), "tanimsiz": tanimsiz,
            "ciktisiz": sum(1 for s in satirlar if not s["_cikti"])},
            "gizli": gizli, "kirmizi": kirmizi, "an": max(s["_sira"] for s in satirlar)}


def _musteri(sonek):
    """geo-<slug> sonekinden müşteri anahtarı: "geo-"dan sonraki İLK parça (aynı müşterinin ek koşusu "geo-<ad>-motorlar"
    ayrı müşteri sayılmaz). Recla'nın kendi sitesi (MARKA) ve geo dışı sonek → None."""
    if not sonek.startswith("geo-"):
        return None
    m = sonek[4:].split("-")[0]
    return None if m in kur_karne.MARKA or m in GEO_IS else m

# geo-<iş>: müşteri değil, GEO işinin kendisi. 28 Eyl (#99): "20260928-geo-system-builder-v1" GEO sistem kurma koşusu; önce
# "system" adında müşteri sayılıyor, adı gizli iğne oluyor ve kurulum günlüğü "sy…(6 harf)" ile duruyordu.
GEO_IS = {"system"}

def vaka_eslemesi(adlar, slug_tablosu=None, depo=None):
    """{müşteri anahtarı: vaka adresi}. Kaynak AÇIK sözlük (kur_vaka.SLUG): maskeli kayıt deseni hangi kayıt dizinine
    uyuyorsa o dizinin müşterisi o vakanındır. Vaka sayfası depoda basılı değilse eşleme yok (ölü bağlantı basılmaz).
    Sözlükte olmayan müşteri → eşlemede yok: satırı basılır, bağlantısız. Belirsizlik = DUR (yanlış vakaya bağlantı = yalan
    kanıt): bir vaka desenine iki müşteri uyuyorsa ya da bir müşteriye iki vaka düşüyorsa."""
    slug_tablosu = VAKA_SLUG if slug_tablosu is None else slug_tablosu
    depo = pathlib.Path(VAKA_DEPO if depo is None else depo)
    es = {}
    for kayit, vslug in slug_tablosu.items():
        if not (depo/"vaka"/vslug/"index.html").is_file():
            continue
        desen = re.compile("^" + r"[^\s/`]+".join(re.escape(p) for p in kayit.split(kur_vaka.MASKE)) + "$")
        uyan = {_musteri(a[len(_damga(a)[2]):].lstrip("-")) for a in adlar if _damga(a) and desen.match(a)} - {None}
        if len(uyan) > 1:
            raise LogDurdu("kurulum: bir vaka desenine %d ayrı müşteri koşusu uyuyor; vaka eşlemesi belirsiz, BASILMADI" % len(uyan))
        for m_ in uyan:
            es.setdefault(m_, set()).add("/vaka/" + vslug)
    iki = [m_ for m_, v in es.items() if len(v) > 1]
    if iki:
        raise LogDurdu("kurulum: aynı müşteri koşusuna %d ayrı vaka düşüyor; vaka eşlemesi belirsiz, BASILMADI" % len(es[iki[0]]))
    return {m_: v.pop() for m_, v in es.items()}

def oku_kurulum():
    kok, dizinler = _dizinler("kurulum")
    gruplar = {}
    for d in dizinler:
        if d.name.startswith("_"):
            continue
        dm = _damga(d.name)
        if not dm:
            raise LogDurdu("kurulum: zaman damgasız kayıt dizini; BASILMADI")
        sonek = d.name[len(dm[2]):].lstrip("-")
        gruplar.setdefault(_grup(d, dm), []).append(sonek)
    # geo-<slug>: slug "recla" = Recla'nın kendi sitesi; başka slug = müşteri. Vaka bağlantısı yalnız vaka_eslemesi'nden
    # (açık sözlük); vakası olmayan müşteri koşusu satır olur, sayılır, bağlantısı yoktur, adı basılmaz.
    esleme = vaka_eslemesi([d.name for d in dizinler if not d.name.startswith("_")])
    musteriler = {m_ for ss in gruplar.values() for s in ss for m_ in [_musteri(s)] if m_}
    satirlar = []
    for (gun, saat, sira), sonekler in gruplar.items():
        geo = sorted((s for s in sonekler if s.startswith("geo-")), key=lambda s: _musteri(s) is not None)
        if geo:
            notlar = [GEO_KENDI if _musteri(s) is None else GEO_MUSTERI if _musteri(s) in esleme else GEO_VAKASIZ for s in geo]
            baglar = {esleme[_musteri(s)] for s in geo if _musteri(s) in esleme}
            if len(baglar) > 1:
                raise LogDurdu("kurulum: aynı koşuda %d ayrı vaka; hangisine bağlanacağı belirsiz, BASILMADI" % len(baglar))
            tur = GEO if len(geo) == 1 else ("%s · %d hedef" % (GEO[0], len(geo)), "%s · %d targets" % (GEO[1], len(geo)))
            satirlar.append(dict(_satir(gun, saat, tur, notlar=notlar, bag=(baglar.pop() if baglar else None)), _sira=sira, _tur="geo"))
        else:
            satirlar.append(dict(_satir(gun, saat, KOSU), _sira=sira, _tur="kosu"))
    gizli = _ekle(_ortak_gizli(kok, dizinler), musteriler)
    alan = set()
    for f in kok.glob("*/girdi.json"):
        d = json.loads(f.read_text(encoding="utf-8"))
        for a in ("isletme", "alan_adi", "site"):
            for x in _degerler(d, a):
                if katla(x) not in {"recla", "recla app", "https recla app"}:
                    alan.add(x); gizli = _ekle(gizli, set(_parcalar(x)) - kur_karne.MARKA)
    # Kırmızı: HER müşterinin slug'ı ve dizin adı (vakalı da vakasız da sayfada 0 olmalı) + girdideki alan adı.
    # (Önceki satır "[..] + [..] if alan else []" diye ayrışıyordu: alan yoksa kırmızı listesi tümden boş kalıyordu.)
    kirmizi = [("müşteri slug kelimesi", m_) for m_ in sorted(musteriler)] + \
              [("dizin adı", d.name) for d in dizinler if _musteri(d.name[len(_damga(d.name)[2]):].lstrip("-") if _damga(d.name) else "")] + \
              ([("müşteri alan adı", sorted(alan)[0])] if alan else [])
    geo_s = [s for s in satirlar if s["_tur"] == "geo"]
    return {"satirlar": satirlar, "sayi": {"toplam": len(satirlar), "geo": len(geo_s),
            "musteri": len(musteriler), "vakali": len(set(esleme) & musteriler),
            "vakasiz_satir": sum(GEO_VAKASIZ in s["notlar"] for s in geo_s),
            "dizin": sum(1 for d in dizinler if not d.name.startswith("_"))},
            "gizli": gizli, "kirmizi": kirmizi, "an": max(s["_sira"] for s in satirlar)}


ZAMAN_ALANI = re.compile(r"^(zaman|tarih|damga|olcum_damgasi|baslangic|bitis|time|date|timestamp)$", re.I)

def _acik_zaman(o):
    """olcum.json'da AÇIK bir zaman alanı (ISO tarih) varsa ilkini döndür; yoksa None."""
    if isinstance(o, dict):
        for k_, v in o.items():
            if ZAMAN_ALANI.match(k_) and isinstance(v, str) and re.match(r"^\d{4}-\d\d-\d\dT\d\d:\d\d", v):
                return v
            r = _acik_zaman(v)
            if r: return r
    elif isinstance(o, list):
        for x in o:
            r = _acik_zaman(x)
            if r: return r
    return None

def oku_musteri_bulma():
    kok, dizinler = _dizinler("musteri-bulma")
    satirlar, zamanli = [], 0
    for d in dizinler:
        if d.name.startswith("_"):
            continue
        # Lead verisi (leads.csv, defter.json) HİÇ açılmaz. Yalnız olcum.json'da açık zaman alanı aranır.
        z = None
        if (d/"olcum.json").is_file():
            z = _acik_zaman(json.loads((d/"olcum.json").read_text(encoding="utf-8")))
        if z:
            zamanli += 1
            satirlar.append(dict(_satir(z[:10], z[11:16], MB_TUR), _sira=z))
        else:
            satirlar.append(dict(_satir(None, None, MB_TUR), _sira=""))
    if not satirlar:
        raise LogDurdu("musteri-bulma: koşu 0; BASILMADI")
    adlar = [d.name for d in dizinler if not d.name.startswith("_")]
    slug = sorted(set().union(*[slug_kelimeleri(a) for a in adlar]) - GENEL_KELIME)
    kirmizi = [("dizin adı", adlar[-1])] + [("slug kelimesi", slug[-1])] if slug else [("dizin adı", adlar[-1])]
    kirmizi += [("e-posta (lead biçimi)", "aday@ornek-isletme.com.tr"), ("telefon (lead biçimi)", "0216 555 12 34")]
    return {"satirlar": satirlar, "sayi": {"toplam": len(satirlar), "zamanli": zamanli},
            "gizli": _ortak_gizli(kok, dizinler), "kirmizi": kirmizi, "an": None}


OKU = {"organizasyon": oku_organizasyon, "site": oku_site, "satis": oku_satis,
       "kurulum": oku_kurulum, "musteri-bulma": oku_musteri_bulma}
O.kume_kapisi("kur_log", OKU=OKU)


# ——— Sayfa ——————————————————————————————————————————————————————————————————————————————
LOG_CSS = """
.iz{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;color:var(--soluk);margin:-14px 0 22px}
.iz a{color:var(--soluk);text-underline-offset:2px}
.iz [aria-current]{color:var(--murekkep);font-weight:600}
.log-bas h1{margin-bottom:12px}
.log-sayi{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:14px;font-size:13.5px;color:var(--soluk)}
.log-sayi .rozetli{font-size:11.5px}
.log-liste{list-style:none;margin:0;padding:4px 16px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);font-size:14.5px;line-height:1.45}
.log-liste > li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:baseline;padding:10px 0;border-top:1px solid var(--cizgi)}
.log-liste > li:first-child{border-top:0}
.log-liste time,.log-liste .saatsiz{font-family:var(--mono);font-size:12.5px;color:var(--soluk);font-variant-numeric:tabular-nums;white-space:nowrap}
.log-liste .tur{min-width:0;overflow-wrap:anywhere}
.log-liste .hukum{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-radius:6px;padding:2px 6px;white-space:nowrap;font-style:normal}
.log-liste .ek{grid-column:1/-1;min-width:0;font-size:13px;color:var(--soluk);display:grid;gap:4px}
.log-liste .ek a{color:var(--murekkep);font-weight:600;text-underline-offset:2px}
.karne{margin-top:6px;padding:12px;border:1px solid var(--cizgi);border-radius:16px;display:grid;gap:8px}
.karne-ust{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;color:var(--murekkep);font-size:13.5px}
.karne-ust b{font-variant-numeric:tabular-nums}
.cubuklar{list-style:none;margin:0;padding:0;display:grid;gap:7px}
.cubuklar li{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:3px 8px;align-items:center;font-size:12px}
.cubuklar .c-ad{letter-spacing:.04em;overflow-wrap:anywhere}
.cubuklar .c-yuzde{font-variant-numeric:tabular-nums;color:var(--murekkep);font-weight:600}
.cubuklar .c-iz{grid-column:1/-1;height:6px;border-radius:99px;background:var(--cip);overflow:hidden}
.cubuklar .c-iz i{display:block;height:100%;width:var(--y);background:var(--soluk);border-radius:99px}
.log-not .duz + .duz{margin-top:10px}
"""

def _yuzde(x, en=False):
    s = ("%.1f" % x).rstrip("0").rstrip(".")
    return (s + "%") if en else ("%" + s.replace(".", ","))

def _tarih(gun, en=False):
    y, a, g = int(gun[:4]), int(gun[5:7]), int(gun[8:10])
    return ("%d %s %d" % (g, O._AY_EN[a], y)) if en else ("%d %s %d" % (g, O._AY[a], y))

def _an(an):
    """'2026-09-22 20:22' ya da '20260922-202235' → ('22 Eyl 20:22', 'Sep 22, 20:22')."""
    z = re.match(r"^(\d{4})-?(\d\d)-?(\d\d)[ T-](\d\d):?(\d\d)", an or "")
    if not z:
        return None
    a, g, hm = int(z.group(2)), int(z.group(3)), "%s:%s" % z.group(4, 5)
    return "%d %s %s" % (g, O._AY_KISA[a], hm), "%s %d, %s" % (O._AY_KISA_EN[a], g, hm)

def _yapi_kapisi(ad, v):
    """① YAPI: basılacak her alan sabit listeden (ya da sayı). Serbest metin yasak iz taşımasa da durur."""
    for s in v["satirlar"]:
        if s["gun"] is not None and not re.match(r"^\d{4}-\d\d-\d\d$", s["gun"]):
            raise LogDurdu("%s: gün biçimi dışı değer basılacaktı" % ad)
        if s["saat"] is not None and not re.match(r"^\d\d:\d\d$", s["saat"]):
            raise LogDurdu("%s: saat biçimi dışı değer basılacaktı" % ad)
        if not any(rx.match(s["tur"][0]) for rx in IZINLI_TUR[ad]):
            raise LogDurdu("%s: sözlük dışı iş türü basılacaktı (serbest metin?): %s" % (ad, maske(katla(s["tur"][0]))))
        if s["hukum"] is not None and s["hukum"] not in IZINLI_HUKUM[ad]:
            raise LogDurdu("%s: sözlük dışı hüküm basılacaktı" % ad)
        if any(tuple(n) not in IZINLI_NOT for n in s["notlar"]):
            raise LogDurdu("%s: sözlük dışı not basılacaktı" % ad)
        if s["bag"] is not None and s["bag"] not in IC_BAG:
            raise LogDurdu("%s: iç bağlantı listesinde olmayan adres basılacaktı" % ad)
        if s["karne"] and ad != "satis":
            raise LogDurdu("%s: karne yalnız satış sayfasında basılır" % ad)
        if s["karne"]:
            kur_karne._yapi(s["karne"])

def _metin(doc, m):
    """Kapının taradığı METİN: <main> içindeki görünür TR yazı (marka başlığı, imza, ders çipi ve etiketler
    hariç) + EN sözlüğünün tamamı + <title> + description. Etiket öznitelikleri (href dahil) taranmaz."""
    govde = doc.split('<main class="sayfa">', 1)[-1].split("</main>", 1)[0]
    govde = re.sub(r'<header class="ust[^"]*">.*?</header>', " ", govde, flags=re.S)
    govde = re.sub(r'<p class="imza">.*?</p>', " ", govde, flags=re.S)
    govde = re.sub(r'<code class="k">[^<]*</code>', " ", govde)
    duz = lambda h: html.unescape(re.sub(r"<[^>]+>", " ", h))
    bas = re.search(r"<title>(.*?)</title>", doc, re.S)
    ac = re.search(r'<meta name="description" content="([^"]*)"', doc)
    return " \n".join([duz(govde), " \n".join(duz(x) for x in m.en.values()),
                       html.unescape(bas.group(1) if bas else ""), html.unescape(ac.group(1) if ac else "")])

def _metin_kapisi(ad, doc, m, gizli):
    """② METİN: yasak kalıp · em dash · yasak kelime · gizli iğne (dizin, slug, dal, sha, ad) · dış bağlantı."""
    metin = _metin(doc, m)
    temiz = metin.replace("recla.app", " ")                   # sitenin kendi adı yol izinde: izinli iç adres
    # "Recla" sitenin kendi persona adı (her sayfanın başlığında, /robots "Üstteki iki rol"). Tam ifade izinli;
    # tek başına model adı ("claude", "opus" …) yine yasak (öz-denetim 2. tur Y4: aynı rol üç yüzeyde üç adla anılıyordu).
    temiz = re.sub(r"(?i)reader claude", " ", temiz)
    for rx in (kur_kosu.YASAK, YASAK_EK, SHA):
        x = rx.search(temiz)
        if x:
            raise LogDurdu("%s: beyaz liste dışı iz basılacaktı: %s" % (ad, maske(x.group(0))))
    if "—" in metin:
        raise LogDurdu("%s: sayfa metninde em dash var" % ad)
    x = YASAK_KELIME.search(metin)
    if x:
        raise LogDurdu("%s: yasak düğme kelimesi: %r" % (ad, x.group(0)))
    # Kalıcı koşular bölümü (sayfa.log_bolumu) kayıttan basılır: başlıkları kalici.py'de ve sayfa.kosu_html'de TEK AD KURALIYLA
    # maskelenir (#139 4. tur). Bu bölgede tek kelime iğneler (KelimeIgne) ad değildir ("önizleme" · "Lead" alt dize ile ████ oluyordu);
    # bölge AD KURALI + düz iğnelerle (dizin · slug parçası · URL-kodlu · sha) taranır. Bölge dışı metin eski kuralla.
    bolge = [html.unescape(re.sub(r"<[^>]+>", " ", p)) for p in KALICI_KOSU.findall(doc)]
    samanlik = " " + katla(_metin(KALICI_KOSU.sub(" ", doc), m) if bolge else metin) + " "
    for g in sorted(gizli, key=len, reverse=True):
        if _igne_var(g, samanlik):
            raise LogDurdu("%s: kayıttan gizli bir değer (dizin/slug/dal/sha/ad) basılacaktı: %s" % (ad, maske(katla(g))))
    if bolge:
        bsam = " " + katla(" ".join(bolge)) + " "
        # düz iğnenin tek kelime olanı (alt dizin adı "uretim" gibi) burada sıradan kelimedir; çok parçalı olan (yol · slug · sha) TAM
        # kelime dizisi olarak taranır (alt dize "lead i" → "lead işletme" sıradan metni durduruyordu)
        g = next((g for g in gizli if not isinstance(g, KelimeIgne) and len(katla(g).split()) > 1
                  and " %s " % " ".join(katla(g).split()) in bsam), None)
        if g:
            raise LogDurdu("%s: kalıcı koşu bölümünde gizli bir değer (dizin/slug/dal/sha) basılacaktı: %s" % (ad, maske(katla(g))))
        x = next((x for b in bolge for x in ad_metin_sorunlari(b)), None)
        if x:
            raise LogDurdu("%s: kalıcı koşu bölümünde %s" % (ad, x))
    govde = doc.split('<main class="sayfa">', 1)[-1].split("</main>", 1)[0]
    dis = [h for h in re.findall(r'href="([^"]*)"', govde) if h not in IC_BAG | _kalici_bag(ad)]
    if dis:
        raise LogDurdu("%s: iç bağlantı listesinde olmayan href: %s" % (ad, maske(dis[0])))
    return True


def _satir_html(m, s):
    S = m.s
    zaman = ('<time datetime="%sT%s">%s</time>' % (s["gun"], s["saat"], s["saat"]) if s["saat"]
             else '<span class="saatsiz">' + S(*SAAT_YOK) + "</span>")
    h = ""
    if s["hukum"]:
        tr, en, cls = HUKUM_ETIKET[s["hukum"]]
        h = '<i class="hukum %s">%s</i>' % (cls, S(tr, en))
    ek = []
    for n in s["notlar"]:
        if n == GEO_MUSTERI and s["bag"]:
            parca = n[0].split(" · "), n[1].split(" · ")
            ek.append("<span>" + S(parca[0][0], parca[1][0]) + ' · <a href="' + s["bag"] + '">'
                      + S(parca[0][1], parca[1][1]) + "</a></span>")
        else:
            ek.append("<span>" + S(*n) + "</span>")
    for i, x in enumerate(s["karne"], 1):
        if not x["kurgusal"]:                                  # gerçek görüşme: puan basılmaz (yayın kararı insanın)
            ek.append('<div class="karne"><p class="karne-ust">' + S(*GERCEK_KARNE) + "</p></div>")
            continue
        tr_c, en_c = CIKIS_ETIKET[x["cikis"]]
        bloklar = "".join(
            '<li><span class="c-ad">%s</span><span class="c-yuzde">%s</span>%s'
            '<span class="c-iz" aria-hidden="true"><i style="--y:%s%%"></i></span></li>'
            % (b["ad_kisa"], S(_yuzde(b["yuzde"]), _yuzde(b["yuzde"], True)), k(b["ders"]), ("%.1f" % b["yuzde"]).rstrip("0").rstrip("."))
            for b in x["bloklar"])
        ek.append('<div class="karne"><p class="karne-ust">'
                  + S("Karne %d: toplam <b>%s</b> · çıkış: %s" % (i, _yuzde(x["toplam_yuzde"]), tr_c),
                      "Scorecard %d: total <b>%s</b> · outcome: %s" % (i, _yuzde(x["toplam_yuzde"], True), en_c))
                  + " " + k("LG9ItYRy") + " " + rozet(m, *KURGUSAL) + "</p>"
                  + '<ul class="cubuklar">' + bloklar + "</ul></div>")
    return ("<li>" + zaman + '<span class="tur">' + S(*s["tur"]) + "</span>" + h
            + ('<div class="ek">' + "".join(ek) + "</div>" if ek else "") + "</li>")


def _liste(m, satirlar, ad):
    """Güne göre gruplu, en yeni üstte. Tarihsiz satırlar ayrı grupta, en altta."""
    S = m.s
    gunler = sorted({s["gun"] for s in satirlar if s["gun"]}, reverse=True)
    out = []
    for g in gunler + ([None] if any(s["gun"] is None for s in satirlar) else []):
        grup = sorted([s for s in satirlar if s["gun"] == g], key=lambda s: s["_sira"], reverse=True)
        n = len(grup)
        # Gün başlığı günlüğün KENDİ birimiyle (öz-denetim 9. tur c1: başlık "2 koşu" derken gün başlığı "2 kayıt" diyordu)
        btr, ben = O.kayit_birimi(ad)
        ben = ben[:-1] if n == 1 else ben
        if g:
            bas = S("%s · %d %s" % (_tarih(g), n, btr), "%s · %d %s" % (_tarih(g, True), n, ben))
        else:
            bas = S("Tarihi kayıtta yok · %d %s" % (n, btr), "Date not in the record · %d %s" % (n, ben))
        out.append('<section class="bolum"><h2 class="gozetim">' + bas + '</h2><ul class="log-liste">'
                   + "".join(_satir_html(m, s) for s in grup) + "</ul></section>")
    return "".join(out)


def _kadroda(ad):
    """Günlük "kadroda adlı robot olarak sayılır" der; bu söz kadro envanterinden ölçülür (/robots aynı envanterden sayar).
    Envanter robotu saymıyorsa ya da okunamıyorsa sayfa BASILMAZ (önce elle "üç robotluk kadroda sayılmaz" yazılıydı)."""
    if ad not in O.kadro_sayimi()["sayilan"]:
        raise SystemExit("kur_log: %s kadro envanterinin saydığı robotlarda yok; günlük 'kadroda sayılır' diyemez. BASILMADI" % ad)


def _sayilar(ad, m, v):
    """Başlık sayısı · açıklama cümlesi · sayı satırı · dürüstlük notu. Hepsi veriden; elle sayı yok."""
    S, n, sy = m.s, v["sayi"]["toplam"], v["sayi"]
    an = _an(v["an"])
    an_tr = " (%s)" % an[0] if an else ""
    an_en = " (%s)" % an[1] if an else ""
    ek = lambda x: sayi_iyelik(x)   # "N hükümden M'sı geçti": iyelik (36'sı), belirtme değil (36'yı)
    # Başlığın birimi tek kaynaktan (kur_ortak.KAYIT_BIRIM; 9. tur c1: beş dalda ayrı ayrı gömülüydü)
    h1 = ("%s · %d %s" % (AD[ad][2], n, O.kayit_birimi(ad)[0]),
          "%s · %d %s" % (AD[ad][3], n, O.kayit_birimi(ad)[1][:-1] if n == 1 else O.kayit_birimi(ad)[1]))   # EN tekil (11. tur)
    vekil = ("İş ortağı sonucu hâlâ sıfır: bu kayıtlar Recla'nın kendi işinde çalışan robotların vekil kanıtıdır.",
             "Client results are still zero: these records are proxy evidence from robots working on Recla's own work.")
    if ad == "organizasyon":
        d = sy["dagilim"]
        _kadroda(ad)
        ne = S("Recla'da bir robotun yaptığı her değişikliği, işi yapan robot değil lider robotun ayrı denetçisi verilen görevle karşılaştırır ve sonucunu yazar. Denetçi de kadroda adlı robot olarak sayılır; üst rol olarak lider robota bağlıdır. Bu sayfa o hükümlerin tamamı, en yenisi üstte.",
               "At Recla, every change a robot makes is checked against its brief by the lead robot's separate auditor, not by the robot that did the work, and the verdict is written down. The auditor is counted in the crew as a named robot too; it is a role above and reports to the lead robot. This page lists all of those verdicts, newest first.") + " " + k("ormd8kWA", "SJ9l98kf")
        sayi = (rozet(m, "%d hükümden %d'%s geçti%s" % (n, d["aligned"], ek(d["aligned"]), an_tr),
                      "%d of %d verdicts passed%s" % (d["aligned"], n, an_en), olcum=True)
                + "<span>" + S("%d saptı · %d eksik" % (d["drifted"], d["incomplete"]),
                               "%d drifted · %d incomplete" % (d["drifted"], d["incomplete"])) + "</span>" + k("XJUqWH34"))
        notlar = [(("Geçmeyen hükümler de burada; hiçbiri ayıklanmadı. " + vekil[0]),
                   ("The verdicts that did not pass are here too; none were filtered out. " + vekil[1]), ("XJUqWH34", "UlyZHxIs", "DruFs8PM")),
                  ("Kayıttaki dal adları, dosya yolları, kanıt metinleri ve kullanılan araç adı bu sayfaya basılmaz; yalnız saat, değişiklik numarası ve hüküm basılır.",
                   "Branch names, file paths, evidence text and the tool used are in the record but are not printed here; only the time, the change number and the verdict are.", ("GsM5Mjkk",))]
        desc = ("Recla'nın ayrı denetçisinin %d hükmünün tamamı, en yenisi üstte: saat, değişiklik numarası, hüküm. İşi yapan robot hüküm yazmaz; geçmeyenler de listede." % n)
    elif ad == "site":
        hk, t = sy["hukum"], sy["tur"]
        _kadroda(ad)
        ne = S("Recla kendi sayfalarını kurar ve canlıda ölçer; her değişiklikten sonra iş ayrıca denetlenir. Site işi de kadroda sayılır: site robotu adlı robotlardan biridir, üst rol olarak Recla'nındır. Bu sayfa koşuların tamamı, en yenisi üstte.",
               "Recla builds its own pages and measures them live; after every change the work is audited again. Site work counts in the crew too: the site robot is one of the named robots and, as a role above, belongs to Recla. This page lists every run, newest first.") + " " + k("SJ9l98kf", "fKqscbp8")
        acik = hk["gecti"] + hk["kaldi"]
        turler = sorted(t.items(), key=lambda x: -x[1])
        sayi = (rozet(m, "%d raporda açık hüküm: %d geçti · %d kaldı%s" % (acik, hk["gecti"], hk["kaldi"], an_tr),
                      "explicit verdict in %d reports: %d passed · %d failed%s" % (acik, hk["gecti"], hk["kaldi"], an_en), olcum=True)
                # B48 (onarım 2): yeşil çerçeve "iyi" der; kalan geçenden çoksa rozet yeşil basılmaz (aria-label ölçüm olarak kalır)
                .replace('class="rozetli olcum"', 'class="rozetli"' if hk["kaldi"] > hk["gecti"] else 'class="rozetli olcum"', 1)
                + "<span>" + S(" · ".join("%d %s" % (c, tt[0]) for tt, c in turler),
                               " · ".join("%d %s" % (c, tt[1]) for tt, c in turler)) + "</span>"
                + "<span>" + S("%d raporda hüküm biçimsiz · %d raporda hüküm yok" % (hk["bicimsiz"], hk["yok"]),
                               "%d reports with an unformatted verdict · %d with none" % (hk["bicimsiz"], hk["yok"])) + "</span>" + k("XJUqWH34"))
        notlar = [("Hüküm yalnız raporda açık bir kalıpla yazılmışsa basılır; kalıba uymayan raporun hükmü tahminle doldurulmaz. " + vekil[0],
                   "A verdict is printed only when the report states it in a fixed pattern; an unformatted verdict is not filled in by guesswork. " + vekil[1], ("XJUqWH34", "UlyZHxIs")),
                  ("Görev metinleri serbest yazıdır ve bu sayfaya basılmaz; iş türü görev metninin ilk satırından sabit bir sözlükle seçilir, eşleşmeyen satır yalnız \"görev\" diye yazılır.",
                   "Task briefs are free text and are not printed here; the job type is picked from a fixed list using the brief's first line, and anything that does not match is written only as \"task\".", ("GsM5Mjkk",))]
        desc = ("Recla sitesinin yapım kaydındaki %d koşunun tamamı, en yenisi üstte: saat, iş türü ve raporda açıkça yazılmışsa hüküm. Biçimsiz hüküm tahminle basılmaz." % n)
    elif ad == "satis":
        t, kr = sy["tur"], sy["karne"]
        ne = S("Satış robotu teklif taslağı yazar, görüşme hazırlar, prova yapar ve görüşmeyi karneyle puanlar. Bu sayfa koşuların tamamı, en yenisi üstte.",
               "The sales robot drafts proposals, prepares calls, runs rehearsals and scores the call with a scorecard. This page lists every run, newest first.") + " " + k("SJ9l98kf", "RPM72U4M")
        ad_tr = SATIS_TUR
        turler = sorted(t.items(), key=lambda x: (-x[1], x[0]))
        sayi = (rozet(m, "%d koşu · %d çıktı%s" % (n, sy["cikti"], an_tr), "%d runs · %d outputs%s" % (n, sy["cikti"], an_en), olcum=True)
                + "<span>" + S(" · ".join("%d %s" % (c, ad_tr[x][0]) for x, c in turler),
                               " · ".join("%d %s" % (c, ad_tr[x][1]) for x, c in turler)) + "</span>"
                + "<span>" + S("%d koşunun çıktı dizini yok · aynı saniyede açılan dizinler tek koşu sayılır" % sy["ciktisiz"],
                               "%d runs have no output folder · folders opened in the same second count as one run" % sy["ciktisiz"]) + "</span>" + k("SJ9l98kf"))
        notlar = [("%d karnenin %d'%s uydurma görüşme notlarıyla yapılmış sınamadır; gerçek bir görüşmenin puanı değildir. " % (kr, sy["kurgusal"], ek(sy["kurgusal"])) + vekil[0],
                   "%d of %d scorecards are tests run on made-up call notes, not the score of a real call. " % (sy["kurgusal"], kr) + vekil[1], ("VD3XtFoP", "XJUqWH34", "UlyZHxIs")),
                  ("İşletme ve kişi adları, görüşme özeti, teklif metni ve kayıt dizinlerinin adı bu sayfaya basılmaz; yalnız saat, iş türü ve karnenin blok puanları basılır.",
                   "Business and person names, call summaries, proposal text and record folder names are not printed here; only the time, the job type and the scorecard's block scores are.", ("GsM5Mjkk", "RPM72U4M"))]
        desc = ("Recla'nın satış robotunun %d koşusunun tamamı, en yenisi üstte: saat, iş türü ve karnelerin blok puanları. İşletme ve kişi adı basılmaz; ayıklama yapılmaz." % n)
    elif ad == "kurulum":
        ne = S("Kurulum robotu Recla'nın ve iş ortağının sistemlerini kurar, sonra ölçer. Bu sayfa koşuların tamamı, en yenisi üstte.",
               "The setup robot sets up Recla's and the client's systems, then measures them. This page lists every run, newest first.") + " " + k("SJ9l98kf")
        sayi = (rozet(m, "%d koşu%s" % (n, an_tr), "%d runs%s" % (n, an_en), olcum=True)
                + "<span>" + S("%d %s · %d %s" % (sy["geo"], GEO[0], n - sy["geo"], "diğer koşu"),
                               "%d %s · %d %s" % (sy["geo"], GEO[1], n - sy["geo"], "other runs")) + "</span>"
                + "<span>" + S("görünürlük teşhisi yapılan iş ortağı: %d · vaka sayfası olan: %d" % (sy["musteri"], sy["vakali"]),
                               "clients given a visibility check: %d · with a case page: %d" % (sy["musteri"], sy["vakali"])) + "</span>" + k("SJ9l98kf"))
        notlar = [("İş ortaklarının adı, sitesi ve iletişim bilgisi bu sayfaya basılmaz. Vakası yazılmış teşhisin adı çıkarılmış hâli vaka sayfasında; vaka sayfası olmayan iş ortağı koşusu yalnız satır olarak sayılır, bağlantısı yoktur. Teşhis bir ölçümdür, sonuç değildir: ölçülmüş iş ortağı sonucu hâlâ sıfır.",
                   "Clients' names, sites and contact details are not printed here. Where a case has been written, the anonymised version of the check is on the case page; a client run with no case page is only counted as a row and has no link. A check is a measurement, not a result: measured client results are still zero.", ("XJUqWH34", "UlyZHxIs")),
                  ("Aynı dakikada açılan kayıtlar tek koşu sayılır ve hedefleri satırın altında yazılır.",
                   "Records opened in the same minute count as one run, and their targets are listed under the row.", ("SJ9l98kf",))]
        # #74 × #78 (27 Eyl): #78'in "vakası yazılmış" eki açıklamayı 172 karaktere çıkarıyordu; #74 uzunluk kapısı 150-160.
        desc = ("Recla'nın kurulum robotunun %d koşusunun tamamı, en yenisi üstte: saat ve iş türü. İş ortağı adı basılmaz; vakası yazılan teşhis anonim vakasına bağlanır." % n)
    else:
        ne = S("Müşteri bulma robotu hedef tanımına uyan işletmeleri arar ve iletişim bilgisini doğrular. Bu sayfa koşuların tamamı.",
               "The customer-finding robot searches for businesses that fit the target description and checks their contact details. This page lists every run.") + " " + k("SJ9l98kf")
        sayi = (rozet(m, "%d koşu" % n, "%d runs" % n, olcum=True)
                + "<span>" + S("%d koşunun tarihi kayıtta" % sy["zamanli"] if sy["zamanli"] else "koşuların tarihi kayıtta yok",
                               "%d runs have a date in the record" % sy["zamanli"] if sy["zamanli"] else "the runs have no date in the record") + "</span>" + k("XJUqWH34"))
        notlar = [("Bu robotun kayıtlarında tarih alanı yok; tarih dosya saatinden tahmin edilmez, \"tarihi kayıtta yok\" yazılır. " + vekil[0],
                   "This robot's records have no date field; the date is not guessed from file times, \"date not in the record\" is written instead. " + vekil[1], ("XJUqWH34", "UlyZHxIs")),
                  ("Bulunan adayların adı, iletişim bilgisi ve listesi bu sayfaya basılmaz; yalnız koşu sayısı basılır.",
                   "The names, contact details and list of prospects found are not printed here; only the number of runs is.", ("GsM5Mjkk",))]
        desc = ("Recla'nın müşteri bulma robotu hedef tanımına uyan işletmeleri arar ve iletişim bilgisini doğrular; %d koşusu burada. Adayların adı basılmaz; tarih alanı yok." % n)
    return h1, ne, sayi, notlar, desc


# Kalıcı robotlar (fiş 20260929-1836 Aşama 2): kadro rolü bu günlükle aynı adı taşıyorsa (site · satis) rolün kalıcı koşu kaydı
# bu sayfaya ayrı bölüm olarak girer (tools/robot/sayfa.py log_bolumu; öteki roller /robots/<rol>/log'da kendi sayfasında).
# Veri robots/kalici.json + robots/<rol>/kosular.json (kalici.py maskesinden geçmiş; ölçüm kökünün kesitinden bağımsız, kendi ölçüm anı).
def _kalici_robot(ad):
    if os.environ.get("RECLA_KALICI_YOK"):
        return None
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "robot"))
    import sayfa as KS
    v = KS.veri(HEDEF)
    rob = next((r for r in v["kalici"]["robotlar"] if r["yol"] == ad), None)
    return (KS, v, rob) if rob else None


def _kalici_bolum(m, ad):
    x = _kalici_robot(ad)
    if not x:
        return ""
    KS, v, rob = x
    return KS.log_bolumu(m, KS.kosular(v["depo"], ad), rob, ad_kumesi(), gomulu=True)   # başlıkta AD KURALI (#139 4. tur); saatler <time> dışı


def _kalici_css(ad):
    x = _kalici_robot(ad)
    return x[0].LOG_EK_CSS if x else ""


def _kalici_bag(ad):
    return {"/robots/%s/kosular.json" % ad} if _kalici_robot(ad) else set()


def sayfa(ad, v):
    """Tek sayfa: yapı kapısı → HTML → css · hareket · çip · metin kapıları. Biri düşerse istisna, dosya yok."""
    _yapi_kapisi(ad, v)
    m = Metin()
    S = m.s
    h1, ne, sayi, notlar, desc = _sayilar(ad, m, v)
    url = SITE_KOK + O.kayit_yolu(ad)
    # D4 eşiği (25 Eyl, GEO Teknik robotu): başlık 50-60, açıklama 150-160 (TBhS34km; kapı kur_ortak.uzunluk_kapisi).
    # Başlık h1 + sayfanın kendi cümlesinden kısa bir ek; h1 değişmez (sayı eşliği testi h1'i okur). Ekler n = 1 … 1000
    # aralığında 50-60'ta kalacak biçimde ölçüldü.
    title = "%s, %s · Recla" % (h1[0], BASLIK_EK[ad])
    O.uzunluk_kapisi(title, desc, "robots/%s/log/index.html" % ad)
    esc = lambda x: html.escape(x, quote=True)
    iz = ('<nav class="iz" aria-label="' + esc("Konum") + '"><a href="/">recla.app</a><span aria-hidden="true">›</span>'
          '<a href="/robots">' + S("robotlar", "robots") + '</a><span aria-hidden="true">›</span>'
          "<span>" + S(AD[ad][0], AD[ad][1]) + '</span><span aria-hidden="true">›</span>'
          '<span aria-current="page">' + S("kayıt", "record") + "</span></nav>")
    govde = ('<section class="bolum log-bas"><h1>' + S(*h1) + "</h1>"
             '<p class="duz">' + ne + "</p>"
             '<div class="log-sayi">' + sayi + "</div></section>"
             + _liste(m, v["satirlar"], ad)
             + _kalici_bolum(m, ad)
             + '<section class="bolum log-not"><h2 class="gozetim">' + S("Bu kayıt neyi kanıtlar, neyi kanıtlamaz", "What this record proves and what it does not") + "</h2>"
             + "".join('<p class="duz">' + S(tr, en) + " " + k(*ids) + "</p>" for tr, en, ids in notlar)
             # Kaynak izi lejantı (PR #47 2. tur, öz-denetim 20260923-103148 bulgu 2): günlüklerin çipleri de "bir daha dokun:
             # kaynak izi" basar, ipucu anlamını lejanttan alır. /, /yatirimci, /robots'taki kanıt bağlantıları buraya varır.
             + '<p class="duz">' + S(O.LEJANT_TR + " " + O.IZ_NASIL_TR, O.LEJANT_EN + " " + O.IZ_NASIL_EN) + " " + k("SJ9l98kf") + "</p>"
             + "</section>"
             + '<p class="imza">Recla · hello@recla.app · <a class="tel" href="tel:+905352072606">+90 535 207 26 06</a> · <a href="/kvkk">KVKK</a> · <a href="/iletisim">'
             + S("İletişim", "Contact") + "</a><br>" + O.kunye() + "</p>")
    sayfa_dugumu = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
                    "inLanguage": "tr", "isPartOf": {"@id": SITE_KOK + "/#site"}, "about": {"@id": SITE_KOK + "/#kurum"},
                    "breadcrumb": {"@id": url + "#iz"}}
    iz_ld = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Recla", "item": SITE_KOK + "/"},
        {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": SITE_KOK + "/robots"},
        {"@type": "ListItem", "position": 3, "name": h1[0].split(" · ")[0], "item": url}]}
    doc = (meta(url, "index,follow", esc(title), esc(desc), esc(title)) + kafa(esc(title), esc(desc), LOG_CSS + _kalici_css(ad))
           + ld(sayfa=sayfa_dugumu, ekstra=[iz_ld]) + "</head><body>" + JS_ISARET + dil_ui()
           + '<main class="sayfa">' + ust(m) + iz + govde + "</main>"
           + kuyruk(m, "", canli=False, kutu=False) + "</body></html>")
    yer = "robots/%s/log/index.html" % ad
    doc, _ = O.sayfa_ayikla(doc, yer)          # ölü CSS 0 (F7 öz-denetim 1. tur K2)
    css_kapisi(doc, yer); hareket_kapisi(doc, yer); cip_kapisi(doc, yer); O.kunye_kapisi(doc, yer); O.terim_kapisi(doc, yer)
    _metin_kapisi(ad, doc, m, v["gizli"])
    if doc.count("<h1") != 1:
        raise LogDurdu("%s: h1 sayısı %d" % (ad, doc.count("<h1")))
    return doc, m


def bas():
    """Beşini oku + kur + kapılardan geçir; HEPSİ geçerse yaz (yarım basım yok)."""
    hazir = []
    for ad in ADLAR:
        v = OKU[ad]()
        doc, m = sayfa(ad, v)
        hazir.append((ad, v, doc))
    for ad, v, doc in hazir:
        yol = K22.yol(HEDEF, "robots/%s/log/index.html" % ad)   # KA22: old/ altı
        yol.parent.mkdir(parents=True, exist_ok=True)
        import kaynak_kimlik; doc = kaynak_kimlik.gizle(doc)[0]   # KİKS §EE2: kaynak kimliği kamu metninden kalkar (tools/kur/kaynak_kimlik.py)
        yol.write_text(doc, encoding="utf-8")
        sy = v["sayi"]
        dag = {"organizasyon": lambda: sy["dagilim"],
               "site": lambda: dict(sy["hukum"], tur={t[0]: c for t, c in sy["tur"].items()}),
               "satis": lambda: dict(cikti_tur=sy["tur"], karne=sy["karne"], kurgusal=sy["kurgusal"], dizin=sy["dizin"], cikti=sy["cikti"], ciktisiz=sy["ciktisiz"], tanimsiz=sy["tanimsiz"]),
               "kurulum": lambda: dict(geo=sy["geo"], diger=sy["toplam"] - sy["geo"], dizin=sy["dizin"], musteri=sy["musteri"],
                                       vakali=sy["vakali"], vakasiz_satir=sy["vakasiz_satir"]),
               "musteri-bulma": lambda: dict(zamanli=sy["zamanli"])}[ad]()
        print("%-40s %7d bayt · satır %3d · çip %3d · i18n %3d · em dash %d · %s" % (
            "robots/%s/log/index.html" % ad, len(doc), sy["toplam"], doc.count('<code class="k">'),
            doc.count("data-i18n="), doc.count("—"), json.dumps(dag, ensure_ascii=False)))
    print("hedef: %s" % HEDEF)


KATMAN = ("yapı", "TR metin", "EN sözlük")

def _kirmizi_dene(ad, v, iz, katman):
    """Bir izi bir katmana enjekte et; kapı durursa True."""
    vv = copy.deepcopy(v)
    ilk = vv["satirlar"][0]
    ek_kalip = None
    try:
        if katman == 0:                                        # satırın iş türü = serbest metin → yapı kapısı
            ilk["tur"] = (iz, iz)
            sayfa(ad, vv)
        elif katman == 1:                                      # izinli türün arkasına eklenmiş iz → TR metin taraması
            ilk["tur"] = (ilk["tur"][0] + " " + iz, ilk["tur"][1])
            ek_kalip = re.compile("^" + re.escape(ilk["tur"][0]) + "$")
            IZINLI_TUR[ad].append(ek_kalip)                    # yapı kapısını bilerek aç: yalnız metin kapısı sınanır
            sayfa(ad, vv)
        else:                                                  # yalnız EN sözlüğüne sızan iz → EN taraması
            doc, m = sayfa(ad, vv)
            m.en["sizinti"] = iz
            _metin_kapisi(ad, doc, m, vv["gizli"])
        return False
    except SystemExit:
        return True
    finally:
        if ek_kalip is not None:
            IZINLI_TUR[ad].remove(ek_kalip)


def sina_kurulum_vaka():
    """Vaka eşlemesi kırmızı/yeşil (geçici dizin; gerçek kayda dokunmaz). Beklenen:
    ① iki müşteri, biri vakasız → basılır; bağlantı yalnız vakalıya, vakasız satırda not var bağlantı yok
    ② iki müşterinin slug'ı basılan sayfada 0 (TR metin + EN sözlük)
    ③ vaka sayfası depoda basılı değil → bağlantı yok
    ④ aynı müşteriye iki vaka → DUR  ⑤ bir vaka desenine iki müşteri → DUR  ⑥ sızan slug → metin kapısı DURUR"""
    import tempfile
    global ROBOTLAR, VAKA_SLUG, VAKA_DEPO, IC_BAG
    eski = ROBOTLAR, VAKA_SLUG, VAKA_DEPO, IC_BAG
    M = kur_vaka.MASKE
    sonuc = []
    def kur(kok, adlar, tablo, basili):
        for a in adlar:
            (kok/"Robotlar"/"kurulum"/"kayit"/a).mkdir(parents=True)
        for v_ in basili:
            (kok/"depo"/"vaka"/v_).mkdir(parents=True); (kok/"depo"/"vaka"/v_/"index.html").write_text("x", encoding="utf-8")
        global ROBOTLAR, VAKA_SLUG, VAKA_DEPO, IC_BAG
        ROBOTLAR, VAKA_SLUG, VAKA_DEPO = kok/"Robotlar", tablo, kok/"depo"
        IC_BAG = eski[3] | {"/vaka/" + x for x in tablo.values()}
    def durur(f):
        try:
            f(); return False
        except SystemExit:
            return True
    try:
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t)
            kur(t, ["20260101-1000-geo-vakaliornek", "20260102-1100-geo-vakasizornek", "20260103-1200-geo-recla", "20260104-1300-kosu"],
                {"20260101-1000-geo-" + M: "ornek-vaka"}, ["ornek-vaka"])
            v = oku_kurulum()
            geo = {s["saat"]: s for s in v["satirlar"] if s["_tur"] == "geo"}
            sonuc.append(("① iki müşteri, bağlantı yalnız vakalıya", geo["10:00"]["bag"] == "/vaka/ornek-vaka" and geo["11:00"]["bag"] is None
                          and GEO_VAKASIZ in geo["11:00"]["notlar"] and geo["12:00"]["bag"] is None
                          and (v["sayi"]["musteri"], v["sayi"]["vakali"], v["sayi"]["geo"], v["sayi"]["toplam"]) == (2, 1, 3, 4)))
            doc, m = sayfa("kurulum", v)
            metin = katla(_metin(doc, m))
            sonuc.append(("② slug adı sayfada 0", all(katla(x) not in metin for x in ("vakaliornek", "vakasizornek"))
                          and doc.count('href="/vaka/ornek-vaka"') == 1))
            vv = copy.deepcopy(v); vv["satirlar"][0]["notlar"] = []
            vv["satirlar"][0]["tur"] = (GEO[0], GEO[1] + " vakasizornek")
            sonuc.append(("⑥ sızan slug (EN) → DUR", durur(lambda: sayfa("kurulum", vv))))
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t)
            kur(t, ["20260101-1000-geo-vakaliornek"], {"20260101-1000-geo-" + M: "ornek-vaka"}, [])
            v = oku_kurulum()
            sonuc.append(("③ vaka basılı değil → bağlantı yok", v["satirlar"][0]["bag"] is None and GEO_VAKASIZ in v["satirlar"][0]["notlar"]))
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t)
            kur(t, ["20260101-1000-geo-vakaliornek", "20260105-0900-geo-vakaliornek-motorlar"],
                {"20260101-1000-geo-" + M: "ornek-vaka", "20260105-0900-geo-" + M + "-motorlar": "ornek-vaka-iki"}, ["ornek-vaka", "ornek-vaka-iki"])
            sonuc.append(("④ aynı müşteriye iki vaka → DUR", durur(oku_kurulum)))
        with tempfile.TemporaryDirectory() as t:
            t = pathlib.Path(t)
            kur(t, ["20260101-1000-geo-vakaliornek", "20260101-1000-geo-baskaornek"], {"20260101-1000-geo-" + M: "ornek-vaka"}, ["ornek-vaka"])
            sonuc.append(("⑤ bir desene iki müşteri → DUR", durur(oku_kurulum)))
    finally:
        ROBOTLAR, VAKA_SLUG, VAKA_DEPO, IC_BAG = eski
    for ad_, ok in sonuc:
        print("  kurulum-vaka   %-44s %s" % (ad_, "beklendiği gibi" if ok else "BEKLENMEDİK"))
    print("kurulum vaka eşlemesi: %d/%d beklendiği gibi" % (sum(ok for _, ok in sonuc), len(sonuc)))
    return sonuc


# Robota özel kırmızı izler (4 Eki, #138 · şef da92227b koşulu): kayıt dizini slug'ından türeyen işletme adının bütünü DURMALI
# (20261002-114641-blueprint-sent-demiryolu-lojistik). Tek kelime iğnesinin sıradan olup olmadığını kamu_kelimeleri() ölçer
# (şef kararı 4); ad elle istisnaya düşmez, bu kırmızı onu sınar.
OZEL_KIRMIZI = {"satis": [("işletme adı (slug parçaları)", "Sent Demiryolu Lojistik")]}

def sina():
    """Her robot için yeşil (gerçek veri) GEÇMELİ; her kırmızı iz üç katmanda ayrı ayrı DURMALI.
    İzler kayıttan alınır (dal, sha, model, dizin, slug, işletme adı, görev metni) + lead biçimli ve genel izler.
    İstisna: iz yasak bir kalıp taşımayan serbest metinse (ör. yolsuz görev satırı) metin taraması onu tanıyamaz;
    koruma yapı kapısındadır. Bu beklenti açıkça işaretlenir ve raporlanır, gizlenmez. Dosya yazılmaz."""
    vaka_ok = all(ok for _, ok in sina_kurulum_vaka())         # önce: aşağıdaki gerçek-veri yeşillerinden biri durursa da görünsün
    genel = [("mutlak yol", "/Users/ornek/kayit/rapor.md"), ("URL", "https://ornek-isletme.com"), ("em dash", "iş bitti — geçti")]
    top_bek, top_dur, yalniz_yapi = 0, 0, []
    for ad in ADLAR:
        v = OKU[ad]()
        sayfa(ad, v)                                           # yeşil: istisna yoksa geçti
        bek = dur = 0
        for etiket, iz in v["kirmizi"] + genel + OZEL_KIRMIZI.get(ad, []):
            serbest = not (YASAK_EK.search(iz) or kur_kosu.YASAK.search(iz) or SHA.search(iz) or "—" in iz
                           or any(_igne_var(g, " " + katla(iz) + " ") for g in v["gizli"]))
            sonuc = [_kirmizi_dene(ad, v, iz, i) for i in range(3)]
            beklenen = [True, not serbest, not serbest]
            bek += sum(beklenen); dur += sum(a and b for a, b in zip(sonuc, beklenen))
            kacti = [KATMAN[i] for i in range(3) if beklenen[i] and not sonuc[i]]
            if serbest:
                yalniz_yapi.append("%s/%s" % (ad, etiket))
            print("  %-14s %-26s %s%s" % (ad, etiket, " · ".join("%s %s" % (KATMAN[i], "durdu" if sonuc[i] else "geçti")
                                                                  for i in range(3)),
                                          ("  KAÇTI: " + ", ".join(kacti)) if kacti else ""))
        top_bek += bek; top_dur += dur
        print("%-14s yeşil geçti · kırmızı %d/%d beklenen durdu" % (ad, dur, bek))
    print("kur_log sınama: kırmızı %d/%d durdu · yeşil 5/5 geçti · yalnız yapı kapısının tuttuğu serbest metin: %s"
          % (top_dur, top_bek, ", ".join(yalniz_yapi) or "yok"))
    if not vaka_ok or top_dur != top_bek:
        raise SystemExit(1)


if __name__ == "__main__":
    if "--igne-sina" in sys.argv:
        sina_igne()
    elif "--sina" in sys.argv:
        sina()
    else:
        bas()
