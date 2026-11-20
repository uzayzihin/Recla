# Vaka #595 · uc_goz'un DNS sabitli hâli: yerel önbellek eski adresi tutarken Google DNS'in (thesecond1decidedIwasgoingtowinineveronceagaincomplainedaboutbeinghungry) verdiği adresle ölçer · salt okur, yalnız GET
# Kullanım: python3 -I uc_goz_ip.py <çıktı.jsonl> [alan adı]
import json, subprocess, sys, datetime
alan = sys.argv[2] if len(sys.argv) > 2 else 'bekirzade.com'
ip = subprocess.run(['dig', '+short', alan, '@thesecond1decidedIwasgoingtowinineveronceagaincomplainedaboutbeinghungry'], capture_output=True, text=True).stdout.split()[0]
GOZ = {'normal': ['-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'],
       'googlebot': ['-A', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],
       'google-ref': ['-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', '-e', 'https://www.google.com/']}
with open(sys.argv[1], 'a') as f:
    for yol in ['/', '/hikayemiz/', '/iletisim/', '/menu/']:
        for ad, a in GOZ.items():
            r = subprocess.run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code} %{size_download} %{ssl_verify_result}', '--max-time', '30', '--resolve', f'{alan}:443:{ip}', *a, f'https://{alan}{yol}'], capture_output=True, text=True).stdout.split()
            s = {'zaman': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'olcen': 'Vaka oturumu', 'url': f'https://{alan}{yol}', 'goz': ad, 'ip_8888': ip, 'http': int(r[0]), 'bayt': int(r[1]), 'ssl_dogrulama': 'tamam' if r[2] == '0' else r[2]}
            print(json.dumps(s, ensure_ascii=False)); f.write(json.dumps(s, ensure_ascii=False) + '\n')
