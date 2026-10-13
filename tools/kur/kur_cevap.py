# -*- coding: utf-8 -*-
"""Cevap sayfaları · /cevaplar · /vaka/recla-geo (Cevap robotu · GEO Robotu'nun asistan robotu · 25 Eyl 2026).

Kullanıcı (25 Eyl, birebir): "aga ölçmek yetmez ordu kursun soksun bizi google search ai ve claude chatgpt ve geminiye".
İlke: "Recla önce Recla için" · "Authenticity is True Power" (XJUqWH34:15: "I don't recommend any of you pretend that something
is implemented when it isn't."). Ordu düzeni: Bilinc/recla/kararlar-25eyl/GEO-ORDUSU.md.

NE BASAR
  cevaplar.html                 → /cevaplar            (12 soru, üç eksen × üç aşama; tgbi10vb "question clusters")
  cevap/<slug>.html × 12        → /cevap/<slug>        (soru başına sayfa; biCkn4qo · nbjnnQSi "a specific page for each")
  vaka/recla-geo/index.html     → /vaka/recla-geo      (H4 · ilk killer case; vercel.json /vaka/:slug rewrite'ı zaten var)
  sitemap.xml                   → YALNIZ bu sayfaların <url> blokları (danışmanlık vakasının ardına; lastmod = sayfa_tarihi)
  llms.txt                      → YALNIZ "## Cevaplar" bölümü + "## Kanıt"ta vaka satırı
Sayfalar iki dilli (sitenin TR/EN düğmesi); VARSAYILAN dil sorunun dili: Türkçe soru TR, İngilizce soru EN basılır, öbür dil
düğmededir. JS çalıştırmayan tarayıcı yalnız varsayılanı görür (TBhS34km ham OCR: "crawlers that don't run JS may only see the
default meta"), bu yüzden sorunun dili HTML'e basılır. Aynı sorunun TR ve EN sayfası (3 ↔ 9, 5 ↔ 10) hreflang ile bağlanır.

METİN: tools/kur/cevap_metin.py · KAYNAK İZİ: tools/kur/cevap-dayanak.json · SAYI: ölçüm dosyaları (elle sayı yok)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260922-2206-geo-recla/olcum.md        (1. ölçüm)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260922-2349-geo-recla/olcum.md        (2. ölçüm)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/ozet.md + perplexity-ozet.md (3. ölçüm)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260925-2019-olcum-robotu-recla-4motor/ozet.md (4. ölçüm: Ölçüm robotu, Gemini + Google)
  $RECLA_OLCUM_KOK/Robotlar/kurulum/kayit/20260923-1439-g9-varlik-recla/varlik.md + durum.json (otorite hazırlığı)

KAPILAR (biri düşerse HİÇBİR dosya yazılmaz; yarım basım yok):
  site cümlesi birebir (B()) · sayı kaynağı · başlık 50-60 / açıklama 150-160 (TBhS34km) · tek h1 + başlık sırası ·
  hedef sorunun kendi sayfası (geo/kontrol.py kuralı: adresin son parçası + başlığın ilk '|'/':' öncesi) · soru-cevap JSON-LD =
  görünen soru-cevap · kaynak izi dayanağı (çip ⊆ cevap-dayanak.json; ham alıntı --dayanak ile) · iç bağlantı ölü değil ·
  em dash 0 · kişi adı (kurucu) görünen metinde 0 · müşteri adı (vaka maskesi) sayfada 0 · kur_ortak kapıları (css · hareket ·
  çip · künye · terim + ipucu) · ölü CSS ayıklanır · ad karışıklığı tablosu ham cevaplarda birebir (alıntı + ad; karıştıran motor
  sayısı elle değil satırlardan) · recla.app'i bulan motorlar ChatGPT + Google yapay zekâ modu · ordu satırı koşu kayıtlarıyla
  (Ölçüm robotu yalnız 25 Eyl ölçümü) · vaka ve dizinde kampüs ve fiyat sözcüğü 0, soru metni hariç (kamusal_kapisi).
VAKA'NIN İLK BÖLÜMÜ (koordinatör 25 Eyl, "12 soru hiçbir canlı sayfada yazmıyor"): 12 hedef soru birebir, her biri kendi cevap sayfasına
bağlı, yanında altı motorun tabanı (Claude · Gemini · Google yapay zekâ modu · özeti 25 Eyl, ChatGPT · Perplexity 24 Eyl).
JSON-LD: sayfanın konusu (about) Teknik robotunun Brand düğümü (kur_ortak.MARKA_ID, PR #74) birleşmişse #marka, yoksa #kurum.

python3 tools/kur/kur_cevap.py              # basar (hedef: RECLA_HEDEF ya da depo kökü)
python3 tools/kur/kur_cevap.py --dayanak    # kaynak izi alıntılarını ham ders dosyalarında arar (yan etkisiz)
python3 tools/kur/kur_cevap.py --sina       # kırmızı/yeşil (geçici dizinde; depoya yazmaz)
python3 tools/kur/kur_cevap.py --ikiz-en    # basılı sayfaya: alt satır fiyat cümlesi (varsayılan + "abonelik" düğmeli) + TR ikizin EN sözlüğü
python3 tools/kur/kur_cevap.py --ikiz-en-sina   # kırmızı/yeşil (geçici dizinde; depoya yazmaz)
"""
import os, sys, re, json, html, copy, pathlib, tempfile, shutil, datetime
import ka22_yol as K22   # KA22: taşınan eski sayfa old/ altında
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_ortak as O
from kur_ortak import (KURUM, KASE, JS_ISARET, KIM, HAREKET, ust, giris, kunye, css_kapisi, hareket_kapisi, cip_kapisi,
                       kunye_kapisi, terim_kapisi, sayfa_ayikla, kafa, ld, LEJANT_TR, LEJANT_EN, IZ_NASIL_TR, IZ_NASIL_EN,
                       KAYIT_BASLIK, kayit_yolu, _OLCUM_KOK, DEPO)
import cevap_metin as CM
import ders_cozucu as DC
from kur_vaka import VAKA_CSS, girdi_bul, maske_dizgeleri, MASKE

BASE = pathlib.Path(__file__).resolve().parent
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
KAYIT = _OLCUM_KOK/"Robotlar"/"kurulum"/"kayit"
MASTERS = _OLCUM_KOK/"Masters"
SITE = "https://recla.app"
DAYANAK = BASE/"cevap-dayanak.json"
IKIZ_EN = BASE/"cevap-ikiz-en.json"   # TR ikiz sayfanın EN sözlüğü (basılı TR metninin çevirisi; anahtar = data-i18n)
OLCUM_DIZIN = {"o1": "20260922-2206-geo-recla", "o2": "20260922-2349-geo-recla", "o3": "20260924-0515-geo-recla-12sorgu",
               "o4": "20260925-2019-olcum-robotu-recla-4motor"}   # o4: Ölçüm robotunun Gemini + Google tabanı (bu sayfalardan önceki site)
OTORITE_DIZIN = "20260923-1439-g9-varlik-recla"
C100_DIZIN = "20260926-0052-olcum-robotu-recla-4motor"   # 26 Eyl, Claude 100 soru: 112'nin dört adı + ek soruların Claude ölçümü
VAKA_KAYIT_DESENI = "20260922-2058-geo-" + MASKE       # adsız danışmanlık vakasının kaydı: müşteri adı maskesi buradan
SITE_KAYNAK = ("index.html", "robots.html", "llms.txt", "robots/hareket/index.html")
AY_EN = {1: "January", 2: "February", 3: "March", 4: "April", 5: "May", 6: "June", 7: "July", 8: "August",
         9: "September", 10: "October", 11: "November", 12: "December"}


class CevapDurdu(SystemExit):
    """Kapı düştü. HİÇBİR dosya yazılmadı."""

def dur(m):
    raise CevapDurdu("kur_cevap: " + m + ". BASILMADI")

def esc(s):
    return html.escape(s, quote=False)

def attr(s):
    return html.escape(s, quote=True)

def katla(s):
    """geo/ortak.katla ile aynı: Türkçe harf ASCII'ye, küçük harf, birleşik işaret düşer (CLAUDE.md §2 katlama)."""
    import unicodedata
    for a, b in (("İ", "i"), ("I", "i"), ("ı", "i"), ("Ş", "s"), ("ş", "s"), ("Ğ", "g"), ("ğ", "g"),
                 ("Ç", "c"), ("ç", "c"), ("Ö", "o"), ("ö", "o"), ("Ü", "u"), ("ü", "u")):
        s = s.replace(a, b)
    s = unicodedata.normalize("NFKD", s)
    return "".join(c for c in s if not unicodedata.combining(c)).lower()


# --- ÖLÇÜM (elle sayı yok) ------------------------------------------------------------------------------------------
def _tablolar(md):
    """Markdown tabloları: [[hücre, …], …] (ayraç satırı düşer)."""
    out, cur = [], []
    for l in md.splitlines():
        if l.strip().startswith("|") and l.strip().endswith("|"):
            h = [c.strip() for c in l.strip()[1:-1].split("|")]
            if all(re.fullmatch(r":?-{3,}:?", c) for c in h):
                continue
            cur.append(h)
        elif cur:
            out.append(cur); cur = []
    if cur:
        out.append(cur)
    return out

def _oku(yol):
    try:
        return yol.read_text(encoding="utf-8")
    except OSError as e:
        dur("ölçüm dosyası okunamadı: %s (%s)" % (yol, e))

def _pay(h, ad):
    m = re.search(r"(\d+)/(\d+)", h)
    if not m:
        dur("%s: 'x/y' biçimi yok: %r" % (ad, h[:60]))
    return m.group(0)

def _olcum_md(anahtar):
    """olcum.md (1. ve 2. ölçüm): zaman aralığı · motor tablosu · ölçülemeyen motorlar · soru sayısı."""
    yol = KAYIT/OLCUM_DIZIN[anahtar]/"olcum.md"
    md = _oku(yol)
    z = re.search(r"olcum\.py · (\d{4}-\d\d-\d\dT\d\d:\d\d):\d\d\+03:00 → (\d{4}-\d\d-\d\dT\d\d:\d\d):\d\d\+03:00", md)
    if not z:
        dur("%s: başlık yorumunda zaman aralığı yok" % yol)
    T = _tablolar(md)
    sorgu = next((t for t in T if t[0][:2] == ["#", "Sorgu"]), None)
    motor = next((t for t in T if t[0][0] == "Motor"), None)
    olcm = next((t for t in T if t[0][0] == "Ölçülemeyen motor"), None)
    if not (sorgu and motor and olcm):
        dur("%s: sorgu, motor ya da ölçülemeyen tablosu yok" % yol)
    bas = motor[0]
    sat = {}
    for r in motor[1:]:
        ad = r[0].split("·")[0].strip().strip("*").lower()
        sat[ad] = dict(zip(bas, r))
    motorlar = [m for m in ("claude", "chatgpt", "perplexity") if m in sat]
    cevap_sutun = next(c for c in bas if c.startswith("Anılma") or c == "Cevapta")
    kaynak_sutun = next(c for c in bas if c in ("Kaynakta", "Alıntıda"))
    return {
        "bas": z.group(1), "son": z.group(2), "soru": len(sorgu) - 1, "motorlar": motorlar,
        "cevapta": {m: _pay(sat[m][cevap_sutun], "%s %s" % (yol.name, m)) for m in motorlar},
        "kaynakta": {m: _pay(sat[m][kaynak_sutun], "%s %s" % (yol.name, m)) for m in motorlar},
        "olculemeyen": [r[0] for r in olcm[1:]],
    }

def _hucre_durum(h, motor, no):
    """ozet.md hücresi → (durum, not_tr, not_en). Bilinmeyen biçim DURUR (belirsizlik = basma)."""
    k = katla(h).replace("*", "").strip()
    if k.startswith("hayir") and "rekla.ai" in k:
        return ("hayir", "anılmadı, adı Rekla.AI'a eşledi", "not named, matched the name to Rekla.AI")
    if k.startswith("hayir"):
        return ("hayir", "anılmadı", "not named")
    if "tanimadi" in k:
        return ("hayir", "adı sorudan tekrarladı, tanımadı", "repeated the name from the question, did not recognise it")
    if k.startswith("evet"):
        return ("evet", "anıldı, recla.app kaynakta", "named, recla.app in its sources")
    dur("ozet: %s S%s hücresi tanınmadı: %r" % (motor, no, h[:60]))

def _o3():
    d = KAYIT/OLCUM_DIZIN["o3"]
    md = _oku(K22.yol(d, "ozet.md")); px = _oku(K22.yol(d, "perplexity-ozet.md"))
    b = re.search(r"^# GEO · recla\.app · (\d+) sorgu × 3 motor · (\d+) Eyl (\d{4}) (\d\d:\d\d)–(\d\d:\d\d) \(\+03\)", md, re.M)
    pb = re.search(r"^## Ek · Perplexity ölçüldü \(24 Eyl (\d\d:\d\d)–(\d\d:\d\d),", md, re.M)
    if not (b and pb):
        dur("ozet.md: başlık ya da Perplexity ek başlığı beklenen biçimde değil")
    T = _tablolar(md)
    sorgu = next((t for t in T if t[0][:3] == ["#", "Dil", "Sorgu"]), None)
    top = next((t for t in T if t[0][0] == "Motor" and "Tekil adres (sorgular arası)" in t[0]), None)
    PT = _tablolar(px)
    psorgu = next((t for t in PT if t[0][:4] == ["#", "Dil", "Sorgu", "Recla"]), None)
    if not (sorgu and top and psorgu):
        dur("ozet.md / perplexity-ozet.md: tablolar bulunamadı")
    bas = sorgu[0]
    ic = {c: i for i, c in enumerate(bas)}
    satirlar = []
    for r in sorgu[1:]:
        no = int(r[0])
        pr = next((x for x in psorgu[1:] if x[0] == r[0]), None)
        if pr is None or pr[2] != r[2]:
            dur("perplexity-ozet: S%d sorgusu ozet.md ile birebir değil" % no)
        satirlar.append({"no": no, "dil": r[ic["Dil"]], "sorgu": r[ic["Sorgu"]],
                         "claude": _hucre_durum(r[ic["Claude: Recla"]], "claude", no),
                         "chatgpt": _hucre_durum(r[ic["ChatGPT: Recla"]], "chatgpt", no),
                         "perplexity": _hucre_durum(pr[3], "perplexity", no)})
    tb = top[0]
    tsat = {r[0].split("·")[0].strip().strip("*").lower(): dict(zip(tb, r)) for r in top[1:]}
    for m in ("claude", "chatgpt", "perplexity", "toplam"):
        if m not in tsat:
            dur("ozet.md Toplam: %s satırı yok" % m)
    marka = [s for s in satirlar if "recla" in katla(s["sorgu"])]
    disi = [s for s in satirlar if s not in marka]
    md_say = {m: "%d/%d" % (sum(1 for s in disi if s[m][0] == "evet"), len(disi)) for m in ("claude", "chatgpt", "perplexity")}
    # Çapraz sınama: ozet.md'nin kendi cümlesi (birebir) aynı sayıyı söylemeli
    cumle = re.search(r"marka dışı (\d+) sorguda: \*\*Claude (\d+/\d+) · ChatGPT (\d+/\d+) · Perplexity (\d+/\d+)\*\*", md)
    if not cumle or (cumle.group(2), cumle.group(3), cumle.group(4)) != (md_say["claude"], md_say["chatgpt"], md_say["perplexity"]) \
            or int(cumle.group(1)) != len(disi):
        dur("ozet.md 'marka dışı' cümlesi tablodan sayılanla tutmuyor: %r ↔ %r" % (cumle and cumle.group(0), md_say))
    dolar = re.search(r"\*\*(\d+\.\d+)\*\*", tsat["toplam"]["$"])
    if not dolar:
        dur("ozet.md Toplam: $ hücresi okunamadı")
    return {
        "soru": int(b.group(1)), "gun": int(b.group(2)), "yil": int(b.group(3)), "bas": b.group(4), "son": b.group(5),
        "p_bas": pb.group(1), "p_son": pb.group(2), "satirlar": satirlar, "marka_disi_n": len(disi), "md": md_say,
        "adres": {m: re.search(r"\d+", tsat[m]["Tekil adres (sorgular arası)"]).group(0) for m in ("claude", "chatgpt", "perplexity")},
        "firma": {m: _pay(tsat[m]["Firma sayan cevap"], "ozet %s" % m) for m in ("claude", "chatgpt", "perplexity")},
        "alinti": {m: _pay(tsat[m]["recla.app alıntıda"], "ozet %s" % m) for m in ("claude", "chatgpt", "perplexity")},
        "dolar": dolar.group(1),
    }

MOTOR4 = (("claude", "Claude ·"), ("gemini", "Gemini ·"), ("aimode", "Google AI Mode ·"), ("aio", "Google AI Overview ·"))

def _hucre4(h, motor, no):
    """25 Eyl tablosu hücresi 'cevapta · kaynakta · firmalar' → (durum, not_tr, not_en). Bilinmeyen biçim DURUR."""
    parca = [p.strip() for p in h.split(" · ")]
    if len(parca) < 2:
        dur("o4 ozet: %s S%s hücresi 'cevap · kaynak' biçiminde değil" % (motor, no))
    c, k = katla(parca[0]).replace("*", "").strip(), katla(parca[1]).replace("*", "").strip()
    if c.startswith("evet"):
        d, tr, en = "evet", "anıldı", "named"
    elif "tanimadi" in c:
        d, tr, en = "hayir", "adı geçti, tanımadı", "the name appeared, not recognised"
    elif c.startswith("hayir"):
        d, tr, en = "hayir", "anılmadı", "not named"
    else:
        dur("o4 ozet: %s S%s cevap hücresi tanınmadı: %r" % (motor, no, parca[0][:50]))
    if "reclaim.ai" in c and "rekla" in c:
        tr += "; Reclaim.ai ya da Rekla.ai ile karıştırdı"; en += "; confused it with Reclaim.ai or Rekla.ai"
    elif "reclaim.ai" in c:
        tr += "; Reclaim.ai sandı"; en += "; mistook it for Reclaim.ai"
    if k.startswith("evet"):
        yol = re.search(r"`(/[^`]*)`", parca[1])
        tr += "; kaynakta recla.app" + (" (yalnız %s)" % yol.group(1) if yol else "")
        en += "; recla.app in sources" + (" (only %s)" % yol.group(1) if yol else "")
    elif not k.startswith("hayir"):
        dur("o4 ozet: %s S%s kaynak hücresi tanınmadı: %r" % (motor, no, parca[1][:50]))
    return (d, tr, en)

def _o4():
    d = KAYIT/OLCUM_DIZIN["o4"]
    md = _oku(K22.yol(d, "ozet.md"))
    b = re.search(r"^# Ölçüm robotu .*? · (\d+) sorgu · .*? · (\d+) Eyl (\d{4}) (\d\d:\d\d)–(\d\d:\d\d) \(\+03\)", md, re.M)
    T = _tablolar(md)
    sorgu = next((t for t in T if t[0][:5] == ["#", "Sorgu", "Gemini web", "Google AI Mode", "Google AI Overview"]), None)
    taban = next((t for t in T if t[0][0] == "Motor" and "Tarih" in t[0] and "recla.app kaynakta" in t[0]), None)
    if not (b and sorgu and taban):
        dur("o4 ozet.md: başlık, 12 sorgu tablosu ya da motorlar arası taban tablosu beklenen biçimde değil")
    satirlar = [{"no": int(r[0]), "sorgu": r[1], "gemini": _hucre4(r[2], "gemini", r[0]), "aimode": _hucre4(r[3], "aimode", r[0]),
                 "aio": _hucre4(r[4], "aio", r[0])} for r in sorgu[1:]]
    tb, sat = taban[0], {}
    for anahtar, onek in MOTOR4:
        r = next((x for x in taban[1:] if x[0].startswith(onek)), None)
        if r is None:
            dur("o4 ozet: motorlar arası taban tablosunda %s yok" % onek)
        h = dict(zip(tb, r))
        if "25 Eyl" not in h["Tarih"]:
            dur("o4 ozet: %s satırı 25 Eyl ölçümü değil" % onek)
        # Yalnız BASILAN alan okunur. 25 Eyl çürütmesiyle bu tablonun "tekil adres" (Gemini 73 → 71, AI Overview 108 → 101) ve
        # "gerçekten tanıyan" hücreleri 21:49'da düzeltildi; basılmayan sütuna bağlı ayrıştırıcı böyle bir düzeltmede boşuna durur.
        sat[anahtar] = {"kaynakta": _pay(h["recla.app kaynakta"], "o4 " + anahtar)}
    disi = [s for s in satirlar if "recla" not in katla(s["sorgu"])]
    md_say = {m: "%d/%d" % (sum(1 for s in disi if s[m][0] == "evet"), len(disi)) for m in ("gemini", "aimode", "aio")}
    cumle = re.search(r"\*\*Marka dışı (\d+) sorguda \(S1–S10, S12\) Recla: Claude (\d+/\d+) · Gemini (\d+/\d+) · "
                      r"Google AI Mode (\d+/\d+) · Google AI Overview (\d+/\d+)\*\* \(25 Eyl\)", md)
    if not cumle or int(cumle.group(1)) != len(disi) or \
            (cumle.group(3), cumle.group(4), cumle.group(5)) != (md_say["gemini"], md_say["aimode"], md_say["aio"]):
        dur("o4 ozet.md 'Marka dışı' cümlesi tablodan sayılanla tutmuyor: %r ↔ %r" % (cumle and cumle.group(0), md_say))
    md_say["claude"] = cumle.group(2)
    return {"soru": int(b.group(1)), "gun": int(b.group(2)), "yil": int(b.group(3)), "bas": b.group(4), "son": b.group(5),
            "satirlar": satirlar, "marka_disi_n": len(disi), "md": md_say, "taban": sat}

def _claude4(o3, o4):
    """25 Eyl Claude, soru soru (aynı kaydın olcum.json'u, motor claude): cevapta ad · kaynakta recla.app. Özetle çapraz sınanır:
    marka dışı cevapta sayısı = özetin 'Marka dışı' cümlesindeki Claude payı; kaynakta = taban tablosundaki Claude payı. Marka
    sorusundaki 'tanımadı' ham cevaba dayanır ("bulamadım"). Koordinatör 25 Eyl: soru tablosunda Claude 25 Eyl ile basılır."""
    try:
        j = json.loads(_oku(KAYIT/OLCUM_DIZIN["o4"]/"olcum.json"))
    except ValueError:
        dur("25 Eyl olcum.json okunamadı")
    r = {x.get("no"): x for x in j.get("sonuclar", []) if x.get("motor") == "claude"}
    nolar = [s["no"] for s in o3["satirlar"]]
    if sorted(r) != sorted(nolar):
        dur("25 Eyl Claude: soru soru kayıt %d soruyu taşımıyor" % len(nolar))
    marka = next(s["no"] for s in o3["satirlar"] if "recla" in katla(s["sorgu"]))
    disi = sum(1 for n in nolar if n != marka and r[n].get("anildi_cevapta"))
    kay = sum(1 for n in nolar if r[n].get("anildi_kaynakta"))
    if "%d/%d" % (disi, len(nolar) - 1) != o4["md"]["claude"] or "%d/%d" % (kay, len(nolar)) != o4["taban"]["claude"]["kaynakta"]:
        dur("25 Eyl Claude soru soru kayıt özetle tutmuyor (marka dışı %d · kaynakta %d)" % (disi, kay))
    out = {}
    for n in nolar:
        x = r[n]
        if x.get("anildi_cevapta") and n == marka:
            if "bulamad" not in katla(x.get("cevap") or ""):
                dur("25 Eyl Claude marka sorusu: 'tanımadı' hücresinin dayanağı ham cevapta yok")
            d, tr, en = "hayir", "adı geçti, tanımadı", "the name appeared, not recognised"
        elif x.get("anildi_cevapta"):
            dur("25 Eyl Claude %d. soruda Recla'yı andı; soru tablosunun hücresi bu durum için yazılmadı" % n)
        else:
            d, tr, en = "hayir", "anılmadı", "not named"
        if x.get("anildi_kaynakta"):
            tr += "; kaynakta recla.app"; en += "; recla.app in sources"
        out[n] = (d, tr, en)
    return out

def _otorite():
    d = KAYIT/OTORITE_DIZIN
    md = _oku(K22.yol(d, "varlik.md"))
    h = re.search(r"\*\*Vurulacak kaynak (\d+) alan:\*\*", md)
    try:
        durum = json.loads(_oku(K22.yol(d, "durum.json")))
    except ValueError:
        dur("otorite durum.json okunamadı")
    if not h or not isinstance(durum, dict):
        dur("otorite: varlik.md hedef sayısı ya da durum.json yok")
    taslak = sum(1 for v in durum.values() if isinstance(v, dict) and v.get("durum") == "taslak hazır")
    gonderilen = sum(1 for v in durum.values() if isinstance(v, dict) and (v.get("kanit") or v.get("durum") == "gönderildi"))
    return {"hedef": h.group(1), "taslak": str(taslak), "gonderilen": str(gonderilen)}

# AD KARIŞIKLIĞI (vaka "Marka sorusunda ad karışıklığı" tablosu · 25 Eyl, koordinatör: "hangi motor hangi adla karıştırdı.
# Başka markaları kötüleyen ya da karşılaştıran bir iddia kurma; yalnız ölçülen olguyu yaz."). Her satır motorun marka sorusu
# cevabından BİREBİR alıntı ve cevapta geçen, Recla yerine öne sürülen adları taşır; ham cevapta yoksa sayfa BASILMAZ.
# 25 Eyl çürütmesi: ölçüm özeti "ad karışıklığı dört motorda" diyordu; ham cevaplar beşi gösteriyor (Claude iki gün de benzer
# ad önerdi). Motor sayısı elle yazılmaz, bu satırlardan sayılır ({karisan_n_tr}).
# (ölçüm, motor, dil, alıntı: ham cevaptan birebir ('*' düşer, boşluk tekleşir), adlar: cevapta geçen, not (tr, en) | None)
KARISIKLIK = [
    ("o3", "claude", "tr", "isim benzerliği nedeniyle karıştırılması çok muhtemel iki ürün var", ("Reclaim.ai", "Reco (reco.ai)"), None),
    ("o3", "chatgpt", "en", "If you mean Recla.app (the Turkish AI sales agent)", (),
     ("yok: recla.app'i buldu", "none: it found recla.app")),
    ("o3", "perplexity", "en", "If you mean Rekla.AI", ("Rekla.AI",), None),
    ("o4", "claude", "tr", "Muhtemelen şu benzer isimlerden birini kastediyorsunuz", ("Rekla.ai", "Reclaim.ai", "Clients.ai"), None),
    ("o4", "gemini", "en", "Assuming you may mean Reclaim.ai", ("Reclaim.ai",), None),
    ("o4", "aimode", "en", "or if there is a mix-up with time-management/calendar automation tools like Reclaim.ai", ("Reclaim.ai",),
     ("recla.app'i de andı", "it also named recla.app")),
    ("o4", "aio", "en", "likely a typo or confusion with Reclaim.ai for calendar/time management, or outbound lead platforms like "
     "Relevance AI / Rekla.ai for ads", ("Reclaim.ai", "Relevance AI", "Rekla.ai"), None),
]
KARISIKLIK_O4 = {"claude": "claude", "gemini-web": "gemini", "google-aimode": "aimode", "google-aio": "aio"}

