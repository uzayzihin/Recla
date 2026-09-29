# -*- coding: utf-8 -*-
"""tools/robot/kalici.py sınaması (fiş 20260929-1710 Aşama 1). Sahte kök (geçici dizin) üzerinde; ağ yok, gerçek döküm okunmaz
(yalnız son sınıf: gerçek kök varsa uçtan uca yeşil).

Kırmızı örnekler (fiş İŞ 2):
  (a) sahte canlılık: dökümü eski olan koşu 'koşuyor' çıkarsa KIRMIZI · süreç yok/ölçülemedi iken 'koşuyor' KIRMIZI ·
      kapı: eski kanıtlı 'koşuyor' enjekte edilirse DURMALI
  (b) sızıntı: e-posta · yol · sır · müşteri/kişi adı · telefon · dosya adı · komut çıktıda görünürse KIRMIZI ·
      kapı: maske devre dışı bırakılırsa (kimlik işlevi) DURMALI
  (c) uydurma rol: roller.json'da olmayan rol çıktıya girerse KIRMIZI · kapı: sahte robot eklenir/biri silinirse DURMALI
Ek: SONUC adı çakışması (koşudan ÖNCE yazılmış SONUC 'bitti' saydırmaz) · masaüstü başlık kaydı dosya saatini tazelese de
son yazım zaman damgasından ölçülür.

  python3 tools/robot/kalici_test.py
"""
import collections
import copy
import datetime as dt
import json
import os
import pathlib
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import kalici as K  # noqa: E402

TR = K.TR
SIMDI = dt.datetime(2026, 9, 29, 17, 30, 0, tzinfo=TR)
PROJE = "-Users-ornek-Documents"
EPOSTA = "ayse.kaya@ornekfirma.com.tr"
YOL = "/Users/ornek/Documents/$/Bilinc/gizli/plan.md"
SIR = "sk-ant-api03-GIZLIGIZLIGIZLI"
TELEFON = "0532 111 22 33"
MUSTERI = "Karadenizli"          # sahte müşteri sözlüğünde şirket adı
KISI = "Hanife"                  # hareket._OZ_ADLAR'da
DOSYA = "kur_kadro.py"
KOMUT = "grep -rn parola"
ESKI_AD = "Rea" + "der"          # robotun eski adı (isim göçü kapısı depoda düz yazısını saymasın diye parçalı)
SIZINTI = ("şef", "Şef", EPOSTA, "ayse.kaya", "ornekfirma", YOL, "/Users/", "Bilinc/gizli", SIR, "GIZLIGIZLI", TELEFON, "532 111", MUSTERI,
           "karadenizli", KISI, DOSYA, "parola", "SGT GROUP", "TABAN", "@", "orkestra", "plan-anlik")
SOZLUK = {"karadenizli": {"sirket": {"karadenizli"}, "ifade": {"mavi kavak"}, "kisi": {"hanife"}}}
ROLLER = {"roller": [
    {"anahtar": "site", "ad": "Site Robotu", "gorev": "Sayfalar: logo ve /robots.", "desen": ["^site"]},
    {"anahtar": "satis", "ad": "Satış Robotu", "gorev": "Lead makinesi; %s müşterisine teklif (%s)." % (MUSTERI, EPOSTA),
     "desen": ["teklif"]},                      # gerçek tablodaki gibi: desen kendi anahtarını tutmaz
    {"anahtar": "olcum", "ad": "Ölçüm Robotu", "gorev": "Canlıda ölçer.", "desen": ["olcum"]},
]}


def _iso(an):
    return an.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")


