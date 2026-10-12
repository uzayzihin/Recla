# Birleşik prototip (fiş 20260928-1655) · YALNIZ PROTOTİP
# Tek adres: R4 sitesi + /app = Prototip 4 v2 + ?palet=p0..p4&tema=acik|koyu her sayfada + sürüm şeridi + Gezin haritası.
# Sayfa metnine dokunmaz: yalnız <head> içine işaretli blok (palet anahtarı + şerit betiği) basar, /app'i P4 ile değiştirir.
# python3 tools/kur/kur_birlesik.py <prototip-4.html> [--surum SHA "28 Eyl 17:42"]
import html, json, pathlib, re, sys
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/

K = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(K / 'tools/kur'))
import kur_palet  # noqa: E402  (palet dalı 461745d: P, css(), AA)

BAS, SON = '<!--rc-proto-->', '<!--/rc-proto-->'
HARIC = ('test/', 'outputs/', 'docs/', 'node_modules/', '.claude/', 'design_handoff', 'n8n', 'geo/system-builder/', 'public/',
         # E mentor-rk onarım 2: /app'in Claude iPhone dilindeki iki sayfa katmansız; ortak üreticiler (kur_beyin_her_yer · kur_pb_v2) basmaz
         'app/mentor/', 'app/runkeyboard/',
         # K11 (fabrika 4 Eki): iş ortağı sayfaları Recla kabuğu taşımaz; ortak üreticiler basmaz (kur_birlestirici.ORTAK_KABUKSUZ)
         'zincir/pcssoft/', 'zincir/cryptohighway/', 'zincir/uzayzihin/', 'p/sigma-center/')
KAYNAK = {'site': 'R4 8821458', 'app': 'P4 v2 da5930c1', 'palet': 'palet 461745d'}


def yol_of(p):
    r = p.relative_to(K).as_posix()
    if r == 'index.html': return '/'
    if r.endswith('/index.html'): return '/' + r[:-11]
    return '/' + r[:-5]


def sayfalar():
    for p in sorted(K.rglob('*.html')):
        r = p.relative_to(K).as_posix()
        if r.startswith(HARIC) or '/.git/' in r: continue
        yield p


def baslik(s):
    m = re.search(r'<title>([^<]*)', s)
    t = html.unescape(m.group(1)).strip() if m else ''
    return re.sub(r'\s*[·:|]\s*Recla\s*$', '', t)


