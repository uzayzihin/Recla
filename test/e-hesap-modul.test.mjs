// /app/hesaplar + /app/moduller · Claude iPhone + Recla Beyni dili (E dalı e-hesap-modul · 2 Eki)
// Ölçüt: TEKD-IPHONE §3 (üst çubuk · 22 px kart · ≥44 dokunma · koyu çekmece #111111 · kod çipi PPB) + TEKD-BEYIN (sahte canlılık 0)
// + tek prototip "sanki onaylanmış" (prototip şeridi/sözcüğü 0) · #FF0033 0 · "müşteri" 0 · iç iz 0.
// Kırmızı örnek: aynı kurallar 7cd1a186 (taban) kopyasında her biri en az bir ihlal bulur; taban temiz olan iki kural için bozuk kopya yazılır.
// Onarım 1: fark tools/kur/kur_tek_app_alt.py'de (e-hesap-modul katmanı); yeni üretici iki sayfayı bayt bayt basar, 7cd1a186 üreticisi kırmızı.
//   node --test test/e-hesap-modul.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const K = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOSYA = ['app/hesaplar/index.html', 'app/moduller/index.html'];
const TABAN = '7cd1a186';
const oku = f => readFileSync(join(K, f), 'utf8');
const tabandan = f => { const r = spawnSync('git', ['-C', K, 'show', `${TABAN}:${f}`], { encoding: 'utf8', maxBuffer: 1 << 26 }); return r.status === 0 ? r.stdout : null; };
const css = s => (s.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];
const kural = (s, re) => { const m = css(s).match(re); return m ? m[0] : null; };

