#!/usr/bin/env python3
# test/proxy.py — deploy ÖNCESİ gerçek site duman testi için yerel CORS proxy'si.
# smoke-live.html sayfası tarayıcıdan dış siteye fetch atamaz (CORS); bu proxy
# siteyi sunucu tarafında indirir, gövdeyi + üst veriyi X-Proxy-* başlıklarıyla
# aynı origin'den geri verir. Ağ hatası (DNS/SSL/timeout) gövde DEĞİL,
# X-Proxy-Error başlığı olarak döner — audit.js'in "unreachable" yolu böyle
# tetiklenir. Çalıştır: python3 test/proxy.py  (port 8932)
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

MAX_BYTES = 2 * 1024 * 1024
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0 Safari/537.36")


def h(s):  # başlık değerleri latin-1 olmalı
    return str(s).encode("ascii", "replace").decode("ascii")[:300]


class Proxy(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header(
            "Access-Control-Expose-Headers",
            "X-Proxy-Status, X-Proxy-Final-Url, X-Proxy-Content-Type, X-Proxy-Error",
        )

    def do_GET(self):
        p = urlparse(self.path)
        url = (parse_qs(p.query).get("url") or [""])[0]
        if p.path != "/fetch" or not url:
            self.send_response(404)
            self._cors()
            self.end_headers()
            return
        try:
            req = urllib.request.Request(url, headers={
                "User-Agent": UA,
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.5",
            })
            with urllib.request.urlopen(req, timeout=15) as r:
                body = r.read(MAX_BYTES)
                self.send_response(200)
                self._cors()
                self.send_header("X-Proxy-Status", h(r.status))
                self.send_header("X-Proxy-Final-Url", h(r.geturl()))
                self.send_header("X-Proxy-Content-Type", h(r.headers.get("Content-Type", "")))
                self.send_header("Content-Type", "application/octet-stream")
                self.end_headers()
                self.wfile.write(body)
        except urllib.error.HTTPError as e:
            body = b""
            try:
                body = e.read(65536)
            except Exception:
                pass
            self.send_response(200)
            self._cors()
            self.send_header("X-Proxy-Status", h(e.code))
            self.send_header("X-Proxy-Final-Url", h(url))
            self.send_header("X-Proxy-Content-Type", h(e.headers.get("Content-Type", "") if e.headers else ""))
            self.send_header("Content-Type", "application/octet-stream")
            self.end_headers()
            self.wfile.write(body)
        except Exception as e:  # DNS, SSL, timeout → ağ hatası
            self.send_response(200)
            self._cors()
            self.send_header("X-Proxy-Error", h(type(e).__name__ + ": " + str(e)))
            self.end_headers()


if __name__ == "__main__":
    HTTPServer(("127.0.0.1", 8932), Proxy).serve_forever()
