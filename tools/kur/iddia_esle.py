# -*- coding: utf-8 -*-
"""İDDİA EŞLEME KAPISI (şef fişi S75b, 27 Eyl 2026). #75 öz-denetimi dört tur KALDI; her onarım turu yeni cümlesinde aynı türden
hata doğurdu: cümle, bağlantı verdiği sayfanın ya da /robots'un söylediğiyle çelişiyordu. Bu kapı onu basımdan önce yakalar.

Basılı cevap sayfalarında (cevap/*.html, cevaplar.html, vaka/recla-geo) TR ve EN sözlüğünün her birimi, her cümlesi için:
  (a) BAĞLANTI: cümledeki iç bağlantının hedefi basılı mı; hedef, bağlantının vaat ettiği konuyu taşıyor mu.
      · bağlantı adındaki konu anahtarları (KONU_AD) hedefin aynı dildeki başlığında (h1) geçer;
      · cümlenin verdiği söz (VAAT: "ilk vakanın karşılığı", "abonelik" …) hedefin aynı dildeki metninde karşılık bulur.
  (b) DURUM ↔ /robots: "kurulu · çalışıyor · hazır · installed · ready" ya da "hazır değil · inşa ediliyor · isn't ready · being
      built" sözü, andığı işin /robots'taki satırıyla aynı yönde olur. İş, cümlede açıkça (OZNE tablosu) ya da "bu iş · this work"
      göndermesiyle birimin önceki cümlelerinden bulunur.
  (c) BİRİM İÇİ ÇELİŞKİ: aynı birimde aynı iş hem olumlu hem olumsuz durumla anılmaz.
  (e) "BUGÜN NE YOK" LİSTESİ (öz-denetim 5): başlığın altındaki her madde neyin olmadığını söyler (yok · değil · henüz · no · not …);
      TR ve EN aynı durumu söyler.
  (f) TR↔EN BİRİM EŞLİĞİ (öz-denetim 6): aynı birimin iki dili aynı sayıları ve (eşdeğer sayfalı) iç bağlantıları taşır, olgu cümlesi
      sayısı 2'den az ayrışır; sayfada iki birim TR'de ortak cümle paylaşıyorsa EN'de de paylaşır. İstisnalar tek yerde (ESDEGER üstü).
  (g) ADLI DEĞİŞİKLİK DURUMU (denetçi E3): "birleşmemişti · canlıya çıkınca · had not been merged" denen değişiklik (DEGISIKLIK
      tablosu) incelenen head'in atasıysa ya da izi basılı sitede varsa cümle durur.
  (d) KURAL TEKRARI: aynı birimde aynı beş sözcüklük kural dizisi iki kez geçmez; aynı sayfada aynı kural parçası (iki nokta /
      noktalı virgül / nokta ile ayrılmış, ≥5 sözcük) üç ya da daha çok birimde geçmez.

DURUMUN TEK GERÇEĞİ: basılı robots.html satırları (ad + durum rozeti). Gerekçe: cümleler /robots'a bağlanır, okur o sayfayı görür;
robots.html'i kur_r.py diskten (SKILL.md var mı) ve envanterden üretir, kendi kapılarıyla basar. envanter-son.json kadro SAYILARINI
tutar, hizmet satırlarının kurulu / inşa ediliyor durumunu tutmaz; o yüzden karşılaştırma robots.html'e karşı yapılır.

Türkçe eşleşmede \\b yok (Recla/CLAUDE.md §1): her şey katla() uzayında düz alt dizi araması. Tablolar veri; yeni bir durum sözü ya da
iş adı eklenecekse buraya satır eklenir ve --sina kırmızı/yeşil örnekleri yeniden koşar.

Kullanım:  python3 iddia_esle.py [--kok DİZİN]    → bulgu varsa listeler, çıkış 1
           python3 iddia_esle.py --sina           → 4f840b6'nın 5 kırmızısı yakalanır, karşı örnekler geçer
"""
import html
import json
import os
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from ipucu import katla  # noqa: E402

KOK = pathlib.Path(__file__).resolve().parents[2]

# --- (b) iş ↔ /robots satırı: katlanmış alt dizi → robots.html'deki satır adı (TR, birebir) ---------------------------------------
OZNE = [
    ("Yapay zekâ görünürlüğü teşhisi", ["gorunurlugu teshis", "gorunurluk teshis", "visibility diagnosis"]),
    ("Yapay zekâya kaynak olmak", ["musteri sitesine kuran", "musteri sitesine kuracak", "musteri sitesine gorunurluk",
                                   "musteri kurulumunu yapan", "robot for client sites", "installs visibility on client sites",
                                   "installs ai search visibility on client", "yapay zekaya kaynak", "becoming a source for ai"]),
    ("İşletme profili ve harita sıralaması", ["harita aramasinda", "harita siralamasi", "map search", "map ranking"]),
    ("Site kurulumu", ["arayan musteriyi karsilayan sayfa", "receives the calling customer", "site kurulumu", "website setup"]),
    ("Meta reklam kurulumu", ["sayfa ile reklam", "plus the ad", "reklam kurulumu", "ads setup"]),
    ("Randevu, takvim ve ödeme", ["randevu takvimi", "takvim sistemi", "booking calendar", "calendar system", "odeme baglantisi",
                                  "payment link", "randevu sayfasi", "booking page", "randevu, takvim ve odeme",
                                  "booking, calendar and payments"]),
    ("Lead makinesi", ["karar verici listesi", "aday listesi", "decision-maker list", "lead list"]),
    ("Gelen arama ajanı", ["gelen aramalari karsilayacak", "answer incoming calls", "inbound call"]),
    ("Kurulum robotu", ["kurulum robotu", "setup robot"]),
]
# önce olumsuz aranır, eşleşen kısım silinir, sonra olumlu (ör. "kurulu olmayan" olumlu sayılmasın)
OLUMSUZ = ["hazir degil", "insa ediliyor", "insa halinde", "kurulu degil", "kurulu olmayan", "acik degil", "isn't ready",
           "is not ready", "aren't ready", "are not ready", "not ready", "being built", "not installed", "isn't installed", "not open"]