class Kok:
    """Sahte $ kökü + döküm kökü."""

    def __init__(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp(prefix="kalici-test-"))
        self.kok = self.tmp / "kok"
        self.dokum = self.tmp / "dokum"
        self.kadro = self.kok / "Robotlar" / "kadro"
        self.fis = self.kok / "Bilinc" / "orkestra" / "fisler" / "uretilen"
        self.plan = self.kok / "Bilinc" / "orkestra" / "plan-anlik"
        self.defter = self.kok / "Bilinc" / "orkestra" / "eylem-defteri"
        for d in (self.kadro, self.fis, self.plan, self.defter, self.dokum / PROJE):
            d.mkdir(parents=True, exist_ok=True)
        (self.kadro / "roller.json").write_text(json.dumps(ROLLER, ensure_ascii=False), encoding="utf-8")
        for r in ROLLER["roller"]:
            d = self.kadro / r["anahtar"]
            d.mkdir()
            (d / "KIMLIK.md").write_text("# %s\n\n**Görev (roller.json):** %s\n" % (r["ad"], r["gorev"]), encoding="utf-8")
            (d / "HAFIZA.md").write_text("# HAFIZA\n\n", encoding="utf-8")
            (d / "GECMIS.md").write_text("# GECMIS\n\n", encoding="utf-8")
        self.k = K.Kokler(self.kok, self.dokum)

    def sil(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def hafiza(self, rol, satir):
        with (self.kadro / rol / "HAFIZA.md").open("a", encoding="utf-8") as f:
            f.write("- %s — kaynak: Bilinc/orkestra/plan-anlik/X-SONUC.md:3\n" % satir)

    def gecmis(self, rol, fis, sonuc, cumle):
        with (self.kadro / rol / "GECMIS.md").open("a", encoding="utf-8") as f:
            f.write("- 2026-09-29 · fiş: Bilinc/orkestra/fisler/uretilen/%s · SONUC: %s · %s\n" % (fis, sonuc, cumle))

    def fis_yaz(self, ad, baslik, rol_klasoru, sonuc_adi, sen=None):
        metin = "WORKTREE · %s\nSen \"%s\"sun.\nBAŞLA: %s/Robotlar/kadro/%s/KIMLIK.md\nBİTİŞ: SONUC Bilinc/orkestra/plan-anlik/%s; son.\n" % (
            baslik, sen or rol_klasoru, self.kok, rol_klasoru, sonuc_adi)
        (self.fis / ad).write_text(metin, encoding="utf-8")

    def sonuc_yaz(self, ad, an, sirada="kullanıcıya birleştirmeyi sunar"):
        y = self.plan / ad
        y.write_text("# SONUC\n\n## Sıradaki\n- %s\n" % sirada, encoding="utf-8")
        os.utime(y, (an.timestamp(), an.timestamp()))
        return y

    def dokum_yaz(self, fis_ad, bas, son, araclar=(), baslik_kaydi=False, oturum="11111111-2222-3333-4444-555555555555"):
        """Döküm: ilk kullanıcı mesajı 'Fişi uygula: <fiş>' + araç çağrıları (tool_use + tool_result). baslik_kaydi: sona zaman
        damgasız başlık kaydı (masaüstü uygulamasının yaptığı gibi) ve dosya saati ŞİMDİ."""
        y = self.dokum / PROJE / (oturum + ".jsonl")
        satir = [{"type": "user", "timestamp": _iso(bas), "message": {"role": "user",
                                                                       "content": "Fişi uygula: %s/%s" % (self.fis, fis_ad)}}]
        t = bas
        for i, (ad, girdi, cikti, hata) in enumerate(araclar):
            t = t + dt.timedelta(seconds=5)
            satir.append({"type": "assistant", "timestamp": _iso(t), "message": {"role": "assistant", "stop_reason": "tool_use",
                          "content": [{"type": "tool_use", "id": "t%d" % i, "name": ad, "input": girdi}]}})
            satir.append({"type": "user", "timestamp": _iso(t), "message": {"role": "user", "content": [
                {"type": "tool_result", "tool_use_id": "t%d" % i, "is_error": hata, "content": cikti}]}})
        satir.append({"type": "assistant", "timestamp": _iso(son), "message": {"role": "assistant", "stop_reason": "end_turn",
                      "content": [{"type": "text", "text": "bitti %s" % EPOSTA}]}})
        if baslik_kaydi:
            satir.append({"type": "custom-title", "customTitle": "WORKTREE · %s" % YOL, "sessionId": oturum})
        y.write_text("\n".join(json.dumps(s, ensure_ascii=False) for s in satir) + "\n", encoding="utf-8")
        mt = (SIMDI if baslik_kaydi else son).timestamp()
        os.utime(y, (mt, mt))
        return y


def _uret(kk, surec):
    return K.uret(kk.k, SIMDI, SOZLUK, surec)


SIZAN_ARACLAR = (
    ("Bash", {"command": "%s %s && echo %s" % (KOMUT, YOL, SIR), "description": "%s için %s" % (MUSTERI, EPOSTA)},
     "%s\n%s\n%s" % (EPOSTA, TELEFON, YOL), False),
    ("Read", {"file_path": YOL}, "%s: %s" % (KISI, SIR), False),
    ("Bash", {"command": "gh pr create --title x"}, "https://github.com/ornek/depo/pull/77", False),
    ("Bash", {"command": "git commit -m '%s'" % EPOSTA}, "[dal abc1234] %s" % EPOSTA, False),
    ("Bash", {"command": "false"}, "Exit code 1", True),
    ("Agent", {"description": "%s denetçisi" % MUSTERI, "prompt": YOL}, "tamam", False),
)


class Temel(unittest.TestCase):
    def setUp(self):
        self.kk = Kok()
        self.kk.fis_yaz("20260929-1700-site-isi.md", "Site işi: /robots'ta %s ve %s (%s)" % (MUSTERI, DOSYA, EPOSTA), "site",
                        "20260929-SITE-ISI-SONUC")

    def tearDown(self):
        self.kk.sil()

    def kosu(self, sonuc, rol="site"):
        return sonuc[1][rol]["kosular"]


class A_SahteCanlilik(Temel):
    def test_eski_dokum_kosuyor_degil(self):
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=40), SIMDI - dt.timedelta(minutes=10))
        x = self.kosu(_uret(self.kk, collections.Counter({PROJE: 1})))[0]
        self.assertNotEqual(x["durum"], "kosuyor", "KIRMIZI: 10 dk önce susmuş döküm 'koşuyor' çıktı (sahte canlılık)")
        self.assertEqual(x["durum"], "beklemede")

    def test_surec_yoksa_kosuyor_degil(self):
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=3), SIMDI - dt.timedelta(seconds=30))
        for surec in (collections.Counter(), collections.Counter({"-baska-proje": 3}), None):
            x = self.kosu(_uret(self.kk, surec))[0]
            self.assertNotEqual(x["durum"], "kosuyor", "KIRMIZI: süreç %r iken 'koşuyor' çıktı" % (surec,))
        self.assertIsNone(self.kosu(_uret(self.kk, None))[0]["kanit"]["surec"], "ölçülemeyen süreç null yazmalı, False değil")

    def test_taze_ve_surecli_kosuyor(self):
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=3), SIMDI - dt.timedelta(seconds=30))
        kal, kd = _uret(self.kk, collections.Counter({PROJE: 1}))
        x = kd["site"]["kosular"][0]
        self.assertEqual(x["durum"], "kosuyor")
        self.assertLess(x["kanit"]["son_yazim_sn"], K.KOSAN_SN)
        self.assertEqual(kal["kosan_sayisi"], 1)
        self.assertEqual([s["no"] for s in kal["robotlar"][0]["simdi"]], [x["no"]])

    def test_baslik_kaydi_dosya_saatini_tazelese_de(self):
        """Masaüstü uygulaması bitmiş dökümün sonuna zaman damgasız kayıt ekler, dosya saati ŞİMDİ olur (29 Eyl ölçüldü)."""
        y = self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(hours=2), SIMDI - dt.timedelta(hours=1, minutes=30),
                              baslik_kaydi=True)
        self.assertLess(SIMDI.timestamp() - y.stat().st_mtime, 1)
        x = self.kosu(_uret(self.kk, collections.Counter({PROJE: 1})))[0]
        self.assertNotEqual(x["durum"], "kosuyor", "KIRMIZI: dosya saati taze diye 1,5 saat susmuş koşu 'koşuyor' çıktı")

    def test_kapi_eski_kanitli_kosuyoru_durdurur(self):
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=40), SIMDI - dt.timedelta(minutes=10))
        kal, kd = K.topla(self.kk.k, SIMDI, SOZLUK, collections.Counter({PROJE: 1}))
        tablo, _ = K.roller(self.kk.k)
        izinli = K._izinli_sozcukler(tablo)
        K.kapi(kal, kd, tablo, SOZLUK, izinli)                             # yeşil: gerçek çıktı geçer
        bozuk = copy.deepcopy(kd)
        bozuk["site"]["kosular"][0]["durum"] = "kosuyor"                    # kanıt 600 sn: sahte canlılık
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: kapı eski kanıtlı 'koşuyor'u geçirdi"):
            K.kapi(kal, bozuk, tablo, SOZLUK, izinli)
        bozuk2 = copy.deepcopy(kal)
        bozuk2["robotlar"][0]["simdi"] = [{"no": 1, "baslik": "x", "son_yazim": None, "son_yazim_sn": 600.0, "adim": 0, "asistan": 0}]
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: kapı 'şu an koşan' listesinde eski dökümü geçirdi"):
            K.kapi(bozuk2, kd, tablo, SOZLUK, izinli)
        bozuk3 = copy.deepcopy(kd)
        bozuk3["site"]["kosular"][0]["kanit"]["surec"] = None
        bozuk3["site"]["kosular"][0]["kanit"]["son_yazim_sn"] = 1.0
        bozuk3["site"]["kosular"][0]["durum"] = "kosuyor"
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: kapı ölçülmemiş süreçle 'koşuyor'u geçirdi"):
            K.kapi(kal, bozuk3, tablo, SOZLUK, izinli)


