# -*- coding: utf-8 -*-
"""Kaynak/referans adı kuralı sınaması (9 Eki, fiş 20261008-2353-canl-s-cak-d-zeltme-robots-log-2; hafıza gorunur-ad-kurali).

Kullanıcı 8-9 Eki, birebir: "hayır geçmesin yok et cobrate gibi özel isim şahıs ve kurum kalıntılarını" · "B2B müşterilerimin adı ve
kurumları olabilir · kaynaklarda şahıs ve kurum olamaz". Canlıda ölçüldü 9 Eki 00:0x: 9 geçiş (denetci/log #33 · satis/log #13 · iki
kosular.json · /robots/kadro 5); ad küçük harfle yazıldığı için büyük harf dedektöründen ve kaynak listesinden kaçmıştı.

  KIRMIZI: kaynak adı görünür metne çıkarsa (kalici maskesi · envanter görev adı · araç satırı · yayımlanmış dosya) · ad ████ ile
           örtülürse (maske yetmez, kalkar) · kapı kalan adı yakalamazsa
  YEŞİL:   iş ortağı adı (bekirzade) bu süzgeçten geçer, yerinde kalır · ad içermeyen metin değişmez

  python3 tools/kur/kaynak_adi_test.py
"""
import json
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22
import pathlib
import re
import subprocess
import sys
import unittest

KUR = pathlib.Path(__file__).resolve().parent
DEPO = KUR.parent.parent
sys.path.insert(0, str(KUR))
sys.path.insert(0, str(DEPO / "tools" / "robot"))
import hareket as H  # noqa: E402
import envanter as E  # noqa: E402
import kalici as K  # noqa: E402

KIRMIZI = ["cobratate", "Cobratate", "cobra tate", "COBRATATE", "Andrew Tate", "Tristan", "hustlers university", "TRW", "The Real World"]
IS_ORTAGI = "bekirzade"


class A_Desen(unittest.TestCase):
    def test_kirmizi_yakalanir(self):
        for a in KIRMIZI:
            self.assertTrue(H.KAYNAK_AD.search(H.katla(a)), a)
            self.assertTrue(H._OZ_KAYNAK.search(H.katla(a)), a)
            self.assertTrue(H.YASAK.search(a), a)

    def test_yesil_kalir(self):
        for a in (IS_ORTAGI, "template", "state", "rotate", "tatlı", "estate", "surreal world", "unreal worldview"):
            self.assertFalse(H.KAYNAK_AD.search(H.katla(a)), a)


class B_Kalici(unittest.TestCase):
    def test_kaldirir_maskelemez(self):
        ornek = {"Denetim · ████ cobratate yapısı (8 bölüm akışı)": "Denetim · ████ yapısı (8 bölüm akışı)",
                 "Üretim · C2 teklif v2 · ████ + cobratate + hikâye + sosyal)": "Üretim · C2 teklif v2 · ████ + hikâye + sosyal)",
                 "Cobratate sohbet düğmesi ölçümü": "Sohbet düğmesi ölçümü",
                 "teklif (cobratate)": "teklif"}
        for g, b in ornek.items():
            y, n = K.kaynak_kaldir(g)
            self.assertEqual((y, n), (b, 1), g)
            self.assertEqual(y.count(K.GIZLI), g.count(K.GIZLI), "ad ████ ile örtüldü: " + y)

    def test_maske_yolu_da_kaldirir(self):
        y, n = K.maskele("Denetim · uzayzihin cobratate yapısı", {}, frozenset())
        self.assertNotIn("cobratate", y.lower())
        self.assertNotIn(K.GIZLI, y)

    def test_cakisan_dedektorde_de_kalkar(self):
        # denetçi #156 (a): büyük harfli ad kişi/terim dedektörüyle birleşince ████ kalıyordu
        for g, b in (("Andrew Tate videosu", "Videosu"), ("x Tate y", "x y"), ("TRW ölçümü", "Ölçümü"),
                     ("ölçüm cobratate.", "ölçüm.")):
            y, _ = K.maskele(g, {}, frozenset())
            self.assertEqual(y, b, g)
            self.assertEqual(K.kaynak_kaldir(g)[0], b, g)

    def test_is_ortagi_kalir(self):
        self.assertEqual(K.kaynak_kaldir("bekirzade cobratate ölçümü"), ("bekirzade ölçümü", 1))
        self.assertEqual(K.kaynak_kaldir("bekirzade teklifi"), ("bekirzade teklifi", 0))

    def test_kapi_kalan_adi_durdurur(self):
        self.assertEqual(K.metin_sebebi("Denetim cobratate yapısı", {}, frozenset()), "kaynak")

    def test_yayin_alani_sayaci(self):
        b = {"kosular": [{"baslik": "x · cobratate yapısı", "baslik_gizli": 1}, {"metin": "cobratate", "gizli": 0}]}
        self.assertEqual(K.kaynak_suz([b]), 2)
        self.assertEqual(b["kosular"][0], {"baslik": "x · yapısı", "baslik_gizli": 2})
        self.assertEqual(b["kosular"][1]["metin"], K.GIZLI)          # harfsiz kalan alan tümden gizli (yayin_metni kuralı)


