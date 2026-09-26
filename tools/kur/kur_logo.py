# -*- coding: utf-8 -*-
"""Ana logo siteye (S11 fişi, 26 Eyl 2026). Kaynak: kullanıcının ★★★ KESİN SON kararı (25 Eyl 19:39): yeşil #34C759 ·
şimşekler özgün yönde · kafa beyaz · kod ve şimşek OYUK · site vurgusu #C85A3A DEĞİŞMEZ.

Logonun kendisi sitede ÜRETİLMEZ; marka üretim zincirinin çıktısı okunur (ölçüm kökü, depo dışı, salt okunur):
  $RECLA_OLCUM_KOK/Bilinc/recla/marka/logo-ana/  ← kafa-yesil.py → kafa-ana.py → logo-ana-png.mjs
Sitenin dosyaları bu çıktıdan türer ve sitenin kendi yolunda durur (sayfa marka klasörüne işaret etmez).

  python3 tools/kur/kur_logo.py --dosyalar   icon.svg · apple-touch-icon · icon-192/512 · favicon 16/32/ico · og görseli
  python3 tools/kur/kur_logo.py --yama       basılı sayfalarda YALNIZ logo dizgeleri: başlık işareti · <head> simge bağları ·
                                             og:image · JSON-LD logo/image. Sayfa metni, sayılar ve CSS'e dokunmaz.
  python3 tools/kur/kur_logo.py --tarih      yamalı sayfanın dateModified'ı sayfa_tarihi()'nden (ardından kur_cerceve.py)
  python3 tools/kur/kur_logo.py --denetle    kırmızı örnekler (fiş): eski işaret · #C85A3A · PNG sha256 · site dışı yol
  python3 tools/kur/kur_logo.py --sina       denetimin kırmızı/yeşil sınaması (depo kopyasında; depoya yazmaz)

Neden yama: üreticiler bugünkü diskten basınca sayılar da değişiyor (ölçüldü 26 Eyl: / "76 hükümden 36" → "118 hükümden 58").
Fiş bu dalda başlık dışındaki metne dokunmayı yasaklıyor. Üreticiler (kur_ortak · kur_cerceve · kur_r · kur_insider · kur_musteri)
AYNI dizgeleri basacak biçimde güncellendi; sonraki basım yamayla aynı logoyu üretir (test/logo-ana.test.mjs eşliği ölçer)."""
import binascii, hashlib, json, os, pathlib, re, shutil, struct, subprocess, sys, tempfile

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
OLCUM_KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home() / "Documents" / "$"))
ANA = OLCUM_KOK / "Bilinc" / "recla" / "marka" / "logo-ana"
SHA_DOSYA = KUR / "logo-ana.sha256"

YESIL = "#34C759"            # kullanıcının iPhone şarj simgesinden ölçüldü (KARAR-logo-pil.md, 25 Eyl 19:04)
VURGU = "#C85A3A"            # site vurgusu: DEĞİŞMEZ (kırmızı örnek)
ANA_STIL = "<style>.kafa{fill:#FFFFFF}.s{fill:#1B1A17}.kr{fill:#34C759}</style>"
# Tek dosya, moda uyar (KARAR-logo-pil.md recla-logo.svg deseni): açıkta koyu kafa, koyuda beyaz kafa; gözler iki modda da yeşil.
OTO_STIL = ("<style>.kafa{fill:#1B1A17}.kr{fill:#34C759}"
            "@media (prefers-color-scheme:dark){.kafa{fill:#FFFFFF}}</style>")

# Site dosyası ← marka zinciri çıktısı (birebir kopya). 192 zincirde yok: 1024'ten sips ile küçültülür.
KOPYA = {"apple-touch-icon.png": "recla-logo-ana-180.png", "icon-512.png": "recla-logo-ana-512.png",
         "favicon-32.png": "recla-logo-ana-32.png", "favicon-16.png": "recla-logo-ana-16.png", "favicon.ico": "favicon.ico"}
KUCULT = {"icon-192.png": ("recla-logo-ana-1024.png", 192)}
OG = "public/og-recla.png"
OG_URL = "https://recla.app/" + OG
LOGO_URL = "https://recla.app/icon-512.png"
VARLIK = "Recla (recla.app), PCS Yazılım'ın yapay zekâ ürünü"

