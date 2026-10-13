#!/usr/bin/env python3
"""Magician K5 · ana sayfa prototipi: anthropic.com ana sayfa düzeni, Recla metni (prototip dalı, /m/).

Kaynak düzen ölçümü: Bilinc/orkestra/plan-anlik/20261007-MAGICIAN-K5/ (adim0/ADIM0-TEKNOLOJI.md ·
harita/anth-ana-390.json). Teknik: tek HTML + duyarlı CSS (anthropic.com mobil ve masaüstüne aynı baytı
gönderiyor; ana sayfa Webflow kırılımları 991/767/479, akışkan ölçek clamp()).

Metin kuralı: yeni görünür metin 0. Bütün metin bugünkü basılı index.html'den, öğeler İÇERİKLERİYLE AYNEN
kopyalanır (data-i18n span'ları, <code class="k"> kaynak izi çipleri, bağlar). Bir parça bulunamazsa DURUR.

Kullanım:  python3 tools/kur/kur_magician.py            # m/index.html yazar
           python3 tools/kur/kur_magician.py --sina     # yazmadan farkı söyler (çıkış 1 = değişecek)
"""
import json
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/
import os
import re
import html as html_mod
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parents[2]
# ana sayfa metni = canlı recla.app (main 4b5f27f8 index.html; canlıyla md5 eşit, 7 Eki) · şef kararı B (7 Eki): metin + Kaynak İzi canlıyla eşit (54)
KAYNAK = KOK / "tools" / "kur" / "kaynak" / "index-main-4b5f27f8.html"
# vitrin (#beyin) ve #calisan canlıda yok → prototip eki, fiş tabanı tek-son-nav 9cab8d81 index.html'den; /robots ve vaka da oradan
KAYNAK_DAL = K22.yol(KOK, "index.html")
# /robots ve vaka da canlıdan (main 4b5f27f8; canlıyla md5 eşit, 7 Eki)
KAYNAK_ESKI = KOK / "tools" / "kur" / "kaynak" / "index-eski-7f5866b4.html"   # üçgenden önceki canlı (5 Eki 11:34; git show 7f5866b4:index.html ile bayt bayt aynı) — kod yazılı çip + parıltı
KAYNAK_ROBOTS = KOK / "tools" / "kur" / "kaynak" / "robots-main-4b5f27f8.html"
KAYNAK_VAKA_DIZIN = KOK / "tools" / "kur" / "kaynak" / "vaka-dizin-main-4b5f27f8.html"   # /vaka (canlıyla md5 eşit)
KAYNAK_VAKA = {"danismanlik-gorunurluk": KOK / "tools" / "kur" / "kaynak" / "vaka-danismanlik-gorunurluk-main-4b5f27f8.html"}
HEDEF = KOK / "m" / "index.html"


class Dur(Exception):
    pass


def oge(t, desen, bas=0):
    """desen'in eşlediği açılış etiketinden başlayıp aynı etiketin eşleşen kapanışına kadar (derinlik sayarak)."""
    m = re.compile(desen, re.S).search(t, bas)
    if not m:
        raise Dur(f"bulunamadı: {desen}")
    ad = re.match(r"<([a-zA-Z0-9]+)", m.group(0)).group(1).lower()
    ac = re.compile(rf"<{ad}\b", re.I)
    kapa = re.compile(rf"</{ad}\s*>", re.I)
    i, d = m.end(), 1
    while d:
        a, k = ac.search(t, i), kapa.search(t, i)
        if not k:
            raise Dur(f"kapanmadı: {desen}")
        if a and a.start() < k.start():
            d, i = d + 1, a.end()
        else:
            d, i = d - 1, k.end()
    return t[m.start():i]


def ic(html):
    """Öğenin iç HTML'i (dış etiket hariç)."""
    return html[html.index(">") + 1: html.rindex("<")]


def tek(t, desen):
    n = len(re.findall(desen, t, re.S))
    if n != 1:
        raise Dur(f"{n} kez (1 olmalı): {desen}")
    return oge(t, desen)


def betik(t, isaret):
    """İçinde isaret geçen satır içi <script> bloğu (tek olmalı)."""
    bul = [m.group(0) for m in re.finditer(r"<script\b[^>]*>.*?</script>", t, re.S) if isaret in m.group(0)]
    if len(bul) != 1:
        raise Dur(f"betik {len(bul)} kez (1 olmalı): {isaret}")
    return bul[0]


def parcala_dal(t):
    """fiş tabanı (tek-son-nav) index.html ayrıştırıcısı: /robots ve vaka sayfalarının ortak parçaları."""
    p = {}
    sahne_bolum = tek(t, r'<section class="beyin-bolum" id="beyin"')
    ilk = oge(sahne_bolum, r'<div class="ilk-ekran"')
    p["h1"] = oge(ilk, r"<h1\b")
    p["alt"] = oge(ilk, r'<p class="alt"')
    eylem = oge(ilk, r'<div class="eylem"')
    p["cta"] = oge(eylem, r'<a class="pill vurgu"')
    p["ne_olur"] = oge(eylem, r'<p class="ne-olur"')
    p["beyin_ust"] = oge(sahne_bolum, r'<p class="beyin-ust"')
    p["beyin_sahne"] = oge(sahne_bolum, r'<div class="beyin-sahne"')
    p["beyin_betik"] = oge(sahne_bolum, r"<script\b")
    menu = tek(t, r'<nav id="menu-panel"')
    p["menu_baglar"] = re.findall(r'<a\b[^>]*href="(?!#)[^"]*"[^>]*>.*?</a>', menu, re.S)
    p["dil"] = oge(menu, r'<div class="dil')
    for kimlik in ["hero", "calisan", "kanit", "problem", "geo", "fayda", "misyon", "teklif", "itiraz", "sss", "hakkimizda", "son"]:
        p[kimlik] = tek(t, rf'<section\b[^>]*\bid="{kimlik}"')
    p["alt_bilgi"] = tek(t, r'<footer class="alt-bilgi"')
    p["marka_svg"] = None
    p["b_kimlik"] = betik(t, "window.RC_KIMLIK")
    p["b_dil"] = betik(t, 'var TR={"kvz1"')
    p["b_belir"] = betik(t, 'var IO="IntersectionObserver" in window;')
    p["head_meta"] = re.search(r'<meta charset[^>]*>', t).group(0)
    p["sohbet_dugme"] = tek(t, r'<button[^>]*class="sohbet-dugmesi"')
    p["sohbet_pencere"] = tek(t, r'<div class="sohbet-pencere"')
    p["b_sohbet"] = betik(t, 'document.querySelector("[data-sohbet]")')
    return p


KOD_K = r'<code class="k"[^>]*>[^<]*</code>'   # Kaynak İzi işareti (canlıda boş + data-k, dalda metinli)


def parcala_ana(t, dal):
    """Canlı recla.app (main) ana sayfası + daldan yalnız vitrin (#beyin) ve #calisan."""
    p = {}
    sahne_bolum = tek(dal, r'<section class="beyin-bolum" id="beyin"')
    p["beyin_ust"] = oge(sahne_bolum, r'<p class="beyin-ust"')
    p["beyin_sahne"] = oge(sahne_bolum, r'<div class="beyin-sahne"')
    p["beyin_betik"] = oge(sahne_bolum, r"<script\b")
    p["calisan"] = tek(dal, r'<section\b[^>]*\bid="calisan"')
    hero = tek(t, r'<section\b[^>]*\bid="hero"')
    p["h1"] = oge(hero, r"<h1\b")
    p["alt"] = oge(hero, r'<p class="alt"')
    eylem = oge(hero, r'<div class="eylem"')
    p["cta"] = oge(eylem, r'<a class="pill vurgu"')
    aciklama = oge(eylem, r'<p class="aciklama mikro"')
    p["ne_olur"] = aciklama.replace('class="aciklama mikro"', 'class="ne-olur"', 1)
    kalan = hero
    for x in (p["h1"], p["alt"], p["cta"], aciklama):
        kalan = kalan.replace(x, "", 1)
    p["hero"] = kalan                     # üst satır + "Ölçümü gör" + ölçüm tablosu → ek bölüm
    menu = tek(t, r'<nav id="menu-panel"')
    p["menu_baglar"] = re.findall(r'<a\b[^>]*href="(?!#)[^"]*"[^>]*>.*?</a>', menu, re.S)
    p["menu_kapat"] = re.search(r'<span data-i18n="k9">[^<]*</span>', menu).group(0)
    baslik = tek(t, r"<header\b")
    p["dil"] = oge(baslik, r'<div class="dil')
    p["menu_etiket"] = oge(oge(baslik, r'<button[^>]*data-menu\b'), r"<span\b")
    p["marka_alt"] = oge(baslik, r'<div class="alt"')
    for kimlik in ["kanit", "problem", "geo", "fayda", "misyon", "teklif", "itiraz", "sss", "hakkimizda", "son"]:
        p[kimlik] = tek(t, rf'<section\b[^>]*\bid="{kimlik}"')
    p["alt_bilgi"] = tek(t, r'<footer class="alt-bilgi"')
    p["b_kimlik"] = betik(t, "window.RC_KIMLIK")
    # dil sözlüğü canlıdan; vitrin anahtarları (kb*) canlı sözlükte yok → dal sözlüğünden aynı girişler eklenir (yeni metin değil)
    b_dil = betik(t, 'var TR={"k1"')
    dal_dil = betik(dal, 'var TR={"kvz1"')
    vit_k = sorted(set(re.findall(r'data-i18n="(kb\d+)"', sahne_bolum)))
    for nesne in ("TR", "EN"):
        govde = re.search(rf"\b{nesne}=\{{(.*?)\}}[;,]", dal_dil, re.S).group(1)   # dalda "var TR={…}, EN={…};"
        ekle = "".join(m.group(0) + ", " for k in vit_k for m in [re.search(rf'"{k}":\s*"(?:[^"\\]|\\.)*"', govde)] if m)
        if len(re.findall(rf"\b{nesne}=\{{", b_dil)) != 1:
            raise Dur(f"canlı sözlükte {nesne}={{ tek değil")
        b_dil = re.sub(rf"\b{nesne}=\{{", lambda m: m.group(0) + ekle, b_dil, count=1)
    p["b_dil"] = b_dil
    p["b_belir"] = betik(t, 'var IO="IntersectionObserver" in window;')
    p["head_meta"] = re.search(r'<meta charset[^>]*>', t).group(0)
    p["sohbet_dugme"] = tek(t, r'<button[^>]*class="sohbet-dugmesi"')
    p["sohbet_pencere"] = tek(t, r'<div class="sohbet-pencere"')
    # canlıdaki betik menü + sohbet + teşhis gönderimini birlikte taşır; prototipte yalnız sohbet parçası (gönderim prototip-form.js'te kapalı)
    b = betik(t, 'document.querySelector("[data-sohbet]")')
    sohbet = re.search(r'\(function\(\)\{var b=document\.querySelector\("\[data-sohbet\]"\).*?\}\)\(\);', b, re.S)
    if not sohbet:
        raise Dur("sohbet betiği ayrılamadı")
    p["b_sohbet"] = "<script>" + sohbet.group(0) + "</script>"
    # #calisan canlı şeridi: daldaki betik /robots/hareket.json'dan sayaçları ve "Son kayıt" yazısını basar; taşınmayınca
    # 24 Eyl "Basım anı" kalıyordu (iOS simülatör denetçisi Y4: aynı olgu iki tarih). Seçici /m/ ek bölümüne uyarlanır.
    bc = betik(dal, 'querySelector("[data-calisan]")')
    calisan = re.search(r'\(function\(\)\{var s=document\.querySelector\("\[data-calisan\]"\).*?window\.RC_CANLI_YENILE=function\(\)\{if\(eski\)eski\(\);cek\(\);\};\}\)\(\);', bc, re.S)
    if not calisan:
        raise Dur("calisan betiği ayrılamadı")
    p["b_calisan"] = "<script>" + calisan.group(0).replace('[data-calisan]', '[data-ek=\\"calisan\\"]', 1) + "</script>"
    return p



def kaplayan_etiket(html):
    """Kartı/satırı kaplayan bağın gizli metni → aria-label: görünür metinde (innerText) tekrar olmaz, erişilebilir ad aynı kalır."""
    def degis(m):
        ad = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(2))).strip().replace('"', "&quot;")
        return f'{m.group(1)} aria-label="{ad}"></a>'
    return re.sub(r'(<a class="m-kaplayan" href="[^"]+")><span class="m-gizli">(.*?)</span></a>', degis, html, flags=re.S)


def bag_bul(t, metin):
    """Sayfadaki, görünür metni `metin` ile başlayan ilk <a> (aynen)."""
    for m in re.finditer(r'<a\b[^>]*>.*?</a>', t, re.S):
        if re.sub(r"<[^>]+>", "", m.group(0)).strip().startswith(metin):
            return m.group(0)
    raise Dur(f"bağ yok: {metin}")


def href(a):
    return re.search(r'href="([^"]+)"', a).group(1)


def ic_metin(a):
    """<a> içeriği (span'lar dahil) — dış etiket hariç."""
    return a[a.index(">") + 1: a.rindex("</a>")]


def footer_grubu(alt, baslik):
    """Alt bilgide başlığı `baslik` olan grubun başlık span'ı + bağları."""
    for g in re.findall(r'<div class="grup">.*?</div>', alt, re.S):
        if re.sub(r"<[^>]+>", "", g).strip().startswith(baslik):
            ilk = re.match(r'<div class="grup">\s*<(span|p|b|strong|h3)\b', g)
            bas = oge(g, rf"<{ilk.group(1)}\b") if ilk else baslik     # derinlik sayarak: <b><span>…</span></b> bütün
            return ic(bas) if ilk else bas, re.findall(r'<a\b[^>]*>.*?</a>', g, re.S)
    raise Dur(f"alt bilgi grubu yok: {baslik}")


OK_SVG = '<svg class="m-ok" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 6h9M6.5 2.5 10 6l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
ACILIR_SVG = '<svg class="m-acilir-ok" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 6 4.5 4.5L12.5 6" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
SOSYAL_SVG = {
    "instagram": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="2.5" width="15" height="15" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="10" cy="10" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14.4" cy="5.6" r="1" fill="currentColor"/></svg>',
    "x.com": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h4l10 14h-4zM17 3l-5.6 6.3M3 17l5.6-6.3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    "linkedin": '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="2.5" width="15" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6.5 8.5v5M6.5 6v.1M9.5 13.5v-5M9.5 10.5c0-1.2 1-2 2-2s2 .8 2 2v3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
}


GSAP_SIRA = ["gsap.min.js", "TextPlugin.min.js", "SplitText.min.js", "ScrollTrigger.min.js"]   # referans yükleme sırası (anthropic.com ana sayfa)


def gsap_betikleri():
    """GSAP 3.15 dosyaları depoda (assets/gsap/) varsa referans sırasıyla; yoksa boş (sayfa son hâli gösterir)."""
    kok = KOK / "assets" / "gsap"
    if not all((kok / f).exists() for f in GSAP_SIRA):
        return ""
    return "".join(f'<script src="/assets/gsap/{f}" defer></script>\n' for f in GSAP_SIRA)


# 9 Eki SM yazım süreci (fiş 20261009-1521 · SONUC plan-anlik/20261009-SM-COPY-KART-SONUC.md): ana sayfa kart gövdesi kısa, başlığı tekrar etmez.
# Kaynak İzi: fKqscbp8 Drafting and Review ASR-video2 :31 ("go back and repeat everything again") · :65-77 ("no one likes to read a bunch
# of stuff … When in doubt, delete it") · :53-58 (specific, not vague). Çipler yalnız kartın kendi canlı çiplerinden (yeni çip 0).
# Kart 3 "Ay-be-ay" yazmaz: kartın SÜRE değeri zaten o (tekrar 0). Uzunluklar 1024·1280·1440'ta üç kartın düğmesi aynı çizgide olacak biçimde WebKit'te ölçülerek seçildi (rozetli 3. kart bir satır kısa).
# Kalkan ayrıntı (kart 2 vaka paragrafı k112, kart 3 GEO paragrafı k118, ayda bir tek sayfalık özet) sitede /m/cevap fiyat sayfasında ve
# kartın "Vakayı gör" düğmesinde duruyor. Sözlük değeri aynı anahtarda değişir (TR + EN), kart dışı kullanım 0.
# ── Sprint 0 (fiş 20261010-0503 · Fable eleştirisi §1 · K80′: motor çıktısından önce YENİ CÜMLE 0 — yalnız kaldır/daralt/hizala/birleştir) ──
KART_BASILAN = 2   # kusur #5 KALDIR: üçüncü kademe (k116 "Aylık Abonelik" · k115 "profesyonel" · k114 "Sürekli ürün") basılmaz; plan :834 "one strong offer, not a menu" · G32 ürün/SaaS dili 0
KIZ_ETIKET = ("Kaynak İzi", "Source Trail")   # kusur #10 BİRLEŞTİR: çiplerin önünde tek etiket + ölçülmüş çip sayısı (canlı çipin title metni; EN balon sözü)
KART_GOVDE = [
    ("k107", "Ücretsiz görüşmede, adının yapay zekâ cevaplarında geçip geçmediğini ölçmenin kapsamı yazılır. Bir firma için bir kez; yükümlülük yok.",
     "A free call that writes down the scope for measuring whether your name comes up in AI answers. Once per firm; no obligation.",
     ["y7Od6Ha0", "Bodmxk4H"]),
    ("k111", "Parayı getiren tek proje: reklamlı karşılama sayfası, randevu sayfası ya da harita görünürlüğü. Dahil: kurulum, ölçüm, haftalık üç satırlık rapor, yayından sonra yedi gün düzeltme.",
     "The one project that brings in money: a landing page with its ad, a booking page, or map visibility. Included: setup, measurement, a weekly three-line report, seven days of fixes.",
     ["y4NFj4Nv", "IcFneFCE"]),
    ("k117", "Her ay teşhis, kurulum ve müşteri bulma sürer; kurulan işler ayın otuz günü, günün yirmi dört saati çalışır. Yıllık kilit yok; istediğin ay bırakırsın.",
     "Diagnosis, setup and customer finding continue monthly; what's built runs every day, around the clock. No annual lock-in; stop any month.",
     ["y7Od6Ha0", "01M2DHQV"]),
]


def kart_govde(n, k, p1):
    """n. kartın gövdesi: KART_GOVDE metni + kartın kendi çiplerinden seçilenler. Anahtar ya da çip kartta yoksa DURUR."""
    anahtar, tr, _, cipler = KART_GOVDE[n]
    if f'data-i18n="{anahtar}"' not in p1:
        raise Dur(f"kart {n + 1}: {anahtar} yok")
    for c in cipler:
        if f'data-k="{c}"' not in k:
            raise Dur(f"kart {n + 1}: çip {c} kartta yok (yeni çip çizilmez)")
    return (f'<p><span data-i18n="{anahtar}">{html_mod.escape(tr, quote=False)}</span> '
            + " ".join(f'<code class="k" data-k="{c}" title="Kaynak İzi"></code>' for c in cipler) + "</p>")


def kart_sozluk(b_dil):
    """sözlükte (TR ilk, EN ikinci) KART_GOVDE anahtarlarının değeri; her anahtar tam 2 kez geçmeli."""
    for anahtar, tr, en, _ in KART_GOVDE:
        desen = rf'"{anahtar}": "(?:[^"\\]|\\.)*"'
        if len(re.findall(desen, b_dil)) != 2:
            raise Dur(f"sözlükte {anahtar} 2 değil")
        sira = iter([tr, en])
        b_dil = re.sub(desen, lambda m: f'"{anahtar}": ' + json.dumps(next(sira), ensure_ascii=False), b_dil)
    return b_dil


