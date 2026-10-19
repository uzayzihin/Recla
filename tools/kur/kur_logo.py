#!/usr/bin/env python3
"""Site logosu = yatay (dik) üçgen · tek üretici ve denetçi.

Kullanıcı 28 Eyl 00:0x: "Recla nın logosu bizim üçgen var ya yatay üçgen o olacak ama
recla.app/app in musterilerle muhtaap olan R·M robotu belirlediğimiz son pil gözlü robot olacak."
Yani: sitenin bütün simgeleri üçgen; pil gözlü robot başı YALNIZ /app'teki müşteri robotunda
(o sayfa ayrı dalda yeniden inşa ediliyor, bu üretici /app'e dokunmaz).

Tek kaynak `icon.svg`: tek <polygon>, üç köşe, dik açı sol altta (index.html başlığındaki
`2,1 2,4 5,4` biçimi), renk #C85A3A = başlık üçgeninin bugünkü rengi (kaynak marka/recla-ucgen-1024.svg;
25 Eyl logo işine özgü karar, genel renk kuralı değil: anayasa yasak 5, 29 Eyl). #E93957 (PALET-uzayzihin, 25 Eyl
11:08) yalnız /app ve e-postada; site simgelerinde 0 olmalı (denetçi #100 @3c0a3c4, şef 9a1767).
Bütün raster simgeler icon.svg'den basılır:

  apple-touch-icon.png 180 · icon-192.png · icon-512.png   #F6F4EF zemin, köşeler merkezden
                       0,40 kenar (maskable güvenli daire; 6e30e22'nin geometrisi)
  favicon.ico          16 · 32 · 48, saydam zemin, icon.svg geometrisi (canlıda 404 idi)
  public/og-cover.png  1200×630 paylaşım kartına üçgen işaret (kartta işaret yoktu);
                       metin katmanı tools/kur/logo-kaynak/og-cover-metin.png (eski kartın bayt kopyası)

  python3 tools/kur/kur_logo.py --bas        hepsini bas + tools/kur/logo-ucgen.sha256
  python3 tools/kur/kur_logo.py --denetle    simgeler üçgen mi, robot başı 0 mı, sha kayıtla aynı mı
  python3 tools/kur/kur_logo.py --sina       kırmızı örnekler (depo kopyasında) DURUR, temiz GEÇER
"""
import hashlib, io, json, os, re, shutil, sys, tempfile
from PIL import Image, ImageDraw

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KAYIT = os.path.join("tools", "kur", "logo-ucgen.sha256")
OG_METIN = os.path.join("tools", "kur", "logo-kaynak", "og-cover-metin.png")
OG = os.path.join("public", "og-cover.png")
ICO = "favicon.ico"
PNG = (("apple-touch-icon.png", 180), ("icon-192.png", 192), ("icon-512.png", 512))
KAYITLI = ("icon.svg",) + tuple(d for d, _ in PNG) + (ICO, OG, OG_METIN)
SITE_VURGU = "#C85A3A"  # site simgelerinin tek rengi
YASAK_RENK = "#E93957"  # /app ve e-posta rengi; site simgesinde piksel sayısı 0 olmalı
ZEMIN = (0xF6, 0xF4, 0xEF)
MASKABLE = 0.40  # köşenin merkeze uzaklığı / kenar (W3C maskable güvenli daire)
# OG kartında işaretin kutusu: sağ üst boşluk (x 920..1120, y 100..300). Ölçüm 28 Eyl: eski kartta
# x 880..1160 · y 70..330 tek renk #1A1714; başlık x≤730, alt metin y≥335'te.
OG_KUTU = (920, 100, 200)
# Robot başı izleri (#77 robot/logo-ana): yeşil göz rengi ve dosya adları.
ROBOT_IZI = re.compile(r"(?i)#?34C759|logo-ana|recla-logo|og-recla|kafa-")
BUYUTME = 8  # kenar yumuşatma için örnekleme katı


