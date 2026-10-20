// /app/mentor + /app/runkeyboard · /app'in Claude iPhone dili (üst çubuk · 22 px kart · ≥44 dokunma · PPB) · şerit, kareli zemin, boş koyu kutu 0
//   node --test test/e-mentor-rk.test.mjs
// Kırmızı örnek: aynı denetleyici taban sürümde (7cd1a186) bulgu vermeli; vermiyorsa kör.
import { tabloDisiMusteri } from './_musteri.mjs';   // DKS §AV: KA23 tablosu dışı "müşteri" (patronun müşterisi izinli)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { k22Eski, k22Yeni } from './_ka22.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFALAR = { mentor: 'app/mentor/index.html', runkeyboard: 'app/runkeyboard/index.html' };
const TABAN = '7cd1a186';
const oku = (y) => readFileSync(path.join(KOK, k22Eski(y)), 'utf8');
const taban = (y) => { try { return execSync(`git -C "${KOK}" show ${TABAN}:${y}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const stiller = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
// Seçicinin BÜTÜN kuralları (sonradan gelen ezici kural da görülür); tek gövde isteyen yer birleşik gövdeyi alır, son yazan kazanır.
const kurallar = (css, secici) => [...css.matchAll(new RegExp('(?:^|[}\\n])' + secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}', 'g'))].map((m) => m[1]);
const deger = (govdeler, ozellik) => { let v = null; for (const g of govdeler) for (const m of g.matchAll(new RegExp('(?:^|;)\\s*' + ozellik + ':([^;]*)', 'g'))) v = m[1].trim(); return v; };
const kural = (css, secici) => { const g = kurallar(css, secici); return g.length ? g.join(';') : null; };
// Görünür metin: stil, betik içi dizgeler hariç değil (betik metni sayfaya basılıyor), yorumlar hariç.
// Taban nesnesi yoksa (başka makine, sığ klon) kırmızı örnek atlanmaz: tabanın sınanan özelliklerini taşıyan gömülü örnek kullanılır.
const GOMULU = {
  mentor: '<style>:root{--bekle:#E8B45A}.kart{border-radius:20px}.cip{min-height:32px}</style><div class="proto-bant">Prototip · örnek kayıtlar.</div>',
  runkeyboard: '<style>:root{--amber:#E8B45A}.kart{border-radius:20px}body::before{background-image:linear-gradient(red,red)}</style><div class="serit"><b>PROTOTİP</b></div><span>veri okunuyor…</span><script>/* E-ADIMI madde 5 */</script>',
};
const metin = (html) => html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '');

export function denetle(html, ad) {
  const b = [];
  const css = stiller(html);
  // 1 · üst çubuk /app ile aynı
  if (!/<header class="ust cb">/.test(html)) b.push('Claude çubuğu yok');
  const cb = kural(css, '.cb') || '';
  if (!/height:60px/.test(cb) || !/blur\(20px\)/.test(cb) || !/background:var\(--bar\)/.test(cb)) b.push('çubuk 60 px + bulanık zemin değil');
  const yuv = kural(css, '.cb-yuv') || '';
  if (!/width:44px/.test(yuv) || !/height:44px/.test(yuv) || !/border-radius:50%/.test(yuv) || !/background:var\(--kart\)/.test(yuv)) b.push('yuvarlak beyaz 44 px düğme değil');
  if (!/font-size:17px/.test(kural(css, '.cb-ad') || '') || !/font-size:15px/.test(kural(css, '.cb-alt') || '')) b.push('ortada 17 px başlık + 15 px alt satır değil');
  const yuvSay = (html.match(/class="cb-yuv"/g) || []).length;
  if (yuvSay < 1) b.push('yuvarlak düğme 0');
  // 2 · şerit · kareli zemin · boş koyu kutu 0
  for (const [n, re] of [['prototip şeridi', /class="(proto-bant|prototip-serit|serit)"/], ['PROTOTİP etiketi', /PROTOTİP|<span class="ornek">prototip<\/span>/],
    ['"Prototip" sözü (şerit/alt yazı)', /(?<!\p{L})Prototip(?:\s*[·.;]|te |\s+olduğu)/u], ['kareli zemin', /body::before\{[^}]*linear-gradient/],
    ['Recla Beyni boş kutusu', /veri okunuyor|beyin-katman\.js|id="bb-css"/]]) if (re.test(n === 'kareli zemin' ? css : html)) b.push(n);
  // 3 · kart köşesi 22 px
  const kartlar = ad === 'mentor' ? ['.kart', '.bolum-kart', '.kutu', '.dugum', '.uyari'] : ['.kart', '.site', '.onay-kart', '.durust'];
  for (const k of kartlar) if (deger(kurallar(css, k), 'border-radius') !== '22px') b.push('kart köşesi 22 değil: ' + k);
  // 4 · dokunma ≥44 (taban 32 px olan dokunulur öğeler)
  for (const k of ['.cip', '.kanitlar a', 'details.kay summary', '.ac-bag']) { const v = deger(kurallar(css, k), 'min-height'); if (v && parseFloat(v) < 44) b.push('dokunma <44: ' + k); }
  // 5 · 375'te tek sütun (mentor durum kartları)
  if (ad === 'mentor' && !/@media \(max-width:599px\)\{\.beyin-dugum\{grid-template-columns:minmax\(0,1fr\)\}\}/.test(css)) b.push('375 tek sütun değil');
  // 6 · palet: #FF0033 ailesi 0 · #34C759 yazı rengi değil · açık temada --bekle/--amber PPB #8A5A00
  if (/#FF0033|#E0002E/i.test(html)) b.push('#FF0033 ailesi');
  if (/(?<![-\w])color:\s*(#34C759|var\(--pil\))/i.test(css)) b.push('#34C759 yazı rengi');
  const acik = css.match(/:root\{([^}]*)\}/);
  if (!acik || !/--(bekle|amber):#8A5A00/.test(acik[1])) b.push('açık tema bekleme rengi PPB değil');
  // 7 · iç iz · müşteri
  const m = metin(html);
  if (tabloDisiMusteri(m.replace(/<[^>]+>/g, ' ')).length) b.push('müşteri');   // DKS §AV: KA23 tablo dışı "müşteri" (patronun müşterisi izinli)
  if (/Bilinc\/|Robotlar\/|\/Users\/|fisler\/|E-ADIMI|(?<!\p{L})madde \d|Ö5|(?<!\p{L})şef(?!\p{L})/u.test(html)) b.push('iç iz');
  // onarım 2: K numarası iç izdir (sayfada basılmaz) · prototip katmanı (serit.js · ölü .prototip-serit CSS) yok
  if (/(?<![\w])K\d+/.test(metin(html).replace(/<script\b[^>]*src=[^>]*><\/script>/g, '')) || /el\("b", "kno", r\.k\)/.test(html)) b.push('K kodu');
  if (/\/prototip\/serit\.js|\.prototip-serit\{/.test(html)) b.push('prototip katmanı');
  return b;
}

for (const [ad, yol] of Object.entries(SAYFALAR)) {
  test(`${ad}: Claude iPhone dili · şerit/kareli/boş kutu 0 · 22 px · ≥44 · PPB · iç iz 0`, () => {
    assert.deepEqual(denetle(oku(yol), ad), []);
  });
  test(`${ad}: kırmızı örnek · taban ${TABAN} (yoksa gömülü örnek) aynı denetleyicide düşer`, () => {
    const eski = taban(yol) ?? GOMULU[ad];
    const b = denetle(eski, ad);
    for (const x of ['Claude çubuğu yok', 'yuvarlak düğme 0', 'açık tema bekleme rengi PPB değil']) assert.ok(b.includes(x), `taban ${ad}: '${x}' yakalanmadı → ${b.join(' | ')}`);
    assert.ok(b.some((x) => x.startsWith('kart köşesi 22 değil')), 'kart köşesi kırmızısı yok');
    if (ad === 'mentor') for (const x of ['prototip şeridi', '375 tek sütun değil', 'dokunma <44: .cip']) assert.ok(b.includes(x), x);
    if (ad === 'runkeyboard') for (const x of ['prototip şeridi', 'PROTOTİP etiketi', 'kareli zemin', 'Recla Beyni boş kutusu', 'iç iz']) assert.ok(b.includes(x), x);
  });
}

test('kırmızı örnek: yeni sayfaya #FF0033 · şerit · müşteri · 32 px düğme eklenince denetleyici durur', () => {
  // app/kabuk-gercek: ilk <style> oturum kapısının bloğu (kabuk-oturum-css); kırmızı örnek sayfanın kendi stil bloğuna eklenir
  const k = oku(SAYFALAR.mentor).replace(/(<style(?! id="kabuk-oturum-css")[^>]*>[\s\S]*?)<\/style>/, '$1.cip{min-height:32px}\n.x{color:#FF0033}</style>').replace('<main id="ekran">', '<div class="proto-bant">Prototip · örnek</div><main id="ekran"><p>müşteri</p>');
  const b = denetle(k, 'mentor');
  for (const x of ['#FF0033 ailesi', 'prototip şeridi', 'müşteri', 'dokunma <44: .cip']) assert.ok(b.includes(x), x + ' yakalanmadı → ' + b.join(' | '));
});

test('davranış korunur: Mentor menü/İşler/Onay kimlikleri, Run Keyboard köprü kimlikleri ve üç teşhis bağlantısı yerinde', () => {
  const m = oku(SAYFALAR.mentor), r = oku(SAYFALAR.runkeyboard);
  // TUR 3 · D2 (şef 6 Eki): kabukla gizli yan menü (yan · sIsler · sOnay · robotLogo) /app çekmecesinin kopyasıydı, basılmaz; betikler yoksa atlar
  for (const id of ['menuDugme', 'ekran', 'pencere']) assert.ok(m.includes(`id="${id}"`), 'mentor: ' + id);
  for (const id of ['yan', 'sIsler', 'sOnay', 'robotLogo']) assert.ok(!m.includes(`id="${id}"`), 'mentor gizli kopya: ' + id);
  for (const id of ['kopruPil', 'kopruNokta', 'kopruYazi', 'kopruAc', 'olgu', 'alt', 'tablo', 'iz']) assert.ok(r.includes(`id="${id}"`), 'runkeyboard: ' + id);
  assert.ok((r.match(/href="\/teshis#teshis-formu"/g) || []).length >= 3);   // KA22: form /teshis sayfasında
  assert.match(m, /<title>Recla · Mentor<\/title>/);
});

// ── Onarım 1 · fark üreticide: yeniden basım bayt eşit · eski üretici kırmızı · RK robot listesinde yok · veri "prototip" 0 · çekmece /app gibi itilir
const MENTOR_KAYNAK = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-mentor-prototip/site/app/index.html';
const RK_KAYNAK = '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-runkeyboard/site/app/runkeyboard/veri.json';
// Üreticiyi DOSYA YAZMADAN koşturur: mentor() + gizlilik.gizle (bas() ile aynı zincir) ya da uret() → stdout
function mentorBas(uretici) {
  const py = `import sys, importlib.util\nsys.path.insert(0, ${JSON.stringify(path.join(KOK, k22Eski('tools/kur')))})\nimport gizlilik\nsp = importlib.util.spec_from_file_location('u', ${JSON.stringify(uretici)})\nu = importlib.util.module_from_spec(sp); sp.loader.exec_module(u)\nsys.stdout.write(gizlilik.gizle(u.mentor((u.MENTOR / 'app/index.html').read_text(encoding='utf-8'))))`;
  return execSync('python3 -', { input: py, maxBuffer: 1 << 26, cwd: KOK }).toString();
}
function veriBas(uretici) {
  const py = `import sys, json, importlib.util\nsp = importlib.util.spec_from_file_location('r', ${JSON.stringify(uretici)})\nr = importlib.util.module_from_spec(sp); sp.loader.exec_module(r)\nc, _ = r.uret(json.load(open(r.KAYNAK, encoding='utf-8')))\nsys.stdout.write(json.dumps(c, ensure_ascii=False, indent=1) + "\\n")`;
  return execSync('python3 -', { input: py, maxBuffer: 1 << 26, cwd: KOK }).toString();
}
const tabanDosya = (y, ad) => { const t = taban(y); if (t == null) return null; const p = path.join(mkdtempSync(path.join(tmpdir(), 'e-mentor-rk-')), ad); writeFileSync(p, t); return p; };

test('mentor: üretici (kur_tek_app_alt.py) yeniden basımı yayındaki dosyayla bayt eşit', (t) => {
  if (!existsSync(MENTOR_KAYNAK)) { t.skip('Mentor kaynağı bu makinede yok'); return; }
  assert.equal(mentorBas(path.join(KOK, k22Eski('tools/kur/kur_tek_app_alt.py'))), oku(SAYFALAR.mentor));
});

test(`mentor: kırmızı örnek · taban ${TABAN} üreticisiyle basım denetleyicide düşer`, (t) => {
  const eski = tabanDosya('tools/kur/kur_tek_app_alt.py', 'kur_tek_app_alt.py');
  if (!eski || !existsSync(MENTOR_KAYNAK)) { t.skip('taban üretici ya da kaynak yok'); return; }
  const b = denetle(mentorBas(eski), 'mentor');
  for (const x of ['Claude çubuğu yok', 'prototip şeridi', '375 tek sütun değil', 'dokunma <44: .cip']) assert.ok(b.includes(x), x + ' → ' + b.join(' | '));
});

test('runkeyboard: veri.json üreticisi (kur_runkeyboard.py) yeniden basımı bayt eşit · "prototip" 0 · taban üreticisi kırmızı', (t) => {
  const v = oku('app/runkeyboard/veri.json');
  assert.doesNotMatch(v, /prototip/i);
  assert.equal(JSON.parse(v).halkalar[2].etiket, 'Yeni site');
  if (!existsSync(RK_KAYNAK)) { t.skip('RK kaynağı bu makinede yok'); return; }
  assert.equal(veriBas(path.join(KOK, k22Eski('tools/kur/runkeyboard/kur_runkeyboard.py'))), v);
  const eski = tabanDosya('tools/kur/runkeyboard/kur_runkeyboard.py', 'kur_runkeyboard.py');
  if (eski) assert.match(veriBas(eski), /"etiket": "Prototip"/, 'taban üreticisi "Prototip" basmalı (kırmızı örnek)');
});

test('runkeyboard: sayfada görünür "prototip" 0 · Recla Beyni katmanı kur_birlestirici --robot listesinde yok', () => {
  // DUR-DÜZELT (6 Eki): tek logo dosyasının yolu (/prototip/recla-logo-ana*.svg) görünür sözcük değil, sayılmaz
  assert.doesNotMatch(metin(oku(SAYFALAR.runkeyboard)).replace(/<script\b[^>]*src=[^>]*><\/script>/g, '').replace(/\/prototip\/recla-logo-ana(-acik)?\.svg/g, ''), /prototip/i);
  const b = oku('tools/kur/kur_birlestirici.py');
  const m = b.match(/^ROBOT_SAYFA = (.*)$/m);
  assert.ok(m && !/runkeyboard/.test(m[1]), 'ROBOT_SAYFA: ' + (m && m[1]));
  const eski = taban('tools/kur/kur_birlestirici.py') ?? "ROBOT_SAYFA = ('app/runkeyboard/index.html',)";
  assert.match(eski.match(/^ROBOT_SAYFA = (.*)$/m)[1], /runkeyboard/, 'kırmızı örnek: tabanda listedeydi');
});

export function cekmeceDenetle(html) {
  const b = [], css = stiller(html);
  if (!/body\.cekik \.govde\{transform:translateX\(84vw\);border-radius:28px;box-shadow:-12px 0 40px rgba\(var\(--golge-rgb\),\.18\)/.test(css)) b.push('ana içerik itilmiyor');
  if (!/\.yan,\.yan\.acik\{[^}]*width:84vw;z-index:1;box-shadow:none/.test(css)) b.push('çekmece 84 % değil ya da karartmalı');
  if (/\.yan\.acik\{[^}]*box-shadow:0 0 0 100vmax/.test(css.replace(/\.yan,\.yan\.acik\{[^}]*\}/g, '')) && !/@media \(max-width:999px\)\{\n\.yan,\.yan\.acik/.test(css)) b.push('karartma kaplaması');
  if (!/id="cekikPerde"/.test(html) || !/document\.body\.classList\.toggle\("cekik", a\)/.test(html)) b.push('çekmece betiği /app gibi değil');
  return b;
}
test('mentor: çekmece /app gibi (84 % · ana içerik 28 px köşeli kart olarak itilir · karartma yok); tabanda kırmızı', () => {
  assert.deepEqual(cekmeceDenetle(oku(SAYFALAR.mentor)), []);
  const eski = taban(SAYFALAR.mentor) ?? '<style>.yan.acik{box-shadow:0 0 0 100vmax rgba(18,17,16,.35)}</style>';
  for (const x of ['ana içerik itilmiyor', 'çekmece 84 % değil ya da karartmalı', 'çekmece betiği /app gibi değil']) assert.ok(cekmeceDenetle(eski).includes(x), x);
});

// ── Onarım 2 · K kodu yayında 0 · Mentor prototip katmanı 0 · ortak sayfa listesi (kur_birlesik.HARIC) iki sayfayı gezmez
test('runkeyboard: veri.json K kodu 0 (üretici NÖTR KAPI); taban veri.json 15 K kodu taşıyordu (kırmızı)', () => {
  const v = oku('app/runkeyboard/veri.json');
  assert.doesNotMatch(v, /(?<![\w])K\d+/);
  assert.ok(JSON.parse(v).kaynak_izi.every((r) => !('k' in r) && r.ad && r.karar));
  const eski = taban('app/runkeyboard/veri.json') ?? '{"kaynak_izi":[{"kampus":"Strategic Marketing","k":"K749","ad":"x","karar":"y"}]}';
  assert.match(eski, /"k": ?"K\d+"/, 'kırmızı örnek: taban/gömülü veride K kodu olmalı');
  const k = spawnSync('python3', [path.join(KOK, k22Eski('tools/kur/runkeyboard/kur_runkeyboard.py')), '--kapi', path.join(KOK, k22Eski('app/runkeyboard/veri.json'))], { encoding: 'utf8' });
  assert.equal(k.status, 0, k.stdout + k.stderr);
});

test('mentor: serit.js yüklemesi ve ölü .prototip-serit CSS 0; 5be0c235/taban hâlinde denetleyici "prototip katmanı" der', () => {
  assert.ok(!denetle(oku(SAYFALAR.mentor), 'mentor').includes('prototip katmanı'));
  const eski = taban(SAYFALAR.mentor) ?? '<script src="/prototip/serit.js" defer></script><style>.prototip-serit{display:flex}</style>';
  assert.ok(denetle(eski, 'mentor').includes('prototip katmanı'));
});

// kur_beyin_her_yer / kur_pb_v2 yolu: kb.HARIC + ('tools/',) ile kb.sayfalar() → bu iki sayfa listede OLMAMALI.
function ortakListe(haricPy) {
  const py = `import sys\nsys.path.insert(0, ${JSON.stringify(path.join(KOK, k22Eski('tools/kur')))})\nimport kur_birlesik as kb\n` +
    (haricPy ? `kb.HARIC = ${haricPy}\n` : '') +
    `kb.HARIC = kb.HARIC + ('tools/',)\nfor p in kb.sayfalar():\n    r = p.relative_to(kb.K).as_posix()\n    if r.startswith('app/'): print(r)\n`;
  return execSync('python3 -', { input: py, cwd: KOK, maxBuffer: 1 << 24 }).toString().split('\n').filter(Boolean);
}
const ESKI_HARIC_GOMULU = "('test/', 'outputs/', 'docs/', 'node_modules/', '.claude/', 'design_handoff', 'n8n', 'geo/system-builder/', 'public/')";
test('ortak üretici yolu (kur_beyin_her_yer · kur_pb_v2): iki sayfa kb.sayfalar() dışında; eski HARIC ile ikisi de basılırdı (kırmızı)', () => {
  const yeni = ortakListe(null);
  for (const y of Object.values(SAYFALAR)) assert.ok(!yeni.includes(y), 'listede: ' + y);
  assert.ok(yeni.includes('app/index.html'), '/app ortak listede kalır');
  const tb = taban('tools/kur/kur_birlesik.py');
  const eskiHaric = (tb && (tb.match(/^HARIC = (\([^)]*\))/m) || [])[1]) || ESKI_HARIC_GOMULU;
  const eski = ortakListe(eskiHaric);
  for (const y of Object.values(SAYFALAR)) assert.ok(eski.includes(y), 'kırmızı örnek: eski HARIC ile listede olmalıydı: ' + y);
});