def bas_html(p, t):
    """anthropic.com ana sayfası (mobil önce): çubuk · menü · hero · vitrin · sürümler · liste · alt bilgi.
    Referansta olmayan bölüm YOK (denetçi 7 Eki). Metin bugünkü index.html'den aynen."""
    teklif = p["teklif"]
    p["b_dil"] = kart_sozluk(p["b_dil"])
    kart_html, i = [], 0
    while True:
        try:
            k = oge(teklif, r'<div class="kart(?: yol(?: onerilen)?)?"', i)
        except Dur:
            break
        i = teklif.index(k, i) + len(k)
        kart_html.append(k)
    if len(kart_html) != 3:
        raise Dur(f"teklif kartı {len(kart_html)} (3 olmalı)")
    # kart: başlık + İLK paragraf … SÜRE · TÜR · KAYNAK İZİ satırları … oklu koyu düğme (referans: DATE · CATEGORY · DETAILS + "Read announcement →")
    sure_deger = ["on beş dakika", "Otuz Günlük", "Ay-be-ay"]
    if 'href="/vaka/recla-geo"' not in t:
        raise Dur("/vaka/recla-geo bağı yok")
    zincir = bag_bul(t, "vaka sayfasında")   # Sprint 0 kusur #4/#8 DARALT: üç kart tek hedefe — tek sonuçlu vaka /vaka/zincir (kullanıcı 29 Eyl "killer case bu zincir olacak")
    dugme = [zincir, zincir, zincir]
    dugme_metin = ["Vakayı gör", "Vakayı gör", "Vakayı gör"]   # sayfadaki mevcut kısa bağ metni
    kartlar = []
    for n, k in enumerate(kart_html):
        h3 = oge(k, r"<h3\b")
        p1 = "".join(re.findall(r"<p\b.*?</p>", k, re.S))   # kartın BÜTÜN paragrafları (içerik kaybı 0)
        rozet = re.search(r'<span class="rozet-one">.*?(?=<div class="no">)', k, re.S)
        tur = re.search(r'<div class="no">(.*?)</div>', k, re.S)
        if not tur:
            raise Dur("kartta .no yok")
        tur_ic = re.sub(r"\s*·\s*on beş dakika", "", tur.group(1))
        if sure_deger[n] not in re.sub(r"<[^>]+>", "", k):
            raise Dur(f"kartta süre metni yok: {sure_deger[n]}")
        p1 = kart_govde(n, k, p1)
        p1_temiz = p1.replace("<p", '<p class="m-kart-p"')   # Kaynak İzi çipi canlıdaki yerinde, cümlenin içinde (fark tablosu 9 · 8 Eki)
        kartlar.append(f"""<div class="m-kart">
  <div class="m-kart-zemin"></div>
  <div class="m-kart-sol">
    {h3.replace("<h3", '<h3 class="m-kart-bas"', 1)}
    {('<div class="m-kart-rozet">' + rozet.group(0) + '</div>') if rozet else ""}{p1_temiz}
    <div class="m-kart-bosluk"></div>
    <ul class="m-meta">
      <li><div class="m-meta-ad">SÜRE</div><div class="m-meta-deger">{sure_deger[n]}</div></li>
    </ul>
    <div class="m-dugme-sar"><div class="m-dugme-kap m-dugme-koyu"><div class="m-dugme-metin">{dugme_metin[n]}</div>{OK_SVG}<a class="m-kaplayan" href="{href(dugme[n])}"><span class="m-gizli">{dugme_metin[n]}</span></a></div></div>
  </div>
</div>""")
    kartlar = kartlar[:KART_BASILAN]   # Sprint 0 kusur #5
    # liste: "Robotların kaydını oku" + 6 kayıt satırı (başlık + gri kategori)
    kanit = p["kanit"]
    h2_kanit = oge(kanit, r"<h2\b")
    misyon_ilk = re.search(r'<span data-i18n="[^"]+">[^<]*</span>', oge(p["misyon"], r"<p\b")).group(0)   # "Recla'nın misyonu" bölümünün ilk cümlesi, birebir
    baglar = re.findall(r'<a href="(/robots/[^"]+)">(.*?)</a>', oge(kanit, r'<p class="bag-satiri"'), re.S)
    tam = {h: ic_metin(a) for a in re.findall(r'<a href="/robots/[^"]+">.*?</a>', kanit, re.S) for h in [href(a)] if "(tamamı)" in a}
    kat_bas = re.search(r'<p class="bag-satiri">(.*?)<a', kanit, re.S).group(1)
    satirlar = []
    for h, ad in baglar:
        baslik = tam.get(h, ad)
        # tam kaydı olan satırda kategori = satırın kendi kısa adı (site · satış …); öbürlerinde giriş sözü iki noktasız
        # (rstrip span'ın dışında kalıyordu → "Robotların koşu kayıtları:" iki noktayla basılıyordu; iOS simülatör 7 Eki)
        kat = ad if h in tam else re.sub(r'data-i18n="(k\d+)">([^<]*?):\s*</span>', r'data-i18n="\1s">\2</span>', kat_bas.strip())
        satirlar.append(f'<div class="m-satir"><h3 class="m-satir-bas">{baslik}</h3><div class="m-satir-alt"><div class="m-satir-kat">{kat}</div></div><a class="m-kaplayan" href="{h}"><span class="m-gizli">{re.sub(r"<[^>]+>", "", baslik)}</span></a></div>')
    if len(satirlar) != 6:
        raise Dur(f"kayıt satırı {len(satirlar)} (6 olmalı)")
    # menü: 5 satır (3'ü açılır) · alt düğmeler: çağrı (kil) + Giriş
    alt = p["alt_bilgi"]
    _, kayit_baglari = footer_grubu(alt, "Klavyenin hikâyeleri")
    _, harita_baglari = footer_grubu(alt, "Site haritası")
    yasal_bas, yasal_baglari = footer_grubu(alt, "Yasal")
    _, sosyal_baglari = footer_grubu(alt, "Sosyal")
    yatirim = next(a for a in re.findall(r'<a\b[^>]*>.*?</a>', p["alt_bilgi"], re.S) if "/yatirimci" in a)   # alt bilgideki sürüm (k193)
    kucukler = re.findall(r"<small>(.*?)</small>", "".join(p["menu_baglar"]), re.S)                      # menü açıklamaları (k3 · k201)
    kapat_et = p["menu_kapat"]
    mb = {re.sub(r"<[^>]+>", "", a).strip(): a for a in p["menu_baglar"]}
    def menu_satir(a, alt_baglar=None):
        bag = re.sub(r"<small>.*?</small>", "", a, flags=re.S)
        if not alt_baglar:
            return f'<li class="m-menu-oge">{bag}</li>'
        ad = ic_metin(re.sub(r"<small>.*?</small>", "", a, flags=re.S))
        return (f'<li class="m-menu-oge m-acilir"><button type="button" class="m-acilir-bas" aria-expanded="false">{ad}{ACILIR_SVG}</button>'
                f'<ul class="m-acilir-liste" hidden>{"".join(f"<li>{x}</li>" for x in alt_baglar)}</ul></li>')
    def mb_bul(bas):
        for k_, a in mb.items():
            if k_.startswith(bas):
                return a
        raise Dur(f"menü bağı yok: {bas}")
    hakkimizda_alt = [x for x in harita_baglari if re.sub(r"<[^>]+>", "", x).strip() in ("Misyon", "Vaka", "Vakalar", "Cevaplar")] + [bag_bul(t, "Recla'ya yatırım")]   # menü sürümü (k6)
    yasal_ad = re.sub(r"<[^>]+>", "", yasal_bas).strip()
    # şef fişi #7 (kullanıcı 8 Eki ~12:3x · 05-ILK10 #7 · 04-SITE-GENELI menü satırı · VD3XtFoP :213-217 "one CTA, minimal navigation"):
    # menü 16 bağ + 3 başlık → 6 öğe: onaylı teşhis düğmesi EN ÜSTTE · Vaka (/m/vaka dizini) · Robotlar · Hakkımızda · Recla'ya yatırım ·
    # Giriş. Metinler mevcut anahtarlarla (yeni metin 0). Menüden kalkan bağlar alt bilgide: kayıt günlükleri ("Klavyenin hikâyeleri") ·
    # Misyon · Yasal 3 · İletişim zaten orada; GEO robotu alt bilgi site haritasına eklenir (aşağıda). Sayfalar silinmez.
    def harita_bag(ad):
        return next(x for x in harita_baglari if re.sub(r"<[^>]+>", "", x).strip() == ad)
    vaka_bag = re.sub(r'href="[^"]*"', 'href="/vaka"', harita_bag("Vaka"), count=1)
    yatirim_menu = re.sub(r'\sclass="silik"', "", bag_bul(t, "Recla'ya yatırım"), count=1)
    menu = (menu_satir(vaka_bag) + menu_satir(harita_bag("Robotlar")) + menu_satir(mb_bul("Hakkımızda")) + menu_satir(yatirim_menu))
    masaustu = "".join(f"<li>{re.sub(r'<small>.*?</small>', '', x, flags=re.S)}</li>" for x in (vaka_bag, harita_bag("Robotlar"), mb_bul("Hakkımızda"), yatirim_menu))
    geo_bag = mb_bul("GEO robotu")   # alt bilgiye taşınır (menüden kalkan)
    # canlı sayfada Giriş (/app) bağı yok → menü altında yalnız çağrı düğmesi (beklenen fark: referansta iki düğme)
    # alt bilgi: referans düzeni (logo · gruplar başlık + satır satır bağ · © satırı · sosyal simgeler)
    gruplar = [footer_grubu(alt, b) for b in ("Site haritası", "Klavyenin hikâyeleri", "Yasal", "Sosyal")]
    metin_gruplari = [g for g in re.findall(r'<div class="grup(?: guncel)?">.*?</div>', alt, re.S) if not re.findall(r"<a\b", g) or "Okumadan" in g]
    # anthropic alt bilgi düzeni (şef 8 Eki · bağımsız denetim): başlıklı metin grupları ("Okumadan çıkanlar" · "Robotlar") anthropic sütunu
    # gibi h3 + liste; başlıksız olanlar ("Son güncelleme") en alttaki telif satırının yerinde. Metin aynen (içerik kaybı 0).
    # tekrar denetimi (şef 8 Eki · 20261008-TEKRAR-DENETIMI): Y4 /robots alt bilgide TEK bağ (site haritası "Robotlar") → "Okumadan çıkanlar"
    # satırındaki /robots bağı ve "Robotlar" metin grubu basılmaz · Y5 alt bilgide "Son güncelleme" yok (anthropic alt bilgisinde tarih yok;
    # sayfanın kendi tarihi kalır) · Y3 sosyal hesaplar yalnız simge (aşağıda "Sosyal" metin grubu basılmaz)
    metin_html, dip_metin = "", []
    for g in metin_gruplari:
        m_b = re.match(r"\s*<b>(.*?)</b>\s*(.*)$", ic(g), re.S)
        if m_b:
            if re.sub(r"<[^>]+>", "", m_b.group(1)).strip() in ("Robotlar", "Okumadan çıkanlar"):   # Sprint 0 kusur #9/#10: "Okumadan çıkanlar · 511 kaynak kaydı, iki alanın müfredatı · 175 kart" kalkar
                continue
            govde_g = re.sub(r'\s*<a\b[^>]*href="/robots"[^>]*>.*?</a>', "", m_b.group(2).strip(), flags=re.S)
            metin_html += f'<section class="m-alt-grup"><h3 class="m-alt-bas">{m_b.group(1)}</h3><ul class="m-alt-liste"><li class="m-alt-oge m-alt-metin">{govde_g}</li></ul></section>'
        elif "Son güncelleme" not in ic(g):
            dip_metin.append(ic(g).strip())
    def alt_li(a):
        return f'<li class="m-alt-oge"><a href="{href(a)}" class="m-alt-bag"><div class="m-alt-metin">{ic_metin(a)}</div></a></li>'
    gruplar = [(alt_bas_daralt(b_), bg) for b_, bg in gruplar]   # Sprint 0 kusur #10 iç dil
    gruplar[0] = (gruplar[0][0], list(gruplar[0][1]) + [yatirim] + [re.sub(r"<small>.*?</small>", "", geo_bag, flags=re.S)])   # #7: GEO robotu menüden alt bilgiye   # "Recla'ya yatırım" bir site sayfası bağı → site haritası listesinin sonu (yeni başlık metni yok)
    grup_html = "".join(f'<section class="m-alt-grup"><h3 class="m-alt-bas">{bas_}</h3><ul class="m-alt-liste">{"".join(alt_li(x) for x in bg)}</ul></section>' for bas_, bg in gruplar[:3])   # Y3: "Sosyal" grubu yok, simgeler kalır
    sosyal = ""
    for a in sosyal_baglari:
        anahtar = next((k_ for k_ in SOSYAL_SVG if k_ in href(a)), None)
        if anahtar:
            sosyal += f'<a class="m-sosyal" href="{href(a)}" rel="me noopener" aria-label="{re.sub(r"<[^>]+>", "", a).strip()}">{SOSYAL_SVG[anahtar]}</a>'
    imza = oge(oge(alt, r'<div class="kunye"'), r"<p\b")
    imza_sirket = re.search(r"PCS YAZILIM ORGANİZASYON LTD\. ŞTİ\.", p["alt_bilgi"])
    if not imza_sirket:
        raise Dur("imza şirket adı yok")
    def ek_bolum(sec, kimlik, baslik_al=True):
        ic_ = ic(sec)
        bas_ = ""
        if baslik_al:
            for d in (r'<p class="ust-satir"', r'<h2\b'):
                try:
                    x = oge(ic_, d)
                except Dur:
                    continue
                if ic_.index(x) < 400 or d == r'<h2\b':
                    bas_ += x
                    ic_ = ic_.replace(x, "", 1)
        return (f'<section class="m-kap m-liste-bolum m-ek" data-ek="{kimlik}"><div class="m-liste-izgara">'
                f'<div class="m-liste-bas">{bas_}</div><div class="m-ek-icerik">{ic_}</div></div></section>')
    # kanıt bölümü ek bölümde (başlığı dahil); liste yuvasının başlığı misyonun ilk cümlesi. Bağ satırı ("Robotların koşu kayıtları: …")
    # liste satırlarına taşındı (6 bağ + adları satırlarda) → ek bölümde tekrar edilmez
    kanit_kalan = p["kanit"].replace(oge(p["kanit"], r'<p class="bag-satiri"'), "", 1)
    teklif_kalan = teklif
    for k in kart_html:
        teklif_kalan = teklif_kalan.replace(k, "", 1)
    teklif_h2 = oge(teklif, r"<h2\b")
    teklif_kalan = teklif_kalan.replace(teklif_h2, "", 1)
    ekler = (ek_bolum(p["hero"], "olcum") + ek_bolum(p["calisan"], "calisan")
             + ek_bolum(p["kanit"], "kayit") + ek_bolum(p["problem"], "problem") + ek_bolum(p["geo"], "geo")
             + ek_bolum(p["fayda"], "fayda") + ek_bolum(p["misyon"], "misyon") + ek_bolum(teklif_kalan, "teklif-devam", False)
             + ek_bolum(p["itiraz"], "itiraz") + ek_bolum(p["sss"], "sss") + ek_bolum(p["hakkimizda"], "hakkimizda")
             + ek_bolum(p["son"], "son"))
    ekler = ekler.replace('id="teklif"', 'id="teklif-devam"')
    vitrin_bas = ic_metin(oge(p["beyin_ust"], r"<a\b"))
    # h1 kelime belirmesi referanstaki gibi çalışma anında (magician.js): üreticide bölme yok, yalnız işaret
    h1 = re.sub(r"^<h1\b", "<h1 data-m-kelime", p["h1"], count=1)
    kelime_betik = (KOK / "assets" / "magician-kelime.js").read_text(encoding="utf-8")
    sahne = p["beyin_sahne"]
    beyin_alt = oge(sahne, r'<div class="beyin-alt"')
    simdi = oge(beyin_alt, r'<span class="beyin-simdi"')
    oynat = oge(beyin_alt, r'<button class="beyin-dugme"')
    # düğme metni beyin.js'te (T().dugme); ilk karede genişlik oynamasın diye aynı metin baştan basılır
    dugme_tr = re.search(r'dugme:"([^"]+)"', (KOK / "beyin" / "beyin.js").read_text(encoding="utf-8")).group(1)
    oynat = re.sub(r'(<button class="beyin-dugme"[^>]*>)[^<]*(</button>)', lambda m: m.group(1) + dugme_tr + m.group(2), oynat, count=1)
    sahne = sahne.replace(beyin_alt, "", 1)
    return f"""<!doctype html>
<html lang="tr" class="m-kok m-sayfa-ana">
<head>
{p["head_meta"]}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Recla · magician prototipi</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/magician.css">
<script>document.documentElement.classList.add("m-js-anim");setTimeout(function(){{document.documentElement.classList.remove("m-js-anim")}},1500)</script>
</head>
<body class="m-govde">
<a class="m-atla" href="#m-ana">İçeriğe geç</a>
<div class="m-sayfa">
<div class="m-cubuk" data-m-cubuk>
 <div class="m-cubuk-zemin">
  <div class="m-cubuk-ic">
    {sol_grup()}
    <nav class="m-baglar" aria-label="Ana menü"><ul class="m-baglar-liste">{masaustu}</ul>{p["cta"].replace('class="pill vurgu"', 'class="m-dugme m-dugme-koyu m-cubuk-cta"', 1)}</nav>
    <div class="m-hamburger" role="button" tabindex="0" aria-label="Menü" aria-expanded="false" aria-controls="m-menu" data-m-ac><div class="m-cizgi"></div><div class="m-cizgi"></div><div class="m-cizgi m-cizgi-kisa"></div><span class="m-gizli">{p["menu_etiket"]} {kapat_et}</span></div>
  </div>
 </div>
</div>
<nav class="m-menu" id="m-menu" aria-label="Ana menü" hidden data-m-menu>
  <div class="m-menu-kaydir">
    <div class="m-menu-ust">{p["cta"].replace('class="pill vurgu"', 'class="m-dugme m-dugme-kil"', 1)}</div>
    <ul class="m-menu-liste">{menu}</ul>
    <div class="m-menu-alt">{GIRIS_DUGME.replace("m-dugme m-dugme-kil m-giris", "m-dugme m-dugme-cizgi m-giris", 1)}</div>
  </div>
</nav>
<main class="m-ana" id="m-ana">
  <header class="m-hero">
    <div class="m-kap m-hero-izgara">
      <div class="m-hero-bas">{h1}<script>{kelime_betik}</script></div>
      <div class="m-hero-alt"><div class="m-hero-bump">{p["alt"]}{p["ne_olur"]}<p class="m-hero-cta"><a class="m-dugme m-dugme-kil m-hero-dugme" href="{TESHIS_HEDEF}"><span data-i18n="k13">{DUGME_ESKI}</span></a></p></div></div>
    </div>
  </header>
  <!-- 9 Eki tasarım uyumu (fiş 20261009-1428 · DKS K68/K69 · bağımsız denetim INCOMPLETE → tur 2): Recla Beyni sahnesi (tuval · beyin.js · dal stili)
       ana sayfada YOK, /m/beyin/ sayfasında; ana sayfada yalnız gerçek veri satırları (son kayıt · son satır, /robots/hareket.json) + tek bağ taşıyan
       açık kart, ilk ekranın altında (kartlardan sonra). "önce" örneği referansın liste kalıbında; ikinci teşhis düğmesi yok (hero + çubuk aynı hedef).
       Önceki hâl (kullanıcı 8 Eki 05:0x "evet o canli calisan seyi istiyorum recla beyni"): git 7af61213 m/index.html #beyin bölümü. -->
  {ONCE_ORNEK}
  <section class="m-kap m-surumler" aria-label="teklif">
    {teklif_h2}
    <div class="m-kartlar">{"".join(kartlar)}</div>
  </section>
  {beyin_kart(p)}
  <!-- Sprint 0 (10 Eki, fiş 20261010-0503 · kusur #6): "Recla gerçekte Stratejik Nişan alıyor." tanım bloğu (k76 h2 + boş h2 + 6 açıklamasız bağ)
       basılmaz; tanım K80′ motor çıktısıyla gelir. Önceki hâl: git 3df0e488 m/index.html .m-liste-bolum -->
  {ekler}
</main>
<footer class="m-alt">
  <nav class="m-kap m-alt-izgara" aria-label="Alt bilgi">
    <div class="m-alt-logo"><a class="m-alt-marka m-ucgen" href="/m/" aria-label="Recla">{UCGEN}</a></div>
    <div class="m-alt-sutunlar"><section class="m-alt-grup-kap">{grup_html}{metin_html}</section></div>
    <div class="m-alt-dip"><small class="m-alt-telif">{" · ".join(dip_metin + kucukler)}</small><div class="m-alt-imza">{imza}</div><div class="m-alt-dil">{p["dil"]}</div><div class="m-alt-sosyal">{sosyal}<span class="m-sosyal m-eksik" hidden title="YouTube karşılığı yok">████</span></div></div>
  </nav>
</footer>
</div>
{p["sohbet_dugme"]}
{p["sohbet_pencere"]}
{p["b_kimlik"]}
{p["b_dil"]}
{p["b_belir"]}
{p["b_sohbet"]}
{p["b_calisan"]}
<script src="/teshis/prototip-form.js" defer></script>
{gsap_betikleri()}<script src="/assets/magician.js" defer></script>
</body>
</html>
"""

# ── ADIM 3 · anthropic haber listesi (/news) ve yazı sayfası düzeni: /m/robots/ ve /m/vaka/<ad>/ ──
# Kaynak ölçüm: harita/anth-haber-390.json · harita/anth-yazi-390.json (Next.js sistemi: zemin #faf9f5,
# çubuk 64px yapışkan, sayfa kenarı 32px, metin sütunu 640px, satırlar 1px #d1cfc5).

def ortak_parcalar(t_index):
    p = parcala_dal(t_index)
    menu_ogeler = "".join(f'<li class="m-menu-oge">{a}</li>' for a in p["menu_baglar"])
    giris = next(a for a in p["menu_baglar"] if 'href="/app"' in a)
    alt = p["alt_bilgi"]
    gruplar, i = [], 0
    while True:
        try:
            g = oge(alt, r'<div class="grup"', i)
        except Dur:
            break
        i = alt.index(g, i) + len(g)
        gruplar.append(g)
    imza = oge(alt, r'<p class="imza"')
    cta = p["cta"]
    cubuk = f"""<div class="m-cubuk" data-m-cubuk>
  <div class="m-cubuk-ic">
    {sol_grup()}
    <nav class="m-baglar" aria-label="Ana menü"><ul class="m-baglar-liste">{menu_ogeler}</ul>{cta.replace('class="pill vurgu"', 'class="m-dugme m-dugme-koyu m-cubuk-cta"', 1)}</nav>
    <button class="m-hamburger" type="button" aria-expanded="false" aria-controls="m-menu" data-m-ac><span class="m-cizgi"></span><span class="m-cizgi"></span><span class="m-cizgi m-cizgi-kisa"></span><span class="m-gizli">menu</span></button>
  </div>
</div>
<nav class="m-menu" id="m-menu" aria-label="Ana menü" hidden data-m-menu>
  <div class="m-menu-kaydir">
    <ul class="m-menu-liste">{menu_ogeler}</ul>
    {p["dil"]}
    <div class="m-menu-alt">{cta.replace('class="pill vurgu"', 'class="m-dugme m-dugme-kil"', 1)}{giris.replace('class="giris"', 'class="m-dugme m-dugme-cizgi"', 1)}</div>
  </div>
</nav>"""
    footer = f"""<footer class="m-alt">
  <div class="m-kap m-alt-izgara">
    <a class="m-alt-marka m-ucgen" href="/m/" aria-label="Recla">{UCGEN}</a>
    <div class="m-alt-sutunlar">{"".join(gruplar)}</div>
    <div class="m-alt-imza">{imza}</div>
  </div>
</footer>"""
    return cubuk, footer


def ana_ortak(html):
    """Ana sayfanın çubuk + menü ve alt bilgisi (aynı biçim, aynı bağlar). Sayfanın kendi dil sözlüğü başka anahtarlar taşıdığı için
    bu parçalardaki data-i18n etkisizleştirilir (EN'de Türkçe kalır; yanlış metinle değişmez)."""
    cubuk = html[html.index('<div class="m-cubuk"'):html.index("</nav>", html.index('<nav class="m-menu"')) + len("</nav>")]
    footer = html[html.index('<footer class="m-alt">'):html.index("</footer>") + len("</footer>")]
    etkisiz = lambda x: x.replace('data-i18n="', 'data-i18n-ana="').replace('data-i18n-aria="', 'data-i18n-ana-aria="')
    return etkisiz(cubuk), etkisiz(footer)


# metinler canlı dal index.html'den birebir: /app bağı "Giriş" + küçük "recla.app/app" (menü)
ROBOT_IMG = '<img src="/prototip/recla-logo-ana.svg" alt="" width="28" height="28">'
UCGEN = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'


def sol_grup(logo_boy=32):
    # logo = canlı recla.app başlığındaki üçgen, işaretleme birebir (origin/main index.html:213; kanonik marka/recla-ucgen-1024.svg); kullanıcı 8 Eki 03:0x
    # "bizim logumuzu tam ortaya koydugumuz ucgeni hatirliyon mu · o iste" — yalnız ölçek: mürekkep anthropic işareti boyunda (CSS .m-ucgen)
    return (f'<div class="m-sol"><a class="m-marka m-ucgen" href="/m/" aria-label="Recla">{UCGEN}'
            f'</a></div>')
# kullanıcı 8 Eki 02:5x "ya da r yazmasın burası ileride pcssoft.org un sitesi olacak çünkü": üst çubukta logonun yanında yazı YOK
# (önceki "R" ve "Recla" kalktı); yalnız logo, anthropic işaret yerinde; bağın adı aria-label="Recla"
# anthropic.com mobil birebir (kullanıcı 8 Eki 02:2x · şef): solda yalnız logo + ad; alt yazı ve /app ≡ yok — /app'e geçiş sağ menüde "Log in to Claude" yuvasında
GIRIS_DUGME = '<a class="m-dugme m-dugme-kil m-giris" href="/m/app"><span>Giriş</span><small>recla.app/app</small></a>'
# ≡ = anthropic /news düğmesinin kendi çizimi (WebKit 8 Eki: svg 24×24 viewBox 40, dolgulu path, alt çizgi kısa)
HABER_MENU_SVG = ('<svg class="h-simge-ac" width="24" height="24" viewBox="0 0 40 40" aria-hidden="true"><path d="M18.75 28C19.1641 28.0002 19.5 28.3359 19.5 28.75C19.4999 29.1641 19.164 29.4998 18.75 29.5H7.91699C7.50281 29.5 7.16705 29.1642 7.16699 28.75C7.16699 28.3358 7.50278 28 7.91699 28H18.75ZM32.084 19.25C32.4979 19.2504 32.834 19.586 32.834 20C32.8339 20.4139 32.4979 20.7496 32.084 20.75H7.91699C7.50281 20.75 7.16705 20.4142 7.16699 20C7.16699 19.5858 7.50278 19.25 7.91699 19.25H32.084ZM32.084 10.5C32.4979 10.5004 32.834 10.836 32.834 11.25C32.8339 11.6639 32.4979 11.9996 32.084 12H7.91699C7.50282 12 7.16706 11.6642 7.16699 11.25C7.16699 10.8358 7.50278 10.5 7.91699 10.5H32.084Z" fill="currentColor"/></svg>'
                  '<svg class="h-simge-kapa" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 5.5 13 13M18.5 5.5l-13 13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>')


def haber_ortak(html):
    """/robots ve vaka = anthropic /news ve yazı sayfası (ayrı site sistemi, Next): çubuk 64 · logo 32 · menü simgesi 15×11 (24 kutu)
    · menü TEK karede açılır (perde yok) · satırlar 22/28 600 + ince çizgi · alt düğmeler kenardan 16. Menü içeriği ana sayfanınkiyle aynı."""
    ana_cubuk, footer = ana_ortak(html)
    liste = oge(ana_cubuk, r'<ul class="m-menu-liste"')
    alt = oge(ana_cubuk, r'<div class="m-menu-alt"')
    ust = oge(ana_cubuk, r'<div class="m-menu-ust"')   # #7: onaylı teşhis düğmesi menünün en üstünde
    gizli = oge(oge(ana_cubuk, r'<div class="m-hamburger"'), r'<span class="m-gizli"')
    cubuk = f"""<header class="h-cubuk" data-m-cubuk>
  {sol_grup()}
  <button type="button" class="h-menu-dugme" aria-label="Menü" aria-expanded="false" aria-controls="m-menu" data-m-ac>{HABER_MENU_SVG}{gizli}</button>
</header>
<nav class="m-menu h-menu" id="m-menu" aria-label="Ana menü" hidden data-m-menu data-m-anlik>
  <div class="m-menu-kaydir">{ust}{liste}{alt}</div>
</nav>"""
    return cubuk, footer


def sayfa_kabugu(baslik, sinif, cubuk, govde, footer, betikler, head_meta):
    return f"""<!doctype html>
<html lang="tr" class="m-kok {sinif}">
<head>
{head_meta}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#faf9f5">
<title>{baslik}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/magician.css">
</head>
<body class="m-govde">
<a class="m-atla" href="#m-ana">İçeriğe geç</a>
<div class="m-sayfa">
{cubuk}
{govde}
{footer}
</div>
{betikler}
<script src="/assets/magician.js" defer></script>
</body>
</html>
"""


def bolumler(t):
    """<main> içindeki üst düzey <section> öğeleri, sırasıyla."""
    out, i = [], 0
    while True:
        m = re.compile(r"<section\b", re.I).search(t, i)
        if not m:
            return out
        b = oge(t, r"<section\b", m.start())
        out.append(b)
        i = m.start() + len(b)


ARA_SVG = '<svg class="m-n-ara-simge" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m13 13 4.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
ASAGI_SVG = '<svg width="17" height="16" viewBox="0 0 17 16" aria-hidden="true"><path d="M8.5 2.5v10M4 8.5l4.5 4.5L13 8.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>'
BAG_SVG = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h9" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>'


def robot_ozet(kr):
    """Kalıcı robot kartından /news satırı alanları: kimlik, ad, koşu sayısı (kategori yuvası), tarih, ne yapar, log bağı."""
    kimlik = re.search(r'id="([^"]+)"', kr).group(1)
    ad = ic(oge(kr, r"<h3\b"))
    ust = re.search(r'<p class="kr-ust"><span data-i18n="[^"]+">([^<]+)</span>', kr).group(1)
    kosu = ust.split(" · ")[0]
    olc = oge(kr, r'<dt data-alan="ne_olctu"')
    dd = oge(kr, r"<dd\b", kr.index(olc))
    tarih = re.findall(r"·\s*([^·<]+)</span></small>", dd)
    tarih = tarih[-1].strip() if tarih else "████"
    ne = oge(kr, r'<dt data-alan="ne_yapar"')
    ne_dd = oge(kr, r"<dd\b", kr.index(ne))
    ne_metin = re.sub(r"<small>.*?</small>", "", ne_dd[ne_dd.index(">") + 1:-len("</dd>")], flags=re.S)
    log = re.search(r'<dt data-alan="log".*?<a href="([^"]+)"', kr, re.S)
    return {"id": kimlik, "ad": ad, "kosu": kosu, "tarih": tarih, "ne": ne_metin, "log": kalici_capa(log.group(1), kosu) if log else "#" + kimlik}


# şef 8 Eki (derin denetim 03-C satır 16): Satış ve Site robotunun günlük bağı yapım kaydı sayfasına gider (H1 32 · 361 koşu); robotun kendi
# sayısı (31 · 48) o sayfadaki "… · N koşu (kalıcı robot kaydı)" bölümündedir (#kalici-kosular). Bağın yazısındaki sayı = bölümün sayısı ise
# bağ o bölüme iner; sayı ve hedef aynı ölçümü gösterir. Bölüm sayıları robots/<yol>/kosular.json'dan (elle sayı 0).
YAPIM_KAYDI = ("satis", "site")


def _kalici_sayi(yol):
    return len(json.loads((KOK / "robots" / yol / "kosular.json").read_text(encoding="utf-8"))["kosular"])


def kalici_capa(href, metin):
    m = re.fullmatch(r"/(?:m/)?robots/([a-z-]+)/log/?", href)
    if not m or m.group(1) not in YAPIM_KAYDI:
        return href
    if not re.search(rf"(?<!\d){_kalici_sayi(m.group(1))} koşu", metin):
        return href
    return f"/m/robots/{m.group(1)}/log/#kalici-kosular"


def kalici_capa_html(h):
    """kadro kartlarındaki "koşu günlüğü · N koşu" bağı: aynı kural."""
    def deg(m):
        return m.group(1) + kalici_capa(m.group(2), re.sub(r"<[^>]+>", "", m.group(4))) + m.group(3) + m.group(4) + "</a>"
    return re.sub(r'(<a [^>]*?href=")(/m/robots/(?:%s)/log/)("[^>]*>)(.*?)</a>' % "|".join(YAPIM_KAYDI), deg, h, flags=re.S)


