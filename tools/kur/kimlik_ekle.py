# -*- coding: utf-8 -*-
"""Baloncuk sözlüğüne (kimlikler3.js RC_KIMLIK) eksik ders kimliğini KARTTAN ekler. Elle ad yazılmaz.
Kullanım:  python3 tools/kur/kimlik_ekle.py waxH48FI iBfWjTFg ...
Kart başlığı biçimi (ölçüldü, 22 Eyl): `# <Ders adı> · `<kimlik>` · <Alan> › <bölüm> › ... › <modül> · <süre> sn`
Yazılan ad: "<Ders adı> · <modül> · <Alan>" (sözlükteki mevcut biçim). Profesörün sözü (RC_SOZ) EKLENMEZ:
söz kartın birebir alıntısından seçilir ve seçim bir yargıdır; boş söz = baloncuk yalnız adı gösterir.
Kart yoksa ham künyeye (Masters/…/00-DERS.md, tek eşleşme) bakar; o da yoksa DURUR (uydurma ad yok). Kaynağın özel adları (8 yasaklı ad) başlıkta geçerse DURUR.
Terim kuralı (kullanıcı kararı 23 Eyl 01:10, MEKANIZMA-ADI: "ders" → kaynak izi · Source Trail HER yüzeyde, EN "lesson"
dahil): ad ziyaretçiye basılır (baloncuk başlığı + çipin aria-label'ı). Kart başlığındaki "Lesson" sözcüğü düşer
("LIVE BEGINNER LESSON #15" → "LIVE BEGINNER #15"); düşürdükten sonra tabir kalırsa DURUR, ad elle yazılmaz.
Kapının kendisi basımda kur_ortak.terim_kapisi() (#45 robot denetimi 23 Eyl 07:09: kapı adları taramıyordu)."""
import sys, re, json, pathlib, os
KUR = pathlib.Path(__file__).resolve().parent
KARTLAR = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", pathlib.Path.home()/"Documents"/"$"))/"Bilinc"/"kartlar"
MASTERS = KARTLAR.parent.parent/"Masters"
YASAK = re.compile(r"TRW|The Real World|Real World|kamp[üu]s|Dojo|puzzle|cheatsheet|\bCIA\b", re.I)   # CIA: kur_insider.YASAK_AD (öz-denetim 26 Eyl 171725 E1)
# kur_ortak.TERIM_TR / TERIM_EN ile aynı sözcükler (kur_ortak içe aktarılınca ölçüm kapıları koşar; burada gerekmez).
TERIM_DUS = re.compile(r"\s*\blessons?\b", re.I)
TERIM = re.compile(r"(?i)\blessons?\b|\bprofessor|(?<![a-zçğıöşüâîû])(?:ders|profesör)")
ALAN = {"ai-automation": "AI Automation", "strategic-marketing": "Strategic Marketing", "profit-systems": "Profit Systems"}

def ad_bul(kimlik):
    for alan_dizin, alan_ad in ALAN.items():
        f = KARTLAR/alan_dizin/(kimlik + ".md")
        if f.exists():
            ilk = f.read_text(encoding="utf-8").splitlines()[0]
            m = re.match(r"#\s*(.+?)\s*·\s*`%s`\s*·\s*(.+)$" % re.escape(kimlik), ilk)
            if not m: raise SystemExit("kart başlığı beklenen biçimde değil: %s: %r" % (f, ilk[:120]))
            ders, yol = m.group(1).strip(), m.group(2)
            ders = re.sub(r"\s{2,}", " ", TERIM_DUS.sub("", ders)).strip()
            yol = re.sub(r"\s*·\s*[\d.,]+\s*sn\s*$", "", yol)
            yol = re.sub(r"\s*·\s*video yok.*$", "", yol)          # süre yerine not taşıyan kart (ölçüldü: 01KZ7WTX…)
            parca = [x.strip() for x in yol.split("›")]
            # Yolun son öğesi çoğu kartta modül, bazısında dersin kendi adı (ölçüldü: iBfWjTFg "… › Call Control").
            son = [x for x in parca[1:] if x.lower() != ders.lower()]
            modul = son[-1] if son else ""
            if modul.lower() == ders.lower(): modul = ""
            ad = " · ".join(x for x in (ders, modul, alan_ad) if x)
            if YASAK.search(ad): raise SystemExit("yasaklı kaynak adı: %s → %r" % (kimlik, ad))
            if TERIM.search(ad): raise SystemExit("eski tabir adda kaldı: %s → %r (ders · profesör · lesson · professor). EKLENMEDİ" % (kimlik, ad))
            return ad
    return ham_ad_bul(kimlik)

