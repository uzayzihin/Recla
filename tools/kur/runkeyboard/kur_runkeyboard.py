# /app/runkeyboard veri üreticisi · E dalgası e-runkeyboard (2 Eki) · onarım 1 (gizlilik)
# Ne yapar: B6 prototipinin ölçülmüş verisini (KAYNAK, Mac'teki dosya) herkese açık app/runkeyboard/veri.json'a çevirir.
#   Değer UYDURMAZ; yalnız biçim değiştirir ve SÜZER (elle değil, her üretimde):
#   (1) iç dosya yolu, defter satırı, commit kısaltması, iç defter başlığı yayına girmez: "kaynak"/"yol" alanları ve Kaynak İzi
#       defter satırları (iz) atılır; özetlerde (abc12345) gibi kısaltma silinir.
#   (2) soru metni yalnız sorunun kendisidir: ilk "?" işaretinden sonrası (iç bilgi veren ayrıntı, kişisel bilgi listesi) atılır.
#   (3) kanıtın "adres"i yalnız o sayfa BU depoda varsa yazılır (yoksa yalnız adı; çıkmaz bağlantı yok).
#   (4) Kaynak İzi = bu sayfanın düzenini veren ders kararları: kampüs · K numarası · ders adı · karar (kararlar.csv'den, K = satır no).
#   (5) yayın kapısı: süzülmüş çıktıda YASAK_YAYIN ya da yasak söz kalırsa yazmadan durur.
# tools/ yayın dışı (.vercelignore); bu dosyadaki yollar canlıya çıkmaz.
# Kullanım:
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py              # B6 verisinden üret (birleştirmeden sonra da: adresleri depoya göre çözer)
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py --denetle    # yazmadan: kapı + sayılar
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py --kapi DOSYA # yalnız yayın kapısı (kırmızı örnek: eski veri.json KALDI)
import argparse, csv, json, os, re, sys

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
DOLAR = "/Users/thereader/Documents/$"
KAYNAK = os.path.join(DOLAR, "Robotlar/site/cikti/20261002-runkeyboard/site/app/runkeyboard/veri.json")
KARARLAR = os.path.join(DOLAR, "Robotlar/site/cikti/20261002-sm-aa-deneyim/kararlar.csv")
CIKTI = os.path.join(KOK, "app", "runkeyboard", "veri.json")
YASAK = re.compile(r"(?i)müşteri|musteri|—")
# Yayın kapısı (şef onarım 1): iç yol · defter · satır atfı · yerel cihaz ibaresi · iç defter başlığı · commit kısaltması
YASAK_YAYIN = re.compile(r"(Bilinc|Robotlar)/|eylem-defteri|\.jsonl:\d|Mac'te|LOCAL ·|[0-9a-f]{8}\)")
KAMPUS = {"SM": "Strategic Marketing", "AA": "AI Automation"}
# Sayfanın uyguladığı E-ADIMI kararları (SONUC'taki tablo ile aynı küme)
SAYFA_K = [749, 751, 1574, 1150, 180, 1598, 1199, 1196, 1537, 1814, 1481, 102, 1222, 96, 484]
TUR_AD = {"çip": "iş açıldı", "cip": "iş açıldı", "olcum": "ölçüm", "sonuc": "sonuç"}

