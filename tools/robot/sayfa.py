# -*- coding: utf-8 -*-
"""Kalıcı robotlar · sayfa katmanı (fiş 20260929-1836 Aşama 2): /robots tepe panosu + 18 kalıcı robot kartı + canlı nabız betiği +
/robots/<rol>/log sayfaları. Elle HTML yok: hepsi basılı ölçümlerden (robots/kalici.json · robots/pano.json · tools/kur/sayac-son.json ·
tools/kur/envanter-son.json), kapılardan geçerek basılır.

  python3 tools/robot/sayfa.py --log          # /robots/<rol>/log × (18 − kur_log'un günlükleri) · hepsi kapıdan geçerse yazar
  python3 tools/robot/sayfa.py --sina         # kırmızı örnekler (sahte canlılık · maskesiz alan · kaynaksız sayı) + yeşil gerçek veri

/robots bölümü kur_r.py'den basılır (bolum() · CSS · js()); site ve satis rollerinin günlüğü kur_log'un sayfasında (log_bolumu()).
Kullanıcı 29 Eyl 17:58: "implement et o zaman live olmaliyiz her salise guncellenmeli" · 18:0x "IMPLEMENT / LOG everything - every
action auditable." Kural 3 (25 Eyl): her robot kartı altı alan: ne yapar · kaynak izi · ne ölçtü · ne öğrendi · sonraki adım · log.

Kurallar (kapılar ölçer; biri düşerse BASILMAZ):
  · Kaynaksız sayı 0: panodaki her sayının kutusu data-olcum (ISO an) + data-kaynak (sabit kod) + görünür "ölçüm … · kaynak …" taşır.
  · Sahte canlılık 0: basılı hâl "canlı" demez (tarayıcıda canli.js yalnız ölçülmüş gecikmeyle der); sonsuz animasyon yok.
  · Maskesiz alan 0: serbest metin (kalici.py maskesinden geçmiş) sayfa düzeyinde yeniden taranır: yasak biçim (yol · e-posta · adres ·
    jeton) varsa DURUR; yayın sözcüğü ("ders", para sözcükleri: kadro_kapisi) ████ olur, sebebiyle sayılır.
"""
import html
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parents[1] / "kur")); import ka22_yol as K22   # KA22
import json
import os
import pathlib
import re
import sys
import datetime as dt

_BURASI = pathlib.Path(__file__).resolve().parent
DEPO = _BURASI.parent.parent
KUR = DEPO / "tools" / "kur"
sys.path.insert(0, str(KUR))
sys.path.insert(0, str(_BURASI))
import envanter as E  # noqa: E402
import hareket as H  # noqa: E402
import hareket_sinif as HS  # noqa: E402

GIZLI = "████"
TR_SAAT = dt.timezone(dt.timedelta(hours=3))
ALANLAR = ("ne_yapar", "kaynak_izi", "ne_olctu", "ne_ogrendi", "sonraki_adim", "log")
ALAN_AD = {"ne_yapar": ("Ne yapar", "What it does"), "kaynak_izi": ("Kaynak izi", "Source Trail"),
           "ne_olctu": ("Ne ölçtü", "What it measured"), "ne_ogrendi": ("Ne öğrendi", "What it learned"),
           "sonraki_adim": ("Sonraki adım", "Next step"), "log": ("Log", "Log")}
DURUM_AD = {"kosuyor": ("koşuyor", "running"), "beklemede": ("beklemede", "waiting"), "bitti": ("bitti", "done"), "yarim": ("yarım", "unfinished")}
# Kaynak kodu → görünür ad (data-kaynak sabit kümesi; kaynaksız sayı kapısı bu kümeyi ister)
KAYNAK = {
    "dokum": ("oturum dökümleri + süreç ölçümü", "session transcripts + process check"),
    "dokum_bugun": ("bugünün oturum dökümleri", "today's session transcripts"),
    "dokum_defter": ("dökümler + eylem defteri", "transcripts + action ledger"),
    "sayac": ("asla azalmayan hareket sayacı", "never-decreasing activity counter"),
    "kadro": ("kadro rol tablosu + iş fişleri", "crew role table + work orders"),
    "kosu": ("iş fişi ↔ döküm ↔ sonuç raporu", "work order ↔ transcript ↔ result report"),
    "sistem": ("sistem listesi: akış · veritabanı · üretici · zamanlı iş · skill", "system list: flows · database · generators · scheduled jobs · skills"),
    "surec": ("süreç ölçümü", "process check"),
}
# "tarayıcı" yerine "web sayfası": site günlüğünün kayıt dizininde "tarayici" adlı alt dizin var; kur_log tam ad iğnesi olarak
# tarar (6+ harf), kalıcı bölüm aynı sayfaya girince etiket iğneye takıldı (29 Eyl ölçüldü). Anlam aynı: adım bir web sayfasında.
ADIM_AD = dict(H.ADIM_AD, alt_ajan=("asistan robotu", "assistant robot"), tarayici=("web sayfası", "web page"))
RET_AD = {"izin": ("izin verilmedi", "permission refused"), "cikis": ("hatayla bitti", "ended with an error"),
          "zaman": ("zaman aşımı", "timed out"), "arac": ("araç hatası", "tool error"), "kesilen": ("kesildi", "interrupted"),
          "diger": ("başka ret", "other refusal")}
IZ = ("a0GjG6td", "XJUqWH34")                    # "Log everything - every action auditable" · proof/proxy (yalan yok)
KOK_ID = "kalici"
CANLI_ADRES = "/robots/canli.json"


class SayfaDurdu(SystemExit):
    """Kalıcı robot sayfası kapıdan geçmedi: hiçbir dosya yazılmaz."""


# ——— veri ——————————————————————————————————————————————————————————————————————————————————————————————————————————————
def _json(yol):
    try:
        return json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise SayfaDurdu("kalici sayfa: %s okunamadı (%s). Önce: python3 tools/robot/kalici.py && python3 tools/robot/pano.py. BASILMADI"
                         % (os.path.relpath(str(yol), str(DEPO)), e.__class__.__name__))


def veri(depo=None):
    depo = pathlib.Path(depo or os.environ.get("RECLA_HEDEF") or DEPO)
    v = {"kalici": _json(depo / "robots" / "kalici.json"), "pano": _json(depo / "robots" / "pano.json"),
         "sayac": _json(KUR / "sayac-son.json"), "depo": depo}
    k = v["kalici"]
    if k.get("surum") != 1 or not isinstance(k.get("robotlar"), list) or len(k["robotlar"]) != k.get("robot_sayisi"):
        raise SayfaDurdu("kalici sayfa: kalici.json biçim dışı. BASILMADI")
    if v["pano"].get("surum") != 1 or not isinstance(v["pano"].get("nabiz"), dict) or not isinstance(v["pano"].get("sistem"), dict):
        raise SayfaDurdu("kalici sayfa: pano.json biçim dışı. BASILMADI")
    return v


def kosular(depo, anahtar):
    return _json(pathlib.Path(depo) / "robots" / anahtar / "kosular.json")


# ——— zaman ——————————————————————————————————————————————————————————————————————————————————————————————————————————————
def _an(x):
    if x is None:
        return None
    if isinstance(x, (int, float)):
        return dt.datetime.fromtimestamp(x / 1000, TR_SAAT)
    return dt.datetime.fromisoformat(x).astimezone(TR_SAAT)


def iso(x):
    t = _an(x)
    return t.replace(microsecond=0).isoformat() if t else ""


def saat(x, en=False, sn=False):
    t = _an(x)
    if not t:
        return "time not in the record" if en else "saat kayıtta yok"
    hm = t.strftime("%H:%M:%S" if sn else "%H:%M")
    return ("%s %d, %s" % (_AY_EN[t.month], t.day, hm)) if en else ("%d %s %s" % (t.day, _AY[t.month], hm))