# ——— eski dizgeler (basılı sayfada kalırsa DUR) ————————————————————————————————————————————————
UCGEN = '<polygon points="2,1 2,4 5,4"'
ESKI_ORTAK = '<svg viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'
ESKI_CERCEVE = '<svg class="rc-mark" viewBox="0 0 5 4" aria-hidden="true"><polygon points="2,1 2,4 5,4" fill="currentColor"/></svg>'
ESKI_RANDEVU = '<svg viewBox="0 0 5 4" aria-hidden="true" style="width:16px;height:23px;flex:none"><polygon points="2,1 2,4 5,4" fill="#C85A3A"/></svg>'
ESKI_IKON = '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
ESKI_OG = "https://recla.app/public/og-cover.png"
ESKI_LOGO = ('"logo":"https://recla.app/icon.svg"', '"logo": "https://recla.app/icon.svg"')


def dur(ne):
    raise SystemExit("kur_logo DURDU: " + ne)


def ana_svg():
    p = ANA / "recla-logo-ana.svg"
    if not p.exists():
        dur("ana logo yok: %s (ölçüm kökü RECLA_OLCUM_KOK)" % p)
    s = p.read_text(encoding="utf-8")
    if s.count(ANA_STIL) != 1 or 'class="s"' in s:
        dur("ana logonun stili beklenen değil (yeşil koyu, şimşek oyuk): zincir değişmiş olabilir")
    return s


def icon_svg():
    return ana_svg().replace(ANA_STIL, OTO_STIL, 1)


# ——— başlık işareti (satır içi) ———————————————————————————————————————————————————————————
# Kafa currentColor: sayfanın yazı rengini alır, bu yüzden elle seçilen tema (data-theme) dahil her modda doğru.
# Canlı hâl (B8, kullanıcı 23-VIZYON-VE-TALEPLER.md:1088 "7/24 hareket eden bir vibe"): /robots/hareket.json'da şu an koşan
# ajan > 0 VE nabız taze (son_yazim ≤ 60 dk, kur_hareket'in "canlı" kuralı) ise <html>'e rl-canli eklenir, gözler şarj
# gibi yavaşça nefes alır. JS yoksa, veri yoksa, alan yoksa ya da hareket azaltma açıksa logo durağan.
STIL_BASLIK = (".rl-k{fill:currentColor}.rl-g{fill:" + YESIL + "}"
               "@keyframes rl-sarj{0%,100%{opacity:1}50%{opacity:.55}}"
               "html.rl-canli .rl-g{animation:rl-sarj 2.4s ease-in-out infinite}"
               "@media (prefers-reduced-motion:reduce){html.rl-canli .rl-g{animation:none}}")
LOGO_JS = ('<script>(function(){if(!window.fetch)return;fetch("/robots/hareket.json",{cache:"no-store"})'
           '.then(function(r){return r.ok?r.json():null}).then(function(d){if(!d)return;'
           'var k=d.ajan&&typeof d.ajan.kosan=="number"?d.ajan.kosan:(typeof d.kosan=="number"?d.kosan:0),'
           'y=Date.parse(d.son_yazim),s=Date.parse(d.simdi);'
           'if(k>0&&y&&s&&s-y<=3600000)document.documentElement.classList.add("rl-canli")})'
           '.catch(function(){})})()</script>')


def baslik_svg(boy=32, sinif="rl", stil_ek="", on="rl"):
    """on: mask kimliklerinin öneki. Aynı sayfada iki işaret varsa (hukuk çerçevesi üst + alt) ikincisi ayrı önek alır:
    yinelenen id geçersiz HTML'dir (axe duplicate-id; şefin ikiz ölçümü 26 Eyl 17:24)."""
    s = ana_svg()
    ic = s[s.index("</style>") + len("</style>"):s.rindex("</svg>")]
    for eski, yeni in (("mgkarekafa", on + "-mk"), ("mgkare0", on + "-m0"), ("mgkare1", on + "-m1")):
        ic = ic.replace(eski, yeni)
    ic = ic.replace('class="kafa"', 'class="rl-k"').replace('class="kr"', 'class="rl-g"')
    if "mgkare" in ic or 'class="kafa"' in ic:
        dur("başlık işaretinde eski kimlik kaldı")
    return ('<svg class="%s" viewBox="0 0 100 100" aria-hidden="true" focusable="false" '
            'style="width:%dpx;height:%dpx;flex:none%s"><style>%s</style>%s</svg>' % (sinif, boy, boy, stil_ek, STIL_BASLIK, ic))


