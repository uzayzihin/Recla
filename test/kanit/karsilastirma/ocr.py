# Yayına giden /karsilastirma görsellerinin metnini macOS Vision ile okur (görsel gizlilik kapısının girdisi; zincir-onizleme ocr.py ile aynı).
# Kullanım: python3 ocr.py <çıktı.json> <görsel>...   · uzun görsel 1400 px dilimlerle okunur (dilim arası 120 px bindirme).
# Çıktı: {"<dosya adı>": {"sha256": "...", "boy": [w, h], "metin": "..."}}; test sha256 ile görselin bu kayda ait olduğunu sınar.
import sys, json, hashlib, os
import Quartz, Vision
from Foundation import NSURL

DILIM, BINDIR = 1400, 120

def oku(yol):
    kaynak = Quartz.CGImageSourceCreateWithURL(NSURL.fileURLWithPath_(yol), None)
    resim = Quartz.CGImageSourceCreateImageAtIndex(kaynak, 0, None)
    w, h = Quartz.CGImageGetWidth(resim), Quartz.CGImageGetHeight(resim)
    satirlar, y = [], 0
    while y < h:
        yuk = min(DILIM, h - y)
        parca = Quartz.CGImageCreateWithImageInRect(resim, Quartz.CGRectMake(0, y, w, yuk))
        istek = Vision.VNRecognizeTextRequest.alloc().init()
        istek.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
        istek.setRecognitionLanguages_(["tr-TR", "en-US"])
        istek.setUsesLanguageCorrection_(False)
        Vision.VNImageRequestHandler.alloc().initWithCGImage_options_(parca, None).performRequests_error_([istek], None)
        for g in istek.results() or []:
            satirlar.append(g.topCandidates_(1)[0].string())
        if y + yuk >= h:
            break
        y += DILIM - BINDIR
    return (w, h), "\n".join(satirlar)

cikti = {}
for yol in sys.argv[2:]:
    boy, metin = oku(yol)
    cikti[os.path.basename(yol)] = {"sha256": hashlib.sha256(open(yol, "rb").read()).hexdigest(), "boy": list(boy), "metin": metin}
    print(os.path.basename(yol), boy, len(metin), "harf", flush=True)
json.dump(cikti, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
