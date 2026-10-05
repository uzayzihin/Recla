# -*- coding: utf-8 -*-
"""Site geneli "müşteri" kelimesi (Aşama 1b, 3 Eki 2026 · fiş Bilinc/orkestra/fisler/uretilen/20261003-1916-a-ama-1b-pr-130-st-ne-kaynak-i.md).

Karar: kullanıcı 1 Eki 00:4x "bizde musterilere bir daha musteri demicez" (hafıza musteri-kelimesi-yok). Ana sayfa Aşama 1'de
(PR #130) iki karşılıkla çevrildi (COPY-SM 02-TASLAKLAR.md:10-11 "alıcı"; 20261003-COPY-SM-SONUC.md bulgu 3 "iş ortağı"):
  A · işletmenin müşterisi (reklamı gören, arayan, randevu alan kişi) → "alıcı"     ("Alıcı kaçağı teşhisi", "alıcı bulma")
  O · Recla'nın (ya da ajans kuranın) müşterisi (sonucu, sitesi, adı, portalı) → "iş ortağı"   ("iş ortağı sonucu")
Bu tablo aynı iki karşılığı öteki 61 sayfaya uygular. YALNIZ KELİME değişir (fiş: yeni cümle 0); ek, karşılığın ünlü uyumuyla
yazılır (müşteriye → alıcıya · iş ortağına). Kelime değişince cümle bozulan ya da kelime bir ölçüm kaydının, üçüncü tarafın
özel adının parçası olan yerler KORUNAN listesinde: değişmez, sayımda ayrı gösterilir (SONUC'ta satır satır).

Yol (zincir_metin · dogruluk_metin · k59_metin ile aynı): üreticisi bugünkü diskte basamayan sayfalar var (kur_cevap site kapısı);
tablo hem basılı sayfalara (sitemap'teki 61 adres + /yatirimci + llms.txt) hem kaynaklarına (cevap-ek/*.json, cevap_metin.py,
üretici .py dosyaları) uygulanır. Kayıtlardan gelen metin (robot görev adları, günlük satırları) basılırken kur_ortak.yayin_metni
üzerinden aynı tablodan geçer (bkz. cevir()).

Kullanım: python3 tools/kur/musteri_metin.py --say [kök]   (görünür metinde kalan "müşteri"; KORUNAN dışında varsa çıkış 1)
          python3 tools/kur/musteri_metin.py --uygula      (tabloyu basılı + kaynak dosyalara uygular)
          python3 tools/kur/musteri_metin.py --sina        (kırmızı örnek çevrilir, yeşil örnek değişmez, tablo tutarlı)
"""
import html, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]

# Kelimenin biçimleri → iki karşılık. "iş ortağı" tamlama olduğu için durum ekleri -n- ile gelir (iş ortağına, iş ortağını).
BICIM = {
    "müşteri":       ("alıcı",       "iş ortağı"),
    "müşteriyi":     ("alıcıyı",     "iş ortağını"),
    "müşteriye":     ("alıcıya",     "iş ortağına"),
    "müşterinin":    ("alıcının",    "iş ortağının"),
    "müşteride":     ("alıcıda",     "iş ortağında"),
    "müşteriden":    ("alıcıdan",    "iş ortağından"),
    "müşterisi":     ("alıcısı",     "iş ortağı"),
    "müşterisini":   ("alıcısını",   "iş ortağını"),
    "müşterisine":   ("alıcısına",   "iş ortağına"),
    "müşteriler":    ("alıcılar",    "iş ortakları"),
    "müşterileri":   ("alıcıları",   "iş ortakları"),        # iyelik ("Recla bunu müşterileri için")
    "müşterilerin":  ("alıcıların",  "iş ortaklarının"),
    "müşterilerde":  ("alıcılarda",  "iş ortaklarında"),
    "müşterilerimi": ("alıcılarımı", "iş ortaklarımı"),
    "müşterin":      ("alıcın",      "iş ortağın"),
    "müşterinle":    ("alıcınla",    "iş ortağınla"),
    "müşterimi":     ("alıcımı",     "iş ortağımı"),
    # canlı kayıt metni için (js_cevirici) olası biçimler
    "müşterilere":    ("alıcılara",    "iş ortaklarına"),
    "müşterilerden":  ("alıcılardan",  "iş ortaklarından"),
    "müşterilerle":   ("alıcılarla",   "iş ortaklarıyla"),
    "müşterilerinki": ("alıcılarınki", "iş ortaklarınınki"),
    "müşterilerimiz": ("alıcılarımız", "iş ortaklarımız"),
    "müşteriyle":     ("alıcıyla",     "iş ortağıyla"),
    "müşterisinin":   ("alıcısının",   "iş ortağının"),
    "müşterimiz":     ("alıcımız",     "iş ortağımız"),
    "müşteriniz":     ("alıcınız",     "iş ortağınız"),
    "müşterinizin":   ("alıcınızın",   "iş ortağınızın"),
}
_KELIME = re.compile(r"(?<![A-Za-zçğıöşüÇĞİÖŞÜ])([Mm]üşteri[a-zçğıöşü]*)")

