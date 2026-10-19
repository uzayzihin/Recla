// /app yayın rotası: SUNULANI ölçer (denetçi #162 r4, 13 Eki 2026). Vercel sırası (platform kuralı): redirects → dosya sistemi
// (.vercelignore ile dağıtımdan düşenler yok · cleanUrls: /x → x.html ya da x/index.html) → rewrites → 404. r4 önizlemede (recla-r5g62ai5w)
// ölçtü: rewrite dosya sisteminden SONRA işlediği için app/index.html dağıtımda durdukça girişsiz /app prototipi sunuyordu; veri.json 200.
// Ölçülenler (girişsiz GET):
//   1 · /app → app/index.html = kapılı kabuk (md5 eşit); gövdede Yusuf (görünür) · CryptoHighway · müfredat · MONEY IN engine 0;
//       <head>'de oturum kapısı (girişsiz → nötr örnek kip); /app/<herhangi> ve /app/onay/<id> aynı kabuk
//   2 · eski yüzeyler (uygulama · runkeyboard · moduller · hesaplar · mentor · ekip · /pb · /m/app; + /index.html · /index · /veri.json)
//       kalıcı yönlendirmeyle /app kabuğuna düşer, kendi dosyası sunulmaz
//   3 · KIRMIZI: 09155a64'ün vercel.json + .vercelignore'u ile aynı çözümleyici /app'te prototipi, veri.json'da 200 bulur
//   node --test test/app-yayin-rota.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { girissizIz, KARDES, kapiIz } from './app-girissiz.test.mjs';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (a) => execSync(`git -C "${KOK}" ${a}`, { maxBuffer: 1 << 26 }).toString();
const md5 = (s) => createHash('md5').update(s).digest('hex');
const ONCE = '09155a64';   // r4'te ölçülen uç (kırmızı örnek)

// .vercelignore (verilen metin) ile dağıtımdan düşen izlenen dosyalar — git'in kendi eşleyicisiyle (gitignore sözdizimi)
function dusenler(ignoreMetni) {
  const f = path.join(mkdtempSync(path.join(tmpdir(), 'vercelignore-')), 'ignore');   // depo dışı geçici dosya (silme yok)
  writeFileSync(f, ignoreMetni);
  return new Set(git(`ls-files -ci --exclude-from="${f}"`).split('\n').filter(Boolean));
}

// path-to-regexp alt kümesi: :ad (tek bölüm) · /:ad* (sıfır ya da çok bölüm) · :ad(düzenli ifade). Döner: parametreler ya da null
const KACIS = (c) => c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
function eslesir(kalip, yol) {
  let re = '^', adlar = [], i = 0;
  while (i < kalip.length) {
    if (kalip.startsWith('/:', i) || kalip[i] === ':') {
      const bolu = kalip[i] === '/'; if (bolu) i++;
      const m = /^:([A-Za-z_]+)/.exec(kalip.slice(i)); i += m[0].length; adlar.push(m[1]);
      if (kalip[i] === '(') { let d = 0, j = i; do { if (kalip[j] === '(') d++; else if (kalip[j] === ')') d--; j++; } while (d && j < kalip.length); re += (bolu ? '/' : '') + '(' + kalip.slice(i + 1, j - 1) + ')'; i = j; }
      else if (kalip[i] === '*') { re += '(?:/(.*))?'; i++; if (!bolu) re = re.replace(/\(\?:\/\(\.\*\)\)\?$/, '(.*)'); }
      else re += (bolu ? '/' : '') + '([^/]+)';
    } else { re += KACIS(kalip[i]); i++; }
  }
  const m = new RegExp(re + '$').exec(yol); if (!m) return null;
  const p = {}; adlar.forEach((a, k) => { p[a] = m[k + 1] || ''; }); return p;
}
const yerlestir = (hedef, p) => hedef.replace(/\/:([A-Za-z_]+)\*/g, (_, a) => (p[a] ? '/' + p[a] : '')).replace(/:([A-Za-z_]+)/g, (_, a) => p[a] ?? '');

