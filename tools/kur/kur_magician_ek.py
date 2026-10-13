#!/usr/bin/env python3
"""Magician ek sayfalar: canlıdaki insan sayfaları /m altında, anthropic.com mobil kalıplarıyla (prototip/magician-ek dalı).

Fiş: Bilinc/orkestra/fisler/uretilen/20261008-0420-magician-ek-sayfalar.md · ölçüm: Bilinc/orkestra/plan-anlik/20261008-MAGICIAN-EK/
(anth/*.json WebKit iPhone 15: /legal/privacy · /company · /news · /news/claude-frontier-academy).

Metin kuralı: yeni görünür metin 0. Gövde = canlı sayfanın kendi öğeleri AYNEN (data-i18n span'ları, Kaynak İzi çipleri, bağlar,
tablolar, betikler). Kaynak = canlı recla.app (origin/main 4b5f27f8; 32 sayfa canlıyla md5 eşit, 8 Eki 04:3x); /beyin canlıda 404,
kaynağı dalın beyin/index.html'i. Bir parça bulunamazsa ya da ayrıştırmada artan öğe kalırsa DURUR.
Kabuk (üst çubuk · menü · alt bilgi · sohbet düğmesi · Kaynak İzi CSS/JS) kur_magician.py'den çağrılır, değiştirilmez.

Kalıplar (fiş HEDEF):
  dizin  /m/vaka/                                  = anthropic /news dizini
  yazi   /m/vaka/recla-geo · /m/vaka/zincir · /m/beyin · /m/cevaplar = anthropic yazı sayfası
  hukuk  /m/iletisim · /m/kvkk · /m/gizlilik · /m/kosullar = anthropic hukuk/politika sayfası (/legal/privacy)
  sirket /m/yatirimci · /m/hakkimizda              = anthropic şirket sayfası (/company)
  liste  /m/robots/hareket · /m/robots/araclar-listesi (canlı /robots/kadro; /m/robots/kadro dolu) = /news liste kalıbı
  log    /m/robots/<rol>/log (canlıdaki her rol)     = tek ortak kayıt kalıbı

Kullanım:  python3 tools/kur/kur_magician_ek.py           # yazar
           python3 tools/kur/kur_magician_ek.py --sina    # yazmadan farkı söyler (çıkış 1 = değişecek)
           python3 tools/kur/kur_magician_ek.py --say     # içerik sayımı canlı ↔ prototip (çıkış 1 = kayıp var)
"""
import re
import sys
import json
import datetime
import subprocess
import html as html_mod
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kur_magician as km   # noqa: E402  (kabuk + Kaynak İzi; okunur, değiştirilmez)

KOK = km.KOK
Dur = km.Dur
oge, ic = km.oge, km.ic
CANLI_SHA = "4b5f27f8"   # canlı recla.app ile bayt bayt eşit (8 Eki 04:3x, curl ↔ git show, 32/32)


def canli(yol):
    r = subprocess.run(["git", "-C", str(KOK), "show", f"{CANLI_SHA}:{yol}"], capture_output=True)
    if r.returncode:
        raise Dur(f"canlı kaynak yok: {CANLI_SHA}:{yol}")
    return r.stdout.decode("utf-8")


def loglar():
    r = subprocess.run(["git", "-C", str(KOK), "ls-tree", "-r", "--name-only", CANLI_SHA, "robots/"], capture_output=True, text=True, check=True)
    return sorted(re.match(r"robots/([^/]+)/log/index\.html$", y).group(1) for y in r.stdout.split() if re.match(r"robots/[^/]+/log/index\.html$", y))


def cevaplar():
    r = subprocess.run(["git", "-C", str(KOK), "ls-tree", "-r", "--name-only", CANLI_SHA, "cevap/"], capture_output=True, text=True, check=True)
    return sorted(re.match(r"cevap/(.+)\.html$", y).group(1) for y in r.stdout.split() if re.match(r"cevap/[^/]+\.html$", y))


# ── 9 Eki şef fişi (kullanıcı "tamam gerçekleştir" · arama kelimesi önerisi plan-anlik/20261008-ARAMA-KELIME-SONUC.md):
#    yeni cevap sayfaları + mevcut cevaplarda ifade düzeltmesi. Metin SM'den (JSON; kopyası tools/kur/cevap-yeni/cevap-yeni.json).
#    Şema = tools/kur/cevap-ek/*.json "sayfa" alt kümesi: slug · dil · eksen · asama (kod ya da [tr,en] etiket) · soru [tr,en] (H1 = aranan ifade)
#    · baslik · aciklama · kisa {tr,en,iz} · govde [{h,bloklar[p|liste|adim]}] · sss [{q,tr,en,iz}] · dizin_bolum ; duzeltme [{slug, h1, kisa, baslik, aciklama}]
YENI_VERI = Path(__import__("os").environ.get("CEVAP_YENI") or KOK / "tools" / "kur" / "cevap-yeni" / "cevap-yeni.json")   # CEVAP_YENI: sınama verisi (ağaç dışı)


def yeni_veri():
    return json.loads(YENI_VERI.read_text(encoding="utf-8")) if YENI_VERI.exists() else {"yeni": [], "duzeltme": []}


def yeni_sluglar():
    return [v["slug"] for v in yeni_veri().get("yeni", [])]


# (hedef, kaynak, kalıp) · kaynak "dal:" = dalın kendi dosyası (canlıda yok)
SAYFALAR = [
    ("m/vaka/index.html", "vaka/index.html", "dizin"),
    ("m/vaka/recla-geo/index.html", "vaka/recla-geo/index.html", "yazi"),
    ("m/vaka/zincir/index.html", "vaka/zincir/index.html", "yazi"),
    ("m/beyin/index.html", "dal:beyin/index.html", "yazi"),
    ("m/cevaplar/index.html", "cevaplar.html", "liste"),   # bağımsız denetim 8 Eki: dizin = /news (sola, düz satır)
    ("m/iletisim/index.html", "iletisim.html", "hukuk"),
    ("m/kvkk/index.html", "kvkk.html", "hukuk"),
    ("m/gizlilik/index.html", "gizlilik.html", "hukuk"),
    ("m/kosullar/index.html", "kosullar.html", "hukuk"),
    ("m/yatirimci/index.html", "yatirimci.html", "sirket"),
    ("m/hakkimizda/index.html", "hakkimizda.html", "sirket"),   # son tur AĞIR 1 (şef 8 Eki): canlı BİREBİR, /company kalıbı
    ("m/robots/hareket/index.html", "robots/hareket/index.html", "liste"),
    ("m/robots/araclar-listesi/index.html", "robots/kadro/index.html", "liste"),
] + [(f"m/robots/{r}/log/index.html", f"robots/{r}/log/index.html", "log") for r in loglar()] \
  + [(f"m/cevap/{c}/index.html", f"cevap/{c}.html", "yazi") for c in cevaplar()] \
  + [(f"m/cevap/{c}/index.html", f"yeni:{c}", "yazi") for c in yeni_sluglar()]   # şef fişi 9 Eki: yeni cevap sayfaları (veri: tools/kur/cevap-yeni/)   # şef ek iş 8 Eki: /m/cevaplar'dan çıkan soru sayfaları

# prototip içi bağlar prototipte kalır (denetçi C1 kuralı, kur_magician.TASINAN_CAPA'nın devamı; yalnız bu dosyanın sayfaları)
EK_CAPA = dict(km.SAYFA_ESLEME)   # tek kaynak kur_magician.SAYFA_ESLEME (birleştirmede taşındı)
EK_CAPA.update({f"/robots/{r}/log": f"/m/robots/{r}/log/" for r in loglar()})


def capa(h):
    # bağımsız denetim 8 Eki: metindeki "recla.app" bağı canlı ana sayfaya çıkıyordu → prototip ana sayfası
    h = re.sub(r'href="https://recla\.app/?"', 'href="/m/"', h)
    return km.capa_tasi(h)   # tek kaynak: TASINAN_CAPA + SAYFA_ESLEME + rol kayıtları + /cevap/<ad> + /robots#kimlik




# /beyin EN geçişi (şef 8 Eki): kaynak sayfanın cevir() gövdesi aynen (beyin/index.html pb2 betiği: data-tr/data-en + data-en-<öznitelik>, k.lang),
# /m kabuğunun TR/EN düğmelerine ([data-dil]) ve öbür /m sayfalarıyla aynı saklamaya (localStorage "rc-dil") bağlı
BEYIN_DIL = """<script>(function(){var d=document,k=d.documentElement;
function cevir(l) {
d.querySelectorAll("[data-tr]").forEach(function (e) { e.textContent = e.getAttribute(l === "en" ? "data-en" : "data-tr"); });
["aria-label", "placeholder", "alt", "title"].forEach(function (n) {
d.querySelectorAll("[data-en-" + n + "]").forEach(function (e) { e.setAttribute(n, e.getAttribute((l === "en" ? "data-en-" : "data-tr-") + n)); });
});
k.lang = l;
}
function uygula(l){ cevir(l); d.querySelectorAll("[data-dil]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dil")===l?"true":"false"); }); try{ localStorage.setItem("rc-dil",l); }catch(e){} }
var l="tr"; try{ l=localStorage.getItem("rc-dil")||"tr"; }catch(e){} if(l==="en") uygula("en");
d.querySelectorAll("[data-dil]").forEach(function(b){ b.addEventListener("click",function(){ uygula(b.getAttribute("data-dil")); }); });
})();</script>"""


# ── kabuk (kur_magician'ın aynı çağrıları; çıktısı mevcut /m sayfalarıyla aynı) ──
def kabuk():
    t = km.KAYNAK.read_text(encoding="utf-8")
    dal = km.KAYNAK_DAL.read_text(encoding="utf-8")
    p = km.parcala_ana(t, dal)
    html = km.bas_html(p, t)
    html = html.replace('id="teklif"', 'id="teklif-tam"', 1) if html.count('id="teklif"') > 1 else html
    html = km.kaplayan_etiket(html)
    cubuk, footer = km.haber_ortak(html)
    dugme = p["sohbet_dugme"].replace(km.UCGEN, km.ROBOT_IMG, 1)
    if km.ROBOT_IMG not in dugme:
        raise Dur("sohbet düğmesinde canlı işaret bulunamadı")
    sohbet = dugme + "\n" + p["sohbet_pencere"] + "\n" + p["b_sohbet"]
    return cubuk, footer, sohbet


# ── canlı sayfa ayrıştırma ──
def stiller(t):
    return [m.group(1) for m in re.finditer(r"<style\b[^>]*>(.*?)</style>", t, re.S)]


