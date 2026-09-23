#!/usr/bin/env python3
"""kur_insider.py · recla.app/insider-test ÜRETİCİSİ (tek kaynak: tools/kur/insider/*.json)

    python3 tools/kur/kur_insider.py              # sayfa + uç tablosu + n8n akışı basılır
    python3 tools/kur/kur_insider.py --kontrol    # diskteki üç çıktı kaynakla aynı mı + tarayıcı kapısı (kapı)
    python3 tools/kur/kur_insider.py --sina       # ağsız sınama: uç + n8n kod düğümleri (node)
    python3 tools/kur/kur_insider.py --tarayici   # sayfanın geometri/durum kapısı (Playwright, ağsız) + kırmızı örnek

Ne basar (üçü de ELLE DÜZENLENMEZ):
  insider-test.html                  iki seçenekli çevrimiçi insider incelemesi (noindex)
  api/insider.js  → TESTLER bloğu    yayındaki testler ve seçenek kimlikleri (uç yalnız bunları kabul eder)
  n8n-workflows/insider-test.json    webhook → kapı → events (insider.yanit) → hello@ bildirimi → yanıt

Yeni test = yeni JSON (tools/kur/insider/<slug>.json) + bu komut. Sayfa ?t=<slug> ile seçer; varsayılan en
son yayınlanan, sınama olmayan, hazır test. ?k=<kısa etiket> kime gönderildiğini söyler (sayfada basılmaz).

Yöntem derslerden gelir, burada değiştirilmez (her kararın kimliği PR gövdesinde):
  fKqscbp8 yan yana, önce kendi zayıflığını söyle · uXtGZH00 soru birebir · UavVPv1V yönlendirme yok,
  zorunlu kıyas · nSXpxs1a iki taslak, birebir kelime · s6p0VpDB seçimi neyin belirlediği · QEE5jQzt "neden?"
  · dkgzCY1z davranış, 2-3 tur · rJ8kjd5C tek eylem · SJ9l98kf izli satır.
Sayfa tasarımı landing'in çerçevesinden OKUNUR (tools/kur/ortak.css): renk, yazı, işaret aynı; bu dosya
ortak.css'i DEĞİŞTİRMEZ, yalnız gereken kuralları seçip basar. kur_ortak.py İÇE AKTARILMAZ: onun olcum()
kapısı başka oturumların sayımına bağlı, bu sayfa o sayılardan hiçbirini basmıyor.

Kapılar (biri geçmezse hiçbir şey YAZILMAZ): em dash 0 · görünen metinde "ders"/"lesson" 0 · kaynağın özel
adları 0 · "biz" dili 0 · fiyat 0 · kişi adı 0 · her kimlik Bilinc/kartlar'da · her alıntı kartında · tek h1 ·
noindex · CSS'te '#' satırı 0 · '@@' 0 · test şeması · kaynak_json verilen testte kartlar karar dosyasıyla birebir.
"""
import html as _html
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import unicodedata

BASE = pathlib.Path(__file__).resolve().parent               # tools/kur
DEPO = BASE.parent.parent                                     # depo kökü
TEST_DIZIN = BASE / "insider"
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home() / "Documents" / "$"))
KARTLAR = OLCUM_KOK / "Bilinc" / "kartlar"

SAYFA = DEPO / "insider-test.html"
UC = DEPO / "api" / "insider.js"
AKIS = DEPO / "n8n-workflows" / "insider-test.json"

WEBHOOK_YOLU = "insider-test"
AKIS_ADI = "Recla - Insider Testi (recla.app/insider-test → events insider.yanit + bildirim)"
BILDIRIM_ADRESI = "hello@recla.app"
GUNLUK_TAVAN = 500          # [TÜRETİLDİ] üretici kararı: e-posta kotasını selden korur; ders sayı vermiyor
SORU_TR = "Şu an birini seçmek zorunda olsan hangisini seçerdin?"          # uXtGZH00, birebir
SORU_EN = "If you had to choose one right now, which would you pick?"       # uXtGZH00, birebir
ROLLER = [("isletme", "İşletme sahibiyim", "I own a business"),
          ("kurum", "Kurum yöneticisiyim", "I run an institution"),
          ("diger", "Diğer", "Other")]

ISARET = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'


class KapiDurdu(SystemExit):
    """Bir kapı geçmedi. Hiçbir dosya yazılmaz."""


# ── testler ──────────────────────────────────────────────────────────────────
def testleri_oku():
    if not TEST_DIZIN.is_dir():
        raise KapiDurdu("test dizini yok: %s" % TEST_DIZIN)
    testler = []
    for p in sorted(TEST_DIZIN.glob("*.json")):
        t = json.loads(p.read_text(encoding="utf-8"))
        sema_kapisi(t, p.name)
        kaynak_kapisi(t, p.name)
        testler.append(t)
    if not testler:
        raise KapiDurdu("tools/kur/insider/ içinde test yok")
    sluglar = [t["slug"] for t in testler]
    if len(set(sluglar)) != len(sluglar):
        raise KapiDurdu("aynı slug iki kez: %s" % sluglar)
    return testler


def _satirlar(v):
    return isinstance(v, list) and bool(v) and all(isinstance(x, str) and x.strip() for x in v)


def sema_kapisi(t, ad):
    def dur(neden):
        raise KapiDurdu("%s: %s" % (ad, neden))
    for alan in ("slug", "surum", "yayin", "baslik_tr", "baslik_en", "dersler"):
        if alan not in t:
            dur("'%s' alanı yok" % alan)
    if not re.match(r"^[a-z0-9][a-z0-9-]{1,39}$", t["slug"]):
        dur("slug biçimi")
    if t["slug"] + ".json" != ad:
        dur("dosya adı slug ile aynı olmalı")
    if not isinstance(t["surum"], int) or t["surum"] < 1:
        dur("surum pozitif tam sayı olmalı")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", t["yayin"]):
        dur("yayin YYYY-AA-GG olmalı")
    for d in t["dersler"]:
        for alan in ("kimlik", "tr", "en", "soz"):
            if not d.get(alan):
                dur("dersler: '%s' boş (%s)" % (alan, d.get("kimlik")))
    if t.get("hazirlaniyor"):
        # Hazırlanan test sahte seçenek YAYINLAMAZ.
        if t.get("secenekler"):
            dur("hazirlaniyor=true iken secenekler boş olmalı (sahte seçenek yayınlanmaz)")
        return
    for alan in ("giris_tr", "giris_en", "soru_tr", "soru_en", "secenekler"):
        if not t.get(alan):
            dur("'%s' alanı boş" % alan)
    s = t["secenekler"]
    if len(s) != 2:
        dur("iki kart yan yana: seçenek sayısı 2 olmalı (fKqscbp8 · fiş)")
    idler = [x.get("id") for x in s]
    if len(set(idler)) != len(idler) or not all(re.match(r"^[A-Z]$", str(i)) for i in idler):
        dur("seçenek kimlikleri tek büyük harf ve tekil olmalı")
    for x in s:
        for alan in ("ad_tr", "ad_en"):
            if not x.get(alan):
                dur("seçenek %s: '%s' boş" % (x.get("id"), alan))
        for alan in ("metin_tr", "metin_en"):
            if not _satirlar(x.get(alan)):
                dur("seçenek %s: '%s' boş olmayan satır listesi olmalı" % (x["id"], alan))
        for alan in ("alt_tr", "alt_en"):
            if alan in x and not _satirlar(x[alan]):
                dur("seçenek %s: '%s' satır listesi olmalı" % (x["id"], alan))
        if x.get("cip_tr"):
            # Kart "dokununca talimatın kendisi açılır" diyorsa açılacak metin ŞART (MEKANIZMA-ADI §6.4).
            for alan in ("cip_en", "kimlik", "acilan_talimat_tr", "acilan_talimat_en"):
                if not x.get(alan):
                    dur("seçenek %s: çipli kartta '%s' boş" % (x["id"], alan))
            for alan in ("cip_tr", "cip_en"):
                if not x[alan].endswith(" · " + x["kimlik"]):
                    dur("seçenek %s: '%s' ' · <kimlik>' ile bitmeli" % (x["id"], alan))
        elif any(x.get(a) for a in ("cip_en", "acilan_talimat_tr", "acilan_talimat_en")):
            dur("seçenek %s: açılır metin çipsiz olamaz" % x["id"])
    # Uç ve n8n tek soruyu birebir kullanır (uXtGZH00): testte değiştirilemez.
    if t["soru_tr"] != SORU_TR:
        dur("soru_tr birebir olmalı (uXtGZH00)")
    if t["soru_en"] != SORU_EN:
        dur("soru_en birebir olmalı (uXtGZH00)")


def kaynak_kapisi(t, ad):
    """kaynak_json verilmişse kartlar ve soru karar dosyasıyla BİREBİR olmalı (elle kopyada kayma yok)."""
    yol = t.get("kaynak_json")
    if not yol:
        return
    p = OLCUM_KOK / yol
    if not p.is_file():
        raise KapiDurdu("%s: kaynak_json okunamadı: %s (RECLA_OLCUM_KOK)" % (ad, p))
    k = json.loads(p.read_text(encoding="utf-8"))
    for alan in ("slug", "secenekler", "soru_tr", "soru_en"):
        if k.get(alan) != t.get(alan):
            raise KapiDurdu("%s: '%s' karar dosyasıyla aynı değil (%s)" % (ad, alan, yol))


def varsayilan(testler):
    """Varsayılan = en son yayınlanan, sınama olmayan, hazır test. Yoksa en son hazırlanan."""
    hazir = [t for t in testler if not t.get("sinama") and not t.get("hazirlaniyor")]
    aday = hazir or [t for t in testler if not t.get("sinama")]
    if not aday:
        raise KapiDurdu("sınama dışında test yok; varsayılan seçilemedi")
    return sorted(aday, key=lambda t: (t["yayin"], t["slug"]))[-1]["slug"]


SAYFA_ALANLARI = ("id", "metin_tr", "metin_en", "cip_tr", "cip_en", "kimlik", "alt_tr", "alt_en",
                  "acilan_talimat_tr", "acilan_talimat_en")


def sayfa_verisi(t):
    """Sayfaya gömülen kısım. İç notlar (aciklama, kaynak, baslik) ve seçeneğin iç adı/ailesi BASILMAZ."""
    v = {"slug": t["slug"], "surum": t["surum"], "sinama": bool(t.get("sinama")),
         "hazirlaniyor": bool(t.get("hazirlaniyor"))}
    if not t.get("hazirlaniyor"):
        v.update({"giris_tr": t["giris_tr"], "giris_en": t["giris_en"],
                  "soru_tr": t["soru_tr"], "soru_en": t["soru_en"],
                  "secenekler": [{k: x[k] for k in SAYFA_ALANLARI if x.get(k)} for x in t["secenekler"]]})
    v["iz"] = [{"kimlik": d["kimlik"], "tr": d["tr"], "en": d["en"], "soz": d["soz"]} for d in t["dersler"]]
    v["turetilen"] = [{"tr": d["tr"], "en": d["en"]} for d in t.get("turetilen", [])]
    return v


def uc_tablosu(testler):
    """api/insider.js TESTLER bloğu: yalnız yanıt kabul eden (hazır) testler."""
    tablo = {}
    for t in testler:
        if t.get("hazirlaniyor"):
            continue
        tablo[t["slug"]] = {"surum": t["surum"], "sinama": bool(t.get("sinama")),
                            "secenekler": {x["id"]: x["ad_tr"] for x in t["secenekler"]}}
    return json.dumps(tablo, ensure_ascii=False, separators=(",", ":"))


# ── ortak.css'ten landing çerçevesi (OKUNUR, değiştirilmez) ─────────────────────
GEREKEN = ["*", "body", ".sayfa", "a", "h1,h2,h3", "h1", "h2", "p", ".ust", ".ust svg", ".ust .marka",
           ".ust .alt", ".gozetim", ".gorunen", ".k", ".pill", ".pill:focus-visible",
           ".rozetli", ".dil", ".dil:hover,.dil:focus-within", ".dil button",
           '.dil button[aria-pressed="true"]', ".dil button:focus-visible"]


