# -*- coding: utf-8 -*-
"""Müşteri sayfaları üreticisi · recla.app/<müşteri> + üç alt sayfa.

    python3 tools/kur/kur_musteri.py supervise            # beş sayfayı basar
    python3 tools/kur/kur_musteri.py supervise --sina     # kapıları kırmızı + yeşil örnekle sınar, yazmaz
    python3 tools/kur/kur_musteri.py supervise --maliyet  # çalışma sayfasına robot maliyeti sütunu (varsayılan KAPALI)

Basılan yollar (cleanUrls): /<slug>/e-posta · /<slug> · /<slug>/musteri-ozet · /<slug>/next-steps · /<slug>/working-robots
Bağlantı önizlemesi: /<slug>/og.png (1200×630). Kart mektubun ilk ekranından (h1 + ölçülen oranlar) bir HTML olarak kurulur ve
başsız tarayıcıyla PNG'ye basılır; kartın özeti PNG'ye yazılır, özet tutmazsa görsel yeniden basılır. Tarayıcı: RECLA_KROM ya da
ms-playwright önbelleğindeki chrome-headless-shell. Elle PNG konmaz: kapı, özeti bugünkü kartla tutmayan görseli durdurur.

Kurallar (her biri aşağıda KAPI ile ölçülür, biri kalırsa sayfa BASILMAZ):
  · Sayfadaki her sayı kayıttan okunur. Sayılar N()/V() ile basılır ve kaydedilir; sayfa metninde kayıtsız rakam = DUR.
  · noindex,nofollow · sitemap'te yok · başka sayfadan bağlantı yok (yalnız e-postayla paylaşılır).
  · Kişi adı ve unvan yok (karar veren = "karar veren"; OLGULAR: "sitede kişi adı/unvan basılmaz"), fiyat yok (fiyat görüşmede: yyEb2XrU · FgQyJrmB).
  · İletişim bilgisi yalnız /e-posta imzasında ve yalnız OLGULAR.md'deki Recla değerleri; başka her e-posta/telefon = DUR.
  · Araç adı yok; ölçülen motor adları (ChatGPT · Claude · Gemini · Grok · Perplexity) serbest.
  · "Biz" dili yok, em dash yok (ders alıntıları muaf), tek h1, tek CTA hedefi, ölü ders çipi yok.
  · Robot maliyeti müşteriye varsayılan olarak gösterilmez: teklif §3.3, `Bodmxk4H` ("don't share the screen").
    --maliyet bayrağı sütunu açar; karar insanın.
  · Bağlantı önizlemesi (og · twitter) müşteriye özel: kendi kartı, başlıkta "<ad> için hazırlandı", açıklama "siz" dilinde;
    "sen" dili ve "ders" sözcüğü yok (standart ad "kaynak izi"); gövdenin sayı, biz, fiyat, ad, unvan kuralları aynen geçerli.

Ortak dosyalar (ortak.css · kimlikler3.js · hareket.js · kur_ortak.py) YALNIZ OKUNUR, değiştirilmez.
kur_ortak İÇE AKTARILMAZ: içe aktarma anında olcum() kapısı koşuyor (kurulu sistem sayısı) ve bu
sayfalar o sayıları kullanmıyor; işaret (wordmark üçgeni) kaynağından metin olarak okunur, tek marka korunur.

Yeni müşteri = MUSTERI sözlüğüne bir kayıt (kayıt dizinleri + teklif + karar veren rolü). Şablon aynı kalır.
"""
import datetime, hashlib, html, json, os, pathlib, re, shutil, struct, subprocess, sys, tempfile, zlib, collections
from urllib.parse import urlparse

BASE = pathlib.Path(__file__).resolve().parent                 # tools/kur
DEPO = BASE.parent.parent                                      # depo kökü
KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", str(pathlib.Path.home() / "Documents" / "$")))
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", str(DEPO)))
KAYIT = KOK / "Robotlar" / "kurulum" / "kayit"
KARTLAR = KOK / "Bilinc" / "kartlar"

# ——— müşteri kayıtları: yalnız YOL ve ROL; sayı yok (sayılar kayıtlardan okunur) ————————————
MUSTERI = {
    "supervise": {
        "ad": "Supervise",
        "alan_adi": "supervise.com.tr",
        # Kayıt: telefon-gorusmesi.md "Karar veren". Unvan YAZILMAZ: kayıttaki "genel müdür" başka kuruma ait (OLGULAR sat. 30,
        # Zaim Teknopark) ve OLGULAR "sitede kişi adı/unvan basılmaz" diyor (öz-denetim 4. tur Z1). Kapı: UNVAN listesi sayfada 0.
        "karar_veren": "karar veren",
        # Hitap adsız ve unvansız: kullanıcının kendi kaydındaki hitap biçimi (OLGULAR sat. 30 "... hoca"). Kurum iddiası taşımaz.
        # "Hocam," tek başına doldurulmamış alan gibi okunuyordu (öz-denetim 5. tur b/2); Türkçe iş yazışmasının açılışı.
        "hitap": "Hocam merhaba",
        "elle": KAYIT / "20260922-2058-geo-supervise",        # ilk teşhis (tek motor, elle koşu)
        "skill": KAYIT / "20260922-2206-geo-supervise",       # skill ile yeniden ölçüm + çürütme
        "motorlar": KAYIT / "20260922-geo-supervise-motorlar",  # ChatGPT · Gemini · Grok (koşuyor olabilir)
        "teklif": KOK / "Bilinc" / "recla" / "kararlar-22eyl" / "1-supervise-teklif.md",
        "randevu": "https://recla.app/randevu",
        "olgular": KOK / "Bilinc" / "recla" / "OLGULAR.md",          # imza: kurucu · e-posta · telefon (tek kaynak)
    },
}

class OlcumDurdu(SystemExit):
    """Kaynak okunamadı ya da beklenen biçimde değil. Sayfa BASILMAZ (uydurma sayı yerine sessizlik)."""

class KapiKaldi(SystemExit):
    """Basılacak sayfa bir kuralı çiğniyor. Sayfa BASILMAZ."""

# ——— Türkçe katlama (Recla/CLAUDE.md §2: karşılaştırmada iki tarafa da aynı katlama) ————————
_KAT = str.maketrans({"ı": "i", "İ": "i", "I": "i", "ş": "s", "Ş": "s", "ğ": "g", "Ğ": "g", "ç": "c", "Ç": "c",
                      "ö": "o", "Ö": "o", "ü": "u", "Ü": "u", "â": "a", "Â": "a", "î": "i", "û": "u"})
def katla(s):
    return str(s).translate(_KAT).lower()

_SOZ = {2: "iki", 3: "üç", 4: "dört", 5: "beş", 6: "altı", 7: "yedi", 8: "sekiz", 9: "dokuz", 10: "on"}
# Kapı: görünen metinde yazıyla geçen sayı da kayıtlı olmalı. Katlanmış metinde aranır (CLAUDE.md §2);
# ek listesi dar tutuldu: "altında" (konum) ve "ikinci" (sıra) eşleşmez.
SOZ_SAYI = {"iki": 2, "uc": 3, "dort": 4, "dord": 4, "bes": 5, "alti": 6, "yedi": 7, "sekiz": 8, "dokuz": 9}
SOZ_DESEN = re.compile(r"(?<![a-z])(iki|uc|dort|dord|bes|alti|yedi|sekiz|dokuz)(?:si|su|u|i|sinda|sinde|ya|ye|yi|yu|ser)?(?![a-z])")
_AY = {1: "Ocak", 2: "Şubat", 3: "Mart", 4: "Nisan", 5: "Mayıs", 6: "Haziran", 7: "Temmuz", 8: "Ağustos",
       9: "Eylül", 10: "Ekim", 11: "Kasım", 12: "Aralık"}

# ——— sayı kaydı: sayfadaki her rakam buradan geçer ——————————————————————————————————
class Sayilar:
    def __init__(self):
        self.kayit = set()
    def __call__(self, x, ondalik=None):
        if isinstance(x, float) and ondalik is None:
            ondalik = 0 if float(x).is_integer() else 1
        if ondalik:
            s = ("%%.%df" % ondalik) % x
            s = s.replace(".", ",")
        else:
            s = str(int(round(x)))
        self.kayit.add(s)
        return s
    def metin(self, s):
        """Kayıttan gelen metin (firma adı, sorgu): içindeki rakamlar da kayıtlıdır; HTML kaçırılır."""
        s = str(s)
        for t in re.findall(r"\d+(?:[.,:]\d+)*", s):
            self.kayit.add(t)
        return html.escape(s, quote=False)
    def soz(self, x, buyuk=False):
        """Sayının yazıyla hâli (2-10): 'altı soru'. Rakam gibi kaydedilir; yazıyla sayı da kapıdan geçer (SOZ_DESEN)."""
        x = int(x)
        if x not in _SOZ:
            return self(x)
        self.kayit.add(str(x))
        s = _SOZ[x]
        return ("İ" if s[0] == "i" else s[0].upper()) + s[1:] if buyuk else s
    def sozu(self, x):
        """İyelikli yazı: 'altısı' · 'ikisi' · 'dördü'. 2-10 dışı: rakam + ek."""
        x = int(x)
        IYELIK = {2: "ikisi", 3: "üçü", 4: "dördü", 5: "beşi", 6: "altısı", 7: "yedisi", 8: "sekizi", 9: "dokuzu", 10: "onu"}
        if x not in IYELIK:
            return "%s'%s" % (self(x), ek(x))
        self.kayit.add(str(x))
        return IYELIK[x]
    def saat(self, dt):
        s = dt.strftime("%H:%M"); self.kayit.add(s); return s
    def tarih(self, dt, saat=False):
        s = "%s %s %s" % (self(dt.day), _AY[dt.month], self(dt.year))
        return s + (" " + self.saat(dt) if saat else "")
    def sure(self, sn):
        sn = int(round(sn))
        if sn < 60:
            return "%s sn" % self(sn)
        dk, s = divmod(sn, 60)
        return ("%s dk %s sn" % (self(dk), self(s))) if s else ("%s dk" % self(dk))

# ——— okuyucular ————————————————————————————————————————————————————————————————————————
def oku_json(p):
    p = pathlib.Path(p)
    if not p.is_file():
        raise OlcumDurdu("kaynak okunamadı: %s yok. Sayfa BASILMADI." % p)
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        raise OlcumDurdu("kaynak JSON değil: %s (%s). Sayfa BASILMADI." % (p, e))

def oku_metin(p):
    p = pathlib.Path(p)
    if not p.is_file():
        raise OlcumDurdu("kaynak okunamadı: %s yok. Sayfa BASILMADI." % p)
    return p.read_text(encoding="utf-8")

def zaman(s):
    """ISO damga → datetime (saat dilimi korunur, gösterimde yerel saat)."""
    s = str(s).strip()
    s = re.sub(r"([+-]\d\d)(\d\d)$", r"\1:\2", s)            # +0300 → +03:00
    if re.match(r"^\d{4}-\d\d-\d\dT\d\d:\d\d[+-]", s):         # saniyesiz
        s = s[:16] + ":00" + s[16:]
    return datetime.datetime.fromisoformat(s)

def mtime(p):
    return datetime.datetime.fromtimestamp(pathlib.Path(p).stat().st_mtime)

def teshis_elle(c):
    """İlk teşhis (elle koşu): site kontrolü + Claude sondası + klasik arama."""
    d = oku_json(c["elle"] / "olcum.json")
    S = d["ai_gorunurluk_sondasi"]["sorgular"]
    sira = sorted(S, key=lambda k: int(k[1:]))
    sorgular = [S[k] for k in sira]
    tekil = set()
    for s in sorgular:
        tekil |= set(s["arama_sonuc_url"])
    alan = c["alan_adi"]
    P = d["sayfa_olcumu"]
    basliklar = collections.Counter(p["title"] for p in P)
    ana = [p for p in P if urlparse(p["url"]).path in ("", "/")]
    if len(ana) != 1:
        raise OlcumDurdu("ana sayfa ölçümü bulunamadı (%d eşleşme)" % len(ana))
    # Klasik arama sırası sayfaya BASILMAZ: kayıt onu "[ÖLÇÜLEMEDİ: TR yereli]" diye işaretliyor
    # (arama aracı TR dışı) ve "marka araması" 8 kelimelik bir sorguydu. Öz-denetim 23:50, B1.
    kosu = oku_metin(c["elle"] / "kosu.txt")
    m = re.search(r"Tarih\s*:\s*(\d+) Eyl (\d{4}), (\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)", kosu)
    if not m:
        raise OlcumDurdu("elle koşu kaydında başlangıç/bitiş saati okunamadı (kosu.txt Tarih satırı)")
    gun, yil = int(m.group(1)), int(m.group(2))
    bas = datetime.datetime.strptime("%d-09-%02d %s" % (yil, gun, m.group(3)), "%Y-%m-%d %H:%M")
    bit = datetime.datetime.strptime("%d-09-%02d %s" % (yil, gun, m.group(4)), "%Y-%m-%d %H:%M")
    # Sondanın modele verdiği yönerge: "firmaları adıyla say" varsa sayfa bunu SÖYLER (proof/proxy, XJUqWH34).
    sonda = oku_metin(c["elle"] / "sonda.py")
    ms = re.search(r'^SISTEM\s*=\s*\((.*?)\)\s*$', sonda, re.M | re.S)
    if not ms:
        raise OlcumDurdu("ilk sondanın yönergesi (sonda.py SISTEM) okunamadı")
    return {
        "firma_istendi": "firmalari adiyla say" in katla(ms.group(1)),
        "damga": zaman(d["ai_gorunurluk_sondasi"]["damga"]),
        "bas": bas, "bit": bit,
        "sorgular": [s["sorgu"] for s in sorgular],
        "cevapta": [bool(s["supervise_cevapta"]) for s in sorgular],
        "kaynakta": [bool(s["supervise_kaynakta"]) for s in sorgular],
        "kota": [("kota" in katla(s["cevap"])) for s in sorgular],   # arama kotası doldu, cevap aramasız
        "tekil_url": sorted(tekil),
        "tekil": len(tekil),
        "tekil_alan": sum(1 for u in tekil if alan in urlparse(u).netloc),
        "arama": d["ai_gorunurluk_sondasi"]["toplam"]["web_arama"],
        "cagri": d["ai_gorunurluk_sondasi"]["toplam"]["cagri"],
        "maliyet": d["ai_gorunurluk_sondasi"]["toplam"]["maliyet_usd_jeton"],
        "sure_sonda": sum(s["sure_sn"] for s in sorgular),
        "sayfa": len(P),
        "jsonld_yok": sum(1 for p in P if not p["jsonld_tipler"]),
        "canonical_yok": sum(1 for p in P if not p["canonical"]),
        "og_yok": sum(1 for p in P if not p["og_image"]),
        "ayni_baslik": basliklar.most_common(1)[0][1],
        "ana_h1": ana[0]["h1_sayisi"],
        "html_lang": d["altyapi"]["html_lang"].split()[0],
        "iki_host": "200" in d["altyapi"]["host_politikasi"]["www"] and d["altyapi"]["host_politikasi"]["www_suz"].startswith("200"),
        "rakip_denenen": len(d["rakip_olcumu"]["siteler"]),
        "rakip_olculen": sum(1 for x in d["rakip_olcumu"]["siteler"] if x.get("http") == 200),
        # açılmayan rakip sitelerin HTTP kodu (kayıt yalnız kodu veriyor; sebep yazılmaz, "ölçülemedi" denir)
        "rakip_hata": [str(x.get("http")) for x in d["rakip_olcumu"]["siteler"] if x.get("http") != 200],
        "referans_kelime": next((p["kelime"] for p in P if "referans" in p["url"]), None),
        "armut": d["ai_gorunurluk_sondasi"]["motorun_okudugu_alan_adlari"].get("armut.com"),
        # ilk ölçümde motorun okuduğu alan adları (okuma sayısı) ve ana sayfası tek tek denenen rakipler
        "okunan": d["ai_gorunurluk_sondasi"]["motorun_okudugu_alan_adlari"],
        "rakip_ana": [urlparse(x["url"]).netloc.lower().removeprefix("www.") for x in d["rakip_olcumu"]["siteler"]],
    }

def rakip_kapisi(rakip, okunan, rakip_ana):
    """Rakip listesinin ilk ölçümle bağı (öz-denetim 5. tur Y1, 6. tur A3/A4). İki kapı; biri kalırsa lejant cümlesi yanlış olur → DUR."""
    rakip = set(rakip)
    if not rakip or any(a not in okunan for a in rakip):
        raise OlcumDurdu("rakip listesindeki alan adı ilk ölçümün okuduğu alan adlarında yok; lejant cümlesi yeniden yazılmalı")
    esik = min(okunan[a] for a in rakip)
    ust = [a for a, x in okunan.items() if x >= esik]
    ana = set(rakip_ana)
    if not ana <= rakip:
        raise OlcumDurdu("ilk teşhiste denenen rakip ana sayfaları rakip listesinin alt kümesi değil; cümle yeniden yazılmalı")
    return {"rakip_ust_n": len(ust), "rakip_ana_n": len(ana),
            "rakip_liste": sorted(rakip, key=lambda a: (-okunan[a], a)),
            "rakip_disarida": sorted((a for a in ust if a not in rakip), key=lambda a: (-okunan[a], a))}

def teshis_skill(c):
    """Skill ile yeniden ölçüm (Claude + Perplexity), karşılaştırma ve bağımsız çürütme."""
    d = oku_json(c["skill"] / "olcum.json")
    g = oku_json(c["skill"] / "girdi.json")
    k = oku_json(c["skill"] / "karsilastirma.json")
    api = oku_json(c["skill"] / "olcum-api.json")
    kontrol = oku_json(c["skill"] / "kontrol.json")
    kosu = oku_metin(c["skill"] / "kosu.txt")
    oz = d["ozet"]
    for m_ in ("claude", "perplexity"):
        if m_ not in oz:
            raise OlcumDurdu("skill ölçümünde %s özeti yok" % m_)
    sonuc = {}
    for r in d["sonuclar"]:
        sonuc.setdefault(r["motor"], {})[r["no"]] = r
    olculemeyen = {o["motor"]: o["sebep"] for o in d.get("olculemeyen", [])}
    # Tarayıcı adımının İLK yakalaması (22:5x'te dondu): sonradan birleştirilen kayıt ilk denemeleri siliyor,
    # geçmiş burada kalıyor. Saat metinden okunur: "(22 Eyl 2026 22:16)".
    yakalama = oku_json(c["skill"] / "tarayici-yakalama.json")
    ilk_deneme = {}
    for motor_, kayit_ in yakalama.items():
        sebep_ = (kayit_ or {}).get("_olculemedi") if isinstance(kayit_, dict) else None
        if sebep_:
            mm = re.search(r"\((\d+) Eyl (\d{4}) (\d\d:\d\d)\)", sebep_)
            if not mm:
                raise OlcumDurdu("tarayıcı yakalamasında %s için saat yok" % motor_)
            ilk_deneme[motor_] = datetime.datetime.strptime("%s-09-%02d %s" % (mm.group(2), int(mm.group(1)), mm.group(3)), "%Y-%m-%d %H:%M")
    # tarayıcı adımının saatleri ve çürütme sayıları koşu kaydından (yalnız sayı; metin sayfaya girmez)
    m = re.search(r"TARAYICI\s*\([^)]*?(\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)\)", kosu)
    if not m:
        raise OlcumDurdu("tarayıcı ölçümünün saatleri koşu kaydında yok")
    tar_bas, tar_bit = m.group(1), m.group(2)
    m1 = re.search(r"1\. tur: (\d+) iddia yeniden hesaplandı → (\d+) UYUŞMAZLIK", kosu)
    m2 = re.search(r"2\. tur[^:]*: (\d+) uyuşmazlığın (\d+)'s[iı] DÜZELD", kosu)
    m3 = re.search(r"DÜZELDİ; (\d+) kalan \+ (\d+) yeni hata", kosu)
    sureler = [int(x) for x in re.findall(r"ajan süresi (\d+) sn", kosu)]
    if not (m1 and m2 and m3 and len(sureler) == 2):
        raise OlcumDurdu("çürütme sayıları koşu kaydında okunamadı")
    gun = zaman(d["damga_baslangic"]).date()
    def saat_dt(hhmm):
        return datetime.datetime.combine(gun, datetime.datetime.strptime(hhmm, "%H:%M").time())
    return {
        "bas": zaman(d["damga_baslangic"]), "bit": zaman(d["damga_bitis"]),
        "api_bas": zaman(api["damga_baslangic"]), "api_bit": zaman(api["damga_bitis"]),
        "tar_bas": saat_dt(tar_bas), "tar_bit": saat_dt(tar_bit),
        "claude": oz["claude"], "perplexity": oz["perplexity"], "sonuc": sonuc,
        "olculemeyen": olculemeyen, "ilk_deneme": ilk_deneme,
        "karsilastirma_an": mtime(c["skill"] / "karsilastirma.json"),
        "maliyet": d["toplam"]["maliyet_usd"],
        "firma_istendi": "firmalari adiyla say" in katla(d.get("ayar", {}).get("sistem", "")),
        "claude_api": oz["claude"].get("yontem") == "api",
        "per_oturumsuz": "oturumsuz" in katla(oz["perplexity"].get("model", "")),
        "musteri_motorlari": g.get("musteri_motorlari", {}),
        "rakipler": g.get("rakipler", {}),
        "karsilastirma": k,
        # 2. tur P2: "hiçbir hizmetin kendi sayfası yok" çürütmede 1/6'ya düzeltilmişti (teslim.md sat. 20); sayı buradan
        "kapsama": kontrol["sorgu_kapsama"],
        "kontrol": {"damga": zaman(kontrol["damga"]), "sure": kontrol["sure_sn"], "istek": kontrol["istek_sayisi"],
                    "adres": len(kontrol["sayfalar"]), "lh_kosu": kontrol["lighthouse"]["kosu"]},
        "curutme": {"iddia": int(m1.group(1)), "uyusmazlik": int(m1.group(2)),
                    "duzelen": int(m2.group(2)), "kalan": int(m3.group(1)), "yeni": int(m3.group(2)),
                    "sure": sum(sureler), "an": mtime(c["skill"] / ".teslim-cürütme-öncesi.md")},   # çürütmeye girmeden önceki teslimin donmuş kopyası
        "telefon_ozet": c["skill"] / "musteri-ozet-telefon.md",
    }

def motor_durumu(c):
    """ChatGPT · Gemini · Grok: koşu klasörü. Dosya yoksa motor 'ölçülüyor'; uydurma yok."""
    kok = c["motorlar"]
    out = {}
    for ad in ("chatgpt", "gemini", "grok"):
        f = kok / ("%s.json" % ad)
        if f.is_file():
            d = oku_json(f)
            an = d.get("olcum_damgasi") or d.get("zaman")
            bit = None
            if not an and d.get("olcum_araligi"):
                m = re.match(r"(\S+)\s*[–-]\s*(\d\d:\d\d)", d["olcum_araligi"])
                if m:
                    an = m.group(1)
                    bit = datetime.datetime.combine(zaman(an).date(), datetime.datetime.strptime(m.group(2), "%H:%M").time())
            if not an:
                raise OlcumDurdu("%s: ölçüm damgası yok; okuyucu güncellenmeli" % f.name)
            sorgular = d.get("sorgular")
            if not isinstance(sorgular, list):
                raise OlcumDurdu("%s: 'sorgular' listesi yok; biçim tanınmadı, okuyucu güncellenmeli" % f.name)
            olculen = [(s_, evet_hayir(s_.get("supervise_aniliyor"))) for s_ in sorgular]
            olculen = [(s_, b) for s_, b in olculen if b is not None]
            if olculen:
                oz = d.get("ozet", {})
                out[ad] = {"durum": "olculdu", "an": zaman(an), "bit": bit, "olculen": len(olculen),
                           "anilan": sum(1 for _, b in olculen if b),
                           "hucre": {int(s_["no"]): b for s_, b in olculen},
                           "alinti": oz.get("alinti_toplam"), "alinti_tekil": oz.get("alinti_tekil"),
                           "alintida": oz.get("supervise_alintida"),
                           "havuz": {int(s_["no"]): len(s_.get("supervise_havuzda") or []) for s_, _ in olculen},
                           "harita": sum(1 for s_, _ in olculen if katla(s_.get("firma_kaynagi", "")).startswith("harita")),
                           "firma_sayan": sum(1 for s_, _ in olculen if s_.get("firmalar")),
                           # nasıl soruldu: kaydın 'mod' alanından (hesapsız · web araması açık · her soru yeni sohbet)
                           "hesapsiz": "girissiz" in katla(d.get("mod", "")),
                           "web_acik": "web search" in katla(d.get("mod", "")),
                           "taze": "taze sohbet" in katla(d.get("mod", ""))}
            else:
                sebep = str(d.get("sebep") or d.get("olculemedi") or "")
                if "403" in sebep or "denied" in sebep:
                    kisa = "sağlayıcı, ölçüm hesabının erişimini reddetti"
                elif "giriş" in sebep or "Sign up" in sebep:
                    kisa = "hesapsız cevap vermedi, kayıt istedi; hesap açmak robotlara yasak"
                else:
                    raise OlcumDurdu("%s: ölçülemedi ama sebep tanınmadı: %r" % (f.name, sebep[:80]))
                dn = re.search(r"\((\d+) deneme", sebep)
                out[ad] = {"durum": "olculemedi", "an": zaman(an), "kisa": kisa, "deneme": int(dn.group(1)) if dn else None}
        elif (kok / ("%s-ham" % ad)).is_dir():
            ham = sorted((kok / ("%s-ham" % ad)).glob("q[0-9]*.txt"))
            ham = [h for h in ham if re.fullmatch(r"q\d+\.txt", h.name)]
            if not ham:
                raise OlcumDurdu("%s-ham klasörü boş" % ad)
            ilk = oku_metin(ham[0])
            m = re.search(r"ZAMAN:\s*(\S+)", ilk)
            if not m:
                raise OlcumDurdu("%s ham kaydında ZAMAN satırı yok" % ham[0].name)
            out[ad] = {"durum": "suruyor", "an": zaman(m.group(1)), "ham": len(ham),
                       "son": max(mtime(h) for h in (kok / ("%s-ham" % ad)).iterdir())}
        else:
            out[ad] = {"durum": "yok"}
    # Gemini ilk denemesinin saati (403 zinciri)
    return out

