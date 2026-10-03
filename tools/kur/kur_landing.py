# Ana sayfa (/) · landing v6 (27 Eyl). Metin kaynağı: Bilinc/recla/gorsel-plan-24eyl/02-METIN-v6.md 2.2-2.14; bölüm sırası
# 2.1 (görsel planın sırası, şef kararı A1: kanıt hero'nun hemen altında) ve 04-TEL-CERCEVE-OLCUM.md §1 ölçüt dizisi:
#   hero · kanit · problem · geo · fayda · misyon · teklif · itiraz · sss · hakkimizda · son
# Sayfada ELLE YAZILMIŞ SAYI YOK: her sayı ölçüm kaynağından okunur, okunamazsa OlcumDurdu (sayfa BASILMAZ):
#   · kaynak kaydı ve alan dağılımı  → tools/kur/envanter-son.json kaynak_alanlari (sayaç şeridi; OLCUM["kart"] ile eşit olmalı)
#   · vaka tabanı (6 · 0 · 191 · 0 · 2. sıra · 22 Eylül 2026) → Bilinc/recla/vakalar/*-anonim.md (kur_vaka'nın kaynağı)
#   · Recla'nın kendi GEO ölçümü (24 Eylül · 3 motor · 11 soru · 0) → Robotlar/kurulum/kayit/*-geo-recla-12sorgu/ozet.md
#   · site koşusu · denetçi hükümleri → kayit_sayisi() · kur_kosu.veri() (sayi-esligi testinin okuduğu biçim)
#   · kurulu sistem → OLCUM["skill"]
# v6'dan bilerek ayrılan yerler (PR gövdesinde de yazılı):
#   · K51 (27 Eyl, v6'dan yeni): müşteri sayfasında robot sayısı yok, "Recla'yı … kurdu" yalnız PCS Yazılım. v6 2.4a satır 1
#     ("Bir robot birimi çalıştırıyorum: ‹3› robot, ‹2› üst rol. Recla'yı Recla'nın robotları kurdu") → "Recla'yı robotları
#     inşa ediyor ve çalıştırıyor"; sayaç şeridindeki "‹3› robot" çıktı; misyon üçlüsü "üç adım" diye anılır.
#   · Terim kapısı (kaynak izi · Source Trail): alt bilgideki "Okumadan çıkan dersler" → "Okumadan çıkanlar".
#   · Basım şartı gelmeyenler basılmadı (04-TEL-CERCEVE-OLCUM §6): satır 1b-1c (7/24 · ‹N› hareket: akışın sayısı sayfaya
#     basılınca bayatlar, canlı sayaç yok) · #kurucu-anlatimi 2022-2026 (A5, OLGULAR'da satır yok) · kutu 2 /recla (A6) ·
#     "Vakanın tamamı" adlı bağlantı (A9) · GEO paragraf 2'nin "‹9› yerin ‹7›'si" (K13 sayma kuralı yazılı değil) ·
#     misyonun "‹63› sistem" (kaynağı tek dosyada değil; yalnız kurulu 16 basılır).
#   · Recla asistanı: canlı yazışma kurulu değil. Pencere "Yapay zekâyla konuşuyorsun" DEMEZ; kurulmadığını söyler ve tek
#     eylemi (teşhis formu) verir (XJUqWH34 "I don't recommend any of you pretend that something is implemented when it isn't.").
#   · "Son basım: {tarih}" → "Sayıların ölçüm günü": basım günü her basımda değişir, sayılar kesitin anına aittir.
#     Canlı doğruluk İ05 (29 Eyl): damga yalnız beceri/kart dosyalarının mtime'ıydı (27 Eyl), bloktaki sayılar ise kayıt dizinlerinden
#     ve son hükümden (29 Eyl). Kesitin anı artık SAYILAN her kaynağın en yeni anı (kanit_ani()); blokta tek damga. XJUqWH34 :79-80.
#   · Soğuk okur (28 Eyl, markayı bilmeyen işletme sahibi gözüyle): satır 4 (iz sayısı) çıktı; robot adları "Bu adımları yapan
#     robotların adları:" ile açıklandı; itirazdaki "vekil kanıt" → "kanıt müşteride değil, Recla'da ölçüldü"; denetçi satırı
#     "geçmeyenler dahil" der (6 saptı · 34 eksik neden yazılıyor, okura söylenir).
#   · #99 denetçisinin soğuk okuru (28 Eyl, formu doldurmadı): hero'da kaynak izi kodu yok (lejant misyonda); "maskeli vaka"
#     → "Adı gizli bir müşteri"; GEO bölümünde "GEO: yapay zekâ cevaplarında görünür olmak"; satır 1 Magician 10 cümlesi birebir;
#     denetçi satırı önce denetçinin ne yaptığını söyler. Fiyat rakamı 0 kararı v6'nın (FIYAT-YENIDEN K1), değişmedi.
import json, pathlib, re
from kur_ortak import *
from kur_ortak import _OLCUM_KOK, _AY, OlcumDurdu
import kur_k
from kur_k import FORM_CSS, FORM_JS, teshis_formu
# Teşhis görüşmesinin ücret cümlesi TEK KAYNAK (teshis_metin.py; 29 Eyl 21:40 Kaynak İzi hükmü, kullanıcı 21:24).
from teshis_metin import TESHIS_TR, TESHIS_EN, DERS as TESHIS_DERS

KUR = pathlib.Path(__file__).resolve().parent
ENVANTER = KUR / "envanter-son.json"
VAKALAR = _OLCUM_KOK / "Bilinc" / "recla" / "vakalar"
GEO_OZET = _OLCUM_KOK / "Robotlar" / "kurulum" / "kayit" / "20260924-0515-geo-recla-12sorgu" / "ozet.md"
# Aşama 1 (3 Eki 2026, fiş 20261003-1837): ilk ekran ve düğme metni COPY-SM taslağı A3 BİREBİR
# (Bilinc/orkestra/plan-anlik/20261003-COPY-SM/02-TASLAKLAR.md:19-22). Seçim ölçütü: soğuk okurun tıklama sırası A3 > A1 > A2
# (20261003-COPY-SM-SONUC.md "Tıklama sırası"). title = H1 = hedef sorgu (kETG9fgX SM-A.md:364 "you want the title to equal the
# keyword"); bas.py başlığı H1_TR'den kurar. "müşteri" yerine taslağın kelimesi "alıcı" (02-TASLAKLAR.md:10-11; hafıza
# musteri-kelimesi-yok); Recla'nın kendi müşterisi için "iş ortağı" (20261003-COPY-SM-SONUC.md bulgu 3). EN metinler çeviri.
# Düğmedeki ⏎ kalıntısı (1.3) kalktı: düğme değer söyler, tuş simgesi değil (YctmS3iZ AA-C.md:507).
H1_TR, H1_EN = "Reklamı büyütmeden daha çok alıcı.", "More buyers without growing your ads."
ALT_TR = ("Recla, işletmene gelen talebin nerede kaybolduğunu bulur, kapatır ve her talebe geri döner. "
          "Aydan aya abonelik; ilk adım on beş dakikalık ücretsiz teşhis.")
ALT_EN = ("Recla finds where the demand coming to your business gets lost, closes that gap and gets back to each request. "
          "Month-to-month subscription; the first step is a free fifteen-minute diagnosis.")
MIKRO_TR, MIKRO_EN = "Ad, telefon, işletme adı. Bir kez aranırsın. Yükümlülük yok.", "Name, phone, business name. You're called once. No obligation."
CTA_TR, CTA_EN = "On beş dakikalık ücretsiz teşhisi al", "Get the free fifteen-minute diagnosis"
HEDEF = "#teshis-formu"
# Ay adının bulunma eki (sayfada tek biçim: "24 Eylül'de").
_AY_DE = {"Ocak": "ta", "Şubat": "ta", "Mart": "ta", "Nisan": "da", "Mayıs": "ta", "Haziran": "da", "Temmuz": "da",
          "Ağustos": "ta", "Eylül": "de", "Ekim": "de", "Kasım": "da", "Aralık": "ta"}
