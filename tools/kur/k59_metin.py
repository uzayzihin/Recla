#!/usr/bin/env python3
"""K59 iç unvan kapısı + basılı sayfa dönüştürücüsü · 29 Eyl 2026.

Kullanıcı 29 Eyl 02:43 (form cevabı, birebir): "Müşteri sayfasından çıksın (Recommended)" · 02:2x: "Hepsini işaretledim ama ders
talimatlarının daha iyi bir yol gösterimi varsa onu uygulayak". Ders kararı: Bilinc/orkestra/plan-anlik/20260929-K59-ISIM-METINLERI-KARAR.md
(K59a :44 logo yanı ne sattığını söyler · K59b :45 hakkımızda iç dil çıkar · K59c :46 ismin hikâyesi çıkar · K59d :47 sayıyla kanıt).

İç unvanlar (ICI_UNVAN) müşteri sayfalarında 0: The First Systemized · orkestra şefi · savaş lordu · MONEY IN ATTACK (+ "warlord",
aynı unvan cümlesinin İngilizcesi). İç belgeler (Bilinc, Robotlar) değişmez; bu araç yalnız depo dosyalarına bakar.

Üreticisi basan sayfalar ÜRETİCİDEN basılır (kur_ortak.LOGO_ALT · kur_cerceve · kur_kadro.TEPE_RECLA · envanter.ROBOT_METIN ·
cevap-ek/108). Bu dönüştürücü yalnız üreticisi #114 tabanında basamayan sayfalar içindir (kur_cevap: "site cümlesi sitede birebir yok
(50)", tabanda da; vaka/*-geo: "adlı sürüm basılmadı"): 23 cevap + cevaplar + 2 vaka. Metinler üreticidekiyle BİREBİR aynı dizgedir.

  python3 tools/kur/k59_metin.py --sina              # kırmızı örnekler: her unvan sayılır, dönüşüm beklenen metni verir
  python3 tools/kur/k59_metin.py --say <dosya>...    # "kalan iç unvan: N" (etiketler sökülerek de sayar)
  python3 tools/kur/k59_metin.py --uygula <dosya>... # basılı sayfayı dönüştürür
"""
import json, pathlib, re, sys

# 29 Eyl şef eki: "conductor" = "orkestra şefi"nin EN karşılığı, aynı karar (K59b · MR9:1075-1078 · HL:181-184). EN'de şef = "lead robot".
ICI_UNVAN = re.compile(r"The\s+First\s+Systemized|orkestra\s+şefi|savaş\s+lordu|MONEY\s+IN\s+ATTACK|war\s*lord|conductor", re.I)
# Unvan olmayan üçüncü taraf adları (sayılmaz, değişmez): GEO aracı firması "Conductor" (rakip listesi) · OpenAI sayfa adresi.
DIS_AD = ("Ahrefs, Conductor, Zeo", "/business/plugins/conductor/")
# K59a logo yanı (denetçi @2930f77 S5): logonun altında kampüs adı ("Strategic Marketing · …") durmaz; ders adı olarak metinde geçmesi serbest.
LOGO_ESKI = re.compile(r'class="(?:alt|rc-legal__brand-text)">\s*(?:<b>Recla</b>\s*<small>)?\s*Strategic\s+Marketing\s*·|<small>\s*Strategic\s+Marketing\s*·')

# Oturum başlığı önekleri (iç biçim: "ONARIM · …", "LOCAL · …") müşteri sayfasında 0 (5 Eki, denetçi 20261005-DENETCI-TEK-PROTOTIP-8138
#   §2: canlı /robots/<rol>/log 23 · /robots/kadro 48 görünür). Tablo prototip/tek-son kur_kelime.IC_IZ'nin (B32 · K3, 6 önek) ÜST
#   KÜMESİ: + "ÖLÇÜM" (7 önek; #145 denetçi ◐). Kip etiketi kalkar, büyük harfli tür etiketi okunur etikete döner, gerisi değişmez.
#   Kullanan: tools/robot/kalici.py (koşu başlığı + kapı) · kur_kadro (görev adı + kadro_kapisi) · test/robots-oturum-basligi (kalıp
#   buradan okunur, tek kaynak). Yeni önek yalnız buraya, iki sözlüğe birden.
OTURUM_BASLIGI = re.compile(r"(ÖZ-DENETİM|DENETİM|ÜRETİM|ONARIM|ÖLÇÜM|LOCAL|WORKTREE)\s*·\s*")
OTURUM_ONEK = {"ÖZ-DENETİM": "Öz denetim · ", "DENETİM": "Denetim · ", "ÜRETİM": "Üretim · ", "ONARIM": "Onarım · ",
               "ÖLÇÜM": "Ölçüm · ", "LOCAL": "", "WORKTREE": ""}


