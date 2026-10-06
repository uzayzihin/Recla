# -*- coding: utf-8 -*-
"""ders_cozucu sınaması: yapay Masters (mkdtemp) · kırmızı örnekler: taşınmış ders, iki aday, hiç yok, kimlik yalnız metinde,
adı değişen klasör, başka dala taşınan klasör, ağaçta iki aday, bayat/taze ders haritası (6 Eki) · yolsuz çözüm ve kimlikli
belirteç: modül öneki, yeniden adlandırma, iki aday, bozuk kimlik (7 Eki).
python3 tools/kur/ders_cozucu_test.py"""
import json, os, pathlib, sys, tempfile, unittest
from unittest import mock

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
        self.harita = self.t / "harita"
        self._env = os.environ.get("DERS_HARITA")
        os.environ["DERS_HARITA"] = str(self.harita)   # gerçek ders haritası sınamaya karışmaz
        DC._onbellek_temizle()

    def tearDown(self):
        DC._onbellek_temizle()   # geçici klasör silinmez (fiş SİLME kuralı); birkaç KB, işletim sistemi temizler
        if self._env is None:
            os.environ.pop("DERS_HARITA", None)
        else:
            os.environ["DERS_HARITA"] = self._env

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

    # ---- 6 Eki: bekçi klasörü yeniden adlandırdı (WebMCP: … → Web & Server MCPs: …, kimlik aynı) ----
    ESKI = KOK3 + ("5. Previous", "Weekly Workshop", "WebMCP: Making A Website")
    YENI = KOK3 + ("5. Previous", "Weekly Workshop", "Web & Server MCPs: Making A Website")

    def test_adi_degisen_klasor_kimlikle_bulunur(self):
        d = ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28", {"kareler-ocr.jsonl": "{}\n"})
        ders(self.m, KOK3 + ("5. Previous", "Weekly Workshop", "Web & Sever MCPs Part II"), "01M2BASKA0000000000000000")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))
        self.assertEqual(DC.coz_dosya("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI) + "/kareler-ocr.jsonl", self.m),
                         (d / "kareler-ocr.jsonl", "tasindi"))

    def test_baska_dala_tasinan_klasor_kimlikle_bulunur(self):
        d = ders(self.m, KOK3 + ("6. Archive", "Workshops 2025", "WebMCP"), "01M20FC3Q9H769T66W4MFJMA28")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))

    def test_tasinan_kunyesiz_mezar_tasi_metinle_bulunur(self):
        d = self.m.joinpath(*self.YENI)
        d.mkdir(parents=True)
        (d / "00-DERS.md").write_text("# MEZAR TAŞI\nönceki kimlik 01M20FC3Q9H769T66W4MFJMA28\n", encoding="utf-8")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))

    def test_agacta_iki_aday_hata(self):
        ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28")
        ders(self.m, KOK3 + ("6. Archive", "WebMCP"), "01M20FC3Q9H769T66W4MFJMA28")
        with self.assertRaisesRegex(DC.CozucuHata, "iki aday") as h:
            DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m)
        self.assertEqual(h.exception.tur, "iki")

    def test_agacta_yok_hata_baska_kampus_sayilmaz(self):
        ders(self.m, ("e-commerce", "Live-Captions&Screens", "Ecommerce", "x", "WebMCP"), "01M20FC3Q9H769T66W4MFJMA28")
        with self.assertRaisesRegex(DC.CozucuHata, "kampüs ağacında") as h:
            DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m)
        self.assertEqual(h.exception.tur, "yok")

    def test_canli_yolda_bulunan_ders_icin_agac_kopyasi_hata_degil(self):
        # ağaçta kopya klasörler var (6 Eki: 65 kimlik); kayıttaki yolda bulunan ders eski davranışla döner
        d = ders(self.m, self.ESKI, "01M20FC3Q9H769T66W4MFJMA28")
        ders(self.m, KOK3 + ("6. Archive", "WebMCP"), "01M20FC3Q9H769T66W4MFJMA28")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "canli"))

    def test_kalkan_once_gelir_tasinmis_adaya_bakilmaz(self):
        k = ders(self.m, KOK3 + (DC.KALKAN,) + self.ESKI[3:], "01M20FC3Q9H769T66W4MFJMA28")
        ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (k, "kalkan"))

    def _harita_yaz(self, yol):
        self.harita.mkdir(parents=True, exist_ok=True)
        (self.harita / "ai-automation.jsonl").write_text(json.dumps({"kimlik": "01M20FC3Q9H769T66W4MFJMA28", "yol": yol}) + "\n",
                                                         encoding="utf-8")

    def test_bayat_harita_agac_taramasina_duser(self):
        self._harita_yaz("/".join(self.ESKI))   # 6 Eki gerçek durum: harita 5 Eki 14:52, eski yolu yazıyor
        d = ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))

    def test_harita_baska_kampus_koku_aday_degil(self):
        b = ders(self.m, ("ai-automation", "Live-Captions&Screens", "Baska Kok", "WebMCP"), "01M20FC3Q9H769T66W4MFJMA28")
        self._harita_yaz(DC.goreli(b, self.m))
        d = ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28")
        self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))

    def test_taze_harita_once_okunur(self):
        d = ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28")
        self._harita_yaz("/".join(self.YENI))
        with mock.patch.object(DC, "_agac", side_effect=AssertionError("harita varken ağaç taranmamalı")):
            self.assertEqual(DC.coz("01M20FC3Q9H769T66W4MFJMA28", "/".join(self.ESKI), self.m), (d, "tasindi"))

    def test_alarm_ders_yeniden_adlandirildi(self):
        depo = self.t / "depo"
        (depo / "tools/kur/pilot-panel").mkdir(parents=True)
        (depo / "tools/kur/cevap-dayanak.json").write_text(json.dumps({"kimlikler": {}}), encoding="utf-8")
        (depo / "tools/kur/pilot-panel/cipler.json").write_text(json.dumps({"soz": {
            "01M20FC3Q9H769T66W4MFJMA28|o7068": {"cumle": "Expect prompt injection.", "yol": "/".join(self.ESKI) + "/kareler-ocr.jsonl"},
            "01M20FC3Q9H769T66W4MFJMA28|o9": {"cumle": "hiç geçmeyen", "yol": "/".join(self.ESKI) + "/kareler-ocr.jsonl"}}}),
            encoding="utf-8")
        ders(self.m, self.YENI, "01M20FC3Q9H769T66W4MFJMA28",
             {"kareler-ocr.jsonl": json.dumps({"metin": "Expect prompt injection. Page content"}) + "\n"})
        r = DC.alarm(depo, self.m)
        self.assertEqual([(s["eski"], s["yeni"], s["alinti_durumu"]) for s in r["yeniden_adlandirildi"]],
                         [("/".join(self.ESKI), "/".join(self.YENI), "var"), ("/".join(self.ESKI), "/".join(self.YENI), "yok")])
        self.assertEqual((r["canli"], r["kalkan"], r["hata"]), (0, [], []))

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


