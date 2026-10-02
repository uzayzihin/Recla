# -*- coding: utf-8 -*-
"""Kalıcı robotlar · sayfa katmanı sınaması (fiş 20260929-1836 Aşama 2). Kırmızı örnekler (şef): sahte canlılık · maskesiz alan ·
kaynaksız sayı; ayrıca 18 kart × 6 alan, günlük beyaz listesi, robot sayısı maskesi. Yeşil: depodaki GERÇEK basılı veri.

  python3 tools/robot/sayfa_test.py        (test/robot-kalici-sayfa.test.mjs de koşturur)
"""
import copy
import json
import pathlib
import re
import shutil
import sys
import tempfile
import unittest

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI))
import sayfa as S  # noqa: E402

KIM = set(S.IZ) | {"SJ9l98kf"}


class _M:
    def __init__(self):
        self.tr, self.en, self.n = {}, {}, 0

    def s(self, tr, en=None):
        self.n += 1
        kk = "k%d" % self.n
        self.tr[kk], self.en[kk] = tr, en if en is not None else tr
        return '<span data-i18n="%s">%s</span>' % (kk, tr)


def k(*ids):
    return '<span class="kaynak">' + "".join('<code class="k">%s</code>' % i for i in ids) + "</span>"


class Bolum(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.v = S.veri()
        cls.h = S.bolum(_M(), cls.v, k, KIM)

    def dur(self, h):
        with self.assertRaises(S.SayfaDurdu):
            S.bolum_kapisi(h, self.v["kalici"])

    def test_yesil_gercek_veri(self):
        self.assertEqual(len(re.findall(r'<article class="kr"', self.h)), self.v["kalici"]["robot_sayisi"])
        self.assertTrue(S.bolum_kapisi(self.h, self.v["kalici"]))
        for a in re.findall(r'<article class="kr"[\s\S]*?</article>', self.h):
            self.assertEqual(re.findall(r'<dt data-alan="([a-z_]+)"', a), list(S.ALANLAR))
            dd = re.findall(r"<dd>([\s\S]*?)</dd>", a)
            for d in dd[:5]:
                self.assertIn("<small>", d, "kart alanının ölçüm/kaynak satırı yok")

    def test_kirmizi_kaynaksiz_sayi(self):
        self.dur(re.sub(r' data-olcum="[^"]*"', "", self.h, count=1))                     # ölçüm anı düştü
        self.dur(re.sub(r' data-kaynak="[^"]*"', ' data-kaynak="uydurma"', self.h, count=1))  # sözlük dışı kaynak
        self.dur(re.sub(r'<time datetime="[^"]*"[^>]*>[^<]*</time>', "", self.h, count=1))  # görünür saat düştü
        self.dur(self.h.replace('<div class="kp">', '<div class="kp"><div class="pt"><b>42</b><span>kaynaksız</span></div>', 1))
        self.dur(self.h.replace('<div class="kp">', '<div class="kp"><b>12 bin</b>', 1))
        son = self.h.index("</div>", self.h.rindex('<div class="pt"')) + len("</small></div>")
        yama = ('<div class="pt" data-olcum="2026-09-29T19:00:00+03:00" data-kaynak="dokum"><b>5</b><span>kapanmamış kutu</span>'
                '<time datetime="2026-09-29T19:00:00+03:00"></time></div>')
        self.dur(self.h[:son] + yama + self.h[son:])                                        # biçim dışı kutu (sayım tutmaz)
        with self.assertRaises(S.SayfaDurdu):
            S._kutu(_M(), "<b>1</b>", ("x", "x"), None, "dokum")                           # ölçüm anı yok
        with self.assertRaises(S.SayfaDurdu):
            S._kutu(_M(), "<b>1</b>", ("x", "x"), 1790700000000, "uydurma")                # kaynak sözlük dışı

    def test_kirmizi_sahte_canlilik(self):
        self.dur(re.sub(r'(<span data-canli="durum">)[^<]*', r"\1canlı · son hareket 1 sn önce", self.h, count=1))
        self.dur(re.sub(r'(<span data-canli="durum">)[^<]*', r"\1live", self.h, count=1))
        self.dur(self.h.replace('data-canli-durum="basili"', 'data-canli-durum="canli"', 1))
        self.dur(self.h.replace("</section>", '<i style="animation:nabiz 1s infinite"></i></section>', 1))

    def test_kirmizi_maskesiz_alan(self):
        for kirli in ("rapor /Users/ali/gizli/rapor.md yazıldı", "ali.veli@ornek.com.tr'ye gönderildi", "hesap @recla_bot açıldı",
                      "adres https://ornek.com/x"):
            v = copy.deepcopy(self.v)
            v["kalici"]["robotlar"][0]["ne_olctu"]["metin"] = kirli
            with self.assertRaises(S.SayfaDurdu, msg=kirli):
                S.bolum(_M(), v, k, KIM)
        self.dur(self.h.replace("</dl></article>", "<dd>/Users/ali/x</dd></dl></article>", 1))   # sonradan sızan
        for kirli in ("/Users/ali/x", "ali.veli@ornek.com", "@recla_bot", "https://ornek.com"):
            with self.assertRaises(S.SayfaDurdu, msg=kirli):
                S.yayin("rapor " + kirli)                                                    # maske kaçırdıysa yayın DURUR

    def test_yayin_sozcugu_gizlenir_silinmez(self):
        m, n = S.yayin("Teklif fiyatı ve dersten alıntı ölçüldü")
        self.assertEqual(n, 2)
        self.assertNotRegex(m, r"(?i)fiyat|ders")
        self.assertIn("ölçüldü", m)
        self.assertEqual(S.yayin("şeffaf ölçüm, adres yok"), ("şeffaf ölçüm, adres yok", 0))   # yanlış pozitif yok

    def test_kart_kumesi_ve_alan_sirasi(self):
        ilk = re.search(r'<article class="kr"[\s\S]*?</article>', self.h).group(0)
        self.dur(self.h.replace(ilk, "", 1))                                                          # 17 kart
        self.dur(self.h.replace('<dt data-alan="ne_olctu">', '<dt data-alan="x">', 1))                # alan eksik
        v = copy.deepcopy(self.v)
        v["kalici"]["robotlar"][0]["ne_yapar"] = {"metin": None, "olculmedi": True, "kaynak": {"belge": "kimlik"}}
        self.assertIn("ölçülmedi", S.bolum(_M(), v, k, KIM))                                          # uydurma yok: ████ ölçülmedi

    def test_basili_durum_canli_demez(self):
        durum = re.search(r'<span data-canli="durum">([^<]*)</span>', self.h).group(1)
        self.assertNotRegex(durum, r"^(canlı|live)")
        self.assertIn('data-canli-durum="basili"', self.h)


class Gunluk(unittest.TestCase):
    def setUp(self):
        self.d = pathlib.Path(tempfile.mkdtemp(prefix="kalici-sayfa-"))
        (self.d / "robots").mkdir()
        for f in ("kalici.json", "pano.json"):
            shutil.copy(S.DEPO / "robots" / f, self.d / "robots" / f)
        self.v = S.veri(self.d)
        self.r = next(r for r in self.v["kalici"]["robotlar"] if r["kosu"]["toplam"] > 0 and r["yol"] not in S.kur_log_adlari())
        (self.d / "robots" / self.r["yol"]).mkdir()
        self.kd = json.loads((S.DEPO / "robots" / self.r["yol"] / "kosular.json").read_text(encoding="utf-8"))

    def tearDown(self):
        shutil.rmtree(self.d, ignore_errors=True)

    def kos(self, baslik):
        kd = copy.deepcopy(self.kd)
        kd["kosular"][0]["baslik"] = baslik
        (self.d / "robots" / self.r["yol"] / "kosular.json").write_text(json.dumps(kd, ensure_ascii=False), encoding="utf-8")
        return S.log_sayfasi(self.v, self.r)

    def test_yesil(self):
        doc = self.kos(self.kd["kosular"][0]["baslik"])
        self.assertEqual(doc.count('<details class="kkosu"'), len(self.kd["kosular"]))
        self.assertEqual(doc.count("<h1"), 1)

    def test_kirmizi_beyaz_liste(self):
        for kirli in ("github deposuna itildi", "claude oturumu", "sha 9eaa22d9adb6 birleşti", "/Users/ali/x",
                      "Kalıcı robotlar — devir", "ali.veli@ornek.com"):
            with self.assertRaises(SystemExit, msg=kirli):
                self.kos(kirli)

    def test_robot_sayisi_maskelenir(self):
        doc = self.kos("Kalıcı robotlar (18 robot + canlı pano) ve üç robot")
        self.assertNotRegex(re.sub(r"<[^>]+>", " ", doc.split("<main", 1)[1]), r"(?<![\w.])18 robot|üç robot")
        self.assertEqual(S.robot_sayisi_maske("6. Robot"), ("6. Robot", 0))                     # numaralı robotun adı

    def test_ortak_sayisi_maskelenir(self):
        # 28-OLAY O96 (2 Eki): fiş başlığı "11 müşterinin her biri…" /robots/moneyin/log'da sayi_iddia_kapisi RET 1 verdi
        doc = self.kos("Tahsilat robotu: 11 müşterinin her biri ödeyen aboneye · gördü-cevapsız iki müşteri · 9 iş ortağı portalı")
        govde = re.sub(r"<[^>]+>", " ", doc.split("<main", 1)[1])
        self.assertNotRegex(govde, r"11 müşteri|iki müşteri|9 iş ortağı")
        self.assertIn("Tahsilat robotu: ████ her biri ödeyen aboneye · gördü-cevapsız ████ · ████ portalı", govde)
        for t, n in (("2 client portals", 1), ("1.200 işletme", 1), ("12 aktif işletmede", 1), ("üç müşteri", 1)):
            self.assertEqual(S.ortak_sayisi_maske(t)[1], n, t)
        for t in ("Business Mastery dersi", "focus on business", "müşteri kaçağı teşhisi", "6. Robot", "v2 işletme kartı"):
            self.assertEqual(S.ortak_sayisi_maske(t), (t, 0), t)                                 # sayısız ad: dokunulmaz

    def test_igne_maske(self):
        self.assertEqual(S.igne_maske("Hukuk doğrulama robotu", ["dogrulama"])[0], "Hukuk ████ robotu")
        self.assertEqual(S.igne_maske("Hukuk doğrulama robotu", []), ("Hukuk doğrulama robotu", 0))


class Betik(unittest.TestCase):
    def test_yorumsuz_ve_ic_ad_yok(self):
        js = S.js(S.veri())
        yorum = re.findall(r"/\*[\s\S]*?\*/", re.sub(r"\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'", '""', js))
        for y in yorum:
            self.assertNotRegex(y, r"(?i)\.py\b|supabase|vercel|claude|0091|robot_canli")
        self.assertEqual(sorted(set(re.findall(r"fetch\(([^,)]+)", js))), ["URL"], "fetch yalnız aynı kökenden")
        self.assertIn("'%s'" % S.CANLI_ADRES, js)
        self.assertNotRegex(js, r"supabase\.co|apikey|eyJ[A-Za-z0-9_-]{20,}")


def main():
    r = unittest.main(module=__name__, exit=False, argv=["sayfa_test"], verbosity=1).result
    return 0 if r.wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(main())