def oturum_oneksiz(metin):
    return OTURUM_BASLIGI.sub(lambda m: OTURUM_ONEK[m.group(1)], metin).strip()


LOGO_ALT = "satış probotu"   # kur_ortak.LOGO_ALT ile aynı (sina denetler)
ESKI_ALT = "Strategic Marketing · The First Systemized"

# cevap-ek/108 "Recla ne demek?" (K59c): önceki ve yeni cevap. Yeni metin kaynaktaki JSON'dan okunur (tek kaynak).
_SSS_ESKI_TR = ("Recla, PCS Yazılımın yapay zekâ ürününün adı; ürün recla.app adresinde. Sitenin üst satırında \"Strategic Marketing · "
                "The First Systemized\" yazar: The First Systemized, Recla’nın sistemlerini yazan yapay zekâ robotunun unvanı. Recla hem PCS "
                "Yazılım’ın ürününün hem de bu ürünün içinde senin için çalışan robotun adı. Adın ayrıca bir açılımı sitede yazmıyor.")
_SSS_ESKI_EN = ("Recla is the name of PCS Yazılım's AI product, which lives at recla.app. The top line of the site reads \"Strategic "
                "Marketing · The First Systemized\": The First Systemized is the title of the AI robot that writes Recla’s systems. Recla "
                "is the name of both PCS Yazılım’s product and the robot that works for you inside it. The site does not spell out the "
                "name as an acronym.")
# isim göçünün sözlükte bıraktığı eksik çeviri (c35): üst satır "Strategic Marketing · Recla" diye kalmıştı
_SSS_ESKI_TR2 = _SSS_ESKI_TR.replace('"%s"' % ESKI_ALT, '"Strategic Marketing · Recla"')

def _sss_yeni():
    p = pathlib.Path(__file__).resolve().parent / "cevap-ek" / "108-recla-hakkinda-sss.json"
    def bul(o):
        if isinstance(o, dict):
            if (o.get("q") or [None])[0] == "Recla ne demek?": return o
            o = list(o.values())
        if isinstance(o, list):
            for v in o:
                r = bul(v)
                if r: return r
    e = bul(json.loads(p.read_text(encoding="utf-8")))
    if not e: raise SystemExit("k59_metin: cevap-ek/108 'Recla ne demek?' bulunamadı. YAZILMADI")
    return e["tr"], e["en"]

def degisimler():
    tr, en = _sss_yeni()
    J = lambda x: json.dumps(x, ensure_ascii=False)[1:-1]   # JSON-LD ve dil sözlüğündeki kaçışlı biçim
    d = [('<div class="alt">%s</div>' % ESKI_ALT, '<div class="alt">%s</div>' % LOGO_ALT),
         ('<div class="alt">The First Systemized</div>', '<div class="alt">%s</div>' % LOGO_ALT),
         ('<span class="alt">%s</span>' % ESKI_ALT, '<span class="alt">%s</span>' % LOGO_ALT),
         ('<small>%s</small>' % ESKI_ALT, '<small>%s</small>' % LOGO_ALT)]
    # vaka/recla-geo (cevap_metin.py:836 ile aynı dizge; kur_cevap tabanda basamıyor)
    d += [("assigned by the conductor Recla, the lead robot that hands out the work.",
           "assigned by Recla, the lead robot that hands out the work.")]
    for eski, yeni in ((_SSS_ESKI_TR, tr), (_SSS_ESKI_TR2, tr), (_SSS_ESKI_EN, en)):
        d += [(J(eski), J(yeni)), (eski, yeni)]
    return d

def donustur(s):
    for a, b in degisimler():
        s = s.replace(a, b)
    return s

def say(s, etiketsiz=False):
    n_logo = len(LOGO_ESKI.findall(s))
    for d in DIS_AD:
        s = s.replace(d, "")
    if etiketsiz:
        s = re.sub(r"<[^>]+>", "", s)
    return len(ICI_UNVAN.findall(s)) + n_logo

