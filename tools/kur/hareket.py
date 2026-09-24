# -*- coding: utf-8 -*-
"""Robot hareketi toplayıcısı: /robots "Canlı hareket" bölümünün ve /robots/hareket sayfasının verisi.

NEDEN (kullanıcı 24 Eyl 19:4x, birebir): "recla.app/robots sayfasi neden calismiyor, yani sayfa aciliyor ama aktif
calismiyor robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Ölçüm (Bilinc/recla/kararlar-24eyl/robots-canli/
OLCUM.md): /robots 24 Eyl 10:02'de basılıp donmuş; sayfada veri yolu yok (fetch 0), CSP connect-src 'self'.

NE YAPAR: dört kaynaktan hareketi okur, her hareketi SABİT SÖZLÜKTEN bir satıra çevirir. Serbest metin 0:
  git     main'e birleşmeler (PR numarası + robot mu insan mı; konu satırı BASILMAZ)
  kayit   $/Robotlar/<robot>/kayit/* (denetçi hükmü · robot görevi · öz-denetim · yayın bekçisi · iş kaydı)
  n8n     son 7 günün akış çalışmaları (salt okuma, public API; akış adı BASILMAZ, sabit etikete eşlenir)
  events  ████ Supabase events satırları ölçülemedi: kasada service yolu yok (supabase-db), anon RLS [] döner.
Satır alanları (BEYAZ LİSTE): id (sha1, basılmaz) · zaman · robot · tur · sonuc · pr · sure_sn · kanit_yolu · kaynak · etiket.
Her alan ya sayı ya ISO zaman ya da aşağıdaki kümelerden biri. Dal · sha · dizin adı · görev metni · model · maliyet ·
müşteri adı · e-posta · jeton · akış adı hiçbir alana yazılmaz; KAPI bunu ölçer (kırmızı örneklerle, --sina).

  python3 tools/kur/hareket.py --kuru            topla + kapı, özet + ilk 12 satır (yazma YOK, ağ yalnız n8n GET)
  python3 tools/kur/hareket.py --kuru --json     aynı, tüm paket JSON olarak stdout'a
  python3 tools/kur/hareket.py --anlik <yol>     sayfaların basılı son durumu (tools/kur/hareket-son.json) yazılır
  python3 tools/kur/hareket.py --gonder          paketi n8n webhook'una POST eder (YALNIZ şef/launchd; kasa.sh ile)
  python3 tools/kur/hareket.py --sina            kırmızı (müşteri adı · e-posta · jeton · yol · dal · sha içeren sahte
                                                 kayıt → çıktıda 0; satıra sızdırılan iz → KAPI durur) + yeşil
  python3 tools/kur/hareket.py --sozluk-json     etiket sözlüğü (0078 migration'ının tohumuyla eşliği test ölçer)

n8n salt okuma için N8N_API_KEY ortamda olmalı (kasa.sh n8n-api -- …); yoksa n8n kaynağı ATLANIR ve özet bunu söyler.
Gönderim için RECLA_HAREKET_SIR (kasa.sh robot-hareket; şef kurar) + isteğe bağlı RECLA_HAREKET_URL.

Kaynak izi (ham Masters, grep -F): XJUqWH34 "And you've got process proof, which is your delivery framework," ·
SJ9l98kf "That is not a pitch. That is a paper trail." · a0GjG6td "Log everything - every action auditable" ·
IcFneFCE "What we did → What we learned → Next" · zuZSOozp "AI does not reward intelligence, it rewards presence."
"""
import datetime as dt
import hashlib, json, os, pathlib, re, ssl, subprocess, sys, urllib.error, urllib.request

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
SURUM = 1

# ——— Kümeler (0078 migration'ının CHECK kısıtlarıyla BİREBİR; test/robot-hareket.test.mjs eşliği ölçer) ————————————
ROBOT = ("organizasyon", "site", "satis", "kurulum", "musteri-bulma", "birlestirme", "yayin", "akis", "insan")
TUR = ("denetim", "ozdenetim", "kosu", "birlesme", "yayin", "akis_calismasi", "kayit")
SONUC = ("gecti", "kaldi", "eksik", "sapti", "basarili", "hata", "bekliyor", "yarim", "kaydedildi")
KAYNAK = ("git", "kayit", "akis")   # "n8n" değil: araç adı pakette 0 (YASAK)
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
    "akis_sinama":          ("sınama akışı", "test flow"),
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
}

