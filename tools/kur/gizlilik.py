# Gizlilik süzgeci · yayına giden /app dosyaları (şef Recla Move [2480c3] 2 Eki 18:1x kuralı, PARALEL-E-DALGASI.md "GİZLİLİK"):
#   tek prototip adresi herkese açık → yayına giden dosyada iç dosya yolu, "(Mac'te)", iç defter/fiş başlığı, commit kısaltması,
#   kişisel biyografi, kullanıcı saat damgası = 0. Kaynak İzi okunur adla kalır ("Strategic Marketing · K1481").
# Ne yapar: (1) yorumları siler: HTML <!-- -->, <style> içi /* */, satır içi <script> içi // ve /* */ (dizgi · şablon · düzenli ifade
#   bilen küçük ayrıştırıcı; kod değişmez, yalnız yorum gider) (2) görünen/dizgi metindeki kalan izleri okunur karşılığına çevirir
#   (METIN_ESLE) (3) tara(): kalan izi sayar. Kırmızı örnek: python3 tools/kur/gizlilik.py --kirmizi (her desen yakalanmalı).
# Kullanım: python3 tools/kur/gizlilik.py --sina app/index.html app/moduller/index.html app/hesaplar/index.html
import hashlib, json, re, sys

# 8 harfli ders kaynak kimliği (büyük + küçük harf + rakam, ör. gw3Zs3Zn); \u015e gibi kaçışlar ve kimlik/yol parçaları sayılmaz
#   Rakamsız kimlikler (fibPdlDw · XRBKfcUR; haritada 6328'in 1770'i) biçimden ayrılamaz (WhatsApp · SusuTown · ReactDOM aynı biçim):
#   ders haritasındaki gerçek kimlik listesinden eklenir. Harita yoksa (depo tek başına) yalnız biçim kuralı.
import pathlib
_HARITA = next((u / 'Bilinc/orkestra/ders-haritasi' for u in pathlib.Path(__file__).resolve().parents
                if (u / 'Bilinc/orkestra/ders-haritasi').is_dir()), pathlib.Path('/yok'))  # ana depo ve worktree derinliği farklı
# KA22 · denetçi #162 B1 (12 Eki): süzgeç konumdan bağımsız — liste depoya göreli dosyadan okunur (depo $ dışında açılsa da aynı sonuç);
#   harita yalnız tazeleme kaynağı: python3 tools/kur/gizlilik.py --kimlik-yaz (haritadan yeniden yazar; harita yoksa DURUR).
_KIMLIK_DOSYA = pathlib.Path(__file__).resolve().parent / 'gizlilik-rakamsiz-kimlik.json'
def _rakamsiz_kimlik():
    if _KIMLIK_DOSYA.is_file():
        return json.loads(_KIMLIK_DOSYA.read_text(encoding='utf-8'))
    return _haritadan()
def _haritadan():
    k = set()
    for f in sorted(_HARITA.glob('*.jsonl')) if _HARITA.is_dir() else []:
        for l in f.read_text(encoding='utf-8').splitlines():
            try: x = json.loads(l).get('kimlik', '')
            except ValueError: continue
            if len(x) == 8 and x.isalnum() and x.isascii() and not any(c.isdigit() for c in x): k.add(x)
    return sorted(k)
_SINIR_ON, _SINIR_SON = r'(?<![\w$#/.\\-])', r'(?![\w$-])'
KIMLIK = (_SINIR_ON + r'(?:(?=[A-Za-z0-9]{8}(?![\w$-]))(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])(?=[A-Za-z0-9]*\d)[A-Za-z0-9]{8}'
          + ''.join('|' + x for x in _rakamsiz_kimlik()) + r')' + _SINIR_SON)