def css_bloklari(css):
    """Üst düzey kural blokları: [(seçici, tam_metin)]. Yorumlar atılır."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    bloklar, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        secici = css[i:j].strip()
        derinlik, k = 1, j + 1
        while k < n and derinlik:
            if css[k] == "{":
                derinlik += 1
            elif css[k] == "}":
                derinlik -= 1
            k += 1
        bloklar.append((re.sub(r"\s+", " ", secici), css[i:k].strip()))
        i = k
    return bloklar


def cerceve_css():
    kaynak = (BASE / "ortak.css").read_text(encoding="utf-8")
    secilen, bulunan = [], set()
    for secici, metin in css_bloklari(kaynak):
        kok = secici.startswith(":root") or (secici.startswith("@media (prefers-color-scheme: dark)") and ":root" in metin)
        if kok or secici in GEREKEN:
            secilen.append(metin)
            bulunan.add(secici)
    eksik = [s for s in GEREKEN if s not in bulunan]
    if eksik:
        raise KapiDurdu("ortak.css beklenen kuralları taşımıyor (çerçeve değişmiş olabilir): %s" % eksik)
    if not any(s.startswith(":root") for s in bulunan):
        raise KapiDurdu("ortak.css :root renk değişkenleri bulunamadı")
    return "\n".join(secilen)


SAYFA_CSS = r"""
/* insider-test · sayfaya özel. Renk ve yazı ortak.css değişkenlerinden; yeni renk 0. */
.sayfa.insider{max-width:880px;padding-block:28px 64px}
.giris,.rol,.neden,.son,.bos{max-width:640px}
.giris h1{margin:0 0 12px}
.giris .rozetli{margin-bottom:12px}
.yonerge{font-size:15px;font-weight:600;color:var(--soluk);margin:0 0 10px}
.rol{margin-top:26px}
.rol-secenek{display:flex;flex-wrap:wrap;gap:8px}
.secme{font:600 15px/1.2 var(--sans);color:var(--murekkep);background:var(--kart);border:1px solid var(--cizgi);border-radius:99px;padding:12px 18px;min-height:48px;cursor:pointer;box-shadow:var(--golge)}
.secme:hover{border-color:var(--murekkep)}
.secme:focus-visible,.cip:focus-visible,.k-dugme:focus-visible,.neden textarea:focus-visible,.imza a:focus-visible,.son a:focus-visible,.kvkk a:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.secme[aria-pressed="true"]{background:var(--pill);color:var(--pill-yazi);border-color:var(--pill);opacity:1}
.secme:disabled{cursor:default}
.rol.secildi .secme[aria-pressed="false"]{display:none}
.sahne{margin-top:26px}
.sahne h2{margin:0 0 4px;max-width:640px}
.ikili{display:grid;gap:14px;margin-top:16px}
@media (min-width:700px){.ikili{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
.kartcik{perspective:1400px;min-width:0}
.kartcik .ic{display:grid;height:100%;transform-style:preserve-3d;transition:transform .72s cubic-bezier(.32,.72,.33,1)}
.kartcik[data-yuva="1"] .ic{transition-delay:.12s}
.kartcik .yuz{grid-area:1/1;-webkit-backface-visibility:hidden;backface-visibility:hidden;border-radius:22px;background:var(--kart);box-shadow:var(--golge);padding:22px;min-width:0}
.kartcik .on{transform:rotateY(180deg);display:flex;flex-direction:column;gap:14px}
.kartcik.acik .ic{transform:rotateY(180deg)}
.kartcik .arka{display:grid;place-items:center;min-height:230px;border:1px solid var(--cizgi);background-color:var(--kart);background-image:repeating-linear-gradient(135deg,var(--cip) 0 1px,transparent 1px 14px)}
.kartcik .arka svg{width:34px;height:48px;opacity:.9}
@media (prefers-reduced-motion:reduce){.kartcik .ic,.kartcik[data-yuva="1"] .ic{transition:none}}
.on .govde{font-family:var(--serif);font-size:clamp(19px,4.8vw,21px);line-height:1.42;font-weight:600;letter-spacing:-.01em}
.on .cip{align-self:flex-start;display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:100%;padding:8px 14px;border-radius:12px;border:1px solid var(--cizgi);background:var(--cip);color:var(--murekkep);font:600 15px/1.2 var(--sans);cursor:pointer;text-align:left}
.on .cip code{font-family:var(--mono);font-size:12px;font-weight:500;color:var(--soluk)}
.on .cip .ayrac{color:var(--soluk);font-weight:400}
/* Renk ortak kancadan (şerit açıkken iki çip aynı renk, yanlılık yok); aria-expanded ise yalnız dokunulan çipte (öz-denetim 4. tur D4-1). */
.sahne.serit-acik .on .cip{background:var(--vurgu-acik);border-color:transparent}
.talimat-seridi{margin-top:14px;display:grid;grid-template-columns:1fr auto;align-items:start;gap:4px 12px;background:var(--kart);border-radius:22px;box-shadow:var(--golge);padding:16px 12px 16px 18px;border-left:4px solid var(--vurgu);scroll-margin-bottom:16px}
.talimat-seridi .gozetim{margin:0;grid-column:1}
.talimat-seridi .gozetim code{font-family:var(--mono);letter-spacing:0;text-transform:none}
.talimat-seridi [data-talimat-metin]{grid-column:1;font-size:16px;line-height:1.55}
.talimat-seridi .kapat{grid-column:2;grid-row:1/span 2;min-width:44px;min-height:44px;border:0;border-radius:99px;background:var(--cip);color:var(--murekkep);font:600 18px/1 var(--sans);cursor:pointer}
.talimat-seridi .kapat:focus-visible{outline:3px solid var(--vurgu);outline-offset:2px}
.talimat-seridi[data-kapali]{visibility:hidden}
.on .alt{font-size:15px;line-height:1.5;color:var(--soluk)}
.on .sec{margin-top:auto;width:100%}
.on .isaret{display:none;align-self:flex-start;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--vurgu-metin);background:var(--vurgu-acik);border-radius:6px;padding:3px 8px}
.kartcik.secildi .on{box-shadow:0 0 0 2px var(--vurgu),var(--golge-buyuk)}
.kartcik.secildi .on .isaret{display:inline-block}
/* Seçilmeyen kart geri çekilir ama metin karşıtlığı düşmez (axe color-contrast, 23 Eyl 03:5x ölçüldü): saydamlık yok. */
.kartcik.secilmedi .on{box-shadow:none;background:transparent;outline:1px solid var(--cizgi);outline-offset:-1px}
.neden{margin-top:30px;display:grid;gap:8px}
.neden label{font-family:var(--serif);font-size:clamp(22px,5vw,27px);line-height:1.25;font-weight:700;letter-spacing:-.02em;color:var(--murekkep)}
.neden textarea{width:100%;font:16px/1.5 var(--sans);padding:14px 16px;border-radius:16px;border:1px solid var(--cizgi);background:var(--kart);color:var(--murekkep);resize:vertical;min-height:88px}
.neden textarea::placeholder{color:var(--soluk);opacity:1}
.neden .ipucu{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--soluk)}
.neden .ipucu span:last-child{font-variant-numeric:tabular-nums;white-space:nowrap}
.neden .pill{margin-top:6px;width:100%}
.neden .pill[aria-busy="true"]{cursor:progress;opacity:.8}
.durum{min-height:1.5em;font-size:15.5px;font-weight:600;color:var(--vurgu-metin)}
.kvkk{font-size:13.5px;line-height:1.5;color:var(--soluk)}
.bal{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.son{margin-top:30px;outline:none}
.son h2{margin-bottom:8px}
.iz{margin-top:22px;background:var(--kart);border-radius:22px;padding:18px 18px 8px;box-shadow:var(--golge)}
.iz .gozetim{margin-bottom:4px}
.iz .ipucu-iz{font-size:14px;color:var(--soluk);margin-bottom:6px}
.iz ul{list-style:none;margin:0;padding:0}
.iz li{display:grid;gap:2px;padding:12px 0;border-top:1px solid var(--cizgi);font-size:15.5px;line-height:1.5}
.iz li:first-child{border-top:0}
.k-dugme{justify-self:start;display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0;margin:0;border:0;background:transparent;color:inherit;cursor:pointer}
.k-dugme .k{cursor:pointer;font-size:12px;padding:3px 8px}
.k-dugme[aria-expanded="true"] .k{color:var(--murekkep);background:var(--cip2)}
.iz .soz{font-family:var(--serif);font-style:italic;font-size:16px;line-height:1.45;border-left:3px solid var(--vurgu);padding:2px 0 2px 12px;margin-bottom:6px}
.iz li .rozetli{justify-self:start;margin-top:4px}
.son .kayit{margin-top:14px;font-size:15px;color:var(--soluk)}
.bos{margin-top:26px}
.bos p{margin-top:8px}
.imza{margin-top:48px;padding-top:6px;border-top:1px solid var(--cizgi);font-size:14px;color:var(--soluk)}
.imza p{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px}
.imza a,.son a{color:var(--murekkep);display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}
.kvkk a{color:var(--murekkep);display:inline-block;padding:12px 4px;margin:-12px 0}
.sahne,.neden,.son{scroll-margin-top:68px}
@media (prefers-reduced-motion:no-preference){
  .belir{animation:belir .5s cubic-bezier(.32,.72,.33,1) both}
  @keyframes belir{from{opacity:.001;transform:translateY(8px)}to{opacity:1;transform:none}}
}
"""


# ── görünen metin (TR/EN) ─────────────────────────────────────────────────────
M = {
    "title": ("İki kart, tek soru · Recla", "Two cards, one question · Recla"),
    "h1": ("İki kart, tek soru.", "Two cards, one question."),
    "sinama": ("Sınama · kurgusal kartlar", "Test run · fictional cards"),
    "rol_baslik": ("Önce tek dokunuş: sen hangisisin?", "One tap first: which one are you?"),
    "kart": ("Kart", "Card"),
    "sec": ("Bunu seçerdim", "I'd pick this"),
    "isaret": ("Seçimin", "Your pick"),
    "arka": ("Kapalı kart", "Face-down card"),
    "talimat_etiket": ("Talimat", "Rule"),
    "yer_sol": ("soldaki kart", "left card"),
    "yer_sag": ("sağdaki kart", "right card"),
    "yer_ust": ("üstteki kart", "top card"),
    "yer_alt": ("alttaki kart", "bottom card"),
    "kapat": ("Talimatı kapat", "Close the rule"),
    "neden": ("Neden bunu seçtin?", "Why did you pick this one?"),
    "neden_ph": ("Seçimini ne belirledi? Tek cümle yeter.", "What tipped it? One sentence is enough."),
    "neden_ipucu": ("İsteğe bağlı. Adını ya da işletmenin adını yazma.", "Optional. Don't write your name or your business's name."),
    "kaydet": ("Seçimimi kaydet", "Save my pick"),
    "kaydediliyor": ("Kaydediliyor…", "Saving…"),
    "hata": ("Kaydedilemedi, tekrar dene.", "Couldn't save it. Try again."),
    "hata_hiz": ("Kaydedilemedi: kısa sürede çok deneme oldu. Birkaç dakika sonra tekrar dene.",
                 "Couldn't save it: too many tries in a short time. Try again in a few minutes."),
    "kvkk": ("Yalnız bu düğmeye basınca kaydedilir: rolün, seçimin, dokunduğun talimat, seçime kadar geçen süre, kartların sırası, ekran düzeni, sayfa dili, bağlantı etiketi, test ve saat, yazdıysan bu cümle. Ad, telefon, e-posta ve IP adresi kayda girmez.",
             "Saved only when you press this button: your role, your pick, the rule you tapped, the time to your pick, the card order, the screen layout, the page language, the link tag, the test and time, and this sentence if you write one. No name, phone, email or IP address goes into the record."),
    "gizlilik": ("Gizlilik", "Privacy"),
    "son_baslik": ("Seçimin kaydedildi. Teşekkürler.", "Your pick is saved. Thank you."),
    "son_metin": ("Sonuçlar bu sayfada gösterilmez; kimsenin seçimi bir başkasınınkini etkilemesin.",
                  "Results are not shown on this page, so no one's pick sways anyone else's."),
    "iz_baslik": ("Bu test hangi talimatlarla kuruldu", "The rules this test was built on"),
    "iz_ipucu": ("Kimliğe dokununca talimatın kendi cümlesi açılır.", "Tap an ID to open the rule's own sentence."),
    "turetildi": ("türetildi", "derived"),
    "kayit": ("Bu testi ve kayıt hattını Recla'nın robotları kurdu:", "Recla's robots built this test and its record line:"),
    "robotlar": ("Robotlar", "Robots"),
    "hazir_baslik": ("Bu test hazırlanıyor.", "This test is being prepared."),
    "hazir_metin": ("Kartlar hazır olunca aynı adreste açılır.", "The cards will open at this same address when they are ready."),
    "yok_baslik": ("Bu adreste açık bir test yok.", "There is no open test at this address."),
    "yok_metin": ("Bağlantıyı gönderenden yenisini iste.", "Ask whoever sent the link for a new one."),
    "js_yok": ("Bu test JavaScript ile çalışır.", "This test needs JavaScript."),
    "imza": ("Bu sayfayı Recla'nın site robotu kurdu.", "Recla's site robot built this page."),
    "desc": ("İki kart, tek soru: şu an birini seçmek zorunda olsan hangisini seçerdin? Ad, telefon ya da e-posta istenmez.",
             "Two cards, one question: if you had to choose one right now, which would you pick? No name, phone or email."),
}
for _r, _tr, _en in ROLLER:
    M["rol_" + _r] = (_tr, _en)


def e(s):
    return _html.escape(s, quote=True)


def s(anahtar, etiket="span", ek=""):
    tr = M[anahtar][0]
    return '<%s data-i18n="%s"%s>%s</%s>' % (etiket, anahtar, ek, e(tr), etiket)


def jsonyaz(veri):
    g = json.dumps(veri, ensure_ascii=False, separators=(",", ":"))
    return g.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


SAYFA_JS = r"""(function(){
'use strict';
var TESTLER = JSON.parse(document.getElementById('insider-testler').textContent);
var M = JSON.parse(document.getElementById('insider-metin').textContent);
var VARSAYILAN = document.documentElement.getAttribute('data-varsayilan');
var UC = '/api/insider';
var EN_UZUN_SURE = 86400000;
function $(s, k){ return (k || document).querySelector(s); }
function $$(s, k){ return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
function depo(ad){ try { return window[ad] || null; } catch (_) { return null; } }
var ss = depo('sessionStorage'), ls = depo('localStorage');
function oku(t, a){ try { return t ? t.getItem(a) : null; } catch (_) { return null; } }
function yaz(t, a, d){ try { if (t) t.setItem(a, d); } catch (_) {} }
function el(etiket, sinif, metin){ var x = document.createElement(etiket); if (sinif) x.className = sinif; if (metin !== undefined) x.textContent = metin; return x; }
function liste(v){ return Array.isArray(v) ? v : (v ? [v] : []); }
var azHareket = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function kaydir(x){ try { x.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'start' }); } catch (_) {} }

var dil = oku(ls, 'rc-dil') === 'en' ? 'en' : 'tr';
function m(a){ var c = M[a]; return c ? c[dil === 'en' ? 1 : 0] : ''; }
function tm(o, a){ var v = o[a + '_' + dil]; return (v === undefined || v === null || v === '') ? o[a + '_tr'] : v; }

// Adres: ?t=<test> hangi test · ?k=<kısa etiket> kime gönderildi (sayfada basılmaz; adres çubuğundan silinir,
// bağlantı başkasına iletilirse etiket onunla gitmesin)
var q = new URLSearchParams(location.search);
var slug = (q.get('t') || VARSAYILAN || '').trim().toLowerCase();
var test = null;
TESTLER.forEach(function(t){ if (t.slug === slug) test = t; });
var kHam = (q.get('k') || '').trim().toLowerCase();
var k = /^[a-z0-9][a-z0-9-]{0,23}$/.test(kHam) ? kHam : '';
if (k) yaz(ss, 'insider-k-' + slug, k); else k = oku(ss, 'insider-k-' + slug) || '';
if (q.has('k') && window.history && history.replaceState) {
  q.delete('k'); var qs = q.toString();
  history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
}

var durum = { rol: '', sira: '', secim: '', secimDil: '', duzen: '', tGoster: 0, sure: 0, cip: [], acikCip: '',
  kaydedildi: false, mesgul: false };

function metinleriUygula(){
  document.documentElement.lang = dil;
  $$('[data-i18n]').forEach(function(x){ var c = M[x.getAttribute('data-i18n')]; if (c) x.textContent = c[dil === 'en' ? 1 : 0]; });
  $$('[data-i18n-ph]').forEach(function(x){ var c = M[x.getAttribute('data-i18n-ph')]; if (c) x.setAttribute('placeholder', c[dil === 'en' ? 1 : 0]); });
  $$('[data-i18n-aria]').forEach(function(x){ var c = M[x.getAttribute('data-i18n-aria')]; if (c) x.setAttribute('aria-label', c[dil === 'en' ? 1 : 0]); });
  $$('[data-dil]').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-dil') === dil ? 'true' : 'false'); });
  document.title = m('title');
  if (test && !test.hazirlaniyor) {
    $('[data-giris]').textContent = tm(test, 'giris');
    $('[data-soru]').textContent = tm(test, 'soru');
    kartlariBas();
    if (durum.acikCip) serit(durum.acikCip);
  }
  izBas();
}
$$('[data-dil]').forEach(function(b){
  b.addEventListener('click', function(){ dil = b.getAttribute('data-dil') === 'en' ? 'en' : 'tr'; yaz(ls, 'rc-dil', dil); metinleriUygula(); });
});

// İz: ancak kayıttan SONRA görünür (yöntem seçimden önce anlatılmaz, UavVPv1V)
function izBas(){
  var ul = $('[data-iz]'); if (!ul || !test) return;
  ul.textContent = '';
  (test.iz || []).forEach(function(d, i){
    var li = el('li');
    li.appendChild(el('p', '', dil === 'en' ? d.en : d.tr));
    var b = el('button', 'k-dugme'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
    b.appendChild(el('span', 'k', d.kimlik));
    var soz = el('p', 'soz', d.soz); soz.lang = 'en'; soz.hidden = true; soz.id = 'soz-' + i;
    b.setAttribute('aria-controls', soz.id);
    b.addEventListener('click', function(){ var y = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', y ? 'true' : 'false'); soz.hidden = !y; });
    li.appendChild(b); li.appendChild(soz); ul.appendChild(li);
  });
  (test.turetilen || []).forEach(function(d){
    var li = el('li'); li.appendChild(el('p', '', dil === 'en' ? d.en : d.tr));
    li.appendChild(el('span', 'rozetli', m('turetildi'))); ul.appendChild(li);
  });
}

function sonuGoster(){
  $$('[data-akis]').forEach(function(x){ x.hidden = true; });
  var son = $('.son'); son.hidden = false; son.classList.add('belir');
  try { son.focus({ preventScroll: true }); } catch (_) {}
  kaydir(son);
}

// 1 · Test yok ya da hazırlanıyor: sahte seçenek basılmaz
if (!test || test.hazirlaniyor) {
  $$('[data-akis]').forEach(function(x){ x.hidden = true; });
  var bos = $(test ? '[data-bos="hazir"]' : '[data-bos="yok"]'); if (bos) bos.hidden = false;
  metinleriUygula();
  return;
}
if (test.sinama) $('[data-sinama]').hidden = false;
var TAMAM = 'insider-tamam-' + test.slug + '-' + test.surum;

// 2 · Sıra: ziyaretçi başına rastgele (türetildi: sıra etkisini kesmek için), sekme boyunca sabit
var idler = test.secenekler.map(function(x){ return x.id; });
var sakli = oku(ss, 'insider-sira-' + test.slug) || '';
if (sakli.length === idler.length && sakli.split('').sort().join('') === idler.slice().sort().join('')) {
  durum.sira = sakli;
} else {
  var a = idler.slice();
  for (var j = a.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var g = a[j]; a[j] = a[r]; a[r] = g; }
  durum.sira = a.join('');
  yaz(ss, 'insider-sira-' + test.slug, durum.sira);
}
function secenek(id){ var x = null; test.secenekler.forEach(function(y){ if (y.id === id) x = y; }); return x; }

// 3 · Kartların yüzü (kapalıyken inert: görünmez ve dokunulamaz). Dil değişince yeniden basılır;
// açık çip ve seçim korunur.
function kartlariBas(){
  var yuvalar = $$('.kartcik');
  durum.sira.split('').forEach(function(id, n){
    var x = secenek(id), kart = yuvalar[n]; if (!kart || !x) return;
    kart.setAttribute('data-secenek', id);
    var on = $('.on', kart); on.textContent = ''; on.lang = dil;
    on.setAttribute('aria-label', m('kart') + ' ' + (n + 1));
    on.appendChild(el('span', 'isaret', m('isaret')));
    on.appendChild(el('p', 'govde', liste(tm(x, 'metin')).join(' ')));
    if (x.cip_tr) {
      var cip = tm(x, 'cip'), i = cip.lastIndexOf(' · ');
      var b = el('button', 'cip'); b.type = 'button';
      b.appendChild(el('span', '', cip.slice(0, i))); b.appendChild(el('span', 'ayrac', '·')); b.appendChild(el('code', '', cip.slice(i + 3)));
      b.setAttribute('aria-expanded', durum.acikCip === id ? 'true' : 'false'); b.setAttribute('aria-controls', 'talimat-seridi');
      // Yanlılık kapısı (UavVPv1V · öz-denetim 1. tur C1 · 2. tur D2-1/D2-3 · 3. tur D3-1): talimat hiçbir
      // kartın içinde açılmaz; iki kartın ALTINDA tek bir şeritte açılır. Kart boyu değişmez, hiçbir kartın
      // önerisi örtülmez, iki çip aynı hâli gösterir. Her dokunuş kayda girer (dkgzCY1z).
      b.addEventListener('click', function(){
        if (!durum.kaydedildi && durum.cip.indexOf(id) < 0) durum.cip.push(id);
        serit(durum.acikCip === id ? '' : id);
      });
      on.appendChild(b);
    }
    var alt = liste(tm(x, 'alt'));
    if (alt.length) on.appendChild(el('p', 'alt', alt.join(' ')));
    var sec = el('button', 'pill sec', m('sec')); sec.type = 'button'; sec.hidden = !!durum.secim;
    sec.addEventListener('click', function(){ sec_(id, kart); });
    on.appendChild(sec);
    kart.classList.toggle('secildi', durum.secim === id);
    kart.classList.toggle('secilmedi', !!durum.secim && durum.secim !== id);
    if (!durum.tGoster) { on.inert = true; on.setAttribute('aria-hidden', 'true'); }
  });
}

// Ortak talimat şeridi: içerik dokunulan kartın talimatı (bu testte iki kartta aynı); etiket kimlik + kartın
// YERİ. Ad, yani testin ölçtüğü değişken, şeritte yazılmaz.
// Öz-denetim 4. tur: D4-1 aria-expanded yalnız dokunulan çipte, şerit hangi kartın talimatı olduğunu YERİYLE
// söyler (soldaki/üstteki kart; ad değil) · D4-2 bölge adlı, metin görünür olduktan sonra yazılır (canlı bölge
// okunur) · D4-3 kapanınca yer korunur, sayfa sıçramaz.
var GENIS = window.matchMedia ? matchMedia('(min-width: 700px)') : null;
// Kartın yeri düzenle birlikte yeniden yazılır: telefon çevrilince ya da pencere 700 px eşiğini geçince etiket
// bayatlamaz (öz-denetim 5. tur D5-1).
function yeriYaz(){
  if (!durum.acikCip) return;
  var n = $$('.kartcik').map(function(kk){ return kk.getAttribute('data-secenek'); }).indexOf(durum.acikCip);
  var genis = !!(GENIS && GENIS.matches);
  $('#talimat-seridi [data-talimat-yer]').textContent = m(genis ? (n === 0 ? 'yer_sol' : 'yer_sag') : (n === 0 ? 'yer_ust' : 'yer_alt'));
}
if (GENIS) { try { GENIS.addEventListener('change', yeriYaz); } catch (_) { try { GENIS.addListener(yeriYaz); } catch (__) {} } }
function serit(id){
  var onceki = durum.acikCip;
  durum.acikCip = id;
  var s = $('#talimat-seridi'), x = id ? secenek(id) : null, yuvalar = $$('.kartcik');
  yuvalar.forEach(function(kk){ var c = $('.on .cip', kk); if (c) c.setAttribute('aria-expanded', x && kk.getAttribute('data-secenek') === id ? 'true' : 'false'); });
  $('.sahne').classList.toggle('serit-acik', !!x);
  if (!x) {
    // Odak şeridin içindeyse (kapat düğmesi) ÖNCE şeridi açan çipe döner, sonra şerit gizlenir: odak
    // sayfanın başına düşmez, gizli alt ağaçta odak kalmaz (öz-denetim 5. tur D5-2 · APG disclosure).
    if (s.contains(document.activeElement)) {
      var geri = null;
      yuvalar.forEach(function(kk){ if (kk.getAttribute('data-secenek') === onceki) geri = $('.on .cip', kk); });
      if (geri) { try { geri.focus({ preventScroll: true }); } catch (_) { geri.focus(); } }
    }
    if (!s.hidden) { s.setAttribute('data-kapali', ''); s.setAttribute('aria-hidden', 'true'); }
    return;
  }
  var ilk = s.hidden;
  s.hidden = false; s.removeAttribute('data-kapali'); s.removeAttribute('aria-hidden');
  $('[data-talimat-kimlik]', s).textContent = x.kimlik;
  yeriYaz();
  var mt = $('[data-talimat-metin]', s); mt.lang = dil; mt.textContent = tm(x, 'acilan_talimat');
  if (ilk) { try { s.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'nearest' }); } catch (_) {} }
}
$('[data-talimat-kapat]').addEventListener('click', function(){ serit(''); });
document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && durum.acikCip) serit(''); });

