# -*- coding: utf-8 -*-
"""Öncesi · sonrası vaka sayfası · /vaka/oncesi-sonrasi (Vaka sayfası robotu · şef 06ca9f03'nin işçisi · 28 Eyl 2026).

Kaynak : tools/kur/vaka-oncesi-sonrasi.json                          (satırlar; elle sayı yok, her değer kanıttan doğrulanır)
Kanıt  : $RECLA_OLCUM_KOK/<satırın once_iz / sonra_iz dosyası>         (yalnız OKUNUR; dosya adı sayfaya basılmaz)
Hedef  : $RECLA_HEDEF/vaka/oncesi-sonrasi/index.html + sitemap.xml satırı

Ders: vaka düzeni 01KYKP0G1GB762WSW12NW9SX24 (How to Showcase a Case Study, profit-systems) vtt:217 "So number one,
introduction, a quick overview of who the" · :235 "Number three, the challenge." · :292 "the solution." · :355 "the achieved
results." · :376 "I want to see the before and after." · :379 "It needs to be measurable because" · :817 "you can consider
just making the name anonymous." Sahte vaka yasağı XJUqWH34 ASR:14 "I don't recommend any of you do fake case studies."

KAPILAR (biri düşerse HİÇBİR dosya yazılmaz, çıkış kodu 0 değil):
  kanıt · her satırın önce ve sonra değeri kanıt dosyasından okunur ya da kanıttaki birebir dizgede geçer; tutmazsa DURUR ·
  dürüstlük · değerde ████ ya da "ölçül" geçerse DURUR (ölçülmemiş satır sayfaya girmez) · yön · önce = sonra ise yön "ayni",
  değilse "ayni" olamaz · kur_vaka'nın sayfa kapıları (em dash · araç adı · kişisel veri · dosya adı · kayıt dizini · tek h1 ·
  css · hareket · çip · künye · terim) · başlık/açıklama uzunluğu.
Müşteri adı: yalnız kendi işi (Recla'nın sahibi şirket ve Recla); başka müşteri satırı bu dosyaya izinsiz girmez.
Müşteri portallarına bağlantı YOK (kur_portal: "başka sayfadan bağlantı verilmez").

python3 tools/kur/kur_vaka_oncesi.py            # bas (sonra: python3 tools/kur/kur_vaka.py --dizin → /vaka listesi)
python3 tools/kur/kur_vaka_oncesi.py --sina     # kırmızı / yeşil (geçici dizinde; depoya yazmaz)
"""
import os, sys, re, json, copy, pathlib, tempfile, shutil
import tek_dil as TD   # tek tasarım dili: sözleşme işareti yazmadan hemen önce (TEK-DIL.md §3 K3)
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kur_vaka as V
import kur_ortak as O
from kur_ortak import _OLCUM_KOK, DEPO, _AY, k, giris, meta, kafa, ld, ust, KIM, HAREKET, JS_ISARET, KURUM, Metin, kunye

VERI = pathlib.Path(__file__).resolve().parent / "vaka-oncesi-sonrasi.json"
HEDEF = pathlib.Path(os.environ.get("RECLA_HEDEF", DEPO))
SLUG = "oncesi-sonrasi"
CIKTI = pathlib.Path("vaka") / SLUG / "index.html"
URL = V.SITE + "/vaka/" + SLUG
YON = {"iyi": "iyileşti", "kotu": "kötüleşti", "ayni": "değişmedi"}
YASAK_DEGER = re.compile("█|ölçül|ÖLÇÜL", re.I)
YASAK_SAYFA = re.compile("\u2588|ölçülmedi|ölçülemedi|ÖLÇÜLMEDİ|ÖLÇÜLEMEDİ")
# Sayfaya özgü ek kaynak izi (kimlikler3.js'e YAZILMAZ: o sözlük ~40 sayfaya gömülü, değişirse hepsi bayatlar ve
# kur_cerceve --tarih-sina düşer; ölçüldü 28 Eyl 22:4x). Adlar kimlik_ekle.py'nin ham künyeden türettiği adla birebir.
EK_KIMLIK = {
    "01KYKP0G1GB762WSW12NW9SX24": "How to Showcase a Case Study · Moneybag Extras · Profit Systems",
    "01M2JG0GSFXP8C8MCFX5BVW9QR": "Web & Sever MCPs Part II: Making A Website Useable via Visitor AI Agents · Weekly Workshop · AI Automation",
}
BAS_KIM = "window.RC_KIMLIK = {"