_AY_NO = {v: k_ for k_, v in _AY.items()}
_AY_EN = {1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "August",
          9: "September", 10: "October", 11: "November", 12: "December"}


def tr_bas(s):
    """Türkçe baş harf büyütme: Python "iki".capitalize() → "Iki" basıyordu (anatomik bulgu 1, 3 Eki: "Iki motorun cevabı")."""
    return ("İ" + s[1:]) if s[:1] == "i" else s[:1].upper() + s[1:]


def _ara(desen, metin, ad):
    x = re.search(desen, metin)
    if not x:
        raise OlcumDurdu("landing: %s ölçüm kaynağında bulunamadı (%s). Sayfa BASILMADI" % (ad, desen))
    return x


def envanter_kaynak():
    """Sayaç şeridinin kaynağı: envanter-son.json kaynak_alanlari. Bitmiş iki alanın toplamı OLCUM["kart"] ile eşit olmalı."""
    try:
        d = json.loads(ENVANTER.read_text(encoding="utf-8"))
        al = {x["id"]: int(x["kayit"]) for x in d["kaynak_alanlari"]}
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise OlcumDurdu("landing: envanter okunamadı (%s). Sayfa BASILMADI" % e)
    sm, ai = al.get("strategic-marketing"), al.get("ai-automation")
    bm, ps = al.get("business-mastery"), al.get("profit-systems")
    if None in (sm, ai, bm, ps):
        raise OlcumDurdu("landing: envanterde dört kaynak alanı yok: %s. Sayfa BASILMADI" % sorted(al))
    if sm + ai != OLCUM["kart"]:
        raise OlcumDurdu("landing: envanter %d ≠ ölçüm %d (bitmiş külliyat). Sayfa BASILMADI" % (sm + ai, OLCUM["kart"]))
    return {"sm": sm, "ai": ai, "biten": sm + ai, "bm": bm, "ps": ps, "suren": bm + ps}


def vaka_tabani():
    """Adsız vaka dosyalarından taban: soru · anılma · kaynak sayfa · müşterinin sayfası · adıyla sıra · ölçüm günü.
    Birden çok adsız vaka varsa sayfa hangisini anlatacağını bilmez: durur (şef karar verir)."""
    try:
        dosyalar = sorted(VAKALAR.glob("*-anonim.md"))
    except OSError as e:
        raise OlcumDurdu("landing: vaka klasörü okunamadı (%s). Sayfa BASILMADI" % e)
    if len(dosyalar) != 1:
        raise OlcumDurdu("landing: adsız vaka %d dosya (1 bekleniyor). Sayfa BASILMADI" % len(dosyalar))
    t = dosyalar[0].read_text(encoding="utf-8")
    tb = _ara(r"\*\*Taban: (\d+)/(\d+)\.\*\*", t, "taban")
    ks = _ara(r"(\d+) farklı kaynak sayfa döndü; bunların (\d+) tanesi", t, "kaynak sayfa")
    sr = _ara(r"Ad yazılarak arandığında site var, (\d+)\. sırada", t, "adıyla sıra")
    gn = _ara(r"Taban ölçümü: (\d{1,2}) (\w+) (\d{4})", t, "ölçüm günü")
    if gn.group(2) not in _AY_NO:
        raise OlcumDurdu("landing: ay adı tanınmadı: %r. Sayfa BASILMADI" % gn.group(2))
    return {"anilma": int(tb.group(1)), "soru": int(tb.group(2)), "kaynak": int(ks.group(1)), "musteri": int(ks.group(2)),
            "sira": int(sr.group(1)), "gun": int(gn.group(1)), "ay": gn.group(2), "yil": int(gn.group(3))}


def geo_olcumu():
    """Recla'nın kendi ölçümü: marka dışı sorularda motor başına anılma, adıyla bulan motor sayısı, tarayıcıda yakalanan motor."""
    try:
        t = GEO_OZET.read_text(encoding="utf-8")
    except OSError as e:
        raise OlcumDurdu("landing: GEO özeti okunamadı (%s). Sayfa BASILMADI" % e)
    bas = _ara(r"^# GEO · recla\.app · \d+ sorgu × \d+ motor · (\d{1,2}) (\w+) (\d{4})", t, "ölçüm günü")
    ay = {"Eyl": "Eylül"}.get(bas.group(2), bas.group(2))
    if ay not in _AY_NO:
        raise OlcumDurdu("landing: GEO özetinde ay tanınmadı: %r. Sayfa BASILMADI" % bas.group(2))
    ek = _ara(r"marka dışı (\d+) sorguda: \*\*([^*]+)\*\*", t, "üç motorlu sonuç").group(2)
    motor = re.findall(r"(Claude|ChatGPT|Perplexity) (\d+)/(\d+)", ek)
    if len(motor) < 2 or len({int(b) for _, _, b in motor}) != 1:
        raise OlcumDurdu("landing: GEO motor satırı beklenen biçimde değil: %r. Sayfa BASILMADI" % ek)
    adiyla = _ara(r"Marka sorusunda recla\.app'i yalnız (\w+) buldu", t, "adıyla bulan motor")
    tarayici = len(re.findall(r"^\| (?:ChatGPT|Perplexity) · [^|]*girişsiz", t, re.M))
    return {"gun": int(bas.group(1)), "ay": ay, "yil": int(bas.group(3)), "motor": [m_ for m_, _, _ in motor],
            "soru": int(motor[0][2]), "anilma": sum(int(a) for _, a, _ in motor), "adiyla_bulan": 1 if adiyla else 0,
            "tarayici": tarayici}


def _cevap_n():
    """SSS altındaki "N soru daha": /cevaplar'daki soru sayısından (12 hedef + ek sayfalar), yazıyla (TR, EN).
    Main #75'te kur_k.kullanici() içindeydi (öz-denetim 27 Eyl C1); landing v6 ile buraya taşındı, davranış aynı."""
    import cevap_metin as _CM
    n = len(_CM.SAYFALAR) + len(_CM.SAYFALAR_EK)
    on_tr = {10: "on", 20: "yirmi", 30: "otuz", 40: "kırk"}
    on_en = {20: "twenty", 30: "thirty", 40: "forty"}
    if n <= 16:
        return sayi_yazi(n), sayi_yazi(n, True)
    o, b_ = n // 10 * 10, n % 10
    return (on_tr[o] + (" " + sayi_yazi(b_) if b_ else "")), (on_en[o] + ("-" + sayi_yazi(b_, True) if b_ else ""))

