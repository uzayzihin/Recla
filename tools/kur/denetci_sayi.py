# -*- coding: utf-8 -*-
"""Denetçi sayısı tek kaynaktan: tools/kur/envanter-son.json (envanter.py yazar) · ek[kanit].parca[hukum].sayi + an.
Ana sayfa · /yatirimci · /robots aynı sayıyı ve aynı sayım saatini gösterir; sayı elle yazılmaz.
Kullanım:  python3 tools/kur/denetci_sayi.py          → üç sayfaya basar (aynı sayı yeniden basılırsa değişiklik 0)
           python3 tools/kur/denetci_sayi.py --sina   → yalnız denetler; sapan satır varsa 1 ile çıkar
           --kok DİZİN                                 → sayfaları o dizinden okur (sınama kopyası)"""
import json, pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22
KUR = pathlib.Path(__file__).resolve().parent
KOK = KUR.parent.parent
AY_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
AY_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

def kaynak(yol=KUR/"envanter-son.json"):
    d = json.loads(pathlib.Path(yol).read_text(encoding="utf-8"))
    n = [p["sayi"] for e in d["ek"] if e["id"] == "kanit" for p in e["parca"] if p["id"] == "hukum"]
    if len(n) != 1: raise SystemExit("envanterde denetçi sayısı tek değil: %r" % n)
    m = re.match(r"\d{4}-(\d\d)-(\d\d)T(\d\d):(\d\d)", d["an"])
    ay, gun, sa, dk = int(m.group(1)), int(m.group(2)), m.group(3), m.group(4)
    return {"n": n[0], "an_tr": "%d %s %s:%s" % (gun, AY_TR[ay-1], sa, dk), "an_en": "%s %d, %s:%s" % (AY_EN[ay-1], gun, sa, dk)}

def metin(k):
    return {
      "giris": ("Probotların işini ayrı bir denetçi kontrol eder; geçmeyen işler de kayıtta kalır. %s sayımı: %d kontrol." % (k["an_tr"], k["n"]),
                "A separate auditor checks the probots' work; failed work stays in the log too. Count of %s: %d checks." % (k["an_en"], k["n"])),
      "kayit": ("Denetçinin kaydı (%s sayımı): %d kontrol" % (k["an_tr"], k["n"]),
                "The auditor’s record (%s count): %d checks" % (k["an_en"], k["n"])),
      "rozet": ("%s sayımı: %d kontrol" % (k["an_tr"], k["n"]), "Count of %s: %d checks" % (k["an_en"], k["n"])),
    }