# ── palet anahtarı: ?palet=&tema= önce, yoksa bu tarayıcıda son seçim (rc-proto v2) · değer yoksa PPB (kullanıcı 29 Eyl 04:17, S16) ──
# Değerler: ppb (varsayılan) · p0..p4 · taban (palet yok = PB v2 site/P4 v2 /app aynen). ?palet= (boş) eski bağlantılarda taban demekti → taban.
# rc-proto sürümlü ({v:2,…}): sürümsüz eski kayıt (ör. {palet:"p4"}) okunmaz, yoksa varsayılan PPB görünmezdi.
# PPB cihaz temasını canlı izler (tema boşsa data-theme yazılmaz); P0-P4 kuralları data-theme ister (cihazdan bir kez okunur, eskisi gibi).
# ONARIM 1: ?baslik=claude|tip (S3 ↔ S12 anahtarı, kural 6) · varsayılan claude · rc-proto'da saklanır.
# /pb karşılaştırma kopyasıdır (kural 2): orada PPB basılmaz (PB kendi paletiyle kalır); P0-P4 eskisi gibi.
# S11-1 (1 Eki): rc-proto birleştirerek yazılır (şeridin 'onceki' alanı korunur; yoksa #FF0033 anahtarının 2. dokunuşu PPB'ye düşer).
# ONARIM 2 (S16): /pb/karsilastirma bir site sayfası; PPB orada da uygulanır (yalnız /pb uygulama kopyası PB kendi paletiyle).
def anahtar(app):
    # TEK UYUM (2 Eki · ara denetim K1/K5/Y5 "üstteki ayar düğmeleri sayfayı başka renge/prototipe çeviriyor ve seçim kalıcı kalıyor"): seçiciler kalır
    #   (kural 9-10) ama seçim yalnız o sekmede yaşar: sekmenin ilk açılışında prototip seçimleri (rc-proto · rc-ppv · rc-alt · rc-yz · rc-pb2 zemin/sahne)
    #   silinir; yeni açılış hep varsayılan (PPB · cihaz teması · Claude başlığı · R1 alt · düz zemin · Recla Beyni sahnesi). Yazı boyu/kaydırma kalıcı (Ayarlar).
    # TEK UYUM F1 (2 Eki · şef fark listesi): ?palet= · ?tema= · ?baslik= ve kayıtlı prototip seçimi YALNIZ karşılaştırma bağlamında okunur (/karsilastirma ·
    #   /pb · iframe içi); doğrudan açılan her sayfa tek sürüm: PPB, cihaz teması, Claude başlığı. Palet/tema denemeleri /karsilastirma'da (fark listesi F1, F3).
    js = ('(function(){try{if(!sessionStorage.getItem("rc-oturum")){["rc-proto","rc-ppv","rc-alt","rc-yz"].forEach(function(k){localStorage.removeItem(k)});'
          'var B=JSON.parse(localStorage.getItem("rc-pb2")||"{}")||{};if(B.zemin||B.sahne){delete B.zemin;delete B.sahne;localStorage.setItem("rc-pb2",JSON.stringify(B))}'
          'sessionStorage.setItem("rc-oturum","1")}}catch(e){}'
          'try{var pr=/^\\/(karsilastirma|pb)(\\/|$)/.test(location.pathname)||window.self!==window.top,q=new URLSearchParams(pr?location.search:""),L={},d=document.documentElement;'
          'try{if(pr)L=JSON.parse(localStorage.getItem("rc-proto")||"{}")||{}}catch(e){}if(L.v!==2)L={};'
          'var p=(q.has("palet")?q.get("palet"):L.palet||"").toLowerCase(),t=(q.has("tema")?q.get("tema"):L.tema||"").toLowerCase();'
          'if(!p)p=q.has("palet")?"taban":"ppb";if(!/^(ppb|p[0-4]|taban)$/.test(p))p="ppb";t=t==="dark"?"koyu":t==="light"?"acik":t;if(t!=="acik"&&t!=="koyu")t="";'
          'var bs=(q.has("baslik")?q.get("baslik"):L.baslik||"").toLowerCase();if(bs!=="tip")bs="claude";d.setAttribute("data-baslik",bs);'
          'if((q.has("palet")||q.has("tema")||q.has("baslik"))&&!q.has("onizle")){try{var Y={};for(var k in L)Y[k]=L[k];Y.v=2;Y.palet=p;Y.tema=t;Y.baslik=bs;localStorage.setItem("rc-proto",JSON.stringify(Y))}catch(e){}}'
          'var th=t==="koyu"?"dark":t==="acik"?"light":"",kopya=/^\\/pb\\/?$/.test(location.pathname);'
          'if(p==="ppb"&&!kopya){d.setAttribute("data-pp","ppb");if(th)d.setAttribute("data-theme",th);}'
          'else if(/^p[0-4]$/.test(p)){d.setAttribute("data-pp",p);d.setAttribute("data-theme",th||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));}'
          'else if(th){d.setAttribute("data-theme",th);}')
    if app:  # /app iç paleti: P0 → mevcut · P1-P4 ve PPB → ff · taban → /app'in kendi varsayılanı. F1 (2 Eki): adrese #…-ff yalnız karşılaştırma bağlamında yazılır
        js += ('var pp=d.getAttribute("data-pp");if(pp&&pr){var h=location.hash.slice(1).split("-").filter(function(x){return x&&x!=="mevcut"&&x!=="ff"});'
               'if(!h.length)h.push("a");h.push(pp==="p0"?"mevcut":"ff");history.replaceState(null,"",location.pathname+location.search+"#"+h.join("-"));}')
    return '<script>' + js + '}catch(e){}})();</script>'


def blok(app):
    ic = anahtar(app)
    if not app: ic += '<link rel="stylesheet" href="/prototip/palet-site.css"><link rel="stylesheet" href="/prototip/cerceve.css">'
    return BAS + ic + '<script src="/prototip/serit.js" defer></script>' + SON


def bas_sayfa(p, app=False):
    s = p.read_text()
    s = re.sub(re.escape(BAS) + '.*?' + re.escape(SON), '', s, flags=re.S)
    i = s.find('</head>')
    if i < 0:  # başsız parça sayfa (ör. ret) → ilk <style>/<script>/<body> öncesi
        m = re.search(r'<(style|script|body)', s); i = m.start() if m else 0
    s = s[:i] + blok(app) + s[i:]
    p.write_text(s)


