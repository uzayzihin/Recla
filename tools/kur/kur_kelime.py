#!/usr/bin/env python3
"""F5 kelime katmanı · "müşteri" sitede 0 (fark listesi 2 Eki · şef Recla Move; prototip/tek-site · basım EN SONDA).

Kullanıcı 1 Eki 00:4x: "tamam bizde musterilere bir daha musteri demicez. cok igrenc" (hafıza musteri-kelimesi-yok).
Yerine gelecek kelime dersten (hafıza ad-karari-dersten). Kesin kelime ders robotundan gelene kadar ders kararı dosyasındaki kelime:
Bilinc/orkestra/plan-anlik/20261001-AD-TABLOSU-SONUC.md
  · iş ortağı: Recla'nın çalıştığı, ödeyen taraf (:24 aday 1 · "Öneri": SM "business partner frame", Qum1SJjG :4441/:4469)
  · aday     : henüz ödememiş (:28 "prospect")
  · alıcı    : işletmenin kendi alıcısı (:15 "customer · client'ın kendi alıcısı")
Kelime değişirse YALNIZ KELIME tablosu değişir (A /app'te aynı modülü kullanabilir).

Basılı sayfanın bütün metni (görünen metin, TR/EN sözlükleri, meta, alt/aria, JSON-LD) dönüştürülür; adresler (musteri-… ASCII) ve kod
adları zaten "ü/ş" taşımaz, dokunulmaz. Anlam bağlamdan seçilir (ALICI_* örüntüleri), ek Türkçe kurala göre çekilir; tanınmayan ek
görülürse sayfa BASILMAZ (tabloya eklenmeden geçmez). Dış ad (DIS_AD, ör. firma adı "Müşterimetre") değişmez.

  python3 tools/kur/kur_kelime.py --sina            # kırmızı/yeşil örnekler, yazmaz
  python3 tools/kur/kur_kelime.py --say [dosya…]    # kalan "müşteri" (dış ad ve DKS §AW robot adı hariç), yazmaz
  python3 tools/kur/kur_kelime.py --bas [dosya…]    # yayımlanan sayfalara uygular (varsayılan: /app ve /pb hariç bütün sayfalar + METIN_DOSYA)
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kur_kampus import kampus_sil

K = pathlib.Path(__file__).resolve().parents[2]
KELIME = {"ortak": "iş ortağı", "alici": "alıcı", "aday": "aday"}
DIS_AD = ("Müşterimetre",)
HARIC = {"app/index.html", "pb/index.html"}            # /app (A, madde 6) · /pb (kural 2)
HARIC |= {"app/uygulama/index.html"}            # tek tam (3 Eki): canlı uygulama kopyası, /app gibi katman dışı (uygulama kodu dizgeleri)
# Ayrık E dallarının sayfaları (e-zincir-menu · e-kucuk-sayfa) o dallar birleşene dek bu katmanın dışında: dosyaların sahibi o dallar;
#   birleşince bu küme boşaltılır ve katman onlara da uygulanır (test/yayin-ic-iz AYRI_DAL listesiyle aynı).
# e-zincir-menu (2 Eki · şef ek): /zincir sayfaları da listeden çıktı (e-kucuk-sayfa ile birlikte küme boş); katman hepsine uygulanır.
AYRI_DAL = set()
HARIC = HARIC | AYRI_DAL
YAYIN_DISI = ("tools/", "node_modules/", "docs/", "outputs/", "test/", ".git/")
# Yayımlanan düz metin dosyaları: sayfalarla aynı kural ve aynı alıntı/ölçülmüş sorgu koruması. llms.txt'nin "## Cevaplar" bölümünü
#   kur_cevap.py yazar; o da yazmadan önce bu katmandan geçirir (kur_cevap.kelime_katmani), sonradan koşması kelimeyi geri getirmez.
METIN_DOSYA = ("llms.txt",)

# "iş ortağı" bileşik ad: ek tablosu açık (müşteri + ek → iş ortağı biçimi). Tabloda olmayan ek → DURUR.
ORTAK_EK = {
    "": "iş ortağı", "yi": "iş ortağını", "ye": "iş ortağına", "nin": "iş ortağının", "de": "iş ortağında", "den": "iş ortağından",
    "yle": "iş ortağıyla", "dir": "iş ortağıdır", "si": "iş ortağı", "sini": "iş ortağını", "sine": "iş ortağına", "sinin": "iş ortağının",
    "sinde": "iş ortağında", "sinden": "iş ortağından", "siyle": "iş ortağıyla", "m": "iş ortağım", "mi": "iş ortağımı", "me": "iş ortağıma",
    "min": "iş ortağımın", "mde": "iş ortağımda", "n": "iş ortağın", "ni": "iş ortağını", "ne": "iş ortağına", "nin_2": "", "nde": "iş ortağında",
    "nle": "iş ortağınla", "miz": "iş ortağımız", "mizi": "iş ortağımızı", "niz": "iş ortağınız", "nizi": "iş ortağınızı", "nize": "iş ortağınıza",
    "ler": "iş ortakları", "leri": "iş ortakları", "lerin": "iş ortaklarının", "lere": "iş ortaklarına", "lerde": "iş ortaklarında",
    "lerden": "iş ortaklarından", "lerle": "iş ortaklarıyla", "lerim": "iş ortaklarım", "lerimi": "iş ortaklarımı", "lerimiz": "iş ortaklarımız",
    "leriniz": "iş ortaklarınız", "lerinizi": "iş ortaklarınızı", "lerinin": "iş ortaklarının", "leriyle": "iş ortaklarıyla", "lerine": "iş ortaklarına",
    "lerinde": "iş ortaklarında", "lerini": "iş ortaklarını",
}
ORTAK_EK.pop("nin_2")
# Alıcı anlamı (işletmenin kendi alıcısı): sözcüğün önü/arkası. Gerisi iş ortağı (Recla'nın ödeyen tarafı ya da kullanıcının ilk iş ortağı).
ALICI_ARKA = re.compile(r"^(soracağ|kaçağ|kaçan|kaçır|kayb|yorum|hizmet|hareket|geçmiş|soru|derd|dert|gelm|gelir|geliyor|gelen|başına|takip|"
                        r"deneyim|memnun|sadakat|şikâyet|şikayet|randevu|sipariş|ziyaret|dönüş|dönmes|akış|yolculu|geri|seni|sizi|orada|nerede|"
                        r"nereden|bekledi|alma|alır|alıyor|yapay|farkında|hatırlatma|kop|sohbet|konuş|arayıp|arıyor|arar|getir|kazandır|başı)", re.I)
ALICI_ARKA3 = re.compile(r"^(yorum|soracağ|cümle|kaç|kayb|kop|nerede|nereden)", re.I)   # üç sözcük ileriye kadar
ALICI_ON = re.compile(r"^(gelen|arayan|bekleyen|kaçan|kaçırılan|dolduran|ilginin|trafiğin|almamış|yerel|değerli|tıklamanın|işletmende|"
                      r"işletmede|siten|sitende|sitenin|salonun|dükkânın|dükkanın|restoranın|potansiyel|mevcut|sadık|mutlu|"
                      r"kaybedilen|kaybettiğin|kaybettiğiniz|yerine|aranan)$", re.I)
# C2 · B5 (denetçi 2 Eki): bulunan kişi henüz ödememiştir → "aday" (AD-TABLOSU-SONUC.md:16 «prospect · henüz ödememiş aday», :29 «kişi henüz
#   ödememişse … aday»). "müşteri bulma/bulan/bulmak…" → "aday bulma…"; "müşteriler bulmak" → "adaylar bulmak". İyelikli biçim ("ilk müşterimi
#   bulurum") ödeyen ilk iş ortağını anlatır, değişmez.
ADAY_ARKA = re.compile(r"^bul", re.I)
ROBOT_AD = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])[Mm]üşteri bulma robot[a-zçğıöşü]*")   # DKS §AW: robotun adı, aday kuralının dışında
ADAY_EK = {"": "aday", "ler": "adaylar"}
ALICI_IYELIK = re.compile(r"^(işletmenin|firmanın|markanın|salonun|kliniğin)$", re.I)   # "işletmenin müşterisi" = alıcı ("Recla'nın kendi müşterisi" = iş ortağı)
# Gözle denetlenen özel ifadeler (önce uygulanır; birebir).
OZEL = (("kısa bir müşteri yorumudur", "kısa bir iş ortağı yorumudur"),     # ilk projenin referans sözü: iş ortağından
        ("Hedef müşteri (lead)", "Hedef aday (lead)"),
        ("müşterinin soracağı soruları", "müşterinin soracağı soruları"))   # işletmenin kendi müşterisi (DKS §AV: "müşteri" kalır; "iş ortağı" seçilmesin diye satır durur)
# Alıntı: ölçülmüş sorgu kaydı birebir kalır (span.m-ham: "Sorulan 8 soru, birebir") · <q> · <blockquote>.
ALINTI = re.compile(r'<span class="m-ham">[^<]*</span>|<q[\s>].*?</q>|<blockquote[\s>].*?</blockquote>', re.S)
# Birleştirme (şef [2480c3] 2 Eki, test cevap-sayfalari: ölçülmüş sorgu tablo/başlık/bağlantıda değişmişti): tipografik tırnaklı alıntı
#   (“…” · «…» · ‘…’) birebir kalır; KELIME_KORUMA=0 bu ve aşağıdaki ölçüm kaydı korumasını kapatır (yalnız kırmızı örnek için).
import os as _os
KORUMA = _os.environ.get("KELIME_KORUMA", "1") != "0"
if KORUMA:
    ALINTI = re.compile(ALINTI.pattern + r'|“[^”<]{1,300}”|«[^»<]{1,300}»|‘[^’<]{1,300}’', re.S)
# Ölçülmüş sorgunun birebir metni başka hücrede de geçer (ör. /recla/musteri-ozet tablo satırı): bas() m-ham'lardan toplar, her yerde korunur.
SORGU = set()
SORGU_OLCUM = set()   # ölçüm kaydı sorguları: yalnız öğenin bütün metni (>…<) · JSON dizgesi ("…") · tırnak içinde korunur
SOZ = re.compile(r"(?<![0-9A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])([Mm]üşteri)([a-zçğıöşüâîû]*)")
ADAY = re.compile(r"(?<![0-9A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû])([Mm])üşteri aday([a-zçğıöşü]*)")
ETIKET = re.compile(r"<[^>]*>|&[a-z]+;|&#\d+;|\\[nrt\"/]")
SOZCUK = re.compile(r"[0-9A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû]+")


# İç unvan katmanı (birleştirme onarım 1 · şef Recla Move [87765c] 2 Eki ad kararı; dayanak ANLAŞMA-VAAT D9 + PARALEL-E-DALGASI ⛔ BAĞLAM
#   "İç unvan yok (… "Lider robot", Recla Move) iş ortağının gördüğü sayfada" + S4 kullanıcının adları): şef çevirisi "lider robot" → "Recla";
#   rol unvanla değil eylemle ("bir lider robot işi böler" → "Recla işi böler"; "GEO Robotu · lider robot" → "GEO Robotu"); yeni unvan yok.
#   "Recla Move" (iç açılış sözü) → "açılış". Sıra önemli: kalıp ifadeler genel biçimlerden önce. Alıntı/ölçülmüş sorgu içinde birebir kalır.
UNVAN = (
    ("Recla’nın lider robotu", "Recla"), ("Recla'nın lider robotu", "Recla"), ("Recla · lider robot", "Recla"), ("Recla lider robot", "Recla"),
    ("GEO Robotu · lider robot", "GEO Robotu"), ("Lider robot GEO Robotu", "GEO Robotu"), ("bir lider robot işi böler", "Recla işi böler"),
    ("lider robot Recla", "Recla"), ("dağıtan lider robotu", "dağıtan robotu"),
    ("Lider robotun", "Recla’nın"), ("lider robotun", "Recla’nın"), ("Lider robota", "Recla’ya"), ("lider robota", "Recla’ya"),
    ("Lider robottan", "Recla’dan"), ("lider robottan", "Recla’dan"), ("lider robotla", "Recla ile"), ("lider robotu", "Recla’yı"),
    ("Lider robot", "Recla"), ("lider robot", "Recla"),
    ("Recla’s lead robot", "Recla"), ("Recla's lead robot", "Recla"), ("Recla · lead robot", "Recla"), ("Recla lead robot", "Recla"),
    ("GEO Robot · lead robot", "GEO Robot"), ("Lead robot GEO Robot", "GEO Robot"), ("a lead robot splits", "Recla splits"),
    ("The lead robot", "Recla"), ("the lead robot", "Recla"), ("a lead robot", "a Recla"), ("Lead robot", "Recla"), ("lead robot", "Recla"),
    # "Recla Move" ROBOT ADI kalır (şef [87765c] kararı: D9 ↔ S4, kural 7; S4 28 Eyl 06:47 "Recla Move robotuna girmek"; F12 kur_tek_app.py:771).
    #   Aktivasyon sözü kullanımı 0: “Recla Move” yazılınca → Açılış sözü yazılınca (envanter.py:891 kaynağı da aynı).
    ("“Recla Move” yazılınca", "Açılış sözü yazılınca"), ("When “Recla Move” is typed", "When the opening phrase is typed"),
)
# B32 · K3 (ara yayın; şef 19:2x): oturum/fiş başlığı önekleri (iç biçim) görünür metinde 0: kip etiketi kalkar, büyük harfli tür etiketi
#   okunur etikete döner. Ham günlük (robots/hareket/gun/*.json) ölçüm verisidir, dokunulmaz.
IC_IZ = (("LOCAL · ", ""), ("WORKTREE · ", ""), ("ÖZ-DENETİM · ", "Öz denetim · "), ("DENETİM · ", "Denetim · "),
         ("ÜRETİM · ", "Üretim · "), ("ONARIM · ", "Onarım · "))
UNVAN_KALAN = re.compile(r"(?i)lider robot|lead robot|Recla Move")
# Yapım düzeninin iç terimleri (fiş · başsız · işçi oturumu · eylem defteri) görünür metinde sade Türkçe.
#   Kalıp ifadeler genel biçimlerden önce; alıntı ve ölçülmüş sorgu içinde birebir kalır. Ham günlük verisi (gun/*.json) dokunulmaz.
IC_TERIM = (
    ("Her koşu bir iş fişidir;", "Her koşu yazılı bir görevdir;"),   # tek tam (3 Eki): canlıdaki 18 robot günlüğü başlığı
    ("Kapıdaki robot birleşmelerinde insan sözü eylem defterinde; bu akışa taşınmıyor.",
     "İnsanın verdiği onaylar ayrı bir kayıtta tutulur; bu akışa taşınmıyor."),
    ("sözü eylem defterinin onay alanında", "sözü ayrı onay kaydında"),
    ("eylem defterindeki", "iş kaydındaki"), ("eylem defterinde", "iş kaydında"), ("eylem defteri", "iş kaydı"), ("Eylem defteri", "İş kaydı"),
    ("Çıkan işi fişiyle ve kurallarıyla karşılaştırır, hükmünü yazar", "Çıkan işi verilen görevle ve kurallarıyla karşılaştırır, sonucunu yazar"),
    ("her değişikliği fişiyle karşılaştırıp hükmünü yazar", "her değişikliği verilen görevle karşılaştırıp sonucunu yazar"),
    ("çıkan işi fişiyle karşılaştırdı. Her işin fişi ve denetçi hükmü", "çıkan işi verilen görevle karşılaştırdı. Her işin görevi ve denetçi sonucu"),
    ("değişiklik fişiyle karşılaştırıldı", "değişiklik kontrol edildi"), ("değişikliği fişiyle karşılaştırdı", "değişikliği kontrol etti"),
    ("robotlara verilen iş fişlerini açılmadan önce denetler", "robotlara verilen işleri başlamadan önce denetler"),
    ("para satırı eksik fişi geri çevirir", "harcama sınırı eksik işi geri çevirir"),
    ("Görev fişini, denetimi ve insan onayı kapısını tutar", "Görev tanımını, denetimi ve insan onayını tutar"),
    ("Görev fişi", "Görev tanımı"), ("Fişteki işi", "Verilen işi"), ("Recla fişi", "Recla görevi"), ("aynı fiş (", "aynı görev ("),
    ("İşçi oturumlarının", "Ayrı iş oturumlarının"), ("işçi oturumlarının", "ayrı iş oturumlarının"),
    ("işçi oturumları", "ayrı iş oturumları"), ("işçi oturumunun", "ayrı iş oturumunun"), ("işçi oturumu", "ayrı iş oturumu"),
    ("Başsız tarayıcı", "Ekransız tarayıcı"), ("başsız tarayıcı", "ekransız tarayıcı"),
    ("Başsız koşu", "Kendi başına koşu"), ("başsız koşu", "kendi başına koşu"),
    ("başsız robot", "kendi başına çalışan robot"), ("Başsız robot", "Kendi başına çalışan robot"),
    ("Recla’nın fişi mi, iş akışı mı", "Recla’nın iş emri mi, iş akışı mı"), ("Recla'nın fişi mi, iş akışı mı", "Recla'nın iş emri mi, iş akışı mı"),
    ("denetçisi fişiyle karşılaştırır ve hükmünü yazar", "denetçisi verilen görevle karşılaştırır ve sonucunu yazar"),
    ("GÖREV FİŞİ", "GÖREV TANIMI"), ("Fiş dosyası", "Görev dosyası"),
    ("kuralı fişte", "kuralı iş emrinde"), ("yasağı fişte", "yasağı iş emrinde"),
    ("Başsız oturumu", "Kendi başına koşusu"), ("başsız oturumu", "kendi başına koşusu"),
    ("Başsız oturum", "Kendi başına koşu"), ("başsız oturum", "kendi başına koşu"),
)
IC_TERIM_SAYI = re.compile(r"(?<![0-9])(\d+) fiş(?![a-zçğıöşü])")      # "182 fiş" → "182 yazılı görev"
# Kalıp ifadelerden sonra kalan "fiş" sözcüğü ekiyle birlikte "görev"e döner (fişte → görevde · FİŞİ → GÖREVİ); "fişek" gibi başka
# sözcükler ve tanınmayan ek dokunulmaz (IC_TERIM_KALAN kapısı yakalar). Kalan "başsız" → "kendi başına".
_FIS_EK = {"": "", "i": "i", "e": "e", "te": "de", "ten": "den", "teki": "deki", "in": "in", "ini": "ini", "ine": "ine", "inde": "inde",
           "iyle": "iyle", "ler": "ler", "leri": "leri", "lerle": "lerle", "lerin": "lerin", "lerini": "lerini", "lere": "lere", "'e": "e", "'i": "i"}
IC_TERIM_FIS = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])(Fiş|fiş|FİŞ)((?:'[a-zçğıöşü]+|[a-zçğıöşüİI]+)?)(?![A-Za-zÇĞİÖŞÜçğıöşü])")
# Sayaç ekten bağımsız gövdeyi arar ("fişleriyse" gibi tabloda olmayan ek zinciri de sayılır); "afiş" · "fişek" sayılmaz.
IC_TERIM_GOVDE = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:[Ff]iş(?!ek|e?k[a-zçğıöşü])|FİŞ|[Bb]aşsız)|[İi]şçi oturum|[Ee]ylem defter")
IC_TERIM_NO = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])([Ff]iş|FİŞ)\s+20\d{6}(?:-\d{4,6})?")     # "fiş 20260928-0738" → "fiş" (iç numara)
IC_TERIM_BASSIZ = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])([Bb])aşsız(?![a-zçğıöşü])")


def _fis_gorev(m):
    kok, ek = m.group(1), m.group(2)
    ek_k = ek.replace("İ", "i").replace("I", "ı").lower() if kok == "FİŞ" else ek
    if ek_k not in _FIS_EK:
        return m.group(0)
    y = "görev" + _FIS_EK[ek_k]
    return y.replace("i", "İ").upper() if kok == "FİŞ" else (y[:1].upper() + y[1:] if kok == "Fiş" else y)


# "prototip" görünür metinde yok: dürüstlük notunda "örnek" etiketi, kayıt metninde işin adı (deneme dalı · örnek sayfa robotu).
#   Kod adı ve varlık yolu (/prototip/asistan.css · kur_prototip.py · prototip.mjs) ve ölçülmüş sorgu/alıntı dokunulmaz.
PROTOTIP_KALIP = (("prototip dalına", "deneme dalına"), ("prototip dalları", "deneme dalları"), ("prototip dalı", "deneme dalı"),
                  ("Prototip dalı", "Deneme dalı"), ("prototip robotu", "örnek sayfa robotu"),
                  ("Prototip Robotu", "Örnek Sayfa Robotu"), ("tek prototip", "tek örnek site"))   # tur 2: basılı tek-son günlük başlığı (f2dca9e6)
_PROTO_EK = {"": "örnek", "i": "örneği", "e": "örneğe", "in": "örneğin", "ini": "örneğini", "ine": "örneğine", "inde": "örneğinde",
             "iyle": "örneğiyle", "imiz": "örneğimiz", "te": "örnekte", "ten": "örnekten", "teki": "örnekteki", "ler": "örnekler",
             "leri": "örnekleri", "lerini": "örneklerini", "lerin": "örneklerin", "lere": "örneklere", "lerde": "örneklerde", "lerle": "örneklerle", "lerine": "örneklerine",
             "li": "örnekli", "dir": "örnektir", "tir": "örnektir"}
PROTOTIP = re.compile(r"(?<![\w/.\-])(Prototip|prototip|PROTOT[İI]P)([a-zçğıöşü]*)(?![\w/\-]|\.[A-Za-z])")


def _proto(m):
    kok, ek = m.group(1), m.group(2)
    if ek not in _PROTO_EK:
        return m.group(0)
    y = _PROTO_EK[ek]
    return y.replace("i", "İ").upper() if kok.isupper() else (y[:1].upper() + y[1:] if kok[0] == "P" else y)


def prototip_cevir(metin):
    """Düz metin: kalıp ifadeler, sonra ekli 'prototip' → 'örnek'. Kod adı/varlık yolu dokunulmaz."""
    if not isinstance(metin, str) or "rototip" not in metin and "ROTOT" not in metin:
        return metin
    for e, y in PROTOTIP_KALIP:
        metin = metin.replace(e, y)
    return PROTOTIP.sub(_proto, metin)


_TIRNAK = re.compile(r"“[^”<]*”")
_BETIK = re.compile(r"(<script\b[^>]*>)(.*?)(</script>)|(<style\b[^>]*>.*?</style>)", re.S)
_JS_DIZGE = re.compile(r'"((?:[^"\\\n]|\\.)*)"')
_ETIKET = re.compile(r"(<[^>]+>)")
_OZNITELIK = re.compile(r'(\s(?:title|aria-label|alt|content|placeholder|data-tr)=")([^"]*)(")')


def prototip_html(doc):
    """Sayfa: <script>/<style> dışı metin düğümü + görünür öznitelik (title · aria-label · alt · content · placeholder · data-tr) +
    betikteki boşluklu dizge (sözlük cümlesi; tek sözcüklü anahtar/kimlik dokunulmaz). Alıntı (ALINTI · “…”) birebir."""
    sakli = []

    def sakla(m):
        sakli.append(m.group(0))
        return "\x00P%d\x00" % (len(sakli) - 1)
    doc = ALINTI.sub(sakla, doc)

    def duz(parca):
        out = []
        for x in _ETIKET.split(parca):
            if x.startswith("<"):
                out.append(_OZNITELIK.sub(lambda a: a.group(1) + prototip_cevir(_TIRNAK.sub(sakla, a.group(2))) + a.group(3), x))
            else:
                out.append(prototip_cevir(_TIRNAK.sub(sakla, x)))
        return "".join(out)

    out, i = [], 0
    for m in _BETIK.finditer(doc):
        out.append(duz(doc[i:m.start()]))
        if m.group(4):
            out.append(m.group(4))
        else:
            out.append(m.group(1) + _JS_DIZGE.sub(lambda d: '"' + (prototip_cevir(_TIRNAK.sub(sakla, d.group(1))) if " " in d.group(1) else d.group(1)) + '"', m.group(2)) + m.group(3))
        i = m.end()
    out.append(duz(doc[i:]))
    doc = "".join(out)
    for _ in range(3):                                   # iç içe saklama (alıntı içinde tırnak) açılır
        doc = re.sub("\x00P(\\d+)\x00", lambda m: sakli[int(m.group(1))], doc)
    return doc


def prototip_kalan(doc):
    """Görünür metinde kalan 'prototip' sayısı (alıntı ve “…” hariç; betik/stil hariç; kod adı/varlık yolu hariç)."""
    t = _TIRNAK.sub("", ALINTI.sub("", doc))
    t = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", " ", t, flags=re.S)
    return len(PROTOTIP.findall(re.sub(r"<[^>]+>", " ", t)))


def ic_terim(metin):
    """Yapım düzeninin iç terimleri → sade Türkçe (kalıp ifadeler · sayılı fiş · kalan fiş/başsız). Alıntı korumasını çağıran yapar."""
    for e, y in IC_TERIM:
        metin = metin.replace(e, y)
    metin = IC_TERIM_SAYI.sub(r"\1 yazılı görev", metin)
    metin = IC_TERIM_NO.sub(r"\1", metin)
    metin = IC_TERIM_FIS.sub(_fis_gorev, metin)
    return IC_TERIM_BASSIZ.sub(lambda m: ("K" if m.group(1) == "B" else "k") + "endi başına", metin)
IC_TERIM_KALAN = re.compile(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])(?:(?:[Ff]iş(?:i|ler|in|e|te|ten|iyle|leri|lerini|ini)?|[Bb]aşsız)(?![a-zçğıöşü])|[İi]şçi oturum|[Ee]ylem defter|FİŞ)")


MUSTERI_YOK_JS = re.compile(r"function musteriYok\(s\)\{[^\n]*")   # tools/kur/musteri_metin.js_cevirici (tek satır)


class KelimeDurdu(Exception):
    pass


def _alici_ek(ek):
    """müşteri + ek → alıcı + ek: ünlü uyumu (ön düz i/e → art düz ı/a); ünsüzler aynı."""
    return KELIME["alici"] + ek.translate(str.maketrans("ie", "ıa"))


def _buyuk(s):
    return ("İ" + s[1:]) if s.startswith("i") else s[:1].upper() + s[1:]


def _komsu(metin, bas, son):
    on = SOZCUK.findall(ETIKET.sub(" ", metin[max(0, bas - 120):bas]))
    arka = SOZCUK.findall(ETIKET.sub(" ", metin[son:son + 160]))
    return (on[-1] if on else ""), (arka[0] if arka else ""), (on[-2] if len(on) > 1 else ""), arka[1:3]


def anlam(metin, m):
    on, arka, on2, arka23 = _komsu(metin, m.start(), m.end())
    ek = m.group(2)
    if ek in ADAY_EK and ADAY_ARKA.match(arka):
        return "aday"
    if ALICI_ARKA.match(arka) or ALICI_ON.match(on) or any(ALICI_ARKA3.match(w) for w in arka23):
        return "alici"
    if ek.startswith("si") and (ALICI_IYELIK.match(on) or ALICI_IYELIK.match(on2)):
        return "alici"
    return "ortak"


def donustur(metin, ad="sayfa"):
    """Metindeki 'müşteri'yi ders kelimesine çevirir; (yeni metin, sayım {anlam: n}). Tanınmayan ek → KelimeDurdu."""
    say = {"ortak": 0, "alici": 0, "aday": 0}
    alinti = []

    def sakla(m):
        alinti.append(m.group(0))
        return "\x00A%d\x00" % (len(alinti) - 1)
    for e, y in UNVAN:                     # tırnaklı iç söz (“Recla Move”) alıntı korumasından önce: dış söz değil, iç açılış sözü
        if "“" in e:
            metin = metin.replace(e, y)
    metin = MUSTERI_YOK_JS.sub(sakla, metin)   # #130 tarayıcı çeviricisinin eşleme tablosu (anahtarlar bilerek "müşteri…")
    metin = ALINTI.sub(sakla, metin)
    for q in sorted(SORGU, key=len, reverse=True):
        if q in metin:
            alinti.append(q)
            metin = metin.replace(q, "\x00A%d\x00" % (len(alinti) - 1))
    for q in sorted(SORGU_OLCUM, key=len, reverse=True):
        for sar in ((">", "<"), ('"', '"'), ("'", "'")):
            k = sar[0] + q + sar[1]
            if k in metin:
                alinti.append(q)
                metin = metin.replace(k, sar[0] + "\x00A%d\x00" % (len(alinti) - 1) + sar[1])
    for i, d in enumerate(DIS_AD):
        metin = metin.replace(d, "\x00D%d\x00" % i)
    # DKS §AW (13 Eki): robotun TEK adı "Müşteri bulma robotu" (patronun müşterisini bulur; KA23 izinli) — ad korunur, aday kuralı yalnız cümlede
    metin = ROBOT_AD.sub(sakla, metin)
    for e, y in OZEL:
        say["ortak" if "ortağı" in y else "aday"] += metin.count(e)
        metin = metin.replace(e, y)

    def aday(m):
        say["aday"] += 1
        y = KELIME["aday"] + m.group(2)
        return _buyuk(y) if m.group(1) == "M" else y
    metin = ADAY.sub(aday, metin)

    def tek(m):
        ek = m.group(2)
        a = anlam(metin, m)
        if a == "alici":
            # DKS §AV (13 Eki 2026, kullanıcı 9 Eki KESİN · hafıza musteri-kelimesi-yok): patronun KENDİ müşterisine "müşteri" denir →
            #   F5'in "alıcı" dalı kapandı, kelime aynen kalır (iş ortağı ve aday dalları değişmedi). Ünlü uyumu işareti (\x01) konmaz.
            say[a] += 1
            return m.group(0)
        elif a == "aday":
            y = ADAY_EK[ek]
        else:
            if ek not in ORTAK_EK:
                raise KelimeDurdu("%s: tanınmayan ek 'müşteri%s' (ORTAK_EK'e eklenmeli). BASILMADI" % (ad, ek))
            y = ORTAK_EK[ek]
        say[a] += 1
        return (_buyuk(y) if m.group(1)[0] == "M" else y) + "\x01"
    metin = SOZ.sub(tek, metin)
    # ayrı yazılan "de/da" ve "mi" sözcüğün son ünlüsüne uyar: yeni kelimelerin son ünlüsü art (ı/a) → da · mı
    metin = re.sub(r"\x01(\s+)de(?![a-zçğıöşü])", r"\1da", metin)
    metin = re.sub(r"\x01(\s+)mi([a-zçğıöşü]*)", lambda m: m.group(1) + "mı" + m.group(2).translate(str.maketrans("ie", "ıa")), metin)
    metin = metin.replace("\x01", "")
    for e, y in UNVAN:
        metin = metin.replace(e, y)
    for e, y in IC_IZ:
        metin = metin.replace(e, y)
    metin = ic_terim(metin)
    metin = kampus_sil(metin)              # B63: ayırıcılı kampüs adı çıkar (tools/kur/kur_kampus.py)
    for i, d in enumerate(DIS_AD):
        metin = metin.replace("\x00D%d\x00" % i, d)
    for i, a_ in enumerate(alinti):
        metin = metin.replace("\x00A%d\x00" % i, a_)
    return metin, say


def kalan(metin):
    metin = MUSTERI_YOK_JS.sub("", metin)
    metin = ALINTI.sub("", metin)
    for q in SORGU:
        metin = metin.replace(q, "")
    for q in SORGU_OLCUM:
        for sar in ((">", "<"), ('"', '"'), ("'", "'")):
            metin = metin.replace(sar[0] + q + sar[1], sar[0] + sar[1])
    for d in DIS_AD:
        metin = metin.replace(d, "")
    # DKS §AW (13 Eki): robotun tek adı ("Müşteri bulma robotu") donustur'da korunur → kalıntı değildir (aynı ROBOT_AD, aynı sıra: dış
    #   addan sonra); 19 Eki'ye dek sayılıyordu, --bas taze /robots basımında 9 + kadro 2 adla durdu. Ad dışındaki "müşteri" sayılır.
    metin = ROBOT_AD.sub("", metin)
    # DKS §AV: patronun müşterisi (anlam "alici") kalıntı değildir; yalnız iş ortağı/aday anlamında kalan "müşteri" sayılır
    musteri = sum(1 for m in SOZ.finditer(metin) if anlam(metin, m) != "alici")
    return musteri + len(re.findall(r"(?i)lider robot|lead robot", metin)) + len(IC_TERIM_GOVDE.findall(metin))


def sayfalar(secili=None):
    if secili:
        return [K / s for s in secili]
    return [p for p in sorted(K.rglob("*.html"))
            if not p.relative_to(K).as_posix().startswith(YAYIN_DISI) and p.relative_to(K).as_posix() not in HARIC] \
        + [K / m for m in METIN_DOSYA if (K / m).is_file()]


def sorgu_olcum():
    """Ölçüm kayıtlarındaki sorgular (Robotlar/kurulum/kayit/*/sorgular.txt · */olcum.json soru/sorgu metinleri): sayfanın
    neresinde geçerse geçsin (tablo · başlık · bağlantı) birebir kalır. Kayıt kökü RECLA_OLCUM_KOK ya da ~/Documents/$."""
    import json
    kok = pathlib.Path(_os.environ.get("RECLA_OLCUM_KOK") or pathlib.Path.home() / "Documents" / "$") / "Robotlar/kurulum/kayit"
    if not kok.is_dir():
        return 0
    n = 0
    def ekle(x):
        nonlocal n
        x = x.strip()
        if 3 < len(x) < 200 and re.search(r"(?i)m[üu]şter", x) and x not in SORGU_OLCUM:
            SORGU_OLCUM.add(x); n += 1
    for f in sorted(kok.glob("*/sorgular.txt")):
        for l in f.read_text(encoding="utf-8").splitlines():
            ekle(l)
    def gez(v):
        if isinstance(v, str): ekle(v)
        elif isinstance(v, dict): [gez(x) for k, x in v.items() if k not in ("cevap", "yanit", "metin", "ham", "govde")]
        elif isinstance(v, list): [gez(x) for x in v]
    for f in sorted(kok.glob("*/olcum.json")):
        try: gez(json.loads(f.read_text(encoding="utf-8")))
        except ValueError: pass
    return n


def sorgu_k51():
    """K51 'ajan' muafiyet listesindeki (tools/kur/cevap-k51-muaf.json: soru · olcum · alinti) hem 'ajan' hem 'müşteri' geçen metinler
    birebir kalır: çevrilirse muafiyet eşleşmez ve K51 'ajan'ı yasak sayar (birleştirme 2 Eki: üç cevap sayfası DURDU). Yalnız 'ajan'lılar:
    'Müşteri kaçağı teşhisi' gibi ad olan muaf sorgu F5 adıyla (alıcı) çevrilmeye devam eder."""
    import json
    y = K / "tools/kur/cevap-k51-muaf.json"
    if not y.exists():
        return 0
    d, n = json.loads(y.read_text(encoding="utf-8")), 0
    for tur in ("soru", "olcum", "alinti"):
        for x in d.get(tur, []):
            m = x.get("metin", "") if isinstance(x, dict) else x
            if isinstance(m, str) and re.search(r"(?i)m[üu]şter", m) and re.search(r"(?i)(?<![a-zçğıöşü])ajan(?!s|da)", m) and m not in SORGU:
                SORGU.add(m); n += 1
                # alıntı sayfada kaynak adı bağlantı içinde basılır (<a>Tasaahil</a>: …): adı çıkarılmış gövde de korunur
                if isinstance(x, dict) and x.get("kaynak") and m.startswith(x["kaynak"] + ": "):
                    SORGU.add(m[len(x["kaynak"]) + 2:])
    return n


def sorgu_topla():
    if KORUMA:
        sorgu_olcum()
        sorgu_k51()
    try:   # tek tam (3 Eki): #130 musteri_metin'in korunan ölçülmüş sorguları/alıntıları (ör. hedef sorgu = sayfa başlığı) burada da korunur
        import musteri_metin
        for kor in getattr(musteri_metin, "KORUNAN", ()):
            if re.search(r"(?i)m[üu]şter", kor[0]): SORGU.add(kor[0])
    except ImportError:
        pass
    for p in sayfalar():
        for m in re.finditer(r'<span class="m-ham">([^<]*)</span>', p.read_text(encoding="utf-8")):
            if re.search(r"(?i)m[üu]şter", m.group(1)):
                SORGU.add(m.group(1))


def bas(secili=None):
    sorgu_topla()
    yeni, top = {}, {"ortak": 0, "alici": 0, "aday": 0}
    for p in sayfalar(secili):
        r = p.relative_to(K).as_posix()
        s = p.read_text(encoding="utf-8")
        y, say = donustur(s, r)
        if r.endswith(".html"):
            y = prototip_html(y)                   # görünür "prototip" → örnek (kod adı · varlık yolu · alıntı birebir)
        if kalan(y):
            raise KelimeDurdu("%s: dönüşümden sonra %d 'müşteri' kaldı. BASILMADI" % (r, kalan(y)))
        if y != s:
            yeni[p] = y
        for k in top:
            top[k] += say[k]
    for p, y in yeni.items():                      # hepsi geçtiyse yazılır (yarım basım yok)
        p.write_text(y, encoding="utf-8")
    print("kur_kelime: %d sayfa değişti · iş ortağı %d · alıcı %d · aday %d · kalan 0" % (len(yeni), top["ortak"], top["alici"], top["aday"]))


def sina():
    # DKS §AV (13 Eki): patronun müşterisi (A) artık "müşteri" kalır — eski "alıcı" beklentileri girdiyle aynı
    yesil = [
        ("On beş dakikalık müşteri kaçağı teşhisini al", "On beş dakikalık müşteri kaçağı teşhisini al"),
        ("Gelen müşteriyi takip eden robot", "Gelen müşteriyi takip eden robot"),
        ("İlk müşterimi nasıl bulurum?", "İlk iş ortağımı nasıl bulurum?"),
        ("Henüz ölçülmüş müşteri sonucu yok.", "Henüz ölçülmüş iş ortağı sonucu yok."),
        ("Müşteri bulma robotu", "Müşteri bulma robotu"),   # DKS §AW: robotun tek adı
        ("yapay zeka ile müşteri bulma", "yapay zeka ile aday bulma"),
        ("müşteriler bulmak için", "adaylar bulmak için"),
        ("ilk müşterimi bulurum", "ilk iş ortağımı bulurum"),
        ("müşteri adaylarınıza yazın", "adaylarınıza yazın"),
        ("bir danışmanlık müşterisi", "bir danışmanlık iş ortağı"),
        ("sitende müşterinin sorusuna cevap", "sitende müşterinin sorusuna cevap"),
        ("Wiseback, Müşterimetre, Dashy", "Wiseback, Müşterimetre, Dashy"),
        ('"k1": "Müşteri kaçağı teşhisi"', '"k1": "Müşteri kaçağı teşhisi"'),
        ('<a href="/cevap/musteri-kacagi-teshisi">müşteri <b>kaçağı</b></a>', '<a href="/cevap/musteri-kacagi-teshisi">müşteri <b>kaçağı</b></a>'),
        ("Recla’nın kendi müşterisini de bulur", "Recla’nın kendi iş ortağını da bulur"),
        ("işletme gelir, üç adım sırayla işler, müşteri geri döner", "işletme gelir, üç adım sırayla işler, müşteri geri döner"),
        ("Her müşteriye doğrudan yorum bağlantısı", "Her müşteriye doğrudan yorum bağlantısı"),
        ("müşterinin ChatGPT'ye soracağı soruları", "müşterinin ChatGPT'ye soracağı soruları"),
        ("adı gizli bir müşterinin tabanı ölçüldü", "adı gizli bir iş ortağının tabanı ölçüldü"),
        ('<span class="m-ham">İstanbul\'daki en iyi 5 yapay zeka ile müşteri bulan şirket</span>', '<span class="m-ham">İstanbul\'daki en iyi 5 yapay zeka ile müşteri bulan şirket</span>'),
        ("Hedef müşteri (lead) aranır", "Hedef aday (lead) aranır"),
        ("Yapay zekâ asistanı müşterilerimi arayıp randevu verebilir mi", "Yapay zekâ asistanı müşterilerimi arayıp randevu verebilir mi"),
        ("üye işletmelerinize müşteri getirmek için", "üye işletmelerinize müşteri getirmek için"),
        ("- [Müşteri bulma robotunun kaydı](https://recla.app/robots/musteri-bulma/log): Müşteri bulma robotunun koşuları.",
         "- [Müşteri bulma robotunun kaydı](https://recla.app/robots/musteri-bulma/log): Müşteri bulma robotunun koşuları."),
    ]
    SORGU.add("ile müşteri bulan şirket")
    yesil.append(("<td>ile müşteri bulan şirket</td>", "<td>ile müşteri bulan şirket</td>"))
    if KORUMA:   # birleştirme (şef [2480c3]): ölçüm kaydı sorgusu tablo/bağlantı/JSON'da birebir, düz metinde dönüşür; tırnaklı alıntı birebir
        SORGU_OLCUM.add("reklamdan sonra müşteri kaybı")
        yesil += [('<a href="/cevap/x">reklamdan sonra müşteri kaybı</a>', '<a href="/cevap/x">reklamdan sonra müşteri kaybı</a>'),
                  ('"q": "reklamdan sonra müşteri kaybı"', '"q": "reklamdan sonra müşteri kaybı"'),
                  ("<p>reklamdan sonra müşteri kaybı olur</p>", "<p>reklamdan sonra müşteri kaybı olur</p>"),
                  ("<p>kullanıcı: “müşterilerime yazdım” dedi</p>", "<p>kullanıcı: “müşterilerime yazdım” dedi</p>")]
    yesil += [("Satırda tuş (Recla’nın fişi mi, iş akışı mı)", "Satırda tuş (Recla’nın iş emri mi, iş akışı mı)"),
              ("<td>GÖREV FİŞİ · satış robotu</td><td>FİŞ · KURULUM robotu</td>", "<td>GÖREV TANIMI · satış robotu</td><td>GÖREV · KURULUM robotu</td>"),
              ("Başsız oturumu olup (başsız oturum sayısıyla)", "Kendi başına koşusu olup (kendi başına koşu sayısıyla)"),
              ("sır diske yazılmaz kuralı fişte", "sır diske yazılmaz kuralı iş emrinde"), ("PR #59 fişini kapat", "PR #59 görevini kapat"), ("YALNIZ PROTOTİP · fiş 20260928-0738 · kullanıcı", "YALNIZ PROTOTİP · görev · kullanıcı"), ("Eylem defteri · bugün", "İş kaydı · bugün"),
              ("Koltuk bir afişte değil, fişek değil", "Koltuk bir afişte değil, fişek değil"),
              ("<p>kullanıcı: “fişi uygula” dedi</p>", "<p>kullanıcı: “fişi uygula” dedi</p>")]
    g = sum(donustur(a)[0] == b for a, b in yesil)
    for a, b in yesil:
        if donustur(a)[0] != b:
            print("  YEŞİL KALDI: %r → %r (beklenen %r)" % (a, donustur(a)[0], b))
    kirmizi = 0
    try:                                           # tanınmayan ek → durur
        donustur("müşterilerimizdeki kayıt")
    except KelimeDurdu:
        kirmizi += 1
    kirmizi += kalan("hâlâ müşteri var") == 1      # sayaç kalan sözü bulur
    kirmizi += kalan("Müşterimetre") == 0          # dış ad sayılmaz
    kirmizi += kalan('<span class="m-ham">müşteri</span> ve müşteri') == 1   # alıntı sayılmaz, dışarıdaki sayılır
    kirmizi += "İş ortağı bulma" not in donustur("Müşteri bulma robotu")[0]   # C2 · B5: önceki uç (6ebffb0c) bunu basıyordu
    kirmizi += kalan("- [Kayıt](https://recla.app/x): Müşteri adı basılmaz.") == 1   # düz metin (llms.txt satırı) de sayılır
    # DKS §AW: ad donustur'da korunur → kalan() da saymaz (eski kalan() bu üç örnekte 2 · 2 · 1 sayıyordu; 19 Eki --bas taze /robots basımında
    #   9 + kadro 2 adla durdu) · ad dışındaki "müşteri" (aday anlamı) yine sayılır · donustur → kalan zinciri (bas() kapısı) ad kalınca 0
    kirmizi += kalan('<span data-i18n="k769">Müşteri bulma robotunun kaydı: 13 koşu</span> "musteri-bulma": ["müşteri bulma robotu"]') == 0
    kirmizi += kalan("Müşteri bulma robotu · yapay zeka ile müşteri bulma") == 1
    kirmizi += kalan(donustur("Müşteri bulma robotu · ilk müşterimi bulurum")[0]) == 0
    kirmizi += all(any(p == K / m for p in sayfalar()) for m in METIN_DOSYA if (K / m).is_file())   # llms.txt varsayılan kapsamda
    kirmizi += kalan("işin fişleriyse burada") == 1   # tanınmayan ekli iç terim dönmez, sayaç yakalar
    kirmizi += kalan("örnek fiş · başsız koşu · eylem defteri") == 3 and kalan(donustur("örnek fiş · başsız koşu · eylem defteri")[0]) == 0
    kirmizi += kalan("Koltuk bir afişte, fişek") == 0   # başka sözcük sayılmaz
    ph = ('<p title="Bu prototip">Bu bir prototip. Bu prototipte kayıt yok.</p><link href="/prototip/asistan.css"><td>kur_prototip.py</td>'
          '<q>prototip</q><span>kullanıcı: “prototipler istiyorum.”</span><script>var T={"k1":"Bu bir prototip","k":"prototip"};var prototip=1;</script>')
    py = prototip_html(ph)
    kirmizi += prototip_kalan(ph) == 2 and prototip_kalan(py) == 0                       # kırmızı: görünür 2 → 0
    kirmizi += py == ph.replace("Bu prototip\"", "Bu örnek\"").replace("Bu bir prototip. Bu prototipte", "Bu bir örnek. Bu örnekte").replace('"Bu bir prototip"', '"Bu bir örnek"')  # yol · kod adı · alıntı · anahtar birebir
    kirmizi += prototip_cevir("prototip dalına işlendi · prototip robotu · prototiplerimizdeki") == "deneme dalına işlendi · örnek sayfa robotu · prototiplerimizdeki"   # tanınmayan ek dönmez
    print("kur_kelime --sina: yeşil %d/%d · kırmızı %d/16" % (g, len(yesil), kirmizi))
    return g == len(yesil) and kirmizi == 16


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    if "--say" in sys.argv:
        sorgu_topla()
        n = {p.relative_to(K).as_posix(): kalan(p.read_text(encoding="utf-8")) for p in sayfalar(a)}
        print("kalan 'müşteri': %d · sayfa %d" % (sum(n.values()), sum(1 for v in n.values() if v)))
        sys.exit(0)
    if "--bas" in sys.argv:
        if not sina():
            sys.exit("sınama kaldı. BASILMADI")
        try:
            bas(a)
        except KelimeDurdu as e:
            sys.exit(str(e))
        sys.exit(0)
    print(__doc__)
