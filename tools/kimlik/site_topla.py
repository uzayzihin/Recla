import re,urllib.request,os,sys,hashlib
# kullanım: site_topla.py <site kökü, ör. https://www.askon.org.tr/> <çıktı klasörü> [liste sayfaları virgüllü]
BASE=sys.argv[1].rstrip('/')+'/'
OUT=sys.argv[2]
LISTE=(sys.argv[3] if len(sys.argv)>3 else 'kategori/haberler,kategori/haberler/page/2,kategori/haberler/page/3,galeri').split(',')
UA={'User-Agent':'Mozilla/5.0'}
def get(u):
    try: return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30).read()
    except Exception as e: return b''
D=OUT;O=os.path.join(D,'foto');os.makedirs(O,exist_ok=True)
pages=set()
for p in LISTE:
    t=get(BASE+p+'/').decode('utf-8','ignore')
    pages|=set(u for u in re.findall(re.escape(BASE)+r'[a-z0-9-]+/(?=")',t) if not re.search(r'kategori|wp-|galeri|etiket|feed|genel-baskan|yonetim|komisyon|sektor|baskanin|iletisim|hakkimizda',u))
imgs=set()
for p in sorted(pages):
    t=get(p).decode('utf-8','ignore')
    for u in re.findall(re.escape(BASE)+r'wp-content/uploads/[^"\'\s)]+\.(?:jpe?g|JPG|png)',t):
        u=re.sub(r'-\d+x\d+(?=\.\w+$)','',u); imgs.add(u)
print('sayfa',len(pages),'gorsel',len(imgs))
n=0
for u in sorted(imgs):
    b=get(u)
    if len(b)<80000: continue
    fn=hashlib.md5(u.encode()).hexdigest()[:10]+'.jpg'
    open(os.path.join(O,fn),'wb').write(b); n+=1
    open(os.path.join(D,'kaynak.tsv'),'a').write(fn+'\t'+u+'\n')
print('indirilen',n)
