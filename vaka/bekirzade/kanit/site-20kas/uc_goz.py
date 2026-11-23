# Vaka #595 · bekirzade.com'u üç gözle ölçer (normal ziyaretçi, Googlebot, Google'dan gelen) · salt okur, yalnız GET
# Kullanım: python3 -I uc_goz.py <çıktı.jsonl> [alan adı]
import json, sys, urllib.request, urllib.error, datetime
GOZ = {'normal': {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'},
       'googlebot': {'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'},
       'google-ref': {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Referer': 'https://www.google.com/'}}
alan = sys.argv[2] if len(sys.argv) > 2 else 'bekirzade.com'
with open(sys.argv[1], 'a') as f:
    for yol in ['/', '/hikayemiz/', '/iletisim/']:
        for ad, h in GOZ.items():
            try:
                r = urllib.request.urlopen(urllib.request.Request(f'https://{alan}{yol}', headers=h), timeout=30); kod, govde = r.status, r.read()
            except urllib.error.HTTPError as e: kod, govde = e.code, e.read()
            except Exception as e: kod, govde = None, b''
            s = {'zaman': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'olcen': 'Vaka oturumu thesecond1decidedIwasgoingtowinineveronceagaincomplainedaboutbeinghungry', 'url': f'https://{alan}{yol}', 'goz': ad, 'http': kod, 'bayt': len(govde), 'baslik': (govde.split(b'<title>')[1].split(b'</title>')[0].decode('utf8', 'replace').strip() if b'<title>' in govde else None)}
            print(json.dumps(s, ensure_ascii=False)); f.write(json.dumps(s, ensure_ascii=False) + '\n')
