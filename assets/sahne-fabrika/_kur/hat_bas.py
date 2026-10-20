#!/usr/bin/env python3
"""Recla Fabrikası sahnesinin veri dosyası: Bilinc/motor-ders/fabrika/uretim-hatti.json (518 kalem; 3 kalem KİKS §EU ile birleşti, arşivde) → assets/sahne-fabrika/hat.json.

Kamuya yalnız şunlar çıkar: kimlik · kampüs · aşama no · sıra · tür · Recla durumu (VAR/YARIM/YOK/ölçülmedi) · SM↔AA bağı · açık ad.
Açık ad yalnız assets/app-hizmet.json robot_kartlari'ndaki 90 temiz Türkçe addan gelir (görünür ad kuralı: araç adı yüzde yok).
Öteki 431 kalemin hat içi adı (araç adları içerir) ÇIKMAZ; sahne kimlik + tür + durum gösterir.
Log yolu, kanıt metni, kaynak alıntısı, kapı, hesap bilgisi çıkmaz.

Koşu:  python3 assets/sahne-fabrika/_kur/hat_bas.py [--hat <uretim-hatti.json>]
Sınama: python3 assets/sahne-fabrika/_kur/hat_bas.py --sina
"""
import json, os, sys, hashlib

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
HAT = os.path.expanduser("~/Documents/$/Bilinc/motor-ders/fabrika/uretim-hatti.json")
DURUM_YOL = os.path.expanduser("~/Documents/$/Bilinc/orkestra/plan-anlik/20261011-FABRIKA-YURUTME/durum.json")
YURUTME = ["bekliyor", "kosuyor", "elle-1", "denetlendi", "kapida", "kapali"]
ACIK_AD = os.path.expanduser("~/Documents/$/Bilinc/orkestra/plan-anlik/20261011-FABRIKA-YURUTME/kosu/P5-03/acik-ad-431.tsv")  # P5-03: 431 açık ad + huni + Kaynak İzi durumu
KART = os.path.join(KOK, "assets", "app-hizmet.json")
CIKTI = os.path.join(KOK, "assets", "sahne-fabrika", "hat.json")

TURLER = ["robot", "tool", "skill", "engine", "loop", "system", "workflow", "swarm", "belirsiz"]
DURUM = ["VAR", "YARIM", "YOK", "ölçülmedi"]   # ölçülmedi: KİKS §EU3 (20 Eki) · yeniden ölçülene kadar


def bas(hat_yol):
    ham = json.load(open(hat_yol, encoding="utf-8"))
    kart = json.load(open(KART, encoding="utf-8"))["robot_kartlari"]
    # açık ad: önce 90 /app adı (kartın grup alanı = huni), yoksa P5-03 tablosu; Kaynak İzi RET/yok/özet → iz=1 ("yeniden kaynaklanacak")
    tablo = {}
    if os.path.exists(ACIK_AD):
        for i, satir in enumerate(open(ACIK_AD, encoding="utf-8")):
            if i == 0:
                continue
            p = satir.rstrip("\n").split("\t")
            tablo[p[0]] = (p[1], p[2], 0 if p[5] in ("birebir", "katlama") else 1)
    HUNI = []
    # yürütme durumu (D1-11 durum.json): elle-1/denetlendi/kapida yalnız kayit_var=true ise; değilse bekliyor
    yd, yuretim = {}, None
    if os.path.exists(DURUM_YOL):
        dj = json.load(open(DURUM_YOL, encoding="utf-8"))
        yuretim = dj.get("uretim")
        for k in dj.get("kalem", []):
            d = k.get("durum", "bekliyor")
            if d in ("elle-1", "denetlendi", "kapida", "kapali") and not k.get("kayit_var"):
                d = "bekliyor"
            yd[k["id"]] = (YURUTME.index(d) if d in YURUTME else 0, k.get("dalga"))
    S = ham["satirlar"]
    idx = {s["id"]: i for i, s in enumerate(S)}
    kalem, bag, evre_ad = [], [], {}
    for s in S:
        if s["tur"] not in TURLER or s["recla_durum"] not in DURUM:
            raise SystemExit(f"bilinmeyen tür/durum: {s['id']} {s['tur']} {s['recla_durum']}")
        k = kart.get(s["id"])
        ad = (k or {}).get("ad") or ""
        huni, iz = ((k or {}).get("grup") or "", 0)
        if not ad and s["id"] in tablo:
            ad, huni, iz = tablo[s["id"]]
        if huni and huni not in HUNI:
            HUNI.append(huni)
        if k and k.get("evre_ad"):
            evre_ad[f"{s['kampus']}{s['evre_no']}"] = k["evre_ad"]
        kalem.append([s["id"], s["kampus"], s["evre_no"], s["sira_no"], TURLER.index(s["tur"]),
                      DURUM.index(s["recla_durum"]), ad, *yd.get(s["id"], (0, None)),
                      HUNI.index(huni) if huni else -1, iz])
        if s["kampus"] == "SM":
            for a in s["bag"].get("aa") or []:
                if a in idx:
                    bag.append([idx[s["id"]], idx[a]])
    oz = ham["ozet"]
    cikti = {
        "surum": oz["uretim"],                      # hat sürümü = sahnenin tohumu
        "tohum": int(hashlib.sha256(oz["uretim"].encode()).hexdigest()[:8], 16),
        "kaynak": "Recla fabrika hattı · " + oz["uretim"],
        "alanlar": ["id", "kampus", "evre", "sira", "tur", "durum", "ad", "yurutme", "dalga", "huni", "iz_kalkti"],
        "huniler": HUNI,
        "yurutme": YURUTME, "yurutme_uretim": yuretim,
        "turler": TURLER, "durumlar": DURUM,
        "kalem": kalem, "bag": bag, "evre_ad": evre_ad,
    }
    return cikti


