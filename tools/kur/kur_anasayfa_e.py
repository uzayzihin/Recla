#!/usr/bin/env python3
# E dalgası · anasayfa (plan-anlik/20261002-PARALEL-E-DALGASI.md kalem "anasayfa"; E-ADIMI-UYGULAMA.md maddeleri 1 · 2 · 3 · 4 · 17).
# Basılı index.html'e cerrahi yama: her değişiklik sayım kapılı (beklenen sayı tutmazsa DURUR, dosya yazılmaz), tekrar koşturulabilir
# (ikinci koşuda değişen 0). Üretici kaynak tools/kur/kur_landing.py aynı metni ve yapıyı basar (anahtar numaraları orada sıralı).
#   1 · İlk ekran (madde 1 · 3 · 4 · 17): Recla Beyni sahnesi en üstte kalır (S5, kullanıcı 17:11 "mevcutu landing page de kullanalim
#       direkt en ustte"); sahnenin hemen altına kısa başlık (h1, 5 kelime, K96 "seven words") + TEK birincil çağrı + çağrının ne
#       yaptığını söyleyen tek satır (K180 · K957 · K927). Hareket yok (kural 12: ilk ekranda sonsuz animasyon 0).
#   2 · Hero'nun eski h1 cümlesi silinmez (S9), giriş cümlesi olur; hero'daki ikinci kopya çağrı ilk ekrana taşındı (K749 · K1529:
#       aynı ekranda iki çağrı yok). Yapışkan alt çubuk artık ilk ekran çağrısını izler (eskiden #hero .pill).
#   3 · Kullanıcı kararı 29 Eyl 19:1x "ucretsiz yok artik ilk ucretsiz proje haklarimizi …" (hafıza ucretsiz-ilk-is-yok): "ilk vaka
#       ücretsiz" cümleleri çıkar (teklif kartı + SSS + SSS JSON-LD + iki sözlük). Teşhis ücretsiz cümlesi sürer (E madde 4 notu).
# Kullanım: python3 tools/kur/kur_anasayfa_e.py [--yol index.html] [--sina]   (--sina: yazmaz; yama uygulanmış mı, kırmızı örnekle)
import json, pathlib, re, sys

K = pathlib.Path(__file__).resolve().parents[2]

H1_TR, H1_EN = "Adın yapay zekâ cevaplarında var mı?", "Is your name in AI answers?"
NE_TR = "Forma inersin: ad, telefon, işletme adı. Bir kez aranırsın. Ücretsiz, yükümlülük yok."
NE_EN = "You go to a form: name, phone, business name. You get one call. Free, no obligation."
CTA_ANAHTAR, CTA_TR = "k13", "On beş dakikalık alıcı kaçağı teşhisini al"
# Tanım satırı (B58 · kullanıcı 3 Eki "Recla? nedir? ne robotu bu?"): hero giriş cümlesi kullanıcının tanım cümlesi, birebir.
# "İşi bilen" hedef dilidir: ilk ödeme gelene kadar kanıt sözüyle ("kanıtlandı" · "kanıtlı" · "proven") aynı cümlede durmaz.
TANIM_TR = ("Recla, işletmene yeni para getiren işi Strategic Marketing derslerinden bilen ve AI Automation motoruyla her gün yapan robottur; "
            "ücretini getirdiği yeni kârdan alır.")
TANIM_EN = ("Recla is a robot that knows, from Strategic Marketing lessons, the work that brings new money into your business, and does it "
            "every day with the AI Automation engine; its fee comes from the new profit it brings.")
TANIM_ESKI = ("Adını yapay zekâ cevaplarına taşımak için eksik olanı ölçer, onayınla sırasıyla kurarım.",
              "To get your name into AI answers, I measure what's missing and, with your approval, set it up in order.")
# Teklif örneği tek alıcı, tek sonuç (Kaynak İzi rRE438X3 · The Offer): Başlangıç kartı üç seçenek saymaz, tek proje söyler.
TEKLIF_ESKI = ("Parayı getiren tek proje kurulur: arayan alıcıyı karşılayan sayfa ve onu getiren reklam, ya da bekleyen alıcıyı randevuya "
               "çeviren sayfa, ya da harita aramasında görünürlük. Hangisinin kurulacağı teşhiste önerilir.",
               "The one project that brings in money is built: a page that receives the customer who's searching plus the ad that brings "
               "them, or a page that turns a waiting customer into a booking, or visibility in map search. Which one gets built is "
               "recommended in the diagnosis.")
TEKLIF_YENI = ("Parayı getiren tek proje kurulur: arayan alıcıyı karşılayan sayfa ve onu getiren reklam.",
               "The one project that brings in money is built: a page that receives the buyer who's searching, plus the ad that brings them.")

