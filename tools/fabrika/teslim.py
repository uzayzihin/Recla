#!/usr/bin/env python3
"""G3 · Teslim kapısı (recla-bilinc #763 · Fabrika K2).

Tek iş: bir teslim gövdesini (kayıt yorumu, PR gövdesi, «gönder» sunumu) tarar; ölçülmemiş ya da kaynağı diskle tutmayan
teslimi RET eder. Kanca (kanca.py) `gh issue comment|close`, `gh pr create|merge|comment` gövdesini buradan geçirir.

RET kuralları:
  T1 gövdede ████ varken «DURUM: bitti» ya da kapanış ya da «gönder» sorusu
  T2 ders alıntısının yolu (`/…:N` ya da `$/…:N`, ters tırnak içinde) diskte yok
  T3 alıntı («…») o satırın ±3 satırında geçmiyor (okunamayan dosya RET değil, «OKUNAMADI» notu)
  T4 «bitti» ya da kapanış dayanaksız: gövdede ne «…» alıntı ne `yol:satır` var (kapanış yorumsuzsa da T4)
Dayanak (Kaynak İzi, AA, çıkış 0, 23 Kas):
  * AA · WeGOs99b Outreach #1 Email X · 00-ALTYAZI-en.vtt:609 «If any checks fail, fix it before you send.»
  * AA · 01M3RZCY AI Graph Engineering · 01-EKRAN.md:761-762 «Verification, security, compliance and approval gates stop
    being optional. They become part of the product itself.»
Ders kapsamıyor (bizim ekimiz): T1-T4 biçimi, ±3 satır payı, normalleştirme.

    python3 tools/fabrika/teslim.py <gövde dosyası> [--kapanis]     # 0 geçti · 3 RET
"""
import argparse
import pathlib
import re
import sys
import unicodedata

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import ortak as O  # noqa: E402

# DURUM satırı kendi satırında durur (kural: son satır `DURUM: …`); cümle içindeki «DURUM: bitti» anılmadır.
BITTI = re.compile(r"^[\W_]*DURUM:\s*\**\s*(?:bitti|tamam|tamamlandı|kapandı|kapandi|done)\b", re.I | re.M)
# Yalnız sunum (soru) biçimi; «gönder» sözünü anlatan metin sunum sayılmaz (23 Kas: #763 tasarım yorumu yanlış pozitifi).
GONDER = re.compile(r"\bgönder(?:elim|eyim|ilsin|ilsin mi|elim mi|eyim mi)?\s*\?|\bsend it\s*\?", re.I)
ATIF = re.compile(r"`(?P<yol>(?:/|\$/)[^`\n]+?):(?P<a>\d+)(?:-(?P<b>\d+))?`")
ALINTI = re.compile(r"«(?P<s>[^»\n]{4,})»")
PAY = 3


def _norm(s):
    s = unicodedata.normalize("NFKC", s).lower()
    return "".join(ch for ch in s if ch.isalnum())


def _yol(ham):
    return O.DOLAR_KOK / ham[2:] if ham.startswith("$/") else pathlib.Path(ham)


def atif_denetle(govde):
    """(ret listesi, not listesi): her `yol:satır` atfı ve ardından gelen ilk «alıntı» sınanır."""
    ret, notlar = [], []
    for m in ATIF.finditer(govde):
        yol, a = _yol(m["yol"]), int(m["a"])
        b = int(m["b"] or a)
        try:
            satirlar = yol.read_text(encoding="utf-8", errors="replace").splitlines()
        except FileNotFoundError:
            ret.append(f"T2 yol diskte yok: {m['yol']}:{m['a']}")
            continue
        except (PermissionError, IsADirectoryError, OSError) as e:
            notlar.append(f"OKUNAMADI {m['yol']} ({type(e).__name__}) · RET değil")
            continue
        if not (1 <= a <= len(satirlar)):
            ret.append(f"T3 satır dosyada yok: {m['yol']}:{a} (dosya {len(satirlar)} satır)")
            continue
        q = ALINTI.search(govde, m.end(), m.end() + 400)
        if not q:
            continue
        pencere = _norm("\n".join(satirlar[max(0, a - 1 - PAY): b + PAY]))
        parcalar = [p for p in re.split(r"…|\.\.\.", q["s"]) if len(_norm(p)) >= 4]
        eksik = [p.strip() for p in parcalar if _norm(p) not in pencere]
        if eksik:
            ret.append(f"T3 alıntı {m['yol']}:{a}-{b} (±{PAY}) satırlarında yok: «{eksik[0][:80]}»")
    return ret, notlar


def denetle(govde, kapanis=False):
    ret, notlar = atif_denetle(govde or "")
    # Ters tırnak içindeki ████ ve `DURUM: bitti` değer değil, anılmadır (kuralı anlatan metin).
    duz = re.sub(r"`[^`\n]*`", "", govde or "")
    bitti = bool(BITTI.search(duz)) or kapanis
    if O.KARE in duz and (bitti or GONDER.search(duz)):
        ret.insert(0, "T1 ████ (ölçülmemiş alan) varken «bitti» / kapanış / «gönder» sunuluyor: önce ölç ya da DURUM'u sürüyor yaz")
    if bitti and not (ALINTI.search(govde or "") or ATIF.search(govde or "")):
        ret.append("T4 «bitti» ya da kapanış dayanaksız: ders kimliği + `yol:satır` + «birebir» ya da The Reader'ın birebir sözü gerekir"
                   + (" (kapanış yorumsuz)" if kapanis and not (govde or "").strip() else ""))
    return ret, notlar


def main(argv=None):
    p = argparse.ArgumentParser(description="G3 teslim kapısı")
    p.add_argument("dosya")
    p.add_argument("--kapanis", action="store_true", help="kayıt kapanışı ya da birleştirme")
    a = p.parse_args(argv)
    try:
        govde = pathlib.Path(a.dosya).read_text(encoding="utf-8")
    except OSError as e:
        print(f"RET: gövde okunamadı ({e})", file=sys.stderr)
        return O.CIKIS_KULLANIM
    ret, notlar = denetle(govde, a.kapanis)
    for n in notlar:
        print("not:", n)
    if ret:
        print("TESLİM KAPISI RET:\n  " + "\n  ".join(ret), file=sys.stderr)
        return O.CIKIS_RET
    print("TESLİM KAPISI: geçti")
    return O.CIKIS_GEC


if __name__ == "__main__":
    sys.exit(main())