def _duz(s):
    return re.sub(r"\s+", " ", s.replace("*", "")).strip()

def _s11_cevaplari(o3):
    """Marka sorusunun ham cevapları: (ölçüm, motor) → kayıt. Claude, ChatGPT ve 25 Eyl motorları birleşik olcum.json'dan;
    Perplexity (24 Eyl, ayrı ajan) perplexity-ham/q<no>.txt'nin '=== CEVAP ===' bölümünden."""
    marka = [r["no"] for r in o3["satirlar"] if "recla" in katla(r["sorgu"])]
    if len(marka) != 1:
        dur("marka sorusu tek değil: %r" % marka)
    no, c = marka[0], {}
    for o, eslem in (("o3", {"claude": "claude", "chatgpt": "chatgpt"}), ("o4", KARISIKLIK_O4)):
        try:
            j = json.loads(_oku(KAYIT/OLCUM_DIZIN[o]/"olcum.json"))
        except ValueError:
            dur("%s olcum.json okunamadı" % OLCUM_DIZIN[o])
        for x in j.get("sonuclar", []):
            if x.get("no") == no and x.get("motor") in eslem:
                k = (o, eslem[x["motor"]])
                if k in c:
                    dur("%s olcum.json: %s marka sorusu iki kez" % (OLCUM_DIZIN[o], x["motor"]))
                c[k] = x
    px = _oku(KAYIT/OLCUM_DIZIN["o3"]/"perplexity-ham"/("q%d.txt" % no))
    p = re.search(r"^=== CEVAP ===\n(.*?)^=== KAYNAKLAR", px, re.M | re.S)
    if not p:
        dur("perplexity-ham/q%d.txt: '=== CEVAP ===' bölümü yok" % no)
    c[("o3", "perplexity")] = {"cevap": p.group(1)}
    return c

def karisiklik(o3):
    """KARISIKLIK satırlarını ham cevapla doğrular; adı karıştıran motor sayısını döndürür. Metnin iki iddiası da burada sınanır:
    'karıştırmayan tek motor ChatGPT' ve 'Claude arama sonuçlarında reclaim.ai ve recla.org gibi adlar' (LLM sayfası SSS)."""
    c = _s11_cevaplari(o3)
    anahtar = [(r[0], r[1]) for r in KARISIKLIK]
    if sorted(anahtar) != sorted(c) or len(set(anahtar)) != len(anahtar):
        dur("ad karışıklığı: satırlar ölçülen motorlarla aynı değil: %r ↔ %r" % (sorted(anahtar), sorted(c)))
    for o, m, _dil, alinti, adlar, _not in KARISIKLIK:
        metin = _duz(c[(o, m)].get("cevap") or "")
        if _duz(alinti) not in metin:
            dur("ad karışıklığı: %s %s alıntısı ham cevapta birebir yok: %r" % (o, m, alinti[:60]))
        eksik = [a for a in adlar if katla(a) not in katla(metin)]
        if eksik:
            dur("ad karışıklığı: %s %s cevabında %s yok" % (o, m, eksik))
        if not adlar and re.search(r"reclaim|rekla|reclaw", katla(metin)):
            dur("ad karışıklığı: %s %s cevabında başka ad var, satır 'karıştırmadı' diyor" % (o, m))
    karisan = {m for _o, m, _d, _a, adlar, _n in KARISIKLIK if adlar}
    if {m for _o, m, _d, _a, _ad, _n in KARISIKLIK} - karisan != {"chatgpt"}:
        dur("ad karışıklığı: metin 'karıştırmayan tek motor ChatGPT' diyor; ölçülen: %r"
            % sorted({m for _o, m, _d, _a, _ad, _n in KARISIKLIK} - karisan))
    alan = set(c[("o3", "claude")].get("kaynak_alanlar") or [])
    if not {"reclaim.ai", "recla.org"} <= alan:
        dur("ad karışıklığı: 24 Eyl Claude arama sonuçlarında reclaim.ai ve recla.org yok (LLM sayfası SSS cümlesi)")
    return len(karisan)

def bulan_kapisi(o3, o4):
    """Metin 'recla.app'i bulan iki motordan ChatGPT … Google'ın yapay zekâ modu …' der: marka sorusunda recla.app'i kaynak
    gösteren motorlar tam olarak bu ikisi olmalı (24 Eyl ChatGPT, 25 Eyl Google yapay zekâ modu)."""
    r3 = next(r for r in o3["satirlar"] if "recla" in katla(r["sorgu"]))
    r4 = next(r for r in o4["satirlar"] if r["no"] == r3["no"])
    bulan = {m for m in ("claude", "chatgpt", "perplexity") if r3[m][0] == "evet"} | \
            {m for m in ("gemini", "aimode", "aio") if "kaynakta recla.app" in r4[m][1]}
    if bulan != {"chatgpt", "aimode"}:
        dur("vaka metni 'recla.app'i bulan iki motor: ChatGPT ve Google yapay zekâ modu' diyor; ölçülen: %r" % sorted(bulan))

def ordu_kapisi():
    """Vaka ordu satırı: 25 Eyl ölçümünü Ölçüm robotu yaptı; önceki ölçümler ordu kurulmadan GEO Robotu'nun yeteneğiyle
    (skills/geo). Kaynak her ölçümün koşu kaydının başı; biri tutmazsa cümle yanlışlaşır → DUR."""
    for k, d in OLCUM_DIZIN.items():
        bas = "\n".join(_oku(KAYIT/K22.yol(d, "kosu.txt")).split("\n")[:5])
        olcum_robotu = "Ölçüm robotu" in bas.split("\n", 1)[0]
        if olcum_robotu != (k == "o4") or (k != "o4" and "skills/geo/" not in bas):
            dur("ordu satırı: %s koşu kaydının başı cümleyle tutmuyor (Ölçüm robotu yalnız 25 Eyl)" % d)
    for rel in ("claude/olcum.json", "google-aimode-ham", "google-aio-ham"):
        if not (KAYIT/OLCUM_DIZIN["o4"]/rel).exists():
            dur("ordu satırı: 25 Eyl ölçümünde %s yok" % rel)

# Markalı soruda "Recla cevapta: evet" tek başına yanıltır (öz-denetim 2. koşu 225517 E1-yeni): 10 cevabın 10'unda Claude Recla'yı
# bulamadığını, doğrulayamadığını ya da adı "reklam", "reçel" diye okuduğunu söylüyor. Satıra cevabın bu cümlesi birebir basılır.
TANIMADI = re.compile(r"bulamad|doğrulayamad|çıkmadı|yorumlad|yorumluyor|olarak anladım|kelime değil|could not find|couldn't find", re.I)

def kisalt(s, n=170):
    if "\u2014" in s:                                # em dash sitede 0: alıntı ondan önce kesilir, kalan kısım birebir
        return s[:s.index("\u2014")].rstrip() + "…"
    if s.endswith(":"):
        return s[:-1].rstrip() + "…"
    return s if len(s) <= n else s[:s.rfind(" ", 0, n)].rstrip(" ,;:\u2014-") + "…"

def c100_marka_kapisi(c):
    """Vaka paragrafı: markalı sorulardan hiçbirinde Claude Recla'yı (recla.app) tanımadı. Her markalı ve 'cevapta' satırda tanımadığını
    söyleyen cümle olmalı, hiçbir cevapta recla.app geçmemeli; yoksa cümle yanlış olur: DUR."""
    kotu = [r["no"] for r in c["satirlar"] if r["marka"] and r["cevapta"] and (not r["alinti"] or "recla.app" in r["cevap"].lower())]
    if kotu:
        dur("vaka 100 soru: markalı cevapta 'tanımadı' cümlesi yok ya da recla.app geçiyor: %s" % kotu)

def _c100():
    """26 Eyl Ölçüm robotu, Claude'a 100 soru (öz-denetim 171725 E2 · E3: ölçüm iki sayfada anılıyordu, nesnesi yayımlı değildi).
    olcum.json: soru · Recla cevapta · recla.app kaynakta · çıkarıcının saydığı firmalar (yazıldığı gibi). genisletme.json: robotun
    rakip tablosu (yazımları birleştirilmiş). Rakip sayısı satırlardan yeniden sayılır; robotun tablosuyla tutmazsa DUR."""
    kok = KAYIT/C100_DIZIN
    try:
        o, g = json.loads(_oku(K22.yol(kok, "olcum.json"))), json.loads(_oku(K22.yol(kok, "genisletme.json")))
    except ValueError as e:
        dur("%s: JSON okunamadı (%s)" % (kok, e))
    S = sorted(o["sonuclar"], key=lambda r: r["no"])
    if [r["no"] for r in S] != list(range(1, len(o["girdi"]["sorgular"]) + 1)) or [r["sorgu"] for r in S] != o["girdi"]["sorgular"]:
        dur("%s: sonuçlar girdi sorgularıyla birebir değil" % kok)
    if any(r["motor"] != "claude" or r["durum"] != "ölçüldü" for r in S):
        dur("%s: ölçülmemiş ya da Claude dışı satır var" % kok)
    marka = re.compile("|".join(re.escape(v) for v in o["girdi"]["marka_varyantlari"]), re.I)
    sat = [{"no": r["no"], "sorgu": r["sorgu"], "marka": bool(marka.search(r["sorgu"])), "cevapta": bool(r["anildi_cevapta"]),
            "kaynakta": bool(r["anildi_kaynakta"]), "firmalar": list(r["firmalar"] or []), "cevap": r["cevap"]} for r in S]
    for r in sat:                                   # markalı cevapta Claude'un Recla'yı tanımadığını söylediği kendi cümlesi (birebir)
        r["alinti"] = next((s.strip() for s in re.split(r"(?<=[.!?])\s+|\n+", r["cevap"].replace("**", "")) if TANIMADI.search(s)), None) if r["marka"] else None
    rakip_robot = g["rakip_tablosu"][:10]
    for x in rakip_robot:
        n = sum(1 for r in sat if set(r["firmalar"]) & set(x["yazimlar"]))
        if n != x["cevap"]:
            dur("%s: rakip %s robot tablosunda %d cevap, satırlardan sayınca %d" % (kok, x["firma"], x["cevap"], n))
    rakip = rakip_birlestir(sat, rakip_robot, marka)
    return {"bas": o["damga_baslangic"][:16], "son": o["damga_bitis"][:16], "model": o["ayar"]["claude"]["model"],
            "ulke": o["girdi"]["ulke"], "sd": o["girdi"]["saat_dilimi"], "satirlar": sat, "rakip": rakip, "soru": len(sat),
            "marka_n": sum(r["marka"] for r in sat), "md_anilan": sum(r["cevapta"] for r in sat if not r["marka"]),
            "kaynakta": sum(r["kaynakta"] for r in sat)}

# Öz-denetim 27 Eyl C5: sayfa "aynı firmanın farklı yazımları birleştirildi" diyor; robotun tablosu "Vayes"/"Vayes Digital" ve
# "Zeo"/"Zeo Agency"yi ayrı bırakmıştı. Birleştirme kuralı dar ve yazılı: büyük/küçük harf farkı ya da sonda tek bir genel ek
# (Digital · Agency · Ajans · AI). İlk sözcüğe göre birleştirme YOK ("Microsoft Clarity" ile "Microsoft Copilot" ayrı ürün).
_GENEL_EK = re.compile(r"\s+(digital|agency|ajans|ajansi|ai)$")
def _cekirdek(f):
    return _GENEL_EK.sub("", katla(f).strip())

def rakip_birlestir(sat, rakip_robot, marka):
    grup = {}
    for r in sat:
        for f in r["firmalar"] or []:
            if marka.search(f):
                continue
            grup.setdefault(_cekirdek(f), set()).add(f)
    sira = {_cekirdek(x["firma"]): i for i, x in enumerate(rakip_robot)}
    ad = {_cekirdek(x["firma"]): x["firma"] for x in rakip_robot}
    say = {k: sum(1 for r in sat if set(r["firmalar"]) & v) for k, v in grup.items()}
    for x in rakip_robot:                              # birleştirme yalnız artırır; robotun sayısından azı çıkarsa kural yanlış
        if say.get(_cekirdek(x["firma"]), 0) < x["cevap"]:
            dur("rakip birleştirme: %s robotta %d, birleşince %d" % (x["firma"], x["cevap"], say.get(_cekirdek(x["firma"]), 0)))
    def ad_(k):
        return ad.get(k) or max(grup[k], key=lambda f: sum(1 for r in sat if f in (r["firmalar"] or [])))
    anahtar = sorted(say, key=lambda k: (-say[k], sira.get(k, 99), ad_(k)))[:10]
    return [{"sira": i + 1, "firma": ad_(k), "cevap": say[k], "yazimlar": sorted(grup[k])} for i, k in enumerate(anahtar)]

def ek_claude(c):
    """Ek sayfanın sorgusu (' · ' ile ayrılmış parçalar) 100 soruda birebir (katlanmış) geçiyorsa o satır: {no: [satır, …]}.
    /cevaplar ve vakadaki "Claude'a soruldu" cümlesi elle sayı yazmaz, bu eşlemeden basılır."""
    idx = {katla(r["sorgu"]): r for r in c["satirlar"]}
    esle = {s["no"]: [idx[katla(p.strip())] for p in s["sorgu"].split("·") if katla(p.strip()) in idx] for s in CM.SAYFALAR_EK}
    esle = {k: v for k, v in esle.items() if v}
    sat = [r for v in esle.values() for r in v]
    md, mk = [r for r in sat if not r["marka"]], [r for r in sat if r["marka"]]
    # Cümle üç şey söylüyor; üçü de satırdan sınanır: marka dışı sorguda Recla anılmadı · markalı sorguda Claude adı andı ve Recla'yı
    # bulamadığını söyledi · recla.app hiçbir cevabın kaynağında yok.
    if any(r["cevapta"] for r in md):
        dur("ek sorgular: marka adı geçmeyen sorguda Recla anılmış (%s); /cevaplar cümlesi yanlış olur" % [r["no"] for r in md if r["cevapta"]])
    if any(not r["cevapta"] or "bulamad" not in katla(r["cevap"]) for r in mk):
        dur("ek sorgular: markalı sorguda Claude'un 'bulamadım' cevabı yok (%s)" % [r["no"] for r in mk])
    if any(r["kaynakta"] for r in sat):
        dur("ek sorgular: recla.app bir cevabın kaynağında; /cevaplar cümlesi yanlış olur")
    return esle, len(sat), len(md), len(mk)

def dort_ad_kapisi(c):
    """112'nin dört adı ve sayıları (elle yazılı cümle) robotun rakip tablosunun ilk dördüyle aynı olmalı; tablo değişirse cümle
    kendiliğinden yanlışa dönmez, basım DURUR ve cümle yeniden yazılır."""
    s = next((x for x in CM.SAYFALAR_EK if x["no"] == 112), None)
    if not s:
        return
    # Karşılaştırılan dört araç (sayfanın kararı); sayıları ve sıraları birleştirilmiş tablodan. Dördün en düşük sayısına eşit ya da
    # üstünde anılan her başka ad cümlede "karşılaştırmada yok" diye anılmalı (C5: Vayes Digital, Peec AI ile aynı sayıda).
    ARAC = ("Profound", "Otterly.AI", "Semrush", "Peec AI")
    tab = {x["firma"]: x for x in c["rakip"]}
    if any(a not in tab for a in ARAC):
        dur("112: karşılaştırılan araç birleştirilmiş tabloda yok: %s" % [a for a in ARAC if a not in tab])
    r = [tab[a] for a in ARAC]
    metin = json.dumps(s, ensure_ascii=False)
    beklenen = ["%s, %s, %s ve %s" % ARAC, "%s, %s, %s and %s" % ARAC]
    if r[0]["cevap"] == r[1]["cevap"] == r[2]["cevap"] != r[3]["cevap"]:
        beklenen += ["%s, %s ve %s %d'er cevapta, %s %d cevapta" % (ARAC[0], ARAC[1], ARAC[2], r[0]["cevap"], ARAC[3], r[3]["cevap"]),
                     "%s, %s and %s in %d answers each, %s in %d" % (ARAC[0], ARAC[1], ARAC[2], r[0]["cevap"], ARAC[3], r[3]["cevap"])]
    else:
        beklenen.append("<araçların sayı dağılımı değişti: 112'nin cümlesi yeniden yazılmalı>")
    esik = min(x["cevap"] for x in r)
    for x in c["rakip"]:
        if x["firma"] not in ARAC and x["cevap"] >= esik:
            beklenen += ["aynı sayıda anılan %s bu karşılaştırmada yok" % x["firma"], "%s, named as often, is not in this comparison" % x["firma"]]
    eksik = [b for b in beklenen if b not in metin]
    if eksik:
        dur("112: dört ad cümlesi robotun rakip tablosuyla tutmuyor: %s" % eksik)

def olcumler():
    o1, o2, o3, o4, ot = _olcum_md("o1"), _olcum_md("o2"), _o3(), _o4(), _otorite()
    if [s["sorgu"] for s in o4["satirlar"]] != [s["sorgu"] for s in o3["satirlar"]]:
        dur("4. ölçümün sorguları 3. ölçümle birebir değil")
    if o3["soru"] != len(CM.SAYFALAR):
        dur("ozet.md %d soru diyor, cevap sayfası %d" % (o3["soru"], len(CM.SAYFALAR)))
    for s in CM.SAYFALAR:
        r = next((x for x in o3["satirlar"] if x["no"] == s["no"]), None)
        if not r or r["sorgu"] != s["sorgu"] or r["dil"] != s["dil"]:
            dur("hedef soru %d ölçülen sorguyla birebir değil: %r ↔ %r" % (s["no"], s["sorgu"], r and r["sorgu"]))
    karisan = karisiklik(o3)
    bulan_kapisi(o3, o4)
    ordu_kapisi()
    o4["claude_hucre"] = _claude4(o3, o4)
    c100 = _c100()
    return {"o1": o1, "o2": o2, "o3": o3, "o4": o4, "otorite": ot, "karisan_n": karisan, "c100": c100}

def ana_sss_sayisi(hedef):
    """Ana sayfanın (bu daldaki index.html) FAQPage soru sayısı: sayfa metni "N soruluk FAQPage" derken elle sayı yazılmaz
    (99-URETICI-FISI m.14: taslak canlıdaki 8'i yazmıştı, bu dalda 10)."""
    t = (K22.yol(hedef, "index.html")).read_text(encoding="utf-8")
    for g in re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S):
        for n in (json.loads(g).get("@graph") or [json.loads(g)]):
            if n.get("@type") == "FAQPage":
                return len(n["mainEntity"])
    dur("index.html: FAQPage yok")

def yer_tutucular(M, hedef=None):
    o3 = M["o3"]
    d = {"o3_soru": str(o3["soru"]), "o3_marka_disi_n": str(o3["marka_disi_n"]),
         # dolar sent düzeyinde (ozet.md 3.812 → 3.81): "3,812 dolar"ı İngilizce okuyan model 3 812 diye aktarıyordu (öz-denetim bulgu 4)
         "o3_dolar_tr": ("%.2f" % float(o3["dolar"])).replace(".", ","), "o3_dolar_en": "%.2f" % float(o3["dolar"]),
         "kurulus": KASE["kurulus"], "cevap_sayisi": str(len(CM.SAYFALAR)), "ek_sayisi": str(len(CM.SAYFALAR_EK)),
         "ana_sss_n": str(ana_sss_sayisi(hedef or HEDEF)),
         "otorite_hedef": M["otorite"]["hedef"], "otorite_taslak": M["otorite"]["taslak"],
         "otorite_gonderilen": M["otorite"]["gonderilen"],
         "olcum_n_tr": O.sayi_yazi(len(OLCUM_DIZIN)), "olcum_n_en": O.sayi_yazi(len(OLCUM_DIZIN), True), "olcum_n_tr_b": O.sayi_yazi(len(OLCUM_DIZIN)).capitalize(),
         "o4_marka_disi_n": str(M["o4"]["marka_disi_n"]),
         "karisan_n_tr": O.sayi_yazi(M["karisan_n"]), "karisan_n_en": O.sayi_yazi(M["karisan_n"], True)}
    # öz-denetim C2 (27 Eyl): llms.txt'nin bölümleri dosyadan (bu basım "## Cevaplar"ı da yazar); K51 adım cümlesi kur_ortak'tan
    lt = (hedef or HEDEF)/"llms.txt"
    bolum = re.findall(r"^## (.+)$", lt.read_text(encoding="utf-8"), re.M) if lt.is_file() else []
    if "Cevaplar" not in bolum:
        if "Kanıt" not in bolum:
            dur("llms.txt: '## Kanıt' bölümü yok")
        bolum.insert(bolum.index("Kanıt"), "Cevaplar")
    # PR #130 (Aşama 1, /developers) llms.txt'e "Geliştiriciler ve yapay zekâ ajanları" bölümünü ekledi; İngilizce ad sitenin kendi
    # sözü: kur_kucuk.developers() EN satırı "One landing point for developers and AI agents reading Recla" (developers.html:25).
    LLMS_EN = {"Teşhis": "Diagnosis", "Geliştiriciler ve yapay zekâ ajanları": "Developers and AI agents", "Cevaplar": "Answers",
               "Kanıt": "Proof", "Şirket": "Company"}
    if any(b not in LLMS_EN for b in bolum):
        dur("llms.txt: bilinmeyen bölüm %s (LLMS_EN'e İngilizce adı eklenmeli)" % [b for b in bolum if b not in LLMS_EN])
    LLMS_BOLUM[:] = bolum                                  # K51 llms_bolum muafiyeti bu listeyi taşır (k51_muaf)
    d.update({"llms_bolumler_tr": ", ".join(bolum), "llms_bolumler_en": ", ".join(LLMS_EN[b] for b in bolum),
              "llms_bolum_n_tr": O.sayi_yazi(len(bolum)), "llms_bolum_n_en": O.sayi_yazi(len(bolum), True)})
    d["adim_tr"], d["adim_en"] = O.adim_cumlesi()
    c = M["c100"]
    esle, n_sorgu, n_md, n_mk = ek_claude(c)
    d.update({"c100_soru": str(c["soru"]), "c100_md": str(c["soru"] - c["marka_n"]), "c100_tarih_tr": _gun_tr(c["bas"])[0],
              "c100_tarih_en": _gun_tr(c["bas"])[1], "ek_c_sayfa": str(len(esle)), "ek_c_sorgu": str(n_sorgu),
              "ek_c_md": str(n_md), "ek_c_mk": str(n_mk)})
    for m in ("claude", "gemini", "aimode", "aio"):
        d["o4_md_" + m] = M["o4"]["md"][m]
    for m in ("claude", "chatgpt", "perplexity"):
        d["o3_md_" + m] = o3["md"][m]
        d["o3_adres_" + m] = o3["adres"][m]
        d["o3_firma_" + m] = o3["firma"][m]
    return d


# --- METİN İŞLEME ----------------------------------------------------------------------------------------------------
# Bağlantı işaretlemesi: [metin](/yol) iç bağlantı, [metin](https://alan/…) dış bağlantı (99-URETICI-FISI m.1, 26 Eyl: önceki
# kalıp yalnız /yol tanıyordu; dış bağlantı ham "[metin](https://…)" olarak basılıyor, adresteki rakamlar sayı kapısını
# düşürüyordu). Dış bağlantı yalnız DIS_ALAN'daki alana ve yalnız https ile; yeni sekmede açılır (target="_blank"), açılan sayfa
# bu sayfaya erişemez (rel="noopener"). Kaynak bağlantısıdır, "nofollow" yazılmaz: taslak kuralı 3 "dış kaynak bağlantısı en az 2"
# (ders stratejisi §8) kaynağı göstermek içindir. Kalıba uymayan her "](" görünen metinde kalırsa sayfa BASILMAZ (ham_isaret).
BAG = re.compile(r"\[([^\]]+)\]\(((?:/|https?://)[^)\s]*)\)")
# Taslakların dayandığı dış kaynakların alanları (cevap-ek/*.json; her adres 26 Eyl'de taslak birimince okundu, basımdan önce
# curl ile 200/3xx ölçülür: tools/kur/README). Yeni alan buraya bilerek eklenir; listede olmayan alana bağlantı DURUR.
DIS_ALAN = {
    # motorların ve standartların kendi belgesi
    "developers.google.com", "support.google.com", "developers.openai.com", "support.claude.com", "docs.perplexity.ai",
    "www.anthropic.com", "llmstxt.org", "schema.org",
    # araştırma ve resmî kaynak
    "arxiv.org", "hbr.org", "www.ibm.com", "www.kvkk.gov.tr", "www.istka.org.tr",
    # aynı kategoride dürüst karşılaştırma (K9 · biCkn4qo:238/244): rakibin ya da aracın KENDİ sayfası, yazdığı gibi aktarılır
    "n8n.io", "otterly.ai", "www.semrush.com", "www.tryprofound.com", "peec.ai", "therankcollective.com", "www.argeo.ai",
    "www.removatech.com", "www.tasaahil.com", "revenuebase.ai", "turkiye.ai",
    # Recla'yı sunan şirketin dış kaydı (Sayfa 108)
    "www.linkedin.com", "www.zaimteknopark.com",
}

def doldur(s, Y):
    try:
        return s.format_map(Y)
    except KeyError as e:
        dur("metinde bilinmeyen yer tutucu: %s" % e)

def dis_alan(href):
    m = re.match(r"https://([^/?#]+)", href)
    return m.group(1).lower() if m else None

def html_metin(s, Y):
    """Düz metin → HTML: kaçış + [metin](/yol) ve [metin](https://…) bağlantısı. Başka işaretleme yok."""
    s = doldur(s, Y)
    out, i = [], 0
    for m in BAG.finditer(s):
        out.append(esc(s[i:m.start()]))
        h = m.group(2)
        if h.startswith("/"):
            out.append('<a href="%s">%s</a>' % (attr(h), esc(m.group(1))))
        else:
            out.append('<a href="%s" target="_blank" rel="noopener">%s</a>' % (attr(h), esc(m.group(1))))
        i = m.end()
    out.append(esc(s[i:]))
    return "".join(out)

def duz(s, Y):
    """JSON-LD ve kapılar için düz metin: bağlantı işaretlemesi düşer, metni kalır."""
    return BAG.sub(lambda m: m.group(1), doldur(s, Y))

def cip(ids):
    return (" " + O.k(*ids)) if ids else ""


