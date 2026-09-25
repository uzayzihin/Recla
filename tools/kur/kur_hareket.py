# -*- coding: utf-8 -*-
"""Canlı hareket: /robots'taki "Canlı hareket" bölümü (kur_r.py içe aktarır) + /robots/hareket tam liste sayfası.

  python3 tools/kur/kur_hareket.py          robots/hareket/index.html basar (RECLA_HEDEF, varsayılan depo kökü)
  python3 tools/kur/kur_hareket.py --sina   kırmızı (anlık dosyaya iz enjekte → basım DURUR) + yeşil

VERİ: iki katman, aynı biçim (0078 robot_hareket_oku() cevabı):
  basılı  tools/kur/hareket-son.json · `python3 tools/kur/hareket.py --anlik tools/kur/hareket-son.json` yazar.
          Sayfa bu dosyadan basılır; JS çalışmasa da, canlı akış hiç bağlanmasa da sayfa son ölçülen hâli gösterir.
  canlı   /robots/hareket.json (özet, 30 satır) · /robots/hareket-tam.json (500 satır): Vercel rewrite → Supabase
          PostgREST GET (anon, STABLE RPC). AYNI KÖKEN: CSP connect-src 'self' değişmez.
Kip (JS, `window.RC_HAREKET.durum`): cevap geçerliyse son_yazim ≤ 60 dk → "canlı · son güncelleme N dk önce";
  > 60 dk → "akış durdu · son güncelleme N sa önce" (liste o anki hâliyle kalır, gizlenmez); cevap yoksa/bozuksa basılı
  son durum ve basım anı yazılı kalır. Uydurma yok: sayfa yalnız ölçülen hareketi basar.
Sonsuz animasyon yok (nabız noktası durağan); dakika yazısı 60 sn'de bir yeniden hesaplanır, sekme gizliyken istek yok.

ONARIM (24 Eyl 20:5x, PR #60): D1 başlık "Recla 7/24 çalışıyor · son 24 saatte N hareket" (kullanıcı 20:3x) N yalnız GERÇEK
  iş; sınama ve sonradan değiştirilen akış sürümündeki çalışma ayrı sayaçta ve listede soluk satır. D4 satırdaki bağlantı
  "kayıt" değil "günlük · son satırı <saat>": günlük sayfaları basıldıkları anda donar, bağlantı bunu söyler (saat,
  günlüğün kendi en yeni <time> öğesinden okunur). D5 cevap geçerli ama hareket listesi boşsa "canlı" denmez.
ÖZ-DENETİM 1. TUR (25 Eyl 01:0x, PR #60): E1 başlığın altına ölçülmüş ayrım satırı (ayrim_html: hareket öbek öbek gelir,
  sistem açıklığı ayrı ölçülür, ölçüm kurulana dek yüzde yok). E2 /robots/hareket meta açıklaması ≤160, güven cümlesi başta
  (DESC_UST · TITLE_UST kapısı; --sina kırmızı örneği).
H1 (25 Eyl, fiş HAREKET-KAYNAKLARI.md:137): /robots/hareket konuşma satırını da gösterir (okuma yolu robot_hareket_konusmali_oku,
  0082): "Reader Claude · şef · konuşmada karar: <özet>". Özet toplayıcının gizlilik süzgecinden geçmiş tek cümledir; Türkçedir,
  İngilizce görünümde de Türkçe kalır (lang="tr"), uydurma çeviri yok. Konuşma kaydı "hareket" sayısına girmez, ayrı sayılır.
  /robots bölümü (robot_hareket_oku) konuşma satırı göstermez; basılı durumda da ayıklanır.

Kaynak izi (ham Masters, grep -F): XJUqWH34 "And you've got process proof, which is your delivery framework," ·
SJ9l98kf "That is not a pitch. That is a paper trail." · a0GjG6td "Log everything - every action auditable" ·
IcFneFCE "What we did → What we learned → Next" · zuZSOozp "AI does not reward intelligence, it rewards presence."
"""
import datetime as dt, html, json, os, pathlib, re, sys

KUR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(KUR))
import hareket as H

ANLIK = pathlib.Path(os.environ.get("RECLA_HAREKET_ANLIK", str(KUR / "hareket-son.json")))
KAYNAK_OZET = "/robots/hareket.json"
KAYNAK_TAM = "/robots/hareket-tam.json"
DURDU_DK = 60
OZET_GORUNUR = 10
DESC_UST, TITLE_UST = 160, 60   # E2: arama sonucu ve bağlantı önizlemesi 160'ta keser (12-MAGICIAN §3 M13)

ROBOT_AD = {
    "organizasyon": ("denetçi", "auditor"), "site": ("Reader Claude · site", "Reader Claude · site"),
    "satis": ("satış robotu", "sales robot"), "kurulum": ("kurulum robotu", "setup robot"),
    "musteri-bulma": ("müşteri bulma robotu", "customer-finding robot"), "birlestirme": ("birleştirme robotu", "merge robot"),
    "yayin": ("yayın bekçisi", "release watcher"), "akis": ("otomasyon akışı", "automation flow"),
    "insan": ("insan onayı", "human approval"), "sef": ("Reader Claude · şef", "Reader Claude · chief"),
}
SONUC_AD = {   # anahtar → (TR, EN, sınıf)
    "gecti": ("geçti", "passed", "s-iyi"), "basarili": ("başarılı", "succeeded", "s-iyi"),
    "kaldi": ("kaldı", "failed", "s-kotu"), "sapti": ("saptı", "drifted", "s-kotu"), "hata": ("hata", "error", "s-kotu"),
    "eksik": ("eksik", "incomplete", "s-orta"), "yarim": ("yarım kaldı", "unfinished", "s-orta"),
    "bekliyor": ("bekliyor", "pending", "s-notr"), "kaydedildi": ("kaydedildi", "recorded", "s-notr"),
}
TUR_AD = {"denetim": ("denetim", "audit"), "ozdenetim": ("öz-denetim", "self-audit"), "kosu": ("robot görevi", "robot task"),
          "birlesme": ("birleşme", "merge"), "yayin": ("yayın kontrolü", "release check"),
          "akis_calismasi": ("akış çalışması", "flow run"), "kayit": ("iş kaydı", "work record"),
          "sinama": ("sınama ya da eski sürüm çalışması", "test or old-version run"),
          "konusma": ("konuşma kaydı", "conversation record")}
