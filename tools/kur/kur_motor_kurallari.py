# S14-2 deneme 4 (şef 99c107ce · 30 Eyl) · robot kartı › Kurallar'ın verisi · YALNIZ PROTOTİP
# Doğrulayıcı (dogrula:S14-2:k:1 ÇÜRÜTEN 3): önizlemede /prototip/motor-kurallari.json 404 → "Kurallar okunamadı"; canlıdaki kural içeriği ölçülmemişti.
# Bu üretici canlının kendi okuduğu listeyi okur: motor_kurallari() (0066 · 0067 · 0076), anon anahtarla, GET, SALT OKUMA (stable security definer
# select; canlı /app Kurallar sekmesi her ziyaretçide aynı çağrıyı yapar). Adres ve anon anahtar origin/main app/index.html'den (= https://recla.app/app).
# Çıktı: prototip/motor-kurallari.json {kaynak, alinma, sorgu, satir, sha256, satirlar}. P'nin Kurallar paneli bu dosyayı basar (tek_app.src.js motorKurallari);
# motor eşlemesi canlıdaki gibi (RC_MOTOR_ESLEME). Dosya bir anlık kopyadır: canlıdaki liste değişirse --sina farkı söyler, yeniden basılır.
# Kelime: yayımlanan dosyada "müşteri" 0. Her geçiş anlamına göre (iş ortağı · aday · alıcı, kur_kelime ile aynı dil) satır satır
# tools/kur/f5_kurallar.json tablosundan çevrilir; tablo canlı satırların sha256'sına bağlıdır. 'sha256' canlı (ham) satırların özeti
# kalır (--sina canlıyla bunu karşılaştırır), 'gorunum_sha256' dosyadaki çevrilmiş satırların özetidir.
# python3 tools/kur/kur_motor_kurallari.py [--sina]   (ağ: canlıdan okur)
# python3 tools/kur/kur_motor_kurallari.py --yerel     (ağ yok: dosyadaki ham kopyayı aynı tabloyla çevirir; çevrilmişse doğrular)
# python3 tools/kur/kur_motor_kurallari.py --sina-yerel  (kırmızı/yeşil, ağ yok, yazmaz)
import copy, datetime, hashlib, json, pathlib, re, subprocess, sys, urllib.request

K = pathlib.Path(__file__).resolve().parents[2]
CIKTI = K / 'prototip/motor-kurallari.json'
TABLO = K / 'tools/kur/f5_kurallar.json'
SOZ = re.compile(r'(?i)m[üu]şt(?:er|(?![a-zçğıöşü]))|MÜŞT')


class KelimeDurdu(SystemExit):
    pass


def kalan(satirlar):
    return sum(len(SOZ.findall(v)) for x in satirlar for v in x.values() if isinstance(v, str))


def uygula(satirlar, tablo):
    """Tablonun her satırı: satır no · alan · kaynak_kelime → yeni_kelime (alandaki ilk geçiş, sırayla). Eşleşmeyen satır ya da
    çeviriden sonra kalan söz → durur, yazılmaz."""
    y = copy.deepcopy(satirlar)
    for t in tablo:
        if not (0 <= t['satir'] < len(y)) or t['kaynak_kelime'] not in str(y[t['satir']].get(t['alan'], '')):
            raise KelimeDurdu(f"kelime tablosu eşleşmiyor: satır {t['satir']} {t['alan']} {t['kaynak_kelime']!r}. YAZILMADI")
        y[t['satir']][t['alan']] = y[t['satir']][t['alan']].replace(t['kaynak_kelime'], t['yeni_kelime'], 1)
    if kalan(y):
        raise KelimeDurdu(f'kelime tablosundan sonra {kalan(y)} "müşteri" kaldı (tabloya satır eklenmeli). YAZILMADI')
    return y


def gorunum(satirlar):
    kt = json.loads(TABLO.read_text())
    if kt['motor_sha256'] != ozet(satirlar):
        raise KelimeDurdu(f"canlı satırlar değişmiş ({ozet(satirlar)[:12]} ≠ tablo {kt['motor_sha256'][:12]}): kelime tablosu yeniden karar ister. YAZILMADI")
    return uygula(satirlar, kt['satirlar'])


def yaz(d):
    CIKTI.write_text(json.dumps(d, ensure_ascii=False, indent=0) + '\n')


