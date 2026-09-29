# -*- coding: utf-8 -*-
"""Kalıcı robotlar · tepe pano anlık görüntüsü (fiş 20260929-1836 Aşama 2).

/robots'un tepe panosu basım anında bu dosyadan basılır; tarayıcıda canlı nabız (canli.js, 1 sn yoklama) aynı biçimle üstüne yazar.
Biçim gözcünün nabzıyla BİREBİR (gozcu.nabiz_kapisi'nden geçer): sayfa basılı hâli ve canlı hâli tek okuyucuyla işler.

  python3 tools/robot/pano.py --kuru          # ölç, kapıdan geçir, özet bas (yazmaz)
  python3 tools/robot/pano.py [--hedef <dizin>]   # robots/pano.json

Ölçüm (yalnız sayı ve sabit kod; serbest metin yok):
  kosan  şu an koşan (lider · iş fişi · öteki oturum · iş akışı · asistan · onay bekleyen) + boşta + öteki hesap süreci (kosan.anlik)
  bugun  bugünün sayaçları: yazılan mesaj · çip tıklaması · araç çağrısı · fiş denetimi/ret · kısıt kapısı/ret · defter (kosan.bugun)
  gecikme  basılı görüntüde ölçülmez (0 örnek): "canlı" iddiası yalnız tarayıcıda, ölçülmüş gecikmeyle (canli.js)
  sistem   durumu ölçülen sistem sayısı, TAZE (envanter.sistemler: n8n akışı · veritabanı · üretici · zamanlı iş ve kanca · skill;
           emekli ve eski sayılmaz). Kadro envanterinin basılı son ölçümünden (envanter-son.json) ayrı, kendi ölçüm anıyla.
  son24    son 24 saatin hareketi birim birim (jeton · model yanıtı · araç çağrısı · commit · kod satırı · eylem · akış çalışması),
           hareket defterinden salt okur; birimler toplanmaz.
Dosya: {surum, nabiz (gözcü nabzı biçimi), sistem{sayi, liste, olcum}, son24{…}}.
Çıkış kodu: 0 yazıldı · 5 kapı durdu (hiçbir dosya yazılmadı).
"""
import json
import os
import pathlib
import sys
import time

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI))
sys.path.insert(0, str(_BURASI / "canli"))
import kalici as K  # noqa: E402
import kosan as KO  # noqa: E402
import gozcu as G  # noqa: E402
sys.path.insert(0, str(_BURASI.parent / "kur"))
import envanter as E  # noqa: E402


def olc(k=None, simdi_ms=None):
    """Tek anlık görüntü → nabız biçiminde dict (kapıdan geçmiş). Kapı düşerse G.NabizDurdu."""
    k = k or K.Kokler()
    simdi_ms = simdi_ms or int(time.time() * 1000)
    tablo, haric = K.roller(k)
    roller = {r["anahtar"] for r in tablo}
    fis_rol = {a: f["rol"] for a, f in K.fisler_oku(k, tablo, haric).items()}
    ko = KO.anlik(k, simdi_ms, K.surecler(), fis_rol, KO.oteki_hesap())
    bg = KO.bugun(k)
    arac = bg["sayim"]["arac_cagrisi"] + bg["sayim"]["asistan_arac_cagrisi"]
    # son hareket: koşan listesindeki en taze zaman damgalı kayıt (ölçülmüş); liste boşsa bilinmiyor (None, ████ basılır)
    yas = [x["son_sn"] for x in ko["liste"] if x["tur"] != "onay"]
    z_son = simdi_ms - min(yas) * 1000 if yas else None
    nb = {"anahtar": G.ANAHTAR, "surum": G.SURUM, "gonderim": simdi_ms, "z_son": z_son, "aralik_ms": G.NABIZ_MS, "n": 0,
          "sinif": {}, "arac_bugun": arac, "kosan": ko, "bugun": bg, "gecikme": {"ornek": 0, "p50": None, "p95": None},
          "butce": {"ay_satir": 0, "sinir": G.BUTCE_VARSAYILAN, "kip": "tam"}}
    G.nabiz_kapisi(nb, roller)
    return nb


def sistem_olc():
    s = E.sistemler()
    return {"sayi": sum(1 for x in s if x["sayilir"]), "liste": len(s), "olcum": int(time.time() * 1000)}


DEFTER = pathlib.Path(os.environ.get("RECLA_SAYAC_DEFTER") or (pathlib.Path.home() / ".recla" / "hareket-defter.sqlite"))