def ad_kur(kimlik, ders, parca, alan_ad):
    ders = re.sub(r"\s{2,}", " ", TERIM_DUS.sub("", ders)).strip()
    son = [x for x in parca[1:] if x.lower() != ders.lower()]
    modul = son[-1] if son else ""
    if modul.lower() == ders.lower(): modul = ""
    ad = " · ".join(x for x in (ders, modul, alan_ad) if x)
    if YASAK.search(ad): raise SystemExit("yasaklı kaynak adı: %s → %r" % (kimlik, ad))
    if TERIM.search(ad): raise SystemExit("eski tabir adda kaldı: %s → %r (ders · profesör · lesson · professor). EKLENMEDİ" % (kimlik, ad))
    return ad

def ham_ad_bul(kimlik):
    """Kart yoksa ham künye: Masters/<alan>/…/00-DERS.md (00-DERS-BELGE.py yazar; "her satır diskten ölçüldü").
    Satırlar birebir aranır: "**Ders kimliği:** `<kimlik>`" tek dosyada olmalı; ad "# <başlık>", yol "**Yol:**", alan "**Kampüs:**"."""
    hedef = "**Ders kimliği:** `%s`" % kimlik
    bulunan = []
    for alan_dizin in ALAN:
        kok = MASTERS/alan_dizin
        if not kok.exists(): continue
        for f in kok.rglob("00-DERS.md"):
            if any(p.startswith("_") for p in f.relative_to(kok).parts): continue
            t = f.read_text(encoding="utf-8", errors="replace")
            if hedef in t.splitlines(): bulunan.append((alan_dizin, f, t))
    if len(bulunan) != 1:
        raise SystemExit("kart yok ve ham künye %d dosyada: %s (%s ve %s altında). EKLENMEDİ" % (len(bulunan), kimlik, KARTLAR, MASTERS))
    alan_dizin, f, t = bulunan[0]
    satir = t.splitlines()
    baslik = [x for x in satir if x.startswith("# ")]
    yol = [x for x in satir if x.startswith("**Yol:** `")]
    kampus = [x for x in satir if x.startswith("**Kampüs:** ")]
    if len(baslik) != 1 or len(yol) != 1 or len(kampus) != 1:
        raise SystemExit("ham künye beklenen biçimde değil: %s" % f)
    alan_ad = kampus[0][len("**Kampüs:** "):].strip()
    if alan_ad != ALAN[alan_dizin]:
        raise SystemExit("ham künyede kampüs klasörle uyuşmuyor: %s %r ≠ %r" % (f, alan_ad, ALAN[alan_dizin]))
    parca = [x.strip() for x in yol[0][len("**Yol:** `"):].rstrip("`").split("/")]
    ad = ad_kur(kimlik, baslik[0][2:].strip(), [alan_ad] + parca, alan_ad)
    print("ham künye  %-28s %s" % (kimlik, f))
    return ad

def main(ids):
    f = KUR/"kimlikler3.js"; t = f.read_text(encoding="utf-8")
    m = re.search(r"(window\.RC_KIMLIK = )(\{.*?\})(;\n)", t, re.S); K = json.loads(m.group(2))
    yenile = "--yenile" in ids; ids = [i for i in ids if i != "--yenile"]
    yeni = {i: ad_bul(i) for i in ids if yenile or i not in K}
    if not yeni: print("eklenecek kimlik yok"); return
    K.update(yeni)
    t = t[:m.start(2)] + json.dumps(K, ensure_ascii=False) + t[m.end(2):]
    f.write_text(t, encoding="utf-8")
    for i, a in yeni.items(): print("eklendi  %-28s %s" % (i, a))

if __name__ == "__main__":
    main(sys.argv[1:])