def isaret():
    """kur_ortak.ISARET'in olması gereken hâli: başlık işareti + canlı hâl betiği."""
    return baslik_svg() + LOGO_JS


def isaret_cerceve(ayak=False):
    """Hukuk çerçevesi (kur_cerceve): .rc-mark sınıfı yerinde kalır (CSS'i ölü kalmasın); renk bağlantınınkini alır."""
    svg = baslik_svg(24 if ayak else 32, "rl rc-mark", ";color:inherit", "rl-a" if ayak else "rl")
    return svg if ayak else svg + LOGO_JS


def ortak_isaret():
    """kur_ortak.ISARET, kur_ortak içe aktarılmadan (kur_musteri.isaret() ile aynı okuma): kur_insider başlığı için."""
    m = re.search(r"^ISARET='([^']+)'", (KUR / "kur_ortak.py").read_text(encoding="utf-8"), re.M)
    if not m:
        dur("kur_ortak.py içinde ISARET bulunamadı")
    return m.group(1)


IKON_BAG = ('<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">'
            '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">'
            '<link rel="icon" type="image/svg+xml" href="/icon.svg">')


# ——— dosyalar ——————————————————————————————————————————————————————————————————————————
def sha(p):
    return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()


def png_boyut_imza(veri):
    if veri[:8] != b"\x89PNG\r\n\x1a\n":
        return None, None, None
    w, h = struct.unpack(">II", veri[16:24])
    imza, i = None, 8
    while i + 8 <= len(veri):
        n, tip = struct.unpack(">I4s", veri[i:i + 8])
        if tip == b"tEXt":
            a, _, d = veri[i + 8:i + 8 + n].partition(b"\x00")
            if a == b"recla-kaynak":
                imza = d.decode("ascii", "replace")
        i += 12 + n
    return w, h, imza


def png_imzala(veri, imza):
    ihdr_son = 8 + 12 + struct.unpack(">I", veri[8:12])[0]
    ic = b"recla-kaynak\x00" + imza.encode("ascii")
    parca = struct.pack(">I", len(ic)) + b"tEXt" + ic + struct.pack(">I", binascii.crc32(b"tEXt" + ic) & 0xffffffff)
    return veri[:ihdr_son] + parca + veri[ihdr_son:]


def og_sablon():
    """1200×630: koyu zemin (logo zemine göre görünür; koyuda kafa ve kod da görünür) + varlık cümlesi."""
    logo = ana_svg().replace("<svg ", '<svg width="440" height="440" ', 1)
    return ('<!doctype html><html><head><meta charset="utf-8"><style>'
            'html,body{margin:0;width:1200px;height:630px;background:#1B1A17;color:#F6F4EF;'
            'font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Helvetica Neue",Helvetica,Arial,sans-serif;'
            '-webkit-font-smoothing:antialiased}'
            '.k{display:flex;align-items:center;gap:56px;height:630px;padding:0 80px;box-sizing:border-box}'
            '.l{flex:none;display:block}.ad{font-size:104px;font-weight:700;letter-spacing:-.03em;line-height:1}'
            '.v{margin-top:26px;font-size:34px;line-height:1.3;color:#C9C5BC;max-width:520px}'
            '</style></head><body><div class="k"><div class="l">' + logo + '</div>'
            '<div><div class="ad">Recla</div><div class="v">' + VARLIK + '</div></div></div></body></html>')


def og_imza():
    return hashlib.sha256(og_sablon().encode("utf-8")).hexdigest()[:16]