# Bilinen ders kimliği (denetçi #203 r2 B2): ders haritasındaki 8 harflik kimliklerin sha256 özeti (ilk 16 hane; kimliğin kendisi yazılmaz)
#   tools/kur/gizlilik-kimlik-ozet.json · üretici tools/kur/kur_kimlik_ozet.py. Bilinen kimlik HER biçimde sayılır (#X · .X · X-1 · X= · X( · x.X);
#   biçimden yakalanan ama listede olmayan "harf + sonda rakam" adı (iPhone15 · MacBook2) sürüm/model adıdır, sayılmaz.
#   Aynı kural JS tarafında test/_kimlik.mjs (aynı iki dosyadan okur; eşitlik testi app-gizlilik).
_OZET_DOSYA = pathlib.Path(__file__).resolve().parent / 'gizlilik-kimlik-ozet.json'
def _ozet(k):
    return hashlib.sha256(k.encode('ascii')).hexdigest()[:16]
KIMLIK_OZET = set(json.loads(_OZET_DOSYA.read_text(encoding='utf-8'))) if _OZET_DOSYA.is_file() else set()
SEKIZ_RE = re.compile(r'(?<![A-Za-z0-9])[A-Za-z0-9]{8}(?![A-Za-z0-9])')
SURUM_ADI_RE = re.compile(r'[A-Za-z]+\d+')
def bilinen_kimlik(w):
    return len(w) == 8 and w.isascii() and _ozet(w) in KIMLIK_OZET
def kimlik_bul(s):
    """Metindeki kaynak kimlikleri [(başlangıç, kimlik)]: bilinen her biçimde + biçimden yakalanan (sürüm adı hariç)."""
    b = [(m.start(), m.group()) for m in SEKIZ_RE.finditer(s) if bilinen_kimlik(m.group())]
    g = {i for i, _ in b}
    for m in re.finditer(KIMLIK, s):
        w = m.group()
        if m.start() in g or bilinen_kimlik(w) or SURUM_ADI_RE.fullmatch(w): continue
        b.append((m.start(), w))
    return sorted(b)
# Gerekçeli istisna (tara saymaz, şefe yazıldı): (1) /app iş ortağı robotunun logosundaki "kaynak kodu" yazısı (S13 marka çizimi,
#   değiştirilmez) · (2) PALET bloğu başlık yorumu: ortak üretici kur_palet.py'nin, kur_ppb --sina bloğu bayt bayt ister (sahibi birleştirici)
MUAF = ('>KPnYjr42</text>', '(fiş 20260928-0738 + PPB tek prototip 29 Eyl)')
DESEN = {
    'iç yol': r'(?:Bilinc/|Robotlar/|/Users/|eylem-defteri|plan-anlik/|fisler/|orkestra/|Masters/|tools/kur/|\bcikti/)',
    'dosya:satır': r'\b[\w.-]+\.(?:md|py|mjs|jsonl|sql|tsv|csv|html|css|js|json|vtt|txt):\d',
    "(Mac'te)": r"\(Mac'te\)",
    'iç başlık': r'(?:LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·|ÖLÇÜM ·|TEK A\b|Fişi uygula)',
    'kullanıcı saati': r'(?:kullanıcı|kullanıcının|Kullanıcı)[^<\n"]{0,24}?\b\d{1,2}:\d[0-9x]',
    'commit kısaltması': r'(?<![#\w-])(?=[0-9a-f]{7,8}\b)(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,8}\b',
    'şef oturum kimliği': r'şef [0-9a-f]{6,8}\b|\[[0-9a-f]{6}\]',
    # Onarım 1 (denetçi E-APP-DENETCI-HUKUM · şef 18:5x): genişletilmiş desenler
    'fiş numarası': r'fiş \d{8}',
    'karar dosyası': r'KARAR-',
    'bölüm işareti': r'§\d',
    'tasarım kodu': r'\bD-[A-G]\d',
    'anayasa kodu': r'(?<![\w-])S\d{1,2}(?![\w])|\bkural \d',
    'gün ay saat': r'\b\d{1,2} (?:Eyl|Eki) \d{1,2}:\d[0-9x]',
    'kaynak kimliği': KIMLIK,
    'ders altyazı satırı': r'vtt:\d',
    'data-k kodu': r'\sdata-k="',
    'iç dosya adı': r'\b\d{8}-[\w-]+\.(?:md|json|jsonl)\b',
    # Onarım 2 (denetçi E-APP 2. tur (a)-(c)): kampüs klasör yolu · numaralı iç belge adı · iç referans adı · tarihli iç kayıt · ölçüm saati
    'kampüs yolu': r'kampüs/|Live-Captions&Screens',
    'iç belge adı': r'\b\d{2}-[A-Z][A-Z-]*\.md\b',
    'iç referans adı': r'\bTRW\b',
    'tarihli iç kayıt': r'\b\d{1,2} (?:Eyl|Eki) (?:kaynak izi kararları|A·B·C)|ölçülmüş \(\d{1,2} (?:Eyl|Eki)\)',
    'ölçüm saat damgası': r'\b20\d\d-\d\d-\d\d \d\d:\d\d\b',
    # E dalı e-kucuk-sayfa (fiş 20261002-2333 · D9): iç hafıza adı ("hafıza fiyat-5000-referans"). Ad tireli kimliktir; tiresiz "hafıza kaydı" ·
    #   "hafıza 5" düz Türkçe/sayıdır, yakalanmaz (fişin 'hafıza [a-z0-9-]+' biçimi /robots ve /robots/hareket'te 5 dosyada yanlış alarm verirdi).
    'hafıza adı': r'\bhafıza [a-z0-9]+(?:-[a-z0-9]+)+',
}
DESEN_RE = {k: re.compile(v) for k, v in DESEN.items()}