LANDING_CSS = """
.ust-satir{font-family:var(--serif);font-weight:600;color:var(--vurgu-metin);margin-bottom:10px;font-size:17px}
.hero-v6 h1{margin-bottom:14px}
.hero-v6 .alt{font-size:17px;color:var(--soluk);max-width:36em}
.hero-v6 .eylem{margin-top:22px;display:grid;gap:12px;justify-items:start}
.hero-v6 .mikro{font-size:14.5px;color:var(--soluk)}
.k[data-k]{padding:2px 6px}
.k[data-k]::before{content:"";display:inline-block;width:7px;height:9px;background:currentColor;clip-path:polygon(0 0,0 100%,100% 100%);vertical-align:-1px}
.taban{margin-top:20px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:14px 18px}
.taban .etiket{font:600 12px/1.3 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--vurgu-metin);margin-bottom:8px}
.taban table{width:100%;border-collapse:collapse;font-size:15px}
.taban td{padding:7px 0;border-top:1px solid var(--cizgi);vertical-align:top}
.taban td + td{text-align:right;font-family:var(--mono);font-weight:600;padding-left:12px;white-space:nowrap}
.taban .sonra{font-size:13.5px;color:var(--soluk);margin-top:8px}
.silik-bag{color:var(--soluk);font-size:15px;text-underline-offset:3px}
details.pencere{margin-top:4px}
details.pencere summary{cursor:pointer;color:var(--soluk);font-size:15px;list-style:none;min-height:44px;display:flex;align-items:center;text-decoration:underline;text-underline-offset:3px}
details.pencere summary::-webkit-details-marker{display:none}
details.pencere .ic{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:14px 18px;font-size:15.5px;display:grid;gap:8px}
.kayit{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
.kayit li{padding-left:18px;position:relative;font-size:16.5px;line-height:1.55}
.kayit li::before{content:"";position:absolute;left:0;top:.55em;width:8px;height:10px;background:var(--vurgu);clip-path:polygon(0 0,0 100%,100% 100%)}
.olcum-sifir{margin-top:14px;background:var(--vurgu-acik);border-radius:22px;padding:14px 18px;font-size:16px}
.tarih-satiri{font-size:13.5px;color:var(--soluk);margin-top:4px}
.bag-satiri{margin-top:12px;font-size:14.5px;color:var(--soluk);line-height:1.9}
.bag-satiri a{color:var(--soluk);text-underline-offset:3px;padding:10px 0}
.iceride{margin-top:22px}
.iceride h3{font-size:18px;margin-bottom:10px}
.serit{margin-top:18px;display:flex;flex-wrap:wrap;gap:8px}
.serit span{background:var(--cip);border-radius:99px;padding:6px 12px;font-size:14px}
.kimlik-kutu{display:flex;align-items:center;gap:10px}
.kimlik-kutu svg{width:22px;height:28px;flex:none}
.alt-etiket{font-size:13.5px;color:var(--soluk);margin-top:4px}
.bolum .soru{font-family:var(--serif);font-size:19px;font-weight:600;margin-top:14px}
.bolum p + p{margin-top:10px}
.madde{margin:12px 0 0;padding-left:20px;display:grid;gap:8px}
.yol{margin-top:14px}
.yol .rozet-one{display:inline-block;font:600 12px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;background:var(--vurgu);color:#fff;border-radius:99px;padding:6px 10px;margin-bottom:8px}
.yol p + p{margin-top:8px}
.kim{margin-top:14px;display:grid;gap:8px}
.sss details{border-top:1px solid var(--cizgi)}
.sss summary{cursor:pointer;padding:14px 0;font-weight:600;min-height:44px}
.sss .cevap{padding-bottom:14px}
.son-v6 h2{margin-bottom:6px}
.alt-bilgi{margin-top:40px;padding-top:24px;border-top:1px solid var(--cizgi);display:grid;gap:14px;font-size:14.5px;color:var(--soluk)}
.alt-bilgi a{color:var(--murekkep);text-underline-offset:3px;display:inline-block;padding:6px 0}
.alt-bilgi .grup b{display:block;color:var(--murekkep);font-weight:600;margin-bottom:2px}
.alt-bilgi .silik{color:var(--soluk)}
.alt-bilgi .kunye{display:flex;gap:10px;align-items:flex-start}
.alt-bilgi .kunye svg{width:16px;height:22px;flex:none;margin-top:2px}
.sohbet-dugmesi{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:30;width:56px;height:56px;border-radius:50%;border:0;background:var(--pill);box-shadow:var(--golge-buyuk);display:flex;align-items:center;justify-content:center;cursor:pointer}
.sohbet-dugmesi svg{width:22px;height:28px}
.sohbet-dugmesi:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.sohbet-pencere{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(80px + env(safe-area-inset-bottom,0px));z-index:30;width:min(360px,calc(100vw - 28px));background:var(--kart);border-radius:22px;box-shadow:var(--golge-buyuk);padding:16px 18px;display:grid;gap:10px;font-size:15.5px}
.sohbet-pencere .kapat{justify-self:end;border:0;background:transparent;color:var(--soluk);font:600 14px/1 var(--sans);min-height:44px;min-width:44px;cursor:pointer}
@media (min-width:1100px){.sayfa{max-width:760px}}
"""

SOHBET_JS = """(function(){var b=document.querySelector("[data-sohbet]"),p=document.getElementById("sohbet-penceresi");if(!b||!p)return;
function ac(x){p.hidden=!x;b.setAttribute("aria-expanded",x?"true":"false");if(x){var f=p.querySelector("a,button");if(f)f.focus();}}
b.addEventListener("click",function(){ac(p.hidden);});
p.querySelector("[data-kapat]").addEventListener("click",function(){ac(false);b.focus();});
p.querySelector("a").addEventListener("click",function(){ac(false);});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!p.hidden){ac(false);b.focus();}});})();"""

UCGEN = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'


def kanit_ani(robotlar=("site", "satis")):
    """#kanit bloğunun TEK damgası: bloktaki sayıların kaynaklarının en yeni anı. Kaynaklar: beceri ve kart dosyaları (OLCUM, mtime),
    denetçi hükümleri (hukum.json "zaman"), sayılan robotların saatli koşu dizinleri (ad damgası YYYYMMDD-HHMM; robotlar=None: kayıt
    dizini olan bütün robotlar, OLCUM["kosu"] toplamının kaynağı, /yatirimci kanıt satırı). Saatsiz dizin
    ve `_` arşivi damga vermez. Disk aynıysa sonuç aynı (basım anı değil): ikinci basım dosya yazmaz."""
    import datetime, kur_kosu
    adaylar = [datetime.datetime(int(OLCUM["tarih_tr_uzun"].split()[2]), _AY_NO[OLCUM["tarih_tr_uzun"].split()[1]],
                                 int(OLCUM["tarih_tr_uzun"].split()[0]), *map(int, OLCUM["saat"].split(":")))]
    adaylar += [datetime.datetime.fromisoformat(x["zaman"][:16]) for x in kur_kosu.oku()]
    if robotlar is None:
        robotlar = [d.name for d in ROBOTLAR.iterdir() if (d/"kayit").is_dir()]
    for robot in robotlar:
        for d in (ROBOTLAR/robot/"kayit").iterdir():
            z = re.match(r"(\d{8})-(\d{2})(\d{2})(?=\d{0,2}(?:-|$))", d.name)
            if d.is_dir() and not d.name.startswith("_") and z:
                adaylar.append(datetime.datetime.strptime(z.group(1) + z.group(2) + z.group(3), "%Y%m%d%H%M"))
    an = max(adaylar)
    return ("%d %s %d saat %s" % (an.day, _AY[an.month], an.year, an.strftime("%H:%M")),
            "%s %d, %d, %s" % (_AY_EN[an.month], an.day, an.year, an.strftime("%H:%M")))

