#!/usr/bin/env python3
"""Recla Beyni ödül kaynağı: gelir defterinden (para-girisi.jsonl) yalnız SAYI basar → beyin/odul.json.

Ad, tutar, müşteri yazılmaz. Satır sayılır ancak zamanı geçmiş, tutar_try > 0, musteri · teklif_is · yazan dolu ve kanıt dosyası
diskte VAR ise (Robotlar/motor/harcama_kapisi.py `havuz` satır biçimi; kanıt yolu mutlak ya da defter dizinine göre).
Kullanım: python3 tools/beyin/kur_odul.py <para-girisi.jsonl yolu> [çıktı=beyin/odul.json]
"""
import json, sys, datetime, os

def say(yol):
    simdi = datetime.datetime.now(datetime.timezone.utc)
    n = 0
    if not os.path.exists(yol):
        return None
    with open(yol, encoding="utf-8") as f:
        for satir in f:
            satir = satir.strip()
            if not satir:
                continue
            try:
                d = json.loads(satir)
                z = datetime.datetime.fromisoformat(str(d.get("zaman", "")).replace("Z", "+00:00"))
                kanit = str(d.get("kanit") or "").strip()
                if kanit and not os.path.isabs(kanit):
                    kanit = os.path.join(os.path.dirname(os.path.abspath(yol)), kanit)
                dolu = all(str(d.get(a) or "").strip() for a in ("musteri", "teklif_is", "yazan"))
                if z <= simdi and float(d.get("tutar_try", 0)) > 0 and dolu and kanit and os.path.isfile(kanit):
                    n += 1
            except (ValueError, TypeError):
                continue
    return n

if __name__ == "__main__":
    kaynak = sys.argv[1]
    cikti = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "..", "beyin", "odul.json")
    n = say(kaynak)
    veri = {
        "olcum": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "kaynak": "gelir defteri (para-girisi.jsonl)",
        "satir": n,
        "not": "yalnız sayı; kaynak okunamadıysa null",
    }
    with open(cikti, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(json.dumps(veri, ensure_ascii=False))