def son24_olc(yol=None, simdi=None):
    """Son 24 saatin hareketi, BİRİM BİRİM (toplanmaz): hareket defterinden (#115 hareket_sayac.py; dökümler tekil, mesaj ve çağrı
    kimliğiyle), salt okur. Kullanıcı 29 Eyl 20:4x: "son 24 saatte 81 hareket yaziyor yanlis ... Recla baya baya milyarlarca hareket
    ediyor" · "Tamamlanmis canli isler birer hareket çeşidi evet ama tek hareket çeşidi değil." Defter okunamazsa sayılar None
    (sayfa ████ + "ölçülemedi" basar; 0 basılmaz). Zaman sütunları UTC (defter yazımı)."""
    import datetime as dt
    import sqlite3
    yol = pathlib.Path(yol or DEFTER)
    simdi = simdi or dt.datetime.now(dt.timezone.utc)
    esik = (simdi - dt.timedelta(hours=24)).strftime("%Y-%m-%dT%H:%M:%S")
    out = {"olcum": int(simdi.timestamp() * 1000), "pencere_sn": 86400, "son_kayit": None, "jeton": None, "yanit": None,
           "cagri": None, "git_commit": None, "git_satir": None, "eylem": None, "akis_calismasi": None, "kaynak": "hareket_defteri"}
    try:
        c = sqlite3.connect("file:%s?mode=ro" % yol, uri=True, timeout=5)
        try:
            y = c.execute("select count(*), coalesce(sum(girdi + cikti + onbellek_okuma + onbellek_yazma), 0) from yanit where zaman >= ?",
                          (esik,)).fetchone()
            g = c.execute("select count(*), coalesce(sum(eklenen + silinen), 0) from git_commit where zaman >= ?", (esik,)).fetchone()
            out.update(yanit=int(y[0]), jeton=int(y[1]), cagri=int(c.execute("select count(*) from cagri where zaman >= ?", (esik,)).fetchone()[0]),
                       git_commit=int(g[0]), git_satir=int(g[1]),
                       eylem=int(c.execute("select count(*) from eylem where zaman >= ?", (esik,)).fetchone()[0]),
                       akis_calismasi=int(c.execute("select count(*) from akis_calisma where zaman >= ?", (esik,)).fetchone()[0]))
            son = c.execute("select max(zaman) from yanit").fetchone()[0]
            if son:
                out["son_kayit"] = int(dt.datetime.fromisoformat(son).replace(tzinfo=dt.timezone.utc).timestamp() * 1000)
        finally:
            c.close()
    except (sqlite3.Error, ValueError, TypeError):
        pass
    return out


def ozet(p):
    nb = p["nabiz"]
    ko, bg = nb["kosan"], nb["bugun"]["sayim"]
    return ("PANO %s: koşan %s · boşta %s · öteki hesap süreci %s · bugün araç çağrısı %d · yazılan mesaj %d · çip %d · fiş denetimi %d/%d"
            % (time.strftime("%Y-%m-%dT%H:%M:%S", time.localtime(nb["gonderim"] / 1000)),
               json.dumps(ko["sayim"], ensure_ascii=False), ko["bosta"], ko["oteki_hesap"]["surec"], nb["arac_bugun"],
               bg["yazilan_mesaj"], bg["cip_tiklama"], bg["fis_denetimi"], bg["fis_ret"])) + " · sistem %d" % p["sistem"]["sayi"] + (
        " · son 24 saat: jeton %s · araç çağrısı %s · model yanıtı %s" % (p["son24"]["jeton"], p["son24"]["cagri"], p["son24"]["yanit"]))


def main(argv=None):
    import argparse
    p = argparse.ArgumentParser(description="Kalıcı robotlar · tepe pano anlık görüntüsü")
    p.add_argument("--kuru", action="store_true")
    p.add_argument("--hedef", default=os.environ.get("RECLA_HEDEF") or str(K.DEPO))
    a = p.parse_args(argv)
    try:
        p = {"surum": 1, "nabiz": olc(), "sistem": sistem_olc(), "son24": son24_olc()}
    except (G.NabizDurdu, E.EnvanterDurdu) as e:
        print("pano: kapı durdu: %s" % e, file=sys.stderr)
        return 5
    print(ozet(p))
    if a.kuru:
        return 0
    y = pathlib.Path(a.hedef) / "robots" / "pano.json"
    y.parent.mkdir(parents=True, exist_ok=True)
    y.write_text(json.dumps(p, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("yazıldı: %s (%d bayt)" % (os.path.relpath(y, a.hedef), y.stat().st_size))
    return 0


if __name__ == "__main__":
    sys.exit(main())