CSS = ("\n.ilk-ekran{max-width:680px;margin:20px auto 0;text-align:center}\n"
       ".ilk-ekran h1{max-width:none;margin:0 auto}\n"
       ".ilk-ekran .eylem{display:grid;gap:8px;margin-top:16px;text-align:left}\n"
       ".ilk-ekran .ne-olur{margin:0;font-size:14px;line-height:1.45;color:var(--soluk);text-align:center}\n"
       ".hero-v6 .giris-cumle{font-size:clamp(19px,4.6vw,23px);line-height:1.35;font-weight:600;max-width:30em;margin:0 auto 12px}\n"
       # Görünen saf siyah yok (PARALEL-E kural 5): sayfanın kendi gölgesi (sohbet düğmesi · düğmeler) /app'teki gibi Recla Beyni koyu
       # zemini #121110 üzerinden aynı alfayla. Ortak üst çubuğun gölgesi (--pb2-golge) ortak üreticinin, burada değişmez.
       "html:root{--golge-rgb:18,17,16;--golge:0 2px 14px rgba(var(--golge-rgb),.07);--golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.14)}\n"
       "@media (prefers-color-scheme:dark){html:root:not([data-theme=\"light\"]){--golge:0 2px 14px rgba(var(--golge-rgb),.35);--golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.5)}}\n"
       "html:root[data-theme=\"dark\"]{--golge:0 2px 14px rgba(var(--golge-rgb),.35);--golge-buyuk:0 6px 20px rgba(var(--golge-rgb),.5)}\n")
CSS_CAPA = ".beyin-sahne canvas{display:block;width:100%}\n"

ILK = ('<div class="ilk-ekran"><h1><span data-i18n="ke1">%s</span></h1><div class="eylem">'
       '<a class="pill vurgu" href="#teshis-formu"><span data-i18n="%s">%s</span> <span class="tus" aria-hidden="true">⏎</span></a>'
       '<p class="ne-olur"><span data-i18n="ke2">%s</span></p></div></div>') % (H1_TR, CTA_ANAHTAR, CTA_TR, NE_TR)
SAHNE_SONU = '<button class="beyin-dugme" data-b="oynat" type="button">▶</button></div></div>'
BEYIN_JS = '<script src="/beyin/beyin.js" defer></script></section>'

HERO_H1 = re.compile(r'<h1 data-giris="2">(<span data-i18n="k11">[^<]+</span>)</h1>')
HERO_CTA = ('<div class="eylem" data-giris="4"><a class="pill vurgu" href="#teshis-formu"><span data-i18n="%s">%s</span> '
            '<span class="tus" aria-hidden="true">⏎</span></a><details class="pencere">' % (CTA_ANAHTAR, CTA_TR))
VAKA_P = re.compile(r'<p><span data-i18n="(k\d+)">İlk vaka Başlangıç\'tan ayrıdır ve ücretsizdir: bir firma için bir kez\. [^<]*</span> <code class="k">Bodmxk4H</code></p>')
# SSS "Ne kadar tutar?" (şef EK 2 Eki, anayasa kural 6-7: varsayılan kullanıcının sözü). Kullanıcı 30 Eyl (birebir): "5.000 dolar aylık
# recla calıştırmanın bedeli bu hem de her müşteri için" (hafıza fiyat-5000-referans). Kurucunun zamanı anlatılmaz; Başlangıç'ın tutarı
# kullanıcı sözünde yok → uydurulmaz, görüşmede verilir. İkinci yol (fiyat sitede yazmaz) /karsilastirma #fiyat'ta.
# Fiyat dili (Strategic Marketing: ücret tahmini yeni aylık kârın %10-20'si Bodmxk4H · taban 5.000 $/ay, gider x3 FKndB1AL ·
# ölçülen yeni kârdan %10 performans payı vnigEOnG; saatlik ücret yok). Demetlerde [0] ilk eski, [1] "ayda 5.000 $" eski, [2] bugünkü dil;
# eski hâller kırmızı örnek olarak kalır.
FIYAT_TR = "Aylık abonelik ücreti, işinize getireceğimiz tahmini yeni aylık kârın %10-20'si; en az 5.000 $/ay. Ölçülen yeni kârdan %10 performans payı."
FIYAT_EN = "The monthly subscription fee is 10-20% of the estimated new monthly profit we bring to your business; at least $5,000 per month. A 10% performance share of the measured new profit."
SSS_TR = ("Teşhis ücretsiz. İlk vaka bir firma için bir kez ücretsiz. Başlangıç'ın ve aboneliğin fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
          "Teşhis ücretsiz. Aylık abonelik ayda 5.000 $. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
          "Teşhis ücretsiz. " + FIYAT_TR + " Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.")
SSS_EN = ("The diagnosis is free. The first case is free, once for one firm. The price of the Starter and of the subscription is given in the call, after the scope is written.",
          "The diagnosis is free. The monthly subscription is $5,000 a month. The Starter's price is given in the call, after the scope is written.",
          "The diagnosis is free. " + FIYAT_EN + " The Starter's price is given in the call, after the scope is written.")
ALT_JS = ('h=document.querySelector("#hero .pill")', 'h=document.querySelector(".ilk-ekran .pill")')


# Onarım 1 · fiyat dili tek (fiş madde 2): varsayılan kullanıcının sözü aylık abonelik 5.000 $ (hafıza fiyat-5000-referans; teklifte
# zaman anlatılmaz). Teklif bölümü cümlesi (k117) ve JSON-LD Service Offer açıklamaları SSS (k131) ile aynı dile. "sonuç primi" ve
# "ölçülen ek kârdan" çıkar; ikinci yol (fiyat sitede yazmaz) /karsilastirma #fiyat'ta (birleştirici B17). Sayfada seçim sorusu yok.
K117 = ("Fiyat kapsam yazıldıktan sonra görüşmede verilir. Kapsam görülmeden fiyat anlamlı değil; bu yüzden sayfada fiyat rakamı yok.",
        "Aylık abonelik ayda 5.000 $. Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.",
        FIYAT_TR + " Başlangıç'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir.")
