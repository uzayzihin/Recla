#!/usr/bin/env python3
# P5 Kapak denetçisi · yama: yüze dokunmadan yazı/amblem kusurunu kapatır (SVG katmanı + ciz.py).
# Dayanak: SM · How to position your offer… (E05-27) 02-ALTYAZI-ASR-SES.txt:451 «if you try and fake things or lie your way» → sahte belge/yanlış ad yayına girmez.
# kullanım: yama.py <girdi.png> <çıktı.png> <yama.json>
#   yama.json: [{"tur":"kutu","x":602,"y":570,"w":102,"h":38,"renk":"#050505"},
#               {"tur":"yazi","x":653,"y":598,"metin":"Silivri","boyut":27,"renk":"#f4f4f4","font":"Avenir Next"},
#               {"tur":"elips","cx":1555,"cy":890,"rx":78,"ry":43,"renk":"#e4e2ec","bulanik":4}]
import sys,json,base64,subprocess,os,tempfile
G,O,Y=sys.argv[1],sys.argv[2],json.load(open(sys.argv[3],encoding='utf-8'))
w,h=[int(x) for x in subprocess.run(['sips','-g','pixelWidth','-g','pixelHeight',G],capture_output=True,text=True).stdout.split()[-3::2]]
b=base64.b64encode(open(G,'rb').read()).decode();el=[]
for i,p in enumerate(Y):
    if p['tur']=='kutu': el.append(f'<rect x="{p["x"]}" y="{p["y"]}" width="{p["w"]}" height="{p["h"]}" fill="{p["renk"]}"/>')
    elif p['tur']=='yazi': el.append(f'<text x="{p["x"]}" y="{p["y"]}" text-anchor="middle" font-family="{p.get("font","Avenir Next")}" font-weight="700" font-size="{p["boyut"]}" fill="{p["renk"]}">{p["metin"]}</text>')
    elif p['tur']=='elips':
        f=f'<filter id="b{i}" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="{p.get("bulanik",0)}"/></filter>'
        el.append(f'<defs>{f}</defs><ellipse cx="{p["cx"]}" cy="{p["cy"]}" rx="{p["rx"]}" ry="{p["ry"]}" fill="{p["renk"]}" filter="url(#b{i})"/>')
svg=os.path.join(tempfile.mkdtemp(),'y.svg')
open(svg,'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><image href="data:image/png;base64,{b}" width="{w}" height="{h}"/>{"".join(el)}</svg>')
r=subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','kimlik','ciz.py'),svg,O,str(w),str(h)],capture_output=True)
print(O if os.path.exists(O) else 'HATA')
