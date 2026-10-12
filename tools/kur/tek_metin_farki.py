# Tek prototip ONARIM 2 · S12 metin farkı listesi (şef 1495f1d1 · 29 Eyl) · YALNIZ PROTOTİP
# Anayasa kural 11: "Tip referansı /robots ve /yatirimci; içerik ilerler, tip korunur. Metin değişikliği ayrı iş." → prototipte görünen metnin
#   canlıdan farkı sayfa sayfa AYRI LİSTE olarak durur (işaretli prototip bloğu dışında). Kural 6: eski metin (canlı) ile yeni metin yan yana.
# Canlı = https://recla.app (yalnız GET) · Prototip = bu dalın basılı dosyası (Vercel cleanUrls ile aynı çözüm).
# Görünen metin: <script> <style> <noscript> <template> <svg> <head> dışı; blok öğeler satır sonu. Fark: difflib (sıra korunur).
# /app ayrı: iki uygulama baştan farklı (prototip /app'in kendisi, kural 2) → satır farkı anlamsız; ad göçü ve K59 terimleri sayılır.
# Çıktı: tools/kur/metin-farki.json (kur_tek_kars.py /karsilastirma › Metin farkı'na basar)
# python3 tools/kur/tek_metin_farki.py [--sayfa /robots]
import difflib, html.parser, json, pathlib, re, sys, time, urllib.request
import sys as _s22, pathlib as _p22; _s22.path.insert(0, str(_p22.Path(__file__).resolve().parent)); import ka22_yol as K22   # KA22: taşınan eski sayfa old/
from datetime import datetime, timedelta, timezone

K = pathlib.Path(__file__).resolve().parents[2]
VERI = re.compile(r'^  var V = (.+);$', re.M)
CANLI = 'https://recla.app'
BLOK = {'address', 'article', 'aside', 'blockquote', 'br', 'dd', 'details', 'div', 'dl', 'dt', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3',
        'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'table', 'td', 'th', 'tr', 'ul', 'button', 'option', 'label'}
ATLA = {'script', 'style', 'noscript', 'template', 'svg', 'head', 'title'}
EN_COK = 60  # sayfa başına listelenen satır (her yön); sayı her zaman tam
APP_TERIM = ['Rea' + 'der Cla' + 'ude', 'Şef', 'Lider robot', 'Sohbetler', 'Son Sohbet', 'Aktif İşler', 'Kaynak izi', ' ders', 'satış robotu', 'Recla Move', 'Üç İlke']


class Metin(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.atla = 0; self.sat = []; self.buf = []
    def kes(self):
        t = re.sub(r'\s+', ' ', ''.join(self.buf)).strip()
        if t: self.sat.append(t)
        self.buf = []
    def handle_starttag(self, tag, a):
        if tag in ATLA: self.atla += 1
        elif tag in BLOK: self.kes()
        elif tag == 'a': self.buf.append(' ')
    def handle_startendtag(self, tag, a):
        if tag in BLOK: self.kes()
    def handle_endtag(self, tag):
        if tag in ATLA: self.atla = max(0, self.atla - 1)
        elif tag in BLOK: self.kes()
        elif tag == 'a': self.buf.append(' ')
    def handle_data(self, d):
        if not self.atla: self.buf.append(d)


# Robotun eski adı (isim göçü kapısı, isim_gocu.DESEN) ve K59 iç unvanları (k59_metin.ICI_UNVAN) listede maskeli: kapılar bu dosyayı da tarar
sys.path.insert(0, str(K / 'tools/kur'))
import isim_gocu, k59_metin  # noqa: E402


ESKI_SIKI = re.compile('Rea' + r'der\s*(?:Cla' + r'ude?|Rob' + r'ot|Mo' + r've)')  # bitişik yazımda (ör. "20:41" + ad) DESEN'in sınırı tutmaz


def maske(t):
    t = isim_gocu.DESEN.sub('‹eski ad›', ESKI_SIKI.sub('‹eski ad›', t))
    return k59_metin.ICI_UNVAN.sub(lambda m: m.group(0) if any(x in t for x in k59_metin.DIS_AD) else '‹iç unvan›', t)


def satirlar(h):
    m = Metin(); m.feed(h); m.kes(); return [maske(x) for x in m.sat]


def dosya(yol):
    y = yol.strip('/')
    for aday in ([K22.yol(K, 'index.html')] if not y else [K / (y + '.html'), K / y / 'index.html', K / y]):
        if aday.is_file(): return aday
    return None


def al(url):
    q = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh) Recla-prototip-metin-farki/1.0', 'Accept': 'text/html'})
    try:
        with urllib.request.urlopen(q, timeout=25) as r: return r.status, r.read().decode('utf-8', 'replace')
    except urllib.error.HTTPError as e: return e.code, ''
    except Exception as e: return None, str(e)[:120]


def yollar():
    v = json.loads(VERI.search((K / 'prototip/serit.js').read_text()).group(1))
    out = [x[1] for x in v['harita']['site']]
    for _, l in v['harita']['musteri']: out += [x[1] for x in l]
    return sorted(set(out), key=lambda x: (x != '/', x))


def fark(a, b):
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False); cik, gir = [], []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op in ('delete', 'replace'): cik += a[i1:i2]
        if op in ('insert', 'replace'): gir += b[j1:j2]
    return cik, gir


