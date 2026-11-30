# Ortak: iki dilli metin kaydı, sözlük, canlı alan, dil seçici, CSS, sarmalayıcı
import pathlib, json, re
BASE=pathlib.Path(__file__).resolve().parent            # tools/kur
DEPO=BASE.parent.parent                                  # depo kökü (index.html burada)
import os as _os
# Dış ÖLÇÜM kaynakları depo dışında (robot skilleri, ders kartları). Yol ortam
# değişkeniyle verilir; varsayılan kullanıcının çalışma kökü. Okunamazsa olcum()
# OlcumDurdu fırlatır ve sayfa BASILMAZ (uydurma sayı yerine sessizlik).
_OLCUM_KOK=pathlib.Path(_os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home()/"Documents"/"$"))
CSS=(BASE/"ortak.css").read_text(encoding="utf-8")   # sessiz değiştirme yok: kaynak CSS basılan CSS'tir
KIM=(BASE/"kimlikler3.js").read_text(encoding="utf-8")
CANLI=(BASE/"canli2.js").read_text(encoding="utf-8")   # @@KART@@ yer tutucusu kuyruk()'ta olcum()'dan doldurulur
HAREKET=(BASE/"hareket.js").read_text(encoding="utf-8")     # görsel katman Faz 1: giriş · şema · sayaç · reveal
KUTU_CSS=(BASE/"kutu.css").read_text(encoding="utf-8")      # yalnız kutunun BASILDIĞI sayfaya eklenir (ölü CSS yok)
KUTU_JS=(BASE/"kutu.js").read_text(encoding="utf-8")        # canlı teşhis kutusu; F5 sözleşmesi (/api/isletme)
ISARET='<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'
EK_CSS="""
.sayfa{padding-top:52px}
.hero{padding-block:6px 30px}
.hero h1{margin-bottom:14px}
.hero .alt{font-size:17px;line-height:1.55;max-width:56ch}
.hero .eylem{margin-top:22px;display:grid;gap:10px}
.hero .eylem small{font-size:14px;color:var(--soluk)}
.aciklama{font-size:13.5px;color:var(--soluk);margin-top:12px}
.liste{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:12px}
.liste li{padding-left:18px;position:relative;font-size:16.5px;line-height:1.55}
.liste li::before{content:"";position:absolute;left:0;top:.62em;width:8px;height:8px;border-radius:50%;background:var(--vurgu)}
.adimlar{display:grid;gap:12px;margin-top:14px}
.adim{background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge);display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start}
.adim .no{font-family:var(--serif);font-size:26px;color:var(--vurgu-metin);line-height:1}
.adim h3{font-family:var(--sans);font-size:16.5px;font-weight:600;margin-bottom:4px}
.adim p{font-size:15.5px}
.sss details,.itiraz details{border-top:1px solid var(--cizgi);padding:4px 0}
.sss summary,.itiraz summary{list-style:none;cursor:pointer;padding:12px 0;font-weight:600;font-size:16.5px;display:flex;gap:10px;align-items:center}
.sss summary::-webkit-details-marker,.itiraz summary::-webkit-details-marker{display:none}
.sss summary::before,.itiraz summary::before{content:"+";color:var(--vurgu-metin);font-weight:500;font-size:20px;width:18px;flex:none}
.sss details[open] summary::before,.itiraz details[open] summary::before{content:"–"}
.sss .cevap,.itiraz .cevap{padding:0 0 14px 28px;font-size:16px;line-height:1.6;display:grid;gap:6px}
.itiraz .cevap .teyit{color:var(--soluk);font-style:italic}
.kart .fiyat{font-family:var(--serif);font-size:18px;font-weight:600;margin:6px 0 8px}
.kart .kapsam{margin-top:10px;font-size:14.5px;display:grid;gap:6px}
.kart .kapsam b{color:var(--soluk);font-weight:600;font-size:12.5px;letter-spacing:.06em;text-transform:uppercase}
.son{text-align:center;padding-block:36px 8px}
.son .pill{width:100%;max-width:520px}
.imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:28px;line-height:1.6}
.onbes{display:grid;gap:10px;margin-top:6px}
.onbes .p{display:grid;grid-template-columns:118px 1fr;gap:12px;align-items:start}
.onbes .p > span{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);padding-top:6px}
.onbes .p p{font-family:var(--serif);font-size:clamp(17px,4.2vw,20px);line-height:1.45;font-weight:500}
@media (max-width:420px){.onbes .p{grid-template-columns:1fr;gap:2px}}
.gundem{margin-top:18px;font-size:15.5px;color:var(--soluk)}
.sorular{display:grid;gap:10px;margin-top:14px}
.soru{background:var(--kart);border-radius:18px;padding:14px 16px;box-shadow:var(--golge);font-family:var(--serif);font-size:17px;line-height:1.4;font-weight:500}
.secenek .no{font-family:var(--serif);font-size:13px;letter-spacing:.06em;text-transform:uppercase}
.secenek .eylem{margin-top:12px}
.secenek .eylem a{font-size:14px}
.kapanis{margin-top:22px;background:var(--vurgu-acik);border-radius:22px;padding:18px}
.kapanis p{font-family:var(--serif);font-size:19px;line-height:1.4;font-weight:600}
.kapanis .eylem{margin-top:12px;display:flex;gap:10px;flex-wrap:wrap}
a.tel{color:var(--murekkep);font-weight:600;white-space:nowrap}
/* Dokunma hedefi en az 24 px (WCAG 2.5.8). F7 öz-denetim 6. tur Y6: 375'te sayfa başına 2-7 bağlantı 16-20 px'ti (imza,
   yol izi, telefon, KVKK, vaka). Satır içi bağlantının kutusu yazı kadardır; inline-block + 24 px satır yüksekliği
   yazıyı büyütmeden hedefi büyütür. */
.imza a,a.tel,.kvkk a,.iz a,.log-liste .ek a{display:inline-block;min-height:24px;line-height:24px}
.mufredat{display:block;font-size:11.5px;font-weight:400;color:var(--soluk);letter-spacing:0;margin-top:2px}
/* 375'te tablolar içerik kutusundan taşıyordu (min-content > kutu). Dolgu ve yazı küçülür,
   uzun kelimeler bölünür; tablo kutuya sığar. Ölçüldü: yatırımcı 2 tablo, 52 öğe taşıyordu. */
@media (max-width:420px){
  table{table-layout:fixed;width:100%;font-size:12.5px}
  th,td{padding:8px 6px;overflow-wrap:anywhere;word-break:break-word}
}
"""
# --- TEK KAYNAK: görünür sayılar diskten sayılır, sayfaya ELLE yazılmaz. -------------------
# Üç sayfa (/ · /yatirimci · /robots) AYNI bu fonksiyondan basılır. Kök sebep (22 Eyl):
# aynı sayı üç sayfada dört farklı çıktı (25 · 8 · 12 · 573). IcFneFCE görünür sayı tek olmalı;
# XJUqWH34 kanıt yalan olmaz. Kapı kalıbı F2'nin kur_r.py'sinden alındı.
import datetime
ROBOTLAR = _OLCUM_KOK/"Robotlar"
KARTLAR  = _OLCUM_KOK/"Bilinc"/"kartlar"

# --- DİSKTEN TÜREYEN ÜÇ SAYIM (4 Eki, #138 · şef da92227b: "elle karar YOK"; K1: sayılar elle yazılmaz) -------------------------
# Kural tek yerde: tools/kur/disk_sayim.py (kapısız; envanter.py de aynısını okur). Önceki elle hâller ve gerekçeleri git'te
# (e4ec8c80: KAYITLI_KART {191, 320} · KAYITLI_SKILL 16 · KAYITLI_KALDIRILMIS 3 · BEKLEYEN_SKILL elle sözlük).
import disk_sayim as _disk_sayim

# Okuması BİTMİŞ külliyat (kullanıcı tanımı 22 Eyl, plan v8 §0): Strategic Marketing MÜFREDATI (10 kategori + alıştırmalar; kampüsün
# tamamı değil) ve AI Automation alanının tamamı. Alanın ADI tanımdır; kart SAYISI elle yazılmaz: envanterin ölçtüğü kayıt
# (envanter-son.json · kaynak_alanlari, envanter.py diskten sayar). olcum() KAPI 1 diski bu kayıtla karşılaştırır: okuma hattı
# bitmiş klasöre yazarsa sayı sessizce büyümez, basım durur; büyüme envanter.py --yaz ile ölçülüp kaydedilince geçer.
KART_BITMIS = ("strategic-marketing", "ai-automation")
_ENVANTER = pathlib.Path(__file__).resolve().parent/"envanter-son.json"
def _envanter_kart():
    import json as _json
    try:
        alanlar = {a["id"]: a["kayit"] for a in _json.loads(_ENVANTER.read_text(encoding="utf-8"))["kaynak_alanlari"]}
    except (OSError, ValueError, KeyError, TypeError) as e:
        raise OlcumDurdu("envanter okunamadı (%s): %s. Sayfa BASILMADI." % (_ENVANTER, e))
    eksik = [k for k in KART_BITMIS if k not in alanlar]
    if eksik:
        raise OlcumDurdu("envanterde bitmiş alan yok: %s. Sayfa BASILMADI." % ", ".join(eksik))
    return {k: alanlar[k] for k in KART_BITMIS}
# Kurulu sistem: diskteki SKILL.md klasörleri eksi BEKLEYEN_SKILL. Bekleyen = SKILL.md başlığı kendini taslak ilan eden beceri
# (disk_sayim.bekleyen_skill; sahibi beceri dosyası, taslak sözü kalkınca kendiliğinden kurulu sayılır). /robots'ta satırı olmayan
# kurulu beceri kur_r KAPI 1'de /robots'u durdurur.
BEKLEYEN_SKILL = _disk_sayim.bekleyen_skill(ROBOTLAR)
def skill_envanteri():
    """Kurulu beceriler (disk_sayim.kurulu_skill; envanter.py 'skill' satırları: durum 'kurulu')."""
    return _disk_sayim.kurulu_skill(ROBOTLAR)
KAYITLI_SKILL = len(skill_envanteri())   # türetilir; elle sayı yok
# Kaldırılmış kart: bitmiş alanlarda üst bölümünde "> Ders … yayından kaldırılmış" satırı olan, içeriksiz kart (disk_sayim). 22 Eyl'de
# "diskten türetilemiyor" denip 3'e sabitlenmişti; düz metin taraması kaldırmayı ANLATAN kartları da sayıyordu (10). Yapısal işaret:
# kartın 8 satırlık üst bölümündeki alıntı satırı (4 Eki ölçüm: 3, sabitle aynı). "İçerikli kart" bundan türetilir.
KAYITLI_KALDIRILMIS = _disk_sayim.kaldirilmis_kart(KARTLAR, KART_BITMIS)
# Hizmet şemasının üç hattının (ROL) kadro robotları: satış · kurulum · müşteri bulma. organizasyon ve site ÜST ROL (plan v9.1 §5).
# Bu küme ROBOT SAYISI DEĞİLDİR (26 Eyl, kadro-tam-sayim): / ve /yatirimci bundan "3 probot" basıyordu; robot sayısı artık
# kadro_sayimi()'nden (kadro envanteri; organizasyon ve site orada adlı robot olarak sayılır). KADRO yalnız ROL ve küme kapısı için.
KADRO = ("satis", "kurulum", "musteri-bulma")

_AY    = {1:"Ocak",2:"Şubat",3:"Mart",4:"Nisan",5:"Mayıs",6:"Haziran",7:"Temmuz",8:"Ağustos",9:"Eylül",10:"Ekim",11:"Kasım",12:"Aralık"}
_AY_EN = {1:"January",2:"February",3:"March",4:"April",5:"May",6:"June",7:"July",8:"August",9:"September",10:"October",11:"November",12:"December"}
_AY_KISA    = {1:"Oca",2:"Şub",3:"Mar",4:"Nis",5:"May",6:"Haz",7:"Tem",8:"Ağu",9:"Eyl",10:"Eki",11:"Kas",12:"Ara"}
_AY_KISA_EN = {1:"Jan",2:"Feb",3:"Mar",4:"Apr",5:"May",6:"Jun",7:"Jul",8:"Aug",9:"Sep",10:"Oct",11:"Nov",12:"Dec"}

# --- SAYFA TARİHİ · TEK KAYNAK (24 Eyl, PR #51 öz-denetim 7. tur engel 1 ve 2) ------------------------------------------
# Bir sayfanın "ne zaman değişti" sözü üç yerde basılır: sitemap.xml <lastmod> (kur_cerceve), hukuk sayfalarının
# "Son güncelleme" satırı (kur_cerceve) ve /robots'un JSON-LD dateModified'ı (kur_r). Önce üç ayrı kaynaktı ve ayrıştı:
# sitemap_lastmod() yalnız EKSİK lastmod ekliyordu (var olan hiç güncellenmedi: /robots 23 Eyl kaldı), hukuk satırı elle
# yazılmıştı ("26 Mayıs 2026"; metin 22-24 Eyl değişti), dateModified basım günüydü (24 Eyl). Şimdi üçü de sayfa_tarihi()'nden.
# KURAL: sayfanın basılacak GÖRÜNÜR metni (tarih_anahtari; tarih alanları maskeli) git tarihçesinde İLK hangi commit'te görünüyorsa o commit'in günü
# (commit'leyenin yerel günü, %cs); hiçbir commit'te yoksa BUGÜN (basım günü: içerik yeni yazıldı). "Son commit" değil
# "ilk görünüş": dalda değişip geri alınan sayfa (PR #51'de dört günlük: f311f84 değiştirdi, 0296a23 geri aldı, içerik main'le
# bayt eşit) main'deki gününü korur; aynı içeriği başka gün yeniden basmak sahte bir değişiklik günü üretmez. Tarih alanları
# maskelenir: tarihi yazmak içeriği "değiştirmez" (döngü yok). Sınır: içerik eski bir hâline (A → B → A) dönerse A'nın ilk
# günü döner; ölçülmüş örneği yok. Git okunamazsa TarihDurdu: sayfa BASILMAZ (uydurma tarih yerine sessizlik).
BUGUN = None                                   # sınama için (kur_cerceve --tarih-sina); None = datetime.date.today()
_TARIH_JSONLD = re.compile(r'("dateModified"\s*:\s*")(\d{4}-\d\d-\d\d)(")')
_TARIH_SON = re.compile(r"(Son güncelleme: )(\d{1,2} (?:%s) \d{4})" % "|".join(_AY.values()))
# SWP #7 (13 Eki): maske görünür tarih SATIRININ tamamını (etiket + gün, TR ve EN) siler. Önce yalnız TR günü maskeleniyordu: EN
#   "Last updated: October 5, 2026" anahtarda kalıyordu (EN sayfada tarih değişince içerik "değişti" sayılır) ve eksik tarih satırını
#   eklemek "Son güncelleme:" etiketini anahtara katıp sayfayı yeni içerik gösteriyordu (sahte tazelik, scUvUjUp ASR:49).
# recla-bilinc#798: /cevap/ satırı «Yayın: <gün> · Son güncelleme: <gün>» (EN «Published: … · Last updated: …»); yayın günü de maskede.
_GUN_DESEN = r"(?:\d{1,2} (?:%s) \d{4}|(?:%s) \d{1,2}, \d{4})" % ("|".join(_AY.values()), "|".join(_AY_EN.values()))
_TARIH_SATIR = re.compile(r"\s*(?:(?:Yayın|Published):\s*%s\s*·\s*)?(?:Son güncelleme|Last updated):\s*%s" % (_GUN_DESEN, _GUN_DESEN))
class TarihDurdu(SystemExit):
    """Sayfa tarihi ölçülemedi ya da bir sayfanın iki tarih beyanı ayrıştı. Sayfa BASILMAZ."""
def tarih_maskele(metin):
    return _TARIH_SATIR.sub("", _TARIH_JSONLD.sub(r"\1\3", metin))
# GÖRÜNÜR METİN (3 Eki, PR #130 denetçi DRIFTED ✗1): karşılaştırma bütün dosyaya bakıyordu; kurum JSON-LD'sinin knowsAbout'u
# değişince kvkk ve gizlilik "Son güncelleme: 3 Ekim 2026" bastı, okunan metinde tarih satırından başka fark 0 (sahte tazelik;
# scUvUjUp AA-B.md:1114 "Avoid also fake freshness"). iz_ad adımı yalnız <script> içindeki baloncuk sözlüğünü değiştirip 50
# sayfanın lastmod'unu ilerletmişti. Şimdi gün yalnız ziyaretçinin okuduğu gövde metni değişince ilerler: <head>, <script>,
# <style>, HTML yorumu ve etiketler (öznitelik, data-k kod işareti dahil) sayılmaz; varlıklar çözülür, boşluk tekleşir.
_GORUNMEZ = re.compile(r"<!--.*?-->|<head\b.*?</head\s*>|<script\b.*?</script\s*>|<style\b.*?</style\s*>", re.S | re.I)
def gorunur_metin(metin):
    import html
    return " ".join(html.unescape(re.sub(r"<[^>]*>", " ", _GORUNMEZ.sub(" ", metin))).split())
def tarih_anahtari(metin):
    """sayfa_tarihi'nin karşılaştırdığı içerik: görünür metin, tarih alanları maskeli."""
    return tarih_maskele(gorunur_metin(metin))
def tarih_uzun(g):
    return "%d %s %d" % (g.day, _AY[g.month], g.year)
def tarih_coz(uzun):
    """'24 Eylül 2026' → date. Tanınmazsa None."""
    m = re.fullmatch(r"(\d{1,2}) (\S+) (\d{4})", uzun.strip())
    ay = {v: k for k, v in _AY.items()}.get(m.group(2)) if m else None
    return datetime.date(int(m.group(3)), ay, int(m.group(1))) if ay else None
def tarih_beyanlari(metin):
    """Sayfanın kendi tarih beyanları: [(alan, date)]. Biçimi tanınmayan 'Son güncelleme' None taşır."""
    b = [("dateModified", datetime.date.fromisoformat(m.group(2))) for m in _TARIH_JSONLD.finditer(metin)]
    b += [("Son güncelleme", tarih_coz(m.group(1)))
          for m in re.finditer(r"Son güncelleme:\s*([^<\n\"]*)", metin)]   # tırnak: ana sayfanın TR sözlüğündeki JSON kopyası (Aşama 1)
    return b
def tarih_yaz(metin, g):
    """Sayfanın bütün tarih beyanlarını g yapar. Dönüş (yeni metin, yazılan alan sayısı)."""
    metin, a = _TARIH_JSONLD.subn(lambda m: m.group(1) + g.isoformat() + m.group(3), metin)
    metin, b = _TARIH_SON.subn(lambda m: m.group(1) + tarih_uzun(g), metin)
    return metin, a + b
def _git(*a, girdi=None):
    import subprocess
    try:
        r = subprocess.run(["git", "-C", str(DEPO)] + list(a), input=girdi, capture_output=True)
    except OSError as e:
        raise TarihDurdu("sayfa tarihi: git çalışmadı (%s). BASILMADI" % e)
    if r.returncode:
        raise TarihDurdu("sayfa tarihi: git %s → %s. BASILMADI" % (a[0], r.stderr.decode("utf-8", "replace").strip()[:200]))
    return r.stdout
def _bloblar(adlar):
    """git cat-file --batch: {ad: bayt}. Tek süreç."""
    if not adlar: return {}
    ham, out, i = _git("cat-file", "--batch", girdi=("\n".join(adlar) + "\n").encode()), {}, 0
    for ad in adlar:
        j = ham.index(b"\n", i); bas = ham[i:j].split()
        n = int(bas[2]); out[ad] = ham[j + 1:j + 1 + n]; i = j + 1 + n + 1
    return out
_ILK_GORUNUS = {}                              # rel → {maskeli içerik: ilk göründüğü gün}; bir koşu boyunca (HEAD sabit)
def _ilk_gorunus(rel):
    if rel not in _ILK_GORUNUS:
        log = _git("log", "--reverse", "--format=%H %cs", "--", rel).decode().split()
        commitler = list(zip(log[0::2], log[1::2]))
        ilk = {}
        if commitler:
            kontrol = _git("cat-file", "--batch-check",
                           girdi=("\n".join("%s:%s" % (h, rel) for h, _ in commitler) + "\n").encode())
            # "<blob> blob <boy>" ya da "<ad> missing" (o commit'te dosya yok: silindi): yalnız blob'lar sayılır
            blob = [p[0].decode() if len(p) == 3 and p[1] == b"blob" else None
                    for p in (x.split() for x in kontrol.split(b"\n")[:len(commitler)])]
            icerik = _bloblar(sorted({b for b in blob if b}))
            for (h, gun), b in zip(commitler, blob):            # en eskiden yeniye: ilk yazılan kalır
                if b:
                    ilk.setdefault(tarih_anahtari(icerik[b].decode("utf-8", "replace")), datetime.date.fromisoformat(gun))
        _ILK_GORUNUS[rel] = ilk
    return _ILK_GORUNUS[rel]
def sayfa_tarihi(rel, metin):
    """rel: depo köküne göre sayfa yolu ('kvkk.html', 'robots/site/log/index.html'); metin: BASILACAK içerik. Dönüş date."""
    return ilk_tarih(rel, metin) or BUGUN or datetime.date.today()