// "has" koşulu: istek kök adrese (Host: recla.app) gider; www → kök kuralı (has host www.recla.app) bu istekte işlemez
const HOST = 'recla.app';
const kosul = (x) => !(x.has || []).some((h) => h.type === 'host' && !new RegExp('^' + h.value + '$').test(HOST)) && !(x.has || []).some((h) => h.type !== 'host');
// Vercel benzetimi: { tur: 'dosya' | 'yonlen' | '404', yol }
export function coz(yol, { vercel, dusen, dosyalar }) {
  const v = JSON.parse(vercel), zincir = [];
  // dosyalar (isteğe bağlı): eski bir ucun izlenen dosya kümesi (kırmızı örnek, dosyalar artık arşivde); yoksa çalışma ağacı
  const var_ = dosyalar ? (f) => dosyalar.has(f) && !dusen.has(f)
    : (f) => { try { return statSync(path.join(KOK, f)).isFile() && !dusen.has(f); } catch { return false; } };   // dizin dosya sayılmaz
  const fs_ = (p) => {
    const r = p.replace(/^\//, '').replace(/\/$/, '');
    for (const c of [r, r + '.html', (r ? r + '/' : '') + 'index.html']) if (c && var_(c)) return c;
    return null;
  };
  for (let adim = 0; adim < 6; adim++) {
    const red = (v.redirects || []).find((x) => kosul(x) && eslesir(x.source, yol));
    if (red) {
      zincir.push({ kaynak: yol, hedef: red.destination, kalici: red.permanent === true });
      if (/^https?:/.test(red.destination)) return { tur: 'yonlen', adres: red.destination, zincir };
      yol = yerlestir(red.destination, eslesir(red.source, yol)).replace(/#.*$/, ''); continue;   // #parça sunucuya gitmez
    }
    const d = fs_(yol);
    if (d) return { tur: 'dosya', yol: d, adres: yol, zincir };
    const rw = (v.rewrites || []).find((x) => kosul(x) && eslesir(x.source, yol));
    // Vercel (önizleme ölçümü 20 Eki, #220): cleanUrls açıkken .html uzantılı hedefe yeniden yazma 404 döner; hedef uzantısız verilir
    if (rw && v.cleanUrls && /\.html$/.test(rw.destination)) return { tur: '404', adres: yol, zincir };
    if (rw) { const d2 = fs_(yerlestir(rw.destination, eslesir(rw.source, yol))); return d2 ? { tur: 'dosya', yol: d2, adres: yol, zincir } : { tur: '404', adres: yol, zincir }; }
    return { tur: '404', adres: yol, zincir };
  }
  return { tur: 'döngü', adres: yol, zincir };
}

const SIMDI = { vercel: readFileSync(path.join(KOK, 'vercel.json'), 'utf8'), dusen: dusenler(readFileSync(path.join(KOK, '.vercelignore'), 'utf8')) };

// KİKS §EO · §EQ: tek /app. Eski yüzeylerin (ikinci kabuk · runkeyboard · moduller · hesaplar · mentor · ekip · /pb · /m/app) her adresi
// kalıcı (308) yönlendirmeyle /app kabuğuna düşer; hiçbiri kendi dosyasını sunmaz.
export const ESKI = [...KARDES.map((k) => '/app/' + k), '/m/app', '/pb'];

test('1 · girişsiz GET /app = kapılı kabuk (md5 eşit); gövdede iş ortağı adı · görünür kurucu adı · müfredat · MONEY IN engine 0', () => {
  const r = coz('/app', SIMDI);
  assert.equal(r.tur, 'dosya');
  assert.equal(r.yol, 'app/index.html');
  assert.deepEqual(r.zincir, []);
  const govde = readFileSync(path.join(KOK, r.yol), 'utf8');
  assert.equal(md5(govde), md5(readFileSync(path.join(KOK, 'app/index.html'), 'utf8')));
  assert.deepEqual(kapiIz(govde), []);
  assert.deepEqual(girissizIz(govde, '/app'), []);
  for (const a of ['/app/xyz', '/app/onay/12', '/app/sohbet/abc']) assert.equal(coz(a, SIMDI).yol, 'app/index.html', a + ' kabuğa düşmeli');
  // kırmızı: hedef .html verilirse (ilk önizleme hâli) /app/onay/12 ve /app/xyz 404
  const htmlHedef = { ...SIMDI, vercel: SIMDI.vercel.replaceAll('"destination": "/app" }', '"destination": "/app/index.html" }') };
  assert.notEqual(htmlHedef.vercel, SIMDI.vercel);
  for (const a of ['/app/xyz', '/app/onay/12']) assert.equal(coz(a, htmlHedef).tur, '404', a);
  for (const f of ['', '/bagla', '/degisiklik', '/erisim', '/kopru', '/rapor']) assert.equal(coz('/app/sistem/focus' + f, SIMDI).yol, `app/sistem/focus${f}/index.html`, 'Focus sayfası');
});

test('2 · eski /app yüzeylerinin her adresi kalıcı yönlendirmeyle /app kabuğuna düşer; kendi dosyası sunulmaz (veri.json dahil)', () => {
  for (const ad of ESKI) for (const ek of ['', '/', '/index.html', '/index', '/veri.json', '/a/b']) {
    const a = ad + ek, r = coz(a, SIMDI);
    assert.equal(r.tur, 'dosya', a);
    assert.equal(r.yol, 'app/index.html', `${a} → ${r.yol}`);
    assert.ok(r.zincir.length >= 1 && r.zincir[0].kalici, `${a}: ilk yönlendirme kalıcı (308) değil`);
  }
});

test('3 · KIRMIZI: 09155a64 kuralları ile çözümleyici prototipi ve veri.json\'u sunar (r4 ölçümüyle aynı)', (t) => {
  let vercel, ign, agac;
  try { vercel = git(`show ${ONCE}:vercel.json`); ign = git(`show ${ONCE}:.vercelignore`); agac = new Set(git(`ls-tree -r --name-only ${ONCE}`).split('\n').filter(Boolean)); } catch { t.skip('git geçmişi yok'); return; }
  const ONCE_ = { vercel, dusen: dusenler(ign), dosyalar: agac };
  const r = coz('/app', ONCE_);
  assert.equal(r.yol, 'app/index.html', 'rewrite dosya sisteminden sonra: /app prototipi sunar');
  const eskiGovde = git(`show ${ONCE}:app/index.html`);
  assert.ok(girissizIz(eskiGovde, '/app').some((x) => /iş ortağı adı/.test(x)));
  assert.equal(kapiIz(eskiGovde).length, 1, 'r4 ucunda kabuk kapısızdı');
  assert.equal(coz('/app/runkeyboard/veri.json', ONCE_).yol, 'app/runkeyboard/veri.json', 'eski uç veri.json\'u sunar');
  assert.equal(coz('/app/ekip/index', ONCE_).yol, 'app/ekip/index.html', 'cleanUrls: /app/ekip/index ikinci yüzeyi sunar');
  assert.equal(coz('/m/app', ONCE_).zincir.length, 0, 'eski uçta /m/app yönlendirmesiz ikinci kabuktu');
});
