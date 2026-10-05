#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Canlı nabız · gözcü (fiş 20260929-1710 Aşama 1b; tasarım şef onayı 29 Eyl 18:2x).

Döngü (0,5 sn): (1) kanca kuyruğunun yeni satırları · (2) döküm imzası: son 15 dk'da yazılmış üst oturum ve asistan dökümlerinin
boyutu büyüdükçe yalnız eklenen baytlar okunur (açılışta var olan dosya o anki boyutundan başlar; sonradan doğan dosya baştan) →
tool_result kaydı = araç çağrısı bitti olayı (zaman = kaydın zaman damgası). Kanca kurulu değilse de çalışır; kuruluysa aynı çağrı
i numarasıyla teke iner (önce gelen kazanır).
Nabız: saniyede EN ÇOK 1 (bütçe aşılınca 5 sn): {anahtar, surum, gonderim, z_son, aralik_ms, n, sinif, arac_bugun, kosan (5 sn'de bir
tazelenir), bugun (60 sn'de bir), gecikme (gözcünün kendi algılama gecikmesi, ms), butce}. Olay yoksa 30 sn'de bir yaşam işareti.
Nabızda serbest metin YOK: yalnız sayı ve sabit kod (nabiz_kapisi). Başlıklar kalici.json'da (maskeli), canlı akışta değil.
Taşıma: dosya (yerel ölçüm; yerel.py SSE ile yayınlar) · supabase (RPC robot_canli_yaz; göç uygulanmadı → SINANMADI) · bellek (test).

  python3 tools/robot/canli/gozcu.py --tasima dosya --cikti <akis.jsonl> [--sure 120]
  python3 tools/robot/canli/gozcu.py --kuru --sure 5          # nabızları ekrana basar
Ortam: RECLA_CANLI_KUYRUK · RECLA_CANLI_BUTCE (aylık nabız satırı, varsayılan 600000) · RECLA_CANLI_URL + RECLA_CANLI_ANAHTAR (supabase).
"""
import collections
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import urllib.request

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI.parent))
sys.path.insert(0, str(_BURASI))
import kalici as K    # noqa: E402
import olay as OL     # noqa: E402
import kosan as KO    # noqa: E402

SURUM = 1
ANAHTAR = "recla"
DONGU_SN = 0.5
NABIZ_MS, KISIK_MS = 1000, 5000
YASAM_MS = 30000
KOSAN_MS, BUGUN_MS, DIZIN_MS = 5000, 60000, 5000
IZLE_SN = 900
HATA_GUNLUK_MS = 60000
BUTCE_VARSAYILAN = 600000
KUYRUK = pathlib.Path(os.environ.get("RECLA_CANLI_KUYRUK") or (pathlib.Path.home() / ".recla" / "canli" / "olay.jsonl"))
BUTCE_YOL = pathlib.Path.home() / ".recla" / "canli" / "butce.json"
TEKIL_UST = 200000


class NabizDurdu(ValueError):
    pass


def _ms():
    return int(time.time() * 1000)


class Izleyici:
    """Döküm imzası izleyicisi: yalnız eklenen baytlar; bekleyen tool_use girdisi sonuç gelene dek bellekte (yayına çıkmaz)."""

    def __init__(self, kok):
        self.kok = pathlib.Path(kok)
        self.dosya = {}
        self.taban = {}
        for y in self._adaylar(yas_sn=None):
            try:
                self.taban[y] = y.stat().st_size
            except OSError:
                pass
        self.son_dizin = 0

    def _adaylar(self, yas_sn=IZLE_SN):
        simdi = time.time()
        if not self.kok.is_dir():
            return []
        out = []
        for desen in ("*/*.jsonl", "*/*/subagents/**/agent-*.jsonl"):
            try:
                for y in self.kok.glob(desen):
                    try:
                        if yas_sn is None or simdi - y.stat().st_mtime < yas_sn:
                            out.append(y)
                    except OSError:
                        continue
            except OSError:  # InterruptedError dahil: tarama yarım kalırsa eldekiyle devam
                continue
        return out

    def dizin(self):
        for y in self._adaylar():
            if y not in self.dosya:
                asistan = "subagents" in y.parts
                try:
                    oturum = y.relative_to(self.kok).parts[1] if asistan else y.stem
                except (ValueError, IndexError):
                    oturum = None
                self.dosya[y] = {"ofset": self.taban.get(y, 0), "bekleyen": {}, "asistan": asistan, "oturum": oturum}
        self.son_dizin = _ms()

    def oku(self):
        olaylar = []
        for y, d in list(self.dosya.items()):
            try:
                boy = y.stat().st_size
            except OSError:
                continue
            if boy <= d["ofset"]:
                continue
            try:
                with open(y, "rb") as f:
                    f.seek(d["ofset"])
                    parca = f.read(boy - d["ofset"])
            except OSError:
                continue
            son_nl = parca.rfind(b"\n")
            if son_nl < 0:
                continue
            d["ofset"] += son_nl + 1
            for l in parca[:son_nl].split(b"\n"):
                if b'"tool_use"' not in l and b'"tool_result"' not in l:
                    continue
                try:
                    r = json.loads(l)
                except ValueError:
                    continue
                m = r.get("message") if isinstance(r, dict) else None
                c = m.get("content") if isinstance(m, dict) else None
                if not isinstance(c, list):
                    continue
                oturum = r.get("sessionId") or d["oturum"]
                for x in c:
                    if not isinstance(x, dict):
                        continue
                    if x.get("type") == "tool_use":
                        d["bekleyen"][x.get("id")] = (x.get("name"), x.get("input") if isinstance(x.get("input"), dict) else {})
                        if len(d["bekleyen"]) > 500:
                            d["bekleyen"].pop(next(iter(d["bekleyen"])))
                    elif x.get("type") == "tool_result":
                        b = d["bekleyen"].pop(x.get("tool_use_id"), None)
                        z = K.H.zaman_coz(r.get("timestamp") or "")
                        if b is None or z is None:
                            continue
                        o = OL.arac_olayi(int(z.timestamp() * 1000), b[0], b[1], x.get("is_error") is True, x.get("content"),
                                          oturum, x.get("tool_use_id"), "gozcu", asistan=d["asistan"])
                        o["_yol"] = str(y)
                        olaylar.append(o)
        return olaylar


class KuyrukOkur:
    def __init__(self, yol=KUYRUK):
        self.yol = pathlib.Path(yol)
        try:
            self.ofset = self.yol.stat().st_size
        except OSError:
            self.ofset = 0

    def oku(self):
        try:
            boy = self.yol.stat().st_size
        except OSError:
            return []
        if boy < self.ofset:
            self.ofset = 0
        if boy == self.ofset:
            return []
        with open(self.yol, "rb") as f:
            f.seek(self.ofset)
            parca = f.read(boy - self.ofset)
        son_nl = parca.rfind(b"\n")
        if son_nl < 0:
            return []
        self.ofset += son_nl + 1
        out = []
        for l in parca[:son_nl].split(b"\n"):
            try:
                o = json.loads(l)
                OL.olay_kapisi(OL.yayin_bicimi(o))
                out.append(o)
            except (ValueError, OL.OlayDurdu):
                continue
        return out


class Butce:
    def __init__(self, sinir=None, yol=BUTCE_YOL):
        self.sinir = int(sinir or os.environ.get("RECLA_CANLI_BUTCE") or BUTCE_VARSAYILAN)
        self.yol = pathlib.Path(yol)
        self.ay, self.satir = dt.date.today().strftime("%Y-%m"), 0
        try:
            d = json.loads(self.yol.read_text(encoding="utf-8"))
            if d.get("ay") == self.ay:
                self.satir = int(d.get("satir") or 0)
        except (OSError, ValueError, TypeError):
            pass

    def say(self, n=1):
        ay = dt.date.today().strftime("%Y-%m")
        if ay != self.ay:
            self.ay, self.satir = ay, 0
        self.satir += n
        if self.satir % 50 == 0:
            try:
                self.yol.parent.mkdir(parents=True, exist_ok=True)
                self.yol.write_text(json.dumps({"ay": self.ay, "satir": self.satir}), encoding="utf-8")
            except OSError:
                pass

    @property
    def kip(self):
        return "kisik" if self.satir >= self.sinir else "tam"

    @property
    def aralik_ms(self):
        return KISIK_MS if self.kip == "kisik" else NABIZ_MS

    def ozet(self):
        return {"ay_satir": self.satir, "sinir": self.sinir, "kip": self.kip}


# ——— taşıma ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
class DosyaTasima:
    def __init__(self, yol):
        self.yol = pathlib.Path(yol)
        self.yol.parent.mkdir(parents=True, exist_ok=True)

    def gonder(self, nabiz):
        with open(self.yol, "a", encoding="utf-8") as f:
            f.write(json.dumps(nabiz, ensure_ascii=False, separators=(",", ":")) + "\n")
        return True


class BellekTasima:
    def __init__(self):
        self.giden = []

    def gonder(self, nabiz):
        self.giden.append(nabiz)
        return True


class SupabaseTasima:
    """RPC robot_canli_yaz (goc-taslak.sql). SINANMADI: göç uygulanmadı (ayrı 'evet'). Zaman aşımı 2 sn, hata sessiz sayılır."""

    def __init__(self, url=None, anahtar=None):
        self.url = (url or os.environ.get("RECLA_CANLI_URL") or "").rstrip("/")
        self.anahtar = anahtar or os.environ.get("RECLA_CANLI_ANAHTAR") or ""
        self.hata = 0

    def gonder(self, nabiz):
        if not (self.url and self.anahtar):
            self.hata += 1
            return False
        istek = urllib.request.Request(self.url + "/rest/v1/rpc/robot_canli_yaz", method="POST",
                                       data=json.dumps({"p": nabiz}).encode("utf-8"),
                                       headers={"apikey": self.anahtar, "Authorization": "Bearer " + self.anahtar,
                                                "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(istek, timeout=2) as c:
                return 200 <= c.status < 300
        except Exception:
            self.hata += 1
            return False


# ——— nabız ————————————————————————————————————————————————————————————————————————————————————————————————————————————————
NABIZ_ALAN = ("anahtar", "surum", "gonderim", "z_son", "aralik_ms", "n", "sinif", "arac_bugun", "kosan", "bugun", "gecikme", "butce")


def _yuzdelik(dizi, p):
    if not dizi:
        return None
    d = sorted(dizi)
    return d[min(len(d) - 1, int(round(p / 100 * (len(d) - 1))))]


def nabiz_kapisi(nb, roller):
    """Nabız: alan kümesi tam; her değer sayı, null ya da sabit kod. Serbest metin = DUR (yayına gitmez)."""
    if set(nb) != set(NABIZ_ALAN) or nb["anahtar"] != ANAHTAR or nb["surum"] != SURUM:
        raise NabizDurdu("nabız alanları sözlük dışı")
    sayi = lambda v: v is None or (isinstance(v, int) and not isinstance(v, bool) and 0 <= v < 10 ** 14)
    for x in ("gonderim", "z_son", "aralik_ms", "n", "arac_bugun"):
        if not sayi(nb[x]):
            raise NabizDurdu("sayı alanı bozuk: %s" % x)
    if not isinstance(nb["sinif"], dict) or not set(nb["sinif"]) <= set(OL.HS.SINIF) or not all(sayi(v) for v in nb["sinif"].values()):
        raise NabizDurdu("sınıf sayımı sözlük dışı")
    ko = nb["kosan"]
    if ko is not None:
        if set(ko) != {"olcum", "esik_sn", "tanim", "sayim", "liste", "bosta", "surec", "oteki_hesap"} \
                or ko["surec"] not in ("olculmedi", "proje_dizini") or ko["tanim"] != KO.TANIM:
            raise NabizDurdu("koşan görüntüsü alanları sözlük dışı")
        if set(ko["sayim"]) != set(KO.TUR) or not all(sayi(v) for v in ko["sayim"].values()) or not sayi(ko["bosta"]):
            raise NabizDurdu("koşan sayımı bozuk")
        oh = ko["oteki_hesap"]
        if set(oh) != {"surec", "dokum"} or not sayi(oh["surec"]) or oh["dokum"] not in (None, "okunamaz_izin"):
            raise NabizDurdu("öteki hesap alanı bozuk")
        for s in ko["liste"]:
            if set(s) != {"tur", "rol", "son_sn", "o"} or s["tur"] not in KO.TUR or (s["rol"] is not None and s["rol"] not in roller) \
                    or not sayi(s["son_sn"]) or s["son_sn"] >= KO.KOSAN_SN and s["tur"] != "onay" or not sayi(s["o"]):
                raise NabizDurdu("koşan satırı sözlük dışı ya da eski (sahte canlılık)")
    bg = nb["bugun"]
    if bg is not None and (not set(bg["sayim"]) <= set(KO.BUGUN) or not all(sayi(v) for v in bg["sayim"].values())
                           or not sayi(bg["olcum"]) or bg.get("dokum") not in ("okundu", "olculmedi") or bg.get("tanim") != KO.TANIM
                           or not re.fullmatch(r"\d{4}-\d\d-\d\d", str(bg.get("gun") or ""))):
        raise NabizDurdu("bugün sayaçları bozuk")
    g = nb["gecikme"]
    if not isinstance(g, dict) or set(g) != {"ornek", "p50", "p95"} or not all(sayi(v) for v in g.values()):
        raise NabizDurdu("gecikme alanı bozuk")
    b = nb["butce"]
    if set(b) != {"ay_satir", "sinir", "kip"} or b["kip"] not in ("tam", "kisik") or not sayi(b["ay_satir"]) or not sayi(b["sinir"]):
        raise NabizDurdu("bütçe alanı bozuk")
    ham = json.dumps(nb, ensure_ascii=False)
    if K.H.YASAK.search(ham):
        raise NabizDurdu("nabızda yasak iz")
    return True


class Gozcu:
    def __init__(self, tasima, k=None, kuyruk=KUYRUK, butce=None, surec_olc=K.surecler, saat=_ms):
        self.k = k or K.Kokler()
        self.tasima = tasima
        self.izle = Izleyici(self.k.dokum)
        self.kuyruk = KuyrukOkur(kuyruk)
        self.butce = butce or Butce()
        self.surec_olc = surec_olc
        self.saat = saat
        tablo, haric = K.roller(self.k)
        self.roller = {r["anahtar"] for r in tablo}
        self.fis_rol = {a: f["rol"] for a, f in K.fisler_oku(self.k, tablo, haric).items()}
        self.tekil = collections.OrderedDict()
        self.bekleyen = []
        self.kosan = self.bugun = None
        self.son_kosan = self.son_bugun = self.son_nabiz = 0
        self.arac_taban = 0
        self.arac_canli = 0
        self.z_son = None
        self.hata_say = 0
        self.son_hata_gunluk = -HATA_GUNLUK_MS

    def olay_al(self, olaylar):
        yeni = []
        for o in olaylar:
            i = o.get("i")
            if i is not None:
                if i in self.tekil:
                    continue
                self.tekil[i] = 1
                if len(self.tekil) > TEKIL_UST:
                    self.tekil.popitem(last=False)
            yeni.append(o)
        self.bekleyen += yeni
        return yeni

    def tik(self):
        simdi = self.saat()
        if simdi - self.izle.son_dizin >= DIZIN_MS:
            try:
                self.izle.dizin()
            except OSError as e:
                self.izle.son_dizin = simdi
                self.disk_hatasi(simdi, e)
        self.olay_al(self.kuyruk.oku() + self.izle.oku())
        if simdi - self.son_kosan >= KOSAN_MS:
            try:
                self.kosan = KO.anlik(self.k, simdi, self.surec_olc(), self.fis_rol, KO.oteki_hesap())
            except OSError as e:
                self.disk_hatasi(simdi, e)
            self.son_kosan = simdi
        if simdi - self.son_bugun >= BUGUN_MS:
            try:
                self.bugun = KO.bugun(self.k)
                self.arac_taban = self.bugun["sayim"]["arac_cagrisi"] + self.bugun["sayim"]["asistan_arac_cagrisi"]
                self.arac_canli = 0
            except OSError as e:
                self.disk_hatasi(simdi, e)
            self.son_bugun = simdi
        if simdi - self.son_nabiz < self.butce.aralik_ms:
            return None
        if not self.bekleyen and simdi - self.son_nabiz < YASAM_MS:
            return None
        return self.gonder(simdi)

    def disk_hatasi(self, simdi, e):
        """Sessiz kalmaz: günlüğe zaman damgalı satır, en çok HATA_GUNLUK_MS'de bir (arada kaç kez olduğu sayılır)."""
        self.hata_say += 1
        if simdi - self.son_hata_gunluk >= HATA_GUNLUK_MS:
            print("%s disk hatası (gözcü sürüyor, %d kez): %s: %s" % (time.strftime("%Y-%m-%d %H:%M:%S"), self.hata_say,
                                                                      type(e).__name__, e.strerror or e), file=sys.stderr, flush=True)
            self.son_hata_gunluk = simdi
            self.hata_say = 0

    def gonder(self, simdi):
        olaylar, self.bekleyen = self.bekleyen, []
        sinif = collections.Counter(s for o in olaylar for s in o["s"])
        if olaylar:
            self.z_son = max([o["z"] for o in olaylar] + [self.z_son or 0])
        self.arac_canli += sum(1 for o in olaylar if o["e"] == "arac")
        gec = [max(0, simdi - o["z"]) for o in olaylar]
        nb = {"anahtar": ANAHTAR, "surum": SURUM, "gonderim": simdi, "z_son": self.z_son, "aralik_ms": self.butce.aralik_ms,
              "n": len(olaylar), "sinif": dict(sinif), "arac_bugun": self.arac_taban + self.arac_canli, "kosan": self.kosan,
              "bugun": self.bugun, "gecikme": {"ornek": len(gec), "p50": _yuzdelik(gec, 50), "p95": _yuzdelik(gec, 95)},
              "butce": self.butce.ozet()}
        nabiz_kapisi(nb, self.roller)
        if self.tasima.gonder(nb):
            self.butce.say()
        self.son_nabiz = simdi
        return nb


def main(argv=None):
    import argparse
    p = argparse.ArgumentParser(description="Canlı nabız gözcüsü")
    p.add_argument("--tasima", choices=("dosya", "supabase", "bellek"), default="dosya")
    p.add_argument("--cikti", default=str(pathlib.Path.home() / ".recla" / "canli" / "akis.jsonl"))
    p.add_argument("--sure", type=float, default=0, help="saniye (0 = sonsuz)")
    p.add_argument("--kuru", action="store_true")
    a = p.parse_args(argv)
    tasima = BellekTasima() if a.kuru or a.tasima == "bellek" else DosyaTasima(a.cikti) if a.tasima == "dosya" else SupabaseTasima()
    g = Gozcu(tasima)
    bas = time.time()
    try:
        while not a.sure or time.time() - bas < a.sure:
            nb = g.tik()
            if nb and a.kuru:
                print(json.dumps({x: nb[x] for x in ("gonderim", "z_son", "n", "arac_bugun", "gecikme")}, ensure_ascii=False))
            time.sleep(DONGU_SN)
    except BaseException as e:        # çöküş saati günlükte görünsün (launchd yalnız 'son çıkış' tutar)
        print("%s canlı gözcü durdu: %s" % (time.strftime("%Y-%m-%d %H:%M:%S"), type(e).__name__), file=sys.stderr, flush=True)
        raise
    return 0


if __name__ == "__main__":
    sys.exit(main())