def tara(s):
    for m in MUAF:
        s = s.replace(m, '')
    return {k: (len(kimlik_bul(s)) if k == 'kaynak kimliği' else len(r.findall(s))) for k, r in DESEN_RE.items()}


KELIME_ONCE = set('return typeof case in of void delete new yield await do else instanceof'.split())


def js_yorumsuz(js):
    """JS'den yorumları siler; dizgi, şablon (iç içe ${} dahil) ve düzenli ifade içindeki // ve /* dokunulmaz."""
    o, i, n = [], 0, len(js)
    yigin = ['kod']  # kod · sablon ; kod bağlamı için süslü derinliği
    derin = [0]
    son = ''  # son anlamlı kod parçası (bölme mi düzenli ifade mi kararı)
    while i < n:
        c = js[i]
        if yigin[-1] == 'sablon':
            if c == '\\': o.append(js[i:i + 2]); i += 2; continue
            if c == '`': o.append(c); i += 1; yigin.pop(); derin.pop(); son = ')'; continue
            if js.startswith('${', i): o.append('${'); i += 2; yigin.append('kod'); derin.append(0); son = '('; continue
            o.append(c); i += 1; continue
        # kod
        if js.startswith('//', i):
            j = js.find('\n', i); j = n if j < 0 else j
            while o and o[-1] in (' ', '\t'): o.pop()
            i = j; continue
        if js.startswith('/*', i):
            j = js.find('*/', i + 2); j = n if j < 0 else j + 2
            i = j; continue
        if c in '"\'':
            j = i + 1
            while j < n and js[j] != c:
                j += 2 if js[j] == '\\' else 1
            o.append(js[i:j + 1]); i = j + 1; son = 'a'; continue
        if c == '`':
            o.append(c); i += 1; yigin.append('sablon'); derin.append(0); continue
        if c == '/':
            onceki = son
            regex = (onceki == '' or onceki in '(,=:[!&|?{};+-*%<>~^' or onceki in KELIME_ONCE)
            if regex:
                j, sinif = i + 1, False
                while j < n:
                    d = js[j]
                    if d == '\\': j += 2; continue
                    if d == '[': sinif = True
                    elif d == ']': sinif = False
                    elif d == '/' and not sinif: break
                    elif d == '\n': break
                    j += 1
                j += 1
                while j < n and (js[j].isalpha()): j += 1
                o.append(js[i:j]); i = j; son = 'a'; continue
            o.append(c); i += 1; son = '/'; continue
        if c == '{':
            derin[-1] += 1
        elif c == '}':
            if len(yigin) > 1 and derin[-1] == 0:
                o.append(c); i += 1; yigin.pop(); derin.pop(); son = 'a'; continue
            derin[-1] -= 1
        if c.isalnum() or c in '_$':
            j = i
            while j < n and (js[j].isalnum() or js[j] in '_$'): j += 1
            son = js[i:j] if js[i:j] in KELIME_ONCE else 'a'
            o.append(js[i:j]); i = j; continue
        if not c.isspace(): son = c
        o.append(c); i += 1
    t = ''.join(o)
    return re.sub(r'\n[ \t]*(?=\n)', '', t)  # yorumdan boşalan satırlar