def govde_betikleri(t):
    """<body> içindeki betikler kaynak sırasıyla (ld+json hariç: görünmez künye)."""
    b = t[t.index("<body"):]
    return [m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", b, re.S) if "ld+json" not in m.group(0)[:60]]


def bas_betikleri(t):
    h = t[:t.index("<body")]
    return [m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", h, re.S) if "ld+json" not in m.group(0)[:60]]


def cikar(t, parca):
    if parca not in t:
        raise Dur("parça kaynakta yok")
    return t.replace(parca, "", 1)


def ayristir_sayfa(t):
    """main.sayfa: header.ust (kabukla değişir) · div.dil (kabuk alt bilgisinde aynı düğmeler) · nav.iz · bölümler · p.imza.
    Artan öğe kalırsa DURUR (içerik kaybı 0)."""
    main = oge(t, r'<main class="sayfa"')
    kalan = main
    ust = oge(main, r'<header class="ust')
    kalan = cikar(kalan, ust)
    dil = re.search(r'<div class="dil"', main)
    if dil:
        kalan = cikar(kalan, oge(main, r'<div class="dil"'))
    iz = oge(main, r'<nav class="iz"') if '<nav class="iz"' in main else ""
    if iz:
        kalan = cikar(kalan, iz)
    imza = oge(main, r'<p class="imza"') if '<p class="imza"' in main else ""
    if imza:
        kalan = cikar(kalan, imza)
    hepsi = km.bolumler(ic(kalan))
    for b in hepsi:
        kalan = cikar(kalan, b)
    artan = re.sub(r"\s+", "", re.sub(r"^<main[^>]*>|</main>$", "", kalan.strip()))
    if artan:
        raise Dur(f"main.sayfa'da yerleşmeyen parça: {artan[:120]}")
    disari = ""   # main dışında gövdede görünen öğe (yatırımcı alt çubuğu)
    sonra = t[t.index(main) + len(main):]
    if '<div class="alt-cubuk"' in sonra:
        disari = oge(sonra, r'<div class="alt-cubuk"')
    return {"bolumler": hepsi, "iz": iz, "imza": imza, "disari": disari}


def ayristir_beyin(t):
    main = oge(t, r'<main class="sayfa"')
    kalan = cikar(main, oge(main, r'<header class="ust'))
    hepsi = km.bolumler(ic(kalan))
    for b in hepsi:
        kalan = cikar(kalan, b)
    artan = re.sub(r"\s+", "", re.sub(r"^<main[^>]*>|</main>$", "", kalan.strip()))
    if artan:
        raise Dur(f"beyin main'de yerleşmeyen parça: {artan[:120]}")
    return {"bolumler": hepsi, "iz": "", "imza": "", "disari": ""}


def ayristir_hukuk(t):
    main = oge(t, r"<main\b")
    return {"ic": ic(main)}


# ── kalıp gövdeleri ──
MEDYA = '<figure class="m-yazi-medya"><img src="/beyin/beyin-sahne.png" alt="" width="1008" height="576"></figure>'   # mevcut /m vaka ve /m/robots görseli


def yazi_govde(par, ad, beyin=False):
    """anthropic yazı sayfası (/m/vaka/danismanlik-gorunurluk ile aynı iskelet): kategori · hero · görsel · giriş · gövde · yazı altı · ilgili."""
    bol = par["bolumler"]
    hero = next(b for b in bol if re.match(r'<section class="(hero|giris)', b))
    kalan = [b for b in bol if b is not hero]
    # giriş paragrafları gövdenin başına (bas_vaka kuralı: p.alt); hero'da h1 + rozet + lejant/açıklama + durum kalır
    gir_desen = r'<p class="(alt|kisa|yazan)"' if not beyin else r"<p\b(?![^>]*\bclass=)"
    giris, hero_ust, i = [], hero, 0
    for m in list(re.finditer(gir_desen, hero)):
        p_ = oge(hero, gir_desen, m.start())
        giris.append(p_)
        hero_ust = hero_ust.replace(p_, "", 1)
    giris_kap = "div"
    if ad.startswith("m/cevap/"):
        # son bağımsız tur 11 (şef 8 Eki): açıklama görselden sonra, vaka düzeni (kur_magician 6894e586): h1 → görsel → giriş → açıklama.
        # Nabız canlıdaki gibi açıklama çipinde: canlı betik "her <section>'ın son çipi" kuralıyla (değişmez) → hero kabı div, giriş + açıklama kabı section
        aciklama = oge(hero_ust, r'<p class="aciklama"')
        hero_ust = hero_ust.replace(aciklama, "", 1)
        giris.append(aciklama)
        if not (hero_ust.startswith('<section class="hero"') and hero_ust.endswith("</section>")):
            raise Dur(f"cevap hero section biçimi beklenmedik: {ad}")
        hero_ust = '<div class="hero"' + hero_ust[len('<section class="hero"'):-len("</section>")] + "</div>"
        giris_kap = "section"
    medya = ""   # tekrar denetimi X1: aynı kahraman görseli 28 sayfada → ek sayfalarda kalkar (yalnız /m/beyin'in kendi tuvali)
    if beyin:   # beyin: görsel yuvasına sayfanın kendi sahnesi (canlı tuval), referanstaki görsel yerinde
        sahne = next(b for b in kalan if b.startswith('<section class="sahne"'))
        kalan = [b for b in kalan if b is not sahne]
        medya = f'<figure class="m-yazi-medya m-ek-sahne">{sahne}</figure>'
    kat = ""
    if par["iz"] and '<p class="eksen"' not in hero:
        cur = re.search(r'aria-current="page"[^>]*>(.*?)</(?:li|span)>', par["iz"], re.S)
        if cur:
            kat = f'<div class="m-yazi-kategori"><span class="m-yazi-konu">{re.sub(r"<[^>]+>", "", cur.group(1)).strip()}</span></div>'
    ilgili = ""
    if ad.startswith("m/vaka/"):   # referans "Related content": canlı /vaka dizinindeki öteki vakalar (kur_magician.bas_vaka ile aynı)
        dizin = canli("vaka/index.html")
        dizin_bas = ic(oge(dizin, r"<h1\b"))
        slug = ad.split("/")[2]
        kartlar = [k for k in re.findall(r'<a class="vk-kart" href="[^"]+">.*?</a>', dizin, re.S) if f'href="/vaka/{slug}"' not in k]
        def ilgili_oge(k):
            bas_ = ic(oge(k, r"<b\b")); ozet = ozet_sadele(bas_, ic(oge(k, r"<span\b")))
            return (f'<div class="m-yazi-ilgili-oge"><h3 class="m-yazi-ilgili-bas">{bas_}</h3><p class="m-yazi-ilgili-p">{ozet}</p>'
                    f'<a class="m-yazi-ilgili-bag" href="{km.href(k)}"><span>Vakayı gör</span>{km.OK_SVG}</a></div>')
        ilgili = (f'<section class="m-yazi-ilgili" aria-label="{re.sub(r"<[^>]+>", "", dizin_bas).strip()}"><div class="m-yazi-kap">'
                  f'<h2 class="m-yazi-ilgili-h2">{dizin_bas}</h2><div class="m-yazi-ilgili-liste">{"".join(ilgili_oge(k) for k in kartlar)}</div></div></section>')
    alt = f'<div class="m-yazi-kap m-yazi-alt-kap"><div class="m-yazi-alt">{par["imza"]}</div></div>' if par["imza"] else ""   # kırıntı yolu basılmaz (tekrar temizliği)
    return f"""<main class="m-ana m-yazi m-ek-canli m-ek-yazi" id="m-ana">
  <div class="m-yazi-kap m-yazi-hero{" m-ek-kategorisiz" if not kat and '<p class="eksen"' not in hero else ""}">
    {kat}
    {hero_ust}
  </div>
  <div class="m-yazi-kap m-yazi-govde-kap">
    {medya}
    <{giris_kap} class="m-yazi-giris">{"".join(giris)}</{giris_kap}>
    <div class="m-yazi-govde">{"".join(kalan)}</div>
  </div>
  {alt}
  {ilgili}
</main>"""


def dizin_govde(par):
    """anthropic /news dizini: başlık + satırlar · öne çıkan 1 büyük + yanlar · liste bölümü."""
    bol = par["bolumler"]
    hero = next(b for b in bol if b.startswith('<section class="hero"'))
    kartli = next(b for b in bol if '<div class="vk-liste"' in b)
    kalan = [b for b in bol if b not in (hero, kartli)]
    h1 = oge(hero, r"<h1\b")
    satir = [oge(hero, r"<p\b", m.start()) for m in re.finditer(r"<p\b", hero)]
    if re.sub(r"\s+", "", hero) != re.sub(r"\s+", "", f'<section class="hero">{h1}{"".join(satir)}</section>'):
        raise Dur("vaka dizini hero'sunda h1 + p dışında öğe var")
    kartlar = re.findall(r'<a class="vk-kart" href="[^"]+">.*?</a>', kartli, re.S)
    h2 = oge(kartli, r"<h2\b")
    if re.sub(r"\s+", "", kartli) != re.sub(r"\s+", "", f'<section class="bolum">{h2}<div class="vk-liste">{"".join(kartlar)}</div></section>'):
        raise Dur("vaka kartı bölümünde kart dışı öğe var")
    def parca(k):
        bas_ = ic(oge(k, r"<b\b"))
        ozet = ozet_sadele(bas_, ic(oge(k, r"<span>")))
        durum = oge(k, r'<span class="vk-durum"') if 'class="vk-durum"' in k else ""
        artan = k.replace(oge(k, r"<b\b"), "", 1).replace(oge(k, r"<span>"), "", 1).replace(durum, "", 1)
        if re.sub(r"\s+", "", re.sub(r'^<a[^>]*>|</a>$', "", artan)):
            raise Dur("vaka kartında beklenmeyen öğe")
        meta = f'<div class="m-n-meta">{durum}</div>' if durum else ""
        return km.href(k), bas_, ozet, meta
    p0 = parca(kartlar[0])
    one = (f'<div class="m-n-one-oge" data-m-ara-oge>'   # tekrar denetimi X1: kahraman görseli kalktı
           f'<a class="m-n-icerik" href="{p0[0]}"><h2 class="m-n-one-bas">{p0[1]}</h2>{p0[3]}<p class="m-n-govde">{p0[2]}</p></a></div>')
    yan = "".join(f'<a class="m-n-yan-oge" data-m-ara-oge href="{x[0]}">{x[3]}<h4 class="m-n-yan-bas">{x[1]}</h4><p class="m-n-govde">{x[2]}</p></a>'
                  for x in map(parca, kartlar[1:]))
    satirlar = "".join(f'<li class="m-ek-satir">{s}</li>' for s in satir)
    return f"""<main class="m-ana m-haber m-ek-canli m-ek-dizin" id="m-ana">
<section class="m-n-ust" aria-label="vaka">
  <div class="m-haber-kap">
    <h1 class="m-n-h1">{ic(h1)}</h1>
    <ul class="m-n-satirlar m-ek-satirlar">{satirlar}</ul>
  </div>
</section>
<section class="m-n-bolum m-n-one-bolum">
  <div class="m-haber-kap">
    <div class="m-n-cizgi"></div>
    <h2 class="m-n-liste-h2 m-ek-one-h2">{ic(h2)}</h2>
    <div class="m-n-one">{one}<div class="m-n-yan">{yan}</div></div>
  </div>
</section>
<section class="m-n-bolum m-n-liste-bolum">
  <div class="m-haber-kap">
    <div class="m-n-cizgi"></div>
    <div class="m-ek-bolumler">{"".join(kalan)}</div>
  </div>
</section>
{f'<div class="m-yazi-kap m-yazi-alt-kap"><div class="m-yazi-alt">{par["imza"]}</div></div>' if par["imza"] else ""}
</main>"""


def hukuk_govde(par):
    """anthropic /legal/privacy: ortalı başlık · tarih satırı · ince çizgi · gövde (Serif 17/26,35, h2 23/27,6, h3 20/24)."""
    g = par["ic"]
    h1 = oge(g, r"<h1\b")
    alt = oge(g, r'<p class="rc-legal__sub"')
    if g.index(alt) > g.index(h1) + len(h1) + 10:
        raise Dur("hukuk: tarih satırı başlığın hemen altında değil")
    govde = g.replace(h1, "", 1).replace(alt, "", 1)
    return f"""<main class="m-ana m-ek-canli m-ek-hukuk" id="m-ana">
  <article class="m-ek-kap">
    <header class="m-ek-hukuk-bas">{h1}{alt}</header>
    <div class="m-ek-hukuk-govde">{govde}</div>
  </article>
</main>"""


def sirket_govde(par):
    """anthropic /company: sol başlık 32/35,2 · Serif giriş 19/29,45 · bölümler ince çizgiyle (0,33 px #d1cfc5, 32 px) · alt künye."""
    alt = f'<div class="m-yazi-kap m-yazi-alt-kap"><div class="m-yazi-alt">{par["imza"]}</div></div>' if par["imza"] else ""
    return f"""<main class="m-ana m-ek-canli m-ek-sirket" id="m-ana">
  <div class="m-ek-kap">{"".join(par["bolumler"])}</div>
  {alt}
</main>
{par["disari"]}"""


def sirket_legal_govde(par):
    """/company kalıbı, kaynağı rc-legal iskeletli canlı sayfa (/hakkimizda · son tur AĞIR 1): öğeler AYNEN, yalnız sarmalanır —
    h1 + alt satır = hero bölümü (giriş), her h2 kendi bölümünü açar (ince çizgili), Kaynak İzi açıklaması (rc-iz) en sonda ayrı."""
    g = par["ic"]
    iz = oge(g, r'<section class="rc-iz"') if '<section class="rc-iz"' in g else ""
    if iz:
        g = g.replace(iz, "", 1)
    parca = re.split(r"(?=<h2\b)", g)
    if "<h1" not in parca[0] or len(parca) < 2:
        raise Dur("sirket (rc-legal): h1/h2 bölümleri bulunamadı")
    bol = [f'<section class="hero">{parca[0].strip()}</section>'] + [f"<section>{x.strip()}</section>" for x in parca[1:]]
    return f"""<main class="m-ana m-ek-canli m-ek-sirket m-ek-sirket-legal" id="m-ana">
  <div class="m-ek-kap">{"".join(bol)}{iz}</div>
</main>"""


def liste_govde(par, kalip):
    """/news liste kalıbı: Newsroom başlığı (sayfanın kendi h1'i) · ince çizgi · bölümler. Kayıt (log) sayfaları aynı kalıbın tek ortak hâli."""
    bol = par["bolumler"]
    ilk = bol[0]
    h1 = oge(ilk, r"<h1\b")
    ilk_kalan = ilk.replace(h1, "", 1)
    baslik = ic(h1).replace(" · ", "\u00a0· ")   # "·" satır başına düşmesin (bölünmez boşluk; görünür metin aynı)
    return f"""<main class="m-ana m-haber m-ek-canli m-ek-{kalip}" id="m-ana">
<section class="m-n-ust">
  <div class="m-haber-kap">
    <h1 class="m-n-h1">{baslik}</h1>
  </div>
</section>
<section class="m-n-bolum m-n-liste-bolum">
  <div class="m-haber-kap">
    <div class="m-n-cizgi"></div>
    <div class="m-ek-bolumler">{ilk_kalan}{"".join(bol[1:])}</div>
  </div>
</section>
{f'<div class="m-yazi-kap m-yazi-alt-kap"><div class="m-yazi-alt">{par["imza"]}</div></div>' if par["imza"] else ""}
</main>"""


# ── kalıp katmanı (anthropic ölçüsü; magician.css'ten SONRA, sayfa içi) ──
# kaynak: plan-anlik/20261008-MAGICIAN-EK/anth/{anth-hukuk,anth-sirket,anth-news,anth-yazi}.json + ayrinti.json (WebKit iPhone 15, 8 Eki)
ORTAK_KATMAN = """
.m-ek-canli{background:transparent;color:var(--m-murekkep);font-family:var(--m-sans);max-width:none;margin:0;padding:0}
.m-ek-canli .m-yazi-alt-kap{margin-top:48px}
.m-ek-canli .m-yazi-alt{border:0;padding:0;margin:0}
.m-ek-canli .m-ek-not{margin:0;text-align:left;font:400 15px/21px var(--m-sans);color:var(--h-soluk)}
.m-ek-canli .m-ek-not a{color:var(--m-murekkep)}
.m-ek-canli .m-n-h1{margin:0 0 20px;font:700 32px/35.2px var(--m-sans);letter-spacing:0}
.m-ek-kap{width:100%;max-width:calc(var(--h-metin) + 2 * var(--h-kenar));margin-inline:auto;padding-inline:var(--h-kenar)}
.m-ek-canli img,.m-ek-canli svg,.m-ek-canli canvas,.m-ek-canli video{max-width:100%}
.m-ek-canli .tablo-kap,.m-ek-canli .vaka-tablo-kap{overflow-x:auto;max-width:100%}
.m-ek-canli pre{white-space:pre-wrap;overflow-wrap:anywhere}
.m-ek-canli :is(td,th,li,p,dd,dt,summary,span){overflow-wrap:break-word}
"""
KATMAN = {
    # /legal/privacy: h1 36/36 700 ortalı (üst 64) · tarih 16 600 · ince çizgi 1px mürekkep + 16 iç · p 17/26,35 Serif, arası 16
    # · h2 23/27,6 600 üst 64 · h3 20/24 600 üst 24 · ul/ol iç 21 · bağ alt çizgi 3,06 · gövde altı 128
    "hukuk": """
.m-ek-hukuk .m-ek-kap{padding-top:64px;padding-bottom:128px}
.m-ek-hukuk-bas{text-align:center}
.m-ek-hukuk-bas h1{margin:0;font:700 36px/36px var(--m-sans);color:var(--m-murekkep);text-align:center;letter-spacing:0}
.m-ek-hukuk-bas .rc-legal__sub{margin:64px 0 0;text-align:left;font:600 16px/20.8px var(--m-sans);color:var(--m-murekkep)}
.m-ek-hukuk-govde{margin-top:48px;padding-top:16px;border-top:1px solid var(--m-murekkep)}
.m-ek-hukuk-govde>:first-child{margin-top:0}
.m-ek-hukuk-govde :is(p,li,td,th,div){font:400 17px/26.35px var(--m-sans);color:var(--m-murekkep)}
.m-ek-hukuk-govde p{margin:16px 0 0}
.m-ek-hukuk-govde h2{margin:64px 0 0;padding:0;border:0;font:600 23px/27.6px var(--m-sans);color:var(--m-murekkep)}
.m-ek-hukuk-govde h2+p,.m-ek-hukuk-govde h3+p,.m-ek-hukuk-govde h2+ul,.m-ek-hukuk-govde h3+ul,.m-ek-hukuk-govde h2+table,.m-ek-hukuk-govde h2+ol{margin-top:12px}
.m-ek-hukuk-govde h3{margin:24px 0 0;font:600 20px/24px var(--m-sans);color:var(--m-murekkep)}
.m-ek-hukuk-govde :is(ul,ol){margin:16px 0 0;padding-left:21px}
.m-ek-hukuk-govde ul{list-style:disc}
.m-ek-hukuk-govde ol{list-style:decimal}
.m-ek-hukuk-govde li{margin:0}
.m-ek-hukuk-govde :is(b,strong){font-weight:600}
.m-ek-hukuk-govde a{color:var(--m-murekkep);text-decoration:underline;text-underline-offset:3.06px;text-decoration-thickness:1px}
.m-ek-hukuk-govde table{width:100%;margin:16px 0 0;border-collapse:collapse;display:block;overflow-x:auto}
.m-ek-hukuk-govde :is(td,th){padding:8px 12px 8px 0;border-bottom:1px solid var(--h-cizgi);text-align:left;vertical-align:top;font-size:15px;line-height:21px}
.m-ek-hukuk-govde th{font:600 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-hukuk-govde td :is(a,code){overflow-wrap:normal;word-break:normal;white-space:nowrap}   /* e-posta / adres tek parça (denetim: "hello@recla / .app") */
.m-ek-hukuk-govde :is(.rc-legal__company,.rc-legal__callout){margin:16px 0 0;padding:16px 0;border:0;border-top:1px solid var(--h-cizgi);border-bottom:1px solid var(--h-cizgi);background:none;border-radius:0;font:400 17px/26.35px var(--m-sans)}
""",
    # /company: bölüm üstü 32 · ince çizgi 0,33 #d1cfc5 + 32 alt · h1 32/35,2 700 sola · giriş Serif 19/29,45
    # · h2 23/27,6 600 · h3 20/24 600 · p Serif 16/21 · düğme siyah 40 r8 tam genişlik
    "sirket": """
.m-ek-sirket .m-ek-kap{padding-bottom:32px}
.m-ek-sirket section{margin:0;padding:32px 0 0;border:0;background:none;max-width:none}
.m-ek-sirket section::before{content:"";display:block;padding-bottom:32px;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-sirket section.hero{padding-top:64px}
.m-ek-sirket section.hero::before{display:none}
.m-ek-sirket h1{margin:0;font:700 32px/35.2px var(--m-sans);color:var(--m-murekkep);text-align:left}   /* anthropic /company h1 32/35,2 (şef 8 Eki: kullanıcı onaylı kısa H1 "Stratejik Nişan'la…" geldi; 23/27,6 eski 112 harflik metnin uyarlamasıydı) · i15 2 satır, SE 3 satır */
.m-ek-sirket :is(.kart,.kosu,.karne,.soru,.canli,.kapanis,details.tik){margin:16px 0 0;padding:16px 0 0;background:none;box-shadow:none;border-radius:0;border:0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}   /* denetim: /company düz akış, kart yok */
.m-ek-sirket section.hero p{font:400 19px/29.45px var(--m-sans)}
.m-ek-sirket-legal h1{font-size:32px;line-height:35.2px}   /* /hakkimizda: kısa başlık (10 harf) → anthropic /company h1 32/35,2 */
.m-ek-sirket-legal section.hero p.rc-legal__sub{margin:20px 0 0}
.m-ek-sirket-legal .rc-legal__company{margin:0;padding:0;border:0;background:none;border-radius:0;font:400 16px/21px var(--m-sans)}
.m-ek-sirket-legal ul{margin:0 0 16px;padding-left:21px;list-style:disc}
.m-ek-sirket h2{margin:0 0 16px;font:600 23px/27.6px var(--m-sans);color:var(--m-murekkep)}
.m-ek-sirket h3{margin:24px 0 8px;font:600 20px/24px var(--m-sans);color:var(--m-murekkep)}
.m-ek-sirket :is(p,li,dd,td){font:400 16px/21px var(--m-sans);color:var(--m-murekkep)}
.m-ek-sirket p{margin:0 0 16px}
.m-ek-sirket :is(.pill,a.dugme,button.dugme){display:flex;align-items:center;justify-content:center;min-height:40px;padding:8px 16px;border-radius:8px;background:var(--m-murekkep);color:#faf9f5;border:1.33px solid var(--m-murekkep);font:400 16px/20px var(--m-sans);text-decoration:none;box-shadow:none}
""",
    # /news/<yazı>: magician.css .m-yazi kuralları (K6) geçerli; burada yalnız canlı bölüm kabı sıfırlanır
    "yazi": """
.m-ek-yazi .m-yazi-govde section{margin:0;padding:0;border:0;background:none;max-width:none}
.m-ek-yazi .m-yazi-govde section+section{margin-top:48px}
.m-ek-yazi .m-yazi-govde h2{margin:0 0 16px}
.m-ek-yazi .m-ek-sahne{margin-inline:0;aspect-ratio:auto;overflow:visible;border-radius:0}   /* canlı tuval kendi yüksekliğinde (görsel oranı kırpıyordu) */
.m-ek-yazi .m-ek-sahne section{margin:0;padding:0;border:0;background:none}
.m-ek-yazi .m-yazi-hero .hero p.eksen{font:700 15px/21px var(--m-sans);color:var(--m-murekkep);text-align:center;text-transform:none;letter-spacing:0}   /* makale kategori satırı (Announcements 15/21 700) */
.m-ek-yazi{padding-top:48px}   /* magician .m-yazi üst 48 (ortak katman padding:0 siliyordu) → kategori y112 */
.m-ek-yazi .m-yazi-hero{display:flex;flex-direction:column;gap:24px;padding-top:0;padding-bottom:0}   /* son tur 16: anthropic makale üst bloğu (kategori y112 · H1 y157 · öğeler arası 24, görsel son öğeden 24 sonra; tarih yoksa boşluk yok) */
.m-ek-yazi .m-yazi-hero.m-ek-kategorisiz{padding-top:45px}   /* kategori satırı yoksa (21 + 24) → H1 yine y157 */
.m-ek-yazi .m-yazi-kategori{margin:0;line-height:21px}
.m-ek-yazi .m-yazi-hero :is(.hero,section.giris){display:flex;flex-direction:column;gap:24px;margin:0;padding:0;max-width:none;text-align:center}
.m-ek-yazi .m-yazi-hero :is(.hero,section.giris)>*{margin:0}
.m-ek-yazi .m-yazi-govde-kap{margin-top:24px}
.m-ek-yazi :is(pre,pre.kod,pre code){font-family:ui-monospace,"SF Mono",SFMono-Regular,monospace}   /* son tur 7: kod blokları SF Mono */
.m-ek-yazi .m-yazi-hero .vaka-rozet{justify-content:center}   /* tarih/rozet satırı makale tarihi gibi ortalı */
.m-ek-yazi .m-yazi-hero section.giris h1{font:700 32px/35.2px var(--m-sans);text-align:center}   /* C2 · makale H1 32/35,2 ortalı */
.m-ek-yazi .m-yazi-hero section.giris .durum{justify-content:center}
""",
    # /news: başlık 32/35,2 · satırlar 14/16,8 ince çizgili · öne çıkan 23/27,6 · liste satırları
    "dizin": """
.m-ek-satirlar .m-ek-satir{padding:12px 0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-satirlar .m-ek-satir p{margin:0;font:500 14px/19.6px var(--m-sans);color:var(--h-soluk)}
.m-ek-one-h2{margin:0 0 24px}
.m-ek-dizin .m-n-meta .vk-durum{display:flex;flex-wrap:wrap;gap:6px 12px;font:500 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-bolumler section{margin:0 0 48px;padding:0;border:0;background:none;max-width:none}
.m-ek-bolumler h2{margin:0 0 16px;font:600 23px/27.6px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler p{margin:0 0 16px;font:400 17px/26.35px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler .pill{display:inline-flex;align-items:center;min-height:40px;padding:8px 16px;border-radius:8px;background:var(--m-murekkep);color:#faf9f5;font:400 16px/20px var(--m-sans);text-decoration:none}
""",
    "liste": """
.m-ek-bolumler>section{margin:0 0 48px;padding:0;border:0;background:none;max-width:none}
.m-ek-bolumler h2{font:600 23px/27.6px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler h2{text-transform:none;letter-spacing:0;color:var(--m-murekkep)}
.m-ek-bolumler :is(.log-liste,.hk-liste,details.tik,.kkosu){background:none;box-shadow:none;border-radius:0}
.m-ek-bolumler :is(.log-liste,.hk-liste){padding:0;border:0}
.m-ek-bolumler :is(details.tik,.kkosu){margin:0;padding:12px 0;border:0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-bolumler .kkosu .log-liste{border:0;padding:0}
.m-ek-bolumler details.tik>summary{min-height:0;margin:0;padding:4px 0;border:0;border-radius:0;background:none;color:inherit;font-family:inherit;line-height:1.3}
.m-ek-bolumler details.kkosu>summary{display:block;min-height:0;padding:0;font:400 15px/21px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler details.kkosu>summary b{font-weight:600}
.m-ek-bolumler details.kkosu>summary time{font:400 13px/21px var(--m-sans);color:var(--h-soluk);white-space:nowrap}
.m-ek-bolumler .soru-liste{margin:0;padding:0;list-style:none}
.m-ek-bolumler .soru-liste li{margin:0;padding:12px 0;background:none;box-shadow:none;border-radius:0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-bolumler .soru-liste li a{display:block;font:400 15px/21px var(--m-sans);color:var(--m-murekkep);text-decoration:none}
.m-ek-bolumler .soru-liste li small{display:block;margin-top:4px;font:500 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-sayfa{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 48px;font:500 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-sayfa button{min-width:40px;min-height:40px;padding:0 12px;border:1px solid var(--h-cizgi);border-radius:8px;background:var(--h-dugme);color:var(--m-murekkep);font:400 16px/20px var(--m-sans);cursor:pointer}
.m-ek-sayfa button[aria-current="page"]{background:var(--m-murekkep);border-color:var(--m-murekkep);color:#faf9f5}
""",
    "log": """
.m-ek-bolumler>section{margin:0 0 48px;padding:0;border:0;background:none;max-width:none}
.m-ek-bolumler>section>h2{margin:0 0 16px;font:600 23px/27.6px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler>section.log-bas>p.duz{font:400 17px/26.35px var(--m-sans)}
.m-ek-bolumler h2{text-transform:none;letter-spacing:0;color:var(--m-murekkep)}
.m-ek-bolumler :is(.log-liste,.hk-liste,details.tik,.kkosu){background:none;box-shadow:none;border-radius:0}
.m-ek-bolumler :is(.log-liste,.hk-liste){padding:0;border:0}
.m-ek-bolumler :is(details.tik,.kkosu){margin:0;padding:12px 0;border:0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-bolumler .kkosu .log-liste{border:0;padding:0}
.m-ek-bolumler details.tik>summary{min-height:0;margin:0;padding:4px 0;border:0;border-radius:0;background:none;color:inherit;font-family:inherit;line-height:1.3}
.m-ek-bolumler details.kkosu>summary{display:block;min-height:0;padding:0;font:400 15px/21px var(--m-sans);color:var(--m-murekkep)}
.m-ek-bolumler details.kkosu>summary b{font-weight:600}
.m-ek-bolumler details.kkosu>summary time{font:400 13px/21px var(--m-sans);color:var(--h-soluk);white-space:nowrap}
.m-ek-bolumler .soru-liste{margin:0;padding:0;list-style:none}
.m-ek-bolumler .soru-liste li{margin:0;padding:12px 0;background:none;box-shadow:none;border-radius:0;border-top:var(--h-ince,1px) solid var(--h-cizgi)}
.m-ek-bolumler .soru-liste li a{display:block;font:400 15px/21px var(--m-sans);color:var(--m-murekkep);text-decoration:none}
.m-ek-bolumler .soru-liste li small{display:block;margin-top:4px;font:500 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-sayfa{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0 48px;font:500 14px/16.8px var(--m-sans);color:var(--h-soluk)}
.m-ek-sayfa button{min-width:40px;min-height:40px;padding:0 12px;border:1px solid var(--h-cizgi);border-radius:8px;background:var(--h-dugme);color:var(--m-murekkep);font:400 16px/20px var(--m-sans);cursor:pointer}
.m-ek-sayfa button[aria-current="page"]{background:var(--m-murekkep);border-color:var(--m-murekkep);color:#faf9f5}
""",
}


def onekle(css, on):
    """düz kural listesindeki her seçiciye önek (virgül yalnız parantez dışında bölünür; :is(a,b) bozulmaz)."""
    out = []
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)   # yorum seçiciye karışmasın
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sec, d, parca = m.group(1).strip(), 0, [""]
        for ch in sec:
            d += ch == "("; d -= ch == ")"
            if ch == "," and d == 0:
                parca.append("")
            else:
                parca[-1] += ch
        out.append(",".join(f"{on} {x.strip()}" for x in parca) + "{" + m.group(2) + "}")
    return "\n".join(out)


def maske(h):   # kur_magician.main ile aynı kural (iOS'ta U+2588 / ◐ glifi yok)
    parca = re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", h, flags=re.S)
    return "".join(p_ if (p_.startswith("<") or not re.search("[█◐]", p_)) else re.sub("◐", '<span class="m-yarim">◐</span>', re.sub(r"█+", lambda m: f'<span class="m-maske">{m.group(0)}</span>', p_)) for p_ in parca)


def bugun_footer(footer):   # kur_magician.main: alt bilgi "Son güncelleme" = basım günü (yalnız alt bilgide; hukuk metnindeki tarih değişmez)
    bugun = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).date()
    AY_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
    AY_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    footer = re.sub(r"Son güncelleme: \d{1,2} [A-ZÇĞİÖŞÜ][a-zçğıöşü]+ \d{4}", f"Son güncelleme: {bugun.day} {AY_TR[bugun.month - 1]} {bugun.year}", footer)
    return re.sub(r"Last updated: [A-Z][a-z]+ \d{1,2}, \d{4}", f"Last updated: {AY_EN[bugun.month - 1]} {bugun.day}, {bugun.year}", footer)