def ilk_tarih(rel, metin):
    """sayfa_tarihi'nin bugüne düşmeyen hâli: bu görünür içeriğin rel'in git geçmişinde ilk görüldüğü gün; yoksa None (KA22 · denetçi #162 r5)."""
    ilk = _ilk_gorunus(rel)
    # tek tam: #130 dffe987f görünür metin anahtarı (tarih_anahtari) + prototip katman araması (kelime · EN)
    g = ilk.get(tarih_anahtari(metin))
    if g is None and metin:
        # F5 kelime katmanı (kur_kelime) EN SON metin adımıdır: depoda çevrilmiş metin durur, üretici çevrilmemiş metni sorar.
        #   Çevrilmiş hâli de aranır; yoksa içerik değişmediği hâlde sayfa "bugün değişti" sayılır (birleştirme 2 Eki, tarih-sina).
        try:
            import kur_kelime as _kk
            if not getattr(_kk, "_toplandi", False):
                _kk.sorgu_topla(); _kk._toplandi = True
            cevrik = _kk.donustur(metin, rel)[0]
            g = ilk.get(tarih_anahtari(cevrik))
        except Exception:
            cevrik, g = metin, None
        if g is None:
            # B9 EN katmanı (kur_en, kelimeden sonra): depodaki sayfa data-tr/data-en taşır; aynı katmandan geçmiş hâli de aranır.
            try:
                import json as _json, kur_en as _ke
                _yol = pathlib.Path(__file__).resolve().parent / "parca/en-ceviri.json"
                _en = _json.loads(_yol.read_text(encoding="utf-8")) if _yol.exists() else {}
                if rel in _en and rel not in _ke.HARIC:
                    m = {_ke.N(k): v for k, v in _en[rel].items()}
                    g = ilk.get(tarih_anahtari(_ke.uygula(cevrik, m)[0]))
            except Exception:
                g = None
    return g
    commitler = list(zip(log[0::2], log[1::2]))
    kontrol = _git("cat-file", "--batch-check", girdi=("\n".join("%s:%s" % (h, rel) for h, _ in commitler) + "\n").encode())
    satir = kontrol.split(b"\n")[:len(commitler)]
    # "<blob> blob <boy>" ya da "<ad> missing" (o commit'te dosya yok: silindi): yalnız blob'lar karşılaştırılır
    blob = [p[0] if len(p) == 3 and p[1] == b"blob" else None for p in (s.split() for s in satir)]
    hedef = tarih_maskele(metin)
    icerik = _bloblar(sorted({b.decode() for b in blob if b}))
    for (h, gun), b in zip(commitler, blob):
        if b and tarih_maskele(icerik[b.decode()].decode("utf-8", "replace")) == hedef:
            return datetime.date.fromisoformat(gun)
    return bugun

class OlcumDurdu(SystemExit):
    """Sayım kayıtla tutmuyor. Sayfa BASILMAZ; sayı sessizce değişmesin diye üretici durur."""

def kosu_anahtari(ad):
    """TEK KOŞU TANIMI (kosu_sayisi · kur_log gruplaması aynı işlevi kullanır): saatli damga (YYYYMMDD-HHMM ya da -HHMMSS)
    aynı koşunun dizinlerini birleştirir (bir koşu iki kanıt dizini yazabiliyor, PR #47); saatsiz gün damgalı ya da
    damgasız dizin KENDİ BAŞINA bir koşudur, anahtarı dizinin adı.
    Neden (#99 denetçisi, 28 Eyl): önce saatsiz gün damgası da damgaydı; "20260928-sef-denetci-pr97" · "…-pr98" · "…-pr99"
    tek koşuya iniyordu. Denetçide dizin 125 ↔ hüküm 150 ayrıştı (kayit_sayisi KatDurdu), bugünkü diskten basım durdu;
    site günlüğü 356 dizinden 271 koşu diyordu (saatsiz 89 dizin gün başına bire iniyordu)."""
    m_ = re.match(r"\d{8}-\d{4,6}(?=-|$)", ad)
    return m_.group(0) if m_ else ad
def kosu_sayisi(robot):
    """Robotun kayıt dizinindeki koşu sayısı: kosu_anahtari() benzersiz sayılır; `_` ile başlayan arşiv dizini ve yarım
    denetçi koşusu (yarim_kosular) sayılmaz."""
    anahtar = set()
    kok = ROBOTLAR/robot/"kayit"
    if not kok.is_dir():
        raise OlcumDurdu("kayıt dizini yok: %s" % kok)
    for d in kok.iterdir():
        if not d.is_dir() or d.name.startswith("_"): continue
        if d in yarim_kosular(robot): continue
        anahtar.add(kosu_anahtari(d.name))
    return len(anahtar)
# Birimi "hüküm" olan kayıt (denetçi): bir koşu ancak hukum.json yazınca hüküm olur. Yarım kalan ya da süren denetçi koşusu
# (dizin var, hukum.json yok) sayılmaz ve adıyla basım çıktısına yazılır. Önce dizin sayılıyordu: 23 Eyl 05:2x-06:1x iki yarım
# koşu (…-052752-pr40 · …-055337-pr36) "kayıt dizini 59 ≠ hüküm 57" ile herkesin basımını durdurdu; ölçüm kökü elle ayıklandı.
HUKUMLU_KAYIT = {"organizasyon": "hukum.json"}
def yarim_kosular(robot):
    dosya = HUKUMLU_KAYIT.get(robot)
    kok = ROBOTLAR/robot/"kayit"
    if not dosya or not kok.is_dir():
        return []
    return sorted(d for d in kok.iterdir() if d.is_dir() and not d.name.startswith("_") and not (d/dosya).is_file())
def olcum():
    disk      = {str(q.parent.relative_to(ROBOTLAR)) for q in ROBOTLAR.glob("*/skills/*/SKILL.md")}
    bayat     = sorted(set(BEKLEYEN_SKILL) - disk)
    if bayat:
        raise OlcumDurdu("BEKLEYEN_SKILL bayat: %s diskte yok (şef kararıyla eklendiyse ya da kaldırıldıysa liste güncellenmeli). "
                         "Sayfa BASILMADI." % ", ".join(bayat))
    skiller   = disk - set(BEKLEYEN_SKILL)
    kart_biten = {k: sum(1 for _ in (KARTLAR/k).glob("*.md")) for k in KART_BITMIS}
    kart_suren = {q.parent.name: sum(1 for _ in q.parent.glob("*.md"))
                  for q in KARTLAR.glob("*/*.md") if q.parent.name not in KART_BITMIS}
    kaynaklar = list(ROBOTLAR.glob("*/skills/*/SKILL.md")) + list(KARTLAR.rglob("*.md"))
    if not kaynaklar:
        raise OlcumDurdu("ölçüm kaynağı okunamadı: %s ya da %s yok" % (ROBOTLAR, KARTLAR))

    # KAPI 1 · bitmiş külliyatın kart sayısı ENVANTERİN kaydıyla birebir tutmalı (elle sayı yok, 4 Eki #138). envanter.py ölçerken
    # (RECLA_ENVANTER_OLCUYOR) kapı koşmaz: envanter kendi ölçtüğünü yazacak, eski kayıtla kendini kilitlememeli.
    if not _os.environ.get("RECLA_ENVANTER_OLCUYOR"):
        kayitli = _envanter_kart()
        sapma = {k: (kart_biten.get(k), v) for k, v in kayitli.items() if kart_biten.get(k) != v}
        if sapma:
            raise OlcumDurdu("bitmiş külliyat envanter kaydıyla tutmuyor (diskte, envanterde): %s - okuma hattı bu klasöre "
                             "yazıyorsa şef karar vermeli; büyüme ölçüldüyse envanter.py --yaz. Sayfa BASILMADI." % sapma)
    # KAPI 2 (2 Eki'ye dek: elle KAYITLI_SKILL ↔ disk) kalktı: sayı diskteki beceri envanterinden türetilir (yukarıda). Yeni
    # becerinin şef denetimi /robots'ta: kur_r KAPI 1 satırı olmayan kurulu beceride /robots'u durdurur; bekletmek için BEKLEYEN_SKILL.
    if not skiller:
        raise OlcumDurdu("kurulu beceri 0: %s altında */skills/*/SKILL.md yok. Sayfa BASILMADI." % ROBOTLAR)

    # kayıtlı koşu: TEK tanım, robot başına kosu_sayisi() toplamı (şema düğümleri de aynı fonksiyonu toplar).
    # F7 öz-denetim 2. tur Y3: önce burada ayrı bir sayım vardı (damgasız dizini saymıyordu), aynı sayfada 90 ↔ 92 çıktı.
    damga = sum(kosu_sayisi(d.name) for d in ROBOTLAR.iterdir() if (d/"kayit").is_dir())

    an = datetime.datetime.fromtimestamp(max(q.stat().st_mtime for q in kaynaklar))
    return {
        "skill": len(skiller), "skiller": skiller, "kosu": damga, "bekleyen": sorted(BEKLEYEN_SKILL),
        "yarim": {r: [d.name for d in yarim_kosular(r)] for r in HUKUMLU_KAYIT if yarim_kosular(r)},
        "kart": sum(kart_biten.values()), "kart_biten": kart_biten, "kart_suren": kart_suren,
        # "robot" (KADRO'daki KIMLIK.md sayımı: 3) ve "ust_rol" (2) buradan kalktı (26 Eyl, kadro-tam-sayim): robot sayısı
        # tek kaynaktan, kadro_sayimi() (kadro envanteri). Eski anahtar okunursa KeyError: sayfa BASILMAZ, 3 geri gelmez.
        "icerikli": sum(kart_biten.values()) - KAYITLI_KALDIRILMIS,
        "kaldirilmis": KAYITLI_KALDIRILMIS, "olculdu": True,
        "tarih":    "%d %s" % (an.day, _AY_KISA[an.month]),
        "tarih_en": "%s %d" % (_AY_KISA_EN[an.month], an.day),
        "tarih_tr_uzun": "%d %s %d" % (an.day, _AY[an.month], an.year),
        "tarih_en_uzun": "%d %s %d" % (an.day, _AY_EN[an.month], an.year),
        "saat": an.strftime("%H:%M"),
    }

OLCUM = olcum()

# --- ROBOT SAYISI · TEK KAYNAK: kadro envanteri (26 Eyl, kadro-tam-sayim) ------------------------------------------------
# Kullanıcı (25 Eyl, birebir): "probot sayisini yanlis soyluyon sirf benim bildigim 15 tane probot var sen siteye 3 yazmissin".
# /robots robotu kadro envanterinden sayıyor (tools/kur/envanter-son.json · sayilar.robot; organizasyon ve site adlı robot).
# / ve /yatirimci aynı sayıyı buradan alır: kur_kadro.oku() envanteri kapısından geçirir, geçmezse KadroDurdu, sayfa BASILMAZ.
# İçe aktarılırken okunmaz (kur_vaka ve kur_cerceve envanter istemez); ilk çağrıda okunur ve saklanır. Envanterin anı kesitin
# anından ayrıdır: sayfa robot sayısını kendi günüyle ("26 Eyl") basar, kesitin sayılarıyla aynı parantezde değil.
_KADRO = None
def kadro_sayimi():
    global _KADRO
    if _KADRO is None:
        import kur_kadro
        v = kur_kadro.oku()
        n, liste = v["sayilar"]["robot"], v["sayilan_robot"]
        if not isinstance(n, int) or n <= 0 or n != len(liste) or len(set(liste)) != n:
            raise kur_kadro.KadroDurdu("kadro: sayilar.robot %r ↔ sayilan_robot %d (benzersiz %d) tutmuyor. BASILMADI"
                                       % (n, len(liste), len(set(liste))))
        # K50 (27 Eyl): tekil robot sayısının yanında görev koşusu basılır (/robots ile aynı biçim; denetçi @016dec2 küçük b).
        _KADRO = {"robot": n, "sayilan": frozenset(liste), "an": v["an"], "kosu": v["sayilar"]["gorev_kosu"],
                  "gun": kur_kadro.gun(v["an"]), "gun_en": kur_kadro.gun(v["an"], en=True)}
    return _KADRO

# Rozet metni de tek kaynaktan: "SM 191 · AI 320" elle yazılmaz.
def mufredat_metni(en=False):
    b = OLCUM["kart_biten"]
    # Aşama 1b (3 Eki): alan adları da basılmaz (hafıza sayfada-ders-yok-copy-wwp: kampüs/kurs adı pazarlama cümlesine girmez;
    # görünür karşılık yalnız "Kaynak İzi"). Önceki kural "alan adları serbest" idi. Sayılar kalır: 191 + 320 = 511.
    parca = " + ".join("%d" % b[k] for k in ("strategic-marketing", "ai-automation"))
    # NOT: şefin önerdiği "iki kampüsün müfredatı" ifadesi YASAKLI ad içeriyor ("kampüs",
    # kullanıcı kuralı: kaynağın özel adları dış yüzeyde geçmez).
    return ("two fields' curriculum: " if en else "iki alanın müfredatı: ") + parca


# --- Görsel katman Faz 1 · KARAR-gorsel-katman.md §2 (a1 a2 a3 b1 b2 b3 e1 e2 e4 f1 f2 f3 f5) ---
# Değişmez üç kural, üçü de aşağıda KAPI ile ölçülür:
#   ① İçerik JS olmadan görünür. Gizleyen her kural `html.js` altında; işaret aşağıdaki tek satırlık script.
#   ② `prefers-reduced-motion: reduce` → hareket 0 (CSS), son değerler anında (hareket.js).
#   ③ Gözlemci ateşlenmezse 400 ms sonra içerik yine açılır (01M0TQER954B12GZPNR0K228JT fail-safe).
JS_ISARET = '<script>document.documentElement.className+=" js"</script>'


# Türkçe belirtme hâli eki, sayının OKUNUŞUNA göre. Sabit bir ek ("'i") her sayıda yanlış:
# 19 "on dokuz" → 19'u · 13 "on üç" → 13'ü · 40 "kırk" → 40'ı. Sayfada sayı üretici basar, dolayısıyla
# eki de üretici bilmek zorunda (elle yazılmış metin yok).
_EK = {1:"i",2:"yi",3:"ü",4:"ü",5:"i",6:"yı",7:"yi",8:"i",9:"u",10:"u",20:"yi",30:"u",40:"ı",
       50:"yi",60:"ı",70:"i",80:"i",90:"ı",100:"ü",1000:"i"}
def sayi_eki(n):
    """Sayının son okunan öbeğine göre ek: 39 → 'u (dokuz) · 30 → 'u (otuz) · 100 → 'ü (yüz)."""
    n = int(n)
    son = n % 10
    if son: return _EK[son]
    yuz = n % 100
    if yuz: return _EK[yuz]
    if n % 1000: return _EK[100]      # 100, 200 ... "yüz" ile biter
    return _EK[1000]                  # 1000, 2000 ... "bin" ile biter

# Ayrılma hâli eki de okunuştan (F7b: Hakkımızda "2021'den beri"; sabit "'ten" 2023'te doğru, 2021'de yanlış olurdu).
_AYRILMA = {1:"den",2:"den",3:"ten",4:"ten",5:"ten",6:"dan",7:"den",8:"den",9:"dan",10:"dan",20:"den",30:"dan",40:"tan",
            50:"den",60:"tan",70:"ten",80:"den",90:"dan",100:"den",1000:"den"}
def sayi_ayrilma_eki(n):
    """2021 → 'den (bir) · 2023 → 'ten (üç) · 2030 → 'dan (otuz) · 2000 → 'den (bin)."""
    n = int(n)
    if n % 10: return _AYRILMA[n % 10]
    if n % 100: return _AYRILMA[n % 100]
    if n % 1000: return _AYRILMA[100]
    return _AYRILMA[1000]

# Başlıkta geçen sayılar yazıyla (1-16): "sekiz soru", "beş şey". Sayı listeden sayılır, yazısı buradan.
_YAZI_TR = {1:"bir",2:"iki",3:"üç",4:"dört",5:"beş",6:"altı",7:"yedi",8:"sekiz",9:"dokuz",10:"on",
            11:"on bir",12:"on iki",13:"on üç",14:"on dört",15:"on beş",16:"on altı"}
_YAZI_EN = {1:"one",2:"two",3:"three",4:"four",5:"five",6:"six",7:"seven",8:"eight",9:"nine",10:"ten",
            11:"eleven",12:"twelve",13:"thirteen",14:"fourteen",15:"fifteen",16:"sixteen"}
def sayi_yazi(n, en=False):
    return (_YAZI_EN if en else _YAZI_TR)[int(n)]

# İyelik eki de okunuştan ("96'sı", "12'si", "98'i", "4'ü"): belirtme ekinden farklı (altı → altıyı ama altısı).
_IYELIK = {1:"i",2:"si",3:"ü",4:"ü",5:"i",6:"sı",7:"si",8:"i",9:"u",10:"u",20:"si",30:"u",40:"ı",
           50:"si",60:"ı",70:"i",80:"i",90:"ı",100:"ü",1000:"i"}
# "N hükümden M'… geçti" iyelik ister (otuz altısı → 36'sı), belirtme değil (36'yı). 28'de iki ek aynı ("yirmi sekizi") olduğu için
# hata görünmüyordu; 24 Eyl basımında 36 çıkınca "36'yı geçti" basıldı (fiyat-site PR'ı, kendi ölçüm).
def sayi_iyelik(n):
    """96 → 'sı (altısı) · 12 → 'si (ikisi) · 98 → 'i (sekizi) · 40 → 'ı (kırkı) · 100 → 'ü (yüzü)."""
    n = int(n)
    if n % 10: return _IYELIK[n % 10]
    if n % 100: return _IYELIK[n % 100]
    if n % 1000: return _IYELIK[100]
    return _IYELIK[1000]

def giris(n):
    """a1 · kademeli hero girişi: 1..6 → 0/90/180/220/270/360 ms (01M0TQG9FQKWCRR7VQH2SQ4GDR ölçümü)."""
    return ' data-giris="%d"' % n

def sayac(deger):
    """a3 · sayaç: bitiş değeri HTML'de BASILI durur (olcum()); JS yoksa da sayı görünür."""
    return '<b data-sayac>%d</b>' % deger

# a2 ikinci kat (F7): şemanın robot düğümleri CANLI veri taşır ve robotun kaydına bağlanır.
# Rol ↔ robot dizini, /robots sayfasının gruplamasından ÖLÇÜLDÜ (kur_r.py grup() blokları, 22 Eyl 22:1x):
#   organized: satis + organizasyon skill'leri · optimized: site + kurulum · systemized: musteri-bulma.
# Koşu sayısı = rolün KADRO robotunun kayıt dizini (satis · kurulum · musteri-bulma); bağlantı o robotun günlüğü.
ROL = (("organized", ("satis", "organizasyon"), "satis"),
       ("optimized", ("site", "kurulum"), "kurulum"),
       ("systemized", ("musteri-bulma",), "musteri-bulma"))
class KatDurdu(SystemExit):
    """Şemanın canlı katı ölçümle tutmuyor. Sayfa BASILMAZ."""

# Şemanın üç düğümü ADIMDIR, robot değil. 26 Eyl (kadro-tam-sayim): / ve /yatirimci "üç probot sırayla çalışır" diyordu, "üç" ROL'ün
# uzunluğuydu; #78 düğümlere "hizmet hattı" dedi. K51 (ders kararı 27 Eyl, şef 16:0x: Bilinc/orkestra/plan-anlik/20260927-ders-
# kararlari-9.md): müşteri akışı "üç adım" diye, sonuç adıyla anlatılır; "hizmet hattı" dördüncü terimdi, "üç adım"a indi (tek kavram,
# tek kelime). Robot sayısı müşteri sayfasında basılmaz (kadro_sayimi() yalnız /robots ve /yatirimci kanıt bölümü). Dayanak:
# BjdAwbAU vtt:101 "It creates confusion and confusion kills sales." · oAsDFGO7 vtt:265 "The first, no tool names."
# Adım sayısı ROL'den yazıyla basılır; ROL değişir de sözlükte karşılığı yoksa basım durur (elle "üç" kalmaz).
_SAYI_YAZI = {3: ("üç", "three")}
def adim_sayisi():
    if len(ROL) not in _SAYI_YAZI:
        raise KatDurdu("ROL %d adım, _SAYI_YAZI'da yazısı yok. BASILMADI" % len(ROL))
    return _SAYI_YAZI[len(ROL)]
def adim_cumlesi():
    """Mekanizma cümlesi (TR, EN), K51 ana sayfa kalıbı birebir: şema altı · / hizmet listesi · /yatirimci Mekanizma buradan basar."""
    tr, en = adim_sayisi()
    # Aşama 1 (3 Eki): "müşteri" → "alıcı" (COPY-SM 02-TASLAKLAR.md:10-11; hafıza musteri-kelimesi-yok). Cümle tek tanım: basılı
    # cevap sayfaları ve llms.txt aynı commit'te birebir eşitlendi (cevap-ek 103 · 110 dahil).
    return ("Recla %s adımda çalışır: önce kaçağı teşhis eder, sonra kaçağı kapatan sistemi kurar, sonra gelen alıcıyı takip eder." % tr,
            "Recla works in %s steps: first it diagnoses the leak, then it builds the system that closes it, then it follows up with incoming customers." % en)
