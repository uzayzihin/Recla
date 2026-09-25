# -*- coding: utf-8 -*-
"""Robot hareketi toplayıcısı: /robots "Canlı hareket" bölümünün ve /robots/hareket sayfasının verisi.

NEDEN (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif
calismiyor robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Ölçüm (Bilinc/recla/kararlar-24eyl/robots-canli/
OLCUM.md): /robots 24 Eyl 10:02'de basılıp donmuş; sayfada veri yolu yok (fetch 0), CSP connect-src 'self'.

NE YAPAR: beş kaynaktan hareketi okur, her hareketi SABİT SÖZLÜKTEN bir satıra çevirir. Serbest metin yalnız konuşma özeti:
  git      main'e birleşmeler (PR numarası + robot mu insan mı; konu satırı BASILMAZ)
  kayit    $/Robotlar/<robot>/kayit/* (denetçi hükmü · robot görevi · öz-denetim · yayın bekçisi · iş kaydı)
  n8n      son 7 günün akış çalışmaları (salt okuma, public API; akış adı BASILMAZ, sabit etikete eşlenir)
  konusma  şef konuşmasının tek cümlelik hareketleri (gizlilik süzgecinden geçen ozet; aşağıda H1)
  events   ████ Supabase events satırları ölçülemedi: kasada service yolu yok (supabase-db), anon RLS [] döner.
Satır alanları (BEYAZ LİSTE): id (sha1, basılmaz) · zaman · robot · tur · sonuc · pr · sure_sn · kanit_yolu · kaynak · etiket ·
sahip · ozet. Her alan ya sayı ya ISO zaman ya da aşağıdaki kümelerden biri; ozet yalnız konuşma satırında ve yalnız süzgeçten
geçmişse dolu. Dal · sha · dizin adı · görev metni · model · maliyet · müşteri adı · e-posta · jeton · akış adı hiçbir alana
yazılmaz; KAPI bunu ölçer (kırmızı örneklerle, --sina).

  python3 tools/kur/hareket.py --kuru            topla + kapı, özet + ilk 12 satır (yazma YOK, ağ yalnız n8n GET)
  python3 tools/kur/hareket.py --kuru --json     aynı, tüm paket JSON olarak stdout'a (sürüm 1; --surum 2 ile sahip + ozet)
  python3 tools/kur/hareket.py --anlik <yol>     sayfaların basılı son durumu (tools/kur/hareket-son.json) yazılır
  python3 tools/kur/hareket.py --sahip-anlik <sahip> <yol>
                                                 /<sahip>/hareket.json'un cevabıyla aynı biçim (yerel önizleme ve sınama)
  python3 tools/kur/hareket.py --gonder          paketi n8n webhook'una POST eder (YALNIZ şef/launchd; kasa.sh ile)
  python3 tools/kur/hareket.py --sina            kırmızı (müşteri adı · e-posta · jeton · yol · dal · sha içeren sahte
                                                 kayıt → çıktıda 0; satıra sızdırılan iz → KAPI durur; gizlilik süzgeci) + yeşil
  python3 tools/kur/hareket.py --sozluk-json     etiket sözlüğü (0078 + 0082 migration'larının tohumuyla eşliği test ölçer)

n8n salt okuma için N8N_API_KEY ortamda olmalı (kasa.sh n8n-api -- …); yoksa n8n kaynağı ATLANIR ve özet bunu söyler.
Gönderim için RECLA_HAREKET_SIR (kasa.sh robot-hareket; şef kurar) + isteğe bağlı RECLA_HAREKET_URL.

ONARIM (24 Eyl 20:5x, PR #60 sınayıcı GEÇTİ sonrası; kullanıcı "Authenticity - True Power", 01-DURUM 24 Sep 19:49):
  D1 SINAMA AYRI: n8n'de 7 günün 291 çalışmasının 76'sı adında SINAMA taşıyan akışta, 174'ü sonradan değiştirilmiş ("-eski")
     sürümde (ölçüm 24 Eyl 20:5x: İşletme Teşhisi'nin 90 çalışmasının hepsi -eski sürümde, 80'i python/curl istemcisinden,
     yani tarayıcıdan değil betikten; gerçek iş olarak kalan 41: 5 akışın bugünkü sürümü). Bunlar
     tur="sinama" alır (etiket akis_sinama · akis_eski_surum); sayfanın "hareket" sayısına GİRMEZ, ayrı sayaçta yazılır.
     Sınıf yalnız akış ADINDAN: akış gövdesi (includeData) okunmaz.
  D2 PENCERE: pakete yalnız son PENCERE_GUN (30) günün satırı girer, en çok PAKET_UST (4000); 0078 5000'den büyük paketi
     reddeder. Eski satırlar veritabanında kalır (upsert), yalnız yeniden gönderilmez. Gelecek zamanlı satır da atılır.
  D3 BOZUK KAYIT: bir kaydın okunamaması ya da kural dışı alanı TOPLAYICIYI DURDURMAZ: o kayıt atlanır, sayacı özette.
     Kök dizin okunamazsa (ör. launchd'nin ~/Documents izni yok) yine DURUR: yarım paket "canlı" gösterilmez.
  D5 BOŞ PAKET gönderilmez (0078 de boş paketle nabzı tazelemez).

H1 · KONUŞMA KAYNAĞI + H2 · SAHİP (25 Eyl, fiş Bilinc/recla/kararlar-25eyl/HAREKET-KAYNAKLARI.md:137-138; kullanıcı 25 Eyl 16:43
"tum bu sureci logluyorsun di mi calisan robotlar ve sistemlerde gozukecek"):
  konusma  Bilinc/orkestra/konusma/hareket-konusma.jsonl (şef oturumlarının okuyucu çıktısı: zaman · tek cümle ozet · tür). Satır
           yalnız kanıt eşi (hareket-konusma-kanit.jsonl, aynı sıra ve zaman) varsa alınır; kanıt dosyası YAYINA ÇIKMAZ, yalnız
           eşleşme sayılır. Serbest metin yalnız bu kaynakta ve yalnız "ozet" alanında: GİZLİLİK SÜZGECİ (ozet_suz) kişi adı ·
           e-posta · adres · telefon · fiyat · araç adı geçen satırı yayına çıkarmaz, sebebiyle sayar; yayın kuralları da aynı
           süzgeçte (kaynak adı · eski tabir · sır · iç iz · müşteri adı · biçim), çünkü sayfa kapıları bunlarda basımı durdurur.
           Aynı (zaman, ozet) iki kez gelirse tek satır (tekrar sayılır). Konuşma kaydı "hareket" sayısına GİRMEZ, ayrı sayılır
           (konusma24 · konusma7): bir birleşme hem git satırı hem konuşma satırı olabilir, iki kez sayılmaz.
  sahip    her satırın portalı: adında (kayıt dizini · dal · akış adı) müşteri kısa adı geçen satır o müşterinindir (SAHIP),
           öteki her satır ve bütün konuşma satırları Recla'nındır. /<sahip>/working-robots yalnız kendi satırını okur.
  sürüm 2  paket sahip + ozet + kaynak durumu taşır; veritabanı yazıcısı sürüm 2'yi 0082 ile öğrenir. Toplayıcı yazıcının
           sürümünü okuyucudan yoklar (yazici_surumu); 0082 uygulanmadıysa sürüm 1 gider (konuşma satırı gitmez, bu yazılır).
  Kurulmamış kaynak "0" değil "kurulmadi" diye yazılır (XJUqWH34:15 "I don't recommend any of you pretend that something
  is implemented when it isn't.").

Kaynak izi (ham Masters, grep -F): XJUqWH34 "And you've got process proof, which is your delivery framework," ·
SJ9l98kf "That is not a pitch. That is a paper trail." · a0GjG6td "Log everything - every action auditable" ·
IcFneFCE "What we did → What we learned → Next" · zuZSOozp "AI does not reward intelligence, it rewards presence."
"""
import datetime as dt
import hashlib, json, os, pathlib, re, ssl, subprocess, sys, unicodedata, urllib.error, urllib.request

try:
    from zoneinfo import ZoneInfo
    TR_SAAT = ZoneInfo("Europe/Istanbul")
except Exception:                                   # zoneinfo yoksa sabit +03:00 (Türkiye 2016'dan beri yaz saati yok)
    TR_SAAT = dt.timezone(dt.timedelta(hours=3))

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", str(pathlib.Path.home() / "Documents" / "$")))
ROBOTLAR = OLCUM_KOK / "Robotlar"
N8N_TABAN = os.environ.get("N8N_BASE", "https://n8n.recla.app").rstrip("/")
GONDER_URL = os.environ.get("RECLA_HAREKET_URL", N8N_TABAN + "/webhook/robot-hareket")
GONDER_BASLIK = "X-Recla-Hareket"
GIT_BASLANGIC = "2026-09-17"                         # ölçüm: main'de 17 Eyl'den beri 208 commit, 39 birleşme
N8N_GUN = 7
YARIM_SAAT = 6                                      # sonuç satırı olmayan robot koşusu bu kadar saatten eskiyse "yarım"
PENCERE_GUN = 30                                    # D2: pakete yalnız bu kadar günün satırı girer
PAKET_UST = 4000                                    # D2: 0078 robot_hareket_yaz 5000'den büyük paketi reddeder
GELECEK_TOLERANS = dt.timedelta(minutes=5)          # 0078 10 dk'dan ileri zamanı reddeder; toplayıcı daha sıkı
SURUM = 1                                           # anlık dosyanın ve okuyucu cevabının biçim sürümü (alan eklendi, biçim aynı)
YAZICI_SURUM = 2                                    # paketin sürümü: 1 = 0078 alanları · 2 = + sahip · ozet · kaynaklar (0082)
KONUSMA_YOL = pathlib.Path(os.environ.get("RECLA_KONUSMA", str(OLCUM_KOK / "Bilinc" / "orkestra" / "konusma" / "hareket-konusma.jsonl")))
YOKLAMA_URL = os.environ.get("RECLA_HAREKET_YOKLA", "https://recla.app/robots/hareket.json")   # yazıcı sürümü okuyucudan

# ——— Kümeler (0078 + 0082 migration'larının CHECK kısıtlarıyla BİREBİR; test/robot-hareket.test.mjs eşliği ölçer) ———————
ROBOT = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma", "birlestirme", "yayin", "akis", "insan", "sef")
TUR = ("denetim", "ozdenetim", "kosu", "birlesme", "yayin", "akis_calismasi", "kayit", "sinama", "konusma")
SINAMA_TUR = "sinama"                               # D1: bu türdeki satır "hareket" sayısına girmez, ayrı sayılır
KONUSMA_TUR = "konusma"                             # H1: konuşma kaydı da "hareket" sayısına girmez, ayrı sayılır
SONUC = ("gecti", "kaldi", "eksik", "sapti", "basarili", "hata", "bekliyor", "yarim", "kaydedildi")
KAYNAK = ("git", "kayit", "akis", "konusma")   # "n8n" değil: araç adı pakette 0 (YASAK)
SAHIP = ("recla", "supervise")                      # H2: portal kısa adları (0082 CHECK); "recla" = Recla'nın kendi işi
MUSTERI_SAHIP = tuple(s for s in SAHIP if s != "recla")
KANIT = ("/robots", "/robots/hareket", "/robots/organizasyon/log", "/robots/site/log", "/robots/satis/log",
         "/robots/kurulum/log", "/robots/musteri-bulma/log")
KAYIT_ROBOT = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma")

# Etiket sözlüğü: kod → (TR, EN). Sayfada basılan TEK iş metni budur. Tohum 0078'de; eklenen kod önce migration'a girer.
ETIKET = {
    "denetim_fis":          ("değişikliği fişiyle karşılaştırdı", "checked a change against its brief"),
    "ozdenetim":            ("öz-denetim raporu", "self-audit report"),
    "site_olcum":           ("canlı site ölçümü", "live site measurement"),
    "robot_gorev":          ("bir görevi koştu", "ran a task"),
    "satis_teklif":         ("teklif taslağı", "proposal draft"),
    "satis_gorusme":        ("görüşme hazırlığı", "call preparation"),
    "satis_karne":          ("görüşme karnesi", "call scorecard"),
    "satis_prova":          ("görüşme provası", "call rehearsal"),
    "geo_teshis":           ("yapay zekâ aramalarında görünürlük teşhisi", "visibility check in AI search"),
    "aday_arama":           ("müşteri adayı arama", "prospect search"),
    "yayin_esit":           ("canlı site son sürümle eşit", "the live site matches the latest version"),
    "yayin_bekliyor":       ("yeni sürüm canlıya kuruluyor", "a new version is being deployed"),
    "birlesme_robot":       ("testler yeşil, denetçi onayladı, birleştirdi", "tests green, auditor approved, merged"),
    "birlesme_insan":       ("değişiklik birleşti", "change merged"),
    "is_kaydi":             ("iş kaydı yazıldı", "work record written"),
    "akis_teshis_formu":    ("teşhis formu işlendi", "diagnosis form processed"),
    "akis_isletme_teshisi": ("işletme teşhisi hazırlandı", "business diagnosis prepared"),
    "akis_sesli_ozet":      ("sesli görüşme özeti yazıldı", "voice call summary written"),
    "akis_sesli_randevu":   ("sesli asistan boş saatlere baktı", "voice assistant checked open slots"),
    "akis_sesli_gorusme":   ("sitede sesli görüşme", "voice call on the site"),
    "akis_sinama":          ("akış sınaması · gerçek iş sayılmaz", "flow test · not counted as real work"),
    "akis_eski_surum":      ("akışın sonradan değiştirilen sürümü · gerçek iş sayılmaz",
                             "a flow version replaced later · not counted as real work"),
    "akis_randevu":         ("takvimden randevu kaydı", "booking from the calendar"),
    "akis_test_sayfasi":    ("test sayfası cevabı kaydedildi", "test page answer recorded"),
    "akis_takip":           ("sabah takip taslakları", "morning follow-up drafts"),
    "akis_yeniden_deneme":  ("bekleyen mesajları yeniden deneme", "retrying queued messages"),
    "akis_eposta_giden":    ("e-posta gönderimi", "email sending"),
    "akis_eposta_gelen":    ("gelen e-posta işlendi", "incoming email processed"),
    "akis_eposta_teslim":   ("e-posta teslim olayı", "email delivery event"),
    "akis_aday_arama":      ("aday arama akışı", "prospect search flow"),
    "akis_aday_dogrulama":  ("aday bilgisi doğrulama", "prospect detail check"),
    "akis_mesaj_gelen":     ("gelen mesaj işlendi", "incoming message processed"),
    "akis_mesaj_giden":     ("mesaj gönderimi", "message sending"),
    "akis_komut":           ("komut paneli", "command panel"),
    "akis_diger":           ("bir otomasyon akışı çalıştı", "an automation flow ran"),
    # H1 (0082 tohumu): konuşma satırının türü. Satırın asıl metni süzgeçten geçen ozet; etiket yalnız türünü söyler.
    "konusma_is":           ("konuşmada yapılan iş", "work done in the conversation"),
    "konusma_duzeltme":     ("konuşmada düzeltme", "fix made in the conversation"),
    "konusma_hata":         ("konuşmada bulunan hata", "error found in the conversation"),
    "konusma_karar":        ("konuşmada karar", "decision made in the conversation"),
    "konusma_olcum":        ("konuşmada ölçüm", "measurement made in the conversation"),
    "konusma_ogrenme":      ("konuşmada öğrenilen", "learned in the conversation"),
}

