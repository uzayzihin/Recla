#!/usr/bin/env python3
"""Vaat metni = ölçülmüş gerçek (MONEY IN ölçümü 26 Eki 2026 · plan-anlik/20261026-1138-MONEY-IN-OLCUM/OLCUM.md).

Kurucu (birebir): "önce yanlış vaat metinlerini SM süreciyle düzelt". Ölçümde TUTMAYAN dört vaat (V3 onay e-postası · V6 doğrulanmış
adres · V7 "kurulu ve çalışıyor" · V8 "14 gün / 4 e-posta") yayındaki her yerde bugünkü ölçülmüş duruma çekilir. Yeni iddia yok:
sistem bugün yapmıyorsa cümle şimdiki kipten çıkar ya da kalkar. Yeni cümlelerin yazım süreci (pazar araştırması → Winner's Writing
Process → taslak + gözden geçirme → soğuk okur) ve her cümlenin dayanağı: plan-anlik/<an>-VAAT-METIN/SUREC.md.

Ne değişir: yayındaki sayfalar (.html) · sahne betikleri (assets/sahne/sayfa/*.js) · tembel dil sözlükleri (_dil/<özet>.js; içerik
değişince özet yeniden hesaplanır, dosya git mv ile yeni adına geçer, sayfalardaki her başvuru güncellenir) · üretici kaynakları
(tools/kur/*.py · cevap-ek · en-ceviri). Dokunmaz: arşiv (old/ · docs/ · _arsiv/ · tools/kur/kaynak/), ölçüm kayıtları, n8n
şablonları, testler (kilitler elle güncellenir), _yayin/ (kamu_suzgec.py --uygula yeniden basar).

  python3 tools/kur/vaat_gercek.py --say      eski cümle kaç yerde kaldı (yazmaz; çıkış 1 = kaldı)
  python3 tools/kur/vaat_gercek.py --uygula   yazar (idempotent: ikinci koşu 0 değişiklik)
  python3 tools/kur/vaat_gercek.py --sina     kırmızı/yeşil örnekler (diske yazmaz)
"""
import hashlib, html, json, pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]

# ── Cümle çiftleri: (eski, yeni). Eski birebir yayındaki metin; yeni SUREC.md'deki son taslak. ──────────────────────────────────
LEAD_TR = ("Nişini ve şehrini söylersin, karşılığında doğrulanmış adresleriyle bir karar verici listesi gelir. Gönderme işi başka sistemde.",
           "Nişini ve şehrini söylersin, işletmeler ve karar vericiler listelenir, adreslerin geçerliliği sınanır. Sınamayı geçen adres "
           "henüz çıkmadı. Gönderme işi başka sistemde.")
LEAD_EN = ("You name a niche and a city, and back comes a list of decision makers with verified addresses. Sending is a different system’s job.",
           "You name a niche and a city; businesses and decision makers are listed and their addresses go through a check. No address has "
           "passed the check yet. Sending is a different system’s job.")
