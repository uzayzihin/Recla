// E zincir-menu (2 Eki · şef Recla Move [87765c] · fiş 20261002-2332): /zincir/pcssoft · /zincir/cryptohighway · /zincir/uzayzihin
//   S6 "her yerden her yere": / ve /app'teki ana menü (ortak çubuk + çekmece) aynı kaynaktan: hakkimizda.html'in rc-proto bloğu, yalnız
//   Recla Beyni baş bloğu ve prototip şeridi (serit.js) çıkarılmış hâli (kur_birlestirici.zincir_menu_blok) · çubuğun yeri <body> arkasında.
//   A20 "sanki prototip tek onaylanmış ve canlıya almışız gibi": görünür "prototip · önizleme · örnek" 0 · D9: görünür "ders" 0 · "müşteri" 0.
//   G4: bağlar prototipin içinde kalır (mutlak recla.app bağı 0). noindex korunur · #FF0033 0.
// Kırmızı örnek: tabandaki eski sayfalar (git show TABAN, varsayılan f484e6bd = prototip/tek ucu); git yoksa gömülü örnek.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFALAR = ['zincir/pcssoft/index.html', 'zincir/cryptohighway/index.html', 'zincir/uzayzihin/index.html'];
const BAS = '<!--rc-proto-->', SON = '<!--/rc-proto-->';
const BAS_YER = '<header class="ust ust-menu pb2-yer" aria-label="Recla"></header>';
const SERIT = '<script src="/prototip/serit.js" defer></script>';
const BB = /<style id="bb-css">[\s\S]*?<\/style><script>\(function\(\)\{try\{var d=document,y=location\.pathname[\s\S]*?<\/script><script src="\/prototip\/beyin-katman\.js" defer><\/script>/;

const oku = (r) => readFileSync(path.join(KOK, r), 'utf8');
const hk = oku('hakkimizda.html');
const ORTAK = hk.slice(hk.indexOf(BAS), hk.indexOf(SON) + SON.length);
const MENU_BLOK = ORTAK.replace(SERIT, '').replace(BB, '');

// görünür metin: betik · stil · etiket dışı metin + aria-label (ekran okuyucu da "görür")
const gorunur = (s) => {
  const ar = [...s.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const t = s.replace(/<(script|style|template)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
  return (t + ' ' + ar).replace(/\s+/g, ' ');
};
// Türkçe sözcük araması: \b yok (CLAUDE.md §1) · gövde/ön-ek
const TR_HARF = 'a-zçğıöşüâîû';
const kelime = (govde) => new RegExp(`(^|[^${TR_HARF}])${govde}`, 'i');
const ORNEK = /(^|[^a-zçğıöşü])(örnek|ÖRNEK|Örnek)/;
const denetim = (s) => {
  const g = gorunur(s);
  const b = s.indexOf(BAS) < 0 ? '' : s.slice(s.indexOf(BAS), s.indexOf(SON) + SON.length);
  const govdeBas = s.match(/<body[^>]*>/);
  return {
    menuBlok: b === MENU_BLOK && s.split(BAS).length === 2,
    yalitim: s.includes(SON + '<style id="zincir-menu">header.ust-menu,#menu-panel{overflow-wrap:normal}</style>'),
    menuYeri: !!govdeBas && s.slice(govdeBas.index + govdeBas[0].length).startsWith(BAS_YER) && s.split(BAS_YER).length === 2,
    katmanYok: !s.includes(SERIT) && !s.includes('id="bb-css"') && !s.includes('beyin-katman.js'),
    prototip: !kelime('prototip').test(g) && !kelime('önizleme').test(g) && !ORNEK.test(g),
    ders: !kelime('ders').test(g),
    musteri: !kelime('müşteri').test(g),
    noindex: /<meta name="robots" content="noindex,nofollow">/.test(s),
    ff0033: !/#FF0033|#E0002E/i.test(s),
    mutlakRecla: !/<a\s[^>]*href="https?:\/\/(www\.)?recla\.app/i.test(s),
  };
};
const KAPI = ['menuBlok', 'yalitim', 'menuYeri', 'katmanYok', 'prototip', 'ders', 'musteri', 'noindex', 'ff0033', 'mutlakRecla'];

// Kırmızı: taban sayfalar (eski üretici çıktısı). Her sayfa sorunun kendi kapısında düşmeli.
const TABAN = process.env.TABAN || 'f484e6bd';
const tabanOku = (r) => { try { return execFileSync('git', ['show', `${TABAN}:${r}`], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const GOMULU = {  // tabanın sınanan özellikleri (git yoksa): menüsüz · ÖRNEK/Prototip şeridi · "dersler" · mutlak recla.app bağı
  'zincir/pcssoft/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs-serit" aria-label="Recla örnek işi"><p><b>Örnek iş.</b> Recla\'nın hazırladığı site.</p></div><main><h1>PCSsoft</h1></main></body></html>',
  'zincir/cryptohighway/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><header class="rc"><p><span>ÖRNEK</span>Prototip: yeni sayfa.</p></header><main><a href="https://recla.app/">recla.app</a></main></body></html>',
  'zincir/uzayzihin/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs" aria-label="Örnek sayfa"><p><b>ÖRNEK</b> · Bu sayfa…</p></div><header class="kap ust"><a href="https://recla.app">Recla</a></header><p>Bu prototipte kayıt tutulmaz.</p><span>████ yazılar ve dersler sayfası</span></body></html>',
};
const BEKLENEN_KIRMIZI = {  // her taban sayfanın düşmesi gereken kapılar (sorunun ölçüldüğü yer: VAAT-YUZDE S6 · A20 · D9 + G4)
  'zincir/pcssoft/index.html': ['menuBlok', 'yalitim', 'menuYeri', 'prototip'],
  'zincir/cryptohighway/index.html': ['menuBlok', 'yalitim', 'menuYeri', 'prototip', 'mutlakRecla'],
  'zincir/uzayzihin/index.html': ['menuBlok', 'yalitim', 'menuYeri', 'prototip', 'ders', 'mutlakRecla'],
};

test('kırmızı örnek: taban (eski üretici) sayfaları kapıda düşer', () => {
  let kaynak = 'git ' + TABAN;
  for (const r of SAYFALAR) {
    let s = tabanOku(r);
    if (s == null) { s = GOMULU[r]; kaynak = 'gömülü örnek'; }
    const d = denetim(s);
    for (const k of BEKLENEN_KIRMIZI[r]) assert.equal(d[k], false, `${r} (${kaynak}): ${k} kırmızı olmalıydı`);
  }
});

test('kırmızı örnek: gömülü örnek de düşer (taban nesnesi olmasa bile kapı kör değil)', () => {
  for (const r of SAYFALAR) {
    const d = denetim(GOMULU[r]);
    for (const k of BEKLENEN_KIRMIZI[r]) assert.equal(d[k], false, `${r} gömülü: ${k}`);
  }
  // kapının kendisi: ortak bloğun tamamı (Recla Beyni + şerit) menü bloğu sayılmaz
  const tam = GOMULU['zincir/pcssoft/index.html'].replace('</head>', ORTAK + '</head>').replace('<body>', '<body>' + BAS_YER);
  assert.equal(denetim(tam).menuBlok, false); assert.equal(denetim(tam).katmanYok, false);
});

for (const r of SAYFALAR) {
  test(`${r}: ana menü ortak kaynaktan · uyarı 0 · ders 0 · noindex · #FF0033 0 · mutlak recla.app 0`, () => {
    const d = denetim(oku(r));
    for (const k of KAPI) assert.equal(d[k], true, `${r}: ${k}`);
  });
}

test('uzayzihin marka sayfası: görünür "ders" 0 (kullanıcı 3 Eki 00:5x) · tabanda vardı (kırmızı)', () => {
  assert.equal(denetim(oku('zincir/uzayzihin/marka/index.html')).ders, true);
  const eski = tabanOku('zincir/uzayzihin/marka/index.html') ?? '<p><span>████ yazılar ve dersler sayfası</span></p>';
  assert.equal(denetim(eski).ders, false);
});

test('ortak bloktan menü parçaları: Claude iPhone çubuğu + çekmece (pb2-css · pb2-site · pb2-site-js) var, Recla Beyni ve şerit yok', () => {
  for (const id of ['id="pb2-css"', 'id="pb2-site"', 'id="pb2-site-js"']) assert.ok(MENU_BLOK.includes(id), id);
  assert.ok(ORTAK.includes(SERIT) && BB.test(ORTAK), 'hakkimizda bloğu beklenen parçaları taşımıyor (çıkarma kör kalır)');
  assert.ok(!MENU_BLOK.includes(SERIT) && !BB.test(MENU_BLOK));
});

test('üretici adımı bayt eşit: --zincir-menu --sina yazacak sayfa 0 · tam katmanla yeniden basılmış sayfa adımla geri gelir', () => {
  const r = spawnSync('python3', ['tools/kur/kur_birlestirici.py', '--zincir-menu', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // ortak üreticiler (kur_pb_v2 · kur_beyin_her_yer) tam bloğu basarsa adım sayfayı aynı baytlara döndürür
  const py = `import sys;sys.path.insert(0,'tools/kur');import kur_birlestirici as kb
B,S='<!--rc-proto-->','<!--/rc-proto-->'
h=open('hakkimizda.html').read();t=h[h.index(B):h.index(S)+len(S)]
for r in kb.ZINCIR_MENU:
    s=open(r).read();bozuk=s[:s.index(B)]+t+s[s.index(S)+len(S):]
    assert bozuk!=s and kb.zincir_menu_bas(bozuk)==s,r
print('ok')`;
  const g = spawnSync('python3', ['-c', py], { cwd: KOK, encoding: 'utf8' });
  assert.equal(g.status, 0, g.stdout + g.stderr);
});

// ── Şef kuralı (2 Eki): katmanlar üreticinin içinde · yeniden basım bayt eşit · eski üretici kırmızı ──
// Commit'lenmiş hâlden geçici git çalışma ağacı açılır (kur_mentor git geçmişi okur), üreticiler orada koşar; depo dosyalarına yazılmaz.
//   Yeşil: yeni üreticiler + zincir adımları sonrası değişen 0. Kırmızı: taban (URETICI_TABAN) üreticileri aynı sayfaları farklı basar.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const URETICI_TABAN = process.env.URETICI_TABAN || '9b576d77';
const URETICILER = [['tools/kur/kur_zincir_cryptohighway.py'], ['tools/kur/kur_zincir_uzayzihin.py'], ['tools/kur/kur_mentor.py'], ['tools/kur/kur_birlestirici.py', '--zincir-menu']];
const ZINCIR_ADIM = [['tools/kur/kur_birlestirici.py', '--asistan'], ['tools/kur/kur_birlestirici.py', '--ic-bag'], ['tools/kur/kur_en.py']];
const HEDEF = ['zincir', 'mentor/index.html'];
function agac(fn) {
  const w = path.join(mkdtempSync(path.join(tmpdir(), 'e-zincir-menu-')), 'agac');
  const a = spawnSync('git', ['-C', KOK, 'worktree', 'add', '--detach', w, 'HEAD'], { encoding: 'utf8' });
  if (a.status !== 0) return null;
  try { return fn(w); } finally { spawnSync('git', ['-C', KOK, 'worktree', 'remove', '--force', w]); }
}
const kos = (w, arg) => spawnSync('python3', arg, { cwd: w, encoding: 'utf8', maxBuffer: 1 << 26 });
const degisen = (w) => spawnSync('git', ['-C', w, 'status', '--porcelain', '--', ...HEDEF], { encoding: 'utf8' }).stdout.trim();

test('üretici: yeniden basım bayt eşit (zincir 3 sayfa + marka/hikâye + mentor) · zincir adımları sonra değişen 0', (t) => {
  const r = agac((w) => {
    for (const u of URETICILER) { const k = kos(w, u); if (k.status !== 0) return 'DURDU ' + u.join(' ') + ': ' + (k.stdout + k.stderr).slice(-400); }
    const z = ['zincir/index.html', ...execFileSync('git', ['-C', w, 'ls-files', 'zincir'], { encoding: 'utf8' }).split('\n').filter((x) => x.endsWith('.html')), 'mentor/index.html'];
    const k1 = kos(w, ['tools/kur/kur_kelime.py', '--bas', ...new Set(z)]); if (k1.status !== 0) return 'kur_kelime: ' + k1.stderr.slice(-300);
    for (const u of ZINCIR_ADIM) { const k = kos(w, u); if (k.status !== 0) return 'DURDU ' + u.join(' ') + ': ' + k.stdout.slice(-300); }
    return degisen(w);
  });
  if (r == null) { t.skip('geçici çalışma ağacı açılamadı'); return; }
  assert.equal(r, '', 'yeniden basımda değişen dosya:\n' + r);
});

test(`üretici: kırmızı örnek · taban ${URETICI_TABAN} üreticileri aynı sayfaları farklı basar (menü 0 · eski fiyat)`, (t) => {
  const r = agac((w) => {
    const dosya = ['tools/kur/kur_zincir_cryptohighway.py', 'tools/kur/kur_zincir_uzayzihin.py', 'tools/kur/kur_mentor.py', 'tools/kur/kur_birlestirici.py', 'tools/kur/kur_en.py', 'tools/kur/parca/en-ceviri.json'];
    if (spawnSync('git', ['-C', w, 'checkout', URETICI_TABAN, '--', ...dosya]).status !== 0) return null;
    for (const u of URETICILER.slice(0, 3)) kos(w, u);
    return { degisen: degisen(w), sayfa: Object.fromEntries(SAYFALAR.map((r_) => [r_, denetim(readFileSync(path.join(w, r_), 'utf8'))])),
             mentor: readFileSync(path.join(w, 'zincir/cryptohighway/mentor/index.html'), 'utf8') };
  });
  if (r == null) { t.skip('geçici çalışma ağacı ya da taban üretici yok'); return; }
  assert.notEqual(r.degisen, '', 'taban üreticisi aynı baytları bastı (kırmızı örnek kör)');
  // /zincir/pcssoft'un üreticisi yok (menüyü --zincir-menu adımı basar; o adım tabanda yok → üstteki sayfa kırmızısı)
  for (const r_ of ['zincir/cryptohighway/index.html', 'zincir/uzayzihin/index.html']) assert.equal(r.sayfa[r_].menuBlok, false, r_ + ': taban üreticisinde menü bloğu olmamalı');
  assert.equal(fiyat(r.mentor).enB56, 0, 'taban mentor üreticisi EN katmanını içinde taşımaz: B56 EN 0 olmalı');
});

// /zincir/cryptohighway/mentor: eski fiyat dili 0 · B56 cümlesi TR (görünür + data-tr) ve EN (şef ek: "6 yerde")
const fiyat = (s) => ({ eski: (s.match(/ayda 5\.000 \$|\$5,000 a month/g) || []).length,
  tr: (s.match(/tahmini yeni aylık kârın %10-20(?:'|&#x27;)si; en az 5\.000 \$\/ay\. Ölçülen yeni kârdan %10 performans payı\./g) || []).length,
  enB56: (s.match(/10-20% of the estimated new monthly profit/g) || []).length });
test('mentor: eski "ayda 5.000 $" 0 · B56 cümlesi TR 4 + EN 2 (taban 9b576d77: eski 6 · kırmızı)', () => {
  assert.deepEqual(fiyat(oku('zincir/cryptohighway/mentor/index.html')), { eski: 0, tr: 4, enB56: 2 });
  const eski = (() => { try { return execFileSync('git', ['show', '9b576d77:zincir/cryptohighway/mentor/index.html'], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })()
    ?? '<p class="cagri-not" data-tr="Aylık abonelik ayda 5.000 $." data-en="$5,000 a month">Aylık abonelik ayda 5.000 $.</p>';
  assert.ok(fiyat(eski).eski > 0, 'kırmızı örnek: tabanda eski fiyat vardı');
});