def canli_kat():
    kat = {}
    for rol, dizinler, robot in ROL:
        # Koşu rolün BÜTÜN dizinlerinden sayılır (sistem sayısı gibi). Önce yalnız kadro robotu sayılıyordu:
        # "optimized · 6 sistem · 4 koşu" site dizininin 23 koşusunu dışarıda bırakıyordu (F7 öz-denetim 1. tur K3).
        # Bağlantı rolün /robots bölümüne: orada rolün iki günlüğü de ayrı ayrı sayısıyla duruyor.
        kat[rol] = {"skill": sum(1 for s in OLCUM["skiller"] if s.split("/")[0] in dizinler),
                    "kosu": sum(kayit_sayisi(d) for d in dizinler), "log": "/robots#%s" % rol,
                    "birim": toplam_birimi(dizinler)}
    # KAPI: rollerin skill toplamı diskteki kurulu sisteme eşit olmalı (bir skill iki role ya da hiçbir role düşmesin)
    if sum(v["skill"] for v in kat.values()) != OLCUM["skill"]:
        raise KatDurdu("rol skill toplamı %d ≠ kurulu sistem %d; ROL eşlemesi güncellenmeli. BASILMADI"
                       % (sum(v["skill"] for v in kat.values()), OLCUM["skill"]))
    return kat

def sema(m):
    """a2 · canlı şema: üç adım düğümü (ROL; robot değil) + 6 akış çizgisi (4 ileri, 2 geri besleme), görünür alana
    girince 90 ms arayla çizilir. Ok uçları yolun parçası; çizgiler çizilmeden ok ucu görünmez.
    İKİNCİ KAT (F7): her robot düğümü diskten ölçülmüş iki sayı taşır (kurulu sistem · koşu) ve o
    robotun yapım günlüğüne bağlanır. Böylece şema süs değil, sistemin kendisi: tıkla, kaydı gör.
    Ders: M71SLJTB ("Live System Schematic") · 01M0TQGYYMDBQXXVBNE8J3BB46 (90 ms arayla çizim,
    rezerve yükseklik) · OULS5Fpu (kolay özümseme) · MyrEnYxu (hareket + kontrast) · SJ9l98kf (paper trail).

    DİKEY düzen, ölçümle seçildi: yatay 640x220 düzende yazı 375 pikselde 6 px'e düşüyordu.
    Geri besleme çizgilerinin YAZILI etiketi SVG'de değil, altındaki HTML cümlesinde (dil taşması, F6)."""
    kimlik = m.ph_id        # bir kez alınır: aria-labelledby ile <title id> aynı olmalı
    kat = canli_kat()
    G = 360
    KUTU_X, KUTU_G = 96, 168
    H = (46, 60, 60, 60, 46)                      # robot düğümleri üç satırlık (ad · iş · canlı sayı)
    ARA = 44
    UST = [12]
    for h in H[:-1]: UST.append(UST[-1] + h + ARA)
    Y = UST[-1] + H[-1] + 12
    orta = lambda i: UST[i] + H[i] // 2
    def kutu(i, robot=False):
        return ('<rect x="%d" y="%d" width="%d" height="%d" rx="14" class="dugum%s"/>'
                % (KUTU_X, UST[i], KUTU_G, H[i], " probot" if robot else ""))
    def yazi(i, tr_ad, en_ad, tr_not, en_not):
        return ('<text x="%d" y="%d" class="ad" data-i18n="%s">%s</text>'
                '<text x="%d" y="%d" class="not" data-i18n="%s">%s</text>'
                % (KUTU_X + 14, UST[i] + 20, m.ph(tr_ad, en_ad), tr_ad,
                   KUTU_X + 14, UST[i] + 36, m.ph(tr_not, en_not), tr_not))
    def robot(i, rol, tr_not, en_not):
        v = kat[rol]
        # birim canli_kat()'tan: karışık rolde "kayıt", tek günlüklü rolde günlüğün kendi birimi (8. tur c2 · 10. tur c3)
        btr, ben = v["birim"]
        tr = "%d sistem · %d %s" % (v["skill"], v["kosu"], btr)
        en = "%d systems · %d %s" % (v["skill"], v["kosu"], ben)
        etiket_tr = "run %s: %d kurulu sistem, %d %s; kadro sayfasındaki bölümü" % (rol, v["skill"], v["kosu"], btr)
        etiket_en = "run %s: %d installed systems, %d %s; its section on the crew page" % (rol, v["skill"], v["kosu"], ben)
        return ('<a href="%s" class="dugum-bag" aria-label="%s" data-i18n-aria="%s">' % (v["log"], etiket_tr, m.ph(etiket_tr, etiket_en))
                + kutu(i, True) + yazi(i, rol, rol, tr_not, en_not)
                + '<circle cx="%d" cy="%d" r="3" class="nokta"/>' % (KUTU_X + 17, UST[i] + 48)
                + '<text x="%d" y="%d" class="sayi" data-i18n="%s">%s</text>' % (KUTU_X + 25, UST[i] + 52, m.ph(tr, en), tr)
                + "</a>")
    OK_ASAGI = " l -4 -6 m 4 6 l 4 -6"
    OK_SAGA  = " l -6 -4 m 6 4 l -6 4"
    OK_SOLA  = " l 6 -4 m -6 4 l 6 4"
    hat = lambda i, d: '<path class="hat" style="--i:%d" pathLength="1" d="%s"/>' % (i, d)
    ileri = [hat(i, "M180 %d V%d%s" % (UST[i] + H[i], UST[i + 1] - 4, OK_ASAGI)) for i in range(4)]
    geri = [hat(4, "M%d %d H40 V%d H%d%s" % (KUTU_X, orta(3), orta(1), KUTU_X - 4, OK_SAGA)),
            hat(5, "M%d %d H320 V%d H%d%s" % (KUTU_X + KUTU_G, orta(2), orta(1), KUTU_X + KUTU_G + 4, OK_SOLA))]
    # Düğüm adımdır, robot değil (K51); bağlantı /robots#<rol> hizmet bölümüne gider (canli_kat "log").
    htr, hen = adim_sayisi()
    # Aşama 1 (3 Eki): "müşteri" → "alıcı"; Türkçe cümlede yalnız "organized" (anatomik bulgu 5) → robotun tam özel adı "run organized".
    baslik_tr = ("Recla'nın akışı: işletme gelir, %s adım sırayla işler, alıcı geri döner. İki çizgi run organized'a geri döner: ölçüm ve tekrar. "
                 "Her adım düğümü kurulu sistem ve kayıt sayısını taşır, kadro sayfasındaki bölümüne bağlanır." % htr)
    baslik_en = ("Recla's flow: a business arrives, %s steps run in sequence, a customer comes back. Two lines return to organized: the measurement and the repeat. "
                 "Each step node carries its installed systems and record count, and links to its section on the crew page." % hen)
    return ('<svg class="sema" viewBox="0 0 %d %d" style="aspect-ratio:%d/%d" role="img" aria-labelledby="%s" xmlns="http://www.w3.org/2000/svg">'
      % (G, Y, G, Y, kimlik)
      + '<title id="%s" data-i18n="%s">%s</title>' % (kimlik, m.ph(baslik_tr, baslik_en), baslik_tr)
      + kutu(0) + kutu(4)
      + "".join(ileri) + "".join(geri)
      + yazi(0, "İşletme", "Business", "adı ve şehri", "name and city")
      + robot(1, "organized", "teşhis eder", "diagnoses")
      + robot(2, "optimized", "kurar", "builds")
      + robot(3, "systemized", "takip eder", "follows up")      # ders kararı 5 (Bilinc/recla/kararlar-22eyl/5-uc-adim-cumlesi.md §4)
      + yazi(4, "Alıcı", "Customer", "geri döner", "comes back")
      + "</svg>"
      + '<p class="sema-alt">' + m.s(
          adim_cumlesi()[0] + " Soldaki çizgi tekrarı, sağdaki ölçümü geri götürür.",
          adim_cumlesi()[1] + " The line on the left carries the repeat back, the one on the right the measurement.")
        + " " + k("y7Od6Ha0", "uhgWRc4g", "IcFneFCE")          # ders kararı 5 (§5): XWobK9US sıra vermiyor, çıktı
        + " " + m.s("Düğüme dokun: o adımın sistemleri ve kayıtları açılır.", "Tap a node: that step's systems and logs open.") + " " + k("SJ9l98kf") + "</p>")

def kosu_seridi(m, bolum=True):
    """b1 · koşu şeridi: GERÇEK denetçi hükümlerinden 6 satır (kur_kosu.veri()).
    b2 · dürüstlük çipi: hüküm dağılımı yazılır, saptı ve eksik satırlar da görünür, ayıklama yok.
    b3 · beyaz liste: yalnız saat · iş cümlesi · hüküm · ders kimliği basılır; kapı kur_kosu.kapi().
    Ders: O77lZXzD (sonucun canlı gösterimi) · XJUqWH34 (proof/proxy, yalan yok) · UlyZHxIs (erken, acemi değil) ·
    DruFs8PM (kayıt = proof of work) · fsOHWDD4 (görünen 3 satır, kalanı tık = kapatılmamış boşluk)."""
    import kur_kosu
    v = kur_kosu.veri(6)
    S = m.s
    def satir(x, i):
        return ('<li%s style="--n:%d"><time>%s</time>'
                '<i class="hukum h-%s">%s</i>'
                '<span class="robot-adi">%s</span>'
                '<span class="is">%s</span>%s</li>'
                % (' data-n="%d"' % i if i is not None else "", i or 0, x["saat"],
                   x["hukum"], S(x["hukum_tr"], x["hukum_en"]),
                   S(x["robot_tr"], x["robot_en"]), S(x["is_tr"], x["is_en"]), k(x["ders"])))
    # b1-b3 · ALTI SATIR DA AÇIK. Önce son üçü `<details>` içinde kapalıydı; o üçünün üçü de "eksik"
    # hükmüydü, yani sayfa geçmeyenleri tıkın arkasına koymuş oluyordu. Fişin şartı bunun tersi:
    # "saptı ve eksik satırlar da görünür". Kademe yalnız ilk üçte kalıyor (hepsi kademelenirse
    # son satır 2 saniye sonra gelirdi); dördüncüden sonrası anında görünür.
    ilk = "".join(satir(x, i) for i, x in enumerate(v["satirlar"][:3]))
    kalan = "".join(satir(x, None) for x in v["satirlar"][3:])
    d = v["dagilim"]
    ic = ('<div class="kosu acil">'
      '<div class="kosu-ust"><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">'
      + S("%d hükümden %d'%s geçti (%s)" % (v["toplam"], d["aligned"], sayi_iyelik(d["aligned"]), v["an_tr"]),
            "%d of %d verdicts passed (%s)" % (d["aligned"], v["toplam"], v["an_en"]))
      + '</span><span>'
      # Dürüstlük: burada 39 hükmün 6'sı basılıyor; "hepsi aşağıda" demek sayıyı olduğundan çok gösterirdi.
      + S("%d saptı · %d eksik · en son altısı aşağıda" % (d["drifted"], d["incomplete"]),
          "%d drifted · %d incomplete · the latest six are below" % (d["drifted"], d["incomplete"]))
      + '</span></div><ul class="kosu-liste">' + ilk + kalan + '</ul>'
      + '<p class="aciklama">' + S(
        "Bu satırlar Recla'nın kendi denetçisinin hükümleri; işi yapan probot değil, ayrı bir denetçi yazdı. Geçmeyenler de burada duruyor. İş ortağı sonucu hâlâ sıfır, bu kayıtlar vekil kanıttır.",
        "These lines are the verdicts of Recla's own auditor; a separate auditor wrote them, not the probot that did the work. The ones that did not pass are here too. Client results are still zero; these records are proxy evidence.")
      + " " + k("ormd8kWA", "XJUqWH34", "UlyZHxIs") + "</p>"
      # b5 · şerit yapım günlüğüne bağlanır: görünen 6 satır kapatılmamış boşluk, kalanı tık (fsOHWDD4)
      + kayit_bag(m, "organizasyon") + "</div>")
    if not bolum:
        return ic, v
    return ('<section class="bolum"><h2 class="gozetim">'
            + S("Denetçi en son ne dedi", "What the auditor said last")
            + "</h2>" + ic + "</section>"), v


# ——— c1 · c2 · c3 · "İşletmeni yaz" kutusu ———————————————————————————————————————
# DURUM: HAZIR AMA BASILMIYOR. F5 (`api/isletme.js`, PR #34) main'e girene kadar `isletme_kutusu()`
# hiçbir sayfadan çağrılmaz; çağrılmadığı için CSS'i ve JS'i de sayfaya girmez (ölü bölge 0,
# Recla/CLAUDE.md §3). F5 merge edilince tek satır: hero'nun altına `isletme_kutusu(m)` eklenir.
# Sözleşme (F5 `infra/isletme-kutusu.md` §1): POST /api/isletme {isletme, sehir} → {ok, teshis, olcum}
#   · 200 teşhis · 400 doğrulama · 429 günlük tavan · 502 yukarı akış. Sayıları ve ders kimliklerini
#   SUNUCU basar, model değil; bu katman yalnız gelen JSON'u gösterir.
# ÖRNEK KARTLAR: F5'in canlıda ÖLÇTÜĞÜ üç kurgusal işletmenin gerçek çıktısı
#   (`Robotlar/site/skills/isletme-tanisi/cikti/*.json`). Uydurulmadı; rozeti "örnek · kurgusal işletme"
#   (c3 · VD3XtFoP: kurgusal persona etiketlenir).
ORNEK_TESHIS_KOK = _OLCUM_KOK/"Robotlar"/"site"/"skills"/"isletme-tanisi"/"cikti"

class KutuDurdu(SystemExit):
    """Örnek teşhisler okunamadı ya da beklenen alanları taşımıyor. Kutu BASILMAZ."""

# Sunucu tablosu 23 Eyl'de kaynak izi diline geçti (dogrula.js: "eşik dersin …" → "eşik kaynağın …"). Örnek kartlar canlıda
# kaydedilmiş çıktıdır; içlerindeki SUNUCU TABLOSU metni (model yazmaz, sunucu basar) bugünkü tabloyla aynı olsun diye yalnız
# bu çiftler çevrilir, model yargısına dokunulmaz. Ağsız eşdeğerlik ölçüldü (23 Eyl 05:1x): kayıttaki model yargısı yeni
# dogrula.js'ten geçince çıktı yalnız bu metinde ayrışıyor (liman-dis `proje.kabul_sarti.metin`, öteki ikisi 0 fark).
# KAPI: yeni metin dogrula.js'te yoksa ya da eskisi hâlâ oradaysa örnek BASILMAZ (tablo ile eşleme ayrışmasın).
# Şef kararı 2 Eki (Ö1 · "ücretsiz ilk iş yok"): kayıtlı örnek teşhis paketindeki "ilk vaka ücretsiz" sözü yayında nötr cümleye döner;
#   canlı akışın düzeltmesi ayrı iş. Değer hem düz hem &quot;-kaçışlı JSON içinde aynı kalır (tırnak içermez).
ORNEK_PAKET_NOTR = (("ücretsiz, yalnız ilk vaka için; karşılığı vaka izni, ölçülmüş öncesi ve sonrası ve teyit cümlesi",
                     "örnek · teşhis ücretsiz; iş aylık abonelikle"),
                    ("Sonrası ücretli; fiyat kapsam yazıldıktan sonra görüşmede verilir.",
                     "Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir."),
                    # #779 sözlük (The Reader 21 Kas): teşhis «on beş dakika» değil, teşhis görüşme değil
                    ('"ad": "On beş dakika"', '"ad": "Teşhis"'), ("Teşhis görüşmesi ücretsizdir", "Teşhis ücretsizdir"))
ORNEK_TABLO_TAZE = (("eşik dersin kendi vakasında", "eşik kaynağın kendi vakasında"),
                    ("eşik dersin vakasında", "eşik kaynağın vakasında"))
def _tablo_tazele(metin):
    kaynak = (ORNEK_TESHIS_KOK.parent/"dogrula.js").read_text(encoding="utf-8")
    for eski, yeni in ORNEK_TABLO_TAZE:
        if yeni not in kaynak or eski in kaynak:
            raise KutuDurdu("örnek tablo eşlemesi dogrula.js ile tutmuyor: %r → %r" % (eski, yeni))
        metin = metin.replace(eski, yeni)
    for eski, yeni in ORNEK_PAKET_NOTR:  # dogrula.js'e bağlı değil: kayıtlı çıktının yayın görünümü (ücretsiz ilk iş yok)
        metin = metin.replace(eski, yeni)
    return metin
def ornek_teshisler():
    ALANLAR = ("isletme", "sehir", "farkindalik", "sofistikasyon", "eslesme", "gostergeler",
               "proje", "teklif_15sn", "paket", "uyarilar")
    out = []
    for f in sorted(ORNEK_TESHIS_KOK.glob("*.json")):
        d = json.loads(_tablo_tazele(f.read_text(encoding="utf-8")))
        t = d.get("teshis", d)
        eksik = [a for a in ALANLAR if a not in t]
        if eksik:
            raise KutuDurdu("örnek teşhis eksik alan taşıyor (%s): %s" % (f.name, eksik))
        if len(t["gostergeler"]) != 3 or len(t["uyarilar"]) != 2:
            raise KutuDurdu("örnek teşhis şemaya uymuyor: %s" % f.name)
        out.append({a: t[a] for a in ALANLAR})
    if not out:
        raise KutuDurdu("örnek teşhis okunamadı: %s" % ORNEK_TESHIS_KOK)
    return out

def isletme_kutusu(m, yem=("", "")):
    """Hero'nun hemen altına giren canlı teşhis kutusu. `yem` = önceden doldurulmuş örnek (c4, yatırımcı)."""
    S = m.s
    p1 = m.ph("ör. Yıldız Klima Servisi", "e.g. Yıldız HVAC Service")
    p2 = m.ph("ör. Pendik", "e.g. Pendik")
    ornek = json.dumps(ornek_teshisler(), ensure_ascii=False).replace('"', "&quot;")
    return ('<div class="canli" data-isletme-kutusu data-ornek="' + ornek + '">'
      '<div class="baslik"><i></i> ' + S("İşletmeni yaz", "Type your business") + "</div>"
      '<p class="duz">' + S(
        "İşletmenin adını ve şehrini yaz. Alıcının nerede olduğunu, hangi projeyle başlanacağını ve satırların kaynak izini gör.",
        "Type your business name and city. See where your customer is, which project to start with, and the Source Trail beside the lines.")
      + " " + k("X6bW5BcZ", "dwFJ4cP7", "O77lZXzD") + "</p>"
      '<div class="form" style="margin-top:12px">'
      '<label for="k-isletme">' + S("İşletme", "Business") + '</label>'
      '<input id="k-isletme" data-isletme type="text" data-i18n-ph="' + p1 + '" placeholder="ör. Yıldız Klima Servisi" autocomplete="organization" maxlength="120" value="' + yem[0] + '">'
      '<label for="k-sehir">' + S("Şehir / ilçe", "City / district") + '</label>'
      '<input id="k-sehir" data-sehir type="text" data-i18n-ph="' + p2 + '" placeholder="ör. Pendik" autocomplete="address-level2" maxlength="80" value="' + yem[1] + '">'
      '<div><button class="pill cerceve" type="button" data-calistir>' + S("Teşhisi göster", "Show the diagnosis") + "</button></div>"
      '<div class="durum" data-durum role="status" aria-live="polite"></div></div>'
      '<div data-cikti></div></div>')

class HareketKapisi(SystemExit):
    """Hareket kuralı ihlali. Sayfa BASILMAZ."""

def hareket_kapisi(doc, ad="sayfa"):
    """ÜÇ KAPI (hiçbiri geçmezse sayfa basılmaz) - 22 Eyl F6:
    ① JS işareti var mı (yoksa `html.js` kuralları hiç açılmaz, içerik gizli kalırdı)
    ② İçeriği gizleyen her CSS kuralı `html.js` ile başlamalı (JS kapalıyken sayfa tam görünür)
    ③ Bölüm başına ödül (`.acil`) en çok 1 (e1: fazlası gürültü)."""
    import re as _re
    if JS_ISARET not in doc:
        raise HareketKapisi("%s: JS işareti yok; gizleme kuralları açılmazdı. BASILMADI" % ad)
    # Yalnız HAREKET öğelerine (reveal · şema · kademeli giriş) bakılır. Bal küpü alanı (.bal) ve
    # @keyframes'in `from` karesi içeriği gizlemez; kapı onları eleyemezse yanlış alarm verir
    # (robot-kosu-tuzaklari: yalancı alarm veren denetçi denetçi değildir).
    HAREKET_SECICI = _re.compile(r"\.acil\b|\.sema\b|data-giris|\.kosu-liste")
    GIZLER = _re.compile(r"opacity\s*:\s*0(?![.\d])|visibility\s*:\s*hidden|display\s*:\s*none")
    for blok in _re.findall(r"<style[^>]*>(.*?)</style>", doc, _re.S):
        for kural in _re.findall(r"([^{}@]+)\{([^{}]*)\}", blok):
            sec, govde = kural[0].strip().splitlines()[-1].strip(), kural[1]
            if HAREKET_SECICI.search(sec) and GIZLER.search(govde) and "html.js" not in sec:
                raise HareketKapisi("%s: hareket öğesini gizleyen kural `html.js` altında değil: %r. BASILMADI" % (ad, sec[:70]))
    govde = doc.split("</style>", 1)[-1]
    for bol in _re.findall(r"<section\b.*?</section>", govde, _re.S):
        n = len(_re.findall(r'class="[^"]*\bacil\b', bol))
        if n > 1:
            bas = _re.search(r'gozetim">(?:<span[^>]*>)?([^<]{0,40})', bol)
            raise HareketKapisi("%s: bir bölümde %d ödül var (en çok 1): %s. BASILMADI"
                                % (ad, n, bas.group(1) if bas else bol[:60]))
    return True

