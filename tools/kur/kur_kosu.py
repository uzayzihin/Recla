# -*- coding: utf-8 -*-
"""Koşu şeridi verisi (KARAR-gorsel-katman b1 · b2 · b3): gerçek denetçi hükümlerinden beyaz listeli satırlar.
Kaynak: $/Robotlar/organizasyon/kayit/*/hukum.json (denetçi robotu, `ormd8kWA`: auditor flags, builder fixes).
BASILAN alanlar (beyaz liste): zaman → HH:MM · pr → sayı · hukum → geçti/saptı/eksik.
BASILMAYAN: dal · head_sha · kanit[] (yol taşır) · depo · model (model adı = araç adı, sayfada 0: uhgWRc4g) · dosya yolları.
site/kayit/*/rapor.md hüküm biçimi tutarsız (bazısında yok) → bu sürümde şeride ALINMADI; sayı uydurmak yerine dışarıda.
Kaynak okunamazsa KosuDurdu → sayfa BASILMAZ (tools/kur/README.md kuralı). Kapı: satır metninde beyaz liste dışı iz
(yol, e-posta, adres, sır, model adı, dal adı, sha) → KosuDurdu. `python3 kur_kosu.py --sina` kırmızı + yeşil örnekle sınar."""
import json, re, pathlib, sys, os
KOK = pathlib.Path(os.environ.get("RECLA_OLCUM_KOK", str(pathlib.Path.home()/"Documents"/"$")))/"Robotlar"/"organizasyon"/"kayit"
BEYAZ = ("zaman", "pr", "hukum")
HUKUM = {"aligned": ("geçti", "passed"), "drifted": ("saptı", "drifted"), "incomplete": ("eksik", "incomplete")}
YASAK = re.compile(r"/Users/|/Documents|@|https?://|www\.|sk-[A-Za-z0-9]|token|secret|session|[0-9a-f]{20,}|claude|opus|sonnet|haiku|gpt|gemini|n8n|vercel|github|\+90|0\d{3} \d{3}", re.I)

class KosuDurdu(SystemExit):
    """Koşu kaydı okunamadı ya da beyaz liste dışı bir şey basılacaktı. Sayfa BASILMAZ."""

def oku(kok=KOK):
    if not kok.is_dir():
        raise KosuDurdu("koşu kaydı okunamadı: %s yok; şerit ve sayfa BASILMADI" % kok)
    kayitlar = []
    for f in sorted(kok.glob("*/hukum.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        kayitlar.append({"zaman": str(d.get("zaman", "")), "pr": d.get("pr"), "hukum": str(d.get("hukum", "")),
                         "_dal": str(d.get("dal", "")), "_sha": str(d.get("head_sha", ""))[:7], "_dizin": f.parent.name})
    if not kayitlar:
        raise KosuDurdu("hukum.json 0; şerit BASILMADI")
    return kayitlar

def satirlar(kayitlar, n=6):
    """En yeni n hüküm, zamana göre; seçme yok (O77lZXzD: seçilmiş kanıt da özensizliktir)."""
    out = []
    for d in sorted(kayitlar, key=lambda x: x["zaman"], reverse=True)[:n]:
        h = HUKUM.get(d["hukum"])
        if not h: raise KosuDurdu("bilinmeyen hüküm: %r" % d["hukum"])
        saat = d["zaman"][11:16]
        if not re.match(r"^\d\d:\d\d$", saat): raise KosuDurdu("zaman biçimi: %r" % d["zaman"])
        pr = None if d["pr"] in (None, "") else int(d["pr"])     # PR'sız denetim (pr=null/boş): satır kalır, numara basılmaz (kur_log ile aynı)
        out.append({"saat": saat, "gun": d["zaman"][:10], "pr": pr, "hukum": d["hukum"], "hukum_tr": h[0], "hukum_en": h[1],
                    "is_tr": "numarasız bir değişiklik fişiyle karşılaştırıldı" if pr is None else "%d numaralı değişiklik fişiyle karşılaştırıldı" % pr,
                    "is_en": "an unnumbered change checked against its brief" if pr is None else "change %d checked against its brief" % pr,
                    "robot_tr": "denetçi", "robot_en": "auditor", "ders": "ormd8kWA",
                    "_dal": d["_dal"], "_sha": d["_sha"], "_dizin": d["_dizin"]})
    return out

