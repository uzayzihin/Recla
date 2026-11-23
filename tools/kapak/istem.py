#!/usr/bin/env python3
# P4 Kapak üretici · istem: kiracı kapak tanımından (JSON) Higgsfield istemi üretir.
# Dayanak: AI Creative · Picture Me This (l1K3vOqx) kareler-ocr.jsonl:384 (kapakta kişinin kendisi + anlatı)
#          AI Creative · AI UGC - No Face No Case (01KZBXEP) :86 (kimlik Soul ID ile; referans görsel yüzü kilitlemez)
# kullanım: istem.py <tanım.json> [kod]   → her kapak için tek satır istem (stdout)
import json,sys
T=json.load(open(sys.argv[1],encoding='utf-8'));SEC=sys.argv[2] if len(sys.argv)>2 else None
def buyuk(s):  # Türkçe büyük harf: i→İ, ı→I
    return s.replace('i','İ').replace('ı','I').upper()
KIMLIK={'soul':"Use the trained Soul ID character {karakter} as the person: same face, same glasses, same hair, same beard, same age.",
        'referans':"Use ONLY the man from the reference image: exactly the same person, identical face, glasses, hair, beard, skin and age. Do not copy the reference's background, layout or text."}
for k in T['kapaklar']:
    if SEC and k['kod']!=SEC: continue
    yazi=[buyuk(s) for s in k['yazi']]
    satir=' / '.join(f'"{s}"' for s in yazi)
    etiket=k.get('etiketler',[])
    et=(' Place labels in the same style, all capital letters with Turkish dotted capital İ: '+', '.join(f'"{buyuk(e)}"' for e in etiket)+'.') if etiket else ''
    p=(f"YouTube thumbnail, 16:9, cinematic high contrast. {KIMLIK[T.get('kimlik','soul')].format(karakter=T.get('karakter',''))} "
       f"Left third: this person, head and shoulders, {k['duygu']}, {k.get('kiyafet','dark navy suit')}. "
       f"Right two thirds: {k['sahne']}.{et} Green accent ({T.get('renk','#1B5E3B')}). "
       f"Huge bold white Turkish text with thin dark outline, top right, {len(yazi)} line(s) with generous line spacing so no letter or accent touches another line: {satir}. "
       f"No other text anywhere, no English words, no emblem, no flag, no official seal, documents and screens blurred and unreadable. No logo, no watermark.")
    print(k['kod']+'\t'+p)