OG_JS = r"""
'use strict';
const path = require('path'); const fs = require('fs'); const os = require('os');
const KOK = process.env.ROBOT_NODE_KOK || path.join(os.homedir(), '.robot');
let chromium;
try { ({ chromium } = require(path.join(KOK, 'node_modules', 'playwright'))); }
catch (e) { console.log('ATLANDI: Playwright bulunamadı (' + KOK + ')'); process.exit(3); }
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p.setContent(fs.readFileSync(process.argv[2], 'utf8'), { waitUntil: 'load' });
  await p.screenshot({ path: process.argv[3], clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await b.close();
})().catch((e) => { console.log('HATA ' + e.message); process.exit(1); });
"""


def og_bas(hedef):
    with tempfile.TemporaryDirectory() as d:
        sablon, cikti, betik = (pathlib.Path(d) / a for a in ("og.html", "og.png", "og.js"))
        sablon.write_text(og_sablon(), encoding="utf-8")
        betik.write_text(OG_JS, encoding="utf-8")
        env = dict(os.environ)
        env.setdefault("PLAYWRIGHT_BROWSERS_PATH", str(pathlib.Path.home() / "Library" / "Caches" / "ms-playwright"))
        r = subprocess.run(["node", str(betik), str(sablon), str(cikti)], capture_output=True, text=True, timeout=120, env=env)
        if r.returncode != 0 or not cikti.exists():
            dur("og görseli basılamadı: " + (r.stdout + r.stderr).strip()[-400:])
        hedef.parent.mkdir(parents=True, exist_ok=True)
        hedef.write_bytes(png_imzala(cikti.read_bytes(), og_imza()))


