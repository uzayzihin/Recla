#!/usr/bin/env python3
# B15 · TEK ortak yorum süzgeci (şef 2 Eki: "kalan iç yorumlar için en sonda TEK ortak süzgeç geçişi; bütün yayın html/js/css, yalnız yorum
#   kırpar, dizge/regex içine dokunmaz; üreticiler tek tek değil"). Zincirin EN SON adımı: üreticiler yorumlu basar, bu geçiş yayına gidecek
#   kopyadan yorumu kırpar (kaynak dosyalardaki yorum kalır).
#   kapsam: git'teki .html · .js · .css; .vercelignore dışı (yayına giden) ve api/ hariç (sunucu kodu, sayfa olarak sunulmaz)
#   iç iz taşıyan HTML <!-- … --> · CSS /* … */ · JS /* … */ ve // … (yapısal işaret ve çapa her durumda kalır)
#   dizge '…' "…" `…` (şablon ${…} içi kod olarak taranır), regex /…/ (karakter kümesi dahil) ve <script type="…json"> içine dokunulmaz.
#   Güvenlik: değişen her betik parçası node --check'ten geçmeli (aslı geçiyorsa); geçmeyen dosya YAZILMAZ ve kapı durur.
#   python3 tools/kur/kur_yorum_suz.py [--sina] [dosya …]
import fnmatch, hashlib, os, pathlib, re, subprocess, sys, tempfile

K = pathlib.Path(__file__).resolve().parents[2]
# Kırpılan yalnız İÇ İZ taşıyan yorumdur (şef 2 Eki: "kalan iç yorumlar için tek ortak süzgeç"): tarih/saat damgası · fiş/şef/kullanıcı/oturum/
#   denetçi/onarım sözü · iç kod (S9-2 · K59b · F7 · B21) · PR/commit · iç yol (Bilinc/ Masters/ Robotlar/ .py) · eski/iç ad. Davranış tarifi ve
#   üretici çapası olan temiz yorum KALIR: üreticiler bazı yorumları "zaten var" işareti olarak kullanır (ör. "recla-palet-v1"); hepsini kırpmak
#   sonraki basımda bloğu ikinci kez ekletiyordu (birleştirici 2 Eki, kur_cerceve --tarih-sina yeşil sınaması).
IC_IZ = re.compile(r'''(?ix)
  \b\d{1,2}\s?(?:eyl|eki|ekim|eylül|eylul|ağu|kas)\b      # gün ay
| \b\d{1,2}:\d{1,2}x?\b | \b\d{2}:\dx\b                  # saat damgası
| \b(?:fiş|fis|şef|sef|kullanıcı|oturum|denetçi|denetci|öz-denetim|onarım|onarim|devir|çip|worktree|local\s·)\b
| (?<![\w-])(?:[SKFBACVEDOY]\d{1,4}(?:-\d+)?[a-z]?)(?![\w-])  # S9-2 · K59b · F7 · B21 kodları
| \bPR\s?\#?\d+ | \#\d{2,4}\b
| (?<![\w#])[0-9a-f]{7,8}(?![\w])                        # commit
| Bilinc/|Masters/|Robotlar/|\.py\b|Recla\sMove|\bReader\b|\btur\b|\bdalı?\b|\bcommit\b|\bmain\b
''')
Y = '\x00'                                       # kırpılan yorumun yer işareti (toparla siler)
ISARET = re.compile(r'<!--/?[a-z0-9-]+-->')
# üreticilerin blok çapası olan yorumlar kalır: /*BILGI*/ · /*BILGI-SON*/ (kur_asistan) · /*@@TESTLER*/ … /*TESTLER@@*/ (kur_insider) ·
#   "/* ── PALET PROTOTİPİ …" (kur_ppb.PALET_BAS; B42 ile iç not taşımaz) · "/* Kaynak izi (Source Trail) → …" (kimlikler3.js başlığı:
#   kur_cerceve ve kimlik üreticileri gömülü baloncuk betiğini bununla bulur; içerik davranış tarifi, iç iz yok)
CAPA = re.compile(r'/\*[A-Z0-9@_-]+\*/|/\* ── PALET PROTOTİPİ[^*]*\*/|/\* (?:Ders kimliği|Kaynak izi \(Source Trail\)) → [^*]*\*/')
ANAHTAR = {'return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await', 'instanceof'}
ONCE_REGEX = set('(,=:[!&|?{};+-*%<>~^')