def kim_ekli():
    """KIM + EK_KIMLIK (yalnız bu sayfada). Sözlükte zaten olan kimlik ikinci kez yazılmaz."""
    if KIM.count(BAS_KIM) != 1:
        dur("KIM biçimi değişti: '%s' bir kez değil" % BAS_KIM)
    var = O.kimlik_sozlugu()
    ek = {i: a for i, a in EK_KIMLIK.items() if i not in var}
    if not ek:
        return KIM, var
    parca = ", ".join("%s: %s" % (json.dumps(i), json.dumps(a, ensure_ascii=False)) for i, a in ek.items())
    return KIM.replace(BAS_KIM, BAS_KIM + parca + ", ", 1), dict(var, **ek)


VO_CSS = """
.vo-ozet{display:grid;gap:12px;margin-top:16px}
@media (min-width:720px){.vo-ozet{grid-template-columns:1fr 1fr}}
.vo-ozet a{display:block;padding:16px;border-radius:18px;background:var(--kart);box-shadow:var(--golge);text-decoration:none;color:inherit}
.vo-ozet b{display:block;font-size:17px;line-height:1.35}
.vo-ozet span{display:block;margin-top:6px;font-size:15px;line-height:1.55;color:var(--soluk)}
.vo-tarih{font-size:14.5px;color:var(--soluk)}
.vo-yon{font-weight:600}
.hero .vaka-rozet{margin-top:14px}
"""


class Durdu(V.VakaDurdu):
    """Kanıt, dürüstlük ya da sayfa kapısı düştü. Hiçbir dosya yazılmadı."""


def dur(m):
    raise Durdu("kur_vaka_oncesi: " + m + ". BASILMADI")


# --- KANIT ----------------------------------------------------------------------------------------------------------
def kanit_oku(iz, kok):
    """(değer ya da None, kanıt metni). None: dizge türü; değer yerine dizgenin varlığı sınanır."""
    f = pathlib.Path(kok) / iz["dosya"]
    if not f.is_file():
        dur("kanıt dosyası yok: %s" % iz["dosya"])
    t = f.read_text(encoding="utf-8")
    if "dizge" in iz:
        if iz["dizge"] not in t:
            dur("kanıtta birebir dizge yok: %r (%s)" % (iz["dizge"], iz["dosya"]))
        return None, iz["dizge"]
    if "kategori" in iz:
        s = json.loads(t)["categories"][iz["kategori"]]["score"]
        return str(round(s * 100)), t
    for l in t.splitlines():
        if l.startswith("{"):
            d = json.loads(l)
            if d.get("dil") == iz["dil"]:
                v = d[iz["alan"]]
                if iz.get("say"):
                    return str(len(v)), t
                if isinstance(v, bool):
                    return ("evet" if v else "hayır"), t
                return str(v), t
    dur("kanıtta '%s' dili satırı yok: %s" % (iz.get("dil"), iz["dosya"]))


def satir_dogrula(vk, s, kok):
    for taraf in ("once", "sonra"):
        deger = s.get(taraf)
        if not isinstance(deger, str) or not deger.strip():
            dur("%s · %s: %s değeri boş" % (vk["kimlik"], s.get("olcut"), taraf))
        if YASAK_DEGER.search(deger):
            dur("dürüstlük: %s · %s: %s değeri ölçülmemiş (sayfaya girmez)" % (vk["kimlik"], s["olcut"], taraf))
        g, metin = kanit_oku(s[taraf + "_iz"], kok)
        if g is not None and g != deger:
            dur("kanıt: %s · %s: %s sayfada %r, kanıtta %r" % (vk["kimlik"], s["olcut"], taraf, deger, g))
        if g is None:
            for sayi in re.findall(r"\d+", deger):
                if sayi not in metin:
                    dur("kanıt: %s · %s: %s değerindeki %s kanıt dizgesinde yok" % (vk["kimlik"], s["olcut"], taraf, sayi))
    if s.get("yon") not in YON:
        dur("%s · %s: yön %r bilinmiyor" % (vk["kimlik"], s["olcut"], s.get("yon")))
    if (s["once"] == s["sonra"]) != (s["yon"] == "ayni"):
        dur("yön: %s · %s: önce %r sonra %r ama yön %r" % (vk["kimlik"], s["olcut"], s["once"], s["sonra"], s["yon"]))
    for i in s.get("iz", []):
        if not isinstance(i, str):
            dur("kaynak izi dizge değil")


