#!/usr/bin/env python3
# Numaralı yüz tabakası: kişi seçimi gözle yapılır (Vision kimliği ayırmıyor, 21 Kas ölçüldü).
# kullanım: tabaka.py <kirp klasörü (uzaklik.tsv ile)> <çıktı.png> [en küçük yüz px=100] [en çok=120] [atla=0]
import sys,os,base64,subprocess,tempfile
K,OUT=sys.argv[1],sys.argv[2];MIN=int(sys.argv[3]) if len(sys.argv)>3 else 100;N=int(sys.argv[4]) if len(sys.argv)>4 else 120;ATLA=int(sys.argv[5]) if len(sys.argv)>5 else 0
rows=[l.rstrip('\n').split('\t') for l in open(os.path.join(K,'uzaklik.tsv')) if l.strip()]
ad=[r[2] for r in rows if int(r[1])>=MIN][ATLA:ATLA+N]
tmp=tempfile.mkdtemp();C=12;parts=[]
with open(OUT+'.liste.txt','w') as L:
  for i,a in enumerate(ad):
    L.write(f'{i}\t{a}\n');t=os.path.join(tmp,f'{i}.jpg')
    subprocess.run(['sips','-Z','180','-s','format','jpeg','-s','formatOptions','65',os.path.join(K,a),'--out',t],capture_output=True)
    b=base64.b64encode(open(t,'rb').read()).decode();x=(i%C)*152;y=(i//C)*170
    parts.append(f'<image href="data:image/jpeg;base64,{b}" x="{x+1}" y="{y+18}" width="150" height="150" preserveAspectRatio="xMidYMid slice"/><text x="{x+3}" y="{y+14}" fill="#ff0" font-size="14" font-family="Helvetica">{i}</text>')
H=max(170,((len(ad)+C-1)//C)*170);svg=os.path.join(tmp,'t.svg')
open(svg,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{C*152}" height="{H}"><rect width="100%" height="100%" fill="#111"/>{"".join(parts)}</svg>')
subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'ciz.py'),svg,OUT,str(C*152),str(H)],capture_output=True)
print(len(ad),'yüz →',OUT)