metinleriUygula();
if (oku(ss, TAMAM)) { durum.kaydedildi = true; sonuGoster(); return; }

// 4 · Rol: tek dokunuş → kartlar döner; süre sayacı kartlar açıldığında başlar
$$('[data-rol]').forEach(function(b){
  b.addEventListener('click', function(){
    if (durum.rol) return;
    durum.rol = b.getAttribute('data-rol');
    $$('[data-rol]').forEach(function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); x.disabled = true; });
    $('.rol').classList.add('secildi');
    var soru = $('[data-soru]'); soru.hidden = false; soru.classList.add('belir');
    kaydir($('.sahne'));
    var yuvalar = $$('.kartcik');
    function ac(){
      if (durum.tGoster) return;
      yuvalar.forEach(function(kk){ var on = $('.on', kk); on.inert = false; on.removeAttribute('aria-hidden'); var ar = $('.arka', kk); if (ar) ar.hidden = true; });
      durum.tGoster = performance.now();
    }
    yuvalar.forEach(function(kk){ kk.classList.add('acik'); });
    if (azHareket) { ac(); return; }
    $('.ic', yuvalar[yuvalar.length - 1]).addEventListener('transitionend', ac, { once: true });
    setTimeout(ac, 1400);
  });
});

// 5 · Seçim: ilk seçim kilitlenir (uXtGZH00: "şu an"), süre ms olarak yazılır
function sec_(id, kart){
  if (durum.secim || !durum.tGoster) return;
  durum.sure = Math.min(Math.round(performance.now() - durum.tGoster), EN_UZUN_SURE);
  durum.secim = id; durum.secimDil = dil;
  durum.duzen = (window.matchMedia && matchMedia('(min-width: 700px)').matches) ? 'yan-yana' : 'alt-alta';
  kartlariBas();
  var sr = $('#talimat-seridi'); if (sr.hasAttribute('data-kapali')) { sr.hidden = true; sr.removeAttribute('data-kapali'); }
  var n = $('.neden'); n.hidden = false; n.classList.add('belir');
  kaydir(n);
}