# H1: konuşma dosyasının türü → (etiket, sonuç). "hata" satırı sonuçta da hata (B6 dürüst hata: bulunan hata gizlenmez);
# ötekiler olmuş bir şeyin kaydıdır: "kaydedildi". Dosyadaki "ders" türü sayfada "öğrenilen" diye basılır (tabir kuralı).
KONUSMA_ESLE = {"is": ("konusma_is", "kaydedildi"), "duzeltme": ("konusma_duzeltme", "kaydedildi"),
                "hata": ("konusma_hata", "hata"), "karar": ("konusma_karar", "kaydedildi"),
                "olcum": ("konusma_olcum", "kaydedildi"), "ders": ("konusma_ogrenme", "kaydedildi")}

# n8n akış adı → etiket. Ad katlanmış (Türkçe harf → ASCII, küçük) hâliyle aranır; SIRA ÖNEMLİ (ilk eşleşen). Ad basılmaz.
# D1: sınama ve eski sürüm bu tablodan ÖNCE ayrılır (n8n_sinif); tablo yalnız bugünkü sürümün işini adlandırır.
N8N_ESLE = (
    ("vapi web gorusmesi", "akis_sesli_gorusme"),
    ("vapi arama ozeti", "akis_sesli_ozet"),
    ("vapi randevu", "akis_sesli_randevu"),
    ("teshis formu", "akis_teshis_formu"),
    ("isletme teshisi", "akis_isletme_teshisi"),
    ("cal.com booking", "akis_randevu"),
    ("insider testi", "akis_test_sayfasi"),
    ("cron follow-up", "akis_takip"),
    ("cron retry", "akis_yeniden_deneme"),
    ("mail outbound", "akis_eposta_giden"),
    ("mail inbound", "akis_eposta_gelen"),
    ("mail bounce", "akis_eposta_teslim"),
    ("resend olaylari", "akis_eposta_teslim"),
    ("resend", "akis_eposta_teslim"),
    ("lead search", "akis_aday_arama"),
    ("lead enrichment", "akis_aday_dogrulama"),
    ("inbound", "akis_mesaj_gelen"),
    ("outbound", "akis_mesaj_giden"),
    ("komut paneli", "akis_komut"),
    ("robot hareketi", None),                       # toplayıcının kendi yazma akışı: kendi kendini saymaz
)
N8N_SONUC = {"success": "basarili", "error": "hata", "crashed": "hata"}   # running · waiting · new · canceled: alınmaz