K117_EN = ("The price is given in the call, after the scope is written. Without the scope a price means nothing, so there are no prices on this page.",
           "The monthly subscription is $5,000 a month. The Starter's price is given in the call, after the scope is written.",
           FIYAT_EN + " The Starter's price is given in the call, after the scope is written.")
K169 = ("Ad, telefon, işletme adı. Ücretsiz, bir kez, yükümlülük yok.", "Ad, telefon, işletme adı. " + SSS_TR[1], "Ad, telefon, işletme adı. " + SSS_TR[2])
K169_EN = ("Name, phone, business name. Free, once, no obligation.", "Name, phone, business name. " + SSS_EN[1], "Name, phone, business name. " + SSS_EN[2])
# yeni k117 cümlesi SSS (k131) cümlesinin içinde de geçer: eşleme anahtarla (görünür span + TR/EN sözlük satırı)
FIYAT = [
    ("k117 görünür", 'data-i18n="k117">' + K117[0] + '<', 'data-i18n="k117">' + K117[2] + '<', 1),
    ("k117 TR sözlük", '"k117": "' + K117[0] + '"', '"k117": "' + K117[2] + '"', 1),
    ("k117 EN sözlük", '"k117": "' + K117_EN[0] + '"', '"k117": "' + K117_EN[2] + '"', 1),
    ("JSON-LD Başlangıç", '"name":"Başlangıç","description":"Fiyat kapsam yazıldıktan sonra görüşmede verilir; hedef tutarsa sonuç primi. Reklam bütçesi hariç."',
     '"name":"Başlangıç","description":"Başlangıç\'ın fiyatı kapsam yazıldıktan sonra görüşmede verilir. Reklam bütçesi hariç."', 1),
    ("JSON-LD Profesyonel", '"name":"Profesyonel","description":"Aylık abonelik, ay-be-ay; fiyat ölçülen ek kârdan hesaplanır. Reklam bütçesi hariç."',
     '"name":"Profesyonel","price":"5000","priceCurrency":"USD","priceSpecification":{"@type":"UnitPriceSpecification","price":"5000",'
     '"minPrice":"5000","priceCurrency":"USD","unitCode":"MON"},"description":"' + FIYAT_TR + ' Ay-be-ay; reklam bütçesi hariç."', 1),
    # teşhis formunun alt satırı (k169): ücretsiz olan yalnız teşhis; fiyat cümlesi SSS ile birebir
    ("k169 görünür", 'data-i18n="k169">' + K169[0] + '<', 'data-i18n="k169">' + K169[2] + '<', 1),
    ("k169 TR sözlük", '"k169": "' + K169[0] + '"', '"k169": "' + K169[2] + '"', 1),
    ("k169 EN sözlük", '"k169": "' + K169_EN[0] + '"', '"k169": "' + K169_EN[2] + '"', 1),
]
# "ayda 5.000 $" dilinden bugünkü dile (eski hâl kırmızı örnek; FIYAT'ın eski kalıpları ayrı kalır)
_PRO_5000 = ('"name":"Profesyonel","price":"5000","priceCurrency":"USD","priceSpecification":{"@type":"UnitPriceSpecification","price":"5000",'
             '"priceCurrency":"USD","unitCode":"MON"},"description":"Aylık abonelik ayda 5.000 $. Ay-be-ay; reklam bütçesi hariç."')
FIYAT_5000 = [
    ("k117 görünür", 'data-i18n="k117">' + K117[1] + '<', 'data-i18n="k117">' + K117[2] + '<', 1),
    ("k117 TR sözlük", '"k117": "' + K117[1] + '"', '"k117": "' + K117[2] + '"', 1),
    ("k117 EN sözlük", '"k117": "' + K117_EN[1] + '"', '"k117": "' + K117_EN[2] + '"', 1),
    ("JSON-LD Profesyonel", _PRO_5000, FIYAT[4][2], 1),
    ("k169 görünür", 'data-i18n="k169">' + K169[1] + '<', 'data-i18n="k169">' + K169[2] + '<', 1),
    ("k169 TR sözlük", '"k169": "' + K169[1] + '"', '"k169": "' + K169[2] + '"', 1),
    ("k169 EN sözlük", '"k169": "' + K169_EN[1] + '"', '"k169": "' + K169_EN[2] + '"', 1),
    ("SSS TR", SSS_TR[1], SSS_TR[2], 3),
    ("SSS EN", SSS_EN[1], SSS_EN[2], 1),
]
ESKI_5000 = re.compile(r"ayda 5\.000 \$\.|\$5,000 a month\.")


def fiyat(s):
    """Fiyat dili yaması; uygulanmışsa değişen 0. Kısmen uygulanmışsa DURUR."""
    for ad, eski, yeni, n in FIYAT_5000:
        if eski in s: s = s.replace(eski, yeni)
    for ad, eski, yeni, n in FIYAT:
        if s.count(yeni) == n and eski not in s: continue
        s = _bir(s, eski, yeni, n, "fiyat " + ad)
    return s



def tanim(s):
    """Tanım satırı (k11) + Başlangıç teklifi tek sonuç; uygulanmışsa değişen 0, kısmen uygulanmışsa DURUR."""
    for ad, eski, yeni in (("tanım TR", TANIM_ESKI[0], TANIM_TR), ("tanım EN", TANIM_ESKI[1], TANIM_EN),
                           ("teklif TR", TEKLIF_ESKI[0], TEKLIF_YENI[0]), ("teklif EN", TEKLIF_ESKI[1], TEKLIF_YENI[1])):
        n = 2 if ad == "tanım TR" or ad == "teklif TR" else 1   # TR: görünür span + TR sözlük · EN: EN sözlük
        if s.count(yeni) == n and eski not in s: continue
        s = _bir(s, eski, yeni, n, ad)
    return s