def dagilim(kayitlar):
    s = {"aligned": 0, "drifted": 0, "incomplete": 0}
    for d in kayitlar:
        if d["hukum"] not in s: raise KosuDurdu("bilinmeyen hüküm: %r" % d["hukum"])
        s[d["hukum"]] += 1
    return s

BASILAN = ("saat", "is_tr", "is_en", "robot_tr", "robot_en", "hukum_tr", "hukum_en", "ders")

def kapi(satirlar_):
    """Beyaz liste kapısı (b3): basılacak metinde iz varsa DURUR."""
    for s in satirlar_:
        metin = " ".join(str(s[k]) for k in BASILAN)
        m = YASAK.search(metin)
        if m: raise KosuDurdu("beyaz liste dışı iz basılacaktı: %r" % m.group(0))
        for gizli in (s["_dal"], s["_sha"], s["_dizin"]):
            if gizli and gizli in metin: raise KosuDurdu("beyaz liste dışı alan (dal/sha/dizin) basılacaktı: %r" % gizli)
    return True

_AY_KISA    = {1:"Oca",2:"Şub",3:"Mar",4:"Nis",5:"May",6:"Haz",7:"Tem",8:"Ağu",9:"Eyl",10:"Eki",11:"Kas",12:"Ara"}
_AY_KISA_EN = {1:"Jan",2:"Feb",3:"Mar",4:"Apr",5:"May",6:"Jun",7:"Jul",8:"Aug",9:"Sep",10:"Oct",11:"Nov",12:"Dec"}

def veri(n=6):
    k = oku(); s = satirlar(k, n); kapi(s); d = dagilim(k)
    en_yeni = max(x["zaman"] for x in k)          # ölçümün ANI: sayfadaki sayı bu ana aittir
    ay, gun, saat = int(en_yeni[5:7]), int(en_yeni[8:10]), en_yeni[11:16]
    return {"satirlar": s, "dagilim": d, "toplam": len(k), "gecti": d["aligned"],
            "an_tr": "%d %s %s" % (gun, _AY_KISA[ay], saat), "an_en": "%s %d, %s" % (_AY_KISA_EN[ay], gun, saat),
            "kaynak": [x["_dizin"] for x in s]}   # PR gövdesi için kayıt dizini adları (sayfaya basılmaz)

def sina():
    """Kırmızı: yol · model adı · dal adı · e-posta · sha taşıyan satır → kapı DURMALI. Yeşil: gerçek veri geçmeli."""
    k = [{"zaman": "2026-09-22T16:31:34+03:00", "pr": 33, "hukum": "aligned", "_dal": "bildirim-credential", "_sha": "514793f", "_dizin": "20260922-163011-pr33"}]
    kirmizi = [("is_tr", " /Users/x/y.json"), ("is_en", " claude-opus-5"), ("is_tr", " bildirim-credential"),
               ("robot_en", " hello@recla.app"), ("is_en", " 514793f"), ("is_tr", " 20260922-163011-pr33")]
    for alan, ek in kirmizi:
        s = satirlar(k); s[0][alan] += ek
        try:
            kapi(s); raise AssertionError("kapı KAÇIRDI: %r" % ek)
        except KosuDurdu:
            pass
    assert kapi(satirlar(k))
    for bos in (None, ""):                                    # pr=null/boş en yeni kayıt: çökmez, 'numarasız' basar, kapıdan geçer
        s = satirlar(k + [dict(k[0], zaman="2026-09-22T17:00:00+03:00", pr=bos)])
        assert s[0]["pr"] is None and s[0]["is_tr"].startswith("numarasız") and kapi(s), s[0]
    v = veri()
    assert len(v["satirlar"]) == 6 and sum(v["dagilim"].values()) == v["toplam"]
    print("kur_kosu sınama: kırmızı %d/%d durdu · yeşil geçti · %d hüküm · %s" % (len(kirmizi), len(kirmizi), v["toplam"], v["dagilim"]))

if __name__ == "__main__":
    if "--sina" in sys.argv:
        sina()
    else:
        v = veri(); print(json.dumps({k: v[k] for k in ("dagilim", "toplam", "kaynak")}, ensure_ascii=False))
        for s in v["satirlar"]: print(s["gun"], s["saat"], "PR yok" if s["pr"] is None else s["pr"], s["hukum"])