CIFT = [
    # V6 · doğrulanmış adres (/robots/sistemler · /robots/kadro · 4 cevap sayfası · kurum JSON-LD)
    LEAD_TR, LEAD_EN,
    ("Karar verici listesi: nişini ve şehrini söylersin, doğrulanmış adresli karar vericiler gelir;",
     "Karar verici listesi: nişini ve şehrini söylersin, karar vericiler listelenir ve adreslerin geçerliliği sınanır, sınamayı geçen "
     "adres henüz çıkmadı;"),
    ("Decision-maker list: you name a niche and a city and get decision makers with verified addresses;",
     "Decision-maker list: you name a niche and a city, decision makers are listed and their addresses go through a check, and no "
     "address has passed it yet;"),
    ("Niş ve şehirden işletmeye, oradan karar vericiye ve doğrulanmış adrese giden listeyi çıkarır.",
     "Niş ve şehirden işletmeye, oradan karar vericiye giden listeyi çıkarır ve adreslerin geçerliliğini sınar; "
     "sınamayı geçen adres henüz çıkmadı."),
    ("Goes from a niche and a city to businesses, then to decision makers with verified addresses.",
     "Goes from a niche and a city to businesses, then to decision makers, and checks whether their addresses are valid; no "
     "address has passed the check yet."),
    ("Aday listesi: niş ve şehir verilince, doğrulanmış adresleriyle bir karar verici listesi çıkar; gönderim ayrı bir sistemdir.",
     "Aday listesi: niş ve şehir verilince işletme ve karar verici listesi çıkar, adreslerin geçerliliği sınanır; sınamayı geçen adres "
     "henüz çıkmadı. Gönderim ayrı bir sistemdir."),
    ("Lead list: given a niche and a city, it produces a list of decision makers with verified addresses; sending is a separate system.",
     "Lead list: given a niche and a city, it produces a list of businesses and decision makers and runs the addresses through a check; "
     "no address has passed it yet. Sending is a separate system."),
    ("Lead makinesi: doğrulanmış karar verici listesi", "Lead makinesi: karar verici listesi"),   # kurum JSON-LD knowsAbout
    # V7 · "kurulu ve çalışıyor" (/cevap/yapay-zeka-ile-satis-otomasyonu-nasil-kurulur + sahnesi)
    ("Aşağıdaki parçalar Recla'da kurulu, yani çalıştırılabilir durumda; ama bugün yalnız Recla'nın kendi satışında çalışıyor, hiçbir iş "
     "ortağına teslim edilmedi.",
     "Aşağıdaki parçalar Recla'da kurulu, yani çalıştırılabilir durumda; ama henüz Recla'nın kendi satışında da çalıştırılmadı: bugüne "
     "kadar adaya giden e-posta yok, kayıtlı teklif ve karar görüşmesi yok. Hiçbir iş ortağına teslim edilmedi."),
    ("The parts below are installed at Recla, meaning they can be run; but today they run only on Recla's own sales and have not been "
     "delivered to any client.",
     "The parts below are installed at Recla, meaning they can be run; but they have not yet been run even on Recla's own sales: so far "
     "no email has gone to a lead, and there is no recorded offer or decision call. None has been delivered to a client."),
    ("Bu kayıtlar vekil kanıttır: sistemlerin bir iş ortağında değil, Recla'nın kendi işinde çalıştığını gösterir.",
     "Bu kayıtlar yalnız sistemlerin Recla'da kurulu olduğunu gösterir; bir iş ortağında çalıştığını göstermez."),
    ("These records are proxy evidence: they show the systems working on Recla's own business, not at a client.",
     "These records only show that the systems are installed at Recla; they do not show them running at a client."),
    ("Bu sayfadaki satış parçaları bugün Recla'nın kendi satışında çalışıyor.",
     "Bu sayfadaki satış parçaları Recla'da kurulu; henüz Recla'nın kendi satışında da çalıştırılmadı."),
    ("The sales parts on this page run on Recla's own sales today.",
     "The sales parts on this page are installed at Recla; they have not yet been run even on Recla's own sales."),
    # V8 · "on dört günlük, dört e-postalık takip dizisi" (aynı sayfa)
    ("Ulaşma: on dört günlük, dört e-postalık bir takip dizisi; her aday ilerler, durur ya da kapanır. Türkiye'nin izin kuralları "
     "gönderimden önce ayrı bir kontrolden geçer.",
     "Ulaşma: on dört günlük, dört e-postalık bir takip dizisinin akışı kurulu ama şu an kapalı; bugüne kadar hiçbir adaya gönderim "
     "yapılmadı. Türkiye'nin izin kuralları gönderimden önce ayrı bir kontrolden geçer."),
    ("Outreach: a fourteen-day follow-up sequence of four emails; every lead advances, stops or closes. Türkiye's consent rules go "
     "through a separate check before sending.",
     "Outreach: the flow for a fourteen-day, four-email follow-up sequence is installed but switched off right now; nothing has been "
     "sent to any lead so far. Türkiye's consent rules go through a separate check before sending."),
    # V3 · onay e-postası (/robots/sistemler satırı · /teshis sahnesi · /cevap/musteri-kacagi-teshisi sahnesi · /teshis/takip · /teshis/tesekkur)
    ("Sitedeki formdan gelen başvuruyu kaydeder, rızayı yazar, onay e-postasını gönderir.",
     "Sitedeki formdan gelen başvuruyu kaydeder, rızayı yazar, ekibe haber verir; onay e-postası şu an gönderilmiyor."),
    ("Records an application from the site form, stores consent and sends the confirmation email.",
     "Records an application from the site form, stores consent and notifies the team; the confirmation email is not being sent right now."),
    ("Teşhis formundan sonra sırayla ne olur: kayıt, onay e-postası, beş dakika içinde arama,",
     "Teşhis formundan sonra sırayla ne olur: kayıt, ekibe haber, beş dakika içinde arama,"),
    ("What happens after the diagnosis form, in order: record, confirmation email, a call within five minutes,",
     "What happens after the diagnosis form, in order: record, team notified, a call within five minutes,"),
    ("on beş dakika konuşulur. Gelen kutuna bak.", "on beş dakika konuşulur."),   # /teshis/tesekkur açıklaması
]
# Sahne betiklerindeki istasyon/düğüm etiketi (yalnız assets/sahne/sayfa/*.js; sayfadaki tek tek düzenlemeler aşağıda)
SAHNE = [('"Onay e-postası gelir."', '"Onay e-postası şu an gönderilmiyor."')]

