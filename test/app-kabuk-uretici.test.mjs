// /app kabuk üreticisi emekli · KİKS §EJ (19 Eki): kabuğun tek kaynağı depodaki app/index.html. Üreticinin (tools/kur/kur_tek_app.py) değerli
// kapıları burada doğrudan app/index.html üzerinde koşar; üretici kabuğu yazmaz; F5 "müşteri → aday" çevirisi düştü (§EC1).
//   1 · başlık kapısı: tek <title> ve tek <meta charset> baştaki yerinde; başlıkta "prototip" yok
//   2 · A20 (§EB2): görünür "prototip" 0 (üreticinin muaf listesi + kod içi rota adı); örnek kipte "örnek" işareti var
//   3 · gizlilik (§AS · §EE2 · §EI): tools/kur/gizlilik.py --sina app/index.html → iz 0
//   4 · §DL4: yol seçim paneli kodu (ParaTabaka · paraAc · yolSec · TOKEN_YOK) yorum dışında 0
//   5 · F5 düştü: üretici "müşteri"yi "aday"a çevirmez (kırmızı: eski F5 → "Adaylar" → RET) · 6 · üretici app/index.html'e yazmaz
//   node --test test/app-kabuk-uretici.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const SAYFA = 'app/index.html', URETICI = 'tools/kur/kur_tek_app.py';
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');

export function baslikIz(h) {
  const s = [];
  if ((h.match(/<title>/g) || []).length !== 1) s.push(`<title> ${(h.match(/<title>/g) || []).length}`);
  if (!h.startsWith('<!doctype html><html lang="tr"><head><meta charset="utf-8">') || (h.match(/<meta charset=/g) || []).length !== 1) s.push('meta charset başta tek değil');
  const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (!t.trim()) s.push('başlık boş');
  if (/prototip/i.test(t)) s.push(`başlıkta prototip: ${t}`);
  return s;
}
// üreticinin PROTOTIP_MUAF listesi (kur_tek_app.py) + kabuğun kod içi rota adı (yalnız düzenli ifade, görünmez)
const PROTOTIP_MUAF = /\/prototip\/|tip-prototip|prototip: \{sk: "daha"\}|d === "prototip"|Prototip: akış ve renk|PALET PROTOTİPİ|#a-prototip|\|prototip\)\$\//g;
export function prototipIz(h) {
  const t = yorumsuz(h).replace(PROTOTIP_MUAF, ' ');
  return [...t.matchAll(/prototip|PROTOT[İI]P/gi)].map((m) => t.slice(Math.max(0, m.index - 40), m.index + 48).replace(/\s+/g, ' '));
}
export const dl4Iz = (h) => (yorumsuz(h).match(/ParaTabaka|paraAc|yolSec|TOKEN_YOK/g) || []);

test('EJ2 · başlık kapısı: tek <title> ve tek meta charset baştaki yerinde; kırmızı: iki başlık · "Recla Prototip 4" → RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(baslikIz(h), []);
  assert.ok(baslikIz(h.replace('</title>', '</title><title>x</title>')).length >= 1);
  assert.ok(baslikIz(h.replace(/<title>[^<]*<\/title>/, '<title>Recla Prototip 4</title>')).length >= 1);
});

test('EJ2 · A20 (§EB2): görünür "prototip" 0, örnek kipte "örnek" işareti; kırmızı: "Prototip · örnek veri" → RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(prototipIz(h), []);
  assert.match(h, /\$\{ORNEK && h`<span className="[^"]*" data-ornek="">örnek<\/span>`\}/, 'örnek kipte "örnek" işareti');
  for (const k of ['<span>Prototip · örnek veri</span>', 'ui.bildir("Prototip: istek gönderilmedi")', '<small>prototipte okunmaz</small>'])
    assert.ok(prototipIz(h + k).length >= 1, k);
});