JS_UCGEN = "' <code class=\"k\" data-k=\"' + esc(k) + " + '"\\" title=\\"Kaynak İzi\\"></code>"'
JS_KOD = "' <code class=\"k\">' + esc(k) + " + '"</code>"'


HAREKET_BAG = 'k.href=r.kanit_yolu;'
HAREKET_BAG_M = 'k.href="/m"+r.kanit_yolu+"/";'   # bağımsız denetim AĞIR 3: 215 bağ /robots/<rol>/log'a çıkıyordu (prototip bağı prototipte kalır)
# ORTA · hareket 72.449 px: gün bölümleri sayfa sayfa (aynı sayfanın ajan listesindeki "Sayfa 1 · 2 …" biçimi; yeni söz yok, içerik DOM'da)
SAYFALA = """<script>(function(){var g=document.querySelector(".m-ek-liste .hk-gunler"); if(!g) return; var N=2, s=0, nav=document.createElement("nav");
nav.className="m-ek-sayfa"; nav.setAttribute("aria-label","Sayfa"); g.parentNode.insertBefore(nav,g.nextSibling);
function ciz(){ var b=[].filter.call(g.children,function(e){return e.tagName==="SECTION";}), n=Math.ceil(b.length/N); if(s>=n) s=Math.max(0,n-1);
 b.forEach(function(e,i){ var gz=Math.floor(i/N)!==s?"none":""; if(e.style.display!==gz) e.style.display=gz; });
 nav.hidden=n<2; if(nav.childElementCount!==n+1){ nav.textContent="Sayfa "; for(var i=0;i<n;i++){ var t=document.createElement("button"); t.type="button"; t.textContent=String(i+1); t.setAttribute("data-i",i); nav.appendChild(t);} }
 [].forEach.call(nav.querySelectorAll("button"),function(t){ if(+t.getAttribute("data-i")===s) t.setAttribute("aria-current","page"); else t.removeAttribute("aria-current"); }); }
nav.addEventListener("click",function(e){ var t=e.target.closest("button"); if(!t) return; s=+t.getAttribute("data-i"); ciz(); g.scrollIntoView({block:"start"}); });
new MutationObserver(ciz).observe(g,{childList:true}); ciz(); })();</script>"""


