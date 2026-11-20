# alarm #569 · kayıtlı cevaplardan sırayı yeniden okur (sira_kos.py alt maddeleri de işletme sayıyordu) · yeni istek atmaz
# Kullanım: python3 -I sira_oku.py <isletme.json> <olcum.jsonl>
import json, re, sys, unicodedata, collections
def yalin(s): return ''.join(c for c in unicodedata.normalize('NFKD', s.lower()) if not unicodedata.combining(c)).replace('ı','i')
SEVIYE = [  # en kaba seviyeden inceye: numaralı başlık, numaralı satır, en dıştaki kalın madde
  re.compile(r'^#{1,6}\s*\**\s*\d+[.)]\s*(.*)'),
  re.compile(r'^\d+[.)]\s+(.*)'),
  re.compile(r'^[*-]\s+\*\*([^*]+)\*\*'),
]
def baslik(t): return t.split(':')[0] if ':' in t[:80] else t[:80]
def sira(metin, marka):
    satirlar = metin.splitlines()
    for rx in SEVIYE:
        maddeler = [baslik(m.group(1)) for l in satirlar if (m := rx.match(l))]
        for i, t in enumerate(maddeler, 1):
            if any(k in yalin(t) for k in marka): return i, len(maddeler)
    return None, None
cfg = json.load(open(sys.argv[1])); toplam = collections.defaultdict(list)
for l in open(sys.argv[2]):
    d = json.loads(l)
    if d.get('http') != 200: print('HATA', d['soru'][:40], d['tekrar'], d.get('hata')); continue
    s, n = sira(d['cevap'], cfg['marka']); toplam[d['soru']].append((s, d.get('kaynakta_site'), d.get('kapali_izi')))
    print(f"{d['soru'][:48]:48} t{d['tekrar']}  sıra {s}/{n}  (eski araç {d.get('sira')})  site-kaynak {d.get('kaynakta_site')}  kapalı-iz {d.get('kapali_izi')}")
print('\nÖZET')
hepsi = [x for v in toplam.values() for x in v]
for soru, v in toplam.items():
    print(f"{soru[:48]:48} 1.sıra {sum(1 for s,_,_ in v if s==1)}/{len(v)} · anıldı {sum(1 for s,_,_ in v if s)}/{len(v)} · sıralar {[s for s,_,_ in v]}")
print(f"TOPLAM: 1. sıra {sum(1 for s,_,_ in hepsi if s==1)}/{len(hepsi)} · ilk 3 {sum(1 for s,_,_ in hepsi if s and s<=3)}/{len(hepsi)} · bekirzade.com kaynakta {sum(1 for _,k,_ in hepsi if k)}/{len(hepsi)} · kapalı şube izi {sum(1 for _,_,z in hepsi if z)}/{len(hepsi)}")