GECMEYEN = ("kaldi", "sapti", "hata", "eksik", "yarim")
assert set(ROBOT_AD) == set(H.ROBOT) and set(SONUC_AD) == set(H.SONUC) and set(TUR_AD) == set(H.TUR)
AY = ("", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık")
AY_EN = ("", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")


class HareketSayfaDurdu(SystemExit):
    """Anlık dosya yok, bozuk ya da beyaz liste dışı iz taşıyor. Sayfa BASILMAZ."""


def anlik_oku(yol=None):
    yol = pathlib.Path(yol or ANLIK)
    if not yol.is_file():
        raise HareketSayfaDurdu("anlık dosya yok: %s (önce: python3 tools/kur/hareket.py --anlik %s). BASILMADI" % (yol.name, yol.name))
    metin = yol.read_text(encoding="utf-8")
    v = json.loads(metin)
    if v.get("surum") != 1 or not isinstance(v.get("son"), list) or not isinstance(v.get("sayac"), dict):
        raise HareketSayfaDurdu("anlık dosyanın biçimi tanınmadı. BASILMADI")
    # İki biçim: 0078 dönemi (ozet alanı yok) ve 0082 (ozet alanı her satırda; yalnız konuşma satırında dolu). Karışık dosya DURUR.
    alan1 = set(H.ALANLAR_V1) - {"id"} | {"tr", "en"}
    alan2 = alan1 | {"ozet"}
    bicim = {frozenset(r) for r in v["son"]}
    if bicim and not (bicim == {frozenset(alan1)} or bicim == {frozenset(alan2)}):
        raise HareketSayfaDurdu("anlık satırda beyaz liste dışı alan. BASILMADI")
    for r in v["son"]:
        # sahip anlık dosyaya yazılmaz (genel liste); yapı kapısı için Recla verilir: konuşma satırının sahibi zaten Recla.
        sahte = dict({k: r[k] for k in H.ALANLAR_V1 if k != "id"}, id="0" * 40, sahip="recla", ozet=r.get("ozet"))
        try:
            H.yapi_kapisi([sahte])
        except H.HareketDurdu as e:
            raise HareketSayfaDurdu("anlık satır yapı kapısında durdu (%s). BASILMADI" % e)
        if (r["tr"], r["en"]) != H.ETIKET[r["etiket"]]:
            raise HareketSayfaDurdu("anlık satırın metni sözlükle aynı değil (serbest metin?). BASILMADI")
    try:
        H.metin_kapisi(metin, set())
    except H.HareketDurdu as e:
        raise HareketSayfaDurdu("anlık dosya metin kapısında durdu (%s). BASILMADI" % e)
    return v


def _an(iso):
    return dt.datetime.fromisoformat(iso).astimezone(H.TR_SAAT)

def _gun(iso):
    a = _an(iso)
    return ("%d %s %d" % (a.day, AY[a.month], a.year), "%d %s %d" % (a.day, AY_EN[a.month], a.year))

def _gun_kisa(iso):
    a = _an(iso)
    return ("%d %s" % (a.day, AY[a.month][:3]), "%s %d" % (AY_EN[a.month][:3], a.day))

def _basim(v):
    a = _an(v["simdi"])
    return ("%d %s %s" % (a.day, AY[a.month], a.strftime("%H:%M")), "%s %d, %s" % (AY_EN[a.month], a.day, a.strftime("%H:%M")))


def gunluk_son(depo=None):
    """D4: her günlük sayfasının EN YENİ satırı (sayfanın kendi <time datetime> öğelerinden). Günlükler basıldıkları anda
    donar; satırdaki bağlantı "kayıt" değil, günlüğün nereye kadar yazıldığını söyleyen ad taşır. Saat yoksa None."""
    depo = pathlib.Path(depo or KUR.parent.parent)
    son = {}
    for yol in H.KANIT:
        m = re.match(r"^/robots/([a-z-]+)/log$", yol)
        if not m:
            continue
        f = depo / "robots" / m.group(1) / "log" / "index.html"
        zamanlar = re.findall(r'<time datetime="(\d{4}-\d\d-\d\dT\d\d:\d\d)', f.read_text(encoding="utf-8")) if f.is_file() else []
        son[yol] = max(zamanlar) if zamanlar else None
    return son


GUNLUK_SON = gunluk_son()


def kanit_adi(yol):
    """Bağlantının adı (TR, EN). Günlük: "günlük · son satırı 24 Eyl 07:04" (saatsiz günlükte "tarihsiz")."""
    if yol in GUNLUK_SON:
        z = GUNLUK_SON[yol]
        if not z:
            return ("günlük · tarihsiz", "log · undated")
        a = dt.datetime.fromisoformat(z)
        return ("günlük · son satırı %d %s %s" % (a.day, AY[a.month][:3], a.strftime("%H:%M")),
                "log · last entry %s %d, %s" % (AY_EN[a.month][:3], a.day, a.strftime("%H:%M")))
    return ("sayfa", "page")


def _s(m, tr, en):
    """Aynı (TR, EN) için aynı i18n anahtarı: yüzlerce satırın sözlüğü şişmesin (TOGGLE aynı anahtarı her öğeye yazar)."""
    onbellek = m.__dict__.setdefault("_hk", {})
    if (tr, en) not in onbellek:
        onbellek[(tr, en)] = m.s(tr, en)
    return onbellek[(tr, en)]


def is_metni(r):
    tr, en = H.ETIKET[r["etiket"]]
    if r["pr"]:
        tr += " · değişiklik %d" % r["pr"]
        en += " · change %d" % r["pr"]
    return tr, en


def ozet_html(r):
    """H1: konuşma satırının özeti. Türkçe tek cümle; İngilizce görünümde de aynen kalır (lang="tr"), sözlüğe girmez."""
    o = r.get("ozet")
    return (': <span lang="tr">%s</span>' % html.escape(o, quote=False)) if o else ""


def satir_html(m, r, gun=True):
    rtr, ren = ROBOT_AD[r["robot"]]
    str_, sen, sinif = SONUC_AD[r["sonuc"]]
    itr, ien = is_metni(r)
    zaman = _an(r["zaman"]).strftime("%H:%M")
    g = ('<span class="hk-gun">' + _s(m, *_gun_kisa(r["zaman"])) + "</span>") if gun else ""
    kanit = (' <a class="hk-kanit" href="%s">%s</a>' % (r["kanit_yolu"], _s(m, *kanit_adi(r["kanit_yolu"])))) if r["kanit_yolu"] else ""
    li = "hk-s hk-sinama" if r["tur"] == H.SINAMA_TUR else "hk-s"
    return ('<li class="%s"><time datetime="%s">%s%s</time><span class="hk-is"><span class="hk-r">%s</span> %s%s%s</span>'
            '<span class="hk-sonuc %s">%s</span></li>' % (li, r["zaman"], g, zaman, _s(m, rtr, ren), _s(m, itr, ien), ozet_html(r),
                                                         kanit, sinif, _s(m, str_, sen)))


def durum_html(m, v, k):
    btr, ben = _basim(v)
    return ('<p class="hk-durum" data-hk-durum><span class="hk-nokta" data-hk-nokta aria-hidden="true"></span>'
            '<span data-hk-durum-metin>' + m.s(
                "Basılı son durum: %s. Canlı akış bağlandığında bu satır son güncellemenin kaç dakika önce olduğunu yazar." % btr,
                "Printed snapshot: %s. Once the live feed is connected, this line shows how many minutes ago it last updated." % ben)
            + "</span> " + k("zuZSOozp") + "</p>")


def sayaclar(v):
    """D1: s24 · g7 · gecmeyen7 · birlesme7 yalnız GERÇEK iş (0078 okuyucu ve hareket.ozet böyle sayar); sınama ayrı."""
    sy = v["sayac"]
    return {"s24": sy["s24"], "g7": sy["g7"], "gecmeyen7": sum(sy["sonuc"].get(x, 0) for x in GECMEYEN),
            "birlesme7": sy["tur"].get("birlesme", 0), "sinama24": sy.get("sinama24", 0), "sinama7": sy.get("sinama7", 0)}


SAYAC_AD = (("s24", "son 24 saatte hareket", "actions in the last 24 hours"),
            ("g7", "son 7 günde hareket", "actions in the last 7 days"),
            ("gecmeyen7", "7 günde geçmeyen ya da hata veren", "did not pass or failed in 7 days"),
            ("birlesme7", "7 günde birleşen değişiklik", "changes merged in 7 days"),
            ("sinama7", "7 günde sınama ya da eski sürüm çalışması (sayılara girmez)", "test or old-version runs in 7 days (not in the counts)"))


def baslik_html(m, v, k):
    """Kullanıcı kararı (24 Eyl 20:3x, 01-DURUM): "Recla 7/24 çalışıyor". Sayı yalnız GERÇEK iş (D1); sınama yanında ayrı."""
    s = sayaclar(v)
    return ('<p class="hk-baslik">' + m.s("Recla 7/24 çalışıyor", "Recla runs 24/7") + ' · '
            + m.s("son 24 saatte", "in the last 24 hours:") + ' <b data-hk-sayac="s24">%d</b> ' % s["s24"]
            + m.s("hareket", "actions") + "</p>"
            + '<p class="hk-alt">' + m.s("Sınama ve sonradan değiştirilen akış sürümlerindeki çalışmalar bu sayıya girmez, ayrı sayılır: son 24 saatte",
                                         "Test runs and runs on flow versions replaced later are not in this number; they are counted separately: last 24 hours")
            + ' <b data-hk-sayac="sinama24">%d</b>' % s["sinama24"] + m.s(", 7 günde", ", last 7 days")
            + ' <b data-hk-sayac="sinama7">%d</b>.' % s["sinama7"] + " " + k("XJUqWH34") + "</p>"
            + ayrim_html(m))


def konusma_html(m, v):
    """H1: konuşma kaydının ayrı sayacı (/robots/hareket). Anlık dosya konuşma kaynağından önce yazıldıysa 0 değil "bu basımda yok"
    yazılır (XJUqWH34:15); canlı cevap konuşma sayacını taşıyınca betik satırı sayıyla yeniden yazar."""
    sy = v["sayac"]
    if isinstance(sy.get("konusma24"), int) and isinstance(sy.get("konusma7"), int):
        tr = "Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte %d, 7 günde %d." % (sy["konusma24"], sy["konusma7"])
        en = "Conversation records are not in these numbers; they are counted separately: last 24 hours %d, last 7 days %d." % (
            sy["konusma24"], sy["konusma7"])
    else:
        tr = "Konuşma kaydı bu basımda yok: basılı son durum konuşma kaynağından önce yazıldı; canlı akış bağlanınca burada ayrı sayılır."
        en = ("Conversation records are not in this snapshot: it was written before the conversation source was added; once the "
              "live feed is connected, they are counted here separately.")
    return '<p class="hk-alt" data-hk-konusma><span data-hk-konusma-metin>' + m.s(tr, en) + "</span></p>"


def ayrim_html(m):
    """E1 (öz-denetim 1. tur, 24 Eyl 22:0x): "7/24" şirketin sözü; robot hareketi saat saat ölçülünce öbek çıkıyor
    (7 günlük pencerede 71/161 saat, 18-22 Eyl'de dört ~20-23,5 saatlik sessizlik). Sistemlerin (site · otomasyon
    sunucusu · veritabanı) açıklığı bu listeden AYRI ölçülür; ölçüm kurulana dek sayfa yüzde basmaz (uydurma yok).
    Ders XJUqWH34:15 "I don't recommend any of you pretend that something is implemented when it isn't." """
    return ('<p class="hk-alt">' + m.s(
        "7/24 şirketi anlatır, bu listeyi değil: robot hareketleri gün içinde öbekler hâlinde gelir, her saatte iş yoktur. "
        "Sitenin, otomasyon sunucusunun ve veritabanının açık kalma süresi bu listeden ayrı ölçülür; o ölçüm kurulana dek burada açıklık yüzdesi yazmaz.",
        "24/7 describes the company, not this list: robot actions come in clusters over the day, and not every hour has work. "
        "The uptime of the site, the automation server and the database is measured apart from this list; until that measurement is in place, no uptime percentage is printed here.")
        + "</p>")

def sayac_html(m, v, k, robots=True):
    s = sayaclar(v)
    if robots:   # /robots'ta üstte basım anının koşu/hüküm sayıları var: ikisi karışmasın
        not_ = ("Sayılar hareket sayısıdır; yukarıdaki koşu ve hüküm sayılarından ayrı tutulur, çünkü o sayılar sayfanın basıldığı anın dosyalarından sayıldı.",
                "These are counts of actions; they are kept apart from the run and verdict counts above, which were counted from the files at the moment the page was printed.")
    else:
        not_ = ("Sayılar hareket sayısıdır: bir denetçi hükmü, bir robot görevi, bir birleşme, bir yayın kontrolü ya da bir akış çalışması birer harekettir.",
                "These are counts of actions: an audit verdict, a robot task, a merge, a release check or a flow run each count as one action.")
    not_ = (not_[0] + " Sınama ve eski sürüm çalışması dışında.", not_[1] + " Test and old-version runs are left out.")
    return ('<div class="hk-sayac">' + "".join(
        '<div><b data-hk-sayac="%s">%d</b><span>%s</span></div>' % (a, s[a], m.s(tr, en)) for a, tr, en in SAYAC_AD)
        + "</div>" + '<p class="hk-alt">' + m.s(*not_) + " " + k("XJUqWH34") + "</p>")


def bolum(m, v, k):
    """/robots bölümü. m: sayfanın Metin'i · v: anlik_oku() · k: sayfanın çip işlevi. Konuşma satırı bu bölümde yok (canlı okuyucu
    robot_hareket_oku da vermez): basılı ve canlı hâl aynı listeyi söyler."""
    son = [r for r in v["son"] if r.get("kaynak") != "konusma"][:30]
    ust, alt = son[:OZET_GORUNUR], son[OZET_GORUNUR:]
    devam = ('<details class="tik hk-devam"><summary>' + m.s("Son 30 hareketin kalanı", "The rest of the last 30 actions")
             + '<span class="rozet" data-hk-devam-sayi>%d</span></summary><div class="ic"><ol class="hk-liste" data-hk-devam>' % len(alt)
             + "".join(satir_html(m, r) for r in alt) + "</ol></div></details>")
    return ('<section class="bolum hk" id="hareket" data-hk data-hk-kip="ozet" data-hk-kaynak="%s">' % KAYNAK_OZET
            + '<h2 class="gozetim">' + m.s("Canlı hareket", "Live activity") + "</h2>" + baslik_html(m, v, k)
            + '<p class="duz">' + m.s(
                "Robotların ve otomasyon akışlarının yaptığı iş, en yenisi üstte. Liste seçilmez: denetçi hükmü, robot görevi, birleşme, yayın kontrolü ve akış çalışması kaydedildikçe buraya düşer; geçmeyen ve hata veren de.",
                "The work done by the robots and the automation flows, newest first. Nothing is picked: audit verdicts, robot tasks, merges, release checks and flow runs land here as they are recorded, including the ones that did not pass or failed.")
            + " " + k("a0GjG6td", "SJ9l98kf") + "</p>"
            + durum_html(m, v, k) + sayac_html(m, v, k)
            + '<ol class="hk-liste" data-hk-liste>' + "".join(satir_html(m, r) for r in ust) + "</ol>" + devam
            + '<p class="aciklama">' + m.s(
                "Her satır sabit bir sözlükten basılır: saat, robot, işin türü, sonuç, varsa değişiklik numarası. Dal adı, dosya yolu, görev metni, müşteri adı ve kullanılan aracın adı basılmaz. Soluk satır sınama ya da sonradan değiştirilen akış sürümündeki çalışmadır, sayılara girmez. Günlükler basıldıkları anda donar: bağlantıdaki saat günlüğün son satırıdır, ondan yeni iş o günlükte henüz yoktur, bu listede vardır.",
                "Every row is printed from a fixed vocabulary: time, robot, kind of work, result and, if any, the change number. Branch names, file paths, task text, client names and the name of the tool used are not printed. A faded row is a test run or a run on a flow version replaced later and is not in the counts. The logs freeze when they are printed: the time on the link is the log's last entry, and newer work is not in that log yet, only in this list.")
            + " " + k("GsM5Mjkk") + ' <a class="hk-tam" href="/robots/hareket">' + m.s("Tam liste, günlere göre", "Full list, by day")
            + "</a></p></section>")


# ——— stil + davranış ————————————————————————————————————————————————————————————————————————————————
CSS = """
.hk-durum{font-size:14px;line-height:1.5;color:var(--soluk);margin-top:12px}
.hk-nokta{width:9px;height:9px;border-radius:50%;background:var(--soluk);display:inline-block;margin-right:7px;vertical-align:0}
.hk-durum.hk-canli .hk-nokta{background:var(--iyi)}
.hk-durum.hk-canli{color:var(--murekkep)}
.hk-durum.hk-durdu .hk-nokta{background:var(--vurgu)}
.hk-durum.hk-durdu{color:var(--vurgu-metin)}
.hk-sayac{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px 16px;margin-top:14px}
.hk-sayac b{display:block;font-family:var(--serif);font-size:26px;line-height:1.1;font-variant-numeric:tabular-nums}
.hk-sayac span{display:block;font-size:13.5px;line-height:1.35;color:var(--soluk);margin-top:2px}
.hk-alt{font-size:13px;color:var(--soluk);margin-top:8px;line-height:1.5}
.hk-liste{list-style:none;margin:14px 0 0;padding:4px 16px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);font-size:14.5px;line-height:1.45}
.hk-devam .hk-liste{margin:0;padding:0;background:transparent;box-shadow:none}
.hk-s{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 12px;align-items:baseline;padding:10px 0;border-top:1px solid var(--cizgi)}
.hk-s:first-child{border-top:0}
.hk-s time{font-family:var(--mono);font-size:12.5px;color:var(--soluk);font-variant-numeric:tabular-nums;white-space:nowrap;display:grid}
.hk-gun{font-size:11px}
.hk-is{min-width:0;overflow-wrap:anywhere}
.hk-r{font-weight:600}
.hk-kanit{color:var(--soluk);font-size:13px;text-underline-offset:2px;white-space:nowrap}
.hk-sonuc{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-radius:6px;padding:2px 6px;white-space:nowrap}
.hk-sonuc.s-iyi{color:var(--iyi);border:1px solid var(--iyi)}
.hk-sonuc.s-kotu{color:var(--vurgu-metin);border:1px solid var(--vurgu-metin)}
.hk-sonuc.s-orta{color:var(--soluk);border:1px dashed var(--soluk)}
.hk-sonuc.s-notr{color:var(--soluk);background:var(--cip)}
.hk-baslik{font-family:var(--serif);font-size:22px;line-height:1.3;margin-top:10px}
.hk-baslik b{font-variant-numeric:tabular-nums}
.hk-alt b{font-variant-numeric:tabular-nums;color:var(--murekkep)}
.hk-sinama{opacity:.62}
.hk-alt + .duz{margin-top:12px}
.hk-tam{font-weight:600;color:var(--murekkep);text-underline-offset:2px;white-space:nowrap}
.hk-gunler{margin-top:22px}
.hk-gunler .hk-liste{margin-top:0}
@media (max-width:420px){.hk-s{grid-template-columns:auto minmax(0,1fr)}.hk-sonuc{grid-column:2;justify-self:start}}
"""

JS = r"""
/* Canlı hareket. Veri aynı kökenden (__KAYNAK__; sunucu tarafında yeniden yazılır, dış köken yok).
   Cevap yoksa ya da biçimi tanınmazsa basılı son durum olduğu gibi kalır. Metin yalnız textContent ile yazılır.
   Ölü CSS ayıklaması betiğin sınıflarını buradan okur: class="hk-s hk-sinama hk-gun hk-is hk-r hk-kanit hk-sonuc s-iyi s-kotu s-orta s-notr hk-canli hk-durdu bolum gozetim hk-liste"
   D1 sınama satırı soluk ve sayılara girmez · D4 bağlantı adı günlüğün son satırı · D5 hareket listesi boşsa "canlı" denmez. */
(function(){
  var K=document.querySelector("[data-hk]"); if(!K) return;
  var TAM=K.getAttribute("data-hk-kip")==="tam", URL=K.getAttribute("data-hk-kaynak");
  var ROBOT=__ROBOT__, SONUC=__SONUC__, KANIT=__KANIT__, GECMEYEN=__GECMEYEN__, DURDU=__DURDU__, GORUNUR=__GORUNUR__;
  var KANIT_AD=__KANIT_AD__, SINAMA=__SINAMA__, KONUSMA=__KONUSMA__;
  var AY={tr:__AY__,en:__AY_EN__};
  var M={tr:{canli:"Canlı · son güncelleme ",durdu:"Akış durdu · son güncelleme ",durdu2:". Liste o anki hâliyle duruyor; toplayıcı yeniden yazınca kendiliğinden güncellenir.",sayfa:"sayfa",degisiklik:" · değişiklik ",hareket:" hareket",takilan:" geçmedi ya da hata verdi",sinama:" sınama ya da eski sürüm",konusma:" konuşma kaydı",konusma1:"Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte ",konusma2:", 7 günde "},
         en:{canli:"Live · last update ",durdu:"Feed stopped · last update ",durdu2:". The list stays as it was; it refreshes on its own when the collector writes again.",sayfa:"page",degisiklik:" · change ",hareket:" actions",takilan:" did not pass or failed",sinama:" test or old-version runs",konusma:" conversation records",konusma1:"Conversation records are not in these numbers; they are counted separately: last 24 hours ",konusma2:", last 7 days "}};
  var VERI=null, T0=0;
  function dil(){ return document.documentElement.lang==="en"?"en":"tr"; }
  function once(dk,l){
    if(dk<1) return l==="en"?"just now":"az önce";
    if(dk<60) return l==="en"?dk+" min ago":dk+" dk önce";
    var s=Math.floor(dk/60); if(s<48) return l==="en"?s+" h ago":s+" sa önce";
    var g=Math.floor(s/24); return l==="en"?g+" days ago":g+" gün önce";
  }
  function gecerli(v){
    if(!v||v.surum!==1||!Array.isArray(v.son)||!v.son.length||!v.sayac||!v.son_yazim||!v.simdi) return false;   /* D5: boş liste = cevap yok */
    if(isNaN(Date.parse(v.son_yazim))||isNaN(Date.parse(v.simdi))) return false;
    for(var i=0;i<v.son.length;i++){ var r=v.son[i];
      if(!r||!ROBOT[r.robot]||!SONUC[r.sonuc]||typeof r.tr!=="string"||typeof r.en!=="string"||isNaN(Date.parse(r.zaman))) return false;
      if(r.kanit_yolu!=null&&KANIT.indexOf(r.kanit_yolu)<0) return false;
      if(r.ozet!=null&&(typeof r.ozet!=="string"||r.kaynak!==KONUSMA)) return false; }
    return true;
  }
  function durum(v,gecen){
    if(!gecerli(v)) return {kip:"basili"};
    var dk=Math.max(0,Math.round((Date.parse(v.simdi)-Date.parse(v.son_yazim)+(gecen||0))/60000));
    return {kip:dk<=DURDU?"canli":"durdu",dk:dk};
  }
  var PARCA=null; try{ PARCA=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}); }catch(e){}
  function an(iso){ var d=new Date(iso), o={};
    if(PARCA){ PARCA.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return {y:+o.year,a:+o.month,g:+o.day,s:o.hour+":"+o.minute}; }
    var t=new Date(d.getTime()+3*3600000); function p2(n){ return (n<10?"0":"")+n; }
    return {y:t.getUTCFullYear(),a:t.getUTCMonth()+1,g:t.getUTCDate(),s:p2(t.getUTCHours())+":"+p2(t.getUTCMinutes())}; }
  function gunKisa(a,l){ return l==="en"?AY.en[a.a].slice(0,3)+" "+a.g:a.g+" "+AY.tr[a.a].slice(0,3); }
  function gunUzun(a,l){ return l==="en"?a.g+" "+AY.en[a.a]+" "+a.y:a.g+" "+AY.tr[a.a]+" "+a.y; }
  function el(ad,sinif,metin){ var e=document.createElement(ad); if(sinif) e.className=sinif; if(metin!=null) e.textContent=metin; return e; }
  function satir(r,l,gunlu){
    var a=an(r.zaman), li=el("li",r.tur===SINAMA?"hk-s hk-sinama":"hk-s"), t=el("time");
    t.setAttribute("datetime",r.zaman);
    if(gunlu) t.appendChild(el("span","hk-gun",gunKisa(a,l)));
    t.appendChild(document.createTextNode(a.s)); li.appendChild(t);
    var is=el("span","hk-is"); is.appendChild(el("span","hk-r",ROBOT[r.robot][l==="en"?1:0]));
    is.appendChild(document.createTextNode(" "+(l==="en"?r.en:r.tr)+(r.pr?M[l].degisiklik+r.pr:"")));
    if(r.ozet){ is.appendChild(document.createTextNode(": ")); var oz=el("span",null,r.ozet); oz.setAttribute("lang","tr"); is.appendChild(oz); }
    if(r.kanit_yolu){ var ka=KANIT_AD[r.kanit_yolu], k=el("a","hk-kanit",ka?ka[l==="en"?1:0]:M[l].sayfa); k.href=r.kanit_yolu; is.appendChild(document.createTextNode(" ")); is.appendChild(k); }
    li.appendChild(is);
    var s=SONUC[r.sonuc]; li.appendChild(el("span","hk-sonuc "+s[2],s[l==="en"?1:0]));
    return li;
  }
  function doldur(kap,satirlar,l,gunlu){ if(!kap) return; while(kap.firstChild) kap.removeChild(kap.firstChild); satirlar.forEach(function(r){ kap.appendChild(satir(r,l,gunlu)); }); }
  function ciz(){
    if(!VERI) return;
    var l=dil(), v=VERI, d=durum(v,Date.now()-T0);
    var kutu=K.querySelector("[data-hk-durum]"), yazi=K.querySelector("[data-hk-durum-metin]");
    if(kutu&&yazi&&d.kip!=="basili"){
      kutu.classList.remove("hk-canli","hk-durdu"); kutu.classList.add(d.kip==="canli"?"hk-canli":"hk-durdu");
      yazi.removeAttribute("data-i18n");
      yazi.textContent=(d.kip==="canli"?M[l].canli:M[l].durdu)+once(d.dk,l)+(d.kip==="durdu"?M[l].durdu2:"");
    }
    var sy=v.sayac, gec=0; GECMEYEN.forEach(function(x){ gec+=(sy.sonuc&&sy.sonuc[x])||0; });
    var deger={s24:sy.s24,g7:sy.g7,gecmeyen7:gec,birlesme7:(sy.tur&&sy.tur.birlesme)||0,sinama24:sy.sinama24,sinama7:sy.sinama7};
    [].forEach.call(K.querySelectorAll("[data-hk-sayac]"),function(b){ var x=deger[b.getAttribute("data-hk-sayac")]; if(typeof x==="number") b.textContent=String(x); });
    var kz=K.querySelector("[data-hk-konusma-metin]");
    if(kz&&typeof sy.konusma24==="number"&&typeof sy.konusma7==="number"){ kz.removeAttribute("data-i18n"); kz.textContent=M[l].konusma1+sy.konusma24+M[l].konusma2+sy.konusma7+"."; }
    if(TAM){
      var gunler=K.querySelector("[data-hk-gunler]"); if(!gunler) return;
      while(gunler.firstChild) gunler.removeChild(gunler.firstChild);
      var grup={}, sira=[];
      v.son.forEach(function(r){ var a=an(r.zaman), key=a.y+"-"+a.a+"-"+a.g; if(!grup[key]){ grup[key]={a:a,s:[]}; sira.push(key); } grup[key].s.push(r); });
      sira.forEach(function(key){ var g=grup[key], tk=0, sn=0, kn=0; g.s.forEach(function(r){ if(r.tur===SINAMA) sn++; else if(r.tur===KONUSMA) kn++; else if(GECMEYEN.indexOf(r.sonuc)>=0) tk++; });
        var sec=el("section","bolum"), h=el("h2","gozetim",gunUzun(g.a,l)+" · "+(g.s.length-sn-kn)+M[l].hareket+(tk?" · "+tk+M[l].takilan:"")+(kn?" · "+kn+M[l].konusma:"")+(sn?" · "+sn+M[l].sinama:""));
        var ol=el("ol","hk-liste"); sec.appendChild(h); sec.appendChild(ol); doldur(ol,g.s,l,false); gunler.appendChild(sec); });
    } else {
      doldur(K.querySelector("[data-hk-liste]"),v.son.slice(0,GORUNUR),l,true);
      doldur(K.querySelector("[data-hk-devam]"),v.son.slice(GORUNUR,30),l,true);
      var n=K.querySelector("[data-hk-devam-sayi]"); if(n) n.textContent=String(Math.max(0,Math.min(30,v.son.length)-GORUNUR));
    }
  }
  function yenile(){
    if(document.hidden||!window.fetch) return;
    fetch(URL,{cache:"no-store",headers:{Accept:"application/json"}}).then(function(r){ return r.ok?r.json():null; })
      .then(function(v){ if(gecerli(v)){ VERI=v; T0=Date.now(); ciz(); } }).catch(function(){});
  }
  window.RC_HAREKET={durum:durum,once:once,gecerli:gecerli};
  if(window.MutationObserver) new MutationObserver(ciz).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  yenile(); setInterval(function(){ if(VERI&&!document.hidden) ciz(); },60000); setInterval(yenile,300000);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) yenile(); });
})();
"""


def js(tam=False):
    return (JS.replace("__KAYNAK__", KAYNAK_TAM if tam else KAYNAK_OZET)
              .replace("__ROBOT__", json.dumps(ROBOT_AD, ensure_ascii=False))
              .replace("__SONUC__", json.dumps(SONUC_AD, ensure_ascii=False))
              .replace("__KANIT__", json.dumps(list(H.KANIT)))
              .replace("__GECMEYEN__", json.dumps(list(GECMEYEN)))
              .replace("__KANIT_AD__", json.dumps({y: kanit_adi(y) for y in H.KANIT}, ensure_ascii=False))
              .replace("__SINAMA__", json.dumps(H.SINAMA_TUR)).replace("__KONUSMA__", json.dumps(H.KONUSMA_TUR))
              .replace("__DURDU__", str(DURDU_DK)).replace("__GORUNUR__", str(OZET_GORUNUR))
              .replace("__AY__", json.dumps(list(AY), ensure_ascii=False)).replace("__AY_EN__", json.dumps(list(AY_EN))))


# ——— /robots/hareket ———————————————————————————————————————————————————————————————————————————————
# E2 (öz-denetim 1. tur, 24 Eyl 22:0x): ≤160 karakter, güven cümlesi BAŞTA; eski 217 karakterlik açıklama arama sonucunda
# tam "müşteri adı ve dosya yolu basılmaz" cümlesinde kesiliyordu. Kimlik eşiği TBhS34km "description 150–160 karakter".
GUVEN_CUMLESI = "Müşteri adı ve dosya yolu basılmaz."
HAREKET_DESC = (GUVEN_CUMLESI + " Recla robotları ve otomasyon akışlarının her işi günlere göre, "
                "en yenisi üstte: saat, robot, tür, sonuç; geçmeyen de var.")


def meta_kapisi(title, desc):
    """Başlık ve açıklama eşiği; geçmezse sayfa BASILMAZ (yazılan dosya 0)."""
    if len(desc) > DESC_UST:
        raise HareketSayfaDurdu("meta açıklaması %d karakter (üst %d). BASILMADI" % (len(desc), DESC_UST))
    if not desc.startswith(GUVEN_CUMLESI):
        raise HareketSayfaDurdu("meta açıklaması güven cümlesiyle başlamıyor. BASILMADI")
    if len(title) > TITLE_UST:
        raise HareketSayfaDurdu("title %d karakter (üst %d). BASILMADI" % (len(title), TITLE_UST))
    return True


def sayfa(v):
    import kur_ortak as O
    from kur_ortak import Metin, k, ust, dil_ui, JS_ISARET, ld, meta, kafa, kuyruk
    m = Metin()
    S = m.s
    url = "https://recla.app/robots/hareket"
    title = "Robotların hareket defteri · Recla"
    desc = HAREKET_DESC
    meta_kapisi(title, desc)
    esc = lambda x: html.escape(x, quote=True)
    sy = v["sayac"]
    son = v["son"]
    gruplar = []
    for r in son:
        g = _gun(r["zaman"])
        if not gruplar or gruplar[-1][0] != g:
            gruplar.append((g, []))
        gruplar[-1][1].append(r)
    gun_html = ""
    for (gtr, gen), satirlar in gruplar:
        sn = sum(1 for r in satirlar if r["tur"] == H.SINAMA_TUR)
        kn = sum(1 for r in satirlar if r["tur"] == H.KONUSMA_TUR)
        tk = sum(1 for r in satirlar if r["tur"] not in (H.SINAMA_TUR, H.KONUSMA_TUR) and r["sonuc"] in GECMEYEN)
        bas = _s(m, "%s · %d hareket%s%s%s" % (gtr, len(satirlar) - sn - kn, (" · %d geçmedi ya da hata verdi" % tk) if tk else "",
                                               (" · %d konuşma kaydı" % kn) if kn else "",
                                               (" · %d sınama ya da eski sürüm" % sn) if sn else ""),
                 "%s · %d actions%s%s%s" % (gen, len(satirlar) - sn - kn, (" · %d did not pass or failed" % tk) if tk else "",
                                            (" · %d conversation records" % kn) if kn else "",
                                            (" · %d test or old-version runs" % sn) if sn else ""))
        gun_html += ('<section class="bolum"><h2 class="gozetim">' + bas + '</h2><ol class="hk-liste">'
                     + "".join(satir_html(m, r, gun=False) for r in satirlar) + "</ol></section>")
    turler = sorted(sy["tur"].items(), key=lambda x: -x[1])
    sonuclar = sorted(sy["sonuc"].items(), key=lambda x: -x[1])
    dokum = ('<p class="hk-alt">' + S(" · ".join("%d %s" % (c, TUR_AD[t][0]) for t, c in turler) or "hareket yok",
                                      " · ".join("%d %s" % (c, TUR_AD[t][1]) for t, c in turler) or "no actions")
             + "</p>" + '<p class="hk-alt">' + S(" · ".join("%d %s" % (c, SONUC_AD[x][0]) for x, c in sonuclar) or "",
                                                  " · ".join("%d %s" % (c, SONUC_AD[x][1]) for x, c in sonuclar) or "")
             + " " + k("IcFneFCE") + "</p>")
    dokum += ('<p class="hk-alt">' + S("Bu 7 günde ayrıca %d sınama ya da eski sürüm çalışması var; yukarıdaki sayılara girmez." % sy.get("sinama7", 0),
                                       "These 7 days also have %d test or old-version runs; they are not in the counts above." % sy.get("sinama7", 0))
              + "</p>")
    iz = ('<nav class="iz" aria-label="Konum"><a href="/">recla.app</a><span aria-hidden="true">›</span>'
          '<a href="/robots">' + S("robotlar", "robots") + '</a><span aria-hidden="true">›</span>'
          '<span aria-current="page">' + S("hareket", "activity") + "</span></nav>")
    ilk = _gun(sy["ilk"])[0] if sy.get("ilk") else None
    govde = ('<section class="bolum hk" data-hk data-hk-kip="tam" data-hk-kaynak="%s">' % KAYNAK_TAM
             + "<h1>" + S("Robotların hareket defteri", "The robots' activity log") + "</h1>"
             + '<p class="duz">' + S(
                 "Recla'yı kuran robotların ve Recla'da çalışan otomasyon akışlarının yaptığı her iş, en yenisi üstte, günlere göre. Ne yapıldığı ve neyin takıldığı aynı listede: geçmeyen denetim, yarım kalan görev ve hata veren akış ayıklanmadan yazılır.",
                 "Everything done by the robots building Recla and the automation flows running on it, newest first, by day. What was done and what got stuck sit in the same list: failed audits, unfinished tasks and flows that errored are written down without filtering.")
             + " " + k("a0GjG6td", "IcFneFCE") + "</p>" + baslik_html(m, v, k) + konusma_html(m, v)
             + durum_html(m, v, k) + sayac_html(m, v, k, robots=False) + dokum
             + '<div class="hk-gunler" data-hk-gunler>' + gun_html + "</div>"
             + '<section class="bolum log-not"><h2 class="gozetim">' + S("Bu liste neyi kanıtlar, neyi kanıtlamaz", "What this list proves and what it does not") + "</h2>"
             + '<p class="duz">' + S(
                 "Robotların Recla'nın kendi işinde çalıştığını kanıtlar: her satır bir kayıt dosyasından, bir birleşmeden ya da bir akış çalışmasından gelir. Müşteri sonucu değildir; ölçülmüş müşteri sonucu hâlâ sıfır. Adında sınama geçen akışın çalışması ve sonradan değiştirilen akış sürümünde yapılan çalışma soluk yazılır ve sayılmaz: o çalışmanın gerçek bir iş mi sınama mı olduğu akışın adından anlaşılmıyor, bu yüzden gerçek iş diye sayılmıyor.",
                 "It proves the robots are working on Recla's own work: every row comes from a record file, a merge or a flow run. It is not a client result; measured client results are still zero. Runs of a flow whose name marks it as a test, and runs on a flow version that was replaced later, are faded and not counted: the flow's name does not tell whether such a run was real work or a test, so it is not counted as real work.")
             + " " + k("XJUqWH34", "SJ9l98kf") + "</p>"
             + '<p class="duz">' + S(
                 "Konuşma satırı, Reader Claude şefin konuşmasından yazılmış tek cümlelik bir kayıttır; yalnız kanıt eşi olan satır yayına çıkar. Kişi adı, e-posta, adres, telefon, fiyat ya da araç adı geçen satır, kaynağın adını taşıyan satır ve sayfanın tabir kuralına uymayan satır yayına çıkmaz; süzgeçte kalan satır sayılır. Konuşma satırı hareket sayısına girmez, ayrı sayılır.",
                 "A conversation row is a one-sentence record written from the Reader Claude chief's conversation; only rows with a matching evidence record are published. Rows naming a person, an email, an address, a phone number, a price or a tool, rows naming the source, and rows that break the page's wording rule are not published; the rows held back by the filter are counted. Conversation rows are not in the action counts; they are counted separately.")
             + " " + k("a0GjG6td", "XJUqWH34") + "</p>"
             + '<p class="duz">' + S(
                 "Liste son 30 günün son 500 hareketini gösterir%s. Saati kayıtta olmayan iş kaydı listeye alınmaz; saat tahmin edilmez. Dal adı, dosya yolu, görev metni, müşteri adı ve kullanılan aracın adı basılmaz." % ((", ilk satır " + ilk) if ilk else ""),
                 "The list shows the last 500 actions of the last 30 days%s. A work record without a time in it is left out; the time is not guessed. Branch names, file paths, task text, client names and the name of the tool used are not printed." % ((", first row " + _gun(sy["ilk"])[1]) if ilk else ""))
             + " " + k("GsM5Mjkk") + "</p>"
             + '<p class="duz">' + S(O.LEJANT_TR + " " + O.IZ_NASIL_TR, O.LEJANT_EN + " " + O.IZ_NASIL_EN) + " " + k("SJ9l98kf") + "</p>"
             + "</section></section>"
             + '<p class="imza">Recla · hello@recla.app · <a href="/kvkk">KVKK</a> · <a href="/iletisim">' + S("İletişim", "Contact")
             + "</a><br>" + O.kunye() + "</p>")
    sayfa_dugumu = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
                    "inLanguage": "tr", "isPartOf": {"@id": "https://recla.app/#site"}, "about": {"@id": "https://recla.app/#kurum"},
                    "breadcrumb": {"@id": url + "#iz"}}
    iz_ld = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Recla", "item": "https://recla.app/"},
        {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": "https://recla.app/robots"},
        {"@type": "ListItem", "position": 3, "name": "Hareket", "item": url}]}
    iz_css = (".iz{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;color:var(--soluk);margin:-14px 0 22px}"
              ".iz a{color:var(--soluk);text-underline-offset:2px}.iz [aria-current]{color:var(--murekkep);font-weight:600}"
              ".hk h1{margin-bottom:12px}.log-not .duz + .duz{margin-top:10px}")
    doc = (meta(url, "index,follow", esc(title), esc(desc), esc(title)) + kafa(esc(title), esc(desc), CSS + iz_css)
           + ld(sayfa=sayfa_dugumu, ekstra=[iz_ld]) + "</head><body>" + JS_ISARET + dil_ui()
           + '<main class="sayfa">' + ust(m) + iz + govde + "</main>"
           + kuyruk(m, js(tam=True), canli=False, kutu=False) + "</body></html>")
    yer = "robots/hareket/index.html"
    doc, _ = O.sayfa_ayikla(doc, yer)
    O.css_kapisi(doc, yer); O.hareket_kapisi(doc, yer); O.cip_kapisi(doc, yer); O.kunye_kapisi(doc, yer); O.terim_kapisi(doc, yer)
    metin_kapisi(doc)
    if doc.count("<h1") != 1:
        raise HareketSayfaDurdu("h1 sayısı %d" % doc.count("<h1"))
    return doc