class Durdu(Exception):
    pass


# ── GİZLİLİK süzgeci (şef 18:1x kuralı, PARALEL-E-DALGASI.md "GİZLİLİK"): tek prototip adresi herkese açık. Yayına giden sayfada
#    iç dosya yolu, "(Mac'te)", iç defter/fiş başlığı, commit kısaltması, kullanıcı saat damgası 0. Süzgeç her koşuda (yama uygulanmış
#    olsa da) son adım: <style>, <script> ve HTML yorumlarından İÇ NOT taşıyanlar (YORUM_IC deseni: kullanıcı/şef sözü, tarih-saat, fiş ·
#    onarım · denetçi kodu, iç yol) çıkar; ötekiler kalır (ortak üreticilerin bayt eşitlik kapıları, ör. kur_ppb --sina, bozulmasın).
#    Betikler yorumdan önce/sonra node --check ile sınanır (sözdizimi bozulursa DURUR). Sonra bütün dosyada SIZINTI desenleri sayılır:
#    0 değilse DURUR.
SIZINTI = [
    ("iç yol", re.compile(r"Bilinc/|Robotlar/|/Users/|plan-anlik|fisler/|eylem-defteri|Masters/|\.md:\d")),
    ("Mac'te", re.compile(r"\(Mac'te\)|Mac'te\b")),
    ("iç defter/fiş başlığı", re.compile(r"(?:LOCAL|WORKTREE|DENETİM|ÜRETİM|ONARIM) · |\bTEK A\b|E-ADIMI|PARALEL-E|SONUC\.md|DENETCI-HUKUM")),
    # kullanıcı/şef sözünün saati ("kullanıcı 06:5x", "şef 18:1x") ve iç kısaltma saat "04:5x". Sayfanın kendi ölçüm saatleri
    # ("Basım anı: 24 Eyl 21:11", denetçi kaydı "(28 Eyl 01:29)") herkese açık veridir, sayılmaz.
    ("kullanıcı saat damgası", re.compile(r"(?:kullanıcı|Kullanıcı|şef|Şef|user)[^<>\n]{0,40}?\d{1,2}:\d[\dx](?![\d])|\b\d{1,2}:\dx\b")),
    ("commit kısaltması", re.compile(r"(?<![#\w-])@?(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,10}(?![\w-])")),
]


YORUM_IC = re.compile(r"kullanıcı|Kullanıcı|şef|Şef|\b\d{1,2} (?:Eyl|Eki)\b|\b\d{1,2}:\d[\dx]\b|[Oo]narım|ONARIM|denetçi|[Ff]iş\b|SONUC|PR #?\d|"
                      r"Bilinc/|Robotlar/|/Users/|plan-anlik|fisler/|eylem-defteri|Mac'te|LOCAL ·|WORKTREE ·|DENETİM ·|"
                      # Onarım 1 (denetçi incomplete): anayasa S-kodu ("S15-2"), iç iş kodu ("C2 onarım", "Y4 ·", "F1:") ve
                      # "<gün> Eyl|Eki <saat>" kalıbı da iç nottur.
                      r"\bS\d{1,2}\b|\b[A-Z]\d{1,2} (?:onarım|·)|\b[A-Z]\d{1,2}:(?!\d)|\b\d{1,2} (?:Eyl|Eki) \d{1,2}:\d")


# Kimlikli bloklar (<style id="pb2-site"> · <script id="pb2-site-js"> · pb2-css · bb-css) ortak üreticilerin (kur_pb_v2_site · kur_ppb ·
# kur_tek_sahne). Onarım 1: yayına giden bu sayfada onların iç notları da süzülür (kaynakta temizlik birleştiricinin B21'i); bu yüzden
# kur_anasayfa_e.py son basımda EN SON koşar (parca/anasayfa.json istek 2). ortak_ic_not() kalanı raporlar (beklenen 0).
ORTAK_BLOK = re.compile(r'\bid="(?:pb2-|bb-)')


def ortak_ic_not(s):
    """Ortak (kimlikli) bloklarda kalan iç not yorumları: (blok kimliği, yorum) listesi. Ana sayfa sahibi değiştirmez, raporlar."""
    o = []
    for m in re.finditer(r'<(style|script)\b([^>]*)>([\s\S]*?)</\1>', s):
        if not ORTAK_BLOK.search(m.group(2)): continue
        for c in re.findall(r'/\*[\s\S]*?\*/|(?<![:"\'\\/])//[^\n]*', m.group(3)):
            if _ic_not(c): o.append((re.search(r'id="([^"]+)"', m.group(2)).group(1), c.strip()[:120]))
    return o


def _ic_not(yorum):
    return bool(YORUM_IC.search(yorum) or any(p.search(yorum) for _, p in SIZINTI))