# /teshis/takip · /teshis/tesekkur basılı sayfa (data-tr/data-en'li) ve üreticisi kur_form.py: yerinde çiftler
TAKIP_ESKI = ('<b data-tr="Onay e-postası gelir." data-en="A confirmation email arrives.">Onay e-postası gelir.</b> <span data-tr="Gelen '
              'kutunda yoksa istenmeyen (spam) klasörüne bak." data-en="If it&#x27;s not in your inbox, check your junk (spam) folder.">'
              'Gelen kutunda yoksa istenmeyen (spam) klasörüne bak.</span> <a href="#eposta" data-tr="Ne yazdığını gör" data-en="See what '
              'it says">Ne yazdığını gör</a></li>')
TAKIP_YENI = ('<b data-tr="Adresin kayda geçer." data-en="Your address is saved.">Adresin kayda geçer.</b> <span data-tr="Onay e-postası '
              'şu an gönderilmiyor; gelen kutunu beklemene gerek yok." data-en="Confirmation emails are not being sent right now; there '
              'is no need to watch your inbox.">Onay e-postası şu an gönderilmiyor; gelen kutunu beklemene gerek yok.</span></li>')
HATIR_ESKI = ('<span data-tr="E-posta yazdıysan e-postayla, yazmadıysan ikinci bir aramayla." data-en="By email if you entered one, '
              'otherwise with a second call.">E-posta yazdıysan e-postayla, yazmadıysan ikinci bir aramayla.</span>')
HATIR_YENI = '<span data-tr="İkinci bir aramayla." data-en="With a second call.">İkinci bir aramayla.</span>'
GELEN_ESKI = ('<h2 id="tf-gelen" data-tr="Gelen kutuna bak" data-en="Check your inbox">Gelen kutuna bak</h2>\n'
              '<p data-tf="eposta" data-tf-var="Az sonra bir e-posta gelir. Konusu: “{is} için teşhis saatin”. Gelen kutunda yoksa istenmeyen '
              '(spam) klasörüne bak." data-tf-yok="E-posta adresi yazmadın, o yüzden e-posta gelmez. Her şey telefonla olur." data-tr="E-posta '
              'adresini yazdıysan az sonra bir e-posta gelir. Konusu: “işletmenin adı + için teşhis saatin”. Gelen kutunda yoksa istenmeyen '
              '(spam) klasörüne bak." data-en="If you entered an email address, an email will arrive shortly. Subject: “your business name + '
              'your diagnosis time”. If it&#x27;s not in your inbox, check your junk (spam) folder.">E-posta adresini yazdıysan az sonra bir '
              'e-posta gelir. Konusu: “işletmenin adı + için teşhis saatin”. Gelen kutunda yoksa istenmeyen (spam) klasörüne bak.</p>\n'
              '<p><a href="/teshis/takip#eposta" data-tr="E-postada ne yazdığını gör" data-en="See what the email says">E-postada ne yazdığını '
              'gör</a></p></section>')
GELEN_YENI = ('<h2 id="tf-gelen" data-tr="Onay e-postası" data-en="Confirmation email">Onay e-postası</h2>\n'
              '<p data-tf="eposta" data-tf-var="E-posta adresin kayda geçti; onay e-postası şu an gönderilmiyor." '
              'data-tf-yok="E-posta adresi yazmadın, o yüzden e-posta gelmez. Her şey telefonla olur." data-tr="E-posta adresini yazdıysan '
              'kayda geçti; onay e-postası şu an gönderilmiyor." data-en="If you entered an email address, it has '
              'been saved; confirmation emails are not being sent right now.">E-posta adresini yazdıysan kayda '
              'geçti; onay e-postası şu an gönderilmiyor.</p></section>')