def kaynak_izi(t, h, hedef):
    """Kaynak İzi = mevcut /m sayfalarıyla aynı: çip kod yazısıyla (üçgen data-k → metin, kur_magician.k_birebir kuralı),
    .k CSS sayfanın kendi canlı kaynağından (üçgenli sayfada üçgenden önceki canlı 7f5866b4), yerleştirme satırı aynı tek sapma."""
    if "<code class=\"k\"" not in h:
        return h, ""
    kaynak = t
    if '<main class="sayfa"' not in t and 'href="/assets/legal.css"' in t:   # rc-legal sayfa: .k kuralları satır içi, değişkenleri legal.css :root'ta
        kaynak = t + "\n<style>" + canli("assets/legal.css") + "</style>"
    if re.search(km.KOD_ISARET, h):
        h = re.sub(km.KOD_ISARET, r'<code class="k">\1</code>', h)
        for a_, b_ in km.LEJANT_ESKI:
            h = h.replace(a_, b_)
        kaynak = km.KAYNAK_ESKI.read_text(encoding="utf-8")
        # yatırımcı "İşletmeni yaz" betiği çipi kendisi üretiyor (üçgen biçimi): aynı kural betikte de (kod yazılı çip), tek satır
        if JS_UCGEN in h:
            h = h.replace(JS_UCGEN, JS_KOD, 1)
    if re.search(r'code class="k" data-k=', h):
        raise Dur(f"üçgen çip kaldı: {hedef}")
    stil, _ = km.canli_k_stil(kaynak, km.VAKA_KAP if hedef.startswith("m/vaka/") else ())
    if hedef.startswith("m/vaka/"):
        stil = stil.replace("}\n", "}\n" + km.VAKA_KOPRU + "\n", 1)
    n = h.count(km.K_YER_CANLI)
    if n > 1:
        raise Dur(f"canlı yerlestir satırı {n} kez: {hedef}")
    return h.replace(km.K_YER_CANLI, km.K_YER_SAPMA, 1), stil


