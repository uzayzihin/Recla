# /app/runkeyboard veri üreticisi · E dalgası e-runkeyboard (şef Recla Move [2480c3] · 2 Eki)
# Ne yapar: B6 prototipinin ölçülmüş verisini (Robotlar/site/cikti/20261002-runkeyboard/site/app/runkeyboard/veri.json, 07:06)
#   canlı adrese uygun hâle getirir. Değer UYDURMAZ, yalnız biçim değiştirir:
#   (1) her kanıtın "yol"u korunur (Mac'teki dosya); "adres" alanı yalnız o sayfa BU depoda gerçekten varsa yazılır.
#       Yoksa adres null kalır ve sayfa bağlantı değil düz yazı gösterir (canlıda 404 olacak bağlantı = çıkmaz, K102 · madde 7).
#   (2) yasak söz ("müşteri") ve uzun tire kalırsa durur.
# Kullanım:
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py --ilk <B6 veri.json>   # ilk alım
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py                        # birleştirmeden sonra: adresleri depoya göre yeniden çöz
#   python3 tools/kur/runkeyboard/kur_runkeyboard.py --denetle              # yazmadan: kaç kanıtın adresi var, kaçı düz yazı
import argparse, json, os, re, sys

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
CIKTI = os.path.join(KOK, "app", "runkeyboard", "veri.json")
YASAK = re.compile(r"(?i)müşteri|musteri|—")

# Mac'teki dosya → canlıda olacağı yol (E dalgası planı: zincir siteleri /zincir/<site>, önizleme /zincir · ortak kural 3 ve madde 9).
ESLEME = {
    "Robotlar/site/cikti/20261002-c3v2-pcssoft/pcssoft/index.html": "/zincir/pcssoft",
    "Robotlar/site/cikti/20261002-c3v2-cryptohighway/cryptohighway/index.html": "/zincir/cryptohighway",
    "Robotlar/site/cikti/20261002-c3v2-uzayzihin/uzayzihin/index.html": "/zincir/uzayzihin",
    "Robotlar/site/cikti/20261002-c3v2-uzayzihin/uzayzihin/hikaye.html": "/zincir/uzayzihin/hikaye",
    "Robotlar/site/cikti/20261002-zincir-onizleme/index.html": "/zincir",
}


# Görünen ad düzeltmeleri (bağlam zorunlu bölümü · 03-ANAYASA S4/S15 + D9): "ders" tabiri yerine Kaynak İzi; iç unvan ("şef") yerine Recla.
# Değer değil ad: ölçülmüş durum/sayı/saat değişmez. Birebir alıntılar (tuslar.sorular metni) dokunulmaz.
ADLAR = [
    (("halkalar", 0, "etiket"), "Ders kararı", "Strategic Marketing"),
    (("halkalar", 0, "aciklama"), "Strategic Marketing dersinin site için verdiği kararlar", "Kaynak İzi: Strategic Marketing'in site için verdiği kararlar"),
    (("halkalar", 1, "aciklama"), "işletmenin teklifi, derse göre", "işletmenin teklifi, Kaynak İzi'ne göre"),
    (("turler", 2, "ne"), "serbest metinli iş isteği, şefe gider", "serbest metinli iş isteği, Recla'ya gider"),
]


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


def isle(v):
    adlari_duzelt(v)
    sayac = {"adresli": 0, "duz": 0}
    for site in v["zincir"].values():
        for h in site.values():
            for k in h["kanit"]:
                k["adres"] = coz(k["yol"])
                sayac["adresli" if k["adres"] else "duz"] += 1
    v["tuslar"]["adres"] = coz(v["tuslar"]["kaynak"])
    sayac["adresli" if v["tuslar"]["adres"] else "duz"] += 1
    metin = json.dumps(v, ensure_ascii=False)
    m = YASAK.search(metin)
    if m:
        raise SystemExit("YASAK SÖZ/İŞARET veride: %r" % m.group(0))
    return v, sayac


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--ilk", help="B6 veri.json yolu (ilk alım)")
    a.add_argument("--denetle", action="store_true")
    g = a.parse_args()
    kaynak = g.ilk or CIKTI
    if not os.path.isfile(kaynak):
        raise SystemExit("VERİ YOK: " + kaynak)
    v = json.load(open(kaynak, encoding="utf-8"))
    for alan in ("uretildi", "canli_olcum", "zincir", "sayim", "tuslar", "iz", "turler", "siteler", "halkalar", "kopru"):
        if alan not in v:
            raise SystemExit("ALAN YOK: " + alan)
    # sayım veriyle tutarlı mı (sayfa sayıyı veriden okur; tutmazsa durur)
    say = {"tam": 0, "kismen": 0, "yok": 0}
    for site in v["zincir"].values():
        for h in site.values():
            say[h["durum"]] += 1
    if say != {k: v["sayim"][k] for k in say}:
        raise SystemExit("SAYIM TUTMADI: %r ≠ %r" % (say, v["sayim"]))
    v, sayac = isle(v)
    print("kanıt: %d adresli · %d düz yazı (adres depoda yok)" % (sayac["adresli"], sayac["duz"]))
    if g.denetle:
        return
    json.dump(v, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(CIKTI, "a", encoding="utf-8").write("\n")
    print("yazıldı:", os.path.relpath(CIKTI, KOK))


if __name__ == "__main__":
    main()