def landing(takvim=""):
    m = Metin(); S = m.s
    env = envanter_kaynak(); v = vaka_tabani(); g = geo_olcumu()
    import kur_kosu
    kv = kur_kosu.veri(6); d = kv["dagilim"]
    if kv["toplam"] != kayit_sayisi("organizasyon"):
        raise OlcumDurdu("landing: denetçi hüküm %d ≠ günlük %d. Sayfa BASILMADI" % (kv["toplam"], kayit_sayisi("organizasyon")))
    site_kosu = kayit_sayisi("site")
    AD = adim_sayisi()
    ay_en = _AY_EN[_AY_NO[v["ay"]]]
    geo_ay_en = _AY_EN[_AY_NO[g["ay"]]]
    motor_tr = ", ".join(g["motor"][:-1]) + " ve " + g["motor"][-1]
    motor_en = ", ".join(g["motor"][:-1]) + " and " + g["motor"][-1]
    n_motor = len(g["motor"])
    yil_de = sayi_ayrilma_eki(v["yil"])[:-1]            # 2026'da (bulunma eki = ayrılma ekinin n'siz hâli)

    def dugme():
        return ('<a class="pill vurgu" href="%s">' % HEDEF + S(CTA_TR, CTA_EN) + '</a>')

    def taban_tablo(ek_sinif=""):
        satir = (("Firma adı geçmeyen soru", "Questions without the firm's name", str(v["soru"])),
                 ("Yapay zekâ cevabında firmanın anılması", "Times the AI answer named the firm", str(v["anilma"])),
                 ("Cevap hazırlanırken dönen kaynak sayfa", "Source pages returned while answering", str(v["kaynak"])),
                 ("Bunlardan firmanın sayfası", "Of these, the firm's own pages", str(v["musteri"])),
                 ("Adıyla aramada sitenin sırası", "Site's rank when searched by name", "%d." % v["sira"]))
        return ('<div class="taban%s"><p class="etiket">' % ek_sinif + S("Adı gizli bir iş ortağı · önce", "A client, name withheld · before") + '</p><table>'
                + "".join('<tr><td>%s</td><td>%s</td></tr>' % (S(a, b_), c) for a, b_, c in satir)
                + '</table><p class="sonra">' + S("Sonrası henüz ölçülmedi.", "After: not measured yet.") + '</p></div>')

    b = [JS_ISARET, '<main class="sayfa">', ortak_baslik(m)]

    # 2.3 · HERO
    b.append('<section class="hero hero-v6" id="hero">'
      '<p class="ust-satir" data-giris="1">' + S("Recla'nın sorusu: Paran neden girmiyor?", "Recla's question: Why isn't your money coming in?") + '</p>'
      '<h1 data-giris="2">' + S(H1_TR, H1_EN) + '</h1>'
      '<p class="alt" data-giris="3">' + S(ALT_TR, ALT_EN) + '</p>'
      '<div class="eylem" data-giris="4">' + dugme() + '<p class="aciklama mikro">' + S(MIKRO_TR, MIKRO_EN) + '</p>'
      + '<details class="pencere"><summary>' + S("Ölçümü gör →", "See the measurement →") + '</summary><div class="ic"><p>'
      + S("Bir danışmanlık firmasının alanında, firma adının geçmediği %d soru bir yapay zekâ modeline soruldu: firma %d kez anıldı. Cevaplar hazırlanırken dönen %d kaynak sayfanın %d tanesi firmanın sayfasıydı. Adıyla arandığında sitesi %d. sırada; yani adıyla bulunuyor, alanındaki sorularda anılmıyor. Sonrası henüz ölçülmedi."
          % (v["soru"], v["anilma"], v["kaynak"], v["musteri"], v["sira"]),
          "In a consulting firm's field, an AI model was asked %d questions that didn't include the firm's name: it named the firm %d times. Of the %d source pages returned while the answers were prepared, %d were the firm's. Searched by name, its site ranks %d; so it can be found by name, yet it isn't named in its field's questions. The \"after\" isn't measured yet."
          % (v["soru"], v["anilma"], v["kaynak"], v["musteri"], v["sira"]))
      + '</p></div></details></div>'
      + taban_tablo() + '</section>')

    # 2.4 · KANIT (2.4a kayıt · 2.4b içeriden görünen · 2.4c sayaç şeridi)
    b.append('<section class="bolum" id="kanit">'
      '<p class="ust-satir">' + S("Sırada ne olacak, merak ediyor musun?", "Want to know what happens next?") + '</p>'
      '<h2>' + S("Robotların kaydını oku", "Read the robots' log") + '</h2>'
      '<p class="tarih-satiri">' + S("Sayılar, kayıtların %s durumunu gösterir." % kanit_ani()[0], "The numbers show the logs as of %s." % kanit_ani()[1]) + '</p>'
      '<ul class="kayit">'
      '<li>' + S("Recla'yı Recla'nın robotları inşa ediyor ve çalıştırıyor: site robotunun %d koşusu açık kayıtta." % site_kosu,
                 "Recla is built and run by Recla's own robots: the site robot's %d runs are in the open log." % site_kosu) + ' ' + k("XJUqWH34") + kayit_bag(m, "site") + '</li>'
      '<li>' + S("İş ortağı sonucum henüz yok.", "My client result: none yet.") + ' ' + k("UlyZHxIs") + '</li>'
      '<li>' + S("Onayın olmadan dışarı hiçbir mesaj gitmez.", "No message goes out without your yes.") + ' ' + k("ormd8kWA") + kayit_bag(m, "satis") + '</li>'
      '<li>' + S("Robotların işini ayrı bir denetçi kontrol eder. Kaydı, geçmeyenler dahil: %d hükümden %d'%s geçti, %d saptı, %d eksik. "
                   "Geçti: iş, fişinde isteneni yaptı · saptı: fişin dışına çıktı · eksik: isteneni tam yapmadı." % (kv["toplam"], d["aligned"], sayi_iyelik(d["aligned"]), d["drifted"], d["incomplete"]),
                 "A separate auditor checks the robots' work. Its log, failures included: %d of %d verdicts passed, %d drifted, %d incomplete. "
                 "Passed: did what its brief asked · drifted: went outside the brief · incomplete: left part of it undone." % (d["aligned"], kv["toplam"], d["drifted"], d["incomplete"]))
      + ' ' + k("SJ9l98kf") + kayit_bag(m, "organizasyon") + '</li>'
      '<li>' + S("Ölçülmeyen şey vaka dosyamda boş durur, tahminle doldurulmaz.", "What isn't measured stays blank in my case file. No guesses.") + ' ' + k("NYO8E9eD") + '</li>'
      '<li>' + S("Tek tuş, tek eylem: robotların koşuları açık kayda basılır.", "One key, one action: the robots' runs are printed to an open log.") + '</li>'
      '</ul>'
      '<p class="olcum-sifir" id="olcum-sifir">'
      + S("%d %s'%s %s, Recla'nın adı geçmeyen %d soruda Recla'yı %d kez andı. Adıyla sorulduğunda %s motordan %s buldu."
          % (g["gun"], g["ay"], _AY_DE[g["ay"]], motor_tr, g["soru"], g["anilma"], sayi_yazi(n_motor), "biri" if g["adiyla_bulan"] == 1 else "%d tanesi" % g["adiyla_bulan"]),
          "On %d %s, %s named Recla %d times in %d questions that didn't include its name. Asked by name, %s of the %s engines found it."
          % (g["gun"], geo_ay_en, motor_en, g["anilma"], g["soru"], sayi_yazi(g["adiyla_bulan"], True), sayi_yazi(n_motor, True)))
      + ' ' + k("NYO8E9eD") + ' <a href="/vaka/recla-geo">' + S("Recla'nın kendi ölçümü →", "Recla's own measurement →") + '</a></p>'
      '<p class="bag-satiri">' + S("Robotların koşu kayıtları:", "The robots' run logs:") + ' '
      + ' · '.join('<a href="%s">%s</a>' % (h, S(tr, en)) for h, tr, en in (
          ("/robots/hareket", "hareket akışı", "activity feed"), (kayit_yolu("site"), "site", "site"),
          (kayit_yolu("satis"), "satış", "sales"), (kayit_yolu("organizasyon"), "denetçi", "auditor"),
          (kayit_yolu("kurulum"), "kurulum", "build"), (kayit_yolu("musteri-bulma"), "alıcı bulma kayıtları →", "lead-finding logs →")))
      + '</p>'
      '<div class="eylem" style="margin-top:18px">' + dugme() + '</div>'
      '<div class="iceride"><h3>' + S("İş ortağının içeride gördüğü", "What a client sees inside") + '</h3>'
      '<div class="kart"><p>' + S("Danışmanlık firması: yapay zekâ aramasında taban %d/%d, %d %s %d'%s ölçüldü. Sonrası henüz ölçülmedi."
                                 % (v["anilma"], v["soru"], v["gun"], v["ay"], v["yil"], yil_de),
                                 "Consulting firm: AI-search baseline %d/%d, measured %d %s %d. After: not measured yet."
                                 % (v["anilma"], v["soru"], v["gun"], ay_en, v["yil"]))
      + ' ' + k("QaqyxM6Q") + '</p><p style="margin-top:8px"><a class="silik-bag" href="/vaka/danismanlik-gorunurluk">' + S("Vakayı gör →", "See the case →") + '</a></p></div>'
      '<p class="duz" style="margin-top:12px">' + S("İçeridekiler bölümü henüz kurulmadı. Kurulunca davetli okurlar bölümlere yorum bırakabilecek; robotlar yorumları kaynak izine göre tartacak.",
                                                 "The insiders' section isn't built yet. Once it is, invited readers will be able to comment on sections, and the robots will weigh the comments against the source trail.")
      + ' ' + k("XJUqWH34") + '</p></div>'
      '<div class="serit"><span>' + S("%d kaynak kaydı" % env["biten"], "%d source records" % env["biten"]) + '</span>'
      # Sayı İddiası Kapısı (28 Eyl): önce "N müşteri işletmesi ölçüldü" (N = adsız vaka dosyası sayısı). Ölçülen dış müşteri
      # işletmesi 2'ydi (Supervise 22 Eyl · Timeturk 27 Eyl); ölçülmüş müşteri sayısının kaynağı yok → yalnız ölçülen söylenir.
      '<span>' + S("adı gizli bir iş ortağının tabanı ölçüldü: %d/%d, sonrası henüz yok" % (v["anilma"], v["soru"]),
                   "a client's baseline, name withheld: %d/%d; after: not yet" % (v["anilma"], v["soru"])) + '</span>'
      '<span>' + S("iş ortağı sonucu henüz yok", "client result: none yet") + '</span></div>'
      '</section>')

    # 2.5 · PROBLEM
    b.append('<section class="bolum" id="problem"><h2>' + S("Alıcıların seni nerede arıyor?", "Where are your customers looking for you?") + '</h2>'
      '<p class="gorunen" style="margin-top:12px">' + S("Bir alıcı yapay zekâya hangi işletmeyi seçeceğini sorarsa, cevapta senin adın var mı?",
                                                      "If a customer asks an AI which business to choose, is your name in the answer?") + ' ' + k("zwJyUuIr", "Fmh06z0L") + '</p>'
      '<p class="gorunen">' + S("Reklam çalışabilir, site güzel olabilir. Ama soruyu soran kişi cevapta seni görmüyorsa, seni aramaz.",
                                "Your ads may work and your site may look good. But if the person asking doesn't see you in the answer, they won't look for you.") + ' ' + k("kpOkVpSC", "NYO8E9eD") + '</p>'
      '</section>')

    # 2.6 · GEO
    b.append('<section class="bolum" id="geo">'
      '<p class="ust-satir">' + S("Biri yapay zekâya senin gibi bir işletme sorduğunda", "When someone asks AI for a business like yours") + '</p>'
      '<h2 class="kimlik-kutu">' + UCGEN + S("GEO robotu", "The GEO robot") + '</h2>'
      '<p class="alt-etiket">' + S("GEO: yapay zekâ cevaplarında görünür olmak. Bu iş kurulum robotunun (run optimized) işidir.",
                                "GEO: being visible in AI answers. This is work done by the build robot (run optimized).") + '</p>'
      '<p class="soru">' + S("Para getiren işin internette nerede kaçıyor?", "Where is the work that brings your money in leaking online?") + '</p>'
      '<p class="duz" style="margin-top:10px">' + S("Yapay zekâ seni anmıyorsa, GEO robotu önce nerede durduğunu ölçer, sonra neyin düzelmesi gerektiğini sırasıyla listeler.",
                                                  "If AI doesn't name your business, the GEO robot first measures where you stand, then lists what to fix, in order.") + ' ' + k("HK7J3lxd", "tgbi10vb") + '</p>'
      '<p class="duz">' + S("%s yapay zekâ motorunda, motorun gösterdiği kadarına bakar: cevapta adın geçiyor mu, motor kaynak gösteriyorsa siten orada mı, motorun okuduğu arama sonuçlarında siten var mı. %s motorun cevabı tarayıcıda tek tek yakalanır."
                             % (tr_bas(sayi_yazi(n_motor)), tr_bas(sayi_yazi(g["tarayici"]))),
                             "In %s AI engines, it checks as much as each engine shows: is your name in the answer, is your site among the sources if the engine lists any, is your site in the search results the engine reads. For %s engines, the answers are captured one by one in a browser."
                             % (sayi_yazi(n_motor, True), sayi_yazi(g["tarayici"], True))) + ' ' + k("QaqyxM6Q") + '</p>'
      '<p class="duz">' + S("Düzeltmeyi senin sitene robot kendisi taşımaz; o kısım senin onayınla elle kurulur.",
                            "The robot doesn't push fixes to your site by itself; that part is done by hand, with your approval.") + ' ' + k("XJUqWH34") + '</p>'
      '<p class="aciklama" style="margin-top:12px">' + S("Recla yazılı talimatla çalışır; robotlar sayfasında satırların kaynak izi yanında durur.",
                                                      "Recla runs on written instructions; on the robots page, the lines show their source trail.") + ' <a href="/robots">/robots</a></p>'
      '</section>')

    # 2.7 · FAYDA
    fayda = (("Adının geçip geçmediğini gösteren tarihli tablo: soru soru, motor motor.", "A dated table showing whether your name comes up: question by question, engine by engine."),
             ("Neyin düzelmesi gerektiğini sırasıyla yazan liste ve hazır dosyalar.", "A list of what to fix, in order, with the files ready."),
             ("Düzeltmeler senin onayınla sitene elle kurulur; onaysız değişiklik yok.", "Fixes go onto your site by hand, with your approval; no change without it."),
             ("Aynı sorular aynı yöntemle yeniden sorulur; önce ve sonra yan yana durur.", "The same questions are asked again the same way; before and after sit side by side."),
             ("Robotların ne yaptığı, ne öğrendiği ve sırada ne olduğu üç satırlık raporla gelir.", "What the robots did, what they learned and what comes next arrives as a three-line report."))
    b.append('<section class="bolum" id="fayda">'
      '<p class="ust-satir">' + S("Bulunmayı hak ediyorsun:", "You deserve to be found:") + '</p>'
      '<h2>' + S("Para getiren işini güçlendir.", "Upgrade the work that brings your money in.") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Para getiren iş = trafik + o trafiğin alıcıya dönmesi. İşe kaçağı ölçerek başlarım.",
                                                  "Money in = traffic + a way for that traffic to convert. I start by measuring where it leaks.") + ' ' + k("e5bkcnDJ") + '</p>'
      '<p class="duz" style="margin-top:12px"><b>' + S("GEO işini seçersen aboneliğinde kuracağım şey bu:", "If you pick the GEO work, this is what I'd set up in your subscription:") + '</b></p>'
      '<ol class="madde">' + "".join('<li>' + S(a, b_) + '</li>' for a, b_ in fayda) + '</ol>'
      '<p class="gorunen" style="margin-top:14px">' + S("Nerede kaçtığını göstereyim.", "I'll show you where it leaks.") + ' ' + k("XJUqWH34", "IcFneFCE") + '</p>'
      '<div class="eylem" style="margin-top:16px">' + dugme() + '</div></section>')

    # 2.8 · MİSYON · nasıl çalışır (K51: "üç adım", robot sayısı yok)
    b.append('<section class="bolum" id="misyon"><h2>' + S("Recla'nın misyonu", "Recla's mission") + '</h2>'
      '<p class="gorunen" style="margin-top:12px">' + S("Recla, bir işletmeye yapay zekânın onun hakkında neyi okuduğunu ve neyi okumadığını göstermek için var.",
                                                      "Recla exists to show a business what AI reads about it, and what it doesn't.") + ' ' + k("oAsDFGO7") + '</p>'
      '<p class="duz" style="margin-top:12px">' + S("%s adım: kaçak teşhis edilir, onu kapatan sistem kurulur, kurulunca gelen alıcı takip edilir." % tr_bas(AD[0]),
                                                  "%s steps: the leak is diagnosed, the system that closes it is built, and once built, the customer who comes in is followed up." % AD[1].capitalize()) + '</p>'
      '<p class="duz">' + S("Bu adımları yapan robotların adları: run organized teşhis eder · run optimized kurar · run systemized kurulunca takip eder.",
                            "The robots doing these steps are named: run organized diagnoses · run optimized builds · run systemized follows up once built.") + '</p>'
      + sema(m)
      + '<p class="duz">' + S("Neyi yöneteceğim, teşhis görüşmesinde birlikte seçilir.", "What I'll manage is picked together, in the diagnosis.") + '</p>'
      '<p class="duz">' + S("%d sistem Recla'nın kendi içinde kurulu. Şemadaki sistem, kayıt ve koşu sayıları da Recla'nın kendi işinden; iş ortağı sonucu değil." % OLCUM["skill"],
                                "%d systems running inside Recla itself. The system, log and run counts in the diagram are also from Recla's own work, not client results." % OLCUM["skill"]) + ' ' + k("XJUqWH34") + '</p>'
      + legend(m, ("Cümlelerin yanındaki küçük işaret o cümlenin kaynak izi: dayandığı yazılı talimatın kimliği.",
                      "The small mark beside a sentence is its Source Trail: the ID of the written rule behind it."))
      + '<p class="duz">' + S("Yaptığımın kaynağını gösteririm; kontrol edebilesin diye.", "I show the source of what I do, so you can check it.") + '</p>'
      '<p class="duz">' + S("En iyi yanı: “yapay zekâ beni anmıyor”dan “yapay zekâ beni anıyor”a geçersin. Bu yönü gösterir; sonuç için önceden söz vermem.",
                            "The best part: you move from “AI doesn't name me” to “AI names me”. That shows the direction; I don't promise the result in advance.") + ' ' + k("NYO8E9eD") + '</p>'
      '<p class="gorunen" style="margin-top:12px">' + S("Hedef: cevapta senin adın.", "The goal: your name in the answer.") + '</p></section>')

    # 2.9 · TEKLİF
    b.append('<section class="bolum" id="teklif"><h2>' + S("Nasıl başlanır", "How it starts") + '</h2>'
      '<div class="kartlar">'
      '<div class="kart"><div class="no">' + S("adım 1 · on beş dakika", "step 1 · fifteen minutes") + '</div><h3>' + S("Alıcı Kaçağı Teşhisi", "Customer-Leak Diagnosis") + '</h3><p>'
      + S("Alıcı kaçağı teşhisi: on beş dakikalık görüşme. " + TESHIS_TR + " Teşhiste, adının yapay zekâ cevaplarında geçip geçmediğini ölçmenin kapsamı da yazılır. Bir firma için bir kez; yükümlülük yok.",
          "Customer-leak diagnosis: a fifteen-minute call. " + TESHIS_EN + " In the diagnosis, the scope for measuring whether your name comes up in AI answers is written too. Once for one firm; no obligation.")
      + ' ' + k("Bodmxk4H", *TESHIS_DERS) + '</p></div>'
      '<p class="duz">' + S("Teşhisten sonra iki yol var: Başlangıç ya da Aylık Abonelik. Hangisinin sana uyduğu teşhis görüşmesinde birlikte seçilir.",
                            "After the diagnosis there are two paths: the Starter or the Monthly Subscription. Which one fits you is picked together in the diagnosis.") + ' ' + k("ahzoaYx8", "VD3XtFoP") + '</p>'
      '<div class="kart yol"><div class="no">' + S("başlangıç", "starter") + '</div><h3>' + S("Otuz Günlük İlk Proje", "Thirty-Day First Project") + '</h3>'
      '<p>' + S("Başlangıç: Otuz Günlük İlk Proje. Parayı getiren tek proje kurulur: arayan alıcıyı karşılayan sayfa ve onu getiren reklam, ya da bekleyen alıcıyı randevuya çeviren sayfa, ya da harita aramasında görünürlük. Hangisinin kurulacağı teşhiste önerilir. Dahil: tek projenin kurulumu, ölçümün kurulması, haftalık üç satırlık rapor, yayından sonra yedi gün düzeltme.",
                "Starter: Thirty-Day First Project. The one project that brings in money is built: a page that receives the customer who's searching plus the ad that brings them, or a page that turns a waiting customer into a booking, or visibility in map search. Which one gets built is recommended in the diagnosis. Included: the setup of the one project, the measurement setup, a weekly three-line report, seven days of fixes after launch.")
      + ' ' + k("y4NFj4Nv", "IcFneFCE") + '</p>'
      '<p>' + S("Recla'nın vakası kendi zinciri: ilk vaka, PCS Yazılım'ın ve kurucusunun dört sitesi. Ölçülen öncesi ve sonrası, adım adım kaydıyla ",
                "Recla's case is its own chain: the first case is the four sites of PCS Yazılım and its founder. The measured before and after, with each step's record, is ")
      + '<a href="/vaka/zincir">' + S("vaka sayfasında", "on the case page") + '</a>.' + ' ' + k("vnigEOnG") + '</p></div>'
      '<div class="kart yol onerilen"><span class="rozet-one">' + S("Sürekli ürün", "Ongoing product") + '</span><div class="no">' + S("profesyonel", "professional") + '</div><h3>' + S("Aylık Abonelik", "Monthly Subscription") + '</h3>'
      '<p>' + S("Profesyonel: Aylık Abonelik. Sonuç: seçilen işler kurulur ve kurulunca çalışmayı sürdürür; GEO seçildiyse önce ve sonra yan yana durur. Abonelikte teşhis, kurulum ve alıcı bulma ay ay sürer. Kurulunca robotlar ve sistemler ayın otuz günü, günün yirmi dört saati çalışır, müfredattaki talimatları uygular ve gelişir.",
                "Professional: Monthly Subscription. Outcome: the chosen work gets built and, once built, keeps running; if GEO is picked, before and after sit side by side. In the subscription, diagnosis, setup and customer finding continue month by month. Once built, the robots and systems run all thirty days of the month, around the clock, and keep applying the curriculum's instructions and improving.")
      + ' ' + k("y7Od6Ha0") + '</p>'
      '<p>' + S("GEO robotunun ölçümü bu işlerden biridir, teşhiste seçilebilir: GEO robotu ölçer ve listeler; düzeltme onayınla elle kurulur; aynı sorular yeniden sorulur. Haftalık üç satırlık rapor ve ayda bir tek sayfalık özet gelir. Ay-be-ay, yıllık kilit yok. Sıfırdan yeni bir proje tipi ayrı bir Başlangıç'tır.",
                "The GEO robot's measurement is one of these jobs and can be picked in the diagnosis: the GEO robot measures and lists; fixes are set up by hand with your approval; the same questions are asked again. A weekly three-line report and a one-page monthly summary arrive. Month to month, no annual lock-in. A brand-new project type is a separate Starter.")
      + ' ' + k("01M2DHQV") + '</p></div></div>'
      '<p class="duz" style="margin-top:14px">' + S("Fiyat kapsam yazıldıktan sonra görüşmede verilir. Kapsam görülmeden fiyat anlamlı değil; bu yüzden sayfada fiyat rakamı yok.",
                                                  "The price is given in the call, after the scope is written. Without the scope a price means nothing, so there are no prices on this page.") + ' ' + k("01M1A5A5") + '</p>'
      '<p class="duz">' + S("Recla bugün çevrim içi ödeme almıyor; ödeme e-fatura ve banka havalesiyle yapılır; kart bilgisi alınmaz ve saklanmaz.",
                            "Recla doesn't take online payments today; payment is made by e-invoice and bank transfer; card details are neither collected nor stored.") + ' ' + k("vnigEOnG") + '</p>'
      '<p class="duz">' + S("İptal: e-postayla yazılı bildirim yeterlidir; abonelik dönem sonuna kadar aktif kalır.",
                            "Cancellation: a written notice by email is enough; the subscription stays active until the end of the period.") + '</p>'
      '<p class="duz">' + S("Başlangıç'ın ve aboneliğin kapsamı teşhis görüşmesinde birlikte yazılır.", "The scope of the Starter and of the subscription is written together, in the diagnosis.") + '</p>'
      '<div class="eylem" style="margin-top:16px">' + dugme() + '</div></section>')

    # 2.10a · İTİRAZ
    b.append('<section class="bolum" id="itiraz"><h2>' + S("Söylenmemiş şey yok", "Nothing left unsaid") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Henüz hiçbir iş ortağına sonuç üretilmedi. Kurulu %d sistemin kanıtı, Recla'nın kendi işinde çalışmış olmaları: kanıt iş ortağında değil, Recla'da ölçüldü." % OLCUM["skill"],
                                                  "No client result has been produced yet. The proof for the %d installed systems is that they've worked in Recla's own business: it was measured at Recla, not at a client." % OLCUM["skill"]) + ' ' + k("UlyZHxIs", "XJUqWH34") + '</p>'
      '<p class="duz">' + S("İş ortağının sitesine düzeltmeyi kendisi taşıyan robot henüz hazır değil; o kısım onayınla elle yapılır.",
                            "The robot that moves fixes onto a client's site by itself isn't ready yet; that part is done by hand, with your approval.") + ' ' + k("XJUqWH34") + '</p>'
      '<div class="kim"><p class="duz"><b>' + S("Kim için:", "Who it's for:") + '</b> ' + S("sitesi olan, işini zaten yapan ve adının yapay zekâ cevaplarında geçip geçmediğini bilmek isteyen işletme.",
                                                                                        "a business with a site, already doing its work, that wants to know whether its name comes up in AI answers.") + '</p>'
      '<p class="duz"><b>' + S("Kim için değil:", "Who it's not for:") + '</b> ' + S("görünürlüğü olmayan bir işi var etmesini bekleyen; sonuç garantisi arayan.",
                                                                                 "anyone expecting it to create a business that has no presence; anyone looking for a guaranteed result.") + ' ' + k("fsOHWDD4") + '</p></div></section>')

    # 2.10b · SSS (FAQPage JSON-LD bas.py'de m.sss'ten)
    def sss(q_tr, q_en, c_tr, c_en, ids=(), bag=None):
        m.sss.append((q_tr, [c_tr]))
        # bag = (href, tr, en): cevabın altındaki iç bağlantı; JSON-LD'ye girmez (main #75 ile aynı biçim).
        ek = ('<p><a href="' + bag[0] + '">' + S(bag[1], bag[2]) + '</a></p>') if bag else ''
        return ('<details><summary>' + S(q_tr, q_en) + '</summary><div class="cevap"><p>' + S(c_tr, c_en)
                + ((' ' + k(*ids)) if ids else '') + '</p>' + ek + '</div></details>')
    b.append('<section class="bolum sss" id="sss"><h2>' + S("Sık sorulanlar", "Frequently asked") + '</h2>'
      + sss("Ne kadar tutar?", "How much does it cost?",
            TESHIS_TR + " Başlangıç'ın ve aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
            TESHIS_EN + " The price of the Starter and of the subscription is given in the call, after the scope is written.", ("01M1A5A5",) + TESHIS_DERS,
            ("/vaka/zincir", "Recla'nın vakası: kendi zinciri →", "Recla's case: its own chain →"))
      + sss("Ne kadar sürer?", "How long does it take?",
            "Teşhis on beş dakika. Üç motorlu ilk ölçümün bir iş ortağı için süresi henüz ölçülmedi; ölçmenin kapsamı teşhiste yazılır.",
            "The diagnosis takes fifteen minutes. How long a three-engine first measurement takes for a client hasn't been measured yet; its scope is written in the diagnosis.")
      # v6 "Kaç müşteri ölçüldü? ‹1›" → ölçülene indi (sayının kaynağı yok; Sayı İddiası Kapısı 28 Eyl).
      + sss("Ölçülmüş bir iş ortağı örneği var mı?", "Is there a measured client example?",
            "Evet: adı gizli bir danışmanlık firması, taban %d/%d (%d %s %d); sonrası henüz ölçülmedi. İş ortağı sonucu henüz yok."
            % (v["anilma"], v["soru"], v["gun"], v["ay"], v["yil"]),
            "Yes: a consulting firm, name withheld, baseline %d/%d (%d %s %d); the after isn't measured yet. No client result yet."
            % (v["anilma"], v["soru"], v["gun"], ay_en, v["yil"]), ("UlyZHxIs",),
            ("/vaka/danismanlik-gorunurluk", "Vakayı gör →", "See the case →"))
      + sss("Garanti veriyor musunuz?", "Do you guarantee results?", "Hayır, sonuç garantisi verilmez.", "No. Results aren't guaranteed.", ("NYO8E9eD",))
      + sss("Hangi yapay zekâyı kullanıyorsunuz?", "Which AI do you use?",
            "Ölçüm, soruyu soran kişinin kullandığı yapay zekâ motorlarında yapılır; motorların adı ölçüm tablosunda yazar.",
            "The measurement is done in the AI engines people ask; their names are in the measurement table.", ("oAsDFGO7",))
      + sss("Sitemin şifresini verecek miyim?", "Do I hand over my passwords?",
            "Şifre yok. Kendi hesabında yetki verirsin, istediğin an geri alırsın.", "No passwords. You grant access in your own account and take it back whenever you like.")
      + sss("Ödemeyi nasıl yaparım?", "How do I pay?", "E-fatura ve banka havalesiyle; kart bilgisi alınmaz.", "By e-invoice and bank transfer; no card details are taken.")
      + sss("Aboneliği nasıl iptal ederim?", "How do I cancel?",
            "E-postayla yazılı bildirim yeterlidir; abonelik dönem sonuna kadar aktif kalır.", "A written notice by email is enough; the subscription stays active until the end of the period.")
      + sss("Beni arayıp sıkıştırır mısınız?", "Will you chase me with calls?",
            "Bir kez aranırsın. Cevap yoksa aynı gün bir hatırlatma, sonra biter.", "You're called once. If there's no answer, one reminder the same day, then it stops.", ("JyW8M2wX", "xStRR0oy"))
      # 10. soru main #75'ten (D5: FAQPage 10 soru = görünen akordeon; test/cevap-sayfalari). "vekil kanıt" soğuk okurda takıldı:
      # cevap aynı olguyu düz söyler. #75'in "Recla yapay zekâ ile müşteri bulur mu?" sorusu v6 listesinde yok, girmedi (PR gövdesi).
      + sss("Yaptığınız işin kanıtı nerede?", "Where is the proof of your work?",
            "İş ortağı sonucu henüz sıfır. Robotların yaptığı işler saatiyle, robotuyla, türüyle ve sonucuyla hareket defterinde duruyor; geçmeyenler de listede.",
            "Client results are still zero. The jobs the robots do sit in the movement log with the time, the robot, the type of job and the result; failed ones are listed too.",
            ("XJUqWH34", "a0GjG6td"), ("/robots/hareket", "Robotların hareket defteri", "The robots' movement log"))
      + '<p class="aciklama" style="margin-top:14px">' + S("Yapay zekâ, otomasyon ve görünürlük üzerine %s soru daha, kanıtıyla: " % _cevap_n()[0],
                                                        "%s more questions on AI, automation and visibility, answered with proof: " % _cevap_n()[1].capitalize())
      + '<a href="/cevaplar">' + S("Cevaplar", "Answers") + '</a>. ' + S("Recla'nın kendi ölçümü: ", "Recla's own measurement: ")
      + '<a href="/vaka/recla-geo">' + S("Recla önce Recla için", "Recla first, for Recla") + '</a>.</p>'
      + '</section>')

    # 2.11 · HAKKIMIZDA A (kısa). #kurucu-anlatimi basılmadı: OLGULAR'da 2022 satırı yok, kullanıcı "evet"i bekliyor (A5).
    b.append('<section class="bolum" id="hakkimizda"><h2>' + S("Baştan sona Recla", "Recla in full") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Recla, %s'nin ürünü. Şirket %s'ta. Kurucu: %s." % (KASE["yasal"], KASE["yer"], KASE["kurucu"]),
                                                  "Recla is a product of %s. The company is based at %s. Founder: %s." % (KASE["yasal"], KASE["yer"], KASE["kurucu"])) + '</p>'
      '<p class="kayit-bag"><a href="/hakkimizda">' + S("Hakkımızda →", "About →") + '</a></p></section>')

    # 2.12 · SON (form burada; bütün düğmeler buraya iner)
    b.append('<section class="bolum son-v6" id="son"><h2>' + S("Adın cevapta var mı? Öğrenmenin yolu on beş dakika.", "Is your name in the answer? Finding out takes fifteen minutes.") + '</h2>'
      + teshis_formu(m, S, CTA_TR, CTA_EN, takvim)
      + '<p class="aciklama" style="margin-top:12px">' + S("Ad, telefon, işletme adı. On beş dakika, bir kez, yükümlülük yok.", "Name, phone, business name. Fifteen minutes, once, no obligation.") + '</p></section>')

    # 2.13 · ALT BİLGİ
    loglar = (("site", "site", "site"), ("satis", "satış", "sales"), ("organizasyon", "denetçi", "auditor"),
              ("kurulum", "kurulum", "build"), ("musteri-bulma", "alıcı bulma", "lead finding"))
    b.append('<footer class="alt-bilgi">'
      '<div class="grup"><b>' + S("Okumadan çıkanlar", "What the reading produced") + '</b>'
      # Aşama 1 (3 Eki): kampüs/kurs adları görünür metinden çıktı (hafıza sayfada-ders-yok-copy-wwp "Kampüs/kurs adı da pazarlama
      # cümlesine girmez"; anatomik bulgu 8 "Strategic Marketing 191 · AI Automation 320"). Sayılar yine envanterden; alan adları /robots'ta.
      + S("%d kaynak kaydı, iki alanın müfredatı · %d kart, okuma sürüyor" % (env["biten"], env["suren"]),
          "%d source records, two fields' curriculum · %d cards, reading in progress" % (env["biten"], env["suren"])) + ' <a href="/robots">/robots</a></div>'
      '<div class="grup"><b>' + S("Robotlar", "The robots") + '</b>' + S("run organized · run optimized (GEO işiyle) · run systemized", "run organized · run optimized (with its GEO work) · run systemized") + '</div>'
      '<div class="grup"><b>' + S("Klavyenin hikâyeleri: robotların koşu kayıtları", "Tales of the keyboard: the robots' run logs") + '</b>'
      + ' · '.join(['<a href="/robots/hareket">' + S("hareket akışı", "activity feed") + '</a>'] + ['<a href="%s">%s</a>' % (kayit_yolu(r), S(tr, en)) for r, tr, en in loglar]) + '</div>'
      '<div class="grup"><b>' + S("Site haritası", "Sitemap") + '</b>'
      + ' · '.join('<a href="%s">%s</a>' % (h, S(tr, en)) for h, tr, en in (
          ("/", "Ana sayfa", "Home"), ("/#misyon", "Misyon", "Mission"), ("/robots", "Robotlar", "Robots"),
          ("/vaka/danismanlik-gorunurluk", "Vaka", "Case"), ("/hakkimizda", "Hakkımızda", "About"), ("/iletisim", "İletişim", "Contact"))) + '</div>'
      '<div class="grup"><b>' + S("Yasal", "Legal") + '</b>'
      + ' · '.join('<a href="%s">%s</a>' % (h, S(tr, en)) for h, tr, en in (
          ("/kosullar", "Koşullar ve iade", "Terms and refunds"), ("/gizlilik", "Gizlilik", "Privacy"), ("/kvkk", "KVKK", "KVKK"))) + '</div>'
      '<div class="grup"><b>' + S("Sosyal", "Social") + '</b><a href="%s" rel="me noopener">Instagram @recla.app</a> · <a href="%s" rel="noopener">LinkedIn: PCS Yazılım</a></div>' % tuple(SOSYAL)
      + '<div class="grup"><a class="silik" href="/yatirimci">' + S("Recla'ya yatırım", "Invest Recla") + '</a></div>'
      # 1.8 (TBhS34km AA-B.md:1061 "Add a visible last updated date on the footer."; sahte tazelik yok AA-B.md:1114): tarih elle
      # yazılmaz; bas.py basım anında kur_ortak.sayfa_tarihi() ile yazar (sitemap lastmod ile aynı işlev). Yer tutucu 1 Ocak 2000.
      '<div class="grup guncel">' + S("Son güncelleme: 1 Ocak 2000", "Last updated: January 1, 2000") + '</div>'
      '<div class="kunye">' + UCGEN + '<p>Recla · hello@recla.app<br>' + kunye() + '</p></div>'
      '</footer></main>')

    # 2.14 · READER ASİSTANI (sağ alt turuncu üçgen). Yazışma kurulu değil: pencere bunu söyler, tek eylemi verir.
    b.append('<button type="button" class="sohbet-dugmesi" id="sohbet-dugmesi" data-sohbet aria-expanded="false" aria-controls="sohbet-penceresi" data-i18n-aria="%s" aria-label="Recla\'nın asistanıyla konuş">'
             % m.ph("Recla'nın asistanıyla konuş", "Talk to Recla's assistant") + UCGEN + '</button>'
      '<div class="sohbet-pencere" id="sohbet-penceresi" role="dialog" data-i18n-aria="%s" aria-label="Recla\'nın asistanı" hidden>' % m.ph("Recla'nın asistanı", "Recla's assistant")
      + '<button type="button" class="kapat" data-kapat>' + S("Kapat", "Close") + '</button>'
      '<p>' + S("Recla'nın asistanı henüz kurulmadı. Kurulunca Recla hakkındaki sorularını onaylı sayfa metninden ve ölçülmüş olgulardan cevaplayacak; bilmediğini uydurmayacak.",
                "Recla's assistant isn't built yet. Once it is, it will answer your questions about Recla from the approved page text and measured facts, and it won't make up what it doesn't know.") + '</p>'
      '<p>' + S("Şimdilik sorunu teşhis görüşmesinde sorabilirsin.", "For now, you can ask your question in the diagnosis call.") + '</p>'
      '<a class="pill" href="%s">' % HEDEF + S("Alıcı kaçağı teşhisi formunu aç", "Open the customer-leak diagnosis form") + '</a></div>')

    govde = "".join(b)
    # v6 2.4a satır 4 ("izler N ayrı talimata gider") basılmadı: soğuk okur (28 Eyl) "benim için ne anlama geldiğini hiç
    # anlamadım" dedi; sayı /robots'ta duruyor. dkgzCY1z "Is it going to be misunderstood?"
    assert "@@" not in govde, "doldurulmamış yer tutucu"
    kur_k.SON_METIN = m
    h = kafa("Recla", "", MENU_CSS + LANDING_CSS + FORM_CSS)
    return h + govde + "\n" + kuyruk(m, MENU_JS + "\n" + SOHBET_JS + "\n" + FORM_JS, canli=False)
