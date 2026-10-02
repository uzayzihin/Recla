# -*- coding: utf-8 -*-
"""Canlı nabız sınaması (fiş 20260929-1710 Aşama 1b). Sahte kök + sahte döküm; ağ yok.
Kırmızı örnekler (şef 17:58): eski olay 'koşuyor' gösterirse KIRMIZI · maskesiz alan KIRMIZI · (sayfa tarafı test/robot-canli.test.mjs:
ölçülmemiş gecikmeyle 'canlı' KIRMIZI).   python3 tools/robot/canli/canli_test.py
"""
import collections
import json
import os
import pathlib
import subprocess
import sys
import time
import unittest

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI))
sys.path.insert(0, str(_BURASI.parent))
import olay as OL        # noqa: E402
import kosan as KO       # noqa: E402
import gozcu as GZ       # noqa: E402
import kalici as K       # noqa: E402
import kalici_test as KT  # noqa: E402  (sahte kök)

SIR = "sk-ant-api03-GIZLIGIZLI"
YOL = "/Users/ornek/Documents/$/Bilinc/gizli.md"
EPOSTA = "ayse@ornekfirma.com"
IZ = (SIR, "GIZLI", YOL, "/Users/", "ornekfirma", "ayse", "grep", "Bilinc")


def _ts(ts_ms):
    return time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(ts_ms / 1000)) + ".%03dZ" % (ts_ms % 1000)


def _satir(tur, ts_ms, icerik, **ek):
    d = {"type": tur, "timestamp": _ts(ts_ms),
         "message": {"role": tur, "content": icerik}, "sessionId": "oturum-1"}
    d.update(ek)
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))     # Claude Code dökümü sıkışık JSON yazar


def _cagri(ts_ms, i, ad="Bash", girdi=None, hata=False, cikti="tamam"):
    girdi = girdi or {"command": "grep -rn parola %s && echo %s" % (YOL, SIR), "description": "%s için" % EPOSTA}
    return [_satir("assistant", ts_ms, [{"type": "tool_use", "id": "toolu_%d" % i, "name": ad, "input": girdi}]),
            _satir("user", ts_ms + 40, [{"type": "tool_result", "tool_use_id": "toolu_%d" % i, "is_error": hata, "content": cikti}])]


class Kok(KT.Kok):
    def dokum_ekle(self, satirlar, ad="oturum-1.jsonl", proje=KT.PROJE):
        y = self.dokum / proje / ad
        y.parent.mkdir(parents=True, exist_ok=True)
        with open(y, "a", encoding="utf-8") as f:
            f.write("\n".join(satirlar) + "\n")
        return y


class A_Olay(unittest.TestCase):
    def test_olay_yalniz_sayi_ve_kod(self):
        o = OL.arac_olayi(1790000000000, "Bash", {"command": "cat %s; echo %s" % (YOL, SIR)}, False, "%s %s" % (EPOSTA, YOL),
                          "oturum-x", "toolu_1", "gozcu")
        OL.olay_kapisi(o)
        metin = json.dumps(o)
        for iz in IZ:
            self.assertNotIn(iz, metin, "KIRMIZI: olayda sızıntı %r" % iz)
        self.assertEqual((o["t"], o["e"], o["k"]), ("komut", "arac", "gozcu"))
        self.assertIn("H1", o["s"])

    def test_kapi_serbest_metni_durdurur(self):
        o = OL.arac_olayi(1790000000000, "Read", {"file_path": YOL}, False, "x", "o", "t", "kanca")
        for alan, deger in (("t", "okuma %s" % YOL), ("e", "arac: grep"), ("s", ["H1", "rm -rf"]), ("r", "hata: %s" % EPOSTA),
                            ("o", "oturum-1"), ("k", "elle")):
            b = dict(o, **{alan: deger})
            with self.assertRaises(OL.OlayDurdu, msg="KIRMIZI: %s alanına serbest metin girdi, kapı geçirdi" % alan):
                OL.olay_kapisi(b)
        with self.assertRaises(OL.OlayDurdu, msg="KIRMIZI: yerel alan (_yol) yayında kaldı"):
            OL.olay_kapisi(dict(o, _yol=YOL))
        OL.olay_kapisi(OL.yayin_bicimi(dict(o, _yol=YOL)))

    def test_adim_turu_hareket_ile_ayni(self):
        for ad in list(K.H.ARAC_ADIM) + ["mcp__Claude_Browser__navigate", "mcp__x__read_file", "mcp__y__search_threads", "Garip"]:
            self.assertEqual(OL.adim_turu(ad), K.H.adim_turu(ad), "adım türü tablosu hareket.py'den ayrıştı: %s" % ad)