class Sayfa:
    """İki dilli metin kaydı. Varsayılan dil HTML'e basılır, öbürü düğmededir (TR/EN sözlüğü, sitenin TOGGLE biçimi)."""
    def __init__(self, dil, Y):
        self.dil, self.Y, self.tr, self.en, self.n, self.idler, self.hrefler = dil, Y, {}, {}, 0, [], []
        self.hedef, self.ilk_sss, self.kodlar = None, None, []      # kod bloğu bağlamı (cevap_sayfasi doldurur)
    def s(self, tr, en):
        self.n += 1
        kk = "c%d" % self.n
        t, e = html_metin(tr, self.Y), html_metin(en, self.Y)
        self.tr[kk], self.en[kk] = t, e
        self.hrefler += BAG.findall(doldur(tr, self.Y)) + BAG.findall(doldur(en, self.Y))
        return '<span data-i18n="%s">%s</span>' % (kk, t if self.dil == "tr" else e)
    def v(self, tr, en):
        """Varsayılan dildeki düz metin (JSON-LD için)."""
        return duz(tr if self.dil == "tr" else en, self.Y)
    def iz(self, ids):
        self.idler += list(ids)
        return cip(ids)

TOGGLE_CEVAP = """(function(){
  var TR=__TR__, EN=__EN__;
  var V="__V__";
  function uygula(l){ var d=l==="en"?EN:TR;
    document.querySelectorAll("[data-i18n]").forEach(function(e){ var kk=e.getAttribute("data-i18n"); if(d[kk]!=null) e.innerHTML=d[kk]; });
    document.documentElement.lang=l;
    document.querySelectorAll("[data-dil]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dil")===l?"true":"false"); });
    try{ localStorage.setItem("rc-dil",l); }catch(e){}
  }
  var l=V; try{ l=localStorage.getItem("rc-dil")||V; }catch(e){}
  if(l!==V && Object.keys(l==="en"?EN:TR).length) uygula(l);
  document.querySelectorAll("[data-dil]").forEach(function(b){ b.addEventListener("click",function(){ uygula(b.getAttribute("data-dil")); }); });
})();"""

def sozluk_js(d):
    return json.dumps(d, ensure_ascii=False).replace("</", "<\\/")

# --- TR ikiz sayfanın EN sözlüğü ---------------------------------------------------------------------------------------
# İkiz sayfa öbür dili ikiz adreste sunar; EN sözlüğü cevap-ikiz-en.json'da olan TR ikiz ise EN'yi aynı sayfada da taşır
# (sitenin ortak TR · EN düğmesi sayfanın kendi data-dil düğmesine basar). Kapı: anahtarlar TR ile birebir, her anahtarda
# bağlantılar TR ile aynı sırada, boş değer yok, "customer"/"müşteri" yok, ücretsiz iş sözü yok (yalnız teşhis ücretsiz).
CTA_ESKI = re.compile(r"Ücretsiz, bir kez|Free, once|Get the fifteen-minute customer-leak diagnosis")   # varsayılan düğmeli sayfada kalmamalı
UCRETSIZ_IS = re.compile(r"Ücretsiz, bir kez|Free, once|ilk vaka çalışması ücretsiz|first case study is free|ilk proje ücretsiz|"
                         r"first project is free|free project|ücretsiz proje", re.I)
EN_YASAK = re.compile(r"customer|müşteri", re.I)
HREF = re.compile(r'href="([^"]*)"')

def ikiz_en_oku():
    return json.loads(IKIZ_EN.read_text(encoding="utf-8")) if IKIZ_EN.exists() else {}

def ikiz_en_kapisi(rel, tr, en):
    sorun = []
    eksik, fazla = [k for k in tr if k not in en], [k for k in en if k not in tr]
    if eksik: sorun.append("EN anahtarı eksik: " + ", ".join(eksik))
    if fazla: sorun.append("sayfada olmayan anahtar: " + ", ".join(fazla))
    for k, v in en.items():
        if k not in tr:
            continue
        if not str(v).strip(): sorun.append(k + " boş")
        if HREF.findall(v) != HREF.findall(tr[k]): sorun.append(k + " bağlantı TR'den farklı")
        if EN_YASAK.search(v): sorun.append(k + " 'customer/müşteri'")
        if UCRETSIZ_IS.search(v): sorun.append(k + " ücretsiz iş sözü")
    if sorun:
        dur("%s EN sözlüğü: %s" % (rel, " · ".join(sorun[:6])))
    return {k: en[k] for k in tr}

DIL_DIV = re.compile(r'<div class="dil" role="group" aria-label="Dil / Language">.*?</div>')
SOZLUK_BAS = "var TR="

def _sozluk_yeri(h, rel):
    """Basılı sayfadaki `var TR={…}, EN={…};`: iki sözlük ve EN'nin yeri (başı, sonu)."""
    i = h.find(SOZLUK_BAS)
    if i < 0:
        dur(rel + ": TR/EN sözlüğü yok")
    dec = json.JSONDecoder()
    tr, j = dec.raw_decode(h, i + len(SOZLUK_BAS))
    if not h.startswith(", EN=", j):
        dur(rel + ": EN sözlüğü TR'nin ardında değil")
    en, k = dec.raw_decode(h, j + len(", EN="))
    return tr, en, j + len(", EN="), k

def ikiz_en_yerinde(hedef=None, yaz=True, metinler=None):
    """Basılı sayfaya uygular (varsayılan ve 'abonelik' düğmeli sayfalar; tam basım gerekmez). Varsayılan düğmede yalnız alt satır
    ("Ücretsiz, bir kez") fiyat cümlesine, EN düğme 'buyer-leak'e döner. 'abonelik' düğmesinde ayrıca: ücretsiz iş sözü teşhis + fiyat cümlesine,
    EN düğmedeki 'customer-leak' 'buyer-leak'e döner; EN sözlüğü olan TR ikiz EN sözlüğünü ve iki dil düğmesini alır.
    Bütün sayfalar kapıdan geçmeden hiçbir dosya yazılmaz; ikinci koşu 0 değişiklik. Dönüş: {rel: değişti mi}."""
    hedef = pathlib.Path(hedef or HEDEF)
    _, d_en, a_tr, a_en = CM.DUGME["abonelik"]
    degis = [(CM.CTA_ALT_TR, a_tr), (CM.CTA_ALT_EN, a_en), (CM.CTA_EN, d_en),
             (CM.VAKA_ILK_TR, CM.UCRETSIZ_YOK_TR), (CM.VAKA_ILK_EN, CM.UCRETSIZ_YOK_EN)]
    sozluk = ikiz_en_oku() if metinler is None else metinler
    cikti = {}
    for s in tum():
        tur = s.get("dugme")
        if tur not in (None, "abonelik"):
            continue
        rel = sayfa_rel(s)
        yol = K22.yol(hedef, rel)
        if not yol.exists():
            dur(rel + ": basılı sayfa yok")
        h0 = yol.read_text(encoding="utf-8")
        h = h0
        for eski, yeni in (degis if tur == "abonelik" else degis[:3]):
            h = h.replace(eski, yeni)
        if tur is None:                             # varsayılan düğme: yalnız alt satır ve EN düğme
            kalan = CTA_ESKI.findall(h)
            if kalan:
                dur("%s: eski alt satır/düğme kaldı (%s)" % (rel, kalan[0]))
            cikti[rel] = (yol, h0, h)
            continue
        if s["dil"] == "tr" and rel in sozluk:
            tr, _, a, b = _sozluk_yeri(h, rel)
            h = h[:a] + sozluk_js(ikiz_en_kapisi(rel, tr, sozluk[rel])) + h[b:]
            if len(DIL_DIV.findall(h)) != 1:
                dur(rel + ": dil düğmesi bulunamadı")
            h = DIL_DIV.sub(lambda _m: dil_dugmesi("tr"), h, count=1)
            if IZ_NASIL_EN not in h:
                dur(rel + ": EN açıklama cümlesi (ipucu) sözlükte yok")
        kalan = UCRETSIZ_IS.findall(h)
        if kalan:
            dur("%s: ücretsiz iş sözü kaldı (%s)" % (rel, kalan[0]))
        if EN_YASAK.search(h.replace('"contactType":"customer support"', "")):
            dur(rel + ": 'customer/müşteri' kaldı")
        cikti[rel] = (yol, h0, h)
    yok = [r for r in sozluk if r not in cikti]
    if yok:
        dur("EN sözlüğündeki sayfa 'abonelik' düğmeli basılı sayfa değil: " + ", ".join(yok))
    if yaz:
        for yol, h0, h in cikti.values():
            if h != h0:
                yol.write_text(h, encoding="utf-8")
    return {rel: h != h0 for rel, (_, h0, h) in cikti.items()}

def ikiz_en_sina():
    """Kırmızı: kapı DURMALI ve yazılan dosya 0. Yeşil: dört sayfa yazılır, ikinci koşu 0 değişiklik. Depoya yazmaz."""
    sayfalar = [sayfa_rel(s) for s in tum() if s.get("dugme") in (None, "abonelik")]
    varsayilan = [sayfa_rel(s) for s in tum() if s.get("dugme") is None]
    temel = ikiz_en_oku()
    def kopya():
        d = pathlib.Path(tempfile.mkdtemp(prefix="kur_cevap_ikiz_en_"))
        for r in sayfalar:
            (K22.yol(d, r)).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(HEDEF, r), K22.yol(d, r))
        return d
    def anlik(d):
        return {r: (K22.yol(d, r)).read_bytes() for r in sayfalar}
    F, Y = sorted(temel)
    def m(f):
        x = copy.deepcopy(temel); f(x); return x
    def sayfa_boz(rel, eski, yeni):
        def f(d):
            p = K22.yol(d, rel); t = p.read_text(encoding="utf-8")
            assert eski in t, eski
            p.write_text(t.replace(eski, yeni, 1), encoding="utf-8")
        return f
    kirmizi = [
        ("eksik EN anahtarı", m(lambda x: x[F].pop("c7")), None),
        ("sayfada olmayan anahtar", m(lambda x: x[Y].__setitem__("c999", "Not on the page.")), None),
        ("bağlantı TR'den farklı", m(lambda x: x[Y].__setitem__("c12", x[Y]["c12"].replace('href="/robots/organizasyon/log"', 'href="/robots"'))), None),
        ("EN'de customer", m(lambda x: x[Y].__setitem__("c45", "Get the fifteen-minute customer-leak diagnosis")), None),
        ("EN'de ücretsiz iş", m(lambda x: x[F].__setitem__("c37", "Name, phone, business name. Free, once, no obligation.")), None),
        ("sözlükte basılı olmayan sayfa", m(lambda x: x.__setitem__("cevap/yok-boyle.html", {})), None),
        ("sayfada başka ücretsiz iş sözü", None, sayfa_boz(Y, "<h2>", "<h2>İlk proje ücretsiz. ")),
        ("dil düğmesi yok", None, sayfa_boz(F, '<div class="dil" role="group" aria-label="Dil / Language">', '<div class="dil-yok">')),
        ("varsayılan sayfada başka 'Free, once'", None, sayfa_boz(varsayilan[0], "<h2>", "<h2>Free, once. ")),
        ("varsayılan sayfada başka 'Ücretsiz, bir kez'", None, sayfa_boz(varsayilan[-1], "<h2>", "<h2>Ücretsiz, bir kez. ")),
    ]
    hata = 0
    for ad, metin, boz in kirmizi:
        d = kopya()
        if boz:
            boz(d)
        once = anlik(d)
        try:
            ikiz_en_yerinde(d, metinler=metin)
            print("  ✗ kırmızı geçti:", ad); hata += 1
        except CevapDurdu as e:
            ayni = anlik(d) == once
            print("  %s kırmızı: %s → DURDU, yazılan dosya %d" % ("✓" if ayni else "✗", ad, 0 if ayni else 1))
            hata += 0 if ayni else 1
        shutil.rmtree(d, ignore_errors=True)
    d = kopya()
    ilk = ikiz_en_yerinde(d)
    ikinci = ikiz_en_yerinde(d)
    n1, n2 = sum(ilk.values()), sum(ikinci.values())
    ok = n2 == 0 and set(ilk) == set(sayfalar)
    eski = [r for r in sayfalar if CTA_ESKI.search((K22.yol(d, r)).read_text(encoding="utf-8"))]
    ok = ok and not eski
    print("  %s yeşil: %d sayfa, ilk koşu %d değişti, ikinci koşu %d, eski alt satır kalan %d" % ("✓" if ok else "✗", len(ilk), n1, n2, len(eski)))
    hata += 0 if ok else 1
    shutil.rmtree(d, ignore_errors=True)
    print("ikiz-en sınaması: kırmızı %d · yeşil 1 · hata %d" % (len(kirmizi), hata))
    if hata:
        raise SystemExit(1)

def kim_kirp(ids):
    """Baloncuk sözlüğü (kimlikler3.js RC_KIMLIK + RC_SOZ) yalnız sayfanın çiplerine kırpılır (öz-denetim 26 Eyl 171725
    E1 + bulgu 1: tam sözlük her sayfada 159 ad + 113 cümle taşıyordu, 134/93'ü kullanılmıyor, biri yasaklı bir kaynak adı).
    Tutulan anahtar JS bul() ile aynı kural: tam kimlik, boşluktan önceki ilk parça ya da "CS" öneki."""
    tut = set(ids) | set(i.split(" ")[0] for i in ids) | ({"CS"} if any(i.startswith("CS") for i in ids) else set())
    t = KIM
    for ad in ("RC_KIMLIK", "RC_SOZ"):
        m = re.search(r"(window\.%s = )(\{.*?\})(;\n)" % ad, t, re.S)
        if not m:
            dur("kimlikler3.js: %s sözlüğü bulunamadı" % ad)
        d = json.loads(m.group(2))
        t = t[:m.start(2)] + json.dumps({k: v for k, v in d.items() if k in tut}, ensure_ascii=False) + t[m.end(2):]
    return t

def kuyruk(S):
    # İkiz sayfa (aynı sorunun TR ve EN sayfası, hreflang ile bağlı): öbür dil ikiz sayfanın kendisidir; sözlüğü burada basılmaz
    # (öz-denetim 2 A1-3: 5↔10 ve 3↔9 aynı metni iki sayfada taşıyordu). Dil düğmesi ikize gider (dil_dugmesi).
    tr_, en_ = S.tr, S.en
    if getattr(S, "ikiz_url", None):
        tr_, en_ = (S.tr, {}) if S.dil == "tr" else ({}, S.en)
        if getattr(S, "ikiz_en", None):             # EN sözlüğü olan TR ikiz: EN aynı sayfada da okunur (dil düğmesi iki düğme)
            en_ = ikiz_en_kapisi(S.rel, S.tr, S.ikiz_en)
    from kur_ortak import ortak_alt, MENU_JS   # R4: ortak alt bilgi + menü (dil sayfanın dili)
    return (ortak_alt(dil=S.dil) + "<script>\n" + MENU_JS + "\n</script>\n<script>\n" + kim_kirp(S.idler) + "\n</script>\n<script>\n"
            + TOGGLE_CEVAP.replace("__TR__", sozluk_js(tr_)).replace("__EN__", sozluk_js(en_)).replace("__V__", S.dil)
            + "\n</script>\n<script>\n" + HAREKET + "\n</script>\n")

def dil_dugmesi(dil, ikiz_url=None):
    if ikiz_url:                                   # ikiz sayfa: öbür dil ikizin adresi (hreflang), sözlük değil
        o = "en" if dil == "tr" else "tr"
        dug = '<button type="button" data-dil="%s" aria-pressed="true">%s</button>' % (dil, dil.upper())
        bag = '<a class="dil-ikiz" href="%s" hreflang="%s" lang="%s">%s</a>' % (ikiz_url, o, o, o.upper())
        return '<div class="dil" role="group" aria-label="Dil / Language">%s</div>' % (dug + bag if dil == "tr" else bag + dug)   # sıra her sayfada TR · EN
    return ('<div class="dil" role="group" aria-label="Dil / Language">'
            '<button type="button" data-dil="tr" aria-pressed="%s">TR</button>'
            '<button type="button" data-dil="en" aria-pressed="%s">EN</button></div>'
            % ("true" if dil == "tr" else "false", "true" if dil == "en" else "false"))

def bas_kismi(url, dil, title, desc, alternatif=None):
    """<head> metası (kur_ortak.meta ile aynı alanlar; dil ve og:locale sayfanın varsayılan diline göre)."""
    loc, alt_loc = ("tr_TR", "en_US") if dil == "tr" else ("en_US", "tr_TR")
    hl = ""
    if alternatif:
        hl = "".join('<link rel="alternate" hreflang="%s" href="%s">' % (d, u) for d, u in alternatif)
    return ('<!doctype html><html lang="%s"><head><meta charset="utf-8">' % dil
      + '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
      + '<link rel="canonical" href="%s">%s<meta name="robots" content="index,follow">' % (url, hl)
      + '<meta property="og:type" content="website"><meta property="og:url" content="%s">' % url
      + '<meta property="og:title" content="%s"><meta property="og:description" content="%s">' % (attr(title), attr(desc))
      + '<meta property="og:image" content="%s">' % KURUM["gorsel"]
      + '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
      + '<meta property="og:locale" content="%s"><meta property="og:locale:alternate" content="%s">' % (loc, alt_loc)
      + '<meta name="twitter:card" content="summary_large_image">'
      + '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
      + '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
      + '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
      + '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
      + '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')

# Sayfaya özgü ek stil: yalnız ortak.css değişkenleri (yeni renk 0 · web fontu 0 · görsel 0; kapı cevap_css_kapisi).
CEVAP_CSS = VAKA_CSS + """.dil a.dil-ikiz{color:var(--soluk);font:600 12px/1 var(--sans);padding:8px 13px;border-radius:99px;min-height:44px;min-width:44px;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
.dil a.dil-ikiz:focus-visible{outline:2px solid var(--vurgu)}

.eksen{font-size:13.5px;color:var(--soluk);margin-bottom:10px}
.hero .kisa{font-size:18px;line-height:1.6;max-width:62ch}
.yazan{font-size:13.5px;color:var(--soluk);margin-top:12px}
.soru-liste{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
.soru-liste li{background:var(--kart);border-radius:18px;padding:14px 16px;box-shadow:var(--golge)}
.soru-liste a{font-weight:600;text-decoration:none;display:block;line-height:1.4}
.soru-liste a:hover,.soru-liste a:focus-visible{text-decoration:underline}
.soru-liste small{display:block;margin-top:6px;font-size:13px;color:var(--soluk)}
.kod{background:var(--kart);border-radius:14px;padding:12px 14px;margin:10px 0 14px;overflow-x:auto;font-size:13px;line-height:1.5;box-shadow:var(--golge);white-space:pre-wrap;overflow-wrap:anywhere}
.uzun-tablo{margin-top:16px}
.uzun-tablo summary{cursor:pointer;font-weight:600;padding:10px 0;line-height:24px}
.iz ol{row-gap:20px}
.imza a,.iz a{position:relative}
.imza a::after,.iz a::after{content:"";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%)}
"""
# Dokunma hedefi (öz-denetim bulgu 5): ortak kural (.imza a,.iz a 24 px, kur_ortak) görünümü belirler; cevap sayfalarında bağlantının
# dokunma alanı görünmez bir katmanla 44 px'e çıkar (DruFs8PM · YctmS3iZ eşiği). Katman kutunun altına/üstüne 10'ar px taşar; yol izi
# sarılınca satırlar arası 20 px olur, bir bağlantının katmanı alttaki satırın bağlantısını örtmez (öz-denetim 225517 B1).

def cevap_css_kapisi():
    kotu = re.findall(r"#[0-9A-Fa-f]{3,8}\b|\brgba?\(|\bhsla?\(|url\(|@font-face|@import|font-family", CEVAP_CSS)
    if kotu:
        dur("CEVAP_CSS yeni renk, yazı tipi ya da görsel taşıyor: %s" % kotu[:3])
    if "infinite" in CEVAP_CSS:
        dur("CEVAP_CSS sonsuz animasyon taşıyor")

# KOD BLOĞU (99-URETICI-FISI m.12, Sayfa 107): kopyalanabilir örnek. Metni elle yazılmaz: ya sitenin kendi dosyasından birebir satır
# aralığı (KOD_DOSYA), ya bu sayfanın kendi soru-cevap etiketinden ilk soru ("sayfa-sss": JSON-LD örneği, sayfadaki etiketle aynı veri).
# Kod dil değiştirmez (i18n dışı); sayı kapısı kod metnini saymaz (içerik kaynağın kendisi), em dash ve terim kapıları sayar.
KOD_DOSYA = ("robots.txt", "llms.txt")

def kod_metni(S, b):
    k = b.get("kaynak")
    if k == "sayfa-sss":
        if not S.ilk_sss:
            dur("kod bloğu: sayfa-sss yalnız cevap sayfasında")
        q, a = S.ilk_sss
        return json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}]}, ensure_ascii=False, indent=2)
    if k not in KOD_DOSYA:
        dur("kod bloğu: kaynak %r izinli değil (%s ya da sayfa-sss)" % (k, ", ".join(KOD_DOSYA)))
    p = pathlib.Path(S.hedef or HEDEF)/k
    if not p.is_file():
        dur("kod bloğu: %s yok" % k)
    satir = p.read_text(encoding="utf-8").split("\n")
    a, z = b.get("satir") or (1, len(satir))
    if not (1 <= a <= z <= len(satir)) or not "".join(satir[a - 1:z]).strip():
        dur("kod bloğu: %s satır %s-%s dosyada yok (dosya %d satır)" % (k, a, z, len(satir)))
    return "\n".join(satir[a - 1:z])

def blok_html(S, b):
    if b["tur"] == "kod":
        m = kod_metni(S, b)
        S.kodlar.append(m)
        return '<pre class="kod" tabindex="0"><code>%s</code></pre>' % esc(m)
    if b["tur"] == "p":
        return "<p>%s%s</p>" % (S.s(b["tr"], b["en"]), S.iz(b["iz"]))
    if b["tur"] == "liste":
        return '<ul class="liste">%s</ul>' % "".join(
            "<li>%s%s</li>" % (S.s(m["tr"], m["en"]), S.iz(m["iz"])) for m in b["maddeler"])
    if b["tur"] == "adim":
        return '<div class="adimlar">%s</div>' % "".join(
            '<div class="adim"><div class="no">%d</div><div><h3>%s</h3><p>%s%s</p></div></div>'
            % (i + 1, S.s(*a["b"]), S.s(a["tr"], a["en"]), S.iz(a["iz"])) for i, a in enumerate(b["adimlar"]))
    dur("bilinmeyen blok türü: %r" % b.get("tur"))

def imza(S):
    return ('<p class="imza">Recla · %s · <a href="/kvkk">KVKK</a> · <a href="/iletisim">%s</a><br>%s</p>'
            % (KURUM["mail"], S.s("İletişim", "Contact"), kunye()))

C5_EN = "Contact us in English: %s"   # METIN-SONUC §8 C5 birebir

def son_bolum(S, alt=True, tur=None):
    """alt=False: 12 sorunun yazdığı kamusal sayfalar (vaka, dizin). Alt satır ("Ücretsiz, bir kez…") fiyat sözcüğü taşır; koordinatör
    25 Eyl: o sayfalarda fiyat sözcüğü geçmez (kamusal_kapisi). tur: sayfanın düğmesi (CM.DUGME anahtarı; 99-URETICI-FISI m.4:
    müşteri kaçağı düğmesi görünürlük sayfalarında konu dışı). Hedef her sayfada aynı: /#teshis-formu (tek eylem)."""
    if tur is None:                                    # tur 2 (5 Eki): şef kararı A (6ae17bb0) cevap sayfaları canlı (#130) → main'in varsayılanı;
        d_tr, d_en, a_tr, a_en = CM.CTA_TR, CM.CTA_EN, CM.CTA_ALT_TR, CM.CTA_ALT_EN   # CM.DUGME["abonelik"] o kararla kalkmıştı (KeyError)
    elif tur in CM.DUGME:
        d_tr, d_en, a_tr, a_en = CM.DUGME[tur]
    else:
        dur("bilinmeyen düğme: %r (CM.DUGME: %s)" % (tur, sorted(CM.DUGME)))
    if S.dil == "en":
        # C5 (tek prototip onarım 2 · METIN-SONUC §8 C5, WWP F6 · 4T geçiş): İngilizce form yok; EN okur Türkçe forma düşüyordu.
        # Düğme yalnız İngilizce form varsa forma gider; yoksa «Contact us in English: hello@recla.app» (adres sitede yazılı: KURUM["mail"]).
        # Alt satır Türkçe formun alanlarını anlattığı için EN sayfada yok.
        return '<section class="son"><a class="pill" href="mailto:%s">%s</a></section>' % (
            KURUM["mail"], S.s(d_tr, C5_EN % KURUM["mail"]))
    dugme = S.s(d_tr, d_en)                            # önce düğme: i18n anahtar sırası cevap sayfalarında değişmesin
    alt_satir = ('<p class="aciklama" style="text-align:center">%s</p>' % S.s(a_tr, a_en)) if alt else ""
    return '<section class="son"><a class="pill" href="/#teshis-formu">%s</a>%s</section>' % (dugme, alt_satir)

def lejant(S):
    return '<p class="aciklama">%s%s</p>' % (S.s(LEJANT_TR + " " + IZ_NASIL_TR, LEJANT_EN + " " + IZ_NASIL_EN), S.iz(["SJ9l98kf"]))

def yol_izi(S, adimlar):
    """adimlar: [(href|None, tr, en)]"""
    li = "".join(('<li><a href="%s">%s</a></li>' % (h, S.s(tr, en))) if h else ('<li aria-current="page">%s</li>' % S.s(tr, en))
                 for h, tr, en in adimlar)
    return '<nav class="iz" aria-label="Sayfa yolu"><ol>%s</ol></nav>' % li

def iz_ld(url, adimlar, dil):
    return {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": (tr if dil == "tr" else en), "item": (SITE + h if h else url)}
        for i, (h, tr, en) in enumerate(adimlar)]}

def varlik_ref():
    """Sayfanın konusu Recla. Teknik robotunun (PR #74) kur_ortak'ta Brand düğümü (#marka, Organization'ın içinde) varsa onun
    kimliği, yoksa kurum düğümü (#kurum). Kimlik kur_ortak'tan okunur; iki değişiklik aynı kimliği kullanır (koordinatör 25 Eyl:
    "Teknik robotunun PR #74'teki Brand/Organization düğümüyle aynı kimlikler kullanılsın"). Yayımcı her durumda #kurum."""
    return {"@id": getattr(O, "MARKA_ID", SITE + "/#kurum")}

def yazan(S):
    return '<p class="yazan">%s%s</p>' % (S.s(*CM.YAZAN), S.iz(["a0GjG6td"]))

def tum():
    """Basılan bütün cevap sayfaları: 12 ölçülen hedef soru + ölçülmemiş ek sorular (SAYFALAR_EK)."""
    return CM.SAYFALAR + CM.SAYFALAR_EK

def ek_mi(s):
    return any(s is x for x in CM.SAYFALAR_EK)

def sayfa_url(s):
    return SITE + "/cevap/" + s["slug"]

def sayfa_rel(s):
    return "cevap/%s.html" % s["slug"]


# --- SAYFALAR --------------------------------------------------------------------------------------------------------
def _yer(y, no):
    """İşaret sayfaya göre yazılabilir (öz-denetim 3, 27 Eyl: EN'de her birim kendi cümlesiyle, kopya kalıp yok): {no: metin, "*": varsayılan}."""
    return y.get(no, y.get("*", "")) if isinstance(y, dict) else y