# İşaret yorumları: başka üreticiler bloklarını bunlarla bulur (kur_ppb.PALET_BAS = '\n/* ── PALET PROTOTİPİ'). Silinmez, iç bilgisi atılır.
ISARET = ('/* ── PALET PROTOTİPİ',)


def css_yorumsuz(css):
    def f(m):
        for x in ISARET:
            if m.group(0).startswith(x): return x + ' ── */'
        return ''
    return re.sub(r'/\*.*?\*/', f, css, flags=re.S)


# Yorum dışında, dizgi/görünen metinde kalan iz → okunur karşılık (sıra önemli)
AD = {'recla': 'Recla', 'bekirzade': 'Bekirzade', 'susutown': 'SusuTown', 'cryptohighway': 'CryptoHighway', 'ALAN-ADI-KURULUM': 'Alan adı'}
KIMLIK_RE = re.compile(KIMLIK)
_DIZGI = r'"(?:[^"\\]|\\.)*"'


def kaynak_turu(t):
    """KARARLAR üçüncü sütununun tek parçası → okunur Türkçe tür."""
    if 'kullanıcı' in t or 'Kullanıcı' in t: return 'kullanıcının sözü'
    if '[TÜRETİLDİ]' in t: return 'türetildi'
    if re.fullmatch(r'(?:S\d{1,2}(?:-\d+)?|kural \d+)', t.strip()): return 'prototip anayasası'
    if re.search(r'\.(?:html|css)\b|KARAR-|tip-app-css|\bR2\b', t): return 'tasarım kaydı'
    return 'Kaynak İzi'


def kararlar_suz(s):
    """const KARARLAR = [[başlık, açıklama, kaynak], …]: kaynak sütunundaki iç kodlar (D-A2 · S14 · K3 · kimlik · dosya:satır)
    okunur türe çevrilir; başlık ve açıklama metni değişmez (açıklamadaki saat/kod genel kurallarla süzülür)."""
    i = s.find('const KARARLAR = [')
    if i < 0: return s
    j = s.index('\n];', i)
    def satir(m):
        d = json.loads(m.group(3))
        turler = list(dict.fromkeys(kaynak_turu(t) for t in d.split(' · ') if t.strip()))
        return m.group(1) + m.group(2) + json.dumps(' · '.join(turler), ensure_ascii=False) + m.group(4)
    govde = re.sub(r'(\n  \[)(' + _DIZGI + r', ' + _DIZGI + r', )(' + _DIZGI + r')(\],?)', satir, s[i:j])
    return s[:i] + govde + s[j:]


