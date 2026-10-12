"""Görünür ad kapısı (KA22 · DKS §AP, 12 Eki 2026): kampüs adları İZİNLİ (kullanıcı 9 Eki · ad_kural.py:12-13); araç adları ve kaynak
tarafı şahıs/kurum adları YASAK kalır. Ölçüm: ad_kural'ın "kaynak" + "arac" kuralları (kur_magician.ad_donustur, aynı uygulama) canlı
sayfaya uygulanınca sayfa DEĞİŞMEMELİ. Kural anahtarları KA22 öncesi m/ yolundadır (m/<canlı yol>). p/* örnek sayfalarının satır içi
sözlüğü ", EN=" biçiminde olmadığından sözlük okunmaz, görünür metin ve öznitelikler okunur (not: bu sayfaların sözlüğü taranmaz).
  python3 tools/kur/ad_kapi.py            # sorunlu sayfaları basar; çıkış 0/1
  python3 tools/kur/ad_kapi.py --json     # {"sayfa": N, "sorun": [...]}"""
import json, pathlib, subprocess, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import kur_magician as km   # noqa: E402

KATEGORI = ["kaynak", "arac"]
HARIC = ("old/", "docs/", "test/", "tools/", "node_modules/", "m/", "app/", "zincir/", "pb/")   # arşiv · kaynak · /app · ayrık dal · /pb → /app


def sorun(rel, h):
    km.AD_KATEGORI = KATEGORI
    try:
        y = km.ad_donustur(h, "m/" + rel)
    except (AttributeError, ValueError):
        h = h.replace("var TR=", "var TR_=")   # p/* satır içi sözlük biçimi
        y = km.ad_donustur(h, "m/" + rel)
    if y == h:
        return None
    i = next(i for i, (a, b) in enumerate(zip(h, y)) if a != b)
    return "%s: yasak ad · …%s…" % (rel, h[max(0, i - 30):i + 30].replace("\n", " "))


def main():
    fs = [f for f in subprocess.run(["git", "ls-files", "*.html"], cwd=KOK, capture_output=True, text=True).stdout.split() if not f.startswith(HARIC)]
    s = [x for x in (sorun(f, (KOK / f).read_text(encoding="utf-8")) for f in fs) if x]
    if "--json" in sys.argv:
        print(json.dumps({"sayfa": len(fs), "sorun": s}, ensure_ascii=False))
    else:
        print("ad kapısı: %d sayfa · sorun %d" % (len(fs), len(s)))
        for x in s:
            print("  " + x)
    return 1 if s else 0


if __name__ == "__main__":
    sys.exit(main())
