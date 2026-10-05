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
from kur_ortak import _OLCUM_KOK, _AY, OlcumDurdu, _iki
import kur_k
import denetci_sayi
from kur_k import FORM_CSS, FORM_JS, teshis_formu
# E dalgası · anasayfa (2 Eki, E-ADIMI 1 · 3 · 4 · 17): ilk ekran metni ve CSS'i tek kaynaktan; basılı sayfaya cerrahi yama aynı sabitleri kullanır.
from kur_anasayfa_e import H1_TR, H1_EN, NE_TR, NE_EN, CSS as ILK_CSS, SSS_TR, SSS_EN

KUR = pathlib.Path(__file__).resolve().parent
ENVANTER = KUR / "envanter-son.json"
VAKALAR = _OLCUM_KOK / "Bilinc" / "recla" / "vakalar"
GEO_OZET = _OLCUM_KOK / "Robotlar" / "kurulum" / "kayit" / "20260924-0515-geo-recla-12sorgu" / "ozet.md"
CTA_TR, CTA_EN = "On beş dakikalık müşteri kaçağı teşhisini al", "Get the fifteen-minute buyer-leak diagnosis"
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
.pill .tus{font-size:14px;opacity:.8}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .pill.vurgu{color:#1B1A17}}
:root[data-theme="dark"] .pill.vurgu{color:#1B1A17}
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
.bolum h2.bas{margin-bottom:4px}
.sohbet-dugmesi{position:fixed;right:calc(@@SAG@@px + env(safe-area-inset-right,0px));bottom:calc(@@ALT@@px + env(safe-area-inset-bottom,0px));z-index:30;width:@@CAP@@px;height:@@CAP@@px;border-radius:50%;border:0;background:var(--pill);box-shadow:var(--golge-buyuk);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform @@HOVER@@ms cubic-bezier(.33,0,0,1)}
.sohbet-dugmesi:hover{transform:scale(1.1)}
.alt-cubuk{padding-right:calc(@@SAG@@px + @@CAP@@px + 12px + env(safe-area-inset-right,0px))}
@media (min-width:1100px){.alt-cubuk{display:none}}
.sohbet-dugmesi svg{width:@@SIMGE@@px;height:@@SIMGE@@px}
html.js .sohbet-dugmesi:not(.cikti){opacity:0;visibility:hidden}
@media (prefers-reduced-motion:reduce){.sohbet-dugmesi{transition:none}}
.sohbet-dugmesi:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.sohbet-pencere{position:fixed;right:calc(@@SAG@@px + env(safe-area-inset-right,0px));bottom:calc(@@PENCERE@@px + env(safe-area-inset-bottom,0px));z-index:30;width:min(360px,calc(100vw - 28px));background:var(--kart);border-radius:22px;box-shadow:var(--golge-buyuk);padding:16px 18px;display:grid;gap:10px;font-size:15.5px}
.sohbet-pencere .kapat{justify-self:end;border:0;background:transparent;color:var(--soluk);font:600 14px/1 var(--sans);min-height:44px;min-width:44px;cursor:pointer}
@media (min-width:1100px){.sayfa{max-width:760px}
  /* R3 · 1280 ilk ekran: cobratate 1280'de iki sütun, okuma bloğu 535–742 px (Bilinc/recla/prototip-genislik/cobratate/olcum-bolum.json).
     Hero 1160 px kapsayıcıda iki sütun (metin ~620 · taban tablosu 420); başlık aynı hizaya; alttaki bölümler 720 px okuma sütununda kalır. */
  .hero-v6{display:grid;grid-template-columns:minmax(0,1fr) 420px;column-gap:64px;align-items:start;margin-inline:calc(50% - min(580px, 50vw - 32px))}
  .hero-v6 > *{grid-column:1}
  .hero-v6 > .taban{grid-column:2;grid-row:1 / span 4;margin-top:6px}
  .hero-v6 h1{font-size:46px;line-height:1.08}
  .ust-menu:has(+ .hero-v6),.ust-menu:has(+ .beyin-bolum){margin-inline:calc(50% - min(580px, 50vw - 32px))}
}
/* Recla Beyni (28 Eyl, kullanıcı: "landing page de kullanalım direkt en üstte"): /beyin ile aynı betik (beyin/beyin.js).
   Sahne sayfa sütunundan geniş (en çok 1040 px); kenar payı 24 px, kaydırma çubuğu olan masaüstünde de taşmaz. */
.beyin-bolum{width:min(1040px,max(100%,calc(100vw - 48px)));margin-left:calc((100% - min(1040px,max(100%,calc(100vw - 48px))))/2);margin-bottom:28px}
.beyin-ust{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;margin-bottom:10px;font-family:var(--mono);font-size:13.5px}
.beyin-durum{display:inline-flex;align-items:center;gap:8px}
.beyin-nokta{width:10px;height:10px;border-radius:50%;background:var(--iyi);flex:none}
.beyin-durum[data-durdu] .beyin-nokta{background:transparent;border:2px solid var(--soluk)}
.beyin-ust a{display:inline-flex;align-items:center;min-height:44px;text-underline-offset:3px}
.beyin-sahne{background:#1B1A17;color:#F6F4EF;border-radius:18px;overflow:hidden}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .beyin-sahne{background:#121110}}
:root[data-theme="dark"] .beyin-sahne{background:#121110}
.beyin-sahne canvas{display:block;width:100%}
.beyin-alt{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:12px 16px 14px;border-top:1px solid rgba(246,244,239,.10);font-family:var(--mono);font-size:13px;color:#A9A69C}
.beyin-simdi{flex:1 1 260px;color:#F6F4EF;min-height:1.5em}
.beyin-dugme{font:inherit;font-family:var(--mono);font-size:13px;min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:1px solid rgba(246,244,239,.22);background:transparent;color:#F6F4EF;cursor:pointer}
.beyin-dugme:focus-visible{outline:2px solid #34C759;outline-offset:2px}
.beyin-dugme[disabled]{opacity:.45;cursor:default}
"""

SOHBET_JS = """(function(){var b=document.querySelector("[data-sohbet]"),p=document.getElementById("sohbet-penceresi");if(!b||!p)return;
setTimeout(function(){b.classList.add("cikti");},@@GECIKME@@);
(function(){var c=document.querySelector("[data-alt-cubuk]"),h=document.querySelector(".ilk-ekran .pill"),s=document.getElementById("son");if(!c||!h||!s||!("IntersectionObserver" in window))return;
var hg=true,sg=false;function g(){c.hidden=hg||sg;}
new IntersectionObserver(function(es){es.forEach(function(x){hg=x.isIntersecting;});g();}).observe(h);
var ig={};var io=new IntersectionObserver(function(es){es.forEach(function(x){ig[x.target.id||"alt"]=x.isIntersecting;});sg=!!(ig.son||ig.alt);g();},{threshold:0.05});
io.observe(s);var f=document.querySelector(".alt-bilgi");if(f)io.observe(f);})();
function ac(x){p.hidden=!x;b.setAttribute("aria-expanded",x?"true":"false");if(x){var f=p.querySelector("a,button");if(f)f.focus();}}
b.addEventListener("click",function(){ac(p.hidden);});
p.querySelector("[data-kapat]").addEventListener("click",function(){ac(false);b.focus();});
p.querySelector("a").addEventListener("click",function(){ac(false);});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!p.hidden){ac(false);b.focus();}});})();"""

# R2 sohbet düğmesi (kullanıcı 28 Eyl 05:4x: "chat bot butonu da biraz daha gucuk olsun sayfada cobrate sayfasi gibi sonradan
# ciksin hemen belirmesin ... sembolunde bizim yesil pilli 2 gozlu kaynak kodlu robot olsun"). Değerler cobratate ölçümünden
# (plan-anlik/20260928-TIP-PROTOTIPI-R2/cobratate.md). JS kapalıyken düğme hep görünür (gizleme yalnız html.js altında).
# Ölçüm (cobratate.com, 28 Eyl, başsız Chromium 3 tur): Intercom düğmesi zamanla çıkar (setTimeout 5000 + yükleme): 1280'de
# 6496 ms, 375'te 6758-7306 ms · kaydırma tetik değil · geçişsiz anında belirir · 48×48 · sağ/alt 20 px · hover 250 ms %110.
# Şimdiki düğme 56 px → 48 px. R3: simge 30 → 40 px (ana logonun kafası kutunun ~%60'ı; 30 px'te kafa ~18 px kalıyordu). Ders S279IbBN bu konuyu kapsamıyor (altyazı + OCR'da chat/pop up/appear/delay 0).
SOHBET = dict(CAP=48, SIMGE=40, SAG=20, ALT=20, HOVER=250, GECIKME=6500)
SOHBET["PENCERE"] = SOHBET["ALT"] + SOHBET["CAP"] + 10
def sohbet_doldur(s):
    for k_, v_ in SOHBET.items():
        s = s.replace("@@%s@@" % k_, str(v_))
    return s
# Simge: Bilinc/recla/marka/logo-ana/recla-logo-ana.svg (ana logo, KPnYjr42 kafada oyuk). Satır içi: <style> sınıfları
# dolguya çevrildi (sayfaya sızmaz), mask kimliklerine "sb" öneki. Kafa dosyadaki gibi sabit #FFFFFF, gözler #34C759 (P13 · kullanıcı 3 Eki
# "nft gibi dusun Recla bir ve tek tane her zaman her yerde ayni sey": zemine göre değişen kafa rengi varyanttı; koyu temada kafa koyulaşıyordu).
ROBOT_SIMGE = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><mask id="sbmgkare0" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><polygon points="34.69,31.81 29.90,39.25 33.23,39.25 32.46,44.52 37.42,37.09 34.09,37.09" fill="#000" stroke="#000" stroke-width="1.65" stroke-linejoin="round"/></mask><mask id="sbmgkare1" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><polygon points="69.88,31.81 65.09,39.25 68.43,39.25 67.66,44.52 72.62,37.09 69.28,37.09" fill="#000" stroke="#000" stroke-width="1.65" stroke-linejoin="round"/></mask><mask id="sbmgkarekafa" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><text x="50.05" y="66.57" text-anchor="middle" font-family="ui-monospace, SF Mono, SFMono-Regular, Menlo, monospace" font-weight="600" font-size="9.85" letter-spacing="0.2" fill="#000">KPnYjr42</text><polygon points="34.69,31.81 29.90,39.25 33.23,39.25 32.46,44.52 37.42,37.09 34.09,37.09" fill="#000"/><polygon points="69.88,31.81 65.09,39.25 68.43,39.25 67.66,44.52 72.62,37.09 69.28,37.09" fill="#000"/></mask></defs><g style="fill:#FFFFFF" mask="url(#sbmgkarekafa)"><path d="M90.23,50.00 L90.23,59.37 L90.21,62.36 L90.19,64.54 L90.15,66.30 L90.10,67.82 L90.04,69.16 L89.96,70.36 L89.88,71.47 L89.79,72.48 L89.68,73.43 L89.56,74.32 L89.44,75.15 L89.30,75.94 L89.14,76.69 L88.98,77.40 L88.81,78.08 L88.62,78.72 L88.42,79.34 L88.21,79.93 L87.99,80.49 L87.75,81.03 L87.50,81.55 L87.24,82.05 L86.96,82.53 L86.68,82.99 L86.38,83.43 L86.06,83.85 L85.73,84.26 L85.39,84.65 L85.03,85.03 L84.65,85.39 L84.26,85.73 L83.85,86.06 L83.43,86.38 L82.99,86.68 L82.53,86.96 L82.05,87.24 L81.55,87.50 L81.03,87.75 L80.49,87.99 L79.93,88.21 L79.34,88.42 L78.72,88.62 L78.08,88.81 L77.40,88.98 L76.69,89.14 L75.94,89.30 L75.15,89.44 L74.32,89.56 L73.43,89.68 L72.48,89.79 L71.47,89.88 L70.36,89.96 L69.16,90.04 L67.82,90.10 L66.30,90.15 L64.54,90.19 L62.36,90.21 L59.37,90.23 L50.00,90.23 L40.63,90.23 L37.64,90.21 L35.46,90.19 L33.70,90.15 L32.18,90.10 L30.84,90.04 L29.64,89.96 L28.53,89.88 L27.52,89.79 L26.57,89.68 L25.68,89.56 L24.85,89.44 L24.06,89.30 L23.31,89.14 L22.60,88.98 L21.92,88.81 L21.28,88.62 L20.66,88.42 L20.07,88.21 L19.51,87.99 L18.97,87.75 L18.45,87.50 L17.95,87.24 L17.47,86.96 L17.01,86.68 L16.57,86.38 L16.15,86.06 L15.74,85.73 L15.35,85.39 L14.97,85.03 L14.61,84.65 L14.27,84.26 L13.94,83.85 L13.62,83.43 L13.32,82.99 L13.04,82.53 L12.76,82.05 L12.50,81.55 L12.25,81.03 L12.01,80.49 L11.79,79.93 L11.58,79.34 L11.38,78.72 L11.19,78.08 L11.02,77.40 L10.86,76.69 L10.70,75.94 L10.56,75.15 L10.44,74.32 L10.32,73.43 L10.21,72.48 L10.12,71.47 L10.04,70.36 L9.96,69.16 L9.90,67.82 L9.85,66.30 L9.81,64.54 L9.79,62.36 L9.77,59.37 L9.77,50.00 L9.77,40.63 L9.79,37.64 L9.81,35.46 L9.85,33.70 L9.90,32.18 L9.96,30.84 L10.04,29.64 L10.12,28.53 L10.21,27.52 L10.32,26.57 L10.44,25.68 L10.56,24.85 L10.70,24.06 L10.86,23.31 L11.02,22.60 L11.19,21.92 L11.38,21.28 L11.58,20.66 L11.79,20.07 L12.01,19.51 L12.25,18.97 L12.50,18.45 L12.76,17.95 L13.04,17.47 L13.32,17.01 L13.62,16.57 L13.94,16.15 L14.27,15.74 L14.61,15.35 L14.97,14.97 L15.35,14.61 L15.74,14.27 L16.15,13.94 L16.57,13.62 L17.01,13.32 L17.47,13.04 L17.95,12.76 L18.45,12.50 L18.97,12.25 L19.51,12.01 L20.07,11.79 L20.66,11.58 L21.28,11.38 L21.92,11.19 L22.60,11.02 L23.31,10.86 L24.06,10.70 L24.85,10.56 L25.68,10.44 L26.57,10.32 L27.52,10.21 L28.53,10.12 L29.64,10.04 L30.84,9.96 L32.18,9.90 L33.70,9.85 L35.46,9.81 L37.64,9.79 L40.63,9.77 L50.00,9.77 L59.37,9.77 L62.36,9.79 L64.54,9.81 L66.30,9.85 L67.82,9.90 L69.16,9.96 L70.36,10.04 L71.47,10.12 L72.48,10.21 L73.43,10.32 L74.32,10.44 L75.15,10.56 L75.94,10.70 L76.69,10.86 L77.40,11.02 L78.08,11.19 L78.72,11.38 L79.34,11.58 L79.93,11.79 L80.49,12.01 L81.03,12.25 L81.55,12.50 L82.05,12.76 L82.53,13.04 L82.99,13.32 L83.43,13.62 L83.85,13.94 L84.26,14.27 L84.65,14.61 L85.03,14.97 L85.39,15.35 L85.73,15.74 L86.06,16.15 L86.38,16.57 L86.68,17.01 L86.96,17.47 L87.24,17.95 L87.50,18.45 L87.75,18.97 L87.99,19.51 L88.21,20.07 L88.42,20.66 L88.62,21.28 L88.81,21.92 L88.98,22.60 L89.14,23.31 L89.30,24.06 L89.44,24.85 L89.56,25.68 L89.68,26.57 L89.79,27.52 L89.88,28.53 L89.96,29.64 L90.04,30.84 L90.10,32.18 L90.15,33.70 L90.19,35.46 L90.21,37.64 L90.23,40.63 Z"/></g><g mask="url(#sbmgkare0)" fill="#34C759"><rect x="21.08" y="31.81" width="25.16" height="12.71" rx="3.68"/><rect x="18.67" y="36.51" width="1.52" height="3.30" rx="0.76"/></g><g mask="url(#sbmgkare1)" fill="#34C759"><rect x="56.28" y="31.81" width="25.16" height="12.71" rx="3.68"/><rect x="53.86" y="36.51" width="1.52" height="3.30" rx="0.76"/></g></svg>'

# ——— R4 · ÇALIŞAN DÜZEN (kullanıcı 28 Eyl 07:1x: "landing pagede muhtesem bir robotlar sistemler toolar calisiyor vibe i vermeliyiz
# animasyon efektli" · "bir insturction ile reference li ve pararlel halde vibe vermeliyiz"). Akış: talimat → kaynak izi → paralel
# robotlar. SAHTE CANLILIK YOK (XJUqWH34 :15 kurulmamışı kurulu gösterme · Bilinc/recla/marka/ROBOT-HALLERI.md §2 kural 7): şerit
# yalnız gerçek satırla oynar; basımda tools/kur/hareket-son.json (tarihiyle yazılır), tarayıcıda /robots/hareket.json (aynı köken).
# Son yazım 60 dk'dan eskiyse "akış durdu" (ROBOT-HALLERI #5, kur_hareket DURDU_DK). Robot adı + fiil: ROBOT-HALLERI §1 Robotlar.
# Metin sözlüğe anahtar olarak girmez (data-tr/data-en): mevcut 198 anahtar kaymaz. Hareket azaltmada hiçbir şey oynamaz.
CALISAN_ROBOT = {   # anahtar: (TR ad, EN ad, TR fiil, EN fiil)
    "site": ("Site robotu", "Site robot", "ölçer", "measures"),
    "satis": ("Satış robotu", "Sales robot", "hazırlar", "prepares"),
    "kurulum": ("Kurulum robotu", "Build robot", "kurar", "builds"),
    "organizasyon": ("Organizasyon robotu", "Organization robot", "yönetir", "manages"),
    "birlestirme": ("Birleştirme robotu", "Merge robot", "birleştirir", "merges"),
    "yayin": ("Yayın robotu", "Release robot", "yayınlar", "releases"),
    "akis": ("Akış robotu", "Flow robot", "işler", "runs flows"),
    "insan": ("İnsan", "Human", "onaylar", "approves"),
    "musteri-bulma": ("Müşteri bulma robotu", "Lead-finding robot", "bulur", "finds"),
}
CALISAN_SERIT = 6
def calisan_bolumu(env):
    import datetime as _dt
    try:
        h = json.loads((KUR / "hareket-son.json").read_text(encoding="utf-8"))
        say = h["sayac"]["robot"]; g7 = int(h["sayac"]["g7"]); son = h["son"]; yaz = h["son_yazim"]
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise OlcumDurdu("landing: hareket-son.json okunamadı (%s). Sayfa BASILMADI" % e)
    an = _dt.datetime.fromisoformat(yaz)
    an_tr = "%d %s %02d:%02d" % (an.day, {9: "Eyl", 10: "Eki"}.get(an.month, str(an.month)), an.hour, an.minute)
    sirali = sorted(CALISAN_ROBOT, key=lambda k_: -int(say.get(k_, 0)))[:CALISAN_SERIT]
    en_cok = max(1, max(int(say.get(k_, 0)) for k_ in sirali))
    def serit(k_):
        tr, en, ftr, fen = CALISAN_ROBOT[k_]; n = int(say.get(k_, 0))
        return ('<li class="serit-robot" data-robot="%s"><span class="nokta" aria-hidden="true"></span>'
                '<span class="ad">%s <small>%s</small></span>'
                '<span class="cubuk" aria-hidden="true"><i style="--y:%d%%"></i></span>'
                '<span class="sayi"><b data-sayi>%d</b> <small>%s</small></span>'
                '<span class="serit-son" data-son></span></li>'
                % (k_, _iki(tr, en), _iki(ftr, fen), round(100 * n / en_cok), n, _iki("7 günde", "in 7 days")))
    return ('<section class="bolum calisan" id="calisan" data-calisan aria-labelledby="calisan-baslik">'
      '<h2 class="bas" id="calisan-baslik">' + _iki("Çalışan düzen", "The system at work") + '</h2>'
      '<p class="duz calisan-alt">' + _iki("Talimat → kaynak izi → paralel robotlar. Sayılar robotların açık kaydından; oynayan şeylerin hepsi gerçek bir satır.",
                                          "Instruction → source trail → robots in parallel. The numbers come from the robots' open log; all that moves is a real row.") + '</p>'
      '<div class="akis-uc">'
      '<div class="uc talimat"><p class="etiket">' + _iki("Talimat", "Instruction") + '</p>'
      '<p class="buyuk"><b>%d</b> %s</p><p class="kucuk">%s</p></div>' % (env["biten"], _iki("kaynak kaydı", "source records"),
          _iki("İş, yazılı bir talimattan başlar.", "A job starts from a written instruction."))
      + '<div class="uc iz" aria-hidden="true"><span class="hat"><i></i></span><p class="etiket">' + _iki("kaynak izi", "source trail") + '</p><code>XJUqWH34</code></div>'
      '<div class="uc robotlar"><p class="etiket">' + _iki("Paralel robotlar", "Robots in parallel") + '</p>'
      '<ul class="serit-liste">' + "".join(serit(k_) for k_ in sirali) + '</ul></div></div>'
      '<p class="calisan-durum" data-durum><span class="isik" aria-hidden="true"></span>'
      '<span data-durum-yazi>' + _iki("Basım anı: %s · 7 günde %d satır" % (an_tr, g7), "Printed at: %s · %d rows in 7 days" % (an_tr, g7)) + '</span> · '
      '<a href="/robots/hareket">' + _iki("hareket akışının tamamı →", "the full activity feed →") + '</a></p>'
      '</section>')

# Şerit son satırı sınıfı "serit-son": "son" iken sayfa sonu bölümünün genel .son kuralı (padding-block 36px, ortalı) sızıyordu;
# 1280/375 çekimde her şerit ~100 px boş yer tutuyordu (plan-anlik/20260928-TIP-PROTOTIPI-R4, 28 Eyl).
CALISAN_CSS = """
.calisan-alt{margin-top:4px;color:var(--soluk)}
.akis-uc{margin-top:18px;display:grid;gap:12px}
.akis-uc .uc{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:14px 18px}
.akis-uc .etiket{font:600 12px/1.3 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);margin-bottom:6px}
.akis-uc .buyuk{font-family:var(--serif);font-size:20px}.akis-uc .buyuk b{font-size:28px;letter-spacing:-.02em}
.akis-uc .kucuk{font-size:14px;color:var(--soluk);margin-top:2px}
.akis-uc .iz{background:none;box-shadow:none;padding:0 18px;display:flex;align-items:center;gap:10px}
.akis-uc .iz code{font:12px var(--mono);background:var(--cip);border-radius:6px;padding:2px 6px}
.akis-uc .hat{position:relative;display:block;width:2px;height:34px;background:var(--cizgi);border-radius:2px;overflow:hidden;flex:none}
.akis-uc .hat i{position:absolute;left:-2px;top:0;width:6px;height:6px;border-radius:50%;background:var(--vurgu);opacity:0}
.serit-liste{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.serit-robot{display:grid;grid-template-columns:10px minmax(0,1fr) 64px auto;grid-template-areas:"n a c s" ". o o o";column-gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--cizgi)}
.serit-robot:first-child{border-top:0}
.serit-robot .nokta{grid-area:n;width:8px;height:8px;border-radius:50%;background:var(--cizgi)}
.serit-robot.son24 .nokta{background:var(--vurgu)}
.serit-robot .ad{grid-area:a;font-size:15px;font-weight:600}.serit-robot .ad small{font-weight:400;color:var(--soluk)}
.serit-robot .cubuk{grid-area:c;height:6px;border-radius:99px;background:var(--cip);overflow:hidden}
.serit-robot .cubuk i{display:block;height:100%;width:var(--y);border-radius:99px;background:var(--murekkep);opacity:.55}
.serit-robot .sayi{grid-area:s;font:13px var(--mono);color:var(--soluk);white-space:nowrap}.serit-robot .sayi b{color:var(--murekkep)}
.serit-robot .serit-son{grid-area:o;font-size:12.5px;color:var(--soluk);min-height:0}
.calisan-durum{margin-top:12px;font-size:13.5px;color:var(--soluk);display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.calisan-durum .isik{width:8px;height:8px;border-radius:50%;background:var(--cizgi)}
.calisan-durum.canli .isik{background:var(--iyi)}
.calisan-durum.durdu .isik{background:transparent;border:1.5px solid var(--soluk)}
.calisan-durum a{color:var(--soluk);text-underline-offset:3px;min-height:24px;line-height:24px;display:inline-block}
@media (min-width:760px){
  .akis-uc{grid-template-columns:minmax(0,.9fr) 96px minmax(0,1.6fr);align-items:center;gap:0}
  .akis-uc .iz{flex-direction:column;padding:0}
  .akis-uc .hat{width:100%;height:2px}
  .akis-uc .hat i{top:-2px;left:0}
}
@media (prefers-reduced-motion:no-preference){
  html.js .calisan:not(.akti) .serit-robot{opacity:0;transform:translateX(-6px)}
  html.js .calisan:not(.akti) .serit-robot .cubuk i{width:0}
  .calisan .serit-robot{transition:opacity .45s ease,transform .45s cubic-bezier(.32,.72,.33,1);transition-delay:calc(var(--s,0)*110ms + 380ms)}
  .calisan .serit-robot .cubuk i{transition:width .8s cubic-bezier(.32,.72,.33,1);transition-delay:calc(var(--s,0)*110ms + 480ms)}
  .calisan.akti .hat i{animation:iz-ak .9s cubic-bezier(.45,0,.2,1) 1 both}
  @keyframes iz-ak{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(30px)}}
  .serit-robot.nabiz .nokta{animation:serit-nabiz 1.2s ease-out 1}
  @keyframes serit-nabiz{0%{box-shadow:0 0 0 0 var(--vurgu)}100%{box-shadow:0 0 0 9px transparent}}
}
@media (prefers-reduced-motion:no-preference) and (min-width:760px){
  @keyframes iz-ak{0%{opacity:0;transform:translateX(0)}15%{opacity:1}100%{opacity:0;transform:translateX(90px)}}
}
"""

CALISAN_JS = """(function(){var s=document.querySelector("[data-calisan]");if(!s)return;
s.querySelectorAll(".serit-robot").forEach(function(li,i){li.style.setProperty("--s",i);});
var ADLAR=@@ADLAR@@,gor=false,sonAn={};
function en(){return document.documentElement.lang==="en";}
function once(z){var dk=Math.max(0,Math.round((Date.now()-new Date(z).getTime())/60000));
 if(dk<60)return en()?dk+" min ago":dk+" dk önce";var sa=Math.round(dk/60);if(sa<48)return en()?sa+" h ago":sa+" sa önce";var g=Math.round(sa/24);return en()?g+" days ago":g+" gün önce";}
function uygula(d){if(!d||!d.sayac||!d.son)return;var r=d.sayac.robot||{},enc=1;
 s.querySelectorAll(".serit-robot").forEach(function(li){var k=li.getAttribute("data-robot");enc=Math.max(enc,+(r[k]||0));});
 s.querySelectorAll(".serit-robot").forEach(function(li){var k=li.getAttribute("data-robot"),n=+(r[k]||0);
  li.querySelector("[data-sayi]").textContent=n;li.querySelector(".cubuk i").style.setProperty("--y",Math.round(100*n/enc)+"%");
  var sat=null;for(var i=0;i<d.son.length;i++){if(d.son[i].robot===k){sat=d.son[i];break;}}
  var el=li.querySelector("[data-son]");
  if(sat){el.textContent=once(sat.zaman)+" · "+(en()?sat.en:sat.tr);var yeni=Date.now()-new Date(sat.zaman).getTime()<864e5;li.classList.toggle("son24",yeni);
   if(sonAn[k]&&sonAn[k]!==sat.zaman){li.classList.remove("nabiz");void li.offsetWidth;li.classList.add("nabiz");}sonAn[k]=sat.zaman;}
  else{el.textContent="";li.classList.remove("son24");}});
 var dur=s.querySelector("[data-durum]"),y=s.querySelector("[data-durum-yazi]"),dk=(Date.now()-new Date(d.son_yazim).getTime())/60000;
 dur.classList.toggle("canli",dk<=60);dur.classList.toggle("durdu",dk>60);
 var zs=0;(d.son||[]).forEach(function(r){var t=Date.parse(r&&r.zaman);if(t>zs)zs=t;});var zk=new Date(zs||d.son_yazim);y.textContent=(en()?(dk<=60?"live · last write ":"last record ")+once(d.son_yazim):"Son kayıt: "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(zk)+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(zk))+" · "+(en()?d.sayac.g7+" rows in 7 days":"7 günde "+d.sayac.g7+" satır");
 if(!gor){gor=true;requestAnimationFrame(function(){s.classList.add("akti");});}}
function cek(){fetch("/robots/hareket.json",{headers:{Accept:"application/json"}}).then(function(x){return x.ok?x.json():null;}).then(uygula).catch(function(){s.classList.add("akti");});}
function basla(){cek();setInterval(function(){if(!document.hidden)cek();},300000);}
if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){if(es.some(function(e){return e.isIntersecting;})){io.disconnect();basla();}},{rootMargin:"0px 0px -10% 0px"});io.observe(s);}else basla();
setTimeout(function(){s.classList.add("akti");},4000);
var eski=window.RC_CANLI_YENILE;window.RC_CANLI_YENILE=function(){if(eski)eski();cek();};})();"""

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

    # 2.2b · RECLA BEYNİ (en üstte; veri /robots/hareket.json, betik /beyin/beyin.js). Durum ve satır yazıları betikten,
    # iki dilde (<html lang>); statik metin burada. Sahte canlılık yok: veri yoksa "akış durdu". (prototip/recla-beyni 1b81a81)
    b.append('<section class="beyin-bolum" id="beyin" aria-label="Recla Beyni">'
      '<p class="beyin-ust"><span class="beyin-durum" data-b="durum" role="status" aria-live="polite"><span class="beyin-nokta" aria-hidden="true"></span>'
      '<span data-b="durum-yazi">' + S("veri okunuyor…", "reading data…") + '</span></span>'
      '<a href="/beyin">' + S("Recla Beyni: ışıklar gerçek kayıttan →", "Recla Brain: lights come from real records →") + '</a></p>'
      '<div class="beyin-sahne"><canvas data-b="tuval" role="img" aria-label="Recla Beyni: robot kümeleri, onay kapısı ve ödül yolu"></canvas>'
      '<div class="beyin-alt"><span class="beyin-simdi" data-b="simdi" aria-live="polite"></span>'
      '<button class="beyin-dugme" data-b="oynat" type="button">▶</button></div></div>'
      # E · ilk ekran: sahnenin hemen altında kısa h1 + TEK birincil çağrı + çağrının ne yaptığı (hareket yok)
      '<div class="ilk-ekran"><h1>' + S(H1_TR, H1_EN) + '</h1><div class="eylem">' + dugme()
      + '<p class="ne-olur">' + S(NE_TR, NE_EN) + '</p></div></div>'
      '<script src="/beyin/beyin.js" defer></script></section>')

    # 2.3 · HERO
    b.append('<section class="hero hero-v6" id="hero">'
      '<p class="ust-satir" data-giris="1">' + S("Recla'nın sorusu: Paran neden girmiyor?", "Recla's question: Why isn't your money coming in?") + '</p>'
      '<p class="giris-cumle" data-giris="2">' + S("Adını yapay zekâ cevaplarına taşımak için eksik olanı ölçer, onayınla sırasıyla kurarım.",
                               "To get your name into AI answers, I measure what's missing and, with your approval, set it up in order.")
      + '</p>'
      '<p class="alt" data-giris="3">' + S("Sitesi olan ve müşterisi beklediği kadar gelmeyen işletmeler için. İlk adım on beş dakikalık ücretsiz müşteri kaçağı teşhisi.",
                                        "For businesses with a website whose customers aren't coming in as expected. The first step is a free fifteen-minute buyer-leak diagnosis.")
      + '</p>'
      '<div class="eylem" data-giris="4">'   # E: çağrı ilk ekranda (aynı ekranda ikinci çağrı yok)
      + '<details class="pencere"><summary>' + S("Ölçümü gör →", "See the measurement →") + '</summary><div class="ic"><p>'
      + S("Bir danışmanlık firmasının alanında, firma adının geçmediği %d soru bir yapay zekâ modeline soruldu: firma %d kez anıldı. Cevaplar hazırlanırken dönen %d kaynak sayfanın %d tanesi firmanın sayfasıydı. Adıyla arandığında sitesi %d. sırada; yani adıyla bulunuyor, alanındaki sorularda anılmıyor. Sonrası henüz ölçülmedi."
          % (v["soru"], v["anilma"], v["kaynak"], v["musteri"], v["sira"]),
          "In a consulting firm's field, an AI model was asked %d questions that didn't include the firm's name: it named the firm %d times. Of the %d source pages returned while the answers were prepared, %d were the firm's. Searched by name, its site ranks %d; so it can be found by name, yet it isn't named in its field's questions. The \"after\" isn't measured yet."
          % (v["soru"], v["anilma"], v["kaynak"], v["musteri"], v["sira"]))
      + '</p></div></details></div>'
      + taban_tablo() + '</section>')

    b.append(calisan_bolumu(env))   # R4 · çalışan düzen (anahtarsız, basım + canlı)
    # 2.4 · KANIT (2.4a kayıt · 2.4b içeriden görünen · 2.4c sayaç şeridi)
    b.append('<section class="bolum" id="kanit">'
      '<p class="ust-satir">' + S("Sırada ne olacak, merak ediyor musun?", "Want to know what happens next?") + '</p>'
      '<h2 class="bas">' + S("Robotların kaydını oku", "Read the robots' log") + '</h2>'
      '<p class="tarih-satiri">' + S("Sayıların ölçüm günü: %s" % OLCUM["tarih_tr_uzun"], "Numbers measured on: %s" % OLCUM["tarih_en_uzun"]) + '</p>'
      '<ul class="kayit">'
      '<li>' + S("Recla'yı Recla'nın robotları inşa ediyor ve çalıştırıyor: site robotunun %d koşusu açık kayıtta." % site_kosu,
                 "Recla is built and run by Recla's own robots: the site robot's %d runs are in the open log." % site_kosu) + ' ' + k("XJUqWH34") + kayit_bag(m, "site") + '</li>'
      '<li>' + S("İş ortağı sonucum henüz yok.", "My client result: none yet.") + ' ' + k("UlyZHxIs") + '</li>'
      '<li>' + S("Onayın olmadan dışarı hiçbir mesaj gitmez.", "No message goes out without your yes.") + ' ' + k("ormd8kWA") + kayit_bag(m, "satis") + '</li>'
      '<li>' + S(*denetci_sayi.metin(denetci_sayi.kaynak())["giris"])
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
      '<p class="bag-satiri">' + S("The Run Keyboard:", "The Run Keyboard:") + ' '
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
    b.append('<section class="bolum" id="problem"><h2 class="bas">' + S("Müşterilerin seni nerede arıyor?", "Where are your customers looking for you?") + '</h2>'
      '<p class="gorunen" style="margin-top:12px">' + S("Bir müşteri yapay zekâya hangi işletmeyi seçeceğini sorarsa, cevapta senin adın var mı?",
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
      '<h2 class="bas">' + S("Para getiren işini güçlendir.", "Upgrade the work that brings your money in.") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Para getiren iş = trafik + o trafiğin müşteriye dönmesi. İşe kaçağı ölçerek başlarım.",
                                                  "Money in = traffic + a way for that traffic to convert. I start by measuring where it leaks.") + ' ' + k("e5bkcnDJ") + '</p>'
      '<p class="duz" style="margin-top:12px"><b>' + S("GEO işini seçersen aboneliğinde kuracağım şey bu:", "If you pick the GEO work, this is what I'd set up in your subscription:") + '</b></p>'
      '<ol class="madde">' + "".join('<li>' + S(a, b_) + '</li>' for a, b_ in fayda) + '</ol>'
      '<p class="gorunen" style="margin-top:14px">' + S("Nerede kaçtığını göstereyim.", "I'll show you where it leaks.") + ' ' + k("XJUqWH34", "IcFneFCE") + '</p>'
      '<div class="eylem" style="margin-top:16px">' + dugme() + '</div></section>')

    # 2.8 · MİSYON · nasıl çalışır (K51: "üç adım", robot sayısı yok)
    b.append('<section class="bolum" id="misyon"><h2 class="bas">' + S("Recla'nın misyonu", "Recla's mission") + '</h2>'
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
    b.append('<section class="bolum" id="teklif"><h2 class="bas">' + S("Nasıl başlanır", "How it starts") + '</h2>'
      '<div class="kartlar">'
      '<div class="kart"><div class="no">' + S("adım 1 · ücretsiz", "step 1 · free") + '</div><h3>' + S("Müşteri Kaçağı Teşhisi", "Buyer-Leak Diagnosis") + '</h3><p>'
      + S("Müşteri kaçağı teşhisi: on beş dakikalık görüşme. Teşhiste, adının yapay zekâ cevaplarında geçip geçmediğini ölçmenin kapsamı da yazılır. Ücretsiz; bir firma için bir kez; yükümlülük yok.",
          "Buyer-leak diagnosis: a fifteen-minute call. In the diagnosis, the scope for measuring whether your name comes up in AI answers is written too. Free; once for one firm; no obligation.")
      + ' ' + k("Bodmxk4H") + '</p></div>'
      '<p class="duz">' + S("Teşhisten sonra iki yol var: Başlangıç ya da Aylık Abonelik. Hangisinin sana uyduğu teşhis görüşmesinde birlikte seçilir.",
                            "After the diagnosis there are two paths: the Starter or the Monthly Subscription. Which one fits you is picked together in the diagnosis.") + ' ' + k("ahzoaYx8", "VD3XtFoP") + '</p>'
      '<div class="kart yol"><div class="no">' + S("başlangıç", "starter") + '</div><h3>' + S("Otuz Günlük İlk Proje", "Thirty-Day First Project") + '</h3>'
      '<p>' + S("Başlangıç: Otuz Günlük İlk Proje. Parayı getiren tek proje kurulur: arayan alıcıyı karşılayan sayfa ve onu getiren reklam, ya da bekleyen alıcıyı randevuya çeviren sayfa, ya da harita aramasında görünürlük. Hangisinin kurulacağı teşhiste önerilir. Dahil: tek projenin kurulumu, ölçümün kurulması, haftalık üç satırlık rapor, yayından sonra yedi gün düzeltme.",
                "Starter: Thirty-Day First Project. The one project that brings in money is built: a page that receives the customer who's searching plus the ad that brings them, or a page that turns a waiting customer into a booking, or visibility in map search. Which one gets built is recommended in the diagnosis. Included: the setup of the one project, the measurement setup, a weekly three-line report, seven days of fixes after launch.")
      + ' ' + k("y4NFj4Nv", "IcFneFCE") + '</p></div>'   # "ilk vaka ücretsiz" çıktı: kullanıcı 29 Eyl "ucretsiz yok artik" (hafıza ucretsiz-ilk-is-yok)
      '<div class="kart yol onerilen"><span class="rozet-one">' + S("Sürekli ürün", "Ongoing product") + '</span><div class="no">' + S("profesyonel", "professional") + '</div><h3>' + S("Aylık Abonelik", "Monthly Subscription") + '</h3>'
      '<p>' + S("Profesyonel: Aylık Abonelik. Sonuç: seçilen işler kurulur ve kurulunca çalışmayı sürdürür; GEO seçildiyse önce ve sonra yan yana durur. Abonelikte teşhis, kurulum ve alıcı bulma ay ay sürer. Kurulunca robotlar ve sistemler ayın otuz günü, günün yirmi dört saati çalışır, müfredattaki talimatları uygular ve gelişir.",
                "Professional: Monthly Subscription. Outcome: the chosen work gets built and, once built, keeps running; if GEO is picked, before and after sit side by side. In the subscription, diagnosis, setup and customer finding continue month by month. Once built, the robots and systems run all thirty days of the month, around the clock, and keep applying the curriculum's instructions and improving.")
      + ' ' + k("y7Od6Ha0") + '</p>'
      '<p>' + S("GEO robotunun ölçümü bu işlerden biridir, teşhiste seçilebilir: GEO robotu ölçer ve listeler; düzeltme onayınla elle kurulur; aynı sorular yeniden sorulur. Haftalık üç satırlık rapor ve ayda bir tek sayfalık özet gelir. Ay-be-ay, yıllık kilit yok. Sıfırdan yeni bir proje tipi ayrı bir Başlangıç'tır.",
                "The GEO robot's measurement is one of these jobs and can be picked in the diagnosis: the GEO robot measures and lists; fixes are set up by hand with your approval; the same questions are asked again. A weekly three-line report and a one-page monthly summary arrive. Month to month, no annual lock-in. A brand-new project type is a separate Starter.")
      + ' ' + kad("01M2DHQV") + '</p></div></div>'
      '<p class="duz" style="margin-top:14px">' + S("Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
                                                  "The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit. The Starter's price is given in the call, after the scope is written.") + ' ' + k("01M1A5A5") + '</p>'
      '<p class="duz">' + S("Recla bugün çevrim içi ödeme almıyor; ödeme e-fatura ve banka havalesiyle yapılır; kart bilgisi alınmaz ve saklanmaz.",
                            "Recla doesn't take online payments today; payment is made by e-invoice and bank transfer; card details are neither collected nor stored.") + ' ' + k("vnigEOnG") + '</p>'
      '<p class="duz">' + S("İptal: e-postayla yazılı bildirim yeterlidir; abonelik dönem sonuna kadar aktif kalır.",
                            "Cancellation: a written notice by email is enough; the subscription stays active until the end of the period.") + '</p>'
      '<p class="duz">' + S("Başlangıç'ın ve aboneliğin kapsamı teşhis görüşmesinde birlikte yazılır.", "The scope of the Starter and of the subscription is written together, in the diagnosis.") + '</p>'
      '<div class="eylem" style="margin-top:16px">' + dugme() + '</div></section>')

    # 2.10a · İTİRAZ
    b.append('<section class="bolum" id="itiraz"><h2 class="bas">' + S("Söylenmemiş şey yok", "Nothing left unsaid") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Henüz hiçbir müşteriye sonuç üretilmedi. Kurulu %d sistemin kanıtı, Recla'nın kendi işinde çalışmış olmaları: kanıt müşteride değil, Recla'da ölçüldü." % OLCUM["skill"],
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
    b.append('<section class="bolum sss" id="sss"><h2 class="bas">' + S("Sık sorulanlar", "Frequently asked") + '</h2>'
      + sss("Ne kadar tutar?", "How much does it cost?",
            SSS_TR[2], SSS_EN[2], ("01M1A5A5",))   # fiyat cümlesi: kur_anasayfa_e.SSS_TR notu (Strategic Marketing fiyat kuralı)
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
    b.append('<section class="bolum" id="hakkimizda"><h2 class="bas">' + S("Baştan sona Recla", "Recla in full") + '</h2>'
      '<p class="duz" style="margin-top:12px">' + S("Recla, %s'nin ürünü. Şirket %s'ta. Kurucu: %s." % (KASE["yasal"], KASE["yer"], KASE["kurucu"]),
                                                  "Recla is a product of %s. The company is based at %s. Founder: %s." % (KASE["yasal"], KASE["yer"], KASE["kurucu"])) + '</p>'
      '<p class="kayit-bag"><a href="/hakkimizda">' + S("Hakkımızda →", "About →") + '</a></p></section>')

    # 2.12 · SON (form burada; bütün düğmeler buraya iner)
    b.append('<section class="bolum son-v6" id="son"><h2 class="bas">' + S("Adın cevapta var mı? Öğrenmenin yolu on beş dakika.", "Is your name in the answer? Finding out takes fifteen minutes.") + '</h2>'
      + teshis_formu(m, S, CTA_TR, CTA_EN, takvim)
      + '<p class="aciklama" style="margin-top:12px">' + S("Ad, telefon, işletme adı. Teşhis ücretsiz. Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.", "Name, phone, business name. The diagnosis is free. The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit. The Starter's price is given in the call, after the scope is written.") + '</p></section>')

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
          ("/vaka/danismanlik-gorunurluk", "Vaka", "Case"), ("/hakkimizda", "Hakkımızda", "About"), ("/iletisim", "İletişim", "Contact")))
      # R4: ortak site haritasında olup burada olmayan yollar (SITE_HARITA), statik iki dilli: mevcut anahtar numarası kaymaz
      # S15-1 (1 Eki) · S15 05:49 "en alt kismi protipteki gibi" ↔ R4 07:17 gezinme (kural 6-7): ek bağlantılar span.r4-ek içinde; varsayılan
      #   R1 birebir (gizli, html:not([data-alt=ek])), ikinci hâl ?alt=ek / şerit Aa › Alt kısım (kur_alt_r1.py · pb2_site.src.*)
      + '<span class="r4-ek">' + "".join(' · <a href="%s">%s</a>' % (y, _iki(tr, en)) for y, tr, en, g in SITE_HARITA
                if y not in ("/", "/robots", "/hakkimizda", "/iletisim", "/yatirimci", "/kosullar", "/gizlilik", "/kvkk", "/robots/hareket")) + '</span></div>'
      '<div class="grup"><b>' + S("Yasal", "Legal") + '</b>'
      + ' · '.join('<a href="%s">%s</a>' % (h, S(tr, en)) for h, tr, en in (
          ("/kosullar", "Koşullar ve iade", "Terms and refunds"), ("/gizlilik", "Gizlilik", "Privacy"), ("/kvkk", "KVKK", "KVKK"))) + '</div>'
      '<div class="grup"><b>' + S("Sosyal", "Social") + '</b><a href="%s" rel="me noopener">Instagram @recla.app</a> · <a href="%s" rel="me noopener">X @ReclaStrategic</a> · <a href="%s" rel="noopener">LinkedIn: PCS Yazılım</a></div>' % (SOSYAL[0], SOSYAL_X, SOSYAL[1])
      + '<div class="grup"><a class="silik" href="/yatirimci">' + S("Recla'ya yatırım", "Invest Recla") + '</a></div>'
      '<p class="imza">Recla · hello@recla.app<br>' + pcs_bag(S) + '<br>' + kunye() + '</p>'
      '</footer></main>')

    # 2.14 · READER ASİSTANI (sağ alt turuncu üçgen). Yazışma kurulu değil: pencere bunu söyler, tek eylemi verir.
    b.append('<button type="button" class="sohbet-dugmesi" id="sohbet-dugmesi" data-sohbet aria-expanded="false" aria-controls="sohbet-penceresi" data-i18n-aria="%s" aria-label="Recla\'nın asistanıyla konuş">'
             % m.ph("Recla'nın asistanıyla konuş", "Talk to Recla's assistant") + ROBOT_SIMGE + '</button>'
      '<div class="sohbet-pencere" id="sohbet-penceresi" role="dialog" data-i18n-aria="%s" aria-label="Recla\'nın asistanı" hidden>' % m.ph("Recla'nın asistanı", "Recla's assistant")
      + '<button type="button" class="kapat" data-kapat>' + S("Kapat", "Close") + '</button>'
      '<p>' + S("Recla'nın asistanı henüz kurulmadı. Kurulunca Recla hakkındaki sorularını onaylı sayfa metninden ve ölçülmüş olgulardan cevaplayacak; bilmediğini uydurmayacak.",
                "Recla's assistant isn't built yet. Once it is, it will answer your questions about Recla from the approved page text and measured facts, and it won't make up what it doesn't know.") + '</p>'
      '<p>' + S("Şimdilik sorunu teşhis görüşmesinde sorabilirsin.", "For now, you can ask your question in the diagnosis call.") + '</p>'
      '<a class="pill" href="%s">' % HEDEF + S("Müşteri kaçağı teşhisi formunu aç", "Open the buyer-leak diagnosis form") + '</a></div>')
    # R2: sohbet düğmesinin ölçüleri ve çıkış anı tek yerde (SOHBET); menüdeki giriş bağlantısı yeni anahtarlarla en sonda.

    # R3 · yapışkan alt çubuk (eski tip, cedacdb kur_k.py:247): YENİ METİN YOK, hero düğmesinin anahtarı yeniden kullanılır.
    # Görünür: hero düğmesi ekrandan çıkınca; gizli: form (#son) ya da alt bilgi görünürken. Masaüstünde yok (ilk ekranda düğme hep var).
    kc = next(k_ for k_, v_ in m.tr.items() if v_ == CTA_TR)
    b.append('<div class="alt-cubuk" data-alt-cubuk hidden><a class="pill vurgu" href="%s"><span data-i18n="%s">%s</span></a></div>' % (HEDEF, kc, CTA_TR))
    govde = menu_giris(m, "".join(b))
    # v6 2.4a satır 4 ("izler N ayrı talimata gider") basılmadı: soğuk okur (28 Eyl) "benim için ne anlama geldiğini hiç
    # anlamadım" dedi; sayı /robots'ta duruyor. dkgzCY1z "Is it going to be misunderstood?"
    assert "@@" not in govde, "doldurulmamış yer tutucu"
    kur_k.SON_METIN = m
    h = kafa("Recla", "", LANDING_CSS + ILK_CSS + CALISAN_CSS + FORM_CSS)   # R4: MENU_CSS + ALT_CSS kafa()'da, her sayfada
    h = sohbet_doldur(h); js = sohbet_doldur(SOHBET_JS)
    cjs = CALISAN_JS.replace("@@ADLAR@@", json.dumps({k_: v_[:2] for k_, v_ in CALISAN_ROBOT.items()}, ensure_ascii=False))
    return h + govde + "\n" + kuyruk(m, js + "\n" + FORM_JS + "\n" + cjs, canli=False, alt=False)   # R4: MENU_JS kuyruk()'ta; alt bilgi kendi