def tek_kaynak(s):
    """Öz-denetim A2 (şef 27 Eyl): CM.TEK_KAYNAK'taki cümle yalnız ev sayfasında tam; öbür sayfalarda kısa işaretle değişir ya da
    düşer. Sayfanın kopyası döner (kaynak veri değişmez). Boş kalan liste maddesi düşer."""
    no = s["no"]
    s = copy.deepcopy(s)
    gorulen = {"tr": set(), "en": set()}             # sayfa içinde ≥SAYFA_ICI_ESIK sözcüklük cümle ve işaret bir kez (öz-denetim 2 A1)
    adim_gor = {"tr": False, "en": False}            # K51 adım cümlesi ({adim_*}) sayfada bir kez
    adim_metin = dict(zip(("tr", "en"), O.adim_cumlesi()))
    def degis(x, dil):
        """K51 adım cümlesi sayfada bir kez + TEK_KAYNAK değişimleri (işaret · ayna · evde)."""
        for adim in ("{adim_%s}" % dil, adim_metin[dil]):   # yer tutucu ya da düz yazılmış K51 cümlesi: sayfada bir kez
            if adim in x:
                if adim_gor[dil]:
                    x = x.replace(adim, "")
                adim_gor[dil] = True
        for e in CM.TEK_KAYNAK:
            if e.get(dil) and e[dil] in x:
                ev_her = set(e["ev"]) | set(e.get("ev_tr", ())) | set(e.get("ev_en", ()))
                if no not in e.get("ev_" + dil, e["ev"]) and no in ev_her and not s.get("ikiz"):
                    # öz-denetim 3 (27 Eyl): öbür dilin evi olan iki dilli sayfada bu dil de aynı anlamı taşır (104 EN c21)
                    if e.get("ayna_" + dil):
                        x = x.replace(e[dil], e["ayna_" + dil])
                elif no not in e.get("ev_" + dil, e["ev"]):
                    x = x.replace(e[dil], _yer(e["yerine_" + dil], no))
                elif e.get("evde_" + dil):            # ev sayfasında da ana sayfanın cümlesi birebir kalmaz (öz-denetim 2 A1, index SSS)
                    x = x.replace(e[dil], e["evde_" + dil])
        return re.sub(r"\s{2,}", " ", x).strip()
    def kisalt(x, dil, dusur=True, isle=True):
        """Sayfa içi kısaltma: birimde aynı cümle bir kez; aynı adrese giden ikinci işaret düşer; sayfada daha önce geçmiş 7+
        sözcüklük cümle ve işaret düşer. Döner (metin, düşen cümleler). dusur=False: hiçbir cümle düşmez (yalnız görülenlere yazılır);
        isle=False: deneme, sayfanın görülen kümesi değişmez."""
        gorulen_ = gorulen[dil] if isle else set(gorulen[dil])
        gor, cik, dusen = set(), [], []                # birim içinde aynı cümle (ör. iki işaret aynı sayfaya) bir kez
        isaret = {_yer(e.get("yerine_" + dil), no) for e in CM.TEK_KAYNAK} - {"", None}
        parca = re.split(r"(?<=[.!?])\s+", x)
        hrf = lambda c: {h.split("#")[0] for h in re.findall(r"\]\(([^)]+)\)", c)}
        # öz-denetim 2 A2: birimin kendi cümlesi zaten aynı adrese gidiyorsa ya da işaret ikinci kez geliyorsa işaret düşer
        hedef_gor = set().union(*[hrf(c) for c in parca if c not in isaret]) if parca else set()
        for c in parca:
            k = katla(BAG.sub(lambda m: m.group(1), c))
            dus = False
            if c and c in gor:
                dus = True
            h_ = hrf(c)
            if not dus and c in isaret and h_ and h_ <= hedef_gor:
                dus = True
            hedef_gor |= h_
            kunye_ = re.search(r"(?:Mah|Cad|Şti|Ltd|Sok|No)\.$|MERSİS|Tüzel ad|^Adres:|^Address:", c)   # künye parçası (kısaltma noktası) tekilleşmez
            if not dus and (len(c.split()) >= SAYFA_ICI_ESIK or c in isaret) and "{" not in c and not kunye_:
                bas_ = not cik and len(c.split()) < TEKRAR_ESIK and c not in isaret   # birimin baş cümlesi (maddenin adı) kısa tekrarda kalır
                if k in gorulen_ and not bas_:
                    dus = True
                gorulen_.add(k)
            if dus and dusur:
                dusen.append(c)
                continue
            gor.add(c); cik.append(c)
        return (" ".join(cik) if cik else x), dusen   # birimin tamamı tekrar ise birim olduğu gibi kalır (boş cevap basılmaz)
    # öz-denetim 6 (27 Eyl): kısaltma dil- ve özne-duyarlı. Bir dilde kısaltılan birim öbür dilde de aynı sayıda cümleyle kısaltılır,
    # yoksa hiçbir dilde kısaltılmaz (istanbul EN c20, musteri-kacagi EN c32, recla-nedir EN c43 yalnız EN'de cümle kaybediyordu).
    # Öznesi kendine ait birim ("[ARGEO](…): …", "[Remova Tech](…): …") başka öznenin cümlesiyle tekrar sayılmaz: kısaltılmaz.
    OZNELI = re.compile(r"^\s*\[[^\]]+\]\([^)]+\):\s")      # "[Ad](adres): …" = öznesi adlı madde
    ikiz_ = bool(s.get("ikiz")) or any(x.get("ikiz") == no for x in CM.SAYFALAR + CM.SAYFALAR_EK)   # ikiz sayfa tek dilli basılır
    def cevir_birim(tr, en):
        xt, xe = degis(tr, "tr"), degis(en, "en")
        if ikiz_ or not KISALTMA_DIL_OZNE:                                     # öbür dil ikiz adreste: kısaltma yalnız sayfanın kendi dilinde anlamlı
            return kisalt(xt, "tr")[0], kisalt(xe, "en")[0]
        _, dt = kisalt(xt, "tr", isle=False)
        _, de = kisalt(xe, "en", isle=False)
        ozneli = bool(OZNELI.match(xt)) or bool(OZNELI.match(xe))
        kis = len(dt) == len(de) and not (ozneli and (dt or de))
        return kisalt(xt, "tr", dusur=kis)[0], kisalt(xe, "en", dusur=kis)[0]
    def birim(u):
        u["tr"], u["en"] = cevir_birim(u["tr"], u["en"])
        if bool(u["tr"].strip()) != bool(u["en"].strip()):   # öz-denetim 2 (27 Eyl): işaret boşsa bir dilde cevap boş kalıyordu
            dur("TEK_KAYNAK: sayfa %s'de bir birim tek dilde boş kaldı (TR %r · EN %r); satırın yerine_* işareti boş olmamalı"
                % (no, u["tr"][:60], u["en"][:60]))
    birim(s["kisa"])
    for b in s["govde"]:
        for x in b["bloklar"]:
            if x["tur"] == "p":
                birim(x)
            elif x["tur"] == "liste":
                for m in x["maddeler"]:
                    birim(m)
                x["maddeler"] = [m for m in x["maddeler"] if m["tr"].strip() or m["en"].strip()]
            elif x["tur"] == "adim":
                for a in x["adimlar"]:
                    birim(a)
    for q in s["sss"]:
        birim(q)
    return s

def tek_kaynak_kapisi():
    """Her TEK_KAYNAK satırı ev sayfalarından birinde gerçekten duruyor (yoksa satır bayat: DUR)."""
    for e in CM.TEK_KAYNAK:
        ev = set(e["ev"]) | set(e.get("ev_tr", ())) | set(e.get("ev_en", ()))
        evler = [x for x in tum() if x["no"] in ev]
        metin = " ".join(json.dumps(x, ensure_ascii=False).replace('\\"', '"') for x in evler)
        cumle = [c for c in (e.get("tr"), e.get("en"), e.get("evde_tr"), e.get("evde_en")) if c]
        if not evler or not cumle or not any(c in metin for c in cumle):
            dur("TEK_KAYNAK: %r ev sayfasında (%s) yok; satır bayat" % ((cumle or ["?"])[0][:60], sorted(ev)))

# SAYFALAR ARASI TEKRAR (şef 27 Eyl, öz-denetim A1/A2): varsayılan dilde görünen paragraf ve maddelerde ≥12 sözcüklük aynı cümle
# iki ya da daha çok sayfada = DUR. Gezinme (bağlantı listesi), künye, yazan/lejant/not satırları, ölçüm izi dışarıda. Bilinçli ortak
# blok tek yerde tanımlı: yalnız K51 adım cümlesi (kur_ortak.adim_cumlesi, TR ve EN).
TEKRAR_ESIK = 12
KISALTMA_DIL_OZNE = True                                 # öz-denetim 6: sayfa içi kısaltma dil- ve özne-duyarlı (--sina eski kuralı dener)
SAYFA_ICI_ESIK = 7                                       # aynı sayfada (sss cevabı dahil) 7+ sözcüklük cümle ve işaret bir kez basılır
# Teşhis ücret cümlesinin (teshis_metin.TESHIS_TR/EN) birebir durması gereken cevap sayfaları: teshis_metin.CEVAPLAR (101 · 108)
# + fiyat sayfası 109 (teşhis adımı). Muafiyet yalnız bu sayfalarda, sayfa başına bir kez (denetçi d29667, 1 Eki: sınırsız muafiyet
# 8 sayfada geçiyordu).
TESHIS_SAYFA = (101, 108, 109)
def tekrar_kapisi(belgeler):
    """Öz-denetim 2 (27 Eyl): TR ve EN ayrı; her birimin varsayılan dildeki görünür metni ve öbür dildeki sözlük değeri taranır.
    Sayfalar arası ya da aynı sayfada iki ayrı birimde ≥TEKRAR_ESIK sözcüklük aynı cümle = DUR. Şablon satırları (künye, yazan,
    lejant, not, konu etiketi), gezinme ve ölçüm izi dışarıda; bilinçli ortak blok K51 adım cümlesi; teşhis ücret cümlesi yalnız
    TESHIS_SAYFA'larda, sayfa başına bir kez."""
    # 1 Eki (onarim/kur-cevap): teşhis ücret cümlesinin tek tanımı teshis_metin.TESHIS_TR/EN; test/teshis-metni teşhis sayfalarında
    # BİREBİR ister. Sayfalar arası tekrar sayılmaz ANCAK bütün geçişler TESHIS_SAYFA'da ve her sayfada bir kez ise; aynı sayfa
    # içinde, başka sayfada ya da değişmiş kopyası DURUR.
    import teshis_metin as TM
    teshis = {katla(TM.TESHIS_TR), katla(TM.TESHIS_EN)}
    teshis_ad = {sayfa_rel(x) for x in tum() if x["no"] in TESHIS_SAYFA}
    ortak = {katla(x) for x in O.adim_cumlesi()}
    ortak_parca = ortak | {katla(p) for x in O.adim_cumlesi() for p in re.split(r"(?<=[.!?:;])\s+", x)}
    # Tur 2 (şef 8ec51732 kararı B, 5 Eki): fiyat satırı (kur_anasayfa_e.FIYAT_TR/EN, tek tanım) kullanıcının onayladığı METIN §3.3
    #   ("fiyat soran okur döngüye girmez") ve C8 yamasıyla (kur_onarim2_metin) bilerek her cevap sayfasında; SAYFALAR ARASI tekrar
    #   sayılmaz. Aynı sayfada iki kez geçerse yine DURUR (ic_yer bu kümeyi kullanmaz).
    import kur_anasayfa_e as _KE
    fiyat_ortak = {katla(c.strip()) for f in (_KE.FIYAT_TR, _KE.FIYAT_EN) for c in re.split(r"(?<=[.!?])\s+", f)}
    yer, orj, ic_yer = {}, {}, {}
    for ad, doc in belgeler:
        sz = re.search(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S)
        TRd, ENd = (json.loads(sz.group(1)), json.loads(sz.group(2))) if sz else ({}, {})
        g = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<nav\b.*?</nav>", " ", doc.split("</head>", 1)[-1], flags=re.S)
        for n, (tag, oz, ic) in enumerate(re.findall(r"<(p|li)(\b[^>]*)>(.*?)</\1>", g, re.S)):
            if re.search(r'class="(imza|yazan|aciklama|not|eksen|vaka-rozet)"', oz) or 'data-neden="gezinme"' in oz:
                continue
            ic = re.sub(r'<code class="k">[^<]*</code>|<small class="olcum-iz">.*?</small>', " ", ic)
            anahtar = re.findall(r'data-i18n="([a-z]\d+)"', ic)
            for dil, d in (("tr", TRd), ("en", ENd)):
                parca = [d[k] for k in anahtar if k in d] if anahtar and d else ([ic] if not anahtar else [])
                metin = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", " ".join(parca)))).strip()
                for c in re.split(r"(?<=[.!?])\s+", metin):
                    k = katla(c.strip())
                    if len([w for w in c.split() if re.search(r"\w", w)]) >= TEKRAR_ESIK and k not in ortak and k not in fiyat_ortak:
                        yer.setdefault((dil, k), set()).add((ad, n)); orj[(dil, k)] = c.strip()
                # öz-denetim 3 (27 Eyl): sayfa içinde iki nokta ve noktalı virgülden sonraki parça da ayrı sayılır (musteri-kacagi c36/c42)
                for c in re.split(r"(?<=[.!?:;])\s+", metin):
                    k = katla(c.strip())
                    if len([w for w in c.split() if re.search(r"\w", w)]) >= TEKRAR_ESIK and k not in ortak_parca:
                        ic_yer.setdefault((ad, dil, k), set()).add(n); orj[("ic", dil, k)] = c.strip()
    def teshis_izinli(k, v):
        adlar = [a for a, _ in v]
        return k[1] in teshis and set(adlar) <= teshis_ad and len(adlar) == len(set(adlar))
    # Tur 2 (5 Eki): B9b (9e65c681) TR ikiz sayfa EN'sini cevap-ikiz-en.json'dan ikizinin EN metniyle aynı sayfada da taşır (tasarım);
    #   yalnız EN'de, yalnız {TR ikiz, EN ikizi} çiftinde ve her sayfada bir kez geçen cümle tekrar sayılmaz. Başka her tekrar DURUR.
    _no = {x["no"]: sayfa_rel(x) for x in tum()}
    _ikiz = {frozenset((sayfa_rel(x), _no[x["ikiz"]])) for x in tum() if x.get("ikiz") in _no and sayfa_rel(x) in ikiz_en_oku()}
    def ikiz_izinli(k, v):
        adlar = [a for a, _ in v]
        return k[0] == "en" and len(adlar) == 2 and frozenset(adlar) in _ikiz
    cok = sorted(((k, v) for k, v in yer.items() if len(v) > 1 and not teshis_izinli(k, v) and not ikiz_izinli(k, v)), key=lambda x: -len(x[1]))
    ic = [(k, v) for k, v in ic_yer.items() if len(v) > 1]
    if ic:
        dur("birebir tekrar aynı sayfada %d parçada (≥%d sözcük, iki nokta/noktalı virgülden sonrası dahil): %s" % (len(ic), TEKRAR_ESIK,
            " | ".join("%s %s %s: %s" % (k[0].replace("cevap/", "")[:14], k[1], sorted(v), orj[("ic",) + k[1:]][:110]) for k, v in ic[:20])))
    if cok:
        dur("birebir tekrar %d cümlede (≥%d sözcük; sayfalar arası ya da aynı sayfada iki birimde; ortak metin tek kaynakta dursun, "
            "CM.TEK_KAYNAK): %s" % (len(cok), TEKRAR_ESIK, " | ".join("%s %d yer (%s): %s" % (k[0], len(v), ",".join(sorted({a.replace("cevap/", "")[:14] for a, _ in v})), orj[k][:130]) for k, v in cok[:40])))
    return len(yer)

def iddia_kapisi(belgeler, hedef):
    """İddia eşleme (şef fişi S75b, 27 Eyl): cümle bağlandığı sayfayla ve /robots durumuyla çelişmez; birimde aynı iş iki yönlü
    anılmaz; aynı kural birimde iki kez yazılmaz. Kapı tools/kur/iddia_esle.py; bulgu varsa hiçbir dosya yazılmaz."""
    import iddia_esle as IE
    bul = IE.denetle(belgeler, hedef)
    if bul:
        dur("iddia eşleme %d bulgu (a bağlantı · b /robots durumu · c birim içi çelişki · d kural tekrarı): %s" % (len(bul), " | ".join(
            "%s %s %s %s: %s" % (b["tur"], b["sayfa"].replace("cevap/", "")[:24], b["dil"], b["birim"], b["neden"][:110]) for b in bul[:12])))

def cevap_sayfasi(s, Y, hedef=None):
    ek_s = ek_mi(s)
    s = tek_kaynak(s)
    S = Sayfa(s["dil"], Y)
    S.hedef = hedef
    url = sayfa_url(s)
    ikiz = next((x for x in tum() if x["no"] == s.get("ikiz")), None)
    alternatif = sorted([(s["dil"], url), (ikiz["dil"], sayfa_url(ikiz))]) if ikiz else None
    eks, asm = CM.EKSEN[s["eksen"]], CM.ASAMA[s["asama"]]
    kisa_soru = s["soru"][0] if s["dil"] == "tr" else s["soru"][1]
    # Yol izinin son adımı: ölçülen hedef soruda numarası ("Soru 3"); ek sayfada numara basılmaz (99-URETICI-FISI m.13: "Soru 102"
    # sayısının kaynağı yok), sayfanın kısa adı basılır (başlığın " · Recla" öncesi · EN: sorunun kendisi).
    kb = s["baslik"].replace(" · Recla", "")      # yol izinin son adımı sayfanın kısa adı; numara basılmaz (dizinde numara yok)
    son = (kb, s["soru"][1]) if s["dil"] == "tr" else (s["soru"][0], kb)
    adimlar = [("/", "recla.app", "recla.app"), ("/cevaplar", "Cevaplar", "Answers"), (None, son[0], son[1])]
    S.ilk_sss = (S.v(*s["soru"]), S.v(s["kisa"]["tr"], s["kisa"]["en"]))
    S.ikiz_url = ("/cevap/" + ikiz["slug"]) if ikiz else None
    S.rel = sayfa_rel(s)
    S.ikiz_en = ikiz_en_oku().get(S.rel) if (ikiz and s["dil"] == "tr") else None
    parca = [JS_ISARET, '<main class="sayfa">', ust(None, dil=s["dil"]), dil_dugmesi(s["dil"], None if S.ikiz_en else S.ikiz_url),
             yol_izi(S, adimlar),
             '<section class="hero">',
             '<p class="eksen"%s>%s · %s</p>' % (giris(1), S.s(eks[0], eks[1]), S.s(asm[0], asm[1])),
             "<h1%s>%s</h1>" % (giris(2), S.s(*s["soru"])),
             '<p class="kisa"%s>%s%s</p>' % (giris(3), S.s(s["kisa"]["tr"], s["kisa"]["en"]), S.iz(s["kisa"]["iz"])),
             yazan(S), lejant(S), "</section>"]
    for b in s["govde"]:
        parca.append('<section class="bolum"><h2>%s</h2>%s</section>' % (S.s(*b["h"]), "".join(blok_html(S, x) for x in b["bloklar"])))
    sss_ld = [{"@type": "Question", "name": S.v(*s["soru"]),
               "acceptedAnswer": {"@type": "Answer", "text": S.v(s["kisa"]["tr"], s["kisa"]["en"])}}]
    det = []
    for q in s["sss"]:
        det.append('<details><summary>%s</summary><div class="cevap"><p>%s%s</p></div></details>'
                   % (S.s(*q["q"]), S.s(q["tr"], q["en"]), S.iz(q["iz"])))
        sss_ld.append({"@type": "Question", "name": S.v(*q["q"]), "acceptedAnswer": {"@type": "Answer", "text": S.v(q["tr"], q["en"])}})
    parca.append('<section class="bolum sss"><h2>%s</h2>%s</section>' % (S.s("Sık sorulanlar", "Frequently asked"), "".join(det)))
    ilgili = []
    # Karşılıklı (öz-denetim bulgu 6: 11 ek sayfa hedeflere bağlanıyor, hiçbir kardeş onlara bağlanmıyordu): bu sayfayı "ilgili"
    # listesine koyan ek sayfa burada da listelenir. Soru kendi dilinde basılır; sayfanın dilinden farklıysa lang ile işaretlenir.
    geri = [p["no"] for p in CM.SAYFALAR_EK if s["no"] in p["ilgili"] and p["no"] not in s["ilgili"] and p["no"] != s["no"]]
    for no in list(s["ilgili"]) + geri:
        x = next((p for p in tum() if p["no"] == no), None)
        if x is None:
            dur("%s: ilgili sayfa %r yok" % (s["slug"], no))
        metin = x["soru"][0] if x["dil"] == "tr" else x["soru"][1]
        ilgili.append('<li><a href="/cevap/%s"%s>%s</a></li>' % (x["slug"], ' lang="%s"' % x["dil"] if x["dil"] != s["dil"] else "", S.s(metin, metin)))
    parca.append('<section class="bolum"><h2>%s</h2><ul class="liste">%s</ul><p class="not">%s%s</p><p class="not">%s</p></section>'
                 % (S.s("İlgili cevaplar", "Related answers"), "".join(ilgili), S.s(*CM.ETKI), S.iz(["biCkn4qo"]),
                    S.s("Bütün sorular: [Cevaplar](/cevaplar).", "All questions: [Answers](/cevaplar).")))
    parca += [son_bolum(S, tur=s.get("dugme")), imza(S), "</main>"]
    govde = kovala(S, "".join(parca), s["no"], KOVALAR, KULLANILAN)
    title, desc = s["baslik"], s["aciklama"]
    faq = {"@type": "FAQPage", "@id": url + "#sss", "inLanguage": s["dil"], "mainEntity": sss_ld}
    sayfa_d = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "headline": kisa_soru,
               "description": desc, "inLanguage": s["dil"], "isPartOf": {"@id": SITE + "/#site"},
               "about": varlik_ref(), "publisher": {"@id": SITE + "/#kurum"}, "author": {"@id": SITE + "/#kurum"},
               "breadcrumb": {"@id": url + "#iz"}, "mainEntity": {"@id": url + "#sss"},
               "primaryImageOfPage": KURUM["gorsel"], "dateModified": "2000-01-01"}
    doc = (bas_kismi(url, s["dil"], title, desc, alternatif) + kafa(attr(title), attr(desc), CEVAP_CSS)
           + ld(sayfa=sayfa_d, ekstra=[faq, iz_ld(url, adimlar, s["dil"])])
           + "</head><body>" + govde + "\n" + kuyruk(S) + "</body></html>")
    return doc, S, {"faq": sss_ld, "url": url, "title": title, "desc": desc}

def dizin_sayfasi(Y):
    D = CM.DIZIN
    S = Sayfa("tr", Y)
    url = SITE + "/cevaplar"
    adimlar = [("/", "recla.app", "recla.app"), (None, "Cevaplar", "Answers")]
    parca = [JS_ISARET, '<main class="sayfa">', ust(None, dil="tr", kendi="/cevaplar"), dil_dugmesi("tr"), yol_izi(S, adimlar), '<section class="hero">',
             "<h1%s>%s</h1>" % (giris(1), S.s(*D["h1"])),
             '<p class="kisa"%s>%s%s</p>' % (giris(2), S.s(D["giris"]["tr"], D["giris"]["en"]), S.iz(D["giris"]["iz"])),
             '<p class="yazan">%s%s</p>' % (S.s(D["olcum"]["tr"], D["olcum"]["en"]), S.iz(D["olcum"]["iz"])),
             yazan(S), lejant(S), "</section>"]
    liste_ld = []
    for e in D["eksen_sira"]:
        li = []
        for s in [x for x in CM.SAYFALAR if x["eksen"] == e]:
            metin = s["soru"][0] if s["dil"] == "tr" else s["soru"][1]
            asm = CM.ASAMA[s["asama"]]
            li.append('<li><a href="/cevap/%s" lang="%s">%s</a><small>%s · %s</small></li>'
                      % (s["slug"], s["dil"], esc(metin), S.s(asm[0], asm[1]), "TR" if s["dil"] == "tr" else "EN"))
            liste_ld.append({"@type": "ListItem", "position": len(liste_ld) + 1, "url": sayfa_url(s), "name": metin})
        parca.append('<section class="bolum"><h2>%s</h2><ul class="soru-liste">%s</ul></section>'
                     % (S.s(*CM.EKSEN[e]), "".join(li)))
    # Ölçülmemiş ek sorular (dalga 4): ayrı bölüm; hedef soruların ölçüm cümlesi bunları kapsamaz.
    li = []
    for e in D["eksen_sira"]:
        for s in [x for x in CM.SAYFALAR_EK if x["eksen"] == e]:
            metin = s["soru"][0] if s["dil"] == "tr" else s["soru"][1]
            li.append('<li><a href="/cevap/%s" lang="%s">%s</a><small>%s · %s</small></li>'
                      % (s["slug"], s["dil"], esc(metin), S.s(*CM.EKSEN[e]), "TR" if s["dil"] == "tr" else "EN"))
            liste_ld.append({"@type": "ListItem", "position": len(liste_ld) + 1, "url": sayfa_url(s), "name": metin})
    if li:
        parca.append('<section class="bolum"><h2>%s</h2><p>%s%s</p><ul class="soru-liste">%s</ul></section>'
                     % (S.s(*D["ek_h2"]), S.s(D["ek_giris"]["tr"], D["ek_giris"]["en"]), S.iz(D["ek_giris"]["iz"]), "".join(li)))
    parca.append('<section class="bolum"><h2>%s</h2><p>%s%s</p></section>'
                 % (S.s("Recla önce Recla için", "Recla first, for Recla"),
                    S.s("Bu soruların taban ölçümü, işi yapan robotlar ve yeniden ölçüm yöntemi [Recla'nın kendi vakasında](/vaka/recla-geo).",
                        "The baseline for these questions, the robots doing the work and the re-measurement method are in [Recla's own case](/vaka/recla-geo)."),
                    S.iz(["XJUqWH34"])))
    parca += [son_bolum(S, alt=False), imza(S), "</main>"]
    title, desc = D["baslik"], D["aciklama"]
    liste = {"@type": "ItemList", "@id": url + "#liste", "numberOfItems": len(liste_ld), "itemListElement": liste_ld}
    sayfa_d = {"@type": "CollectionPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc,
               "inLanguage": "tr", "isPartOf": {"@id": SITE + "/#site"}, "about": varlik_ref(),
               "publisher": {"@id": SITE + "/#kurum"}, "breadcrumb": {"@id": url + "#iz"}, "mainEntity": {"@id": url + "#liste"},
               "primaryImageOfPage": KURUM["gorsel"], "dateModified": "2000-01-01"}
    doc = (bas_kismi(url, "tr", title, desc) + kafa(attr(title), attr(desc), CEVAP_CSS)
           + ld(sayfa=sayfa_d, ekstra=[liste, iz_ld(url, adimlar, "tr")])
           + "</head><body>" + kovala(S, "".join(parca), "cevaplar", KOVALAR, KULLANILAN) + "\n" + kuyruk(S) + "</body></html>")
    return doc, S, {"url": url, "title": title, "desc": desc}