SATIS_ETIKET = {"teklif": "satis_teklif", "gorusme": "satis_gorusme", "karne": "satis_karne", "roleplay": "satis_prova"}
OZDENETIM = re.compile(r"^\s*(ÖZ-DENETİM|Öz-denetim|öz-denetim)")
SITE_OLCUM = re.compile(r"sitesinde\s+(ÖLÇÜM|OLCUM)\b")
# rapor.md hükmü: kur_log.HUKUM_KALIP'in aynısı (kur_log içe aktarılmaz: ölçüm kapıları koşar, 7/24 toplayıcı onlara bağlanmaz).
HUKUM_KALIP = [
    re.compile(r"^\**\s*HÜKÜM:\s*\**\s*(KALDI|kaldı|Kaldı|GEÇTİ|geçti|Geçti)\b", re.M),
    re.compile(r"^#{1,3}\s*Sonuç:\s*\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^\*\*(?:GENEL|Genel):\s*(KALDI|GEÇTİ)\.?\*\*", re.M),
    re.compile(r"^#{1,3}\s*Sonuç\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
    re.compile(r"^#{1,3}\s*\(d\)\s*Hüküm\s*\n+\*\*(KALDI|GEÇTİ)\*\*", re.M),
]
DENETCI_HUKUM = {"aligned": "gecti", "drifted": "sapti", "incomplete": "eksik"}
DAMGA = re.compile(r"^(\d{4})(\d\d)(\d\d)(?:-(\d\d)(\d\d)(\d\d)?)?(?=-|$)")   # kur_log._damga ile aynı kalıp

# ——— KAPI ————————————————————————————————————————————————————————————————————————————————————————————————
# ① YAPI: her alan kümeden/biçimden. ② METİN: paketin JSON'unda iz aranır (kur_kosu.YASAK + kur_log.YASAK_EK'in birleşimi,
# üstüne jeton kalıpları) ve kayıttan toplanan GİZLİ iğneler (dizin adları, slug kelimeleri, dal adları, sha, akış adları).
ALANLAR_V1 = ("id", "zaman", "robot", "tur", "sonuc", "pr", "sure_sn", "kanit_yolu", "kaynak", "etiket")   # 0078 yazıcısı
ALANLAR = ALANLAR_V1 + ("sahip", "ozet")                                                                  # 0082 yazıcısı
ZAMAN_BICIM = re.compile(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$")
YASAK = re.compile(
    r"/Users/|/private/|/tmp/|/Documents|~/|\$/|[A-Za-z]:\\"
    r"|[\w.+-]+@[\w-]+\.[\w.]+"
    r"|\+\d{2}[\s\d]{8,}|\b0\d{3}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b"
    r"|https?://|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|dev|ai|co|tr|app|info)\b"
    r"|claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse|vapi|resend|hunter"
    r"|kamp[üu]s|\bTRW\b|real world|\bdojo\b|cheatsheet|puzzle"
    r"|\bsk-[A-Za-z0-9]|\bghp_|\bgho_|\bsbp_|\beyJ[A-Za-z0-9_-]{8,}|\bre_[A-Za-z0-9]{8,}|\bwhsec_|token|secret|session", re.I)
GENEL = {"kosu", "kisi", "isletme", "denetim", "sayfa", "canli", "teshis", "olcum", "recla", "robot", "yayin", "site",
         "satis", "kurulum", "gorev", "rapor", "hukum", "tur", "gecti", "kaldi", "eksik", "hata", "akis", "kayit", "birlesme",
         "musteri", "bulma", "organizasyon", "ozdenetim", "sef", "onayli", "fis", "pr", "main", "test", "sinama", "geo",
         "teklif", "gorusme", "karne", "prova", "roleplay", "ipucu", "kontroller", "fiyat", "bekcisi", "insan", "gonder",
         "yeni", "eski", "son", "ilk", "tam", "canli", "hareket", "arama", "aday", "taslak", "ozet", "randevu", "sesli"}


# Sabit sözcük dağarcığı iğne sayılmaz: bir dizin adı "teslim" ya da "karne" taşıyorsa bu sözcük zaten koddadır, sır değildir.
# SAHIP de dağarcıktır: "supervise" bir kayıt dizininin adında da geçer (iğne olur), ama satırın sahip alanı onu bilerek taşır.
GENEL |= {x for kume in (ROBOT, TUR, SONUC, KAYNAK, KANIT, ALANLAR, SAHIP, tuple(ETIKET)) for v in kume
          for x in re.split(r"[^a-z0-9]+", v.lower()) if x}


class HareketDurdu(SystemExit):
    """Kaynak okunamadı ya da beyaz liste dışı bir şey pakete girecekti. Paket YAZILMAZ, GÖNDERİLMEZ."""


def katla(s):
    """rcTrKatla'nın Python eşi (Recla/CLAUDE.md §2): İ·I·i·ı → i, aksan düşer, küçük harf."""
    t = str(s).replace("İ", "i").replace("I", "i").replace("ı", "i")
    for a, b in (("ş", "s"), ("Ş", "s"), ("ğ", "g"), ("Ğ", "g"), ("ç", "c"), ("Ç", "c"), ("ö", "o"), ("Ö", "o"),
                 ("ü", "u"), ("Ü", "u"), ("â", "a"), ("î", "i"), ("û", "u")):
        t = t.replace(a, b)
    return t.lower()


def kimlik(kaynak, kaynak_id):
    return hashlib.sha1(("%s:%s" % (kaynak, kaynak_id)).encode("utf-8")).hexdigest()


def iso(an):
    """datetime (tz'li) → '2026-09-24T19:38:18+03:00' (Türkiye saati)."""
    return an.astimezone(TR_SAAT).replace(microsecond=0).isoformat()


_ISO = re.compile(r"^(\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?(Z|[+-]\d\d:?\d\d)?$")
def zaman_coz(s):
    """ISO zamanı Python 3.9'da da çözer (D3: launchd /usr/bin/python3 3.9; 3.9 fromisoformat '…00.12Z' gibi 3/6 haneden
    farklı kesiri ve 'Z'yi tanımıyor). Saat dilimi yoksa Türkiye saati. Tanınmazsa ValueError (çağıran atlar, sayar)."""
    m = _ISO.match(str(s).strip())
    if not m:
        raise ValueError("zaman biçimi tanınmadı")
    govde, kesir, dilim = m.groups()
    metin = govde.replace(" ", "T") + ("." + (kesir + "000000")[:6] if kesir else "")
    if dilim == "Z":
        metin += "+00:00"
    elif dilim:
        metin += dilim if ":" in dilim else dilim[:3] + ":" + dilim[3:]
    an = dt.datetime.fromisoformat(metin)
    return an if an.tzinfo else an.replace(tzinfo=TR_SAAT)


def satir(kaynak, kaynak_id, zaman, robot, tur, sonuc, etiket, pr=None, sure_sn=None, kanit_yolu=None, sahip="recla", ozet=None):
    return {"id": kimlik(kaynak, kaynak_id), "zaman": iso(zaman), "robot": robot, "tur": tur, "sonuc": sonuc,
            "pr": pr, "sure_sn": sure_sn, "kanit_yolu": kanit_yolu, "kaynak": kaynak, "etiket": etiket, "sahip": sahip, "ozet": ozet}


def yapi_kapisi(satirlar):
    """① YAPI. Bir alan bile kümenin dışındaysa DURUR (iz taşımasa da: serbest metin kapıdan geçmez)."""
    for s in satirlar:
        if set(s) != set(ALANLAR):
            raise HareketDurdu("yapı: satırda beyaz liste dışı alan var: %s" % sorted(set(s) ^ set(ALANLAR)))
        if not re.match(r"^[0-9a-f]{40}$", str(s["id"])):
            raise HareketDurdu("yapı: id sha1 değil")
        if not ZAMAN_BICIM.match(str(s["zaman"])):
            raise HareketDurdu("yapı: zaman biçimi dışı")
        for alan, kume in (("robot", ROBOT), ("tur", TUR), ("sonuc", SONUC), ("kaynak", KAYNAK), ("etiket", ETIKET),
                           ("sahip", SAHIP)):
            if s[alan] not in kume:
                raise HareketDurdu("yapı: %s kümede yok (serbest metin?)" % alan)
        # H1: konuşma satırı dörtlüsü birlikte (kaynak · tür · robot · etiket); ozet YALNIZ onda ve yalnız süzgeçten geçmişse
        konusma = s["kaynak"] == "konusma"
        if not (konusma == (s["tur"] == KONUSMA_TUR) == (s["robot"] == "sef") == str(s["etiket"]).startswith("konusma_")):
            raise HareketDurdu("yapı: konuşma satırının kaynak · tür · robot · etiket dörtlüsü tutmuyor")
        if konusma:
            if s["sahip"] != "recla":
                raise HareketDurdu("yapı: konuşma satırının sahibi Recla değil")
            if not isinstance(s["ozet"], str) or ozet_suz(s["ozet"]) is not None:
                raise HareketDurdu("yapı: konuşma özeti gizlilik süzgecinden geçmiyor")
        elif s["ozet"] is not None:
            raise HareketDurdu("yapı: ozet yalnız konuşma satırında dolu olur (serbest metin?)")
        if s["kanit_yolu"] is not None and s["kanit_yolu"] not in KANIT:
            raise HareketDurdu("yapı: kanıt yolu recla.app iç yol listesinde değil")
        for alan, ust in (("pr", 99999), ("sure_sn", 604800)):
            v = s[alan]
            if v is not None and (type(v) is not int or not (0 <= v <= ust) or (alan == "pr" and v == 0)):
                raise HareketDurdu("yapı: %s sayı aralığında değil" % alan)
    return True


def metin_kapisi(paket_json, gizli):
    """② METİN. Paketin tam JSON'u: yasak kalıp 0, gizli iğne 0 (katlanmış karşılaştırma, iki taraf da katlanır)."""
    m = YASAK.search(paket_json)
    if m:
        raise HareketDurdu("metin: pakette yasak iz var (%s…)" % katla(m.group(0))[:3])
    duz = katla(paket_json)
    for g in sorted(gizli):
        kg = katla(g)
        # Önce düz alt dize araması (C hızında), yalnız bulunursa sınır denetimi: 6000 dizinli kayıtta 87 sn → birkaç sn (D2).
        if len(kg) >= 4 and kg not in GENEL and kg in duz and re.search(r"(?<![a-z0-9])" + re.escape(kg) + r"(?![a-z0-9])", duz):
            raise HareketDurdu("metin: kayıttaki gizli değer pakete sızdı (%d harf)" % len(kg))
    return True


def slug_kelimeleri(ad):
    return {x for x in re.split(r"[^a-z0-9]+", katla(ad)) if x and not x.isdigit()}


def sahip_bul(*adlar):
    """H2: satırın portalı. Adında (kayıt dizini · denetçi hükmündeki dal · birleşmenin dalı · akış adı) bir müşterinin kısa adı
    SÖZCÜK olarak geçen satır o müşterinindir; öteki her satır Recla'nındır. Ad basılmaz, yalnız sahip kümesinden bir değer döner."""
    for ad in adlar:
        if not ad:
            continue
        kel = slug_kelimeleri(ad)
        for m in MUSTERI_SAHIP:
            if m in kel:
                return m
    return "recla"


# ——— H1 · gizlilik süzgeci (konuşma özeti) ——————————————————————————————————————————————————————————————————————————
# Serbest metin yalnız konuşma satırının ozet alanında. Süzgeç satırı BÜTÜN olarak ya geçirir ya reddeder (metin kırpılmaz,
# değiştirilmez) ve ilk tutan sebebi döndürür; reddedilen satır sebebiyle sayılır, yayına çıkmaz. Altı gizlilik sınıfı fişten
# (kişi adı · e-posta · adres · telefon · fiyat · araç adı); altı yayın kuralı sayfa kapılarından (müşteri adı · kaynak adı · eski
# tabir · sır izi · iç iz · biçim). Süzgeç YASAK'ın, kur_ortak.TERIM_TR/EN'in ve kur_musteri FIYAT · TELEFON · ARAC ailelerinin
# ÜST kümesidir: geçen özet paketin metin kapısını ve sayfanın terim kapısını durdurmaz (sina_konusma ölçer). Kişi adı için
# sözlük yok (kayıt kişi adı taşımamalı): unvan, hitap, yaygın ad ve cümle ortasında büyük harfle başlayan bilinmeyen sözcük
# reddedilir. Yanlış pozitif satırı gizler, kaçırma adı yayına çıkarır: şüphede reddedilir.
OZET_ALT, OZET_UST = 10, 300
GIZLILIK_SEBEP = ("kisi", "eposta", "adres", "telefon", "fiyat", "arac")
YAYIN_SEBEP = ("musteri", "kaynak", "terim", "sir", "ic_iz", "bicim", "yasak")
SEBEP_AD = {"kisi": "kişi adı", "eposta": "e-posta", "adres": "adres", "telefon": "telefon", "fiyat": "fiyat", "arac": "araç adı",
            "musteri": "müşteri adı", "kaynak": "kaynak adı", "terim": "eski tabir", "sir": "sır izi", "ic_iz": "iç iz",
            "bicim": "biçim", "yasak": "yasak iz (süzgeç açığı)"}
_OZ_SIR = re.compile(r"sk-|\bghp_|\bgho_|github_pat_|\bsbp_|\beyJ[A-Za-z0-9_-]{8,}|\bre_[A-Za-z0-9]{8,}|\bwhsec_|token|secret|session",
                     re.I)
_OZ_EPOSTA = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+|@[A-Za-z0-9_]{2,}")
_OZ_TELEFON = re.compile(r"\+\d{2}[\s\d]{8,}|(?:\+90[\s.\-]?|(?<!\d)0[\s.\-(]?)\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)"
                         r"|(?<!\d)5\d{2}[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)")
_OZ_IC = re.compile(r"/Users/|/private/|/tmp/|/Documents|~/|\$/|[A-Za-z]:\\"                                   # iç yol
                    r"|(?<![0-9a-z])(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}(?![0-9a-z])"               # commit özeti
                    r"|(?<![\w.])[\w-]+\.(?:py|mjs|js|sh|sql|md|jsonl|json|html|css|plist|txt|csv|yml|yaml|rtf)(?!\w)"  # dosya adı
                    r"|(?<!\w)[a-z0-9]+_[a-z0-9_]+(?!\w)", re.I)                                               # tanımlayıcı
# Katlanmış metinde (Recla/CLAUDE.md §2: iki taraf da katlanır; ASCII sözcükte sınır serbest, Türkçede gövde).
_OZ_ADRES = re.compile(r"https?://|www\.|(?<![\w.-])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|io|dev|ai|co|tr|app|info|me|xyz|biz|edu|gov"
                       r"|so|sh|link|site|online|store)(?![\w-])"
                       r"|(?<![a-z])(?:mahalle|mah\.|cadde|cad\.|sokak|sokag|sok\.|bulvar|apartman|apt\.|posta kodu)|(?<![a-z])no\s*[:.]\s*\d")
_OZ_FIYAT = re.compile(r"\$|\busd\b|\btl\b|dolar|lira|fiyat|ucret|bedava|indirim|odeme|(?<![a-z])(?:euro|avro|sterlin)"
                       r"|bedel|tarife|taksit|fatura|(?<![a-z])kurus|(?<![a-z])(?:pric(?:e|es|ed|ing)|fees?|costs?)(?![a-z])"
                       r"|maliyet|butce|abonelik|(?<![a-z])(?:payment|discount|subscription)")
_OZ_FIYAT_ISO = re.compile(r"(?<![A-Za-z])(?:USD|EUR|TRY|GBP|JPY|CNY|CHF|RUB|INR)(?![A-Za-z])")
_OZ_ARAC = re.compile(r"claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|supabase|playwright|chromium|lighthouse|vapi|resend|hunter"
                      r"|anthropic|openai|perplexity|copilot|curl|wget|headless|nginx|next\.?js|python|javascript|typescript|websearch"
                      r"|semrush|ahrefs|zapier|netlify|cloudflare|puppeteer|selenium|postgres|npx|npm|stripe|iyzico|paytr|twilio"
                      r"|calendly|notion|slack|figma|wordpress|docker|launchd|webkit|safari|firefox|json-?ld"
                      r"|(?<![a-z])(?:grok|google|bing|whatsapp|instagram|facebook|linkedin|youtube|tiktok|twitter|chrome|wix|cron|mcp"
                      r"|cal\.com)(?![a-z])")
_OZ_KAYNAK = re.compile(r"kampus|(?<![a-z])trw(?![a-z])|real world|(?<![a-z])dojo(?![a-z])|cheatsheet|puzzle")
_OZ_TERIM = re.compile(r"(?<![a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ])(?:[Dd][Ee][Rr][Ss]|[Pp]rofesör|PROFESÖR)|(?i:\blessons?\b|\bprofessor)")
_OZ_UNVAN = re.compile(r"(?<![a-z])(?:genel mudur|mudur|baskan|direktor|ceo|yonetim kurulu)")
_OZ_HITAP = re.compile(r"(?<![\wçğıöşüâîû])(?:Bey|Beyefendi|Hanım|Hanımefendi|Hoca|Hocam|Abi|Abla|Bay|Bayan|Sayın|Dr\.|Prof\.|Av\.|Mr\.|Mrs\.|Ms\.)"
                       r"(?![\wçğıöşüâîû])")
# Yaygın Türkçe adlar (herkese açık sözlük, kişi kaydı DEĞİL). Büyük harfle geçince kişi adı sayılır. Sıradan sözcükle aynı olanlar
# (Umut · Deniz · Metin · Can · Gül · Nur · Bahar · Barış · Onur · Zafer …) BİLEREK yok: cümle başındaki sözcüğü ad sanmasın.
_OZ_ADLAR = frozenset(katla(a) for a in (
    "Ahmet Mehmet Mustafa Ali Hüseyin Hasan İbrahim İsmail Osman Yusuf Murat Ömer Ramazan Halil Süleyman Abdullah Mahmut Salih "
    "Kemal Recep Fatih Kadir Emre Burak Serkan Hakan Volkan Cem Kaan Eren Emir Enes Furkan Berk Arda Özgür Tolga Erkan Erdem "
    "Gökhan Tuncay Selim Sinan Yiğit Oğuz Uğur Yasin Tarık Cengiz Levent Şahin Serdar Orhan Bülent Cihan Taner Tamer Alper Anıl "
    "Batuhan Berkay Kerem Mert Ozan Sercan Utku Yunus Fatma Ayşe Emine Hatice Zeynep Elif Meryem Şerife Zehra Hanife Merve Esra "
    "Özlem Yasemin Hülya Leyla Aslı Ebru Gülşen Derya Seda Songül Tuğba Büşra Ceren Damla Dilek Gizem İrem Melis Nazlı Pınar "
    "Sibel Selin Şule Tuba Burcu Canan Didem Duygu Esin Gamze Hande Kübra Neslihan Nilay Rabia Sena Serap Sinem Tülay Aylin "
    "Aysel Banu Berna Buket Cansu Demet Eda Emel Feride Nesrin").split())
# Cümle ortasında büyük harfle geçmesi olağan sözcükler (katlanmış gövde): dil adları, marka (Recla), kısaltma dışı ay ve gün adları.
_OZ_OZEL_IZINLI = frozenset(("turkce", "ingilizce", "recla", "reader", "ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz",
                             "agustos", "eylul", "ekim", "kasim", "aralik", "pazartesi", "sali", "carsamba", "persembe", "cuma",
                             "cumartesi", "pazar"))
_OZ_SOZCUK = re.compile(r"[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû0-9][\wçğıöşüâîûÇĞİÖŞÜÂÎÛ'’.-]*")


def _ozel_ad(ozet):
    """Cümle ortasında büyük harfle başlayan, bilinen olmayan sözcük (kısaltma değil) ya da yaygın ad → kişi adı olabilir."""
    for m in _OZ_SOZCUK.finditer(ozet):
        s = m.group(0)
        govde = re.split(r"['’]", s, 1)[0].rstrip(".-")
        if not govde or not govde[0].isupper():
            continue
        k = katla(govde)
        if k in _OZ_ADLAR:
            return True
        once = ozet[:m.start()].rstrip()
        if not once or once[-1] in ".!?:;\"'“”‘’(«":
            continue                                                  # cümle başı: büyük harf olağan
        if k in _OZ_OZEL_IZINLI:
            continue
        if govde.upper() == govde and 2 <= len(govde) <= 6:
            continue                                                  # kısaltma (GEO · PR · KOBİ); araç ve kaynak kısaltması önce yakalanır
        return True
    return False


def ozet_suz(ozet):
    """Konuşma özetinin yayın hükmü: None = geçer; değilse ilk tutan sebebin kodu (SEBEP_AD). Metin değiştirilmez."""
    if not isinstance(ozet, str):
        return "bicim"
    o = ozet
    k = katla(o)
    if _OZ_SIR.search(o):
        return "sir"
    if _OZ_EPOSTA.search(o):
        return "eposta"
    if _OZ_TELEFON.search(o):
        return "telefon"
    if _OZ_IC.search(o):
        return "ic_iz"
    if _OZ_ADRES.search(k):
        return "adres"
    if _OZ_FIYAT.search(k) or _OZ_FIYAT_ISO.search(o) or any(unicodedata.category(ch) == "Sc" for ch in o):
        return "fiyat"                                                # Sc: $ € £ ¥ ₺ … bütün para simgeleri (kur_musteri.fiyat_izi)
    if _OZ_ARAC.search(k):
        return "arac"
    if _OZ_KAYNAK.search(k):
        return "kaynak"
    if any(re.search(r"(?<![a-z0-9])%s(?![a-z0-9])" % re.escape(m), k) for m in MUSTERI_SAHIP):
        return "musteri"
    if _OZ_UNVAN.search(k) or _OZ_HITAP.search(o) or _ozel_ad(o):
        return "kisi"
    if _OZ_TERIM.search(o):
        return "terim"
    if not (OZET_ALT <= len(o) <= OZET_UST) or re.search(r"[<>{}\\\x00-\x1f\x7f—–]", o) or o != o.strip():
        return "bicim"
    if YASAK.search(o):                                               # emniyet: süzgeç YASAK'ın üst kümesi olmalı; olmazsa burada
        return "yasak"
    return None


# ——— Kaynak 1 · kayıt dizinleri ——————————————————————————————————————————————————————————————————————————
def _damga(ad):
    z = DAMGA.match(ad)
    if not z:
        return None
    if not z.group(4):
        return z.group(0), None                     # yalnız gün: saat uydurulmaz → satır alınmaz
    an = dt.datetime(int(z.group(1)), int(z.group(2)), int(z.group(3)), int(z.group(4)), int(z.group(5)),
                     int(z.group(6) or 0), tzinfo=TR_SAAT)
    return z.group(0), an


def _akis_sonucu(akis):
    """robot.sh stream-json: son 'result' satırı → (sonuc, sure_sn) ya da (None, None) (sonuç yok)."""
    sonuc = None
    try:
        with akis.open(encoding="utf-8", errors="replace") as f:
            for l in f:
                if '"result"' not in l:
                    continue
                try:
                    d = json.loads(l)
                except ValueError:
                    continue
                if d.get("type") == "result":
                    sonuc = d
    except OSError:
        return None, None
    if not sonuc:
        return None, None
    sure = sonuc.get("duration_ms")
    sure = int(sure // 1000) if isinstance(sure, (int, float)) and sure >= 0 else None
    return ("hata" if sonuc.get("is_error") else "basarili"), sure


def _rapor_hukmu(rapor):
    try:
        metin = rapor.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return None
    bulunan = {("kaldi" if x.group(1)[:2] in ("KA", "ka", "Ka") else "gecti") for k in HUKUM_KALIP for x in k.finditer(metin)}
    return bulunan.pop() if len(bulunan) == 1 else None


def _pr(ad):
    m = re.search(r"-pr(\d{1,5})(?=-|$)", ad)
    return int(m.group(1)) if m and int(m.group(1)) > 0 else None


def oku_kayit(robotlar=ROBOTLAR, simdi=None):
    """Her (robot, zaman damgası) = bir hareket. Dönüş (satırlar, gizli iğneler, sayaç)."""
    simdi = simdi or dt.datetime.now(TR_SAAT)
    if not robotlar.is_dir():
        raise HareketDurdu("kayıt kökü okunamadı: Robotlar dizini yok")
    satirlar, gizli = [], set()
    say = {"dizin": 0, "saatsiz": 0, "suruyor": 0, "baska_proje": 0, "bozuk": 0}
    for robot in KAYIT_ROBOT:
        kok = robotlar / robot / "kayit"
        if not kok.is_dir():
            continue
        # D3: KÖK okunamazsa (izin, disk) DURUR: o robotun bütün işi eksik kalır, bu yarım paket "canlı" gösterilmez.
        try:
            icerik = sorted(kok.iterdir())
        except OSError as e:
            raise HareketDurdu("kayıt dizini okunamadı (%s): %s/kayit" % (type(e).__name__, robot))
        gruplar = {}
        for d in icerik:
            try:
                if not d.is_dir() or d.name.startswith("_") or d.name.startswith("."):
                    continue
            except OSError:
                say["bozuk"] += 1
                continue
            say["dizin"] += 1
            gizli.add(d.name)
            gizli |= slug_kelimeleri(d.name[len((DAMGA.match(d.name) or [""])[0]):])
            dm = _damga(d.name)
            if robot == "musteri-bulma":
                gruplar.setdefault(("mb", d.name), []).append(d)
            elif dm is None or dm[1] is None:
                say["saatsiz"] += 1
            else:
                gruplar.setdefault(dm, []).append(d)
        for anahtar, dizinler in gruplar.items():
            # D3: tek kayıt (bozuk JSON, tanınmayan zaman, okunamayan dosya, kural dışı alan) bütün toplamayı düşürmez.
            try:
                r = _kayit_grubu(robot, anahtar, dizinler, simdi, say)
            except (OSError, ValueError, TypeError, KeyError, AttributeError, UnicodeError, OverflowError):
                say["bozuk"] += 1
                continue
            if r:
                satirlar.append(r)
        for f in kok.glob("*/hukum.json"):          # dal adı ve sha da iğne: pakete ASLA girmez
            try:
                h = json.loads(f.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            if not isinstance(h, dict):
                continue
            for a in ("dal", "head_sha", "model", "depo"):
                if h.get(a):
                    gizli.add(str(h[a]))
                    if a == "head_sha":
                        gizli.add(str(h[a])[:7])
    return satirlar, gizli, say


def _kayit_grubu(robot, anahtar, dizinler, simdi, say):
    """Bir (robot, damga) grubunun satırı + H2 sahibi: dizin adları ve (denetçi kaydında) hükmün dalı müşteri kısa adı taşıyorsa
    satır o müşterinindir. Ad pakete girmez; yalnız sahip kümesinden değer."""
    r = _kayit_satiri(robot, anahtar, dizinler, simdi, say)
    if r:
        dallar = []
        for d in dizinler:
            h = d / "hukum.json"
            if h.is_file():
                v = json.loads(h.read_text(encoding="utf-8"))
                if isinstance(v, dict) and v.get("dal"):
                    dallar.append(str(v["dal"]))
        r["sahip"] = sahip_bul(*[d.name for d in dizinler], *dallar)
    return r


def _kayit_satiri(robot, anahtar, dizinler, simdi, say):
    kanit = "/robots/%s/log" % robot
    ad0 = dizinler[0].name
    if robot == "musteri-bulma":
        # Lead verisi (leads.csv, defter.json) HİÇ açılmaz. Zaman yalnız olcum.json'un AÇIK zaman alanından (kur_log kuralı).
        z = None
        o = dizinler[0] / "olcum.json"
        if o.is_file():
            z = _acik_zaman(json.loads(o.read_text(encoding="utf-8")))   # bozuk JSON → ValueError → çağıran sayar
        if not z:
            say["saatsiz"] += 1
            return None
        an = zaman_coz(z)                           # D3: '…00.12Z' Python 3.9'da da çözülür; tanınmazsa ValueError
        return satir("kayit", "musteri-bulma/" + ad0, an, robot, "kosu", "kaydedildi", "aday_arama", kanit_yolu=kanit)
    damga, an = anahtar
    kid = "%s/%s" % (robot, damga)
    hukum = [d / "hukum.json" for d in dizinler if (d / "hukum.json").is_file()]
    if hukum:                                       # denetçi (organizasyon)
        h = json.loads(hukum[0].read_text(encoding="utf-8"))   # bozuk JSON → ValueError → çağıran sayar
        if not isinstance(h, dict):
            raise ValueError("hüküm nesne değil")
        sonuc = DENETCI_HUKUM.get(str(h.get("hukum", "")))
        if not sonuc:
            return None
        try:
            an = zaman_coz(h.get("zaman", ""))
        except ValueError:
            pass                                    # hükmün kendi zamanı yoksa dizin damgası (saatli) kalır
        pr = h.get("pr")
        try:
            pr = int(pr) if pr not in (None, "") else None
        except (TypeError, ValueError):
            pr = None
        if pr is not None and not (1 <= pr <= 99999):
            say["pr_aralik_disi"] = say.get("pr_aralik_disi", 0) + 1
            pr = None                               # D3: pr 123456 bütün paketi düşürmez; satır numarasız girer
        return satir("kayit", kid, an, robot, "denetim", sonuc, "denetim_fis", pr=pr, kanit_yolu=kanit)
    if any(n.name for n in dizinler if "-yayin-" in n.name or n.name.endswith("-yayin")):
        if not any(re.search(r"-yayin-recla(?:-|$)", n.name) for n in dizinler):
            say["baska_proje"] += 1                 # başka proje ya da sınama: sayfa yalnız recla.app yayınını anlatır
            return None
        cikti = next((n / "cikti.txt" for n in dizinler if (n / "cikti.txt").is_file()), None)
        metin = cikti.read_text(encoding="utf-8", errors="replace") if cikti else ""
        m = re.search(r"^\|\s*Sonuç\s*\|\s*\*\*(\d+)\s*·", metin, re.M)
        if not m:
            return None
        esit = m.group(1) == "0"
        return satir("kayit", kid, an, "yayin", "yayin", "basarili" if esit else "bekliyor",
                     "yayin_esit" if esit else "yayin_bekliyor")
    pr = next((p for p in (_pr(n.name) for n in dizinler) if p), None)
    gorev = next((n / "gorev.txt" for n in dizinler if (n / "gorev.txt").is_file()), None)
    ilk = ""
    if gorev:
        try:
            ilk = gorev.read_text(encoding="utf-8", errors="replace").split("\n", 1)[0]
        except OSError:
            ilk = ""
    akis = next((n / "akis.jsonl" for n in dizinler if (n / "akis.jsonl").is_file()), None)
    kosu_sonuc, sure = _akis_sonucu(akis) if akis else (None, None)
    if akis and kosu_sonuc is None:
        if simdi - an < dt.timedelta(hours=YARIM_SAAT):
            say["suruyor"] += 1                     # koşu sürüyor: sonraki toplamada sonucuyla girer
            return None
        kosu_sonuc = "yarim"
    if robot == "site" and OZDENETIM.search(ilk):
        rapor = next((n / "rapor.md" for n in dizinler if (n / "rapor.md").is_file()), None)
        h = _rapor_hukmu(rapor) if rapor else None
        return satir("kayit", kid, an, robot, "ozdenetim", h or kosu_sonuc or "kaydedildi", "ozdenetim",
                     pr=pr, sure_sn=sure, kanit_yolu=kanit)
    if robot == "site" and SITE_OLCUM.search(ilk):
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", "site_olcum", sure_sn=sure, kanit_yolu=kanit)
    if robot == "satis":
        tur = {(n.name[len(damga):].lstrip("-").split("-", 1)[0]) for n in dizinler} & set(SATIS_ETIKET)
        if len(tur) == 1:
            return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", SATIS_ETIKET[tur.pop()],
                         sure_sn=sure, kanit_yolu=kanit)
    if robot == "kurulum" and any("-geo-" in n.name for n in dizinler):
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc or "kaydedildi", "geo_teshis", sure_sn=sure, kanit_yolu=kanit)
    if akis:
        return satir("kayit", kid, an, robot, "kosu", kosu_sonuc, "robot_gorev", pr=pr, sure_sn=sure, kanit_yolu=kanit)
    return satir("kayit", kid, an, robot, "kayit", "kaydedildi", "is_kaydi", pr=pr, kanit_yolu=kanit)


ZAMAN_ALANI = re.compile(r"^(zaman|tarih|damga|olcum_damgasi|baslangic|bitis|time|date|timestamp)$", re.I)
def _acik_zaman(o):
    if isinstance(o, dict):
        for k_, v in o.items():
            if ZAMAN_ALANI.match(k_) and isinstance(v, str) and re.match(r"^\d{4}-\d\d-\d\dT\d\d:\d\d", v):
                return v
            r = _acik_zaman(v)
            if r:
                return r
    elif isinstance(o, list):
        for x in o:
            r = _acik_zaman(x)
            if r:
                return r
    return None


# ——— Kaynak 2 · git (main'e birleşmeler) ——————————————————————————————————————————————————————————————————
def oku_git(depo=DEPO, ref="origin/main", baslangic=GIT_BASLANGIC, simdi=None):
    # D2: pencerenin dışındaki birleşme okunmaz (paket zaten atar; git log'u da boşuna büyütmeyelim).
    if simdi is not None:
        baslangic = max(baslangic, (simdi - dt.timedelta(days=PENCERE_GUN)).astimezone(TR_SAAT).strftime("%Y-%m-%d"))
    try:
        r = subprocess.run(["git", "-C", str(depo), "log", ref, "--merges", "--since=%s" % baslangic,
                            "--format=%H%x1f%cI%x1f%s"], capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise HareketDurdu("git okunamadı (%s)" % type(e).__name__)
    if r.returncode:
        raise HareketDurdu("git log %s başarısız" % ref)
    satirlar, gizli = [], set()
    for l in r.stdout.decode("utf-8", "replace").splitlines():
        p = l.split("\x1f")
        if len(p) != 3:
            continue
        h, zaman, konu = p
        gizli |= {h, h[:7]}
        m = re.match(r"^Merge pull request #(\d{1,5})\b", konu)
        pr = int(m.group(1)) if m else None
        dallar = re.findall(r"from [\w-]+/([\w./-]+)", konu)
        gizli |= set(dallar)                        # dal adı iğne
        robotla = "(robot:" in konu and "denetçi aligned" in konu
        try:
            an = zaman_coz(zaman)
        except ValueError:
            continue                                # D3: tanınmayan tarih satırı atlanır (git %cI hep ISO; savunma)
        satirlar.append(satir("git", h, an, "birlestirme" if robotla else "insan", "birlesme", "basarili",
                              "birlesme_robot" if robotla else "birlesme_insan", pr=pr,
                              kanit_yolu="/robots/organizasyon/log" if robotla else None, sahip=sahip_bul(*dallar)))
    return satirlar, gizli


# ——— Kaynak 3 · n8n (salt okuma) —————————————————————————————————————————————————————————————————————————
def _n8n(yol, anahtar):
    istek = urllib.request.Request(N8N_TABAN + "/api/v1" + yol)
    istek.add_header("X-N8N-API-KEY", anahtar)
    with urllib.request.urlopen(istek, timeout=60, context=ssl.create_default_context()) as f:
        return json.loads(f.read().decode("utf-8"))


ESKI_SURUM = re.compile(r"\s-eski\s")                # n8n.sh import: eski sürüm pasife alınır, adına " -eski <zaman>" eklenir


def n8n_etiket(ad):
    a = katla(ad)
    for parca, kod in N8N_ESLE:
        if parca in a:
            return kod, True
    return "akis_diger", False


def n8n_sinif(ad):
    """Akış adı → (etiket, tür). D1: yalnız AD okunur (akış gövdesi, girdi verisi okunmaz).
    1) toplayıcının kendi yazma akışı → (None, None): kendi kendini saymaz
    2) adında 'sınama' (katlanmış: SINAMA İKİZİ, [SINAMA 23 Eyl]) → akis_sinama · sinama
    3) adında ' -eski ' (sonradan değiştirilmiş sürüm) → akis_eski_surum · sinama. O sürümün çalışması gerçek bir müşteri
       işi miydi, sınama mıydı: ad söylemez. Gerçek iş diye SAYILMAZ (uydurma yok); ayrı sayaçta, adıyla yazılır.
    4) öteki → N8N_ESLE etiketi · akis_calismasi (bugünkü sürümün işi; hata verdiyse hata diye)."""
    a = katla(ad)
    if "robot hareketi" in a:
        return None, None
    if "sinama" in a:
        return "akis_sinama", SINAMA_TUR
    if ESKI_SURUM.search(a):
        return "akis_eski_surum", SINAMA_TUR
    return n8n_etiket(ad)[0], "akis_calismasi"


def n8n_satirlari(akislar, calismalar, simdi=None, gun=N8N_GUN, say=None):
    """Saf dönüştürücü (sınanabilir): {id: ad} + çalışma listesi → satırlar, gizli (akış adları + kimlikler).
    say verilirse bozuk çalışma (tanınmayan zaman) sayılır; bozuk çalışma atlanır, toplama durmaz (D3)."""
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    sinir = simdi - dt.timedelta(days=gun)
    say = say if say is not None else {}
    satirlar, gizli = [], set()
    for wid, ad in akislar.items():
        gizli |= {ad, wid}
        gizli |= {x for x in re.split(r"[^\w.]+", ad) if len(x) >= 4}
    for c in calismalar:
        try:
            sonuc = N8N_SONUC.get(c.get("status"))
            if not sonuc or not c.get("startedAt"):
                continue
            bas = zaman_coz(c["startedAt"])
            if bas < sinir:
                continue
            ad = akislar.get(str(c.get("workflowId")), "")
            kod, tur = n8n_sinif(ad)
            if kod is None:
                continue
            sure = None
            if c.get("stoppedAt"):
                sure = max(0, int((zaman_coz(c["stoppedAt"]) - bas).total_seconds()))
                sure = sure if sure <= 604800 else None
            satirlar.append(satir("akis", str(c.get("id")), bas, "akis", tur, sonuc, kod, sure_sn=sure, sahip=sahip_bul(ad)))
        except (ValueError, TypeError, AttributeError, KeyError):
            say["bozuk"] = say.get("bozuk", 0) + 1
    return satirlar, gizli


def _eski_mi(c, sinir):
    try:
        return bool(c.get("startedAt")) and zaman_coz(c["startedAt"]) < sinir
    except ValueError:
        return False


def oku_n8n(anahtar, simdi=None, say=None):
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    akislar = {str(w["id"]): str(w.get("name", "")) for w in _n8n("/workflows?limit=250", anahtar).get("data", [])}
    calismalar, imlec, sinir = [], None, simdi - dt.timedelta(days=N8N_GUN)
    for _ in range(40):                             # en çok 40 × 250 = 10 000 çalışma
        y = "/executions?limit=250&includeData=false" + ("&cursor=" + urllib.request.quote(imlec) if imlec else "")
        d = _n8n(y, anahtar)
        parti = d.get("data", [])
        calismalar += parti
        imlec = d.get("nextCursor")
        if not imlec or not parti or any(_eski_mi(c, sinir) for c in parti):
            break
    return n8n_satirlari(akislar, calismalar, simdi, say=say)


# ——— Kaynak 4 · konuşma (H1) —————————————————————————————————————————————————————————————————————————————————
def konusma_kanit_yolu(yol):
    """hareket-konusma.jsonl → hareket-konusma-kanit.jsonl (aynı klasör). Kanıt dosyası iç yollar taşır: YALNIZ sıra ve zaman okunur."""
    yol = pathlib.Path(yol)
    return yol.with_name(yol.stem + "-kanit" + yol.suffix)


def konusma_satirlari(metin, kanit_metin, sayac=None):
    """Saf (dosya okumaz, yazmaz; sınanabilir). metin: hareket-konusma.jsonl içeriği · kanit_metin: kanıt eşinin içeriği ya da None.
    Her dolu satır: bozuk mu (JSON · alan · tür · zaman) → kanıt eşi var mı (aynı sıra, aynı zaman) → tekrar mı (aynı zaman + ozet)
    → gizlilik süzgeci. Geçen satır sabit sözlükle (robot sef · tür konusma · etiket KONUSMA_ESLE) ve ozet'le kurulur, sahibi Recla.
    Dönüş (satırlar, sayaç): okunan · bozuk · kanitsiz · tekrar · reddedilen {sebep: n} · satir."""
    say = {"durum": "okundu", "okunan": 0, "bozuk": 0, "kanitsiz": 0, "tekrar": 0, "reddedilen": {}, "satir": 0}
    kanit = {}
    for l in (kanit_metin or "").splitlines():
        try:
            k = json.loads(l)
        except ValueError:
            continue
        if isinstance(k, dict) and isinstance(k.get("sira"), int) and k.get("kanit"):
            kanit[k["sira"]] = str(k.get("zaman"))
    satirlar, gorulen = [], set()
    for sira, l in enumerate(metin.splitlines(), 1):
        if not l.strip():
            continue
        say["okunan"] += 1
        try:
            d = json.loads(l)
            if not isinstance(d, dict) or d.get("kaynak") != "konusma" or d.get("tur") not in KONUSMA_ESLE \
                    or not isinstance(d.get("ozet"), str) or not isinstance(d.get("zaman"), str):
                raise ValueError("alan")
            an = zaman_coz(d["zaman"])
        except (ValueError, TypeError, OverflowError):
            say["bozuk"] += 1
            continue
        if kanit.get(sira) != d["zaman"]:
            say["kanitsiz"] += 1                    # B3: kanıt eşi olmayan satır yayına çıkmaz (sayılır)
            continue
        ozet = " ".join(d["ozet"].split())
        kid = "%s|%s" % (iso(an), ozet)
        if kid in gorulen:
            say["tekrar"] += 1                      # aynı satır iki kez yazılmaz
            continue
        gorulen.add(kid)
        sebep = ozet_suz(ozet)
        if sebep:
            say["reddedilen"][sebep] = say["reddedilen"].get(sebep, 0) + 1
            continue
        etiket, sonuc = KONUSMA_ESLE[d["tur"]]
        satirlar.append(satir("konusma", kid, an, "sef", KONUSMA_TUR, sonuc, etiket, sahip="recla", ozet=ozet))
    say["satir"] = len(satirlar)
    return satirlar, say


def oku_konusma(yol=None):
    """Kaynak dosyası yoksa KURULMADI (0 değil: XJUqWH34:15); okunamazsa okunamadı. İkisi de toplamayı durdurmaz: öteki kaynaklar
    kendi başına doğrudur. Kanıt eşi yoksa her satır kanıtsız sayılır, yayına çıkmaz."""
    yol = pathlib.Path(yol or KONUSMA_YOL)
    if not yol.is_file():
        return [], {"durum": "kurulmadi", "satir": 0}
    try:
        metin = yol.read_text(encoding="utf-8")
        kyol = konusma_kanit_yolu(yol)
        kanit_metin = kyol.read_text(encoding="utf-8") if kyol.is_file() else None
    except (OSError, UnicodeError) as e:
        return [], {"durum": "okunamadi", "satir": 0, "neden": type(e).__name__}
    return konusma_satirlari(metin, kanit_metin)


def reddedilen_toplam(say):
    return sum((say or {}).get("reddedilen", {}).values())


# ——— Paket ————————————————————————————————————————————————————————————————————————————————————————————————
def yapi_suz(satirlar):
    """D3: yapı kapısından geçmeyen SATIR atlanır ve sayılır (bütün paket düşmez). Atlanan satır pakete girmediği için
    sızıntı değildir; metin kapısı (iğneler) yine bütün paket üzerinde DURUR, çünkü iz bulunması hata demektir."""
    gecen, atlanan = [], 0
    for s in satirlar:
        try:
            yapi_kapisi([s])
            gecen.append(s)
        except HareketDurdu:
            atlanan += 1
    return gecen, atlanan


def paketle(satirlar, gizli, simdi):
    """Saf (sınanabilir): tekilleştir → D2 pencere (son PENCERE_GUN gün; gelecek zaman atılır) → en yeni PAKET_UST →
    D3 satır başına yapı süzgeci → iki kapı. Dönüş (paket, sayaç)."""
    tekil = {}
    for s in satirlar:
        tekil[s["id"]] = s
    alt, ust = simdi - dt.timedelta(days=PENCERE_GUN), simdi + GELECEK_TOLERANS
    say = {"gelen": len(tekil), "pencere_disi": 0, "gelecek": 0, "kesilen": 0, "yapi_disi": 0}
    icerde = []
    for s in tekil.values():
        try:
            an = zaman_coz(s["zaman"])
        except (ValueError, KeyError, TypeError):
            say["yapi_disi"] += 1
            continue
        if an < alt:
            say["pencere_disi"] += 1
        elif an > ust:
            say["gelecek"] += 1
        else:
            icerde.append(s)
    icerde.sort(key=lambda s: (s["zaman"], s["id"]), reverse=True)
    if len(icerde) > PAKET_UST:
        say["kesilen"] = len(icerde) - PAKET_UST
        icerde = icerde[:PAKET_UST]
    gecen, atlanan = yapi_suz(icerde)
    say["yapi_disi"] += atlanan
    yapi_kapisi(gecen)
    paket = {"surum": SURUM, "satirlar": gecen}
    # İğneler (dizin · dal · akış adlarının sözcükleri) sabit sözlüklü alanlarda aranır; konuşma özeti kendi süzgecinden geçer
    # (ölçüldü 25 Eyl: 344 özetin 131'i "bağımsız · yanlış · kimlik" gibi sıradan sözcüklerle iğneye takılıyordu).
    metin_kapisi(json.dumps(ozetsiz(paket), ensure_ascii=False), gizli)
    ozet_kapisi(gecen)
    say["giden"] = len(gecen)
    return paket, say


def ozetsiz(paket):
    return dict(paket, satirlar=[dict(s, ozet=None) for s in paket["satirlar"]])


def ozet_kapisi(satirlar):
    """② METİN (özet): her dolu ozet süzgeçten geçmeli ve YASAK taşımamalı; yoksa paket DURUR (yapı süzgecinin arkasında emniyet)."""
    for i, s in enumerate(satirlar, 1):
        o = s.get("ozet")
        if o is None:
            continue
        if not isinstance(o, str) or ozet_suz(o) is not None or YASAK.search(o):
            raise HareketDurdu("metin: %d. satırın konuşma özeti süzgeçten geçmiyor" % i)
    return True


def paket_surumu(paket, surum):
    """Yazıcıya giden biçim. 2: bütün alanlar + kaynak durumu (0082). 1: 0078 alanları; konuşma satırı sürüm 1'de taşınamaz, gitmez."""
    if surum >= 2:
        return {"surum": 2, "satirlar": paket["satirlar"], "kaynaklar": paket.get("kaynaklar") or {}}
    return {"surum": 1, "satirlar": [{k: s[k] for k in ALANLAR_V1} for s in paket["satirlar"] if s["kaynak"] != "konusma"]}


def topla(n8n=True, simdi=None):
    simdi = simdi or dt.datetime.now(TR_SAAT)
    satirlar, gizli, notlar = [], set(), {}
    k, g, say = oku_kayit(simdi=simdi)
    satirlar += k; gizli |= g; notlar["kayit"] = dict(say, satir=len(k))
    gs, gg = oku_git(simdi=simdi)
    satirlar += gs; gizli |= gg; notlar["git"] = {"satir": len(gs)}
    anahtar = os.environ.get("N8N_API_KEY", "").strip()
    if n8n and anahtar:
        try:
            nsay = {}
            ns, ng = oku_n8n(anahtar, say=nsay)
            satirlar += ns; gizli |= ng
            notlar["n8n"] = dict(nsay, satir=len(ns), sinama=sum(1 for s in ns if s["tur"] == SINAMA_TUR))
        except (urllib.error.URLError, OSError, ValueError) as e:
            notlar["n8n"] = {"satir": 0, "atlandi": "okunamadı (%s)" % type(e).__name__}
    else:
        notlar["n8n"] = {"satir": 0, "atlandi": "N8N_API_KEY ortamda yok (kasa.sh n8n-api -- ile koş)"}
    notlar["events"] = {"satir": 0, "atlandi": "████ service yolu yok (kasada supabase-db yok), anon RLS []"}
    ks, ksay = oku_konusma()
    satirlar += ks; notlar["konusma"] = ksay
    paket, psay = paketle(satirlar, gizli, simdi)
    notlar["paket"] = psay
    paket["kaynaklar"] = kaynak_durumu(notlar)
    return paket, notlar, gizli


def kaynak_durumu(notlar):
    """Sayfanın kaynak satırı (0082 nabız.kaynaklar; beyaz liste: durum · satir · reddedilen · kanitsiz). Her kaynak ya okundu, ya
    okunamadı, ya kurulmadı. Kurulmamış kaynak 0 diye yazılmaz (XJUqWH34:15 "pretend" yasağı)."""
    n = notlar.get("n8n", {})
    k = notlar.get("konusma", {})
    out = {"git": {"durum": "okundu", "satir": notlar["git"]["satir"]},
           "kayit": {"durum": "okundu", "satir": notlar["kayit"]["satir"]},
           "akis": {"durum": "okunamadi"} if "atlandi" in n else {"durum": "okundu", "satir": n.get("satir", 0)},
           "olay": {"durum": "kurulmadi"}}
    if k.get("durum") == "okundu":
        out["konusma"] = {"durum": "okundu", "satir": k["satir"], "reddedilen": reddedilen_toplam(k), "kanitsiz": k.get("kanitsiz", 0)}
    else:
        out["konusma"] = {"durum": k.get("durum") or "kurulmadi"}
    return out


def gercek_mi(s):
    """D1: sayfanın "hareket" sayısına giren satır. Sınama ve eski sürüm çalışması ayrı sayılır; H1: konuşma kaydı da ayrı."""
    return s["tur"] not in (SINAMA_TUR, KONUSMA_TUR)


SATIR_ALAN = tuple(k for k in ALANLAR if k not in ("id", "sahip"))   # okuyucunun satırı: kimlik ve sahip dönmez


def ozet(satirlar, simdi, n=30, konusma=True, kaynaklar=None):
    """0078/0082 robot_hareket_oku() ile AYNI biçim (basılı son durum = canlı cevabın biçimi).
    D1: s24 · g7 · toplam · ilk ve dağılımlar yalnız GERÇEK iş; sınama24 · sinama7 · sinama_toplam ayrı.
    H1: konusma=False iken konuşma satırı hiç yok (robot_hareket_oku(n) varsayılanı: /robots bölümü); True iken listede ve
    konusma24 · konusma7 · konusma_toplam sayaçlarında (robot_hareket_oku(n, true): /robots/hareket)."""
    an = lambda s: zaman_coz(s["zaman"])
    gecmis = [s for s in satirlar if an(s) <= simdi and (konusma or s["kaynak"] != "konusma")]
    gercek = [s for s in gecmis if gercek_mi(s)]
    sinama = [s for s in gecmis if s["tur"] == SINAMA_TUR]
    konus = [s for s in gecmis if s["tur"] == KONUSMA_TUR]
    son24 = lambda xs: sum(1 for s in xs if an(s) > simdi - dt.timedelta(hours=24))
    son7 = lambda xs: [s for s in xs if an(s) > simdi - dt.timedelta(days=7)]
    s7 = son7(gercek)
    def dag(alan):
        d = {}
        for s in s7:
            d[s[alan]] = d.get(s[alan], 0) + 1
        return d
    son = []
    for s in sorted(gecmis, key=lambda s: (s["zaman"], s["id"]), reverse=True)[:n]:
        tr, en = ETIKET[s["etiket"]]
        son.append(dict({k: s.get(k) for k in SATIR_ALAN}, tr=tr, en=en))
    sayac = {"s24": son24(gercek), "g7": len(s7), "toplam": len(gercek),
             "ilk": min((s["zaman"] for s in gercek), default=None),
             "sinama24": son24(sinama), "sinama7": len(son7(sinama)), "sinama_toplam": len(sinama),
             "tur": dag("tur"), "sonuc": dag("sonuc"), "robot": dag("robot")}
    if konusma:
        sayac.update(konusma24=son24(konus), konusma7=len(son7(konus)), konusma_toplam=len(konus))
    o = {"surum": SURUM, "yazici": YAZICI_SURUM, "simdi": iso(simdi), "son_yazim": iso(simdi), "son": son, "sayac": sayac}
    if kaynaklar is not None:
        o["kaynaklar"] = kaynaklar
    return o


def sahip_ozet(satirlar, simdi, sahip, n=30, kaynaklar=None):
    """0082 robot_hareket_sahip_oku(sahip, n) ile AYNI biçim: /<sahip>/hareket.json'un cevabı. Yalnız o sahibin satırları; konuşma
    satırı zaten yalnız Recla'nındır. Müşteri portalına konuşma kaynağının durumu da gitmez. sayac.kaynak: son PENCERE_GUN günde
    bu sahibin satırlarının kaynağa göre dağılımı (kaynak satırında "okundu" kaynağın sayısı buradan)."""
    if sahip not in SAHIP:
        raise HareketDurdu("sahip kümede yok")
    kendi = [s for s in satirlar if s.get("sahip") == sahip]
    o = ozet(kendi, simdi, n=n, konusma=True)
    alt = simdi - dt.timedelta(days=PENCERE_GUN)
    d = {}
    for s in kendi:
        if alt < zaman_coz(s["zaman"]) <= simdi:
            d[s["kaynak"]] = d.get(s["kaynak"], 0) + 1
    o["sayac"]["kaynak"] = d
    o["sahip"] = sahip
    if kaynaklar is not None:
        o["kaynaklar"] = {k: v for k, v in kaynaklar.items() if sahip == "recla" or k != "konusma"}
    return o


def yazici_surumu(url=None):
    """Veritabanı yazıcısının sürümü (0082 uygulandı mı). Ortamda RECLA_HAREKET_YAZICI (1 | 2) varsa o; yoksa herkese açık okuyucunun
    cevabındaki "yazici" alanı (0082'nin okuyucusu 2 yazar, 0078'inki yazmaz). Okunamazsa 1: 0078 yazıcısı sürüm 2'yi REDDEDER
    (hepsi ya da hiç), sürüm 1 iki yazıcıya da gider. Dönüş (sürüm, neden)."""
    z = os.environ.get("RECLA_HAREKET_YAZICI", "").strip()
    if z in ("1", "2"):
        return int(z), "ortamdan"
    url = url or YOKLAMA_URL
    if not url.startswith("https://"):
        return 1, "yoklama adresi https değil"
    try:
        istek = urllib.request.Request(url, headers={"Accept": "application/json"})
        with urllib.request.urlopen(istek, timeout=30, context=ssl.create_default_context()) as f:
            v = json.loads(f.read().decode("utf-8"))
    except (urllib.error.URLError, OSError, ValueError) as e:
        return 1, "okuyucu okunamadı (%s)" % type(e).__name__
    if isinstance(v, dict) and v.get("yazici") == YAZICI_SURUM:
        return YAZICI_SURUM, "okuyucu yazici %d dedi" % YAZICI_SURUM
    return 1, "okuyucuda yazici alanı yok (0082 uygulanmadı)"


def gonder(paket):
    # D5: boş paket gönderilmez. Gönderilseydi nabız tazelenir, sayfa hiçbir iş görmeden "canlı" derdi.
    if not paket.get("satirlar"):
        raise HareketDurdu("boş paket: gönderilmedi (sayfa hiçbir iş görmeden 'canlı' demesin)")
    sir = os.environ.get("RECLA_HAREKET_SIR", "").strip()
    if not sir:
        raise HareketDurdu("RECLA_HAREKET_SIR yok: kasa.sh n8n-api,robot-hareket -- ile koş (şef kurar)")
    if not GONDER_URL.startswith("https://"):
        raise HareketDurdu("gönderim adresi https değil")
    istek = urllib.request.Request(GONDER_URL, data=json.dumps(paket).encode("utf-8"), method="POST")
    istek.add_header("Content-Type", "application/json")
    istek.add_header(GONDER_BASLIK, sir)
    try:
        with urllib.request.urlopen(istek, timeout=120, context=ssl.create_default_context()) as f:
            return f.status, f.read().decode("utf-8", "replace")[:300]
    except urllib.error.HTTPError as e:
        raise HareketDurdu("gönderim %d döndü" % e.code)


# ——— Sınama ——————————————————————————————————————————————————————————————————————————————————————————————
def sina():
    """KIRMIZI 1: müşteri adı · e-posta · jeton · mutlak yol · dal · sha taşıyan SAHTE kayıt dizini + commit + akış adı
    kurulur; toplayıcının çıktısında bu değerlerin HİÇBİRİ yoktur. KIRMIZI 2: satıra doğrudan sızdırılan her iz ve
    kümenin dışındaki her değer KAPIDA durur. YEŞİL: gerçek kayıt + git (n8n yoksa atlanır) kapıdan geçer."""
    import tempfile, shutil
    kok = pathlib.Path(tempfile.mkdtemp(prefix="hareket-sina-"))
    SIR = {"musteri": "Kırlangıç Nakliyat", "slug": "kirlangic", "eposta": "ali.veli@kirlangic-nakliyat.com.tr",
           "jeton": "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8", "yol": "/Users/ali/Documents/$/gizli.txt",
           "dal": "fiyat-kirlangic-ozel", "sha": "9f3c2a1b7e6d5c4b3a291807f6e5d4c3b2a19081", "telefon": "0532 111 22 33",
           "akis": "Recla - Kırlangıç Özel Akış (ali.veli@kirlangic-nakliyat.com.tr)", "gorev": "ÖZ-DENETİM Kırlangıç Nakliyat için"}
    try:
        R = kok / "Robotlar"
        d1 = R / "organizasyon" / "kayit" / ("20260924-101500-pr77-" + SIR["slug"]); d1.mkdir(parents=True)
        (d1 / "hukum.json").write_text(json.dumps({"pr": "77", "dal": SIR["dal"], "head_sha": SIR["sha"], "hukum": "drifted",
            "kanit": [SIR["yol"], SIR["eposta"]], "zaman": "2026-09-24T10:15:00+03:00", "model": "claude-opus-5",
            "depo": "uzayzihin/Recla"}), encoding="utf-8")
        d2 = R / "site" / "kayit" / ("20260924-111111-" + SIR["slug"] + "-ozdenetim"); d2.mkdir(parents=True)
        (d2 / "gorev.txt").write_text(SIR["gorev"] + "\n" + SIR["eposta"] + " " + SIR["jeton"] + " " + SIR["telefon"], encoding="utf-8")
        (d2 / "rapor.md").write_text("## Sonuç\n\n**KALDI**\n\n" + SIR["musteri"], encoding="utf-8")
        (d2 / "akis.jsonl").write_text(json.dumps({"type": "result", "is_error": False, "duration_ms": 61000,
            "result": SIR["musteri"] + " " + SIR["eposta"], "total_cost_usd": 3.2}) + "\n", encoding="utf-8")
        d3 = R / "satis" / "kayit" / ("20260924-121212-teklif-" + SIR["slug"]); d3.mkdir(parents=True)
        (d3 / "girdi.json").write_text(json.dumps({"isletme": SIR["musteri"], "kisi": "Ali Veli", "eposta": SIR["eposta"]}), encoding="utf-8")
        d4 = R / "kurulum" / "kayit" / "20260924-131313-yayin-recla"; d4.mkdir(parents=True)
        (d4 / "cikti.txt").write_text("| Canlıdaki | `%s` · %s |\n| Sonuç | **0 · eşit** |\n" % (SIR["sha"][:7], SIR["musteri"]), encoding="utf-8")
        d4b = R / "kurulum" / "kayit" / ("20260924-131400-yayin-" + SIR["slug"]); d4b.mkdir(parents=True)   # başka proje: alınmaz
        (d4b / "cikti.txt").write_text("| Sonuç | **0 · eşit** |\n", encoding="utf-8")
        d5 = R / "musteri-bulma" / "kayit" / (SIR["slug"] + "-leadler"); d5.mkdir(parents=True)
        (d5 / "leads.csv").write_text("ad,eposta\n%s,%s\n" % (SIR["musteri"], SIR["eposta"]), encoding="utf-8")
        (d5 / "olcum.json").write_text(json.dumps({"zaman": "2026-09-24T14:00:00+03:00", "hedef": SIR["musteri"]}), encoding="utf-8")
        simdi = dt.datetime(2026, 9, 24, 20, 0, tzinfo=TR_SAAT)
        ks, kg, _ = oku_kayit(R, simdi)
        akis_ad = {"W1": SIR["akis"], "W2": "Recla - Cron Retry (queued mesajları)"}
        cal = [{"id": "901", "workflowId": "W1", "status": "success", "startedAt": "2026-09-24T09:00:00.000Z", "stoppedAt": "2026-09-24T09:00:03.000Z"},
               {"id": "902", "workflowId": "W2", "status": "error", "startedAt": "2026-09-24T02:30:00.000Z", "stoppedAt": "2026-09-24T02:30:01.000Z"},
               {"id": "903", "workflowId": "W2", "status": "running", "startedAt": "2026-09-24T03:30:00.000Z"}]
        ns, ng = n8n_satirlari(akis_ad, cal, simdi.astimezone(dt.timezone.utc))
        # git kırmızısı: geçici depo, konu satırında müşteri adı + dal adı
        g = kok / "depo"; g.mkdir()
        e = dict(os.environ, GIT_AUTHOR_NAME="a", GIT_AUTHOR_EMAIL="a@b.c", GIT_COMMITTER_NAME="a", GIT_COMMITTER_EMAIL="a@b.c",
                 GIT_AUTHOR_DATE="2026-09-24T15:00:00+03:00", GIT_COMMITTER_DATE="2026-09-24T15:00:00+03:00")
        for a in (["init", "-q", "-b", "main"], ["commit", "-q", "--allow-empty", "-m", "ilk"],
                  ["checkout", "-q", "-b", SIR["dal"]], ["commit", "-q", "--allow-empty", "-m", SIR["musteri"] + " " + SIR["eposta"]],
                  ["checkout", "-q", "main"],
                  ["merge", "-q", "--no-ff", SIR["dal"], "-m", "Merge pull request #77 from uzayzihin/%s (robot: testler yeşil + denetçi aligned) %s" % (SIR["dal"], SIR["musteri"])]):
            subprocess.run(["git", "-C", str(g)] + a, check=True, env=e, capture_output=True)
        gs, gg = oku_git(g, "main", "2026-09-01")
        tum = ks + ns + gs
        yapi_kapisi(tum)
        paket = json.dumps({"surum": SURUM, "satirlar": tum}, ensure_ascii=False)
        kirmizi1 = []
        for ad, v in SIR.items():
            for parca in {v, katla(v)} | ({SIR["sha"][:7]} if ad == "sha" else set()):
                if parca in paket or katla(parca) in katla(paket):
                    kirmizi1.append(ad)
        assert not kirmizi1, "KIRMIZI 1 kaçtı: çıktıda %s var" % kirmizi1
        assert len(ks) == 5 and len(ns) == 2 and len(gs) == 1, (len(ks), len(ns), len(gs))
        beklenen = {("organizasyon", "denetim", "sapti", 77), ("site", "ozdenetim", "kaldi", None), ("satis", "kosu", "kaydedildi", None),
                    ("yayin", "yayin", "basarili", None), ("musteri-bulma", "kosu", "kaydedildi", None)}
        assert {(s["robot"], s["tur"], s["sonuc"], s["pr"]) for s in ks} == beklenen, ks
        assert {s["etiket"] for s in ns} == {"akis_diger", "akis_yeniden_deneme"} and {s["sonuc"] for s in ns} == {"basarili", "hata"}
        assert gs[0]["etiket"] == "birlesme_robot" and gs[0]["pr"] == 77
        metin_kapisi(paket, kg | ng | gg)          # iğneler yakalanmadan geçmeli (çıktı temiz)
        # KIRMIZI 2: satıra doğrudan iz
        tuzak = [("etiket", "Kırlangıç Nakliyat teklifi"), ("robot", "kirlangic"), ("tur", "denetim; drop table"),
                 ("sonuc", "geçti"), ("kanit_yolu", "https://github.com/uzayzihin/Recla/pull/77"), ("kanit_yolu", "/robots/../app"),
                 ("zaman", "24 Eylül 10:15"), ("pr", "77"), ("pr", 0), ("sure_sn", -1), ("kaynak", "supabase"), ("id", "abc"),
                 # H1/H2: sahip kümenin dışında · konuşma dışı satırda serbest metin · konuşma türü başka kaynakta · süzgeçsiz özet
                 ("sahip", "kirlangic"), ("ozet", "Kırlangıç Nakliyat için teklif yazıldı."), ("tur", "konusma"),
                 ("robot", "sef")]
        durdu = 0
        for alan, deger in tuzak:
            s = dict(tum[0]); s[alan] = deger
            try:
                yapi_kapisi([s]); raise AssertionError("KIRMIZI 2 kaçtı: %s=%r" % (alan, deger))
            except HareketDurdu:
                durdu += 1
        s = dict(tum[0]); s["not"] = "serbest"
        try:
            yapi_kapisi([s]); raise AssertionError("KIRMIZI 2 kaçtı: fazla alan")
        except HareketDurdu:
            durdu += 1
        metin_tuzak = [SIR["eposta"], SIR["jeton"], SIR["yol"], "https://recla.app/x", SIR["telefon"], "claude-opus-5",
                       SIR["dal"], SIR["sha"][:7], SIR["musteri"], "eyJhbGciOiJIUzI1NiJ9.abc"]
        for iz in metin_tuzak:
            try:
                metin_kapisi(paket[:-2] + ', "x": "%s"}' % iz.replace('"', ''), kg | ng | gg)
                raise AssertionError("KIRMIZI 2 metin kaçtı: %s…" % iz[:4])
            except HareketDurdu:
                durdu += 1
        # sayfa etiketleri kendi kapısından geçer (sözlükte yasak iz 0)
        metin_kapisi(json.dumps(ETIKET, ensure_ascii=False), set())
        sina_onarim(kok)
        sina_konusma(kok)
        # YEŞİL: gerçek kaynaklar (n8n anahtarı varsa o da). Kayıt kökü olmayan makinede (CI) atlanır ve bu SÖYLENİR.
        if not ROBOTLAR.is_dir():
            print("hareket sınama: KIRMIZI 1 çıktıda sır 0/%d · KIRMIZI 2 kapı %d/%d durdu · YEŞİL atlandı: kayıt kökü yok"
                  % (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak)))
            return
        p, notlar, _ = topla()
        print("hareket sınama: KIRMIZI 1 sahte kayıt 6 dizin + 3 çalışma + 1 birleşme → çıktıda sır 0/%d · "
              "KIRMIZI 2 kapı %d/%d durdu · YEŞİL gerçek paket %d satır %s" %
              (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak), len(p["satirlar"]),
               json.dumps({k: v.get("satir", v.get("giden")) for k, v in notlar.items()})))
    finally:
        shutil.rmtree(kok, ignore_errors=True)


def sina_onarim(kok):
    """PR #60 onarımının kırmızı örnekleri (her biri e2b99cf'de KIRMIZI, burada yeşil; PR gövdesinde eski kodla ölçümü):
    D1 sınama ayrımı · D2 6000 satırlık geçmiş · D3 bozuk kayıtlar · D5 boş paket · gelecek zaman. Ağ 0, yazma yalnız kok."""
    simdi = dt.datetime(2026, 9, 24, 20, 0, tzinfo=TR_SAAT)
    utc = simdi.astimezone(dt.timezone.utc)
    # ── D1 · akış adından sınıf; sınama "hareket" sayısına girmez ──
    ad = {"A": "Recla - Vapi Web Görüşmesi SINAMA İKİZİ (yalnız canlı tavan sınaması; kanal web-sinama) -eski 20260923-064305",
          "B": "Recla - Insider Testi (recla.app/insider-test → events insider.yanit + bildirim) [SINAMA 23 Eyl 2. koşu]",
          "C": "Recla - İşletme Teşhisi (recla.app/api/isletme → Claude → ders kimlikli teşhis) -eski 20260922-161203",
          "D": "Recla - Vapi Arama Özeti (end-of-call → events arama.ozet + hello@)",
          "E": "Recla - Cron Retry (queued mesajları)",
          "F": "Recla - Robot Hareketi (toplayıcı → robot_hareket, webhook)",
          "G": "Recla - İşletme Teşhisi (recla.app/api/isletme → Claude → ders kimlikli teşhis)"}
    t = lambda dk: (utc - dt.timedelta(minutes=dk)).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
    cal = [{"id": str(i), "workflowId": w, "status": st, "startedAt": t(dk), "stoppedAt": t(dk)}
           for i, (w, st, dk) in enumerate([("A", "success", 30), ("A", "success", 40), ("B", "success", 50), ("C", "success", 60),
                                            ("C", "success", 70), ("C", "success", 80), ("D", "success", 90), ("E", "error", 100),
                                            ("F", "success", 110), ("G", "success", 120)])]
    ns, _ = n8n_satirlari(ad, cal, utc)
    sinif = {(s["etiket"], s["tur"]) for s in ns}
    assert sinif == {("akis_sinama", "sinama"), ("akis_eski_surum", "sinama"), ("akis_sesli_ozet", "akis_calismasi"),
                     ("akis_yeniden_deneme", "akis_calismasi"), ("akis_isletme_teshisi", "akis_calismasi")}, sinif
    o = ozet(ns, simdi)
    d1 = (o["sayac"]["s24"], o["sayac"]["sinama24"], len(ns))
    assert d1 == (3, 6, 9), d1                      # 10 çalışma: 1 kendi akışı (sayılmaz) · 3 sınama · 3 eski sürüm · 3 gerçek
    assert all(s["etiket"] != "akis_isletme_teshisi" for s in ns if s["tur"] == "sinama")   # eski sürüm "teşhis hazırlandı" DEMEZ
    # ── D2 · 6000 satırlık geçmiş (60 gün × 100) → pakete yalnız son 30 gün; 30 günde 6000 → en yeni 4000 ──
    R = kok / "Robotlar-d2"
    for i in range(6000):
        an = simdi - dt.timedelta(minutes=14 * i + 7)           # 6000 × 14 dk ≈ 58 gün
        (R / "site" / "kayit" / an.strftime("%Y%m%d-%H%M%S-is")).mkdir(parents=True)
    ks, kg, _ = oku_kayit(R, simdi)
    p, say = paketle(ks, kg, simdi)
    alt = simdi - dt.timedelta(days=PENCERE_GUN)
    assert len(ks) == 6000 and 0 < len(p["satirlar"]) <= PAKET_UST and say["pencere_disi"] > 0, (len(ks), say)
    assert all(zaman_coz(s["zaman"]) >= alt for s in p["satirlar"]), "pencere dışı satır pakette"
    yogun = [satir("kayit", "x%d" % i, simdi - dt.timedelta(minutes=7 * i + 1), "site", "kayit", "kaydedildi", "is_kaydi")
             for i in range(6000)]                               # 6000 × 7 dk ≈ 29 gün: hepsi pencerede
    p2, say2 = paketle(yogun, set(), simdi)
    assert len(p2["satirlar"]) == PAKET_UST and say2["kesilen"] == 2000 and p2["satirlar"][0]["id"] == yogun[0]["id"], say2
    # ── D3 · bozuk kayıtlar toplamayı düşürmez ──
    B = kok / "Robotlar-d3"
    def dz(robot, ad_):
        d = B / robot / "kayit" / ad_; d.mkdir(parents=True); return d
    (dz("organizasyon", "20260924-101500-pr1") / "hukum.json").write_text(json.dumps(
        {"pr": 123456, "hukum": "aligned", "zaman": "2026-09-24T10:15:00+03:00"}), encoding="utf-8")        # pr aralık dışı
    (dz("organizasyon", "20260924-101600-pr2") / "hukum.json").write_text("{bozuk json", encoding="utf-8")   # JSON bozuk
    (dz("organizasyon", "20260924-101700-pr3") / "hukum.json").write_text("[1,2]", encoding="utf-8")         # nesne değil
    (dz("organizasyon", "20260924-101800-pr4") / "hukum.json").write_text(json.dumps(
        {"pr": 4, "hukum": "aligned", "zaman": "2026-09-24T10:18:00.12Z"}), encoding="utf-8")                # 3.9'un tanımadığı kesir
    (dz("musteri-bulma", "a-leadler") / "olcum.json").write_text(json.dumps({"zaman": "2026-09-24T10:00:00.12Z"}), encoding="utf-8")
    (dz("musteri-bulma", "b-leadler") / "olcum.json").write_text(json.dumps({"zaman": "2026-02-30T10:00:00"}), encoding="utf-8")  # yok gün
    (dz("site", "20260924-102000-is") / "akis.jsonl").write_bytes(b"\xff\xfe\x00bozuk\n")                    # sonuç satırı yok
    (dz("site", "20260924-102100-is") / "not.txt").write_text("ok", encoding="utf-8")
    ks3, kg3, say3 = oku_kayit(B, simdi)
    p3, psay3 = paketle(ks3, kg3, simdi)
    beklenen = {("organizasyon", None), ("organizasyon", 4), ("musteri-bulma", None), ("site", None)}
    bulunan = {(s["robot"], s["pr"]) for s in p3["satirlar"]}
    assert bulunan == beklenen and len(p3["satirlar"]) == 5, (bulunan, len(p3["satirlar"]), say3)
    assert say3["bozuk"] == 3 and say3.get("pr_aralik_disi") == 1, say3
    pr4 = next(s for s in p3["satirlar"] if s["pr"] == 4)
    assert pr4["zaman"] == "2026-09-24T13:18:00+03:00", pr4["zaman"]     # kesirli Z zamanı doğru saate çözüldü
    kotu_n8n = {}
    n8n_satirlari({"W": "Recla - Cron Retry"}, [{"id": "1", "workflowId": "W", "status": "error", "startedAt": "dün"},
                                                 {"id": "2", "workflowId": "W", "status": "error", "startedAt": t(5)}], utc, say=kotu_n8n)
    assert kotu_n8n.get("bozuk") == 1
    # ── D5 · boş paket gönderilmez (ağa çıkmadan durur) + gelecek zamanlı satır pakete girmez ──
    try:
        gonder({"surum": SURUM, "satirlar": []}); raise AssertionError("D5 kaçtı: boş paket gönderilecekti")
    except HareketDurdu:
        pass
    ileri = satir("kayit", "ileri", simdi + dt.timedelta(hours=2), "site", "kayit", "kaydedildi", "is_kaydi")
    p5, say5 = paketle([ileri, yogun[0]], set(), simdi)
    assert len(p5["satirlar"]) == 1 and say5["gelecek"] == 1, say5
    print("hareket onarım sınaması: D1 10 çalışma → gerçek %d · sınama %d (kendi akışı 0) · D2 6000 satırlık geçmiş → paket %d "
          "(pencere dışı %d) · 30 günde 6000 → %d (kesilen %d) · D3 bozuk %d + pr aralık dışı %d → toplama sürdü, %d satır · "
          "D5 boş paket durdu · gelecek zaman 1 → 0"
          % (d1[0], d1[1], len(p["satirlar"]), say["pencere_disi"], len(p2["satirlar"]), say2["kesilen"],
             say3["bozuk"], say3["pr_aralik_disi"], len(p3["satirlar"])))


KONUSMA_KIRMIZI = [   # (beklenen sebep, özet): her biri süzgeçte KALMALI; sebep ilk tutan sınıf
    ("kisi", "Ali Veli ile görüşmenin notları kayda geçti."),
    ("kisi", "Karar verici Hanife Hanım onay yazısını bekliyor."),
    ("kisi", "Toplantıda Kırlangıç Nakliyat için yeni plan konuşuldu."),
    ("kisi", "Genel müdür toplantıda onay verdi ve süreç başladı."),
    ("eposta", "Rapor ali.veli@kirlangic-nakliyat.com.tr adresine iletildi."),
    ("telefon", "Müşteri 0532 111 22 33 numarasından geri arandı."),
    ("adres", "Sonuç https://ornek.com.tr/rapor sayfasında yayında."),
    ("adres", "Ofis Atatürk Mahallesi Çiçek Sokak No: 5 adresine taşındı."),
    ("adres", "recla.app için yeni ölçüm fişi tamamlandı."),
    ("fiyat", "Pilot için aylık 600 dolar konuşuldu."),
    ("fiyat", "Paket aylık 1.500 ₺ olarak yazıldı."),
    ("fiyat", "Fiyat sayfasındaki tutarsızlık düzeltildi."),
    ("arac", "Akış n8n üzerinde yeniden kuruldu."),
    ("arac", "Rapor Reader Claude tarafından yazıldı."),
    ("musteri", "Supervise için yeni ölçüm tamamlandı."),
    ("kaynak", "Kampüsteki yeni modül okunup karta döküldü."),
    ("terim", "Yeni ders kartları motora eklendi."),
    ("sir", "Anahtar ghp" + "_ABCdef1234567890abcd kasaya kondu."),   # sahte; sır tarayıcıları için parçalı yazıldı
    ("ic_iz", "Düzeltme hareket.py dosyasında yapıldı."),
    ("ic_iz", "Değişiklik 9f3c2a1 özetiyle birleşti."),
    ("bicim", "Kısa not."),
    ("bicim", "Bu satır — uzun tire taşıdığı için yayına çıkmaz."),
]
KONUSMA_YESIL = [
    "Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi.",
    "Türkçe metin eşleştirme kuralı kalıcı standart olarak yazıldı.",
    "PR #36'nın son turunda kalan 3 kusur hedefli düzeltmeyle kapatıldı.",
    "25 Eylül'ün bütün kullanıcı mesajları tek dosyada toplandı.",
    "Umut verici bir sonuç ölçüldü; ikinci tur sıfır hatayla bitti.",
    "Recla'nın kendi ölçüm portalı kuruldu ve GEO ölçüm fişi tamamlandı.",
]


def sina_konusma(kok):
    """H1 kırmızı/yeşil (dosya OKUMAZ; tek yazım denemesi kok altında ve kapıda durmalı, yazılan dosya 0):
    K1 süzgeç: KONUSMA_KIRMIZI'nin her satırı beklenen sebeple kalır, KONUSMA_YESIL'in her satırı geçer.
    K2 dosya kuralları: bozuk JSON · bilinmeyen tür · kanıtsız satır · aynı satır iki kez → sayılır, pakete girmez.
    K3 kurulmadı: dosya yoksa durum "kurulmadi", 0 değil.
    K4 emniyet: süzgeçten kaçmış özet (satıra doğrudan) yapı kapısında, paket metin kapısında ve anlık yazımda DURUR; yazılan dosya 0.
    K5 sahip: müşteri adı taşıyan dizin/dal/akış o müşterinin; konuşma satırı Recla'nın; müşteri anlık dosyasında konuşma 0."""
    simdi = dt.datetime(2026, 9, 25, 17, 0, tzinfo=TR_SAAT)
    yanlis = [(b, ozet_suz(o), o) for b, o in KONUSMA_KIRMIZI if ozet_suz(o) != b]
    assert not yanlis, "K1 kırmızı kaçtı ya da başka sebeple kaldı: %s" % yanlis
    gecmeyen = [(ozet_suz(o), o) for o in KONUSMA_YESIL if ozet_suz(o) is not None]
    assert not gecmeyen, "K1 yeşil süzgeçte kaldı: %s" % gecmeyen
    # K2: bir dosya kuruluyormuş gibi metin (yazılmaz)
    z = lambda dk: iso(simdi - dt.timedelta(minutes=dk))
    satirlar = [{"zaman": z(50), "ozet": KONUSMA_YESIL[0], "tur": "is", "kaynak": "konusma"},
                {"zaman": z(50), "ozet": KONUSMA_YESIL[0], "tur": "is", "kaynak": "konusma"},          # tekrar
                {"zaman": z(40), "ozet": KONUSMA_KIRMIZI[0][1], "tur": "karar", "kaynak": "konusma"},  # kişi adı
                {"zaman": z(30), "ozet": KONUSMA_YESIL[1], "tur": "bilinmeyen", "kaynak": "konusma"},  # bozuk
                {"zaman": z(20), "ozet": KONUSMA_YESIL[2], "tur": "hata", "kaynak": "konusma"},        # kanıtsız (zaman tutmaz)
                {"zaman": z(10), "ozet": KONUSMA_YESIL[3], "tur": "ders", "kaynak": "konusma"}]
    metin = "\n".join(json.dumps(s, ensure_ascii=False) for s in satirlar) + "\n{bozuk\n\n"
    kanit = "\n".join(json.dumps({"zaman": s["zaman"] if i != 4 else z(99), "sira": i + 1, "okuyucu": ["x"], "kanit": "x"})
                      for i, s in enumerate(satirlar))
    ks, ksay = konusma_satirlari(metin, kanit)
    beklenen = {"okunan": 7, "bozuk": 2, "kanitsiz": 1, "tekrar": 1, "satir": 2}
    assert {k: ksay[k] for k in beklenen} == beklenen and ksay["reddedilen"] == {"kisi": 1}, ksay
    assert {(s["etiket"], s["sonuc"], s["robot"], s["tur"], s["sahip"]) for s in ks} == {
        ("konusma_is", "kaydedildi", "sef", "konusma", "recla"), ("konusma_ogrenme", "kaydedildi", "sef", "konusma", "recla")}, ks
    ks2, _ = konusma_satirlari(metin, kanit)
    assert [s["id"] for s in ks] == [s["id"] for s in ks2], "aynı satırın kimliği koşudan koşuya değişmemeli (tekilleştirme)"
    _, ksay_k = konusma_satirlari(metin, None)
    assert ksay_k["satir"] == 0 and ksay_k["kanitsiz"] == 5, ksay_k
    # K3
    _, yok = oku_konusma(kok / "olmayan" / "hareket-konusma.jsonl")
    assert yok == {"durum": "kurulmadi", "satir": 0}, yok
    # K4: süzgeci atlayan özet
    kotu = dict(ks[0], id="e" * 40, ozet=KONUSMA_KIRMIZI[4][1])
    durdu = 0
    try:
        yapi_kapisi([kotu]); raise AssertionError("K4 yapı kaçırdı")
    except HareketDurdu:
        durdu += 1
    try:
        ozet_kapisi([kotu]); raise AssertionError("K4 özet kapısı kaçırdı")
    except HareketDurdu:
        durdu += 1
    p, psay = paketle(ks + [kotu], set(), simdi)
    assert len(p["satirlar"]) == 2 and psay["yapi_disi"] == 1, psay                       # D3 gibi: satır atlanır, sayılır
    yol = kok / "anlik-sina.json"
    o = ozet(ks, simdi, n=10)
    o["son"][0]["ozet"] = KONUSMA_KIRMIZI[5][1]
    try:
        anlik_yaz(o, yol); raise AssertionError("K4 anlık yazım kaçırdı")
    except HareketDurdu:
        durdu += 1
    assert not yol.exists(), "K4: kapı durdu ama dosya yazılmış"
    # K5: sahip
    assert sahip_bul("20260922-2058-geo-supervise") == "supervise" and sahip_bul("20260922-2349-geo-recla") == "recla"
    assert sahip_bul("fiyat-supervise-9tur") == "supervise" and sahip_bul("Recla - Cron Retry (queued)") == "recla"
    assert sahip_bul("supervised-learning") == "recla", "sözcük olarak geçmeli, önek değil"
    diger = satir("kayit", "x/1", simdi - dt.timedelta(minutes=5), "kurulum", "kosu", "basarili", "geo_teshis", sahip="supervise")
    sv = sahip_ozet(ks + [diger], simdi, "supervise", kaynaklar={"konusma": {"durum": "okundu", "satir": 2}, "git": {"durum": "okundu"}})
    rc = sahip_ozet(ks + [diger], simdi, "recla")
    assert [r["etiket"] for r in sv["son"]] == ["geo_teshis"] and "konusma" not in sv["kaynaklar"], sv
    assert all(r["kaynak"] == "konusma" for r in rc["son"]) and len(rc["son"]) == 2, rc
    # gerçek dosya (varsa): alınan her özet YASAK ve eski tabir taşımaz (süzgeç üst küme)
    gercek = ""
    if KONUSMA_YOL.is_file():
        rs, rsay = oku_konusma()
        kacan = [s["ozet"][:40] for s in rs if YASAK.search(s["ozet"]) or _OZ_TERIM.search(s["ozet"])]
        assert not kacan, kacan
        gercek = " · gerçek dosya: okunan %d · alınan %d · süzgeçte kalan %d · alınanlarda yasak iz 0" % (
            rsay.get("okunan", 0), rsay.get("satir", 0), reddedilen_toplam(rsay))
    print("hareket konuşma sınaması: K1 kırmızı %d/%d kaldı (sebebiyle) · yeşil %d/%d geçti · K2 bozuk 2 · kanıtsız 1 · tekrar 1 → "
          "2 satır · K3 dosya yok → kurulmadi · K4 süzgeçsiz özet %d/3 kapıda durdu, yazılan dosya 0 · K5 sahip ayrımı%s"
          % (len(KONUSMA_KIRMIZI), len(KONUSMA_KIRMIZI), len(KONUSMA_YESIL), len(KONUSMA_YESIL), durdu, gercek))


def anlik_yaz(o, yol):
    """Basılı son durum dosyası: ÖNCE kapılar (metin · her satırın özeti), SONRA yazım. Kapı durursa yazılan dosya 0."""
    metin = json.dumps(o, ensure_ascii=False, indent=0) + "\n"
    metin_kapisi(json.dumps(dict(o, son=[dict(r, ozet=None) for r in o["son"]]), ensure_ascii=False), set())
    ozet_kapisi(o["son"])
    pathlib.Path(yol).write_text(metin, encoding="utf-8")
    return len(metin)


def konusma_notu(k):
    """Toplayıcı çıktısındaki konuşma satırı: okunan · alınan · gizlilik süzgecinin sebep sebep reddettiği · kanıtsız · tekrar."""
    if (k or {}).get("durum") != "okundu":
        return "konuşma: %s" % ((k or {}).get("durum") or "kurulmadi")
    red = k.get("reddedilen", {})
    dokum = " · ".join("%s %d" % (SEBEP_AD[s], red[s]) for s in GIZLILIK_SEBEP + YAYIN_SEBEP if red.get(s))
    return ("konuşma: okunan %d · alınan %d · süzgeçte kalan %d (%s) · kanıtsız %d · tekrar %d · bozuk %d"
            % (k["okunan"], k["satir"], reddedilen_toplam(k), dokum or "yok", k.get("kanitsiz", 0), k.get("tekrar", 0), k.get("bozuk", 0)))


def main(argv):
    if "--sina" in argv:
        return sina()
    if "--sozluk-json" in argv:
        print(json.dumps({"etiket": ETIKET, "robot": ROBOT, "tur": TUR, "sonuc": SONUC, "kaynak": KAYNAK, "kanit": KANIT,
                          "sahip": SAHIP}, ensure_ascii=False, indent=1))
        return
    simdi = dt.datetime.now(TR_SAAT)
    paket, notlar, _ = topla(simdi=simdi)
    if "--anlik" in argv:
        yol = pathlib.Path(argv[argv.index("--anlik") + 1])
        o = ozet(paket["satirlar"], simdi, n=500, kaynaklar=paket.get("kaynaklar"))
        anlik_yaz(o, yol)
        sy = o["sayac"]
        print("anlık: %s · %d satır · gerçek iş: son 24 saat %d · 7 gün %d · sınama ve eski sürüm (ayrı): 24 saat %d · 7 gün %d"
              " · konuşma kaydı (ayrı): 24 saat %d · 7 gün %d"
              % (yol.name, len(o["son"]), sy["s24"], sy["g7"], sy["sinama24"], sy["sinama7"], sy["konusma24"], sy["konusma7"]))
    if "--sahip-anlik" in argv:
        i = argv.index("--sahip-anlik")
        sahip, yol = argv[i + 1], pathlib.Path(argv[i + 2])
        o = sahip_ozet(paket["satirlar"], simdi, sahip, n=30, kaynaklar=paket.get("kaynaklar"))
        anlik_yaz(o, yol)
        print("sahip anlık: %s · %s · %d satır · kaynak %s" % (sahip, yol.name, len(o["son"]), json.dumps(o["sayac"]["kaynak"])))
    if "--gonder" in argv:
        surum, neden = yazici_surumu()
        p = paket_surumu(paket, surum)
        durum, govde = gonder(p)
        print("gönderildi: %d satır → %d · %s · paket %s · yazıcı sürüm %d (%s) · %s%s" % (
            len(p["satirlar"]), durum, govde[:200], json.dumps(notlar["paket"], ensure_ascii=False), surum, neden,
            konusma_notu(notlar.get("konusma")), "" if surum >= 2 else " · konuşma satırı GÖNDERİLMEDİ (sürüm 1 taşıyamaz)"))
    if "--kuru" in argv:
        if "--json" in argv:
            surum = int(argv[argv.index("--surum") + 1]) if "--surum" in argv else 1
            print(json.dumps(paket_surumu(paket, surum), ensure_ascii=False, indent=1))
            return
        say = {}
        for s in paket["satirlar"]:
            say[s["tur"]] = say.get(s["tur"], 0) + 1
        print("KURU (yazma yok) · %d satır · gerçek %d · sınama ve eski sürüm %d · konuşma kaydı %d · %s" % (
            len(paket["satirlar"]), sum(1 for s in paket["satirlar"] if gercek_mi(s)),
            sum(1 for s in paket["satirlar"] if s["tur"] == SINAMA_TUR),
            sum(1 for s in paket["satirlar"] if s["tur"] == KONUSMA_TUR), json.dumps(say, ensure_ascii=False)))
        print(konusma_notu(notlar.get("konusma")))
        sahip = {}
        for s in paket["satirlar"]:
            sahip[s["sahip"]] = sahip.get(s["sahip"], 0) + 1
        print("sahip: %s" % json.dumps(sahip, ensure_ascii=False))
        print("kaynaklar: %s" % json.dumps(notlar, ensure_ascii=False))
        for s in paket["satirlar"][:12]:
            print("  %s  %-13s %-15s %-10s %-5s %s" % (s["zaman"][:16], s["robot"], s["tur"], s["sonuc"], s["pr"] or "", ETIKET[s["etiket"]][0]))
    if not any(a in argv for a in ("--anlik", "--gonder", "--kuru", "--sahip-anlik")):
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
