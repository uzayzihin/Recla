#!/usr/bin/env python3
"""Fabrika kapıları · ortak (recla-bilinc #761 #763 #766 #652 · alfa öncelik 21 «Fabrika kapıları»).

Yollar, desenler ve izin okuma TEK yerde durur. Kanca (kanca.py), jeton kapısı (jeton.py), teslim kapısı (teslim.py)
ve kapı sayacı (kapi_say.py) buradan okur. Yalnız standart kitaplık, ağ yok.

Dayanak (Kaynak İzi `kaynak_izi_sor.py`, AA, çıkış 0, 23 Kas):
  * AA · 01M3RZCY AI Graph Engineering · 01-EKRAN.md:755-756 «Hard limits on spend, API usage, system access»
  * aynı · 01-EKRAN.md:759-760 «Kill switch - pause or shut down the entire swarm, instantly»
  * aynı · 00-ALTYAZI-yerel.vtt:2752 «That kill switch must be easily accessible for you, for the admin, not for anyone.»
  * MIMARI §7 S5 «Ücretli deneme başlatmak; bütçe kapısız ücretli araç»
Ders kapsamıyor (bizim ekimiz): ücretli uç listesi, bayrak/izin yolları, izin satırı alanları, çıkış kodları.
"""
import datetime as DT
import json
import os
import pathlib
import re

DEPO = pathlib.Path(__file__).resolve().parents[2]

# Kapatma anahtarı: beaver/ortak.py ile AYNI bayrak (tek kırmızı düğme). Ortam yalnız sınamada başka yol gösterir.
DUR = pathlib.Path(os.environ.get("FABRIKA_DUR") or "~/.config/recla-orkestra/beaver-DUR").expanduser()
# Bütçe izni: The Reader'ın sözü olan ücretli uç satırları. Bu dosyaya yalnız insan yazar (kanca ajanın yazmasını keser).
IZIN = pathlib.Path(os.environ.get("FABRIKA_IZIN") or "~/.config/recla-orkestra/butce-izin.jsonl").expanduser()
BUTCE = pathlib.Path(os.environ.get("FABRIKA_BUTCE") or (DEPO / "tools" / "fabrika" / "butce.json"))
# `$/` ile başlayan ders yollarının kökü (teslim kapısı alıntı sınaması).
DOLAR_KOK = pathlib.Path(os.environ.get("FABRIKA_KOK") or "/Users/thereader/Documents/$")

KARE = "████"
CIKIS_GEC, CIKIS_KULLANIM, CIKIS_RET, CIKIS_OLCULEMEDI = 0, 2, 3, 4

# S5 · ücretli uç: ağ adresi ya da anahtar KULLANIMI (yalnız adı geçen metin değil; `grep api.openai.com` geçer).
UCRETLI_UC = re.compile(
    r"https?://(?:[\w-]+\.)*(?:api\.anthropic\.com|api\.openai\.com|api\.perplexity\.ai|serpapi\.com|api\.dataforseo\.com"
    r"|api\.stripe\.com|generativelanguage\.googleapis\.com|api\.semrush\.com|api\.elevenlabs\.io|api\.vapi\.ai"
    r"|api\.higgsfield\.ai|api\.resend\.com)", re.I)
ANAHTAR = re.compile(r"\$\{?[A-Z0-9_]*(?:API_KEY|SECRET_KEY)\b\}?|\bsk-(?:ant-|proj-|live_)[A-Za-z0-9_-]{8,}"
                     r"|Authorization:\s*Bearer\s+\S", re.I)
# S5 · ücretli deneme ve satın alma: tarayıcı ve masaüstü araçlarının girdisinde.
DENEME = re.compile(r"free trial|start (?:your |a |the )?(?:\d+[- ]day )?trial|\btrial\b.{0,20}\bstart|deneme(?:yi)? başlat"
                    r"|ücretsiz deneme|abone ol|\bsubscribe\b|satın al|\bpurchase\b|\bcheckout\b|ödemeyi tamamla"
                    r"|upgrade (?:to|plan|now)|planı yükselt", re.I)
TARAYICI_ARAC = re.compile(r"^mcp__(?:claude-in-chrome|Claude_Browser|computer-use|remote-devices)__", re.I)
UCRETLI_MCP = re.compile(r"higgsfield.*(?:generat|create|upscale|animate|edit)", re.I)

IZIN_KAYIT = re.compile(r"^https://github\.com/uzayzihin/recla-bilinc/issues/\d+#issuecomment-\d+$")


def simdi():
    return DT.datetime.now(DT.timezone.utc)


def izinler():
    """(satırlar, hata). Bir satır bile bozuksa hepsi geçersiz (fail-closed): hata dolu döner, satır listesi boş."""
    if not IZIN.exists():
        return [], None
    try:
        metin = IZIN.read_text(encoding="utf-8")
    except OSError as e:
        return [], f"izin dosyası okunamadı ({e})"
    out = []
    for no, s in enumerate(metin.splitlines(), 1):
        if not s.strip():
            continue
        try:
            o = json.loads(s)
            assert isinstance(o.get("desen"), str) and len(o["desen"]) >= 4, "desen"
            assert isinstance(o.get("soz"), str) and o["soz"].strip(), "soz (The Reader birebir)"
            assert IZIN_KAYIT.match(o.get("kayit_url") or ""), "kayit_url (recla-bilinc yorum adresi)"
            assert isinstance(o.get("tavan_usd"), (int, float)) and o["tavan_usd"] >= 0, "tavan_usd"
            bitis = DT.datetime.fromisoformat(re.sub(r"Z$", "+00:00", o["bitis"]))  # 3.11 öncesi «Z» okumaz
            assert bitis.tzinfo is not None, "bitis saat dilimli olmalı"
        except (ValueError, AssertionError, KeyError, TypeError) as e:
            return [], f"izin dosyası satır {no} bozuk ({e}) · bütün izinler geçersiz"
        o["_bitis"] = bitis
        out.append(o)
    return out, None


def izin_bul(metin):
    """Metni kapsayan, süresi dolmamış izin satırı; yoksa None. İkinci değer izin dosyası hatası."""
    satirlar, hata = izinler()
    if hata:
        return None, hata
    an = simdi()
    for o in satirlar:
        if o["desen"].lower() in metin.lower() and o["_bitis"] > an:
            return o, None
    return None, None


def butce_oku(kiraci):
    """butce.json → kiracı satırı. Yoksa ya da bozuksa None (çağıran fail-closed davranır)."""
    try:
        d = json.loads(BUTCE.read_text(encoding="utf-8"))
        return d["kiracilar"][kiraci]
    except (OSError, ValueError, KeyError, TypeError):
        return None


def dur_yaz(neden):
    """Kapatma anahtarını açar (bayrağı yazar). Ajan bayrağı AÇABİLİR, kaldıramaz (kaldırma kancada RET)."""
    DUR.parent.mkdir(parents=True, exist_ok=True)
    with open(DUR, "a", encoding="utf-8") as f:
        f.write(json.dumps({"an": simdi().isoformat(), "neden": neden, "yazan": "tools/fabrika"}, ensure_ascii=False) + "\n")