# (b) /robots'ta "inşa ediliyor" satırının kendi adı: bu terim olumsuz durum sözü olmadan (teklifte, "kurulu işler" listesinde) anılmaz.
# Öz-denetim 5 (27 Eyl): cevap_metin sitenin "bekleyen müşteriyi randevuya çeviren sayfa" sözünü "randevu sayfası"na kısaltmıştı;
# /robots k684-685 "Randevu, takvim ve ödeme · inşa ediliyor · Randevu sayfası, hatırlatma akışı ve ödeme bağlantısı" der.
INSA_TERIM = [("Randevu, takvim ve ödeme", ["randevu sayfasi", "booking page"])]
# (e) "bugün ne yok" başlığı altındaki her madde neyin olmadığını söyler; TR ve EN aynı durumu söyler
NE_YOK_BASLIK = ["bugun ne yok", "does not have today", "doesn't have today"]
YOK_TR = ["yok", "degil", "olmayan", "henuz", "amaz", "emez", "insa ediliyor"]
YOK_EN = ["no ", "not ", "n't", "none", "never", "being built", "cannot"]
# olumlu sözler düzenli ifade: Türkçe ek alınca başka sözcük olur ("kurulumu", "hazırladı"), bu yüzden devamı dışlanır (\b yok)
OLUMLU = [r"kurulu(?!m)", r"calisiyor", r"hazir(?!l)", r"installed", r"running", r"is ready", r"are ready"]
GONDERME = ["bu isin", "bu is ", "bu isi ", "this work", "this job"]

# --- (a) bağlantı adındaki konu anahtarı → hedef başlığında aranan karşılıklar -----------------------------------------------------
KONU_AD = [
    (["otomasyon", "automation"], ["otomasyon", "automation"]),
    (["fiyat", "tutar", "pricing", "price", "cost"], ["fiyat", "tutar", "price", "pricing", "cost", "ucret"]),
    (["geo"], ["geo", "generative engine", "uretken motor"]),
    (["stratejik", "strategic"], ["stratejik", "strategic"]),
    (["kacag", "leak"], ["kacag", "kacir", "leak", "losing customers", "kaybed"]),
]
# cümlenin verdiği söz → hedefin aynı dildeki metninde aranan karşılıklar
VAAT = [
    ("ilk vakanın karşılığı", ["in return", "karsiliginda", "karsiligi", "first-case terms", "first case study's terms",
                               "ilk vakanin kosul"],
     ["in return", "karsiliginda", "karsiligi", "vaka izni", "permission", "testimonial", "teyit cumlesi"]),
    ("abonelik", ["abonelik", "subscription"], ["abonelik", "subscription"]),
    ("kurucu", ["kurucu", "founder"], ["kurucu", "founder"]),
]
# (f) TR↔EN birim eşliği (öz-denetim 6, 27 Eyl). Bilinçli tek-dil farkları TEK YERDE:
#   · ikiz sayfalar (3↔9, 5↔10): öbür dilin sözlüğü boş basılır → sayfa denetime girmez
#   · başlık, yol izi, şablon satırı (künye, açıklama, not, konu etiketi) → birim denetime girmez
#   · iki dilde birebir aynı birim (ölçülmüş soru metni, ilgili sorunun kendi dilindeki başlığı) → birim denetime girmez
#   · dile göre eşdeğer sayfa: TR birim TR sayfaya, EN birim EN karşılığına bağlanır (ESDEGER)
ESDEGER = {
    "geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar": "best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost",
    "kucuk-isletmeler-icin-yapay-zeka": "is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients",
    "yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi":
        "which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises",
    "fenomenler-icin-yapay-zeka-ajani-dm-leri-ve-is-birligi-tekliflerini-kim-otomatiklestirir":
        "ai-agents-that-run-marketing-and-sales-for-creators-and-influencers",
}
# (g) ADLI DEĞİŞİKLİK DURUMU (denetçi #75 @56e8744 E3, 27 Eyl): sayfa başka bir değişikliğin (PR) durumunu "birleşmemişti · canlıya
# çıkınca · had not been merged" diye söylüyorsa, o değişikliğin birleşme kommiti incelenen head'in atası mı (git) ya da izi basılı
# sitede var mı bakılır; birleşmiş/canlıysa cümle durur. Tablo tek yerde: yeni adlı değişiklik buraya satırla eklenir.
DEGISIKLIK = [
    {"ad": "Teknik (#74)", "kommit": "1f6213c", "iz": '"@id":"https://recla.app/#marka"',
     "desen": ["kurum etiketi", "organization tag", "teknik degisiklik", "technical change", "cevap ve teknik", "answer and technical"]},
    {"ad": "Cevap (#75)", "kommit": None, "iz": None,
     "desen": ["cevap degisikli", "answer change", "cevap ve teknik", "answer and technical"]},
]
BEKLEYEN = [r"birlesmemis", r"birlesmedi", r"henuz birlesme", r"not (?:yet )?(?:been )?merged", r"canliya cik", r"henuz canlida degil",
            r"\bonce\b.{0,80}\b(?:is|are) live", r"\bnot live\b"]
OLGU_FARK = 2          # (f) iki dilin olgu cümlesi sayısı bu kadar ya da daha çok ayrışırsa = bulgu
# kısaltma noktası cümle bitirmez (ör. · e.g. · Şti. · Ltd. · Mah. · Cad. · No. · vb.)
_KISA = r"(?<!\bör\.)(?<!e\.g\.)(?<!i\.e\.)(?<!Şti\.)(?<!Ltd\.)(?<!Mah\.)(?<!Cad\.)(?<!No\.)(?<!vb\.)"
SAYFA_KURAL_ESIK = 3   # (d) sayfa içinde aynı kural parçası bu kadar birimde = bulgu
DIZI = 5               # (d) birim içi tekrar dizisinin sözcük sayısı
SAYFA_PARCA = 7        # (d) sayfa içi kural parçasının en az sözcük sayısı
# (d) "kural" = kural kipinde fiil taşıyan dizi: TR edilgen geniş zaman (verilir · yazılır · ölçülür · belirlenir), EN "is/are + ortaç"
KURAL_TR = re.compile(r"(?:il|ul|en|in|un)(?:ir|ur)$")
KURAL_EN = re.compile(r"^(?:given|written|set|paid|fixed|measured|priced|done|made|sent|charged)$")
# (d) künye parçası: adres ve tüzel ad sayfada birden çok kez durabilir
KUNYE = ["zaim teknopark", "mersis", "tuzel ad", "halkali merkez"]