class B_Kanca(unittest.TestCase):
    def setUp(self):
        self.kk = Kok()
        self.kuyruk = self.kk.tmp / "kuyruk" / "olay.jsonl"

    def tearDown(self):
        self.kk.sil()

    def kos(self, girdi):
        return subprocess.run([sys.executable, str(_BURASI / "kanca.py")], input=girdi, capture_output=True, text=True,
                              env={**os.environ, "RECLA_CANLI_KUYRUK": str(self.kuyruk)}, timeout=30)

    def test_kanca_sessiz_ve_maskeli(self):
        g = {"session_id": "abc", "transcript_path": "/x/y.jsonl", "cwd": YOL, "hook_event_name": "PostToolUse", "tool_name": "Bash",
             "tool_input": {"command": "echo %s > %s" % (SIR, YOL)}, "tool_response": {"stdout": EPOSTA}, "tool_use_id": "toolu_9"}
        r = self.kos(json.dumps(g))
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, "", ""), "kanca çıktı basmamalı, her durumda 0")
        satir = self.kuyruk.read_text(encoding="utf-8").splitlines()
        self.assertEqual(len(satir), 1)
        o = json.loads(satir[0])
        self.assertEqual(set(o) - set(OL.ALAN), {"_yol"})
        OL.olay_kapisi(OL.yayin_bicimi(o))
        yayin = json.dumps(OL.yayin_bicimi(o))
        for iz in IZ:
            self.assertNotIn(iz, yayin, "KIRMIZI: kanca olayında sızıntı %r" % iz)
        self.assertEqual(oct(self.kuyruk.stat().st_mode & 0o777), "0o600")

    def test_kanca_bozuk_girdide_bile_sessiz(self):
        for girdi in ("", "{bozuk", json.dumps({"hook_event_name": "Bilinmeyen"}), json.dumps([1, 2])):
            r = self.kos(girdi)
            self.assertEqual((r.returncode, r.stdout, r.stderr), (0, "", ""))
        self.assertFalse(self.kuyruk.exists() and self.kuyruk.read_text().strip())

    def test_kanca_hata_ve_durma(self):
        for ad in ("PostToolUseFailure", "SubagentStop", "Stop"):
            self.kos(json.dumps({"session_id": "abc", "hook_event_name": ad, "tool_name": "Bash", "tool_input": {"command": "false"},
                                 "error": "Exit code 1", "tool_use_id": "t" + ad}))
        tur = [json.loads(l)["e"] for l in self.kuyruk.read_text().splitlines()]
        self.assertEqual(tur, ["arac", "ajan_bitti", "oturum_durdu"])
        self.assertIn("H4", json.loads(self.kuyruk.read_text().splitlines()[0])["s"])