test('EJ2 · gizlilik (§AS · §EE2 · §EI): app/index.html iz 0; kırmızı: iç yol + kaynak kimliği eklenince kapı durur', () => {
  const sina = (f) => spawnSync('python3', [path.join(KOK, 'tools/kur/gizlilik.py'), '--sina', f], { cwd: KOK, encoding: 'utf8' });
  const r = sina(SAYFA); assert.equal(r.status, 0, r.stdout.slice(-400)); assert.match(r.stdout, /kalan iz 0/);
  const tmp = path.join(mkdtempSync(path.join(tmpdir(), 'kabuk-kapi-')), 'kirmizi.html');
  writeFileSync(tmp, oku(SAYFA) + '<p>Bilinc/orkestra/plan-anlik/a.md · N6 gw3Zs3Zn</p>');
  const k = sina(tmp); assert.notEqual(k.status, 0); assert.match(k.stdout, /'iç yol': [1-9]/); assert.match(k.stdout, /'kaynak kimliği': [1-9]/);
});

test('EJ2 · §DL4: yol seçim paneli kodu yorum dışında 0; kırmızı: function ParaTabaka geri gelirse RET', () => {
  const h = oku(SAYFA);
  assert.deepEqual(dl4Iz(h), []);
  assert.ok(dl4Iz(h.replace('</script>', 'function ParaTabaka() {}</script>')).length >= 1);
});