class Kimlikle(unittest.TestCase):
    """Olay 3 (7 Eki 00:14): bekçi modül klasörlerine '(0N) ' öneki ekledi. Yolsuz çözüm: kimlik + kampüs yeter."""
    ESKI = ("ai-automation", "Live-Captions&Screens", "AI Automation", "3. Selling The Future", "The Decision Call", "Commitment Engineering")
    YENI = ("ai-automation", "Live-Captions&Screens", "AI Automation", "(04) 3. Selling The Future", "(03) The Decision Call",
            "(12) Commitment Engineering")

    def setUp(self):
        self.t = pathlib.Path(tempfile.mkdtemp(prefix="ders-kimlikle-"))
        self.m = self.t / "Masters"
        DC._onbellek_temizle()

    def tearDown(self):
        DC._onbellek_temizle()

    def test_onekli_klasor_kimlikle_bulunur(self):
        d = ders(self.m, self.YENI, "UXM1QkBn", {"02-ALTYAZI.md": "x"})
        self.assertEqual(DC.kimlikle("UXM1QkBn", "ai-automation", self.m), (d, "kimlik"))

    def test_ad_degisince_belirtec_ayni(self):
        d = ders(self.m, self.ESKI, "UXM1QkBn", {"02-ALTYAZI.md": "x"})
        once = DC.ders_belirteci(d / "02-ALTYAZI.md", self.m)
        self.assertEqual(once, ("ai-automation", "UXM1QkBn", "02-ALTYAZI.md"))
        y = self.m.joinpath(*self.YENI)
        y.parent.mkdir(parents=True)
        os.rename(str(d), str(y))
        DC._onbellek_temizle()
        self.assertEqual(DC.ders_belirteci(y / "02-ALTYAZI.md", self.m), once)
        self.assertEqual(DC.kimlikle("UXM1QkBn", "ai-automation", self.m)[0], y)

    def test_kalkandaki_ders_kimlikle_bulunur(self):
        k = ders(self.m, KOK3 + (DC.KALKAN,) + ALT, "a0GjG6td")
        ders(self.m, KOK3 + ALT, "01M3RZCYF6S3M3NRZT99AFYSCM")
        self.assertEqual(DC.kimlikle("a0GjG6td", "ai-automation", self.m), (k, "kimlik"))

    def test_iki_aday_hata_belirtec_yok(self):
        d = ders(self.m, self.YENI, "UXM1QkBn", {"02-ALTYAZI.md": "x"})
        ders(self.m, self.ESKI, "UXM1QkBn")
        with self.assertRaisesRegex(DC.CozucuHata, "iki aday") as h:
            DC.kimlikle("UXM1QkBn", "ai-automation", self.m)
        self.assertEqual(h.exception.tur, "iki")
        self.assertIsNone(DC.ders_belirteci(d / "02-ALTYAZI.md", self.m))

    def test_kimlik_yok_ve_baska_kampus_sayilmaz(self):
        ders(self.m, ("strategic-marketing", "Live-Captions&Screens", "Strategic Marketing", "x", "Commitment Engineering"), "UXM1QkBn")
        with self.assertRaisesRegex(DC.CozucuHata, "ders yok") as h:
            DC.kimlikle("UXM1QkBn", "ai-automation", self.m)
        self.assertEqual(h.exception.tur, "yok")

    def test_kimlik_json_alaninda(self):
        d = self.m.joinpath(*self.YENI)
        d.mkdir(parents=True)
        (d / "00-DERS.md").write_text("# Commitment Engineering\n`UXM1QkBn`\n", encoding="utf-8")
        (d / "00-HAM-DERS.json").write_text(json.dumps({"_id": "UXM1QkBn"}), encoding="utf-8")
        self.assertEqual(DC.kimlikle("UXM1QkBn", "ai-automation", self.m)[0], d)
        self.assertEqual(DC.ders_belirteci(d / "00-DERS.md", self.m), ("ai-automation", "UXM1QkBn", "00-DERS.md"))
        # kimlik bozulursa (künye metninde anılsa da ham kimlik başka) bulunmaz
        (d / "00-HAM-DERS.json").write_text(json.dumps({"_id": "BOZUK000"}), encoding="utf-8")
        DC._onbellek_temizle()
        with self.assertRaisesRegex(DC.CozucuHata, "ders yok"):
            DC.kimlikle("UXM1QkBn", "ai-automation", self.m)

    def test_budanan_kopya_baska_derse_belirtec_vermez(self):
        # '_' ile başlayan klasör ağaçta budanır: oradaki kopya kimlikle asıl derse çözülür; kopyadaki dosya asıl dersin belirtecini ALAMAZ
        d = ders(self.m, self.YENI, "UXM1QkBn", {"02-ALTYAZI.md": "asil"})
        k = ders(self.m, KOK3 + ("_ARSIV", "Commitment Engineering"), "UXM1QkBn", {"02-ALTYAZI.md": "kopya"})
        self.assertEqual(DC.kimlikle("UXM1QkBn", "ai-automation", self.m)[0], d)
        self.assertIsNone(DC.ders_belirteci(k / "02-ALTYAZI.md", self.m))
        self.assertEqual(DC.ders_belirteci(d / "02-ALTYAZI.md", self.m), ("ai-automation", "UXM1QkBn", "02-ALTYAZI.md"))

    def test_ders_disi_ve_alt_klasor(self):
        d = ders(self.m, self.YENI, "UXM1QkBn")
        (d / "kareler").mkdir()
        (d / "kareler" / "v1-0001.jpg").write_text("x", encoding="utf-8")
        self.assertEqual(DC.ders_belirteci(d / "kareler" / "v1-0001.jpg", self.m), ("ai-automation", "UXM1QkBn", "kareler/v1-0001.jpg"))
        (self.m / "ai-automation" / "00-ARACLAR").mkdir(parents=True)
        (self.m / "ai-automation" / "00-ARACLAR" / "a.py").write_text("x", encoding="utf-8")
        self.assertIsNone(DC.ders_belirteci(self.m / "ai-automation" / "00-ARACLAR" / "a.py", self.m))
        self.assertIsNone(DC.ders_belirteci(self.t / "baska.md", self.m))


if __name__ == "__main__":
    unittest.main(verbosity=1)
