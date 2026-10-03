#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Canlı nabız · Claude Code kancası (fiş 20260929-1710 Aşama 1b). KURULMAZ: kurulum kullanıcı adımıdır (README · PR gövdesi).

Olaylar: PostToolUse · PostToolUseFailure (araç çağrısı bitti) · SubagentStop (asistan robotu durdu) · Stop (oturum durdu).
stdin'deki kanca JSON'u → olay.py şemasıyla tek satır → yerel kuyruk (RECLA_CANLI_KUYRUK, varsayılan ~/.recla/canli/olay.jsonl,
izin 600, O_APPEND). Yayın gözcünün işi (gozcu.py): kanca AĞA ÇIKMAZ, sır taşımaz, hiçbir şey basmaz, her durumda 0 ile çıkar
(Claude'u asla durdurmaz; "async": true ile de bekletmez). Komut, yol, içerik kuyruğa girmez: girdi yalnız sınıflayıcıya gider.
Kuyrukta tek yerel alan _yol vardır (dökümün yolu: gözcü oturumu role eşler); yayın biçimi onu atar.
"""
import json
import os
import pathlib
import sys
import time

_BURASI = pathlib.Path(__file__).resolve().parent
KUYRUK = pathlib.Path(os.environ.get("RECLA_CANLI_KUYRUK") or (pathlib.Path.home() / ".recla" / "canli" / "olay.jsonl"))


def olay_yap(g, simdi_ms):
    sys.path.insert(0, str(_BURASI))
    import olay as OL
    ad = g.get("hook_event_name")
    oturum = g.get("session_id")
    if ad in ("PostToolUse", "PostToolUseFailure"):
        hata = ad == "PostToolUseFailure"
        icerik = g.get("error") if hata else g.get("tool_response")
        if not isinstance(icerik, (str, list)):
            icerik = json.dumps(icerik, ensure_ascii=False)[:2000] if icerik is not None else ""
        o = OL.arac_olayi(simdi_ms, g.get("tool_name"), g.get("tool_input"), hata, icerik, oturum, g.get("tool_use_id"), "kanca")
    elif ad == "SubagentStop":
        o = OL.durma_olayi(simdi_ms, "ajan_bitti", oturum, "kanca", asistan=True)
    elif ad == "Stop":
        o = OL.durma_olayi(simdi_ms, "oturum_durdu", oturum, "kanca")
    else:
        return None
    OL.olay_kapisi(o)
    o["_yol"] = g.get("transcript_path") if isinstance(g.get("transcript_path"), str) else None
    return o


def yaz(o, kuyruk=KUYRUK):
    kuyruk.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd = os.open(str(kuyruk), os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)
    try:
        os.write(fd, (json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8"))
    finally:
        os.close(fd)


def main():
    try:
        g = json.loads(sys.stdin.read() or "{}")
        o = olay_yap(g, int(time.time() * 1000)) if isinstance(g, dict) else None
        if o:
            yaz(o)
    except Exception:          # kanca Claude'u asla durdurmaz: her hata sessiz
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