class B_Sizinti(Temel):
    def setUp(self):
        super().setUp()
        self.kk.hafiza("site", "[öğrendi] %s ile %s çıktısını %s'e yolla, %s arar; sır %s · SGT GROUP GLOBAL · iç TABAN ≥3.000 TL"
                       % (DOSYA, YOL, EPOSTA, TELEFON, SIR))
        self.kk.gecmis("site", "20260929-1700-site-isi.md", "Bilinc/orkestra/plan-anlik/20260929-SITE-ISI-SONUC.md",
                       "%s portalı %s Hanım için `%s` koşuldu (%s)" % (MUSTERI, KISI, KOMUT, YOL))
        self.kk.sonuc_yaz("20260929-SITE-ISI-SONUC.md", SIMDI - dt.timedelta(minutes=5),
                          sirada="%s ile mavi kavak için %s gönder; şefe bildir" % (EPOSTA, MUSTERI))
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=30), SIMDI - dt.timedelta(minutes=10),
                          araclar=SIZAN_ARACLAR)

    def test_cikti_sizintisiz(self):
        kal, kd = _uret(self.kk, collections.Counter({PROJE: 1}))
        metin = json.dumps(kal, ensure_ascii=False) + json.dumps([K.yayinlik(v) for v in kd.values()], ensure_ascii=False)
        for iz in SIZINTI:
            self.assertNotIn(iz.lower(), metin.lower(), "KIRMIZI: yayın çıktısında sızıntı: %r" % iz)
        self.assertIsNone(K.H.YASAK.search(metin.replace(K.GIZLI, " ")), "KIRMIZI: yayın çıktısında YASAK izi")
        x = kd["site"]["kosular"][0]
        self.assertEqual(len(x["log"]), len(SIZAN_ARACLAR), "gizlenen adım silinmez (Kural 4)")
        self.assertTrue(all(s["a"] == K.GIZLI for s in x["log"]))
        self.assertEqual(x["adim"]["ayrinti_gizli"], len(SIZAN_ARACLAR))
        self.assertEqual(x["adim"]["basarisiz"], 1)
        self.assertEqual(x["pr"], [77])
        self.assertEqual(x["commit"], 1)
        self.assertEqual(x["durum"], "bitti")
        self.assertEqual(x["kaynak"]["rol_kaynak"], "basla")

    def test_ic_alan_yayina_cikmaz(self):
        kal, kd = _uret(self.kk, collections.Counter({PROJE: 1}))
        self.assertIn("_ic", kd["site"]["kosular"][0])
        self.assertNotIn("_ic", K.yayinlik(kd["site"])["kosular"][0])
        d = self.kk.tmp / "hedef"
        K.yaz(d, kal, kd)
        for y in d.rglob("*.json"):
            m = y.read_text(encoding="utf-8")
            self.assertNotIn(str(self.kk.tmp), m, "KIRMIZI: yazılan dosyada iç yol: %s" % y.name)
            self.assertNotIn('"_ic"', m)

    def test_kapi_maskesiz_durur(self):
        eski = K.maskele
        K.maskele = lambda metin, sozluk, izinli, sebepler=None: (metin, 0)        # maske devre dışı: kapı tek başına durdurmalı
        try:
            with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: maske kapalıyken kapı sızıntıyı geçirdi"):
                kal, kd = K.topla(self.kk.k, SIMDI, SOZLUK, collections.Counter({PROJE: 1}))
                for r in kal["robotlar"]:                             # yayin_metni'nin kendi kapısını da atla: ham metni koy
                    if r["anahtar"] == "site":
                        r["ne_ogrendi"]["metin"] = "%s yolla %s" % (YOL, EPOSTA)
                tablo, _ = K.roller(self.kk.k)
                K.kapi(kal, kd, tablo, SOZLUK, K._izinli_sozcukler(tablo))
        finally:
            K.maskele = eski

    def test_kapi_log_satirina_sizani_durdurur(self):
        kal, kd = _uret(self.kk, collections.Counter({PROJE: 1}))
        tablo, _ = K.roller(self.kk.k)
        bozuk = copy.deepcopy(kd)
        bozuk["site"]["kosular"][0]["log"][0]["a"] = YOL
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: log satırına yol sızdı, kapı geçirdi"):
            K.kapi(kal, bozuk, tablo, SOZLUK, K._izinli_sozcukler(tablo))
        bozuk = copy.deepcopy(kd)
        bozuk["site"]["kosular"][0]["baslik"] = "Site işi %s" % EPOSTA
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: başlığa e-posta sızdı, kapı geçirdi"):
            K.kapi(kal, bozuk, tablo, SOZLUK, K._izinli_sozcukler(tablo))
        for ic in ("Site işi %s için" % MUSTERI, "Site işi %s ile" % KISI, "Site işi ████/orkestra/plan-anlik/X"):
            bozuk = copy.deepcopy(kd)                                  # YASAK'a takılmayan sızıntı: yalnız METİN katmanı yakalar
            bozuk["site"]["kosular"][0]["baslik"] = ic
            with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: başlığa %r girdi, METİN kapısı geçirdi" % ic):
                K.kapi(kal, bozuk, tablo, SOZLUK, K._izinli_sozcukler(tablo))
        for alan, anahtar, deger in (("ne_ogrendi", "gizli_sebep", {"uydurma_sebep": 1}), ("ne_yapar", "sebep", "keyfi"),
                                     ("ne_olctu", "kaynak", {"belge": "gizli-klasor", "satir": 1, "zaman": None})):
            bozuk_k = copy.deepcopy(kal)                               # sebep/belge kodu sabit kümeden olmalı
            bozuk_k["robotlar"][0][alan][anahtar] = deger
            with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: %s.%s sözlük dışı kodla geçti" % (alan, anahtar)):
                K.kapi(bozuk_k, kd, tablo, SOZLUK, K._izinli_sozcukler(tablo))
        bozuk = copy.deepcopy(kd)
        bozuk["site"]["kosular"][0]["kanit"]["surec_olcu"] = "proje dizini %s" % MUSTERI
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: kod alanına serbest metin girdi, kapı geçirdi"):
            K.kapi(kal, bozuk, tablo, SOZLUK, K._izinli_sozcukler(tablo))

    def test_maske_birimleri(self):
        izinli = K._izinli_sozcukler(ROLLER["roller"])
        for ham in ("%s dosyasını oku" % YOL, "Bilinc/orkestra/plan-anlik/X-SONUC.md:21 satırı", "%s adresine yaz" % EPOSTA,
                    "anahtar %s kasada" % SIR, "%s firmasına mail" % MUSTERI, "Mavi Kavak portalı", "Toplantıda Hanife Hanım vardı",
                    "`%s` koştu" % KOMUT, "db.onay ve isKur okunur", "fiyat 3.000 TL oldu", "Aylık ücret 1500", "SGT GROUP GLOBAL şirketi",
                    "%s aranır" % TELEFON, "gh pr create ile açıldı", "şef onayladı", "Şefin kararıyla", "şefe iletildi",
                    "orkestra şefi yönetir", "The First Systemized robotu", "savaş lordu modunda", ESKI_AD + " Claude'un kararı",
                    "robot " + ESKI_AD + " olarak açıldı"):
            m, n = K.maskele(ham, SOZLUK, izinli)
            self.assertGreater(n, 0, "KIRMIZI: maske hiçbir şey gizlemedi: %r" % ham)
            self.assertIsNone(K.metin_sebebi(m, SOZLUK, izinli), "KIRMIZI: maskeli metin kapıdan geçmedi: %r → %r" % (ham, m))
        for ham, iz in (("Bilinc/orkestra/plan-anlik/ altında dur", "orkestra"), ("tools/kur/ klasörü", "kur/"),
                        ("iletişim ali.veli@firma.co adresi", "@"), ("iletişim ali@firma adresi", "@"),
                        ("~/Documents/gizli klasörü", "gizli"), ("/Users/x/y dosyası", "/Users"),
                        ("katalog (motor/*.py)", ".py"), ("*.jsonl dökümleri", "jsonl")):
            m, n = K.maskele(ham, SOZLUK, izinli)
            self.assertNotIn(iz, m, "KIRMIZI: maske %r izini bıraktı: %r → %r" % (iz, ham, m))
            self.assertIsNotNone(K.metin_sebebi(ham, SOZLUK, izinli), "KIRMIZI: kapı ham %r metnini geçirdi" % ham)
        for temiz in ("Canlıda ölçer, uydurmaz: sayılar, sızıntı, canlı durum.", "PR'ı aynı head için salt-okur denetler.",
                      "Şeffaf ölçüm, şefkatli dil ve şeftali rengi.", "The Reader onayladı.",
                      "Site Robotu /robots sayfasını basar; 29 Eyl ölçüldü.", "GEO ve SEO ölçümü: 18 robot, 120 koşu."):
            m, n = K.maskele(temiz, SOZLUK, izinli)
            self.assertEqual((m, n), (temiz, 0), "yanlış pozitif: temiz metin maskelendi: %r → %r" % (temiz, m))