def metin_kapisi(doc):
    """Basılı sayfanın GÖRÜNÜR gövdesi + i18n sözlüğü: hareket.YASAK 0 (iç bağlantılar, künye e-postası ve imza hariç)."""
    govde = doc.split('<main class="sayfa">', 1)[-1].split("</main>", 1)[0]
    govde = re.sub(r'<p class="imza">.*?</p>', " ", govde, flags=re.S)
    govde = re.sub(r'<header class="ust[^"]*">.*?</header>', " ", govde, flags=re.S)
    govde = re.sub(r'<nav class="iz".*?</nav>', " ", govde, flags=re.S)          # konum izi: "recla.app" marka bağlantısı
    duz = html.unescape(re.sub(r"<[^>]+>", " ", govde)).replace("Reader Claude", "Reader")   # rol adı (KAYIT_AD), araç değil
    sozluk = " ".join(re.findall(r'"k\d+": "((?:[^"\\]|\\.)*)"', doc)).replace("Reader Claude", "Reader")
    for parca in (duz, re.sub(r"<[^>]+>", " ", sozluk)):
        m_ = H.YASAK.search(parca)
        if m_ and not m_.group(0).lower().startswith("hello@recla.app"):
            raise HareketSayfaDurdu("sayfa metninde yasak iz (%s…). BASILMADI" % H.katla(m_.group(0))[:4])
    return True