var ta = $('#neden'), sayac = $('[data-sayac]');
ta.addEventListener('input', function(){ sayac.textContent = ta.value.length + '/200'; });

// Gövde = KVKK satırının saydığı liste, fazlası yok (öz-denetim 2. tur D2-2).
function govde(){
  return JSON.stringify({ test: test.slug, secim: durum.secim, sira: durum.sira, sure_ms: durum.sure, rol: durum.rol,
    neden: ta.value.slice(0, 200), k: k, dil: durum.secimDil || dil, duzen: durum.duzen, cip: durum.cip, web: $('.bal').value });
}

// 6 · Kayıt: yalnız sunucu "kaydedildi" derse teşekkür (sessiz başarı yok, Recla/CLAUDE.md §3)
var btn = $('[data-kaydet]'), dur = $('[data-durum]');
function hata(a){
  durum.mesgul = false;
  btn.removeAttribute('aria-busy'); btn.disabled = false;
  btn.setAttribute('data-i18n', 'kaydet'); btn.textContent = m('kaydet');
  dur.setAttribute('data-i18n', a); dur.textContent = m(a);
}
btn.addEventListener('click', function(){
  if (!durum.secim || durum.kaydedildi || durum.mesgul) return;
  durum.mesgul = true;
  btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
  btn.setAttribute('data-i18n', 'kaydediliyor'); btn.textContent = m('kaydediliyor');
  dur.removeAttribute('data-i18n'); dur.textContent = '';
  fetch(UC, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: govde() })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ return { kod: r.status, j: j }; }); })
    .then(function(x){
      if (x.kod === 200 && x.j && x.j.ok === true && !x.j.dropped) {
        durum.kaydedildi = true; durum.mesgul = false;
        yaz(ss, TAMAM, '1');
        sonuGoster();
        return;
      }
      hata(x.kod === 429 ? 'hata_hiz' : 'hata');
    })
    .catch(function(){ hata('hata'); });
});

// Kayıt YALNIZ "Seçimimi kaydet" ile olur. Kaydetmeden ayrılanın seçimi yazılmaz: sayfanın söylediği
// ile yazdığı kayıt aynı kalsın (öz-denetim 1. tur D1; ayrılış kanalı ölçüldü ve kaldırıldı, events #35).
})();"""


def kart_yuzu(x):
    """Kartın yüzü, JS'nin kartlariBas() ile AYNI yapıda (TR). Yalnız yer tutucu: ilk boyamada kartın boyu
    hazır olsun, JS dolunca kayma olmasın (Lighthouse CLS 0,041 ölçüldü, 23 Eyl 02:5x). Yüz kapalı
    (arka yüz görünür, inert + aria-hidden); JS sırayı karıştırıp yeniden basar, seçim öncesi hiçbir şey görünmez."""
    h = '<span class="isaret">' + e(M["isaret"][0]) + '</span>'
    h += '<p class="govde">' + e(" ".join(x["metin_tr"])) + '</p>'
    if x.get("cip_tr"):
        ad, _, kod = x["cip_tr"].rpartition(" · ")
        h += ('<button type="button" class="cip" aria-expanded="false" aria-controls="talimat-seridi"><span>' + e(ad)
              + '</span><span class="ayrac">·</span><code>' + e(kod) + '</code></button>')
    if x.get("alt_tr"):
        h += '<p class="alt">' + e(" ".join(x["alt_tr"])) + '</p>'
    h += '<button type="button" class="pill sec">' + e(M["sec"][0]) + '</button>'
    return h


def sayfa_bas(testler):
    vs = varsayilan(testler)
    vt = [t for t in testler if t["slug"] == vs][0]
    giris0 = vt.get("giris_tr", "")
    arka = '<div class="yuz arka">' + ISARET + '<span class="gizli-metin">%s</span></div>'
    yuzler = [kart_yuzu(x) for x in vt.get("secenekler", [])] or ["", ""]
    kartlar = "".join(
        '<div class="kartcik" data-yuva="%d"><div class="ic">%s<div class="yuz on" role="group" inert aria-hidden="true">%s</div></div></div>'
        % (n, arka % s("arka"), yuzler[n]) for n in range(2))
    rol_dugmeleri = "".join(
        '<button type="button" class="secme" data-rol="%s" aria-pressed="false">%s</button>' % (r, s("rol_" + r))
        for r, _, _ in ROLLER)
    metin_js = {a: [v[0], v[1]] for a, v in M.items()}
    govde = (
        '<main class="sayfa insider">\n'
        # Dil anahtarı landing'deki yerinde (ortak.css .dil, sabit sağ üst); DOM'da main içinde, çünkü landmark
        # dışında kalan içerik axe 'region' ihlali (ölçüldü 23 Eyl 03:5x).
        '<div class="dil" role="group" aria-label="Dil / Language"><button type="button" data-dil="tr" aria-pressed="true">TR</button>'
        '<button type="button" data-dil="en" aria-pressed="false">EN</button></div>\n'
        '<header class="ust">' + ISARET +
        '<div><div class="marka">Recla</div><div class="alt">Strategic Marketing · Reader Claude</div></div></header>\n'
        '<section class="giris">'
        '<p class="rozetli" data-sinama hidden>' + s("sinama") + '</p>'
        + s("h1", "h1") +
        '<p class="gorunen" data-giris data-akis>' + e(giris0) + '</p>'
        '<noscript><p class="durum">' + e(M["js_yok"][0]) + ' ' + e(M["js_yok"][1]) + '</p></noscript>'
        '</section>\n'
        '<section class="rol" data-akis>'
        '<p class="yonerge" id="rol-baslik">' + s("rol_baslik") + '</p>'
        '<div class="rol-secenek" role="group" aria-labelledby="rol-baslik">' + rol_dugmeleri + '</div>'
        '</section>\n'
        '<section class="sahne" data-akis aria-labelledby="soru">'
        '<h2 id="soru" data-soru hidden></h2>'
        '<div class="ikili">' + kartlar + '</div>'
        '<div class="talimat-seridi" id="talimat-seridi" role="region" aria-labelledby="talimat-baslik" aria-live="polite" hidden>'
        '<p class="gozetim" id="talimat-baslik">' + s("talimat_etiket") + ' · <code data-talimat-kimlik></code> · <span data-talimat-yer></span></p>'
        '<p data-talimat-metin></p>'
        '<button type="button" class="kapat" data-talimat-kapat aria-label="' + e(M["kapat"][0]) + '" data-i18n-aria="kapat">×</button>'
        '</div>'
        '</section>\n'
        '<section class="neden" data-akis hidden>'
        '<label for="neden" data-i18n="neden">' + e(M["neden"][0]) + '</label>'
        '<textarea id="neden" maxlength="200" rows="3" autocomplete="off" aria-describedby="neden-ipucu neden-sayac" data-i18n-ph="neden_ph" placeholder="'
        + e(M["neden_ph"][0]) + '"></textarea>'
        '<div class="ipucu">' + s("neden_ipucu", "span", ' id="neden-ipucu"') + '<span id="neden-sayac" data-sayac>0/200</span></div>'
        '<input class="bal" type="text" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">'
        '<button type="button" class="pill" data-kaydet data-i18n="kaydet">' + e(M["kaydet"][0]) + '</button>'
        '<p class="durum" data-durum role="status" aria-live="polite"></p>'
        '<p class="kvkk">' + s("kvkk") + ' <a href="/gizlilik">' + s("gizlilik") + '</a></p>'
        '</section>\n'
        '<section class="son" tabindex="-1" hidden>'
        + s("son_baslik", "h2") +
        '<p class="gorunen">' + s("son_metin") + '</p>'
        '<div class="iz"><p class="gozetim">' + s("iz_baslik") + '</p><p class="ipucu-iz">' + s("iz_ipucu") + '</p><ul data-iz></ul></div>'
        '<p class="kayit">' + s("kayit") + ' <a href="/robots">' + s("robotlar") + '</a></p>'
        '</section>\n'
        '<section class="bos" data-bos="hazir" hidden>' + s("hazir_baslik", "h2") + '<p>' + s("hazir_metin") + '</p></section>\n'
        '<section class="bos" data-bos="yok" hidden>' + s("yok_baslik", "h2") + '<p>' + s("yok_metin") + '</p></section>\n'
        '<footer class="imza"><p>' + s("imza") + ' <a href="/gizlilik">' + s("gizlilik") + '</a></p></footer>\n'
        '</main>\n'
    )
    # og:image BİLEREK YOK: public/og-cover.png eski ürünü gösteriyor (magician denetimi 23 Eyl, P0);
    # bağlantı mesajla gideceği için önizleme yalnız başlık + açıklama taşır. Yeni görsel ayrı fiş.
    kafa = (
        '<!doctype html>\n<html lang="tr" data-varsayilan="' + e(vs) + '"><head>'
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
        '<meta name="robots" content="noindex,nofollow">'
        '<title>' + e(M["title"][0]) + '</title>'
        '<meta name="description" content="' + e(M["desc"][0]) + '">'
        '<meta property="og:type" content="website">'
        '<meta property="og:title" content="' + e(M["title"][0]) + '">'
        '<meta property="og:description" content="' + e(M["desc"][0]) + '">'
        '<meta property="og:locale" content="tr_TR"><meta property="og:locale:alternate" content="en_US">'
        '<meta name="twitter:card" content="summary">'
        '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
        '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
        '<link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
        '<!-- ÜRETİLDİ: python3 tools/kur/kur_insider.py · kaynak tools/kur/insider/*.json · elle düzenleme bir sonraki basımda kaybolur -->\n'
        '<style>\n:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}\n'
        '.gizli-metin{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n'
        + cerceve_css() + SAYFA_CSS + '</style>\n</head><body>\n'
    )
    veri = [sayfa_verisi(t) for t in testler]
    kuyruk = (
        '<script type="application/json" id="insider-testler">' + jsonyaz(veri) + '</script>\n'
        '<script type="application/json" id="insider-metin">' + jsonyaz(metin_js) + '</script>\n'
        '<script>\n' + SAYFA_JS + '\n</script>\n</body></html>\n'
    )
    return kafa + govde + kuyruk


# ── n8n akışı ────────────────────────────────────────────────────────────────
KAPI_JS = r"""// =============================================================================
// KAPI · anahtar + alan + günlük tavan. Buraya kadar hiçbir şey yazılmadı.
// Vercel /api/insider aynı doğrulamayı yapar; burası ikinci hat: n8n adresi bilinse
// bile anahtarsız ya da bozuk istek events tablosuna inmez.
// Anahtarı webhook düğümünün Header Auth credential'ı doğrular ("Recla Teşhis Webhook
// Header Auth", x-recla-secret). Anahtar DEĞERİ hiçbir çıktıya yazılmaz.
// Üretici: tools/kur/kur_insider.py (elle düzenleme bir sonraki basımda kaybolur).
// =============================================================================
const GUNLUK_TAVAN = @@TAVAN@@;   // [TÜRETİLDİ] e-posta kotasını selden korur; ders sayı vermiyor
const w = $json || {};
const h = w.headers || {};
const b = (w.body && typeof w.body === 'object' && !Array.isArray(w.body)) ? w.body : {};
function red(reason, code) { return [{ json: { ok: false, reason, code } }]; }
function metin(v, n) { return String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }

if (!metin(h['x-recla-secret'], 200)) return red('unauthorized', 401);

const test = metin(b.test, 40);
const secim = metin(b.secim, 2);
const sira = metin(b.sol_sag_sirasi, 8);
const sure = Number(b.sure_ms);
const rol = metin(b.rol, 12);
const neden = metin(b.neden, 200);
const k = metin(b.k, 24);
const oz = (b.oturum_ozeti && typeof b.oturum_ozeti === 'object' && !Array.isArray(b.oturum_ozeti)) ? b.oturum_ozeti : null;
if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(test)) return red('validation', 400);
if (!/^[A-Z]$/.test(secim)) return red('validation', 400);
if (!/^[A-Z]{2}$/.test(sira) || sira[0] === sira[1] || sira.indexOf(secim) < 0) return red('validation', 400);
if (!Number.isFinite(sure) || sure < 0 || sure > 86400000) return red('validation', 400);
if (['isletme', 'kurum', 'diger'].indexOf(rol) < 0) return red('validation', 400);
if (k && !/^[a-z0-9][a-z0-9-]{0,23}$/.test(k)) return red('validation', 400);
if (!oz) return red('validation', 400);
const oturum_ozeti = {
  dil: oz.dil === 'en' ? 'en' : 'tr',
  duzen: ['yan-yana', 'alt-alta'].indexOf(oz.duzen) >= 0 ? oz.duzen : 'bilinmiyor',
  cip_acilan: Array.isArray(oz.cip_acilan) ? oz.cip_acilan.map((x) => metin(x, 2)).filter((x, i, a) => /^[A-Z]$/.test(x) && sira.indexOf(x) >= 0 && a.indexOf(x) === i) : [],
};

// Günlük tavan: akışın kalıcı static data'sında (isletme-tanisi kapısıyla aynı kalıp).
const S = $getWorkflowStaticData('global');
const gun = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
if (S.gun !== gun) { S.gun = gun; S.toplam = 0; }
if (typeof S.toplam !== 'number') S.toplam = 0;
if (S.toplam >= GUNLUK_TAVAN) return red('rate_total', 429);
S.toplam = S.toplam + 1;

const meta = (b.meta && typeof b.meta === 'object') ? b.meta : {};
// Fişin alanları: test · secim · sol_sag_sirasi · sure_ms · rol · neden · k · oturum_ozeti (+ iz alanları)
const payload = {
  workflow: 'insider-test',
  test, test_surum: Number(b.test_surum) || null, sinama: b.sinama === true,
  secim, secim_ad: metin(b.secim_ad, 60),
  sol_sag_sirasi: sira, sure_ms: Math.round(sure),
  rol, neden, k, oturum_ozeti,
  submitted_at: metin(meta.submitted_at, 40) || new Date().toISOString(),
};
return [{ json: { ok: true, payload } }];
"""

OLAY_SQL = """-- TEK SORGU, HER ZAMAN 1 SATIR: events'e insider.yanit satırı + bildirim için gönderen adresi.
-- ŞEMA DEĞİŞİKLİĞİ YOK: mevcut events tablosu ve 0048 log_event() kullanılır.
-- owner: teşhis formuyla aynı seçim (owners.business_name = 'Recla', en eski). Yoksa owner_id NULL
-- kalır; satır yine yazılır (platform düzeyi olay).
-- $1 payload (jsonb)
with o as (
  select id as owner_id, nullif(meta->>'active_system_id', '') as system_id
    from owners
   where business_name = 'Recla'
   order by created_at
   limit 1
),
a as (
  select sa.alias, sa.domain
    from o join system_aliases sa on sa.owner_id = o.owner_id and sa.system_id = coalesce(o.system_id, '')
   limit 1
)
select log_event((select owner_id from o), 'insider.yanit', null, $1::jsonb, 'system', 'info') as event_id,
       (select owner_id from o)                          as owner_id,
       coalesce((select alias from a), 'sistem')         as alias,
       coalesce((select domain from a), 'send.recla.app') as domain;"""

BILDIRIM_JS = r"""// =============================================================================
// Satır yazıldı mı? + hello@ bildirimi. Satır yoksa BU DÜĞÜM HATA VERİR: sayfa
// sessizce "kaydedildi" demez; Vercel ucu 502 döner (Recla/CLAUDE.md §3).
// =============================================================================
const g = $('Kapı: anahtar + alan + günlük tavan').first().json.payload;
const d = $json;
if (!d || !d.event_id) {
  throw new Error('INSIDER DURDU: events satırı yazılmadı (log_event boş döndü). Test: ' + g.test);
}
const o = g.oturum_ozeti || {};
const ROL = { isletme: 'İşletme sahibi', kurum: 'Kurum yöneticisi', diger: 'Diğer' };
const sn = (g.sure_ms / 1000).toFixed(1).replace('.', ',');
const simdi = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
const bildirim_payload = {
  from: 'Recla Insider <' + d.alias + '@' + d.domain + '>',
  to: ['@@ADRES@@'],
  subject: 'Insider yanıtı · ' + g.test + ' · ' + g.secim,
  text: [
    (g.sinama ? 'SINAMA SATIRI (kurgusal test, karara girmez)\n' : '')
      + 'Seçim: ' + g.secim + (g.secim_ad ? ' · ' + g.secim_ad : ''),
    'Test: ' + g.test + (g.test_surum ? ' (sürüm ' + g.test_surum + ')' : ''),
    'Sıra: solda/üstte ' + g.sol_sag_sirasi[0] + ' · sağda/altta ' + g.sol_sag_sirasi[1] + ' · düzen ' + o.duzen,
    'Seçime kadar: ' + sn + ' sn (' + g.sure_ms + ' ms)',
    'Rol: ' + (ROL[g.rol] || g.rol),
    'Neden: ' + (g.neden ? '"' + g.neden + '"' : '(boş)'),
    'Açılan çip: ' + ((o.cip_acilan || []).length ? o.cip_acilan.join(', ') : 'yok'),
    'Kime gönderildi (k): ' + (g.k || '(etiket yok)'),
    'Dil: ' + o.dil + (o.dil === 'en' ? ' (EN cevabı ayrı sayılır, TR kararına karışmaz)' : ''),
    'Kayıt: events #' + d.event_id + ' · type insider.yanit · ' + simdi,
    '',
    'Sonuç ziyaretçiye gösterilmedi (yanlılık kontrolü). Karar kuralı testin kaynağında: tools/kur/insider/' + g.test + '.json',
  ].join('\n'),
};
return [{ json: { event_id: Number(d.event_id), owner_id: d.owner_id || '', test: g.test, secim: g.secim, bildirim_payload } }];
"""

OZET_JS = r"""// Sonuç özeti: Resend cevabından bildirim durumu. Bildirim düşse de satır YAZILMIŞTIR;
// ziyaretçiye "kaydedildi" denir, düşen bildirim events'e ayrıca 'warn' olarak iz bırakır.
const m = $('Bildirim metni').first().json;
const r = $json || {};
const notify = r.id
  ? { sent: true, provider_id: r.id }
  : { sent: false, reason: String(r.message || r.name || r.error || 'resend_error').slice(0, 200) };
return [{ json: {
  yanit: { ok: true, event_id: m.event_id, notify },
  owner_id: m.owner_id, notify_sent: notify.sent,
  uyari: JSON.stringify({ workflow: 'insider-test', event_id: m.event_id, test: m.test, secim: m.secim, notify }),
} }];
"""

UYARI_SQL = """-- Bildirim düştüyse iz: events'e 'insider.bildirim_dustu' (severity warn). Düşmediyse satır YAZILMAZ.
-- Her durumda tam 1 satır döner (0 satır dönen Postgres düğümü ardındaki düğümü çalıştırmaz).
-- $1 bildirim gitti mi (bool) · $2 owner_id ('' = yok) · $3 iz (jsonb)
select case when $1::boolean then null::bigint
            else log_event(nullif($2::text, '')::uuid, 'insider.bildirim_dustu', null, $3::jsonb, 'system', 'warn')
       end as uyari_id;"""

NOT = """## insider-test · nasıl doğrulanır

Zincir: `recla.app/insider-test` → `/api/insider` (Vercel) → **bu akış** → Supabase `events` (type `insider.yanit`) + hello@recla.app bildirimi (Resend).
Üretici: `python3 tools/kur/kur_insider.py` (elle düzenleme bir sonraki basımda kaybolur; `--kontrol` farkı yakalar).

**Credential (n8n), üçü de mevcut, yeni sır YOK:**
· webhook → Header Auth "Recla Teşhis Webhook Header Auth" (x-recla-secret = Vercel `TESHIS_WEBHOOK_SECRET`)
· Postgres → "Recla Supabase Postgres"
· Resend → Header Auth "Recla Resend API" (allowedDomains api.resend.com)

**Şema değişikliği yok:** mevcut `events` + `log_event()` (0048).
**Sessiz başarı yok:** satır yazılmazsa "Bildirim metni" hata verir → uç 502. Bildirim düşerse satır kalır, `insider.bildirim_dustu` (warn) iz bırakır.
**Sınama satırları:** `payload->>'k' = 'sinama'` ve `payload->>'sinama' = 'true'` (silinmez, ayırt edilir).
**IP yok:** payload'da IP de IP özeti de yok; `oturum_ozeti` yalnız davranış (dil · düzen · dokunulan çip); sayfanın KVKK satırı bu listeyi birebir sayar.