def js_suz(s):
    """JS'ten yorumu kırpar; dizge, şablon ve regex içi aynen kalır. Dönüş: (yeni, kırpılan yorum sayısı)."""
    out, i, n, say = [], 0, len(s), 0
    yigin = []                                   # şablon içindeki ${ … } derinliği: her ${ için ayraç sayacı
    son = ''                                     # son anlamlı kod belirteci (regex mi bölme mi kararı)
    while i < n:
        c = s[i]
        if c == '/' and s.startswith('//', i):
            j = s.find('\n', i); j = n if j < 0 else j
            if not IC_IZ.search(s[i:j]): out.append(s[i:j]); i = j; continue
            say += 1; out.append(Y); i = j; continue
        if c == '/' and s.startswith('/*', i):
            j = s.find('*/', i + 2); j = n if j < 0 else j + 2
            if CAPA.fullmatch(s[i:j]) or not IC_IZ.search(s[i:j]): out.append(s[i:j]); i = j; continue
            say += 1; out.append(Y + '\n' + Y if '\n' in s[i:j] else Y + ' '); i = j; continue
        if c in '\'"':
            j = i + 1
            while j < n and s[j] != c and s[j] != '\n':
                j += 2 if s[j] == '\\' else 1
            out.append(s[i:j + 1]); i = j + 1; son = 'a'; continue
        if c == '`' or (c == '}' and yigin and yigin[-1] == 0):
            if c == '}': yigin.pop()
            j = i + 1
            while j < n and s[j] != '`':
                if s[j] == '\\': j += 2; continue
                if s.startswith('${', j): break
                j += 1
            if j < n and s[j] == '`':
                out.append(s[i:j + 1]); i = j + 1; son = 'a'; continue
            out.append(s[i:j + 2]); i = j + 2; yigin.append(0); son = '('; continue
        if c == '/':
            if son == '' or son in ONCE_REGEX or son in ANAHTAR:
                j, kume = i + 1, False
                while j < n and s[j] != '\n':
                    if s[j] == '\\': j += 2; continue
                    if s[j] == '[': kume = True
                    elif s[j] == ']': kume = False
                    elif s[j] == '/' and not kume: break
                    j += 1
                j += 1
                while j < n and (s[j].isalpha()): j += 1
                out.append(s[i:j]); i = j; son = 'a'; continue
            out.append(c); i += 1; son = c; continue
        if c in '{':
            if yigin: yigin[-1] += 1
        elif c == '}':
            if yigin: yigin[-1] -= 1
        if c.isalnum() or c in '_$':
            j = i
            while j < n and (s[j].isalnum() or s[j] in '_$'): j += 1
            w = s[i:j]; out.append(w); i = j; son = w if w in ANAHTAR else 'a'; continue
        if not c.isspace():
            son = c if c in ONCE_REGEX or c in ')]' else c
            if c in ')]': son = 'a'
        out.append(c); i += 1
    return toparla(s, ''.join(out)), say


def css_suz(s):
    out, i, n, say = [], 0, len(s), 0
    while i < n:
        c = s[i]
        if c == '/' and s.startswith('/*', i):
            j = s.find('*/', i + 2); j = n if j < 0 else j + 2
            if CAPA.fullmatch(s[i:j]) or not IC_IZ.search(s[i:j]): out.append(s[i:j]); i = j; continue
            say += 1; out.append(Y + '\n' + Y if '\n' in s[i:j] else Y); i = j; continue
        if c in '\'"':
            j = i + 1
            while j < n and s[j] != c and s[j] != '\n':
                j += 2 if s[j] == '\\' else 1
            out.append(s[i:j + 1]); i = j + 1; continue
        out.append(c); i += 1
    return toparla(s, ''.join(out)), say


def toparla(eski, yeni):
    """Yalnız yorumdan ibaret kalan satır düşer, yorum kırpılan satırın sonu boşluksuz; öteki satırlar (şablon dizgesindeki boş satır dahil) aynen."""
    if Y not in yeni: return eski
    out = []
    for x in yeni.split('\n'):
        if Y in x:
            x = x.replace(Y, '').rstrip()
            if not x.strip(): continue
        out.append(x)
    return '\n'.join(out)


BLOK = re.compile(r'(<script\b([^>]*)>)(.*?)(</script\s*>)|(<style\b[^>]*>)(.*?)(</style\s*>)|<!--.*?-->', re.S | re.I)