def veri_oku(yol=VERI, kok=_OLCUM_KOK):
    d = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    vakalar = d.get("vakalar") or []
    if not vakalar:
        dur("vaka yok")
    for vk in vakalar:
        for a in ("kimlik", "baslik", "site", "site_url", "kim", "sorun", "yapilan", "once", "sonra", "yontem", "satirlar"):
            if not vk.get(a):
                dur("%s: '%s' boş" % (vk.get("kimlik"), a))
        if vk["once"]["tarih"] >= vk["sonra"]["tarih"]:
            dur("%s: sonra tarihi önce tarihinden sonra değil" % vk["kimlik"])
        for s in vk["satirlar"]:
            satir_dogrula(vk, s, kok)
    return vakalar


# --- HTML -----------------------------------------------------------------------------------------------------------
esc, attr = V.esc, V.attr


def tarih(t):
    return "%s, %s" % (V.tarih_uzun_tr(t["tarih"]), t["saat"])


def sayim(vk):
    n = {y: sum(1 for s in vk["satirlar"] if s["yon"] == y) for y in YON}
    return " · ".join("%d %s" % (n[y], YON[y]) for y in YON if n[y])


def tablo(vk, no):
    tid = "t-%s" % vk["kimlik"]
    th = "".join('<th scope="col">%s</th>' % h for h in ("Ölçüt", "Önce", "Sonra", "Sonuç", "Kaynak izi"))
    tr = []
    for s in vk["satirlar"]:
        # Satıra özgü iz yoksa önce-sonra ölçütünün kendi dersi (vtt:376 "I want to see the before and after.").
        iz = k(*s["iz"]) if s.get("iz") else k("01KYKP0G1GB762WSW12NW9SX24")
        tr.append('<tr><td class="uzun" data-etiket="Ölçüt"><span>%s</span></td><td data-etiket="Önce"><span>%s</span></td>'
                  '<td data-etiket="Sonra"><span>%s</span></td><td data-etiket="Sonuç"><span class="vo-yon">%s</span></td>'
                  '<td class="ders" data-etiket="Kaynak izi"><span>%s</span></td></tr>'
                  % (esc(s["olcut"]), esc(s["once"]), esc(s["sonra"]), YON[s["yon"]], iz))
    notlar = "".join('<p class="not">%s: %s</p>' % (esc(s["olcut"]), esc(s["not"])) for s in vk["satirlar"] if s.get("not"))
    return ('<h3 id="%s">Önce ve sonra</h3><p class="vo-tarih">Önce: <time datetime="%s">%s</time> · Sonra: '
            '<time datetime="%s">%s</time></p><table class="vaka-tablo" aria-labelledby="%s"><thead><tr>%s</tr></thead>'
            '<tbody>%s</tbody></table>%s'
            % (tid, vk["once"]["tarih"], esc(tarih(vk["once"])), vk["sonra"]["tarih"], esc(tarih(vk["sonra"])), tid, th,
               "".join(tr), notlar))


def vaka_html(vk, no):
    yap = "".join("<li>%s</li>" % esc(x) for x in vk["yapilan"])
    return ('<section class="bolum" id="%s"><h2>%s</h2><p class="vo-tarih">Site: <a href="%s" rel="noopener">%s</a> · %s</p>'
            '<h3>Kim</h3><p>%s</p><h3>Sorun</h3><p>%s</p><h3>Yapılan</h3><ol class="liste">%s</ol>%s'
            '<h3>Nasıl ölçüldü</h3><p>%s %s</p><p class="not">%s</p></section>'
            % (vk["kimlik"], esc(vk["baslik"]), attr(vk["site_url"]), esc(vk["site"]), esc(sayim(vk)),
               esc(vk["kim"]), esc(vk["sorun"]), yap, tablo(vk, no), esc(vk["yontem"]), k(*vk["kaynak_izi"]), V.KANIT_NOTU))