def haber_govde(hero, kalici, hk, kalan, imza=""):
    """/robots = anthropic /news mobil düzeni: Newsroom başlığı (h1 + 3 satır) · öne çıkan 1 büyük + 4 yan · liste başlığı +
    Ara kutusu + 10 satır + Daha fazla. Geri kalan her şey (18 robotun tam kartları, hareket, kadro, sistemler…) Daha fazla altında."""
    h1 = oge(hero, r"<h1\b")
    alt = oge(hero, r'<p class="alt giris"')
    k2 = oge(alt, r'<span data-i18n="k2"')
    defter = oge(alt, r"<a\b")
    sayaclar = re.findall(r"<div><b data-sayac>.*?</span></span></div>", oge(hero, r'<div class="sifir'), re.S)
    def sayac_metni(parca):
        return " · ".join(re.sub(r"^<div>|</div>$", "", x).replace("</b><span>", "</b> <span>", 1) for x in parca)
    ROBOTS_ALT_SATIR = robots_alt_satirlar(hero.replace(h1, "", 1), kalici, hk, kalan, imza)
    ust = f"""<section class="m-n-ust" aria-label="robotlar">
  <div class="m-haber-kap">
    <h1 class="m-n-h1">{ic(h1)}</h1>
    <ul class="m-n-satirlar">
      <li><span class="m-n-etiket">{k2}</span><a class="m-n-bag" href="{href(defter)}">{BAG_SVG}<span>{ic(defter)}</span></a></li>
      <li><span class="m-n-etiket m-n-sayac">{sayac_metni(sayaclar[:2])}</span></li>
      <li><span class="m-n-etiket m-n-sayac">{sayac_metni(sayaclar[4:6])}</span></li>
    </ul>
  </div>
</section>"""
    robotlar = [robot_ozet(oge(kalici, r'<article class="kr"', m.start())) for m in re.finditer(r'<article class="kr"', kalici)]
    if len(robotlar) < 15:
        raise Dur(f"kalıcı robot sayısı {len(robotlar)} < 15 (1+4 öne çıkan + 10 satır)")
    def meta(r, sinif):
        return f'<div class="m-n-meta"><span class="m-n-konu">{r["kosu"]}</span><time class="m-n-tarih">{r["tarih"]}</time></div>'
    temiz = [r for r in robotlar if "████" not in r["ne"] + r["ad"]]
    if len(temiz) < 5:
        raise Dur(f"maskesiz robot {len(temiz)} < 5 (öne çıkan 1+4)")
    one_r = temiz[:5]
    robotlar = one_r + [r for r in robotlar if r not in one_r]   # liste: kalanlar canlı sırasıyla
    b = robotlar[0]
    # tekrar denetimi X1 (şef 8 Eki): kahraman görseli (beyin-sahne, 28 sayfada aynı) yalnız ana sayfa + /m/beyin → öne çıkan kartta görsel yok
    one = f"""<div class="m-n-one-oge" data-m-ara-oge>
      <a class="m-n-icerik" href="{b['log']}"><h2 class="m-n-one-bas">{b['ad']}</h2>{meta(b, '')}<p class="m-n-govde">{b['ne']}</p></a>
    </div>"""
    yan = "".join(f"""<a class="m-n-yan-oge" data-m-ara-oge href="{r['log']}">{meta(r, '')}<h4 class="m-n-yan-bas">{r['ad']}</h4><p class="m-n-govde">{r['ne']}</p></a>""" for r in robotlar[1:5])
    def satir(r, fazla=False):
        return f'<li data-m-ara-oge{" class=" + chr(34) + "m-n-fazla" + chr(34) if fazla else ""}><a class="m-n-satir" href="{r["log"]}">{meta(r, "")}<span class="m-n-satir-bas">{r["ad"]}</span></a></li>'
    liste_bas = ic(oge(kalici, r"<h2\b"))
    liste = f"""<section class="m-n-bolum m-n-liste-bolum">
  <div class="m-haber-kap">
    <div class="m-n-cizgi"></div>
    <div class="m-n-liste-ust">
      <h2 class="m-n-liste-h2">{liste_bas}</h2>
      <div class="m-n-ara">{ARA_SVG}<input class="m-n-ara-kutu" type="search" placeholder="Ara" aria-label="Ara" data-m-ara></div>
    </div>
    <ul class="m-n-liste" data-m-liste>{"".join(satir(r) for r in robotlar[5:])}</ul>
    <p class="m-n-bos" data-m-ara-bos hidden>"<span data-m-ara-q></span>" için sonuç yok.</p>
    {ROBOTS_ALT_SATIR}
  </div>
</section>"""
    return f"""<main class="m-ana m-haber" id="m-ana">
{ust}
<section class="m-n-bolum m-n-one-bolum">
  <div class="m-haber-kap">
    <div class="m-n-cizgi"></div>
    <div class="m-n-one">{one}<div class="m-n-yan">{yan}</div></div>
  </div>
</section>
{liste}
</main>"""


# K6 · D2 (şef 23:5x: /m/robots içerik silinmez, A'daki gibi referans düzeni + fazlası alt sayfalara; sayım canlı /robots 47/47).
# Liste altındaki "Daha fazla" ayrıntısı (kapalı, 45 başlık görünmüyordu) yerine canlı /robots bölümleri canlı sırasıyla 6 alt sayfada;
# her alt sayfa listenin altında /news satır kalıbında bağ (satır adı = sayfadaki ilk bölümün kendi başlığı).
ROBOTS_ALT = [   # (yol, canlı bölüm kimlikleri sırayla; None = kimliksiz bölüm, başlığına göre)
    ("kadro", ["@ust", "kadro", "kalici", "robotlar", "robot-listesi", "isci-asistan"]),
    ("kayitlar", ["kayitlar", "hareket"]),
    ("sistemler", ["sistemler", "organized", "optimized", "systemized", "Rafın geri kalanı"]),
    ("araclar", ["araclar", "numarali", "kaynaklar", "ek"]),
    ("sss", ["Söylemediğimiz şey yok", "Sık sorulanlar", "@son", "@imza"]),
]
_ROBOTS_PARCA = {}
# tekrar denetimi X3 (şef 8 Eki): "Canlı hareket" paneli (section#hareket) /m/robots/hareket ile birebir → yalnız orada; kayitlar'da basılmaz
# (kayitlar bölümünün kendi listesindeki "Canlı hareket: tam liste, günlere göre" bağı oraya gider). Eşleme denetimi için listede kalır.
ROBOTS_ALT_BASILMAZ = {("kayitlar", "hareket")}


def robots_alt_satirlar(hero_kalan, kalici, hk, kalan, imza):
    parca = {"@ust": hero_kalan, "kalici": kalici, "hareket": hk, "@imza": imza}
    for b_ in kalan:
        m = re.search(r'\bid="([^"]+)"', b_[:200])
        if m:
            parca[m.group(1)] = b_
        elif b_.startswith('<section class="son"'):
            parca["@son"] = b_
        else:
            h = re.search(r"<h2\b[^>]*>(.*?)</h2>", b_, re.S)
            parca[re.sub(r"<[^>]+>", "", h.group(1)).strip()] = b_
    istenen = [k_ for _, ks in ROBOTS_ALT for k_ in ks]
    eksik = [k_ for k_ in istenen if k_ not in parca]
    fazla = [k_ for k_ in parca if k_ not in istenen]
    if eksik or fazla:
        raise Dur(f"robots alt sayfa eşlemesi: eksik {eksik} · yerleşmeyen {fazla}")
    _ROBOTS_PARCA.clear(); _ROBOTS_PARCA.update(parca)
    satirlar = []
    for yol, ks in ROBOTS_ALT:
        ilk = next(parca[k_] for k_ in ks if not k_.startswith("@") or k_ == "@ust")
        if ks[0] == "@ust":
            ilk = parca["kadro"]
        h = re.search(r"<h2\b[^>]*>(.*?)</h2>", ilk, re.S)
        ad = re.sub(r"\s*<code\b.*?</code>", "", h.group(1), flags=re.S).strip()
        duz = re.sub(r"<[^>]+>", "", ad).strip()
        satirlar.append(f'<li><a class="m-n-satir" href="/m/robots/{yol}/"><span class="m-n-satir-bas">{ad}</span></a></li>')
    return f'<ul class="m-n-liste m-n-alt-liste">{"".join(satirlar)}</ul>'


def css_kapsamla(css, kok):
    """canlı stil bloğunu kok altına kapsamlar: :root/html/body → kok · @media (prefers-color-scheme: dark) atlanır (/m açık tema) ·
    .k (Kaynak İzi) kuralları atlanır (ortak, canlıdan birebir taşındı) · @keyframes olduğu gibi."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    out, i = [], 0
    def blok(s, j):
        d, k = 0, j
        while k < len(s):
            if s[k] == "{": d += 1
            elif s[k] == "}":
                d -= 1
                if d == 0: return k
            k += 1
        raise Dur("css kapanmadı")
    while i < len(css):
        j = css.find("{", i)
        if j < 0: break
        bas_ = css[i:j].strip(); son = blok(css, j); ic_ = css[j + 1:son]
        i = son + 1
        if bas_.startswith("@media"):
            if "prefers-color-scheme" in bas_ and "dark" in bas_: continue
            out.append(f"{bas_}{{{css_kapsamla(ic_, kok)}}}")
        elif bas_.startswith(("@keyframes", "@font-face", "@supports")):
            out.append(f"{bas_}{{{ic_}}}")
        else:
            sec = []
            for s_ in bas_.split(","):
                s_ = s_.strip()
                if not s_ or re.match(r"^\.k(\b|[.:\[ ])", s_) or " .k-balon" in s_: continue
                s_ = re.sub(r"^(:root|html|body)(?![\w-])", kok, s_)
                sec.append(s_ if s_.startswith(kok) else f"{kok} {s_}")
            if sec: out.append(f"{','.join(sec)}{{{ic_}}}")
    return "\n".join(out)


def bas_robots_alt(ortak, t):
    stil = "\n".join(re.findall(r"<style\b[^>]*>(.*?)</style>", t, re.S))
    (KOK / "assets" / "magician-robots.css").write_text("/* üretildi: kur_magician.py · canlı /robots stil bloğu .m-robots-alt altına kapsamlandı (D2c) */\n" + css_kapsamla(stil, ".m-robots-alt") + "\n"
        + "/* /m ailesi: açık tema sabit, zemin /news kalıbının (sayfa kabuğu) */\n.m-robots-alt{color-scheme:light;background:transparent}\n"
        + "/* /news 'Daha fazla' düğmesi kuralı (.m-haber details.tik>summary) canlının özet satırına binmesin: çerçeve/zemin/kenar/renk sıfır */\n"
        + "/* denetçi 3. ölçüm: kayıt bağları inline-block (44 px) iken uzun bağ satırı kaplıyor, aradaki '·' tek başına satıra düşüyordu → satır içi */\n"
        + ".m-robots-alt .kayit-bag a{display:inline;padding:0;min-height:0}\n"
        + ".m-robots-alt details.tik>summary{min-height:0;margin:0;border:0;border-radius:0;background:none;color:inherit;justify-content:flex-start;font-family:inherit;line-height:1.3}\n", encoding="utf-8")
    cubuk, footer = ortak
    betik_i = [betik(t, "window.RC_KIMLIK"), betik(t, 'var TR={"k1"'), betik(t, 'var K=document.querySelector("[data-hk]")'),
               betik(t, "var KOSAN_SN"), betik(t, 'var IO="IntersectionObserver" in window;')]
    cikti = {}
    # Y1 kuralı (/m/robots/sss @imza): satırlardan her parçası alt bilgide birebir geçen (PCS … MERSİS künyesi) basılmaz; öteki satır
    # (sayıların ölçüm tarihi) kalır → içerik kaybı 0
    alt_duz = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", footer)))
    im = _ROBOTS_PARCA["@imza"]
    kalan_sat = []
    for sg in re.split(r"<br\s*/?>", ic(im)):
        parcalar = [re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", pc))).strip() for pc in sg.split(" · ")]
        if not all(pd in alt_duz for pd in parcalar if pd):
            kalan_sat.append(sg)
    if len(kalan_sat) == len(re.split(r"<br\s*/?>", ic(im))):
        raise Dur("robots künye satırı alt bilgide bulunamadı")
    _ROBOTS_PARCA["@imza"] = im[:im.index(">") + 1] + "<br>".join(kalan_sat) + "</p>"
    for yol, ks in ROBOTS_ALT:
        govde = f'<link rel="stylesheet" href="/assets/magician-robots.css"><main class="m-ana m-haber m-robots-alt" id="m-ana"><div class="m-haber-kap">{"".join(_ROBOTS_PARCA[k_] for k_ in ks if (yol, k_) not in ROBOTS_ALT_BASILMAZ)}</div></main>'
        cikti[KOK / "m" / "robots" / yol / "index.html"] = sayfa_kabugu("Recla · robotlar · magician prototipi", "m-sayfa-haber", cubuk, govde, footer,
                                                                         "\n".join(betik_i), re.search(r"<meta charset[^>]*>", t).group(0))
    return cikti


def bas_robots(ortak):
    t = KAYNAK_ROBOTS.read_text(encoding="utf-8")
    cubuk, footer = ortak
    hepsi = bolumler(t[t.index("<main"):])
    hero = next(b for b in hepsi if b.startswith('<section class="hero"'))
    kalici = next(b for b in hepsi if 'id="kalici"' in b[:120])
    hk = next(b for b in hepsi if "data-hk" in b[:400] or 'class="bolum hk"' in b[:80])
    kalan = [b for b in hepsi if b not in (hero, kalici, hk)]
    if len(kalan) != len(hepsi) - 3:
        raise Dur("robots bölüm ayrımı tutmadı")
    betik_i = [betik(t, "window.RC_KIMLIK"), betik(t, 'var TR={"k1"'), betik(t, 'var K=document.querySelector("[data-hk]")'),
               betik(t, "var KOSAN_SN"), betik(t, 'var IO="IntersectionObserver" in window;')]
    imza = oge(t[t.index("<main"):], r'<p class="imza"')   # sayfanın tarih + künye satırı (bölüm dışında)
    govde = haber_govde(hero, kalici, hk, kalan, imza)
    return sayfa_kabugu("Recla · robotlar · magician prototipi", "m-sayfa-haber", cubuk, govde, footer, "\n".join(betik_i),
                        re.search(r"<meta charset[^>]*>", t).group(0))


def bas_vaka(ortak, ad):
    t = KAYNAK_VAKA[ad].read_text(encoding="utf-8")
    cubuk, footer = ortak
    iz = tek(t, r'<nav class="iz"')
    hepsi = bolumler(t[t.index("<main"):])
    hero = next(b for b in hepsi if b.startswith('<section class="hero"'))
    kalan = [b for b in hepsi if b is not hero]
    # referans hero = kategori + başlık + tarih; giriş ve açıklama paragrafları gövdenin başına (görselden sonra)
    # Kaynak İzi açıklama paragrafı (lejant) kahraman görselinden SONRA (şef 8 Eki · bağımsız denetim: anthropic'te başlık ile görsel arasında
    # bir şey yok); giriş paragrafıyla birlikte gövdenin başında, canlıdaki sırayla (alt · lejant). Not: nabız artık hero'nun son çipinde (rozet).
    giris = "".join(oge(hero, d) for d in (r'<p class="alt"', r'<p class="vaka-lejant"') if re.search(d, hero))
    hero_ust = hero
    for d in (r'<p class="alt"', r'<p class="vaka-lejant"'):
        if re.search(d, hero_ust):
            hero_ust = hero_ust.replace(oge(hero_ust, d), "", 1)
    # nabız canlıdaki gibi lejant çipinde (şef 8 Eki): canlı betik "her <section>'ın son çipi" kuralıyla çalışır (değişmez) →
    # hero kabı div (rozet çipi nabız almaz), giriş + lejant kabı section (son çipi lejant: SJ9l98kf). Sıra anthropic'teki gibi.
    if not (hero_ust.startswith('<section class="hero"') and hero_ust.endswith("</section>")):
        raise Dur("vaka hero section biçimi beklenmedik")
    hero_ust = '<div class="hero"' + hero_ust[len('<section class="hero"'):-len("</section>")] + "</div>"
    kategori = re.search(r'<li aria-current="page">([^<]+)</li>', iz).group(1)   # referans: tek kategori sözcüğü ("Science")
    # tekrar denetimi Y1 + X1 (şef 8 Eki): gövdedeki künye ve kırıntı yolu basılmaz (künye alt bilgide; ek sayfalardaki temizliğin aynısı) ·
    # kahraman görseli (beyin-sahne, 28 sayfada aynı) yalnız ana sayfa + /m/beyin'de → burada yok. Künyenin her parçası alt bilgide geçmeli (kayıp 0)
    imza = oge(t[t.index("<main"):], r'<p class="imza"')
    alt_duz = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", ortak[1])))
    for sg in re.split(r"<br\s*/?>", ic(imza)):
        for pc in sg.split(" · "):
            pd = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", pc))).strip()
            if pd and pd not in alt_duz:
                raise Dur(f"vaka künye parçası alt bilgide yok: {pd}")
    # referans "Related content": canlı /vaka dizinindeki öteki vakalar (başlık + özet + bağ), bu vaka hariç
    dizin = KAYNAK_VAKA_DIZIN.read_text(encoding="utf-8")
    dizin_bas = ic(oge(dizin, r"<h1\b"))
    dizin_ad = re.sub(r"<[^>]+>", "", dizin_bas).strip()
    kartlar = [k for k in re.findall(r'<a class="vk-kart" href="[^"]+">.*?</a>', dizin, re.S) if f'href="/vaka/{ad}"' not in k]
    devam = "Vakayı gör"   # sitenin mevcut kısa bağ metni (ana sayfa kartları)
    def ilgili_oge(k):
        bas_, ozet = ic(oge(k, r"<b\b")), ic(oge(k, r"<span\b"))
        return (f'<div class="m-yazi-ilgili-oge"><h3 class="m-yazi-ilgili-bas">{bas_}</h3><p class="m-yazi-ilgili-p">{ozet}</p>'
                f'<a class="m-yazi-ilgili-bag" href="{href(k)}"><span>{devam}</span>{OK_SVG}</a></div>')
    ilgili = "".join(ilgili_oge(k) for k in kartlar)
    betik_i = [betik(t, "Kaynak izi (Source Trail)"), betik(t, 'var IO="IntersectionObserver" in window;')]
    # referans iskeleti (refyazi-390.json): üst düzeyde hero · gövde (görsel dahil) · yazı altı · ilgili içerik · alt bilgi
    govde = f"""<main class="m-ana m-yazi" id="m-ana">
  <div class="m-yazi-kap m-yazi-hero">
    <div class="m-yazi-kategori"><span class="m-yazi-konu">{kategori}</span></div>
    {hero_ust}
  </div>
  <div class="m-yazi-kap m-yazi-govde-kap">
    <section class="m-yazi-giris">{giris}</section>
    <div class="m-yazi-govde">{"".join(kalan)}</div>
  </div>
  <section class="m-yazi-ilgili" aria-label="{dizin_ad}">
    <div class="m-yazi-kap">
      <h2 class="m-yazi-ilgili-h2">{dizin_bas}</h2>
      <div class="m-yazi-ilgili-liste">{ilgili}</div>
    </div>
  </section>