Say: `select count(*) from events where type='insider.yanit' and payload->>'k'='sinama';`"""


def akis_bas():
    kapi = KAPI_JS.replace("@@TAVAN@@", str(GUNLUK_TAVAN))
    bildirim = BILDIRIM_JS.replace("@@ADRES@@", BILDIRIM_ADRESI)
    pg = {"postgres": {"id": "recla-postgres", "name": "Recla Supabase Postgres"}}
    dugumler = [
        {"parameters": {"content": NOT, "height": 540, "width": 640}, "id": "not", "name": "NASIL DOĞRULANIR",
         "type": "n8n-nodes-base.stickyNote", "typeVersion": 1, "position": [-40, -620]},
        {"parameters": {"httpMethod": "POST", "path": WEBHOOK_YOLU, "authentication": "headerAuth",
                        "responseMode": "responseNode", "options": {}},
         "id": "webhook-insider", "name": "Webhook POST /insider-test", "type": "n8n-nodes-base.webhook",
         "typeVersion": 2, "position": [200, 300], "webhookId": WEBHOOK_YOLU,
         "credentials": {"httpHeaderAuth": {"id": "recla-teshis-header-auth", "name": "Recla Teşhis Webhook Header Auth"}}},
        {"parameters": {"jsCode": kapi}, "id": "kapi", "name": "Kapı: anahtar + alan + günlük tavan",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [420, 300]},
        {"parameters": {"conditions": {"boolean": [{"value1": "={{ $json.ok }}", "value2": True}]}},
         "id": "gecerli-mi", "name": "Geçerli mi?", "type": "n8n-nodes-base.if", "typeVersion": 1, "position": [640, 300]},
        # 22 Eyl 16:30 dersi (01-DURUM): responseCode üst düzeyde YOK SAYILIYOR, options altında olmalı.
        {"parameters": {"respondWith": "json", "responseBody": "={{ JSON.stringify({ ok: false, reason: $json.reason }) }}",
                        "options": {"responseCode": "={{ $json.code || 400 }}"}},
         "id": "respond-red", "name": "Respond: reddedildi", "type": "n8n-nodes-base.respondToWebhook",
         "typeVersion": 1, "position": [860, 520]},
        {"parameters": {"operation": "executeQuery", "query": OLAY_SQL,
                        "options": {"queryReplacement": "={{ [ JSON.stringify($json.payload) ] }}"}},
         "id": "olay-yaz", "name": "events: insider.yanit", "type": "n8n-nodes-base.postgres",
         "typeVersion": 2.4, "position": [860, 300], "credentials": pg},
        {"parameters": {"jsCode": bildirim}, "id": "bildirim-metni", "name": "Bildirim metni",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1080, 300]},
        # Bildirim düşünce satır zaten yazılmıştır; akış hata verip ziyaretçiye "kaydedilemedi" yazdırmasın
        # → onError: continueRegularOutput. Bildirim durumu yanıtta ve events'te (warn).
        {"parameters": {"method": "POST", "url": "https://api.resend.com/emails", "sendHeaders": True,
                        "headerParameters": {"parameters": [{"name": "Content-Type", "value": "application/json"}]},
                        "sendBody": True, "specifyBody": "json",
                        "jsonBody": "={{ JSON.stringify($json.bildirim_payload) }}",
                        "options": {"timeout": 15000, "response": {"response": {"neverError": True}}},
                        "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth"},
         "id": "bildirim", "name": "hello@ bildirimi (Resend)", "type": "n8n-nodes-base.httpRequest",
         "typeVersion": 4.2, "position": [1300, 300], "onError": "continueRegularOutput",
         "credentials": {"httpHeaderAuth": {"id": "recla-resend-api", "name": "Recla Resend API"}}},
        {"parameters": {"jsCode": OZET_JS}, "id": "ozet", "name": "Sonuç özeti",
         "type": "n8n-nodes-base.code", "typeVersion": 2, "position": [1520, 300]},
        {"parameters": {"operation": "executeQuery", "query": UYARI_SQL,
                        "options": {"queryReplacement": "={{ [ $json.notify_sent === true, $json.owner_id || '', $json.uyari ] }}"}},
         "id": "uyari", "name": "Bildirim düştüyse iz", "type": "n8n-nodes-base.postgres",
         "typeVersion": 2.4, "position": [1740, 300], "credentials": pg},
        {"parameters": {"respondWith": "json", "responseBody": "={{ JSON.stringify($('Sonuç özeti').first().json.yanit) }}",
                        "options": {"responseCode": 200}},
         "id": "respond-ok", "name": "Respond OK", "type": "n8n-nodes-base.respondToWebhook",
         "typeVersion": 1, "position": [1960, 300]},
    ]

    def bag(hedef):
        return {"main": [[{"node": hedef, "type": "main", "index": 0}]]}
    baglar = {
        "Webhook POST /insider-test": bag("Kapı: anahtar + alan + günlük tavan"),
        "Kapı: anahtar + alan + günlük tavan": bag("Geçerli mi?"),
        "Geçerli mi?": {"main": [[{"node": "events: insider.yanit", "type": "main", "index": 0}],
                                 [{"node": "Respond: reddedildi", "type": "main", "index": 0}]]},
        "events: insider.yanit": bag("Bildirim metni"),
        "Bildirim metni": bag("hello@ bildirimi (Resend)"),
        "hello@ bildirimi (Resend)": bag("Sonuç özeti"),
        "Sonuç özeti": bag("Bildirim düştüyse iz"),
        "Bildirim düştüyse iz": bag("Respond OK"),
    }
    akis = {
        "name": AKIS_ADI,
        "description": "recla.app/insider-test: iki seçenekli çevrimiçi insider incelemesi. Vercel /api/insider → bu webhook → "
                       "events (insider.yanit) + hello@recla.app bildirimi. Üretici tools/kur/kur_insider.py.",
        "nodes": dugumler,
        "connections": baglar,
        "settings": {"executionOrder": "v1", "saveManualExecutions": True},
        "tags": [],
        "active": False,
    }
    return json.dumps(akis, ensure_ascii=False, indent=2) + "\n"


# ── uç tablosu yaması ─────────────────────────────────────────────────────────
BLOK = re.compile(r"/\*@@TESTLER\*/.*?/\*TESTLER@@\*/", re.S)


def uc_bas(testler):
    kaynak = UC.read_text(encoding="utf-8")
    if len(BLOK.findall(kaynak)) != 1:
        raise KapiDurdu("api/insider.js içinde tek bir /*@@TESTLER*/…/*TESTLER@@*/ bloğu olmalı")
    return BLOK.sub(lambda _m: "/*@@TESTLER*/" + uc_tablosu(testler) + "/*TESTLER@@*/", kaynak)


# ── kapılar ──────────────────────────────────────────────────────────────────
def katla(t):
    """Recla/CLAUDE.md §2: karşılaştırma uzayı. İ I i ı → i, aksan silinir."""
    t = t.replace("İ", "i").replace("I", "i").replace("ı", "i").lower()
    t = unicodedata.normalize("NFKD", t)
    return "".join(c for c in t if not unicodedata.combining(c))


def kelimeler(t):
    return re.findall(r"[^\W\d_]+", katla(t))


YASAK_AD = re.compile(r"(?i)kamp[üu]s|\bTRW\b|The Real World|\bDojo\b|cheatsheet|puzzle|bulmaca|\bCIA\b|profes[öo]r|professor|\bTate\b|Tristan|Andrew")
KISI = re.compile(r"(?i)özgür|ozgur|yusuf|askon|zaim|hocam?\b|\bcarol\b|\bmegan\b|\blinda\b")
FIYAT = re.compile(r"[$€£₺]|\bTL\b|\bUSD\b|fiyat|\bprice")
BIZ_TR = {"biz", "bize", "bizi", "bizim", "bizden", "bizde", "bizimle", "bizce", "bizler"}
BIZ_EN = {"we", "our", "ours", "us"}


def gorunen_metinler(testler):
    """Ziyaretçinin görebileceği her metin: arayüz sözlüğü + testlerin sayfaya basılan alanları.
    Dönüş: (tr, en, soz) · soz = birebir kaynak alıntıları (noktalamaları korunur, 12 §3)."""
    tr, en, soz = [], [], []
    for a, (x, y) in M.items():
        tr.append(x)
        en.append(y)
    for t in testler:
        v = sayfa_verisi(t)
        for alan in ("giris", "soru"):
            if v.get(alan + "_tr"):
                tr.append(v[alan + "_tr"])
                en.append(v[alan + "_en"])
        for x in v.get("secenekler", []):
            for alan in ("metin", "alt"):
                tr.extend(x.get(alan + "_tr", []))
                en.extend(x.get(alan + "_en", []))
            for alan in ("cip", "acilan_talimat"):
                if x.get(alan + "_tr"):
                    tr.append(x[alan + "_tr"])
                    en.append(x[alan + "_en"])
        for d in v["iz"] + v["turetilen"]:
            tr.append(d["tr"])
            en.append(d["en"])
        soz.extend(d["soz"] for d in v["iz"])
    return [x for x in tr if x], [x for x in en if x], soz


def kapilar(html, uc, akis, testler):
    sonuc = {}
    em = html.count("—") + html.lower().count("\\u2014") + html.count("&mdash;")
    em += uc.count("—") + akis.count("—")
    sonuc["em dash"] = em
    tr, en, soz = gorunen_metinler(testler)
    ders = [w for x in tr for w in kelimeler(x) if w.startswith("ders")]
    ders += [w for x in en + soz for w in kelimeler(x) if w.startswith("lesson")]
    sonuc["'ders' / 'lesson' (görünen)"] = len(ders)
    sonuc["kaynak özel adı"] = len(YASAK_AD.findall(html))
    sonuc["kişi adı"] = len(KISI.findall(html))
    biz = [w for x in tr for w in kelimeler(x) if w in BIZ_TR or w.endswith("yoruz") or w.endswith(("acagiz", "ecegiz"))]
    biz += [w for x in en for w in re.findall(r"[a-z']+", x.lower()) if w in BIZ_EN]
    sonuc["'biz' dili"] = len(biz)
    sonuc["fiyat"] = len([x for x in tr + en + soz if FIYAT.search(x)])
    sonuc["h1"] = len(re.findall(r"<h1[\s>]", html))
    sonuc["noindex"] = 1 if '<meta name="robots" content="noindex,nofollow">' in html else 0
    stil = "".join(re.findall(r"<style[^>]*>(.*?)</style>", html, re.S))
    sonuc["CSS '#' satırı"] = len([l for l in stil.split("\n") if re.match(r"\s*#\s", l)])
    sonuc["'@@' yer tutucu"] = html.count("@@") + akis.count("@@")
    sonuc["TR/EN eksik anahtar"] = len([a for a, v in M.items() if len(v) != 2 or not v[0] or not v[1]])
    # Kimlikler: sayfada anılan her kimlik bir kart dosyasına gitmeli (SJ9l98kf: iz uydurulmaz).
    if not KARTLAR.is_dir():
        raise KapiDurdu("kart dizini okunamadı: %s (RECLA_OLCUM_KOK)" % KARTLAR)
    kimlikler = set()
    for t in testler:
        kimlikler.update(d["kimlik"] for d in t["dersler"])
        kimlikler.update(x["kimlik"] for x in t.get("secenekler", []) if x.get("kimlik"))
    kayip = sorted(i for i in kimlikler if not list(KARTLAR.glob("*/%s.md" % i)))
    sonuc["kartı olmayan kimlik"] = len(kayip)

    # Birebir alıntı kartın kendisinde geçmeli (uydurma alıntı yok). Karşılaştırma boşluk/tırnak katlanmış.
    def duz(x):
        return re.sub(r"[\s\"'“”‘’>\\]+", " ", x).strip().lower()
    alintisiz = []
    for t in testler:
        for d in t["dersler"]:
            kart = list(KARTLAR.glob("*/%s.md" % d["kimlik"]))
            if kart and duz(d["soz"]) not in duz(kart[0].read_text(encoding="utf-8")):
                alintisiz.append(d["kimlik"])
    sonuc["kartta bulunmayan alıntı"] = len(alintisiz)
    sonuc["_kimlik_sayisi"] = len(kimlikler)
    beklenen = {"h1": 1, "noindex": 1}
    kotu = [(a, v) for a, v in sonuc.items() if not a.startswith("_") and v != beklenen.get(a, 0)]
    if kotu:
        ek = (" · kayıp kimlik: %s" % kayip) if kayip else ""
        ek += (" · alıntısız: %s" % sorted(set(alintisiz))) if alintisiz else ""
        ek += (" · 'ders': %s" % ders[:5]) if ders else ""
        ek += (" · 'biz': %s" % biz[:5]) if biz else ""
        raise KapiDurdu("KAPI KALDI, hiçbir şey yazılmadı: %s%s" % (kotu, ek))
    return sonuc


# ── sınama (ağsız, node) ──────────────────────────────────────────────────────
SINA_JS = r"""
'use strict';
const assert = require('assert');
const http = require('http');
const path = require('path');
const DEPO = process.argv[2];
const akis = require(path.join(DEPO, 'n8n-workflows', 'insider-test.json'));
const uc = require(path.join(DEPO, 'api', 'insider.js'));
let gecti = 0, kaldi = 0;
async function t(ad, f) {
  try { await f(); gecti++; console.log('  ✓ ' + ad); }
  catch (e) { kaldi++; console.log('  ✗ ' + ad + ' · ' + (e && e.message)); }
}
const iyi = { test: 'sinama', secim: 'A', sira: 'BA', sure_ms: 4200, rol: 'isletme', neden: 'kısa ve net', k: 'sinama',
  dil: 'tr', duzen: 'alt-alta', cip: ['A'] };
