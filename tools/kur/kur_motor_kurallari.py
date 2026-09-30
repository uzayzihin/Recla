# S14-2 deneme 4 (şef 99c107ce · 30 Eyl) · robot kartı › Kurallar'ın verisi · YALNIZ PROTOTİP
# Doğrulayıcı (dogrula:S14-2:k:1 ÇÜRÜTEN 3): önizlemede /prototip/motor-kurallari.json 404 → "Kurallar okunamadı"; canlıdaki kural içeriği ölçülmemişti.
# Bu üretici canlının kendi okuduğu listeyi okur: motor_kurallari() (0066 · 0067 · 0076), anon anahtarla, GET, SALT OKUMA (stable security definer
# select; canlı /app Kurallar sekmesi her ziyaretçide aynı çağrıyı yapar). Adres ve anon anahtar origin/main app/index.html'den (= https://recla.app/app).
# Çıktı: prototip/motor-kurallari.json {kaynak, alinma, sorgu, satir, sha256, satirlar}. P'nin Kurallar paneli bu dosyayı basar (tek_app.src.js motorKurallari);
# motor eşlemesi canlıdaki gibi (RC_MOTOR_ESLEME). Dosya bir anlık kopyadır: canlıdaki liste değişirse --sina farkı söyler, yeniden basılır.
# python3 tools/kur/kur_motor_kurallari.py [--sina]
import datetime, hashlib, json, pathlib, re, subprocess, sys, urllib.request

K = pathlib.Path(__file__).resolve().parents[2]
CIKTI = K / 'prototip/motor-kurallari.json'


def canli_oku():
    app = subprocess.run(['git', '-C', str(K), 'show', 'origin/main:app/index.html'], check=True, capture_output=True, text=True).stdout
    url = re.search(r'SUPABASE_URL:\s*"([^"]+)"', app).group(1)
    key = re.search(r'SUPABASE_ANON_KEY:\s*"([^"]+)"', app).group(1)
    req = urllib.request.Request(url + '/rest/v1/rpc/motor_kurallari', method='GET',
                                 headers={'apikey': key, 'Authorization': 'Bearer ' + key, 'Accept': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=30).read())


def ozet(satirlar):
    return hashlib.sha256(json.dumps(satirlar, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


if __name__ == '__main__':
    satirlar = canli_oku()
    assert isinstance(satirlar, list) and satirlar and all({'engine', 'section', 'heading', 'ozet', 'tur'} <= set(x) for x in satirlar), 'beklenmeyen yanıt'
    if '--sina' in sys.argv[1:]:
        d = json.loads(CIKTI.read_text())
        esit = d['sha256'] == ozet(satirlar)
        print(f"canlı {len(satirlar)} satır {ozet(satirlar)[:12]} · dosya {d['satir']} satır {d['sha256'][:12]} ({d['alinma']}) · {'aynı' if esit else 'FARKLI'}")
        sys.exit(0 if esit else 1)
    simdi = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3)))
    ay = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][simdi.month - 1]
    d = {'kaynak': f'canlı veritabanından kopya · {simdi.day} {ay} {simdi:%H:%M}', 'alinma': simdi.isoformat(timespec='seconds'),
         'sorgu': 'motor_kurallari() · anon · GET · salt okuma (canlı /app Kurallar sekmesinin çağrısı)', 'satir': len(satirlar), 'sha256': ozet(satirlar), 'satirlar': satirlar}
    CIKTI.write_text(json.dumps(d, ensure_ascii=False, indent=0) + '\n')
    say = {}
    for x in satirlar: say[x['engine']] = say.get(x['engine'], 0) + 1
    print(f"{CIKTI.relative_to(K)} · {len(satirlar)} satır · {d['sha256'][:12]} · {say}")
