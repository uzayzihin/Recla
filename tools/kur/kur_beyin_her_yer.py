# Recla Beyni her yerde (fiş 20260928-1825) · YALNIZ PROTOTİP
# Birleşik prototipin (6d7c8d9) her sayfasına Recla Beyni tasarım dilini ekler; sayfa metnine dokunmaz.
# Her sayfanın <head> işaretli bloğuna (<!--rc-proto-->…) üç parça eklenir (şerit için yer tutucu da gözlemcide: şerit ilk boyamadan sonra girince içerik kaymasın):
#   (1) beyin_katman.src.css (satır içi, küçük) · (2) baş gözlemcisi: bant başlığın hemen altına ilk boyamadan önce girer (kayma 0)
#   (3) /prototip/beyin-katman.js (defer): veri boşta okunur, çizim sınırlı, hareket azaltmada 0.
# Gömülü veri (basım anı): müşteri kartlarının makine satırları · kaynak izi kimlikleri (alıntı sayısı) · envanter sayıları.
# python3 tools/kur/kur_beyin_her_yer.py [--surum SHA "28 Eyl 19:30"] [--kart kart.json]
import json, pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_birlesik as kb  # noqa: E402

DOLAR = pathlib.Path('/Users/thereader/Documents/$')
KART_ALAN = ('iz', 'son_hareket')  # kişisel veri yok: durum/sıradaki/sahip/takma basılmaz; tür · alt · ödeme ham hâliyle gömülmez


def kart_suz(x):
    """Katmanın kullandığı alanlar: ad · iz · son_hareket + etk (bantta görünen tek etiket: kendi · ortak · aday). Ham tür/alt/ödeme yayına girmez."""
    if 'etk' in x and 'odeme' not in x and 'alt' not in x: return {a: x[a] for a in ('ad', 'etk', 'iz', 'son_hareket') if a in x}
    etk = 'kendi' if x.get('alt') == 'kendi-işi' else 'ortak' if x.get('odeme') == 'ödeyen' else 'aday'
    return {'ad': x.get('ad'), 'etk': etk, **{a: x.get(a) for a in KART_ALAN}}
KART_YOL = {'gaccia-milano': 'gaggiamilano'}
SAHIP = {'recla': '/recla/hareket.json', 'supervise': '/supervise/hareket.json'}  # vercel.json'daki sahip akışları


def kartlar(dosya=None):
    if dosya: d = json.loads(pathlib.Path(dosya).read_text())
    else:
        out = subprocess.run([sys.executable, str(DOLAR / 'Robotlar/motor/musteri_defteri.py'), 'tara', '--json'], capture_output=True, text=True, timeout=300).stdout
        d = json.loads(out)
    k = {}
    for x in d['kart']:
        y = KART_YOL.get(x['ad'], x['ad'])
        k[y] = kart_suz({**x, 'ad': y})
    return {'bugun': d.get('bugun'), 'kart': k}


def kaynak():
    d = json.loads((K / 'tools/kur/cevap-dayanak.json').read_text())['kimlikler']
    return {i: len(v.get('alinti') or []) for i, v in d.items()}


def envanter():
    d = json.loads((K / 'tools/kur/envanter-son.json').read_text())
    an = d['an']  # 2026-09-27T01:28:26
    ay = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']
    g = re.match(r'(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)', an)
    return {'an': f'{int(g[3])} {ay[int(g[2]) - 1]} {g[4]}:{g[5]}', 'adli_robot': d['sayilar']['adli_robot'], 'robot_calisiyor': d['sayilar']['robot_calisiyor'],
            'sistem': d['sayilar']['sistem'], 'arac': d['sayilar']['arac_tam']}  # ONARIM 1 · S5: /robots'un söylediği sistem ve araç sayıları (aynı envanter)


