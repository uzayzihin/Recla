// /app yayın rotası: SUNULANI ölçer (denetçi #162 r4, 13 Eki 2026). Vercel sırası (platform kuralı): redirects → dosya sistemi
// (.vercelignore ile dağıtımdan düşenler yok · cleanUrls: /x → x.html ya da x/index.html) → rewrites → 404. r4 önizlemede (recla-r5g62ai5w)
// ölçtü: rewrite dosya sisteminden SONRA işlediği için app/index.html dağıtımda durdukça girişsiz /app prototipi sunuyordu; veri.json 200.
// Ölçülenler (girişsiz GET):
//   1 · (app/kabuk-gercek, 13 Eki) /app → app/index.html = girişli kabuk (md5 eşit); gövdede Yusuf (görünür) · CryptoHighway · müfredat 0
//       ve <head>'de oturum kapısı (girişsiz → /app/uygulama#/connect, ilk boyamadan önce) · /app/uygulama yedek adres
//   2 · /app/runkeyboard/veri.json 404 · beş kardeş (+ /index.html · /index) ya gerçek uygulamaya düşer ya da kapılı sayfa sunar (gövdede kurucu/iş ortağı 0)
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

const eslesir = (kalip, yol) => {
  const re = '^' + kalip.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\/:[A-Za-z_]+\*/g, '(?:/.*)?').replace(/:[A-Za-z_]+/g, '[^/]+') + '$';
  return new RegExp(re).test(yol);
};

// "has" koşulu: istek kök adrese (Host: recla.app) gider; www → kök kuralı (has host www.recla.app) bu istekte işlemez
const HOST = 'recla.app';
const kosul = (x) => !(x.has || []).some((h) => h.type === 'host' && !new RegExp('^' + h.value + '$').test(HOST)) && !(x.has || []).some((h) => h.type !== 'host');
// Vercel benzetimi: { tur: 'dosya' | 'yonlen' | '404', yol }
export function coz(yol, { vercel, dusen }) {
  const v = JSON.parse(vercel);
  const var_ = (f) => { try { return statSync(path.join(KOK, f)).isFile() && !dusen.has(f); } catch { return false; } };   // dizin dosya sayılmaz
  const fs_ = (p) => {
    const r = p.replace(/^\//, '').replace(/\/$/, '');
    for (const c of [r, r + '.html', (r ? r + '/' : '') + 'index.html']) if (c && var_(c)) return c;
    return null;
  };
  for (let adim = 0; adim < 6; adim++) {
    const red = (v.redirects || []).find((x) => kosul(x) && eslesir(x.source, yol));
    if (red) { if (/^https?:/.test(red.destination)) return { tur: 'yonlen', adres: red.destination }; yol = red.destination; continue; }
    const d = fs_(yol);
    if (d) return { tur: 'dosya', yol: d, adres: yol };
    const rw = (v.rewrites || []).find((x) => kosul(x) && eslesir(x.source, yol));
    if (rw) { const d2 = fs_(rw.destination); return d2 ? { tur: 'dosya', yol: d2, adres: yol } : { tur: '404', adres: yol }; }
    return { tur: '404', adres: yol };
  }
  return { tur: 'döngü', adres: yol };
}

const SIMDI = { vercel: readFileSync(path.join(KOK, 'vercel.json'), 'utf8'), dusen: dusenler(readFileSync(path.join(KOK, '.vercelignore'), 'utf8')) };

test('1 · girişsiz GET /app = kapılı kabuk (md5 eşit); gövdede iş ortağı adı · görünür kurucu adı · müfredat 0; /app/uygulama yedek', () => {
  const r = coz('/app', SIMDI);
  assert.equal(r.tur, 'dosya');
  assert.equal(r.yol, 'app/index.html');
  const govde = readFileSync(path.join(KOK, r.yol), 'utf8');
  assert.equal(md5(govde), md5(readFileSync(path.join(KOK, 'app/index.html'), 'utf8')));
  assert.deepEqual(kapiIz(govde), []);
  assert.equal(coz('/app/uygulama', SIMDI).yol, 'app/uygulama/index.html');
  assert.deepEqual(girissizIz(govde, '/app').filter((x) => !/MONEY IN engine/.test(x)), []);   // MONEY IN engine: kurucu bekliyor KB17
});

test('2 · prototip veri.json 404 · /app ve beş kardeş hangi adresten gelirse gelsin kapılı sayfa ya da gerçek uygulama; gövdede kurucu/iş ortağı 0', () => {
  assert.equal(coz('/app/runkeyboard/veri.json', SIMDI).tur, '404');
  for (const ad of ['', ...KARDES.map((k) => '/' + k)]) for (const ek of ['', '/index.html', '/index']) {
    const r = coz(`/app${ad}${ek}`, SIMDI);
    if (r.tur !== 'dosya' || r.yol === 'app/uygulama/index.html') continue;
    const g = readFileSync(path.join(KOK, r.yol), 'utf8');
    assert.deepEqual(kapiIz(g), [], `/app${ad}${ek} → ${r.yol} kapısız`);
    assert.deepEqual(girissizIz(g, r.yol).filter((x) => !/MONEY IN engine/.test(x)), [], `/app${ad}${ek}`);
  }
});

test('3 · KIRMIZI: 09155a64 kuralları ile çözümleyici prototipi ve veri.json\'u sunar (r4 ölçümüyle aynı)', (t) => {
  let vercel, ign;
  try { vercel = git(`show ${ONCE}:vercel.json`); ign = git(`show ${ONCE}:.vercelignore`); } catch { t.skip('git geçmişi yok'); return; }
  const ONCE_ = { vercel, dusen: dusenler(ign) };
  const r = coz('/app', ONCE_);
  assert.equal(r.yol, 'app/index.html', 'rewrite dosya sisteminden sonra: /app prototipi sunar');
  const eskiGovde = git(`show ${ONCE}:app/index.html`);
  assert.ok(girissizIz(eskiGovde, '/app').some((x) => /iş ortağı adı/.test(x)));
  assert.equal(kapiIz(eskiGovde).length, 1, 'r4 ucunda kabuk kapısızdı');
  assert.equal(coz('/app/runkeyboard/veri.json', ONCE_).tur, 'dosya');
  assert.equal(coz('/app/ekip/index', ONCE_).tur, 'dosya', 'cleanUrls: /app/ekip/index prototipi sunar');
});