def _buyuk(s):
    return {"i": "İ", "ı": "I"}.get(s[0], s[0].upper()) + s[1:]

def _cevir_ifade(ifade, anlam):
    """İfadenin içindeki her müşteri biçimini anlamın (A/O) karşılığıyla değiştirir."""
    def f(m):
        w = m.group(1); kucuk = "m" + w[1:]
        if kucuk not in BICIM:
            raise KeyError("musteri_metin: '%s' biçimi tabloda yok" % w)
        y = BICIM[kucuk][0 if anlam == "A" else 1]
        return _buyuk(y) if w[0] == "M" else y
    return _KELIME.sub(f, ifade)

# (ifade, anlam). İfade sayfadaki birebir parça; içindeki müşteri biçimi anlamın karşılığına döner. Uzun ifade önce uygulanır
# (tablo uzunluğa göre sıralanır). Büyük harfle başlayan biçim kendiliğinden eklenir.
IFADE = [
    # ---- O · Recla'nın (ya da ajans kuranın) müşterisi ----
    ("müşteri sonucu", "O"), ("müşteri sonucum", "O"), ("müşteri sonucun", "O"), ("müşteri sonucunuz", "O"),
    ("müşteri sonucudur", "O"), ("müşteri sitesine", "O"), ("hiçbir müşteriye", "O"), ("hiçbir müşteride", "O"),
    ("bir müşteride", "O"), ("bir müşteri değil", "O"), ("müşterinin sitesine", "O"), ("müşterinin sitesinde", "O"),
    ("müşterinin sayfasıydı", "O"), ("müşteri adı", "O"), ("müşteri adları", "O"), ("müşterileri için henüz", "O"),
    ("kendi müşterisini", "O"), ("müşterisine satacağı", "O"), ("Recla'nın müşterisi", "O"), ("Recla’nın müşterisi", "O"),
    ("ödeyen müşteri", "O"), ("müşteri defteri", "O"), ("müşteri portal", "O"), ("Müşteri Teslim Robotu", "O"),
    ("müşteri vakası", "O"), ("müşteri onayı", "O"), ("müşterinin adı", "O"), ("müşterinin sözü", "O"),
    ("müşteri verisi", "O"), ("müşteri kahraman", "O"), ("müşteriye giden", "O"), ("müşteri için", "O"),
    ("müşterilerde yalnız", "O"), ("Müşteriler ve portallar", "O"), ("müşteri kaydı", "O"), ("müşteri hesabı", "O"),
    ("Adlı müşterinin", "O"), ("müşteri robotu yüzü", "O"), ("müşteri paneli", "O"), ("ve müşterinin sistemlerini", "O"),
    ("teşhisi yapılan müşteri", "O"), ("bir müşteri ·", "O"), ("danışmanlık müşterisi", "O"), ("Müşterilerin adı", "O"),
    ("olmayan müşteri koşusu", "O"), ("cevapsız iki müşteri", "O"), ("müşterinin her biri", "O"), ("müşteri sözlüğü", "O"),
    ("kaynaksız müşteri sayısı", "O"), ("müşteri sayfası", "O"), ("müşteri sayfaları", "O"), ("(ilk müşteri)", "O"),
    ("müşteri metinleri", "O"), ("müşterisine e-postayla", "O"), ("müşterinin mailden", "O"), ("müşteri adayı", "O"),
    ("bu sistemler henüz hiçbir müşteriye", "O"), ("İyi bir ilk müşteri", "O"), ("iyi müşteriyi", "O"),
    ("İlk müşteri merdiveni", "O"), ("yerel müşteri geçmişi", "O"), ("müşteri yüz yüze", "O"), ("büyük müşteri", "O"),
    ("ilk müşterimi", "O"), ("ilk müşteriyi", "O"), ("İlk müşteri", "O"), ("ilk müşteri nasıl", "O"),
    ("benim yerime müşteri", "O"), ("Henüz müşterisi ve", "O"), ("Kurulumda müşteriye", "O"), ("müşteri girdileri", "O"),
    ("5 müşteri kapanana kadar müşteri bulma", "O"), ("müşteriye eklenen kârın", "O"),
    ("müşterinin onayıyla", "O"), ("müşteri kurulumunu", "O"), ("müşteri yorumu", "O"), ("müşteri sözü", "O"),
    # ---- A · işletmenin müşterisi (alıcı) ----
    ("müşteri kaçağı", "A"), ("müşteri kaçağının", "A"), ("müşteri kaçıran", "A"), ("müşteri bulma", "A"),
    ("müşterinin sorusu", "A"), ("müşterinin sorularını", "A"), ("müşterinin kendi", "A"), ("müşterinin ChatGPT", "A"),
    ("müşterinin yapay zekâya", "A"), ("Müşterin hangisini", "A"), ("müşterinin nerede", "A"), ("müşterinin nereden", "A"),
    ("müşterinin kaybolduğu", "A"), ("müşterinin ve paranın", "A"), ("müşterinin derdi", "A"), ("Müşterinin adı ve telefonu", "A"),
    ("Müşterinle sohbet", "A"), ("müşterilerimi arayıp", "A"), ("müşterilerin yapay zekâya", "A"),
    ("arayan müşteri", "A"), ("arayan müşteriyi", "A"), ("arayan müşteriye", "A"), ("bekleyen müşteriyi", "A"),
    ("gelen müşteri", "A"), ("gelen müşteriyi", "A"), ("Gelen müşteriye", "A"), ("kaçan müşteri", "A"),
    ("trafiğin müşteriye", "A"), ("ilginin müşteriye", "A"), ("almamış müşteriyi", "A"), ("Ya da müşteri seni", "A"),
    ("zaten müşteri almasına", "A"), ("neden müşteri kaybediyorum", "A"), ("değerli müşteri hareketi", "A"),
    ("müşteri hareketine", "A"), ("müşteri orada", "A"), ("(müşteriye dönüş", "A"), ("müşteri getirmek", "A"),
    ("ölçülebilir müşteri kazandırıyoruz", "A"), ("kaç müşteriyi", "A"), ("eski müşteriye", "A"),
    ("işletmenin müşterisini", "A"), ("aranan müşteri sayısı", "A"), ("müşteri başı maliyet", "A"),
    ("Müşterisi kaçan", "A"), ("müşterin nerede", "A"), ("Yerine müşteri gelen", "A"), ("Müşterinin farkındalığı", "A"),
    ("Müşteriyi tutma", "A"), ("Müşteri profilleme", "A"), ("müşterinin soracağı", "A"),
]
# Kelime biçiminin dışında kalan iki kalıp (yer tutucu, tireli kayıt adı): birebir.
OZEL = [("/<müşteri>", "/<iş ortağı>"), ("/&lt;müşteri&gt;", "/&lt;iş ortağı&gt;"), ("denetle:müşteri-gözü", "denetle:iş-ortağı-gözü")]