def sayfa_html(vakalar):
    n_satir = sum(len(v["satirlar"]) for v in vakalar)
    son = max(v["sonra"]["tarih"] for v in vakalar)
    title = "Öncesi ve sonrası: ölçülmüş işler · Recla vakaları"
    desc = ("Recla robotlarının yaptığı işlerin öncesi ve sonrası, aynı yöntemle ölçülmüş satırlarla: iyileşen, kötüleşen ve "
            "değişmeyen hepsi yazılı; ölçülmeyen yok.")
    ozet = "".join('<a href="#%s"><b>%s</b><span>%s · %d ölçülmüş satır</span></a>'
                   % (v["kimlik"], esc(v["baslik"]), esc(sayim(v)), len(v["satirlar"])) for v in vakalar)
    govde = ('<nav class="iz" aria-label="Sayfa yolu"><ol><li><a href="/">recla.app</a></li><li><a href="/vaka">vaka</a></li>'
             '<li aria-current="page">öncesi ve sonrası</li></ol></nav><section class="hero">'
             + "<h1%s>Öncesi ve sonrası: ölçülmüş işler</h1>" % giris(1)
             + '<p class="alt"%s>Her satırda iki ölçüm var: işten önce ve işten sonra, aynı yöntemle. Kötüleşen ve değişmeyen '
               'satır da yazılır; ölçülmemiş hiçbir sonuç bu sayfaya girmez. %s</p>' % (giris(2), k("XJUqWH34"))
             + '<p class="alt"%s>Her vaka aynı düzende: kim, sorun, yapılan, önce ve sonra, nasıl ölçüldü. %s</p>'
               % (giris(3), k("01KYKP0G1GB762WSW12NW9SX24"))
             + '<p class="alt"%s>Bu sayfadaki iki iş Recla\'nın ve sahibi şirketin kendi siteleri. Müşteri vakaları yalnız '
               'müşterinin onayıyla ad taşır. %s</p>' % (giris(4), k("VD3XtFoP"))
             + '<p class="vaka-rozet"><time datetime="%s">Son ölçüm: %s</time> <span class="rozetli" role="note">%d vaka · '
               '%d ölçülmüş satır</span></p>' % (son, esc(V.tarih_uzun_tr(son)), len(vakalar), n_satir)
             + '<p class="vaka-lejant">%s %s</p>' % (esc(V.LEJANT_TR + " " + V.IZ_NASIL_TR), k("SJ9l98kf"))
             + '</section><section class="bolum"><h2>İki iş, tek bakışta</h2><div class="vo-ozet">%s</div></section>' % ozet
             + "".join(vaka_html(v, i) for i, v in enumerate(vakalar))
             + '<section class="bolum"><h2>Bu iki site nasıl bağlı</h2><p>PCS Yazılım şirkettir ve özel yazılım projelerini '
               'üstlenir: <a href="https://www.pcssoft.org/tr" rel="noopener">pcssoft.org</a>. Recla onun ürünüdür: işletmenin '
               'müşteri kaçağını teşhis eder, robotlarını kurar ve bu sitede çalışır. Öteki vakalar <a href="/vaka">vaka '
               'sayfasında</a>, yapay zekâ görünürlüğü hizmeti <a href="/geo">kendi sayfasında</a>.</p>'
               '<p class="vk-cta"><a class="pill" href="/#teshis-formu">%s</a></p></section>' % esc(V.TESHIS_CTA))
    sayfa_d = {"@type": "WebPage", "@id": URL + "#sayfa", "url": URL, "name": title, "description": desc, "inLanguage": "tr",
               "isPartOf": {"@id": V.SITE + "/#site"}, "publisher": {"@id": V.SITE + "/#kurum"},
               "breadcrumb": {"@id": URL + "#iz"}, "primaryImageOfPage": KURUM["gorsel"]}
    iz_d = {"@type": "BreadcrumbList", "@id": URL + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "recla.app", "item": V.SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": "vaka", "item": V.SITE + "/vaka"},
        {"@type": "ListItem", "position": 3, "name": "öncesi ve sonrası", "item": URL}]}
    O.uzunluk_kapisi(title, desc, str(CIKTI))
    bas = meta(URL, "index,follow", attr(title), attr(desc), attr(title)).replace(
        '<meta property="og:locale:alternate" content="en_US">', "")
    doc = (bas + kafa(attr(title), attr(desc), V.VAKA_CSS + V.DIZIN_CSS + VO_CSS) + ld(sayfa=sayfa_d, ekstra=[iz_d])
           + "</head><body>" + JS_ISARET + '<main class="sayfa">' + ust(Metin()) + govde
           + '<p class="imza">Recla · %s · <a class="tel" href="tel:%s">%s</a> · <a href="/kvkk">KVKK</a> · <a href="/iletisim">İletişim</a><br>%s</p>'
             % (KURUM["mail"], KURUM["tel"].replace(" ", ""), KURUM["tel"], kunye())   # recla-bilinc#736: alt bilgide telefon (NAP)
           + "</main><script>\n" + kim_ekli()[0] + "\n</script>\n<script>\n" + HAREKET + "\n</script>\n</body></html>")
    return O.sayfa_ayikla(doc, str(CIKTI))[0]