# ── ortak geniş kapsayıcı (şef 17:0x: "menu tusu ekranin ortasinda kaliyor ... pc de var") ──
# Ölçü ana sayfanın kendi kuralı: index.html @media (min-width:1100px) .ust-menu:has(+ .hero-v6){margin-inline:calc(50% - min(580px, 50vw - 32px))}
# Başlık ve alt bilgi bu genişliğe çıkar; okuma sütunu (.sayfa 680/720) dar kalır. Dar ekran (<1100) aynen.
CERCEVE = """/* Birleşik prototip (fiş 20260928-1655) · ortak geniş başlık + alt bilgi kapsayıcısı · YALNIZ PROTOTİP */
@media (min-width:1100px){
header.ust,header.ust-menu,header.rc-legal__top,footer.alt-bilgi,footer.rc-legal__foot{margin-inline:calc(50% - min(580px, 50vw - 32px))!important;width:auto!important;max-width:none!important;box-sizing:border-box}
}
/* 375: yasal alt bilgi bağlantı satırı kaymıyordu (R4'te de 744 px taşma) → satır kırılır */
.rc-legal__foot-links{flex-wrap:wrap!important;row-gap:6px}
"""


# ── /app: Prototip 4 v2 + derin bağlantı (#a-<ekran>) · metin değişmez, yalnız adres okuma eklenir ──
DERIN_JS = r'''
// ── Birleşik prototip (fiş 20260928-1655) · derin bağlantı: /app#a-<ekran> → o ekran açılır; prototip şeridinin Gezin haritası her ekrana 2 tıkta varır ──
const DERIN = {giris: {}, karsilama: {}, menu: {},
  konusma: {sk: "sohbet", v: () => ({tur: "konusma", id: db.sohbet[0].id})}, sohbetler: {sk: "sohbet", v: {tur: "sohbetler"}},
  sistemler: {sk: "sohbet", v: {tur: "sistemler"}}, robotlar: {sk: "sohbet", v: {tur: "robotlar"}}, araclar: {sk: "sohbet", v: {tur: "araclar"}},
  isler: {sk: "sohbet", v: {tur: "isler"}}, ara: {sk: "sohbet", v: {tur: "ara"}}, yonet: {sk: "sohbet", v: {tur: "yonet"}},
  ayarlar: {sk: "daha", v: {tur: "ayarlar"}}, yardim: {sk: "daha", v: {tur: "yardim"}}, kurulum: {sk: "daha", v: {tur: "kurulum"}}, kararlar: {sk: "daha", v: {tur: "kararlar"}},
  musteridetay: {sk: "musteri", yol: 1, v: () => ({tur: "musteri", id: db.musteri[0].id})}, cikti: {sk: "sohbet", yol: 1, v: {tur: "cikti", i: 0}},
  isletmeler: {t: 1}, moneyin: {t: 1}, prototip: {t: 1}, ekle: {t: 1}, ses: {t: 1}, yenisistem: {t: 1}, durdur: {t: 1},
  marketing: {t: 1}, automation: {t: 1}, business: {t: 1}, randevu: {t: 1, sk: "musteri", yol: 1}, aramusteri: {t: 1, sk: "musteri", yol: 1}, taslak: {t: 1, sk: "onay", yol: 1}};
'''
DERIN_AC = r'''
  const derinAc = d => {
    const x = DERIN[d]; if (!x) return;
    setGiris(d === "giris"); setCekmece(false); setTA(false); setTabaka(null);
    if (x.yol && !db.musteri.length) { const y = (VERI[aktifIs].yollar || []).find(y => !y.kapali); if (y) yolSec(y.id); }
    if (x.sk) setSekme(x.sk);
    if (x.v) { const v = typeof x.v === "function" ? x.v() : x.v; setYigin(y => ({...y, [x.sk]: [{...v, anahtar: Date.now() + Math.random()}]})); }
    if (d === "menu") setTimeout(() => setCekmece(true), 30);
    const m = db.musteri[0], o = db.onay[0];
    const T = {isletmeler: isSeciciAc, moneyin: paraAc, prototip: akisAc, marketing: () => robotAc("marketing"), automation: () => robotAc("automation"), business: () => robotAc("business"),
      ekle: () => tabakaAc(h`<${EkleTabaka}/>`, "Ekle"), ses: () => tabakaAc(h`<${SesTabaka}/>`, "Sesle yaz"), yenisistem: () => tabakaAc(h`<${YeniSistemTabaka}/>`, "Yeni sistem"),
      durdur: () => tabakaAc(h`<${DurdurTabaka}/>`, "Robotları durdur"),
      randevu: () => m && tabakaAc(h`<${RandevuTabaka} m=${m}/>`, "Randevu"), aramusteri: () => m && tabakaAc(h`<${AramaTabaka} m=${m}/>`, "Ara · " + m.ad),
      taslak: () => o && tabakaAc(h`<${TaslakDetay} o=${o} bitir=${() => tabakaKapat()}/>`, "Taslak")};
    if (x.t && T[d]) setTimeout(() => T[d](), 60);
  };
  const derinRef = useRef(null); derinRef.current = derinAc;
  useEffect(() => { const x = isaretOku(); if (x.derin) setTimeout(() => derinRef.current(x.derin), 40); }, []);
'''


