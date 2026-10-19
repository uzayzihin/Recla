"""KA22 (12 Eki 2026): tek prototip köke taşındı; eski kök sayfalar old/<aynı yol>'da (noindex) durur.
Eski üreticiler (kur_r · kur_kadro · kur_hareket · kur_log · bas · kur_cerceve · kur_cevap · …) taşınan sayfayı old/'a basar ve oradan
okur; veri kökü (robots/*.json, sitemap.xml, llms.txt …) değişmez. Böylece eski üretici kökteki yeni (magician) sayfayı EZMEZ.
Eşleme tek kaynaktan: tools/kur/ka22-tasima.json (eski: taşınan 62 dosya · yeni: aynı adresi bugün sunan kök dosya)."""
import json, pathlib

_H = json.loads((pathlib.Path(__file__).resolve().parent / "ka22-tasima.json").read_text(encoding="utf-8"))
ESKI = frozenset(_H["eski"])
YENI = dict(_H["yeni"])


# KİKS §EI3 (19 Eki): eski /robots alt sayfaları (old/robots/**) yayından kalktı, silinmedi: yayınlanmayan arşivde (.vercelignore
# _arsiv/old/) durur, adresleri /robots'a yönlenir (vercel.json). Eski üreticiler oraya basar ve oradan okur.
# §EE2 EK 14 (20 Eki, denetçi #218 B2): old/robots.html de (görünür «Masters» + 324 OCR/betik adı) arşive; /old/robots → /robots 308.
ARSIV = "_arsiv/old/"


def rel(r):
    """Taşınan eski sayfa → 'old/<r>' (robots.html · robots/** → '_arsiv/old/<r>'); değilse r."""
    r = str(r).lstrip("/")
    if r not in ESKI:
        return r
    return (ARSIV if (r.startswith("robots/") or r == "robots.html") else "old/") + r


def yol(kok, r):
    """kok altında eski sayfanın gerçek yolu (taşındıysa old/ altı)."""
    return pathlib.Path(kok) / rel(r)


def yeni_yol(kok, r):
    """Eski adın bugünkü CANLI dosyası (kökteki magician sayfa): taşınan eski sayfa → eşleme tablosundaki yeni dosya; değilse r."""
    r = str(r).lstrip("/")
    return pathlib.Path(kok) / YENI.get(r, r)