def _gun_tr(tarih):
    y, a, g = (int(x) for x in tarih[:10].split("-"))
    return "%d %s %d" % (g, O._AY[a], y), "%d %s %d" % (g, AY_EN[a], y)

def _tablo(S, bas, satirlar, etiket_id, genis=False):
    th = "".join('<th scope="col">%s</th>' % S.s(tr, en) for tr, en in bas)
    tr_ = "".join("<tr>%s</tr>" % "".join('<td data-etiket="%s"><span>%s</span></td>' % (attr(bas[j][0]), h) for j, h in enumerate(r))
                  for r in satirlar)
    return '<table class="vaka-tablo%s" aria-labelledby="%s"><thead><tr>%s</tr></thead><tbody>%s</tbody></table>' % (
        " genis" if genis else "", etiket_id, th, tr_)

MOTOR_AD = {"claude": "Claude", "chatgpt": "ChatGPT", "perplexity": "Perplexity"}
MOTOR4_AD = {"claude": ("Claude", "Claude"), "gemini": ("Gemini", "Gemini"),
             "aimode": ("Google yapay zekâ modu", "Google AI Mode"), "aio": ("Google yapay zekâ özeti", "Google AI Overviews")}
OLCULEMEYEN_AD = {"gemini": ("Gemini", "Gemini"), "google-aio": ("Google yapay zekâ özeti", "Google AI Overviews"),
                  "chatgpt": ("ChatGPT", "ChatGPT"), "grok": ("Grok", "Grok"), "perplexity": ("Perplexity", "Perplexity")}

def vaka_sayfasi(Y, M):
    V = CM.VAKA
    S = Sayfa("tr", Y)
    url = SITE + "/vaka/recla-geo"
    adimlar = [("/", "recla.app", "recla.app"), ("/robots", "robotlar", "robots"),
               (kayit_yolu("kurulum"), KAYIT_BASLIK["kurulum"][0], KAYIT_BASLIK["kurulum"][1]), (None, "vaka", "case")]
    o1, o2, o3, o4 = M["o1"], M["o2"], M["o3"], M["o4"]
    def olcum_satiri(o):
        gtr, gen = _gun_tr(o["bas"])
        str_, sen = _gun_tr(o["son"])
        if gtr == str_:
            zaman = S.s("%s, %s ile %s arası" % (gtr, o["bas"][11:], o["son"][11:]), "%s, %s to %s" % (gen, o["bas"][11:], o["son"][11:]))
        else:
            zaman = S.s("%s %s ile %s %s arası" % (gtr, o["bas"][11:], str_, o["son"][11:]), "%s %s to %s %s" % (gen, o["bas"][11:], sen, o["son"][11:]))
        motor = ", ".join(MOTOR_AD[m] for m in o["motorlar"])
        cevap = " · ".join("%s %s" % (MOTOR_AD[m], o["cevapta"][m]) for m in o["motorlar"])
        kaynak = " · ".join("%s %s" % (MOTOR_AD[m], o["kaynakta"][m]) for m in o["motorlar"])
        olcm = ", ".join(OLCULEMEYEN_AD.get(x, (x, x))[0] for x in o["olculemeyen"])
        olcm_en = ", ".join(OLCULEMEYEN_AD.get(x, (x, x))[1] for x in o["olculemeyen"])
        return [zaman, str(o["soru"]), motor, cevap, kaynak, S.s(olcm, olcm_en)]
    g3tr = "%d Eylül %d" % (o3["gun"], o3["yil"]); g3en = "%d September %d" % (o3["gun"], o3["yil"])
    s3 = [S.s("%s, %s ile %s arası (Perplexity %s ile %s arası)" % (g3tr, o3["bas"], o3["son"], o3["p_bas"], o3["p_son"]),
              "%s, %s to %s (Perplexity %s to %s)" % (g3en, o3["bas"], o3["son"], o3["p_bas"], o3["p_son"])),
          str(o3["soru"]), "Claude, ChatGPT, Perplexity",
          S.s("marka dışı %d soruda: Claude %s · ChatGPT %s · Perplexity %s" % (o3["marka_disi_n"], o3["md"]["claude"], o3["md"]["chatgpt"], o3["md"]["perplexity"]),
              "in %d non-brand questions: Claude %s · ChatGPT %s · Perplexity %s" % (o3["marka_disi_n"], o3["md"]["claude"], o3["md"]["chatgpt"], o3["md"]["perplexity"])),
          " · ".join("%s %s" % (MOTOR_AD[m], o3["alinti"][m]) for m in ("claude", "chatgpt", "perplexity")),
          S.s("bu koşunun kapsamında değildi: Gemini, Google yapay zekâ özeti", "not in this run's scope: Gemini, Google AI Overviews")]
    g4tr = "%d Eylül %d" % (o4["gun"], o4["yil"]); g4en = "%d September %d" % (o4["gun"], o4["yil"])
    m4 = ("claude", "gemini", "aimode", "aio")
    s4 = [S.s("%s, %s ile %s arası" % (g4tr, o4["bas"], o4["son"]), "%s, %s to %s" % (g4en, o4["bas"], o4["son"])),
          str(o4["soru"]),
          S.s(", ".join(MOTOR4_AD[m][0] for m in m4), ", ".join(MOTOR4_AD[m][1] for m in m4)),
          S.s("marka dışı %d soruda: %s" % (o4["marka_disi_n"], " · ".join("%s %s" % (MOTOR4_AD[m][0], o4["md"][m]) for m in m4)),
              "in %d non-brand questions: %s" % (o4["marka_disi_n"], " · ".join("%s %s" % (MOTOR4_AD[m][1], o4["md"][m]) for m in m4))),
          S.s(" · ".join("%s %s" % (MOTOR4_AD[m][0], o4["taban"][m]["kaynakta"]) for m in m4),
              " · ".join("%s %s" % (MOTOR4_AD[m][1], o4["taban"][m]["kaynakta"]) for m in m4)),
          S.s("Gemini API (projeye erişim reddi); Gemini girişsiz web üzerinden ölçüldü",
              "Gemini API (project access denied); Gemini was measured through the web without login")]
    bas1 = [("Ölçüm", "Measurement"), ("Soru", "Questions"), ("Motor", "Engines"), ("Recla cevapta", "Recla in the answer"),
            ("recla.app kaynakta", "recla.app in sources"), ("Ölçülemeyen", "Not measured")]
    tablo1 = _tablo(S, bas1, [olcum_satiri(o1), olcum_satiri(o2), s3, s4], "v-olcum", genis=True)
    # öz-denetim 2 C5 (27 Eyl): cevap sayfalarındaki adres ve firma sayıları (3. ölçüm) burada, ölçüm nesnesiyle; sayfalar buraya iz verir
    m3 = ("claude", "chatgpt", "perplexity")
    adres_p = ('<p id="v-adres" data-kova="olcum" data-iz="3. ölçüm · adres ve firma · %s">%s</p>' % (g3tr, S.s(
        "%s ölçümünde, aynı %d soruda web aramasında görülen tekil adres: %s. Firma sayan cevap: %s." % (
            g3tr, o3["soru"], " · ".join("%s %s" % (MOTOR_AD[m], o3["adres"][m]) for m in m3), " · ".join("%s %s" % (MOTOR_AD[m], o3["firma"][m]) for m in m3)),
        "In the %s measurement, unique addresses seen in web search across the same %d questions: %s. Answers that named firms: %s." % (
            g3en, o3["soru"], " · ".join("%s %s" % (MOTOR_AD[m], o3["adres"][m]) for m in m3), " · ".join("%s %s" % (MOTOR_AD[m], o3["firma"][m]) for m in m3)))))
    # 12 HEDEF SORU (koordinatör 25 Eyl: "12 soru hiçbir canlı sayfada yazmıyor"): her soru ölçüldüğü gibi birebir ve kendi dilinde,
    # kendi cevap sayfasına bağlı; yanında altı motordaki taban: Claude, Gemini, Google yapay zekâ modu ve özeti son ölçümden (25 Eyl),
    # ChatGPT ve Perplexity 24 Eyl'den (25 Eyl'de ölçülmediler). Hücreler ölçüm dosyalarından; soru ↔ sayfa eşi olcumler()'de sınandı.
    motor_ad = dict({m: (a, a) for m, a in MOTOR_AD.items()}, **MOTOR4_AD)
    m6 = (("claude", "o4"), ("gemini", "o4"), ("aimode", "o4"), ("aio", "o4"), ("chatgpt", "o3"), ("perplexity", "o3"))
    bas_soru = [("#", "#"), ("Soru · cevap sayfası", "Question · answer page")] + [
        ("%s · %d Eylül" % (motor_ad[m][0], M[o]["gun"]), "%s · %d September" % (motor_ad[m][1], M[o]["gun"])) for m, o in m6]
    r4 = {r["no"]: r for r in o4["satirlar"]}
    marka_no = next(r["no"] for r in o3["satirlar"] if "recla" in katla(r["sorgu"]))
    # Marka sorusu satırında hücre tek başına yanıltmasın: Claude'un "tanımadı"sı benzer ad önerisiyle, Google yapay zekâ modunun
    # "anıldı"sı Reclaim.ai kaydıyla tamamlanır (25 Eyl özeti: "kısmi, koşullu"). Dayanak ad karışıklığı satırları (ham cevapta birebir).
    ad_satiri = {r_[1]: r_ for r_ in KARISIKLIK if r_[0] == "o4"}
    EK_MARKA = {"claude": ("; benzer adlar önerdi", "; suggested similar names", ()),
                "aimode": ("; Reclaim.ai ile karışmış olabileceğini de yazdı", "; also wrote it might be mixed up with Reclaim.ai", ("Reclaim.ai",))}
    for m, (_, _, gerek) in EK_MARKA.items():
        if not ad_satiri[m][4] or not set(gerek) <= set(ad_satiri[m][4]):
            dur("soru tablosu: %s marka hücresinin eki ad karışıklığı satırına dayanmıyor" % m)
    sat_soru = []
    for r in o3["satirlar"]:
        s_ = next(x for x in CM.SAYFALAR if x["no"] == r["no"])
        hucre = dict(r4[r["no"]], claude=o4["claude_hucre"][r["no"]], chatgpt=r["chatgpt"], perplexity=r["perplexity"])
        if r["no"] == marka_no:
            hucre.update({m: (hucre[m][0], hucre[m][1] + e_tr, hucre[m][2] + e_en) for m, (e_tr, e_en, _) in EK_MARKA.items()})
        sat_soru.append([str(r["no"]), '<a href="/cevap/%s" lang="%s">%s</a>' % (s_["slug"], r["dil"], esc(r["sorgu"]))]
                        + [S.s(hucre[m][1], hucre[m][2]) for m, _ in m6])
    tablo_soru = _tablo(S, bas_soru, sat_soru, "v-soru", genis=True)
    bas_ad = [("Motor", "Engine"), ("Ölçüm", "Measurement"), ("Cevaptan birebir", "Verbatim from the answer"),
              ("Öne sürülen başka ad", "Other name put forward")]
    sat_ad = []
    for o, m, dil, alinti, adlar, not_ in KARISIKLIK:    # satırlar ve alıntılar karisiklik() kapısından geçti (ham cevapta birebir)
        ad = " · ".join(esc(a) for a in adlar)
        if not_:
            ad = ("%s (%s)" % (ad, S.s(*not_))) if ad else S.s(*not_)
        sat_ad.append([S.s(*motor_ad[m]), S.s("%d Eylül" % M[o]["gun"], "%d September" % M[o]["gun"]),
                       '<q lang="%s">%s</q>' % (dil, esc(alinti)), ad])
    tablo_ad = _tablo(S, bas_ad, sat_ad, "v-ad", genis=True)
    # CLAUDE 100 SORU (öz-denetim 171725 E3 + bulgu 11): 112 ve /cevaplar bu ölçümü anıyor; ölçüm nesnesi burada yayımlanır:
    # zaman · model · konum ayarı · 100 soru birebir · her soruda Recla cevapta / recla.app kaynakta / sayılan firmalar · rakip tablosu.
    c = M["c100"]
    if c["md_anilan"] or c["kaynakta"] or sum(r["cevapta"] for r in c["satirlar"]) != c["marka_n"]:
        dur("vaka 100 soru: cümle 'adı yalnız markalı %d sorunun cevabında geçti, recla.app kaynakta yok' diyor; ölçüm tutmuyor" % c["marka_n"])
    ctr, cen = _gun_tr(c["bas"])
    def evet(b):
        return S.s("evet", "yes") if b else S.s("hayır", "no")
    c100_marka_kapisi(c)
    def cevapta(r):
        return evet(r["cevapta"]) + (' · <q lang="tr">%s</q>' % esc(kisalt(r["alinti"])) if r["alinti"] else "")
    sat_c = [[str(r["no"]), esc(r["sorgu"]), cevapta(r), evet(r["kaynakta"]),
              esc(", ".join(r["firmalar"])) if r["firmalar"] else S.s("firma yok", "no companies")] for r in c["satirlar"]]
    tablo_c = _tablo(S, [("#", "#"), ("Soru", "Question"), ("Recla cevapta", "Recla in the answer"), ("recla.app kaynakta", "recla.app in sources"),
                         ("Cevapta sayılan firmalar", "Companies named in the answer")], sat_c, "claude-100", genis=True)
    # Sayım numaralı liste (tablo 375 px'te satır başına kart olur): "Firma: N cevap", birden çok yazım varsa yazımlarıyla.
    tablo_r = '<ol class="liste">%s</ol>' % "".join(
        '<li data-kova="olcum" data-iz="#claude-100">%s: %s%s</li>' % (esc(x["firma"]), S.s("%d cevap" % x["cevap"], "%d answers" % x["cevap"]),
                              (" (" + S.s("yazımlar: ", "spellings: ") + esc(" · ".join(x["yazimlar"])) + ")") if len(x["yazimlar"]) > 1 else "")
        for x in c["rakip"])
    # 375 px'te tablo satır başına kart olur: 100 kart sayfayı boğar. Sayım (10 satır) açık, 100 soru varsayılan kapalı <details> içinde
    # (HTML'de durur; tarayıcı ve yapay zekâ tarayıcısı okur).
    bolum_c = ('<section class="bolum"><h2 id="claude-100">%s</h2><p>%s%s</p><h3 id="claude-100-rakip">%s</h3><p>%s</p>%s'
               '<details class="uzun-tablo"><summary>%s</summary>%s</details></section>'
               % (S.s("Claude'a %d soru (%s)" % (c["soru"], ctr), "%d questions to Claude (%s)" % (c["soru"], cen)),
                  S.s("%s, %s ile %s arası Claude'a (model %s, web aramasıyla; konum ayarı ülke %s, saat dilimi %s) %d soru soruldu. %d soru Recla adını taşıyor; "
                      "Recla'nın adı yalnız bu %d sorunun cevabında geçti, marka adı geçmeyen %d soruda hiçbir cevapta geçmedi. "
                      "Adın geçtiği %d cevabın hiçbirinde Claude Recla'yı (recla.app) tanımadı: her biri adı bulamadığını ya da doğrulayamadığını söylüyor, ya da adı \"reklam\", \"reçel\" diye okuyor; "
                      "bu satırlarda \"evet\"in yanındaki alıntı cevabın kendi cümlesi, firma sütunu da Claude'un Recla yerine bulduğu firmalar. recla.app hiçbir cevabın kaynakları arasında yok. "
                      "Son sütun, cevaptaki firmaları çıkaran ikinci bir modelin listesi, yazıldığı gibi. Her sorunun ham cevap metni Recla'nın ölçüm kaydında duruyor; "
                      "bu sayfada yayımlanmadı, çünkü başka firmaların sitelerinden alıntılar taşıyor ve bir insan okumasından geçmedi."
                      % (ctr, c["bas"][11:], c["son"][11:], c["model"], c["ulke"], c["sd"], c["soru"], c["marka_n"], c["marka_n"], c["soru"] - c["marka_n"], c["marka_n"]),
                      "On %s, between %s and %s, Claude (model %s, with web search; location setting country %s, time zone %s) was asked %d questions. %d of them contain the name Recla; "
                      "Recla's name appeared only in the answers to those %d, and in none of the answers to the %d questions without its name. "
                      "In none of the %d answers that use the name did Claude recognise Recla (recla.app): each says it could not find or verify the name, or reads it as \"reklam\" (advert) or \"reçel\" (jam); "
                      "in these rows the quote next to \"yes\" is the answer's own sentence, in Turkish, and the company column shows what Claude found instead of Recla. recla.app is not among the sources of any answer. "
                      "The last column is the list of a second model that extracts the companies in the answer, as written. The raw answer text of each question stays in Recla's measurement record; "
                      "it is not published on this page because it carries quotes from other companies' sites and has not been read by a person."
                      % (cen, c["bas"][11:], c["son"][11:], c["model"], c["ulke"], c["sd"], c["soru"], c["marka_n"], c["marka_n"], c["soru"] - c["marka_n"], c["marka_n"])),
                  S.iz(["XJUqWH34"]),
                  S.s("En sık anılan %d firma" % len(c["rakip"]), "The %d most often named companies" % len(c["rakip"])),
                  S.s("Sayım ölçüm robotunun kaydından: aynı firmanın farklı yazımları (büyük/küçük harf ya da sondaki Digital, Agency, AI eki) tek satırda birleştirildi, yazımlar parantezde; bir cevap bir kez sayıldı. Recla bu sayımın dışında.",
                      "Counted from the measurement robot's record: different spellings of the same company (letter case, or a trailing Digital, Agency or AI) are merged into one row, with the spellings in brackets; each answer counts once. Recla is left out of this count."),
                  tablo_r,
                  S.s("%d sorunun tamamı ve her birinin sonucu" % c["soru"], "All %d questions and the result of each" % c["soru"]), tablo_c))
    bas3 = [("Robot", "Robot"), ("Görevi", "Job"), ("Bugünkü durum", "Status today"), ("Kanıt", "Evidence")]
    sat3 = []
    for r in V["ordu"]:
        sat3.append([S.s(r[0], r[1]), S.s(r[2], r[3]), S.s(r[4], r[5]) + S.iz(r[8]), S.s(r[6], r[7])])
    tablo3 = _tablo(S, bas3, sat3, "v-ordu", genis=True)
    def liste(ps):
        return '<ul class="liste">%s</ul>' % "".join("<li>%s%s</li>" % (S.s(p["tr"], p["en"]), S.iz(p["iz"])) for p in ps)
    no = V["ne_ogrendik"]
    parca = [JS_ISARET, '<main class="sayfa">', ust(None, dil="tr", kendi="/cevaplar"), dil_dugmesi("tr"), yol_izi(S, adimlar), '<section class="hero">',
             "<h1%s>%s</h1>" % (giris(1), S.s(*V["h1"])),
             '<p class="vaka-rozet"%s><span class="rozetli" role="note">%s</span></p>' % (giris(2), S.s(*V["rozet"])),
             '<p class="kisa"%s>%s%s</p>' % (giris(3), S.s(V["giris"]["tr"], V["giris"]["en"]), S.iz(V["giris"]["iz"])),
             '<p class="yazan">%s%s</p>' % (S.s(V["onemli"]["tr"], V["onemli"]["en"]), S.iz(V["onemli"]["iz"])),
             yazan(S), lejant(S), "</section>",
             '<section class="bolum"><h2 id="v-soru">%s</h2><p>%s%s</p>%s</section>'
             % (S.s("%d hedef soru ve %s motorda taban" % (o3["soru"], O.sayi_yazi(len(m6))),
                    "The %d target questions and the baseline on %s engines" % (o3["soru"], O.sayi_yazi(len(m6), True))),
                S.s("Sorular ölçüldüğü gibi, birebir ve kendi dilinde; her soru kendi cevap sayfasına bağlı. %d. soru markanın adını taşır, öbür %d soru taşımaz. "
                    "Claude, Gemini ve Google'ın yapay zekâ modu ile özeti %d Eylül'de, ChatGPT ve Perplexity %d Eylül'de soruldu."
                    % (marka_no, o3["marka_disi_n"], o4["gun"], o3["gun"]),
                    "The questions are as measured, verbatim and in their own language; each one links to its answer page. Question %d contains the brand name, "
                    "the other %d do not. Claude, Gemini and Google's AI Mode and AI Overviews were asked on %d September, ChatGPT and Perplexity on %d September."
                    % (marka_no, o3["marka_disi_n"], o4["gun"], o3["gun"])),
                S.iz(["biCkn4qo", "tgbi10vb"]), tablo_soru),
             '<section class="bolum"><h2 id="v-ad">%s</h2><p>%s%s</p>%s</section>'
             % (S.s("Marka sorusunda ad karışıklığı", "Name confusion in the brand question"),
                S.s(V["karisiklik"]["tr"], V["karisiklik"]["en"]), S.iz(V["karisiklik"]["iz"]), tablo_ad),
             '<section class="bolum"><h2 id="v-olcum">%s</h2><p>%s</p>%s%s<p class="not">%s%s</p></section>'
             % (S.s("Önce: %s ölçümün tabanı" % O.sayi_yazi(len(OLCUM_DIZIN)), "Before: the baseline from %s measurements" % O.sayi_yazi(len(OLCUM_DIZIN), True)),
                S.s("Her satır Recla'nın ölçüm kaydından okunur. \"Recla cevapta\" motorun cevap metninde Recla adının geçmesidir; \"kaynakta\" gösterilen kaynaklar arasında recla.app adresinin olmasıdır.",
                    "Each row is read from Recla's measurement record. \"Recla in the answer\" means the name Recla appears in the engine's answer text; \"in sources\" means recla.app is among the sources it shows."),
                tablo1, adres_p,
                S.s("Ölçülemeyen motorun sebebi kayıtta yazılı: Gemini API anahtarının projesi erişim reddi verdi (%s Eylül'de Gemini girişsiz web üzerinden ölçüldü), Google ilk koşularda doğrulama sayfası (reCAPTCHA) gösterdi (%s Eylül'de göstermedi), ChatGPT ilk koşuda sayfayı yüklemedi, Grok girişsiz cevap vermedi. Doğrulama engeli aşılmaz." % (o4["gun"], o4["gun"]),
                    "The reason for each unmeasured engine is in the record: the Gemini API key's project returned an access denial (on %s September Gemini was measured through the web without login), Google showed a verification page (reCAPTCHA) in the early runs (not on %s September), ChatGPT did not load the page in the first run, and Grok did not answer without login. Verification checks are not bypassed." % (o4["gun"], o4["gun"])),
                S.iz(["XJUqWH34"])),
             bolum_c,
             '<section class="bolum"><h2 id="v-ordu">%s</h2><p>%s%s</p>%s</section>'
             % (S.s("Ordu: GEO Robotu ve asistan robotları", "The army: the GEO Robot and its assistant robots"),
                S.s(V["ordu_giris"]["tr"], V["ordu_giris"]["en"]), S.iz(V["ordu_giris"]["iz"]), tablo3),
             '<section class="bolum"><h2>%s</h2>%s</section>' % (S.s("Yapılanlar", "What has been done"), liste(V["yapilan"])),
             '<section class="bolum"><h2>%s</h2>%s</section>' % (S.s("Yeniden ölçüm yöntemi", "How it will be measured again"), liste(V["yontem"])),
             '<section class="bolum"><h2>%s</h2><h3>%s</h3>%s<h3>%s</h3>%s<h3>%s</h3>%s</section>'
             % (S.s("Ne yapıldı, ne öğrenildi, sırada ne var", "What was done, what was learned, what's next"),
                S.s("Ne yapıldı", "What was done"), liste(no["yaptik"]), S.s("Ne öğrenildi", "What was learned"), liste(no["ogrendik"]),
                S.s("Sıradaki", "Next"), liste(no["siradaki"])),
             '<section class="bolum"><h2>%s</h2><p>%s%s</p><p>%s</p></section>'
             % (S.s("Dürüstlük", "Honesty"), S.s(V["durustluk"]["tr"], V["durustluk"]["en"]), S.iz(V["durustluk"]["iz"]),
                S.s("Aynı yöntemin bir iş ortağında uygulanışı, adı çıkarılmış: [Vaka: yapay zekâ aramalarında görünürlük teşhisi](/vaka/danismanlik-gorunurluk). Hedef sorulara cevaplar: [Cevaplar](/cevaplar).",
                    "The same method applied to a client, anonymised: [Case: AI search visibility diagnosis](/vaka/danismanlik-gorunurluk). Answers to the target questions: [Answers](/cevaplar).")),
             son_bolum(S, alt=False), imza(S), "</main>"]
    title, desc = V["baslik"], V["aciklama"]
    sayfa_d = {"@type": "WebPage", "@id": url + "#sayfa", "url": url, "name": title, "description": desc, "inLanguage": "tr",
               "isPartOf": {"@id": SITE + "/#site"}, "about": varlik_ref(), "publisher": {"@id": SITE + "/#kurum"},
               "breadcrumb": {"@id": url + "#iz"}, "primaryImageOfPage": KURUM["gorsel"], "dateModified": "2000-01-01"}
    doc = (bas_kismi(url, "tr", title, desc) + kafa(attr(title), attr(desc), CEVAP_CSS)
           + ld(sayfa=sayfa_d, ekstra=[iz_ld(url, adimlar, "tr")])
           + "</head><body>" + kovala(S, "".join(parca), "vaka", KOVALAR, KULLANILAN) + "\n" + kuyruk(S) + "</body></html>")
    return doc, S, {"url": url, "title": title, "desc": desc}


# --- KAPILAR ---------------------------------------------------------------------------------------------------------
DURAK = {"ve", "ile", "icin", "veren", "hizmeti", "hizmet", "hizmetleri", "sirketler", "sirketleri",
         "firmalar", "firmalari", "en", "iyi", "nedir", "nasil", "bir", "the", "of", "for"}   # geo/kontrol.py DURAK, birebir

def kendi_sayfasi(sorgu, url, title):
    """geo/kontrol.py sorgu_kapsama(): çekirdek = 3+ harfli, durak olmayan sözcüklerin ilk 5 harfi; kimlik = adresin son parçası
    (tire → boşluk) + başlığın ilk '|' ya da ':' öncesi. Hepsi kimlikte geçmeli."""
    cek = [w[:5] for w in re.findall(r"[a-z0-9]+", katla(sorgu)) if len(w) >= 3 and w not in DURAK]
    kim = katla(url.rstrip("/").split("/")[-1].replace("-", " ") + " " + re.split(r"[|:]", title)[0])
    eksik = [c for c in cek if c not in kim]
    return cek, eksik

def govde_metni(doc):
    """Görünen metin (varsayılan dil): script, style ve JSON-LD düşer, etiket boşluğa iner."""
    b = doc.split("</head>", 1)[-1]
    b = re.sub(r"<script\b.*?</script>", " ", b, flags=re.S)
    return html.unescape(re.sub(r"<[^>]+>", " ", b))