class Metin:
    def __init__(self): self.tr={}; self.en={}; self.n=0; self.sss=[]; self._svg=0
    @property
    def ph_id(self):
        """SVG <title> kimliği; aynı sayfada iki şema olursa çakışmasın."""
        self._svg += 1; return "sema-baslik-%d" % self._svg
    def s(self,tr,en=None):
        self.n+=1; key="k%d"%self.n; self.tr[key]=tr; self.en[key]=en if en is not None else tr
        return '<span data-i18n="%s">%s</span>'%(key,tr)
    def ph(self,tr,en):
        self.n+=1; key="k%d"%self.n; self.tr[key]=tr; self.en[key]=en; return key
def k(*ids): return " ".join('<code class="k">%s</code>'%i for i in ids)
# B53-3 (D9 · S15): kimliğin yanında dersin okunur adı. Ad kimlikler3.js RC_KIMLIK'ten (kartın başlığından basılır, kimlik_ekle.ad_bul);
#   ilk parça = ders adı. Ad yoksa DURUR (uydurma yok).
def _rc_kimlik():
    t = (pathlib.Path(__file__).resolve().parent / "kimlikler3.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"window\.RC_KIMLIK = (\{.*?\});\n", t).group(1))
def kad(*ids):
    import html as _h
    M = _rc_kimlik(); out = []
    for i in ids:
        if i not in M: raise SystemExit("kimliğin okunur adı yok: %s" % i)
        out.append('<code class="k">%s</code> <span class="k-ad" style="font-size:13px;font-weight:400;letter-spacing:0;white-space:nowrap;color:var(--soluk)">%s</span>' % (i, _h.escape(M[i].split(" · ")[0])))
    return " ".join(out)
def rozet(m,tr,en,olcum=False):
    # Rozet kısaltma taşır ("ölçüldü", "kaynak izli çıpa"). Ekran okuyucuya ne olduğu söylenir.
    ad = "Recla'nın kendi ölçümü" if olcum else "kaynak etiketi"
    return '<span class="rozetli%s" role="note" aria-label="%s">%s</span>'%(" olcum" if olcum else "", ad, m.s(tr,en))
# K59a (29 Eyl, ders kararı Bilinc/orkestra/plan-anlik/20260929-K59-ISIM-METINLERI-KARAR.md:42): logo yanı ne sattığını söyler,
# unvan değil. fpFlApB7 HL:202-205 "what we do for them as soon as possible." · WBR:165-173 ad + tanım. Kullanıcı 29 Eyl 02:43:
# iç unvanlar "Müşteri sayfasından çıksın". Her üretici bu sabiti basar (kur_r · kur_robotla · kur_insider · kur_cerceve · landing).
LOGO_ALT = "satış probotu"
def dil_ui(): return ''   # R4: TR/EN her sayfada menünün içinde (dil_ui_min, ust()); sağ üstte sabit anahtar yok
# /yatirimci DOKUNULMAZ (kullanıcı 28 Eyl 05:4x "simdiki yatirimci sayfasi siyah oyle kalsin"; fiş 20260928-0740): main'deki
# başlık ve dil anahtarı birebir. kur_y bunları çağırır; sayfa main ile aynı kalır (kuyruk alt=False, menu_js=False).
def dil_ui_eski(): return '<div class="dil" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button><button type="button" data-dil="en" aria-pressed="false">EN</button></div>'
def ust_eski(m): return '<header class="ust giris">'+ISARET+'<div><div class="marka">Recla</div><div class="alt">'+LOGO_ALT+'</div></div></header>'
# ——— R4 · SİTENİN ORTAK GEZİNME ANATOMİSİ (prototip; kullanıcı 28 Eyl 07:1x: "bu sitenin icinde navigasyon sorunu var bir yere
# gidince her yere ulasamiyorsun"). TEK KAYNAK: SITE_HARITA. Buradan: her sayfanın üst menüsü (ust), alt bilgisi (ortak_alt),
# yasal sayfaların listeleri (kur_cerceve NAV · ALT_BAG) ve ana sayfanın menüsü (MENU). Ölçüm: plan-anlik/20260928-NAVIGASYON.
# Menü ve alt bilgi metni sayfanın i18n sözlüğüne ANAHTAR olarak girmez (data-tr/data-en; TOGGLE çevirir): hiçbir sayfanın
# anahtar numarası kaymaz. Müşteri portalları (/supervise · /timeturk · /<işletme>) haritada yok: noindex, bilerek bağlantısız.
SITE_HARITA = (   # (yol, TR, EN, grup) · grup: menu · site · sirket · yasal
    ("/app", "Giriş", "Sign in", "menu"),
    ("/geo", "GEO probotu", "The GEO probot", "menu"),
    ("/robots/hareket", "Probot hareketleri", "Probot activity", "menu"),
    ("/hakkimizda", "Hakkımızda", "About", "menu"),
    ("/iletisim", "İletişim", "Contact", "menu"),
    ("/", "Ana sayfa", "Home", "site"),
    ("/robots", "Robotlar", "Robots", "site"),
    ("/vaka", "Vakalar", "Cases", "site"),
    ("/cevaplar", "Cevaplar", "Answers", "site"),
    ("/yatirimci", "Recla'ya yatırım", "Invest Recla", "sirket"),
    ("/kosullar", "Koşullar ve iade", "Terms and refunds", "yasal"),
    ("/gizlilik", "Gizlilik", "Privacy", "yasal"),
    ("/kvkk", "KVKK", "KVKK", "yasal"),
)
def _iki(tr, en, dil=None):
    if dil == "en": return '<span data-tr="%s" data-en="%s">%s</span>' % (tr, en, en)
    return '<span data-tr="%s" data-en="%s">%s</span>' % (tr, en, tr)
def ust(m, menu=True, dil=None, kendi=None, tr_en=True):
    """Ortak başlık: logo = ana sayfaya dönüş; menü (Giriş · GEO robotu · Robot hareketleri · Hakkımızda · İletişim · yatırım · TR·EN).
    m None ise sayfanın sözlüğü yok (cevap · portal): TR/EN anahtarı basılmaz, dil= sayfanın dili."""
    logo = ('<a class="marka-bag" href="/" aria-label="Recla · ana sayfa">' + ISARET
            + '<div><div class="marka">Recla</div><div class="alt">' + LOGO_ALT + '</div></div></a>')
    if not menu:
        return '<header class="ust ust-menu giris">' + logo + '</header>'
    cur = lambda y: ' aria-current="page"' if y == kendi else ''
    bag = "".join('<a href="%s"%s%s>%s</a>' % (y, ' class="giris"' if y == "/app" else '', cur(y), _iki(tr, en, dil)
                  + ('<small>recla.app/app</small>' if y == "/app" else '')) for y, tr, en, g in SITE_HARITA if g == "menu")
    bag += '<a class="silik" href="/yatirimci"%s>%s</a>' % (cur("/yatirimci"), _iki("Recla'ya yatırım", "Invest Recla", dil))
    return ('<header class="ust ust-menu giris">' + logo
            + '<div class="ucu"><button type="button" class="menu-dugme simge" data-menu aria-expanded="false" aria-controls="menu-panel" aria-label="Menü">'
            + MENU_SIMGE + '</button></div>'
            + '<nav id="menu-panel" class="menu-panel" aria-label="Ana menü"><button type="button" class="menu-kapat" data-menu-kapat>'
            + _iki("Kapat", "Close", dil) + ' <span aria-hidden="true">×</span></button>' + bag
            + (dil_ui_min() if (m is not None and tr_en) else '') + '</nav></header>')
def ortak_alt(dil=None, kendi=None):
    """Ortak alt bilgi: site haritasının tamamı, her sayfada aynı sıra. Künye sayfanın kendi imzasında kalır."""
    ad = {"menu": ("Recla", "Recla"), "site": ("Site", "Site"), "sirket": ("Şirket", "Company"), "yasal": ("Yasal", "Legal")}
    grup = []
    for g in ("site", "menu", "sirket", "yasal"):
        bag = " · ".join('<a href="%s"%s>%s</a>' % (y, ' aria-current="page"' if y == kendi else '', _iki(tr, en, dil))
                         for y, tr, en, gg in SITE_HARITA if gg == g)
        grup.append('<div class="grup"><b>%s</b>%s</div>' % (_iki(ad[g][0], ad[g][1], dil), bag))
    return '<footer class="alt-bilgi site-alt">' + "".join(grup) + '</footer>'
ALT_CSS = """
.alt-bilgi{margin-top:36px;padding-top:24px;border-top:1px solid var(--cizgi);display:grid;gap:14px;font-size:13px;line-height:1.6;color:var(--soluk);text-align:center}
.alt-bilgi a{color:var(--soluk);text-underline-offset:3px;display:inline-block;min-height:24px;line-height:24px}
.alt-bilgi a[aria-current]{color:var(--murekkep);font-weight:600}
.alt-bilgi .grup b{display:block;font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--soluk);margin-bottom:2px}
.alt-bilgi .imza{margin-top:14px}
.site-alt{max-width:680px;margin:0 auto;padding:24px 20px calc(120px + env(safe-area-inset-bottom,0px))}
.sayfa:has(+ .site-alt){padding-bottom:0}
.menu-panel a[aria-current]{color:var(--vurgu-metin)}
"""
# ——— Ortak başlık · menü barı (landing v6, 27 Eyl) ——————————————————————————————————————
# Kaynak: 02-METIN-v6.md 2.2 (IMG_4031: kullanıcının el yazısı menüsü, 23-VIZYON-VE-TALEPLER.md:948 "(menü)IMG_4031 sağ
# üstteki menü bara tıklayınca açılan yeri gör diye attım"). Menü kararı: kullanıcının kendi görseli > 25-CANLI-PLAN S12
# dizisi (K16 ders kararı, [TÜRETİLDİ] sıra). Kapalı hâl: logo + LOGO_ALT altyazı · Menü düğmesi · TR/EN. Açık hâl: 4 bağlantı
# + 1 silik (yatırım) = 5 `a` (01-DENETIM §6 ölçüt 3: ≤ 5). NEWSLETTER · X hesabı · MEDIA çıktı (hesap yok, O22).
# JS kapalıyken panel açık durur (gizleme yalnız html.js altında; hareket_kapisi ile aynı ilke). "Kapat (X)" v6 2.2 KORU
# (#99 denetçisi 28 Eyl: basılmamıştı); JS yokken işi olmadığı için gizli. Ders: VD3XtFoP "one CTA,
# minimal navigation and a clean conversion flow." · 01M0TQER954B12GZPNR0K228JT (tek dönüşüm; yatırım silik).
# Bağlantılar kök yollu ("/#geo"): başlık başka sayfaya da taşınabilsin.
# THE RUN KEYBOARD menü hedefi: tek sabit; test/landing-v6 buradan okur. Kayıt 02-METIN-v6.md:545 K32 → /robots/hareket.
# Kullanıcı 27 Eyl 23:4x "/app'e mi gidecek?" diye sordu; K57 ders kararı (plan-anlik/20260927-ders-kararlari-12.md, 28 Eyl):
# hedef /robots/hareket, değişmez; /app menü hedefi olmaz (ayrı sessiz "Giriş" bağlantısı /app yeniden inşa edilince).
RUN_KEYBOARD_HEDEF = "/robots/hareket"
MENU = (("/geo", "GEO probotu", "THE GEO PROBOT", None),
        (RUN_KEYBOARD_HEDEF, "Probot hareketleri", "PROBOT ACTIVITY",  # şef kararı 2 Eki: The Run Keyboard adı yalnız /app/runkeyboard
         ("Probotların hareketleri saatiyle açık kayıtta.", "The probots' moves, with their times, in the open log.")),
        ("/hakkimizda", "Hakkımızda", "ABOUT", None),
        ("/iletisim", "İletişim", "CONTACT", None))
MENU_SILIK = ("/yatirimci", "Recla'ya yatırım", "INVEST RECLA")
MENU_CSS = """
.ust-menu{flex-wrap:wrap;row-gap:10px;margin-bottom:28px}
.ust-menu .marka-bag{display:flex;align-items:center;gap:12px;text-decoration:none;min-height:44px}
.ust-menu .ucu{margin-left:auto;display:flex;align-items:center;gap:8px}
.menu-dugme.simge{width:44px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-color:transparent;background:transparent}
.menu-dugme.simge svg{width:22px;height:22px;display:block;overflow:visible}
.menu-dugme.simge path{stroke:currentColor;stroke-width:1.5;stroke-linecap:round;fill:none;transform-box:view-box;transform-origin:11px 11px;transition:transform .2s cubic-bezier(.32,.72,.33,1)}
.menu-dugme.simge[aria-expanded="true"] .c1{transform:translateY(3px) rotate(45deg)}
.menu-dugme.simge[aria-expanded="true"] .c2{transform:translateY(-3px) rotate(-45deg)}
@media (prefers-reduced-motion:reduce){.menu-dugme.simge path{transition:none}}
.ust-menu{position:relative}
@media (min-width:1100px){.ust-menu .menu-panel{position:absolute;right:0;top:calc(100% - 18px);width:340px;z-index:25;box-shadow:var(--golge-buyuk)}}
.menu-panel a.giris small{font-family:var(--mono);font-size:12.5px}
.menu-panel .dil-min{position:static;justify-self:start;display:flex;align-items:center;gap:0;background:none;border:0;border-radius:0;padding:0;margin:6px 0 2px;box-shadow:none}
.menu-panel .dil-min:hover,.menu-panel .dil-min:focus-within{box-shadow:none}
.dil-min button{background:none;border:0;border-radius:0;min-width:36px;min-height:44px;padding:0 4px;color:var(--soluk);font:500 13px/1 var(--sans);letter-spacing:.04em;cursor:pointer}
.dil-min button[aria-pressed="true"]{background:none;color:var(--murekkep);font-weight:700}
.dil-min .ayir{color:var(--soluk);font-size:13px;opacity:.6}
.menu-dugme{border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);font:600 14px/1 var(--sans);border-radius:99px;padding:0 16px;min-height:44px;cursor:pointer}
.menu-dugme:focus-visible{outline:2px solid var(--vurgu);outline-offset:2px}
.menu-panel{flex-basis:100%;display:grid;gap:2px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:10px 14px}
html.js .menu-panel{display:none}
html.js .menu-panel.acik{display:grid}
.menu-panel a{display:block;padding:12px 4px;min-height:44px;font-weight:600;text-decoration:none;border-bottom:1px solid var(--cizgi)}
.menu-panel a small{display:block;font-weight:400;font-size:13.5px;color:var(--soluk);margin-top:2px}
.menu-panel a.silik{font-weight:400;font-size:14px;color:var(--soluk);border-bottom:0}
.menu-kapat{justify-self:end;border:0;background:transparent;color:var(--soluk);font:600 14px/1 var(--sans);min-height:44px;min-width:44px;cursor:pointer}
html:not(.js) .menu-kapat{display:none}
"""
MENU_JS = """(function(){var b=document.querySelector("[data-menu]"),p=document.getElementById("menu-panel");if(!b||!p)return;
function ac(x){p.classList.toggle("acik",x);b.setAttribute("aria-expanded",x?"true":"false");}
b.addEventListener("click",function(){ac(!p.classList.contains("acik"));});
p.addEventListener("click",function(e){if(e.target.closest("a"))ac(false);if(e.target.closest("[data-menu-kapat]")){ac(false);b.focus();}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&p.classList.contains("acik")){ac(false);b.focus();}});})();"""
# R2 (kullanıcı 28 Eyl 05:4x): "menu tusunun acilmamis halinde menu yazmasin" · "acilan menunun en ustunde recla.app/app
# girisi olsun, altinda GEO Robot olsun" · TR/EN "inanilmaz bir sekilde minmalistlestir". K57 (28 Eyl ders kararı: /app menü
# hedefi olmaz) ile çelişir; kullanıcının 05:4x birebir sözü sonradır. Giriş bağlantısının metni YENİ anahtardır ve sayfanın
# sonunda doldurulur (menu_giris): mevcut anahtarların numarası kaymaz, metin karşılaştırması anahtar anahtar yapılır.
# R3: simge TR · EN ile aynı dilde: 1.5 çizgi (13 px yazının gövde kalınlığı), iki çizgi açılınca ×'e döner (aria-expanded).
MENU_SIMGE = ('<svg viewBox="0 0 22 22" aria-hidden="true"><path class="c1" d="M4 8h14"/><path class="c2" d="M4 14h14"/></svg>')
MENU_GIRIS_YER = "@@MENU_GIRIS@@"
def menu_giris(m, govde):
    S = m.s
    bag = '<a class="giris" href="/app">' + S("Giriş", "Sign in") + '<small>' + S("recla.app/app", "recla.app/app") + '</small></a>'
    assert govde.count(MENU_GIRIS_YER) == 1, "menü giriş yeri yok"
    return govde.replace(MENU_GIRIS_YER, bag)
# TR/EN varyant A (kullanıcı seçimi 28 Eyl, R2 karşılaştırmasından): "TR · EN", seçili kalın koyu, öteki soluk, çerçeve/dolgu yok.
# B (ayraçsız, alt çizgi) ve C (küçük harf mono "tr / en") yalnız karşılaştırmada gösterildi, üreticiye girmedi.
def dil_ui_min():
    return ('<div class="dil dil-min" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button>'
            '<span class="ayir" aria-hidden="true">·</span><button type="button" data-dil="en" aria-pressed="false">EN</button></div>')
def ortak_baslik(m):
    """Menü barlı ortak başlık (dil anahtarı içinde). Çağıran sayfa MENU_CSS'i ve MENU_JS'i de basar."""
    S = m.s
    bag = "".join('<a href="%s">%s%s</a>' % (h, S(tr, en), ('<small>' + S(*alt) + '</small>') if alt else "")
                  for h, tr, en, alt in MENU)
    bag += '<a class="silik" href="%s">%s</a>' % (MENU_SILIK[0], S(MENU_SILIK[1], MENU_SILIK[2]))
    return ('<header class="ust ust-menu giris"><a class="marka-bag" href="/" aria-label="Recla">' + ISARET
            + '<div><div class="marka">Recla</div><div class="alt">' + LOGO_ALT + '</div></div></a>'
            + '<div class="ucu"><button type="button" class="menu-dugme simge" data-menu aria-expanded="false" aria-controls="menu-panel" data-i18n-aria="%s" aria-label="Menü">' % m.ph("Menü", "Menu")
            + MENU_SIMGE + '</button></div>'
            + '<nav id="menu-panel" class="menu-panel" data-i18n-aria="%s" aria-label="Ana menü">' % m.ph("Ana menü", "Main menu")
            + '<button type="button" class="menu-kapat" data-menu-kapat>' + S("Kapat", "Close") + ' <span aria-hidden="true">×</span></button>'
            + MENU_GIRIS_YER + bag + dil_ui_min() + '</nav></header>')
# Kaynak izi lejantı (MEKANIZMA-ADI §3.2). "Her satırın bir kaynağı var" cümlesi çıktı: "her" yalnız kapısı ölçülmüş yüzeyde
# yazılır (§3), / ve /yatirimci'de cümle başına çip kapısı yok. Çip "taşır" fiiliyle anılır; "kaynak izine dayanır" pürüzlü (§6.3).
# Çipin davranışı TEK cümlede (#45 denetimi 23 Eyl 06:19): "bir daha dokun, talimatı oku" her çipte doğru değildi. Tarayıcıda
# /yatirimci'de 94 çipin 6'sında, /'da 122 çipin 7'sinde talimat metni (RC_SOZ) yok; dokununca yalnız kaydın adı açılıyor.
# Cümle bu yüzden koşullu: metni sayfada olan izde ikinci dokunuş kaynağın cümlesini açar (kimlikler3.js ipucu satırını da
# yalnız o izde basar). / · /yatirimci · /robots · /hakkimizda aynı cümleyi buradan alır.
# İpucu satırı (kullanıcı kararı 23 Eyl 09:2x, MEKANIZMA-ADI §3.2a): "bir daha dokun: kaynak izi" · EN "tap again: Source Trail".
# 2. tur (PR #47 öz-denetimi 20260923-094632, B3 + (i)): 1. turun cümlesi "Metni sayfada olan izde bir daha dokun, kaynak izini
# oku" idi. Koşul okunmuyordu (her çipin metni zaten sayfada; /robots'ta 198 çipin 102'sinde ikinci dokunuş bir şey açmıyor)
# ve "kaynak izini oku" lejantla çelişiyordu (lejant: küçük kod = kaynak izi, yani ekranda duranı okut). Koşul artık okurun
# GÖRDÜĞÜ şey: kimlikler3.js ipucu satırını yalnız cümlesi olan izde basar; cümle ipucuyu birebir anar ve ikinci dokunuşun NE
# açtığını söyler. Ders: rJ8kjd5C "You want your CTA to be clear. You want it to make sense." İpucu ve cümle ipucu.py'den.
import ipucu as _ipucu
LEJANT_TR = "Cümlelerin yanındaki küçük kod o cümlenin kaynak izi: dayandığı yazılı talimatın kimliği."
LEJANT_EN = "The small code beside a sentence is its Source Trail: the ID of the written rule behind it."
IZ_NASIL_TR, IZ_NASIL_EN = _ipucu.IZ_NASIL_TR, _ipucu.IZ_NASIL_EN     # cümle ipucu.py'de (kapının 4. kuralı birebir arar)
def legend(m, lejant=None):
    # lejant: (tr, en) — kodu görünür metinden çıkan sayfa (ana sayfa, Aşama 1) "küçük kod" yerine "küçük işaret" der.
    tr, en = lejant or (LEJANT_TR, LEJANT_EN)
    return '<p class="aciklama">'+m.s(tr+" "+IZ_NASIL_TR,en+" "+IZ_NASIL_EN)+" "+k("SJ9l98kf")+"</p>"
def canli_alan(m,ph_is,ph_sehir,metin_tr,metin_en,buton_tr,buton_en,kaynaklar):
    p1=m.ph(ph_is[0],ph_is[1]); p2=m.ph(ph_sehir[0],ph_sehir[1])
    return ('<div class="canli" data-isletmeni-yaz><div class="baslik"><i></i> '+m.s("İşletmeni yaz","Type your business")+'</div>'
      '<p class="duz">'+m.s(metin_tr,metin_en)+' '+k(*kaynaklar)+'</p>'
      '<div class="form" style="margin-top:12px"><label for="isletme">'+m.s("İşletme","Business")+'</label><input id="isletme" data-isletme type="text" data-i18n-ph="'+p1+'" placeholder="'+ph_is[0]+'" autocomplete="organization">'
      '<label for="sehir">'+m.s("Şehir / ilçe","City / district")+'</label><input id="sehir" data-sehir type="text" data-i18n-ph="'+p2+'" placeholder="'+ph_sehir[0]+'" autocomplete="address-level2">'
      '<div><button class="pill cerceve" type="button" data-calistir>'+m.s(buton_tr,buton_en)+'</button></div><div class="durum" data-durum></div></div><div data-cikti></div></div>')
# --- Sosyal hesaplar: 22 Eyl 2026 ölçüldü (Instagram profili tarayıcıda görüldü, LinkedIn 200 + sahte şirket 404 ile alet sınandı).
# Ölçülmeyen hesap buraya YAZILMAZ (uydurma yok).
SOSYAL=["https://www.instagram.com/recla.app/","https://www.linkedin.com/company/pcssoft/"]
# 29 Eyl 2026 (Bağlantı robotu, fiş 20260929-0124): X @ReclaStrategic tarayıcıda ölçüldü (profil "Recla", bio recla.app/robots;
# kırmızı örnek: youtube @yok-kanal 404). Hesap haritası "site bağlantısı eksik" bulgusu. Marka hesabıdır (şirketin değil).
SOSYAL_X="https://x.com/ReclaStrategic"
# Hangi hesap kimin (25 Eyl, GEO Teknik robotu · D6): /iletisim'in kendi cümlesi ayırır: "Recla: Instagram: @recla.app" ·
# "PCS Yazılım kurumsal: LinkedIn" · "Recla’nın ayrı bir LinkedIn sayfası henüz yok". Marka hesabı Brand düğümüne, şirket
# hesabı Organization düğümüne yazılır; ikisi karışırsa yapay zekâ Recla'yı şirket, PCS Yazılım'ı ürün sanar.
# KA22 · DKS §AK3 (12 Eki): X ayrı salt okur ölçümle (7bfa4419 · plan-anlik/20261012-KA22-PR/RECLASTRATEGIC-OLCUM.md) GEÇTİ: sayfa açılıyor,
# ad "Recla", bağlantı https://recla.app/robots → markanın (Brand #marka) sameAs'inde; şirkete (#kurum) yazılmaz.
SOSYAL_MARKA=[SOSYAL[0],SOSYAL_X]
# 28 Eyl (zincir bağları, şef fişi 20260928-2120 · KARAR 2 plan-anlik/20260928-ders-kararlari-moneyin-oncesi.md): recla.app → pcssoft.org.
# Şirketin kendi sitesi ölçüldü 28 Eyl 21:2x: pcssoft.org 307 → www.pcssoft.org/tr 200, canonical "https://pcssoft.org/tr", sayfa
# "Şirketin ürünü: Recla" diyor. Şirket düzeyi olduğu için #kurum sameAs'ına yazılır, marka düğümüne DEĞİL (D6 ayrımı). Görünür satır
# pcs_bag(): "Recla, PCS Yazılım'ın ürünü". Ders: bwbpBZiR vtt:6129 "this is the lowest part in this value ladder." (değer merdiveni:
# ürün kapısı ↔ şirket kapısı) · 01KYKP0G2DG2M3GR8YGQ5XM41D vtt:181 "send traffic" (trafik devri).
PCS_SITE="https://pcssoft.org/"
SOSYAL_KURUM=[SOSYAL[1], PCS_SITE]
def pcs_bag(S):
    """Görünür zincir bağı (alt bilgi): Recla ürün, PCS Yazılım şirket; bağlantı şirketin sitesine."""
    a = '<a href="%s" rel="noopener">PCS Yazılım</a>' % PCS_SITE
    return S("Recla, %s'ın ürünü" % a, "Recla is a product of %s" % a)

# ——— KAŞE KÜNYESİ (F7b) · tek kaynak `Bilinc/recla/OLGULAR.md` (şefin dosyası; kullanıcı 23 Eyl 00:2x kaşeden verdi) ———
# Şirket olgusu yalnız oradan basılır (12-MAGICIAN §3, 15:56). Önce adres burada elle yazılıydı ve kaşeyle birebir
# değildi ("No: 281/24 İç Kapı No: 53", "Zaim Teknopark" yok). Dosya okunamaz ya da satır biçimi bozulursa KunyeDurdu:
# sayfa BASILMAZ (uydurma künye yerine sessizlik). Ders: kETG9fgX (NAP her yerde birebir) · nbjnnQSi (Organization her
# sayfada) · biCkn4qo (EEAT: tüzel ad, kuruluş, kurucu).
OLGULAR = _OLCUM_KOK/"Bilinc"/"recla"/"OLGULAR.md"
class KunyeDurdu(SystemExit):
    """Künye OLGULAR.md'den okunamadı ya da sayfada kaşeyle birebir değil. Sayfa BASILMAZ."""
def _olgu(metin, ad):
    for l in metin.splitlines():
        h = [x.strip() for x in l.strip().strip("|").split("|")]
        if len(h) >= 3 and h[0] == ad and h[1]:
            return re.sub(r"\*\*", "", h[1])
    raise KunyeDurdu("OLGULAR.md'de '%s' satırı yok ya da boş. BASILMADI" % ad)
def kase():
    try:
        t = OLGULAR.read_text(encoding="utf-8")
    except OSError as e:
        raise KunyeDurdu("OLGULAR.md okunamadı (%s). BASILMADI" % e)
    s = [x.strip() for x in _olgu(t, "Kaşe (birebir)").split(" / ")]
    if len(s) != 7:
        raise KunyeDurdu("kaşe satırı 7 satır olmalı, %d: %r. BASILMADI" % (len(s), s))
    vd = re.fullmatch(r"(.+ V\.D\.): ([\d ]{10,13})", s[5])
    ms = re.fullmatch(r"Mersis No: (\d{16})", s[6])
    son = re.fullmatch(r"(.+) (\S+)/(\S+)", s[4])                     # "281/24 No:53 Küçükçekmece/İSTANBUL"
    acik = re.search(r"açık hâli: ([^)]+)\)", _olgu(t, "Tüzel ad"))
    if not (vd and ms and son and acik):
        raise KunyeDurdu("kaşe satırı beklenen biçimde değil: %r. BASILMADI" % s)
    vkn = vd.group(2).replace(" ", "")
    if ms.group(1) != "0" + vkn + "00001":                             # MERSİS = 0 + VKN + 00001 (OLGULAR'da da ölçülmüş)
        raise KunyeDurdu("MERSİS ↔ VKN tutmuyor: %s ↔ %s. BASILMADI" % (ms.group(1), vkn))
    k_ = {"unvan": s[0] + " " + s[1], "yer": s[2], "adres": s[3] + " " + s[4], "vd": vd.group(1), "vkn": vkn,
          "mersis": ms.group(1), "sokak": s[3] + " " + son.group(1), "ilce": son.group(2),
          "il": son.group(3)[0] + son.group(3)[1:].lower(),            # "İSTANBUL" → "İstanbul" (Python lower() İ'yi bozar)
          "yasal": acik.group(1).strip(), "kurulus": re.search(r"\d{4}", _olgu(t, "Şirket kuruluş yılı")).group(0),
          "kurucu": _olgu(t, "Kurucu"), "egitim": _olgu(t, "Kurucu eğitimi"),
          "yatirimci_kurum": _olgu(t, "Yatırımcı sayfasının kurumu").split("(")[0].strip()}
    k_["tam"] = k_["yer"] + " · " + k_["adres"]
    if _olgu(t, "Adres") != k_["tam"]:                                  # Adres satırı kaşeyle aynı olmalı
        raise KunyeDurdu("OLGULAR 'Adres' satırı kaşeyle birebir değil: %r ↔ %r. BASILMADI" % (_olgu(t, "Adres"), k_["tam"]))
    return k_
KASE = kase()
KURUM={"ad":"Recla","yasal":KASE["yasal"],"site":"https://recla.app/",
  "logo":"https://recla.app/icon.svg","gorsel":"https://recla.app/public/og-cover.png",
  "mail":"hello@recla.app","tel":"+90 535 207 26 06",
  # posta kodu kaşede yok; canlı JSON-LD'deki değer korunur (F7b fişi; hazir/jsonld-kurum-ek.json `_kaynak_alan`)
  "sokak":KASE["sokak"],"ilce":KASE["ilce"],"il":KASE["il"],"posta":"34303","ulke":"TR"}
def kunye():
    """Görünür künye satırı (alt bilgi): kaşe unvanı · kaşe adresi · MERSİS. Her sayfada aynı dizge (kETG9fgX)."""
    return "%s · %s · MERSİS %s" % (KASE["unvan"], KASE["tam"], KASE["mersis"])
ESKI_KUNYE = ("İç Kapı", "No: 281/24")                           # kaşeden önceki adres biçimi: basılı sayfada 0
# Yanlış kurum (F7b P0) kapının DİLİNDE aranır: Türkçe harf katlanır (İ·I·ı → i; CLAUDE.md §2), HTML varlıkları iki kez
# çözülür (&amp;nbsp;), aranan iki sözcüğün ARASINDA yalnız boşluk, tire ya da etiket olabilir. 8. tur: katlamasız kalıp
# "TEKNOPARK İSTANBUL"u kaçırıyordu. 9. tur c2: harf/rakam dışını boşluğa indiren katla() etiketi sözcüğe çeviriyor
# ("<b>Teknopark</b> <i>İstanbul</i>" kaçıyordu) ve noktalamayı siliyordu ("bir teknopark. İstanbul'da" yanlış alarm).
# Ham metin taranır (öznitelik, yorum, JSON dahil). 10. tur c1: ayırıcıyı beyaz listeye almak (boşluk/tire/etiket) eski
# kapıdan ZAYIFTI: sitenin kendi künye ayırıcısı " · ", en/em dash, "/", ":", parantez, soft hyphen geçiyordu. Şimdi iki
# sözcük arasında harf/rakam DIŞINDAKİ her şey ve etiket ayırıcı sayılır. Tek istisna ÖZEL AD kuralı: kurum adı büyük
# harfle yazılır ("Teknopark"); kaynakta küçük harfli "teknopark" (cins isim) ile "İstanbul" arasında DÜZYAZI noktalaması
# (. , ; ! ? ve ardından boşluk) varsa yanlış kurum sayılmaz ("bir teknopark. İstanbul'da", "Halkalı teknopark, İstanbul").
# 11. tur c1: boşluk şartı yokken alan adı biçimi "teknopark.istanbul" (href, e-posta, canonical, og:url) geçiyordu;
# düzyazıda noktalamadan sonra boşluk gelir, tanımlayıcıda gelmez.
# Önündeki sözcük (etiketler boşluk sayılarak) "zaim" ise kurum doğrudur. "teknoparkistanbul" (alan adı) her zaman durur.
_KATLA_TR = str.maketrans("ÇĞIİÖŞÜÂÎÛçğıöşüâîû", "cgiiosuaiucgiosuaiu")
_KURUM_KALIP = re.compile(r"teknopark((?:[^a-z0-9<]|<[^>]*>)*)istanbul|teknoparkistanbul")
def yanlis_kurum(doc):
    import html as _html
    ham = _html.unescape(_html.unescape(doc))
    kat = ham.translate(_KATLA_TR).lower()           # uzunluk korunur: 11. tur bütün Unicode'u taradı, değiştiren karakter 0
    for m_ in _KURUM_KALIP.finditer(kat):
        if m_.group(0) == "teknoparkistanbul":
            return m_.group(0)
        onceki = re.findall(r"[a-z0-9]+", re.sub(r"<[^>]*>", " ", kat[max(0, m_.start() - 60):m_.start()]))
        if onceki and onceki[-1] == "zaim":
            continue
        ara = re.sub(r"<[^>]*>", "", m_.group(1))   # 12. tur: etiket BOŞ dizgeye iner; boşluğa inerse "teknopark.<b>istanbul</b>" düzyazı görünüyordu
        if ham[m_.start()] == "t" and re.search(r"[.,;!?]\s", ara):
            continue                                   # cins isim + düzyazı noktalaması
        return m_.group(0)
    return None
def kunye_kapisi(doc, ad="sayfa", altbilgi=True, org_sart=True):
    """KAPI: görünür künye kaşeyle birebir (altbilgi=True ise), eski biçim 0, Organization JSON-LD'de legalName + taxID +
    kaşe adresi. Geçmezse sayfa BASILMAZ. Yatırımcı kurumu kuralı da burada: 'Teknopark İstanbul' Zaim'siz 0."""
    kotu = []
    if altbilgi and kunye() not in doc: kotu.append("görünür künye yok")
    kotu += ["eski künye biçimi: %r" % e for e in ESKI_KUNYE if e in doc]
    if yanlis_kurum(doc): kotu.append("yanlış kurum (Teknopark İstanbul)")
    org = []
    for g in re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S):
        try:
            d = json.loads(g)
        except ValueError as e:                      # 8. tur: bozuk JSON-LD çıplak JSONDecodeError veriyordu
            kotu.append("geçersiz JSON-LD (%s)" % e); continue
        # 9. tur c3: geçerli ama üst düzeyi dizi olan blok (JSON-LD'de olağan) çıplak AttributeError veriyordu
        for x in (d if isinstance(d, list) else [d]):
            if not isinstance(x, dict):
                kotu.append("beklenmeyen JSON-LD biçimi (%s)" % type(x).__name__); continue
            gr = x.get("@graph", [x])                  # 10. tur c2: {"@graph": 123} çıplak TypeError veriyordu
            gr = [gr] if isinstance(gr, dict) else gr
            if not isinstance(gr, list):
                kotu.append("beklenmeyen @graph biçimi (%s)" % type(gr).__name__); continue
            for n in gr:
                if not isinstance(n, dict):
                    kotu.append("beklenmeyen @graph öğesi (%s)" % type(n).__name__); continue
                if n.get("@type") == "Organization": org.append(n)
    if org_sart and not org: kotu.append("Organization JSON-LD yok")
    for n in org:
        a = n.get("address") or {}
        # 11. tur c3: address dizi/dizge/sayı olunca çıplak AttributeError veriyordu. Dizi olağan JSON-LD'dir: ilk nesne ölçülür.
        if isinstance(a, list):
            a = next((x for x in a if isinstance(x, dict)), None)
        if not isinstance(a, dict):
            kotu.append("beklenmeyen address biçimi (%s)" % type(a).__name__); continue
        if (n.get("legalName"), n.get("taxID"), a.get("name"), a.get("streetAddress")) != (KASE["yasal"], KASE["vkn"], KASE["yer"], KASE["sokak"]):
            kotu.append("Organization künyesi kaşeyle tutmuyor: %r" % ((n.get("legalName"), n.get("taxID"), a.get("name"), a.get("streetAddress")),))
    if kotu:
        raise KunyeDurdu("%s: %s. BASILMADI" % (ad, " · ".join(kotu)))
    return len(org)
