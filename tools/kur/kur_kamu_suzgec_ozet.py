#!/usr/bin/env python3
"""Kamu süzgeci özet listesi: tools/kur/kamu-suzgec-ozet.json (KİKS §EN5 · ham içerik dosyaya yazılmaz)

Kaynak: tools/kur/cevap-dayanak.json (kimlik → klasör → alıntı). Dosyaya yalnız sha256 özetinin ilk 16 hanesi yazılır:
  baslik  klasör yolunun son üç adının (2+ kelime) kelime dizisi özeti + kelime sayıları (sayfada aynı uzunlukta pencere aranır)
  alti    her alıntının ardışık 6 kelimelik dizilerinin özeti
Kelime = küçük harf (en) harf/rakam/kesme dizisi, aralarında tek boşluk. test/developers-metin.test.mjs aynı normalleştirmeyle sınar.

  python3 tools/kur/kur_kamu_suzgec_ozet.py              # kaynaktan yeniden yazar (yalnız yerelde; ham kaynak gerekir)
  python3 tools/kur/kur_kamu_suzgec_ozet.py --kaynakla    # dosya kaynakla aynı mı (yalnız yerelde; fark varsa çıkış 1)
  python3 tools/kur/kur_kamu_suzgec_ozet.py --sina        # YALNIZ özet dosyasını sınar (ham kaynak okunmaz; CI/test bunu koşar):
                                                          # 16 haneli küçük hex · sıralı · tekil · boş değil · kelime sayıları ≥ 2
"""
import hashlib, json, pathlib, re, sys

KOK = pathlib.Path(__file__).resolve().parent
KAYNAK = KOK / 'cevap-dayanak.json'
DOSYA = KOK / 'kamu-suzgec-ozet.json'
ATLA = {'ai automation', 'live captions screens'}


def kelimeler(x):
    return re.findall(r"[^\W_]+(?:'[^\W_]+)*", x.lower())


def ozet(w):
    return hashlib.sha256(' '.join(w).encode('utf-8')).hexdigest()[:16]


def uret():
    d = json.loads(KAYNAK.read_text(encoding='utf-8'))['kimlikler']
    bas, n, alti = set(), set(), set()
    for v in d.values():
        for ad in (v.get('klasor') or '').split('/')[-3:]:
            w = kelimeler(re.sub(r'^\(\d+\)\s*|^\d+\.\s*', '', ad))
            if len(w) >= 2 and ' '.join(w) not in ATLA:
                bas.add(ozet(w)); n.add(len(w))
        for a in v.get('alinti') or []:
            w = kelimeler(a.get('metin') or '')
            alti.update(ozet(w[i:i + 6]) for i in range(len(w) - 5))
    return {'_not': 'sha256 ilk 16 hane; ham metin yok · üretici tools/kur/kur_kamu_suzgec_ozet.py',
            'baslik_kelime': sorted(n), 'baslik': sorted(bas), 'alti': sorted(alti)}


def sina(d):
    s = []
    for ad in ('baslik', 'alti'):
        x = d.get(ad) or []
        if not x: s.append(f'{ad} boş')
        if any(not re.fullmatch(r'[0-9a-f]{16}', h) for h in x): s.append(f'{ad}: 16 haneli hex olmayan satır')
        if x != sorted(set(x)): s.append(f'{ad}: sırasız ya da yinelenen')
    n = d.get('baslik_kelime') or []
    if not n or any(not isinstance(k, int) or k < 2 for k in n) or n != sorted(set(n)): s.append('baslik_kelime bozuk')
    return s


if __name__ == '__main__':
    if '--sina' in sys.argv:   # ham kaynak açılmaz
        d = json.loads(DOSYA.read_text(encoding='utf-8'))
        s = sina(d)
        print(f"baslik {len(d.get('baslik') or [])} · alti {len(d.get('alti') or [])} · sorun {len(s)}" + ''.join('\n  ' + x for x in s))
        sys.exit(1 if s else 0)
    yeni = uret()
    if '--kaynakla' in sys.argv:
        eski = json.loads(DOSYA.read_text(encoding='utf-8')) if DOSYA.is_file() else {}
        print(f"baslik {len(yeni['baslik'])} · alti {len(yeni['alti'])} · eşit {eski == yeni}")
        sys.exit(0 if eski == yeni else 1)
    DOSYA.write_text(json.dumps(yeni, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"{DOSYA.name}: baslik {len(yeni['baslik'])} · alti {len(yeni['alti'])}")