def app_yama(s):
    a = 'return {akis: t.find(x => AKIS[x]) || null, palet: t.includes("mevcut") ? "mevcut" : t.includes("ff") ? "ff" : null, sekme: t.find(x => KOK[x]) || null};'
    assert s.count(a) == 1
    s = s.replace(a, a[:-2] + ', derin: t.find(x => DERIN[x]) || null};')
    a = '// adres: yalnız düz #işaret okunur'
    assert s.count(a) == 1
    s = s.replace(a, DERIN_JS.strip() + '\n' + a)
    a = 'addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);'
    b = 'const f = () => { const x = isaretOku(); if (x.sekme) setSekme(x.sekme); };'
    assert s.count(b) == 1 and s.count(a) == 1
    s = s.replace(b, 'const f = () => { const x = isaretOku(); if (x.sekme) setSekme(x.sekme); if (x.derin && derinRef.current) derinRef.current(x.derin); };')
    a = '    cikis: () => { setYigin({sohbet: [], onay: [], cevap: [], musteri: [], daha: []}); setSekme("sohbet"); setGiris(true); }};\n'
    assert s.count(a) == 1
    s = s.replace(a, a + DERIN_AC)
    # akış seçici tabakası yalnız çıplak açılışta (#a yoksa); derin bağlantı akışı açıkça taşır
    return s


BEYIN_CSS = '''/* Recla Beyni (28 Eyl, kullanıcı: "landing page de kullanalım direkt en üstte"): /beyin ile aynı betik (beyin/beyin.js).
   Sahne sayfa sütunundan geniş (en çok 1040 px); kenar payı 24 px, kaydırma çubuğu olan masaüstünde de taşmaz. */
.beyin-bolum{width:min(1040px,max(100%,calc(100vw - 48px)));margin-left:calc((100% - min(1040px,max(100%,calc(100vw - 48px))))/2);margin-bottom:28px}
.beyin-ust{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 16px;margin-bottom:10px;font-family:var(--mono);font-size:13.5px}
.beyin-durum{display:inline-flex;align-items:center;gap:8px}
.beyin-nokta{width:10px;height:10px;border-radius:50%;background:var(--iyi);flex:none}
.beyin-durum[data-durdu] .beyin-nokta{background:transparent;border:2px solid var(--soluk)}
.beyin-ust a{display:inline-flex;align-items:center;min-height:44px;text-underline-offset:3px}
.beyin-sahne{background:#1B1A17;color:#F6F4EF;border-radius:18px;overflow:hidden}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) .beyin-sahne{background:#121110}}
:root[data-theme="dark"] .beyin-sahne{background:#121110}
.beyin-sahne canvas{display:block;width:100%}
.beyin-alt{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;padding:12px 16px 14px;border-top:1px solid rgba(246,244,239,.10);font-family:var(--mono);font-size:13px;color:#A9A69C}
.beyin-simdi{flex:1 1 260px;color:#F6F4EF;min-height:1.5em}
.beyin-dugme{font:inherit;font-family:var(--mono);font-size:13px;min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:1px solid rgba(246,244,239,.22);background:transparent;color:#F6F4EF;cursor:pointer}
.beyin-dugme:focus-visible{outline:2px solid #34C759;outline-offset:2px}
.beyin-dugme[disabled]{opacity:.45;cursor:default}
'''
BEYIN_HTML = ('<section class="beyin-bolum" id="beyin" aria-label="Recla Beyni">'
  '<p class="beyin-ust"><span class="beyin-durum" data-b="durum" role="status" aria-live="polite"><span class="beyin-nokta" aria-hidden="true"></span>'
  '<span data-b="durum-yazi"><span data-i18n="kb1">veri okunuyor…</span></span></span>'
  '<a href="/beyin"><span data-i18n="kb2">Recla Beyni: ışıklar gerçek kayıttan →</span></a></p>'
  '<div class="beyin-sahne"><canvas data-b="tuval" role="img" aria-label="Recla Beyni: robot kümeleri, onay kapısı ve ödül yolu"></canvas>'
  '<div class="beyin-alt"><span class="beyin-simdi" data-b="simdi" aria-live="polite"></span>'
  '<button class="beyin-dugme" data-b="oynat" type="button">▶</button></div></div>'
  '<script src="/beyin/beyin.js" defer></script></section>')