def kapilar(doc):
    # Ortak sözlük betiği taranmaz (kur_vaka.icerik); sayfaya özgü ek adlar ayrıca taranır.
    ic = V.icerik(doc.replace("<script>\n" + kim_ekli()[0] + "\n</script>", "<script>\n" + KIM + "\n</script>"))
    for ad in EK_KIMLIK.values():
        if V.ARAC.search(ad) or "\u2014" in ad:
            dur("ek kaynak izi adı araç adı ya da em dash taşıyor: %r" % ad)
    if "—" in doc or "&mdash;" in doc:
        dur("em dash")
    a = V.ARAC.search(ic)
    if a:
        dur("araç adı: %r" % a.group(0))
    if YASAK_SAYFA.search(V._gorunen(doc)):
        dur("dürüstlük: sayfada maske ya da 'ölçülmedi' var")
    for e in V.EPOSTA.findall(ic):
        if e.lower() != KURUM["mail"].lower():
            dur("kişisel veri: e-posta")
    if V.KIMLIK_NO.search(ic):
        dur("kişisel veri: kimlik numarası biçiminde sayı")
    if V.DOSYA_METIN.findall(ic) or V.KAYIT_DIZIN.search(ic):
        dur("beyaz liste: sayfada dosya adı ya da kayıt dizini")
    if re.search(r'href="/(?:bekirzade|cryptohighway|gaggiamilano|milyarderoluyoruz|pcssoft|recla|satoshiskeyboard|supervise|'
                 r'susutown|timeturk|uzayzihin)/?"', doc):
        dur("portal bağlantısı: müşteri portalına başka sayfadan bağlantı verilmez")
    govde = ic.split("</head>", 1)[-1]
    sev = [int(x) for x in re.findall(r"<h([1-6])\b", govde)]
    if sev.count(1) != 1 or sev[0] != 1 or any(b > a + 1 for a, b in zip(sev, sev[1:])):
        dur("başlık düzeni")
    O.css_kapisi(doc, str(CIKTI))
    O.hareket_kapisi(doc, str(CIKTI))
    n = O.cip_kapisi(doc, str(CIKTI), kim_ekli()[1])
    O.kunye_kapisi(doc, str(CIKTI))
    O.terim_kapisi(doc, str(CIKTI))
    return n


def uret(hedef=None, kaynak=None, veri=VERI, kok=_OLCUM_KOK, sessiz=False):
    import kur_cevap as C
    hedef = pathlib.Path(hedef or HEDEF)
    kaynak = pathlib.Path(kaynak or DEPO)
    vakalar = veri_oku(veri, kok)
    doc = TD.uygula(sayfa_html(vakalar), CIKTI.as_posix())
    n_cip = kapilar(doc)
    sm = (kaynak / "sitemap.xml").read_text(encoding="utf-8")
    xml = C.sitemap_yaz(sm, [(URL, O.sayfa_tarihi(CIKTI.as_posix(), doc).isoformat(), "monthly", "0.6")])
    (hedef / CIKTI).parent.mkdir(parents=True, exist_ok=True)
    (hedef / CIKTI).write_text(doc, encoding="utf-8")
    (hedef / "sitemap.xml").write_text(xml, encoding="utf-8")
    if not sessiz:
        print("kur_vaka_oncesi: %s · %d vaka · %d satır · çip %d · sitemap +%s" % (
            CIKTI, len(vakalar), sum(len(v["satirlar"]) for v in vakalar), n_cip, URL))
    return doc