def _jsonyaz(veri):
    # <script> içinde güvenli: < > & kaçırılır, böylece etiket erken kapanamaz.
    g=json.dumps(veri,ensure_ascii=False,separators=(",",":"))
    g=g.replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
    return '<script type="application/ld+json">'+g+'</script>'
# D6 (GEO düzeltme listesi, hazir/jsonld-kurum-ek.json): knowsAbout sitenin kendi hizmet adlarından ve /robots'un KURULU
# satırından; GEO satırı /robots'ta "kurulu" olana dek girmez. Kimlik alanları KASE'den (OLGULAR.md).
# 25 Eyl (GEO Teknik robotu · D6): her değer sitede GÖRÜNEN bir cümleye dayanır (XJUqWH34:15 "I don't recommend any of you
# pretend that something is implemented when it isn't."). "Pazarlama teşhisi ve dijital pazarlama kurulumu" çıktı: bu ifade
# sitenin görünür metninde yok, yalnız JSON-LD'nin kendisindeydi (ölçüldü: /, /robots gövdesinde "pazarlama" 0).
#   Müşteri kaçağı teşhisi ................. / "Müşteri kaçağı teşhisini al"
#   Tek proje kurulumu ..................... / "Parayı getiren tek proje kurulur" (landing v6 2.9 Başlangıç; 27 Eyl)
#   Müşteri bulma .......................... / "Abonelikte teşhis, kurulum ve müşteri bulma ay ay sürer." (v6 2.9)
#   Lead makinesi .......................... /robots "Lead makinesi · kurulu · Nişini ve şehrini söylersin, işletmeler ve karar
#                                            vericiler listelenir, adresler doğrulamadan geçer." (27 Eki V6: "doğrulanmış" düştü,
#                                            doğrulamayı geçen adres 0; tools/kur/vaat_gercek.py)
#   Yapay zekâ görünürlüğü teşhisi ......... /robots "Yapay zekâ görünürlüğü teşhisi · kurulu · İşletmenin yapay zekâ
#                                            aramalarında anılıp anılmadığını ölçer" (skill: kurulum/skills/geo; satır kurulu
#                                            olduğu için girdi). "Yapay zekâya kaynak olmak" satırı inşa ediliyor: GİRMEZ.
# KA22 · DKS §AK1 (12 Eki): değer değer, magician sayfada GÖRÜNEN onaylı terim: / "Müşteri Kaçağı Teşhisi" · / "Otuz Günlük İlk Proje" ·
# /robots/kadro "Müşteri bulma probotu kurulu" · /robots/sistemler "Lead makinesi kurulu …" · "Yapay zekâ görünürlüğü teşhisi kurulu …"
# (test/kurum-jsonld.test.mjs KAYNAK; araç tools/kur/ka22_kurum.py). Görünür karşılığı olmayan değer girmez.
KNOWS_ABOUT = ["Müşteri kaçağı teşhisi", "Otuz günlük ilk proje", "Müşteri bulma",
               "Lead makinesi: karar verici listesi", "Yapay zekâ görünürlüğü teşhisi"]
# Aşama 1 (3 Eki): ana sayfa "müşteri" demiyor (hafıza musteri-kelimesi-yok; COPY-SM 02-TASLAKLAR.md:10-11 "alıcı"); ana sayfanın
# kurum düğümü kendi görünür adlarını taşır. Kaynak cümleler (ana sayfa): "Alıcı kaçağı teşhisi." ·
# "Abonelikte teşhis, kurulum ve alıcı bulma ay ay sürer." Öteki sayfalar KNOWS_ABOUT'u basmayı sürdürür (adları orada görünür).
KNOWS_ABOUT_ANA = list(KNOWS_ABOUT)   # §AK1: ana sayfa da aynı görünür terimler
# D6 · PCS Yazılım ↔ Recla (kullanıcı 25 Eyl: şirket PCS Yazılım Organizasyon Limited Şirketi; Recla onun ürünü ve markası).
# Kurum düğümü (#kurum) ŞİRKETİ anlatır: tüzel ad, posta adresi, VKN, kuruluş, kurucu, şirket hesabı. Recla bir Brand düğümüdür
# (#marka): ad, web adresi, logo, marka hesabı. Brand kurum düğümünün İÇİNDE durur, böylece #kurum'u basan her üretici (bas.py ·
# kur_r · kur_log · kur_vaka · kur_hareket · kur_cerceve) markayı da taşır; hizmet düğümü markaya @id ile bağlanır.
# Kaynak cümleler (görünür metin): /hakkimizda "Recla, … bir SaaS ürünüdür" · "Recla bir satış probotu. PCS Yazılım geliştirir." ·
# "Recla.app, PCS Yazılım Organizasyon Ltd. Şti. tüzel kişiliği altında çalışır." (29 Eyl K59c: "Recla = ürün" listesi ve isim hikâyesi kalktı)
# · /iletisim "Şirket bilgileri PCS Yazılım Organizasyon Limited Şirketi … Web: recla.app"; meta açıklaması "Recla'yı PCS
# Yazılım kurdu."
# Logo ve kapak görseli Recla'nındır (sitedeki üçgen işaret); şirkete ait gösterilmez, marka düğümüne yazılır.
# Şirketin logo alanında yalnız şirketin KENDİ logosu durur (KURUM_LOGO, C6 1 Eki).
# Ders: 01M2JG0GSFXP8C8MCFX5BVW9QR kareler-ocr.jsonl:9564 "structured data (JSON-LD) present for the site's core entities
# (Organization, Product/Service, FAQ where applicable)" · nbjnnQSi 02-ALTYAZI-ASR-SES.txt:11 "Then on every page, we have
# an organization schema with name, URL, and logo."
KURUM_AD = "PCS Yazılım"
# C6 (1 Eki 2026, GEO/SEO robotu): şirket düğümü ŞİRKETİN kendi logosunu taşır (Recla işareti değil; o #marka'da kalır).
# Dosya: PCS Yazılım'ın Instagram (@pcssoft) profil fotoğrafı, 150×150 JPEG (Bilinc/pcs/instagram-profil-20261001/, KAYNAK.txt;
# kullanıcı 1 Eki 19:4x "instagramdan alabilir misin logoyu"). https://pcssoft.org/logo.png 72×72 ve 307 → www; pcssoft'un
# android-chrome-512x512.png'si 72 px'ten büyütülmüş (özgün değil). recla.app'te durur: yönlendirmesiz 200, www'siz
# (Verifier K2 logo kapısı · scUvUjUp ASR :55 "Don't mention www."). 112 px alt sınırı Google kılavuzudur, ders boyut söylemez.
# Ders: nbjnnQSi 02-ALTYAZI-ASR-SES.txt:11 "Then on every page, we have an organization schema with name, URL, and logo."
KURUM_LOGO = "https://recla.app/public/pcs-yazilim-logo-150.jpg"
MARKA_ID = "https://recla.app/#marka"
def ld_marka():
    return {"@type":"Brand","@id":MARKA_ID,"name":KURUM["ad"],"url":KURUM["site"],"logo":KURUM["logo"],
      "image":KURUM["gorsel"],"sameAs":SOSYAL_MARKA}