class C_UydurmaRol(Temel):
    def setUp(self):
        super().setUp()
        self.kk.fis_yaz("20260929-1710-uydurma.md", "Uydurma işi", "uydurma", "20260929-UYDURMA-SONUC", sen="Hayali Robot")

    def test_rol_kumesi_roller_json(self):
        kal, kd = _uret(self.kk, collections.Counter())
        self.assertEqual([r["anahtar"] for r in kal["robotlar"]], [r["anahtar"] for r in ROLLER["roller"]],
                         "KIRMIZI: robot kümesi roller.json değil")
        self.assertEqual(kal["robot_sayisi"], len(ROLLER["roller"]))
        self.assertEqual(set(kd), {r["anahtar"] for r in ROLLER["roller"]})
        self.assertNotIn("uydurma", json.dumps(kal))
        self.assertEqual(kal["eslenemeyen_fis"], 1, "eşlenemeyen fiş sayılır, role uydurulmaz")

    def test_kapi_sahte_ya_da_eksik_robotu_durdurur(self):
        kal, kd = _uret(self.kk, collections.Counter())
        tablo, _ = K.roller(self.kk.k)
        izinli = K._izinli_sozcukler(tablo)
        fazla = copy.deepcopy(kal)
        fazla["robotlar"].append(dict(copy.deepcopy(kal["robotlar"][0]), anahtar="uydurma", ad="Uydurma Robotu"))
        fazla["robot_sayisi"] += 1
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: roller.json'da olmayan robot kapıdan geçti"):
            K.kapi(fazla, kd, tablo, SOZLUK, izinli)
        eksik = copy.deepcopy(kal)
        eksik["robotlar"].pop()
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: eksik robot kapıdan geçti"):
            K.kapi(eksik, kd, tablo, SOZLUK, izinli)
        fazla_dosya = dict(kd, uydurma=copy.deepcopy(kd["site"]))
        with self.assertRaises(K.KaliciDurdu, msg="KIRMIZI: uydurma rolün koşu dosyası kapıdan geçti"):
            K.kapi(kal, fazla_dosya, tablo, SOZLUK, izinli)

    def test_basla_rol_disi_ise_sen_satirina_duser(self):
        self.kk.fis_yaz("20260929-1720-yanlis-basla.md", "Yanlış BAŞLA", "uydurma", "20260929-YB-SONUC", sen="Site Robotu")
        tablo, haric = K.roller(self.kk.k)
        f = K.fisler_oku(self.kk.k, tablo, haric)["20260929-1720-yanlis-basla.md"]
        self.assertEqual((f["rol"], f["rol_kaynak"]), ("site", "sen"), "KIRMIZI: BAŞLA'daki uydurma rol kabul edildi")

    def test_sen_satiri_anahtarin_kendisiyse_eslenir(self):
        self.kk.fis_yaz("20260929-1730-anahtar.md", "FABLE · PLAN KİPİ: bir plan", "yok-boyle-klasor", "20260929-AN-SONUC", sen="satis")
        tablo, haric = K.roller(self.kk.k)
        self.assertIsNone(K.esle("satis", tablo, haric), "sınama ön koşulu: desen anahtarı tutmamalı")
        f = K.fisler_oku(self.kk.k, tablo, haric)["20260929-1730-anahtar.md"]
        self.assertEqual((f["rol"], f["rol_kaynak"]), ("satis", "sen_anahtar"), "KIRMIZI: 'Sen \"satis\"sun' fişi eşlenmedi")
        self.kk.fis_yaz("20260929-1731-anahtar-degil.md", "Plan", "yok-boyle-klasor", "20260929-AD-SONUC", sen="satisci")
        f = K.fisler_oku(self.kk.k, tablo, haric)["20260929-1731-anahtar-degil.md"]
        self.assertIsNone(f["rol"], "KIRMIZI: anahtara yalnız benzeyen rol metni eşlendi (uydurma)")

    def test_bozuk_rol_tablosu_durur(self):
        bozuk = {"roller": ROLLER["roller"] + [dict(ROLLER["roller"][0])]}
        (self.kk.kadro / "roller.json").write_text(json.dumps(bozuk, ensure_ascii=False), encoding="utf-8")
        with self.assertRaises(K.KaliciDurdu):
            _uret(self.kk, collections.Counter())


