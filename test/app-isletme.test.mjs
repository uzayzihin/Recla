// /app işletme katmanı (TEK PLAN m2 :2019 · D5 §1 E2 E3 E5 E7 E8 E9 E10a E11): ilk işletme CryptoHighway, veri tools/kur/app_isletme.py'nin
// ölçüm dosyalarından bastığı assets/app-isletme.json. Kilitler: kamuya açık dosyada iç söz 0 · "████" sebepsiz 0 · durum kümesi E12 ile aynı ·
// katman yalnız girişli ve işletme adı eşleşince çizer · girişsiz Projeler'de tek teklif (24'lü menü yalnız girişli) · ödeme çağrısı 0.
//   node --test test/app-isletme.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const KABUK = 'app/index.html', IS = 'assets/app-isletme.js', VERI = 'assets/app-isletme.json', MAG = 'assets/magician-app.js', CLAUDE = 'assets/app-kabuk-claude.js';
const DURUM = ['in progress', 'blocked', 'in review', 'done'];
const IC = /X-Admin|admin\/kpi|ustareader|thereader|Bilinc|Robotlar|@|(?<![\p{L}])ders(?![\p{L}])/iu;
const M9 = /Yükselt|upgrade|havale|e-fatura|satın al|IBAN|POS\b/;

