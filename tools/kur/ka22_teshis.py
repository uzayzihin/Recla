"""KA22 · DKS §AX + §AY-ek (13 Eki 2026): sitedeki teşhis CTA'ları /teshis opt-in formuna, düğme metni main'in onaylı A3'üne, formda web
sitesi adresi. Yeni copy yazılmaz: düğme metni main'in onaylı metni ("On beş dakikalık ücretsiz teşhisi al", 29 Eyl kuralı, zincir-vaka
testi), alan adı DKS §AY-ek AYe1'in birebir metni ("Web sitenizin adresi" + "Sitem yok"; aday, SM süreci onaylarsa değişir).
  1 · kök sayfalar: href="/m/app?teshis=1" → href="/teshis" (§AX1; /m/app'in "Google ile devam et" adımı gerçek oturum açmıyordu)
  2 · kök sayfalar + tembel sözlükler: "İşletme profilini aç, ücretsiz teşhisi başlat" → A3 (§AX3, §Y düzeltmesi); EN = A3'ün EN'i
  3 · /teshis formu: site adresi alanı + "Sitem yok" kutusu (§AY-ek AYe1); gönderim betiği teshis/prototip-form.js'in yorumsuz kopyası
      içerik adresli /_js/<özet>.js olarak yenilenir, onu yükleyen bütün kök sayfalarda adres güncellenir
  4 · assets/magician.css: telefonda tek satır kuralı (c1b07188) yeni hedefe
Sözlük adları içerik özetidir (ka22_cumle._yaz_dil): değişen sözlük yeni ada taşınır (git mv, silme 0). İdempotent.
  python3 tools/kur/ka22_teshis.py --say | --uygula | --sina"""
import hashlib, json, pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / "tools/kur"))

ESKI_HEDEF, YENI_HEDEF = "/m/app?teshis=1", "/teshis"
DUGME_ESKI = "İşletme profilini aç, ücretsiz teşhisi başlat"
# Google işletme profili sayfasının istisnası (kur_magician_ek.DUGME_SAYFA, 9 Eki: "İşletme profilini aç" sayfa konusuyla karışıyordu): A3'te
# karışma yok, "Üye ol" hesapsız akışla çelişir (denetçi #173 §AX) → aynı A3
DUGME_ESKILER = [DUGME_ESKI, "Üye ol, ücretsiz teşhisi başlat", "On beş dakikalık ücretsiz teşhisi al"]   # son: §AX3'ün ilk uygulaması
EN_ESKILER = ["Open business profile, start free diagnosis", "Sign up, start the free diagnosis", "Get the free fifteen-minute diagnosis"]
DUGME_TR, DUGME_EN = "Ücretsiz teşhisi başlat", "Start the free diagnosis"   # DKS §AX-düzeltme (13 Eki, şef e4f37a21): §AX3'ün A3 metni yanlıştı
SITE_TR, SITE_EN = "Web sitenizin adresi", "Your website address"
YOK_TR, YOK_EN = "Sitem yok", "I don't have a website"
# istemci deseni sunucunun (api/teshis.js siteNormalle) alt kümesi: harf/rakam/tire etiketleri, harfli uzantı (IP ve "_" istemcide durur;
# denetçi #173: önce istemci geçirip sunucu 400 veriyordu). HTML pattern v bayrağıyla derlenir.
SITE_DESEN_ESKI = r"(https?:\/\/)?[^\s\/@]+\.[^\s\/@]{2,}(\/\S*)?"
SITE_DESEN = r"(https?:\/\/)?([\p{L}\p{N}\-]+\.)+[\p{L}\-]{2,}(\/\S*)?"
SITE_BLOK = ('<label for="t-site"><span data-i18n="ksite">' + SITE_TR + '</span></label>'
             '<input id="t-site" name="site_adresi" type="text" required autocomplete="url" inputmode="url" maxlength="200" '
             'pattern="' + SITE_DESEN.replace("\\", "\\") + '" enterkeyhint="next">'
             '<label class="kutu"><input type="checkbox" name="sitem_yok" value="1"><span><span data-i18n="ksiteyok">' + YOK_TR + '</span></span></label>')
ISLETME_INPUT = re.compile(r'(<input id="t-is" name="isletme"[^>]*>)')
FORM_KAYNAK = "teshis/prototip-form.js"
CSS = "assets/magician.css"
HARIC = ("old/", "m/", "_arsiv/", "tools/", "test/", "supabase/", "docs/", "palet/", "pb/", "node_modules/", "outputs/")


# 13 Eki 2026 (/teshis v6 KOD): teshis/index.html artık tools/kur/kur_teshis_form.py'den basılır (onaylı prototip v6; eski tek adımlı
# form + /_js kopyası yok). Bu dönüştürücü onu eski forma göre değiştirmesin (site alanı ekleme · betik adresi) diye kapsam dışı; bağ ve
# düğme metni kuralları yeni sayfada da geçerli: test/teshis-v6.test.mjs + üreticinin --denetle'si korur.
URETILEN = ("teshis/index.html",)


