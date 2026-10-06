# -*- coding: utf-8 -*-
"""Girdi envanterinin ÖLÇÜMÜ (şef kararı 24 Eyl (1), PR #55 onarım 5): envanterin her satırı ne okuyor ve sayfa METNİNE ulaşıyor mu.

    python3 tools/kur/envanter_olc.py supervise            # ölçer, test/kilit/<slug>-girdi-envanter.md yazar (başka hiçbir şey yazmaz)
    python3 tools/kur/envanter_olc.py supervise --json=<dosya>   # ham sonuçlar da

Yöntem (gerçek kayıtlara ve depoya dokunmaz; her şey geçici aynada):
  · Ayna: envanterin KOK satırları (kok_aynasi, mtime korunur) + depo (tools/kur, test/kilit, hedef sayfalar). Ölçüm üreticinin aynadaki
    kopyasıyla, ayrı süreçte, kilitsiz kipte (kilitsiz(): girdi ve teklif kilidi atlanır, hiçbir şey yazılmaz), sayfanın kendi basım anında
    dondurulmuş saatle koşar. Temel: bozulmamış aynanın basımı depodaki sayfalarla bayt aynı olmalı (değilse ölçüm geçersiz, DUR).
  · İŞARET: dosyanın her birimine (metin dosyasında her dolu satır, JSON'da her metin yaprağı) kendine özgü bir işaret sözcüğü eklenir
    ("Zqxj" + harfler; rakam yok, sayı kapısına takılmaz). Dört yer denenir: satır sonu · ilk boşluktan sonra · son noktalama işaretinden
    önce · satır başı. Birimler topluca eklenir; üretici durursa küme ikiye bölünür (ikili arama), tek birim durursa sıradaki yer denenir.
    Taze basımın beş sayfasında işaret görünürse (HTML varlıkları çözülmüş, büyük/küçük harf katlanmış) birim METNE ULAŞIR.
  · SAYI: rakamlı satırda ilk sayı, JSON'da her sayı yaprağı bir artırılır; sayfa baytı değişirse sayı sayfaya ulaşır (toplu + ikili arama).
  · AN: mtime'ı okunan dosyanın anı bir gün ileri alınır → sayfa değişir mi; öbür bütün dosyaların anı birlikte 3 saat ileri → değişmemeli.
  · LİSTE: listelenen her klasöre işaret adlı dosya eklenir → sayfada görünmemeli, sayfa değişmemeli.
  · DEPO: kimlikler3.js · musteri_notr_ad.json · kur_ortak.py birimleri aynı yöntemle; içe aktarma anında okunan ortak.css · hareket.js
    ayrı süreçte (sona işaretli kural). Kilit ve denetim kayıtları: özet denetim kaydına ikinci GEÇTİ satırı → sayfadaki sayı.
  · YAZIM: aynadaki depoda CLI basımı (dokunma kapısı dahil) koşar; üç evrenin okuma denetimi (envanter dışı okuma = DUR) geçmeli.
  · ORTAM (onarım 6, şef kararı 24 Eyl (4)): her ortam değişkeni başka ama geçerli bir değere çevrilir, aynadaki depoda --kilit koşar
    (YEŞİL = altı dosya, og.png dahil, bayt aynı; DUR = sebebiyle). Başsız tarayıcı için envanterdeki yolun kendisi, aynı ikiliye bağ ve
    gerçek tarayıcıyı çağıran sarmalayıcı betik; kurulum denetçisine yorum satırı (denetçi sha256 kilidi ve (2) yeniden koşu).
  · Ölçüm bitince tablo depoya yazılır ve kilit defterine (test/kilit/<slug>-kilit-farki.md) satır eklenir (R1, --gerekce="<metin>").
  · Alt süreçler bayt kodu okumaz, yazmaz (PYTHONDONTWRITEBYTECODE, koşuya özel boş önbellek kökü; onarım 6 (3)).
"""
import collections, datetime, html, json, os, pathlib, re, shutil, subprocess, sys, tempfile, time