# Mac'teki dosya → canlıda olacağı yol (E dalgası planı: zincir siteleri /zincir/<site>, önizleme /zincir · madde 9).
ESLEME = {
    "Robotlar/site/cikti/20261002-c3v2-pcssoft/pcssoft/index.html": "/zincir/pcssoft",
    "Robotlar/site/cikti/20261002-c3v2-cryptohighway/cryptohighway/index.html": "/zincir/cryptohighway",
    "Robotlar/site/cikti/20261002-c3v2-uzayzihin/uzayzihin/index.html": "/zincir/uzayzihin",
    "Robotlar/site/cikti/20261002-c3v2-uzayzihin/uzayzihin/hikaye.html": "/zincir/uzayzihin/hikaye",
    "Robotlar/site/cikti/20261002-zincir-onizleme/index.html": "/zincir",
}
# Görünen ad düzeltmeleri (03-ANAYASA S4/S15 + D9): "ders" tabiri yerine Kaynak İzi; iç unvan ("şef") yerine Recla.
ADLAR = [
    (("halkalar", 0, "etiket"), "Ders kararı", "Strategic Marketing"),
    (("halkalar", 0, "aciklama"), "Strategic Marketing dersinin site için verdiği kararlar", "Kaynak İzi: Strategic Marketing'in site için verdiği kararlar"),
    (("halkalar", 1, "aciklama"), "işletmenin teklifi, derse göre", "işletmenin teklifi, Kaynak İzi'ne göre"),
    (("turler", 1, "ne"), "yeni iş alınmaz; açmak yalnız Mac'te", "yeni iş alınmaz; yeniden açmak yalnız bilgisayardan"),
    (("turler", 2, "ne"), "serbest metinli iş isteği, şefe gider", "serbest metinli iş isteği, Recla'ya gider"),
    # E mentor-rk: zincirin 3. adımı "Prototip" değil, adımın kendi açıklamasındaki ad ("yeni site, yalnız bu bilgisayarda")
    (("halkalar", 2, "etiket"), "Prototip", "Yeni site"),
]
# E mentor-rk: zincir özeti ve Kaynak İzi kararlarında "prototip" sözü nötr ada döner (anlam aynı; birebir eşleşme, yoksa DURUR)
OZET_NOTR = {"tek prototip sürüyor; site sayfaları denetimde": "yeni site sürüyor; site sayfaları denetimde"}
KARAR_NOTR = {
    "K1199": ('Prototip yalan söylemez: "bu kurulu" değil, "sizin için kuracağım bu, işte böyle görünür" denir.',
              'Örnek kurulum yalan söylemez: "bu kurulu" değil, "sizin için kuracağım bu, işte böyle görünür" denir.'),
    "K1481": ("Üzerinde çalışılan prototip sayfası hazır değilse site haritasına konmaz; yalnız bulunmasını istediğin çalışan sayfalar.",
              "Üzerinde çalışılan sayfa hazır değilse site haritasına konmaz; yalnız bulunmasını istediğin çalışan sayfalar."),
}
# Onarım 2: K numarası (kararlar.csv satırı) iç izdir, yayına girmez; kart okunur Türkçe kararla kalır (kampüs · kaynağın adı · karar)
NOTR_KAPI = re.compile(r"(?i)prototip|(?<![\w])K\d+")


def adlari_duzelt(v):
    for yol, eski, yeni in ADLAR:
        o = v
        for p in yol[:-1]:
            o = o[p]
        if o[yol[-1]] == eski:
            o[yol[-1]] = yeni
        elif o[yol[-1]] != yeni:
            raise SystemExit("AD BEKLENMEDİK %r: %r" % (yol, o[yol[-1]]))


def depoda_var(adres):
    """Vercel cleanUrls ile servis edilecek dosya depoda var mı: /a/b → a/b.html ya da a/b/index.html."""
    y = adres.strip("/")
    adaylar = [os.path.join(KOK, y, "index.html")] + ([os.path.join(KOK, y + ".html")] if y else [])
    return any(os.path.isfile(a) for a in adaylar)


def coz(yol):
    a = ESLEME.get(yol)
    return a if a and depoda_var(a) else None


def temiz(s):
    """Özetten commit kısaltmasını ve boş kalan parantezi atar."""
    s = re.sub(r"\s*\((?:[^()]*?\s)?[0-9a-f]{7,40}\)", "", s)
    s = re.sub(r"\b[0-9a-f]{7,40}\b", "", s)
    return re.sub(r"\s{2,}", " ", s).strip()


def soru(m):
    i = m.find("?")
    return m[: i + 1] if i >= 0 else m


def kaynak_izi():
    satir = open(KARARLAR, encoding="utf-8").read().split("\n")
    baslik = next(csv.reader([satir[0]]))
    cikis = []
    for k in SAYFA_K:
        r = dict(zip(baslik, next(csv.reader([satir[k - 1]]))))
        if not r.get("karar") or r.get("kampus") not in KAMPUS:
            raise SystemExit("K%d okunamadı" % k)
        karar = r["karar"]
        if "K%d" % k in KARAR_NOTR:
            eski, yeni = KARAR_NOTR["K%d" % k]
            if karar != eski:
                raise SystemExit("KARAR BEKLENMEDİK K%d: %r" % (k, karar))
            karar = yeni
        cikis.append({"kampus": KAMPUS[r["kampus"]], "ad": r["ders"], "karar": karar})
    return cikis