# kur_form.py şablonu (data-tr/data-en'siz; {{…}} f-string kaçışı)
KF = [
    ('<li><span class="tf-ne">Hemen · e-posta yazdıysan</span><b>Onay e-postası gelir.</b> Gelen kutunda yoksa istenmeyen (spam) klasörüne '
     'bak. <a href="#eposta">Ne yazdığını gör</a></li>',
     '<li><span class="tf-ne">Hemen · e-posta yazdıysan</span><b>Adresin kayda geçer.</b> Onay e-postası şu an gönderilmiyor; gelen kutunu '
     'beklemene gerek yok.</li>'),
    ('<b>Aynı gün bir hatırlatma.</b> E-posta yazdıysan e-postayla, yazmadıysan ikinci bir aramayla.</li>',
     '<b>Aynı gün bir hatırlatma.</b> İkinci bir aramayla.</li>'),
    ('<h2 id="tf-gelen">Gelen kutuna bak</h2>\n<p data-tf="eposta" data-tf-var="Az sonra bir e-posta gelir. Konusu: “{{is}} için teşhis '
     'saatin”. Gelen kutunda yoksa istenmeyen (spam) klasörüne bak." data-tf-yok="E-posta adresi yazmadın, o yüzden e-posta gelmez. Her şey '
     'telefonla olur.">E-posta adresini yazdıysan az sonra bir e-posta gelir. Konusu: “işletmenin adı + için teşhis saatin”. Gelen kutunda '
     'yoksa istenmeyen (spam) klasörüne bak.</p>\n<p><a href="/teshis/takip#eposta">E-postada ne yazdığını gör</a></p></section>',
     '<h2 id="tf-gelen">Onay e-postası</h2>\n<p data-tf="eposta" data-tf-var="E-posta adresin kayda geçti; onay e-postası şu an '
     'gönderilmiyor." data-tf-yok="E-posta adresi yazmadın, o yüzden e-posta gelmez. Her şey telefonla olur.">'
     'E-posta adresini yazdıysan kayda geçti; onay e-postası şu an gönderilmiyor.</p></section>'),
    ("Teşhis formu gönderildi. Sırada ne var: önce işletmene bakılır, beş dakika içinde aranırsın, on beş dakika konuşulur. Gelen kutuna bak.",
     "Teşhis formu gönderildi. Sırada ne var: önce işletmene bakılır, beş dakika içinde aranırsın, on beş dakika konuşulur."),
]
# Örnek e-posta bölümü (/teshis/takip#eposta): bugün gönderilmeyen bir e-postanın örneği kalkar (fKqscbp8 "When in doubt, delete it")
EPOSTA_BOLUM = re.compile(r'<section id="eposta" aria-labelledby="tf-eposta">[\s\S]*?</div></section>\n')
# en-ceviri.json (kur_form'un TR → EN sözlüğü): yeni TR anahtarları
EN_YENI = {"Adresin kayda geçer.": "Your address is saved.",
           "Onay e-postası şu an gönderilmiyor; gelen kutunu beklemene gerek yok.":
               "Confirmation emails are not being sent right now; there is no need to watch your inbox.",
           "İkinci bir aramayla.": "With a second call.",
           "Onay e-postası": "Confirmation email",
           "E-posta adresini yazdıysan kayda geçti; onay e-postası şu an gönderilmiyor.":
               "If you entered an email address, it has been saved; confirmation emails are not being sent right now."}
# sayfa → (eklenen TR anahtarları, artık sayfada olmayan eski anahtarlar); sözlük biçimi korunur (indent 1)
_EPOSTA_ORNEK = ["E-postada ne yazar", "Altı çizgili yerlere formdaki bilgilerin gelir.", "Onay e-postası örneği", "Konu:", "Bilgilendirme:",
                 "için teşhis saatin", "işletmenin adı", "Adın", ", teşhis isteğin alındı.", "telefonun", "numarasından aranacaksın.",
                 "Uygun değilse saatini kendin seç:", "Görüşmede çıkacak şey: işletmende müşterinin nereden kaçtığı ve parayı getiren tek proje önerisi.",
                 "Bir kez aranırsın; cevap yoksa aynı gün bir hatırlatma, sonra biter.", "Bu e-postayı teşhis formunu doldurduğun için alıyorsun.",
                 "En altta şirket bilgisi ve tek tıkla çıkış bağlantısı."]