# TEK UYUM F1 (2 Eki · şef fark listesi · kullanıcı 1 Eki 22:54-23:04 "sanki prototip tek onaylanmış ve canlıya almışız gibi"): prototip şeridinin yer tutucusu
#   (#rc-serit-yer) yalnız karşılaştırma sayfalarında (/karsilastirma · /pb); öteki sayfalarda şerit yok, --rc-h 0. /app'in üst Recla Beyni bandı (bb-app) da şeridin
#   parçasıydı (F2) → yalnız /pb kopyasında; 1280'deki sağ sütun (bb-yan) kalır.
# Onarım 1 · A1 · Ö5 (KUSUR-SONUC §4; METIN §7.3b, 01M0YYWE25BV7C9TWX271AZ149 kareler-ocr:9856 "Begin with a strong hero still"): alt sayfalarda bant
#   sayfanın H1'ini (ve hemen ardındaki giriş paragrafını) ilk ekrandan itiyordu → bant H1 bloğunun ARKASINA girer; H1 yoksa eski yer (başlığın altı).
#   Ana sayfa (/) bu betiğin dışında: kullanıcı S5 "direkt en ustte".
BAS_JS = r'''(function(){try{var d=document,y=location.pathname.replace(/\.html$/,"").replace(/\/index$/,"");if(y.length>1)y=y.replace(/\/$/,"");y=y||"/";
var t,m,yer=0,pr=y==="/karsilastirma"||y.indexOf("/karsilastirma/")===0||y==="/pb"||y.indexOf("/pb/")===0;
if(y==="/app"||y.indexOf("/app/")===0||y==="/pb")t=["app"];else if(y==="/robots/hareket")t=["hareket"];
else if(m=y.match(/^\/robots\/([a-z-]+)\/log$/))t=["robot",m[1]];else if(y==="/robots"||y==="/robots/kadro"||y==="/yatirimci")t=["robots"];
else if(/^\/cevap\//.test(y)||y==="/cevaplar"||y==="/geo"||y==="/vaka")t=["cevap"];
else if(m=y.match(/^\/vaka\/([a-z0-9-]+)/))t=["?",m[1]];
else if(m=y.match(/^\/p\/([a-z0-9-]+)/))t=["ortak",m[1]];else if(m=y.match(/^\/([a-z0-9-]+)/))t=["?",m[1]];else t=["genel"];
if(y==="/"||y==="/unsubscribe"||y==="/developers")t=null;
function yap(k){var s=d.createElement("section");s.className="bb"+(k?" "+k:"");s.setAttribute("data-bb",t[0]);if(t[1])s.setAttribute("data-bb-id",t[1]);s.setAttribute("aria-label","Recla Beyni");
s.innerHTML='<canvas class="bb-tuval" role="img" aria-label="Recla Beyni"></canvas><div class="bb-alt"><span class="bb-durum" role="status"><i aria-hidden="true"></i><span>veri okunuyor…</span></span><button type="button" disabled>▶ tekrar</button><a href="/beyin">Recla Beyni →</a></div>';return s}
var ok=0,o;if(!pr)d.documentElement.style.setProperty("--rc-h","0px");function dene(son){if(pr&&!yer&&d.body){yer=d.createElement("div");yer.id="rc-serit-yer";yer.setAttribute("aria-hidden","true");d.body.insertBefore(yer,d.body.firstChild);var r=yer.getBoundingClientRect().top+scrollY;if(r>.5)yer.style.marginTop=-r+"px";d.documentElement.style.setProperty("--rc-h",yer.offsetHeight+"px")}if(!t){if(yer||!pr){ok=1;if(o)o.disconnect()}return}if(ok){if(o)o.disconnect();return}var h;
if(t[0]==="app"&&son&&!d.getElementById("kok"))t=["genel"];if(t[0]==="app"){h=d.getElementById("kok");if(h){if(pr)h.parentNode.insertBefore(yap("bb-app"),h);d.body.appendChild(yap("bb-yan"));ok=1}}
else{var h1=null,l=d.querySelectorAll("h1");for(var i=0;i<l.length;i++)if(!l[i].closest("header.ust,header.rc-legal__top,.bb,[hidden]")){h1=l[i];break}
if(h1){var b=h1;if(/^(MAIN|BODY|ARTICLE)$/.test(h1.parentElement.tagName)){var n=h1.nextElementSibling;if(!n&&!son)return;if(n&&n.tagName==="P")b=n}else{while(b.parentElement&&!/^(MAIN|BODY)$/.test(b.parentElement.tagName))b=b.parentElement}if(!son&&!b.nextElementSibling)return;b.parentNode.insertBefore(yap(),b.nextSibling);ok=1}
else if(!son)return;else{h=d.querySelector("header.ust,header.rc-legal__top");if(h){h.parentNode.insertBefore(yap(),h.nextSibling);ok=1}
else if(h=d.querySelector("main")){h.insertBefore(yap(),h.firstChild);ok=1}else if(d.body){d.body.insertBefore(yap(),d.body.firstChild);ok=1}}}
if(ok&&o)o.disconnect()}
o=new MutationObserver(function(){dene(0)});o.observe(d.documentElement,{childList:true,subtree:true});
d.addEventListener("DOMContentLoaded",function(){dene(1);o.disconnect()})}catch(e){}})();'''


def bas_blok():
    css = (K / 'tools/kur/beyin_katman.src.css').read_text()
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    css = re.sub(r'\s*\n\s*', '', css).strip()
    js = BAS_JS.replace('\n', '')  # müşteri adı satır içinde yok (ad sızıntısı kapısı): tür dış betikte çözülür
    return '<style id="bb-css">' + css + '</style><script>' + js + '</script><script src="/prototip/beyin-katman.js" defer></script>'


def kur_katman(veri):
    js = (K / 'tools/kur/beyin_katman.src.js').read_text()
    (K / 'prototip/beyin-katman.js').write_text(js.replace('__VERI__', json.dumps(veri, ensure_ascii=False, separators=(',', ':'))))


