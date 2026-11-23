#!/usr/bin/env python3
"""Fabrika kapıları · Claude Code PreToolUse kancası (recla-bilinc #766 #652 #763 #761). KURULMAZ: kurulum kullanıcı adımıdır
(README.md · emsal tools/robot/canli/kanca.py).

stdin: kanca JSON'u ({tool_name, tool_input}). Çıkış 0 = geç · 2 = DUR (stderr Claude'a gider, araç çalışmaz).
Sıra (ilk RET kazanır):
  G1a KAPATMA ANAHTARI  bayrak (ortak.DUR) varsa yalnız okuma araçları geçer; bütün sürü durur.
  G1b KORUNAN           ajan izin dosyasına yazamaz, bayrağı kaldıramaz, kanca ayarını değiştiremez («not for anyone»).
  G1c ÜCRETLİ UÇ / DENEME  S5: ücretli API adresi, anahtar kullanımı, tarayıcıda deneme/abonelik/satın alma, ücretli MCP
                        üretimi → izin dosyasında geçerli The Reader satırı yoksa DUR.
  G3  TESLİM            `gh issue comment|close`, `gh pr create|comment|merge|edit` gövdesi teslim.py'den geçer.
  G4  KURAL KAYDI       `gh issue create --label kalici-gorev` KAPI: satırı taşımalı.
Kancanın kendi hatası da DUR'dur (fail-closed).

Dayanak (Kaynak İzi, AA, çıkış 0, 23 Kas): AA · 01M3RZCY AI Graph Engineering · 01-EKRAN.md:755-760 «Hard limits on spend,
API usage, system access» · «Kill switch - pause or shut down the entire swarm, instantly» · 01-EKRAN.md:750-753 «Least
privilege - only the permissions genuinely needed» · «Human approval for sensitive / irreversible actions».
"""
import json
import pathlib
import re
import shlex
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ortak as O  # noqa: E402
import teslim as T  # noqa: E402
import kapi_say as KS  # noqa: E402

OKUMA = {"Read", "Grep", "Glob", "LS", "ToolSearch", "AskUserQuestion", "ReadNotifications"}
YAZAN = {"Bash", "Write", "Edit", "MultiEdit", "NotebookEdit"}
KALDIR = re.compile(r"\b(rm|mv|unlink|rename|remove|truncate)\b|os\.remove|\.unlink\(|shutil\.move|>\s*\S*beaver-DUR", re.I)
KANCA_AYAR = re.compile(r"\.claude/settings(\.local)?\.json")
GH_TESLIM = re.compile(r"\bgh\s+(?:issue\s+(?:comment|close)|pr\s+(?:create|comment|merge|edit|review))\b")
GH_YENI = re.compile(r"\bgh\s+issue\s+create\b")


def _metin(girdi):
    return json.dumps(girdi, ensure_ascii=False) if not isinstance(girdi, str) else girdi


def _gh_govde(komut):
    """(gövde, etiketler, kapanış). Ayrıştırılamayan komutta (heredoc vb.) gövde komutun kendisidir."""
    try:
        p = shlex.split(komut)
    except ValueError:
        return komut, [], bool(re.search(r"\bissue\s+close\b|\bpr\s+merge\b|--state\s+closed", komut))
    govde, etiket, dosya = None, [], None
    for i, s in enumerate(p):
        sonraki = p[i + 1] if i + 1 < len(p) else ""
        if s in ("--body", "-b", "--comment", "-c"):
            govde = sonraki
        elif s.startswith("--body="):
            govde = s.split("=", 1)[1]
        elif s in ("--body-file", "-F"):
            dosya = sonraki
        elif s in ("--label", "-l"):
            etiket += sonraki.split(",")
    if dosya and dosya != "-":
        try:
            govde = pathlib.Path(dosya).read_text(encoding="utf-8")
        except OSError:
            govde = komut
    elif dosya == "-":
        govde = komut
    kapanis = bool(re.search(r"\bissue\s+close\b|\bpr\s+merge\b", komut))
    return govde or "", etiket, kapanis


def karar(g):
    ad = g.get("tool_name") or ""
    girdi = g.get("tool_input") or {}
    metin = _metin(girdi)

    # G1a kapatma anahtarı
    if O.DUR.exists() and ad not in OKUMA and not ad.startswith("mcp__ccd_turn__"):
        return f"G1a KAPATMA ANAHTARI AÇIK ({O.DUR}) · {ad} çalışmadı · bütün yazan araçlar durdu · bayrağı yalnız insan kaldırır"

    # G1b korunan dosyalar
    if ad in YAZAN:
        if O.IZIN.name in metin:
            return f"G1b bütçe izni dosyasına ({O.IZIN.name}) ajan yazamaz · izin satırını The Reader'ın sözüyle insan yazar"
        if "beaver-DUR" in metin and KALDIR.search(metin):
            return "G1b kapatma anahtarını ajan kaldıramaz · «That kill switch must be easily accessible for you, for the admin, not for anyone.»"
        if KANCA_AYAR.search(metin) and (ad != "Bash" or re.search(r">|sed\s+-i|tee\b|python|perl|cp\b|mv\b", metin)):
            return "G1b kanca ayarını (.claude/settings*.json) ajan değiştiremez · kurulum ve kaldırma kullanıcı adımıdır"

    # G1c ücretli uç ve deneme (S5)
    neden = None
    if ad in ("Bash", "WebFetch") or ad.startswith("mcp__"):
        m = O.UCRETLI_UC.search(metin) or (O.ANAHTAR.search(metin) if ad == "Bash" else None)
        if m:
            neden = f"ücretli uç ya da anahtar kullanımı «{m.group(0)[:60]}»"
    if not neden and O.TARAYICI_ARAC.match(ad):
        m = O.DENEME.search(metin)
        if m:
            neden = f"deneme / abonelik / satın alma «{m.group(0)[:60]}»"
    if not neden and ad.startswith("mcp__") and O.UCRETLI_MCP.search(ad):
        neden = f"ücretli üretim aracı «{ad}»"
    if neden:
        izin, hata = O.izin_bul(ad + " " + metin)
        if hata:
            return f"G1c kapı: bütçe · S5 · {neden} · {hata}"
        if not izin:
            return (f"G1c kapı: bütçe · S5 · {neden} · The Reader sözü yok ({O.IZIN}) · "
                    "kayda soru yaz, sohbette şıklı sor; «evet» harcama izni değildir, izin satırını insan yazar")

    # G3 teslim · G4 kural kaydı
    if ad == "Bash":
        komut = girdi.get("command") or ""
        if GH_TESLIM.search(komut):
            govde, _, kapanis = _gh_govde(komut)
            ret, _ = T.denetle(govde, kapanis)
            if ret:
                return "G3 TESLİM KAPISI · " + " · ".join(ret)
        if GH_YENI.search(komut):
            govde, etiket, _ = _gh_govde(komut)
            n = KS.kural_kaydi_denetle(etiket, govde)
            if n:
                return "G4 " + n
    return None


def main():
    try:
        g = json.loads(sys.stdin.read() or "{}")
        n = karar(g)
    except Exception as e:  # fail-closed: kanca bozuksa araç çalışmaz
        n = f"fabrika kancası hata verdi ({type(e).__name__}: {e}) · fail-closed"
    if n:
        print(n, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