def kok_sayfalar():
    return [r for r in subprocess.check_output(["git", "-C", str(K), "ls-files", "*.html"], text=True).split()
            if not r.startswith(HARIC) and r not in URETILEN]


def js_kucuk(yol):
    """kur_magician.js_yorumsuz ile aynı (modül içe aktarılmaz: ölçüm kökünü okur); _js_kod … js_yorumsuz bölümü çalıştırılır."""
    src = (K / "tools/kur/kur_magician.py").read_text(encoding="utf-8")
    ns = {"re": re, "json": json}
    exec(src[src.index("def _js_kod("):src.index("\ndef _json_al")], ns)
    k = ns["js_yorumsuz"]((K / yol).read_text(encoding="utf-8"))
    return hashlib.sha1(k.encode()).hexdigest()[:10], k


def sayfa_cevir(r, h, form_oz=None):
    """Bir kök sayfaya 1-3. Dönüş (yeni, sayım)."""
    n = {"hedef": h.count('href="%s"' % ESKI_HEDEF), "dugme": h.count(DUGME_ESKI), "form": 0, "betik": 0}
    n["dugme"] = sum(h.count(x) for x in DUGME_ESKILER)
    h = h.replace('href="%s"' % ESKI_HEDEF, 'href="%s"' % YENI_HEDEF).replace('pattern="%s"' % SITE_DESEN_ESKI, 'pattern="%s"' % SITE_DESEN)
    for x in DUGME_ESKILER:
        h = h.replace(x, DUGME_TR)
    if r == "teshis/index.html" and 'name="site_adresi"' not in h:
        h, n["form"] = ISLETME_INPUT.subn(lambda m: m.group(1) + SITE_BLOK, h, count=1)
    if form_oz:
        eski = set(re.findall(r'src="/_js/([0-9a-f]{10})\.js"', h)) & set(form_oz[1])
        for oz in eski:
            if oz != form_oz[0]:
                h = h.replace('src="/_js/%s.js"' % oz, 'src="/_js/%s.js"' % form_oz[0]); n["betik"] += 1
    return h, n


def form_betik_ozleri():
    """Form betiğinin bütün yayınlanmış kopyaları: içinde 'form[data-teshis]' geçen /_js dosyaları."""
    return sorted(p.stem for p in (K / "_js").glob("*.js") if 'form[data-teshis]' in p.read_text(encoding="utf-8"))


def sozluk_cevir(tr, en, ad):
    deg = 0
    for k, v in list(tr.items()):
        if v in DUGME_ESKILER:
            tr[k] = DUGME_TR; deg += 1
            if k in en: en[k] = DUGME_EN
        elif any(x in v for x in DUGME_ESKILER):
            for x in DUGME_ESKILER:
                v = v.replace(x, DUGME_TR)
            tr[k] = v; deg += 1
        if ESKI_HEDEF in tr[k]:
            tr[k] = tr[k].replace(ESKI_HEDEF, YENI_HEDEF); deg += 1
        if k in en and ESKI_HEDEF in en[k]:
            en[k] = en[k].replace(ESKI_HEDEF, YENI_HEDEF); deg += 1
    if ad and "ksite" not in tr:
        tr["ksite"], en["ksite"], tr["ksiteyok"], en["ksiteyok"] = SITE_TR, SITE_EN, YOK_TR, YOK_EN; deg += 1
    return deg


def css_cevir(t):
    return t.replace('a.pill[href^="%s"]' % ESKI_HEDEF, 'a.pill[href="%s"]' % YENI_HEDEF).replace(
        'a.pill.vurgu[href^="%s"]' % ESKI_HEDEF, 'a.pill.vurgu[href="%s"]' % YENI_HEDEF)