EN_SAYFA = {
    "teshis/takip/index.html": (["Adresin kayda geçer.", "Onay e-postası şu an gönderilmiyor; gelen kutunu beklemene gerek yok.", "İkinci bir aramayla."],
                                ["Onay e-postası gelir.", "Gelen kutunda yoksa istenmeyen (spam) klasörüne bak.", "Ne yazdığını gör",
                                 "E-posta yazdıysan e-postayla, yazmadıysan ikinci bir aramayla.",
                                 "15 dakikalık teşhis saati seç", "işletmenin adı"]),   # yalnız örnek e-postada geçiyordu
    "teshis/tesekkur/index.html": (["Onay e-postası", "E-posta adresini yazdıysan kayda geçti; onay e-postası şu an gönderilmiyor."],
                                   ["Gelen kutuna bak", "E-posta adresini yazdıysan az sonra bir e-posta gelir. Konusu: “işletmenin adı + için teşhis saatin”. "
                                    "Gelen kutunda yoksa istenmeyen (spam) klasörüne bak.", "E-postada ne yazdığını gör"]),
}

HARIC = ("old/", "docs/", "_arsiv/", "tools/kur/kaynak/", "tools/kur/_onceki/", "tools/kur/_eski/", "test/", "outputs/", "n8n-workflows/",
         "n8n/", "infra/", "supabase/", "node_modules/", "_yayin/", "prototip/", "_dil/", "tools/kur/vaat_gercek.py")
UZANTI = (".html", ".js", ".json", ".py")
TESHIS = ("teshis/takip/index.html", "teshis/tesekkur/index.html")


def izli():
    r = subprocess.run(["git", "ls-files"], cwd=K, capture_output=True, text=True, check=True).stdout.split("\n")
    return [p for p in r if p and p.endswith(UZANTI) and not p.startswith(HARIC) and not re.search(r"/robots/.*\.json$|^robots/.*\.json$", p)]


def turevler(e, y):
    """Ham çiftin yayındaki biçimleri: ham · HTML varlıklı (' → &#x27;) · JSON-LD kaçışlı (' → \\u0027 yok; ham kalır)."""
    out = [(e, y)]
    he, hy = e.replace("'", "&#x27;"), y.replace("'", "&#x27;")
    if he != e:
        out.append((he, hy))
    return out


def metin_degis(s, rel):
    n = 0
    for e, y in CIFT:
        for a, b in turevler(e, y):
            if a in s:
                n += s.count(a); s = s.replace(a, b)
    if rel.startswith("assets/sahne/sayfa/"):
        for a, b in SAHNE:
            n += s.count(a); s = s.replace(a, b)
    if rel in TESHIS:
        for a, b in ((TAKIP_ESKI, TAKIP_YENI), (HATIR_ESKI, HATIR_YENI), (GELEN_ESKI, GELEN_YENI)):
            n += s.count(a); s = s.replace(a, b)
        s, k = EPOSTA_BOLUM.subn("", s); n += k
    if rel == "tools/kur/kur_form.py":
        for a, b in KF:
            n += s.count(a); s = s.replace(a, b)
        a = s.find('<section id="eposta"'); b = s.find("</div></section>\n", a)
        if a >= 0 and b > a:
            s = s[:a] + s[b + len("</div></section>\n"):]; n += 1
    if rel == "tools/kur/parca/en-ceviri.json":
        d = json.loads(s); m = 0
        for sayfa, (ekle, cikar) in EN_SAYFA.items():
            b = d.get(sayfa, {})
            sayfa_h = (K / sayfa).read_text(encoding="utf-8") if (K / sayfa).exists() else None
            for k in list(b):
                if k in cikar or (k in _EPOSTA_ORNEK and sayfa_h is not None and html.escape(k, quote=True) not in sayfa_h and k not in sayfa_h):
                    del b[k]; m += 1
            for k in ekle:
                if k not in b:
                    b[k] = EN_YENI[k]; m += 1
        if m:
            s = json.dumps(d, ensure_ascii=False, indent=1) + "\n"; n += m
    return s, n


def dil_oku(t):
    i = t.index("=[") + 2
    tr, j = json.JSONDecoder().raw_decode(t, i)
    en, _ = json.JSONDecoder().raw_decode(t, t.index(",", j) + 1)
    return tr, en


def dil_yaz(tr, en):   # ka22_cumle._yaz_dil ile aynı özet formülü
    veri = "[" + json.dumps(tr, ensure_ascii=False) + "," + json.dumps(en, ensure_ascii=False) + "]"
    oz = hashlib.sha1(veri.encode()).hexdigest()[:10]
    return oz, "(window.__rcDil=window.__rcDil||{})[" + json.dumps(oz) + "]=" + veri + ";\n"


def dil_degis(t):
    tr, en = dil_oku(t)
    n = 0
    for d in (tr, en):
        for k, v in d.items():
            if isinstance(v, str):
                y, m = metin_degis(v, "_dil")
                if m:
                    d[k] = y; n += m
    return (dil_yaz(tr, en), n) if n else (None, 0)