def sina_yerel():
    kt = json.loads(TABLO.read_text())
    d = json.loads(CIKTI.read_text())
    ok = []
    ok.append(('dosyada "müşteri" 0', kalan(d['satirlar']) == 0))
    ok.append(('dosya özeti = gorunum_sha256', d.get('gorunum_sha256') == ozet(d['satirlar'])))
    ok.append(('ham özet tabloya bağlı', d['sha256'] == kt['motor_sha256']))
    sahte = [{'engine': 'x', 'section': '§1', 'heading': 'Başlık', 'ozet': 'gelen müşteri ve müşteriler', 'tur': 'bölüm'}]
    tablo = [{'satir': 0, 'alan': 'ozet', 'kaynak_kelime': 'müşteri ', 'yeni_kelime': 'alıcı '}]
    def durur(f):
        try:
            f(); return False
        except KelimeDurdu:
            return True
    ok.append(('KIRMIZI tabloda olmayan geçiş durur', durur(lambda: uygula(sahte, tablo))))
    ok.append(('KIRMIZI eşleşmeyen tablo satırı durur', durur(lambda: uygula(sahte, [{'satir': 0, 'alan': 'ozet', 'kaynak_kelime': 'yok', 'yeni_kelime': 'x'}]))))
    ok.append(('KIRMIZI canlı özeti tabloya uymuyor durur', durur(lambda: gorunum(sahte))))
    ok.append(('YEŞİL tam tablo', uygula(sahte, tablo + [{'satir': 0, 'alan': 'ozet', 'kaynak_kelime': 'müşteriler', 'yeni_kelime': 'alıcılar'}])[0]['ozet'] == 'gelen alıcı ve alıcılar'))
    for ad, v in ok:
        print(('  geçti ' if v else '  KALDI ') + ad)
    print(f"kur_motor_kurallari --sina-yerel: {sum(v for _, v in ok)}/{len(ok)}")
    return all(v for _, v in ok)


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
    if '--sina-yerel' in sys.argv[1:]:
        sys.exit(0 if sina_yerel() else 1)
    if '--yerel' in sys.argv[1:]:
        d = json.loads(CIKTI.read_text())
        if ozet(d['satirlar']) == d['sha256']:          # ham kopya: aynı tabloyla çevrilir
            d['satirlar'] = gorunum(d['satirlar']); d['gorunum_sha256'] = ozet(d['satirlar']); yaz(d)
            print(f"{CIKTI.relative_to(K)} · çevrildi · {d['satir']} satır · ham {d['sha256'][:12]} · görünüm {d['gorunum_sha256'][:12]} · kalan 0")
        elif d.get('gorunum_sha256') == ozet(d['satirlar']) and not kalan(d['satirlar']):
            print(f"{CIKTI.relative_to(K)} · zaten çevrilmiş · görünüm {d['gorunum_sha256'][:12]} · kalan 0")
        else:
            sys.exit('dosya ne ham kopya ne çevrilmiş görünüm: canlıdan yeniden basılmalı')
        sys.exit(0)
    satirlar = canli_oku()
    assert isinstance(satirlar, list) and satirlar and all({'engine', 'section', 'heading', 'ozet', 'tur'} <= set(x) for x in satirlar), 'beklenmeyen yanıt'
    if '--sina' in sys.argv[1:]:
        d = json.loads(CIKTI.read_text())
        esit = d['sha256'] == ozet(satirlar) and d.get('gorunum_sha256') == ozet(d['satirlar']) == ozet(gorunum(satirlar))
        print(f"canlı {len(satirlar)} satır {ozet(satirlar)[:12]} · dosya {d['satir']} satır {d['sha256'][:12]} ({d['alinma']}) · {'aynı' if esit else 'FARKLI'}")
        sys.exit(0 if esit else 1)
    simdi = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=3)))
    ay = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][simdi.month - 1]
    d = {'kaynak': f'canlı veritabanından kopya · {simdi.day} {ay} {simdi:%H:%M}', 'alinma': simdi.isoformat(timespec='seconds'),
         'sorgu': 'motor_kurallari() · anon · GET · salt okuma (canlı /app Kurallar sekmesinin çağrısı)', 'satir': len(satirlar), 'sha256': ozet(satirlar)}
    d['satirlar'] = gorunum(satirlar); d['gorunum_sha256'] = ozet(d['satirlar'])
    yaz(d)
    say = {}
    for x in satirlar: say[x['engine']] = say.get(x['engine'], 0) + 1
    print(f"{CIKTI.relative_to(K)} · {len(satirlar)} satır · {d['sha256'][:12]} · {say}")
