#!/usr/bin/env python3
"""G4 · Kapı sayacı (recla-bilinc #761 · Fabrika K0 «kurallar metin kalıyor, kapı olarak kurulmuyor»).

Tek iş: açık `kalici-gorev` kayıtlarında (gövde + yorumlar) `KAPI: <depo yolu>` ve `SINAMA: <depo yolu>` satırlarını arar.
Her kayıt için iki şeyi ölçer: satır var mı, gösterdiği dosya bu depoda var mı. Kapısız kuralları listeler.
  * Kapısız ya da yolu tutmayan kayıt varsa çıkış 3 (SessionStart kancasında sayı oturum başında görünür).
  * Yeni kural kaydı: kanca.py `gh issue create --label kalici-gorev` gövdesinde KAPI: satırı yoksa RET verir
    (`kural_kaydi_denetle`). «Kancası olmayan kural yazılmamış sayılır» onarımı budur.
Ağ: yalnız `gh issue list` (okuma). Sınamada FABRIKA_GH sahte gh gösterir.

Dayanak (Kaynak İzi, AA, çıkış 0, 23 Kas):
  * AA · 01M3RZTJ AI Agent Skills · kareler-ocr.jsonl:330 «A LOOP WITHOUT PROCEDURES REINVENTS ITS METHOD EVERY RUN»
  * AA · 01M3RZCY AI Graph Engineering · 01-EKRAN.md:761-762 «They become part of the product itself.»
Ders kapsamıyor (bizim ekimiz): KAPI:/SINAMA: satır biçimi, `kalici-gorev` etiketi seçimi.

    python3 tools/fabrika/kapi_say.py [--depo uzayzihin/recla-bilinc] [--etiket kalici-gorev] [--json] [--kisa]
"""
import argparse
import json
import os
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ortak as O  # noqa: E402

KAPI = re.compile(r"^\W*KAPI:\**\s*`?(?P<yol>[^\s`·]+)`?", re.M)
SINAMA = re.compile(r"SINAMA:\**\s*`?(?P<yol>[^\s`·]+)`?")
GH = os.environ.get("FABRIKA_GH") or "gh"


def kayit_olc(k):
    metin = "\n".join([k.get("body") or ""] + [(c.get("body") or "") for c in k.get("comments") or []])
    kapilar = [m["yol"] for m in KAPI.finditer(metin)]
    sinamalar = [m["yol"] for m in SINAMA.finditer(metin)]
    if not kapilar:
        return "kapısız", "KAPI: satırı yok"
    yok = [y for y in kapilar + sinamalar if not (O.DEPO / y).exists()]
    if yok:
        return "yol tutmuyor", "depoda yok: " + ", ".join(yok)
    if not sinamalar:
        return "sınamasız", "SINAMA: satırı yok"
    return "kapılı", ", ".join(kapilar)


def kural_kaydi_denetle(etiketler, govde):
    """Kanca için: kalıcı görev kaydı açılıyorsa KAPI: satırı zorunlu. RET nedeni ya da None."""
    if not any("kalici-gorev" in e for e in etiketler):
        return None
    if KAPI.search(govde or ""):
        return None
    return ("K1 kalıcı görev kaydı KAPI: satırı olmadan açılıyor · gövdeye `KAPI: <depo yolu>` ve `SINAMA: <depo yolu>` yaz "
            "(kancası olmayan kural yazılmamış sayılır, #761)")


def main(argv=None):
    p = argparse.ArgumentParser(description="G4 kapı sayacı")
    p.add_argument("--depo", default="uzayzihin/recla-bilinc")
    p.add_argument("--etiket", default="kalici-gorev")
    p.add_argument("--json", action="store_true")
    p.add_argument("--kisa", action="store_true", help="SessionStart için tek satır")
    a = p.parse_args(argv)
    try:
        r = subprocess.run([GH, "issue", "list", "-R", a.depo, "--label", a.etiket, "--state", "open", "--limit", "300",
                            "--json", "number,title,body,comments"], capture_output=True, text=True, timeout=120)
        kayitlar = json.loads(r.stdout) if r.returncode == 0 else None
    except (OSError, ValueError, subprocess.TimeoutExpired) as e:
        kayitlar, r = None, type("R", (), {"stderr": str(e)})
    if kayitlar is None:
        print(f"KAPI SAYACI: {O.KARE} ölçülemedi (gh: {(r.stderr or '').strip()[:160]})", file=sys.stderr)
        return O.CIKIS_OLCULEMEDI
    sonuc = [{"no": k["number"], "baslik": k["title"], "durum": d, "ayrinti": ay}
             for k in kayitlar for d, ay in [kayit_olc(k)]]
    eksik = [s for s in sonuc if s["durum"] != "kapılı"]
    if a.json:
        print(json.dumps({"toplam": len(sonuc), "kapisiz": len(eksik), "kayitlar": sonuc}, ensure_ascii=False, indent=1))
    elif a.kisa:
        ilk = ", ".join(f"#{s['no']}" for s in eksik[:8])
        print(f"KAPI SAYACI: {len(sonuc)} kalıcı görevin {len(eksik)} tanesi kapısız/sınamasız" + (f" · ilk: {ilk}" if ilk else ""))
    else:
        for s in sonuc:
            print(f"#{s['no']:<5} {s['durum']:<13} {s['baslik'][:70]} · {s['ayrinti']}")
        print(f"TOPLAM {len(sonuc)} · kapısız/sınamasız {len(eksik)}")
    return O.CIKIS_RET if eksik else O.CIKIS_GEC


if __name__ == "__main__":
    sys.exit(main())
