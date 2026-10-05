# -*- coding: utf-8 -*-
"""Supervise pilot paneli · recla.app/supervise/p-<kod> (portal robotu · 29 Eyl 2026 · fiş 20260929-2150).

    python3 tools/kur/kur_pilot_panel.py              # api/supervise-panel.js basar (RECLA_HEDEF, varsayılan depo)
    python3 tools/kur/kur_pilot_panel.py --sina       # kapıları kırmızı + yeşil örnekle sınar, yazmaz
    python3 tools/kur/kur_pilot_panel.py --kod-uret   # kasada kod yoksa üretir (değer basılmaz)
    python3 tools/kur/kur_pilot_panel.py --kod-yenile # kodu yeniler: eskisi kasada <ad>.onceki-<zaman> kalır; ardından basım şart
    python3 tools/kur/kur_pilot_panel.py --ac <kök adres>      # paneli tarayıcıda açar (kod ve adres basılmaz)
    python3 tools/kur/kur_pilot_panel.py --yokla <kök adres>   # yeni kod 200 · uydurma kod 404 · önceki kod 404 (yalnız durum kodu basılır)

Kaynak: 24 Eyl taslağı (artifact JpB5d4vv, kullanıcı 29 Eyl 21:48 "canlıya almamız ve canlıya alırken güçlendirip düzeltmemiz").
Taslaktan farkı (fiş İŞ 2 a-g):
  a) sayılar bugünkü kesitlerden: tools/kur/pilot-panel/sayac-*.json (pilot_panel_sayac.py) · site-*.json (pilot_panel_site.py) ·
     erisim-*.json; her sayının yanında ölçüm anı. Her sayı o ölçüm anına bağlıdır (denetçi 30 Eyl E1): basımda disk AYNI KESİMLE
     yeniden sayılır (kayıt zamanı ≤ ölçüm anı); kesimden sonra kayda giren koşu ya da hüküm sayıyı değiştirmez, kapıyı kırmaz.
     Tutmuyorsa kesimden önceki kayıt ya da tanım değişmiştir: BASILMAZ (bayat sayı). Bayatlık sayının kaymasıyla değil ölçüm
     anının yaşıyla ölçülür: yaşı YAS_ESIK_SAAT'i geçen kesitle depoya yeni basım yapılmaz (bayat ölçüm). Tanım sayfada yazar.
  b) TASLAK bandı ve devre dışı düğme yok. Onay yolu e-posta: hello@recla.app (gelen kutusuna teslim ölçüldü, erisim-*.json).
  c) Sayfa statik dosya DEĞİL: api/supervise-panel.js içine gömülür. Yalnız doğru kodla 200; öbür her istek 404, içerik yok.
     Kod depoda yok (kasa: supervise-panel-kod, ya da ortam SUPERVISE_PANEL_KOD); depoda yalnız SHA-256 özeti. noindex +
     X-Robots-Tag + no-referrer. Gizli bağlantı yetki sayılmaz (ders scUvUjUp:32): sayfa bunu kendisi söyler; hesapla giriş 2. aşama.
     Müşteri kartındaki ad ve e-postalar YALNIZ kapı için okunur, basılmaz.
  d) 'ücretsiz' · 'hediye' · 'bedava' · sıfır fiyat 0 (kullanıcı 29 Eyl 19:11 "ucretsiz yok artik"; panel ücret söylemez).
  e) iç unvan (k59_metin.ICI_UNVAN + 'şef') ve eski ad (isim_gocu) 0: haritadaki şef kutusu → 'Recla · lider robot'.
  f) ders çipleri basımda ham Masters dosyasında satırıyla yeniden doğrulanır (cipler.json); doğrulanmayan çip BASILMAZ.
  g) tasarım: taslağın kendi tipi (kullanıcının gördüğü), açık/koyu, 375 ve 1280'de taşma 0 (tarayıcıda ölçülür).
Neden ayrı dosya: supervise/ altına yeni klasör supervise --kilit ve defter testlerini kırar (kur_musteri.py:6201 yalnız pilot/
muaf); sayfa api/ işlevinde durduğu için supervise/ ağacı bayt aynı kalır.
"""
import datetime
import hashlib
import html
import json
import os
import pathlib
import re
import secrets
import sys
import urllib.parse

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_musteri as km  # noqa: E402  (KOK · DEPO · HEDEF · katla)
from kur_musteri import OlcumDurdu, KapiKaldi, katla  # noqa: E402
import pilot_panel_sayac as ps  # noqa: E402
import k59_metin  # noqa: E402
import isim_gocu  # noqa: E402
import ders_cozucu as DC  # noqa: E402

