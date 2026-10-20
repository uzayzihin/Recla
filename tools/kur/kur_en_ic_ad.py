#!/usr/bin/env python3
"""İngilizce katmanın kaynak iç ad özet listesi: tools/kur/en-ic-ad-ozet.json (KİKS §FG2 · §ER3 EN katmanda).

Kaynak: soğuk okurun «karşılık değil» dediği EN alanlar (tools/kur/en-karsilik-karar.json; tür E1 kaynak etiketi/akış adı · E3 kaynağa
özgü teknik terim). Bu alanların adı (robot adı · kart başlığı) 2+ kelimeyse kelime dizisinin sha256 özetinin ilk 16 hanesi listeye girer;
süzgeç bir EN değerin İÇİNDE bu diziyi bulursa o alanı da düşürür (ör. başka kartın «Live» satırındaki «…» atfı). Ham metin dosyaya
yazılmaz. Çift dosyası (EN ↔ TR) depo dışında, Bilinç merkezinde.

  python3 tools/kur/kur_en_ic_ad.py            yeniden yazar (çift dosyası gerekir)
  python3 tools/kur/kur_en_ic_ad.py --sina     yalnız özet dosyasını sınar (CI)
"""
import json
import pathlib
import re
import sys

KOK = pathlib.Path(__file__).resolve().parents[2]
DOSYA = KOK / "tools/kur/en-ic-ad-ozet.json"
KARAR = KOK / "tools/kur/en-karsilik-karar.json"
_CIFT = "Bilinc/orkestra/plan-anlik/20261019-APP-KABUK-CLAUDE/fg2/ciftler-tum.json"
CIFT = next((b / _CIFT for b in (KOK.parent, KOK.parent.parent) if (b / _CIFT).exists()), KOK.parent / _CIFT)
sys.path.insert(0, str(KOK / "tools/kur"))
from kur_katalog_ozet import kelimeler, ozet   # noqa: E402  aynı normalleştirme
# KİKS §FG1'de adı geçen kaynak teknik terimleri / akış etiketi (robot kimliği; metin değil): bunlar EN katmanın HER yerinde aranır
# (cümle içinde de düşer). Öteki iç adlar yalnız «…» atfında aranır, çünkü sıradan İngilizce cümlede de geçebilirler (ölçüm: 22 alan,
# çoğu yanlış alarm).
FG1 = ("A021", "A024", "A025", "A026", "A027")


def uret():
    karar = json.loads(KARAR.read_text(encoding="utf-8"))["yol"]
    ic, boy, hy, hboy = set(), set(), set(), set()
    for c in json.loads(CIFT.read_text(encoding="utf-8")):
        if karar.get(c["yol"]) in ("E1", "E3") and re.search(r"\.(ad|kart\.baslik)$", c["yol"]) and isinstance(c["en"], str):
            w = kelimeler(c["en"])
            if len(w) >= 2:
                ic.add(ozet(w)); boy.add(len(w))
                if c["yol"].split(".")[0] in FG1:
                    hy.add(ozet(w)); hboy.add(len(w))
    return {"_not": "sha256 ilk 16 hane; ham metin yok · üretici tools/kur/kur_en_ic_ad.py · KİKS §FG2/§ER3",
            "ic_ad_kelime": sorted(boy), "ic_ad": sorted(ic), "her_yerde_kelime": sorted(hboy), "her_yerde": sorted(hy)}


def sina():
    d = json.loads(DOSYA.read_text(encoding="utf-8")); h = []
    if not d.get("ic_ad") or d["ic_ad"] != sorted(set(d["ic_ad"])) or not all(re.fullmatch(r"[0-9a-f]{16}", x) for x in d["ic_ad"]):
        h.append("ic_ad boş/sırasız/biçim dışı")
    if len(d.get("her_yerde") or []) < len(FG1) - 1 or not set(d["her_yerde"]) <= set(d["ic_ad"]):
        h.append("her_yerde listesi FG1'i taşımıyor")
    if not d.get("ic_ad_kelime") or min(d["ic_ad_kelime"]) < 2:
        h.append("ic_ad_kelime ≥ 2 değil")
    if re.search(r"[A-Za-z]{4,} [A-Za-z]{4,}", DOSYA.read_text(encoding="utf-8").replace(d.get("_not", ""), "")):
        h.append("düz metin dizisi var")
    return h


if __name__ == "__main__":
    if "--sina" in sys.argv:
        h = sina(); print("kur_en_ic_ad --sina:", "GEÇTİ" if not h else "KALDI", *h, sep="\n  "); sys.exit(1 if h else 0)
    d = uret(); DOSYA.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("yazıldı", DOSYA.relative_to(KOK), "· iç ad özeti", len(d["ic_ad"]))