def _js_yorumsuz(js):
    """JS kaynağından yorumları çıkarır; dizge, şablon ve düzenli ifade değişmezlerine dokunmaz (ön-karakter sezgisi)."""
    o, i, n, son = [], 0, len(js), ""   # son = son anlamlı karakter (regex mi bölme mi kararı)
    while i < n:
        c = js[i]
        if c in "\"'`":
            j = i + 1
            while j < n and js[j] != c:
                j += 2 if js[j] == "\\" else 1
            o.append(js[i:j + 1]); i = j + 1; son = c; continue
        if c == "/" and i + 1 < n and js[i + 1] == "/":
            j = js.find("\n", i); j = n if j < 0 else j
            if not _ic_not(js[i:j]): o.append(js[i:j])
            i = j; continue
        if c == "/" and i + 1 < n and js[i + 1] == "*":
            j = js.find("*/", i + 2)
            if j < 0: raise Durdu("kapanmayan JS yorumu")
            o.append(" " if _ic_not(js[i:j + 2]) else js[i:j + 2]); i = j + 2; continue
        if c == "/":
            onceki = "".join(o[-24:]).rstrip()
            kelime = re.search(r"(\w+)$", onceki)
            if not onceki or onceki[-1] in "(,=:[!&|?{};+-*%<>~^" or (kelime and kelime.group(1) in ("return", "typeof", "case", "in", "of", "void", "delete", "new")):
                j, sinif = i + 1, False
                while j < n and (js[j] != "/" or sinif):
                    if js[j] == "\\": j += 2; continue
                    if js[j] == "[": sinif = True
                    elif js[j] == "]": sinif = False
                    j += 1
                o.append(js[i:j + 1]); i = j + 1; son = "/"; continue
        o.append(c)
        if not c.isspace(): son = c
        i += 1
    return "".join(o)


def _node_tamam(js):
    import subprocess, tempfile, os
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(js); ad = f.name
    try:
        return subprocess.run(["node", "--check", ad], capture_output=True).returncode == 0
    finally:
        os.unlink(ad)


def suz(s):
    """GİZLİLİK süzgeci. Döner: (yeni metin, çıkan yorum sayısı)."""
    say = [0]

    def stil(m):
        ic = re.sub(r"/\*[\s\S]*?\*/", lambda x: (say.__setitem__(0, say[0] + 1), "")[1] if _ic_not(x.group(0)) else x.group(0), m.group(2))
        return m.group(1) + ic + m.group(3)
    s = re.sub(r"(<style\b[^>]*>)([\s\S]*?)(</style>)", stil, s)

    def betik(m):
        if "ld+json" in m.group(1) or not m.group(2).strip(): return m.group(0)
        ic = m.group(2)
        if "//" not in ic and "/*" not in ic: return m.group(0)
        y = _js_yorumsuz(ic)
        if y == ic: return m.group(0)
        if _node_tamam(ic) and not _node_tamam(y):
            raise Durdu("yorum çıkarınca betik bozuldu: %r" % ic[:80])
        say[0] += 1
        return m.group(1) + y + m.group(3)
    s = re.sub(r"(<script\b[^>]*>)([\s\S]*?)(</script>)", betik, s)

    def html_yorum(m):
        if _ic_not(m.group(0)): say[0] += 1; return ""
        return m.group(0)
    s = re.sub(r"<!--[\s\S]*?-->", html_yorum, s)
    return s, say[0]


def sizinti(s):
    return [(ad, x.group(0), s[max(0, x.start() - 40):x.end() + 20]) for ad, p in SIZINTI for x in p.finditer(s)]


def _bir(s, eski, yeni, n=1, ad=""):
    c = s.count(eski)
    if c != n:
        raise Durdu("%s: beklenen %d, bulunan %d (%r)" % (ad, n, c, eski[:70]))
    return s.replace(eski, yeni)


# SSS altı: yapay zekâ ajanlarına /developers bağı + "Son güncelleme" (tarih kur_ortak.sayfa_tarihi kuralıyla; metin parçasında bitişik,
#   ayrı <time> öğesi yok) · FAQPage düğümüne aynı günün dateModified'ı. Tekrar koşturulabilir: blok varsa yalnız tarih tazelenir.
SSS_SON = '</section><section class="bolum" id="hakkimizda">'
DEV_TR, DEV_EN = "Geliştiriciler ve yapay zekâ yazılımları için rehber: ", "Guide for AI agents: "
SSS_ALT = ('<p class="aciklama sss-alt" style="margin-top:10px"><span data-i18n="ke3">%s</span><a href="/developers">/developers</a></p>'
           '<p class="aciklama sss-alt">Son güncelleme: @@TARIH@@</p>') % DEV_TR
FAQ_ID = '"@type":"FAQPage","@id":"https://recla.app/#sss",'


def sss_alt(s):
    if 'class="aciklama sss-alt"' not in s:
        s = _bir(s, SSS_SON, SSS_ALT + SSS_SON, 1, "SSS altı")
        s = _bir(s, 'var TR={', 'var TR={"ke3": %s, ' % json.dumps(DEV_TR, ensure_ascii=False), 1, "TR sözlüğü ke3")
        s = _bir(s, ', EN={', ', EN={"ke3": %s, ' % json.dumps(DEV_EN, ensure_ascii=False), 1, "EN sözlüğü ke3")
    if FAQ_ID + '"dateModified"' not in s:
        s = _bir(s, FAQ_ID, FAQ_ID + '"dateModified":"2000-01-01",', 1, "FAQPage dateModified")
    s = s.replace("Son güncelleme: @@TARIH@@", "Son güncelleme: 1 Ocak 2000")
    sys.path.insert(0, str(K / "tools/kur"))
    from kur_ortak import sayfa_tarihi, tarih_yaz
    return tarih_yaz(s, sayfa_tarihi("index.html", s))[0]