</main>"""
    return sayfa_kabugu(f"Recla · vaka · magician prototipi", "m-sayfa-yazi", cubuk, govde, footer, "\n".join(betik_i),
                        re.search(r"<meta charset[^>]*>", t).group(0))


# ── K6 · A düzeni (kullanıcı 7 Eki 23:10 "A diyorum"): ana sayfa anthropic.com mobil kadar kısa — hero · vitrin · 3 kart · misyon cümlesi + 6 satır
# (harita/anth-ana-390.json: header·h1 · section · Latest releases 3 kart · statement h2 + 6 satır · footer). Ek bölümler SİLİNMEZ, alt sayfalara
# taşınır; ana sayfanın 6 satırı referanstaki gibi o sayfalara gider (satır adı = taşınan bölümün kendi başlığı, gri satır = kendi üst satırı).
ALT_SAYFALAR = [   # (yol, satır başlığının alındığı bölüm, sayfadaki bölümler sırayla)
    ("calisan", "calisan", ["olcum", "calisan", "kayit"]),
    ("geo", "geo", ["problem", "geo", "fayda"]),
    ("misyon", "misyon", ["misyon", "teklif-devam"]),
    ("itiraz", "itiraz", ["itiraz"]),
    ("sss", "sss", ["sss"]),
    ("hakkimizda", "hakkimizda", ["hakkimizda"]),
    ("teshis", None, ["son"]),          # form: satırda değil, her "teşhis" çağrısının hedefi
]
# son tur AĞIR 1 (şef 8 Eki): /m/hakkimizda = canlı hakkimizda.html BİREBİR (kur_magician_ek, sirket kalıbı); bu üreteç o sayfayı yazmaz.
# Ana sayfa bölümü satır olarak kalır: başlık = bölüm h2, gri satır = bölümün kendi gövde cümlesi (k160; ana sayfa sözlüğüyle), hedef = /m/hakkimizda/.
# Bölümün "Hakkımızda →" bağı kendine dönüyordu → satırın kendisi o bağ (aria-label), ayrı bağ yazılmaz.
EK_YAZAR = {"hakkimizda"}
# tekrar denetimi X4 (şef 8 Eki): /m/itiraz ile /m/robots/sss aynı söz ("Söylenmemiş/Söylemediğimiz şey yok") → TEK SSS sayfası /m/robots/sss.
# Ana sayfa satırı kalır, hedefi /m/robots/sss/; itiraz'ın robots/sss'de karşılığı olmayan cümleleri (k126 · Kim için / Kim için değil, k127-k130)
# robots/sss'nin ilk bölümüne taşınır (içerik kaybı 0); başlık (k124) ve k125 robots/sss'deki k1474/k1475'in tekrarı → taşınmaz.
TASINAN_SAYFA = {"itiraz": "robots/sss"}
TASINAN_CAPA = {"#teshis-formu": "/m/teshis/#teshis-formu", "/#geo": "/m/geo/", "/#misyon": "/m/misyon/",
                # denetçi C1 · şef 8 Eki: prototip içindeki bağlantı prototipte kalır (canlının eski tasarımına çıkmaz) — yalnız prototipte karşılığı olan sayfalar
                "/#teshis-formu": "/m/teshis/#teshis-formu", "/": "/m/", "/robots": "/m/robots/",
                "/robots#organized": "/m/robots/sistemler/#organized", "/robots#optimized": "/m/robots/sistemler/#optimized",
                "/robots#systemized": "/m/robots/sistemler/#systemized",
                "/vaka/danismanlik-gorunurluk": "/m/vaka/danismanlik-gorunurluk/", "/hakkimizda": "/m/hakkimizda/",
                "/m/itiraz/": "/m/robots/sss/"}   # X4: tek SSS sayfası


# ── Kaynak İzi = canlı kod BİREBİR (kullanıcı 8 Eki 01:4x "TAMAMEN AYNINSIN ISTIYORUM CANLIDAKININ"; şef kararı) ──
# CSS: sayfanın kendi canlı kaynağındaki satır içi <style>'dan .k kuralları değiştirilmeden (medya sarmalayıcıları + k-* animasyonları dahil),
# kullandıkları değişkenler canlı açık tema :root değerleriyle; sayfaya canlıdaki gibi satır içi <style> olarak basılır.
# JS: canlı betik değişmeden. TEK SAPMA (tek satır): yerlestir() "ekranın tepesi" yerine "yapışkan çubuğun altı" sınırı (aynı 130 px; kaydırma yok).
K_YER_CANLI = 'if(r.top<130) b.classList.add("alt");'
K_YER_SAPMA = 'var u=document.querySelector("[data-m-cubuk]"); if(r.top-(u?Math.max(0,u.getBoundingClientRect().bottom):0)<130) b.classList.add("alt");'


def canli_k_stil(kaynak, kap=()):
    st = "\n".join(re.findall(r"<style\b[^>]*>(.*?)</style>", kaynak, re.S))
    # kap: çipi taşıyan kabın canlı kuralları (seçici birebir eşitse aynen alınır; /vaka · şef 8 Eki)
    # "…*" ile biten kap girdisi: seçicide geçen her kural (ör. .vaka-tablo* → tablo kuralları, @media içindekiler dahil)
    k_mi = lambda sec: sec in kap or any(k_.endswith("*") and k_[:-1] in sec for k_ in kap) or any(re.search(r"\.k(?![\w-])|\.k-balon", s_) for s_ in sec.split(","))
    def tara(css):
        out, i = [], 0
        while True:
            j = css.find("{", i)
            if j < 0: return out
            bas_ = css[i:j]; d, k_ = 0, j
            while True:
                if css[k_] == "{": d += 1
                elif css[k_] == "}":
                    d -= 1
                    if d == 0: break
                k_ += 1
            ic_ = css[j + 1:k_]; bas_s = bas_.strip(); i = k_ + 1
            if bas_s.startswith("@media") or bas_s.startswith("@supports"):
                alt = tara(ic_)
                if alt: out.append(bas_s + "{" + "".join(alt) + "}")
            elif bas_s.startswith("@keyframes"):
                if re.match(r"@keyframes\s+k-", bas_s): out.append(bas_s + "{" + ic_ + "}")
            elif k_mi(bas_s):
                out.append(bas_s + "{" + ic_ + "}")
    kurallar = tara(st)
    if not kurallar:
        raise Dur("canlı .k kuralı yok")
    adlar = sorted(set(re.findall(r"var\((--[\w-]+)", "".join(kurallar))))
    kok = (re.search(r":root\s*\{([^}]*--zemin[^}]*)\}", st) or re.search(r":root\s*\{([^}]*--murekkep[^}]*)\}", st)
           or re.search(r":root\s*\{([^}]*--ink[^}]*)\}", st))   # rc-legal sayfaları (/hakkimizda): değişkenler assets/legal.css'te
    if not kok:
        raise Dur("canlı :root değişken bloğu yok")
    degisken = []
    for ad in adlar:
        m = re.search(re.escape(ad) + r"\s*:([^;]+);", kok.group(1))
        if not m:
            raise Dur(f"canlı değişken yok: {ad}")
        degisken.append(f"{ad}:{m.group(1).strip()};")
    return '<style data-kaynak-izi="canli">:root{' + "".join(degisken) + "}\n" + "\n".join(kurallar) + "\n</style>", kurallar


# kod ve kodumsu yazı SF Mono'da (kullanıcı 8 Eki 05:0x "istisnai kod ve kodumsu yazilarda SF MONO" · şef): TEK DESEN, TEK KAYNAK.
# KOD_KAYNAK hem Python'da (re.ASCII: \w \s \b JS gibi ASCII) hem tarayıcıda (new RegExp(…, "g")) AYNI dizgiyle derlenir; lookbehind yok
# (eski iOS Safari) → "/yol" öncesi yakalama grubu (grup 1), parça grup 2. Sayfalara window.RC_KOD_KAYNAK olarak basılır (magician.js ve /app
# aynı dizgiyi kullanır). Sınama tools/kur/kod_sina.py (kırmızı/yeşil · Python↔JS bütün site metni · bozuk desen KALMALI · K7 farkı).
# Desen: 1 {{ … }} · 2 alan adı + yol (son parça harfli uzantı) · 3 http(s) URL · 4 "/" ile başlayan yol · 5 uzantılı dosya adı.
KOD_UZANTI = "txt|json|jsonl|js|mjs|cjs|jsx|py|md|html|css|svg|png|jpg|sh|yml|yaml|toml|csv|xml|ts|tsx|mts|cts|sql|pdf|mp4"
KOD_HARF = "\\w\\u00C0-\\u024F"   # Python \w Unicode iken Türkçe harfleri kapsıyordu; JS'te ASCII → Latin-1 + Latin Genişletilmiş A/B açıkça
# camelCase görünen marka/ürün adları (sarılmaz; şef 8 Eki listesi + küçük harfle başlayan Apple adları). Büyük harfle başlayanlar kalıba zaten uymaz.
KOD_MARKA = "|".join(["iPhone", "iPad", "iPadOS", "iOS", "macOS", "watchOS", "tvOS", "visionOS", "eBay", "iCloud", "iMessage", "iTunes", "iMac",
                      "eSIM", "YouTube", "LinkedIn", "WhatsApp", "TikTok", "PayPal", "OpenAI", "ChatGPT",
                      "jsDelivr", "reCAPTCHA", "nicheCRM", "partnrUP"])   # site ölçümünde camelCase görünen ürün/firma adları (8 Eki tarama)
KOD_KAYNAK = ("\\{\\{[^{}<]{1,60}\\}\\}"
              "|\\b(?=[a-z0-9-]*[a-z])[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.[a-z]{2,}/[^\\s<>\"'),;\\]]*[^\\s<>\"'),;.:\\]]"
              "|https?://[^\\s<>\"'),;\\]]+[^\\s<>\"'),;.:\\]]"
              "|(^|[^" + KOD_HARF + "/.])(/[a-z0-9_-]+(?:\\.[a-z0-9]+)?(?:/[a-z0-9_*-]+(?:\\.[a-z0-9]+)?)*/?)(?![" + KOD_HARF + "/])"
              "|[" + KOD_HARF + "][" + KOD_HARF + "*-]*(?:\\.[" + KOD_HARF + "*-]+)*\\.(?:" + KOD_UZANTI + ")(?![" + KOD_HARF + "])"
              # genişletme (şef 8 Eki · bağımsız 3. tur, /app'te sistem fontunda kalanlar): 6 =FORMÜL(…) · 7 $değişken / $A:$A · 8 snake_case
              # · 9 ad() çağrısı · 10 camelCase (küçük harfle başlayan marka adları hariç: KOD_MARKA) — öncekilerin ARKASINDA (dosya adı önce kazanır)
              "|=[A-Z]{2,}\\([^()\\s]*(?:\\([^()\\s]*\\))?[^()\\s]*\\)(?:[<>=!]+[\\w.]+)?"
              "|\\$[A-Za-z_]\\w*(?::\\$[A-Za-z_]\\w*)?(?:\\.[A-Za-z_]\\w*|\\[[^\\]\\s]{1,40}\\])*"
              "|\\b[A-Za-z_]\\w*\\(\\)"
              "|\\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\\b(?![" + KOD_HARF + "])"
              "|\\b(?!(?:" + KOD_MARKA + ")\\b)[a-z]{2,}[A-Z][A-Za-z0-9]*\\b(?![" + KOD_HARF + "])")   # camel: büyük harften önce ≥2 küçük harf (kWh · mAh · dB · pH birim)
KOD_DESEN = re.compile(KOD_KAYNAK, re.ASCII)
KOD_ATLA = {"script", "style", "code", "pre", "textarea", "title", "svg"}


def kod_parcala(m):
    """magician.js kodParcala() ile aynı: [(kod_mu, parça), …]; parçaların birleşimi = m."""
    out, i = [], 0
    for x in KOD_DESEN.finditer(m):
        k, bas = x.group(0), x.start()
        if x.group(2) is not None:
            k, bas = x.group(2), x.start() + len(x.group(1))
        if bas > i:
            out.append((False, m[i:bas]))
        out.append((True, k))
        i = x.end()
    if i < len(m):
        out.append((False, m[i:]))
    return out


# ── hız (şef 8 Eki · kullanıcı "Hıphızlı site ol"): görünümü DEĞİŞTİRMEYEN son adım, iki üreteçte de (kur_magician_ek de çağırır) ──
# 1 gsap: magician.js onu yalnız vitrin ([data-m-vitrin]) varsa kullanır; vitrin Recla Beyni'yle değişti → vitrinsiz sayfada 4 dosya ölü yük
# 2 sahne görseli: beyin-sahne.png → kayıpsız WebP (piksel farkı 0; 67 KB → 28 KB), boyut öznitelikleri aynı
# 3 magician.css satır içi (aynı yerde, aynı sırada → kademe aynı): kritik yolda ayrı istek + RTT yok
# 4 sürüm: değişmez dosyalara içerik özeti ?v= → vercel.json bu sorguyla gelen isteğe 1 yıl immutable verir (sürümsüz canlı yollar etkilenmez)
HIZ_SURUM = ["assets/magician.js", "beyin/beyin.js", "teshis/prototip-form.js", "beyin/beyin-sahne.webp", "assets/olcum.js"]


def _surum(yol):
    import hashlib
    return hashlib.sha1((KOK / yol).read_bytes()).hexdigest()[:8]


# tur 2 (şef 8 Eki "canlıdan da hızlı"): sayfaya göre kırpma — davranış aynı
# 5 satır içi stil (magician.css · canlı kapsam · kalıp · beyin): yorumlar atılır; bir kural, seçicisindeki ZORUNLU sınıf/kimliklerin
#   hepsi sayfanın HTML'inde ya da yüklediği betiklerde (magician.js · beyin.js · robot-mod.js · prototip-form.js · satır içi) geçiyorsa kalır
#   (PurgeCSS yöntemi; :is/:not/:where/:has içi ve [öznitelik] zorunlu sayılmaz; @keyframes/@font-face hep kalır). Sınıflar betiklerde tam
#   adla eklendiği için (classList.add("m-kilit") …) içerik taraması onları görür.
# 6 Kaynak İzi sözlükleri (RC_KIMLIK · RC_SOZ): yalnız sayfada geçen kimlikler (+ "CS" yedeği); canlı betik aynı.
# 7 i18n sözlüğü (TR · EN): içerik adresli dosya /m/_dil/<özet>.js; yalnız dil düğmesinde yüklenir. Kayıtlı dil EN ise ilk boyadan önce
#   eşzamanlı (document.write) yüklenir → EN'de ilk ekran eskisi gibi. Sözlük kodu (uygula) aynı, yalnız yüklemeyi bekleyen sarmalayıcı.
EK_DOSYA = {}
_KIRP_BETIK = ["assets/magician.js", "beyin/beyin.js", "prototip/robot-mod.js", "teshis/prototip-form.js"]


def _css_bloklar(css):
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            break
        d, k = 0, j
        while k < n:
            if css[k] == "{": d += 1
            elif css[k] == "}":
                d -= 1
                if d == 0: break
            k += 1
        out.append((css[i:j].strip(), css[j + 1:k]))
        i = k + 1
    return out


def _sec_bol(bas):
    """seçici listesini yalnız üst düzey virgülden böler (:is(a, b) · [x="a,b"] içi bölünmez)."""
    out, d, q, cur = [], 0, None, ""
    for ch in bas:
        if q:
            if ch == q: q = None
        elif ch in "\"'": q = ch
        elif ch in "([": d += 1
        elif ch in ")]": d -= 1
        elif ch == "," and d == 0:
            out.append(cur.strip()); cur = ""; continue
        cur += ch
    out.append(cur.strip())
    return out


def _zorunlu(sec):
    s = re.sub(r"\[[^\]]*\]", "", sec)
    while True:
        t = re.sub(r"\([^()]*\)", "", s)
        if t == s: break
        s = t
    return set(re.findall(r"[.#](-?[A-Za-z_][\w-]*)", s))


def css_kirp(css, icerik):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    ob = {}
    def var(t):
        if t not in ob:
            ob[t] = re.search(r"(?<![\w-])" + re.escape(t) + r"(?![\w-])", icerik) is not None
        return ob[t]
    def tara(c):
        out = []
        for bas, ic_ in _css_bloklar(c):
            if bas.startswith(("@media", "@supports")):
                alt = tara(ic_)
                if alt: out.append(bas + "{" + alt + "}")
            elif bas.startswith("@"):
                out.append(bas + "{" + ic_ + "}")
            else:
                tut = [x for x in _sec_bol(bas) if all(var(t) for t in _zorunlu(x))]
                if tut: out.append(",".join(tut) + "{" + ic_.strip() + "}")
        return "".join(out)
    return tara(css)


# 8 betik yorumları (tur 2): satır başındaki /* … */ ve // satırları + girinti atılır; güvenlik: backtick ya da satır sonu "\\" varsa dokunulmaz,
#   ve yorum/boşluk dışı kod karakterleri (dize · yorum · düzenli ifade tanıyan tarayıcıyla) önce = sonra değilse dokunulmaz.
def _js_kod(t):
    out, i, n, onceki = [], 0, len(t), ""
    while i < n:
        c = t[i]
        if c in "\"'":
            j = i + 1
            while j < n and t[j] != c:
                j += 2 if t[j] == "\\" else 1
            out.append(t[i:j + 1]); onceki = c; i = j + 1
        elif t.startswith("//", i):
            j = t.find("\n", i); i = n if j < 0 else j
        elif t.startswith("/*", i):
            j = t.find("*/", i + 2); i = n if j < 0 else j + 2
        elif c == "/" and (onceki == "" or onceki in "(,=:[!&|?{};+-*%<>~^"):
            j, sinif = i + 1, False
            while j < n and (t[j] != "/" or sinif):
                if t[j] == "\\": j += 1
                elif t[j] == "[": sinif = True
                elif t[j] == "]": sinif = False
                j += 1
            out.append(t[i:j + 1]); onceki = "/"; i = j + 1
        elif c.isspace():
            i += 1
        else:
            out.append(c); onceki = c; i += 1
    return "".join(out)


def js_yorumsuz(t):
    if "`" in t or re.search(r"\\\n", t):
        return t
    y = re.sub(r"^[ \t]*/\*.*?\*/[ \t]*\n", "", t, flags=re.S | re.M)
    y = re.sub(r"^[ \t]*//[^\n]*\n", "", y, flags=re.M)
    y = re.sub(r"^[ \t]+", "", y, flags=re.M)
    return y if _js_kod(y) == _js_kod(t) else t


def _json_al(h, bas):
    i = h.index(bas) + len(bas)
    o, son = json.JSONDecoder().raw_decode(h, i)
    return o, i, son


# tekrar denetimi Y2 (şef 8 Eki): künye tek kanonik yerde = alt bilgi. İletişim ve Hakkımızda gövdesindeki şirket bloğundan (rc-legal__company)
# alt bilgide geçen satırlar düşer: satırın kendisi, ya da "Etiket: değer"de değer(ler) alt bilgide geçiyorsa; şirket adı "Limited Şirketi" =
# alt bilgideki "LTD. ŞTİ." (aynı tüzel kişi). Alt bilgide karşılığı olmayan satırlar (Posta kodu · Türkiye · Web) gövdede kalır → kayıp 0.
# KVKK / gizlilik / koşullar hukuk metnindeki blok (Veri Sorumlusu) KALIR (şef kararı).
GOVDE_KUNYE = {"m/iletisim/index.html", "m/hakkimizda/index.html"}


def govde_kunye(h, hedef, alt_html=None):   # alt_html: sayımda canlı tarafa aynı kural (kur_magician_ek.icerik_canli)
    if hedef not in GOVDE_KUNYE or '<div class="rc-legal__company"' not in h:
        return h
    duz = lambda x: re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", x))).strip()
    alt = duz(alt_html if alt_html is not None else oge(h, r'<footer class="m-alt"')).upper().replace("LTD. ŞTİ.", "LIMITED ŞIRKETI")
    def var(x):   # sınırlı eşleşme: "recla.app" e-posta (hello@recla.app) ya da yol (recla.app/app) içinde geçince sayılmaz
        x = x.upper().replace("İ", "I").replace("LTD. ŞTİ.", "LIMITED ŞIRKETI")
        return bool(x) and re.search(r"(?<![\w@./-])" + re.escape(x) + r"(?![\w@/-]|\.\w)", alt.replace("İ", "I")) is not None
    blok = oge(h, r'<div class="rc-legal__company"')
    tut = []
    for sat in re.split(r"<br\s*/?>", ic(blok)):
        d = duz(sat)
        if not d:
            continue
        deger = d.split(":", 1)[1].strip() if ":" in d else d
        if var(d) or all(var(p_.strip()) for p_ in deger.split(" · ")):
            continue
        tut.append(sat.strip())
    yeni = f'<div class="rc-legal__company">{"<br>".join(tut)}</div>' if tut else ""
    return h.replace(blok, yeni, 1)


# kullanıcı kararı (8 Eki 08:4x · şef): teşhis ücretsiz ama önce /app üyeliği → sitede teşhise giden HER bağ (düğmeler + metin içi bağlar;
# şef "teşhis tek kapıdan") K7 akışı /m/app?teshis=1'e (sondaki "/" yok: trailingSlash:false yönlendirmesi olmasın). Bağ metni aynı.
# /m/teshis sayfası şimdilik kalır (içerik kaybı 0).
# DKS §AX1 (13 Eki 2026, K81·3 · plan :2910 "hesap istenmez"): 8 Eki "önce üyelik" kararı DKS K81·3 ile ezildi → teşhise giden her bağ
# /teshis opt-in formuna (hesapsız; form /api/teshis → n8n). /m/app?teshis=1 akışının "Google ile devam et" adımı gerçek oturum açmıyordu.
TESHIS_HEDEF = "/teshis"
# #6 (kullanıcı onayı 8 Eki "karar ve onerilerin iyi devam et · uzmanlari dinlicez" · SM kalem 6.1-6.2 · XJUqWH34 "credible proxies"):
# ana sayfa hero altına anonim "önce" örneği (sayılar /m/calisan ölçümüyle birebir) + onaylı düğme; Recla Beyni SİLİNMEZ, bir bölüm aşağı iner.
ONCE_ETIKET = "Adı gizli bir iş ortağı · önce"
ONCE_H2 = "Bir teşhisin çıktısı"
# 9 Eki SM (#12): her satır kendi başına tam ifade, üçü aynı kalıp "sayı · anlamı" (3. satır "adıyla aramada 2. sıra" bir önceki satırın
# devamı gibi okunuyordu: "0'ı firmanın / adıyla aramada"). Kaynak İzi: WwijjDZS en.vtt "make those chunks effective" · fKqscbp8 ASR-video2 :20.
ONCE_SAYILAR = ["6 soru · 0 anılma", "191 kaynak sayfa · 0'ı firmanın", "2. sıra · adıyla aramada"]
ONCE_ALT = "22 Eylül 2026'da ölçüldü. Sonrası henüz ölçülmedi."
# 9 Eki tasarım uyumu: referansın liste kalıbı (sol etiket + başlık · sağ satırlar); "Vakayı gör" kartlardaki düğmeyle aynı biçim (tek hiyerarşi);
# ikinci teşhis düğmesi yok (hero + çubuk aynı hedef; 12-MAGICIAN satır 3 tek hedef). Metin aynı.
ONCE_ORNEK = (f'<section class="m-kap m-liste-bolum m-once-ornek" aria-label="{ONCE_H2}"><div class="m-once-izgara">'
              f'<div class="m-once-bas"><p class="m-once-etiket">{ONCE_ETIKET}</p><h2 class="m-once-h2">{ONCE_H2}</h2></div>'
              f'<div class="m-once-satirlar"><ul class="m-once-sayilar">' + "".join(f"<li>{html_mod.escape(x, quote=False)}</li>" for x in ONCE_SAYILAR)
              + f'</ul><p class="m-once-alt">{ONCE_ALT}</p><p class="m-once-bag"><a class="m-dugme-kap m-dugme-koyu" href="/vaka/danismanlik-gorunurluk">'
              f'<span class="m-dugme-metin">Vakayı gör</span>{OK_SVG}</a></p></div></div></section>')


def beyin_sozluk():
    """beyin.js'ten gerçek veri satırı sözlüğü (yeni metin 0): KUMELER + tr/en {insan · durduSon · canli · durduVeri · veriAlinmadi · satirYok ·
    dk/sa/gun · sonuc}. Bulunamazsa DURUR."""
    js = (KOK / "beyin" / "beyin.js").read_text(encoding="utf-8")
    m = re.search(r"var KUMELER = \[(.*?)\];", js, re.S)
    if not m:
        raise Dur("beyin.js KUMELER yok")
    kumeler = "[" + re.sub(r"\n\s*", "", m.group(1)) + "]"   # yalnız satır sonu + girinti; dize içi boşluk ("Aday bulma") kalır
    soz = {}
    for dil_ in ("tr", "en"):
        blok = re.search(dil_ + r": \{(.*?)" + (r"\n    en: \{" if dil_ == "tr" else r"\n  \};"), js, re.S)
        if not blok:
            raise Dur(f"beyin.js SOZ.{dil_} yok")
        b = blok.group(1); d = {}
        for ad in ("insan", "durduSon", "canli", "durduVeri", "veriAlinmadi", "satirYok", "dk", "sa", "gun"):
            mm = re.search(r"(?<![\w])" + ad + r':"([^"]*)"', b)
            if not mm:
                raise Dur(f"beyin.js SOZ.{dil_}.{ad} yok")
            d[ad] = mm.group(1)
        mm = re.search(r"sonuc:\{([^}]*)\}", b)
        if not mm:
            raise Dur(f"beyin.js SOZ.{dil_}.sonuc yok")
        d["sonuc"] = "{" + mm.group(1) + "}"
        soz[dil_] = d
    def js_obj(d):
        return "{" + ",".join(f"{k}:{v}" if k == "sonuc" else f"{k}:{json.dumps(v, ensure_ascii=False)}" for k, v in d.items()) + "}"
    return kumeler, "{tr:" + js_obj(soz["tr"]) + ",en:" + js_obj(soz["en"]) + "}"


def beyin_kart(p):
    """Ana sayfa Recla Beyni kartı (K68: sahne yok · K69: yalnız gerçek veri): durum satırı (dalın beyin-ust'undan, kb1) · son satır (beyin.js simdi biçimi)
    · tek bağ (kb2, /m/beyin/). Veri beyin.js ile aynı kaynaktan (/robots/hareket.json); okunamazsa beyin.js'in kendi 'kayıt okunamadı' sözü."""
    durum = oge(p["beyin_ust"], r'<span class="beyin-durum"')
    bag = oge(p["beyin_ust"], r"<a\b")
    kumeler, soz = beyin_sozluk()
    betik = ("(function(){var K=" + kumeler + ",S=" + soz + ',KAYNAK="/robots/hareket.json",veri=null,hata=null;'
             'function dil(){return document.documentElement.lang==="en"?"en":"tr";}'
             'var $=function(b){return document.querySelector(\'[data-mb="\'+b+\'"]\');};function yaz(b,t){var e=$(b);if(e)e.textContent=t;}'
             'function ad(r){if(r==="insan")return S[dil()].insan;var k=K.filter(function(x){return x[0]===r;})[0];return k?k[dil()==="en"?3:1]:r;}'
             'function zamanYaz(iso){return new Intl.DateTimeFormat(dil()==="en"?"en-GB":"tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}).format(new Date(iso));}'
             'function once(iso){var t=S[dil()],dk=Math.round((Date.now()-new Date(iso).getTime())/60000);if(dk<60)return dk+t.dk;var sa=Math.round(dk/60);return sa<48?sa+t.sa:Math.round(sa/24)+t.gun;}'
             'function sonKayit(){var z=0;((veri&&veri.son)||[]).forEach(function(r){var t=Date.parse(r&&r.zaman);if(t>z)z=t;});return z?new Date(z).toISOString():null;}'
             'function goster(){var t=S[dil()],d=$("durum");'
             'if(!veri){if(d)d.setAttribute("data-durdu","1");yaz("durum-yazi",t.durduVeri+" ("+(hata||"████")+")");yaz("simdi",t.veriAlinmadi);return;}'
             'var z=sonKayit()||veri.son_yazim,durdu=!z||(Date.now()-new Date(z).getTime())>3600000;if(d){if(durdu)d.setAttribute("data-durdu","1");else d.removeAttribute("data-durdu");}'
             'yaz("durum-yazi",dil()==="tr"?"Son kayıt: "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",day:"numeric",month:"long",year:"numeric"}).format(new Date(z))+", "+new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit"}).format(new Date(z)):(durdu?t.durduSon:t.canli)+once(z));'
             'var s=null;((veri.son)||[]).forEach(function(r){if(!s||Date.parse(r.zaman)>Date.parse(s.zaman))s=r;});'
             'if(s)yaz("simdi",zamanYaz(s.zaman)+" · "+ad(s.robot)+" · "+((dil()==="en"?s.en:s.tr)||s.etiket)+" · "+(t.sonuc[s.sonuc]||s.sonuc));else yaz("simdi",t.satirYok);}'
             'if(window.fetch)fetch(KAYNAK,{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}).then(function(v){veri=v;goster();}).catch(function(e){hata=String(e&&e.message||e);goster();});else{hata="fetch yok";goster();}'
             'if("MutationObserver" in window)new MutationObserver(goster).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});})();')
    durum = durum.replace('data-b="', 'data-mb="')   # beyin.js (yalnız /m/beyin) ile çakışma 0
    return (f'<section class="m-kap m-beyin-kart-bolum" aria-label="Recla Beyni"><div class="m-kart-acik m-beyin-kart">'
            f'<p class="m-beyin-kart-durum">{durum}</p><p class="m-beyin-kart-simdi" data-mb="simdi"></p>'
            f'<p class="m-kart-acik-alt">{bag}</p></div><script>{betik}</script></section>')


def teshis_hedef(h):
    return re.sub(r'(<a\b[^>]*)href="/m/teshis/[^"]*"', lambda m: m.group(1) + f'href="{TESHIS_HEDEF}"', h)


# KULLANICI ONAYLI METİN (şef fişi 8 Eki · kullanıcı birebir "V1(iyi)" · kaynak plan-anlik/20261008-SM-DONUSUM-SONUC.md:319): sayfa · i18n anahtarı ·
# yeni TR metin (karakter değişmez). TR sözlükteki değer de aynı (TR'ye dönüşte eski cümle gelmesin); EN değeri yazılmaz, eski kalır (şefe bildirildi).
# Eski cümlenin Kaynak İzi çipleri H1'den kalkar: yeni cümlenin iddiasına ait değiller (yanlış atıf olmasın). Sayımda canlıya aynı değişiklik.
ONAYLI_METIN = {("m/yatirimci/index.html", "k1"): "Stratejik Nişan'la gerçeğe dokunuyoruz.",
                # şef fişi (c) · SM yazarı önerisi 8 Eki 23:4x, birebir Bilinc/orkestra/31-RECLA-NEDIR.md:66 (kullanıcının kanonik tanımı): ana sayfa
                # satır listesi başlığı (h2). 31-RECLA-NEDIR'de İngilizce satır yok → EN eski kalır.
                # Sprint 0 (10 Eki, kusur #6): ("m/index.html", "k76") kaydı kalktı — tanım/liste bölümü ana sayfada basılmıyor (K80′ bekliyor);
                # cümle kullanıcının kanonik tanımı (31-RECLA-NEDIR.md:66), motor çıktısıyla geri gelebilir.
                }


# /m/yatirimci çağrısı (kullanıcı onayı 8 Eki ~11:0x "2. uygun" · şef fişi · kaynak 20261008-SM-DUGME-TAKVIM-SONUC.md:58 · :69-75 · :254 VD3XtFoP
# "no competing buttons"): H1 altına tek veri satırı + birincil düğme + küçük e-posta satırı, hero'da ve sayfa sonunda aynı çağrı. Bugünkü mailto
# düğmeleri (3× "Bunu seçiyorum" · "Bir isim vereceğim" · "Yanlış tarif edilmiş bir yer var") kalkar, kart ve kapanış metinleri aynen kalır.
# Düğme hedefi TEK sabitte: cal.com etkinliği kurulunca yalnız bu satır değişir (sahte takvim 0). Yeni metinlerin EN karşılığı yok (TR görünür).
YATIRIMCI_CAGRI_HEDEF = "https://cal.com/recla/kurucuyla-gorusme"   # şef 8 Eki: cal.com etkinliği canlı ölçüldü (15m · Google Meet · Europe/Istanbul); prototipte yalnız bağlantı (gömme şef onayıyla, CSP + hız)
YATIRIMCI_VERI = "2108 robotluk kadro · 711 kayıt · 5 Ekim 2026"
YATIRIMCI_DUGME = "Kurucuyla görüşme günü seçin"
YATIRIMCI_EPOSTA = 'ya da <a href="mailto:hello@recla.app">hello@recla.app</a>'
YATIRIMCI_KALKAN = ["k232", "k236", "k240", "k245", "k246"]   # mailto düğmelerinin anahtarları (metinleri SONUC'ta birebir)


def yatirimci_cagri(h):
    cagri = (f'<div class="m-yat-cagri"><a class="m-dugme m-dugme-kil m-yat-dugme" href="{YATIRIMCI_CAGRI_HEDEF}">{YATIRIMCI_DUGME}</a>'
             f'<p class="m-yat-eposta">{YATIRIMCI_EPOSTA}</p></div>')
    n0 = len(re.findall(r'<a\b[^>]*href="mailto:', h))
    for k_ in YATIRIMCI_KALKAN:
        m = re.search(r'<a class="pill(?: cerceve)?" href="mailto:[^"]*"><span data-i18n="' + k_ + r'">[^<]*</span></a>', h)
        if not m:
            raise Dur(f"yatırımcı mailto düğmesi yok: {k_}")
        h = h[:m.start()] + h[m.end():]
    h = re.sub(r'<div class="eylem"></div>', "", h)   # boş kalan düğme kapları
    # şef 8 Eki: ölü cümle kalkar (olmayan düğmeleri anlatıyordu; yeni metin yok) — k269 + kendi çipi Moik1rgW; telefon kalır. SONUC'ta birebir.
    olu = re.search(r'<br><span data-i18n="k269">Seçim ve isim düğmeleri e-posta uygulamanızı açar;[^<]*</span> <code class="k">Moik1rgW</code>', h)
    if not olu:
        raise Dur("yatırımcı ölü cümlesi (k269) bulunamadı")
    h = h[:olu.start()] + h[olu.end():]
    if len(re.findall(r'<a\b[^>]*href="mailto:', h)) != n0 - len(YATIRIMCI_KALKAN):
        raise Dur("yatırımcı mailto sayısı beklenmedik")
    i = h.index("</h1>", h.index('<section class="hero hero-y"')) + len("</h1>")
    h = h[:i] + cagri + h[i:]   # Sprint 0 kusur #9 (K74·2): YATIRIMCI_VERI ("2108 robotluk kadro · 711 kayıt · 5 Ekim 2026") bağlanamayan sayı → basılmaz
    son = h.rindex("</div>", 0, h.index("</main>"))   # .m-ek-kap kapanışı → sayfa sonu
    return h[:son] + f'<section class="m-yat-son">{cagri}</section>' + h[son:]


# misyon (kullanıcı onayı 8 Eki, şef aktarımı · SM kalem 9.1): GEO'ya daraltan ilk cümle (k76 + çipi oAsDFGO7) yerine kullanıcının kendi tanımı
# BİREBİR — Bilinc/orkestra/31-RECLA-NEDIR.md :66 · :68 · :70 (kelime değişmez; EN karşılığı yok → EN'de TR görünür). H1 "Recla'nın misyonu" kalır.
MISYON_SATIRLAR = ["Recla gerçekte Stratejik Nişan alıyor.",
                   "Dikkatin ve paranın akışını anlıyor, bu akışın döngüsünü tanımlıyor, o döngünün yolunda konumlanan bir motor kuruyor ve akışın yönünü kontrol ediyor.",
                   "MONEY IN."]


def misyon_metin(h):
    m = re.search(r'<p class="gorunen"[^>]*><span data-i18n="k76">[^<]*</span> <code class="k">oAsDFGO7</code></p>', h)
    if not m:
        raise Dur("misyon ilk cümlesi (k76) bulunamadı")
    yeni = "".join(f'<p class="gorunen m-misyon-satir">{html_mod.escape(x, quote=False)}</p>' for x in MISYON_SATIRLAR)
    return h[:m.start()] + yeni + h[m.end():]


# #5 /m/yatirimci yapısı (şef fişi + kullanıcı onayları 8 Eki · SM kalem 5.1-5.10 · Y5 tablosu · şef: taşınanlar şimdilik /m/sss, /m/app'e
# içerik yok · kullanıcı "kaldir o zaman yaris olmasin": telefon iki yerden de kalkar). Silinen bölüm 0: işletme sahibine konuşan bölümler
# /m/sss'ye TAŞINIR (kur_magician.main, sınanır); kalkanlar yalnız istek öğeleri (SONUC'ta birebir).
YATIRIMCI_TASI_H2 = ["Tek proje nasıl seçilir, nasıl kurulur?", "Otuz günün sonunda hangi sayı değişmiş olmalı?",
                     "Hangi itiraz bu kararı durdurur?", "Karar vermeden önce cevaplanacak beş soru", "Üç seçenekten hangisiyle başlanır?"]
YATIRIMCI_YENI = [("Recla ne yapıyor", MISYON_SATIRLAR),
                  ("Kim kuruyor", ["Recla'nın çatı şirketi PCS Yazılım Organizasyon Ltd. Şti., 2021'de kuruldu. Şirket 2025'te Zaim Teknopark'a kabul edildi. Kabul, proje başvurusunun resmî hakem onayıyla geldi."])]
YATIRIMCI_TASINAN = {}   # son_adim doldurur: html · tr · en · stil · betik · metinler
YATIRIMCI_KALKAN = []    # SONUC için birebir


def _cocuklar(ic_):
    out, j = [], 0
    while True:
        m = re.search(r"<([a-z0-9]+)\b", ic_[j:])
        if not m:
            return out
        st = j + m.start()
        el = oge(ic_[st:], r"<" + m.group(1) + r"\b")
        out.append(el)
        j = st + len(el)


def _bolum(h, h2):
    i = h.find(">" + h2 + "</span></h2>")
    if i < 0:
        return None
    s_ = h.rfind("<section", 0, i)
    return oge(h[s_:], r"<section")


def _kaldir(h, parca, ne):
    if parca not in h:
        raise Dur(f"yatırımcı: kaldırılacak yok ({ne})")
    YATIRIMCI_KALKAN.append((ne, re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", parca))).strip()))
    return h.replace(parca, "", 1)


def yatirimci_tasi_ayir(h, kayit=True):
    """İşletme sahibine konuşan bölümleri ve demo kutusunu ayırır (yatırımcı sayfasından çıkarır); istek öğelerini kaldırır.
    Döner: (yeni h, taşınan html listesi). kayit=False: sayımda canlı tarafa aynı işlem (kayıt tutmaz)."""
    tasinan = []
    # istek öğeleri: "Hangisini yapalım?" · "Seçiminizi yazın ya da arayın: tel … Aynı gün iki somut saat önereceğiz." · kapanış "Bir isim verin"
    for desen, ne in [(r'<p class="gorunen"[^>]*><span data-i18n="k241">.*?</p>', "Hangisini yapalım? (istek)"),
                      (r'<p class="duz"[^>]*><span data-i18n="k242">.*?</p>', "Seçiminizi yazın ya da arayın + telefon (istek)"),
                      (r'<div class="kapanis">.*?</div></div>', "Bir isim verin (istek, kapanış)")]:
        m = re.search(desen, h, re.S)
        if not m:
            raise Dur(f"yatırımcı: {ne} bulunamadı")
        h = _kaldir(h, m.group(0), ne) if kayit else h.replace(m.group(0), "", 1)
    # pazar bölümü: başlık "Pazar", yalnız pazar tablosu kalır; kalan (işletme sahibi hâli) özgün başlığıyla taşınır
    pazar = _bolum(h, "Bir işletme ayda kaç alıcıyı kaçırıyor?")
    if not pazar:
        raise Dur("yatırımcı: pazar bölümü yok")
    cc = _cocuklar(ic(pazar))
    tablo = next(x for x in cc if 'data-i18n="k59">Pazar büyüklüğü' in x)
    h2 = cc[0]
    tasinan.append('<section class="bolum">' + "".join(x for x in cc if x is not tablo) + "</section>")
    yeni_pazar = '<section class="bolum">' + h2.replace(">Bir işletme ayda kaç alıcıyı kaçırıyor?<", ">Pazar<", 1).replace('data-i18n="k53"', 'data-i18n="k53p"', 1) + tablo + "</section>"
    h = h.replace(pazar, yeni_pazar, 1)
    for b_ in YATIRIMCI_TASI_H2:
        sec = _bolum(h, b_)
        if not sec:
            raise Dur(f"yatırımcı: taşınacak bölüm yok: {b_}")
        tasinan.append(sec)
        h = h.replace(sec, "", 1)
    # demo kutusu ("İşletmeni yaz" / "Teşhisi göster")
    i = h.find('<div class="canli" data-isletme-kutusu')
    if i < 0:
        raise Dur("yatırımcı: demo kutusu yok")
    kutu = oge(h[i:], r"<div")
    tasinan.append(kutu)
    h = h.replace(kutu, "", 1)
    return h, tasinan


def yatirimci_duzen(h):
    """yatırımcı sayfası (son_adim içinde, sözlük henüz satır içi): taşı · kaldır · yeni H2'ler · telefon 0."""
    YATIRIMCI_KALKAN.clear()
    # ilk ekranın altı: "Sonuç" · "Sonraki adım" satırları + "Bu sayfa iki buçuk dakika…" (SM 5.2)
    for k_, ne in [("k2", "SONUÇ satırı"), ("k8", "SONRAKİ ADIM satırı")]:
        i = h.find(f'<div class="p"><span><span data-i18n="{k_}">')
        if i < 0:
            raise Dur(f"yatırımcı: {ne} yok")
        h = _kaldir(h, oge(h[i:], r"<div"), ne)
    m = re.search(r'<p class="gundem"[^>]*><span data-i18n="k10">.*?</p>', h, re.S)
    if not m:
        raise Dur("yatırımcı: 'Bu sayfa iki buçuk dakika' yok")
    h = _kaldir(h, m.group(0), "Bu sayfa iki buçuk dakika (gündem)")
    tr, i_, son = _json_al(h, "var TR=")
    en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
    stiller = re.findall(r'<style data-kaynak="(?:canli-kapsam|anthropic-kalip)">.*?</style>', h, re.S)
    h, tasinan = yatirimci_tasi_ayir(h)
    # demo kutusunun betiği ve "Hangisini yapalım? · 3 seçenek" alt çubuğu (istek) + gözlem betiği
    betik = re.search(r'<script>\s*/\* "İşletmeni yaz" kutusu.*?</script>', h, re.S)
    if not betik:
        raise Dur("yatırımcı: demo betiği yok")
    h = h.replace(betik.group(0), "", 1)
    alt = re.search(r'<div class="alt-cubuk" data-alt-cubuk hidden>.*?</div>', h, re.S)
    gozle = re.search(r'<script>\s*\(function\(\)\{var c=document\.querySelector\("\[data-alt-cubuk\]"\).*?</script>', h, re.S)
    if not (alt and gozle):
        raise Dur("yatırımcı: alt çubuk / betiği yok")
    h = _kaldir(h, alt.group(0), "alt çubuk 'Hangisini yapalım? · 3 seçenek' (istek)")
    h = h.replace(gozle.group(0), "", 1)
    # telefon: sayfa sonu notu (ikinci yer; birincisi "Seçiminizi yazın" satırıyla kalktı)
    m = re.search(r'<p class="m-ek-not"><a class="tel" href="tel:\+905352072606">0535 207 26 06</a></p>', h)
    if not m:
        raise Dur("yatırımcı: sayfa sonu telefon notu yok")
    h = _kaldir(h, m.group(0), "telefon (sayfa sonu notu)")
    # yeni bölümler hero'nun hemen arkasında (SM 5.3 · 5.4; metinler birebir, EN karşılığı yok)
    i = h.index("</section>", h.index('<section class="hero hero-y"')) + len("</section>")
    yeni = "".join(f'<section class="bolum m-yat-yeni"><h2 class="bas">{html_mod.escape(b_, quote=False)}</h2>'
                   + "".join(f'<p class="gorunen">{html_mod.escape(x, quote=False)}</p>' for x in satir) + "</section>" for b_, satir in YATIRIMCI_YENI)
    # şef 8 Eki (a): yeni bölümler ÜSTE, "Recla'nın akışı" şeması (hero sağ sütunu) onların altına — silme yok, kendi bölümünde
    hi = h.index('<section class="hero hero-y"')
    hero = oge(h[hi:], r"<section")
    sag = next((c for c in _cocuklar(ic(hero)) if c.startswith('<div class="hero-sag"')), None)
    if not sag:
        raise Dur("yatırımcı: hero sağ sütunu (şema) yok")
    h = h.replace(sag, "", 1)
    i = h.index("</section>", h.index('<section class="hero hero-y"')) + len("</section>")
    yeni += f'<section class="bolum m-yat-akis">{sag}</section>'
    h = h[:i] + yeni + h[i:]
    # Pazar başlığı sözlükte de (k53p yeni anahtar: TR "Pazar", EN yok → TR görünür)
    tr2, i2, son2 = _json_al(h, "var TR=")
    tr2["k53p"] = "Pazar"
    h = h[:i2] + json.dumps(tr2, ensure_ascii=False) + h[son2:]
    # taşınan: anahtarlar "y" önekiyle (hedef sayfanın sözlüğüyle çakışmasın), değerler yatırımcı sözlüğünden
    tasi_html = "".join(tasinan)
    anah = sorted(set(re.findall(r'data-i18n(?:-ph|-aria)?="(k\d+)"', tasi_html)))
    tasi_html = re.sub(r'(data-i18n(?:-ph|-aria)?)="(k\d+)"', r'\1="y\2"', tasi_html)
    YATIRIMCI_TASINAN.clear()
    YATIRIMCI_TASINAN.update({"html": tasi_html, "tr": {"y" + k: tr[k] for k in anah if k in tr}, "en": {"y" + k: en[k] for k in anah if k in en},
                              "stil": "\n".join(stiller), "betik": betik.group(0).replace('data-i18n="k', 'data-i18n="yk'),
                              "metin": [re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", x))).strip()[:80] for x in tasinan]})
    return h


def yatirimci_sayim(h):
    """sayımda canlı tarafa aynı işlem (yatırımcı): ilk ekran altı satırları + istekler kalkar, işletme sahibi bölümleri taşınır
    (taşınanların /m/sss'de varlığı kur_magician.main'de ayrıca sınanır)."""
    for k_ in ("k2", "k8"):
        i = h.find(f'<div class="p"><span><span data-i18n="{k_}">')
        if i >= 0:
            h = h.replace(oge(h[i:], r"<div"), "", 1)
    h = re.sub(r'<p class="gundem"[^>]*><span data-i18n="k10">.*?</p>', "", h, count=1, flags=re.S)
    h, _ = yatirimci_tasi_ayir(h, kayit=False)
    h = re.sub(r'<div class="alt-cubuk" data-alt-cubuk hidden>.*?</div>', "", h, count=1, flags=re.S)
    return h


def sss_tasinan_ekle(h):
    """/m/sss: yatırımcıdan taşınan işletme sahibi bölümleri (anahtarlar y-önekli, değerler yatırımcı sözlüğünden) + kapsamlı stil + demo betiği."""
    T = YATIRIMCI_TASINAN
    if not T:
        raise Dur("sss: yatırımcıdan taşınan kayıt boş")
    i = h.rfind("</main>")
    h = h[:i] + f'<section class="m-kap m-sss-tasinan"><div class="m-ek-canli m-ek-sirket">{T["html"]}</div></section>' + h[i:]
    tr, i_, son = _json_al(h, "var TR=")
    en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
    tr.update(T["tr"]); en.update(T["en"])
    h = h[:i_] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    h = h.replace("</head>", T["stil"] + "\n</head>", 1).replace("</body>", T["betik"] + "\n</body>", 1)
    duz = re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", h)))
    eksik = [m_ for m_ in T["metin"] if m_[:60] not in duz]
    if eksik:
        raise Dur(f"sss: taşınan metin bulunamadı: {eksik[:2]}")
    return h


def onayli_metin(h, hedef):
    if hedef == "m/misyon/index.html":
        h = misyon_metin(h)
    if hedef == "m/yatirimci/index.html" and '<section class="hero hero-y"' in h:
        h = yatirimci_cagri(h)
        if "var TR=" in h:   # yapı (#5) yalnız tam sayfada (sayımın canlı tarafında yatirimci_tasi_ayir ayrıca)
            h = yatirimci_duzen(h)
    for (y, k_), yeni in ONAYLI_METIN.items():
        if y != hedef:
            continue
        m = re.search(r'(<(h[12])\b[^>]*>)<span data-i18n="' + k_ + r'">[^<]*</span>(?:\s*<code class="k">[^<]*</code>)*(</\2>)', h)
        if not m:
            raise Dur(f"onaylı metin yeri yok: {hedef} {k_}")
        h = h[:m.start()] + m.group(1) + f'<span data-i18n="{k_}">{html_mod.escape(yeni, quote=False)}</span>' + m.group(3) + h[m.end():]
        if "var TR=" in h:
            tr, i, son = _json_al(h, "var TR=")
            if k_ in tr:
                tr[k_] = yeni
                h = h[:i] + json.dumps(tr, ensure_ascii=False) + h[son:]
    return h


# kullanıcı onayı (8 Eki ~11:0x, birebir: "iyi, \"İşletme profilini aç, ücretsiz teşhisi başlat\" olur." · şef fişi · kaynak
# plan-anlik/20261008-SM-DUGME-TAKVIM-SONUC.md:25): bugün metni "On beş dakikalık ücretsiz teşhisi al" olan BİRİNCİL teşhis düğmeleri
# (a.m-dugme / a.pill, hedef /m/app?teshis=1) yeni metne. Öteki teşhis bağları ve gövde metinleri DEĞİŞMEZ (copy 0). TR sözlük değeri
# de yeni metin (anahtar yalnız bu düğmelerde kullanılıyorsa; değilse DUR). EN değeri yazılmaz, eski kalır (kayıtta).
DUGME_ESKI = "On beş dakikalık ücretsiz teşhisi al"
DUGME_YENI = "Ücretsiz teşhisi başlat"   # DKS §AX-düzeltme (13 Eki): A3 değil, hesapsız formun düğmesi · DKS §AX3 (13 Eki): §Y düzeltildi, main'in onaylı A3 metni (8 Eki metni "İşletme profilini aç, …" düştü)
# şef fişi #2 (kullanıcı 8 Eki ~12:3x "evet ilerle tum dediklerini de gelistir calistir" · 20261008-NISAN-DERIN/05-ILK10.md #2): aynı eylemin
# tek adı → teşhise giden Türkçe düğme metinlerinin hepsi onaylı metne (7 "görünürlük teşhisi" sayfası dahil; hedef aynı ekran) + yetim
# /m/teshis formunun gönder düğmesi. İngilizce sayfalardaki iki EN metin ("Open the customer-leak diagnosis form" · "Request the AI
# visibility diagnosis") DEĞİŞMEZ: yeni metin yazılmaz (EN karşılık yok). Metin içi bağlar (sınıfsız) değişmez.
DUGME_ESKILER = [DUGME_ESKI, "İşletme profilini aç, ücretsiz teşhisi başlat", "On beş dakikalık ücretsiz teşhisi al", "Alıcı kaçağı teşhisi formunu aç", "Yapay zekâ görünürlüğü teşhisini iste",
                 "On beş dakikalık alıcı kaçağı teşhisini al", "On beş dakikalık teşhis"]
# kullanıcı onayı (8 Eki, şef aktarımı: "karar ve onerilerin iyi devam et · uzmanlari dinlicez") · SM kalem 8.6: İngilizce sayfalardaki
# teşhis düğmeleri onaylı EN metne (375 px'te 1 satır, 323 px; SM ölçümü)
DUGME_EN = "Start the free diagnosis"   # DKS §AX-düzeltme: "Ücretsiz teşhisi başlat"ın EN'i
DUGME_EN_ESKILER = ["Open the customer-leak diagnosis form", "Request the AI visibility diagnosis", "Open business profile, start free diagnosis", "Get the free fifteen-minute diagnosis"]


def dugme_metin(h):
    anahtar, n = [], 0
    def deg(m):
        nonlocal n
        tag, ic_ = m.group(1), m.group(2)
        sinif = re.search(r'class="([^"]*)"', tag)
        duz = re.fullmatch(r'<a href="[^"]*">', tag) and "<" not in ic_   # sınıfsız düz bağ, metni tam eski düğme metni (denetçi 6adc09e4: /m/hakkimizda)
        if not (duz or (sinif and re.search(r"(?<![\w-])(pill|m-dugme)(?![\w-])", sinif.group(1)))):
            return m.group(0)
        eski = re.sub(r"<[^>]+>", "", ic_).strip()
        if eski not in DUGME_ESKILER and eski not in DUGME_EN_ESKILER:
            return m.group(0)
        anahtar.extend(re.findall(r'data-i18n="([^"]+)"', ic_))
        n += 1
        return tag + ic_.replace(eski, DUGME_EN if eski in DUGME_EN_ESKILER else DUGME_YENI, 1) + "</a>"
    h = re.sub(r'(<a\b[^>]*href="' + re.escape(TESHIS_HEDEF) + r'"[^>]*>)(.*?)</a>', deg, h, flags=re.S)
    # yetim /m/teshis formunun gönder düğmesi (8. ad)
    g = re.search(r'(<button class="pill" type="submit" data-gonder><span data-i18n="([^"]+)">)' + re.escape(DUGME_ESKI) + r'(</span></button>)', h)
    if g:
        anahtar.append(g.group(2)); n += 1
        h = h[:g.start()] + g.group(1) + DUGME_YENI + g.group(3) + h[g.end():]
    if n and "var TR=" in h:
        tr, i, son = _json_al(h, "var TR=")
        for k_ in set(anahtar):
            if len(re.findall(r'data-i18n="' + re.escape(k_) + '"', h)) != anahtar.count(k_):
                raise Dur(f"düğme anahtarı {k_} düğme dışında da kullanılıyor")
            if tr.get(k_) in DUGME_ESKILER:
                tr[k_] = DUGME_YENI
            elif tr.get(k_) in DUGME_EN_ESKILER:
                tr[k_] = DUGME_EN
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN=")) if h[son:son + 5] == ", EN=" else (None, None)
        if en is not None:
            for k_ in set(anahtar):
                if en.get(k_) in DUGME_EN_ESKILER:
                    en[k_] = DUGME_EN
            h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
        else:
            h = h[:i] + json.dumps(tr, ensure_ascii=False) + h[son:]
    return h


# şef fişi #4 (kullanıcı 8 Eki ~12:3x · 05-ILK10 #4): kurulmamış / ölçülmemiş vaatler kalkar — YALNIZ kaldırılır, yerine metin yok.
# Her kayıt: (sayfa, görünür birebir parça, yerine (yalnız boş kalan kap), TR sözlükte kaldırılacak cümle | None, EN sözlükte | None)
VAAT_KALKAN = [
    ("m/iletisim/index.html", "<td>5 dakika içinde telefon</td>", "<td></td>", None, None),   # hücre boş kalır (tablo düzeni)
    ("m/iletisim/index.html", "<p>Recla.app içinde Recla her zaman aktif. Hesabınız varsa hızlı yanıt için önce Recla'ya sorun: çoğu soruyu anında cevaplar.</p>", "", None, None),
    ("m/robots/sss/index.html", " Beş dakika içinde dönülür.</span>", "</span>", " Beş dakika içinde dönülür.", " You are called back within five minutes."),
    # şef 8 Eki: robots sistem tanımlarındaki ölçülmemiş süre vaatleri (#4 kuralı; "inşa ediliyor" sistemlerin not satırı kalkar, satır + çipler kalır)
    ("m/robots/sistemler/index.html", '<div class="not"><span data-i18n="k1295">Dönüş beş dakika içinde yapılır. Özet aynı gün yazılır ve taahhüt küçük basamaklarla büyür.</span></div>', "", None, None),
    # şef 8 Eki (b): "Cevap yoksa aynı gün bir hatırlatma" ölçülmemiş süreç sözü (#4 kuralı); "Bir kez aranırsın." kalır
    ("m/sss/index.html", " Cevap yoksa aynı gün bir hatırlatma, sonra biter.</span>", "</span>",
     " Cevap yoksa aynı gün bir hatırlatma, sonra biter.", " If there's no answer, one reminder the same day, then it stops."),
    ("m/teshis/index.html", "; cevap yoksa aynı gün bir hatırlatma, sonra biter.</span>", ".</span>",
     ("; cevap yoksa aynı gün bir hatırlatma, sonra biter.", "."), ("; if there's no answer, one reminder the same day, then it stops.", ".")),
    # bağımsız denetçi 6adc09e4 (8 Eki): aynı (b) sözü 3 cevap sayfasında da duruyordu → aynı kural (yalnız kaldırma; "Bir kez aranırsın" kalır)
    ("m/cevap/musteri-kacagi-teshisi/index.html", "; cevap yoksa aynı gün bir hatırlatma, sonra biter.</span>", ".</span>",
     ("; cevap yoksa aynı gün bir hatırlatma, sonra biter.", "."), (" If there's no answer, one reminder the same day, then it stops.", "")),
    ("m/cevap/istanbul-yapay-zeka-ajansi/index.html", "; cevap yoksa aynı gün bir hatırlatma, sonra biter.</span>", ".</span>",
     ("; cevap yoksa aynı gün bir hatırlatma, sonra biter.", "."), ("; if there's no answer, one reminder the same day, then it stops.", ".")),
    ("m/cevap/yapay-zeka-ile-satis-otomasyonu-nasil-kurulur/index.html", "; cevap yoksa aynı gün bir hatırlatma yapılır, sonra biter.</span>", ".</span>",
     ("; cevap yoksa aynı gün bir hatırlatma yapılır, sonra biter.", "."), ("; if there's no answer, one reminder the same day, then it stops.", ".")),
    ("m/robots/sistemler/index.html", '<div class="not"><span data-i18n="k1160">Teklifin sesli hâli sorunu senin cümlelerinle açar, seçenekleri eler ve beş dakikada, en çok onda biter.</span></div>', "", None, None),
]


# şef 8 Eki (denetçi 6adc09e4 · "bütün /m'de aynı parçayı say, 0 olsun"): (b) sözü ortak TR/EN sözlüklerde basılmayan anahtarlarda da kalıyordu
# (k151/k171, 6 sayfa sözlüğü) → bütün sayfaların sözlüğünde aynı kaldırma (görünür değişiklik 0).
SOZLUK_VAAT = [("; cevap yoksa aynı gün bir hatırlatma, sonra biter.", "."), (" Cevap yoksa aynı gün bir hatırlatma, sonra biter.", ""),
               ("; if there's no answer, one reminder the same day, then it stops.", "."),
               (" If there's no answer, one reminder the same day, then it stops.", "")]
# şef 8 Eki: /m/iletisim tablo satırı bir adres gösteriyor → yazı gittiği yerin adı (hedef /m/app?teshis=1, canlıda /app)
ADRES_ESLE = [("m/iletisim/index.html", ">recla.app/teshis<", ">recla.app/app<", None, None)]


# şef 8 Eki (kullanıcı "ver" · derin denetim 03-C satır 16 "sayı uyuşmazlıkları"): sayfadaki iki sayı tek ölçüme bağlanır, yeni cümle 0.
# satış: canlı kaydın tarihli listesi 32 koşu = 17 çıktısız (sayfanın kendi satırı) + 15 çıktılı koşuda 18 çıktı (bir koşu 2, bir koşu 3);
# "32 koşu · 18 çıktı" 32 − 18 = 14 diye okunuyordu. Sabit kesit sayacı "son 24 saatte" → "24 saatte" (ölçüm anı satırda yazılı; kardeş
# satırlar zaten "7 günde"); JS ile canlı güncellenen sayaçlar (hareket s24/g7 · beyin) dokunulmaz.
SAYI_BAG = [
    ("m/robots/satis/log/index.html", ">32 koşu · 18 çıktı</span>", ">32 koşu · 15 koşuda 18 çıktı</span>",
     ("32 koşu · 18 çıktı", "32 koşu · 15 koşuda 18 çıktı"), ("32 runs · 18 outputs", "32 runs · 18 outputs from 15 runs")),
    ("m/robots/hareket/index.html", ">son 24 saatte (5 Ekim 17:58 ölçümü):</span>", ">24 saatte (5 Ekim 17:58 ölçümü):</span>",
     ("son 24 saatte (5 Ekim 17:58", "24 saatte (5 Ekim 17:58"), ("in the last 24 hours (measured October 5", "in 24 hours (measured October 5")),
    ("m/robots/kadro/index.html", ">Ne ölçtü: son 24 saatte 10 asistan", ">Ne ölçtü: 24 saatte 10 asistan",
     ("Ne ölçtü: son 24 saatte 10 asistan", "Ne ölçtü: 24 saatte 10 asistan"), ("runs in the last 24 hours ·", "runs in 24 hours ·")),
]


# şef fişi 9 Eki (SM yazarı metni birebir, "copy'yi değiştirmeden uygula; hukuk onayı önerilir"; olgular ölçüm işçisi ee33e102 SONUC §8 ·
# AA I85R6hkK :183-188): Clarity açılınca yanlış olacak iki çerez cümlesi + veri işleyen satırları (Clarity · Vercel Web Analytics, şef kararı)
# + DNT cümlesi. Hukuk gövdesi yalnız TR (sözlük yok) → EN metin bu sayfalarda basılmaz. Konum hücresi ölçülmedi: "—".
DNT_TR = "Tarayıcınız izleme ya da satma reddi sinyali gönderiyorsa seçim istenmez ve Clarity açılmaz."
# SM 9 Eki (bağımsız ölçüm f9233e62: "İzin ver" sonrası c.bing.com eşleme isteği, reklam depolama "denied" iken de): ölçülen olgu, yorum yok
CLARITY_TR = "yalnız «İzin ver» seçilirse: tıklama, kaydırma ve oturum kaydı; form alanları gizlenir; reklam izni verilmez; ayrıca Microsoft'un Bing alanına bir eşleme isteği gider"
VWA_TR = "sayfa ziyaretlerini çerez kullanmadan sayar; ayrıca onay istemez"
HUKUK_CEREZ = [
    ("m/kvkk/index.html", "Reklam veya analitik amaçlı 3. taraf çerezleri yoktur.",
     "Reklam amaçlı çerez yoktur. Analitik çerez yalnız «İzin ver» seçilirse Microsoft Clarity tarafından konur; seçiminiz yalnız o sekmede hatırlanır.", None, None),
    ("m/kvkk/index.html", "<h2>7. Çerezler</h2>", '<h2 id="cerezler">7. Çerezler</h2>', None, None),
    ("m/kvkk/index.html", "<h2>8. Değişiklikler</h2>", f"<p>{DNT_TR}</p> <h2>8. Değişiklikler</h2>", None, None),
    ("m/kvkk/index.html", "<tr><td>Vercel</td><td>Web sayfaları ve form verisini işleyen fonksiyonlar</td><td>Global CDN · formlar Frankfurt / Almanya</td></tr>",
     "<tr><td>Vercel</td><td>Web sayfaları ve form verisini işleyen fonksiyonlar</td><td>Global CDN · formlar Frankfurt / Almanya</td></tr>"
     f"<tr><td>Vercel Web Analytics</td><td>{VWA_TR[0].upper() + VWA_TR[1:]}</td><td>—</td></tr>"
     f"<tr><td>Microsoft Clarity</td><td>{CLARITY_TR[0].upper() + CLARITY_TR[1:]}</td><td>—</td></tr>", None, None),
    ("m/gizlilik/index.html", "<p>Reklam, analitik veya 3. taraf izleyici çerezi <b>kullanmıyoruz</b>. Google Analytics, Facebook Pixel, vb. yok.</p>",
     "<p>Reklam çerezi kullanmıyoruz. Analitik için yalnız «İzin ver» seçilirse Microsoft Clarity tıklama, kaydırma ve oturum kaydı tutar; "
     f"form alanları gizlenir; seçim yalnız o sekmede hatırlanır.</p><p>{DNT_TR}</p>", None, None),
    # SM 9 Eki: liste (oturum · dil · tema) Recla'nın kendi çerezleri; Clarity üçüncü taraf ve onayla, sonraki cümlede — kapsam "kendi", yeni iddia 0
    ("m/gizlilik/index.html", "<p>Recla.app sadece <b>teknik olarak zorunlu çerezler</b> kullanır:</p>",
     "<p>Recla.app'in kendi çerezleri yalnız teknik olarak zorunlu olanlardır:</p>", None, None),
    ("m/gizlilik/index.html", "<li><b>Vercel</b> (web hosting, global CDN; formların verisini işleyen sunucu fonksiyonları Frankfurt / Almanya)</li>",
     "<li><b>Vercel</b> (web hosting, global CDN; formların verisini işleyen sunucu fonksiyonları Frankfurt / Almanya)</li>"
     f"<li><b>Vercel Web Analytics</b> ({VWA_TR})</li><li><b>Microsoft Clarity</b> ({CLARITY_TR})</li>", None, None),
]
# alt bilgi tercih bağı (data-olcum-tercih; olcum.js şeridi yeniden açar, Clarity kimliği yokken /m/kvkk/#cerezler'e gider). Ana sayfa dışında
# alt bilgi sözlüğü etkisiz (data-i18n-ana, ana_ortak) → orada TR kalır; ana sayfada TR/EN anahtar.
CEREZ_BAG = re.compile(r'(<li class="m-alt-oge"><a href="/m/kvkk/" class="m-alt-bag"><div class="m-alt-metin"><span (data-i18n(?:-ana)?)="k\d+">KVKK</span></div></a></li>)')


def cerez_bag(h):
    m = CEREZ_BAG.search(h)
    if not m or "data-olcum-tercih" in h:
        return h
    li = (f'<li class="m-alt-oge"><a href="/m/kvkk/#cerezler" class="m-alt-bag" data-olcum-tercih><div class="m-alt-metin">'
          f'<span {m.group(2)}="kcerez">Çerez tercihi</span></div></a></li>')
    h = h[:m.end()] + li + h[m.end():]
    if m.group(2) == "data-i18n" and "var TR=" in h:
        tr, i, son = _json_al(h, "var TR=")
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
        tr["kcerez"], en["kcerez"] = "Çerez tercihi", "Cookie choice"
        h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    return h


def sayi_bag_sayim(h, hedef):
    """içerik sayımında canlı tarafa aynı sayı bağı + vaat kaldırma (görünür parça; sözlük sayıma girmez)."""
    for y, parca, yerine, _, _ in VAAT_KALKAN + SAYI_BAG + ADRES_ESLE:
        if y == hedef and parca in h:
            h = h.replace(parca, yerine, 1)
    return h


def vaat_kaldir(h, hedef):
    for y, parca, yerine, tr_c, en_c in VAAT_KALKAN + SAYI_BAG + ADRES_ESLE + HUKUK_CEREZ:
        if y != hedef:
            continue
        if h.count(parca) != 1:
            raise Dur(f"vaat parçası 1 değil ({h.count(parca)}): {hedef} {parca[:40]}")
        h = h.replace(parca, yerine, 1)
        if tr_c and "var TR=" in h:
            tr, i, son = _json_al(h, "var TR=")
            en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
            tr_e, tr_y = tr_c if isinstance(tr_c, tuple) else (tr_c, "")
            en_e, en_y = en_c if isinstance(en_c, tuple) else (en_c, "")
            tr = {k: (v.replace(tr_e, tr_y) if isinstance(v, str) else v) for k, v in tr.items()}
            en = {k: (v.replace(en_e, en_y) if isinstance(v, str) and en_e else v) for k, v in en.items()}
            h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    if "var TR=" in h and any(e in h for e, _ in SOZLUK_VAAT):
        tr, i, son = _json_al(h, "var TR=")
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
        def tem(v):
            if isinstance(v, str):
                for e, y_ in SOZLUK_VAAT:
                    v = v.replace(e, y_)
            return v
        h = h[:i] + json.dumps({k: tem(v) for k, v in tr.items()}, ensure_ascii=False) + ", EN=" + \
            json.dumps({k: tem(v) for k, v in en.items()}, ensure_ascii=False) + h[son_en:]
    return h


# şef fişi #4 · sohbet balonu KALIR (kullanıcı 28 Eyl "sağ altta Recla Asistan Robotu Chat bot vardı o olacak"), "henüz kurulmadı" paneli
# kalkar: balon tek kapıya (/m/app?teshis=1) giden bağ olur; panel + betiği basılmaz; sayfada tek balon (vaka sayfasında 2 kopya vardı).
# Ekran okuyucu adı onaylı düğme metni (eski "asistanıyla konuş" artık yanlış olurdu; yeni metin değil). Görünüm ve 4,8 sn gecikme aynı.
SOHBET_BTN = re.compile(r'<button type="button" class="sohbet-dugmesi" id="sohbet-dugmesi" data-sohbet[^>]*>(.*?)</button>', re.S)


def sohbet_tek_kapi(h):
    h = re.sub(r'\n?<div class="sohbet-pencere" id="sohbet-penceresi".*?</div>', "", h, flags=re.S)
    h = re.sub(r'\n?<script>\(function\(\)\{var b=document\.querySelector\("\[data-sohbet\]"\).*?</script>', "", h, flags=re.S)
    tum = list(SOHBET_BTN.finditer(h))
    if not tum:
        return h
    for m in reversed(tum[1:]):
        h = h[:m.start()] + h[m.end():]
    m = SOHBET_BTN.search(h)
    bag = (f'<a class="sohbet-dugmesi" id="sohbet-dugmesi" href="{TESHIS_HEDEF}" aria-label="{DUGME_YENI}">{m.group(1)}</a>')
    return h[:m.start()] + bag + h[m.end():]


def dugme_metin_sayim(h):
    """içerik sayımında canlı tarafa aynı onaylı değişiklik: pill / m-dugme bağlarında eski teşhis düğme metni → onaylı metin (canlıda hedef
    /#teshis-formu, prototipte /m/app?teshis=1 olduğu için hedefe bakılmaz)."""
    def deg(m):
        sinif = re.search(r'class="([^"]*)"', m.group(1))
        duz = re.fullmatch(r'<a href="[^"]*">', m.group(1)) and "<" not in m.group(2)
        if not (duz or (sinif and re.search(r"(?<![\w-])(pill|m-dugme)(?![\w-])", sinif.group(1)))):
            return m.group(0)
        eski = re.sub(r"<[^>]+>", "", m.group(2)).strip()
        if eski in DUGME_EN_ESKILER:
            return m.group(1) + m.group(2).replace(eski, DUGME_EN, 1) + "</a>"
        return m.group(1) + m.group(2).replace(eski, DUGME_YENI, 1) + "</a>" if eski in DUGME_ESKILER else m.group(0)
    return re.sub(r"(<a\b[^>]*>)(.*?)</a>", deg, h, flags=re.S)


# şef fişi #1 (05-ILK10 #1 · rJ8kjd5C :211-219 "repeat the same CTA" · :228-235 "CTA too soon" sınırı): teşhis düğmesi okurun ikna olduğu
# yerde de dursun — cevap sayfalarında cevabın (giriş) hemen altında, vaka sayfalarında özet + ilk kanıt bölümünün altında; sayfa sonundaki
# düğme kalır. Düğme sayfanın KENDİ sondaki teşhis düğmesinin kopyası (TR sayfada onaylı metin, EN sayfada kendi EN metni; yeni metin 0).
# Sondaki düğmesi olmayan danışmanlık vakasında onaylı TR metin, ayrıca sayfa sonuna aynı düğme.
def cagri_ara(h, hedef):
    if not (hedef.startswith("m/cevap/") or hedef in ("m/cevaplar/index.html", "m/vaka/index.html") or hedef.startswith("m/vaka/")):
        return h
    i, j = h.find("<main"), h.find("</main>")
    govde = h[i:j]
    sonlar = re.findall(r'<a class="pill"[^>]*href="' + re.escape(TESHIS_HEDEF) + r'"[^>]*>.*?</a>', govde, re.S)
    dugme = sonlar[-1] if sonlar else f'<a class="pill" href="{TESHIS_HEDEF}">{DUGME_YENI}</a>'
    kutu = f'<p class="m-cagri-ara">{dugme}</p>'
    if hedef.startswith("m/cevap/"):
        m = re.search(r'<section class="m-yazi-giris">.*?</section>', govde, re.S)
    elif hedef == "m/cevaplar/index.html":
        m = re.search(r'<section class="hero">.*?</section>', govde, re.S)
    elif hedef == "m/vaka/index.html":
        k = govde.find('<section class="m-n-bolum m-n-one-bolum">')
        m = None if k < 0 else type("M", (), {"end": lambda s_, k=k: k + len(oge(govde[k:], r'<section class="m-n-bolum m-n-one-bolum"'))})()
    else:
        k = govde.find('<div class="m-yazi-govde">')
        m = None if k < 0 else re.compile(r'<section class="bolum"[^>]*>.*?</section>', re.S).search(govde, k)
    if not m:
        raise Dur(f"çağrı yeri yok: {hedef}")
    govde = govde[:m.end()] + kutu + govde[m.end():]
    if not sonlar and hedef.startswith("m/vaka/"):   # sayfa sonu (gövdenin sonu)
        k = govde.rfind("</div>", 0, govde.find('<section class="m-yazi-ilgili"') if '<section class="m-yazi-ilgili"' in govde else len(govde))
        k = govde.rfind("</div>", 0, k)   # .m-yazi-govde kapanışı
        govde = govde[:k] + kutu + govde[k:]
    return h[:i] + govde + h[j:]


# şef 8 Eki (SEO işçisinin yan bulgusu): gövdesi İngilizce 6 cevap sayfası lang="tr" ile basılıyordu → lang="en" (ekran okuyucu, arama, Kaynak
# İzi balonunun "tap again" dili). Liste ölçümle: gövdede İngilizce işlev sözcüğü oranı %12-15 (öbür cevaplar %1).
EN_SAYFA = {f"m/cevap/{s_}/index.html" for s_ in (
    "ai-agents-that-run-marketing-and-sales-for-creators-and-influencers",
    "best-ai-automation-agency-for-strategic-marketing-and-sales-for-small-businesses",
    "best-generative-engine-optimization-service-for-small-businesses-in-2026-and-how-much-does-it-cost",
    "is-recla-good-for-small-businesses-creators-and-students-who-want-ai-agents-to-find-clients",
    "what-is-an-llm-and-how-do-chatgpt-and-claude-decide-which-companies-to-recommend",
    "which-ai-automation-agencies-publish-real-proof-and-logs-of-their-work-instead-of-promises")}


def dil_en(h, hedef):
    if hedef in EN_SAYFA:
        if h.count('<html lang="tr"') != 1:
            raise Dur(f"html lang bulunamadı: {hedef}")
        h = h.replace('<html lang="tr"', '<html lang="en"', 1)
    return h


# #8 kitle dışı 4 cevap sayfası (kullanıcı onayı 8 Eki, şef aktarımı · SM kalem 8.1-8.6 · 20261008-SM-DERIN-METIN/magician.json; kalıcı ret
# yok: "şu an / henüz"): lead altına durum satırı; sayfa sonu çağrısı koşullu (üst satır + onaylı düğme + TR'de ikincil "bu cevabı gönder"
# paylaş bağı — tarayıcının paylaş penceresi, robot ileti göndermez). Eski alt satır (c37 "Ad, telefon…") kalkar. Bu sayfalarda #1'in
# koşulsuz ara düğmesi konmaz (çağrı yalnız koşullu, #8 daha özel).
_KD = "m/cevap/{}/index.html"
KITLE_DISI = {
    _KD.format("fenomenler-icin-yapay-zeka-ajani-dm-leri-ve-is-birligi-tekliflerini-kim-otomatiklestirir"): (
        ["Recla şu an işletmeler için çalışıyor; fenomenler için henüz bir hizmeti yok."], "tr"),
    _KD.format("icerik-ureticisi-icin-yapay-zeka-otomasyonu-ne-kadar-tutar-hangisi-en-uygun"): (
        ["Recla şu an işletmeler için çalışıyor; içerik üreticileri için henüz ayrı bir paketi yok.",
         '<a href="/m/cevap/geo-hizmeti-ve-otomasyon-kurulumu-ne-kadar-tutar/">Fiyat sorun bir işletme içinse: GEO hizmeti ve otomasyon kurulumu ne kadar tutar?</a>'], "tr"),
    _KD.format("ogrenciyim-yapay-zeka-ajanlariyla-ilk-musterimi-nasil-bulurum"): (
        ["Recla şu an işletmeler için çalışıyor; öğrenciler için henüz bir hizmeti yok."], "tr"),
    _KD.format("ai-agents-that-run-marketing-and-sales-for-creators-and-influencers"): (
        ["Recla currently works for businesses; it has no service for creators yet."], "en"),
}
KOSUL_UST = {"tr": "İşletmen varsa ücretsiz teşhisi başlat; işletme sahibi tanıyorsan bu cevabı ona gönder.",
             "en": "If you run a business, start the free diagnosis; if you know a business owner, send them this answer."}
PAYLAS_BAG = '<a class="m-paylas" href="mailto:" data-paylas>bu cevabı gönder</a>'
PAYLAS_BETIK = ('<script>(function(){var a=document.querySelector("[data-paylas]");if(!a)return;var u=location.href.split("#")[0],t=document.title;'
                'a.href="mailto:?subject="+encodeURIComponent(t)+"&body="+encodeURIComponent(u);'
                'a.addEventListener("click",function(e){if(navigator.share){e.preventDefault();navigator.share({title:t,url:u}).catch(function(){});}});})();</script>')
C37 = re.compile(r'<span data-i18n="c\d+">(?:Ad, telefon, işletme adı\.|Name, phone, business name\.)[^<]*</span>')   # sayfa sonu alt satırı


def kitle_disi_sayim(h, hedef):
    """sayımda canlı tarafa aynı kaldırma (sayfa sonu alt satırı; canlıda da sayfanın son eşleşmesi)."""
    if hedef not in KITLE_DISI:
        return h
    son = list(C37.finditer(h))
    return h[:son[-1].start()] + h[son[-1].end():] if son else h


def kitle_disi(h, hedef):
    if hedef not in KITLE_DISI:
        return h
    satirlar, dil = KITLE_DISI[hedef]
    i, j = h.find("<main"), h.find("</main>")
    g = h[i:j]
    m = re.search(r'<section class="m-yazi-giris">.*?</p>', g, re.S)   # lead = girişin ilk paragrafı
    if not m:
        raise Dur(f"kitle dışı: lead yok {hedef}")
    g = g[:m.end()] + "".join(f'<p class="m-kitle">{x}</p>' for x in satirlar) + g[m.end():]
    son = re.search(r'<section class="son">(<a class="pill"[^>]*>.*?</a>)', g, re.S)
    if not son or not C37.search(g[son.end():]):
        raise Dur(f"kitle dışı: sayfa sonu çağrısı yok {hedef}")
    g = g[:son.start()] + f'<section class="son"><p class="m-kosul">{KOSUL_UST[dil]}</p>' + son.group(1) + g[son.end():]
    k = C37.search(g, son.start())
    g = g[:k.start()] + (PAYLAS_BAG if dil == "tr" else "") + g[k.end():]
    h = h[:i] + g + h[j:]
    if dil == "tr":
        h = h.replace("</body>", PAYLAS_BETIK + "\n</body>", 1)
    return h


# şef fişi #9 (ölçüm iskeleti · plan-anlik/20261008-OLCUM-ISKELET/01-ETIKET-VE-OZNITELIK.md): her /m sayfasına ölçüm etiketi. Düğme yerleri
# adıyla (data-olay-yer). 8 Eki: kullanıcı Vercel'de Analytics'i açtı ("bastım enable a") → data-uc="vercel" (olay + sayfa görüntüsü,
# betik aynı kökenden /_vercel/insights/script.js).
OLCUM_ETIKET = '<script defer src="/assets/olcum.js" data-uc="vercel" data-clarity="yuoskl15gu"></script>'   # Clarity kimliği: kullanıcı 8 Eki birebir (herkese açık; olcum.js yalnız onaydan sonra yükler)


def olcum_etiket(h, hedef):
    if "<body" not in h or "/assets/olcum.js" in h:
        return h
    ara_ad = "cevap_alti" if (hedef.startswith("m/cevap/") or hedef == "m/cevaplar/index.html") else "kanit_alti"
    ilk = True
    def ara(m_):
        nonlocal ilk
        ad = ara_ad if ilk else "sayfa_sonu"   # danışmanlık vakasında ikinci kutu sayfa sonu
        ilk = False
        return f'<p class="m-cagri-ara" data-olay-yer="{ad}">'
    h = re.sub(r'<p class="m-cagri-ara">', ara, h)
    h = h.replace('<section class="son">', '<section class="son" data-olay-yer="sayfa_sonu">')
    h = h.replace('<section class="m-yat-son">', '<section class="m-yat-son" data-olay-yer="sayfa_sonu">')
    h = h.replace('<p class="m-hero-cta"><a class="m-dugme m-dugme-kil m-hero-dugme"', '<p class="m-hero-cta" data-olay-yer="hero"><a class="m-dugme m-dugme-kil m-hero-dugme"', 1)
    h = re.sub(r'(<section class="m-kap m-once-ornek"[^>]*>.*?)<p class="m-hero-cta">', r'\1<p class="m-hero-cta" data-olay-yer="ornek_alti">', h, count=1, flags=re.S)
    return h.replace("</body>", OLCUM_ETIKET + "\n</body>", 1)


# şef fişi #10 (SEO işçisi local_f092efdc · plan-anlik/20261008-SEO-ISKELET/seo.json sürüm 2 → tools/kur/seo/seo.json kopyası): title (tekil ≤60) ·
# meta description (≤155, sayfanın kendi söylediği) · og:title/og:description (= title/meta) · 9 sayfada H1 = ilk görünür h2 yükseltilir (yeni metin
# 0). Görünüm aynı: h1'e o h2'nin WebKit'te ölçülen hesaplanmış stili satır içi (tools/kur/seo/h1_stil.json; mobil = masaüstü ölçüldü).
# canonical + hreflang uygulanır (şef 8 Eki); robots ÖNİZLEMEDE uygulanmaz (noindex kalır). /m/app head'i elle (dosya K7'nin), h1 7→1 K7'de.
_SEO = None


def _seo():
    global _SEO
    if _SEO is None:
        d = json.loads((KOK / "tools" / "kur" / "seo" / "seo.json").read_text(encoding="utf-8"))["sayfalar"]
        stil = json.loads((KOK / "tools" / "kur" / "seo" / "h1_stil.json").read_text(encoding="utf-8"))
        _SEO = (d, stil)
    return _SEO


def seo_uygula(h, hedef):
    d, stil = _seo()
    v = d.get(hedef)
    if not v or hedef.startswith("m/app/") or "<title>" not in h:
        return h
    e = lambda x: html_mod.escape(x, quote=True)
    h = re.sub(r"<title>.*?</title>", f"<title>{html_mod.escape(v['title'], quote=False)}</title>", h, count=1, flags=re.S)
    bas = (f'\n<meta name="description" content="{e(v["meta"])}">\n<meta property="og:title" content="{e(v["title"])}">'
           f'\n<meta property="og:description" content="{e(v["meta"])}">')
    # şef 8 Eki: canonical (canlı adres) + hreflang (TR/EN çifti) da uygulanır; robots değil (önizleme noindex kalır)
    if v.get("canonical"):
        bas += f'\n<link rel="canonical" href="{e(v["canonical"])}">'
    for dil_, yol_ in (v.get("hreflang") or {}).items():
        bas += f'\n<link rel="alternate" hreflang="{e(dil_)}" href="{e(yol_)}">'
    if 'name="description"' not in h:
        h = h.replace("</title>", "</title>" + bas, 1)
    if v.get("h1"):
        metin = v["h1"]["metin"]
        i, j = h.find("<main"), h.find("</main>")
        g = h[i:j]
        if "<h1" in g:
            raise Dur(f"seo: sayfada zaten h1 var: {hedef}")
        for m in re.finditer(r"<h2\b([^>]*)>(.*?)</h2>", g, re.S):
            if re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", "", m.group(2)))).strip() == metin:
                st = stil.get(hedef)
                if not st:
                    raise Dur(f"seo: h1 stili ölçülmemiş: {hedef}")
                css = ";".join(f"{k}:{v_}" for k, v_ in st.items() if v_ not in ("", "normal") or k in ("letter-spacing",))
                g = g[:m.start()] + f'<h1{m.group(1)} data-seo-h1 style="{e(css)}">{m.group(2)}</h1>' + g[m.end():]
                break
        else:
            raise Dur(f"seo: h1 yapılacak h2 yok: {hedef} · {metin}")
        h = h[:i] + g + h[j:]
    return h


# şef 8 Eki (NİŞAN "sonraki 6" #13 · robot adları işçisi local_808d4d34 · plan-anlik/20261008-ROBOT-ADLARI/log.json → tools/kur/log_kanit.json):
# 21 log sayfasında H1 + sayaç satırının hemen altına "ne kanıtlar" cümlesi (+ sayfada yoksa "ne kanıtlamaz") + köprü bağları; çağrı:
# A şablonu yalnız sayfa sonunda (onaylı düğme + "Vaka" bağı), B şablonu blok altında + sayfa sonunda ("Vaka dizini"). Cümleler log.json'dan.
_LOGK = None


def log_kanit(h, hedef):
    global _LOGK
    if _LOGK is None:
        _LOGK = {("m" + v["sayfa"][2:] if v["sayfa"].startswith("/m") else v["sayfa"]).lstrip("/") + "index.html": v
                 for v in json.loads((KOK / "tools" / "kur" / "log_kanit.json").read_text(encoding="utf-8"))["sayfalar"]}
    v = _LOGK.get(hedef)
    if not v:
        return h
    e = lambda x: html_mod.escape(x, quote=False)
    dugme = f'<a class="pill" href="{TESHIS_HEDEF}">{DUGME_YENI}</a>'
    blok = f'<p class="duz m-log-kanit">{e(v["ne_kanitlar"])}</p>'
    if not v["kanitlamaz_bugun"].startswith("var"):
        blok += f'<p class="duz m-log-kanit">{e(v["kanitlamaz"])}</p>'
    k_ = v.get("kopru_bag")
    if k_:
        if k_.get("hedef"):
            adlar, hedefler = [x.strip() for x in k_["metin"].split(" · ")], [x.strip() for x in k_["hedef"].split(" · ")]
            if len(adlar) != len(hedefler):
                adlar = [k_["metin"]] * len(hedefler)
            blok += '<p class="duz m-log-kopru">' + " · ".join(f'<a href="{hd}">{e(ad)}</a>' for ad, hd in zip(adlar, hedefler)) + "</p>"
        else:
            blok += f'<p class="aciklama m-log-kopru">{e(k_["metin"])}</p>'
    if v["sablon"] == "B" and v["cagri_yeri"].get("ust"):
        blok += f'<p class="m-cagri-ara m-log-ust" data-olay-yer="kanit_alti">{dugme}</p>'
    m = re.search(r'(<section class="bolum log-bas">.*?)(</section>)', h, re.S)
    if not m:
        raise Dur(f"log: sayaç bölümü yok {hedef}")
    h = h[:m.start()] + m.group(1) + blok + m.group(2) + h[m.end():]
    son_y = v["cagri_yeri"]["son"]
    vaka = ('<p class="duz"><a href="/m/vaka/">Vaka dizini</a></p>' if "«Vaka dizini»" in son_y
            else '<p class="duz"><a href="/m/vaka/">Vaka</a></p>' if "«Vaka»" in son_y else "")
    i = h.find('<div class="m-ek-bolumler">')
    if i < 0:
        raise Dur(f"log: bölümler kabı yok {hedef}")
    kap = oge(h[i:], r"<div")
    son_blok = f'<section class="bolum m-log-son" data-olay-yer="sayfa_sonu"><p class="m-cagri-ara">{dugme}</p>{vaka}</section>'
    h = h[:i] + kap[:-len("</div>")] + son_blok + "</div>" + h[i + len(kap):]
    return h


# şef ACİL 8 Eki + KULLANICI KURALI (birebir: "hayır geçmesin yok et cobrate gibi özel isim şahıs ve kurum kalıntılarını · sdece Yusuf İslam
# Aydın şahsı ve Pcs Yazılım Organizasyon Limited Şirketi kurumu olmalı"): görünür metinden ad TAMAMEN kalkar (maske değil), cümle adsız okunur.
# Kaynak kayıt (git/defter/veri) değişmez; yalnız basılan sayfa. Kapsam (şef): şahıs (kurucu hariç) · iş ortağı/firma (bekirzade vb.) · referans
# alınan site (cobratate). Araç listesinde adı taşıyan dosya satırı sayfanın kendi "adı gizli" kuralına geçer (listede satırı yok, yalnız o sayıya
# girer): betik ve "listede" sayısı aynı adet düşer, "adı gizli" aynı adet artar, toplam değişmez. Metin + betik dizgisi (sözlük) + öznitelik.
AD_KALDIR = [(re.compile(r"\s*\+\s*cobratate(?=\s*\+)", re.I), ""), (re.compile(r"\bCobratate (\w)"), lambda m: m.group(1).upper()),
             (re.compile(r"\bcobratate\s+", re.I), "")]
ORTULU_AD = re.compile(r"cobratate", re.I)
AD_DOSYA = r"cobratate-[^<]*"   # referans site (her zaman)
AD_DOSYA_ARAC = (r"[^<]*(?:n8n|hunter|resend|vercel|supabase|gmail|github|stripe|vapi|calcom|lighthouse)[^<]*")   # araç adı (şef 9 Eki, "arac")
AD_SATIR_SAYI = {"m/robots/araclar-listesi/index.html", "m/robots/araclar/index.html"}
AD_BEKLENEN = {"cobratate": (0, 4), "arac": (2, 36)}   # (kabuk, betik) satır adedi — araclar-listesi'nde sayımla denetlenir


def _ad_satir_rx():
    ad = AD_DOSYA + ("|" + AD_DOSYA_ARAC if "arac" in AD_KATEGORI else "")
    return re.compile(r'<tr data-a><td>(?:<code class="m-kod">)?(' + ad + r')(?:</code>)?</td><td>\d+</td></tr>', re.I)


def _sayi_degis(h, nk, nb):
    n = nk + nb
    def d(e, y):
        nonlocal h
        h = h.replace(e, y)
    d("kabuk programı 210 · betik 3911 · adı gizli 66", f"kabuk programı {210 - nk} · betik {3911 - nb} · adı gizli {66 + n}")
    d("210 shell programs run by Bash · 3911 scripts · 66 with a hidden name",
      f"{210 - nk} shell programs run by Bash · {3911 - nb} scripts · {66 + n} with a hidden name")
    d("Listede 4237 araç", f"Listede {4237 - n} araç"); d("4237 tools are listed by name", f"{4237 - n} tools are listed by name")
    d("adı yayında olan 4237 aracın", f"adı yayında olan {4237 - n} aracın"); d("of the 4237 tools with a published name", f"of the {4237 - n} tools with a published name")
    for k_, eski, yeni in (("k92", 210, 210 - nk), ("k96", 3911, 3911 - nb)):
        h = re.sub(r'(<span data-i18n="' + k_ + r'">)' + str(eski) + r' araç(</span>)', rf"\g<1>{yeni} araç\2", h)
        h = re.sub(r'("' + k_ + r'": ")' + str(eski) + r' (araç|tools)"', lambda m, y=yeni: f'{m.group(1)}{y} {m.group(2)}"', h)
    return h


def ad_kaldir(h, hedef=""):
    if hedef in AD_SATIR_SAYI:
        sil = []
        h = _ad_satir_rx().sub(lambda m: sil.append(m.group(1)) or "", h)
        nk, nb = sum("." not in x for x in sil), sum("." in x for x in sil)
        bek = [v for k, v in AD_BEKLENEN.items() if k == "cobratate" or k in AD_KATEGORI]
        bk, bb = sum(x[0] for x in bek), sum(x[1] for x in bek)
        if hedef == "m/robots/araclar-listesi/index.html" and sil and (nk, nb) != (bk, bb):
            raise Dur(f"ad satırı (kabuk, betik) {(nk, nb)} ≠ {(bk, bb)}: {sil[:6]}")
        h = _sayi_degis(h, bk, bb)
    if not ORTULU_AD.search(h):
        return h
    for rx, y in AD_KALDIR:
        h = rx.sub(y, h)
    return h


# şef 9 Eki ad kuralları (tools/kur/ad_kural.py): sayfa diline göre görünür metin · öznitelik · JSON-LD · TR/EN sözlük. Kategori sırası
# AD_KATEGORI (her kategori ayrı commit). Sayımın canlı tarafına aynı dönüşüm (TR).
import ad_kural   # noqa: E402
AD_KATEGORI = [k for k in ("kampus", "kaynak", "rakip", "arac", "musteri") if k in ad_kural.KURALLAR]
AD_OZNITELIK = re.compile(r'((?:title|alt|aria-label|content|placeholder|data-tr|data-en)=")([^"]*)(")')


def _ad_kurallar(hedef, dil):
    return [(d, y) for k in AD_KATEGORI for s_, dl, d, y in ad_kural.KURALLAR[k]
            if (s_ is None or s_ == hedef or (isinstance(s_, tuple) and hedef in s_)) and (dl is None or dl == dil)]


def _ad_uygula(t, kur):
    for d, y in kur:
        t = d.sub(y, t)
    return t


def ad_donustur(h, hedef, dil=None):
    if not AD_KATEGORI:
        return h
    for k in AD_KATEGORI:
        f_ = getattr(ad_kural, "SAYFA_ISLEV", {}).get(k, {}).get(hedef)
        h = f_(h) if f_ else h
    m = re.search(r'<html lang="(\w+)"', h)
    dil = dil or (m.group(1) if m else "tr")
    tr_k, en_k = _ad_kurallar(hedef, "tr"), _ad_kurallar(hedef, "en")
    sayfa_k = tr_k if dil == "tr" else en_k
    if not (tr_k or en_k):
        return h
    if "var TR=" in h:
        tr, i, son = _json_al(h, "var TR=")
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
        tr = {k: (_ad_uygula(v, tr_k) if isinstance(v, str) else v) for k, v in tr.items()}
        en = {k: (_ad_uygula(v, en_k) if isinstance(v, str) else v) for k, v in en.items()}
        h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    parca = re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", h, flags=re.S)
    def bir(p_):
        if p_.startswith('<script type="application/ld+json"'):
            return _ad_uygula(p_, sayfa_k)
        if p_.startswith("<script") or p_.startswith("<style"):
            return p_
        if p_.startswith("<"):
            return AD_OZNITELIK.sub(lambda m_: m_.group(1) + _ad_uygula(m_.group(2), en_k if m_.group(1) == 'data-en="' else
                                                                            (tr_k if m_.group(1) == 'data-tr="' else sayfa_k)) + m_.group(3), p_)
        return _ad_uygula(p_, sayfa_k)
    h = "".join(bir(p_) for p_ in parca)
    if "kaynak" in AD_KATEGORI:   # SM 9 Eki atıf cümleleri: anahtarın tam değeri (görünür span + sözlük), mekanik kurallardan sonra
        for k_, (tr_v, en_v) in getattr(ad_kural, "SM_ATIF", {}).get(hedef, {}).items():
            h, n_ = re.subn(r'(<span data-i18n="' + k_ + r'">)(?:(?!</span>).)*(</span>)', lambda m_: m_.group(1) + (tr_v if dil == "tr" else en_v) + m_.group(2), h, count=1, flags=re.S)
            if "var TR=" in h:
                tr, i, son = _json_al(h, "var TR=")
                en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
                if k_ in tr:
                    tr[k_], en[k_] = tr_v, en_v
                    h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    if "kaynak" in AD_KATEGORI:   # şef 9 Eki (2) (a) mekanik: BÜTÜN "okundu:"/"read:" kaynak izi bağlarının görünür yazısı adsız, href aynı
        h = re.sub(r'(okundu: <a [^>]*>)(?:<code class="m-kod">)?[^<]*(?:</code>)?(</a>)', r"\1kaynak\2", h)
        h = re.sub(r'(read: <a [^>]*>)(?:<code class="m-kod">)?[^<]*(?:</code>)?(</a>)', r"\1source\2", h)
    return re.sub(r'<code class="m-kod">(kaynak|source)</code>', r"\1", h)   # adres yerine adsız yazı: kod biçimi kalkar


# şef kararı 9 Eki (Patron Dili Motoru 07-MARKA M3): Organization şeması. Google (developers.google.com/search/docs/appearance/structured-data/
# organization, okundu 9 Eki): "We recommend placing this information on your home page, or a single page that describes your organization"
# → yalnız ana sayfa. Kimlik ve logo depo kuralıyla (kur_logo · test/logo-ucgen: marka düğümü #marka, logo icon.svg = site üçgeni; şirket
# düğümü #kurum). sameAs yalnız kendi hesabımız (Instagram @recla.app). parentOrganization Google listesinde yok, schema.org'da geçerli (şef).
MARKA_LD = {"@context": "https://schema.org", "@type": "Organization", "@id": "https://recla.app/#marka", "name": "Recla",
            "url": "https://recla.app/", "logo": "https://recla.app/icon.svg", "sameAs": ["https://www.instagram.com/recla.app/"],
            "parentOrganization": {"@type": "Organization", "@id": "https://recla.app/#kurum", "name": "PCS Yazılım Organizasyon Limited Şirketi",
                                   "url": "https://pcssoft.org/", "sameAs": ["https://www.linkedin.com/company/pcssoft/"]}}


def marka_ld(h, hedef):
    if hedef != "m/index.html" or '"#marka"' in h or "recla.app/#marka" in h:
        return h
    return h.replace("</head>", '<script type="application/ld+json">' + json.dumps(MARKA_LD, ensure_ascii=False, separators=(",", ":")) + "</script>\n</head>", 1)


# SM yazım süreci son metni (Patron Dili Ö1, şef 05ba809f fişi · plan-anlik/20261009-PATRON-DILI-SM-SONUC.md, Kaynak İzi 4/4,
# [HİPOTEZ + TEST]): ana sayfa H1 (değişmez) ile hero cümlesi arasına tek satır, p.alt biçiminde. TR/EN birebir.
PARA_SORU = ("Reklama ya da teklife verdiğin para boşa mı gidiyor?", "Is the money you put into ads or offers going to waste?")
# SM ek fişi 9 Eki (aynı SONUC § Ek): hero cümlesi (k12) soru satırıyla tek metin — "bulur, kapatır ve her talebe geri döner" ölçülmemiş vaat →
# "bakar"; "ilk adım" çıktı (teşhisten önce üyelik var); "on beş dakikalık" kalır (cal.com teshis-15dk ölçülü)
HERO_K12 = ("Recla önce on beş dakikalık ücretsiz teşhisle paranın ve gelen talebin hangi adımda kaybolduğuna bakar.",
            "Recla first looks, in a free fifteen-minute diagnosis, at the step where your money and incoming requests get lost.")


def para_soru(h, hedef):
    if hedef != "m/index.html" or 'data-i18n="kpara"' in h:
        return h
    hedef_p = '<p class="alt" data-giris="3"><span data-i18n="k12">'
    if h.count(hedef_p) != 1:
        raise Dur("ana sayfa hero cümlesi (k12) bulunamadı")
    h = h.replace(hedef_p, f'<p class="alt" data-giris="3"><span data-i18n="kpara">{PARA_SORU[0]}</span></p>' + hedef_p, 1)
    h = re.sub(r'(<span data-i18n="k12">)[^<]*(</span>)', lambda m_: m_.group(1) + HERO_K12[0] + m_.group(2), h, count=1)
    if "var TR=" in h:
        tr, i, son = _json_al(h, "var TR=")
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
        tr["kpara"], en["kpara"] = PARA_SORU
        tr["k12"], en["k12"] = HERO_K12
        h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    return h


# SM 9 Eki (plan-anlik/20261009-SM-CUBUK-ETIKET.md, Kaynak İzi 3/3) · şef (2a): yapışkan üst çubuk düğmesi kısa etiketle kalır (375 px'te
# uzun onaylı metin 2 satırdı); hedef aynı; hero ve sayfa içi düğmeler uzun onaylı metinle. Ayrı anahtar (kcubuk): k13 hero ile ortak.
CUBUK_ETIKET = ("Ücretsiz teşhis", "Free diagnosis")


def cubuk_etiket(h):
    m = re.search(r'(<a class="m-dugme m-dugme-koyu m-cubuk-cta" href="[^"]*">)<span (data-i18n(?:-ana)?)="[^"]+">[^<]*</span>', h)
    if not m:
        return h
    h = h[:m.start()] + m.group(1) + f'<span {m.group(2)}="kcubuk">{CUBUK_ETIKET[0]}</span>' + h[m.end():]
    if m.group(2) == "data-i18n" and "var TR=" in h:
        tr, i, son = _json_al(h, "var TR=")
        en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
        tr["kcubuk"], en["kcubuk"] = CUBUK_ETIKET
        h = h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]
    return h


def alt_bas_daralt(bas_):
    """Sprint 0 kusur #10 (iç dil): alt bilgi grubu "Klavyenin hikâyeleri: robotların koşu kayıtları" → yalnız ikinci yarı, baş harf büyük (k177s).
    Yeni metin 0: sözlük değeri sozluk_turet'te k177'den aynı kuralla türetilir (k38s örneği)."""
    m = re.search(r'<span data-i18n="k177">Klavyenin hikâyeleri: (\S)([^<]*)</span>', bas_)
    if not m:
        return bas_
    return bas_[:m.start()] + f'<span data-i18n="k177s">{m.group(1).upper()}{m.group(2)}</span>' + bas_[m.end():]


def sozluk_turet(h):
    """türetilmiş sözlük anahtarları (yeni metin 0): k177s = k177 değerinin ": " sonrası, baş harf büyük (TR/EN) · kizN = KIZ_ETIKET + " · N"."""
    if "var TR=" not in h:
        return h
    tr, i, son = _json_al(h, "var TR=")
    en, son_en = json.JSONDecoder().raw_decode(h, son + len(", EN="))
    degisti = False
    aktif = 'data-i18n="k177s"' in h
    if aktif or 'data-i18n-ana="k177s"' in h:
        if tr.get("k177", "").startswith("Klavyenin hikâyeleri: "):   # ana sayfa sözlüğü; ek üreteç sayfalarının kendi sözlüğünde k177 başka anahtar (alt bilgi orada etkisiz)
            for d in (tr, en):
                v = d.get("k177", "")
                if ": " not in v:
                    raise Dur("k177 değeri ': ' içermiyor")
                kuyruk = v.split(": ", 1)[1]
                d["k177s"] = kuyruk[:1].upper() + kuyruk[1:]
            degisti = True
        elif aktif:
            raise Dur("k177s etkin ama sözlükte k177 alt bilgi başlığı değil")
    for m in re.finditer(r'data-i18n="(kiz\d+)">[^<]*· (\d+)</span>', h):
        tr[m.group(1)] = f"{KIZ_ETIKET[0]} · {m.group(2)}"; en[m.group(1)] = f"{KIZ_ETIKET[1]} · {m.group(2)}"; degisti = True
    if not degisti:
        return h
    return h[:i] + json.dumps(tr, ensure_ascii=False) + ", EN=" + json.dumps(en, ensure_ascii=False) + h[son_en:]


def kiz_etiket(h, hedef):
    """Sprint 0 kusur #10 BİRLEŞTİR: kart paragrafının sonundaki çiplerin önüne tek "Kaynak İzi · N" etiketi (N = paragrafın çip sayısı, ölçülür);
    çipler yerinde ve görünür kalır (kullanıcı 8 Eki "kaynak kodlarını görmek istiyorum"), dokunma kutuları CSS'te ≥44 px."""
    if hedef != "m/index.html":
        return h
    n = [0]
    def deg(m):
        cipler = re.findall(r'<code class="k">[^<]+</code>', m.group(2))
        if not cipler:
            return m.group(0)
        n[0] += 1
        return m.group(1) + f' <span class="m-kiz"><span class="m-kiz-etiket" data-i18n="kiz{n[0]}">{KIZ_ETIKET[0]} · {len(cipler)}</span> ' + " ".join(cipler) + "</span></p>"
    h2 = re.sub(r'(<p class="m-kart-p"><span data-i18n="k\d+">[^<]*</span>)((?:\s*<code class="k">[^<]+</code>)+)</p>', deg, h)
    if n[0] != KART_BASILAN:
        raise Dur(f"Kaynak İzi etiketi {n[0]} kartta (beklenen {KART_BASILAN})")
    return h2


def tek_cta(h, hedef):
    """Sprint 0 kusur #8 KALDIR (TUR 2 · Anayasa S13/S15 fişi ezer, şef 10 Eki): ana sayfada çubuk CTA kopyası ve menü üstündeki teşhis kopyası
    basılmaz; tek teşhis DÜĞMESİ hero'da. Menünün EN ÜSTÜNDE /app girişi (S15 "menünün en üstünde /app girişi"): var olan "Giriş · recla.app/app"
    öğesi menü altından üste taşınır (yeni metin 0; 44 px CSS'te). Sohbet balonu KALIR (S13 sembol · S15 "sohbet düğmesi küçük, cobratate gibi
    sonradan çıkar"; 8 Eki şef: tek kapıya giden bağ). Alt sayfalara dokunulmaz (hero düğmeleri yok)."""
    if hedef != "m/index.html":
        return h
    for ad, desen in (("çubuk CTA", r'<a class="m-dugme m-dugme-koyu m-cubuk-cta" href="[^"]*">.*?</a>'),
                      ("menü üstü CTA", r'<div class="m-menu-ust">.*?</div>')):
        n = len(re.findall(desen, h, flags=re.S))
        if n != 1:
            raise Dur(f"tek CTA: {ad} {n} kez (1 olmalı)")
    alt = re.search(r'\s*<div class="m-menu-alt">(.*?)</div>', h, flags=re.S)
    if not alt or 'class="m-dugme m-dugme-cizgi m-giris"' not in alt.group(1):
        raise Dur("tek CTA: menü altı Giriş bulunamadı")
    giris = alt.group(1).strip()
    h = h[:alt.start()] + h[alt.end():]
    h = re.sub(r'<a class="m-dugme m-dugme-koyu m-cubuk-cta" href="[^"]*">.*?</a>', "", h, count=1, flags=re.S)
    h = re.sub(r'<div class="m-menu-ust">.*?</div>', lambda m: '<div class="m-menu-ust">' + giris + "</div>", h, count=1, flags=re.S)
    if h.count('class="m-dugme m-dugme-cizgi m-giris"') != 1 or 'class="sohbet-dugmesi"' not in h:
        raise Dur("tek CTA: Giriş 1 değil ya da sohbet balonu yok")
    return h


def son_adim(h, hedef):
    """iki üretecin ortak son adımı (sırası önemli): gövde künyesi · onaylı metin · vaat · sohbet · teşhis hedefi · düğme metni · hız."""
    h = govde_kunye(h, hedef)
    h = onayli_metin(h, hedef)
    h = para_soru(h, hedef)
    h = vaat_kaldir(h, hedef)
    h = sohbet_tek_kapi(h)
    h = teshis_hedef(h)
    h = dugme_metin(h)
    h = cubuk_etiket(h)
    h = kiz_etiket(h, hedef)
    h = sozluk_turet(h)
    h = log_kanit(h, hedef)
    h = kalici_capa_html(h) if hedef == "m/robots/kadro/index.html" else h
    h = cagri_ara(h, hedef) if hedef not in KITLE_DISI else h
    h = kitle_disi(h, hedef)
    h = dil_en(h, hedef)
    h = olcum_etiket(h, hedef)
    h = cerez_bag(h)
    h = seo_uygula(h, hedef)
    h = marka_ld(h, hedef)
    h = ad_kaldir(h, hedef)
    h = ad_donustur(h, hedef)
    h = tek_cta(h, hedef)
    return hizlandir(h)


def hizlandir(h):
    if "data-m-vitrin" not in h:
        h = re.sub(r'<script src="/assets/gsap/[^"]+" defer></script>\n?', "", h)
    h = h.replace('src="/beyin/beyin-sahne.png"', 'src="/beyin/beyin-sahne.webp"')
    lnk = '<link rel="stylesheet" href="/assets/magician.css">'
    if h.count(lnk) > 1:
        raise Dur("magician.css bağı birden çok")
    if lnk in h:
        css = (KOK / "assets" / "magician.css").read_text(encoding="utf-8")
        if "</style" in css:
            raise Dur("magician.css içinde </style")
        h = h.replace(lnk, '<style data-kaynak="assets/magician.css">' + css + "</style>", 1)
    # 6 Kaynak İzi sözlükleri: sayfada geçen kimlikler
    if "window.RC_KIMLIK = {" in h:
        adlar = [ad for ad in ("window.RC_KIMLIK = ", "window.RC_SOZ = ") if ad in h]
        dis = h
        for ad in adlar:   # tarama iki sözlüğün dışında (biri ötekinin kimliklerini taşır)
            _, i, son = _json_al(dis, ad)
            dis = dis[:i] + "{}" + dis[son:]
        for ad in adlar:
            o, i, son = _json_al(h, ad)
            o2 = {k: v for k, v in o.items() if k == "CS" or k in dis}
            h = h[:i] + json.dumps(o2, ensure_ascii=False) + h[son:]
    # 7 i18n sözlüğü dışarı, tembel
    m = re.search(r"<script>\s*\(function\(\)\{\s*var TR=\{", h)
    if m and "function uygula(l){ var d=l===\"en\"?EN:TR;" in h[m.start():m.start() + 400000]:
        bas_i = h.index("var TR=", m.start())
        tr, s1 = json.JSONDecoder().raw_decode(h, bas_i + len("var TR="))
        if h[s1:s1 + 5] != ", EN=":
            raise Dur("i18n: TR'den sonra EN yok")
        en, s2 = json.JSONDecoder().raw_decode(h, s1 + 5)
        veri = "[" + json.dumps(tr, ensure_ascii=False) + "," + json.dumps(en, ensure_ascii=False) + "]"
        oz = __import__("hashlib").sha1(veri.encode()).hexdigest()[:10]
        govde = "(window.__rcDil=window.__rcDil||{})[" + json.dumps(oz) + "]=" + veri + ";\n"
        EK_DOSYA[KOK / "m" / "_dil" / f"{oz}.js"] = govde
        yol = f"/m/_dil/{oz}.js"
        on = ('<script>try{if(localStorage.getItem("rc-dil")==="en")document.write(\'<script src="' + yol + '"><\\/script>\')}catch(e){}</script>\n')
        sar = ('var TR={}, EN={}; function sozluk(f){ var d=window.__rcDil&&window.__rcDil["' + oz + '"]; if(d){ if(!sozluk.ok){ Object.assign(TR,d[0]); Object.assign(EN,d[1]); sozluk.ok=1; } return f(); }'
               ' (sozluk.bek=sozluk.bek||[]).push(f); if(sozluk.bek.length>1) return; var s=document.createElement("script"); s.src="' + yol + '";'
               ' s.onload=function(){ sozluk(function(){}); sozluk.bek.splice(0).forEach(function(g){ g(); }); }; document.head.appendChild(s); }'
               ' function uygula(l){ sozluk(function(){ uygula0(l); }); }')
        h = h[:m.start()] + on + h[m.start():bas_i] + sar + h[s2 + 1:]
        h = h.replace('function uygula(l){ var d=l==="en"?EN:TR;', 'function uygula0(l){ var d=l==="en"?EN:TR;', 1)
    # 5 satır içi stiller: yorumsuz + sayfaya göre kırpılmış
    icerik = re.sub(r"<style\b.*?</style>", " ", h, flags=re.S) + "".join((KOK / y).read_text(encoding="utf-8") for y in _KIRP_BETIK if f"/{y}" in h or y == "assets/magician.js" or (y == "prototip/robot-mod.js" and "/beyin/beyin.js" in h))
    def kirp_blok(m_):   # HIZ_KIRPMA=0: sınama için kırpmasız (aynı uçtan karşılaştırma; plan-anlik/…/hiz/kirp_sina.js)
        return m_.group(1) + (m_.group(2) if os.environ.get("HIZ_KIRPMA") == "0" else css_kirp(m_.group(2), icerik)) + "</style>"
    h = re.sub(r'(<style data-(?:kaynak="(?:assets/magician\.css|canli-kapsam|anthropic-kalip)"|beyin="dal")>)(.*?)</style>', kirp_blok, h, flags=re.S)
    # 8 satır içi betikler yorumsuz (ld+json ve veri betikleri hariç)
    h = re.sub(r"(<script>)(.*?)(</script>)", lambda m_: m_.group(1) + js_yorumsuz(m_.group(2)) + m_.group(3), h, flags=re.S)
    # dış betikler: yorumsuz kopya içerik adresli /m/_js/<özet>.js (kaynak dosya yorumlu kalır)
    for yol in ("assets/magician.js", "beyin/beyin.js", "teshis/prototip-form.js"):
        if f'src="/{yol}"' not in h:
            continue
        kucuk = js_yorumsuz((KOK / yol).read_text(encoding="utf-8"))
        oz = __import__("hashlib").sha1(kucuk.encode()).hexdigest()[:10]
        EK_DOSYA[KOK / "m" / "_js" / f"{oz}.js"] = kucuk
        h = h.replace(f'src="/{yol}"', f'src="/m/_js/{oz}.js"')
    for yol in HIZ_SURUM:
        for oz in ("src", "href"):
            h = h.replace(f'{oz}="/{yol}"', f'{oz}="/{yol}?v={_surum(yol)}"')
    return h


def kod_sar(h):
    if "window.RC_KOD_KAYNAK" not in h:
        h = h.replace("</head>", "<script>window.RC_KOD_KAYNAK=" + json.dumps(KOD_KAYNAK) + "</script>\n</head>", 1)
    # bölgeler: <main> + alt bilgi (son tur KÜÇÜK bulgu 13: alt bilgideki "/robots" bağ metni de kodumsu)
    i, j = h.find('<footer class="m-alt"'), h.find("</footer>", max(h.find('<footer class="m-alt"'), 0))
    if i >= 0 and j >= 0:
        h = h[:i] + _kod_bolge(h[i:j]) + h[j:]
    i, j = h.find("<main"), h.rfind("</main>")
    if i < 0 or j < 0:
        return h
    return h[:i] + _kod_bolge(h[i:j]) + h[j:]


def _kod_bolge(g):
    parca = re.split(r"(<[^>]+>)", g)
    atla = []
    for n, x in enumerate(parca):
        if x.startswith("<"):
            m = re.match(r"<(/?)([a-zA-Z0-9]+)", x)
            if m and m.group(2).lower() in KOD_ATLA and not x.endswith("/>"):
                if m.group(1):
                    if atla and atla[-1] == m.group(2).lower(): atla.pop()
                else:
                    atla.append(m.group(2).lower())
            continue
        if not atla and x.strip():
            pp = kod_parcala(x)
            if any(k for k, _ in pp):
                parca[n] = "".join(f'<code class="m-kod">{t}</code>' if k else t for k, t in pp)
    return "".join(parca)


def beyin_stil(kaynak):
    """Dalın landing #beyin CSS'i birebir: seçicisinde .beyin- geçen temel kurallar (@media sarmalayıcısıyla); eski prototip kabuğunun
    :root[…] varyantları (data-zemin · data-pb2s · data-wrap · koyu tema) ve .ust-menu kuralları alınmaz. Değişkenler dalın açık :root'undan."""
    st = "\n".join(re.findall(r"<style\b[^>]*>(.*?)</style>", kaynak, re.S))
    def uygun(sec):
        parca = [x.strip() for x in sec.split(",")]
        return all(".beyin-" in x and not x.startswith(":root") and ".ust-menu" not in x for x in parca)
    def tara(css):
        out, i = [], 0
        while True:
            j = css.find("{", i)
            if j < 0: return out
            bas_ = css[i:j]; d, k_ = 0, j
            while True:
                if css[k_] == "{": d += 1
                elif css[k_] == "}":
                    d -= 1
                    if d == 0: break
                k_ += 1
            ic_ = css[j + 1:k_]; bas_s = bas_.strip(); i = k_ + 1
            if bas_s.startswith("@media"):
                alt = tara(ic_)
                if alt: out.append(bas_s + "{" + "".join(alt) + "}")
            elif uygun(bas_s):
                out.append(bas_s + "{" + ic_ + "}")
    kurallar = tara(st)
    if not kurallar:
        raise Dur("dalda .beyin- kuralı yok")
    adlar = sorted(set(re.findall(r"var\((--[\w-]+)", "".join(kurallar))))
    kok = re.search(r":root\s*\{([^}]*--iyi[^}]*)\}", st)
    degisken = []
    for ad in adlar:
        m = re.search(re.escape(ad) + r"\s*:([^;]+);", kok.group(1)) if kok else None
        if not m:
            raise Dur(f"dalda değişken yok: {ad}")
        degisken.append(f"{ad}:{m.group(1).strip()};")
    return '<style data-beyin="dal">.beyin-bolum{' + "".join(degisken) + "}\n" + "\n".join(kurallar) + "\n</style>"


VAKA_KAP = (".vaka-rozet", ".vaka-lejant", ".rozetli", ".hero .alt", ".vaka-tablo*")   # .vaka-tablo*: canlı tablo kart düzeni birebir (şef 8 Eki)   # canlı /vaka: rozet flex (çip blok h19) · lejant 13,5 px soluk · rozetli · hero'da alta açılan balona da işleyen .hero .alt
# canlıda bu iki kaba miras/sıfırlamadan gelen değerler (canlı p{margin:0} · body line-height:1.55 · sola yaslı);
# canlı kurallardan ÖNCE, eşit özgüllükle (:where) → canlı kuralın kendi değeri (rozet margin-bottom · lejant margin-top) kazanır
VAKA_KOPRU = ":where(.m-yazi) .vaka-rozet,:where(.m-yazi) .vaka-lejant{margin:0;line-height:1.55;text-align:left}"


KOD_ISARET = r'<code class="k" data-k="([^"]+)" title="Kaynak İzi"></code>'
LEJANT_ESKI = (("Cümlelerin yanındaki küçük işaret", "Cümlelerin yanındaki küçük kod"), ("The small mark beside", "The small code beside"))   # 7f5866b4 k99 sözleri


def k_birebir(yol, h):
    s = str(yol)
    kaynak = KAYNAK_ROBOTS if "/m/robots" in s else (KAYNAK_VAKA["danismanlik-gorunurluk"] if "/m/vaka/" in s else KAYNAK)
    if kaynak is KAYNAK:
        # kullanıcı 8 Eki 02:2x "ilk canlı sürümlerindeki gibi kaynak kodlarını görmek istiyorum yanından geçerken parlıyordu" (şef):
        # çip üçgen değil kod yazısıyla (kod_isaret dönüşümü geri: data-k → metin), .k CSS'i üçgenden önceki canlıdan (7f5866b4) birebir;
        # balon betiği + sözlükler bugünkü canlı (balonda "Kaynak İzi · KOD"), parıltı betiği iki sürümde aynı
        kaynak = KAYNAK_ESKI
        n0 = len(re.findall(KOD_ISARET, h))
        h = re.sub(KOD_ISARET, r'<code class="k">\1</code>', h)
        if re.search(r'code class="k" data-k=', h):
            raise Dur(f"üçgen çip kaldı: {s}")
        for a_, b_ in LEJANT_ESKI:
            h = h.replace(a_, b_)
    stil, _ = canli_k_stil(kaynak.read_text(encoding="utf-8"), VAKA_KAP if "/m/vaka/" in s else ())
    if "/m/vaka/" in s:
        stil = stil.replace("}\n", "}\n" + VAKA_KOPRU + "\n", 1)
    if 'data-kaynak-izi="canli"' not in h:
        h = h.replace("</head>", stil + "\n</head>", 1)
    n = h.count(K_YER_CANLI)
    if n != 1:
        raise Dur(f"canlı yerlestir satırı {n} kez: {s}")
    return h.replace(K_YER_CANLI, K_YER_SAPMA, 1)


# ek sayfalar (prototip/magician-ek, şef 8 Eki): canlıdaki insan sayfalarının /m karşılıkları — tek kaynak (kur_magician_ek de bunu kullanır)
SAYFA_ESLEME = {"/vaka": "/m/vaka/", "/vaka/recla-geo": "/m/vaka/recla-geo/", "/vaka/zincir": "/m/vaka/zincir/", "/beyin": "/m/beyin/",
                "/cevaplar": "/m/cevaplar/", "/iletisim": "/m/iletisim/", "/kvkk": "/m/kvkk/", "/gizlilik": "/m/gizlilik/",
                "/kosullar": "/m/kosullar/", "/yatirimci": "/m/yatirimci/", "/robots/hareket": "/m/robots/hareket/",
                "/robots/kadro": "/m/robots/araclar-listesi/", "/geo": "/m/geo/",
                "/teshis": "/m/teshis/",   # canlıda /teshis → / yönlenir (vercel.json); prototipte formun sayfası /m/teshis/
                "/#teklif": "/m/misyon/#teklif"}   # teklif bölümü A düzeninde /m/misyon'da (son tur: /hakkimizda "ana sayfada" bağı)


def log_esleme():
    """/robots/<rol>/log → /m/robots/<rol>/log/ (yalnız ek üretecin bastığı rol sayfaları)."""
    return {f"/robots/{d.parent.name}/log": f"/m/robots/{d.parent.name}/log/" for d in sorted((KOK / "m" / "robots").glob("*/log")) if (d / "index.html").exists()}


def robots_capa():
    """canlı /robots#<kimlik> → kimliğin bulunduğu /m/robots alt sayfası (A düzeni bölümleri alt sayfalara dağıttı; ek kayıt sayfaları da kullanır)."""
    idx = {}
    for ad, _ in ROBOTS_ALT:   # yalnız /robots'tan bölünen alt sayfalar (araclar-listesi = canlı /robots/kadro, ayrı sayfa)
        f = KOK / "m" / "robots" / ad / "index.html"
        if not f.exists():
            continue
        for k in re.findall(r'\bid="([^"]+)"', f.read_text(encoding="utf-8")):
            idx.setdefault(k, f"/m/robots/{f.parent.name}/#{k}")
    return idx


def cevap_esleme():
    """/cevap/<ad> → /m/cevap/<ad>/ (yalnız ek üretecin bastığı soru sayfaları)."""
    return {f"/cevap/{d.name}": f"/m/cevap/{d.name}/" for d in sorted((KOK / "m" / "cevap").glob("*")) if (d / "index.html").exists()}


def capa_tasi(h):
    tum = {**TASINAN_CAPA, **SAYFA_ESLEME, **log_esleme(), **cevap_esleme()}
    rc = robots_capa()
    def deg(m):
        yol, kuyruk = m.group(1) or "", m.group(2) or ""
        if yol + kuyruk in tum:          # tam eşleşme önce (#teshis-formu gibi çapalı anahtarlar)
            return f'href="{tum[yol + kuyruk]}"'
        if yol == "/robots" and kuyruk[1:] in rc:
            return f'href="{rc[kuyruk[1:]]}"'
        if yol and yol in tum:
            hedef = tum[yol]
            return f'href="{hedef}{kuyruk}"' if "#" not in hedef else f'href="{hedef}"'
        return m.group(0)
    return re.sub(r'href="(/[^"#?]*)?(#[^"]*)?"', lambda m: deg(m) if m.group(1) is not None or m.group(2) else m.group(0), h)


# son tur ORTA (bulgu 9 · şef 8 Eki): /m/misyon = anthropic /company kalıbı — H1 + yazı sayfası zemini/çubuğu (ek sayfalardaki h-cubuk);
# metin aynı: ilk bölümün h2'si (k75 "Recla'nın misyonu") H1 olur, sözlük ana sayfanınki olduğu için çubuktaki data-i18n etkin kalır.
ALT_YAZI = {"misyon"}


def alt_yazi(tam, kabuk_bas, govde):
    ana_c = kabuk_bas[kabuk_bas.index('<div class="m-cubuk"'):kabuk_bas.index("</nav>", kabuk_bas.index('<nav class="m-menu"')) + len("</nav>")]
    h_c, _ = haber_ortak(tam)
    h_c = h_c.replace('data-i18n-ana="', 'data-i18n="').replace('data-i18n-ana-aria="', 'data-i18n-aria="')
    sinif = 'class="m-kok m-sayfa-ana m-sayfa-alt"'
    if kabuk_bas.count(ana_c) != 1 or kabuk_bas.count(sinif) != 1:
        raise Dur("alt yazı sayfası: çubuk ya da kök sınıfı 1 değil")
    kb = kabuk_bas.replace(ana_c, h_c, 1).replace(sinif, 'class="m-kok m-sayfa-yazi m-alt-yazi"', 1)
    h2 = re.search(r"<h2\b[^>]*>(.*?)</h2>", govde, re.S)
    if not h2:
        raise Dur("alt yazı sayfası: başlık yok")
    govde = govde.replace(h2.group(0), f'<h1 class="m-alt-h1">{h2.group(1)}</h1>', 1)
    return kb + f'<main class="m-ana m-alt-ana m-alt-yazi-ana" id="m-ana"><div class="m-ek-kap">{govde}</div></main>'


def a_duzeni(tam):
    ek = {}
    for m in re.finditer(r'<section class="m-kap m-liste-bolum m-ek" data-ek="([^"]+)"', tam):
        ek[m.group(1)] = oge(tam, re.escape(m.group(0)))
    beklenen = {k for _, _, ks in ALT_SAYFALAR for k in ks}
    if set(ek) != beklenen:
        raise Dur(f"ek bölüm kümesi beklenenden farklı: {sorted(set(ek) ^ beklenen)}")
    ana = tam
    for x in ek.values():
        ana = ana.replace(x, "", 1)
    def satir(yol, kim):
        bas_ = oge(ek[kim], r"<h2\b"); ust = re.search(r'<p class="ust-satir"[^>]*>(.*?)</p>', ek[kim], re.S)
        ad = re.sub(r"\s*<code\b.*?</code>", "", re.sub(r"^<h2\b[^>]*>|</h2>$", "", bas_.strip()), flags=re.S)
        duz = re.sub(r"<[^>]+>", "", ad).strip()
        if not ust and yol in EK_YAZAR:
            ust = re.search(r'<p class="duz"[^>]*>(.*?)</p>', ek[kim], re.S)
        kat = f'<div class="m-satir-alt"><div class="m-satir-kat">{ust.group(1)}</div></div>' if ust else ""
        return f'<div class="m-satir"><h3 class="m-satir-bas">{ad}</h3>{kat}<a class="m-kaplayan" href="/m/{TASINAN_SAYFA.get(yol, yol)}/" aria-label="{html_mod.escape(duz)}"></a></div>'
    satirlar = "".join(satir(y, k) for y, k, _ in ALT_SAYFALAR if k)
    if '<div class="m-satirlar"' in ana:   # Sprint 0: tanım/liste bölümü ana sayfadan kalktı (kusur #6)
        eski = oge(ana, r'<div class="m-satirlar"')
        ana = ana.replace(eski, f'<div class="m-satirlar">{satirlar}</div>', 1)
    # alt sayfa kabuğu: ana sayfanın <main> içi yerine taşınan bölümler
    ana_main = oge(tam, r'<main class="m-ana"')
    kabuk_bas, kabuk_son = tam.split(ana_main, 1)
    kabuk_bas = kabuk_bas.replace('class="m-kok m-sayfa-ana"', 'class="m-kok m-sayfa-ana m-sayfa-alt"', 1)
    alt = {}
    for yol, _, ks in ALT_SAYFALAR:
        if yol in EK_YAZAR:
            continue
        if yol in TASINAN_SAYFA:   # sayfası yok; bölümü main() robots/sss'ye taşır
            alt[("tasinan", yol)] = "".join(ek[k] for k in ks)
            continue
        govde = "".join(ek[k] for k in ks)
        govde = govde.replace('<section class="m-kap m-liste-bolum m-ek" data-ek="teklif-devam">',
                              '<section class="m-kap m-liste-bolum m-ek" data-ek="teklif-devam" id="teklif">', 1)   # /#teklif bağlarının hedefi
        if yol in ALT_YAZI:
            alt[KOK / "m" / yol / "index.html"] = alt_yazi(tam, kabuk_bas, govde) + kabuk_son
            continue
        alt[KOK / "m" / yol / "index.html"] = kabuk_bas + f'<main class="m-ana m-alt-ana" id="m-ana">{govde}</main>' + kabuk_son
    def capa(h):
        for a_, b_ in TASINAN_CAPA.items():
            h = h.replace(f'href="{a_}"', f'href="{b_}"')
        return h
    return capa(ana), {y: (capa(h) if isinstance(y, Path) else h) for y, h in alt.items()}


def main():
    if not (KOK / "m" / "index.html").exists():   # KA22 (12 Eki): sayfalar köke taşındı; bu üretici m/ düzenini basar → --zorla ile de koşmaz
        print("KİLİT · KA22: /m/ sayfaları köke taşındı (dal kok/ka22-tasima). Bu üretici eski m/ düzenini basar; kök düzene uyarlanmadan koşmaz.", file=sys.stderr)
        sys.exit(3)
    if "--zorla" not in sys.argv:   # kilit: önce bu, sonra her şey (yazma 0)
        print("KİLİT (FAZ 0 · şef 6a2e1638 · 11 Eki 2026): /m/ 75 sayfa (m/app hariç) ELLE TUTULAN KAYNAK; ortak katman assets/recla-ortak.css · assets/magician.css · assets/m-kalip-*.css. Bu üretici d73a0fd1 öncesi düzeni basar, Sprint 0 + FAZ 0 işlerini (tek çubuk · tek alt bilgi · tek CSS · Kaynak İzi) siler. Bkz Bilinc/orkestra/plan-anlik/20261011-ONARIM-FAZ0-SONUC.md. Yine de çalıştırmak için --zorla.", file=sys.stderr)
        sys.exit(3)
    sina = "--sina" in sys.argv
    t = KAYNAK.read_text(encoding="utf-8")
    dal = KAYNAK_DAL.read_text(encoding="utf-8")
    try:
        p = parcala_ana(t, dal)
        html = bas_html(p, t)
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    # teklif bölümü iki yerde (vitrin kartları + tam bölüm) → ikinci kopyada kimlik çakışması olmasın
    html = html.replace('id="teklif"', 'id="teklif-tam"', 1) if html.count('id="teklif"') > 1 else html
    html = kaplayan_etiket(html)
    try:
        if 'class="beyin-bolum"' in html:   # 9 Eki: ana sayfada sahne yok → dal stili basılmaz (kart kendi m-beyin-* kurallarını magician.css'ten alır)
            html = html.replace("</head>", beyin_stil(dal) + "\n</head>", 1)
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    try:
        tam = html
        html, alt_sayfalar = a_duzeni(tam)
        # son tur ORTA (bulgu 8): hero'da düğmesi/formu olmayan ipucu satırı ("Ad, telefon, işletme adı…", k14) teşhis formunun yanına taşınır
        # (formun hemen üstü; ana sayfa sözlüğü alt sayfada da var → iki dil aynı). İçerik kaybı 0: satır silinmez, yer değiştirir.
        ne = re.findall(r'<p class="ne-olur">.*?</p>', html, re.S)
        tes = KOK / "m" / "teshis" / "index.html"
        if len(ne) != 1 or alt_sayfalar[tes].count('<form class="form teshis"') != 1:
            raise Dur("hero ipucu satırı ya da teşhis formu 1 değil")
        html = html.replace(ne[0], "", 1)
        alt_sayfalar[tes] = alt_sayfalar[tes].replace('<form class="form teshis"', ne[0] + '<form class="form teshis"', 1)
        tasinan = {y[1]: alt_sayfalar.pop(y) for y in [k for k in alt_sayfalar if isinstance(k, tuple)]}
        sayfalar = {HEDEF: html, **alt_sayfalar, KOK / "m" / "robots" / "index.html": bas_robots(haber_ortak(tam)),
                    **bas_robots_alt(haber_ortak(tam), KAYNAK_ROBOTS.read_text(encoding="utf-8")),
                    KOK / "m" / "vaka" / "danismanlik-gorunurluk" / "index.html": bas_vaka(haber_ortak(tam), "danismanlik-gorunurluk")}
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    # X4: itiraz bölümünün karşılıksız cümleleri robots/sss'ye (anahtarlar "it…" adıyla, TR/EN değerleri ana sayfa sözlüğünden)
    sss_y = KOK / "m" / "robots" / "sss" / "index.html"
    it = tasinan["itiraz"]
    tasi = oge(it, r'<p class="duz"><span data-i18n="k126"') + oge(it, r'<div class="kim"')
    anah = sorted(set(re.findall(r'data-i18n="(k\d+)"', tasi)))
    if anah != ["k126", "k127", "k128", "k129", "k130"]:
        raise Dur(f"itiraz taşıma anahtarları beklenmedik: {anah}")
    for k_ in anah:
        tasi = tasi.replace(f'data-i18n="{k_}"', f'data-i18n="it{k_[1:]}"')
    ana_tr, _, s_tr = _json_al(html, "var TR=")
    ana_en, _ = json.JSONDecoder().raw_decode(html, s_tr + len(", EN="))
    sh = sayfalar[sss_y]
    hedef_yer = '</p></div><span class="kaynak"><code class="k">UlyZHxIs</code><code class="k">XJUqWH34</code></span>'
    if sh.count(hedef_yer) != 1:
        raise Dur("robots/sss ilk bölüm sonu bulunamadı")
    sh = sh.replace(hedef_yer, "</p>" + tasi + hedef_yer[4:], 1)
    s_tr_, i_tr, son_tr = _json_al(sh, "var TR=")
    s_en_, son_en = json.JSONDecoder().raw_decode(sh, son_tr + len(", EN="))
    for k_ in anah:
        s_tr_["it" + k_[1:]] = ana_tr[k_]; s_en_["it" + k_[1:]] = ana_en[k_]
    sh = sh[:i_tr] + json.dumps(s_tr_, ensure_ascii=False) + ", EN=" + json.dumps(s_en_, ensure_ascii=False) + sh[son_en:]
    sayfalar[sss_y] = sh
    # tekrar denetimi G1 (şef 8 Eki): üçgen logo yalnız üst çubuk + alt bilgide; gövdedeki kopya (GEO kimlik kutusu simgesi: ana sayfa satırında
    # boyutsuz 325×260, /m/geo'da 26 px) basılmaz
    def govde_ucgen_yok(h):
        i, j = h.find("<main"), h.find("</main>")
        return h if i < 0 else h[:i] + h[i:j].replace(UCGEN, "") + h[j:]
    sayfalar = {y: govde_ucgen_yok(h) for y, h in sayfalar.items()}
    sayfalar = {y: capa_tasi(h) for y, h in sayfalar.items()}
    # canlı hareket betiği kanıt bağını çalışma anında r.kanit_yolu'ndan kurar (/robots/<rol>/log) → prototip karşılığı (son tur AĞIR 2;
    # /m/robots/hareket'teki ek üreteç düzeltmesinin aynısı: kur_magician_ek.HAREKET_BAG_M)
    sayfalar = {y: h.replace('k.href=r.kanit_yolu;', 'k.href="/m"+r.kanit_yolu+"/";') for y, h in sayfalar.items()}
    # sohbet düğmesi (kullanıcı 8 Eki 03:2x "sağ altta Recla Asistan Robotu Chat bot vardı o olacak di mi aynı sembolle" · şef): bütün site
    # sayfalarında sağ altta, sembol kanonik robot logosu (marka/logo-ana/recla-logo-ana.svg ile bayt bayt aynı kopya; elle çizim 0)
    dugme = p["sohbet_dugme"].replace(UCGEN, ROBOT_IMG, 1)
    if ROBOT_IMG not in dugme:
        print("DUR · sohbet düğmesinde canlı işaret bulunamadı"); return 2
    def sohbet_koy(h):
        if 'class="sohbet-dugmesi"' in h:
            return h.replace(p["sohbet_dugme"], dugme)
        return h.replace("</body>", dugme + "\n" + p["sohbet_pencere"] + "\n" + p["b_sohbet"] + "\n</body>", 1)
    sayfalar = {y: sohbet_koy(h) for y, h in sayfalar.items()}
    try:
        sayfalar = {y: k_birebir(y, h) for y, h in sayfalar.items()}
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    # iOS sistem yazı tipinde U+2588 yok → "████" kutu (?) çiziliyordu (simülatör 8 Eki): metindeki her koşu sarmalanır, blok CSS ile çizilir;
    # karakter DOM'da kalır (içerik eşitliği). Betik/stil ve öznitelik içi dokunulmaz.
    def maske(h):
        parca = re.split(r"(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)", h, flags=re.S)
        return "".join(p_ if (p_.startswith("<") or not re.search("[█◐]", p_)) else re.sub("◐", '<span class="m-yarim">◐</span>', re.sub(r"█+", lambda m: f'<span class="m-maske">{m.group(0)}</span>', p_)) for p_ in parca)   # ◐ de iOS 26.3'te yok (denetçi)
    # son tur KÜÇÜK (bulgu 14): /m/calisan şemasındaki kaynak izi kodu düz <code> → Kaynak İzi çipi (.k: SF Mono, dokununca balon; kimlik RC_KIMLIK'te)
    cal = KOK / "m" / "calisan" / "index.html"
    if sayfalar[cal].count("<code>XJUqWH34</code>") != 1:
        print("DUR · /m/calisan şema kodu 1 değil"); return 2
    sayfalar[cal] = sayfalar[cal].replace("<code>XJUqWH34</code>", '<code class="k">XJUqWH34</code>', 1)
    sayfalar = {y: maske(h) for y, h in sayfalar.items()}
    sayfalar = {y: kod_sar(h) for y, h in sayfalar.items()}
    # iki noktasız giriş sözü (k38s): sözlüklerdeki k38 değerinden türetilir, yeni metin yok
    sayfalar = {y: re.sub(r'"k38": "([^"]*?):"', lambda m: f'"k38": "{m.group(1)}:", "k38s": "{m.group(1)}"', h) if 'data-i18n="k38s"' in h else h for y, h in sayfalar.items()}
    # alt bilgi "Son güncelleme": canlının 5 Ekim etiketi değil, bu sayfaların basım günü (üretecin koştuğu gün, İstanbul); simülatör 2. tur
    import datetime
    bugun = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3))).date()
    AY_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
    AY_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    tr_t, en_t = f"{bugun.day} {AY_TR[bugun.month - 1]} {bugun.year}", f"{AY_EN[bugun.month - 1]} {bugun.day}, {bugun.year}"
    sayfalar = {y: re.sub(r"Last updated: [A-Z][a-z]+ \d{1,2}, \d{4}", "Last updated: " + en_t,
                          re.sub(r"Son güncelleme: \d{1,2} [A-ZÇĞİÖŞÜ][a-zçğıöşü]+ \d{4}", "Son güncelleme: " + tr_t, h)) for y, h in sayfalar.items()}
    # #5: yatırımcıdan taşınan bölümler /m/sss'ye — yatırımcı sayfası ek üretecinden basıldığı için kaydı oradan alınır
    try:
        import kur_magician_ek as ek_   # noqa: E402 (yalnız burada; ek kendi kur_magician örneğini kullanır)
        ek_.bas("m/yatirimci/index.html", "yatirimci.html", "sirket", ek_.kabuk())
        YATIRIMCI_TASINAN.update(ek_.km.YATIRIMCI_TASINAN); YATIRIMCI_KALKAN[:] = ek_.km.YATIRIMCI_KALKAN
        sss_y = KOK / "m" / "sss" / "index.html"
        sayfalar[sss_y] = sss_tasinan_ekle(sayfalar[sss_y])
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    try:
        sayfalar = {y: son_adim(h, str(y.relative_to(KOK))) for y, h in sayfalar.items()}
    except Dur as e:
        print(f"DUR · {e}")
        return 2
    sayfalar.update(EK_DOSYA)   # hizlandir'in içerik adresli yan dosyaları (/m/_dil/<özet>.js)
    if os.environ.get("CIKTI_KOK"):   # sınama çıktısı ağaç dışına (HIZ_KIRPMA=0 ile birlikte)
        sayfalar = {Path(os.environ["CIKTI_KOK"]) / y.relative_to(KOK): h for y, h in sayfalar.items()}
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
