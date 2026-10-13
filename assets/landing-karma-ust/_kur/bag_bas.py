#!/usr/bin/env python3
"""Karma 1 ışık bağı: hat kalemi → kaydını yazan robot (rol).

Kaynak: Bilinc/motor-ders/fabrika/uretim-hatti.json satırlarının "log" alanı. Yol "Robotlar/<rol>/..." ya da
"robots/<rol>/..." ise kalemin kaydını o robot yazmıştır → bağ. Öteki yollar (plan dosyası, git, Library/Logs…) bağ değildir.
Kamuya yalnız kimlik → rol çıkar (rol adları /robots/hareket.json ve kadro.json'da zaten açık); log yolunun kendisi çıkmaz.
Koşu: python3 assets/landing-karma-ust/_kur/bag_bas.py
"""
import json, os, re, datetime
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
HAT = os.path.expanduser("~/Documents/$/Bilinc/motor-ders/fabrika/uretim-hatti.json")
CIKTI = os.path.join(KOK, "assets", "landing-karma-ust", "robot-bag.json")
S = json.load(open(HAT, encoding="utf-8"))["satirlar"]
bag = {}
for s in S:
    m = re.match(r"(?:Robotlar|robots)/([a-z0-9-]+)/", s.get("log") or "")
    if m:
        bag.setdefault(m.group(1), []).append(s["id"])
out = {"surum": 1, "uretim": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
       "kaynak": "uretim-hatti.json log alanı → Robotlar/<rol>/", "toplam_kalem": len(S),
       "bagli_kalem": sum(len(v) for v in bag.values()), "bag": dict(sorted(bag.items()))}
json.dump(out, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(out["bagli_kalem"], "/", out["toplam_kalem"], {k: len(v) for k, v in out["bag"].items()})