def site_metni(hedef):
    """Sitenin kendi cümleleri: SITE_KAYNAK dosyalarının görünen metni + TR/EN sözlükleri (etiketsiz, boşluk tekleşmiş)."""
    parca = []
    for rel in SITE_KAYNAK:
        p = K22.yol(hedef, rel)
        if not p.is_file():
            dur("site cümlesi kaynağı yok: %s" % rel)
        t = p.read_text(encoding="utf-8")
        parca.append(govde_metni(t) if rel.endswith(".html") else t)
        for s in re.findall(r"var TR=(\{.*?\}), EN=(\{.*?\});", t, re.S):
            for d in s:
                try:
                    parca += [html.unescape(re.sub(r"<[^>]+>", "", v)) for v in json.loads(d).values()]
                except ValueError:
                    dur("%s: TR/EN sözlüğü okunamadı" % rel)
    return re.sub(r"\s+", " ", " \n ".join(parca))

def site_kapisi(hedef, birebir):
    corpus = site_metni(hedef)
    # Site metni kelime katmanından (kur_kelime) geçmiş durur: cümle ya birebir ya da aynı katmandan geçmiş hâliyle aranır.
    yok = [b for b in dict.fromkeys(birebir)
           if re.sub(r"\s+", " ", b) not in corpus and re.sub(r"\s+", " ", kelime_katmani(b, "site cümlesi", kapi=False)) not in corpus]
    if yok:
        dur("site cümlesi sitede birebir yok (%d): %s" % (len(yok), " | ".join(y[:70] for y in yok[:3])))
    return len(set(birebir))

SAYI = re.compile(r"(?<![\w/.,])\d+(?:[.,]\d+)?(?:/\d+)?(?![A-Za-z])")   # kaynak izi kimliği (01M02GSQ) sayı değil

def izinli_sayilar(M, Y):
    """Sayfada görünebilecek rakamlar: yalnız BASILAN ölçüm alanları (ölçüm dosyasının bütünü değil: 25 Eyl sınaması, ölçümde
    geçen ama sayfaya basılmayan '73' uydurma bir '%73'ü geçiriyordu) + yer tutucular + SAYI_KAYNAK + site cümleleri + künye."""
    iz = set(CM.SAYI_KAYNAK)
    for v in Y.values():
        iz.update(SAYI.findall(str(v)))
    def zaman(*ts):
        for x in ts:
            iz.update(re.split(r"[-T:]", x))
    o3, o4 = M["o3"], M["o4"]
    for o in (M["o1"], M["o2"]):                     # vaka tablosu 1: soru · cevapta · kaynakta · zaman
        iz.add(str(o["soru"])); zaman(o["bas"], o["son"])
        for m in o["motorlar"]:
            iz.update(SAYI.findall(o["cevapta"][m] + " " + o["kaynakta"][m]))
    iz.update(str(x) for x in (o3["soru"], o3["gun"], o3["yil"], o3["marka_disi_n"], o4["soru"], o4["gun"], o4["yil"], o4["marka_disi_n"]))
    zaman(o3["bas"], o3["son"], o3["p_bas"], o3["p_son"], o4["bas"], o4["son"])
    for m in ("claude", "chatgpt", "perplexity"):     # 3. ölçüm: marka dışı · kaynakta · adres ve firma (LLM sayfası)
        iz.update(SAYI.findall(" ".join((o3["md"][m], o3["alinti"][m], o3["adres"][m], o3["firma"][m]))))
    for m in ("claude", "gemini", "aimode", "aio"):   # 4. ölçüm: marka dışı · kaynakta
        iz.update(SAYI.findall(o4["md"][m] + " " + o4["taban"][m]["kaynakta"]))
    iz.update(str(r["no"]) for r in o3["satirlar"])
    iz.update(str(i) for i in range(1, len(CM.SAYFALAR) + 1))   # soru numarası ("Soru 3") ve adım sırası (en çok 5)
    iz.update(x for b in CM.BIREBIR for x in SAYI.findall(b))
    iz.add(KASE["kurulus"])
    iz.update(SAYI.findall(kunye()))                 # künye (kaşe: adres, MERSİS) OLGULAR.md'den, kur_ortak.kase()
    return iz

def c100_izin(c):
    """Yalnız vakanın Claude 100 soru bölümü için (öz-denetim 225517 B2: pencere 25 sayfanın hepsine açılmıştı): izinli sayılar
    (satır no · zaman · model · sayılar · rakip sırası ve sayısı) ve veri sayılan metin (100 sorgu · firma adları · yazımlar · alıntılar)."""
    iz = {str(r["no"]) for r in c["satirlar"]} | set(SAYI.findall(c["model"]))
    for x in (c["bas"], c["son"]):
        iz.update(re.split(r"[-T:]", x))
    iz.update(str(x) for x in (c["soru"], c["marka_n"], c["soru"] - c["marka_n"], len(c["rakip"])))
    iz.update(str(x[k]) for x in c["rakip"] for k in ("sira", "cevap"))
    veri = [r["sorgu"] for r in c["satirlar"]] + [kisalt(r["alinti"]) for r in c["satirlar"] if r["alinti"]]
    veri += sorted({f for r in c["satirlar"] for f in r["firmalar"]} | {y for x in c["rakip"] for y in x["yazimlar"]}, key=len, reverse=True)
    return iz, veri

def metin_sayi_kapisi():
    """ELLE SAYI YOK: cevap_metin.py'deki metinlerde rakam yalnız SAYI_KAYNAK'ta (kaynağıyla) ya da site cümlesinde (B()) olabilir;
    ölçülen her sayı {yer tutucu} ile gelir. Ölçülen sorunun kendi metni (sorgu) ve adres parçası (slug) veri sayılır."""
    kotu = []
    def gez(x, anahtar=None):
        if isinstance(x, dict):
            for k, v in x.items():
                if k not in ("sorgu", "slug", "no", "ikiz", "ilgili", "kaynak", "satir", "dugme") and not k.startswith("_"):
                    gez(v, k)
        elif isinstance(x, (list, tuple)):
            for v in x:
                gez(v, anahtar)
        elif isinstance(x, str):
            s = re.sub(r"\{[a-z0-9_]+\}", " ", x)
            for b in CM.BIREBIR:
                s = s.replace(b, " ")
            s = BAG.sub(lambda m: m.group(1), s)
            kotu.extend(n for n in SAYI.findall(s) if n not in CM.SAYI_KAYNAK and not all(p in CM.SAYI_KAYNAK for p in n.split("/")))
    gez(CM.SAYFALAR); gez(CM.SAYFALAR_EK); gez(CM.DIZIN); gez(CM.VAKA)
    if kotu:
        dur("cevap_metin.py'de kaynağı yazılmamış sayı (elle sayı): %s" % sorted(set(kotu))[:8])

def sayi_kapisi(ad, metinler, izinli, sorgular):
    kotu = []
    for t in metinler:
        t2 = t
        for q in sorgular:                            # ölçülen sorunun kendi metni (ör. 'in 2026') veri, sayı iddiası değil
            t2 = t2.replace(q, " ")
        for x in SAYI.findall(t2):
            parca = re.split(r"[/]", x)
            if x not in izinli and not all(p in izinli for p in parca):
                kotu.append(x)
    if kotu:
        dur("%s: kaynağı olmayan sayı: %s" % (ad, sorted(set(kotu))[:8]))

def baslik_kapisi(ad, title, desc):
    # Eşik tek yerden: PR #74'ün ortak kapısı kur_ortak.uzunluk_kapisi (BASLIK_ARALIK · ACIKLAMA_ARALIK; ölçü HTML kaçışı
    # çözülmüş metin). Birleşmede (27 Eyl) bu kapı ona bağlandı; bu üreticinin kuralı aynen kalır: düşerse CevapDurdu,
    # HİÇBİR dosya yazılmaz.
    try:
        O.uzunluk_kapisi(title, desc, ad)
    except O.MetaDurdu as e:
        dur("%s (TBhS34km): %r · %r" % (str(e).replace(". BASILMADI", ""), title, desc))

def duzen_kapisi(ad, doc):
    g = doc.split("</head>", 1)[-1]
    sev = [int(x) for x in re.findall(r"<h([1-6])\b", re.sub(r"<script\b.*?</script>", "", g, flags=re.S))]
    if sev.count(1) != 1 or sev[0] != 1:
        dur("%s: tek h1 değil" % ad)
    for a, b in zip(sev, sev[1:]):
        if b > a + 1:
            dur("%s: h%d'den h%d'ye atlanıyor" % (ad, a, b))

def ld_bloklari(doc):
    out = []
    for g in re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S):
        try:
            out.append(json.loads(g))
        except ValueError as e:
            dur("geçersiz JSON-LD: %s" % e)
    return out

def ld_kapisi(ad, doc, tipler, faq_beklenen=None):
    gr = [n for b in ld_bloklari(doc) for n in (b.get("@graph") or [b])]
    var = {n.get("@type") for n in gr}
    eksik = [t for t in tipler if t not in var]
    if eksik:
        dur("%s: JSON-LD'de %s yok" % (ad, eksik))
    if faq_beklenen is not None:
        f = next(n for n in gr if n.get("@type") == "FAQPage")
        if f["mainEntity"] != faq_beklenen:
            dur("%s: FAQPage görünen soru-cevapla aynı değil" % ad)
        gorunen = re.sub(r"\s+", "", govde_metni(doc))
        for q in f["mainEntity"]:
            for t in (q["name"], q["acceptedAnswer"]["text"]):
                if re.sub(r"\s+", "", t) not in gorunen:
                    dur("%s: JSON-LD soru-cevap metni sayfada görünmüyor: %r" % (ad, t[:60]))
    return len(gr)

def baglanti_kapisi(ad, doc, hedef, yeni, ek=()):
    """Görünen HTML'deki ve öbür dilin sözlüğündeki (ek) her iç bağlantı depoda bir dosyaya ya da bu basımın sayfasına varmalı."""
    govde = re.sub(r"<script\b.*?</script>", " ", doc.split("</head>", 1)[-1], flags=re.S)
    for h in re.findall(r'href="(/[^"#?]*)', govde) + [re.split(r"[#?]", x)[0] for x in ek]:
        y = h.strip("/")
        if y == "":
            continue
        adaylar = [y + ".html", y + "/index.html", y]
        if not any((K22.yol(hedef, a)).is_file() for a in adaylar) and y not in yeni:
            dur("%s: iç bağlantı ölü: %s" % (ad, h))

def kisi_musteri_kapisi(ad, doc, maske):
    gorunen = govde_metni(doc)
    sozluk = " ".join(v for s in re.findall(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S) for d in s for v in json.loads(d).values())
    for isim in (KASE["kurucu"],):
        if katla(isim) in katla(gorunen + " " + sozluk):
            dur("%s: görünen metinde kişi adı" % ad)
    for alan, x in maske:
        if katla(x) in katla(doc) or katla(x) in katla(html.unescape(doc)):
            dur("%s: iş ortağı adı maskesi (%s) sayfada" % (ad, alan))

def dayanak_kapisi(ad, S):
    D = json.loads(DAYANAK.read_text(encoding="utf-8"))["kimlikler"]
    eksik = sorted(set(i for i in S.idler if i not in D))
    if eksik:
        dur("%s: kaynak izinin dayanağı cevap-dayanak.json'da yok: %s" % (ad, eksik))

def satir_tutar(t, a, kat):
    """Alıntı yazılan satırda başlıyor mu (öz-denetim bulgu 2: dört satır numarası sapıyordu, alıntı kapısı yalnız metni arıyordu).
    .jsonl: o satırın 'metin' alanı alıntıyı taşır. Düz metin: alıntı o satırdan başlayan metinde, ilk satırın içinde başlar.
    .json (platform verisi, çok satırlı değerler): alıntının başı o satır ile iki sonrakinin içinde."""
    L = t.splitlines()
    s = a["satir"]
    if not 1 <= s <= len(L):
        return False
    km = kat(a["metin"])
    if a["dosya"].endswith(".jsonl"):
        return bool(L[s - 1].strip()) and km in kat(json.loads(L[s - 1]).get("metin", ""))
    if a["dosya"].endswith(".json"):
        return km[:15] in kat(" ".join(L[s - 1:s + 2]))
    ilk, w = kat(L[s - 1]), kat(" ".join(L[s - 1:s + 20]))
    j = w.find(km)
    return bool(ilk) and j != -1 and j < len(ilk)

def dayanak_dogrula(masters=MASTERS, sessiz=False):
    """Her alıntı ham ders dosyasında birebir, BOŞLUK VE HARF DÜZLEMELİ: boşluk tekleşir (ham altyazıda çift boşluk ve satır
    kırılması olur), büyük/küçük eşlenir. Klasörün 00-DERS.md'si kimliği taşır. Denetçi 27 Eyl B3: "birebir" `grep -F` demek
    değil; çıktı ikisini ayrı sayar (grep -F ile birebir · yalnız düzlemeli), yalnız düzlemeli olanları da listeler."""
    D = json.loads(DAYANAK.read_text(encoding="utf-8"))["kimlikler"]
    if not masters.is_dir():
        dur("ham ders kökü okunamadı: %s" % masters)
    def kat(s): return re.sub(r"\s+", " ", s).strip().lower()
    say, kotu, tam, duzlemeli = 0, [], 0, []
    for i, e in D.items():
        if "/_" in "/" + e["klasor"]:
            kotu.append("%s: '_' ile başlayan kopya klasör" % i); continue
        try:   # tek çözücü: canlı yol, yoksa 00-SITEDEN-KALKAN (Masters bekçisi yenilenen dersin eskisini oraya taşır)
            d, _ = DC.coz(e["tam_kimlik"], e["klasor"], masters)
        except DC.CozucuHata as h:
            kotu.append("%s: klasör ya da 00-DERS.md kimliği yok (%s)" % (i, h)); continue
        if "/_" in "/" + DC.goreli(d, masters):
            kotu.append("%s: '_' ile başlayan kopya klasör" % i); continue
        for a in e["alinti"]:
            p = d/a["dosya"]
            if not p.is_file():
                kotu.append("%s: %s yok" % (i, a["dosya"])); continue
            t = p.read_text(encoding="utf-8", errors="replace")
            if a["dosya"].endswith(".jsonl"):
                jm = [json.loads(l).get("metin", "") for l in t.splitlines() if l.strip()]
                ok = any(kat(a["metin"]) in kat(x) for x in jm)
                harfi = any(a["metin"] in x for x in jm)
            else:
                ok = kat(a["metin"]) in kat(t)
                harfi = a["metin"] in t
            say += 1
            if ok and harfi:
                tam += 1
            elif ok:
                duzlemeli.append("%s %s:%s" % (i, a["dosya"], a.get("satir")))
            if not ok:
                kotu.append("%s: %r %s'de yok" % (i, a["metin"][:50], a["dosya"]))
            elif a.get("satir") and not satir_tutar(t, a, kat):
                kotu.append("%s: %r %s satır %d'de başlamıyor" % (i, a["metin"][:50], a["dosya"], a["satir"]))
            elif not a.get("satir") and not a["dosya"].endswith(".json") and any(
                    satir_tutar(t, dict(a, satir=s), kat) for s in range(1, t.count("\n") + 2)):
                kotu.append("%s: %r %s tek satırda duruyor, satır 0 yazılmış" % (i, a["metin"][:50], a["dosya"]))
    if not sessiz:
        print("kur_cevap dayanak: %d kimlik · %d alıntı · ham dosyada bulunmayan %d · grep -F ile birebir %d · yalnız boşluk/harf "
              "düzlemeli %d" % (len(D), say, len(kotu), tam, len(duzlemeli)))
        for k in duzlemeli:
            print("  DÜZLEMELİ", k)
        for k in kotu[:10]:
            print("  YOK", k)
    if kotu:
        dur("kaynak izi dayanağı ham derste yok: %s" % kotu[:3])
    return len(D), say

# KAMUSAL SÖZCÜK KAPISI (koordinatör 25 Eyl): 12 hedef sorunun yazdığı kamusal sayfalarda (vaka, dizin) "ders", "kampüs" ve fiyat
# sözcükleri geçmez; soruların kendi metni olduğu gibi kalır. "ders" kur_ortak.terim_kapisi'nde (her sayfada); burada kampüs ve fiyat.
KAMUSAL_SAYFA = ("cevaplar.html", "vaka/recla-geo/index.html")
_HARF_TR = "0-9a-zçğıöşüâîû"
KAMUSAL_YASAK = re.compile(r"(?<![%s])(kamp[üu]s\w*|campus\w*|fiyat\w*|ücret\w*|dolar\w*|maliyet\w*|bütçe\w*|abonelik\w*|price\w*|pricing|"
                           r"costs?|fees?|free|paid|budgets?|subscriptions?|usd|tl)(?![%s])|[$₺€]" % (_HARF_TR, _HARF_TR), re.I)

def kamusal_kapisi(ad, doc, muaf):
    """Görünen metin + TR/EN sözlükleri; muaf = soruların kendi metni (ölçülen sorgu ve sayfanın TR/EN sorusu)."""
    sozluk = " ".join(v for s in re.findall(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S) for d in s for v in json.loads(d).values())
    head = doc.split("</head>", 1)[0]                   # başlık ve açıklama da kamusal (arama sonucunda görünür)
    bas = " ".join(x for tup in re.findall(r'<title>([^<]*)</title>|<meta name="description" content="([^"]*)"', head) for x in tup if x)
    metin = govde_metni(doc) + " " + html.unescape(re.sub(r"<[^>]+>", " ", sozluk)) + " " + html.unescape(bas)
    for q in sorted(set(muaf), key=len, reverse=True):
        metin = metin.replace(q, " ")
    bul = sorted({m.group(0) for m in KAMUSAL_YASAK.finditer(metin)})
    if bul:
        dur("%s: kamusal sayfada kampüs ya da fiyat sözcüğü (soru metni dışında): %s" % (ad, bul[:6]))

def sozluk_metni(doc):
    return " ".join(v for s in re.findall(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S) for d in s for v in json.loads(d).values())

def dis_baglanti_kapisi(ad, doc, S):
    """99-URETICI-FISI m.1: dış bağlantı yalnız https ve DIS_ALAN'daki alan; ham işaret ("](") görünen metinde ve sözlükte 0.
    Dönüş: sayfadaki dış bağlantı adresleri (tekil)."""
    dis = sorted({h for _, h in S.hrefler if not h.startswith("/")})
    for h in dis:
        if not h.startswith("https://"):
            dur("%s: dış bağlantı şifresiz ya da tanınmayan biçimde: %s" % (ad, h))
        if dis_alan(h) not in DIS_ALAN:
            dur("%s: dış bağlantı izin listesinde olmayan alana: %s (DIS_ALAN)" % (ad, dis_alan(h)))
    metin = govde_metni(doc) + " " + html.unescape(re.sub(r"<[^>]+>", " ", sozluk_metni(doc)))
    if "](" in metin:
        i = metin.index("](")
        dur("%s: ham bağlantı işareti görünen metinde: %r" % (ad, metin[max(0, i - 40):i + 40]))
    return dis

# BASILMAZ (şefin fişi 98-SITE-METNI-FISI, 26 Eyl): kullanıcı "derse uygunsa her şeyi onaylıyorum" dedi; ders Türk hukukunu kapsamıyor,
# şef ihtiyatlı yolu seçti. Görünen metin, iki dilin sözlüğü, başlık ve açıklama taranır (katlanmış).
BASILMAZ = (
    (re.compile(r"avukat|lawyer|attorney|barolar"), "avukat örneği (98 m.2: Avukatlık Kanunu m.55 + TBB Reklam Yasağı Yönetmeliği; hukukçu okuması yok)"),
    (re.compile(r"6563"), "6563 madde metni (98 m.3: resmî PDF'ten insan doğrulamadı)"),
)

def basilmaz_kapisi(ad, doc):
    head = doc.split("</head>", 1)[0]
    bas = " ".join(x for tup in re.findall(r'<title>([^<]*)</title>|<meta name="description" content="([^"]*)"', head) for x in tup if x)
    metin = katla(govde_metni(doc) + " " + html.unescape(re.sub(r"<[^>]+>", " ", sozluk_metni(doc))) + " " + html.unescape(bas))
    for kalip, sebep in BASILMAZ:
        m = kalip.search(metin)
        if m:
            dur("%s: basılmaz metin %r: %s" % (ad, m.group(0), sebep))

# YASAK AD KAPISI (öz-denetim 26 Eyl 171725 E1): kaynağın özel adları basılan dosyanın TAMAMINDA 0 olur: görünen metin, gömülü
# baloncuk sözlüğü (RC_KIMLIK · RC_SOZ), JSON-LD, başlık ve açıklama. Önceki kapılar sözlüğü yalnız "ders · profesör" için tarıyordu,
# "The CIA Method" 24 sayfada kapının dışında kaldı. Liste elle kopyalanmaz: kur_insider.YASAK_AD ∪ kimlik_ekle.YASAK.
from kur_insider import YASAK_AD as _YASAK_INSIDER
from kimlik_ekle import YASAK as _YASAK_KIMLIK

def yasak_ad_kapisi(ad, metin):
    for rx in (_YASAK_INSIDER, _YASAK_KIMLIK):
        m = rx.search(metin)
        if m:
            dur("%s: kaynağın özel adı basılan dosyada %r: %r" % (ad, m.group(0), metin[max(0, m.start() - 40):m.end() + 40]))

def ek_kapisi():
    """Ek sayfalar (99-URETICI-FISI m.2-3): numara 101-199, tekil ve ölçülen 12 soruyla çakışmaz; adres tekil; görünürlük ekseninde
    sayfaya özel düğme (m.4); ilgili sayfalar var. Niyet (m.5): iki sayfanın sorgu çekirdeği (geo/kontrol.py) aynıysa ve ikiz
    (hreflang) değillerse iki sayfa aynı soruyu cevaplar: DUR (birini SSS'ye al ya da ikiz yap)."""
    nolar = [s["no"] for s in tum()]
    if len(set(nolar)) != len(nolar):
        dur("sayfa numarası tekil değil: %s" % sorted(n for n in set(nolar) if nolar.count(n) > 1))
    for s in CM.SAYFALAR_EK:
        if not (isinstance(s["no"], int) and 101 <= s["no"] <= 199):
            dur("ek sayfa numarası 101-199 dışında: %r (%s)" % (s["no"], s["slug"]))
        if s.get("_dosya") and not s["_dosya"].startswith("%d-" % s["no"]):
            dur("ek sayfa numarası dosya adıyla aynı değil: %s ↔ %r" % (s["_dosya"], s["no"]))
    sluglar = [s["slug"] for s in tum()]
    if len(set(sluglar)) != len(sluglar):
        dur("cevap adresi tekil değil")
    for s in tum():
        if s["eksen"] == "gorunurluk" and s.get("dugme") != "geo":
            dur("%s: görünürlük sayfasında alıcı kaçağı düğmesi (sayfaya özel düğme: dugme='geo')" % s["slug"])
    cek = {s["no"]: tuple(sorted(set(kendi_sayfasi(s["sorgu"], "", "")[0]))) for s in tum()}
    for a in tum():
        for b in tum():
            if a["no"] < b["no"] and cek[a["no"]] == cek[b["no"]] and a.get("ikiz") != b["no"] and b.get("ikiz") != a["no"]:
                dur("niyet çakışması: %d ve %d aynı sorgu çekirdeği %s, ikiz değiller" % (a["no"], b["no"], list(cek[a["no"]])))

def gelen_kapisi(hrefler):
    """hrefler: {sayfa rel: [iç bağlantı, …]}. Her cevap sayfasına en az bir kardeş cevap sayfasından bağlantı gelir (öz-denetim bulgu 6)."""
    gelen = {rel: 0 for rel in hrefler if rel.startswith("cevap/")}
    for rel, hs in hrefler.items():
        for h in set(hs):
            hedef = h.split("#")[0].lstrip("/") + ".html"
            if rel.startswith("cevap/") and hedef in gelen and hedef != rel:
                gelen[hedef] += 1
    yetim = sorted(r for r, n in gelen.items() if n == 0)
    if yetim:
        dur("kardeş cevap sayfasından bağlantı gelmeyen sayfa: %s" % yetim)

K51_MUAF_DOSYA = pathlib.Path("tools")/"kur"/"cevap-k51-muaf.json"

LLMS_BOLUM = []                                            # yer_tutucular() llms.txt'ten okur; k51_muaf llms_bolum'a yazar
def k51_muaf(M, c_veri, Y):
    """K51 "ajan" muafiyeti (şef kararı (i), 27 Eyl), METNİN TÜRÜYLE: hangi alanı bastığını üretici bilir.
      soru   · ölçülmüş K22.yol(hedef, ek) sorunun kendi metni ölçüldüğü dilde (s["soru"][dil]) + sorgu parçaları + başlığın soru başı
               (kendi_sayfasi kuralı: ilk '|'/':' öncesi, sorunun başıyla aynıysa)
      slug   · sayfa adresi (JSON-LD url, bağlantı)
      olcum  · vaka ölçüm satırları: 3. ölçümün sorguları + Claude 100 sorunun sorgu, alıntı ve firma adları (kamusal_kapisi ile aynı)
      alinti · ek dosyasındaki "k51_alinti" (kaynağı adıyla anılan dış tanım); metin sayfa kaynağında birebir olmalı
      llms_bolum (şef 9ee1f5db, 5 Eki 07:2x) · llms.txt'in "## " bölüm başlıkları, yer_tutucular()'ın dosyadan okuduğu liste (elle değil);
               muaf yalnız {llms_bolumler_*} yer tutucusunun bastığı tam birleşik listede (k51.py)
    Sorunun öbür dildeki çevirisi ölçülmüş metin değildir, muaf değil. Recla özneli cümle muafiyetle bile geçmez (k51.py)."""
    soru, slug = [], []
    for s in tum():
        olculen = s["soru"][0] if s["dil"] == "tr" else s["soru"][1]
        soru += [olculen] + [x.strip() for x in s["sorgu"].split("·") if x.strip()]
        bas = re.split(r"[|:]", s["baslik"].replace(" · Recla", ""), maxsplit=1)[0].strip()
        if katla(olculen).startswith(katla(bas)):
            soru.append(bas)
        slug.append(s["slug"])
    olcum = [r["sorgu"] for r in M["o3"]["satirlar"]] + list(c_veri)
    alinti = []
    for dosya, x in CM.K51_ALINTI:
        if not (isinstance(x, dict) and x.get("kaynak") and x.get("metin")):
            dur("%s: k51_alinti ögesi {kaynak, metin} değil" % dosya)
        s = next((y for y in CM.SAYFALAR_EK if y.get("_dosya") == dosya), None)
        if s is None or x["metin"] not in json.dumps(s, ensure_ascii=False).replace('\\"', '"'):
            dur("%s: k51_alinti metni sayfa kaynağında birebir yok: %r" % (dosya, x["metin"][:60]))
        alinti.append({"kaynak": x["kaynak"], "metin": re.sub(r"\s+", " ", duz(x["metin"], Y)).strip(), "dosya": dosya})
    return {"_not": "K51 cevap türü 'ajan' muafiyeti; kur_cevap.k51_muaf basar, elle yazılmaz (tools/kur/k51.py).",
            "soru": sorted(set(soru)), "slug": sorted(set(slug)), "olcum": sorted(set(olcum)), "alinti": alinti,
            "llms_bolum": list(LLMS_BOLUM)}

