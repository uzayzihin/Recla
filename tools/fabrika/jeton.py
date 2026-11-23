#!/usr/bin/env python3
"""G2 · Jeton ve bütçe kapısı (recla-bilinc #766 Fabrika K5 · #652 K-SİS-11 `kapı: bütçe`).

İki komut:
  tahmin  ÖN HESAP. Plan yazılmadan önce parça dosyalarını okur, aynı içerikli parçaları (sha256) bir kez sayar,
          jeton tahmini basar. Tahmin kiracının `loop_jeton_tavan` değerini aşarsa çıkış 3 (plan yazılmaz).
          Kusur örneği: #609 24 milyon jetonluk plan.
  son     SON HESAP. beaver `maliyet.py` satırını (kayit/<kiraci>/maliyet.jsonl) loop_id ile bulur, jeton ve dış $'ı
          tavanla karşılaştırır. Aşımda kapatma anahtarını yazar (kanca bütün yazan araçları durdurur) ve #652 için soru
          taslağı basar. Çıkış 3.
Tavan yoksa (null) ya da butce.json okunamazsa çıkış 4 «ölçülemedi»: kapı GEÇ demez (fail-closed, 0102 `tavan_yok` deseni).

Dayanak (Kaynak İzi, AA, çıkış 0, 23 Kas):
  * AA · 01M3RZCY AI Graph Engineering · 00-ALTYAZI-yerel.vtt:2647-2650 «You can set hard limits on spend, meaning on tokens
    or money, API usage»
  * AA · Website Security Check · 00-ALTYAZI-yerel.vtt:1885 «cap the usage of that api key»
  * The Reader: «Para çıkışı yok, önce MONEY IN» → K0 Recla dış $ tavanı 0.
Ders kapsamıyor (bizim ekimiz): jeton ≈ karakter/4 tahmini, alan adları, çıkış kodları.

    python3 tools/fabrika/jeton.py tahmin --kiraci recla parca1.md parca2.md ...
    python3 tools/fabrika/jeton.py son --kiraci recla --loop-id recla-L0001 --maliyet-defteri kayit/recla/maliyet.jsonl
"""
import argparse
import hashlib
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ortak as O  # noqa: E402

KARAKTER_BASINA_JETON = 4  # bizim ekimiz: kaba tahmin; ölçülen değer maliyet.py'den gelir


def tahmin(a):
    b = O.butce_oku(a.kiraci)
    gorulen, tekrar, toplam = set(), [], 0
    for y in a.parcalar:
        try:
            veri = pathlib.Path(y).read_bytes()
        except OSError as e:
            print(f"RET: parça okunamadı {y} ({e})", file=sys.stderr)
            return O.CIKIS_KULLANIM
        h = hashlib.sha256(veri).hexdigest()
        if h in gorulen:
            tekrar.append(y)
            continue
        gorulen.add(h)
        toplam += -(-len(veri.decode("utf-8", errors="replace")) // KARAKTER_BASINA_JETON)
    print(f"JETON ÖN HESAP: {len(gorulen)} benzersiz parça · {len(tekrar)} tekrar ayıklandı · tahmin ≈ {toplam:,} jeton".replace(",", "."))
    for y in tekrar:
        print(f"  tekrar: {y}")
    tavan = (b or {}).get("loop_jeton_tavan")
    if not isinstance(tavan, (int, float)):
        print(f"KAPI: bütçe · {O.KARE} loop_jeton_tavan ölçülmedi ({a.kiraci}) · plan yazılmaz · yol: maliyet.py --dokum ile "
              "son 7 günün loop başı jetonu", file=sys.stderr)
        return O.CIKIS_OLCULEMEDI
    if toplam > tavan:
        print(f"KAPI: bütçe RET · tahmin {toplam} > loop_jeton_tavan {tavan} ({a.kiraci}) · planı böl ya da The Reader'a sor (#652)",
              file=sys.stderr)
        return O.CIKIS_RET
    print(f"KAPI: bütçe GEÇ · tavan {tavan}")
    return O.CIKIS_GEC


def _jeton_say(j):
    if isinstance(j, dict):
        return sum(v for v in j.values() if isinstance(v, (int, float)))
    return j if isinstance(j, (int, float)) else None


def son(a):
    b = O.butce_oku(a.kiraci)
    if b is None:
        print(f"KAPI: bütçe · {O.KARE} butce.json'da kiracı yok ({a.kiraci})", file=sys.stderr)
        return O.CIKIS_OLCULEMEDI
    satir = None
    try:
        for s in pathlib.Path(a.maliyet_defteri).read_text(encoding="utf-8").splitlines():
            if not s.strip():
                continue
            o = json.loads(s)
            o = o.get("olay") if isinstance(o.get("olay"), dict) else o
            if o.get("loop_id") == a.loop_id and o.get("kiraci") == a.kiraci:
                satir = o
    except (OSError, ValueError) as e:
        print(f"RET: maliyet defteri okunamadı ({e})", file=sys.stderr)
        return O.CIKIS_KULLANIM
    if satir is None:
        print(f"KAPI: bütçe · {O.KARE} {a.loop_id} için maliyet satırı yok", file=sys.stderr)
        return O.CIKIS_OLCULEMEDI
    usd = satir.get("usd", satir.get("dis_usd"))
    jeton = _jeton_say(satir.get("jeton"))
    asim = []
    if isinstance(usd, (int, float)) and isinstance(b.get("loop_usd_tavan"), (int, float)) and usd > b["loop_usd_tavan"]:
        asim.append(f"dış $ {usd} > loop_usd_tavan {b['loop_usd_tavan']}")
    if jeton is not None and isinstance(b.get("loop_jeton_tavan"), (int, float)) and jeton > b["loop_jeton_tavan"]:
        asim.append(f"jeton {jeton} > loop_jeton_tavan {b['loop_jeton_tavan']}")
    if asim:
        neden = f"kapı: bütçe · {a.kiraci} · {a.loop_id} · " + " · ".join(asim)
        O.dur_yaz(neden)
        print(f"KAPI: bütçe RET · {neden}\nKAPATMA ANAHTARI YAZILDI: {O.DUR} (kaldırmak yalnız insanın işi)\n"
              f"#652 soru taslağı: «{neden}. Şıklar: tavanı yükselt · bu loop'u kapat · bayrağı kaldır.» "
              f"(maliyet satırı {satir.get('satir_id') or satir.get('sha') or O.KARE})", file=sys.stderr)
        return O.CIKIS_RET
    eksik = [ad for ad, v in (("dış $", usd), ("jeton", jeton)) if not isinstance(v, (int, float))]
    if eksik:
        print(f"KAPI: bütçe · {O.KARE} ölçülmedi: {', '.join(eksik)} · GEÇ sayılmaz", file=sys.stderr)
        return O.CIKIS_OLCULEMEDI
    print(f"KAPI: bütçe GEÇ · dış $ {usd} · jeton {jeton}")
    return O.CIKIS_GEC


def main(argv=None):
    p = argparse.ArgumentParser(description="G2 jeton ve bütçe kapısı")
    alt = p.add_subparsers(dest="komut", required=True)
    t = alt.add_parser("tahmin")
    t.add_argument("--kiraci", required=True)
    t.add_argument("parcalar", nargs="+")
    s = alt.add_parser("son")
    s.add_argument("--kiraci", required=True)
    s.add_argument("--loop-id", required=True)
    s.add_argument("--maliyet-defteri", required=True)
    a = p.parse_args(argv)
    return tahmin(a) if a.komut == "tahmin" else son(a)


if __name__ == "__main__":
    sys.exit(main())
