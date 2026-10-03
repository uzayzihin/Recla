#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Canlı nabız kancasını ~/.claude/settings.json'a ekler. KULLANICI ADIMI (robot koşturmaz; fiş 20260929-1710 Aşama 1b).

  python3 tools/robot/canli/kanca_kur.py            # kuru: ne ekleneceğini basar, yazmaz
  python3 tools/robot/canli/kanca_kur.py --uygula   # önce settings.json.onceki-<zaman> yedeği, sonra ekler (var olan kanca silinmez)
  python3 tools/robot/canli/kanca_kur.py --geri     # yalnız bu kancanın satırlarını çıkarır (yedek alınır)

Eklenen: PostToolUse · PostToolUseFailure · SubagentStop · Stop → "python3 '<depo>/tools/robot/canli/kanca.py'", "async": true
(Claude'u bekletmez; kanca ağa çıkmaz, çıktı basmaz, her durumda 0 ile çıkar). Aynı komut ikinci kez eklenmez.
"""
import json
import pathlib
import shutil
import sys
import time

KANCA = pathlib.Path(__file__).resolve().parent / "kanca.py"
AYAR = pathlib.Path.home() / ".claude" / "settings.json"
OLAYLAR = ("PostToolUse", "PostToolUseFailure", "SubagentStop", "Stop")


def komut():
    return "python3 '%s'" % KANCA


def ekle(ayar):
    hooks = ayar.setdefault("hooks", {})
    eklenen = []
    for olay in OLAYLAR:
        gruplar = hooks.setdefault(olay, [])
        if any(h.get("command") == komut() for g in gruplar for h in g.get("hooks", [])):
            continue
        g = {"hooks": [{"type": "command", "command": komut(), "async": True, "timeout": 10}]}
        if olay in ("PostToolUse", "PostToolUseFailure"):
            g["matcher"] = "*"
        gruplar.append(g)
        eklenen.append(olay)
    return eklenen


def cikar(ayar):
    cikan = []
    for olay, gruplar in list((ayar.get("hooks") or {}).items()):
        for g in gruplar:
            once = len(g.get("hooks", []))
            g["hooks"] = [h for h in g.get("hooks", []) if h.get("command") != komut()]
            if len(g["hooks"]) != once:
                cikan.append(olay)
        ayar["hooks"][olay] = [g for g in gruplar if g.get("hooks")]
        if not ayar["hooks"][olay]:
            del ayar["hooks"][olay]
    return cikan


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    ayar = json.loads(AYAR.read_text(encoding="utf-8")) if AYAR.is_file() else {}
    islem = cikar if "--geri" in argv else ekle
    degisen = islem(ayar)
    print("%s: %s" % ("çıkarılacak" if islem is cikar else "eklenecek", ", ".join(degisen) or "yok (zaten öyle)"))
    print("komut: %s" % komut())
    if not ("--uygula" in argv or "--geri" in argv) or not degisen:
        return 0
    if AYAR.is_file():
        shutil.copy2(AYAR, AYAR.with_name("settings.json.onceki-%s" % time.strftime("%Y%m%d%H%M%S")))
    AYAR.parent.mkdir(parents=True, exist_ok=True)
    AYAR.write_text(json.dumps(ayar, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("yazıldı: %s" % AYAR)
    return 0


if __name__ == "__main__":
    sys.exit(main())