class C_Gozcu(unittest.TestCase):
    def setUp(self):
        self.kk = Kok()
        self.kk.fis_yaz("20260929-1700-site-isi.md", "Site işi", "site", "20260929-SITE-ISI-SONUC")
        self.simdi = int(time.time() * 1000)
        self.kuyruk = self.kk.tmp / "kuyruk.jsonl"
        self.kk.dokum_ekle([_satir("user", self.simdi - 60000, "Fişi uygula: %s/20260929-1700-site-isi.md" % self.kk.fis)]
                           + _cagri(self.simdi - 50000, 0))          # açılıştan önce: yayına gitmez

    def tearDown(self):
        self.kk.sil()

    def gozcu(self, surec=None, butce=None):
        return GZ.Gozcu(GZ.BellekTasima(), k=self.kk.k, kuyruk=self.kuyruk, butce=butce or GZ.Butce(sinir=10 ** 6,
                        yol=self.kk.tmp / "butce.json"), surec_olc=lambda: surec if surec is not None else collections.Counter({KT.PROJE: 1}))

    def test_yalniz_yeni_olay_ve_tekil(self):
        g = self.gozcu()
        ilk = g.tik()
        self.assertEqual(ilk["n"], 0, "KIRMIZI: gözcü açılmadan önce yazılmış çağrı canlı olay diye yayına gitti")
        self.kk.dokum_ekle(_cagri(self.simdi + 1000, 1) + _cagri(self.simdi + 2000, 2, hata=True, cikti="Exit code 1"))
        OL_k = OL.arac_olayi(self.simdi + 1000, "Bash", {"command": "x"}, False, "", "oturum-1", "toolu_1", "kanca")
        with open(self.kuyruk, "a") as f:
            f.write(json.dumps(OL_k) + "\n")                        # aynı çağrı kancadan da geldi → teke iner
        g.son_nabiz = 0
        nb = g.tik()
        self.assertIsNotNone(nb)
        self.assertEqual(nb["n"], 2, "açılıştan önceki çağrı sayılmamalı, kanca+gözcü aynı çağrıyı teke indirmeli")
        self.assertEqual(nb["sinif"].get("H4"), 1)
        self.assertEqual(nb["z_son"], self.simdi + 2040)
        self.assertEqual(nb["gecikme"]["ornek"], 2)
        metin = json.dumps(g.tasima.giden)
        for iz in IZ:
            self.assertNotIn(iz, metin, "KIRMIZI: nabızda sızıntı %r" % iz)

    def test_saniyede_en_cok_bir_nabiz_ve_butce(self):
        g = self.gozcu()
        g.tik()
        self.kk.dokum_ekle(_cagri(self.simdi + 100, 5))
        self.assertIsNone(g.tik(), "1 sn dolmadan ikinci nabız gitmemeli")
        b = GZ.Butce(sinir=1, yol=self.kk.tmp / "b2.json")
        b.say()
        self.assertEqual((b.kip, b.aralik_ms), ("kisik", GZ.KISIK_MS))

    def test_kosan_eski_ve_surecsiz_kosuyor_degil(self):
        eski = self.kk.dokum_ekle([_satir("user", self.simdi - 900000, "Fişi uygula: %s/20260929-1700-site-isi.md" % self.kk.fis)]
                                  + _cagri(self.simdi - 600000, 7), ad="eski.jsonl")
        os.utime(eski, (time.time(), time.time()))                  # dosya saati taze, kayıt 10 dk önce
        a = KO.anlik(self.kk.k, self.simdi, collections.Counter({KT.PROJE: 1}), {"20260929-1700-site-isi.md": "site"})
        self.assertEqual(a["sayim"]["cip"], 1, "yalnız taze oturum sayılmalı (eski dosyanın saati taze olsa da)")
        self.assertEqual([x["rol"] for x in a["liste"]], ["site"])
        for surec in (collections.Counter(), collections.Counter({"-baska": 2})):
            a = KO.anlik(self.kk.k, self.simdi, surec, {})
            self.assertEqual(sum(a["sayim"].values()), 0, "KIRMIZI: süreç yokken koşan sayıldı")
        a = KO.anlik(self.kk.k, self.simdi, None, {})
        self.assertEqual((a["liste"], a["surec"]), ([], "olculmedi"))

    def test_onay_ve_lider(self):
        self.kk.dokum_ekle([_satir("user", self.simdi - 7200000, "Recla Move"),
                            _satir("assistant", self.simdi - 7100000, [{"type": "tool_use", "id": "p1", "name": "ExitPlanMode",
                                                                         "input": {}}])], ad="plan.jsonl")
        self.kk.dokum_ekle([_satir("user", self.simdi - 20000, "Recla Move")] + _cagri(self.simdi - 10000, 8), ad="lider.jsonl")
        a = KO.anlik(self.kk.k, self.simdi, collections.Counter({KT.PROJE: 3}), {})
        self.assertEqual((a["sayim"]["onay"], a["sayim"]["lider"]), (1, 1))

    def test_nabiz_kapisi_kirmizi(self):
        g = self.gozcu()
        g.tik()
        nb = g.gonder(self.simdi)
        roller = g.roller
        GZ.nabiz_kapisi(nb, roller)
        bozuklar = []
        b = json.loads(json.dumps(nb)); b["kosan"]["liste"] = [{"tur": "cip", "rol": "site", "son_sn": 400, "o": 1}]; bozuklar.append(("eski koşan", b))
        b = json.loads(json.dumps(nb)); b["kosan"]["liste"] = [{"tur": "cip", "rol": "Karadenizli için", "son_sn": 1, "o": 1}]; bozuklar.append(("rol metni", b))
        b = json.loads(json.dumps(nb)); b["sinif"]["rm -rf"] = 1; bozuklar.append(("sınıf metni", b))
        b = json.loads(json.dumps(nb)); b["baslik"] = "Site işi"; bozuklar.append(("fazla alan", b))
        b = json.loads(json.dumps(nb)); b["butce"]["kip"] = YOL; bozuklar.append(("bütçe yolu", b))
        b = json.loads(json.dumps(nb)); b["kosan"]["oteki_hesap"]["surec"] = "uzayzihin"; bozuklar.append(("hesap adı", b))
        for ad, b in bozuklar:
            with self.assertRaises(GZ.NabizDurdu, msg="KIRMIZI: nabız kapısı %s geçirdi" % ad):
                GZ.nabiz_kapisi(b, roller)

    def test_tarama_kesilirse_cokmez(self):
        # 1 Eki canlı çöküş: kosan.py:247 eylem-defteri scandir → InterruptedError (EINTR) → süreç öldü (launchd 300 sn)
        asil = {ad: getattr(pathlib.Path, ad) for ad in ("glob", "rglob", "iterdir")}
        for ad, hedef in (("eylem-defteri", self.kk.k.defter), ("döküm", self.kk.dokum)):
            g = self.gozcu()
            g.tik()

            def bozuk(ad_, hedef=hedef):
                def f(yol, *a, **k):
                    if pathlib.Path(yol) == hedef or hedef in pathlib.Path(yol).parents:
                        raise InterruptedError(4, "Interrupted system call", str(yol))
                    return asil[ad_](yol, *a, **k)
                return f
            try:
                for a_ in asil:
                    setattr(pathlib.Path, a_, bozuk(a_))
                for _ in range(3):
                    g.son_bugun = g.son_kosan = g.son_nabiz = g.izle.son_dizin = 0
                    try:
                        nb = g.tik()
                    except OSError as e:
                        self.fail("KIRMIZI: %s taraması kesilince gözcü çöktü: %r" % (ad, e))
                    self.assertIsNotNone(nb, "%s kesintisinde nabız yine gitmeli (eldeki son değerle)" % ad)
            finally:
                for a_, f in asil.items():
                    setattr(pathlib.Path, a_, f)