// Her kural ihlal listesi döndürür (boş = geçti).
const KURALLAR = {
  // DUR-DÜZELT (6 Eki): tek logo dosyasının yolu (/prototip/recla-logo-ana*.svg, hafıza recla-ana-logo) sözcük değil, sayılmaz
  'şerit ve prototip sözcüğü 0': s => [...(s.replace(/\/prototip\/recla-logo-ana(-acik)?\.svg/g, '').match(/serit\.js|proto-bant|prototip/gi) || [])],
  '#FF0033 · #E0002E 0': s => [...(s.match(/#FF0033|#E0002E/gi) || [])],
  '"müşteri" 0': s => [...(s.match(/[Mm]üşteri|MÜŞTERİ/g) || [])],
  'iç iz 0 (kod kimliği · K-kodu · PR no · iç yol)': s => [
    ...(s.match(/\b(?=[A-Za-z0-9]{8}\b)(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])[A-Za-z0-9]{8}\b/g) || []),
    ...(s.match(/>K\d{1,4}</g) || []), ...(s.match(/\(#\d{2,4}\)/g) || []), ...(s.match(/Bilinc\/|Robotlar\/|plan-anlik|\bfiş\b/g) || []),
    ...(s.match(/decided_(by|at)/g) || [])],
  'üst çubuk /app gibi (bulanık zemin · ortada 17px başlık · 44px yuvarlak düğme)': s => {
    const h = [];
    if (!/backdrop-filter:saturate\(180%\) blur\(20px\)/.test(css(s))) h.push('bulanıklık saturate(180%) blur(20px) yok');
    if (!/\.ust\{[^}]*grid-template-columns:1fr auto 1fr/.test(css(s))) h.push('çubuk 1fr auto 1fr ızgara değil (başlık ortada değil)');
    if (!/\.ust h1\{[^}]*font-size:17px[^}]*font-weight:600/.test(css(s))) h.push('başlık 17px/600 değil');
    if (!/\.yuvarlak\{[^}]*width:44px;height:44px;border-radius:50%/.test(css(s))) h.push('44px yuvarlak düğme yok');
    if ((s.match(/class="yuvarlak|class:'yuvarlak|className: 'yuvarlak|class="menu-dugme yuvarlak|'menu-dugme yuvarlak'/g) || []).length < 1) h.push('çubukta yuvarlak düğme kullanılmıyor');
    return h; },
  // kart görünümlü kural (zemini --kart olan) 22px köşe taşır; yalnız ızgara olan .liste (moduller) kart sayılmaz
  'kart köşesi 22px': s => { const h = []; for (const sec of ['.kart', '.liste', '.satir']) { const r = kural(s, new RegExp('\\' + sec + '\\{[^}]*\\}'));
    if (r && /background:var\(--kart\)/.test(r) && !/border-radius:22px/.test(r)) h.push(sec + ' ' + (r.match(/border-radius:[^;}]+/) || ['köşe yok'])[0]); } return h; },
  'koyu çekmece #111111 · açık #F3F3F0': s => { const h = []; if (!/--cekmece:#F3F3F0/.test(css(s))) h.push('açık --cekmece yok'); if (!/--cekmece:#111111/.test(css(s))) h.push('koyu --cekmece yok'); if (!/\.yan\{[^}]*background:var\(--cekmece\)/.test(css(s))) h.push('.yan zemini --cekmece değil'); return h; },
  'dokunma ≥44 (min-height < 44 yok)': s => [...css(s).matchAll(/(?:min-height|height):(\d+)px/g)].filter(m => +m[1] >= 24 && +m[1] < 44).map(m => m[0]),
  'gövde 17px': s => /body\{[^}]*(font-size:17px|font:17px)/.test(css(s)) ? [] : ['gövde 17px değil'],
  'sahte canlılık 0 (dolu yeşil nokta · sabit sayaç)': s => [...(s.match(/\.pil\{background:var\(--pil\)\}|\.nokta\{[^}]*background:currentColor|>5 kişi<|>3 şablon<|<i><\/i><\/button>/g) || [])],
  'robot Recla Beyni (beyaz kafa · yeşil pil göz)': s => /fill="var\(--pil\)"\/><rect x="8" y="12"/.test(s) ? ['yeşil kafalı robot'] : [],
};

test('iki sayfa: bütün kurallar geçer', () => {
  for (const f of DOSYA) { const s = oku(f);
    for (const [ad, fn] of Object.entries(KURALLAR)) assert.deepEqual(fn(s), [], `${f} · ${ad}`); }
});

test('kırmızı örnek: taban 7cd1a186 kopyasında her kural ihlal bulur', t => {
  const taban = DOSYA.map(tabandan);
  if (taban.some(x => x == null)) { t.skip('taban commit bu depoda yok'); return; }
  // taban zaten temiz olan iki kural için bozuk kopya: kurala özgü dizge eklenir
  const bozuk = { '#FF0033 · #E0002E 0': x => x.replace('</style>', 'a{color:#FF0033}</style>'), '"müşteri" 0': x => x.replace('</body>', '<p>müşteri</p></body>'),
    'robot Recla Beyni (beyaz kafa · yeşil pil göz)': x => x };
  for (const [ad, fn] of Object.entries(KURALLAR)) {
    const n = taban.map(x => fn((bozuk[ad] || (y => y))(x)).length);
    if (ad.startsWith('robot')) { assert.ok(n[0] > 0, `kırmızı: ${ad} hesaplar tabanında 0 buldu`); continue; }
    assert.ok(n.some(x => x > 0), `kırmızı: ${ad} tabanda 0 ihlal buldu (kör kural)`);
  }
});

test('Kaynak İzi okunur adla (kod kimliği yerine)', () => {
  const s = oku('app/moduller/index.html');
  assert.equal((s.match(/class="kaynak"/g) || []).length, 12, 'moduller 12 Kaynak İzi etiketi');
  assert.match(s, /Kaynak İzi · Booking CRM Introduction/);   // B63: kampüs adı çipte yok
  assert.doesNotMatch(s, /Kaynak İzi · AI Automation/);
  assert.doesNotMatch(s, /kodun üstüne gelince/, 'gerçek olmayan "üstüne gelince kimlik" sözü kalktı');
});

// Üretici: geçici kopyada (depo dışı) yeni üretici koşar → iki sayfa depodakiyle bayt eşit; aynı kopyada 7cd1a186 üreticisi → kurallar kırmızı.
const KAYNAK = ['/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-app-moduller/site/index.html',
  '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-app-kiraci-roller/prototip/index.html',
  '/Users/thereader/Documents/$/Robotlar/site/cikti/20261002-mentor-prototip/site/app/index.html'];
const kopyaKur = () => { const T = mkdtempSync(join(tmpdir(), 'e-hesap-modul-'));
  mkdirSync(join(T, 'tools'), { recursive: true }); cpSync(join(K, 'tools/kur'), join(T, 'tools/kur'), { recursive: true });
  for (const d of ['app/moduller', 'app/hesaplar', 'app/mentor']) cpSync(join(K, d), join(T, d), { recursive: true });
  return T; };
const bas = T => spawnSync('python3', ['tools/kur/kur_tek_app_alt.py'], { cwd: T, encoding: 'utf8' });

test('üretici: yeni kur_tek_app_alt iki sayfayı bayt bayt basar · 7cd1a186 üreticisi kırmızı', t => {
  if (KAYNAK.some(k => !existsSync(k))) { t.skip('üretici kaynakları bu makinede yok'); return; }
  const T = kopyaKur(); const r = bas(T);
  assert.equal(r.status, 0, r.stderr || r.stdout);
  for (const f of DOSYA) assert.ok(readFileSync(join(T, f)).equals(readFileSync(join(K, f))), `yeni üretici ${f} bayt eşit değil`);
  const eski = tabandan('tools/kur/kur_tek_app_alt.py');
  if (eski == null) { t.skip('taban commit bu depoda yok'); return; }
  writeFileSync(join(T, 'tools/kur/kur_tek_app_alt.py'), eski);
  const r2 = bas(T); assert.equal(r2.status, 0, r2.stderr || r2.stdout);
  for (const f of DOSYA) { const x = readFileSync(join(T, f), 'utf8');
    assert.notEqual(x, oku(f), `kırmızı: eski üretici ${f} aynı bastı`);
    const ihlal = Object.entries(KURALLAR).filter(([, fn]) => fn(x).length).map(([ad]) => ad);
    assert.ok(ihlal.length >= 5, `kırmızı: eski üretici çıktısında ihlal ${ihlal.length} (${ihlal.join(' · ')})`); }
});