_AY = {1: "Oca", 2: "Şub", 3: "Mar", 4: "Nis", 5: "May", 6: "Haz", 7: "Tem", 8: "Ağu", 9: "Eyl", 10: "Eki", 11: "Kas", 12: "Ara"}
_AY_EN = {1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "May", 6: "Jun", 7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec"}


def sayi(n):
    return "{:,}".format(n).replace(",", ".") if isinstance(n, int) else GIZLI


def sayi_en(n):
    return "{:,}".format(n) if isinstance(n, int) else GIZLI


# ——— yayın taraması (sayfa düzeyi) ————————————————————————————————————————————————————————————————————————————————————————
_TERIM = (re.compile(r"(?<![a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ])(?:[Dd][Ee][Rr][Ss]|[Pp]rofesör|PROFESÖR)"),
          re.compile(r"(?i)(?<![a-z])(?:lessons?|professor)"))


def _hizali(s):
    return "".join((E.katla(c) or c)[:1] for c in s)


def yayin(metin):
    """Serbest metin → (sayfaya basılacak metin, gizlenen parça sayısı). Yasak BİÇİM (yol · e-posta · @ad · adres · jeton) varsa
    SayfaDurdu (kalici.py maskesi kaçırmış demektir: sızıntı basılmaz). Yayın SÖZCÜĞÜ ("ders", para sözcükleri, kampüs) ████ olur."""
    if metin is None:
        return None, 0
    if E._YASAK.search(metin):
        raise SayfaDurdu("kalici sayfa: serbest metinde yasak biçim (yol · e-posta · @ad · adres · jeton): %r. BASILMADI"
                         % E._YASAK.search(metin).group(0)[:12])
    aralik = [m.span() for m in E.YASAK_YENI.finditer(_hizali(metin))]
    for d in _TERIM:
        aralik += [m.span() for m in d.finditer(metin)]
    if not aralik:
        return metin, 0
    s, n = metin, 0
    for a, b in sorted(aralik, reverse=True):
        while a > 0 and s[a - 1].isalnum():
            a -= 1
        while b < len(s) and s[b].isalnum():
            b += 1
        if s[a:b] == GIZLI:
            continue
        s, n = s[:a] + GIZLI + s[b:], n + 1
    return re.sub(r"(?:████\s*){2,}", GIZLI + " ", s).strip(), n


AY_KATLI = {"ocak", "subat", "mart", "nisan", "mayis", "haziran", "temmuz", "agustos", "eylul", "ekim", "kasim", "aralik",
            "oca", "sub", "mar", "nis", "may", "haz", "tem", "agu", "eyl", "eki", "kas", "ara"}


def igne_maske(metin, igneler):
    """Sayfanın kendi gizli iğneleri (kur_log: kayıttaki dizin · slug · dal · ad parçaları) metinde geçiyorsa o sözcük ████ olur.
    Katlanmış metinde aranır, konumlar özgün metne uygulanır. Dönüş (metin, gizlenen sayısı)."""
    if not metin or not igneler:
        return metin, 0
    k = _hizali(metin)
    aralik = []
    for g in sorted({E.katla(x) for x in igneler if x}, key=len, reverse=True):
        i = k.find(g)
        while i >= 0:
            aralik.append((i, i + len(g)))
            i = k.find(g, i + 1)
    if not aralik:
        return metin, 0
    s, n = metin, 0
    for a, b in sorted(aralik, reverse=True):
        while a > 0 and s[a - 1].isalnum():
            a -= 1
        while b < len(s) and s[b].isalnum():
            b += 1
        if GIZLI in s[a:b]:
            continue
        if E.katla(s[a:b]) in AY_KATLI:   # B52 (onarım 2): ay adı sır değil; iğne ayın içinde geçince tarih yutuluyordu ("26 ████ 2026")
            continue
        s, n = s[:a] + GIZLI + s[b:], n + 1
    return s, n


def _e(s):
    return html.escape(s, quote=False)


# ——— tepe pano ————————————————————————————————————————————————————————————————————————————————————————————————————————————
def _kutu(m, sayi_html, etiket, olcum, kaynak, olcum_canli=None, ek="", tanim=None, etiket_html=None, damga_oz=None):
    """Pano kutusu: sayı + etiket + görünür ölçüm saati ve kaynak (+ tanım cümlesi). olcum_canli: canli.js'in bu saati değerle
    BİRLİKTE tazelediği yuva adı (onarım O1: değeri canlı kutunun damgası basım anında kalmaz; kapı: donuk_damga_kapisi).
    etiket_html: hazır iki dilli etiket (gün yuvası taşıyan) · damga_oz: <time>'a ek öznitelik (sayaç betiğinin yuvası)."""
    if kaynak not in KAYNAK:
        raise SayfaDurdu("kalici sayfa: kaynak kodu sözlük dışı: %r. BASILMADI" % kaynak)
    if not olcum:
        raise SayfaDurdu("kalici sayfa: pano sayısının ölçüm anı yok (%r). BASILMADI" % (etiket or ("?",))[0][:30])
    yuva = ((' data-canli="%s"' % olcum_canli) if olcum_canli else "") + (damga_oz or "")
    return ('<div class="pt" data-olcum="%s" data-kaynak="%s"><b>%s</b><span>%s</span>%s<small>%s <time datetime="%s"%s>%s</time> · %s</small>%s</div>'
            % (iso(olcum), kaynak, sayi_html, etiket_html or m.s(*etiket), ek, m.s("ölçüm", "measured"), iso(olcum), yuva,
               saat(olcum, sn=True), m.s(*KAYNAK[kaynak]), ('<small class="pt-tanim">%s</small>' % tanim) if tanim else ""))


def _canli_b(ad, deger):
    return '<b data-canli="%s">%s</b>' % (ad, _e(deger))


def _gun_etiketi(gun):
    """Basılı hâlde 'bugün' yazılmaz, ölçümün TARİHİ yazılır (onarım O4: JS'siz okur ertesi gün dünün sayısını 'bugün' okuyordu).
    Tarayıcıda canli.js ölçümün günü ziyaretçinin Türkiye günüyse 'bugün' yazar."""
    t = dt.date.fromisoformat(gun)
    return "%d %s" % (t.day, _AY[t.month]), "%s %d" % (_AY_EN[t.month], t.day)


# Tanım cümleleri (onarım O2 · O3; fiş 20260930-0804: "tanım tek cümleyle sayfada"). Ölçülemeyen parça ████ + sebebiyle.
TANIM_KOSAN = ("Koşan: turu açık (model yazıyor ya da araç koşuyor) ve son 5 dk içinde dökümüne yazmış asistan robotu; kendisi böyle olan "
               "ya da böyle bir asistanı (iş akışı dahil) olan oturum. Turunu bitirmiş, koşan asistanı olmayan oturum yeni yazmış olsa da "
               "koşmuyor. %s: izin istemi bekleyen araç çağrısı dökümde görünmez, 5 dk'dan uzun süren ve yazmayan tek araç çağrısı "
               "sayılmaz." % GIZLI,
               "Running: an assistant robot whose turn is open (the model is writing or a tool is running) and that wrote to its transcript "
               "in the last 5 min; a session that is like that itself or has such an assistant (workflows included). A session that "
               "finished its turn and has no running assistant is not running even if it just wrote. %s: a tool call waiting for a "
               "permission prompt is not visible in the transcript, a single tool call that runs longer than 5 min without writing is not "
               "counted." % GIZLI)
TANIM_BOSTA = ("Süreç sayımıdır, oturum değil: açık claude süreci eksi koşan ve onay bekleyen oturum. Süreç oturumla birebir eşlenemez "
               "(%s: süreç bilgisinde oturum kimliği yok)." % GIZLI,
               "A process count, not a session count: open claude processes minus running and approval-waiting sessions. A process "
               "cannot be matched one to one to a session (%s: the process information carries no session id)." % GIZLI)
TANIM_MESAJ = ("Yalnız The Reader'ın klavyeden yazıp gönderdiği mesaj sayılır (döküm kaydının kaynağı insan, yazısı boş değil). Ayrı "
               "sayılanlar: ",
               "Only messages The Reader typed and sent are counted (the record's origin is human and its text is not empty). Counted "
               "separately: ")
MESAJ_AYRI = (("komut_kaydi", "kip ve model kaydı", "mode and model records"), ("baglam_ozeti", "bağlam özeti", "context summaries"),
              ("oturumlar_arasi", "oturumlar arası ileti", "messages between sessions"),
              ("gorev_bildirimi", "görev bildirimi", "task notifications"), ("kesme", "kesme", "interruptions"),
              ("insan_diger", "öteki insan kaydı", "other human records"), ("diger_kayit", "sistem kaydı", "system records"))


def pano(m, v):
    nb, kl, sy, sis = v["pano"]["nabiz"], v["kalici"], v["sayac"], v["pano"]["sistem"]
    ko, bg = nb["kosan"], nb["bugun"]
    ks, bs = ko["sayim"], bg["sayim"]
    if ko.get("tanim") != 2 or bg.get("tanim") != 2 or not bg.get("gun"):
        raise SayfaDurdu("kalici sayfa: pano.json tanım 2 değil (koşan/mesaj tanımı eski). Önce: python3 tools/robot/pano.py. BASILMADI")
    kosan_top = sum(n for t, n in ks.items() if t != "onay")
    r = kl["robotlar"]
    gorev = {d: sum(x["kosu"][d] for x in r) for d in DURUM_AD}
    oh = (ko.get("oteki_hesap") or {}).get("surec")
    gtr, gen = _gun_etiketi(bg["gun"])
    gun_y = lambda ad: '<span data-canli="%s">%s</span>' % (ad, gtr), lambda ad: '<span data-canli="%s">%s</span>' % (ad, gen)
    etk = lambda ad, tr, en: m.s(tr % gun_y[0](ad), en % gun_y[1](ad))
    ayri = " · ".join(m.s("%s " % tr, "%s " % en) + '<span data-canli="bugun-%s">%d</span>' % (x, bs.get(x, 0)) for x, tr, en in MESAJ_AYRI)
    kutular = [
        _kutu(m, _canli_b("kosan-toplam", str(kosan_top)), ("koşan iş: oturum ve asistan robotu", "running jobs: sessions and assistant robots"),
              ko["olcum"], "dokum", "kosan-olcum", tanim=m.s(*TANIM_KOSAN)),
        _kutu(m, _canli_b("sayim-onay", str(ks["onay"])), ("onayını bekleyen", "awaiting your approval"), ko["olcum"], "dokum", "kosan-olcum"),
        _kutu(m, _canli_b("bosta", str(ko["bosta"]) if ko["bosta"] is not None else GIZLI),
              ("boşta: açık claude süreci", "idle: open claude processes"), ko["olcum"], "surec", "kosan-olcum", tanim=m.s(*TANIM_BOSTA)),
        _kutu(m, "<b>%s</b>" % m.s("ölçülmedi", "not measured"), ("öteki hesabın işi: dökümü okunamaz (izin), yalnız süreci sayılır", "the other account's work: its transcripts cannot be read (permission), only its processes are counted"),
              ko["olcum"], "surec", "kosan-olcum", ek='<span class="pt-ek">' + m.s("süreç: ", "processes: ") + '<span data-canli="oteki-hesap">%s</span></span>'
              % (str(oh) if oh is not None else GIZLI)),
        _kutu(m, _canli_b("arac-bugun", sayi(nb["arac_bugun"])), None, nb["gonderim"], "dokum_bugun", "arac-olcum",
              etiket_html=etk("arac-gun", "%s araç çağrısı (asistanlar dahil)", "tool calls on %s (assistants included)")),
        # Onarım O5: toplam hareket kutusu da canlı (sayaç betiği /robots/sayac.json'dan değer + damga birlikte; asla azalmaz).
        _kutu(m, '<b data-sayac-kutu="cagri" data-sayac-kutu-deger="%d">%s</b>' % (sy["birim"]["cagri"], sayi(sy["birim"]["cagri"])),
              ("toplam hareket: araç çağrısı, %s tarihinden beri, asla azalmaz" % _gun(sy["ilk_gun"]),
               "total activity: tool calls since %s, never decreases" % _gun(sy["ilk_gun"], True)),
              sy["olcum_zamani"], "sayac", damga_oz=' data-sayac-kutu-an="%s"' % iso(sy["olcum_zamani"])),
        _kutu(m, "<b>%d</b>" % kl["robot_sayisi"], ("kalıcı robot · %d koşu" % kl["kosu_sayisi"], "permanent robots · %d runs" % kl["kosu_sayisi"]),
              kl["olcum"], "kadro"),
        _kutu(m, "<b>%d</b>" % gorev["bitti"], ("görev bitti · %d yarım · %d koşuyordu · %d beklemede" % (gorev["yarim"], gorev["kosuyor"], gorev["beklemede"]),
                                                "jobs done · %d unfinished · %d were running · %d waiting" % (gorev["yarim"], gorev["kosuyor"], gorev["beklemede"])),
              kl["olcum"], "kosu"),
        _kutu(m, "<b>%d</b>" % sis["sayi"], ("sistem, durumu ölçülen (açık · kurulu · kapalı; emekli sayılmaz)",
                                              "systems with a measured status (on · installed · off; retired not counted)"), sis["olcum"], "sistem"),
        _kutu(m, _canli_b("bugun-yazilan_mesaj", str(bs["yazilan_mesaj"])), None, bg["olcum"], "dokum_bugun", "bugun-olcum",
              etiket_html=etk("bugun-gun", "The Run Keyboard: %s insan mesajı · fiş açılışı · Run düğmesi · yalnız görsel ",
                              "The Run Keyboard: human messages on %s · work-order opens · Run button · image only "),
              ek='<span class="pt-ek">' + " · ".join('<span data-canli="bugun-%s">%d</span>' % (x, bs.get(x, 0))
                                                    for x in ("cip_tiklama", "run_dugmesi", "yalniz_gorsel")) + "</span>",
              tanim=m.s(*TANIM_MESAJ) + ayri + "."),
        _kutu(m, _canli_b("bugun-fis_denetimi", str(bs["fis_denetimi"])), None, bg["olcum"], "dokum_defter", "bugun-olcum",
              etiket_html=etk("bugun-gun", "One Key: %s fiş denetimi · ret · kısıt kapısı · ret · defterde çip · kullanıcı onayı",
                              "One Key: work-order checks on %s · refused · limit gate · refused · chips in the ledger · your approvals"),
              ek='<span class="pt-ek">' + " · ".join('<span data-canli="bugun-%s">%d</span>' % (x, bs[x])
                                                    for x in ("fis_ret", "kisit_kapisi", "kisit_ret", "defter_cip", "defter_kullanici_onayi")) + "</span>"),
    ]
    # Denetçi #119 E2: basılı liste "şu an" demez; ölçüm anını ve satırın o andan ne kadar önce yazdığını söyler (JS yeniden yazar).
    liste = ("<li>" + m.s("basılı görüntü, ölçüm %s:" % saat(ko["olcum"], sn=True), "printed snapshot, measured %s:" % saat(ko["olcum"], True, sn=True))
             + "</li>" + "".join("<li>%s%s · %s</li>" % (
                 m.s(*_TUR_AD[x["tur"]]), (" · " + m.s(*_rol_ad(v, x["rol"]))) if x["rol"] else "",
                 m.s("ölçümden %d sn önce yazdı" % x["son_sn"], "wrote %d s before the measurement" % x["son_sn"])) for x in ko["liste"]))
    # "akış bağlı değil" ile "1 sn'de bir güncellenir" aynı anda görünmez: çözünürlük yuvası basılı hâlde boş, akış bağlanınca dolar.
    durum = ('<p class="nabiz">'
             '<span data-canli="durum">' + _e("akış bağlı değil · basılı görüntü %s" % saat(nb["gonderim"], sn=True)) + "</span>"
             '<span data-canli="cozunurluk"></span> · '
             + m.s("gecikme (olay → bu ekran): ", "latency (event → this screen): ") + '<span data-canli="gecikme">'
             + _e("henüz ölçülmedi") + "</span></p>")
    return (durum + '<div class="kp">' + "".join(kutular) + "</div>"
            + '<h3 class="kp-bas">' + m.s("Koşan işler", "Running jobs") + "</h3>"
            + '<ul class="kosan-liste" data-canli="kosan">' + liste + "</ul>")


_TUR_AD = {"lider": ("lider robot", "lead robot"), "cip": ("iş fişi robotu", "work-order robot"), "diger": ("oturum", "session"),
           "is_akisi": ("iş akışı ajanı", "workflow agent"), "alt_ajan": ("asistan robotu", "assistant robot"),
           "onay": ("onayını bekliyor", "awaiting your approval")}


def _rol_ad(v, anahtar):
    for r in v["kalici"]["robotlar"]:
        if r["anahtar"] == anahtar:
            return r["ad"], r.get("ad_en") or r["ad"]
    return GIZLI, GIZLI


def _gun(x, en=False):
    t = dt.date.fromisoformat(x[:10])
    return ("%s %d" % (_AY_EN[t.month], t.day)) if en else ("%d %s" % (t.day, _AY[t.month]))


# ——— 18 kart ————————————————————————————————————————————————————————————————————————————————————————————————————————————
def _alan_html(m, a, sebep_say, ad_satiri=None, igneler=()):
    """Kalıcı alan {metin, olculmedi, kaynak{belge, satir, zaman}} → <dd>.
    ad_satiri (onarım O12): sonuç raporunun adının yazılı olduğu geçmiş satırı. Sonuç raporunun yolu yayında gizli; okur ve denetçi
    raporu bu satırdan bulur (geçmiş satırı "SONUC: <ad>" taşır; kalici.py sonraki adımı o satırın raporundan alır)."""
    kay = a.get("kaynak") or {}
    belge = kay.get("belge")
    b_tr, b_en = _BELGE.get(belge, (GIZLI, GIZLI))
    yer = ("%s:%d" % (b_tr, kay["satir"]), "%s:%d" % (b_en, kay["satir"])) if kay.get("satir") else (b_tr, b_en)
    if belge == "sonuc" and kay.get("satir") and ad_satiri:
        yer = (yer[0] + " (adı geçmiş:%d satırında)" % ad_satiri, yer[1] + " (named in history:%d)" % ad_satiri)
    if a.get("olculmedi") or not a.get("metin"):
        govde = m.s("%s ölçülmedi: kaynağında bu alan yok" % GIZLI, "%s not measured: the source has no such field" % GIZLI)
    else:
        metin, n = yayin(a["metin"])
        for _ in range(n):
            sebep_say["yayin"] = sebep_say.get("yayin", 0) + 1
        # 5 Eki (#139): /robots kartında ad kelimeleri ████. 3. tur: alt dize maskesi (igne_maske) sıradan kelimeleri de gizliyordu;
        # artık kalici.py ile aynı AD KURALI (kur_log.ad_maske: kelime başı · özel ad · ek dahil).
        if igneler:
            import kur_log
            metin, n2 = kur_log.ad_maske(metin, igneler, GIZLI)
        else:
            n2 = 0
        sebep_say["igne"] = sebep_say.get("igne", 0) + n2
        govde = '<span lang="tr">%s</span>' % _e(metin)
    return (govde + "<small>" + m.s("kaynak: %s · %s" % (yer[0], saat(kay.get("zaman"))), "source: %s · %s" % (yer[1], saat(kay.get("zaman"), True)))
            + "</small>")


_BELGE = {"kimlik": ("kimlik kaydı", "identity record"), "hafiza": ("hafıza", "memory"), "gecmis": ("geçmiş", "history"),
          "rol_tablosu": ("rol tablosu", "role table"), "fis": ("iş fişi", "work order"), "dokum": ("döküm", "transcript"),
          "sonuc": ("sonuç raporu", "result report"), "defter": ("eylem defteri", "action ledger")}


def kart(m, r, olcum, sebep_say, igneler=()):
    ki, ko = r["kaynak_izi"], r["kosu"]
    evet = lambda b: m.s("var", "yes") if b else m.s("yok", "no")
    iz = (m.s("kimlik kaydı ", "identity record ") + evet(ki["kimlik"]) + " · "
          + m.s("hafıza %s satır (%s kaynaklı)" % (_n(r["hafiza"]["satir"]), _n(r["hafiza"]["kaynakli"])),
                "memory %s lines (%s with a source)" % (_n(r["hafiza"]["satir"]), _n(r["hafiza"]["kaynakli"]))) + " · "
          + m.s("geçmiş %s satır" % _n(r["gecmis"]["kosu"]), "history %s lines" % _n(r["gecmis"]["kosu"])) + " · "
          + m.s("%d iş fişi · %d döküm · %d sonuç raporu · defterde %d satır" % (ki["fis"], ki["dokum"], ki["sonuc"], ki["defter"]),
                "%d work orders · %d transcripts · %d result reports · %d ledger lines" % (ki["fis"], ki["dokum"], ki["sonuc"], ki["defter"]))
          + "<small>" + m.s("ölçüm %s" % saat(olcum), "measured %s" % saat(olcum, True)) + "</small>")
    gunluk = m.s("koşu günlüğü · %d koşu" % ko["toplam"], "run log · %d runs" % ko["toplam"])
    # X K10 (fabrika 4 Eki, kur_pb_v2_site.YAYINDAN_CEKILEN): yayından çekilen günlüğe bağ verilmez, metin kalır
    log = ((gunluk if r["log"].rstrip("/") in _cekilen() else '<a href="%s">' % r["log"] + gunluk + "</a>") + " · "
           '<a href="%s">' % r["kosular"] + m.s("ham kayıt (JSON)", "raw record (JSON)") + "</a>")
    # Sonraki adım, "ne ölçtü"nün geçmiş satırında adı geçen sonuç raporundan gelir (kalici.py topla: gson → siradaki).
    olc_k = r["ne_olctu"].get("kaynak") or {}
    ad_satiri = olc_k.get("satir") if olc_k.get("belge") == "gecmis" else None
    dd = {"ne_yapar": _alan_html(m, r["ne_yapar"], sebep_say, igneler=igneler), "kaynak_izi": iz,
          "ne_olctu": _alan_html(m, r["ne_olctu"], sebep_say, igneler=igneler),
          "ne_ogrendi": _alan_html(m, r["ne_ogrendi"], sebep_say, igneler=igneler),
          "sonraki_adim": _alan_html(m, r["sonraki_adim"], sebep_say, ad_satiri, igneler=igneler), "log": log}
    ust = m.s("%d koşu · %d bitti · %d yarım · ölçümde %d koşuyordu" % (ko["toplam"], ko["bitti"], ko["yarim"], ko["kosuyor"]),
              "%d runs · %d done · %d unfinished · %d running when measured" % (ko["toplam"], ko["bitti"], ko["yarim"], ko["kosuyor"]))
    return ('<article class="kr" id="robot-%s" data-robot="%s"><h3>%s</h3><p class="kr-ust">%s <span class="kr-simdi" data-canli-rol="%s"></span></p><dl>'
            % (r["yol"], r["yol"], m.s(r["ad"], r.get("ad_en") or r["ad"]), ust, r["yol"])
            + "".join('<dt data-alan="%s">%s</dt><dd>%s</dd>' % (a, m.s(*ALAN_AD[a]), dd[a]) for a in ALANLAR) + "</dl></article>")


def _n(x):
    return str(x) if isinstance(x, int) else GIZLI


# Onarım 1 B29 (4 Eki, METIN-SONUC §5 c-10): basılı görüntü "Şu an" demez; başlık ölçüm anını söyler, "şu an" ancak canlı nabızla (canli.js).
AY_TAM = [None, "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
AY_EN_TAM = [None, "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
def olcum_basligi(ms, robot_sayisi):
    t = dt.datetime.fromtimestamp(ms / 1000, dt.timezone(dt.timedelta(hours=3)))
    return ("%d %s %d, %s ölçümü: o an koşan işler ve %d kalıcı robot" % (t.day, AY_TAM[t.month], t.year, t.strftime("%H:%M"), robot_sayisi),
            "%s %d, %d, %s measurement: jobs running at that moment and %d permanent robots" % (AY_EN_TAM[t.month], t.day, t.year, t.strftime("%H:%M"), robot_sayisi))


def bolum(m, v, k, kim, igneler=()):
    """/robots bölümü (kadro tepesinin hemen altında): canlı pano + 18 kalıcı robot kartı. Kapılardan geçmezse SayfaDurdu."""
    kl = v["kalici"]
    sebep = {}
    kartlar = "".join(kart(m, r, kl["olcum"], sebep, igneler) for r in kl["robotlar"])
    iz = [i for i in IZ if i in kim]
    h = ('<section class="bolum" id="%s" data-canli-durum="basili">' % KOK_ID   # canli.js bu özniteliği kök öğede tazeler
         + '<h2 class="gozetim">' + m.s(*olcum_basligi(v["pano"]["nabiz"]["gonderim"], kl["robot_sayisi"])) + "</h2>"
         + '<p class="duz">' + m.s(
             "Bu bölümün her sayısının yanında ne zaman ölçüldüğü ve nereden sayıldığı yazar. Sayfa basıldığı anın görüntüsünü taşır; "
             "tarayıcıda canlı akış bağlanırsa sayılar 1 sn'de bir tazelenir ve gecikme ölçülerek yazılır. Akış bağlı değilse “canlı” "
             "yazmaz; son hareketin ne kadar önce olduğunu yazar.",
             "Every number in this section shows when it was measured and where it was counted. The page carries a snapshot from when it "
             "was printed; if the live stream connects in your browser, the numbers refresh every 1 s and the latency is measured and "
             "shown. If the stream is not connected it does not say “live”; it says how long ago the last activity was.")
         + (" " + k(*iz) if iz else "") + "</p>"
         + pano(m, v)
         + '<h3 class="kp-bas">' + m.s("%d kalıcı robot: ne yapar, kaynak izi, ne ölçtü, ne öğrendi, sonraki adım, log" % kl["robot_sayisi"],
                                        "%d permanent robots: what it does, Source Trail, what it measured, what it learned, next step, log" % kl["robot_sayisi"]) + "</h3>"
         + '<p class="aciklama">' + m.s(
             "Kalıcı robot kadronun bir rolüdür; her iş fişi onun bir koşusudur. Metinler robotun kendi kayıtlarından alınır; yol, komut, "
             "kişi ve müşteri adı %s olarak gizlenir, gizlenen parça silinmez, yerinde durur. Ölçüm: %s." % (GIZLI, saat(kl["olcum"])),
             "A permanent robot is a role in the crew; every work order is one of its runs. The texts come from the robot's own records; "
             "paths, commands and person or client names are hidden as %s, the hidden part is not deleted, it stays in place. Measured: %s."
             % (GIZLI, saat(kl["olcum"], True))) + "</p>"
         + '<div class="krl">' + kartlar + "</div>"
         + "</section>")
    bolum_kapisi(h, kl)
    if kl.get("fabrika"):   # §DM: fabrika robot kartları kalıcı bölümün hemen ardından (fabrika_kart.yerlestir ile aynı yer)
        import fabrika_kart as FK
        FK.kapi_sayfa(FK.bolum_html(kl["fabrika"]), kl["fabrika"], "robots")
        h += FK.bolum_html(kl["fabrika"])
    return h


# ——— kapılar ————————————————————————————————————————————————————————————————————————————————————————————————————————————
_PT = re.compile(r'<div class="pt"([^>]*)>([\s\S]*?)</small></div>')
_GUN_YUVA = ("bugun-gun", "arac-gun")


def donuk_damga_kapisi(kutular):
    """Onarım O1 (denetim 30 Eyl: 10 damga YANLIŞ): kutuda canlı değer yuvası varsa ölçüm damgası da canlı yuvalı olmalı (canli.js
    ikisini birlikte yazar); değer canlı, damga basım anında kalan kutu = DUR. kutular: _PT.findall çıktısı."""
    for oz, ic in kutular:
        zaman = re.search(r"<time ([^>]*)>", ic)
        deger = [a for a in re.findall(r'data-canli="([a-z_-]+)"', ic.split("<small>")[0]) if a not in _GUN_YUVA]
        if re.search(r"data-sayac-kutu=", ic):
            deger.append("sayac")
        if not deger:
            continue
        if not zaman or not re.search(r'data-canli="[a-z-]+-olcum"|data-sayac-kutu-an=', zaman.group(1)):
            raise SayfaDurdu("kalici sayfa: donuk damga: değeri canlı (%s) kutunun ölçüm damgası canlı yuvasız. BASILMADI" % deger[0])
    return True


def bolum_kapisi(h, kalici):
    """Kaynaksız sayı 0 · sahte canlılık 0 · 18 kart × 6 alan · maskesiz alan 0. Düşerse SayfaDurdu (BASILMAZ)."""
    kutular = _PT.findall(h)
    if not kutular:
        raise SayfaDurdu("kalici sayfa: pano kutusu yok. BASILMADI")
    for oz, ic in kutular:
        o = re.search(r'data-olcum="(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d)"', oz)
        kk = re.search(r'data-kaynak="([a-z_]+)"', oz)
        if not o or not kk or kk.group(1) not in KAYNAK:
            raise SayfaDurdu("kalici sayfa: kaynaksız sayı (ölçüm anı ya da kaynak kodu yok). BASILMADI")
        if '<time datetime="%s"' % o.group(1) not in ic or KAYNAK[kk.group(1)][0] not in ic:
            raise SayfaDurdu("kalici sayfa: kutuda görünür ölçüm saati ya da kaynak yok. BASILMADI")
    if h.count('<div class="pt"') != len(kutular):
        raise SayfaDurdu("kalici sayfa: kaynaksız sayı (kutu biçim dışı). BASILMADI")
    donuk_damga_kapisi(kutular)
    pano_h = h.split('<div class="krl">')[0]
    if re.search(r"(?i)(?<![a-zçğıöşü])(bugün|today)(?![a-zçğıöşü])", re.sub(r"<[^>]+>", " ", pano_h)):
        raise SayfaDurdu("kalici sayfa: basılı panoda 'bugün': JS'siz okur ertesi gün dünün sayısını 'bugün' okur (onarım O4). BASILMADI")
    cz = re.search(r'<span data-canli="cozunurluk">([^<]*)</span>', h)
    if not cz or cz.group(1).strip():
        raise SayfaDurdu("kalici sayfa: basılı hâl 'akış bağlı değil' ile birlikte çözünürlük yazıyor. BASILMADI")
    for b in re.findall(r"<b[^>]*>([^<]*)</b>", h.split('<div class="krl">')[0]):
        if b != GIZLI and not re.fullmatch(r"[\d.]+", b):
            raise SayfaDurdu("kalici sayfa: pano sayısı biçim dışı: %r. BASILMADI" % b[:20])
    ilk = re.search(r'<span data-canli="durum">([^<]*)</span>', h)
    if not ilk or re.match(r"\s*(canlı|live)(?![a-zçğıöşü])", ilk.group(1), re.I) or 'data-canli-durum="canli"' in h:
        raise SayfaDurdu("kalici sayfa: basılı hâl 'canlı' diyor (sahte canlılık). BASILMADI")
    if re.search(r"animation\s*:\s*[^;]*infinite", h):
        raise SayfaDurdu("kalici sayfa: sonsuz animasyon. BASILMADI")
    arts = re.findall(r'<article class="kr" id="robot-([a-z0-9-]+)"[\s\S]*?</article>', h)
    beklenen = [r["yol"] for r in kalici["robotlar"]]
    if arts != beklenen:
        raise SayfaDurdu("kalici sayfa: kart kümesi %d ≠ %d kalıcı robot. BASILMADI" % (len(arts), len(beklenen)))
    for a in re.findall(r'<article class="kr"[\s\S]*?</article>', h):
        if re.findall(r'<dt data-alan="([a-z_]+)"', a) != list(ALANLAR):
            raise SayfaDurdu("kalici sayfa: kartta altı alan eksik ya da sırası bozuk. BASILMADI")
    gorunur = re.sub(r"<script[\s\S]*?</script>", "", h)
    y = E._YASAK.search(html.unescape(re.sub(r"<[^>]+>", " ", gorunur)))
    if y:
        raise SayfaDurdu("kalici sayfa: maskesiz alan (yasak biçim): %r. BASILMADI" % y.group(0)[:12])
    return True


# ——— CSS + betik ————————————————————————————————————————————————————————————————————————————————————————————————————————
CSS = """
.nabiz{font-size:13.5px;color:var(--soluk);margin-top:12px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#kalici[data-canli-durum="canli"] [data-canli="durum"]{color:var(--iyi);font-weight:600}
.kp{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:14px}
.pt{background:var(--kart);border-radius:16px;padding:12px 14px;box-shadow:var(--golge);min-width:0;display:flex;flex-direction:column;gap:4px}
.pt b{font-family:var(--serif);font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.pt span{font-size:13.5px;line-height:1.4}
.pt .pt-ek{font-variant-numeric:tabular-nums;color:var(--murekkep)}
.pt small,.kr small{display:block;font-size:12px;color:var(--soluk);line-height:1.4;margin-top:4px}
.kp .pt:has(.pt-tanim){grid-column:span 2}
.kp-bas{font-family:var(--sans);font-size:16px;font-weight:600;margin-top:22px}
.kosan-liste{list-style:none;margin:8px 0 0;padding:0;font-size:14px;line-height:1.5;display:grid;gap:2px}
.krl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:12px;margin-top:14px}
.kr{background:var(--kart);border-radius:20px;padding:14px 16px;box-shadow:var(--golge);min-width:0}
.kr h3{font-family:var(--sans);font-size:16.5px;font-weight:600;margin:0}
.kr-ust{font-size:13px;color:var(--soluk);margin-top:4px;font-variant-numeric:tabular-nums}
.kr-simdi{color:var(--vurgu-metin);font-weight:600}
.kr dl{margin:6px 0 0}
.kr dt{font-size:12.5px;font-weight:600;letter-spacing:.02em;color:var(--soluk);margin-top:10px}
.kr dd{margin:2px 0 0;font-size:14.5px;line-height:1.5;overflow-wrap:anywhere}
.kr dd a{color:var(--murekkep);font-weight:600;text-underline-offset:2px}
"""
import fabrika_kart as _FK   # noqa: E402  §DM/§DN: fabrika kart bileşeninin CSS'i kur_r sayfa başına (bölümde <style> yok; kapılar stil metnini tarar)
CSS = CSS + "\n" + _FK.bolum_css()

_YORUM = re.compile(r"(\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')|/\*[\s\S]*?\*/|//[^\n]*")


def _yorumsuz(js):
    """Yorumlar sayfaya gitmez (iç dosya adı · taşıma adı yorumda kalır; test/robot-hareket: JS yorumunda iç ad 0)."""
    return "\n".join(l.rstrip() for l in _YORUM.sub(lambda m: m.group(1) or "", js).splitlines() if l.strip())


def js(v):
    """canli.js (yorumsuz) + basılı pano (ilk okuma; yalnız sayı ve sabit kod, gozcu.nabiz_kapisi'nden geçmiş) + başlatıcı:
    aynı kökenden 1 sn yoklama, yalnız görünür sekmede."""
    canli = _yorumsuz((_BURASI / "canli" / "canli.js").read_text(encoding="utf-8"))
    bas = """
/* Kalıcı robotlar · canlı pano: basılı görüntüyle açılır, görünür sekmede 1 sn'de bir aynı kökenden yoklar. */
(function () {
  var kok = document.getElementById('%s'), C = window.ReclaCanli;
  if (!kok || !C) return;
  var ilk = %s;
  C.bagla({ kok: kok, yoklama: '%s', ilk: ilk, dilAl: function () { return document.documentElement.lang === 'en' ? 1 : 0; } });
})();
""" % (KOK_ID, json.dumps(v["pano"]["nabiz"], ensure_ascii=False, separators=(",", ":")), CANLI_ADRES)
    return canli + "\n" + bas.strip()


# ——— /robots/<rol>/log ————————————————————————————————————————————————————————————————————————————————————————————————————
def _adim_ozet(m, a):
    return m.s("%d adım · %d okundu · %d yapıldı · %d başarısız · %d üretildi · %d ölçüldü · %d devredildi"
               % (a["toplam"], a["okunan"], a["yapilan"], a["basarisiz"], a["uretilen"], a["olculen"], a["devredilen"]),
               "%d steps · %d read · %d done · %d failed · %d produced · %d measured · %d delegated"
               % (a["toplam"], a["okunan"], a["yapilan"], a["basarisiz"], a["uretilen"], a["olculen"], a["devredilen"]))


def _et(m, tr, en):
    """Tekrarlanan sabit etiket: aynı (tr, en) aynı i18n anahtarını paylaşır (binlerce log satırında sözlük şişmez)."""
    ob = m.__dict__.setdefault("_etiket", {})
    if (tr, en) not in ob:
        ob[(tr, en)] = m.s(tr, en)
    return ob[(tr, en)]


def _zaman(an, metin, gomulu):
    """Gömülü bölümde (kur_log günlüğü) <time> yok: o sayfanın "son satırı" ölçüsü yalnız kendi günlüğünün <time> öğelerinden
    okunur (robot-hareket D4 · sayi-esligi damgası); kalıcı koşu saatleri ona karışmaz (29 Eyl ölçüldü)."""
    return ('<span class="zaman" data-zaman="%s">%s</span>' if gomulu else '<time datetime="%s">%s</time>') % (an, metin)


def _log_satir(m, l, gomulu=False):
    s = " ".join(_et(m, *HS.SINIF_AD[x]) for x in (l.get("s") or []) if x in HS.SINIF_AD)
    r = (' <i class="ret">' + _et(m, *RET_AD[l["r"]]) + "</i>") if l.get("r") in RET_AD else ""
    return ('<li>%s<span class="tur">%s</span><span class="ek">%s%s</span></li>'
            % (_zaman(iso(l["z"]), _an(l["z"]).strftime("%H:%M:%S"), gomulu), _et(m, *ADIM_AD.get(l["t"], ADIM_AD["diger"])), s, r))


# Günlükte robot SAYISI yalnız kadro envanterinden basılır (test/sayi-esligi 7. kapı: "N robot" = envanter): iş fişi başlığındaki
# rakamlı ya da yazıyla robot sayısı ("18 robot", "üç robot") ████ olur (29 Eyl: bu fişin başlığı site günlüğünde kapıya takıldı).
_ROBOT_SAYI = re.compile(r"(?<![\w.,])(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?=[\s-]*[Rr][Oo][Bb][Oo][Tt])")   # "6. Robot" ad, sayı değil
_ROBOT_YAZI = re.compile(r"(?<![a-z])(?:iki|uc|dort|bes|alti|yedi|sekiz|dokuz|two|three|four|five|six|seven|eight|nine|ten)(?=[\s-]+robot)")


def robot_sayisi_maske(metin):
    if not metin:
        return metin, 0
    aralik = [x.span() for x in _ROBOT_SAYI.finditer(metin)] + [x.span() for x in _ROBOT_YAZI.finditer(_hizali(metin))]
    for a, b in sorted(aralik, reverse=True):
        metin = metin[:a] + GIZLI + metin[b:]
    return metin, len(aralik)


# İş ortağı/işletme SAYISI da günlükte yalnız kaynaklı basılır (sayi_iddia_kapisi: "<sayı> müşteri|işletme|client|customer|business"
# kaynaksızsa RET). Fiş başlığı kaynak değildir: "11 müşterinin her biri…" (28-OLAY O96, 2 Eki) /robots/moneyin/log'da RET 1 verdi.
# Sayı + niteleyici + ad birlikte ████ olur (cümle sayısız kalır; "müşteri" sözcüğü de gider: hafıza musteri-kelimesi-yok).
_ORTAK_SAYI = re.compile(r"(?<![\w.,/:#§-])(?:\d{1,3}(?:[.,]\d{3})+|\d+|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|two|three|four|five|"
                         r"six|seven|eight|nine|ten)[ \t\xa0]+(?:(?:dis|aktif|odeyen|gercek|yeni|farkli|is)[ \t\xa0]+)?"
                         r"(?:musteri|isletme|ortag|client|customer|business)\w*")


def ortak_sayisi_maske(metin):
    """Başlıktaki rakamlı ya da yazıyla iş ortağı/işletme sayısı ("11 müşterinin", "iki müşteri", "9 iş ortağı") → ████.
    Katlanmış metinde aranır (E.katla uzunluk korur), konumlar özgün metne uygulanır. "Business Mastery" gibi ad sayısız: dokunulmaz."""
    if not metin:
        return metin, 0
    aralik = [x.span() for x in _ORTAK_SAYI.finditer(_hizali(metin))]
    for a, b in sorted(aralik, reverse=True):
        metin = metin[:a] + GIZLI + metin[b:]
    return metin, len(aralik)


def kosu_html(m, x, sebep_say, igneler=(), gomulu=False):
    baslik, n = yayin(x["baslik"]) if x.get("baslik") else (None, 0)
    # 5 Eki (#139 4. tur ◐, şef da92227b): başlıkta alt dize maskesi (igne_maske + günlüğün bütün iğneleri) 8/8 sıradan kelimeyi
    # gizliyordu ("önizleme" · "Üretim" · "Lead"). Kart ve JSON ile aynı TEK AD KURALI (kur_log.ad_maske; igneler = ad_kumesi()).
    if baslik and igneler:
        import kur_log
        baslik, n2 = kur_log.ad_maske(baslik, igneler, GIZLI)
    else:
        n2 = 0
    baslik, n3 = robot_sayisi_maske(baslik)
    baslik, n4 = ortak_sayisi_maske(baslik)
    sebep_say["ortak_sayisi"] = sebep_say.get("ortak_sayisi", 0) + n4
    sebep_say["robot_sayisi"] = sebep_say.get("robot_sayisi", 0) + n3
    sebep_say["yayin"] = sebep_say.get("yayin", 0) + n
    sebep_say["igne"] = sebep_say.get("igne", 0) + n2
    kan = x["kanit"]
    pr = x.get("pr") or []
    ek = [m.s("durum (ölçümde): %s" % DURUM_AD[x["durum"]][0], "status (when measured): %s" % DURUM_AD[x["durum"]][1]),
          m.s("sonuç raporu %s" % ("var" if kan["sonuc"] else "yok"), "result report %s" % ("yes" if kan["sonuc"] else "no")),
          m.s("döküm %s" % ("var" if kan["dokum"] else "yok"), "transcript %s" % ("yes" if kan["dokum"] else "no")),
          m.s("defterde %d satır" % (x["kaynak"]["defter"] or 0), "%d ledger lines" % (x["kaynak"]["defter"] or 0)),
          m.s("PR %d · commit %d · push %d" % (len(pr), x.get("commit") or 0, x.get("push") or 0),
              "PR %d · commit %d · push %d" % (len(pr), x.get("commit") or 0, x.get("push") or 0))]
    asis = "".join("<li>" + m.s("asistan %d · %s · %s" % (a["no"], _TUR_AD.get(a["tur"], ("", ""))[0], DURUM_AD[a["durum"]][0]),
                                "assistant %d · %s · %s" % (a["no"], _TUR_AD.get(a["tur"], ("", ""))[1], DURUM_AD[a["durum"]][1]))
                   + " · " + _adim_ozet(m, a["adim"]) + "</li>" for a in x.get("asistan") or [])
    satirlar = "".join(_log_satir(m, l, gomulu) for l in x.get("log") or [])
    return ('<details class="kkosu" id="kosu-%d"><summary><b>#%d</b> <span lang="tr">%s</span> · %s</summary>'
            % (x["no"], x["no"], _e(baslik) if baslik else GIZLI,
               _zaman(iso(x.get("baslangic") or x.get("tarih")), saat(x.get("baslangic") or x.get("tarih")), gomulu))
            + '<p class="kosu-ek">' + " · ".join(ek) + "</p>"
            + ('<p class="kosu-ek">' + _adim_ozet(m, x["adim"]) + "</p>" if x.get("adim") else "")
            + ('<ul class="asistan-liste">' + asis + "</ul>" if asis else "")
            + ('<ul class="log-liste">' + satirlar + "</ul>" if satirlar else "")
            + "</details>")


def log_bolumu(m, kd, rob, igneler=(), gomulu=False):
    """Bir kalıcı robotun bütün koşuları (en yeni üstte): başlık (maskeli) · durum · kanıt · adım sayımı · asistanlar · adım adım log."""
    sebep = {}
    ks = sorted(kd["kosular"], key=lambda x: x["no"], reverse=True)
    govde = "".join(kosu_html(m, x, sebep, igneler, gomulu) for x in ks) or ('<p class="duz">' + m.s("Henüz koşusu yok.", "No runs yet.") + "</p>")
    return ('<section class="bolum" id="kalici-kosular"><h2 class="gozetim">'
            + m.s("%s · %d koşu (kalıcı robot kaydı)" % (rob["ad"], len(ks)), "%s · %d runs (permanent robot record)" % (rob.get("ad_en") or rob["ad"], len(ks)))
            + "</h2>"
            + '<p class="aciklama">' + m.s(
                "Her satır bir adımdır: saat, adım türü ve ne olduğu (okunan, yapılan, üretilen, reddedilen…). Komut, dosya yolu ve içerik "
                "basılmaz; gizlenen adım silinmez, sayılır. Ölçüm: %s. Ham kayıt: " % saat(kd["olcum"]),
                "Every row is a step: time, step type and what it was (read, done, produced, refused…). Commands, file paths and contents "
                "are not printed; a hidden step is not deleted, it is counted. Measured: %s. Raw record: " % saat(kd["olcum"], True))
            + '<a href="/robots/%s/kosular.json">JSON</a></p>' % rob["yol"]
            + govde + "</section>")


LOG_EK_CSS = """
.kkosu{background:var(--kart);border-radius:18px;box-shadow:var(--golge);padding:10px 14px;margin-top:10px}
.kkosu summary{cursor:pointer;font-size:14.5px;line-height:1.45;overflow-wrap:anywhere}
.kkosu summary time,.kkosu summary .zaman{font-family:var(--mono);font-size:12.5px;color:var(--soluk)}
.kkosu .log-liste .zaman{font-family:var(--mono);font-size:12.5px;color:var(--soluk);font-variant-numeric:tabular-nums;white-space:nowrap}
.kosu-ek{font-size:13px;color:var(--soluk);margin-top:6px;overflow-wrap:anywhere}
.asistan-liste{font-size:13px;color:var(--soluk);margin:6px 0 0;padding-left:18px}
.kkosu .log-liste{margin-top:8px;padding:2px 12px;box-shadow:none;border:1px solid var(--cizgi)}
.kkosu .log-liste > li{padding:6px 0}
.kkosu .log-liste .ek{grid-column:auto}
.kkosu .ret{font-style:normal;color:var(--vurgu-metin)}
"""


# ——— günlük sayfası (kur_log'un günlüğü olmayan roller) ————————————————————————————————————————————————————————————————————
SITE_KOK = "https://recla.app"
_BASLIK_EK = ("adım adım kayıt", "her adımı kayıtlı", "koşuları ve adımları", "bütün koşuları, adım adım kayıtlı",
              "bütün koşuları ve her adımı, kayıttan")


def _baslik(ad, n):
    for ek in _BASLIK_EK:
        t = "%s · %d koşu, %s · Recla" % (ad, n, ek)
        if 50 <= len(t) <= 60:
            return t
    raise SayfaDurdu("kalici günlük: %s başlığı 50-60 aralığına sığmadı. BASILMADI" % ad)


def _aciklama(ad, n):
    govde = ("Recla'nın %s adlı kalıcı robotunun %d koşusu: saat, adım türü, sonuç raporu ve asistan robotları. Yol, komut ve kişi "
             "adı basılmaz." % (ad, n))
    for ek in ("", " Kayıttan.", " Kayıttan basıldı.", " Ölçülerek basıldı.", " Her satır kayıttan basıldı."):
        for kisa in (govde, govde.replace("Recla'nın ", ""), govde.replace(" ve asistan robotları", "")):
            d = kisa + ek
            if 150 <= len(d) <= 160:
                return d
    raise SayfaDurdu("kalici günlük: %s açıklaması 150-160 aralığına sığmadı. BASILMADI" % ad)


def _log_metin_kapisi(ad, doc, m):
    """Günlük beyaz listesi (kur_log.YASAK_EK · SHA · em dash) + iç bağlantı kümesi. Serbest metin kalici maskesinden geçmiş başlıktır."""
    import kur_log as L
    metin = L._metin(doc, m).replace("recla.app", " ")
    for rx in (L.YASAK_EK, L.SHA):
        x = rx.search(metin)
        if x:
            raise SayfaDurdu("kalici günlük %s: beyaz liste dışı iz: %s. BASILMADI" % (ad, L.maske(x.group(0))))
    if "—" in metin:
        raise SayfaDurdu("kalici günlük %s: em dash. BASILMADI" % ad)
    govde = doc.split('<main class="sayfa">', 1)[-1].split("</main>", 1)[0]
    govde = re.sub(r"<header\b.*?</header>", "", govde, flags=re.S)   # tek tam: ortak site menüsü (R2 · GEO · The Run Keyboard) sayfa metni değil
    izinli = {"/", "/app", "/robots", "/kvkk", "/iletisim", "/robots/%s/kosular.json" % ad, "/robots#robot-%s" % ad}   # /app: R2 menü girişi (kur_ortak giris)
    dis = [h for h in re.findall(r'href="([^"]*)"', govde) if h not in izinli]
    if dis:
        raise SayfaDurdu("kalici günlük %s: izinsiz bağlantı: %s. BASILMADI" % (ad, dis[0][:40]))
    return True


def log_sayfasi(v, rob):
    import kur_ortak as O
    import kur_log as L
    ad = rob["yol"]
    kd = kosular(v["depo"], ad)
    if kd.get("robot") != rob["anahtar"]:
        raise SayfaDurdu("kalici günlük: %s kosular.json başka robotun. BASILMADI" % ad)
    m = O.Metin()
    S = m.s
    n = len(kd["kosular"])
    title, desc = _baslik(rob["ad"], n), _aciklama(rob["ad"], n)
    O.uzunluk_kapisi(title, desc, "robots/%s/log/index.html" % ad)
    url = SITE_KOK + "/robots/%s/log" % ad
    esc = lambda x: html.escape(x, quote=True)
    say = {d: sum(1 for x in kd["kosular"] if x["durum"] == d) for d in DURUM_AD}
    iz = ('<nav class="iz" aria-label="Konum"><a href="/">recla.app</a><span aria-hidden="true">›</span>'
          '<a href="/robots">' + S("robotlar", "robots") + '</a><span aria-hidden="true">›</span>'
          '<a href="/robots#robot-%s">' % ad + S(rob["ad"], rob.get("ad_en") or rob["ad"]) + '</a><span aria-hidden="true">›</span>'
          '<span aria-current="page">' + S("koşu günlüğü", "run log") + "</span></nav>")
    govde = ('<section class="bolum log-bas"><h1>' + S("%s · koşu günlüğü" % rob["ad"], "%s · run log" % (rob.get("ad_en") or rob["ad"])) + "</h1>"
             '<p class="duz">' + S("Bu robotun bütün koşuları, en yenisi üstte. Her koşu bir iş fişidir; altında adım adım ne yaptığı yazar.",
                                   "Every run of this robot, newest first. Each run is one work order; under it, what it did step by step.")
             + " " + O.k(*IZ) + "</p>"
             '<div class="log-sayi"><span>' + S("%d koşu · %d bitti · %d yarım · ölçümde %d koşuyordu · %d beklemede"
                                                % (n, say["bitti"], say["yarim"], say["kosuyor"], say["beklemede"]),
                                                "%d runs · %d done · %d unfinished · %d running when measured · %d waiting"
                                                % (n, say["bitti"], say["yarim"], say["kosuyor"], say["beklemede"]))
             + '</span><span>' + S("ölçüm %s" % saat(kd["olcum"]), "measured %s" % saat(kd["olcum"], True)) + "</span></div></section>"
             + log_bolumu(m, kd, rob)
             # Kaynak izi lejantı: çipli her sayfada ipucunun anlamı (kur_log ile aynı cümle, ipucu kapısı birebir ister)
             + '<section class="bolum log-not"><p class="duz">' + S(O.LEJANT_TR + " " + O.IZ_NASIL_TR, O.LEJANT_EN + " " + O.IZ_NASIL_EN)
             + " " + O.k("SJ9l98kf") + "</p></section>"
             + '<p class="imza">Recla · hello@recla.app · <a href="/kvkk">KVKK</a> · <a href="/iletisim">'
             + S("İletişim", "Contact") + "</a><br>" + O.kunye() + "</p>")
    sayfa_dugumu = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
                    "inLanguage": "tr", "isPartOf": {"@id": SITE_KOK + "/#site"}, "about": {"@id": SITE_KOK + "/#kurum"},
                    "breadcrumb": {"@id": url + "#iz"}}
    iz_ld = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Recla", "item": SITE_KOK + "/"},
        {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": SITE_KOK + "/robots"},
        {"@type": "ListItem", "position": 3, "name": rob["ad"], "item": url}]}
    doc = (O.meta(url, "noindex" if "/robots/%s/log" % ad in _cekilen() else "index,follow", esc(title), esc(desc), esc(title)) + O.kafa(esc(title), esc(desc), L.LOG_CSS + LOG_EK_CSS)
           + O.ld(sayfa=sayfa_dugumu, ekstra=[iz_ld]) + "</head><body>" + O.JS_ISARET + O.dil_ui()
           + '<main class="sayfa">' + O.ust(m) + iz + govde + "</main>"
           + O.kuyruk(m, "", canli=False, kutu=False) + "</body></html>")
    yer = "robots/%s/log/index.html" % ad
    doc, _ = O.sayfa_ayikla(doc, yer)
    O.css_kapisi(doc, yer); O.hareket_kapisi(doc, yer); O.cip_kapisi(doc, yer); O.kunye_kapisi(doc, yer); O.terim_kapisi(doc, yer)
    _log_metin_kapisi(ad, doc, m)
    if doc.count("<h1") != 1:
        raise SayfaDurdu("kalici günlük %s: h1 sayısı %d. BASILMADI" % (ad, doc.count("<h1")))
    return doc


def _cekilen():
    """X K10 yayından çekilen adresler (tek kaynak: tools/kur/kur_pb_v2_site.py YAYINDAN_CEKILEN)."""
    sys.path.insert(0, str(DEPO / "tools" / "kur"))
    import kur_pb_v2_site as _p
    return _p.YAYINDAN_CEKILEN


def kur_log_adlari():
    """kur_log'un kendi günlüğünü bastığı adlar: bu adların kalıcı robot kaydı o sayfaya bölüm olarak girer (log_bolumu)."""
    import kur_log as L
    return set(L.ADLAR)


def bas_loglar(depo=None, yaz=True):
    """Kalıcı robotların günlüğü: kur_log'un basmadığı her rol için ayrı sayfa. Hepsi kapıdan geçerse yazılır (yarım basım yok)."""
    v = veri(depo)
    ortak = kur_log_adlari()
    hazir = [(r["yol"], log_sayfasi(v, r)) for r in v["kalici"]["robotlar"] if r["yol"] not in ortak]
    if yaz:
        for ad, doc in hazir:
            rel = "robots/%s/log/index.html" % ad
            # KA22: depo kökünde eski günlük sayfası old/ (canlı magician sayfası site_log.py ile bu basımdan beslenir; ezilmez)
            y = K22.yol(pathlib.Path(v["depo"]), rel) if pathlib.Path(v["depo"]).resolve() == pathlib.Path(DEPO).resolve() else pathlib.Path(v["depo"]) / rel
            y.parent.mkdir(parents=True, exist_ok=True)
            y.write_text(doc, encoding="utf-8")
            print("%-36s %8d bayt · koşu %3d" % ("robots/%s/log/index.html" % ad, len(doc), doc.count('<details class="kkosu"')))
    return hazir


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["--log"]:
        bas_loglar()
    elif a[:1] == ["--sina"]:
        import sayfa_test
        sys.exit(sayfa_test.main())
    else:
        raise SystemExit("kullanım: python3 tools/robot/sayfa.py --log | --sina")