_KOD = r'(?:D-[A-G]\d+|N\d+|K\d+|' + KIMLIK + r')'   # görünür kod kutusunda yalnız kod varsa okunur ada döner
SAAT = r'\d{1,2} (?:Eyl|Eki) \d{1,2}:\d[0-9x]'
METIN_ESLE = [
    # Onarım 1 · özel → genel (sıra önemli)
    (re.compile(r'\s+data-k="[^"]*"'), ''),
    (re.compile(r'<code>' + _KOD + r'(?:\s*·?\s*' + _KOD + r')*</code>'), '<code>Kaynak İzi</code>'),
    (re.compile(r'\bF\d+ \(\d{1,2} (?:Eyl|Eki)[^)]*\):\s*'), ''),
    (re.compile(r'\s*\(' + SAAT + r'(?:\s*·\s*\d{1,2}:\d[0-9x])*\)'), ''),
    (re.compile(r"(\d{1,2} (?:Eyl|Eki)) \d{1,2}:\d[0-9x]'(de|da|te|ta)"), r"\1'\2"),
    (re.compile(r'\s*\b' + SAAT + r'(?=:)'), ''),
    (re.compile(r';\s*' + SAAT + r'\s+'), '; '),
    (re.compile(r'BM (?:How Long )?vtt:\d+(?:-\d+)?'), 'Business Mastery'),
    (re.compile(r'(?:\s*·)?\s*\bN\d+ ' + KIMLIK), ''),
    (re.compile(r'title="' + KIMLIK + r'(?: · ' + KIMLIK + r')*"'), 'title="Kaynak İzi"'),
    (re.compile(r'"kimlik":\[[^\]]*\]'), '"kimlik":[]'),
    (re.compile(r'\s*\(plan §\d+\)'), ''),
    (re.compile(r'\s*\(\d{8}-[\w-]+\.(?:md|json|jsonl)[^()"<\n]*\)'), ''),
    (re.compile(r'§(\d+)-§(\d+)'), r'Bölüm \1-\2'),
    (re.compile(r'§(\d+)'), r'Bölüm \1'),
    (re.compile(r'<code>Masters/\$\{k\.klasor\}</code> · '), ''),
    (re.compile(r'Masters/<klasör>/'), 'kampüs/'),
    (re.compile(r'\s*\(Masters/\)'), ''),
    (re.compile(r'\(Masters/ ölçümü\)'), '(kampüs ölçümü)'),
    (re.compile(r'Masters/ klasöründen'), 'kampüs kayıtlarından'),
    (re.compile(r'\b([\w-]+)\.md:(\d+)'), lambda m: f"{AD.get(m.group(1), m.group(1).replace('-', ' ').capitalize())} kaydı · satır {m.group(2)}"),
    (re.compile(r'\s*\((?:[Kk]ullanıcı|[Kk]ullanıcının)[^()"<\n]{0,40}?\d{1,2}:\d[0-9x][^()"<\n]{0,40}\)'), ''),
    (re.compile(r'([Kk]ullanıcı(?:nın)?(?: kararı)?)(?:\s+\d{1,2}\s+\w{3,4})?\s+\d{1,2}:\d[0-9x](?:\s*[·,/-]\s*(?:\d{1,2}\s+\w{3,4}\s+)?\d{1,2}:\d[0-9x])*'), r'\1'),
    (re.compile(r'(?<![#\w-])@?(?=[0-9a-f]{7,8}\b)(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,8}\b'), ''),
]


def blok_gizle(html, html_yorum=True):
    """HTML parçasında yorumları siler (script/style içi dahil). html_yorum=False: <!-- --> işaretleri kalır (baş blok: <!--rc-proto-->)."""
    out, i = [], 0
    for m in re.finditer(r'<script\b([^>]*)>(.*?)</script>|<style\b([^>]*)>(.*?)</style>|<!--.*?-->', html, re.S):
        out.append(html[i:m.start()])
        if m.group(0).startswith('<!--'):
            if not html_yorum: out.append(m.group(0))
        elif m.group(0).startswith('<script'):
            a, g = m.group(1), m.group(2)
            if 'src=' in a or 'json' in a: out.append(m.group(0))
            else: out.append(f'<script{a}>{js_yorumsuz(g)}</script>')
        else:
            out.append(f'<style{m.group(3)}>{css_yorumsuz(m.group(4))}</style>')
        i = m.end()
    out.append(html[i:])
    return ''.join(out)