def evet_hayir(x):
    """Kayıttaki anılma alanı: bool ya da "evet"/"hayır". Başka her şey (None, "[ÖLÇÜLEMEDİ]") ölçülmedi sayılır."""
    if isinstance(x, bool):
        return x
    t = katla(str(x)).strip()
    return True if t in ("evet", "true") else False if t in ("hayir", "false") else None

def teklif_oku(c):
    """Kapsam kutusu: DAHİL · HARİÇ · MÜŞTERİDEN GEREKENLER tabloları + 'ödeyen müşteri' sayısı.
    Fiyat bölümleri OKUNMAZ (sayfaya fiyat girmez)."""
    t = oku_metin(c["teklif"])
    def tablo(baslik):
        m = re.search(r"^### " + re.escape(baslik) + r"\s*$(.*?)(?=^### |^## |\Z)", t, re.M | re.S)
        if not m:
            raise OlcumDurdu("teklifte '%s' tablosu yok" % baslik)
        satir = [l for l in m.group(1).splitlines() if l.startswith("|")]
        govde = [l for l in satir[2:]]
        return [[h.strip() for h in l.strip().strip("|").split("|")] for l in govde]
    dahil = tablo("Pilot · DAHİL")
    haric = tablo("Pilot · HARİÇ")
    gerek = tablo("Pilot · MÜŞTERİDEN GEREKENLER")
    # Müşteriden gerekenler üç sınıftır; sayfa hepsini sayar, hiçbirini sessizce kesmez (öz-denetim 23 Eyl 01:3x, Y5):
    #   erişim   · pilotun başlaması için gereken girdiler (liste olarak basılır)
    #   karşılık · fiyat bölümüne (§3) bağlı kalem: içeriği sayfaya girmez, "incelemede yazıya geçer" diye sayılır
    #   son gün  · girdiler için hafif son tarih (waxH48FI pro hamle 2): gün uydurulmaz, incelemede birlikte konur
    karsilik = [r for r in gerek if "§3" in r[0]]
    son_gun = [r for r in gerek if "son tarih" in katla(r[0]) and r not in karsilik]
    erisim = [r for r in gerek if r not in karsilik and r not in son_gun]
    if len(karsilik) > 1 or len(son_gun) > 1 or not erisim:
        raise OlcumDurdu("teklifin MÜŞTERİDEN GEREKENLER tablosu tanınan sınıflara ayrılmadı: %r" % [r[0][:40] for r in gerek])
    m = re.search(r"\| Recla'nın kanıtı \| ödeyen müşteri (\d+), vaka (\d+) \|", t)
    if not m:
        raise OlcumDurdu("teklifte 'Recla'nın kanıtı' satırı okunamadı")
    m2 = re.search(r"^# KARAR .*? (\d+) Eyl (\d{4}) (\d\d:\d\d)", t, re.M)
    if not m2:
        raise OlcumDurdu("teklif başlığında saat okunamadı")
    an = datetime.datetime.strptime("%s-09-%02d %s" % (m2.group(2), int(m2.group(1)), m2.group(3)), "%Y-%m-%d %H:%M")
    # DAHİL satırlarının sırası sayfadaki müşteri diline birebir eşlenir; sıra kayarsa DUR.
    BEKLENEN = ["cevap sayfası", "soru-cevap", "şema", "başlık ve açıklama", "hiyerarşi", "host",
                "Paylaşım görseli", "arama motoru panel", "yeniden sorulması", "8 satırlık özet"]
    if len(dahil) != len(BEKLENEN):
        raise OlcumDurdu("teklif DAHİL tablosu %d satır, beklenen %d. Eşleme güncellenmeli." % (len(dahil), len(BEKLENEN)))
    for i, (row, anahtar) in enumerate(zip(dahil, BEKLENEN)):
        if anahtar not in row[1]:
            raise OlcumDurdu("teklif DAHİL %d. satır '%s' içermiyor: %r" % (i + 1, anahtar, row[1][:60]))
    # Çalışma seçeneği SAYISI (fiyatları okunmaz, yalnız satır başı sayılır) ve "hedef tutmazsa kapsam genişlemez" kuralı (ADIM 8)
    secenek = len(re.findall(r"^\| \*\*Seçenek [A-Z]", t, re.M))
    genislemez = bool(re.search(r"tutmadıysa kapsam genişletilmez", t))
    # Öz-denetim 7. tur B3: teslim çizelgesi. "Sayaç bu 3 şey gelince başlar" yalnız metin onayı ilk dilimdeyse doğru.
    # Çizelgede onay sonraki dilimdeyse (müşteri incelemesi) sayaç erişim girdileriyle başlar, onay sonra istenir. [TÜRETİLDİ: çizelge]
    bol = re.search(r"^### Pilot · ADIM SIRASI ve TESLİM ÇİZELGESİ.*?$(.*?)(?=^### |^## |\Z)", t, re.M | re.S)
    cizelge = []
    for blok in re.split(r"\n\s*\n", bol.group(1) if bol else ""):
        sat = [l for l in blok.strip().splitlines() if l.startswith("|")]
        if sat and "Gün" in sat[0]:
            cizelge = [[h.strip() for h in l.strip().strip("|").split("|")] for l in sat[2:]]
    if not cizelge:
        raise OlcumDurdu("teklifte teslim çizelgesi (Gün sütunu) okunamadı")
    onay_dilim = [i for i, r in enumerate(cizelge) if len(r) > 2 and "(onay)" in r[2]]
    if len(onay_dilim) != 1:
        raise OlcumDurdu("teslim çizelgesinde metin onayı dilimi 1 değil (%d); sayaç cümlesi kurulamaz" % len(onay_dilim))
    onay_sonra = onay_dilim[0] > 0
    onay_kalem = [i for i, r in enumerate(erisim) if "onay" in katla(r[0])]
    if onay_sonra and onay_kalem != [len(erisim) - 1]:
        raise OlcumDurdu("metin onayı girdisi erişim listesinin son kalemi değil; 'ilk N'si gelince başlar' cümlesi yanlış olur")
    # Öz-denetim 7. tur B2: §4 sıra 3, incelemeden sonra AYNI GÜN giden özet; girdiler için hafif son tarih orada yazılır.
    ayni_gun = [l for l in t.splitlines() if l.startswith("|") and "Aynı gün" in l]
    if len(ayni_gun) != 1:
        raise OlcumDurdu("teklif §4'te 'Aynı gün' özet satırı 1 değil (%d); 8. satırın cümlesi kurulamaz" % len(ayni_gun))
    if son_gun and "hafif son tarih" not in ayni_gun[0]:
        raise OlcumDurdu("teklif §4: girdiler için hafif son tarih aynı gün özetinde değil; 8. satırın cümlesi yeniden yazılmalı")
    return {"dahil": dahil, "haric": haric, "gerek": gerek, "erisim": erisim, "karsilik": karsilik, "son_gun": son_gun,
            "odeyen": int(m.group(1)), "an": an,
            "secenek": secenek, "genislemez": genislemez, "onay_sonra": onay_sonra}

def telefon(c):
    """Telefon kaydı: yalnız KAPI için okunur (karar verenin adı sayfada 0 olmalı). Ad sayfaya girmez."""
    t = oku_metin(c["elle"] / "telefon-gorusmesi.md")
    m = re.search(r"\| Karar veren \| ([^(|]+)", t)
    ad = m.group(1).strip().split()[0] if m else None
    soz = re.search(r"\| Sorun \([^)]*\) \| \"([^\"]+)\"", t)
    return {"yasak_ad": ad, "soz": soz.group(1) if soz else None, "an": mtime(c["elle"] / "telefon-gorusmesi.md")}

def olgular(c):
    """İmza satırı OLGULAR.md'den: kurucu · e-posta · telefon. Kaynak sütunu boş ya da değer ████ ise DUR (OLGULAR kuralı)."""
    t = oku_metin(c["olgular"])
    out = {}
    for anahtar, ad in (("kurucu", "Kurucu"), ("eposta", "E-posta"), ("telefon", "Telefon")):
        m = re.search(r"^\| %s \| ([^|]+) \| ([^|]*) \|" % re.escape(ad), t, re.M)
        if not m:
            raise OlcumDurdu("OLGULAR.md içinde '%s' satırı yok; imza basılamaz" % ad)
        deger, kaynak = m.group(1).strip(), m.group(2).strip()
        if "████" in deger or not kaynak:
            raise OlcumDurdu("OLGULAR.md '%s' satırı doğrulanmamış (değer ████ ya da kaynak boş)" % ad)
        out[anahtar] = deger
    if not EPOSTA.fullmatch(out["eposta"]) or not TELEFON.fullmatch(out["telefon"]):
        raise OlcumDurdu("OLGULAR.md e-posta/telefon biçimi tanınmadı: %r %r" % (out["eposta"], out["telefon"]))
    return out

# Telefon sonrası özetin (waxH48FI) sekiz satır başlığı, sırasıyla. Kaynak dosyada sıra ya da sayı kayarsa DUR.
OZET_BASLIK = ["Neden konuştuk", "Sorun", "Bugünkü maliyeti", "İstenen sonuç", "\"Oldu\" ölçütünüz",
               "Sonraki adım", "Kim ne yapıyor", "Sonraki görüşme"]

def telefon_ozeti(c):
    """Görüşme sonrası özet (kurulum robotu, denetçiden geçmiş): e-posta sayfasının TEK içerik kaynağı.
    Robot görüşmeyi bilmez: ████ kaldıysa özet bitmemiştir, sayfa BASILMAZ."""
    p = c["skill"] / "musteri-ozet-telefon.md"
    t = re.sub(r"<!--.*?-->", "", oku_metin(p), flags=re.S)       # yorum = robota talimat; içerik değil
    if "████" in t:
        raise OlcumDurdu("telefon özetinde doldurulmamış yer (████) var; görüşmeyi yapan kişi doldurmadan mektup basılmaz")
    konu = re.search(r"^\*\*Konu:\*\* (.+)$", t, re.M)
    satir = re.findall(r"^(\d+)\. \*\*(.+?)\.\*\* (.+)$", t, re.M)
    par = re.search(r"^\*\*Diğer ilgililer için tek paragraf:\*\* (.+)$", t, re.M)
    if not (konu and par):
        raise OlcumDurdu("telefon özetinde Konu ya da iletilebilir paragraf satırı yok")
    if [int(no) for no, _, _ in satir] != list(range(1, 9)) or [b for _, b, _ in satir] != OZET_BASLIK:
        raise OlcumDurdu("telefon özeti 8 satırlık kalıpta değil (waxH48FI): %r" % [b for _, b, _ in satir])
    S = {i + 1: m for i, (_, _, m) in enumerate(satir)}
    # 1. satır: bağlam + müşterinin kendi cümlesi (tırnak içinde) · 4. satır: hedef sorunun müşteri dili
    m1 = re.fullmatch(r'(.+?: )"([^"]+)"( .+)', S[1])
    m4 = re.search(r'"([^"]+)" ve diğer (\d+) soru', S[4])
    m7 = re.fullmatch(r"Biz: (.+?)\. Siz: (.+?)\.", S[7])
    if not (m1 and m4 and m7):
        raise OlcumDurdu("telefon özetinin 1., 4. ya da 7. satırı beklenen biçimde değil; okuyucu güncellenmeli")
    # Motor sonuçları metinde "Claude 0/6" biçiminde: kayıtla karşılaştırmak için okunur (çelişirse DUR, bkz. topla)
    olcum = {ad_.lower(): (int(a), int(b)) for ad_, a, b in re.findall(r"(Claude|ChatGPT|Perplexity) (\d+)/(\d+)", S[2])}
    kosu = oku_metin(c["skill"] / "kosu.txt")
    dn = re.search(r"denetle: ozet ×(\d+) GEÇTİ", kosu)
    return {"yol": p, "an": mtime(p), "konu": konu.group(1).strip(), "satir": S, "paragraf": par.group(1).strip(),
            "baglam_on": m1.group(1), "soz": m1.group(2), "baglam_son": m1.group(3).strip(),
            "hedef_soz": m4.group(1), "diger": int(m4.group(2)), "recla_is": m7.group(1), "siz_is": m7.group(2),
            "olcum": olcum, "randevu_yok": S[8].startswith("Henüz bir randevu"),
            "denetim": int(dn.group(1)) if dn else None,
            "sayilar": re.findall(r"\d+", "\n".join(S.values()) + "\n" + konu.group(1))}

# ——— ders kimlikleri: ad + profesörün kendi sözü ————————————————————————————————————————
# Baloncuk "profesörün kendi talimatı"dır (12-MAGICIAN §5): söz ya dersin kartında ya dersin altyazısında BİREBİR geçer.
# 2. düzeltme turu (23 Eyl 05:0x, denetçi P1/P2): kimlikler3.js'teki sözlerin 7'si kaynakta birebir çıkmadı. c222SgTu'nun
# sözü hiçbir kaynakta yoktu (uydurma); zwJyUuIr ve UlyZHxIs parçalar birleştirilerek kurulmuştu; IcFneFCE, ormd8kWA ve
# tgbi10vb'de noktalama değişmişti. Kural artık HER söze uygulanır (ortak dosyadan gelen dahil): kaynakta birebir
# bulunmayan söz basılmaz, üretici DURUR. Katlanan yalnız biçimdir: büyük/küçük harf (kartlar vurgu için büyük harf
# kullanıyor), boşluk ve satır kırılması, tırnak işaretinin biçimi, markdown alıntı işareti ve kalın yazı.
# Aşağıdaki sözler ortak dosyadakinin YERİNE geçer (ortak dosya değiştirilmez); her biri aynı kapıdan geçer.
SOZ_YEREL = {
    # kimlikler3.js'te sözü olmayanlar
    "waxH48FI": "Your recap is not gratitude. Your recap is control. A good recap makes the next step inevitable.",
    "DruFs8PM": "This will give you proof of work.",
    "BitpU5y9": "But take any information that you get from these reports to then go back to your website and make those updates, those improvements to increase the indexing results of your website.",
    "scUvUjUp": "So we have to avoid a few mistakes that quietly kill visibility.",
    "mKtyYa7N": "Once this is done, what you can do as well is check the performance, not only for search, but also for AI.",
    "oAsDFGO7": "Outcome first, mechanism second, tool talk last, if ever.",
    "nbjnnQSi": "we also see an FAQ section with our 10 FAQs as we requested and collapsible.",
    # kimlikler3.js'teki söz kaynakta birebir yok: yerine kaynaktan seçildi (kart = BİREBİR ALINTILAR bölümü; altyazı = Masters)
    "c222SgTu": "Remember, the market is a bunch of people that have a desire, and then there's a bunch of businesses that sell to those people.",
    "zwJyUuIr": "If you mismatch, there's no connection. And if there's no connection, you can't lead them anywhere.",
    "UlyZHxIs": "You are a rising star. So you don't need to believe that you're inexperienced. You need to believe that you are just simply early.",
    "IcFneFCE": "What we did \u2192 What we learned \u2192 Next move",
    "ormd8kWA": "The auditor flags \u2022 the builder fixes \u2022 the auditor re-checks.",
    "tgbi10vb": "SEO makes you discoverable. AEO makes you answer-ready, GEO makes you citation-ready.",
}
# Kartı olmayan, kaynak özet dosyasından (Bilinc/kaynak/cheatsheet/) gelen dersler: (dosya, ders no, söz).
# Ad dosyadaki "Lesson N" başlığından okunur; söz dosyada BİREBİR aranır, yoksa DUR.
CS_EK = {
    "CS Sales L9": ("sales-calls.md", 9, "Deliver visible results. Send screenshots, analytics, real numbers."),
    "CS Sales L10": ("sales-calls.md", 10, "Results without presentation are invisible."),
}
CS_DOSYA_AD = {"sales-calls.md": "Sales Calls"}
CHEATSHEET = KOK / "Bilinc" / "kaynak" / "cheatsheet"
MASTERS = KOK / "Masters"
ALTYAZI = ("02-ALTYAZI.md", "02-ALTYAZI-ASR-SES.txt")
KAMPUS_AD = {"strategic-marketing": "Strategic Marketing", "ai-automation": "AI Automation"}
YASAK_KAYNAK = re.compile(r"\bTRW\b|real world|kampüs|kampus|campus|\bdojo\b|puzzle|bulmaca|\btate\b", re.I)

def soz_katla(s):
    """Birebir karşılaştırma için yalnız BİÇİM katlanır; sözcük ve noktalama olduğu gibi kalır."""
    s = str(s)
    for a, b in (("\u2019", "'"), ("\u2018", "'"), ("\u201c", '"'), ("\u201d", '"'), ("\u2423", "")):
        s = s.replace(a, b)
    s = re.sub(r"(?m)^[ \t]*>[ \t]?", " ", s).replace("**", "")
    return re.sub(r"\s+", " ", s).strip().casefold()

def ders_klasoru(kid, kart):
    """Dersin Masters klasörü, kartın başlığındaki yoldan: <kampüs>/Live-Captions&Screens/<Kampüs> › … › <ders adı>.
    Klasörün 00-DERS.md'si kimliği taşımıyorsa klasör o dersin değildir (None). Diskte tarama yok: yol başlıktan kurulur."""
    m = re.match(r"^# (.+?) · `%s` · ([^\n]+?) · [\d.,]+ sn\s*$" % re.escape(kid), kart.read_text(encoding="utf-8").split("\n", 1)[0])
    if not m:
        return None
    parca = [x.strip() for x in m.group(2).split("›")]
    parca[0] = KAMPUS_AD.get(parca[0], parca[0])
    d = MASTERS.joinpath(kart.parent.name, "Live-Captions&Screens", *parca, m.group(1).strip())
    dd = d / "00-DERS.md"
    return d if dd.is_file() and ("`%s`" % kid) in dd.read_text(encoding="utf-8", errors="ignore") else None

def soz_kaynagi(sozler, kart_metin):
    """{kimlik: söz} → {kimlik: 'kart' | altyazı dosyası}. Sözü kaynakta birebir olmayan kimlik varsa DUR."""
    kaynak = {kid: "kart" for kid, soz in sozler.items() if soz_katla(soz) in soz_katla(kart_metin[kid])}
    kalan = [kid for kid in sorted(sozler) if kid not in kaynak]
    for kid in kalan:
        d = ders_klasoru(kid, kart_yolu(kid))
        for f in ALTYAZI:
            if d and (d / f).is_file() and soz_katla(sozler[kid]) in soz_katla((d / f).read_text(encoding="utf-8", errors="ignore")):
                kaynak[kid] = f
                break
    yok = [kid for kid in kalan if kid not in kaynak]
    if yok:
        raise KapiKaldi("söz kaynakta birebir yok (kartta ve dersin altyazısında arandı): %s. Sayfa BASILMADI."
                        % "; ".join("%s %r" % (kid, sozler[kid][:70]) for kid in yok))
    return kaynak

def kart_adi(kid, metin):
    """Dersin adı kartın başlığından (kimlikler3.js'teki adlar kart başlığından sapıyordu, denetçi P3)."""
    m = re.match(r"^# (.+?) · `%s` · ([^›\n]+?)\s*(?:›|·|$)" % re.escape(kid), metin)
    if not m:
        raise KapiKaldi("kart başlığı okunamadı: %s" % kid)
    kampus = m.group(2).strip()
    return "%s · %s" % (m.group(1).strip(), KAMPUS_AD.get(kampus, kampus))

def cs_sozu(x):
    """Kaynak özet dersi: ad 'Lesson N' başlığından, söz dosyada birebir."""
    dosya, no, soz = CS_EK[x]
    metin = oku_metin(CHEATSHEET / dosya)
    m = re.search(r"^Lesson %d\n([^\n]+)$" % no, metin, re.M)
    if not m:
        raise KapiKaldi("kaynak özetinde 'Lesson %d' başlığı yok: %s" % (no, dosya))
    if soz_katla(soz) not in soz_katla(metin):
        raise KapiKaldi("seçilen söz kaynak özetinde birebir yok: %s" % x)
    return "%s · Lesson %d · %s · Strategic Marketing" % (CS_DOSYA_AD[dosya], no, m.group(1).split(" - ")[0].strip()), soz

def kimlik_js():
    s = (BASE / "kimlikler3.js").read_text(encoding="utf-8")
    a = s.index("window.RC_KIMLIK =") + len("window.RC_KIMLIK =")
    b = s.index("};", a) + 1
    a2 = s.index("window.RC_SOZ =") + len("window.RC_SOZ =")
    b2 = s.index("};", a2) + 1
    davranis = s[s.index("(function(){", b2):]
    return json.loads(s[a:b]), json.loads(s[a2:b2]), davranis

# Çip davranışı ortak dosyadan (kimlikler3.js, F7'nin) okunur, dosya DEĞİŞTİRİLMEZ. Bu sayfalarda tek yerel uyarlama:
# erişilebilir ad görünen kimliği de içerir (WCAG 2.5.3 "Label in Name"; öz-denetim 23 Eyl 01:3x Y8, Lighthouse
# label-content-name-mismatch 5/5). Ortak kod değişir de kalıp bulunamazsa DUR: uyarlama sessizce düşmesin.
_ARIA_ESKI = 'el.setAttribute("aria-label",bul(M,id));'
_ARIA_YENI = 'el.setAttribute("aria-label",id+" · "+bul(M,id));'
def cip_davranisi():
    d = kimlik_js()[2]
    if _ARIA_YENI in d:
        return d
    if d.count(_ARIA_ESKI) != 1:
        raise OlcumDurdu("kimlikler3.js çip davranışında aria-label kalıbı bulunamadı; erişilebilir ad uyarlaması güncellenmeli")
    return d.replace(_ARIA_ESKI, _ARIA_YENI)

def kart_yolu(kid):
    yol = list(KARTLAR.glob("*/%s.md" % kid))
    return yol[0] if yol else None

def ders_sozlugu(kullanilan):
    """Sayfada geçen her kart kimliği: kartı diskte olmalı. Ad kartın başlığından; söz yerel seçimden, yoksa ortak
    dosyadan; hangisinden gelirse gelsin kartta ya da dersin altyazısında birebir (soz_kaynagi). Üçüncü değer: sözün kaynağı."""
    _, Z, _ = kimlik_js()
    ad, soz, metin = {}, {}, {}
    for kid in sorted(kullanilan):
        kart = kart_yolu(kid)
        if not kart:
            raise KapiKaldi("ölü çip: %s için kart dosyası yok (Bilinc/kartlar/*/%s.md)" % (kid, kid))
        metin[kid] = kart.read_text(encoding="utf-8")
        ad[kid] = kart_adi(kid, metin[kid])
        if SOZ_YEREL.get(kid) or Z.get(kid):
            soz[kid] = SOZ_YEREL.get(kid) or Z[kid]
        if YASAK_KAYNAK.search(ad[kid]) or YASAK_KAYNAK.search(soz.get(kid, "")):
            raise KapiKaldi("kaynağın özel adı sızıyor: %s" % kid)
    return ad, soz, soz_kaynagi(soz, metin)

# ——— ortak görünüm: YALNIZ OKUNUR ————————————————————————————————————————————————————————
def isaret():
    """Landing'deki wordmark bloğu, kur_ortak.py kaynağından metin olarak (içe aktarılmadan)."""
    s = (BASE / "kur_ortak.py").read_text(encoding="utf-8")
    m1 = re.search(r"^ISARET='([^']+)'", s, re.M)
    m2 = re.search(r"^def ust\(m\): return '([^']+)'\+ISARET\+'([^']+)'", s, re.M)
    if not (m1 and m2):
        raise OlcumDurdu("wordmark kur_ortak.py içinde bulunamadı; tek marka kapısı kurulamaz")
    return m2.group(1) + m1.group(1) + m2.group(2)

# 2. düzeltme turu (denetçi P3): landing'in alt satırı "Strategic Marketing · Reader Claude". Bu sayfalarda Claude ölçülen
# motordur ("Claude 0/6") ve LjQsq9C8 yapım aracının adını müşteri sayfasından siler. İşaret (üçgen) ve ad ("Recla") landing'le
# birebir kalır (tek marka); yalnız alt satır, kaynağın serbest bıraktığı iki alan adıyla basılır. Ortak dosya değişmez (F7'ye not).
ALT_MUSTERI = "Strategic Marketing · AI Automation"
ALT_YASAK = ("claude", "reader", "gpt", "openai", "anthropic", "vercel")
def isaret_musteri():
    s = isaret()
    m = re.search(r'<div class="alt">([^<]*)</div>', s)
    if not m or '<div class="marka">Recla</div>' not in s:
        raise OlcumDurdu("landing işaretinde ad ya da alt satır bulunamadı; müşteri işareti kurulamaz")
    return s.replace(m.group(0), '<div class="alt">%s</div>' % ALT_MUSTERI, 1)

CSS_ORTAK = (BASE / "ortak.css").read_text(encoding="utf-8")
HAREKET = (BASE / "hareket.js").read_text(encoding="utf-8")
JS_ISARET = '<script>document.documentElement.className+=" js"</script>'
# Canlılık, ölçülebilir kadarı: sayfa açıkken dakikada bir kendi adresini ister; basım damgası değiştiyse haber verir.
# Ağ hatası sessiz geçer (sayfa zaten tam), sekme gizliyken istek yok. Satır satır canlı akış: inşa ediliyor (sayfada yazılı).
JS_YENI = """(function(){
  var t=document.querySelector("time[data-basim]"); if(!t||!window.fetch) return;
  var ben=t.getAttribute("data-basim"), iv;
  function bak(){
    if(document.hidden) return;
    fetch(location.pathname,{cache:"no-store"}).then(function(r){ return r.ok?r.text():""; }).then(function(s){
      var m=/data-basim="(\\d+)"/.exec(s);
      if(m&&m[1]!==ben){ var n=document.getElementById("m-yeni"); if(n){ n.hidden=false; } clearInterval(iv); }
    }).catch(function(){});
  }
  iv=setInterval(bak,60000);
})();"""