# --- SINAMA ---------------------------------------------------------------------------------------------------------
def sina():
    """Kırmızı: veri bozulunca DURMALI ve dosya yazılmamalı. Yeşil: gerçek veriyle basılmalı."""
    asil = json.loads(VERI.read_text(encoding="utf-8"))

    def boz(f):
        d = copy.deepcopy(asil); f(d); return d

    kirmizi = [
        ("önce değeri kanıtla tutmuyor", boz(lambda d: d["vakalar"][0]["satirlar"][0].update(once="12"))),
        ("sonra değeri kanıtla tutmuyor", boz(lambda d: d["vakalar"][0]["satirlar"][2].update(sonra="2"))),
        ("dizge kanıtta yok", boz(lambda d: d["vakalar"][1]["satirlar"][0]["sonra_iz"].update(dizge="llms.txt: HTTP 201"))),
        ("dizgedeki sayı değerde farklı", boz(lambda d: d["vakalar"][1]["satirlar"][1].update(sonra="43"))),
        ("ölçülmemiş değer", boz(lambda d: d["vakalar"][1]["satirlar"][0].update(sonra="████"))),
        ("ölçülmedi sözü", boz(lambda d: d["vakalar"][1]["satirlar"][0].update(sonra="henüz ölçülmedi"))),
        ("yön yalanı (aynı ama iyileşti)", boz(lambda d: d["vakalar"][1]["satirlar"][-1].update(yon="iyi"))),
        ("yön yalanı (farklı ama değişmedi)", boz(lambda d: d["vakalar"][1]["satirlar"][7].update(yon="ayni"))),
        ("kanıt dosyası yok", boz(lambda d: d["vakalar"][0]["satirlar"][0]["once_iz"].update(dosya="yok/yok.txt"))),
        ("tarih ters", boz(lambda d: d["vakalar"][0]["once"].update(tarih="2026-09-29"))),
        ("araç adı sayfaya sızdı", boz(lambda d: d["vakalar"][0].update(kim="Lighthouse ile ölçüldü."))),
        ("dosya adı sayfaya sızdı", boz(lambda d: d["vakalar"][0].update(yontem="Betik olc.py ile ölçüldü."))),
        ("em dash", boz(lambda d: d["vakalar"][0].update(sorun="Künye yoktu — MERSİS de."))),
        ("sözlükte olmayan kaynak izi", boz(lambda d: d["vakalar"][0]["satirlar"][0].update(iz=["zzzzZZZZ"]))),
    ]
    sonuc = []
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t)
        shutil.copy(DEPO / "sitemap.xml", t / "sitemap.xml")
        for ad, d in kirmizi:
            f = t / "veri.json"
            f.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
            try:
                uret(hedef=t, kaynak=t, veri=f, sessiz=True)
                sonuc.append((ad, False, "DURMADI"))
            except SystemExit as e:
                sonuc.append((ad, not (t / CIKTI).exists(), str(e)[:90]))
        try:
            doc = uret(hedef=t, kaynak=t, sessiz=True)
            ok = (t / CIKTI).is_file() and doc.count("<tr>") == len(asil["vakalar"]) + sum(len(v["satirlar"]) for v in asil["vakalar"])
            sonuc.append(("yeşil: gerçek veri basılır", ok, "basıldı"))
        except SystemExit as e:
            sonuc.append(("yeşil: gerçek veri basılır", False, str(e)[:120]))
    kaldi = [s for s in sonuc if not s[1]]
    for ad, ok, m in sonuc:
        print("%s  %s · %s" % ("GEÇTİ" if ok else "KALDI", ad, m))
    print("kur_vaka_oncesi --sina: %d/%d geçti" % (len(sonuc) - len(kaldi), len(sonuc)))
    return not kaldi


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    uret()
