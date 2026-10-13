// /app kabuğu gerçek giriş + patronun kendi verisi (app/kabuk-gercek · şef e4f37a21 fişi 12 Eki · DKS §AS §AT). Ölçülenler:
//   1 · ortak oturum katmanı (assets/app-oturum.js) gerçek uygulamanın açık arka uç değerleriyle birebir (window.CONFIG.BACKEND)
//   2 · kabukta gömülü örnek iş/kişi yok: İŞ TOHUMU yalnız "işletme yok" kalıbı; kurucu adı / işletmesi / örnek aday üreticisi 0
//   3 · ekranlar RC_KABUK'tan (owners · leads · approvals · messages · chat); onay → rpc/onay_karar (mühürlü); test kipi iddiası kapalı
//   4 · kardeş sayfalar (runkeyboard · moduller · hesaplar · mentor · ekip) ve focus ekranları aynı oturum kapısını taşır; focus'ta kimlik taklidi 0
//   5 · gerçek uygulama girişten sonra kabuğa döner (recla.kabuk_don)
// Uçtan uca (yerel PG + RLS, A/B/C patron, 390 px): Bilinc/orkestra/plan-anlik/20261012-APP-KABUK/uctan-uca.js · olcum.json
//   node --test test/app-kabuk-gercek.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (f) => readFileSync(path.join(KOK, f), 'utf8');
const eski = (ref, f) => { try { return execSync(`git -C "${KOK}" show ${ref}:${f}`, { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { return null; } };
const ORNEKLI = '7b17ef55';   // #162 ucu: kabuk kurucunun örnek verisiyle, kapısız (kırmızı örnek)
const KARDES = ['runkeyboard', 'moduller', 'hesaplar', 'mentor', 'ekip'].map((d) => `app/${d}/index.html`);
const FOCUS = ['', 'bagla/', 'kopru/', 'erisim/', 'degisiklik/', 'rapor/'].map((d) => `m/app/sistem/focus/${d}index.html`);
const KAPI = '<script src="/assets/app-oturum.js"></script><script>RC_OTURUM.kapi();</script>';
const gorunur = (h) => h.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, ' ');

export function arkaUc(oturumJs, uygulama) {
  const u = (uygulama.match(/SUPABASE_URL:\s*"([^"]+)"/) || [])[1], k = (uygulama.match(/SUPABASE_ANON_KEY:\s*"([^"]+)"/) || [])[1];
  const s = [];
  if (!u || !oturumJs.includes(`var URL_ = '${u}';`)) s.push('URL gerçek uygulamayla aynı değil');
  if (!k || !oturumJs.includes(`var ANON = '${k}';`)) s.push('anon anahtar gerçek uygulamayla aynı değil');
  return s;
}

export function kabukIz(h) {
  const s = [], g = gorunur(h);
  const tohum = (h.match(/const IS_TOHUM = \{([\s\S]*?)\n\};/) || [])[1] || '';
  const isler = [...tohum.matchAll(/^\s{2}([a-z]+): \{/gm)].map((m) => m[1]);
  if (isler.join() !== 'bos') s.push(`gömülü iş tohumu: ${isler.join(',')}`);
  for (const [ad, rx] of [['kurucu işletmesi', /CryptoHighway|Satoshi/g], ['kurucu adı', /Yusuf/g], ['örnek aday üreticisi', /ORNEK_ADAY|yolUygula\(/g], ['iç sayaç', /müfredat/gi]]) {
    const n = (g.match(rx) || []).length; if (n) s.push(`${ad} ${n}`);
  }
  if (!h.includes(KAPI)) s.push('oturum kapısı yok');
  if (!/RC_KABUK\.karar\(o\.id, "approved", o\.muhur\)/.test(h)) s.push('onay rpc/onay_karar\'a gitmiyor');
  if (!/useState\(\{test: false, bildirim: true\}\)/.test(h)) s.push('test kipi varsayılan açık (gerçek gönderimi etkilemeyen iddia)');
  if (!/RC_KABUK\.yukle\(\)[\s\S]{0,400}ciz\(\)/.test(h)) s.push('çizim kayıt okunmadan başlıyor');
  if (/useState\(A\.isler\.length \? null : A\.karsilama \|\| "b"\)/.test(h)) s.push('kayıtsız girişte örnek iş kuran karşılama açılıyor');
  if (!/const bBitir = f => \{ if \(bagliDegil\("bBitir"\)\) return;/.test(h) || !/const cBitir = \(\{V, ozet\}\) => \{ if \(bagliDegil\("cBitir"\)\) return;/.test(h)) s.push('örnek iş kurucu (bBitir/cBitir) açık');
  if (!/const paraHedef = is => \{ if \(is && is\.gercek\) return null;/.test(h)) s.push('iç MONEY IN hedefi patron ekranında');
  const gonderim = (g.match(/test \? "Onaylandı · test modunda gitmedi" : "Mesaj gitti"|Gönderiliyor \(|Onayla & gönder|kanal üstünden gönderilsin/g) || []).length; if (gonderim) s.push(`gerçekleşmemiş gönderim iddiası ${gonderim}`);
  return s;
}

export function hesaplarIz(h) {
  const s = [], g = gorunur(h);
  for (const [k, rx] of [['rol seçici', /olarak gir/g], ['örnek işletme/kişi', /Örnek İşletme|Örnek yönetici/g], ['örnek karar', /\(örnek, gönderim yok\)/g]]) { const n = (g.match(rx) || []).length; if (n) s.push(`hesaplar: ${k} ${n}`); }
  if (!/RC_KABUK\.karar\(o\.id,/.test(h)) s.push('hesaplar: onay gerçek RPC\'ye gitmiyor');
  return s;
}
// Kapı davranışı (denetçi #171 B1): oturum katmanını sahte tarayıcı nesneleriyle koşturur; 60 sn içinde iki girişsiz açılış.
export function kapiDavranis(js) {
  const iz = [], ls = new Map(), ss = new Map(), win = {};
  const depo = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) });
  const belge = { documentElement: { setAttribute: (k, v) => iz.push(['durum', v]) } };
  const konum = { pathname: '/app/hesaplar', search: '', replace: (u) => iz.push(['git', u]) };
  new Function('window', 'localStorage', 'sessionStorage', 'document', 'location', 'console', js)(win, depo(ls), depo(ss), belge, konum, { warn() {} });
  const tur = () => { iz.length = 0; win.RC_OTURUM.kapi();
    return { git: iz.filter((x) => x[0] === 'git').map((x) => x[1]), durum: iz.filter((x) => x[0] === 'durum').map((x) => x[1]), don: ls.has('recla.kabuk_don') ? ls.get('recla.kabuk_don') : null }; };
  return [tur(), tur()];
}

export function kapiIz(h, ad) { return h.includes(KAPI) ? [] : [`${ad}: oturum kapısı yok`]; }
export function focusIz(h, ad) {
  const s = kapiIz(h, ad);
  for (const [k, rx] of [['kimlik taklidi', /\?oturum=|'yerel:'|"yerel:"/g], ['başka işletme', /Supervise|CryptoHighway|Yusuf/g]]) { const n = (gorunur(h).match(rx) || []).length; if (n) s.push(`${ad}: ${k} ${n}`); }
  return s;
}

test('1 · oturum katmanı gerçek uygulamanın arka ucuyla aynı (oturum paylaşılır)', () => {
  assert.deepEqual(arkaUc(oku('assets/app-oturum.js'), oku('app/uygulama/index.html')), []);
  assert.match(oku('assets/app-oturum.js'), /sb-ksbxeauuxzcwsccfjgpc-auth-token/);
});

test('2-3 · kabukta örnek veri yok; kapı, gerçek onay, kayıt önce', () => {
  assert.deepEqual(kabukIz(oku('app/index.html')), []);
  const v = oku('assets/app-kabuk-veri.js');
  for (const t of ['owners?', 'leads?', 'approvals?', 'messages?', 'chat_sessions?', 'chat_messages?', 'daily_counters?', 'rpc/onay_karar']) assert.ok(v.includes(t), t);
});

test('4 · kardeş sayfalar ve focus ekranları aynı kapıda; focus\'ta kimlik taklidi ve başka işletme verisi 0', () => {
  assert.deepEqual(KARDES.flatMap((f) => kapiIz(oku(f), f)), []);
  assert.deepEqual(FOCUS.flatMap((f) => focusIz(oku(f), f)), []);
  assert.deepEqual(hesaplarIz(oku('app/hesaplar/index.html')), []);
});

test('6 · girişsiz her durumda giriş ekranı: 60 sn içinde ikinci açılışta da yönlenir, kabuğa dönüş işareti kalkar (döngü yok)', () => {
  const [bir, iki] = kapiDavranis(oku('assets/app-oturum.js'));
  assert.deepEqual(bir, { git: ['/app/uygulama#/connect'], durum: ['yok'], don: '/app/hesaplar' });
  assert.deepEqual(iki, { git: ['/app/uygulama#/connect'], durum: ['yok'], don: null });
});

test('kırmızı 6: PR ucundaki (2bfe272f) kapı ikinci açılışta sayfayı açık bırakıyordu', (t) => {
  const js = eski('2bfe272f', 'assets/app-oturum.js');
  if (js == null) { t.skip('git geçmişi yok'); return; }
  const [, iki] = kapiDavranis(js);
  assert.deepEqual(iki.git, []); assert.deepEqual(iki.durum, ['okunamadi']);
});

test('5 · gerçek uygulama girişten sonra kabuğa döner (yalnız /app altı, tek sefer)', () => {
  const u = oku('app/uygulama/index.html');
  assert.match(u, /localStorage\.getItem\('recla\.kabuk_don'\)[\s\S]{0,200}removeItem\('recla\.kabuk_don'\)[\s\S]{0,200}location\.replace\(don\)/);
});

test('kırmızı: #162 ucundaki kabuk (örnekli, kapısız) ve kardeşler yakalanır', (t) => {
  const k = eski(ORNEKLI, 'app/index.html');
  if (k == null) { t.skip('git geçmişi yok'); return; }
  const iz = kabukIz(k).join(' | ');
  for (const x of ['gömülü iş tohumu', 'kurucu işletmesi', 'kurucu adı', 'örnek aday üreticisi', 'oturum kapısı yok', 'onay rpc', 'test kipi', 'karşılama açılıyor', 'bBitir/cBitir', 'gönderim iddiası', 'iç MONEY IN hedefi']) assert.ok(iz.includes(x), `${x} yakalanmadı: ${iz}`);
  assert.equal(KARDES.flatMap((f) => kapiIz(eski(ORNEKLI, f) || '', f)).length, 5);
  assert.deepEqual(arkaUc("var URL_ = 'https://x.supabase.co'; var ANON = 'y';", oku('app/uygulama/index.html')).length, 2);
  assert.equal(focusIz('<a href="?oturum=recla">Supervise</a>', 'x').length, 3);
  const h0 = eski('c121cbb0', 'app/hesaplar/index.html');   // main (PR atası): örnek rol seçici + örnek karar, gerçek RPC yok
  if (h0 != null) assert.deepEqual(hesaplarIz(h0).map((x) => x.split(':')[1].trim().split(' ')[0]), ['rol', 'örnek', 'onay']);
});