// F5: üreticinin musterisiz'i "müşteri"yi olduğu gibi bırakır; kırmızı örnek eski F5 (git geçmişindeki çeviri) "Adaylar" üretir → RET
const f5Cikti = (kok) => execFileSync('python3', ['-c', "import sys; sys.path.insert(0, sys.argv[1]); import kur_tek_app as t; print(t.musterisiz('Müşteriler · müşteri · İlk müşteri', False))", path.join(kok, 'tools/kur')], { cwd: kok, encoding: 'utf8' }).trim();
export const adayIz = (metin) => (metin.match(/(?<![\p{L}])[Aa]day\p{L}*/gu) || []);
test('EJ2 · F5 düştü: üretici "müşteri"yi çevirmez, f5_kelime.json okunmaz; kırmızı: eski F5 çevirisi "Adaylar" üretir → RET', (t) => {
  assert.equal(f5Cikti(KOK), 'Müşteriler · müşteri · İlk müşteri');
  assert.deepEqual(adayIz(f5Cikti(KOK)), []);
  const u = oku(URETICI);
  assert.doesNotMatch(u, /f5_kelime\.json'\)\.read_text|\(\[Mm\]\)üşteri|'ADAY' \+/, 'F5 çevirisi kodda');
  // kırmızı: F5'in kaldırılmadan önceki hâli (git geçmişi) geçici kopyada koşar
  const eski = spawnSync('git', ['show', '1b1bd160:' + URETICI], { cwd: KOK, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (eski.status !== 0) { t.skip('git geçmişi yok (arşiv kopyası): eski üretici okunamadı'); return; }
  const T = mkdtempSync(path.join(tmpdir(), 'kabuk-f5-'));
  mkdirSync(path.join(T, 'tools/kur'), { recursive: true });
  writeFileSync(path.join(T, URETICI), eski.stdout);
  copyFileSync(path.join(KOK, 'tools/kur/f5_kelime.json'), path.join(T, 'tools/kur/f5_kelime.json'));
  const k = f5Cikti(T);
  assert.ok(adayIz(k).length >= 1, `eski F5 yakalanmadı: ${k}`);
  assert.match(k, /Adaylar/);
});

// üretici app/index.html'e yazmaz (denetçi #209 B1: önceki test üretici kapıya ulaşmadan duruyordu, md5 ölçümü boştu).
//   statik: app/index.html'e yazma (write_text · open(...,'w'/'a'/'x')) 0 · kapı __main__'de --sina dışında ilk iş, kur()'un ilk satırı
//   devingen: üretici yazma işlemleri izlenerek koşar (Path.write_text/write_bytes/open · builtins.open yazma kipleri); çıkış sebebi §EJ2 kapısı, yazma 0
export function yazmaIz(u) {
  const s = [];
  const yazanSatir = u.split('\n').filter((l) => /app\/index\.html/.test(l) && (/\.(?:write_text|write_bytes)\(/.test(l) || (/\bopen\(/.test(l) && /(?:mode\s*=\s*)?['"][wax][bt+]*['"]/.test(l))));
  if (yazanSatir.length) s.push('app/index.html yazma satırı ' + yazanSatir.length);
  if (!/def kur\(kampus\):\n    sys\.exit\(KAPI_EJ2\)\n/.test(u)) s.push('kur() kapıyla başlamıyor');
  if (!/if '--sina' in a and len\(a\) == 1: sys\.exit\(0 if sina\(\) else 1\)\n    sys\.exit\(KAPI_EJ2\)/.test(u)) s.push('komut satırı kapısı kart sayımından önce değil');
  return s;
}
// izleyici: imzalar Python'un kendi imzasıyla aynı (mode) — Python 3.9'da Path.read_text/write_text open'ı mode= ile çağırır; izleyici çökmez.
//   Kendi sınaması önce koşar (izleyici_hata dolu → test kırmızı, "ortam" diye yeşil sayılmaz). Modül adla içe aktarılmaz (runpy: önbellek/yol farkı 0).
const IZLE = String.raw`
import builtins, io, os, pathlib, runpy, sys, json, tempfile, traceback
yaz = []; izleyici_hata = []
def kayit(p, mode):
    try:
        p = os.fspath(p) if not isinstance(p, int) else str(p)
        if 'app/index.html' in str(p).replace('\\', '/') and any(c in str(mode) for c in 'wax+'): yaz.append(str(p))
    except Exception as e: izleyici_hata.append('kayit: ' + repr(e))
_open = builtins.open
def izli_open(file, mode='r', *a, **k):
    kayit(file, mode); return _open(file, mode, *a, **k)
builtins.open = izli_open; io.open = izli_open
_popen = pathlib.Path.open
def izli_popen(self, mode='r', *a, **k):
    kayit(self, mode); return _popen(self, mode, *a, **k)
pathlib.Path.open = izli_popen
for ad in ('write_text', 'write_bytes'):
    asil = getattr(pathlib.Path, ad)
    def sar(asil=asil):
        def f(self, *a, **k):
            kayit(self, 'w'); return asil(self, *a, **k)
        return f
    setattr(pathlib.Path, ad, sar())
# izleyicinin kendi sınaması: okuma çökmez, her yazma biçimi kaydedilir
try:
    d = pathlib.Path(tempfile.mkdtemp()) / 'app'; d.mkdir(); f = d / 'index.html'
    islem = [('yaz', lambda: f.write_text('x')), ('oku', lambda: f.read_text()), ('yaz', lambda: f.write_bytes(b'y')), ('oku', lambda: f.read_bytes()),
             ('yaz', lambda: open(f, 'w').close()), ('yaz', lambda: f.open('a').close()), ('yaz', lambda: open(str(f), mode='w+').close()), ('oku', lambda: open(f).close())]
    for tur, op in islem:
        once = len(yaz); op()
        if (len(yaz) > once) != (tur == 'yaz'): izleyici_hata.append('kendi sınaması: ' + tur + ' işlemi yanlış sayıldı')
except Exception: izleyici_hata.append('kendi sınaması: ' + traceback.format_exc(limit=1))
yaz.clear()
yol = sys.argv[1]
def kos(f):
    try: f(); return 'çıkış yok'
    except SystemExit as e: return str(e.code)
    except BaseException as e: return type(e).__name__ + ': ' + str(e)[:160]
sys.argv = [yol]
neden = kos(lambda: runpy.run_path(yol, run_name='__main__'))
g = {}
def yukle_kur():
    g.update(runpy.run_path(yol, run_name='kta_olcum')); g['kur']({})
kneden = kos(yukle_kur)
print(json.dumps({'neden': neden, 'kur': kneden, 'yazma': yaz, 'izleyici_hata': izleyici_hata, 'python': sys.version.split()[0]}, ensure_ascii=False))
`;
const izle = (dosya, cwd) => JSON.parse(execFileSync('python3', ['-c', IZLE, dosya], { cwd, encoding: 'utf8', timeout: 120000 }).trim().split('\n').pop());

test('EJ1 · üretici app/index.html\'e yazmaz: statik yazma 0 · kapı ilk iş; izlenerek koşulunca çıkış sebebi §EJ2, yazma 0, md5 eşit; mutantlar RET', () => {
  const u = oku(URETICI);
  assert.deepEqual(yazmaIz(u), []);
  const md5 = () => createHash('md5').update(readFileSync(path.join(KOK, SAYFA))).digest('hex');
  const once = md5();
  const r = izle(path.join(KOK, URETICI), KOK);
  assert.deepEqual(r.izleyici_hata, [], 'izleyici çöktü (python ' + r.python + ')');
  // çıkış sebebi açıkça §EJ2 kapısı (başka sebeple çıkış — kasa, fikstür, python farkı — kırmızı)
  assert.equal(r.neden, 'KİKS §EJ2: /app kabuğunun tek kaynağı app/index.html; kur_tek_app.py yazmaz (app/index.html değişmedi)', 'komut satırı çıkış sebebi: ' + r.neden);
  assert.equal(r.kur, r.neden, 'kur() çıkış sebebi kapı olmalı: ' + r.kur);
  assert.deepEqual(r.yazma, []);
  assert.equal(md5(), once, 'app/index.html değişti');
  // kırmızı: yazma satırı geri gelir (statik) · kapılar kalkar (devingen: çıkış sebebi kapı değil)
  const yazmaGeri = [
    u.replace("    sys.exit(KAPI_EJ2)   # yazma satırının yeri", "    open(K / 'app/index.html', 'w').write(tam)   # yazma satırının yeri"),
    u.replace("    sys.exit(KAPI_EJ2)   # yazma satırının yeri", "    (K / 'app/index.html').write_text(tam)   # yazma satırının yeri"),
    u.replace("    sys.exit(KAPI_EJ2)   # yazma satırının yeri", "    with open(str(K / 'app/index.html'), mode='w') as f: f.write(tam)"),
  ];
  for (const [i, m] of yazmaGeri.entries()) { assert.notEqual(m, u, `mutant ${i + 1} kurulamadı`); assert.ok(yazmaIz(m).length >= 1, `yazma mutantı ${i + 1} yaşadı`); }
  const kapisiz = [
    u.replace("    if '--sina' in a and len(a) == 1: sys.exit(0 if sina() else 1)\n    sys.exit(KAPI_EJ2)", "    if '--sina' in a and len(a) == 1: sys.exit(0 if sina() else 1)"),
    u.replace("def kur(kampus):\n    sys.exit(KAPI_EJ2)\n", "def kur(kampus):\n"),
  ];
  const T = mkdtempSync(path.join(tmpdir(), 'kabuk-uretici-'));
  mkdirSync(path.join(T, 'tools/kur'), { recursive: true });
  for (const [i, m] of kapisiz.entries()) {
    assert.notEqual(m, u, `kapı mutantı ${i + 1} kurulamadı`);
    assert.ok(yazmaIz(m).length >= 1, `kapı mutantı ${i + 1} statikte yaşadı`);
    writeFileSync(path.join(T, URETICI), m);
    const k = izle(path.join(T, URETICI), T);
    assert.deepEqual(k.izleyici_hata, [], `kapı mutantı ${i + 1}: izleyici çöktü (ölüm sayılmaz)`);
    const sebep = i === 0 ? k.neden : k.kur;
    assert.ok(!/^KİKS §EJ2: /.test(sebep), `kapı mutantı ${i + 1} devingende yaşadı (sebep: ${sebep})`);
    assert.doesNotMatch(sebep, /TypeError: .*multiple values/, `kapı mutantı ${i + 1}: izleyici imzası çöktü`);
  }
});