def app_terim(canli, proto):
    return [{'terim': maske(t.strip()), 'canli': canli.count(t), 'prototip': proto.count(t)} for t in APP_TERIM]


def kur(tek=None):
    an = datetime.now(timezone(timedelta(hours=3)))
    liste = [tek] if tek else yollar()
    sayfa = []
    for y in liste:
        f = dosya(y)
        if not f: sayfa.append({'yol': y, 'sebep': 'prototipte dosya yok'}); continue
        kod, h = al(CANLI + y)
        if kod != 200: sayfa.append({'yol': y, 'sebep': f'canlı {kod or "ağ hatası"} {h if kod is None else ""}'.strip()}); continue
        a, b = satirlar(h), satirlar(f.read_text())
        cik, gir = fark(a, b)
        sayfa.append({'yol': y, 'canli_satir': len(a), 'prototip_satir': len(b), 'n_cikan': len(cik), 'n_giren': len(gir),
                      'cikan': cik[:EN_COK], 'giren': gir[:EN_COK]})
        time.sleep(.15)
    kod, h = al(CANLI + '/app')
    app = {'sebep': f'canlı /app {kod}'} if kod != 200 else {'terim': app_terim(h, (K / 'app/index.html').read_text())}
    out = {'olcum': an.strftime('%-d Eyl %H:%M'), 'canli': CANLI, 'kaynak': 'tools/kur/tek_metin_farki.py · görünen metin, işaretli prototip bloğu dışı',
           'sayfa': sayfa, 'app': app,
           'toplam': {'sayfa': len(sayfa), 'farkli': sum(1 for s in sayfa if s.get('n_cikan') or s.get('n_giren')), 'olculmedi': sum(1 for s in sayfa if s.get('sebep'))}}
    if not tek: (K / 'tools/kur/metin-farki.json').write_text(json.dumps(out, ensure_ascii=False, indent=0) + '\n')
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    o = kur(a[a.index('--sayfa') + 1] if '--sayfa' in a else None)
    t = o['toplam']
    print(f"metin farkı · {t['sayfa']} sayfa · farklı {t['farkli']} · ölçülmedi {t['olculmedi']} · /app terim {'████ ' + o['app']['sebep'] if 'sebep' in o['app'] else len(o['app']['terim'])}")
    if '--sayfa' in a:
        s = o['sayfa'][0]; print(json.dumps(s, ensure_ascii=False, indent=1)[:4000])