SAYFA = os.path.join(KOK, "sahne", "fabrika", "index.html")   # KA22 (12 Eki): /m/sahne/fabrika köke taşındı (567c591d)


def gom(c):
    """Sayfaya göm: hat verisi <script id="hat-veri"> içine + üst sayılar statik (ilk boyamada görünür, JS beklemez)."""
    import re
    from collections import Counter
    h = open(SAYFA, encoding="utf-8").read()
    hafif = dict(c, kalem=[k[:6] + [""] + k[7:] for k in c["kalem"]])   # adlar ayrı: hat-ayrinti.json (ilk 3B kareden sonra)
    json.dump({"surum": c["surum"], "ad": [k[6] for k in c["kalem"]]}, open(os.path.join(os.path.dirname(CIKTI), "hat-ayrinti.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
    veri = json.dumps(hafif, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    h, n = re.subn(r'(<script id="hat-veri" type="application/json">).*?(</script>)', lambda m: m.group(1) + veri + m.group(2), h, flags=re.S)
    if n != 1:
        raise SystemExit("sayfada hat-veri bloğu yok")
    say = Counter(c["durumlar"][k[5]] for k in c["kalem"])
    tr = lambda n: f"{n:,}".replace(",", ".")
    for kimlik, deger in (("s-toplam", len(c["kalem"])), ("s-var", say["VAR"]), ("s-yarim", say["YARIM"]), ("s-yok", say["YOK"]), ("s-olc", say["ölçülmedi"])):
        h, n = re.subn(rf'(<b id="{kimlik}">)[^<]*(</b>)', lambda m: m.group(1) + tr(deger) + m.group(2), h)
        if n != 1:
            raise SystemExit("sayfada " + kimlik + " yok")
    # yürütme özeti + hat sürümü de statik (ön kare ile 3B aynı başlık yüksekliğinden kadraj hesaplar)
    YTR = {"kosuyor": "koşuyor", "elle-1": "elle bir kez yapıldı", "denetlendi": "denetlendi", "kapida": "kapıda", "kapali": "kapandı"}
    ys = Counter(c["yurutme"][k[7]] for k in c["kalem"] if k[7])
    yur = ("Yürütme: " + " · ".join(f"{tr(n)} {YTR.get(d, d)}" for d, n in ys.items())) if ys else "Yürütme: kayıtlı kalem yok"
    h, n = re.subn(r'(<p class="ozet yur" id="s-yur">)[^<]*(</p>)', lambda m: m.group(1) + yur + m.group(2), h)
    if n != 1:
        raise SystemExit("sayfada s-yur yok")
    ay = ["", "Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"]
    tarih, saat = c["surum"].split(" ")
    _, a_, g_ = tarih.split("-")
    h, n = re.subn(r'(<span id="hat-surum">)[^<]*(</span>)', lambda m: m.group(1) + f"{int(g_)} {ay[int(a_)]} {saat}" + m.group(2), h)
    if n != 1:
        raise SystemExit("sayfada hat-surum yok")
    open(SAYFA, "w", encoding="utf-8").write(h)


def sina():
    c = bas(HAT)
    n = len(c["kalem"])
    from collections import Counter
    tur = Counter(c["turler"][k[4]] for k in c["kalem"])
    dur = Counter(c["durumlar"][k[5]] for k in c["kalem"])
    ad = sum(1 for k in c["kalem"] if k[6])
    ok = n == 518 and dur == Counter({"YOK": 182, "VAR": 169, "YARIM": 164, "ölçülmedi": 3}) and ad == 518   # 20 Eki envanter basımı 4: KİKS §EU A304 A305 → A234 · A306 → A235 (arşiv) · §EU3 A234 A235 A303 → ölçülmedi (EK/recla.json · EK/birlesme.json)
    metin = json.dumps(c, ensure_ascii=False)
    for yasak in ("Robotlar/", "kayit/", ".py", "kanit", "Hunter", "n8n", "Supabase", "Gemini"):
        if yasak in metin:
            ok = False; print("yasak dizgi:", yasak)
    print(n, dict(tur), dict(dur), "ad", ad, "bag", len(c["bag"]), "→", "GEÇTİ" if ok else "KALDI")
    return 0 if ok else 1


if __name__ == "__main__":
    if "--sina" in sys.argv:
        sys.exit(sina())
    if "--hat" in sys.argv:
        HAT = sys.argv[sys.argv.index("--hat") + 1]
    c = bas(HAT)
    with open(CIKTI, "w", encoding="utf-8") as f:
        json.dump(c, f, ensure_ascii=False, separators=(",", ":"))
    gom(c)
    print(CIKTI, os.path.getsize(CIKTI), "B ·", len(c["kalem"]), "kalem ·", len(c["bag"]), "bağ")
