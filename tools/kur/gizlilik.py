# Gizlilik süzgeci · yayına giden /app dosyaları (şef Recla Move [2480c3] 2 Eki 18:1x kuralı, PARALEL-E-DALGASI.md "GİZLİLİK"):
#   tek prototip adresi herkese açık → yayına giden dosyada iç dosya yolu, "(Mac'te)", iç defter/fiş başlığı, commit kısaltması,
#   kişisel biyografi, kullanıcı saat damgası = 0. Kaynak İzi okunur adla kalır ("Strategic Marketing · K1481").
# Ne yapar: (1) yorumları siler: HTML <!-- -->, <style> içi /* */, satır içi <script> içi // ve /* */ (dizgi · şablon · düzenli ifade
#   bilen küçük ayrıştırıcı; kod değişmez, yalnız yorum gider) (2) görünen/dizgi metindeki kalan izleri okunur karşılığına çevirir
#   (METIN_ESLE) (3) tara(): kalan izi sayar. Kırmızı örnek: python3 tools/kur/gizlilik.py --kirmizi (her desen yakalanmalı).
# Kullanım: python3 tools/kur/gizlilik.py --sina app/index.html app/moduller/index.html app/hesaplar/index.html
import re, sys

DESEN = {
    'iç yol': r'(?:Bilinc/|Robotlar/|/Users/|eylem-defteri|plan-anlik/|fisler/|orkestra/|Masters/|tools/kur/|\bcikti/)',
    'dosya:satır': r'\b[\w.-]+\.(?:md|py|mjs|jsonl|sql|tsv|csv):\d',
    "(Mac'te)": r"\(Mac'te\)",
    'iç başlık': r'(?:LOCAL ·|WORKTREE ·|DENETİM ·|ÜRETİM ·|ONARIM ·|ÖLÇÜM ·|TEK A\b|Fişi uygula)',
    'kullanıcı saati': r'(?:kullanıcı|kullanıcının|Kullanıcı)[^<\n"]{0,24}?\b\d{1,2}:\d[0-9x]',
    'commit kısaltması': r'(?<![#\w-])(?=[0-9a-f]{7,8}\b)(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{7,8}\b',
    'şef oturum kimliği': r'şef [0-9a-f]{6,8}\b|\[[0-9a-f]{6}\]',
}
DESEN_RE = {k: re.compile(v) for k, v in DESEN.items()}


def tara(s):
    return {k: len(r.findall(s)) for k, r in DESEN_RE.items()}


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
METIN_ESLE = [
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
    for r, y in METIN_ESLE:
        s = r.sub(y, s)
    return s


def gizle(html):
    return metin_gizle(blok_gizle(html))


KIRMIZI = [
    ('iç yol', 'kaynak: Bilinc/orkestra/plan-anlik/x.md'), ('iç yol', '/Users/thereader/a'), ('iç yol', 'Robotlar/site/cikti/a'),
    ('dosya:satır', 'bkz. 03-ANAYASA.md:14'), ("(Mac'te)", "yalnız (Mac'te) açılır"), ('iç başlık', 'LOCAL · Fişi uygula: x'),
    ('kullanıcı saati', 'kullanıcı 28 Eyl 06:47 dedi'), ('commit kısaltması', 'uç 9aacc462 birleşti'), ('şef oturum kimliği', 'şef 1495f1d1'),
]


def kirmizi():
    ok = 0
    for ad, t in KIRMIZI:
        y = tara(t)[ad] > 0; ok += y; print(('✓ yakaladı ' if y else '✗ KAÇTI ') + ad + ': ' + t)
    # süzgeç: yorumdaki iz gider, kod aynı kalır
    js = 'const a = "http://x//y"; // Bilinc/a.md:3 kullanıcı 06:47\nconst r = /a\\/\\/b/g; /* 9aacc462 */ const t = `x ${"//"} //y`;'
    y = js_yorumsuz(js); temiz = sum(tara(y).values()) == 0 and '"http://x//y"' in y and '/a\\/\\/b/g' in y and '`x ${"//"} //y`' in y
    print(('✓' if temiz else '✗') + ' süzgeç: yorum gitti, dizgi/düzenli ifade/şablon aynı · ' + repr(y))
    return ok == len(KIRMIZI) and temiz


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--kirmizi' in a: sys.exit(0 if kirmizi() else 1)
    if '--sina' in a:
        top = 0
        for f in [x for x in a if not x.startswith('--')]:
            s = open(f, encoding='utf-8').read(); t = tara(s); top += sum(t.values())
            print(f, t)
            for k, r in DESEN_RE.items():
                for m in list(r.finditer(s))[:3]: print('   ', k, repr(s[max(0, m.start() - 50):m.end() + 20]))
        print('kalan iz', top); sys.exit(0 if top == 0 else 1)
