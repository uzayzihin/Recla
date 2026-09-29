#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Canlı nabız · YEREL ölçüm sunucusu (fiş 20260929-1710 Aşama 1b). Yayın değil: Supabase Realtime'ın yerine SSE ile aynı nabzı
sayfaya taşır; eylemden sayfaya gecikme bununla ölçülür. Gözcüyü kendi içinde koşturur (tek süreç; kapanınca ikisi de durur).

  python3 yerel.py [--port 8765] [--kok <dizin: canli.js + ornek.html>]
  GET /            ornek.html      GET /canli.js      GET /akis   (text/event-stream; her nabız bir "data:" satırı)
  GET /olcum       sayfanın ölçtüğü gecikmeleri POST ile bırakır (JSON), GET son değeri döndürür (ölçüm betiği okur)
"""
import argparse
import json
import pathlib
import queue
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

_BURASI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(_BURASI))

ABONE = []
ABONE_KILIT = threading.Lock()
SON = {"nabiz": None, "olcum": None}


class Yayin:
    """Gözcünün taşıması: her nabzı bütün SSE abonelerine iletir."""

    def gonder(self, nb):
        SON["nabiz"] = nb
        veri = json.dumps(nb, ensure_ascii=False, separators=(",", ":"))
        with ABONE_KILIT:
            for q in list(ABONE):
                q.put(veri)
        return True


def gozcu_dongusu():
    import gozcu as GZ
    g = GZ.Gozcu(Yayin())
    while True:
        try:
            g.tik()
        except Exception as e:                     # kapı durdurursa nabız gitmez; sunucu ayakta kalır, sebep basılır
            print("gözcü: %s" % type(e).__name__, file=sys.stderr)
        time.sleep(GZ.DONGU_SN)


class Isleyici(BaseHTTPRequestHandler):
    kok = _BURASI

    def log_message(self, *a):
        pass

    def _dosya(self, ad, tur):
        try:
            veri = (self.kok / ad).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", tur)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(veri)

    def do_GET(self):
        self.path = self.path.split("?", 1)[0]
        if self.path in ("/", "/index.html"):
            return self._dosya("ornek.html", "text/html; charset=utf-8")
        if self.path == "/canli.js":
            return self._dosya("canli.js", "text/javascript; charset=utf-8")
        if self.path == "/olcum":
            veri = json.dumps(SON["olcum"]).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(veri)
            return
        if self.path != "/akis":
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        q = queue.Queue()
        with ABONE_KILIT:
            ABONE.append(q)
        try:
            if SON["nabiz"]:                       # ilk okuma: istemci bunu gecikme örneği saymaz (event: son)
                self.wfile.write(("event: son\ndata: %s\n\n" % json.dumps(SON["nabiz"], ensure_ascii=False,
                                                                          separators=(",", ":"))).encode("utf-8"))
            else:
                self.wfile.write(b": baglandi\n\n")
            self.wfile.flush()
            while True:
                try:
                    veri = q.get(timeout=15)
                    self.wfile.write(("data: %s\n\n" % veri).encode("utf-8"))
                except queue.Empty:
                    self.wfile.write(b": yasam\n\n")
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            with ABONE_KILIT:
                if q in ABONE:
                    ABONE.remove(q)

    def do_POST(self):
        if self.path.split("?", 1)[0] != "/olcum":
            return self.send_error(404)
        n = int(self.headers.get("Content-Length") or 0)
        try:
            SON["olcum"] = json.loads(self.rfile.read(min(n, 65536)) or b"null")
        except ValueError:
            return self.send_error(400)
        self.send_response(204)
        self.end_headers()


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--kok", default=str(_BURASI))
    a = p.parse_args(argv)
    Isleyici.kok = pathlib.Path(a.kok)
    threading.Thread(target=gozcu_dongusu, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", a.port), Isleyici).serve_forever()


if __name__ == "__main__":
    main()
