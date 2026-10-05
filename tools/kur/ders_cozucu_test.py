# -*- coding: utf-8 -*-
"""ders_cozucu sınaması: yapay Masters (mkdtemp) · kırmızı örnekler: taşınmış ders, iki aday, hiç yok, kimlik yalnız metinde.
python3 tools/kur/ders_cozucu_test.py"""
import json, pathlib, sys, tempfile, unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ders_cozucu as DC

KOK3 = ("ai-automation", "Live-Captions&Screens", "AI Automation")
ALT = ("5. Previous", "Weekly Workshop", "AI Graph Engineering")
KLASOR = "/".join(KOK3 + ALT)
KALKAN_KLASOR = "/".join(KOK3 + (DC.KALKAN,) + ALT)


def ders(kok, parca, kimlik, dosyalar=None):
    d = kok.joinpath(*parca)
    d.mkdir(parents=True, exist_ok=True)
    (d / "00-DERS.md").write_text("# AI Graph Engineering\n\n**Ders kimliği:** `%s`\n" % kimlik, encoding="utf-8")
    for ad, metin in (dosyalar or {}).items():
        (d / ad).write_text(metin, encoding="utf-8")
    return d


class Cozucu(unittest.TestCase):
    def setUp(self):
        self.t = pathlib.Path(tempfile.mkdtemp(prefix="ders-cozucu-"))
        self.m = self.t / "Masters"
        DC._KALKAN_ON.clear()

    def tearDown(self):
        DC._KALKAN_ON.clear()   # geçici klasör silinmez (fiş SİLME kuralı); birkaç KB, işletim sistemi temizler

    def test_canli_yol(self):
        d = ders(self.m, KOK3 + ALT, "a0GjG6td")
        self.assertEqual(DC.coz("a0GjG6td", KLASOR, self.m), (d, "canli"))

    def test_tasinmis_ders_kalkana_cozulur(self):
        # bekçi: eski kimlik kalkana, aynı yolda yeni kimlikli sürüm (canlı yol eski kimliği TAŞIMAZ)
        ders(self.m, KOK3 + ALT, "01M3RZCYF6S3M3NRZT99AFYSCM")
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        self.assertEqual(DC.coz("a0GjG6td", KLASOR, self.m), (k, "kalkan"))
        # kayıt kalkan yolunu yazmışsa da aynı sonuç (PR #140 biçimi)
        self.assertEqual(DC.coz("a0GjG6td", KALKAN_KLASOR, self.m), (k, "kalkan"))
        p, t = DC.coz_dosya("a0GjG6td", KLASOR + "/kareler-ocr.jsonl", self.m)
        self.assertEqual((p, t), (k / "kareler-ocr.jsonl", "kalkan"))

    def test_kalkan_alt_yolu_farkli_olsa_da_kimlikle_bulunur(self):
        k = ders(self.m, KOK3 + (DC.KALKAN, "baska", "AI Graph Engineering"), "a0GjG6td")
        self.assertEqual(DC.coz("a0GjG6td", KLASOR, self.m), (k, "kalkan"))

    def test_iki_aday_hata(self):
        ders(self.m, KOK3 + ALT, "a0GjG6td")
        ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        with self.assertRaisesRegex(DC.CozucuHata, "iki aday") as h:
            DC.coz("a0GjG6td", KLASOR, self.m)
        self.assertEqual(h.exception.tur, "iki")

    def test_iki_kalkan_adayi_hata(self):
        ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        ders(self.m, KOK3 + (DC.KALKAN, "eski") + ALT, "a0GjG6td")
        with self.assertRaisesRegex(DC.CozucuHata, "iki aday"):
            DC.coz("a0GjG6td", KLASOR, self.m)

    def test_hic_yok_hata(self):
        ders(self.m, KOK3 + ALT, "01M3RZCYF6S3M3NRZT99AFYSCM")
        with self.assertRaisesRegex(DC.CozucuHata, "ders yok"):
            DC.coz("a0GjG6td", KLASOR, self.m)
        with self.assertRaisesRegex(DC.CozucuHata, "ders yok") as h:
            DC.coz("a0GjG6td", "/".join(KOK3 + ("yok", "yok")), self.m)
        self.assertEqual(h.exception.tur, "yok")

    def test_kunye_birebir_metinde_anilmak_yetmez(self):
        # yeni sürümün künyesi eski kimliği metinde ansa da (ör. "önceki: a0GjG6td") aday değildir
        d = ders(self.m, KOK3 + ALT, "01M3RZCYF6S3M3NRZT99AFYSCM")
        with open(str(d / "00-DERS.md"), "a", encoding="utf-8") as f:
            f.write("önceki kimlik a0GjG6td\n")
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        self.assertEqual(DC.coz("a0GjG6td", KLASOR, self.m), (k, "kalkan"))

    def test_kunyesiz_mezar_tasi_ham_kimlikle(self):
        d = self.m.joinpath(*(KOK3 + ALT))
        d.mkdir(parents=True)
        (d / "00-DERS.md").write_text("# MEZAR TAŞI\n**Ders:** AI Graph Engineering\n", encoding="utf-8")
        (d / "00-HAM-DERS.json").write_text(json.dumps({"_id": "H1ZwPe97"}), encoding="utf-8")
        self.assertEqual(DC.coz("H1ZwPe97", KLASOR, self.m), (d, "canli"))
        with self.assertRaisesRegex(DC.CozucuHata, "ders yok"):
            DC.coz("a0GjG6td", KLASOR, self.m)

    def test_yeni_surum_ham_kimligi_eski_kimlik_degil(self):
        # künyesiz yeni sürümün 00-HAM-DERS _id'si yeni kimlik: eski kimliğe aday olmaz
        d = self.m.joinpath(*(KOK3 + ALT))
        d.mkdir(parents=True)
        (d / "00-DERS.md").write_text("ön künye a0GjG6td\n", encoding="utf-8")
        (d / "00-HAM-DERS.json").write_text(json.dumps({"_id": "01M3RZCYF6S3M3NRZT99AFYSCM"}), encoding="utf-8")
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        self.assertEqual(DC.coz("a0GjG6td", KLASOR, self.m), (k, "kalkan"))

    def test_kimliksiz_yol(self):
        ders(self.m, KOK3 + ALT, "YENI", {"kareler-ocr.jsonl": "{}\n"})
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td", {"02-ALTYAZI-ASR-SES.txt": "x\n", "kareler-ocr.jsonl": "{}\n"})
        self.assertEqual(DC.yol_coz(KLASOR + "/02-ALTYAZI-ASR-SES.txt", self.m), (k / "02-ALTYAZI-ASR-SES.txt", "kalkan"))
        self.assertEqual(DC.yol_coz(KLASOR + "/kareler-ocr.jsonl", self.m)[1], "canli")   # canlıda varsa eski davranış
        self.assertEqual(DC.yol_coz(KLASOR + "/yok.txt", self.m)[1], None)

    def test_bicimsiz_klasor_hata(self):
        with self.assertRaises(DC.CozucuHata) as h:
            DC.coz("a0GjG6td", "ai-automation/AI Graph Engineering", self.m)
        self.assertEqual(h.exception.tur, "bicim")

    def test_alarm_yeni_surum(self):
        ders(self.m, KOK3 + ALT, "YENI", {"kareler-ocr.jsonl": json.dumps({"metin": "Log everything - every action auditable"}) + "\n",
                                          "02-ALTYAZI-ASR-whisper.vtt": "WEBVTT\n\n00:00.000 --> 00:01.000\nthe orchestrator, the maestro.\n"})
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        canli = self.m.joinpath(*(KOK3 + ALT))
        self.assertEqual(DC.yeni_surum("kareler-ocr.jsonl", "Log everything - every action auditable", canli)[0], "var")
        self.assertEqual(DC.yeni_surum("02-ALTYAZI-ASR-SES.txt", "the orchestrator the maestro", canli)[0],
                         "var (yalnız noktalama düzlemeli)")
        self.assertEqual(DC.yeni_surum("02-ALTYAZI-ASR-SES.txt", "hiç söylenmemiş cümle", canli)[0], "yok")
        (canli / "kareler-ocr.jsonl").unlink()
        d, ne = DC.yeni_surum("kareler-ocr.jsonl", "Log everything", canli)
        self.assertEqual(d, "████")
        self.assertIn("henüz yazıya dökülmedi", ne)
        self.assertTrue(k.is_dir())

    def test_alarm_depo_kayitlari(self):
        depo = self.t / "depo"
        (depo / "tools/kur/pilot-panel").mkdir(parents=True)
        (depo / "tools/kur/cevap-dayanak.json").write_text(json.dumps({"kimlikler": {
            "a0GjG6td": {"tam_kimlik": "a0GjG6td", "klasor": KLASOR, "alinti": [{"dosya": "kareler-ocr.jsonl", "metin": "Log everything"}]},
            "zzzzzzzz": {"tam_kimlik": "zzzzzzzz", "klasor": KLASOR, "alinti": [{"dosya": "x.txt", "metin": "y"}]}}}), encoding="utf-8")
        (depo / "tools/kur/pilot-panel/cipler.json").write_text(json.dumps({"soz": {
            "a0GjG6td|5": {"cumle": "Log everything", "yol": KLASOR + "/kareler-ocr.jsonl"}}}), encoding="utf-8")
        ders(self.m, KOK3 + ALT, "YENI")
        ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td", {"kareler-ocr.jsonl": json.dumps({"metin": "Log everything"}) + "\n"})
        r = DC.alarm(depo, self.m)
        self.assertEqual([(s["kayit"], s["yeni_surum"]) for s in r["kalkan"]],
                         [("cevap-dayanak.json", "████"), ("pilot-panel/cipler.json", "████")])
        self.assertEqual([h["kimlik"] for h in r["hata"]], ["zzzzzzzz"])
        self.assertEqual(r["canli"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=1)