# ── Recla Beyni (şef 18:0x: prototip/recla-beyni 38ab8ac landing'in en üstünde; R4 gezinmesi ve menü düzeltmesi korunur) ──
# Üreticiden yeniden basım canlı sayıları tazeler (metin değişir) → R4 index.html'e cerrahi ek; kur_landing.py'de aynı bölüm var.
def beyin_landing():
    p = K22.yol(K, 'index.html'); s = p.read_text()
    if 'id="beyin"' in s: return
    a = '.ust-menu:has(+ .hero-v6){margin-inline:calc(50% - min(580px, 50vw - 32px))}'
    assert s.count(a) == 1; s = s.replace(a, '.ust-menu:has(+ .hero-v6),.ust-menu:has(+ .beyin-bolum){margin-inline:calc(50% - min(580px, 50vw - 32px))}')
    i = s.index('</style>'); s = s[:i] + BEYIN_CSS + s[i:]
    a = '</header><section class="hero hero-v6" id="hero">'
    assert s.count(a) == 1; s = s.replace(a, '</header>' + BEYIN_HTML + '<section class="hero hero-v6" id="hero">')
    for dil, v in (('TR', ('veri okunuyor…', 'Recla Beyni: ışıklar gerçek kayıttan →')), ('EN', ('reading data…', "Recla Brain: lights come from real records →"))):
        a = dil + '={"k1": '
        assert s.count(a) == 1; s = s.replace(a, dil + '={"kb1": ' + json.dumps(v[0], ensure_ascii=False) + ', "kb2": ' + json.dumps(v[1], ensure_ascii=False) + ', "k1": ')
    p.write_text(s)


def kur_app(kaynak):
    s = app_yama(pathlib.Path(kaynak).read_text())
    i = s.index('</style>'); s = s[:i] + kur_palet.css(True) + s[i:]
    if not s.lstrip().lower().startswith('<!doctype'):
        s = '<!doctype html><html lang="tr"><head><meta charset="utf-8">' + s
    (K22.yol(K, 'app/index.html')).write_text(s)
    bas_sayfa(K22.yol(K, 'app/index.html'), app=True)