# Satır kalıpları: eski biçim (sayfa basıldığı gün) ya da bu aracın biçimi. Kalıp sayısı sayfa başına sabit; sapan sayı DURUR.
_AN_TR = r"\d{1,2} [A-ZÇĞİÖŞÜ][a-zçğıöşü]{2} \d\d:\d\d"
_AN_EN = r"[A-Z][a-z]{2} \d{1,2}, \d\d:\d\d"
def kurallar(k):
    t = metin(k)
    giris_tr = r"Probotların işini ayrı bir denetçi kontrol eder(?:\. Kaydı, geçmeyenler dahil: \d+ hükümden \d+'\w+ geçti(?: \([^)]*\))?, \d+ saptı, \d+ eksik\.|; geçmeyen işler de kayıtta kalır\. %s sayımı: \d+ kontrol\.)" % _AN_TR
    giris_en = r"A separate auditor checks the probots' work(?:\. Its log, failures included: \d+ of \d+ verdicts passed(?: \([^)]*\))?, \d+ drifted, \d+ incomplete\.|; failed work stays in the log too\. Count of %s: \d+ checks\.)" % _AN_EN
    kayit_tr = r"Denetçinin kaydı (?:\((?:tamamı|%s kesiti|%s sayımı)\)): \d+ (?:hüküm|kontrol)" % (_AN_TR, _AN_TR)
    kayit_en = r"The auditor[’']s record (?:\((?:all of it|[A-Z][a-z]{2} \d+, \d\d:\d\d snapshot|%s count)\)): \d+ (?:verdicts|checks)" % _AN_EN
    rozet_tr = r"(?:\d+ hükümden \d+'\w+ geçti \(%s\)|%s sayımı: \d+ kontrol)" % (_AN_TR, _AN_TR)   # ay adı sabit değil (5 Eki: "Eyl" sabiti Ekim verisinde tutmuyordu)
    rozet_en = r"(?:\d+ of \d+ verdicts passed \([A-Z][a-z]{2} \d+, \d\d:\d\d\)|Count of %s: \d+ checks)" % _AN_EN
    return {
      "index.html": [(giris_tr, t["giris"][0], 2), (giris_en, t["giris"][1], 1), (kayit_tr, t["kayit"][0], 2), (kayit_en, t["kayit"][1], 1)],
      "yatirimci.html": [(rozet_tr, t["rozet"][0], 2), (rozet_en, t["rozet"][1], 1), (kayit_tr, t["kayit"][0], 2), (kayit_en, t["kayit"][1], 1),
                         (r"(?:\d+ saptı · \d+ eksik · )?en son altısı aşağıda", "en son altısı aşağıda", 2),
                         (r"(?:\d+ drifted · \d+ incomplete · )?the latest six are below", "the latest six are below", 1)],
      "robots.html": [(kayit_tr, t["kayit"][0], 4), (kayit_en, t["kayit"][1], 2),
                      (r"(Son kayıt: %s · )\d+ (?:hüküm|kontrol)" % _AN_TR, lambda m: m.group(1) + "%d kontrol" % k["n"], 2),
                      (r"(Last record: %s · )\d+ (?:verdicts|checks)" % _AN_EN, lambda m: m.group(1) + "%d checks" % k["n"], 1),
                      (r"\d+ denetçi (?:hükmü|kontrolü)", "%d denetçi kontrolü" % k["n"], 2),
                      (r"\d+ auditor (?:verdicts|checks)", "%d auditor checks" % k["n"], 1)],
    }

# Tek tam (3 Eki): canlı (main) sayfalar denetçi satırını günlükten basar ("182 hükümden … geçti", "Denetçinin kaydı (tamamı)", "… kesiti");
#   o satırların günlükle eşliğini test/sayi-esligi.test.mjs denetler. Bu araç yalnız envanter biçimli ("… sayımı: N kontrol") satırları yönetir.
GUNLUK = re.compile(r"hüküm|hükm|verdict|tamamı|all of it|kesiti|snapshot|saptı|drifted")

def isle(kok=KOK, k=None, yaz=True):
    k = k or kaynak()
    sapan, degisen = [], []
    for ad, kural in kurallar(k).items():
        p = K22.yol(pathlib.Path(kok), ad) if pathlib.Path(kok).resolve() == pathlib.Path(KOK).resolve() else pathlib.Path(kok)/ad   # KA22: depo kökünde taşınan sayfa old/
        s = p.read_text(encoding="utf-8"); yeni = s
        for desen, hedef, beklenen in kural:
            bul = list(re.finditer(desen, yeni))
            if len(bul) != beklenen:
                sapan.append("%s: %r kalıbı %d kez (beklenen %d)" % (ad, desen[:50], len(bul), beklenen)); continue
            for m in bul:
                if GUNLUK.search(m.group(0)): continue   # canlı günlük biçimi: eşliği test/sayi-esligi denetler
                h = hedef(m) if callable(hedef) else hedef
                if m.group(0) != h: sapan.append("%s: %r ≠ %r" % (ad, m.group(0)[:70], h[:70]))
            yeni = re.sub(desen, lambda m: m.group(0) if GUNLUK.search(m.group(0)) else (hedef(m) if callable(hedef) else hedef), yeni)
        if yaz and yeni != s: p.write_text(yeni, encoding="utf-8"); degisen.append(ad)
    return sapan, degisen

if __name__ == "__main__":
    sina = "--sina" in sys.argv
    kok = pathlib.Path(sys.argv[sys.argv.index("--kok") + 1]) if "--kok" in sys.argv else KOK
    sapan, degisen = isle(kok, yaz=not sina)
    if sina:
        for x in sapan: print("SAPAN", x)
        print("denetçi sayısı: %d sapan satır" % len(sapan)); sys.exit(1 if sapan else 0)
    print("basıldı:", ", ".join(degisen) or "değişiklik 0")
    kalan, _ = isle(kok, yaz=False)
    if kalan: print("\n".join(kalan)); sys.exit(1)