class D_Bugun(unittest.TestCase):
    def test_bugun_sayaclari(self):
        kk = Kok()
        try:
            s = int(time.time() * 1000) - 5000
            kk.dokum_ekle([_satir("user", s, "merhaba, devam et"), _satir("user", s, "<!-- reply -->\n> x\n\ntamam"),
                           _satir("user", s, "<system-reminder>x</system-reminder>"), _satir("user", s, "Fişi uygula: /a/b.md"),
                           _satir("user", s, "gizli", isMeta=True)]
                          + _cagri(s, 1, girdi={"command": "python3 Robotlar/motor/fis_denetle.py f.md"}, hata=True, cikti="Exit code 5")
                          + _cagri(s, 2, ad="PushNotification", girdi={"message": "x"}))
            b = KO.bugun(kk.k)["sayim"]
            self.assertEqual((b["yazilan_mesaj"], b["cip_tiklama"], b["fis_denetimi"], b["fis_ret"], b["bildirim"], b["arac_cagrisi"]),
                             (2, 1, 1, 1, 1, 2))
            kk.dokum_ekle([json.dumps({"type": "user", "timestamp": _ts(s), "message": {"content": "gevşek biçim"}})], ad="gevsek.jsonl")
            self.assertEqual(KO.bugun(kk.k)["sayim"]["yazilan_mesaj"], 3, "gevşek JSON biçimi de sayılmalı")
        finally:
            kk.sil()


if __name__ == "__main__":
    unittest.main(verbosity=1)
