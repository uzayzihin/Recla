// KA22 · DKS §AD arşivi (12 Eki 2026): eski düzeni/bayt eşitliğini sınayan alt testler. Varsayılan koşu taramaz.
// Elle: node --test test/_arsiv-ka22/e-zincir-menu-basim.test.mjs · eşleme: test/_arsiv-ka22/ESLEME.md · kaynak: test/e-zincir-menu.test.mjs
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

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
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