def dosyalar():
    (HEDEF / "icon.svg").write_text(icon_svg(), encoding="utf-8")
    kayit = {"icon.svg": {"kaynak": "recla-logo-ana.svg", "kaynak_sha256": sha(ANA / "recla-logo-ana.svg")}}
    for site, kaynak in KOPYA.items():
        shutil.copyfile(ANA / kaynak, HEDEF / site)
        kayit[site] = {"kaynak": kaynak, "kaynak_sha256": sha(ANA / kaynak)}
    for site, (kaynak, n) in KUCULT.items():
        subprocess.run(["sips", "-z", str(n), str(n), str(ANA / kaynak), "--out", str(HEDEF / site)],
                       check=True, capture_output=True)
        kayit[site] = {"kaynak": kaynak, "kaynak_sha256": sha(ANA / kaynak), "islem": "sips -z %d %d" % (n, n)}
    og_bas(HEDEF / OG)
    kayit[OG] = {"kaynak": "og_sablon()", "imza": og_imza()}
    for site in kayit:
        kayit[site]["sha256"] = sha(HEDEF / site)
    SHA_DOSYA.write_text(json.dumps(kayit, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    for site, v in sorted(kayit.items()):
        print("  %-22s %s  ← %s" % (site, v["sha256"][:12], v["kaynak"]))
    return kayit


# ——— basılı sayfalar ———————————————————————————————————————————————————————————————————
DISLA = ("app/", "docs/", "outputs/", "test/", "public/", "infra/", "n8n", "supabase/", "tools/", "p/", "design_handoff")


def sayfalar(kok=None):
    kok = kok or HEDEF
    r = subprocess.run(["git", "ls-files", "*.html"], cwd=DEPO, capture_output=True, text=True, check=True)
    return [kok / a for a in r.stdout.split() if not a.startswith(DISLA) and (kok / a).exists()]


def yamala(s):
    """Tek sayfanın logo dizgeleri. (yeni metin, {kural: adet})."""
    n = {}
    def r(ad, eski, yeni):
        nonlocal s
        c = s.count(eski)
        if c:
            s = s.replace(eski, yeni); n[ad] = n.get(ad, 0) + c
    r("baslik", '<header class="ust giris">' + ESKI_ORTAK, '<header class="ust giris">' + isaret())
    r("baslik", '<header class="ust">' + ESKI_ORTAK, '<header class="ust">' + isaret())
    r("baslik", '<a class="rc-legal__brand" href="/">' + ESKI_CERCEVE, '<a class="rc-legal__brand" href="/">' + isaret_cerceve())
    r("ayak", '<div class="rc-legal__foot-brand">' + ESKI_CERCEVE, '<div class="rc-legal__foot-brand">' + isaret_cerceve(True))
    r("baslik", ESKI_RANDEVU, isaret())
    if IKON_BAG not in s:
        r("ikon", ESKI_IKON, IKON_BAG)
    r("og", ESKI_OG, OG_URL)
    for e in ESKI_LOGO:
        r("jsonld_logo", e, e.split("https://")[0] + LOGO_URL + '"')
    return s, n


def yama():
    top = {}
    for p in sayfalar():
        s, n = yamala(p.read_text(encoding="utf-8"))
        if n:
            p.write_text(s, encoding="utf-8")
            print("  %-42s %s" % (p.relative_to(HEDEF), " · ".join("%s %d" % kv for kv in sorted(n.items()))))
        for k, v in n.items():
            top[k] = top.get(k, 0) + v
    print("  toplam:", " · ".join("%s %d" % kv for kv in sorted(top.items())))
    return top


def tarih():
    """Logo sayfanın içeriğini değiştirdi → sayfanın tarih beyanı (dateModified) sayfa_tarihi()'ne çekilir (tek kaynak kuralı,
    kur_cerceve --tarih-denetle). Sitemap lastmod ve hukuk sayfalarının "Son güncelleme"si kur_cerceve'nin kendi adımıdır."""
    sys.path.insert(0, str(KUR))
    from kur_ortak import tarih_beyanlari, tarih_yaz, sayfa_tarihi
    for p in sayfalar():
        s = p.read_text(encoding="utf-8")
        if not tarih_beyanlari(s):
            continue
        rel = p.relative_to(HEDEF).as_posix()
        y, _ = tarih_yaz(s, sayfa_tarihi(rel, s))
        if y != s:
            p.write_text(y, encoding="utf-8"); print("  tarih:", rel)


# ——— denetim (fişin kırmızı örnekleri) ———————————————————————————————————————————————————
def denetle(kok=None, ana_var=None):
    kok = kok or HEDEF
    if ana_var is None:                       # ölçüm kökü yoksa (başka makine) marka karşılaştırması atlanır, site kayıtları yine ölçülür
        ana_var = (ANA / "recla-logo-ana.svg").exists()
    kusur, say = [], {"sayfa": 0, "logo": 0, "jsonld_logo": 0, "og": 0}
    for p in sayfalar(kok):
        s = p.read_text(encoding="utf-8")
        a = p.relative_to(kok).as_posix()
        say["sayfa"] += 1
        if re.search(r">\s*Rc\s*<", s):
            kusur.append("%s: eski 'Rc' işareti" % a)
        bas = re.search(r'<header\b[^>]*>(.*?)</header>', s, re.S)
        if bas and UCGEN in bas.group(1):
            kusur.append("%s: başlıkta eski üçgen işaret" % a)
        if 'class="rl' in s:
            say["logo"] += 1
        cift = sorted({i for i in re.findall(r'id="(rl[^"]*)"', s) if s.count('id="%s"' % i) > 1})
        if cift:
            kusur.append("%s: yinelenen logo kimliği %s" % (a, cift[:3]))
        for bag in re.findall(r'<(?:link|meta)\b[^>]*(?:icon|og:image")[^>]*>', s):
            if "Bilinc" in bag or "marka/" in bag or "file:" in bag or "/Users/" in bag:
                kusur.append("%s: simge yolu site dışı: %s" % (a, bag[:90]))
        for e in ESKI_LOGO:
            if e in s:
                kusur.append("%s: JSON-LD logo eski (icon.svg)" % a)
        say["jsonld_logo"] += s.count('"logo":"' + LOGO_URL + '"') + s.count('"logo": "' + LOGO_URL + '"')
        say["og"] += s.count(OG_URL)
        if ESKI_OG in s:
            kusur.append("%s: og-cover eski" % a)
    for yol in ("tools/kur/ortak.css",):
        if "--vurgu:" + VURGU not in (kok / yol).read_text(encoding="utf-8"):
            kusur.append("%s: site vurgusu %s değişmiş" % (yol, VURGU))
    for a in ("manifest.webmanifest", "sw.js"):
        t = (kok / a).read_text(encoding="utf-8")
        if "Bilinc" in t or "/Users/" in t:
            kusur.append("%s: site dışı yol" % a)
    kayit = json.loads(SHA_DOSYA.read_text(encoding="utf-8"))
    for site, v in kayit.items():
        f = kok / site
        if not f.exists() or sha(f) != v["sha256"]:
            kusur.append("%s: sha256 kayıtla aynı değil" % site)
        if ana_var and "kaynak_sha256" in v and (ANA / v["kaynak"]).exists() and sha(ANA / v["kaynak"]) != v["kaynak_sha256"]:
            kusur.append("%s: marka zinciri çıktısı değişmiş (%s)" % (site, v["kaynak"]))
        if site in KOPYA and ana_var and (ANA / KOPYA[site]).exists() and sha(f) != sha(ANA / KOPYA[site]):
            kusur.append("%s: zincir çıktısıyla bayt aynı değil" % site)
    if ana_var and (ANA / "recla-logo-ana.svg").exists():
        if (kok / "icon.svg").read_text(encoding="utf-8") != icon_svg():
            kusur.append("icon.svg ana logodan türemiyor")
    w, h, imza = png_boyut_imza((kok / OG).read_bytes())
    if (w, h) != (1200, 630):
        kusur.append("%s %s×%s, 1200×630 olmalı" % (OG, w, h))
    if ana_var and imza != og_imza():
        kusur.append("%s şablon imzası %s ≠ %s" % (OG, imza, og_imza()))
    return kusur, say


def sina():
    """Kırmızı: her kırmızı örnek bir kopyada tek tek enjekte edilir, denetim DURMALI. Yeşil: temiz kopya geçmeli."""
    sonuc = []
    with tempfile.TemporaryDirectory() as d:
        kopya = pathlib.Path(d) / "k"
        shutil.copytree(HEDEF, kopya, ignore=shutil.ignore_patterns(".git", "node_modules", "app", "docs", "outputs", "supervise-*"))
        k0, _ = denetle(kopya)
        sonuc.append(("yeşil: temiz kopya", not k0, k0[:3]))
        def enjekte(ad, dosya, eski, yeni):
            f = kopya / dosya; t = f.read_text(encoding="utf-8") if f.suffix != ".png" else None
            yedek = f.read_bytes()
            if t is None:
                f.write_bytes(yedek + b"\0")
            else:
                if eski not in t:
                    sonuc.append((ad, False, ["enjeksiyon yeri yok"])); return
                f.write_text(t.replace(eski, yeni, 1), encoding="utf-8")
            k, _ = denetle(kopya)
            sonuc.append(("kırmızı: " + ad, bool(k), k[:1]))
            f.write_bytes(yedek)
        enjekte("başlıkta eski üçgen", "index.html", '<header class="ust giris">', '<header class="ust giris">' + ESKI_ORTAK)
        enjekte("eski Rc", "hakkimizda.html", "<body", '<body><svg><text>Rc</text></svg')
        enjekte("PNG sha256", "apple-touch-icon.png", None, None)
        enjekte("site dışı yol", "kvkk.html", 'href="/icon.svg"', 'href="/Users/x/Bilinc/recla/marka/logo-ana/recla-logo-ana.svg"')
        enjekte("JSON-LD eski logo", "yatirimci.html", '"logo":"' + LOGO_URL + '"', ESKI_LOGO[0])
        enjekte("#C85A3A değişti", "tools/kur/ortak.css", "--vurgu:" + VURGU, "--vurgu:#34C759")
    for ad, gecti, ayr in sonuc:
        print("  %s %s %s" % ("✓" if gecti else "✗", ad, ("· " + ayr[0]) if ayr else ""))
    return all(g for _, g, _ in sonuc)


if __name__ == "__main__":
    a = sys.argv[1:] or ["--denetle"]
    if "--dosyalar" in a:
        dosyalar()
    if "--yama" in a:
        yama()
    if "--tarih" in a:
        tarih()
    if "--sina" in a:
        sys.exit(0 if sina() else 1)
    if "--denetle" in a:
        kusur, say = denetle()
        print("  " + " · ".join("%s %d" % kv for kv in say.items()))
        for x in kusur:
            print("  ✗", x)
        print("  denetim:", "GEÇTİ" if not kusur else "KALDI (%d)" % len(kusur))
        sys.exit(1 if kusur else 0)