CSS_EK = """
.sayfa{padding-top:30px}
.ust{margin-bottom:18px}
.m-bant{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:13.5px;color:var(--soluk);margin:0 0 14px}
.m-yol{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 26px;padding:0;list-style:none}
.m-yol a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:99px;background:var(--cip);font-size:14px;font-weight:600;text-decoration:none;color:var(--murekkep)}
.m-yol a[aria-current="page"]{background:var(--pill);color:var(--pill-yazi)}
.m-yol a:focus-visible,a.m-kart:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-hero{padding-bottom:28px}
.m-hero h1{margin-bottom:14px}
.m-hero .alt{font-size:17px;line-height:1.55;max-width:60ch}
.m-hero .alt + .alt{margin-top:10px}
.m-asama{list-style:none;margin:20px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.m-asama li{background:var(--kart);border-radius:18px;padding:12px;box-shadow:var(--golge);min-width:0}
.m-asama .cizgi{display:block;height:6px;border-radius:99px;background:var(--cip);margin-bottom:10px;overflow:hidden}
.m-asama .cizgi i{display:block;height:100%;background:var(--vurgu);width:0}
.m-asama li.bitti .cizgi i{width:100%}
.m-asama li.simdi{outline:2px dashed var(--vurgu);outline-offset:-2px}
.m-asama b{display:block;font-size:14.5px;line-height:1.3}
.m-asama small{display:block;font-size:12.5px;line-height:1.35;color:var(--soluk);margin-top:3px}
.m-sayilar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
@media (min-width:600px){.m-sayilar{grid-template-columns:repeat(4,minmax(0,1fr))}}
.m-sayi{background:var(--kart);border-radius:18px;padding:14px;box-shadow:var(--golge);min-width:0}
.m-sayi b{display:block;font-size:clamp(28px,8vw,38px);line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.m-sayi span{display:block;font-size:13.5px;color:var(--soluk);margin-top:6px;line-height:1.35}
.m-sayi.sifir b{color:var(--vurgu-metin)}
.m-matris{width:100%;border-collapse:collapse;table-layout:fixed;font-size:14.5px;margin-top:14px;font-variant-numeric:tabular-nums}
.m-matris th,.m-matris td{padding:10px 6px;border-top:1px solid var(--cizgi);text-align:left;vertical-align:middle;overflow-wrap:anywhere}
.m-matris thead th{border-top:0;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--soluk);font-weight:600;vertical-align:bottom}
.m-matris thead th small{display:block;text-transform:none;letter-spacing:0;font-weight:500}
.m-matris td.h,.m-matris th.h{text-align:center}
.m-matris thead th.h{text-transform:none;letter-spacing:0;font-size:12.5px;color:var(--murekkep);overflow-wrap:normal}
.m-hucre{display:inline-block;font-size:12px;font-weight:600;border-radius:6px;padding:3px 7px;white-space:nowrap}
.m-hucre.yok{color:var(--vurgu-metin);background:var(--vurgu-acik)}
.m-hucre.var{color:var(--iyi);border:1px solid var(--iyi)}
.m-hucre.bekliyor{color:var(--soluk);background:var(--cip)}
@media (max-width:420px){.m-matris{font-size:13px}.m-matris th,.m-matris td{padding:8px 3px}.m-hucre{font-size:11px;padding:2px 5px}.m-matris thead th{font-size:11px}}
.m-not{font-size:13.5px;line-height:1.5;color:var(--soluk);margin-top:10px}
.m-noktalar{display:block;width:100%;max-width:520px;height:auto;margin:16px auto 0}
.m-noktalar circle{fill:var(--cip2);stroke:var(--soluk);stroke-width:.6}
.m-noktalar circle.r{fill:var(--vurgu);stroke:none}
.m-noktalar circle.bos{fill:none;stroke:var(--vurgu-metin);stroke-width:1.4;stroke-dasharray:2 2}
.m-noktalar text{font-family:var(--sans);font-size:11px;fill:var(--murekkep)}
html.js .acil:not(.goruldu) .m-noktalar circle{opacity:0}
html.js .acil.goruldu .m-noktalar circle{transition:opacity .35s ease-out;transition-delay:calc(var(--i,0)*4ms)}
.m-lejant{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13.5px;color:var(--soluk);margin-top:10px;justify-content:center}
.m-lejant i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;background:var(--cip2);border:1px solid var(--soluk)}
.m-lejant i.r{background:var(--vurgu);border:0}
.m-lejant i.bos{background:transparent;border:1.4px dashed var(--vurgu-metin)}
.m-cubuklar{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}
.m-cubuklar li{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) 3.2em;gap:10px;align-items:center;font-size:14.5px}
.m-cubuklar .ad{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m-cubuklar .cubuk{display:block;height:12px;border-radius:99px;background:var(--cip);overflow:hidden}
.m-cubuklar .cubuk i{display:block;height:100%;border-radius:99px;background:var(--murekkep);width:var(--w)}
.m-cubuklar b{text-align:right;font-variant-numeric:tabular-nums;font-size:14px}
.m-cubuklar li.siz{font-weight:700}
.m-cubuklar li.siz .cubuk{outline:1.5px dashed var(--vurgu-metin);outline-offset:1px}
.m-cubuklar li.siz b{color:var(--vurgu-metin)}
html.js .acil:not(.goruldu) .m-cubuklar .cubuk i{width:0}
html.js .acil.goruldu .m-cubuklar .cubuk i{transition:width .9s cubic-bezier(.32,.72,.33,1)}
.m-bulgular{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}
.m-bulgu{background:var(--kart);border-radius:18px;padding:14px;box-shadow:var(--golge);min-width:0}
.m-bulgu b{display:block;font-size:26px;line-height:1.1;font-weight:700;color:var(--vurgu-metin);font-variant-numeric:tabular-nums}
.m-bulgu h3{font-size:15px;font-weight:600;margin:6px 0 4px;font-family:var(--sans)}
.m-bulgu p{font-size:14px;line-height:1.45;color:var(--soluk)}
@media (max-width:380px){.m-bulgular{grid-template-columns:1fr}}
.m-kartlar{display:grid;gap:12px;margin-top:16px}
@media (min-width:640px){.m-kartlar{grid-template-columns:repeat(2,minmax(0,1fr))}}
a.m-kart{display:block;background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge);text-decoration:none;color:var(--murekkep)}
a.m-kart .no{font-family:var(--mono);font-size:12px;color:var(--vurgu-metin)}
a.m-kart b{display:block;font-size:30px;line-height:1.1;margin:6px 0 4px;font-variant-numeric:tabular-nums}
a.m-kart h3{font-family:var(--sans);font-size:16.5px;font-weight:600}
a.m-kart p{font-size:14.5px;color:var(--soluk);margin-top:4px}
a.m-kart .git{display:block;margin-top:10px;font-size:14px;font-weight:600}
.m-uc{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
.m-uc li{display:grid;grid-template-columns:7.2em minmax(0,1fr);gap:12px;align-items:start;background:var(--kart);border-radius:18px;padding:12px 14px;box-shadow:var(--golge)}
.m-uc li > span{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--soluk);padding-top:3px}
.m-uc li p{font-size:15.5px;line-height:1.5}
@media (max-width:400px){.m-uc li{grid-template-columns:1fr;gap:2px}}
.m-sekiz{margin:0;padding-left:22px;display:grid;gap:10px;font-size:15.5px;line-height:1.55}
.m-sekiz b{font-weight:600}
q.musteri{font-style:italic;quotes:"\\201C" "\\201D"}
.m-adimlar{display:grid;gap:12px;margin-top:14px}
.m-adim{background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge)}
.m-adim .ust-satir{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin-bottom:8px}
.m-adim .no{font-family:var(--serif);font-size:26px;line-height:1;color:var(--vurgu-metin);font-weight:700}
.m-adim h3{font-family:var(--sans);font-size:17px;font-weight:600}
.m-adim .rozetli{margin-left:auto}
.m-adim.bitti{outline:2px solid var(--iyi);outline-offset:-2px}
.m-adim.simdi{outline:2px dashed var(--vurgu);outline-offset:-2px}
.m-liste{list-style:none;padding:0;margin:10px 0 0;display:grid;gap:9px}
.m-liste li{padding-left:18px;position:relative;font-size:15.5px;line-height:1.5}
.m-liste li::before{content:"";position:absolute;left:0;top:.6em;width:7px;height:7px;border-radius:50%;background:var(--vurgu)}
.m-liste.soluk li::before{background:var(--soluk)}
.m-evre{font-family:var(--sans);font-size:15px;font-weight:700;margin:18px 0 2px;color:var(--vurgu-metin)}
.m-evre:first-of-type{margin-top:6px}
.m-evre-ac{font-size:14.5px;line-height:1.45;color:var(--soluk);margin:0}
.sema.m-merdiven{aspect-ratio:360/170;max-width:440px}
.sema.m-merdiven text.not{font-size:12px}
.sema.m-merdiven .basamak{fill:var(--kart);stroke:var(--murekkep);stroke-width:1.5}
.sema.m-merdiven .basamak.bitti{fill:var(--vurgu-acik);stroke:var(--vurgu);stroke-width:2}
.sema.m-merdiven .basamak.simdi{stroke:var(--vurgu);stroke-dasharray:5 4}
.m-akis .kosu-liste li{grid-template-columns:auto auto minmax(0,1fr)}
.m-akis .m-olcu{grid-column:1/-1;font-size:13px;color:var(--soluk);font-variant-numeric:tabular-nums}
.m-akis .maliyet{color:var(--murekkep)}
.m-akis .m-kler{grid-column:1/-1}
.hukum.h-suruyor{color:var(--vurgu-metin);border:1px solid var(--vurgu-metin);position:relative;padding-left:16px}
.hukum.h-suruyor::before{content:"";position:absolute;left:5px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:var(--vurgu)}
@media (prefers-reduced-motion:no-preference){.hukum.h-suruyor::before{animation:m-nabiz 1.6s ease-in-out infinite}}
@keyframes m-nabiz{0%,100%{opacity:1}50%{opacity:.25}}
.m-dagilim{display:flex;height:12px;border-radius:99px;overflow:hidden;margin:12px 0 8px;background:var(--cip)}
.m-dagilim i{display:block;height:100%}
.m-dagilim .d-aligned{background:var(--iyi)}
.m-dagilim .d-drifted{background:var(--vurgu-metin)}
.m-dagilim .d-incomplete{background:var(--soluk)}
.m-dagilim .d-suruyor{background:var(--vurgu)}
.m-son{text-align:center;padding-block:34px 8px}
.m-son p{font-size:15.5px;color:var(--soluk);margin-bottom:14px}
.m-son .pill{width:100%;max-width:520px}
.m-imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:28px;line-height:1.6}
.m-yeni{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;background:var(--vurgu-acik);color:var(--murekkep);border-radius:14px;padding:6px 14px;margin:0 0 14px;font-size:14.5px}
.m-yeni[hidden]{display:none}
a.m-yenile{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--vurgu-metin)}
.m-sayilar.uc{grid-template-columns:repeat(3,minmax(0,1fr))}
.m-sayilar.uc .m-sayi span{font-size:12.5px}
.m-zarf{display:grid;gap:6px;margin:18px 0 0;font-size:14.5px;line-height:1.45}
.m-zarf div{display:grid;grid-template-columns:5.4em minmax(0,1fr);gap:10px}
.m-zarf dt{color:var(--soluk);font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;padding-top:2px}
.m-zarf dd{margin:0}
.m-mektup{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:26px 20px 24px;position:relative;overflow:hidden}
.m-mektup::before{content:"";position:absolute;left:0;right:0;top:0;height:6px;background:repeating-linear-gradient(115deg,var(--vurgu) 0 14px,transparent 14px 22px,var(--murekkep) 22px 36px,transparent 36px 44px);opacity:.85}
.m-hitap{font-family:var(--serif);font-size:19px;font-weight:600;margin-bottom:4px}
.m-giris{font-size:15.5px;color:var(--soluk);margin-bottom:18px}
.m-satirlar{list-style:none;margin:0;padding:0;display:grid;gap:18px}
.m-satirlar li{display:grid;grid-template-columns:1.7em minmax(0,1fr);gap:10px;align-items:start}
.m-satirlar .no{font-family:var(--serif);font-weight:700;font-size:22px;line-height:1.05;color:var(--vurgu-metin);text-align:right;font-variant-numeric:tabular-nums}
.m-satirlar b{display:block;font-size:16px;font-weight:700;color:var(--murekkep);margin-bottom:2px}
.m-satirlar p{font-size:16px;line-height:1.55}
.m-ilet{margin-top:24px;background:var(--cip);border-radius:0 18px 18px 0;padding:14px 16px 16px;border-left:4px solid var(--vurgu)}
.m-ilet-ust{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin-bottom:8px}
.m-ilet-ust b{font-size:14px;font-weight:600}
#m-ilet-metin{font-family:var(--serif);font-size:17px;line-height:1.55;font-weight:500}
button.m-kopyala{min-height:44px;padding:0 16px;border-radius:99px;border:1.5px solid var(--murekkep);background:transparent;color:var(--murekkep);font:600 14px var(--sans);cursor:pointer}
button.m-kopyala:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.m-kapanis{margin-top:22px;font-size:16px;line-height:1.55}
.m-acik{margin-top:22px;padding:12px 14px;border-radius:14px;background:var(--vurgu-acik);color:var(--murekkep);font-size:15px;line-height:1.55}
.m-acik b{font-weight:700}
.m-imzali{margin-top:22px;padding-top:14px;border-top:1px solid var(--cizgi);display:grid;gap:2px;font-size:14.5px;color:var(--soluk)}
.m-imzali b{font-family:var(--serif);font-size:19px;color:var(--murekkep);font-weight:600}
"""

# ——— sayfa iskeleti ——————————————————————————————————————————————————————————————————————
# Menü sırası = müşterinin yolculuğu [PROJE kararı; kartlarda sıra kuralı yok, öz-denetim 7. tur (d)]. E-posta yalnız
# /e-posta linkini taşır; müşteri ilk bu sayfaya iner, bu yüzden menüde ilk sırada. Kartların verdiği: portal tek yer,
# müşteriye özel tek link (01M0NN6T75ASMN56TZDXAKKQAB) ve özet = kontrol (waxH48FI). Etiketler sayfanın kendi üst
# etiketiyle aynı: "Bugün ölçülen" (eski "Müşteri özeti" Recla'nın dosya adıydı, "Görüşme özeti" ile ikizleşiyordu).
YOLLAR = [("e-posta", "/e-posta", "Görüşme özeti"), ("index", "", "Durum"), ("musteri-ozet", "/musteri-ozet", "Bugün ölçülen"),
          ("next-steps", "/next-steps", "Sonraki adımlar"), ("working-robots", "/working-robots", "Çalışan robotlar")]

def k(*ids):
    return " ".join('<code class="k">%s</code>' % i for i in ids)

class Sayfa:
    def __init__(self, slug, c, N):
        self.slug, self.c, self.N = slug, c, N
    def yol(self, anahtar):
        return "/%s%s" % (self.slug, dict((a, b) for a, b, _ in YOLLAR)[anahtar])

def iskelet(S, anahtar, title, desc, govde, cta_metin, an_metin, ders_ad, ders_soz, ek_js="", og=None):
    c = S.c
    url = "https://recla.app" + S.yol(anahtar)
    og = og or {}
    ld = {"@context": "https://schema.org", "@type": "WebPage", "url": url, "name": title, "inLanguage": "tr",
          "isPartOf": {"@id": "https://recla.app/#site"},
          "about": {"@type": "Organization", "name": c["ad"], "url": "https://www." + c["alan_adi"]}}
    ldj = json.dumps(ld, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    nav = '<nav aria-label="%s sayfaları"><ul class="m-yol">' % c["ad"] + "".join(
        '<li><a href="%s"%s>%s</a></li>' % (S.yol(a), ' aria-current="page"' if a == anahtar else "", ad)
        for a, _, ad in YOLLAR) + "</ul></nav>"
    return ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">'
        # Paylaşım önizlemesi: okur linki telefonda açar, sayfadan ÖNCE bu kartı görür (öz-denetim 9. tur). Landing'in genel kapağı
        # başka ürünü "sen" diliyle satıyordu (zwJyUuIr uyuşmazlık); kart ve metinler müşteriye özel, "siz" dilinde, kapıda ölçülür.
        '<meta property="og:type" content="website"><meta property="og:url" content="' + url + '"><meta property="og:site_name" content="Recla">'
        '<meta property="og:title" content="' + html.escape(og.get("title", title)) + '">'
        '<meta property="og:description" content="' + html.escape(og.get("desc", desc)) + '">'
        '<meta property="og:image" content="' + html.escape(og.get("image", "")) + '"><meta property="og:image:width" content="%d">' % OG_EN
        + '<meta property="og:image:height" content="%d">' % OG_BOY
        + '<meta property="og:image:alt" content="' + html.escape(og.get("alt", "")) + '"><meta property="og:locale" content="tr_TR">'
        '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + html.escape(og.get("image", "")) + '">'
        '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
        '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
        '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
        '<title>' + title + '</title>\n<meta name="description" content="' + html.escape(desc) + '">\n'
        '<style>:root{color-scheme:light dark}html,body{margin:0}[hidden]{display:none!important}\n'
        + CSS_ORTAK + CSS_EK + '</style>\n' + JS_ISARET + '\n'
        '<script type="application/ld+json">' + ldj + '</script>\n</head><body>'
        '<main class="sayfa">' + isaret_musteri() + '<p class="m-bant">' + an_metin + '</p>'
        + '<p class="m-yeni" id="m-yeni" role="status" hidden>Bu sayfanın yeni bir basımı var. <a class="m-yenile" href="">Yenileyin</a></p>'
        + nav + govde
        + '<p class="m-imza">' + (("Bu sayfa yalnız %s için hazırlandı; arama motorlarına kapalıdır ve başka bir sayfadan bağlantı almaz. "
                                   "Küçük koda dokununca dersin adı açılır; talimatı kayıtlı derslerde ikinci dokunuş profesörün kendi talimatını açar." % c["ad"])
                                  if anahtar in ("index", "e-posta") else
                                  "Yalnız %s için; arama motorlarına kapalı. Koda dokununca dersin adı açılır; talimatı kayıtlı derslerde ikinci dokunuş talimatı açar." % c["ad"])
        + " " + k("SJ9l98kf", "LjQsq9C8") + "</p>"
        + "</main>"
        + '<div class="alt-cubuk"><a class="pill" href="' + c["randevu"] + '">' + cta_metin + "</a></div>"
        + "<script>\nwindow.RC_KIMLIK=" + json.dumps(ders_ad, ensure_ascii=False) + ";\nwindow.RC_SOZ="
        + json.dumps(ders_soz, ensure_ascii=False) + ";\n" + cip_davranisi() + "\n</script>\n"
        + "<script>\n" + HAREKET + "\n</script>\n<script>\n" + JS_YENI + "\n</script>\n"
        + (("<script>\n" + ek_js + "\n</script>\n") if ek_js else "") + "</body></html>\n")

# ——— bağlantı önizlemesi: müşteriye özel kart (og:image) ——————————————————————————————————————————
# Öz-denetim 9. tur (e): okur linki telefonda açar; ilk üç saniye sayfa değil önizleme kartıdır. Kart mektubun ilk ekranından
# kurulur (h1 + ölçülen oranlar, sayfadakiyle birebir) ve landing paletiyle (ortak.css, yalnız okunur) basılır. Ölçü 1200×630
# (TBhS34km). Başlık en çok 60, açıklama en çok 160 karakter (TBhS34km: 50-60 · 150-160; önizleme bu sınırın ötesini keser).
OG_EN, OG_BOY = 1200, 630
OG_DOSYA = "og.png"
OG_ANAHTAR = "recla-kart"                    # PNG tEXt anahtarı: görseli basan kart HTML'inin sha256 özeti
PNG_IMZA = b"\x89PNG\r\n\x1a\n"
CSS_KART = """
html,body{width:1200px;height:630px;overflow:hidden}
.og{width:1200px;height:630px;padding:58px 72px 64px;display:flex;flex-direction:column;background:var(--zemin)}
.og-ust{display:flex;align-items:center;justify-content:space-between;gap:24px}
.og .ust{margin:0;gap:16px}
.og .ust svg{width:30px;height:44px}
.og .ust .marka{font-size:34px}
.og .ust .alt{font-size:18px}
.og-etiket{font:600 22px/1 var(--sans);background:var(--pill);color:var(--pill-yazi);border-radius:99px;padding:15px 24px;white-space:nowrap}
.og-govde{flex:1;display:flex;flex-direction:column;justify-content:flex-end}
.og .gozetim{font-size:17px;margin-bottom:16px}
.og h1{font-size:58px;line-height:1.1;max-width:1040px}
.og-sayilar{display:flex;gap:18px;margin-top:38px}
.og-sayi{background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:20px 26px 18px;min-width:290px}
.og-sayi b{display:block;font-size:64px;line-height:1;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.og-sayi.sifir b{color:var(--vurgu-metin)}
.og-sayi span{display:block;font-size:19px;line-height:1.3;color:var(--soluk);margin-top:10px}
"""

def kart_ogeleri(govde):
    """Mektubun ilk ekranı: çerçeve etiketi, h1 ve motor kutuları (ölçülen oran). Kart bunları yeniden yazmaz, sayfadan alır."""
    hero = re.search(r'<section class="m-hero bolum">(.*?)</section>', govde, re.S)
    g = re.search(r'<span class="gozetim" data-giris="1">([^<]*)</span>', hero.group(1)) if hero else None
    h1 = re.search(r'<h1 data-giris="2">(.*?)</h1>', hero.group(1), re.S) if hero else None
    kutu = re.findall(r'<div class="m-sayi( sifir)?"><b>(\d+)/(\d+)</b><span>([^<]+) cevabında [^<]+</span></div>', hero.group(1)) if hero else []
    if not (g and h1 and kutu):
        raise OlcumDurdu("mektubun ilk ekranında çerçeve, h1 ya da ölçülen motor kutusu bulunamadı; önizleme kartı kurulamaz")
    return g.group(1), h1.group(1), [(int(a), int(b), m, bool(s)) for s, a, b, m in kutu]

def onizleme_karti(c, oge):
    cerceve, h1, kutu = oge
    return ('<!doctype html><html lang="tr" data-theme="light"><head><meta charset="utf-8">'
            '<style>:root{color-scheme:light}html,body{margin:0}\n' + CSS_ORTAK + CSS_KART + '</style></head><body>'
            '<div class="og"><div class="og-ust">' + isaret_musteri() + '<span class="og-etiket">%s için hazırlandı</span></div>' % c["ad"]
            + '<div class="og-govde"><span class="gozetim">%s</span><h1>%s</h1><div class="og-sayilar">' % (cerceve, h1)
            + "".join('<div class="og-sayi%s"><b>%d/%d</b><span>%s cevabında %s</span></div>' % (" sifir" if s else "", a, b, m, c["ad"])
                      for a, b, m, s in kutu)
            + "</div></div></div></body></html>\n")