def uygula(s):
    """Yama (uygulanmamışsa) + GİZLİLİK süzgeci (her koşuda). İkinci koşuda değişen 0."""
    if 'class="ilk-ekran"' not in s:
        s = yama(s)
    s = fiyat(s)
    s = tanim(s)
    s = sss_alt(s)
    s, _ = suz(s)
    z = sizinti(s)
    if z:
        raise Durdu("süzgeçten sonra sızıntı %d: %s" % (len(z), "; ".join("%s %r" % (a, c) for a, _, c in z[:4])))
    return s


def yama(s):
    s = _bir(s, CSS_CAPA, CSS_CAPA + CSS, 1, "css")
    s = _bir(s, SAHNE_SONU + BEYIN_JS, SAHNE_SONU + ILK + BEYIN_JS, 1, "ilk ekran")
    if len(HERO_H1.findall(s)) != 1:
        raise Durdu("hero h1: beklenen 1, bulunan %d" % len(HERO_H1.findall(s)))
    s = HERO_H1.sub(r'<p class="giris-cumle" data-giris="2">\1</p>', s)
    s = _bir(s, HERO_CTA, '<div class="eylem" data-giris="4"><details class="pencere">', 1, "hero çağrısı")
    v = VAKA_P.findall(s)
    if len(v) != 1:
        raise Durdu("ilk vaka paragrafı: beklenen 1, bulunan %d" % len(v))
    s = VAKA_P.sub("", s)
    for dil in ("TR", "EN"):
        e = re.search(r'"%s": "(?:[^"\\]|\\.)*", ' % v[0], s[s.index(" %s={" % dil if dil == "EN" else "var TR={"):])
        if not e:
            raise Durdu("sözlük %s: %s yok" % (dil, v[0]))
        s = _bir(s, e.group(0), "", 1, "sözlük %s %s" % (dil, v[0]))
    s = _bir(s, SSS_TR[0], SSS_TR[1], 3, "SSS TR (JSON-LD + görünür + sözlük)")
    s = _bir(s, SSS_EN[0], SSS_EN[1], 1, "SSS EN")
    s = _bir(s, 'var TR={', 'var TR={"ke1": %s, "ke2": %s, ' % (json.dumps(H1_TR, ensure_ascii=False), json.dumps(NE_TR, ensure_ascii=False)), 1, "TR sözlüğü")
    s = _bir(s, ', EN={', ', EN={"ke1": %s, "ke2": %s, ' % (json.dumps(H1_EN, ensure_ascii=False), json.dumps(NE_EN, ensure_ascii=False)), 1, "EN sözlüğü")
    s = _bir(s, ALT_JS[0], ALT_JS[1], 1, "alt çubuk izleyicisi")
    return s