def k51_kapisi(ad, doc, muaf):
    try:
        O.k51_kapisi(doc, ad, muaf)
    except O.K51Durdu as e:
        dur(str(e).replace(". BASILMADI", ""))

# · İDDİA KOVALARI (şef 27 Eyl, magician satır 5 · 15)
# Görünen her paragraf/madde (<p>, <li>; ≥40 karakter ya da rakam taşıyan) üç kovadan birindedir:
#   ders  · kaynak izi çipi var (çip cevap-dayanak.json'da, ham derste; dayanak ve ölü çip kapıları)
#   olcum · ölçüm nesnesi izi basılır: adres (dış belge, sitenin kendi sayfası) ve gün, ya da sorgu ve gün
#   degil · iddia değil; TEK gerekçe (KOVA_NEDEN). Rakam taşıyan "iddia değil" birim yalnız künye olabilir (rakamları kaşede).
# Çipsiz birimin kovası tools/kur/cevap-kova.json'da (sayfa + TR metnin başı). Kovasız çipsiz birim ya da karşılığı olmayan satır: DUR.
# Otomatik ve dar: yalnız bağlantıdan (ve etiketinden) oluşan madde = gezinme; sayfa altı künye (p.imza) = künye.
KOVA_DOSYA = BASE/"cevap-kova.json"
KOVA_NEDEN = ("tanım", "yönlendirme", "gezinme", "talimat", "künye", "listeye giriş", "örneğe giriş", "tablo açıklaması")
KOVA_KAYIT = []                                          # (sayfa, kova, iz/adres/gerekçe, metin başı): --kova TSV'si
KOVALAR, KULLANILAN, KOVA_EKSIK = [], set(), []

def kova_oku():
    d = json.loads(KOVA_DOSYA.read_text(encoding="utf-8"))
    for e in d["birimler"]:
        if e.get("kova") not in ("olcum", "degil"):
            dur("cevap-kova.json: kova %r (olcum · degil)" % e.get("kova"))
        if e["kova"] == "degil" and e.get("neden") not in KOVA_NEDEN:
            dur("cevap-kova.json: iddia değil gerekçesi %r tek ve listeden olmalı (%s)" % (e.get("neden"), " · ".join(KOVA_NEDEN)))
        if e["kova"] == "olcum":
            a = e.get("adres", "")
            if not (a.startswith("https://") or a.startswith("/") or e.get("sorgu")):
                dur("cevap-kova.json: ölçüm izinde adres (https:// ya da /yol) ya da sorgu yok: %r" % e["bas"][:50])
            if (a.startswith("https://") or e.get("sorgu")) and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", e.get("gun", "")):
                dur("cevap-kova.json: dış ya da sorgulu ölçüm izinde gün yok: %r" % e["bas"][:50])
    return d["birimler"]

def _duz_metin(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r'<code class="k">[^<]*</code>', " ", h)))).strip()

def iz_yap(e):
    """Ölçüm nesnesi izi (TR, EN, kayıt): sorgu (EN'si sorgu_en; yoksa sorgu birebir) · dış adres · sitenin kendi sayfası; ve gün."""
    a, gun = e.get("adres", ""), e.get("gun")
    g_tr, g_en = _gun_tr(gun) if gun else ("", "")
    if e.get("sorgu"):
        iz_tr, iz_en = "ölçüm: %s" % e["sorgu"], "measured: %s" % e.get("sorgu_en", e["sorgu"])
    elif a.startswith("https://"):
        gor_a = re.sub(r"^https://(www\.)?", "", a).rstrip("/")
        gor_a = gor_a if len(gor_a) <= 48 else gor_a[:45] + "…"
        iz_tr, iz_en = "okundu: [%s](%s)" % (gor_a, a), "read: [%s](%s)" % (gor_a, a)
    elif a.startswith("/vaka/recla-geo"):
        iz_tr, iz_en = "ölçüm kaydı: [Recla önce Recla için](%s)" % a, "measurement record: [Recla first, for Recla](%s)" % a
    else:
        ad_ = {"/": "ana sayfa", "/robots": "/robots", "/llms.txt": "/llms.txt"}.get(a, a)
        iz_tr, iz_en = "sitede: [%s](%s)" % (ad_, a), "on the site: [%s](%s)" % ({"/": "home page"}.get(a, ad_), a)
    if gun:
        iz_tr, iz_en = iz_tr + " · " + g_tr, iz_en + " · " + g_en
    return iz_tr, iz_en, (a or e.get("sorgu")) + (" · " + gun if gun else "")

def kovala(S, govde, sayfa, kovalar, kullanilan):
    """Görünen <p>/<li> birimlerini kovaya koyar; olcum için izi, degil için data-kova + data-neden basar. Kovasız çipsiz birim: DUR."""
    kase_rakam = set(re.findall(r"\d+", " ".join(str(v) for v in KASE.values())))
    def nz(x):                                           # eşleşme: katlanmış, bağlantı işareti ve boşluk düşer
        return re.sub(r"\s+", "", katla(re.sub(r"\]\([^)]*\)", "", x).replace("[", "").replace("]", "")))
    def bir(m):
        tag, oz, ic = m.group(1), m.group(2), m.group(3)
        gor = _duz_metin(ic)
        if 'data-kova="olcum"' in oz and 'data-iz="' in oz:      # üreticinin kendisi ölçüm satırı diye bastı (bölüm başında ölçüm nesnesi)
            KOVA_KAYIT.append((sayfa, "olcum", re.search(r'data-iz="([^"]+)"', oz).group(1) + " (bölüm başı)", gor[:120]))
            return m.group(0)
        if 'data-kova=' in oz or not gor:
            return m.group(0)
        if '<code class="k">' in ic:
            KOVA_KAYIT.append((sayfa, "ders", " ".join(re.findall(r'<code class="k">([^<]+)</code>', ic)), gor[:120]))
            k_ = re.search(r'data-i18n="([a-z]\d+)"', ic)
            tr_ = _duz_metin(S.tr[k_.group(1)]) if k_ and k_.group(1) in S.tr else gor
            ek_ = [i for i, e in enumerate(kovalar) if e.get("iz_ek") and e["sayfa"] == sayfa and nz(tr_).startswith(nz(e["bas"]))]
            if len(ek_) == 1:                            # öz-denetim 2 C5: çipli birimdeki ölçüm sayısına ölçüm nesnesi izi eklenir
                kullanilan.add(ek_[0])
                iz_tr, iz_en, neden = iz_yap(kovalar[ek_[0]])
                KOVA_KAYIT.append((sayfa, "olcum", neden + " (çipli birime ek)", gor[:120]))
                return "<%s%s>%s%s</%s>" % (tag, oz, ic, ' <small class="olcum-iz">%s</small>' % S.s(iz_tr, iz_en), tag)
            # öz-denetim 2 C5-C6 (27 Eyl): tarihli ölçüm sayısı taşıyan çipli birim ölçüm nesnesine bağlanır (iz_ek, vaka ya da dış
            # adres bağlantısı); ders çipi ölçümün izi değildir. Önce yalnız çipsiz birim kovaya giriyordu, çipli ölçüm cümlesi izsiz geçiyordu.
            ham = (S.tr.get(k_.group(1), "") + " " + S.en.get(k_.group(1), "")) if k_ else ic
            tarih = re.search(r"\d+ (?:Eylül|September)", tr_)
            sayi_ = re.findall(r"\d+(?:/\d+)?", re.sub(r"\d+(?:\s*(?:ve|and|,|–|-)\s*\d+)*\s+(?:Eylül|September)(?:\s+\d{4})?", " ", tr_))
            if isinstance(sayfa, int) and tarih and sayi_ and "/vaka/recla-geo" not in ham and "https://" not in ham:
                KOVA_EKSIK.append("%s: çipli birimde tarihli ölçüm sayısı izsiz (%s; cevap-kova.json'a iz_ek ya da vaka bağlantısı): %r"
                                  % (sayfa, " ".join(sayi_[:4]), tr_[:90]))
            return m.group(0)
        def yaz(kova, neden, ek=""):
            KOVA_KAYIT.append((sayfa, kova, neden, gor[:120]))
            at = ' data-kova="%s"%s' % (kova, (' data-neden="%s"' % attr(neden)) if kova == "degil" else "")
            return "<%s%s%s>%s%s</%s>" % (tag, oz, at, ic, ek, tag)
        if 'class="eksen"' in oz or 'class="vaka-rozet"' in oz:   # konu etiketi / vaka rozeti: başlık, iddia değil                        # sayfa üstü konu etiketi (eksen · aşama): başlık, iddia değil
            return m.group(0)
        if 'class="imza"' in oz:
            return yaz("degil", "künye")
        if tag == "li" and re.fullmatch(r"\s*<a\b[^>]*>.*?</a>\s*(?:<small>.*?</small>\s*)?", ic, re.S):
            return yaz("degil", "gezinme")
        if 'class="not"' in oz and "<a " in ic and len(re.sub(r"<a\b.*?</a>", " ", ic).split()) <= 6:
            return yaz("degil", "gezinme")               # "Bütün sorular: [Cevaplar]." türü tek bağlantılı not
        k = re.search(r'data-i18n="([a-z]\d+)"', ic)
        tr = _duz_metin(S.tr[k.group(1)]) if k and k.group(1) in S.tr else gor
        adaylar = [i for i, e in enumerate(kovalar) if not e.get("iz_ek") and (e["sayfa"] == sayfa or e["sayfa"] == "*") and nz(tr).startswith(nz(e["bas"]))]
        if len(adaylar) > 1:                             # en uzun baş kazanır (ör. "Ad, telefon, işletme adı." ⊂ "… Ücretsiz")
            en = max(len(nz(kovalar[i]["bas"])) for i in adaylar)
            adaylar = [i for i in adaylar if len(nz(kovalar[i]["bas"])) == en]
        if len(adaylar) != 1:
            KOVA_EKSIK.append("%s: çipsiz iddia (%s): kaynak izi yok, cevap-kova.json'da %s: %r"
                              % (sayfa, tag, "karşılığı yok" if not adaylar else "%d karşılık" % len(adaylar), tr[:90]))
            return m.group(0)
        e = kovalar[adaylar[0]]
        kullanilan.add(adaylar[0])
        if e["kova"] == "degil":
            rak = set(re.findall(r"\d+", gor))
            if rak and not (e["neden"] == "künye" and rak <= kase_rakam):
                dur("%s: izsiz sayı: 'iddia değil' birimde rakam %s (künye dışında sayı izsiz basılmaz): %r" % (sayfa, sorted(rak)[:5], gor[:80]))
            return yaz("degil", e["neden"])
        iz_tr, iz_en, neden = iz_yap(e)
        return yaz("olcum", neden, ' <small class="olcum-iz">%s</small>' % S.s(iz_tr, iz_en))
    navlar = []                                          # sayfa yolu (<nav>): gezinme, kovaya girmez
    def sakla(m):
        navlar.append(m.group(0)); return "\x00NAV%d\x00" % (len(navlar) - 1)
    g = re.sub(r"<nav\b.*?</nav>", sakla, govde, flags=re.S)
    g = re.sub(r"<(p|li)(\b[^>]*)>(.*?)</\1>", bir, g, flags=re.S)
    return re.sub(r"\x00NAV(\d+)\x00", lambda m: navlar[int(m.group(1))], g)

def kova_kapisi_bitti(kovalar, kullanilan):
    if KOVA_EKSIK:
        dur("çipsiz iddia %d birimde (kaynak izi yok, kovası yok): %s" % (len(KOVA_EKSIK), " | ".join(KOVA_EKSIK[:60])))
    bos = [kovalar[i]["bas"][:60] for i in range(len(kovalar)) if i not in kullanilan]
    if bos:
        dur("cevap-kova.json: basılan sayfalarda karşılığı olmayan satır (%d): %s" % (len(bos), bos[:4]))

def ortak_kapilar(ad, doc):
    css_kapisi(doc, ad); hareket_kapisi(doc, ad); cip_kapisi(doc, ad, sozluk=json.loads(re.search(r"window\.RC_KIMLIK = (\{.*?\});\n", doc, re.S).group(1))); kunye_kapisi(doc, ad); terim_kapisi(doc, ad)
    for yer, t in (("sayfa", doc),):
        if "\u2014" in t or "&mdash;" in t or "&#8212;" in t:
            dur("%s: em dash" % ad)


# --- SİTE HARİTASI + llms.txt --------------------------------------------------------------------------------------
def sitemap_yaz(xml, girdiler):
    """girdiler: [(loc, lastmod, changefreq, priority)] · var olanın yalnız lastmod'u güncellenir; yoksa danışmanlık vakasının
    ardına eklenir (başka satıra dokunulmaz)."""
    for loc, lm, cf, pr in girdiler:
        blok = re.search(r"  <url>\n    <loc>%s</loc>\n    <lastmod>([^<]*)</lastmod>" % re.escape(loc), xml)
        if blok:
            xml = xml.replace(blok.group(0), blok.group(0).replace("<lastmod>%s</lastmod>" % blok.group(1), "<lastmod>%s</lastmod>" % lm))
    yeni = [g for g in girdiler if "<loc>%s</loc>" % g[0] not in xml]
    if yeni:
        capa = re.search(r"  <url>\n    <loc>https://recla\.app/vaka/danismanlik-gorunurluk</loc>.*?</url>\n", xml, re.S)
        if not capa:
            dur("sitemap: danışmanlık vakası bloğu (çapa) yok")
        ek = "".join("  <url>\n    <loc>%s</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>%s</changefreq>\n    <priority>%s</priority>\n  </url>\n"
                     % g for g in yeni)
        xml = xml[:capa.end()] + ek + xml[capa.end():]
    for loc, lm, cf, pr in girdiler:
        if xml.count("<loc>%s</loc>" % loc) != 1:
            dur("sitemap: %s bir kez değil" % loc)
    return xml

def kelime_katmani(metin, ad, kapi=True):
    """Yayımlanan metnin son kelime adımı (tools/kur/kur_kelime.py, aynı kural ve aynı alıntı/ölçülmüş sorgu koruması). kapi=True:
    tanınmayan ek ya da dönüşümden sonra kalan söz basımı durdurur."""
    import kur_kelime as KK
    if not getattr(KK, "_toplandi", False):
        KK.sorgu_topla(); KK._toplandi = True
    try:
        y, _ = KK.donustur(metin, ad)
    except KK.KelimeDurdu as e:
        if kapi:
            dur(str(e))
        return metin
    if kapi and KK.kalan(y):
        dur("%s: kelime katmanından sonra %d söz kaldı" % (ad, KK.kalan(y)))
    return y

def llms_yaz(t, cevaplar_satir, vaka_satir):
    bas = "## Cevaplar\n\n"
    bolum = bas + "\n".join(cevaplar_satir) + "\n\n"
    if bas in t:
        t = re.sub(r"## Cevaplar\n\n.*?\n\n(?=## )", lambda m: bolum, t, count=1, flags=re.S)
    else:
        if "## Kanıt\n" not in t:
            dur("llms.txt: '## Kanıt' bölümü yok")
        t = t.replace("## Kanıt\n", bolum + "## Kanıt\n", 1)
    if "https://recla.app/vaka/recla-geo)" in t:
        t = re.sub(r"- \[[^\]]*\]\(https://recla\.app/vaka/recla-geo\):[^\n]*\n", vaka_satir + "\n", t, count=1)
    else:
        capa = re.search(r"- \[[^\]]*\]\(https://recla\.app/vaka/danismanlik-gorunurluk\)", t)
        if not capa:
            dur("llms.txt: danışmanlık vakası satırı (çapa) yok")
        t = t[:capa.start()] + vaka_satir + "\n" + t[capa.start():]
    return t