export function veriIz(j) {
  const s = [];
  const l = (j && j.isletmeler) || [];
  if (!l.length) s.push('işletme yok');
  for (const x of l) {
    if (!x.anahtar || !(x.eslesme || []).length) s.push('anahtar/eşleşme yok');
    if (!x.abonelik) s.push(x.anahtar + ': abonelik durumu yok');
    if (!(x.isler || []).length) s.push(x.anahtar + ': iş yok');
    for (const i of x.isler || []) if (!DURUM.includes(i.durum)) s.push(x.anahtar + ': durum kümesi dışı ' + i.durum);
    for (const b of ['analiz', 'geri_bildirim', 'aksiyon']) if (!((x.rapor || {})[b] || []).length) s.push(x.anahtar + ': rapor bölümü boş ' + b);
    if (!(x.once && x.sonra && x.once.satir.length && x.sonra.satir.length)) s.push(x.anahtar + ': öncesi/sonrası yok');
  }
  const ham = JSON.stringify(j);
  if (IC.test(ham)) s.push('iç söz: ' + ham.match(IC)[0]);
  if (M9.test(ham)) s.push('ödeme çağrısı sözü: ' + ham.match(M9)[0]);
  if (/—/.test(ham)) s.push('em dash');
  // "████" yalnız sebeple: arkasından en az bir sözcük
  for (const m of ham.matchAll(/████(.{0,3})/g)) if (!/^ ?\p{L}/u.test(m[1])) s.push('sebepsiz ████');
  return s;
}
export function kabukIz({ h, is, mag, cl }) {
  const s = [];
  if (!/<script src="\/assets\/app-isletme\.js" defer><\/script>\n(?:<script src="\/assets\/[\w-]+\.js" defer><\/script>\n)*<script src="\/assets\/app-kabuk-claude\.js" defer><\/script>/.test(h)) s.push('işletme betiği kabukta claude betiğinden önce değil');
  if (!/if \(window\.RC_KABUK_ISLETME\) RC_KABUK_ISLETME\.ciz\(v\);/.test(cl)) s.push('kabuk girişli çizimde işletme katmanını çağırmıyor');
  if (!/var ad = katla\(v && v\.owner && v\.owner\.ad\);\s*if \(!ad\) \{ temizle\(\);/.test(is)) s.push('işletme katmanı kayıtsız çiziyor');
  if (!/if \(!x\) \{ temizle\(\); return null; \}/.test(is)) s.push('eşleşmeyen işletmede temizlik yok');
  if (!/return katla\(e\) === ad;/.test(is)) s.push('işletme adı birebir değil, parçayla eşleşiyor');   // denetçi 30 Eki: "CryptoHighway Fan Kafe" CH'yi görmesin
  if (!/if \(!girisli\(\)\) return;\s*var tum = el\("button", "a-teklif-bag", "Bütün hizmetler"\);/.test(mag)) s.push('girişsiz Projeler\'de 24\'lü menü');
  if (!/function girisli\(\) \{ return d\.documentElement\.hasAttribute\("data-kayit"\); \}/.test(mag)) s.push('girişli ölçüsü kabuğun data-kayit\'i değil');
  if (!/function isletme\(\) \{ return girisli\(\) \? window\.RC_ISLETME \|\| null : null; \}/.test(mag)) s.push('abonelik durumu girişsizde okunuyor');
  if (!/if \(bos\) bos\.hidden = !!p \|\| girisli\(\); erisimBagla\(l, sira\);/.test(mag)) s.push('girişli erişim listesi yok');
  if (/a-hap-calisiyor/.test(is) && !/'in progress': \['Çalışıyor'/.test(is)) s.push('durum adı E12 ile ayrı');
  for (const [ad, m] of [['işletme betiği', is], ['magician-app', mag]]) if (M9.test(m)) s.push(ad + ': ödeme çağrısı sözü ' + m.match(M9)[0]);
  return s;
}
function katlaAl() {
  const pen = { document: { documentElement: { setAttribute() {}, removeAttribute() {} }, querySelector: () => null, querySelectorAll: () => [] }, console };
  pen.window = pen; vm.runInNewContext(oku(IS), pen);
  return pen.RC_KABUK_ISLETME.katla;
}

test('yeşil: veri dosyası kamuya uygun, her bölüm dolu, ████ sebepli', () => {
  assert.deepEqual(veriIz(JSON.parse(oku(VERI))), []);
});
test('kırmızı: iç söz · sebepsiz ████ · küme dışı durum · boş rapor · ödeme sözü yakalanır', () => {
  const j = JSON.parse(oku(VERI)), x = j.isletmeler[0];
  const boz = (f) => { const k = structuredClone(j); f(k.isletmeler[0]); return veriIz(k); };
  assert.ok(boz((y) => { y.isler[1].alt = 'X-Admin-Secret kasada'; }).some((m) => m.startsWith('iç söz')));
  assert.ok(boz((y) => { y.sonra.satir[0][1] = '████'; }).includes('sebepsiz ████'));
  assert.ok(boz((y) => { y.isler[0].durum = 'running'; }).some((m) => m.includes('durum kümesi dışı')));
  assert.ok(boz((y) => { y.rapor.aksiyon = []; }).some((m) => m.includes('aksiyon')));
  assert.ok(boz((y) => { y.abonelik = 'IBAN ile öde'; }).some((m) => m.startsWith('ödeme çağrısı')));
  assert.ok(x.sonra.satir.some((r) => /^████ \p{L}/u.test(r[1])), 'ölçülmeyen gerçek ödeme sebepli ████ (0 yazılmaz)');
});
test('yeşil: kabuk yalnız girişli + eşleşmede çizer; girişsiz tek teklif; erişim listesi girişli', () => {
  assert.deepEqual(kabukIz({ h: oku(KABUK), is: oku(IS), mag: oku(MAG), cl: oku(CLAUDE) }), []);
});
test('kırmızı: menü girişsizde · çağrı yok · betik sırası · ödeme sözü yakalanır', () => {
  const t = { h: oku(KABUK), is: oku(IS), mag: oku(MAG), cl: oku(CLAUDE) };
  assert.ok(kabukIz({ ...t, mag: t.mag.replace('if (!girisli()) return;\n', '') }).some((m) => m.includes('24')));
  assert.ok(kabukIz({ ...t, cl: t.cl.replace('if (window.RC_KABUK_ISLETME) RC_KABUK_ISLETME.ciz(v);', '') }).some((m) => m.includes('çağırmıyor')));
  assert.ok(kabukIz({ ...t, h: t.h.replace('<script src="/assets/app-isletme.js" defer></script>\n', '') }).some((m) => m.includes('betiği')));
  assert.ok(kabukIz({ ...t, mag: t.mag + '\n// Yükselt' }).some((m) => m.includes('ödeme çağrısı')));
});
test('eşleşme: işletme adı Türkçe katlamayla birebir, iki taraf da (Recla/CLAUDE.md §2)', () => {
  const k = katlaAl(), es = JSON.parse(oku(VERI)).isletmeler[0].eslesme.map(k), tutar = (ad) => es.includes(k(ad));
  for (const ad of ['CryptoHighway', 'CRYPTOHIGHWAY', 'Crypto Highway', 'cryptohighway.app']) assert.ok(tutar(ad), ad);
  for (const ad of ['Recla', 'Crypto', 'CryptoHighway Fan Kafe', 'Highway Kafe', '']) assert.ok(!tutar(ad), ad);
  assert.equal(k('İŞLETME'), k('işletme'));
  assert.ok(kabukIz({ h: oku(KABUK), is: oku(IS).replace('return katla(e) === ad;', 'return ad.indexOf(katla(e)) >= 0;'), mag: oku(MAG), cl: oku(CLAUDE) }).some((m) => m.includes('parçayla')));
});