# ── tekrar temizliği (kullanıcı 8 Eki 07:3x "aynı sayfada tekrar eden kelime anlam ya da buton var mı … tekrar kusuru istemiyorum") ──
# Sayfaya gömülü eski künye (p.imza) site alt bilgisinin aynısını yineliyordu (Recla · e-posta · KVKK · İletişim + unvan/adres/MERSİS);
# kırıntı yolu (nav.iz) anthropic'te yok. Künye satırlarında alt bilgide birebir bulunan her parça kalkar; alt bilgide olmayan parça
# (yatırımcı telefonu) ve künye olmayan içerik cümleleri (yatırımcı düğme notu, araç listesi basım notu) sayfada kalır.
KUNYE_ES = {"Contact": "İletişim"}   # EN sayfadaki bağ adı = alt bilgideki İletişim bağı


def _duz(x):
    return re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", x))).strip()


def kunye_ayikla(imza, alt):
    """(sayfada kalan html, kaldırılan parçaların düz metni). alt = site alt bilgisinin html'i."""
    if not imza:
        return "", []
    alt_duz = _duz(alt)
    kalan, giden = [], []
    for sg in re.split(r"<br\s*/?>", ic(imza)):
        d = _duz(sg)
        if not re.match(r"(Recla · |PCS YAZILIM)", d):
            if d:
                kalan.append(sg.strip())
            continue
        tut = []
        for pc in sg.split(" · ") if not d.startswith("PCS YAZILIM") else [sg]:
            pd = _duz(pc)
            if pd and (pd in alt_duz or KUNYE_ES.get(pd, "") in alt_duz and pd in KUNYE_ES):
                giden.append(pd)
            elif pd:
                tut.append(pc.strip())
        if tut:
            kalan.append(" · ".join(tut))
    return (f'<p class="m-ek-not">{"<br>".join(kalan)}</p>' if kalan else ""), giden


KALDIRILAN = {}

# ── tekrar denetimi (şef 8 Eki · rapor 20261008-TEKRAR-DENETIMI, uç a5162f17) ──
def _katla(x):
    x = html_mod.unescape(re.sub(r"<[^>]+>", " ", x)).replace("İ", "i").replace("I", "ı").lower()
    return re.sub(r"\s+", " ", re.sub(r"[^\wçğıöşü ]", " ", x)).strip()


def ozet_sadele(baslik, ozet):
    """C3: kart özetinin ilk cümlesi kart başlığının aynısıysa (noktalama hariç) o cümle düşer; anlam başlıkta duruyor. Değilse özet aynen."""
    m = re.match(r"\s*(.+?[.!?])\s+(.+)$", ozet, re.S)
    if m and _katla(m.group(1)) == _katla(baslik):
        return m.group(2)
    return ozet


YT_DESEN = re.compile(r"(yok|olmayan)")   # C7 · yer tutucu: "görev tanımı kayıtta yok" · "raporda hüküm yok" · "saat yok" · "çıktı dizini olmayan koşu"


def yer_tutucu(h, sayac=None):
    """C7: kayıt listesinde (ul.log-liste satır hücresi) ≥5 kez geçen yer tutucu: sayfadaki ilk geçiş yazıyla kalır, sonrakiler "—" (boş hücre);
    metin title'da. Durum satırı (p.kosu-ek) ve veri değerleri dokunulmaz."""
    listeler = [m.start() for m in re.finditer(r'<ul class="log-liste"', h)]
    if not listeler:
        return h
    hucre = re.compile(r'<span data-i18n="[^"]+">([^<]{3,70})</span>')
    parca = [oge(h, r'<ul class="log-liste"', i) for i in listeler]
    say_ = {}
    for pc in parca:
        for m in hucre.finditer(pc):
            say_[m.group(1)] = say_.get(m.group(1), 0) + 1
    hedef = {x for x, n in say_.items() if n >= 5 and YT_DESEN.search(x)}
    goruldu = set()
    def deg(m):
        x = m.group(1)
        if x not in hedef:
            return m.group(0)
        if x not in goruldu:
            goruldu.add(x); return m.group(0)
        if sayac is not None:
            sayac[x] = sayac.get(x, 0) + 1
        return f'<span class="m-ek-bos" title="{html_mod.escape(x, quote=True)}">—</span>'
    for pc in parca:
        yeni = hucre.sub(deg, pc)
        # yalnız boş işaret taşıyan alt satır (div.ek) hiç basılmaz: satırı uzatan tek "—" bilgi taşımaz (ilk geçiş yazıyla duruyor)
        yeni = re.sub(r'<div class="ek"><span><span class="m-ek-bos" title="[^"]*">—</span></span></div>', "", yeni)
        h = h.replace(pc, yeni, 1)
    return h


YER_TUTUCU = {}

# ── SSS ↔ gövde tekrarı (şef 8 Eki "yalnız silme, yeni metin 0"; dayanak plan-anlik/20261008-SM-DONUSUM-SONUC.md §TEKRAR METİN
#    "Cevap sayfaları · SSS ↔ gövde" KALKAR 7 satır + ham/sss/karar.json). KALIR 27 ve DOKUNMA 3'e dokunulmaz (GEO: SSS ilk cümlesi soru-cevap birimi, biCkn4qo :185-197).
SSS_SIL = [   # (cevap adı, SSS sorusu, silinen cümlenin düz metni)
    ("chatgpt-claude-gemini-perplexity-de-nasil-gorunurum", "ChatGPT'de işletmem neden çıkmıyor?", "Adım adım cevap burada ."),
    ("geo-araclari-ve-hizmetleri-karsilastirma", "Recla'da GEO ne kadar tutar?", "Kapsam görülmeden fiyat anlamlı değil; bu yüzden sayfada fiyat rakamı yok."),
    ("geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar", "Yapay zekâ pazarlama paketlerinin fiyatı ne?", "Fiyat kapsam yazıldıktan sonra görüşmede verilir."),
    ("musteri-kacagi-teshisi", "Satış hunisinde kayıp nasıl bulunur?", "Hangisinin kurulacağı teşhiste önerilir."),
    ("recla-nedir-kim-kurdu-nasil-calisir", "Recla nasıl çalışır?", "Robotlar hazırlar ve kurar; görüşmeyi insan yapar, dışarı giden metni sen onaylarsın."),
    ("which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises", "Who wrote this page?", "The publisher is Recla (recla.app), an AI product of PCS Yazılım."),
    ("yaptigi-her-isi-kanitiyla-gosteren-yapay-zeka-otomasyon-sirketi-hangisi", "Bu sayfayı kim yazdı?", "Yayımlayan Recla (recla.app), PCS Yazılımın yapay zekâ ürünü."),
]
CUMLE_BOL = re.compile(r"(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ<])")


def sss_sil(h, ad, rapor=None):
    """SSS_SIL satırı: cevabın çevirili span'ından o cümle birebir silinir; sayfa dilinin sözlüğünde aynı değer aynı biçimde,
    öbür dilin sözlüğünde cümle sayısı eşitse aynı sıradaki cümle silinir (değilse dokunulmaz, raporlanır). Bulunamazsa DURUR."""
    for slug, soru, cumle in SSS_SIL:
        if slug != ad:
            continue
        sss = oge(h, r'<section class="bolum sss"')
        hedef = None
        for m in re.finditer(r"<details>", sss):
            det = oge(sss, r"<details>", m.start())
            if _duz(oge(det, r"<summary")) == soru:
                hedef = det
        if not hedef:
            raise Dur(f"SSS sorusu yok: {ad} · {soru}")
        cevap = oge(hedef, r'<div class="cevap"')   # anahtar yalnız cevaptan (sorunun span'ı değil)
        span = re.search(r'<span data-i18n="(c\d+)">(.*?)</span>(?=\s*(?:<code|</p>))', cevap, re.S)
        anahtar, ic_ = span.group(1), span.group(2)
        cs = CUMLE_BOL.split(ic_)
        sira = [i for i, c in enumerate(cs) if _duz(c) == _duz(cumle)]
        if len(sira) != 1:
            raise Dur(f"silinecek cümle cevapta {len(sira)} kez: {ad} · {cumle}")
        i = sira[0]
        yeni_ic = " ".join(c for j, c in enumerate(cs) if j != i)
        yeni_det = hedef.replace(span.group(0), span.group(0).replace(ic_, yeni_ic, 1), 1)
        h = h.replace(hedef, yeni_det, 1)
        sozluk = 0
        for m in list(re.finditer(r'"%s": "((?:[^"\\]|\\.)*)"' % anahtar, h)):
            deger = m.group(1)
            ds = CUMLE_BOL.split(deger)
            if len(ds) != len(cs):
                if rapor is not None: rapor.append(f"{ad} · {anahtar}: öbür dil sözlüğünde cümle sayısı {len(ds)} ≠ {len(cs)} → dokunulmadı")
                continue
            yeni = " ".join(c for j, c in enumerate(ds) if j != i)
            h = h.replace(m.group(0), f'"{anahtar}": "{yeni}"', 1); sozluk += 1
        if rapor is not None: rapor.append(f"{ad} · {soru} · silindi: {cumle} · sözlük {sozluk}")
    return h