def html_suz(s, betikler):
    say = [0]
    def r(m):
        if m.group(1):
            nit = m.group(2)
            if re.search(r'type\s*=\s*["\']?[^"\'>]*json', nit, re.I) or re.search(r'\ssrc\s*=', nit): return m.group(0)
            y, k = js_suz(m.group(3)); say[0] += k
            if y != m.group(3): betikler.append((m.group(3), y, 'module' in nit))
            return m.group(1) + y + m.group(4)
        if m.group(5):
            y, k = css_suz(m.group(6)); say[0] += k
            return m.group(5) + y + m.group(7)
        if ISARET.fullmatch(m.group(0)) or not IC_IZ.search(m.group(0)): return m.group(0)
        say[0] += 1; return ''
    return BLOK.sub(r, s), say[0]


def suz(ad, metin):
    """Tek dosya metnini uzantısına göre süzer (üreticiler yazarken çağırır: çıktıları depodaki süzülmüş yayın kopyasıyla bayt bayt aynı kalır)."""
    if ad.endswith('.html'): return html_suz(metin, [])[0]
    if ad.endswith('.css'): return css_suz(metin)[0]
    if ad.endswith('.js'): return js_suz(metin)[0]
    return metin


def yayin_dosyalari():
    desen = [x.strip() for x in (K / '.vercelignore').read_text().splitlines() if x.strip() and not x.startswith('#')]
    def disari(p):
        dis = False
        for d in desen:
            ters = d.startswith('!'); d = d.lstrip('!')
            if d.endswith('/'): e = p.startswith(d) or ('/' + d) in ('/' + p)
            elif d.startswith('/'): e = fnmatch.fnmatch(p, d[1:]) and '/' not in p
            else: e = fnmatch.fnmatch(p, d) or fnmatch.fnmatch(p, d + '/*') or p == d
            if e: dis = not ters
        return dis
    ls = subprocess.run(['git', '-C', str(K), 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True).stdout.split('\n')
    return [p for p in ls if p and p.endswith(('.html', '.js', '.css')) and not p.startswith('api/') and not disari(p) and (K / p).exists()]


def denetle(betikler):
    """Değişen betik parçaları node --check'ten geçmeli (aslı geçiyorsa). Aynı parça bir kez sınanır."""
    tek = {}
    for a, y, mod in betikler: tek.setdefault(hashlib.sha1((a + '\0' + y).encode()).hexdigest(), (a, y, mod))
    kotu = []
    with tempfile.TemporaryDirectory() as td:
        for h, (a, y, mod) in tek.items():
            uz = '.mjs' if mod else '.js'
            pa, py = os.path.join(td, 'a' + h + uz), os.path.join(td, 'y' + h + uz)
            open(pa, 'w').write(a); open(py, 'w').write(y)
            if subprocess.run(['node', '--check', pa], capture_output=True).returncode == 0 and subprocess.run(['node', '--check', py], capture_output=True).returncode != 0:
                kotu.append(y[:120])
    return len(tek), kotu


def main(arg):
    sina = '--sina' in arg
    liste = [a for a in arg if not a.startswith('--')] or yayin_dosyalari()
    yaz, topl, betikler, sayac = {}, 0, [], {'html': 0, 'js': 0, 'css': 0}
    for rel in liste:
        p = K / rel; s = p.read_text(encoding='utf-8', errors='surrogateescape')
        if rel.endswith('.html'): y, k = html_suz(s, betikler); t = 'html'
        elif rel.endswith('.css'): y, k = css_suz(s); t = 'css'
        else:
            y, k = js_suz(s); t = 'js'
            if y != s: betikler.append((s, y, False))
        if y != s: yaz[p] = y; topl += k; sayac[t] += 1
    n, kotu = denetle(betikler)
    print('yorum süzgeci: kapsam %d dosya · %s %d (html %d · js %d · css %d) · kırpılan yorum %d · sözdizimi sınanan parça %d · bozulan %d'
          % (len(liste), 'değişecek' if sina else 'değişen', len(yaz), sayac['html'], sayac['js'], sayac['css'], topl, n, len(kotu)))
    if kotu:
        for x in kotu[:5]: print('  BOZULDU · ' + x.replace('\n', ' '))
        return 2
    if not sina:
        for p, y in yaz.items(): p.write_text(y, encoding='utf-8', errors='surrogateescape')
    return 1 if sina and yaz else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