class C_Envanter(unittest.TestCase):
    def test_gorev_adi(self):
        self.assertEqual(E.kaynaksiz("Cobratate sohbet düğmesi ölçümü"), ("Sohbet düğmesi ölçümü", 1))
        self.assertEqual(E.kaynaksiz("bekirzade portal ölçümü"), ("bekirzade portal ölçümü", 0))
        y, n = E.suz("Cobratate sohbet düğmesi ölçümü")
        self.assertEqual(y, "Sohbet düğmesi ölçümü")
        self.assertGreater(n, 0)

    def test_noktalama_ve_tire(self):
        # denetçi #156 (d): nokta yutulmaz, sarkan tire kalmaz; TRW / The Real World da kalkar (b)
        self.assertEqual(E.kaynaksiz("ölçüm cobratate.")[0], "ölçüm.")
        self.assertEqual(E.kaynaksiz("bekirzade-cobratate ölçüm")[0], "bekirzade ölçüm")
        self.assertEqual(E.suz("TRW ölçümü")[0], "Ölçümü")
        self.assertEqual(E.suz("The Real World dersi")[0].count(E.GIZLI), E.suz("dersi")[0].count(E.GIZLI))

    def test_adres_icindeki_ad_parca_sizdirmaz(self):
        # denetçi #156 2. tur: ad silinince "https:/u:pass@/x" · "ana@" kalıyordu
        for g in ("https://u:pass@cobratate.com/x ac", "https://api.cobratate.com/v1/keys/abc123DEF456 çağrı",
                  "ana@cobratate.com ile", "Ayse.Yilmaz@cobratate.com", "cobratate.com sayfası"):
            for y in (E.suz(g)[0], K.kaynak_kaldir(g)[0], K.maskele(g, {}, frozenset())[0]):
                self.assertNotRegex(y.lower(), r"cobra|pass|@|https?:|abc123|ayse|ana@", (g, y))

    def test_telefon_ve_ayrac_sizdirmaz(self):
        # denetçi #156 3. tur: ad kenardayken "+" kırpılıp telefon deseni kaçıyordu ("+90 …" → "90 …")
        for g in ("+90 532 111 22 33 cobratate", "cobratate +90 532 111 22 33", "+905321112233 cobratate"):
            for y in (E.suz(g)[0], K.maskele(g, {}, frozenset())[0]):
                self.assertNotRegex(y, r"532|5321|cobra", (g, y))
            # kaynak_kaldir yalnız kaynak sınıfı (zaten maskelenmiş yayın metnine): öteki parçayı BOZMAZ, "+" kırpılmaz
            self.assertEqual(K.kaynak_kaldir(g)[0], g.replace("cobratate", "").strip(), g)
        self.assertIn("https://u:p@x.io/y", K.kaynak_kaldir("a; cobratate; b https://u:p@x.io/y")[0])
        self.assertEqual(K.kaynak_kaldir("surreal world")[0], "surreal world")

    def test_arac_satiri_gizliye(self):
        self.assertGreater(E.suz("cobratate-olc.js", tanitici=True)[1], 0)
        v = {"sayilar": {"arac_gizli": 1, "gorev_gizli_ad": 0},
             "gorev_robotlari": [{"ad": "Cobratate ölçümü", "gizli": 0, "alt": []}, {"ad": "bekirzade portalı", "gizli": 0}],
             "arac_tam": [{"ad": "cobratate-olc.js", "tur": "betik", "cagri": 1}, {"ad": "kur.py", "tur": "betik", "cagri": 2}],
             "sistem_tam": []}
        oz = E.kaynak_suz_veri(v, musteri=frozenset())
        self.assertEqual((oz["gorev"], oz["arac"]), (1, 1))
        self.assertEqual(v["arac_tam"], [{"ad": "kur.py", "tur": "betik", "cagri": 2}])
        self.assertEqual(v["sayilar"], {"arac_gizli": 2, "gorev_gizli_ad": 1})
        self.assertEqual([x["ad"] for x in v["gorev_robotlari"]], ["Ölçümü", "bekirzade portalı"])


class D_Yayin(unittest.TestCase):
    """Basılı (yayına çıkan) dosyalarda kaynak adı 0: üretici yeniden basınca geri gelirse burada KIRMIZI."""
    DISARI = re.compile(r"^(?:tools|test|docs|supabase|n8n[^/]*|infra|api|design_[^/]*|\.github|palet|pb|_arsiv)/")   # KA22: palet/ pb/ .vercelignore ile yayın dışı (yayin-ic-iz DISARI ile aynı)   # n8n-workflows: .vercelignore, canlıda 404

    def test_yayinda_kaynak_adi_yok(self):
        dosyalar = subprocess.run(["git", "ls-files"], cwd=DEPO, capture_output=True, text=True, check=True).stdout.split("\n")
        rx = re.compile(H.KAYNAK_AD.pattern, re.I)
        kalan = []
        for f in dosyalar:
            if not f or self.DISARI.match(f) or not re.search(r"\.(?:html|json|txt|xml|js)$", f):
                continue
            p = DEPO / f
            if p.is_file() and rx.search(p.read_text(encoding="utf-8", errors="replace")):
                kalan.append(f)
        self.assertEqual(kalan, [])

    def test_is_ortagi_yayinda_kalir(self):
        log = K22.yol(DEPO, "robots/kadro/index.html").read_text(encoding="utf-8")   # KA22: kur_r kadro sayfası arşivde (old/)
        self.assertIn(IS_ORTAGI, log.lower())


if __name__ == "__main__":
    unittest.main(verbosity=1)