def sina():
    kirmizi = 0
    def bekle(ad, kosul):
        nonlocal kirmizi
        print(("  ✓ " if kosul else "  ✗ KIRMIZI ") + ad)
        kirmizi += 0 if kosul else 1
    for u in ("The First Systemized", "orkestra şefi", "savaş lordu", "MONEY IN ATTACK", "warlord", "war lord", "the first  systemized",
              "conductor sessions", "Recla · conductor", "Conductor · auditor"):
        bekle("sayılır: %r" % u, say("x %s y" % u) == 1)
    bekle("etiketle bölünen sayılır", say("<b>savaş</b> lordu", etiketsiz=True) == 1 and say("<b>savaş</b> lordu") == 0)
    bekle("korunan: The Reader sayılmaz", say("The Reader · The Run Keyboard · şef") == 0)
    bekle("üçüncü taraf: firma Conductor ve OpenAI adresi sayılmaz",
          say("Semrush, Ahrefs, Conductor, Zeo Agency · https://openai.com/tr-TR/business/plugins/conductor/") == 0)
    bekle("üçüncü taraf istisnası dar: başka bağlamda Conductor sayılır", say("Semrush, Conductor · auditor") == 1)
    bekle("portal logo altı kampüs adı sayılır", say('<div class="alt">Strategic Marketing · AI Automation</div>') == 1)
    bekle("hukuk üst satırı kampüs adı sayılır", say('<small>Strategic Marketing · Recla</small>') == 1)
    bekle("ders/kampüs adı metinde serbest", say('<p>Strategic Marketing kampüsünün dersi</p>') == 0)
    bekle("vaka/recla-geo cümlesi", say(donustur("assigned by the conductor Recla, the lead robot that hands out the work.")) == 0)
    bekle("logo altyazısı", donustur('<div class="alt">%s</div>' % ESKI_ALT) == '<div class="alt">satış probotu</div>')
    bekle("landing altyazısı", donustur('<div class="alt">The First Systemized</div>') == '<div class="alt">satış probotu</div>')
    tr, en = _sss_yeni()
    bekle("SSS TR (düz)", donustur(_SSS_ESKI_TR) == tr and say(tr) == 0)
    bekle("SSS TR (JSON kaçışlı)", donustur(json.dumps(_SSS_ESKI_TR, ensure_ascii=False)) == json.dumps(tr, ensure_ascii=False))
    bekle("SSS TR (isim göçü artığı)", say(donustur(json.dumps(_SSS_ESKI_TR2, ensure_ascii=False))) == 0)
    bekle("SSS EN (JSON kaçışlı)", donustur(json.dumps(_SSS_ESKI_EN, ensure_ascii=False)) == json.dumps(en, ensure_ascii=False))
    bekle("bilinmeyen geçiş sessizce silinmez", say(donustur("Recla · The First Systemized: yeni cümle")) == 1)
    import importlib.util
    sp = importlib.util.spec_from_file_location("_ko_metin", pathlib.Path(__file__).resolve().parent / "kur_ortak.py")
    ko = pathlib.Path(sp.origin).read_text(encoding="utf-8")
    bekle("LOGO_ALT kur_ortak ile aynı", ('LOGO_ALT = "%s"' % LOGO_ALT) in ko)
    print("k59_metin --sina: kırmızı %d" % kirmizi)
    return kirmizi

def main(a):
    if a[:1] == ["--sina"]:
        return 1 if sina() else 0
    if a[:1] == ["--say"]:
        et = "--etiketsiz" in a
        top = 0
        for f in [x for x in a[1:] if x != "--etiketsiz"]:
            n = say(pathlib.Path(f).read_text(encoding="utf-8"), et)
            if n: print("%s: %d" % (f, n))
            top += n
        print("kalan iç unvan: %d" % top)
        return 1 if top else 0
    if a[:1] == ["--uygula"]:
        n = 0
        for f in a[1:]:
            p = pathlib.Path(f); s = p.read_text(encoding="utf-8"); y = donustur(s)
            if y != s: p.write_text(y, encoding="utf-8"); n += 1
        print("k59_metin: %d dosya değişti" % n)
        return 0
    print(__doc__); return 2

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