def uret(v):
    adlari_duzelt(v)
    sayac = {"adresli": 0, "adsiz": 0}
    zincir = {}
    for site, hs in v["zincir"].items():
        zincir[site] = {}
        for h, c in hs.items():
            kn = []
            for k in c["kanit"]:
                a = coz(k["yol"])
                kn.append({"ad": k["ad"], "adres": a})
                sayac["adresli" if a else "adsiz"] += 1
            oz = temiz(c["ozet"])
            oz = OZET_NOTR.get(oz, oz)
            zincir[site][h] = {"durum": c["durum"], "ozet": oz, "kanit": kn,
                               "son": {"saat": c["son"]["saat"], "tur": TUR_AD.get(c["son"]["tur"], c["son"]["tur"])}}
    t = v["tuslar"]
    cikis = {
        "uretildi": v["uretildi"], "canli_olcum": v["canli_olcum"], "runkeyboard_app_ayni": v["runkeyboard_app_ayni"],
        "kopru": {"bagli": v["kopru"]["bagli"], "mac_programi_var": v["kopru"]["mac_programi_var"]},
        "turler": [{"ad": x["ad"], "ne": x["ne"], "onay": x["onay"]} for x in v["turler"]],
        "siteler": v["siteler"], "halkalar": v["halkalar"], "zincir": zincir, "sayim": v["sayim"],
        "tuslar": {"toplam": t["toplam"], "sayim": t["sayim"], "adres": coz(t["kaynak"]),
                   "sorular": [{"site": q["site"], "tur": q["tur"], "metin": soru(q["metin"])} for q in t["sorular"]]},
        "kaynak_izi": kaynak_izi(),
    }
    return cikis, sayac


def kapi(metin):
    b = [m.group(0) for m in YASAK_YAYIN.finditer(metin)] + [m.group(0) for m in YASAK.finditer(metin)]
    return b


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--kaynak", default=KAYNAK)
    a.add_argument("--denetle", action="store_true")
    a.add_argument("--kapi", metavar="DOSYA")
    g = a.parse_args()
    if g.kapi:
        b = kapi(open(g.kapi, encoding="utf-8").read())
        print("yayın kapısı: %s (%d bulgu%s)" % ("KALDI" if b else "GEÇTİ", len(b), ": " + " · ".join(sorted(set(b))[:6]) if b else ""))
        sys.exit(1 if b else 0)
    if not os.path.isfile(g.kaynak):
        raise SystemExit("VERİ YOK: " + g.kaynak)
    v = json.load(open(g.kaynak, encoding="utf-8"))
    say = {"tam": 0, "kismen": 0, "yok": 0}
    for site in v["zincir"].values():
        for h in site.values():
            say[h["durum"]] += 1
    if say != {k: v["sayim"][k] for k in say}:
        raise SystemExit("SAYIM TUTMADI: %r ≠ %r" % (say, v["sayim"]))
    c, sayac = uret(v)
    metin = json.dumps(c, ensure_ascii=False, indent=1)
    b = kapi(metin)
    if b:
        raise SystemExit("YAYIN KAPISI KALDI: " + " · ".join(sorted(set(b))))
    if NOTR_KAPI.search(metin):
        raise SystemExit("NÖTR KAPI KALDI: %s" % " · ".join(sorted(set(NOTR_KAPI.findall(metin)))[:6]))
    print("kanıt: %d bağlantılı · %d yalnız ad · Kaynak İzi %d karar · soru %d" % (sayac["adresli"], sayac["adsiz"], len(c["kaynak_izi"]), len(c["tuslar"]["sorular"])))
    if g.denetle:
        return
    open(CIKTI, "w", encoding="utf-8").write(metin + "\n")
    print("yazıldı:", os.path.relpath(CIKTI, KOK))


if __name__ == "__main__":
    main()