BURASI = pathlib.Path(__file__).resolve().parent
ACIKLAMA = [   # (belirteç deseni, ne okunuyor): koddan (kur_musteri.py); satırın ölçümü ayrıca aşağıda. İlk eşleşen geçerli.
    (r"^ORTAM/", "ortam değişkeni (ORTAM_GIRDI; tabloda koddaki açıklaması)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2058-geo-supervise/olcum\.json$", "ilk teşhis: sorgular, cevapta/kaynakta, tekil kaynak adresleri, sayfa ölçümü (başlık · JSON-LD · canonical · og), altyapı, rakip siteler, okunan alan adları (teshis_elle)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2058-geo-supervise/kosu\.txt$", "ilk koşunun Tarih satırı: başlangıç ve bitiş saati (teshis_elle)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2058-geo-supervise/sonda\.py$", "ilk sondanın SISTEM yönergesi: 'firmaları adıyla say' var mı (teshis_elle)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2058-geo-supervise/telefon-gorusmesi\.md$", "telefon kaydı: karar verenin adı (yalnız kapı, sayfada 0) · müşterinin sözü (özetle eşleşme kapısı) · anı (mektup izi, künye)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/olcum\.json$", "yeniden ölçüm: motor özetleri, soru soru sonuçlar, kaynak adresleri, ölçülemeyenler, damgalar, maliyet (teshis_skill)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/girdi\.json$", "ölçüm girdisi: sorgular, müşteri motorları (birincil · ikincil), rakip alan adları"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/karsilastirma\.json$", "iki Claude ölçümünün karşılaştırması: soru satırları, sayılan firmalar · anı (çalışan robotlar satırı)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/olcum-api\.json$", "API ölçümünün başlangıç ve bitiş damgası"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/kontrol\.json$", "site kontrolü: sorgu kapsaması (kendi sayfası), sayfalar, altyapı, hız koşusu, süre, istek sayısı"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/kosu\.txt$", "koşu kaydı: tarayıcı adımının saatleri ve adresleri, çürütme sayıları, 'Düzeltilenler' (uyuşmazlık satırları), ajan süreleri"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/tarayici-yakalama\.json$", "tarayıcı adımının ilk yakalaması: ölçülemeyen motorun sebebi ve saati"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/musteri-ozet-telefon\.md$", "TELEFON ÖZETİ, e-posta sayfasının tek içerik kaynağı: Konu · 1. satır (bağlam + müşterinin sözü) · 2. satır ölçüm · 4. satır hedef soru · 7. satır Biz/Siz · 8. satır randevu · anı (mektup izi, künye)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-2206-geo-supervise/\.teslim-c.*\.md$", "yalnız anı: bağımsız çürütmenin saati (içerik okunmaz)"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-geo-supervise-motorlar/chatgpt\.json$", "ChatGPT ölçümü: soru soru anılma, alıntılar, arama havuzu, mod, damgalar"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-geo-supervise-motorlar/gemini\.json$", "Gemini: ölçülemedi sebebi, deneme damgaları, HTTP kodları"),
    (r"KOK/Robotlar/kurulum/kayit/[^/]*-geo-supervise-motorlar/grok\.json$", "Grok: ölçülemedi sebebi, deneme sayısı"),
    (r"KOK/Bilinc/recla/vakalar/.*\.izin\.json$", "tam adres izni: durum 'İZİN VAR', kapsam 'site adresi' (yalnız kapı)"),
    (r"KOK/Bilinc/recla/kararlar-22eyl/1-supervise-teklif\.md$", "teklif: DAHİL · HARİÇ · GEREKENLER tabloları, ödeyen müşteri, başlık saati, ölçüt satırı, teslim çizelgesi, 'Aynı gün' satırı (teklif_oku)"),
    (r"KOK/Bilinc/recla/OLGULAR\.md$", "imza: kurucu · e-posta · telefon (üç alan)"),
    (r"KOK/Bilinc/recla/kararlar-24eyl/supervise-paket/PILOT-ANLASMASI-v7\.md$", "basılı pilot anlaşması v7: §3 kurulum günü · §2 m.8 Bing kaydı · §6 görüşme günü · §8 iki görüşme satırı ve onay cümlesi (sozlesme_oku)"),
    (r"KOK/Bilinc/kartlar/[^/]+/[^/]+\.md$", "kart: başlık (kampüs adı balona; kaynak başlığı yalnız kapıya) · NE ÖĞRETİYOR (nötr adın dayanağı) · metin (balon sözünün kaynağı)"),
    (r"DERS/[^/]+/[^/]+/00-DERS\.md$", "ham ders (kimlikle: DERS/<kampüs>/<kimlik>): klasörün kimliği taşıyıp taşımadığı (söz kaynağının doğrulaması)"),
    (r"DERS/[^/]+/[^/]+/02-ALTYAZI.*$", "ham ders altyazısı (kimlikle): balon sözünün birebir kaynağı (söz kartta yoksa)"),
    (r"KOK/Bilinc/kartlar$", "kampüs klasörleri: kart yolunu bulmak için (*/<kimlik>.md)"),
    (r"KOK/Robotlar/kurulum/kayit/.+", "klasör listelemesi: iç dosya adları kapısı (adlar sayfada 0 olmalı)"),
    (r"DEPO/test/kilit/supervise-girdi\.sha256$", "girdi envanteri ve kilidi (bu envanterin kendisi)"),
    (r"DEPO/test/kilit/supervise-ozet-denetim\.txt$", "özet denetim kaydı: güncel sha'ya bağlı GEÇTİ sayısı (sayfada 'özet kontrolünden N kez geçti')"),
    (r"DEPO/test/kilit/supervise-teklif\.sha256$", "teklifin bölüm kilidi (yalnız özetler)"),
    (r"DEPO/tools/kur/hareket\.js$", "sayfaya gömülen hareket betiği (içe aktarma anında)"),
    (r"DEPO/tools/kur/ortak\.css$", "sayfaya gömülen ortak stil (içe aktarma anında, yorumsuz)"),
    (r"DEPO/tools/kur/kimlikler3\.js$", "balon sözleri (RC_SOZ) ve çip davranışı (sayfaya gömülür)"),
    (r"DEPO/tools/kur/musteri_notr_ad\.json$", "balonun nötr konu adları (kartın NE ÖĞRETİYOR'uyla kapıda ölçülür)"),
    (r"DEPO/tools/kur/kur_ortak\.py$", "işaret (wordmark) ve lejant metni, metin olarak okunur (içe aktarılmaz); kapıda ipucu kuralı"),
    (r"DEPO/tools/kur/kur_musteri\.py$", "üreticinin kendisi"),
    (r"DEPO/tools/kur/ipucu\.py$", "ipucu cümlesi (IZ_NASIL_TR_SIZ) ve 6. kural; içe aktarılır"),
    (r"DEPO/tools/kur/ders_cozucu\.py$", "ders kimliği → klasör (kimlikle; klasör adı/modül öneki anahtara girmez); kaynaktan yüklenir, metin basmaz"),
    (r"HEDEF$", "kök sayfaların listelemesi (bağlantı kapısı)"),
    (r"HEDEF/sitemap\.xml$", "sitemap kapısı: bu sayfaların yolu sitemap'te yok"),
    (r"HEDEF/\*\.html$", "bağlantı kapısı: kök sayfalar bu sayfalara bağlantı vermez"),
    (r"HEDEF/[^/]+/og\.png$", "diskteki önizleme görseli: taze basımla bayt aynıysa dokunulmaz"),
    (r"EV/.*ms-playwright\*\*$", "başsız tarayıcının yeri (önizleme görseli, dokunma kapısı)"),
    (r"EV/Library/Caches/ms-playwright/[^*]+/chrome-headless-shell$", "başsız tarayıcının TEK yolu (önizleme görseli, dokunma kapısı); satırın değeri --version çıktısı (şef kararı 24 Eyl (4)); ikilinin baytı R4"),
    (r"KOK/Robotlar/kurulum/skills/geo/denetle\.py$", "kurulum denetçisi (denetle.py ozet): basım okumaz; --ozet-denetle koşturur, --kilit salt okur YENİDEN koşturur (şef kararı 24 Eyl (2)); hükmü denetim kaydı üzerinden sayfaya sayı olarak ulaşır"),
    (r"KOK/Robotlar/kurulum/skills/geo/ortak\.py$", "kurulum denetçisinin ortak modülü (denetle.py içe aktarır): basım okumaz; --ozet-denetle ve --kilit (2)"),
    (r"DEPO/test/kilit/\*$", "kilit defteri denetimi (R1, şef kararı 24 Eyl (1)): test/kilit/ altındaki her dosya okunur, değerleri origin/main'deki hâliyle karşılaştırılır"),
    (r"DEPO/test/kilit$", "kilit defteri denetimi: test/kilit/ klasörünün listelemesi (yeni kilit dosyası da defter ister)"),
]

def aciklama(tok):
    for d_, a_ in ACIKLAMA:
        if re.search(d_, tok):
            return a_
    return None

def isaret(i):
    s = ""
    i += 26 * 26
    while i:
        i, r = divmod(i, 26)
        s = chr(97 + r) + s
    return "Zqxj" + s

ISARET = re.compile(r"zqxj[a-z]+")
YERLER = ["satır sonu", "ilk boşluktan sonra", "son noktalamadan önce", "satır başı", "ilk \": \" ayracından sonra", "ilk tırnağın içinde", "ikinci alanın başında (\" · \" ya da \" | \")"]

# ---- işçi: aynadaki üreticiyle ölçer (ayrı süreç, RECLA_OLCUM_KOK = ayna) ----
def isci(depo, slug, an_s, cikti):
    sys.path.insert(0, str(pathlib.Path(depo) / "tools" / "kur"))
    import kur_musteri as K
    an = datetime.datetime.strptime(an_s, "%Y%m%d%H%M%S")
    def bas():
        try:
            with K.kilitsiz("envanter ölçümü (envanter_olc.py)", girdi=True, teklif=True), K.donuk_saat(an):
                return K.uret(slug)[0]
        except (K.OlcumDurdu, K.KapiKaldi) as e:
            return "DUR: " + str(e)[:160]
        except Exception as e:                                           # biçimi bozulan kayıt üreticiyi çökertir: basım yok, DUR sayılır
            return "DUR (%s): %s" % (type(e).__name__, str(e)[:120])
    def metin(sy):
        return K.katla(html.unescape(" ".join(sy.values())))
    temel = bas()
    if isinstance(temel, str):
        raise SystemExit("temel basım durdu: " + temel)
    disk = {p.stem: p.read_text(encoding="utf-8") for p in (pathlib.Path(depo) / slug).glob("*.html")}
    if temel != disk:
        raise SystemExit("temel basım depodaki sayfalarla bayt aynı değil: %s" % [a for a in temel if temel[a] != disk.get(a)])
    say = [0]
    def yeni_isaret():
        say[0] += 1
        return isaret(say[0])
    gir, _ = K._envanter(slug)
    sonuc = {}
    # ---- birim ölçer: dosya, birimler (anahtar → yerleştirici), yazıcı ----
    def olc(birimler, yaz_):
        """birimler: {anahtar: [yer1, yer2, yer3, yer4]} · yer(işaret) → yeni satır (metin) ya da değer dönüştürücü (JSON); None = o yer yok.
        yaz_(değişiklik sözlüğü) dosyayı yazar ve çıkışta geri alır (bayt ve an). Döner: (ulaşan {birim: yer}, duran, sessiz)."""
        ulasan, durum = {}, collections.defaultdict(set)
        kalan = list(birimler)
        for yer_i in range(len(YERLER)):
            aday = [b for b in kalan if yer_i < len(birimler[b]) and birimler[b][yer_i] is not None]
            if not aday:
                continue
            def dene(grup):
                isr = {b: yeni_isaret() for b in grup}
                with yaz_({b: birimler[b][yer_i](isr[b]) for b in grup}):
                    sy = bas()
                if isinstance(sy, str):
                    if len(grup) == 1:
                        return {grup[0]: "DUR"}
                    y = len(grup) // 2
                    return {**dene(grup[:y]), **dene(grup[y:])}
                m_ = metin(sy)
                return {b: ("ULASTI" if K.katla(isr[b]) in m_ else "SESSIZ") for b in grup}
            for b, s_ in dene(aday).items():
                durum[b].add(s_)
                if s_ == "ULASTI":
                    ulasan[b] = YERLER[yer_i]
            kalan = [b for b in kalan if b not in ulasan]
        sessiz = [b for b in kalan if "SESSIZ" in durum[b]]
        return ulasan, [b for b in kalan if b not in sessiz], sessiz
    def sayi_olc(sayilar, yaz_):
        """sayilar: {anahtar: değişiklik}. Sayfa baytı değişen anahtarlar (toplu + ikili arama)."""
        etki, dur = [], []
        def dene(grup):
            with yaz_({b: sayilar[b] for b in grup}):
                sy = bas()
            if isinstance(sy, str) or sy != temel:
                if len(grup) == 1:
                    (dur if isinstance(sy, str) else etki).append(grup[0])
                    return
                y = len(grup) // 2
                dene(grup[:y]); dene(grup[y:])
        if sayilar:
            dene(list(sayilar))
        return etki, dur
    import contextlib
    for kip, deger, tok in gir:
        if kip not in ("sha256", "teklif", "beyaz", "depo") or "*" in tok:
            continue
        p = K.belirtec_coz(tok)
        ad = p.name
        if ad in ("kur_musteri.py", "ipucu.py", "ders_cozucu.py", "hareket.js", "ortak.css", "supervise-girdi.sha256", "supervise-teklif.sha256", "supervise-ozet-denetim.txt") \
                or p.parent.name == "geo" and ad in ("denetle.py", "ortak.py"):
            continue                                                         # kod, içe aktarma anı, kilit ya da denetçi: aşağıda ayrıca
        ham = p.read_bytes()
        st = p.stat()
        @contextlib.contextmanager
        def yazici_metin(degis, p=p, ham=ham, st=st):
            L = ham.decode("utf-8").split("\n")
            for i_, yeni in degis.items():
                L[i_] = yeni
            p.write_bytes("\n".join(L).encode("utf-8"))
            os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
            try:
                yield
            finally:
                p.write_bytes(ham)
                os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
        if p.suffix == ".json":
            veri = json.loads(ham.decode("utf-8"))
            yapraklar, sayilar = [], []
            def gez(x, yol):
                if isinstance(x, dict):
                    for k_ in x:
                        gez(x[k_], yol + (k_,))
                elif isinstance(x, list):
                    for i_, y_ in enumerate(x):
                        gez(y_, yol + (i_,))
                elif isinstance(x, str) and re.search(r"[A-Za-zÇĞİÖŞÜçğıöşü]", x):
                    yapraklar.append(yol)
                elif isinstance(x, (int, float)) and not isinstance(x, bool):
                    sayilar.append(yol)
            gez(veri, ())
            def al(d, yol):
                for k_ in yol:
                    d = d[k_]
                return d
            def koy(d, yol, deger):
                for k_ in yol[:-1]:
                    d = d[k_]
                d[yol[-1]] = deger
            @contextlib.contextmanager
            def yazici_json(degis, p=p, ham=ham, st=st):
                d = json.loads(ham.decode("utf-8"))
                for yol, f in degis.items():
                    koy(d, yol, f(al(d, yol)))
                p.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
                os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
                try:
                    yield
                finally:
                    p.write_bytes(ham)
                    os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
            # JSON: yer fonksiyonu → değer dönüştürücü; None dönüştürücü birim o yerde denenmez
            birim = {y: [lambda m: (lambda s: s + " " + m), lambda m: (lambda s: s.replace(" ", " " + m + " ", 1)),
                         lambda m: (lambda s: s[:-1] + " " + m + s[-1:]), lambda m: (lambda s: m + " " + s)] for y in yapraklar}
            ulasan, duran, sessiz = olc(birim, yazici_json)
            etki, sdur = sayi_olc({y: (lambda v: v + 1) for y in sayilar}, yazici_json)
            tm_ = metin(temel)
            gorunen = [y for y in yapraklar if len(str(al(veri, y))) >= 8 and K.katla(str(al(veri, y))) in tm_]
            sonuc[tok] = {"tur": "json", "birim": len(yapraklar), "ulasan": {"/".join(map(str, k_)): v for k_, v in ulasan.items()},
                          "gorunen": len(gorunen), "gorunen_dur": sum(1 for y in gorunen if y in duran),
                          "gorunen_ornek": ["/".join(map(str, y)) + ": " + str(al(veri, y))[:40] for y in gorunen if y in duran][:2],
                          "duran": ["/".join(map(str, k_)) for k_ in duran], "sessiz": len(sessiz), "sayi": len(sayilar),
                          "sayi_etki": ["/".join(map(str, k_)) for k_ in etki], "sayi_dur": len(sdur),
                          "ornek": {"/".join(map(str, k_)): str(al(veri, k_))[:70] for k_ in list(ulasan)[:4]}}
        else:
            L = ham.decode("utf-8").split("\n")
            dolu = [i_ for i_, l_ in enumerate(L) if l_.strip()]
            def yerler(i_):
                l_ = L[i_]
                son_n = max((l_.rfind(ch) for ch in ".\"|):"), default=-1)
                ik_ = l_.find(": ")
                tr_ = l_.find('"')
                ayr = sorted([m_.end() for m_ in re.finditer(r" · | \| ", l_)])
                return [lambda m, l_=l_: l_ + " " + m,
                        (lambda m, l_=l_: l_.replace(" ", " " + m + " ", 1)) if " " in l_.strip() else None,
                        (lambda m, l_=l_, n=son_n: l_[:n] + " " + m + l_[n:]) if son_n > 0 else None,
                        lambda m, l_=l_: m + " " + l_,
                        (lambda m, l_=l_, n=ik_ + 2: l_[:n] + m + " " + l_[n:]) if ik_ >= 0 else None,
                        (lambda m, l_=l_, n=tr_ + 1: l_[:n] + m + " " + l_[n:]) if tr_ >= 0 else None,
                        (lambda m, l_=l_, n=ayr[1]: l_[:n] + m + " " + l_[n:]) if len(ayr) >= 2 else None]
            birim = {i_: yerler(i_) for i_ in dolu}
            ulasan, duran, sessiz = olc(birim, yazici_metin)
            sayilar = {}
            for i_ in dolu:
                m_ = re.search(r"\d+", L[i_])
                if m_:
                    sayilar[i_] = L[i_][:m_.start()] + str(int(m_.group(0)) + 1) + L[i_][m_.end():]
            etki, sdur = sayi_olc(sayilar, yazici_metin)
            sonuc[tok] = {"tur": "metin", "birim": len(dolu), "ulasan": {str(k_ + 1): v for k_, v in ulasan.items()},
                          "duran": [k_ + 1 for k_ in duran], "sessiz": len(sessiz), "sayi": len(sayilar), "sayi_etki": [k_ + 1 for k_ in etki],
                          "sayi_dur": len(sdur), "ornek": {str(k_ + 1): L[k_].strip()[:70] for k_ in list(ulasan)[:4]}}
        sonuc[tok]["temel_ayni"] = bas() == temel                        # geri alındı mı
    # ---- beyaz liste (b): izinli değer sayfada mı; değere işaret → DUR mu ----
    beyaz_sonuc = {}
    for kip, deger, tok in gir:
        if kip != "beyaz":
            continue
        p = K.belirtec_coz(tok)
        ham, st = p.read_bytes(), p.stat()
        tm_ = html.unescape(" ".join(temel.values()))
        sayfada = {k_: v_ in tm_ for k_, v_ in K.IZINLI_OLGU.items()}
        dur, gecerli = {}, {}
        BASKA = {"kurucu": "Başka Kişi", "eposta": "baska@recla.app", "telefon": "0535 207 26 07"}   # biçimi geçerli, izinli değil
        for k_, v_ in K.IZINLI_OLGU.items():
            for hedef_, yeni_ in ((dur, "%s %s" % (v_, yeni_isaret())), (gecerli, BASKA[k_])):
                p.write_text(ham.decode("utf-8").replace("| %s |" % v_, "| %s |" % yeni_, 1), encoding="utf-8")
                sy = bas()
                p.write_bytes(ham)
                os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
                hedef_[k_] = ("DUR (beyaz liste)" if "beyaz liste" in sy else "DUR (biçim)") if isinstance(sy, str) else "GEÇTİ"
        beyaz_sonuc[tok] = {"sayfada": sayfada, "isaret": dur, "baska": gecerli}
    # ---- an: okunan anlar bir gün ileri (tek tek) · öbür bütün dosyalar 3 saat ileri (birlikte) ----
    an_sonuc = {}
    for kip, deger, tok in gir:
        if kip != "an":
            continue
        p = K.belirtec_coz(tok)
        st = p.stat()
        os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns + (86400 + 3661) * 10 ** 9))      # +1 gün 1 sa 1 dk 1 sn: tarih de saat de değişir
        sy = bas()
        os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
        an_sonuc[tok] = "DUR" if isinstance(sy, str) else ("DEGISTI" if sy != temel else "AYNI")
    anli = {t_ for k_, _, t_ in gir if k_ == "an"}
    obur = [K.belirtec_coz(t_) for k_, _, t_ in gir if k_ in ("sha256", "teklif", "beyaz") and t_ not in anli]
    st_ = {p: p.stat() for p in obur}
    for p, s_ in st_.items():
        os.utime(p, ns=(s_.st_atime_ns, s_.st_mtime_ns + 3 * 3600 * 10 ** 9))
    sy = bas()
    for p, s_ in st_.items():
        os.utime(p, ns=(s_.st_atime_ns, s_.st_mtime_ns))
    an_sonuc["_obur"] = {"dosya": len(obur), "sonuc": "DUR" if isinstance(sy, str) else ("DEGISTI" if sy != temel else "AYNI")}
    # ---- liste: her listelenen klasöre işaret adlı dosya ----
    liste_sonuc = {}
    for kip, deger, tok in gir:
        if kip != "liste" or not tok.startswith("KOK/"):
            continue
        m = yeni_isaret()
        f = K.belirtec_coz(tok) / (m + ".md")
        f.write_text(m, encoding="utf-8")
        sy = bas()
        f.unlink()
        liste_sonuc[tok] = "DUR" if isinstance(sy, str) else ("ULASTI" if K.katla(m) in metin(sy) else ("DEGISTI" if sy != temel else "AYNI"))
    # ---- özet denetim kaydı: ikinci GEÇTİ satırı → sayfadaki sayı ----
    dk = pathlib.Path(K.MUSTERI[slug]["ozet_denetim"])
    dk0 = dk.read_text(encoding="utf-8")
    son_ = [l_ for l_ in dk0.split("\n") if l_ and not l_.startswith("#")][-1]
    dk.write_text(dk0 + son_ + "\n", encoding="utf-8")
    sy = bas()
    dk.write_text(dk0, encoding="utf-8")
    ozet_den = "DUR" if isinstance(sy, str) else ("DEGISTI (özet kontrolünden 2 kez geçti)" if "özet kontrolünden 2 kez geçti" in sy.get("e-posta", "") else
                                                  ("DEGISTI" if sy != temel else "AYNI"))
    json.dump({"sonuc": sonuc, "an": an_sonuc, "liste": liste_sonuc, "ozet_denetim": ozet_den, "isaret": say[0], "beyaz": beyaz_sonuc}, open(cikti, "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)

def ice_aktarma_olc(depo, slug, an_s, kok):
    """ortak.css · hareket.js içe aktarma anında okunur: sona işaretli kural, ayrı süreçte basım; işaret sayfada mı."""
    out = {}
    for ad, ek in (("ortak.css", "\n.%s{color:inherit}\n"), ("hareket.js", "\n/*%s*/\n")):
        p = pathlib.Path(depo) / "tools" / "kur" / ad
        ham = p.read_bytes()
        m = isaret(9000 + len(out))
        p.write_bytes(ham + (ek % m).encode("utf-8"))
        kod = ("import sys, datetime, json; sys.path.insert(0, %r); import kur_musteri as K\nan = datetime.datetime.strptime(%r, '%%Y%%m%%d%%H%%M%%S')\n"
               "with K.kilitsiz('envanter ölçümü', girdi=True, teklif=True), K.donuk_saat(an):\n    sy = K.uret(%r)[0]\n"
               "print('BULUNDU' if %r in ''.join(sy.values()) else 'YOK')\n" % (str(pathlib.Path(depo) / "tools" / "kur"), an_s, slug, m))
        r = subprocess.run([sys.executable, "-c", kod], capture_output=True, text=True, timeout=300, env=_ortam(RECLA_OLCUM_KOK=str(kok)))
        p.write_bytes(ham)
        out["DEPO/tools/kur/" + ad] = "ULASTI (sayfanın <style>/<script> içinde)" if "BULUNDU" in r.stdout else ("DUR" if r.returncode else "SESSIZ")
    return out

_PYC = tempfile.mkdtemp(prefix="recla-olc-pyc-")                     # alt süreçlerin boş önbellek kökü (onarım 6 (3))

def _ortam(**ek):
    """Alt süreç ortamı: bayt kodu okunmaz, yazılmaz; RECLA_HEDEF ve RECLA_NOTR_AD asıl ortamdan taşınmaz; ek değerler üstüne."""
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1", PYTHONPYCACHEPREFIX=_PYC)
    for x_ in ("RECLA_HEDEF", "RECLA_NOTR_AD", "RECLA_KROM"):
        env.pop(x_, None)
    env.update({k_: v_ for k_, v_ in ek.items() if v_ is not None})
    return env

def ortam_olc(K, depo, slug, kok, td):
    """(4) Her ortam değişkeni başka ama geçerli bir değere çevrilir; aynadaki depoda --kilit koşar. Döner {ad: [(deneme, sonuç)]} ve denetçi
    ölçümü. YEŞİL = çıktı kilidi yeşil (altı dosya, og.png dahil, bayt aynı); DUR = ilk kırmızı satırı."""
    import shlex, stat
    betik = depo / "tools" / "kur" / "kur_musteri.py"
    gir, _ = K._envanter(slug)
    krom = str(K.belirtec_coz(next(t_ for k_, _, t_ in gir if k_ == "arac")))
    kok2 = td / "kok2"
    shutil.copytree(kok, kok2, copy_function=shutil.copy2, symlinks=True)
    hedef2 = td / "hedef2"
    hedef2.mkdir()
    for p_ in depo.glob("*.html"):
        shutil.copy2(p_, hedef2 / p_.name)
    if (depo / "sitemap.xml").is_file():
        shutil.copy2(depo / "sitemap.xml", hedef2 / "sitemap.xml")
    shutil.copytree(depo / slug, hedef2 / slug, copy_function=shutil.copy2)
    notr2 = td / "notr-kopya.json"
    shutil.copy2(depo / "tools" / "kur" / "musteri_notr_ad.json", notr2)
    ev2, tmp2 = td / "ev-bos", td / "tmp-baska"
    ev2.mkdir(); tmp2.mkdir()
    bag = td / "krom-bag"
    os.symlink(krom, bag)
    sar = td / "krom-sarmalayici.sh"
    sar.write_text("#!/bin/sh\nexec %s \"$@\"\n" % shlex.quote(krom), encoding="utf-8")
    sar.chmod(sar.stat().st_mode | stat.S_IXUSR)
    deneme = [   # (ad, deneme, ortam, beklenen): beklenen koddan (ORTAM_GIRDI'nin "sayfaya ulaşma" değeri)
              ("RECLA_OLCUM_KOK", "aynı içerikli ikinci ayna", {"RECLA_OLCUM_KOK": str(kok2)}, "YEŞİL"),
              ("RECLA_OLCUM_KOK", "dosya (tür yanlış)", {"RECLA_OLCUM_KOK": str(notr2)}, "DUR"),
              ("RECLA_HEDEF", "hedef sayfaların kopyası", {"RECLA_HEDEF": str(hedef2)}, "YEŞİL"),
              ("RECLA_NOTR_AD", "aynı içerikli kopya, başka yol", {"RECLA_NOTR_AD": str(notr2)}, "DUR"),
              ("RECLA_KROM", "envanterdeki yolun kendisi", {"RECLA_KROM": krom}, "YEŞİL"),
              ("RECLA_KROM", "aynı ikiliye bağ (symlink)", {"RECLA_KROM": str(bag)}, "YEŞİL"),
              ("RECLA_KROM", "gerçek tarayıcıyı çağıran sarmalayıcı betik", {"RECLA_KROM": str(sar)}, "DUR"),
              ("HOME", "boş klasör", {"HOME": str(ev2)}, "YEŞİL"),
              ("TMPDIR", "başka geçici klasör", {"TMPDIR": str(tmp2)}, "YEŞİL")]
    def gecici(s_):                                                     # tabloya geçici klasör yolu yazılmaz
        for y_ in sorted({str(td), os.path.realpath(td)}, key=len, reverse=True):
            s_ = s_.replace(y_, "<geçici>")
        return s_
    def kos(ek):
        e_ = {"RECLA_OLCUM_KOK": str(kok)}
        e_.update(ek)
        r = subprocess.run([sys.executable, str(betik), slug, "--kilit"], capture_output=True, text=True, timeout=900, env=_ortam(**e_), cwd=str(depo))
        o_ = r.stdout + r.stderr
        if r.returncode == 0 and "ÇIKTI KİLİDİ YEŞİL" in o_:
            return "YEŞİL (--kilit çıkış 0, altı dosya og.png dahil bayt aynı)"
        kir = next((l_ for l_ in o_.splitlines() if "KIRMIZI" in l_ or "ÜRETİLEMEDİ" in l_), o_.strip().splitlines()[-1] if o_.strip() else "")
        return "DUR (--kilit çıkış %s): %s" % (r.returncode, gecici(kir.strip())[:170])
    out = collections.defaultdict(list)
    for ad, ne, ek, bek in deneme:
        s_ = kos(ek)
        out[ad].append((ne, s_ if s_.startswith(bek) else "BEKLENMEYEN (beklenen %s): %s" % (bek, s_)))
    # denetçi: aynadaki denetle.py'ye yorum satırı → girdi kilidi (sha256) ve (2) yeniden koşu
    kok3 = td / "kok3"
    shutil.copytree(kok, kok3, copy_function=shutil.copy2, symlinks=True)
    dp = kok3 / "Robotlar" / "kurulum" / "skills" / "geo" / "denetle.py"
    dp.write_bytes(dp.read_bytes() + b"\n# olcum isareti\n")
    r = subprocess.run([sys.executable, str(betik), slug, "--kilit"], capture_output=True, text=True, timeout=900, env=_ortam(RECLA_OLCUM_KOK=str(kok3)),
                       cwd=str(depo))
    kir = [gecici(l_)[:80] for l_ in (r.stdout + r.stderr).splitlines() if "KIRMIZI" in l_ or "ÜRETİLEMEDİ" in l_]
    return dict(out), {"cikis": r.returncode, "kirmizi": kir}

def main():
    arg = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--isci" in sys.argv:
        depo, slug, an_s, cikti = arg
        return isci(depo, slug, an_s, cikti)
    slug = arg[0] if arg else "supervise"
    sys.path.insert(0, str(BURASI))
    import kur_musteri as K
    gir, h = K._envanter(slug)
    if gir is None or h:
        raise SystemExit("envanter okunamadı: %s" % h)
    eksik = [t_ for _, _, t_ in gir if aciklama(t_) is None]
    if eksik:
        raise SystemExit("açıklaması olmayan envanter satırı (ACIKLAMA'ya eklenmeli, koddan okunarak): %s" % eksik)
    an_s = K.BASIM_ANI.findall((K.HEDEF / slug / "index.html").read_text(encoding="utf-8"))[0]
    t0 = time.time()
    with tempfile.TemporaryDirectory() as td:
        td = pathlib.Path(td)
        kok = K.kok_aynasi(slug, td / "kok")
        depo = K.depo_aynasi(slug, td / "depo")
        cj = td / "sonuc.json"
        r = subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve()), "--isci", str(depo), slug, an_s, str(cj)],
                           capture_output=True, text=True, timeout=3600, env=_ortam(RECLA_OLCUM_KOK=str(kok)))
        if r.returncode != 0:
            raise SystemExit("işçi durdu: %s" % (r.stderr or r.stdout)[-800:])
        S = json.loads(cj.read_text(encoding="utf-8"))
        S["ice_aktarma"] = ice_aktarma_olc(depo, slug, an_s, kok)
        # yazım: aynadaki depoda CLI basımı (dokunma kapısı dahil); üç evrenin okuma denetimi geçmeli
        env = _ortam(RECLA_OLCUM_KOK=str(kok))
        kod = ("import sys, os, json; sys.path.insert(0, %r); import kur_musteri as K\ni0 = len(K._OKUMA)\n"
               "s_, N_, v_, a_ = K.uret(%r); K.kapi_hepsi(s_, N_, v_, a_); K.yaz(%r, s_, v_['og'])\n"
               "gir, _ = K._envanter(%r); oku = [(t_, p_ if t_ == 'ortam' else os.path.realpath(p_)) for t_, p_ in K._OKUMA[i0:] if t_ != 'hata']\n"
               "say = {tok: sum(1 for t_, rp in oku if K.envanterde(t_, rp, [(k_, d_, tok)])) for k_, d_, tok in gir}\n"
               "print('SAYIM', json.dumps(say, ensure_ascii=False))\n" % (str(depo / "tools" / "kur"), slug, slug, slug))
        rb = subprocess.run([sys.executable, "-c", kod], capture_output=True, text=True, timeout=900, env=env)
        m_ = re.search(r"^SAYIM (.*)$", rb.stdout, re.M)
        S["yazim"] = {"cikis": rb.returncode, "son": (rb.stdout + rb.stderr).strip().splitlines()[-3:], "sayim": json.loads(m_.group(1)) if m_ else {}}
        S["ortam"], S["denetci"] = ortam_olc(K, depo, slug, kok, td)
    sure = time.time() - t0
    json_yol = [a.partition("=")[2] for a in sys.argv[1:] if a.startswith("--json=")]
    if json_yol:
        pathlib.Path(json_yol[-1]).write_text(json.dumps(S, ensure_ascii=False, indent=1), encoding="utf-8")
    yaz_tablo(K, slug, gir, S, an_s, sure)

