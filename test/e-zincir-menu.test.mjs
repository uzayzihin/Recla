// E zincir-menu (2 Eki · şef Recla Move [87765c] · fiş 20261002-2332): /zincir/pcssoft · /zincir/cryptohighway · /zincir/uzayzihin
//   S6 "her yerden her yere": / ve /app'teki ana menü (ortak çubuk + çekmece) aynı kaynaktan: hakkimizda.html'in rc-proto bloğu, yalnız
//   Recla Beyni baş bloğu ve prototip şeridi (serit.js) çıkarılmış hâli (kur_birlestirici.zincir_menu_blok) · çubuğun yeri <body> arkasında.
//   A20 "sanki prototip tek onaylanmış ve canlıya almışız gibi": görünür "prototip · önizleme · örnek" 0 · D9: görünür "ders" 0 · "müşteri" 0.
//   G4: bağlar prototipin içinde kalır (mutlak recla.app bağı 0). noindex korunur · #FF0033 0.
// K11 (5 Eki · fabrika kararı 4 Eki, plan-anlik/20261004-FABRIKA-KARARLARI-K-U.md · A138 VD3XtFoP "only one conversion goal and one action
//   for the visitor."): iş ortağı sayfasında Recla kabuğu (ortak çubuk + çekmece + "Teşhis al" + Recla Beyni) ve Recla teşhis eylemi KALKAR.
//   Menü kapıları (menuBlok · yalitim · menuYeri) yerine kabukYok; sınıf kur_birlestirici.ORTAK_KABUKSUZ. Kırmızı: tur 1 ucu 0e1a51cd (menülü).
// Kırmızı örnek: tabandaki eski sayfalar (git show TABAN, varsayılan f484e6bd = prototip/tek ucu); git yoksa gömülü örnek.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// Onarım 1 (3 Eki · denetçi hükmü E-ZINCIR-MENU-DENETCI-HUKUM "test yalnız 3 ana sayfayı sınıyor"): /zincir'in TAMAMI iki sınıfta.
//   MARKA_SAYFA = kur_birlestirici.ZINCIR_MENU (başka markanın sayfası: filtrelenmiş ortak blok) · RECLA_SAYFA = Recla'nın kendi sayfaları
//   (tam rc-proto bloğu). /zincir altında sınıfsız sayfa kalırsa test düşer (yeni sayfa kapı dışında kalmaz).
const SAYFALAR = ['zincir/pcssoft/index.html', 'zincir/cryptohighway/index.html', 'zincir/uzayzihin/index.html',
  'zincir/pcssoft/marka/index.html', 'zincir/cryptohighway/marka/index.html', 'zincir/uzayzihin/marka/index.html', 'zincir/uzayzihin/hikaye/index.html',
  'zincir/cryptohighway/mentor/index.html'];   // K11: CH mentor da iş ortağı sayfası (kabuksuz)
