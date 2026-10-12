"""KA22 · DKS §AD (cevap 12 · answer-first): canlı cevap sayfasında FAQPage'in ilk sorusu sayfanın H1'i, cevabı ilk paragraf (p.kisa).
Yeni metin 0: soru ve cevap sayfanın GÖRÜNEN metninden. Ölçüm 12 Eki: 13 sayfa tutmuyordu.
  · FAQPage var (8): H1 girdisi başa (sayfadaki H1 sonradan değiştiyse ka22_seo görünmeyen eski H1 girdisini düşürmüştü) · yerinde
    düzenleme (ka22_seo._yerinde: blok biçimi korunur)
  · FAQPage yok (5, X'in yeni cevap sayfaları): H1 → ilk paragraf + soru işaretiyle biten görünür başlık (h2/h3) → izleyen ilk paragraf ya da SSS akordeonu (summary → div.cevap);
    en az 5 soru (cevap sayfası kapısı), değilse DURUR. Düğüm sayfanın @graph'lı JSON-LD bloğuna eklenir.
İdempotent.  python3 tools/kur/ka22_faq.py --uygula | --denetle"""
import json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "tools/kur"))
import ka22_seo as S   # noqa: E402

EN_AZ = 5


def _soru(q, a):
    return {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}


def duzelt(h):
    g = h.split("</head>", 1)[1]
    h1 = S._metin(re.search(r"<h1\b[^>]*>(.*?)</h1>", g, re.S).group(1))
    k = re.search(r'<p class="kisa"[^>]*>(.*?)</p>', g, re.S)
    if not k:
        return h, "p.kisa yok"
    kisa = S._metin(k.group(1))
    yer = S._faq_yeri(h)
    if yer:
        n = yer[3]
        ilk = n["mainEntity"][0] if n.get("mainEntity") else None
        if ilk and ilk.get("name") == h1 and S._n(ilk["acceptedAnswer"]["text"]) == S._n(kisa):
            return h, None
        n["mainEntity"] = [_soru(h1, kisa)] + [e for e in n.get("mainEntity", []) if e.get("name") != h1]
        return S._yerinde(h, yer, n), "ilk soru = H1"
    ents = [_soru(h1, kisa)]
    for m in re.finditer(r"<(h[23]|summary)\b[^>]*>(.*?)</\1>", g, re.S):   # SSS akordeonu (summary → div.cevap) dahil
        q = S._metin(m.group(2))
        if not q.endswith("?") or q == h1:
            continue
        a = S._sayfa_cevabi(h, q)
        if a:
            ents.append(_soru(q, a))
    if len(ents) < EN_AZ:
        return h, "görünür soru-cevap %d (en az %d)" % (len(ents), EN_AZ)
    for m in S.LD_RE.finditer(h):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        if isinstance(d, dict) and isinstance(d.get("@graph"), list):
            d["@graph"].append({"@type": "FAQPage", "mainEntity": ents})
            t = S._dok(d, m.group(1))
            return h[:m.start(1)] + t + h[m.end(1):], "FAQPage +%d soru" % len(ents)
    return h, "@graph'lı JSON-LD bloğu yok"


def iz(h):
    """Cevap sayfasının yol izi düğümü (öteki cevap sayfalarıyla aynı yapı: recla.app → Cevaplar → sayfa H1); yoksa @graph'a eklenir."""
    if '"BreadcrumbList"' in h:
        return h, None
    url = re.search(r'<link rel="canonical" href="([^"]+)"', h).group(1)
    h1 = S._metin(re.search(r"<h1\b[^>]*>(.*?)</h1>", h.split("</head>", 1)[1], re.S).group(1))
    dugum = {"@type": "BreadcrumbList", "@id": url + "#iz", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "recla.app", "item": "https://recla.app/"},
        {"@type": "ListItem", "position": 2, "name": "Cevaplar", "item": "https://recla.app/cevaplar"},
        {"@type": "ListItem", "position": 3, "name": h1, "item": url}]}
    for m in S.LD_RE.finditer(h):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        if isinstance(d, dict) and isinstance(d.get("@graph"), list):
            d["@graph"].append(dugum)
            return h[:m.start(1)] + S._dok(d, m.group(1)) + h[m.end(1):], "BreadcrumbList"
    return h, "@graph'lı JSON-LD bloğu yok"


def main():
    uygula = "--uygula" in sys.argv
    yap, sorun = [], []
    for p in sorted(KOK.glob("cevap/*/index.html")):
        h = p.read_text(encoding="utf-8")
        y, durum = duzelt(h)
        y2, d2 = iz(y)
        if d2 and y2 != y:
            y, durum = y2, (durum + " · " if durum else "") + d2
        elif d2:
            sorun.append("%s: %s" % (p.parent.name, d2))
        if durum is None:
            continue
        if y == h:
            sorun.append("%s: %s" % (p.parent.name, durum)); continue
        yap.append("%s: %s" % (p.parent.name, durum))
        if uygula:
            p.write_text(y, encoding="utf-8")
    print("ka22_faq: %d sayfa%s · sorun %d" % (len(yap), "" if uygula else " (yazılmadı)", len(sorun)))
    for x in yap + sorun:
        print("  " + x)
    return 1 if sorun or (yap and not uygula) else 0


if __name__ == "__main__":
    sys.exit(main())
