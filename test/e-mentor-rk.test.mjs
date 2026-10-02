// /app/mentor + /app/runkeyboard · /app'in Claude iPhone dili (üst çubuk · 22 px kart · ≥44 dokunma · PPB) · şerit, kareli zemin, boş koyu kutu 0
//   node --test test/e-mentor-rk.test.mjs
// Kırmızı örnek: aynı denetleyici taban sürümde (7cd1a186) bulgu vermeli; vermiyorsa kör.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SAYFALAR = { mentor: 'app/mentor/index.html', runkeyboard: 'app/runkeyboard/index.html' };
const TABAN = '7cd1a186';
const oku = (y) => readFileSync(path.join(KOK, y), 'utf8');
const taban = (y) => { try { return execSync(`git -C "${KOK}" show ${TABAN}:${y}`, { maxBuffer: 1 << 26 }).toString(); } catch { return null; } };
const stiller = (html) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
// Seçicinin BÜTÜN kuralları (sonradan gelen ezici kural da görülür); tek gövde isteyen yer birleşik gövdeyi alır, son yazan kazanır.
const kurallar = (css, secici) => [...css.matchAll(new RegExp('(?:^|[}\\n])' + secici.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}', 'g'))].map((m) => m[1]);
const deger = (govdeler, ozellik) => { let v = null; for (const g of govdeler) for (const m of g.matchAll(new RegExp('(?:^|;)\\s*' + ozellik + ':([^;]*)', 'g'))) v = m[1].trim(); return v; };
const kural = (css, secici) => { const g = kurallar(css, secici); return g.length ? g.join(';') : null; };
// Görünür metin: stil, betik içi dizgeler hariç değil (betik metni sayfaya basılıyor), yorumlar hariç.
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
  if (/müşteri|musteri/i.test(m)) b.push('müşteri');
  if (/Bilinc\/|Robotlar\/|\/Users\/|fisler\/|E-ADIMI|(?<!\p{L})madde \d|Ö5|(?<!\p{L})şef(?!\p{L})/u.test(html)) b.push('iç iz');
  return b;
}

for (const [ad, yol] of Object.entries(SAYFALAR)) {
  test(`${ad}: Claude iPhone dili · şerit/kareli/boş kutu 0 · 22 px · ≥44 · PPB · iç iz 0`, () => {
    assert.deepEqual(denetle(oku(yol), ad), []);
  });
  test(`${ad}: kırmızı örnek · taban ${TABAN} aynı denetleyicide düşer`, (t) => {
    const eski = taban(yol);
    if (!eski) { t.skip(`${TABAN} nesnesi bu depoda yok`); return; }
    const b = denetle(eski, ad);
    for (const x of ['Claude çubuğu yok', 'yuvarlak düğme 0', 'açık tema bekleme rengi PPB değil']) assert.ok(b.includes(x), `taban ${ad}: '${x}' yakalanmadı → ${b.join(' | ')}`);
    assert.ok(b.some((x) => x.startsWith('kart köşesi 22 değil')), 'kart köşesi kırmızısı yok');
    if (ad === 'mentor') for (const x of ['prototip şeridi', '375 tek sütun değil', 'dokunma <44: .cip']) assert.ok(b.includes(x), x);
    if (ad === 'runkeyboard') for (const x of ['prototip şeridi', 'PROTOTİP etiketi', 'kareli zemin', 'Recla Beyni boş kutusu', 'iç iz']) assert.ok(b.includes(x), x);
  });
}

test('kırmızı örnek: yeni sayfaya #FF0033 · şerit · müşteri · 32 px düğme eklenince denetleyici durur', () => {
  const k = oku(SAYFALAR.mentor).replace('</style>', '.cip{min-height:32px}\n.x{color:#FF0033}</style>').replace('<main id="ekran">', '<div class="proto-bant">Prototip · örnek</div><main id="ekran"><p>müşteri</p>');
  const b = denetle(k, 'mentor');
  for (const x of ['#FF0033 ailesi', 'prototip şeridi', 'müşteri', 'dokunma <44: .cip']) assert.ok(b.includes(x), x + ' yakalanmadı → ' + b.join(' | '));
});

test('davranış korunur: Mentor menü/İşler/Onay kimlikleri, Run Keyboard köprü kimlikleri ve üç teşhis bağlantısı yerinde', () => {
  const m = oku(SAYFALAR.mentor), r = oku(SAYFALAR.runkeyboard);
  for (const id of ['menuDugme', 'yan', 'ekran', 'sIsler', 'sOnay', 'pencere', 'robotLogo']) assert.ok(m.includes(`id="${id}"`), 'mentor: ' + id);
  for (const id of ['kopruPil', 'kopruNokta', 'kopruYazi', 'kopruAc', 'olgu', 'alt', 'tablo', 'iz']) assert.ok(r.includes(`id="${id}"`), 'runkeyboard: ' + id);
  assert.ok((r.match(/href="\/#teshis-formu"/g) || []).length >= 3);
  assert.match(m, /<title>Recla · Mentor<\/title>/);
});