def metin_gizle(s):
    s = kararlar_suz(s)
    for r, y in METIN_ESLE:
        s = r.sub(y, s)
    return s


def gizle(html):
    return metin_gizle(blok_gizle(html))


KIRMIZI = [
    ('iç yol', 'kaynak: Bilinc/orkestra/plan-anlik/x.md'), ('iç yol', '/Users/thereader/a'), ('iç yol', 'Robotlar/site/cikti/a'),
    ('dosya:satır', 'bkz. 03-ANAYASA.md:14'), ("(Mac'te)", "yalnız (Mac'te) açılır"), ('iç başlık', 'LOCAL · Fişi uygula: x'),
    ('kullanıcı saati', 'kullanıcı 28 Eyl 06:47 dedi'), ('commit kısaltması', 'uç 9aacc462 birleşti'), ('şef oturum kimliği', 'şef 1495f1d1'),
    ('dosya:satır', 'R2 app/index.html:2540-2550'), ('fiş numarası', 'PALET (fiş 20260928-0738)'), ('karar dosyası', 'KARAR-logo-pil:104'),
    ('bölüm işareti', 'Strategic Marketing §9'), ('tasarım kodu', 'D-A2 · D-C5'), ('anayasa kodu', 'kullanıcı · S14'), ('anayasa kodu', 'kural 8'),
    ('gün ay saat', 'Önceki söz 28 Eyl 06:29'), ('kaynak kimliği', 'N6 gw3Zs3Zn'), ('ders altyazı satırı', 'BM How Long vtt:244-250'),
    ('data-k kodu', '<div data-k="K646 K647">'), ('kaynak kimliği', 'D-B7 fibPdlDw'), ('kaynak kimliği', 'adım XRBKfcUR'),
    ('kaynak kimliği', 'bkz #XWobK9US'), ('kaynak kimliği', 'Kaynak.XWobK9US'), ('kaynak kimliği', 'XWobK9US-1'), ('kaynak kimliği', 'x.XWobK9US()'),
    ('kaynak kimliği', '{gw3Zs3Zn: 1}'), ('kaynak kimliği', 'ders VyrcSmS5'), ('kaynak kimliği', 'yeni Zq7TkW2x'),
    ('iç dosya adı', 'yollar (20260929-APP-ABC-SONUC.md §3 · 4)'),
    ('kampüs yolu', '"kaynak":"kampüs/Live-Captions&Screens/<Ad>"'), ('iç belge adı', 'ders = 02-ALTYAZI.md taşıyan klasör'),
    ('iç belge adı', 'bkz. 03-ANAYASA.md'), ('iç referans adı', 'TRW uygulamasının ölçümü'),
    ('tarihli iç kayıt', '(28 Eyl kaynak izi kararları · 29 Eyl A·B·C sonucu)'), ('tarihli iç kayıt', 'kaydında ölçülmüş (28 Eyl)'),
    ('ölçüm saat damgası', '{"olcum":"2026-09-28 23:33"}'),
    ('hafıza adı', 'aylık 5.000 $ (hafıza fiyat-5000-referans)'),
]
# yanlış alarm olmamalı: Unicode kaçışı, değişken adı, istisna logo yazısı, düz Türkçe "Bölüm 3"
YESIL = ['WhatsApp · SusuTown · ReactDOM · KaynakIz', '"\\u015eTER"', 'const useState2 = 1;', '>KPnYjr42</text>', 'Strategic Marketing Bölüm 3 · Kaynak İzi', 'çalışma 28 Eyl\'de başladı',
         'Liste kampüs kayıtlarından ölçüldü (Eylül 2026 sonu)', '(Kaynak İzi kararları: mobil ayrıntılar kapsam dışı)', 'referans uygulamanın ölçümü', 'hafıza kaydı açık · hafıza 5 satır',
         'iPhone15 · MacBook2 · Galaxy23']


