#!/usr/bin/env python3
"""Recla Beyni sahnesi · kadro.json + odul.json üretici (yalnız sayı ve yayımlanmış alanlar).

Kaynaklar (depoda/diskte ölçülür, elle sayı yok):
  robots/<rol>/kosular.json   → robot adı, koşu sayısı, son koşu (tarih · durum · başlık; başlık zaten maskeli)
  m/robots/<rol>/log/         → Kaynak İzi bağı (sayfa varsa)
  Robotlar/motor/para-girisi.jsonl (depo dışı; yoksa null) → MONEY IN ödül ışığının tek kaynağı

Kullanım: python3 assets/sahne-beyin/kur.py   (depo kökünden)
"""
import datetime, glob, json, os, sys

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIK = os.path.join(KOK, "assets", "sahne-beyin")
PARA = os.environ.get("RECLA_PARA_GIRISI",
                      os.path.join(os.path.dirname(os.path.dirname(KOK)), "Robotlar", "motor", "para-girisi.jsonl"))


def simdi():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()


def kadro():
    robotlar, olcumler = [], set()
    goruldu = set()
    for f in sorted(glob.glob(os.path.join(KOK, "robots", "*", "kosular.json"))):
        rol = os.path.basename(os.path.dirname(f))
        d = json.load(open(f, encoding="utf-8"))
        k = d.get("kosular") or []
        son = max(k, key=lambda x: x.get("tarih") or "") if k else None
        log = "/m/robots/%s/log/" % rol
        robotlar.append({
            "rol": rol,
            "kimlik": d.get("robot") or rol,
            "ad": d.get("ad") or rol,
            "kosu": len(k),
            "bitti": sum(1 for x in k if x.get("durum") == "bitti"),
            "son": {"tarih": son.get("tarih"), "durum": son.get("durum"), "baslik": son.get("baslik")} if son else None,
            "log": log if os.path.isdir(os.path.join(KOK, log.strip("/"))) else None,
        })
        goruldu.add(rol)
        if d.get("olcum"):
            olcumler.add(d["olcum"])
    # kosular.json'u olmayan ama log sayfası olan robotlar: sayı canlı akıştan gelir
    for g in sorted(glob.glob(os.path.join(KOK, "m", "robots", "*", "log"))):
        rol = os.path.basename(os.path.dirname(g))
        if rol in goruldu:
            continue
        robotlar.append({"rol": rol, "kimlik": rol, "ad": None, "kosu": None, "bitti": None, "son": None,
                         "log": "/m/robots/%s/log/" % rol})
    return {"surum": 1, "uretim": simdi(), "kaynak": "robots/*/kosular.json + m/robots/*/log/",
            "kaynak_olcum": sorted(olcumler), "robot": robotlar}


def odul():
    if not os.path.isfile(PARA):
        return {"surum": 1, "olcum": simdi(), "kaynak": "gelir defteri", "satir": None, "not": "kaynak okunamadı"}
    n = 0
    for s in open(PARA, encoding="utf-8"):
        s = s.strip()
        if not s:
            continue
        try:
            json.loads(s)
            n += 1
        except ValueError:
            pass
    return {"surum": 1, "olcum": simdi(), "kaynak": "gelir defteri", "satir": n,
            "not": "yalnız kanıtlı satır sayısı; ödül ışığı satır > 0 iken yanar"}


def main():
    k, o = kadro(), odul()
    json.dump(k, open(os.path.join(CIK, "kadro.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(o, open(os.path.join(CIK, "odul.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("kadro: %d robot (%d koşu kayıtlı) · odul satir=%s" % (
        len(k["robot"]), sum(r["kosu"] or 0 for r in k["robot"]), o["satir"]))


if __name__ == "__main__":
    sys.exit(main())