SSS_RAPOR = {}



# ── yeni cevap sayfası kaynağı: JSON → canlı cevap biçiminde HTML (sonra mevcut yazı kalıbından geçer; görünüm = öbür 23 cevap) ──
YENI_SABLON = {"tr": "cevap/musteri-kacagi-teshisi.html",
               "en": "cevap/which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises.html"}
YENI_RAPOR = {}
_IZ = None


def iz_sozluk():
    """Kaynak İzi: canlıdaki bütün sayfaların RC_KIMLIK (ad) + RC_SOZ (kaynağın cümlesi) birleşimi; yeni sayfada yalnız burada olan kod çip olur."""
    global _IZ
    if _IZ is None:
        r = subprocess.run(["git", "-C", str(KOK), "ls-tree", "-r", "--name-only", CANLI_SHA], capture_output=True, text=True, check=True)
        kim, soz = {}, {}
        for y in r.stdout.split():
            if not y.endswith(".html"):
                continue
            t = canli(y)
            for ad, hedef in (("RC_KIMLIK", kim), ("RC_SOZ", soz)):
                m = re.search(r"window\.%s = (\{.*?\});\n" % ad, t, re.S)
                if m:
                    try:
                        hedef.update(json.loads(m.group(1)))
                    except ValueError:
                        pass
        _IZ = (kim, soz)
    return _IZ


def _md(x):
    """metin: HTML kaçışı + markdown bağ [metin](adres) → <a> (dış adres yeni sekmede, canlı biçimi)."""
    if re.search(r"\{[a-z0-9_]+\}", x):
        raise Dur(f"yeni cevap: ölçüm yer tutucusu metinde (sayı kaynağı yok): {x[:80]}")
    x = html_mod.escape(x, quote=False)
    def bag(m):
        u = html_mod.unescape(m.group(2))
        ek = ' target="_blank" rel="noopener"' if u.startswith("http") else ""
        return f'<a href="{html_mod.escape(u, quote=True)}"{ek}>{m.group(1)}</a>'
    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", bag, x)