def sha(yol):
    with open(yol, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def ucgen_oku(kok):
    """icon.svg → (viewBox kenarı, [(x,y)×3], '#RRGGBB'). Tek üçgen değilse durur."""
    s = open(os.path.join(kok, "icon.svg"), encoding="utf-8").read()
    govde = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    if ROBOT_IZI.search(govde):
        raise SystemExit("DURDU icon.svg: robot başı izi (" + ROBOT_IZI.search(govde).group(0) + ")")
    sekiller = re.findall(r"<(polygon|path|circle|ellipse|rect|line|polyline|text|image|use|g)\b", govde)
    if sekiller != ["polygon"]:
        raise SystemExit("DURDU icon.svg: tek <polygon> bekleniyordu, bulunan " + str(sekiller))
    vb = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', govde)
    if not vb or vb.group(1) != vb.group(2):
        raise SystemExit("DURDU icon.svg: kare viewBox yok")
    kenar = float(vb.group(1))
    m = re.search(r'<polygon points="([^"]+)" fill="(#[0-9A-Fa-f]{6})"', govde)
    if not m:
        raise SystemExit("DURDU icon.svg: polygon points/fill okunamadı")
    sayilar = [float(x) for x in re.split(r"[ ,]+", m.group(1).strip())]
    if len(sayilar) != 6:
        raise SystemExit("DURDU icon.svg: üç köşe değil (" + str(len(sayilar) // 2) + ")")
    k = [(sayilar[i], sayilar[i + 1]) for i in (0, 2, 4)]
    # dik açı sol altta: k0 sol üst, k1 sol alt, k2 sağ alt (2,1 2,4 5,4 biçimi)
    if not (k[0][0] == k[1][0] and k[1][1] == k[2][1] and k[0][1] < k[1][1] and k[2][0] > k[1][0]):
        raise SystemExit("DURDU icon.svg: dik açı sol altta değil " + str(k))
    if m.group(2).upper() != SITE_VURGU:
        raise SystemExit("DURDU icon.svg: renk " + m.group(2).upper() + ", site vurgusu " + SITE_VURGU + " olmalı")
    return kenar, k, m.group(2).upper()


def renk(hex_):
    return tuple(int(hex_[i:i + 2], 16) for i in (1, 3, 5))


def ucgen_katman(boy, kenar, koseler, hex_, zemin=None):
    """koseler (viewBox birimi) → boy×boy RGBA, BUYUTME kat örnekle yumuşatılmış."""
    b = boy * BUYUTME
    maske = Image.new("L", (b, b), 0)
    olc = b / kenar
    ImageDraw.Draw(maske).polygon([(x * olc, y * olc) for x, y in koseler], fill=255)
    maske = maske.resize((boy, boy), Image.LANCZOS)
    zem = Image.new("RGBA", (boy, boy), zemin + (255,) if zemin else (0, 0, 0, 0))
    boya = Image.new("RGBA", (boy, boy), renk(hex_) + (255,))
    zem.paste(boya, (0, 0), maske)
    return zem


def maskable_koseler(kenar, k):
    """icon.svg köşelerini merkez etrafında ölçekle: köşe–merkez uzaklığı = MASKABLE × kenar."""
    c = kenar / 2
    d = ((k[0][0] - c) ** 2 + (k[0][1] - c) ** 2) ** 0.5 / kenar
    o = MASKABLE / d
    return [(c + (x - c) * o, c + (y - c) * o) for x, y in k]


def bas(kok=KOK):
    kenar, k, hex_ = ucgen_oku(kok)
    mk = maskable_koseler(kenar, k)
    for d, n in PNG:
        ucgen_katman(n, kenar, mk, hex_, ZEMIN).save(os.path.join(kok, d), format="PNG", optimize=True)
    # favicon.ico: icon.svg ile aynı geometri, saydam zemin; her boy ayrı çizilir (küçültme değil)
    ikonlar = [ucgen_katman(n, kenar, k, hex_) for n in (48, 32, 16)]
    ikonlar[0].save(os.path.join(kok, ICO), format="ICO", sizes=[(48, 48), (32, 32), (16, 16)],
                    append_images=ikonlar[1:])
    # OG: metin katmanı + üçgen. Üçgenin kendi kutusu (bacak) OG_KUTU'ya oturur.
    taban = Image.open(os.path.join(kok, OG_METIN)).convert("RGB")
    x0, y0, boy = OG_KUTU
    xs = [p[0] for p in k]; ys = [p[1] for p in k]
    bacak = max(xs) - min(xs)
    yerel = [((x - min(xs)) * kenar / bacak, (y - min(ys)) * kenar / bacak) for x, y in k]
    isaret = ucgen_katman(boy, kenar, yerel, hex_)
    taban.paste(isaret, (x0, y0), isaret)
    taban.save(os.path.join(kok, OG), format="PNG", optimize=True)
    kayit_yaz(kok)
    print("BASILDI " + " · ".join(d for d, _ in PNG) + " · " + ICO + " · " + OG + " · " + KAYIT)


def kayit_yaz(kok):
    with open(os.path.join(kok, KAYIT), "w", encoding="utf-8") as f:
        f.write("# kur_logo.py --bas · site simgeleri = üçgen (icon.svg). Elle yazılmaz.\n")
        for d in KAYITLI:
            f.write(sha(os.path.join(kok, d)) + "  " + d + "\n")


# ---------------------------------------------------------------- denetim

def ucgen_pikselleri(yol, alan, hex_, zemin_bekle, ad=None):
    """Bir raster simgede üçgen var mı: iç nokta marka rengi, dış nokta (sağ üst) zemin, yeşil 0.
    alan = üçgen kutusu (x0, y0, bacak) piksel cinsinden."""
    im = Image.open(yol).convert("RGBA")
    yol = ad or yol
    x0, y0, bc = alan
    hata = []
    ic = im.getpixel((int(x0 + bc * 0.25), int(y0 + bc * 0.75)))  # sol alt çeyrek, üçgenin içi
    dis = im.getpixel((int(x0 + bc * 0.75), int(y0 + bc * 0.25)))  # sağ üst çeyrek, üçgenin dışı
    hedef = renk(hex_)
    if max(abs(a - b) for a, b in zip(ic[:3], hedef)) > 6 or ic[3] < 250:
        hata.append(yol + ": üçgenin içi marka rengi değil " + str(ic))
    if zemin_bekle == "saydam":
        if dis[3] > 8:
            hata.append(yol + ": üçgenin dışı saydam değil " + str(dis))
    elif max(abs(a - b) for a, b in zip(dis[:3], zemin_bekle)) > 6:
        hata.append(yol + ": üçgenin dışı zemin değil " + str(dis))
    yesil = sum(1 for p in im.getdata() if p[3] > 32 and p[1] > p[0] + 40 and p[1] > p[2] + 40)
    if yesil:
        hata.append(yol + ": yeşil (robot gözü) piksel " + str(yesil))
    yasak = renk(YASAK_RENK)
    eski = sum(1 for p in im.getdata() if p[3] > 250 and max(abs(a - b) for a, b in zip(p[:3], yasak)) <= 6)
    if eski:
        hata.append(yol + ": " + YASAK_RENK + " piksel " + str(eski) + " (site simgesi " + SITE_VURGU + " olmalı)")
    return hata


def site_html(kok):
    # /app ayrı dalda (R·M robotu) · KA22 · DKS §AO3 yayın kapsamı: old/ (site haritası dışı arşiv) · pb/ (/pb → /app) · tools/ (.vercelignore)
    # · _arsiv/ (KİKS §EO: emekli /app yüzeyleri, .vercelignore ile yayında yok)
    atla = {"outputs", "docs", "node_modules", "test", ".git", "app", "old", "pb", "tools", "_arsiv"}
    for d, alt, dosyalar in os.walk(kok):
        alt[:] = [a for a in alt if not (d == kok and a in atla)]
        for f in dosyalar:
            if f.endswith(".html"):
                yield os.path.join(d, f)


# C6 (1 Eki 2026, GEO/SEO robotu): üçgen kuralı RECLA'NIN işareti içindir. Şirket düğümü (#kurum = PCS Yazılım) şirketin KENDİ
# logosunu taşır (kur_ortak.KURUM_LOGO; ders nbjnnQSi 02-ALTYAZI-ASR-SES.txt:11 "organization schema with name, URL, and logo").
# Muafiyet yalnız: adres PCS logosu VE hemen önündeki düğüm #kurum (araya #marka girmez). Başka her logo yine üçgen olmalı.
PCS_LOGO = "https://recla.app/public/pcs-yazilim-logo-150.jpg"
def sirket_logosu(s, konum, lg):
    if lg != PCS_LOGO:
        return False
    on = s[max(0, konum - 200):konum]
    return bool(re.search(r'"@id"\s*:\s*"https://recla\.app/#kurum"', on)) and "#marka" not in on
def kurucu_bekliyor(no, kok=KOK):
    """KA22 · DKS §AN3: test/_kurucu-bekliyor.mjs kaydındaki satırın bulgu önekleri (tek kaynak; test ile aynı kural)."""
    import json
    t = open(os.path.join(kok, "test/_kurucu-bekliyor.mjs"), encoding="utf-8").read()
    t = t[t.index("KURUCU_BEKLIYOR = ") + len("KURUCU_BEKLIYOR = "):]
    t = t[:t.index("];\n") + 1]
    return next(r["sorun"] for r in json.loads(t) if r["no"] == no)


def kurucu_ayikla(no, hata, kok=KOK):
    """Yalnız kayıttaki önekle başlayan bulgu muaf; kayıttaki bulgu artık yoksa "liste bayat" (test/_kurucu-bekliyor.mjs ile aynı)."""
    on = kurucu_bekliyor(no, kok)
    tut = lambda h: any(h == e or h.startswith(e + " ") for e in on)
    return [h for h in hata if not tut(h)] + [no + " liste bayat: " + e for e in on if not any(h == e or h.startswith(e + " ") for h in hata)]


def denetle(kok=KOK, sessiz=False):
    hata = []
    try:
        kenar, k, hex_ = ucgen_oku(kok)
    except SystemExit as e:
        return [str(e)]
    # 1) sha kaydı
    kay = os.path.join(kok, KAYIT)
    if not os.path.exists(kay):
        hata.append(KAYIT + " yok")
    else:
        for satir in open(kay, encoding="utf-8"):
            if satir.startswith("#") or not satir.strip():
                continue
            h, d = satir.split(None, 1); d = d.strip()
            p = os.path.join(kok, d)
            if not os.path.exists(p):
                hata.append(d + " yok")
            elif sha(p) != h:
                hata.append(d + ": sha kayıtla aynı değil (" + sha(p)[:12] + " ≠ " + h[:12] + ")")
    # 2) raster simgeler üçgen mi. PNG simgeler: #F6F4EF zemin, köşeler merkezden 0,40 kenar
    #    (maskable güvenli daire, 6e30e22) → kutu ~%21,7..%78,3. Ölçülür, varsayılmaz.
    for d, _ in PNG:
        p = os.path.join(kok, d)
        if not os.path.exists(p):
            hata.append(d + " yok"); continue
        im = Image.open(p).convert("RGBA")
        kutu = kutu_olc(im, renk(hex_))
        if not kutu:
            hata.append(d + ": marka renginde piksel yok"); continue
        hata += ucgen_pikselleri(p, kutu, hex_, ZEMIN, d)
    p = os.path.join(kok, ICO)
    if os.path.exists(p):
        ico = Image.open(p)
        boylar = sorted(ico.info.get("sizes", []))
        if boylar != [(16, 16), (32, 32), (48, 48)]:
            hata.append(ICO + ": boylar " + str(boylar))
        ico.size = (48, 48); im48 = ico.convert("RGBA")
        tmp = io.BytesIO(); im48.save(tmp, "PNG"); tmp.seek(0)
        bc = (k[2][0] - k[0][0]) * 48 / kenar
        hata += ucgen_pikselleri(tmp, (k[0][0] * 48 / kenar, k[0][1] * 48 / kenar, bc), hex_, "saydam", ICO + "@48")
    else:
        hata.append(ICO + " yok")
    p = os.path.join(kok, OG)
    if os.path.exists(p):
        x0, y0, boy = OG_KUTU
        hata += ucgen_pikselleri(p, (x0, y0, boy), hex_, (0x1A, 0x17, 0x14), OG)
    # 3) manifest: yalnız üçgen simgeleri
    man = json.load(open(os.path.join(kok, "manifest.webmanifest"), encoding="utf-8"))
    izinli = {"/icon.svg", "/icon-192.png", "/icon-512.png"}
    srcs = [i["src"] for i in man.get("icons", [])] + [i["src"] for s in man.get("shortcuts", []) for i in s.get("icons", [])]
    for s in srcs:
        if s not in izinli:
            hata.append("manifest: üçgen dışı simge " + s)
    # 4) sayfaların head'i: sekme · ana ekran · JSON-LD logo · og · robot başı izi
    for p in site_html(kok):
        r = os.path.relpath(p, kok)
        s = open(p, encoding="utf-8").read()
        head = s.split("</head>", 1)[0]
        for m in re.finditer(r'<link rel="(icon|apple-touch-icon)"[^>]*href=("[^"]*"|\'[^\']*\')', head):
            href = m.group(2)[1:-1]
            if href.startswith("data:"):
                if "polygon" not in href or re.search(r"(?i)circle|path|34C759", href):
                    hata.append(r + ": " + m.group(1) + " satır içi simge üçgen değil")
            elif href not in ("/icon.svg", "/apple-touch-icon.png"):
                hata.append(r + ": " + m.group(1) + " → " + href)
        for m in re.finditer(r'"logo"\s*:\s*"([^"]*)"', s):
            lg = m.group(1)
            if lg.startswith("http") and lg != "https://recla.app/icon.svg" and not sirket_logosu(s, m.start(), lg):
                hata.append(r + ": JSON-LD logo → " + lg)
        if ROBOT_IZI.search(head):
            hata.append(r + ": head'de robot başı izi (" + ROBOT_IZI.search(head).group(0) + ")")
    hata = kurucu_ayikla("KB16", hata, kok)   # KA22 · DKS §AO3: sahne/zincir tasarım jetonu kurucu bekliyor (test/_kurucu-bekliyor.mjs)
    if not sessiz:
        print(("GEÇTİ" if not hata else "DURDU") + " · " + str(len(hata)) + " hata")
        for h in hata:
            print("  - " + h)
    return hata


def kutu_olc(im, hedef):
    xs, ys = [], []
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if max(abs(a - b) for a, b in zip(p[:3], hedef)) <= 6:
                xs.append(x); ys.append(y)
    if not xs:
        return None
    return (min(xs), min(ys), max(max(xs) - min(xs), max(ys) - min(ys)) + 1)


# ---------------------------------------------------------------- kırmızı/yeşil

def sina():
    ornekler = []

    def ornek(ad, bozan, bekle="DURUR"):
        ornekler.append((ad, bozan, bekle))

    def yaz(kok, d, veri, ikili=False):
        with open(os.path.join(kok, d), "wb" if ikili else "w", **({} if ikili else {"encoding": "utf-8"})) as f:
            f.write(veri)

    ROBOT_SVG = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect x="96" y="96" width="320" '
                 'height="320" rx="72" fill="#1B1A17"/><circle cx="200" cy="250" r="36" fill="#34C759"/>'
                 '<circle cx="312" cy="250" r="36" fill="#34C759"/></svg>')

    def yesil_goz(kok):
        p = os.path.join(kok, "apple-touch-icon.png")
        im = Image.open(p).convert("RGBA")
        ImageDraw.Draw(im).ellipse((120, 30, 150, 60), fill=(0x34, 0xC7, 0x59, 255))
        im.save(p)

    ornek("icon.svg robot başı (#77 biçimi)", lambda k: yaz(k, "icon.svg", ROBOT_SVG))
    ornek("apple-touch-icon'a yeşil göz", yesil_goz)
    ornek("icon.svg eski renk #E93957", lambda k: yaz(k, "icon.svg",
          open(os.path.join(k, "icon.svg"), encoding="utf-8").read().replace(SITE_VURGU, YASAK_RENK)))

    def eski_renk_png(kok):  # kayıt da yeniden yazılır: sha değil piksel denetimi yakalamalı
        p = os.path.join(kok, "icon-512.png")
        im = Image.open(p).convert("RGBA")
        ImageDraw.Draw(im).polygon([(140, 140), (140, 380), (380, 380)], fill=renk(YASAK_RENK) + (255,))
        im.save(p); kayit_yaz(kok)
    ornek("icon-512'de #E93957 üçgen (sha kaydı güncel)", eski_renk_png)
    ornek("og kartı işaretsiz (eski kart)", lambda k: shutil.copy(os.path.join(k, OG_METIN), os.path.join(k, OG)))
    ornek("favicon.ico yok", lambda k: os.remove(os.path.join(k, ICO)))
    ornek("manifest robot simgesi", lambda k: yaz(k, "manifest.webmanifest",
          open(os.path.join(k, "manifest.webmanifest"), encoding="utf-8").read().replace('"/icon-512.png"', '"/logo-ana-512.png"')))
    ornek("JSON-LD logo robot PNG", lambda k: yaz(k, "index.html",
          open(os.path.join(k, "index.html"), encoding="utf-8").read().replace('"logo":"https://recla.app/icon.svg"', '"logo":"https://recla.app/icon-robot.png"', 1)))
    ornek("PCS logosu marka düğümünde (C6 muafiyeti yalnız #kurum)", lambda k: yaz(k, "index.html",
          open(os.path.join(k, "index.html"), encoding="utf-8").read().replace('"@id":"https://recla.app/#marka","name":"Recla","url":"https://recla.app/","logo":"https://recla.app/icon.svg"', '"@id":"https://recla.app/#marka","name":"Recla","url":"https://recla.app/","logo":"https://recla.app/public/pcs-yazilim-logo-150.jpg"', 1)))
    ornek("head'e og-recla robot kartı", lambda k: yaz(k, "hakkimizda/index.html",   # KA22: canlı yol
          open(os.path.join(k, "hakkimizda/index.html"), encoding="utf-8").read().replace("</head>", '<meta property="og:image" content="https://recla.app/public/og-recla.png"></head>', 1)))
    ornek("temiz kopya", lambda k: None, "GEÇER")

    sonuc = []
    for ad, bozan, bekle in ornekler:
        with tempfile.TemporaryDirectory() as t:
            kopya = os.path.join(t, "k")
            shutil.copytree(KOK, kopya, ignore=shutil.ignore_patterns(".git", "node_modules", "outputs", "docs", "supabase", "n8n*", "infra"))
            bozan(kopya)
            h = denetle(kopya, sessiz=True)
            gercek = "DURUR" if h else "GEÇER"
            sonuc.append((ad, bekle, gercek, h[:1]))
    dogru = 0
    for ad, bekle, gercek, h in sonuc:
        ok = bekle == gercek
        dogru += ok
        print(("✓ " if ok else "✗ ") + ad + ": beklenen " + bekle + ", olan " + gercek + ((" · " + h[0]) if h else ""))
    kirmizi = sum(1 for s in sonuc if s[1] == "DURUR")
    print("kırmızı " + str(kirmizi) + " · yeşil " + str(len(sonuc) - kirmizi) + " · doğru " + str(dogru) + "/" + str(len(sonuc)))
    return dogru == len(sonuc)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["--bas"]:
        bas()
    elif a == ["--denetle"]:
        sys.exit(1 if denetle() else 0)
    elif a == ["--sina"]:
        sys.exit(0 if sina() else 1)
    else:
        print(__doc__); sys.exit(2)