# ── PB (şef Recla Move 28 Eyl 19:4x · kullanıcı: "P1 P2 gibi PB (Recla Beyni tasarim diliyle prototip) gormek istiyorum") ──
# /pb = /app (P4 v2 + derin bağlantı) gövdesi aynen + PB teması (baş bloğunda) · /pb/karsilastirma = en eski · mevcut · P3 · P4 · PB × 6 ekran
P4_GORSEL = DOLAR / 'Bilinc/orkestra/plan-anlik/20260928-APP-PROTOTIP-4/gorsel'
KARS_GORSEL = ['eski-onboarding', 'eski-home', 'eski-catalog', 'mevcut-girissiz', 'mevcut-girisli', 'mevcut-menu', 'mevcut-robot-kart', 'mevcut-musteri-detay', 'mevcut-onay',
               'p3-girisli', 'p3-menu', 'p3-robot-kart', 'p3-musteri-detay', 'p3-onay', 'giris', 'p4ff-girisli', 'p4ff-menu', 'p4ff-robot-kart', 'p4ff-musteri-detay', 'p4ff-onay']


def kur_pb_govde():
    s = (K / 'app/index.html').read_text()
    s = re.sub(re.escape(kb.BAS) + '.*?' + re.escape(kb.SON), '', s, flags=re.S)
    (K / 'pb').mkdir(exist_ok=True); (K / 'pb/index.html').write_text(s)
    d = K / 'pb/karsilastirma'; (d / 'gorsel').mkdir(parents=True, exist_ok=True)
    for g in KARS_GORSEL:
        h = d / 'gorsel' / (g + '.jpg')
        if not h.exists(): h.write_bytes((P4_GORSEL / (g + '.jpg')).read_bytes())
    kaynak = 'Görseller: en eski · mevcut · P3 · P4 = P4 karşılaştırmasının çekimleri (plan-anlik/20260928-APP-PROTOTIP-4/gorsel, 28 Eyl) · PB = bu dalın /pb çekimi (pb-cek.mjs, 375×812).'
    (d / 'index.html').write_text((K / 'tools/kur/pb_karsilastirma.src.html').read_text().replace('__KAYNAK__', kaynak))


def pb_tema():
    css = re.sub(r'/\*.*?\*/', '', (K / 'tools/kur/pb_tema.src.css').read_text(), flags=re.S)
    css = re.sub(r'\s*\n\s*', '', css).strip()
    return '<script>document.documentElement.setAttribute("data-pb","")</script><style id="pb-tema">' + css + '</style>'


if __name__ == '__main__':
    a = sys.argv[1:]
    sha, saat = ('yerel', '████')
    if '--surum' in a: i = a.index('--surum'); sha, saat = a[i + 1], a[i + 2]
    kf = a[a.index('--kart') + 1] if '--kart' in a else None
    k = kartlar(kf)
    # vaka: danismanlik-gorunurluk bilerek adsız vaka, eşlenmez → genel bant (müşteri adı tuvale yazılmaz)
    veri = {'basim': k['bugun'], 'musteri': kb.MUSTERI, 'vaka': {'recla-geo': 'recla'}, 'kart': k['kart'], 'sahip': SAHIP, 'kaynak': kaynak(), 'envanter': envanter()}
    kur_katman(veri)
    ek = bas_blok()
    eski_blok = kb.blok
    kb.blok = lambda app: eski_blok(app).replace(kb.SON, ek + kb.SON)
    kb.KAYNAK['beyin'] = 'Recla Beyni her yerde'
    kb.HARIC = kb.HARIC + ('tools/',)  # şablonlar (tools/kur/*.src.html) sayfa değil
    kur_pb_govde()
    tum, n = [], 0
    for p in kb.sayfalar():
        r = p.relative_to(K).as_posix()
        kb.bas_sayfa(p, app=r in ('app/index.html', 'pb/index.html')); n += 1
        if r == 'pb/index.html': p.write_text(p.read_text().replace(kb.SON, pb_tema() + kb.SON, 1))
        tum.append((kb.yol_of(p), kb.baslik(p.read_text())))
    js = (K / 'tools/kur/serit.src.js').read_text()
    h = kb.harita(tum)
    h['site'] = [x for x in h['site'] if x[1] not in ('/pb', '/pb/karsilastirma')]
    h['pb'] = {'kars': '/pb/karsilastirma', 'gruplar': kb.APP}
    v = {'surum': {'sha': sha, 'saat': saat, 'kaynak': kb.KAYNAK}, 'harita': h}
    (K / 'prototip/serit.js').write_text(js.replace('__VERI__', json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
    print('tamam · basılan', n, '· kart', len(k['kart']), '· kaynak izi kimliği', len(veri['kaynak']), '· sürüm', sha, saat)