# --- ÜRET VE BAS ---------------------------------------------------------------------------------------------------
def uret(hedef=None, sessiz=False):
    hedef = pathlib.Path(hedef or HEDEF)
    cevap_css_kapisi()
    if O.sayi_yazi(len(OLCUM_DIZIN)).capitalize() + " ölçümün" not in CM.VAKA["aciklama"]:
        dur("vaka açıklamasındaki ölçüm sayısı ölçüm dizinleriyle (%d) tutmuyor" % len(OLCUM_DIZIN))
    M = olcumler()
    ek_kapisi()
    dort_ad_kapisi(M["c100"])
    Y = yer_tutucular(M, hedef)
    _, g = girdi_bul(VAKA_KAYIT_DESENI, _OLCUM_KOK/"Robotlar")
    maske = maske_dizgeleri(g)
    n_site = site_kapisi(hedef, CM.BIREBIR)
    metin_sayi_kapisi()
    izinli = izinli_sayilar(M, Y)
    sorgular = [s["sorgu"] for s in tum()] + [r["sorgu"] for r in M["o3"]["satirlar"]]
    c_iz, c_veri = c100_izin(M["c100"])
    yeni = {"cevaplar", "vaka/recla-geo"} | {"cevap/" + s["slug"] for s in tum()}
    muaf = k51_muaf(M, c_veri, Y)
    KOVALAR[:] = kova_oku(); KULLANILAN.clear(); KOVA_KAYIT.clear(); KOVA_EKSIK.clear()
    plan = []
    for s in tum():
        doc, S, bilgi = cevap_sayfasi(s, Y, hedef)
        ad = sayfa_rel(s)
        cek, eksik = kendi_sayfasi(s["sorgu"], bilgi["url"], bilgi["title"])
        if eksik:
            dur("%s: hedef soru kendi sayfasıyla eşleşmiyor (geo/kontrol.py kuralı); eksik çekirdek %s" % (ad, eksik))
        # ÖLÇÜM NESNESİ KAPISI (öz-denetim 171725 E3 · XJUqWH34 ASR:15): 100 soruluk ölçümü anan sayfa, ölçümün yayımlandığı yere bağlanır
        if "{c100_" in json.dumps(s, ensure_ascii=False) and not any(h == "/vaka/recla-geo#claude-100" for _, h in S.hrefler):
            dur("%s: 100 soruluk ölçümü anıyor, yayımlandığı yere (/vaka/recla-geo#claude-100) bağlanmıyor" % ad)
        plan.append((ad, doc, S, bilgi, ["Organization", "WebSite", "WebPage", "FAQPage", "BreadcrumbList"], bilgi["faq"], "monthly", "0.6"))
    doc, S, bilgi = dizin_sayfasi(Y)
    plan.append(("cevaplar.html", doc, S, bilgi, ["Organization", "WebSite", "CollectionPage", "ItemList", "BreadcrumbList"], None, "weekly", "0.7"))
    doc, S, bilgi = vaka_sayfasi(Y, M)
    plan.append(("vaka/recla-geo/index.html", doc, S, bilgi, ["Organization", "WebSite", "WebPage", "BreadcrumbList"], None, "weekly", "0.7"))
    kova_kapisi_bitti(KOVALAR, KULLANILAN)
    tek_kaynak_kapisi()
    tekrar_kapisi([(ad, doc) for ad, doc, *_ in plan])
    iddia_kapisi({ad: doc for ad, doc, *_ in plan}, hedef)
    gelen_kapisi({ad: [h for _, h in S.hrefler] + re.findall(r'href="(/cevap/[^"#]+)', doc) for ad, doc, S, *_ in plan})
    son, harita, dis_say = [], [], {}
    for ad, doc, S, bilgi, tipler, faq, cf, pr in plan:
        doc, _ = sayfa_ayikla(doc, ad)
        yasak_ad_kapisi(ad, doc)
        baslik_kapisi(ad, bilgi["title"], bilgi["desc"])
        duzen_kapisi(ad, doc)
        ld_kapisi(ad, doc, tipler, faq)
        baglanti_kapisi(ad, doc, hedef, yeni, [h for _, h in S.hrefler if h.startswith("/")])
        kisi_musteri_kapisi(ad, doc, maske)
        dayanak_kapisi(ad, S)
        dis_say[ad] = dis_baglanti_kapisi(ad, doc, S)
        basilmaz_kapisi(ad, doc)
        vaka = ad == "vaka/recla-geo/index.html"
        iz_, sq = (izinli | c_iz, sorgular + c_veri) if vaka else (izinli, sorgular)
        sayi_kapisi(ad, [govde_metni(re.sub(r'<pre class="kod"[^>]*>.*?</pre>', " ", re.sub(r'<code class="k">[^<]*</code>', " ", doc), flags=re.S))]
                    + [re.sub(r"<[^>]+>", " ", v) for v in list(S.tr.values()) + list(S.en.values())],
                    iz_, sq)
        ortak_kapilar(ad, doc)
        k51_kapisi(ad, doc, muaf)                       # K51 (tek anlam): robot sayısı · "üç robot" · "ajan" (muafiyetle) · "kurdu"
        if ad in KAMUSAL_SAYFA:
            kamusal_kapisi(ad, doc, sq + [x for s in tum() for x in s["soru"]])
        gun = O.sayfa_tarihi(ad, doc)
        doc, n = O.tarih_yaz(doc, gun)
        if n != 1:
            dur("%s: tarih beyanı %d (1 olmalı: JSON-LD dateModified)" % (ad, n))
        son.append((ad, doc, S))
        harita.append((bilgi["url"], gun.isoformat(), cf, pr))
    # site haritası + llms.txt (yalnız bu sayfaların satırları)
    sm = K22.yol(hedef, "sitemap.xml"); lt = K22.yol(hedef, "llms.txt")
    xml = sitemap_yaz(sm.read_text(encoding="utf-8"), harita)
    satir = ["- [%s](%s): %s" % (CM.DIZIN["baslik"].replace(" · Recla", ""), SITE + "/cevaplar", CM.DIZIN["aciklama"])]
    for s in tum():
        satir.append("- [%s](%s): %s" % (s["soru"][0] if s["dil"] == "tr" else s["soru"][1], sayfa_url(s), s["aciklama"]))
    vaka_satir = "- [%s](%s): %s" % (CM.VAKA["baslik"].replace(" · Recla", ""), SITE + "/vaka/recla-geo", CM.VAKA["aciklama"])
    llms = kelime_katmani(llms_yaz(lt.read_text(encoding="utf-8"), satir, vaka_satir), "llms.txt")
    if "\u2014" in llms or "\u2014" in xml:
        dur("site haritası ya da llms.txt em dash taşıyor")
    yasak_ad_kapisi("llms.txt cevap satırları", "\n".join(satir + [vaka_satir]))
    for kalip, sebep in BASILMAZ:
        if kalip.search(katla("\n".join(satir))):
            dur("llms.txt cevap satırlarında basılmaz metin: %s" % sebep)
    # 5 Eki (#139 3. tur ◐): yayımlanan llms.txt'nin tamamı satış ad kümesiyle (kur_log AD KURALI) YAZIMDAN ÖNCE taranır; kapı kur_r'da
    # bir basım geriden geliyordu (kur_cevap llms.txt'yi kur_r'dan sonra yazar).
    import kur_log as _KL
    _ad = _KL.ad_metin_sorunlari(llms)
    if _ad:
        dur("llms.txt: %s" % _ad[0])
    # hepsi kapılardan geçti: yazım en sonda
    for ad, doc, S in son:
        p = K22.yol(hedef, ad)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(doc, encoding="utf-8")
    sm.write_text(xml, encoding="utf-8")
    lt.write_text(llms, encoding="utf-8")
    (hedef/K51_MUAF_DOSYA).parent.mkdir(parents=True, exist_ok=True)
    (hedef/K51_MUAF_DOSYA).write_text(json.dumps(muaf, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if not sessiz:
        for ad, doc, S in son:
            print("%-118s %6d bayt · çip %3d · i18n %3d · varsayılan %s" % (ad, len(doc.encode("utf-8")), doc.count('<code class="k">'),
                                                                         doc.count("data-i18n="), S.dil))
        n_ek = len(CM.SAYFALAR_EK)
        print("kapılar: site cümlesi %d birebir · sayı kaynağı · başlık/açıklama · tek h1 · kendi sayfası %d/%d (%d hedef + %d ek) · "
              "FAQPage = görünen · bağlantı (iç + dış %d adres, %d alan) · basılmaz (avukat · 6563) 0 · niyet çakışması 0 · "
              "kişi/iş ortağı adı 0 · kaynak izi dayanağı · css · hareket · çip · künye · terim/ipucu · em dash 0 · "
              "K51 %d/%d (ajan muafiyeti: soru %d · adres %d · ölçüm %d · alıntı %d)"
              % (n_site, len(tum()), len(tum()), len(CM.SAYFALAR), n_ek, len({h for v in dis_say.values() for h in v}),
                 len({dis_alan(h) for v in dis_say.values() for h in v}), len(son), len(son),
                 *(len(muaf[k]) for k in ("soru", "slug", "olcum", "alinti"))))
        print("site haritası: %d adres · llms.txt: '## Cevaplar' %d satır + vaka satırı" % (len(harita), len(satir)))
    return son


# --- SINAMA --------------------------------------------------------------------------------------------------------
def sina():
    """Kırmızı: her biri DURMALI ve yazılan dosya 0 olmalı. Yeşil: gerçek metin geçmeli, ikinci koşu bayt bayt aynı olmalı."""
    kok = pathlib.Path(tempfile.mkdtemp(prefix="kur_cevap_sina_", dir=os.environ.get("RECLA_SINA_KOK") or None))
    kaynak = [*SITE_KAYNAK, "sitemap.xml", "vaka/danismanlik-gorunurluk/index.html", "kvkk.html", "iletisim.html",
              "robots/organizasyon/log/index.html", "robots/site/log/index.html", "robots/kurulum/log/index.html",
              "robots.txt", "hakkimizda.html", "kosullar.html",
              "vaka/zincir/index.html"]                                 # ek sayfaların iç bağlantıları ve kod bloğu kaynağı (zincir: #120)
    def hazirla():
        d = pathlib.Path(tempfile.mkdtemp(dir=kok))
        for rel in kaynak:
            (K22.yol(d, rel)).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(K22.yol(DEPO, rel), K22.yol(d, rel))
        return d
    def yazilan(d):
        return [p for p in d.rglob("*.html") if p.relative_to(d).as_posix() not in kaynak]
    asil = copy.deepcopy((CM.SAYFALAR, CM.DIZIN, CM.VAKA, list(CM.BIREBIR), dict(CM.SAYI_KAYNAK), list(KARISIKLIK), CM.SAYFALAR_EK))
    asil_tk = copy.deepcopy(CM.TEK_KAYNAK)
    def geri():
        global KISALTMA_DIL_OZNE
        KISALTMA_DIL_OZNE = True
        CM.TEK_KAYNAK[:] = copy.deepcopy(asil_tk)
        CM.SAYFALAR[:], CM.BIREBIR[:] = copy.deepcopy(asil[0]), list(asil[3])
        CM.SAYFALAR_EK[:] = copy.deepcopy(asil[6])
        CM.DIZIN.clear(); CM.DIZIN.update(copy.deepcopy(asil[1])); CM.VAKA.clear(); CM.VAKA.update(copy.deepcopy(asil[2]))
        CM.SAYI_KAYNAK.clear(); CM.SAYI_KAYNAK.update(asil[4])
        KARISIKLIK[:] = copy.deepcopy(asil[5])
    def s(no): return next(x for x in CM.SAYFALAR + CM.SAYFALAR_EK if x["no"] == no)
    def ek_ekle(no, alan, dil, ek):                 # EK sayfanın kısa cevabına metin ekle
        s(no)[alan][dil] = s(no)[alan][dil] + ek
    def ad_satiri(o, m, **alan):                   # KARISIKLIK satırının bir alanını boz (alinti · adlar)
        i = next(j for j, r in enumerate(KARISIKLIK) if r[:2] == (o, m))
        r = dict(zip(("o", "m", "dil", "alinti", "adlar", "not_"), KARISIKLIK[i])); r.update(alan)
        KARISIKLIK[i] = (r["o"], r["m"], r["dil"], r["alinti"], r["adlar"], r["not_"])
    _, g_ = girdi_bul(VAKA_KAYIT_DESENI, _OLCUM_KOK/"Robotlar")
    musteri = maske_dizgeleri(g_)[0][1]             # adı betikte yazılmaz, vaka girdisinden okunur
    kirmizi = [
        ("iş ortağı adı (vaka maskesi)", lambda: CM.VAKA["durustluk"].update(tr=CM.VAKA["durustluk"]["tr"] + " " + musteri)),
        ("em dash (kısa cevap)", lambda: s(5)["kisa"].update(tr=s(5)["kisa"]["tr"] + " \u2014 ek")),
        ("sözlükte olmayan çip", lambda: s(5)["kisa"]["iz"].append("Zq7Xw2Pm")),
        ("dayanağı olmayan çip (sözlükte var)", lambda: s(5)["kisa"]["iz"].append("jmTJB6AG")),
        ("site cümlesi birebir değil (fiyat)", lambda: CM.BIREBIR.append("Teşhis sıfır. İlk proje on dolar.")),
        ("kaynağı olmayan sayı", lambda: s(2)["kisa"].update(tr=s(2)["kisa"]["tr"] + " Görünürlük %73 artar.")),
        ("ölçümde olan ama elle yazılmış sayı", lambda: s(7)["kisa"].update(en=s(7)["kisa"]["en"] + " Claude saw 537 addresses.")),
        ("başlık 60'tan uzun", lambda: s(1).update(baslik=s(1)["baslik"] + " ve daha fazlası")),
        # İddia kovaları (şef 27 Eyl, magician 5): çipi düşen ders iddiası ve "iddia değil" birimde izsiz sayı basılmaz
        ("kova: çipsiz ders iddiası (kısa cevabın çipi düştü)", lambda: s(5)["kisa"].update(iz=[])),
        # öz-denetim 2 C6 (27 Eyl): kısa çipsiz madde de kovaya girer (eskiden kısa birim atlanıyordu: 101 "Reklam verdin, tıklandı…")
        # öz-denetim 2 (27 Eyl): TEK_KAYNAK işareti boşsa SSS cevabı bir dilde boş kalıyordu (109 "Reklam bütçesi fiyata dâhil mi?" EN)
        ("TEK_KAYNAK: boş işaret bir dilde cevabı boşaltır", lambda: next(e for e in CM.TEK_KAYNAK if e.get("en") == CM.FIYAT_EN).update(yerine_en=""),
            "tek dilde boş"),
        # iddia eşleme (S75b, 27 Eyl): 4f840b6'da basılan iki cümle geri gelirse basım durur
        ("iddia eşleme: hedefte olmayan 'ilk vakanın karşılığı' vaadi", lambda: next(e for e in CM.TEK_KAYNAK if isinstance(e.get("yerine_en"), dict)
            and 8 in e["yerine_en"])["yerine_en"].update({8: "What Recla charges, and what the free first case asks in return, is in [the pricing answer](%s)." % CM.S12}),
            "iddia eşleme"),
        ("iddia eşleme: /robots'ta kurulu işe 'hazır değil'", lambda: next(e for e in CM.TEK_KAYNAK if isinstance(e.get("yerine_en"), dict)
            and 110 in e["yerine_en"])["yerine_en"].update({110: "Recla's own status for this work is on [the list of robots](/robots): the robot for client sites isn't ready yet."}),
            "iddia eşleme"),
        # öz-denetim 6 (27 Eyl): eski kısaltma (her dil kendi başına, özneye bakmadan) EN'de cümle düşürür → iddia eşleme (f) durur
        # denetçi #75 @56e8744 E3 (27 Eyl): birleşmiş Teknik değişikliğe (#74) "canlıya çıkınca" diyen vaka cümlesi basılmaz
        ("iddia eşleme: birleşmiş değişikliğe 'canlıya çıkınca'", lambda: CM.VAKA["ne_ogrendik"]["siradaki"][0].update(
            tr="Cevap ve Teknik değişiklikleri canlıya çıkınca aynı sorular aynı yöntemle yeniden sorulur, sonuç buraya yazılır.",
            en="Once the Answer and Technical changes are live, the same questions are asked again with the same method and the result is written here."),
            "iddia eşleme"),
        ("kısaltma: dile ve özneye bakmayan eski kural", lambda: globals().__setitem__("KISALTMA_DIL_OZNE", False), "iddia eşleme"),
        ("kova: kısa çipsiz madde (kovasız)", lambda: next(x for b_ in s(101)["govde"] for x in b_["bloklar"] if x["tur"] == "liste")["maddeler"]
            .append({"tr": "Kısa madde.", "en": "Short item.", "iz": []}), "çipsiz iddia"),
        # öz-denetim 2 C5: tarihli ölçüm sayısı taşıyan çipli birim izsiz basılmaz
        ("kova: çipli birimde izsiz ölçüm sayısı", lambda: s(2)["kisa"].update(tr=s(2)["kisa"]["tr"] + " 24 Eylül'de marka adı geçmeyen 11 soruda 0/11."), "tarihli ölçüm sayısı izsiz"),
        # sayfalar arası birebir tekrar (şef 27 Eyl, öz-denetim A2): aynı ≥12 sözcüklük cümle iki sayfada
        # öz-denetim 3 (27 Eyl): aynı sayfada iki SSS cevabında, farklı girişten sonra aynı 12+ sözcüklük cümle (musteri-kacagi c36/c42)
        ("tekrar: aynı sayfada iki birimde iki noktadan sonra aynı cümle", lambda: [q.update(tr=q["tr"] + " " + g + " Bu cümle aynı sayfada iki ayrı cevapta kelimesi kelimesine aynı duruyor ve kapıyı sınıyor.")
            for q, g in zip(s(101)["sss"][:2], ("Ölçüt şu:", "Hedef şu:"))], "birebir tekrar"),
        ("tekrar: aynı uzun cümle iki sayfada", lambda: [s(n)["kisa"].update(tr=s(n)["kisa"]["tr"] + " Bu cümle iki ayrı sayfada kelimesi kelimesine aynı duruyor ve tekrar kapısını sınamak için eklendi.") for n in (1, 2)]),
        # 1 Eki (onarim/kur-cevap): teşhis cümlesinin muafiyeti yalnız tam cümle; bir sözcüğü değişmiş kopya iki sayfada DURUR
        ("tekrar: teşhis cümlesi teşhis sayfası dışında (sayfa 1)", lambda: s(1)["kisa"].update(en=s(1)["kisa"]["en"] + " " + __import__("teshis_metin").TESHIS_EN), "birebir tekrar"),
        ("tekrar: teşhis cümlesinin değişmiş kopyası iki sayfada", lambda: [s(n)["kisa"].update(en=s(n)["kisa"]["en"] + " " + __import__("teshis_metin").TESHIS_EN.replace("is free", "costs nothing")) for n in (1, 2)], "birebir tekrar"),
        ("kova: izsiz sayı ('iddia değil' tanıma rakam)", lambda: next(q for q in s(101)["sss"] if q["tr"].startswith("Reklamın ya da sayfanın"))
            .update(tr=next(q for q in s(101)["sss"] if q["tr"].startswith("Reklamın ya da sayfanın"))["tr"] + " Her 3 tıklamadan biri kaybolur.")),
        # K51 (şef kararı (i), 27 Eyl): Recla özneli "ajan" muafiyetle bile basılmaz; muaf türü olmayan "ajan" da basılmaz
        ("K51: Recla özneli 'ajan' (kısa cevap)", lambda: s(5)["kisa"].update(tr=s(5)["kisa"]["tr"] + " Recla bir ajan sunar.")),
        ("K51: muaf türü olmayan 'yapay zekâ ajanı'", lambda: s(5)["kisa"].update(tr=s(5)["kisa"]["tr"] + " Yapay zekâ ajanı hazırlar.")),
        ("açıklama 150'den kısa", lambda: s(1).update(aciklama="Kısa açıklama.")),
        ("hedef soru kendi sayfasıyla eşleşmiyor", lambda: s(7).update(slug="llm-nedir")),
        ("ölü iç bağlantı", lambda: s(1)["sss"][0].update(tr=s(1)["sss"][0]["tr"] + " [bak](/olmayan-sayfa)")),
        ("görünen metinde kurucu adı", lambda: s(11)["sss"][0].update(en=s(11)["sss"][0]["en"] + " Founder: " + KASE["kurucu"] + ".")),
        ("eski tabir (ders)", lambda: s(4)["kisa"].update(tr=s(4)["kisa"]["tr"] + " Bu bir ders notudur.")),
        ("EN sözlüğünde eski tabir (lesson)", lambda: s(1)["kisa"].update(en=s(1)["kisa"]["en"] + " A lesson says so.")),
        # ikiz sayfa (5↔10) öbür dilin sözlüğünü boş basar: sınama ikizi olmayan sayfada (1)
        ("öbür dilin sözlüğünde kurucu adı", lambda: s(1)["kisa"].update(en=s(1)["kisa"]["en"] + " Founder: " + KASE["kurucu"] + ".")),
        ("öbür dilin sözlüğünde ölü bağlantı", lambda: s(5)["kisa"].update(en=s(5)["kisa"]["en"] + " [see](/yok-boyle-sayfa).")),
        ("vaka: bilinmeyen yer tutucu", lambda: CM.VAKA["giris"].update(tr=CM.VAKA["giris"]["tr"] + " {uydurma}")),
        ("dizin: tanımsız eksen", lambda: CM.DIZIN.update(eksen_sira=["musteri", "otomasyon", "gorunurluk", "yok"])),
        ("ad karışıklığı: alıntı birebir değil", lambda: ad_satiri("o4", "gemini", alinti="Assuming you mean Reclaim.ai")),
        ("ad karışıklığı: cevapta olmayan ad", lambda: ad_satiri("o4", "gemini", adlar=("Reclaim.ai", "Rekla.ai"))),
        ("ad karışıklığı: ChatGPT'ye uydurma ad", lambda: ad_satiri("o3", "chatgpt", adlar=("Reclaim.ai",))),
        ("ad karışıklığı: ölçülen motor satırı eksik", lambda: KARISIKLIK.__delitem__(next(j for j, r in enumerate(KARISIKLIK) if r[1] == "perplexity"))),
        ("kamusal: vakada fiyat sözcüğü", lambda: CM.VAKA["giris"].update(tr=CM.VAKA["giris"]["tr"] + " Teşhis ücretsizdir.")),
        ("kamusal: vakanın EN sözlüğünde 'free'", lambda: CM.VAKA["giris"].update(en=CM.VAKA["giris"]["en"] + " The diagnosis is free.")),
        ("kamusal: dizinde kampüs sözcüğü", lambda: CM.DIZIN["giris"].update(tr=CM.DIZIN["giris"]["tr"] + " Kampüs notlarından derlendi.")),
        # --- 99-URETICI-FISI (26 Eyl): dış bağlantı · ek sayfa listesi · düğme · niyet · kod bloğu · 98 madde 2-3 -----------------
        ("dış bağlantı: izin listesinde olmayan alan", lambda: ek_ekle(105, "kisa", "tr", " [bak](https://izinsiz.example.com/x).")),
        ("dış bağlantı: şifresiz http", lambda: ek_ekle(105, "kisa", "tr", " [bak](http://arxiv.org/abs/2311.09735).")),
        ("ham bağlantı işareti görünen metinde", lambda: ek_ekle(105, "kisa", "en", " [see](mailto:ornek@recla.app).")),
        ("ek sayfa: ölçülen soruyla aynı numara", lambda: s(101).update(no=5)),
        ("ek sayfa: numara 101-199 dışında", lambda: s(101).update(no=250)),
        ("ek sayfa: kendi sayfasıyla eşleşmiyor", lambda: s(105).update(sorgu="GEO nedir, sonuç ne zaman gelir")),
        ("ek sayfa: kaynaksız sayı", lambda: ek_ekle(110, "kisa", "tr", " Görünürlük %73 artar.")),
        ("ek sayfa: görünen metinde kurucu adı", lambda: s(108)["sss"][0].update(tr=s(108)["sss"][0]["tr"] + " Kurucu: " + KASE["kurucu"] + ".")),
        ("ek sayfa: ölçülen sayfayla aynı niyet", lambda: s(106).update(sorgu=s(2)["sorgu"])),
        ("avukat örneği (98 madde 2)", lambda: ek_ekle(104, "kisa", "tr", " Avukat için de kurulur.")),
        ("EN sözlüğünde avukat örneği", lambda: ek_ekle(104, "kisa", "en", " It is built for lawyers too.")),
        ("6563 cümlesi (98 madde 3)", lambda: (CM.SAYI_KAYNAK.update({"6563": "sınama"}),
                                            ek_ekle(102, "kisa", "tr", " Ticari ileti için [6563 sayılı Kanun](https://www.kvkk.gov.tr/x)."))),
        ("görünürlük sayfasında konu dışı düğme", lambda: s(105).pop("dugme", None)),
        ("bilinmeyen düğme", lambda: s(1).update(dugme="uydurma")),
        ("kod bloğu: kaynak dosyası izinsiz", lambda: s(107)["govde"][0]["bloklar"].append({"tur": "kod", "kaynak": "vercel.json"})),
        ("kod bloğu: satır aralığı dosyada yok", lambda: s(107)["govde"][0]["bloklar"].append({"tur": "kod", "kaynak": "robots.txt", "satir": [90, 99]})),
        # --- öz-denetim 26 Eyl 171725 E1: yasak ad dosyanın tamamında (sözlük · JSON-LD · açıklama); üçüncü öğe = durması gereken kapı ---
        ("yasak ad: çipi yasaklı adla sözlüğe giren", lambda: s(5)["kisa"]["iz"].append("XRBKfcUR"), "kaynağın özel adı"),
        ("yasak ad: ek sayfa metninde 'bulmaca'", lambda: ek_ekle(104, "kisa", "tr", " Bir bulmaca gibi çözülür."), "kaynağın özel adı"),
        ("yasak ad: açıklamada (meta · JSON-LD)", lambda: s(108).update(aciklama=s(108)["aciklama"].replace("Recla", "Tristan", 1)), "kaynağın özel adı"),
        ("yasak ad: vakanın EN sözlüğünde", lambda: CM.VAKA["giris"].update(en=CM.VAKA["giris"]["en"] + " As Andrew says."), "kaynağın özel adı"),
        # --- öz-denetim 171725 E3: 100 soruluk ölçümü anan sayfa yayımlandığı yere bağlanır; dört ad robotun tablosuyla aynı ---------
        ("ölçüm nesnesi: 112 vakaya bağlanmıyor", lambda: CM.SAYFALAR_EK.__setitem__(
            next(i for i, x in enumerate(CM.SAYFALAR_EK) if x["no"] == 112),
            json.loads(json.dumps(s(112), ensure_ascii=False).replace("/vaka/recla-geo#claude-100", "/vaka/recla-geo"))), "yayımlandığı yere"),
        ("112: dört ad sayısı tablodan farklı", lambda: CM.SAYFALAR_EK.__setitem__(
            next(i for i, x in enumerate(CM.SAYFALAR_EK) if x["no"] == 112),
            json.loads(json.dumps(s(112), ensure_ascii=False).replace("Peec AI 10 cevapta", "Peec AI 12 cevapta"))), "dört ad cümlesi"),
        # öz-denetim 27 Eyl C5: yazımlar birleşince Vayes Digital Peec AI ile aynı sayıda; cümle bunu söylemezse DURUR
        ("112: aynı sayıda anılan ad cümleden düştü", lambda: CM.SAYFALAR_EK.__setitem__(
            next(i for i, x in enumerate(CM.SAYFALAR_EK) if x["no"] == 112),
            json.loads(json.dumps(s(112), ensure_ascii=False).replace("aynı sayıda anılan Vayes Digital bu karşılaştırmada yok", ""))), "dört ad cümlesi"),
    ]
    kalan = 0
    print("kur_cevap sınama · geçici dizin: %s" % kok)
    for etiket, boz, *bek in kirmizi:
        geri(); boz(); d = hazirla()
        try:
            uret(d, sessiz=True)
            durdu, mesaj = False, "durmadı"
        except (SystemExit, KeyError, StopIteration) as e:
            durdu, mesaj = True, "%s: %s" % (type(e).__name__, str(getattr(e, "code", e) or e))
        w = yazilan(d)
        ok = durdu and not w and (K22.yol(d, "sitemap.xml")).read_bytes() == (K22.yol(DEPO, "sitemap.xml")).read_bytes() \
             and (K22.yol(d, "llms.txt")).read_bytes() == (K22.yol(DEPO, "llms.txt")).read_bytes() and (not bek or bek[0] in mesaj)
        kalan += not ok
        print("  KIRMIZI %-40s %s · yazılan %d · %s" % (etiket, "DURDU" if durdu else "DURMADI", len(w), mesaj.replace("kur_cevap: ", "")[:120]))
    # ölçüm dosyası yoksa: ölçüm kökü boş bir dizine çevrilir
    geri()
    global KAYIT
    eski = KAYIT; KAYIT = K22.yol(kok, "yok"); d = hazirla()
    try:
        uret(d, sessiz=True); durdu = False
    except SystemExit:
        durdu = True
    KAYIT = eski
    ok = durdu and not yazilan(d); kalan += not ok
    print("  KIRMIZI %-40s %s · yazılan %d" % ("ölçüm dosyası yok", "DURDU" if durdu else "DURMADI", len(yazilan(d))))
    # Kapıya doğrudan: ordu satırı (önceki ölçüm Ölçüm robotuna yazılırsa) ve recla.app'i bulan motor kümesi değişirse
    def dogrudan(etiket, is_):
        try:
            is_(); durdu = False
        except SystemExit:
            durdu = True
        print("  KIRMIZI %-40s %s · yazılan 0 (kapıya doğrudan)" % (etiket, "DURDU" if durdu else "DURMADI"))
        return not durdu
    eski_o1 = OLCUM_DIZIN["o1"]
    def ordu_boz():
        OLCUM_DIZIN["o1"] = OLCUM_DIZIN["o4"]
        try:
            ordu_kapisi()
        finally:
            OLCUM_DIZIN["o1"] = eski_o1
    kalan += dogrudan("ordu: önceki ölçüm Ölçüm robotuna", ordu_boz)
    M_ = olcumler()
    def bulan_boz():
        o4 = copy.deepcopy(M_["o4"])
        for r in o4["satirlar"]:
            r["aimode"] = (r["aimode"][0], r["aimode"][1].replace("kaynakta recla.app", "kaynakta yok"), r["aimode"][2])
        bulan_kapisi(M_["o3"], o4)
    kalan += dogrudan("recla.app'i bulan motor kümesi değişti", bulan_boz)
    # Claude 100 soru (öz-denetim 171725 E2 · E3): /cevaplar cümlesinin üç iddiası ve robotun rakip tablosu kayda karşı
    c_ = M_["c100"]
    def ek_boz(no, **alan):
        c2 = copy.deepcopy(c_)
        next(r for r in c2["satirlar"] if r["no"] == no).update(alan)
        ek_claude(c2)
    kalan += dogrudan("ek sorgu: marka dışında Recla anılmış", lambda: ek_boz(10, cevapta=True))
    kalan += dogrudan("ek sorgu: markalı cevapta 'bulamadım' yok", lambda: ek_boz(44, cevap="Recla bir yazılım şirketi."))
    kalan += dogrudan("ek sorgu: recla.app kaynakta", lambda: ek_boz(61, kaynakta=True))
    def rakip_boz():
        global KAYIT
        eski_k = KAYIT; KAYIT = pathlib.Path(tempfile.mkdtemp(dir=kok))
        shutil.copytree(eski_k/C100_DIZIN, KAYIT/C100_DIZIN)
        g = json.loads((KAYIT/C100_DIZIN/"genisletme.json").read_text(encoding="utf-8"))
        g["rakip_tablosu"][1]["yazimlar"] = [g["rakip_tablosu"][1]["firma"]]     # Otterly.ai yazımı birleştirilmemiş: 11 → 9
        (KAYIT/C100_DIZIN/"genisletme.json").write_text(json.dumps(g, ensure_ascii=False), encoding="utf-8")
        try:
            _c100()
        finally:
            KAYIT = eski_k
    kalan += dogrudan("rakip sayısı satırlardan tutmuyor", rakip_boz)
    def dayanak_satir_boz():                         # öz-denetim bulgu 2: XJUqWH34 alıntısı 15. satırda; 14 yazılırsa DUR
        global DAYANAK
        eski_d = DAYANAK; DAYANAK = pathlib.Path(tempfile.mkdtemp(dir=kok))/"cevap-dayanak.json"
        d = json.loads(eski_d.read_text(encoding="utf-8"))
        d["kimlikler"]["XJUqWH34"]["alinti"][0]["satir"] -= 1
        DAYANAK.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        try:
            dayanak_dogrula(sessiz=True)
        finally:
            DAYANAK = eski_d
    kalan += dogrudan("dayanak: alıntı yazılan satırda değil", dayanak_satir_boz)
    def dayanak_sifir_boz():                         # öz-denetim 225517 B3: tek satırdaki alıntıya 0 yazılırsa DUR
        global DAYANAK
        eski_d = DAYANAK; DAYANAK = pathlib.Path(tempfile.mkdtemp(dir=kok))/"cevap-dayanak.json"
        d = json.loads(eski_d.read_text(encoding="utf-8"))
        next(x for x in d["kimlikler"]["tgbi10vb"]["alinti"] if x["metin"].startswith("these three"))["satir"] = 0
        DAYANAK.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
        try:
            dayanak_dogrula(sessiz=True)
        finally:
            DAYANAK = eski_d
    kalan += dogrudan("dayanak: tek satırdaki alıntıya satır 0", dayanak_sifir_boz)
    def marka_boz(no, **alan):
        c2 = copy.deepcopy(c_)
        next(r for r in c2["satirlar"] if r["no"] == no).update(alan)
        c100_marka_kapisi(c2)
    kalan += dogrudan("vaka: markalı 'evet' şerhsiz (tanımadı cümlesi yok)", lambda: marka_boz(51, alinti=None))
    kalan += dogrudan("vaka: markalı cevapta recla.app geçiyor", lambda: marka_boz(47, cevap=c_["satirlar"][46]["cevap"] + " recla.app"))
    kalan += dogrudan("kardeşten bağlantı gelmeyen sayfa", lambda: gelen_kapisi({"cevap/a.html": ["/cevap/b"], "cevap/b.html": ["/cevaplar"],
                                                                                "cevap/c.html": ["/cevap/b"]}))
    # YEŞİL: gerçek metin; ikinci koşu bayt bayt aynı
    geri(); d = hazirla()
    try:
        uret(d, sessiz=True)
        ilk = {p.relative_to(d).as_posix(): p.read_bytes() for p in d.rglob("*") if p.is_file()}
        uret(d, sessiz=True)
        iki = {p.relative_to(d).as_posix(): p.read_bytes() for p in d.rglob("*") if p.is_file()}
        n = len(yazilan(d))
        ok1 = n == len(CM.SAYFALAR) + len(CM.SAYFALAR_EK) + 2 and ilk == iki
        m1 = "yazılan %d sayfa · ikinci koşu %s" % (n, "bayt bayt aynı" if ilk == iki else "FARKLI")
    except SystemExit as e:
        ok1, m1 = False, str(e)[:160]
    kalan += not ok1
    print("  YEŞİL   %-40s %s · %s" % ("gerçek metin", "GEÇTİ" if ok1 else "KALDI", m1))
    geri()
    print("kur_cevap sınama: kırmızı %d · yeşil 1 · kalan %d" % (len(kirmizi) + 12, kalan))
    if kalan:
        raise SystemExit(1)


if __name__ == "__main__":
    # EMEKLİ (KA22 · DKS §V V1, 12 Eki 2026): canlı sitemap.xml / llms.txt yalnız tools/kur/site_harita.py'den; bu üretici artık arşiv
    # (old/) sayfalarını basar. Gerçek depo köküne yazan kip DURUR; salt okur kipler ve geçici köke (RECLA_HEDEF) basım serbest.
    _OKUR = ("--dayanak", "--ikiz-en-sina", "--kova", "--sina")
    _KOK = pathlib.Path(__file__).resolve().parents[2]
    if not any(a in sys.argv for a in _OKUR) and pathlib.Path(os.environ.get("RECLA_HEDEF", str(_KOK))).resolve() == _KOK.resolve():
        sys.exit("EMEKLİ: kur_cevap.py canlı köke basmaz (KA22 · DKS §V V1). Canlı sitemap/llms: python3 tools/kur/site_harita.py --uygula")
    if "--ikiz-en-sina" in sys.argv:
        ikiz_en_sina()
    elif "--ikiz-en" in sys.argv:                  # basılı sayfaya uygular (tam basım gerekmez)
        _d = ikiz_en_yerinde()
        print("kur_cevap --ikiz-en: %d sayfa, değişen %d" % (len(_d), sum(_d.values())))
    elif "--sina" in sys.argv:
        sina()
    elif "--dayanak" in sys.argv:
        dayanak_dogrula()
    elif "--kova" in sys.argv:                      # yan etkisiz: geçici dizine basar, kovaları TSV olarak yazar
        _d = pathlib.Path(tempfile.mkdtemp(prefix="kur_cevap_kova_"))
        for _rel in [*SITE_KAYNAK, "sitemap.xml", "vaka/danismanlik-gorunurluk/index.html", "kvkk.html", "iletisim.html", "robots.txt",
                     "robots/organizasyon/log/index.html", "robots/site/log/index.html", "robots/kurulum/log/index.html", "hakkimizda.html",
                     "kosullar.html", "vaka/zincir/index.html"]:
            (_d/_rel).parent.mkdir(parents=True, exist_ok=True); shutil.copy2(K22.yol(HEDEF, _rel), _d/_rel)
        uret(_d, sessiz=True)
        print("sayfa\tkova\tçip · iz · gerekçe\tparagraf")
        for x in KOVA_KAYIT:
            print("\t".join(str(v).replace("\t", " ") for v in x))
        _say = {}
        for x in KOVA_KAYIT:
            _say[x[1]] = _say.get(x[1], 0) + 1
        print("# " + " · ".join("%s %d" % kv for kv in sorted(_say.items())), file=sys.stderr)
        shutil.rmtree(_d, ignore_errors=True)
    else:
        dayanak_dogrula(sessiz=True)
        uret()
