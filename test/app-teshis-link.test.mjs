// /app?teshis=1 → teşhis ekranı (fix/app-teshis-link · şef e4f37a21 fişi 13 Eki; kullanıcı: "/app'te teşhis linki doğrudan teşhis ekranını açsın").
// Teşhis ekranı /m/app'tedir (assets/magician-app.js git("teshis"), ilk karede teşhis: plan-anlik/20261013-APP-TESHIS/ilk-kare.js).
// Ölçülenler (kabuğun <head> betikleri sahte tarayıcıda koşturulur):
//   1 · girişli + ?teshis=1 → ilk boyamadan önce /m/app?teshis=1 (sorgu korunur → olcum.js giris() "site"), gövde gizli; teşhis akışının
//       "Google ile devam et" üye adımı (magician-app rc-akis-uye, sekme deposu) girişli kişiye ikinci kez sorulmaz → akış formdan başlar
//   2 · girişsiz + ?teshis=1 → giriş ekranı; dönüş işareti /app?teshis=1 (gerçek uygulama girişten sonra buraya yollar → 1)
//   3 · girişli, teshis yok → yönlenme 0 (kabuk açılır) · teshis=10 gibi benzer sorgu tetiklemez
//   4 · gerçek uygulamanın dönüş kancası /app?teshis=1'i kabul eder · m/app teshis=1'de teşhis ekranını açar · olcum.js teshis=1'i "site" sayar
//   node --test test/app-teshis-link.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const ONCE = 'a42fb4fd';   // main: kabuk teshis sorgusunu okumuyordu (kırmızı örnek)

// Kabuğun <head>'indeki satır içi betikler (body'den önce), oturum katmanıyla birlikte, sahte pencere/depo/konumda sırayla koşar.
export function basKos(html, oturumJs, { arama, girisli }) {
  const bas = html.slice(0, html.search(/<body[\s>]/));
  const betikler = [...bas.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((b) => /^\s*RC_OTURUM\.kapi\((\{ornek: true\})?\);\s*$/.test(b) || /\[\?&\]teshis=1/.test(b));   // kapı + teşhis betiği
  const iz = [], ls = new Map(), ss = new Map(), win = {};
  if (girisli) ls.set('sb-ksbxeauuxzcwsccfjgpc-auth-token', JSON.stringify({ access_token: 'x', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'u', email: 'p@deneme.test' } }));
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const ortam = { window: win, localStorage: depo(ls), sessionStorage: depo(ss), console: { warn() {} },
    document: { documentElement: { setAttribute: (k, v) => iz.push(['durum', v]) } },
    location: { pathname: '/app', search: arama, hash: '', replace: (u) => iz.push(['git', u]) } };
  const calis = (js) => new Function(...Object.keys(ortam), js)(...Object.values(ortam));
  calis(oturumJs);
  ortam.RC_OTURUM = win.RC_OTURUM;
  for (const b of betikler) new Function(...Object.keys(ortam), b)(...Object.values(ortam));
  return { git: iz.filter((x) => x[0] === 'git').map((x) => x[1]), durum: iz.filter((x) => x[0] === 'durum').map((x) => x[1]), don: ls.get('recla.kabuk_don') || null, uye: ss.get('rc-akis-uye') || null };
}

const SIMDI = () => [oku('app/index.html'), oku('assets/app-oturum.js')];

test('1 · girişli + ?teshis=1 → ilk boyamadan önce /m/app?teshis=1 (sorgu korunur), gövde gizli', () => {
  const [h, o] = SIMDI();
  assert.deepEqual(basKos(h, o, { arama: '?teshis=1', girisli: true }), { git: ['/m/app?teshis=1'], durum: ['yok'], don: null, uye: '1' });
  assert.deepEqual(basKos(h, o, { arama: '?dil=en&teshis=1', girisli: true }).git, ['/m/app?dil=en&teshis=1']);
});

test('2 · girişsiz + ?teshis=1 → giriş ekranı, dönüş işareti teşhis niyetini taşır', () => {
  const [h, o] = SIMDI();
  assert.deepEqual(basKos(h, o, { arama: '?teshis=1', girisli: false }), { git: ['/app/uygulama#/connect'], durum: ['yok'], don: '/app?teshis=1', uye: null });
});

test('3 · teshis yoksa ya da benzer sorguda kabuk açılır (yönlenme 0)', () => {
  const [h, o] = SIMDI();
  assert.deepEqual(basKos(h, o, { arama: '', girisli: false }), { git: [], durum: ['ornek'], don: null, uye: null });   // KİKS §EB: girişsiz → örnek kabuk
  for (const arama of ['', '?cekmece=1', '?teshis=10', '?xteshis=1']) assert.deepEqual(basKos(h, o, { arama, girisli: true }).git, [], arama);
});

test('4 · dönüş kancası /app?teshis=1\'i kabul eder · m/app teshis=1\'de teşhis ekranı · olcum.js teshis=1 → "site"', () => {
  const u = oku('app/uygulama/index.html');
  const rx = u.match(/if \((\/\^\\\/app[^\n]*?)\.test\(don\)/);
  assert.ok(rx, 'gerçek uygulamada kabuk dönüş kancası yok');
  const kabul = new Function('don', `return ${rx[1]}.test(don) && !/^\\/app\\/uygulama/.test(don);`);
  assert.ok(kabul('/app?teshis=1') && !kabul('/app/uygulama?teshis=1') && !kabul('https://kotu.example/app'));
  const m = oku('assets/magician-app.js');
  assert.match(m, /if \(\/\[\?&\]teshis=1\/\.test\(location\.search\)\) git\("teshis"\);/);
  assert.match(m, /AKIS_UYE = "rc-akis-uye"/);   // kabuğun koyduğu işaretin adı magician akışındakiyle aynı
  assert.match(oku('assets/olcum.js'), /function giris\(\) \{ return \/\[\?&\]teshis=1\(&\|\$\)\/\.test\(location\.search\) \? "site" : "app"; \}/);
});

test('kırmızı: main (a42fb4fd) kabuğu girişli ?teshis=1\'de yönlenmiyordu (kişi /app ana ekranına düşüyordu)', (t) => {
  const h = eski(ONCE, 'app/index.html'), o = eski(ONCE, 'assets/app-oturum.js');
  if (h == null || o == null) { t.skip('git geçmişi yok'); return; }
  assert.deepEqual(basKos(h, o, { arama: '?teshis=1', girisli: true }).git, []);
});
