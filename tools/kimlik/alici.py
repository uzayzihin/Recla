import http.server,os,re,sys
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'gelen')
class H(http.server.BaseHTTPRequestHandler):
    def _c(self):
        self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Methods','PUT, OPTIONS');self.send_header('Access-Control-Allow-Headers','*');self.send_header('Access-Control-Allow-Private-Network','true')
    def do_OPTIONS(self):
        self.send_response(204);self._c();self.end_headers()
    def do_GET(self):
        base=os.path.dirname(D);yol=self.path.split('?')[0].lstrip('/') or 'al.html'
        f=os.path.normpath(os.path.join(base,yol))
        if not f.startswith(base) or not os.path.isfile(f): self.send_response(404);self.end_headers();return
        b=open(f,'rb').read();self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8' if f.endswith('.html') else 'application/octet-stream');self._c();self.end_headers();self.wfile.write(b)
    def do_PUT(self):
        n=re.sub(r'[^A-Za-z0-9_.-]','_',self.path.strip('/'))[:80] or 'x'
        l=int(self.headers.get('Content-Length',0));b=self.rfile.read(l)
        if l>15_000_000: self.send_response(413);self._c();self.end_headers();return
        open(os.path.join(D,n),'wb').write(b);self.send_response(200);self._c();self.end_headers();self.wfile.write(str(l).encode())
http.server.ThreadingHTTPServer(('127.0.0.1',8793),H).serve_forever()