def yeni_kaynak(slug):
    v = next(x for x in yeni_veri()["yeni"] if x["slug"] == slug)
    dil = v["dil"]
    t0 = canli(YENI_SABLON[dil])
    i18n0 = next(m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", t0, re.S) if "var TR=" in m.group(0))
    m = re.search(r"var TR=(\{.*?\}), EN=(\{.*?\});\n  var V=\"(\w+)\";", i18n0, re.S)
    TR0, EN0 = json.loads(m.group(1)), json.loads(m.group(2))
    kim, soz = iz_sozluk()
    rapor = YENI_RAPOR.setdefault(slug, {"iz_yok": [], "iz": []})
    tr, en, n = {}, {}, [0]

    def sp(cift):
        n[0] += 1; k = f"y{n[0]}"
        a, b = (cift if isinstance(cift, (list, tuple)) else (cift["tr"], cift["en"]))
        tr[k], en[k] = _md(a), _md(b)
        return f'<span data-i18n="{k}">{tr[k] if dil == "tr" else en[k]}</span>'

    def cip(iz):
        out = ""
        for c in iz or []:
            if c in kim:
                out += f' <code class="k">{c}</code>'; rapor["iz"].append(c)
            else:
                rapor["iz_yok"].append(c)
        return out

    def etiket(tablo, deger):
        if isinstance(deger, (list, tuple)):
            return deger
        sys.path.insert(0, str(KOK / "tools" / "kur"))
        import cevap_metin as CM
        return getattr(CM, tablo)[deger]

    main0 = oge(t0, r'<main class="sayfa"')
    hero0 = oge(main0, r'<section class="hero"')
    sablon = {"ust": oge(main0, r'<header class="ust'), "yazan": oge(hero0, r'<p class="yazan"'), "aciklama": oge(hero0, r'<p class="aciklama"'),
              "sss_h2": oge(oge(main0, r'<section class="bolum sss"'), r"<h2\b"), "son": oge(main0, r'<section class="son"'), "imza": oge(main0, r'<p class="imza"')}
    for k in sorted(set(re.findall(r'data-i18n="([^"]+)"', "".join(sablon.values())))):   # sıralı: sözlük baytı (ve /m/_dil özeti) her koşuda aynı
        tr[k], en[k] = TR0[k], EN0[k]
    dil0 = oge(t0, r'<div class="dil"') if '<div class="dil"' in t0 else ""
    iz = (f'<nav class="iz" aria-label="Sayfa yolu"><ol><li><a href="/"><span data-i18n="c1">recla.app</span></a></li>'
          f'<li><a href="/cevaplar"><span data-i18n="c2">{TR0["c2"] if dil == "tr" else EN0["c2"]}</span></a></li>'
          f'<li aria-current="page">{sp([re.sub(r" · Recla$", "", v["baslik"])] * 2)}</li></ol></nav>')
    tr["c1"], en["c1"], tr["c2"], en["c2"] = TR0["c1"], EN0["c1"], TR0["c2"], EN0["c2"]
    eksen, asama = etiket("EKSEN", v["eksen"]), etiket("ASAMA", v["asama"])
    hero = (f'<section class="hero"><p class="eksen" data-giris="1">{sp(eksen)} · {sp(asama)}</p>'
            f'<h1 data-giris="2">{sp(v["soru"])}</h1><p class="kisa" data-giris="3">{sp(v["kisa"])}{cip(v["kisa"].get("iz"))}</p>'
            f'{sablon["yazan"]}{sablon["aciklama"]}</section>')
    govde = ""
    for g in v.get("govde", []):
        b = f'<section class="bolum"><h2>{sp(g["h"])}</h2>'
        for bl in g["bloklar"]:
            if bl["tur"] == "p":
                b += f'<p>{sp(bl)}{cip(bl.get("iz"))}</p>'
            elif bl["tur"] == "liste":
                b += '<ul class="liste">' + "".join(f'<li>{sp(md)}{cip(md.get("iz"))}</li>' for md in bl["maddeler"]) + "</ul>"
            elif bl["tur"] == "adim":
                b += '<div class="adimlar">' + "".join(
                    f'<div class="adim"><div class="no">{i}</div><div><h3>{sp(a["b"])}</h3><p>{sp(a)}{cip(a.get("iz"))}</p></div></div>'
                    for i, a in enumerate(bl["adimlar"], 1)) + "</div>"
            else:
                raise Dur(f"yeni cevap: bilinmeyen blok türü {bl['tur']} ({slug})")
        govde += b + "</section>"
    if v.get("sss"):
        govde += (f'<section class="bolum sss">{sablon["sss_h2"]}' + "".join(
            f'<details><summary>{sp(q["q"])}</summary><div class="cevap"><p>{sp(q)}{cip(q.get("iz"))}</p></div></details>' for q in v["sss"]) + "</section>")
    stil = "".join(m.group(0) for m in re.finditer(r"<style\b[^>]*>.*?</style>", t0, re.S))
    bas_b = "".join(bas_betikleri(t0))
    kizi0 = next(m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", t0, re.S) if "window.RC_KIMLIK" in m.group(0))
    kullan = sorted(set(rapor["iz"]) | set(re.findall(r'<code class="k">([^<]+)</code>', "".join(sablon.values()))))
    kizi = re.sub(r"window\.RC_KIMLIK = \{.*?\};\n", lambda _: "window.RC_KIMLIK = " + json.dumps({c: kim[c] for c in kullan if c in kim}, ensure_ascii=False) + ";\n", kizi0, count=1, flags=re.S)
    kizi = re.sub(r"window\.RC_SOZ = \{.*?\};\n", lambda _: "window.RC_SOZ = " + json.dumps({c: soz[c] for c in kullan if c in soz}, ensure_ascii=False) + ";\n", kizi, count=1, flags=re.S)
    i18n = i18n0[:m.start()] + f'var TR={json.dumps(tr, ensure_ascii=False)}, EN={json.dumps(en, ensure_ascii=False)};\n  var V="{dil}";' + i18n0[m.end():]
    obur = [x.group(0) for x in re.finditer(r"<script\b[^>]*>.*?</script>", t0[t0.index("<body"):], re.S)
            if "ld+json" not in x.group(0)[:60] and x.group(0) not in (i18n0, kizi0)]
    return (f'<!doctype html>\n<html lang="{dil}">\n<head>\n<meta charset="utf-8">\n<title>{html_mod.escape(v["baslik"], quote=False)}</title>\n'
            f'<link rel="canonical" href="https://recla.app/cevap/{slug}">\n{stil}\n{bas_b}\n</head>\n<body>\n{dil0}'
            f'<main class="sayfa">{sablon["ust"]}{iz}{hero}{govde}{sablon["son"]}{sablon["imza"]}</main>\n'
            f'{kizi}\n{i18n}\n{"".join(obur)}\n</body>\n</html>\n')



# ── mevcut cevaplarda ifade düzeltmesi + /m/cevaplar dizinine yeni satır (aynı veri) ──
SOZLUK_RE = re.compile(r"var TR=(\{.*?\}), EN=(\{.*?\});\n", re.S)


def sozluk_isle(t, fn):
    m = SOZLUK_RE.search(t)
    if not m:
        raise Dur("dil sözlüğü yok")
    tr, en = json.loads(m.group(1)), json.loads(m.group(2))
    fn(tr, en)
    return t[:m.start()] + f"var TR={json.dumps(tr, ensure_ascii=False)}, EN={json.dumps(en, ensure_ascii=False)};\n" + t[m.end():]


DUZELTME_RAPOR = {}


def duzelt(t, slug):
    """duzeltme satırı: h1 / kisa (ilk paragraf) eski metin BİREBİR bulunursa sayfada ve sözlükte değişir (bulunmazsa DURUR); baslik <title>'da."""
    d = next((x for x in yeni_veri().get("duzeltme", []) if x["slug"] == slug), None)
    if not d:
        return t
    rapor = DUZELTME_RAPOR.setdefault(slug, [])
    main = oge(t, r'<main class="sayfa"')
    hero = oge(main, r'<section class="hero"')
    yeni_hero = hero
    degis = {}
    for alan, desen in (("h1", r"<h1\b"), ("kisa", r'<p class="kisa"')):
        if alan not in d:
            continue
        el = oge(hero, desen)
        sp = re.search(r'<span data-i18n="(c\d+)">(.*?)</span>', el, re.S)
        canli_metin, eski, yeni = _duz(sp.group(2)), _duz(d[alan]["eski"]), _duz(d[alan]["yeni_tr"])
        if canli_metin != eski:
            # veri "eski"yi cevap-ek kaynağından almış, canlı metnin sonu sonradan değişmiş olabilir: yalnız değişen BAŞ uygulanır
            # (eski/yeni ortak sonu atılır; canlı aynı başla başlamıyorsa DURUR) — canlının güncel cümleleri eskiye dönmez
            k = 0
            while k < min(len(eski), len(yeni)) and eski[-1 - k] == yeni[-1 - k]:
                k += 1
            eski_on, yeni_on = eski[:len(eski) - k], yeni[:len(yeni) - k]
            if not eski_on or not canli_metin.startswith(eski_on):
                raise Dur(f"düzeltme: {slug} {alan} eski metin birebir değil ve baş farkı canlıya uymuyor: {canli_metin[:70]}")
            d = {**d, alan: {**d[alan], "yeni_tr": yeni_on + canli_metin[len(eski_on):]}}
            rapor.append(f"{alan}: veri 'eski'si canlıdan farklı → yalnız baş: '{eski_on[:50]}' → '{yeni_on[:50]}'")
        dil_metin = d[alan]["yeni_tr"] if 'lang="en"' not in t[:300] else d[alan].get("yeni_en") or d[alan]["yeni_tr"]
        yeni_el = el.replace(sp.group(0), f'<span data-i18n="{sp.group(1)}">{_md(dil_metin)}</span>', 1)
        yeni_hero = yeni_hero.replace(el, yeni_el, 1)
        degis[sp.group(1)] = d[alan]
        rapor.append(f"{alan}: {_duz(sp.group(2))[:60]} → {_duz(dil_metin)[:60]}")
    t = t.replace(hero, yeni_hero, 1)
    def fn(tr, en):
        for k, v in degis.items():
            tr[k] = _md(v["yeni_tr"])
            if v.get("yeni_en"):
                en[k] = _md(v["yeni_en"])
    if degis:
        t = sozluk_isle(t, fn)
    if d.get("baslik"):
        t = re.sub(r"<title>.*?</title>", f"<title>{html_mod.escape(d['baslik'], quote=False)}</title>", t, count=1, flags=re.S)
        rapor.append(f"title → {d['baslik']}")
    return t


# sayfa bazlı onaylı düğme istisnası (şef 9 Eki, rJ8kjd5C "don't create new confusions"): Google işletme profili sayfasında "İşletme profilini aç…"
# sayfa konusuyla karışır → SM'nin ikinci sıradaki onaylı-aday metni; hedef aynı (/m/app?teshis=1). Ortak son adımın kendi düğme kuralı bu sayfa
# basılırken bu metinle çalışır (düğmeler · sözlük · sohbet düğmesi adı); EN karşılığı da (SM 9 Eki birebir).
# DKS §AX3 (13 Eki): A3 metni sayfa konusuyla karışmıyor, "Üye ol" hesapsız /teshis akışıyla çelişir → bu sayfa da A3 (ka22_teshis çevirir)
DUGME_SAYFA = {"m/cevap/google-isletme-profili/index.html": ("On beş dakikalık ücretsiz teşhisi al", "Get the free fifteen-minute diagnosis")}   # (TR, EN) · EN SM 9 Eki ("profile" yok)


def duzeltme_seo(h, slug):
    """düzeltme satırının baslik/aciklama'sı: seo_uygula tools/kur/seo/seo.json'daki eski değeri basar; veri yeniyse son adımdan sonra title +
    og:title (+ meta/og:description) yeni değerle (seo.json güncellenince etkisiz). seo.json ortak dosya: güncellemesi magician/SEO işi."""
    d = next((x for x in yeni_veri().get("duzeltme", []) if x["slug"] == slug), None)
    if not d:
        return h
    e = lambda x: html_mod.escape(x, quote=True)
    if d.get("baslik"):
        if len(d["baslik"]) > 60:
            raise Dur(f"düzeltme başlık > 60: {slug}")
        h = re.sub(r"<title>.*?</title>", f"<title>{html_mod.escape(d['baslik'], quote=False)}</title>", h, count=1, flags=re.S)
        h = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{e(d["baslik"])}">', h, count=1)
    if isinstance(d.get("aciklama"), str) and d["aciklama"]:
        if len(d["aciklama"]) > 155:
            raise Dur(f"düzeltme açıklama > 155: {slug}")
        h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(d["aciklama"])}">', h, count=1)
        h = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{e(d["aciklama"])}">', h, count=1)
    return h


def yeni_seo(h, slug):
    """yeni cevap: seo.json'da girdi yoksa title + meta description + og (= title/meta) + lang (EN sayfa). seo.json girdisi varsa seo_uygula basmıştır."""
    v = next(x for x in yeni_veri()["yeni"] if x["slug"] == slug)
    if len(v["baslik"]) > 60 or len(v["aciklama"]) > 155:
        raise Dur(f"yeni cevap seo sınırı (title ≤60 · meta ≤155): {slug} {len(v['baslik'])}/{len(v['aciklama'])}")
    if 'name="description"' not in h:
        e = lambda x: html_mod.escape(x, quote=True)
        h = re.sub(r"<title>.*?</title>", f"<title>{html_mod.escape(v['baslik'], quote=False)}</title>", h, count=1, flags=re.S)
        h = h.replace("</title>", f'</title>\n<meta name="description" content="{e(v["aciklama"])}">\n<meta property="og:title" content="{e(v["baslik"])}">'
                      f'\n<meta property="og:description" content="{e(v["aciklama"])}">\n<link rel="canonical" href="https://recla.app/cevap/{slug}">', 1)
    if v["dil"] == "en":
        h = h.replace('<html lang="tr"', '<html lang="en"', 1)
    return h


def kaynak_duzen(t, kaynak_yol):
    """şef fişi 9 Eki: cevaplarda ifade düzeltmesi, /cevaplar'da yeni satırlar (basımda ve sayımda aynı)."""
    m = re.match(r"cevap/(.+)\.html$", kaynak_yol)
    if m:
        return duzelt(t, m.group(1))
    if kaynak_yol == "cevaplar.html":
        return dizin_ekle(t)
    return t


def dizin_ekle(t):
    """/cevaplar kaynağına yeni sayfaların satırı: dizin_bolum başlığının altındaki soru listesinin sonuna (canlı satır biçimi)."""
    yeni = yeni_veri().get("yeni", [])
    if not yeni:
        return t
    ekle, n = {}, [0]
    sys.path.insert(0, str(KOK / "tools" / "kur"))
    import cevap_metin as CM
    for v in yeni:
        bas_ = re.search(r'<section class="bolum"><h2><span data-i18n="c\d+">%s</span></h2>' % re.escape(v["dizin_bolum"]), t)
        if not bas_:
            raise Dur(f"dizin: bölüm yok: {v['dizin_bolum']}")
        sec = oge(t, r"<section\b", bas_.start())
        ul = oge(sec, r'<ul class="soru-liste"')
        asama = v["asama"] if isinstance(v["asama"], (list, tuple)) else CM.ASAMA[v["asama"]]
        n[0] += 1; k = f"yd{n[0]}"
        ekle[k] = asama
        soru = v["soru"][0] if v["dil"] == "tr" else v["soru"][1]
        li = (f'<li data-kova="degil" data-neden="gezinme"><a href="/cevap/{v["slug"]}" lang="{v["dil"]}">{_md(soru)}</a>'
              f'<small><span data-i18n="{k}">{asama[0]}</span> · {v["dil"].upper()}</small></li>')
        t = t.replace(ul, ul[:-len("</ul>")] + li + "</ul>", 1)
    def fn(tr, en):
        for k, (a, b) in ekle.items():
            tr[k], en[k] = a, b
    return sozluk_isle(t, fn)


def bas(hedef, kaynak_yol, kalip, kab):
    cubuk, footer, sohbet = kab
    if kaynak_yol.startswith("dal:"):
        t = (KOK / kaynak_yol[4:]).read_text(encoding="utf-8")
    elif kaynak_yol.startswith("yeni:"):   # şef fişi 9 Eki: yeni cevap (JSON → canlı biçim)
        t = yeni_kaynak(kaynak_yol[5:])
    else:
        t = canli(kaynak_yol)
    t = kaynak_duzen(t, kaynak_yol)
    legal = kalip == "hukuk" or (kalip == "sirket" and '<main class="sayfa"' not in t)   # /hakkimizda canlıda rc-legal iskeletli
    if legal:
        par = ayristir_hukuk(t)
        govde = hukuk_govde(par) if kalip == "hukuk" else sirket_legal_govde(par)
        canli_css = canli("assets/legal.css")
        betikler = []
    else:
        beyin = kaynak_yol == "dal:beyin/index.html"
        par = ayristir_beyin(t) if beyin else ayristir_sayfa(t)
        par["imza"], KALDIRILAN[hedef] = kunye_ayikla(par["imza"], footer)
        if kalip == "yazi":
            govde = yazi_govde(par, hedef, beyin)
        elif kalip == "dizin":
            govde = dizin_govde(par)
        elif kalip == "sirket":
            govde = sirket_govde(par)
        else:
            govde = liste_govde(par, kalip)
        if kalip == "log":
            YER_TUTUCU[hedef] = {}
            govde = yer_tutucu(govde, YER_TUTUCU[hedef])
        # beyin: yalnız sayfanın kendi stili (ilk blok) + kendi betiği; dalın prototip kabuk katmanları (pb2/şerit/asistan) alınmaz
        canli_css = stiller(t)[0] if beyin else "\n".join(stiller(t))
        betikler = ['<script src="/beyin/beyin.js" defer></script>', BEYIN_DIL] if beyin else bas_betikleri(t) + govde_betikleri(t)
    baslik = html_mod.unescape(re.search(r"<title>(.*?)</title>", t, re.S).group(1)).strip()
    h = km.sayfa_kabugu(baslik, "m-sayfa-yazi" if kalip in ("yazi", "hukuk", "sirket") else "m-sayfa-haber", cubuk, govde,
                        bugun_footer(footer), "\n".join(betikler), re.search(r"<meta charset[^>]*>", t, re.I).group(0))
    h = h.replace("</body>", sohbet + "\n</body>", 1)
    if hedef.startswith("m/cevap/"):   # SSS ↔ gövde tekrarı: KALKAR satırları (yalnız silme)
        SSS_RAPOR[hedef] = []
        h = sss_sil(h, hedef.split("/")[2], SSS_RAPOR[hedef])
    if hedef == "m/robots/hareket/index.html":
        if h.count(HAREKET_BAG) != 1:
            raise Dur("hareket kanıt bağı satırı 1 değil")
        h = h.replace(HAREKET_BAG, HAREKET_BAG_M, 1).replace("</body>", SAYFALA + "\n</body>", 1)
    h = capa(h)
    h, k_stil = kaynak_izi(t, h, hedef)
    kapsam = km.css_kapsamla(canli_css, ".m-ek-canli")
    ust = (f'<style data-kaynak="canli-kapsam">/* üretildi: kur_magician_ek.py · canlı sayfanın kendi stili .m-ek-canli altına kapsamlandı */\n{kapsam}\n</style>\n')
    # kalıp katmanı canlı kapsamın (.m-ek-canli .x = 0,2,0+) üstüne çıkar: her seçici ":root:root " önekli (+0,2,0)
    katman = onekle(ORTAK_KATMAN + KATMAN[kalip], ":root:root")
    alt = f'<style data-kaynak="anthropic-kalip">/* kalıp: {kalip} · anthropic.com mobil ölçüsü (plan-anlik/20261008-MAGICIAN-EK/anth) */\n{katman}\n</style>\n'
    lnk = '<link rel="stylesheet" href="/assets/magician.css">'
    h = h.replace(lnk, ust + lnk + "\n" + alt, 1)
    if k_stil:
        h = h.replace("</head>", k_stil + "\n</head>", 1)
    dugme_istisna = DUGME_SAYFA.get(hedef)
    if dugme_istisna:   # şef kararı 9 Eki: bu sayfada onaylı düğme metni sayfa konusuyla karışıyor → SM'nin ikinci onaylı adayı (hedef aynı)
        eski_dugme = (km.DUGME_YENI, km.DUGME_EN)
        km.DUGME_YENI, km.DUGME_EN = dugme_istisna
    try:
        h = km.son_adim(km.kod_sar(maske(h)), hedef)
    finally:
        if dugme_istisna:
            km.DUGME_YENI, km.DUGME_EN = eski_dugme
    if kaynak_yol.startswith("yeni:"):
        h = yeni_seo(h, kaynak_yol[5:])
    # duzeltme_seo kaldırıldı (şef 9 Eki "ikisi aynı olunca kaldırırsın"): 8 düzeltme + 5 yeni sayfanın title/meta'sı tools/kur/seo/seo.json'da;
    # seo_uygula aynı değeri basıyor (kaldırma öncesi/sonrası --sina 0). Fonksiyon kayıt için duruyor.
    return h   # ortak son adım (kur_magician.son_adim: künye · onaylı metin · vaat · sohbet · teşhis · düğme · hız)   # kod/kodumsu yazı SF Mono (kur_magician.kod_sar) · hız son adımı (kur_magician.hizlandir, görünüm aynı)


# ── içerik sayımı: canlı içerik bölgesi ↔ prototip <main id="m-ana"> (+ yatırımcı alt çubuğu) ──
def _metin(h):
    h = re.sub(r"<(script|style|svg|template)\b.*?</\1>", " ", h, flags=re.S)
    h = re.sub(r"<[^>]+>", " ", h)
    return Counter(re.findall(r"\S+", html_mod.unescape(h)))


def _say(h):
    return {"metin": _metin(h), "i18n": len(re.findall(r'data-i18n="', h)), "k": len(re.findall(r'<code class="k"', h)),
            "a": len(re.findall(r"<a\b", h)), "li": len(re.findall(r"<li\b", h)), "tr": len(re.findall(r"<tr\b", h)),
            "img": len(re.findall(r"<(img|canvas)\b", h)), "details": len(re.findall(r"<details\b", h))}


def icerik_canli(t, kalip, beyin, alt="", hedef=""):
    if kalip == "hukuk" or (kalip == "sirket" and '<main class="sayfa"' not in t):
        return km.vaat_kaldir(km.govde_kunye(ic(oge(t, r"<main\b")), hedef, alt), hedef)   # Y2 künye + #4 vaat: prototiple aynı kural
    main = oge(t, r'<main class="sayfa"')
    main = main.replace(oge(main, r'<header class="ust'), "", 1)
    if '<div class="dil"' in main:
        main = main.replace(oge(main, r'<div class="dil"'), "", 1)
    if '<nav class="iz"' in main:   # kırıntı yolu: anthropic'te yok, basılmaz (tekrar temizliği)
        main = main.replace(oge(main, r'<nav class="iz"'), "", 1)
    if '<p class="imza"' in main:   # künye: alt bilgide bulunan parçalar düşer (kunye_ayikla ile aynı kural)
        im = oge(main, r'<p class="imza"')
        main = main.replace(im, kunye_ayikla(im, alt)[0], 1)
    if kalip == "log":   # C7 yer tutucu: prototiple aynı kural (sayımda boş hücre "—" eksik sayılmaz; değiştirilen adet ayrıca raporlanır)
        main = yer_tutucu(main)
    if '<section class="bolum sss"' in main:   # SSS ↔ gövde tekrarı: prototiple aynı silme (silinen cümleler SONUC'ta)
        main = sss_sil(main, re.search(r'<link rel="canonical" href="https://recla\.app/cevap/([^"]+)"', t).group(1) if 'recla.app/cevap/' in t else "")
    if kalip == "dizin":   # C3 kart özeti: prototiple aynı kural
        main = re.sub(r'(<a class="vk-kart" href="[^"]+"><b>(.*?)</b><span>)(.*?)(</span>)',
                      lambda m: m.group(1) + ozet_sadele(m.group(2), m.group(3)) + m.group(4), main, flags=re.S)
    sonra = t[t.index(oge(t, r'<main class="sayfa"')):]
    if '<div class="alt-cubuk"' in sonra:
        main += oge(sonra, r'<div class="alt-cubuk"')
    if re.search(km.KOD_ISARET, main):
        main = re.sub(km.KOD_ISARET, r'<code class="k">\1</code>', main)
        for a_, b_ in km.LEJANT_ESKI:
            main = main.replace(a_, b_)
    return main


def icerik_proto(h):
    m = oge(h, r'<main class="m-ana')
    m = re.sub(r'<code class="m-kod">([^<]*)</code>', r"\1", m)   # kod sarması yalnız yazı tipi; sayımda kelimeyi bölmez
    if '<div class="alt-cubuk"' in h:
        m += oge(h, r'<div class="alt-cubuk"')
    return m


def say(kab):
    rapor, kayip = [], 0
    for hedef, kaynak_yol, kalip in SAYFALAR:
        beyin = kaynak_yol.startswith("dal:")
        t = (KOK / kaynak_yol[4:]).read_text(encoding="utf-8") if beyin else (yeni_kaynak(kaynak_yol[5:]) if kaynak_yol.startswith("yeni:") else canli(kaynak_yol))
        t = kaynak_duzen(t, kaynak_yol)   # düzeltme/yeni satır sayımda da (değişen metin DUZELTME_RAPOR'da)
        y = KOK / hedef
        if not y.exists():
            rapor.append({"sayfa": "/" + hedef[:-10], "durum": "YOK"}); kayip += 1; continue
        # canlı tarafa da aynı ████ sarması (maske: metin aynı, yalnız span) — yoksa "(████)" sayımda bölünür
        _ist = DUGME_SAYFA.get(hedef)   # sayfa düğme istisnası sayımda da (basımla aynı)
        if _ist:
            _eski_d = (km.DUGME_YENI, km.DUGME_EN)
            km.DUGME_YENI, km.DUGME_EN = _ist
        try:
            c, p = _say(maske(km.ad_donustur(km.ad_kaldir((km.yatirimci_sayim if hedef == "m/yatirimci/index.html" else (lambda x: x))(km.kitle_disi_sayim(km.dugme_metin_sayim(km.sayi_bag_sayim(km.onayli_metin(icerik_canli(t, kalip, beyin, kab[1], hedef), hedef), hedef)), hedef)), hedef), hedef, "en" if '<html lang="en"' in t else "tr"))), _say(icerik_proto(y.read_text(encoding="utf-8")))   # onaylı metin + onaylı düğme metni: canlıya aynı değişiklik
        finally:
            if _ist:
                km.DUGME_YENI, km.DUGME_EN = _eski_d
        eksik = c["metin"] - p["metin"]
        fazla = p["metin"] - c["metin"]
        satir = {"sayfa": "/" + hedef[:-len("index.html")], "kalip": kalip, "kelime_canli": sum(c["metin"].values()), "kelime_proto": sum(p["metin"].values()),
                 "eksik_kelime": sum(eksik.values()), "eksik_ornek": list(eksik.elements())[:12], "fazla_kelime": sum(fazla.values()), "fazla_ornek": list(fazla.elements())[:12]}
        for k_ in ("i18n", "k", "a", "li", "tr", "img", "details"):
            satir[k_] = f'{c[k_]}/{p[k_]}'
        if eksik or any(p[k_] < c[k_] for k_ in ("i18n", "k", "li", "tr", "details")):
            kayip += 1
        rapor.append(satir)
    return rapor, kayip


def main():
    if not (KOK / "m" / "index.html").exists():   # KA22 (12 Eki): sayfalar köke taşındı; bu üretici m/ düzenini basar → --zorla ile de koşmaz
        print("KİLİT · KA22: /m/ sayfaları köke taşındı (dal kok/ka22-tasima). Bu üretici eski m/ düzenini basar; kök düzene uyarlanmadan koşmaz.", file=sys.stderr)
        sys.exit(3)
    if "--zorla" not in sys.argv:   # kilit: önce bu, sonra her şey (yazma 0)
        print("KİLİT (FAZ 0 · şef 6a2e1638 · 11 Eki 2026): /m/ 75 sayfa (m/app hariç) ELLE TUTULAN KAYNAK; ortak katman assets/recla-ortak.css · assets/magician.css · assets/m-kalip-*.css. Bu üretici d73a0fd1 öncesi düzeni basar, Sprint 0 + FAZ 0 işlerini (tek çubuk · tek alt bilgi · tek CSS · Kaynak İzi) siler. Bkz Bilinc/orkestra/plan-anlik/20261011-ONARIM-FAZ0-SONUC.md. Yine de çalıştırmak için --zorla.", file=sys.stderr)
        sys.exit(3)
    sina, say_kip = "--sina" in sys.argv, "--say" in sys.argv
    try:
        kab = kabuk()
        if say_kip:
            rapor, kayip = say(kab)
            print(json.dumps(rapor, ensure_ascii=False, indent=1))
            print(f"sayfa {len(rapor)} · içerik kaybı olan {kayip}")
            return 1 if kayip else 0
        sayfalar = {KOK / h: bas(h, k, kl, kab) for h, k, kl in SAYFALAR}
        sayfalar.update(km.EK_DOSYA)   # hizlandir'in içerik adresli yan dosyaları (/m/_dil/<özet>.js)
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    if __import__("os").environ.get("CIKTI_KOK"):   # sınama çıktısı ağaç dışına (kur_magician ile aynı)
        sayfalar = {Path(__import__("os").environ["CIKTI_KOK"]) / y.relative_to(KOK): h for y, h in sayfalar.items()}
    degisen = [y for y, h in sayfalar.items() if not y.exists() or y.read_text(encoding="utf-8") != h]
    if sina:
        print(f"değişecek {len(degisen)}")
        return 1 if degisen else 0
    for y in degisen:
        y.parent.mkdir(parents=True, exist_ok=True)
        y.write_text(sayfalar[y], encoding="utf-8")
        print(f"yazıldı {__import__('os').path.relpath(y, KOK)} · {len(sayfalar[y])} B")
    return 0


if __name__ == "__main__":
    sys.exit(main())