def sina(s):
    """Uygulanmış sayfa için ölçütler. Boş liste = geçer."""
    b = []
    govde = s.split('</style>')[-1]
    gov = re.sub(r'<script[\s>][\s\S]*?</script>', ' ', govde)
    if len(re.findall(r'<h1\b', gov)) != 1: b.append("h1 sayısı 1 değil")
    i_b, i_i, i_h = gov.find('id="beyin"'), gov.find('class="ilk-ekran"'), gov.find('id="hero"')
    if not (0 <= i_b < i_i < i_h): b.append("sıra: Recla Beyni → ilk ekran → hero değil (S5)")
    ilk = re.search(r'<div class="ilk-ekran">[\s\S]*?</div></div>', gov)
    if not ilk: b.append("ilk ekran bloğu yok")
    else:
        h1 = re.search(r'<h1><span data-i18n="ke1">([^<]+)</span></h1>', ilk.group(0))
        if not h1 or len(h1.group(1).split()) > 7: b.append("ilk ekran h1 yok ya da 7 kelimeden uzun (K96)")
        c = re.findall(r'<a class="pill vurgu" href="([^"]+)"', ilk.group(0))
        if c != ["#teshis-formu"]: b.append("ilk ekranda tek birincil çağrı #teshis-formu değil: %s" % c)
        if '<code class="k">' in ilk.group(0): b.append("ilk ekranda kaynak izi kodu var")
    hero = re.search(r'<section class="hero hero-v6" id="hero">[\s\S]*?</section>', gov)
    if hero and 'class="pill' in hero.group(0): b.append("hero'da ikinci çağrı (aynı ekranda iki çağrı)")
    if re.search(r'[İi]lk vaka[^.]*ücretsiz|first case is (separate from the Starter and )?free', s): b.append('"ilk vaka ücretsiz" cümlesi duruyor (29 Eyl kararı)')
    if 'querySelector(".ilk-ekran .pill")' not in s: b.append("alt çubuk ilk ekran çağrısını izlemiyor")
    s_ = s.replace(K169[2], "").replace(K169_EN[2], "")   # k169 alt satırı fiyat cümlesini taşır; SSS sayımı onsuz
    if s_.count(SSS_TR[2]) != 3 or s_.count(SSS_EN[2]) != 1: b.append("SSS fiyat cümlesi ders fiyat kuralıyla değil: TR %d/3 · EN %d/1" % (s_.count(SSS_TR[2]), s_.count(SSS_EN[2])))
    if ESKI_5000.search(s): b.append("fiyat dili: eski 'ayda 5.000 $' cümlesi duruyor")
    if '"minPrice":"5000"' not in s: b.append("JSON-LD Offer: taban (minPrice 5000) yok")
    if 'querySelector("#hero .pill")' in s: b.append("alt çubuk hâlâ #hero .pill izliyor (öğe yok → çubuk hep gizli)")
    if '<a href="/developers">/developers</a>' not in gov or not re.search(r'<p class="aciklama sss-alt">Son güncelleme: \d{1,2} \S+ \d{4}</p>', gov): b.append("SSS altı: /developers bağı ya da Son güncelleme yok")
    if not re.search(r'"@type":"FAQPage","@id":"https://recla.app/#sss","dateModified":"\d{4}-\d\d-\d\d"', s): b.append("FAQPage dateModified yok")
    z = sizinti(s)
    if z: b.append("GİZLİLİK sızıntısı %d: %s" % (len(z), "; ".join("%s %r" % (a, c) for a, _, c in z[:3])))
    for st in re.findall(r"<style\b(?![^>]*\bid=\"(?:pb2-|bb-))[^>]*>([\s\S]*?)</style>", s):
        if any(_ic_not(c) for c in re.findall(r"/\*[\s\S]*?\*/", st)): b.append("<style> içinde iç not taşıyan yorum kaldı"); break
    yorumlar = [c for st in re.findall(r"<style\b[^>]*>([\s\S]*?)</style>", s) for c in re.findall(r"/\*[\s\S]*?\*/", st)]
    for at, js in re.findall(r"<script\b([^>]*)>([\s\S]*?)</script>", s):
        if "ld+json" not in at: yorumlar += re.findall(r"(?<![:\"'\\/])//[^\n]*|/\*[\s\S]*?\*/", js)
    yorumlar += re.findall(r"<!--[\s\S]*?-->", s)
    ic = [c.strip()[:60] for c in yorumlar if _ic_not(c)]
    if ic: b.append("yayında iç not taşıyan yorum %d (ortak bloklar dahil): %s" % (len(ic), ic[:3]))
    for ad, eski, yeni, n in FIYAT:
        if s.count(yeni) != n or eski in s: b.append("fiyat dili: %s SSS ile aynı değil" % ad)
    if re.search(r"sonuç primi|ölçülen ek kâr|fiyat rakamı yok|no prices on this page", s): b.append("fiyat dili: eski fiyat sözü duruyor")
    hero_ = re.search(r'<p class="giris-cumle" data-giris="2"><span data-i18n="(k\d+)">([^<]+)</span></p>', gov)
    if not hero_ or hero_.group(2) != TANIM_TR: b.append("tanım satırı kullanıcının cümlesi değil (B58)")
    if s.count(TANIM_TR) != 2 or s.count(TANIM_EN) != 1: b.append("tanım satırı TR %d/2 · EN %d/1 (görünür + iki sözlük)" % (s.count(TANIM_TR), s.count(TANIM_EN)))
    if any(x in s for x in TANIM_ESKI): b.append("eski tanım cümlesi duruyor")
    if re.search(r"[^.;]*(?:kanıtlandı|kanıtlı|proven)[^.;]*\bbil(?:en|ir)\b|\bbil(?:en|ir)\b[^.;]*(?:kanıtlandı|kanıtlı|proven)", s): b.append('"işi bilen" kanıt sözüyle aynı cümlede')
    if re.search(r"ya da harita aramasında görünürlük|or visibility in map search|Hangisinin kurulacağı teşhiste önerilir", s): b.append("Başlangıç teklifi birden çok sonuç sayıyor (rRE438X3)")
    if re.search(r'müşteri', re.sub(r'<script[\s>][\s\S]*?</script>|<style[\s>][\s\S]*?</style>', ' ', s), re.I): b.append('"müşteri" kelimesi')
    m = re.search(r'var TR=(\{.*?\}), EN=(\{.*?\});', s, flags=re.S)
    try:
        TR, EN = json.loads(m.group(1)), json.loads(m.group(2))
        for k_ in ("ke1", "ke2"):
            if k_ not in TR or k_ not in EN: b.append("sözlükte %s yok" % k_)
        kull = set(re.findall(r'data-i18n="(k[\w]+)"', gov))
        eksik = [x for x in kull if x not in TR or x not in EN]
        if eksik: b.append("sözlükte olmayan anahtar: %s" % eksik[:5])
    except Exception as e:
        b.append("sözlük okunamadı: %s" % e)
    return b