def ld_kurum(knows=None):
    uni, bolum = [x.strip() for x in KASE["egitim"].split(",", 1)]
    uni = re.sub(r"^İstanbul ", "", uni)                               # kurumun adı "Özyeğin Üniversitesi"; şehir adın parçası değil
    return {"@type":"Organization","@id":"https://recla.app/#kurum","name":KURUM_AD,"legalName":KURUM["yasal"],
      "url":KURUM["site"],"logo":KURUM_LOGO,"email":KURUM["mail"],"telephone":KURUM["tel"],
      "sameAs":SOSYAL_KURUM,
      "address":{"@type":"PostalAddress","name":KASE["yer"],"streetAddress":KURUM["sokak"],"addressLocality":KURUM["ilce"],
        "addressRegion":KURUM["il"],"postalCode":KURUM["posta"],"addressCountry":KURUM["ulke"]},
      "taxID":KASE["vkn"],
      # MERSİS (21 Kas, recla-bilinc#640 hafta 1 · MIMARI §5 gün 5-7 «Organization legalName/adres/MERSİS resmî künyeden»):
      # kaşedeki numara, kase() VKN ile sınar; varlık tanınması (NEDEN-1/3) için makine okur tekil kimlik.
      "identifier":{"@type":"PropertyValue","propertyID":"MERSİS","value":KASE["mersis"]},"alternateName":KURUM["ad"],
      "foundingDate":KASE["kurulus"],
      "founder":{"@type":"Person","name":KASE["kurucu"],"alumniOf":{"@type":"CollegeOrUniversity","name":uni,
        "department":{"@type":"Organization","name":bolum}}},
      "brand":ld_marka(),
      "knowsAbout":knows or KNOWS_ABOUT,"areaServed":{"@type":"Country","name":"Türkiye"},
      "contactPoint":[{"@type":"ContactPoint","contactType":"customer support","email":KURUM["mail"],
        "telephone":KURUM["tel"],"availableLanguage":["tr","en"]}]}
def ld_sss(m):
    # Görünür SSS ile BİREBİR aynı kaynaktan üretilir; ayrışamaz (Google şartı: yapısal veri görünür içerikle eşleşmeli).
    if not m.sss: return None
    return {"@type":"FAQPage","@id":"https://recla.app/#sss","mainEntity":[
      {"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":" ".join(a)}} for q,a in m.sss]}
def ld_hizmet():
    # Zincir vaka (29 Eyl 19:11, kullanıcı "ucretsiz yok artik"): teşhis için ücretli/ücretsiz iddiası yok, Offer fiyat alanı taşımaz.
    # Hizmeti PCS Yazılım verir (provider), Recla markasıyla (brand). serviceType görünür metne dayanır (bkz. KNOWS_ABOUT notu).
    # Aşama 1 (3 Eki): yalnız ana sayfada basılır; ad ve tür ana sayfanın görünür adıyla ("Alıcı kaçağı teşhisi").
    return {"@type":"Service","@id":"https://recla.app/#hizmet","name":"Alıcı kaçağı teşhisi ve tek proje kurulumu",
      "serviceType":"Alıcı kaçağı teşhisi","provider":{"@id":"https://recla.app/#kurum"},"brand":{"@id":MARKA_ID},
      "areaServed":{"@type":"Country","name":"Türkiye"},"availableLanguage":["tr","en"],
      "description":"Teşhisle işletmenin alıcı kaçağı bulunur, parayı getiren tek proje seçilip otuz günde kurulur ve sayıyla raporlanır.",
      "offers":[
        {"@type":"Offer","name":"Teşhis","description":"Teşhis, yükümlülük yok."},
        {"@type":"Offer","name":"Başlangıç","description":"Fiyat kapsam yazıldıktan sonra görüşmede verilir; hedef tutarsa sonuç primi. Reklam bütçesi hariç."},
        {"@type":"Offer","name":"Profesyonel","description":"Aylık sabit abonelik, ay-be-ay; üstüne Recla'nın getirdiği satışlardan %1,5 ile %6 arası komisyon. Reklam bütçesi hariç."}]}
def ld_site():
    # Site adı Recla (marka), yayıncısı şirket (#kurum). kur_cerceve de statik sayfalara bu düğümü ekler: sayfa düğümleri
    # "isPartOf": #site diyordu ama o sayfalarda WebSite düğümü yoktu (25 Eyl, test/kurum-jsonld.test.mjs yakaladı).
    return {"@type":"WebSite","@id":"https://recla.app/#site","url":KURUM["site"],"name":KURUM["ad"],
      "publisher":{"@id":"https://recla.app/#kurum"},"inLanguage":["tr","en"]}
def ld(m=None,sayfa=None,ekstra=None,knows=None):
    """Tek @graph bloğu: Organization + WebSite + (varsa) FAQPage + Service + sayfa düğümü."""
    g=[ld_kurum(knows),ld_site()]
    if m is not None:
        f=ld_sss(m)
        if f: g.append(f)
    if ekstra: g.extend(ekstra)
    if sayfa: g.append(sayfa)
    return _jsonyaz({"@context":"https://schema.org","@graph":g})
TOGGLE="""
(function(){
  var TR=__TR__, EN=__EN__;
  function uygula(l){ var d=l==="en"?EN:TR;
    document.querySelectorAll("[data-i18n]").forEach(function(e){ var kk=e.getAttribute("data-i18n"); if(d[kk]!=null) e.innerHTML=d[kk]; });
    document.querySelectorAll("[data-i18n-ph]").forEach(function(e){ var kk=e.getAttribute("data-i18n-ph"); if(d[kk]!=null) e.setAttribute("placeholder",d[kk]); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function(e){ var kk=e.getAttribute("data-i18n-aria"); if(d[kk]!=null) e.setAttribute("aria-label",d[kk]); });
    document.querySelectorAll("[data-tr]").forEach(function(e){ e.textContent=e.getAttribute(l==="en"?"data-en":"data-tr"); });
    document.documentElement.lang=l;
    document.querySelectorAll("[data-dil]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dil")===l?"true":"false"); });
    try{ localStorage.setItem("rc-dil",l); }catch(e){}
    if(window.RC_CANLI_YENILE) window.RC_CANLI_YENILE();
  }
  var l="tr"; try{ l=localStorage.getItem("rc-dil")||"tr"; }catch(e){}
  document.documentElement.lang="tr"; if(l==="en") uygula("en");
  document.querySelectorAll("[data-dil]").forEach(function(b){ b.addEventListener("click",function(){ uygula(b.getAttribute("data-dil")); }); });
})();
"""
# Yalnız konumlandırma bloğunu kullanan sayfaya basılır (yatırımcıda class="konum" yok → ölü CSS olmasın).
KONUM_CSS=""".konum{margin-top:26px;padding:16px 18px;background:var(--vurgu-acik);border-radius:22px;display:grid;gap:8px}
.konum .satir{font-family:var(--serif);font-size:clamp(16px,4.1vw,18.5px);line-height:1.4;font-weight:600;text-wrap:balance}
.konum .satir span.ayrac{color:var(--vurgu-metin);padding:0 2px}
.konum .not{font-size:14.5px;line-height:1.55;color:var(--soluk)}
@media (max-width:380px){.konum{padding:14px 15px}}"""

class CssGecersiz(SystemExit):
    """<style> içine CSS olmayan satır sızdı. Sayfa BASILMAZ."""

def css_kapisi(doc, ad="sayfa"):
    """KAPI: <style> içinde '#' + boşluk ile başlayan satır 0 olmalı.
    22 Eyl kusuru: EK_CSS dizgesine Python yorumu (`# ...`) yazıldı; CSS'te bu geçersiz
    seçicidir ve ayrıştırıcı ARDINDAKİ kural bloğunu da düşürür. Dil anahtarının
    `position:fixed` kuralı gitti, anahtar sağ üst yerine akışta göründü. Ekran
    görüntüsünde görünüyordu ama ölçüm yoktu; bu yüzden kapı eklendi.
    """
    import re as _re
    kotu = []
    for m in _re.finditer(r"<style[^>]*>(.*?)</style>", doc, _re.S):
        for i, l in enumerate(m.group(1).split("\n"), 1):
            if _re.match(r"\s*#\s", l):
                kotu.append(l.strip()[:80])
    if kotu:
        raise CssGecersiz("%s: <style> içinde CSS olmayan %d satır var; sayfa BASILMADI.\n  %s"
                          % (ad, len(kotu), "\n  ".join(kotu[:3])))
    return len(kotu)

def kafa(title,desc,ek_css="",kutu=False,menu=True):   # menu=False: ortak menü/alt bilgi CSS'i basılmaz (müşteri portalı · /yatirimci)
    # kutu=False iken "İşletmeni yaz" CSS'i BASILMAZ. 22 Eyl ölçümü: kutusuz sayfaya kutunun CSS'i basılıyordu
    # (KARAR-gorsel-katman §1/4 "büyü ölü bölgede"); ölü CSS = ölü bölge işareti.
    return ('<title>'+title+'</title>\n<meta name="description" content="'+desc+'">\n'
      '<style>\n'+CSS+EK_CSS+((MENU_CSS+ALT_CSS) if menu else "")+(KUTU_CSS if kutu else "")+ek_css+'</style>\n')
def kuyruk(m,ek_js="",canli=True,kutu=False,alt=True,kendi=None,menu_js=True):
    # hareket.js en sonda: DOM hazır, ve JS düşerse sayfa yine tam görünür (fail-safe CSS'te değil, gizleme `html.js` altında)
    return ((ortak_alt(kendi=kendi) if alt else '')+(('<script>\n'+MENU_JS+'\n</script>\n') if menu_js else '')+'<script>\n'+KIM+'\n</script>\n'+(('<script>\n'+CANLI.replace('@@KART@@', str(OLCUM['kart']))+'\n</script>\n') if canli else '')+'<script>\n'+TOGGLE.replace("__TR__",json.dumps(m.tr,ensure_ascii=False)).replace("__EN__",json.dumps(m.en,ensure_ascii=False))+'\n</script>\n'+('<script>\n'+ek_js+'\n</script>\n' if ek_js else '')+(('<script>\n'+KUTU_JS+'\n</script>\n') if kutu else '')+'<script>\n'+HAREKET+'\n</script>\n')
def yaz(html,ad):
    out=pathlib.Path(_os.environ.get("RECLA_ARTIFACT", _OLCUM_KOK/"Bilinc"/"recla"))/ad
    eski=out.parent/"_eski"; eski.mkdir(parents=True, exist_ok=True)
    if out.exists():
        i=1
        while (eski/(out.stem+"-onceki%d.html"%i)).exists(): i+=1
        out.rename(eski/(out.stem+"-onceki%d.html"%i))
    out.write_text(html,encoding="utf-8")
    wrap='<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>'+html.split("</style>",1)[0]+"</style></head><body>"+html.split("</style>",1)[1]+"</body></html>"
    srv=_os.environ.get("RECLA_SERVE")          # isteğe bağlı: yerel önizleme kopyası
    if srv:
        srv=pathlib.Path(srv); srv.mkdir(parents=True, exist_ok=True)
        (srv/ad.replace("sunum-","")).write_text(wrap,encoding="utf-8")
    return str(out), len(html)


# ——— Yeni sayfa tipleri (F7) için ortak parçalar ————————————————————————————————————————
# Her sayfa aynı <head> metasını buradan alır (bas.py da). Kimlik kuralı: tek marka, tek kaynak.
def meta(url, robots, title, desc, ogt):
    return ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
      '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
      '<link rel="canonical" href="'+url+'"><meta name="robots" content="'+robots+'">'
      '<meta property="og:type" content="website"><meta property="og:url" content="'+url+'">'
      '<meta property="og:title" content="'+ogt+'"><meta property="og:description" content="'+desc+'">'
      '<meta property="og:image" content="'+KURUM["gorsel"]+'">'
      '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
      '<meta property="og:locale" content="tr_TR"><meta property="og:locale:alternate" content="en_US">'
      '<meta name="twitter:card" content="summary_large_image">'
      '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
      '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
      '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
      '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')

# BAŞLIK / AÇIKLAMA UZUNLUK KAPISI (25 Eyl, GEO Teknik robotu · D4): indekslenebilir sayfada başlık 50-60, açıklama 150-160
# karakter; aralık dışıysa sayfa BASILMAZ. Ders: TBhS34km kareler-ocr.jsonl:212 "Keep title/description within typical length
# (title ~50-60 chars, description - 150-160)." Ölçü kaçışı çözülmüş metindir (html.unescape): "&amp;" 5 değil 1 karakter.
# Kullanan: kur_r (/robots) · kur_log (beş günlük). Sayfanın tamamı için depo sınaması: test/baslik-uzunlugu.test.mjs.
BASLIK_ARALIK, ACIKLAMA_ARALIK = (50, 60), (150, 160)
class MetaDurdu(SystemExit):
    """Başlık ya da açıklama aralık dışında. Sayfa BASILMAZ."""
def uzunluk_kapisi(title, desc, ad="sayfa"):
    import html as _h
    t, d = len(_h.unescape(title)), len(_h.unescape(desc))
    kotu = []
    if not BASLIK_ARALIK[0] <= t <= BASLIK_ARALIK[1]:
        kotu.append("başlık %d karakter (%d-%d)" % ((t,) + BASLIK_ARALIK))
    if not ACIKLAMA_ARALIK[0] <= d <= ACIKLAMA_ARALIK[1]:
        kotu.append("açıklama %d karakter (%d-%d)" % ((d,) + ACIKLAMA_ARALIK))
    if kotu:
        raise MetaDurdu("%s: %s. BASILMADI" % (ad, " · ".join(kotu)))
    return t, d

# ÖLÜ ÇİP KAPISI (her sayfa için; önce yalnız kur_r.py'de vardı): sayfada anılan her ders kimliği
# baloncuk sözlüğünde (kimlikler3.js RC_KIMLIK) olmalı. JS'teki bul() ile aynı kural: tam kimlik,
# boşluktan önceki ilk parça ya da "CS" öneki. Eksik kimlik = ziyaretçi boş çipe tıklar (SJ9l98kf paper trail kırılır).
def kimlik_sozlugu():
    m_ = re.search(r"window\.RC_KIMLIK = (\{.*?\});\n", KIM, re.S)
    return json.loads(m_.group(1))
class CipDurdu(SystemExit):
    """Sözlükte olmayan ders kimliği basılacaktı. Sayfa BASILMAZ."""
def cip_kapisi(doc, ad="sayfa", sozluk=None):
    """sozluk: sayfanın kendi baloncuk sözlüğü (/robots kur_r.KIM taşır); verilmezse kimlikler3.js."""
    T = sozluk if sozluk is not None else kimlik_sozlugu()
    govde = re.sub(r"<script\b.*?</script>", "", doc.split("</style>", 1)[-1], flags=re.S)  # JS şablon dizgesi çip değil
    olu = sorted({i for i in re.findall(r'<code class="k">([^<]+)</code>', govde)
                  if not (i in T or i.split()[0] in T or i.startswith("CS"))})
    if olu:
        raise CipDurdu("%s: sözlükte olmayan %d ders kimliği: %s. `python3 tools/kur/kimlik_ekle.py <kimlik>` "
                       "karttan ekler. BASILMADI" % (ad, len(olu), ", ".join(olu)))
    return len(re.findall(r'<code class="k">', govde))


# ——— KAYNAK İZİ (Source Trail) · kullanıcı kararı 23 Eyl 01:10 (Bilinc/recla/kararlar-23eyl/MEKANIZMA-ADI.md) ———————————
# Sitede "ders" tabiri yok: çipin adı kaynak izi, EN Source Trail. İki parça:
#  · iz_cumlesi(doc): sayfanın KENDİ çiplerinden sayı cümlesi (§3.2 /robots satırı). Kimlik kart klasörüne göre sayılır;
#    "her satır 511'den" yazılamaz (§5: /robots'ta Business Mastery ve Profit Systems kimlikleri de var). Elle sayı yok.
#  · terim_kapisi(doc): ziyaretçinin gördüğü ve makinenin okuduğu metinde (görünen gövde, TR/EN sözlükleri, meta ve
#    etiket öznitelikleri, JSON-LD, kayıt adları) "ders", "profesör", "lesson", "professor" 0 olmalı. Tabir geri sızarsa
#    sayfa BASILMAZ.
#    ADLAR ile ALINTILAR ayrı tutulur:
#      - Kayıt ADLARI (RC_KIMLIK değerleri) TARANIR. kimlikler3.js adı baloncuğun başlığına (<b>) ve çipin aria-label'ına
#        basar: ziyaretçiye giden metindir. #45 robot denetimi (23 Eyl 07:09) "Live Beginner Lesson #15" adının 10 sayfanın
#        sözlüğünde sevk edildiğini buldu; kapı adları taramadığı için geçiriyordu. O kimlikle basılı çip 0 olduğundan
#        ziyaretçi görmedi (öz-denetim 20260923-080031 ölçtü), ama o çip basıldığı anda görecekti. Ad kaynağın kendi başlığından
#        gelse bile kural geçerli (kullanıcı kararı: "ders" → kaynak izi · Source Trail HER yüzeyde, EN "lesson" dahil).
#        Adın kaynağı kimlik_ekle.py: karttan okur, tabir sözcüğünü düşürür, kalırsa durur.
#      - Birebir kaynak CÜMLELERİ (RC_SOZ değerleri) taranmaz: baloncukta tırnak içinde, kaynağın kendi sözcükleri ve
#        noktalamasıyla basılan alıntıdır (00-SISTEM alıntı kuralı; em dash sayımında da aynı muafiyet, kur_cerceve).
#        Muafiyet yalnız DEĞERE: RC_SOZ'e ad, başlık ya da Recla'nın kendi cümlesi yazılmaz.
#    Fiil muafiyeti: "demek" fiilinin çekimi ("derse") biçimce "ders"le aynı. Muafiyet bağlamsız değil, TERIM_FIIL'deki
#    birebir ifadeye verilir; listede olmayan yeni bir "derse" sayfayı durdurur, insan bakıp ekler.
IZ_ALAN = {"business-mastery": ("Business Mastery", "den"), "profit-systems": ("Profit Systems", "ten")}
class IzDurdu(SystemExit):
    """Kaynak izinin sayısı ölçülemedi ya da sayfada eski tabir kaldı. Sayfa BASILMAZ."""
def iz_dagilimi(doc):
    govde = re.sub(r"<script\b.*?</script>", "", doc.split("</style>", 1)[-1], flags=re.S)
    ids = set(re.findall(r'<code class="k">([^<]+)</code>', govde))
    say = {}
    alanlar = sorted(p.name for p in KARTLAR.iterdir() if p.is_dir())
    for i in ids:
        yer = None
        for aday in (i, i.split()[0]):
            for alan in alanlar:
                if (KARTLAR/alan/(aday + ".md")).is_file():
                    yer = "mufredat" if alan in KART_BITMIS else alan
                    break
            if yer: break
        if not yer and re.fullmatch(r"[0-9A-Z]{8,25}", i.split()[0]):
            # Kısaltılmış ULID (çipte "01M080C5", kartta "01M080C5Z3J4NWG1WJXBY29WEM.md"). Öz-denetim 1. tur (site/kayit/
            # 20260923-052422) üç kimliği "kartı henüz yazılmamış" diye saydığımızı yakaladı: üçünün de kartı var. Önek TEK karta
            # gidiyorsa o kart sayılır; birden çok karta gidiyorsa hangisi olduğu bilinmez, sayfa BASILMAZ.
            on = i.split()[0]
            eslesen = [(alan, q.name) for alan in alanlar for q in (KARTLAR/alan).glob(on + "*.md")]
            if len(eslesen) > 1:
                raise IzDurdu("kaynak izi: %s kısaltması %d karta gidiyor (%s). BASILMADI" % (on, len(eslesen), eslesen[:3]))
            if eslesen:
                alan = eslesen[0][0]
                yer = "mufredat" if alan in KART_BITMIS else alan
        yer = yer or "kartsiz"
        if yer not in ("mufredat", "kartsiz") and yer not in IZ_ALAN:
            raise IzDurdu("kaynak izi: %s kimliği '%s' klasöründe; IZ_ALAN'da adı yok (yeni alan, şef kararı). BASILMADI" % (i, yer))
        say[yer] = say.get(yer, 0) + 1
    return len(ids), say