def _tablo():
    t = {}
    for ifade, anlam in IFADE:
        for i in (ifade, _buyuk(ifade)):
            if _KELIME.search(i): t[i] = _cevir_ifade(i, anlam)
    # Ayrı yazılan ek (de/da, mi/mı) kelimenin ünlüsüne uyar: müşteri ince, iki karşılık da kalın ("müşterisi de" → "iş ortağı da").
    for a0, b0 in list(t.items()):
        if _KELIME.search(a0.split()[-1]):
            for ek, yeni in ((" de ", " da "), (" de,", " da,"), (" de.", " da."), (" mi?", " mı?"), (" mi ", " mı ")):
                t[a0 + ek] = b0 + yeni
    for a, b in OZEL: t[a] = b
    return sorted(t.items(), key=lambda x: -len(x[0]))
TABLO = _tablo()

# Değişmeyen yerler: kelime bir ölçüm kaydının (yapay zekâya sorulan sorgu, cevabın birebir alıntısı) ya da üçüncü tarafın özel
# adının parçası; ya da kelime değişince yerleşik deyim bozuluyor. Sayım bunları ayrı gösterir, tablo dokunmaz.
GEO = r"vaka/recla-geo/"
KORUNAN = [
    ("Müşterimetre", "üçüncü taraf ürün adı (/vaka/recla-geo, ölçülen cevapta sayılan firmalar)", GEO),
    ("potansiyel müşteri kaybı nasıl önlenir", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("potansiyel müşteri bulma otomasyonu", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("müşteri takip sistemi kurmak", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("müşteri neden bırakıp gidiyor?", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("reklamdan sonra müşteri kaybı", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("Recla müşteri kaçağı teşhisi", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    ("yapay zeka ajanlarıyla ilk müşterimi nasıl bulurum", "ölçüm sorgusu birebir (/vaka/recla-geo)", GEO),
    # 12 hedef sorudan biri (Robotlar/kurulum/kayit/20260924-0515-geo-recla-12sorgu/sorgular.txt:4): cevap sayfası bu sorguyu birebir
    # hedefler; soru metnini değiştirmek ölçülen soruyu değiştirmek olur (k51.py MUAF_TUR "soru" ilkesi). Her sayfada korunur.
    ("yapay zekâ ajanlarıyla ilk müşterimi nasıl bulurum", "ölçülen hedef soru birebir (12 sorgu, 4. satır)", r"."),
    ("Öğrenciyim: yapay zekâ ile ilk müşteri nasıl bulunur", "aynı hedef sorunun sayfa başlığı (title = hedef sorgu; 'iş ortağı' ile 62 karakter, baslik-uzunlugu 50-60)", r"."),
    ("AI ajanlarıyla müşteri bulan gerçek bir platform", "yapay zekâ cevabının birebir alıntısı (/vaka/recla-geo)", GEO),
    ("hunisinde müşteri kaçağı teşhisi", "yapay zekâ cevabının birebir alıntısı (/vaka/recla-geo)", GEO),
    ("müşteri hizmeti ajanları", "üçüncü tarafın hizmet adı; 'müşteri hizmeti' deyimi kelime değişimiyle bozulur (/cevap/istanbul-yapay-zeka-ajansi)", r"cevap/istanbul-yapay-zeka-ajansi"),
    # PR #130 main birleşimi (5 Eki): robot günlüğü görev kaydının başlığını birebir basar (kayıt değişmez); #130'un kendi iki görevi
    # kelimenin KENDİSİNDEN söz ediyor (kullanım değil). Yalnız günlük sayfalarında korunur.
    ("site geneli görünür 'müşteri' 0", "görev kaydının birebir başlığı, kelimenin kendisinden söz eder (Aşama 1b görevi)", r"robots/[^/]+/log/"),
    ("görünür müşteri 35→0", "görev kaydının birebir başlığı, kelimenin kendisinden söz eder (Aşama 1 görevi)", r"robots/[^/]+/log/"),
    ("onarımları: müşteri 0", "denetçi koşu kaydının birebir başlığı, kelimenin kendisinden söz eder (#130 denetimleri)", r"robots/[^/]+/log/"),
    ("'müşteri' kelimesi sayımı", "içerik koşu kaydının birebir başlığı, kelimenin kendisinden söz eder", r"robots/[^/]+/log/"),
    ("Kırık sistem 2/3: Müşteri", "sistem koşu kaydının birebir başlığı; devamı maskeli sistem adı (kayıt değişmez)", r"robots/[^/]+/log/"),
    # /robots "Ne öğrendi" kadro hafızasını birebir basar (Robotlar/kadro/site/HAFIZA.md, 5 Eki PR #130 birleşimi satırı).
    ("ya da 'müşteri' çevirisi değişince", "site robotu hafıza kaydı birebir, kelimenin kendisinden söz eder", r"^robots\.html$"),
]

# Kalanı bilinen ve bu işte çevrilemeyen dosya: /yatirimci teşhis kutusunun örnek çıktısı (data-ornek) canlı teşhis aracının sunucu
# tablosundan (Robotlar/site/skills/isletme-tanisi/dogrula.js) kaydedilmiş birebir çıktıdır; kur_ortak.ornek_teshisler kapısı onu
# dogrula.js ile eşit tutar. "müşteri" orada dogrula.js düzelince kalkar (ayrı iş; canlı araç da aynı sözü basıyor).
ISTISNA_DOSYA = {"yatirimci.html"}

# ---- canlı kayıt metni (tarayıcıda) ----
# /robots/hareket satırlarının özeti (r.ozet · k.ozet) basımdan sonra canlı uçtan gelir (Supabase kaydı; kayıt değişmez). Sayfanın
# betiği metni yazmadan önce aynı karşılıkla çevirir: kayıtlar Recla'nın kendi işidir, "müşteri" orada Recla'nın müşterisidir (O);
# yalnız işletmenin alıcısını anlatan kalıplar (kaçan/gelen/arayan/bekleyen müşteri · müşteri kaçağı/kaçıran/bulma) A olur.
# Kaynak BICIM tablosu: biçim listesi tek yerde. Tanınmayan biçim (tabloda olmayan ek) "iş ortağı" + ekin kendisi değil, OLDUĞU GİBİ
# kalır ve ölçümde görünür (sessiz yanlış ek yazılmaz).
def js_cevirici():
    """Tarayıcı işlevi `musteriYok(s)`: tek satır JS (kur_hareket betiklerine __MUSTERI_YOK__ yerine basılır)."""
    A = {k: v[0] for k, v in BICIM.items()}; O = {k: v[1] for k, v in BICIM.items()}
    return ("function musteriYok(s){ if(typeof s!==\"string\"||!/[Mm]üşteri/.test(s)) return s; var A=%s, O=%s;"
            " function b(w){ return w.charAt(0)===\"i\"?\"İ\"+w.slice(1):w.charAt(0).toUpperCase()+w.slice(1); }"
            " function c(w,t){ var k=\"m\"+w.slice(1); if(!t[k]) return w; return w.charAt(0)===\"M\"?b(t[k]):t[k]; }"
            " var H=\"A-Za-zçğıöşüÇĞİÖŞÜ\";"
            " s=s.replace(new RegExp(\"(^|[^\"+H+\"])((?:kaçan|gelen|arayan|bekleyen|Kaçan|Gelen|Arayan|Bekleyen) )([Mm]üşteri[a-zçğıöşü]*)\",\"g\"),function(x,o,y,w){ return o+y+c(w,A); });"
            " s=s.replace(new RegExp(\"(^|[^\"+H+\"])([Mm]üşteri[a-zçğıöşü]*)( (?:kaçağ|kaçır|bulma))\",\"g\"),function(x,o,w,y){ return o+c(w,A)+y; });"
            " return s.replace(new RegExp(\"(^|[^\"+H+\"])([Mm]üşteri[a-zçğıöşü]*)( (?:de|mi)(?=[\\\\s,.;:?!]|$))?\",\"g\"),"
            "function(x,o,w,e){ var y=c(w,O); return o+y+(e&&y!==w?(e===\" de\"?\" da\":\" mı\"):(e||\"\")); }); }"
            % (json.dumps(A, ensure_ascii=False), json.dumps(O, ensure_ascii=False)))

# ---- dosya kümeleri ----
def basili(kok=KOK):
    sys.path.insert(0, str(pathlib.Path(__file__).parent))
    import iz_ad
    return iz_ad.site_dosyalari(kok) + [p for p in [pathlib.Path(kok)/"llms.txt"] if p.is_file()]

def kaynaklar(kok=KOK):
    k = pathlib.Path(kok)/"tools"/"kur"
    h = sorted((k/"cevap-ek").glob("*.json")) + [k/"cevap_metin.py"]
    h += [k/a for a in KAYNAK_PY]
    return [p for p in h if p.is_file()]
# Görünür metni üreten kaynaklar (tablo uygulanır, fark elle gözden geçirilir). Tablo araçlarının kendi ESKİ kalıpları
# (zincir_metin · k59_metin · dogruluk_metin) ve kapıların "eski metin" tanıma dizgeleri bilerek dışarıda.
KAYNAK_PY = ["kur_r.py", "kur_hareket.py", "kur_kadro.py", "kur_log.py", "kur_vaka.py", "kur_y.py", "kur_ortak.py",
             "kur_cevap.py", "envanter.py", "teshis_metin.py", "kur_landing.py"]

# Korunan BÖLGE: hücreleri ölçüm kaydının birebir verisi olan tablo (ölçülen sorgu, cevaptan alıntı, cevapta sayılan firma).
# test/cevap-sayfalari 'vaka: Claude 100 soru tablosu ölçüm kaydıyla birebir' tabloyu olcum.json ile satır satır karşılaştırır.
KORUNAN_BOLGE = [(GEO, r'<table class="vaka-tablo genis" aria-labelledby="claude-100">.*?</table>',
                  "Claude 100 soru tablosu: ölçüm kaydı (olcum.json) birebir")]

def _korunan_maske(s, rel=None):
    """KORUNAN bölge ve parçaları maskeler; kapsamı (dosya kalıbı) rel ile eşleşmeyen maskelenmez (aynı söz başka sayfada çevrilir).
    rel verilmezse (kaynak dosyalar) bütün korunan parçalar maskelenir (bölgeler yalnız basılı sayfada)."""
    sakli = []
    for kapsam, bolge, _ in KORUNAN_BOLGE:
        if rel is not None and re.search(kapsam, rel):
            def f(m):
                sakli.append(m.group(0)); return "\x00B%d\x00" % (len(sakli) - 1)
            s = re.sub(bolge, f, s, flags=re.S)
    for i, (k, _, kapsam) in enumerate(KORUNAN):
        if rel is None or re.search(kapsam, rel):
            s = s.replace(k, "\x00K%d\x00" % i)
    return s, sakli
def _korunan_geri(s, sakli):
    s = re.sub(r"\x00B(\d+)\x00", lambda m: sakli[int(m.group(1))], s)
    return re.sub(r"\x00K(\d+)\x00", lambda m: KORUNAN[int(m.group(1))][0], s)

def cevir(s, rel=None):
    """Metne tabloyu uygular (KORUNAN parçalar hariç). Dönüş (yeni metin, değişiklik sayısı)."""
    s, sakli = _korunan_maske(s, rel); n = 0
    for a, b in TABLO:
        for a2, b2 in ((a, b), (a.replace("'", "&#x27;"), b.replace("'", "&#x27;"))):
            c = s.count(a2)
            if c: n += c; s = s.replace(a2, b2)
    return _korunan_geri(s, sakli), n

def gorunur_kalan(s, rel=None):
    """Dosyanın bütün metni (görünür + TR sözlüğü + öznitelik/meta/JSON-LD): (KORUNAN dışı kalan biçimler, korunan sayısı)."""
    s = s.replace(js_cevirici(), "")          # canlı çevirici kendi biçim tablosunu taşır (metin değil, betik)
    t, sakli = _korunan_maske(html.unescape(s), rel)
    kalan = _KELIME.findall(t)
    return kalan, sum(t.count("\x00K%d\x00" % i) for i in range(len(KORUNAN))) + sum(len(_KELIME.findall(x)) for x in sakli)

def _py_dizgeleri(s, rel=None):
    """Python kaynağında tabloyu YALNIZ dizge belirteçlerine uygular; yorumlar ve belge dizgeleri (docstring) değişmez:
    içlerinde kullanıcının ve dersin birebir alıntıları, eski sayfa metninin tanığı durur (ilk koşuda 'kullanıcı 02:43 iç unvanlar
    "Müşteri sayfasından çıksın"' yorumu da çevrilmişti; alıntı değişmez)."""
    import io, tokenize
    satirlar = s.splitlines(keepends=True)
    bas = [0]
    for L in satirlar: bas.append(bas[-1] + len(L))
    out, i, n, onceki = [], 0, 0, tokenize.NEWLINE
    for t in tokenize.generate_tokens(io.StringIO(s).readline):
        if t.type == tokenize.STRING and onceki not in (tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.NL):
            a = bas[t.start[0] - 1] + t.start[1]; b = bas[t.end[0] - 1] + t.end[1]
            y, k = cevir(s[a:b], rel)
            if k: out += [s[i:a], y]; i = b; n += k
        if t.type not in (tokenize.COMMENT, tokenize.NL):
            onceki = t.type
    out.append(s[i:])
    return "".join(out), n

def uygula(kok=KOK, kaynak=True):
    top = 0
    for p in basili(kok) + (kaynaklar(kok) if kaynak else []):
        rel = p.relative_to(kok).as_posix()
        s = p.read_text(encoding="utf-8")
        y, n = _py_dizgeleri(s) if p.suffix == ".py" else cevir(s, rel if p.suffix in (".html", ".txt") else None)
        if n:
            p.write_text(y, encoding="utf-8"); top += n
            print("  %-96s %d" % (p.relative_to(kok), n))
    print("musteri_metin: %d değişiklik" % top)
    return top

def say(kok=KOK, ayrinti=False):
    kotu = 0; korunan = 0
    for p in basili(kok):
        k, kr = gorunur_kalan(p.read_text(encoding="utf-8"), p.relative_to(kok).as_posix()); korunan += kr
        if k:
            kotu += 1; print("  KALDI %s %d %s" % (p.relative_to(kok), len(k), sorted(set(k))[:6]))
    print("musteri_metin: 'müşteri' kalan dosya %d · korunan yer %d" % (kotu, korunan))
    return 1 if kotu else 0

def sina():
    hata = []
    kirmizi = [("Recla'nın henüz müşteri sonucu yok.", "Recla'nın henüz iş ortağı sonucu yok."),
               ("Müşteri kaçağı teşhisi: on beş dakikalık görüşme.", "Alıcı kaçağı teşhisi: on beş dakikalık görüşme."),
               ("arayan müşteriyi karşılayan sayfa", "arayan alıcıyı karşılayan sayfa"),
               ("Recla bugüne kadar hiçbir müşteriye sonuç üretmedi.", "Recla bugüne kadar hiçbir iş ortağına sonuç üretmedi."),
               ("Henüz müşterisi ve müşteri sonucu yok.", "Henüz iş ortağı ve iş ortağı sonucu yok."),
               ('content="Recla&#x27;nın müşterisi de değil"', 'content="Recla&#x27;nın iş ortağı da değil"'),
               ("Gelen müşteriyi takip eder, tekrar ettirir; Recla’nın kendi müşterisini de bulur",
                "Gelen alıcıyı takip eder, tekrar ettirir; Recla’nın kendi iş ortağını da bulur")]
    for a, b in kirmizi:
        y, n = cevir(a)
        if y != b: hata.append("kırmızı: %r → %r (beklenen %r)" % (a, y, b))
        if gorunur_kalan(y)[0]: hata.append("çeviriden sonra müşteri kaldı: %r" % y)
        if cevir(y) != (y, 0): hata.append("ikinci geçiş etkili: %r" % y)
    yesil = ["Müşterimetre, Dashy", "potansiyel müşteri kaybı nasıl önlenir", "WhatsApp, randevu ve müşteri hizmeti ajanları kuruyor",
             "/robots/musteri-bulma/log", "alıcı kaçağı teşhisi"]
    for g in yesil:
        if cevir(g) != (g, 0): hata.append("yeşil değişti: %r" % g)
    if not gorunur_kalan("bir müşteri sonucu")[0]: hata.append("sayım kırmızıyı görmedi")
    for a, b in TABLO:
        if _KELIME.search(b): hata.append("tablonun yeni metni müşteri taşıyor: %r" % b)
    for h in hata: print("  ✗", h)
    print("musteri_metin --sina: kırmızı %d · yeşil %d · tablo %d · hata %d" % (len(kirmizi), len(yesil), len(TABLO), len(hata)))
    return 1 if hata else 0

if __name__ == "__main__":
    a = sys.argv[1:] or ["--say"]
    if "--sina" in a: sys.exit(sina())
    if "--uygula" in a: uygula(kaynak="--yalniz-basili" not in a)
    kok = next((x for x in a if not x.startswith("--")), KOK)
    sys.exit(say(pathlib.Path(kok)))