function yeni(ek) { return Object.assign({}, iyi, ek || {}); }
function istek(govde, ek) {
  ek = ek || {};
  return { method: ek.method || 'POST', headers: Object.assign({ 'content-type': 'application/json', host: 'recla.app', 'x-forwarded-for': ek.ip || '10.0.0.1', 'user-agent': 'sina' }, ek.headers || {}), body: govde, socket: {} };
}
function cevap() {
  const r = { statusCode: 0, h: {}, govde: '' };
  r.setHeader = (a, b) => { r.h[a.toLowerCase()] = b; };
  r.end = (g) => { r.govde = g; r.j = JSON.parse(g || '{}'); };
  return r;
}
async function sahte(kod, govde, f) {
  const s = http.createServer((q, r) => {
    let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => {
      s.son = { h: q.headers, b: JSON.parse(b || '{}') };
      r.statusCode = kod; r.setHeader('content-type', 'application/json'); r.end(typeof govde === 'string' ? govde : JSON.stringify(govde));
    });
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:' + s.address().port + '/webhook/insider-test';
  try { await f(s); } finally { s.close(); }
}
function dugum(ad) { const n = akis.nodes.find((x) => x.name === ad); assert(n, 'düğüm yok: ' + ad); return n; }
function kodKos(ad, girdi, onceki) {
  const kod = dugum(ad).parameters.jsCode;
  const S = girdi.S || {};
  const f = new Function('$json', '$getWorkflowStaticData', '$', kod);
  return f(girdi.json, () => S, (n) => ({ first: () => ({ json: onceki[n] }) }));
}
const KAPI = 'Kapı: anahtar + alan + günlük tavan';

(async () => {
  console.log('uç · doğrulama');
  await t('geçerli gövde kabul', () => { const d = uc.dogrula(iyi); assert.strictEqual(d.ok, true); assert.strictEqual(d.veri.secim_ad, 'kurgusal kart A'); assert.strictEqual(d.veri.sinama, true); });
  await t('fişin alanları tam: test · secim · sol_sag_sirasi · sure_ms · rol · neden · k · oturum_ozeti', () => {
    const v = uc.dogrula(iyi).veri;
    ['test', 'secim', 'sol_sag_sirasi', 'sure_ms', 'rol', 'neden', 'k', 'oturum_ozeti'].forEach((a) => assert(a in v, a));
    assert.deepStrictEqual(Object.keys(v.oturum_ozeti).sort(), ['cip_acilan', 'dil', 'duzen']);
  });
  await t('bilinmeyen test 400', () => assert.strictEqual(uc.dogrula(yeni({ test: 'yok' })).ok, false));
  await t('bilinmeyen seçim', () => assert.strictEqual(uc.dogrula(yeni({ secim: 'C' })).ok, false));
  await t('bozuk sıra', () => assert.strictEqual(uc.dogrula(yeni({ sira: 'AA' })).ok, false));
  await t('eksi süre', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: -1 })).ok, false));
  await t('bir günü aşan süre', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: 86400001 })).ok, false));
  await t('açık kalmış sekme (2 saat) kabul', () => assert.strictEqual(uc.dogrula(yeni({ sure_ms: 7200000 })).ok, true));
  await t('bilinmeyen rol', () => assert.strictEqual(uc.dogrula(yeni({ rol: 'patron' })).ok, false));
  await t('neden 200 karaktere kesilir', () => assert.strictEqual(uc.dogrula(yeni({ neden: 'a'.repeat(300) })).veri.neden.length, 200));
  await t('neden 400+ karakter reddedilir', () => assert.strictEqual(uc.dogrula(yeni({ neden: 'a'.repeat(401) })).ok, false));
  await t('bozuk k atılır, seçim reddedilmez', () => { const d = uc.dogrula(yeni({ k: 'Ali Veli!' })); assert.strictEqual(d.ok, true); assert.strictEqual(d.veri.k, ''); });
  await t('e-posta ve telefon silinir', () => { const s = uc.kisiselVeriSil('bana ali@ornek.com ya da 0535 207 26 06'); assert(!/ornek|0535/.test(s), s); });
  await t('yayındaki testler uç tablosunda', () => assert.deepStrictEqual(Object.keys(uc.TESTLER).sort(), ['mekanizma-adi', 'sinama']));
  await t('mekanizma-adi v2 harfleri: A = kaynak izi · B = usta talimatı', () => { const s = uc.TESTLER['mekanizma-adi']; assert.strictEqual(s.surum, 2); assert.strictEqual(s.secenekler.A, 'kaynak izi'); assert.strictEqual(s.secenekler.B, 'usta talimatı'); });
  await t('çip listesi seçeneklerle süzülür', () => assert.deepStrictEqual(uc.dogrula(yeni({ cip: ['A', 'Z', 'A'] })).veri.oturum_ozeti.cip_acilan, ['A']));
  await t('bozuk düzen düşer; sayfanın saymadığı alanlar (yanıt no, önceki, kanal) kayda girmez', () => { const o = uc.dogrula(yeni({ duzen: 'yamuk', yanit_no: 'abcdef012345', onceki: 3, kanal: 'ayrilis' })).veri.oturum_ozeti; assert.strictEqual(o.duzen, 'bilinmiyor'); assert.deepStrictEqual(Object.keys(o).sort(), ['cip_acilan', 'dil', 'duzen']); });

  console.log('uç · istek');
  process.env.TESHIS_WEBHOOK_SECRET = 'sina-anahtari';
  await t('GET 405', async () => { const r = cevap(); await uc(istek(iyi, { method: 'GET' }), r); assert.strictEqual(r.statusCode, 405); });
  await t('içerik tipi 415', async () => { const r = cevap(); await uc(istek(iyi, { headers: { 'content-type': 'text/plain' } }), r); assert.strictEqual(r.statusCode, 415); });
  await t('yabancı origin 403', async () => { const r = cevap(); await uc(istek(iyi, { headers: { origin: 'https://kotu.example' } }), r); assert.strictEqual(r.statusCode, 403); });
  await t('bozuk JSON 400', async () => { const r = cevap(); await uc(istek('{bozuk', { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 400); });
  await t('Vercel gövde ayrıştırıcısı fırlatırsa 400 body', async () => { const q = istek(iyi, { ip: '10.0.0.2' }); Object.defineProperty(q, 'body', { get() { throw new Error('Invalid JSON'); } }); const r = cevap(); await uc(q, r); assert.strictEqual(r.statusCode, 400); assert.strictEqual(r.j.reason, 'body'); });
  await t('boş gövde 400', async () => { const r = cevap(); await uc(istek('', { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 400); });
  await t('4 KB üstü 413', async () => { const r = cevap(); await uc(istek(JSON.stringify(yeni({ x: 'a'.repeat(5000) })), { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 413); });
  await t('alan hatası 400', async () => { const r = cevap(); await uc(istek(yeni({ test: 'yok' }), { ip: '10.0.0.2' }), r); assert.strictEqual(r.statusCode, 400); assert.strictEqual(r.j.reason, 'validation'); });
  await t('bal küpü: iletilmez', async () => { const r = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.0.0.3' }), r); assert.strictEqual(r.j.dropped, true); });
  await t('anahtar yoksa 500 config (sessiz başarı yok)', async () => {
    const eski = process.env.TESHIS_WEBHOOK_SECRET; delete process.env.TESHIS_WEBHOOK_SECRET;
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.4' }), r); process.env.TESHIS_WEBHOOK_SECRET = eski;
    assert.strictEqual(r.statusCode, 500); assert.strictEqual(r.j.reason, 'config');
  });
  await t('n8n ok + event_id → 200; IP ve IP özeti gitmez; sonuç ziyaretçiye gitmez', () => sahte(200, { ok: true, event_id: 7, notify: { sent: true, provider_id: 're_1' } }, async (s) => {
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.5' }), r);
    assert.strictEqual(r.statusCode, 200); assert.strictEqual(r.j.ok, true);
    assert.strictEqual(s.son.h['x-recla-secret'], 'sina-anahtari');
    const g = JSON.stringify(s.son.b);
    assert(!g.includes('10.0.0.5'), 'IP n8n gövdesine sızdı');
    assert(!/ip_hash|ip_ozet/.test(g), 'IP özeti gitmemeli');
    assert.strictEqual(s.son.b.sol_sag_sirasi, 'BA'); assert.strictEqual(s.son.b.k, 'sinama');
    assert.strictEqual(typeof s.son.b.oturum_ozeti, 'object'); assert.deepStrictEqual(s.son.b.oturum_ozeti.cip_acilan, ['A']);
    assert(!('event_id' in r.j) && !('notify' in r.j), 'kayıt no / bildirim ziyaretçiye gitmemeli');
  }));
  await t('n8n 2xx ama boş gövde → 502', () => sahte(200, '', async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.6' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n ok ama event_id yok → 502', () => sahte(200, { ok: true }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.6' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n 500 → 502', () => sahte(500, { message: 'Error in workflow' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.7' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n 404 (akış kapalı) → 502', () => sahte(404, { message: 'not registered' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.7' }), r); assert.strictEqual(r.statusCode, 502); }));
  await t('n8n 429 → 429', () => sahte(429, { ok: false, reason: 'rate_total' }, async () => { const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.8' }), r); assert.strictEqual(r.statusCode, 429); }));
  await t('n8n erişilemez → 502', async () => {
    process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:9/webhook/insider-test';
    const r = cevap(); await uc(istek(iyi, { ip: '10.0.0.9' }), r); assert.strictEqual(r.statusCode, 502);
  });
  await t('bal küpü de hız sayacına girer: 13. bal küpü isteği 429', async () => {
    let son = 0; for (let i = 0; i < 13; i++) { const r = cevap(); await uc(istek(yeni({ web: 'x' }), { ip: '10.8.8.8' }), r); son = r.statusCode; }
    assert.strictEqual(son, 429);
  });
  await t('n8n yükünde sayfa adresi yok (ölü alan kaldırıldı), yalnız submitted_at', () => sahte(200, { ok: true, event_id: 8 }, async (s) => {
    const r = cevap(); await uc(istek(Object.assign(yeni(), { kaynak: 'https://kotu.example/x' }), { ip: '10.0.1.5' }), r);
    assert.deepStrictEqual(Object.keys(s.son.b.meta), ['submitted_at']); assert(!JSON.stringify(s.son.b).includes('kotu.example'));
  }));
  await t('IP hız sınırı: 13. istek 429', async () => {
    process.env.N8N_INSIDER_WEBHOOK_URL = 'http://127.0.0.1:9/x';
    let son = 0; for (let i = 0; i < 13; i++) { const r = cevap(); await uc(istek(iyi, { ip: '10.9.9.9' }), r); son = r.statusCode; }
    assert.strictEqual(son, 429);
  });

  console.log('n8n · kod düğümleri');
  const d0 = uc.dogrula(iyi).veri;
  const yuk = Object.assign({}, d0, { meta: { submitted_at: '2026-09-23T00:00:00Z' } });
  await t('kapı: geçerli → payload fişin alanlarıyla', () => {
    const o = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk } })[0].json;
    assert.strictEqual(o.ok, true);
    assert.deepStrictEqual(Object.keys(o.payload).sort(), ['k', 'neden', 'oturum_ozeti', 'rol', 'secim', 'secim_ad', 'sinama', 'sol_sag_sirasi', 'submitted_at', 'sure_ms', 'test', 'test_surum', 'workflow']);
    assert.strictEqual(o.payload.oturum_ozeti.duzen, 'alt-alta'); assert.strictEqual(o.payload.sinama, true);
  });
  await t('kapı: anahtarsız 401', () => assert.strictEqual(kodKos(KAPI, { json: { headers: {}, body: yuk } })[0].json.code, 401));
  await t('kapı: bozuk seçim 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { secim: 'Z' }) } })[0].json.code, 400));
  await t('kapı: oturum özeti yoksa 400', () => assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { oturum_ozeti: null }) } })[0].json.code, 400));
  await t('kapı: günlük tavan 429', () => { const S = { gun: new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }), toplam: 99999 }; assert.strictEqual(kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk }, S })[0].json.code, 429); });
  const kapiCikti = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: yuk } })[0].json;
  await t('bildirim: konu "Insider yanıtı · <test> · <seçim>" ve alıcı hello@', () => {
    const o = kodKos('Bildirim metni', { json: { event_id: 41, owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: kapiCikti })[0].json;
    assert.strictEqual(o.bildirim_payload.subject, 'Insider yanıtı · sinama · A');
    assert.deepStrictEqual(o.bildirim_payload.to, ['hello@recla.app']);
    assert(/SINAMA/.test(o.bildirim_payload.text) && /events #41/.test(o.bildirim_payload.text) && /solda\/üstte B/.test(o.bildirim_payload.text));
  });
  await t('bildirim: EN cevabı ayrı sayılır notu', () => {
    const en = kodKos(KAPI, { json: { headers: { 'x-recla-secret': 'x' }, body: Object.assign({}, yuk, { oturum_ozeti: Object.assign({}, yuk.oturum_ozeti, { dil: 'en' }) }) } })[0].json;
    const o = kodKos('Bildirim metni', { json: { event_id: 42, owner_id: 'u', alias: 'sistem', domain: 'send.recla.app' } }, { [KAPI]: en })[0].json;
    assert(/ayrı sayılır/.test(o.bildirim_payload.text));
  });
  await t('bildirim: satır yoksa HATA (sessiz başarı yok)', () => assert.throws(() => kodKos('Bildirim metni', { json: { event_id: null } }, { [KAPI]: kapiCikti })));
  await t('özet: Resend id → sent', () => { const o = kodKos('Sonuç özeti', { json: { id: 're_1' } }, { 'Bildirim metni': { event_id: 41, owner_id: 'u', test: 'sinama', secim: 'A' } })[0].json; assert.strictEqual(o.yanit.notify.sent, true); assert.strictEqual(o.yanit.ok, true); assert.strictEqual(o.yanit.event_id, 41); });
  await t('özet: Resend hatası → sent:false, satır yine ok', () => { const o = kodKos('Sonuç özeti', { json: { message: 'bad' } }, { 'Bildirim metni': { event_id: 41, owner_id: '', test: 'sinama', secim: 'A' } })[0].json; assert.strictEqual(o.yanit.notify.sent, false); assert.strictEqual(o.notify_sent, false); });
  await t('respondToWebhook responseCode options altında (22 Eyl dersi)', () => { akis.nodes.filter((n) => n.type.endsWith('respondToWebhook')).forEach((n) => { assert(!('responseCode' in n.parameters), n.name); assert('responseCode' in n.parameters.options, n.name); }); });
  await t('Resend düğümü onError continueRegularOutput', () => assert.strictEqual(dugum('hello@ bildirimi (Resend)').onError, 'continueRegularOutput'));
  await t('şema değişikliği yok: SQL yalnız log_event çağırır', () => { akis.nodes.filter((n) => n.type.endsWith('postgres')).forEach((n) => { assert(!/\b(create|alter|drop|insert|update|delete)\b/i.test(n.parameters.query.replace(/--.*$/gm, '')), n.name); }); });
  console.log('\nsınama: ' + gecti + ' geçti · ' + kaldi + ' kaldı');
  process.exit(kaldi ? 1 : 0);
})();
"""


# ── tarayıcı kapısı (Playwright, ağsız, file://) ─────────────────────────────
# Öz-denetim 4. tur D4-4: "hiçbir kartın önerisi örtülmez" değişmezi bir kez ölçülmüştü, korunmuyordu.
# Bu kapı onu (ve D4-1 çip durumunu, D4-3 sıçramayı) kilitler; kırmızı örnek kapının gerçekten durdurduğunu sınar.
TARAYICI_JS = r"""
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os');
const KOK = process.env.ROBOT_NODE_KOK || path.join(os.homedir(), '.robot');
let chromium;
try { ({ chromium } = require(path.join(KOK, 'node_modules', 'playwright'))); }
catch (e) { console.log('ATLANDI: Playwright bulunamadı (' + KOK + ')'); process.exit(3); }
const SAYFA = process.argv[2];
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function kos(b, dosya, g) {
  const c = await b.newContext({ viewport: { width: g, height: g < 700 ? 812 : 900 } }); const p = await c.newPage(); const hata = [];
  p.on('pageerror', (e) => hata.push(e.message));
  await p.goto('file://' + dosya + '?t=mekanizma-adi');
  await p.click('[data-rol="kurum"]'); await p.waitForFunction(() => !document.querySelector('.kartcik .on').inert, null, { timeout: 5000 }); await bekle(200);
  const olc = () => p.evaluate(() => {
    const sr = document.querySelector('#talimat-seridi'); const R = sr.getBoundingClientRect();
    const kes = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const T = JSON.parse(document.getElementById('insider-testler').textContent).find((t) => t.slug === 'mekanizma-adi');
    return {
      gorunur: !sr.hidden && getComputedStyle(sr).visibility !== 'hidden',
      kesisim: [...document.querySelectorAll('.kartcik .on .govde')].map((x) => Math.round(kes(x.getBoundingClientRect(), R))),
      boy: [...document.querySelectorAll('.kartcik .on')].map((x) => Math.round(x.getBoundingClientRect().height)),
      acik: [...document.querySelectorAll('.kartcik .on .cip')].map((x) => x.getAttribute('aria-expanded')),
      renk: [...document.querySelectorAll('.kartcik .on .cip')].map((x) => getComputedStyle(x).backgroundColor),
      etiket: sr.querySelector('.gozetim').textContent,
      adlar: T.secenekler.map((x) => [x.cip_tr.split(' · ')[0], x.cip_en.split(' · ')[0]]).flat(),
      y: Math.round(scrollY), h: document.documentElement.scrollHeight,
    };
  });
  const o = await olc();
  await p.click('.kartcik[data-yuva="0"] .on .cip'); await bekle(500); const a = await olc();
  const kusur = [];
  let b2 = a, k = a, donmus = null, odak = null;
  try {
    await p.click('.kartcik[data-yuva="1"] .on .cip', { timeout: 4000 }); await bekle(300); b2 = await olc();
    // D5-1: şerit açıkken 700 px eşiği geçilir (telefon çevrilir); etiket yeni düzeni söylemeli
    await p.setViewportSize({ width: g < 700 ? 900 : 500, height: 700 }); await bekle(300); donmus = await olc();
    await p.setViewportSize({ width: g, height: g < 700 ? 812 : 900 }); await bekle(300); b2 = await olc();
    // D5-2: kapat düğmesine klavyeyle basılınca odak şeridi açan çipe döner
    await p.focus('[data-talimat-kapat]'); await p.keyboard.press('Enter'); await bekle(300); k = await olc();
    odak = await p.evaluate(() => { const a = document.activeElement; return { cip: !!(a && a.classList.contains('cip')), yuva: a && a.closest('.kartcik') ? a.closest('.kartcik').getAttribute('data-yuva') : null, gizliIcinde: !!(a && a.closest('[aria-hidden="true"]')) }; });
  } catch (e) { kusur.push('etkileşim engellendi: ' + String(e.message).split('\n')[0]); }
  await c.close();
  if (!a.gorunur) kusur.push('şerit açılmadı');
  if (a.kesisim.some((v) => v > 0)) kusur.push('şerit bir kartın önerisini örtüyor ' + JSON.stringify(a.kesisim));
  if (JSON.stringify(a.boy) !== JSON.stringify(o.boy)) kusur.push('kart boyu değişti ' + o.boy + ' → ' + a.boy);
  if (JSON.stringify(a.acik) !== '["true","false"]' || JSON.stringify(b2.acik) !== '["false","true"]') kusur.push('çip durumu dokunulan çipi göstermiyor ' + a.acik + ' / ' + b2.acik);
  if (a.renk[0] !== a.renk[1]) kusur.push('açıkken iki çipin rengi farklı');
  if (!a.etiket.includes('O77lZXzD') || a.etiket === b2.etiket) kusur.push('şerit etiketi kimliği ya da kartın yerini söylemiyor');
  if (a.adlar.some((ad) => a.etiket.includes(ad))) kusur.push('şerit etiketi kartın adını (ölçülen değişken) yazıyor');
  if (k.gorunur) kusur.push('kapat düğmesi kapatmadı');
  if (k.y !== b2.y || k.h !== b2.h) kusur.push('kapanınca sayfa sıçradı ' + b2.y + '→' + k.y + ' · ' + b2.h + '→' + k.h);
  if (donmus && donmus.etiket === b2.etiket) kusur.push('düzen değişince şerit etiketi bayatladı: "' + donmus.etiket + '"');
  if (odak && (!odak.cip || odak.yuva !== '1' || odak.gizliIcinde)) kusur.push('kapatınca odak şeridi açan çipe dönmedi ' + JSON.stringify(odak));
  if (hata.length) kusur.push('sayfa hatası ' + hata.join(' | '));
  return { g, kusur, acik: a.acik, kesisim: a.kesisim, etiket: [a.etiket, b2.etiket, donmus ? donmus.etiket : '-'], odak };
}
(async () => {
  const b = await chromium.launch();
  const sonuc = [];
  for (const g of [375, 1280]) sonuc.push(await kos(b, SAYFA, g));
  // Kırmızı örnekler: her biri kapının bir sınamasını tek bir bozulmayla dener; kapı hepsini DURDURMALI.
  const kaynak = fs.readFileSync(SAYFA, 'utf8');
  const KIRMIZI = [
    ['şerit kartların üstünde (tek CSS satırı)', (h) => h.replace('</style>', '.talimat-seridi{position:fixed!important;inset:0!important;margin:0!important}</style>'), 'şerit bir kartın önerisini örtüyor'],
    ['düzen dinleyicisi sökülmüş', (h) => h.replace("GENIS.addEventListener('change', yeriYaz)", "GENIS.addEventListener('sokuldu', yeriYaz)"), 'düzen değişince şerit etiketi bayatladı'],
    ['odak iadesi sökülmüş', (h) => h.replace('if (geri) { try { geri.focus(', 'if (false) { try { geri.focus('), 'kapatınca odak şeridi açan çipe dönmedi'],
  ];
  const kirmizilar = [];
  for (const [ad, boz, beklenen] of KIRMIZI) {
    const bozuk = boz(kaynak);
    if (bozuk === kaynak) { kirmizilar.push({ ad, durdu: false, not: 'bozulma uygulanamadı (kaynak değişmiş)' }); continue; }
    const dosya = path.join(os.tmpdir(), 'insider-kirmizi-' + process.pid + '-' + kirmizilar.length + '.html');
    fs.writeFileSync(dosya, bozuk);
    const kr = await kos(b, dosya, 375); fs.unlinkSync(dosya);
    kirmizilar.push({ ad, durdu: kr.kusur.some((m) => m.startsWith(beklenen)) });
  }
  await b.close();
  let kaldi = 0;
  for (const x of sonuc) { console.log((x.kusur.length ? '  ✗ ' : '  ✓ ') + x.g + ' px · çip ' + x.acik + ' · kesişim ' + x.kesisim + ' · etiket "' + x.etiket[0] + '" / "' + x.etiket[1] + '" / döndürülünce "' + x.etiket[2] + '" · kapanınca odak ' + JSON.stringify(x.odak) + (x.kusur.length ? ' · ' + x.kusur.join(' · ') : '')); kaldi += x.kusur.length ? 1 : 0; }
  for (const x of kirmizilar) console.log((x.durdu ? '  ✓ ' : '  ✗ ') + 'kırmızı örnek (' + x.ad + ') ' + (x.durdu ? 'kapıyı durdurdu' : 'kapıdan GEÇTİ, kapı kör' + (x.not ? ' · ' + x.not : '')));
  const krDurdu = kirmizilar.every((x) => x.durdu);
  console.log('\ntarayıcı kapısı: ' + (kaldi || !krDurdu ? 'KALDI' : 'GEÇTİ'));
  process.exit(kaldi || !krDurdu ? 1 : 0);
})().catch((e) => { console.log('HATA ' + e.message); process.exit(1); });
"""


def tarayici():
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "tarayici.js"
        p.write_text(TARAYICI_JS, encoding="utf-8")
        env = dict(os.environ)
        env.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(pathlib.Path.home() / "Library" / "Caches" / "ms-playwright"))
        r = subprocess.run(["node", str(p), str(SAYFA)], capture_output=True, text=True, timeout=300, env=env)
    print(r.stdout.rstrip())
    if r.returncode not in (0, 3):
        print(r.stderr[-1500:])
    return r.returncode


def sina():
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "sina.js"
        p.write_text(SINA_JS, encoding="utf-8")
        r = subprocess.run(["node", str(p), str(DEPO)], capture_output=True, text=True, timeout=180)
    print(r.stdout.rstrip())
    if r.returncode != 0:
        print(r.stderr[-2000:])
    return r.returncode


def main():
    arg = sys.argv[1:]
    testler = testleri_oku()
    html = sayfa_bas(testler)
    uc = uc_bas(testler)
    akis = akis_bas()
    sonuc = kapilar(html, uc, akis, testler)
    if "--kontrol" in arg:
        fark = [str(p.relative_to(DEPO)) for p, yeni in ((SAYFA, html), (UC, uc), (AKIS, akis))
                if not p.exists() or p.read_text(encoding="utf-8") != yeni]
        if fark:
            print("FARK: basılan dosya kaynakla aynı değil: %s · `python3 tools/kur/kur_insider.py` ile yeniden bas" % fark)
            return 1
        print("kontrol: 3 çıktı kaynakla aynı · kapılar: %s" % json.dumps(sonuc, ensure_ascii=False))
        # Sayfanın geometri/durum kapısı da kontrolün parçası (öz-denetim 5. tur: elle çağrılan kapı unutulur).
        # Playwright yoksa atlanır ve bu açıkça yazılır; varsa kalırsa kontrol de kalır.
        t = tarayici()
        if t == 3:
            # Kapının cevabı çıkış kodudur: ölçülmeyen değişmez için yeşil yakılmaz (öz-denetim 6. tur D6-1).
            print("ÖLÇÜLMEDİ: tarayıcı kapısı bu makinede koşamadı (Playwright yok) → kontrol KALDI")
        return t
    if "--sina" in arg:
        return sina()
    if "--tarayici" in arg:
        return tarayici()
    SAYFA.write_text(html, encoding="utf-8")
    UC.write_text(uc, encoding="utf-8")
    AKIS.write_text(akis, encoding="utf-8")
    print("basıldı: insider-test.html (%d bayt) · api/insider.js TESTLER · n8n-workflows/insider-test.json"
          % len(html.encode("utf-8")))
    print("varsayılan test: %s · testler: %s" % (varsayilan(testler), [t["slug"] for t in testler]))
    print("kapılar: %s" % json.dumps(sonuc, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