const RECLA_SAYFA = ['zincir/index.html'];
const zincirHtml = (d = 'zincir') => readdirSync(path.join(KOK, k22Eski(d)), { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? zincirHtml(`${d}/${e.name}`) : e.name.endsWith('.html') ? [`${d}/${e.name}`] : []);
const BAS = '<!--rc-proto-->', SON = '<!--/rc-proto-->';
const BAS_YER = '<header class="ust ust-menu pb2-yer" aria-label="Recla"></header>';
const SERIT = '<script src="/prototip/serit.js" defer></script>';
const BB = /<style id="bb-css">[\s\S]*?<\/style><script>\(function\(\)\{try\{var d=document,y=location\.pathname[\s\S]*?<\/script><script src="\/prototip\/beyin-katman\.js" defer><\/script>/;

const oku = (r) => readFileSync(path.join(KOK, k22Eski(r)), 'utf8');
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
    menuBlok: b === MENU_BLOK && s.split(BAS).length === 2,   // K11 öncesi kapı; yalnız eski kırmızı örneklerde okunur
    kabukYok: !s.includes(BAS) && !s.includes(SON) && !s.includes('<style id="zincir-menu">') && !s.includes(BAS_YER) && !s.includes('id="pb2-site-js"')
      && !s.includes('<style id="zincir-renk">') && !s.includes('<!--rc-canli-->') && !/href="\/#teshis-formu"/.test(s),
    katmanYok: !s.includes(SERIT) && !s.includes('id="bb-css"') && !s.includes('beyin-katman.js'),
    prototip: !kelime('prototip').test(g) && !kelime('önizleme').test(g) && !ORNEK.test(g),
    ders: !kelime('ders').test(g),
    musteri: !kelime('müşteri').test(g),
    noindex: /<meta name="robots" content="noindex(,nofollow)?">/.test(s),
    ff0033: !/#FF0033|#E0002E/i.test(s),
    mutlakRecla: !/<a\s[^>]*href="https?:\/\/(www\.)?recla\.app/i.test(s),
  };
};
const KAPI = ['kabukYok', 'katmanYok', 'prototip', 'ders', 'musteri', 'noindex', 'ff0033', 'mutlakRecla'];
// Recla sayfaları: tam ortak blok (Recla Beyni + serit.js dahil) → menü kapısı "ana menü var"; sayfa içeriğindeki "örnek" (ör. "örnekte 63'ten
//   100'e") uyarı değildir → uyarı kapısı not kutusu (role="note") + görünür "prototip". serit.js bu yollarda şerit basmaz (PROTO yalnız /pb ·
//   /karsilastirma; tarayıcı ölçümü plan-anlik/20261002-E-ZINCIR-MENU/serit.mjs, kırmızı /pb'de şerit görünür).
const notlar = (s) => [...s.matchAll(/<(p|div)\b[^>]*role="note"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => gorunur(m[2]));
const SERIT_JS = readFileSync(path.join(KOK, k22Eski('prototip/serit.js')), 'utf8');
const reclaDenetim = (s) => {
  const d = denetim(s);
  return {
    anaMenu: s.split(BAS).length === 2 && s.split('id="pb2-site-js"').length === 2,
    uyariNotu: !notlar(s).some((t) => kelime('prototip').test(t) || kelime('önizleme').test(t) || ORNEK.test(t) || /henüz yayında değil/i.test(t)),
    prototip: !kelime('prototip').test(gorunur(s)),
    ders: d.ders, musteri: d.musteri, noindex: d.noindex, ff0033: d.ff0033, mutlakRecla: d.mutlakRecla,
  };
};
const RECLA_KAPI = ['anaMenu', 'uyariNotu', 'prototip', 'ders', 'musteri', 'noindex', 'ff0033', 'mutlakRecla'];

// Kırmızı: taban sayfalar (eski üretici çıktısı). Her sayfa sorunun kendi kapısında düşmeli.
const TABAN = process.env.TABAN || 'f484e6bd';
const tabanOku = (r) => { try { return execFileSync('git', ['show', `${TABAN}:${r}`], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const GOMULU = {  // tabanın sınanan özellikleri (git yoksa): menüsüz · ÖRNEK/Prototip şeridi · "dersler" · mutlak recla.app bağı
  'zincir/pcssoft/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs-serit" aria-label="Recla örnek işi"><p><b>Örnek iş.</b> Recla\'nın hazırladığı site.</p></div><main><h1>PCSsoft</h1></main></body></html>',
  'zincir/cryptohighway/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><header class="rc"><p><span>ÖRNEK</span>Prototip: yeni sayfa.</p></header><main><a href="https://recla.app/">recla.app</a></main></body></html>',
  'zincir/uzayzihin/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs" aria-label="Örnek sayfa"><p><b>ÖRNEK</b> · Bu sayfa…</p></div><header class="kap ust"><a href="https://recla.app">Recla</a></header><p>Bu prototipte kayıt tutulmaz.</p><span>████ yazılar ve dersler sayfası</span></body></html>',
};
Object.assign(GOMULU, {  // Onarım 1: tabanda menüsüz + ÖRNEK şeridi + mutlak recla.app bağı olan alt sayfalar
  'zincir/pcssoft/marka/index.html': GOMULU['zincir/pcssoft/index.html'],
  'zincir/cryptohighway/marka/index.html': GOMULU['zincir/cryptohighway/index.html'],
  'zincir/uzayzihin/marka/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs" aria-label="Örnek sayfa"><p><b>ÖRNEK</b> · Bu sayfa…</p><p><b>İKİNCİ SEÇENEK</b></p></div><header class="kap ust"><a href="https://recla.app">Recla</a></header><span>████ yazılar ve dersler sayfası</span></body></html>',
  'zincir/uzayzihin/hikaye/index.html': '<html><head><meta name="robots" content="noindex,nofollow"></head><body><div class="zs" aria-label="Örnek sayfa"><p><b>ÖRNEK</b> · Bu sayfa…</p></div><header class="kap ust"><a href="https://recla.app">Recla</a></header><h1>Hikâyem</h1></body></html>',
  'zincir/index.html': '<html><head><meta name="robots" content="noindex"><!--rc-proto--><script id="pb2-site-js"></script><!--/rc-proto--></head><body><div class="ornek" role="note"><p><b>ÖRNEK</b><span>Bu sayfa ve üç sitenin yeni hâli henüz yayında değil.</span></p></div></body></html>',
  'zincir/cryptohighway/mentor/index.html': '<html><head><meta name="robots" content="noindex,nofollow"><!--rc-proto--><script id="pb2-site-js"></script><!--/rc-proto--></head><body><p class="serit-ornek" role="note"><b>Önizleme</b><span>Sayfa henüz yayında değil.</span></p></body></html>',
});
const BEKLENEN_KIRMIZI = {  // her taban sayfanın düşmesi gereken kapılar (sorunun ölçüldüğü yer: VAAT-YUZDE S6 · A20 · D9 + G4)
  'zincir/pcssoft/marka/index.html': ['prototip'],
  'zincir/cryptohighway/marka/index.html': ['prototip', 'mutlakRecla'],
  'zincir/uzayzihin/marka/index.html': ['prototip', 'ders', 'mutlakRecla'],
  'zincir/uzayzihin/hikaye/index.html': ['prototip', 'mutlakRecla'],
  'zincir/index.html': ['uyariNotu'],
  'zincir/cryptohighway/mentor/index.html': ['kabukYok', 'prototip'],
  'zincir/pcssoft/index.html': ['prototip'],
  'zincir/cryptohighway/index.html': ['prototip', 'mutlakRecla'],
  'zincir/uzayzihin/index.html': ['prototip', 'ders', 'mutlakRecla'],
};

test('kırmızı örnek: taban (eski üretici) sayfaları kapıda düşer', () => {
  let kaynak = 'git ' + TABAN;
  for (const r of [...SAYFALAR, ...RECLA_SAYFA]) {
    let s = tabanOku(r);
    if (s == null) { s = GOMULU[r]; kaynak = 'gömülü örnek'; }
    const d = RECLA_SAYFA.includes(r) ? reclaDenetim(s) : denetim(s);
    for (const k of BEKLENEN_KIRMIZI[r]) assert.equal(d[k], false, `${r} (${kaynak}): ${k} kırmızı olmalıydı`);
  }
});

const K11_TABAN = process.env.K11_TABAN || '0e1a51cd';
test(`kırmızı örnek K11: tur 1 ucu ${K11_TABAN} (menülü · Teşhis al) iş ortağı sayfalarında kabukYok kapısında düşer`, () => {
  for (const r of SAYFALAR) {
    let s; try { s = execFileSync('git', ['show', `${K11_TABAN}:${r}`], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); }
    catch { s = oku(r).replace('</head>', ORTAK + '</head>').replace(/<body([^>]*)>/, '<body$1>' + BAS_YER); }   // gömülü: bugünkü sayfa + ortak blok
    assert.equal(denetim(s).kabukYok, false, r + ': kırmızı örnek kör');
  }
});

test('kırmızı örnek: gömülü örnek de düşer (taban nesnesi olmasa bile kapı kör değil)', () => {
  for (const r of [...SAYFALAR, ...RECLA_SAYFA]) {
    const d = RECLA_SAYFA.includes(r) ? reclaDenetim(GOMULU[r]) : denetim(GOMULU[r]);
    for (const k of BEKLENEN_KIRMIZI[r]) assert.equal(d[k], false, `${r} gömülü: ${k}`);
  }
  // kapının kendisi: ortak bloğun tamamı (Recla Beyni + şerit) menü bloğu sayılmaz
  const tam = GOMULU['zincir/pcssoft/index.html'].replace('</head>', ORTAK + '</head>').replace('<body>', '<body>' + BAS_YER);
  assert.equal(denetim(tam).menuBlok, false); assert.equal(denetim(tam).katmanYok, false);
});

for (const r of SAYFALAR) {
  test(`${r}: Recla kabuğu 0 (K11) · uyarı 0 · ders 0 · noindex · #FF0033 0 · mutlak recla.app 0`, () => {
    const d = denetim(oku(r));
    // CH mentor: gövde metni "örnek sayfası" der (içerik, uyarı değil; K11 metne dokunmaz) → eski Recla sayfası kuralı: uyarı notu 0 + "prototip" 0
    const icerikOrnek = r === 'zincir/cryptohighway/mentor/index.html';
    if (icerikOrnek) { const rd = reclaDenetim(oku(r)); assert.ok(rd.uyariNotu && rd.prototip, `${r}: uyarı notu / prototip`); }
    for (const k of KAPI) if (!(icerikOrnek && k === 'prototip')) assert.equal(d[k], true, `${r}: ${k}`);
  });
}
for (const r of RECLA_SAYFA) {
  test(`${r} (Recla sayfası): ana menü var · uyarı notu 0 · prototip 0 · ders 0 · noindex · #FF0033 0 · mutlak recla.app 0`, () => {
    const d = reclaDenetim(oku(r));
    for (const k of RECLA_KAPI) assert.equal(d[k], true, `${r}: ${k}`);
  });
}

test('/zincir kapsamı: her .html iki sınıftan birinde · iş ortağı sınıfı = kur_birlestirici.ORTAK_KABUKSUZ (/zincir altı)', () => {
  const hepsi = zincirHtml().sort(), sinifli = [...SAYFALAR, ...RECLA_SAYFA].sort();
  assert.deepEqual(hepsi, sinifli, 'sınıfsız ya da eksik /zincir sayfası');
  const z = spawnSync('python3', ['-c', "import sys;sys.path.insert(0,'tools/kur');import kur_birlestirici as kb;print('\\n'.join(r for r in kb.ORTAK_KABUKSUZ if r.startswith('zincir/')))"], { cwd: KOK, encoding: 'utf8' });
  assert.equal(z.status, 0, z.stderr);
  assert.deepEqual(z.stdout.trim().split('\n').sort(), [...SAYFALAR].sort());
});

test('serit.js: şerit yalnız /pb ve /karsilastirma yolunda (Recla sayfalarında yükleme var, şerit 0)', () => {
  assert.match(SERIT_JS, /pb = burada === "\/pb" \|\| burada\.indexOf\("\/pb\/"\) === 0;\s*var PROTO = pb \|\| burada === "\/karsilastirma" \|\| burada\.indexOf\("\/karsilastirma\/"\) === 0;/);
  assert.match(SERIT_JS, /if \(!PROTO\) \{ var y0 = d\.getElementById\("rc-serit-yer"\); if \(y0\) y0\.parentNode\.removeChild\(y0\); kok\.style\.setProperty\("--rc-h", "0px"\); return; \}/);
  for (const r of RECLA_SAYFA) assert.ok(oku(r).includes(SERIT), r + ': tam blok serit.js taşımalı (düzen sınıfları)');
});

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

test('üretici adımı bayt eşit: --zincir-menu --sina yazacak sayfa 0 · ortak blok basılmış sayfa adımla kabuksuz hâline döner (K11)', () => {
  const r = spawnSync('python3', ['tools/kur/kur_birlestirici.py', '--zincir-menu', '--sina'], { cwd: KOK, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  // ortak üreticiler (kur_pb_v2 · kur_beyin_her_yer) tam bloğu basarsa adım sayfayı aynı baytlara döndürür
  const py = `import sys;sys.path.insert(0,'tools/kur');import kur_birlestirici as kb
B,S='<!--rc-proto-->','<!--/rc-proto-->'
h=open('old/hakkimizda.html').read();   # KA22: ortak blok kaynağı arşiv sayfasıt=h[h.index(B):h.index(S)+len(S)]
from kur_tek_onarim import BAS_YER
import re
for r in kb.ORTAK_KABUKSUZ:
    s=open(r).read();bozuk=re.sub(r'<body([^>]*)>',lambda m:m.group(0)+BAS_YER,s.replace('</head>',t+kb.YALITIM+'</head>',1),count=1)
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
import { k22Eski, k22Yeni } from './_ka22.mjs';
const URETICI_TABAN = process.env.URETICI_TABAN || '9b576d77';
const URETICILER = [['tools/kur/kur_zincir_cryptohighway.py'], ['tools/kur/kur_zincir_uzayzihin.py'], ['tools/kur/kur_mentor.py'], ['tools/kur/kur_birlestirici.py', '--zincir-menu']];
// B63 (3 Eki): görünür kampüs adı ortak kelime katmanında (kur_kelime --bas → kur_kampus); birleşik zincirde EN'den önce koşar
// tek tam (3 Eki): tek-son dalında zincirin son katmanı kur_tek_son (rc-canli bloğu + rc-canli-css); kaynak hattında yok
const ZINCIR_ADIM = [['tools/kur/kur_birlestirici.py', '--asistan'], ['tools/kur/kur_birlestirici.py', '--ic-bag'], ['tools/kur/kur_kelime.py', '--bas'], ['tools/kur/kur_en.py'], ['tools/kur/kur_tek_son.py']];
const HEDEF = ['zincir', 'mentor/index.html'];
function agac(fn) {
  const w = path.join(mkdtempSync(path.join(tmpdir(), 'e-zincir-menu-')), 'agac');
  const a = spawnSync('git', ['-C', KOK, 'worktree', 'add', '--detach', w, 'HEAD'], { encoding: 'utf8' });
  if (a.status !== 0) return null;
  try { return fn(w); } finally { spawnSync('git', ['-C', KOK, 'worktree', 'remove', '--force', w]); }
}
const kos = (w, arg) => spawnSync('python3', arg, { cwd: w, encoding: 'utf8', maxBuffer: 1 << 26 });
const degisen = (w) => spawnSync('git', ['-C', w, 'status', '--porcelain', '--', ...HEDEF], { encoding: 'utf8' }).stdout.trim();

test('üretici: yeniden basım bayt eşit (/zincir 7 menülü sayfa + hub + iki mentor) · zincir adımları sonra değişen 0', (t) => {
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
    const dosya = ['tools/kur/kur_zincir_cryptohighway.py', 'tools/kur/kur_zincir_uzayzihin.py', 'tools/kur/kur_mentor.py', 'tools/kur/kur_birlestirici.py', 'tools/kur/kur_en.py', 'tools/kur/parca/en-ceviri.json', 'tools/kur/kimlikler3.js'];   // B63: taban kur_mentor ad sözlüğünde kampüs eki bekler
    if (spawnSync('git', ['-C', w, 'checkout', URETICI_TABAN, '--', ...dosya]).status !== 0) return null;
    for (const u of URETICILER.slice(0, 3)) kos(w, u);
    return { degisen: degisen(w), sayfa: Object.fromEntries(SAYFALAR.map((r_) => [r_, denetim(readFileSync(path.join(w, r_), 'utf8'))])),
             mentor: readFileSync(path.join(w, 'zincir/cryptohighway/mentor/index.html'), 'utf8') };
  });
  if (r == null) { t.skip('geçici çalışma ağacı ya da taban üretici yok'); return; }
  assert.notEqual(r.degisen, '', 'taban üreticisi aynı baytları bastı (kırmızı örnek kör)');
  // /zincir/pcssoft'un üreticisi yok (menüyü --zincir-menu adımı basar; o adım tabanda yok → üstteki sayfa kırmızısı)
  // Onarım 1: taban üreticileri alt sayfalara mutlak recla.app bağı basar (marka · hikâye)
  for (const r_ of ['zincir/cryptohighway/marka/index.html', 'zincir/uzayzihin/marka/index.html', 'zincir/uzayzihin/hikaye/index.html']) assert.equal(r.sayfa[r_].mutlakRecla, false, r_ + ': taban üreticisinde mutlak bağ olmalıydı');
  assert.equal(fiyat(r.mentor).enB56, 0, 'taban mentor üreticisi EN katmanını içinde taşımaz: B56 EN 0 olmalı');
});

// /zincir/cryptohighway/mentor: eski fiyat dili 0 · B56 cümlesi TR (görünür + data-tr) ve EN (şef ek: "6 yerde")
const fiyat = (s) => ({ eski: (s.match(/ayda 5\.000 \$|\$5,000 a month/g) || []).length,
  tr: (s.match(/tahmini yeni aylık kârın %10-20(?:'|&#x27;)si; en az 5\.000 \$\/ay\. Ölçülen yeni kârdan %10 performans payı\./g) || []).length,
  enB56: (s.match(/10-20% of the estimated new monthly profit/g) || []).length });
// K11: Recla fiyat notu teşhis çağrısının altındaydı (CAGRI_NOT); iş ortağı sayfasında Recla eylemi yok → B56 cümlesi de 0
test('mentor: eski "ayda 5.000 $" 0 · K11 sonrası Recla fiyat notu 0 (taban 9b576d77: eski 6 · kırmızı)', () => {
  assert.deepEqual(fiyat(oku('zincir/cryptohighway/mentor/index.html')), { eski: 0, tr: 0, enB56: 0 });
  const eski = (() => { try { return execFileSync('git', ['show', '9b576d77:zincir/cryptohighway/mentor/index.html'], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })()
    ?? '<p class="cagri-not" data-tr="Aylık abonelik ayda 5.000 $." data-en="$5,000 a month">Aylık abonelik ayda 5.000 $.</p>';
  assert.ok(fiyat(eski).eski > 0, 'kırmızı örnek: tabanda eski fiyat vardı');
});

// ── Onarım 2 (3 Eki · şef kararı + denetçi 2. tur): zincir sayfaları kendi markalarının nötr tonlarını korur ──
//   Ortak blok :root[data-zemin="duz"]{--zemin … !important} sayfanın tonunu eziyordu (pcssoft/marka zemin #FFFFFF → #F9F9F7).
//   Ölçüldü: palet-site.css (html:root[data-pp="ppb"]) da ezer: uzayzihin/marka --vurgu #B01B38→#C85A3A · --serif → sans.
//   Kapı tarayıcıda: sayfanın KENDİ <style>'ında tanımlı her değişken (denetçi ölçütü --zemin · --kart · --murekkep bunun içinde) + gövde
//   zemini ve yazısı, menüsüz taban sayfayla açık ve koyu temada eşit. Taban: menüden önceki hâl (alt sayfalar e9deff83 · ana sayfalar 9b576d77). Kırmızı: d7498014 (renk geri
//   yüklemesi yok) aynı kapıda düşer. Playwright ya da taban nesnesi yoksa test "atlandı" der (sessiz yeşil yok).
const RENK_TABAN = { 'zincir/pcssoft/marka/index.html': 'e9deff83', 'zincir/cryptohighway/marka/index.html': 'e9deff83',
  'zincir/uzayzihin/marka/index.html': 'e9deff83', 'zincir/uzayzihin/hikaye/index.html': 'e9deff83',
  'zincir/pcssoft/index.html': '9b576d77', 'zincir/cryptohighway/index.html': '9b576d77', 'zincir/uzayzihin/index.html': '9b576d77' };
const RENK_KIRMIZI = { sha: 'd7498014', sayfa: ['zincir/pcssoft/marka/index.html', 'zincir/uzayzihin/marka/index.html'] };
const gitOku = (sha, r) => { try { return execFileSync('git', ['show', `${sha}:${r}`], { cwd: KOK, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }); } catch { return null; } };
const sayfaDegisken = (html) => [...new Set([...[...html.replace(/<!--rc-proto-->[\s\S]*?<!--\/rc-proto-->/, '').matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
  .map((m) => m[1]).join(' ').matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))];
async function renkOlc(isler) {  // isler: [[anahtar, yol, html, değişkenler]] → { anahtar: { light, dark } }
  let srvMod; try { srvMod = await import(path.join(KOK, k22Eski('tools/kur/tek_fark/srv.mjs'))); } catch { return null; }
  const { srv, U } = await srvMod.sunucu(); const b = await srvMod.chromium.launch({ headless: true }); const out = {};
  try {
    for (const [k, yol, html, adlar] of isler) for (const tema of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, colorScheme: tema }); const p = await ctx.newPage();
      await p.route(U + yol, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
      await p.goto(U + yol, { waitUntil: 'load' }); await p.waitForTimeout(300);
      (out[k] ??= {})[tema] = await p.evaluate((a) => { const r = getComputedStyle(document.documentElement), g = getComputedStyle(document.body);
        return { ...Object.fromEntries(a.map((n) => [n, r.getPropertyValue(n).trim()])), govde: g.backgroundColor, yazi: g.color }; }, adlar);
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  return out;
}
const renkFark = (taban, simdi) => Object.keys(taban).flatMap((tema) => Object.keys(taban[tema])
  .filter((a) => (taban[tema][a] !== '' || ['govde', 'yazi'].includes(a)) && taban[tema][a] !== simdi[tema][a]).map((a) => `${tema} ${a}: ${taban[tema][a]} → ${simdi[tema][a]}`));

test('renk: menülü sayfalar kendi nötr tonunu korur (taban = menüden önce) · kırmızı d7498014 düşer', async (t) => {
  const isler = [];
  for (const [r, sha] of Object.entries(RENK_TABAN)) {
    const tb = gitOku(sha, r); if (tb == null) { t.skip(`taban ${sha} nesnesi yok`); return; }
    const yol = '/' + r.replace(/index\.html$/, '');
    const adlar = sayfaDegisken(tb);
    isler.push([r + '|taban', yol, tb, adlar], [r + '|simdi', yol, oku(r), adlar]);
    if (RENK_KIRMIZI.sayfa.includes(r)) { const k = gitOku(RENK_KIRMIZI.sha, r); if (k == null) { t.skip('kırmızı nesne yok'); return; } isler.push([r + '|kirmizi', yol, k, adlar]); }
  }
  const o = await renkOlc(isler);
  if (o == null) { t.skip('playwright / yerel sunucu yok'); return; }
  for (const r of Object.keys(RENK_TABAN)) assert.deepEqual(renkFark(o[r + '|taban'], o[r + '|simdi']), [], r);
  for (const r of RENK_KIRMIZI.sayfa) assert.notDeepEqual(renkFark(o[r + '|taban'], o[r + '|kirmizi']), [], r + ': kırmızı örnek kör');
  assert.equal(o['zincir/pcssoft/marka/index.html|simdi'].light.govde, 'rgb(255, 255, 255)', 'pcssoft/marka zemini #FFFFFF (şef kararı)');
  assert.equal(o['zincir/uzayzihin/marka/index.html|simdi'].light['--vurgu'], '#B01B38', 'uzayzihin/marka marka kırmızısı');
  for (const a of ['--zemin', '--kart', '--murekkep']) assert.ok(a in o['zincir/pcssoft/marka/index.html|simdi'].light, 'denetçi ölçütü ' + a + ' kapıda');
});

// K11: ortak blok yok → onu ezen renk geri yüklemesi (zincir-renk) ve menü yalıtımı da yok; sayfanın tonu kendi :root'undan (üstteki renk testi)
test('K11: iş ortağı sayfalarında zincir-renk · zincir-menu yalıtımı · palet/çerçeve bağı 0', () => {
  for (const r of SAYFALAR) {
    const s = oku(r);
    assert.equal(s.split('<style id="zincir-renk">').length, 1, r);
    assert.ok(!s.includes('<style id="zincir-menu">') && !s.includes('/prototip/palet-site.css') && !s.includes('/prototip/cerceve.css'), r);
  }
});

test('mentor açıklaması: "Önizleme" 0 (og:description · JSON-LD · description) · d7498014 kırmızı', () => {
  assert.equal((oku('zincir/cryptohighway/mentor/index.html').match(/Önizleme/g) || []).length, 0);
  const eski = gitOku('d7498014', 'zincir/cryptohighway/mentor/index.html') ?? '<meta name="description" content="… Önizleme.">';
  assert.ok((eski.match(/Önizleme/g) || []).length > 0, 'kırmızı örnek');
});
