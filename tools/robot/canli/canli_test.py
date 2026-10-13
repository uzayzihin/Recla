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


def _satir(tur, ts_ms, icerik, stop_reason=None, **ek):
    d = {"type": tur, "timestamp": _ts(ts_ms),
         "message": {"role": tur, "content": icerik}, "sessionId": "oturum-1"}
    if stop_reason:
        d["message"]["stop_reason"] = stop_reason
    d.update(ek)
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))     # Claude Code dökümü sıkışık JSON yazar


def _cagri(ts_ms, i, ad="Bash", girdi=None, hata=False, cikti="tamam"):
    girdi = girdi or {"command": "grep -rn parola %s && echo %s" % (YOL, SIR), "description": "%s için" % EPOSTA}
    return [_satir("assistant", ts_ms, [{"type": "tool_use", "id": "toolu_%d" % i, "name": ad, "input": girdi}]),
            _satir("user", ts_ms + 40, [{"type": "tool_result", "tool_use_id": "toolu_%d" % i, "is_error": hata, "content": cikti}])]


DUSUNME = {"type": "thinking", "thinking": "", "signature": "imza"}


def _yanit(ts_ms, blok, stop_reason=None, kimlik="msg_1"):
    """Asistan dökümünün yanıt kaydı, gerçek biçimiyle (30 Eyl 17:5x, 227 asistan dökümü · 6.127 yanıt kaydı): her içerik bloğu AYRI
    kayıt, aynı message.id; model yanıtı bitirmeden yazılan düşünme (2.410; 2.409'unun ardı aynı yanıtın devamı) · ara metin (165) ·
    araç çağrısı kaydında stop_reason alanı VAR ama null. Yanıtı bitiren kayıt stop_sequence (181) ya da end_turn (22) taşır."""
    return json.dumps({"type": "assistant", "timestamp": _ts(ts_ms), "isSidechain": True, "sessionId": "oturum-1",
                       "message": {"id": kimlik, "type": "message", "role": "assistant", "content": [blok],
                                   "stop_reason": stop_reason, "stop_sequence": None}}, ensure_ascii=False, separators=(",", ":"))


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
        # 13 Eki (fix/ci-hermetik): saat sınamanın elinde. Önce gerçek saatti: yük altında iki tik arası 1 sn'yi aşınca (yük 170'te
        # 31 sn) "ikinci nabız" gidiyor ve test kırmızı oluyordu (robot-canli oynaklığı). Gozcu(saat=…) zaten enjekte edilebilir.
        g = self.gozcu()
        saat = [self.simdi]
        g.saat = lambda: saat[0]
        g.tik()
        self.kk.dokum_ekle(_cagri(self.simdi + 100, 5))
        saat[0] = self.simdi + g.butce.aralik_ms - 1
        self.assertIsNone(g.tik(), "1 sn dolmadan ikinci nabız gitmemeli")
        saat[0] = self.simdi + g.butce.aralik_ms
        self.assertIsNotNone(g.tik(), "aralık dolunca bekleyen olayla nabız gitmeli (kapı hep kapalı değil)")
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

    def test_disk_hatasi_sessiz_kalmaz(self):
        # 6 Eki: 1 Eki onarımı çökmeyi önledi ama hata 'pass' ile yutuluyordu → günlükte iz 0, kaç kez/ne zaman ölçülemez
        import contextlib
        import io
        import re
        saat = [self.simdi]
        g = GZ.Gozcu(GZ.BellekTasima(), k=self.kk.k, kuyruk=self.kuyruk, butce=GZ.Butce(sinir=10 ** 6, yol=self.kk.tmp / "butce.json"),
                     surec_olc=lambda: collections.Counter({KT.PROJE: 1}), saat=lambda: saat[0])
        g.tik()
        defter, asil = self.kk.k.defter, pathlib.Path.glob

        def bozuk(yol, desen):
            if pathlib.Path(yol) == defter:
                raise InterruptedError(4, "Interrupted system call", str(yol))
            return asil(yol, desen)
        hata = io.StringIO()
        pathlib.Path.glob = bozuk
        try:
            with contextlib.redirect_stderr(hata):
                for adim in (GZ.BUGUN_MS, GZ.BUGUN_MS // 2, GZ.BUGUN_MS // 2):   # 2. hata aynı dakikada, 3. dakika dolunca
                    saat[0] += adim
                    g.son_bugun = 0
                    self.assertIsNotNone(g.tik(), "disk hatasında nabız yine gitmeli")
        finally:
            pathlib.Path.glob = asil
        satir = [s for s in hata.getvalue().splitlines() if "disk hatası" in s]
        self.assertEqual(len(satir), 2, "KIRMIZI: disk hatası günlükte iz bırakmadı ya da her turda yazıp günlüğü doldurdu: %r" % satir)
        for s in satir:
            self.assertRegex(s, r"^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d disk hatası", "satır zaman damgalı olmalı")
            self.assertIn("InterruptedError", s)
        self.assertIn("2 kez", satir[1], "seyreltilen hatalar sayılmalı (arada kaç kez oldu)")
        self.assertNotIn(SIR, hata.getvalue())

    def test_cokus_saati_gunlukte(self):
        # 6 Eki: günlükte yalnız başlangıç damgası vardı → çöküş saati ve kesinti süresi ölçülemedi
        import contextlib
        import io

        class Coken:
            def __init__(self, tasima):
                pass

            def tik(self):
                raise RuntimeError("beklenmedik")
        asil, GZ.Gozcu = GZ.Gozcu, Coken
        hata = io.StringIO()
        try:
            with contextlib.redirect_stderr(hata), self.assertRaises(RuntimeError):
                GZ.main(["--kuru", "--sure", "1"])
        finally:
            GZ.Gozcu = asil
        self.assertRegex(hata.getvalue(), r"(?m)^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d canlı gözcü durdu: RuntimeError",
                         "KIRMIZI: çöküş saati günlüğe basılmadı")


INSAN = {"origin": {"kind": "human"}}
GORSEL = {"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "AAAA"}}
NOT = "<system-reminder>\nThe user sent a new message while you were working.\n</system-reminder>"
# 30 Eyl 07:22 ölçülen türlerin sahte eşi (fiş 20260930-0804 O2): her satır TEK sınıfa girer; beklenen sınıf satırın yanında
# (bağımsız sayım: sınıflandırıcıyı değil bu elle etiketlenmiş listeyi sayar).
ORNEK_MESAJ = (
    ("yazilan_mesaj", "merhaba, devam et", INSAN),
    ("yazilan_mesaj", "<!-- reply -->\n> x\n\ntamam", INSAN),
    ("yazilan_mesaj", [{"type": "text", "text": NOT}, {"type": "text", "text": "sistem notu önekli ama insan yazdı"}], INSAN),
    ("yazilan_mesaj", [GORSEL, {"type": "text", "text": "görselle birlikte yazı"}], INSAN),
    ("yazilan_mesaj", "<command-name>/clear</command-name>", INSAN),
    ("yazilan_mesaj", "<command-message>docs is running…</command-message>\n<command-name>/docs</command-name>", INSAN),
    ("yazilan_mesaj", '<pasted_content id="x">yapıştırılan</pasted_content>\n\nbunu uygula', INSAN),
    ("cip_tiklama", "Fişi uygula: /a/b.md", INSAN),
    ("run_dugmesi", [{"type": "text", "text": NOT}, {"type": "text", "text": "<bash-input>ls</bash-input>"}], INSAN),
    ("run_dugmesi", "<bash-input>ls</bash-input>", INSAN),
    ("yalniz_gorsel", [GORSEL, GORSEL], INSAN),
    ("yalniz_gorsel", [GORSEL, {"type": "text", "text": NOT}], INSAN),
    ("komut_kaydi", "<command-name>/model</command-name>\n<command-message>model</command-message>", {}),   # şefin set_session_model'i
    ("diger_kayit", "<local-command-stdout>Set model</local-command-stdout>", {}),
    ("diger_kayit", "<local-command-caveat>Caveat</local-command-caveat>", {"isMeta": True}),
    ("baglam_ozeti", "This session is being continued from a previous conversation", {"isCompactSummary": True}),
    ("oturumlar_arasi", "şeften ileti", {"isMeta": True, "origin": {"kind": "peer", "from": "x"}}),
    ("gorev_bildirimi", "<task-notification>bitti</task-notification>", {"origin": {"kind": "task-notification"}}),
    ("kesme", [{"type": "text", "text": "[Request interrupted by user]"}], {}),
    ("diger_kayit", "gizli", {"isMeta": True}),
    ("diger_kayit", "gevşek biçim, kökeni yok", {}),
)


class D_Bugun(unittest.TestCase):
    def test_bugun_sayaclari(self):
        kk = Kok()
        try:
            s = int(time.time() * 1000) - 5000
            kk.dokum_ekle([_satir("user", s, icerik, **ek) for _, icerik, ek in ORNEK_MESAJ]
                          + _cagri(s, 1, girdi={"command": "python3 Robotlar/motor/fis_denetle.py f.md"}, hata=True, cikti="Exit code 5")
                          + _cagri(s, 2, ad="PushNotification", girdi={"message": "x"}))
            bg = KO.bugun(kk.k)
            b = bg["sayim"]
            bagimsiz = collections.Counter(sinif for sinif, _, _ in ORNEK_MESAJ)
            self.assertEqual({x: b[x] for x in KO.MESAJ_SINIF}, {x: bagimsiz.get(x, 0) for x in KO.MESAJ_SINIF},
                             "mesaj sınıfları bağımsız (elle etiketli) sayımla eşit olmalı")
            self.assertEqual(b["yazilan_mesaj"], 7, "KIRMIZI: insan mesajı sayısı ≠ 7 (şefin /model kaydı, bağlam özeti, yalnız görsel "
                                                     "ya da oturumlar arası ileti sayıldı; ya da sistem notu önekli insan mesajı kaçtı)")
            self.assertEqual((b["fis_denetimi"], b["fis_ret"], b["bildirim"], b["arac_cagrisi"]), (1, 1, 1, 2))
            self.assertEqual((bg["tanim"], len(bg["gun"])), (KO.TANIM, 10))
            kk.dokum_ekle([json.dumps({"type": "user", "timestamp": _ts(s), "origin": {"kind": "human"}, "message": {"content": "gevşek"}})],
                          ad="gevsek.jsonl")
            self.assertEqual(KO.bugun(kk.k)["sayim"]["yazilan_mesaj"], 8, "gevşek JSON biçimi de sayılmalı")
        finally:
            kk.sil()

    def test_eski_kural_kirmizi(self):
        """KIRMIZI örnek: origin'e bakmayan eski kural (origin/main kosan.py:232-244) bu örnekte 5 değil başka sayı verir."""
        def eski(d):
            c = (d.get("message") or {}).get("content")
            if d.get("isMeta"):
                return False
            if isinstance(c, list):
                c = " ".join(x.get("text", "") for x in c if isinstance(x, dict) and x.get("type") == "text")
            s = c.lstrip()
            return not s.startswith(("Fişi uygula", "[Request interrupted")) and (not s.startswith("<") or s.startswith(("<!-- reply", "<command-name")))
        satirlar = [json.loads(_satir("user", 0, icerik, **ek)) for _, icerik, ek in ORNEK_MESAJ]
        self.assertNotEqual(sum(1 for d in satirlar if eski(d)), 7, "eski kural bu örnekte doğru sayıyorsa örnek kırmızıyı ölçmüyor")
        self.assertEqual(sum(1 for d in satirlar if KO.mesaj_sinifi(d) == "yazilan_mesaj"), 7)


class E_Kosan(unittest.TestCase):
    """Tek tanım (fiş 20260930-0804 O3): turu açık + son 300 sn'de kendisi ya da turu açık asistanı yazmış + süreç var."""
    def setUp(self):
        self.kk = Kok()
        self.simdi = int(time.time() * 1000)

    def tearDown(self):
        self.kk.sil()

    def anlik(self):
        return KO.anlik(self.kk.k, self.simdi, collections.Counter({KT.PROJE: 6}), {})

    def test_turu_kapanan_kosmuyor(self):
        """KIRMIZI örnek: 30 Eyl 13:26 şef turunu 13:24:05'te kapatmıştı, eski kural 142 sn yaşla 'koşan' saydı."""
        self.kk.dokum_ekle([_satir("user", self.simdi - 30000, "Recla Move"),
                            _satir("assistant", self.simdi - 20000, [{"type": "text", "text": "bitti"}], stop_reason="end_turn")],
                           ad="kapali.jsonl")
        self.kk.dokum_ekle([_satir("user", self.simdi - 30000, "Recla Move"), _satir("user", self.simdi - 10000,
                            [{"type": "text", "text": "[Request interrupted by user]"}])], ad="kesik.jsonl")
        a = self.anlik()
        self.assertEqual(sum(v for t, v in a["sayim"].items() if t != "onay"), 0, "KIRMIZI: turu kapanmış oturum koşan sayıldı")
        self.assertEqual(a["bosta"], 6)

    def test_asistanini_bekleyen_kosuyor(self):
        """Üst oturum 400 sn yazmadı (asistanını bekliyor), asistanı 20 sn önce yazdı: ikisi de koşuyor (eski kural ikisini de saymıyordu)."""
        y = self.kk.dokum_ekle([_satir("user", self.simdi - 500000, "Recla Move"),
                                _satir("assistant", self.simdi - 400000, [{"type": "tool_use", "id": "a1", "name": "Agent", "input": {}}],
                                       stop_reason="tool_use")], ad="bekleyen.jsonl")
        alt = y.with_suffix("") / "subagents"
        alt.mkdir(parents=True)
        (alt / "agent-1.jsonl").write_text("\n".join(_cagri(self.simdi - 30000, 3)[:1] + [
            _satir("user", self.simdi - 20000, [{"type": "tool_result", "tool_use_id": "toolu_3", "content": "x"}])]) + "\n")
        (alt / "agent-2.jsonl").write_text(_satir("assistant", self.simdi - 10000, [{"type": "text", "text": "son"}],
                                                  stop_reason="end_turn") + "\n")                  # bitmiş asistan: koşmuyor
        a = self.anlik()
        self.assertEqual((a["sayim"]["lider"], a["sayim"]["alt_ajan"]), (1, 1), "KIRMIZI: asistanını bekleyen üst oturum ya da asistanı düştü")
        self.assertTrue(all(x["son_sn"] < KO.KOSAN_SN for x in a["liste"] if x["tur"] != "onay"), "0091: koşan satırı < 300 sn")

    def test_turu_kapali_ama_is_akisi_kosan_oturum_kosuyor(self):
        """30 Eyl 14:27 ölçümü: şef turunu 12 sa önce kapatmış, iş akışı ajanı 49 sn önce yazmış; ListAgents 'meşgul'. Oturum da koşuyor."""
        y = self.kk.dokum_ekle([_satir("user", self.simdi - 50000000, "Recla Move"),
                                _satir("assistant", self.simdi - 40000000, [{"type": "text", "text": "iş akışı başladı"}],
                                       stop_reason="end_turn")], ad="sef.jsonl")
        wf = y.with_suffix("") / "subagents" / "workflows" / "wf_1"
        wf.mkdir(parents=True)
        (wf / "agent-a.jsonl").write_text("\n".join(_cagri(self.simdi - 60000, 4)[:1]) + "\n")
        a = self.anlik()
        self.assertEqual((a["sayim"]["lider"], a["sayim"]["is_akisi"]), (1, 1), "KIRMIZI: iş akışı koşan oturum boşta sayıldı")

    def test_uzun_arac_yazmayan_olculmez(self):
        """300 sn'den uzun, yazmayan tek araç çağrısı koşan sayılmaz (sayfada ████ + sebep)."""
        self.kk.dokum_ekle([_satir("user", self.simdi - 700000, "Recla Move"),
                            _satir("assistant", self.simdi - 600000, [{"type": "tool_use", "id": "b1", "name": "Bash", "input": {}}])],
                           ad="uzun.jsonl")
        self.assertEqual(self.anlik()["sayim"]["lider"], 0)

    def _sef_ve_ajan(self):
        """Şef turunu 12 sa önce kapatmış; iş akışı ajanının (boş) döküm yolu döner."""
        y = self.kk.dokum_ekle([_satir("user", self.simdi - 50000000, "Recla Move"),
                                _satir("assistant", self.simdi - 40000000, [{"type": "text", "text": "iş akışı başladı"}],
                                       stop_reason="end_turn")], ad="sef.jsonl")
        wf = y.with_suffix("") / "subagents" / "workflows" / "wf_1"
        wf.mkdir(parents=True)
        return wf / "agent-a.jsonl"

    def _uclu(self):
        a = self.anlik()
        return a["sayim"]["lider"], a["sayim"]["is_akisi"], a["bosta"]

    def test_dusunen_asistan_kosuyor(self):
        """KIRMIZI örnek (denetçi K1, 30 Eyl 17:35 · kayit/20260930-sef-denetci-pr124/rapor.md:28-36): asistan dökümü düşünme ve ara
        metin kaydını stop_reason OLMADAN yazar, model aynı yanıtı (aynı message.id) sürdürür. Eski kural (araç çağrısı var ya da
        stop_reason == tool_use) bu kaydı turu kapatan yanıt sandı: şef + iş akışı ajanı 1 · 1 · boşta 5 → 0 · 0 · boşta 6."""
        ajan = self._sef_ve_ajan()
        adimlar = (
            ("araç çağrısı ve sonucu", _cagri(self.simdi - 60000, 4)),
            ("düşünme kaydı, stop_reason yok", [_yanit(self.simdi - 50000, DUSUNME)]),
            ("ara metin kaydı, stop_reason yok", [_yanit(self.simdi - 45000, {"type": "text", "text": "ara not"})]),
            ("aynı yanıtın araç çağrısı kaydı", [_yanit(self.simdi - 40000, {"type": "tool_use", "id": "toolu_5", "name": "Bash",
                                                                          "input": {}})]),
        )
        for ad, satirlar in adimlar:
            with open(ajan, "a", encoding="utf-8") as f:
                f.write("\n".join(satirlar) + "\n")
            self.assertEqual(self._uclu(), (1, 1, 5), "KIRMIZI: iş akışı ajanı yanıtını sürdürürken koşan sayılmadı (son kayıt: %s)" % ad)

    def test_dusunen_oturum_kosuyor(self):
        """Aynı kural üst oturumda: son kaydı stop_reason'sız düşünme olan oturum koşuyor; yanıt end_turn ile bitince koşmuyor."""
        y = self.kk.dokum_ekle([_satir("user", self.simdi - 9000, "Recla Move"), _yanit(self.simdi - 5000, DUSUNME)], ad="dusunen.jsonl")
        self.assertEqual(self.anlik()["sayim"]["lider"], 1, "KIRMIZI: düşünen oturum (stop_reason yok) turu kapalı okundu")
        with open(y, "a", encoding="utf-8") as f:
            f.write(_yanit(self.simdi - 1000, {"type": "text", "text": "bitti"}, "end_turn") + "\n")
        self.assertEqual((self.anlik()["sayim"]["lider"], self.anlik()["bosta"]), (0, 6), "KIRMIZI: turu end_turn ile kapanan oturum koşan sayıldı")

    def test_tur_yalniz_bitis_ya_da_kesmeyle_kapanir(self):
        """Turu kapatan kayıtlar: yanıtı bitiren end_turn · stop_sequence (düşünme kaydı bunu taşıyorsa o da: üst oturum dökümü
        yanıtın stop_reason'ını her bloğa yazar) · '[Request interrupted'. Aşırı düzeltmenin (her kayıt 'açık') kırmızısı."""
        ajan = self._sef_ve_ajan()
        t, metin = self.simdi - 50000, {"type": "text", "text": "son"}
        kapatan = (
            ("end_turn", [_yanit(t, DUSUNME), _yanit(t + 900, metin, "end_turn")]),
            ("stop_sequence", [_yanit(t, DUSUNME), _yanit(t + 900, metin, "stop_sequence")]),
            ("düşünme kaydında end_turn", [_yanit(t, DUSUNME, "end_turn")]),
            ("kesme", [_yanit(t, DUSUNME), _satir("user", t + 900, [{"type": "text", "text": "[Request interrupted by user]"}])]),
        )
        for ad, satirlar in kapatan:
            ajan.write_text("\n".join(_cagri(self.simdi - 60000, 4) + satirlar) + "\n", encoding="utf-8")
            self.assertEqual(self._uclu(), (0, 0, 6), "KIRMIZI: turu kapanan asistan koşan sayıldı (%s)" % ad)


if __name__ == "__main__":
    unittest.main(verbosity=1)