def bas():
    v = anlik_oku()
    doc = sayfa(v)
    hedef = pathlib.Path(os.environ.get("RECLA_HEDEF", str(KUR.parent.parent)))
    yol = hedef / "robots" / "hareket" / "index.html"
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_text(doc, encoding="utf-8")
    print("robots/hareket/index.html %d bayt · satır %d · gün %d · çip %d · i18n %d · em dash %d" % (
        len(doc), len(v["son"]), doc.count('<h2 class="gozetim">'), doc.count('<code class="k">'), doc.count("data-i18n="), doc.count("—")))


def sina():
    """Kırmızı: anlık dosyaya (a) serbest metin etiket (b) müşteri adı taşıyan tr (c) dış kanıt yolu (d) fazla alan
    (e) e-posta → basım DURMALI, yazılan dosya 0. Yeşil: gerçek anlık dosya basılır."""
    import tempfile, copy
    v = anlik_oku()
    tuzak = [("etiket", "Kırlangıç teklifi"), ("tr", "Kırlangıç Nakliyat teklifi"), ("kanit_yolu", "https://github.com/x"),
             ("fazla", "ali.veli@kirlangic.com.tr"), ("en", "mail to ali.veli@kirlangic.com.tr")]
    durdu = 0
    for alan, deger in tuzak:
        vv = copy.deepcopy(v)
        vv["son"][0][alan] = deger
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(vv, ensure_ascii=False), encoding="utf-8")
            try:
                sayfa(anlik_oku(p)); raise AssertionError("kapı kaçırdı: %s" % alan)
            except HareketSayfaDurdu:
                durdu += 1
    # H1: 0082 biçimi (her satırda ozet). Kırmızı: konuşma dışı satırda ozet · konuşma satırında süzgeçten geçmeyen özet.
    # Yeşil: temiz özetli konuşma satırı basılır, özet lang="tr" ile görünür, hareket sayısına girmez.
    def v2(ozet_konusma, ozet_diger=None):
        vv = copy.deepcopy(v)
        for r in vv["son"]:
            r["ozet"] = None
        k0 = vv["son"][0]
        tr, en = H.ETIKET["konusma_karar"]
        k0.update(robot="sef", tur="konusma", kaynak="konusma", etiket="konusma_karar", sonuc="kaydedildi", pr=None, sure_sn=None,
                  kanit_yolu=None, tr=tr, en=en, ozet=ozet_konusma)
        vv["son"][1]["ozet"] = ozet_diger
        vv["sayac"].update(konusma24=1, konusma7=1, konusma_toplam=1)
        return vv
    h1_tuzak = [v2("Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi.", "Kırlangıç Nakliyat için teklif yazıldı."),
                v2("Rapor ali.veli@kirlangic.com.tr adresine iletildi."), v2("Akış n8n üzerinde yeniden kuruldu.")]
    h1_durdu = 0
    for vv in h1_tuzak:
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(vv, ensure_ascii=False), encoding="utf-8")
            try:
                sayfa(anlik_oku(p)); raise AssertionError("H1 kapı kaçırdı")
            except HareketSayfaDurdu:
                h1_durdu += 1
    temiz = "Sitenin ana sayfası yeniden ölçüldü ve üç hata düzeltildi."
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "a.json"; p.write_text(json.dumps(v2(temiz), ensure_ascii=False), encoding="utf-8")
        yesil = sayfa(anlik_oku(p))
    assert ('<span lang="tr">%s</span>' % temiz) in yesil and "Reader Claude · şef" in yesil, "H1 yeşil: özet basılmadı"
    assert "Konuşma kaydı bu sayılara girmez, ayrı sayılır: son 24 saatte 1, 7 günde 1." in yesil
    # E2: 217 karakterlik eski açıklama · güven cümlesi sonda · 61 karakterlik title → üçü de durmalı
    eski = ("Recla robotlarının ve otomasyon akışlarının yaptığı her iş, en yenisi üstte, günlere göre: saat, robot, işin türü, "
            "sonuç. Geçmeyen ve hata veren de listede. Sabit sözlükten basılır; müşteri adı ve dosya yolu basılmaz.")
    meta_tuzak = [("Robotların hareket defteri · Recla", eski), ("Robotların hareket defteri · Recla", HAREKET_DESC[36:] + " " + GUVEN_CUMLESI),
                  ("R" * (TITLE_UST + 1), HAREKET_DESC)]
    meta_durdu = 0
    for t, d in meta_tuzak:
        try:
            meta_kapisi(t, d); raise AssertionError("meta kapısı kaçırdı: %d/%d" % (len(t), len(d)))
        except HareketSayfaDurdu:
            meta_durdu += 1
    doc = sayfa(v)
    print("kur_hareket sınama: kırmızı %d/%d durdu · meta kırmızı %d/%d durdu · yeşil %d bayt · açıklama %d karakter · "
          "H1 konuşma kırmızı %d/%d durdu, yeşil özet basıldı (lang tr) ve ayrı sayıldı" % (
              durdu, len(tuzak), meta_durdu, len(meta_tuzak), len(doc), len(HAREKET_DESC), h1_durdu, len(h1_tuzak)))


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sina()
    else:
        bas()