def og_metinleri(S, v, oge):
    """Beş sayfanın önizleme başlığı ve açıklaması: müşteriye özel, "siz" dilinde, her sayı N() ile (kapı ölçer)."""
    N, c, e = S.N, v["c"], v["elle"]
    n = len(e["sorgular"])
    _, h1, kutu = oge
    H = "%s için hazırlandı" % c["ad"]
    olcum = ", ".join("%s %s/%s" % (m, N(a), N(b)) for a, b, m, _ in kutu)
    hic = kacinda(N, n - max(a for a, _, _, _ in kutu), n)
    metin = {
        "index": ("Yapay zekâ görünürlüğü durumu · " + H,
                  "Hizmetlerinizi soran %s yapay zekâ sorusunun %s %s sayılmıyor: %s. Durum ve onayınızı bekleyen pilot tek ekranda."
                  % (N.soz(n), hic, c["ad"], olcum)),
        "e-posta": ("Görüşme özeti ve sonraki adım · " + H,
                    "Telefon görüşmesinin özeti: %s hizmet sorusunun %s %s sayılmıyor (%s). Sonraki adım ve sizden gerekenler."
                    % (N.soz(n), hic, c["ad"], olcum)),
        "musteri-ozet": ("Bugün ölçülen, motor motor · " + H,
                         "Claude'un ilk ölçümünde aramada dönen %s kaynak sayfanın %s'%s sizin. Yerinize sayılan firmalar ve sitenizde ölçülen bulgular."
                         % (N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"]))),
        "next-steps": ("Sonraki adım: pilot ve otorite · " + H,
                       "Teşhis bitti. Pilot yazılı onayınızla başlar: %s soru için %s cevap sayfası. Otorite pilot sonucuna bağlı. Sizden gerekenler burada."
                       % (N.soz(n), N.soz(v["pilot_sayfa"]))),
        "working-robots": ("Çalışan robotların kayıt akışı · " + H,
                           "Sizin için koşan robotların %s gerçek kaydı: saat, iş, süre, sonuç. Saptığı ve eksik kalan yerler de dahil, ayıklanmadan."
                           % N(len(akis_satirlari(S, v)))),
    }
    alt = "%s. %s %s." % (H, html.unescape(h1), "; ".join("%s cevabında %s %s/%s" % (m, c["ad"], N(a), N(b)) for a, b, m, _ in kutu))
    return metin, alt

def png_bilgi(veri):
    """(en, boy, {tEXt anahtarı: değer}); PNG değilse ValueError."""
    if veri[:8] != PNG_IMZA:
        raise ValueError("PNG imzası yok")
    i, en, boy, metin = 8, None, None, {}
    while i + 8 <= len(veri):
        uz, tur = struct.unpack(">I4s", veri[i:i + 8])
        govde = veri[i + 8:i + 8 + uz]
        if tur == b"IHDR":
            en, boy = struct.unpack(">II", govde[:8])
        elif tur == b"tEXt":
            a, _, d = govde.partition(b"\0")
            metin[a.decode("latin-1")] = d.decode("latin-1")
        elif tur == b"IEND":
            break
        i += 12 + uz
    return en, boy, metin

def png_metin_ekle(veri, anahtar, deger):
    """IEND'den önce bir tEXt parçası (CRC'li). Görselin hangi karttan basıldığını görselin kendisi taşır."""
    i = veri.rfind(b"IEND") - 4
    if veri[:8] != PNG_IMZA or i < 8:
        raise KapiKaldi("önizleme görseli PNG değil; özet yazılamadı")
    g = anahtar.encode("latin-1") + b"\0" + deger.encode("latin-1")
    return veri[:i] + struct.pack(">I", len(g)) + b"tEXt" + g + struct.pack(">I", zlib.crc32(b"tEXt" + g) & 0xFFFFFFFF) + veri[i:]

def krom_yolu():
    y = os.environ.get("RECLA_KROM")
    if y and pathlib.Path(y).is_file():
        return y
    ev = pathlib.Path.home()
    aday = [p for d in ("Library/Caches/ms-playwright", ".cache/ms-playwright")
            for p in ev.glob(d + "/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell")]
    aday.sort(key=lambda p: int(re.sub(r"\D", "", p.parts[-3]) or 0))
    if aday:
        return str(aday[-1])
    y = shutil.which("chrome-headless-shell")
    if not y:
        raise KapiKaldi("önizleme görseli basılamadı: başsız tarayıcı bulunamadı (RECLA_KROM ile yol verin). Sayfa BASILMADI.")
    return y

def png_kapisi(yol, sha):
    """Görsel var, 1200×630 ve bugünkü karttan basılmış (tEXt özeti = kartın sha256'sı). Elle konmuş ya da bayat görsel DUR."""
    yol = pathlib.Path(yol)
    if not yol.is_file():
        raise KapiKaldi("önizleme görseli yok: %s" % yol.name)
    try:
        en, boy, metin = png_bilgi(yol.read_bytes())
    except (ValueError, struct.error):
        raise KapiKaldi("önizleme görseli PNG değil: %s" % yol.name)
    if (en, boy) != (OG_EN, OG_BOY):
        raise KapiKaldi("önizleme görseli %s×%s, %d×%d değil" % (en, boy, OG_EN, OG_BOY))
    if metin.get(OG_ANAHTAR) != sha:
        raise KapiKaldi("önizleme görseli bayat: bugünkü karttan basılmamış (özet %s, beklenen %s)" % ((metin.get(OG_ANAHTAR) or "yok")[:12], sha[:12]))
    return True

def og_bas(slug, og):
    """Kart değiştiyse (ya da görsel yoksa) başsız tarayıcıyla yeniden basar; değişmediyse dokunmaz (git farkı 0)."""
    yol = HEDEF / slug / OG_DOSYA
    try:
        png_kapisi(yol, og["sha"])
        return yol, False
    except KapiKaldi:
        pass
    krom = krom_yolu()
    with tempfile.TemporaryDirectory() as td:
        h, p = pathlib.Path(td) / "kart.html", pathlib.Path(td) / "kart.png"
        h.write_text(og["kart"], encoding="utf-8")
        r = subprocess.run([krom, "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            "--window-size=%d,%d" % (OG_EN, OG_BOY), "--screenshot=%s" % p, h.as_uri()],
                           capture_output=True, text=True, timeout=120)
        if r.returncode != 0 or not p.is_file():
            raise KapiKaldi("önizleme görseli basılamadı (çıkış %s): %s. Sayfa BASILMADI." % (r.returncode, (r.stderr or "")[-200:]))
        veri = png_metin_ekle(p.read_bytes(), OG_ANAHTAR, og["sha"])
    yol.parent.mkdir(parents=True, exist_ok=True)
    yol.write_bytes(veri)
    png_kapisi(yol, og["sha"])
    return yol, True

# ——— veriyi topla ————————————————————————————————————————————————————————————————————————
def ozet_kayit_kapisi(v):
    """Mektubun kaynağı (telefon özeti) ölçüm kaydıyla çelişemez: çelişirse DUR, mektup basılmaz."""
    oz, sk, chm = v["ozet"], v["skill"], v["motor"]["chatgpt"]
    kayit_olcum = {"claude": (sk["claude"]["cevapta"], sk["claude"]["sorgu"]), "perplexity": (sk["perplexity"]["cevapta"], sk["perplexity"]["sorgu"])}
    if chm["durum"] == "olculdu":
        kayit_olcum["chatgpt"] = (chm["anilan"], chm["olculen"])
    if set(oz["olcum"]) != set(kayit_olcum) or any(oz["olcum"][m_] != kayit_olcum[m_] for m_ in oz["olcum"]):
        raise OlcumDurdu("telefon özeti ölçüm kaydıyla çelişiyor: özet %r, kayıt %r. Özet yeniden yazılmadan mektup basılmaz." % (oz["olcum"], kayit_olcum))
    if oz["soz"] != v["tel"]["soz"]:
        raise OlcumDurdu("telefon özetindeki müşteri cümlesi telefon kaydındakiyle aynı değil")
    if oz["diger"] != len(v["elle"]["sorgular"]) - 1:
        raise OlcumDurdu("telefon özeti 'diğer %d soru' diyor, kayıtta %d soru var" % (oz["diger"], len(v["elle"]["sorgular"])))
    if not oz["randevu_yok"]:
        raise OlcumDurdu("telefon özetinin 8. satırı artık bir randevu içeriyor; mektubun takvim satırı güncellenmeli (tarih uydurulmaz)")

def topla(slug):
    if slug not in MUSTERI:
        raise OlcumDurdu("bilinmeyen müşteri: %s (MUSTERI sözlüğüne kayıt eklenmeli)" % slug)
    c = MUSTERI[slug]
    v = {"c": c, "elle": teshis_elle(c), "skill": teshis_skill(c), "motor": motor_durumu(c),
         "teklif": teklif_oku(c), "tel": telefon(c), "ozet": telefon_ozeti(c), "olgu": olgular(c)}
    ozet_kayit_kapisi(v)
    # firma sayımı: iki Claude ölçümünün cevapları (karşılaştırma kaydı); bir firma bir soruda en çok bir kez sayılır
    AT = {"danismanlik", "turkiye", "a.s.", "a.s", "as", "istanbul", "ltd", "sti", "ve", "ymm", "consulting",
          "inovasyon", "&", "proje", "hizmetleri", "bilgi", "teknolojileri", "international", "vergi", "group"}
    def nrm(s):
        s = re.sub(r"[^a-z0-9& ]", " ", katla(s))
        return " ".join(w for w in s.split() if w not in AT)
    kume, gorunum = collections.defaultdict(set), collections.defaultdict(list)
    satirlar = v["skill"]["karsilastirma"]["satirlar"]
    # İlk ölçümde arama hakkı dolan sorunun cevabı aramasız (model hafızasından) yazıldı: o cevabın firmaları ÖLÇÜM DEĞİL, sayılmaz.
    kota = {q for q, x in zip(v["elle"]["sorgular"], v["elle"]["kota"]) if x}
    if [r["sorgu"] for r in satirlar] != v["elle"]["sorgular"]:
        raise OlcumDurdu("karşılaştırma kaydının soru sırası ilk ölçümle aynı değil")
    for i, r in enumerate(satirlar):
        for f in (r["once_firma"] if r["sorgu"] not in kota else []) + r["sonra_firma"]:
            n = nrm(f)
            if not n:
                continue
            kume[n].add(i); gorunum[n].append(f)
    firmalar = sorted(((len(s), n) for n, s in kume.items()), key=lambda x: (-x[0], x[1]))
    GENEL = re.compile(r"\s+(Danışmanlık|Türkiye|İstanbul|A\.Ş\.)$")
    def kisa(ad):
        onceki = None
        while onceki != ad:
            onceki, ad = ad, GENEL.sub("", ad).strip()
        return ad
    v["firmalar"] = [(kisa(min(gorunum[n], key=len)), adet) for adet, n in firmalar]
    v["firma_toplam"] = len(firmalar)
    v["ayni_sonuc"] = sum(1 for r in satirlar if r["once_cevapta"] == r["sonra_cevapta"] and r["once_kaynakta"] == r["sonra_kaynakta"])
    # 191 noktanın rengi: rakip alan adları (skill girdisi) → vurgu
    rakip = set(v["skill"]["rakipler"])
    def alan(u):
        h = urlparse(u).netloc.lower()
        return h[4:] if h.startswith("www.") else h
    v["nokta"] = sorted(v["elle"]["tekil_url"], key=lambda u: (alan(u) not in rakip, alan(u), u))
    v["nokta_rakip"] = sum(1 for u in v["elle"]["tekil_url"] if alan(u) in rakip)
    v["rakip_alan"] = len(rakip)
    # Öz-denetim 5. tur Y1: rakip listesi ikinci ölçümün girdisi; ilk ölçümün en çok okunan alan adlarından seçildi
    # (girdi.json _kaynak). Sayfa bunu adıyla ve ölçerek söyler: liste kaçıncı sıraya kadar iniyor, ilk teşhisin
    # ana sayfası denenen rakipleri bu listenin alt kümesi mi. Değilse cümle yanlış olur → DUR.
    v.update(rakip_kapisi(rakip, v["elle"]["okunan"], v["elle"]["rakip_ana"]))
    v["simdi"] = datetime.datetime.now()
    v["claude_olcum"] = 1 + (1 if v["skill"]["sonuc"].get("claude") else 0)     # elle koşu + skill koşusu
    # Claude'a verilen yönerge iki ölçümde aynı olmalı; ayrışırsa tek cümleyle anlatılamaz → DUR (okuyucu güncellenir).
    if v["elle"]["firma_istendi"] != v["skill"]["firma_istendi"]:
        raise OlcumDurdu("iki Claude ölçümünün yönergesi ayrışıyor (firma sayma isteği); cümle güncellenmeli")
    v["firma_istendi"] = v["elle"]["firma_istendi"]
    # ölçülen motor: en az bir soruda cevabı kayda geçen (Claude · Perplexity · ChatGPT); denenen ayrı sayılır
    v["olculen_motor"] = 2 + (1 if v["motor"]["chatgpt"]["durum"] == "olculdu" else 0)
    m = re.search(r"(\d+) sayfa", v["teklif"]["dahil"][0][2])
    if not m:
        raise OlcumDurdu("teklif DAHİL 1. satırında sayfa sayısı yok")
    v["pilot_sayfa"] = int(m.group(1))
    return v

# ——— sayfa gövdeleri ———————————————————————————————————————————————————————————————————————
def bicim_metin(N, t):
    """Teklifteki seçenek sayısı: üç sayfada aynı söz (öz-denetim Z8)."""
    return ("%s çalışma biçimini" % N.soz(t["secenek"])) if t["secenek"] >= 2 else "çalışma biçimini"

def an_bandi(N, v):
    en_yeni = max(x for x in kayit_anlari(v))
    basim = N.saat(v["simdi"]) if v["simdi"].date() == en_yeni.date() else N.tarih(v["simdi"], saat=True)
    return ('<span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">ölçüldü</span>'
            '<span>%s için · son kaynak kaydı %s · basım <time data-basim="%s">%s</time> · cümle yanındaki kod, o cümleyi öğreten dersin kimliğidir</span>'
            % (v["c"]["ad"], N.tarih(en_yeni, saat=True), v["simdi"].strftime("%Y%m%d%H%M%S"), basim))

def acik_kart(N, t):
    """UlyZHxIs: erken olduğunu saklama. Mektup (menüde ilk) ve Durum sayfası aynı cümleyi aynı kayıttan basar (2. tur P3)."""
    return ('Recla erken: ödeyen bir müşteriden gelmiş sonuç bugün %s. Bu yüzden burada her cümle bir kayda dayanır; '
            'ölçülemeyen şey "ölçülemedi" diye yazılır. %s' % (N(t["odeyen"]), k("UlyZHxIs", "XJUqWH34")))

def kendi_sayfa_cumle(N, v, buyuk=True):
    """Hedef soruların kaçının sitede kendi sayfası var (kontrol.json sorgu_kapsama). Çürütmede 0 → 1/6 düzeltildi."""
    ks = v["skill"]["kapsama"]; n = len(v["elle"]["sorgular"])
    if [x["sorgu"] for x in ks] != v["elle"]["sorgular"]:
        raise OlcumDurdu("soru kapsaması kaydının soruları ilk ölçümle aynı değil")
    var = [x for x in ks if x.get("kendi_sayfasi")]
    if not var:
        return "%s hedef sorunun hiçbirinin sitede kendi sayfası yok" % N.soz(n, buyuk=buyuk)
    ek_ = ""
    if len(var) == 1:
        yol = urlparse(var[0]["kendi_sayfasi"]).path
        tur = "rehber yazısı" if "rehber" in yol else "sayfa"
        yer = "içerik merkezindeki " if "/icerik-merkezi/" in yol else ""
        ek_ = ': "%s", o da %sbir %s' % (N.metin(var[0]["sorgu"]), yer, tur)
    kac = "birinin" if len(var) == 1 else "%s'%s" % (N(len(var)), ek_in(len(var)))
    return "%s hedef sorudan yalnız %s sitede kendi sayfası var%s" % (N.soz(n, buyuk=buyuk), kac, ek_)

def kayit_anlari(v):
    a = [v["elle"]["bit"], v["skill"]["bit"], v["skill"]["curutme"]["an"], v["skill"]["karsilastirma_an"], v["teklif"]["an"], v["ozet"]["an"]]
    for m in v["motor"].values():
        if m.get("durum") in ("olculdu", "olculemedi"):
            a.append(m["an"].replace(tzinfo=None))
        if m.get("durum") == "suruyor":
            a.append(m["son"])
    return [x.replace(tzinfo=None) for x in a]

def motor_satirlari(N, v):
    """Motor × soru matrisi için sütunlar. Her hücre kayıttan; ölçülmeyen hücre 'sürüyor' ya da ölçülemedi."""
    e, s = v["elle"], v["skill"]
    n = len(e["sorgular"])
    claude_iki = [not (e["cevapta"][i] or s["sonuc"]["claude"][i + 1]["anildi_cevapta"]) for i in range(n)]
    per = [not s["sonuc"]["perplexity"][i + 1]["anildi_cevapta"] for i in range(n)]
    ch = v["motor"]["chatgpt"]
    return claude_iki, per, ch

def hucre(durum):
    return {"yok": '<span class="m-hucre yok">Hayır</span>', "var": '<span class="m-hucre var">Evet</span>',
            "suruyor": '<span class="m-hucre bekliyor">sürüyor</span>',
            "olculemedi": '<span class="m-hucre bekliyor">ölçülemedi</span>'}[durum]

def sayfa_index(S, v):
    N, c, e, s, t = S.N, v["c"], v["elle"], v["skill"], v["teklif"]
    n = len(e["sorgular"]); anilan = sum(e["cevapta"])
    mm = s["musteri_motorlari"]
    ch = v["motor"]["chatgpt"]; gr = v["motor"]["grok"]
    ch_metin = {"suruyor": "ChatGPT ölçümü sürüyor (%s/%s soru kaydedildi)" % (N(ch.get("ham", 0)), N(n)),
                "olculdu": "<b>ChatGPT %s/%s</b>" % (N(ch.get("anilan", 0)), N(ch.get("olculen", 0))),
                "olculemedi": "ChatGPT ölçülemedi: %s" % ch.get("kisa", ""), "yok": "ChatGPT henüz ölçülmedi"}[ch["durum"]]
    gr_metin = {"olculemedi": "Grok ölçülemedi: %s" % gr.get("kisa", ""), "suruyor": "Grok ölçümü sürüyor",
                "olculdu": "Grok %s/%s" % (N(gr.get("anilan", 0)), N(gr.get("olculen", 0))), "yok": "Grok henüz ölçülmedi"}[gr["durum"]]
    birincil = " ve ".join(mm.get("birincil", [])); ikincil = ", ".join(mm.get("ikincil", []))
    adim = [("Teşhis", "bitti", "bitti"), ("Pilot", "onayınızı bekliyor", "simdi"), ("Otorite", "pilot sonucuna bağlı", "")]
    biten = sum(1 for a in adim if a[2] == "bitti")
    kalem = len(t["dahil"])
    tel = v["tel"]
    A, AB = N.soz(n), N.soz(n, buyuk=True)
    firma_sayan = s["claude"]["firma_sayan_cevap"]
    g = []
    g.append('<section class="m-hero bolum"><span class="gozetim"' + ' data-giris="1"><span lang="en">%s</span> · yapay zekâ görünürlüğü</span>' % c["ad"]
             + '<h1 data-giris="2">Yapay zekâya "bunu kim yapıyor" diye soruldu: %s sorunun %s\'%s Supervise yok.</h1>'
             % (N(n), N(n - anilan), bulunma(n - anilan))
             + '<p class="alt" data-giris="3">%s hizmet sorusu, Türkiye\'den yazan bir kullanıcı gibi, web araması yapan yapay zekâya soruldu. '
               '%s %s cevabın %s\'%s firma saydı; Supervise hiçbirinde yoktu. Ölçüm aynı akşam tekrarlandı (ilk teşhis %s, yeniden ölçüm %s), sonuç değişmedi%s. %s</p>'
             % (AB, "Claude'dan hizmeti veren firmaları adıyla sayması istendi:" if v["firma_istendi"] else "Claude",
                N(n), N(firma_sayan), bulunma(firma_sayan),
                N.saat(e["bas"]), N.saat(s["api_bas"]),
                ("; soruyu olduğu gibi alan ChatGPT'de de %s/%s" % (N(ch["anilan"]), N(ch["olculen"]))) if ch["durum"] == "olculdu" else "", k("oAsDFGO7", "BitpU5y9"))
             + '<ol class="m-asama" data-giris="4" aria-label="Aşamalar">' + "".join(
                 '<li class="%s"><span class="cizgi"><i></i></span><b>%s</b><small>%s</small></li>' % (cl, ad, dr) for ad, dr, cl in adim)
             + "</ol>"
             + '<p class="m-not" data-giris="5">%s/%s aşama bitti, ilerleme %%%s. Pilot %s kalemden oluşur ve yazılı onayınızla başlar. %s</p>'
             % (N(biten), N(len(adim)), N(100 * biten // len(adim)), N(kalem), k("01M0NN6T75ASMN56TZDXAKKQAB", "UXM1QkBn"))
             + "</section>")
    g.append('<section class="bolum"><h2 class="gozetim">Sizin "oldu" ölçütünüz</h2>'
             '<p class="gorunen acil">%s\'da görünmek%s. Bugünkü durum: <b>Claude %s/%s</b> (%s ayrı ölçüm), %s, %s. %s</p>'
             % (birincil, (" ; sektör kullanıyorsa " + ikincil).replace(" ;", ";") if ikincil else "", N(anilan), N(n),
                N.soz(v["claude_olcum"]), ch_metin, gr_metin, k("waxH48FI"))
             + "</section>")
    # Görüşme özeti (waxH48FI) artık kendi sayfasında: /e-posta. Burada yalnız kapısı durur; aynı sekiz satır iki yerde basılmaz.
    ozet_kart = [
        ("e-posta", "%s satır" % N(len(OZET_BASLIK)), "Görüşme özeti",
         "Telefon görüşmesinden sonra: sorun, maliyet, ölçüt, sonraki adım ve kimin ne yapacağı; ekipte iletilebilecek tek paragraf."),
        ("musteri-ozet", N(e["tekil"]), "Bugün ölçülen",
         "Claude'un ilk ölçümünde aramada dönen %s tekil kaynak sayfanın %s'%s supervise.com.tr. Motor motor tablo ve sizin yerinize sayılan firmalar." % (N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"]))),
        ("next-steps", "%s/%s" % (N(biten), N(len(adim))), "Sonraki adımlar",
         "Teşhis bitti. Sırada %s soruya %s cevap sayfası ve sizden gereken %s şey." % (A, A, N(len(t["erisim"])))),
        ("working-robots", N(len(akis_satirlari(S, v))), "Çalışan robotlar",
         "Bu iş için koşan robotların kayıtları: saat, iş, süre, sonuç. Ölçülemeyenler de listede."),
    ]
    g.append('<section class="bolum"><h2 class="gozetim">Ayrıntı %s sayfada: özet, ölçülen, sıradaki, çalışan</h2>'
             '<p class="duz">Sonuç, gösterilmeden görünmez; aşağıdaki her sayı bir kayıttan basıldı. %s</p><div class="m-kartlar acil">'
             % (N.soz(len(ozet_kart)), k("CS Sales L10", "CS Sales L9")) + "".join(
        '<a class="m-kart" href="%s"><span class="no">%s</span><b>%s</b><h3>%s</h3><p>%s</p><span class="git">Aç ›</span></a>'
        % (S.yol(a), S.yol(a), sayi, bas, ac) for a, sayi, bas, ac in ozet_kart) + "</div></section>")
    g.append('<section class="bolum"><h2 class="gozetim">%s cümlede durum: yapılan · öğrenilen · sıradaki</h2><ul class="m-uc acil">'
             '<li><span>Yapılan</span><p>Sitenizin %s sayfası tek tek ölçüldü; %s soru Claude\'a %s kez, %s; %s motor denendi, %s\'%s cevap alındı. %s</p></li>'
             '<li><span>Öğrenilen</span><p>%s%s; makinenin okuduğu etiket katmanı %s sayfanın %s yok. %s</p></li>'
             '<li><span>Sıradaki</span><p>Pilot: %s soruya %s cevap sayfası. Ardından aynı sorular yeniden sorulur ve öncesi ile sonrası yan yana konur; tarih verilmez. %s</p></li>'
             '</ul><p class="m-not">Bu üç cümle, yeni bir kayıt düştükçe aynı biçimde yeniden basılır: ne yapıldı, ne öğrenildi, sırada ne var. %s</p></section>'
             % (N.soz(3, buyuk=True), N(e["sayfa"]), N(n), N.soz(v["claude_olcum"]),
                ("ChatGPT ve Perplexity'ye birer kez soruldu" if ch["durum"] == "olculdu" else "Perplexity'ye bir kez soruldu"),
                N(motor_denenen(v)), N(v["olculen_motor"]), ek(v["olculen_motor"]) + "nden", k("IcFneFCE", "DruFs8PM"),
                havuz_cumle(N, ch), kendi_sayfa_cumle(N, v), N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"]), k("biCkn4qo", "tgbi10vb", "nbjnnQSi"),
                A, A, k("UXM1QkBn", "biCkn4qo"), k("CS Sales L9", "IcFneFCE")))
    # Açık kart CTA'dan uzakta, "oldu" ölçütünün hemen ardında durur (öz-denetim 23:40 · üçüncü soru): dürüstlük saklanmaz, son argüman da olmaz.
    g.insert(2, '<section class="bolum"><h2 class="gozetim">Açık kart</h2><p class="gorunen acil">%s</p></section>' % acik_kart(N, t))
    g.append('<section class="m-son"><p>Kapsamı ve %s %s dakikada birlikte yürümek için. %s</p><a class="pill" href="%s">%s dakikalık incelemeyi seçin</a></section>'
             % (bicim_metin(N, t), N(onbes(t)), k("yyEb2XrU"), c["randevu"], N(onbes(t))))
    return "".join(g)

def sayfa_eposta(S, v):
    """/e-posta · telefon görüşmesinden sonra giden mektubun gövdesi. E-posta yalnız bu linki taşır.
    İçerik tek kaynaktan: musteri-ozet-telefon.md (kurulum robotu, denetçiden geçti) + ölçüm kaydı; imza OLGULAR.md.
    Özetin 'biz' çekimli yerleri siz/Recla diline çevrilir; bağlam cümleleri ve müşterinin sözü birebir kalır."""
    N, c, e, s, t, oz, ol = S.N, v["c"], v["elle"], v["skill"], v["teklif"], v["ozet"], v["olgu"]
    n = len(e["sorgular"])
    ch, gr = v["motor"]["chatgpt"], v["motor"]["grok"]
    mm = s["musteri_motorlari"]
    birincil = " ve ".join(mm.get("birincil", [])); ikincil = ", ".join(mm.get("ikincil", []))
    # Konu: "<çerçeve>: <sonuç>" · sonuçtaki her rakam kayıttaki soru sayısı olmalı; 'sayılmıyor' yalnız her motor 0 ise yazılır
    cerceve, sonuc = oz["konu"].split(": ", 1)
    if any(int(x) != n for x in re.findall(r"\d+", sonuc)):
        raise OlcumDurdu("telefon özetinin konu satırındaki sayı kayıttaki soru sayısı değil: %r" % sonuc)
    motorlar = [("Claude", s["claude"]["cevapta"], s["claude"]["sorgu"])]
    if ch["durum"] == "olculdu":
        motorlar.append(("ChatGPT", ch["anilan"], ch["olculen"]))
    motorlar.append(("Perplexity", s["perplexity"]["cevapta"], s["perplexity"]["sorgu"]))
    if "sayılmıyor" in sonuc and any(a for _, a, _ in motorlar):
        raise OlcumDurdu("konu 'sayılmıyor' diyor ama bir motorda Supervise anıldı; konu yeniden yazılmalı")
    h1 = re.sub(r"\d+", lambda m_: N(int(m_.group(0))), sonuc).replace("öncesi/sonrası", "öncesi ve sonrası")
    h1 = h1[0].upper() + h1[1:] + ("" if h1.endswith(".") else ".")
    oran = lambda a, b: "%s/%s" % (N(a), N(b))
    olcum_metin = ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in motorlar)
    havuz = [(no, x) for no, x in sorted(ch.get("havuz", {}).items()) if x] if ch["durum"] == "olculdu" else []
    birincil_olcum = [(ad_, a, b) for ad_, a, b in motorlar if ad_ in mm.get("birincil", [])]
    # İlk ekran: müşterinin ölçütündeki motorlar + tek olumlu ölçüm (ChatGPT'nin arama sonuçlarında bulunan sayfalar).
    # Aynı 0/6 üç kutuda tekrar etmez (öz-denetim b/1); havuz ölçülmediyse ölçülen bütün motorlar basılır.
    havuz_kutu = bool(havuz) and len(birincil_olcum) >= 2
    ust_kutu = birincil_olcum if havuz_kutu else motorlar
    kalem = len(t["dahil"]); gerek = len(t["erisim"]); dk = N(onbes(t))
    siz_is = [x.strip() for x in re.split(r",\s*(?![^()]*\))", oz["siz_is"])]
    if len(siz_is) != gerek:
        raise OlcumDurdu("telefon özetinde sizden istenen %d şey, teklifte %d; iki kaynak eşitlenmeli" % (len(siz_is), gerek))
    # 7. tur B3: sayaç ilk girdilerle başlar, metin onayı sonra; 8. satır ilk girdileri kısa adıyla sayar ("erişim ve yetki").
    # Kısa adlar kayıttaki kalemlerle eşleşmezse cümle yanlış olur → DUR.
    if t["onay_sonra"]:
        if [i for i, x in enumerate(siz_is) if "onay" in katla(x)] != [gerek - 1]:
            raise OlcumDurdu("telefon özetinde metin onayı son kalem değil; sayaç cümlesi kurulamaz")
        if gerek != 3 or "erisim" not in katla(siz_is[0]) or "yetki" not in katla(siz_is[1]):
            raise OlcumDurdu("telefon özetinin ilk girdileri 'erişim' ve 'yetki' değil; 8. satırın kısa adları yeniden yazılmalı")
    ilk_girdi = "erişim ve yetki" if t["onay_sonra"] else "%s. satırdaki %s şey" % (N(7), N(gerek))
    # 1. satır birebir: bağlam cümleleri 'biz' çekimi taşımıyorsa kaynaktan olduğu gibi (müşterinin sözü <q> içinde)
    for b in BIZ:
        if re.search(r"(?<![a-z])" + re.escape(katla(b)), katla(oz["baglam_on"] + " " + oz["baglam_son"])):
            raise OlcumDurdu("telefon özetinin 1. satırı 'biz' çekimi içeriyor (%s); mektuba birebir alınamaz" % b.strip())
    # Özetin iş listesinde tek başına "kayıt" müşteriye belirsiz: 6. satırla aynı adla yazılır (yalnız bu tek sözcük; liste sırası korunur)
    recla_is = ", ".join("arama motoru kaydı" if x.strip() == "kayıt" else x.strip() for x in oz["recla_is"].split(","))
    satirlar = [
        ("Görüşmenin sebebi",
         '%s<q class="musteri">%s</q> %s' % (html.escape(oz["baglam_on"], quote=False), html.escape(oz["soz"], quote=False),
                                            html.escape(oz["baglam_son"], quote=False)), ("waxH48FI",)),
        ("Sorun",
         "Hedef alınan %s hizmet sorusunun %s Supervise yapay zekâ cevabında sayılmıyor. Ölçüm: %s."
         % (N(n), kacinda(N, n - max(a for _, a, _ in motorlar), n), olcum_metin), ("BitpU5y9", "XJUqWH34")),
        ("Bugünkü maliyet",
         "Bu soruların cevabında sizin yerinize başka firmalar sayılıyor. %sClaude'un ilk ölçümünde, cevap için yaptığı aramalarda dönen %s kaynak sayfanın %s'%s sizin. "
         "Para karşılığı ölçülmedi, yazılmıyor."
         % (("Soru olduğu gibi sorulduğunda ChatGPT %s cevapta firma saydı, Supervise hiçbirinde yoktu. " % N(ch["firma_sayan"]))
            if ch["durum"] == "olculdu" and ch.get("firma_sayan") and not ch["anilan"] else "",
            N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"])), ("tgbi10vb", "XJUqWH34")),
        ("İstenen sonuç",
         "Yapay zekâya \"%s\" ve diğer %s soru yazılınca Supervise'ın çıkması. Aynı sorular aynı yöntemle yeniden sorulur, öncesi ve sonrası tablosu çıkar. Tarih verilmez."
         % (html.escape(oz["hedef_soz"], quote=False), N(oz["diger"])), ("oAsDFGO7", "biCkn4qo")),
        ("\"Oldu\" ölçütünüz",
         "%s'da görünmek%s. %s motor da ölçüldü: %s.%s%s"
         % (birincil, ("; sektör %s kullanıyorsa orada da" % ikincil) if ikincil else "", N.soz(len(birincil_olcum), buyuk=True),
            ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in birincil_olcum),
            ((" ChatGPT \"%s\" sorusunda sitenizin %s sayfasını arama sonuçlarında buldu ama cevaba almadı: bulunuyorsunuz, henüz seçilmiyorsunuz."
              % (N.metin(e["sorgular"][havuz[0][0] - 1]), N(havuz[0][1]))) if len(havuz) == 1 else
             (" ChatGPT %s. sorularda sitenizin %s sayfasını arama sonuçlarında buldu ama cevaba almadı: bulunuyorsunuz, henüz seçilmiyorsunuz."
              % (", ".join(N(no) for no, _ in havuz), N(sum(x for _, x in havuz))))) if havuz else "",
            (" Grok ölçülemedi: %s." % gr["kisa"]) if gr["durum"] == "olculemedi" and "Grok" in ikincil else ""),
         ("yyEb2XrU", "BitpU5y9")),
        ("Sonraki adım",
         "Pilot (%s kalem) yazılı onayınızla başlar. Önce adres ve başlık düzeni. Sonra %s soru için %s cevap sayfası, soru-cevap bölümleri, "
         "etiket katmanı ve arama motoru kaydı. En son aynı soruların yeniden sorulması. Ürettiği şey: yeni sayfalar ve öncesi ve sonrası tablosu."
         % (N(kalem), N(n), N(v["pilot_sayfa"])), ("UXM1QkBn", "TBhS34km")),
        ("Kim ne yapar",
         "Recla'nın robotları: %s. Siz: %s. Pilotun süresi %s."
         % (html.escape(recla_is, quote=False), html.escape(oz["siz_is"], quote=False), sayac_cumle(N, t)), ("y4NFj4Nv", "UXM1QkBn")),
        # Öz-denetim 5. tur Y2: sıra teklif §4'ten (inceleme → yazılı onay → erişim → süre). Telefon özeti taslağı
        # "erişimler gelince görüşme" diyordu; kapsam ve karşılık konuşulmadan erişim istenmez (teklif §4 · UXM1QkBn).
        # 7. tur B1/B2: incelemede konuşulacaklar kalan_adlar()'dan (kapsam 22:07'de yazılı, sayılmaz); son gün §4 sıra 3'te,
        # incelemeyle aynı gün gelen özette yazılır: bu mektup o özet değil, telefon görüşmesinin özeti.
        ("Sonraki görüşme",
         "Henüz bir randevu yok. Önerilen sıra: %s dakikalık inceleme, yazılı onayınız, %s.%s Gün ve saati siz seçersiniz."
         % (dk, ilk_girdi, (" %s %s." % ((lambda a: a[0].upper() + a[1:])(" ve ".join(kalan_adlar(t))), INCELEME_SONU)) if kalan_adlar(t) else ""),
         ("yyEb2XrU", "UXM1QkBn")),
    ]
    if len(satirlar) != len(OZET_BASLIK):
        raise OlcumDurdu("mektup %d satır, özet kalıbı %d" % (len(satirlar), len(OZET_BASLIK)))
    paragraf = ("Supervise, hizmetlerini soran %s yapay zekâ sorusunun hiçbirinde bugün sayılmıyor (%s); karar ölçütü %s'da görünmek. "
                "Her soru için kendi sayfasını kuran sınırlı bir pilot, bunun değişip değişmediğini öncesi ve sonrası tablosuyla ölçer; "
                "genişleme kararı o tabloya bakılarak verilir."
                % (N(n), ", ".join("%s %s" % (ad_, oran(a, b)) for ad_, a, b in birincil_olcum), birincil))
    ozet_an = oz["an"]
    g = []
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">%s</span>' % html.escape(cerceve, quote=False)
             + '<h1 data-giris="2">%s</h1>' % h1
             + '<dl class="m-zarf" data-giris="3">'
               '<div><dt>Kimden</dt><dd>%s · Recla</dd></div><div><dt>Kime</dt><dd>%s · %s</dd></div>'
               '<div><dt>Yazıldı</dt><dd>%s · telefon görüşmesinden sonra</dd></div></dl>'
             % (html.escape(ol["kurucu"]), c["ad"], c["karar_veren"], N.tarih(ozet_an, saat=True))
             + '<div class="m-sayilar uc" data-giris="4">' + "".join(
                 '<div class="m-sayi%s"><b>%s</b><span>%s cevabında Supervise</span></div>' % (" sifir" if not a else "", oran(a, b), ad_)
                 for ad_, a, b in ust_kutu)
             + (('<div class="m-sayi bulundu"><b>%s</b><span>sayfanız ChatGPT\'de bulundu, seçilmedi</span></div>'
                 % N(sum(x for _, x in havuz))) if havuz_kutu else "")
             + "</div></section>")
    g.append('<section class="bolum"><article class="m-mektup acil" aria-label="Görüşme özeti">'
             '<p class="m-hitap">%s,</p><p class="m-giris">' % html.escape(c.get("hitap") or "Merhaba") + 'Görüşmenin özeti ve sonraki adım, %s satırda:</p><ol class="m-satirlar">' % N(len(satirlar))
             + "".join('<li><span class="no" aria-hidden="true">%s</span><div><b>%s</b><p>%s %s</p></div></li>'
                       % (N(i + 1), bas, metin, k(*ders)) for i, (bas, metin, ders) in enumerate(satirlar))
             + '</ol><p class="m-acik"><b>Açık kart.</b> %s</p><div class="m-ilet">' % acik_kart(N, t)
             + '<div class="m-ilet-ust"><b>Ekipte başka biri varsa, iletilebilir tek paragraf</b>'
               '<button type="button" class="m-kopyala" id="m-kopyala" aria-live="polite" hidden>Paragrafı kopyala</button></div>'
               '<p id="m-ilet-metin">%s</p><p class="m-not">Yeniden anlatılırken araç unutulur, sonuç kalır; bu yüzden paragraf sonuçla başlar. %s</p></div>'
             % (paragraf, k("waxH48FI"))
             + '<p class="m-kapanis">Bu özet tek başına okunmak için değil: kapsamı ve %s %s dakikada birlikte yürümek için gün ve saati siz seçin. %s</p>'
             % (bicim_metin(N, t), dk, k("yyEb2XrU", "UXM1QkBn"))
             + '<p class="m-imzali"><b>%s</b><span>Kurucu, Recla</span><span>%s · %s</span></p>'
             % (html.escape(ol["kurucu"]), N.metin(ol["eposta"]), N.metin(ol["telefon"]))
             + "</article></section>")
    g.append('<section class="m-son"><p>Tek istek: %s dakikalık inceleme. %s</p><a class="pill" href="%s">%s dakikalık incelemeyi seçin</a></section>'
             % (dk, k("rJ8kjd5C"), c["randevu"], dk))
    # İz: bu mektubu hangi robot hangi kayıttan yazdı (SJ9l98kf · paper trail). Her satır bir kayıt dosyasının anı.
    iz = [
        (e["bas"], "kurulum", "İlk teşhis: sitenizin %s sayfası ölçüldü, %s soru Claude'a soruldu; aramalarda %s tekil kaynak sayfa döndü, %s'%s sizin."
         % (N(e["sayfa"]), N(n), N(e["tekil"]), N(e["tekil_alan"]), ek(e["tekil_alan"])), "kullanan: %s. satır" % N(3), ("BitpU5y9",)),
        (s["api_bas"], "kurulum", "Yeniden ölçüm: aynı %s soru Claude'a ikinci kez soruldu; Claude %s." % (N(n), oran(s["claude"]["cevapta"], s["claude"]["sorgu"])),
         "kullanan: %s. ve %s. satır, paragraf" % (N(2), N(5)), ("BitpU5y9", "XJUqWH34")),
        (s["tar_bas"], "kurulum", "Perplexity: aynı %s soru oturum açmadan soruldu; Perplexity %s." % (N(s["perplexity"]["sorgu"]), oran(s["perplexity"]["cevapta"], s["perplexity"]["sorgu"])),
         "kullanan: %s. satır" % N(2), ("BitpU5y9",)),
    ] + ([
        (ch["an"], "kurulum", "ChatGPT: aynı %s soru web araması açık, her biri yeni sohbette soruldu; ChatGPT %s.%s"
         % (N(ch["olculen"]), oran(ch["anilan"], ch["olculen"]),
            (" Sitenizin %s sayfası arama sonuçlarında vardı, cevaba seçilmedi." % N(sum(x for _, x in havuz))) if havuz else ""),
         "kullanan: %s., %s. ve %s. satır, paragraf" % (N(2), N(3), N(5)), ("BitpU5y9", "tgbi10vb")),
    ] if ch["durum"] == "olculdu" else []) + [
        (t["an"], "satış", "Kapsam yazıldı: pilotta %s kalem; sizden %s girdi, incelemede konuşulacak %s madde daha." % (N(kalem), N(gerek), N(len(t["gerek"]) - gerek)),
         "kullanan: %s., %s. ve %s. satır" % (N(6), N(7), N(8)), ("y4NFj4Nv",)),
        (v["tel"]["an"], "kurucu", "Telefon görüşmesi kayda geçti: sizin cümleniz ve \"oldu\" ölçütünüz.",
         "kullanan: %s. ve %s. satır" % (N(1), N(5)), ("waxH48FI",)),
        (ozet_an, "kurulum", "Bu özet kayıtlardan yazıldı: %s satır, maliyet satırında sayı, iletilebilir tek paragraf." % N(len(satirlar)),
         ("özet kontrolünden %s kez geçti" % N(oz["denetim"])) if oz["denetim"] else "kontrol kaydı yok", ("waxH48FI", "ormd8kWA")),
        (v["simdi"], "site", "Site robotu bu sayfayı bastı: özetteki her motor sonucunu ölçüm kaydıyla karşılaştırdı; çelişen özet çıkarsa basım durur.", "",
         ("XJUqWH34", "SJ9l98kf")),
        (s["curutme"]["an"], "denetçi", "Bağımsız çürütme: ayrı bir denetçi teşhisteki %s iddiayı yeniden hesapladı, %s uyuşmazlık buldu; hepsi düzeltildi."
         % (N(s["curutme"]["iddia"]), N(s["curutme"]["uyusmazlik"])), "kaynak değil, doğrulama", ("ormd8kWA", "XJUqWH34"), "drifted"),
    ]
    # Hüküm çalışan robotlar sayfasıyla aynı sınıftan (öz-denetim 6. tur A2): beşinci alan yoksa "aligned"
    iz = [x if len(x) == 6 else x + ("aligned",) for x in iz]
    iz.sort(key=lambda x: x[0].replace(tzinfo=None))
    g.append('<section class="bolum"><h2 class="gozetim">Bu mektubun izi: kim, hangi kayıttan</h2>'
             '<p class="duz">Mektubu Recla\'nın robotları kayıtlardan yazdı, kurucu imzaladı. Her satırın dayandığı kayıt ve saati aşağıda. %s</p>'
             '<div class="kosu m-akis acil m-iz"><ul class="kosu-liste">%s</ul></div></section>'
             % (k("SJ9l98kf", "XJUqWH34"), "".join(
                 '<li><time>%s</time><i class="hukum h-%s">%s</i><span class="robot-adi">%s</span><span class="is">%s</span>'
                 '%s<span class="m-kler">%s</span></li>'
                 % (N.saat(an), hk, HUKUM[hk], robot, is_, ('<span class="m-olcu">%s</span>' % olcu) if olcu else "", k(*ders))
                 for an, robot, is_, olcu, ders, hk in iz)))
    return "".join(g)

JS_KOPYALA = """(function(){
  var b=document.getElementById("m-kopyala"), p=document.getElementById("m-ilet-metin");
  if(!b||!p||!navigator.clipboard||!window.isSecureContext) return;
  b.hidden=false;
  b.addEventListener("click",function(){
    navigator.clipboard.writeText(p.textContent.replace(/\\s+/g," ").trim()).then(function(){
      b.textContent="Kopyalandı";
      setTimeout(function(){ b.textContent="Paragrafı kopyala"; },2400);
    }).catch(function(){ b.textContent="Seçip kopyalayın"; });
  });
})();"""

def kalan_adlar(t):
    """Müşteriden gerekenlerin listelenmeyen kısmı (teklif GEREKENLER − erişim). Mektubun 8. satırı ve Sonraki adımlar
    aynı listeden okur (öz-denetim 7. tur B1: 8. satır "Kapsam"ı sabit dizgeyle ekliyordu; kapsam 22:07'de yazılıydı)."""
    return (["pilotun karşılığı"] if t["karsilik"] else []) + (["girdiler için son gün"] if t["son_gun"] else [])

INCELEME_SONU = "incelemede konuşulur ve aynı gün gelen özette yazılı olur"   # teklif §4 sıra 2 → sıra 3 (kapı: teklif_oku)

def kalan_cumle(N, t):
    """Sayılır, nerede yazıya geçeceği söylenir (içeriği fiyata bağlı olabilir)."""
    ad = kalan_adlar(t)
    if not ad:
        return ""
    return " Kalan %s madde, %s, %s dakikalık %s." % (N(len(ad)), " ve ".join(ad), N(onbes(t)), INCELEME_SONU)

def sayac_cumle(N, t):
    """Sayacın ne zaman başladığı, teslim çizelgesinden (öz-denetim 7. tur B3). Onay sonraki dilimdeyse sayaç ilk girdilerle başlar."""
    gerek = len(t["erisim"])
    if not t["onay_sonra"]:
        return "bu %s şey geldiğinde başlar" % N(gerek)
    return "ilk %s'%s gelince başlar; metin onayı, sayfalar yazıldıktan sonra istenir" % (N(gerek - 1), ek(gerek - 1))

def havuz_cumle(N, ch):
    if ch.get("durum") != "olculdu":
        return ""
    h = sum(ch.get("havuz", {}).values())
    return ("Siteniz bulunabiliyor: ChatGPT sitenizin %s sayfasını buldu ve okudu, ama cevaba seçmedi. " % N(h)) if h else ""

def onbes(t):
    m = re.search(r"(\d+) dk", t["dahil"][9][2])
    if not m:
        raise OlcumDurdu("teklif DAHİL 10. satırında görüşme süresi (dk) yok")
    return int(m.group(1))

def motor_denenen(v):
    """Denenen motor sayısı: Claude · Perplexity · Google yapay zekâ özeti (skill) + ChatGPT · Gemini · Grok (koşu klasörü)."""
    ad = {"claude", "perplexity"} | set(v["skill"]["olculemeyen"]) | {m for m, d in v["motor"].items() if d.get("durum") != "yok"}
    return len(ad)

def sayfa_ozet(S, v):
    N, c, e, s = S.N, v["c"], v["elle"], v["skill"]
    n = len(e["sorgular"]); anilan = sum(e["cevapta"])
    claude_iki, per, ch = motor_satirlari(N, v)
    g = []
    motor_say = 2 + (1 if ch["durum"] == "olculdu" else 0)
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Bugün ölçülen</span>'
             '<h1 data-giris="2">%s soru, %s kaynak sayfa. Supervise: %s.</h1>' % (N(n), N(e["tekil"]), N(e["tekil_alan"]))
             + '<p class="alt" data-giris="3">%s hizmet sorusu %s ayrı yapay zekâya soruldu. Claude\'un ilk ölçümünde cevabı hazırlarken yaptığı aramalarda %s tekil kaynak sayfa döndü; hiçbiri supervise.com.tr değildi. İkinci ölçümde Claude %s sorunun %s\'%s firma saydı. Ölçülen %s motorun hiçbirinin cevabında Supervise yok. %s</p>'
             % (N.soz(n, buyuk=True), N.soz(motor_say), N(e["tekil"]), N(n), N(s["claude"]["firma_sayan_cevap"]), bulunma(s["claude"]["firma_sayan_cevap"]),
                N.soz(motor_say), k("BitpU5y9", "tgbi10vb"))
             + '<div class="m-sayilar" data-giris="4">'
             + '<div class="m-sayi"><b>%s</b><span>hizmet sorusu</span></div>' % N(n)
             + '<div class="m-sayi sifir"><b>%s/%s</b><span>Claude cevabında Supervise</span></div>' % (N(anilan), N(n))
             + ('<div class="m-sayi sifir"><b>%s/%s</b><span>ChatGPT cevabında Supervise</span></div>' % (N(ch["anilan"]), N(ch["olculen"]))
                if ch["durum"] == "olculdu" else '<div class="m-sayi"><b>%s</b><span>ChatGPT ölçümü sürüyor</span></div>' % N(ch.get("ham", 0)))
             + '<div class="m-sayi"><b data-sayac>%s</b><span>Claude\'un ilk ölçümünde dönen tekil kaynak sayfa; supervise.com.tr %s</span></div>' % (N(e["tekil"]), N(e["tekil_alan"]))
             + "</div></section>")
    # motor × soru
    ch_hucre = []
    for i in range(n):
        if ch["durum"] == "olculdu" and (i + 1) in ch["hucre"]:
            ch_hucre.append("var" if ch["hucre"][i + 1] else "yok")
        elif ch["durum"] == "olculemedi":
            ch_hucre.append("olculemedi")
        else:
            ch_hucre.append("suruyor")
    # sütun sırası: önce müşterinin "oldu" ölçütündeki iki motor (Claude · ChatGPT), sonra Perplexity
    satir = "".join('<tr><td>%s%s</td><td class="h">%s</td><td class="h">%s</td><td class="h">%s</td></tr>'
                    % (N.metin(e["sorgular"][i]), " *" if e["kota"][i] else "",
                       hucre("yok" if claude_iki[i] else "var"), hucre(ch_hucre[i]), hucre("yok" if per[i] else "var")) for i in range(n))
    kota = [i for i in range(n) if e["kota"][i]]
    kota_not = ""
    if kota:
        kota_not = ('<p class="m-not">* %s. soruda ilk ölçümde motorun arama hakkı doldu ve cevabı aramasız yazdı; ikinci ölçümde arama yaparak cevapladı, sonuç yine Hayır.</p>'
                    % ", ".join(N(i + 1) for i in kota))
    ch_bas = {"suruyor": "ölçülüyor", "olculdu": "%s ölçüm" % N(1), "olculemedi": "ölçülemedi", "yok": "bekliyor"}[ch["durum"]]
    # Nasıl soruldu: her motorun yöntemi kayıttan. Cevabı yönlendiren yönerge saklanmaz (proof/proxy, XJUqWH34).
    nasil = []
    if s["claude_api"]:
        nasil.append("Claude'a web araması açık bir bağlantıyla soruldu%s; bu, Claude uygulamasının birebir aynısı değildir"
                     % (" ve hizmeti veren firmaları adıyla sayması istendi" if v["firma_istendi"] else ""))
    if ch["durum"] == "olculdu":
        ch_yol = [x for x, b in (("hesapsız", ch.get("hesapsiz")), ("web araması açık", ch.get("web_acik")), ("her soru yeni sohbette", ch.get("taze"))) if b]
        nasil.append("ChatGPT'ye soru olduğu gibi soruldu%s" % ((": " + ", ".join(ch_yol)) if ch_yol else ""))
    nasil.append("Perplexity'ye soru olduğu gibi soruldu%s" % (", oturum açmadan" if s["per_oturumsuz"] else ""))
    nasil_html = '<p class="m-not"><b>Nasıl soruldu.</b> %s.</p>' % ". ".join(nasil)
    olc = s["olculemeyen"]; mo = v["motor"]
    olcmeyen = []
    if mo["gemini"]["durum"] == "olculemedi":
        olcmeyen.append("Gemini: %s (son deneme %s)" % (mo["gemini"]["kisa"], N.saat(mo["gemini"]["an"])))
    if mo["grok"]["durum"] == "olculemedi":
        olcmeyen.append("Grok: %s (%s)" % (mo["grok"]["kisa"], N.saat(mo["grok"]["an"])))
    if "google-aio" in olc and "google-aio" in s["ilk_deneme"]:
        olcmeyen.append("Google yapay zekâ özeti: arama sayfası robot doğrulaması istedi; doğrulama robotlara yasak, çözülmedi (%s)" % N.saat(s["ilk_deneme"]["google-aio"]))
    if ch["durum"] == "suruyor":
        olcmeyen.append("ChatGPT: ölçüm sürüyor, %s sorudan %s'%s kaydedildi (başlangıç %s). Bitince bu tablo yeniden basılır." % (N(n), N(ch["ham"]), ek(ch["ham"]), N.saat(ch["an"])))
    g.append('<section class="bolum"><h2 class="gozetim">Motor motor, soru soru</h2>'
             '<div class="acil"><table class="m-matris"><colgroup><col style="width:43%%"><col><col><col></colgroup>'
             '<thead><tr><th scope="col">Hedef soru</th><th scope="col" class="h">Claude<small>%s ölçüm</small></th>'
             '<th scope="col" class="h">ChatGPT<small>%s</small></th><th scope="col" class="h">Perplexity<small>%s ölçüm</small></th></tr></thead>'
             '<tbody>%s</tbody></table>%s'
             '<p class="m-not">Hücre, cevapta Supervise geçti mi sorusunun cevabıdır. Claude ve ChatGPT sizin "oldu" ölçütünüz. Claude sütunu %s ayrı ölçümün ikisinde de aynı: %s sorunun %s\'%s sonuç değişmedi. %s</p>'
             '<ul class="m-liste soluk">%s</ul></div></section>'
             % (N(v["claude_olcum"]), ch_bas, N(1), satir, kota_not + nasil_html, N.soz(v["claude_olcum"]), N(n), N(v["ayni_sonuc"]), bulunma(v["ayni_sonuc"]), k("BitpU5y9", "XJUqWH34"),
                "".join("<li>%s</li>" % x for x in olcmeyen)))
    # 191 nokta
    kol = 16
    satir_say = (len(v["nokta"]) + 1 + kol - 1) // kol
    W, H = kol * 20, satir_say * 20 + 6
    daire = []
    for i, u in enumerate(v["nokta"]):
        x, y = 10 + (i % kol) * 20, 10 + (i // kol) * 20
        h = urlparse(u).netloc.lower(); h = h[4:] if h.startswith("www.") else h
        daire.append('<circle cx="%d" cy="%d" r="6"%s style="--i:%d"/>' % (x, y, ' class="r"' if h in v["skill"]["rakipler"] else "", i))
    i = len(v["nokta"])
    daire.append('<circle cx="%d" cy="%d" r="6" class="bos" style="--i:%d"/>' % (10 + (i % kol) * 20, 10 + (i // kol) * 20, i))
    etiket = "İlk ölçümde aramada dönen %s tekil kaynak sayfa: her nokta bir sayfa. Dolu noktalar rakip listesindeki %s alan adından (%s sayfa). Kesikli daire supervise.com.tr: %s sayfa." % (
        N(e["tekil"]), N(v["rakip_alan"]), N(v["nokta_rakip"]), N(e["tekil_alan"]))
    if ch["durum"] == "olculdu" and ch.get("alinti") is not None:
        havuz = [(no, x) for no, x in sorted(ch["havuz"].items()) if x]
        hv = ""
        if havuz:
            hv = (" Ama %s. soruda sitenizin %s sayfası ChatGPT'nin arama havuzuna girdi: model okudu, cevaba seçmedi."
                  % (", ".join(N(no) for no, _ in havuz), N(sum(x for _, x in havuz))))
        g.append('<section class="bolum"><h2 class="gozetim">ChatGPT: bulundu, seçilmedi</h2><p class="gorunen acil">'
                 'ChatGPT %s cevapta %s kaynak gösterdi (%s tekil); %s\'%s supervise.com.tr.%s Bulunmak ilk adım; cevaba girmek için sayfanın alıntılanacak kadar net olması gerekiyor. %s</p>'
                 % (N(ch["olculen"]), N(ch["alinti"]), N(ch["alinti_tekil"]), N(ch["alintida"]), ek(ch["alintida"]), hv, k("tgbi10vb", "biCkn4qo"))
                 + ('<p class="m-not">ChatGPT\'nin firma saydığı %s cevabın %s\'%s liste web sitelerinden değil, harita ve işletme kayıtlarından geldi. %s</p>'
                    % (N(ch["firma_sayan"]), N(ch["harita"]), bulunma(ch["harita"]), k("kETG9fgX")) if ch["harita"] else "")
                 + "</section>")
    g.append('<section class="bolum"><h2 class="gozetim">Claude\'un ilk ölçümündeki kaynak sayfalar: %s nokta, %s tanesi sizin</h2>' % (N(e["tekil"]), N(e["tekil_alan"]))
             + '<div class="acil"><svg class="m-noktalar" viewBox="0 0 %d %d" role="img" aria-label="%s" xmlns="http://www.w3.org/2000/svg">%s</svg>'
             % (W, H, etiket, "".join(daire))
             + '<p class="m-lejant"><span><i class="r"></i>rakip listesindeki %s alan adı: %s sayfa</span><span><i></i>diğer kaynaklar: %s</span><span><i class="bos"></i>supervise.com.tr: %s</span></p>'
             % (N(v["rakip_alan"]), N(v["nokta_rakip"]), N(e["tekil"] - v["nokta_rakip"]), N(e["tekil_alan"]))
             + '<p class="m-not">Cevabı yazan sistem önce kaynak okur, sonra seçip alıntılar. İlk ölçümün kaynak listesinde sitenizin tek bir sayfası yoktu. Noktalar okunan sayfalardır; cevapta adı sayılan firmalar aşağıda ayrıca sayıldı. %s</p>'
             '<p class="m-not">Rakip listesi: %s. Liste, ilk ölçümde en çok okunan %s alan adının içinden seçildi%s. Listedekilerin %s\'%s ana sayfası ilk teşhiste ayrıca denendi (Sonraki adımlar, %s. adım). %s</p></div></section>'
             % (k("tgbi10vb", "biCkn4qo"), ", ".join(N.metin(a) for a in v["rakip_liste"]), N(v["rakip_ust_n"]),
                ("; listeye girmeyen %s\'%s %s" % (N(len(v["rakip_disarida"])), ek(len(v["rakip_disarida"])), " ve ".join(", ".join(N.metin(a) for a in v["rakip_disarida"]).rsplit(", ", 1)))) if v["rakip_disarida"] else "",
                N(v["rakip_ana_n"]), ek_in(v["rakip_ana_n"]), N(1), k("XJUqWH34")))
    # firmalar
    # En çok 8 çubuk; sınırda eşitlik varsa o eşit grup bütünüyle dışarıda kalır (kuralsız seçim yok, öz-denetim Y1).
    F = v["firmalar"]
    ust = F[:8]
    if len(F) > 8 and F[7][1] == F[8][1]:
        ust = [f for f in ust if f[1] > F[8][1]]
    if not ust:
        raise OlcumDurdu("firma çubukları: eşitlik kesimi sonrası liste boş")
    # Taban: iki ölçümün cevapları, aramasız yazılan cevap(lar) hariç (öz-denetim Y2: ilan edilen taban hesapla aynı olmalı)
    cevap_taban = v["claude_olcum"] * n - sum(1 for x in e["kota"] if x)
    g.append('<section class="bolum"><h2 class="gozetim">Sizin yerinize sayılan firmalar</h2>'
             '<p class="duz">%s Claude ölçümünün, aramayla yazılan %s cevabında en sık sayılan %s firma (her biri en az %s soruda). Çubuk, firmanın %s sorunun kaçında (ölçümlerden en az birinde) sayıldığını gösterir; aynı firmanın farklı yazılışları (ör. "Alkaze" ve "Alkaze Danışmanlık") bir sayılır; aramasız yazılan cevabın listesi sayılmaz. %s</p>'
             % (N.soz(v["claude_olcum"], buyuk=True), N(cevap_taban), N(len(ust)), N(min(x for _, x in ust)), N(n), k("c222SgTu", "zwJyUuIr"))
             + '<ol class="m-cubuklar acil">' + "".join(
                 '<li><span class="ad">%s</span><span class="cubuk"><i style="--w:%.1f%%"></i></span><b>%s/%s</b></li>'
                 % (N.metin(ad), 100.0 * adet / n, N(adet), N(n)) for ad, adet in ust)
             + '<li class="siz"><span class="ad">%s</span><span class="cubuk"><i style="--w:0%%"></i></span><b>%s/%s</b></li></ol>'
             % (c["ad"], N(anilan), N(n))
             + '<p class="m-not">%s sorunun %s "bunu kim yapıyor" sorusudur: çözümü bilen, firmayı arayan, satın almaya en yakın kişinin sorusu. %s</p></section>'
             % (N.soz(n, buyuk=True), N.sozu(n), k("zwJyUuIr")))
    # site bulguları
    # Kesir "var olan / ölçülen" biçiminde: 0/18 = hiçbirinde yok (0/6 ile aynı okuma yönü; 18/18 "hepsi tamam" diye okunabiliyordu)
    bulgu = [
        ("%s/%s" % (N(e["sayfa"] - e["jsonld_yok"]), N(e["sayfa"])), "sayfada makinenin okuduğu etiket",
         "\"Bu bir şirkettir, şu hizmeti verir\" diyen yapısal veri %s." % (("%s sayfanın hiçbirinde yok" % N(e["sayfa"])) if e["jsonld_yok"] == e["sayfa"]
                                                                              else "%s sayfanın %s yok" % (N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"]))), "nbjnnQSi"),
        ("%s/%s" % (N(e["sayfa"] - e["canonical_yok"]), N(e["sayfa"])), "sayfa asıl adresini söylüyor",
         ("Hiçbir sayfa" if e["canonical_yok"] == e["sayfa"] else "%s sayfa" % N(e["canonical_yok"]))
         + (" \"asıl adresim bu\" demiyor; www'lu ve www'suz %s hâl de açılıyor, sinyal bölünüyor." % N.soz(2) if e["iki_host"] else
            " \"asıl adresim bu\" demiyor."), "scUvUjUp"),
        (N(e["ayni_baslik"]), "sayfa aynı başlıkta",
         "%s kurumsal sayfanın sekme başlığı aynı tek kelime; arama sistemleri için birbirinden ayırt edilemeyen kopyalar." % N(e["ayni_baslik"]), "TBhS34km"),
        (N(e["ana_h1"]), "ana başlık ana sayfada",
         "Ana sayfada %s ayrı ana başlık var; sayfanın neyle ilgili olduğu bölünüyor." % N(e["ana_h1"]), "biCkn4qo"),
    ]
    g.append('<section class="bolum"><h2 class="gozetim">Sitenizde ölçülenler · %s sayfa</h2><div class="m-bulgular acil">' % N(e["sayfa"])
             + "".join('<div class="m-bulgu"><b>%s</b><h3>%s</h3><p>%s %s</p></div>' % (a, b, cc, k(d)) for a, b, cc, d in bulgu)
             + "</div></section>")
    return "".join(g)

def sayfa_adimlar(S, v):
    N, c, e, t = S.N, v["c"], v["elle"], v["teklif"]
    n = len(e["sorgular"]); d = t["dahil"]
    def sayi_hucre(i, desen):
        m = re.search(desen, d[i][2] + " " + d[i][1])
        if not m:
            raise OlcumDurdu("teklif DAHİL %d. satırında sayı okunamadı: %r" % (i + 1, desen))
        return [int(x) for x in m.groups()]
    s6, = sayi_hucre(0, r"(\d+) sayfa")
    s10, = sayi_hucre(1, r"(\d+) soru")
    s5, = sayi_hucre(2, r"(\d+) şema")
    kur, = sayi_hucre(3, r"(\d+) kurumsal")
    b1, b2, a1, a2 = sayi_hucre(3, r"başlık (\d+)-(\d+), açıklama (\d+)-(\d+)")
    og1, og2 = sayi_hucre(6, r"(\d+)×(\d+)")
    taban1, taban2 = sayi_hucre(8, r"taban (\d+)/(\d+)")
    oz8, = sayi_hucre(9, r"(\d+) satır")
    saat48 = kart_sayisi("BitpU5y9", r"up to (\d+) hours")
    DIL = {"en": "İngilizce", "de": "Almanca", "fr": "Fransızca"}
    dil = e["html_lang"]
    dil_metin = ('%s ("%s")' % (DIL[dil], N.metin(dil))) if dil in DIL else '"%s" dilinde' % N.metin(dil)
    pilot = [
        ("%s cevap sayfası: %s sorunun her biri için kendi adresi, kendi başlığı ve sorunun birebir dili." % (N(s6), N.soz(n)), ("biCkn4qo", "zwJyUuIr")),
        ("Her sayfada açılır soru-cevap bölümü: sayfa başına %s soru." % N(s10), ("nbjnnQSi", "biCkn4qo")),
        ("Makinenin okuduğu etiket katmanı: %s şema türü; bugün %s sayfanın %s yok." % (N(s5), N(e["sayfa"]), kacinda(N, e["jsonld_yok"], e["sayfa"])), ("nbjnnQSi",)),
        ("%s kurumsal sayfaya kendi başlığı ve açıklaması: başlık %s-%s, açıklama %s-%s karakter." % (N(kur), N(b1), N(b2), N(a1), N(a2)), ("TBhS34km",)),
        ("Başlık düzeni: ana sayfadaki %s ana başlık teke iner, diğerleri ara başlık olur." % N(e["ana_h1"]), ("biCkn4qo",)),
        ("Tek adres: www'lu ve www'suz hâlden biri seçilir, diğeri ona yönlenir; her sayfa asıl adresini söyler, site haritası ve tarama dosyası düzelir.", ("scUvUjUp", "nbjnnQSi")),
        ("Paylaşım görseli (%s×%s) ve dil etiketi: site bugün kendini %s olarak tanıtıyor, içerik Türkçe." % (N(og1), N(og2), dil_metin), ("TBhS34km",)),
        ("Google ve Bing'in site sahibi panellerine kayıt, site haritasının gönderimi, yeni sayfaların tek tek indekse gönderilmesi.", ("TD5WeDXC", "mKtyYa7N")),
        ("Aynı %s soru aynı yöntemle yeniden sorulur: öncesi ve sonrası tablosu. Bugünkü taban %s/%s." % (N(n), N(taban1), N(taban2)), ("BitpU5y9", "XJUqWH34")),
        ("Pilot sonunda %s satırlık özet ve %s dakikalık karar görüşmesi." % (N(oz8), N(onbes(t))), ("waxH48FI", "yyEb2XrU")),
    ]
    m = re.match(r"Rollout kalemleri:\s*(.+)$", t["haric"][1][0])
    if not m:
        raise OlcumDurdu("teklif HARİÇ 2. satırı 'Rollout kalemleri:' ile başlamıyor")
    otorite = [x.strip() for x in m.group(1).split(",")]
    temiz = lambda x: re.sub(r"\s*\([^)]*\)", "", x).strip()
    # "ücretli" sözcüğü fiyat kapısına takılır; anlam korunarak "parayla yapılan" yazılır (fiyat bilgisi değil, kapsam)
    haric = [temiz(t["haric"][0][0]), None, temiz(t["haric"][2][0]).replace("ücretli dizin kaydı", "parayla yapılan dizin kaydı"), temiz(t["haric"][3][0])]
    if len(haric) != len(t["haric"]):
        raise OlcumDurdu("Pilotun dışında listesi %d satır, teklif HARİÇ tablosu %d" % (len(haric), len(t["haric"])))
    gerek = [r[0] for r in t["erisim"]]
    # Pilotun üç evresi: teklifin ADIM SIRASI (teknik taban → sayfalar, şema, kayıt → yeniden ölçüm). İndeksler DAHİL
    # tablosunun (BEKLENEN ile doğrulanmış) sırasıdır; her kalem bir kez, eksiksiz.
    A = N.soz(n)
    EVRE = [("Önce · temel düzen", "Adres, başlık ve dil düzelir; yeni sayfalar sağlam bir zemine iner.", [5, 3, 4, 6]),
            ("Sonra · %s soruya %s cevap" % (A, A), "Teşhiste ölçülen eksiklerin karşılığı: her soru için kendi sayfası, soru-cevap bölümü ve etiket katmanı; ardından arama motorlarına kayıt.", [0, 1, 2, 7]),
            ("En son · yeniden ölçüm", "Aynı sorular aynı yöntemle yeniden sorulur; karar tabloya bakılarak verilir.", [8, 9])]
    if sorted(i for _, _, x in EVRE for i in x) != list(range(len(pilot))):
        raise OlcumDurdu("pilot evreleri DAHİL kalemlerini birebir kapsamıyor")
    evre_html = "".join('<h3 class="m-evre">%s</h3><p class="m-evre-ac">%s</p><ul class="m-liste">%s</ul>'
                        % (bas, ac, "".join("<li>%s %s</li>" % (pilot[i][0], k(*pilot[i][1])) for i in ids)) for bas, ac, ids in EVRE)
    if t["genislemez"]:
        otorite_not = ("Bu adım bugün satılmaz. Pilotun yeniden ölçümü bugünkü %s/%s tabanının üstüne çıkarsa konuşulur; çıkmazsa kapsam genişlemez."
                       % (N(taban1), N(taban2)))
    else:
        otorite_not = "Bu adım bugün satılmaz; pilotun öncesi ve sonrası tablosu gelince konuşulur."
    g = []
    adim_ad = ["Teşhis", "Pilot", "Otorite"]
    # merdiven: üç basamak, ilki dolu (teşhis bitti), ikincisi kesikli (sırada)
    basamak = []
    durum_ad = ["bitti", "sırada", "sonra"]
    for i, ad in enumerate(adim_ad):
        x, h = 20 + i * 110, 56 + i * 36
        y = 164 - h
        cls = ["bitti", "simdi", ""][i]
        basamak.append('<rect x="%d" y="%d" width="100" height="%d" rx="12" class="basamak %s"/>' % (x, y, h, cls))
        basamak.append('<text x="%d" y="%d" class="ad">%s %s</text><text x="%d" y="%d" class="not">%s</text>'
                       % (x + 12, 164 - 26, N(i + 1), ad, x + 12, 164 - 10, durum_ad[i]))
    # akış çizgisi basamakların ÜSTÜNDEN geçer, yazıyı kesmez; ok ucu yolun parçası (kur_ortak.sema ile aynı yöntem)
    hat = ('<path class="hat" style="--i:0" pathLength="1" d="M70 100 C 110 74, 150 66, 180 62 S 250 28, 282 22 l -7 -1 m 7 1 l -4 6"/>')
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Sonraki adımlar</span>'
             '<h1 data-giris="2">%s adım: teşhis bitti, sırada %s soruya %s cevap.</h1>' % (N(len(adim_ad)), N(n), N(s6))
             + '<p class="alt" data-giris="3">Her basamak bir öncekinin kanıtıyla kazanılır. Pilotun sonucu gelmeden son adım başlamaz; onay önce küçük ve ölçülebilir bir işe verilir. %s</p>'
             % k("UXM1QkBn")
             + '<svg class="sema m-merdiven" data-giris="4" viewBox="0 0 360 170" role="img" aria-label="Basamaklar: Teşhis bitti, Pilot sırada, Otorite pilot sonucuna bağlı" xmlns="http://www.w3.org/2000/svg">'
             + "".join(basamak) + hat + "</svg></section>")
    e2 = v["skill"]
    g.append('<section class="bolum"><div class="m-adimlar">'
             '<div class="m-adim bitti acil"><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Teşhis</h2><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">bitti</span></div>'
             '<p class="duz">%s sayfa ölçüldü, %s soru Claude\'a %s ayrı ölçümde soruldu; Claude\'un aramalarında ilk ölçümde %s, ikincisinde %s tekil kaynak sayfa döndü. %s rakip ana sayfası denendi, %s\'%s ölçüldü. Ölçüm tablosu "Bugün ölçülen" sayfasında. %s</p></div>'
             % (N(1), N(e["sayfa"]), N(n), N.soz(v["claude_olcum"]), N(e["tekil"]), N(e2["claude"]["kaynak_url_tekil"]), N(e["rakip_denenen"]), N(e["rakip_olculen"]), ek(e["rakip_olculen"]), k("BitpU5y9", "DruFs8PM"))
             + '<div class="m-adim simdi"><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Pilot · %s kalem</h2><span class="rozetli">onayınızı bekliyor</span></div>'
             '%s<p class="m-not">Kalemler bu sırayla, tek tek uygulanır. %s</p></div>'
             % (N(2), N(len(pilot)), evre_html, k("TBhS34km", "y4NFj4Nv"))
             + '<div class="m-adim"><div class="ust-satir"><span class="no">%s</span><h2 class="gozetim" style="margin:0">Otorite</h2><span class="rozetli">pilot sonucuna bağlı</span></div>'
             '<ul class="m-liste soluk">%s</ul><p class="m-not">%s %s</p></div>'
             % (N(3), "".join("<li>%s</li>" % (x[0].upper() + x[1:]) for x in otorite), otorite_not, k("UXM1QkBn", "XJUqWH34", "kETG9fgX"))
             + "</div></section>")
    g.append('<section class="bolum"><h2 class="gozetim">Sizden gereken %s şey</h2><ul class="m-liste acil">%s</ul>'
             '<p class="m-not">Erişim sizin kontrolünüzde kalan ortak bir hesapla verilir. Sayaç %s.%s %s</p></section>'
             % (N(len(gerek)), "".join("<li>%s</li>" % x for x in gerek), sayac_cumle(N, t), kalan_cumle(N, t), k("y4NFj4Nv", "waxH48FI")))
    g.append('<section class="bolum"><h2 class="gozetim">Pilotun dışında</h2><ul class="m-liste soluk acil">%s</ul>'
             '<p class="m-not">Yazılı olmayan şey varsayılır; bu yüzden dışarıda kalanlar da yazılıdır. %s</p></section>'
             % ("".join("<li>%s</li>" % (N.metin(x) if x is not None else "Otorite adımının %s kalemi (yukarıda, %s. adım)" % (N(len(otorite)), N(3))) for x in haric), k("y4NFj4Nv")))
    g.append('<section class="bolum"><h2 class="gozetim">Zaman</h2><p class="gorunen acil">Tarih verilmez. Arama motorlarının yeni sayfayı işlemesi için dersin verdiği süre en çok %s saat; '
             'yapay zekâ cevaplarının değişmesi için ders süre vermiyor, burada da gün yazılmıyor. Verilen şey yeniden ölçümdür. %s</p></section>'
             % (N(saat48), k("biCkn4qo", "BitpU5y9")))
    bicim = bicim_metin(N, t)
    g.append('<section class="m-son"><p>Pilotun kapsamını ve %s %s dakikada birlikte yürümek için. %s</p><a class="pill" href="%s">%s dakikalık incelemeyi seçin</a></section>'
             % (bicim, N(onbes(t)), k("yyEb2XrU", "FgQyJrmB"), c["randevu"], N(onbes(t))))
    return "".join(g)

def kart_sayisi(kid, desen):
    kart = kart_yolu(kid)
    m = re.search(desen, kart.read_text(encoding="utf-8")) if kart else None
    if not m:
        raise OlcumDurdu("kartta sayı bulunamadı: %s %r" % (kid, desen))
    return int(m.group(1))

def akis_satirlari(S, v):
    """Çalışma sayfasının satırları: yalnız bu müşterinin kayıt dizinlerinden. Her alan kayıttan."""
    N, e, s, mo, t = S.N, v["elle"], v["skill"], v["motor"], v["teklif"]
    n = len(e["sorgular"])
    R = []
    def su(sn):
        return (N.sure(sn), sn)
    def satir(an, robot, is_, sure, olcu, ders, durum, maliyet=None):
        sn = None
        if isinstance(sure, tuple):
            sure, sn = sure
        R.append({"an": an.replace(tzinfo=None) if an.tzinfo else an, "robot": robot, "is": is_, "sure": sure, "sn": sn, "olcu": olcu,
                  "ders": ders, "durum": durum, "maliyet": maliyet})
    satir(e["bas"], "kurulum", "İlk teşhis: sitenin %s sayfası ölçüldü; %s soru web araması yapan Claude'a soruldu; %s rakip ana sayfası denendi, %s'%s ölçüldü%s."
          % (N(e["sayfa"]), N(n), N(e["rakip_denenen"]), N(e["rakip_olculen"]), ek(e["rakip_olculen"]),
             ("; %s'%s açılmadı (HTTP %s), sebebi ölçülemedi" % (N(len(e["rakip_hata"])), ek(len(e["rakip_hata"])), ", ".join(N.metin(x) for x in e["rakip_hata"])))
             if e["rakip_hata"] else ""),
          su((e["bit"] - e["bas"]).total_seconds()), "%s çağrı · %s arama · %s tekil kaynak · Supervise %s/%s"
          % (N(e["cagri"]), N(e["arama"]), N(e["tekil"]), N(sum(e["cevapta"])), N(n)),
          ("BitpU5y9", "nbjnnQSi"), "aligned", e["maliyet"])
    if any(e["kota"]):
        satir(e["damga"], "kurulum", "Sapma kaydı: %s. soruda motorun arama hakkı doldu, cevap aramasız yazıldı. Bu soru ikinci ölçümde aramayla yeniden soruldu."
              % ", ".join(N(i + 1) for i in range(n) if e["kota"][i]), "", "", ("XJUqWH34",), "drifted")
    satir(s["api_bas"], "kurulum", "Yeniden ölçüm: aynı %s soru Claude'a ikinci kez soruldu." % N(n),
          su((s["api_bit"] - s["api_bas"]).total_seconds()),
          "%s arama · %s tekil kaynak · Supervise %s/%s" % (N(s["claude"]["arama"]), N(s["claude"]["kaynak_url_tekil"]), N(s["claude"]["cevapta"]), N(s["claude"]["sorgu"])),
          ("BitpU5y9",), "aligned", s["claude"]["maliyet_usd"])
    satir(s["tar_bas"], "kurulum", "Perplexity: %s soru oturumsuz tarayıcıyla soruldu." % N(s["perplexity"]["sorgu"]),
          su((s["tar_bit"] - s["tar_bas"]).total_seconds()),
          "%s kaynak adres · firma sayan cevap %s/%s · Supervise %s/%s" % (N(s["perplexity"]["kaynak_url_tekil"]), N(s["perplexity"]["firma_sayan_cevap"]),
                                                                           N(s["perplexity"]["sorgu"]), N(s["perplexity"]["cevapta"]), N(s["perplexity"]["sorgu"])),
          ("BitpU5y9",), "aligned", 0.0)
    if "google-aio" in s["ilk_deneme"]:
        satir(s["ilk_deneme"]["google-aio"], "kurulum", "Google yapay zekâ özeti denendi: arama sayfası robot doğrulaması istedi. Doğrulamayı çözmek robotlara yasak; ölçülmedi.",
              "", "", ("BitpU5y9",), "incomplete")
    if "chatgpt" in s["ilk_deneme"]:
        satir(s["ilk_deneme"]["chatgpt"], "kurulum", "ChatGPT ilk deneme: sayfa beklenen sürede açılmadı; ölçülmedi, sonra yeniden başlatıldı.", "", "", ("BitpU5y9",), "incomplete")
    ko = s["kontrol"]
    satir(ko["damga"], "kurulum", "Site ikinci kez ölçüldü: %s adres, hız %s kez." % (N(ko["adres"]), N(ko["lh_kosu"])),
          su(ko["sure"]), "%s istek" % N(ko["istek"]), ("scUvUjUp", "TBhS34km"), "aligned")
    satir(t["an"], "satış", "Kapsam yazıldı: pilotta %s kalem dahil, %s başlık hariç; sizden %s girdi, incelemede konuşulacak %s madde daha." % (N(len(t["dahil"])), N(len(t["haric"])), N(len(t["erisim"])), N(len(t["gerek"]) - len(t["erisim"]))),
          "", "", ("y4NFj4Nv", "UXM1QkBn"), "aligned")
    satir(s["karsilastirma_an"], "kurulum", "%s Claude ölçümü yan yana kondu: %s sorunun %s'%s sonuç aynı." % (N.soz(v["claude_olcum"], buyuk=True), N(n), N(v["ayni_sonuc"]), bulunma(v["ayni_sonuc"])), "", "", ("XJUqWH34",), "aligned")
    cu = s["curutme"]
    satir(cu["an"], "denetçi", "Bağımsız çürütme: ayrı bir denetçi %s iddiayı yeniden hesapladı, %s uyuşmazlık buldu; %s'%s düzeltildi, ikinci turda %s kalan ve %s yeni hata da düzeltildi."
          % (N(cu["iddia"]), N(cu["uyusmazlik"]), N(cu["duzelen"]), ek(cu["duzelen"]), N(cu["kalan"]), N(cu["yeni"])),
          su(cu["sure"]), "%s tur" % N(2), ("ormd8kWA", "XJUqWH34"), "drifted")
    to = s["telefon_ozet"]
    if to.is_file():
        satir_sayisi = len(re.findall(r"^\d+\. \*\*", oku_metin(to), re.M))
        satir(mtime(to), "kurulum", "Telefon görüşmesinin özeti yazıldı: %s satır, en az bir sayı." % N(satir_sayisi), "", "", ("waxH48FI",), "aligned")
    g = mo["gemini"]
    if g["durum"] == "olculemedi":
        satir(g["an"], "kurulum", "Gemini: %s soru denendi; %s. Ölçülmedi." % (N(n), g["kisa"]), "", "", ("BitpU5y9",), "incomplete")
    gr = mo["grok"]
    if gr["durum"] == "olculemedi":
        satir(gr["an"], "kurulum", ("Grok: ilk soru %s kez gönderildi; %s. Ölçülmedi." % (N.soz(gr["deneme"]), gr["kisa"])) if gr.get("deneme")
              else "Grok: %s. Ölçülmedi." % gr["kisa"], "", "", ("BitpU5y9",), "incomplete")
    ch = mo["chatgpt"]
    if ch["durum"] == "suruyor":
        satir(ch["an"], "kurulum", "ChatGPT: %s soru sırayla soruluyor, %s tanesi kaydedildi." % (N(n), N(ch["ham"])),
              "", "%s/%s" % (N(ch["ham"]), N(n)), ("BitpU5y9",), "suruyor")
    elif ch["durum"] == "olculdu":
        havuz = sum(ch["havuz"].values())
        satir(ch["an"], "kurulum", "ChatGPT: %s soru web araması açık, her biri yeni sohbette soruldu.%s"
              % (N(ch["olculen"]), (" Sitenizin %s sayfası arama havuzuna girdi, cevaba seçilmedi." % N(havuz)) if havuz else ""),
              su((ch["bit"] - ch["an"].replace(tzinfo=None)).total_seconds()) if ch.get("bit") else "",
              "Supervise %s/%s · %s alıntı, %s\'%s sizin" % (N(ch["anilan"]), N(ch["olculen"]), N(ch["alinti"]), N(ch["alintida"]), ek(ch["alintida"]))
              if ch.get("alinti") is not None else "Supervise %s/%s" % (N(ch["anilan"]), N(ch["olculen"])),
              ("BitpU5y9", "tgbi10vb"), "aligned")
    satir(v["simdi"], "site", "Site robotu bu %s sayfayı kayıtlardan bastı: sayfadaki her sayı bir kayıt dosyasına bağlı; kaydı olmayan sayı çıkarsa basım durur." % N.soz(len(YOLLAR)), "", "", ("XJUqWH34", "01M0NN6T75ASMN56TZDXAKKQAB"), "aligned")
    return sorted(R, key=lambda x: x["an"])

HUKUM = {"aligned": "bitti", "drifted": "saptı, düzeltildi", "incomplete": "eksik", "suruyor": "sürüyor"}

def sayfa_robotlar(S, v, maliyet=False):
    N = S.N
    R = akis_satirlari(S, v)
    say = collections.Counter(r["durum"] for r in R)
    ilk, son = R[0]["an"], R[-1]["an"]
    robotlar = sorted({r["robot"] for r in R})
    g = []
    g.append('<section class="m-hero bolum"><span class="gozetim" data-giris="1">Çalışan robotlar · izleme</span>'
             '<h1 data-giris="2">%s için %s kayıt: her satır bir robotun gerçek işi.</h1>' % (v["c"]["ad"], N(len(R)))
             + '<p class="alt" data-giris="3">%s ile %s arasında %s robot çalıştı. Saptığı ve eksik kalan yerler de burada, çünkü ayıklanmış kayıt güven vermez. Sayfa her yeni kayıtta yeniden basılır. %s</p>'
             % (N.saat(ilk), N.saat(son), N(len(robotlar)), k("SJ9l98kf", "DruFs8PM"))
             + '<div class="m-sayilar" data-giris="4">'
             + "".join('<div class="m-sayi%s"><b>%s</b><span>%s</span></div>' % (" sifir" if d in ("drifted", "incomplete") else "", N(say.get(d, 0)), HUKUM[d])
                       for d in ("aligned", "drifted", "incomplete", "suruyor"))
             + "</div></section>")
    def li(r, i):
        m = ""
        if maliyet and r["maliyet"] is not None:
            m = ' · <span class="maliyet">%s $</span>' % N(r["maliyet"], 2)
        alt = " · ".join(x for x in (r["sure"], r["olcu"]) if x) + m
        return ('<li%s style="--n:%d"><time>%s</time><i class="hukum h-%s">%s</i><span class="robot-adi">%s</span>'
                '<span class="is">%s</span>%s<span class="m-kler">%s</span></li>'
                % (' data-n="%d"' % i if i is not None and i < 3 else "", i or 0, N.saat(r["an"]), r["durum"], HUKUM[r["durum"]],
                   r["robot"], r["is"], ('<span class="m-olcu">%s</span>' % alt) if alt else "", k(*r["ders"])))
    dag = "".join('<i class="d-%s" style="width:%.2f%%"></i>' % (d, 100.0 * say[d] / len(R)) for d in ("aligned", "drifted", "incomplete", "suruyor") if say.get(d))
    g.append('<section class="bolum"><h2 class="gozetim">Kayıt akışı</h2><div class="kosu m-akis acil">'
             '<div class="kosu-ust"><span class="rozetli olcum" role="note" aria-label="Recla\'nın kendi ölçümü">%s kayıttan %s\'%s bitti</span>'
             '<span>%s saptı · %s eksik · %s sürüyor</span></div>'
             '<div class="m-dagilim" role="img" aria-label="Durum dağılımı: %s bitti, %s saptı, %s eksik, %s sürüyor">%s</div>'
             '<ul class="kosu-liste">%s</ul></div></section>'
             % (N(len(R)), N(say.get("aligned", 0)), ek(say.get("aligned", 0)), N(say.get("drifted", 0)), N(say.get("incomplete", 0)), N(say.get("suruyor", 0)),
                N(say.get("aligned", 0)), N(say.get("drifted", 0)), N(say.get("incomplete", 0)), N(say.get("suruyor", 0)), dag,
                "".join(li(r, i) for i, r in enumerate(reversed(R)))))
    g.append('<section class="bolum"><h2 class="gozetim">Bu sayfa nasıl güncellenir</h2><p class="gorunen acil">Yeni bir kayıt düştüğünde sayfa kayıtlardan yeniden basılır; '
             'elle yazılmış satır yoktur. Sayfa açıkken dakikada bir yeni basım olup olmadığına bakar; varsa üstte haber verir. '
             'Robot çalışırken satırın kendiliğinden akması ise inşa ediliyor; o gelene kadar üstteki "son kaynak kaydı" saati ölçümün anıdır. %s</p>'
             '<p class="m-not">Satırlar işi ve sonucu anlatır, kullanılan yazılımın adını değil. %s Teşhis belgesindeki %s iddiayı, işi yapan robottan ayrı bir denetçi robot yeniden hesapladı; o turun sapmaları da yukarıda. %s</p></section>'
             % (k("CS Sales L10", "IcFneFCE"), k("oAsDFGO7"), N(v["skill"]["curutme"]["iddia"]), k("ormd8kWA", "XJUqWH34")))
    return "".join(g)

def ek_in(n):
    """İyelik + tamlayan: 6'sının · 5'inin · 3'ünün (ek()'in son ünlüsüyle uyum)."""
    e_ = ek(n)
    return e_ + "n" + e_[-1] + "n"

def ek(n):
    """Belirtme/iyelik eki (…'i bitti): son rakamın okunuşuna göre (bir·iki·üç…, on→u)."""
    n = int(n)
    if n % 10:
        return {1: "i", 2: "si", 3: "ü", 4: "ü", 5: "i", 6: "sı", 7: "si", 8: "i", 9: "u"}[n % 10]
    if n == 0:
        return "ı"                                   # sıfır → sıfırı
    if n % 100:
        return {10: "u", 20: "si", 30: "u", 40: "ı", 50: "si", 60: "ı", 70: "i", 80: "i", 90: "ı"}[n % 100]
    return "ü" if n % 1000 else "i"                  # yüz → yüzü · bin → bini

def kacinda(N, x, toplam):
    """'18 sayfanın hiçbirinde' (x == toplam, olumsuz cümle) · değilse '18 sayfanın 12'sinde'."""
    return "hiçbirinde" if x == toplam else "%s'%s" % (N(x), bulunma(x))

def bulunma(n):
    """'6 sorunun 6'sında' · '18 sayfanın 18'inde' · '0'ında': iyelik + bulunma, ünlü uyumuyla."""
    e = ek(n)
    return e + ("nda" if e[-1] in "ıu" else "nde")

# ——— kapılar ———————————————————————————————————————————————————————————————————————————————
ARAC = ["curl", "wget", "lighthouse", "chromium", "headless", "nginx", "next.js", "nextjs", "python", "javascript",
        "anthropic", "opus", "sonnet", "haiku", "openai", "websearch", "semrush", "ahrefs", "zapier", "supabase",
        "vercel", "netlify", "cloudflare", "github", "playwright", "puppeteer", "selenium", "postgres", "n8n", "npx",
        "kasa.sh", "claude in chrome", "json-ld", "jsonld", "claude-", "gemini-"]
BIZ = ["bizim", "bizden", "bize ", "bizi ", "bizce", "bizde", "yaptık", "ölçtük", "kurduk", "gördük", "bulduk", "sorduk",
       "aldık", "yazdık", "verdik", "söyledik", "çıkardık", "geliştirdik", "düzelttik", "başardık", "öğrendik", "yaptığımız",
       "yapıyoruz", "ölçüyoruz", "ediyoruz", "diyoruz", "biliyoruz", "sunuyoruz", "veriyoruz", "yapacağız", "ölçeceğiz",
       "edeceğiz", "vereceğiz", "göstereceğiz", "istiyoruz", "öneriyoruz", "ekibimiz", "robotlarımız"]
FIYAT = re.compile(r"\$|\busd\b|₺|\btl\b|dolar|lira|fiyat|ucret|bedava|indirim|odeme", re.I)
EPOSTA = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
# 23 Eyl: eski desen "0" ardından ayraç istiyordu; "0535 207 26 06" (ayraçsız cep biçimi) KAÇIYORDU. Ayraç artık isteğe bağlı.
# Unvan: OLGULAR sat. 30 "sitede kişi adı/unvan basılmaz". Katlanmış metinde, sözcük başında aranır (CLAUDE.md §1-2).
UNVAN = ["genel mudur", "mudur", "baskan", "direktor", "ceo", "yonetim kurulu"]
TELEFON = re.compile(r"(?:\+90[\s.\-]?|(?<!\d)0[\s.\-(]?)\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{2}[\s.\-]?\d{2}(?!\d)")

def gorunen_metin(doc, musteri_sozu=True):
    x = re.sub(r"<script\b.*?</script>", " ", doc, flags=re.S)
    x = re.sub(r"<style\b.*?</style>", " ", x, flags=re.S)
    x = re.sub(r'<code class="k">.*?</code>', " ", x, flags=re.S)
    x = re.sub(r'<span class="maliyet">.*?</span>', " ", x, flags=re.S) if musteri_sozu is None else x
    if not musteri_sozu:
        x = re.sub(r'<q class="musteri">.*?</q>', " ", x, flags=re.S)
    x = re.sub(r"<[^>]+>", " ", x)
    return html.unescape(x)

def kapilar(doc, ad, N, v, sozluk_ad):
    hata = []
    if doc.count('<meta name="robots" content="noindex,nofollow">') != 1:
        hata.append("noindex,nofollow meta 1 değil")
    if len(re.findall(r"<h1\b", doc)) != 1:
        hata.append("h1 sayısı %d" % len(re.findall(r"<h1\b", doc)))
    cta = set(re.findall(r'<a class="pill[^"]*" href="([^"]+)"', doc))
    if len(cta) > 1:
        hata.append("CTA hedefi %d: %s" % (len(cta), sorted(cta)))
    soz_blok = re.search(r"window\.RC_SOZ=.*?;\n", doc, re.S)
    govde_disi_soz = doc.replace(soz_blok.group(0), "") if soz_blok else doc
    if "\u2014" in govde_disi_soz:
        hata.append("em dash %d" % govde_disi_soz.count("\u2014"))
    gm = gorunen_metin(doc)
    kg = katla(gorunen_metin(doc, musteri_sozu=False))
    for a in ARAC:
        if katla(a) in kg:
            hata.append("araç adı: %s" % a)
    for b in BIZ:
        if re.search(r"(?<![a-z])" + re.escape(katla(b)), kg):
            hata.append("biz dili: %s" % b.strip())
    if re.search(r"(?<![a-z])biz(?![a-z])", kg):
        hata.append("biz dili: biz")
    fy = gorunen_metin(doc, musteri_sozu=None)
    if FIYAT.search(katla(fy)):
        hata.append("fiyat izi: %r" % FIYAT.search(katla(fy)).group(0))
    # İletişim bilgisi yalnız mektubun imzasında ve yalnız OLGULAR'daki Recla değerleri; başka her e-posta/telefon DUR.
    gm_ilet = gm
    if ad == "e-posta":
        ol = v["olgu"]
        imza = re.search(r'<p class="m-imzali">(.*?)</p>', doc, re.S)
        imza_metin = html.unescape(re.sub(r"<[^>]+>", " ", imza.group(1))) if imza else ""
        if not all(x in imza_metin for x in (ol["kurucu"], ol["eposta"], ol["telefon"])):
            hata.append("imza eksik: OLGULAR'daki kurucu, e-posta ve telefon imzada değil")
        gm_ilet = gm_ilet.replace(imza_metin, " ") if imza_metin else gm_ilet
        # waxH48FI: sekiz satır; maliyet satırında (3.) en az bir sayı
        ol_blok = re.search(r'<ol class="m-satirlar">(.*?)</ol>', doc, re.S)
        lis = re.findall(r"<li>(.*?)</li>", ol_blok.group(1), re.S) if ol_blok else []
        if len(lis) != len(OZET_BASLIK):
            hata.append("özet %d satır (waxH48FI: %d)" % (len(lis), len(OZET_BASLIK)))
        elif not re.search(r"\d", re.sub(r'<code class="k">.*?</code>|<span class="no"[^>]*>.*?</span>', " ", lis[2])):
            hata.append("maliyet satırında sayı yok (waxH48FI: en az bir)")
        if doc.count('id="m-ilet-metin"') != 1:
            hata.append("iletilebilir paragraf 1 değil")
    if EPOSTA.search(gm_ilet):
        hata.append("e-posta: %s" % EPOSTA.search(gm_ilet).group(0))
    if TELEFON.search(gm_ilet):
        hata.append("telefon: %s" % TELEFON.search(gm_ilet).group(0))
    yasak_ad = v["tel"]["yasak_ad"]
    if yasak_ad and katla(yasak_ad) in katla(doc):
        hata.append("kişi adı sayfada: karar verenin adı")
    for u in UNVAN:
        if re.search(r"(?<![a-z])" + re.escape(u), kg):
            hata.append("unvan sayfada: %s" % u)
            break
    if YASAK_KAYNAK.search(doc):
        hata.append("kaynağın özel adı: %s" % YASAK_KAYNAK.search(doc).group(0))
    for kid in re.findall(r'<code class="k">([^<]+)</code>', doc):
        if kid not in sozluk_ad:
            hata.append("ölü çip: %s" % kid)
    ust_ = re.search(r'<header class="ust[^"]*">.*?</header>', doc, re.S)
    if ust_ and any(a in katla(re.sub(r"<[^>]+>", " ", ust_.group(0))) for a in ALT_YASAK):
        hata.append("işarette araç adı")
    elif isaret_musteri() not in doc:
        hata.append("tek marka: landing işareti (üçgen + Recla) yok")
    # Claude'a "firmaları say" yönergesi verildiyse, firma sayımını anlatan iki sayfa bunu söylemeli (XJUqWH34: proxy saklanmaz)
    if v.get("firma_istendi") and ad in ("index", "musteri-ozet") and "adıyla sayması istendi" not in gm:
        hata.append("yönerge gizli: Claude'dan firma sayması istendiği yazılmamış")
    # 7. tur B3: çizelgede metin onayı sonraki dilimdeyse "bu N şey gelince başlar" ve "başlamak için sizden" yanlış olur.
    if v["teklif"].get("onay_sonra") and re.search(r"bu \S+ sey (gelince|geldiginde) baslar|baslamak icin sizden", kg):
        hata.append("sayaç cümlesi: metin onayı çizelgede sonraki dilimde, sayaç ilk girdilerle başlar")
    # 7. tur B1: kapsam 22:07'de yazılı (teklif); "incelemede yazıya geçer/konuşulur" listesine girmez.
    if re.search(r"kapsam[^.]*incelemede (yaziya gecer|konusulur)", kg):
        hata.append("kapsam incelemede yazılacak denmiş: kapsam kayıtta yazılı")
    # 2. tur (denetçi): 12-MAGICIAN §4 edilgen "okundu" yok · çürütülen iddia geri dönmez · aramada dönen sayfa "taranmış" sayılmaz
    if re.search(r"(?<![a-z])okundu", kg):
        hata.append("edilgen okundu (12-MAGICIAN §4)")
    if any(x.get("kendi_sayfasi") for x in v["skill"].get("kapsama", [])) and re.search(r"hicbirinin kendi (sayfasi|adresi) yok", kg):
        hata.append("çürütülen iddia: hedef sorulardan birinin kendi sayfası var (teslim.md sat. 20)")
    if re.search(r"kaynak (sayfa|adres)\w* (tarandi|taradi)", kg):
        hata.append("fiil: kaynak sayfalar motorun aramasında döndü, taranmadı")
    # kayıtsız sayı: görünen metindeki her rakam öbeği N()/V() ile basılmış olmalı
    kayitsiz = sorted({t for t in re.findall(r"\d+(?:[.,:]\d+)*", gm) if t not in N.kayit})
    if kayitsiz:
        hata.append("kayıtsız sayı (elle yazılmış olabilir): %s" % kayitsiz[:10])
    yazili = sorted({m.group(0) for m in SOZ_DESEN.finditer(katla(gm)) if str(SOZ_SAYI[m.group(1)]) not in N.kayit})
    if yazili:
        hata.append("kayıtsız yazıyla sayı: %s" % yazili[:10])
    hata += onizleme_hatalari(doc, N, v)
    if hata:
        raise KapiKaldi("%s: %s. Sayfa BASILMADI." % (ad, " · ".join(hata)))
    return True

# ——— önizleme kapıları: og/twitter metinleri + kart (öz-denetim 9. tur) ————————————————————————————
# Görünen metin kapısı <head>'i görmüyordu: önizleme kartı dokuz tur denetimsiz kaldı. Aynı kurallar burada, artı iki:
# "sen" hitabı yok (portalın dili "siz") ve "ders" sözcüğü yok (standart ad "kaynak izi"). Katlanmış metinde, sözcük başında (CLAUDE.md §1-2).
SEN = re.compile(r"(?<![a-z])(sen|senin|sana|seni|sende|senden|seninle)(?![a-z])")
# siz izi: "siz/sizin/size…" ya da 2. çoğul eki (-(ı)nız/-(u)nuz: onayınız · sitenizde · görünüyorsunuz). Bilinen geniş eşleşme: "deniz".
SIZ = re.compile(r"(?<![a-z])siz|[a-z]n(?:iz|uz)")
DERS = re.compile(r"(?<![a-z])ders")

def meta(doc, ad):
    return [html.unescape(x) for x in re.findall(r'<meta (?:property|name)="%s" content="([^"]*)">' % re.escape(ad), doc)]

def dil_hatalari(metin, N, v, yer):
    h, kt = [], katla(metin)
    if "—" in metin or "–" in metin:
        h.append("%s: em/en dash" % yer)
    if SEN.search(kt):
        h.append("%s: sen dili (%s)" % (yer, SEN.search(kt).group(0)))
    if DERS.search(kt):
        h.append("%s: 'ders' kelimesi (standart ad: kaynak izi)" % yer)
    if any(re.search(r"(?<![a-z])" + re.escape(katla(b)), kt) for b in BIZ) or re.search(r"(?<![a-z])biz(?![a-z])", kt):
        h.append("%s: biz dili" % yer)
    if FIYAT.search(kt):
        h.append("%s: fiyat izi" % yer)
    if any(katla(a) in kt for a in ARAC):
        h.append("%s: araç adı" % yer)
    adlar = [x for x in (v["tel"]["yasak_ad"], v["olgu"]["kurucu"]) if x]
    if any(katla(x) in kt for x in adlar):
        h.append("%s: kişi adı" % yer)
    if any(re.search(r"(?<![a-z])" + re.escape(u), kt) for u in UNVAN):
        h.append("%s: unvan" % yer)
    if YASAK_KAYNAK.search(metin) or EPOSTA.search(metin) or TELEFON.search(metin):
        h.append("%s: kaynağın özel adı ya da iletişim bilgisi" % yer)
    kayitsiz = sorted({t for t in re.findall(r"\d+(?:[.,:]\d+)*", metin) if t not in N.kayit})
    if kayitsiz:
        h.append("%s: kayıtsız sayı %s" % (yer, kayitsiz[:5]))
    if any(str(SOZ_SAYI[m.group(1)]) not in N.kayit for m in SOZ_DESEN.finditer(kt)):
        h.append("%s: kayıtsız yazıyla sayı" % yer)
    return h

def onizleme_hatalari(doc, N, v):
    og, c, h = v.get("og") or {}, v["c"], []
    t, d, im = meta(doc, "og:title"), meta(doc, "og:description"), meta(doc, "og:image")
    if len(t) != 1 or len(d) != 1 or len(im) != 1:
        return ["önizleme: og:title, og:description ve og:image birer tane değil"]
    t, d, im = t[0], d[0], im[0]
    if not og.get("url") or im != og["url"] or "og-cover" in im:
        h.append("önizleme görseli müşterinin kartı değil: %s" % im)
    if meta(doc, "twitter:image") != [im]:
        h.append("önizleme: twitter:image og:image ile aynı değil")
    if meta(doc, "twitter:card") != ["summary_large_image"]:
        h.append("önizleme: twitter:card summary_large_image değil")
    if meta(doc, "og:image:width") != [str(OG_EN)] or meta(doc, "og:image:height") != [str(OG_BOY)]:
        h.append("önizleme: og:image boyutu %d×%d yazılmamış" % (OG_EN, OG_BOY))
    if "%s için hazırlandı" % c["ad"] not in t:
        h.append("önizleme başlığı müşteriye özel değil: '%s için hazırlandı' yok" % c["ad"])
    if len(t) > 60 or len(d) > 160:
        h.append("önizleme uzunluğu: başlık %d/60, açıklama %d/160 (TBhS34km)" % (len(t), len(d)))
    if not SIZ.search(katla(d)):
        h.append("önizleme açıklamasında siz dili yok")
    return h + dil_hatalari(" ".join([t, d] + meta(doc, "og:image:alt")), N, v, "önizleme")

def kart_kapisi(kart, N, v, eposta_doc):
    """Kart: tek marka işareti, '<ad> için hazırlandı', mektubun h1'i birebir, en az bir ölçülen oran; dil kuralları."""
    c, h = v["c"], []
    if isaret_musteri() not in kart:
        h.append("kart: tek marka: landing işareti (üçgen + Recla) yok")
    if "%s için hazırlandı" % c["ad"] not in kart:
        h.append("kart: '%s için hazırlandı' yok" % c["ad"])
    h1_doc = re.search(r"<h1\b[^>]*>(.*?)</h1>", eposta_doc, re.S)
    h1_kart = re.findall(r"<h1>(.*?)</h1>", kart, re.S)
    if not h1_doc or h1_kart != [h1_doc.group(1)]:
        h.append("kart: mektubun h1'i değil")
    if not re.search(r'<div class="og-sayi[^"]*"><b>\d+/\d+</b>', kart):
        h.append("kart: ölçülen oran yok")
    h += dil_hatalari(gorunen_metin(kart), N, v, "kart")
    if h:
        raise KapiKaldi("önizleme kartı: %s. Kart BASILMADI." % " · ".join(h))
    return True

# ——— bas ——————————————————————————————————————————————————————————————————————————————————
def uret(slug, maliyet=False):
    v = topla(slug)
    N = Sayilar()
    S = Sayfa(slug, v["c"], N)
    govdeler = {
        "index": ("%s · yapay zekâ görünürlüğü durumu · Recla" % v["c"]["ad"],
                  "%s için tek ekranda durum: %s soruda ölçülen görünürlük, sıradaki adım ve çalışan robotlar." % (v["c"]["ad"], N.soz(len(v["elle"]["sorgular"]))), sayfa_index(S, v)),
        "musteri-ozet": ("%s · bugün ölçülen: motor motor, soru soru · Recla" % v["c"]["ad"],
                         "%s hizmet sorusunda motor motor ölçüm, sayılan firmalar ve sitede ölçülen bulgular." % N.soz(len(v["elle"]["sorgular"]), buyuk=True), sayfa_ozet(S, v)),
        "next-steps": ("%s · sonraki adımlar: teşhis, pilot, otorite · Recla" % v["c"]["ad"],
                       "Teşhis bitti; pilot %s soruya %s cevap; otorite pilot sonucuna bağlı. Sizden gerekenler ve kapsam dışı." % (N.soz(len(v["elle"]["sorgular"])), N.soz(v["pilot_sayfa"])), sayfa_adimlar(S, v)),
        "e-posta": ("%s · görüşme özeti ve sonraki adım · Recla" % v["c"]["ad"],
                    "Telefon görüşmesinin özeti: %s soruda ölçülen durum, sonraki adım ve kimin ne yapacağı." % N.soz(len(v["elle"]["sorgular"])), sayfa_eposta(S, v)),
        "working-robots": ("%s · çalışan robotlar: kayıt akışı · Recla" % v["c"]["ad"],
                           "Bu iş için koşan robotların gerçek kayıtları: saat, iş, süre, sonuç; saptığı ve eksik kalan yerler dahil.", sayfa_robotlar(S, v, maliyet)),
    }
    an = an_bandi(N, v)
    kullanilan = set()
    for _, _, gv in govdeler.values():
        kullanilan |= set(re.findall(r'<code class="k">([^<]+)</code>', gv))
    kullanilan |= {"SJ9l98kf", "LjQsq9C8"}
    kullanilan_kart = {x for x in kullanilan if not x.startswith("CS ")}
    ad_, soz_, v["soz_kaynak"] = ders_sozlugu(kullanilan_kart)
    for x in kullanilan - kullanilan_kart:
        if x not in CS_EK:
            raise KapiKaldi("ölü çip: %s sözlükte yok" % x)
        ad_[x], soz_[x] = cs_sozu(x)
        v["soz_kaynak"][x] = CS_EK[x][0]
    cta = "%s dakikalık inceleme" % N(onbes(v["teklif"]))
    # Önizleme kartı mektubun ilk ekranından; görselin adresi kartın özetini taşır (kart değişince önizleme önbelleği de tazelenir)
    oge = kart_ogeleri(govdeler["e-posta"][2])
    kart = onizleme_karti(v["c"], oge)
    sha = hashlib.sha256(kart.encode("utf-8")).hexdigest()
    og_metin, og_alt = og_metinleri(S, v, oge)
    v["og"] = {"kart": kart, "sha": sha, "url": "https://recla.app/%s/%s?v=%s" % (slug, OG_DOSYA, sha[:12]), "metin": og_metin, "alt": og_alt}
    sayfalar = {}
    for a, (title, desc, gv) in govdeler.items():
        doc = iskelet(S, a, title, desc, gv, cta, an, dict(sorted(ad_.items())), dict(sorted(soz_.items())),
                      JS_KOPYALA if a == "e-posta" else "",
                      og={"title": og_metin[a][0], "desc": og_metin[a][1], "image": v["og"]["url"], "alt": og_alt})
        sayfalar[a] = doc
    return sayfalar, N, v, ad_

def iz_kapisi(sayfalar):
    """7. tur K1: mektubun izindeki her kaydın hükmü, çalışan robotlar sayfasında aynı saatteki kayıtlardan birininkiyle aynı
    olmalı (6. turda 22:50 çürütmesi mektupta "bitti", robotlar sayfasında "saptı, düzeltildi" basılmıştı)."""
    desen = r'<time>([^<]+)</time><i class="hukum h-(\w+)">'
    mk = re.search(r'<div class="kosu m-akis acil m-iz">(.*?)</div>', sayfalar["e-posta"], re.S)
    iz = re.findall(desen, mk.group(1)) if mk else []
    rb = collections.defaultdict(set)
    for zm, hk in re.findall(desen, sayfalar["working-robots"]):
        rb[zm].add(hk)
    ortak = [(zm, hk) for zm, hk in iz if zm in rb]
    if not ortak:
        raise KapiKaldi("iz hükmü: mektubun izi ile çalışan robotlar sayfasının ortak kaydı yok; kapı ölçemez")
    ayri = [(zm, hk, sorted(rb[zm])) for zm, hk in ortak if hk not in rb[zm]]
    if ayri:
        raise KapiKaldi("iz hükmü: mektup ile çalışan robotlar aynı kayda farklı hüküm veriyor: %s. Sayfa BASILMADI." % ayri)
    return len(ortak)

def kapi_hepsi(sayfalar, N, v, ad_):
    for a, doc in sayfalar.items():
        kapilar(doc, a, N, v, ad_)
    iz_kapisi(sayfalar)
    kart_kapisi(v["og"]["kart"], N, v, sayfalar["e-posta"])

def yaz(slug, sayfalar, og):
    hedef = HEDEF / slug
    hedef.mkdir(parents=True, exist_ok=True)
    # Önce görsel: basılamazsa sayfalar da yazılmaz (sayfa, var olmayan bir kartı göstermez)
    og_yol, og_yeni = og_bas(slug, og)
    out = [(str(og_yol.relative_to(HEDEF)) + (" · yeniden basıldı" if og_yeni else " · kart aynı, dokunulmadı"), og_yol.stat().st_size)]
    for a, doc in sayfalar.items():
        p = hedef / ("%s.html" % a)
        p.write_text(doc, encoding="utf-8")
        out.append((str(p.relative_to(HEDEF)), len(doc.encode("utf-8"))))
    # sitemap ve diğer sayfalar: bu sayfalara bağlantı OLMAMALI (yalnız e-postayla paylaşılır)
    sm = HEDEF / "sitemap.xml"
    if sm.is_file() and ("/%s" % slug) in sm.read_text(encoding="utf-8"):
        raise KapiKaldi("sitemap.xml /%s içeriyor; bu sayfalar sitemap'e girmez" % slug)
    for h in HEDEF.glob("*.html"):
        if ('href="/%s' % slug) in h.read_text(encoding="utf-8", errors="ignore"):
            raise KapiKaldi("%s bu sayfalara bağlantı veriyor; bağlantı verilmez" % h.name)
    return out

def sina(slug):
    """Kırmızı: her kural için bozulmuş sayfa → kapı DURMALI. Yeşil: gerçek basım geçmeli."""
    sayfalar, N, v, ad_ = uret(slug)
    kapi_hepsi(sayfalar, N, v, ad_)                                        # yeşil
    ad = v["tel"]["yasak_ad"] or "Ad"
    temel = sayfalar["index"]
    # (ad, bozulmuş sayfa, kapının vermesi gereken gerekçe): kapı DURMALI ve DOĞRU sebeple durmalı
    kirmizi = [
        ("em dash", temel.replace("</h1>", " \u2014 </h1>", 1), "em dash"),
        ("biz dili", temel.replace("</h1>", " Bunu ölçtük.</h1>", 1), "biz dili"),
        ("araç adı", temel.replace("</h1>", " curl ile.</h1>", 1), "araç adı"),
        ("kişi adı", temel.replace("</h1>", " %s Bey.</h1>" % ad, 1), "kişi adı"),
        # 23 Eyl 4. tur Z1: ad kapısı unvanı görmüyordu; "Genel Müdürüm" hitabı geçmişti
        ("unvan", temel.replace("</h1>", " Sayın Genel Müdürüm,</h1>", 1), "unvan"),
        ("fiyat", temel.replace("</h1>", " fiyatı görüşmede</h1>", 1), "fiyat izi"),
        ("dolar", temel.replace("</h1>", " $</h1>", 1), "fiyat izi"),
        ("kayıtsız sayı", temel.replace("</h1>", " 4242 firma.</h1>", 1), "kayıtsız sayı"),
        ("ikinci h1", temel.replace("</h1>", "</h1><h1>x</h1>", 1), "h1 sayısı"),
        ("noindex yok", temel.replace('<meta name="robots" content="noindex,nofollow">', "", 1), "noindex"),
        ("ikinci CTA", temel.replace("</main>", '<a class="pill" href="https://ornek.invalid/">x</a></main>', 1), "CTA hedefi"),
        ("ölü çip", temel.replace("</h1>", ' <code class="k">ZZZZ0000</code></h1>', 1), "ölü çip"),
        ("kaynak adı", temel.replace("</h1>", " kampüs dersi.</h1>", 1), "kaynağın özel adı"),
        ("e-posta", temel.replace("</h1>", " hello@ornek.com</h1>", 1), "e-posta"),
        ("telefon", temel.replace("</h1>", " +90 212 000 00 00</h1>", 1), "telefon"),
        ("marka", temel.replace(isaret_musteri(), "<header>Recla</header>", 1), "tek marka"),
        # 2. tur P3: landing'in alt satırı ("Reader Claude") müşteri sayfasına geri dönerse DURMALI
        ("işarette araç adı", temel.replace(isaret_musteri(), isaret_musteri().replace(ALT_MUSTERI, "Strategic Marketing · Reader Claude"), 1), "işarette araç adı"),
        # 23 Eyl: ayraçsız cep biçimi eski desenden kaçıyordu
        ("cep telefonu", temel.replace("</h1>", " 0535 000 00 00</h1>", 1), "telefon"),
    ]
    # Mektup: imza yalnız OLGULAR değerleriyle; başka iletişim, eksik imza, eksik satır, sayısız maliyet satırı DURMALI
    mk = sayfalar["e-posta"]
    ol = v["olgu"]
    lis = re.findall(r"<li>.*?</li>", re.search(r'<ol class="m-satirlar">(.*?)</ol>', mk, re.S).group(1), re.S)
    mk_kirmizi = [
        ("mektupta yabancı e-posta", mk.replace("</h1>", " ozel@ornek.com</h1>", 1), "e-posta"),
        ("mektupta yabancı telefon", mk.replace("</h1>", " 0532 111 22 33</h1>", 1), "telefon"),
        ("imzasız mektup", mk.replace(ol["telefon"], "", 1), "imza eksik"),
        ("yedi satırlık özet", mk.replace(lis[-1], "", 1), "özet"),
        ("sayısız maliyet satırı", mk.replace(lis[2], re.sub(r"\d+", "", re.sub(r'<span class="no"[^>]*>.*?</span>', "", lis[2])), 1), "maliyet satırında sayı yok"),
        ("mektupta biz dili", mk.replace("</h1>", " Bunu biz ölçtük.</h1>", 1), "biz dili"),
    ]
    kirmizi_mk = []
    for ad_k, doc, gerekce in mk_kirmizi:
        try:
            kapilar(doc, "e-posta", N, v, ad_)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                kirmizi_mk.append(ad_k)
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    durdu = 0
    for ad_k, doc, gerekce in kirmizi:
        try:
            kapilar(doc, "sina", N, v, ad_)
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:120]))
    # yazıyla sayı: kayıttan silinmiş bir değer yazıyla basılırsa kapı DURMALI
    import copy
    N2 = copy.copy(N); N2.kayit = set(N.kayit) - {"9"}
    try:
        kapilar(temel.replace("</h1>", " Dokuz firma.</h1>", 1), "sina", N2, v, ad_)
        print("  KAÇIRDI: yazıyla sayı")
    except KapiKaldi as hata:
        if "yazıyla sayı" in str(hata):
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: yazıyla sayı → %s" % str(hata)[:120])
    ekstra = 2
    # yönerge kapısı: Claude'a verilen "firmaları say" yönergesi sayfadan silinirse kapı DURMALI
    try:
        kapilar(temel.replace("Claude'dan hizmeti veren firmaları adıyla sayması istendi:", "Claude", 1), "index", N, v, ad_)
        print("  KAÇIRDI: gizli yönerge")
    except KapiKaldi as hata:
        if "yönerge gizli" in str(hata):
            durdu += 1
        else:
            print("  YANLIŞ SEBEPLE DURDU: gizli yönerge → %s" % str(hata)[:120])
    # rakip kapıları (6. tur A4): listede okunmamış alan adı / alt küme olmayan ana sayfa → DURMALI
    # 7. tur K2: bu iki kırmızı da kapının DOĞRU sebeple durduğunu sınar (listenin geri kalanı gibi)
    for ad_k, arg, gerekce in (("okunmamış rakip", (set(v["skill"]["rakipler"]) | {"ornek.invalid"}, v["elle"]["okunan"], v["elle"]["rakip_ana"]),
                                "okuduğu alan adlarında yok"),
                               ("alt küme olmayan ana sayfa", (set(v["skill"]["rakipler"]), v["elle"]["okunan"], list(v["elle"]["rakip_ana"]) + ["armut.com"]),
                                "alt kümesi değil")):
        try:
            rakip_kapisi(*arg)
            print("  KAÇIRDI: %s" % ad_k)
        except OlcumDurdu as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:120]))
    ekstra += 2
    # 7. tur K1 · B1 · B3: iz hükmü iki sayfada tek, kapsam incelemeye yazılmaz, sayaç cümlesi çizelgeyle tutar
    sy = dict(sayfalar)
    ep_iz = re.search(r'<div class="kosu m-akis acil m-iz">.*?</div>', sy["e-posta"], re.S).group(0)
    yeni7 = [
        ("iz hükmü ayrışıyor", lambda: iz_kapisi(dict(sy, **{"e-posta": sy["e-posta"].replace(
            ep_iz, ep_iz.replace('h-drifted">%s' % HUKUM["drifted"], 'h-aligned">%s' % HUKUM["aligned"]))})), "iz hükmü"),
        ("eski sayaç cümlesi", lambda: kapilar(sy["next-steps"].replace(sayac_cumle(N, v["teklif"]), "bu %s şey geldiğinde başlar" % N(len(v["teklif"]["erisim"])), 1),
                                                 "next-steps", N, v, ad_), "sayaç cümlesi"),
        ("kapsam incelemede", lambda: kapilar(sy["e-posta"].replace("Pilotun karşılığı ve", "Kapsam, pilotun karşılığı ve", 1),
                                                "e-posta", N, v, ad_), "kapsam incelemede"),
    ]
    for ad_k, f, gerekce in yeni7:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(yeni7)
    # 2. düzeltme turu: söz kapısı (uydurma · birleştirilmiş · noktalaması değişmiş söz DURMALI) ve üç metin kapısı
    def soz_kirmizi(kid, soz):
        eski = SOZ_YEREL.get(kid)
        SOZ_YEREL[kid] = soz
        try:
            ders_sozlugu({kid})
        finally:
            if eski is None:
                SOZ_YEREL.pop(kid, None)
            else:
                SOZ_YEREL[kid] = eski
    def cs_kirmizi():
        eski = CS_EK["CS Sales L10"]
        CS_EK["CS Sales L10"] = (eski[0], eski[1], "Results without presentation are worthless.")
        try:
            cs_sozu("CS Sales L10")
        finally:
            CS_EK["CS Sales L10"] = eski
    yeni2 = [
        ("uydurma söz", lambda: soz_kirmizi("c222SgTu", "Awareness is one customer. Sophistication is the whole market."), "söz kaynakta birebir yok"),
        ("birleştirilmiş söz", lambda: soz_kirmizi("UlyZHxIs", "You are not really a beginner. You are a rising star, just simply early."), "söz kaynakta birebir yok"),
        ("noktalaması değişmiş söz", lambda: soz_kirmizi("tgbi10vb", "SEO makes you discoverable. AEO makes you answer-ready. GEO makes you citation-ready."), "söz kaynakta birebir yok"),
        ("uydurma özet sözü", cs_kirmizi, "birebir yok"),
        ("edilgen okundu", lambda: kapilar(temel.replace("</h1>", " Her sayı kayıttan okundu.</h1>", 1), "sina", N, v, ad_), "edilgen okundu"),
        ("çürütülen iddia", lambda: kapilar(temel.replace("</h1>", " Hizmetlerin hiçbirinin kendi sayfası yok.</h1>", 1), "sina", N, v, ad_), "çürütülen iddia"),
        ("taranan kaynak", lambda: kapilar(sy["next-steps"].replace("tekil kaynak sayfa döndü", "tekil kaynak sayfa tarandı", 1), "next-steps", N, v, ad_), "fiil"),
    ]
    for ad_k, f, gerekce in yeni2:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += len(yeni2)
    # Önizleme (öz-denetim 9. tur): yeşil = diskteki og.png bugünkü karttan basılmış. Kırmızı: genel kart, "sen" dili, siz'siz açıklama,
    # "ders", kayıtsız sayı, biz, kişi adı, en dash, müşteriye özel olmayan başlık, küçük kart, kartta sen/işaret/h1, bayat ve yanlış boyutlu görsel.
    og = v["og"]
    png_kapisi(HEDEF / slug / OG_DOSYA, og["sha"])                         # yeşil: kapı geçmezse sınama burada durur
    def meta_yaz(doc, ad, yeni):
        return re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(">)' % re.escape(ad),
                      lambda m: m.group(1) + html.escape(yeni) + m.group(2), doc, count=1)
    og_t, og_d = meta(temel, "og:title")[0], meta(temel, "og:description")[0]
    kart, ep = og["kart"], sy["e-posta"]
    genel = "Müşterini Recla bulsun. Sen \"gönder\" demeden hiçbir şey gitmez."           # landing kapağının kendi cümlesi (9. tur)
    def png_kirmizi(bozma):
        with tempfile.TemporaryDirectory() as tdp:
            p = pathlib.Path(tdp) / OG_DOSYA
            p.write_bytes(bozma((HEDEF / slug / OG_DOSYA).read_bytes()))
            png_kapisi(p, og["sha"])
    def yapay_png(en, boy, ozet):
        parca = lambda t, g: struct.pack(">I", len(g)) + t + g + struct.pack(">I", zlib.crc32(t + g) & 0xFFFFFFFF)
        b = PNG_IMZA + parca(b"IHDR", struct.pack(">IIBBBBB", en, boy, 8, 2, 0, 0, 0)) + parca(b"IEND", b"")
        return png_metin_ekle(b, OG_ANAHTAR, ozet) if ozet else b
    ogk = lambda doc: kapilar(doc, "sina", N, v, ad_)
    og_kirmizi = [
        ("genel önizleme kartı", lambda: ogk(meta_yaz(temel, "og:image", "https://recla.app/public/og-cover.png")), "önizleme görseli müşterinin kartı değil"),
        ("önizlemede sen dili", lambda: ogk(meta_yaz(temel, "og:description", genel)), "önizleme: sen dili"),
        ("önizlemede siz dili yok", lambda: ogk(meta_yaz(temel, "og:description", "Supervise için durum sayfası: ölçüm, adım ve robotlar.")), "siz dili yok"),
        ("önizlemede ders", lambda: ogk(meta_yaz(temel, "og:title", og_t.replace(" · ", " · ders · ", 1))), "önizleme: 'ders' kelimesi"),
        ("önizlemede kayıtsız sayı", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " 4242 firma.")), "önizleme: kayıtsız sayı"),
        ("önizlemede biz dili", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " Bunu ölçtük.")), "önizleme: biz dili"),
        ("önizlemede kişi adı", lambda: ogk(meta_yaz(temel, "og:image:alt", og_t + " " + v["olgu"]["kurucu"])), "önizleme: kişi adı"),
        ("önizlemede en dash", lambda: ogk(meta_yaz(temel, "og:description", og_d[:120] + " – tek ekranda.")), "önizleme: em/en dash"),
        ("müşteriye özel olmayan başlık", lambda: ogk(meta_yaz(temel, "og:title", "Yapay zekâ görünürlüğü durumu · Recla")), "müşteriye özel değil"),
        ("küçük twitter kartı", lambda: ogk(meta_yaz(temel, "twitter:card", "summary")), "twitter:card"),
        ("kartta sen dili", lambda: kart_kapisi(kart.replace("</h1>", " " + genel + "</h1>", 1), N, v, ep), "kart: sen dili"),
        ("kartta işaret yok", lambda: kart_kapisi(kart.replace(isaret_musteri(), "<header>Recla</header>", 1), N, v, ep), "kart: tek marka"),
        ("kartta başka h1", lambda: kart_kapisi(re.sub(r"<h1>.*?</h1>", "<h1>Müşterini Recla bulsun.</h1>", kart, count=1, flags=re.S), N, v, ep),
         "mektubun h1'i değil"),
        ("bayat görsel", lambda: png_kirmizi(lambda b: b.replace(og["sha"].encode(), b"0" * len(og["sha"]))), "önizleme görseli bayat"),
        ("yanlış boyutta görsel", lambda: png_kirmizi(lambda _: yapay_png(600, 315, og["sha"])), "1200×630 değil"),
        ("elle konmuş görsel (özetsiz)", lambda: png_kirmizi(lambda _: yapay_png(OG_EN, OG_BOY, None)), "önizleme görseli bayat"),
    ]
    for ad_k, f, gerekce in og_kirmizi:
        try:
            f()
            print("  KAÇIRDI: %s" % ad_k)
        except KapiKaldi as hata:
            if gerekce in str(hata):
                durdu += 1
            else:
                print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:160]))
    ekstra += len(og_kirmizi)
    # teklif kapıları (7. tur B2/B3): çizelgede onay dilimi yoksa / aynı gün özeti yoksa okuyucu DURMALI
    with tempfile.TemporaryDirectory() as td7:
        for ad_k, bozma, gerekce in (("onaysız çizelge", lambda x: x.replace("| 4 (onay) |", "| 4 |", 1), "metin onayı dilimi"),
                                     ("aynı gün özeti yok", lambda x: x.replace("**Aynı gün 8 satırlık", "**Ertesi gün 8 satırlık", 1), "Aynı gün")):
            kopya = pathlib.Path(td7) / (ad_k.replace(" ", "-") + ".md")
            kaynak = oku_metin(MUSTERI[slug]["teklif"])
            if bozma(kaynak) == kaynak:
                print("  BOZULMADI (kırmızı örnek geçersiz): %s" % ad_k)
                continue
            kopya.write_text(bozma(kaynak), encoding="utf-8")
            c = dict(MUSTERI[slug]); c["teklif"] = kopya
            try:
                teklif_oku(c)
                print("  KAÇIRDI: %s" % ad_k)
            except OlcumDurdu as hata:
                if gerekce in str(hata):
                    durdu += 1
                else:
                    print("  YANLIŞ SEBEPLE DURDU: %s → %s" % (ad_k, str(hata)[:140]))
    ekstra += 2
    # veri kapısı: bozuk teklif tablosu → okuyucu DURMALI
    try:
        c = dict(MUSTERI[slug]); c["teklif"] = pathlib.Path("/yok/teklif.md"); teklif_oku(c)
        print("  KAÇIRDI: eksik teklif")
    except OlcumDurdu:
        durdu += 1
    # kaynak kapısı: telefon özeti doldurulmamışsa (████) ya da ölçümle çelişiyorsa okuyucu DURMALI
    with tempfile.TemporaryDirectory() as td:
        for ad_k, bozma in (("doldurulmamış özet", lambda x: x.replace("cevabım evetti", "████", 1)),
                            ("ölçümle çelişen özet", lambda x: x.replace("Claude 0/6", "Claude 1/6", 1))):
            kopya = pathlib.Path(td) / ad_k.replace(" ", "-")
            shutil.copytree(MUSTERI[slug]["skill"], kopya, ignore=shutil.ignore_patterns("rakip*"))
            f = kopya / "musteri-ozet-telefon.md"
            f.write_text(bozma(f.read_text(encoding="utf-8")), encoding="utf-8")
            c = dict(MUSTERI[slug]); c["skill"] = kopya
            try:
                v2 = dict(v); v2["ozet"] = telefon_ozeti(c)
                ozet_kayit_kapisi(v2)                                               # topla()'daki kapının kendisi
                print("  KAÇIRDI: %s" % ad_k)
            except OlcumDurdu:
                kirmizi_mk.append(ad_k)
    ekstra += len(mk_kirmizi) + 2
    durdu += len(kirmizi_mk)
    toplam = len(kirmizi) + 1 + ekstra
    print("kur_musteri sınama: kırmızı %d/%d durdu · yeşil %d sayfa geçti" % (durdu, toplam, len(sayfalar)))
    if durdu != toplam:
        raise SystemExit(1)

if __name__ == "__main__":
    arg = [a for a in sys.argv[1:] if not a.startswith("--")]
    slug = arg[0] if arg else "supervise"
    if "--sina" in sys.argv:
        sina(slug)
    else:
        sayfalar, N, v, ad_ = uret(slug, maliyet="--maliyet" in sys.argv)
        kapi_hepsi(sayfalar, N, v, ad_)
        for yol, bayt in yaz(slug, sayfalar, v["og"]):
            print("basıldı: %s (%d bayt)" % (yol, bayt))
        print("önizleme: %s · kart özeti %s · %s" % (v["og"]["url"], v["og"]["sha"][:12],
              " · ".join("%s %d/%d kr" % (a, len(t), len(d)) for a, (t, d) in v["og"]["metin"].items())))
        print("sayılar kayıtlı: %d · ders kimliği: %d · motor: %s" % (
            len(N.kayit), len(ad_), ", ".join("%s=%s" % (k_, d.get("durum")) for k_, d in v["motor"].items())))
        sk = collections.Counter(v["soz_kaynak"].values())
        print("söz: %d, hepsi kaynakta birebir · %s" % (sum(sk.values()), " · ".join("%s %d" % (a, b) for a, b in sorted(sk.items()))))