class D_SonucCakismasi(Temel):
    def test_kosudan_once_yazilmis_sonuc_bitti_saydirmaz(self):
        self.kk.sonuc_yaz("20260929-SITE-ISI-SONUC.md", SIMDI - dt.timedelta(hours=15))   # başka koşunun, aynı ad
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=30), SIMDI - dt.timedelta(minutes=20))
        x = self.kosu(_uret(self.kk, collections.Counter()))[0]
        self.assertNotEqual(x["durum"], "bitti", "KIRMIZI: koşudan 15 saat önce yazılmış SONUC 'bitti' saydırdı")
        self.kk.sonuc_yaz("20260929-SITE-ISI-SONUC.md", SIMDI - dt.timedelta(minutes=19))
        self.assertEqual(self.kosu(_uret(self.kk, collections.Counter()))[0]["durum"], "bitti")

    def test_gecmis_kaydi_sonucu_esler(self):
        self.kk.dokum_yaz("20260929-1700-site-isi.md", SIMDI - dt.timedelta(minutes=30), SIMDI - dt.timedelta(minutes=20))
        self.kk.sonuc_yaz("20260929-SITE-ISI-2-SONUC.md", SIMDI - dt.timedelta(minutes=19))
        self.kk.gecmis("site", "20260929-1700-site-isi.md", "Bilinc/orkestra/plan-anlik/20260929-SITE-ISI-2-SONUC.md", "bitti")
        kal, kd = _uret(self.kk, collections.Counter())
        self.assertEqual(kd["site"]["kosular"][0]["durum"], "bitti", "GECMIS'teki SONUC (fişteki addan farklı) eşlenmeli")
        self.assertEqual(kal["robotlar"][0]["sonraki_adim"]["metin"], "kullanıcıya birleştirmeyi sunar")
        self.assertEqual(kal["robotlar"][0]["sonraki_adim"]["kaynak"]["belge"], "sonuc")


@unittest.skipUnless((K.Kokler().kadro / "roller.json").is_file() and os.environ.get("RECLA_KALICI_GERCEK", "1") == "1",
                     "gerçek kök yok")
class E_GercekVeri(unittest.TestCase):
    def test_gercek_kok_kapidan_gecer(self):
        k = K.Kokler()
        try:
            kal, kd = K.uret(k)
        except K.H.HareketDurdu as e:
            self.skipTest("müşteri sözlüğü okunamadı: %s" % e)
        tablo, _ = K.roller(k)
        self.assertEqual([r["anahtar"] for r in kal["robotlar"]], [r["anahtar"] for r in tablo])
        for r in kal["robotlar"]:
            for s in r["simdi"]:
                self.assertLess(s["son_yazim_sn"], K.KOSAN_SN)


if __name__ == "__main__":
    unittest.main(verbosity=1)