def iz_cumlesi(doc):
    toplam, say = iz_dagilimi(doc)
    if not toplam:
        raise IzDurdu("kaynak izi: sayfada çip yok, sayı cümlesi basılamaz. BASILMADI")
    sira = (["mufredat"] if say.get("mufredat") else []) + sorted((a for a in say if a in IZ_ALAN), key=lambda a: -say[a]) \
           + (["kartsiz"] if say.get("kartsiz") else [])
    tr, en = [], []
    for a in sira:
        n = say[a]; ek = "%d'%s" % (n, sayi_iyelik(n))
        if a == "mufredat":
            tr.append("%s iki alanın %d kayıtlık müfredatından" % (ek, OLCUM["kart"]))
            en.append("%d from the two fields' %d-record curriculum" % (n, OLCUM["kart"]))
        elif a == "kartsiz":
            tr.append("%s kartı henüz yazılmamış kayıtlardan" % ek)
            en.append("%d from records whose card is not written yet" % n)
        else:
            ad, abl = IZ_ALAN[a]
            tr.append("%s %s'%s" % (ek, ad, abl)); en.append("%d from %s" % (n, ad))
    return ("Bu sayfadaki izler %d ayrı talimata gider: %s." % (toplam, ", ".join(tr)),
            "The trails on this page lead to %d distinct rules: %s." % (toplam, ", ".join(en)))
TERIM_TR = re.compile(r"(?<![a-zçğıöşüâîûA-ZÇĞİÖŞÜÂÎÛ])(?:[Dd][Ee][Rr][Ss]|[Pp]rofesör|PROFESÖR)")
TERIM_EN = re.compile(r"(?i)\blessons?\b|\bprofessor")
# Ziyaretçiye basılmayan, kod taşıyan öznitelikler. data-ornek ayrıca taranır (değerleri; JSON anahtarı "ders" sözleşme adıdır).
KOD_OZNITELIK = {"class", "id", "href", "src", "srcset", "rel", "type", "for", "style", "data-ornek", "xmlns", "d", "viewbox"}
# "demek" fiilinin "ders"e benzeyen çekimleri: birebir ifade, bağlamıyla. Yeni ifade ancak insan okuyup fiil olduğunu
# gördükten sonra eklenir ("derse" ismin yönelme hâli de olabilir: "bu derse göre" tabirdir, durur).
TERIM_FIIL = (
    'Lead "unsubscribe" derse derhal',      # /satin-al SSS: "abonelikten çık derse" (demek, şart kipi)
)
def sozluk_degerleri(doc, ad):
    """Sayfadaki `window.<ad> = {…}` sözlüklerinin DEĞERLERİ (bir sayfada birden çok olabilir: /robots kendi sözlüğünü
    taşır). Okunamayan sözlük taranmamış sözlüktür: IzDurdu, sayfa BASILMAZ."""
    dec, out = json.JSONDecoder(), []
    for m_ in re.finditer(r"window\.%s\s*=(?!=)\s*" % re.escape(ad), doc):
        try:
            d, _ = dec.raw_decode(doc, m_.end())
        except ValueError as e:
            raise IzDurdu("terim kapısı: %s sözlüğü okunamadı (konum %d: %s). BASILMADI" % (ad, m_.end(), e))
        if not isinstance(d, dict) or not all(isinstance(v, str) for v in d.values()):
            raise IzDurdu("terim kapısı: %s sözlüğü ad → metin biçiminde değil. BASILMADI" % ad)
        out += list(d.values())
    return out
def terim_metni(doc):
    """Kapının taradığı metin: görünen gövde + sözlükler + öznitelikler + JSON-LD + kayıt ADLARI (RC_KIMLIK: baloncuk
    başlığı ve çipin aria-label'ı). Taranmayan iki şey: kaynağın birebir CÜMLELERİ (RC_SOZ değerleri, alıntı) ve kod
    (değişken, sınıf, işlev adı, yorum; ziyaretçiye görünmez). Ad ile alıntının farkı yukarıdaki başlık notunda."""
    import html as _h
    parca = [re.sub(r"<[^>]+>", " ", re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", doc))]
    # Öznitelikler: kod özniteliği (sınıf, kimlik, adres, tür, olay, stil) dışında HEPSİ, çift ve tek tırnakla. #45 denetimi
    # (23 Eyl 06:19) üç kaçak buldu: data-etiket="Ders" (mobilde CSS attr() ile basılıyor, supervise-geo'da 30 adet),
    # tek tırnaklı title='Ders kimliği', CSS content:"Ders". Önce yalnız beş adlı öznitelik, yalnız çift tırnak taranıyordu.
    for etiket in re.findall(r"<[a-zA-Z][^<>]*>", doc):
        for oz in re.finditer(r"""\s([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')""", etiket):
            ad_ = oz.group(1).lower()
            if ad_ in KOD_OZNITELIK or ad_.startswith("on"):
                continue
            parca.append(oz.group(2) if oz.group(2) is not None else oz.group(3))
    # CSS content: "…" ya da '…' (stil bloğu ve style="" özniteliği): ::before/::after ile ziyaretçiye basılır.
    parca += [a or b for a, b in re.findall(r"""content\s*:\s*(?:"([^"]*)"|'([^']*)')""", doc)]
    parca += re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S)
    # Baloncuğun ipucu satırı ("bir daha dokun: …" / "tap again …") davranış betiğinde durur ama ziyaretçiye basılır.
    parca += re.findall(r'"((?:bir daha dokun|tap again)[^"]*)"', doc)
    # Kutunun örnek kartları (data-ornek) teşhis düşünce ziyaretçiye basılır: DEĞERLERİ taranır; JSON anahtarı ("ders" alan
    # adı, /api/isletme sözleşmesi) ziyaretçiye görünmez, taranmaz.
    def _degerler(x):
        if isinstance(x, dict):
            for v in x.values(): yield from _degerler(v)
        elif isinstance(x, list):
            for v in x: yield from _degerler(v)
        elif isinstance(x, str):
            yield x
    for o in re.findall(r'data-ornek="([^"]*)"', doc):
        parca += list(_degerler(json.loads(_h.unescape(o))))
    for s in re.findall(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S):
        for d in s:
            try: parca += list(json.loads(d).values())
            except ValueError: parca.append(d)
    # Kayıt ADLARI (RC_KIMLIK): baloncuk <b> ve çipin aria-label'ı (kimlikler3.js: setAttribute("aria-label", bul(M,id))).
    # RC_SOZ (alıntı) bilerek EKLENMEZ.
    parca += sozluk_degerleri(doc, "RC_KIMLIK")
    # Betikte düz metinle basılan aria-label / title (setAttribute("aria-label","…")): statik öznitelik taramasına görünmez.
    parca += [b for _a, _q, b in re.findall(r"""setAttribute\(\s*(["'])(?:aria-label|title|placeholder)\1\s*,\s*(["'])(.*?)\2\s*\)""", doc)]
    return _h.unescape(" \n".join(parca))
# ——— baloncuk ipucu · kullanıcı kararı 23 Eyl 09:2x: "'bir daha dokun: kaynak izi' onaylandı, bu." ———————————————
# Birinci dokunuşta balonun altındaki satır. Kaynağı TEK: kimlikler3.js (sayfalara gömülür; kur_cerceve /hakkimizda'nın
# gömülü kopyasını her basımda tazeler; prototip üreticisi kendi kopyasını çevirir). Kapı TEK: tools/kur/ipucu.py (yan
# etkisiz; test/ipucu-kapisi.test.mjs de depodaki bütün sayfaları aynı kapıdan geçirir). PR #47 2. tur (denetçi
# 20260923-100850): kök "izin götürdüğü" (§3.2a) · etiketle bölünmüş sözcük · NFD · U+02BC · JS \x · yeni ipucunun harfi
# harfine yazımı artık duruyor; 1. turda kaçıyorlardı. Geçmezse IzDurdu: sayfa BASILMAZ.
IPUCU_TR, IPUCU_EN, ESKI_IPUCU = _ipucu.IPUCU_TR, _ipucu.IPUCU_EN, _ipucu.ESKI_IPUCU
def ipucu_kapisi(doc, ad="sayfa"):
    s = _ipucu.sorunlar(doc, ek_css=_ipucu.bagli_css(doc, _ipucu.KOK), sozluk=_ipucu.bagli_sozluk(doc, _ipucu.KOK), diller=_ipucu.sozluk_dilleri(doc, _ipucu.KOK))      # katı: karşıtlığı ölçülemeyen ipucu da durur · KA22: tembel sözlük sayfanın metni
    if s:
        raise IzDurdu("%s: %s. Yeni: '%s' · '%s'. BASILMADI" % (ad, " · ".join(s), IPUCU_TR, IPUCU_EN))
    return 0
# ——— K51 tek anlam kapısı (ders kararı 27 Eyl) ——————————————————————————————————————————————————————————————————
# Kapı TEK: tools/kur/k51.py (yan etkisiz; ipucu.py deseni). Müşteri sayfasında (index · cevap/* · yatırımcı üstü ve kanıt dışı ·
# hakkimizda · llms.txt) robot sayısı, "hizmet hattı", "ajan", niteleyicisiz "üç probot", "Recla'yı kuran probot" basılmaz; yatırımcı
# kanıt bölümünde "N probot" yalnız kadro + sayım kuralı + koşuyla. Türkçe: ipucu.katla (rcTrKatla karşılığı), \b yok, gövde araması.
# Çağıran: bas.py (index, yatırımcı) · kur_cerceve.py (hakkimizda). Geçmezse K51Durdu: sayfa BASILMAZ, yazılan dosya 0.
import k51 as _k51
class K51Durdu(SystemExit):
    """K51 yasak ifadesi müşteri sayfasında. Sayfa BASILMAZ."""
def k51_kapisi(doc, ad="sayfa", muaf=None):
    """muaf: cevap türünde "ajan" muafiyeti (k51.py; kur_cevap metin türüyle verir). Öteki çağıranlar vermez."""
    s = _k51.sorunlar(doc, ad, muaf)
    if s:
        raise K51Durdu("%s: K51 yasak ifadesi %d yerde: %s. BASILMADI" % (ad, len(s), " | ".join(s[:4])))
    return 0
def terim_kapisi(doc, ad="sayfa"):
    ipucu_kapisi(doc, ad)
    t = terim_metni(doc)
    for ifade in TERIM_FIIL:      # birebir fiil ifadesi (boşluk farkına dayanıklı); ifadenin dışındaki her "ders" yine durur
        t = re.sub(r"\s+".join(map(re.escape, ifade.split())), " [fiil] ", t)
    kotu = [t[max(0, x.start() - 40):x.end() + 30].replace("\n", " ") for rx in (TERIM_TR, TERIM_EN) for x in rx.finditer(t)]
    if kotu:
        raise IzDurdu("%s: eski tabir %d yerde (ders · profesör · lesson · professor): %s. BASILMADI"
                      % (ad, len(kotu), " | ".join(kotu[:4])))
    return 0


# ——— b4 · satış karnesi çubukları (F7) ——————————————————————————————————————————————————
# Veri: kur_karne.veri() (beyaz liste: blok kısa adı · yüzde · ders; işletme/kişi/slug ASLA, kendi kapısı var).
# Dürüstlük: üç karnenin üçü de KURGUSAL sınama notundan (notlarda `_kurgusal` damgası) → rozet "kurgusal", gerçek görüşme 0.
# Ders: RPM72U4M (karne) · O77lZXzD (gösterim) · VD3XtFoP (kurgusal etiketlenir) · XJUqWH34 (proxy, yalan yok) · LG9ItYRy (üç çıkış).
CIKIS = {"ADVANCE": ("ilerlet", "advance"), "CLOSE THE LOOP": ("döngüyü kapat", "close the loop"),
         "DISQUALIFY": ("diskalifiye et", "disqualify")}
_CIKIS_SIRA = ("ADVANCE", "CLOSE THE LOOP", "DISQUALIFY")
def karne_bolumu(m):
    import kur_karne
    S = m.s
    v = kur_karne.veri()
    for x in v:
        if x["cikis"] not in CIKIS: raise kur_karne.KarneDurdu("bilinmeyen çıkış: %r" % x["cikis"])
    v = sorted(v, key=lambda x: (_CIKIS_SIRA.index(x["cikis"]), x["gun"], x["zaman"]))
    harf = "ABCDEFG"[:len(v)]
    kurgusal = sum(1 for x in v if x["kurgusal"])
    bloklar = [b["anahtar"] for b in v[0]["bloklar"]]
    for x in v:
        if [b["anahtar"] for b in x["bloklar"]] != bloklar: raise kur_karne.KarneDurdu("karnelerin blokları aynı değil")
    tr_sayi = lambda y: ("%.1f" % y).rstrip("0").rstrip(".").replace(".", ",")
    en_sayi = lambda y: ("%.1f" % y).rstrip("0").rstrip(".")
    lejant = "".join('<span><b>%s</b> %s</span>' % (h, S("%s · toplam %%%s" % (CIKIS[x["cikis"]][0], tr_sayi(x["toplam_yuzde"])),
                                                         "%s · total %s%%" % (CIKIS[x["cikis"]][1], en_sayi(x["toplam_yuzde"]))))
                     for h, x in zip(harf, v))
    satirlar = ""
    for i, anahtar in enumerate(bloklar):
        b0 = v[0]["bloklar"][i]
        cubuk = "".join('<div class="karne-cubuk"><span aria-hidden="true">%s</span><div class="karne-ray"><i style="--y:%s%%;--s:%d"></i></div><b>%s</b></div>'
                        % (h, en_sayi(x["bloklar"][i]["yuzde"]), i, S("%%%s" % tr_sayi(x["bloklar"][i]["yuzde"]), "%s%%" % en_sayi(x["bloklar"][i]["yuzde"])))
                        for h, x in zip(harf, v))
        satirlar += ('<div class="karne-satir"><div class="karne-ad">%s %s</div><div>%s</div></div>'
                     % (b0["ad_kisa"], k(b0["ders"]), cubuk))
    return ('<section class="bolum karne-bolum"><h2 class="bas">' + S("Satış probotu bir görüşmeyi nasıl puanlıyor?", "How does the sales probot score a call?") + "</h2>"
      '<p class="duz">' + S("Görüşmeyi insan yapar; probot önce hazırlar, bitince %s blokta puanlar. Aşağıdaki %s görüşmenin %s kurgusal sınama notudur; gerçek görüşme karnesi henüz sıfır."
                            % (sayi_yazi(len(bloklar)), sayi_yazi(len(v)), "hepsi" if kurgusal == len(v) else "%s tanesi" % sayi_yazi(kurgusal)),
                            "A person makes the call; the probot prepares it first and, when it ends, scores it in %s blocks. %s calls below are fictional test notes; real call scorecards: still zero."
                            % (sayi_yazi(len(bloklar), True), ("All %s" % sayi_yazi(len(v), True)) if kurgusal == len(v) else ("%s of the %s" % (sayi_yazi(kurgusal, True).capitalize(), sayi_yazi(len(v), True)))))
      + " " + k("RPM72U4M", "LG9ItYRy", "VD3XtFoP") + " " + rozet(m, "kurgusal", "fictional") + "</p>"
      '<div class="karne acil"><div class="karne-lejant">' + lejant + "</div>" + satirlar + "</div>"
      '<p class="aciklama">' + S("Çubuk, bloğun maddelerinden kaçının geçtiğini gösterir. Karne operatörü ölçer, görüşmenin sonucunu değil; işletme adı ve görüşme içeriği basılmaz.",
                                 "Each bar shows how many of the block's items passed. The scorecard measures the operator, not the outcome of the call; business names and call content are not printed.")
      + " " + k("XJUqWH34", "SJ9l98kf") + "</p>"
      + kayit_bag(m, "satis")
      + "</section>")

class KarneSizdi(SystemExit):
    """Sayfada karne kaynağındaki bir işletme ya da kişi adı geçiyor. Sayfa BASILMAZ."""
def karne_sayfa_kapisi(doc, ad="sayfa"):
    """Sayfanın GÖRÜNÜR metninde karne kaynaklarındaki tam işletme/kişi adı 0 olmalı (b4: 'işletme adı hiç alınmaz').
    Tek kelime değil TAM ad aranır: 'klima' gibi kelimeler sayfanın kendi örneğinde meşru geçiyor (ör. yer tutucu)."""
    import kur_karne
    govde = re.sub(r"<script\b.*?</script>", " ", doc.split("</style>", 1)[-1], flags=re.S)
    metin = " " + kur_karne.katla(re.sub(r"<[^>]+>", " ", govde)) + " "
    bulunan = []
    for f in kur_karne.kaynaklar():
        f = pathlib.Path(f)
        if f.suffix == ".json" and f.is_file():
            d = json.loads(f.read_text(encoding="utf-8"))
            for anahtar in kur_karne.GIZLI_ANAHTAR:
                for deger in kur_karne._degerler(d, anahtar):
                    if " " + kur_karne.katla(deger) + " " in metin: bulunan.append(kur_karne.maske(deger))
    if bulunan:
        raise KarneSizdi("%s: karne kaynağındaki %d ad sayfada: %s. BASILMADI" % (ad, len(bulunan), ", ".join(sorted(set(bulunan)))))
    return 0


# ——— Ölü CSS ayıklayıcı (F7 · öz-denetim 3. tur D7: /robots kullanmadığı 37 sınıfı taşıyordu) ——————————
# Kural düzeyinde: bir seçicideki HER sınıf gövdede (ya da JS'in eklediği dinamik listede) geçmiyorsa o seçici düşer;
# kuralın bütün seçicileri düşerse kural düşer. @media/@supports içine girilir; @keyframes olduğu gibi kalır.
# YALNIZ çalışma anında sınıf üretmeyen sayfaya uygulanır (/robots). /'de kutu.js "rc-*" sınıflarını sonradan basar.
DINAMIK_SINIF = {"js", "acik", "soz", "k-balon", "alt", "goruldu", "cizildi", "nabiz", "hata", "calisiyor"}
def _css_bloklari(css):
    i, n, out = 0, len(css), []
    while i < n:
        j = css.find("{", i)
        if j < 0: break
        on = css[i:j].strip(); d, k2 = 1, j + 1
        while k2 < n and d:
            if css[k2] == "{": d += 1
            elif css[k2] == "}": d -= 1
            k2 += 1
        out.append((on, css[j + 1:k2 - 1])); i = k2
    return out
def css_ayikla(css, kullanilan, dinamik=DINAMIK_SINIF):
    tamam = set(kullanilan) | set(dinamik)
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    parca = []
    for on, ic in _css_bloklari(css):
        if on.startswith("@keyframes"):
            parca.append("%s{%s}" % (on, ic))
        elif on.startswith("@media") or on.startswith("@supports"):
            ici = css_ayikla(ic, kullanilan, dinamik)
            if ici.strip(): parca.append("%s{%s}" % (on, ici))
        else:
            kalan = [s.strip() for s in on.split(",") if all(c in tamam for c in re.findall(r"\.([A-Za-z_][A-Za-z0-9_-]*)", s))]
            if kalan: parca.append("%s{%s}" % (",".join(kalan), ic))
    return "\n".join(parca)
def govde_siniflari(doc):
    govde = doc.split("</head>", 1)[-1]
    s = set()
    for c in re.findall(r'class="([^"]*)"', govde): s |= set(c.split())
    return s
def olu_siniflar(doc, dinamik=DINAMIK_SINIF):
    """Ölçü (D7 ile aynı): <style>'da tanımlı ama gövdede geçmeyen STATİK sınıflar (dinamikler hariç)."""
    stil = re.sub(r"/\*.*?\*/", "", "".join(re.findall(r"<style[^>]*>(.*?)</style>", doc, re.S)), flags=re.S)
    tanimli = {c for c in re.findall(r"\.([A-Za-z_][A-Za-z0-9_-]*)", re.sub(r"\{[^{}]*\}", "{}", stil))}
    return sorted(tanimli - govde_siniflari(doc) - set(dinamik))

def betik_siniflari(doc):
    """Sayfanın betiklerinin çalışma anında bastığı sınıflar, YALNIZ sınıf bağlamından: `class="…"` dizgesi
    (kutu.js "rc-satir"), `classList.add/remove/toggle/contains(…)` (hareket "goruldu", form "hata"), `className=`
    (sözlük "k-balon", işaret " js"). F7 öz-denetim 2. tur Y1: önce betikteki HER kelime korunuyordu; Türkçe "basılmaz"
    ASCII kalıpta `bas`, "adı" `ad` oluyor, JS değişkeni `liste`, ders alıntısı "not" sınıf sayılıyordu. Kapı ihlal bulamıyordu."""
    s = set()
    for b in re.findall(r"<script\b[^>]*>(.*?)</script>", doc, re.S):
        for m_ in re.finditer(r'class=\\?"([^"\\]*)', b): s |= set(m_.group(1).split())
        for m_ in re.finditer(r"classList\.(?:add|remove|toggle|contains)\(([^)]*)\)", b):
            s |= set(re.findall(r"[\"']([A-Za-z_][A-Za-z0-9_-]*)[\"']", m_.group(1)))
        for m_ in re.finditer(r"className\s*\+?=\s*[\"']([^\"']*)[\"']", b): s |= set(m_.group(1).split())
    return {x for x in s if re.match(r"^[A-Za-z_][A-Za-z0-9_-]*$", x)}
def sayfa_ayikla(doc, ad="sayfa"):
    """Her <style> bloğundan gövdede ve betikte geçmeyen sınıfın kuralını düşürür; sonra ölü sınıf 0 olmalı (KAPI).
    F7 öz-denetim 1. tur K2: /robots temizlenirken yeni sayfalar 493 ölü sınıf taşıyordu."""
    kullanilan = govde_siniflari(doc) | betik_siniflari(doc)
    once = len(olu_siniflar(doc, DINAMIK_SINIF))
    if _os.environ.get("RECLA_AYIKLAMA") == "0":      # YALNIZ A/B sınaması: ayıklamasız basım, görünüm karşılaştırması için
        return doc, once
    bas, govde = doc.split("</head>", 1)
    bas = re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m_: m_.group(1) + "\n" + css_ayikla(m_.group(2), kullanilan) + "\n" + m_.group(3), bas, flags=re.S)
    yeni = bas + "</head>" + govde
    kalan = olu_siniflar(yeni, DINAMIK_SINIF | betik_siniflari(yeni))
    if kalan:
        raise CssGecersiz("%s: ayıklamadan sonra ölü sınıf kaldı: %s. BASILMADI" % (ad, kalan))
    return yeni, once