def kalan(s):
    return sum(s.count(a) for e, _ in CIFT for a, _b in turevler(e, _)) + s.count('"Onay e-postası gelir."') + s.count('id="eposta"')


def say():
    top, yer = 0, []
    for rel in izli() + [str(p.relative_to(K)) for p in sorted((K / "_dil").glob("*.js"))]:
        s = (K / rel).read_text(encoding="utf-8")
        if rel.startswith("_dil/"):
            tr, en = dil_oku(s); s = json.dumps([tr, en], ensure_ascii=False)
        n = kalan(s)
        if n:
            top += n; yer.append("%s %d" % (rel, n))
    print("vaat_gercek --say: eski cümle %d yerde%s" % (top, (" · " + " · ".join(yer)) if yer else ""))
    return top


def uygula():
    deg, ad = 0, {}
    for p in sorted((K / "_dil").glob("*.js")):
        (yeni, n) = dil_degis(p.read_text(encoding="utf-8"))
        if n:
            oz, govde = yeni
            eski = p.stem
            if oz != eski:
                subprocess.run(["git", "mv", str(p.relative_to(K)), "_dil/%s.js" % oz], cwd=K, check=True)
                ad[eski] = oz
            (K / "_dil" / ("%s.js" % oz)).write_text(govde, encoding="utf-8")
            deg += n
    for rel in izli():
        f = K / rel
        s = f.read_text(encoding="utf-8")
        y, n = metin_degis(s, rel)
        for e, o in ad.items():
            for a, b in (("/_dil/%s.js" % e, "/_dil/%s.js" % o), ('__rcDil["%s"]' % e, '__rcDil["%s"]' % o)):
                if a in y:
                    y = y.replace(a, b); n += 1
        if y != s:
            f.write_text(y, encoding="utf-8"); deg += n
    # testlerin açık listeleri sözlüğü dosya adıyla anar (yayin-ic-iz · app-tek-kabuk · _kurucu-bekliyor): yalnız ad güncellenir
    for f in sorted((K / "test").glob("*.mjs")):
        s = f.read_text(encoding="utf-8"); y = s
        for e, o in ad.items():
            y = y.replace("_dil/%s.js" % e, "_dil/%s.js" % o)
        if y != s:
            f.write_text(y, encoding="utf-8"); deg += 1
    print("vaat_gercek --uygula: %d değişiklik · sözlük yeniden adlandı %d%s" % (deg, len(ad), (" (" + ", ".join("%s→%s" % kv for kv in ad.items()) + ")") if ad else ""))


def sina():
    ok = True
    # yeşil: her çiftin yenisi eskisini içermez (ikinci koşu boş), HTML varlıklı biçim de değişir
    for e, y in CIFT:
        if e in y:
            ok = False; print("KIRMIZI DEĞİL: yeni eskiyi içeriyor:", e[:60])
    s = '<span data-tr="%s">%s</span>' % (LEAD_TR[0], LEAD_TR[0])
    y, n = metin_degis(s, "x.html")
    ok &= n == 2 and LEAD_TR[0] not in y and metin_degis(y, "x.html")[1] == 0
    h = "<p>Bu sayfadaki satış parçaları bugün Recla&#x27;nın kendi satışında çalışıyor.</p>"
    ok &= metin_degis(h, "x.html")[1] == 1
    # kırmızı: eski cümle kalan sayımına girer; yalnız sahne betiğinde değişen etiket başka dosyada değişmez
    ok &= kalan(s) >= 1 and metin_degis('"Onay e-postası gelir."', "x.html")[1] == 0 and metin_degis('"Onay e-postası gelir."', "assets/sahne/sayfa/a.js")[1] == 1
    # sözlük: içerik değişince özet değişir, aynı içerik aynı özet
    t = dil_yaz({"c1": LEAD_TR[0]}, {"c1": LEAD_EN[0]})[1]
    (oz, g), n = dil_degis(t)
    ok &= n == 2 and oz != json.loads(t[t.index("[") + 1:t.index("]")]) and dil_yaz(*dil_oku(g))[0] == oz
    print("vaat_gercek --sina:", "yeşil" if ok else "KIRMIZI")
    return ok


if __name__ == "__main__":
    if "--uygula" in sys.argv:
        uygula()
    elif "--sina" in sys.argv:
        sys.exit(0 if sina() else 1)
    else:
        sys.exit(1 if say() else 0)