# ── Gezin haritası ──
APP = [
    ('A · İşi olan (CryptoHighway, Recla, Bekirzade, SusuTown)', [
        ('Sohbet (ana)', 'a'), ('Onay', 'a-onay'), ('Cevaplar', 'a-cevap'), ('Müşteriler', 'a-musteri'), ('Daha', 'a-daha'),
        ('Sol menü', 'a-menu'), ('İş seçici · İşletmeler', 'a-isletmeler'), ('MONEY IN', 'a-moneyin'), ('Konuşma', 'a-konusma'), ('Sohbetler', 'a-sohbetler'),
        ('Sistemler', 'a-sistemler'), ('Robot', 'a-robotlar'), ('Araçlar', 'a-araclar'), ('İşler', 'a-isler'), ('İşlerin (yönet)', 'a-yonet'), ('Ara', 'a-ara'),
        ('Müşteri detayı', 'a-musteridetay'), ('Taslak', 'a-taslak'), ('Randevu', 'a-randevu'), ('Ara · müşteri', 'a-aramusteri'), ('Çıktı detayı', 'a-cikti'),
        ('Ekle', 'a-ekle'), ('Sesle yaz', 'a-ses'), ('Yeni sistem', 'a-yenisistem'), ('Robotları durdur', 'a-durdur'),
        ('Strategic Marketing', 'a-marketing'), ('AI Automation', 'a-automation'), ('Business Mastery', 'a-business'),
        ('Ayarlar', 'a-ayarlar'), ('Yardım', 'a-yardim'), ('Kurulum listesi', 'a-kurulum'), ('Tasarım kararları', 'a-kararlar'),
        ('Prototip · akış ve renk', 'a-prototip'), ('Giriş', 'a-giris')]),
    ('B · Hiçbir şeyi olmayan yeni üye', [('Giriş', 'b'), ('Karşılama', 'b-karsilama')]),
    ('C · Hazır işini bağlayan üye', [('Giriş', 'c'), ('Karşılama', 'c-karsilama')]),
]
MUSTERI = ['recla', 'supervise', 'timeturk', 'gaggiamilano', 'bekirzade', 'cryptohighway', 'pcssoft', 'satoshiskeyboard', 'susutown', 'uzayzihin', 'milyarderoluyoruz']
SAYFA7 = [('portal', ''), ('özet', '/musteri-ozet'), ('sonraki', '/next-steps'), ('robotlar', '/working-robots'), ('e-posta', '/e-posta'), ('pilot', '/pilot'), ('vaka', None)]
HARITA_DISI = {'/ret', '/vaka/supervise-geo'}  # ret: jetonlu ileti tercihi · supervise-geo: vercel yönlendirmesi


def harita(tum):
    ad = {y: t for y, t in tum}
    mus_yol = set()
    musteri, yolda = [], []
    for m in MUSTERI:
        l = []
        for etiket, ek in SAYFA7:
            y = ('/vaka/' + {'recla': 'recla-geo', 'supervise': 'danismanlik-gorunurluk'}.get(m, m)) if ek is None else '/' + m + ek
            if y in ad: l.append((etiket, y)); mus_yol.add(y)
            else: yolda.append(f'{m} · {etiket}')
        if m == 'supervise':
            for y in sorted(ad):
                if y.startswith('/supervise/pilot/prototip'): l.append(('pilot · ' + ad[y].split('·')[0].strip(), y)); mus_yol.add(y)
        musteri.append((m, l))
    site = [(t or y, y) for y, t in tum if y not in mus_yol and y not in HARITA_DISI and y != '/app']
    return {'site': site, 'app': APP, 'musteri': musteri, 'yolda': yolda}


def kur_serit(tum, sha, saat):
    js = (K22.yol(K, 'tools/kur/serit.src.js')).read_text()
    veri = {'surum': {'sha': sha, 'saat': saat, 'kaynak': KAYNAK}, 'harita': harita(tum)}
    (K22.yol(K, 'prototip')).mkdir(exist_ok=True)
    (K22.yol(K, 'prototip/serit.js')).write_text(js.replace('__VERI__', json.dumps(veri, ensure_ascii=False, separators=(',', ':'))))
    return veri


if __name__ == '__main__':
    kaynak = sys.argv[1]
    sha, saat = (sys.argv[3], sys.argv[4]) if len(sys.argv) > 4 and sys.argv[2] == '--surum' else ('yerel', '████')
    kur_app(kaynak)
    beyin_landing()
    (K22.yol(K, 'prototip')).mkdir(exist_ok=True)
    (K22.yol(K, 'prototip/palet-site.css')).write_text(kur_palet.css(False).strip() + '\n')
    (K22.yol(K, 'prototip/cerceve.css')).write_text(CERCEVE)
    pal = K22.yol(K, 'palet/index.html')
    if pal.exists(): pal.write_text(pal.read_text().replace('/palet/app?', '/app?'))
    tum, n = [], 0
    for p in sayfalar():
        if p.relative_to(K).as_posix() != 'app/index.html':
            bas_sayfa(p); n += 1
        tum.append((yol_of(p), baslik(p.read_text())))
    v = kur_serit(tum, sha, saat)
    h = v['harita']
    print('tamam · basılan', n + 1, '· site', len(h['site']), '· app', sum(len(x[1]) for x in h['app']),
          '· müşteri', sum(len(x[1]) for x in h['musteri']), '· yolda', len(h['yolda']), '· sürüm', sha, saat)
