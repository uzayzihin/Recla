"""KA22 · DKS §Y (12 Eki 2026): main'in "ücretsiz" kuralına uyum (zincir-vaka testi, 29 Eyl 21:40 Kaynak İzi hükmü). Yeni metin yazılmaz;
her hedef metin ya main'in onaylı metni ya da izinli düğme metnidir:
  çubuk "Ücretsiz teşhis" (kcubuk)              → main'in onaylı A3 düğmesi "On beş dakikalık ücretsiz teşhisi al" (DKS §AX3, 13 Eki; §Y'nin
                                                  "İşletme profilini aç, …" izni düştü, ka22_teshis.py çevirir)
  ana sayfa düğmesi "…, teşhis ücretsiz" (k13)   → izinli düğme (FAZ 4-M öncesi metin; FAZ 4-M metni COPY-BEKLEYEN'de)
  ana sayfa kartı "Ücretsiz görüşmede…" (k107)  → onaylı cümle (teshis_metin.TESHIS_TR / TESHIS_EN); ka22_cumle'nin kart eki kalkar
HTML görünür metin + sayfanın tembel sözlüğü (_dil/<özet>.js, TR+EN) birlikte; sözlük yeniden adlandırılır, kök sayfalardaki bütün
özet geçişleri güncellenir. İdempotent.  python3 tools/kur/ka22_metin.py --uygula | --denetle"""
import hashlib, json, pathlib, re, subprocess, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import teshis_metin as T

DUGME_TR, DUGME_EN = "Ücretsiz teşhisi başlat", "Start the free diagnosis"   # DKS §AX-düzeltme (13 Eki): §Y'nin "İşletme profilini aç" kısmı düştü
HTML = [  # (dosya kalıbı: None = bütün kök sayfalar, eski, yeni)
    (None, re.compile(r'(data-i18n(?:-ana)?="kcubuk">)Ücretsiz teşhis(<)'), r"\g<1>" + DUGME_TR + r"\2"),
    ("index.html", re.compile(r'(data-i18n="k13">)İşletme profilini aç, teşhis ücretsiz(<)'), r"\g<1>" + DUGME_TR + r"\2"),
    ("index.html", re.compile(r'(data-i18n="k107">)Ücretsiz görüşmede, adının yapay zekâ cevaplarında geçip geçmediğini ölçmenin kapsamı yazılır\. '
                              r'Bir firma için bir kez; yükümlülük yok\.(</span>) <span data-i18n="kka22ts">[^<]*</span>'), r"\g<1>" + T.TESHIS_TR + r"\2"),
]
SOZLUK = [  # (anahtar, eski TR → (yeni TR, yeni EN)) · yalnız eski TR birebir tutarsa
    ("kcubuk", "Ücretsiz teşhis", (DUGME_TR, DUGME_EN)),
    ("k13", "İşletme profilini aç, teşhis ücretsiz", (DUGME_TR, DUGME_EN)),
    ("k107", "Ücretsiz görüşmede, adının yapay zekâ cevaplarında geçip geçmediğini ölçmenin kapsamı yazılır. Bir firma için bir kez; yükümlülük yok.",
     (T.TESHIS_TR, T.TESHIS_EN)),
]


def kok_sayfalar():
    return [r for r in subprocess.check_output(["git", "-C", str(KOK), "ls-files", "*.html"], text=True).split()
            if not r.startswith(("old/", "m/app/", "_arsiv/", "tools/", "test/", "supabase/", "docs/", "palet/", "pb/"))]


def _oku(oz):
    t = (KOK / "_dil" / ("%s.js" % oz)).read_text(encoding="utf-8")
    tr, i = json.JSONDecoder().raw_decode(t, t.index("=[") + 2)
    en, _ = json.JSONDecoder().raw_decode(t, t.index(",", i) + 1)
    return tr, en


def _yaz(tr, en):
    veri = "[" + json.dumps(tr, ensure_ascii=False) + "," + json.dumps(en, ensure_ascii=False) + "]"
    oz = hashlib.sha1(veri.encode()).hexdigest()[:10]
    return oz, "(window.__rcDil=window.__rcDil||{})[" + json.dumps(oz) + "]=" + veri + ";\n"


def main():
    uygula = "--uygula" in sys.argv
    sayfa = {r: (KOK / r).read_text(encoding="utf-8") for r in kok_sayfalar()}
    yeni = dict(sayfa); n_html = 0
    for r in yeni:
        for d, k, y in HTML:
            if d is None or d == r:
                yeni[r], n = k.subn(y, yeni[r]); n_html += n
    # sözlükler
    ozler = sorted({m for h in yeni.values() for m in re.findall(r"/_dil/([0-9a-f]{10})\.js", h)})
    ad, yazilacak, n_soz = {}, {}, 0
    for oz in ozler:
        tr, en = _oku(oz); deg = False
        for k, eski, (ytr, yen) in SOZLUK:
            if tr.get(k) == eski: tr[k], en[k] = ytr, yen; deg = True; n_soz += 1
        if "kka22ts" in tr and 'data-i18n="kka22ts"' not in "".join(h for h in yeni.values() if oz in h):
            tr.pop("kka22ts"); en.pop("kka22ts", None); deg = True
        if deg:
            yoz, govde = _yaz(tr, en); ad[oz] = yoz; yazilacak[yoz] = govde
    for r in yeni:
        for eski, yo in ad.items(): yeni[r] = yeni[r].replace(eski, yo)
    deg = [r for r in yeni if yeni[r] != sayfa[r]]
    if uygula:
        for yo, g in yazilacak.items(): (KOK / "_dil" / ("%s.js" % yo)).write_text(g, encoding="utf-8")
        for r in deg: (KOK / r).write_text(yeni[r], encoding="utf-8")
    kalan = [r for r in yeni if re.search(r'data-i18n(?:-ana)?="kcubuk">Ücretsiz teşhis<|teşhis ücretsiz<|Ücretsiz görüşmede', yeni[r])]
    print("ka22_metin: HTML %d · sözlük anahtarı %d · sözlük dosyası %d · sayfa %d%s · kalan %d"
          % (n_html, n_soz, len(ad), len(deg), "" if uygula else " (yazılmadı)", len(kalan)))
    for r in kalan: print("  kalan: " + r)
    return 1 if kalan and uygula else 0


if __name__ == "__main__":
    sys.exit(main())