def calis(uygula):
    from ka22_cumle import _oku_dil, _yaz_dil
    toplam = {"hedef": 0, "dugme": 0, "form": 0, "betik": 0, "sozluk": 0, "css": 0, "sayfa": 0}
    oz_yeni, kucuk = js_kucuk(FORM_KAYNAK)
    eskiler = form_betik_ozleri()
    sayfa = {r: (K / r).read_text(encoding="utf-8") for r in kok_sayfalar()}
    yeni = {}
    for r, h in sayfa.items():
        y, n = sayfa_cevir(r, h, (oz_yeni, eskiler + [oz_yeni]))
        for a in ("hedef", "dugme", "form", "betik"):
            toplam[a] += n[a]
        if y != h:
            yeni[r] = y; toplam["sayfa"] += 1
    form_dil = set(re.findall(r"/_dil/([0-9a-f]{10})\.js", yeni.get("teshis/index.html", sayfa.get("teshis/index.html", ""))))
    ozler = sorted({m for h in list(yeni.values()) + list(sayfa.values()) for m in re.findall(r"/_dil/([0-9a-f]{10})\.js", h)})
    ad_degis = {}
    for oz in ozler:
        tr, en = _oku_dil(oz)
        d = sozluk_cevir(tr, en, oz in form_dil)
        if not d:
            continue
        toplam["sozluk"] += d
        yeni_oz, govde = _yaz_dil(tr, en)
        ad_degis[oz] = (yeni_oz, govde)
    css = (K / CSS).read_text(encoding="utf-8"); css_y = css_cevir(css); toplam["css"] = int(css_y != css)
    js_var = (K / "_js" / ("%s.js" % oz_yeni)).exists()
    if uygula:
        if not js_var:
            (K / "_js" / ("%s.js" % oz_yeni)).write_text(kucuk, encoding="utf-8")
        for oz, (yoz, govde) in ad_degis.items():
            if yoz != oz:
                subprocess.run(["git", "-C", str(K), "mv", "_dil/%s.js" % oz, "_dil/%s.js" % yoz], check=True)
            (K / "_dil" / ("%s.js" % yoz)).write_text(govde, encoding="utf-8")
        for r in sayfa:
            h = yeni.get(r, sayfa[r]); h0 = h
            for oz, (yoz, _) in ad_degis.items():
                h = h.replace("/_dil/%s.js" % oz, "/_dil/%s.js" % yoz).replace('__rcDil["%s"]' % oz, '__rcDil["%s"]' % yoz)
            if h != sayfa[r] or h != h0:
                (K / r).write_text(h, encoding="utf-8")
        if css_y != css:
            (K / CSS).write_text(css_y, encoding="utf-8")
    toplam["js_yeni"] = 0 if js_var else 1
    return toplam


def say():
    """Kalan: kök sayfalarda eski hedef / eski düğme, formda site alanı yok, form sayfası eski betik kopyasını yüklüyor."""
    oz_yeni, _ = js_kucuk(FORM_KAYNAK)
    kalan = []
    for r in kok_sayfalar():
        h = (K / r).read_text(encoding="utf-8")
        if ESKI_HEDEF in h or any(x in h for x in DUGME_ESKILER) or SITE_DESEN_ESKI in h:
            kalan.append(r)
        if r == "teshis/index.html" and ('name="site_adresi"' not in h or 'src="/_js/%s.js"' % oz_yeni not in h):
            kalan.append(r + " (form)")
    return kalan


def sina():
    hata = []
    h = ('<a class="pill" href="/m/app?teshis=1"><span data-i18n="c56">İşletme profilini aç, ücretsiz teşhisi başlat</span></a>'
         '<a href="/m/app">/m/app</a><a href="/teshis/takip">takip</a>')
    y, n = sayfa_cevir("x.html", h)
    if y != ('<a class="pill" href="/teshis"><span data-i18n="c56">' + DUGME_TR + '</span></a>'
             '<a href="/m/app">/m/app</a><a href="/teshis/takip">takip</a>'):
        hata.append("sayfa: " + y)
    f = '<form data-teshis><input id="t-is" name="isletme" type="text" required><input id="t-ep" name="eposta"></form>'
    y, n = sayfa_cevir("teshis/index.html", f)
    if n["form"] != 1 or 'name="site_adresi"' not in y or y.index('name="site_adresi"') > y.index('name="eposta"') or 'name="web"' in SITE_BLOK:
        hata.append("form: " + y)
    if sayfa_cevir("teshis/index.html", y)[0] != y:
        hata.append("form idempotent değil")
    tr, en = {"c56": DUGME_ESKI, "x": "Başka"}, {"c56": "Open business profile, start free diagnosis", "x": "Other"}
    sozluk_cevir(tr, en, True)
    if (tr["c56"], en["c56"], tr["x"], en["x"], tr["ksite"], en["ksiteyok"]) != (DUGME_TR, DUGME_EN, "Başka", "Other", SITE_TR, YOK_EN):
        hata.append("sözlük: %r %r" % (tr, en))
    c = ':root a.pill[href^="/m/app?teshis=1"]:not(.vurgu){x}'
    if css_cevir(c) != ':root a.pill[href="/teshis"]:not(.vurgu){x}':
        hata.append("css")
    y2, _ = sayfa_cevir("x.html", '<a href="/teshis">Üye ol, ücretsiz teşhisi başlat</a><input pattern="%s">' % SITE_DESEN_ESKI)
    if y2 != '<a href="/teshis">%s</a><input pattern="%s">' % (DUGME_TR, SITE_DESEN):
        hata.append("istisna/desen: " + y2)
    print("sina:", "GEÇTİ" if not hata else "KALDI"); [print("  ", x) for x in hata]
    return not hata


def main():
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    if "--say" in sys.argv:
        k = say(); print("kalan %d sayfa" % len(k)); [print("  ", x) for x in k[:20]]
        sys.exit(0 if not k else 1)
    print(json.dumps(calis("--uygula" in sys.argv), ensure_ascii=False))
    if "--uygula" in sys.argv:
        k = say(); print("kalan %d sayfa" % len(k))


if __name__ == "__main__":
    main()