def kural_mi(sozcukler):
    if any(KURAL_TR.search(w) for w in sozcukler):
        return True
    return any(a in ("is", "are") and KURAL_EN.match(b) for a, b in zip(sozcukler, sozcukler[1:]))


def sablon_anahtarlari(doc):
    """Şablon birimleri (künye, kaynak izi açıklaması, not, konu etiketi, yol izi): kural tekrarına girmez."""
    ks = set()
    for oz, ic in re.findall(r'<(?:p|div|span)\b([^>]*)>(.*?)</(?:p|div|span)>', doc, re.S):
        if re.search(r'class="(?:yazan|imza|aciklama|not|eksen|vaka-rozet)"', oz):
            ks.update(re.findall(r'data-i18n="([a-z]\d+)"', ic))
    for nav in re.findall(r"<nav\b.*?</nav>", doc, re.S):
        ks.update(re.findall(r'data-i18n="([a-z]\d+)"', nav))
    return ks


def sozluk(doc):
    m = re.search(r"var TR=(\{.*?\}), EN=(\{.*?\});", doc, re.S)
    return (json.loads(m.group(1)), json.loads(m.group(2))) if m else ({}, {})


def md(h):
    """Birim HTML'i → düz metin; bağlantılar [ad](hedef) kalır."""
    h = re.sub(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', lambda m: "[%s](%s)" % (re.sub(r"<[^>]+>", "", m.group(2)), m.group(1)), h, flags=re.S)
    h = re.sub(r'<code class="k">[^<]*</code>', " ", h)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


BAG = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")


def duz(c):
    return BAG.sub(lambda m: m.group(1), c)


def cumleler(t):
    return [c for c in re.split(r"(?<=[.!?])\s+", t) if c.strip()]


def yol(href):
    h = href.split("#")[0].split("?")[0]
    if not h.startswith("/") or h.startswith("//"):
        return None
    if h == "/":
        return "index.html"
    h = h.strip("/")
    return h


def robots_satirlari(doc):
    TR, EN = sozluk(doc)
    sat = {}
    for ad, cls, st in re.findall(r'<div class="sistem"><div class="ad">(.*?)</div><span class="durum ([a-z ]+)">(.*?)</span></span>', doc, re.S):
        k = re.search(r'data-i18n="(k\d+)"', ad)
        s = re.search(r'data-i18n="(k\d+)"', st)
        ad_tr = md(TR.get(k.group(1), ad)) if k else md(ad)
        sat.setdefault(ad_tr, []).append(("olumlu" if cls.strip() == "kurulu" else "olumsuz", md(TR.get(s.group(1), "")) if s else ""))
    return sat


def olgu_cumleleri(t):
    """(f) Olgu cümleleri: nokta/ünlem/soru ve iki nokta ile bölünür. Tek sözcüklük etiket ('Diagnosis:', 'Kime:') sonraki parçaya,
    tek sözcüklük artık öncekine katılır; bağlantı adının içindeki noktalama sayılmaz."""
    ps = re.split(r"((?:(?<=[.!?])" + _KISA + r"|:)\s+)", BAG.sub("BAĞ", t))
    out, bekleyen = [], ""
    for i in range(0, len(ps), 2):
        p_, ayr = ps[i], (ps[i + 1].strip() if i + 1 < len(ps) else "")
        if not re.search(r"\w", p_):
            continue
        p_ = (bekleyen + " " + p_).strip() if bekleyen else p_
        bekleyen = ""
        n = len(re.findall(r"\w+", p_))
        if n < 2 and ayr == ":":
            bekleyen = p_
        elif n < 2 and out:
            out[-1] += " " + p_
        else:
            out.append(p_)
    return out + ([bekleyen] if bekleyen else [])


def tam_cumleler(t):
    """(f) Sayfa içi ortak cümle eşliği için: noktalamayla biten, 3+ sözcüklük cümleler (katlanmış)."""
    return {katla(duz(c)).strip() for c in re.split(r"(?<=[.!?])" + _KISA + r"\s+", t) if len(c.split()) >= 3 and re.search(r"[.!?]$", c.strip())}


def _es_bag(t):
    out = set()
    for _, h in BAG.findall(t):
        if h.startswith("/"):
            h = h.split("#")[0]
            sl = h.rsplit("/", 1)[-1]
            out.add("/cevap/" + ESDEGER[sl] if sl in ESDEGER else h)
    return out


def _sayilar(t):
    # binlik ayracı dile göre değişir (TR 5.000 · EN 5,000): üç haneli gruplu sayı ayraçsız karşılaştırılır
    t = re.sub(r"(?<![\d.,])\d{1,3}(?:[.,]\d{3})+(?![\d.,]*\d)", lambda m: re.sub(r"[.,]", "", m.group(0)), duz(t))
    return set(re.findall(r"\d+(?:[.,/]\d+)?", t))


def birim_esligi(ad, doc, ekle):
    """(f) aynı birimin TR ve EN hâli: sayılar ve iç bağlantılar (eşdeğer sayfa ile) aynı; olgu cümlesi sayısı OLGU_FARK'tan az
    ayrışır; sayfada iki birim TR'de ortak cümle paylaşıyorsa EN'de de paylaşır (tek dilde kısaltılan cümle)."""
    TR, EN = sozluk(doc)
    if not TR or not EN:
        return                                           # ikiz sayfa: öbür dil ikiz adreste
    sab = sablon_anahtarlari(doc) | set(re.findall(r'<h[1-6]\b[^>]*>.*?data-i18n="([a-z]\d+)"', doc))
    ks = [k for k in TR if k in EN and k not in sab and md(TR[k]) != md(EN[k])]
    for k in ks:
        t, e = md(TR[k]), md(EN[k])
        if _sayilar(t) != _sayilar(e):
            ekle("f", ad, "tr+en", k, t + " | " + e, "sayılar iki dilde farklı: %s" % sorted(_sayilar(t) ^ _sayilar(e)))
        if _es_bag(t) != _es_bag(e):
            ekle("f", ad, "tr+en", k, t + " | " + e, "iç bağlantılar iki dilde farklı: TR %s · EN %s" % (sorted(_es_bag(t)), sorted(_es_bag(e))))
        a_, b_ = olgu_cumleleri(t), olgu_cumleleri(e)
        if abs(len(a_) - len(b_)) >= OLGU_FARK:
            ekle("f", ad, "tr+en", k, t + " | " + e, "olgu cümlesi sayısı TR %d · EN %d: bir dilde cümle düşmüş" % (len(a_), len(b_)))
    ct = {k: tam_cumleler(md(TR[k])) for k in ks}
    ce = {k: tam_cumleler(md(EN[k])) for k in ks}
    for i, u in enumerate(ks):
        for v in ks[i + 1:]:
            st, se = ct[u] & ct[v], ce[u] & ce[v]
            if bool(st) != bool(se):
                ekle("f", ad, "tr+en", u + "," + v, md(TR[v]) + " | " + md(EN[v]),
                     "%s ile %s %s'de ortak cümle taşıyor, %s'de taşımıyor (tek dilde kısaltma): %s"
                     % (u, v, "TR" if st else "EN", "EN" if st else "TR", sorted(st or se)[0][:80]))


def _ata_mi(kommit, head):
    r = subprocess.run(["git", "-C", str(KOK), "merge-base", "--is-ancestor", kommit, head], capture_output=True)
    return r.returncode == 0


def degisiklik_durumu(belgeler, head, ekle):
    """(g) adlı değişikliğin durumu: 'birleşmedi / canlıya çıkınca' denen değişiklik head'in atasıysa ya da izi sitedeyse durur."""
    site = " ".join(belgeler.values())
    for ad, doc in sorted(belgeler.items()):
        TR, EN = sozluk(doc)
        for dil, d in (("tr", TR), ("en", EN)):
            for k, v in d.items():
                for c in cumleler(md(v)):
                    kc = katla(duz(c))
                    if not any(re.search(x, kc) for x in BEKLEYEN):
                        continue
                    for dg in DEGISIKLIK:
                        if not any(x in kc for x in dg["desen"]):
                            continue
                        ata = bool(dg["kommit"]) and _ata_mi(dg["kommit"], head)
                        izli = bool(dg["iz"]) and dg["iz"] in site
                        if ata or izli:
                            ekle("g", ad, dil, k, c, "'%s' birleşmemiş/canlı değil deniyor; gerçek: %s" % (dg["ad"], " · ".join(
                                x for x in (("%s %s'in atası" % (dg["kommit"], head)) if ata else "", ("sitede iz %s" % dg["iz"]) if izli else "") if x)))


def yancumleler(c):
    """Durum sözü ile işi aynı yan cümlede eşlemek için: iki nokta, noktalı virgül, 'ama · but · yani' ile bölünür."""
    return [p for p in re.split(r"[:;]\s+|,? (?:ama|fakat|but|yani) ", c) if p.strip()]


def durumlar(c):
    """Cümledeki durum sözleri: {'olumlu','olumsuz'} alt kümesi."""
    k = katla(c)
    y = set()
    for o in OLUMSUZ:
        if o in k:
            y.add("olumsuz")
            k = k.replace(o, " ")
    for o in OLUMLU:
        if re.search(o, k):
            y.add("olumlu")
    return y


def ozneler(c):
    k = katla(duz(c))
    return {ad for ad, desen in OZNE if any(d in k for d in desen)}


class Kaynak:
    """Hedef sayfa metnini okur: önce basılmak üzere olan belgeler (kur_cevap planı), yoksa dizindeki dosya."""

    def __init__(self, belgeler, kok, kommit=None):
        self.b, self.kok, self.kommit = belgeler, pathlib.Path(kok), kommit

    def doc(self, ad):
        for aday in (ad, ad + ".html", ad + "/index.html"):
            if aday in self.b:
                return self.b[aday]
            p = self.kok / aday
            if p.is_file():
                return p.read_text(encoding="utf-8")
            if self.kommit:                              # --sina: hedef dosya kırmızı kommitin git nesnesinden
                g = _git(KOK, self.kommit, aday)
                if g is not None:
                    return g
        return None


def baslik(doc, dil):
    TR, EN = sozluk(doc)
    d = EN if dil == "en" else TR
    m = re.search(r'<h1\b[^>]*>(.*?)</h1>', doc, re.S)
    t = ""
    if m:
        k = re.search(r'data-i18n="([a-z]\d+)"', m.group(1))
        t = md(d.get(k.group(1), m.group(1))) if k and d else md(m.group(1))
    tt = re.search(r"<title>(.*?)</title>", doc, re.S)
    return katla(t + " " + (html.unescape(tt.group(1)) if tt else ""))


def tum_metin(doc, dil):
    TR, EN = sozluk(doc)
    d = EN if dil == "en" else TR
    if d:
        return katla(" ".join(md(v) for v in d.values()))
    return katla(md(re.sub(r"<script\b.*?</script>|<style\b.*?</style>", " ", doc, flags=re.S)))


def denetle(belgeler, kok=KOK, kommit=None, head="HEAD"):
    """belgeler: {ad: html} (cevap/*.html, cevaplar.html, vaka/recla-geo/index.html). Döner: bulgu listesi (dict)."""
    kay = Kaynak(belgeler, kok, kommit)
    rob = kay.doc("robots.html")
    satir = robots_satirlari(rob) if rob else {}
    bul = []

    def ekle(tur, ad, dil, k, cumle, neden):
        bul.append({"tur": tur, "sayfa": ad, "dil": dil, "birim": k, "cumle": cumle[:220], "neden": neden})

    degisiklik_durumu(belgeler, kommit or head, ekle)
    for ad, doc in sorted(belgeler.items()):
        TR, EN = sozluk(doc)
        sablon = sablon_anahtarlari(doc)
        birim_esligi(ad, doc, ekle)
        # (e) "bugün ne yok" listesi: başlığın hemen ardındaki listenin her maddesi
        for bk, liste in re.findall(r'<h2><span data-i18n="([a-z]\d+)">[^<]*</span></h2>\s*<ul\b[^>]*>(.*?)</ul>', doc, re.S):
            if not any(any(x in katla(md(dd.get(bk, ""))) for x in NE_YOK_BASLIK) for dd in (TR, EN)):
                continue
            for mk in re.findall(r'<li><span data-i18n="([a-z]\d+)"', liste):
                yon = {}
                for dil, dd, isaret in (("tr", TR, YOK_TR), ("en", EN, YOK_EN)):
                    if dd.get(mk):
                        yon[dil] = any(x in katla(md(dd[mk])) + " " for x in isaret)
                        if not yon[dil]:
                            ekle("e", ad, dil, mk, md(dd[mk]), "'bugün ne yok' maddesi neyin olmadığını söylemiyor")
                if len(yon) == 2 and yon["tr"] != yon["en"]:
                    ekle("e", ad, "tr+en", mk, md(TR[mk]) + " | " + md(EN[mk]), "'bugün ne yok' maddesinde TR ve EN aynı durumu söylemiyor")
        for dil, d in (("tr", TR), ("en", EN)):
            sayfa_kural = {}
            for k, v in d.items():
                t = md(v)
                cs = cumleler(t)
                onceki = set()                      # birimin önceki cümlelerindeki işler (gönderme için)
                birim_durum = {}                     # iş → {olumlu, olumsuz}
                for c in cs:
                    # (a) bağlantılar
                    for adi, href in BAG.findall(c):
                        y = yol(href)
                        if y is None or y.endswith((".txt", ".xml", ".json", ".png", ".svg")):
                            continue
                        hd = kay.doc(y)
                        if hd is None:
                            ekle("a", ad, dil, k, c, "bağlantı hedefi basılı değil: %s" % href)
                            continue
                        if not (y.startswith("cevap/") or y.startswith("vaka/")):
                            continue
                        bas = baslik(hd, dil)
                        ka = katla(adi)
                        for anahtar, karsilik in KONU_AD:
                            if any(a in ka for a in anahtar) and not any(x in bas for x in karsilik):
                                ekle("a", ad, dil, k, c, "bağlantı adı '%s' hedefin başlığında yok (%s): %s" % (adi, "/".join(anahtar), y))
                        kc = katla(duz(c))
                        metin = tum_metin(hd, dil)
                        for konu, vaat, kanit in VAAT:
                            if any(x in kc for x in vaat) and not any(x in metin for x in kanit):
                                ekle("a", ad, dil, k, c, "cümle '%s' vaat ediyor, hedef %s bunu söylemiyor" % (konu, y))
                    # (b) + (c) durum: iş ile durum sözü aynı yan cümlede eşlenir; "bu iş · this work" göndermesi birimin önceki işlerini katar
                    gonderme = any(g in katla(c) for g in GONDERME)
                    ycs = yancumleler(c)
                    # "Kurulu işler: a; b; c" türü etiket: kısa ilk parçanın durumu, kendi durumu olmayan sonraki parçalara geçer
                    etiket = durumlar(ycs[0]) if len(ycs) > 1 and re.match(r"^[^:]{1,40}:\s", c) and len(ycs[0].split()) <= 4 else set()
                    for yc in ycs:
                        dur_ = durumlar(yc) or (etiket if yc is not ycs[0] else set())
                        kyc = katla(duz(yc))
                        for satir_ad, terimler in INSA_TERIM:
                            sat_ = satir.get(satir_ad)
                            if sat_ and all(x[0] == "olumsuz" for x in sat_) and any(t_ in kyc for t_ in terimler) and "olumsuz" not in dur_:
                                ekle("b", ad, dil, k, c, "'%s' /robots'ta '%s' satırında (%s); cümle onu olumsuz durum sözü olmadan anıyor"
                                     % (next(t_ for t_ in terimler if t_ in kyc), satir_ad, sat_[0][1]))
                        oz = ozneler(yc) | (onceki if gonderme else set())
                        if not dur_ or not oz or len(dur_) != 1:
                            continue
                        yon = next(iter(dur_))
                        for is_ in sorted(oz):
                            birim_durum.setdefault(is_, set()).add(yon)
                            sat = satir.get(is_)
                            if sat and all(s_[0] != yon for s_ in sat):
                                ekle("b", ad, dil, k, c, "'%s' %s deniyor, /robots: %s" % (is_, yon, " · ".join(s_[1] for s_ in sat)))
                    onceki |= ozneler(c)
                for is_, yonler in birim_durum.items():
                    if len(yonler) == 2:
                        ekle("c", ad, dil, k, t, "aynı birimde '%s' hem olumlu hem olumsuz anılıyor" % is_)
                if k in sablon:
                    continue
                # (d) birim içi kural dizisi
                sozc = re.findall(r"[a-z0-9']+", katla(duz(t)))
                gor = {}
                for i in range(len(sozc) - DIZI + 1):
                    dz = sozc[i:i + DIZI]
                    anahtar = " ".join(dz)
                    if anahtar in gor and i - gor[anahtar] >= DIZI and kural_mi(dz):
                        ekle("d", ad, dil, k, t, "aynı birimde aynı kural iki kez: '%s'" % anahtar)
                        break
                    gor.setdefault(anahtar, i)
                for p in re.split(r"(?<=[.!?:;])\s+", duz(t)):
                    kp = re.sub(r"[.!?:;,\s]+$", "", katla(p))
                    ws = re.findall(r"[a-z0-9']+", kp)
                    if len(ws) >= SAYFA_PARCA and kural_mi(ws) and not any(x in kp for x in KUNYE):
                        sayfa_kural.setdefault(kp, set()).add(k)
            for p, ks in sayfa_kural.items():
                if len(ks) >= SAYFA_KURAL_ESIK:
                    ekle("d", ad, dil, ",".join(sorted(ks, key=lambda x: int(x[1:]))), p, "aynı sayfada aynı kural %d birimde" % len(ks))
    return bul


def depo_belgeleri(kok):
    kok = pathlib.Path(kok)
    ads = sorted(str(p.relative_to(kok)) for p in (kok / "cevap").glob("*.html")) + ["cevaplar.html", "vaka/recla-geo/index.html"]
    return {a: (kok / a).read_text(encoding="utf-8") for a in ads if (kok / a).is_file()}


def yaz(bul, dosya=sys.stdout):
    for b in bul:
        print("  %s %s %s %s: %s  ←  %s" % (b["tur"], b["sayfa"].replace("cevap/", "")[:34], b["dil"], b["birim"], b["neden"], b["cumle"][:160]), file=dosya)


# --- sınama -------------------------------------------------------------------------------------------------------------------------
KIRMIZI_KOMMIT = "4f840b6"
# öz-denetim 4'ün dört yeni hatası + geo-hizmeti c14 (şef fişi S75b madde 2): (sayfa, dil, birim, kabul edilen tür(ler))
KIRMIZI = [
    ("cevap/istanbul-yapay-zeka-ajansi.html", "en", "c21", "b"),
    ("cevap/best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses.html", "en", "c16", "a"),
    ("cevap/stratejik-satis-nedir-yapay-zeka-ile-nasil-yapilir.html", "en", "c32", "a"),
    ("cevap/geo-araclari-ve-hizmetleri-karsilastirma.html", "tr", "c19", "bc"),
    ("cevap/geo-araclari-ve-hizmetleri-karsilastirma.html", "en", "c19", "bc"),
    ("cevap/geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar.html", "tr", "c14", "d"),
]


GERCEK_YESIL = [
    ("cevap/kucuk-isletmeler-icin-yapay-zeka.html", "tr", "c23", "takvim sistemi 'hazır değil' (/robots: inşa ediliyor)"),
    ("cevap/best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost.html", "en", "c7",
     "müşteri sitesine kuran robot 'being built' (/robots: inşa ediliyor)"),
    ("cevap/llms-txt-nasil-olusturulur-schema-ve-sss-ile-teknik-geo.html", "en", "c42", "doğru hedefe giden bağlantı"),
    ("cevap/recla-nedir-kim-kurdu-nasil-calisir.html", "en", "c47", "abonelik sözü, hedef fiyat sayfasında abonelik var"),
    ("cevap/istanbul-yapay-zeka-ajansi.html", "tr", "c44", "vekil kanıt cümlesi, durum sözü yok"),
]


# öz-denetim 5 (27 Eyl): 65d47fa'nın iki bulgusu. 1) "randevu sayfası / booking page" /robots'ta inşa ediliyor satırında, ama
# "Kurulu işler" listesinde ve teklif cümlesinde durum sözü olmadan anılıyor. 2) "bugün ne yok" maddesi neyin olmadığını söylemiyor.
KIRMIZI_KOMMIT_2 = "65d47fa"
KIRMIZI_2 = [
    ("cevap/best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses.html", "tr", "c17", "b"),
    ("cevap/best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses.html", "en", "c17", "b"),
    ("cevap/istanbul-yapay-zeka-ajansi.html", "tr", "c21", "b"),
    ("cevap/istanbul-yapay-zeka-ajansi.html", "en", "c21", "b"),
    ("cevap/istanbul-yapay-zeka-ajansi.html", "tr", "c36", "b"),
    ("cevap/istanbul-yapay-zeka-ajansi.html", "en", "c36", "b"),
    ("cevap/is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients.html", "tr", "c19", "e"),
    ("cevap/is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients.html", "en", "c19", "e"),
]
GERCEK_YESIL_2 = [
    ("cevap/is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients.html", "en", "c17", "'bugün ne yok': No client results"),
    ("cevap/is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients.html", "en", "c18", "'bugün ne yok': No separate product"),
    ("cevap/yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi.html", "tr", "c22", "'bugün ne yok': Müşteri sonucu yok"),
    ("cevap/yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi.html", "tr", "c23", "'bugün ne yok': canlı akışa bağlı değilken"),
    ("cevap/yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi.html", "tr", "c24", "'bugün ne yok': herkese açık değil"),
    ("cevap/kucuk-isletmeler-icin-yapay-zeka.html", "tr", "c22", "sitenin teklifi 'randevuya çeviren sayfa' ile"),
    ("cevap/kucuk-isletmeler-icin-yapay-zeka.html", "en", "c22", "offer with 'a page that turns … into a booking'"),
]


# öz-denetim 6 (27 Eyl): 65d47fa ve f041805'te aynı üç TR↔EN kaybı (sayfa içi kısaltma dile ve özneye bakmıyordu)
KIRMIZI_3 = [
    ("cevap/istanbul-yapay-zeka-ajansi.html", "tr+en", "c20", "f"),
    ("cevap/musteri-kacagi-teshisi.html", "tr+en", "c32", "f"),
    ("cevap/recla-nedir-kim-kurdu-nasil-calisir.html", "tr+en", "c43", "f"),
]
GERCEK_YESIL_3 = [
    ("cevap/istanbul-yapay-zeka-ajansi.html", "tr+en", "c21", "iki dilde aynı olgular, farklı cümle yapısı"),
    ("cevap/geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar.html", "tr+en", "c14", "iki dilde aynı olgular"),
    ("cevap/is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients.html", "tr+en", "c19", "aynı durum, farklı söz"),
    ("cevap/recla-nedir-kim-kurdu-nasil-calisir.html", "tr+en", "c41", "aynı adımlar, farklı cümle bölümü"),
]


# denetçi #75 @56e8744 E3 (27 Eyl): vaka Teknik satırı ve "sıradaki" cümlesi #74'ü birleşmemiş/canlı değil diyor
KIRMIZI_4 = [
    ("vaka/recla-geo/index.html", "tr", "c365", "g"), ("vaka/recla-geo/index.html", "en", "c365", "g"),
    ("vaka/recla-geo/index.html", "tr", "c413", "g"), ("vaka/recla-geo/index.html", "en", "c413", "g"),
]


def _ne_yok(maddeler_tr, maddeler_en):
    """'Bugün ne yok' başlığı + liste: en küçük sayfa."""
    TR = {"c1": "Recla'da bugün ne yok"}
    EN = {"c1": "What Recla does not have today"}
    li = ""
    for i, (t, e) in enumerate(zip(maddeler_tr, maddeler_en), 2):
        TR["c%d" % i], EN["c%d" % i] = t, e
        li += '<li><span data-i18n="c%d">%s</span></li>' % (i, t)
    return ('<html><head><title>x</title></head><body><h1>x</h1><h2><span data-i18n="c1">%s</span></h2><ul class="liste">%s</ul>'
            '<script>var TR=%s, EN=%s;</script></body></html>' % (TR["c1"], li, json.dumps(TR, ensure_ascii=False), json.dumps(EN, ensure_ascii=False)))


def _git(kok, kommit, yol_):
    r = subprocess.run(["git", "-C", str(kok), "show", "%s:%s" % (kommit, yol_)], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def _sahte(birimler_tr, birimler_en=None, baslik_tr="x", baslik_en="x"):
    """Karşı örnek için en küçük sayfa: h1 + sözlük."""
    TR = {"c1": baslik_tr}
    EN = {"c1": baslik_en}
    for i, b in enumerate(birimler_tr, 2):
        TR["c%d" % i] = b
    for i, b in enumerate(birimler_en or [], 2):
        EN["c%d" % i] = b
    return ('<html><head><title>%s</title></head><body><h1><span data-i18n="c1">%s</span></h1><script>var TR=%s, EN=%s;</script></body></html>'
            % (baslik_tr, baslik_tr, json.dumps(TR, ensure_ascii=False), json.dumps(EN, ensure_ascii=False)))


def _kommit_bulgu(kommit, gecici):
    """Kommitin basılı sayfalarını git nesnesinden okur, kapıyı koşar (hedef sayfalar ve robots.html de o kommitten)."""
    ads = subprocess.run(["git", "-C", str(KOK), "ls-tree", "--name-only", kommit, "cevap/"], capture_output=True, text=True).stdout.split()
    if not ads:
        return None
    belg = {a: _git(KOK, kommit, a) for a in ads + ["cevaplar.html", "vaka/recla-geo/index.html"]}
    return denetle(belg, gecici / "yok", kommit)


def sina():
    kalan = 0
    gecici = pathlib.Path(os.environ.get("TMPDIR", "/tmp")) / ("iddia-esle-%d" % os.getpid())
    gecici.mkdir(parents=True, exist_ok=True)
    (gecici / "robots.html").write_text(_git(KOK, KIRMIZI_KOMMIT, "robots.html") or "", encoding="utf-8")
    for kommit, kirmizi, gercek_yesil in ((KIRMIZI_KOMMIT, KIRMIZI, GERCEK_YESIL), (KIRMIZI_KOMMIT_2, KIRMIZI_2 + KIRMIZI_3, GERCEK_YESIL_2),
                                          ("f041805", KIRMIZI_3, GERCEK_YESIL_3), ("56e8744", KIRMIZI_4, [])):
        bul = _kommit_bulgu(kommit, gecici)
        if bul is None:
            print("KALDI   kırmızı kommit %s okunamadı (git geçmişi yok)" % kommit)
            return 1
        # KIRMIZI: kommitin basılı hatası durur
        for sayfa, dil, birim, tur in kirmizi:
            hit = [b for b in bul if b["sayfa"] == sayfa and b["dil"] == dil and b["tur"] in tur and birim in b["birim"].split(",")]
            ok = bool(hit)
            kalan += not ok
            print("%s  (kırmızı) @%s %s %s %s [%s]%s" % ("DURDU " if ok else "KAÇTI ", kommit, sayfa.replace("cevap/", "")[:40], dil, birim, tur,
                                                         (" · " + hit[0]["neden"][:120]) if hit else ""))
        # YEŞİL: aynı kommitin doğru birimleri bulgu vermez
        for sayfa, dil, birim, etiket in gercek_yesil:
            hit = [x for x in bul if x["sayfa"] == sayfa and x["dil"] == dil and birim in x["birim"].split(",")]
            ok = not hit
            kalan += not ok
            print("%s  (yeşil)   @%s %s %s %s: %s%s" % ("GEÇTİ " if ok else "KALDI ", kommit, sayfa.replace("cevap/", "")[:40], dil, birim, etiket,
                                                       "" if ok else " · " + hit[0]["neden"][:120]))
    # YEŞİL (karşı örnekler): doğru cümleler geçer
    rob = (gecici / "robots.html").read_text(encoding="utf-8")
    fiyat = _sahte(["Teşhis sıfır. İlk vakanın karşılığında işletme vaka iznini verir."],
                   ["Diagnosis: zero. In return for the first case, the business gives permission to publish it."],
                   "GEO hizmeti ve otomasyon kurulumu ne kadar tutar?", "How much do a GEO service and an automation setup cost?")
    (gecici / "cevap").mkdir(exist_ok=True)
    yesil = [
        ("/robots'ta kurulu olan teşhise 'kurulu' diyen", _sahte(["Kurulu olan, yapay zekâ görünürlüğü teşhisi: işletmenin anılıp anılmadığını ölçer."],
                                                                  ["What is installed is the AI visibility diagnosis."])),
        ("/robots'ta inşa edilen işe 'hazır değil' diyen", _sahte(["Görünürlüğü müşteri sitesine kuran robot henüz hazır değil."],
                                                                   ["The robot that installs visibility on client sites isn't ready yet."])),
        ("harita görünürlüğüne 'kurulu' diyen", _sahte(["Harita aramasında görünürlük kurulu bir hizmet."], ["Visibility in map search is installed."])),
        ("doğru hedefe giden fiyat bağlantısı", _sahte(["Fiyatın ayrıntısı [fiyat sayfasında](/cevap/fiyat) yazılı."],
                                                       ["What the free first case asks in return is in [the pricing answer](/cevap/fiyat)."])),
        ("otomasyon adlı bağlantı otomasyon başlıklı sayfaya", _sahte(["Fiyatlar [GEO ve otomasyon fiyat sayfasında](/cevap/fiyat)."],
                                                                      ["For prices, read [the answer on what GEO and automation cost](/cevap/fiyat)."])),
        ("kuralı bir kez söyleyen birim", _sahte(["Fiyat kapsam yazıldıktan sonra görüşmede verilir: taban ve prim. Prim hedef tutmazsa ödemezsin."])),
        ("sitenin teklifini 'randevuya çeviren sayfa' ile anan", _sahte(["Tek proje kurulur: arayan müşteriyi karşılayan sayfa ve reklam, ya da bekleyen müşteriyi randevuya çeviren sayfa."],
                                                                      ["One project is built: a page that receives the searching customer plus the ad, or a page that turns a waiting customer into a booking."])),
        ("randevu sayfasına 'inşa ediliyor' diyen", _sahte(["Randevu sayfası, hatırlatma ve ödeme bağlantısı henüz inşa ediliyor."], ["The booking page, reminders and payment link are still being built."])),
        ("iki dilde aynı olguyu farklı sözle söyleyen birim", _sahte(["Teşhis on beş dakika sürer ve ücretsizdir. Sonuç sayıyla raporlanır."],
                                                                   ["The diagnosis is free and takes fifteen minutes; the result is reported in numbers."])),
        ("birleşmemiş değişikliği (Cevap, #75) 'canlıya çıkınca' diye anan", _sahte(["Cevap değişikliği canlıya çıkınca aynı sorular yeniden sorulur."],
                                                                                   ["Once the Answer change is live, the same questions are asked again."])),
        ("birleşmiş değişikliği (Teknik, #74) 'birleşti' diye anan", _sahte(["Kurum etiketi ayrı bir değişiklikte yapıldı ve 27 Eylül'de birleşti."],
                                                                           ["The organization tag was done in a separate change and merged on 27 September."])),
        ("durumu doğru söyleyen 'bugün ne yok' maddesi", _ne_yok(["Yapay zekâ aramasında görünürlüğü müşteri sitesine kuran robot henüz yok."],
                                                                 ["No robot yet that installs AI search visibility on client sites."])),
    ]
    for etiket, doc in yesil:
        b = denetle({"cevap/ornek.html": doc, "cevap/fiyat.html": fiyat}, gecici)
        ok = not b
        kalan += not ok
        print("%s  (yeşil)   %s%s" % ("GEÇTİ " if ok else "KALDI ", etiket, "" if ok else " · " + b[0]["neden"][:120]))
    # KIRMIZI (sentetik): aynı yapının küçük örneği de durur
    sentetik = [
        ("gönderme ile kurulu işe 'hazır değil'", _sahte(["Kurulu olan, yapay zekâ görünürlüğü teşhisi. Bu işin durumu listede: robot henüz hazır değil."]), "c"),
        ("hedefte olmayan otomasyon vaadi", _sahte([], ["For prices, read [the answer on what GEO and automation cost](/cevap/geo-fiyat)."]), "a"),
        ("aynı kural birimde iki kez", _sahte(["Fiyat kapsam yazıldıktan sonra görüşmede verilir. Taban ücretin tutarı kapsam yazıldıktan sonra görüşmede verilir."]), "d"),
        ("'Kurulu işler' listesinde randevu sayfası", _sahte(["Kurulu işler: Meta reklamı ve randevu sayfası; Google Haritalar."]), "b"),
        ("'bugün ne yok' maddesi durum söylemiyor", _ne_yok(["Görünürlük kurulumunun durumu robot listesinde yazılı."], ["Where the setup stands is on the list of robots."]), "e"),
        ("'bugün ne yok' maddesinde TR ile EN ayrışıyor", _ne_yok(["Harita görünürlüğü henüz yok."], ["Map visibility is on the list of robots."]), "e"),
        ("birleşmiş değişikliğe (Teknik, #74) 'birleşmemişti'", _sahte(["Kurum etiketi ayrı bir değişiklikte sürüyor; bu sayfa basıldığında birleşmemişti."],
                                                                       ["The organization tag is in a separate change; it had not been merged."]), "g"),
        ("EN'de iki cümle düşmüş birim", _sahte(["Teşhis ücretsiz. Sonuç sayıyla raporlanır. Takvim henüz hazır değil."], ["The diagnosis is free."]), "f"),
        ("tek dilde kısaltılmış ortak cümle", _sahte(["[A](https://a.example): Hizmet bölgesi sayfası. Sonuç sayısı ve fiyat yazmıyor.",
                                                      "[B](https://b.example): Uzaktan çalışıyor. Sonuç sayısı ve fiyat yazmıyor."],
                                                     ["[A](https://a.example): A service-area page. It gives no result figures and no price.",
                                                      "[B](https://b.example): Works remotely."]), "f"),
    ]
    geo = _sahte(["x"], ["x"], "GEO hizmeti", "What is the best GEO service and how much does it cost?")
    for etiket, doc, tur in sentetik:
        b = denetle({"cevap/ornek.html": doc, "cevap/geo-fiyat.html": geo}, gecici)
        ok = any(x["tur"] == tur for x in b)
        kalan += not ok
        print("%s  (kırmızı) %s [%s]" % ("DURDU " if ok else "KAÇTI ", etiket, tur))
    for p in sorted(gecici.rglob("*"), reverse=True):
        p.unlink() if p.is_file() else p.rmdir()
    gecici.rmdir()
    print("iddia eşleme sınaması: kırmızı %d · yeşil %d · kalan %d" % (len(KIRMIZI) + len(KIRMIZI_2) + 2 * len(KIRMIZI_3) + len(KIRMIZI_4) + len(sentetik),
                                                                    len(yesil) + len(GERCEK_YESIL) + len(GERCEK_YESIL_2) + len(GERCEK_YESIL_3), kalan))
    return 1 if kalan else 0


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(sina())
    kok = pathlib.Path(sys.argv[sys.argv.index("--kok") + 1]) if "--kok" in sys.argv else KOK
    bul = denetle(depo_belgeleri(kok), kok)
    yaz(bul)
    print("iddia eşleme: bulgu %d (a %d · b %d · c %d · d %d · e %d · f %d · g %d)" % (len(bul), *[sum(b["tur"] == t for b in bul) for t in "abcdefg"]))
    sys.exit(1 if bul else 0)