def kirmizi():
    ok = 0
    for ad, t in KIRMIZI:
        y = tara(t)[ad] > 0; ok += y; print(('✓ yakaladı ' if y else '✗ KAÇTI ') + ad + ': ' + t)
    # süzgeç: yorumdaki iz gider, kod aynı kalır
    js = 'const a = "http://x//y"; // Bilinc/a.md:3 kullanıcı 06:47\nconst r = /a\\/\\/b/g; /* 9aacc462 */ const t = `x ${"//"} //y`;'
    y = js_yorumsuz(js); temiz = sum(tara(y).values()) == 0 and '"http://x//y"' in y and '/a\\/\\/b/g' in y and '`x ${"//"} //y`' in y
    print(('✓' if temiz else '✗') + ' süzgeç: yorum gitti, dizgi/düzenli ifade/şablon aynı · ' + repr(y))
    yesil = all(sum(tara(t).values()) == 0 for t in YESIL)
    print(('✓' if yesil else '✗ KAÇTI') + ' yanlış alarm 0: ' + ' | '.join(t for t in YESIL if sum(tara(t).values())))
    # süzgeç çevirisi: KARARLAR kaynak sütunu okunur türe döner, metin_gizle sonrası iz 0
    k = 'const KARARLAR = [\n  ["Başlık", "Senin adların birebir (28 Eyl 06:47 · 06:50). Önceki söz 28 Eyl 06:29: \\"x\\"; 1 Eki 23:06 eski ilgisiz.", "D-A2 · N6 gw3Zs3Zn · kullanıcı · S14 · R2 app/index.html:2540 · [TÜRETİLDİ]"]\n];'
    kk = metin_gizle('<code>N2 lA9VGaNT</code> "x" · <code>D-B7 fibPdlDw</code>')
    print(('✓' if kk == '<code>Kaynak İzi</code> "x" · <code>Kaynak İzi</code>' else '✗ KAÇTI') + ' kod kutusu: ' + repr(kk))
    c = metin_gizle(k)
    cev = sum(tara(c).values()) == 0 and '"Kaynak İzi · kullanıcının sözü · prototip anayasası · tasarım kaydı · türetildi"' in c and 'Senin adların birebir.' in c and 'Önceki söz: ' in c
    print(('✓' if cev else '✗ KAÇTI') + ' KARARLAR çevirisi: ' + repr(c))
    return ok == len(KIRMIZI) and temiz and yesil and cev and kk == '<code>Kaynak İzi</code> "x" · <code>Kaynak İzi</code>'


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--kimlik-yaz' in a:
        if not _HARITA.is_dir(): sys.exit('DURDU: ders haritası yok (' + str(_HARITA) + '); liste yazılmadı')
        L = _haritadan(); _KIMLIK_DOSYA.write_text(json.dumps(L, ensure_ascii=False) + '\n', encoding='utf-8')
        print('yazıldı', _KIMLIK_DOSYA.name, len(L), 'kimlik'); sys.exit(0)
    if '--kirmizi' in a: sys.exit(0 if kirmizi() else 1)
    if '--sina' in a:
        top = 0
        for f in [x for x in a if not x.startswith('--')]:
            s = open(f, encoding='utf-8').read(); t = tara(s); top += sum(t.values())
            print(f, t)
            for k, r in DESEN_RE.items():
                for m in ([(i, w) for i, w in kimlik_bul(s)] if k == 'kaynak kimliği' else [(m.start(), m.group()) for m in r.finditer(s)])[:3]:
                    print('   ', k, repr(s[max(0, m[0] - 50):m[0] + len(m[1]) + 20]))
        print('kalan iz', top); sys.exit(0 if top == 0 else 1)
