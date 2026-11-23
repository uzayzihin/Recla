#!/usr/bin/env python3
# Seçilen kareleri 1024 px'e getirir ve Higgsfield bağlantı (#) sınırına (~2 MB) sığan partilere böler.
# 22 Kas ölçümü (#813): Higgsfield yükleme sayfası yenilenince önceki parti düşüyor; bu yüzden TEK parti hedeflenir:
# kalite 78'den başlayıp 1.85 MB'ye sığana dek 6'şar düşürülür (en az 30). Sığmazsa partilere böler ve uyarır.
# kullanım: paket.py <seçilen klasörü> <alici klasörü (al.html/alici.py yanında)> [px=1024] [kalite=78]
import sys,os,base64,subprocess,shutil
SEC,AL=sys.argv[1],sys.argv[2];PX=sys.argv[3] if len(sys.argv)>3 else '1024';Q=sys.argv[4] if len(sys.argv)>4 else '78'
Y=os.path.join(AL,'yuk');shutil.rmtree(Y,ignore_errors=True);os.makedirs(Y)
def uret(q):
  shutil.rmtree(Y,ignore_errors=True);os.makedirs(Y)
  for f in sorted(os.listdir(SEC)):
    if f.lower().endswith(('.jpg','.jpeg','.png')):
      subprocess.run(['sips','-Z',PX,'-s','format','jpeg','-s','formatOptions',str(q),os.path.join(SEC,f),'--out',os.path.join(Y,os.path.splitext(f)[0]+'.jpg')],capture_output=True)
  return sum(len(base64.b64encode(open(os.path.join(Y,f),'rb').read()))+len(f)+2 for f in os.listdir(Y))
q=int(Q)
while uret(q)>1_850_000 and q>30: q-=6
print('kalite:',q)
parti=[];cur=[];t=0
for f in sorted(os.listdir(Y)):
  n=len(base64.b64encode(open(os.path.join(Y,f),'rb').read()))+len(f)+2
  if cur and t+n>1_850_000: parti.append(cur);cur=[];t=0
  cur.append(f);t+=n
if cur: parti.append(cur)
for i,p in enumerate(parti): open(os.path.join(AL,f'yuk-{i+1}.txt'),'w').write('\n'.join(p))
print('parti:',[len(p) for p in parti])