# n8n akış adı → etiket. Ad katlanmış (Türkçe harf → ASCII, küçük) hâliyle aranır; SIRA ÖNEMLİ (ilk eşleşen). Ad basılmaz.
N8N_ESLE = (
    ("sinama ikizi", "akis_sinama"),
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
ALANLAR = ("id", "zaman", "robot", "tur", "sonuc", "pr", "sure_sn", "kanit_yolu", "kaynak", "etiket")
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
GENEL |= {x for kume in (ROBOT, TUR, SONUC, KAYNAK, KANIT, ALANLAR, tuple(ETIKET)) for v in kume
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


def satir(kaynak, kaynak_id, zaman, robot, tur, sonuc, etiket, pr=None, sure_sn=None, kanit_yolu=None):
    return {"id": kimlik(kaynak, kaynak_id), "zaman": iso(zaman), "robot": robot, "tur": tur, "sonuc": sonuc,
            "pr": pr, "sure_sn": sure_sn, "kanit_yolu": kanit_yolu, "kaynak": kaynak, "etiket": etiket}


def yapi_kapisi(satirlar):
    """① YAPI. Bir alan bile kümenin dışındaysa DURUR (iz taşımasa da: serbest metin kapıdan geçmez)."""
    for s in satirlar:
        if set(s) != set(ALANLAR):
            raise HareketDurdu("yapı: satırda beyaz liste dışı alan var: %s" % sorted(set(s) ^ set(ALANLAR)))
        if not re.match(r"^[0-9a-f]{40}$", str(s["id"])):
            raise HareketDurdu("yapı: id sha1 değil")
        if not ZAMAN_BICIM.match(str(s["zaman"])):
            raise HareketDurdu("yapı: zaman biçimi dışı")
        for alan, kume in (("robot", ROBOT), ("tur", TUR), ("sonuc", SONUC), ("kaynak", KAYNAK), ("etiket", ETIKET)):
            if s[alan] not in kume:
                raise HareketDurdu("yapı: %s kümede yok (serbest metin?)" % alan)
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
        if len(kg) >= 4 and kg not in GENEL and re.search(r"(?<![a-z0-9])" + re.escape(kg) + r"(?![a-z0-9])", duz):
            raise HareketDurdu("metin: kayıttaki gizli değer pakete sızdı (%d harf)" % len(kg))
    return True


def slug_kelimeleri(ad):
    return {x for x in re.split(r"[^a-z0-9]+", katla(ad)) if x and not x.isdigit()}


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
    say = {"dizin": 0, "saatsiz": 0, "suruyor": 0, "baska_proje": 0}
    for robot in KAYIT_ROBOT:
        kok = robotlar / robot / "kayit"
        if not kok.is_dir():
            continue
        gruplar = {}
        for d in sorted(kok.iterdir()):
            if not d.is_dir() or d.name.startswith("_") or d.name.startswith("."):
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
            r = _kayit_grubu(robot, anahtar, dizinler, simdi, say)
            if r:
                satirlar.append(r)
        for f in kok.glob("*/hukum.json"):          # dal adı ve sha da iğne: pakete ASLA girmez
            try:
                h = json.loads(f.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            for a in ("dal", "head_sha", "model", "depo"):
                if h.get(a):
                    gizli.add(str(h[a]))
                    if a == "head_sha":
                        gizli.add(str(h[a])[:7])
    return satirlar, gizli, say


def _kayit_grubu(robot, anahtar, dizinler, simdi, say):
    kanit = "/robots/%s/log" % robot
    ad0 = dizinler[0].name
    if robot == "musteri-bulma":
        # Lead verisi (leads.csv, defter.json) HİÇ açılmaz. Zaman yalnız olcum.json'un AÇIK zaman alanından (kur_log kuralı).
        z = None
        o = dizinler[0] / "olcum.json"
        if o.is_file():
            try:
                z = _acik_zaman(json.loads(o.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                z = None
        if not z:
            say["saatsiz"] += 1
            return None
        an = dt.datetime.fromisoformat(z.replace("Z", "+00:00"))
        if an.tzinfo is None:
            an = an.replace(tzinfo=TR_SAAT)
        return satir("kayit", "musteri-bulma/" + ad0, an, robot, "kosu", "kaydedildi", "aday_arama", kanit_yolu=kanit)
    damga, an = anahtar
    kid = "%s/%s" % (robot, damga)
    hukum = [d / "hukum.json" for d in dizinler if (d / "hukum.json").is_file()]
    if hukum:                                       # denetçi (organizasyon)
        try:
            h = json.loads(hukum[0].read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        sonuc = DENETCI_HUKUM.get(str(h.get("hukum", "")))
        if not sonuc:
            return None
        z = str(h.get("zaman", ""))
        try:
            an2 = dt.datetime.fromisoformat(z)
            an = an2 if an2.tzinfo else an2.replace(tzinfo=TR_SAAT)
        except ValueError:
            pass
        pr = h.get("pr")
        try:
            pr = int(pr) if pr not in (None, "") and int(pr) > 0 else None
        except (TypeError, ValueError):
            pr = None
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
def oku_git(depo=DEPO, ref="origin/main", baslangic=GIT_BASLANGIC):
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
        gizli |= {x for x in re.findall(r"from [\w-]+/([\w./-]+)", konu)}   # dal adı iğne
        robotla = "(robot:" in konu and "denetçi aligned" in konu
        an = dt.datetime.fromisoformat(zaman)
        satirlar.append(satir("git", h, an, "birlestirme" if robotla else "insan", "birlesme", "basarili",
                              "birlesme_robot" if robotla else "birlesme_insan", pr=pr,
                              kanit_yolu="/robots/organizasyon/log" if robotla else None))
    return satirlar, gizli


# ——— Kaynak 3 · n8n (salt okuma) —————————————————————————————————————————————————————————————————————————
def _n8n(yol, anahtar):
    istek = urllib.request.Request(N8N_TABAN + "/api/v1" + yol)
    istek.add_header("X-N8N-API-KEY", anahtar)
    with urllib.request.urlopen(istek, timeout=60, context=ssl.create_default_context()) as f:
        return json.loads(f.read().decode("utf-8"))


def n8n_etiket(ad):
    a = katla(ad)
    for parca, kod in N8N_ESLE:
        if parca in a:
            return kod, True
    return "akis_diger", False


def n8n_satirlari(akislar, calismalar, simdi=None, gun=N8N_GUN):
    """Saf dönüştürücü (sınanabilir): {id: ad} + çalışma listesi → satırlar, gizli (akış adları + kimlikler)."""
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    sinir = simdi - dt.timedelta(days=gun)
    satirlar, gizli = [], set()
    for wid, ad in akislar.items():
        gizli |= {ad, wid}
        gizli |= {x for x in re.split(r"[^\w.]+", ad) if len(x) >= 4}
    for c in calismalar:
        sonuc = N8N_SONUC.get(c.get("status"))
        if not sonuc or not c.get("startedAt"):
            continue
        bas = dt.datetime.fromisoformat(str(c["startedAt"]).replace("Z", "+00:00"))
        if bas < sinir:
            continue
        kod, _ = n8n_etiket(akislar.get(str(c.get("workflowId")), ""))
        if kod is None:
            continue
        sure = None
        if c.get("stoppedAt"):
            bit = dt.datetime.fromisoformat(str(c["stoppedAt"]).replace("Z", "+00:00"))
            sure = max(0, int((bit - bas).total_seconds()))
            sure = sure if sure <= 604800 else None
        satirlar.append(satir("akis", str(c.get("id")), bas, "akis", "akis_calismasi", sonuc, kod, sure_sn=sure))
    return satirlar, gizli


def oku_n8n(anahtar, simdi=None):
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    akislar = {str(w["id"]): str(w.get("name", "")) for w in _n8n("/workflows?limit=250", anahtar).get("data", [])}
    calismalar, imlec, sinir = [], None, simdi - dt.timedelta(days=N8N_GUN)
    for _ in range(40):                             # en çok 40 × 250 = 10 000 çalışma
        y = "/executions?limit=250&includeData=false" + ("&cursor=" + urllib.request.quote(imlec) if imlec else "")
        d = _n8n(y, anahtar)
        parti = d.get("data", [])
        calismalar += parti
        imlec = d.get("nextCursor")
        eski = [c for c in parti if c.get("startedAt") and
                dt.datetime.fromisoformat(str(c["startedAt"]).replace("Z", "+00:00")) < sinir]
        if not imlec or not parti or eski:
            break
    return n8n_satirlari(akislar, calismalar, simdi)


# ——— Paket ————————————————————————————————————————————————————————————————————————————————————————————————
def topla(n8n=True, simdi=None):
    simdi = simdi or dt.datetime.now(TR_SAAT)
    satirlar, gizli, notlar = [], set(), {}
    k, g, say = oku_kayit(simdi=simdi)
    satirlar += k; gizli |= g; notlar["kayit"] = dict(say, satir=len(k))
    gs, gg = oku_git()
    satirlar += gs; gizli |= gg; notlar["git"] = {"satir": len(gs)}
    anahtar = os.environ.get("N8N_API_KEY", "").strip()
    if n8n and anahtar:
        try:
            ns, ng = oku_n8n(anahtar)
            satirlar += ns; gizli |= ng; notlar["n8n"] = {"satir": len(ns)}
        except (urllib.error.URLError, OSError, ValueError) as e:
            notlar["n8n"] = {"satir": 0, "atlandi": "okunamadı (%s)" % type(e).__name__}
    else:
        notlar["n8n"] = {"satir": 0, "atlandi": "N8N_API_KEY ortamda yok (kasa.sh n8n-api -- ile koş)"}
    notlar["events"] = {"satir": 0, "atlandi": "████ service yolu yok (kasada supabase-db yok), anon RLS []"}
    tekil = {}
    for s in satirlar:
        tekil[s["id"]] = s
    satirlar = sorted(tekil.values(), key=lambda s: (s["zaman"], s["id"]), reverse=True)
    yapi_kapisi(satirlar)
    paket = {"surum": SURUM, "satirlar": satirlar}
    metin_kapisi(json.dumps(paket, ensure_ascii=False), gizli)
    return paket, notlar, gizli


def ozet(satirlar, simdi, n=30):
    """0078 robot_hareket_oku() ile AYNI biçim (basılı son durum = canlı cevabın biçimi)."""
    an = lambda s: dt.datetime.fromisoformat(s["zaman"])
    gecmis = [s for s in satirlar if an(s) <= simdi]
    s7 = [s for s in gecmis if an(s) > simdi - dt.timedelta(days=7)]
    def dag(alan):
        d = {}
        for s in s7:
            d[s[alan]] = d.get(s[alan], 0) + 1
        return d
    son = []
    for s in sorted(gecmis, key=lambda s: (s["zaman"], s["id"]), reverse=True)[:n]:
        tr, en = ETIKET[s["etiket"]]
        son.append(dict({k: s[k] for k in ALANLAR if k != "id"}, tr=tr, en=en))
    return {"surum": SURUM, "simdi": iso(simdi), "son_yazim": iso(simdi), "son": son,
            "sayac": {"s24": sum(1 for s in gecmis if an(s) > simdi - dt.timedelta(hours=24)), "g7": len(s7),
                      "toplam": len(gecmis), "ilk": min((s["zaman"] for s in gecmis), default=None),
                      "tur": dag("tur"), "sonuc": dag("sonuc"), "robot": dag("robot")}}


def gonder(paket):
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
                 ("zaman", "24 Eylül 10:15"), ("pr", "77"), ("pr", 0), ("sure_sn", -1), ("kaynak", "supabase"), ("id", "abc")]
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
        # YEŞİL: gerçek kaynaklar (n8n anahtarı varsa o da). Kayıt kökü olmayan makinede (CI) atlanır ve bu SÖYLENİR.
        if not ROBOTLAR.is_dir():
            print("hareket sınama: KIRMIZI 1 çıktıda sır 0/%d · KIRMIZI 2 kapı %d/%d durdu · YEŞİL atlandı: kayıt kökü yok"
                  % (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak)))
            return
        p, notlar, _ = topla()
        print("hareket sınama: KIRMIZI 1 sahte kayıt 6 dizin + 3 çalışma + 1 birleşme → çıktıda sır 0/%d · "
              "KIRMIZI 2 kapı %d/%d durdu · YEŞİL gerçek paket %d satır %s" %
              (len(SIR), durdu, len(tuzak) + 1 + len(metin_tuzak), len(p["satirlar"]),
               json.dumps({k: v.get("satir") for k, v in notlar.items()})))
    finally:
        shutil.rmtree(kok, ignore_errors=True)


def main(argv):
    if "--sina" in argv:
        return sina()
    if "--sozluk-json" in argv:
        print(json.dumps({"etiket": ETIKET, "robot": ROBOT, "tur": TUR, "sonuc": SONUC, "kaynak": KAYNAK, "kanit": KANIT},
                         ensure_ascii=False, indent=1))
        return
    simdi = dt.datetime.now(TR_SAAT)
    paket, notlar, _ = topla(simdi=simdi)
    if "--anlik" in argv:
        yol = pathlib.Path(argv[argv.index("--anlik") + 1])
        o = ozet(paket["satirlar"], simdi, n=500)
        metin_kapisi(json.dumps(o, ensure_ascii=False), set())
        yol.write_text(json.dumps(o, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
        print("anlık: %s · %d satır · son 24 saat %d · 7 gün %d" % (yol.name, len(o["son"]), o["sayac"]["s24"], o["sayac"]["g7"]))
    if "--gonder" in argv:
        durum, govde = gonder(paket)
        print("gönderildi: %d satır → %d" % (len(paket["satirlar"]), durum))
    if "--kuru" in argv:
        if "--json" in argv:
            print(json.dumps(paket, ensure_ascii=False, indent=1))
            return
        say = {}
        for s in paket["satirlar"]:
            say[s["tur"]] = say.get(s["tur"], 0) + 1
        print("KURU (yazma yok) · %d satır · %s" % (len(paket["satirlar"]), json.dumps(say, ensure_ascii=False)))
        print("kaynaklar: %s" % json.dumps(notlar, ensure_ascii=False))
        for s in paket["satirlar"][:12]:
            print("  %s  %-13s %-15s %-10s %-5s %s" % (s["zaman"][:16], s["robot"], s["tur"], s["sonuc"], s["pr"] or "", ETIKET[s["etiket"]][0]))
    if not any(a in argv for a in ("--anlik", "--gonder", "--kuru")):
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