PP = pathlib.Path(__file__).resolve().parent / "pilot-panel"
CIKTI = pathlib.Path("api") / "supervise-panel.js"
KASA = pathlib.Path(os.environ.get("RECLA_KASA") or (pathlib.Path.home() / "Documents" / "Recla" / "Recla"))
KASA_AD = "supervise-panel-kod.txt"
ORTAM = "SUPERVISE_PANEL_KOD"
MASTERS = km.KOK / "Masters"
ONAY = "hello@recla.app"
AY = ["", "Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
KART_KOD = {1: "SPV-1", 2: "SPV-2", 3: "SPV-3"}
BOLUM = 7   # harita · kartlar · önizleme · ders sınırı · yorum yolu · işlem geçmişi · ölçülemeyenler
O = '<span class="olcmedi">████</span>'


# ——— kod (kasa) —————————————————————————————————————————————————————————————————————————————————
def kod():
    k = os.environ.get(ORTAM, "").strip()
    if not k and (KASA / KASA_AD).is_file():
        k = (KASA / KASA_AD).read_text(encoding="utf-8").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{24,64}", k or ""):
        raise OlcumDurdu("gizli kod yok ya da biçimsiz (kasa %s ya da ortam %s); kodsuz basım yapılmaz" % (KASA_AD, ORTAM))
    return k


def kod_uret():
    p = KASA / KASA_AD
    if p.is_file():
        print("kasada zaten var: %s (uzunluk %d). Yeni kod ÜRETİLMEDİ." % (KASA_AD, len(p.read_text().strip())))
        return
    t = secrets.token_urlsafe(24)
    p.write_text(t + "\n", encoding="utf-8")
    os.chmod(str(p), 0o600)
    print("kasaya yazıldı: %s (uzunluk %d; değer basılmaz)" % (KASA_AD, len(t)))


def kod_yenile():
    """Kodu yeniler. Eski dosya kasada '<ad>.onceki-<zaman>' adıyla kalır; yeni kod YALNIZ kasaya yazılır. Kod ve türevi (özet,
    parça, kodlu adres) basılmaz. Ardından basım şart: yeni özet depoya yalnız basımla girer."""
    if not KASA.is_dir():
        raise OlcumDurdu("kasa klasörü yok; kod yenilenmedi")
    if os.environ.get(ORTAM, "").strip():
        raise OlcumDurdu("ortamda %s var: basım onu okur, kasadaki yeni kodu değil; ortamı boşaltıp yeniden deneyin" % ORTAM)
    p = KASA / KASA_AD
    onceki = "önceki kod yoktu"
    if p.is_file():
        y = KASA / ("%s.onceki-%s" % (KASA_AD, datetime.datetime.now().strftime("%Y%m%d%H%M%S")))
        if y.exists():
            raise OlcumDurdu("yedek adı dolu (%s); kod yenilenmedi" % y.name)
        os.rename(str(p), str(y))
        os.chmod(str(y), 0o600)
        onceki = "önceki kod kasada %s" % y.name
    t = secrets.token_urlsafe(32)
    with os.fdopen(os.open(str(p), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="utf-8") as f:
        f.write(t + "\n")
    print("kod yenilendi: kasada %s (uzunluk %d; değer basılmaz) · %s · şimdi basım: python3 tools/kur/kur_pilot_panel.py" % (KASA_AD, len(t), onceki))


# ——— paneli açma ve erişim kapısını yoklama (kod yalnız Recla'nın kendi adreslerine gider; adres ve kod basılmaz) ————————————
ALAN = re.compile(r"recla\.app|recla-[a-z0-9-]+-uzayzihin\.vercel\.app")


def panel_adresi(kok, k):
    u = urllib.parse.urlsplit(kok)
    if u.scheme != "https" or u.path not in ("", "/") or u.query or u.fragment or not ALAN.fullmatch(u.netloc):
        raise OlcumDurdu("kök adres https://recla.app ya da Recla'nın Vercel önizleme adresi olmalı (yol ve sorgu yazılmaz)")
    return "https://%s/supervise/p-%s" % (u.netloc, k)


def ac(kok):
    import webbrowser
    webbrowser.open(panel_adresi(kok, kod()))
    print("panel tarayıcıda açıldı: %s (adres ve kod basılmaz)" % urllib.parse.urlsplit(kok).netloc)


def yokla(kok):
    """Erişim kapısını ölçer: yeni kod 200 ve sayfa depodakiyle bayt aynı · uydurma kod 404 · önceki kod 404. Yalnız sıra adı,
    durum kodu ve bayt sayısı basılır. Olumsuz örnek gerçek koddan türetilmez (uydurma dizge)."""
    import urllib.error
    import urllib.request

    def iste(k):
        try:
            r = urllib.request.urlopen(urllib.request.Request(panel_adresi(kok, k), headers={"User-Agent": "recla-panel-yokla"}), timeout=30)
            return r.status, r.read(), {a.lower(): b for a, b in r.headers.items()}
        except urllib.error.HTTPError as x:
            return x.code, x.read(), {a.lower(): b for a, b in x.headers.items()}
        except Exception as x:   # ileti adresi taşıyabilir: yalnız hata sınıfı
            return type(x).__name__, b"", {}
    js = (km.DEPO / CIKTI).read_text(encoding="utf-8")
    sayfa = json.loads(re.search(r"^const SAYFA = (.*);$", js, re.M).group(1)).encode("utf-8")
    sira = [("yeni kod", kod(), 200), ("uydurma kod", secrets.token_urlsafe(32), 404)]
    eski = sorted(KASA.glob(KASA_AD + ".onceki-*"))
    if eski:
        sira.append(("önceki kod", eski[-1].read_text(encoding="utf-8").strip(), 404))
    kaldi = 0
    for ad, k, beklenen in sira:
        durum, govde, bas_ = iste(k)
        if beklenen == 200:
            ek = "%d bayt · depodaki sayfayla bayt aynı: %s · noindex %s · no-referrer %s · no-store %s" % (
                len(govde), "evet" if govde == sayfa else "HAYIR", "evet" if "noindex" in bas_.get("x-robots-tag", "") else "HAYIR",
                "evet" if bas_.get("referrer-policy") == "no-referrer" else "HAYIR", "evet" if "no-store" in bas_.get("cache-control", "") else "HAYIR")
            tamam = durum == 200 and "HAYIR" not in ek
        else:
            icerik = b"Supervise i\xc3\xa7in yap\xc4\xb1lan" in govde
            ek = "gövdede panel içeriği %s" % ("VAR" if icerik else "yok")
            tamam = durum == beklenen and not icerik
        kaldi += 0 if tamam else 1
        print("%s: %s (beklenen %d) · %s%s" % (ad, durum, beklenen, ek, "" if tamam else " · KALDI"))
    print("kur_pilot_panel --yokla %s: %d/%d tuttu" % (urllib.parse.urlsplit(kok).netloc, len(sira) - kaldi, len(sira)))
    if kaldi:
        raise SystemExit(1)


# ——— okuma ——————————————————————————————————————————————————————————————————————————————————————
def son(desen):
    l = sorted(PP.glob(desen))
    if not l:
        raise OlcumDurdu("kesit yok: tools/kur/pilot-panel/%s" % desen)
    return l[-1]


def jsn(p):
    return json.loads(p.read_text(encoding="utf-8"))


TR = datetime.timezone(datetime.timedelta(hours=3))


def ani(iso):
    d = datetime.datetime.fromisoformat(iso)
    d = d.astimezone(TR) if d.tzinfo else d   # UTC damgalı kaynak (canlı sayaç) Türkiye saatine
    return "%d %s %s" % (d.day, AY[d.month], d.strftime("%H:%M"))


def kisisel():
    """Müşteri kartındaki kişi adları ve e-postalar (yalnız kapı için; basılmaz, dosyaya yazılmaz)."""
    t = ps.MUSTERI.read_text(encoding="utf-8")
    adlar = {ps.AD}
    for rx in (r'"([A-ZÇĞİÖŞÜ][a-zçğıöşü]+) Hoca"', r"\| Şirketin sahibi \| ([A-ZÇĞİÖŞÜ][a-zçğıöşü]+) Han", r'\| GitHub kişisi \| "([a-zçğıöşü]+)"',
               r"Recla \(([A-ZÇĞİÖŞÜ][a-zçğıöşü]+(?: [A-ZÇĞİÖŞÜ][a-zçğıöşü]+)+)\)", r"`([A-Za-z]+-Company)/"):
        for m in re.finditer(rx, t):
            adlar.update(m.group(1).split())
    posta = set(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", t)) - {ONAY}
    if len(adlar) < 4 or not posta:
        raise OlcumDurdu("müşteri kartından kişisel alanlar okunamadı (kapısız basım yapılmaz)")
    return {"ad": sorted(adlar), "posta": sorted(posta)}


def cip_dogrula(cip):
    """cipler.json'daki her söz ham Masters dosyasında satırında mı (grep -F birebir; OCR ' / ' = satır sonu; sarılı satır ±1)."""
    kalan = []
    for key, s in cip["soz"].items():
        try:   # tek çözücü: kimlik (anahtarın '|' öncesi) → canlı yol, yoksa 00-SITEDEN-KALKAN
            p, _ = DC.coz_dosya(key.split("|")[0], s["yol"], MASTERS)
        except DC.CozucuHata as h:
            kalan.append("%s: ham dosya yok (%s)" % (key, h))
            continue
        if not p.is_file():
            kalan.append("%s: ham dosya yok" % key)
            continue
        sat = p.read_text(encoding="utf-8", errors="replace").splitlines()
        i = s["satir"] - 1
        pencere = sat[max(0, i - 1): i + 2]
        if p.suffix == ".jsonl":
            pencere = [json.loads(x).get("metin") or json.loads(x).get("text") or x if x.strip().startswith("{") else x for x in pencere]
        duz = lambda x: re.sub(r"\s+", " ", str(x).replace(" / ", " ")).strip()
        hedef = duz(s["cumle"])
        if hedef not in duz(" ".join(str(x) for x in pencere)):
            kalan.append("%s: cümle hamda satırında yok" % key)
    return kalan


SAYILAN = ("kosu", "arac", "dakika", "hukum", "red")
YAS_ESIK_SAAT = 24   # [TÜRETİLDİ] ders sayı vermiyor: basım, en çok bir gün önceki ölçümle yapılır (ölçüm ile basım aynı gün)


def sayim_farki(sayac, kayit):
    """Kesitin beş sayısı, aynı kesimle (kayıt zamanı ≤ ölçüm anı) yeniden sayılan kayıtla aynı mı; tutmayanların adı."""
    disk = ps.ozet(ps.kesimle(kayit, sayac["olcum_ani"]))
    return [k for k in SAYILAN if disk[k]["deger"] != sayac["bugun"][k]["deger"]]


def olcum_yasi(olcum_ani, simdi=None):
    """Ölçüm anının yaşı, saat olarak. Bayatlık bununla ölçülür."""
    a = ps.an_coz(olcum_ani)
    if a is None:
        raise OlcumDurdu("ölçüm anı okunamadı: %r" % (olcum_ani,))
    return ((simdi or datetime.datetime.now().astimezone()) - a).total_seconds() / 3600.0


def yas_kapisi(olcum_ani, simdi=None):
    y = olcum_yasi(olcum_ani, simdi)
    if y < 0:
        return ["bayat ölçüm: ölçüm anı %s şimdiden ileride (saat yanlış ya da kesit elle yazılmış)" % olcum_ani]
    if y > YAS_ESIK_SAAT:
        return ["bayat ölçüm: kesit %s, yaşı %s saat (eşik %d saat); önce python3 tools/kur/pilot_panel_sayac.py"
                % (olcum_ani, ("%.1f" % y).replace(".", ","), YAS_ESIK_SAAT)]
    return []


def topla():
    v = {"sayac": jsn(son("sayac-*.json")), "site": jsn(son("site-*.json")), "erisim": jsn(son("erisim-*.json")),
         "harita": jsn(PP / "harita-24eyl.json"), "cip": jsn(PP / "cipler.json")}
    v["kod"] = kod()
    v["ozet"] = hashlib.sha256(v["kod"].encode()).hexdigest()
    v["gizli"] = kisisel()
    # bayat sayı kapısı: disk AYNI KESİMLE yeniden sayılır (kayıt zamanı ≤ kesitin ölçüm anı), kesitle aynı olmalı.
    # Kesimden sonra kayda giren koşu ya da hüküm sayılmaz (kapının kendi denetim hükmü dahil; denetçi 30 Eyl E1).
    tum = ps.tara()
    v["kesim_sonrasi"] = len(ps.kesim_disi(tum, v["sayac"]["olcum_ani"])[0])
    fark = sayim_farki(v["sayac"], tum)
    if fark:
        raise OlcumDurdu("bayat sayı: kesit %s, aynı kesimle yeniden sayılan diskle tutmuyor (%s): kesimden önceki kayıt ya da tanım "
                         "değişmiş; önce python3 tools/kur/pilot_panel_sayac.py" % (v["sayac"]["olcum_ani"], ", ".join(fark)))
    b = v["sayac"]["bugun"]
    if v["sayac"].get("taban_24eyl") != {"kosu": 28, "arac": 2163, "dakika": 511.0, "hukum": 9, "red": 22}:
        raise OlcumDurdu("tanım kaydı: 24 Eyl klasörleri taslağın sayılarını vermiyor; ölçüm tanımı değişmiş")
    c = v["sayac"].get("canli_sayac") or {}
    if not c.get("kosu") or b["kosu"]["deger"] > c["kosu"] or b["arac"]["deger"] > c["cagri"]:
        raise OlcumDurdu("canlı sayaçla tutarsız: Supervise sayıları recla.app/robots/sayac.json toplamını aşıyor ya da sayaç okunamadı")
    kalan = cip_dogrula(v["cip"])
    if kalan:
        raise OlcumDurdu("ders çipi hamda doğrulanmadı: %s" % " · ".join(kalan[:5]))
    return v


# ——— sayılar ————————————————————————————————————————————————————————————————————————————————————
def binlik(s):
    return re.sub(r"(?<=\d)\.(?=\d{3}(?!\d))", "", s)


class Sayilar:
    """Sayfadaki her rakam buradan ya da bir veri kesitinden geçer (kayıtsız rakam = KAPI)."""
    def __init__(self):
        self.kayit = set()

    def kaydet(self, metin):
        self.kayit.update(re.findall(r"\d+", binlik(str(metin))))
        return metin

    def __call__(self, x, ondalik=False):
        if isinstance(x, float) or ondalik:
            s = ("%.1f" % float(x)).replace(".", ",")
        elif isinstance(x, int):
            s = "{:,}".format(x).replace(",", ".")
        else:
            s = str(x)
        return self.kaydet(s)


EK = {"0": None, "1": "'i", "2": "'si", "3": "'ü", "4": "'ü", "5": "'i", "6": "'sı", "7": "'si", "8": "'i", "9": "'u"}
ONLAR = {"1": "'u", "2": "'si", "3": "'u", "4": "'ı", "5": "'si", "6": "'ı", "7": "'i", "8": "'i", "9": "'ı"}


def iyelik(n):
    """Sayıya 3. tekil iyelik eki (24'ü · 20'si · 3'ü)."""
    s = str(n)
    if s == "0":
        return "'ı"   # sıfırı (denetçi 30 Eyl B3)
    if s[-1] != "0":
        return EK[s[-1]]
    if len(s) >= 2 and s[-2] != "0":
        return ONLAR[s[-2]]
    return "'ü" if len(s) == 3 else "'i"


def e(s):
    return html.escape(str(s), quote=True)


def cip(kimlik, z=None):
    return '<code class="k"%s>%s</code>' % (' data-z="%s"' % z if z else "", kimlik)


def cipler(*l):
    return " ".join(cip(*x) if isinstance(x, tuple) else cip(x) for x in l)


def yorum_btn(bolum):
    return ('<a class="yorum-btn" href="%s">Yorum yazın</a>'
            % e(mailto("Supervise pilot · Yorum · %s" % bolum, "Bölüm: %s\n\nYorumum:\n\n(Kişisel veri yazmayın.)" % bolum)))


def mailto(konu, govde):
    return "mailto:%s?subject=%s&body=%s" % (ONAY, urllib.parse.quote(konu), urllib.parse.quote(govde))


def utc3(z):
    return ani((datetime.datetime.strptime(z, "%Y-%m-%dT%H:%M:%SZ") + datetime.timedelta(hours=3)).replace(tzinfo=datetime.timezone(datetime.timedelta(hours=3))).isoformat())


# ——— harita (taslağın verisi + bugünkü ölçüm) ——————————————————————————————————————————————————————
UNVAN_DEGIS = [("şef işi", "lider robot işi"), ("şefin", "lider robotun"),
               ("Şef", "Lider robot"), ("şef", "lider robot")]
IC_YOL_DEGIS = [(r"Bilinc/recla/kararlar-22eyl/1-supervise-teklif\.md", "teklif belgesi"), (r"1-supervise-teklif\.md", "teklif belgesi"),
                (r"Bilinc/orkestra/02-OTURUMLAR\.md", "oturum defteri"), (r"02-OTURUMLAR\.md", "oturum defteri")]


def yol_maske(s):
    """Kayıt klasörü adındaki iç unvan ('sef-denetci') gösterimde '…' olur; kanıt yolu dosyada aynı kalır (denetçi 673c410 bulgu 4)."""
    return re.sub(r"(?<![a-z])sef-denetci", "…-denetci", s)


def temizle(s):
    for a, b in UNVAN_DEGIS:
        s = re.sub(r"(?<![A-Za-zÇĞİÖŞÜçğıöşü])%s(?![A-Za-zÇĞİÖŞÜçğıöşü])" % re.escape(a), b, s)
    for a, b in IC_YOL_DEGIS:
        s = re.sub(a, b, s)
    return yol_maske(s.replace("–", "-"))


def derin(o, f):
    if isinstance(o, dict):
        return {k: derin(x, f) for k, x in o.items()}
    if isinstance(o, list):
        return [derin(x, f) for x in o]
    return f(o) if isinstance(o, str) else o


def harita(v, N):
    h = derin(v["harita"], temizle)
    DS, NO, E = h["DS"], h["N"], h["E"]
    # iç kimlik "sef" (kutu, bağlantı ucu, ders anahtarı) sayfa verisinde de "lider" olur (kapı harfsiz yazımı da sayar)
    NO["lider"] = NO.pop("sef")
    DS["lider"] = DS.pop("sef")
    for x in list(NO.values()) + E:
        for a in ("a", "b", "d", "d2", "sinif"):
            if x.get(a) == "sef":
                x[a] = "lider"
    b = v["sayac"]["bugun"]
    ks = b["kosular"]
    site = [k for k in ks if k["robot"] == "site"]
    sh = b["red"]["site_hukum"]
    rk = lambda r: [k for k in ks if k["robot"] == r]
    dk = lambda r: b["dakika"]["kirilim"].get(r, 0)   # sayaç kanıtıyla aynı değer (denetçi dff1818 bulgu 2)
    ar = lambda r: b["arac"]["kirilim"].get(r, 0)
    NO["lider"]["alt"] = "işi böler, robotları koşturur"
    NO["site"]["alt"] = "%s öz-denetim" % N(len(site))
    NO["site"]["kayit"] = "%s dk · %s araç çağrısı · %s KALDI · %s GEÇTİ · %s sonuçsuz" % (
        N(dk("site"), True), N(ar("site")), N(sh.get("KALDI", 0)), N(sh.get("GEÇTİ", 0)), N(sum(1 for k in site if k["sonucsuz"] or k["hukum"] not in ("KALDI", "GEÇTİ"))))
    NO["satis"]["alt"] = "%s koşu" % N(len(rk("satis")))
    NO["satis"]["kayit"] = "%s dk · %s araç çağrısı" % (N(dk("satis"), True), N(ar("satis")))
    NO["kurulum"]["kayit"] = "%s dk · %s araç çağrısı (robot kaydı) + elle 12 dk ve ~30 dk" % (N(dk("kurulum"), True), N(ar("kurulum")))
    hk = b["hukum"]
    NO["denetci"]["alt"] = "organizasyon · %s hüküm" % N(hk["deger"])
    NO["denetci"]["kayit"] = "%s uyumlu · %s eksik" % (N(hk["kirilim"].get("aligned", 0)), N(hk["kirilim"].get("incomplete", 0)))
    zs = lambda k: ani(k["zaman"]).split(" ")[-1]
    # K19: fiyat sayfası (PR #55) üç tur + denetçi
    f55 = [k for k in site if k["is"] == "55"]
    d55 = [x for x in hk["liste"] if x["pr"] == 55]
    for x in E:
        if x["k"] == "K19":
            x["ad"] = "lider robot (tek pilot sayfası, PR #55) → site robotu"
            x["veri"] = "PR #55: " + " → ".join("%s %s" % (zs(k), k["hukum"]) for k in f55) + "; denetçi " + \
                " → ".join("%s %s" % (ani(d["zaman"]).split(" ")[-1], "uyumlu" if d["hukum"] == "aligned" else "eksik") for d in d55)
            x["kanit"] = "site/kayit/" + " · ".join(k["kayit"].split("/")[-1] for k in f55) + " · " + " · ".join(d["kayit"] for d in d55)
            x["saat"] = "%s - %s" % (ani(f55[0]["zaman"]), ani(d55[-1]["zaman"]).split(" ")[-1])
        if x["k"] == "K9":
            p36 = [k for k in site if k["is"] == "36"]
            x["veri"] = x["veri"].replace("(19 tur)", "(%s tur)" % N(len(p36)))
    # yeni akışlar (24 Eyl ölçümünden sonra)
    p81 = [k for k in site if k["is"] == "81"]
    p71 = [k for k in site if k["is"] == "71"]
    yeni_d = [x for x in hk["liste"] if x["zaman"] > "2026-09-24T18:43"]
    E.append({"k": "K21", "a": "lider", "b": "site", "c": [300, 121], "ad": "lider robot (canlı hareket şeridi · pilot prototipi) → site robotu",
              "veri": "PR #71: " + " → ".join("%s %s" % (zs(k), k["hukum"]) for k in p71) + " · pilot prototipi (/supervise/pilot/prototip): " +
              " → ".join("%s %s" % (zs(k), "sonuçsuz: haftalık kullanım sınırı, 0 araç" if k["sonucsuz"] else k["hukum"]) for k in p81),
              "kanit": "site/kayit/" + " · ".join(k["kayit"].split("/")[-1] for k in p71 + p81),
              "saat": "%s - %s" % (ani(p71[0]["zaman"]), ani(p81[-1]["zaman"])), "d": "site"})
    E.append({"k": "K22", "a": "lider", "b": "denetci", "c": [240, 196], "ad": "lider robot (24 Eyl sonrası PR'lar) → denetçi",
              "veri": "%s hüküm: " % N(len(yeni_d)) + " · ".join("PR #%s %s" % (x["pr"], "uyumlu" if x["hukum"] == "aligned" else "eksik") for x in yeni_d),
              "kanit": yol_maske(" · ".join(x["kayit"] for x in yeni_d)), "saat": "%s - %s" % (ani(yeni_d[0]["zaman"]), ani(yeni_d[-1]["zaman"])),
              "d": "denetci2"})
    DS["denetci2"] = ("PR #55 · #80: " + DS["denetci"].split(" (denetci")[0] + " (denetci SKILL.md) · #81 · #102 · #105: lider robotun denetçisi, "
                      "dayandığı dosya " + O + " bu ölçümde okunmadı")
    for x in E:
        for k in ("veri", "saat", "kanit", "ad", "not"):
            if k in x:
                N.kaydet(x[k])
    for n in NO.values():
        N.kaydet(n["kayit"])
        N.kaydet(n["alt"])
    tekil = sorted({x["k"] for x in E}, key=lambda s: [int(t) for t in re.findall(r"\d+", s)])
    return {"DS": DS, "N": NO, "E": E, "kutu": len(NO), "baglanti": sum(len(re.findall(r"\d+", k)) for k in tekil)}


# ——— sayfa ———————————————————————————————————————————————————————————————————————————————————————
# sayaç tanımı, sayfada tek cümle (denetçi 30 Eyl E1): sayı ölçüm anına bağlı, sonradan kayda giren onu değiştirmez
KESIM_CUMLE = ("Beş sayaç, robot kayıtlarının ölçüm anına (%s) kadar kayda giren işleri sayar; bu andan sonra kayda giren koşu ya da "
               "hüküm bir sonraki ölçümde eklenir.")
# bayatlık eşiği, sayfada tek cümle (denetçi 30 Eyl 2. tur K1): sayaçların ölçüm anı ve eşik; eşik sayısı YAS_ESIK_SAAT'ten basılır
YAS_CUMLE = ("Sayaçlardaki sayılar %s ölçümüne aittir; ölçüm %d saatten eskiyse sayfanın yeni sürümü hazırlanmadan önce sayaçlar "
             "yeniden ölçülür.")


def uret(v):
    N = Sayilar()
    b, s, er = v["sayac"]["bugun"], v["site"], v["erisim"]
    olc_kayit = ani(v["sayac"]["olcum_ani"])
    olc_site = ani(s["olcum_ani"])
    olc_er = ani(er["olcum_ani"])
    N.kaydet(olc_kayit + olc_site + olc_er)
    H = harita(v, N)
    S = s["sayfalar"]
    ev = S[0]
    n18 = len(S)
    bas_ayni = max(sum(1 for x in S if x["baslik"] == y["baslik"]) for y in S)
    ac_ayni = max(sum(1 for x in S if x["aciklama"] == y["aciklama"]) for y in S)
    og_img = sum(1 for x in S if x["og_image"])
    jld = sum(1 for x in S if x["jsonld"])
    can = sum(1 for x in S if x["canonical"])
    lang = sorted({x["lang"] for x in S})
    www = sum(1 for x in S if x["url"].startswith("https://www."))
    acik = sum(1 for x in S if x["durum"] == 200)
    lm = {}
    for t in s["sitemap"]["lastmod"]:
        lm[t[:21]] = lm.get(t[:21], 0) + 1
    lm_ayni = max(lm.values())
    tw_sum = sum(1 for x in S if x["twitter_card"] == "summary")
    tw_big = sum(1 for x in S if x["twitter_card"] == "summary_large_image")
    hizmet = [re.split(r"\s*[:|]\s*", x["baslik"])[0] for x in S if "/icerik-merkezi/" in x["url"] and "?" not in x["baslik"] and ":" in x["baslik"]]
    ktr = b["kosu"]["kirilim"]
    red = b["red"]
    yd = red["yeniden_denetlenen"]
    kalan = [x for x in red["liste"] if not x["sonraki"]]
    hk = b["hukum"]
    yeni_kosu = [k for k in b["kosular"] if k["zaman"] > "2026-09-24T18:43"]

    def tile(ad, deger, alt):
        return ('<li><button class="sayac" data-s="%s" type="button" aria-expanded="false" aria-controls="sayacKanit"><b>%s</b><span>%s</span></button></li>'
                % (ad, deger, alt))

    sonucsuz = b["kosu"]["sonucsuz"]
    tiles = "".join([
        tile("kosu", N(b["kosu"]["deger"]), "robot koşusu · %s%s sonuçsuz" % (N(len(sonucsuz)), iyelik(len(sonucsuz)))),
        tile("arac", N(b["arac"]["deger"]), "araç çağrısı"),
        tile("dk", N(int(round(b["dakika"]["deger"]))), "dakika robot çalışması"),
        tile("hukum", N(hk["deger"]), "denetçi hükmü"),
        tile("red", N(red["deger"]), "kez geri çevrildi · %s%s yeniden denetlendi" % (N(yd), iyelik(yd))),
    ])
    dag = " · ".join("%s %s" % (k, N(x)) for k, x in b["arac"]["dagilim"].items())
    pr_grup = {}
    for x in hk["liste"]:
        pr_grup.setdefault(x["pr"] or "e-posta", []).append("uyumlu" if x["hukum"] == "aligned" else "eksik")
    pr_metin = " · ".join(("PR #%s: %s" % (N(p), ", ".join(l))) if p != "e-posta" else "e-posta: %s" % ", ".join(l) for p, l in pr_grup.items())
    veren = hk["veren"]
    k6not = [x for x in H["E"] if x["k"] == "K6"][0].get("not", "")
    m40 = re.search(r"(\d\d:\d\d:\d\d)'da birleşti", k6not)
    h40 = [x["zaman"][11:19] for x in hk["liste"] if x["pr"] == 40]

    def kalan_cumle(x):
        if x["is"] == "40" and m40 and len(h40) == 2:
            return ("vaka PR #40: %s eksik → %s birleşti → %s yine eksik; hiç uyumlu almadan birleşti, kimin birleştirdiği %s"
                    % (h40[0], m40.group(1), h40[1], O.replace('"', "'")))
        return "%s işi (%s): sonrasında hüküm yok" % (e(x["is"]), ani(x["zaman"]))
    kalan_metin = " · ".join(kalan_cumle(x) for x in kalan)
    K = {
        "kosu": "<b>%s robot koşusu</b> (Supervise'a doğrudan dönük): site %s · satış %s · kurulum %s. %s%s sonuçsuz: %s. Kayıtlar: "
                "<code class='yol'>Robotlar/{site,satis,kurulum}/kayit/</code>. 24 Eyl ölçümünden sonra %s yeni koşu (hepsi site robotu): %s. "
                "Dolaylı koşular ve elle yapılan işler bu sayıya katılmadı." % (
                    N(b["kosu"]["deger"]), N(ktr.get("site", 0)), N(ktr.get("satis", 0)), N(ktr.get("kurulum", 0)), N(len(sonucsuz)), iyelik(len(sonucsuz)),
                    " · ".join("<code class='yol'>%s</code>" % e(x) for x in sonucsuz), N(len(yeni_kosu)),
                    " · ".join("%s %s" % (ani(k["zaman"]), "sonuçsuz" if k["sonucsuz"] else k["hukum"]) for k in yeni_kosu)),
        "arac": "<b>%s araç çağrısı</b>: her koşunun akış kaydındaki çağrılar toplandı. Dağılım: %s. Robota göre: site %s · satış %s · kurulum %s. "
                "Kaynak: <code class='yol'>akis.jsonl</code> × %s." % (
                    N(b["arac"]["deger"]), dag, N(b["arac"]["kirilim"].get("site", 0)), N(b["arac"]["kirilim"].get("satis", 0)),
                    N(b["arac"]["kirilim"].get("kurulum", 0)), N(b["kosu"]["deger"])),
        "dk": "<b>%s dakika</b>: site %s · satış %s · kurulum %s. Kaynak: akış kayıtlarının sonuç satırı (duration_ms). Portalı kuran lider robot "
              "işinin süresi %s (robot kayıt sistemi dışında koştu)." % (
                  N(b["dakika"]["deger"], True), N(b["dakika"]["kirilim"].get("site", 0), True), N(b["dakika"]["kirilim"].get("satis", 0), True),
                  N(b["dakika"]["kirilim"].get("kurulum", 0), True), O.replace('"', "'")),
        "hukum": "<b>%s denetçi hükmü</b>: %s uyumlu · %s eksik. %s. %s tanesini GitHub robotunun denetçisi, %s tanesini lider robotun denetçisi verdi. "
                 "Kaynak: <code class='yol'>organizasyon/kayit/*/hukum.json</code>." % (
                     N(hk["deger"]), N(hk["kirilim"].get("aligned", 0)), N(hk["kirilim"].get("incomplete", 0)), pr_metin,
                     N(veren.get("GitHub robotunun denetçisi", 0)), N(veren.get("lider robotun denetçisi", 0))),
        "red": "<b>%s geri çevirme</b>: site robotunun öz-denetimi %s kez KALDI dedi, denetçi %s kez eksik dedi. <b>%s%s sonrasında aynı iş yeniden "
               "denetlendi</b>. <b>%s%s sonrasında yeniden denetim yok:</b> %s. \"Yeniden denetlendi\" düzeltildi demek değildir: aynı sürüm yeniden de "
               "denetlenmiş olabilir. Kaynak: <code class='yol'>site/kayit/*/rapor.md</code> · <code class='yol'>organizasyon/kayit/*/hukum.json</code> · "
               "<code class='yol'>tools/kur/pilot_panel_sayac.py</code>. %s" % (
                   N(red["deger"]), N(red["site_kaldi"]), N(red["denetci_eksik"]), N(yd), iyelik(yd), N(len(kalan)), iyelik(len(kalan)), kalan_metin,
                   cipler(("a0GjG6td", "o6371"), ("ormd8kWA", "o2433"), ("XJUqWH34", "15")).replace('"', "'")),
    }
    for x in K.values():
        N.kaydet(x)
    canli = v["sayac"]["canli_sayac"]
    damga = ("Ölçüldü: robot kayıtları %s · supervise.com.tr yalnız okuma, JavaScript çalıştırılmadan: %s · kapsam: Supervise'a doğrudan dönük robot "
             "koşuları. Canlı sayaç (recla.app/robots) aynı gün Recla'nın bütün robotlarını sayıyor: %s koşu · %s araç çağrısı (%s); tanımı "
             "bu panelinkinden geniş. %s %s" % (olc_kayit, olc_site, N(canli["kosu"]), N(canli["cagri"]), ani(canli["olcum_zamani"]), KESIM_CUMLE % olc_kayit,
                                              N.kaydet(YAS_CUMLE % (olc_kayit, YAS_ESIK_SAAT))))
    yetki = er["yetki"]
    guven = ("Siz onaylamadan sitenize hiçbir şey çıkmaz. Recla'nın sitenizin kod deposunda yazma yetkisi %s (%s ölçüldü); anlaşma gereği "
             "değişikliği yayına almayı yalnız teknik kişiniz yapar." % ("var" if yetki.get("push") else "yok", olc_er))

    yorum = yorum_btn

    def onay(no, baslik):
        kk = KART_KOD[no]
        N.kaydet(kk)
        return ('<div class="kart-alt"><a class="btn ana" href="%s">Onaylıyorum</a><a class="btn" href="%s">Değişiklik isteyin</a>'
                '<small>Kart kodu <span class="kod">%s</span> · e-posta açılmazsa %s adresine konu satırına kart kodunu yazın.</small></div>'
                % (e(mailto("Supervise pilot · ONAY · %s" % kk, "Kart %s (%s): önizlemenin hazırlanmasını onaylıyorum.\n\nKart kodu: %s\n" % (N(no), baslik, kk))),
                   e(mailto("Supervise pilot · DEĞİŞİKLİK · %s" % kk, "Kart %s (%s) için istediğim değişiklik:\n\n\nKart kodu: %s\n" % (N(no), baslik, kk))),
                   kk, ONAY))

    N.kaydet(v["cip"]["soz"]["TBhS34km|o118"]["cumle"])   # ders sınırı: başlık 50-60 · açıklama 150-160
    once_ac = ev["aciklama"] if len(ev["aciklama"]) <= 160 else re.sub(r"\s+\S*$", "", ev["aciklama"][:160]) + " …"
    sonra_bas = "Hibe ve Teşvik Yönetimi, Ar-Ge ve AB Projeleri | Supervise"
    sonra_ac = ("Supervise, R&D ve inovasyon şirketlerinin kurumsal gelişimini destekler: hibe yönetimi, teşvik danışmanlığı, AB projeleri ve "
                "uluslararası iş geliştirme.")
    bxh = er.get("onay_yolu", {})
    kart1 = "Ana sayfanın ilk cümlesi ne iş yaptığınızı söyler"
    kart2 = "Google'da sitenizin görünen başlığı ve açıklaması"
    kart3 = "Google ve yapay zekâ bu sayfayı şöyle okuyor"
    durum = '<div class="durum-cizgi"><span class="su">Bekliyor</span><span>Onaylandı</span><span>Yayına alındı</span><span>Canlıda ölçüldü</span></div>'
    ic = []
    ic.append('<header class="ust"><div class="ust-satir"><div class="ince"><b>Recla</b> · Supervise pilot paneli · yalnız size verilen bağlantıyla '
              'açılır · arama motorlarına kapalı</div><button class="tema-btn" id="temaBtn" type="button">Tema: sistem</button></div>')
    ic.append("<h1>Supervise için yapılan her iş: kim yaptı, kimden bilgi aldı, hangi dersin talimatına dayandı.</h1>")
    ic.append('<p class="soz-satir">Her sayının kaynağı tıklanır. Ölçülmeyen yer %s ile ve sebebiyle yazılır. %s</p>'
              % (O, cipler(("SJ9l98kf", "320"), ("XJUqWH34", "26"), ("a0GjG6td", "o7568"))))
    ic.append('<ul class="sayaclar" aria-label="Sayaçlar">%s</ul>' % tiles)
    ic.append('<div class="damga" id="damga">%s</div>' % damga)
    ic.append('<div class="sayac-kanit" id="sayacKanit" aria-live="polite"></div>')
    ic.append('<p class="guven">%s</p></header>' % guven)
    # 1 · HARİTA
    ic.append('<section class="bolum" id="harita"><div class="bolum-bas"><div class="sol"><span class="no">1 / %s</span><h2>Robot hareket haritası</h2>'
              '<p class="ince">Kutu = robot ya da kaynak. Çizgi = kayıtla kanıtlanmış bilgi akışı. Üstüne gelin ya da dokunun: ne taşındı, kanıt dosyası, saat '
              've o koşunun dayandığı ders. Kesik çizgi ve kesik kutu: akış var, bir ucun kendi kaydı yok.</p></div>%s</div>' % (N(BOLUM), yorum("Hareket haritası")))
    ic.append('<div class="harita-kap"><svg id="haritaSvg" viewBox="0 0 850 560" role="group" aria-label="Robotlar arası bilgi akışı haritası: %s kutu, %s bağlantı. '
              'Her kutu ve çizgi düğmedir; ayrıntı haritanın altındaki kutuda açılır."></svg></div>' % (N(H["kutu"]), N(H["baglanti"])))
    ic.append('<p class="ipucu-kaydir">Telefonda harita yana kayar. Aynı bilgi aşağıdaki "%s bağlantının tablosu"nda da var.</p>' % N(H["baglanti"]))
    ic.append('<div class="bilgi" id="bilgi" aria-live="polite"><h3>Bir çizgiye ya da kutuya dokunun</h3><p class="ince">%s bağlantının hepsinde kanıt yolu var. '
              'Dakikası yaklaşık olan saatte "x" yazılı; sürekli bir akışın tek saati yok. Ölçülmemiş bağlantı çizilmedi. 24 Eyl ölçümünden sonraki akışlar K21 ve K22.</p></div>'
              % N(H["baglanti"]))
    ic.append('<div class="dayanak">Dayanak: %s</div>' % cipler(("01M080C5Z3J4NWG1WJXBY29WEM", "223"), ("01M0YYWE25BV7C9TWX271AZ149", "1309"), ("a0GjG6td", "5551"), ("SJ9l98kf", "209")))
    pr = {x["pr"]: x for x in v["sayac"]["pr"]} if isinstance(v["sayac"]["pr"], list) else {}

    def birlesti(no):
        x = pr.get(no) or {}
        return utc3(x["birlesti"]) if x.get("birlesti") else O

    sk = b["red"]["site_hukum"]
    site_n = ktr.get("site", 0)
    insa = [
        ("Recla · lider robot", "Bu portal: 5 sayfa (/supervise, e-posta, next-steps, working-robots, musteri-ozet)", "tools/kur/kur_musteri.py · PR #36 → 56efcc4",
         "Canlıda. Süre ve araç sayısı %s robot kayıt sistemi dışında koştu." % O),
        ("Recla · lider robot", "Supervise portalı: tek pilot sayfası", "PR #55 · site/kayit/20260924-110816 · 120311 · 194959 · organizasyon/kayit/20260924-212833-pr55 · 213457-pr55",
         "Birleşti %s. Öz-denetim iki kez KALDI, üçüncü tur GEÇTİ; denetçi önce eksik, sonra uyumlu." % birlesti(55)),
        ("%s robot kaydı yok" % O, "Teklif belgesi: kapsam, 10 kalem dahil, 4 hariç", "teklif belgesi, satır 43-63",
         "Satış robotunun 22 Eyl'de Supervise koşusu 0 (ilki 23 Eyl 10:11). Belge 24 Eyl 13:06'da \"satış robotu paneli\" imzasıyla yeniden yazıldı; bu yazımın da koşu kaydı yok."),
        ("Kurulum robotu", "GEO teşhisi: 18 adres, 6 soru", "kurulum/kayit/20260922-2206-geo-supervise/kosu.txt", "Bitti. Çürütme denetçisi 7 uyuşmazlık buldu, düzeltildi."),
        ("Kurulum robotu", "Erişim adımları (Search Console ve site)", "kurulum/kayit/20260923-165238", "Yazıldı. Yeni klasörüne kimin taşıdığı %s" % O),
        ("Satış robotu", "Takip maili ve teklif taslakları", "satis/kayit/20260923-101118 … 182002",
         "Taslak. Denetçi 11:19 uyumlu (mail 1a · 1b · 3 · 4). 17:22 mailine fiş denetçisi 18:0x \"eksik\" dedi; 18:20'de bulgular uygulandı, yeniden denetlenmedi."),
        ("Organizasyon robotu", "Vaka dosyası (Supervise GEO)", "PR #40 · #43 · organizasyon/kayit/…pr40 · pr43",
         "Birleşti. #43 denetçi uyumlu dedikten sonra. #40 denetçi eksik derken birleşti ve hiç uyumlu almadı; kimin birleştirdiği %s" % O),
        ("Lider robotun asistan robotu", "Adlı vaka sayfası onayınıza kadar adsız sürüme yönlenir (PR #72)", "PR #72",
         "Birleşti %s. Adlı sayfa arama motorlarına kapalı." % birlesti(72)),
        ("GitHub robotu", "Birleştirme: PR #43 (23 Eyl 06:04:54) · PR #36 (17:30:09)", "merge commit mesajı \"(robot: … denetçi aligned)\" · 657ad45 · 56efcc4",
         "Ayrı birleştirme kaydı yok; tek kanıt commit mesajı. #40'ın birleştirme mesajında robot etiketi yok."),
        ("Yayın bekçisi", "PR #36 birleşince canlıyı ölçtü: hazır", "kurulum/kayit/20260923-173019-yayin-recla/rapor.md", "23 Eyl 17:30:43, canlı hazır."),
        ("Site robotu", "Hiçbir şey inşa etmedi, yalnız denetledi", "site/kayit (%s koşu)" % N(site_n),
         "%s KALDI · %s GEÇTİ · %s sonuçsuz" % (N(sk.get("KALDI", 0)), N(sk.get("GEÇTİ", 0)), N(site_n - sk.get("KALDI", 0) - sk.get("GEÇTİ", 0)))),
        ("Lider robotun asistan robotu", "Canlı hareket şeridi: /supervise/working-robots (PR #71)", "PR #71 · site/kayit/20260926-171248 · 173752",
         "Birleşti %s. Öz-denetim önce KALDI, sonra GEÇTİ." % birlesti(71)),
        ("Supervise pilot prototip robotu", "Pilot başlasaydı üretilecek ilk teslimin prototipi: /supervise/pilot/prototip", "PR #81 · site/kayit/20260927-011731 · 013209 · organizasyon/kayit/20260927-sef-denetci-pr81",
         "Birleşti %s. Öz-denetim KALDI; ikinci tur haftalık kullanım sınırında sonuçsuz kaldı, yeniden koşmadı; lider robotun denetçisi uyumlu dedi. Robotun kendi süre kaydı %s" % (birlesti(81), O)),
        ("Supervise çelişki robotu", "/supervise sayfalarında pilot anlaşmasıyla çelişen üç söz düzeltildi (süre · Bing kaydı · sonraki görüşme)", "PR #102 · #105 · organizasyon/kayit/20260928-sef-denetci-pr102 · pr105",
         "Birleşti %s ve %s; ikisi de lider robotun denetçisinden uyumlu." % (birlesti(102), birlesti(105))),
        ("Müşteri bulma robotu", "Supervise için çalışmadı", "0 koşu", "Dürüst sıfır; haritada bağlantısı olmadığı için kutusu yok"),
    ]
    insa = [tuple(yol_maske(x) for x in r) for r in insa]
    for r in insa:
        N.kaydet(" ".join(r))
    ic.append('<details><summary>Kim neyi inşa etti</summary><div class="tablo-kap"><table><thead><tr><th>Yapan</th><th>Ne</th><th>Kanıt</th><th>Durum</th></tr></thead><tbody>%s</tbody></table></div></details>'
              % "".join('<tr><td>%s</td><td>%s</td><td><code class="yol">%s</code></td><td>%s</td></tr>' % (a, e(bb) if "<" not in bb else bb, e(c), d) for a, bb, c, d in insa))
    ikinci = v["harita_ikinci"] if "harita_ikinci" in v else None
    ic.append(ikinci_katman(N, site_n))
    ic.append('<details><summary>%s bağlantının tablosu (K12, K15, K17 tek satırda)</summary><div class="tablo-kap"><table id="kenarTablo"><thead><tr><th>K</th>'
              '<th>Kaynak → hedef</th><th>Taşınan</th><th>Kanıt</th><th>Saat</th><th>Koşunun dersi</th></tr></thead><tbody></tbody></table></div></details></section>' % N(H["baglanti"]))
    # 2 · ONAY KARTLARI
    ic.append('<section class="bolum" id="kartlar"><div class="bolum-bas"><div class="sol"><span class="no">2 / %s</span><h2>Onayınızı bekleyen değişiklikler</h2>'
              '<p class="ince">Bir değişiklik, bir kart, bir cümle. Önce ve sonra yan yana. "Sonra" kutusu, önizleme adresi açılıp ölçülmeden dolmaz.</p></div>%s</div>' % (N(BOLUM), yorum("Onay kartları")))
    ic.append('<p class="guven">Onay e-postayla verilir: kartın "Onaylıyorum" düğmesi, konu satırında kart kodu yazılı hazır bir e-posta açar; anlaşmadaki onay adresinden '
              'gönderin. Kartlar pilot anlaşması onaylandıktan sonra işler: pilot, görüşmeden sonra gelen özet e-postasına "Onaylıyorum" cevabıyla başlar (anlaşma madde 8). '
              'Kart onayı önizlemenin hazırlanması içindir; sitenize çıkması için önizlemenin önce ve sonra hâliyle ikinci bir onay istenir. '
              '%s adresine gelen e-posta Recla\'nın gelen kutusuna düşüyor (son teslim %s, ölçüldü). %s</p>'
              % (ONAY, ani(bxh["son_teslim"]), cipler(("01M0NN6T75ASMN56TZDXAKKQAB", "o2386"), ("Zq08YOqu", "o290"))))
    ic.append('<div class="dayanak">Dayanak: %s</div>' % cipler(("fibPdlDw", "7"), ("01M0NN6T75ASMN56TZDXAKKQAB", "634"), ("y4NFj4Nv", "33"), ("XJUqWH34", "15")))
    ic.append('<article class="kart" id="kart1"><div class="kart-bas"><h3>Kart 1 · %s</h3><span class="etiket e-ornek">ÖRNEK KART · değişiklik henüz yazılmadı</span></div>%s'
              '<div class="alanlar"><div>Sizin için anlamı</div><div>Ziyaretçi ve yapay zekâ, hibe ve teşvik danışmanlığı yaptığınızı ilk ekranda okur.</div>'
              '<div>Ne değişmiyor</div><div>Tasarım, renkler, görseller, diğer sayfalar, formlar.</div>'
              '<div>Risk ve geri alma</div><div>Önizleme arama motorlarına kapalı olur; yayına almayı teknik kişiniz yapar. Yayından sonra geri alma yolu %s ölçülmedi: '
              'barındırmanızda (Plesk) geri alma denenmedi.</div><div>Denetçi</div><div><span class="etiket e-yok">henüz denetlenmedi</span></div></div>'
              '<div class="yan"><div><div class="yan-bas">ÖNCE <span class="etiket e-olcum">ölçüldü %s</span></div><div class="olculen"><small>Ana sayfanın ilk başlığı (ham HTML, h1):</small>'
              '<p style="margin:6px 0 0;font-size:17px;font-weight:600">"%s"</p></div><div class="yer" style="margin-top:8px;min-height:90px"><div><b>Ekran görüntüsü</b>canlıdan alınacak (masaüstü + telefon)</div></div></div>'
              '<div><div class="yan-bas">SONRA</div><div class="yer"><div><b>Önizleme adresi gelince</b>aynı çerçeve, aynı boyut: masaüstü + telefon</div></div></div></div>'
              '<div class="dayanak">Dayanak: %s</div>%s</article>'
              % (kart1, durum, O, olc_site, e(ev["h1"]), cipler(("01M2JG0GSFXP8C8MCFX5BVW9QR", "o5813b"), ("fibPdlDw", "7")), onay(1, kart1)))
    ic.append('<article class="kart" id="kart2"><div class="kart-bas"><h3>Kart 2 · %s</h3><span class="etiket e-gel">GÖRÜNMEYEN DEĞİŞİKLİK, GÖRÜNÜR HÂLİ</span></div>%s'
              '<div class="alanlar"><div>Sizin için anlamı</div><div>Arama sonucunda "%s" yerine ne iş yaptığınız okunur; açıklama yarıda kesilmez.</div>'
              '<div>Ne değişmiyor</div><div>Sayfanın ekrandaki görünümü. Bu değişiklik yalnız arama ve paylaşım kartında görünür.</div>'
              '<div>Ölçülen sorun</div><div>%s sayfanın %s%s aynı başlığı, %s%s aynı açıklamayı taşıyor (%s).</div></div>'
              % (kart2, durum, e(ev["baslik"].strip()), N(n18), N(bas_ayni), iyelik(bas_ayni), N(ac_ayni), iyelik(ac_ayni), olc_site))
    ic.append('<div class="sekme" role="tablist" aria-label="Kart 2 görünümü"><button type="button" role="tab" aria-selected="true" data-p="g" id="k2-sekme-g" aria-controls="k2-panel-g">Google</button>'
              '<button type="button" role="tab" aria-selected="false" tabindex="-1" data-p="x" id="k2-sekme-x" aria-controls="k2-panel-x">X · Facebook · LinkedIn</button></div>')
    ic.append('<div class="panel-s acik" data-p="g" id="k2-panel-g" role="tabpanel" aria-labelledby="k2-sekme-g"><div class="yan">'
              '<div><div class="yan-bas">ÖNCE <span class="etiket e-olcum">ölçüldü %s · JS çalıştırılmadan</span></div><div class="g-sonuc"><div class="g-site"><div class="fav">S</div><div>supervise.com.tr</div></div>'
              '<div class="g-baslik">%s</div><div class="g-acik">%s</div><div class="sayim"><span class="s-kotu">başlık %s karakter · ders 50-60</span><span class="s-kotu">açıklama %s karakter · ders 150-160</span></div></div></div>'
              '<div><div class="yan-bas">SONRA <span class="etiket e-ornek">ÖRNEK · henüz yazılmadı</span></div><div class="g-sonuc"><div class="g-site"><div class="fav">S</div><div>supervise.com.tr</div></div>'
              '<div class="g-baslik">%s</div><div class="g-acik">%s</div><div class="sayim"><span class="s-iyi">başlık %s</span><span class="s-iyi">açıklama %s</span></div></div>'
              '<small>Sözcükler sitenin kendi og:title ve açıklamasından. Asıl metni robot önizlemede basar; değer önizleme adresinden ölçülür.</small></div></div>'
              '<p class="ince" style="margin-top:8px">Kesim, dersin verdiği 160 karakter sınırında gösterildi. Google gerçekte piksele göre keser <span class="etiket e-yok">TÜRETİLDİ</span></p></div>'
              % (olc_site, e(ev["baslik"].strip()), e(once_ac), N(len(ev["baslik"])), N(len(ev["aciklama"])), e(sonra_bas), e(sonra_ac), N(len(sonra_bas)), N(len(sonra_ac))))
    ic.append('<div class="panel-s" data-p="x" id="k2-panel-x" role="tabpanel" aria-labelledby="k2-sekme-x"><div class="yan">'
              '<div><div class="yan-bas">ÖNCE <span class="etiket e-olcum">ölçüldü %s</span></div><div class="paylas"><div class="gorsel bos">Görsel yok<br>og:image %s sayfanın %s%s</div>'
              '<div class="metin"><div class="alan">supervise.com.tr</div><b>%s</b>%s</div></div><small>twitter:card: %s sayfada "summary"; %s sayfada "summary_large_image", ama görsel yok (ölçüldü)</small></div>'
              '<div><div class="yan-bas">SONRA</div><div class="paylas"><div class="gorsel"><div><b>1200×630 görsel</b><br>önizleme adresi gelince</div></div>'
              '<div class="metin"><div class="alan">supervise.com.tr</div><b>önizleme adresi gelince</b>Dört platformda ayrı ayrı kontrol edilir.</div></div></div></div>'
              '<p class="ince" style="margin-top:8px">WhatsApp önizlemesi derste geçmiyor; eklenirse <span class="etiket e-yok">TÜRETİLDİ</span> etiketi taşır.</p></div>'
              % (olc_site, N(n18), N(og_img), iyelik(og_img), e(ev["og_title"] or ""), e(ev.get("og_description") or ""), N(tw_sum), N(tw_big)))
    N.kaydet("1200 630 4")
    ic.append('<div class="dayanak">Dayanak: %s</div>' % cipler(("TBhS34km", "o118"), ("TBhS34km", "o118b"), ("tgbi10vb", "9"), ("GsM5Mjkk", "21"), ("GsM5Mjkk", "333"), ("GsM5Mjkk", "o30"), ("GsM5Mjkk", "73")))
    ic.append('<details><summary>Teknik ayrıntı</summary><pre>ÖNCE (canlı, ana sayfa, %s):\n&lt;title&gt;%s&lt;/title&gt;\n&lt;meta name="description" content="%s"/&gt;\n'
              '&lt;meta property="og:title" content="%s"/&gt;\nog:image %s · canonical %s · html lang="%s"\nSONRA: önizleme adresi gelince</pre></details>%s</article>'
              % (olc_site, e(ev["baslik"]), e(ev["aciklama"][:60] + " …"), e(ev["og_title"] or ""), "yok" if not ev["og_image"] else "var",
                 "yok" if not ev["canonical"] else "var", e(ev["lang"]), onay(2, kart2)))
    ic.append('<article class="kart" id="kart3"><div class="kart-bas"><h3>Kart 3 · %s</h3><span class="etiket e-gel">GÖRÜNMEYEN DEĞİŞİKLİK, GÖRÜNÜR HÂLİ</span></div>%s'
              '<div class="alanlar"><div>Sizin için anlamı</div><div>ChatGPT ve Claude sitenizi tahminle değil, makine okunur bir kimlik kartından okur: kim olduğunuz, hangi hizmetleri verdiğiniz.</div>'
              '<div>Ne değişmiyor</div><div>Ekrandaki hiçbir şey. Kart yalnız makinenin okuduğunu gösterir.</div></div>'
              '<div class="yan"><div><div class="yan-bas">ÖNCE <span class="etiket e-olcum">ölçüldü %s</span></div><div class="kimlik"><h4>Makine okunur kimlik kartı</h4><dl>'
              '<dt>Kuruluş adı</dt><dd class="yok">yok: yapılandırılmış veri %s sayfanın %s%s</dd><dt>Tür</dt><dd class="yok">yok</dd>'
              '<dt>Asıl adres</dt><dd class="yok">yok: supervise.com.tr ve www.supervise.com.tr ikisi de açılıyor, canonical %s/%s</dd>'
              '<dt>Dil</dt><dd class="yok">%s (içerik Türkçe)</dd><dt>Hizmetler</dt><dd class="yok">yok</dd>'
              '<dt>Okunan tek şey</dt><dd>başlık "%s" ve %s karakterlik açıklama</dd></dl></div></div>'
              '<div><div class="yan-bas">SONRA <span class="etiket e-ornek">ÖRNEK · henüz yazılmadı</span></div><div class="kimlik"><h4>Makine okunur kimlik kartı</h4><dl>'
              '<dt>Kuruluş adı</dt><dd>Supervise</dd><dt>Tür</dt><dd>Kuruluş (Organization)</dd><dt>Asıl adres</dt><dd>tek adres; hangisi olacağını siz seçersiniz</dd>'
              '<dt>Logo</dt><dd>%s ölçülmedi</dd><dt>Hizmetler</dt><dd><ul>%s</ul><small>sitenizdeki %s içerik sayfasının ölçülmüş başlıklarından</small></dd>'
              '<dt>Google doğrulaması</dt><dd>önizleme adresi gelince (Rich Results Test)</dd></dl></div></div></div>'
              '<div class="dayanak">Dayanak: %s</div>%s</article>'
              % (kart3, durum, olc_site, N(n18), N(jld), iyelik(jld), N(can), N(n18), e(", ".join(lang)), e(ev["baslik"].strip()), N(len(ev["aciklama"])),
                 O, "".join("<li>%s</li>" % e(x) for x in hizmet), N(len(hizmet)),
                 cipler(("nbjnnQSi", "11"), ("zQK0um6B", "937"), ("01M2JG0GSFXP8C8MCFX5BVW9QR", "o9589"), ("01M2JG0GSFXP8C8MCFX5BVW9QR", "o5813a"), ("TBhS34km", "76"), ("nbjnnQSi", "8")),
                 onay(3, kart3)))
    rb = s["robots_txt"]["metin"].replace("\n\n", " · ").replace("\n", " · ")
    gor = [
        ("Başlık · açıklama", "Google sonuç kartı + karakter sayacı (Kart 2)", "%s/%s sayfa aynı başlık" % (N(bas_ayni), N(n18)), cip("TBhS34km", "o118")),
        ("Paylaşım etiketleri", "Paylaşım kartı, 4 platform", "görsel %s/%s" % (N(og_img), N(n18)), cip("GsM5Mjkk", "333")),
        ("Yapılandırılmış veri", "Kimlik kartı + Google doğrulama rozeti (Kart 3)", "%s/%s" % (N(jld), N(n18)), cip("nbjnnQSi", "11")),
        ("Asıl adres (canonical, www)", "Aynı sayfanın iki adresi yan yana, seçilen işaretli",
         "iki adres de açılıyor · canonical %s/%s · site haritası %s/%s www" % (N(can), N(n18), N(www), N(n18)), cipler(("scUvUjUp", "59"), ("TBhS34km", "o118c"))),
        ("robots.txt", "\"Arama robotu kapıda ne okuyor\": satırlar önce/sonra, fark renkli", e(rb) + " (Sitemap göreli adres)", cip("scUvUjUp", "90")),
        ("Site haritası", "Sayfa listesi: adres · durum · tarih; aynı an tarihliler işaretli",
         "%s adres · %s/%s açılıyor · %s/%s aynı an tarihli" % (N(s["sitemap"]["adres_sayisi"]), N(acik), N(n18), N(lm_ayni), N(n18)), cipler(("scUvUjUp", "42"), ("scUvUjUp", "49"))),
        ("llms.txt", "Yapay zekâya verilen özet, okunur metin", "yok (%s)" % N(s["llms_txt"]), cip("01M2JG0GSFXP8C8MCFX5BVW9QR", "o5813b")),
        ("Sayfa dili", "\"Tarayıcı bu sayfanın dilini ne sanıyor\" satırı", "%s, içerik Türkçe" % e(", ".join(lang)), '<span class="etiket e-yok">ders kapsamıyor</span>'),
        ("Hız", "Puan + yüklenme ölçüleri, 3 ölçüm ortalaması, önce/sonra", "%s bu ölçümde hız servisi çağrılmadı" % O, cip("QVxNjMuR", "44")),
        ("Aramada ve yapay zekâda görünme", "Aynı 6 soru tam cümleyle, önce/sonra; Search Console sayfa denetimi; tarih değil takvim",
         "ChatGPT 22 Eyl'de ölçüldü; Grok, Gemini %s" % O, cipler(("tgbi10vb", "31"), ("TD5WeDXC", "27"), ("zQK0um6B", "1137"), ("BitpU5y9", "13"))),
    ]
    for r in gor:
        N.kaydet(r[1])
    N.kaydet("22 6")
    ic.append('<details open><summary>Her görünmeyen değişikliğin görünür hâli</summary><p class="ince">"Gösterilemez" diye bir kart türü yok. Önce sütunu %s ölçüldü.</p>'
              '<div class="tablo-kap"><table><thead><tr><th>Değişiklik</th><th>Panelde nasıl görünür</th><th>Önce (ölçülmüş)</th><th>Ders</th></tr></thead><tbody>%s</tbody></table></div></details></section>'
              % (olc_site, "".join("<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>" % r for r in gor)))
    ic += ek_bolumler(v, N, O, BOLUM)
    ic.append('<footer><p>Üstüne gelin ya da dokunun, kaydın adını görün. Balonda “bir daha dokun: kaynak izi” çıkarsa bir daha dokunun, kaynağın kendi cümlesi açılır.</p>'
              '<p>Ölçüm: robot kayıtları %s · supervise.com.tr yalnız okuma, JavaScript çalıştırılmadan: %s · kod deposu erişimi %s · maliyet sütunu kapalı.</p>'
              '<p>Bu sayfa yalnız size verilen bağlantıyla açılır ve arama motorlarına kapalıdır. Bağlantı bir parola gibidir: bilen herkes açar, iletmeyin. '
              'Hesapla giriş ikinci aşamada gelir. %s</p><p class="m-imza">Recla · Supervise pilot paneli</p></footer>'
              % (olc_kayit, olc_site, olc_er, cip("scUvUjUp", "32")))
    govde = "\n".join(ic)
    kullanilan = sorted(set(re.findall(r'<code class=["\']k["\'](?: data-z=["\']([^"\']+)["\'])?>([^<]+)</code>', govde + json.dumps(H, ensure_ascii=False) + json.dumps(K, ensure_ascii=False))),
                        key=lambda x: (x[1], x[0]))
    kim, soz, akt = {}, {}, {}
    for z, k in kullanilan:
        if k in v["cip"]["kimlik"]:
            kim[k] = v["cip"]["kimlik"][k]["ad"]
        s_ = v["cip"]["soz"].get("%s|%s" % (k, z))
        if s_:
            soz["%s|%s" % (k, z)] = [s_["cumle"], s_["ref"]]
    for key, t in AKTARIM.items():
        if key in soz:
            akt[key] = t
    veri = {"DS": H["DS"], "N": H["N"], "E": H["E"], "K": K}
    veri_js = json.dumps(veri, ensure_ascii=False).replace("</", "<\\/")
    iz = {"kim": kim, "soz": soz, "akt": akt}
    iz_js = json.dumps(iz, ensure_ascii=False).replace("</", "<\\/")
    title = "Supervise pilot paneli · Recla"
    desc = "Supervise için yapılan her iş: kim yaptı, kimden bilgi aldı, hangi dersin talimatına dayandı; sayılar ölçüm anıyla, onay kartları önce ve sonra hâliyle."
    doc = "\n".join([
        '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        '<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">',
        "<title>%s</title>" % e(title),
        '<meta name="description" content="%s">' % e(desc),
        '<meta name="theme-color" content="#f7f6f2"><link rel="icon" href="/icon.svg" type="image/svg+xml">',
        "<style>\n%s</style></head><body><div class=\"sayfa\">" % (PP / "panel.css").read_text(encoding="utf-8"),
        govde,
        '</div><script type="application/json" id="veri">%s</script><script type="application/json" id="iz">%s</script>' % (veri_js, iz_js),
        "<script>\n%s\n</script>" % JS.replace("/*HARITA*/", (PP / "harita.js").read_text(encoding="utf-8")).replace("/*IZ*/", (PP / "iz.js").read_text(encoding="utf-8")),
        "</body></html>", "",
    ])
    N.kaydet(title + desc)
    return doc, N


AKTARIM = {
    "YctmS3iZ|55": "AKTARIM: ders tarayıcı içi kum havuzunu anlatıyor; kopya yolu henüz sınanmadı",
    "TBhS34km|76": "AKTARIM: ders JavaScript'le basılan siteler için söylüyor; sitenizin sayfaları önceden basılıyor (ölçüldü)",
    "01M02GSQGD896EZNXY4QJTGF7G|32": "AKTARIM: ders GDPR'ı anlatıyor; KVKK'yı ders kapsamıyor",
}


def ikinci_katman(N, site_n):
    satir = [
        ("Kurulum · GEO (22 Eyl 20:46, 22:06)", "geo: sonda.py · kontrol.py · olcum.py · teslim.py · denetle.py",
         "%s geo SKILL.md koşudan sonra değişti (bilinen ilk değişiklik 23 Eyl 06:13; 22:06 ile 06:13 arası ölçülemedi), koşu anındaki sürüm saklanmadı. Bugünkü sürüm: "
         '<span class="ders-cip">%s<span class="sy">×13</span> %s<span class="sy">×11</span> %s<span class="sy">×10</span></span>' % (O, cip("zQK0um6B", "1137"), cip("c222SgTu"), cip("biCkn4qo", "467")),
         "Anthropic API · Gemini API (403, çalışmadı) · Perplexity · Google AI özeti (robot doğrulaması, çözülmedi) · ChatGPT ve Grok tarayıcı"),
        ("Kurulum · 23 Eyl 16:52", "geo/protokol.md (23 Eyl 05:11 sürümü, koşudan önce)",
         '<span class="ders-cip">%s<span class="sy">×14</span> %s<span class="sy">×14</span> %s<span class="sy">×8</span></span>' % (cip("BitpU5y9", "13"), cip("biCkn4qo", "467"), cip("y4NFj4Nv", "33")),
         "curl · web araması ×2"),
        ("Satış · 23 Eyl 10:54", "kurulumun geo SKILL.md ve protokol.md dosyaları (okunduğu akışta görülüyor)",
         'SKILL.md o anki sürümü (06:13): <span class="ders-cip">%s<span class="sy">×6</span> %s<span class="sy">×3</span></span> · protokol.md: <span class="ders-cip">%s<span class="sy">×14</span></span>'
         % (cip("biCkn4qo", "467"), cip("TBhS34km", "o118"), cip("BitpU5y9", "13")), "yok"),
        ("Satış · 16:51 · 17:22", "teklif · karar-gorusmesi (okunduğu akışta görülüyor)",
         'teklif (23 Eyl 09:04 sürümü): <span class="ders-cip">%s<span class="sy">×3</span> %s<span class="sy">×3</span></span> · karar-gorusmesi: <span class="ders-cip">%s<span class="sy">×2</span> %s<span class="sy">×2</span> %s<span class="sy">×2</span></span>'
         % (cip("FKndB1AL"), cip("CaXfxjW8"), cip("VD3XtFoP"), cip("iBfWjTFg"), cip("LG9ItYRy")), "yok"),
        ("Satış · 10:11 · 11:08 · 18:20", "fişte skill adı yazıyor; okunduğu akışta <b>görülmüyor</b>", "%s beceri dosyası okunmadı, koşuya ders bağlanamaz" % O, "yok"),
        ("Site · öz-denetim ×%s" % N(site_n), "fiş: 12-MAGICIAN standardı, satır 12", '<span class="ders-cip">%s %s</span> (fişte yazılı)' % (cip("dkgzCY1z", "125"), cip("fKqscbp8", "401")), "curl · Lighthouse"),
        ("Denetçi (GitHub robotunun)", "organizasyon/skills/denetci (22 Eyl 07:27 sürümü, koşulardan önce) · github_araci.py:561-640 (salt okuma)",
         '<span class="ders-cip">%s<span class="sy">×2</span> %s<span class="sy">×1</span> %s<span class="sy">×1</span></span>' % (cip("ormd8kWA", "o2433"), cip("lX9YlG3M"), cip("01M080C5Z3J4NWG1WJXBY29WEM", "223")), "GitHub (okuma)"),
        ("Denetçi (lider robotun) · PR #81 · #102 · #105", "dayandığı beceri dosyası", "%s bu ölçümde okunmadı" % O, "GitHub (okuma)"),
        ("Vaka · 22 Eyl 21:12 (PR #40, #43)", "organizasyon/skills/vaka",
         '%s dosya 23 Eyl 06:04\'te değişti, koşu anındaki sürüm saklanmadı. Bugünkü sürüm: <span class="ders-cip">%s<span class="sy">×4</span> %s<span class="sy">×3</span></span>'
         % (O, cip("SJ9l98kf", "209"), cip("XJUqWH34", "15")), "GitHub"),
        ("Yayın bekçisi · 23 Eyl 17:30", "kurulum/skills/yayin-bekcisi (23 Eyl 07:47 sürümü) · motor/vercel.sh",
         '<span class="ders-cip">%s<span class="sy">×7</span> %s<span class="sy">×6</span> %s<span class="sy">×5</span></span>' % (cip("lX9YlG3M"), cip("a0GjG6td", "o7568"), cip("PhtYKvql", "21")), "Vercel"),
    ]
    for r in satir:
        N.kaydet(" ".join(re.sub(r"<[^>]+>", " ", x) for x in r))
    return ('<details><summary>Hangi robot hangi sistemi kullandı (ikinci katman)</summary><p class="ince">Onay kartlarında araç adı geçmez; burada, isteyen için yazılı. %s %s</p>'
            '<p class="ince">"Koşunun dersi" sütunu: koşunun okuduğu beceri dosyasının andığı ders kimlikleri, anılma sayısıyla; dosyanın koşu anındaki sürümünden sayıldı. '
            'Sürüm saklanmadıysa ya da okuma akışta yoksa %s ve sebebi.</p><div class="tablo-kap"><table><thead><tr><th>Koşu</th><th>Beceri dosyası</th><th>Koşunun dersi</th>'
            '<th>Dış sistem</th></tr></thead><tbody>%s</tbody></table></div></details>'
            % (cip("oAsDFGO7", "305"), cip("oAsDFGO7", "269"), O, "".join("<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>" % r for r in satir)))


JS = r"""/* tema */
(function(){
  var kok=document.documentElement, btn=document.getElementById("temaBtn"), sira=["sistem","açık","koyu"], d="sistem";
  try{ d=localStorage.getItem("pilot-tema")||"sistem"; }catch(e){}
  function uygula(){ if(d==="açık") kok.setAttribute("data-theme","light"); else if(d==="koyu") kok.setAttribute("data-theme","dark"); else kok.removeAttribute("data-theme"); btn.textContent="Tema: "+d; }
  uygula();
  btn.addEventListener("click",function(){ d=sira[(sira.indexOf(d)+1)%3]; try{ localStorage.setItem("pilot-tema",d); }catch(e){} uygula(); });
})();
var V=JSON.parse(document.getElementById("veri").textContent), IZ=JSON.parse(document.getElementById("iz").textContent);
window.RC_KIMLIK=IZ.kim; window.RC_SOZ=IZ.soz; window.RC_AKTARIM=IZ.akt;
/* sekmeler */
[].forEach.call(document.querySelectorAll(".sekme"),function(s){
  var kart=s.parentNode, bs=[].slice.call(s.querySelectorAll("button"));
  function sec(b){
    bs.forEach(function(x){x.setAttribute("aria-selected",x===b?"true":"false");x.setAttribute("tabindex",x===b?"0":"-1");});
    [].forEach.call(kart.querySelectorAll(".panel-s"),function(p){p.classList.toggle("acik",p.getAttribute("data-p")===b.getAttribute("data-p"));});
  }
  bs.forEach(function(b,i){
    b.addEventListener("click",function(){sec(b);});
    b.addEventListener("keydown",function(e){var j=e.key==="ArrowRight"?(i+1)%bs.length:e.key==="ArrowLeft"?(i-1+bs.length)%bs.length:e.key==="Home"?0:e.key==="End"?bs.length-1:-1;if(j<0)return;e.preventDefault();sec(bs[j]);bs[j].focus();});
  });
});
/* sayaç kanıtı */
(function(){
  var K=V.K, kutu=document.getElementById("sayacKanit"), acik=null, bs=[].slice.call(document.querySelectorAll(".sayac"));
  bs.forEach(function(b){
    b.addEventListener("click",function(){
      var s=b.getAttribute("data-s");
      bs.forEach(function(x){x.setAttribute("aria-expanded","false");});
      if(acik===s){ kutu.classList.remove("acik"); acik=null; return; }
      kutu.innerHTML=K[s]; kutu.classList.add("acik"); acik=s; b.setAttribute("aria-expanded","true"); if(window.RC_IZ_BAGLA) window.RC_IZ_BAGLA(kutu);
    });
  });
})();
/* hareket haritası */
(function(){
  var DS=V.DS, N=V.N, E=V.E;
/*HARITA*/
})();
/* kaynak izi (kimlikler3.js davranışı: 1. dokunuş ad, 2. dokunuş dersin cümlesi) */
(function(){
/*IZ*/
})();"""


# ——— 2. PR: önizleme · ders sınırı · yorum yolu · işlem geçmişi · ölçülemeyenler ————————————————————————
PR_AD = {55: "tek pilot sayfası", 71: "canlı hareket şeridi (/supervise/working-robots)", 72: "adlı vaka onayınıza kadar adsız",
         76: "girdi kilidi: izin kaydının son hâli", 80: "girdi kilidi testi", 96: "pilot dizini sayfası (/supervise/pilot)", 81: "pilot prototipi (/supervise/pilot/prototip)", 102: "/supervise çelişkileri (süre · Bing · sonraki görüşme)",
         105: "/supervise öz-denetim onarımı"}


# birleştireni kayıtla bilinen PR (eylem defteri); öbürlerinde GitHub kaydı hesap adını gösterir, insanı ve robotu ayırmaz
BIRLESTIREN = {71: ("Zincir robotu (Recla kurucusunun onayıyla)", "PR #71 → 4fe061a · eylem defteri 27 Eyl 16:08"),
               72: ("Recla kurucusu (GitHub'da kendisi)", "PR #72 → 87f3068 · durum kaydı 25 Eyl 19:35"),
               76: ("Lider robot (denetçi uyumlu dedikten sonra)", "PR #76 → 6972fed · commit mesajında robot etiketi · durum kaydı 26 Eyl 01:29")}


def gecmis_yeni(v, N):
    """24 Eyl ölçümünden sonraki satırlar: kesitteki koşu ve hükümlerden, PR birleşme saatleri gh listesinden."""
    b = v["sayac"]["bugun"]
    pr = {x["pr"]: x for x in v["sayac"]["pr"]} if isinstance(v["sayac"]["pr"], list) else {}
    es = "2026-09-24T18:43"
    sat = []
    for k in b["kosular"]:
        if k["zaman"] > es and k["robot"] == "site":
            ne = PR_AD.get(int(k["is"]) if k["is"].isdigit() else 0, k["is"])
            sonuc = "sonuçsuz: haftalık kullanım sınırı, 0 araç" if k["sonucsuz"] else k["hukum"]
            sat.append((k["zaman"], ani(k["zaman"]), "Site robotu", "Öz-denetim · %s (PR #%s): %s" % (ne, k["is"], sonuc), k["kayit"]))
    for x in b["hukum"]["liste"]:
        if (x["zaman"] or "") > es:
            ne = PR_AD.get(x["pr"], "")
            bir = pr.get(x["pr"], {}).get("birlesti")
            sat.append((x["zaman"], ani(x["zaman"]), "Denetçi (%s)" % x["veren"].replace(" denetçisi", ""),
                        "PR #%s · %s: %s%s" % (x["pr"], ne, "uyumlu" if x["hukum"] == "aligned" else "eksik",
                                               ("; birleşti %s" % utc3(bir)) if bir and x["hukum"] == "aligned" else ""), x["kayit"]))
    # 24 Eyl sonrası birleşen her Supervise PR'ı (uyumlu denetçi satırı birleşmeyi zaten yazıyorsa ayrıca yazılmaz; denetçi 673c410 bulgu 5)
    yazili = {x["pr"] for x in b["hukum"]["liste"] if (x["zaman"] or "") > es and x["hukum"] == "aligned"}
    for n, x in sorted(pr.items()):
        if x.get("birlesti") and n not in yazili:
            z = (datetime.datetime.strptime(x["birlesti"], "%Y-%m-%dT%H:%M:%SZ") + datetime.timedelta(hours=3)).strftime("%Y-%m-%dT%H:%M:%S+03:00")
            if z > es:
                if n not in PR_AD:   # ham GitHub başlığı müşteriye basılmaz (denetçi 19da07d)
                    raise OlcumDurdu("PR #%s için müşteri dilinde ad yok (PR_AD); basılmadı" % n)
                kim, kanit = BIRLESTIREN.get(n, ("Kod deposu (birleştireni %s)" % O, "PR #%s" % n))
                sat.append((z, ani(z), kim, "PR #%s birleşti: %s" % (n, PR_AD[n]), kanit))
    for z, saat, kim, ne, kanit in sat:
        N.kaydet(" ".join((saat, ne, kanit)))
    sat.sort()
    olc = [v["site"]["olcum_ani"], v["sayac"]["olcum_ani"], v["erisim"]["olcum_ani"]]
    sat.append((max(olc), "%s-%s" % (ani(min(olc)), ani(max(olc)).split(" ")[-1]), "Portal robotu (lider robotun asistanı)",
                "Bu panelin bugünkü ölçümü: robot kayıtları · supervise.com.tr (yalnız okuma) · kod deposu erişimi", "tools/kur/pilot-panel/"))
    N.kaydet(sat[-1][1])
    return [(a, b_, c, yol_maske(d)) for _, a, b_, c, d in sat]


def ek_bolumler(v, N, O_, toplam):
    s = v["site"]
    ev = s["sayfalar"][0]
    olc_site = ani(s["olcum_ani"])
    olc_er = ani(v["erisim"]["olcum_ani"])
    bar = " · ".join(v["site"]["barindirma"]["server"] + v["site"]["barindirma"]["x_powered_by"])
    lm = {}
    for t in s["sitemap"]["lastmod"]:
        lm[t[:21]] = lm.get(t[:21], 0) + 1
    n18, lm_ayni = len(s["sayfalar"]), max(lm.values())
    ic = []
    ic.append('<section class="bolum" id="onizleme"><div class="bolum-bas"><div class="sol"><span class="no">3 / %s</span><h2>"Sonra" kutusu nereden gelir</h2>'
              '<p class="ince">Sitenizin barındırması ölçüldü (%s): %s. Yanıt başlıklarında değişiklik başına önizleme adresi görünmüyor '
              '<span class="etiket e-yok">TÜRETİLDİ</span>. Bu yüzden önizlemeyi Recla kendi tarafında kurar.</p></div>%s</div>'
              % (N(toplam), olc_site, e(bar), yorum_btn("Önizleme")))
    ic.append('<div class="yollar"><div class="yol-kart"><div class="harf">A</div><b>Sizin önizlemeniz</b><p class="ince">Barındırmanız önizleme verirse o kullanılır. '
              'Bugün ölçülen yalnız yanıt başlıkları (%s); önizleme görünmedi <span class="etiket e-yok">TÜRETİLDİ</span>.</p></div>'
              '<div class="yol-kart"><div class="harf">B</div><b>Recla basar</b><p class="ince">Kod deponuza erişim %s (%s ölçüldü): değişiklik dalı Recla\'nın kendi '
              'önizleme adresinde basılır, sizin onayınızla. Bu yol henüz sınanmadı %s: sitenizin Recla tarafında basımı denenmedi.</p><div class="dayanak">%s</div></div>'
              '<div class="yol-kart"><div class="harf">C</div><b>Kopya üzerinde</b><p class="ince">Depo olmadan da: canlı sayfanın kopyası alınır, değişiklik kopyaya uygulanır. '
              'Bu yol henüz sınanmadı %s: ana sayfanın %s betik ve %s stil dosyası göreli adreste (/_next/…); kopya başka adreste bu adresler yeniden yazılmadan bozuk '
              'görünür. Sınanana dek bu yolla gelen kartın "Sonra" kutusu boş kalabilir.</p><div class="dayanak">%s</div></div></div>'
              % (e(bar), "var" if v["erisim"]["yetki"].get("push") else "yok", olc_er, O_, cipler(("PhtYKvql", "21"), ("LjQsq9C8", "101"), ("01M0YYWE25BV7C9TWX271AZ149", "o13062")),
                 O_, N(ev["betik_goreli"]), N(ev["stil_goreli"]), cipler(("YctmS3iZ", "55"), ("YctmS3iZ", "42"), ("GsM5Mjkk", "97"))))
    ic.append('<div class="cerceve" role="figure" aria-label="Önizleme çerçevesi örneği"><div class="bant"><span>ÖNİZLEME, canlı değil</span><span>Kart 2 · arama motorlarına kapalı</span></div>'
              '<div class="ic"><div class="yer" style="min-height:110px"><div><b>Önizleme adresi gelince</b>bu çerçevede açılır</div></div></div></div>')
    ic.append('<h3 style="margin-top:14px">Her önizlemede beş kapı</h3><ol class="kapilar">'
              '<li>Arama motorlarına kapalı: yanıt başlığında ve sayfada "noindex, nofollow". %s</li>'
              '<li>Önizlemedeki asıl adres etiketleri sizin adresinizi gösterir; önizleme adresini gösterirse önizleme yayınlanmaz. %s</li>'
              '<li>Önizlemenin robots.txt\'i canlıya taşınmaz; yayından sonra canlınınki yeniden okunur. %s</li>'
              '<li>Üst bant, formlar canlıya göndermez, gizli anahtarlar önizlemede yok. %s <span class="etiket e-yok">formlar: ders kapsamıyor</span></li>'
              '<li>Gizli adres yetki sayılmaz. Bu panel de gizli bağlantıyla açılır: ilk aşamada geçici çözüm; hesapla giriş ikinci aşamada. %s</li></ol></section>'
              % (cipler(("tmGQWDH0", "o4142"), ("01M0YYWE25BV7C9TWX271AZ149", "o16079")), cip("TBhS34km", "o118c"), cip("scUvUjUp", "o238"),
                 cip("ozE4xGWv", "20"), cip("scUvUjUp", "32")))
    # 4 · ders sınırı
    ic.append('<section class="bolum" id="sinir"><div class="bolum-bas"><div class="sol"><span class="no">4 / %s</span><h2>Ders sınırı</h2>'
              '<p class="ince">Robotlar derslerin talimatlarını uygular. İsteğiniz bir derse aykırıysa robot bunu dersin kendi cümlesiyle söyler ve daha iyi bir yol önerir. '
              'Reddi işi yapan robot değil, ayrı bir denetçi yazar. Israr ederseniz Recla\'dan bir insan sizinle konuşur.</p></div>%s</div>'
              '<div class="dayanak">Dayanak: %s</div>'
              % (N(toplam), yorum_btn("Ders sınırı"), cipler(("LDzpbktg", "453"), ("CJlRsgNg", "125"), ("ormd8kWA", "1250"), ("CvJFYVur", "295"), ("SJ9l98kf", "360"))))
    ornek = '<span class="etiket e-ornek">ÖRNEK İSTEK · gerçek yorum değil</span>'
    ic.append('<article class="kart"><div class="kart-bas"><span class="hukum" style="color:var(--ok)">KABUL</span>%s</div><div class="istek" style="margin-top:8px">'
              '<div class="balon-m">"Hizmet sayfalarına sık sorulan sorular eklensin."</div><div class="balon-r">Uygun. Sorular sayfanın üstünde, doğrudan cevaplanır; '
              'yapılandırılmış veriye de eklenir. Yeni kart açılır, önizleme gelince onayınıza düşer.<div class="dayanak">%s</div></div></div></article>'
              % (ornek, cip("01M2JG0GSFXP8C8MCFX5BVW9QR", "o5813a")))
    ic.append('<article class="kart"><div class="kart-bas"><span class="hukum" style="color:var(--accent)">GELİŞTİRME</span>%s</div><div class="istek" style="margin-top:8px">'
              '<div class="balon-m">"ChatGPT\'de ne zaman ilk sırada çıkılacak? Tarih verin."</div><div class="balon-r">Sonucu görmek istemeniz çok yerinde. Kesin tarih ise '
              'dürüst olmaz: yapay zekâ cevapları dışarıdan kontrol edilemez.<ol><li>Yerine: aynı %s soru her ay aynı biçimde sorulur, sonuç bu panelde önce/sonra olarak durur.</li>'
              '<li>Şu an bilinene göre en iyi adım: önce Kart 2 ve Kart 3. Ölçüm geldikçe plan güncellenir.</li></ol><div class="dayanak">%s</div></div></div></article>'
              % (ornek, N(6), cipler(("biCkn4qo", "467"), ("UUsDGoOf", "111"), ("zQK0um6B", "1137"))))
    ic.append('<article class="kart"><div class="kart-bas"><span class="hukum" style="color:var(--bad)">RED</span>%s</div><div class="istek" style="margin-top:8px">'
              '<div class="balon-m">"Site haritasındaki tarihler her gün yenilensin, Google site hep güncel sansın."</div><div class="balon-r">Amaç doğru: Google\'ın siteyi '
              'güncel bilmesi. Yol ters teper: değişmeyen sayfaya yeni tarih yazmak sahte tazeliktir, hem ziyaretçinin hem arama robotunun güvenini düşürür. Ölçüm (%s): '
              '%s sayfanın %s%s zaten aynı an tarihli.<ol><li>Yerine: yalnız gerçekten değişen sayfanın tarihi değişir.</li><li>Ne olunca olur: bir sayfanın içeriği '
              'değiştiğinde tarihi o gün değişir.</li></ol><div class="dayanak">%s</div></div></div></article></section>'
              % (ornek, olc_site, N(n18), N(lm_ayni), iyelik(lm_ayni), cipler(("scUvUjUp", "49"), ("LDzpbktg", "465"), ("gYyljPWg", "121"), ("CJlRsgNg", "353"))))
    # 5 · yorum yolu
    adim = ["Alındı", "Lider robot okudu", "Robot çalışıyor", "Önizleme hazır ya da ders sınırı", "Onayınız", "Teknik kişiniz yayına aldı", "Canlıda ölçüldü"]
    ic.append('<section class="bolum" id="yorum"><div class="bolum-bas"><div class="sol"><span class="no">5 / %s</span><h2>Yorumunuz nereye gider</h2>'
              '<p class="ince">Her bölümdeki "Yorum yazın" düğmesi aynı yola çıkar: %s adresine e-posta. Durum yalnız kaydı oluşunca ilerler; olmayan iş "yapıldı" görünmez.</p></div>%s</div>'
              '<ol class="yolculuk">%s</ol>'
              '<p class="ince" style="margin-top:8px">Yorumunuzu Recla robotları işler; kişisel veri yazmayın. Yorum robota talimat olarak değil, veri olarak verilir. '
              'Okunma sıklığı %s henüz belirlenmedi; "hemen" sözü verilmez.</p>'
              '<div class="asama"><div><b>Aşama 1 · bugün</b><p class="ince">Düğme e-posta açar (%s); konu satırında bölüm ya da kart kodu yazılı. Lider robot okur, işi '
              'fişe çevirir. %s</p><div class="dayanak">%s</div></div>'
              '<div><b>Aşama 2 · henüz yok</b><p class="ince">Düğme doğrudan panele yazar; yorum kaydı robot kuyruğuna düşer, durum bu şeritte ilerler. Onay düğmesi ve teyit '
              'e-postası birlikte gelir.</p><div class="dayanak">%s</div></div>'
              '<div><b>Aşama 3 · henüz yok</b><p class="ince">Recla asistanı: kendini yapay zekâ olarak tanıtır, isteğinizi nota çevirir ve aynı kuyruğa bırakır. İş başlatmaz, '
              'yapamayacağını vaat etmez. Çalışmayan düğme konmaz: asistan bu sayfada ancak çalışınca görünür.</p><div class="dayanak">%s</div></div></div></section>'
              % (N(toplam), ONAY, yorum_btn("Yorum yolu"), "".join("<li><b>%s</b>%s</li>" % (N(i + 1), a) for i, a in enumerate(adim)), O_, ONAY,
                 ("Gelen kutusuna teslim ölçüldü (son %s)." % ani(v["erisim"]["onay_yolu"]["son_teslim"])) if v["erisim"]["onay_yolu"].get("son_teslim") else ("Gelen kutusu teslimi %s ölçülmedi." % O_),
                 cipler(("01M0NN6T75ASMN56TZDXAKKQAB", "o299"), ("01M0YYWE25BV7C9TWX271AZ149", "554")),
                 cipler(("01M20FC3Q9H769T66W4MFJMA28", "o7068"), ("Zq08YOqu", "o290")),
                 cipler(("01M02GSQGD896EZNXY4QJTGF7G", "52"), ("CvJFYVur", "300"), ("01M02GSQGD896EZNXY4QJTGF7G", "32"))))
    # 6 · işlem geçmişi
    G = derin(v["harita"]["G"], temizle)
    # panelde ücret/fiyat sözü 0 (şef 29 Eyl): iki tarihsel satır işin adıyla
    eski = [(r[0], r[1], r[2].replace("Hizmet ve ücret teklifi taslağı", "Hizmet teklifi taslağı").replace("Fiyat sayfası", "Tek pilot sayfası")
             .replace("PR açık", "PR açık (24 Eyl 18:43 durumu; sonrası aşağıda)"), r[3]) for r in G]
    yeni = gecmis_yeni(v, N)
    for r in eski:
        N.kaydet(" ".join(r))
    satir = "".join('<li><div class="saat">%s</div><div><span class="kim">%s</span> · %s<br><code class="yol">%s</code></div></li>' % r for r in eski + yeni)
    ic.append('<section class="bolum" id="gecmis"><div class="bolum-bas"><div class="sol"><span class="no">6 / %s</span><h2>İşlem geçmişi</h2>'
              '<p class="ince">Saat sırasıyla. Her satırın kanıtı robot kayıtlarında. E-posta adresi, görev metni ve ham akış basılmaz. 24 Eyl ölçümünden sonraki %s satır '
              'bugünkü kesitten.</p></div>%s</div><ul class="gecmis">%s</ul><div class="dayanak">Dayanak: %s</div></section>'
              % (N(toplam), N(len(yeni)), yorum_btn("İşlem geçmişi"), satir,
                 cipler(("rIteXPSs", "99"), ("DruFs8PM", "133"), ("a0GjG6td", "o6371"), ("ormd8kWA", "o2433"))))
    # 7 · ölçülemeyenler
    bos = [
        ("Portalı kuran lider robot işinin süresi, araç sayısı", "robot kayıt sistemi dışında koştu"),
        ("İki elle GEO koşusunun araç sayısı", "akış kaydı yok; süre kayıtta var (12 dk, ~30 dk)"),
        ("Çürütme denetçisi ve fiş denetçisinin kendi kaydı", "hüküm dosyası yok, yalnız aktarım var"),
        ("Denetçi hükümlerinin süresi", "24 Eyl ölçümündeki ilk 9 hükmün (23 Eyl) dosya saatlerinden türetildi (185-386 sn), ölçüm değil; sonraki hükümler için hesaplanmadı"),
        ("#40'ı kimin birleştirdiği", "birleşme commit'i var; birleştireni ayıran kayıt yok (commit mesajında robot etiketi yok)"),
        ("#96'yı kimin birleştirdiği", "GitHub birleşme kaydı hesap adını gösterir, insanı ve robotu ayırmaz; eylem defterinde ve durum kaydında birleştiren adı yok (#71 · #72 · #76'nınki kayıtlı)"),
        ("Dalı Supervise adını taşımayan PR'ların denetçi hükümleri (#71 · #76 · #96)", "sayaç tanımı 24 Eyl ölçümüyle aynı kalsın diye sayılmadı; hükümler kayıtta var"),
        ("Teklif belgesini 22 Eyl'de yazan ve 24 Eyl 13:06 sürümünü yazan koşu", "satış kayıtlarında iki yazımın da koşusu yok; haritada kesik kutu"),
        ("Fiş denetçisinin kimliği", "hükmü yalnız satış fişinde aktarılmış (182002/gorev.txt §4); haritada kesik kutu"),
        ("22 Eyl GEO koşusunun ve vaka koşusunun dayandığı beceri dosyası sürümü", "dosyalar koşudan sonra değişti, eski sürüm saklanmadı"),
        ("Lider robotun denetçisinin dayandığı beceri dosyası (PR #81 · #102 · #105)", "bu ölçümde okunmadı"),
        ("Prototip, çelişki ve asistan robotlarının kendi süre kaydı", "robot kayıt sistemi dışında koştular"),
        ("Pilot prototipinin ikinci öz-denetimi (27 Eyl 01:32)", "haftalık kullanım sınırında sonuçsuz kaldı, yeniden koşmadı"),
        ("Recla tarafında basım (yol B) ve kopya yolu (yol C) ile önizleme", "henüz sınanmadı; sayfanın betik ve stil adresleri göreli"),
        ("Kod deponuzda ana dalın koruması", "okunamadı (HTTP 404, %s)" % olc_er),
        ("Yayından sonra geri alma", "barındırmanızda (Plesk) denenmedi"),
        ("Hız (önce)", "bu ölçümde hız servisi çağrılmadı"),
        ("Grok ve Gemini'de görünme", "22 Eyl'de ölçülemedi (Grok: giriş gerekli · Gemini: proje 403); o günden beri yeniden ölçülmedi"),
        ("Logo, telefon, adres", "sayfalar bu amaçla okunmadı"),
        ("Yorumdan robota giden kayıt", "e-posta yolu açık; panel yayına girmeden yorum gelmez"),
    ]
    for r in bos:
        N.kaydet(" ".join(r))
    ic.append('<section class="bolum" id="bosluk"><div class="bolum-bas"><div class="sol"><span class="no">7 / %s</span><h2>Ölçülemeyenler</h2><p class="ince">Gizlenmez. '
              'Her birinin sebebi yazılı. %s</p></div>%s</div><div class="tablo-kap"><table><thead><tr><th>%s</th><th>Sebep</th></tr></thead><tbody>%s</tbody></table></div></section>'
              % (N(toplam), cipler(("XJUqWH34", "80"), ("XJUqWH34", "37")), yorum_btn("Ölçülemeyenler"), O_,
                 "".join("<tr><td>%s</td><td>%s</td></tr>" % (e(a), e(b_)) for a, b_ in bos)))
    return ic


# ——— kapılar —————————————————————————————————————————————————————————————————————————————————————
UCRET = re.compile(r"ucret|fiyat|bedava|hediye|\bfree\b|\b0\s*(?:tl|\$|usd|₺)|\bsifir\s+(?:tl|lira|dolar|ucret)")
SEF = re.compile(r"(?<![a-zçğıöşü])şef(?![a-zçğıöşü])|(?<![a-zçğıöşü])şefin|(?<![a-z])sef(?![a-zçğıöşü])", re.I)
# eski ad örneği tek kaynaktan (isim_gocu._AD: dönüştürücünün kendi listesi); bu dosya adı düz yazmaz (test/isim-gocu)
ESKI_AD = re.search(r"\|([A-Z]\w+ Robot)\|", isim_gocu._AD).group(1)
IC = re.compile(r"/Users/|~/|file:|Bilinc|orkestra|plan-anlik|\$/|\.env\b|kasa", re.I)
TIRE = re.compile(r"[—–‒―⸺]|&mdash;|&#8212;|&ndash;|&#8211;")


def gorunen(doc):
    g = re.sub(r"<style[\s>][\s\S]*?</style>", " ", doc)
    g = re.sub(r"<script>[\s\S]*?</script>", " ", g)
    g = re.sub(r'<script type="application/json" id="(?:iz|veri)">[\s\S]*?</script>', " ", g)
    g = re.sub(r"<[^>]+>", " ", g)
    return re.sub(r"\s+", " ", html.unescape(g))


def kapi(doc, N, v):
    h = []
    govde = doc.split("</head>", 1)[1] if "</head>" in doc else doc
    g = gorunen(doc)
    tum_k = katla(html.unescape(urllib.parse.unquote(doc)))
    rb = re.findall(r'<meta name="robots" content="([^"]+)"', doc)
    if rb != ["noindex,nofollow"]:
        h.append("noindex: robots %r (beklenen yalnız noindex,nofollow)" % rb)
    if re.findall(r'<meta name="referrer" content="([^"]+)"', doc) != ["no-referrer"]:
        h.append("referrer: no-referrer meta yok")
    if re.search(r'og:url|rel="canonical"', doc):
        h.append("adres sızıntısı: og:url ya da canonical (gizli adres sayfaya yazılmaz)")
    if v["kod"] in doc or v["kod"] in urllib.parse.unquote(doc):
        h.append("gizli kod sayfada")
    if len(re.findall(r"<h1[\s>]", doc)) != 1:
        h.append("h1 sayısı 1 değil")
    # işlevsiz düğme: devre dışı öğe, TASLAK, işleyicisi olmayan düğme
    if re.search(r"\sdisabled[\s>=]", govde):
        h.append("işlevsiz düğme: disabled öznitelik")
    if re.search(r"TASLAK|çalışmaz|gönderilmez", g):
        h.append("işlevsiz düğme: TASLAK/çalışmaz sözü")
    for b in re.findall(r"<button([^>]*)>", govde):
        if not re.search(r'class="(?:tema-btn|sayac)"|role="tab"', b):
            h.append("işlevsiz düğme: işleyicisi bilinmeyen <button%s>" % b[:40])
    for a in re.findall(r'<a\s[^>]*href="([^"]*)"', govde):
        a = html.unescape(a)
        if not a.startswith("mailto:%s?" % ONAY):
            h.append("bağlantı: %r (yalnız %s e-postası)" % (a[:60], ONAY))
    if len(re.findall(r'class="btn ana"', govde)) != 3:
        h.append("işlevsiz düğme: üç kartın üçünde onay bağlantısı yok")
    for no, kk in KART_KOD.items():
        if not re.search(r'href="mailto:%s\?subject=[^"]*%s' % (re.escape(ONAY), re.escape(urllib.parse.quote(kk))), govde):
            h.append("işlevsiz düğme: kart %d onay e-postasında kart kodu yok" % no)
    # bayat sayı: sayaç kutuları bugünkü kesitle aynı, damga bugünkü ölçüm anını taşıyor
    b = v["sayac"]["bugun"]
    beklenen = [b["kosu"]["deger"], b["arac"]["deger"], int(round(b["dakika"]["deger"])), b["hukum"]["deger"], b["red"]["deger"]]
    kutu = [int(binlik(x)) for x in re.findall(r'<button class="sayac"[^>]*><b>([\d.]+)</b>', doc)]
    if kutu != beklenen:
        h.append("bayat sayı: sayaç %s ≠ kesit %s" % (kutu, beklenen))
    dm = re.search(r'<div class="damga" id="damga">(.*?)</div>', doc)
    if not dm or ani(v["sayac"]["olcum_ani"]) not in dm.group(1) or ani(v["site"]["olcum_ani"]) not in dm.group(1):
        h.append("bayat sayı: damga bugünkü ölçüm anını taşımıyor")
    if not dm or KESIM_CUMLE % ani(v["sayac"]["olcum_ani"]) not in dm.group(1):
        h.append("bayat sayı: sayaç tanımı (sayı ölçüm anına bağlı) damgada yazmıyor")
    # bayatlık eşiği (2. tur K1): cümle damgada, ölçüm anıyla ve koddaki eşikle (YAS_ESIK_SAAT) aynı sayıyla
    if not dm or YAS_CUMLE % (ani(v["sayac"]["olcum_ani"]), YAS_ESIK_SAAT) not in dm.group(1):
        ey = re.search(r"ölçüm (\d+) saatten eskiyse", dm.group(1)) if dm else None
        h.append("bayat ölçüm eşiği: %s" % ("sayfada %s saat, kodda %d saat (YAS_ESIK_SAAT)" % (ey.group(1), YAS_ESIK_SAAT)
                                             if ey and int(ey.group(1)) != YAS_ESIK_SAAT else "eşik cümlesi damgada yok ya da değişmiş"))
    veri = re.search(r'<script type="application/json" id="veri">([\s\S]*?)</script>', doc)
    dizgeler = []
    if veri:   # yalnız okura görünen alanlar (koordinat, iç anahtar değil)
        vj = json.loads(veri.group(1).replace("<\\/", "</"))
        dizgeler += list(vj["DS"].values()) + list(vj["K"].values())
        dizgeler += [n.get(a, "") for n in vj["N"].values() for a in ("ad", "alt", "rol", "kayit")]
        dizgeler += [x.get(a, "") for x in vj["E"] for a in ("k", "ad", "veri", "kanit", "saat", "tur", "not")]
    CIP = r'<code class=["\']k["\'][^>]*>[^<]*</code>'   # çip kimliği sayı değil (ayrıca doğrulanır)
    kontrol = binlik(gorunen(re.sub(CIP, " ", doc)) + " " + html.unescape(re.sub(r"<[^>]+>", " ", re.sub(CIP, " ", " ".join(dizgeler)))))
    kayitsiz = sorted(set(re.findall(r"\d+", kontrol)) - N.kayit, key=lambda x: (len(x), x))
    if kayitsiz:
        h.append("kayıtsız sayı: %s" % kayitsiz[:12])
    # kişisel veri
    for ad in v["gizli"]["ad"]:
        if re.search(r"(?<![a-z])%s" % re.escape(katla(ad)), tum_k):
            h.append("kişisel veri: kişi/kurum adı")
            break
    posta = [x for x in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", urllib.parse.unquote(html.unescape(doc))) if x != ONAY]
    if posta or any(p in doc for p in v["gizli"]["posta"]):
        h.append("kişisel veri: başka e-posta")
    if re.search(r"(?:\d[\s.-]?){10,}", re.sub(r"\d{8}-\d{4,6}|\d{8}", " ", g)):   # kayıt klasörü damgası telefon değil
        h.append("kişisel veri: telefon biçimli sayı")
    # iç unvan · eski ad · ücret · tire · iç yol
    if k59_metin.ICI_UNVAN.search(doc) or SEF.search(doc):
        h.append("iç unvan: %r" % (k59_metin.ICI_UNVAN.search(doc) or SEF.search(doc)).group(0))
    if isim_gocu.kalan(doc):
        h.append("eski ad: %s" % isim_gocu.kalan(doc)[:2])
    m = UCRET.search(tum_k)
    if m:
        h.append("ücretsiz sözü (ücret/fiyat dahil, şef 29 Eyl): %r" % m.group(0))
    if TIRE.search(re.sub(r'<script type="application/json" id="iz">[\s\S]*?</script>', "", doc)):
        h.append("em dash / uzun tire")
    m = IC.search(re.sub(r"<script>[\s\S]*?</script>", "", doc))
    if m:
        h.append("iç yol: %r" % m.group(0))
    # ders çipleri: sayfadaki her kimlik sözlükte, her data-z doğrulanmış sözde
    iz = json.loads(re.search(r'<script type="application/json" id="iz">([\s\S]*?)</script>', doc).group(1).replace("<\\/", "</"))
    for z, k in re.findall(r'<code class=["\']k["\'](?: data-z=["\']([^"\']+)["\'])?>([^<]+)</code>', doc.replace('\\"', '"')):
        if k not in iz["kim"] or k not in v["cip"]["kimlik"]:
            h.append("ders çipi doğrulanmadı: %s" % k)
            break
        if z and ("%s|%s" % (k, z) not in iz["soz"] or v["cip"]["soz"].get("%s|%s" % (k, z), {}).get("durum") != "DOGRULANDI"):
            h.append("ders çipi sözü doğrulanmadı: %s|%s" % (k, z))
            break
    return h


# ——— işlev dosyası ——————————————————————————————————————————————————————————————————————————————————
ISLEV = """'use strict';
// =============================================================================
// /supervise/p-<kod> — Supervise pilot panelinin TEK kapısı (Vercel serverless; yol vercel.json /supervise/:kod(p-…)).
// BU DOSYA ÜRETİLİR: python3 tools/kur/kur_pilot_panel.py (elle düzenlenmez).
// Kod depoda yok: yalnız SHA-256 özeti (OZET). Kodun kendisi kasada.
// Doğru kod → 200 + sayfa. Öbür her istek (yanlış kod, kodsuz, POST) → 404, gövdede içerik yok.
// Gizli bağlantı yetki sayılmaz (ders scUvUjUp:32): sayfa bunu kendisi söyler; hesapla giriş 2. aşama.
// =============================================================================
const crypto = require('crypto');

const OZET = '%s';
const SAYFA = %s;
const BASLIK = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'private, no-store',
};
const YOK = '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Bulunamadı</title><p>Bulunamadı.</p></html>';

function ozetle(kod) {
  return crypto.createHash('sha256').update(kod).digest('hex');
}

function kodDogru(kod) {
  if (typeof kod !== 'string' || !/^[A-Za-z0-9_-]{24,64}$/.test(kod)) return false;
  const a = Buffer.from(ozetle(kod)), b = Buffer.from(OZET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function handler(req, res) {
  const q = (req && req.query) || {};
  let kod = Array.isArray(q.kod) ? q.kod[0] : q.kod;
  if (typeof kod === 'string' && kod.startsWith('p-')) kod = kod.slice(2);   // vercel.json: /supervise/:kod(p-…) → kod=p-<kod>
  const yontem = (req && req.method) || 'GET';
  for (const k of Object.keys(BASLIK)) res.setHeader(k, BASLIK[k]);
  if ((yontem !== 'GET' && yontem !== 'HEAD') || !kodDogru(kod)) {
    res.statusCode = 404;
    res.end(yontem === 'HEAD' ? undefined : YOK);
    return;
  }
  res.statusCode = 200;
  res.end(yontem === 'HEAD' ? undefined : SAYFA);
}

module.exports = handler;
module.exports.kodDogru = kodDogru;
module.exports.OZET = OZET;
module.exports.SAYFA = SAYFA;
"""


def islev(doc, ozet):
    s = json.dumps(doc, ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    return ISLEV % (ozet, s)


def yas_satiri(v):
    return "ölçüm yaşı %s saat (eşik %d) · kesimden sonra kayda giren %d kayıt sayılmadı" % (
        ("%.1f" % olcum_yasi(v["sayac"]["olcum_ani"])).replace(".", ","), YAS_ESIK_SAAT, v["kesim_sonrasi"])


def bas():
    v = topla()
    # bayat ölçüm kapısı depoya yeni basımda durdurur; geçici hedefe (RECLA_HEDEF) basım var olan basımın bayt denetimidir,
    # orada yaş ölçülür ve yazılır ama durdurmaz (yoksa test, eşik dolunca kendiliğinden kırmızıya döner)
    yas = yas_kapisi(v["sayac"]["olcum_ani"])
    if yas and km.HEDEF.resolve() == km.DEPO.resolve():
        raise OlcumDurdu(yas[0])
    doc, N = uret(v)
    h = kapi(doc, N, v)
    if h:
        raise KapiKaldi("KAPI KALDI: %s. Sayfa BASILMADI." % " · ".join(h))
    p = km.HEDEF / CIKTI
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(islev(doc, v["ozet"]), encoding="utf-8")
    print("basıldı: %s (%d bayt; sayfa %d bayt) · kesitler: %s · %s · %s · %s" % (
        CIKTI, p.stat().st_size, len(doc.encode("utf-8")), v["sayac"]["olcum_ani"], v["site"]["olcum_ani"], v["erisim"]["olcum_ani"], yas_satiri(v)))


def sina():
    v = topla()
    doc, N = uret(v)
    yesil = kapi(doc, N, v)
    b = v["sayac"]["bugun"]
    ic = "</footer>"
    ad = sorted(v["gizli"]["ad"], key=len)[-1]
    kirmizi = [
        ("bayat sayı: sayaç 24 Eyl", doc.replace('<b>%s</b><span>robot koşusu' % b["kosu"]["deger"], "<b>28</b><span>robot koşusu", 1), "bayat sayı"),
        ("bayat sayı: damga 24 Eyl", doc.replace(ani(v["sayac"]["olcum_ani"]), "24 Eyl 18:14"), "bayat sayı"),
        ("bayat sayı: metinde eski toplam", doc.replace(ic, "<p>2.163 araç çağrısı</p>" + ic), "kayıtsız sayı"),
        ("bayat sayı: sayaç tanımı yok", doc.replace(KESIM_CUMLE % ani(v["sayac"]["olcum_ani"]), ""), "bayat sayı: sayaç tanımı"),
        ("bayat ölçüm eşiği: cümle yok", doc.replace(YAS_CUMLE % (ani(v["sayac"]["olcum_ani"]), YAS_ESIK_SAAT), ""), "bayat ölçüm eşiği"),
        ("bayat ölçüm eşiği: sayfada başka sayı", doc.replace("ölçüm %d saatten eskiyse" % YAS_ESIK_SAAT, "ölçüm %d saatten eskiyse" % (YAS_ESIK_SAAT * 2)),
         "bayat ölçüm eşiği"),
        ("işlevsiz düğme: disabled", doc.replace('<a class="btn ana" href=', '<button class="btn ana" type="button" disabled>Onaylıyorum</button><a class="btn ana" href=', 1), "işlevsiz düğme"),
        ("işlevsiz düğme: işleyicisiz button", doc.replace(ic, '<button class="btn" type="button">Onaylıyorum</button>' + ic), "işlevsiz düğme"),
        ("işlevsiz düğme: TASLAK bandı", doc.replace('<div class="sayfa">', '<div class="taslak-bant">TASLAK · düğmeler çalışmaz</div><div class="sayfa">', 1), "işlevsiz düğme"),
        ("işlevsiz düğme: onay bağlantısı yok", doc.replace('<a class="btn ana"', '<a class="btn"', 1), "işlevsiz düğme"),
        ("bağlantı dışarı", doc.replace(ic, '<a href="https://example.com">x</a>' + ic), "bağlantı"),
        ("noindex eksik", doc.replace('<meta name="robots" content="noindex,nofollow">', ""), "noindex"),
        ("noindex yanlış", doc.replace("noindex,nofollow", "index,follow"), "noindex"),
        ("referrer eksik", doc.replace('<meta name="referrer" content="no-referrer">', ""), "referrer"),
        ("gizli adres og:url", doc.replace("</title>", '</title><meta property="og:url" content="https://recla.app/supervise/p-x">'), "adres sızıntısı"),
        ("gizli kod sayfada", doc.replace(ic, "<p>%s</p>" % v["kod"] + ic), "gizli kod"),
        ("kişisel veri: hitap adı", doc.replace(ic, "<p>Sayın %s Hoca</p>" % ps.AD + ic), "kişisel veri"),
        ("kişisel veri: ad büyük harf", doc.replace(ic, "<p>%s</p>" % ad.upper() + ic), "kişisel veri"),
        ("kişisel veri: karttaki e-posta", doc.replace(ic, "<p>%s</p>" % v["gizli"]["posta"][0] + ic), "kişisel veri"),
        ("kişisel veri: telefon", doc.replace(ic, "<p>0532 555 44 33</p>" + ic), "kişisel veri"),
        ("iç unvan: şef", doc.replace("Recla · lider robot", "Şef", 1), "iç unvan"),
        ("iç unvan: harfsiz yol", doc.replace(ic, "<p>organizasyon/kayit/20260927-sef-denetci-pr81</p>" + ic), "iç unvan"),
        ("iç unvan: savaş lordu", doc.replace(ic, "<p>Savaş Lordu</p>" + ic), "iç unvan"),
        ("eski ad", doc.replace(ic, "<p>%s</p>" % ESKI_AD + ic), "eski ad"),
        ("ücretsiz", doc.replace(ic, "<p>Pilot ücretsizdir.</p>" + ic), "ücretsiz"),
        ("hediye büyük harf", doc.replace(ic, "<p>HEDİYE PİLOT</p>" + ic), "ücretsiz"),
        ("sıfır fiyat", doc.replace(ic, "<p>0 TL</p>" + ic), "ücretsiz"),
        ("fiyat sözü", doc.replace(ic, "<p>Fiyat sayfası</p>" + ic), "ücretsiz"),
        ("ücret sözü", doc.replace(ic, "<p>Pilot ücreti</p>" + ic), "ücretsiz"),
        ("em dash", doc.replace("</h1>", " — x</h1>"), "em dash"),
        ("iç yol", doc.replace(ic, "<p>/Users/thereader/x</p>" + ic), "iç yol"),
        ("iç belge", doc.replace(ic, "<p>Bilinc/orkestra/01-DURUM.md</p>" + ic), "iç yol"),
        ("çip sözlükte yok", doc.replace(ic, '<code class="k">ZZZZ9999</code>' + ic), "ders çipi"),
        ("çip sözü doğrulanmamış", doc.replace(ic, '<code class="k" data-z="999999">fibPdlDw</code>' + ic), "ders çipi"),
        ("iki h1", doc.replace(ic, "<h1>x</h1>" + ic), "h1"),
    ]
    kacti = [ad_ for ad_, bozuk, bek in kirmizi if not any(x.startswith(bek) for x in kapi(bozuk, N, v))]
    # işlev dosyası: SAYFA JS dizgesi olarak sayfanın kendisi mi
    js = islev(doc, v["ozet"])
    if json.loads(re.search(r"^const SAYFA = (.*);$", js, re.M).group(1)) != doc:
        kacti.append("işlev dosyası sayfayı bozuyor")
    # kesim ve yaş kapıları (denetçi 30 Eyl E1): yapay kayıt yalnız bellekte, diske yazılmaz
    tum = ps.tara()
    an = ps.an_coz(v["sayac"]["olcum_ani"])
    dk = datetime.timedelta(minutes=1)
    esik = datetime.timedelta(hours=YAS_ESIK_SAAT)

    def yapay(zaman, hukum):   # bu işin dalında, lider robotun denetçisinden gelmiş gibi bir hüküm kaydı
        return {"robot": "organizasyon", "klasor": "organizasyon/kayit/%s-yapay-denetci-pr0" % zaman.strftime("%Y%m%d"), "tur": "denetci",
                "sup": True, "baslik": "", "baslik_sup": False, "pr": 0, "dal": "robot/supervise-panel", "hukum": hukum,
                "zaman": zaman.isoformat(timespec="seconds"), "sup_denetci": True, "veren": "lider robotun denetçisi"}
    ilk = [o for o in ps.kesimle(tum, v["sayac"]["olcum_ani"]) if ps.sayilan(o)][0]

    def kod_esigi_degisti():   # sayfa basıldıktan sonra koddaki eşik değişirse sayfa eski sayıyı taşır: kapı yakalamalı
        global YAS_ESIK_SAAT
        eski = YAS_ESIK_SAAT
        YAS_ESIK_SAAT = eski * 2
        try:
            return any(x.startswith("bayat ölçüm eşiği") for x in kapi(doc, N, v))
        finally:
            YAS_ESIK_SAAT = eski
    kirmizi2 = [
        ("bayat ölçüm eşiği: koddaki eşik değişti, sayfa eski sayıda", kod_esigi_degisti()),
        ("bayat sayı: kesimden önceye yazılmış yeni hüküm", sayim_farki(v["sayac"], tum + [yapay(an - dk, "incomplete")]) == ["hukum", "red"]),
        ("bayat sayı: kesimden önceki kayıt silinmiş", bool(sayim_farki(v["sayac"], [o for o in tum if o is not ilk]))),
        ("bayat ölçüm: yaş eşiği aşıldı", any(x.startswith("bayat ölçüm: kesit") for x in yas_kapisi(v["sayac"]["olcum_ani"], an + esik + dk))),
        ("bayat ölçüm: ölçüm anı ileride", any(x.startswith("bayat ölçüm: ölçüm anı") for x in yas_kapisi(v["sayac"]["olcum_ani"], an - dk))),
    ]
    kacti += [ad_ for ad_, yakalandi in kirmizi2 if not yakalandi]
    yesil2 = [("kesimden sonra kayda giren %s hükmü sayıyı değiştirdi" % h_, sayim_farki(v["sayac"], tum + [yapay(an + dk, h_)]))
              for h_ in ("incomplete", "aligned", "drifted")]
    yesil2.append(("eşiğin içindeki ölçüm bayat sayıldı", yas_kapisi(v["sayac"]["olcum_ani"], an + esik - dk)))
    yesil = yesil + [ad_ for ad_, hata in yesil2 if hata]
    n = len(kirmizi) + 1 + len(kirmizi2)
    print("kur_pilot_panel --sina: kırmızı %d/%d yakalandı · yeşil %d hata%s%s · %s" % (
        n - len(kacti), n, len(yesil), (" · KAÇAN: " + ", ".join(kacti)) if kacti else "", (" · " + " · ".join(yesil)) if yesil else "", yas_satiri(v)))
    if kacti or yesil:
        raise SystemExit(1)


if __name__ == "__main__":
    try:
        arg = sys.argv[1:]
        if "--kod-uret" in arg:
            kod_uret()
        elif "--kod-yenile" in arg:
            kod_yenile()
        elif "--ac" in arg or "--yokla" in arg:
            ad = "--ac" if "--ac" in arg else "--yokla"
            if arg.index(ad) + 1 >= len(arg):
                raise OlcumDurdu("kullanım: kur_pilot_panel.py %s <kök adres> (örnek: https://recla.app)" % ad)
            (ac if ad == "--ac" else yokla)(arg[arg.index(ad) + 1])
        elif "--sina" in arg:
            sina()
        else:
            bas()
    except (OlcumDurdu, KapiKaldi) as x:
        print(str(x), file=sys.stderr)
        raise SystemExit(1)
