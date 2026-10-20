#!/usr/bin/env python3
"""Ders kaynak kimliklerinin özet listesi: tools/kur/gizlilik-kimlik-ozet.json

Her 8 harflik ders kimliğinin sha256 özetinin ilk 16 hanesi (kimliğin kendisi dosyaya yazılmaz).
test/app-kabuk-suzgec.test.mjs bu listeyle bilinen kimliği kod biçiminde de (#X · .X · X-1 · X= · X( · x.X) yakalar;
listede olmayan "harf + sonda rakam" biçimli ad (iPhone15 · MacBook2) kimlik sayılmaz.

  python3 tools/kur/kur_kimlik_ozet.py          # haritadan yeniden yazar (harita yoksa DURUR)
  python3 tools/kur/kur_kimlik_ozet.py --sina   # dosya haritayla aynı mı (fark varsa çıkış 1)
"""
import hashlib, json, pathlib, sys

HARITA = next((u / 'Bilinc/orkestra/ders-haritasi' for u in pathlib.Path(__file__).resolve().parents
               if (u / 'Bilinc/orkestra/ders-haritasi').is_dir()), None)
DOSYA = pathlib.Path(__file__).resolve().parent / 'gizlilik-kimlik-ozet.json'


def ozet(k):
    return hashlib.sha256(k.encode('ascii')).hexdigest()[:16]


def haritadan():
    k = set()
    for f in sorted(HARITA.glob('*.jsonl')):
        for l in f.read_text(encoding='utf-8').splitlines():
            try: x = json.loads(l).get('kimlik', '')
            except ValueError: continue
            if len(x) == 8 and x.isalnum() and x.isascii(): k.add(x)
    return sorted(ozet(x) for x in k)


if __name__ == '__main__':
    if HARITA is None:
        sys.exit('ders haritası yok: Bilinc/orkestra/ders-haritasi bulunamadı, dosya değişmedi')
    yeni = haritadan()
    if '--sina' in sys.argv:
        eski = json.loads(DOSYA.read_text(encoding='utf-8')) if DOSYA.is_file() else []
        print(f'harita {len(yeni)} · dosya {len(eski)} · fark {len(set(yeni) ^ set(eski))}')
        sys.exit(0 if eski == yeni else 1)
    DOSYA.write_text(json.dumps(yeni, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'{DOSYA.name}: {len(yeni)} özet')