def main(argv):
    yol = K / "index.html"
    if "--yol" in argv: yol = pathlib.Path(argv[argv.index("--yol") + 1])
    s = yol.read_text(encoding="utf-8")
    if "--sina" in argv:
        b = sina(s)
        # kırmızı örnek: yama öncesi hâl (yamayı geri saran mutasyonlar) her biri en az bir ölçütte düşmeli
        kirmizi = {
            "ilk ekran yok": s.replace('<div class="ilk-ekran">', '<div class="ilk-ekran-x">'),
            "hero'ya ikinci çağrı": s.replace('<div class="eylem" data-giris="4"><details', '<div class="eylem" data-giris="4"><a class="pill vurgu" href="#teshis-formu">x</a><details'),
            "ilk vaka ücretsiz geri gelir": s.replace("Teşhis ücretsiz. Aylık", "Teşhis ücretsiz. İlk vaka bir firma için bir kez ücretsiz. Aylık", 1),
            "fiyat cümlesi kullanıcı sözünden sapar": s.replace("en az 5.000 $/ay", "en az 4.000 $/ay", 1),
            "uzun başlık": s.replace(H1_TR + "</span></h1>", "Adını yapay zekâ cevaplarına taşımak için eksik olanı ölçer, onayınla sırasıyla kurarım.</span></h1>", 1),
            "ikinci h1": s.replace('<p class="giris-cumle" data-giris="2">', '<h1 data-giris="2">', 1),
            "alt çubuk eski izleyici": s.replace(ALT_JS[1], ALT_JS[0]),
            "CSS yorumunda kullanıcı saati": s.replace("</style>", "/* kullanıcı 06:5x istedi */</style>", 1),
            "JS yorumunda iç yol": s.replace("<script>", "<script>// bkz Bilinc/orkestra/plan-anlik/x.md:12\n", 1),
            "görünür metinde commit": s.replace("Sık sorulanlar</span>", "Sık sorulanlar 7e51674d</span>", 1),
            "HTML yorumunda fiş başlığı": s.replace("<main", "<!-- LOCAL · tek prototip --><main", 1),
            "ortak blokta S-kodu yorumu": s.replace('<script id="pb2-site-js">', '<script id="pb2-site-js">// S15-2: menü sırası\n', 1),
            "sayfa betiğinde F1: yorumu": s.replace("<script>", "<script>// F1: zemin denemesi\n", 1),
            "ortak blokta iş kodu yorumu": s.replace('<script id="pb2-site-js">', '<script id="pb2-site-js">/* C2 onarım 1 · Y4 */', 1),
            "yorumda gün-ay-saat": s.replace("</style>", "/* tip referansı (28 Eyl 04:55) */</style>", 1),
            "k117 eski cümle": s.replace(FIYAT[0][2], FIYAT[0][1], 1),
            **{"%s 'ayda 5.000 $' geri gelir" % ad: s.replace(yeni, eski, 1) for ad, eski, yeni, n in FIYAT_5000},
            "JSON-LD minPrice düşer": s.replace('"minPrice":"5000",', '', 1),
            "k117 EN eski cümle": s.replace(FIYAT[2][2], FIYAT[2][1], 1),
            "JSON-LD sonuç primi": s.replace(FIYAT[3][2], FIYAT[3][1], 1),
            "JSON-LD Profesyonel ek kâr": s.replace(FIYAT[4][2], FIYAT[4][1], 1),
            "SSS altında /developers yok": s.replace('<a href="/developers">/developers</a>', '', 1),
            "Son güncelleme ayrı time öğesi": re.sub(r'Son güncelleme: (\d{1,2} \S+ \d{4})', r'Son güncelleme: <time>\1</time>', s, count=1),
            "FAQPage dateModified yok": re.sub(r'("@id":"https://recla.app/#sss",)"dateModified":"[\d-]+",', r'\1', s, count=1),
            "k169 'Ücretsiz, bir kez' geri gelir": s.replace(FIYAT[5][2], FIYAT[5][1], 1),
            "k169 EN 'Free, once' geri gelir": s.replace(FIYAT[7][2], FIYAT[7][1], 1),
            "tanım satırı eski cümleye döner": s.replace(TANIM_TR, TANIM_ESKI[0], 1),
            "tanım EN eski cümleye döner": s.replace(TANIM_EN, TANIM_ESKI[1], 1),
            "tanım cümlesi kısalır": s.replace(TANIM_TR, TANIM_TR.replace("; ücretini getirdiği yeni kârdan alır", ""), 1),
            "işi bilen kanıtlandı diye sunulur": s.replace(TANIM_TR, TANIM_TR.replace("derslerinden bilen", "derslerinden kanıtlandığı gibi bilen"), 1),
            "teklif üç sonuç sayar": s.replace(TEKLIF_YENI[0], TEKLIF_ESKI[0], 1),
        }
        # süzgecin kendisi de sınanır: sızıntılı yorum süzgeçten geçince kalmamalı (görünür metindeki commit süzülmez, kapı yakalar)
        for ad in ("CSS yorumunda kullanıcı saati", "JS yorumunda iç yol", "HTML yorumunda fiş başlığı", "ortak blokta S-kodu yorumu",
                   "sayfa betiğinde F1: yorumu", "ortak blokta iş kodu yorumu", "yorumda gün-ay-saat"):
            if sizinti(suz(kirmizi[ad])[0]) or sina(suz(kirmizi[ad])[0]): b.append("süzgeç kör: %s" % ad)
        kor = [ad for ad, h in kirmizi.items() if h == s or not sina(h)]
        for bk, c in ortak_ic_not(s): print("ortak blok iç notu (kaynağında temizlenmeli, ana sayfa dokunmaz): %s · %s" % (bk, c))
        print("sına: %s · kırmızı %d/%d düştü%s" % ("GEÇTİ" if not b else "KALDI " + "; ".join(b), len(kirmizi) - len(kor), len(kirmizi),
              (" · KÖR: " + ", ".join(kor)) if kor else ""))
        return 0 if not b and not kor else 1
    try:
        y = uygula(s)
    except Durdu as e:
        print("DURDU (yazılmadı):", e); return 1
    if y == s:
        print("değişen 0 (yama zaten uygulanmış)"); return 0
    b = sina(y)
    if b:
        print("DURDU (yazılmadı), yama sonrası ölçüt:", "; ".join(b)); return 1
    yol.write_text(y, encoding="utf-8")
    print("yazıldı: %s (%d → %d bayt)" % (yol, len(s.encode()), len(y.encode())))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