# Y2 (öz-denetim 2. tur): şema düğümü rolün BÜTÜN dizinlerinin koşusunu sayar ve /robots#<rol>'e iner; o bölüm
# aynı toplamı dökümüyle göstermeli, yoksa ziyaretçi "28" diyen düğümden "4" diyen bölüme düşer.
KAYIT_AD = {"satis": ("satış probotu", "sales probot", False), "organizasyon": ("Lider probot · denetçi", "Lead probot · auditor", True),
            "kurulum": ("kurulum probotu", "setup probot", False), "site": ("Recla · site", "Recla · site", True),
            "musteri-bulma": ("müşteri bulma probotu", "customer-finding probot", False)}
# Kayıt sayfasının BAŞLIĞI da tek kaynakta (öz-denetim 4. tur Y7/C1): günlük h1'i, /robots ve / bağlantıları buradan.
KAYIT_BASLIK = {
  "organizasyon":  ("Denetçinin kaydı", "The auditor's record"),
  "site":          ("Sitenin yapım kaydı", "The site's build record"),
  "satis":         ("Satış probotunun kaydı", "The sales probot's record"),
  "kurulum":       ("Kurulum probotunun kaydı", "The setup probot's record"),
  "musteri-bulma": ("Müşteri bulma probotunun kaydı", "The customer-finding probot's record"),
}
# Robot kümesi: diskteki KIMLIK.md dizinleri. Aşağıdaki sözlükler bu kümeyle karşılaştırılır (öz-denetim 5. tur K5).
def robot_kumesi():
    return {d.name for d in ROBOTLAR.iterdir() if (d/"KIMLIK.md").exists()}
def kayit_yolu(robot):
    """Robot günlüğünün adresi tek yerde (öz-denetim 5. tur K3). F7b: elle yazılı dört adres de buraya bağlandı (6. tur Y3)."""
    return "/robots/%s/log" % robot
# Her günlüğün BİRİMİ tek yerde (öz-denetim 8. tur c2): denetçinin kaydı hüküm sayar (her koşusu bir hukum.json yazar,
# günlük sayfasının başlığı "… · N kontrol"; görünür metinde "hüküm" yerine "kontrol"), ötekiler koşu. Önce /robots'ta aynı kayıt tek ekranda "46 hüküm" ve "46 koşu" idi.
# Tur 2 main birleşimi (5 Eki): basılı tek-son günlüğü (f2dca9e6) ve main "hüküm" basıyordu; ec52cac6'nın "kontrol"ü sayfaya hiç çıkmamıştı
#   (sayi-esligi kapısı "hüküm|koşu" okur). Üretici basılı metne eşitlendi.
KAYIT_BIRIM = {"organizasyon": ("hüküm", "verdicts")}
def kayit_birimi(robot):
    return KAYIT_BIRIM.get(robot, ("koşu", "runs"))
def toplam_birimi(dizinler):
    """Birden çok günlüğün toplamının birimi (10. tur c3): hepsi aynı birimdeyse o birim, karışıksa "kayıt". Şema düğümü ve
    /robots#<rol> dökümü AYNI fonksiyonu kullanır; önce düğüm "2 kayıt" derken hedefi "2 koşu" diyordu."""
    b = {kayit_birimi(d) for d in dizinler}
    return b.pop() if len(b) == 1 else ("kayıt", "records")
def kayit_sayisi(robot):
    """Günlüğün sayısı: kayıt dizini (kosu_sayisi). Denetçide hukum.json yazmış her dizin bir hüküm (yarım koşu sayılmaz,
    yarim_kosular()); dizin sayısı okunan hüküm sayısından ayrışırsa sayfa BASILMAZ."""
    n = kosu_sayisi(robot)
    if robot == "organizasyon":
        import kur_kosu
        h = len(kur_kosu.oku())
        if h != n:
            raise KatDurdu("denetçi: kayıt dizini %d ≠ hüküm %d; 'hüküm' birimi sayıyı taşımıyor. BASILMADI" % (n, h))
    return n
# /robots aynı sayfada robotun daha yeni sayısını da basar (kadro envanteri): orada "(tamamı)" çelişki okunur (#73 denetçi
# 20260926-013348: "115 hüküm" ↔ "(tamamı): 76 hüküm"). Üretici kesit anını verirse etiket o anı söyler: "(24 Eyl 10:02 kesiti)".
# Verilmezse (/ · /yatirimci · günlükler) biçim değişmez. test/sayi-esligi.test.mjs iki biçimi de okur.
KAYIT_KESIT = None      # (TR, EN) · ör. ("24 Eyl 10:02", "Sep 24, 10:02")
def _kayit_metni(robot):
    tr, en = KAYIT_BASLIK[robot]; n = kayit_sayisi(robot); btr, ben = kayit_birimi(robot)
    if KAYIT_KESIT:
        return "%s (%s kesiti): %d %s" % (tr, KAYIT_KESIT[0], n, btr), "%s (%s snapshot): %d %s" % (en, KAYIT_KESIT[1], n, ben)
    return "%s (tamamı): %d %s" % (tr, n, btr), "%s (all of it): %d %s" % (en, n, ben)
def kayit_bag(m, robot):
    """Günlüğe giden TEK bağlantı biçimi (öz-denetim 6. tur Y1 · 8. tur c2): "‹başlık› (tamamı): N ‹birim›"; başlık KAYIT_BASLIK'tan,
    adres kayit_yolu()'ndan, sayı ve birim kayit_sayisi()/kayit_birimi()'nden. Önce aynı sayfada üç biçim vardı ("Denetçinin
    kaydı (tamamı)" · "Satış robotunun tüm kaydı" · "Sitenin yapım kaydı"). "(tamamı)": bağlantı kaydın tamamına gider; sayfada
    ondan en çok bir parça durur. /robots'un bölüm dökümü de (rol_kosu_satiri) aynı metni basar: bir sitede tek gramer."""
    tr, en = _kayit_metni(robot)
    return '<p class="kayit-bag"><a href="%s">' % kayit_yolu(robot) + m.s(tr, en) + "</a></p>"

class KumeDurdu(SystemExit):
    """Robot adı listesi bir sözlükte diskteki kümeden sapıyor. Sayfa BASILMAZ."""
def kume_kapisi(kaynak, **kumeler):
    """KÜME KAPISI (öz-denetim 5. tur K5 → 6. tur Y2/Y5): robot adları birkaç sözlükte elle duruyor; her biri diskteki
    KIMLIK.md kümesiyle BİREBİR aynı olmalı. Önce kapı yalnız kur_log'daydı: kayma varken bas.py ve kur_r.py sayfa basıyordu,
    `ROL`'den bir robot düşünce /robots kendi kadrosunu sessizce eksiltiyordu. Artık ortak katman İÇE AKTARILIRKEN koşar
    (beş üreticinin beşi de kur_ortak'ı içe aktarır); üreticiye özel sözlük (kur_log: ADLAR · OKU · IZINLI_*) kendi
    dosyasında, sözlüğü KULLANAN ilk satırdan önce buraya kayıt olur. `raise`, assert değil: `python3 -O` kapıyı düşürmez."""
    disk = robot_kumesi()
    sapan = {ad: sorted(set(v) ^ disk) for ad, v in kumeler.items() if set(v) != disk}
    if sapan:
        raise KumeDurdu("%s: probot kümesi diskteki KIMLIK.md kümesiyle %s tutmuyor, fark: %s. BASILMADI"
                        % (kaynak, sorted(disk), sapan))
    return disk
_rol_dizin = [d for _r, ds, _k in ROL for d in ds]
kume_kapisi("kur_ortak", KAYIT_AD=KAYIT_AD, KAYIT_BASLIK=KAYIT_BASLIK, ROL=_rol_dizin)
if len(_rol_dizin) != len(set(_rol_dizin)) or {k_ for _r, _d, k_ in ROL} != set(KADRO):
    raise KumeDurdu("kur_ortak: ROL'de bir probot iki rolde ya da rolün kadro probotu KADRO'yla tutmuyor: %r. BASILMADI" % (ROL,))
def rol_kosu_satiri(m, rol):
    """/robots#<rol> dökümü. Her günlük kayit_bag() ile AYNI metinle anılır (8. tur c2 · 6. tur Y1); rolün toplamının birimi
    toplam_birimi()'nden (karışıksa "kayıt"), şema düğümü de aynı fonksiyonu kullanır (10. tur c3)."""
    dizinler = dict((r, d) for r, d, _ in ROL)[rol]
    if len(dizinler) == 1:
        return kayit_bag(m, dizinler[0])
    parca_tr, parca_en, top = [], [], 0
    for d in dizinler:
        top += kayit_sayisi(d); tr, en = _kayit_metni(d); ust_ = KAYIT_AD[d][2]
        parca_tr.append('<a href="%s">%s</a>%s' % (kayit_yolu(d), tr, " (üst rol)" if ust_ else ""))
        parca_en.append('<a href="%s">%s</a>%s' % (kayit_yolu(d), en, " (role above)" if ust_ else ""))
    btr, ben = toplam_birimi(dizinler)
    return ('<p class="kayit-bag">' + m.s("Bu bölümün %s kaydı, toplam %d %s: " % (sayi_yazi(len(dizinler)), top, btr) + " · ".join(parca_tr),
                                          "This section's %s logs, %d %s in total: " % (sayi_yazi(len(dizinler), True), top, ben) + " · ".join(parca_en)) + "</p>")


# ——— terim kapısının kırmızı/yeşil sınaması · `python3 tools/kur/kur_ortak.py --terim-sina [sayfa.html …]` ———————————————
# Kırmızı: kapı DURMALI. Yeşil: kod içi adlar (sınıf, kimlik, JSON anahtarı, işlev adı, yorum) ziyaretçiye görünmez, GEÇMELİ.
# #45 denetimi (23 Eyl 06:19) data-etiket · tek tırnak · CSS content yollarının denenmediğini gösterdi; üçü de burada.
_SINA_TABAN = ('<html><head><style>.ders{color:red}</style></head><body><!-- ders tablosu -->'
               '<p class="ders" id="ders-1">Kaynak izi</p>'
               '<div data-isletme-kutusu data-ornek="{&quot;ders&quot;: &quot;X6bW5BcZ&quot;, &quot;metin&quot;: &quot;eşik kaynağın&quot;}"></div>'
               '<script>function ders(k){return k}</script><script>var TR={"a":"Kaynak izi"}, EN={"a":"Source Trail"};</script>'
               '<script>var ipucu="bir daha dokun";</script>@@</body></html>')   # yarım ipucu: tam metin örnekte verilir
# Baloncuk betiğinin kısaltılmış kopyası (kimlikler3.js biçimi): ipucu kapısının "yeni ipucu BULUNMALI" yarısı bunu arar.
_SINA_BALON = ('<script>window.RC_SOZ={};(function(){var b=document.createElement("span"); b.className="k-balon"; '
               'b.innerHTML="<u>"+(document.documentElement.lang==="en"?"@EN":"@TR")+"</u>";})();</script>')
TERIM_KIRMIZI = [
    ("gövdede 'Ders vakası'", "<p>Ders vakası</p>"),
    ("örnek kart değerinde 'dersin'", '<div data-ornek="{&quot;metin&quot;: &quot;eşik dersin vakası&quot;}"></div>'),
    ("EN sözlükte 'lesson'", '<script>var TR={"b":"iz"}, EN={"b":"lesson 4"};</script>'),
    ("baloncuk ipucunda 'profesörün'", '<script>var x="bir daha dokun: profesörün kendi talimatı";</script>'),
    ("data-etiket=\"Ders\" (mobilde attr() ile basılır)", '<table><tr><td data-etiket="Ders">X6bW5BcZ</td></tr></table>'),
    ("tek tırnaklı title='Ders kimliği'", "<span title='Ders kimliği'>X6bW5BcZ</span>"),
    ("CSS content:\"Ders\" (stil bloğu)", '<style>td::before{content:"Ders"}</style>'),
    ("style özniteliğinde content:'Ders'", "<i style=\"--a:1\"></i><style>i::after{content:'DERS'}</style>"),
    ("aria-label='Lesson 12'", "<a aria-label='Lesson 12' href='#'>x</a>"),
    ("meta content=\"… dersten …\"", '<meta name="description" content="Her adımı bir dersten.">'),
    ("JSON-LD'de 'Professor'", '<script type="application/ld+json">{"name":"Professor rule"}</script>'),
    # #45 robot denetimi 1. tur (23 Eyl 07:09): kayıt adı baloncuğa ve aria-label'a basılıyor, kapı adları taramıyordu.
    ("RC_KIMLIK kayıt adında 'Lesson' (baloncuk + aria-label)",
     '<script>window.RC_KIMLIK = {"rJ8kjd5C": "Live Beginner Lesson #15: Get Them To Take Action Now · Strategic Marketing"};\n'
     'window.RC_SOZ = {"rJ8kjd5C": "You want your CTA to be clear."};</script>'),
    ("RC_KIMLIK kayıt adında 'Ders' (ikinci sözlük, /robots biçimi)",
     '<script>window.RC_KIMLIK = {"X6bW5BcZ": "Teklif"};</script><script>window.RC_KIMLIK = {"B7qro138": "Ders 4 · AI Automation"};</script>'),
    ("okunamayan RC_KIMLIK sözlüğü (taranamayan = geçmez)", '<script>window.RC_KIMLIK = {bozuk: 1};</script>'),
    ("betikte setAttribute('aria-label','Lesson 3')", "<script>el.setAttribute('aria-label','Lesson 3');</script>"),
    ("fiil listesinde olmayan 'derse' (isim, yönelme hâli)", "<p>Bu derse göre fiyat yükselir.</p>"),
    # Baloncuk ipucu. Eski ipucu geri konursa sayfa DURUR; tabir kapısı "ders/lesson/profesör"
    # içermeyen eski ipucuları ("izin götürdüğü talimat", "the rule the trail leads to") görmüyordu.
    ("eski ipucu TR 'izin götürdüğü talimat' (kimlikler3.js 09:2x öncesi)",
     _SINA_BALON.replace("@EN", "tap again: Source Trail").replace("@TR", "bir daha dokun: izin götürdüğü talimat")),
    ("eski ipucu EN 'tap again for the rule the trail leads to'",
     _SINA_BALON.replace("@EN", "tap again for the rule the trail leads to").replace("@TR", "bir daha dokun: kaynak izi")),
    ("eski ipucu TR 'izin götürdüğü cümle'", '<script>var x="bir daha dokun: izin götürdüğü cümle";</script>'),
    ("eski ipucu EN 'tap again for the line the trail leads to'", '<script>var x="tap again for the line the trail leads to";</script>'),
    ("eski ipucu EN, JS kaçışlı 'professor\\u2019s own instruction'",
     '<script>var x="tap again for the professor\\u2019s own instruction";</script>'),
    ("eski ipucu 'lesson&rsquo;s own words' (HTML varlığı, öznitelikte)", '<span data-ipucu="the lesson&rsquo;s own words">x</span>'),
    ("eski ipucu büyük harf + çift boşluk 'İZİN  GÖTÜRDÜĞÜ TALİMAT' (katlama)", '<p>İZİN  GÖTÜRDÜĞÜ TALİMAT</p>'),
    ("eski ipucu yalnız yorumda (sayfa kaynağı ziyaretçiye açık)", '<script>/* ipucu: izin götürdüğü talimat */</script>'),
    ("baloncuk betiği var, yeni ipucu YOK (ikisi de boş)", _SINA_BALON.replace("@EN", "").replace("@TR", "")),
    ("baloncuk betiği var, EN yeni ipucu yok (TR tek)", _SINA_BALON.replace("@EN", "tap again").replace("@TR", "bir daha dokun: kaynak izi")),
    ("baloncuk betiği var, TR yeni ipucu yok (EN tek)", _SINA_BALON.replace("@EN", "tap again: Source Trail").replace("@TR", "bir daha dokun")),
    # 2. tur (denetçi bulgu 1): 1. turda YEŞİL sayılan örnek. §3.2a "izin götürdüğü"yü tek başına eski metin sayar.
    ("kök 'izin götürdüğü' tek başına: 'izin götürdüğü kaynağı gör' (1. turda yeşildi)", "<p>Koda dokun, izin götürdüğü kaynağı gör.</p>"),
] + [("ipucu.py: " + ad, ek) for ad, ek, *_ in _ipucu.KIRMIZI]     # denetçinin kaçan kırmızıları (K6-K11 · Y2) dahil. Öğe üç
# parçalı da olabilir (ad, belge, beklenen gerekçe; PR #47 3. tur H1-H8): iki parça beklemek modülü açılışta düşürüyordu (ValueError,
# öz-denetim 4. tur: bas · kur · kur_k · kur_cerceve · kur_log · kur_vaka · kur_y · kur_r içe aktarılamıyordu).
TERIM_YESIL = [
    ("taban (sınıf · kimlik · JSON anahtarı · işlev adı · yorum)", ""),
    ("href içinde ders", '<a href="/ders-arsivi">arşiv</a>'),
    ("onclick içinde ders()", '<button onclick="ders(1)">aç</button>'),
    ("data-k kaynak izi", '<code class="k" data-k="X6bW5BcZ">X6bW5BcZ</code>'),
    # Alıntı muafiyeti: RC_SOZ değeri kaynağın birebir cümlesi. Ad değil, taranmaz.
    ("RC_SOZ alıntısında 'lesson' (birebir kaynak cümlesi)",
     '<script>window.RC_KIMLIK = {"X6bW5BcZ": "15 Second Offer Test · Offer Blueprint · AI Automation"};\n'
     'window.RC_SOZ = {"X6bW5BcZ": "Every lesson ends with one test."};</script>'),
    ("TERIM_FIIL: Lead \"unsubscribe\" derse derhal (demek)", '<p>Lead "unsubscribe" derse derhal listeye girer.</p>'),
    ("RC_KIMLIK okunur: var M=window.RC_KIMLIK||{} ataması değil", "<script>var M=window.RC_KIMLIK||{};</script>"),
    ("baloncuk betiği + yeni ipucu (TR 'bir daha dokun: kaynak izi' · EN 'tap again: Source Trail')",
     _SINA_BALON.replace("@EN", "tap again: Source Trail").replace("@TR", "bir daha dokun: kaynak izi")),
] + [("ipucu.py: " + ad, ek) for ad, ek, *_ in _ipucu.YESIL]
def terim_sina(sayfalar=()):
    kalan = 0
    for ad, ek in TERIM_KIRMIZI:
        try:
            terim_kapisi(_SINA_TABAN.replace("@@", ek), "kırmızı"); print("KAÇTI  (kırmızı) %s" % ad); kalan += 1
        except IzDurdu:
            print("DURDU  (kırmızı) %s" % ad)
    for ad, ek in TERIM_YESIL:
        try:
            terim_kapisi(_SINA_TABAN.replace("@@", ek), "yeşil"); print("GEÇTİ  (yeşil)   %s" % ad)
        except IzDurdu as e:
            print("DURDU  (yeşil, yanlış alarm) %s: %s" % (ad, str(e)[:160])); kalan += 1
    for yol in sayfalar:
        try:
            terim_kapisi(pathlib.Path(yol).read_text(encoding="utf-8"), yol); print("GEÇTİ  (sayfa)   %s" % yol)
        except IzDurdu as e:
            print("DURDU  (sayfa)   %s" % str(e)[:220]); kalan += 1
    print("kırmızı %d · yeşil %d · sayfa %d · kalan %d" % (len(TERIM_KIRMIZI), len(TERIM_YESIL), len(sayfalar), kalan))
    return kalan

if __name__ == "__main__":
    import sys as _sys
    if "--terim-sina" in _sys.argv:
        _sys.exit(1 if terim_sina([a for a in _sys.argv[1:] if not a.startswith("-")]) else 0)
