#!/usr/bin/env python3
"""Kamu süzgeci özet listesi: tools/kur/kamu-suzgec-ozet.json (KİKS §EN5 · ham içerik dosyaya yazılmaz)

Kaynak: tools/kur/cevap-dayanak.json (kimlik → klasör → alıntı). Dosyaya yalnız sha256 özetinin ilk 16 hanesi yazılır:
  baslik  klasör yolunun son üç adının (2+ kelime) kelime dizisi özeti + kelime sayıları (sayfada aynı uzunlukta pencere aranır)
  alti    her alıntının ardışık 6 kelimelik dizilerinin özeti
Kelime = küçük harf (en) harf/rakam/kesme dizisi, aralarında tek boşluk. test/developers-metin.test.mjs aynı normalleştirmeyle sınar.

  python3 tools/kur/kur_kamu_suzgec_ozet.py          # yeniden yazar
  python3 tools/kur/kur_kamu_suzgec_ozet.py --sina   # dosya kaynakla aynı mı (fark varsa çıkış 1)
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


if __name__ == '__main__':
    yeni = uret()
    if '--sina' in sys.argv:
        eski = json.loads(DOSYA.read_text(encoding='utf-8')) if DOSYA.is_file() else {}
        print(f"baslik {len(yeni['baslik'])} · alti {len(yeni['alti'])} · eşit {eski == yeni}")
        sys.exit(0 if eski == yeni else 1)
    DOSYA.write_text(json.dumps(yeni, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f"{DOSYA.name}: baslik {len(yeni['baslik'])} · alti {len(yeni['alti'])}")