def yaz_tablo(K, slug, gir, S, an_s, sure):
    R, A, L = S["sonuc"], S["an"], S["liste"]
    satir = []
    ozet = collections.Counter()
    for i_, (kip, deger, tok) in enumerate(gir, 1):
        ne_okunuyor = aciklama(tok)
        r = R.get(tok) if kip != "an" else None
        if tok in S["ice_aktarma"]:
            olcum = S["ice_aktarma"][tok]
            ulasir = "evet (gömülü)" if olcum.startswith("ULASTI") else "hayır"
        elif kip == "beyaz" and tok in S.get("beyaz", {}):
            b_ = S["beyaz"][tok]
            olcum = ("izinli değer sayfada: %s · değere işaret eklenince: %s · biçimi geçerli başka değer: %s" % (
                " · ".join("%s %s" % (k_, "evet" if v_ else "HAYIR") for k_, v_ in b_["sayfada"].items()),
                " · ".join("%s %s" % (k_, v_) for k_, v_ in b_["isaret"].items()), " · ".join("%s %s" % (k_, v_) for k_, v_ in b_["baska"].items())))
            ulasir = ("evet, yalnız izinli değer" if all(b_["sayfada"].values()) and all(v_.startswith("DUR") for v_ in b_["isaret"].values())
                      and all(v_ == "DUR (beyaz liste)" for v_ in b_["baska"].values()) else "?")
        elif r:
            n_u = len(r["ulasan"])
            ulasir = ("**evet**" if n_u else ("evet, kapılı (değer sayfada, değişince DUR)" if r.get("gorunen_dur") else
                                               ("yalnız sayı" if r["sayi_etki"] else "hayır")))
            ornek = " · ".join("%s%s: \"%s\"" % ("satır " if r["tur"] == "metin" else "", k_, v_.replace("|", "\\|")) for k_, v_ in list(r["ornek"].items())[:2])
            olcum = ("işaret %d/%d birimde metne ulaştı%s · DUR %d · sessiz %d · sayı %d/%d sayfayı değiştirdi%s%s"
                     % (n_u, r["birim"], (" (%s)" % ornek) if ornek else "", len(r["duran"]), r["sessiz"], len(r["sayi_etki"]), r["sayi"],
                        (" · değeri sayfada görünen yaprak %d, değişince DUR %d (%s)" % (r["gorunen"], r["gorunen_dur"], " · ".join(r["gorunen_ornek"]).replace("|", "\\|")))
                        if r.get("gorunen_dur") else "", "" if r.get("temel_ayni", True) else " · GERİ ALINAMADI"))
        elif kip == "an":
            olcum = "anı +1 gün → sayfa %s" % {"DEGISTI": "DEĞİŞTİ", "AYNI": "aynı", "DUR": "DUR"}[A.get(tok, "?")] if A.get(tok) else "ölçülmedi"
            ulasir = "evet (saat)" if A.get(tok) == "DEGISTI" else "hayır"
        elif kip == "liste" and tok in L:
            olcum = "işaret adlı dosya eklendi → %s" % {"ULASTI": "SAYFADA", "DEGISTI": "sayfa değişti", "AYNI": "sayfa aynı, işaret yok", "DUR": "DUR"}[L[tok]]
            ulasir = "evet" if L[tok] in ("ULASTI", "DEGISTI") else "hayır"
        elif tok.endswith("supervise-ozet-denetim.txt"):
            olcum = "ikinci GEÇTİ satırı → sayfa %s" % S["ozet_denetim"]
            ulasir = "evet (sayı)" if S["ozet_denetim"].startswith("DEGISTI") else "hayır"
        elif kip == "ortam":
            ad_ = tok.split("/", 1)[1]
            ne_okunuyor = K.ORTAM_GIRDI[ad_][1] if ad_ in K.ORTAM_GIRDI else aciklama(tok)
            tur_, _, ul_ = deger.partition(":")
            olcum = "tür %s · " % tur_ + " · ".join("%s → %s" % (ne_, s_) for ne_, s_ in S.get("ortam", {}).get(ad_, [])) if S.get("ortam", {}).get(ad_) \
                else "tür %s · ölçülmedi" % tur_
            ulasir = {"değeri-ulaşmaz": "hayır (değer basılmaz)", "okunmaz": "hayır (üretici okumaz)",
                      "içerik-yalnız-envanter-yolu": "evet, içerik (yalnız envanterdeki depo yolu)",
                      "görsel-yalnız-tek-yol": "evet, görsel (yalnız tek yol + sürüm)"}.get(ul_, ul_)
        elif kip == "arac":
            olcum = ("tek yol, sürüm %r (satırın değeri) · RECLA_KROM ve HOME denemeleri ortam satırlarında · gerçek basımda (uret · kapı, dokunma "
                     "dahil · yaz) okuma denetimi geçti (çıkış %s)" % (deger, S["yazim"]["cikis"]))
            ulasir = "evet, görsel (og.png)"
        elif tok.startswith("KOK/Robotlar/kurulum/skills/geo/"):
            d_ = S.get("denetci") or {}
            olcum = ("basım okumaz (işaret ölçülmez) · aynadaki denetle.py'ye yorum satırı → --kilit çıkış %s: %s"
                     % (d_.get("cikis"), " · ".join(d_.get("kirmizi", [])[:3]) or "KIRMIZI yok")) if d_ else "ölçülmedi"
            ulasir = "evet (sayı, denetim kaydı üzerinden)"
        elif tok.startswith("DEPO/test/kilit") and (kip == "liste" or "*" in tok):
            n_ = S["yazim"]["sayim"].get(tok, 0)
            olcum = "gerçek basımda %d kez %s (kilit defteri denetimi); okuma denetimi geçti (çıkış %s)" % (n_, "listelendi" if kip == "liste" else "okundu", S["yazim"]["cikis"])
            ulasir = "hayır (yalnız kilit defteri denetimi)"
        elif kip in ("kapi", "arac") or tok == "HEDEF":
            n_ = S["yazim"]["sayim"].get(tok, 0)
            olcum = ("gerçek basımda (uret · kapı, dokunma dahil · yaz) %d kez %s; okuma denetimi geçti (çıkış %s)"
                     % (n_, "listelendi" if kip in ("arac",) or tok == "HEDEF" else "okundu", S["yazim"]["cikis"])) if n_ else \
                    "bu basımda okunmadı (ms-playwright bu makinede ~/Library/Caches altında; ikinci yer boş) · okuma denetimi geçti (çıkış %s)" % S["yazim"]["cikis"]
            ulasir = "hayır (yalnız kapı)" if kip != "arac" else "hayır (araç)"
        elif tok.endswith(("kur_musteri.py", "ipucu.py", "ders_cozucu.py")):
            olcum = "kod (işaret ölçülmez): sayfanın her baytını bu kod üretir"
            ulasir = "evet (kod)"
        elif tok.endswith(("supervise-girdi.sha256", "supervise-teklif.sha256")):
            olcum = "kilit: yalnız özet; tutmazsa DUR"
            ulasir = "hayır"
        else:
            olcum, ulasir = "ölçülmedi", "?"
        yol_ = {"sha256": "(a) sha256 kilidi", "an": "(a) an kilidi (mtime)", "teklif": "(a) teklif bölüm kilidi", "beyaz": "(b) beyaz liste IZINLI_OLGU",
                "depo": "R2 depo (PR farkı)", "liste": "yol kümesi (listeleme)", "kapi": "yol kümesi (yazım kapısı)",
                "arac": "(4) tek yol + sürüm; ikilinin baytı R4", "ortam": "(4) ortam satırı: envanter + tür"}[kip]
        ozet[(kip, ulasir.split(" ")[0].strip("*"))] += 1
        satir.append("| %d | `%s` | %s | %s | %s | %s |" % (i_, tok.replace("|", "\\|"), ne_okunuyor, ulasir, olcum, yol_))
    metne = [(k_, t_) for k_, d_, t_ in gir if (k_ != "an" and R.get(t_) and (R[t_]["ulasan"] or R[t_]["sayi_etki"] or R[t_].get("gorunen_dur")))
             or (k_ == "an" and A.get(t_) == "DEGISTI") or (k_ == "beyaz")
             or t_ in S["ice_aktarma"] and S["ice_aktarma"][t_].startswith("ULASTI") or (t_.endswith("supervise-ozet-denetim.txt"))
             or t_.startswith("KOK/Robotlar/kurulum/skills/geo/") or k_ == "arac"
             or (k_ == "ortam" and d_.split(":", 1)[-1] in ("içerik-yalnız-envanter-yolu", "görsel-yalnız-tek-yol"))]
    kilitsiz_metne = [t_ for k_, t_ in metne if k_ not in ("sha256", "an", "teklif", "beyaz", "depo", "arac", "ortam")]
    md = [
        "# %s · GİRDİ ENVANTERİ · ölçüm tablosu" % slug.upper(),
        "",
        "Şef kararı 24 Eyl (1), PR #55 onarım 5 ve 6. Envanter ve kilit: `test/kilit/%s-girdi.sha256` (üretici `--girdi-yaz` ile, basımın okuma izinden)." % slug,
        "Bu tablo `tools/kur/envanter_olc.py %s` çıktısıdır, elle yazılmaz. Basım anı %s (dondurulmuş), ölçüm %d sn, işaret %d."
        % (slug, an_s, sure, S["isaret"]),
        "",
        "**Ölçüm yöntemi.** Geçici aynada, üreticinin kopyasıyla, kilitsiz kipte (hiçbir şey yazılmaz). Her birime (metin dosyasında dolu satır, JSON'da",
        "metin yaprağı) kendine özgü işaret sözcüğü eklenir; dört yer denenir (satır sonu · ilk boşluktan sonra · son noktalamadan önce · satır başı),",
        "üretici durursa küme ikiye bölünür. Taze basımın beş sayfasında işaret görünürse birim **metne ulaşır**. Rakamlı satırda ilk sayı, JSON'da",
        "her sayı yaprağı bir artırılır: sayfa baytı değişirse sayı ulaşır. `DUR` = o birimi değiştiren her yerleşimde üretici durdu (kapı).",
        "`sessiz` = üretici geçti, işaret sayfada yok.",
        "",
        "**Sonuç.** Metne (ya da sayfaya sayı/saat olarak) ulaşan girdi %d; hepsi (a) kanonik özet kilidinde, (b) beyaz listede ya da depoda (R2)."
        % len(metne) + (" **Kilitsiz ulaşan: %s**" % kilitsiz_metne if kilitsiz_metne else " Kilitsiz ulaşan 0."),
        "Anı okunan dosya dışındaki %d dosyanın anı birlikte 3 saat ileri alındı → sayfa %s. Yazım evresi (gerçek CLI basımı, dokunma kapısı dahil): çıkış %s, "
        "envanter dışı okuma 0." % (A["_obur"]["dosya"], {"AYNI": "aynı", "DEGISTI": "DEĞİŞTİ", "DUR": "DUR"}[A["_obur"]["sonuc"]], S["yazim"]["cikis"]),
        "",
        "**Ortam (onarım 6, şef kararı 24 Eyl (4)).** %d ortam değişkeni satır; her biri başka ama geçerli bir değere çevrilip aynadaki depoda `--kilit` "
        "koştu: %d deneme, beklenenle aynı %d (YEŞİL = altı dosya og.png dahil bayt aynı; DUR = üretici durdu). Başsız tarayıcı tek yol + sürüm; "
        "ikilinin baytı, sistem önbellekleri ve depo dışından verilen değişkenin kendisi R4 (kabul edilen risk)."
        % (sum(1 for k_, _, _ in gir if k_ == "ortam"), sum(len(v_) for v_ in S.get("ortam", {}).values()),
           sum(1 for v_ in S.get("ortam", {}).values() for _, s_ in v_ if not s_.startswith("BEKLENMEYEN"))),
        "",
        "| # | yol | ne okunuyor (koddan) | sayfa metnine ulaşıyor mu | ölçüm | kilit yolu |",
        "|---|---|---|---|---|---|",
    ] + satir + [""]
    hedef = K.DEPO / "test" / "kilit" / ("%s-girdi-envanter.md" % slug)
    hedef.write_text("\n".join(md), encoding="utf-8")
    print("%s yazıldı · %d satır · metne ulaşan %d · kilitsiz ulaşan %d · yazım çıkışı %s · %d sn"
          % (hedef.relative_to(K.DEPO), len(gir), len(metne), len(kilitsiz_metne), S["yazim"]["cikis"], sure))
    beklenmeyen = [s_ for v_ in S.get("ortam", {}).values() for _, s_ in v_ if s_.startswith("BEKLENMEYEN")]
    # R1 (onarım 6): tablo test/kilit/ altında; değeri (dosyanın sha256'sı) değişince kilit defterine satır
    gerekce = ([a_.partition("=")[2] for a_ in sys.argv[1:] if a_.startswith("--gerekce=")] or [None])[-1] or \
        "ölçüm tablosu yeniden üretildi (envanter_olc.py %s): %d satır, metne ulaşan %d, kilitsiz ulaşan %d, ortam denemesi %d" % (
            slug, len(gir), len(metne), len(kilitsiz_metne), sum(len(v_) for v_ in S.get("ortam", {}).values()))
    b_ = K.defter_bolumu(K.MUSTERI[slug], hedef.name, hedef.read_bytes(), gerekce, yazan="envanter_olc.py")
    if b_:
        K.kilit_farki_ekle(K.MUSTERI[slug], b_)
        print("kilit defteri: %s satırı eklendi" % hedef.name)
    if kilitsiz_metne or S["yazim"]["cikis"] != 0 or A["_obur"]["sonuc"] != "AYNI" or beklenmeyen or (S.get("denetci") or {}).get("cikis") == 0:
        print("BEKLENMEYEN: %s" % beklenmeyen[:4] if beklenmeyen else "")
        raise SystemExit(1)

if __name__ == "__main__":
    main()
