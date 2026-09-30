# -*- coding: utf-8 -*-
"""Canlı nabız · olay şeması ve kapısı (fiş 20260929-1710 Aşama 1b · şef 17:58 kapsam eki).

Kullanıcı 29 Eyl 17:58, birebir: "implement et o zaman live olmaliyiz her salise guncellenmeli".

OLAY = bir araç çağrısının tamamlanması (ya da bir ajanın/oturumun durması). Yayına giden olayda YALNIZ sayı ve sabit kod vardır:
  z  olay anı, epoch milisaniye (kanca: çağrı bittiği an · gözcü: dökümdeki tool_result kaydının zaman damgası)
  e  olay türü (OLAY_TUR)          t  adım türü (hareket.ADIM_TUR)      s  sınıf kodları (hareket_sinif.SINIF)
  r  ret türü (hareket_sinif.RET ya da null)                            k  kaynak (KAYNAK: kanca · gozcu)
  o  oturum numarası (oturum kimliğinin özetinden 0-999999 arası sayı; kimlik yayına çıkmaz)
  i  çağrı numarası (tool_use_id özetinden sayı; kanca ile gözcü aynı çağrıyı bu numarayla teke indirir)
  a  0 = oturumun kendisi · 1 = asistan robotu (alt ajan / iş akışı ajanı)
Komut, dosya yolu, içerik, açıklama, oturum kimliği hiçbir alana girmez. Alt çizgiyle başlayan alan YEREL'dir (ör. _yol: gözcünün
oturumu role eşlemesi için döküm yolu); yayın_bicimi() atar, kapı yayında görürse DURUR.
"""
import hashlib
import pathlib
import re
import sys

_KUR = pathlib.Path(__file__).resolve().parent.parent.parent / "kur"
sys.path.insert(0, str(_KUR))
import hareket_sinif as HS  # noqa: E402  saf sınıflayıcı (ağ yok, dosya yok)

SURUM = 1
OLAY_TUR = ("arac", "ajan_bitti", "oturum_durdu")
KAYNAK = ("kanca", "gozcu")
# adım türü: hareket.ARAC_ADIM ile aynı tablo (kanca hızlı kalsın diye hareket.py içe aktarılmaz; eşlik canli_test'te ölçülür)
ARAC_ADIM = {"Bash": "komut", "BashOutput": "komut", "KillShell": "komut", "PowerShell": "komut",
             "Read": "okuma", "NotebookRead": "okuma",
             "Edit": "yazma", "Write": "yazma", "MultiEdit": "yazma", "NotebookEdit": "yazma",
             "Grep": "arama", "Glob": "arama", "LS": "arama", "WebSearch": "arama", "WebFetch": "arama", "ToolSearch": "arama",
             "Agent": "alt_ajan", "Task": "alt_ajan", "Workflow": "alt_ajan",
             "StructuredOutput": "rapor"}
ADIM_TUR = ("komut", "okuma", "yazma", "arama", "alt_ajan", "tarayici", "rapor", "diger")
ALAN = ("z", "e", "t", "s", "r", "k", "o", "i", "a")
NO_UST = 10 ** 6


class OlayDurdu(ValueError):
    """Olay sabit kümenin dışında bir şey taşıyor: yayına gitmez."""


def adim_turu(arac):
    """hareket.adim_turu'nun eşi (araç adı yayına çıkmaz, yalnız tür)."""
    arac = str(arac or "")
    if arac in ARAC_ADIM:
        return ARAC_ADIM[arac]
    a = arac.lower()
    if a.startswith("mcp__") and ("browser" in a or "chrome" in a):
        return "tarayici"
    if a.startswith("mcp__") and re.search(r"__(read|get)_", a):
        return "okuma"
    if a.startswith("mcp__") and re.search(r"__(find|search)", a):
        return "arama"
    return "diger"


def numara(kimlik):
    """Kimlik (oturum ya da çağrı) → 0..999999 sayı. Özet tek yönlü; kimliğin kendisi yayına çıkmaz."""
    if not kimlik:
        return None
    return int(hashlib.sha1(str(kimlik).encode("utf-8")).hexdigest()[:12], 16) % NO_UST


def arac_olayi(z_ms, arac, girdi, hata, icerik, oturum, cagri, kaynak, asistan=False):
    """Tamamlanmış bir araç çağrısı → olay. girdi/icerik YALNIZ sınıflayıcıya gider, olaya girmez."""
    s, r = HS.sinifla(arac, girdi if isinstance(girdi, dict) else {}, {"is_error": bool(hata), "content": icerik})
    return {"z": int(z_ms), "e": "arac", "t": adim_turu(arac), "s": sorted(s), "r": r, "k": kaynak,
            "o": numara(oturum), "i": numara(cagri), "a": 1 if asistan else 0}


def durma_olayi(z_ms, tur, oturum, kaynak, asistan=False):
    return {"z": int(z_ms), "e": tur, "t": None, "s": [], "r": None, "k": kaynak, "o": numara(oturum), "i": None,
            "a": 1 if asistan else 0}


def yayin_bicimi(olay):
    """Yerel alanları (alt çizgili) atar."""
    return {x: olay[x] for x in ALAN if x in olay}


def _sayi(v, ust):
    return isinstance(v, int) and not isinstance(v, bool) and 0 <= v < ust


def olay_kapisi(olay):
    """Yayına gidecek olay: alan kümesi tam ALAN, her değer sabit kümeden ya da sınırlı sayı. Serbest metin = DUR."""
    if not isinstance(olay, dict) or set(olay) != set(ALAN):
        raise OlayDurdu("olay alanları sözlük dışı: %s" % sorted(set(olay) ^ set(ALAN)) if isinstance(olay, dict) else "olay değil")
    if not _sayi(olay["z"], 10 ** 14) or olay["e"] not in OLAY_TUR or olay["k"] not in KAYNAK or olay["a"] not in (0, 1):
        raise OlayDurdu("olay zamanı/türü/kaynağı sözlük dışı")
    if olay["t"] is not None and olay["t"] not in ADIM_TUR:
        raise OlayDurdu("adım türü sözlük dışı")
    if not isinstance(olay["s"], list) or not set(olay["s"]) <= set(HS.SINIF):
        raise OlayDurdu("sınıf kodu sözlük dışı")
    if olay["r"] is not None and olay["r"] not in HS.RET:
        raise OlayDurdu("ret türü sözlük dışı")
    for x in ("o", "i"):
        if olay[x] is not None and not _sayi(olay[x], NO_UST):
            raise OlayDurdu("numara alanı sayı değil: %s" % x)
    return True
